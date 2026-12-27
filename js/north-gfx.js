// SUNDOWN REACH - 0.37: drawing the North. The Minnesota frontier (log cabins and a Land Office at St. Cloud, the granite
// quarry, wheat and haystacks on the claims, the Anoka sawmill with its log decks and the log drive on the Rum River,
// Camp Seven in the white pines with birch and tamarack in autumn colour, Big Pine Lake and the frozen pond) and
// Minneapolis at St. Anthony Falls (the stone flour mills, the falls and the timber apron, the suspension bridge to
// Nicollet Island, the railroad bridge below the falls, the log boom, the mill yards, elm-lined streets). Same budget as
// the other homelands: one merged mesh for the buildings, one for the glowing windows, instanced plants and lamps, at
// most four lights per map.
'use strict';
(() => {
const D = WWD, W = WWW;
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.rx || !G.rx.east || !G.rx.south) return;
const T = THREE, { placer, instancer, windows, pick, vcol } = G.rx;
const E = G.rx.east, Sx = G.rx.south, { roofAt, GABLE, CONE8, HEMI, lamps, ship, rails, ribbon, IRON, SLATE, SHINGLE, WIN, LEAF } = E;
const sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const TX = G.TEXSETS; if (TX) { TX.minnesota = ['grass', 'granite', 'leaf', 'road', 'mud']; TX.minneapolis = ['grass', 'granite', 'leaf', 'flagstone', 'cobble']; }
const LOG = [0x6a4a30, 0x5a3e28], STONE = 0xb8b0a0, STONED = 0x9a9284;
const K = G.rx.kinds, K3 = G.rx.pulp;

// ---------------- building kinds ----------------
// a log cabin: stacked logs with notched corners, a shingle roof, a fieldstone chimney
K.cabin = (F, c) => {
  const { r, L, Dp, v, h } = c, hh = Math.min(h, 4.4), n = Math.round(hh / 0.44), tone = r() < 0.5 ? 0 : 0x080604;
  for (let i = 0; i < n; i++) { const col = LOG[i % 2] + tone; const j = (i % 3) * 0.14; F.box(0, 0.22 + i * 0.44, v - 0.2, L + 0.5 + j, 0.42, 0.42, col); F.box(0, 0.22 + i * 0.44, -v + 0.2, L + 0.6 - j, 0.42, 0.42, col); F.box(-L / 2 + 0.2, 0.22 + i * 0.44 + 0.22, 0, 0.42, 0.42, Dp + 0.6 - j, col); F.box(L / 2 - 0.2, 0.22 + i * 0.44 + 0.22, 0, 0.42, 0.42, Dp + 0.5 + j, col); }
  F.box(0, hh / 2, 0, L - 0.6, hh, Dp - 0.6, 0x4a3422);
  roofAt(F, GABLE, 0, hh, 0, L + 0.8, 2.6, Dp + 1.0, pick(r, [SHINGLE, 0x4a4038, 0x5a4a3a]));
  F.box(0, 1.1, v + 0.02, 1.0, 2.2, 0.08, 0x3a2414); F.glow(L / 4, 1.5, v + 0.02, 0.8, 0.8, 0.06, WIN); if (L > 12) F.glow(-L / 4, 1.5, v + 0.02, 0.8, 0.8, 0.06, WIN);
  F.box(L / 2 - 0.4, (hh + 2.6) / 2, -0.4, 1.0, hh + 2.6, 1.0, 0x8a8478);
  { for (let i = 0; i < 9; i++) { const [X, Z] = F.P(L / 2 + 0.15 + (i % 2) * 0.06, -0.4 + (i % 3 - 1) * 0.45); c.b.geo(K3.rockGeo(2), X, F.y + 0.35 + Math.floor(i / 3) * 0.75, Z, 0.42, 0.4, 0.42, 0x9a9488, i); }
    const [ex, ez] = F.P(0, v), [ox, oz] = F.P(0, v + 1); K3.skull(c.b, ex + (ox - ex) * 0.15, F.y + 2.75, ez + (oz - ez) * 0.15, Math.atan2(ox - ex, oz - ez), 0.9);
    F.box(0, 2.3, v + 0.06, 1.35, 0.18, 0.14, LOG[0]);
    for (let i = 0; i < 6; i++) { const [X, Z] = F.P(-L / 2 - 0.55, -1.2 + (i % 3) * 0.42 + Math.floor(i / 3) * 0.2); c.b.cyl(X, F.y + 0.22 + Math.floor(i / 3) * 0.38, Z, 0.2, 0.42, i % 2 ? 0x8a6a44 : 0xb89468, 6); } }
  if (F.label && L > 12) { F.box(0, 2.6, v + 1.1, L * 0.7, 0.12, 2.2, SHINGLE, 0.12); for (const s of [-1, 1]) F.box(s * L * 0.33, 1.3, v + 2.1, 0.2, 2.6, 0.2, LOG[0]); }
};
// a sawmill: a long timber shed, a log ramp, a smokestack and a heap of sawdust
K.sawmill = (F, c) => {
  const { b, L, Dp, v, h } = c, hh = Math.min(h, 7);
  F.box(0, hh / 2, -1, L, hh, Dp - 2, 0x7a5a3e); roofAt(F, GABLE, 0, hh, -1, L + 0.6, 2.8, Dp - 1.2, 0x5a5a58);
  F.box(0, 1.6, v - 1.94, L - 2, 3.0, 0.1, 0x2a1a10); F.glow(-L / 4, 2, v - 1.95, 2, 1.2, 0.06, 0xffc070);
  F.box(L / 2 - 2, 1.4, v + 1.0, 1.6, 0.3, 6, 0x6a5038, 0.35);
  const [X, Z] = F.P(-L / 2 + 2, -v + 2); K3.stack(b, X, F.y, Z, 0.65, hh * 2 + 6, 0x34302e);
  // the great toothed saw blade hung on the front, and posts and a beam across the saw floor
  { const [ax, az] = F.P(L / 4, v - 1.8), [ox, oz] = F.P(L / 4, v - 0.8), yaw = Math.atan2(ox - ax, oz - az);
    K3.place(b, ax, F.y + 4.2, az, yaw, (l) => { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, a1 = a + 0.39, p = (t, rr) => [Math.cos(t) * rr, Math.sin(t) * rr, 0.06]; K3.tris(l, [[0, 0, 0.06], p(a, 1.2), p(a1, 1.2), p(a, 1.2), p(a + 0.08, 1.55), p(a1, 1.2)], i % 2 ? 0xb8b8c0 : 0xa0a0aa); } l.box(0, 0, 0.1, 0.4, 0.4, 0.12, 0x3a2a20); }); }
  for (let i = 0; i <= 4; i++) F.box(-L / 2 + 0.3 + i * (L - 0.6) / 4, 1.7, v - 1.8, 0.34, 3.4, 0.34, 0x5a3e28);
  F.box(0, 3.45, v - 1.8, L, 0.34, 0.4, 0x5a3e28);
  const [sx, sz] = F.P(-L / 2 - 2, v); b.geo(CONE8, sx, F.y + 1.2, sz, 2.4, 2.4, 2.4, 0xd8b878);
};
// a stone flour mill: tall limestone walls with rows of small windows, a parapet, a roof house for the elevators
K.mill = (F, c) => {
  const { b, glow, r, L, Dp, v, h } = c, col = pick(r, [STONE, STONED, 0xa8a090]);
  F.box(0, h / 2, 0, L, h, Dp, col); F.box(0, h + 0.4, 0, L + 0.3, 0.8, Dp + 0.3, STONED);
  const fl = Math.floor(h / 2.6); for (let f = 0; f < fl; f++) { const n = Math.floor(L / 2.2); for (let i = 0; i < n; i++) { const u = -L / 2 + (i + 0.5) * L / n; if (r() < 0.55) F.glow(u, 1.6 + f * 2.6, v + 0.04, 0.7, 1.2, 0.06, WIN); else F.box(u, 1.6 + f * 2.6, v + 0.04, 0.7, 1.2, 0.06, 0x2a2420); } }
  const [X, Z] = F.P(0, -1); b.box(X, F.y + h + 2.4, Z, L * 0.4, 3.2, Dp * 0.5, col); b.geo(GABLE, X, F.y + h + 4, Z, L * 0.44, 1.6, Dp * 0.54, SLATE);
  F.box(0, h - 1.6, v + 0.1, L * 0.8, 1.2, 0.12, 0x2a2420); F.box(0, h - 1.6, v + 0.16, L * 0.76, 0.8, 0.04, 0xe8e0d0);
  F.box(0, 2.0, v + 0.06, 3.2, 4.0, 0.1, 0x3a2a1a);
  for (let i = 0; i <= 4; i++) { F.box(-L / 2 + i * L / 4, h / 2, v + 0.14, 0.55, h, 0.3, STONED); F.box(-L / 2 + i * L / 4, h + 1.1, v - 0.1, 0.8, 0.8, 0.8, STONE); }
  F.box(0, h - 0.4, v + 1.1, 0.34, 0.34, 2.2, 0x5a3e28); F.box(0, h - 2.8, v + 2.0, 0.07, 4.6, 0.07, 0x2a241c); F.box(0, h - 5.4, v + 2.0, 0.9, 0.9, 0.7, 0xd8c8a0);
  for (let i = 0; i < 4; i++) { const [bx, bz] = F.P(-L / 2 + 1 + i * 0.95, v + 0.8); K3.barrel(b, bx, F.y, bz, 0.42, 1.05, 0x8a6a44); }
  if (F.label) c.lamp(0, 3, v + 2.4);
};

