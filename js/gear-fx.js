// SUNDOWN REACH - gear tiers (docs/GEAR_TIERS.md): what quality looks like. Everything here is worked out on the page:
// - the colours and grain of each tier's metal, wood, glass, leather, cloth and fur (paintQuarter, used by human-paint.js)
// - the motif families' etching and ward marks (motif), drawn by code, both into the atlas and into one small texture
//   the rider's shader lays along the gear
// - the shader patch (patch): a cheap made-up sky reflected in metal, glass and polish, etching, inlay and ward light.
// No extra textures to load, no render passes, no lights, and a rider is still one draw call.
'use strict';
(() => {
const F = window.GEARFX = {};
const D = () => window.WWD;
const TAU = Math.PI * 2;

// material classes: the order is shared with assets/human-src/gearlib.py CLASSES
F.CLASSES = ['none', 'metal', 'wood', 'glass', 'leather', 'cloth', 'fur', 'gem'];
F.C = {}; F.CLASSES.forEach((k, i) => { F.C[k] = i; });
// quality 0..4 -> tier 1..5 (5 is Legendary: tier 4's materials and pieces, plus the glow)
F.tierOf = (v) => v ? Math.max(0, Math.min(4, v[4] | 0)) + 1 : 1;
F.familyOf = (v) => Math.max(0, D().MOTIFS.indexOf(D().motifOfVisual(v)));
// the class a painted pattern is (clothing pieces: the duster, robe, boot shafts, cuffs)
F.classOfPattern = (p) => /^(leather|suede|hide|tooled|oilskin)$/.test(p) ? F.C.leather : p === 'fur' ? F.C.fur : /^(metal|plate|rivet|scale)$/.test(p) ? F.C.metal : p === 'wood' ? F.C.wood : F.C.cloth;

// the stuff a duster is made of climbs with its tier: plain canvas, oilskin, then fine and rich leather.
// Greatcoats stay wool, buffalo coats fur and slickers oilskin at every tier.
F.coatTone = (v) => v[0] === 'buffalo' ? 'fur' : v[0] === 'greatcoat' ? 'wool' : v[0] === 'slicker' ? 'oilskin' : ['canvas', 'oilskin', 'leather', 'leather'][Math.min(4, F.tierOf(v)) - 1];

// ---------------- the tier palettes ----------------
F.METAL = [   // main: barrels, blades, plates. fit: buckles, caps, conchos, studs
  { name: 'dull pitted iron', main: '#67615b', fit: '#6e6052' },
  { name: 'blued steel', main: '#3e4c6c', fit: '#7b8496' },
  { name: 'nickel and brass', main: '#b4b6b0', fit: '#c29440' },
  { name: 'mirror silver and gold', main: '#dde4ee', fit: '#f0bc3c' },
];
F.WOOD = [ { name: 'grey pine', base: '#8d867a', grain: '#5f594f' }, { name: 'oiled oak', base: '#94602e', grain: '#5c3614' },
  { name: 'walnut', base: '#53301c', grain: '#24120a' }, { name: 'figured burl', base: '#8a461c', grain: '#2a0e04' } ];
F.GLASS = [ { name: 'cloudy green', tint: '#6f8a5c', k: 0.7 }, { name: 'bottle clear', tint: '#9fbfa0', k: 0.4 }, { name: 'clear', tint: '#d0e8e4', k: 0.18 }, { name: 'flawless', tint: '#f4fdff', k: 0.04 } ];
// inlay and ward colours per motif family (gear at tier 4, and ward ink at tier 3)
F.INK = { mesa: '#ff9a3c', windgrass: '#a8e070', marigold: '#ffb020', sweetgrass: '#50d8c0', ironlace: '#c890ff', cloud: '#60d0ff', knotwork: '#60e890', hexflower: '#ff6050',
  frost: '#a0e0ff', pomegranate: '#ff5878', stripweave: '#ffd040', quilt: '#ffe8a0' };
F.inkOf = (v) => F.INK[D().motifOfVisual(v)];

const hex = (h) => { const n = parseInt(String(h).slice(1, 7), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const css = (c) => 'rgb(' + c.map(v => Math.max(0, Math.min(255, Math.round(v)))).join(',') + ')';
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const mul = (a, k) => css(hex(a).map(v => v * k));
F.mix = mix;

// ---------------- swatches: one material at one tier, painted into a square of the atlas ----------------
// o: { cls (class index), tier 1..5, col (the item's colour), col2, fit (a metal quarter of fittings), tile (a pattern to lay over), seed }
F.paintQuarter = function (X, x, y, s, o) {
  const t = Math.min(4, o.tier) - 1, cls = F.CLASSES[o.cls] || 'none';
  let seed = (o.seed || 1) * 7919 + o.cls * 131 + o.tier;
  const r = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const u = s / 32;                                    // strokes are sized for a 32 px quarter
  X.save(); X.beginPath(); X.rect(x, y, s, s); X.clip();
  const fill = (c) => { X.fillStyle = c; X.fillRect(x, y, s, s); };
  const dots = (n, w, c, a) => { X.globalAlpha = a; X.fillStyle = c; for (let i = 0; i < n; i++) X.fillRect(x + r() * s, y + r() * s, w * u, w * u); X.globalAlpha = 1; };
  const band = (stops) => { const g = X.createLinearGradient(x, y, x + s * 0.35, y + s); for (const [p, c] of stops) g.addColorStop(p, c); fill(g); };
  if (cls === 'metal') {
    let base = o.base ? o.base[t] : o.fit ? F.METAL[t].fit : F.METAL[t].main;    // base: a metal of its own, per tier (brass, copper)
    if (o.col && !o.fit && !o.base && t < 2) base = mix(base, o.col, 0.18);
    if (t === 0) { fill(base); dots(46, 1.6, mul(base, 0.52), 0.75); dots(14, 2.4, '#7a4628', 0.5); dots(18, 1, mul(base, 1.35), 0.6); }
    else if (t === 1) { band([[0, mul(base, 1.15)], [0.4, mul(base, 0.8)], [0.62, mul(base, 1.3)], [1, mul(base, 0.75)]]); dots(20, 1, '#8a7aa0', 0.25); }
    else { const k = t === 2 ? 1 : 1.5; band([[0, mul(base, 1 + 0.18 * k)], [0.28, mul(base, 0.92)], [0.45, mul(base, 1 + 0.3 * k)], [0.58, mul(base, 1 - 0.3 * k)], [0.8, mul(base, 0.95)], [1, mul(base, 1 + 0.12 * k)]]); }
  } else if (cls === 'wood') {
    const W = F.WOOD[t], base = o.col && t > 0 ? mix(W.base, o.col, 0.2) : W.base;
    fill(base); X.strokeStyle = W.grain;
    const lines = t === 0 ? 7 : t === 1 ? 10 : 12;
    for (let i = 0; i < lines; i++) { const gy = y + (i + r() * 0.7) * s / lines, a = (t === 3 ? 4 : t === 2 ? 2.4 : 1) * u; X.globalAlpha = 0.35 + 0.12 * t; X.lineWidth = (t === 0 ? 0.8 : 0.6 + r() * 1.2) * u; X.beginPath(); X.moveTo(x, gy); X.bezierCurveTo(x + s * 0.33, gy + a, x + s * 0.66, gy - a, x + s, gy + (r() - 0.5) * a); X.stroke(); }
    X.globalAlpha = 1;
    if (t === 0) { X.fillStyle = W.grain; for (let i = 0; i < 2; i++) { X.beginPath(); X.ellipse(x + r() * s, y + r() * s, 2.2 * u, 1.3 * u, 0, 0, TAU); X.fill(); } }
    if (t === 1) dots(30, 1, '#d8a860', 0.5);
    if (t === 3) for (let i = 0; i < 9; i++) { const cx = x + r() * s, cy = y + r() * s, rr = (1.5 + r() * 3) * u; X.strokeStyle = W.grain; X.lineWidth = 0.9 * u; X.beginPath(); X.arc(cx, cy, rr, r() * TAU, r() * TAU + 4.4); X.stroke(); X.strokeStyle = '#e8a050'; X.globalAlpha = 0.7; X.beginPath(); X.arc(cx, cy, rr * 0.6, 0, 4); X.stroke(); X.globalAlpha = 1; X.fillStyle = W.grain; X.fillRect(cx - u * 0.7, cy - u * 0.7, u * 1.4, u * 1.4); }
  } else if (cls === 'glass' || cls === 'gem') {
    const G = F.GLASS[t], base = mix(o.col || '#e8e0d0', G.tint, cls === 'gem' ? G.k * 0.35 : G.k);
    fill(base);
    if (t === 0) { dots(30, 2, '#47573a', 0.5); dots(12, 2, '#b8c0a0', 0.4); }
    else if (t === 1) dots(10, 1.2, '#ffffff', 0.4);
    else { X.strokeStyle = '#ffffff'; X.globalAlpha = t === 3 ? 0.9 : 0.55; X.lineWidth = (t === 3 ? 2 : 1.4) * u; X.beginPath(); X.moveTo(x + s * 0.15, y + s * 0.75); X.lineTo(x + s * 0.5, y + s * 0.2); X.stroke(); X.globalAlpha = 1; }
  } else if (cls === 'leather' || cls === 'cloth' || cls === 'fur') {
    let base = o.col || '#6a4a30';
    base = t === 0 ? mix(base, '#8a8478', 0.3) : t === 3 ? mul(base, 0.92) : t === 2 ? mul(base, 0.96) : base;
    fill(base);
    if (o.tile) { X.fillStyle = X.createPattern(o.tile(base), 'repeat'); X.fillRect(x, y, s, s); }
    if (cls === 'fur') {
      const n = [46, 90, 150, 200][t];
      X.lineWidth = 0.8 * u;
      for (let i = 0; i < n; i++) { const px = x + r() * s, py = y + r() * s; X.strokeStyle = r() < 0.45 ? mul(base, 0.62) : mul(base, 1.2 + t * 0.14); X.globalAlpha = 0.6; X.beginPath(); X.moveTo(px, py); X.lineTo(px + (r() - 0.5) * 3 * u, py + (2 + t + r() * 3) * u); X.stroke(); }
      X.globalAlpha = 1;
    } else {
      if (t === 0) { dots(10, 4, mul(base, 0.7), 0.4); dots(16, 2, mul(base, 1.3), 0.45); if (cls === 'cloth') { X.fillStyle = mul(base, 0.8); X.globalAlpha = 0.7; X.fillRect(x + s * 0.55, y + s * 0.5, s * 0.3, s * 0.28); X.globalAlpha = 1; } }
      if (t >= 2) { X.fillStyle = t === 3 ? F.METAL[3].fit : mix(base, '#f0e0b0', 0.55); X.globalAlpha = 0.85; for (const ey of [0.07, 0.9]) for (let i = 0; i < 9; i++) X.fillRect(x + i * s / 9, y + s * ey, s / 16, Math.max(1, u * 0.9)); X.globalAlpha = 1; }
      if (cls === 'leather' && t > 0) { const g = X.createLinearGradient(x, y, x, y + s); g.addColorStop(0, 'rgba(255,230,190,' + (0.07 * t) + ')'); g.addColorStop(0.45, 'rgba(255,230,190,0)'); g.addColorStop(1, 'rgba(20,8,0,' + (0.08 * t) + ')'); fill(g); }
    }
  } else { fill(o.col || '#d8ccb0'); dots(14, 1, mul(o.col || '#d8ccb0', 0.8), 0.6); }
  X.restore();
};

// ---------------- the motif families ----------------
// All our own drawings, from plants, weather, sky and craft. Each: unit() the running ornament, ward() the warding
// medallion. Both draw in a -0.5..0.5 square with the current strokeStyle / fillStyle and lineWidth.
const P = (X, pts, close) => { X.beginPath(); pts.forEach((p, i) => i ? X.lineTo(p[0], p[1]) : X.moveTo(p[0], p[1])); if (close) X.closePath(); X.stroke(); };
const A = (X, x, y, r, a0, a1) => { X.beginPath(); X.arc(x, y, r, a0 || 0, a1 == null ? TAU : a1); X.stroke(); };
const Dt = (X, x, y, r) => { X.beginPath(); X.arc(x, y, r, 0, TAU); X.fill(); };
const leaf = (X, x, y, a, l, w) => { const c = Math.cos(a), s = Math.sin(a), mx = x + c * l / 2, my = y + s * l / 2; X.beginPath(); X.moveTo(x, y); X.quadraticCurveTo(mx - s * w, my + c * w, x + c * l, y + s * l); X.quadraticCurveTo(mx + s * w, my - c * w, x, y); X.stroke(); };
const petals = (X, n, r, w, a0) => { for (let i = 0; i < n; i++) leaf(X, 0, 0, (a0 || 0) + TAU * i / n, r, w); };
const around = (n, fn, a0) => { for (let i = 0; i < n; i++) { const a = (a0 || 0) + TAU * i / n; fn(Math.cos(a), Math.sin(a), a, i); } };
const FAM = {
  mesa: {   // stepped tablelands under a rayed half sun
    unit: (X) => { P(X, [[-0.5, 0.3], [-0.34, 0.3], [-0.34, 0.12], [-0.18, 0.12], [-0.18, -0.06], [0.18, -0.06], [0.18, 0.12], [0.34, 0.12], [0.34, 0.3], [0.5, 0.3]]); A(X, 0, -0.14, 0.13, Math.PI, TAU); for (let i = 0; i < 5; i++) { const a = Math.PI * (1.1 + i * 0.2); P(X, [[0.19 * Math.cos(a), -0.14 + 0.19 * Math.sin(a)], [0.3 * Math.cos(a), -0.14 + 0.3 * Math.sin(a)]]); } },
    ward: (X) => { A(X, 0, 0, 0.2); Dt(X, 0, 0, 0.07); around(12, (c, s, a, i) => P(X, [[c * 0.26, s * 0.26], [c * (i % 2 ? 0.34 : 0.46), s * (i % 2 ? 0.34 : 0.46)]])); },
  },
  windgrass: {   // bending grass, seed heads and ripples
    unit: (X) => { for (const [x, h] of [[-0.32, 0.5], [0.02, 0.62], [0.3, 0.44]]) { X.beginPath(); X.moveTo(x, 0.34); X.quadraticCurveTo(x, 0.34 - h * 0.7, x + 0.18, 0.34 - h); X.stroke(); leaf(X, x + 0.18, 0.34 - h, -0.6, 0.15, 0.06); leaf(X, x + 0.03, 0.34 - h * 0.5, -2.4, 0.14, 0.05); } P(X, [[-0.5, 0.36], [-0.25, 0.31], [0, 0.36], [0.25, 0.31], [0.5, 0.36]]); },
    ward: (X) => { for (const r of [0.16, 0.3, 0.44]) for (let k = 0; k < 3; k++) A(X, 0, 0, r, TAU * k / 3 + r * 4, TAU * k / 3 + r * 4 + 1.5); leaf(X, 0, 0.14, -Math.PI / 2, 0.3, 0.14); },
  },
  marigold: {   // many-petalled blossoms joined by scalloped swags
    unit: (X) => { petals(X, 10, 0.25, 0.09); Dt(X, 0, 0, 0.07); A(X, -0.5, -0.05, 0.2, 0.3, Math.PI / 2 + 0.3); A(X, 0.5, -0.05, 0.2, Math.PI / 2 - 0.3, Math.PI - 0.3); Dt(X, -0.38, 0.28, 0.045); Dt(X, 0.38, 0.28, 0.045); },
    ward: (X) => { petals(X, 8, 0.45, 0.13); petals(X, 8, 0.26, 0.09, TAU / 16); Dt(X, 0, 0, 0.09); around(8, (c, s) => Dt(X, c * 0.44, s * 0.44, 0.03), TAU / 16); },
  },
  sweetgrass: {   // coiled basket rows and tide waves
    unit: (X) => { X.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU * 2.2, r = 0.04 + 0.23 * i / 40; i ? X.lineTo(r * Math.cos(a), r * Math.sin(a)) : X.moveTo(r, 0); } X.stroke(); for (const sx of [-1, 1]) { A(X, sx * 0.4, 0.28, 0.1, Math.PI, TAU); A(X, sx * 0.4, -0.1, 0.1, 0, Math.PI); } },
    ward: (X) => { for (const r of [0.14, 0.27, 0.4]) A(X, 0, 0, r); around(24, (c, s, a, i) => { const r0 = i % 2 ? 0.14 : 0.27; P(X, [[c * r0, s * r0], [c * (r0 + 0.13), s * (r0 + 0.13)]]); }); Dt(X, 0, 0, 0.06); },
  },
  ironlace: {   // wrought-iron balcony scrolls
    unit: (X) => { for (const sx of [-1, 1]) { X.beginPath(); X.moveTo(0, 0.34); X.bezierCurveTo(sx * 0.5, 0.3, sx * 0.5, -0.36, sx * 0.2, -0.3); X.bezierCurveTo(sx * 0.02, -0.24, sx * 0.1, 0.02, sx * 0.24, -0.1); X.stroke(); Dt(X, sx * 0.24, -0.1, 0.045); } P(X, [[0, -0.4], [0, 0.4]]); Dt(X, 0, -0.4, 0.05); },
    ward: (X) => { around(4, (c, s, a) => { X.save(); X.rotate(a + Math.PI / 4); for (const sx of [-1, 1]) { X.beginPath(); X.moveTo(0, -0.08); X.bezierCurveTo(sx * 0.04, -0.4, sx * 0.3, -0.48, sx * 0.24, -0.3); X.bezierCurveTo(sx * 0.2, -0.22, sx * 0.1, -0.26, sx * 0.14, -0.32); X.stroke(); } X.restore(); }); A(X, 0, 0, 0.1); Dt(X, 0, 0, 0.04); },
  },
  cloud: {   // curling cloud banks over a square key fret
    unit: (X) => { A(X, -0.14, -0.02, 0.16, Math.PI * 0.6, Math.PI * 2.1); A(X, 0.1, -0.12, 0.14, Math.PI, TAU * 1.12); A(X, 0.22, 0.04, 0.1, -1.2, 2.2); A(X, -0.14, -0.02, 0.07, 0, 4.4); P(X, [[-0.5, 0.36], [-0.3, 0.36], [-0.3, 0.22], [-0.12, 0.22], [-0.12, 0.36], [0.14, 0.36], [0.14, 0.22], [0.32, 0.22], [0.32, 0.36], [0.5, 0.36]]); },
    ward: (X) => { P(X, [[0, -0.46], [0.46, 0], [0, 0.46], [-0.46, 0]], 1); around(4, (c, s, a) => { X.save(); X.rotate(a); A(X, 0, -0.2, 0.09, 0.5, TAU * 0.9); A(X, 0, -0.2, 0.035); X.restore(); }); A(X, 0, 0, 0.07); },
  },
  knotwork: {   // two cords plaited
    unit: (X) => { for (const p of [0, Math.PI]) { X.beginPath(); for (let i = 0; i <= 24; i++) { const x = -0.5 + i / 24, y = 0.24 * Math.sin((x + 0.5) * TAU + p); i ? X.lineTo(x, y) : X.moveTo(x, y); } X.stroke(); } Dt(X, -0.25, 0, 0.06); Dt(X, 0.25, 0, 0.06); A(X, -0.25, 0, 0.11, 0.6, 2.6); A(X, 0.25, 0, 0.11, 3.8, 5.8); },
    ward: (X) => { around(3, (c, s, a) => { X.save(); X.rotate(a); A(X, 0, -0.19, 0.24, Math.PI * 0.72, Math.PI * 2.28); X.restore(); }); A(X, 0, 0, 0.25); },
  },
  hexflower: {   // a six-petalled barn flower in a ring, rain drops between
    unit: (X) => { A(X, 0, 0, 0.32); petals(X, 6, 0.3, 0.11, -Math.PI / 2); Dt(X, -0.45, -0.22, 0.045); Dt(X, -0.45, 0.22, 0.045); Dt(X, 0.45, -0.22, 0.045); Dt(X, 0.45, 0.22, 0.045); },
    ward: (X) => { A(X, 0, 0, 0.46); A(X, 0, 0, 0.39); petals(X, 6, 0.36, 0.14, -Math.PI / 2); around(6, (c, s) => Dt(X, c * 0.24, s * 0.24, 0.035), 0); },
  },
  frost: {   // hoarfrost needles and a zigzag of ridges
    unit: (X) => { around(6, (c, s, a) => { P(X, [[0, 0], [c * 0.3, s * 0.3]]); P(X, [[c * 0.17 + Math.cos(a + 1) * 0.09, s * 0.17 + Math.sin(a + 1) * 0.09], [c * 0.17, s * 0.17], [c * 0.17 + Math.cos(a - 1) * 0.09, s * 0.17 + Math.sin(a - 1) * 0.09]]); }, -Math.PI / 2); P(X, [[-0.5, 0.28], [-0.4, 0.12], [-0.3, 0.28]]); P(X, [[0.3, 0.28], [0.4, 0.12], [0.5, 0.28]]); },
    ward: (X) => { around(8, (c, s, a) => { X.save(); X.rotate(a); P(X, [[0, -0.08], [0, -0.46]]); P(X, [[-0.08, -0.4], [0, -0.3], [0.08, -0.4]]); P(X, [[-0.05, -0.24], [0, -0.17], [0.05, -0.24]]); X.restore(); }); A(X, 0, 0, 0.08); },
  },
  pomegranate: {   // fruit and vine, paired leaves
    unit: (X) => { X.beginPath(); X.moveTo(-0.5, 0.1); X.bezierCurveTo(-0.25, -0.3, 0.25, 0.4, 0.5, 0.1); X.stroke(); A(X, -0.02, 0.2, 0.15); P(X, [[-0.08, 0.34], [-0.07, 0.43], [-0.02, 0.37], [0.03, 0.43], [0.04, 0.34]]); Dt(X, -0.06, 0.18, 0.03); Dt(X, 0.04, 0.17, 0.03); Dt(X, -0.01, 0.25, 0.03); leaf(X, -0.26, -0.06, -2.2, 0.2, 0.08); leaf(X, 0.24, 0.11, -0.9, 0.2, 0.08); },
    ward: (X) => { A(X, 0, 0.05, 0.2); P(X, [[-0.09, -0.14], [-0.11, -0.28], [-0.03, -0.2], [0, -0.3], [0.03, -0.2], [0.11, -0.28], [0.09, -0.14]]); around(3, (c, s) => Dt(X, c * 0.08, 0.05 + s * 0.08, 0.035), -Math.PI / 2); for (const sx of [-1, 1]) { A(X, 0, 0.05, 0.38, sx > 0 ? -1.1 : Math.PI * 0.55, sx > 0 ? Math.PI * 0.45 : Math.PI + 1.1); for (let i = 0; i < 4; i++) { const a = -0.8 + i * 0.6, x = sx * 0.38 * Math.cos(a), y = 0.05 + 0.38 * Math.sin(a); leaf(X, x, y, sx > 0 ? a - 0.5 : Math.PI - a + 0.5, 0.13, 0.05); } } },
  },
  stripweave: {   // narrow woven strips: stepped blocks and bars turning
    unit: (X) => { for (const y of [-0.24, -0.08]) P(X, [[-0.46, y], [-0.12, y]]); P(X, [[-0.46, 0.1], [-0.12, 0.1]]); P(X, [[-0.46, 0.26], [-0.12, 0.26]]); for (const x of [0.04, 0.2, 0.36]) P(X, [[x, -0.3], [x, 0.3]]); X.fillRect(0.08, -0.06, 0.08, 0.12); X.fillRect(-0.36, -0.03, 0.14, 0.08); },
    ward: (X) => { P(X, [[-0.42, -0.42], [0.42, -0.42], [0.42, 0.42], [-0.42, 0.42]], 1); for (let k = 0; k < 4; k++) { X.save(); X.rotate(k * Math.PI / 2); X.translate(-0.2, -0.2); if (k % 2) for (const d of [-0.1, 0, 0.1]) P(X, [[d, -0.14], [d, 0.14]]); else for (const d of [-0.1, 0, 0.1]) P(X, [[-0.14, d], [0.14, d]]); X.restore(); } X.fillRect(-0.06, -0.06, 0.12, 0.12); },
  },
  quilt: {   // pieced eight-point stars and wheat
    unit: (X) => { const pts = []; around(16, (c, s, a, i) => { const r = i % 2 ? 0.13 : 0.3; pts.push([c * r, s * r]); }); P(X, pts, 1); Dt(X, 0, 0, 0.05); for (const sx of [-1, 1]) { P(X, [[sx * 0.44, 0.32], [sx * 0.44, -0.3]]); for (let i = 0; i < 3; i++) { leaf(X, sx * 0.44, -0.24 + i * 0.16, -Math.PI / 2 - 0.8, 0.13, 0.04); leaf(X, sx * 0.44, -0.24 + i * 0.16, -Math.PI / 2 + 0.8, 0.13, 0.04); } } },
    ward: (X) => { const pts = []; around(16, (c, s, a, i) => { const r = i % 2 ? 0.2 : 0.46; pts.push([c * r, s * r]); }); P(X, pts, 1); P(X, [[-0.14, -0.14], [0.14, -0.14], [0.14, 0.14], [-0.14, 0.14]], 1); P(X, [[0, -0.2], [0.2, 0], [0, 0.2], [-0.2, 0]], 1); },
  },
};
// draw one family's ornament into the box x, y, w, h with the context's colours. kind:
//   'border' (tier 2), 'scroll' (tier 3), 'inlay' (tier 4): running bands along the box's width
//   'wardFaint' (tier 2), 'ward' (tier 3), 'wardFull' (tier 4): medallions along the box's width
F.motif = function (X, family, kind, x, y, w, h) {
  const M = FAM[family] || FAM.mesa;
  const at = (cx, cy, k, fn, lw) => { X.save(); X.translate(cx, cy); X.scale(k, k); X.lineWidth = lw / k; X.lineCap = 'round'; X.lineJoin = 'round'; fn(X); X.restore(); };
  const rule = (fy, lw) => X.fillRect(x, y + h * fy - lw / 2, w, lw);
  const n = Math.max(1, Math.round(w / h)), cw = w / n, L = Math.max(0.6, h / 20);
  X.save(); X.beginPath(); X.rect(x, y, w, h); X.clip();
  if (kind === 'border') { rule(0.15, L * 1.9); rule(0.85, L * 1.9); for (let i = 0; i < n * 3; i++) Dt(X, x + (i + 0.5) * w / (n * 3), y + h * 0.77, L * 0.8); }
  else if (kind === 'scroll') { rule(0.09, L); rule(0.91, L); for (let i = 0; i < n; i++) at(x + (i + 0.5) * cw, y + h / 2, Math.min(cw, h) * 0.72, M.unit, L * 1.2); }
  else if (kind === 'inlay') {
    for (const f of [0.06, 0.16, 0.84, 0.94]) rule(f, L * 0.8);
    for (let i = 0; i < n; i++) { at(x + (i + 0.5) * cw, y + h / 2, Math.min(cw, h) * 0.62, M.unit, L * 1.15); at(x + i * cw, y + h / 2, h * 0.28, M.ward, L * 0.7); if (i === n - 1) at(x + w, y + h / 2, h * 0.28, M.ward, L * 0.7); }
    for (let i = 0; i < n * 4; i++) Dt(X, x + (i + 0.5) * w / (n * 4), y + h * 0.11, L * 0.5), Dt(X, x + (i + 0.5) * w / (n * 4), y + h * 0.89, L * 0.5);
  } else {
    // medallions, spaced out: a ward is a mark in a place, not wallpaper
    const every = kind === 'wardFull' ? 2 : 4;
    for (let i = 0; i < n; i++) if (i % every === Math.floor(every / 2)) at(x + (i + 0.5) * cw, y + h / 2, Math.min(cw, h) * (kind === 'wardFull' ? 0.86 : 0.76), M.ward, L * (kind === 'wardFaint' ? 0.9 : 1.25));
    if (kind === 'wardFull') for (let i = 0; i < n; i += every) { Dt(X, x + i * cw + cw * 0.5, y + h * 0.5, L * 1.4); for (const d of [-0.22, 0, 0.22]) Dt(X, x + i * cw + cw * (0.5 + d), y + h * 0.5, L * 0.8); }
  }
  X.restore();
};

// one warding medallion, centred, w by h (the atlas's bands are not square in the world, so both are given)
F.medal = function (X, family, cx, cy, w, h, lw) {
  const M = FAM[family] || FAM.mesa; X.save(); X.translate(cx, cy); X.scale(w, h); X.lineWidth = lw / Math.sqrt(w * h); X.lineCap = 'round'; X.lineJoin = 'round'; M.ward(X); X.restore();
};

// ---------------- the motif texture: per family a row of etching (red border, green scrollwork, blue inlay) and a row
// of wards (red faint, green warding marks, blue full ward work) ----------------
const ROW = 64, WIDE = 512;
let motifTex = null;
F.motifCanvas = function () {
  const names = D().MOTIFS, cv = document.createElement('canvas'); cv.width = WIDE; cv.height = ROW * names.length * 2;
  const X = cv.getContext('2d');
  X.fillStyle = '#000'; X.fillRect(0, 0, cv.width, cv.height); X.globalCompositeOperation = 'lighter';
  names.forEach((f, i) => {
    [['border', 'scroll', 'inlay'], ['wardFaint', 'ward', 'wardFull']].forEach((kinds, j) => kinds.forEach((k, ch) => {
      X.fillStyle = X.strokeStyle = ['#ff0000', '#00ff00', '#0000ff'][ch];
      F.motif(X, f, k, 0, (i * 2 + j) * ROW + 2, WIDE, ROW - 4);
    }));
  });
  return cv;
};
function motifTexture() {
  if (motifTex) return motifTex;
  const T = THREE; motifTex = new T.CanvasTexture(F.motifCanvas());
  motifTex.flipY = false; motifTex.wrapS = T.RepeatWrapping; motifTex.anisotropy = 4; motifTex.generateMipmaps = true; motifTex.minFilter = T.LinearMipmapLinearFilter;
  return motifTex;
}

// ---------------- etching coordinates for a model's parts (worked out once, when the gear file is read) ----------------
// pos: the model's positions; parts: [nv, ntri, flags, ...]. Returns { euv, parts: [{ v0, nv, ni, cls, etch, mark, tier }] }.
// euv.x runs along the part's length in motif repeats, euv.y 0..1 across it. Round parts are folded, so no seam shows.
F.parts = function (pos, P) {
  const parts = [], euv = new Float32Array(pos.length / 3 * 2);
  let v0 = 0;
  for (let k = 0; k < P.length; k += 3) {
    const nv = P[k], b = P[k + 2], p = { v0, nv, ni: P[k + 1] * 3, cls: b & 7, etch: (b >> 3) & 1, mark: (b >> 4) & 1, tier: (b >> 5) + 1 };
    parts.push(p);
    if (p.etch || p.mark) {
      const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
      for (let i = v0; i < v0 + nv; i++) for (let c = 0; c < 3; c++) { const q = pos[i * 3 + c]; mn[c] = Math.min(mn[c], q); mx[c] = Math.max(mx[c], q); }
      const e = [0, 1, 2].map(c => Math.max(1e-4, mx[c] - mn[c])), mid = [0, 1, 2].map(c => (mn[c] + mx[c]) / 2);
      const [a, b2, c2] = [0, 1, 2].sort((i, j) => e[j] - e[i]);        // longest, middle, shortest
      for (let i = v0; i < v0 + nv; i++) {
        const q = (c) => pos[i * 3 + c] - mid[c];
        let u, v;
        if (e[b2] > 0.7 * e[a] && e[c2] < 0.35 * e[a]) {   // a disc or a flat ring (a shield, a rim): a band round its edge
          const o = [a, b2], rad = (i) => Math.hypot(pos[i * 3 + o[0]] - mid[o[0]], pos[i * 3 + o[1]] - mid[o[1]]);
          let r0 = 1e9, r1 = 0; for (let k2 = v0; k2 < v0 + nv; k2++) { const r = rad(k2); r0 = Math.min(r0, r); r1 = Math.max(r1, r); }
          const inner = Math.max(r0, r1 * 0.55), wide = Math.max(0.015, r1 - inner);   // the middle of a disc stays plain
          u = Math.abs(Math.atan2(q(o[0]), q(o[1]))) * (r1 + inner) / 2 / (wide * 8); v = (rad(i) - inner) / wide;
        } else if (e[c2] > 0.7 * e[a] || (e[b2] > 0.7 * e[a] && e[c2] < 0.6 * e[b2])) {   // a dome or squat drum: round its thin (or upright) axis
          const ax = e[c2] > 0.7 * e[a] ? 1 : c2, o = [0, 1, 2].filter(c => c !== ax);
          const rad = (e[o[0]] + e[o[1]]) / 4, h = Math.max(0.02, Math.min(e[ax], 0.09));
          u = Math.abs(Math.atan2(q(o[0]), q(o[1]))) * rad / (h * 8); v = (pos[i * 3 + ax] - mn[ax]) / e[ax];
        } else if (e[c2] > 0.6 * e[b2]) {       // a rod or barrel: round its length
          const half = Math.PI * (e[b2] + e[c2]) / 4;
          u = (pos[i * 3 + a] - mn[a]) / (Math.max(0.02, half) * 8); v = Math.abs(Math.atan2(q(b2), q(c2))) / Math.PI;
        } else {                                // flat: along it, and across
          u = (pos[i * 3 + a] - mn[a]) / (Math.max(0.02, Math.min(e[b2], 0.16)) * 8); v = (pos[i * 3 + b2] - mn[b2]) / e[b2];
        }
        euv[i * 2] = u; euv[i * 2 + 1] = v;
      }
    }
    v0 += nv;
  }
  return { euv, parts };
};

// ---------------- the shader ----------------
// adds to the rider's material: attributes gm (class, tier 0..5, family, etch | mark << 1) and euv
F.patch = function (sh) {
  sh.uniforms.uMotif = { value: motifTexture() };
  const rows = (D().MOTIFS.length * 2).toFixed(1);
  const ink = D().MOTIFS.map(f => 'vec3(' + hex(F.INK[f]).map(v => Math.pow(v / 255, 2.2).toFixed(4)).join(',') + ')');
  sh.vertexShader = 'attribute vec4 gm;\nattribute vec2 euv;\nvarying vec4 vGm;\nvarying vec2 vEuv;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGm = gm; vEuv = euv;');
  sh.fragmentShader = 'uniform sampler2D uMotif;\nvarying vec4 vGm;\nvarying vec2 vEuv;\nvec3 gearInk(int f){\n' + ink.map((c, i) => ' if (f == ' + i + ') return ' + c + ';').join('\n') + '\n return vec3(1.0);\n}\n' + sh.fragmentShader
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      int gCls = int(vGm.x + 0.5), gTier = int(vGm.y + 0.5), gFam = int(vGm.z + 0.5), gFl = int(vGm.w + 0.5);
      float gRef = 0.0, gSpec = 0.0, gPow = 8.0;
      vec3 gAlb = diffuseColor.rgb;
      {
        // sampled for every pixel, so the mip level is steady across part edges
        float gRow = float(gFam * 2), gV = 0.03 + 0.94 * clamp(vEuv.y, 0.0, 1.0);
        vec3 etch = texture2D(uMotif, vec2(vEuv.x, (gRow + gV) / ${rows})).rgb;
        vec3 ward = texture2D(uMotif, vec2(vEuv.x, (gRow + 1.0 + gV) / ${rows})).rgb;
        if (gTier > 0) {
          int t = min(gTier, 4);
          vec3 ink = gearInk(gFam);
          if (t >= 2 && (gFl & 1) == 1) {
            float e = t == 2 ? etch.r : t == 3 ? etch.g : etch.b;
            if (t < 4) gAlb = mix(gAlb, gAlb * 0.22, e * (t == 2 ? 0.8 : 0.95));     // cut lines, dark in the groove
            else gAlb = mix(gAlb * (1.0 - 0.3 * min(1.0, e * 2.0)), gCls == 1 ? vec3(0.80, 0.48, 0.10) : vec3(0.70, 0.72, 0.78), e * 0.85);   // gold in silver, silver in wood and hide
            if (gTier == 5) totalEmissiveRadiance += ink * e * 0.22;
          }
          if (t >= 2 && (gFl & 2) == 2) {
            float w = t == 2 ? ward.r : t == 3 ? ward.g : ward.b;
            if (t == 2) gAlb *= 1.0 - 0.3 * w;
            else {
              gAlb = mix(gAlb, ink * (t == 3 ? 0.55 : 1.0), w * 0.85);
              if (t == 4) totalEmissiveRadiance += ink * w * 0.55;                     // softly lit
              if (gTier == 5) totalEmissiveRadiance += ink * w * (0.75 + 0.35 * sin(uTime * 2.1 + vEuv.x * 9.0));
            }
          }
          if (gCls == 1) { gRef = t == 1 ? 0.05 : t == 2 ? 0.34 : t == 3 ? 0.60 : 0.90; gSpec = t == 1 ? 0.04 : t == 2 ? 0.30 : t == 3 ? 0.60 : 1.0; gPow = t == 1 ? 5.0 : t == 2 ? 22.0 : t == 3 ? 40.0 : 90.0; }
          else if (gCls == 2) { gSpec = t == 1 ? 0.0 : t == 2 ? 0.07 : t == 3 ? 0.16 : 0.32; gPow = 10.0 + float(t) * 10.0; }
          else if (gCls == 3 || gCls == 7) { gRef = t == 1 ? 0.04 : t == 2 ? 0.14 : t == 3 ? 0.28 : 0.45; gSpec = t == 1 ? 0.06 : t == 2 ? 0.35 : t == 3 ? 0.8 : 1.6; gPow = t == 1 ? 6.0 : t == 2 ? 24.0 : t == 3 ? 60.0 : 130.0; }
          else if (gCls == 4) { gSpec = t == 1 ? 0.0 : t == 2 ? 0.025 : t == 3 ? 0.07 : 0.13; gPow = 12.0; }
          else if (gCls == 5) { gSpec = t == 4 ? 0.04 : 0.0; gPow = 6.0; }
          else if (gCls == 6) { float fr = pow(1.0 - abs(vNw.z), 2.0); totalEmissiveRadiance += gAlb * fr * 0.12 * float(t - 1); }
          if (gTier == 5) totalEmissiveRadiance += ink * (pow(1.0 - abs(vNw.z), 3.0) * 0.45 + 0.012 + 0.01 * sin(uTime * 2.1));   // Legendary: a breath of light, most at the edges
        }
      }
      diffuseColor.rgb = gAlb * (1.0 - gRef * 0.7);`)
    .replace('#include <envmap_fragment>', `#include <envmap_fragment>
      {
        // buckles and buttons painted on the clothes: atlas alpha a little under 1 (human-paint.js shine)
        #ifdef USE_MAP
        float aS = sampledDiffuseColor.a;
        float shineM = gTier == 0 && aS > 0.6 ? clamp((0.985 - aS) * 5.0, 0.0, 1.0) : 0.0;
        #else
        float shineM = 0.0;
        #endif
        if (shineM > 0.0) { gRef = 0.7 * shineM; gSpec = 0.8 * shineM; gPow = 40.0; }
        if (gRef + gSpec > 0.0) {
          // a painted sky and ground to mirror: no environment map, no extra pass. Dimmed with the light on the surface.
          vec3 gN = normalize(vNw) * (gl_FrontFacing ? 1.0 : -1.0), gE = normalize(vViewPosition), gR = reflect(-gE, gN);
          float lit = clamp(dot(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, vec3(1.0)) / max(dot(diffuseColor.rgb, vec3(1.0)), 0.02), 0.25, 1.25);
          vec3 env = mix(vec3(0.10, 0.065, 0.045), vec3(0.62, 0.74, 1.0), smoothstep(-0.30, 0.25, gR.y));
          env = mix(env, vec3(0.16, 0.22, 0.38), smoothstep(0.18, 0.90, gR.y));                 // deeper overhead, so domes and barrels turn
          env += vec3(1.5, 1.2, 0.85) * exp(-pow((gR.y - 0.08) * 7.0, 2.0)) * 0.55;          // the bright horizon
          env *= 1.0 - 0.65 * exp(-pow((gR.y + 0.20) * 8.0, 2.0));                             // and the dark line under it
          float key = pow(max(dot(gR, normalize(vec3(-0.40, 0.55, 0.72))), 0.0), gPow);
          float fres = pow(1.0 - clamp(dot(gN, gE), 0.0, 1.0), 3.0);
          outgoingLight += (gAlb * env * gRef + (gAlb * 0.6 + 0.4) * key * gSpec + env * fres * gRef * 0.25) * lit;
        }
      }`);
};
})();
