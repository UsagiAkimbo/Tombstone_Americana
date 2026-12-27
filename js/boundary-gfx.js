// SUNDOWN REACH - 0.46: drawing the Boundary Waters. Cold blue lakes with a rocky shelf along every shore, grey granite
// knobs and boulders, tall white pine and red pine over paper birch, wild rice standing in the shallow bays, birchbark
// canoes pulled up at every landing, the gold camp of Winston City with the headframes of the old diggings, the Defoe
// family's rice camp, the stockade of Basswood House, Curtain Falls pouring over its granite ledge, the runners' tents and
// kegs on Lac la Croix, the border cairn at Prairie Portage, and the red iron rock of Soudan Hill with the survey's transit.
// Same budget as the other zones: one merged mesh for the buildings, one for the glowing windows, instanced plants, at
// most four lights.
'use strict';
(() => {
const D = WWD, W = WWW;
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.rx || !G.rx.east || !G.rx.south || !G.rx.georgia || !G.rx.north) return;
const T = THREE, { placer, instancer, vcol } = G.rx;
const E = G.rx.east, Sx = G.rx.south, GA = G.rx.georgia, NO = G.rx.north, { CONE8, lamps, ribbon } = E;
const sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const K3 = G.rx.pulp;
const TX = G.TEXSETS; if (TX) TX.boundary = ['grass', 'granite', 'leaf', 'road', 'mud'];

const trailD = (x, z) => Math.min(...W.BD_TRAILS.map(P => Sx.segD(x, z, P)));
const hillK = (x, z) => sat((60 - Math.hypot(x - W.BD_HILL[0], z - W.BD_HILL[1])) / 40);
const riceK = (x, z) => Math.max(...W.BD_RICE.map(r => sat((r[2] - Math.hypot(x - r[0], z - r[1])) / (r[2] * 0.5))));
function bdCol(x, z, h, sl, c) {
  let r = 0.19, g = 0.26, b = 0.13; const n = W.noise(x / 22, z / 22) * 0.05; r += n; g += n; b += n * 0.5;
  // bare granite on the knobs, the steep places and the shore
  const d = W.BD_LAKEIN(x, z), rock = sat(Math.max(sl * 1.6 - 0.2, (h - 6.2) / 2.5 * (1 - hillK(x, z)), sat((d + 10) / 8) * (1 - sat(d / 2))));
  r = r * (1 - rock) + 0.4 * rock; g = g * (1 - rock) + 0.39 * rock; b = b * (1 - rock) + 0.37 * rock;
  const hk = hillK(x, z); r = r * (1 - hk) + 0.42 * hk; g = g * (1 - hk) + 0.2 * hk; b = b * (1 - hk) + 0.13 * hk;          // red iron rock on Soudan Hill
  const w = sat(d / 3); r = r * (1 - w) + 0.36 * w; g = g * (1 - w) + 0.34 * w; b = b * (1 - w) + 0.28 * w;              // the lake bed
  const t = sat((3 - trailD(x, z)) / 2) * 0.8; r = r * (1 - t) + 0.4 * t; g = g * (1 - t) + 0.33 * t; b = b * (1 - t) + 0.24 * t;
  for (const st of G.STREETS.boundary || []) if (x > st.x0 && x < st.x1 && z > st.z0 && z < st.z1) { r = 0.5; g = 0.44; b = 0.34; break; }
  c.setRGB(r, g, b);
}
function bdSplat(x, z, h, sl, o) {
  let road = sat((3 - trailD(x, z)) / 2) * 0.85; for (const st of G.STREETS.boundary) if (x > st.x0 - 1 && x < st.x1 + 1 && z > st.z0 - 1 && z < st.z1 + 1) { road = 0.9; break; }
  const d = W.BD_LAKEIN(x, z), rock = sat(Math.max(sl * 1.6 - 0.2, (h - 6.2) / 2.5, hillK(x, z) * 0.8, sat((d + 10) / 8)));
  o[0] = rock * (1 - road); o[1] = (1 - rock) * sat(0.4 + W.noise(x / 30, z / 30) * 0.6) * (1 - road); o[2] = road; o[3] = sat(d / 2) * (1 - road);
  return 0.95 + W.noise(x / 90, z / 90) * 0.08;
}
let DOME = null; const dome = () => DOME || (DOME = new T.SphereGeometry(1, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2));
function canoe(b, x, z, y, ry, flip) {   // a birchbark canoe, pulled up on the rocks or turned over
  const c = Math.cos(ry), s = Math.sin(ry);
  b.box(x, y + (flip ? 0.36 : 0.18), z, 0.9, 0.36, 5.2, 0xd0b88a, ry); b.box(x + s * 2.55, y + 0.4, z + c * 2.55, 0.5, 0.5, 0.4, 0xc0a478, ry); b.box(x - s * 2.55, y + 0.4, z - c * 2.55, 0.5, 0.5, 0.4, 0xc0a478, ry);
  if (!flip) b.box(x, y + 0.38, z, 0.7, 0.05, 4.6, 0x3a2a1a, ry); else b.box(x, y + 0.56, z, 0.2, 0.04, 5.0, 0x2a2018, ry);
}
function headframe(b, glow, hf, x, z) {   // a timber headframe over an old shaft, with its tailings
  const y = hf(x, z);
  K3.headframe(b, glow, x, y, z, 0, { H: 7.5, w: 1.4, R: 0.95 });
  b.geo(new T.ConeGeometry(1, 1, 7), x + 6, y + 1.1, z + 2, 4.5, 2.2, 3.5, 0x6a5a48);
  for (let i = 0; i < 7; i++) K3.rock(b, x + 6 + Math.cos(i) * (2 + i % 3), y + 0.3, z + 2 + Math.sin(i) * (2 + i % 2), 0.6, 0.45, 0.6, i % 3 ? 0x6a5a48 : 0x8a4a38, i);
}
function buildBoundary(group, R) {
  const hf = R.height, r = D.rng(1866), map = 'boundary', WY = W.BD_WATER;
  G.STREETS.boundary = R.streets; G.SPLAT.boundary = bdSplat; G.ROADS.boundary = [];
  G.buildTerrainFor(hf, bdCol, group, R.buildings, 1e5, map);
  const b = new G.Builder(), glow = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) E.drawEast(B, b, glow, hf, r, lights, group);
  // the lakes, out to the fog
  Sx.sheet(group, new T.MeshPhongMaterial({ color: 0x2e4e62, specular: 0xb0c8d8, shininess: 90, emissive: 0x060e16, transparent: true, opacity: 0.9 }), WY).scale.set(2, 1, 2);
  // Basswood House: a stockade with gates on the street, a flagstaff, the landing and its canoes
  { const x0 = -52, x1 = 92, z0 = -266, z1 = -206, post = (x, z) => { const y = hf(x, z), v = Math.abs(Math.round(x * 3 + z * 7)) % 3, hh = 3.5 + v * 0.25; b.cyl(x, y + hh / 2, z, 0.34, hh, v === 1 ? 0x6a5038 : 0x5a4632, 5, 0.3); b.cyl(x, y + hh + 0.3, z, 0.3, 0.6, 0x8a6a48, 5, 0.02); };
    for (let x = x0; x <= x1; x += 1.6) { post(x, z0); if (x < -42 || x > 82) post(x, z1); }
    for (let z = z0; z <= z1; z += 1.6) if (Math.abs(z + 235) > 6) { post(x0, z); post(x1, z); }
    for (const [x, z] of [[x0, z0], [x1, z0]]) { const y = hf(x, z); b.box(x, y + 4.5, z, 5, 3, 5, 0x6a5438); b.geo(CONE8, x, y + 7, z, 3.8, 2, 3.8, 0x3a3028); }
    const fy = hf(20, -262); b.cyl(20, fy + 7, -262, 0.12, 14, 0xe0dcd0, 6); b.box(20.9, fy + 13, -262, 1.8, 1.1, 0.05, 0xb02a22); b.box(20, fy + 14.15, -262, 0.3, 0.3, 0.3, 0xd0a040); K3.skull(b, 20, hf(20, -206) + 4.6, -206, 0, 1.6);
    for (let z = -206; z > -186; z -= 2) b.box(64, WY + 0.5, z, 3.5, 0.25, 2.0, 0x6a5a48);
    for (let k = 0; k < 5; k++) canoe(b, 74 + k * 2.4, -200, Math.max(hf(74 + k * 2.4, -200), WY), 0.05 * k, k % 2); }
  // Winston City: the old diggings south of town with their headframes, sluices on the creek, and canoes at the landing
  for (const [x, z] of [[30, 292], [62, 310], [88, 288], [16, 318]]) headframe(b, glow, hf, x, z);
  for (let k = 0; k < 6; k++) { const x = -40 + k * 3.2, z = 262 + k * 0.6, y = hf(x, z); b.box(x, y + 0.6, z, 3.2, 0.14, 0.9, 0x7a6448, 0.1); for (const s of [-1, 1]) b.box(x + s * 0.045, y + 0.8, z + s * 0.45, 3.2, 0.3, 0.1, 0x8a7050, 0.1); for (const u of [-1, 0, 1]) b.box(x + u, y + 0.72, z - u * 0.1, 0.1, 0.1, 0.9, 0x4a3828, 0.1); b.box(x, y + 0.3, z, 0.15, 0.6, 0.15, 0x5a4430); }
  // the Defoe family camp: bark lodges, rice-drying racks, canoes drawn up at the rice beds
  for (const [x, z] of [[-150, 176], [-112, 180]]) { const y = hf(x, z); b.geo(dome(), x, y, z, 2.8, 2.4, 2.8, 0xb8a280); b.box(x, y + 0.9, z + 2.6, 0.9, 1.8, 0.1, 0x3a2a1a); }
  for (let k = 0; k < 3; k++) { const x = -138 + k * 8, z = 186, y = hf(x, z); for (const dx of [-1.6, 1.6]) b.box(x + dx, y + 0.8, z, 0.12, 1.6, 0.12, 0x5a4430); b.box(x, y + 1.5, z, 3.6, 0.06, 1.6, 0x8a7a48); }
  for (let k = 0; k < 4; k++) { const x = -150 + k * 6, z = 156 - k, y = Math.max(hf(x, z), WY); canoe(b, x, z, y, 0.3 + k * 0.2, false); }
  // Curtain Falls: a granite ledge with the river pouring over it, and the brigade's broken canoes below
  { const x = -255, z = -128, y = hf(x, z); const rock = new T.DodecahedronGeometry(1, 0); for (const sd of [-1, 1]) for (let k = 0; k < 7; k++) { const u = sd * (5.5 + k * 3.2 + r() * 1.5), hh = 8.5 - k * 0.7 + r() * 1.5; K3.rock(b, x + u, y + hh * 0.45, z - 4 - r() * 2, 2.6 + r() * 1.6, hh * 0.55, 3 + r() * 1.5, r() < 0.5 ? 0x7e7a72 : 0x6c6862, r() * 6.28, 1 + k % 4); }
    K3.rock(b, x, y + 7.8, z - 6, 4.5, 1.6, 3.5, 0x76736c, 0.4); for (let k = 0; k < 5; k++) K3.rock(b, x - 4 + k * 2 + r(), y + 0.3, z + 1.5 + r() * 2, 0.8 + r() * 0.6, 0.5, 0.8, 0x68645e, r() * 6);
    const fall = new T.MeshLambertMaterial({ color: 0xe8f0f4, emissive: 0x3a4448, transparent: true, opacity: 0.8, side: T.DoubleSide });
    const fm = new T.Mesh(new T.PlaneGeometry(8, 7.6), fall); fm.position.set(x, y + 3.8, z - 2.4); group.add(fm);
    ribbon(group, new T.MeshLambertMaterial({ color: 0xf0f4f4, emissive: 0x404848, transparent: true, opacity: 0.7 }), [[x - 5, z], [x + 5, z]], 2.2, () => y + 0.15);
    ribbon(group, new T.MeshPhongMaterial({ color: 0x3a5a6a, specular: 0xa0b8c8, shininess: 80, emissive: 0x061018, transparent: true, opacity: 0.85 }), [[x, z], [x + 2, z + 14], [x + 8, z + 30], [x + 12, z + 50], [x + 16, z + 66], [x + 18, z + 80]], 1.8, (px, pz) => hf(px, pz) + 0.12);
    for (let k = 0; k < 3; k++) canoe(b, x + 6 + k * 5, z + 12 + k * 4, hf(x + 6 + k * 5, z + 12 + k * 4), 1 + k, true); }
  // the runners' camp on Lac la Croix: tents and kegs
  for (const [x, z, a] of [[-218, -258, 0.4], [-186, -282, 2.0], [-176, -256, 1.2], [-226, -280, 2.6]]) K3.tent(b, hf, x, z, a, 0xb8ac90);
  for (let i = 0; i < 18; i++) { const x = -206 + (i % 6) * 1.3, z = -252 + Math.floor(i / 6) * 1.3, y = hf(x, z); K3.barrel(b, x, y + (i >= 12 ? 1 : 0), z, 0.47, 1); }
  // the border cairn at Prairie Portage
  { const [x, z] = W.BD_PORTAGE; const y = hf(x + 14, z); b.geo(new T.ConeGeometry(1, 1, 6), x + 14, y + 1, z, 1.6, 2, 1.6, 0x8a8884); b.box(x + 14, y + 2.6, z, 0.18, 1.6, 0.18, 0x5a4430); }
  // Soudan Hill: red rock outcrops, test pits, and the survey's transit on its tripod at the camp
  for (let i = 0; i < 10; i++) { const a = r() * 6.28, d = 14 + r() * 30, x = W.BD_HILL[0] + Math.cos(a) * d, z = W.BD_HILL[1] + Math.sin(a) * d, y = hf(x, z); b.box(x, y + 0.02, z, 2.2, 0.06, 2.2, 0x2a1a14, a); K3.rock(b, x + 2, y + 0.4, z, 1.2, 0.8, 1, 0x9a4a34, a); K3.rock(b, x + 2.9, y + 0.2, z + 0.8, 0.6, 0.4, 0.55, 0x8a3e2c, a + 2); }
  { const x = 168, z = -26, y = hf(x, z); for (let k = 0; k < 3; k++) { const a = k * 2.1; b.box(x + Math.cos(a) * 0.4, y + 0.75, z + Math.sin(a) * 0.4, 0.06, 1.6, 0.06, 0x8a6a40, 0, Math.sin(a) * 0.25, -Math.cos(a) * 0.25); } b.box(x, y + 1.6, z, 0.6, 0.2, 0.2, 0xc0a040); }
  K3.paint(b, hf);
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  const inst = instancer(group), sg = Sx.southGeos();
  const lp = []; for (let x = -118; x <= 0; x += 13) for (const z of [209.5, 220.5]) lp.push([x, z]); for (let x = -38; x <= 80; x += 13) for (const z of [-240.5, -229.5]) lp.push([x, z]);
  lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.8, map) && !W.NPCS.some(n => n.map === map && Math.hypot(n.x - p[0], n.z - p[1]) < 2.5)));
  // the forest: white pine and red pine on the ridges, birch along the shores; none in the towns, on the trails or the hilltop
  const place = placer(r, hf, map), town = (x, z) => Math.hypot(x + 60, z - 215) < 46 || Math.hypot(x - 20, z + 236) < 52 || Math.hypot(x + 130, z - 172) < 22 || Math.hypot(x - 160, z + 36) < 16 || Math.hypot(x + 200, z + 268) < 30 || Math.hypot(x + 255, z + 122) < 16;
  const land = (x, z) => hf(x, z) > WY + 0.9 && W.BD_LAKEIN(x, z) < -3 && trailD(x, z) > 3.5 && !town(x, z) && !W.blocked(x, z, 2, map) && !W.contestedAt(map, x, z) && hillK(x, z) < 0.5;
  NO.northTrees(group, hf, r, place(1500, (x, z) => land(x, z) && r() < 0.9), 'wpine');
  GA.gaTrees(group, hf, r, place(800, (x, z) => land(x, z) && hf(x, z) > 4.5 && r() < 0.8), 'lpine');
  NO.northTrees(group, hf, r, place(500, (x, z) => land(x, z) && W.BD_LAKEIN(x, z) > -26 && r() < 0.9), 'birch');
  // granite boulders scattered through the woods and along the shores
  inst(K3.rockGeo(3), G.rx.vcol(new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true })), place(900, (x, z) => { const d = W.BD_LAKEIN(x, z); return d < 4 && !town(x, z) && trailD(x, z) > 2.5 && !W.blocked(x, z, 1.5, map) && (d > -8 || r() < 0.35); }),
    (o, p, c) => { const d = W.BD_LAKEIN(p[0], p[1]); o.position.set(p[0], Math.max(hf(p[0], p[1]), d > 0 ? WY - 0.6 : -9) - 0.2, p[1]); const s = 0.6 + r() * 1.8; o.scale.set(s, s * (0.5 + r() * 0.4), s * (0.7 + r() * 0.6)); o.rotation.y = r() * 6.28; const v = 0.44 + r() * 0.12, red = hillK(p[0], p[1]); c.setRGB(v + red * 0.12, v - red * 0.12, v - red * 0.16 - 0.02); });
  // wild rice in the shallow bays, sedge along the shelf
  inst(sg.cane, G.windMatFor(0xffffff), place(2400, (x, z) => riceK(x, z) > 0.2 && r() < 0.95), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.42 + r() * 0.18; o.scale.set(s * 1.2, s, s * 1.2); o.rotation.y = r() * 6.28; const v = 0.85 + r() * 0.2; c.setRGB(0.62 * v, 0.6 * v, 0.32 * v); }, true);
  inst(sg.cane, G.windMatFor(0xffffff), place(1600, (x, z) => { const d = W.BD_LAKEIN(x, z); return d > -2 && d < 3 && !town(x, z) && r() < 0.6; }), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.28 + r() * 0.14; o.scale.set(s * 1.3, s, s * 1.3); o.rotation.y = r() * 6.28; c.setRGB(0.4, 0.48, 0.26); }, true);
  // windfall logs in the bush
  NO.logs(group, hf, r, place(120, (x, z) => land(x, z) && r() < 0.5).map(p => [p[0], p[1], 0, r() * 6.28]), null);
}

