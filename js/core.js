/* core.js — utilitas, ikon, API (batch + dedupe + SWR), store, UI (toast/modal/menu), router. Tanpa dependensi. */
(function () {
'use strict';
const CC = window.CC = {};
const $ = CC.$ = (s, r) => (r || document).querySelector(s);
const $$ = CC.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = CC.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
CC.debounce = (fn, ms) => { let t; const f = (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; f.flush = (...a) => { clearTimeout(t); fn(...a); }; f.cancel = () => clearTimeout(t); return f; };
CC.num = (v, d) => { const n = Number(v); return isFinite(n) ? n : (d || 0); };
CC.fmtN = n => new Intl.NumberFormat('id-ID').format(Math.round(CC.num(n)));
CC.compact = n => { n = CC.num(n); return n >= 1e6 ? (n / 1e6).toFixed(1).replace('.0', '') + ' jt' : n >= 1e3 ? (n / 1e3).toFixed(1).replace('.0', '') + ' rb' : String(Math.round(n)); };

/* ---------- tanggal (string yyyy-mm-dd, aritmetika UTC → aman kabisat/DST) ---------- */
const BULAN = CC.BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI = CC.HARI = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const D = CC.D = {
  parse: s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null; },
  ymd: d => d.toISOString().slice(0, 10),
  add: (s, n) => { const d = D.parse(s); d.setUTCDate(d.getUTCDate() + n); return D.ymd(d); },
  diff: (a, b) => Math.round((D.parse(b) - D.parse(a)) / 864e5),
  dow: s => (D.parse(s).getUTCDay() + 6) % 7,                       // 0 = Senin
  ym: s => s.slice(0, 7),
  dim: (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate(),
  short: s => { const d = D.parse(s); return d ? d.getUTCDate() + ' ' + BULAN[d.getUTCMonth()].slice(0, 3) + ' ' + d.getUTCFullYear() : '—'; },
  long: s => { const d = D.parse(s); return d ? HARI[D.dow(s)] + ', ' + d.getUTCDate() + ' ' + BULAN[d.getUTCMonth()] + ' ' + d.getUTCFullYear() : '—'; },
  today: () => CC.S.today || D.ymd(new Date(Date.now() + 7 * 36e5))
};
CC.relTime = iso => { if (!iso) return '—'; const t = new Date(iso + (iso.length === 19 ? '+07:00' : '')), s = (Date.now() - t) / 1000; if (!isFinite(s)) return iso; if (s < 60) return 'baru saja'; if (s < 3600) return Math.floor(s / 60) + ' mnt lalu'; if (s < 86400) return Math.floor(s / 3600) + ' jam lalu'; return iso.slice(0, 10) === D.today() ? 'hari ini' : D.short(iso.slice(0, 10)); };

/* ---------- ikon ---------- */
const P = {
  dash: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  cal: '<rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 3v3.5M16 3v3.5"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  file: '<path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  film: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 4v5M13 4v5M18 4v5"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2.5"/><circle cx="9" cy="9" r="1.8"/><path d="M21 15l-5-5L5 21"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>',
  sub: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M7 11h4M13 11h4M7 15h6"/>',
  hash: '<path d="M5 9h15M4 15h15M10 3L8 21M16 3l-2 18"/>',
  folder: '<path d="M3 7a2 2 0 012-2h4l2 2.5h8a2 2 0 012 2V18a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  gear: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.2"/><circle cx="8" cy="17" r="2.2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', bell: '<path d="M6 16V11a6 6 0 1112 0v5l1.5 2h-15z"/><path d="M10 21h4"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 119.5 4 7 7 0 0020 14.5z"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
  chev: '<path d="M7 9l5-5 5 5M7 15l5 5 5-5"/>', down: '<path d="M6 9l6 6 6-6"/>', left: '<path d="M15 6l-6 6 6 6"/>', right: '<path d="M9 6l6 6-6 6"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  edit: '<path d="M4 20h4L19 9a2.8 2.8 0 00-4-4L4 16z"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/>',
  dl: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', ul: '<path d="M12 16V5M7 9l5-5 5 5M5 20h14"/>', lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.8 6.6 19.8l1.1-6.1L3.2 9.4l6.1-.8z"/>', play: '<path d="M7 4.5v15l12-7.5z"/>',
  refresh: '<path d="M20 11a8 8 0 00-14.5-4M4 4v4h4M4 13a8 8 0 0014.5 4M20 20v-4h-4"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  alert: '<path d="M12 4l10 17H2z"/><path d="M12 10v5M12 18v.5"/>', link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', out: '<path d="M10 4H6a2 2 0 00-2 2v12a2 2 0 002 2h4M15 8l4 4-4 4M19 12H9"/>',
  dots: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>', arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>', up: '<path d="M6 15l6-6 6 6"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  grip: '<circle cx="9" cy="6" r="1.2"/><circle cx="15" cy="6" r="1.2"/><circle cx="9" cy="12" r="1.2"/><circle cx="15" cy="12" r="1.2"/><circle cx="9" cy="18" r="1.2"/><circle cx="15" cy="18" r="1.2"/>',
  bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0012 3z"/>', flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>', globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  bolt: '<path d="M13 3L5 13h6l-1 8 8-10h-6z"/>', mood: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 007 0M9 9.5v.5M15 9.5v.5"/>', pin: '<path d="M12 21s-7-6-7-11a7 7 0 0114 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  rewind: '<path d="M4 12a8 8 0 108-8H7M7 4L4 7l3 3"/>', split: '<path d="M4 12h16M12 4v16"/>', gauge: '<path d="M4 16a8 8 0 1116 0"/><path d="M12 16l4-5"/>', send: '<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>'
};
const icon = CC.icon = (n, c) => '<i data-i="' + n + '"' + (c ? ' class="' + c + '"' : '') + '>' + (P[n] ? '<svg viewBox="0 0 24 24" aria-hidden="true">' + P[n] + '</svg>' : '') + '</i>';
CC.hydrate = root => $$('i[data-i]:empty', root).forEach(e => { const n = e.dataset.i; if (P[n]) e.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + P[n] + '</svg>'; });

/* ---------- konstanta domain ---------- */
const ST = CC.ST = {
  'Idea': ['Ideasi', '#64748B'], 'Script Draft': ['Draf Naskah', '#F59E0B'], 'Script Approved': ['Naskah Disetujui', '#0284C7'], 'Visual Production': ['Produksi Visual', '#8B5CF6'],
  'Editing': ['Proses Editing', '#EC4899'], 'Ready': ['Siap Tayang', '#14B8A6'], 'Scheduled': ['Dijadwalkan', '#3B82F6'], 'Published': ['Terbit', '#10B981'], 'Archived': ['Diarsipkan', '#94A3B8'], 'Rejected': ['Ditolak', '#EF4444']
};
CC.STATUS_LIST = Object.keys(ST);
CC.STATUS_MAJU = { 'Idea': 'Script Draft', 'Script Draft': 'Script Approved', 'Script Approved': 'Visual Production', 'Visual Production': 'Editing', 'Editing': 'Ready', 'Ready': 'Scheduled', 'Scheduled': 'Published', 'Published': 'Archived' };
CC.SELESAI = ['Scheduled', 'Published', 'Archived', 'Rejected'];
CC.PLATFORMS = ['TikTok', 'Reels', 'Shorts', 'FBReels'];
CC.PLAT_LBL = { TikTok: 'TikTok', Reels: 'Reels', Shorts: 'Shorts', FBReels: 'FB Reels' };
CC.SIMC = { Rendah: '#10B981', Sedang: '#F59E0B', Tinggi: '#EF4444' };
CC.TIPE_HOOK = ['Penasaran / Gap Twist', 'Emosi Langsung / Relatable', 'Pertanyaan Reflektif', 'Pernyataan Kontroversial / Dilema', 'Adegan Mengejutkan', 'Pengakuan Personal'];
CC.EMOSI = ['haru', 'hangat', 'semangat', 'tenang', 'reflektif', 'lega', 'bangga', 'rindu'];
CC.GAYA = ['Cinematic realistic', 'Indonesian everyday life', '3D animation', 'Anime', 'Illustrative', 'Documentary', 'Minimalist', 'Warm inspirational', 'Moody dramatic'];
CC.pill = st => { const m = ST[st] || [st || '—', '#64748B']; return '<span class="pill" style="--c:' + m[1] + '">' + esc(m[0]) + '</span>'; };
CC.sim = (lv, sc) => lv ? '<span class="sim" style="--c:' + (CC.SIMC[lv] || '#64748B') + '" title="Skor kemiripan internal — indikator, bukan jaminan keunikan">' + (sc != null && sc !== '' ? esc(sc) + '% · ' : '') + esc(lv) + '</span>' : '';
CC.plats = csv => String(csv || '').split(',').filter(Boolean).map(p => '<span class="plat ' + esc(p) + '" title="' + esc(CC.PLAT_LBL[p] || p) + '">' + esc((CC.PLAT_LBL[p] || p)[0]) + '</span>').join('');
CC.empty = (ic, title, msg, cta) => '<div class="empty"><div class="ill">' + icon(ic) + '</div><h3>' + esc(title) + '</h3><p style="max-width:44ch">' + esc(msg || '') + '</p>' + (cta || '') + '</div>';
CC.sk = (n, h) => Array.from({ length: n || 3 }, () => '<div class="sk" style="height:' + (h || 64) + 'px"></div>').join('');

/* ---------- store ---------- */
const S = CC.S = { me: null, channels: [], ch: null, contents: [], byId: {}, offdays: [], settings: {}, usage: { used: 0, limit: 1, resetDays: 0 }, ai: {}, today: '', perf: null, kontak: [], version: '' };
const SNAP = 'cc_snap_v1';
function index() { S.byId = {}; S.contents.forEach(c => { S.byId[c.ContentID] = c; }); }
CC.applyBoot = (d, fromSnap) => {
  Object.assign(S, { me: d.me, channels: d.channels || [], ch: d.channel || null, contents: d.contents || [], offdays: d.offdays || [], settings: d.settings || {}, usage: d.usage || S.usage, ai: d.ai || {}, today: d.today || S.today, perf: d.perf || null, kontak: d.kontak || [], version: d.version || '' });
  index();
  if (!fromSnap) saveSnap();
};
const saveSnap = CC.debounce(() => { try { localStorage.setItem(SNAP, JSON.stringify({ me: S.me, channels: S.channels, channel: S.ch, contents: S.contents, offdays: S.offdays, settings: S.settings, usage: S.usage, ai: S.ai, today: S.today, perf: S.perf, kontak: S.kontak, version: S.version })); } catch (e) { /* kuota penuh: abaikan */ } }, 800);
CC.saveSnap = saveSnap;
CC.loadSnap = () => { try { const j = JSON.parse(localStorage.getItem(SNAP) || 'null'); return j && j.me ? j : null; } catch (e) { return null; } };
CC.clearSnap = () => { try { localStorage.removeItem(SNAP); } catch (e) { /* */ } };
CC.catList = () => (S.ch && S.ch.Kategori || []).filter(k => k.aktif !== false).map(k => k.nama);
CC.canEdit = () => S.me && (S.me.role === 'owner' || S.me.role === 'editor');
CC.isOwner = () => S.me && S.me.role === 'owner';
/** Perbarui konten di store + snapshot (dipakai optimistic UI & hasil server). */
CC.upsert = c => { if (!c || !c.ContentID) return; const i = S.contents.findIndex(x => x.ContentID === c.ContentID); if (i < 0) S.contents.push(c); else S.contents[i] = Object.assign(S.contents[i], c); S.byId[c.ContentID] = i < 0 ? c : S.contents[i]; saveSnap(); return S.byId[c.ContentID]; };
CC.patch = (id, p) => { const c = S.byId[id]; if (!c) return () => { }; const old = {}; Object.keys(p).forEach(k => { old[k] = c[k]; }); Object.assign(c, p); saveSnap(); return () => { Object.assign(c, old); saveSnap(); }; };
CC.remove = ids => { const set = new Set(ids); S.contents = S.contents.filter(c => !set.has(c.ContentID)); index(); ids.forEach(id => CC.DET.delete(id)); saveSnap(); };

/* ---------- API ---------- */
const API = CC.API = { token: '', epoch: 0, inflight: new Map(), queue: [], timer: 0, online: true };
try { API.token = localStorage.getItem('cc_tok') || ''; } catch (e) { /* */ }
CC.setToken = t => { API.token = t || ''; try { t ? localStorage.setItem('cc_tok', t) : localStorage.removeItem('cc_tok'); } catch (e) { /* */ } };
const READS = new Set(['content.get', 'content.list', 'analytics.overview', 'settings.get', 'template.list', 'kontak.list', 'notif.queue', 'log.list', 'user.list', 'job.get', 'auth.me']);
const AI_ACTIONS = /^(calendar\.(generate|replan)|idea\.generate|script\.(generate|variation)|scene\.(generate|regenerate)|prompt\.generate|caption\.generate|analytics\.insight|ai\.test|voice\.generate|import\.run|export\.backup)$/;
class ApiError extends Error { constructor(m, code, data) { super(m); this.code = code; this.data = data; } }
CC.ApiError = ApiError;
function url() { const u = (window.APP_CONFIG || {}).GAS_URL || ''; if (!u || /GANTI|XXXX/.test(u)) throw new ApiError('Konfigurasi belum lengkap: isi GAS_URL di js/config.js dengan URL Web App Apps Script.', 'CONFIG'); return u; }
async function post(body, ms) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms || 60000);
  try {
    const r = await fetch(url(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: ctl.signal, redirect: 'follow' });
    if (!r.ok) throw new ApiError('Server menjawab ' + r.status + '.', 'HTTP');
    const j = await r.json(); setOnline(true); return j;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    if (e.name === 'AbortError') throw new ApiError('Permintaan terlalu lama. Coba lagi sebentar.', 'TIMEOUT');
    setOnline(false); throw new ApiError('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.', 'NET');
  } finally { clearTimeout(t); }
}
function setOnline(v) { if (API.online === v) return; API.online = v; const o = $('#offline'); if (o) o.hidden = v; }
window.addEventListener('online', () => setOnline(true)); window.addEventListener('offline', () => setOnline(false));
function settle(j, resolve, reject) {
  if (j && j.success) return resolve(j.data);
  const code = j && j.code || 'ERR';
  if (code === 'AUTH') CC.onAuthLost && CC.onAuthLost();
  reject(new ApiError(j && j.message || 'Terjadi kesalahan.', code, j));
}
function flush() {
  API.timer = 0; const q = API.queue.splice(0, 12); if (API.queue.length) API.timer = setTimeout(flush, 0);
  if (!q.length) return;
  if (q.length === 1) { const c = q[0]; post({ action: c.action, token: API.token, data: c.data }, c.ms).then(j => settle(j, c.resolve, c.reject), c.reject); return; }
  post({ action: 'batch', token: API.token, calls: q.map(c => ({ action: c.action, data: c.data })) }, 60000).then(j => {
    if (!j.success) return q.forEach(c => settle(j, c.resolve, c.reject));
    q.forEach((c, i) => settle(j.data.results[i], c.resolve, c.reject));
  }, e => q.forEach(c => c.reject(e)));
}
/** Satu pintu API. Baca: dedupe in-flight + batch dalam satu tick. Tulis: langsung + naikkan epoch (batalkan berbagi). */
CC.api = (action, data, opt) => {
  opt = opt || {}; data = data || {};
  const ms = opt.timeout || (AI_ACTIONS.test(action) ? 330000 : 60000);
  if (!READS.has(action) || opt.nobatch) {
    if (!READS.has(action)) API.epoch++;
    return new Promise((resolve, reject) => post({ action, token: API.token, data }, ms).then(j => settle(j, resolve, reject), reject));
  }
  const key = API.epoch + '|' + action + '|' + JSON.stringify(data);
  if (API.inflight.has(key)) return API.inflight.get(key);
  const p = new Promise((resolve, reject) => { API.queue.push({ action, data, resolve, reject, ms }); if (!API.timer) API.timer = setTimeout(flush, 0); });
  API.inflight.set(key, p); const done = () => API.inflight.delete(key); p.then(done, done);
  return p;
};
CC.login = (email, password) => new Promise((resolve, reject) => post({ action: 'auth.login', data: { email, password } }, 30000).then(j => settle(j, resolve, reject), reject));

/* detail konten: cache sesi + prefetch + SWR */
CC.DET = new Map();   // id → { t, v }
CC.detail = (id, opt) => {
  opt = opt || {}; const hit = CC.DET.get(id);
  if (hit && !opt.force && Date.now() - hit.t < 5 * 60000) return Promise.resolve(hit.v);
  return CC.api('content.get', { contentId: id }).then(v => { CC.DET.set(id, { t: Date.now(), v }); return v; });
};
CC.cachedDetail = id => { const h = CC.DET.get(id); return h ? h.v : null; };
CC.putDetail = (id, v) => CC.DET.set(id, { t: Date.now(), v });
CC.touchDetail = (id, fn) => { const h = CC.DET.get(id); if (h) { fn(h.v); h.t = Date.now(); } };
CC.prefetch = id => { if (!id) return; const h = CC.DET.get(id); if (h && Date.now() - h.t < 4 * 60000) return; CC.detail(id).catch(() => { }); };

/* ---------- UI: toast, modal, menu, busy ---------- */
CC.toast = (msg, type, action) => {
  const t = document.createElement('div'); t.className = 'toast ' + (type || ''); t.setAttribute('role', type === 'err' ? 'alert' : 'status');
  t.innerHTML = icon(type === 'err' ? 'alert' : type === 'ok' ? 'check' : 'info') + '<span>' + esc(msg) + '</span>' + (action ? '<button type="button">' + esc(action.label) + '</button>' : '');
  CC.hydrate(t); $('#toasts').appendChild(t);
  if (action) $('button', t).onclick = () => { action.fn(); t.remove(); };
  setTimeout(() => t.remove(), type === 'err' ? 7000 : action ? 6000 : 3200);
};
CC.err = e => { if (e && e.code === 'AUTH') return; CC.toast(e && e.message || 'Terjadi kesalahan.', 'err'); };
CC.busy = (btn, on) => { if (btn) btn.classList.toggle('busy', !!on); };
/** Jalankan aksi async pada tombol (anti-klik ganda + pesan galat ramah). */
CC.run = async (btn, fn) => { if (btn && btn.classList.contains('busy')) return; CC.busy(btn, true); try { return await fn(); } catch (e) { CC.err(e); } finally { CC.busy(btn, false); } };
CC.copy = async (text, msg) => {
  try { await navigator.clipboard.writeText(text); } catch (e) { const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (x) { /* */ } t.remove(); }
  CC.toast(msg || 'Disalin ke papan klip', 'ok');
};
CC.download = (name, mime, text) => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([text], { type: mime + ';charset=utf-8' })); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000); };

