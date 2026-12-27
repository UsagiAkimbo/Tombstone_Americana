// TOMBSTONE: AMERICANA - 0.68: drawing the Comstock, Piper's Opera House and the Gilded Hourglass. Virginia City's
// terraces on the face of Mount Davidson with boardwalks and awnings on B and C Streets, the Opera House's marquee and
// the Hourglass's gilt sign, St. Mary's spire; the Consolidated Virginia, Ophir and Yellow Jacket hoists and their yellow
// dumps; Silver Terrace's marble and iron fences; the V&T over the Crown Point trestle; Six Mile Canyon's walls; the Silk
// Society's lodge hung with red; the Sutro Tunnel's portal; Dayton's mill on the Carson in its cottonwoods; sagebrush,
// juniper and pinyon everywhere. Inside: the Opera House's lobby, red-velvet house, stage and flies, the cellar menagerie
// and the Impresario's stills; the Hourglass's long bar, faro tables, roulette wheel, vault and Blackwood's ring. And
// Blackwood himself: an ogre in a black frock coat, red waistcoat with gold, and a bowler. Merged meshes, instanced
// plants, four lights at most in each place.
'use strict';
(() => {
const D = WWD, W = WWW;
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.rx || !G.rx.east || !G.rx.drawPhoenixBuilding || !W.CS_TOWN) return;
const T = THREE, { placer, instancer } = G.rx;
const E = G.rx.east, K3 = G.rx.pulp;
const sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
if (G.TEXSETS) G.TEXSETS.comstock = ['caliche', 'basalt', 'scrub', 'road', 'ash'];
if (G.TREE_STYLE) G.TREE_STYLE.comstock = { pine: ['redcedar', 'redcedar', 'pitchpine'], elm: 'cottonwood', oak: 'cottonwood', scrub: 'scruboak' };
if (window.ICONS && ICONS.map && ICONS.map.d_works != null) { if (ICONS.map.d_piper == null) ICONS.map.d_piper = ICONS.map.d_works; if (ICONS.map.d_hourglass == null) ICONS.map.d_hourglass = ICONS.map.d_works; }
const map = 'comstock';
const dumpK = (x, z) => { let k = 0; for (const [mx, mz] of W.CS_MINES.concat([W.CS_YJ])) k = Math.max(k, sat((18 - Math.hypot(x - mx, z - mz)) / 8)); return k; };
const sinkK = (x, z) => sat((24 - Math.hypot(x - 150, z - 60)) / 10);
const rockK = (x, z, h, sl) => sat(W.CS_DAVIDK(x, z) * 1.2 - 0.25 + (sl - 0.65) * 1.6 + W.CS_FLOWERYK(x, z) * 0.6);
const wetK = (x, z) => sat((30 - W.CS_RIVERD(x, z)) / 14);
function csCol(x, z, h, sl, c) {
  let r = 0.66, g = 0.62, b = 0.5; const n = W.noise(x / 24, z / 24) * 0.05; r += n; g += n; b += n * 0.6;
  const sage = sat(W.noise(x / 40 + 3, z / 40) * 0.7 + 0.35) * 0.5; r -= 0.08 * sage; g -= 0.02 * sage; b -= 0.06 * sage;     // grey-green sage
  const s = rockK(x, z, h, sl); r = r * (1 - s) + 0.48 * s; g = g * (1 - s) + 0.44 * s; b = b * (1 - s) + 0.42 * s;
  const w = wetK(x, z); r = r * (1 - w) + 0.42 * w; g = g * (1 - w) + 0.48 * w; b = b * (1 - w) + 0.28 * w;
  const d = dumpK(x, z); r = r * (1 - d) + 0.76 * d; g = g * (1 - d) + 0.68 * d; b = b * (1 - d) + 0.42 * d;   // the yellow dumps
  const k = sinkK(x, z); r = r * (1 - k) + 0.7 * k; g = g * (1 - k) + 0.56 * k; b = b * (1 - k) + 0.2 * k;
  for (const st of W.CS_STREETS) if (x > st.x0 && x < st.x1 && z > st.z0 && z < st.z1) { r = 0.58; g = 0.52; b = 0.44; break; }
  c.setRGB(r, g, b);
}
function csSplat(x, z, h, sl, o) {
  let road = 0; for (const st of W.CS_STREETS) if (x > st.x0 - 1 && x < st.x1 + 1 && z > st.z0 - 1 && z < st.z1 + 1) { road = 0.9; break; }
  const s = rockK(x, z, h, sl), sp = Math.max(dumpK(x, z), sinkK(x, z));
  o[0] = s * (1 - road); o[1] = (1 - s) * (1 - road) * (1 - sp) * sat(0.35 + wetK(x, z) * 0.5 + W.noise(x / 30, z / 30) * 0.5); o[2] = road; o[3] = sp * (1 - road);
  return 0.95 + W.noise(x / 90, z / 90) * 0.08;
}
function headframe(b, glow, hf, x, z, a, big) {
  const y = hf(x, z), ca = Math.cos(a), sa = Math.sin(a), P = (u, v) => [x + u * ca - v * sa, z + u * sa + v * ca], H = big ? 14.5 : 11.5;
  K3.headframe(b, glow, x, y, z, -a, { H, w: 2.0, R: big ? 1.7 : 1.4 });
  const [hx, hz] = P(0, -11), hy = hf(hx, hz); K3.shack(b, glow, hx, hy, hz, -a, 9, 5, 7, { wall: 0x9a7a5a, roof: 0x625a62, skull: big });
  const [sx, sz] = P(5.6, -13); K3.stack(b, sx, hy, sz, 0.6, big ? 14 : 11, 0x3a3234);
}
function buildComstock(group, R) {
  const hf = R.height, r = D.rng(1859), WY = W.CS_WATER;
  G.STREETS.comstock = R.streets; G.SPLAT.comstock = csSplat; G.ROADS.comstock = [];
  G.buildTerrainFor(hf, csCol, group, R.buildings, 1e5, map);
  const b = new G.Builder(), glow = new G.Builder(), red = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) G.rx.drawPhoenixBuilding(B, b, glow, hf, r, lights, group);
  // boardwalks and awnings on B and C Streets
  for (const [x, s] of [[-29.5, 1], [-18.5, -1], [-69.5, 1], [-58.5, -1]]) {
    for (let z = -104; z < 44; z += 4) { if (z > -34 && z < -26) continue; const y = hf(x, z); b.box(x, y + 0.18, z + 2, 3, 0.25, 4, 0x6a5038); b.box(x + s * 1.3, y + 1.6, z, 0.18, 3.0, 0.18, 0x4a3828); for (const u of [-1, 1]) K3.beam(b, x + s * 1.3, y + 2.45, z, x + s * 1.3, y + 3.05, z + u * 0.65, 0.11, 0x6a4a30); b.box(x, y + 3.1, z + 2, 3.2, 0.16, 4, 0x5a4430); }
  }
  // the Gilded Hourglass: a great gilt hourglass sign and red lamps; the Opera House marquee
  { const x = W.CS_RAIDDOOR.x - 1.2, z = W.CS_RAIDDOOR.z, y = hf(x, z);
    glow.geo(new T.ConeGeometry(1.1, 1.6, 6), x, y + 8.2, z, 1, 1, 1, 0xffd060); glow.geo(new T.ConeGeometry(1.1, 1.6, 6).rotateX(Math.PI), x, y + 6.6, z, 1, 1, 1, 0xffd060);
    red.box(x, y + 6.6, z, 0.25, 0.25, 0.25, 0xff2020); b.box(x - 0.2, y + 7.4, z, 0.2, 3.8, 3.2, 0x1a1010);
    for (const dz of [-5, 5]) glow.box(x + 0.8, y + 3.6, z + dz, 0.35, 0.5, 0.35, 0xff3020);
    if (lights.n < 4) { const l = new T.PointLight(0xffb040, 26, 22, 2); l.position.set(x + 3, y + 5, z); group.add(l); G.townLights.push(l); lights.n++; } }
  { const x = W.CS_DOOR.x - 1, z = W.CS_DOOR.z, y = hf(x, z);
    b.box(x + 0.6, y + 4.4, z, 1.4, 0.4, 12, 0x3a1010); for (let k = -5; k <= 5; k++) glow.box(x + 1.35, y + 4.4, z + k, 0.12, 0.18, 0.18, 0xfff0c0);
    glow.box(x + 0.2, y + 6.2, z, 0.1, 1.2, 7, 0xf0e0c0); }
  // St. Mary's spire
  { const x = 52, z = -14, y = hf(x, z); b.box(x, y + 20, z - 6, 3, 8, 3, 0xd8d0c0); b.geo(new T.ConeGeometry(2, 7, 8), x, y + 27.5, z - 6, 1, 1, 1, 0x4a4a52); b.box(x, y + 31.6, z - 6, 0.2, 1.6, 0.2, 0xd8c070); b.box(x, y + 31.9, z - 6, 0.9, 0.2, 0.2, 0xd8c070); }
  // the mines and their dumps
  headframe(b, glow, hf, W.CS_MINES[0][0], W.CS_MINES[0][1], 0.2, true); headframe(b, glow, hf, W.CS_MINES[1][0], W.CS_MINES[1][1], -0.3, false); headframe(b, glow, hf, W.CS_YJ[0], W.CS_YJ[1], 0.6, false);
  for (const [mx, mz] of W.CS_MINES.concat([W.CS_YJ])) for (let k = 0; k < 3; k++) { const x = mx + 9 + k * 5, z = mz + (mz > 0 ? -12 : 10) + k * 3, y = hf(x, z); b.geo(E.CONE8, x, y + 1.6, z, 5 + k, 3.2 + k * 0.5, 5 + k, 0xb0a070, k); for (let i = 0; i < 6; i++) { const t = i * 1.05 + k, d = (5 + k) * (0.45 + (i % 3) * 0.28); K3.rock(b, x + Math.cos(t) * d, y + 0.4 + (i % 3 === 0 ? 1.3 : 0), z + Math.sin(t) * d, 0.8, 0.6, 0.8, i % 3 ? 0xb0a070 : 0x8a7a68, t); } }
  // the V&T: rails, with the Crown Point trestle over Gold Canyon on its own deck
  { const rails = W.CS_RAILS, tA = 4, tB = 5;
    E.rails(b, hf, rails.slice(0, tA + 1), 1.6); E.rails(b, hf, rails.slice(tB), 1.6);
    const [ax, az] = rails[tA], [bx, bz] = rails[tB], top = Math.max(hf(ax, az), hf(bx, bz)) + 0.4, L = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bz - az, bx - ax);
    for (let t = 0; t <= L; t += 3) { const x = ax + (bx - ax) * t / L, z = az + (bz - az) * t / L, g = hf(x, z), hh = top - g;
      if (hh > 0.6) for (const s of [-1, 1]) b.box(x + Math.sin(ang) * s * 1.2, g + hh / 2, z - Math.cos(ang) * s * 1.2, 0.3, hh, 0.3, 0x5a4430, -ang, 0, s * 0.08);
      if (hh > 3) b.box(x, g + hh * 0.5, z, 0.2, 0.2, 2.8, 0x4a3828, -ang + Math.PI / 2); }
    b.box((ax + bx) / 2, top, (az + bz) / 2, L, 0.3, 3.2, 0x5a4430, -ang);
    for (const s of [-0.7, 0.7]) b.box((ax + bx) / 2 + Math.sin(ang) * s, top + 0.22, (az + bz) / 2 - Math.cos(ang) * s, L, 0.12, 0.12, 0x3a3a3e, -ang); }
  // Silver Terrace: marble stones and iron fences
  { const [cx, cz] = W.CS_CEM;
    for (let i = 0; i < 40; i++) { const x = cx - 12 + (i % 8) * 3.2 + (r() - 0.5), z = cz - 9 + Math.floor(i / 8) * 4.4, y = hf(x, z); const tall = r() < 0.2;
      const a = (r() - 0.5) * 0.2, M = 0xe8e4dc; b.box(x, y + 0.14, z, 1.0, 0.28, 0.6, 0xa8a49c, a);
      if (tall) { b.box(x, y + 0.5, z, 0.75, 0.5, 0.75, M, a); b.cyl(x, y + 1.75, z, 0.3, 2.0, M, 4, 0.2); b.box(x, y + 2.8, z, 0.55, 0.14, 0.55, M, a); if (i % 2) { b.box(x, y + 3.2, z, 0.14, 0.7, 0.14, M, a); b.box(x, y + 3.3, z, 0.48, 0.13, 0.13, M, a); } else b.geo(new T.ConeGeometry(0.3, 0.6, 4), x, y + 3.15, z, 1, 1, 1, M); }
      else { b.box(x, y + 0.75, z, 0.72, 0.95, 0.18, M, a); K3.place(b, x, y + 1.22, z, a, (l) => { for (const s of [-1, 1]) K3.tris(l, s > 0 ? [[-0.42, 0, 0.09], [0.42, 0, 0.09], [0, 0.36, 0.09]] : [[0.42, 0, -0.09], [-0.42, 0, -0.09], [0, 0.36, -0.09]], M); K3.beam(l, -0.42, 0, 0, 0, 0.36, 0, 0.07, M, 0.2); K3.beam(l, 0.42, 0, 0, 0, 0.36, 0, 0.07, M, 0.2); l.box(0, -0.3, 0.1, 0.4, 0.06, 0.02, 0x6a665e); l.box(0, -0.5, 0.1, 0.3, 0.06, 0.02, 0x6a665e); }); } }
    for (let k = 0; k < 6; k++) { const x = cx - 14 + k * 5.6, z = cz - 12; for (const zz of [z, z + 24]) { const y = hf(x, zz); b.box(x, y + 0.75, zz, 5.6, 0.08, 0.08, 0x2a2a32); b.box(x, y + 0.25, zz, 5.6, 0.08, 0.08, 0x2a2a32); for (let j = 0; j < 8; j++) b.box(x - 2.8 + j * 0.7, y + (j ? 0.55 : 0.7), zz, j ? 0.07 : 0.2, j ? 1.1 : 1.4, j ? 0.07 : 0.2, 0x2a2a32); } } }
  // the Silk Society lodge: red silk banners and webs
  { const [lx, lz] = W.CS_LODGE; for (const dz of [-6, -2, 2, 6]) red.box(lx + 1.4, hf(lx, lz) + 6, lz + dz, 0.08, 4, 1.4, 0xc01818);
    if (lights.n < 4) { const l = new T.PointLight(0xff3020, 20, 20, 2); l.position.set(lx + 4, hf(lx, lz) + 4, lz); group.add(l); G.townLights.push(l); lights.n++; } }
  // the Sutro Tunnel's portal, stone in the hillside, with red water running out of it
  { const [sx, sz] = W.CS_SUTRO, y = hf(sx, sz);
    b.box(sx - 6, y + 4, sz - 8, 10, 8, 5, 0x8a8478); b.box(sx - 6, y + 1.8, sz - 5.4, 3.6, 3.6, 0.3, 0x0a0806); b.geo(new T.TorusGeometry(1.9, 0.35, 4, 10, Math.PI), sx - 6, y + 3.4, sz - 5.3, 1, 1, 1, 0x9a948a);
    const g = new T.PlaneGeometry(1.6, 60).rotateX(-Math.PI / 2); const m = new T.Mesh(g, new T.MeshPhongMaterial({ color: 0x6a1a14, specular: 0x8a6a60, shininess: 40, transparent: true, opacity: 0.85 }));
    m.position.set(sx - 6, y + 0.12, sz + 25); group.add(m); }
  // Dayton's mill stack
  { const [dx, dz] = W.CS_DAY, y = hf(dx, dz + 18); K3.stack(b, dx + 10, y, dz + 18, 0.9, 16, 0x7a4a36); }
  // the Carson
  { const pos = [], idx = []; let k = 0;
    for (let x = -340; x <= 340; x += 8) { const z = W.CS_RIVER(x); pos.push(x, WY, z - 7, x, WY, z + 7); if (k) idx.push(k * 2 - 2, k * 2, k * 2 - 1, k * 2 - 1, k * 2, k * 2 + 1); k++; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new T.Mesh(g, new T.MeshPhongMaterial({ color: 0x5a6a58, specular: 0x9aa090, shininess: 50, emissive: 0x060806, transparent: true, opacity: 0.88, side: T.DoubleSide })); m.receiveShadow = true; group.add(m); }
  // the rock outcrops
  for (const k of W.CS_ROCKS) { const y = hf(k[0], k[1]) - 0.6; K3.rock(b, k[0], y + k[4] * 0.45, k[1], k[2] * 0.6, k[4] * 0.55, k[3] * 0.6, 0x8a7868, r() * 6); K3.rock(b, k[0] + k[2] * 0.4, y + k[4] * 0.2, k[1] - k[3] * 0.3, k[2] * 0.3, k[4] * 0.3, k[3] * 0.3, 0x9a8874, k[1]); }
  K3.paint(b, hf);
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  group.add(red.mesh(new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x801010, emissiveIntensity: 0.6, side: T.DoubleSide })));
  const inst = instancer(group), place = placer(r, hf, map);
  // gas lamps on C Street
  { const lp = []; for (let z = -100; z <= 40; z += 14) for (const x of [-27.6, -20.4]) lp.push([x, z]); E.lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.8, map) && !W.NPCS.some(n => n.map === map && Math.hypot(n.x - p[0], n.z - p[1]) < 2.5))); }
  const T0 = W.CS_TOWN, near = (p, d) => (x, z) => Math.hypot(x - p[0], z - p[1]) < d;
  const town = (x, z) => (x > T0.x0 - 8 && x < T0.x1 + 30 && z > T0.z0 - 8 && z < T0.z1 + 8) || near(W.CS_GH, 38)(x, z) || near(W.CS_DAY, 28)(x, z) || near(W.CS_LODGE, 20)(x, z) || near(W.CS_CEM, 20)(x, z) || near(W.CS_SUTRO, 18)(x, z) ||
    W.CS_MINES.concat([W.CS_YJ]).some(([mx, mz]) => Math.hypot(x - mx, z - mz) < 22) || near([W.CS_AF[0] + 12, W.CS_AF[1]], 14)(x, z);
  const open = (x, z) => !town(x, z) && !W.blocked(x, z, 1.5, map) && W.CS_RIVERD(x, z) > 9;
  // juniper and pinyon on the mountain and the ranges, cottonwoods on the Carson and in the canyon bottom
  E.scatterTrees(group, hf, r, map, place(300, (x, z) => open(x, z) && (W.CS_DAVIDK(x, z) > 0.2 || W.CS_FLOWERYK(x, z) > 0.2 || r() < 0.12) && W.CS_RIVERD(x, z) > 30), 'pine', false);
  E.scatterTrees(group, hf, r, map, place(160, (x, z) => open(x, z) && (W.CS_RIVERD(x, z) < 28 || W.CS_CANYOND(x, z) < 8)), 'elm', false);
  // big sagebrush: the whole country is grey-green with it
  inst(K3.bushGeo(), G.rx.vcol(G.windMatFor(0xffffff)), place(3200, (x, z) => open(x, z) && W.CS_DAVIDK(x, z) < 0.7 && sinkK(x, z) < 0.3), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.2, p[1]); const s = 0.4 + r() * 0.7; o.scale.set(s, s * 0.75, s); o.rotation.y = r() * 6.28; const v = 0.85 + r() * 0.25; c.setRGB(0.5 * v, 0.56 * v, 0.46 * v); });
  // bunch grass
  inst(K3.tuftGeo(0.36, 0.72, 5), G.rx.vcol(G.windMatFor(0xffffff)), place(2400, (x, z) => open(x, z) && rockK(x, z, 0, 0.5) < 0.5), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.05, p[1]); const s = 0.6 + r() * 0.7; o.scale.set(s, s * (0.8 + r() * 0.5), s); o.rotation.y = r() * 6.28; const v = 0.85 + r() * 0.3; c.setRGB(0.68 * v, 0.62 * v, 0.4 * v); });
  // andesite rocks; gilt-stained stones in the Bonanza Sink
  inst(K3.rockGeo(3), G.rx.vcol(new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true })), place(800, (x, z) => !town(x, z) && !W.blocked(x, z, 1, map) && (rockK(x, z, 0, 0.5) > 0.2 || r() < 0.1)), (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) - 0.3, p[1]); const s = 0.6 + r() * r() * 3; o.scale.set(s * (0.8 + r() * 0.6), s * 0.65, s); o.rotation.set(r(), r() * 6.28, r() * 0.4); const v = 0.75 + r() * 0.3; const k = sinkK(p[0], p[1]);
    c.setRGB((0.52 + 0.3 * k) * v, (0.48 + 0.2 * k) * v, (0.44 - 0.2 * k) * v); });
}
G.regionStyles.comstock = buildComstock;

