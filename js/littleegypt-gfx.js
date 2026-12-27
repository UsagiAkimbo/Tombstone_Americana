// SUNDOWN REACH - 0.47: drawing Little Egypt. The Shawnee Hills in oak and hickory with red cedar on the sandstone, the
// Illinois Central through Makanda's peach orchards, the stone streets of Giant City and the hoodoo pillars of the Garden
// of the Gods, the old Illinois Iron Furnace with its charcoal ricks, the muddy Ohio and the brown Mississippi with
// canebrakes on their banks, the bluff and the black mouth of Cave-in-Rock with the ferry below it, the broken palisade
// of Fort Massac, the cypress of the Cache River swamp, Plug's Bar with a sunken flatboat, Cairo on its levee with
// steamboats tied up below, and the cracked, drowned ground of the Sunk Lands. Same budget as the other zones: one merged
// mesh for the buildings, one for the glowing windows, instanced plants, at most four lights.
'use strict';
(() => {
const D = WWD, W = WWW;
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.rx || !G.rx.east || !G.rx.south || !G.rx.georgia) return;
const T = THREE, { placer, instancer, vcol } = G.rx;
const E = G.rx.east, Sx = G.rx.south, GA = G.rx.georgia, { lamps, ship, rails } = E;
const sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const TX = G.TEXSETS; if (TX) TX.littleegypt = ['grass', 'redrock', 'leaf', 'road', 'mud'];
const K3 = G.rx.pulp;
const SAND = [0xb88a58, 0xa87a4a, 0xc49a68, 0x9a6e44];

const stoneK = (x, z, h) => sat(Math.max(W.LE_BLUFF(x, z) * 1.4, W.LE_GARDENK(x, z) * 1.2, Math.hypot(x - W.LE_GIANT[0], z - W.LE_GIANT[1]) < 20 ? 0.7 : 0));
const bankK = (x, z) => sat((34 - W.LE_RIVERD(x, z)) / 10);
const woodsK = (x, z) => sat(0.25 + W.noise(x / 60 + 3, z / 60) * 0.5 + (z < 0 ? 0.35 : 0));
function leCol(x, z, h, sl, c) {
  let r = 0.34, g = 0.42, b = 0.2; const n = W.noise(x / 22, z / 22) * 0.05; r += n; g += n; b += n * 0.5;
  const w = woodsK(x, z) * 0.5; r -= 0.06 * w; g -= 0.04 * w; b -= 0.02 * w;
  const s = stoneK(x, z, h); r = r * (1 - s) + 0.68 * s; g = g * (1 - s) + 0.52 * s; b = b * (1 - s) + 0.34 * s;
  const m = sat(bankK(x, z) + W.LE_SWAMPK(x, z) + W.LE_SUNKK(x, z) * 0.8); r = r * (1 - m) + 0.4 * m; g = g * (1 - m) + 0.36 * m; b = b * (1 - m) + 0.26 * m;
  for (const st of G.STREETS.littleegypt || []) if (x > st.x0 && x < st.x1 && z > st.z0 && z < st.z1) { r = 0.56; g = 0.48; b = 0.36; break; }
  c.setRGB(r, g, b);
}
function leSplat(x, z, h, sl, o) {
  let road = 0; for (const st of G.STREETS.littleegypt) if (x > st.x0 - 1 && x < st.x1 + 1 && z > st.z0 - 1 && z < st.z1 + 1) { road = 0.9; break; }
  const s = stoneK(x, z, h), m = sat(bankK(x, z) + W.LE_SWAMPK(x, z) + W.LE_SUNKK(x, z));
  o[0] = s * (1 - road); o[1] = (1 - s) * (1 - m) * woodsK(x, z) * (1 - road); o[2] = road; o[3] = m * (1 - s) * (1 - road);
  return 0.95 + W.noise(x / 90, z / 90) * 0.08;
}
// a sandstone pillar: stacked, banded, wider at the cap like the Garden's hoodoos
function pillar(b, hf, x, z, w, d, hh, r) {
  const y = hf(x, z) - 0.5, n = 4 + Math.floor(r() * 3);
  for (let k = 0; k < n; k++) { const t = k / n, s = 0.78 + 0.22 * Math.sin(t * 3.1 + r()) + (k === n - 1 ? 0.25 : 0); const px = x + (r() - 0.5) * 0.6, pz = z + (r() - 0.5) * 0.6, a = r() * 0.3; b.box(px, y + hh * (k + 0.5) / n, pz, w * s * 0.82, hh / n + 0.05, d * s * 0.82, SAND[(k + 1) % SAND.length], a); K3.rock(b, px, y + hh * (k + 0.55) / n, pz, w * s * 0.64, hh / n * 0.55, d * s * 0.64, SAND[k % SAND.length], a * 9 + k, 1 + k % 4); }
}
function buildLittleEgypt(group, R) {
  const hf = R.height, r = D.rng(1871), map = 'littleegypt', WY = W.LE_WATER, oz = W.LE_OHIO, mx = W.LE_MISS;
  G.STREETS.littleegypt = R.streets; G.SPLAT.littleegypt = leSplat; G.ROADS.littleegypt = [];
  G.buildTerrainFor(hf, leCol, group, R.buildings, 1e5, map);
  const b = new G.Builder(), glow = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) E.drawEast(B, b, glow, hf, r, lights, group);
  // the rivers: the green Ohio and the brown Mississippi share one sheet of muddy water
  Sx.sheet(group, new T.MeshPhongMaterial({ color: 0x5a5a3c, specular: 0x8a8a70, shininess: 60, emissive: 0x0a0a06, transparent: true, opacity: 0.94 }), WY).scale.set(2, 1, 2);
  // the Illinois Central: down from Chicago through Makanda, south along the bottoms to Cairo
  rails(b, hf, [[-176, -340], [-176, -150], [-168, -60], [-150, 30], [-128, 100], [-126, 128]], 1.6);
  // the stone streets of Giant City and the pillars of the Garden of the Gods
  for (const k of W.LE_ROCKS) { if (k[0] < 0) { const y = hf(k[0], k[1]) - 0.5; b.box(k[0], y + k[4] / 2, k[1], k[2], k[4], k[3], SAND[Math.floor(r() * 4)], r() * 0.08); b.box(k[0], y + k[4] + 0.3, k[1], k[2] + 0.6, 0.6, k[3] + 0.6, 0x5a6a3a); }
    else pillar(b, hf, k[0], k[1], k[2], k[3], k[4], r); }
  for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = 22 + r() * 30, x = W.LE_GARDEN[0] + Math.cos(a) * d, z = W.LE_GARDEN[1] + Math.sin(a) * d; if (!W.blocked(x, z, 3, map)) pillar(b, hf, x, z, 2 + r() * 2, 2 + r() * 2, 3 + r() * 5, r); }
  // Cave-in-Rock: the roof of the cave over its floor, the back wall in shadow, the counterfeiters' lantern and the old sign
  { const [cx, cz] = W.LE_CAVE, top = hf(cx - 20, cz - 8), dz0 = oz(cx) - 48, dz1 = oz(cx) - 30;
    // the roof: layered limestone, stepped down toward the middle of the mouth so it reads as an arch, not a slab
    const RK = [0xa69a7a, 0x968a6c, 0xb4a888, 0x8a7e62];
    b.box(cx, top - 0.6, (dz0 + dz1) / 2 - 2, 30, 1.6, dz1 - dz0 + 4, RK[0]); b.box(cx, top - 1.9, (dz0 + dz1) / 2 - 1, 28, 1.2, dz1 - dz0 + 1, RK[1]);
    for (let i = -5; i <= 5; i++) { const sag = 1.6 * (1 - (i / 5.5) * (i / 5.5)), w = 2.6; b.box(cx + i * w, top - 2.5 - sag / 2 - (i & 1) * 0.25, dz1 - 1.2 + (i & 1) * 0.5, w + 0.1, sag + 0.8, 2.4, RK[(i + 6) % 4]); }
    b.box(cx, (top + 2.6) / 2, dz0 - 0.6, 26, top - 2.6, 1.2, 0x3a3228);
    for (const s of [-1, 1]) { b.box(cx + s * 13.4, (top + 2.6) / 2, (dz0 + dz1) / 2, 3.2, top - 2.6, dz1 - dz0 + 1, RK[1]); b.box(cx + s * 12.2, 1.6, dz1 - 1, 2.2, 2.4, 3, RK[3]); }
    glow.box(cx + 6, 3.6, dz0 + 3, 0.5, 0.6, 0.5, 0xffb050); b.box(cx + 6, 3.0, dz0 + 3, 1.6, 1.0, 1.0, 0x3a3a3a);
    b.box(cx - 8, 4.4, dz1 + 2, 4.2, 1.0, 0.12, 0x6a5038); b.box(cx - 8, 2.2, dz1 + 2, 0.15, 4.4, 0.15, 0x4a3a28); K3.skull(b, cx - 8, 5.3, dz1 + 2.1, 0, 1.1); for (let k = 0; k < 10; k++) K3.rock(b, cx - 13 + k * 2.9, top + 0.1, dz1 - 1.5 - (k % 3), 1.5, 0.7, 1.3, RK[k % 4], k); for (let k = 0; k < 3; k++) K3.barrel(b, cx + 9 - k, 0.4 + hf(cx + 9 - k, dz0 + 2) - 0.4, dz0 + 2, 0.45, 1.1); }
  // Ford's Ferry below the bluff: a flat ferry on the water, a landing stage
  { const x = 146, z = oz(146) - 15; b.box(x, WY + 0.35, z, 6, 0.7, 12, 0x5a4a38); b.box(x, WY + 0.8, z, 5.4, 0.12, 11.4, 0x7a5e40); for (const s of [-1, 1]) b.box(x + s * 2.6, WY + 1.3, z, 0.1, 1.0, 11, 0x4a3a28);
    for (let k = 0; k < 4; k++) b.box(x, WY + 0.4, z - 8 - k * 2, 3, 0.2, 2, 0x6a5a48); }
  // Fort Massac: what's left of the palisade and its corner bastions
  { const [fx, fz] = W.LE_MASSAC, h0 = 18;
    for (const [dx0, dz0, dx1, dz1] of [[-h0, -h0, h0, -h0], [h0, -h0, h0, h0], [h0, h0, -h0, h0], [-h0, h0, -h0, -h0]]) {
      const L = Math.hypot(dx1 - dx0, dz1 - dz0), n = Math.floor(L / 0.9);
      for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = fx + dx0 + (dx1 - dx0) * t, z = fz + dz0 + (dz1 - dz0) * t; if (W.noise(x / 6, z / 6) > 0.25) continue; const hh = 1.2 + r() * 2.4; b.cyl(x, hf(x, z) + hh / 2, z, 0.38, hh, 0x5a4a38, 5, 0.33); b.cyl(x, hf(x, z) + hh + 0.22, z, 0.33, 0.44, 0x7a6448, 5, 0.02); }
    }
    for (const [dx, dz] of [[-h0, -h0], [h0, -h0], [h0, h0], [-h0, h0]]) { const x = fx + dx, z = fz + dz; b.box(x, hf(x, z) + 0.6, z, 5, 1.2, 5, 0x6a5a48, 0.78); }
    { const x = fx + 4, z = fz - 6, y = hf(x, z); b.box(x, y + 0.5, z, 1.4, 0.8, 1.2, 0x4a3a28); b.geo(new T.CylinderGeometry(0.25, 0.32, 2.4, 8).rotateZ(Math.PI / 2), x + 1.2, y + 1.0, z, 1, 1, 1, 0x2a2a2e); } }
  // the Illinois Iron Furnace: charcoal ricks, pig iron, the cart road
  for (let i = 0; i < 6; i++) { const x = 254 + (i % 3) * 7, z = -50 + Math.floor(i / 3) * 8, y = hf(x, z); b.geo(E.CONE8, x, y + 1.1, z, 2.6, 2.2, 2.6, 0x2a2622); for (let k = 0; k < 7; k++) { const a = k * 0.9; K3.beam(b, x + Math.cos(a) * 2.5, y, z + Math.sin(a) * 2.5, x + Math.cos(a) * 0.3, y + 2.3, z + Math.sin(a) * 0.3, 0.26, k % 2 ? 0x3a2e24 : 0x1a1614); } }
  for (let i = 0; i < 10; i++) { const x = 226 + (i % 5) * 1.6, z = -50 + Math.floor(i / 5) * 0.9, y = hf(x, z); b.box(x, y + 0.2, z, 1.4, 0.35, 0.7, 0x4a4040); }
  // Makanda: the water tank by the depot, peach crates on the platform
  { const x = -176 + 6, z = -236, y = hf(x, z); K3.tank(b, x, y, z, 2.6, 6, {}); }
  for (let i = 0; i < 9; i++) { const x = -168 + (i % 3) * 1.1, z = -214.5 - Math.floor(i / 3) * 0.1, y = hf(x, z); if (!W.blocked(x, z, 0.3, map)) { K3.crate(b, x, y + (i > 5 ? 0.72 : 0), z, 0.76, (i % 3) * 0.12, 0xb08c58); for (let k = 0; k < 3; k++) b.box(x + (k - 1) * 0.2, y + 0.76 + (i > 5 ? 0.72 : 0), z + (k % 2) * 0.16 - 0.08, 0.18, 0.14, 0.18, k % 2 ? 0xe87850 : 0xf0a050, k); } }
  // Cairo: steamboats tied up on the Ohio, cotton bales and barrels on the levee, a wharfboat
  { const ry = Math.PI / 2 - Math.atan(0.27);
    ship(b, -150, oz(-150) - 14, ry, WY, 'steamer'); ship(b, -105, oz(-105) - 14, ry, WY, 'steamer'); ship(b, mx(80) + 14, 80, 0, WY, 'steamer');
    { const x = -190, z = oz(-190) - 16; b.box(x, WY + 1.0, z, 26, 2.0, 7, 0x6a5a48, ry - Math.PI / 2); b.box(x, WY + 3.4, z, 22, 2.6, 6, 0xd8d0c0, ry - Math.PI / 2); b.box(x, WY + 4.9, z, 23, 0.3, 6.6, 0x5a2a22, ry - Math.PI / 2); }
    for (let i = 0; i < 18; i++) { const x = -175 + (i % 6) * 2.0, z = oz(-175) - 26 - Math.floor(i / 6) * 1.8, y = hf(x, z); if (y > WY + 0.6 && !W.blocked(x, z, 0.5, map)) { if (i % 3) { b.box(x, y + 0.6, z, 1.6, 1.2, 1.2, 0xe8e2d4); for (const u of [-0.5, 0, 0.5]) b.box(x + u, y + 0.6, z, 0.12, 1.25, 1.25, 0x6a5038); } else K3.barrel(b, x, y, z, 0.45, 1.0); } } }
  // Plug's Bar: a flatboat sunk by the towhead, Plug's fire on the sand
  { const [bx, bz] = W.LE_BAR; b.box(bx + 10, WY - 0.2, bz + 2, 5, 1.2, 14, 0x3a3024, 0.5, 0.2, 0.12); b.box(bx + 10, WY + 0.5, bz + 4, 4, 0.12, 5, 0x5a4a38, 0.5, 0.25);
    glow.box(bx - 3, hf(bx - 3, bz + 3) + 0.35, bz + 3, 0.8, 0.5, 0.8, 0xff8030); b.box(bx + 2, hf(bx + 2, bz - 2) + 0.4, bz - 2, 1.0, 0.8, 1.0, 0x5a4428, 0.3); }
  // the Sunk Lands: drowned and broken trees, the professor's camp and his pendulum
  for (let i = 0; i < 36; i++) { const a = r() * 6.28, d = r() * 32, x = W.LE_SUNK[0] + Math.cos(a) * d, z = W.LE_SUNK[1] + Math.sin(a) * d, y = hf(x, z); if (W.blocked(x, z, 1, map) || Math.hypot(x + 205, z - 15) < 10) continue;
    const hh = 3 + r() * 6, tl = (r() - 0.5) * 0.7; b.box(x, y + hh / 2, z, 0.5, hh, 0.5, 0x4a4238, r() * 3, tl, (r() - 0.5) * 0.7); if (r() < 0.5) b.box(x, y + hh * 0.7, z, 2.4, 0.18, 0.18, 0x4a4238, r() * 6, 0, 0.4); }
  for (const [x, z, a] of [[-150, 14, 0.2], [-130, 12, -0.4], [-150, 32, 1.4]]) K3.tent(b, hf, x, z, a, 0xd8d0b8);
  { const x = -128, z = 34, y = hf(x, z); for (const a of [0, 2.1, 4.2]) b.box(x + Math.cos(a) * 0.8, y + 1.4, z + Math.sin(a) * 0.8, 0.1, 2.9, 0.1, 0x5a4430, a, Math.cos(a) * 0.28, Math.sin(a) * 0.28); b.box(x, y + 1.2, z, 0.04, 1.6, 0.04, 0x222222); b.cyl(x, y + 0.4, z, 0.25, 0.3, 0xb08a40, 10); }
  K3.paint(b, hf);
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  const inst = instancer(group), sg = Sx.southGeos();
  const lp = []; for (let x = -170; x <= -55; x += 13) for (const z of [-215.5, -204.5]) lp.push([x, z]); for (let x = -204; x <= -136; x += 13) for (const z of [134.5, 145.5]) lp.push([x, z]);
  lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.8, map) && !W.NPCS.some(n => n.map === map && Math.hypot(n.x - p[0], n.z - p[1]) < 2.5)));
  // the woods: oak and hickory over the hills, red cedar on the sandstone, cottonwood and cane on the banks, cypress in the swamp
  const place = placer(r, hf, map), town = (x, z) => Math.hypot(x + 110, z + 210) < 46 || Math.hypot(x + 170, z - 140) < 40 || Math.hypot(x - 238, z + 58) < 22 || Math.hypot(x + 140, z - 24) < 14 || Math.hypot(x - 148, z - 80) < 12;
  const railD = (x, z) => Sx.segD(x, z, [[-176, -340], [-176, -150], [-168, -60], [-150, 30], [-128, 100], [-126, 128]]);
  const dry = (x, z) => hf(x, z) > WY + 0.9 && W.LE_SWAMPK(x, z) < 0.3 && W.LE_SUNKK(x, z) < 0.4 && !town(x, z) && !W.blocked(x, z, 2, map) && !W.contestedAt(map, x, z) && railD(x, z) > 5 && Math.hypot(x - W.LE_CAVE[0], z - W.LE_CAVE[1]) > 16;
  const riv = (x, z) => W.LE_RIVERD(x, z);
  E.scatterTrees(group, hf, r, map, place(1100, (x, z) => dry(x, z) && riv(x, z) > 34 && stoneK(x, z) < 0.4 && r() < 0.15 + woodsK(x, z) * 0.85), 'oak', false);
  E.scatterTrees(group, hf, r, map, place(420, (x, z) => dry(x, z) && riv(x, z) > 30 && stoneK(x, z) < 0.4 && r() < woodsK(x, z)), 'elm', false);
  E.scatterTrees(group, hf, r, map, place(380, (x, z) => dry(x, z) && (stoneK(x, z) > 0.3 || (z < -60 && r() < 0.12))), 'pine');
  E.scatterTrees(group, hf, r, map, place(300, (x, z) => dry(x, z) && riv(x, z) > 23 && riv(x, z) < 40), 'elm', false);
  Sx.mossTrees(group, hf, r, place(170, (x, z) => W.LE_SWAMPK(x, z) > 0.35 && r() < 0.8), 'cypress');
  // peach orchards round Makanda, in rows
  { const pts = []; for (const [ox, oz0, w, d] of [[-60, -270, 40, 26], [-210, -250, 26, 34], [-40, -180, 28, 18]]) for (let x = ox; x < ox + w; x += 4.5) for (let z = oz0; z < oz0 + d; z += 4.5) if (!W.blocked(x, z, 1.5, map) && !town(x, z) && railD(x, z) > 5) pts.push([x + (r() - 0.5), z + (r() - 0.5)]);
    inst(E.treeGeos().ico, vcol(G.windMatFor(0xffffff)), pts, (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) + 1.7, p[1]); const s = 1.2 + r() * 0.3; o.scale.set(s * 1.2, s, s * 1.2); o.rotation.y = r() * 6.28; const v = 0.85 + r() * 0.2; c.setRGB(0.32 * v, 0.46 * v, 0.2 * v); }, true);
    inst(new T.CylinderGeometry(0.1, 0.14, 1.6, 5).translate(0, 0.8, 0), new T.MeshLambertMaterial({ color: 0x4a3a2a }), pts, (o, p) => { o.position.set(p[0], hf(p[0], p[1]), p[1]); }); }
  // canebrakes along both rivers and the swamp's edge
  inst(sg.cane, G.windMatFor(0xffffff), place(3000, (x, z) => { const d = riv(x, z); return ((d > 22 && d < 34) || (W.LE_SWAMPK(x, z) > 0.1 && W.LE_SWAMPK(x, z) < 0.6)) && hf(x, z) > WY - 0.2 && !town(x, z) && !W.blocked(x, z, 1, map) && W.LE_BLUFF(x, z) < 0.2 && Math.hypot(x - W.LE_BAR[0], z - W.LE_BAR[1]) > 14; }),
    (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.42 + r() * 0.22; o.scale.set(s * 1.4, s, s * 1.4); o.rotation.y = r() * 6.28; const v = 0.85 + r() * 0.2; c.setRGB(0.46 * v, 0.54 * v, 0.26 * v); }, true);
  // sandstone rubble under the bluffs and round the Garden; cypress knees in the swamp
  inst(K3.rockGeo(3), G.rx.vcol(new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true })), place(380, (x, z) => !town(x, z) && hf(x, z) > WY + 0.4 && !W.blocked(x, z, 1, map) && (stoneK(x, z) > 0.2 || r() < 0.03)), (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) - 0.3, p[1]); const s = 0.5 + r() * r() * 2.6; o.scale.set(s * (0.8 + r() * 0.6), s * 0.6, s); o.rotation.set(r(), r() * 6.28, r() * 0.4); const v = 0.8 + r() * 0.25; c.setRGB(0.7 * v, 0.54 * v, 0.36 * v); });
  inst(new T.ConeGeometry(0.22, 0.8, 5).translate(0, 0.3, 0), new T.MeshLambertMaterial({ color: 0xffffff }), place(500, (x, z) => W.LE_SWAMPK(x, z) > 0.5), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]), p[1]); const s = 0.6 + r() * 1.0; o.scale.set(s, s, s); c.setRGB(0.42, 0.34, 0.26); });
}

