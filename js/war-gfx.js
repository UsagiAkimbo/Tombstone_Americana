// SUNDOWN REACH - 0.59: drawing the Union's and the Confederacy's ground. Adams County (Gettysburg and the Diamond,
// the Seminary cupola, the Evergreen gatehouse and the Soldiers' National Monument on Cemetery Hill, guns and stone walls
// along Cemetery Ridge, the boulders of Devil's Den and Little Round Top, the Wheatfield and the Peach Orchard, the
// woods on Culp's Hill and Big Round Top, Camp Reynolds' tents and flag, Camp Letterman's hospital rows), Washington
// City (the Capitol and its dome on Jenkins Hill, the unfinished Monument with its derrick, the Smithsonian's red
// towers, elms on the Mall, the Potomac and the Long Bridge, Arlington's white stones), the Wilderness (second-growth
// thickets, the burning woods, the earthworks of the Mule Shoe, the Rapidan and Germanna Ford, Camp Ellwood) and Richmond
// (the Capitol temple and the Washington monument, the Tredegar Iron Works, the James with its rapids and Belle Isle,
// the canal, Hollywood Cemetery's stone pyramid). Same budget as every other region: one merged mesh for the
// buildings, one for the glowing windows and embers, instanced trees, rocks, tents and stones, no extra lights.
'use strict';
(() => {
const D = WWD, W = WWW;
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.rx || !G.rx.east || !G.rx.south) return;
const T = THREE, { placer, instancer, vcol } = G.rx;
const E = G.rx.east, Sx = G.rx.south, { roofAt, GABLE, CONE4, CONE8, HEMI, lamps, rails, ribbon, IRON, SLATE, WIN } = E;
const sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const TX = G.TEXSETS; if (TX) { TX.gettysburg = ['grass', 'redrock', 'leaf', 'road', 'mud']; TX.washington = ['grass', 'mud', 'leaf', 'road', 'cobble']; TX.wilderness = ['grass', 'redrock', 'leaf', 'road', 'mud']; TX.richmond = ['grass', 'redrock', 'leaf', 'road', 'cobble']; }
const K = G.rx.kinds;
const { Painted, tbox, rod, loc, barrel, crate, wheel, telegraph, fence, hash, STONE } = G.rx.kit;
const MARBLE = 0xece6da, MARBLE2 = 0xd8d2c4, SANDSTONE = 0x9a4a3a, BRICKR = 0x8a4a36, STUCCO = 0xd8ccb4, SOOT = 0x2a2624;

// ---------------- building kinds ----------------
// the Capitol: a long marble block with two wings, a columned portico and the new cast-iron dome on its drum
K.domecap = (F, c) => {
  const { L, Dp, h, v } = c, w = L * 0.36;
  F.box(0, h * 0.45, 0, w, h * 0.9, Dp * 0.8, MARBLE);
  for (const s of [-1, 1]) { F.box(s * (w / 2 + (L - w) / 4), h * 0.4, 0, (L - w) / 2, h * 0.8, Dp * 0.62, MARBLE); F.box(s * (w / 2 + (L - w) / 4), h * 0.81, 0, (L - w) / 2 + 0.4, 0.4, Dp * 0.62 + 0.4, MARBLE2); }
  for (let i = 0; i < 8; i++) F.cyl(-w / 2 + 1 + i * (w - 2) / 7, h * 0.36, v * 0.8 + 1.6, 0.45, h * 0.72, MARBLE, 8);
  F.box(0, h * 0.75, v * 0.8 + 1.6, w, 0.6, 3.6, MARBLE2); roofAt(F, GABLE, 0, h * 0.78, v * 0.8 + 1.6, w, 2.2, 3.6, MARBLE2);
  for (let i = 0; i < 18; i++) { const u = -L / 2 + 2 + i * (L - 4) / 17; if (Math.abs(u) < w / 2 + 1) continue; for (const yy of [h * 0.25, h * 0.55]) F.glow(u, yy, Dp * 0.31 + 0.05, 1.0, 1.8, 0.06, WIN); }
  const [X, Z] = F.P(0, 0), y = F.y + h * 0.9;
  c.b.cyl(X, y + 3.2, Z, w * 0.34, 6.4, MARBLE, 24);                                   // the drum
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; c.b.cyl(X + Math.cos(a) * w * 0.36, y + 3.2, Z + Math.sin(a) * w * 0.36, 0.28, 6.0, MARBLE2, 6); }
  c.b.cyl(X, y + 7.2, Z, w * 0.3, 1.6, MARBLE, 24);
  c.b.geo(HEMI, X, y + 8.0, Z, w * 0.3, w * 0.36, w * 0.3, 0xf2eee6);                // the dome
  c.b.cyl(X, y + 8.0 + w * 0.36 + 1.2, Z, 1.1, 2.6, MARBLE, 12); c.b.geo(HEMI, X, y + 8.0 + w * 0.36 + 2.5, Z, 1.2, 0.9, 1.2, 0xf2eee6);
  c.b.cyl(X, y + 8.0 + w * 0.36 + 4.2, Z, 0.35, 2.4, 0x6a7a6a, 6);                    // Freedom on top, green with weather
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; c.glow.box(X + Math.cos(a) * (w * 0.34 + 0.05), y + 3.4, Z + Math.sin(a) * (w * 0.34 + 0.05), 0.2, 2.2, 1.0, WIN, -a); }
  c.lamp(0, 3.2, v + 4);
};
// the Washington Monument as it stood in 1876: a marble stump a third of its height, a derrick and a shed on top
K.monstump = (F, c) => {
  const { L, h } = c, [X, Z] = F.P(0, 0), y = F.y;
  c.b.box(X, y + 0.8, Z, L + 6, 1.6, L + 6, 0xbab2a2);
  c.b.box(X, y + h / 2 + 1.6, Z, L, h, L, MARBLE); c.b.box(X, y + h * 0.35, Z, L + 0.06, 0.4, L + 0.06, 0xd0c8b8);
  c.b.box(X, y + h + 2.6, Z, L * 0.5, 2, L * 0.5, 0x6a5a48); c.b.box(X, y + h + 6, Z, 0.4, 7, 0.4, 0x4a3a2a); c.b.box(X + 2.5, y + h + 9, Z, 6, 0.3, 0.3, 0x4a3a2a, 0, 0, -0.3);
  for (let i = 0; i < 3; i++) c.b.box(X - L / 2 - 3 - i * 2.2, y + 0.9, Z + 3, 1.8, 1.0, 1.4, MARBLE2, i * 0.3);   // blocks waiting since 1854
};
// the Smithsonian: red sandstone, a nave between towers of every shape, a pointed spire
K.redcastle = (F, c) => {
  const { L, Dp, h, v } = c;
  F.box(0, h * 0.4, 0, L - 8, h * 0.8, Dp - 6, SANDSTONE); roofAt(F, GABLE, 0, h * 0.8, 0, L - 8, 3.4, Dp - 6, SLATE);
  for (const s of [-1, 1]) { F.box(s * (L / 2 - 4), h * 0.55, 0, 8, h * 1.1, Dp - 2, SANDSTONE); F.box(s * (L / 2 - 4), h * 1.12, 0, 8.4, 0.5, Dp - 1.6, 0x7a3a2c); }
  const tw = [[0, 2.3, 7, 'sq'], [-L / 4, 1.7, 5, 'oct'], [L / 6, 1.9, 6, 'spire']];
  for (const [u, s, ww, k] of tw) { const th = h * s; F.box(u, th / 2, v - 3, ww, th, ww, SANDSTONE); const [X, Z] = F.P(u, v - 3);
    if (k === 'spire') c.b.geo(CONE8, X, F.y + th + 4, Z, ww * 0.5, 8, ww * 0.5, SLATE); else if (k === 'oct') c.b.geo(CONE8, X, F.y + th + 1.5, Z, ww * 0.55, 3, ww * 0.55, SLATE);
    else for (const [a, bb] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) c.b.box(X + a * ww * 0.38, F.y + th + 0.8, Z + bb * ww * 0.38, 1, 1.6, 1, SANDSTONE); }
  const n = Math.floor((L - 10) / 3); for (let i = 0; i < n; i++) { const u = -L / 2 + 5 + (i + 0.5) * (L - 10) / n; F.glow(u, h * 0.35, v - 2.95, 0.8, 2.6, 0.06, WIN); F.glow(u, h * 0.35 + 1.6, v - 2.95, 0.4, 0.5, 0.06, WIN); }
  c.lamp(0, 3, v + 2);
};
// the Evergreen Cemetery gatehouse: a brick arch between two lodges, with the cemetery bell above
K.gatehouse = (F, c) => {
  const { L, Dp, h, v } = c, lw = L * 0.34;
  for (const s of [-1, 1]) { F.box(s * (L / 2 - lw / 2), h * 0.4, 0, lw, h * 0.8, Dp, BRICKR); roofAt(F, GABLE, s * (L / 2 - lw / 2), h * 0.8, 0, lw + 0.4, 1.4, Dp + 0.4, SLATE); F.glow(s * (L / 2 - lw / 2), h * 0.4, v + 0.06, 0.9, 1.6, 0.06, WIN); }
  F.box(0, h * 0.9, 0, L - 2 * lw + 0.2, h * 0.36, Dp, BRICKR); F.box(0, h * 1.12, 0, L - 2 * lw + 0.8, 0.4, Dp + 0.4, 0x6a3426);
  F.box(0, h * 1.32, 0, 1.6, 1.4, 1.6, BRICKR); roofAt(F, CONE4, 0, h * 1.4, 0, 2.2, 1.2, 2.2, SLATE);
};
// a temple: the Virginia Capitol, Jefferson's copy of the Maison Carree, stuccoed white with an Ionic portico
K.temple = (F, c) => {
  const { L, Dp, h, v } = c;
  F.box(0, 1.2, 0, L + 2, 2.4, Dp + 6, 0xc8c0b0);
  F.box(0, h / 2 + 2.4, -2, L, h, Dp - 4, STUCCO);
  for (let i = 0; i < 6; i++) F.cyl(-L / 2 + 2 + i * (L - 4) / 5, h / 2 + 2.4, v + 0.8, 0.7, h, MARBLE, 10);
  F.box(0, h + 2.8, v - 1.2, L + 0.6, 0.8, Dp + 1, MARBLE2); roofAt(F, GABLE, 0, h + 3.2, -1, L + 0.6, 5, Dp + 1.6, 0x7a7e84);
  for (let s = 0; s < 6; s++) F.box(0, 0.3 + s * 0.4, v + 4.6 - s * 0.5, L * 0.6, 0.4, 1.0, 0xc8c0b0);   // the steps up to the portico
  const n = Math.floor((Dp - 6) / 3.5); for (const su of [-1, 1]) for (let i = 0; i < n; i++) { const [X, Z] = F.P(su * (L / 2 + 0.05), -Dp / 2 + 4 + i * 3.5); c.glow.box(X, F.y + 2.4 + h * 0.45, Z, 0.08, 2.4, 1.0, WIN); }
  c.lamp(-L / 4, 3, v + 6); c.lamp(L / 4, 3, v + 6);
};
// the Tredegar Iron Works: brick rolling mills and foundry sheds, tall stacks, the glow of the furnaces at the doors
K.ironworks = (F, c) => {
  const { L, Dp, h, v } = c;
  const sheds = [[-L / 3, L / 3 - 1, Dp, h], [0, L / 3 - 1, Dp - 4, h * 1.2], [L / 3, L / 3 - 1, Dp, h * 0.9]];
  for (const [u, ww, dd, hh] of sheds) { F.box(u, hh / 2, 0, ww, hh, dd, BRICKR); roofAt(F, GABLE, u, hh, 0, ww + 0.4, 3.2, dd + 0.4, 0x3a3634);
    F.glow(u, 2.4, dd / 2 + 0.06, ww * 0.4, 4.4, 0.06, 0xff8030); F.box(u, 5.2, dd / 2 + 0.1, ww * 0.46, 0.4, 0.2, SOOT); }
  for (const u of [-L / 2 + 3, -L / 6, L / 6 + 2, L / 2 - 3]) { const [X, Z] = F.P(u, -Dp / 2 + 2); c.b.cyl(X, F.y + h + 6, Z, 1.2, h * 2 + 6, 0x6a3a2a, 10, 0.9); c.b.cyl(X, F.y + h * 2 + 9, Z, 1.4, 0.8, SOOT, 10); c.glow.box(X, F.y + h * 2 + 9.5, Z, 1.2, 0.2, 1.2, 0xff6020); }
  for (let i = 0; i < 6; i++) { const [X, Z] = F.P(-L / 2 + 4 + i * (L - 8) / 5, v + 6); c.b.box(X, F.y + 0.5, Z, 2.4, 1.0, 1.2, 0x3a3a3e, i * 0.4); }   // pig iron stacked in the yard
};
// a burnt ruin: broken brick walls and chimneys standing in the weeds
K.ruin = (F, c) => {
  const { r, L, Dp, h } = c, col = BRICKR;
  for (const [u, vv, lu, lv] of [[0, -Dp / 2, L, 0.6], [0, Dp / 2, L * 0.5, 0.6], [-L / 2, 0, 0.6, Dp], [L / 2, 0, 0.6, Dp * 0.6]]) {
    const n = Math.max(2, Math.round(Math.max(lu, lv) / 2.2));
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n - 0.5, hh = 0.8 + r() * h * 0.7; F.box(u + (lu > 1 ? t * lu : 0), hh / 2, vv + (lv > 1 ? t * lv : 0), lu > 1 ? lu / n + 0.05 : lu, hh, lv > 1 ? lv / n + 0.05 : lv, col); }
  }
  for (const s of [-1, 1]) F.box(s * L * 0.3, h * 0.65, -Dp / 2 + 1, 1.6, h * 1.3, 1.6, 0x7a3a2a);
};

