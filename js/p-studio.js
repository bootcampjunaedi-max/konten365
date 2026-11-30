/* p-studio.js — kerangka Studio (judul, stepper, pemilih konten) + Studio Cerita (naskah, variasi, versi, anti-repetisi). */
(function () {
'use strict';
const { $, $$, esc, icon, S, R, D, ACT, INP, CHG, ST } = CC;
const ui = CC.studio = { pending: null };

/* ---------- kerangka ---------- */
function stepDone(d) {
  const p = d.paket, c = d.content;
  return { cerita: !!d.script, storyboard: d.scenes.length > 0, visual: d.scenes.some(s => s.PromptGambar), voice: !!(p.VoiceCfg && (p.VoiceCfg.audioUrl || p.VoiceCfg.voiceId)), subtitle: d.subtitles.length > 0, caption: !!p.CaptionPendek, konten: ['Ready', 'Scheduled', 'Published', 'Archived'].includes(c.Status) };
}
ui.frame = (c, step, d, body, opt) => {
  opt = opt || {}; const done = d ? stepDone(d) : {};
  return '<div class="crumb"><a href="#/library">Studio Produksi</a> ' + icon('right', 'i16') + ' <b>' + esc((CC.STEPS.find(s => s[0] === step) || [0, step])[1]) + '</b></div>' +
    '<div class="ph-head" style="align-items:flex-start;margin-bottom:12px"><div style="flex:1;min-width:260px">' + (opt.titleEdit && CC.canEdit() ? '<input class="title-in" id="stTitle" value="' + esc(c.Judul) + '" maxlength="120" aria-label="Judul konten">' : '<h1>' + esc(c.Judul) + '</h1>') +
    '<div class="row wrap" style="margin-top:6px"><span class="tag">' + esc(c.ContentID) + '</span>' + CC.pill(c.Status) + '<span class="small muted">' + esc(c.Kategori) + (c.TanggalTarget ? ' · ' + D.short(c.TanggalTarget) : ' · tanpa tanggal') + ' · ' + (c.DurasiDetik || 55) + ' dtk</span>' + CC.plats(c.Platform) + (c.Terkunci ? icon('lock', 'i16') : '') + '</div></div>' +
    '<div class="row"><button class="btn sm" data-act="st.pick" data-step="' + step + '">' + icon('folder', 'i16') + 'Pilih konten</button></div></div>' +
    '<div class="stepper" role="tablist">' + CC.STEPS.map((s, i) => '<a class="step ' + (s[0] === step ? 'on' : done[s[0]] ? 'ok' : '') + '" href="#/' + s[0] + '/' + encodeURIComponent(c.ContentID) + '" data-pf="' + esc(c.ContentID) + '"><em>' + (done[s[0]] && s[0] !== step ? '✓' : i + 1) + '</em>' + esc(s[1]) + '</a>').join('') + '</div>' + body;
};
ui.skeleton = (c, step) => ui.frame(c, step, null, '<div class="split"><div class="stack">' + CC.sk(3, 120) + '</div><div class="stack">' + CC.sk(2, 150) + '</div></div>');
ui.notFound = () => CC.setView('<div class="card">' + CC.empty('search', 'Konten tidak ditemukan', 'Konten mungkin sudah dihapus atau berada di channel lain.', '<a class="btn primary" href="#/library">Ke Content Library</a>') + '</div>');
ui.picker = step => {
  if (!S.ch) return CC.setView('<div class="card">' + CC.empty('file', 'Belum ada channel', 'Buat channel dulu.', '<a class="btn primary" href="#/channel">Buat channel</a>') + '</div>');
  const list = S.contents.filter(c => c.Status !== 'Rejected').sort((a, b) => String(a.TanggalTarget || '9').localeCompare(String(b.TanggalTarget || '9')));
  const title = (CC.STEPS.find(s => s[0] === step) || [0, 'Studio'])[1];
  CC.setView('<div class="ph-head"><div><h1>' + esc(title) + '</h1><p>Pilih konten yang akan dikerjakan.</p></div></div><div class="card">' + (list.length ? '<input type="search" id="pkq" placeholder="Cari judul…" style="margin-bottom:10px"><div id="pkl">' + pickList(list, step) + '</div>' : CC.empty('spark', 'Belum ada konten', 'Generate ide atau batch kalender terlebih dulu.', '<a class="btn primary" href="#/ide">Generate ide</a>')) + '</div>');
  const q = $('#pkq'); if (q) q.oninput = () => { const t = q.value.toLowerCase(); $('#pkl').innerHTML = pickList(list.filter(c => (c.Judul + c.Premis + c.ContentID).toLowerCase().includes(t)), step); CC.hydrate($('#pkl')); };
};
function pickList(list, step) { return list.slice(0, 80).map(c => '<a class="li" href="#/' + step + '/' + encodeURIComponent(c.ContentID) + '" data-pf="' + esc(c.ContentID) + '"><div class="t"><b>' + esc(c.Judul) + '</b><span>' + esc(c.ContentID) + ' · ' + (c.TanggalTarget ? D.short(c.TanggalTarget) : 'tanpa tanggal') + ' · ' + esc(c.Kategori) + '</span></div>' + CC.pill(c.Status) + '</a>').join('') || '<p class="muted">Tidak ada hasil.</p>'; }
ACT['st.pick'] = async el => {
  const step = el.dataset.step, list = S.contents.filter(c => c.Status !== 'Rejected').sort((a, b) => String(a.TanggalTarget || '9').localeCompare(String(b.TanggalTarget || '9')));
  const m = CC.modal({ title: 'Pilih konten', size: 'wide', actions: false, body: '<input type="search" id="pkq2" placeholder="Cari judul, ID, tokoh…"><div id="pkl2" style="max-height:55dvh;overflow:auto"></div>', onOpen: (root, close) => {
    const draw = () => { const t = $('#pkq2', root).value.toLowerCase(); $('#pkl2', root).innerHTML = list.filter(c => !t || (c.Judul + c.ContentID + c.Tokoh + c.Premis).toLowerCase().includes(t)).slice(0, 60).map(c => '<button type="button" class="li" data-id="' + esc(c.ContentID) + '" style="width:100%;border:0;background:none;text-align:left;cursor:pointer"><div class="t"><b>' + esc(c.Judul) + '</b><span>' + esc(c.ContentID) + ' · ' + (c.TanggalTarget ? D.short(c.TanggalTarget) : 'tanpa tanggal') + '</span></div>' + CC.pill(c.Status) + '</button>').join('') || '<p class="muted">Tidak ada hasil.</p>'; CC.hydrate(root); };
    $('#pkq2', root).oninput = draw; draw(); root.onclick = e => { const b = e.target.closest('[data-id]'); if (b) { close(b.dataset.id); } };
  } });
  const id = await m; if (id) CC.open(id, step);
};

/* memuat konten + detail dengan SWR; render(d, c) dipanggil bila route masih sama */
ui.mount = (step, id, render) => {
  const path = R.cur.path, c = S.byId[id];
  if (!id) { ui.picker(step); return; }
  const go = d => { if (!R.cur || R.cur.path !== path) return; if (!S.byId[id] && d && d.content) CC.upsert(d.content); render(d, S.byId[id] || d.content); };
  CC.setLast(id);
  const hit = CC.cachedDetail(id);
  if (hit) { go(hit); return; }
  if (c) CC.setView(ui.skeleton(c, step));
  CC.detail(id).then(go, e => { if (e.code === 'NOT_FOUND') ui.notFound(); else { CC.err(e); if (c) CC.setView(ui.frame(c, step, null, '<div class="card">' + CC.empty('alert', 'Gagal memuat detail', e.message, '<button class="btn" data-act="st.retry">Coba lagi</button>') + '</div>')); } });
};
ACT['st.retry'] = () => R.render();
/** Terapkan hasil server ke cache detail + store. */
ui.apply = (id, fn) => { CC.touchDetail(id, fn); };
ui.setContent = c => { if (c) { CC.upsert(c); CC.touchDetail(c.ContentID, d => { d.content = S.byId[c.ContentID]; }); } };
window.addEventListener('beforeunload', e => { if (ui.pending && ui.pending.dirty()) { e.preventDefault(); e.returnValue = ''; } });

/* ---------- Studio Cerita ---------- */
const VAR = [['ubah_hook', 'Ubah Hook', 'bolt'], ['ubah_ending', 'Ubah Ending', 'flag'], ['ubah_tokoh', 'Ubah Tokoh', 'user'], ['ubah_lokasi', 'Ubah Lokasi', 'pin'], ['lebih_emosional', 'Lebih Emosional', 'mood'], ['lebih_ringan', 'Lebih Ringan', 'sun'], ['lebih_realistis', 'Lebih Realistis', 'check'], ['tanpa_twist', 'Tanpa Twist', 'x'], ['ubah_konflik', 'Ubah Konflik', 'refresh'], ['ubah_sudut_pandang', 'Ubah Sudut Pandang', 'eye'], ['ubah_tone', 'Ubah Tone', 'mic'], ['percepat_durasi', 'Percepat Durasi', 'gauge'], ['ubah_durasi', 'Ubah Durasi', 'clock']];
const words = t => (String(t || '').trim().match(/\S+/g) || []).length;
function pacing(c, text) {
  const wpm = +S.settings.WPM || 135, dur = c.DurasiDetik || 55, target = Math.round(dur * wpm / 60), w = words(text), est = Math.round(w / wpm * 60), diff = target ? (w - target) / target : 0;
  const lbl = !w ? ['—', ''] : Math.abs(diff) <= .12 ? ['Optimal', ''] : diff < 0 ? ['Terlalu pendek', 'warn'] : ['Terlalu panjang', 'bad'];
  return { w, est, target, wpm, lbl };
}
function pacingHtml(c, text) { const p = pacing(c, text); return '<span class="mono small" style="font-weight:600">' + p.w + ' kata</span><span class="tagx ' + p.lbl[1] + '">Estimasi ' + p.est + ' dtk (' + p.lbl[0] + ')</span><span class="small muted">Target ≈ ' + p.target + ' kata · tempo ' + p.wpm + ' WPM</span><div class="bar ' + (p.lbl[1] || 'acc') + '" style="flex:1;min-width:90px"><i style="width:' + Math.min(100, p.target ? p.w / p.target * 100 : 0) + '%"></i></div>'; }
function simCard(c, d) {
  const sc = +c.SkorKemiripan || 0, lv = c.LevelKemiripan || 'Rendah', col = CC.SIMC[lv] || '#10B981';
  return '<div class="card" id="simCard"><div class="card-h"><h3>' + icon('shield') + 'Anti-Repetisi 365</h3>' + CC.sim(lv) + '</div><div class="muted small" style="margin-bottom:6px">Skor kemiripan algoritma: <b style="color:' + col + '">' + sc + '%</b></div><div class="bar"><i style="width:' + sc + '%;background:' + col + '"></i></div><p class="small" style="margin-top:10px">' + esc(c.CatatanKemiripan || 'Tidak ada kemiripan berarti dengan konten lain.') + '</p><p class="small muted" style="margin-top:6px">Indikator internal berbasis metadata — bukan jaminan keunikan.</p>' + (CC.canEdit() ? '<button class="btn sm" style="margin-top:10px" data-act="ce.sim">' + icon('refresh', 'i16') + 'Periksa ulang</button>' : '') + '</div>';
}
function versions(d) {
  return '<div class="card"><div class="card-h"><h3>' + icon('rewind') + 'Riwayat Versi</h3></div><div class="stack s8">' + (d.scripts.length ? d.scripts.map((s, i) => '<div class="ver ' + (i === 0 ? 'on' : '') + '"><div style="flex:1;min-width:0"><b>v' + s.Versi + ' · ' + (s.Sumber === 'Manual' ? 'Edit manual' : s.Sumber === 'AI-Variasi' ? 'Variasi AI' : 'AI') + (s.Disetujui ? ' <span class="pill" style="--c:#10B981">Disetujui</span>' : '') + '</b><br><small>' + CC.relTime(s.DibuatPada) + ' · ' + s.JumlahKata + ' kata' + (s.Catatan ? ' · ' + esc(s.Catatan) : '') + '</small></div>' + (i === 0 ? '<span class="pill" style="--c:#4F46E5">Aktif</span>' : CC.canEdit() ? '<button class="btn xs" data-act="ce.restore" data-id="' + esc(s.ScriptID) + '" title="Pulihkan sebagai versi terbaru">' + icon('rewind', 'i16') + 'Pulihkan</button>' : '') + '</div>').join('') : '<p class="muted small">Belum ada versi naskah.</p>') + '</div></div>';
}
function endings(sc) { const a = sc && sc.AlternatifEnding || []; return a.length ? '<div class="card"><div class="card-h"><h3>' + icon('flag') + 'Alternatif ending</h3></div><div class="stack s8">' + a.map(x => '<button class="vbtn" data-act="ce.copyend" data-t="' + esc(x) + '" style="min-height:0">' + esc(x) + '</button>').join('') + '</div></div>' : ''; }
function detailCard(c) {
  const cats = CC.catList(); if (c.Kategori && !cats.includes(c.Kategori)) cats.push(c.Kategori);
  const ed = CC.canEdit() ? '' : 'disabled';
  const f = (l, k, o) => CC.fld(l, k, c[k], Object.assign({ attrs: ed }, o || {}));
  return '<details class="card" id="detCard"><summary style="cursor:pointer;font:600 16px var(--fh);display:flex;gap:8px;align-items:center">' + icon('bulb') + 'Detail ide &amp; metadata <span class="small muted" style="font:400 12px var(--fb)">(tokoh, lokasi, konflik, twist…)</span></summary><div class="stack" style="margin-top:14px"><div class="grid g2">' + f('Kategori', 'Kategori', { options: cats }) + f('Tipe hook', 'TipeHook', { options: [''].concat(CC.TIPE_HOOK) }) + f('Tokoh', 'Tokoh') + f('Profesi', 'Profesi') + f('Lokasi', 'Lokasi') + f('Emosi dominan', 'Emosi', { options: CC.EMOSI.concat(c.Emosi && !CC.EMOSI.includes(c.Emosi) ? [c.Emosi] : []) }) + '</div>' + f('Premis', 'Premis', { rows: 2 }) + '<div class="grid g2">' + f('Konflik', 'Konflik', { rows: 2 }) + f('Twist / ending', 'Twist', { rows: 2 }) + '</div><div class="grid g3">' + f('Pesan moral', 'PesanMoral') + f('Durasi (detik)', 'DurasiDetik', { type: 'number', attrs: ed + ' min="15" max="90"' }) + f('CTA', 'CTA') + f('Tanggal tayang', 'TanggalTarget', { type: 'date' }) + f('Jam tayang', 'JamTayang', { type: 'time' }) + f('PIC', 'PIC', { attrs: ed + ' list="kontakList"' }) + '</div><datalist id="kontakList">' + S.kontak.map(k => '<option value="' + esc(k.Nama) + '">').join('') + '</datalist>' + (CC.canEdit() ? '<div class="row"><button class="btn primary sm" data-act="ce.saveDetail">Simpan detail</button><span class="small muted">Kemiripan dihitung ulang otomatis.</span></div>' : '') + '</div></details>';
}

function renderCerita(d, c) {
  const sc = d.script, text = sc ? sc.Teks : '', canE = CC.canEdit(); let last = text, timer = 0, saving = false;
  const hookBlock = '<div class="card"><div class="card-h"><h3>' + icon('bolt') + 'Hook (0–3 detik)</h3>' + (c.TipeHook ? '<span class="tag">' + esc(c.TipeHook) + '</span>' : '') + '</div><div class="taw"><textarea id="ceHook" rows="2" maxlength="300" ' + (canE ? '' : 'disabled') + ' placeholder="Kalimat pembuka yang menahan penonton…">' + esc(c.Hook) + '</textarea></div></div>';
  const struct = sc && sc.Struktur ? '<div class="card"><div class="tabs" style="margin-bottom:10px">' + [['opening', 'Pembukaan'], ['conflict', 'Konflik'], ['climax', 'Klimaks'], ['resolution', 'Resolusi'], ['message', 'Pesan Moral']].map((x, i) => '<button class="tab ' + (i ? '' : 'on') + '" data-act="ce.struct" data-k="' + x[0] + '">' + x[1] + '</button>').join('') + '</div><p id="ceStruct" class="muted">' + esc(sc.Struktur.opening || '') + '</p></div>' : '';
  CC.setView(ui.frame(c, 'cerita', d,
    '<div class="split"><div class="stack">' + detailCard(c) + hookBlock +
    '<div class="card" id="scriptCard" style="padding:0"><div style="padding:16px 16px 8px" class="row wrap"><h3 style="flex:1">' + icon('file') + ' Naskah voice-over</h3>' + (canE ? '<button class="btn ai sm" data-act="ce.gen">' + icon('spark', 'i16') + (sc ? 'Generate ulang' : 'Generate naskah AI') + '</button>' : '') + '</div>' +
    '<div class="taw" style="padding:0 16px"><textarea id="ceText" class="script" ' + (canE ? '' : 'disabled') + ' placeholder="Tulis naskah di sini, atau generate dengan AI. Tulis hanya kalimat yang diucapkan.">' + esc(text) + '</textarea><span class="cnt" id="ceCnt" style="right:26px"></span></div>' +
    '<div class="pace" id="cePace" style="margin:12px 16px 16px"></div></div>' + struct + endings(sc) + '</div>' +
    '<aside class="stack"><div class="card"><div class="card-h"><h3>' + icon('spark') + 'Asisten &amp; Variasi</h3></div><p class="small muted" style="margin-bottom:10px">Transformasi naskah menjadi versi baru (versi lama tetap tersimpan).</p>' + (canE ? CC.fld('Catatan untuk AI (opsional)', 'vInstr', '', { ph: 'Mis. buat lebih lokal Jawa Tengah' }) : '') + '<div class="vgrid" style="margin-top:10px">' + VAR.map(v => '<button class="vbtn" data-act="ce.var" data-t="' + v[0] + '" ' + (canE && sc ? '' : 'disabled') + '>' + icon(v[2]) + esc(v[1]) + '</button>').join('') + '</div>' + (sc ? '' : '<p class="small muted" style="margin-top:8px">Buat naskah dulu untuk memakai variasi.</p>') + '</div>' + simCard(c, d) + versions(d) + '</aside></div>' +
    '<div class="actbar"><span class="saved" id="ceSaved">' + icon('check', 'i16') + 'Tersimpan</span><div class="sp"></div><button class="btn sm" data-act="ce.export">' + icon('dl', 'i16') + '<span class="hide-s">Export TXT</span></button><button class="btn sm" data-act="ce.copy">' + icon('copy', 'i16') + '<span class="hide-s">Copy</span></button>' + (canE ? '<button class="btn sm" data-act="ce.saveNow">Simpan draft</button><button class="btn sm" style="background:#047857;border-color:#047857;color:#fff" data-act="ce.approve">' + icon('shield', 'i16') + 'Approve</button>' : '') + '<a class="btn sm primary" href="#/storyboard/' + encodeURIComponent(c.ContentID) + '">Lanjut ke Storyboard ' + icon('arrow', 'i16') + '</a></div>', { titleEdit: true }));

  const ta = $('#ceText'), saved = $('#ceSaved'), id = c.ContentID;
  const upPace = () => { $('#cePace').innerHTML = pacingHtml(c, ta.value); $('#ceCnt').textContent = ta.value.length + '/6000'; CC.hydrate($('#cePace')); }; upPace();
  const setSaved = (s, ok) => { saved.innerHTML = (ok === false ? icon('alert', 'i16') : ok ? icon('check', 'i16') : '<span class="spin" style="width:12px;height:12px;border-width:2px"></span>') + s; saved.style.color = ok === false ? 'var(--bad)' : ''; };
  const save = async (newVer) => {
    if (!canE || saving) return; const v = ta.value; if (v === last && !newVer) return; if (v.trim().length < 10) return setSaved('Naskah terlalu pendek untuk disimpan', false);
    saving = true; setSaved('Menyimpan…');
    try { const r = await CC.api('script.save', { contentId: id, teks: v, versiBaru: !!newVer }); last = v; const s = r.script; ui.apply(id, dd => { const i = dd.scripts.findIndex(x => x.ScriptID === s.ScriptID); if (i < 0) dd.scripts.unshift(s); else dd.scripts[i] = s; dd.script = dd.scripts[0]; }); ui.setContent(r.content); setSaved('Tersimpan otomatis', true); const vc = $('aside .card:last-child'); if (vc && /Riwayat/.test(vc.textContent)) { const nd = CC.cachedDetail(id); vc.outerHTML = versions(nd); CC.hydrate($('aside')); } }
    catch (e) { setSaved('Gagal menyimpan — ' + e.message, false); } finally { saving = false; if (ta.value !== last && document.body.contains(ta)) timer = setTimeout(() => save(), 1200); }
  };
  ui.pending = { dirty: () => ta && ta.value !== last, flush: () => { clearTimeout(timer); return save(); } };
  ta.addEventListener('input', () => { upPace(); setSaved('Belum disimpan…', null); saved.querySelector('.spin') && (saved.innerHTML = ''); clearTimeout(timer); timer = setTimeout(() => save(), 1500); });
  const hk = $('#ceHook'); if (hk) { const sh = CC.debounce(async () => { try { const r = await CC.api('content.save', { ContentID: id, Hook: hk.value }); ui.setContent(r.content); } catch (e) { CC.err(e); } }, 1200); hk.addEventListener('input', sh); }
  const ti = $('#stTitle'); if (ti) { let o = c.Judul; ti.addEventListener('change', async () => { const v = ti.value.trim(); if (!v) { ti.value = o; return; } try { const r = await CC.api('content.save', { ContentID: id, Judul: v }); o = v; ui.setContent(r.content); const sc2 = $('#simCard'); if (sc2) { sc2.outerHTML = simCard(S.byId[id], CC.cachedDetail(id)); CC.hydrate($('aside')); } CC.toast('Judul diperbarui', 'ok'); } catch (e) { ti.value = o; CC.err(e); } }); }
  ui.cur = { id, ta, save, setSaved, getText: () => ta.value, rerender: () => { if (ui.cleanupFn) ui.cleanupFn(); const d2 = CC.cachedDetail(id); if (d2) renderCerita(d2, S.byId[id]); } };
  ui.cleanupFn = () => { clearTimeout(timer); if (ui.pending && ui.pending.dirty()) { ui.pending.flush(); } ui.pending = null; ui.cur = null; ui.cleanupFn = null; };
}
const cur = () => ui.cur;
ACT['ce.struct'] = el => { const d = CC.cachedDetail(cur().id), s = d.script && d.script.Struktur; $$('.tab', el.parentNode).forEach(t => t.classList.toggle('on', t === el)); $('#ceStruct').textContent = s ? s[el.dataset.k] || '' : ''; };
ACT['ce.copyend'] = el => CC.copy(el.dataset.t, 'Alternatif ending disalin');
ACT['ce.copy'] = () => CC.copy(cur().getText(), 'Naskah disalin');
ACT['ce.export'] = () => { const c = S.byId[cur().id]; CC.download(c.ContentID + '_naskah.txt', 'text/plain', c.Judul + '\n\n' + cur().getText() + '\n'); };
ACT['ce.saveNow'] = el => CC.run(el, async () => { clearTimeout(0); await cur().save(true); CC.toast('Versi naskah tersimpan', 'ok'); });
ACT['ce.saveDetail'] = el => CC.run(el, async () => {
  const root = $('#detCard'), o = CC.formData(root); const id = cur().id; o.ContentID = id; o.DurasiDetik = +o.DurasiDetik || 55;
  const r = await CC.api('content.save', o); ui.setContent(r.content); CC.toast('Detail ide disimpan', 'ok'); const sc = $('#simCard'); if (sc) { sc.outerHTML = simCard(S.byId[id], CC.cachedDetail(id)); CC.hydrate($('aside')); }
  const t = cur(); if (t) { $('#cePace').innerHTML = pacingHtml(S.byId[id], t.getText()); CC.hydrate($('#cePace')); }
});
ACT['ce.sim'] = el => CC.run(el, async () => { const id = cur().id, r = await CC.api('content.similarity', { contentId: id }), s = r.similarity; const p = CC.patch(id, { SkorKemiripan: s.score, LevelKemiripan: s.level, CatatanKemiripan: s.notes }); $('#simCard').outerHTML = simCard(S.byId[id]); CC.hydrate($('aside')); CC.toast('Kemiripan diperiksa ulang: ' + s.level, 'ok'); });
ACT['ce.restore'] = el => CC.run(el, async () => {
  const id = cur().id; await ui.pending.flush(); const r = await CC.api('script.restore', { contentId: id, scriptId: el.dataset.id });
  ui.apply(id, d => { d.scripts.unshift(r.script); d.script = r.script; }); CC.toast('Dipulihkan sebagai v' + r.script.Versi, 'ok'); cur().rerender();
});
ACT['ce.approve'] = el => CC.run(el, async () => {
  const id = cur().id; await ui.pending.flush(); const r = await CC.api('script.approve', { contentId: id }); ui.setContent(r.content);
  ui.apply(id, d => { d.scripts.forEach(s => { s.Disetujui = s.ScriptID === r.approvedId ? 1 : 0; }); }); CC.toast('Naskah disetujui', 'ok', { label: 'Storyboard', fn: () => CC.open(id, 'storyboard') }); cur().rerender();
});
function genBusy(msg) { const card = $('#scriptCard'); if (card) { const ta = $('#ceText'); ta.style.display = 'none'; const p = document.createElement('div'); p.className = 'prog'; p.id = 'genProg'; p.innerHTML = '<div class="spin"></div><b>' + esc(msg) + '</b><span class="muted small">Biasanya 10–30 detik. Jangan tutup halaman ini.</span>'; ta.parentNode.insertBefore(p, ta); } }
function genDone() { const p = $('#genProg'); if (p) p.remove(); const ta = $('#ceText'); if (ta) ta.style.display = ''; }
ACT['ce.gen'] = async el => {
  const t = cur(), id = t.id; if (t.getText().trim() && !(await CC.confirm('Naskah saat ini akan tetap tersimpan sebagai versi lama, dan AI membuat versi baru. Lanjutkan?', 'Generate'))) return;
  if (ui.pending) await ui.pending.flush();
  const instruksi = ($('[name=vInstr]') || {}).value || ''; let force = false;
  for (;;) {
    CC.busy(el, true); genBusy('AI sedang menulis naskah…');
    try {
      const r = await CC.api('script.generate', { contentId: id, instruksi, force });
      if (r.needsConfirm) { genDone(); CC.busy(el, false); const s = r.similarity; const ok = await CC.confirm('Kemiripan ' + s.score + '% (' + s.level + ') terhadap konten lain: ' + (s.notes || '') + '. Tetap buat naskah?', 'Tetap generate', false, 'Ide terlalu mirip'); if (!ok) return; force = true; continue; }
      ui.apply(id, d => { d.scripts.unshift(r.script); d.script = r.script; }); ui.setContent(r.content); S.usage = r.usage || S.usage; CC.renderChrome(); CC.toast('Naskah v' + r.script.Versi + ' dibuat · ' + r.script.JumlahKata + ' kata', 'ok'); break;
    } catch (e) { genDone(); CC.busy(el, false); CC.err(e); return; }
  }
  CC.busy(el, false); R.cur && R.cur.name === 'cerita' && t.rerender();
};
ACT['ce.var'] = async el => {
  const t = cur(), id = t.id, tipe = el.dataset.t; const body = { contentId: id, tipe, instruksi: ($('[name=vInstr]') || {}).value || '' };
  if (tipe === 'ubah_tone') { const v = await CC.modal({ title: 'Ubah tone', body: CC.fld('Tone yang diinginkan', 't', '', { ph: 'Mis. santai, hangat, reflektif' }), actions: [{ label: 'Batal', value: null }, { label: 'Terapkan', cls: 'primary', fn: r => $('[name=t]', r).value.trim() }] }); if (!v) return; body.instruksi = (body.instruksi + ' Tone: ' + v).trim(); }
  if (tipe === 'ubah_durasi') { const v = await CC.modal({ title: 'Ubah durasi', body: CC.fld('Durasi baru (detik)', 'd', S.byId[id].DurasiDetik || 55, { type: 'number', attrs: 'min="20" max="90"' }), actions: [{ label: 'Batal', value: null }, { label: 'Terapkan', cls: 'primary', fn: r => +$('[name=d]', r).value }] }); if (!v) return; body.durasi = v; }
  if (ui.pending) await ui.pending.flush();
  CC.busy(el, true); genBusy('Membuat variasi: ' + el.textContent.trim() + '…');
  try { const r = await CC.api('script.variation', body); ui.apply(id, d => { d.scripts.unshift(r.script); d.script = r.script; }); ui.setContent(r.content); S.usage = r.usage || S.usage; CC.renderChrome(); CC.toast('Variasi dibuat sebagai v' + r.script.Versi, 'ok'); t.rerender(); }
  catch (e) { genDone(); CC.err(e); } finally { CC.busy(el, false); }
};

R.add('cerita', /^\/cerita(?:\/([^/]+))?\/?$/, id => { ui.mount('cerita', id, (d, c) => { renderCerita(d, c); }); return () => { if (ui.cleanupFn) ui.cleanupFn(); }; });
})();