G.regionStyles.littleegypt = buildLittleEgypt;

// ---------------- quest pickups ----------------
const PICK = { le_ginseng: 1, le_sandbag: 1 };
const baseModel = G.makeModel;
G.makeModel = function (info) {
  if (info.k !== 'o' || !PICK[info.ty]) return baseModel(info);
  const g = new T.Group(), L = (c, e) => new T.MeshLambertMaterial(Object.assign({ color: c }, e ? { emissive: e } : {}));
  if (info.ty === 'le_ginseng') {
    const st = new T.Mesh(new T.BoxGeometry(0.05, 0.6, 0.05), L(0x4a6a2a)); st.position.y = 0.3; g.add(st);
    for (let k = 0; k < 3; k++) { const lf = new T.Mesh(new T.BoxGeometry(0.34, 0.02, 0.14), L(0x4a8a3a)); lf.position.set(Math.cos(k * 2.1) * 0.16, 0.5, Math.sin(k * 2.1) * 0.16); lf.rotation.y = -k * 2.1; g.add(lf); }
    const be = new T.Mesh(new T.SphereGeometry(0.08, 6, 4), L(0xc02020, 0x400000)); be.position.y = 0.66; g.add(be); g.userData.h = 0.8;
  } else {
    const bag = new T.Mesh(new T.BoxGeometry(0.7, 0.32, 0.45), L(0xb09a70)); bag.position.y = 0.16; g.add(bag);
    const top = new T.Mesh(new T.BoxGeometry(0.62, 0.28, 0.4), L(0xa08a60)); top.position.set(0.05, 0.44, 0); top.rotation.y = 0.4; g.add(top); g.userData.h = 0.7;
  }
  g.userData.obj = true; g.userData.spin = 0;
  return g;
};
})();
