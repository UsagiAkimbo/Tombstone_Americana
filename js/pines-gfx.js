// SUNDOWN REACH - 0.39: drawing the Pine Barrens. White sand and pine straw under pitch pine and scrub oak, Atlantic
// white cedar standing in tea-colored swamp water, cranberry bogs flooded red behind their dikes, the Batsto furnace stack
// and the ironmaster's mansion, the colliers' smoking charcoal mounds, the fire tower on Apple Pie Hill, the black Blue
// Hole, the sand caves, the ruins of Ong's Hat and Martha Furnace, the Mullica widening to Great Bay, and Leeds Point on
// the salt marsh with its boardwalk, oyster boats and salt-hay stacks. Same budget as the other zones: one merged mesh for
// the buildings, one for the glowing windows, instanced plants and lamps, at most four lights.
'use strict';
(() => {
const D = WWD, W = WWW;
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.rx || !G.rx.east || !G.rx.south || !G.rx.georgia || !G.rx.north) return;
const T = THREE, { placer, instancer, vcol } = G.rx;
const E = G.rx.east, Sx = G.rx.south, GA = G.rx.georgia, NO = G.rx.north, { roofAt, GABLE, HEMI, CONE4, lamps, rails, WIN } = E;
const sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const TX = G.TEXSETS; if (TX) TX.pines = ['sand', 'grass', 'leaf', 'road', 'mud'];
const K = G.rx.kinds;
const { Painted, rod, barrel, crate, telegraph, boat } = G.rx.kit;

// ---------------- building kinds ----------------
// an iron furnace: a tapering stone stack with a glowing arch, the casting house in front of it
K.furnace = (F, c) => {
  const { b, L, Dp, v, h } = c, ST = 0x8a7a6a, s0 = Math.min(L, Dp) - 4;
  for (let k = 0; k < 4; k++) { const s = s0 * (1 - k * 0.16), hh = h / 4; F.box(0, hh * (k + 0.5), -1, s, hh, s, k % 2 ? 0x7e6e60 : ST); }
  F.glow(0, 1.6, -1 + s0 / 2 + 0.04, 1.8, 2.4, 0.06, 0xff7a30); F.box(0, 3.1, -1 + s0 / 2 + 0.05, 2.6, 0.5, 0.1, 0x5a4a40);
  F.box(0, 2.2, v - 1.6, L - 1, 4.4, 3.2, 0x6a5038); roofAt(F, GABLE, 0, 4.4, v - 1.6, L, 1.6, 3.8, 0x4a4440);
  const [X, Z] = F.P(0, -1); b.box(X, F.y + h + 0.4, Z, s0 * 0.4, 0.8, s0 * 0.4, 0x3a3430);
  if (F.label) c.lamp(0, 3, v + 1.6);
};

// ---------------- trees of the Pines ----------------
const tagT = (g, k, m, of) => { g.userData.tree = k; g.userData.treeTint = m || 'mul'; if (of) g.userData.mossOf = of; return g; };   // 0.51: marks a tree shape for js/trees.js
function pbGeos() {
  if (G._pbTrees) return G._pbTrees;
  const ico = new T.IcosahedronGeometry(1, 0), cone = (r, h, s) => new T.ConeGeometry(r, h, s || 6);
  // pitch pine: a crooked trunk and ragged tufts of needles
  const pp = new G.Builder(); pp.cyl(0, 2.5, 0, 0.22, 5, 0x5a4a3a, 6, 0.32); pp.box(0.3, 5.6, 0, 0.18, 1.8, 0.18, 0x5a4a3a, 0, 0, -0.3); pp.box(-0.6, 4.4, 0.2, 0.12, 0.12, 1.8, 0x5a4a3a, 1.2, 0.4);
  for (const [x, y, z, s, sy] of [[0.5, 6.6, 0, 1.7, 1.2], [1.4, 5.4, 0.6, 1.2, 0.9], [-1.2, 4.6, 0.4, 1.1, 0.8], [0.2, 7.6, -0.3, 1.1, 0.9], [-0.5, 5.8, -1.0, 1.0, 0.8], [0.2, 3.4, 0.5, 0.6, 0.5]]) pp.geo(ico, x, y, z, s, sy, s, y > 7 ? 0x46643a : 0x3e5a32);
  // Atlantic white cedar: a straight grey trunk and a narrow dark spire
  const cd = new G.Builder(); cd.cyl(0, 4.5, 0, 0.18, 9, 0x6a625a, 5, 0.26); cd.geo(cone(1.3, 7.5, 7), 0, 7.6, 0, 1, 1, 1, 0x2e4a3e); cd.geo(cone(1.0, 4, 7), 0, 11.4, 0, 1, 1, 1, 0x34523f);
  // scrub oak: a low, many-stemmed thicket
  const so = new G.Builder(); for (let i = 0; i < 3; i++) { const a = i * 2.1; so.cyl(Math.cos(a) * 0.4, 0.8, Math.sin(a) * 0.4, 0.06, 1.6, 0x5a4a3a, 4); } for (const [x, y, z, s] of [[0, 1.8, 0, 1.2], [0.8, 1.4, 0.4, 0.8], [-0.7, 1.5, -0.4, 0.8]]) so.geo(ico, x, y, z, s, s * 0.7, s, 0x5a6a34);
  const mound = HEMI.clone(); const cord = new T.CylinderGeometry(0.15, 0.15, 1.6, 5).rotateZ(Math.PI / 2);
  return (G._pbTrees = { pitch: tagT(pp.mesh().geometry, 'pitch'), cedar: tagT(cd.mesh().geometry, 'cedar'), scrub: tagT(so.mesh().geometry, 'scrub'), mound, cord });
}
function pbTrees(group, hf, r, pts, kind, tint) {
  const g = pbGeos(), inst = instancer(group);
  inst(g[kind], vcol(G.windMatFor(0xffffff)), pts, (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.15, p[1]); const s = (p[2] || 0.8 + r() * 0.5); o.scale.set(s, s * (0.85 + r() * 0.3), s); o.rotation.y = r() * 6.28; const v = 0.84 + r() * 0.26, hue = (r() - 0.5) * 0.1; c.setRGB(v * (1 + hue) * (tint ? tint[0] : 1), v * (tint ? tint[1] : 1), v * (1 - hue) * (tint ? tint[2] : 1)); }, true);
}

