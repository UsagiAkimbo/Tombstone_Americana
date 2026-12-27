// TOMBSTONE: AMERICANA - 0.67: drawing Tombstone and the Toughnut Deep. Goose Flats in gold grass and creosote, Allen
// Street's false fronts and adobe, the courthouse, the O.K. Corral, Boothill's crosses and rock cairns, the headframes
// and waste dumps of the silver mines with the Toughnut's lower adit, the San Pedro in its cottonwoods with Charleston's
// stamp mill and Contention's, the Cowboys' line shack and corral in the Dragoon foothills among granite boulders, the
// Black Sink's glassy black floor with Arriaga's camp at its rim. Below: the Toughnut Deep, timbered drifts with ore cars
// on their rails, the hoist station, Vane's assay room, the flooded five-hundred-foot level and its Cornish pump, then the
// silk galleries and the herald's web. Same budget as the other zones: merged meshes, instanced plants, four lights at most.
'use strict';
(() => {
const D = WWD, W = WWW;
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.rx || !G.rx.east || !G.rx.south || !G.rx.georgia || !G.rx.drawPhoenixBuilding) return;
const T = THREE, { placer, instancer, vcol } = G.rx;
const E = G.rx.east, Sx = G.rx.south, GA = G.rx.georgia, K3 = G.rx.pulp;
const sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const TX = G.TEXSETS; if (TX) TX.tombstone = ['sand', 'redrock', 'scrub', 'road', 'ash'];
if (G.TREE_STYLE) G.TREE_STYLE.tombstone = { elm: 'cottonwood', oak: 'cottonwood', scrub: 'scruboak', desertscrub: ['pricklypear', 'cholla', 'ocotillo', 'ocotillo', 'barrel'] };
if (window.ICONS && ICONS.map && ICONS.map.d_deep != null && ICONS.map.d_toughnut == null) ICONS.map.d_toughnut = ICONS.map.d_deep;

const rockK = (x, z, h) => sat(Math.max(W.TB_DRAGOONK(x, z) * 1.3 - 0.2, W.TB_MULEK(x, z) * 1.2 - 0.25));
const wetK = (x, z) => sat((30 - W.TB_RIVERD(x, z)) / 14);
function tbCol(x, z, h, sl, c) {
  let r = 0.74, g = 0.64, b = 0.42; const n = W.noise(x / 26, z / 26) * 0.06; r += n; g += n; b += n * 0.5;
  const gr = sat(W.noise(x / 50 + 7, z / 50) * 0.8 + 0.2) * 0.4; r -= 0.05 * gr; g += 0.01 * gr; b -= 0.04 * gr;   // gold grass in drifts
  const s = sat(rockK(x, z, h) + (sl - 0.7) * 1.4); r = r * (1 - s) + 0.62 * s; g = g * (1 - s) + 0.54 * s; b = b * (1 - s) + 0.48 * s;
  const w = wetK(x, z); r = r * (1 - w) + 0.44 * w; g = g * (1 - w) + 0.46 * w; b = b * (1 - w) + 0.28 * w;
  const k = W.TB_SINKK(x, z); r = r * (1 - k) + 0.08 * k; g = g * (1 - k) + 0.06 * k; b = b * (1 - k) + 0.07 * k;
  for (const [mx, mz] of W.TB_MINES) { const d = Math.hypot(x - mx, z - mz); if (d < 16) { const t = sat((16 - d) / 8); r = r * (1 - t) + 0.56 * t; g = g * (1 - t) + 0.5 * t; b = b * (1 - t) + 0.46 * t; } }
  for (const st of G.STREETS.tombstone || []) if (x > st.x0 && x < st.x1 && z > st.z0 && z < st.z1) { r = 0.66; g = 0.56; b = 0.42; break; }
  c.setRGB(r, g, b);
}
function tbSplat(x, z, h, sl, o) {
  let road = 0; for (const st of G.STREETS.tombstone) if (x > st.x0 - 1 && x < st.x1 + 1 && z > st.z0 - 1 && z < st.z1 + 1) { road = 0.9; break; }
  const s = sat(rockK(x, z, h) + (sl - 0.7) * 1.4), k = W.TB_SINKK(x, z);
  o[0] = s * (1 - road); o[1] = (1 - s) * (1 - road) * (1 - k) * sat(0.3 + wetK(x, z) + W.noise(x / 30, z / 30) * 0.5); o[2] = road; o[3] = k;
  return 0.95 + W.noise(x / 90, z / 90) * 0.08;
}
// a headframe: two-post gallows frame with braces, a sheave wheel on top, a hoist house behind
function headframe(b, glow, hf, x, z, a) {
  const y = hf(x, z), ca = Math.cos(a), sa = Math.sin(a), P = (u, v) => [x + u * ca - v * sa, z + u * sa + v * ca];
  K3.headframe(b, glow, x, y, z, -a, { H: 11.5 });
  const [hx, hz] = P(0, -9), hy = hf(hx, hz); K3.shack(b, glow, hx, hy, hz, -a, 6, 4.2, 5, { roof: 0x7a5a50, skull: true });
  const [sx, sz] = P(3.9, -10.4); K3.stack(b, sx, hy, sz, 0.45, 9.5);
}
function buildTombstone(group, R) {
  const hf = R.height, r = D.rng(1879), map = 'tombstone', WY = W.TB_WATER;
  G.STREETS.tombstone = R.streets; G.SPLAT.tombstone = tbSplat; G.ROADS.tombstone = [];
  G.buildTerrainFor(hf, tbCol, group, R.buildings, 1e5, map);
  const b = new G.Builder(), glow = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) G.rx.drawPhoenixBuilding(B, b, glow, hf, r, lights, group);
  // boardwalks and awnings along Allen Street
  for (const s of [-1, 1]) { const z = s * 6.6, y = hf(0, z); b.box(-2, y + 0.18, z, 140, 0.25, 3, 0x6a5038); for (let x = -70; x <= 68; x += 6) { b.box(x, y + 1.6, z + s * 1.3, 0.2, 3.0, 0.2, 0x4a3828); for (const u of [-1, 1]) K3.beam(b, x, y + 2.45, z + s * 1.3, x + u * 0.65, y + 3.05, z + s * 1.3, 0.11, 0x6a4a30); } b.box(-2, y + 3.1, z, 140, 0.18, 3.2, 0x5a4430); }
  // the San Pedro: shallow brown water down its bed
  { const pos = [], idx = []; let k = 0;
    for (let z = -340; z <= 340; z += 8) { const x = W.TB_RIVER(z); pos.push(x - 7, WY, z, x + 7, WY, z); if (k) idx.push(k * 2 - 2, k * 2 - 1, k * 2, k * 2 - 1, k * 2 + 1, k * 2); k++; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshPhongMaterial({ color: 0x6a6448, specular: 0x9a9a80, shininess: 50, emissive: 0x0a0a06, transparent: true, opacity: 0.88 })); m.receiveShadow = true; group.add(m); }
  // the spur line west out of the depot, toward Benson
  E.rails(b, hf, [[-90, -32], [-160, -40], [-230, -46], [-340, -50]], 1.6);
  { const x = -96, z = -52, y = hf(x, z); K3.tank(b, x, y, z, 2.6, 6, {}); }
  for (let x = -330; x < 80; x += 26) { const z = -60, y0 = hf(x, z); b.box(x, y0 + 4, z, 0.3, 8, 0.3, 0x4a3a2c); b.box(x, y0 + 7.5, z, 2.4, 0.2, 0.2, 0x4a3a2c); }
  // the mines: headframes, hoist houses, grey waste dumps, ore cars on a trestle
  W.TB_MINES.forEach(([mx, mz], i) => headframe(b, glow, hf, mx, mz, i * 0.6 - 0.3));
  for (const [mx, mz] of W.TB_MINES) for (let k = 0; k < 3; k++) { const x = mx + 8 + k * 5, z = mz + 10 + k * 3, y = hf(x, z); b.geo(E.CONE8, x, y + 1.4, z, 4 + k, 2.8 + k * 0.5, 4 + k, 0x8a8278, k); for (let i = 0; i < 6; i++) { const t = i * 1.05 + k, d = (4 + k) * (0.45 + (i % 3) * 0.28); K3.rock(b, x + Math.cos(t) * d, y + 0.35 + (i % 3 === 0 ? 1.1 : 0), z + Math.sin(t) * d, 0.7, 0.55, 0.7, i % 3 ? 0x8a8278 : 0xa89880, t); } }
  // the Toughnut's lower adit: a timbered portal in the bench, rails running out of it
  { const D0 = W.TB_DOOR, y = hf(D0.x, D0.z);
    b.box(D0.x, y + 4, D0.z + 3, 10, 8, 4, 0x8a7e6a); b.box(D0.x, y + 1.6, D0.z + 1.1, 3.6, 3.2, 0.2, 0x0a0806);
    for (const s of [-1, 1]) b.box(D0.x + s * 2.0, y + 1.8, D0.z + 0.9, 0.45, 3.6, 0.45, 0x5a4430); b.box(D0.x, y + 3.7, D0.z + 0.9, 4.6, 0.5, 0.5, 0x5a4430);
    for (let k = 0; k < 6; k++) { b.box(D0.x - 0.6, y + 0.1, D0.z - k * 1.8, 0.12, 0.12, 1.8, 0x3a3a3e); b.box(D0.x + 0.6, y + 0.1, D0.z - k * 1.8, 0.12, 0.12, 1.8, 0x3a3a3e); }
    K3.orecar(b, D0.x, y + 0.1, D0.z - 6, 0, 0x8a8a9a); K3.skull(b, D0.x, y + 4.35, D0.z + 0.6, Math.PI, 1.4);
    for (const s of [-1, 1]) for (let k = 0; k < 5; k++) K3.rock(b, D0.x + s * (2.9 + (k % 2) * 1.1), y + 0.6 + k * 1.5, D0.z + 1.4, 1.3, 1.1, 1.0, 0x9a8a70, k * 2 + s);
    for (let k = -2; k <= 2; k++) K3.rock(b, D0.x + k * 2.1, y + 7.9 + (k & 1) * 0.3, D0.z + 2, 1.6, 1.0, 1.6, 0x8a7a64, k); glow.box(D0.x - 2.6, y + 2.8, D0.z + 0.6, 0.35, 0.45, 0.35, 0xffc070); }
  // Boothill: wooden crosses and rock cairns inside a rail fence
  { const [bx, bz] = W.TB_BOOT;
    for (let i = 0; i < 44; i++) { const x = bx - 12 + (i % 11) * 2.3 + (r() - 0.5) * 0.5, z = bz - 8 + Math.floor(i / 11) * 4, y = hf(x, z); const a = r(); for (let k = 0; k < 3; k++) K3.rock(b, x + (k - 1) * 0.08, y + 0.14, z + 0.45 + k * 0.52, 0.5 - k * 0.04, 0.3, 0.36, k % 2 ? 0xa89478 : 0x8a7860, a * 6 + k); if (r() < 0.75) K3.grave(b, x, y, z, i); }
    for (const [x0, z0, x1, z1] of [[-15, -11, 15, -11], [15, 9, -15, 9], [-15, 9, -15, -11], [15, -11, 15, 9]]) K3.fence(b, hf, bx + x0, bz + z0, bx + x1, bz + z1, null, { skull: true, bay: 2.6 });
    for (const s of [-1, 1]) b.box(bx + s * 2.4, hf(bx, bz + 11) + 1.8, bz + 11, 0.3, 3.6, 0.3, 0x5a4430); { const y = hf(bx, bz + 11); b.box(bx, y + 3.7, bz + 11, 5.6, 0.3, 0.3, 0x5a4430); b.box(bx, y + 3.15, bz + 11, 3.2, 0.7, 0.1, 0x8a6a48); K3.skull(b, bx, y + 4.15, bz + 11.1, 0, 1.2); } }
  // Charleston's and Contention's mills: tall stacks and ore bins
  for (const [cx, cz] of [W.TB_CHARLESTON, W.TB_CONTENTION]) { const x = cx - 22, z = cz - 18, y = hf(x, z); K3.stack(b, x, y, z, 0.8, 14, 0x7a4a36); K3.shack(b, glow, cx - 4, hf(cx - 4, cz - 22), cz - 22, 0, 6, 3.2, 4, { roof: 0x6a4a40 }); }
  // the line shack: corral rails, whiskey barrels, the Cowboys' fire
  { const [hx, hz] = W.TB_HIDEOUT;
    for (let k = 0; k < 18; k++) { const a = k / 18 * 6.28, x = hx + 10 + Math.cos(a) * 9, z = hz + 8 + Math.sin(a) * 7; b.box(x, hf(x, z) + 0.7, z, 0.18, 1.4, 0.18, 0x5a4430); const a1 = (k + 1) / 18 * 6.28, x1 = hx + 10 + Math.cos(a1) * 9, z1 = hz + 8 + Math.sin(a1) * 7; if (k !== 9) K3.beam(b, x, hf(x, z) + 1.15, z, x1, hf(x1, z1) + 1.15 - (k % 3) * 0.14, z1, 0.14, 0x7a5a3a); }
    for (let k = 0; k < 10; k++) { const x = hx - 14 + (k % 5) * 1.2, z = hz + 8 + Math.floor(k / 5) * 1.2; K3.barrel(b, x, hf(x, z), z, 0.45, 1.1); }
    glow.cyl(hx - 4, hf(hx - 4, hz + 12) + 0.25, hz + 12, 0.8, 0.4, 0xff7020, 8);
    if (lights.n < 4) { const l = new T.PointLight(0xff8030, 22, 20, 2); l.position.set(hx - 4, hf(hx - 4, hz + 12) + 2, hz + 12); group.add(l); G.townLights.push(l); lights.n++; } }
  // the Dragoons' granite: rounded boulder stacks
  for (const k of W.TB_ROCKS) { const y = hf(k[0], k[1]) - 0.6; K3.rock(b, k[0], y + k[4] * 0.42, k[1], k[2] * 0.6, k[4] * 0.5, k[3] * 0.6, 0xb09880, r() * 6); K3.rock(b, k[0] + 1, y + k[4] * 0.95, k[1] - 0.5, k[2] * 0.35, k[4] * 0.3, k[3] * 0.35, 0xc0a488, r() * 6); K3.rock(b, k[0] - k[2] * 0.45, y + k[4] * 0.15, k[1] + k[3] * 0.3, k[2] * 0.25, k[4] * 0.2, k[3] * 0.25, 0x9a8470, k[0]); }
  // the Black Sink: Arriaga's camp at the rim, tents and a fire
  { const [cx, cz] = W.TB_CAMP; for (const [dx, dz, a] of [[-4, -3, 0.2], [5, -4, -0.5], [-2, 5, 1.3]]) K3.tent(b, hf, cx + dx, cz + dz, a, 0xd8d0b8);
    glow.cyl(cx + 1, hf(cx + 1, cz) + 0.25, cz, 0.7, 0.4, 0xff8030, 8); K3.crate(b, cx + 6, hf(cx + 6, cz + 4), cz + 4, 1.2, 0.4);
    if (lights.n < 4) { const l = new T.PointLight(0xffa050, 20, 18, 2); l.position.set(cx + 1, hf(cx + 1, cz) + 2, cz); group.add(l); G.townLights.push(l); lights.n++; } }
  K3.paint(b, hf);
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  const inst = instancer(group), place = placer(r, hf, map);
  // street lamps on Allen Street and Fremont
  { const lp = []; for (let x = -76; x <= 70; x += 13) for (const z of [-8.6, 8.6]) lp.push([x, z]); E.lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.8, map) && !W.NPCS.some(n => n.map === map && Math.hypot(n.x - p[0], n.z - p[1]) < 2.5))); }
  const town = (x, z) => (x > W.TB_TOWN.x0 - 10 && x < W.TB_TOWN.x1 + 10 && z > W.TB_TOWN.z0 - 10 && z < W.TB_TOWN.z1 + 10) || Math.hypot(x - W.TB_CHARLESTON[0], z - W.TB_CHARLESTON[1]) < 30 || Math.hypot(x - W.TB_HIDEOUT[0], z - W.TB_HIDEOUT[1]) < 22 ||
    Math.hypot(x - W.TB_CAMP[0], z - W.TB_CAMP[1]) < 12 || Math.hypot(x - W.TB_BOOT[0], z - W.TB_BOOT[1]) < 18 || W.TB_MINES.some(([mx, mz]) => Math.hypot(x - mx, z - mz) < 16) || Math.abs(z + 46) < 4 && x < -80;
  const open = (x, z) => !town(x, z) && !W.blocked(x, z, 1.5, map) && !W.contestedAt(map, x, z) && W.TB_SINKK(x, z) < 0.3;
  const riv = (x, z) => W.TB_RIVERD(x, z);
  // cottonwoods along the San Pedro, mesquite on the flats, desert plants
  E.scatterTrees(group, hf, r, map, place(360, (x, z) => open(x, z) && riv(x, z) > 9 && riv(x, z) < 30), 'elm', false);
  const scrubTree = new T.BufferGeometry(); scrubTree.userData.tree = 'scrub';
  inst(scrubTree, new T.MeshLambertMaterial({ color: 0xffffff }), place(260, (x, z) => open(x, z) && riv(x, z) > 30 && rockK(x, z) < 0.3 && r() < 0.5), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.55 + r() * 0.4; o.scale.set(s, s * 0.8, s); o.rotation.y = r() * 6.28; c.setRGB(0.5, 0.55, 0.32); });
  const scrubGeo = new T.BufferGeometry(); scrubGeo.userData.tree = 'desertscrub';
  inst(scrubGeo, new T.MeshLambertMaterial({ color: 0xffffff }), place(520, (x, z) => open(x, z) && riv(x, z) > 24), (o, p) => { o.position.set(p[0], hf(p[0], p[1]) - 0.05, p[1]); const s = 0.9 + r() * 0.6; o.scale.set(s, s, s); o.rotation.y = r() * 6.28; });
  // creosote and bunch grass
  inst(K3.bushGeo(), G.rx.vcol(G.windMatFor(0xffffff)), place(2400, (x, z) => open(x, z) && riv(x, z) > 12), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.2, p[1]); const s = 0.35 + r() * 0.7; o.scale.set(s, s * 0.7, s); o.rotation.y = r() * 6.28; const g = r() < 0.5; c.setRGB(g ? 0.62 : 0.42, g ? 0.56 : 0.46, g ? 0.3 : 0.24); });
  // bunch grass, gold on the flats: open five-sided tufts, cheap enough to scatter thick
  inst(K3.tuftGeo(0.38, 0.78, 5), G.rx.vcol(G.windMatFor(0xffffff)), place(3200, (x, z) => open(x, z) && riv(x, z) > 9 && rockK(x, z) < 0.5), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.05, p[1]); const s = 0.6 + r() * 0.8; o.scale.set(s, s * (0.8 + r() * 0.6), s); o.rotation.y = r() * 6.28; const v = 0.85 + r() * 0.3; c.setRGB(0.74 * v, 0.62 * v, 0.34 * v); });
  // granite and caliche rocks; black glass in the Sink, faintly red where the light catches it
  inst(K3.rockGeo(3), G.rx.vcol(new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true })), place(700, (x, z) => !town(x, z) && !W.blocked(x, z, 1, map) && (rockK(x, z) > 0.25 || r() < 0.08)), (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) - 0.3, p[1]); const s = 0.6 + r() * r() * 3.2; o.scale.set(s * (0.8 + r() * 0.6), s * 0.65, s); o.rotation.set(r(), r() * 6.28, r() * 0.4); const v = 0.8 + r() * 0.3; c.setRGB(0.66 * v, 0.6 * v, 0.54 * v); });
  inst(new T.OctahedronGeometry(1, 0), new T.MeshPhongMaterial({ color: 0x0a0808, specular: 0x8a6a6a, shininess: 90, emissive: 0x200404, flatShading: true }), place(260, (x, z) => W.TB_SINKK(x, z) > 0.4 && !W.blocked(x, z, 1, map)), (o, p) => {
    o.position.set(p[0], hf(p[0], p[1]) + 0.1, p[1]); const s = 0.3 + r() * 1.1; o.scale.set(s * 0.5, s * (1 + r()), s * 0.4); o.rotation.set((r() - 0.5) * 0.8, r() * 6.28, (r() - 0.5) * 0.8); });
}
G.regionStyles.tombstone = buildTombstone;

