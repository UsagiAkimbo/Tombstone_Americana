// SUNDOWN REACH - 0.38: drawing Georgia. Ogeechee Country (the castellated Old State Capitol and the Governor's
// Mansion at Milledgeville, red-clay hills and cotton fields, longleaf pine flats with wiregrass and palmetto, the
// Ogeechee and the Oconee, Memory Hill cemetery, moonshine stills in the hollows, the Brass Ring's survey camp, the
// burned plantation, Camp Lawton's log stockade and its sentry boxes, Magnolia Springs) and Savannah (Bay Street on the
// bluff, Factors' Row and its iron walkways down to the River Street wharves and the ships, the twelve squares under live
// oaks and Spanish moss with their fountains and monuments, Forsyth Park's fountain, Colonial Park and Bonaventure
// cemeteries, the marsh downriver, the Central of Georgia roundhouse). Same budget as the other homelands: one merged
// mesh for the buildings, one for the glowing windows, instanced plants and lamps, at most four lights per map.
'use strict';
(() => {
const D = WWD, W = WWW;
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.rx || !G.rx.east || !G.rx.south) return;
const T = THREE, { placer, instancer, pick, vcol } = G.rx;
const E = G.rx.east, Sx = G.rx.south, { roofAt, GABLE, CONE4, CONE8, lamps, ship, rails, ribbon, IRON, SLATE, WIN } = E;
const sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const TX = G.TEXSETS; if (TX) { TX.georgia = ['grass', 'redrock', 'leaf', 'road', 'mud']; TX.savannah = ['grass', 'mud', 'leaf', 'road', 'cobble']; }
const K = G.rx.kinds;
const { Painted, tinted, tbox, rod, loc, barrel, crate, bale, fence, telegraph, wheel, STONE } = G.rx.kit;
const STUC = 0xdcd0b4, STUCT = 0xc8bca0, WHITE = 0xece8de, BRICKR = 0x8a4a36;

// ---------------- building kinds ----------------
// the Old State Capitol: a Gothic Revival block with battlements, corner turrets, pointed windows and a gate-tower front
K.gothcap = (F, c) => {
  const { r, L, Dp, v, h } = c;
  F.box(0, h / 2, 0, L - 6, h, Dp - 2, STUC); F.box(0, h + 0.1, 0, L - 6.2, 0.2, Dp - 2.2, 0x5a5a58);
  for (const vv of [v - 1, -v + 1]) for (let u = -L / 2 + 3.6; u <= L / 2 - 3.6; u += 1.6) F.box(u, h + 0.5, vv, 0.8, 1.0, 0.5, STUC);
  for (const su of [-1, 1]) for (const sv of [-1, 1]) { const u = su * (L / 2 - 2.5), w = sv * (v - 2.5); F.box(u, (h + 3) / 2, w, 5, h + 3, 5, STUCT); for (const [a, bb] of [[-1.8, -1.8], [1.8, -1.8], [-1.8, 1.8], [1.8, 1.8], [0, -1.8], [0, 1.8], [-1.8, 0], [1.8, 0]]) F.box(u + a, h + 3.5, w + bb, 0.9, 1.0, 0.9, STUCT); }
  F.box(0, (h + 2) / 2, v - 0.5, 10, h + 2, 3, STUC);
  for (const s of [-1, 1]) { F.box(s * 5, (h + 5) / 2, v - 0.5, 2, h + 5, 2, STUCT); F.box(s * 5, h + 5.8, v - 0.5, 0.8, 1.6, 0.8, STUCT); }
  for (let u = -3.5; u <= 3.5; u += 1.75) F.box(u, h + 2.5, v + 0.6, 0.8, 1.0, 0.5, STUC);
  F.box(0, 2.3, v + 1.02, 3.2, 4.6, 0.1, 0x3a2a1e); F.box(0, 4.9, v + 1.02, 2.0, 0.8, 0.1, 0x3a2a1e);
  // pointed windows: a tall light with a narrower one stacked on top for the arch
  const n = Math.floor((L - 8) / 3.2);
  for (const yy of [2.8, h * 0.62]) for (let i = 0; i < n; i++) { const u = -L / 2 + 4 + (i + 0.5) * (L - 8) / n; if (Math.abs(u) < 6) continue; const lit = r() < 0.6;
    (lit ? F.glow : F.box)(u, yy, v - 0.94, 1.0, 2.6, 0.06, lit ? WIN : 0x2a2420); (lit ? F.glow : F.box)(u, yy + 1.6, v - 0.94, 0.5, 0.6, 0.06, lit ? WIN : 0x2a2420); F.box(u, yy - 1.4, v - 0.9, 1.4, 0.2, 0.2, STUCT); }
  if (F.label) c.lamp(0, 3, v + 3);
};

// ---------------- trees of Georgia ----------------
const tagT = (g, k, m, of) => { g.userData.tree = k; g.userData.treeTint = m || 'mul'; if (of) g.userData.mossOf = of; return g; };   // 0.51: marks a tree shape for js/trees.js
function gaGeos() {
  if (G._gaTrees) return G._gaTrees;
  const ico = new T.IcosahedronGeometry(1, 0);
  // longleaf pine: a tall bare trunk and a few tufted limbs at the top
  const lp = new G.Builder(); lp.cyl(0, 6, 0, 0.26, 12, 0x6a5040, 6, 0.38);
  for (const [x, y, z, s] of [[0, 12.4, 0, 1.5], [1.4, 11.2, 0.4, 1.1], [-1.2, 10.6, -0.6, 1.0], [0.4, 9.8, 1.2, 0.9], [-0.6, 13.2, 0.3, 1.0]]) { lp.box(x * 0.5, y - 0.3, z * 0.5, 0.12, 0.12, Math.hypot(x, z) + 0.2, 0x5a4434, Math.atan2(x, z)); lp.geo(ico, x, y, z, s, s * 0.7, s, 0x48683a); }
  // southern magnolia: a short trunk and a dense, dark, glossy dome
  const mg = new G.Builder(); mg.cyl(0, 1.2, 0, 0.3, 2.4, 0x5a5048, 6, 0.4);
  for (const [x, y, z, s, sy] of [[0, 4.2, 0, 2.6, 3.0], [1.2, 3.2, 0.6, 1.8, 1.8], [-1.1, 3.4, -0.7, 1.8, 1.8], [0.2, 6.0, 0.1, 1.6, 1.6]]) mg.geo(ico, x, y, z, s, sy, s, y > 5 ? 0x2e4a2c : 0x284228);
  for (let i = 0; i < 6; i++) { const a = i * 1.05; mg.box(Math.cos(a) * 1.9, 3.6 + (i % 2) * 1.2, Math.sin(a) * 1.9, 0.4, 0.4, 0.4, 0xf0ece0); }
  // a cotton plant: a low green bush with white bolls
  const ct = new G.Builder(); ct.geo(ico, 0, 0.5, 0, 0.5, 0.45, 0.5, 0x4a6a34); for (let i = 0; i < 5; i++) { const a = i * 1.26; ct.box(Math.cos(a) * 0.35, 0.55 + (i % 2) * 0.25, Math.sin(a) * 0.35, 0.18, 0.16, 0.18, 0xf4f0e8); }
  const log = new T.LatheGeometry([[0.18, 0], [0.155, 0.88], [0.17, 0.89], [0.001, 1.02]].map(p => new T.Vector2(p[0], p[1])), 6).toNonIndexed(); log.computeVertexNormals();
  tinted(log, (x, y, z) => { const k = y > 0.9 ? 1.6 : (Math.atan2(x, z) + 7) % 2.1 < 1 ? 0.82 : 1.05; return [k, k, k * 0.96]; });
  const stone = STONE;
  return (G._gaTrees = { lpine: tagT(lp.mesh().geometry, 'lpine'), magnolia: tagT(mg.mesh().geometry, 'magnolia'), cotton: ct.mesh().geometry, log, stone });
}
function gaTrees(group, hf, r, pts, kind) {
  const g = gaGeos(), inst = instancer(group);
  inst(g[kind], vcol(G.windMatFor(0xffffff)), pts, (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.2, p[1]); const s = (p[2] || 0.8 + r() * 0.45); o.scale.set(s, s * (0.85 + r() * 0.3), s); o.rotation.y = r() * 6.28; const v = 0.84 + r() * 0.26, hue = (r() - 0.5) * 0.1; c.setRGB(v * (1 + hue), v, v * (1 - hue)); }, true);
}
const headstones = (group, hf, r, pts) => { const g = gaGeos(); instancer(group)(g.stone, new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }), pts, (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); o.rotation.set((r() - 0.5) * 0.15, (p[2] || 0) + (r() - 0.5) * 0.2, (r() - 0.5) * 0.12); const s = 0.8 + r() * 0.5; o.scale.set(s, s, 1); const v = 0.7 + r() * 0.25; c.setRGB(0.82 * v, 0.8 * v, 0.76 * v); }); };
const water = (col, spec, em) => new T.MeshPhongMaterial({ color: col, specular: spec, shininess: 60, emissive: em, transparent: true, opacity: 0.9 });
const pool = (group, x, z, rx, rz, y, mat) => { const m = new T.Mesh(new T.CircleGeometry(1, 28).rotateX(-Math.PI / 2), mat); m.position.set(x, y, z); m.scale.set(rx, 1, rz); m.receiveShadow = true; group.add(m); return m; };
const fenceLine = (b, hf, x0, z0, x1, z1, col) => fence(b, hf, x0, z0, x1, z1, col, { worm: true });
const ironFence = (b, hf, x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), n = Math.ceil(L / 4), IR = 0x1e1e20, BR = 0x8a7434;
  for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = hf(x, z), seg = L / n; b.box(x, y + 1.0, z, 0.08, 0.08, seg, IR, a); b.box(x, y + 0.2, z, 0.08, 0.08, seg, IR, a);
    for (let i = -1; i <= 1; i++) { const px = x + Math.sin(a) * i * seg / 3, pz = z + Math.cos(a) * i * seg / 3; b.box(px, y + 0.62, pz, 0.06, 1.24, 0.06, IR); b.box(px, y + 1.28, pz, 0.11, 0.13, 0.11, BR); } }
  for (const [x, z] of [[x0, z0], [x1, z1]]) { const y = hf(x, z); b.box(x, y + 0.72, z, 0.18, 1.44, 0.18, IR); b.box(x, y + 1.52, z, 0.26, 0.18, 0.26, BR); } };
