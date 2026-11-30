/* app.js — cangkang aplikasi: login, boot (SWR + snapshot), navigasi, pencarian Ctrl+K, Quick Create, tema. */
(function () {
'use strict';
const { $, $$, esc, icon, S, R, ACT, D } = Object.assign({}, CC, { S: CC.S, R: CC.R, ACT: CC.ACT, D: CC.D });
let lastBoot = 0;

const NAV = [
  ['dashboard', 'Dashboard', 'dash', '#/dashboard'], ['kalender', 'Kalender 365', 'cal', '#/kalender'], ['ide', 'Generate Ide', 'spark', '#/ide'],
  ['cerita', 'Studio Cerita', 'file'], ['storyboard', 'Storyboard', 'film'], ['visual', 'Visual Prompt', 'image'], ['voice', 'Voice-over', 'mic'], ['subtitle', 'Subtitle', 'sub'],
  ['caption', 'Caption & Hashtag', 'hash'], ['library', 'Content Library', 'folder', '#/library'], ['analytics', 'Analytics', 'chart', '#/analytics'], ['settings', 'Settings', 'gear', '#/settings']
];
const DOCK = [['dashboard', 'Dasbor', 'dash', '#/dashboard'], ['kalender', 'Jadwal', 'cal', '#/kalender'], ['ide', 'Ide', 'spark', '#/ide'], ['cerita', 'Studio', 'file'], ['settings', 'Akun', 'user', '#/settings']];
const GROUP = { konten: 'library', channel: 'settings' };

CC.markNav = () => {
  const cur = R.cur ? (GROUP[R.cur.name] || R.cur.name) : 'dashboard';
  const link = (n, cls) => '<a class="navlink ' + (cls || '') + (n[0] === cur ? ' on' : '') + '" href="' + (n[3] || CC.stepHref(n[0])) + '" ' + (n[0] === cur ? 'aria-current="page"' : '') + '>' + icon(n[2]) + '<span>' + esc(n[1]) + '</span></a>';
  $('#nav').innerHTML = NAV.map(n => link(n)).join(''); CC.hydrate($('#nav'));
  $('#dock').innerHTML = DOCK.map(n => '<a class="' + (n[0] === cur ? 'on' : '') + '" href="' + (n[3] || CC.stepHref(n[0])) + '">' + icon(n[2]) + '<span>' + esc(n[1]) + '</span></a>').join(''); CC.hydrate($('#dock'));
  renderChrome();
};
function renderChrome() {
  const ch = S.ch; $('#chName').textContent = ch ? ch.NamaChannel : 'Belum ada channel'; $('#chPlat').textContent = ch ? String(ch.Platform || '').split(',').map(p => CC.PLAT_LBL[p] || p).join(' / ') : 'Buat channel pertama';
  const u = S.usage, pct = Math.min(100, Math.round(u.used / Math.max(1, u.limit) * 100));
  $('#tokBox').innerHTML = '<div class="row"><span style="display:flex;gap:6px;align-items:center;font-weight:600">' + icon('bolt', 'i16') + 'AI Tokens</span><span class="mono">' + CC.fmtN(u.used) + ' / ' + CC.compact(u.limit) + '</span></div><div class="bar ' + (pct > 90 ? 'bad' : pct > 75 ? 'warn' : '') + '"><i style="width:' + pct + '%"></i></div><div class="muted">Reset kuota dalam ' + u.resetDays + ' hari</div>';
  CC.hydrate($('#tokBox'));
  if (S.me) { $('#meName').textContent = S.me.nama; $('#meRole').textContent = S.me.role === 'owner' ? 'Pemilik' : S.me.role === 'editor' ? 'Editor' : 'Pembaca'; $('#meAv').textContent = (S.me.nama || '?').trim()[0].toUpperCase(); }
  const t = D.today(), overdue = S.contents.some(c => c.TanggalTarget && c.TanggalTarget < t && !CC.SELESAI.includes(c.Status)); $('#bellDot').hidden = !overdue;
}
CC.renderChrome = renderChrome;

/* ---------- login / sesi ---------- */
function showLogin(msg) { $('#boot').hidden = true; $('#app').hidden = true; $('#login').hidden = false; const e = $('#lgErr'); e.hidden = !msg; e.textContent = msg || ''; setTimeout(() => $('#lgEmail').focus(), 30); }
function showApp() { $('#boot').hidden = true; $('#login').hidden = true; $('#app').hidden = false; CC.ready = true; }
CC.onAuthLost = () => { if (!CC.ready && $('#login').hidden === false) return; CC.setToken(''); CC.clearSnap(); CC.ready = false; showLogin('Sesi berakhir. Silakan masuk kembali.'); };
$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault(); const b = $('#lgBtn'), er = $('#lgErr'); er.hidden = true; CC.busy(b, true);
  try {
    const r = await CC.login($('#lgEmail').value, $('#lgPass').value); CC.setToken(r.token);
    $('#lgPass').value = ''; $('#boot').hidden = false; $('#login').hidden = true;
    await boot(false); location.hash = '#/dashboard';
  } catch (x) { $('#boot').hidden = true; $('#login').hidden = false; er.textContent = x.message; er.hidden = false; } finally { CC.busy(b, false); }
});
async function boot(silent) {
  const ch = (() => { try { return localStorage.getItem('cc_ch') || ''; } catch (e) { return ''; } })();
  const d = await CC.api('boot', { channelId: ch }); CC.applyBoot(d); lastBoot = Date.now();
  if (S.ch) try { localStorage.setItem('cc_ch', S.ch.ChannelID); } catch (e) { /* */ }
  if (!silent) { showApp(); R.render(); } else { renderChrome(); if (CC.onBoot) CC.onBoot(); }
}
CC.reboot = () => boot(true);
CC.switchChannel = async id => { try { localStorage.setItem('cc_ch', id); } catch (e) { /* */ } CC.DET.clear(); const d = await CC.api('boot', { channelId: id }); CC.applyBoot(d); lastBoot = Date.now(); CC.onBoot = null; R.render(); };
async function init() {
  CC.hydrate(document);
  syncThemeIcon();
  if (!CC.API.token) return showLogin();
  const snap = CC.loadSnap();
  if (snap) { CC.applyBoot(snap, true); showApp(); R.render(); boot(true).catch(e => { if (e.code === 'NET') { /* tetap tampilkan snapshot */ } }); return; }
  try { await boot(false); } catch (e) { if (e.code === 'AUTH') return; showLogin(e.code === 'CONFIG' ? e.message : 'Tidak dapat memuat data: ' + e.message); }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && CC.ready && Date.now() - lastBoot > 90000) boot(true).catch(() => { }); });

