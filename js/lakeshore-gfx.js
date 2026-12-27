// SUNDOWN REACH - 0.42: drawing the Lake Michigan Shore. The inland sea to the horizon with a line of surf, white beach
// and towering dunes in marram grass, cottonwood and jack pine on the dune ridges, oak woods inland, the bog in the
// hollow, the wreck of the Augusta on the sand, the Michigan City and St. Joseph lights at the ends of their piers,
// schooners and a steamer on the lake, the wreckers' red lanterns on the dune tops, peach orchards in rows, and the
// timber pirates' log piles in the pine. Same budget as the other zones: one merged mesh for the buildings, one for the
// glowing windows, instanced plants and lamps, at most four lights.
'use strict';
(() => {
const D = WWD, W = WWW;
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.rx || !G.rx.east || !G.rx.south || !G.rx.georgia || !G.rx.north) return;
const T = THREE, { placer, instancer, vcol } = G.rx;
const E = G.rx.east, Sx = G.rx.south, GA = G.rx.georgia, NO = G.rx.north, { lamps, rails, ribbon, ship, WIN } = E;
const sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const K3 = G.rx.pulp;
const TX = G.TEXSETS; if (TX) TX.lakeshore = ['sand', 'grass', 'leaf', 'road', 'mud'];

function lsGeos() {
  if (G._lsTrees) return G._lsTrees;
  const ico = new T.IcosahedronGeometry(1, 0);
  // a peach tree: a short forked trunk and a round, open crown, pink at the edges in blossom time
  const pc = new G.Builder(); pc.cyl(0, 0.8, 0, 0.12, 1.6, 0x5a4434, 5, 0.16); for (const a of [0.6, 2.7, 4.6]) pc.box(Math.cos(a) * 0.4, 1.8, Math.sin(a) * 0.4, 0.08, 0.08, 1.2, 0x5a4434, a, 0.6);
  for (const [x, y, z, s, col] of [[0, 2.6, 0, 1.3, 0x5a7a3a], [0.8, 2.3, 0.3, 0.8, 0xd890a0], [-0.7, 2.4, -0.4, 0.8, 0x5a7a3a], [0.2, 3.1, -0.6, 0.7, 0xe8a8b8]]) pc.geo(ico, x, y, z, s, s * 0.8, s, col);
  return (G._lsTrees = { peach: pc.mesh().geometry });
}
const dune = (x, z) => Math.max(W.LS_DUNEK(x, z), ...[W.LS_SLIDE, W.LS_BALDY].map(d => sat(1.2 - Math.hypot(x - d[0], z - d[1]) / d[2])));
const roadD = (x, z) => Sx.segD(x, z, W.LS_ROAD);
function lsCol(x, z, h, sl, c) {
  let r = 0.42, g = 0.48, b = 0.26; const n = W.noise(x / 22, z / 22) * 0.05; r += n; g += n; b += n * 0.5;
  const d = z - W.LS_SHORE(x), sand = sat(1 - (d - 6) / 10) + dune(x, z) * 0.75; const s = sat(sand); r = r * (1 - s) + 0.8 * s; g = g * (1 - s) + 0.72 * s; b = b * (1 - s) + 0.52 * s;
  const db = Math.hypot(x - W.LS_BOG[0], z - W.LS_BOG[1]); if (db < W.LS_BOG[2] + 6) { const k = sat((W.LS_BOG[2] + 6 - db) / 8); r = r * (1 - k) + 0.3 * k; g = g * (1 - k) + 0.32 * k; b = b * (1 - k) + 0.2 * k; }
  for (const st of G.STREETS.lakeshore || []) if (x > st.x0 && x < st.x1 && z > st.z0 && z < st.z1) { r = 0.62; g = 0.56; b = 0.44; break; }
  if (roadD(x, z) < 2.6) { r = 0.64; g = 0.58; b = 0.46; }
  c.setRGB(r, g, b);
}
function lsSplat(x, z, h, sl, o) {
  let road = 0; for (const st of G.STREETS.lakeshore) if (x > st.x0 - 1 && x < st.x1 + 1 && z > st.z0 - 1 && z < st.z1 + 1) { road = 0.9; break; }
  if (!road) road = 0.8 * sat((3.4 - roadD(x, z)) / 1.4);
  const d = z - W.LS_SHORE(x), sand = sat(sat(1 - (d - 6) / 10) + dune(x, z) * 0.8);
  o[0] = (1 - sand) * 0.7 * (1 - road); o[1] = (1 - sand) * sat(0.3 + W.noise(x / 30, z / 30) * 0.6) * (1 - road); o[2] = road; o[3] = sat((W.LS_BOG[2] + 4 - Math.hypot(x - W.LS_BOG[0], z - W.LS_BOG[1])) / 8) * (1 - road);
  return 0.95 + W.noise(x / 90, z / 90) * 0.08;
}
function buildLakeshore(group, R) {
  const hf = R.height, r = D.rng(1871), map = 'lakeshore', sz = W.LS_SHORE, WY = W.LS_WATER, RZ = W.LS_RAIL_Z;
  G.STREETS.lakeshore = R.streets; G.SPLAT.lakeshore = lsSplat; G.ROADS.lakeshore = W.LS_ROAD.slice(1).map((p, i) => [W.LS_ROAD[i], p]);
  G.buildTerrainFor(hf, lsCol, group, R.buildings, 1e5, map);
  const b = new G.Builder(), glow = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) E.drawEast(B, b, glow, hf, r, lights, group);
  // the lake, and a line of surf along the beach
  Sx.sheet(group, new T.MeshPhongMaterial({ color: 0x3a6a80, specular: 0xc0d8e0, shininess: 90, emissive: 0x081418, transparent: true, opacity: 0.92 }), WY);
  const surf = []; for (let x = -340; x <= 340; x += 5) surf.push([x, sz(x) - 4]); ribbon(group, new T.MeshLambertMaterial({ color: 0xf0f4f4, emissive: 0x404848, transparent: true, opacity: 0.75 }), surf, 0.9, () => WY + 0.03);
  // the piers and their lights: white at Michigan City, red at St. Joseph
  W.LS_PIERS.forEach((p, i) => { const z0 = sz(p[0]) + 2, z1 = sz(p[0]) - 42; for (let z = z0; z > z1; z -= 2) b.box(p[0], Math.max(hf(p[0], z), WY) + 0.6, z, p[1] + 0.4, 0.3, 2.0, 0x6a5a48); for (let z = z0; z > z1; z -= 4) for (const s of [-1, 1]) b.box(p[0] + s * (p[1] / 2 + 0.2), WY - 0.6, z, 0.4, 2.6, 0.4, 0x3a2e22);
    const [lx, lz] = W.LS_LIGHTS[i], y = Math.max(hf(lx, lz), WY) + 0.7; K3.lighthouse(b, glow, lx, y, lz, { h: 12, r: 1.9, col: i ? 0xb03a2a : 0xf0ece0, stripe: i ? 0xe8e0d0 : 0xa82a20 });
    for (let k = 0; k < 14; k++) K3.rock(b, lx + Math.cos(k * 0.9) * (2.6 + k % 2), WY + 0.1, lz + Math.sin(k * 0.9) * (2.6 + k % 2), 1.0, 0.7, 1.0, 0x8a8680, k); });
  // schooners and a steamer out on the lake
  ship(b, -10, -205, Math.PI / 2 + 0.3, WY); ship(b, 130, -190, Math.PI / 2 - 0.2, WY); ship(b, -230, -215, Math.PI / 2, WY, 'steamer'); ship(b, 300, -230, 0.6, WY);
  // the wreck of the Augusta on the beach below the Hoosier Slide
  { const x = -150, z = sz(-150) + 1, y = hf(x, z); b.box(x, y + 0.9, z, 5, 2.4, 22, 0x3a2e24, 1.3, 0.12, 0.35); for (let k = -3; k <= 3; k++) b.box(x + Math.sin(1.3) * k * 2.1, y + 1.6, z + Math.cos(1.3) * k * 2.1, 0.25, 2.4, 3.6, 0x4a3a2a, 1.3, 0, 0.5); b.box(x + 2, y + 3, z + 1, 0.3, 6, 0.3, 0x5a4430, 0, 0.7, 0.3); }
  // the wreckers' red lanterns on poles along the dune tops, their shack in the back dunes
  for (let i = 0; i < 9; i++) { const x = -290 + i * 16, z = sz(x) + 22 + (i % 3) * 6, y = hf(x, z); b.box(x, y + 2.2, z, 0.14, 4.4, 0.14, 0x5a4430); b.box(x + 0.4, y + 4.3, z, 0.9, 0.1, 0.1, 0x5a4430); glow.box(x + 0.8, y + 3.9, z, 0.4, 0.5, 0.4, 0xff4020); b.box(x + 0.8, y + 4.2, z, 0.56, 0.1, 0.56, 0x241c18); b.box(x + 0.8, y + 3.6, z, 0.5, 0.1, 0.5, 0x241c18); if (i % 3 === 0) K3.skull(b, x, y + 4.6, z + 0.1, 0, 0.7); }
  // the timber pirates' camp: log piles and a skid road in the pine
  NO.logs(group, hf, r, (() => { const o = []; for (const [x0, z0] of [[140, 64], [162, 90], [128, 96]]) for (let i = 0; i < 12; i++) o.push([x0 + (i % 2) * 0.4, z0 + (i % 6) * 0.72, Math.floor(i / 6) * 0.62, Math.PI / 2]); return o; })(), null);
  for (const [x, z, a] of [[138, 84, 0.3], [158, 76, -0.5]]) K3.tent(b, hf, x, z, a, 0xb8b098);
  // the fruit warehouse's peach crates, the railroad and its trestle over the St. Joseph
  for (let i = 0; i < 16; i++) { const x = 182 + (i % 4) * 1.1, z = -10 + Math.floor(i / 4) * 1.1, y = hf(x, z); K3.crate(b, x, y + (i % 3 === 0 ? 0.82 : 0), z, 0.88, (i % 4) * 0.08, 0x9a7a50); }
  rails(b, hf, [[-334, RZ], [334, RZ]], 1.5); for (let x = -330; x < 330; x += 26) { const zz = RZ + 5, y0 = hf(x, zz); if (y0 > 1) { b.box(x, y0 + 4, zz, 0.3, 8, 0.3, 0x4a3a2c); b.box(x, y0 + 7.5, zz, 2.4, 0.2, 0.2, 0x4a3a2c); } }
  { const cx = W.LS_SJRIVER(RZ); for (let k = -6; k <= 6; k++) { const x = cx + k * 4, y = hf(x, RZ); if (y < 3) b.box(x, (y + 3.1) / 2, RZ, 0.5, 3.4 - y, 4.2, 0x4a3a2a); } b.box(cx, 3.2, RZ, 52, 0.3, 3.4, 0x5a4430); }
  K3.paint(b, hf);
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  const inst = instancer(group), sg = Sx.southGeos();
  const lp = []; for (let x = -106; x <= -14; x += 14) for (const z of [-6.5, 6.5]) lp.push([x, z]); for (let x = 164; x <= 232; x += 14) for (const z of [-46.5, -33.5]) lp.push([x, z]);
  lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.6, map)));
  // the trees: cottonwood and jack pine on the dunes, oak woods inland, pine south of the railroad, peaches in rows
  const place = placer(r, hf, map), town = (x, z) => Math.hypot(x + 60, z) < 54 || Math.hypot(x - 200, z + 40) < 46;
  const land = (x, z) => hf(x, z) > WY + 0.5 && z - sz(x) > 10 && Math.abs(x - W.LS_SJRIVER(z)) > 16 && Math.abs(z - RZ) > 6 && Math.hypot(x - W.LS_BOG[0], z - W.LS_BOG[1]) > W.LS_BOG[2] && !town(x, z) && roadD(x, z) > 4;
  const orchard = (x, z) => x > 80 && x < 160 && z > -40 && z < 40;
  // the big dunes stay bare sand: a few cottonwoods and jack pines in the hollows behind them, the pine thick south of the railroad
  const bare = (x, z) => [W.LS_SLIDE, W.LS_BALDY].some(d => Math.hypot(x - d[0], z - d[1]) < d[2] * 0.8);
  E.scatterTrees(group, hf, r, map, place(90, (x, z) => land(x, z) && !bare(x, z) && dune(x, z) > 0.3 && r() < 0.25), 'elm');
  E.scatterTrees(group, hf, r, map, place(380, (x, z) => land(x, z) && !bare(x, z) && ((dune(x, z) > 0.2 && r() < 0.2) || z > RZ) && !orchard(x, z)), 'pine');
  E.scatterTrees(group, hf, r, map, place(700, (x, z) => land(x, z) && dune(x, z) < 0.3 && z < RZ && !orchard(x, z)), 'oak', true);
  const peaches = []; for (let x = 84; x < 158; x += 6) for (let z = -36; z < 38; z += 6) if (!W.blocked(x, z, 1.5, map) && roadD(x, z) > 4 && r() < 0.9) peaches.push([x + (r() - 0.5), z + (r() - 0.5)]);
  inst(lsGeos().peach, vcol(G.windMatFor(0xffffff)), peaches, (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.9 + r() * 0.3; o.scale.set(s, s, s); o.rotation.y = r() * 6.28; c.setRGB(1, 1, 1); }, true);
  // marram grass on the dunes, cattails round the bog, grass in the woods
  inst(sg.cane, G.windMatFor(0xffffff), place(3600, (x, z) => (dune(x, z) > 0.15 || (z - sz(x) > 3 && z - sz(x) < 12)) && !town(x, z) && hf(x, z) > WY + 0.3), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.3 + r() * 0.16; o.scale.set(s * 1.6, s, s * 1.6); o.rotation.y = r() * 6.28; c.setRGB(0.62 + r() * 0.1, 0.66, 0.4); }, true);
  inst(sg.cane, G.windMatFor(0xffffff), place(400, (x, z) => { const d = Math.hypot(x - W.LS_BOG[0], z - W.LS_BOG[1]); return d > W.LS_BOG[2] - 10 && d < W.LS_BOG[2] + 4; }), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.4 + r() * 0.2; o.scale.set(s, s, s); o.rotation.y = r() * 6.28; c.setRGB(0.4, 0.5, 0.26); }, true);
  // driftwood and stones on the beach
  inst(new T.CylinderGeometry(0.14, 0.18, 2.4, 5).rotateZ(Math.PI / 2), new T.MeshLambertMaterial({ color: 0xffffff }), (() => { const o = []; for (let i = 0; i < 140; i++) { const x = -330 + r() * 660, z = sz(x) + 1 + r() * 7; if (!W.blocked(x, z, 1, map) && W.LS_PIERK(x, z) < 0.1) o.push([x, z]); } return o; })(), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) + 0.1, p[1]); o.rotation.y = r() * 6.28; const s = 0.6 + r() * 0.9; o.scale.set(s, 1, 1); c.setRGB(0.72, 0.68, 0.6); });
}

