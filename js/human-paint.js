// SUNDOWN REACH - 0.60: painting a rider's texture, the way World of Warcraft composes its character skins.
// One atlas per rider, laid out by the Blender unwrap (assets/human-src/build_human.py): the skin first (with painted
// light and shade, since WoW's textures carry their own), then the face (eyes, brows, lips, markings, stubble), hair
// and beard colour, then each worn item in its own band: trousers, boots, shirt or coat, sleeves, gloves, bracers,
// belt, the duster's panels, the bandana, and small swatches for the hat, shoulders, weapon and off hand.
// Every item is painted from its look and finish (shared/catalog.js): Oxblood leather, Gingham, Blued iron, Walnut...
// with a hand-painted pattern for its material and more trim the better its quality.
'use strict';
(() => {
const HP = window.HUMAN_PAINT = {};
const TAU = Math.PI * 2;
const hexRGB = (h) => { const n = parseInt(String(h).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgb = (c) => 'rgb(' + c.map(v => Math.max(0, Math.min(255, Math.round(v)))).join(',') + ')';
const shade = (h, k) => rgb(hexRGB(h).map(v => v * k));
const mix = (a, b, t) => { const A = hexRGB(a), B = hexRGB(b); return rgb(A.map((v, i) => v + (B[i] - v) * t)); };
const rnd = (seed) => { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

// ---------------- material tiles: small hand-painted patterns, made once ----------------
const tiles = {};
function tileCanvas(n) { const c = document.createElement('canvas'); c.width = c.height = n; return c; }
function tile(kind, c1, c2) {
  const key = kind + c1 + c2; if (tiles[key]) return tiles[key];
  const N = 32, cv = tileCanvas(N), x = cv.getContext('2d'), r = rnd(kind.length * 977 + N);
  x.fillStyle = c1; x.fillRect(0, 0, N, N);
  const dots = (n, sz, col, a) => { x.globalAlpha = a; x.fillStyle = col; for (let i = 0; i < n; i++) x.fillRect(r() * N, r() * N, sz, sz); x.globalAlpha = 1; };
  const lines = (step, col, a, w, vert) => { x.globalAlpha = a; x.fillStyle = col; for (let i = 0; i < N; i += step) vert ? x.fillRect(i, 0, w, N) : x.fillRect(0, i, N, w); x.globalAlpha = 1; };
  const dk = shade(c1, 0.72), lt = shade(c1, 1.2);
  switch (kind) {
    case 'weave': lines(2, dk, 0.18, 1, true); lines(2, dk, 0.14, 1, false); dots(30, 1, lt, 0.2); break;
    case 'tweed': for (let i = 0; i < 120; i++) { x.fillStyle = r() < 0.5 ? dk : lt; x.globalAlpha = 0.35; x.fillRect(r() * N, r() * N, 2, 1); } x.globalAlpha = 1; break;
    case 'check': x.fillStyle = c2; x.globalAlpha = 0.55; for (let i = 0; i < N; i += 8) { x.fillRect(i, 0, 4, N); x.fillRect(0, i, N, 4); } x.globalAlpha = 1; break;
    case 'plaid': x.fillStyle = c2; x.globalAlpha = 0.5; for (let i = 0; i < N; i += 16) { x.fillRect(i, 0, 6, N); x.fillRect(0, i, N, 6); } x.fillStyle = lt; x.globalAlpha = 0.3; for (let i = 8; i < N; i += 16) { x.fillRect(i, 0, 1, N); x.fillRect(0, i, N, 1); } x.globalAlpha = 1; break;
    case 'stripe': lines(6, c2, 0.6, 1, true); break;
    case 'dots': x.fillStyle = c2; for (let i = 0; i < 8; i++) { x.beginPath(); x.arc((i % 4) * 8 + 4 + (i >= 4 ? 4 : 0), (i < 4 ? 4 : 20), 1.6, 0, TAU); x.fill(); } dots(10, 1, c2, 0.5); break;
    case 'paisley': x.strokeStyle = c2; x.lineWidth = 1.2; for (let i = 0; i < 4; i++) { const cx = (i % 2) * 16 + 8, cy = (i >> 1) * 16 + 8; x.beginPath(); x.arc(cx, cy, 4, 0, TAU * 0.8); x.stroke(); x.fillStyle = c2; x.fillRect(cx - 1, cy - 1, 2, 2); } break;
    case 'suede': dots(220, 1, dk, 0.22); dots(120, 1, lt, 0.18); break;
    case 'hide': dots(160, 2, dk, 0.16); x.globalAlpha = 0.25; x.fillStyle = shade(c1, 0.6); for (let i = 0; i < 4; i++) { x.beginPath(); x.ellipse(r() * N, r() * N, 3 + r() * 5, 2 + r() * 3, r() * 3, 0, TAU); x.fill(); } x.globalAlpha = 1; break;
    case 'leather': dots(90, 1, dk, 0.25); x.strokeStyle = dk; x.globalAlpha = 0.15; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(r() * N, r() * N); x.lineTo(r() * N, r() * N); x.stroke(); } x.globalAlpha = 1; break;
    case 'tooled': dots(60, 1, dk, 0.25); x.strokeStyle = c2; x.globalAlpha = 0.45; x.lineWidth = 1; for (let i = 0; i < 2; i++) { x.beginPath(); x.arc(8 + i * 16, 16, 6, 0, TAU); x.stroke(); x.beginPath(); x.arc(8 + i * 16, 16, 2.5, 0, TAU); x.stroke(); } x.globalAlpha = 1; break;
    case 'plate': { const g = x.createLinearGradient(0, 0, 0, N); g.addColorStop(0, lt); g.addColorStop(0.5, c1); g.addColorStop(1, dk); x.fillStyle = g; x.fillRect(0, 0, N, N); lines(16, shade(c1, 0.5), 0.6, 1, false); dots(30, 1, lt, 0.3); break; }
    case 'rivet': lines(16, shade(c1, 0.5), 0.5, 1, false); x.fillStyle = c2; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(4 + i * 8, 4, 1.5, 0, TAU); x.fill(); } dots(20, 1, lt, 0.3); break;
    case 'scale': for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { x.strokeStyle = dk; x.lineWidth = 1; x.beginPath(); x.arc(i * 8 + (j % 2) * 4, j * 7, 4.5, 0, Math.PI); x.stroke(); } break;
    case 'canvas': lines(2, dk, 0.12, 1, true); dots(150, 1, dk, 0.15); break;
    case 'oilskin': { const g = x.createLinearGradient(0, 0, N, N); g.addColorStop(0, lt); g.addColorStop(0.5, c1); g.addColorStop(1, dk); x.fillStyle = g; x.fillRect(0, 0, N, N); dots(30, 1, lt, 0.25); break; }
    case 'wool': dots(260, 1, dk, 0.14); dots(160, 1, lt, 0.1); break;
    case 'felt': dots(200, 1, dk, 0.12); dots(80, 1, lt, 0.12); break;
    case 'metal': { const g = x.createLinearGradient(0, 0, N, N); g.addColorStop(0, lt); g.addColorStop(0.45, c1); g.addColorStop(0.55, lt); g.addColorStop(1, dk); x.fillStyle = g; x.fillRect(0, 0, N, N); break; }
    case 'stone': dots(80, 2, shade(c1, 0.6), 0.4); break;
    case 'wood': x.strokeStyle = dk; x.globalAlpha = 0.35; for (let i = 0; i < 10; i++) { x.beginPath(); const y = r() * N; x.moveTo(0, y); x.bezierCurveTo(10, y + 3, 20, y - 3, N, y + r() * 2); x.stroke(); } x.globalAlpha = 1; break;
    case 'fur': for (let i = 0; i < 160; i++) { x.strokeStyle = r() < 0.5 ? dk : lt; x.globalAlpha = 0.35; x.beginPath(); const px = r() * N, py = r() * N; x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 2, py + 3 + r() * 3); x.stroke(); } x.globalAlpha = 1; break;
    case 'hair': for (let i = 0; i < N; i++) { x.fillStyle = r() < 0.5 ? dk : lt; x.globalAlpha = 0.18 + r() * 0.25; x.fillRect(i, 0, 1, N); } x.globalAlpha = 1; break;
    case 'skin': dots(120, 1, dk, 0.05); dots(60, 1, lt, 0.05); break;
    case 'straw': lines(3, dk, 0.35, 1, false); lines(5, lt, 0.2, 1, true); break;
    default: dots(80, 1, dk, 0.12);
  }
  return (tiles[key] = cv);
}

// ---------------- faces and hair (0.73) ----------------
// The head and the hair are painted larger than the rest of the atlas, in a strip below it (human.js moves those UVs
// there): the head at twice the height, its front four and a half times the width, so eyes and lips have pixels.
// The layout in logical px (512 wide): face patch at (0, 512) 384 x 320, hair and beard patch at (384, 512) 128 x 320.
HP.W = 512; HP.H = 832;
// the trim cells, 32 px each, two across from (448, 0): the order is build_human.py TRIM
HP.TRIM = ['coat_fur', 'coat_metal', 'coat_leather', 'coat_lining', 'belt_metal', 'belt_leather', 'chest_fur', 'chest_metal',
  'legs_metal', 'legs_leather', 'hands_metal', 'hands_leather', 'feet_fur', 'feet_metal', 'feet_leather', 'chest_leather'];
const FACE_D0 = 192 * 0.86 * 1.08 / TAU, FACE_K = 128 / FACE_D0, FACE_K2 = 64 / (96 - FACE_D0);
const faceDX = (du) => Math.abs(du) <= FACE_D0 ? du * FACE_K : Math.sign(du) * (128 + (Math.abs(du) - FACE_D0) * FACE_K2);
// an atlas position (px in the 512 x 512 layout) to where the model now reads it
HP.remap = (x, y) => {
  if (y < 160 && x < 192.5) return [192 + faceDX(x - 96), 512 + 2 * y];
  if (y < 160 && x >= 447.5) return [384 + 2 * (x - 448), 512 + 2 * y];
  if (x >= 447.5 && y < 256) return [384 + 2 * (x - 448), 512 + (y - 160) / 96 * 320];
  return [x, y];
};

// what each of the seven faces wears as an expression: eye opening and tilt, brows (inner, peak, outer heights),
// brow weight, mouth corners (smile), a one-sided lift (smirk), lip fullness
const MOODS = [
  { open: 1.02, tilt: 0.001, brow: [0.000, 0.0055, 0.001], weight: 1.0, smile: 0.0042, smirk: 0.000, lip: 1.0, wide: 1.02 },   // open and friendly
  { open: 0.84, tilt: 0.000, brow: [-0.0045, 0.001, 0.0015], weight: 1.3, smile: 0.0012, smirk: 0.0022, lip: 0.85, wide: 1.06 },   // flinty
  { open: 1.04, tilt: 0.001, brow: [0.001, 0.005, -0.001], weight: 1.1, smile: 0.0058, smirk: 0.000, lip: 1.25, wide: 1.1 },   // warm
  { open: 0.86, tilt: 0.0042, brow: [0.001, 0.0045, 0.0035], weight: 0.85, smile: 0.0025, smirk: 0.000, lip: 1.0, wide: 0.94 },   // serene
  { open: 0.93, tilt: 0.0028, brow: [-0.0035, 0.0085, 0.001], weight: 1.0, smile: 0.0022, smirk: 0.0045, lip: 0.92, wide: 1.0 },   // sharp
  { open: 1.17, tilt: 0.0012, brow: [0.0035, 0.0085, 0.002], weight: 0.95, smile: 0.0062, smirk: 0.000, lip: 1.15, wide: 1.0 },   // bright
  { open: 0.9, tilt: 0.0025, brow: [-0.001, 0.005, 0.000], weight: 1.12, smile: 0.0025, smirk: 0.0038, lip: 1.1, wide: 1.02 },   // sly
];

// each of the men's faces in paint, to go with its bones: eye size and set, brow height and weight
const MEN = [
  { ew: 1.00, eh: 1.00, gap: 0.0000, brZ: 0.000, brW: 1.00 },
  { ew: 0.97, eh: 0.84, gap: 0.0005, brZ: -0.0045, brW: 1.30 },
  { ew: 1.06, eh: 1.10, gap: 0.0010, brZ: 0.001, brW: 1.08 },
  { ew: 1.07, eh: 0.88, gap: 0.0000, brZ: 0.0045, brW: 0.66 },
  { ew: 0.96, eh: 0.93, gap: -0.0034, brZ: -0.002, brW: 0.95 },
  { ew: 1.04, eh: 1.24, gap: 0.0026, brZ: 0.0035, brW: 0.70 },
  { ew: 0.90, eh: 0.80, gap: -0.0012, brZ: -0.0035, brW: 1.22 },
];

const rgba = (c, a) => 'rgba(' + c.map(v => Math.max(0, Math.min(255, Math.round(v)))).join(',') + ',' + (a == null ? 1 : a) + ')';
const lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const tint = (c, m, add) => c.map((v, i) => v * m[i] + (add ? add[i] : 0));

// hair colours are lifted off black so that strands and shine can be seen in them
function hairTones(hex) {
  const c = hexRGB(hex), lum = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  const lift = Math.max(0, 62 - lum) / 62;
  const base = lerp3(tint(c, [1.08, 1.06, 1.06]), [58, 46, 48], lift * 0.55);
  const hi = lum < 62 ? lerp3(tint(base, [1.5, 1.5, 1.5], [18, 16, 26]), [138, 124, 140], 0.18) : tint(base, [1.28, 1.3, 1.28], [30, 24, 14]);
  return { base, hi, lo: tint(base, [0.62, 0.56, 0.6]), shine: tint(hi, [1.18, 1.18, 1.2], [14, 14, 16]) };
}

// locks and strands over a rectangle, running top to bottom (the crown is at the top of the hair band)
function paintHair(X, x0, y0, w, h, T, r, kinky) {
  X.save(); X.beginPath(); X.rect(x0, y0, w, h); X.clip();
  const g = X.createLinearGradient(0, y0, 0, y0 + h);
  g.addColorStop(0, rgba(T.lo)); g.addColorStop(0.16, rgba(T.base)); g.addColorStop(0.34, rgba(lerp3(T.base, T.hi, 0.55))); g.addColorStop(0.52, rgba(T.base)); g.addColorStop(0.8, rgba(lerp3(T.base, T.lo, 0.6))); g.addColorStop(1, rgba(T.base));
  X.fillStyle = g; X.fillRect(x0, y0, w, h);
  X.lineCap = 'round';
  // long locks first, each a dark crease with a lit side, flowing in a shallow S
  const flow = (px, py, len, wob, col, wd) => { X.strokeStyle = col; X.lineWidth = wd; X.beginPath(); X.moveTo(px, py); X.bezierCurveTo(px + wob, py + len * 0.33, px - wob, py + len * 0.66, px + wob * 0.3, py + len); X.stroke(); };
  for (let i = 0; i < 15; i++) {
    const px = x0 + (i + r() * 0.6) * w / 15, py = y0 + (r() - 0.3) * h * 0.25, len = h * (0.55 + r() * 0.6), wob = (r() - 0.5) * w * (kinky ? 0.04 : 0.11);
    flow(px, py, len, wob, rgba(T.lo, kinky ? 0.35 : 0.55), 1.6 + r() * 1.6);
    flow(px + 3, py + h * 0.04, len * 0.8, wob, rgba(T.hi, 0.3), 2.2 + r() * 2);
  }
  // then fine strands; where they cross the two bands of shine they catch the light
  for (let i = 0; i < 420; i++) {
    const px = x0 + r() * w, band = r() < 0.55 ? 0.33 : r() < 0.5 ? 0.72 : r(), py = y0 + h * band + (r() - 0.5) * h * 0.12 + Math.sin((px - x0) / w * TAU * 3) * h * 0.025, lit = r() < 0.62;
    const col = rgba(lit ? (r() < 0.3 ? T.shine : T.hi) : T.lo, lit ? 0.2 + r() * 0.4 : 0.2 + r() * 0.3);
    if (kinky) { X.strokeStyle = col; X.lineWidth = 0.6 + r() * 0.8; X.beginPath(); X.arc(px, py, 1.2 + r() * 2.2, r() * TAU, r() * TAU + 3.6); X.stroke(); }
    else { const len = h * (0.07 + r() * 0.2); flow(px, py - len / 2, len, (r() - 0.5) * 3.5, col, 0.45 + r() * 0.6); }
  }
  X.restore();
}

// the face, painted in the model's own measure: x across (+ the body's left), z up, as build_human.py has them
function paintFace(X, o) {
  const { sex, child, undead, sk, hair, eye, mood, r, mark, beard, bald, shape } = o;
  const fem = sex === 'f' && !child, man = sex === 'm' && !child;
  // the head's half width and squareness, and its sample angles: the UVs run evenly between these
  const hw = child ? 0.114 : sex === 'f' ? 0.112 : 0.119, pw = child ? 2.25 : 2.5;
  const AS = [0, 0.05, 0.10, 0.20, 0.30, 0.40, 0.52, 0.68, 0.86, 1.08, 1.36, 1.70, 2.10, 2.60, Math.PI];
  const XS = AS.map(a => a <= Math.PI / 2 ? hw * Math.pow(Math.sin(a), 2 / pw) : hw);
  const angOf = (x) => { const ax = Math.min(Math.abs(x), hw * 0.999); let i = 1; while (XS[i] < ax) i++; return Math.sign(x) * (AS[i - 1] + (AS[i] - AS[i - 1]) * (ax - XS[i - 1]) / (XS[i] - XS[i - 1])); };
  const AX = (a) => 192 + faceDX(192 * a / TAU * 0.86);
  const AY = (t) => 2 * 160 * (0.03 + (1 - t) * 0.94);
  const PX = (x) => AX(angOf(x)), PY = (z) => AY((z - 1.95) / 0.35);
  const P = (x, z) => [PX(x), PY(z)];

  // a smooth closed shape through points given as [x, z]
  const blob = (pts, style, sharp) => {
    const q = pts.map(p => P(p[0], p[1])), n = q.length, mid = (i) => [(q[i][0] + q[(i + 1) % n][0]) / 2, (q[i][1] + q[(i + 1) % n][1]) / 2];
    X.beginPath();
    if (sharp) q.forEach((p, i) => i ? X.lineTo(p[0], p[1]) : X.moveTo(p[0], p[1]));
    else { X.moveTo(...mid(n - 1)); for (let i = 0; i < n; i++) X.quadraticCurveTo(q[i][0], q[i][1], ...mid(i)); }
    X.closePath(); if (style) { X.fillStyle = style; X.fill(); }
  };
  const stroke = (pts, col, w) => {
    const q = pts.map(p => P(p[0], p[1])); X.strokeStyle = col; X.lineWidth = w; X.lineCap = 'round'; X.lineJoin = 'round'; X.beginPath(); X.moveTo(...q[0]);
    for (let i = 1; i < q.length - 1; i++) X.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2);
    X.lineTo(...q[q.length - 1]); X.stroke();
  };
  // a soft spot of colour: radii rx across and rz up
  const soft = (x, z, rx, rz, col, a, hold) => {
    const cx = PX(x), cy = PY(z), w = Math.max(1, Math.abs(PX(x + rx) - PX(x - rx)) / 2), h = Math.max(1, Math.abs(PY(z - rz) - PY(z + rz)) / 2);
    X.save(); X.translate(cx, cy); X.scale(w, h);
    const g = X.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, rgba(col, a)); g.addColorStop(hold == null ? 0.35 : hold, rgba(col, a * 0.75)); g.addColorStop(1, rgba(col, 0));
    X.fillStyle = g; X.beginPath(); X.arc(0, 0, 1, 0, TAU); X.fill(); X.restore();
  };
  const both = (fn) => { fn(1); fn(-1); };

  // ---- the skin's own light: warm where the sun finds it, violet where it does not ----
  const lum = (0.3 * sk[0] + 0.59 * sk[1] + 0.11 * sk[2]) / 255, deepSkin = Math.max(0, 0.55 - lum) / 0.55;
  const hi = lerp3(tint(sk, [1.16, 1.15, 1.12], [16, 11, 8]), [214, 150, 112], deepSkin * 0.22);
  const sh = tint(sk, lerp3([0.74, 0.6, 0.64], [0.86, 0.76, 0.78], deepSkin)), deep = tint(sk, lerp3([0.46, 0.32, 0.34], [0.58, 0.45, 0.46], deepSkin)), warm = lerp3(sk, undead ? [110, 90, 120] : [196, 62, 52], 0.42);
  X.fillStyle = rgba(sk); X.fillRect(0, 0, 384, 320);
  for (let i = 0; i < 700; i++) { X.fillStyle = rgba(r() < 0.5 ? sh : hi, 0.06); X.fillRect(r() * 384, r() * 320, 2, 2); }
  const own = man ? MEN[shape % MEN.length] : MEN[0];
  const zE = 2.131, zBr = (fem ? 2.1585 : child ? 2.156 : 2.155) + own.brZ, zM = 2.0445, xE = (child ? 0.049 : 0.0505) + own.gap;
  // forehead, bridge, cheekbones, chin
  soft(0, 2.19, 0.07, 0.035, hi, 0.55);
  soft(0, 2.125, 0.0085, 0.036, hi, child ? 0.35 : 0.7);
  soft(0, 2.093, 0.012, 0.009, hi, 0.75);
  both(s => { soft(s * 0.07, 2.108, 0.032, 0.014, hi, child ? 0.35 : 0.7); soft(s * 0.052, 2.098, 0.03, 0.022, warm, fem ? 0.5 : child ? 0.5 : 0.3);
    soft(s * 0.05, zBr + 0.012, 0.028, 0.008, hi, 0.45); });
  soft(0, 1.98, 0.028, 0.016, hi, man ? 0.6 : 0.45);
  // temples, the hollow of the cheek, the line of the jaw
  both(s => {
    soft(s * 0.112, 2.165, 0.02, 0.05, sh, 0.55);
    if (!child) stroke([[s * 0.108, 2.09], [s * 0.085, 2.062], [s * 0.055, 2.036]], rgba(sh, man ? 0.13 : 0.07), man ? 20 : 11);
    soft(s * 0.085, 2.048, 0.034, 0.024, sh, man ? 0.55 : fem ? 0.22 : 0.08);
    soft(s * 0.106, 2.012, 0.04, 0.026, sh, child ? 0.3 : 0.6);
  });
  soft(0, 1.954, 0.085, 0.012, deep, 0.45);
  if (man) both(s => { soft(s * 0.028, 1.981, 0.02, 0.013, hi, 0.35); });
  if (man) stroke([[0, 1.988], [0, 1.972]], rgba(sh, shape === 1 || shape === 4 ? 0.8 : 0.35), 2.5);   // a cleft chin

  // ---- nose: soft sides, a shaped tip, shadow under it ----
  const nw = (child ? 0.8 : fem ? 0.84 : 1) * (1 + (o.face.noseW || 0) * 0.28), nz = -(o.face.noseL || 0) * 0.004;
  both(s => { soft(s * 0.015 * nw, 2.125, 0.008, 0.028, sh, child ? 0.2 : fem ? 0.3 : 0.45); soft(s * 0.022 * nw, 2.087 + nz, 0.011, 0.011, sh, 0.5);
    if (!child) stroke([[s * 0.018 * nw, 2.094 + nz], [s * 0.027 * nw, 2.086 + nz], [s * 0.021 * nw, 2.077 + nz]], rgba(deep, 0.45), 1.8);
    blob([[s * 0.007 * nw, 2.0775 + nz], [s * 0.013 * nw, 2.0805 + nz], [s * 0.019 * nw, 2.0775 + nz], [s * 0.013 * nw, 2.0755 + nz]], rgba(deep, child ? 0.6 : 0.85)); });
  soft(0, 2.0715 + nz, 0.02 * nw, 0.0065, deep, 0.55);
  soft(0, 2.064, 0.006, 0.008, sh, 0.4);   // the groove over the lip

  // ---- eyes ----
  const lidded = o.face.lid || 0;
  const ew = (fem ? 0.0232 : child ? 0.0212 : 0.0222) * own.ew;
  const eh = (fem ? 0.0112 : child ? 0.0112 : 0.0092) * mood.open * own.eh * (1 - lidded * 0.18);
  const tilt = mood.tilt + lidded * 0.0022 + (fem ? 0.0012 : 0);
  const iris = tint(eye, [1.3, 1.3, 1.3], [26, 16, 8]);
  const lash = undead ? [34, 34, 30] : [28, 16, 14];
  both(s => {
    const E = (u, v) => [s * (xE + u), zE + v];
    soft(s * (xE - 0.002), zE + 0.004, 0.032, 0.022, sh, fem ? 0.35 : 0.5);                       // the socket
    soft(s * 0.022, zE + 0.004, 0.011, 0.017, sh, 0.55);
    if (fem) soft(s * (xE + 0.006), zE + eh * 0.9 + 0.003, 0.028, 0.0095, lerp3(sh, [128, 66, 104], 0.55), 0.75, 0.55);   // shadow on the lid
    soft(s * xE, zE + eh + 0.001, 0.016, 0.0045, hi, fem ? 0.45 : 0.4);
    // the opening
    const top = [E(-ew, -0.0022), E(-ew * 0.55, eh * 0.78), E(0, eh * 1.08), E(ew * 0.55, eh * 0.86 + tilt * 0.5), E(ew, tilt + 0.0012)];
    const bot = [E(ew * 0.55, -eh * 0.62 + tilt * 0.4), E(0, -eh * 0.8), E(-ew * 0.55, -eh * 0.62)];
    X.save(); blob(top.concat(bot), rgba(undead ? [170, 176, 150] : lerp3([240, 232, 222], hi, 0.06 + deepSkin * 0.06)), false); X.clip();
    soft(s * xE, zE + eh * 1.05, ew * 1.5, eh * 0.95, [92, 62, 74], 0.62, 0.45);                  // the lid's shade on the white
    soft(s * (xE - ew), zE - 0.001, ew * 0.45, eh, [170, 92, 84], 0.4);
    // iris, pupil and the light in it (both eyes catch the same sun)
    const ix = s * (xE - 0.0006), iz = zE + 0.0004, ir = fem ? 0.0103 : child ? 0.0104 : 0.0096;
    const disc = (cx, cz, rx, rz, col) => { X.fillStyle = col; X.beginPath(); X.ellipse(PX(cx), PY(cz), Math.abs(PX(cx + rx) - PX(cx - rx)) / 2, Math.abs(PY(cz - rz) - PY(cz + rz)) / 2, 0, 0, TAU); X.fill(); };
    disc(ix, iz, ir, ir, rgba(undead ? [70, 150, 100] : tint(eye, [0.45, 0.45, 0.45])));
    disc(ix, iz, ir * 0.82, ir * 0.82, rgba(undead ? [170, 255, 200] : iris));
    soft(ix, iz - ir * 0.45, ir * 0.72, ir * 0.5, undead ? [230, 255, 230] : tint(iris, [1.35, 1.35, 1.25], [46, 36, 18]), 0.9, 0.4);
    if (!undead) disc(ix, iz, ir * 0.43, ir * 0.43, rgba([14, 8, 8]));
    soft(ix, iz + ir * 0.95, ir * 1.1, ir * 0.62, [20, 10, 10], 0.6);
    disc(ix - 0.0036, iz + 0.0032, 0.0029, 0.0029, 'rgba(255,255,255,0.97)');
    disc(ix + 0.0036, iz - 0.0036, 0.0015, 0.0015, 'rgba(255,248,232,0.7)');
    X.restore();
    // upper lid: a tapered dark line, heavier and winged on a woman
    const t0 = child ? 0.0017 : man ? 0.0030 : 0.0034, wing = fem ? [E(ew + 0.0075, tilt + 0.0062)] : [];
    blob(top.concat(wing, [E(ew * 0.96, tilt + t0 * 1.25), E(ew * 0.5, eh * 0.86 + tilt * 0.5 + t0 * 1.2), E(0, eh * 1.08 + t0), E(-ew * 0.55, eh * 0.78 + t0 * 0.7), E(-ew * 1.02, -0.0015)]), rgba(lash, child ? 0.78 : 0.97), true);
    if (fem) for (let i = 0; i < 4; i++) { const u = ew * (0.25 + i * 0.24), v = eh * (1.02 - i * 0.13) + tilt * (0.25 + i * 0.25) + 0.002; stroke([E(u, v), E(u + 0.002 + i * 0.0008, v + 0.0042)], rgba(lash, 0.9), 1.5); }
    // lid crease and lower lid
    stroke([E(-ew * 0.8, eh * 0.9), E(0, eh * 1.08 + 0.0062 + lidded * -0.0015), E(ew * 0.9, eh * 0.75 + tilt + 0.003)], rgba(deep, child ? 0.3 : 0.55 - lidded * 0.2), 1.7);
    stroke([E(-ew * 0.6, -eh * 0.68), E(0, -eh * 0.86), E(ew * 0.55, -eh * 0.66 + tilt * 0.4), E(ew, tilt)], rgba(fem ? lash : deep, fem ? 0.55 : 0.6), fem ? 1.6 : 1.5);
    stroke([E(-ew * 0.5, -eh * 0.95 - 0.0028), E(ew * 0.55, -eh * 0.8 - 0.0022)], rgba(hi, 0.55), 2.4);
    soft(s * (xE - 0.003), zE - eh - 0.008, 0.019, 0.006, sh, man ? 0.4 : 0.2);
  });

  // ---- brows: shaped, in the hair's colour, thicker at the nose ----
  const browC = tint(lerp3(hair.base, [30, 20, 18], (0.3 * hair.base[0] + 0.59 * hair.base[1] + 0.11 * hair.base[2]) > 120 ? 0.42 : 0.5), [1, 1, 1]);
  const bt = (fem ? 0.0050 : child ? 0.0040 : 0.0082) * mood.weight * own.brW;
  both(s => {
    let [b0, b1, b2] = mood.brow; if (mood.smirk && s > 0) b1 += mood.smirk * 0.7;
    if (child) { b0 = Math.max(0, b0); b1 *= 0.7; }
    const spine = [[s * 0.0175, zBr + b0 - 0.001], [s * 0.034, zBr + (b0 + b1) / 2 + 0.0012], [s * 0.057, zBr + b1 + 0.0006], [s * 0.071, zBr + (b1 + b2) / 2], [s * 0.083, zBr + b2 - 0.003]];
    const wd = [0.95, 1.05, 0.9, 0.6, 0.12];
    blob(spine.map((p, i) => [p[0], p[1] + bt * wd[i] * 0.55]).concat(spine.map((p, i) => [p[0], p[1] - bt * wd[i] * 0.45]).reverse()), rgba(browC, 0.95), false);
    for (let i = 0; i < 22; i++) { const k = r() * 3.6, j = Math.floor(k), f = k - j, x = spine[j][0] + (spine[j + 1][0] - spine[j][0]) * f, z = spine[j][1] + (spine[j + 1][1] - spine[j][1]) * f + (r() - 0.5) * bt * 0.7;
      stroke([[x, z - 0.0022], [x + s * 0.0045, z + 0.0012]], rgba(r() < 0.35 ? hair.hi : browC, 0.65), 1.2); }
  });
  if (man && (shape === 1 || mark === 'Weathered')) both(s => stroke([[s * 0.008, zBr - 0.002], [s * 0.0095, zBr + 0.009]], rgba(deep, 0.4), 1.6));

  // ---- mouth ----
  const full = mood.lip * (1 + (o.face.lips || 0) * 0.34), mw = (fem ? 0.0335 : child ? 0.029 : 0.0365) * mood.wide * (1 + (o.face.lips || 0) * 0.07);
  const up = (fem ? 0.0100 : child ? 0.0068 : 0.0066) * full, dn = (fem ? 0.0135 : child ? 0.0100 : 0.0100) * full;
  const smile = child ? Math.min(0.004, mood.smile) : mood.smile * (man ? 0.75 : 1), smirk = child ? 0 : mood.smirk;
  const cz = (s) => zM + smile + (s > 0 ? smirk : 0);
  const rose = undead ? [86, 72, 92] : mark === 'Rouge' ? [166, 32, 48] : fem ? lerp3([172, 48, 66], [150, 46, 62], deepSkin) : lerp3([146, 76, 66], [116, 56, 58], deepSkin);
  const lipC = lerp3(sk, rose, mark === 'Rouge' ? 0.92 : fem ? 0.68 : child ? 0.34 : 0.33);
  const upper = [[-mw, cz(-1)], [-mw * 0.55, zM + up * 0.72 + smile * 0.3], [-mw * 0.18, zM + up], [0, zM + up * 0.72], [mw * 0.18, zM + up], [mw * 0.55, zM + up * 0.72 + smile * 0.3], [mw, cz(1)],
    [mw * 0.5, zM + 0.0006 + smile * 0.28], [0, zM - 0.0006], [-mw * 0.5, zM + 0.0006 + smile * 0.28]];
  blob(upper, rgba(tint(lipC, [0.82, 0.76, 0.8]), child ? 0.8 : 1), false);
  const lower = [[-mw * 0.94, cz(-1) - 0.0004], [-mw * 0.5, zM + 0.0006 + smile * 0.28], [0, zM - 0.0006], [mw * 0.5, zM + 0.0006 + smile * 0.28], [mw * 0.94, cz(1) - 0.0004], [mw * 0.55, zM - dn * 0.78], [0, zM - dn * 1.08], [-mw * 0.55, zM - dn * 0.78]];
  blob(lower, rgba(lipC, child ? 0.8 : 1), false);
  soft(0.004, zM - dn * 0.45, mw * 0.46, dn * 0.34, tint(lipC, [1.22, 1.2, 1.18], [30, 22, 20]), fem ? 0.95 : 0.45);
  if (fem) soft(0.006, zM - dn * 0.4, 0.0055, 0.0022, [255, 232, 224], 0.75);
  stroke([[-mw, cz(-1)], [-mw * 0.5, zM + smile * 0.28], [-mw * 0.15, zM - 0.0004], [0, zM + 0.0002], [mw * 0.15, zM - 0.0004], [mw * 0.5, zM + smile * 0.28 + smirk * 0.2], [mw, cz(1)]], rgba(tint(lipC, [0.34, 0.24, 0.28]), 0.95), child ? 1.6 : 2.2);
  both(s => { soft(s * mw * 1.04, cz(s) + 0.0004, 0.0062, 0.0045, deep, 0.6); soft(s * mw * 1.3, cz(s) + 0.004, 0.012, 0.01, hi, smile > 0.003 ? 0.35 : 0.15); });
  stroke([[-mw * 0.2, zM + up + 0.0022], [0, zM + up * 0.72 + 0.002], [mw * 0.2, zM + up + 0.0022]], rgba(hi, 0.6), 1.8);
  soft(0, zM - dn - 0.008, mw * 0.8, 0.0075, sh, 0.62);
  if (man) both(s => stroke([[s * 0.031, 2.083], [s * 0.043, 2.066], [s * (mw + 0.0085), cz(s) + 0.006]], rgba(sh, mark === 'Weathered' || shape === 1 ? 0.3 : 0.13), 2.6));

  // ---- stubble and the shadow of a shaved jaw ----
  if (man) {
    const heavy = beard === 'stubble' ? 1 : beard === 'none' ? 0.2 : 0.55, hc = lerp3(hair.lo, [50, 44, 52], 0.45);
    const lineZ = (ax) => ax < 0.03 ? 2.07 : ax < 0.05 ? 2.052 : ax < 0.09 ? 2.058 : 2.058 + (ax - 0.09) * 3;
    X.save(); blob([[-0.114, 2.12], [-0.075, 2.062], [-0.036, 2.056], [0, 2.07], [0.036, 2.056], [0.075, 2.062], [0.114, 2.12], [0.11, 1.99], [0.06, 1.945], [-0.06, 1.945], [-0.11, 1.99]], rgba(hc, 0.24 * heavy), false); X.restore();
    for (let i = 0; i < 2600 * heavy; i++) {
      const x = (r() - 0.5) * 0.23, ax = Math.abs(x), z = 1.972 + r() * (Math.min(lineZ(ax), 2.12) - 1.972);
      if (ax < mw * 1.05 && z > zM - dn * 1.15 && z < zM + up * 1.1) continue;
      X.fillStyle = rgba(hc, 0.1 + r() * 0.2); X.fillRect(PX(x), PY(z), 1.1, 1.3);
    }
  }
  // ---- markings ----
  const scar = lerp3(hi, [216, 150, 140], 0.5);
  if (mark === 'Freckles') for (let i = 0; i < 70; i++) { const x = (r() - 0.5) * 0.17, z = 2.085 + r() * 0.035 - Math.abs(x) * 0.05; if (Math.abs(x) > 0.02 || z < 2.11) { X.fillStyle = rgba(deep, 0.35 + r() * 0.35); X.beginPath(); X.arc(PX(x), PY(z), 1 + r() * 1.3, 0, TAU); X.fill(); } }
  if (mark === 'Cheek Scar') { stroke([[-0.086, 2.104], [-0.066, 2.078], [-0.054, 2.047]], rgba(deep, 0.65), 4.5); stroke([[-0.086, 2.104], [-0.066, 2.078], [-0.054, 2.047]], rgba(scar), 2.2); }
  if (mark === 'Brow Scar') { stroke([[0.052, zBr + 0.022], [0.062, zBr + 0.002], [0.066, zBr - 0.012]], rgba(scar), 3); stroke([[0.07, zE - 0.016], [0.076, zE - 0.03]], rgba(scar, 0.8), 2.4); }
  if (mark === 'Weathered') { both(s => { for (let i = 0; i < 3; i++) stroke([[s * 0.077, zE - 0.002 - i * 0.006], [s * 0.094, zE + 0.002 - i * 0.009]], rgba(deep, 0.42), 1.5); soft(s * 0.052, 2.108, 0.014, 0.004, deep, 0.35); });
    stroke([[-0.045, 2.185], [0, 2.188], [0.045, 2.185]], rgba(deep, 0.3), 1.6); stroke([[-0.035, 2.198], [0.01, 2.2], [0.04, 2.197]], rgba(deep, 0.25), 1.4); soft(0, 2.092, 0.03, 0.018, warm, 0.4); }
  if (mark === 'Broken Nose') { stroke([[-0.008, 2.128], [0.006, 2.114], [-0.002, 2.1]], rgba(deep, 0.5), 3); soft(0.006, 2.113, 0.01, 0.008, hi, 0.7); soft(0, 2.118, 0.016, 0.014, warm, 0.45); }
  if (mark === 'Beauty Mark') { X.fillStyle = 'rgba(46,22,16,0.95)'; X.beginPath(); X.arc(PX(0.048), PY(2.058), 4.2, 0, TAU); X.fill(); }

  // ---- the hairline and the scalp under the hair ----
  const hlz = (a) => { const ca = Math.cos(a); return ca > 0 ? 2.11 + (2.207 - 2.11) * Math.pow(ca, 1.5) : 2.11 + (2.03 - 2.11) * Math.pow(-ca, 1.2); };
  const line = (lift) => { X.beginPath(); X.moveTo(-40, -10); X.lineTo(424, -10);
    X.lineTo(424, PY(hlz(Math.PI) + lift));
    for (let i = 0; i <= 64; i++) { const a = Math.PI - TAU * i / 64; X.lineTo(AX(a), PY(hlz(a) + lift + 0.0022 * Math.sin(a * 5 + 1.3) + 0.0015 * Math.sin(a * 9))); }
    X.lineTo(-40, PY(hlz(Math.PI) + lift)); X.closePath(); };
  for (const [lift, al] of [[-0.005, 0.12], [-0.0028, 0.24], [-0.001, 0.4]]) { X.fillStyle = rgba(bald ? sh : hair.base, bald ? al * 0.25 : al); line(lift); X.fill(); }
  X.save(); line(0.0015); X.clip(); paintHair(X, 0, 0, 384, PY(2.0), { base: lerp3(hair.base, hair.lo, 0.7), hi: hair.base, lo: tint(hair.lo, [0.85, 0.85, 0.85]), shine: hair.hi }, r, false); X.restore();
  if (bald) { X.fillStyle = rgba(sk, 0.82); line(0); X.fill(); soft(0, 2.26, 0.07, 0.025, hi, 0.6); }
  else for (let i = 0; i < 260; i++) {   // fine hairs growing out of the edge
    const a = (r() - 0.5) * 3.6, z = hlz(a) + 0.003 - r() * 0.004, x = AX(a), y = PY(z);
    X.strokeStyle = rgba(r() < 0.35 ? hair.hi : hair.base, 0.3 + r() * 0.4); X.lineWidth = 0.9;
    X.beginPath(); X.moveTo(x, y - 3); X.quadraticCurveTo(x + a * 1.5, y + 1, x + a * 3 + (r() - 0.5) * 4, y + 3 + r() * 4); X.stroke();
  }

  // ---- the ears, painted after the hair so it is trimmed round them ----
  both(s => {
    const x = AX(s * 1.68), y = PY(2.118), w = Math.abs(AX(s * 1.97) - AX(s * 1.42)) / 2, h = (PY(2.078) - PY(2.162)) / 2;
    const oval = (cx, cy, rx, ry, col) => { X.fillStyle = col; X.beginPath(); X.ellipse(cx, cy, rx, ry, 0, 0, TAU); X.fill(); };
    oval(x, y, w, h, rgba(sk)); oval(x, y, w * 0.8, h * 0.82, rgba(warm, 0.35)); oval(x - s * w * 0.12, y + h * 0.05, w * 0.38, h * 0.46, rgba(deep, 0.34));
  });
}