// ---------------- trees of the North ----------------
const tagT = (g, k, m, of) => { g.userData.tree = k; g.userData.treeTint = m || 'mul'; if (of) g.userData.mossOf = of; return g; };   // 0.51: marks a tree shape for js/trees.js
function northGeos() {
  if (G._northTrees) return G._northTrees;
  const ico = new T.IcosahedronGeometry(1, 0), cone = (rr, hh, s) => new T.ConeGeometry(rr, hh, s || 6);
  // paper birch: a white trunk with dark marks, a light crown carried in the vertex colours
  const bi = new G.Builder(); bi.cyl(0, 3.2, 0, 0.16, 6.4, 0xe8e4dc, 6, 0.22); for (const yy of [1.4, 2.8, 4.1]) bi.box(0, yy, 0.18, 0.2, 0.06, 0.05, 0x2a2420);
  bi.geo(ico, 0, 6.8, 0, 1.8, 2.2, 1.8, 0xd8b840); bi.geo(ico, 0.8, 5.8, 0.4, 1.3, 1.4, 1.3, 0xc8a830); bi.geo(ico, -0.7, 6.0, -0.5, 1.2, 1.3, 1.2, 0xe0c048);
  // eastern white pine: a tall straight trunk and layered, windswept tiers
  const wp = new G.Builder(); wp.cyl(0, 6, 0, 0.3, 12, 0x5a4a3a, 6, 0.48);
  for (const [yy, s, dx] of [[6.5, 3.2, 0.6], [9.0, 2.7, -0.4], [11.4, 2.2, 0.5], [13.4, 1.5, 0]]) wp.geo(cone(1, 1.6, 7), dx, yy, 0, s, 1.4, s * 0.8, 0x30502e);
  // tamarack: a narrow golden spire in the bog
  const tm = new G.Builder(); tm.cyl(0, 2.5, 0, 0.14, 5, 0x5a4a3a, 5, 0.2); tm.geo(cone(1.4, 6.5, 6), 0, 5.6, 0, 1, 1, 1, 0xc8a040);
  const stump = new G.Builder(); stump.cyl(0, 0.35, 0, 0.4, 0.7, 0x6a5038, 7, 0.5); stump.cyl(0, 0.71, 0, 0.38, 0.02, 0xc8a878, 7);
  const log = new T.CylinderGeometry(0.35, 0.35, 5, 7).rotateZ(Math.PI / 2);
  const stack = new T.ConeGeometry(1.4, 2.6, 8); stack.translate(0, 1.3, 0);
  return (G._northTrees = { birch: tagT(bi.mesh().geometry, 'birch'), wpine: tagT(wp.mesh().geometry, 'wpine'), tamarack: tagT(tm.mesh().geometry, 'tamarack'), stump: stump.mesh().geometry, log, stack });
}
function northTrees(group, hf, r, pts, kind) {
  const g = northGeos(), inst = instancer(group);
  inst(g[kind], vcol(G.windMatFor(0xffffff)), pts, (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.2, p[1]); const s = (p[2] || 0.75 + r() * 0.5); o.scale.set(s, s * (0.85 + r() * 0.3), s); o.rotation.y = r() * 6.28; const v = 0.82 + r() * 0.3, hue = (r() - 0.5) * 0.14; c.setRGB(v * (1 + hue), v, v * (1 - hue)); }, true);
}
function logs(group, hf, r, pts, wy) {   // logs floating in the river, or decked on the bank when wy is null
  const g = northGeos(), inst = instancer(group);
  inst(g.log, new T.MeshLambertMaterial({ color: 0xffffff }), pts, (o, p, c) => { o.position.set(p[0], wy == null ? hf(p[0], p[1]) + 0.35 + (p[2] || 0) : wy + 0.05, p[1]); o.rotation.y = p[3] != null ? p[3] : r() * 6.28; const v = 0.75 + r() * 0.3; c.setRGB(0.5 * v, 0.36 * v, 0.24 * v); });
}
const water = () => new T.MeshPhongMaterial({ color: 0x3e5a66, specular: 0x8aa0aa, shininess: 70, emissive: 0x08141a, transparent: true, opacity: 0.9 });
const pool = (group, x, z, rx, rz, y, mat) => { const m = new T.Mesh(new T.CircleGeometry(1, 28).rotateX(-Math.PI / 2), mat); m.position.set(x, y, z); m.scale.set(rx, 1, rz); m.receiveShadow = true; group.add(m); return m; };
const fenceLine = (b, hf, x0, z0, x1, z1) => K3.fence(b, hf, x0, z0, x1, z1, null, { split: true, skull: true });