CC.downloadB64 = (name, mime, b64) => { const bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); const a = document.createElement('a'), u = URL.createObjectURL(new Blob([u8], { type: mime })); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); };

let modalStack = [];
CC.modal = o => new Promise(resolve => {
  const ov = document.createElement('div'); ov.className = 'ov';
  const acts = (o.actions || [{ label: 'Tutup', value: null }]).map((a, i) => '<button type="button" class="btn ' + (a.cls || '') + '" data-mi="' + i + '">' + (a.icon ? icon(a.icon) : '') + esc(a.label) + '</button>').join('');
  ov.innerHTML = '<div class="modal ' + (o.size || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(o.title || '') + '"><div class="modal-h"><h3>' + esc(o.title || '') + '</h3><button type="button" class="icon-btn" data-mx aria-label="Tutup">' + icon('x') + '</button></div><div class="modal-b">' + (o.body || '') + '</div>' + (o.actions === false ? '' : '<div class="modal-f">' + acts + '</div>') + '</div>';
  CC.hydrate(ov); $('#layer').appendChild(ov); modalStack.push(ov);
  const root = $('.modal', ov), close = v => { ov.remove(); modalStack = modalStack.filter(x => x !== ov); resolve(v); };
  ov.api = { close, root, el: ov };
  ov.addEventListener('mousedown', e => { if (e.target === ov && !o.sticky) close(null); });
  ov.addEventListener('click', async e => {
    if (e.target.closest('[data-mx]')) return close(null);
    const b = e.target.closest('[data-mi]'); if (!b) return;
    const a = o.actions[+b.dataset.mi]; let val = a.value;
    if (a.fn) { try { CC.busy(b, true); const r = await a.fn(root, close); CC.busy(b, false); if (r === false) return; val = r === undefined ? a.value : r; } catch (er) { CC.busy(b, false); CC.err(er); return; } }
    close(val);
  });
  if (o.onOpen) o.onOpen(root, close);
  const f = $('input:not([type=hidden]),textarea,select', root); if (f && !o.noFocus && window.innerWidth > 767) f.focus();
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { const m = modalStack[modalStack.length - 1]; if (m) { m.api.close(null); return; } closeMenu(); } });
CC.confirm = (msg, label, danger, title) => CC.modal({ title: title || 'Konfirmasi', body: '<p>' + esc(msg) + '</p>', actions: [{ label: 'Batal', value: false }, { label: label || 'Ya, lanjutkan', value: true, cls: danger ? 'danger' : 'primary' }] });
let menuEl = null;
function closeMenu() { if (menuEl) { menuEl.remove(); menuEl = null; } }
CC.closeMenu = closeMenu;
/** Menu popover: items [{label,sub,icon,value,on,sep}] → Promise(value). */
CC.menu = (anchor, items, o) => new Promise(resolve => {
  closeMenu(); o = o || {};
  const m = document.createElement('div'); m.className = 'menu'; m.setAttribute('role', 'menu');
  m.innerHTML = items.map((it, i) => it.sep ? '<hr style="border:0;border-top:1px solid var(--bd2);margin:4px 0">' : '<button type="button" role="menuitem" class="mi ' + (it.on ? 'on' : '') + '" data-v="' + i + '">' + (it.icon ? icon(it.icon) : '') + '<span style="flex:1;min-width:0"><span>' + esc(it.label) + '</span>' + (it.sub ? '<small>' + esc(it.sub) + '</small>' : '') + '</span>' + (it.on ? icon('check', 'i16') : '') + '</button>').join('');
  CC.hydrate(m); document.body.appendChild(m); menuEl = m;
  const r = anchor.getBoundingClientRect(), mw = m.offsetWidth, mh = m.offsetHeight;
  let left = o.right === false ? r.left : r.right - mw, top = r.bottom + 6;
  if (window.innerWidth < 768) left = Math.max(8, Math.min(left, window.innerWidth - mw - 8));
  left = Math.max(8, Math.min(left, window.innerWidth - mw - 8)); if (top + mh > window.innerHeight - 8) top = Math.max(8, r.top - mh - 6);
  m.style.left = left + 'px'; m.style.top = top + 'px';
  const off = e => { if (!m.contains(e.target) && e.target !== anchor) { closeMenu(); document.removeEventListener('mousedown', off, true); resolve(null); } };
  setTimeout(() => document.addEventListener('mousedown', off, true), 0);
  m.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; const it = items[+b.dataset.v]; closeMenu(); document.removeEventListener('mousedown', off, true); resolve(it.value); });
});