// ---------------- the painter ----------------
// spec: { sex: 'm'|'f', look: [...], gv: { slot: [look, c1, c2, pattern, q, buttons, family] }, size, undead, skinCol, shirt, pants }
HP.paint = function (cv, spec, H) {
  const S = cv.width / 512, X = cv.getContext('2d');
  // 0.62 the atlas starts opaque: its alpha is now a glow mask (human.js lights whatever is punched out at the end)
  X.globalCompositeOperation = 'source-over'; X.globalAlpha = 1; X.fillStyle = '#6a6a6a'; X.fillRect(0, 0, cv.width, cv.height);
  const GLOW = [], SHINE = [];   // [x, y, radius (, strength 0..1)]
  const REG = H.reg, WRAP = H.wrap;
  const L = window.WWD.LOOK, lk = spec.look || [0, 0, 3, 0, 0, 1, 0, 0, 0, 0], sex = spec.sex;
  const r = rnd(spec.seed || 7);
  const R = (k) => { const g = REG[k]; return { x: g[0] * S, y: g[1] * S, w: g[2] * S, h: g[3] * S }; };
  const AX = (g, a) => g.x + g.w * (0.5 + a / TAU * WRAP);        // angle (0 = front) to x in a band
  const TY = (g, t) => g.y + g.h * (0.03 + (1 - t) * 0.94);         // 0 bottom .. 1 top to y
  const BW = (g) => g.w * WRAP / TAU;                                  // pixels per radian
  // fill a band between two angles and heights, wrapping round the back
  const fillA = (g, a0, a1, t0, t1, style) => {
    X.fillStyle = style; const y0 = TY(g, t1), y1 = TY(g, t0);
    for (const k of [-1, 0, 1]) { const xa = AX(g, a0 + k * TAU), xb = AX(g, a1 + k * TAU); if (xb < g.x || xa > g.x + g.w) continue; X.fillRect(Math.max(g.x, xa), y0, Math.min(g.x + g.w, xb) - Math.max(g.x, xa), y1 - y0); }
  };
  const fillR = (g, style) => { X.fillStyle = style; X.fillRect(g.x, g.y, g.w, g.h); };
  const pat = (kind, c1, c2) => X.createPattern(tile(kind, c1, c2 || c1), 'repeat');
  const clip = (g, fn) => { X.save(); X.beginPath(); X.rect(g.x, g.y, g.w, g.h); X.clip(); fn(); X.restore(); };
  // a vertical gradient over a band: darker at the joints, lighter in the middle (painted light, as WoW's textures carry)
  const modelLight = (g, top = 1.0, mid = 1.0, bot = 0.82, sides = 0.78) => {
    clip(g, () => {
      X.globalCompositeOperation = 'multiply';
      const gv = X.createLinearGradient(0, g.y, 0, g.y + g.h);
      gv.addColorStop(0, rgb([255 * top, 255 * top, 255 * top])); gv.addColorStop(0.5, rgb([255 * mid, 255 * mid, 255 * mid])); gv.addColorStop(1, rgb([255 * bot, 255 * bot, 255 * bot]));
      X.fillStyle = gv; X.fillRect(g.x, g.y, g.w, g.h);
      const gh = X.createLinearGradient(g.x, 0, g.x + g.w, 0), c = (v) => rgb([255 * v, 255 * v, 255 * v]);
      gh.addColorStop(0, c(sides)); gh.addColorStop(0.27, c(0.93)); gh.addColorStop(0.5, c(1)); gh.addColorStop(0.73, c(0.93)); gh.addColorStop(1, c(sides));
      X.fillStyle = gh; X.fillRect(g.x, g.y, g.w, g.h);
      X.globalCompositeOperation = 'source-over';
    });
  };
  const line = (x0, y0, x1, y1, col, w) => { X.strokeStyle = col; X.lineWidth = Math.max(0.6, w * S); X.beginPath(); X.moveTo(x0, y0); X.lineTo(x1, y1); X.stroke(); };
  const dot = (x, y, rr, col) => { X.fillStyle = col; X.beginPath(); X.arc(x, y, Math.max(0.5, rr * S), 0, TAU); X.fill(); };
  const GV = spec.gv || {};
  const tierMetal = (q) => ['#7a7a80', '#b8923e', '#c4c4cc', '#d8b040', '#ffcf5a'][q || 0];

  // ---- gear tiers on the clothes (docs/GEAR_TIERS.md): body-painted pieces get no shader shine, so it is all painted ----
  const tierOf = (v) => spec.child ? 1 : GEARFX.tierOf(v), famOf = (v) => GEARFX.familyOf(v), SHINE_R = [], GLOWF = [];
  const isPlate = (v) => v && (/^(plate|boiler|scale|greaves|sabatons|igauntlet|vambrace)$/.test(v[0]) || v[3] === 'plate');
  // the stuff itself improves: faded and greyed at Common, deeper and richer from Rare
  const better = (v) => { if (!v || isPlate(v)) return v; const t = tierOf(v), w = v.slice(); w[1] = GEARFX.mix(v[1], t === 1 ? '#8f887a' : '#160c06', [0.3, 0, 0.1, 0.2, 0.2][t - 1]); return w; };
  const fit = (v) => GEARFX.METAL[Math.min(4, tierOf(v)) - 1].fit;
  // a shining fitting: a dark seat, the metal, a spark of light (all brighter the better the piece)
  const concho = (v, x, y, rr) => {
    const t = Math.min(4, tierOf(v));
    dot(x, y, rr * 1.28, 'rgba(20,10,4,0.75)'); dot(x, y, rr, fit(v));
    if (t > 1) { dot(x - rr * 0.3 * S, y - rr * 0.3 * S, rr * 0.45, t > 3 ? '#fff4c0' : 'rgba(255,255,255,0.75)'); SHINE.push([x, y, rr, (t - 1) / 3]); }
    if (t > 2) dot(x, y, rr * 0.22, 'rgba(60,30,8,0.85)');
  };
  // a band of the family's ornament across angles a0..a1 and heights t0..t1, wrapping round the back
  const motifA = (g, v, kind, a0, a1, t0, t1, col) => clip(g, () => {
    X.fillStyle = X.strokeStyle = col;
    for (const k of [-1, 0, 1]) { const xa = AX(g, a0 + k * TAU), xb = AX(g, a1 + k * TAU); if (xb < g.x || xa > g.x + g.w) continue; GEARFX.motif(X, famOf(v), kind, xa, TY(g, t1), xb - xa, TY(g, t0) - TY(g, t1)); }
  });
  // a ward: the family's medallion in a ringed panel. Faint at Uncommon, inked at Rare, full and lit at Epic, glowing at Legendary
  const ward = (g, v, a, t, ra, rt, back) => {
    const tr = tierOf(v); if (tr < 2) return;
    const rx = ra * BW(g), ry = rt * g.h * 0.94, cy = TY(g, t), ink = GEARFX.inkOf(v);
    const draw = (col, k, lw) => { for (const w of [-1, 0, 1]) { const cx = AX(g, a + w * TAU); if (cx + rx < g.x || cx - rx > g.x + g.w) continue; X.save(); X.beginPath(); X.rect(g.x, g.y, g.w, g.h); X.clip();
      X.strokeStyle = X.fillStyle = col; GEARFX.medal(X, famOf(v), cx, cy, rx * 2 * k, ry * 2 * k, lw * S);
      if (tr >= 3) { X.lineWidth = lw * 0.8 * S; X.beginPath(); X.ellipse(cx, cy, rx * 1.08, ry * 1.08, 0, 0, TAU); X.stroke(); }
      X.restore(); } };
    if (tr === 2) { X.globalAlpha = 0.45; draw('#1a100a', 0.8, 1.1); X.globalAlpha = 1; return; }
    for (const w of [-1, 0, 1]) { const cx = AX(g, a + w * TAU); if (cx + rx < g.x || cx - rx > g.x + g.w) continue; clip(g, () => { X.fillStyle = 'rgba(14,8,4,0.55)'; X.beginPath(); X.ellipse(cx, cy, rx * 1.12, ry * 1.12, 0, 0, TAU); X.fill(); }); }
    draw(tr === 3 ? GEARFX.mix(ink, '#d8c8a0', 0.45) : ink, 0.95, tr === 3 ? 1.3 : 1.8);
    if (tr >= 5) GLOWF.push(() => draw('#000', 0.95, 1.6));
  };
  // painted fur: tufts hanging from a line, pale tips on the finer ones
  const furA = (g, v, a0, a1, t0, t1, col) => {
    const tr = Math.min(4, tierOf(v)), base = col || GEARFX.mix('#8a6a48', v[1], 0.3);
    fillA(g, a0, a1, t0, t1, GEARFX.mix(base, '#1a100a', 0.25));
    const y0 = TY(g, t1), h = TY(g, t0) - y0, n = Math.round((a1 - a0) * BW(g) / S / 1.3);
    for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * r(), x = AX(g, a), y = y0 + h * r() * 0.8; if (x < g.x || x > g.x + g.w) continue;
      line(x, y, x + (r() - 0.5) * 2 * S, y + (3 + r() * 4) * S, r() < 0.4 ? GEARFX.mix(base, '#1a100a', 0.4) : GEARFX.mix(base, '#fff0d8', 0.12 * tr), 0.9); }
  };
  // period plate: hammered iron or steel as a set of lames. Light falls from the upper left, each lame has a lit lip and
  // casts a shadow on the one below, rivets hold them, the better ones are edged in brass or gold and etched
  const plateP = (g, v, a0, a1, t0, t1, o) => {
    o = o || {};
    const tr = tierOf(v), ti = Math.min(4, tr) - 1, M = GEARFX.METAL[ti];
    let base = M.main; if (ti < 2) base = GEARFX.mix(base, v[1], 0.2); else base = GEARFX.mix(base, ti === 3 ? '#566078' : '#585850', ti === 3 ? 0.46 : 0.3);   // mirror silver is kept below white: its shine does the rest
    const n = o.lames || 1, step = (a1 - a0) / Math.ceil((a1 - a0) / 0.14);
    for (let a = a0; a < a1 - 1e-4; a += step) {   // the round of the body: a bright run, a second glint, darker sides
      const m = a + step / 2, k = 0.56 + 0.3 * Math.max(0, Math.cos(m * 0.9)) + (ti + 1) * 0.11 * Math.pow(Math.max(0, Math.cos(m + 0.45)), 14) + 0.07 * (ti + 1) * Math.pow(Math.max(0, Math.cos(m - 1.25)), 20);
      const c = hexRGB(base).map(q => k <= 1 ? q * k : q + (255 - q) * Math.min(1, (k - 1) * 1.4));
      fillA(g, a, a + step + 0.012, t0, t1, rgb(c));
    }
    for (let i = 0; i < n; i++) {
      const lo = t0 + (t1 - t0) * i / n, hi = t0 + (t1 - t0) * (i + 1) / n, h = hi - lo;
      fillA(g, a0, a1, hi - h * 0.34, hi, 'rgba(255,255,255,' + (0.05 + ti * 0.025) + ')');
      fillA(g, a0, a1, lo, lo + Math.min(0.03, h * 0.22), 'rgba(0,0,0,0.55)');
      fillA(g, a0, a1, lo + Math.min(0.03, h * 0.22), lo + Math.min(0.055, h * 0.36), ti >= 2 ? M.fit : 'rgba(255,255,255,' + (0.16 + ti * 0.1) + ')');
      if (o.rivets !== false) for (let a = a0 + 0.2; a < a1; a += o.gap || 0.75) { const x = AX(g, a); if (x > g.x && x < g.x + g.w) concho(v, x, TY(g, lo + Math.min(h * 0.55, 0.085)), 1.15); }
    }
    if (ti === 0) { for (let i = 0; i < 26; i++) { const x = AX(g, a0 + (a1 - a0) * r()), y = TY(g, t0 + (t1 - t0) * r()); if (x > g.x && x < g.x + g.w) dot(x, y, 0.5 + r() * 1.3, r() < 0.6 ? 'rgba(112,58,28,0.7)' : 'rgba(20,14,10,0.55)'); } }
    for (let i = 0; i < 4; i++) { const a = a0 + (a1 - a0) * r(), t = t0 + (t1 - t0) * r(); line(AX(g, a), TY(g, t), AX(g, a + 0.12), TY(g, t - 0.02), ti > 1 ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.3)', 0.7); }
    if (o.ridge) { const x = AX(g, 0); line(x - 1 * S, TY(g, t1), x - 1 * S, TY(g, t0), 'rgba(255,255,255,' + (0.2 + ti * 0.14) + ')', 1.6); line(x + 1.2 * S, TY(g, t1), x + 1.2 * S, TY(g, t0), 'rgba(0,0,0,0.4)', 1.4); }
    if (ti >= 1) SHINE_R.push([g, a0, a1, t0, t1, [0, 0.1, 0.22, 0.34][ti]]);
  };

  // ---- skin ----
  const toneHex = spec.skinCol || L.skins[lk[2]] || '#c58b62';
  const tone = hexRGB(toneHex), dim = Math.max(0, 92 - (0.3 * tone[0] + 0.59 * tone[1] + 0.11 * tone[2]));   // the darkest tones are lifted a little, so they read in shadow
  const skinHex = '#' + [tone[0] + dim * 0.44, tone[1] + dim * 0.30, tone[2] + dim * 0.23].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  for (const k of ['head', 'torso', 'uarm', 'larm', 'hand', 'uleg', 'lleg', 'foot']) {
    const g = R(k); fillR(g, skinHex); X.fillStyle = pat('skin', skinHex); X.fillRect(g.x, g.y, g.w, g.h);
  }
  const head = R('head'), torso = R('torso');
  modelLight(torso, 0.86, 1.0, 0.86, 0.74);
  for (const k of ['uarm', 'larm', 'uleg', 'lleg']) modelLight(R(k), 0.9, 1.0, 0.86, 0.8);

  // ---- the face and hair, painted large in the strip under the atlas ----
  const child = !!spec.child;
  const hairHex = (L.hairColors[lk[5]] || L.hairColors[1])[1], eyeHex = (L.eyes[lk[7]] || L.eyes[0])[1];
  const hair = hairTones(hairHex);
  const beardKey = (L.beards[sex] || ['none'])[lk[6]] || 'none';
  const hairKey = (L.hair[sex] || [])[lk[4]] || 'crop';
  const shape = lk[3] | 0;
  const patch = (x0, fn) => { X.save(); X.setTransform(S, 0, 0, S, x0 * S, 512 * S); fn(); X.restore(); };
  patch(0, () => { X.beginPath(); X.rect(0, 0, 384, 320); X.clip();
    paintFace(X, { sex, child, undead: !!spec.undead, sk: hexRGB(skinHex), hair, eye: hexRGB(eyeHex), r, shape, face: L.faces[shape] || {}, mood: MOODS[shape % MOODS.length],
      mark: L.marks[sex][lk[8]] || 'None', beard: beardKey, bald: hairKey === 'bald' }); });
  patch(384, () => paintHair(X, 0, 0, 128, 320, hair, r, hairKey === 'afro' || hairKey === 'locs'));
  // the atlas's own head and hair squares hold a small copy
  const small = (sx, sw, g) => X.drawImage(cv, sx * S, 512 * S, sw * S, 320 * S, g.x, g.y, g.w, g.h);
  small(0, 384, head); small(384, 128, R('hair')); small(384, 128, R('beard'));

  // ---- clothing, bottom up ----
  const uleg = R('uleg'), lleg = R('lleg'), foot = R('foot'), uarm = R('uarm'), larm = R('larm'), hand = R('hand');
  const fabric = (g, a0, a1, t0, t1, v, extra) => { fillA(g, a0, a1, t0, t1, v[1]); fillA(g, a0, a1, t0, t1, pat(v[3] || 'weave', v[1], v[2])); };
  const metalFor = (v) => tierMetal(v[4]);
  // 0.62 buttons an item names for itself: gold, brass, bone, or galvanic glass that glows blue
  const BTN = { gold: '#eab84a', brass: '#c8a050', bone: '#ece6d4', glow: '#9af6ff' };
  const btnFor = (v) => BTN[v[5]] || metalFor(v);
  const button = (v, x, y, rr) => { dot(x, y, v[5] === 'glow' ? rr * 1.35 : rr, btnFor(v)); if (v[5] === 'glow') GLOW.push([x, y, rr * 2.2]); else if (v[4]) SHINE.push([x, y, rr, v[4] / 4]); };
  // trousers (always: a rider is never bare-legged), then whatever the legs slot says
  const pants = better(GV.legs) || ['trousers', spec.pants || '#3c3428', '#20180f', 'weave', 0];
  const lookL = pants[0];
  fabric(torso, -Math.PI, Math.PI, 0, 0.42, pants); fabric(uleg, -Math.PI, Math.PI, 0, 1, pants); fabric(lleg, -Math.PI, Math.PI, 0, 1, pants);
  for (const g of [uleg, lleg]) { line(AX(g, Math.PI / 2), g.y, AX(g, Math.PI / 2), g.y + g.h, shade(pants[1], 0.6), 1); }
  if (lookL === 'stripes') for (const g of [uleg, lleg]) clip(g, () => { X.fillStyle = pat('stripe', pants[1], pants[2]); X.fillRect(g.x, g.y, g.w, g.h); });
  if (lookL === 'cavalry') for (const g of [uleg, lleg]) fillA(g, Math.PI / 2 - 0.12, Math.PI / 2 + 0.12, 0, 1, pants[2] === '#20180f' ? '#c8a050' : pants[2]);
  if (lookL === 'chaps' || lookL === 'leggings') {
    const lc = lookL === 'chaps' ? pants : pants; for (const g of [uleg, lleg]) { fillA(g, -1.2, 2.2, 0.05, 1, lc[1]); fillA(g, -1.2, 2.2, 0.05, 1, pat('hide', lc[1], lc[2])); }
    for (const g of [uleg, lleg]) for (let i = 0; i < 14; i++) line(AX(g, 2.2) + i % 2, g.y + g.h * i / 14, AX(g, 2.45), g.y + g.h * (i + 0.6) / 14, shade(lc[1], 1.15), 1.4);   // fringe down the seam
    if (lookL === 'chaps' && pants[4] >= 1) for (let i = 0; i < 3; i++) dot(AX(uleg, 1.8), uleg.y + uleg.h * (0.3 + i * 0.25), 2.2, metalFor(pants));
  }
  if (lookL === 'breeches') { fabric(uleg, -Math.PI, Math.PI, 0, 1, pants); modelLight(uleg, 1.05, 1.1, 0.8, 0.7); }
  if (lookL === 'greaves') {   // dark arming breeches under a cuisse on the thigh and a greave on the shin
    for (const g of [uleg, lleg]) { fillA(g, -Math.PI, Math.PI, 0, 1, '#3a2c20'); fillA(g, -Math.PI, Math.PI, 0, 1, pat('leather', '#3a2c20')); }
    plateP(uleg, pants, -1.75, 1.75, 0.08, 0.62, { lames: 1, ridge: true }); plateP(uleg, pants, -1.75, 1.75, 0.62, 0.92, { lames: 2 });
    plateP(lleg, pants, -2.0, 2.0, 0.04, 0.94, { lames: 1, ridge: true });
    for (const [g, t] of [[uleg, 0.3], [uleg, 0.72], [lleg, 0.3], [lleg, 0.7]]) for (const a of [1.75, -Math.PI]) {   // the straps that hold them on, buckled
      const a1 = a < 0 ? -1.75 : Math.PI; fillA(g, a, a1, t, t + 0.06, '#6a4628'); fillA(g, a, a1, t, t + 0.015, '#1e1008'); }
    for (const g of [uleg, lleg]) for (const a of [2.5, -2.5]) concho(pants, AX(g, a), TY(g, 0.33), 1.6);
  }
  // boots and shoes
  const ft = better(GV.feet) || ['shoes', '#3a2a1e', '#1e140c', 'leather', 0], lookF = ft[0];
  fillR(foot, ft[1]); clip(foot, () => { X.fillStyle = pat(ft[3], ft[1], ft[2]); X.fillRect(foot.x, foot.y, foot.w, foot.h); });
  fillA(foot, Math.PI * 0.62, Math.PI * 1.38, 0, 1, shade(ft[1], 0.5)); fillA(foot, -Math.PI * 1.38, -Math.PI * 0.62, 0, 1, shade(ft[1], 0.5));   // the sole
  const shaft = lookF === 'tallboots' || lookF === 'spurred' ? 0.95 : lookF === 'boots' || lookF === 'sabatons' ? 0.55 : lookF === 'spats' ? 0.3 : lookF === 'moccasins' ? 0.12 : 0.08;
  fabric(lleg, -Math.PI, Math.PI, 0, shaft, ft);
  if (shaft > 0.4) { fillA(lleg, -Math.PI, Math.PI, shaft - 0.06, shaft, shade(ft[1], 0.65)); line(AX(lleg, -Math.PI / 2), TY(lleg, shaft), AX(lleg, -Math.PI / 2), TY(lleg, 0.05), shade(ft[1], 0.6), 1); }
  if (lookF === 'moccasins') { for (let i = 0; i < 7; i++) dot(foot.x + foot.w * (0.3 + i * 0.06), foot.y + foot.h * 0.6, 1.2, ['#c83030', '#e8e0c8', '#2a5a9a', '#e8b030'][i % 4]); }
  if (lookF === 'spats') fillA(lleg, -Math.PI, Math.PI, 0.02, 0.3, ft[2] === '#1e140c' ? '#d8d0bc' : ft[2]);
  if (lookF === 'sabatons') { plateP(foot, ft, -Math.PI * 0.62, Math.PI * 0.62, 0, 1, { lames: 5, rivets: false }); plateP(lleg, ft, -Math.PI, Math.PI, 0.03, shaft, { lames: 3 }); }
  // shirt, the default under everything
  const shirt = spec.shirt || '#d6cdb8';
  fabric(torso, -Math.PI, Math.PI, 0.4, 1, ['shirt', shirt, shade(shirt, 0.7), 'weave', 0]);
  for (const g of [uarm, larm]) fabric(g, -Math.PI, Math.PI, 0, 1, ['shirt', shirt, shade(shirt, 0.7), 'weave', 0]);
  fillA(larm, -Math.PI, Math.PI, 0.0, 0.08, shade(shirt, 0.85));
  // what the chest slot is: a coat, a vest, a jacket, a breastplate...
  const ch = better(GV.chest), lookC = ch && ch[0];
  if (ch) {
    const c1 = ch[1], c2 = ch[2], full = (g) => fabric(g, -Math.PI, Math.PI, 0, 1, ch);
    const placket = (col) => { line(AX(torso, 0), TY(torso, 0.97), AX(torso, 0), TY(torso, 0.4), col, 1.5); for (let i = 0; i < 5; i++) button(ch, AX(torso, 0) + 2 * S, TY(torso, 0.9 - i * 0.11), 1.2); };
    const collar = (col) => { X.fillStyle = col; X.beginPath(); X.moveTo(AX(torso, -0.6), TY(torso, 1)); X.lineTo(AX(torso, 0), TY(torso, 0.88)); X.lineTo(AX(torso, 0.6), TY(torso, 1)); X.closePath(); X.fill(); };
    const sleeves = () => { full(uarm); full(larm); fillA(larm, -Math.PI, Math.PI, 0, 0.1, shade(c1, 0.75)); };
    switch (lookC) {
      case 'shirt': case 'smock': case 'rolledshirt': case 'collarshirt':
        fabric(torso, -Math.PI, Math.PI, 0.38, 1, ch); sleeves(); placket(shade(c1, 0.7)); collar(shade(c1, 0.85)); if (lookC === 'smock') fillA(torso, -1.2, 1.2, 0.8, 0.95, c2);
        if (lookC === 'rolledshirt') {   // 0.62 a gambler's sleeves, rolled to the elbow: bare forearms under a fat fold of cloth
          fillA(larm, -Math.PI, Math.PI, 0, 0.7, skinHex); fillA(larm, -Math.PI, Math.PI, 0, 0.7, pat('skin', skinHex));
          fillA(larm, -Math.PI, Math.PI, 0.68, 0.86, shade(c1, 0.95)); fillA(larm, -Math.PI, Math.PI, 0.68, 0.71, shade(c1, 0.72)); fillA(larm, -Math.PI, Math.PI, 0.77, 0.79, shade(c1, 0.8));
        }
        if (lookC === 'collarshirt') {   // 0.62 a professor's starched stand collar and turned-back cuffs, with links to match the buttons
          fillA(torso, -Math.PI, Math.PI, 0.93, 1, '#fbfaf6'); fillA(torso, -Math.PI, Math.PI, 0.925, 0.935, shade(c1, 0.7));
          line(AX(torso, -0.06), TY(torso, 0.995), AX(torso, -0.02), TY(torso, 0.935), shade(c1, 0.6), 1); line(AX(torso, 0.06), TY(torso, 0.995), AX(torso, 0.02), TY(torso, 0.935), shade(c1, 0.6), 1);
          fillA(larm, -Math.PI, Math.PI, 0, 0.17, '#fbfaf6'); fillA(larm, -Math.PI, Math.PI, 0.165, 0.18, shade(c1, 0.7));
          for (const a of [Math.PI / 2, -Math.PI / 2]) button(ch, AX(larm, a), TY(larm, 0.09), 1.2);
        }
        break;
      case 'frock': case 'dress': case 'robe':
        fabric(torso, -Math.PI, Math.PI, lookC === 'frock' ? 0.18 : 0.38, 1, ch); sleeves();
        if (lookC === 'frock') { fillA(torso, -0.32, 0.32, 0.45, 0.98, shirt); fillA(torso, -0.32, -0.2, 0.45, 1, shade(c1, 0.6)); fillA(torso, 0.2, 0.32, 0.45, 1, shade(c1, 0.6)); for (let i = 0; i < 4; i++) { dot(AX(torso, -0.4), TY(torso, 0.85 - i * 0.12), 1.3, metalFor(ch)); dot(AX(torso, 0.4), TY(torso, 0.85 - i * 0.12), 1.3, metalFor(ch)); } }
        else if (lookC === 'robe') { fillA(torso, -0.22, -0.1, 0.38, 1, c2); fillA(torso, 0.1, 0.22, 0.38, 1, c2); }
        else { placket(shade(c1, 0.7)); fillA(torso, -Math.PI, Math.PI, 0.96, 1, shade(c2, 1)); }
        break;
      case 'vest': fabric(torso, -Math.PI, Math.PI, 0.4, 0.92, ch); fillA(torso, -0.3, 0.3, 0.72, 0.92, shirt); fillA(larm, -Math.PI, Math.PI, 0.6, 0.66, shade(shirt, 0.8));
        for (let i = 0; i < 4; i++) dot(AX(torso, 0), TY(torso, 0.68 - i * 0.07), 1.2, metalFor(ch));
        X.strokeStyle = tierMetal(Math.max(1, ch[4])); X.lineWidth = 0.9 * S; X.beginPath(); X.moveTo(AX(torso, 0.05), TY(torso, 0.55)); X.quadraticCurveTo(AX(torso, 0.25), TY(torso, 0.48), AX(torso, 0.4), TY(torso, 0.55)); X.stroke(); break;
      case 'jacket': case 'fringejacket': case 'huntshirt': case 'vaquero': {
        const lo = lookC === 'vaquero' ? 0.5 : 0.32; fabric(torso, -Math.PI, Math.PI, lo, 1, ch); sleeves();
        if (lookC !== 'huntshirt') { fillA(torso, -0.12, 0.12, lo, 0.9, shirt); line(AX(torso, -0.12), TY(torso, 0.9), AX(torso, -0.12), TY(torso, lo), shade(c1, 0.6), 1); line(AX(torso, 0.12), TY(torso, 0.9), AX(torso, 0.12), TY(torso, lo), shade(c1, 0.6), 1); }
        else { X.strokeStyle = shade(c1, 0.5); X.lineWidth = 0.8 * S; for (let i = 0; i < 4; i++) { const y = TY(torso, 0.95 - i * 0.05); X.beginPath(); X.moveTo(AX(torso, -0.08), y); X.lineTo(AX(torso, 0.08), y + 3 * S); X.stroke(); } }
        if (lookC === 'fringejacket' || lookC === 'huntshirt') { for (const g of [uarm, larm]) for (let i = 0; i < 12; i++) line(AX(g, Math.PI / 2) + (i % 3) * S, g.y + g.h * i / 12, AX(g, Math.PI / 2 + 0.25), g.y + g.h * (i + 0.7) / 12, shade(c1, 1.18), 1.5);
          fillA(torso, -Math.PI, Math.PI, 0.82, 0.86, c2); for (let i = 0; i < 30; i++) { const a = -Math.PI + TAU * i / 30; line(AX(torso, a), TY(torso, 0.82), AX(torso, a + 0.03), TY(torso, 0.74), shade(c1, 1.15), 1.2); } }
        if (lookC === 'vaquero') { X.strokeStyle = tierMetal(Math.max(1, ch[4])); X.lineWidth = 1 * S; for (const s of [-1, 1]) { X.beginPath(); X.arc(AX(torso, s * 0.5), TY(torso, 0.7), 5 * S, 0, TAU); X.stroke(); } fillA(torso, -Math.PI, Math.PI, 0.5, 0.53, c2); }
        collar(shade(c1, 0.75)); break; }
      case 'jerkin': case 'brig': case 'bandolier':
        fabric(torso, -Math.PI, Math.PI, 0.36, 0.97, ch); sleeves();
        if (lookC !== 'bandolier') for (let j = 0; j < 6; j++) for (let i = 0; i < 18; i++) { const a = -Math.PI + TAU * (i + 0.5 * (j % 2)) / 18; dot(AX(torso, a), TY(torso, 0.45 + j * 0.09), 1.3, metalFor(ch)); }
        if (lookC === 'brig') for (let j = 0; j < 5; j++) fillA(torso, -Math.PI, Math.PI, 0.44 + j * 0.1, 0.45 + j * 0.1, shade(c1, 0.55));
        if (lookC === 'bandolier') for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const t = 0.42 + i * 0.045, a = s * (0.65 - i * 0.1); dot(AX(torso, a), TY(torso, t), 1.5, '#b8923e'); dot(AX(torso, a + Math.PI * s * -1 + (s > 0 ? 0 : 0)), TY(torso, t), 1.5, '#b8923e'); }
        for (const g of [uarm]) for (let i = 0; i < 6; i++) dot(AX(g, Math.PI / 2), g.y + g.h * (0.15 + i * 0.14), 1.2, metalFor(ch));
        break;
      case 'plate': case 'boiler': case 'scale':
        fabric(torso, -Math.PI, Math.PI, 0.36, 1, ['', '#4a3a2c', '#3a2a20', 'leather', 0]); sleeves();
        fabric(uarm, -Math.PI, Math.PI, 0, 1, ['', '#3a2c22', '#2a1a10', 'leather', 0]); fabric(larm, -Math.PI, Math.PI, 0, 1, ['', '#3a2c22', '#2a1a10', 'leather', 0]);
        plateP(torso, ch, -Math.PI, Math.PI, 0.36, 0.52, { lames: 2, rivets: lookC === 'boiler' });          // the waist lames
        plateP(torso, ch, -Math.PI, Math.PI, 0.52, 0.97, { lames: lookC === 'boiler' ? 3 : 1, ridge: lookC === 'plate', gap: 0.55 });
        if (lookC === 'scale') for (let j = 0; j < 8; j++) for (let i = 0; i < 22; i++) { const a = -Math.PI + TAU * (i + 0.5 * (j % 2)) / 22, t = 0.54 + j * 0.052; X.strokeStyle = 'rgba(0,0,0,0.6)'; X.lineWidth = 1 * S; X.beginPath(); X.arc(AX(torso, a), TY(torso, t + 0.03), 4.6 * S, 0.1, Math.PI - 0.1); X.stroke(); X.strokeStyle = 'rgba(255,255,255,0.3)'; X.beginPath(); X.arc(AX(torso, a), TY(torso, t + 0.038), 4 * S, 0.5, Math.PI - 0.5); X.stroke(); }
        else if (lookC === 'plate') for (const s2 of [-1, 1]) {   // the swell of the breast, and the roll round the arm
          X.strokeStyle = 'rgba(0,0,0,0.4)'; X.lineWidth = 1.6 * S; X.beginPath(); X.moveTo(AX(torso, s2 * 0.08), TY(torso, 0.64)); X.quadraticCurveTo(AX(torso, s2 * 0.75), TY(torso, 0.6), AX(torso, s2 * 1.15), TY(torso, 0.82)); X.stroke();
          line(AX(torso, s2 * 1.45), TY(torso, 0.97), AX(torso, s2 * 1.2), TY(torso, 0.74), 'rgba(0,0,0,0.5)', 2); line(AX(torso, s2 * 1.36), TY(torso, 0.97), AX(torso, s2 * 1.12), TY(torso, 0.75), tierOf(ch) > 2 ? fit(ch) : 'rgba(255,255,255,0.35)', 1.4); }
        plateP(uarm, ch, -Math.PI, Math.PI, 0.3, 1, { lames: 3, rivets: false });
        plateP(larm, ch, -Math.PI, Math.PI, 0.14, 0.78, { lames: 1, gap: 1.6 });
        for (const a of [-Math.PI / 2, Math.PI / 2]) concho(ch, AX(larm, a), TY(larm, 0.7), 2);
        break;
      case 'uniform': {   // 0.62 a soldier's coat: closed to the collar, one row of buttons, a standing collar and cuffs in the trim colour
        fabric(torso, -Math.PI, Math.PI, 0.3, 1, ch); sleeves();
        line(AX(torso, 0), TY(torso, 0.97), AX(torso, 0), TY(torso, 0.32), shade(c1, 0.6), 1.2);
        for (let i = 0; i < 6; i++) button(ch, AX(torso, 0) + 2 * S, TY(torso, 0.92 - i * 0.1), 1.4);
        fillA(torso, -Math.PI, Math.PI, 0.95, 1, c2); fillA(larm, -Math.PI, Math.PI, 0.04, 0.12, c2);
        for (const s2 of [-1, 1]) fillA(torso, s2 > 0 ? 1.3 : -1.7, s2 > 0 ? 1.7 : -1.3, 0.93, 1, c2);   // shoulder straps
        break; }
      case 'pelt': {   // 0.62 a Drifter's clothes of pelts: patched skins, laced at the front, the hems left ragged
        fabric(torso, -Math.PI, Math.PI, 0.28, 1, ch); sleeves();
        for (let i = 0; i < 9; i++) { const a = -Math.PI + TAU * r(), t = 0.35 + r() * 0.55; fillA(torso, a, a + 0.5 + r() * 0.6, t, Math.min(1, t + 0.12 + r() * 0.12), pat('fur', c2, shade(c2, 1.25))); }
        for (const g of [uarm, larm]) for (let i = 0; i < 3; i++) { const a = -Math.PI + TAU * r(); fillA(g, a, a + 0.9, 0.15 + i * 0.28, 0.32 + i * 0.28, pat('fur', c2, shade(c2, 1.25))); }
        for (let i = 0; i < 6; i++) line(AX(torso, -0.09), TY(torso, 0.9 - i * 0.09), AX(torso, 0.09), TY(torso, 0.86 - i * 0.09), '#d8c8a0', 1);   // rawhide lacing
        for (let i = 0; i < 24; i++) { const a = -Math.PI + TAU * i / 24; line(AX(torso, a), TY(torso, 0.3), AX(torso, a + 0.06), TY(torso, 0.24 + r() * 0.04), shade(c1, 0.8), 2.2); }   // ragged hem
        fillA(torso, -Math.PI, Math.PI, 0.9, 1, pat('fur', shade(c1, 1.2), c2));   // a fur collar
        break; }
      default: fabric(torso, -Math.PI, Math.PI, 0.38, 1, ch); sleeves();
    }
    if (ch[5] === 'beads') {   // 0.62 trade-bead bands across the chest and down the sleeves
      const BC = ['#b8302a', '#ece6d4', '#2a5a9a', '#e8b030', '#1e1e1e'];
      for (let i = 0; i < 40; i++) { const a = -Math.PI + TAU * i / 40; dot(AX(torso, a), TY(torso, 0.84), 1.3, BC[i % 5]); dot(AX(torso, a), TY(torso, 0.8), 1.3, BC[(i + 2) % 5]); }
      for (const g of [uarm, larm]) for (let i = 0; i < 9; i++) dot(AX(g, Math.PI / 2), g.y + g.h * (0.1 + i * 0.1), 1.3, BC[i % 5]);
    }
    if (ch[4] >= 2 && !['plate', 'boiler', 'scale'].includes(lookC)) {   // piping and embroidery on better pieces
      fillA(torso, -Math.PI, Math.PI, 0.95, 0.97, tierMetal(ch[4])); fillA(larm, -Math.PI, Math.PI, 0.1, 0.12, tierMetal(ch[4]));
    }
  }
  // wrists
  const wr = better(GV.wrist);
  if (wr) {
    const look = wr[0];
    if (look === 'garters') fillA(uarm, -Math.PI, Math.PI, 0.32, 0.38, wr[1]);
    else if (look === 'cuffs') { fillA(larm, -Math.PI, Math.PI, 0.0, 0.16, wr[1]); dot(AX(larm, Math.PI / 2), TY(larm, 0.08), 1.2, metalFor(wr)); }
    else { fabric(larm, -Math.PI, Math.PI, 0.08, 0.55, wr); if (look === 'quill') for (let i = 0; i < 4; i++) fillA(larm, -Math.PI, Math.PI, 0.15 + i * 0.09, 0.19 + i * 0.09, ['#c83030', '#e8e0c8', '#2a5a9a', '#e8b030'][i]);
      if (look === 'sbracers' || look === 'vambrace') for (let i = 0; i < 10; i++) { const a = -Math.PI + TAU * i / 10; dot(AX(larm, a), TY(larm, 0.5), 1.1, metalFor(wr)); dot(AX(larm, a), TY(larm, 0.12), 1.1, metalFor(wr)); }
      fillA(larm, -Math.PI, Math.PI, 0.5, 0.55, shade(wr[1], 0.65)); }
  }
  // hands
  const hd = better(GV.hands);
  if (hd) {
    fillR(hand, hd[1]); clip(hand, () => { X.fillStyle = pat(hd[3], hd[1], hd[2]); X.fillRect(hand.x, hand.y, hand.w, hand.h); });
    if (hd[0] === 'mitts') fillA(hand, -Math.PI, Math.PI, 0, 0.42, skinHex);
    if (hd[0] === 'igauntlet') { plateP(hand, hd, -Math.PI, Math.PI, 0, 1, { lames: 4, rivets: false }); plateP(larm, hd, -Math.PI, Math.PI, 0, 0.5, { lames: 2 }); }
    else if (hd[0] === 'gauntlet') fabric(larm, -Math.PI, Math.PI, 0, 0.5, hd);
    else fillA(larm, -Math.PI, Math.PI, 0, 0.1, hd[1]);
    if (hd[0] === 'sgloves' || hd[0] === 'igloves' || hd[0] === 'igauntlet') for (let i = 0; i < 4; i++) dot(AX(hand, Math.PI / 2 + (i - 1.5) * 0.35), TY(hand, 0.45), 1.3, metalFor(hd));
    line(AX(hand, Math.PI / 2 - 0.6), TY(hand, 0.42), AX(hand, Math.PI / 2 + 0.6), TY(hand, 0.42), shade(hd[1], 0.6), 1);
  } else { const g = hand; X.globalAlpha = 0.25; line(AX(g, Math.PI / 2 - 0.5), TY(g, 0.42), AX(g, Math.PI / 2 + 0.5), TY(g, 0.42), shade(skinHex, 0.6), 1); X.globalAlpha = 1; }
  // the belt
  const wa = better(GV.waist) || (spec.belt ? ['gunbelt', spec.belt, '#1e140c', 'leather', 0] : ['belt', '#3a2618', '#1e140c', 'leather', 0]);
  { const thick = wa[0] === 'sash' ? 0.075 : wa[0] === 'cord' ? 0.015 : wa[0] === 'gunbelt' || wa[0] === 'cartridge' || wa[0] === 'girdle' ? 0.05 : 0.035, t0 = 0.4;
    fabric(torso, -Math.PI, Math.PI, t0 - thick, t0 + thick, wa);
    if (wa[0] === 'cartridge' || wa[0] === 'gunbelt') for (let i = 0; i < 26; i++) { const a = -Math.PI + TAU * i / 26; if (Math.abs(a) < 0.3) continue; fillA(torso, a, a + 0.08, t0 - thick * 0.6, t0 + thick * 0.6, '#b8923e'); }
    if (wa[0] === 'concho') for (let i = 0; i < 10; i++) dot(AX(torso, -Math.PI + TAU * (i + 0.5) / 10), TY(torso, t0), 2.2, tierMetal(Math.max(2, wa[4])));
    if (wa[0] === 'sash') fillA(torso, 0.3, 0.45, t0 - 0.16, t0 + thick, shade(wa[1], 0.85));
    if (wa[0] !== 'cord' && wa[0] !== 'sash') { const bx = AX(torso, 0), by = TY(torso, t0); X.fillStyle = metalFor(wa[4] ? wa : [0, 0, 0, 0, 1]); X.fillRect(bx - 3.5 * S, by - 2.6 * S, 7 * S, 5.2 * S); X.fillStyle = shade(wa[1], 0.6); X.fillRect(bx - 1.8 * S, by - 1.2 * S, 3.6 * S, 2.4 * S); }
  }

  // ---- the duster (back slot): its own panels ----
  const bk = GV.back;
  if (bk) {
    const coat = R('coat'), s1 = R('sleeve1'), s2 = R('sleeve2'), sk2 = R('skirt'), tr = tierOf(bk), ti = Math.min(4, tr) - 1, tone = GEARFX.coatTone(spec.child ? [bk[0], bk[1], bk[2], bk[3], 0] : bk), ink = GEARFX.inkOf(bk);
    // plain worn canvas, then oiled, then fine leather, then the richest and deepest
    const col = GEARFX.mix(bk[1], ['#a39a84', '#14100a', '#5a2008', '#1a0604'][ti], [0.42, 0.34, 0.16, 0.34][ti]), dk = (k) => shade(col, k), gilt = fit(bk);
    for (const g of [coat, s1, s2, sk2]) { fillR(g, col); clip(g, () => { X.fillStyle = pat(tone, col, bk[2]); X.fillRect(g.x, g.y, g.w, g.h); }); }
    modelLight(coat, 0.95, 1.0, 0.85, 0.75); modelLight(sk2, 1.0, 0.95, 0.78, 0.7);
    for (const g of [s1, s2]) modelLight(g, 0.95, 1.0, 0.86, 0.75);
    if (ti === 0) for (const g of [coat, sk2, s1, s2]) clip(g, () => {   // sun-faded patches, a darned elbow, dust at the hem
      for (let i = 0; i < 14; i++) { X.fillStyle = r() < 0.5 ? 'rgba(226,212,176,0.22)' : 'rgba(40,28,16,0.22)'; X.beginPath(); X.ellipse(g.x + r() * g.w, g.y + r() * g.h, (3 + r() * 9) * S, (2 + r() * 6) * S, r() * 3, 0, TAU); X.fill(); }
      for (let i = 0; i < 2; i++) { const x = g.x + (0.15 + r() * 0.6) * g.w, y = g.y + (0.2 + r() * 0.5) * g.h; X.fillStyle = dk(i ? 0.74 : 1.2); X.fillRect(x, y, 13 * S, 11 * S); X.strokeStyle = '#2a1c10'; X.setLineDash([2 * S, 2 * S]); X.lineWidth = S; X.strokeRect(x, y, 13 * S, 11 * S); X.setLineDash([]); } });
    if (ti === 0) fillA(sk2, -Math.PI, Math.PI, 0, 0.16, 'rgba(150,120,82,0.4)');
    if (ti === 1) for (const g of [coat, sk2, s1, s2]) clip(g, () => { for (let i = 0; i < 9; i++) { const x = g.x + g.w * (i + r()) / 9, gr = X.createLinearGradient(x - 5 * S, 0, x + 5 * S, 0); gr.addColorStop(0, 'rgba(255,240,210,0)'); gr.addColorStop(0.5, 'rgba(255,240,210,0.2)'); gr.addColorStop(1, 'rgba(255,240,210,0)'); X.fillStyle = gr; X.fillRect(x - 5 * S, g.y, 10 * S, g.h); } });   // the wet sheen of oil
    // seams, the storm yoke, the front edges and the hem
    for (const a of [-1.9, 1.9]) line(AX(sk2, a), sk2.y, AX(sk2, a), sk2.y + sk2.h, dk(0.66), 1);
    line(AX(coat, Math.PI), TY(coat, 0.62), AX(coat, Math.PI), TY(coat, 0), dk(0.66), 1);
    for (const sg of [-1, 1]) {
      fillA(coat, sg > 0 ? 0.3 : -0.55, sg > 0 ? 0.55 : -0.3, 0, 1, dk(0.84));                    // the button placket
      line(AX(coat, sg * 0.55), TY(coat, 0.9), AX(coat, sg * 0.55), TY(coat, 0), dk(0.6), 0.8);
    }
    fillA(sk2, -Math.PI, Math.PI, 0.0, 0.035, dk(0.55)); fillA(s2, -Math.PI, Math.PI, 0.0, 0.1, dk(0.7));
    if (ti >= 1) for (const [g, t] of [[sk2, 0.05], [s2, 0.115]]) for (let a = -Math.PI; a < Math.PI; a += 0.16) line(AX(g, a), TY(g, t), AX(g, a + 0.08), TY(g, t), dk(1.5), 0.8);   // stitching
    if (ti >= 2) { fillA(sk2, -Math.PI, Math.PI, 0.075, 0.095, gilt); fillA(coat, -0.6, -0.55, 0, 1, gilt); fillA(coat, 0.55, 0.6, 0, 1, gilt); fillA(s2, -Math.PI, Math.PI, 0.12, 0.15, gilt); fillA(coat, -Math.PI, Math.PI, 0.625, 0.64, gilt); }
    if (bk[0] === 'greatcoat') for (let i = 0; i < 4; i++) for (const a of [-0.75, 0.75]) concho(bk, AX(coat, a), TY(coat, 0.56 - i * 0.14), 1.7);
    if (bk[0] === 'slicker') fillA(coat, -Math.PI, Math.PI, 0.93, 1.1, bk[2]);
    if (ti === 0) for (let i = 0; i < 4; i++) dot(AX(coat, 0.42), TY(coat, 0.6 - i * 0.16), 1.6, '#4a3a28');
    // the hem of tail and capelet: ornament from Rare, inlay from Epic
    if (tr >= 3) { const c = tr === 3 ? GEARFX.mix(col, '#f0e0b0', 0.55) : gilt; motifA(sk2, bk, tr === 3 ? 'scroll' : 'inlay', -Math.PI, Math.PI, 0.12, 0.3, c); motifA(coat, bk, tr === 3 ? 'border' : 'scroll', -Math.PI, Math.PI, 0.645, 0.735, c); motifA(s2, bk, 'border', -Math.PI, Math.PI, 0.17, 0.36, c); }
    // ward work on the back panel, below the capelet; smaller marks on the capelet itself and the tails
    if (tr >= 4) { for (const sg of [-1, 1]) { fillA(coat, Math.PI + sg * 1.02 - 0.03, Math.PI + sg * 1.02 + 0.03, 0.05, 0.6, gilt); } }
    ward(coat, bk, Math.PI, 0.33, tr >= 4 ? 0.92 : 0.72, tr >= 4 ? 0.27 : 0.21);
    if (tr >= 4) { ward(coat, bk, Math.PI, 0.82, 0.42, 0.095); for (const a of [2.35, -2.35]) ward(sk2, bk, a, 0.5, 0.33, 0.13); }
    if (tr >= 5) { GLOWF.push(() => { motifA(sk2, bk, 'inlay', -Math.PI, Math.PI, 0.12, 0.3, '#000'); }); motifA(sk2, bk, 'inlay', -Math.PI, Math.PI, 0.12, 0.3, ink);
      const lit = (g, a0, a1, t0, t1) => { fillA(g, a0, a1, t0, t1, ink); GLOWF.push(() => fillA(g, a0, a1, t0, t1, '#000')); };
      lit(sk2, -Math.PI, Math.PI, 0.05, 0.072); lit(coat, -0.47, -0.39, 0, 0.6); lit(coat, 0.39, 0.47, 0, 0.6); lit(coat, -Math.PI, Math.PI, 0.615, 0.645); lit(s2, -Math.PI, Math.PI, 0.1, 0.14);
    }
  }
  // robes and dresses fill their skirt
  if (ch && (lookC === 'robe' || lookC === 'dress') || lookL === 'skirt') {
    const rv = (ch && (lookC === 'robe' || lookC === 'dress')) ? ch : pants, g = R('robe');
    fillR(g, rv[1]); clip(g, () => { X.fillStyle = pat(rv[3], rv[1], rv[2]); X.fillRect(g.x, g.y, g.w, g.h); });
    modelLight(g, 0.95, 1.0, 0.8, 0.72); fillA(g, -Math.PI, Math.PI, 0.0, 0.05, shade(rv[1], 0.62));
    if (lookC === 'robe') { fillA(g, -0.22, -0.1, 0, 1, rv[2]); fillA(g, 0.1, 0.22, 0, 1, rv[2]); }
  }

  // ---- what each tier adds to the clothes: stitching, shining buckles and conchos, fur, and wards ----
  {
    const lower = !(ch && (lookC === 'robe' || lookC === 'dress'));
    if (ch && !isPlate(ch)) {
      const tr = tierOf(ch), thread = tr >= 4 ? fit(ch) : GEARFX.mix(ch[1], '#f0e0b0', 0.55);
      if (tr >= 2) for (let a = -Math.PI; a < Math.PI; a += 0.2) { line(AX(torso, a), TY(torso, 0.815), AX(torso, a + 0.1), TY(torso, 0.815), thread, 0.9); }          // the yoke seam
      if (tr >= 3) { for (const sg of [-1, 1]) for (let i = 0; i < 4; i++) concho(ch, AX(torso, sg * 0.46), TY(torso, 0.77 - i * 0.095), 2.1);
        motifA(torso, ch, tr === 3 ? 'scroll' : 'inlay', -Math.PI, Math.PI, 0.825, 0.93, thread); motifA(larm, ch, 'border', -Math.PI, Math.PI, 0.1, 0.3, thread); }
      if (tr >= 4) { furA(torso, ch, -Math.PI, Math.PI, 0.945, 1.02); furA(larm, ch, -Math.PI, Math.PI, 0.02, 0.13);
        for (const a of [-1.57, 1.57]) { concho(ch, AX(uarm, a), TY(uarm, 0.6), 2.6); concho(ch, AX(larm, a), TY(larm, 0.2), 2); } }
      ward(torso, ch, Math.PI, 0.66, 0.6, 0.15);
      if (tr >= 4) for (const sg of [-1, 1]) ward(uarm, ch, sg * 1.57, 0.36, 0.55, 0.14);
    } else if (ch) { const tr = tierOf(ch); ward(torso, ch, Math.PI, 0.7, 0.6, 0.15); if (tr >= 4) { motifA(torso, ch, 'scroll', -Math.PI, Math.PI, 0.53, 0.62, fit(ch)); ward(torso, ch, 0, 0.75, 0.34, 0.09); } }
    if (GV.legs && lower) {
      const tr = tierOf(pants), thread = tr >= 4 ? fit(pants) : GEARFX.mix(pants[1], '#f0e0b0', 0.55);
      if (tr === 1 && !isPlate(pants)) { fillA(uleg, -0.3, 0.55, 0.1, 0.3, 'rgba(210,195,160,0.35)'); fillA(lleg, -0.5, 0.2, 0.6, 0.85, 'rgba(20,12,6,0.35)'); }
      for (const g of [uleg, lleg]) for (const a of [-1.45, 1.45]) {
        if (tr >= 3 && !isPlate(pants)) motifA(g, pants, tr === 3 ? 'border' : 'scroll', a - 0.28, a + 0.28, 0, 1, thread);
        const n = [0, 1, 3, 4, 4][tr - 1];
        for (let i = 0; i < n; i++) if (g === uleg || tr >= 3) concho(pants, AX(g, a), TY(g, 0.86 - i * (0.7 / Math.max(1, n - 1))), tr >= 4 ? 2.4 : 1.8);
      }
      if (tr >= 3) for (const sg of [-1, 1]) ward(uleg, pants, sg * 0.45, 0.45, 0.42, 0.15);
    }
    if (GV.feet) {
      const tr = tierOf(ft), top = Math.max(0.16, shaft);
      if (tr >= 2 && lookF !== 'sabatons') { fillA(lleg, -Math.PI, Math.PI, 0.09, 0.135, '#1a0e06'); concho(ft, AX(lleg, 1.2), TY(lleg, 0.112), 2); concho(ft, AX(lleg, -1.2), TY(lleg, 0.112), 2); }
      if (tr >= 3 && lookF !== 'sabatons') { motifA(lleg, ft, tr === 3 ? 'scroll' : 'inlay', -Math.PI, Math.PI, top - 0.2, top - 0.07, tr === 3 ? GEARFX.mix(ft[1], '#f0e0b0', 0.55) : fit(ft)); concho(ft, AX(foot, 0), TY(foot, 0.5), 2.4); }
      if (tr >= 4) { if (lookF !== 'sabatons') furA(lleg, ft, -Math.PI, Math.PI, top - 0.06, top + 0.04); for (const a of [-1.3, 0, 1.3]) concho(ft, AX(lleg, a), TY(lleg, top - 0.12), 2); }
      ward(lleg, ft, Math.PI, top * 0.5, 0.45, Math.min(0.12, top * 0.3));
    }
    if (hd) {
      const tr = tierOf(hd), thread = tr >= 4 ? fit(hd) : GEARFX.mix(hd[1], '#f0e0b0', 0.55);
      if (tr >= 2) for (let i = 0; i < 4; i++) concho(hd, AX(hand, Math.PI / 2 + (i - 1.5) * 0.36), TY(hand, 0.46), 1.2 + tr * 0.12);
      if (tr >= 3) { fillA(larm, -Math.PI, Math.PI, 0.1, 0.125, thread); concho(hd, AX(hand, Math.PI / 2), TY(hand, 0.68), 2.6); }
      if (tr >= 4) { motifA(larm, hd, 'scroll', -Math.PI, Math.PI, 0.13, 0.27, thread); }
      if (tr >= 5) GLOWF.push(() => motifA(larm, hd, 'scroll', -Math.PI, Math.PI, 0.13, 0.27, '#000'));
    }
    if (wr && wr[0] !== 'garters') {
      const tr = tierOf(wr);
      if (tr >= 2) for (let a = -Math.PI; a < Math.PI; a += TAU / 8) concho(wr, AX(larm, a), TY(larm, 0.32), 1.1 + tr * 0.15);
      if (tr >= 3) motifA(larm, wr, tr === 3 ? 'scroll' : 'inlay', -Math.PI, Math.PI, 0.36, 0.49, tr === 3 ? GEARFX.mix(wr[1], '#f0e0b0', 0.55) : fit(wr));
      ward(larm, wr, 1.57, 0.2, 0.7, 0.1);
    }
    for (const [v, list] of [[ch, [[torso, -Math.PI, Math.PI, 0.522, 0.545], [torso, -Math.PI, Math.PI, 0.935, 0.955], [uarm, -Math.PI, Math.PI, 0.31, 0.345], [larm, -Math.PI, Math.PI, 0.76, 0.8]]],
      [GV.legs && pants, [[uleg, -1.62, -1.52, 0, 1], [uleg, 1.52, 1.62, 0, 1], [lleg, -1.62, -1.52, 0.3, 1], [lleg, 1.52, 1.62, 0.3, 1]]], [GV.feet && ft, [[lleg, -Math.PI, Math.PI, 0.14, 0.165]]]]) {
      if (!v || tierOf(v) < 5) continue;
      const ink = GEARFX.inkOf(v);
      for (const [g, a0, a1, t0, t1] of list) { fillA(g, a0, a1, t0, t1, ink); GLOWF.push(() => fillA(g, a0, a1, t0, t1, '#000')); }
    }
    if (GV.waist) {
      const tr = tierOf(wa), thread = tr >= 4 ? fit(wa) : GEARFX.mix(wa[1], '#f0e0b0', 0.55);
      if (tr >= 3 && wa[0] !== 'cord') motifA(torso, wa, tr === 3 ? 'border' : 'scroll', -Math.PI, Math.PI, 0.362, 0.44, thread);
      if (tr >= 2) for (let i = 0; i < 10; i++) { const a = -Math.PI + TAU * (i + 0.5) / 10; concho(wa, AX(torso, a), TY(torso, 0.4), [0, 1.1, 1.6, 2.4, 2.4][tr - 1]); }
    }
  }

  // ---- swatches for the models: hat, shoulders, weapon, off hand, neck, holster and spurs ----
  // Each gear model says what its four quarters are (gear.js k, from assets/human-src/gearlib.py); gear-fx.js paints
  // that material at the item's tier.
  const C = GEARFX.C, models = window.HUMAN_GEAR || {};
  const sw = (key, v, model, each) => {
    const g = R(key), h2 = g.w / 2, kinds = (models[model] && models[model].k) || [C.leather, C.leather, C.metal, C.glass], tier = GEARFX.tierOf(v);
    for (let q = 0; q < 4; q++) {
      const o = Object.assign({ cls: kinds[q], tier, seed: q + 1 + (spec.seed || 0) % 97 }, each(q, kinds[q]));
      GEARFX.paintQuarter(X, g.x + (q % 2) * h2, g.y + (q >> 1) * h2, h2, o);
    }
  };
  const tiled = (kind, c2) => (base) => tile(kind || 'plain', base, c2 || base);
  const glowCol = spec.glow || '#ffd080';
  if (GV.head) { const v = GV.head; sw('sw_hat', v, 'hat_' + v[0], (q, c) => q === 3 ? { col: glowCol } : { col: q === 1 ? v[2] : v[1], fit: q === 2, tile: q === 0 ? tiled(v[0] === 'straw' ? 'straw' : v[3], v[2]) : tiled('leather') }); }
  if (GV.shoulders) { const v = GV.shoulders; sw('sw_sho', v, 'sho_' + v[0], (q) => ({ col: q === 0 ? v[1] : v[2], fit: q === 2, tile: q === 0 ? tiled(v[3], v[2]) : q === 1 ? tiled('leather') : null })); }
  if (GV.weapon) { const v = GV.weapon, w = v[0], lit = GEARFX.tierOf(v) === 5 && GEARFX.inkOf(v);   // a Legendary's glass and stones take its family's light
    const glass = { lantern: '#ffd890', signallamp: '#ffd890', shiplamp: '#ffd890', censer: '#ffa040', galvrod: '#a0f0ff', voltaicrod: '#a0f0ff', leydenstaff: '#a0f0ff', teslagauntlet: '#a0f0ff', hexdoll: '#c090ff', bonefetish: '#c090ff', grisgris: '#c090ff', ravenstaff: '#c090ff' }[w] || '#e8e0d0';
    const own = { hexdoll: '#8a6a4a', ravenstaff: '#24201e', bonefetish: '#d8ccb0', grisgris: '#86302a' }[w];
    const brass = ['#7a6434', '#9a7a3a', '#c49a44', '#f2c454'], copper = ['#74493a', '#a05a3a', '#c8744a', '#f09a6a'];
    const metal = /^(galvrod|voltaicrod|leydenstaff|teslagauntlet)$/.test(w) ? { 0: copper } : /^(repeater|enfield)$/.test(w) ? { 3: brass } : {};
    sw('sw_wpn', v, 'wpn_' + w, (q) => metal[q] ? { base: metal[q] } : q === 3 ? { col: /^(bowie|twinblades|saber|caneknife|tomahawk)$/.test(w) ? v[1] : lit || glass } : { col: q === 0 ? own || v[2] : v[1], fit: q === 2, tile: w === 'hexdoll' && q === 0 ? tiled('hide') : null }); }
  if (GV.offhand) { const v = GV.offhand, paper = v[0] === 'bible' || v[0] === 'cards', lit = GEARFX.tierOf(v) === 5 && GEARFX.inkOf(v);
    sw('sw_off', v, 'off_' + v[0], (q) => q === 3 ? { col: paper ? '#e8e0c8' : lit || '#d8e8f0' } : { col: q === 0 ? v[1] : v[2], fit: q === 2, tile: q === 0 ? tiled(v[3], v[2]) : null }); }
  const nk = GV.tabard || GV.neck;   // 0.60 the bandana is the tabard slot; it covers any neckwear
  if (nk) { if (nk[0] === 'bandana') { const g = R('sw_neck'); fillR(g, nk[1]); X.fillStyle = pat(nk[3] || 'plain', nk[1], nk[2]); X.fillRect(g.x, g.y, g.w, g.h); }
    else sw('sw_neck', nk, 'neck_' + nk[0], (q) => ({ col: q === 3 ? (nk[0] === 'medallion' ? '#3aa8a0' : '#d8ccb0') : q === 1 ? '#3a2a1e' : nk[1], fit: q === 2 })); }
  else if (spec.kerchief) { const g = R('sw_neck'); fillR(g, spec.kerchief); X.fillStyle = pat('paisley', spec.kerchief, '#e8e0d0'); X.fillRect(g.x, g.y, g.w, g.h); }
  // misc: holster leather and fittings (the weapon's tier), spur metal (the boots'), and the glow in an undead's eyes
  { const g = R('sw_misc'), h2 = g.w / 2, rig = GV.weapon || wa;
    GEARFX.paintQuarter(X, g.x, g.y, h2, spec.undead ? { cls: C.none, tier: 1, col: '#c0ffd0' } : { cls: C.leather, tier: GEARFX.tierOf(rig), col: wa[1] || '#4a3020' });
    GEARFX.paintQuarter(X, g.x + h2, g.y, h2, { cls: C.leather, tier: GEARFX.tierOf(rig), col: '#2a1e14' });
    GEARFX.paintQuarter(X, g.x, g.y + h2, h2, { cls: C.metal, tier: Math.max(GEARFX.tierOf(ft), GEARFX.tierOf(rig)), fit: 1 });
    X.fillStyle = '#ffe0a0'; X.fillRect(g.x + h2, g.y + h2, h2, h2); }
  // the trim cells of the clothing pieces and their tier add-ons (build_human.py TRIM): hardware, fur, straps, plate
  {
    const slotFor = { coat: 'back', belt: 'waist', chest: 'chest', legs: 'legs', hands: 'hands', feet: 'feet' };
    HP.TRIM.forEach((name, i) => {
      const [slot, mat] = name.split('_'), v = GV[slotFor[slot]]; if (!v) return;
      const tr = tierOf(v), ti = Math.min(4, tr) - 1, h = 32 * S, x = (448 + 32 * (i % 2)) * S, y = 32 * (i >> 1) * S;
      const solid = (slot === 'chest' || slot === 'legs') && isPlate(v);       // armour plate, not fittings
      const col = mat === 'metal' ? v[1] : mat === 'fur' ? GEARFX.mix(['#8a7a62', '#7a5634', '#96704a', '#c4b6a0'][ti], v[1], 0.12) : mat === 'lining' ? v[2]
        : GEARFX.mix(v[1], ['#8a8070', '#1a0e06', '#140a04', '#0e0604'][ti], [0.2, 0.3, 0.45, 0.55][ti]);
      GEARFX.paintQuarter(X, x, y, h, { cls: GEARFX.C[mat === 'lining' ? 'cloth' : mat], tier: tr, col, fit: mat === 'metal' && !solid, seed: i + 3 });
      if (solid && mat === 'metal') { if (ti >= 2) { X.fillStyle = 'rgba(44,52,72,0.4)'; X.fillRect(x, y, h, h); }
        X.fillStyle = 'rgba(0,0,0,0.4)'; X.fillRect(x, y + h - 5 * S, h, 2 * S); X.fillStyle = ti >= 2 ? fit(v) : 'rgba(255,255,255,0.22)'; X.fillRect(x, y + h - 3 * S, h, 3 * S); }
    });
  }
  if (spec.undead) {   // grave-pale skin, the clothes rotted
    const faceG = { x: 0, y: 512 * S, w: 384 * S, h: 320 * S };
    for (const g of [faceG].concat(['torso', 'uarm', 'larm', 'hand', 'uleg', 'lleg', 'foot', 'coat', 'skirt'].map(R))) { clip(g, () => { X.globalAlpha = 0.25; for (let i = 0; i < 40; i++) { X.fillStyle = r() < 0.5 ? '#1a1a12' : '#5a6a4a'; X.beginPath(); X.ellipse(g.x + r() * g.w, g.y + r() * g.h, 2 + r() * 6 * S, 1 + r() * 3 * S, r() * 3, 0, TAU); X.fill(); } X.globalAlpha = 1; }); }
  }
  // buckles and buttons catch the sky: alpha a little under 1 is the shine mask (below 0.6 it glows)
  if (SHINE_R.length) { X.save(); X.globalCompositeOperation = 'destination-out';   // plate mirrors the sky, more the finer it is
    for (const [g, a0, a1, t0, t1, k] of SHINE_R) { X.globalAlpha = 0.05 + k * 0.17; fillA(g, a0, a1, t0, t1, '#000'); } X.restore(); }
  if (GLOWF.length) { X.save(); X.globalCompositeOperation = 'destination-out'; X.globalAlpha = 0.55; for (const f of GLOWF) f(); X.restore(); }   // Legendary ward work shines
  if (SHINE.length) { X.save(); X.globalCompositeOperation = 'destination-out'; X.fillStyle = '#000';
    for (const [sx, sy, sr, k] of SHINE) { X.globalAlpha = 0.05 + k * 0.17; X.beginPath(); X.arc(sx, sy, Math.max(0.8, sr * S), 0, TAU); X.fill(); } X.restore(); }
  // 0.62 punch the glow mask: human.js makes these pixels shine (galvanic buttons)
  if (GLOW.length) { X.save(); X.globalCompositeOperation = 'destination-out'; X.globalAlpha = 0.6; X.fillStyle = '#000';
    for (const [gx, gy, gr] of GLOW) { X.beginPath(); X.arc(gx, gy, Math.max(0.8, gr * S), 0, TAU); X.fill(); } X.restore(); }
};
})();
