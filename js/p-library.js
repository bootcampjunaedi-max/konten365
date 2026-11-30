/* p-library.js — Content Library (tabel/kartu/kanban, filter, aksi massal) + Analytics. */
(function () {
'use strict';
const { $, $$, esc, icon, S, R, D, ACT, INP, CHG, ST } = CC;
const L = { view: 'tabel', q: '', st: '', kat: '', pl: '', f: '', sort: 'tgl', sel: new Set(), page: 1 };
try { L.view = localStorage.getItem('cc_libview') || 'tabel'; } catch (e) { /* */ }
const PER = 40;

function filtered() {
  const q = L.q.trim().toLowerCase(), today = D.today();
  let a = S.contents.filter(c => {
    if (L.st && c.Status !== L.st) return false;
    if (L.kat && c.Kategori !== L.kat) return false;
    if (L.pl && String(c.Platform || '').split(',').indexOf(L.pl) < 0) return false;
    if (L.f === 'late' && !(c.TanggalTarget && c.TanggalTarget < today && ['Ready', 'Scheduled', 'Published', 'Archived', 'Rejected'].indexOf(c.Status) < 0)) return false;
    if (L.f === 'sim' && c.LevelKemiripan !== 'Tinggi') return false;
    if (L.f === 'fav' && !c.Favorit) return false;
    if (q && (c.Judul + ' ' + c.ContentID + ' ' + c.Tokoh + ' ' + c.Lokasi + ' ' + c.Premis + ' ' + c.Kategori).toLowerCase().indexOf(q) < 0) return false;
    return true;
  });
  const cmp = { tgl: (x, y) => String(x.TanggalTarget || '9999').localeCompare(String(y.TanggalTarget || '9999')), judul: (x, y) => x.Judul.localeCompare(y.Judul), baru: (x, y) => String(y.DibuatPada).localeCompare(String(x.DibuatPada)), sim: (x, y) => (+y.SkorKemiripan || 0) - (+x.SkorKemiripan || 0) }[L.sort];
  return a.sort(cmp);
}
function toolbar(total, shown) {
  const cats = CC.catList();
  const sel = (k, lbl, opts) => '<select data-ch="lb.f" data-k="' + k + '" aria-label="' + lbl + '" style="width:auto;height:36px"><option value="">' + lbl + '</option>' + opts.map(o => '<option value="' + esc(o[0]) + '" ' + (L[k] === o[0] ? 'selected' : '') + '>' + esc(o[1]) + '</option>').join('') + '</select>';
  return '<div class="row wrap" style="margin-bottom:12px"><input type="search" id="lbq" placeholder="Cari judul, ID, tokoh, lokasi…" value="' + esc(L.q) + '" style="flex:1;min-width:200px;max-width:340px">' +
    sel('st', 'Semua status', CC.STATUS_LIST.map(k => [k, ST[k][0]])) + sel('kat', 'Semua kategori', cats.map(k => [k, k])) + sel('pl', 'Semua platform', CC.PLATFORMS.map(k => [k, CC.PLAT_LBL[k]])) +
    '<select data-ch="lb.f" data-k="sort" aria-label="Urutkan" style="width:auto;height:36px">' + [['tgl', 'Urut: Tanggal'], ['baru', 'Urut: Terbaru dibuat'], ['judul', 'Urut: Judul'], ['sim', 'Urut: Kemiripan']].map(o => '<option value="' + o[0] + '" ' + (L.sort === o[0] ? 'selected' : '') + '>' + o[1] + '</option>').join('') + '</select>' +
    '<div class="tabs">' + [['tabel', 'table', 'Tabel'], ['kartu', 'grid', 'Kartu'], ['kanban', 'kanban', 'Kanban']].map(v => '<button class="tab ' + (L.view === v[0] ? 'on' : '') + '" data-act="lb.view" data-v="' + v[0] + '" title="' + v[2] + '">' + icon(v[1], 'i16') + '<span class="hide-s">' + v[2] + '</span></button>').join('') + '</div></div>' +
    '<div class="row wrap" style="margin-bottom:12px;gap:6px">' + [['', 'Semua'], ['late', 'Terlambat'], ['sim', 'Kemiripan tinggi'], ['fav', 'Favorit']].map(f => '<button class="chip ' + (L.f === f[0] ? 'on' : '') + '" data-act="lb.chip" data-f="' + f[0] + '">' + f[1] + '</button>').join('') + '<span class="small muted" style="margin-left:auto">' + shown + ' dari ' + total + ' konten</span></div>';
}
function bulkBar() {
  const n = L.sel.size; if (!n) return '';
  return '<div class="bulk"><b>' + n + ' dipilih</b><div class="sp"></div>' + (CC.canEdit() ? '<button class="btn xs" data-act="lb.bulk" data-op="status">Ubah status</button><button class="btn xs" data-act="lb.bulk" data-op="lock" data-v="1">' + icon('lock', 'i16') + 'Kunci</button><button class="btn xs" data-act="lb.bulk" data-op="lock" data-v="0">Buka kunci</button><button class="btn xs" data-act="lb.bulk" data-op="favorite" data-v="1">' + icon('star', 'i16') + 'Favorit</button><button class="btn xs" data-act="lb.bulk" data-op="archive">Arsipkan</button>' + (S.me.role === 'owner' ? '<button class="btn xs danger" data-act="lb.bulk" data-op="delete">' + icon('trash', 'i16') + 'Hapus</button>' : '') : '') + '<button class="btn xs ghost" data-act="lb.clear">Batal</button></div>';
}
function tableHtml(list) {
  const page = list.slice(0, L.page * PER), all = page.length && page.every(c => L.sel.has(c.ContentID));
  return '<div class="twrap"><table class="tbl"><thead><tr><th style="width:36px"><input type="checkbox" data-ch="lb.all" ' + (all ? 'checked' : '') + ' aria-label="Pilih semua"></th><th>Judul</th><th>Tanggal</th><th>Kategori</th><th>Status</th><th>Platform</th><th>Kemiripan</th><th></th></tr></thead><tbody>' + page.map(c => '<tr class="' + (L.sel.has(c.ContentID) ? 'sel' : '') + '"><td><input type="checkbox" data-ch="lb.row" data-id="' + esc(c.ContentID) + '" ' + (L.sel.has(c.ContentID) ? 'checked' : '') + ' aria-label="Pilih"></td><td style="max-width:340px"><a href="#/cerita/' + encodeURIComponent(c.ContentID) + '" data-pf="' + esc(c.ContentID) + '" style="font-weight:600;text-decoration:none">' + esc(c.Judul) + '</a><div class="small muted">' + esc(c.ContentID) + (c.Favorit ? ' · ★' : '') + (c.Terkunci ? ' · 🔒' : '') + '</div></td><td class="mono small">' + (c.TanggalTarget ? D.short(c.TanggalTarget) : '—') + '</td><td class="small">' + esc(c.Kategori) + '</td><td>' + CC.pill(c.Status) + '</td><td>' + CC.plats(c.Platform) + '</td><td>' + CC.sim(c.LevelKemiripan, c.SkorKemiripan) + '</td><td style="width:40px"><button class="icon-btn" data-act="lb.menu" data-id="' + esc(c.ContentID) + '" aria-label="Aksi">' + icon('more', 'i16') + '</button></td></tr>').join('') + '</tbody></table></div>' + more(list);
}
const more = list => list.length > L.page * PER ? '<div style="text-align:center;margin-top:12px"><button class="btn" data-act="lb.more">Tampilkan lebih banyak (' + (list.length - L.page * PER) + ')</button></div>' : '';
function cardHtml(c) { return '<a class="card hov" href="#/cerita/' + encodeURIComponent(c.ContentID) + '" data-pf="' + esc(c.ContentID) + '" style="text-decoration:none;color:inherit;display:grid;gap:8px"><div class="row">' + CC.pill(c.Status) + '<div class="sp"></div>' + CC.sim(c.LevelKemiripan) + '</div><b>' + esc(c.Judul) + '</b><span class="small muted" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">' + esc(c.Premis || c.Hook || '') + '</span><div class="row small muted"><span class="tag">' + esc(c.ContentID) + '</span><span>' + (c.TanggalTarget ? D.short(c.TanggalTarget) : 'tanpa tanggal') + '</span>' + CC.plats(c.Platform) + '</div></a>'; }
function cardsHtml(list) { return '<div class="grid g3">' + list.slice(0, L.page * PER).map(cardHtml).join('') + '</div>' + more(list); }
function kanbanHtml(list) {
  const cols = ['Idea', 'Script Draft', 'Script Approved', 'Visual Production', 'Editing', 'Ready', 'Scheduled', 'Published'];
  return '<div class="kanban">' + cols.map(k => { const it = list.filter(c => c.Status === k); return '<div class="kcol"><div class="row" style="margin-bottom:8px"><span class="pill" style="--c:' + ST[k][1] + '">' + esc(ST[k][0]) + '</span><span class="small muted">' + it.length + '</span></div><div class="stack s8">' + it.slice(0, 30).map(c => '<a class="kcard" href="#/cerita/' + encodeURIComponent(c.ContentID) + '" data-pf="' + esc(c.ContentID) + '"><b>' + esc(c.Judul) + '</b><span class="small muted">' + (c.TanggalTarget ? D.short(c.TanggalTarget) : '—') + ' · ' + esc(c.Kategori) + '</span></a>').join('') + (it.length > 30 ? '<span class="small muted">+' + (it.length - 30) + ' lainnya</span>' : '') + '</div></div>'; }).join('') + '</div>';
}
function body(list) { return !list.length ? '<div class="card">' + CC.empty('search', S.contents.length ? 'Tidak ada hasil' : 'Library masih kosong', S.contents.length ? 'Ubah filter atau kata kunci.' : 'Generate ide untuk mengisi library.', S.contents.length ? '<button class="btn" data-act="lb.reset">Reset filter</button>' : '<a class="btn primary" href="#/ide">Generate ide</a>') + '</div>' : L.view === 'kartu' ? cardsHtml(list) : L.view === 'kanban' ? kanbanHtml(list) : tableHtml(list); }
function redraw() { const list = filtered(), host = $('#lbBody'); if (!host) return; host.innerHTML = body(list); $('#lbBulk').innerHTML = bulkBar(); $('#lbCnt').textContent = list.length + ' dari ' + S.contents.length + ' konten'; CC.hydrate(host); CC.hydrate($('#lbBulk')); }
function renderLib() {
  if (R.cur.query) { const q = new URLSearchParams(R.cur.query); L.f = q.get('f') || ''; L.page = 1; L.sel.clear(); }
  const list = filtered();
  CC.setView('<div class="ph-head"><div><h1>Content Library</h1><p>Semua konten channel aktif — cari, filter, dan kelola massal.</p></div><div class="row"><a class="btn" href="#/ide">' + icon('spark', 'i16') + 'Generate ide</a><button class="btn primary" data-act="lb.new">' + icon('plus', 'i16') + 'Konten baru</button></div></div>' + toolbar(S.contents.length, list.length).replace('<span class="small muted" style="margin-left:auto">' + list.length + ' dari ' + S.contents.length + ' konten</span>', '<span class="small muted" style="margin-left:auto" id="lbCnt">' + list.length + ' dari ' + S.contents.length + ' konten</span>') + '<div id="lbBulk">' + bulkBar() + '</div><div id="lbBody">' + body(list) + '</div>');
  const q = $('#lbq'); q.oninput = CC.debounce(() => { L.q = q.value; L.page = 1; redraw(); }, 120);
  CC.onBoot = () => { if (R.cur && R.cur.name === 'library') redraw(); };
}
INP['lb.q'] = () => { };
CHG['lb.f'] = el => { L[el.dataset.k] = el.value; L.page = 1; redraw(); };
ACT['lb.chip'] = el => { L.f = el.dataset.f; L.page = 1; $$('[data-act="lb.chip"]').forEach(b => b.classList.toggle('on', b === el)); redraw(); };
ACT['lb.view'] = el => { L.view = el.dataset.v; try { localStorage.setItem('cc_libview', L.view); } catch (e) { /* */ } $$('[data-act="lb.view"]').forEach(b => b.classList.toggle('on', b === el)); redraw(); };
ACT['lb.more'] = () => { L.page++; redraw(); };
ACT['lb.reset'] = () => { Object.assign(L, { q: '', st: '', kat: '', pl: '', f: '', page: 1 }); R.render(); };
ACT['lb.clear'] = () => { L.sel.clear(); redraw(); };
CHG['lb.row'] = el => { el.checked ? L.sel.add(el.dataset.id) : L.sel.delete(el.dataset.id); el.closest('tr').classList.toggle('sel', el.checked); $('#lbBulk').innerHTML = bulkBar(); CC.hydrate($('#lbBulk')); };
CHG['lb.all'] = el => { filtered().slice(0, L.page * PER).forEach(c => el.checked ? L.sel.add(c.ContentID) : L.sel.delete(c.ContentID)); redraw(); };
ACT['lb.bulk'] = async el => {
  const op = el.dataset.op, ids = Array.from(L.sel); if (!ids.length) return; const body = { ids, op };
  if (op === 'lock' || op === 'favorite') body.value = el.dataset.v === '1';
  if (op === 'status') { const v = await CC.menu(el, CC.STATUS_LIST.map(k => ({ label: ST[k][0], value: k })), {}); if (!v) return; body.status = v; }
  if (op === 'archive') body.status = 'Archived';
  if (op === 'delete' && !(await CC.confirm('Hapus ' + ids.length + ' konten beserta naskah, scene, subtitle, dan statistiknya? Tidak dapat dibatalkan.', 'Hapus', true))) return;
  CC.run(el, async () => {
    const r = await CC.api('content.bulk', body);
    if (op === 'delete') CC.remove(r.ok); else r.ok.forEach(id => { const c = S.byId[id]; if (!c) return; const p = op === 'lock' ? { Terkunci: body.value ? 1 : 0 } : op === 'favorite' ? { Favorit: body.value ? 1 : 0 } : { Status: body.status }; CC.patch(id, p); CC.touchDetail(id, d => { Object.assign(d.content, p); }); });
    L.sel.clear(); redraw(); CC.toast(r.ok.length + ' konten diproses' + (r.skipped.length ? ', ' + r.skipped.length + ' dilewati (' + r.skipped[0].alasan + ')' : ''), r.skipped.length ? 'warn' : 'ok');
  });
};
ACT['lb.menu'] = async el => {
  const id = el.dataset.id, c = S.byId[id]; if (!c) return; const e = CC.canEdit();
  const v = await CC.menu(el, [{ label: 'Buka Studio Cerita', value: 'open' }, { label: 'Rilis & statistik', value: 'rilis' }].concat(e ? [{ label: c.Favorit ? 'Hapus favorit' : 'Tandai favorit', value: 'fav' }, { label: c.Terkunci ? 'Buka kunci' : 'Kunci', value: 'lock' }, { label: 'Duplikat', value: 'dup' }] : []).concat(S.me.role === 'owner' ? [{ label: 'Hapus', value: 'del', danger: true }] : []), { right: true });
  if (!v) return;
  if (v === 'open') return CC.open(id, 'cerita'); if (v === 'rilis') return CC.open(id, 'konten');
  if (v === 'fav' || v === 'lock') { const k = v === 'fav' ? 'Favorit' : 'Terkunci', val = c[k] ? 0 : 1, undo = CC.patch(id, { [k]: val }); redraw(); try { await CC.api('content.bulk', { ids: [id], op: v === 'fav' ? 'favorite' : 'lock', value: !!val }); CC.touchDetail(id, d => { d.content[k] = val; }); } catch (er) { undo(); redraw(); CC.err(er); } return; }
  if (v === 'dup') return CC.run(el, async () => { const r = await CC.api('content.duplicate', { contentId: id }); CC.upsert(r.content); redraw(); CC.toast('Duplikat dibuat: ' + r.content.ContentID, 'ok', { label: 'Buka', fn: () => CC.open(r.content.ContentID) }); });
  if (v === 'del' && await CC.confirm('Hapus "' + c.Judul + '"? Tidak dapat dibatalkan.', 'Hapus', true)) CC.run(el, async () => { await CC.api('content.delete', { contentId: id }); CC.remove([id]); redraw(); CC.toast('Konten dihapus', 'ok'); });
};
R.add('library', /^\/library\/?$/, () => { renderLib(); return () => { CC.onBoot = null; }; });

/* =========================== ANALYTICS =========================== */
const A = { hari: 30, data: null, insight: null };
const hb = (rows, key, fmt) => { const mx = Math.max.apply(null, rows.map(r => r[key]).concat([1])); return rows.length ? '<div class="stack s8">' + rows.map(r => '<div class="hbr"><span class="small" title="' + esc(r.nama) + '">' + esc(r.nama) + ' <span class="muted">(' + r.n + ')</span></span><div class="bar acc"><i style="width:' + Math.max(2, r[key] / mx * 100) + '%"></i></div><b class="mono small">' + fmt(r[key]) + '</b></div>').join('') + '</div>' : '<p class="muted small">Belum cukup data.</p>'; };
function anRender() {
  const o = A.data, k = o.kpi, e = CC.canEdit();
  const kp = (l, v, s) => '<div class="card stat"><span class="l">' + l + '</span><span class="n">' + v + '</span>' + (s ? '<span class="small muted">' + s + '</span>' : '') + '</div>';
  const trow = (x, i) => '<tr><td class="mono small">' + (i + 1) + '</td><td style="max-width:260px"><a href="#/konten/' + encodeURIComponent(x.contentId) + '" style="text-decoration:none;font-weight:600">' + esc(x.judul) + '</a><div class="small muted">' + esc(x.kategori) + ' · ' + esc(x.tipeHook || '—') + ' · ' + x.durasi + ' dtk</div></td><td class="mono">' + CC.fmtN(x.views) + '</td><td class="mono">' + Math.round(x.ret) + '%</td><td class="mono">' + x.er + '%</td></tr>';
  const tbl = rows => '<div class="twrap" style="max-height:none"><table class="tbl"><thead><tr><th>#</th><th>Konten</th><th>Views</th><th>Retensi</th><th>ER</th></tr></thead><tbody>' + (rows.map(trow).join('') || '<tr><td colspan="5" class="muted">Belum ada data.</td></tr>') + '</tbody></table></div>';
  const ins = (A.insight || o.insight || []).map(i => '<div class="note info" style="margin:0"><span>' + esc(typeof i === 'string' ? i : i.teks || i.insight || '') + (i.saran ? '<br><b>Saran:</b> ' + esc(i.saran) : '') + '</span></div>').join('');
  const bln = o.bulanan.slice(-12), mx = Math.max.apply(null, bln.map(b => b.views).concat([1]));
  CC.setView('<div class="ph-head"><div><h1>Analytics</h1><p>Performa dari statistik yang Anda catat manual per konten.</p></div><div class="row"><select id="anHari" style="width:auto;height:36px">' + [[0, 'Semua waktu'], [7, '7 hari'], [30, '30 hari'], [90, '90 hari']].map(x => '<option value="' + x[0] + '" ' + (A.hari === x[0] ? 'selected' : '') + '>' + x[1] + '</option>').join('') + '</select>' + (e ? '<button class="btn ai" data-act="an.ai">' + icon('spark', 'i16') + 'Insight AI</button>' : '') + '</div></div>' +
    (k.konten ? '<div class="grid g4" style="margin-bottom:16px">' + kp('Total views', CC.fmtN(k.views), k.konten + ' konten bermetrik') + kp('Retensi rata-rata', k.retensi + '%', 'tertimbang views') + kp('Interaksi', CC.fmtN(k.interaksi), CC.fmtN(k.likes) + ' suka · ' + CC.fmtN(k.shares) + ' share') + kp('Disimpan', CC.fmtN(k.saves), CC.fmtN(k.komentar) + ' komentar') + '</div>' +
      (ins ? '<div class="card" style="margin-bottom:16px"><div class="card-h"><h3>' + icon('bulb') + 'Insight</h3><span class="small muted">' + (A.insight ? 'AI' : 'Berbasis aturan, tanpa biaya AI') + '</span></div><div class="stack s8">' + ins + '</div><p class="small muted" style="margin-top:8px">Korelasi bukan kausalitas — gunakan sebagai bahan uji coba, bukan kepastian.</p></div>' : '') +
      '<div class="grid g3" style="margin-bottom:16px"><div class="card"><div class="card-h"><h3>Per kategori</h3><span class="small muted">rata-rata views</span></div>' + hb(o.kategori.slice(0, 8), 'avgViews', CC.compact) + '</div><div class="card"><div class="card-h"><h3>Per tipe hook</h3><span class="small muted">rata-rata views</span></div>' + hb(o.hook.slice(0, 8), 'avgViews', CC.compact) + '</div><div class="card"><div class="card-h"><h3>Per durasi</h3><span class="small muted">rata-rata views</span></div>' + hb(o.durasi, 'avgViews', CC.compact) + '</div></div>' +
      '<div class="grid g2" style="margin-bottom:16px"><div class="card"><div class="card-h"><h3>Per platform</h3></div>' + hb(o.platform, 'views', CC.compact) + '</div><div class="card"><div class="card-h"><h3>Views per bulan</h3></div>' + (bln.length ? '<div class="spark" style="height:120px">' + bln.map(b => '<div title="' + esc(b.bulan) + ': ' + CC.fmtN(b.views) + '" style="height:' + Math.max(3, b.views / mx * 100) + '%"></div>').join('') + '</div><div class="row small muted" style="justify-content:space-between"><span>' + esc(bln[0].bulan) + '</span><span>' + esc(bln[bln.length - 1].bulan) + '</span></div>' : '<p class="muted small">Belum ada data.</p>') + '</div></div>' +
      '<div class="grid g2"><div class="card"><div class="card-h"><h3>' + icon('up') + 'Performa terbaik</h3></div>' + tbl(o.top) + '</div><div class="card"><div class="card-h"><h3>' + icon('down') + 'Perlu dipelajari</h3></div>' + tbl(o.low) + '</div></div>'
      : '<div class="card">' + CC.empty('chart', 'Belum ada statistik', 'Setelah video tayang, buka halaman Rilis sebuah konten lalu klik "Catat statistik". Insight muncul setelah beberapa konten punya data.', '<a class="btn primary" href="#/library">Pilih konten</a>') + '</div>'));
  $('#anHari').onchange = ev => { A.hari = +ev.target.value; A.insight = null; load(); };
}
function load() {
  const path = R.cur.path;
  CC.api('analytics.overview', { channelId: S.ch && S.ch.ChannelID, hari: A.hari }).then(d => { if (R.cur.path !== path) return; A.data = d; anRender(); }, e => { CC.err(e); CC.setView('<div class="card">' + CC.empty('alert', 'Gagal memuat analytics', e.message, '<button class="btn" data-act="an.retry">Coba lagi</button>') + '</div>'); });
}
ACT['an.retry'] = () => load();
ACT['an.ai'] = el => CC.run(el, async () => {
  const r = await CC.api('analytics.insight', { channelId: S.ch.ChannelID, hari: A.hari }); A.insight = r.insights; S.usage = r.usage || S.usage; CC.renderChrome(); anRender(); CC.toast('Insight AI dibuat', 'ok');
});
R.add('analytics', /^\/analytics\/?$/, () => {
  CC.setView('<div class="ph-head"><div><h1>Analytics</h1></div></div><div class="grid g4">' + CC.sk(4, 90) + '</div><div style="height:16px"></div>' + CC.sk(2, 160));
  if (!S.ch) return CC.setView('<div class="card">' + CC.empty('chart', 'Belum ada channel', '', '<a class="btn primary" href="#/channel">Buat channel</a>') + '</div>');
  load();
});
})();
CC.ACT['lb.new'] = () => CC.newContent();
