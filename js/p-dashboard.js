/* p-dashboard.js — Dashboard: ringkasan 365 hari, agenda, pipeline, performa, perhatian. Render dari store (tanpa jaringan). */
(function () {
'use strict';
const { $, esc, icon, S, R, D, ST } = CC;

/** Tanggal posting kosong ke depan (mengikuti frekuensi channel & hari libur). */
CC.emptySlots = function (from, days) {
  const ch = S.ch; if (!ch) return [];
  const f = ch.Frekuensi || { days: [1, 2, 3, 4, 5, 6, 7] }, dows = (f.days || []).map(Number), off = new Set(S.offdays.map(o => o.tanggal)), taken = new Set();
  S.contents.forEach(c => { if (c.TanggalTarget && c.Status !== 'Rejected') taken.add(c.TanggalTarget); });
  const out = []; for (let i = 0; i < days; i++) { const d = D.add(from, i); if (dows.includes(D.dow(d) + 1) && !off.has(d) && !taken.has(d)) out.push(d); } return out;
};
CC.yearStats = function (year) {
  const rows = S.contents.filter(c => c.TanggalTarget && c.TanggalTarget.slice(0, 4) === String(year) && c.Status !== 'Rejected');
  return { n: rows.length, total: (year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)) ? 366 : 365, rows };
};

function evRow(c) {
  return '<a class="li" href="#/cerita/' + encodeURIComponent(c.ContentID) + '" data-pf="' + esc(c.ContentID) + '" data-act="open" data-id="' + esc(c.ContentID) + '"><div style="width:44px;text-align:center;flex:none"><b style="display:block;font:700 18px var(--fh)">' + (c.TanggalTarget ? +c.TanggalTarget.slice(8) : '—') + '</b><span class="muted small">' + (c.TanggalTarget ? CC.BULAN[+c.TanggalTarget.slice(5, 7) - 1].slice(0, 3) : '') + '</span></div><div class="t"><b>' + esc(c.Judul) + '</b><span>' + esc(c.Kategori) + ' · ' + esc(c.ContentID) + '</span></div><div class="row" style="gap:6px">' + CC.plats(c.Platform) + CC.pill(c.Status) + '</div></a>';
}
CC.ACT.open = (el, e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); CC.open(el.dataset.id); };