// ================= interiors =================
// a room-and-corridor interior from walkable rectangles: floor tiles, walls along every open edge, a ceiling marked as roof
function interior(mapId, rooms, o) {
  const grp = G.mapGroup(mapId), r = D.rng(o.seed || 7), C3 = (rr, g, bb) => new T.Color(rr, g, bb);
  const fb = new G.Builder(), b = new G.Builder(), cb = new G.Builder(), glow = new G.Builder(), red = new G.Builder(), gold = new G.Builder();
  rooms.forEach((q, qi) => {
    const tone = o.floor(qi);
    for (let x = q[0]; x < q[2]; x += 4) for (let z = q[1]; z < q[3]; z += 4) {
      const cx = Math.min(x + 2, q[2] - 0.01), cz = Math.min(z + 2, q[3] - 0.01);
      if (rooms.slice(0, qi).some(p => cx > p[0] && cx < p[2] && cz > p[1] && cz < p[3])) continue;
      const v = 0.86 + r() * 0.2, ch = ((Math.floor(x / 4) + Math.floor(z / 4)) & 1) && o.checker ? 0.82 : 1;
      fb.box(cx, -0.25, cz, Math.min(4, q[2] - x), 0.5, Math.min(4, q[3] - z), C3(tone[0] * v * ch, tone[1] * v * ch, tone[2] * v * ch));
    }
    const wc = o.wall(qi), H = o.ceil(qi);
    const edge = (x0, z0, x1, z1, nx, nz) => {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 2.4);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
        if (W.inRooms(mapId, x + nx * 1.4, z + nz * 1.4)) continue;
        const v = 0.9 + r() * 0.12;
        b.box(x + nx * 0.6, H / 2 - 0.5, z + nz * 0.6, nx ? 1.2 : len / n + 0.1, H + 1, nz ? 1.2 : len / n + 0.1, C3(wc[0] * v, wc[1] * v, wc[2] * v));
        if (o.wainscot) b.box(x + nx * 0.02, 0.6, z + nz * 0.02, nx ? 0.1 : len / n + 0.1, 1.2, nz ? 0.1 : len / n + 0.1, o.wainscot);
        if (o.sconce && i % 3 === 1 && o.sconce(qi)) glow.box(x - nx * 0.05, 3.2, z - nz * 0.05, nx ? 0.2 : 0.3, 0.4, nz ? 0.2 : 0.3, 0xffd890);
      }
    };
    edge(q[0], q[1], q[2], q[1], 0, -1); edge(q[0], q[3], q[2], q[3], 0, 1); edge(q[0], q[1], q[0], q[3], -1, 0); edge(q[2], q[1], q[2], q[3], 1, 0);
    cb.box((q[0] + q[2]) / 2, H, (q[1] + q[3]) / 2, q[2] - q[0] + 3, 0.6, q[3] - q[1] + 3, C3(o.roof[0], o.roof[1], o.roof[2]));
  });
  return { grp, r, b, glow, red, gold, done(lamps) {
    for (const [x, y, z, col, i, d] of lamps.slice(0, 4)) { const l = new T.PointLight(col, i, d, 2); l.position.set(x, y, z); grp.add(l); (G.townLights = G.townLights || []).push(l); }
    K3.paint(b, 0, { dust: false });
    const fm = fb.mesh(); fm.receiveShadow = true; grp.add(fm);
    const bm = b.mesh(); bm.receiveShadow = true; bm.castShadow = true; grp.add(bm);
    const cm = cb.mesh(); cm.userData.roof = true; grp.add(cm);
    grp.add(glow.mesh(G.glowMat));
    grp.add(red.mesh(new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x500808, emissiveIntensity: 0.5 })));
    grp.add(gold.mesh(new T.MeshPhongMaterial({ vertexColors: true, specular: 0xffe0a0, shininess: 60, emissive: 0x2a1a00 })));
    grp.visible = G.map === mapId;
    const p = G.preset; if (p) { for (const l of G.townLights || []) l.visible = p.lights; }
  } };
}
G.rx.interior = interior;   // 0.69: the Altamaha's fort and Belle Noire use it too
let ppBuilt = false, hgBuilt = false;
function buildPiper() {
  ppBuilt = true;
  const rooms = W.PIPER, I = interior('piper', rooms, { seed: 1885, checker: false, wainscot: 0x3a1a12,
    floor: (qi) => qi <= 1 ? [0.44, 0.12, 0.1] : qi === 2 ? [0.5, 0.38, 0.26] : qi >= 8 ? [0.3, 0.26, 0.22] : [0.42, 0.34, 0.26],
    wall: (qi) => qi <= 2 ? [0.5, 0.16, 0.14] : qi >= 8 ? [0.36, 0.3, 0.26] : [0.48, 0.42, 0.34], ceil: (qi) => qi === 1 || qi === 2 ? 11 : 7.5, roof: [0.2, 0.12, 0.1],
    sconce: (qi) => qi <= 4 });
  const { b, glow, red, gold, r } = I;
  // the house: rows of red velvet seats, gilt boxes on the side walls
  for (let z = -36; z <= -10; z += 2.4) for (let x = -22; x <= 22; x += 1.4) { if (Math.abs(x) < 2.5) continue; red.box(x, 0.45, z, 1.1, 0.9, 0.8, 0x8a1414); red.box(x, 1.0, z + 0.38, 1.1, 0.9, 0.12, 0x7a1010); }
  for (const s of [-1, 1]) for (let z = -32; z <= -12; z += 7) { gold.box(s * 25, 4.2, z, 0.8, 0.5, 5, 0xc8a040); red.box(s * 24.6, 5.6, z, 0.3, 2.2, 5, 0x6a1010); }
  // the stage: boards, footlights, the proscenium and the red curtain
  b.box(0, 0.08, -52, 58, 0.16, 24, 0x7a5a38);
  for (let x = -26; x <= 26; x += 2) glow.box(x, 0.3, -40.6, 0.3, 0.2, 0.3, 0xfff0c0);
  for (const s of [-1, 1]) { gold.box(s * 29, 5.5, -40, 1.4, 11, 1.4, 0xc8a040); red.box(s * 23, 5.5, -41, 10, 11, 0.4, 0x9a1010); }
  gold.box(0, 10.6, -40, 60, 1.2, 1.4, 0xc8a040);
  // the fly gallery: ropes, sandbags and the pin rail
  for (let z = -60; z <= -14; z += 3) { b.box(50.5, 3.5, z, 0.3, 7, 0.08, 0xc8b890); b.box(50.2, 1.2 + r() * 2, z, 0.6, 0.8, 0.6, 0x8a7a5a); }
  b.box(49.8, 3.2, -37, 0.4, 0.3, 48, 0x4a3828);
  // the dressing-room corridor: mirrors ringed with lamps
  for (let x = 46; x <= 86; x += 8) { b.box(x, 1.8, 1.4, 2.2, 2.6, 0.12, 0x9aa8b0); glow.box(x, 3.3, 1.35, 2.4, 0.15, 0.1, 0xffe0a0); }
  // the prop room and the scene dock: flats leaning on the walls, a painted moon
  for (let k = 0; k < 6; k++) b.box(-48 + k * 0.5, 2.6, -60 + k * 7, 0.2, 5.2, 5, [0x6a8a5a, 0x5a6a8a, 0x8a6a4a][k % 3], 0, 0.15);
  glow.geo(new T.CircleGeometry(1.6, 16), -66, 3.5, 1.2, 1, 1, 1, 0xf0e8c8);
  // the cellar menagerie: broken cages and webs
  for (let k = 0; k < 8; k++) { const x = -94 + (k % 4) * 15, z = -124 + Math.floor(k / 4) * 54; for (let s = 0; s < 5; s++) b.box(x - 2 + s, 1.5, z, 0.1, 3, 0.1, 0x3a3a3e); b.box(x, 3, z, 4.2, 0.12, 0.12, 0x3a3a3e); }
  // the laboratory: stills, copper kettles and racks of red bottles
  for (const [x, z] of [[20, -150], [60, -150], [20, -194], [60, -194]]) { b.cyl(x, 1.6, z, 1.4, 3.2, 0xb87333, 12); b.cyl(x, 3.6, z, 0.4, 1.2, 0xb87333, 8); b.box(x + 1.8, 2.8, z, 2.4, 0.15, 0.15, 0xb87333); }
  for (let k = 0; k < 4; k++) { b.box(14 + k * 14, 1.6, -198, 6, 3.2, 1.2, 0x4a3020); for (let j = 0; j < 8; j++) red.box(11.6 + k * 14 + j * 0.7, 2.3, -197.4, 0.25, 0.5, 0.25, 0xff2020); }
  I.done([[0, 9, -26, 0xffd8a0, 30, 44], [0, 8, -52, 0xfff0d0, 34, 40], [-70, 5, -96, 0xff4030, 22, 40], [40, 5, -172, 0xff5040, 26, 44]]);
}
function buildHourglass() {
  hgBuilt = true;
  const rooms = W.HOURGLASS, I = interior('hourglass', rooms, { seed: 1876, checker: true, wainscot: 0x2a120c,
    floor: (qi) => qi <= 4 ? [0.46, 0.16, 0.12] : qi >= 6 ? [0.36, 0.32, 0.28] : [0.42, 0.34, 0.26],
    wall: (qi) => qi <= 4 || qi === 8 ? [0.3, 0.08, 0.08] : [0.44, 0.4, 0.36], ceil: (qi) => qi === 1 || qi === 8 ? 10 : 8, roof: [0.14, 0.06, 0.05],
    sconce: (qi) => qi !== 5 && qi !== 7 });
  const { b, glow, red, gold, r } = I;
  // the long bar with its brass rail and back-bar mirror
  gold.box(-31, 1.2, -27, 1.2, 2.4, 38, 0x6a3a1a); gold.box(-30.3, 0.4, -27, 0.12, 0.12, 38, 0xd8b040); b.box(-33.4, 3, -27, 0.2, 3.4, 30, 0x9aa8b0);
  for (let k = 0; k < 10; k++) red.box(-33.2, 2.2, -42 + k * 3, 0.3, 0.6, 0.3, 0x8a2020);
  // faro and poker tables on the floor and in the parlor
  for (const [x, z] of [[-12, -20], [12, -20], [-12, -40], [12, -40], [-14, -64], [14, -64], [-14, -76], [14, -76], [0, -54]]) { b.cyl(x, 0.9, z, 1.8, 0.12, 0x1a5a2a, 14); b.cyl(x, 0.45, z, 0.3, 0.9, 0x3a2010, 8); for (let k = 0; k < 4; k++) { const a = k * 1.57; red.box(x + Math.cos(a) * 2.4, 0.5, z + Math.sin(a) * 2.4, 0.7, 1.0, 0.7, 0x5a1010); } }
  // the roulette wheel, big as a wagon wheel, gilt and red and black
  { const x = 102, z = -96; b.cyl(x, 0.6, z, 4.2, 1.2, 0x3a1a0a, 24); for (let k = 0; k < 18; k++) { const a = k / 18 * 6.283; (k % 2 ? red : b).box(x + Math.cos(a) * 3.2, 1.25, z + Math.sin(a) * 3.2, 1.0, 0.08, 0.5, k % 2 ? 0xc01010 : 0x0a0a0a, -a); }
    gold.cyl(x, 1.4, z, 1.1, 0.4, 0xd8b040, 12); gold.box(x, 1.9, z, 0.2, 0.8, 0.2, 0xd8b040); }
  // the stair down and the counting house: strongboxes, scales, the round vault door
  for (let k = 0; k < 8; k++) b.box(102, 0.15, -124 - k * 5.5, 18, 0.3, 0.6, 0x4a3828);
  for (let k = 0; k < 12; k++) gold.box(60 + (k % 6) * 2.2, 0.5 + Math.floor(k / 6) * 1.0, -236, 2.0, 0.9, 1.4, 0x5a5a5a);
  gold.geo(new T.CylinderGeometry(4, 4, 0.8, 24).rotateX(Math.PI / 2), 102, 4.2, -241.4, 1, 1, 1, 0x7a7a80); gold.geo(new T.CylinderGeometry(1, 1, 1.0, 12).rotateX(Math.PI / 2), 102, 4.2, -240.9, 1, 1, 1, 0xd8b040);
  for (let k = 0; k < 6; k++) { const a = k * 1.047; gold.box(102 + Math.cos(a) * 2.2, 4.2 + Math.sin(a) * 2.2, -240.8, 0.25, 0.25, 0.3, 0xd8b040); }
  for (let k = 0; k < 20; k++) gold.box(130 + (k % 5) * 1.1, 0.25 + Math.floor(k / 5) * 0.32, -200, 1.0, 0.3, 0.5, 0xd8b040);
  // Blackwood's parlor: the ring where debts are settled, red velvet chairs, his gilt hourglass
  { const cx = 102, cz = -318; for (const [x0, z0, x1, z1] of [[-9, -9, 9, -9], [-9, 9, 9, 9], [-9, -9, -9, 9], [9, -9, 9, 9]]) for (const hh of [1.0, 1.6]) red.box(cx + (x0 + x1) / 2, hh, cz + (z0 + z1) / 2, Math.abs(x1 - x0) + 0.2, 0.12, Math.abs(z1 - z0) + 0.2, 0xa01010);
    for (const [x, z] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) gold.box(cx + x, 1, cz + z, 0.4, 2, 0.4, 0xd8b040);
    b.box(cx, 0.1, cz, 18, 0.2, 18, 0x8a7a5a);
    gold.geo(new T.ConeGeometry(2.4, 3.6, 6), cx, 7.2, cz - 34, 1, 1, 1, 0xd8b040); gold.geo(new T.ConeGeometry(2.4, 3.6, 6).rotateX(Math.PI), cx, 3.6, cz - 34, 1, 1, 1, 0xd8b040); red.box(cx, 5.4, cz - 34, 0.6, 0.6, 0.6, 0xff2020);
    for (let k = 0; k < 6; k++) red.box(cx - 30 + k * 12, 0.7, cz + 28, 2, 1.4, 2, 0x7a1010); }
  // chandeliers
  for (const [x, z, y] of [[0, -26, 8.2], [0, -64, 6.4], [102, -90, 6.4], [102, -312, 8.2]]) { gold.cyl(x, y, z, 1.6, 0.3, 0xd8b040, 10); for (let k = 0; k < 8; k++) { const a = k * 0.785; glow.box(x + Math.cos(a) * 1.6, y + 0.4, z + Math.sin(a) * 1.6, 0.2, 0.3, 0.2, 0xffe0a0); } }
  I.done([[0, 7, -26, 0xffd090, 32, 46], [102, 6, -92, 0xffc080, 28, 40], [102, 6, -206, 0xd0d8ff, 24, 46], [102, 7, -316, 0xff9050, 34, 50]]);
}
G.buildPiper = buildPiper; G.buildHourglass = buildHourglass;
const baseEnsure = G.ensureRegion;
G.ensureRegion = function (m) {
  if (m === 'piper' && !ppBuilt) { try { buildPiper(); } catch (e) { console.error('piper', e); } }
  if (m === 'hourglass' && !hgBuilt) { try { buildHourglass(); } catch (e) { console.error('hourglass', e); } }
  return baseEnsure ? baseEnsure(m) : undefined;
};

