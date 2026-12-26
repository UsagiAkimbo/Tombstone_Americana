// SUNDOWN REACH - 0.28: bakes a sharp, hand-painted minimap image for each outdoor map.
// The image is 768 px across 600 m (about 1.3 px per metre, three times the old one). Heights are sampled once per pixel,
// hill shading comes from the neighbours, then roads, the rail line and building roofs are painted on top.
// The work runs a few rows at a time in idle moments after the game has loaded, so it never costs a frame.
'use strict';
window.MMBAKE = (() => {
const SPAN = 600;
const jobs = [];
let running = false;

// opts: { N, hf(x,z), colf(x,z,h,slope,outColor), Color (constructor with setRGB/lerp), blds, railZ, streets, roads, done(canvas) }
function job(opts) {
  const N = opts.N || 512, U = SPAN / N, P = N + 2;               // one pixel of border on every side for the shading
  const H = new Float32Array(P * P);
  let row = 0, phase = 0, img = null, cv = null, cx = null;
  const c = new opts.Color();
  const wx = (i) => (i - 1 + 0.5) * U - SPAN / 2;                  // grid column (with border) -> world x
  function heights() {                                             // one row of heights
    const z = wx(row); for (let i = 0; i < P; i++) H[row * P + i] = opts.hf(wx(i), z);
    if (++row >= P) { row = 0; phase = 1; }
  }
  function colours() {                                             // one row of colour, from the height grid
    if (!img) {
      cv = document.createElement('canvas'); cv.width = cv.height = N; cx = cv.getContext('2d');
      if (!cx) { phase = 3; return; }
      img = cx.createImageData(N, N);
    }
    const j = row, z = wx(j + 1), d = img.data;
    for (let i = 0; i < N; i++) {
      const o = (j + 1) * P + i + 1, h = H[o];
      const dx = (H[o + 1] - H[o - 1]) / (2 * U), dz = (H[o + P] - H[o - P]) / (2 * U);
      opts.colf(wx(i + 1), z, h, Math.hypot(dx, dz), c);
      // light from the north-west, like a painted relief map; flat ground stays at its true colour
      let sh = 1 + (-dx - dz) * 0.32; sh = sh < 0.62 ? 0.62 : sh > 1.3 ? 1.3 : sh;
      const p = (j * N + i) * 4;
      d[p] = Math.min(255, c.r * 255 * sh); d[p + 1] = Math.min(255, c.g * 255 * sh); d[p + 2] = Math.min(255, c.b * 255 * sh); d[p + 3] = 255;
    }
    if (++row >= N) { cx.putImageData(img, 0, 0); phase = 2; }
  }
  function overlay() { if (cx) paint(cx, N, opts); phase = 3; if (opts.done && cx) opts.done(cv); }
  return {
    step(budget) {
      const t0 = performance.now();
      while (phase < 3 && performance.now() - t0 < budget) { if (phase === 0) heights(); else if (phase === 1) colours(); else overlay(); }
      return phase >= 3;
    },
  };
}
const px = (v, N) => (v + SPAN / 2) / SPAN * N;
// roads, the rail line and roofs, drawn as vector shapes so they stay crisp
function paint(x, N, o) {
  const k = N / SPAN;
  x.save(); x.lineCap = 'round'; x.lineJoin = 'round';
  // wagon roads: a darker rut edge under a dusty centre
  const road = (w, col) => { x.strokeStyle = col; x.lineWidth = w * k; x.beginPath(); for (const s of o.roads || []) { x.moveTo(px(s[0][0], N), px(s[0][1], N)); x.lineTo(px(s[1][0], N), px(s[1][1], N)); } x.stroke(); };
  road(5.2, 'rgba(92,66,42,.45)'); road(3.4, 'rgba(196,160,112,.55)');
  for (const s of o.streets || []) {
    x.fillStyle = 'rgba(92,66,42,.42)'; x.fillRect(px(s.x0, N) - 1, px(s.z0, N) - 1, (s.x1 - s.x0) * k + 2, (s.z1 - s.z0) * k + 2);
    x.fillStyle = 'rgba(190,152,104,.5)'; x.fillRect(px(s.x0, N), px(s.z0, N), (s.x1 - s.x0) * k, (s.z1 - s.z0) * k);
  }
  // the rail line: dark bed with ties
  if (o.railZ != null) {
    const ry = px(o.railZ, N);
    x.fillStyle = 'rgba(40,32,26,.55)'; x.fillRect(0, ry - 1.6, N, 3.2);
    x.fillStyle = 'rgba(20,16,14,.6)'; for (let i = 0; i < N; i += 3) x.fillRect(i, ry - 2.4, 1, 4.8);
    x.fillStyle = 'rgba(150,150,160,.7)'; x.fillRect(0, ry - 0.9, N, 0.6); x.fillRect(0, ry + 0.4, N, 0.6);
  }
  // roofs: a soft drop shadow to the south-east, the roof, a lit ridge on the north-west edges
  const ROOF = { saloon: '#6a4630', sheriff: '#5a4a3c', store: '#6e5034', office: '#5c4434', church: '#e2d6bc', stable: '#7a5838', hotel: '#64402c',
    bank: '#6a6458', station: '#5a3a2a', house: '#6a4c34', shack: '#6a5a48', headframe: '#3a2c20', tent: '#d8c8a6', wagon: '#e8dcc0', chapel: '#9a9488', ruin: '#5a5048' };
  for (const b of o.blds || []) {
    const [cx0, cz0, w, d, , kind] = b, X = px(cx0 - w / 2, N), Z = px(cz0 - d / 2, N), Wp = w * k, Dp = d * k;
    if (kind === 'tower') { x.fillStyle = '#3a2c20'; x.beginPath(); x.arc(px(cx0, N), px(cz0, N), 2.4 * k, 0, 6.283); x.fill(); continue; }
    x.fillStyle = 'rgba(0,0,0,.32)'; x.fillRect(X + 1.2, Z + 1.4, Wp, Dp);
    x.fillStyle = ROOF[kind] || '#5e4632'; x.fillRect(X, Z, Wp, Dp);
    if (kind !== 'ruin' && kind !== 'tent' && kind !== 'wagon') { x.fillStyle = 'rgba(0,0,0,.18)'; if (w >= d) x.fillRect(X, Z + Dp / 2, Wp, Dp / 2); else x.fillRect(X + Wp / 2, Z, Wp / 2, Dp); }
    x.fillStyle = 'rgba(255,236,200,.28)'; x.fillRect(X, Z, Wp, 0.8); x.fillRect(X, Z, 0.8, Dp);
    x.strokeStyle = 'rgba(20,12,8,.55)'; x.lineWidth = 0.6; x.strokeRect(X + 0.3, Z + 0.3, Wp - 0.6, Dp - 0.6);
  }
  x.restore();
}
function pump() {
  running = true;
  const go = (dl) => {
    const budget = dl && dl.timeRemaining ? Math.max(2, Math.min(8, dl.timeRemaining() - 1)) : 4;
    while (jobs.length && budget > 0) { if (jobs[0].step(budget)) jobs.shift(); else break; }
    if (jobs.length) later(go); else running = false;
  };
  later(go);
}
const later = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 250 }) : setTimeout(f, 16));
function queue(j, delay) { setTimeout(() => { jobs.push(j); if (!running) pump(); }, delay || 0); }
return { job, queue, paint, SPAN, pending: () => jobs.length };
})();