// ---------------- shared pieces ----------------
const water = (col, spec, em, op) => new T.MeshPhongMaterial({ color: col, specular: spec, shininess: 60, emissive: em, transparent: true, opacity: op || 0.9 });
const tent = G.rx.georgia && G.rx.georgia.tent ? (b, hf, x, z, a, col, big) => G.rx.georgia.tent(b, hf, x, z, a, col || 0xe0d8c0, big)
  : (b, hf, x, z, a, col, big) => { const y = hf(x, z), s = big ? 1.8 : 1; b.geo(GABLE, x, y, z, 3.0 * s, 2.3 * s, 3.4 * s, col || 0xe0d8c0, a); };
const flagpole = (b, glow, hf, x, z, side) => {
  const y = hf(x, z); b.cyl(x, y + 7, z, 0.18, 14, 0xd8d0c0, 6, 0.09); b.cyl(x, y + 14.1, z, 0.22, 0.3, 0xc8a040, 6, 0.04); b.cyl(x, y + 0.25, z, 0.6, 0.5, 0x8a8478, 8, 0.45);
  for (const [dx, dz] of [[2.6, 2.6], [-2.6, 2.6], [0, -3.4]]) { rod(b, x, y + 9, z, x + dx, y + 0.05, z + dz, 0.04, 0x8a7a58); b.box(x + dx, y + 0.15, z + dz, 0.12, 0.32, 0.12, 0x5a4430); }
  if (side === 'union') { for (let i = 0; i < 7; i++) b.box(x + 2.2, y + 13.4 - i * 0.36, z, 4.2, 0.36, 0.06, i % 2 ? 0xf4efe2 : 0xc8302a); b.box(x + 1.2, y + 12.9, z + 0.02, 2.0, 1.4, 0.07, 0x24346e); }
  else { for (let i = 0; i < 3; i++) b.box(x + 2.2, y + 13.2 - i * 0.84, z, 4.2, 0.84, 0.06, i === 1 ? 0xf4efe2 : 0xb8302a); b.box(x + 1.2, y + 12.75, z + 0.02, 1.8, 1.7, 0.07, 0x2a3a7a); }
};
const cannon = (b, hf, x, z, a) => G.rx.kit.cannon(b, x, hf(x, z), z, a);
// a fieldstone wall: two courses of tumbled stones and a capstone
const wall = (b, hf, path, col) => { const base = new T.Color(col || 0x7a766c); for (let i = 1; i < path.length; i++) { const [x0, z0] = path[i - 1], [x1, z1] = path[i], L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), n = Math.ceil(L / 2), seg = L / n;
  for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = hf(x, z), tone = (q) => base.clone().multiplyScalar(0.8 + hash(x, q, z) * 0.45).getHex();
    b.box(x, y + 0.24, z, 0.95, 0.56, seg + 0.06, tone(1), a + (k % 2 ? 0.04 : -0.04));
    for (let q = 0; q < 2; q++) { const o = (q - 0.5) * seg * 0.5, hh = 0.36 + hash(x, q + 2, z) * 0.18; tbox(b, x + Math.sin(a) * o, y + 0.5 + hh / 2, z + Math.cos(a) * o, 0.68 + hash(z, q, x) * 0.2, hh, seg * 0.47, tone(q + 2), a, (hash(x, q + 4, z) - 0.5) * 0.3, (hash(z, q + 6, x) - 0.5) * 0.3); } } } };