// ================= quest pickups =================
const PICK = { cs_pail: 1, cs_fuse: 1 };
const baseModel = G.makeModel;
G.makeModel = function (info) {
  if (info.k !== 'o' || !PICK[info.ty]) return baseModel(info);
  const g = new T.Group(), L = (c, e) => new T.MeshLambertMaterial(Object.assign({ color: c }, e ? { emissive: e } : {}));
  if (info.ty === 'cs_pail') {
    const p = new T.Mesh(new T.CylinderGeometry(0.2, 0.18, 0.36, 10), L(0x9a9aa0)); p.position.y = 0.18; g.add(p);
    const h = new T.Mesh(new T.TorusGeometry(0.18, 0.02, 4, 10, Math.PI), L(0x6a6a70)); h.position.y = 0.36; g.add(h); g.userData.h = 0.5;
  } else {
    const f = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.9, 6), L(0xc01818, 0x600808)); f.rotation.z = Math.PI / 2; f.position.y = 0.1; g.add(f);
    const k = new T.Mesh(new T.BoxGeometry(0.22, 0.14, 0.14), L(0x8a6a40)); k.position.set(0.45, 0.1, 0); g.add(k); g.userData.h = 0.4;
  }
  g.userData.obj = true; g.userData.spin = 0;
  return g;
};