/* ---------- router + delegasi ---------- */
const R = CC.R = { routes: [], cur: null, cleanup: null, last: '' };
const ACT = CC.ACT = {}, INP = CC.INP = {}, CHG = CC.CHG = {};
R.add = (name, re, fn) => R.routes.push({ name, re, fn });
R.go = p => { if (location.hash === '#' + p) R.render(); else location.hash = p; };
CC.setView = html => { const v = $('#view'); v.innerHTML = html; CC.hydrate(v); return v; };
R.render = () => {
  const full = (location.hash || '#/dashboard').slice(1) || '/dashboard', qi = full.indexOf('?'), path = qi < 0 ? full : full.slice(0, qi), query = qi < 0 ? '' : full.slice(qi + 1); let m = null, route = null;
  for (const r of R.routes) { m = r.re.exec(path); if (m) { route = r; break; } }
  if (!route) { route = R.routes[0]; m = [path]; }
  if (typeof R.cleanup === 'function') { try { R.cleanup(); } catch (e) { /* */ } } R.cleanup = null;
  R.cur = { name: route.name, params: m.slice(1).map(decodeURIComponent), path, query };
  CC.markNav(); closeMenu();
  const v = $('#view'); v.scrollTop = 0; window.scrollTo(0, 0);
  try { R.cleanup = route.fn.apply(null, R.cur.params) || null; } catch (e) { console.error(e); CC.setView(CC.empty('alert', 'Halaman gagal dimuat', e.message)); }
  document.title = (route.title || route.name[0].toUpperCase() + route.name.slice(1)) + ' · AI Content Creator 365';
  const sd = $('#side'); sd.classList.remove('open'); $('#scrim').classList.remove('on');
};
window.addEventListener('hashchange', () => { if (CC.ready) R.render(); });
const lookup = (map, e, attr) => { const el = e.target.closest('[' + attr + ']'); if (!el) return; const fn = map[el.getAttribute(attr)]; return fn ? [fn, el] : null; };
document.addEventListener('click', e => { const h = lookup(ACT, e, 'data-act'); if (h) { if (h[1].tagName === 'A' && !h[1].getAttribute('href')) e.preventDefault(); h[0](h[1], e); } });
document.addEventListener('input', e => { const h = lookup(INP, e, 'data-in'); if (h) h[0](h[1], e); });
document.addEventListener('change', e => { const h = lookup(CHG, e, 'data-ch'); if (h) h[0](h[1], e); });
document.addEventListener('pointerover', e => { const el = e.target.closest('[data-pf]'); if (el) CC.prefetch(el.dataset.pf); }, { passive: true });
document.addEventListener('touchstart', e => { const el = e.target.closest('[data-pf]'); if (el) CC.prefetch(el.dataset.pf); }, { passive: true });