// a wall tent: canvas, ridge and end poles, a dark door flap folded back, guy ropes to their pegs
const tent = (b, hf, x, z, a, col, big) => { const y = hf(x, z), s = big ? 1.8 : 1, w = 3.2 * s, h = 2.2 * s, d = 3.0 * s, P = loc(x, z, a), canvas = col || 0xd8d0b8, dk = 0x2a2018, ROPE = 0x8a7a58;
  b.geo(GABLE, x, y, z, w, h, d, canvas, a); b.box(x, y + h + 0.03, z, w + 0.5 * s, 0.1, 0.1, 0x6a5038, a);
  { const [ex, ez] = P(w / 2 + 0.03, 0); b.geo(FLAP, ex, y, ez, 1, h * 0.78, d * 0.4, dk, a); const [fx, fz] = P(w / 2 + 0.07, d * 0.2); tbox(b, fx, y + h * 0.36, fz, 0.05, h * 0.74, d * 0.14, 0xb8ac8e, a, -0.3); }
  for (const e of [-1, 1]) { const [px, pz] = P(e * (w / 2 + 0.16 * s), 0); b.box(px, y + h / 2 + 0.1, pz, 0.1, h + 0.2, 0.1, 0x6a5038, a); }
  for (const e of [-1, 1]) for (const v of [-1, 1]) { const [ax, az] = P(e * w * 0.42, v * d * 0.22), [cx, cz] = P(e * w * 0.5, v * d * 0.72); rod(b, ax, y + h * 0.56, az, cx, y + 0.05, cz, 0.035, ROPE); b.box(cx, y + 0.12, cz, 0.08, 0.26, 0.08, 0x5a4430); } };
const FLAP = new T.BufferGeometry(); FLAP.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0.5, 0, 0, -0.5, 0, 1, 0], 3)); FLAP.computeVertexNormals();

