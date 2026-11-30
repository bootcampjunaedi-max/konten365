/* p-ideas.js — Generator Ide (cepat) dan Batch Kalender (7/30/60/90 hari, per 30 tanggal, progres + batal). */
(function () {
'use strict';
const { $, $$, esc, icon, S, R, D, ACT, CHG } = CC;
const IS = { items: [], cats: [], busy: false, cancel: false, opt: { count: 5, durasi: '', tone: '', emosi: '3', twist: 'bebas', avoid: '' }, batch: { start: '', days: 30, tone: '', emosi: '3', twist: 'bebas', avoid: '' } };
const avoidArr = s => String(s || '').split(/[,\n]/).map(x => x.trim()).filter(Boolean).slice(0, 12);
const TWISTS = [['bebas', 'Variasikan'], ['ya', 'Selalu ada twist'], ['tanpa', 'Tanpa twist']];

function opts(o, prefix) {
  return '<div class="grid g3">' + CC.fld('Tone narasi', prefix + 'tone', o.tone, { ph: 'Mis. hangat, tenang' }) + CC.fld('Intensitas emosi (1–5)', prefix + 'emosi', o.emosi, { options: ['1', '2', '3', '4', '5'] }) + CC.fld('Twist', prefix + 'twist', o.twist, { options: TWISTS }) + '</div>' + CC.fld('Hindari tema/topik', prefix + 'avoid', o.avoid, { ph: 'Pisahkan dengan koma, mis. politik, penyakit berat', rows: 2 });
}
function tabs(mode) { return '<div class="tabs" style="max-width:340px;margin-bottom:16px"><a class="tab ' + (mode === 'cepat' ? 'on' : '') + '" href="#/ide" style="display:grid;place-items:center">Ide cepat</a><a class="tab ' + (mode === 'batch' ? 'on' : '') + '" href="#/ide/batch" style="display:grid;place-items:center">Batch kalender</a></div>'; }
function noAI() { return !(S.ai.openai || S.ai.anthropic || S.ai.gemini) ? '<div class="card flat" style="border-color:var(--warn);margin-bottom:16px"><div class="row">' + icon('alert') + '<div style="flex:1"><b>API key AI belum diisi.</b><div class="muted small">Isi di Pengaturan → Konfigurasi AI. Anda tetap bisa menulis ide manual.</div></div><a class="btn sm" href="#/settings/ai">Isi sekarang</a></div></div>' : ''; }

/* ---------- ide cepat ---------- */
function ideaCard(it, i) {
  const hi = it.melebihiAmbang;
  return '<div class="card" data-i="' + i + '"><div class="row wrap" style="margin-bottom:8px"><label class="row" style="gap:8px"><input type="checkbox" data-ch="id.sel" data-i="' + i + '" ' + (it._sel ? 'checked' : '') + '><b style="font:600 16px var(--fh)">' + esc(it.Judul) + '</b></label><div class="sp"></div>' + CC.sim(it.LevelKemiripan, it.SkorKemiripan) + '<span class="pill" style="--c:#4F46E5">' + esc(it.Kategori) + '</span></div>' +
    '<p style="margin-bottom:8px">' + esc(it.Premis) + '</p><p class="small muted" style="margin-bottom:8px">' + icon('flag', 'i16') + ' Hook: <i>' + esc(it.Hook) + '</i> <span class="tag">' + esc(it.TipeHook) + '</span></p>' +
    '<dl class="kv"><dt>Tokoh</dt><dd>' + esc(it.Tokoh) + (it.Profesi ? ' · ' + esc(it.Profesi) : '') + '</dd><dt>Lokasi</dt><dd>' + esc(it.Lokasi) + '</dd><dt>Konflik</dt><dd>' + esc(it.Konflik) + '</dd><dt>Twist</dt><dd>' + esc(it.Twist || 'tanpa twist') + '</dd><dt>Pesan moral</dt><dd>' + esc(it.PesanMoral) + '</dd></dl>' +
    (hi ? '<p class="small" style="color:var(--bad-tx);background:var(--bad-t);padding:8px 10px;border-radius:8px;margin-top:10px">' + icon('alert', 'i16') + ' Mirip dengan konten lain: ' + esc(it.CatatanKemiripan) + '. Pertimbangkan membuang atau mengubahnya.</p>' : it.CatatanKemiripan ? '<p class="small muted" style="margin-top:8px">' + esc(it.CatatanKemiripan) + '</p>' : '') +
    '<div class="row wrap" style="margin-top:12px"><label class="row small muted" style="gap:6px">Tanggal <input type="date" value="' + esc(it.TanggalTarget || '') + '" data-ch="id.date" data-i="' + i + '" style="height:32px;width:150px"></label><div class="sp"></div><button class="btn ghost sm" data-act="id.drop" data-i="' + i + '">Buang</button>' + (CC.canEdit() ? '<button class="btn sm primary" data-act="id.save1" data-i="' + i + '">' + icon('check', 'i16') + 'Simpan</button>' : '') + '</div></div>';
}
function renderQuick() {
  if (!S.ch) return CC.setView('<div class="card">' + CC.empty('spark', 'Belum ada channel', 'Buat channel dulu.', '<a class="btn primary" href="#/channel">Buat channel</a>') + '</div>');
  const cats = CC.catList(), o = IS.opt;
  CC.setView('<div class="ph-head"><div><h1>Generator Ide</h1><p>Beberapa ide sekaligus, otomatis diperiksa kemiripannya terhadap riwayat channel.</p></div></div>' + tabs('cepat') + noAI() +
    '<div class="split"><div class="stack"><div class="card"><div class="grid g2">' + CC.fld('Jumlah ide', 'q.count', o.count, { type: 'number', attrs: 'min="1" max="10"', hint: 'Maksimal 10 per permintaan agar biaya terkendali.' }) + CC.fld('Durasi (detik)', 'q.durasi', o.durasi, { type: 'number', attrs: 'min="20" max="90" placeholder="' + (S.ch.DurasiDefault || 55) + '"' }) + '</div>' +
    '<div class="fld" style="margin:14px 0"><span>Kategori (kosongkan = otomatis sesuai bobot)</span><div class="row wrap" style="gap:6px">' + cats.map(c => '<button type="button" class="chip ' + (IS.cats.includes(c) ? 'on' : '') + '" data-act="id.cat" data-c="' + esc(c) + '">' + esc(c) + '</button>').join('') + '</div></div>' + opts(o, 'q.') +
    '<div class="row" style="margin-top:14px"><button class="btn ai" data-act="id.gen" ' + (CC.canEdit() ? '' : 'disabled') + '>' + icon('spark') + 'Generate ide</button><span class="small muted">≈ ' + CC.fmtN((+o.count || 5) * 450) + ' token</span></div></div>' +
    '<div id="ideRes" class="stack">' + (IS.busy ? '<div class="card prog"><div class="spin"></div><b>AI sedang menyusun ide…</b><span class="muted small">Biasanya 10–40 detik.</span></div>' : IS.items.length ? resHead() + IS.items.map(ideaCard).join('') : '') + '</div></div>' +
    '<aside class="stack"><div class="card"><div class="card-h"><h3>' + icon('shield') + 'Anti-repetisi</h3></div><p class="small muted">Setiap ide dibandingkan dengan seluruh riwayat channel (judul, premis, tokoh, profesi, lokasi, konflik, pesan moral). Skor kemiripan adalah <b>indikator internal</b> — bukan jaminan keunikan atau lolos platform.</p><div class="row wrap" style="margin-top:10px">' + CC.sim('Rendah') + CC.sim('Sedang') + CC.sim('Tinggi') + '</div><p class="small muted" style="margin-top:8px">Ambang peringatan saat ini: ' + (S.ch.AmbangDuplikat || 60) + '%. Ubah di Profil Channel.</p></div></aside></div>');
}
function resHead() { const n = IS.items.filter(x => x._sel).length; return '<div class="card flat row wrap"><b>' + IS.items.length + ' ide dihasilkan</b><div class="sp"></div><button class="btn sm" data-act="id.all">Pilih semua</button>' + (CC.canEdit() ? '<button class="btn sm primary" data-act="id.saveSel" ' + (n ? '' : 'disabled') + '>Simpan ' + n + ' terpilih</button>' : '') + '</div>'; }
CHG['id.sel'] = el => { IS.items[+el.dataset.i]._sel = el.checked; $('#ideRes').innerHTML = resHead() + IS.items.map(ideaCard).join(''); CC.hydrate($('#ideRes')); };
CHG['id.date'] = el => { IS.items[+el.dataset.i].TanggalTarget = el.value; };
ACT['id.all'] = () => { const all = IS.items.every(x => x._sel); IS.items.forEach(x => { x._sel = !all; }); renderQuick(); };
ACT['id.cat'] = el => { const c = el.dataset.c, i = IS.cats.indexOf(c); i < 0 ? IS.cats.push(c) : IS.cats.splice(i, 1); el.classList.toggle('on'); };
ACT['id.drop'] = el => { IS.items.splice(+el.dataset.i, 1); renderQuick(); };
function readOpts(root, prefix, o) { $$('[name^="' + prefix + '"]', root || document).forEach(e => { o[e.name.slice(prefix.length)] = e.value; }); }
ACT['id.gen'] = async el => {
  readOpts(document, 'q.', IS.opt); const o = IS.opt;
  IS.busy = true; renderQuick();
  try {
    const r = await CC.api('idea.generate', { channelId: S.ch.ChannelID, count: Math.min(10, Math.max(1, +o.count || 5)), durasi: +o.durasi || 0, tone: o.tone, emosi: +o.emosi || 3, twist: o.twist, avoid: avoidArr(o.avoid), categories: IS.cats });
    IS.items = r.ideas.map(x => Object.assign(x, { _sel: !x.melebihiAmbang })); S.usage = r.usage || S.usage; CC.renderChrome();
    CC.toast(r.ideas.length + ' ide dibuat · ' + CC.fmtN(r.tokens) + ' token', 'ok');
  } catch (e) { CC.err(e); } finally { IS.busy = false; if (R.cur && R.cur.name === 'ide') renderQuick(); }
};
async function saveIdeas(list) {
  const ideas = list.map(x => { const o = Object.assign({}, x); ['_sel', 'melebihiAmbang', 'SkorKemiripan', 'LevelKemiripan', 'CatatanKemiripan'].forEach(k => delete o[k]); return o; });
  const r = await CC.api('idea.save', { channelId: S.ch.ChannelID, ideas }); r.created.forEach(c => CC.upsert(c)); return r.created;
}
ACT['id.save1'] = el => CC.run(el, async () => { const it = IS.items[+el.dataset.i], [c] = await saveIdeas([it]); IS.items.splice(+el.dataset.i, 1); renderQuick(); CC.toast('Tersimpan: ' + c.ContentID, 'ok', { label: 'Buka', fn: () => CC.open(c.ContentID) }); });
ACT['id.saveSel'] = el => CC.run(el, async () => { const sel = IS.items.filter(x => x._sel), made = await saveIdeas(sel); IS.items = IS.items.filter(x => !x._sel); renderQuick(); CC.toast(made.length + ' ide disimpan ke kalender/draf', 'ok', { label: 'Kalender', fn: () => R.go('/kalender') }); });

/* ---------- batch kalender ---------- */
function nextStart() { const t = D.today(); const s = CC.emptySlots(D.add(t, 1), 400)[0]; return s || D.add(t, 1); }
function renderBatch() {
  if (!S.ch) return CC.setView('<div class="card">' + CC.empty('cal', 'Belum ada channel', 'Buat channel dulu.', '<a class="btn primary" href="#/channel">Buat channel</a>') + '</div>');
  const b = IS.batch; if (!b.start) b.start = nextStart();
  const slots = CC.emptySlots(b.start, b.days).length, cats = (S.ch.Kategori || []).filter(k => k.aktif !== false), tw = cats.reduce((a, c) => a + (+c.bobot || 0), 0) || 1;
  CC.setView('<div class="ph-head"><div><h1>Batch Kalender</h1><p>Isi kalender 7–90 hari sekaligus. Diproses per 30 tanggal agar aman dari batas waktu dan biaya.</p></div></div>' + tabs('batch') + noAI() +
    '<div class="split"><div class="stack"><div class="card"><div class="grid g2">' + CC.fld('Mulai dari tanggal', 'b.start', b.start, { type: 'date', hint: 'Diisi otomatis ke slot kosong berikutnya.' }) + '<div class="fld"><span>Rentang</span><div class="row wrap" style="gap:6px">' + [7, 30, 60, 90].map(n => '<button type="button" class="chip ' + (b.days === n ? 'on' : '') + '" data-act="bt.days" data-n="' + n + '">' + n + ' hari</button>').join('') + '</div></div></div>' +
    '<div style="margin:14px 0">' + opts(b, 'b.') + '</div>' +
    '<div class="card flat" style="background:var(--pri-t);border-color:transparent"><div class="row wrap"><div class="stat"><span class="l">Slot kosong</span><span class="n">' + slots + '</span></div><div class="stat"><span class="l">Panggilan AI</span><span class="n">' + Math.ceil(slots / 15) + '</span></div><div class="stat"><span class="l">Estimasi token</span><span class="n">≈ ' + CC.compact(slots * 450) + '</span></div><div class="sp"></div>' + (CC.canEdit() ? '<button class="btn primary" data-act="bt.go" ' + (slots ? '' : 'disabled') + '>' + icon('spark') + 'Generate ' + slots + ' ide</button>' : '') + '</div><p class="small muted" style="margin-top:8px">Hanya tanggal kosong yang diisi — konten yang sudah ada tidak ditimpa. Naskah baru dibuat saat Anda memilih konten (hemat biaya).</p></div></div>' +
    '<div id="btRes"></div></div>' +
    '<aside class="stack"><div class="card"><div class="card-h"><h3>' + icon('gauge') + 'Distribusi kategori</h3><a class="small" href="#/channel">Ubah</a></div><div class="bars">' + cats.map(c => '<div class="b"><span title="' + esc(c.nama) + '" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(c.nama) + '</span><div class="bar"><i style="width:' + (c.bobot / tw * 100 * 3).toFixed(0) + '%"></i></div><span>' + Math.round(c.bobot / tw * 100) + '%</span></div>').join('') + '</div><p class="small muted" style="margin-top:8px">Kategori dibagi sesuai bobot dan dihindari berurutan.</p></div></aside></div>');
}
ACT['bt.days'] = el => { readOpts(document, 'b.', IS.batch); IS.batch.days = +el.dataset.n; renderBatch(); };
CHG['b.start'] = null;
document.addEventListener('change', e => { if (e.target.name === 'b.start') { IS.batch.start = e.target.value; if (R.cur && R.cur.name === 'ide' && R.cur.path.indexOf('batch') > -1) { readOpts(document, 'b.', IS.batch); renderBatch(); } } });
ACT['bt.go'] = async () => {
  readOpts(document, 'b.', IS.batch); const b = IS.batch; if (!b.start) return CC.toast('Pilih tanggal mulai.', 'err');
  const end = D.add(b.start, b.days - 1), total = CC.emptySlots(b.start, b.days).length; IS.cancel = false; let start = b.start, planId = '', made = 0, tokens = 0, err = '';
  const box = $('#btRes'), draw = (msg) => { box.innerHTML = '<div class="card prog"><div class="spin"></div><b>' + esc(msg) + '</b><div class="bar" style="width:min(320px,100%)"><i style="width:' + Math.round(made / Math.max(1, total) * 100) + '%"></i></div><span class="muted small">' + made + ' dari ' + total + ' ide · ' + CC.fmtN(tokens) + ' token</span><button class="btn sm" data-act="bt.cancel">Hentikan setelah potongan ini</button></div>'; };
  $('[data-act="bt.go"]').classList.add('busy'); draw('Menyusun ide…');
  try {
    while (!IS.cancel) {
      const d = D.diff(start, end) + 1; if (d <= 0) break; draw('Menyusun ide ' + (made + 1) + '–' + Math.min(total, made + 30) + '…');
      const r = await CC.api('calendar.generate', { channelId: S.ch.ChannelID, startDate: start, days: d, planId, planName: 'Batch ' + D.short(b.start), tone: b.tone, emosi: +b.emosi || 3, twist: b.twist, avoid: avoidArr(b.avoid) });
      planId = r.planId; r.created.forEach(c => CC.upsert(c)); made += r.created.length; tokens += r.tokens || 0; if (r.usage) { S.usage = r.usage; CC.renderChrome(); }
      if (r.partialError) { err = r.partialError; break; }
      if (!r.remaining || !r.created.length) break; start = r.nextStart;
    }
  } catch (e) { err = e.message; }
  const hi = S.contents.filter(c => c.PlanID === planId && c.LevelKemiripan === 'Tinggi').length;
  box.innerHTML = '<div class="card"><div class="row">' + icon(err ? 'alert' : 'check') + '<h3>' + (err ? 'Selesai sebagian' : IS.cancel ? 'Dihentikan' : 'Batch selesai') + '</h3></div><p style="margin:8px 0"><b>' + made + '</b> ide dibuat · ' + CC.fmtN(tokens) + ' token' + (hi ? ' · <span style="color:var(--bad-tx)">' + hi + ' berkemiripan tinggi</span>' : '') + '</p>' + (err ? '<p class="small" style="color:var(--bad-tx)">' + esc(err) + ' — hasil yang sudah dibuat tetap tersimpan. Ulangi untuk melanjutkan sisanya.</p>' : '') + '<div class="row wrap" style="margin-top:10px"><a class="btn primary" href="#/kalender">Lihat di kalender</a>' + (hi ? '<a class="btn" href="#/library?f=sim">Tinjau kemiripan tinggi</a>' : '') + '</div></div>';
  CC.hydrate(box); const gb = $('[data-act="bt.go"]'); if (gb) gb.classList.remove('busy'); CC.reboot().catch(() => { });
};
ACT['bt.cancel'] = () => { IS.cancel = true; CC.toast('Akan berhenti setelah potongan berjalan selesai.'); };

R.add('ide', /^\/ide(?:\/(batch))?\/?$/, mode => { mode === 'batch' ? renderBatch() : renderQuick(); });
})();