// ================= the Toughnut Deep =================
const CEIL = 7.5;
let tnBuilt = false;
function buildToughnut() {
  tnBuilt = true;
  const map = 'toughnut', grp = G.mapGroup(map), rooms = W.TOUGHNUT, r = D.rng(1881);
  const sb = new G.Builder(), b = new G.Builder(), cb = new G.Builder(), glow = new G.Builder(), web = new G.Builder(), red = new G.Builder();
  const C3 = (rr, g, bb) => new T.Color(rr, g, bb);
  const deep = (qi) => qi >= 8;   // the silk galleries and below
  rooms.forEach((q, qi) => {
    const tone = deep(qi) ? [0.24, 0.17, 0.16] : qi === 6 ? [0.22, 0.24, 0.24] : [0.4, 0.34, 0.27];
    for (let x = q[0]; x < q[2]; x += 4) for (let z = q[1]; z < q[3]; z += 4) {
      const cx = Math.min(x + 2, q[2] - 0.01), cz = Math.min(z + 2, q[3] - 0.01);
      if (rooms.slice(0, qi).some(p => cx > p[0] && cx < p[2] && cz > p[1] && cz < p[3])) continue;
      const v = 0.8 + r() * 0.28; sb.box(cx, -0.25 + r() * 0.06, cz, Math.min(4, q[2] - x), 0.5, Math.min(4, q[3] - z), C3(tone[0] * v, tone[1] * v, tone[2] * v));
    }
    const edge = (x0, z0, x1, z1, nx, nz) => {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 2.2);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
        if (W.inRooms(map, x + nx * 1.4, z + nz * 1.4)) continue;
        const h = CEIL + 1, v = 0.78 + r() * 0.3, push = 1.0 + r() * 0.8;
        sb.box(x + nx * push, h / 2 - 0.5, z + nz * push, nx ? 2.2 + r() : len / n + 0.4, h, nz ? 2.2 + r() : len / n + 0.4, deep(qi) ? C3(0.3 * v, 0.2 * v, 0.19 * v) : C3(0.5 * v, 0.42 * v, 0.34 * v), (r() - 0.5) * 0.2);
        if (deep(qi) && r() < 0.5) web.box(x + nx * 0.4, 1 + r() * 5, z + nz * 0.4, nx ? 0.05 : 2 + r() * 2, 1.5 + r() * 2, nz ? 0.05 : 2 + r() * 2, 0xffffff, 0, (r() - 0.5) * 0.4);
      }
    };
    edge(q[0], q[1], q[2], q[1], 0, -1); edge(q[0], q[3], q[2], q[3], 0, 1); edge(q[0], q[1], q[0], q[3], -1, 0); edge(q[2], q[1], q[2], q[3], 1, 0);
    cb.box((q[0] + q[2]) / 2, CEIL, (q[1] + q[3]) / 2, q[2] - q[0] + 5, 1.0, q[3] - q[1] + 5, C3(0.16, 0.13, 0.11));
    // timber sets: posts and caps every few feet along the drifts, and through the stations
    const along = (q[2] - q[0]) < 16 ? 'z' : (q[3] - q[1]) < 16 ? 'x' : null;
    if (along && !deep(qi)) {
      const L = along === 'z' ? q[3] - q[1] : q[2] - q[0];
      for (let s = 2; s < L; s += 4) {
        if (along === 'z') { const z = q[1] + s, xm = (q[0] + q[2]) / 2, hw = (q[2] - q[0]) / 2 + 0.3; for (const k of [-1, 1]) b.box(xm + k * hw, CEIL / 2 - 0.3, z, 0.4, CEIL - 0.6, 0.4, 0x5a4430); b.box(xm, CEIL - 0.7, z, hw * 2 + 0.4, 0.45, 0.45, 0x4a3828); }
        else { const x = q[0] + s, zm = (q[1] + q[3]) / 2, hw = (q[3] - q[1]) / 2 + 0.3; for (const k of [-1, 1]) b.box(x, CEIL / 2 - 0.3, zm + k * hw, 0.4, CEIL - 0.6, 0.4, 0x5a4430); b.box(x, CEIL - 0.7, zm, 0.45, 0.45, hw * 2 + 0.4, 0x4a3828); }
      }
    }
  });
  // the big rooms: timber posts and braces along the walls, muck piles in the corners; below the five hundred the timbers
  // are black with age and the spiders have sheeted the gaps between them
  for (const qi of [2, 4, 6, 8, 10]) {
    const q = rooms[qi], dk = deep(qi), postC = dk ? 0x2a2018 : 0x5a4430, capC = dk ? 0x22180f : 0x4a3828, ins = 2.2;
    const ring = [];
    for (let x = q[0] + 6; x < q[2] - 4; x += 9) ring.push([x, q[1] + ins, 0, 1], [x, q[3] - ins, 0, -1]);
    for (let z = q[1] + 6; z < q[3] - 4; z += 9) ring.push([q[0] + ins, z, 1, 0], [q[2] - ins, z, -1, 0]);
    let prev = null;
    for (const [x, z, nx, nz] of ring) {
      if (!W.inRooms(map, x - nx * 1.5, z - nz * 1.5, 0.3) && !W.inRooms(map, x, z, 0.5)) continue;
      b.box(x, CEIL / 2 - 0.3, z, 0.5, CEIL - 0.6, 0.5, postC);
      b.box(x - nx * 1.1, CEIL - 0.9, z - nz * 1.1, nx ? 2.6 : 0.45, 0.45, nz ? 2.6 : 0.45, capC);
      b.box(x - nx * 0.6, CEIL - 2.2, z - nz * 0.6, nz ? 0.25 : 1.6, 0.25, nx ? 0.25 : 1.6, capC, 0, nx ? 0.7 * nx : 0, nz ? -0.7 * nz : 0);
      if (dk && r() < 0.55) web.box(x + nz * 4.5, 4.2 + r() * 1.2, z + nx * 4.5, nx ? 0.04 : 7 + r() * 1.6, 2.4 + r() * 2, nz ? 0.04 : 7 + r() * 1.6, 0xffffff, 0, nx ? 0 : (r() - 0.5) * 0.7, nz ? 0 : (r() - 0.5) * 0.7);
    }
    for (const [cx, cz] of [[q[0] + 4, q[1] + 4], [q[2] - 4, q[3] - 4], [q[0] + 4, q[3] - 4]]) if (W.inRooms(map, cx, cz, 1)) b.geo(E.CONE8, cx, 0.9, cz, 3 + r() * 1.5, 1.8 + r(), 3 + r() * 1.5, dk ? 0x3a2a26 : 0x6a5a48, r());
  }
  // the station's stores: powder boxes, kegs and a stack of drill steel
  for (let k = 0; k < 7; k++) { const x = -34 + (k % 4) * 1.4, z = -56 - Math.floor(k / 4) * 1.4; K3.crate(b, x, k > 4 ? 0.9 : 0, z, 1.0, (k % 3) * 0.12); }
  for (let k = 0; k < 4; k++) K3.barrel(b, -24 + k * 1.1, 0, -50.5, 0.45, 1.1, 0x5a3a22);
  for (let k = 0; k < 6; k++) b.box(-36, 0.2 + k * 0.12, -70 + k * 0.1, 0.08, 0.08, 2.6, 0x3a3a3e);
  // rails down the main drift and across the station, with ore cars
  for (let z = 10; z > -96; z -= 2) { b.box(-0.6, 0.06, z, 0.1, 0.12, 2, 0x3a3a3e); b.box(0.6, 0.06, z, 0.1, 0.12, 2, 0x3a3a3e); b.box(0, 0.02, z, 1.8, 0.05, 0.3, 0x4a3828); }
  for (const [x, z] of [[0, -30], [-18, -58], [18, -58], [-28, -88], [28, -88]]) K3.orecar(b, x, 0.1, z, 0, 0xa89868);
  // the two-hundred-foot station: the cage in its shaft, a bell, the shift boss's shack
  b.box(0, CEIL / 2, -95, 4, CEIL, 0.4, 0x2a2420); b.box(0, 1.6, -93.6, 3, 3, 3, 0x3a3a3a); glow.box(-2.4, 3.2, -92, 0.3, 0.3, 0.3, 0xffc070); b.box(26, 1.8, -54, 8, 3.6, 5, 0x5a4a38);
  // the assay rooms: benches, crucible furnace glowing red, shelves of venom vials
  for (const [x, z] of [[96, -100], [138, -100]]) { b.box(x, 0.9, z, 8, 0.2, 2.4, 0x5a4430); b.box(x, 0.45, z, 7.6, 0.9, 2.0, 0x3a2e22); for (let k = 0; k < 6; k++) red.box(x - 3 + k * 1.2, 1.2, z, 0.25, 0.4, 0.25, 0xff2020); }
  b.box(117, 1.4, -122, 4, 2.8, 3, 0x6a5a4a); glow.box(117, 1.0, -120.4, 1.6, 0.9, 0.1, 0xff5020);
  // the five hundred: black water at the flooded end, the Cornish pump's great beam and rod
  { const Wt = W.TN_WATER, g = new T.PlaneGeometry(Wt.x1 - Wt.x0 + 4, Wt.z1 - Wt.z0 + 4).rotateX(-Math.PI / 2);
    const wm = new T.Mesh(g, new T.MeshPhongMaterial({ color: 0x0c1418, specular: 0x5a7880, shininess: 80, emissive: 0x020608, transparent: true, opacity: 0.92 })); wm.position.set((Wt.x0 + Wt.x1) / 2, Wt.y, (Wt.z0 + Wt.z1) / 2); grp.add(wm);
    b.box(117, CEIL - 1.2, -214, 18, 0.9, 1.2, 0x4a3828); b.box(108, CEIL / 2, -214, 1.2, CEIL - 1, 1.2, 0x4a3828); b.box(126, 3, -214, 0.5, 6, 0.5, 0x3a3a3a); b.box(117, 2, -240, 10, 4, 6, 0x5a5048); }
  // the silk galleries: egg sacs heaped in the corners
  const sac = (x, z, s) => web.geo(new T.SphereGeometry(1, 8, 6), x, 0.6 * s, z, s * 0.9, s * 0.75, s * 0.9, 0xf0ece4);
  for (let k = 0; k < 26; k++) { const q = rooms[8 + (k % 3)], x = q[0] + 3 + r() * (q[2] - q[0] - 6), z = q[1] + 3 + r() * (q[3] - q[1] - 6); if (!W.inRooms(map, x, z, 3)) sac(x, z, 0.6 + r() * 0.7); }
  // the nursery: the herald's web, strands radiating from where she waits, and the red glow of her brood
  { const cx = 118, cz = -458, y = 4;
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, L = 30; web.box(cx + Math.cos(a) * L / 2, y, cz + Math.sin(a) * L / 2, L, 0.08, 0.08, 0xffffff, -a); }
    for (const rr of [5, 10, 15, 20, 25]) for (let k = 0; k < 16; k++) { const a0 = k / 16 * 6.283, a1 = (k + 1) / 16 * 6.283, x0 = cx + Math.cos(a0) * rr, z0 = cz + Math.sin(a0) * rr, x1 = cx + Math.cos(a1) * rr, z1 = cz + Math.sin(a1) * rr; web.box((x0 + x1) / 2, y + 0.02, (z0 + z1) / 2, Math.hypot(x1 - x0, z1 - z0), 0.06, 0.06, 0xffffff, -Math.atan2(z1 - z0, x1 - x0)); }
    for (let k = 0; k < 18; k++) { const a = r() * 6.28, d = 14 + r() * 26, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d * 0.7; if (W.inRooms(map, x, z, 1)) { sac(x, z, 0.5 + r() * 0.6); red.box(x, 0.2, z, 0.3, 0.1, 0.3, 0xff2020); } } }
  // lamps: the station, the assay room, the pump, the nursery
  for (const [x, y, z, col, i, d] of [[0, 5, -72, 0xffb060, 26, 34], [117, 5, -100, 0xff8050, 24, 32], [117, 5, -208, 0x80b0c0, 24, 40], [118, 5, -450, 0xff3020, 30, 50]]) { const l = new T.PointLight(col, i, d, 2); l.position.set(x, y, z); grp.add(l); (G.townLights = G.townLights || []).push(l); }
  K3.paint(sb, 0, { dust: false }); K3.paint(b, 0, { dust: false });
  const sm = sb.mesh(); sm.receiveShadow = true; sm.castShadow = true; grp.add(sm);
  const bm = b.mesh(); bm.receiveShadow = true; bm.castShadow = true; grp.add(bm);
  const cm = cb.mesh(); cm.userData.roof = true; grp.add(cm);
  grp.add(glow.mesh(G.glowMat));
  grp.add(web.mesh(new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.55, emissive: 0x303030, side: T.DoubleSide, depthWrite: false })));
  grp.add(red.mesh(new T.MeshLambertMaterial({ vertexColors: true, emissive: 0xff1010, emissiveIntensity: 0.9 })));
  // rubble on the floors
  const inst = instancer(grp);
  const scatter = (n, test) => { const out = []; let k = 0; while (out.length < n && k++ < n * 40) { const q = rooms[Math.floor(r() * rooms.length)], x = q[0] + r() * (q[2] - q[0]), z = q[1] + r() * (q[3] - q[1]); if (test(x, z)) out.push([x, z]); } return out; };
  inst(K3.rockGeo(2).clone().scale(0.5, 0.5, 0.5), G.rx.vcol(new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true })), scatter(500, (x, z) => !W.inRooms(map, x, z, 2.5) || r() < 0.1), (o, p, c) => { o.position.set(p[0], 0.05, p[1]); const s = 0.4 + r() * 1.2; o.scale.set(s, s * 0.6, s); o.rotation.set(r(), r() * 6.28, r()); const v = 0.7 + r() * 0.3; c.setRGB(0.5 * v, 0.44 * v, 0.36 * v); });
  grp.visible = G.map === map;
  const p = G.preset; if (p) { for (const l of G.townLights || []) l.visible = p.lights; }
}
G.buildToughnut = buildToughnut;
const baseEnsure = G.ensureRegion;
G.ensureRegion = function (map) { if (map === 'toughnut' && !tnBuilt) { try { buildToughnut(); } catch (e) { console.error('toughnut', e); } } return baseEnsure ? baseEnsure(map) : undefined; };

