/* p-media.js — Storyboard, Visual Prompt, Voice-over, Subtitle, Caption & Hashtag, Rilis (status, checklist, publikasi, analitik). */
(function () {
'use strict';
const { $, $$, esc, icon, S, R, D, ACT, INP, CHG, ST } = CC, ui = CC.studio;
const canE = () => CC.canEdit(), cid = () => M && M.id;
let M = null;                                   // state halaman aktif {id, d, c, saver, sc, ...}

function saver(fn, setLbl) {
  let t = 0, dirty = false, busy = false;
  const run = async () => { if (busy || !dirty) return; busy = true; dirty = false; setLbl('Menyimpan…'); try { await fn(); setLbl('Tersimpan otomatis', true); } catch (e) { dirty = true; setLbl('Gagal menyimpan: ' + e.message + ' — klik Simpan untuk mencoba lagi', false); } finally { busy = false; } };
  return { mark() { dirty = true; setLbl('Belum disimpan…'); clearTimeout(t); t = setTimeout(run, 1800); }, flush() { clearTimeout(t); t = 0; return run(); }, dirty: () => dirty || busy };
}
const lbl = (s, ok) => { const e = $('#svLbl'); if (!e) return; e.innerHTML = (ok === false ? icon('alert', 'i16') : ok ? icon('check', 'i16') : '') + esc(s); e.style.color = ok === false ? 'var(--bad)' : ''; };
function bar(next, nextLbl, extra) { return '<div class="actbar"><span class="saved" id="svLbl">' + icon('check', 'i16') + 'Tersimpan</span><div class="sp"></div>' + (extra || '') + (canE() ? '<button class="btn sm" data-act="md.save">Simpan</button>' : '') + (next ? '<a class="btn sm primary" href="#/' + next + '/' + encodeURIComponent(M.id) + '">' + esc(nextLbl) + ' ' + icon('arrow', 'i16') + '</a>' : '') + '</div>'; }
function begin(step, d, c, saveFn) {
  M = { id: c.ContentID, d, c, step };
  M.saver = saver(saveFn || (async () => { }), lbl); ui.pending = { dirty: () => M && M.saver.dirty(), flush: () => M.saver.flush() };
}
function leave() { if (M && M.vt) clearTimeout(M.vt); if (M && M.saver && M.saver.dirty()) M.saver.flush(); ui.pending = null; M = null; }
ACT['md.save'] = el => CC.run(el, async () => { await M.saver.flush(); CC.toast('Tersimpan', 'ok'); });
const needScript = (c, d, msg) => '<div class="card">' + CC.empty('file', msg, 'Selesaikan langkah sebelumnya terlebih dulu.', '<a class="btn primary" href="#/cerita/' + encodeURIComponent(c.ContentID) + '">Ke Studio Cerita</a>') + '</div>';
const reg = (step, fn) => R.add(step, new RegExp('^/' + step + '(?:/([^/]+))?/?$'), id => { ui.mount(step, id, (d, c) => fn(d, c)); return leave; });
const aiOff = () => !(S.ai.openai || S.ai.anthropic || S.ai.gemini);
const aiWarn = () => aiOff() ? '<div class="card flat" style="border-color:var(--warn)"><div class="row">' + icon('alert') + '<div style="flex:1"><b>API key AI belum diisi.</b><div class="small muted">Fitur generate nonaktif sampai key diisi.</div></div><a class="btn sm" href="#/settings/ai">Isi key</a></div></div>' : '';

/* =========================== STORYBOARD =========================== */
const SCF = [['ShotType', 'Shot'], ['Kamera', 'Kamera'], ['Lighting', 'Lighting'], ['Transisi', 'Transisi']];
function sceneCard(s, i, n) {
  const e = canE() ? '' : 'disabled';
  const inp = (k, l, t) => '<label class="fld"><span class="small">' + l + '</span><input type="text" data-in="sb.f" data-i="' + i + '" data-k="' + k + '" value="' + esc(s[k]) + '" ' + e + '></label>';
  return '<div class="scene" data-i="' + i + '"><div class="no">' + (i + 1) + '</div><div class="stack s12"><div class="row wrap"><span class="tm">' + fmtT(startOf(i)) + '</span><label class="row small muted" style="gap:6px">Durasi <input type="number" min="1" max="60" step="0.5" value="' + esc(s.DurasiDetik) + '" data-in="sb.f" data-i="' + i + '" data-k="DurasiDetik" style="width:70px;height:30px" ' + e + '> dtk</label><div class="sp"></div>' +
    (canE() ? '<button class="btn xs ai" data-act="sb.regen" data-i="' + i + '" title="Buat ulang visual scene ini">' + icon('refresh', 'i16') + 'Visual ulang</button><button class="icon-btn" data-act="sb.up" data-i="' + i + '" ' + (i ? '' : 'disabled') + ' aria-label="Naikkan">' + icon('up', 'i16') + '</button><button class="icon-btn" data-act="sb.dn" data-i="' + i + '" ' + (i < n - 1 ? '' : 'disabled') + ' aria-label="Turunkan">' + icon('down', 'i16') + '</button><button class="icon-btn" data-act="sb.del" data-i="' + i + '" aria-label="Hapus scene">' + icon('trash', 'i16') + '</button>' : '') + '</div>' +
    '<label class="fld"><span class="small">Narasi</span><textarea rows="2" data-in="sb.f" data-i="' + i + '" data-k="Narasi" ' + e + '>' + esc(s.Narasi) + '</textarea></label>' +
    '<label class="fld"><span class="small">Deskripsi visual</span><textarea rows="2" data-in="sb.f" data-i="' + i + '" data-k="DeskripsiVisual" ' + e + '>' + esc(s.DeskripsiVisual) + '</textarea></label>' +
    '<div class="sgrid">' + SCF.map(f => inp(f[0], f[1])).join('') + '</div>' +
    '<details><summary class="small muted" style="cursor:pointer">Detail lain (karakter, ekspresi, aksi, lokasi, SFX, subtitle)</summary><div class="sgrid" style="margin-top:8px">' + inp('CatatanKarakter', 'Karakter') + inp('Ekspresi', 'Ekspresi') + inp('Aksi', 'Aksi') + inp('Lokasi', 'Lokasi') + inp('SFX', 'SFX') + inp('Subtitle', 'Subtitle') + '</div></details></div></div>';
}
const fmtT = s => { s = Math.max(0, +s || 0); const m = Math.floor(s / 60), r = s - m * 60; return String(m).padStart(2, '0') + ':' + (r < 10 ? '0' : '') + r.toFixed(r % 1 ? 1 : 0); };
const startOf = i => M.sc.slice(0, i).reduce((a, s) => a + (+s.DurasiDetik || 0), 0);
const total = () => M.sc.reduce((a, s) => a + (+s.DurasiDetik || 0), 0);
function sbRender() {
  const c = M.c, d = M.d, tgt = c.DurasiDetik || 55, tot = total(), cl = M.lock || {};
  const sum = '<div class="card"><div class="row wrap"><div class="stat"><span class="l">Scene</span><span class="n">' + M.sc.length + '</span></div><div class="stat"><span class="l">Total durasi</span><span class="n" style="color:' + (Math.abs(tot - tgt) > 6 ? 'var(--warn)' : 'inherit') + '">' + fmtT(tot) + '</span><span class="small muted">target ' + tgt + ' dtk</span></div><div class="sp"></div>' +
    (canE() ? '<select id="sbN" style="width:auto;height:36px">' + [4, 5, 6, 7, 8, 9, 10].map(n => '<option ' + (n === (M.sc.length || 6) ? 'selected' : '') + '>' + n + '</option>').join('') + '</select><button class="btn ai" data-act="sb.gen">' + icon('spark') + (M.sc.length ? 'Generate ulang' : 'Generate storyboard') + '</button>' : '') + '</div>' + (M.sc.length && Math.abs(tot - tgt) > 6 ? '<p class="small" style="color:var(--warn);margin-top:6px">Total durasi scene berbeda dari target konten (' + tgt + ' dtk). Sesuaikan durasi scene atau ubah durasi konten.</p>' : '') + '</div>';
  const lock = '<div class="card"><div class="card-h"><h3>' + icon('lock') + 'Character Lock</h3></div><p class="small muted" style="margin-bottom:10px">Ciri tokoh &amp; setting yang dipakai konsisten di semua prompt visual.</p><div class="grid g2">' + [['protagonist', 'Tokoh utama'], ['secondary', 'Tokoh pendukung'], ['outfit', 'Pakaian / ciri fisik'], ['setting', 'Setting'], ['style_prefix', 'Awalan gaya prompt']].map(f => CC.fld(f[1], 'cl.' + f[0], cl[f[0]] || '', { attrs: (canE() ? '' : 'disabled') + ' data-in="sb.lock" data-k="' + f[0] + '"' })).join('') + '</div></div>';
  CC.setView(ui.frame(c, 'storyboard', d, aiWarn() + '<div class="stack">' + sum + (M.sc.length ? lock + '<div class="stack" id="scList">' + M.sc.map((s, i) => sceneCard(s, i, M.sc.length)).join('') + '</div>' + (canE() ? '<button class="btn" data-act="sb.add">' + icon('plus') + 'Tambah scene</button>' : '') : '<div class="card">' + CC.empty('film', 'Belum ada storyboard', d.script ? 'Pecah naskah menjadi 6–8 scene dengan durasi, shot, dan prompt visual.' : 'Buat naskah dulu di Studio Cerita.', d.script ? '' : '<a class="btn primary" href="#/cerita/' + encodeURIComponent(c.ContentID) + '">Ke Studio Cerita</a>') + '</div>') + '</div>' + bar('visual', 'Lanjut ke Visual Prompt')));
}
function renderStoryboard(d, c) {
  begin('storyboard', d, c, async () => { const r = await CC.api('scene.save', { contentId: M.id, scenes: M.sc, charLock: M.lock }); M.sc = r.scenes; ui.apply(M.id, dd => { dd.scenes = r.scenes; if (M.lock) dd.paket.CharLock = M.lock; }); });
  M.sc = JSON.parse(JSON.stringify(d.scenes)); M.lock = d.paket.CharLock ? Object.assign({}, d.paket.CharLock) : null; sbRender();
}
INP['sb.f'] = el => { const s = M.sc[+el.dataset.i]; s[el.dataset.k] = el.dataset.k === 'DurasiDetik' ? +el.value : el.value; M.saver.mark(); if (el.dataset.k === 'DurasiDetik') { const tt = $$('.scene .tm'); tt.forEach((t, i) => { t.textContent = fmtT(startOf(i)); }); } };
INP['sb.lock'] = el => { M.lock = M.lock || {}; M.lock[el.dataset.k] = el.value; M.saver.mark(); };
const mv = (i, j) => { const a = M.sc; [a[i], a[j]] = [a[j], a[i]]; M.saver.mark(); sbRender(); };
ACT['sb.up'] = el => mv(+el.dataset.i, +el.dataset.i - 1); ACT['sb.dn'] = el => mv(+el.dataset.i, +el.dataset.i + 1);
ACT['sb.del'] = async el => { if (M.sc.length <= 1) return CC.toast('Minimal satu scene.', 'err'); M.sc.splice(+el.dataset.i, 1); M.saver.mark(); sbRender(); };
ACT['sb.add'] = () => { M.sc.push({ SceneID: '', NoScene: M.sc.length + 1, Narasi: '', DeskripsiVisual: '', ShotType: 'Medium', Kamera: 'static', Lighting: '', Transisi: 'cut', DurasiDetik: 5, PromptGambar: '', PromptVideo: '', NegativePrompt: '', Subtitle: '', SFX: '', CatatanKarakter: '', Ekspresi: '', Aksi: '', Lokasi: '' }); M.saver.mark(); sbRender(); };
ACT['sb.gen'] = async el => {
  if (M.sc.length && !(await CC.confirm('Scene yang ada (termasuk edit manual & prompt) akan diganti hasil AI. Lanjutkan?', 'Generate ulang'))) return;
  const id = M.id; CC.busy(el, true); const box = $('#scList') || $('.card'); const n = +($('#sbN') || {}).value || 0;
  box.insertAdjacentHTML('afterbegin', '<div class="card prog" id="sbProg"><div class="spin"></div><b>AI sedang menyusun storyboard…</b><span class="muted small">Biasanya 15–45 detik.</span></div>');
  try { const r = await CC.api('scene.generate', { contentId: id, count: n }); ui.apply(id, dd => { dd.scenes = r.scenes; dd.paket.CharLock = r.charLock; dd.paket.MusikSFX = r.musikSFX; }); S.usage = r.usage || S.usage; CC.renderChrome(); if (M && M.id === id) { M.sc = JSON.parse(JSON.stringify(r.scenes)); M.lock = r.charLock; sbRender(); } CC.toast(r.scenes.length + ' scene dibuat', 'ok'); }
  catch (e) { const p = $('#sbProg'); if (p) p.remove(); CC.err(e); } finally { CC.busy(el, false); }
};
ACT['sb.regen'] = async el => {
  const i = +el.dataset.i, s = M.sc[i]; if (!s.SceneID) { await M.saver.flush(); } const no = M.sc[i].NoScene || i + 1; CC.busy(el, true);
  try { await M.saver.flush(); const r = await CC.api('scene.regenerate', { contentId: M.id, noScene: i + 1 }); M.sc[i] = r.scene; ui.apply(M.id, dd => { dd.scenes[i] = r.scene; }); sbRender(); CC.toast('Visual scene ' + (i + 1) + ' dibuat ulang', 'ok'); } catch (e) { CC.err(e); } finally { CC.busy(el, false); }
};
reg('storyboard', renderStoryboard);

/* =========================== VISUAL PROMPT =========================== */
function vpRender() {
  const c = M.c, d = M.d, cfg = M.cfg, e = canE() ? '' : 'disabled';
  const rows = M.sc.map((s, i) => '<div class="card"><div class="row wrap" style="margin-bottom:8px"><span class="no tag">Scene ' + (i + 1) + '</span><span class="small muted">' + esc(s.ShotType) + ' · ' + fmtT(startOf(i)) + '</span><div class="sp"></div><button class="btn xs" data-act="vp.copy1" data-i="' + i + '">' + icon('copy', 'i16') + 'Salin keduanya</button></div><p class="small muted" style="margin-bottom:8px">' + esc(s.Narasi) + '</p><div class="grid g2"><label class="fld"><span class="row"><span class="small" style="flex:1">Prompt gambar (EN)</span><button type="button" class="btn ghost xs" data-act="vp.copyf" data-i="' + i + '" data-k="PromptGambar">' + icon('copy', 'i16') + '</button></span><textarea rows="5" data-in="vp.f" data-i="' + i + '" data-k="PromptGambar" ' + e + '>' + esc(s.PromptGambar) + '</textarea></label><label class="fld"><span class="row"><span class="small" style="flex:1">Prompt video / gerak (EN)</span><button type="button" class="btn ghost xs" data-act="vp.copyf" data-i="' + i + '" data-k="PromptVideo">' + icon('copy', 'i16') + '</button></span><textarea rows="5" data-in="vp.f" data-i="' + i + '" data-k="PromptVideo" ' + e + '>' + esc(s.PromptVideo) + '</textarea></label></div></div>').join('');
  CC.setView(ui.frame(c, 'visual', d, aiWarn() + (M.sc.length ? '<div class="split"><div class="stack">' + rows + '</div><aside class="stack"><div class="card" style="position:sticky;top:72px"><div class="card-h"><h3>' + icon('image') + 'Gaya visual</h3></div><div class="row wrap" style="gap:6px;margin-bottom:12px">' + CC.GAYA.map(g => '<button type="button" class="chip ' + (cfg.style === g ? 'on' : '') + '" data-act="vp.style" data-s="' + esc(g) + '" ' + e + '>' + esc(g) + '</button>').join('') + '</div>' + CC.fld('Rasio', 'vp.aspect', cfg.aspect || '9:16', { options: ['9:16', '16:9', '1:1'], attrs: e + ' data-ch="vp.aspect"' }) + '<div style="height:10px"></div>' + CC.fld('Negative prompt', 'vp.neg', cfg.negative || '', { rows: 2, attrs: e + ' data-in="vp.neg"' }) + (M.lock && (M.lock.protagonist || M.lock.outfit) ? '<p class="small muted" style="margin-top:10px">Character lock: ' + esc([M.lock.protagonist, M.lock.outfit].filter(Boolean).join(' — ')) + '</p>' : '') + (canE() ? '<button class="btn ai block" style="margin-top:12px" data-act="vp.gen">' + icon('spark') + 'Tulis ulang semua prompt (AI)</button>' : '') + '<div class="row" style="margin-top:8px"><button class="btn sm sp" data-act="vp.copyAll" data-k="PromptGambar">Salin semua gambar</button><button class="btn sm sp" data-act="vp.copyAll" data-k="PromptVideo">Salin semua video</button></div><p class="small muted" style="margin-top:10px">Aplikasi ini menghasilkan prompt, bukan gambar/video. Tempel ke generator pilihan Anda.</p></div></aside></div>' : needScript(c, d, 'Belum ada scene')) + bar('voice', 'Lanjut ke Voice-over')));
}
function renderVisual(d, c) {
  begin('visual', d, c, async () => { const r = await CC.api('scene.save', { contentId: M.id, scenes: M.sc }); M.sc = r.scenes; ui.apply(M.id, dd => { dd.scenes = r.scenes; }); await CC.api('prompt.style', { contentId: M.id, style: M.cfg }); ui.apply(M.id, dd => { dd.paket.StyleCfg = M.cfg; }); });
  M.sc = JSON.parse(JSON.stringify(d.scenes)); M.lock = d.paket.CharLock; M.cfg = Object.assign({ style: c.GayaVisual || (S.ch && S.ch.GayaVisual) || 'Cinematic realistic', aspect: '9:16' }, d.paket.StyleCfg || {}); vpRender();
}
INP['vp.f'] = el => { M.sc[+el.dataset.i][el.dataset.k] = el.value; M.saver.mark(); };
INP['vp.neg'] = el => { M.cfg.negative = el.value; M.saver.mark(); };
CHG['vp.aspect'] = el => { M.cfg.aspect = el.value; M.saver.mark(); };
ACT['vp.style'] = el => { M.cfg.style = el.dataset.s; $$('[data-act="vp.style"]').forEach(b => b.classList.toggle('on', b === el)); M.saver.mark(); };
ACT['vp.copyf'] = el => CC.copy(M.sc[+el.dataset.i][el.dataset.k] || '', 'Prompt disalin');
ACT['vp.copy1'] = el => { const s = M.sc[+el.dataset.i]; CC.copy('IMAGE PROMPT:\n' + s.PromptGambar + '\n\nVIDEO PROMPT:\n' + s.PromptVideo + (M.cfg.negative ? '\n\nNEGATIVE: ' + M.cfg.negative : '')); };
ACT['vp.copyAll'] = el => CC.copy(M.sc.map((s, i) => 'Scene ' + (i + 1) + ':\n' + (s[el.dataset.k] || '')).join('\n\n'), 'Semua prompt disalin');
ACT['vp.gen'] = async el => {
  if (!(await CC.confirm('Semua prompt gambar & video akan ditulis ulang dengan gaya "' + M.cfg.style + '". Edit manual pada prompt akan tertimpa.', 'Tulis ulang'))) return;
  const id = M.id; await M.saver.flush(); CC.busy(el, true);
  try { const r = await CC.api('prompt.generate', { contentId: id, style: M.cfg.style, aspect: M.cfg.aspect || '9:16' }); ui.apply(id, dd => { dd.scenes = r.scenes; dd.paket.StyleCfg = Object.assign(dd.paket.StyleCfg || {}, { style: r.style, aspect: r.aspect }); }); S.usage = r.usage || S.usage; CC.renderChrome(); if (M && M.id === id) { M.sc = JSON.parse(JSON.stringify(r.scenes)); M.cfg.style = r.style; vpRender(); } CC.toast(r.dipakai + ' prompt ditulis ulang', 'ok'); } catch (e) { CC.err(e); } finally { CC.busy(el, false); }
};
reg('visual', renderVisual);

/* =========================== VOICE-OVER =========================== */
function voiceText() {
  const cfg = M.cfg, def = +cfg.jedaDefault || 0.6, ps = cfg.pauses || {};
  const parts = M.sc.length ? M.sc.map(s => s.Narasi) : (M.d.script ? [M.d.script.Teks] : []);
  let t = parts.map((p, i) => p + (i < parts.length - 1 ? '  [jeda ' + (ps[i + 1] != null ? ps[i + 1] : def) + ' dtk]' : '')).join('\n\n');
  (cfg.pron || []).forEach(r => { if (r && r.dari) t = t.split(r.dari).join(r.ke || r.dari); }); return t;
}
function vcRender() {
  const c = M.c, d = M.d, cfg = M.cfg, e = canE() ? '' : 'disabled', has = S.ai.elevenlabs;
  const sl = (k, l, min, max, step, def) => '<label class="fld"><span class="row"><span style="flex:1">' + l + '</span><b class="mono small" id="vv_' + k + '">' + (cfg[k] != null ? cfg[k] : def) + '</b></span><input type="range" min="' + min + '" max="' + max + '" step="' + step + '" value="' + (cfg[k] != null ? cfg[k] : def) + '" data-in="vc.f" data-k="' + k + '" ' + e + '></label>';
  const pauses = M.sc.slice(0, -1).map((s, i) => '<label class="fld"><span class="small">Jeda setelah scene ' + (i + 1) + ' (dtk)</span><input type="number" min="0" max="3" step="0.1" value="' + ((cfg.pauses || {})[i + 1] != null ? cfg.pauses[i + 1] : (cfg.jedaDefault != null ? cfg.jedaDefault : 0.6)) + '" data-in="vc.pause" data-i="' + (i + 1) + '" ' + e + '></label>').join('');
  const pron = (cfg.pron || []).map((r, i) => '<div class="row" style="gap:6px"><input type="text" value="' + esc(r.dari) + '" placeholder="Tulisan" data-in="vc.pron" data-i="' + i + '" data-k="dari" ' + e + '><span class="muted">→</span><input type="text" value="' + esc(r.ke) + '" placeholder="Ucapan" data-in="vc.pron" data-i="' + i + '" data-k="ke" ' + e + '>' + (canE() ? '<button class="icon-btn" data-act="vc.pdel" data-i="' + i + '" aria-label="Hapus">' + icon('x', 'i16') + '</button>' : '') + '</div>').join('');
  CC.setView(ui.frame(c, 'voice', d, (M.sc.length || d.script ? '<div class="split"><div class="stack"><div class="card"><div class="card-h"><h3>' + icon('mic') + 'Teks rekaman</h3><div class="row"><button class="btn xs" data-act="vc.copy">' + icon('copy', 'i16') + 'Salin</button><button class="btn xs" data-act="vc.dl">' + icon('dl', 'i16') + 'TXT</button></div></div><div class="pl" id="vcText" style="max-height:340px;overflow:auto">' + esc(voiceText()) + '</div><p class="small muted" style="margin-top:8px">Untuk rekaman suara sendiri atau TTS apa pun: salin teks ini. Penanda [jeda] hanyalah panduan.</p></div>' +
    '<div class="card"><div class="card-h"><h3>' + icon('mic') + 'Hasil audio</h3></div>' + (cfg.audioUrl ? '<div class="row wrap"><a class="btn primary" href="' + esc(cfg.audioUrl) + '" target="_blank" rel="noopener">' + icon('play', 'i16') + 'Buka audio (' + esc(cfg.audioNama || 'mp3') + ')</a><button class="btn" data-act="mp3.dl">' + icon('dl', 'i16') + 'Unduh MP3</button><span class="small muted">dibuat ' + CC.relTime(cfg.audioPada) + '</span></div>' : '<p class="muted">Belum ada audio dibuat.</p>') + (has ? (canE() ? '<button class="btn ai" style="margin-top:12px" data-act="vc.gen">' + icon('spark', 'i16') + 'Generate audio (ElevenLabs)</button>' : '') : '<p class="small" style="margin-top:12px;background:var(--pri-t);padding:10px;border-radius:8px">Generate audio otomatis butuh API key ElevenLabs (opsional) di Pengaturan → Konfigurasi AI. Tanpa itu, gunakan teks rekaman di atas.</p>') + '</div></div>' +
    '<aside class="stack"><div class="card"><div class="card-h"><h3>' + icon('gear') + 'Pengaturan suara</h3></div><div class="stack s12">' + CC.fld('Voice ID ElevenLabs', 'vc.voice', cfg.voiceId || S.settings.ELEVENLABS_VOICE_ID || '', { attrs: e + ' data-in="vc.f" data-k="voiceId"', ph: 'Salin dari library voice ElevenLabs' }) + sl('speed', 'Kecepatan', 0.7, 1.2, 0.05, 1) + sl('stability', 'Stabilitas', 0, 1, 0.05, 0.55) + sl('similarity', 'Kemiripan suara', 0, 1, 0.05, 0.8) + sl('style', 'Ekspresi', 0, 1, 0.05, 0.3) + CC.fld('Jeda default (dtk)', 'vc.jd', cfg.jedaDefault != null ? cfg.jedaDefault : 0.6, { type: 'number', attrs: e + ' min="0" max="3" step="0.1" data-in="vc.f" data-k="jedaDefault"' }) + '</div></div>' + (pauses ? '<div class="card"><div class="card-h"><h3>Jeda per scene</h3></div><div class="stack s8">' + pauses + '</div></div>' : '') + '<div class="card"><div class="card-h"><h3>Kamus pelafalan</h3>' + (canE() ? '<button class="btn xs" data-act="vc.padd">' + icon('plus', 'i16') + 'Tambah</button>' : '') + '</div><div class="stack s8">' + (pron || '<p class="small muted">Atur ucapan nama/istilah yang sering salah dibaca.</p>') + '</div></div></aside></div>' : needScript(c, d, 'Belum ada naskah')) + bar('subtitle', 'Lanjut ke Subtitle')));
}
function renderVoice(d, c) {
  begin('voice', d, c, async () => { const r = await CC.api('voice.save', { contentId: M.id, cfg: M.cfg }); ui.apply(M.id, dd => { dd.paket.VoiceCfg = r.cfg; }); });
  M.sc = d.scenes; M.cfg = Object.assign({}, d.paket.VoiceCfg || {}); vcRender();
}
const vtxt = () => { const e = $('#vcText'); if (e) e.textContent = voiceText(); };
INP['vc.f'] = el => { const k = el.dataset.k; M.cfg[k] = el.type === 'range' || el.type === 'number' ? +el.value : el.value; const v = $('#vv_' + k); if (v) v.textContent = el.value; M.saver.mark(); vtxt(); };
INP['vc.pause'] = el => { M.cfg.pauses = M.cfg.pauses || {}; M.cfg.pauses[el.dataset.i] = +el.value; M.saver.mark(); vtxt(); };
INP['vc.pron'] = el => { M.cfg.pron[+el.dataset.i][el.dataset.k] = el.value; M.saver.mark(); vtxt(); };
ACT['vc.padd'] = () => { M.cfg.pron = (M.cfg.pron || []).concat([{ dari: '', ke: '' }]); M.saver.mark(); vcRender(); };
ACT['vc.pdel'] = el => { M.cfg.pron.splice(+el.dataset.i, 1); M.saver.mark(); vcRender(); };
ACT['vc.copy'] = () => CC.copy(voiceText().replace(/\s*\[jeda [^\]]+\]/g, ''), 'Teks rekaman disalin');
ACT['vc.dl'] = () => CC.download(M.id + '_teks-rekaman.txt', 'text/plain', M.c.Judul + '\n\n' + voiceText() + '\n');
ACT['mp3.dl'] = el => CC.run(el, async () => { const r = await CC.api('voice.download', { contentId: M.id }); CC.downloadB64(r.nama, r.mime, r.b64); CC.toast('MP3 diunduh (' + Math.round(r.ukuran / 1024) + ' KB)', 'ok'); });
ACT['vc.gen'] = el => CC.run(el, async () => { await M.saver.flush(); const id = M.id, r = await CC.api('voice.generate', { contentId: id, voiceId: M.cfg.voiceId }); M.cfg = r.cfg; ui.apply(id, dd => { dd.paket.VoiceCfg = r.cfg; }); vcRender(); CC.toast('Audio dibuat (' + r.karakter + ' karakter)', 'ok'); });
reg('voice', renderVoice);

/* =========================== SUBTITLE =========================== */
const pad = (n, l) => String(Math.floor(n)).padStart(l || 2, '0');
const tc = (t, sep) => { t = Math.max(0, +t || 0); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = Math.floor(t % 60), ms = Math.round((t - Math.floor(t)) * 1000); return pad(h) + ':' + pad(m) + ':' + pad(s) + sep + String(ms === 1000 ? 999 : ms).padStart(3, '0'); };
const toSRT = rows => rows.map((r, i) => (i + 1) + '\n' + tc(r.Mulai, ',') + ' --> ' + tc(r.Selesai, ',') + '\n' + r.Teks + '\n').join('\n');
const toVTT = rows => 'WEBVTT\n\n' + rows.map((r, i) => (i + 1) + '\n' + tc(r.Mulai, '.') + ' --> ' + tc(r.Selesai, '.') + '\n' + r.Teks + '\n').join('\n');
function subRender() {
  const c = M.c, d = M.d, e = canE() ? '' : 'disabled', mx = M.max, tot = M.rows.length ? Math.max.apply(null, M.rows.map(r => r.Selesai)) : (c.DurasiDetik || 55), bad = M.rows.filter((r, i) => r.Selesai <= r.Mulai || (i && r.Mulai < M.rows[i - 1].Selesai - 0.001)).length;
  const rows = M.rows.map((r, i) => '<div class="sbrow" data-r="' + i + '"><span class="mono small muted">' + pad(i + 1) + '</span><div class="row" style="gap:4px"><input class="tin" type="number" step="0.05" min="0" value="' + r.Mulai + '" data-in="sub.f" data-i="' + i + '" data-k="Mulai" ' + e + '><span class="muted">→</span><input class="tin" type="number" step="0.05" min="0" value="' + r.Selesai + '" data-in="sub.f" data-i="' + i + '" data-k="Selesai" ' + e + '></div><div class="tcol" style="min-width:0"><input type="text" value="' + esc(r.Teks) + '" data-in="sub.f" data-i="' + i + '" data-k="Teks" ' + e + '><span class="lens ' + (r.Teks.length > mx ? 'bad' : '') + '" id="ln' + i + '">' + r.Teks.length + ' / ' + mx + ' karakter' + (r.Anchor ? ' · anchor: ' + esc(r.Anchor) : '') + '</span></div>' + (canE() ? '<button class="icon-btn" data-act="sub.del" data-i="' + i + '" aria-label="Hapus baris">' + icon('trash', 'i16') + '</button>' : '<span></span>') + '</div>').join('');
  CC.setView(ui.frame(c, 'subtitle', d, (M.sc.length || d.script ? '<div class="split"><div class="stack"><div class="card"><div class="grid g2"><label class="fld"><span class="row"><span style="flex:1">Batas karakter / baris</span><b class="mono small" id="mxv">' + mx + '</b></span><input type="range" min="16" max="60" value="' + mx + '" data-in="sub.max" ' + e + '><small>≈ 24–40 karakter nyaman dibaca di layar ponsel.</small></label><div class="fld"><span>Mode pemotongan</span><div class="tabs"><button class="tab ' + (M.mode === 'auto' ? 'on' : '') + '" data-act="sub.mode" data-m="auto">Jeda Suara</button><button class="tab ' + (M.mode === 'perScene' ? 'on' : '') + '" data-act="sub.mode" data-m="perScene">Per Scene</button></div></div></div>' + (canE() ? '<div class="row wrap" style="margin-top:12px"><button class="btn primary" data-act="sub.gen">' + icon('spark', 'i16') + (M.rows.length ? 'Susun ulang otomatis' : 'Susun subtitle otomatis') + '</button><span class="small muted">Tanpa biaya AI — dihitung dari naskah & durasi scene.</span></div>' : '') + '</div>' +
    '<div class="card" style="padding:0"><div class="row wrap" style="padding:12px 14px;border-bottom:1px solid var(--bd)"><b>' + M.rows.length + ' baris</b><span class="small ' + (bad ? '' : 'muted') + '" style="' + (bad ? 'color:var(--bad)' : '') + '">' + (bad ? bad + ' baris bertabrakan/tidak valid' : 'Semua timestamp berurutan') + '</span><div class="sp"></div><button class="btn xs" data-act="sub.copy">' + icon('copy', 'i16') + 'Salin teks</button><button class="btn xs" data-act="sub.exp" data-f="srt">' + icon('dl', 'i16') + 'SRT</button><button class="btn xs" data-act="sub.exp" data-f="vtt">' + icon('dl', 'i16') + 'VTT</button></div><div style="max-height:520px;overflow:auto">' + (rows || '<p class="muted" style="padding:20px">Belum ada subtitle. Klik "Susun subtitle otomatis".</p>') + '</div>' + (canE() ? '<div style="padding:10px 14px"><button class="btn sm" data-act="sub.add">' + icon('plus', 'i16') + 'Tambah baris</button></div>' : '') + '</div></div>' +
    '<aside class="stack"><div class="card" style="position:sticky;top:72px"><div class="card-h"><h3>' + icon('film') + 'Pratinjau 9:16</h3></div><div class="phone"><div class="sub" id="phSub" style="bottom:' + ({ atas: '70%', tengah: '45%', bawah: '14%' }[M.pos]) + ';font-size:' + M.font / 2 + 'px"></div></div><label class="fld" style="margin-top:12px"><span class="row"><span style="flex:1">Posisi waktu</span><b class="mono small" id="phT">00:00.0</b></span><input type="range" id="phR" min="0" max="' + tot + '" step="0.1" value="0"></label><div class="tabs" style="margin-top:8px">' + ['atas', 'tengah', 'bawah'].map(p => '<button class="tab ' + (M.pos === p ? 'on' : '') + '" data-act="sub.pos" data-p="' + p + '">' + p[0].toUpperCase() + p.slice(1) + '</button>').join('') + '</div><label class="fld" style="margin-top:8px"><span class="row"><span style="flex:1">Ukuran font</span><b class="mono small" id="fsv">' + M.font + 'px</b></span><input type="range" min="24" max="48" value="' + M.font + '" data-in="sub.font"></label><p class="small muted" style="margin-top:8px">Zona aman TikTok/Reels: hindari tepi bawah yang tertutup tombol.</p></div></aside></div>' : needScript(c, d, 'Belum ada naskah')) + bar('caption', 'Lanjut ke Caption & Hashtag')));
  const rg = $('#phR'); if (rg) { const upd = () => { const t = +rg.value, r = M.rows.find(x => t >= x.Mulai && t <= x.Selesai); $('#phSub').innerHTML = r ? hl(r) : ''; $('#phT').textContent = fmtT(t); $$('.sbrow').forEach((x, i) => x.classList.toggle('act', M.rows[i] === r)); }; rg.oninput = upd; upd(); }
}
const hl = r => { const t = esc(r.Teks); if (!r.Anchor) return t; return t.replace(new RegExp('(' + r.Anchor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'i'), '<mark>$1</mark>'); };
function renderSubtitle(d, c) {
  begin('subtitle', d, c, async () => { const r = await CC.api('subtitle.save', { contentId: M.id, subtitles: M.rows }); M.rows = r.subtitles; ui.apply(M.id, dd => { dd.subtitles = r.subtitles; }); });
  M.sc = d.scenes; M.rows = JSON.parse(JSON.stringify(d.subtitles)); M.max = 38; M.mode = 'auto'; M.pos = 'bawah'; M.font = 34; subRender();
}
INP['sub.f'] = el => { const r = M.rows[+el.dataset.i], k = el.dataset.k; r[k] = k === 'Teks' ? el.value : +el.value; if (k === 'Teks') { const l = $('#ln' + el.dataset.i); l.textContent = r.Teks.length + ' / ' + M.max + ' karakter'; l.classList.toggle('bad', r.Teks.length > M.max); } M.saver.mark(); };
INP['sub.max'] = el => { M.max = +el.value; $('#mxv').textContent = el.value; };
INP['sub.font'] = el => { M.font = +el.value; $('#fsv').textContent = el.value + 'px'; $('#phSub').style.fontSize = M.font / 2 + 'px'; };
ACT['sub.mode'] = el => { M.mode = el.dataset.m; subRender(); };
ACT['sub.pos'] = el => { M.pos = el.dataset.p; subRender(); };
ACT['sub.del'] = el => { M.rows.splice(+el.dataset.i, 1); M.saver.mark(); subRender(); };
ACT['sub.add'] = () => { const l = M.rows[M.rows.length - 1]; M.rows.push({ SubID: '', Mulai: l ? l.Selesai : 0, Selesai: (l ? l.Selesai : 0) + 2, Teks: '', Anchor: '' }); M.saver.mark(); subRender(); };
ACT['sub.copy'] = () => CC.copy(M.rows.map(r => r.Teks).join('\n'), 'Teks subtitle disalin');
ACT['sub.exp'] = el => { const f = el.dataset.f; if (!M.rows.length) return CC.toast('Belum ada subtitle.', 'err'); CC.download(M.id + '.' + f, f === 'srt' ? 'application/x-subrip' : 'text/vtt', f === 'srt' ? toSRT(M.rows) : toVTT(M.rows)); };
ACT['sub.gen'] = el => CC.run(el, async () => { if (M.rows.length && !(await CC.confirm('Subtitle saat ini akan diganti hasil otomatis. Lanjutkan?', 'Susun ulang'))) return; const r = await CC.api('subtitle.generate', { contentId: M.id, maxChars: M.max, mode: M.mode }); M.rows = r.subtitles; ui.apply(M.id, dd => { dd.subtitles = r.subtitles; }); subRender(); CC.toast(r.subtitles.length + ' baris subtitle dibuat', 'ok'); });
reg('subtitle', renderSubtitle);

/* =========================== CAPTION =========================== */
const NADA = [['', 'Standar'], ['lebih_puitis', 'Lebih puitis'], ['lebih_santai', 'Lebih santai'], ['bullet', 'Poin-poin'], ['tambah_emosi', 'Lebih emosional']];
function cpRender() {
  const c = M.c, d = M.d, p = M.p, e = canE() ? '' : 'disabled', tags = p.Hashtag || [];
  const f = (k, l, rows, max) => '<label class="fld"><span class="row"><span style="flex:1">' + l + '</span><button type="button" class="btn ghost xs" data-act="cp.copy" data-k="' + k + '">' + icon('copy', 'i16') + 'Salin</button></span><div class="taw"><textarea rows="' + rows + '" maxlength="' + max + '" data-in="cp.f" data-k="' + k + '" ' + e + '>' + esc(p[k]) + '</textarea><span class="cnt" id="cc_' + k + '">' + String(p[k] || '').length + '/' + max + '</span></div></label>';
  const plat = p.DeskripsiPlatform || {};
  CC.setView(ui.frame(c, 'caption', d, aiWarn() + '<div class="split"><div class="stack"><div class="card"><div class="row wrap" style="margin-bottom:12px"><h3 style="flex:1">' + icon('hash') + ' Caption</h3>' + (canE() ? '<select id="cpNada" style="width:auto;height:34px">' + NADA.map(n => '<option value="' + n[0] + '">' + n[1] + '</option>').join('') + '</select><button class="btn ai sm" data-act="cp.gen">' + icon('spark', 'i16') + (p.CaptionPendek ? 'Generate ulang' : 'Generate caption') + '</button>' : '') + '</div><div class="stack">' + f('CaptionPendek', 'Caption pendek', 2, 400) + f('CaptionStory', 'Caption storytelling', 6, 2200) + f('CaptionTanya', 'Caption pertanyaan engagement', 2, 400) + '</div></div>' +
    '<div class="card"><div class="card-h"><h3>Hashtag</h3><button class="btn ghost xs" data-act="cp.copytags">' + icon('copy', 'i16') + 'Salin semua</button></div><div class="hash" id="cpTags">' + (tags.map((t, i) => '<span class="chip">' + esc(t) + (canE() ? ' <button type="button" class="icon-btn" style="width:18px;height:18px" data-act="cp.tagdel" data-i="' + i + '" aria-label="Hapus">' + icon('x', 'i16') + '</button>' : '') + '</span>').join('') || '<span class="muted small">Belum ada hashtag.</span>') + '</div>' + (canE() ? '<div class="row" style="margin-top:10px"><input type="text" id="cpTagIn" placeholder="Tambah hashtag lalu Enter" style="flex:1"><button class="btn sm" data-act="cp.tagadd">Tambah</button></div>' : '') + '<p class="small muted" style="margin-top:8px">Hashtag membantu pengelompokan topik, tetapi tidak menjamin jangkauan.</p></div>' +
    '<div class="card"><div class="card-h"><h3>Deskripsi per platform</h3></div><div class="stack s12">' + CC.PLATFORMS.map(k => '<label class="fld"><span>' + CC.PLAT_LBL[k] + '</span><textarea rows="2" data-in="cp.plat" data-k="' + k + '" ' + e + '>' + esc(plat[k] || '') + '</textarea></label>').join('') + '</div></div></div>' +
    '<aside class="stack"><div class="card"><div class="card-h"><h3>CTA</h3></div>' + CC.fld('CTA aktif', 'cta', c.CTA || '', { attrs: e + ' data-in="cp.cta"' }) + '<div class="stack s8" style="margin-top:10px">' + ((p.CTAOpsi || []).map((o, i) => '<button class="vbtn" data-act="cp.cta" data-i="' + i + '" ' + e + ' style="min-height:0"><span><b>' + esc(o.label) + '</b><br><span class="small muted">' + esc(o.teks) + '</span></span></button>').join('') || '<p class="small muted">Opsi CTA muncul setelah generate.</p>') + '</div></div>' +
    '<div class="card"><div class="card-h"><h3>Judul alternatif</h3></div><div class="stack s8">' + ((p.JudulAlt || []).map(a => '<button class="vbtn" data-act="cp.copyt" data-t="' + esc(a.judul) + '" style="min-height:0"><span><b>' + esc(a.judul) + '</b><br><span class="small muted">' + esc(a.format || '') + (a.hook_visual ? ' · ' + esc(a.hook_visual) : '') + '</span></span></button>').join('') || '<p class="small muted">Belum ada.</p>') + '</div></div>' + (p.MusikSFX ? '<div class="card"><div class="card-h"><h3>Musik &amp; SFX</h3></div><p class="small">' + esc(p.MusikSFX) + '</p></div>' : '') + '<button class="btn block" data-act="cp.all">' + icon('copy', 'i16') + 'Salin paket caption lengkap</button></aside></div>' + bar('konten', 'Lanjut ke Rilis')));
  const ti = $('#cpTagIn'); if (ti) ti.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); ACT['cp.tagadd'](); } };
}
function renderCaption(d, c) {
  begin('caption', d, c, async () => { const r = await CC.api('caption.save', { contentId: M.id, paket: M.p, cta: M.cta }); M.p = r.paket; M.cta = null; ui.apply(M.id, dd => { dd.paket = r.paket; }); if (r.paket) { } });
  M.p = JSON.parse(JSON.stringify(d.paket)); cpRender();
}
INP['cp.f'] = el => { M.p[el.dataset.k] = el.value; const n = $('#cc_' + el.dataset.k); if (n) n.textContent = el.value.length + '/' + el.maxLength; M.saver.mark(); };
INP['cp.plat'] = el => { M.p.DeskripsiPlatform = M.p.DeskripsiPlatform || {}; M.p.DeskripsiPlatform[el.dataset.k] = el.value; M.saver.mark(); };
INP['cp.cta'] = el => { M.cta = el.value; M.saver.mark(); };
ACT['cp.cta'] = el => { const o = M.p.CTAOpsi[+el.dataset.i]; M.cta = o.teks; $('[name=cta]').value = o.teks; M.saver.mark(); };
ACT['cp.copy'] = el => CC.copy(M.p[el.dataset.k] || '');
ACT['cp.copyt'] = el => CC.copy(el.dataset.t, 'Judul disalin');
ACT['cp.copytags'] = () => CC.copy((M.p.Hashtag || []).join(' '), 'Hashtag disalin');
ACT['cp.all'] = () => CC.copy([M.p.CaptionStory || M.p.CaptionPendek, '', (M.cta || M.c.CTA || ''), '', (M.p.Hashtag || []).join(' ')].join('\n').trim(), 'Paket caption disalin');
ACT['cp.tagdel'] = el => { M.p.Hashtag.splice(+el.dataset.i, 1); M.saver.mark(); cpRender(); };
ACT['cp.tagadd'] = () => { const i = $('#cpTagIn'); let v = (i.value || '').trim().replace(/\s+/g, ''); if (!v) return; if (v[0] !== '#') v = '#' + v; M.p.Hashtag = M.p.Hashtag || []; if (!M.p.Hashtag.includes(v)) M.p.Hashtag.push(v); M.saver.mark(); cpRender(); $('#cpTagIn').focus(); };
ACT['cp.gen'] = async el => {
  if (M.p.CaptionPendek && !(await CC.confirm('Caption & hashtag saat ini akan diganti hasil AI.', 'Generate ulang'))) return;
  const id = M.id, nada = ($('#cpNada') || {}).value || ''; CC.busy(el, true);
  try { const r = await CC.api('caption.generate', { contentId: id, nada }); ui.apply(id, dd => { dd.paket = r.paket; }); S.usage = r.usage || S.usage; CC.renderChrome(); if (M && M.id === id) { M.p = JSON.parse(JSON.stringify(r.paket)); cpRender(); } CC.toast('Caption dibuat', 'ok'); } catch (e) { CC.err(e); } finally { CC.busy(el, false); }
};
reg('caption', renderCaption);