const rocks = (group, hf, r, pts, col) => instancer(group)(new T.DodecahedronGeometry(1, 0), new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), pts, (o, p, c) => {
  const s = p[2] || 0.6 + r() * 1.6; o.position.set(p[0], hf(p[0], p[1]) + s * 0.3, p[1]); o.scale.set(s * (1 + r() * 0.5), s * (0.6 + r() * 0.5), s * (1 + r() * 0.4)); o.rotation.set(r(), r() * 6, r()); const v = 0.8 + r() * 0.3; c.set(col || 0x6a6660); c.multiplyScalar(v); });
const stones = (group, hf, r, pts, col) => { instancer(group)(STONE, new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }), pts, (o, p, c) => {
  o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); o.rotation.set((r() - 0.5) * 0.06, p[2] || 0, 0); const v = 0.92 + r() * 0.08; c.set(col || 0xe8e4dc); c.multiplyScalar(v); }); };
const shrubs = (group, hf, r, pts, cols) => instancer(group)(new T.IcosahedronGeometry(1, 0), vcol(G.windMatFor(0xffffff)), pts, (o, p, c) => {
  const s = 0.6 + r() * 0.9; o.position.set(p[0], hf(p[0], p[1]) + s * 0.3, p[1]); o.scale.set(s * 1.3, s * 0.8, s * 1.2); o.rotation.y = r() * 6; const k = cols[Math.floor(r() * cols.length)], v = 0.85 + r() * 0.3; c.setRGB(k[0] * v, k[1] * v, k[2] * v); });
const inStreet = (map, x, z, m) => (G.STREETS[map] || []).some(s => x > s.x0 - (m || 0) && x < s.x1 + (m || 0) && z > s.z0 - (m || 0) && z < s.z1 + (m || 0));
const roadD = (x, z, paths) => { let d = 1e9; for (const P of paths) d = Math.min(d, Sx.segD(x, z, P)); return d; };
const mix = (c, k, rr, gg, bb) => { c[0] = c[0] * (1 - k) + rr * k; c[1] = c[1] * (1 - k) + gg * k; c[2] = c[2] * (1 - k) + bb * k; };
const LEAF = [[0.34, 0.48, 0.2], [0.3, 0.43, 0.18], [0.38, 0.5, 0.22]];