// ================= quest pickups =================
const PICK = { tb_runningiron: 1, tb_flask: 1, tb_glass: 1 };
const baseModel = G.makeModel;
G.makeModel = function (info) {
  if (info.k !== 'o' || !PICK[info.ty]) return baseModel(info);
  const g = new T.Group(), L = (c, e) => new T.MeshLambertMaterial(Object.assign({ color: c }, e ? { emissive: e } : {}));
  if (info.ty === 'tb_runningiron') {
    const rod = new T.Mesh(new T.BoxGeometry(0.06, 0.06, 1.1), L(0x3a3a3e)); rod.position.set(0, 0.06, 0); g.add(rod);
    const hook = new T.Mesh(new T.TorusGeometry(0.12, 0.03, 4, 8, Math.PI), L(0x8a3020, 0x401008)); hook.position.set(0, 0.06, 0.58); hook.rotation.x = Math.PI / 2; g.add(hook); g.userData.h = 0.3;
  } else if (info.ty === 'tb_flask') {
    const f = new T.Mesh(new T.CylinderGeometry(0.16, 0.18, 0.4, 8), L(0x8a8a90)); f.position.y = 0.2; g.add(f);
    const n = new T.Mesh(new T.CylinderGeometry(0.05, 0.06, 0.12, 6), L(0x5a4a38)); n.position.y = 0.46; g.add(n); g.userData.h = 0.6;
  } else {
    const s = new T.Mesh(new T.OctahedronGeometry(0.32, 0), new T.MeshPhongMaterial({ color: 0x0a0808, specular: 0xaa8080, shininess: 90, emissive: 0x300606, flatShading: true })); s.position.y = 0.35; s.scale.set(0.6, 1.2, 0.5); g.add(s); g.userData.h = 0.7;
  }
  g.userData.obj = true; g.userData.spin = 0;
  return g;
};
})();