/* langkah studio */
CC.STEPS = [['cerita', 'Cerita', 'file'], ['storyboard', 'Storyboard', 'film'], ['visual', 'Visual Prompt', 'image'], ['voice', 'Voice-over', 'mic'], ['subtitle', 'Subtitle', 'sub'], ['caption', 'Caption', 'hash'], ['konten', 'Rilis', 'send']];
CC.lastId = () => { try { return localStorage.getItem('cc_last') || ''; } catch (e) { return ''; } };
CC.setLast = id => { try { localStorage.setItem('cc_last', id); } catch (e) { /* */ } };
CC.open = (id, step) => { CC.setLast(id); R.go('/' + (step || 'cerita') + '/' + encodeURIComponent(id)); };
CC.stepHref = (step) => { let id = CC.lastId(); if (!S.byId[id]) { const c = S.contents.filter(x => x.Status !== 'Archived' && x.Status !== 'Rejected').sort((a, b) => String(a.TanggalTarget || '9').localeCompare(String(b.TanggalTarget || '9')))[0]; id = c ? c.ContentID : ''; } return '#/' + step + (id ? '/' + encodeURIComponent(id) : ''); };

CC.fld = (label, name, val, o) => { o = o || {}; const t = o.type || 'text'; const a = 'name="' + esc(name) + '" ' + (o.ph ? 'placeholder="' + esc(o.ph) + '" ' : '') + (o.attrs || '');
  const inner = o.rows ? '<div class="taw"><textarea ' + a + ' rows="' + o.rows + '">' + esc(val) + '</textarea></div>' : o.options ? '<select ' + a + '>' + o.options.map(x => { const v = Array.isArray(x) ? x[0] : x, l = Array.isArray(x) ? x[1] : x; return '<option value="' + esc(v) + '"' + (String(v) === String(val) ? ' selected' : '') + '>' + esc(l) + '</option>'; }).join('') + '</select>' : '<input type="' + t + '" ' + a + ' value="' + esc(val) + '">';
  return '<label class="fld"><span>' + esc(label) + '</span>' + inner + (o.hint ? '<small>' + esc(o.hint) + '</small>' : '') + '</label>'; };
CC.formData = root => { const o = {}; $$('[name]', root).forEach(e => { if (e.type === 'checkbox') o[e.name] = e.checked; else if (e.type === 'radio') { if (e.checked) o[e.name] = e.value; } else o[e.name] = e.value; }); return o; };
})();