// ================= Ogeechee Country =================
const FIELDS = [[-80, -190, -12, -172], [-60, -150, -10, -112], [125, 10, 185, 50], [-150, 60, -92, 108]];
const fieldAt = (x, z) => FIELDS.some(f => x > f[0] && x < f[2] && z > f[1] && z < f[3]);
const STK = () => W.GA_STOCKADE;
const inStockade = (x, z, m) => { const s = STK(); return x > s[0] - (m || 0) && x < s[1] + (m || 0) && z > s[2] - (m || 0) && z < s[3] + (m || 0); };
function gaCol(x, z, h, sl, c) {
  let r = 0.46, g = 0.48, b = 0.27; const n = W.noise(x / 26, z / 26) * 0.05; r += n; g += n; b += n * 0.5;
  const hl = W.GA_HILLS(x, z) * (0.45 + 0.25 * W.noise(x / 18, z / 18)); r = r * (1 - hl) + 0.58 * hl; g = g * (1 - hl) + 0.4 * hl; b = b * (1 - hl) + 0.26 * hl;
  const pn = W.GA_PINES(x, z) * 0.7; r = r * (1 - pn) + 0.55 * pn; g = g * (1 - pn) + 0.47 * pn; b = b * (1 - pn) + 0.3 * pn;
  const wet = sat((1.4 - h) / 1.6); r = r * (1 - wet) + 0.42 * wet; g = g * (1 - wet) + 0.3 * wet; b = b * (1 - wet) + 0.22 * wet;
  if (fieldAt(x, z)) { const f = Math.floor((z + 400) / 2.2) % 2; r = f ? 0.6 : 0.52; g = f ? 0.36 : 0.4; b = f ? 0.24 : 0.24; }
  if (inStockade(x, z)) { r = 0.52; g = 0.4; b = 0.3; }
  for (const s of G.STREETS.georgia || []) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) { r = 0.64; g = 0.42; b = 0.3; break; }
  if (Sx.segD(x, z, W.GA_ROAD) < 2.8 || Sx.segD(x, z, W.GA_SOUTH) < 2.8 || Sx.segD(x, z, W.GA_TRACK) < 2.0) { r = 0.66; g = 0.4; b = 0.27; }
  c.setRGB(r, g, b);
}
function gaSplat(x, z, h, sl, o) {
  let road = 0; for (const s of G.STREETS.georgia) if (x > s.x0 - 1 && x < s.x1 + 1 && z > s.z0 - 1 && z < s.z1 + 1) { road = 0.95; break; }
  if (!road) { const d = Math.min(Sx.segD(x, z, W.GA_ROAD), Sx.segD(x, z, W.GA_SOUTH), Sx.segD(x, z, W.GA_TRACK) + 0.6); road = 0.85 * sat((3.4 - d) / 1.4); }
  const clay = sat(W.GA_HILLS(x, z) * 0.5 + (fieldAt(x, z) ? 0.8 : 0) + (inStockade(x, z) ? 0.7 : 0) + sat((sl - 0.6) * 2));
  o[0] = clay * (1 - road); o[1] = sat(W.GA_PINES(x, z) * 0.85 + W.noise(x / 40, z / 40) * 0.2) * (1 - road) * (1 - clay); o[2] = road; o[3] = sat((1.6 - h) / 1.2) * (1 - road);
  return 0.94 + W.noise(x / 90, z / 90) * 0.1;
}
function buildGeorgia(group, R) {
  const hf = R.height, r = D.rng(1868), map = 'georgia', ox = W.GA_OCONEE, gx = W.GA_OGEECHEE, RZ = W.GA_RAIL_Z, WY = W.GA_WATER, SP = W.GA_SPRING, CM = W.GA_CEMETERY;
  G.STREETS.georgia = R.streets; G.SPLAT.georgia = gaSplat;
  G.ROADS.georgia = [W.GA_ROAD, W.GA_SOUTH, W.GA_TRACK].flatMap(P => P.slice(1).map((p, i) => [P[i], p]));
  G.buildTerrainFor(hf, gaCol, group, R.buildings, 1e5, map);
  const b = new Painted(), glow = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) E.drawEast(B, b, glow, hf, r, lights, group);
  // the water: the Oconee (muddy and deep), the Ogeechee (red with clay), Magnolia Springs (clear)
  const om = water(0x6a5a40, 0x9a9a88, 0x141008), gm = water(0x6a3e2a, 0x9a8a78, 0x180a06), op = [], gp = [];
  for (let z = -340; z <= 340; z += 6) { op.push([ox(z), z]); gp.push([gx(z), z]); }
  ribbon(group, om, op, 26, () => WY.oconee); ribbon(group, gm, gp, 8.4, () => WY.ogeechee);
  pool(group, SP[0], SP[1], SP[2] + 1, SP[2] + 1, WY.spring, new T.MeshPhongMaterial({ color: 0x3a8a8a, specular: 0xc0e0e0, shininess: 90, emissive: 0x0a2020, transparent: true, opacity: 0.82 }));
  // the Central of Georgia, its trestles over both rivers, and the telegraph
  rails(b, hf, [[-334, RZ], [334, RZ]], 1.5); for (let x = -330; x < 330; x += 26) { const zz = RZ - 5, y0 = hf(x, zz); if (y0 > 0.8) telegraph(b, x, y0, zz, Math.PI / 2); }
  for (const cx of [ox(RZ), gx(RZ)]) for (let k = -6; k <= 6; k++) { const x = cx + k * 4, y = hf(x, RZ); if (y < 2.6) { b.box(x, (y + 2.6) / 2, RZ, 0.5, 2.9 - y, 4.2, 0x4a3a2a); b.box(x, 2.75, RZ, 4.2, 0.3, 3.4, 0x5a4430); } }
  // a timber bridge where the post road crosses the Ogeechee, and the road south
  { const z0 = -62, x0 = gx(z0); Sx.bridge(b, hf, x0, z0, 20, 0, 2.8, 4.4); }
  { const z0 = 50, x0 = gx(z0); Sx.bridge(b, hf, x0, z0, 18, 0, 2.6, 4.0); }
  // fences round the cotton fields, and the bales at the gin
  for (const f of FIELDS) { fenceLine(b, hf, f[0], f[1], f[2], f[1]); fenceLine(b, hf, f[0], f[3], f[2], f[3]); fenceLine(b, hf, f[0], f[1], f[0], f[3]); fenceLine(b, hf, f[2], f[1], f[2], f[3]); }
  for (let i = 0; i < 10; i++) { const x = 162 + (i % 5) * 1.6, z = -74 + Math.floor(i / 5) * 1.8, y = hf(x, z); bale(b, x, y + 0.6, z, 1.4, 1.2, 1.6, 0.1 * i); }
  { const x = 150, z = -76, y = hf(x, z); b.box(x, y + 1.1, z, 2.0, 0.3, 4.4, 0x6a5038, 0.4); for (let k = 0; k < 4; k++) bale(b, x + (k % 2 - 0.5) * 0.8, y + 1.9, z + (k < 2 ? -0.8 : 0.8), 0.8, 1.0, 1.4, 0.4);
    for (const s of [-1, 1]) for (const t of [-1.4, 1.4]) wheel(b, x + Math.cos(0.4) * s * 1.1 + Math.sin(0.4) * t, y + 0.66, z - Math.sin(0.4) * s * 1.1 + Math.cos(0.4) * t, 0.68, 0.4); }
  // Memory Hill: whitewashed tombs, iron fences round the family plots
  for (let i = 0; i < 18; i++) { const a = r() * 6.28, d = 4 + r() * (CM[2] - 6); Sx.tomb(b, hf, CM[0] + Math.cos(a) * d, CM[1] + Math.sin(a) * d, r() * 6.28, r, i < 2); }
  for (const [px, pz] of [[-104, -264], [-120, -248], [-98, -244]]) { ironFence(b, hf, px - 3, pz - 3, px + 3, pz - 3); ironFence(b, hf, px - 3, pz + 3, px + 3, pz + 3); ironFence(b, hf, px - 3, pz - 3, px - 3, pz + 3); ironFence(b, hf, px + 3, pz - 3, px + 3, pz + 3); }
  // the bushwhackers' camp in the pines, the moonshine stills up the hollows, the Ring's survey camp
  for (const [x, z, a] of [[-56, -240, 0.3], [-44, -226, -0.6], [-34, -246, 1.2], [-20, -262, 0.2]]) tent(b, hf, x, z, a, 0xb8b098);
  glow.box(-46, hf(-46, -238) + 0.35, -238, 0.9, 0.5, 0.9, 0xff8030);
  for (const [x, z] of [[186, -146], [206, -160], [238, -174], [222, -198]]) { const y = hf(x, z); b.cyl(x, y + 1.0, z, 0.9, 2.0, 0xb06a3a, 10, 1.0); b.geo(CONE8, x, y + 2.3, z, 1.0, 0.7, 1.0, 0xb06a3a); b.box(x + 1.0, y + 2.5, z, 1.8, 0.14, 0.14, 0xb06a3a); barrel(b, x + 2.2, y + 0.6, z, 0.44, 1.2, 0x84582e); for (let k = 0; k < 3; k++) barrel(b, x - 2 + k * 0.9, y + 0.5, z + 1.8, 0.4, 0.95, 0x6e4a2a);
    b.cyl(x, y + 0.2, z, 1.15, 0.45, 0x6a5a4e, 8, 1.0); b.cyl(x, y + 1.7, z, 1.0, 0.1, 0x7a4424, 10); glow.box(x, y + 0.2, z, 1.0, 0.3, 1.0, 0xff7020); }
  for (const [x, z, a] of [[200, 34, 0], [212, 30, 0.5], [224, 44, -0.3], [214, 56, 1.0]]) tent(b, hf, x, z, a, 0xd8d0b8);
  for (let i = 0; i < 8; i++) { const x = 190 + i * 7, z = 66, y = hf(x, z); b.box(x, y + 0.6, z, 0.12, 1.2, 0.12, 0xd8d0c0); b.box(x, y + 1.2, z, 0.2, 0.2, 0.06, 0xc03020); }
  for (let k = 0; k < 6; k++) { const y = hf(228, 30); b.box(228, y + 0.2 + k * 0.22, 30 + (k % 2) * 0.2, 1.4, 0.18, 9, 0x5a4a3a); }
  // the burnt plantation: lone chimneys standing in the weeds
  for (const [x, z] of [[62, 270], [70, 300], [98, 274], [112, 288], [58, 290]]) { const y = hf(x, z); b.box(x, y + 4, z, 1.6, 8, 1.2, BRICKR); b.box(x, y + 1.0, z, 2.6, 2.0, 1.4, BRICKR); }
  // Camp Lawton: the log stockade, its sentry boxes, the deadline inside, the graves and the burial corps' wagons
  { const s = STK(), logs = [], posts = [];
    const side = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 0.62); for (let k = 0; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n; if (z0 === s[2] && z1 === s[2] && Math.abs(x - 240) < 4) continue; logs.push([x, z]); } };
    side(s[0], s[2], s[1], s[2]); side(s[0], s[3], s[1], s[3]); side(s[0], s[2], s[0], s[3]); side(s[1], s[2], s[1], s[3]);
    instancer(group)(gaGeos().log, new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }), logs, (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.3, p[1]); const hh = 4.4 + r() * 0.8; o.scale.set(1.6, hh, 1.6); o.rotation.set((r() - 0.5) * 0.05, r() * 6, (r() - 0.5) * 0.05); const v = 0.72 + r() * 0.2; c.setRGB(0.5 * v, 0.38 * v, 0.28 * v); });
    for (let x = s[0] + 6; x < s[1]; x += 16) posts.push([x, s[2] - 1.6], [x, s[3] + 1.6]); for (let z = s[2] + 10; z < s[3]; z += 16) posts.push([s[0] - 1.6, z], [s[1] + 1.6, z]);
    for (const [x, z] of posts) { const y = hf(x, z); for (const [a, bb] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) b.box(x + a, y + 2.8, z + bb, 0.14, 5.6, 0.14, 0x5a4430); b.box(x, y + 5.7, z, 1.8, 0.14, 1.8, 0x6a5038); b.box(x, y + 6.4, z, 1.8, 1.0, 0.1, 0x6a5038); b.geo(GABLE, x, y + 6.9, z, 2.2, 0.8, 2.2, 0x4a4038); }
    for (const [x0, z0, x1, z1] of [[s[0] + 6, s[2] + 6, s[1] - 6, s[2] + 6], [s[0] + 6, s[3] - 6, s[1] - 6, s[3] - 6], [s[0] + 6, s[2] + 6, s[0] + 6, s[3] - 6], [s[1] - 6, s[2] + 6, s[1] - 6, s[3] - 6]]) { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), n = Math.ceil(L / 3); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = hf(x, z); b.box(x, y + 0.5, z, 0.1, 1.0, 0.1, 0x6a5440); b.box(x, y + 0.9, z, 0.1, 0.1, 3.0, 0x6a5440, a); } }
    const graves = []; for (let i = 0; i < 6; i++) for (let k = 0; k < 14; k++) { const x = s[0] + 12 + k * 3.0, z = s[2] + 26 + i * 3.4; if (r() < 0.85) graves.push([x, z]); }
    for (const [x, z] of graves) { const y = hf(x, z), open = r() < 0.3; if (open) b.box(x, y + 0.02, z, 1.0, 0.06, 2.2, 0x2a1e14); else b.box(x, y + 0.15, z, 1.1, 0.3, 2.2, 0x6a4a34); if (!open) b.geo(STONE, x, y + 0.05, z - 1.1, 0.95, 1.05, 0.7, 0xb8b0a0); }
    for (const [x, z, a] of [[244, 220, 0.2], [234, 222, -0.3]]) { const y = hf(x, z); b.box(x, y + 1.1, z, 2.0, 0.3, 4.6, 0x6a5038, a); for (const s2 of [-1, 1]) for (const t of [-1.4, 1.4]) wheel(b, x + s2 * 1.14 * Math.cos(a) + t * Math.sin(a), y + 0.66, z - s2 * 1.14 * Math.sin(a) + t * Math.cos(a), 0.68, a);
      rod(b, x + Math.sin(a) * 2.3, y + 1.0, z + Math.cos(a) * 2.3, x + Math.sin(a) * 4.0, y + 0.2, z + Math.cos(a) * 4.0, 0.14, 0x4a3626); for (let k = 0; k < 3; k++) b.box(x, y + 1.5 + k * 0.5, z, 1.4, 0.45, 2.0, 0x8a6a4a, a); } }
  // the burial corps' tents by the depot, and crosses in a corner of Memory Hill
  for (const [x, z] of [[100, 150], [92, 158]]) tent(b, hf, x, z, 0, 0xe0d8c0);
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  const inst = instancer(group), gg = gaGeos(), sg = Sx.southGeos();
  const lp = []; for (let x = -220; x <= -118; x += 15) for (const z of [-171.5, -158.5]) lp.push([x, z]); for (let x = 62; x <= 158; x += 14) for (const z of [-51.5, -38.5]) lp.push([x, z]); for (let x = 108; x <= 202; x += 14) for (const z of [173.5, 186.5]) lp.push([x, z]);
  lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.6, map)));
  headstones(group, hf, r, (() => { const o = []; for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = 3 + r() * (CM[2] - 3), x = CM[0] + Math.cos(a) * d, z = CM[1] + Math.sin(a) * d; if (!W.blocked(x, z, 0.5, map)) o.push([x, z, 0]); } return o; })());
  // the cotton in the fields
  const cot = []; for (const f of FIELDS) for (let z = f[1] + 2; z < f[3] - 1; z += 2.2) for (let x = f[0] + 1.5; x < f[2] - 1; x += 1.6) if (r() < 0.8 && Sx.segD(x, z, W.GA_ROAD) > 3 && !W.blocked(x, z, 0.6, map)) cot.push([x + (r() - 0.5) * 0.4, z]);
  inst(gg.cotton, vcol(G.windMatFor(0xffffff)), cot, (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.05, p[1]); const s = 0.8 + r() * 0.4; o.scale.set(s, s, s); o.rotation.y = r() * 6.28; c.setRGB(1, 1, 1); }, true);
  // the trees: longleaf pine on the sand hills, oaks and hickories in the red hills, live oaks and magnolias round the towns, cypress along the Ogeechee
  const place = placer(r, hf, map), town = (x, z) => Math.hypot(x + 170, z + 170) < 60 || Math.hypot(x - 110, z + 50) < 56 || Math.hypot(x - 155, z - 185) < 50;
  const dry = (x, z) => hf(x, z) > 1.6 && Math.abs(x - ox(z)) > 24 && Math.abs(x - gx(z)) > 9 && Math.abs(z - RZ) > 6 && Math.hypot(x - SP[0], z - SP[1]) > SP[2] + 3;
  const open = (x, z) => !town(x, z) && dry(x, z) && !fieldAt(x, z) && !inStockade(x, z, 8) && Sx.segD(x, z, W.GA_ROAD) > 4 && Sx.segD(x, z, W.GA_SOUTH) > 4 && Sx.segD(x, z, W.GA_TRACK) > 3 && Math.hypot(x - CM[0], z - CM[1]) > CM[2];
  gaTrees(group, hf, r, place(900, (x, z) => open(x, z) && r() < 0.08 + W.GA_PINES(x, z) * 0.9), 'lpine');
  E.scatterTrees(group, hf, r, map, place(700, (x, z) => open(x, z) && W.GA_PINES(x, z) < 0.5 && r() < 0.3 + W.GA_HILLS(x, z) * 0.6), 'oak', true);
  E.scatterTrees(group, hf, r, map, place(260, (x, z) => open(x, z) && W.GA_HILLS(x, z) > 0.3 && r() < 0.5), 'pine');
  const oaks = place(120, (x, z) => (Math.hypot(x + 170, z + 170) < 80 || Math.hypot(x - 110, z + 50) < 70 || Math.hypot(x - 155, z - 185) < 66 || Math.hypot(x - SP[0], z - SP[1]) < SP[2] + 20 || Math.hypot(x - 86, z - 285) < 34) && dry(x, z) && !fieldAt(x, z) && !inStockade(x, z, 6) && !R.streets.some(s => x > s.x0 - 3 && x < s.x1 + 3 && z > s.z0 - 3 && z < s.z1 + 3) && Sx.segD(x, z, W.GA_ROAD) > 4);
  Sx.mossTrees(group, hf, r, oaks, 'oak');
  gaTrees(group, hf, r, place(60, (x, z) => town(x, z) && dry(x, z) && !R.streets.some(s => x > s.x0 - 3 && x < s.x1 + 3 && z > s.z0 - 3 && z < s.z1 + 3)), 'magnolia');
  const cyp = []; for (let z = -330; z < 330; z += 7) if (r() < 0.45) { const s = r() < 0.5 ? -1 : 1, x = gx(z) + s * (9 + r() * 4); if (hf(x, z) > 1.0 && !W.blocked(x, z, 2, map) && !town(x, z)) cyp.push([x, z]); }
  Sx.mossTrees(group, hf, r, cyp, 'cypress');
  // wiregrass and palmetto under the pines
  inst(sg.cane, G.windMatFor(0xffffff), place(1400, (x, z) => open(x, z) && W.GA_PINES(x, z) > 0.4), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.22 + r() * 0.12; o.scale.set(s * 1.6, s, s * 1.6); o.rotation.y = r() * 6.28; c.setRGB(0.72, 0.66, 0.42); }, true);
  inst(sg.palm, vcol(G.windMatFor(0xffffff)), place(500, (x, z) => open(x, z) && W.GA_PINES(x, z) > 0.3 && r() < 0.6), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.05, p[1]); const s = 0.9 + r() * 0.8; o.scale.set(s, s, s); o.rotation.y = r() * 6.28; const v = 0.8 + r() * 0.2; c.setRGB(0.36 * v, 0.5 * v, 0.28 * v); }, true);
  // granite outcrops in the red hills
  inst(new T.DodecahedronGeometry(1, 0), new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), place(140, (x, z) => open(x, z) && W.GA_HILLS(x, z) > 0.5 && r() < 0.5), (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) - 0.3, p[1]); const s = 0.5 + r() * r() * 2.2; o.scale.set(s * (0.8 + r() * 0.6), s * 0.55, s); o.rotation.set(r(), r() * 6.28, r() * 0.4); const v = 0.75 + r() * 0.25; c.setRGB(0.66 * v, 0.62 * v, 0.58 * v); }, true);
}