G.regionStyles.lakeshore = buildLakeshore;

// ---------------- quest pickups ----------------
const PICK = { falselantern: 1, cargocrate: 1 };
const baseModel = G.makeModel;
G.makeModel = function (info) {
  if (info.k !== 'o' || !PICK[info.ty]) return baseModel(info);
  const g = new T.Group(), L = (c, e) => new T.MeshLambertMaterial(Object.assign({ color: c }, e ? { emissive: e } : {}));
  if (info.ty === 'falselantern') { const pole = new T.Mesh(new T.BoxGeometry(0.06, 1.0, 0.06), L(0x5a4430)); pole.position.y = 0.5; g.add(pole); const lan = new T.Mesh(new T.BoxGeometry(0.24, 0.32, 0.24), L(0xb02a20, 0x801808)); lan.position.set(0, 1.1, 0); g.add(lan); g.userData.h = 1.4; }
  else { const cr = new T.Mesh(new T.BoxGeometry(0.6, 0.45, 0.45), L(0x7a6040)); cr.position.y = 0.22; cr.rotation.set(0.1, 0.5, 0.05); g.add(cr); for (const s of [-1, 1]) { const sl = new T.Mesh(new T.BoxGeometry(0.62, 0.06, 0.47), L(0x5a4430)); sl.position.set(0, 0.22 + s * 0.14, 0); sl.rotation.set(0.1, 0.5, 0.05); g.add(sl); } g.userData.h = 0.6; }
  g.userData.obj = true; g.userData.spin = 0;
  return g;
};
})();
