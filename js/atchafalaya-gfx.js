// SUNDOWN REACH - 0.43: drawing the Atchafalaya Basin. Brown-black water a foot or two deep under bald cypress and tupelo
// hung with grey moss, cypress knees standing out of it, duckweed and lily pads; the muddy Atchafalaya River and the open
// water of Grand Lake; live oaks and palmetto on the levee and the cheniers; Morgan City on Berwick Bay with its steamboat
// wharf, the railroad bridge, the cypress sawmill and its log pond, and moss drying on racks; the pull-boat and its cable
// runs cut through the cypress, stumps left behind; houseboats, luggers and pirogues; the white shell mound; and the
// Drowned Wood, where the dead cypress stand so thick it is night at noon. Same budget as the other zones: one merged mesh
// for the buildings, one for the glowing windows, instanced plants and lamps, at most four lights.
'use strict';
(() => {
const D = WWD, W = WWW;
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.rx || !G.rx.east || !G.rx.south || !G.rx.georgia || !G.rx.north) return;
const T = THREE, { placer, instancer, vcol } = G.rx;
const E = G.rx.east, Sx = G.rx.south, GA = G.rx.georgia, NO = G.rx.north, { GABLE, HEMI, lamps, rails, ribbon, ship, IRON } = E;
const sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const { Painted, rod, barrel, crate, telegraph, boat, swampGeos, swampMat } = G.rx.kit;
const TX = G.TEXSETS; if (TX) TX.atchafalaya = ['mud', 'grass', 'leaf', 'road', 'sand'];

const dry = (x, z) => W.AC_DRYK(x, z);
const mound = (x, z) => sat(1.3 - Math.hypot(x + 80, z + 190) / 16);
const levD = (x, z) => W.AC_SEGD(x, z, W.AC_LEVEE);
function acCol(x, z, h, sl, c) {
  let r = 0.24, g = 0.23, b = 0.15; const n = W.noise(x / 22, z / 22) * 0.04; r += n; g += n; b += n * 0.5;
  const k = dry(x, z); r = r * (1 - k) + (0.4 + n) * k; g = g * (1 - k) + (0.45 + n) * k; b = b * (1 - k) + 0.25 * k;
  const dw = sat(1.4 - Math.hypot(x + 30, z + 275) / 34); r = r * (1 - dw) + 0.22 * dw; g = g * (1 - dw) + 0.21 * dw; b = b * (1 - dw) + 0.16 * dw;
  const m = mound(x, z); r = r * (1 - m) + 0.84 * m; g = g * (1 - m) + 0.8 * m; b = b * (1 - m) + 0.7 * m;
  if (levD(x, z) < 2.4) { r = 0.5; g = 0.42; b = 0.3; }
  for (const s of G.STREETS.atchafalaya || []) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) { r = 0.56; g = 0.5; b = 0.38; break; }
  c.setRGB(r, g, b);
}
function acSplat(x, z, h, sl, o) {
  let road = 0; for (const s of G.STREETS.atchafalaya) if (x > s.x0 - 1 && x < s.x1 + 1 && z > s.z0 - 1 && z < s.z1 + 1) { road = 0.9; break; }
  if (!road) road = 0.8 * sat((3.4 - levD(x, z)) / 1.4);
  const k = dry(x, z), m = mound(x, z);
  o[0] = sat(1 - k) * (1 - road); o[1] = sat(k * 0.8 - m) * (1 - road); o[2] = road; o[3] = m * (1 - road);
  return 0.95 + W.noise(x / 90, z / 90) * 0.08;
}
function houseboat(b, x, z, y, a, col) {
  const cs = Math.cos(a), sn = Math.sin(a), P = (dx, dz) => [x + dx * cs + dz * sn, z - dx * sn + dz * cs];
  boat(b, x, y - 0.2, z, 11, 4.8, 0.95, 0x5a4430, a); b.box(x, y + 1.9, z, 3.6, 2.4, 6, col || 0x6a5a48, a);
  for (const s of [-1, 1]) for (const v of [-1.6, 1.4]) { const [wx, wz] = P(s * 1.82, v); b.box(wx, y + 2.1, wz, 0.07, 0.8, 0.9, 0x1a1410, a); b.box(wx, y + 2.58, wz, 0.12, 0.12, 1.15, 0x8a7a5a, a); }
  { const [dx0, dz0] = P(-0.6, 3.02); b.box(dx0, y + 1.7, dz0, 0.9, 1.9, 0.06, 0x2a1c10, a); const [kx, kz] = P(1.4, 4.0); barrel(b, kx, y + 1.3, kz, 0.42, 1.0, 0x7a5230); } b.geo(GABLE, x, y + 3.1, z, 4.2, 1.2, 6.6, 0x4a4440, a);
  const [px, pz] = P(0, 4.2); b.box(px, y + 1.0, pz, 4.0, 0.1, 1.6, 0x7a6a50, a); const [cx, cz] = P(1, -1); b.cyl(cx, y + 3.8, cz, 0.15, 1.4, 0x2a2a2a, 6);
}
function buildAtchafalaya(group, R) {
  const hf = R.height, r = D.rng(1877), map = 'atchafalaya', WY = W.AC_WATER, RZ = W.AC_RAIL_Z, rx = W.AC_RIVER, L = W.AC_LAKE;
  G.STREETS.atchafalaya = R.streets; G.SPLAT.atchafalaya = acSplat;
  G.ROADS.atchafalaya = W.AC_LEVEE.slice(1).map((p, i) => [W.AC_LEVEE[i], p]);
  G.buildTerrainFor(hf, acCol, group, R.buildings, 1e5, map);
  const b = new Painted(), glow = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) E.drawEast(B, b, glow, hf, r, lights, group);
  // the swamp water, tea-brown and still, and the muddy river running through it
  Sx.sheet(group, new T.MeshPhongMaterial({ color: 0x2e2a18, specular: 0x7a8070, shininess: 70, emissive: 0x0a0805, transparent: true, opacity: 0.96 }), WY);
  const rp = []; for (let z = -340; z <= 340; z += 5) rp.push([rx(z), z]); ribbon(group, GA.water(0x5a4a30, 0x9a9078, 0x120e06), rp, 17, () => WY + 0.03);
  // Morgan's railroad across the basin, its telegraph, and the iron bridge over Berwick Bay
  rails(b, hf, [[-334, RZ], [334, RZ]], 1.5); for (let x = -330; x < 330; x += 26) { const zz = RZ + 5, y0 = hf(x, zz); if (y0 > 1.5) telegraph(b, x, y0, zz, Math.PI / 2); }
  { const x0 = rx(RZ), y = 2.65; b.box(x0, y, RZ, 56, 0.3, 8.6, 0x6a5440);
    for (const s of [-1, 1]) { b.box(x0, y + 3.6, RZ + s * 4.2, 56, 0.3, 0.3, IRON); for (let k = -6; k <= 6; k++) { b.box(x0 + k * 4.4, y + 1.8, RZ + s * 4.2, 0.2, 3.6, 0.2, IRON); b.box(x0 + k * 4.4 + 2.2, y + 1.8, RZ + s * 4.2, 0.12, 4.1, 0.12, IRON, 0, 0, k % 2 ? 0.9 : -0.9); } }
    for (const k of [-14, 0, 14]) b.box(x0 + k, WY - 1, RZ, 3, 3, 6, 0x8a8278); }
  // the steamboat wharf at Morgan City: piles and planking along the river, a stern-wheeler and a schooner tied up
  { for (let z = 196; z <= 252; z += 2) { const x = -126; b.box(x, Math.max(hf(x, z), WY) + 0.6, z, 6, 0.3, 2.0, 0x6a5a48); } for (let z = 196; z <= 252; z += 6) for (const dx of [-3, 3]) { b.cyl(-126 + dx, WY - 0.4, z, 0.26, 2.4, 0x3a2e22, 6, 0.21); b.cyl(-126 + dx, WY + 0.84, z, 0.27, 0.1, 0x8a7a58, 6); }
    for (let k = 0; k < 12; k++) { const x = -128 + (k % 3) * 1.1, z = 199 + k * 4.3, y = Math.max(hf(-126, z), WY) + 0.75; if (k % 3) barrel(b, x, y + 0.5, z, 0.45, 1.05, 0x7a5230); else crate(b, x, y + 0.45, z, 0.95, 0.9, 0.95, 0x8a6a40, k); }
    ship(b, rx(212) + 2, 212, 0, WY, 'steamer'); ship(b, rx(150), 150, 0.1, WY); }
  // the pirates' lugger in the river by their chenier
  ship(b, rx(40) + 1, 40, -0.1, WY);
  // moss drying on racks behind the store, grey as smoke
  for (let k = 0; k < 6; k++) { const x = -112 + k * 4, z = 250, y = hf(x, z); for (const dx of [-1.6, 1.6]) b.box(x + dx, y + 1.0, z, 0.12, 2.0, 0.12, 0x5a4430); b.box(x, y + 1.9, z, 3.4, 0.08, 0.08, 0x5a4430); for (let j = 0; j < 8; j++) { const l = 0.7 + ((j * 5 + k) % 4) * 0.16; b.box(x - 1.4 + j * 0.4, y + 1.9 - l / 2, z + (j % 2) * 0.1 - 0.05, 0.34, l, 0.16, j % 3 ? 0x8a8a7a : 0x9c9c8a); b.box(x - 1.4 + j * 0.4, y + 1.85 - l, z, 0.14, 0.24, 0.1, 0x7e7e6e); } }
  // the sawmill's log pond, cypress logs floating
  NO.logs(group, hf, r, (() => { const o = []; for (let i = 0; i < 40; i++) o.push([80 + r() * 26, 222 + r() * 20, 0, r() * 0.6 - 0.3]); return o; })(), WY);
  // the pull-boat: a barge with its steam winch, and the cable runs cut straight out through the cypress
  const PB = [150, 110], RUNS = [0.3, 1.0, 1.7].map(a => [PB[0] + Math.cos(a) * 90, PB[1] - Math.sin(a) * 90]);
  { const [x, z] = PB, y = WY; b.box(x, y + 0.3, z, 6, 0.9, 12, 0x4a3a2a, 0.4); b.cyl(x, y + 1.9, z + 1, 1.0, 2.4, 0x2a2a2e, 10); b.cyl(x, y + 4.4, z + 1, 0.3, 3, 0x1e1e22, 8, 0.24); b.cyl(x, y + 6.1, z + 1, 0.3, 0.5, 0x141214, 8, 0.55); for (const yy of [1.0, 2.8]) b.cyl(x, y + yy, z + 1, 1.06, 0.16, 0x8a7434, 10); glow.box(x, y + 1.0, z + 2.1, 0.8, 0.5, 0.2, 0xff6020);
    b.cyl(x + 1.6, y + 1.4, z - 3, 0.8, 1.6, 0x3a3a3a, 10); b.box(x, y + 1.8, z - 4, 4.6, 0.3, 0.3, 0x4a3a2a, 0.4);
    for (const [ex, ez] of RUNS) { const Ln = Math.hypot(ex - x, ez - z), a = Math.atan2(ex - x, ez - z); b.box((x + ex) / 2, WY + 0.35, (z + ez) / 2, 0.07, 0.07, Ln, 0x2a2a2a, a); } }
  const onRun = (x, z) => RUNS.some(e => Sx.segD(x, z, [PB, e]) < 5);
  const stumps = []; for (const e of RUNS) for (let t = 0.15; t < 1; t += 0.05) { const x = PB[0] + (e[0] - PB[0]) * t + (r() - 0.5) * 12, z = PB[1] + (e[1] - PB[1]) * t + (r() - 0.5) * 12; if (!W.blocked(x, z, 1, map)) stumps.push([x, z]); }
  NO.logs(group, hf, r, RUNS.flatMap(e => [0.4, 0.7].map(t => [PB[0] + (e[0] - PB[0]) * t, PB[1] + (e[1] - PB[1]) * t, 0, Math.atan2(e[0] - PB[0], e[1] - PB[1])])), WY);
  // houseboats: the traiteuse's by her chenier, two at Bayou Chene; pirogues pulled up everywhere
  houseboat(b, 32, -64, WY, 0.3, 0x6a4a5a); houseboat(b, 56, -190, WY, 1.5); houseboat(b, 56, -214, WY, 1.7, 0x5a6a5a);
  for (const [x, z, a] of [[26, -78, 1.2], [60, -200, 0.2], [64, -178, 2.4], [-118, 196, 0.1], [30, 100, 1.9], [-96, 90, 0.6], [-100, 40, 2.2], [130, 120, 0.9]]) Sx.pirogue(b, x, z, WY, a, 0x5a4a3a);
  // nets drying at Bayou Chene
  for (let k = 0; k < 4; k++) { const x = 84 + k * 4, z = -232, y = hf(x, z); b.box(x, y + 1.2, z, 0.1, 2.4, 0.1, 0x5a4430); if (k) b.box(x - 2, y + 1.6, z, 3.8, 1.4, 0.05, 0x9a9070); }
  // the shell mound, white with old clamshells, dug into by the grunch
  { const x = -80, z = -190, y = hf(x, z); b.geo(HEMI, x, y - 0.8, z, 12, 3.4, 10, 0xd8d2c0); for (let i = 0; i < 7; i++) { const a = r() * 6.28, d = 4 + r() * 6; b.box(x + Math.cos(a) * d, y + 1.2, z + Math.sin(a) * d, 1.2 + r(), 0.3, 1.2 + r(), 0x3a3020, a); } }
  // the Cauchemar's ring of dead cypress in the Drowned Wood
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, x = -30 + Math.cos(a) * 9, z = -280 + Math.sin(a) * 9, y = hf(x, z); b.cyl(x, y + 4, z, 0.6, 8, 0x4a4440, 6, 0.3); b.cyl(x, y + 0.5, z, 1.1, 1.0, 0x3e3834, 6, 0.55); for (let k = 0; k < 4; k++) b.box(x + Math.sin(a) * (k - 1.5) * 0.18, y + 6.4 - k % 2 * 0.5, z + Math.cos(a) * (k - 1.5) * 0.18, 0.12, 2.4 - k % 2, 0.1, 0x7a7a68, a);
    for (const s of [-1, 1]) rod(b, x, y + 6.6, z, x + Math.cos(a) * s * 2, y + 8.2, z - Math.sin(a) * s * 2, 0.16, 0x4a4440); }
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  const inst = instancer(group), sg = Sx.southGeos();
  const lp = []; for (let x = -88; x <= 40; x += 14) for (const z of [213.5, 226.5]) lp.push([x, z]); for (let x = 96; x <= 184; x += 14) for (const z of [-206.5, -193.5]) lp.push([x, z]);
  lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.6, map)));
  // the trees: cypress and tupelo in the water, live oaks and palmetto on dry ground; the Drowned Wood dead and thick
  const place = placer(r, hf, map), town = (x, z) => (x > -128 && x < 74 && z > 184 && z < 270) || (x > 66 && x < 214 && z > -234 && z < -166);
  const lakeD = (x, z) => Math.hypot(x - L[0], z - L[1]) - L[2];
  const wet = (x, z) => dry(x, z) < 0.3 && Math.abs(x - rx(z)) > 20 && lakeD(x, z) > 2 && !town(x, z) && Math.abs(z - RZ) > 8;
  const open = (x, z) => !onRun(x, z) && Math.hypot(x - PB[0], z - PB[1]) > 10 && Math.hypot(x - 150, z - 60) > 14;
  const drowned = (x, z) => Math.hypot(x + 30, z + 275) < 44;
  const heads = []; for (let i = 0; i < 52; i++) { const cx = -120 + r() * 450, cz = -330 + r() * 600; for (let k = 0; k < 14; k++) { const x = cx + (r() - 0.5) * 34, z = cz + (r() - 0.5) * 34; if (wet(x, z) && open(x, z) && !drowned(x, z)) heads.push([x, z]); } }
  for (const p of place(500, (x, z) => wet(x, z) && open(x, z) && !drowned(x, z))) heads.push(p);
  for (const p of place(110, (x, z) => drowned(x, z) && Math.hypot(x + 30, z + 280) > 14)) heads.push(p);
  for (const p of place(220, (x, z) => x < rx(z) - 20 && dry(x, z) < 0.3 && Math.abs(z - RZ) > 8)) heads.push(p);
  Sx.mossTrees(group, hf, r, heads, 'cypress');
  Sx.mossTrees(group, hf, r, place(380, (x, z) => dry(x, z) > 0.6 && hf(x, z) > 1.4 && !town(x, z) && levD(x, z) > 5 && Math.abs(z - RZ) > 7 && mound(x, z) < 0.2 && Math.hypot(x - 14, z + 70) > 6 && !drowned(x, z)), 'oak');
  inst(sg.palm, vcol(G.windMatFor(0xffffff)), place(1000, (x, z) => dry(x, z) > 0.5 && hf(x, z) > 1.3 && !town(x, z) && levD(x, z) > 3.5 && Math.abs(z - RZ) > 5 && mound(x, z) < 0.3 && !drowned(x, z)), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.05, p[1]); const s = 0.8 + r() * 0.8; o.scale.set(s, s, s); o.rotation.y = r() * 6.28; const v = 0.8 + r() * 0.2; c.setRGB(0.34 * v, 0.5 * v, 0.26 * v); }, true);
  // cypress knees round the trees, stumps on the cable runs, dead snags in the Drowned Wood
  const knees = []; for (const h of heads) if (r() < 0.5) for (let k = 0; k < 3; k++) knees.push([h[0] + (r() - 0.5) * 5, h[1] + (r() - 0.5) * 5]);
  inst(swampGeos().knees, swampMat(), knees, (o, p, c) => { o.position.set(p[0], Math.max(hf(p[0], p[1]), WY - 0.5) + 0.2, p[1]); const s = 0.7 + r() * 0.9; o.scale.set(s, s, s); const v = 0.8 + r() * 0.2; c.setRGB(0.52 * v, 0.46 * v, 0.38 * v); });
  inst(swampGeos().stump, swampMat(), stumps, (o, p, c) => { o.position.set(p[0], Math.max(hf(p[0], p[1]), WY - 0.3) + 0.4, p[1]); const s = 0.8 + r() * 0.6; o.scale.set(s, s, s); c.setRGB(0.6, 0.5, 0.38); });
  inst(swampGeos().snag, swampMat(), place(320, (x, z) => (drowned(x, z) || (wet(x, z) && r() < 0.12)) && Math.hypot(x + 30, z + 280) > 12), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) + 3, p[1]); o.rotation.set((r() - 0.5) * 0.25, 0, (r() - 0.5) * 0.25); const s = 0.6 + r() * 0.8; o.scale.set(s, s, s); c.setRGB(0.32, 0.3, 0.27); }, true);
  // marsh grass along the edges, duckweed and lily pads on the still water
  inst(sg.cane, G.windMatFor(0xffffff), place(2400, (x, z) => { const h = hf(x, z); return h > WY - 0.35 && h < WY + 0.5 && !town(x, z) && open(x, z); }), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.34 + r() * 0.16; o.scale.set(s * 1.3, s, s * 1.3); o.rotation.y = r() * 6.28; c.setRGB(0.5 + r() * 0.1, 0.58, 0.3); }, true);
  const pad = new T.CircleGeometry(0.8, 7).rotateX(-Math.PI / 2), pads = place(3000, (x, z) => wet(x, z) && hf(x, z) < WY - 0.1 && open(x, z));
  inst(pad, new T.MeshLambertMaterial({ color: 0xffffff }), pads, (o, p, c) => { o.position.set(p[0], WY + 0.02, p[1]); const s = 0.6 + r() * 1.4; o.scale.set(s, 1, s * (0.7 + r() * 0.6)); o.rotation.y = r() * 6.28; const v = 0.75 + r() * 0.25, duck = r() < 0.5; c.setRGB((duck ? 0.42 : 0.3) * v, (duck ? 0.56 : 0.46) * v, (duck ? 0.16 : 0.22) * v); });
  inst(new T.IcosahedronGeometry(0.22, 0), new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0x202020 }), pads.filter(() => r() < 0.12), (o, p, c) => { o.position.set(p[0] + 0.2, WY + 0.1, p[1]); o.scale.set(1, 0.5, 1); c.setRGB(0.98, 0.94, 0.7); });
  // trotline stakes poking up out of the water
  inst(new T.BoxGeometry(0.1, 2.2, 0.1), new T.MeshLambertMaterial({ color: 0xffffff }), place(90, (x, z) => wet(x, z) && x > 60 && x < 200 && z > 40 && z < 180), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) + 0.8, p[1]); o.rotation.z = (r() - 0.5) * 0.3; c.setRGB(0.5, 0.42, 0.3); });
}