/* ---------- tema ---------- */
function syncThemeIcon() { const dark = document.documentElement.dataset.theme === 'dark'; $('#themeBtn').innerHTML = icon(dark ? 'sun' : 'moon'); CC.hydrate($('#themeBtn')); }
$('#themeBtn').onclick = () => { const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; try { localStorage.setItem('cc_theme', t); } catch (e) { /* */ } syncThemeIcon(); };

/* ---------- sidebar / header ---------- */
$('#menuBtn').onclick = () => { $('#side').classList.add('open'); $('#scrim').classList.add('on'); };
$('#scrim').onclick = () => { $('#side').classList.remove('open'); $('#scrim').classList.remove('on'); };
$('#collapse').onclick = () => { $('#app').classList.toggle('col'); try { localStorage.setItem('cc_col', $('#app').classList.contains('col') ? '1' : ''); } catch (e) { /* */ } };
try { if (localStorage.getItem('cc_col')) $('#app').classList.add('col'); } catch (e) { /* */ }
$('#chSel').onclick = async e => {
  const items = S.channels.map(c => ({ label: c.NamaChannel, sub: String(c.Platform || '').split(',').join(' / '), value: c.ChannelID, on: S.ch && c.ChannelID === S.ch.ChannelID })).concat([{ sep: 1 }, { label: 'Kelola / tambah channel', icon: 'plus', value: '__new' }]);
  const v = await CC.menu(e.currentTarget, items, { right: false });
  if (v === '__new') R.go('/channel/baru'); else if (v && (!S.ch || v !== S.ch.ChannelID)) CC.run(null, () => CC.switchChannel(v)).catch(CC.err);
};
$('#meBtn').onclick = async e => {
  const v = await CC.menu(e.currentTarget, [{ label: S.me.nama, sub: S.me.email, icon: 'user', value: 'x' }, { sep: 1 }, { label: 'Ganti kata sandi', icon: 'shield', value: 'pw' }, { label: 'Pengaturan', icon: 'gear', value: 'set' }, { label: 'Keluar', icon: 'out', value: 'out' }]);
  if (v === 'pw') R.go('/settings/keamanan'); else if (v === 'set') R.go('/settings'); else if (v === 'out') {
    CC.api('auth.logout', {}).catch(() => { }); CC.setToken(''); CC.clearSnap(); CC.ready = false; CC.DET.clear(); showLogin(); location.hash = '';
  }
};
$('#bellBtn').onclick = e => {
  const t = D.today(), late = S.contents.filter(c => c.TanggalTarget && c.TanggalTarget < t && !CC.SELESAI.includes(c.Status)).sort((a, b) => a.TanggalTarget.localeCompare(b.TanggalTarget));
  const now = S.contents.filter(c => c.TanggalTarget === t && c.Status !== 'Rejected'), soon = S.contents.filter(c => c.TanggalTarget === D.add(t, 1) && c.Status !== 'Rejected');
  const items = [];
  now.forEach(c => items.push({ label: 'Hari ini: ' + c.Judul, sub: (CC.ST[c.Status] || [c.Status])[0], icon: 'clock', value: c.ContentID }));
  soon.forEach(c => items.push({ label: 'Besok: ' + c.Judul, sub: (CC.ST[c.Status] || [c.Status])[0], icon: 'cal', value: c.ContentID }));
  late.slice(0, 5).forEach(c => items.push({ label: 'Terlambat: ' + c.Judul, sub: D.short(c.TanggalTarget) + ' · ' + (CC.ST[c.Status] || [c.Status])[0], icon: 'alert', value: c.ContentID }));
  if (late.length > 5) items.push({ label: '+' + (late.length - 5) + ' konten terlambat lainnya', icon: 'folder', value: '__lib' });
  if (!items.length) items.push({ label: 'Tidak ada pengingat', sub: 'Semua konten aman terjadwal.', icon: 'check', value: '__x' });
  CC.menu(e.currentTarget, items).then(v => { if (v === '__lib') R.go('/library'); else if (v && v !== '__x') CC.open(v); });
};