G.regionStyles.boundary = buildBoundary;

// ---------------- quest pickups ----------------
const PICK = { bd_rice: 1, bd_furpack: 1 };
const baseModel = G.makeModel;
G.makeModel = function (info) {
  if (info.k !== 'o' || !PICK[info.ty]) return baseModel(info);
  const g = new T.Group(), L = (c) => new T.MeshLambertMaterial({ color: c });
  if (info.ty === 'bd_rice') { for (let k = 0; k < 9; k++) { const s = new T.Mesh(new T.BoxGeometry(0.03, 0.9, 0.03), L(0xb0a050)); s.position.set((k - 4) * 0.035, 0.45, 0); s.rotation.z = (k - 4) * 0.06; g.add(s); } const tie = new T.Mesh(new T.BoxGeometry(0.34, 0.06, 0.1), L(0x7a6040)); tie.position.y = 0.32; g.add(tie); g.userData.h = 1.0; }
  else { const p = new T.Mesh(new T.BoxGeometry(0.8, 0.6, 0.5), L(0x6a5038)); p.position.y = 0.3; g.add(p); const s = new T.Mesh(new T.BoxGeometry(0.84, 0.08, 0.54), L(0x3a2a1a)); s.position.y = 0.4; g.add(s); const f = new T.Mesh(new T.BoxGeometry(0.6, 0.12, 0.4), L(0x8a6a48)); f.position.y = 0.66; g.add(f); g.userData.h = 0.9; }
  g.userData.obj = true; g.userData.spin = 0;
  return g;
};
})();