// ================= Blackwood, the ogre =================
// a huge heavy man's body with grey-green skin, a black frock coat, red waistcoat, gold watch chain and buttons, a black
// bowler, tusks and a cigar; the server's scale makes him three times a man's height
if (G.humanSpecFromOld) {
  const baseSpec = G.humanSpecFromOld;
  G.humanSpecFromOld = function (o, info) {
    const spec = baseSpec(o, info), def = info && info.k === 'm' && D.MOBS[info.ty];
    if (def && def.ogre) {
      spec.sex = 'm'; spec.look = spec.look.slice(); spec.look[0] = 0; spec.look[9] = 1; spec.look[6] = 3;   // a man, heavy build, a beard
      spec.skinCol = '#7e8c66'; spec.undead = false;
      if (spec.gv.chest) spec.gv.chest = ['frock', '#141010', '#c01818', 'weave', 0];
      spec.gv.legs = ['trousers', '#141010', '#0a0808', 'weave', 0];
      spec.gv.head = ['bowler', '#0e0a0a', '#c01818', 'felt', 0];
      spec.belt = '#d8b040'; spec.kerchief = '#c01818'; spec.ogre = true;
    }
    return spec;
  };
}
if (G.humanModel) {
  const baseHuman = G.humanModel;
  G.humanModel = function (o, info) {
    const root = baseHuman(o, info);
    const def = root && info && info.k === 'm' && D.MOBS[info.ty];
    if (def && def.ogre) {
      const Hs = root.userData.human, bones = Hs && Hs.bones, head = bones && (bones.head || bones.Head), chest = bones && (bones.spine2 || bones.chest || bones.spine || bones.torso);
      const M = (c, e) => new T.MeshLambertMaterial(Object.assign({ color: c }, e ? { emissive: e, emissiveIntensity: 0.6 } : {}));
      if (head) {
        for (const s of [-1, 1]) { const t = new T.Mesh(new T.ConeGeometry(0.035, 0.16, 6), M(0xe8e0c8)); t.position.set(s * 0.06, 0.04, 0.12); t.rotation.x = -0.4; head.add(t); }
        const cig = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 0.16, 6), M(0x5a3a20)); cig.rotation.z = Math.PI / 2; cig.position.set(0.09, 0.0, 0.13); head.add(cig);
        const ember = new T.Mesh(new T.SphereGeometry(0.02, 6, 4), new T.MeshBasicMaterial({ color: 0xff5010 })); ember.position.set(0.17, 0.0, 0.13); head.add(ember);
      }
      if (chest) {
        const chain = new T.Mesh(new T.TorusGeometry(0.09, 0.008, 4, 12, Math.PI), M(0xd8b040, 0x403000)); chain.position.set(0, -0.12, 0.17); chain.rotation.z = Math.PI; chest.add(chain);
        for (let k = 0; k < 3; k++) { const btn = new T.Mesh(new T.SphereGeometry(0.014, 6, 4), M(0xd8b040, 0x403000)); btn.position.set(0, -0.02 - k * 0.07, 0.19); chest.add(btn); }
      }
    }
    return root;
  };
}
})();