/* ---------- Quick Create & konten baru ---------- */
$('#qcBtn').onclick = async e => {
  if (!CC.canEdit()) return CC.toast('Peran Pembaca tidak dapat membuat konten.', 'err');
  const v = await CC.menu(e.currentTarget, [{ label: 'Tulis ide manual', sub: 'Tambah ke kalender atau draf', icon: 'plus', value: 'manual' }, { label: 'Generate ide dengan AI', sub: 'Beberapa ide sekaligus', icon: 'spark', value: 'ide' }, { label: 'Generate batch kalender', sub: '7 / 30 / 60 / 90 hari', icon: 'cal', value: 'batch' }]);
  if (v === 'manual') CC.newContent(); else if (v === 'ide') R.go('/ide'); else if (v === 'batch') R.go('/ide/batch');
};
CC.newContent = async (date) => {
  if (!S.ch) { CC.toast('Buat channel dulu di Pengaturan → Profil Channel.', 'err'); return R.go('/channel'); }
  const cats = CC.catList();
  const r = await CC.modal({ title: 'Ide konten baru', size: 'wide', body: '<div class="grid g2">' + CC.fld('Judul', 'Judul', '', { ph: 'Mis. Lampu yang Selalu Menyala' }) + CC.fld('Tanggal tayang', 'TanggalTarget', date || '', { type: 'date', hint: 'Kosongkan untuk draf tanpa tanggal.' }) + CC.fld('Kategori', 'Kategori', cats[0] || '', { options: cats.length ? cats : ['—'] }) + CC.fld('Emosi dominan', 'Emosi', 'haru', { options: CC.EMOSI }) + '</div>' + CC.fld('Premis', 'Premis', '', { rows: 3, ph: 'Satu–tiga kalimat inti cerita.' }) + '<div class="grid g3">' + CC.fld('Tokoh', 'Tokoh', '', { ph: 'Pak Budi, 52' }) + CC.fld('Profesi', 'Profesi', '') + CC.fld('Lokasi', 'Lokasi', '') + '</div>' + CC.fld('Pesan moral', 'PesanMoral', ''),
    actions: [{ label: 'Batal', value: null }, { label: 'Simpan ide', cls: 'primary', fn: async root => { const d = CC.formData(root); if (!d.Judul.trim()) { CC.toast('Judul wajib diisi.', 'err'); return false; } const res = await CC.api('content.save', Object.assign({ ChannelID: S.ch.ChannelID }, d)); return res.content; } }] });
  if (r) { CC.upsert(r); CC.toast('Ide tersimpan: ' + r.ContentID, 'ok', { label: 'Buka', fn: () => CC.open(r.ContentID) }); if (CC.onBoot) CC.onBoot(); else R.render(); }
};