// ================= the Minnesota frontier =================
const FIELDS = [[-120, -180, -80, -100], [20, -230, 44, -190], [-150, 170, -90, 220], [-60, 10, 20, 46]];
const fieldAt = (x, z) => FIELDS.some(f => x > f[0] && x < f[2] && z > f[1] && z < f[3]);
function mnCol(x, z, h, sl, c) {
  let r = 0.44, g = 0.47, b = 0.25; const n = W.noise(x / 26, z / 26) * 0.05; r += n; g += n; b += n * 0.5;
  const wd = W.MN_WOODS(x, z); r = r * (1 - wd * 0.5) + 0.32 * wd * 0.5; g = g * (1 - wd * 0.5) + 0.36 * wd * 0.5; b = b * (1 - wd * 0.5) + 0.22 * wd * 0.5;
  const q = W.MN_QUARRY, dq = Math.hypot(x - q[0], z - q[1]); if (dq < q[2]) { const k = sat((q[2] - dq) / 6); r = r * (1 - k) + 0.7 * k; g = g * (1 - k) + 0.6 * k; b = b * (1 - k) + 0.56 * k; }
  const wet = sat((1.4 - h) / 1.6); r = r * (1 - wet) + 0.34 * wet; g = g * (1 - wet) + 0.32 * wet; b = b * (1 - wet) + 0.24 * wet;
  if (fieldAt(x, z)) { const f = Math.floor((x + 400) / 14) % 2; r += f ? 0.22 : 0.16; g += f ? 0.14 : 0.08; b -= 0.02; }
  for (const s of G.STREETS.minnesota || []) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) { r = 0.5; g = 0.44; b = 0.34; break; }
  if (Sx.segD(x, z, W.MN_ROAD) < 2.8 || Sx.segD(x, z, W.MN_TOTE) < 2.2) { r = 0.48; g = 0.42; b = 0.32; }
  c.setRGB(r, g, b);
}
function mnSplat(x, z, h, sl, o) {
  let road = 0; for (const s of G.STREETS.minnesota) if (x > s.x0 - 1 && x < s.x1 + 1 && z > s.z0 - 1 && z < s.z1 + 1) { road = 0.95; break; }
  if (!road) { const d = Math.min(Sx.segD(x, z, W.MN_ROAD), Sx.segD(x, z, W.MN_TOTE) + 0.6); road = 0.85 * sat((3.4 - d) / 1.4); }
  const q = W.MN_QUARRY, rock = sat((q[2] + 2 - Math.hypot(x - q[0], z - q[1])) / 6) + sat((sl - 0.8) * 2);
  o[0] = sat(rock) * (1 - road); o[1] = sat(W.MN_WOODS(x, z) * 0.9 + W.noise(x / 40, z / 40) * 0.3) * (1 - road) * (1 - sat(rock)); o[2] = road; o[3] = sat((1.6 - h) / 1.2) * (1 - road);
  return 0.94 + W.noise(x / 90, z / 90) * 0.1;
}
function buildMinnesota(group, R) {
  const hf = R.height, r = D.rng(1858), map = 'minnesota', mx = W.MN_MISS, rz = W.MN_RUM, RX = W.MN_RAIL_X, WY = W.MN_WATER, LK = W.MN_LAKE;
  G.STREETS.minnesota = R.streets; G.SPLAT.minnesota = mnSplat;
  G.ROADS.minnesota = [W.MN_ROAD, W.MN_TOTE].flatMap(P => P.slice(1).map((p, i) => [P[i], p]));
  G.buildTerrainFor(hf, mnCol, group, R.buildings, 1e5, map);
  const b = new G.Builder(), glow = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) E.drawEast(B, b, glow, hf, r, lights, group);
  // the water: the Mississippi, the Rum, Big Pine Lake, the frozen pond, the bog
  const wm = water(), mp = [], rp = []; for (let z = -340; z <= 340; z += 6) mp.push([mx(z), z]); ribbon(group, wm, mp, 26, () => WY.river);
  for (let x = -340; x <= mx(rz(60)) - 6; x += 6) rp.push([x, rz(x)]); ribbon(group, wm, rp, 8.4, () => WY.rum);
  pool(group, LK[0], LK[1], LK[2] + 4, (LK[2] + 4) / 1.2, WY.lake, wm);
  pool(group, -92, -88, 11, 8, hf(-92, -88) + 0.08, new T.MeshPhongMaterial({ color: 0xd8e8f0, specular: 0xffffff, shininess: 90, emissive: 0x203038 }));
  pool(group, -160, 236, 22, 16, hf(-160, 236) + 0.12, new T.MeshPhongMaterial({ color: 0x2e3a28, specular: 0x4a5a44, shininess: 40, transparent: true, opacity: 0.85 }));
  // the St. Paul and Pacific, its trestle over the Rum, and the telegraph
  rails(b, hf, [[RX, -334], [RX, 334]], 1.5); for (let z = -330; z < 330; z += 26) { const xx = RX - 5, y0 = hf(xx, z); b.box(xx, y0 + 4, z, 0.3, 8, 0.3, 0x4a3a2c); b.box(xx, y0 + 7.5, z, 0.2, 0.2, 2.4, 0x4a3a2c); }
  for (let k = -2; k <= 2; k++) { const z = rz(RX) + k * 4, y = hf(RX, z); b.box(RX, y - 1, z, 4.2, 2.6, 0.5, 0x4a3a2a); }
  Sx.bridge(b, hf, -30, rz(-30), 24, -Math.PI / 2, 2.8, 4.4);
  // the log drive: logs floating down the Rum and the Mississippi, and a jam at the bend
  const fl = []; for (let i = 0; i < 70; i++) { const x = -330 + r() * (mx(rz(0)) + 300); fl.push([x, rz(x) + (r() - 0.5) * 9, 0, Math.PI / 2 + (r() - 0.5) * 0.4]); }
  for (let i = 0; i < 60; i++) { const z = -320 + r() * 640; fl.push([mx(z) + (r() - 0.5) * 30, z, 0, (r() - 0.5) * 0.5]); }
  for (let i = 0; i < 26; i++) fl.push([-180 + (r() - 0.5) * 10, rz(-180) + (r() - 0.5) * 8, 0, r() * 3]);
  logs(group, hf, r, fl, WY.rum - 0.2);
  // log decks at the sawmill and at Camp Seven
  const deck = []; for (const [x0, z0] of [[24, 96], [-196, -30], [-226, -32], [-176, 34]]) for (let i = 0; i < 14; i++) deck.push([x0 + (i % 2) * 0.4, z0 + (i % 7) * 0.72, Math.floor(i / 7) * 0.62, 0]);
  logs(group, hf, r, deck.map(p => [p[0], p[1], p[2], Math.PI / 2]), null);
  // the river pigs' camp up the Rum: tents, a fire, peaveys leaning on a log pile
  for (const [x, z, a] of [[-218, 84, 0.3], [-206, 88, -0.4], [-196, 82, 1.2]]) { K3.tent(b, hf, x, z, a, 0xd8d0b8); }
  for (let i = 0; i < 4; i++) K3.beam(b, -212 + i * 1.1, hf(-212, 92), 93.5, -211.6 + i * 1.1, hf(-212, 92) + 3.2, 92, 0.13, 0x8a6a40);
  K3.barrel(b, -203, hf(-203, 80), 80, 0.45, 1.15); K3.crate(b, -214, hf(-214, 78), 78, 0.95, 0.4);
  glow.box(-208, hf(-208, 78) + 0.35, 78, 0.9, 0.5, 0.9, 0xff8030);
  // the granite quarry: a derrick and cut blocks
  { const [qx, qz] = W.MN_QUARRY, y = hf(qx, qz); K3.derrick(b, qx - 8, y, qz + 4, { h: 13, col: 0xb8a8a0 });
    for (let i = 0; i < 12; i++) b.box(qx + 6 + (i % 4) * 1.7, y + 0.6 + Math.floor(i / 4) * 1.1, qz - 6 + (r() - 0.5), 1.6, 1.0, 1.0, i % 3 ? 0xb8a8a0 : 0x9a8a84); }
  // crosses by the frozen pond, haystacks and fences on the claims, a well
  for (let i = 0; i < 6; i++) { const x = -78 + (i % 3) * 3, z = -100 - Math.floor(i / 3) * 3, y = hf(x, z); K3.grave(b, x, y, z, i); }
  for (const f of FIELDS) { fenceLine(b, hf, f[0], f[1], f[2], f[1]); fenceLine(b, hf, f[0], f[3], f[2], f[3]); fenceLine(b, hf, f[0], f[1], f[0], f[3]); }
  // Camp Seven: a big sled loaded with logs, the dinner horn on its post
  { const x = -200, z = 26, y = hf(x, z); for (const s of [-1, 1]) b.box(x + s * 1.2, y + 0.3, z, 0.2, 0.3, 6, 0x5a4430); b.box(x, y + 0.6, z, 3, 0.2, 5, 0x6a5038); for (let i = 0; i < 6; i++) { const u = i < 3 ? i - 1 : i < 5 ? (i - 3.5) : 0, yy = y + 1.15 + (i < 3 ? 0 : i < 5 ? 0.8 : 1.55); b.geo(northGeos().log, x + u * 0.85, yy, z, 1.05, 1.25, 1.25, i % 2 ? 0x7a5434 : 0x6a4a2e, Math.PI / 2); for (const e of [-1, 1]) b.geo(new T.CylinderGeometry(0.4, 0.4, 0.04, 7).rotateX(Math.PI / 2), x + u * 0.85, yy, z + e * 2.65, 1, 1, 1, 0xc8a070); } for (const s of [-1, 1]) K3.mule(b, x + s * 0.7, y, z + 5.4, 0, 0x5a3e2a); b.cyl(-186, hf(-186, 22) + 1.5, 22, 0.08, 3, 0x5a4430, 5); b.box(-186, hf(-186, 22) + 3, 22, 0.2, 0.2, 1.4, 0xc8a040, 0, 0.3); }
  K3.paint(b, hf);
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  const inst = instancer(group), ng = northGeos();
  const lp = []; for (let x = -74; x <= 14; x += 15) for (const z of [-156.5, -143.5]) lp.push([x, z]); for (let x = -60; x <= 6; x += 14) for (const z of [123.5, 136.5]) lp.push([x, z]);
  lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.6, map)));
  // the trees: white pine and birch in the North Woods, maples and oaks on the claims, tamarack in the bog, stumps where Camp Seven has cut
  const place = placer(r, hf, map), town = (x, z) => Math.hypot(x + 30, z + 150) < 52 || Math.hypot(x + 30, z - 130) < 50 || Math.hypot(x + 210, z) < 36;
  const dry = (x, z) => hf(x, z) > 1.6 && Math.abs(x - mx(z)) > 24 && Math.abs(x - RX) > 6 && !(x < mx(rz(x)) && Math.abs(z - rz(x)) < 10) && Math.hypot(x - LK[0], (z - LK[1]) * 1.2) > LK[2] + 4 && Math.hypot(x - W.MN_QUARRY[0], z - W.MN_QUARRY[1]) > W.MN_QUARRY[2] + 2;
  const open = (x, z) => !town(x, z) && dry(x, z) && !fieldAt(x, z) && Sx.segD(x, z, W.MN_ROAD) > 4 && Sx.segD(x, z, W.MN_TOTE) > 3.5 && Math.hypot(x + 92, z + 88) > 12 && Math.hypot(x + 210, z - 80) > 14;
  const cut = (x, z) => Math.hypot(x + 210, z) < 70;
  northTrees(group, hf, r, place(1100, (x, z) => open(x, z) && !cut(x, z) && r() < 0.15 + W.MN_WOODS(x, z) * 0.85), 'wpine');
  northTrees(group, hf, r, place(500, (x, z) => open(x, z) && !cut(x, z) && r() < 0.3 + W.MN_WOODS(x, z) * 0.5), 'birch');
  northTrees(group, hf, r, place(80, (x, z) => Math.hypot(x + 160, z - 232) < 34 && hf(x, z) > 0.6 && Math.hypot(x + 160, z - 230) > 6), 'tamarack');
  E.scatterTrees(group, hf, r, map, place(600, (x, z) => open(x, z) && W.MN_WOODS(x, z) < 0.5 && r() < 0.5), 'oak', true);
  inst(ng.stump, vcol(new T.MeshLambertMaterial({ color: 0xffffff })), place(260, (x, z) => cut(x, z) && open(x, z) && Math.hypot(x + 210, z) > 30), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.8 + r() * 0.8; o.scale.set(s, 1, s); c.setRGB(1, 1, 1); });
  // wheat stubble and haystacks on the claims
  const hay = []; for (const f of FIELDS) for (let i = 0; i < 6; i++) hay.push([f[0] + 4 + r() * (f[2] - f[0] - 8), f[1] + 4 + r() * (f[3] - f[1] - 8)]);
  inst(ng.stack, new T.MeshLambertMaterial({ color: 0xffffff }), hay.filter(p => !W.blocked(p[0], p[1], 2, map)), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.8 + r() * 0.4; o.scale.set(s, s, s); c.setRGB(0.78, 0.66, 0.36); });
  const sg = Sx.southGeos(), wheat = []; for (const f of FIELDS) for (let x = f[0] + 2; x < f[2] - 1; x += 2.6) for (let z = f[1] + 2; z < f[3] - 1; z += 2.6) if (r() < 0.5 && !W.blocked(x, z, 1, map)) wheat.push([x, z]);
  inst(sg.cane, G.windMatFor(0xffffff), wheat, (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.35 + r() * 0.15; o.scale.set(s, s * 0.6, s); o.rotation.y = r() * 6.28; c.setRGB(0.82, 0.7, 0.38); }, true);
  // granite boulders left by the glaciers
  inst(K3.rockGeo(3), G.rx.vcol(new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true })), place(360, (x, z) => open(x, z) && r() < 0.4 + W.MN_WOODS(x, z) * 0.4), (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) - 0.3, p[1]); const s = 0.5 + r() * r() * 2.6; o.scale.set(s * (0.8 + r() * 0.6), s * 0.65, s); o.rotation.set(r(), r() * 6.28, r() * 0.4); const v = 0.75 + r() * 0.25; c.setRGB(0.62 * v, 0.56 * v, 0.54 * v); }, true);
}