// ================= Savannah =================
const SQ = () => W.SV_SQUARES;
const inSquare = (x, z, m) => SQ().some(q => x > q.x0 + 4 - (m || 0) && x < q.x1 - 4 + (m || 0) && z > q.z0 + 4 - (m || 0) && z < q.z1 - 4 + (m || 0));
const inForsyth = (x, z) => z > 174 && z < 282 && Math.abs(x) < 42;
const inColPark = (x, z) => { const c = W.SV_COLPARK; return x > c[0] && x < c[1] && z > c[2] && z < c[3]; };
const inBona = (x, z) => Math.hypot(x - W.SV_BONA[0], z - W.SV_BONA[1]) < W.SV_BONA[2];
const svStreet = (x, z, m) => W.SV_STREETS.some(s => x > s.x0 - (m || 0) && x < s.x1 + (m || 0) && z > s.z0 - (m || 0) && z < s.z1 + (m || 0));
const sqPath = (x, z) => SQ().some(q => { const cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2; return inSquare(x, z) && (Math.abs(x - cx) < 1.6 || Math.abs(z - cz) < 1.6 || Math.abs(Math.hypot(x - cx, z - cz) - 6) < 1.2); });
function svCol(x, z, h, sl, c) {
  let r = 0.44, g = 0.44, b = 0.32; const n = W.noise(x / 22, z / 22) * 0.04; r += n; g += n; b += n;
  const rz = W.SV_RIVER(x), mk = W.SV_MARSHK(x, z);
  if (z - rz < -24) { r = 0.4 + n; g = 0.46 + n; b = 0.26; }
  if (inSquare(x, z) || inForsyth(x, z) || inColPark(x, z) || inBona(x, z)) { r = 0.33 + n; g = 0.45 + n; b = 0.23; }
  r = r * (1 - mk) + 0.46 * mk; g = g * (1 - mk) + 0.46 * mk; b = b * (1 - mk) + 0.26 * mk;
  const wet = sat((1.0 - h) / 0.8); r = r * (1 - wet) + 0.3 * wet; g = g * (1 - wet) + 0.3 * wet; b = b * (1 - wet) + 0.22 * wet;
  const bluff = z > -138 && z < -120 && !svStreet(x, z) && x > -175 && x < 175; if (bluff) { r = 0.5; g = 0.38; b = 0.3; }
  if (svStreet(x, z)) { const cob = z < -116; r = cob ? 0.46 : 0.62; g = cob ? 0.43 : 0.56; b = cob ? 0.4 : 0.44; }
  if (sqPath(x, z) || (inForsyth(x, z) && (Math.abs(x) < 1.6 || Math.abs(Math.hypot(x, z - 215) - 12) < 1.4))) { r = 0.64; g = 0.58; b = 0.46; }
  c.setRGB(r, g, b);
}
function svSplat(x, z, h, sl, o) {
  const st = svStreet(x, z, 1), cob = st && z < -116;
  const green = inSquare(x, z) || inForsyth(x, z) || inColPark(x, z) || inBona(x, z);
  o[0] = sat(W.SV_MARSHK(x, z) + sat((1.2 - h) / 0.8)) * (st ? 0 : 1); o[1] = green && !sqPath(x, z) ? 0.5 : 0; o[2] = st && !cob ? 0.9 : (sqPath(x, z) ? 0.7 : 0); o[3] = cob ? 0.95 : 0;
  return 0.95 + W.noise(x / 80, z / 80) * 0.1;
}
function buildSavannah(group, R) {
  const hf = R.height, r = D.rng(1733), map = 'savannah', rz = W.SV_RIVER, WY = W.SV_WATER, BN = W.SV_BONA, CP = W.SV_COLPARK;
  G.STREETS.savannah = W.SV_STREETS; G.SPLAT.savannah = svSplat; G.ROADS.savannah = [];
  G.buildTerrainFor(hf, svCol, group, R.buildings, 1e5, map);
  const b = new Painted(), glow = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) E.drawEast(B, b, glow, hf, r, lights, group);
  // the river, and the marsh pools downriver
  const rm = water(0x5a5a44, 0x9a9a88, 0x101008), rp = []; for (let x = -340; x <= 340; x += 6) rp.push([x, rz(x)]); ribbon(group, rm, rp, 25, () => WY.river);
  const mm = water(0x4a5038, 0x7a8a70, 0x0a1008); for (const [x, z, a, c2] of [[250, -92, 26, 16], [290, -62, 22, 14], [302, -112, 18, 12], [228, -52, 12, 8], [320, -40, 16, 12], [268, -128, 16, 8]]) pool(group, x, z, a, c2, WY.marsh, mm);
  // the wharves along River Street, cotton bales waiting, and ships at the wharf
  b.box(0, 1.7, -164, 344, 0.3, 8, 0x6a5038); for (let x = -170; x <= 170; x += 4) for (const z of [-167.6, -160.4]) { b.cyl(x, 0.0, z, 0.2, 3.4, 0x3a2e22, 5, 0.17); }
  for (let x = -168; x <= 168; x += 12) { b.cyl(x, 2.1, -167.4, 0.22, 0.55, 0x2a2624, 7, 0.16); b.cyl(x, 2.4, -167.4, 0.27, 0.1, 0x2a2624, 7); }
  for (let i = 0; i < 40; i++) { const x = -160 + r() * 320, z = -166 + r() * 4; if (i % 5 === 4) barrel(b, x, 2.45, z, 0.6, 1.2, 0x84582e); else bale(b, x, 2.45, z, 1.4, 1.2, 1.6, r() * 0.4); }
  ship(b, -70, -180, Math.PI / 2, WY.river, 'steamer'); ship(b, 60, -181, Math.PI / 2, WY.river); ship(b, 170, -182, Math.PI / 2, WY.river);
  // Factors' Walk: iron footbridges from the top of the bluff to the warehouses' upper floors
  for (const B of R.buildings) if (B[5] === 'warehouse') { b.box(B[0], 6.1, -130, 2.4, 0.2, 12, IRON); for (const s of [-1.15, 1.15]) { b.box(B[0] + s, 7.15, -130, 0.07, 0.07, 12, IRON); for (let z = -136; z <= -124; z += 1.5) b.box(B[0] + s, 6.65, z, 0.06, 1.0, 0.06, IRON); } }
  for (const x of W.SV_RAMPS) for (let z = -158; z < -118; z += 3) { b.box(x - 4.3, hf(x - 4.3, z) + 0.5, z, 0.3, 1.0, 3.0, 0x7a6a5a); b.box(x + 4.3, hf(x + 4.3, z) + 0.5, z, 0.3, 1.0, 3.0, 0x7a6a5a); }
  // the squares: a fountain or a monument in each, benches round it
  SQ().forEach((q, i) => { const cx = (q.x0 + q.x1) / 2, cz = (q.z0 + q.z1) / 2, y = hf(cx, cz);
    if (i % 3 === 0) { b.box(cx, y + 0.2, cz, 3.6, 0.4, 3.6, 0xa8a090); b.box(cx, y + 1.1, cz, 2.6, 1.8, 2.6, 0xd8d0c0); b.box(cx, y + 2.1, cz, 3.0, 0.3, 3.0, 0xf0ead8); b.cyl(cx, y + 6.6, cz, 1.0, 8.8, 0xe0d8c8, 4, 0.62); b.geo(CONE4, cx, y + 11.6, cz, 0.64, 1.2, 0.64, 0xf0ead8);
      for (const [dx, dz, a] of [[0, 1.31, 0], [0, -1.31, 0], [1.31, 0, 1], [-1.31, 0, 1]]) { b.box(cx + dx, y + 1.1, cz + dz, a ? 0.06 : 1.3, 0.9, a ? 1.3 : 0.06, 0x8a7434); } }
    else if (i % 3 === 1) { b.cyl(cx, y + 0.4, cz, 3.6, 0.8, 0xd8d0c0, 16); glow.box(cx, y + 0.82, cz, 5.0, 0.04, 5.0, 0x6a9ab0); b.cyl(cx, y + 1.6, cz, 0.4, 2.4, 0xd8d0c0, 8); b.cyl(cx, y + 2.9, cz, 0.7, 0.3, 0xd8d0c0, 12, 1.4); b.cyl(cx, y + 3.6, cz, 0.2, 1.4, 0xd8d0c0, 6); b.cyl(cx, y + 0.86, cz, 3.8, 0.14, 0xf0ead8, 16); b.cyl(cx, y + 4.45, cz, 0.3, 0.4, 0x6a9ab0, 6, 0.04);
      for (let k = 0; k < 6; k++) { const a = k * 1.047; rod(b, cx + Math.cos(a) * 1.35, y + 3.0, cz + Math.sin(a) * 1.35, cx + Math.cos(a) * 2.1, y + 0.95, cz + Math.sin(a) * 2.1, 0.07, 0x9ac0d0); } }
    else { const br = 0x4a6050; b.box(cx, y + 0.2, cz, 4.0, 0.4, 4.0, 0x9a9284); b.box(cx, y + 1.3, cz, 3.0, 1.9, 3.0, 0xb0a898); b.box(cx, y + 2.4, cz, 3.4, 0.3, 3.4, 0xc8c0b0);
      for (const s of [-0.24, 0.24]) b.box(cx + s, y + 3.1, cz, 0.3, 1.2, 0.34, br); b.box(cx, y + 4.2, cz, 0.9, 1.1, 0.5, br); tbox(b, cx, y + 3.9, cz - 0.36, 1.0, 1.7, 0.14, 0x3a4a40, 0, 0.25); b.box(cx, y + 5.0, cz, 0.42, 0.46, 0.42, br); b.box(cx, y + 5.28, cz, 0.74, 0.1, 0.74, 0x3a4a40);
      rod(b, cx + 0.5, y + 4.6, cz, cx + 1.15, y + 5.5, cz + 0.2, 0.22, br); rod(b, cx + 1.15, y + 5.5, cz + 0.2, cx + 1.35, y + 6.7, cz + 0.4, 0.07, 0xc8a040); rod(b, cx - 0.5, y + 4.6, cz, cx - 0.8, y + 3.7, cz + 0.25, 0.22, br); }
    for (const [dx, dz, a] of [[0, 7.5, 0], [0, -7.5, 0], [7.5, 0, Math.PI / 2], [-7.5, 0, Math.PI / 2]]) { b.box(cx + dx, y + 0.45, cz + dz, 2.4, 0.12, 0.6, 0x5a4430, a); b.box(cx + dx, y + 0.2, cz + dz, 2.2, 0.4, 0.1, 0x2a2a2a, a); } });
  // Forsyth Park: the white fountain, ironwork round its basin
  { const y = hf(0, 215); b.cyl(0, y + 0.5, 215, 7.0, 1.0, 0xe0d8c8, 20); glow.box(0, y + 1.02, 215, 11.6, 0.04, 11.6, 0x6a9ab0); b.cyl(0, y + 1.6, 215, 1.6, 2.4, WHITE, 10); b.cyl(0, y + 3.0, 215, 3.6, 0.4, WHITE, 16); b.cyl(0, y + 4.2, 215, 0.7, 2.2, WHITE, 8); b.cyl(0, y + 5.4, 215, 2.0, 0.3, WHITE, 12); b.cyl(0, y + 6.5, 215, 0.3, 2.0, WHITE, 6); b.box(0, y + 7.8, 215, 0.6, 1.0, 0.6, WHITE);
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.28; b.box(Math.cos(a) * 7.3, y + 1.4, 215 + Math.sin(a) * 7.3, 0.08, 0.1, 2.9, 0x1e1e20, -a); for (let q = -1; q <= 1; q++) { const aa = a + q * 0.13; b.box(Math.cos(aa) * 7.3, y + 1.2, 215 + Math.sin(aa) * 7.3, 0.08, 0.7, 0.08, 0x1e1e20); b.box(Math.cos(aa) * 7.3, y + 1.6, 215 + Math.sin(aa) * 7.3, 0.14, 0.16, 0.14, 0x8a7434); } }
    b.cyl(0, y + 1.12, 215, 7.3, 0.24, 0xf0ead8, 20); for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.785, px = Math.cos(a) * 4.4, pz = 215 + Math.sin(a) * 4.4; b.box(px, y + 1.5, pz, 0.6, 1.0, 0.9, 0x6a8a7a, -a); b.box(px, y + 2.2, pz, 0.4, 0.5, 0.4, 0x6a8a7a, -a); rod(b, px, y + 2.3, pz, Math.cos(a) * 2.2, y + 1.2, 215 + Math.sin(a) * 2.2, 0.09, 0x9ac0d0); } }
  // Colonial Park and Bonaventure: tombs, iron fences, angels; a brick wall round Colonial Park
  { const c = CP; for (const [x0, z0, x1, z1] of [[c[0], c[2], c[1], c[2]], [c[0], c[3], c[1], c[3]], [c[1], c[2], c[1], c[3]]]) { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0); for (let t = 2; t < L; t += 4) { if (Math.abs(t - L / 2) < 4) continue; const x = x0 + (x1 - x0) * t / L, z = z0 + (z1 - z0) * t / L; b.box(x, hf(x, z) + 0.8, z, 0.5, 1.6, 4.1, BRICKR, a); } }
    for (let z = c[2]; z < c[3]; z += 4) if (Math.abs(z - (c[2] + c[3]) / 2) > 5) b.box(c[0], hf(c[0], z) + 0.8, z + 2, 0.5, 1.6, 4.1, BRICKR); }
  for (let i = 0; i < 26; i++) { const x = CP[0] + 4 + r() * (CP[1] - CP[0] - 8), z = CP[2] + 4 + r() * (CP[3] - CP[2] - 8); if (!W.blocked(x, z, 2, map)) Sx.tomb(b, hf, x, z, r() * 0.4, r, i < 2); }
  for (let i = 0; i < 40; i++) { const a = r() * 6.28, d = 6 + r() * (BN[2] - 8), x = BN[0] + Math.cos(a) * d, z = BN[1] + Math.sin(a) * d; Sx.tomb(b, hf, x, z, r() * 6.28, r, i < 4); }
  for (let i = 0; i < 6; i++) { const a = r() * 6.28, d = 8 + r() * (BN[2] - 12), x = BN[0] + Math.cos(a) * d, z = BN[1] + Math.sin(a) * d, y = hf(x, z); b.box(x, y + 0.6, z, 1.2, 1.2, 1.2, 0xd8d0c0); b.box(x, y + 2.0, z, 0.6, 1.6, 0.4, 0xece8de); b.box(x, y + 2.9, z, 0.3, 0.3, 0.3, 0xece8de); const a2 = r(); for (const s of [-1, 1]) { tbox(b, x + s * 0.55 * Math.cos(a2), y + 2.5, z - 0.22 - s * 0.55 * Math.sin(a2), 0.7, 0.5, 0.07, 0xece8de, a2, 0, s * 0.6); tbox(b, x + s * 0.95 * Math.cos(a2), y + 2.25, z - 0.22 - s * 0.95 * Math.sin(a2), 0.24, 0.9, 0.06, 0xdcd8ce, a2, 0, s * 0.2); } b.box(x, y + 1.3, z, 0.9, 0.2, 0.7, 0xf0ece0); }
  for (let i = 0; i < 4; i++) { const a = r() * 6.28, d = 10 + r() * 24, px = BN[0] + Math.cos(a) * d, pz = BN[1] + Math.sin(a) * d; ironFence(b, hf, px - 3, pz - 3, px + 3, pz - 3); ironFence(b, hf, px - 3, pz + 3, px + 3, pz + 3); ironFence(b, hf, px - 3, pz - 3, px - 3, pz + 3); ironFence(b, hf, px + 3, pz - 3, px + 3, pz + 3); }
  // the Central of Georgia: the line north from the depot, the brick roundhouse and its turntable, a train in the yards
  rails(b, hf, [[W.SV_RAIL_X, -100], [W.SV_RAIL_X, 334]], 1.5);
  { const cx = -262, cz = 140, y = hf(cx, cz); for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k - 4) * 0.26, x = cx + Math.cos(a) * -18, z = cz + Math.sin(a) * -18; b.box(x, y + 3.5, z, 5.2, 7, 12, BRICKR, -a + Math.PI / 2); b.box(x, y + 7.2, z, 5.6, 0.4, 12.6, 0x5a5a58, -a + Math.PI / 2); glow.box(x + Math.cos(a) * 6.1, y + 4.5, z + Math.sin(a) * 6.1, 2.4, 1.6, 0.06, WIN); }
    b.cyl(cx, y - 0.1, cz, 7, 0.4, 0x3a3430, 18); b.box(cx, y + 0.25, cz, 14, 0.3, 1.6, 0x4a4a4e); rails(b, hf, [[W.SV_RAIL_X, cz], [cx + 7, cz]], 1.5); }
  { const X = W.SV_RAIL_X, y = hf(X, 160) + 0.3; b.box(X, y + 1.6, 154, 2.4, 2.4, 6, 0x1e1e22); b.cyl(X, y + 3.4, 152, 0.32, 1.6, 0x1e1e22, 6); for (let k = 0; k < 3; k++) { b.box(X, y + 1.8, 162 + k * 7.4, 2.6, 2.8, 7, 0x6a2a22); for (let w = 0; w < 4; w++) for (const s of [-1, 1]) glow.box(X + s * 1.32, y + 2.2, 159.6 + k * 7.4 + w * 1.5, 0.06, 0.8, 0.9, WIN); } }
  // dead snags and a rowboat in the marsh, Hutchinson Island's rice-field dikes across the river
  for (let i = 0; i < 12; i++) { const x = 220 + r() * 110, z = -130 + r() * 90; if (W.SV_MARSHK(x, z) < 0.6) continue; const y = hf(x, z); b.cyl(x, y + 2.5, z, 0.2, 5, 0x6a6458, 5, 0.3); b.box(x + 0.6, y + 4.0, z, 1.4, 0.12, 0.12, 0x6a6458, r() * 6, 0, 0.6); }
  Sx.pirogue(b, 262, -96, WY.marsh, 0.8, 0x5a4a3a);
  for (let x = -330; x < 330; x += 40) { const z = rz(x) - 60; b.box(x, hf(x, z) + 0.4, z, 38, 0.8, 1.2, 0x4a5a3a); }
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  // gas lamps along Bay Street, River Street and round the squares
  const lp = []; for (let x = -156; x <= 156; x += 16) lp.push([x, -106.5]); for (let x = -164; x <= 164; x += 20) lp.push([x + 6, -149]);
  for (const q of SQ()) for (const [dx, dz] of [[-12, -12], [12, 12]]) lp.push([(q.x0 + q.x1) / 2 + dx, (q.z0 + q.z1) / 2 + dz]);
  for (const x of [-30, 30]) for (let z = 184; z < 280; z += 24) lp.push([x, z]);
  lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.6, map) && !svStreet(p[0], p[1])));
  // live oaks hung with Spanish moss: in the squares, down the avenues, round Forsyth Park, all through Bonaventure
  const oaks = [];
  for (const q of SQ()) for (const [dx, dz] of [[-10, -10], [10, -10], [-10, 10], [10, 10]]) oaks.push([(q.x0 + q.x1) / 2 + dx + (r() - 0.5) * 2, (q.z0 + q.z1) / 2 + dz + (r() - 0.5) * 2]);
  for (const z of [-28, 52, 132]) for (let x = -158; x <= 158; x += 12) { const zz = z + 0.5; if (r() < 0.45 && !W.blocked(x, zz + 3.8, 1.6, map) && !svStreet(x, zz + 3.8)) oaks.push([x, zz + 3.8]); }
  for (const x of [-38, 38]) for (let z = 180; z < 282; z += 11) oaks.push([x + (r() - 0.5) * 2, z]);
  for (let i = 0; i < 70; i++) { const a = r() * 6.28, d = 4 + r() * (BN[2] - 4), x = BN[0] + Math.cos(a) * d, z = BN[1] + Math.sin(a) * d; if (!W.blocked(x, z, 2, map)) oaks.push([x, z]); }
  for (let i = 0; i < 12; i++) { const x = CP[0] + 6 + r() * (CP[1] - CP[0] - 12), z = CP[2] + 6 + r() * (CP[3] - CP[2] - 12); if (!W.blocked(x, z, 2, map)) oaks.push([x, z]); }
  const place = placer(r, hf, map), land = (x, z) => z - rz(x) > 26 && hf(x, z) > 1.2;
  for (const p of place(90, (x, z) => land(x, z) && !svStreet(x, z, 3) && (x < -205 || x > 170 || z > 175) && !inBona(x, z) && !inColPark(x, z) && W.SV_MARSHK(x, z) < 0.3 && Math.abs(x - W.SV_RAIL_X) > 6 && Math.hypot(x + 262, z - 140) > 26)) oaks.push(p);
  Sx.mossTrees(group, hf, r, oaks.filter(p => !W.blocked(p[0], p[1], 1.2, map) && !svStreet(p[0], p[1])), 'oak');
  const inst = instancer(group), sg = Sx.southGeos();
  gaTrees(group, hf, r, place(40, (x, z) => land(x, z) && !svStreet(x, z, 2) && (inForsyth(x, z) || inSquare(x, z, -3))), 'magnolia');
  inst(sg.palm, vcol(G.windMatFor(0xffffff)), place(260, (x, z) => (land(x, z) && !svStreet(x, z, 1) && (inSquare(x, z) || inForsyth(x, z)) && !sqPath(x, z)) || (W.SV_MARSHK(x, z) > 0.2 && W.SV_MARSHK(x, z) < 0.6)), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.05, p[1]); const s = 0.9 + r() * 0.7; o.scale.set(s, s, s); o.rotation.y = r() * 6.28; const v = 0.8 + r() * 0.2; c.setRGB(0.36 * v, 0.5 * v, 0.28 * v); }, true);
  // spartina grass in the marsh and on Hutchinson Island
  inst(sg.cane, G.windMatFor(0xffffff), place(1500, (x, z) => (W.SV_MARSHK(x, z) > 0.5 || z - rz(x) < -26) && hf(x, z) > 0.35), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.3 + r() * 0.14; o.scale.set(s * 1.5, s, s * 1.5); o.rotation.y = r() * 6.28; c.setRGB(0.6 + r() * 0.1, 0.62, 0.34); }, true);
  headstones(group, hf, r, (() => { const o = []; for (let i = 0; i < 90; i++) { const inC = i < 30, x = inC ? CP[0] + 3 + r() * (CP[1] - CP[0] - 6) : BN[0] + (r() - 0.5) * BN[2] * 1.6, z = inC ? CP[2] + 3 + r() * (CP[3] - CP[2] - 6) : BN[1] + (r() - 0.5) * BN[2] * 1.6; if ((inC || inBona(x, z)) && !W.blocked(x, z, 0.5, map)) o.push([x, z, 0]); } return o; })());
}

