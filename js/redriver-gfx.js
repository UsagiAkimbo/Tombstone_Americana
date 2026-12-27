// SUNDOWN REACH - 0.41: drawing the Red River Valley. Prairie flat to the edge of the sky, tallgrass and wildflowers,
// bonanza wheat in shocks with reapers left in the rows, the muddy Red River between cottonwoods and elms, the Northern
// Pacific's iron truss bridge between Fargo and Moorhead, the old gravel beach ridge of Lake Agassiz, a train of Red River
// carts on the Pembina trail, the whiskey traders' sod fort and the iron posts of the British line. Same budget as the
// other zones: one merged mesh for the buildings, one for the glowing windows, instanced plants and lamps, at most four lights.
'use strict';
(() => {
const D = WWD, W = WWW;
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.rx || !G.rx.east || !G.rx.south || !G.rx.georgia || !G.rx.north) return;
const T = THREE, { placer, instancer } = G.rx;
const E = G.rx.east, Sx = G.rx.south, GA = G.rx.georgia, NO = G.rx.north, { lamps, rails, ribbon, IRON } = E;
const sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const K3 = G.rx.pulp;
const TX = G.TEXSETS; if (TX) TX.redriver = ['grass', 'mud', 'leaf', 'road', 'granite'];

const inField = (x, z, m) => W.RR_FIELDS.some(f => x > f[0] - (m || 0) && x < f[2] + (m || 0) && z > f[1] - (m || 0) && z < f[3] + (m || 0));
const roadD = (x, z) => Math.min(Sx.segD(x, z, W.RR_TRAIL), Sx.segD(x, z, W.RR_FARMROAD));
function rrCol(x, z, h, sl, c) {
  let r = 0.4, g = 0.47, b = 0.24; const n = W.noise(x / 26, z / 26) * 0.05; r += n; g += n; b += n * 0.5;
  const gold = sat(0.3 + W.noise(x / 60, z / 60) * 0.5) * 0.35; r = r * (1 - gold) + 0.62 * gold; g = g * (1 - gold) + 0.56 * gold; b = b * (1 - gold) + 0.3 * gold;
  const rd = Math.abs(x - W.RR_RIVER(z)), bank = sat((30 - rd) / 14); r = r * (1 - bank) + 0.4 * bank; g = g * (1 - bank) + 0.42 * bank; b = b * (1 - bank) + 0.26 * bank;
  const ridge = sat((26 - Math.abs(x - W.RR_RIDGE_X)) / 14); r = r * (1 - ridge) + 0.62 * ridge; g = g * (1 - ridge) + 0.58 * ridge; b = b * (1 - ridge) + 0.5 * ridge;
  if (inField(x, z)) { const east = x > 0, f = Math.floor((z + 400) / 3) % 2; r = east ? 0.5 : (f ? 0.78 : 0.72); g = east ? 0.46 : (f ? 0.66 : 0.6); b = east ? 0.3 : 0.34; }
  if (Math.hypot(x + 200, z + 260) < 36) { r = 0.42; g = 0.36; b = 0.26; }
  for (const s of G.STREETS.redriver || []) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) { r = 0.48; g = 0.4; b = 0.3; break; }
  if (roadD(x, z) < 2.4) { r = 0.46; g = 0.38; b = 0.28; }
  c.setRGB(r, g, b);
}
function rrSplat(x, z, h, sl, o) {
  let road = 0; for (const s of G.STREETS.redriver) if (x > s.x0 - 1 && x < s.x1 + 1 && z > s.z0 - 1 && z < s.z1 + 1) { road = 0.9; break; }
  if (!road) road = 0.8 * sat((3.2 - roadD(x, z)) / 1.4);
  const rd = Math.abs(x - W.RR_RIVER(z));
  o[0] = sat((18 - rd) / 8 + (Math.hypot(x + 200, z + 260) < 36 ? 0.7 : 0)) * (1 - road); o[1] = sat((34 - rd) / 12) * 0.6 * (1 - road); o[2] = road; o[3] = sat((24 - Math.abs(x - W.RR_RIDGE_X)) / 10) * (1 - road);
  return 0.95 + W.noise(x / 90, z / 90) * 0.08;
}
function buildRedRiver(group, R) {
  const hf = R.height, r = D.rng(1873), map = 'redriver', rx = W.RR_RIVER, RZ = W.RR_RAIL_Z, WY = W.RR_WATER;
  G.STREETS.redriver = R.streets; G.SPLAT.redriver = rrSplat;
  G.ROADS.redriver = [W.RR_TRAIL, W.RR_FARMROAD].flatMap(P => P.slice(1).map((p, i) => [P[i], p]));
  G.buildTerrainFor(hf, rrCol, group, R.buildings, 1e5, map);
  const b = new G.Builder(), glow = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) E.drawEast(B, b, glow, hf, r, lights, group);
  // the Red River, brown with prairie mud
  const rp = []; for (let z = -340; z <= 340; z += 5) rp.push([rx(z), z]); ribbon(group, GA.water(0x6a5438, 0x9a9078, 0x140e06), rp, 15, () => WY);
  // the Northern Pacific across the valley, with its telegraph, and the iron truss bridge over the river
  rails(b, hf, [[-334, RZ], [334, RZ]], 1.5); for (let x = -330; x < 330; x += 26) { const zz = RZ + 5, y0 = hf(x, zz); if (y0 > 1) { b.box(x, y0 + 4, zz, 0.3, 8, 0.3, 0x4a3a2c); b.box(x, y0 + 7.5, zz, 2.4, 0.2, 0.2, 0x4a3a2c); } }
  { const x0 = rx(RZ), y = 2.55; b.box(x0, y, RZ, 52, 0.3, 8.6, 0x6a5440);
    for (const s of [-1, 1]) { b.box(x0, y + 3.4, RZ + s * 4.2, 52, 0.3, 0.3, IRON); for (let k = -6; k <= 6; k++) { b.box(x0 + k * 4.2, y + 1.7, RZ + s * 4.2, 0.2, 3.4, 0.2, IRON); b.box(x0 + k * 4.2 + 2.1, y + 1.7, RZ + s * 4.2, 0.12, 3.9, 0.12, IRON, 0, 0, k % 2 ? 0.9 : -0.9); } }
    for (const k of [-12, 0, 12]) b.box(x0 + k, WY - 1, RZ, 3, 3, 6, 0x8a8278); }
  // bonanza wheat: shocks standing in the stubble, reapers left in the rows; the east field chewed to the ground by locusts
  const shocks = []; for (const f of W.RR_FIELDS) if (f[0] < 0) for (let x = f[0] + 6; x < f[2] - 4; x += 9) for (let z = f[1] + 6; z < f[3] - 4; z += 9) if (r() < 0.75 && !W.blocked(x, z, 2, map) && roadD(x, z) > 4) shocks.push([x + (r() - 0.5) * 3, z + (r() - 0.5) * 3]);
  for (const [x, z, a] of [[-240, 10, 0.2], [-200, 110, 1.4], [-100, 0, -0.3]]) { const y = hf(x, z); b.box(x, y + 1.0, z, 2.4, 0.4, 1.6, 0x8a2a20, a); K3.place(b, x, y, z, a, (l) => { for (const s of [-1, 1]) K3.wheel(l, s * 1.4, 0.9, 0, 0.9, 0, 0x8a3020); for (let k = 0; k < 6; k++) { const t = k * 1.047, yy = 1.55 + Math.sin(t) * 0.75, zz = 1.9 + Math.cos(t) * 0.75; l.box(0, yy, zz, 3.4, 0.1, 0.16, 0xd8b050); for (const s of [-1, 1]) K3.beam(l, s * 1.6, 1.55, 1.9, s * 1.6, yy, zz, 0.09, 0x8a6a40); } l.box(0, 0.45, 2.1, 3.6, 0.14, 1.2, 0x8a3020); for (let k = -5; k <= 5; k++) K3.beam(l, k * 0.34, 0.45, 2.65, k * 0.34, 0.4, 3.05, 0.08, 0x9a9aa0); K3.beam(l, 0.4, 1.2, -0.6, 0.4, 2.0, -1.0, 0.12, 0x3a3a3a); l.box(0.4, 2.05, -1.05, 0.55, 0.12, 0.45, 0x2a2420); }); }
  // the steam thresher at the bonanza farm, belted to its engine
  { const x = -170, z = 52, y = hf(x, z); b.box(x, y + 1.6, z, 2.6, 2.4, 6, 0x8a3a22); b.geo(new T.CylinderGeometry(0.95, 0.95, 3.6, 12).rotateX(Math.PI / 2), x + 9, y + 1.9, z - 0.2, 1, 1, 1, 0x34303a); for (const u of [-1.6, -0.4, 0.8]) b.geo(new T.CylinderGeometry(1.0, 1.0, 0.12, 12).rotateX(Math.PI / 2), x + 9, y + 1.9, z + u, 1, 1, 1, 0xd0a040); b.box(x + 9, y + 1.6, z + 2.1, 2.0, 1.8, 1.2, 0x8a2418); K3.stack(b, x + 9, y + 2.6, z - 1.6, 0.3, 2.4, 0x2a2628); for (const s of [-1, 1]) { K3.wheel(b, x + 9 + s * 1.15, y + 1.0, z + 1.2, 1.0, 0, 0x8a3020); K3.wheel(b, x + 9 + s * 1.05, y + 0.65, z - 1.4, 0.65, 0, 0x8a3020); K3.wheel(b, x + s * 1.45, y + 0.8, z - 2.2, 0.8, 0); K3.wheel(b, x + s * 1.45, y + 0.8, z + 2.2, 0.8, 0); } b.box(x + 4.5, y + 2.4, z, 9, 0.06, 0.3, 0x3a2a1a); b.geo(NO.northGeos().stack, x - 4, y, z + 3, 2.4, 1.8, 2.4, 0xc8a860); }
  // a train of Red River carts on the Pembina trail, and the cart wright's wheels
  const tr = W.RR_TRAIL; for (let i = 0; i < 6; i++) { const t = 0.55 + i * 0.05, seg = Math.floor(t * (tr.length - 1)), u = t * (tr.length - 1) - seg, [x0, z0] = tr[seg], [x1, z1] = tr[seg + 1], x = x0 + (x1 - x0) * u + 3, z = z0 + (z1 - z0) * u, a = Math.atan2(x1 - x0, z1 - z0), y = hf(x, z);
    K3.place(b, x, y, z, a, (l) => { l.box(0, 1.2, 0, 1.6, 0.14, 2.6, 0x8a6a48); for (const s of [-1, 1]) { l.box(s * 0.8, 1.9, 0, 0.1, 0.12, 2.7, 0x8a7a5a); for (let k = -2; k <= 2; k++) l.box(s * 0.8, 1.55, k * 0.6, 0.09, 0.7, 0.09, 0x6a5a40); K3.wheel(l, s * 1.05, 1.3, -0.1, 1.3, 0, 0x8a6a40); K3.beam(l, s * 0.62, 1.2, 1.2, s * 0.5, 1.1, 4.2, 0.12, 0x6a5a40); } l.box(0, 1.3, -0.1, 2.3, 0.16, 0.16, 0x4a3a28); for (let k = 0; k < 4; k++) l.box((k % 2 - 0.5) * 0.7, 1.55 + Math.floor(k / 2) * 0.45, (k % 2) * 0.5 - 0.5, 0.8, 0.45, 1.1, k % 2 ? 0xb8a888 : 0x8a6440, k * 0.2); l.box(0, 2.35, -0.2, 1.0, 0.3, 1.2, 0xc8b890, 0.3); }); K3.mule(b, x + Math.sin(a) * 3.6, y, z + Math.cos(a) * 3.6, a, i % 2 ? 0x5a3a26 : 0x8a6a48); }
  for (let k = 0; k < 4; k++) K3.wheel(b, -116 + k * 0.45, hf(-116, -212) + 1.3, -212 + k * 0.1, 1.3, k * 0.08, 0x8a6a40);
  // the professor's camp on the beach ridge
  { const x = -276, z = -118; K3.tent(b, hf, x, z, 0.3, 0xe0d8c0); b.box(x + 6, hf(x + 6, z) - 0.4, z + 4, 3, 1, 3, 0x3a3428); b.box(x + 4, hf(x + 4, z) + 0.4, z - 3, 1.6, 0.8, 0.8, 0x5a4430); }
  // the whiskey traders' tents and kegs, Whiskey Jack's sod fort on the line, and the iron posts of the border survey
  for (const [x, z, a] of [[-56, -296, 0.3], [-70, -306, -0.5], [-44, -310, 1.0]]) K3.tent(b, hf, x, z, a, 0xb8b098);
  for (let i = 0; i < 10; i++) { const x = -52 + (i % 5) * 1.0, z = -290 + Math.floor(i / 5) * 1.0, y = hf(x, z); K3.barrel(b, x, y, z, 0.38, 0.8); }
  { const x = -80, z = -318, y = hf(x, z); for (const [dx, dz, w, d] of [[0, -7, 14, 1.6], [0, 7, 14, 1.6], [-7, 0, 1.6, 14], [7, 0, 1.6, 6]]) { b.box(x + dx, y + 0.9, z + dz, w, 1.8, d, 0x5a4a30); for (let k = 0; k < Math.max(w, d) / 1.6; k++) b.box(x + dx + (w > d ? -w / 2 + 0.8 + k * 1.6 : 0), y + 1.95, z + dz + (w > d ? 0 : -d / 2 + 0.8 + k * 1.6), w > d ? 1.45 : d > w ? w + 0.15 : 1.4, 0.34, w > d ? d + 0.15 : 1.45, k % 2 ? 0x6a6a36 : 0x5a4a30); } b.box(x - 2, y + 1.2, z - 2, 6, 2.4, 5, 0x4a3a28); b.box(x - 2, y + 2.5, z - 2, 6.4, 0.3, 5.4, 0x5a5a3a); }
  for (let x = -320; x <= 320; x += 40) { const z = -334, y = hf(x, z); b.box(x, y + 1.0, z, 0.4, 2.0, 0.4, 0x3a3a3e); b.box(x, y + 2.1, z, 0.5, 0.2, 0.5, 0x3a3a3e); }
  // the horse thieves' brush corral in the river woods
  { const x = -66, z = 272; for (const [x0, z0, x1, z1] of [[-8, -6, 8, -6], [-8, 6, 8, 6], [-8, -6, -8, 6]]) K3.fence(b, hf, x + x0, z + z0, x + x1, z + z1, null, { split: true, h: 1.4, bay: 2.6 }); for (let k = 0; k < 3; k++) K3.mule(b, x - 4 + k * 3, hf(x - 4 + k * 3, z), z + (k % 2) * 2 - 1, k * 1.9, [0x5a3a26, 0x2a2420, 0x9a7a54][k]); }
  // the egg beds: pitted, bare ground
  for (let i = 0; i < 40; i++) { const a = r() * 6.28, d = r() * 30, x = -200 + Math.cos(a) * d, z = -260 + Math.sin(a) * d, y = hf(x, z); b.box(x, y + 0.02, z, 0.6, 0.05, 0.6, 0x1e1a14, a); }
  K3.paint(b, hf);
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  const inst = instancer(group), sg = Sx.southGeos(), ng = NO.northGeos();
  const lp = []; for (let x = -76; x <= 16; x += 14) for (const z of [133.5, 146.5]) lp.push([x, z]); for (let x = -92; x <= -8; x += 14) for (const z of [-234.5, -221.5]) lp.push([x, z]);
  lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.6, map)));
  inst(ng.stack, new T.MeshLambertMaterial({ color: 0xffffff }), shocks, (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.5 + r() * 0.2; o.scale.set(s, s * 1.1, s); o.rotation.y = r() * 6.28; c.setRGB(0.82, 0.7, 0.4); });
  // the trees: cottonwood, elm and bur oak only along the river; a shelter belt at the bonanza farm
  const place = placer(r, hf, map), town = (x, z) => Math.hypot(x + 30, z - 150) < 52 || Math.hypot(x + 50, z + 228) < 44;
  const riverWood = (x, z) => { const d = Math.abs(x - rx(z)); return d > 16 && d < 40 + W.noise(z / 30, 1) * 10; };
  const free = (x, z) => !town(x, z) && Math.abs(z - RZ) > 6 && roadD(x, z) > 4 && !inField(x, z, 2);
  E.scatterTrees(group, hf, r, map, place(700, (x, z) => riverWood(x, z) && free(x, z)), 'elm');
  E.scatterTrees(group, hf, r, map, place(300, (x, z) => riverWood(x, z) && free(x, z)), 'oak', true);
  const belt = []; for (let x = -236; x <= -164; x += 5) belt.push([x, 34]); E.scatterTrees(group, hf, r, map, belt.filter(p => !W.blocked(p[0], p[1], 2, map)), 'elm');
  // tallgrass and wildflowers to the horizon
  inst(sg.cane, G.windMatFor(0xffffff), place(8500, (x, z) => free(x, z) && !riverWood(x, z) && Math.abs(x - rx(z)) > 16 && Math.hypot(x + 200, z + 260) > 34), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.4 + r() * 0.25; o.scale.set(s * 2.2, s, s * 2.2); o.rotation.y = r() * 6.28; const g0 = r(); c.setRGB(0.62 + g0 * 0.18, 0.62 + g0 * 0.06, 0.32); }, true);
  inst(new T.IcosahedronGeometry(0.16, 0), new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0x181818 }), place(1600, (x, z) => free(x, z) && Math.abs(x - rx(z)) > 16), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) + 0.6 + r() * 0.3, p[1]); const k = r(); c.setRGB(k < 0.4 ? 0.85 : k < 0.7 ? 0.95 : 0.6, k < 0.4 ? 0.5 : k < 0.7 ? 0.82 : 0.4, k < 0.4 ? 0.9 : k < 0.7 ? 0.3 : 0.8); }, true);
  // locusts in the air over the east field
  inst(new T.BoxGeometry(0.22, 0.06, 0.1), new T.MeshLambertMaterial({ color: 0xffffff }), (() => { const o = []; for (let i = 0; i < 500; i++) o.push([150 + (r() - 0.5) * 100, 80 + (r() - 0.5) * 80]); return o; })(), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) + 0.6 + r() * 4, p[1]); o.rotation.y = r() * 6.28; c.setRGB(0.4, 0.4, 0.2); });
}