// ================= Adams County =================
function gbCol(x, z, h, sl, c) {
  const k = [0.44, 0.52, 0.27], n = W.noise(x / 26, z / 26) * 0.05; k[0] += n; k[1] += n; k[2] += n * 0.5;
  mix(k, W.GB_WOODS(x, z) * 0.6, 0.3, 0.36, 0.2);
  const wh = W.GB_WHEAT, pc = W.GB_PEACH;
  if (Math.hypot(x - wh[0], z - wh[1]) < wh[2]) mix(k, 0.85, 0.72, 0.62, 0.32);
  else if ((Math.floor((x + 400) / 46) + Math.floor((z + 400) / 38)) % 4 === 0 && Math.abs(x) > 100 && z > -60) mix(k, 0.6, 0.66, 0.6, 0.32);
  if (Math.hypot(x - pc[0], z - pc[1]) < pc[2]) mix(k, 0.4, 0.5, 0.46, 0.28);
  const rock = sat((sl - 0.5) * 1.6 + (Math.hypot(x - W.GB_DEN[0], z - W.GB_DEN[1]) < 22 ? 0.6 : 0)); mix(k, rock, 0.48, 0.47, 0.44);
  if (Math.hypot(x - W.GB_CAMP[0], z - W.GB_CAMP[1]) < 26) mix(k, 0.7, 0.58, 0.5, 0.36);
  if (inStreet('gettysburg', x, z) || roadD(x, z, W.GB_ROADS) < 2.8) { k[0] = 0.6; k[1] = 0.5; k[2] = 0.36; }
  mix(k, sat((2.2 - h) / 1.4), 0.3, 0.32, 0.24);
  c.setRGB(k[0], k[1], k[2]);
}
function gbSplat(x, z, h, sl, o) {
  const road = inStreet('gettysburg', x, z, 1) ? 0.95 : 0.85 * sat((3.4 - roadD(x, z, W.GB_ROADS)) / 1.4);
  const rock = sat((sl - 0.45) * 2 + (Math.hypot(x - W.GB_DEN[0], z - W.GB_DEN[1]) < 22 ? 0.7 : 0) + (Math.hypot(x - W.GB_LRT[0], z - W.GB_LRT[1]) < 18 ? 0.4 : 0));
  const wh = W.GB_WHEAT, wheat = Math.hypot(x - wh[0], z - wh[1]) < wh[2] ? 0.9 : ((Math.floor((x + 400) / 46) + Math.floor((z + 400) / 38)) % 4 === 0 && Math.abs(x) > 100 && z > -60 ? 0.6 : 0);
  o[0] = rock * (1 - road); o[1] = sat(W.GB_WOODS(x, z) * 0.9) * (1 - road) * (1 - rock); o[2] = road; o[3] = wheat * (1 - road) * (1 - rock);
  return 0.95 + W.noise(x / 90, z / 90) * 0.1;
}
function buildGettysburg(group, R) {
  const hf = R.height, r = D.rng(1863), map = 'gettysburg', cx = W.GB_CREEK, CAMP = W.GB_CAMP, LT = W.GB_LETTERMAN, EV = W.GB_EVERGREEN, DEN = W.GB_DEN, LRT = W.GB_LRT, BRT = W.GB_BRT, CULP = W.GB_CULP;
  G.STREETS.gettysburg = R.streets; G.SPLAT.gettysburg = gbSplat; G.ROADS.gettysburg = W.GB_ROADS.flatMap(P => P.slice(1).map((p, i) => [P[i], p]));
  G.buildTerrainFor(hf, gbCol, group, R.buildings, 1e5, map);
  const b = new Painted(), glow = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) E.drawEast(B, b, glow, hf, r, lights, group);
  // Rock Creek and Plum Run
  const cp = []; for (let z = -330; z <= 330; z += 6) cp.push([cx(z), z]); ribbon(group, water(0x4a5a4a, 0x8a9a8a, 0x081008), cp, 4.2, () => W.GB_WATER.creek);
  const pp = []; for (let z = 150; z <= 330; z += 6) pp.push([W.GB_PLUM(z), z]); ribbon(group, water(0x4a5040, 0x8a9a8a, 0x081008), pp, 1.6, (x, z) => hf(x, z) + 0.15);
  // the York Pike bridge over Rock Creek, the railroad east to Hanover and the unfinished cut west of town
  { const z = -150, x = cx(z); for (let k = -4; k <= 4; k++) b.box(x + k * 1.4, 3.8, z, 1.4, 0.3, 8.5, 0x7a6a58); for (const s of [-1, 1]) b.box(x, 4.3, z + s * 4.1, 12, 0.8, 0.4, 0x8a8478); }
  rails(b, hf, [[-90, W.GB_RAIL_Z], [330, W.GB_RAIL_Z]], 1.5);
  for (let x = -330; x < -100; x += 3) { const z = W.GB_RAIL_Z, y = hf(x, z); for (const s of [-1, 1]) b.box(x, y + 1.6, z + s * 6, 3.1, 3.2, 2, 0x7a6a54); }
  // Camp Reynolds: rows of A-tents, the flag, the drill field's stacked muskets; Camp Letterman's hospital rows
  for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) tent(b, hf, CAMP[0] - 22 + j * 7.4, CAMP[1] + 18 + i * 7, 0, 0xe4dcc4);
  flagpole(b, glow, hf, CAMP[0], CAMP[1] - 8, 'union');
  for (let k = 0; k < 6; k++) { const x = CAMP[0] - 12 + k * 5, z = CAMP[1] + 4, y = hf(x, z); for (let a = 0; a < 3; a++) b.box(x + Math.cos(a * 2.1) * 0.3, y + 1.0, z + Math.sin(a * 2.1) * 0.3, 0.08, 2.1, 0.08, 0x4a3a2a, 0, Math.cos(a * 2.1) * 0.25, Math.sin(a * 2.1) * 0.25); }
  for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) tent(b, hf, LT[0] - 24 + j * 12, LT[1] + 2 + i * 10, Math.PI / 2, 0xece6d4, true);
  { const [X, Z] = [LT[0] + 16, LT[1] - 12], y = hf(X, Z); b.box(X, y + 2.2, Z, 1.6, 4.4, 1.6, 0x3a3634); b.cyl(X, y + 5.6, Z, 1.2, 0.5, 0x8a6a3a, 12); for (let i = 0; i < 8; i++) b.cyl(X, y + 4.6 + i * 0.12, Z, 1.0, 0.06, 0xc87a3a, 12); b.geo(new T.TorusGeometry(1, 0.35, 6, 14), X, y + 6.4, Z, 1, 1, 1, 0xd0d4dc); glow.box(X, y + 6.4, Z, 0.5, 0.5, 0.5, 0x90e8ff); }
  // Cemetery Hill: the Soldiers' National Monument in its half circle of stones, the Evergreen graves
  { const x = EV[0] + 4, z = EV[1] + 30, y = hf(x, z); b.box(x, y + 1, z, 5, 2, 5, 0xd8d2c4); b.box(x, y + 4.5, z, 2.6, 5, 2.6, MARBLE); b.cyl(x, y + 10, z, 0.9, 6, MARBLE, 10); b.box(x, y + 13.6, z, 0.8, 1.6, 0.6, 0xe8e4da); b.box(x, y + 2.15, z, 5.6, 0.3, 5.6, 0xece6da); b.box(x, y + 7.15, z, 3.2, 0.34, 3.2, 0xece6da); b.box(x, y + 13.1, z, 2.0, 0.3, 2.0, 0xece6da); b.box(x, y + 14.65, z, 0.44, 0.46, 0.44, 0xe8e4da);
    rod(b, x + 0.45, y + 14.2, z, x + 1.0, y + 15.3, z, 0.18, 0xe8e4da); b.geo(HEMI, x + 1.0, y + 15.3, z, 0.4, 0.14, 0.4, 0x6a7a5a);
    for (const [dx, dz] of [[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]]) { b.box(x + dx, y + 2.9, z + dz, 0.8, 1.2, 0.8, 0xd8d2c4); b.box(x + dx, y + 3.8, z + dz, 0.5, 0.7, 0.4, 0xb8b2a6); b.box(x + dx, y + 4.3, z + dz, 0.3, 0.32, 0.3, 0xb8b2a6); }
    const st = []; for (let ring = 0; ring < 5; ring++) for (let i = 0; i < 22; i++) { const a = Math.PI * (i / 21) + Math.PI, rr = 8 + ring * 2.4; st.push([x + Math.cos(a) * rr, z + Math.sin(a) * rr * -1, -a + Math.PI / 2]); } stones(group, hf, r, st);
    const ev = []; for (let i = 0; i < 70; i++) { const px = EV[0] - 18 + r() * 36, pz = EV[1] + 6 + r() * 20; if (!W.blocked(px, pz, 1, map) && Math.hypot(px - x, pz - z) > 14) ev.push([px, pz, r() * 0.3]); } stones(group, hf, r, ev, 0xb8b4aa); }
  // guns along Cemetery Ridge behind the stone wall and the Angle; guns on Little Round Top and Seminary Ridge
  wall(b, hf, [[2, -20], [10, 40], [14, 80], [-2, 90], [6, 150]]);
  for (let z = -10; z < 150; z += 16) cannon(b, hf, 22 + (z % 32 ? 2 : -2), z, Math.PI / 2);
  for (const [x, z] of [[LRT[0] - 10, LRT[1] - 6], [LRT[0] - 4, LRT[1] - 14], [LRT[0] - 14, LRT[1] + 4]]) cannon(b, hf, x, z, Math.PI / 2);
  for (let z = -100; z < 120; z += 30) cannon(b, hf, -110, z, -Math.PI / 2);
  // the stone walls and worm fences of the farms
  wall(b, hf, [[-170, 30], [-90, 34], [-60, 70]]); wall(b, hf, [[-90, 130], [-40, 132], [-20, 180]]);
  // Devil's Den, Little Round Top and Big Round Top: diabase boulders
  const bould = []; for (let i = 0; i < 90; i++) { const a = r() * 6.28, d = r() * 22; bould.push([DEN[0] + Math.cos(a) * d, DEN[1] + Math.sin(a) * d, 1.2 + r() * 2.6]); }
  for (let i = 0; i < 60; i++) { const a = r() * 6.28, d = r() * 20; bould.push([LRT[0] + Math.cos(a) * d, LRT[1] + Math.sin(a) * d, 0.8 + r() * 1.6]); }
  for (let i = 0; i < 60; i++) { const a = r() * 6.28, d = r() * 32; bould.push([BRT[0] + Math.cos(a) * d, BRT[1] + Math.sin(a) * d, 0.7 + r() * 1.4]); }
  for (let i = 0; i < 40; i++) { const a = r() * 6.28, d = r() * 30; bould.push([CULP[0] + Math.cos(a) * d, CULP[1] + Math.sin(a) * d, 0.6 + r() * 1.4]); }
  rocks(group, hf, r, bould.filter(p => !W.blocked(p[0], p[1], 2, map)), 0x5e5c58);
  // the photographer's wagon tipped among the rocks, and a sharpshooter's stone wall in the den
  { const x = DEN[0] + 22, z = DEN[1] - 30, y = hf(x, z); b.box(x, y + 1.2, z, 2.2, 1.6, 3.6, 0x2a2a2a, 0.6, 0.3); b.box(x, y + 2.1, z, 2.4, 0.2, 3.8, 0xd8d0b8, 0.6, 0.3); wheel(b, x + 1.4, y + 0.6, z - 1, 0.7, 0.6, 0x5a3a24); wheel(b, x - 0.5, y + 0.6, z + 1.3, 0.7, 0.6, 0x5a3a24); tbox(b, x + 2.2, y + 0.12, z + 1.5, 1.2, 0.14, 1.2, 0x4a3626, 1.3); crate(b, x + 2.4, y + 0.3, z - 0.4, 0.7, 0.5, 0.6, 0x8a6a40, 0.9); }
  wall(b, hf, [[DEN[0] + 2, DEN[1] + 6], [DEN[0] + 8, DEN[1] + 8]], 0x6a6660);
  // the town: lamps round the Diamond, a hitching rail
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  const lp = []; for (const [x, z] of [[-14, -162], [14, -162], [-14, -134], [14, -134]]) lp.push([x, z]); for (let x = -86; x <= 86; x += 24) lp.push([x, -138.5]); lp.push([CAMP[0] - 4, CAMP[1] - 10], [LT[0], LT[1] - 8]);
  lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.6, map)));
  // woods: Culp's Hill and Big Round Top thick with oak and hickory, a strip of trees on Seminary Ridge, the Peach Orchard in rows
  const place = placer(r, hf, map), free = (x, z) => !W.blocked(x, z, 2, map) && !inStreet(map, x, z, 3) && roadD(x, z, W.GB_ROADS) > 4 && Math.abs(x - cx(z)) > 6 && hf(x, z) > 2.5;
  const oaks = place(1100, (x, z) => free(x, z) && r() < W.GB_WOODS(x, z) * 0.95 + 0.04 && Math.abs(x) + Math.abs(z + 150) > 110 && Math.hypot(x - CAMP[0], z - CAMP[1]) > 40 && Math.hypot(x - DEN[0], z - DEN[1]) > 20 && Math.hypot(x - W.GB_WHEAT[0], z - W.GB_WHEAT[1]) > W.GB_WHEAT[2]);
  E.scatterTrees(group, hf, r, map, oaks, 'oak', false);
  const town = []; for (let i = 0; i < 60; i++) { const x = -90 + r() * 180, z = -230 + r() * 130; if (free(x, z)) town.push([x, z]); } E.scatterTrees(group, hf, r, map, town, 'elm');
  const peach = []; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const x = W.GB_PEACH[0] + i * 6.5 + (j % 2) * 3, z = W.GB_PEACH[1] + j * 6.5; if (free(x, z)) peach.push([x, z]); }
  shrubs(group, hf, r, peach.map(p => [p[0], p[1]]), [[0.36, 0.5, 0.22], [0.42, 0.52, 0.24], [0.66, 0.5, 0.4]]);
  shrubs(group, hf, r, place(500, (x, z) => free(x, z) && r() < 0.25 + W.GB_WOODS(x, z) * 0.6), [[0.32, 0.44, 0.2], [0.38, 0.46, 0.22], [0.44, 0.44, 0.2]]);
}

