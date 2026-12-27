// SUNDOWN REACH - 0.40: drawing the Okefenokee. Black, mirror-still water over peat; wet prairies of grass and lily pads;
// cypress heads hung with Spanish moss; pine islands with palmetto; floating batteries of peat and grass; the boat trails
// marked with poles; Waycross on the pine flatwoods with its crossing railroads, turpentined pines, still and rosin
// barrels; the Crews homestead on Cowhouse Island with its cane mill, hog pen and bee gums; the plume hunters' houseboat;
// the burial mound on Bugaboo Island. Same budget as the other zones: one merged mesh for the buildings, one for the
// glowing windows, instanced plants and lamps, at most four lights.
'use strict';
(() => {
const D = WWD, W = WWW;
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.rx || !G.rx.east || !G.rx.south || !G.rx.georgia) return;
const T = THREE, { placer, instancer, vcol } = G.rx;
const E = G.rx.east, Sx = G.rx.south, GA = G.rx.georgia, { GABLE, HEMI, lamps, rails } = E;
const sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const { Painted, rod, barrel, crate, telegraph, boat, swampGeos, swampMat } = G.rx.kit;
const TX = G.TEXSETS; if (TX) TX.okefenokee = ['grass', 'mud', 'leaf', 'road', 'sand'];

function okCol(x, z, h, sl, c) {
  let r = 0.46, g = 0.46, b = 0.28; const n = W.noise(x / 22, z / 22) * 0.05; r += n; g += n; b += n * 0.5;
  const sw = W.OK_SWAMPK(x, z), il = W.OK_ISLANDK(x, z), pr = W.OK_PRAIRIEK(x, z);
  const straw = (1 - sw) * sat(0.6 + W.noise(x / 30, z / 30) * 0.4); r = r * (1 - straw) + 0.5 * straw; g = g * (1 - straw) + 0.42 * straw; b = b * (1 - straw) + 0.28 * straw;
  const peat = sw * (1 - il); r = r * (1 - peat) + 0.24 * peat; g = g * (1 - peat) + 0.22 * peat; b = b * (1 - peat) + 0.14 * peat;
  r = r * (1 - pr * sw) + 0.42 * pr * sw; g = g * (1 - pr * sw) + 0.46 * pr * sw; b = b * (1 - pr * sw) + 0.24 * pr * sw;
  const isl = il * sw; r = r * (1 - isl) + 0.62 * isl; g = g * (1 - isl) + 0.56 * isl; b = b * (1 - isl) + 0.4 * isl;
  for (const s of G.STREETS.okefenokee || []) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) { r = 0.72; g = 0.66; b = 0.52; break; }
  c.setRGB(r, g, b);
}
function okSplat(x, z, h, sl, o) {
  let road = 0; for (const s of G.STREETS.okefenokee) if (x > s.x0 - 1 && x < s.x1 + 1 && z > s.z0 - 1 && z < s.z1 + 1) { road = 0.9; break; }
  const sw = W.OK_SWAMPK(x, z), il = W.OK_ISLANDK(x, z);
  o[0] = sat(sw * (1 - il)) * (1 - road); o[1] = sat((1 - sw) * 0.8) * (1 - road); o[2] = road; o[3] = sat(il * sw * 0.8) * (1 - road);
  return 0.95 + W.noise(x / 90, z / 90) * 0.08;
}
function buildOkefenokee(group, R) {
  const hf = R.height, r = D.rng(1875), map = 'okefenokee', WY = W.OK_WATER, RX = W.OK_RAIL_X;
  G.STREETS.okefenokee = R.streets; G.SPLAT.okefenokee = okSplat; G.ROADS.okefenokee = [];
  G.buildTerrainFor(hf, okCol, group, R.buildings, 1e5, map);
  const b = new Painted(), glow = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) E.drawEast(B, b, glow, hf, r, lights, group);
  // the black water: still enough to mirror the cypress
  Sx.sheet(group, new T.MeshPhongMaterial({ color: 0x1e1a12, specular: 0xb0b8b0, shininess: 120, emissive: 0x060504, transparent: true, opacity: 0.94 }), WY);
  // the railroads that cross at Waycross, with the telegraph
  rails(b, hf, [[RX, -334], [RX, 334]], 1.5); rails(b, hf, [[-334, -160], [RX, -160]], 1.5);
  for (let z = -330; z < 330; z += 26) { const xx = RX - 5, y0 = hf(xx, z); telegraph(b, xx, y0, z, 0); }
  // the turpentine still: the copper kettle under its shed, rosin barrels stacked high, the cooper's staves
  { const x = -230, z = -64, y = hf(x, z); b.cyl(x - 4, y + 1.4, z + 1, 1.3, 2.8, 0xb06a3a, 12, 1.4); b.box(x - 1.8, y + 3.0, z + 1, 3, 0.16, 0.16, 0xb06a3a); glow.box(x - 4, y + 0.3, z + 1, 1.4, 0.4, 1.4, 0xff6a20);
    for (let i = 0; i < 36; i++) { const bx = -252 + (i % 6) * 1.2, bz = -48 + Math.floor(i / 6 % 3) * 1.2, by = hf(bx, bz) + 0.55 + Math.floor(i / 18) * 1.05; barrel(b, bx, by, bz, 0.54, 1.02, i % 5 ? 0x7a5230 : 0x5e3c22); }
    b.cyl(x - 4, y + 0.45, z + 1, 1.7, 0.9, 0x8a4a36, 10, 1.55); b.cyl(x - 4, y + 3.0, z + 1, 1.4, 0.35, 0xc8884a, 12, 0.7); b.cyl(x - 4, y + 3.5, z + 1, 0.3, 0.7, 0xc8884a, 8);
    for (const [px, pz] of [[-6.4, -1.4], [0.4, -1.4], [-6.4, 3.4], [0.4, 3.4]]) b.box(x + px, y + 2.1, z + pz, 0.22, 4.2, 0.22, 0x5a4430); b.box(x - 3, y + 4.35, z + 1, 7.8, 0.16, 5.8, 0x5a4a3a, 0, 0, 0.06); }
  // turpentined pines north of town: the cat-face scar and the clay cup under it
  const tp = []; for (let i = 0; i < 70; i++) { const x = -290 + r() * 90, z = 10 + r() * 80; if (!W.blocked(x, z, 2, map) && Math.abs(x - RX) > 6) tp.push([x, z]); }
  for (const [x, z] of tp) { const y = hf(x, z), a = r() * 6.28, dx = Math.sin(a) * 0.28, dz = Math.cos(a) * 0.28; b.box(x + dx, y + 1.0, z + dz, 0.4, 1.6, 0.04, 0xd8c8a0, a); b.box(x + dx * 1.3, y + 0.25, z + dz * 1.3, 0.2, 0.2, 0.16, 0x9a6a4a, a); }
  GA.gaTrees(group, hf, r, tp, 'lpine');
  // the boat trails: poles every few yards, and boats at the landing and the homestead
  for (const tr of W.OK_TRAILS) for (let i = 1; i < tr.length; i++) { const [x0, z0] = tr[i - 1], [x1, z1] = tr[i], L = Math.hypot(x1 - x0, z1 - z0); for (let t = 0; t < L; t += 9) { const x = x0 + (x1 - x0) * t / L + 2.6, z = z0 + (z1 - z0) * t / L, y = hf(x, z); if (y < WY) { b.cyl(x, (y + WY + 1.2) / 2, z, 0.1, WY + 1.2 - y, 0x6a5a48, 5, 0.07); b.box(x + 0.16, WY + 1.05, z, 0.3, 0.2, 0.03, 0xd8d0c0); b.box(x, WY + 1.22, z, 0.17, 0.1, 0.17, 0xa0321e); } } }
  for (const [x, z, a] of [[-128, -70, 1.2], [-126, -86, 1.6], [150, 84, 0.3], [156, 80, 0.8], [6, 156, 2.0]]) Sx.pirogue(b, x, z, WY, a, 0x5a4a3a);
  { const x = -136, z = -78; for (let k = 0; k < 6; k++) b.box(x + 3 + k * 1.4, WY + 0.5, z, 1.4, 0.16, 3.0, 0x7a6a50); }
  // the plume hunters' houseboat on the north prairie, egret plumes drying on racks
  { const x = -60, z = 80, y = WY; boat(b, x, y - 0.2, z, 11, 4.8, 0.95, 0x5a4430, 0); b.box(x, y + 1.9, z - 1, 3.6, 2.4, 6, 0x6a5a48); b.geo(GABLE, x, y + 3.1, z - 1, 4.2, 1.2, 6.6, 0x4a4440);
    for (const s of [-1, 1]) { for (let k = 0; k < 7; k++) b.box(x + s * 1.82, y + 1.9, z - 3.6 + k * 0.87, 0.05, 2.4, 0.07, 0x4a3c2e); b.box(x + s * 1.83, y + 2.3, z - 0.6, 0.06, 0.8, 0.9, 0x1a1410); }
    b.box(x, y + 1.75, z + 2.02, 0.9, 1.9, 0.06, 0x2a1c10); b.cyl(x + 1, y + 4.6, z - 2.6, 0.16, 1.6, 0x2a2a2a, 6); barrel(b, x - 1.3, y + 1.3, z + 3.2, 0.42, 1.0, 0x7a5230); crate(b, x + 1.2, y + 1.15, z + 3.4, 0.8, 0.7, 0.8, 0x8a6a40, 0.4);
    for (let k = 0; k < 4; k++) { const rx = -40 + k * 3, rz = 56, ry0 = hf(rx, rz); b.box(rx, ry0 + 1.2, rz, 0.1, 2.4, 0.1, 0x5a4430); b.box(rx + 1.5, ry0 + 2.2, rz, 3, 0.08, 0.08, 0x5a4430); for (let j = 0; j < 4; j++) b.box(rx + 0.4 + j * 0.7, ry0 + 1.8, rz, 0.2, 0.8, 0.06, 0xf4f0e8); } }
  // Cowhouse Island: rail fence, hog pen, bee gums, the cane mill's sweep and syrup kettle, a dock
  { const fl = (x0, z0, x1, z1) => GA.fenceLine(b, hf, x0, z0, x1, z1); fl(86, 30, 156, 30); fl(86, 90, 156, 90); fl(86, 30, 86, 90);
    for (const [x, z] of [[170, 40], [176, 46], [170, 52]]) fl(x - 3, z - 3, x + 3, z - 3);
    for (let k = 0; k < 6; k++) { const x = 92 + k * 2, z = 96, y = hf(x, z); b.cyl(x, y + 0.5, z, 0.36, 1.0, 0x6a5038, 8, 0.32); for (const yy of [0.25, 0.75]) b.cyl(x, y + yy, z, 0.38, 0.08, 0x46362a, 8); b.box(x, y + 1.05, z, 0.9, 0.1, 0.9, 0x5a4430); b.box(x, y + 1.14, z, 0.7, 0.1, 0.7, 0x7a6248); b.box(x, y + 0.08, z + 0.36, 0.18, 0.1, 0.04, 0x100c08); }
    const mx = 158, mz = 50, my = hf(mx, mz); b.cyl(mx, my + 0.6, mz, 0.5, 1.2, 0x6a5a48, 8); b.box(mx + 2.5, my + 1.3, mz, 5, 0.18, 0.18, 0x5a4430, 0.4); b.cyl(mx - 4, my + 0.5, mz + 4, 0.8, 0.8, 0x2a2a2a, 12, 1.15); b.cyl(mx - 4, my + 0.93, mz + 4, 1.24, 0.1, 0x3a3634, 12); b.cyl(mx - 4, my + 0.94, mz + 4, 1.0, 0.12, 0x5a2e14, 12); for (let k = 0; k < 3; k++) b.cyl(mx - 0.4 + (k - 1) * 0.36, my + 0.9, mz, 0.17, 0.7, 0x4a4a4e, 8);
    for (let k = 0; k < 8; k++) b.box(156, WY + 0.5, 86 + k * 1.4, 3.0, 0.16, 1.4, 0x7a6a50); }
  // the burial mound on Bugaboo Island
  { const x = 248, z = 224, y = hf(x, z); b.geo(HEMI, x, y - 0.6, z, 10, 4.2, 9, 0x5a5038); for (let i = 0; i < 6; i++) { const a = i * 1.05; const px = x + Math.cos(a) * 11, pz = z + Math.sin(a) * 10; b.box(px, y + 0.8, pz, 0.4, 1.6, 0.4, 0xd8d0c0, a); b.box(px, y + 1.75, pz, 0.52, 0.36, 0.46, 0xe8e0cc, a); b.box(px, y + 1.2, pz, 0.44, 0.14, 0.44, 0xa0321e, a); } }
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  const inst = instancer(group), sg = Sx.southGeos();
  const lp = []; for (let x = -236; x <= -164; x += 14) for (const z of [-86.5, -73.5]) lp.push([x, z]); lp.push([96, 66], [146, 66]);
  lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.6, map)));
  // the trees: cypress heads in the swamp, longleaf and slash pine on the islands and flatwoods, live oaks round the homestead
  const place = placer(r, hf, map), town = (x, z) => Math.hypot(x + 200, z + 80) < 56 || Math.hypot(x - 120, z - 60) < 40;
  const lakeD = (x, z) => Math.min(...W.OK_LAKES.map(l => Math.hypot(x - l[0], z - l[1]) - l[2]));
  const trail = (x, z) => W.OK_TRAILS.some(t => Sx.segD(x, z, t) < 6);
  const sw = (x, z) => W.OK_SWAMPK(x, z) > 0.5, isl = (x, z) => W.OK_ISLANDK(x, z) > 0.5;
  const heads = []; for (let i = 0; i < 46; i++) { const cx = -100 + r() * 430, cz = -320 + r() * 640; for (let k = 0; k < 14; k++) { const x = cx + (r() - 0.5) * 30, z = cz + (r() - 0.5) * 30; if (sw(x, z) && !isl(x, z) && W.OK_PRAIRIEK(x, z) < 0.4 && lakeD(x, z) > 4 && !trail(x, z) && !town(x, z)) heads.push([x, z]); } }
  for (const p of place(500, (x, z) => sw(x, z) && !isl(x, z) && W.OK_PRAIRIEK(x, z) < 0.3 && lakeD(x, z) > 4 && !trail(x, z) && !town(x, z))) heads.push(p);
  for (const p of place(300, (x, z) => x > 120 && z < -170 && lakeD(x, z) > 4)) heads.push(p);
  Sx.mossTrees(group, hf, r, heads, 'cypress');
  GA.gaTrees(group, hf, r, place(900, (x, z) => (!sw(x, z) || isl(x, z)) && !town(x, z) && Math.abs(x - RX) > 6 && Math.abs(z + 160) > 6 && hf(x, z) > 1.4 && r() < 0.8), 'lpine');
  Sx.mossTrees(group, hf, r, place(90, (x, z) => (Math.hypot(x - 120, z - 60) < 60 || Math.hypot(x + 200, z + 80) < 80) && hf(x, z) > 1.4 && !R.streets.some(s => x > s.x0 - 3 && x < s.x1 + 3 && z > s.z0 - 3 && z < s.z1 + 3) && !(x > 84 && x < 158 && z > 28 && z < 92 && r() < 0.8)), 'oak');
  inst(sg.palm, vcol(G.windMatFor(0xffffff)), place(1200, (x, z) => hf(x, z) > 1.2 && !town(x, z) && Math.abs(x - RX) > 5), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.05, p[1]); const s = 1.0 + r() * 0.9; o.scale.set(s, s, s); o.rotation.y = r() * 6.28; const v = 0.8 + r() * 0.2; c.setRGB(0.36 * v, 0.5 * v, 0.28 * v); }, true);
  // prairie grass and maidencane standing out of the water, lily pads with white blossoms floating on it
  inst(sg.cane, G.windMatFor(0xffffff), place(2200, (x, z) => sw(x, z) && W.OK_PRAIRIEK(x, z) > 0.3 && lakeD(x, z) > 2 && !trail(x, z)), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.36 + r() * 0.16; o.scale.set(s * 1.4, s, s * 1.4); o.rotation.y = r() * 6.28; c.setRGB(0.56 + r() * 0.1, 0.6, 0.32); }, true);
  const pad = new T.CircleGeometry(0.7, 7).rotateX(-Math.PI / 2), pads = place(2600, (x, z) => sw(x, z) && hf(x, z) < WY - 0.1 && lakeD(x, z) > -6 && !trail(x, z));
  inst(pad, new T.MeshLambertMaterial({ color: 0xffffff }), pads, (o, p, c) => { o.position.set(p[0], WY + 0.02, p[1]); const s = 0.6 + r() * 0.9; o.scale.set(s, 1, s); o.rotation.y = r() * 6.28; const v = 0.75 + r() * 0.25; c.setRGB(0.3 * v, 0.46 * v, 0.22 * v); });
  inst(new T.IcosahedronGeometry(0.22, 0), new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0x202020 }), pads.filter(() => r() < 0.18), (o, p, c) => { o.position.set(p[0] + 0.2, WY + 0.1, p[1]); o.scale.set(1, 0.5, 1); c.setRGB(0.98, 0.96, 0.9); });
  // floating batteries of peat, grass on top, out on the south swamp
  inst(HEMI, new T.MeshLambertMaterial({ color: 0xffffff }), place(60, (x, z) => Math.hypot(x - 60, z + 200) < 60 && hf(x, z) < WY && W.OK_ISLANDK(x, z) < 0.3), (o, p, c) => { o.position.set(p[0], WY - 0.25, p[1]); const s = 2 + r() * 3; o.scale.set(s, 0.35, s * (0.7 + r() * 0.6)); o.rotation.y = r() * 6.28; c.setRGB(0.36, 0.4, 0.2); });
  // dead cypress snags
  inst(swampGeos().snag, swampMat(), place(160, (x, z) => sw(x, z) && !isl(x, z) && lakeD(x, z) > 1 && !trail(x, z)), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) + 2.6, p[1]); o.rotation.set((r() - 0.5) * 0.2, 0, (r() - 0.5) * 0.2); const s = 0.6 + r() * 0.8; o.scale.set(s, s, s); c.setRGB(0.6, 0.58, 0.54); }, true);
}