G.regionStyles.georgia = buildGeorgia; G.regionStyles.savannah = buildSavannah;
G.rx.georgia = { gaGeos, gaTrees, headstones, ironFence, fenceLine, tent, pool, water };

// ---------------- quest pickups ----------------
const PICK = { ledger: 1, bonds: 1, letter: 1, cotton: 1 };
const baseModel = G.makeModel;
G.makeModel = function (info) {
  if (info.k !== 'o' || !PICK[info.ty]) return baseModel(info);
  const g = new T.Group(), L = (c, e) => new T.MeshLambertMaterial(Object.assign({ color: c }, e ? { emissive: e } : {}));
  if (info.ty === 'ledger') { const bk = new T.Mesh(new T.BoxGeometry(0.5, 0.12, 0.36), L(0x5a2a22)); bk.position.y = 0.06; bk.rotation.y = 0.3; g.add(bk); const pg = new T.Mesh(new T.BoxGeometry(0.46, 0.08, 0.32), L(0xe8e0c8, 0x202018)); pg.position.set(0.02, 0.07, 0); pg.rotation.y = 0.3; g.add(pg); g.userData.h = 0.4; }
  else if (info.ty === 'bonds') { const s = new T.Mesh(new T.BoxGeometry(0.5, 0.36, 0.18), L(0x5a3a22)); s.position.y = 0.18; g.add(s); const fl = new T.Mesh(new T.BoxGeometry(0.52, 0.04, 0.2), L(0x4a2a18)); fl.position.set(0, 0.36, 0.02); g.add(fl); const pp = new T.Mesh(new T.BoxGeometry(0.4, 0.1, 0.04), L(0xe8dcb0, 0x302810)); pp.position.set(0, 0.4, -0.04); g.add(pp); g.userData.h = 0.6; }
  else if (info.ty === 'letter') { const lt = new T.Mesh(new T.BoxGeometry(0.34, 0.02, 0.22), L(0xe0d4b0, 0x302818)); lt.position.y = 0.04; lt.rotation.set(0.1, 0.5, 0); g.add(lt); const sl = new T.Mesh(new T.BoxGeometry(0.06, 0.025, 0.06), L(0x8a2018)); sl.position.set(0, 0.06, 0); g.add(sl); g.userData.h = 0.3; }
  else { const s = new T.Mesh(new T.CylinderGeometry(0.2, 0.24, 0.5, 8), L(0xd8ccb0)); s.position.y = 0.25; g.add(s); const t = new T.Mesh(new T.BoxGeometry(0.16, 0.12, 0.02), L(0xc8a860)); t.position.set(0.22, 0.3, 0); g.add(t); const wisp = new T.Mesh(new T.IcosahedronGeometry(0.14, 0), L(0xf8f4ec)); wisp.position.y = 0.55; g.add(wisp); g.userData.h = 0.7; }
  g.userData.obj = true; g.userData.spin = 0;
  return g;
};
})();