// ================= Minneapolis =================
function mpCol(x, z, h, sl, c) {
  let r = 0.45, g = 0.42, b = 0.36; const n = W.noise(x / 22, z / 22) * 0.04; r += n; g += n; b += n;
  const rz = W.MP_RIVER(x), green = W.MP_ISLANDK(x, z) > 0.3 || z < -150 || x > 170 || x < -205 || z > 250 || (z < rz && x > 130);
  if (green) { r = 0.38 + n; g = 0.47 + n; b = 0.24; }
  const bank = sat((28 - Math.abs(z - rz)) / 6) * (1 - W.MP_ISLANDK(x, z)) * (1 - W.MP_BRIDGEK(x, z)); r = r * (1 - bank) + 0.56 * bank; g = g * (1 - bank) + 0.52 * bank; b = b * (1 - bank) + 0.44 * bank;
  for (const s of W.MP_STREETS) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) { r = 0.46; g = 0.43; b = 0.38; break; }
  c.setRGB(r, g, b);
}
function mpSplat(x, z, h, sl, o) {
  let road = 0; for (const s of W.MP_STREETS) if (x > s.x0 - 1 && x < s.x1 + 1 && z > s.z0 - 1 && z < s.z1 + 1) { road = 0.98; break; }
  const rz = W.MP_RIVER(x), green = W.MP_ISLANDK(x, z) > 0.3 || z < -150 || x > 170 || x < -205 || z > 250 || (z < rz && x > 130);
  const bank = sat((28 - Math.abs(z - rz)) / 6) * (1 - W.MP_ISLANDK(x, z)) * (1 - W.MP_BRIDGEK(x, z));
  o[0] = bank * (1 - road); o[1] = green ? 0.3 * (1 - road) : 0; o[2] = !green && !road ? 0.85 * (1 - bank) : 0; o[3] = road;
  return 0.95 + W.noise(x / 80, z / 80) * 0.1;
}
function buildMinneapolis(group, R) {
  const hf = R.height, r = D.rng(1875), map = 'minneapolis', rz = W.MP_RIVER, WY = W.MP_WATER, FX = W.MP_FALLS_X;
  G.STREETS.minneapolis = W.MP_STREETS; G.SPLAT.minneapolis = mpSplat; G.ROADS.minneapolis = [];
  G.buildTerrainFor(hf, mpCol, group, R.buildings, 1e5, map);
  const b = new G.Builder(), glow = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) E.drawEast(B, b, glow, hf, r, lights, group);
  // the river above and below St. Anthony Falls, the falls and the timber apron
  const wm = water(), up = [], dn = []; for (let x = -340; x <= FX; x += 6) up.push([x, rz(x)]); for (let x = FX; x <= 340; x += 6) dn.push([x, rz(x)]);
  ribbon(group, wm, up, 24, () => WY.up); ribbon(group, wm, dn, 24, () => WY.down);
  { const fz = rz(FX), fm = new T.MeshLambertMaterial({ color: 0xe8f0f4, emissive: 0x405058, transparent: true, opacity: 0.85 });
    const f = new T.Mesh(new T.PlaneGeometry(46, WY.up - WY.down + 0.6), fm); f.position.set(FX + 0.2, (WY.up + WY.down) / 2, fz); f.rotation.y = Math.PI / 2; group.add(f);
    const foam = new T.Mesh(new T.PlaneGeometry(6, 46).rotateX(-Math.PI / 2), fm); foam.position.set(FX + 3.4, WY.down + 0.08, fz); group.add(foam);
    b.box(FX - 1.6, WY.up - 0.4, fz, 2.4, 1.0, 46, 0x6a5440, 0, 0, 0.5); for (let k = -5; k <= 5; k++) b.box(FX - 1.6, WY.up - 0.2, fz + k * 4.2, 2.6, 0.2, 0.3, 0x4a3a28, 0, 0, 0.5); }
  // the suspension bridge to Nicollet Island: stone towers on each bank and the cables between
  { const x = W.MP_BRIDGES[0], zs = rz(x) + 27, zn = rz(x) - 27, y = hf(x, zs);
    for (const zz of [zs, zn]) for (const s of [-1, 1]) { b.box(x + s * 3.8, y + 6, zz, 1.6, 12, 2.0, STONE); b.box(x, y + 11.2, zz, 9.2, 1.2, 2.0, STONE); b.box(x + s * 3.8, y + 1, zz, 2.3, 2, 2.7, STONED); b.box(x + s * 3.8, y + 12.3, zz, 2.2, 0.5, 2.6, STONED); b.geo(CONE8, x + s * 3.8, y + 13.2, zz, 1.3, 1.4, 1.3, SLATE); b.box(x + s * 2.6, y + 10.2, zz, 1.2, 1.0, 1.8, STONE); }
    for (const s of [-1, 1]) { let px = zs, py = y + 11.8; const n = 16; for (let i = 1; i <= n; i++) { const t = i / n, zz = zs + (zn - zs) * t, yy = y + 11.8 - 8 * 4 * t * (1 - t), L = Math.hypot(zz - px, yy - py); b.box(x + s * 3.8, (yy + py) / 2, (zz + px) / 2, 0.16, 0.16, L, IRON, 0, Math.atan2(-(yy - py), zz - px)); if (i < n) b.box(x + s * 3.8, (yy + y + 1.6) / 2, zz, 0.06, yy - y - 1.6, 0.06, IRON); px = zz; py = yy; } }
    b.box(x, y + 0.15, rz(x), 8.2, 0.3, 54, 0x6a5440); for (const s of [-1, 1]) b.box(x + s * 4, y + 1.0, rz(x), 0.12, 0.12, 54, IRON); }
  // the railroad bridge below the falls: an iron truss on stone piers
  { const x = W.MP_BRIDGES[1], y = hf(x, rz(x)) + 0.15, z0 = rz(x); b.box(x, y, z0, 8.6, 0.3, 54, 0x6a5440);
    for (const s of [-1, 1]) { b.box(x + s * 4.2, y + 3.4, z0, 0.3, 0.3, 54, IRON); for (let k = -6; k <= 6; k++) { b.box(x + s * 4.2, y + 1.7, z0 + k * 4.2, 0.2, 3.4, 0.2, IRON); b.box(x + s * 4.2, y + 1.7, z0 + k * 4.2 + 2.1, 0.12, 3.9, 0.12, IRON, 0, k % 2 ? 0.9 : -0.9); } }
    for (const k of [-12, 0, 12]) b.box(x, WY.down - 1, z0 + k, 6, 3, 3, STONED); rails(b, hf, [[x, z0 - 30], [x, z0 + 30]], 1.5); }
  // timber walls along the mill district bank
  for (let x = 6; x < 160; x += 6) b.box(x, WY.down + 1.4, rz(x) + 23.4, 6.1, 3.2, 0.6, 0x5a4430);
  // the log boom upriver: rafted logs and the boom timbers chained across
  const lg = []; for (let i = 0; i < 160; i++) { const x = -330 + r() * 150, z = rz(x) + 4 + r() * 16; lg.push([x, z, 0, Math.PI / 2 + (r() - 0.5) * 0.3]); }
  logs(group, hf, r, lg, WY.up - 0.2);
  for (let x = -330; x < -180; x += 6) b.box(x + 3, WY.up + 0.1, rz(x) + 2, 6.2, 0.5, 0.6, 0x4a3a28);
  // the railroad north from Union Depot, and a train
  rails(b, hf, [[W.MP_RAIL_X, 50], [W.MP_RAIL_X, 334]], 1.5);
  { const X = W.MP_RAIL_X, y = hf(X, 130) + 0.1; K3.loco(b, glow, X, y, 124, Math.PI, { col: 0x23503a }); for (let k = 0; k < 3; k++) K3.coach(b, glow, X, y, 132.5 + k * 7.4, 0, 0x2a4a3a); }
  // the mill yards below the falls: flour barrels and wagons
  for (let i = 0; i < 30; i++) { const x = 176 + r() * 80, z = 54 + r() * 70; if (W.blocked(x, z, 2, map)) continue; const y = hf(x, z); if (r() < 0.7) for (let k = 0; k < 4; k++) K3.barrel(b, x + (k % 2) * 1.0, y + Math.floor(k / 2) * 1.05, z, 0.45, 1.05, 0xc8ac7c); else { K3.wagon(b, x, y, z, r() * 6.28, { cover: r() < 0.5 }); r(); } }
  K3.paint(b, hf);
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  // gas lamps downtown, on Bridge Square and in St. Anthony
  const lp = []; for (const x of [-160, -120, -80, -40, 0, 40, 80, 120, 160]) for (const z of [80, 120, 160, 200, 240]) if (r() < 0.6) lp.push([x + 3.5, z + 3.5]);
  for (const x of [-120, -80, -40, 0, 40, 80, 120]) for (const z of [-150, -110, -70, -30]) if (r() < 0.5) lp.push([x + 3.5, z + 3.5]); lp.push([-52, 60], [-28, 60], [-52, 46], [-28, 46]);
  lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.6, map)));
  // elms along the streets and on Nicollet Island, oaks round the University, pines on the bluffs
  const place = placer(r, hf, map), land = (x, z) => Math.abs(z - rz(x)) > 26 || W.MP_ISLANDK(x, z) > 0.9;
  const street = (x, z) => W.MP_STREETS.some(s => x > s.x0 - 1 && x < s.x1 + 1 && z > s.z0 - 1 && z < s.z1 + 1);
  const elms = []; for (const z of [84.5, 124.5, 164.5, 204.5, 244.5]) for (let x = -158; x <= 158; x += 13) if (r() < 0.6 && !W.blocked(x, z, 1.5, map)) elms.push([x, z]);
  E.scatterTrees(group, hf, r, map, elms.concat(place(260, (x, z) => land(x, z) && !street(x, z) && (W.MP_ISLANDK(x, z) > 0.9 || z < -150 || x > 166 || x < -210 || z > 250) && !(x < -195 && x > -205))), 'elm');
  E.scatterTrees(group, hf, r, map, place(140, (x, z) => land(x, z) && !street(x, z) && x > 160 && z < -30), 'oak', true);
  northTrees(group, hf, r, place(160, (x, z) => land(x, z) && !street(x, z) && (z < -170 || x < -250)), 'wpine');
}