/* ---------- pencarian Ctrl+K ---------- */
function openSearch() {
  if ($('.cmdk')) return;
  const pages = NAV.map(n => ({ t: n[1], h: n[3] || CC.stepHref(n[0]), ic: n[2], k: 'Halaman' }));
  CC.modal({ title: 'Cari', size: 'cmdk', actions: false, noFocus: true, sticky: false, body: '<input id="ck" type="search" placeholder="Cari judul, hook, tokoh, lokasi, ID…" autocomplete="off"><div id="ckr" class="stack s8" style="max-height:50dvh;overflow:auto"></div>',
    onOpen: (root, close) => {
      const hd = $('.modal-h', root); if (hd) hd.style.display = 'none'; root.classList.add('cmdk'); root.style.padding = '0'; $('.modal-b', root).style.padding = '0';
      const inp = $('#ck', root), box = $('#ckr', root); let sel = 0, list = [];
      const draw = () => {
        const q = inp.value.trim().toLowerCase(); list = [];
        if (q) S.contents.forEach(c => { if (list.length < 8 && (c.Judul + ' ' + c.Hook + ' ' + c.Tokoh + ' ' + c.Profesi + ' ' + c.Lokasi + ' ' + c.ContentID + ' ' + c.Kategori).toLowerCase().includes(q)) list.push({ t: c.Judul, s: c.ContentID + ' · ' + (c.TanggalTarget ? D.short(c.TanggalTarget) : 'tanpa tanggal') + ' · ' + (CC.ST[c.Status] || [c.Status])[0], id: c.ContentID, ic: 'file' }); });
        pages.forEach(p => { if (!q || p.t.toLowerCase().includes(q)) list.push(Object.assign({ s: p.k }, p)); });
        sel = Math.min(sel, Math.max(0, list.length - 1));
        box.innerHTML = list.slice(0, 12).map((x, i) => '<button type="button" class="mi ' + (i === sel ? 'on' : '') + '" data-i="' + i + '" style="padding:10px 14px">' + icon(x.ic) + '<span style="flex:1;min-width:0"><span style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(x.t) + '</span><small>' + esc(x.s || '') + '</small></span></button>').join('') || '<p class="muted" style="padding:16px">Tidak ada hasil.</p>'; CC.hydrate(box);
      };
      const go = x => { close(null); if (x.id) CC.open(x.id); else location.hash = x.h; };
      inp.oninput = () => { sel = 0; draw(); };
      inp.onkeydown = e => { if (e.key === 'ArrowDown') { sel = Math.min(list.length - 1, sel + 1); draw(); e.preventDefault(); } else if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); draw(); e.preventDefault(); } else if (e.key === 'Enter' && list[sel]) go(list[sel]); };
      box.onclick = e => { const b = e.target.closest('[data-i]'); if (b) go(list[+b.dataset.i]); };
      draw(); inp.focus();
    } });
}
$('#searchBtn').onclick = openSearch;
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && CC.ready) { e.preventDefault(); openSearch(); } });

init();
})();