const ORE = new T.DodecahedronGeometry(1, 0);
// ================= the Pine Barrens =================
const inBog = (x, z, m) => W.PB_BOGS.some(b => x > b[0] - (m || 0) && x < b[2] + (m || 0) && z > b[1] - (m || 0) && z < b[3] + (m || 0));
const onRoad = (x, z, w) => Sx.segD(x, z, W.PB_ROAD) < w || W.PB_TRACKS.some(t => Sx.segD(x, z, t) < w * 0.8);
function pbCol(x, z, h, sl, c) {
  let r = 0.78, g = 0.74, b = 0.62; const n = W.noise(x / 20, z / 20) * 0.05; r += n; g += n; b += n;
  const straw = sat(0.72 + W.noise(x / 34, z / 34) * 0.45); r = r * (1 - straw) + 0.46 * straw; g = g * (1 - straw) + 0.37 * straw; b = b * (1 - straw) + 0.26 * straw;
  const sw = W.PB_SWAMPK(x, z); r = r * (1 - sw) + 0.3 * sw; g = g * (1 - sw) + 0.28 * sw; b = b * (1 - sw) + 0.2 * sw;
  const mk = W.PB_MARSHK(x, z); r = r * (1 - mk) + 0.5 * mk; g = g * (1 - mk) + 0.5 * mk; b = b * (1 - mk) + 0.28 * mk;
  const wet = sat((1.2 - h) / 1.0) * (1 - sw); r = r * (1 - wet) + 0.4 * wet; g = g * (1 - wet) + 0.34 * wet; b = b * (1 - wet) + 0.26 * wet;
  if (inBog(x, z, 2.5) && !inBog(x, z)) { r = 0.44; g = 0.4; b = 0.26; }
  for (const s of G.STREETS.pines || []) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) { r = 0.82; g = 0.78; b = 0.66; break; }
  if (onRoad(x, z, 2.6)) { r = 0.84; g = 0.8; b = 0.68; }
  c.setRGB(r, g, b);
}
function pbSplat(x, z, h, sl, o) {
  let road = 0; for (const s of G.STREETS.pines) if (x > s.x0 - 1 && x < s.x1 + 1 && z > s.z0 - 1 && z < s.z1 + 1) { road = 0.9; break; }
  if (!road) { const d = Math.min(Sx.segD(x, z, W.PB_ROAD), ...W.PB_TRACKS.map(t => Sx.segD(x, z, t) + 0.6)); road = 0.85 * sat((3.4 - d) / 1.4); }
  const mk = W.PB_MARSHK(x, z), sw = W.PB_SWAMPK(x, z), town = Math.hypot(x + 110, z + 60) < 50 || Math.hypot(x - 220, z - 40) < 40;
  o[0] = sat(mk + (town ? 0.4 : 0) + (inBog(x, z, 3) ? 0.6 : 0)) * (1 - road); o[1] = sat(0.6 + W.noise(x / 30, z / 30) * 0.5) * (1 - road) * (1 - mk) * (1 - sw); o[2] = road; o[3] = sat(sw + sat((1.1 - h) / 0.8)) * (1 - road);
  return 0.95 + W.noise(x / 90, z / 90) * 0.08;
}
function buildPines(group, R) {
  const hf = R.height, r = D.rng(1766), map = 'pines', mz = W.PB_MULLICA, WY = W.PB_WATER, HL = W.PB_HILL, BH = W.PB_BLUEHOLE, RX = W.PB_RAIL_X;
  G.STREETS.pines = R.streets; G.SPLAT.pines = pbSplat;
  G.ROADS.pines = [W.PB_ROAD].concat(W.PB_TRACKS).flatMap(P => P.slice(1).map((p, i) => [P[i], p]));
  G.buildTerrainFor(hf, pbCol, group, R.buildings, 1e5, map);
  const b = new Painted(), glow = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) E.drawEast(B, b, glow, hf, r, lights, group);
  // the water: one sheet for the river, the lake and the bay; tea-colored swamp pools; the bogs flooded red; the Blue Hole black-blue
  Sx.sheet(group, GA.water(0x5a4a30, 0x9a9070, 0x140e06), WY.sea);
  for (const s of W.PB_SWAMPS) GA.pool(group, s[0], s[1], s[2] * 0.72, s[2] * 0.62, WY.swamp, GA.water(0x3a2a18, 0x7a6a50, 0x100804));
  const bogMat = new T.MeshPhongMaterial({ color: 0x8a1e22, specular: 0x6a5a5a, shininess: 50, emissive: 0x200404 });
  for (const bg of W.PB_BOGS) { const m = new T.Mesh(new T.PlaneGeometry(bg[2] - bg[0], bg[3] - bg[1]).rotateX(-Math.PI / 2), bogMat); m.position.set((bg[0] + bg[2]) / 2, WY.bog, (bg[1] + bg[3]) / 2); m.receiveShadow = true; group.add(m);
    for (const [x0, z0, x1, z1] of [[bg[0], bg[1], bg[2], bg[1]], [bg[0], bg[3], bg[2], bg[3]], [bg[0], bg[1], bg[0], bg[3]], [bg[2], bg[1], bg[2], bg[3]]]) { const L = Math.hypot(x1 - x0, z1 - z0), xm = (x0 + x1) / 2, zm = (z0 + z1) / 2; b.box(xm, 1.15, zm, x0 === x1 ? 1.6 : L + 1.6, 0.5, x0 === x1 ? L + 1.6 : 1.6, 0x5a4a30); }
    b.box(bg[2] + 0.8, 1.6, (bg[1] + bg[3]) / 2, 0.4, 1.4, 2.4, 0x5a4430); }
  GA.pool(group, BH[0], BH[1], BH[2] + 1, BH[2] + 1, WY.sea + 0.02, new T.MeshPhongMaterial({ color: 0x0a1a30, specular: 0x6080a0, shininess: 90, emissive: 0x020610 }));
  // the Camden and Atlantic and its telegraph
  rails(b, hf, [[RX, -334], [RX, 334]], 1.5); for (let z = -330; z < 330; z += 26) { const xx = RX - 5, y0 = hf(xx, z); if (y0 > 0.8) telegraph(b, xx, y0, z, 0); }
  for (let k = -5; k <= 5; k++) { const z = mz(RX) + k * 4, y = hf(RX, z); if (y < 2.2) { b.box(RX, (y + 2.3) / 2, z, 4.2, 2.6 - y, 0.5, 0x4a3a2a); } }
  // a plank bridge on the sand road over the Batsto river, Batsto's lumber and ore piles
  Sx.bridge(b, hf, -110, -150, 16, Math.PI / 2, 1.8, 3.6);
  for (let i = 0; i < 8; i++) { const x = -64 + (i % 4) * 1.2, z = -88 + Math.floor(i / 4) * 1.2, y = hf(x, z); crate(b, x, y + 0.5 + Math.floor(i / 4) * 0.3, z, 1.0, 1.0, 1.0, 0x8a5a36, r()); for (let k = 0; k < 3; k++) b.geo(ORE, x + (k - 1) * 0.28, y + 1.05 + Math.floor(i / 4) * 0.3, z + (k % 2) * 0.2 - 0.1, 0.24, 0.18, 0.24, 0x8a3a22, k * 2 + i); }
  // the fire tower on Apple Pie Hill
  { const x = HL[0], z = HL[1], y = hf(x, z), H = 16;
    const leg = (k) => 2.8 - 1.4 * k;   // half-width of the tower at height share k
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) rod(b, x + sx * leg(0), y - 0.2, z + sz * leg(0), x + sx * leg(1), y + H, z + sz * leg(1), 0.24, 0x6a6a6e);
    for (let k = 0; k < 4; k++) { const a = k / 4, c = (k + 1) / 4, w0 = leg(a), w1 = leg(c), y0 = y + a * H, y1 = y + c * H;
      for (const s of [-1, 1]) { rod(b, x - w0, y0, z + s * w0, x + w1, y1, z + s * w1, 0.08, 0x54545a); rod(b, x + w0, y0, z + s * w0, x - w1, y1, z + s * w1, 0.08, 0x54545a); rod(b, x + s * w0, y0, z - w0, x + s * w1, y1, z + w1, 0.08, 0x54545a);
        rod(b, x - w1, y1, z + s * w1, x + w1, y1, z + s * w1, 0.12, 0x6a6a6e); rod(b, x + s * w1, y1, z - w1, x + s * w1, y1, z + w1, 0.12, 0x6a6a6e); }
      rod(b, x + (k % 2 ? w0 : -w0) * 0.6, y0, z, x + (k % 2 ? -w1 : w1) * 0.6, y1, z, 0.16, 0x6a5038); }
    b.box(x, y + H, z, 4.4, 0.16, 4.4, 0x5a4430); for (const s of [-2.1, 2.1]) { b.box(x, y + H + 0.9, z + s, 4.3, 0.1, 0.1, 0x3a3a3e); b.box(x + s, y + H + 0.9, z, 0.1, 0.1, 4.3, 0x3a3a3e); for (const t of [-2.1, -0.7, 0.7, 2.1]) { b.box(x + t, y + H + 0.5, z + s, 0.08, 0.9, 0.08, 0x3a3a3e); b.box(x + s, y + H + 0.5, z + t, 0.08, 0.9, 0.08, 0x3a3a3e); } }
    b.box(x, y + H + 1.2, z, 3.4, 2.4, 3.4, 0x8a8478); glow.box(x, y + H + 1.4, z + 1.71, 2.6, 1.0, 0.04, WIN); b.geo(CONE4, x, y + H + 3.0, z, 2.6, 1.2, 2.6, 0x4a4440); }
  // the charcoal pits: smoking mounds, cordwood stacks, the collier's shanty
  { const g = pbGeos(); for (const [x, z, s] of [[-30, -200, 4.4], [-52, -206, 3.8], [-46, -190, 3.2], [-24, -214, 3.6]]) { const y = hf(x, z); b.geo(g.mound, x, y - 0.2, z, s, s * 0.55, s, 0x2a2420); glow.box(x + s * 0.4, y + s * 0.3, z, 0.3, 0.3, 0.3, 0xff6020); glow.box(x - s * 0.3, y + s * 0.35, z + s * 0.2, 0.25, 0.25, 0.25, 0xff6020); }
    for (let i = 0; i < 24; i++) { const x = -60 + (i % 6) * 0.34, z = -174 + Math.floor(i / 6) * 0.34, y = hf(x, z); b.geo(g.cord, x, y + 0.2 + Math.floor(i / 6) * 0.3, z - Math.floor(i / 6) * 0.34 + 0.5, 1, 1, 1, i % 3 ? 0x6a5038 : 0x826446); b.box(x + 0.82, y + 0.2 + Math.floor(i / 6) * 0.3, z - Math.floor(i / 6) * 0.34 + 0.5, 0.05, 0.18, 0.18, 0xc8a878); }
    const y = hf(-36, -176); b.box(-36, y + 1.0, -176, 3.0, 2.0, 2.4, 0x5a4a38); b.geo(GABLE, -36, y + 2.0, -176, 3.4, 1.0, 2.8, 0x4a4038); }
  // the sand caves where the Pine Robbers hid: banks of white sand with black mouths
  for (const [x, z, a] of [[-240, -140, 0.4], [-222, -150, -0.2], [-250, -118, 1.0]]) { const y = hf(x, z); b.geo(HEMI, x, y - 0.4, z, 7, 4, 5, 0xc8bca0, a); b.box(x + Math.sin(a) * 4.6, y + 1.2, z + Math.cos(a) * 4.6, 2.0, 2.0, 0.4, 0x141210, a); }
  // Chestnut Neck: the smugglers' tents and crates, a sloop drawn up on the bank
  for (const [x, z, a] of [[112, 124, 0.2], [126, 132, -0.5], [140, 118, 0.9]]) GA.tent(b, hf, x, z, a, 0xb8b098);
  for (let i = 0; i < 9; i++) { const x = 130 + (i % 3) * 1.3, z = 140 + Math.floor(i / 3) * 1.3, y = hf(x, z); if (i % 3 === 1) barrel(b, x, y + 0.6, z, 0.5, 1.2, 0x7a5230); else crate(b, x, y + 0.5, z, 1.1, 1.0, 1.1, 0x8a6a40, r() * 0.3); }
  boat(b, 150, WY.sea - 0.3, mz(150) - 14, 10, 2.8, 1.2, 0x3a302a, 1.4, 8);
  // Leeds Point: a boardwalk across the salt marsh to the bay, oyster boats, salt-hay stacks
  { const pts = [[250, 62], [276, 82], [306, 104]]; for (let i = 1; i < pts.length; i++) { const [x0, z0] = pts[i - 1], [x1, z1] = pts[i], L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0); for (let t = 0; t < L; t += 1.4) { const x = x0 + (x1 - x0) * t / L, z = z0 + (z1 - z0) * t / L; b.box(x, 1.45, z, 2.2, 0.16, 1.2, 0x7a6a50, a); if (Math.round(t / 1.4) % 3 === 0) for (const s of [-1, 1]) b.box(x + Math.cos(a) * s * 1.1, 0.5, z - Math.sin(a) * s * 1.1, 0.2, 2.2, 0.2, 0x4a3a2a); } } }
  for (const [x, z, a] of [[312, 100, 0.7], [300, 112, -0.4], [318, 116, 1.6], [296, 96, 2.4]]) { Sx.pirogue(b, x, z, WY.sea, a, 0x5a4a3a); }
  boat(b, 324, WY.sea - 0.3, 104, 9, 2.6, 1.2, 0x56585e, 0.8, 7.6); for (let k = 0; k < 6; k++) b.geo(ORE, 323.4 + (k % 3) * 0.5, WY.sea + 1.05, 103 + Math.floor(k / 3) * 0.6, 0.4, 0.22, 0.4, 0xd8d0c0, k);
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  const inst = instancer(group), sg = Sx.southGeos(), ng = NO.northGeos();
  const lp = []; for (let x = -156; x <= -64; x += 14) for (const z of [-66.5, -53.5]) lp.push([x, z]); for (let x = 184; x <= 258; x += 14) for (const z of [33.5, 46.5]) lp.push([x, z]);
  lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.6, map)));
  inst(ng.stack, new T.MeshLambertMaterial({ color: 0xffffff }), (() => { const o = []; for (let i = 0; i < 26; i++) { const x = 230 + r() * 90, z = 20 + r() * 100; if (W.PB_MARSHK(x, z) > 0.4 && W.PB_BAYK(x, z) < 0.2 && !W.blocked(x, z, 2, map)) o.push([x, z]); } return o; })(), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.8 + r() * 0.3; o.scale.set(s, s * 0.8, s); c.setRGB(0.7, 0.62, 0.38); });
  // the trees
  const place = placer(r, hf, map), town = (x, z) => Math.hypot(x + 110, z + 60) < 56 || Math.hypot(x - 220, z - 40) < 44;
  const dry = (x, z) => hf(x, z) > 1.3 && Math.abs(x - RX) > 6 && !inBog(x, z, 3) && W.PB_MARSHK(x, z) < 0.3 && Math.hypot(x - BH[0], z - BH[1]) > BH[2] + 3;
  const open = (x, z) => !town(x, z) && dry(x, z) && !onRoad(x, z, 4) && Math.hypot(x - HL[0], z - HL[1]) > 8 && Math.hypot(x + 40, z + 198) > 22 && Math.hypot(x - 128, z - 130) > 16;
  pbTrees(group, hf, r, place(2200, (x, z) => open(x, z) && W.PB_SWAMPK(x, z) < 0.3 && r() < 0.8), 'pitch');
  pbTrees(group, hf, r, place(1100, (x, z) => open(x, z) && W.PB_SWAMPK(x, z) < 0.3), 'scrub');
  pbTrees(group, hf, r, place(700, (x, z) => W.PB_SWAMPK(x, z) > 0.25 && hf(x, z) > 0.3 && !W.blocked(x, z, 1.5, map)), 'cedar');
  E.scatterTrees(group, hf, r, map, place(90, (x, z) => (Math.hypot(x + 110, z + 60) < 80 || Math.hypot(x - 220, z - 40) < 64) && dry(x, z) && !R.streets.some(s => x > s.x0 - 3 && x < s.x1 + 3 && z > s.z0 - 3 && z < s.z1 + 3) && !onRoad(x, z, 3)), 'oak', true);
  // sphagnum and huckleberry under the pines, spartina on the marsh, cattails at the bog edges
  inst(sg.cane, G.windMatFor(0xffffff), place(1800, (x, z) => (W.PB_MARSHK(x, z) > 0.45 && W.PB_BAYK(x, z) < 0.3) || (inBog(x, z, 3) && !inBog(x, z, 0.5))), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.28 + r() * 0.14; o.scale.set(s * 1.4, s, s * 1.4); o.rotation.y = r() * 6.28; c.setRGB(0.62 + r() * 0.1, 0.62, 0.36); }, true);
  inst(new T.IcosahedronGeometry(0.5, 0), new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), place(1400, (x, z) => open(x, z)), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) + 0.05, p[1]); const s = 0.6 + r() * 0.8; o.scale.set(s, s * 0.55, s); o.rotation.y = r() * 6.28; const red = r() < 0.3; c.setRGB(red ? 0.5 : 0.32, red ? 0.26 : 0.4, red ? 0.18 : 0.22); }, true);
}