/* =========================== RILIS / DETAIL KONTEN =========================== */
function nextStatus(s) { return CC.STATUS_MAJU[s]; }
/* ---- Video MP4 (JSON2Video) ---- */
const vidList = () => (M.d.paket.LinkFile || []).filter(f => f.tipe === 'video' && f.project);
const vidOf = () => vidList().slice(-1)[0] || null;
const vidRun = v => v && (v.status === 'pending' || v.status === 'running');
function vidSet(v) {
  const L = M.d.paket.LinkFile, i = L.findIndex(f => f.tipe === 'video' && f.project === v.project);
  const e = Object.assign({ tipe: 'video' }, i > -1 ? L[i] : {}, v, { label: 'Video MP4 ' + M.id + (v.detik ? ' (' + v.detik + ' dtk)' : '') });
  if (i > -1) L[i] = e; else L.push(e);
  ui.apply(M.id, dd => { dd.paket.LinkFile = M.d.paket.LinkFile; });
}
function vidCard() {
  const v = vidOf(), e = canE(), keyOk = S.ai && S.ai.json2video;
  let b;
  if (vidRun(v)) b = '<div class="row" style="gap:12px"><div class="spin"></div><div><b>Sedang dirender…</b><p class="small muted" style="margin:2px 0 0">Biasanya 3–10 menit. Halaman ini memperbarui otomatis; Anda boleh meninggalkan halaman ini dan kembali nanti.</p></div></div><p class="small muted">Dimulai ' + CC.relTime(v.dibuat) + ' · suara ' + esc(v.voice || '') + '</p>';
  else if (v && v.status === 'done' && /^https?:\/\//.test(v.url || '')) b = '<video controls playsinline preload="metadata" src="' + esc(v.url) + '" style="width:100%;max-height:440px;border-radius:12px;background:#000"></video><div class="row" style="margin-top:10px"><a class="btn primary" style="flex:1" href="' + esc(v.url) + '" target="_blank" rel="noopener" download>' + icon('dl', 'i16') + 'Buka / unduh MP4</a></div><p class="small muted">' + (v.detik ? v.detik + ' detik · ' : '') + 'Unduh segera: tautan dari JSON2Video bisa kedaluwarsa. Setelah itu, unggah ke TikTok, Reels, dan Shorts.</p>' + (e ? '<button class="btn sm block" data-act="vid.make" data-force="1">Buat ulang video</button>' : '');
  else {
    b = (v && (v.status === 'error' || v.status === 'timeout') ? '<div class="note warn"><span>' + esc(v.pesan || 'Render gagal.') + '</span></div>' : '') +
      (e ? CC.fld('Suara narasi', 'vidVoice', 'id-ID-GadisNeural', { options: [['id-ID-GadisNeural', 'Gadis (wanita, Indonesia)'], ['id-ID-ArdiNeural', 'Ardi (pria, Indonesia)']] }) +
        (keyOk ? '' : '<div class="note info"><span>JSON2Video API key belum diisi. Buka <a href="#/settings/ai">Pengaturan → Konfigurasi AI</a>.</span></div>') +
        '<button class="btn primary block" data-act="vid.make"' + (keyOk ? '' : ' disabled') + '>' + icon('film', 'i16') + (v ? 'Coba buat lagi' : 'Buat video MP4') + '</button>' : '') +
      '<p class="small muted">Gambar, suara, dan subtitle dirakit otomatis oleh JSON2Video menjadi MP4 vertikal 9:16. Memakai kredit akun JSON2Video Anda (±1 kredit per detik video, ditambah kredit gambar AI).</p>';
  }
  return '<div class="card" id="vidCard"><div class="card-h"><h3>' + icon('film') + 'Video MP4</h3></div><div class="stack s8">' + b + '</div></div>';
}
function vidWatch() {
  if (!M || !canE()) return;
  const v = vidOf(), id = M.id;
  if (M.vt) { clearTimeout(M.vt); M.vt = 0; }
  if (!vidRun(v)) return;
  M.vt = setTimeout(async () => {
    if (!M || M.id !== id) return;
    try {
      const r = await CC.api('video.status', { contentId: id, project: v.project });
      if (!M || M.id !== id || !r.video) return;
      const before = (vidOf() || {}).status; vidSet(r.video);
      if (r.video.status !== before) {
        rlRender();
        if (r.video.status === 'done') CC.toast('Video MP4 selesai dirender', 'ok');
        if (r.video.status === 'error' || r.video.status === 'timeout') CC.toast(r.video.pesan || 'Render video gagal', 'err');
      } else vidWatch();
    } catch (e) { if (M && M.id === id) CC.err(e); }
  }, 8000);
}
ACT['vid.make'] = el => CC.run(el, async () => {
  const sel = $('#vidCard [name="vidVoice"]'), r = await CC.api('video.render', { contentId: M.id, voice: sel ? sel.value : undefined, force: el.dataset.force ? true : undefined });
  vidSet(r.video); rlRender();
  CC.toast(r.sudahBerjalan ? 'Render sebelumnya masih berjalan' : 'Render dimulai (' + r.scene + ' scene)', 'ok');
});
function rlRender() {
  const c = M.c, d = M.d, p = d.paket, e = canE() ? '' : 'disabled', nx = nextStatus(c.Status), plats = String(c.Platform || '').split(',').filter(Boolean);
  const flow = CC.STATUS_LIST.slice(0, 8).map(k => { const idx = CC.STATUS_LIST.indexOf(k), cur = CC.STATUS_LIST.indexOf(c.Status); return '<div class="pill" style="--c:' + ST[k][1] + ';opacity:' + (idx <= cur ? 1 : .45) + (k === c.Status ? ';outline:2px solid ' + ST[k][1] : '') + '">' + (idx < cur ? '✓ ' : '') + esc(ST[k][0]) + '</div>'; }).join('');
  const chk = p.Checklist.map((x, i) => '<label class="chk ' + (x.done ? 'done' : '') + '"><input type="checkbox" data-ch="rl.chk" data-i="' + i + '" ' + (x.done ? 'checked' : '') + ' ' + e + '><span style="flex:1">' + esc(x.label) + '</span></label>').join('');
  const done = p.Checklist.filter(x => x.done).length;
  const pubs = plats.map(pl => { const pb = d.publikasi.find(x => x.Platform === pl) || {}; return '<div class="card flat"><div class="row" style="margin-bottom:8px"><span class="plat ' + pl + '">' + CC.PLAT_LBL[pl][0] + '</span><b>' + CC.PLAT_LBL[pl] + '</b>' + (pb.Status ? '<span class="pill" style="--c:' + (pb.Status === 'Terbit' ? '#10B981' : '#3B82F6') + '">' + esc(pb.Status) + '</span>' : '') + '</div><div class="grid g2">' + CC.fld('Jadwal posting', 'jd_' + pl, pb.JadwalAt || (c.TanggalTarget ? c.TanggalTarget + 'T' + (c.JamTayang || '19:30') : ''), { type: 'datetime-local', attrs: e }) + CC.fld('Tautan posting', 'url_' + pl, (p.LinkPosting || {})[pl] || pb.UrlPosting || '', { type: 'url', ph: 'https://…', attrs: e }) + '</div>' + (canE() ? '<div class="row" style="margin-top:8px"><button class="btn xs" data-act="rl.pub" data-p="' + pl + '" data-s="Terjadwal">Simpan jadwal</button><button class="btn xs primary" data-act="rl.pub" data-p="' + pl + '" data-s="Terbit">Tandai terbit</button></div>' : '') + '</div>'; }).join('');
  const an = d.analitik.slice().sort((a, b) => b.TanggalRekam.localeCompare(a.TanggalRekam));
  CC.setView(ui.frame(c, 'konten', d, '<div class="split"><div class="stack">' +
    '<div class="card"><div class="card-h"><h3>' + icon('flag') + 'Status produksi</h3>' + (canE() ? '<div class="row">' + (nx ? '<button class="btn primary sm" data-act="rl.next">Maju ke ' + esc(ST[nx][0]) + ' ' + icon('arrow', 'i16') + '</button>' : '') + '<button class="btn sm" data-act="rl.statusmenu">Ubah status…</button></div>' : '') + '</div><div class="row wrap" style="gap:6px">' + flow + '</div></div>' +
    '<div class="card"><div class="card-h"><h3>' + icon('check') + 'Checklist produksi</h3><span class="small muted">' + done + '/' + p.Checklist.length + '</span></div><div class="bar acc" style="margin-bottom:10px"><i style="width:' + (done / Math.max(1, p.Checklist.length) * 100) + '%"></i></div><div class="stack s8">' + chk + '</div></div>' +
    '<div class="card"><div class="card-h"><h3>' + icon('send') + 'Publikasi</h3></div><div class="stack">' + (pubs || '<p class="muted">Belum ada platform tujuan. Atur di detail ide.</p>') + '</div></div>' +
    '<div class="card"><div class="card-h"><h3>' + icon('chart') + 'Statistik performa (input manual)</h3>' + (canE() ? '<button class="btn sm" data-act="rl.stat">' + icon('plus', 'i16') + 'Catat statistik</button>' : '') + '</div>' + (an.length ? '<div class="twrap" style="max-height:260px"><table class="tbl"><thead><tr><th>Tanggal</th><th>Platform</th><th>Views</th><th>Suka</th><th>Komen</th><th>Share</th><th>Simpan</th><th>Retensi</th><th></th></tr></thead><tbody>' + an.map(a => '<tr><td>' + D.short(a.TanggalRekam) + '</td><td>' + esc(CC.PLAT_LBL[a.Platform] || a.Platform) + '</td><td class="mono">' + CC.fmtN(a.Views) + '</td><td class="mono">' + CC.fmtN(a.Likes) + '</td><td class="mono">' + CC.fmtN(a.Komentar) + '</td><td class="mono">' + CC.fmtN(a.Shares) + '</td><td class="mono">' + CC.fmtN(a.Saves) + '</td><td class="mono">' + a.Retensi + '%</td><td>' + (canE() ? '<button class="icon-btn" data-act="rl.anldel" data-id="' + esc(a.AnalitikID) + '" aria-label="Hapus">' + icon('trash', 'i16') + '</button>' : '') + '</td></tr>').join('') + '</tbody></table></div>' : '<p class="muted">Belum ada statistik. Isi setelah video tayang untuk mendapat insight di Analytics.</p>') + '</div></div>' +
    '<aside class="stack">' + vidCard() + '<div class="card"><div class="card-h"><h3>' + icon('dl') + 'Export paket</h3></div><div class="stack s8"><button class="btn block" data-act="rl.exp" data-f="md">' + icon('dl', 'i16') + 'Markdown (.md)</button><button class="btn block" data-act="rl.exp" data-f="txt">' + icon('dl', 'i16') + 'Teks (.txt)</button><button class="btn block" data-act="rl.exp" data-f="json">' + icon('dl', 'i16') + 'JSON (.json)</button></div><div class="stack s8" style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)">' + ((p.VoiceCfg || {}).audioUrl ? '<button class="btn block" data-act="mp3.dl">' + icon('dl', 'i16') + 'Audio narasi (.mp3)</button>' : '') + '<b class="small">Opsional: editor JSON2Video</b><button class="btn block" data-act="rl.exp" data-f="j2v">' + icon('dl', 'i16') + 'JSON2Video (.json)</button><p class="small muted">Hanya bila ingin mengedit manual: json2video.com/editor → Template → Import JSON. Bukan untuk diunggah ke My drive.</p></div></div>' +
    '<div class="card"><div class="card-h"><h3>' + icon('link') + 'Tautan file</h3></div><div class="stack s8" id="rlFiles">' + (p.LinkFile.map((f, i) => f.tipe === 'video' && !f.url ? '' : '<div class="row"><a href="' + esc(f.url) + '" target="_blank" rel="noopener" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(f.label) + '</a>' + (canE() ? '<button class="icon-btn" data-act="rl.fdel" data-i="' + i + '" aria-label="Hapus">' + icon('x', 'i16') + '</button>' : '') + '</div>').join('') || '<p class="small muted">Tautan Drive/aset (video, thumbnail, audio).</p>') + '</div>' + (canE() ? '<button class="btn sm" style="margin-top:10px" data-act="rl.fadd">' + icon('plus', 'i16') + 'Tambah tautan</button>' : '') + '</div>' +
    '<div class="card"><div class="card-h"><h3>Info</h3></div><dl class="kv"><dt>Kemiripan</dt><dd>' + CC.sim(c.LevelKemiripan, c.SkorKemiripan) + '</dd><dt>PIC</dt><dd>' + esc(c.PIC || '—') + '</dd><dt>Dibuat</dt><dd>' + CC.relTime(c.DibuatPada) + '</dd><dt>Diperbarui</dt><dd>' + CC.relTime(c.DiperbaruiPada) + '</dd></dl>' + (canE() ? '<div class="stack s8" style="margin-top:12px"><button class="btn sm block" data-act="rl.dup">' + icon('copy', 'i16') + 'Duplikat sebagai draf</button><button class="btn sm danger block" data-act="rl.del">' + icon('trash', 'i16') + 'Hapus konten</button></div>' : '') + '</div></aside></div>'));
  vidWatch();
}
function renderRilis(d, c) { begin('konten', d, c, async () => { }); rlRender(); }
const touch = fn => { ui.apply(M.id, fn); };
CHG['rl.chk'] = el => { const i = +el.dataset.i, p = M.d.paket; p.Checklist[i].done = el.checked; el.closest('.chk').classList.toggle('done', el.checked); const done = p.Checklist.filter(x => x.done).length; CC.api('content.checklist', { contentId: M.id, checklist: p.Checklist }).catch(er => { p.Checklist[i].done = !el.checked; el.checked = !el.checked; el.closest('.chk').classList.toggle('done', el.checked); CC.err(er); }); };
async function setStatus(to) {
  const id = M.id, old = M.c.Status, undo = CC.patch(id, { Status: to });
  rlRender();
  try { const r = await CC.api('content.setStatus', { contentId: id, status: to }); ui.setContent(r.content); if (M && M.id === id) { M.c = S.byId[id]; rlRender(); } CC.toast('Status: ' + ST[to][0], 'ok'); } catch (e) { undo(); if (M && M.id === id) { M.c = S.byId[id]; rlRender(); } CC.err(e); }
}
ACT['rl.next'] = () => setStatus(nextStatus(M.c.Status));
ACT['rl.statusmenu'] = async el => { const v = await CC.menu(el, CC.STATUS_LIST.map(k => ({ label: ST[k][0], value: k, on: k === M.c.Status })), { right: true }); if (v && v !== M.c.Status) setStatus(v); };
ACT['rl.pub'] = el => CC.run(el, async () => {
  const pl = el.dataset.p, sts = el.dataset.s, jd = ($('[name=jd_' + pl + ']') || {}).value || '', url = ($('[name=url_' + pl + ']') || {}).value || '';
  await CC.api('publish.save', { contentId: M.id, platform: pl, jadwalAt: jd, terbitAt: sts === 'Terbit' ? new Date().toISOString().slice(0, 16) : '', url, status: sts });
  if (url) { const lp = M.d.paket.LinkPosting = M.d.paket.LinkPosting || {}; lp[pl] = url; }
  CC.detail(M.id, { force: true }).then(dd => { if (M) { M.d = dd; rlRender(); } }); CC.toast(sts === 'Terbit' ? 'Ditandai terbit di ' + CC.PLAT_LBL[pl] : 'Jadwal disimpan', 'ok');
});
ACT['rl.exp'] = el => CC.run(el, async () => { const f = el.dataset.f, r = await CC.api('export.content', { contentId: M.id, format: f }); if (f === 'j2v' && !/\.json2video\.json$/.test(String(r.nama || ''))) throw new Error('Backend belum diperbarui: ganti isi Export.gs di Apps Script dengan versi terbaru, lalu Deploy → Manage deployments → Edit → New version.'); CC.download(r.nama, r.mime, r.isi); });
ACT['rl.fadd'] = async () => { const r = await CC.modal({ title: 'Tambah tautan file', body: CC.fld('Label', 'l', '', { ph: 'Mis. Video final (Drive)' }) + CC.fld('URL', 'u', '', { type: 'url', ph: 'https://…' }), actions: [{ label: 'Batal', value: null }, { label: 'Tambah', cls: 'primary', fn: root => { const o = CC.formData(root); if (!/^https?:\/\//i.test(o.u)) { CC.toast('URL harus diawali http(s)://', 'err'); return false; } return o; } }] }); if (!r) return; const p = M.d.paket; p.LinkFile.push({ label: r.l || 'File', url: r.u, tipe: 'file' }); await saveLinks(); };
ACT['rl.fdel'] = async el => { M.d.paket.LinkFile.splice(+el.dataset.i, 1); await saveLinks(); };
async function saveLinks() { try { const r = await CC.api('content.links', { contentId: M.id, files: M.d.paket.LinkFile, posting: M.d.paket.LinkPosting }); M.d.paket.LinkFile = r.files; rlRender(); } catch (e) { CC.err(e); } }
ACT['rl.stat'] = async () => {
  const plats = String(M.c.Platform || '').split(',').filter(Boolean), n = (k, l) => CC.fld(l, k, '', { type: 'number', attrs: 'min="0"' });
  const r = await CC.modal({ title: 'Catat statistik performa', size: 'wide', body: '<div class="grid g2">' + CC.fld('Platform', 'platform', plats[0], { options: plats.length ? plats : CC.PLATFORMS }) + CC.fld('Tanggal rekam', 'tanggal', D.today(), { type: 'date' }) + '</div><div class="grid g4 keep" style="grid-template-columns:repeat(2,1fr)">' + n('views', 'Views') + n('likes', 'Suka') + n('komentar', 'Komentar') + n('shares', 'Dibagikan') + n('saves', 'Disimpan') + n('followers', 'Followers baru') + CC.fld('Retensi rata-rata (%)', 'retensi', '', { type: 'number', attrs: 'min="0" max="100"' }) + CC.fld('Watch time (dtk)', 'watchTime', '', { type: 'number', attrs: 'min="0"' }) + '</div>' + CC.fld('Catatan', 'catatan', '', { rows: 2 }) + '<p class="small muted">Statistik platform bersifat kumulatif — catat angka terbaru. Catatan pada hari yang sama diperbarui, bukan digandakan.</p>', actions: [{ label: 'Batal', value: null }, { label: 'Simpan', cls: 'primary', fn: async root => { const o = CC.formData(root); o.contentId = M.id; return (await CC.api('analytics.save', o)).record; } }] });
  if (r) { M.d.analitik = M.d.analitik.filter(x => x.AnalitikID !== r.AnalitikID).concat([r]); ui.apply(M.id, dd => { dd.analitik = M.d.analitik; }); rlRender(); CC.toast('Statistik tersimpan', 'ok'); }
};
ACT['rl.anldel'] = async el => { if (!(await CC.confirm('Hapus catatan statistik ini?', 'Hapus', true))) return; CC.run(el, async () => { await CC.api('analytics.delete', { analitikId: el.dataset.id }); M.d.analitik = M.d.analitik.filter(x => x.AnalitikID !== el.dataset.id); ui.apply(M.id, dd => { dd.analitik = M.d.analitik; }); rlRender(); }); };
ACT['rl.dup'] = el => CC.run(el, async () => { const r = await CC.api('content.duplicate', { contentId: M.id }); CC.upsert(r.content); CC.toast('Draf duplikat dibuat: ' + r.content.ContentID, 'ok', { label: 'Buka', fn: () => CC.open(r.content.ContentID) }); });
ACT['rl.del'] = async () => { const c = M.c; if (!(await CC.confirm('Hapus "' + c.Judul + '" beserta seluruh naskah, scene, subtitle, dan statistiknya? Tidak dapat dibatalkan.', 'Hapus', true))) return; const id = M.id; try { await CC.api('content.delete', { contentId: id }); CC.remove([id]); CC.setLast(''); CC.toast('Konten dihapus', 'ok'); R.go('/library'); } catch (e) { CC.err(e); } };
reg('konten', renderRilis);
})();