// ================= Washington City =================
function dcCol(x, z, h, sl, c) {
  const k = [0.42, 0.52, 0.27], n = W.noise(x / 22, z / 22) * 0.05; k[0] += n; k[1] += n; k[2] += n * 0.5;
  if (z > 0 && z < 80 && x > -180 && x < 210) mix(k, 0.5, 0.42, 0.56, 0.26);
  if (x < -230 && z > -40) mix(k, 0.5, 0.4, 0.38, 0.26);
  const sq = W.DC_SQUARE; if (x > sq[0] && x < sq[1] && z > sq[2] && z < sq[3]) mix(k, 0.5, 0.36, 0.5, 0.24);
  if (inStreet('washington', x, z)) { const av = z > -56 && z < -40; k[0] = av ? 0.56 : 0.58; k[1] = av ? 0.54 : 0.48; k[2] = av ? 0.5 : 0.36; }
  mix(k, sat((1.6 - h) / 1.4), 0.32, 0.3, 0.22);
  c.setRGB(k[0], k[1], k[2]);
}
function dcSplat(x, z, h, sl, o) {
  const st = inStreet('washington', x, z, 1), av = st && ((z > -58 && z < -38) || (x > W.DC_BRIDGE[0] && x < W.DC_BRIDGE[1]));
  const marsh = sat((x < -230 && z > -40 ? 0.7 : 0) + sat((1.8 - h) / 1.2));
  const sq = W.DC_SQUARE, park = (x > sq[0] && x < sq[1] && z > sq[2] && z < sq[3]) || Math.hypot(x - W.DC_ARL[0], z - W.DC_ARL[1]) < W.DC_ARL[2] ? 0.6 : 0;
  o[0] = marsh * (st ? 0 : 1); o[1] = park * (st ? 0 : 1); o[2] = st && !av ? 0.9 : 0; o[3] = av ? 0.95 : 0;
  return 0.95 + W.noise(x / 90, z / 90) * 0.1;
}
function buildWashington(group, R) {
  const hf = R.height, r = D.rng(1876), map = 'washington', pz = W.DC_RIVER, BR = W.DC_BRIDGE, ARL = W.DC_ARL, CAP = W.DC_CAP, MON = W.DC_MON;
  G.STREETS.washington = W.DC_STREETS; G.SPLAT.washington = dcSplat; G.ROADS.washington = [];
  G.buildTerrainFor(hf, dcCol, group, R.buildings, 1e5, map);
  const b = new Painted(), glow = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) E.drawEast(B, b, glow, hf, r, lights, group);
  const rp = []; for (let x = -340; x <= 340; x += 6) rp.push([x, pz(x)]); ribbon(group, water(0x5a6a6a, 0x9aaaaa, 0x0a1010), rp, 25, () => W.DC_WATER.river);
  // the Long Bridge on its piers, the railroad running over it to Virginia
  { const x0 = (BR[0] + BR[1]) / 2; for (let z = 150; z < 290; z += 2.2) b.box(x0, Math.max(hf(x0, z), 1) + 0.15 + 3.6 * 0, z, BR[1] - BR[0], 0.3, 2.2, 0x6a5a48); for (let z = 160; z < 280; z += 12) b.box(x0, -1.5, z, BR[1] - BR[0] - 2, 6, 1.2, 0x7a7466);
    for (const s of [-1, 1]) for (let z = 150; z < 290; z += 3) b.box(x0 + s * (BR[1] - BR[0]) / 2, Math.max(hf(x0, z), 1) + 0.9, z, 0.2, 1.2, 0.2, 0x4a3a2a); }
  rails(b, hf, [[116, -26], [-145, -26], [-145, 330]], 1.5);
  // the Capitol grounds: walks, a fountain, a grand stair down the west front; the Monument grounds
  { const y = hf(CAP[0] - 36, CAP[1]); for (let s = 0; s < 10; s++) b.box(CAP[0] - 26 - s * 1.2, y + 4 - s * 0.45, CAP[1], 1.2, 0.5, 20, 0xd8d0c0); }
  // Lafayette Square: the bronze Jackson on his rearing horse
  { const sq = W.DC_SQUARE, x = (sq[0] + sq[1]) / 2, z = (sq[2] + sq[3]) / 2, y = hf(x, z); b.box(x, y + 1.2, z, 4, 2.4, 6, 0xd8d0c0); b.box(x, y + 3.6, z, 1.2, 1.8, 3.6, 0x4a5a4a, 0, 0.5); b.box(x, y + 5.0, z - 0.4, 0.6, 1.6, 0.6, 0x4a5a4a); }
  // the Mall: a gravel walk, the old canal's stone banks
  for (let x = -170; x < 205; x += 4) b.box(x, hf(x, 18) + 0.05, 18, 4, 0.1, 2.4, 0xc8bca0);
  // Arlington: rows of white headstones on the hill, the old mansion's portico above them
  const st = []; for (let i = 0; i < 26; i++) for (let j = 0; j < 14; j++) { const x = ARL[0] - 36 + i * 2.8 + (j % 2) * 1.4, z = ARL[1] - 6 + j * 3; if (Math.hypot(x - ARL[0], z - ARL[1]) < ARL[2] && !W.blocked(x, z, 0.8, map)) st.push([x, z, 0]); }
  stones(group, hf, r, st);
  // the Navy Yard: a gun park and the anchor chain; the gasworks' holders in Foggy Bottom
  for (let k = 0; k < 8; k++) cannon(b, hf, 236 + k * 6, 170, 0);
  for (const [x, z] of [[-284, 20], [-252, 26]]) { const y = hf(x, z); b.cyl(x, y + 5, z, 9, 10, 0x5a5a5e, 20); b.cyl(x, y + 10.2, z, 9.2, 0.4, 0x3a3a3e, 20); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; b.box(x + Math.cos(a) * 9.4, y + 6, z + Math.sin(a) * 9.4, 0.4, 12, 0.4, IRON); } }
  // boats on the Potomac
  E.ship(b, 40, pz(40) + 4, Math.PI / 2, W.DC_WATER.river, 'steamer'); E.ship(b, 230, pz(230), Math.PI / 2 + 0.2, W.DC_WATER.river);
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  // gas lamps on the Avenue and along the Mall
  const lp = []; for (let x = -190; x <= 220; x += 18) lp.push([x, -55.5], [x, -40.5]); for (let x = -170; x <= 200; x += 24) lp.push([x, 15.5]);
  lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.6, map)));
  // elms down the Mall and the avenues, oaks at Arlington, willows on the flats
  const place = placer(r, hf, map), land = (x, z) => z - pz(x) < -26 || z - pz(x) > 26, free = (x, z) => !W.blocked(x, z, 1.8, map) && !inStreet(map, x, z, 1.5) && land(x, z) && hf(x, z) > 1.4;
  const elms = []; for (const z of [24, 70]) for (let x = -172; x < 205; x += 9) if (free(x, z)) elms.push([x + (r() - 0.5) * 2, z + (r() - 0.5) * 2]);
  for (let i = 0; i < 140; i++) { const x = -170 + r() * 370, z = 26 + r() * 40; if (free(x, z) && Math.hypot(x - MON[0], z - MON[1]) > 14 && r() < 0.5) elms.push([x, z]); }
  const sq = W.DC_SQUARE; for (let i = 0; i < 26; i++) { const x = sq[0] + 3 + r() * (sq[1] - sq[0] - 6), z = sq[2] + 3 + r() * (sq[3] - sq[2] - 6); if (free(x, z)) elms.push([x, z]); }
  for (let i = 0; i < 80; i++) { const x = CAP[0] - 20 + r() * 80, z = CAP[1] - 50 + r() * 100; if (free(x, z) && Math.hypot(x - CAP[0], z - CAP[1]) > 26) elms.push([x, z]); }
  E.scatterTrees(group, hf, r, map, elms, 'elm');
  E.scatterTrees(group, hf, r, map, place(260, (x, z) => free(x, z) && (z - pz(x) > 26 || x < -230 || (x > 210 && z > 70)) && !(Math.hypot(x - ARL[0], z - ARL[1]) < ARL[2] && Math.abs(x - ARL[0]) < 38)), 'oak', true);
}