G.regionStyles.pines = buildPines;

// ---------------- quest pickups ----------------
const PICK = { bogore: 1, leedsbible: 1 };
const baseModel = G.makeModel;
G.makeModel = function (info) {
  if (info.k !== 'o' || !PICK[info.ty]) return baseModel(info);
  const g = new T.Group(), L = (c, e) => new T.MeshLambertMaterial(Object.assign({ color: c }, e ? { emissive: e } : {}));
  if (info.ty === 'bogore') { for (const [x, z, s] of [[0, 0, 0.26], [0.22, 0.1, 0.18], [-0.18, 0.14, 0.16]]) { const o = new T.Mesh(new T.DodecahedronGeometry(s, 0), L(0x8a3a22, 0x1a0804)); o.position.set(x, s * 0.8, z); o.rotation.set(x * 3, z * 5, 0); g.add(o); } g.userData.h = 0.5; }
  else { const bk = new T.Mesh(new T.BoxGeometry(0.46, 0.16, 0.34), L(0x2a1a14)); bk.position.y = 0.08; bk.rotation.y = 0.4; g.add(bk); const cl = new T.Mesh(new T.BoxGeometry(0.06, 0.17, 0.2), L(0xb89a40, 0x201a08)); cl.position.set(0.17, 0.08, 0.06); cl.rotation.y = 0.4; g.add(cl); g.userData.h = 0.4; }
  g.userData.obj = true; g.userData.spin = 0;
  return g;
};
})();