G.regionStyles.minnesota = buildMinnesota; G.regionStyles.minneapolis = buildMinneapolis;
G.rx.north = { northGeos, northTrees, logs };

// ---------------- quest pickups ----------------
const PICK = { seedsack: 1, markhammer: 1, axe: 1, surveybox: 1 };
const baseModel = G.makeModel;
G.makeModel = function (info) {
  if (info.k !== 'o' || !PICK[info.ty]) return baseModel(info);
  const g = new T.Group(), L = (c, e) => new T.MeshLambertMaterial(Object.assign({ color: c }, e ? { emissive: e } : {}));
  if (info.ty === 'seedsack') { const s = new T.Mesh(new T.CylinderGeometry(0.22, 0.3, 0.6, 8), L(0xb89a68)); s.position.y = 0.3; g.add(s); const t = new T.Mesh(new T.ConeGeometry(0.16, 0.18, 6), L(0xa88a58)); t.position.y = 0.68; g.add(t); g.userData.h = 0.9; }
  else if (info.ty === 'markhammer') { const hd = new T.Mesh(new T.BoxGeometry(0.4, 0.16, 0.16), L(0x4a4a4e)); hd.position.set(0, 0.08, 0.3); g.add(hd); const hn = new T.Mesh(new T.BoxGeometry(0.06, 0.06, 0.8), L(0x8a6a40)); hn.position.y = 0.05; g.add(hn); g.userData.h = 0.4; }
  else if (info.ty === 'axe') { const hn = new T.Mesh(new T.BoxGeometry(0.06, 0.06, 1.0), L(0x8a6a40)); hn.position.y = 0.05; hn.rotation.y = 0.5; g.add(hn); for (const s of [-1, 1]) { const bl = new T.Mesh(new T.BoxGeometry(0.28, 0.03, 0.16), L(0x9a9aa0, 0x202024)); bl.position.set(Math.sin(0.5) * 0.45 + s * 0.14 * Math.cos(0.5), 0.06, Math.cos(0.5) * 0.45 - s * 0.14 * Math.sin(0.5)); bl.rotation.y = 0.5; g.add(bl); } g.userData.h = 0.4; }
  else { const bx = new T.Mesh(new T.BoxGeometry(0.5, 0.2, 0.32), L(0x8a8a80, 0x181818)); bx.position.y = 0.1; bx.rotation.y = 0.4; g.add(bx); const lid = new T.Mesh(new T.BoxGeometry(0.52, 0.04, 0.34), L(0x6a6a60)); lid.position.y = 0.22; lid.rotation.y = 0.4; g.add(lid); g.userData.h = 0.5; }
  g.userData.obj = true; g.userData.spin = 0;
  return g;
};
})();