function render() {
  const t = D.today(), yr = +t.slice(0, 4);
  if (!S.ch) {
    CC.setView('<div class="card">' + CC.empty('spark', 'Selamat datang di studio Anda', 'Mulai dengan membuat profil channel: niche, audiens, gaya, dan kategori tema. Setelah itu, generate kalender konten 7–90 hari dengan AI.', '<a class="btn primary" href="#/channel">' + icon('plus') + 'Buat channel pertama</a>') + '</div>');
    return;
  }
  const ys = CC.yearStats(yr), cnt = {}; ST && Object.keys(ST).forEach(k => { cnt[k] = 0; }); S.contents.forEach(c => { cnt[c.Status] = (cnt[c.Status] || 0) + 1; });
  const next7 = S.contents.filter(c => c.TanggalTarget >= t && c.TanggalTarget <= D.add(t, 7) && c.Status !== 'Rejected').sort((a, b) => a.TanggalTarget.localeCompare(b.TanggalTarget) || a.ContentID.localeCompare(b.ContentID));
  const late = S.contents.filter(c => c.TanggalTarget && c.TanggalTarget < t && !CC.SELESAI.includes(c.Status)).sort((a, b) => a.TanggalTarget.localeCompare(b.TanggalTarget));
  const needScript = S.contents.filter(c => c.Status === 'Idea' && c.TanggalTarget && c.TanggalTarget >= t).sort((a, b) => a.TanggalTarget.localeCompare(b.TanggalTarget)).slice(0, 4);
  const empty30 = CC.emptySlots(t, 30), highSim = S.contents.filter(c => c.LevelKemiripan === 'Tinggi' && !CC.SELESAI.includes(c.Status));
  const ready = (cnt['Ready'] || 0) + (cnt['Scheduled'] || 0), pub = cnt['Published'] || 0, pct = Math.min(100, Math.round(ys.n / ys.total * 100));
  const perf = S.perf, hasPerf = perf && (perf.views || perf.series.some(x => x));
  const mx = hasPerf ? Math.max.apply(null, perf.series.concat(1)) : 1;
  const stat = (n, l, d, extra) => '<div class="card stat"><span class="l">' + l + '</span><span class="n">' + n + '</span>' + (d || '') + (extra || '') + '</div>';
  const delta = v => v == null ? '' : '<span class="d ' + (v >= 0 ? 'up' : 'down') + '">' + (v >= 0 ? '▲ ' : '▼ ') + Math.abs(v) + '% vs 30 hari sebelumnya</span>';
  const pipe = Object.keys(ST).filter(k => k !== 'Rejected').map(k => '<div class="b"><span>' + esc(ST[k][0]) + '</span><div class="bar" style="--x:' + ST[k][1] + '"><i style="width:' + Math.min(100, (cnt[k] || 0) / Math.max(1, S.contents.length) * 100) + '%;background:' + ST[k][1] + '"></i></div><span>' + (cnt[k] || 0) + '</span></div>').join('');
  const warn = [];
  if (late.length) warn.push('<a class="li" href="#/library?f=late">' + icon('alert') + '<div class="t"><b>' + late.length + ' konten terlambat</b><span>Tanggal sudah lewat dan belum dijadwalkan/terbit.</span></div>' + icon('right') + '</a>');
  if (empty30.length && CC.canEdit()) warn.push('<a class="li" href="#/ide/batch">' + icon('cal') + '<div class="t"><b>' + empty30.length + ' slot kosong 30 hari ke depan</b><span>Isi dengan Generate Batch Kalender.</span></div>' + icon('right') + '</a>');
  if (highSim.length) warn.push('<a class="li" href="#/library?f=sim">' + icon('shield') + '<div class="t"><b>' + highSim.length + ' ide berkemiripan tinggi</b><span>Ubah tokoh, lokasi, atau konflik agar tidak terasa berulang.</span></div>' + icon('right') + '</a>');
  const aiOk = S.ai.openai || S.ai.anthropic || S.ai.gemini;
  if (!aiOk) warn.push('<a class="li" href="#/settings/ai">' + icon('bolt') + '<div class="t"><b>API key AI belum diisi</b><span>Isi di Pengaturan → Konfigurasi AI agar fitur generate aktif.</span></div>' + icon('right') + '</a>');
  CC.setView(
    '<div class="ph-head"><div><div class="crumb">' + D.long(t) + '</div><h1>Halo, ' + esc((S.me.nama || '').split(' ')[0]) + '</h1><p>' + esc(S.ch.NamaChannel) + ' · target posting ' + esc(S.ch.JamPosting || '19:30') + ' WIB</p></div>' +
    '<div class="row wrap">' + (CC.canEdit() ? '<a class="btn" href="#/ide">' + icon('spark') + 'Generate ide</a><a class="btn primary" href="#/ide/batch">' + icon('cal') + 'Batch kalender</a>' : '') + '</div></div>' +
    '<div class="grid g4" style="margin-bottom:20px">' +
      stat(ys.n + '<small class="muted" style="font:500 14px var(--fb)"> / ' + ys.total + '</small>', 'Kalender ' + yr + ' terisi', '<div class="bar"><i style="width:' + pct + '%"></i></div>', '<span class="small muted">' + pct + '% dari target 365 hari</span>') +
      stat(ready, 'Siap tayang / dijadwalkan', '<span class="small muted">' + (cnt['Editing'] || 0) + ' sedang diedit</span>') + stat(pub, 'Sudah terbit', '<span class="small muted">' + (cnt['Script Draft'] || 0) + ' draf naskah</span>') +
      stat('<span style="color:' + (late.length ? 'var(--bad)' : 'inherit') + '">' + late.length + '</span>', 'Terlambat', '<span class="small muted">' + empty30.length + ' slot kosong (30 hari)</span>') + '</div>' +
    '<div class="split"><div class="stack">' +
      '<div class="card"><div class="card-h"><h3>' + icon('clock') + 'Agenda 7 hari ke depan</h3><a href="#/kalender" class="small">Buka kalender</a></div>' + (next7.length ? next7.map(evRow).join('') : CC.empty('cal', 'Belum ada konten 7 hari ke depan', 'Generate batch kalender untuk mengisi jadwal.', CC.canEdit() ? '<a class="btn primary sm" href="#/ide/batch">Generate batch</a>' : '')) + '</div>' +
      (needScript.length ? '<div class="card"><div class="card-h"><h3>' + icon('file') + 'Perlu ditulis naskahnya</h3></div>' + needScript.map(evRow).join('') + '</div>' : '') +
      '<div class="card"><div class="card-h"><h3>' + icon('chart') + 'Performa 30 hari</h3><a href="#/analytics" class="small">Detail</a></div>' + (hasPerf ? '<div class="row wrap" style="gap:24px;margin-bottom:10px"><div class="stat"><span class="l">Views</span><span class="n">' + CC.compact(perf.views) + '</span>' + delta(perf.delta.views) + '</div><div class="stat"><span class="l">Suka</span><span class="n">' + CC.compact(perf.likes) + '</span></div><div class="stat"><span class="l">Bagikan</span><span class="n">' + CC.compact(perf.shares) + '</span></div><div class="stat"><span class="l">Simpan</span><span class="n">' + CC.compact(perf.saves) + '</span></div></div><div class="spark" aria-label="Views harian 30 hari">' + perf.series.map(v => '<i title="' + v + '" style="height:' + Math.max(3, v / mx * 100) + '%"></i>').join('') + '</div>' : CC.empty('chart', 'Belum ada data performa', 'Masukkan statistik video yang sudah tayang (manual) di halaman Analytics.', '<a class="btn sm" href="#/analytics">Buka Analytics</a>')) + '</div>' +
    '</div><div class="stack">' +
      '<div class="card"><div class="card-h"><h3>' + icon('flag') + 'Perlu perhatian</h3></div>' + (warn.join('') || '<p class="muted">Semua beres. Tidak ada hal mendesak.</p>') + '</div>' +
      '<div class="card"><div class="card-h"><h3>' + icon('gauge') + 'Pipeline produksi</h3></div><div class="bars">' + pipe + '</div></div>' +
      '<div class="card"><div class="card-h"><h3>' + icon('bolt') + 'Kuota AI bulan ini</h3></div><div class="bar ' + (S.usage.used / S.usage.limit > .9 ? 'bad' : '') + '"><i style="width:' + Math.min(100, S.usage.used / S.usage.limit * 100) + '%"></i></div><p class="small muted" style="margin-top:8px">' + CC.fmtN(S.usage.used) + ' dari ' + CC.fmtN(S.usage.limit) + ' token · reset ' + S.usage.resetDays + ' hari lagi. Naskah hanya dibuat untuk konten yang Anda pilih agar biaya terkendali.</p></div>' +
    '</div></div>');
}
R.add('dashboard', /^\/dashboard\/?$/, () => { render(); CC.onBoot = render; return () => { CC.onBoot = null; }; });
})();