G.regionStyles.redriver = buildRedRiver;

// ---------------- quest pickups ----------------
const PICK = { eggpod: 1, furbale: 1 };
const baseModel = G.makeModel;
G.makeModel = function (info) {
  if (info.k !== 'o' || !PICK[info.ty]) return baseModel(info);
  const g = new T.Group(), L = (c, e) => new T.MeshLambertMaterial(Object.assign({ color: c }, e ? { emissive: e } : {}));
  if (info.ty === 'eggpod') { const dirt = new T.Mesh(new T.CylinderGeometry(0.35, 0.42, 0.12, 8), L(0x3a2e20)); dirt.position.y = 0.06; g.add(dirt); for (let i = 0; i < 3; i++) { const p = new T.Mesh(new T.CapsuleGeometry ? new T.CapsuleGeometry(0.06, 0.24, 2, 6) : new T.CylinderGeometry(0.06, 0.06, 0.3, 6), L(0x8a7a40, 0x1a1608)); p.position.set((i - 1) * 0.14, 0.22, 0); p.rotation.z = (i - 1) * 0.4; g.add(p); } g.userData.h = 0.4; }
  else { const bl = new T.Mesh(new T.BoxGeometry(0.6, 0.4, 0.4), L(0x5a3a22)); bl.position.y = 0.2; g.add(bl); for (const s of [-1, 1]) { const st = new T.Mesh(new T.BoxGeometry(0.04, 0.42, 0.42), L(0xc8b080)); st.position.set(s * 0.18, 0.2, 0); g.add(st); } g.userData.h = 0.6; }
  g.userData.obj = true; g.userData.spin = 0;
  return g;
};
})();