// ================= the Wilderness =================
const WD_ROADS = () => [W.WD_TURNPIKE, W.WD_PLANK, W.WD_BROCK, W.WD_GERMANNA];
function wdCol(x, z, h, sl, c) {
  const k = [0.36, 0.42, 0.22], n = W.noise(x / 20, z / 20) * 0.05; k[0] += n; k[1] += n; k[2] += n * 0.5;
  const op = W.WD_OPEN(x, z); mix(k, op, 0.48, 0.5, 0.28);
  const B = W.WD_BURN, burn = sat((B[2] - Math.hypot(x - B[0], z - B[1])) / 22) * (1 - op); mix(k, burn * 0.85, 0.2, 0.18, 0.16);
  const A = W.WD_ANGLE; if (Math.hypot(x - A[0], z - A[1]) < 34) mix(k, 0.5, 0.52, 0.36, 0.26);
  if (inStreet('wilderness', x, z) || roadD(x, z, WD_ROADS()) < 2.6) { k[0] = 0.6; k[1] = 0.44; k[2] = 0.3; }
  mix(k, sat((2.0 - h) / 1.4), 0.3, 0.3, 0.22);
  c.setRGB(k[0], k[1], k[2]);
}
function wdSplat(x, z, h, sl, o) {
  const road = inStreet('wilderness', x, z, 1) ? 0.95 : 0.85 * sat((3.2 - roadD(x, z, WD_ROADS())) / 1.4), op = W.WD_OPEN(x, z), B = W.WD_BURN, A = W.WD_ANGLE;
  const burn = sat((B[2] - Math.hypot(x - B[0], z - B[1])) / 20) * (1 - op);
  const clay = sat((Math.hypot(x - A[0], z - A[1]) < 34 ? 0.7 : 0) + sat((sl - 0.55) * 2));
  o[0] = clay * (1 - road); o[1] = (1 - op) * (1 - burn) * (1 - road) * 0.9; o[2] = road; o[3] = burn * (1 - road);
  return 0.92 + W.noise(x / 90, z / 90) * 0.1;
}
function buildWilderness(group, R) {
  const hf = R.height, r = D.rng(1864), map = 'wilderness', rz = W.WD_RAPIDAN, CAMP = W.WD_CAMP, A = W.WD_ANGLE, B = W.WD_BURN, SP = W.WD_SPOTSY;
  G.STREETS.wilderness = R.streets; G.SPLAT.wilderness = wdSplat; G.ROADS.wilderness = WD_ROADS().flatMap(P => P.slice(1).map((p, i) => [P[i], p]));
  G.buildTerrainFor(hf, wdCol, group, R.buildings, 1e5, map);
  const b = new Painted(), glow = new G.Builder(), lights = { n: 0 };
  for (const Bd of R.buildings) E.drawEast(Bd, b, glow, hf, r, lights, group);
  const rp = []; for (let x = -340; x <= 340; x += 6) rp.push([x, rz(x)]); ribbon(group, water(0x5a5038, 0x9a9a88, 0x100c06), rp, 20, () => W.WD_WATER.river);
  const runp = []; for (let z = rz(0) + 10; z <= -60; z += 5) runp.push([W.WD_RUN(z), z]); ribbon(group, water(0x4a4a34, 0x8a8a7a, 0x0a0a06), runp, 2.2, (x, z) => hf(x, z) + 0.2);
  // Germanna Ford: a line of stepping stones and a ferry flat drawn up on the bank
  for (let k = 0; k < 9; k++) { const x = W.WD_FORD + (k % 2 ? 1.2 : -1.2), z = rz(W.WD_FORD) - 16 + k * 4; b.cyl(x, W.WD_WATER.river - 0.2, z, 0.9, 0.6, 0x6a6458, 7); }
  // Camp Ellwood: tents, the flag, the parade; Spotsylvania's depot and the narrow-gauge east
  for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) tent(b, hf, CAMP[0] - 22 + j * 7.4, CAMP[1] + 18 + i * 7, 0, 0xd8ccae);
  flagpole(b, glow, hf, CAMP[0], CAMP[1] - 8, 'confed');
  rails(b, hf, [[SP[0] + 40, W.WD_RAIL_Z], [330, W.WD_RAIL_Z]], 1.1);
  // the Mule Shoe: zigzag earthworks with log revetments, traverses and the stump of the oak the bullets cut down
  const works = [[A[0] - 36, A[1] + 30], [A[0] - 18, A[1] - 6], [A[0], A[1] - 26], [A[0] + 18, A[1] - 6], [A[0] + 36, A[1] + 30]];
  for (let i = 1; i < works.length; i++) { const [x0, z0] = works[i - 1], [x1, z1] = works[i], L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), n = Math.ceil(L / 3);
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = hf(x, z); b.box(x, y + 0.7, z, 3.6, 1.6, 3.2, 0x7a4a30, a); b.box(x + Math.cos(a) * 1.6, y + 1.1, z - Math.sin(a) * 1.6, 0.4, 1.4, 3.2, 0x5a4430, a);
      if (k % 3 === 0) b.box(x - Math.cos(a) * 2.5, y + 0.6, z + Math.sin(a) * 2.5, 3.2, 1.2, 1.2, 0x7a4a30, a + Math.PI / 2); } }
  { const y = hf(A[0] - 6, A[1] + 4); barrel(b, A[0] - 6, y + 0.8, A[1] + 4, 0.9, 1.6, 0x6e5034); }
  // Chancellorsville and the tavern are ruins; chimneys stand alone in the thickets where farms burned
  for (const [x, z] of [[-90, 120], [190, -150], [-230, -20], [80, 120], [-200, 180]]) { const y = hf(x, z); b.box(x, y + 3.2, z, 1.8, 6.4, 1.6, 0x7a3a2a); b.box(x, y + 6.6, z, 1.2, 0.5, 1.0, 0x6a3020); b.box(x, y + 0.9, z, 2.8, 1.8, 1.9, 0x6a362a); b.box(x, y + 0.7, z + 0.96, 1.2, 1.2, 0.06, 0x140c08); b.box(x, y + 1.45, z + 1.0, 1.7, 0.22, 0.16, 0x8a8478);
    for (let i = 0; i < 4; i++) tbox(b, x + (i % 2 ? 1 : -1) * (1.7 + i * 0.3), y + 0.16, z + (i < 2 ? 0.7 : -0.6), 0.7, 0.32, 0.42, 0x8a4430, i * 1.3, 0.2); tbox(b, x + 0.45, y + 7.05, z, 0.5, 0.5, 1.0, 0x6a3020, 0, 0, 0.2); }
  // the burning woods: charred snags, glowing embers in the leaf litter that never go out
  const snags = []; for (let i = 0; i < 160; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * B[2], x = B[0] + Math.cos(a) * d, z = B[1] + Math.sin(a) * d; if (!W.blocked(x, z, 1, map) && roadD(x, z, WD_ROADS()) > 3) snags.push([x, z]); }
  for (const [x, z] of snags) { const y = hf(x, z), hh = 2 + r() * 6; b.cyl(x, y + hh / 2, z, 0.22, hh, SOOT, 5, 0.3); if (r() < 0.4) { const a = r() * 6, dx = Math.cos(a) * 1.1, dz = Math.sin(a) * 1.1; rod(b, x, y + hh * 0.6, z, x + dx, y + hh * 0.82, z + dz, 0.12, SOOT); rod(b, x, y + hh * 0.42, z, x - dx * 0.6, y + hh * 0.55, z - dz * 0.6, 0.09, SOOT); } if (r() < 0.6) glow.box(x + (r() - 0.5) * 2, y + 0.06, z + (r() - 0.5) * 2, 0.5 + r() * 0.7, 0.08, 0.4 + r() * 0.6, r() < 0.5 ? 0xff6020 : 0xffa040, r() * 3); }
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  const lp = []; for (let x = SP[0] - 50; x <= SP[0] + 70; x += 20) lp.push([x, SP[1] - 9.5], [x, SP[1] + 9.5]); lp.push([CAMP[0] - 4, CAMP[1] - 10], [W.WD_TAVERN[0] + 8, W.WD_TAVERN[1] + 6]);
  lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.6, map)));
  // the thickets: second-growth oak, hickory and Virginia pine everywhere the clearings and roads are not, with a thick understory
  const place = placer(r, hf, map), land = (x, z) => rz(x) - z < -24 && hf(x, z) > 2.2, free = (x, z) => land(x, z) && !W.blocked(x, z, 2, map) && !inStreet(map, x, z, 3) && roadD(x, z, WD_ROADS()) > 4 && Math.abs(x - W.WD_RUN(z)) > 5;
  const thick = (x, z) => free(x, z) && W.WD_OPEN(x, z) < 0.25 && Math.hypot(x - B[0], z - B[1]) > B[2] - 8;
  E.scatterTrees(group, hf, r, map, place(1800, (x, z) => thick(x, z) && r() < 0.85), 'oak', false);
  E.scatterTrees(group, hf, r, map, place(700, (x, z) => thick(x, z) && r() < 0.7), 'pine');
  shrubs(group, hf, r, place(2600, (x, z) => free(x, z) && W.WD_OPEN(x, z) < 0.4 && Math.hypot(x - B[0], z - B[1]) > B[2] - 14), [[0.28, 0.38, 0.17], [0.32, 0.42, 0.18], [0.36, 0.4, 0.2], [0.3, 0.34, 0.18]]);
  shrubs(group, hf, r, place(160, (x, z) => free(x, z) && Math.hypot(x - B[0], z - B[1]) < B[2] - 6), [[0.16, 0.14, 0.12], [0.22, 0.18, 0.14]]);
  // north of the Rapidan, Culpeper's open farm country
  E.scatterTrees(group, hf, r, map, place(140, (x, z) => rz(x) - z > 26 && r() < 0.5), 'oak', true);
}