G.regionStyles.atchafalaya = buildAtchafalaya;

// ---------------- quest pickups ----------------
const PICK = { trotline: 1, spanishsilver: 1 };
const baseModel = G.makeModel;
G.makeModel = function (info) {
  if (info.k !== 'o' || !PICK[info.ty]) return baseModel(info);
  const g = new T.Group(), Lm = (c, e) => new T.MeshLambertMaterial(Object.assign({ color: c }, e ? { emissive: e } : {}));
  if (info.ty === 'trotline') { const st = new T.Mesh(new T.BoxGeometry(0.06, 0.9, 0.06), Lm(0x6a5440)); st.position.y = 0.45; st.rotation.z = 0.2; g.add(st); const coil = new T.Mesh(new T.TorusGeometry(0.22, 0.04, 4, 10), Lm(0xc8b890)); coil.rotation.x = Math.PI / 2; coil.position.y = 0.06; g.add(coil); for (let k = 0; k < 3; k++) { const hk = new T.Mesh(new T.BoxGeometry(0.03, 0.12, 0.03), Lm(0x8a8a8a)); hk.position.set(-0.2 + k * 0.2, 0.08, 0.26); g.add(hk); } g.userData.h = 0.9; }
  else { for (let k = 0; k < 5; k++) { const c = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 0.03, 10), Lm(0x6a6a70, 0x181820)); c.position.set((k % 3 - 1) * 0.16, 0.02 + Math.floor(k / 3) * 0.035, (k % 2) * 0.12); c.rotation.set(0.2 * k, 0, 0.1); g.add(c); } g.userData.h = 0.3; }
  g.userData.obj = true; g.userData.spin = 0;
  return g;
};
})();
