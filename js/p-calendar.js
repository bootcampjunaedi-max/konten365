/* p-calendar.js — Kalender 365: tampilan Tahun/Bulan/Minggu/Hari, drag-drop (optimistic + rollback), filter, hari libur, re-plan. */
(function () {
'use strict';
const { $, $$, esc, icon, S, R, D, ST, ACT, CHG } = CC;
const st = CC.cal = { view: 'month', date: '', status: '', cat: '', plat: '' };
try { Object.assign(st, JSON.parse(sessionStorage.getItem('cc_cal') || '{}')); } catch (e) { /* */ }
const keep = () => { try { sessionStorage.setItem('cc_cal', JSON.stringify(st)); } catch (e) { /* */ } };
let drag = null;

function byDate() {
  const m = {};
  S.contents.forEach(c => {
    if (!c.TanggalTarget) return;
    if (st.status && c.Status !== st.status) return; if (st.cat && c.Kategori !== st.cat) return; if (st.plat && !String(c.Platform).split(',').includes(st.plat)) return;
    (m[c.TanggalTarget] = m[c.TanggalTarget] || []).push(c);
  });
  return m;
}
const offMap = () => { const o = {}; S.offdays.forEach(x => { o[x.tanggal] = x.alasan; }); return o; };
const color = c => (ST[c.Status] || [0, '#64748B'])[1];
function ev(c) {
  return '<div class="ev ' + (c.Terkunci ? 'lock' : '') + '" draggable="' + (CC.canEdit() ? 'true' : 'false') + '" data-id="' + esc(c.ContentID) + '" data-act="evmenu" data-pf="' + esc(c.ContentID) + '" style="--c:' + color(c) + '" title="' + esc(c.Judul) + ' — ' + esc((ST[c.Status] || [c.Status])[0]) + '"><span>' + esc(c.Judul) + '</span></div>';
}
function title() {
  const d = D.parse(st.date), y = d.getUTCFullYear(), m = d.getUTCMonth();
  if (st.view === 'year') return String(y);
  if (st.view === 'month') return CC.BULAN[m] + ' ' + y;
  if (st.view === 'week') { const a = weekStart(st.date), b = D.add(a, 6); return D.short(a).replace(/ \d{4}$/, '') + ' – ' + D.short(b); }
  return D.long(st.date);
}
const weekStart = s => D.add(s, -D.dow(s));

function bar() {
  const cats = CC.catList(), stat = Object.keys(ST);
  const opt = (arr, val, ph, fmt) => '<option value="">' + ph + '</option>' + arr.map(x => '<option value="' + esc(x) + '"' + (x === val ? ' selected' : '') + '>' + esc(fmt ? fmt(x) : x) + '</option>').join('');
  return '<div class="cal-bar"><div class="row"><button class="icon-btn" data-act="cal.prev" aria-label="Sebelumnya">' + icon('left') + '</button><button class="icon-btn" data-act="cal.next" aria-label="Berikutnya">' + icon('right') + '</button><button class="btn sm" data-act="cal.today">Hari ini</button></div><div class="cal-title" aria-live="polite">' + esc(title()) + '</div><div class="sp"></div>' +
    '<div class="tabs" role="tablist">' + [['year', 'Tahun'], ['month', 'Bulan'], ['week', 'Minggu'], ['day', 'Hari']].map(v => '<button class="tab ' + (st.view === v[0] ? 'on' : '') + '" role="tab" data-act="cal.view" data-v="' + v[0] + '">' + v[1] + '</button>').join('') + '</div></div>' +
    '<div class="row wrap" style="margin-bottom:14px;gap:8px"><select data-ch="cal.f" data-k="status" style="width:auto;height:34px;min-width:140px">' + opt(stat, st.status, 'Semua status', x => ST[x][0]) + '</select><select data-ch="cal.f" data-k="cat" style="width:auto;height:34px;min-width:150px;max-width:220px">' + opt(cats, st.cat, 'Semua kategori') + '</select><select data-ch="cal.f" data-k="plat" style="width:auto;height:34px">' + opt(CC.PLATFORMS, st.plat, 'Semua platform', x => CC.PLAT_LBL[x]) + '</select>' +
    (st.status || st.cat || st.plat ? '<button class="btn ghost sm" data-act="cal.clear">Reset filter</button>' : '') + '<div class="sp"></div>' + (CC.canEdit() ? '<button class="btn sm" data-act="cal.replan">' + icon('refresh', 'i16') + 'Re-plan</button><a class="btn sm primary" href="#/ide/batch">' + icon('spark', 'i16') + 'Generate batch</a>' : '') + '</div>';
}

function monthView() {
  const map = byDate(), off = offMap(), t = D.today(), d = D.parse(st.date), y = d.getUTCFullYear(), m = d.getUTCMonth() + 1;
  const first = y + '-' + String(m).padStart(2, '0') + '-01', start = weekStart(first), n = Math.ceil((D.dow(first) + D.dim(y, m)) / 7) * 7;
  let h = '<div class="mgrid" role="grid">' + CC.HARI.map(x => '<div class="mh" role="columnheader">' + x + '</div>').join('');
  for (let i = 0; i < n; i++) {
    const dt = D.add(start, i), list = map[dt] || [], inM = dt.slice(0, 7) === first.slice(0, 7), isOff = off[dt] !== undefined;
    h += '<div class="cell ' + (inM ? '' : 'out') + (dt === t ? ' today' : '') + (isOff ? ' off' : '') + '" data-date="' + dt + '" role="gridcell" data-act="cal.cell" aria-label="' + D.long(dt) + (list.length ? ', ' + list.length + ' konten' : '') + '">' +
      '<span class="dn">' + +dt.slice(8) + '</span>' + (isOff ? '<span class="small muted" style="line-height:14px">' + esc(off[dt]) + '</span>' : '') +
      list.slice(0, 3).map(ev).join('') + (list.length > 3 ? '<span class="small muted" style="padding-left:4px">+' + (list.length - 3) + ' lagi</span>' : '') +
      '<div class="dots">' + list.slice(0, 6).map(c => '<i style="--c:' + color(c) + '"></i>').join('') + '</div>' +
      (CC.canEdit() && !isOff ? '<button class="add" data-act="cal.add" data-date="' + dt + '" aria-label="Tambah ide ' + dt + '">' + icon('plus', 'i16') + '</button>' : '') + '</div>';
  }
  return h + '</div>';
}
function weekView() {
  const map = byDate(), off = offMap(), t = D.today(), a = weekStart(st.date);
  let h = '<div class="wk">';
  for (let i = 0; i < 7; i++) {
    const dt = D.add(a, i), list = map[dt] || [];
    h += '<div class="wcol ' + (dt === t ? 'today' : '') + '" data-date="' + dt + '" data-act="cal.cell"><h4>' + CC.HARI[i] + '<b>' + +dt.slice(8) + '</b></h4>' + (off[dt] !== undefined ? '<span class="pill" style="--c:#64748B">Libur · ' + esc(off[dt]) + '</span>' : '') +
      list.map(c => '<div class="mc" draggable="' + CC.canEdit() + '" data-id="' + esc(c.ContentID) + '" data-act="evmenu" data-pf="' + esc(c.ContentID) + '" style="--c:' + color(c) + '"><b>' + esc(c.Judul) + '</b><small>' + esc(c.Kategori) + '</small><div class="row" style="gap:6px">' + CC.pill(c.Status) + (c.Terkunci ? icon('lock', 'i16') : '') + '</div></div>').join('') +
      (!list.length && !off[dt] && CC.canEdit() ? '<button class="btn ghost sm" data-act="cal.add" data-date="' + dt + '">' + icon('plus', 'i16') + 'Tambah</button>' : '') + '</div>';
  }
  return h + '</div>';
}
function dayView() {
  const dt = st.date, list = (byDate()[dt] || []), off = offMap()[dt];
  return '<div class="card"><div class="card-h"><h3>' + icon('cal') + D.long(dt) + '</h3>' + (CC.canEdit() ? '<div class="row">' + (off === undefined ? '<button class="btn sm" data-act="cal.off" data-date="' + dt + '" data-on="1">Tandai libur</button>' : '<button class="btn sm" data-act="cal.off" data-date="' + dt + '" data-on="0">Batalkan libur</button>') + (off === undefined ? '<button class="btn sm primary" data-act="cal.add" data-date="' + dt + '">' + icon('plus', 'i16') + 'Tambah ide</button>' : '') + '</div>' : '') + '</div>' +
    (off !== undefined ? '<p class="muted" style="margin-bottom:8px">Hari libur: ' + esc(off) + '</p>' : '') +
    (list.length ? list.map(c => '<div class="card flat" style="margin-bottom:10px;border-left:4px solid ' + color(c) + '"><div class="row wrap"><h3 style="flex:1;min-width:200px">' + esc(c.Judul) + '</h3>' + CC.pill(c.Status) + CC.sim(c.LevelKemiripan, c.SkorKemiripan) + '</div><p class="muted" style="margin:6px 0">' + esc(c.Premis || c.Hook || '') + '</p><div class="row wrap"><span class="tag">' + esc(c.ContentID) + '</span><span class="small muted">' + esc(c.Kategori) + ' · ' + esc(c.JamTayang || '') + ' · ' + (c.DurasiDetik || 55) + ' dtk</span>' + CC.plats(c.Platform) + '<div class="sp"></div><button class="btn sm" data-act="evmenu" data-id="' + esc(c.ContentID) + '">Aksi</button><button class="btn sm primary" data-act="open" data-id="' + esc(c.ContentID) + '">Buka studio</button></div></div>').join('') : (off === undefined ? CC.empty('cal', 'Belum ada konten di tanggal ini', 'Tambahkan ide manual atau generate dengan AI.') : '')) + '</div>';
}
function yearView() {
  const map = byDate(), t = D.today(), y = +st.date.slice(0, 4);
  let h = '<div class="ygrid">';
  for (let m = 1; m <= 12; m++) {
    const first = y + '-' + String(m).padStart(2, '0') + '-01', dim = D.dim(y, m), pad = D.dow(first);
    let cnt = 0, cells = '';
    for (let i = 0; i < pad; i++) cells += '<span class="md x"></span>';
    for (let d = 1; d <= dim; d++) {
      const dt = y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0'), l = map[dt];
      if (l) cnt++;
      cells += '<button class="md ' + (l ? 'f' : '') + (dt === t ? ' t' : '') + '" ' + (l ? 'style="background:' + color(l[0]) + '" title="' + esc(l[0].Judul) + '"' : '') + ' data-act="cal.day" data-date="' + dt + '" aria-label="' + dt + '">' + d + '</button>';
    }
    h += '<div class="card mini"><h4><button class="btn ghost xs" data-act="cal.month" data-date="' + first + '" style="padding:0 4px;font:600 13px var(--fh);color:var(--tx)">' + CC.BULAN[m - 1] + '</button> <span class="muted small">' + cnt + ' konten</span></h4><div class="mini-g">' + cells + '</div></div>';
  }
  return h + '</div><div class="row wrap" style="margin-top:14px;gap:10px">' + Object.keys(ST).slice(0, 8).map(k => '<span class="pill dot" style="--c:' + ST[k][1] + '">' + ST[k][0] + '</span>').join('') + '</div>';
}
function render() {
  if (!S.ch) { CC.setView('<div class="card">' + CC.empty('cal', 'Belum ada channel', 'Buat channel dulu untuk memakai kalender.', '<a class="btn primary" href="#/channel">Buat channel</a>') + '</div>'); return; }
  if (!st.date) st.date = D.today();
  const body = st.view === 'year' ? yearView() : st.view === 'week' ? weekView() : st.view === 'day' ? dayView() : monthView();
  const keepScroll = window.scrollY;
  CC.setView('<div class="ph-head"><div><h1>Kalender Konten 365 Hari</h1><p>' + CC.yearStats(+st.date.slice(0, 4)).n + ' konten terjadwal tahun ' + st.date.slice(0, 4) + ' · seret kartu untuk memindahkan tanggal</p></div></div>' + bar() + body);
  window.scrollTo(0, keepScroll);
}
const shift = dir => {
  const d = D.parse(st.date);
  if (st.view === 'year') d.setUTCFullYear(d.getUTCFullYear() + dir); else if (st.view === 'month') { d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + dir); } else st.date = D.add(st.date, dir * (st.view === 'week' ? 7 : 1));
  if (st.view === 'year' || st.view === 'month') st.date = D.ymd(d);
  keep(); render();
};
ACT['cal.prev'] = () => shift(-1); ACT['cal.next'] = () => shift(1);
ACT['cal.today'] = () => { st.date = D.today(); keep(); render(); };
ACT['cal.view'] = el => { st.view = el.dataset.v; keep(); render(); };
ACT['cal.day'] = el => { st.date = el.dataset.date; st.view = 'day'; keep(); render(); };
ACT['cal.month'] = el => { st.date = el.dataset.date; st.view = 'month'; keep(); render(); };
ACT['cal.clear'] = () => { st.status = st.cat = st.plat = ''; keep(); render(); };
CHG['cal.f'] = el => { st[el.dataset.k] = el.value; keep(); render(); };
ACT['cal.cell'] = (el, e) => { if (e.target.closest('.ev,.mc,.add,button')) return; if (window.innerWidth < 768 || st.view === 'week') { st.date = el.dataset.date; st.view = 'day'; keep(); render(); } };
ACT['cal.add'] = (el, e) => { e.stopPropagation(); CC.newContent(el.dataset.date); };
ACT['cal.off'] = async el => {
  const on = el.dataset.on === '1', dt = el.dataset.date; let alasan = 'Libur / tidak posting';
  if (on) { const r = await CC.modal({ title: 'Tandai hari libur', body: CC.fld('Alasan (opsional)', 'a', '', { ph: 'Mis. Libur nasional, istirahat' }), actions: [{ label: 'Batal', value: null }, { label: 'Tandai libur', cls: 'primary', fn: root => $('[name=a]', root).value || 'Libur / tidak posting' }] }); if (r === null) return; alasan = r; }
  CC.run(el, async () => { await CC.api('calendar.dayOff', { channelId: S.ch.ChannelID, tanggal: dt, off: on, alasan }); S.offdays = S.offdays.filter(o => o.tanggal !== dt); if (on) S.offdays.push({ tanggal: dt, alasan }); CC.saveSnap(); render(); CC.toast(on ? 'Ditandai libur' : 'Libur dibatalkan', 'ok'); });
};
ACT['cal.replan'] = async () => {
  const t = D.today();
  const r = await CC.modal({ title: 'Re-plan ide', body: '<p class="muted">Mengganti <b>hanya ide berstatus Ideasi yang belum dikunci dan belum punya naskah</b> dengan ide baru. Konten dikunci atau bernaskah tidak disentuh.</p><div class="grid g2">' + CC.fld('Dari tanggal', 'from', t, { type: 'date' }) + CC.fld('Sampai tanggal', 'to', D.add(t, 29), { type: 'date' }) + '</div>',
    actions: [{ label: 'Batal', value: null }, { label: 'Ganti ide', cls: 'ai', icon: 'spark', fn: async root => { const d = CC.formData(root); if (!d.from || !d.to || d.to < d.from) { CC.toast('Rentang tanggal tidak valid.', 'err'); return false; } if (D.diff(d.from, d.to) > 30) { CC.toast('Maksimal 31 hari per proses.', 'err'); return false; } return await CC.api('calendar.replan', { channelId: S.ch.ChannelID, from: d.from, to: d.to }); } }] });
  if (!r) return;
  r.created.forEach(c => { const old = S.contents.findIndex(x => x.TanggalTarget === c.TanggalTarget && x.ChannelID === c.ChannelID && x.ContentID !== c.ContentID && x.Status === 'Idea'); if (old > -1) S.contents.splice(old, 1); });
  r.created.forEach(c => CC.upsert(c)); await CC.reboot().catch(() => { }); render(); CC.toast(r.created.length + ' ide diganti.', 'ok');
};

/* menu aksi pada kartu */
ACT.evmenu = async (el, e) => {
  e.stopPropagation(); const id = el.dataset.id, c = S.byId[id]; if (!c) return;
  const items = [{ label: 'Buka di Studio', icon: 'file', value: 'open' }];
  if (CC.canEdit()) items.push({ label: 'Pindah ke tanggal…', icon: 'cal', value: 'move' }, { label: c.Terkunci ? 'Buka kunci ide' : 'Kunci ide', icon: 'lock', value: 'lock' }, { label: c.Favorit ? 'Hapus dari favorit' : 'Tandai favorit', icon: 'star', value: 'fav' }, { sep: 1 }, { label: 'Hapus konten', icon: 'trash', value: 'del' });
  const v = await CC.menu(el, items, { right: false });
  if (v === 'open') CC.open(id);
  else if (v === 'move') { const r = await CC.modal({ title: 'Pindah tanggal', body: CC.fld('Tanggal baru', 'd', c.TanggalTarget || D.today(), { type: 'date', hint: 'Jika tanggal tujuan sudah terisi, kedua konten bertukar tanggal.' }), actions: [{ label: 'Batal', value: null }, { label: 'Pindahkan', cls: 'primary', fn: root => $('[name=d]', root).value }] }); if (r) move(id, r); }
  else if (v === 'lock' || v === 'fav') { const k = v === 'lock' ? 'Terkunci' : 'Favorit', undo = CC.patch(id, { [k]: c[k] ? 0 : 1 }); render(); CC.api('content.bulk', { ids: [id], op: v === 'lock' ? 'lock' : 'favorite', value: !!c[k] }).catch(er => { undo(); render(); CC.err(er); }); }
  else if (v === 'del') { if (await CC.confirm('Hapus "' + c.Judul + '" beserta naskah, scene, dan subtitle-nya? Tindakan ini tidak dapat dibatalkan.', 'Hapus', true)) CC.run(null, async () => { await CC.api('content.delete', { contentId: id }); CC.remove([id]); render(); CC.toast('Konten dihapus', 'ok'); }); }
};
async function move(id, to) {
  const c = S.byId[id]; if (!c || c.TanggalTarget === to) return;
  const other = S.contents.find(x => x.TanggalTarget === to && x.ContentID !== id && x.Status !== 'Rejected'), from = c.TanggalTarget;
  const u1 = CC.patch(id, { TanggalTarget: to }), u2 = other ? CC.patch(other.ContentID, { TanggalTarget: from }) : () => { };
  render();                                                              // optimistic: UI langsung berubah
  try { await CC.api('calendar.move', { contentId: id, date: to }); CC.DET.delete(id); if (other) CC.DET.delete(other.ContentID); CC.toast(other ? 'Tanggal ditukar' : 'Dipindah ke ' + D.short(to), 'ok'); }
  catch (e) { u1(); u2(); render(); CC.err(e); }                       // rollback
}
/* drag & drop (delegasi, dipasang sekali) */
const view = document.getElementById('view');
view.addEventListener('dragstart', e => { const el = e.target.closest('[data-id][draggable=true]'); if (!el || !CC.canEdit()) return; drag = el.dataset.id; el.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', drag); } catch (x) { /* */ } });
view.addEventListener('dragend', e => { drag = null; $$('.drag,.over', view).forEach(x => x.classList.remove('drag', 'over')); });
view.addEventListener('dragover', e => { const c = e.target.closest('[data-date]'); if (c && drag) { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; $$('.over', view).forEach(x => x !== c && x.classList.remove('over')); c.classList.add('over'); } });
view.addEventListener('drop', e => { const c = e.target.closest('[data-date]'); if (!c || !drag) return; e.preventDefault(); const id = drag; drag = null; $$('.over', view).forEach(x => x.classList.remove('over')); move(id, c.dataset.date); });

R.add('kalender', /^\/kalender\/?$/, () => { render(); CC.onBoot = render; return () => { CC.onBoot = null; }; });
})();