// ================= Richmond =================
function ricCol(x, z, h, sl, c) {
  const k = [0.43, 0.5, 0.27], n = W.noise(x / 22, z / 22) * 0.05; k[0] += n; k[1] += n; k[2] += n * 0.5;
  const H = W.RIC_HOLLY; if (Math.hypot(x - H[0], z - H[1]) < H[2]) mix(k, 0.4, 0.34, 0.46, 0.24);
  if (x > -40 && x < 40 && z > -76 && z < -4) mix(k, 0.5, 0.38, 0.54, 0.26);
  if (inStreet('richmond', x, z)) { k[0] = 0.58; k[1] = 0.5; k[2] = 0.42; }
  const bl = W.RIC_BELLE; if (Math.hypot(x - bl[0], z - bl[1]) < bl[2]) mix(k, 0.5, 0.5, 0.44, 0.36);
  mix(k, sat((1.8 - h) / 1.4) + sat((sl - 0.5) * 1.5), 0.46, 0.34, 0.26);
  c.setRGB(k[0], k[1], k[2]);
}
function ricSplat(x, z, h, sl, o) {
  const st = inStreet('richmond', x, z, 1), main = st && ((z > -44 && z < -36) || (z > -4 && z < 4) || (z > -204 && z < -196));
  const H = W.RIC_HOLLY, bl = W.RIC_BELLE, clay = sat(sat((1.8 - h) / 1.2) + sat((sl - 0.5) * 2) + (Math.hypot(x - bl[0], z - bl[1]) < bl[2] ? 0.6 : 0));
  o[0] = clay * (st ? 0 : 1); o[1] = (Math.hypot(x - H[0], z - H[1]) < H[2] ? 0.6 : 0) * (st ? 0 : 1); o[2] = st && !main ? 0.9 : 0; o[3] = main ? 0.95 : 0;
  return 0.95 + W.noise(x / 90, z / 90) * 0.1;
}
function buildRichmond(group, R) {
  const hf = R.height, r = D.rng(1865), map = 'richmond', jz = W.RIC_RIVER, BL = W.RIC_BELLE, TR = W.RIC_TRED, H = W.RIC_HOLLY, CS = W.RIC_CAPSQ;
  G.STREETS.richmond = W.RIC_STREETS; G.SPLAT.richmond = ricSplat; G.ROADS.richmond = [];
  G.buildTerrainFor(hf, ricCol, group, R.buildings, 1e5, map);
  const b = new Painted(), glow = new G.Builder(), lights = { n: 0 };
  for (const Bd of R.buildings) E.drawEast(Bd, b, glow, hf, r, lights, group);
  const rp = []; for (let x = -340; x <= 340; x += 6) rp.push([x, jz(x)]); ribbon(group, water(0x5a5a48, 0x9a9a88, 0x0c0a06), rp, 25, () => W.RIC_WATER.river);
  const cp = []; for (let x = -230; x <= 230; x += 6) cp.push([x, W.RIC_CANAL_Z]); ribbon(group, water(0x4a5040, 0x8a9a8a, 0x080c06), cp, 2.6, () => W.RIC_WATER.canal);
  // the falls of the James: white water over the granite ledges below Belle Isle
  for (let i = 0; i < 70; i++) { const x = -40 + r() * 200, z = jz(x) + (r() - 0.5) * 30; if (Math.hypot(x - BL[0], z - BL[1]) < BL[2] + 4) continue; b.box(x, W.RIC_WATER.river + 0.12, z, 1.6 + r() * 2, 0.12, 0.6 + r(), 0xe8f0f0, r() * 6); if (r() < 0.4) b.geo(new T.DodecahedronGeometry(1, 0), x + 2, W.RIC_WATER.river - 0.2, z + 1, 1.2, 0.6, 1, 0x6a6660); }
  // the footbridge from Tredegar to Belle Isle; the prison camp's broken tents and the old island ironworks on the island
  { const x = BL[0] - 30; for (let z = 180; z < BL[1]; z += 2.2) b.box(x, Math.max(hf(x, z), W.RIC_WATER.river) + 0.4, z, 4, 0.25, 2.2, 0x6a5a48); for (let z = 186; z < BL[1]; z += 10) b.box(x, 0, z, 3, 3, 0.8, 0x7a7466); }
  for (let i = 0; i < 18; i++) { const a = r() * 6.28, d = r() * (BL[2] - 6); tent(b, hf, BL[0] + Math.cos(a) * d, BL[1] + Math.sin(a) * d, r() * 6, 0x9a9484); }
  // Capitol Square: the Washington monument, a horseman on a tall plinth with the Virginians round it
  { const x = CS[0] - 22, z = CS[1] + 14, y = hf(x, z); b.box(x, y + 1.5, z, 8, 3, 8, 0xc8c0b0); b.cyl(x, y + 5, z, 3, 4, 0xd0c8b8, 8); b.box(x, y + 3.15, z, 8.6, 0.3, 8.6, 0xe8e2d4); b.box(x, y + 7.2, z, 4.0, 0.4, 5.4, 0xe8e2d4);
    { const br = 0x4a6050, dk = 0x2e3a30; tbox(b, x, y + 9.3, z, 1.2, 1.2, 3.0, br); tbox(b, x, y + 10.2, z + 1.6, 0.6, 1.5, 0.75, br, 0, 0.55); tbox(b, x, y + 10.8, z + 2.2, 0.46, 0.5, 1.0, br, 0, 0.4);
      for (const s of [-0.42, 0.42]) { rod(b, x + s, y + 8.9, z - 1.2, x + s, y + 7.4, z - 1.45, 0.32, br); rod(b, x + s, y + 8.9, z + 1.2, x + s, y + 7.4, z + 1.2 + s, 0.3, br); }
      rod(b, x, y + 9.6, z - 1.5, x, y + 8.2, z - 2.3, 0.34, dk); tbox(b, x, y + 10.5, z, 0.8, 1.2, 0.55, br); tbox(b, x, y + 10.3, z - 0.4, 0.9, 1.2, 0.14, dk, 0, 0.3); b.box(x, y + 11.32, z, 0.44, 0.44, 0.44, br); b.box(x, y + 11.6, z, 0.9, 0.12, 0.46, dk); rod(b, x + 0.45, y + 10.8, z, x + 0.9, y + 11.4, z + 0.9, 0.2, br); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; const px = x + Math.cos(a) * 3.6, pz = z + Math.sin(a) * 3.6; b.box(px, y + 3.9, pz, 0.42, 1.2, 0.34, 0x3a4a40); b.box(px, y + 4.9, pz, 0.7, 0.9, 0.46, 0x4a6050); b.box(px, y + 5.55, pz, 0.34, 0.4, 0.34, 0x4a6050); b.box(px, y + 5.8, pz, 0.58, 0.1, 0.58, 0x2e3a30); } }
  // Hollywood: the granite pyramid for the soldiers' dead, iron-fenced plots and stones on the bluffs
  { const x = H[0] + 6, z = H[1] + 10, y = hf(x, z); for (let i = 0; i < 9; i++) { const s = 16 - i * 1.8; b.box(x, y + 1.0 + i * 2.0, z, s - 0.2, 2.0, s - 0.2, i % 2 ? 0x7a7670 : 0x86827a, (r() - 0.5) * 0.02);
      for (let k = 0; k < Math.floor(s / 2.2); k++) for (const t of [-1, 1]) { const o = -s / 2 + 1.1 + k * 2.2 + (i % 2) * 0.5, tone = [0x8e8a82, 0x726e68, 0x9a968c][(i + k) % 3]; b.box(x + o, y + 1.0 + i * 2.0, z + t * (s / 2 - 0.1), 1.9, 1.75, 0.3, tone); b.box(x + t * (s / 2 - 0.1), y + 1.0 + i * 2.0, z + o, 0.3, 1.75, 1.9, tone); } } b.box(x, y + 19, z, 0.8, 1.4, 0.8, 0x6a6660); }
  const st = []; for (let i = 0; i < 220; i++) { const a = r() * 6.28, d = 4 + Math.sqrt(r()) * (H[2] - 4), x = H[0] + Math.cos(a) * d, z = H[1] + Math.sin(a) * d; if (!W.blocked(x, z, 0.8, map) && Math.hypot(x - H[0] - 6, z - H[1] - 10) > 12) st.push([x, z, r() * 0.4]); }
  stones(group, hf, r, st, 0xc8c4bc);
  for (let i = 0; i < 12; i++) { const a = r() * 6.28, d = 8 + r() * (H[2] - 10); Sx.tomb(b, hf, H[0] + Math.cos(a) * d, H[1] + Math.sin(a) * d, r() * 6.28, r, i < 3); }
  // Tredegar's canal basin: boats loaded with pig iron
  for (let k = 0; k < 4; k++) Sx.pirogue(b, TR[0] - 60 + k * 26, W.RIC_CANAL_Z, W.RIC_WATER.canal, Math.PI / 2, 0x4a3a2a);
  rails(b, hf, [[-40, -186], [-300, -186]], 1.5); rails(b, hf, [[-40, -186], [330, -186]], 1.5);
  E.ship(b, 210, jz(210), Math.PI / 2, W.RIC_WATER.river, 'steamer');
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  const lp = []; for (let x = -196; x <= 196; x += 20) lp.push([x, -4.5], [x, 4.5]); for (const [dx, dz] of [[-30, -70], [30, -70], [-30, -10], [30, -10]]) lp.push([CS[0] + dx, CS[1] + dz + 30]);
  lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.6, map)));
  const place = placer(r, hf, map), land = (x, z) => Math.abs(z - jz(x)) > 26 && hf(x, z) > 1.6, free = (x, z) => land(x, z) && !W.blocked(x, z, 1.8, map) && !inStreet(map, x, z, 1.5);
  const trees = []; for (let i = 0; i < 160; i++) { const x = CS[0] - 36 + r() * 72, z = CS[1] - 34 + r() * 68; if (free(x, z)) trees.push([x, z]); }
  for (let i = 0; i < 260; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * H[2], x = H[0] + Math.cos(a) * d, z = H[1] + Math.sin(a) * d; if (free(x, z) && r() < 0.6) trees.push([x, z]); }
  E.scatterTrees(group, hf, r, map, trees, 'oak', true);
  E.scatterTrees(group, hf, r, map, place(300, (x, z) => free(x, z) && (z - jz(x) > 26 || x > 220 || x < -210)), 'oak', true);
  E.scatterTrees(group, hf, r, map, place(60, (x, z) => free(x, z) && x > 220 && z > 20), 'elm');
}

G.regionStyles.gettysburg = buildGettysburg; G.regionStyles.washington = buildWashington; G.regionStyles.wilderness = buildWilderness; G.regionStyles.richmond = buildRichmond;
})();