G.regionStyles.okefenokee = buildOkefenokee;

// ---------------- quest pickups ----------------
const PICK = { gumbucket: 1, giantskull: 1 };
const baseModel = G.makeModel;
G.makeModel = function (info) {
  if (info.k !== 'o' || !PICK[info.ty]) return baseModel(info);
  const g = new T.Group(), L = (c, e) => new T.MeshLambertMaterial(Object.assign({ color: c }, e ? { emissive: e } : {}));
  if (info.ty === 'gumbucket') { const cup = new T.Mesh(new T.CylinderGeometry(0.2, 0.15, 0.3, 8), L(0x9a6a4a)); cup.position.y = 0.15; g.add(cup); const gum = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 0.03, 8), L(0xd8b040, 0x3a2a08)); gum.position.y = 0.29; g.add(gum); g.userData.h = 0.4; }
  else { const sk = new T.Mesh(new T.SphereGeometry(0.45, 8, 6), L(0x5a5040)); sk.scale.set(1, 0.85, 1.2); sk.position.y = 0.4; g.add(sk); for (const s of [-1, 1]) { const eye = new T.Mesh(new T.BoxGeometry(0.14, 0.12, 0.05), L(0x100c08)); eye.position.set(s * 0.17, 0.45, 0.52); g.add(eye); } const jaw = new T.Mesh(new T.BoxGeometry(0.5, 0.14, 0.4), L(0x4a4030)); jaw.position.set(0, 0.1, 0.25); g.add(jaw); g.userData.h = 0.9; }
  g.userData.obj = true; g.userData.spin = 0;
  return g;
};
})();
