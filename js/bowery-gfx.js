// SUNDOWN REACH - 0.44: drawing the Bowery Below. A cavern under lower Manhattan: a rock roof hung with drip-stone, the
// cavern walls, rock spurs and pillars holding the city up; daylight falling through the Bowery sidewalk gratings into
// Grating Town, a shanty town of planks and lanterns; Mr. Beach's pneumatic car at its tunnel; the Canal Street Sewer
// between brick walls, crossed on brick bridges; the Collect, black and still, with rotten pilings at its edge; the Rat
// Pit's plank ring; the Whyos' brick vaults; the Tombs' broken floor; the Caisson Camp under its timber shoring, the air-lock
// shaft going up to the river; the bridge caisson's timber bottom hanging through the roof at the breach; and pale
// fungus glowing along the walls. Same budget as the other zones: one merged mesh for the buildings, one for the glowing
// lights, instanced rock and fungus, at most four lights.
'use strict';
(() => {
const D = WWD, W = WWW;
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.rx || !G.rx.east || !G.rx.south) return;
const T = THREE, { placer, instancer, vcol } = G.rx;
const E = G.rx.east, Sx = G.rx.south, { GABLE, lamps, rails, IRON } = E;
const sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const { Painted, tbox, rod, barrel, crate, wheel } = G.rx.kit;
const TX = G.TEXSETS; if (TX) TX.bowery = ['mud', 'granite', 'ash', 'road', 'cobble'];

const rockK = (x, z) => { let k = W.BW_WALLK(x, z); for (const r of W.BW_ROCKS) k = Math.max(k, sat(1.25 - Math.hypot(x - r[0], z - r[1]) / r[2])); return k; };
const pitK = (x, z) => sat((W.BW_PIT[2] - 4 - Math.hypot(x - W.BW_PIT[0], z - W.BW_PIT[1])) / 4);
const shoreK = (x, z) => sat(1 - Math.abs(Math.hypot(x - W.BW_COLLECT[0], z - W.BW_COLLECT[1]) - W.BW_COLLECT[2] - 4) / 14);
const hubK = (x, z) => Math.max(sat(1.6 - Math.hypot(x + 60, z + 235) / 44), sat(1.6 - Math.hypot(x - 220, z - 110) / 36));
function bwCol(x, z, h, sl, c) {
  let r = 0.27, g = 0.24, b = 0.2; const n = W.noise(x / 18, z / 18) * 0.05; r += n; g += n; b += n;
  const k = rockK(x, z); r = r * (1 - k) + 0.36 * k; g = g * (1 - k) + 0.34 * k; b = b * (1 - k) + 0.32 * k;
  const s = shoreK(x, z); r = r * (1 - s) + 0.2 * s; g = g * (1 - s) + 0.2 * s; b = b * (1 - s) + 0.14 * s;
  const p = pitK(x, z); r = r * (1 - p) + 0.52 * p; g = g * (1 - p) + 0.44 * p; b = b * (1 - p) + 0.32 * p;
  const hb = hubK(x, z); r = r * (1 - hb) + 0.4 * hb; g = g * (1 - hb) + 0.34 * hb; b = b * (1 - hb) + 0.26 * hb;
  for (const st of G.STREETS.bowery || []) if (x > st.x0 && x < st.x1 && z > st.z0 && z < st.z1) { r = 0.42; g = 0.38; b = 0.33; break; }
  c.setRGB(r, g, b);
}
function bwSplat(x, z, h, sl, o) {
  let road = 0; for (const st of G.STREETS.bowery) if (x > st.x0 - 1 && x < st.x1 + 1 && z > st.z0 - 1 && z < st.z1 + 1) { road = 0.9; break; }
  o[0] = sat(rockK(x, z) * 1.2) * (1 - road); o[1] = sat(shoreK(x, z) + pitK(x, z) * 0.6) * (1 - road); o[2] = road; o[3] = sat(hubK(x, z)) * 0.7 * (1 - road);
  return 0.9 + W.noise(x / 60, z / 60) * 0.1;
}
function buildBowery(group, R) {
  const hf = R.height, r = D.rng(1874), map = 'bowery', WY = W.BW_WATER, CEIL = W.BW_CEIL, cx = W.BW_CANAL, PIT = W.BW_PIT, CO = W.BW_COLLECT;
  G.STREETS.bowery = R.streets; G.SPLAT.bowery = bwSplat; G.ROADS.bowery = [];
  G.buildTerrainFor(hf, bwCol, group, R.buildings, 1e5, map);
  const b = new Painted(), glow = new G.Builder(), beams = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) E.drawEast(B, b, glow, hf, r, lights, group);
  // black water in the sewer and the Collect
  Sx.sheet(group, new T.MeshPhongMaterial({ color: 0x141a14, specular: 0x506050, shininess: 90, emissive: 0x040604, transparent: true, opacity: 0.95 }), WY);
  // the roof of the cavern
  { const g = new T.PlaneGeometry(720, 720, 1, 1).rotateX(Math.PI / 2); const m = new T.Mesh(g, new T.MeshLambertMaterial({ color: 0x2a2622 })); m.position.y = CEIL; m.receiveShadow = false; m.castShadow = false; group.add(m); }
  // pillars holding up the city, and the rock spurs meeting the roof
  for (const [x, z] of W.BW_PILLARS) { const y = hf(x, z); b.cyl(x, (y + CEIL) / 2, z, 2.2, CEIL - y + 1, 0x4a4440, 8, 3.2); b.cyl(x, y + 0.6, z, 3.4, 1.2, 0x3a3430, 8); }
  for (const [x, z, rr] of W.BW_ROCKS) b.cyl(x, CEIL - 3, z, rr * 0.55, 7, 0x3e3a36, 9, rr * 0.75);
  // daylight through the Bowery sidewalk gratings into Grating Town, and two more holes in the street above
  for (const [x, z, w2] of [[-60, -235, 10], [-30, -250, 6], [-90, -220, 6], [0, -120, 5], [-160, 40, 5], [220, 100, 6]]) {
    for (let k = -2; k <= 2; k++) glow.box(x + k * w2 / 5, CEIL - 0.1, z, 0.3, 0.2, w2, 0xfff4d0);
    beams.cyl(x, (CEIL + hf(x, z)) / 2, z, w2 * 0.38, CEIL - hf(x, z), 0xb8a888, 10, w2 * 0.55);
  }
  // the Canal Street Sewer: brick walls, and a brick bridge at each crossing
  for (let z = -296; z <= 296; z += 6) { if (W.BW_BRIDGES.some(q => Math.abs(q - z) < 7)) continue; for (const s of [-1, 1]) { const x = cx(z) + s * 7.6; b.box(x, (WY - 2 + 1.9) / 2, z, 1.2, 3.9, 6.1, 0x5a3a2a); } }
  for (const bz of W.BW_BRIDGES) { const x = cx(bz), y = 1.7; b.box(x, y, bz, 20, 0.6, 8.6, 0x6a4a36); for (const s of [-1, 1]) b.box(x, y + 0.7, bz + s * 4.1, 20, 0.9, 0.4, 0x5a3a2a); b.box(x, WY - 0.6, bz, 2, 3, 8, 0x5a3a2a); }
  // Mr. Beach's pneumatic railway: the round tunnel, the great fan, the car at the platform
  { const x = -60, z = -292, y = hf(x, -280);
    const ring = new T.TorusGeometry(4, 0.8, 6, 16); b.geo(ring, x, y + 4, z, 1, 1, 1, 0x5a3a2a); b.box(x, y + 4, z - 0.4, 7, 7, 0.2, 0x0a0806);
    const cyl = new T.CylinderGeometry(1, 1, 1, 14).rotateX(Math.PI / 2); b.geo(cyl, x + 7, y + 1.9, -282, 1.7, 1.7, 9, 0x7a2a22); for (let k = 0; k < 4; k++) glow.box(x + 8.7, y + 2.2, -285.6 + k * 2.2, 0.06, 0.7, 1.2, 0xffe0a0);
    b.cyl(x - 12, y + 3, -288, 3, 0.8, 0x3a3a3a, 12); for (let k = 0; k < 6; k++) b.box(x - 12, y + 3, -288, 0.2, 5.4, 0.7, 0x5a5a5a, k * Math.PI / 6); rails(b, hf, [[x + 7, -292], [x + 7, -276]], 1.5); }
  // Grating Town: lanterns on poles, laundry lines, barrels, crates
  for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 14 + r() * 40, x = -60 + Math.cos(a) * d, z = -235 + Math.sin(a) * d * 0.8; if (W.blocked(x, z, 1.5, map)) continue; const y = hf(x, z), k = r();
    if (k < 0.3) { tbox(b, x, y + 1.6, z, 0.16, 3.2, 0.16, 0x5a4430, 0, 0, 0.04); b.box(x + 0.18, y + 3.22, z, 0.5, 0.09, 0.09, 0x3a2e22); glow.box(x + 0.34, y + 2.9, z, 0.3, 0.42, 0.3, 0xffb050); b.box(x + 0.34, y + 3.15, z, 0.42, 0.09, 0.42, 0x26242a); b.box(x + 0.34, y + 2.66, z, 0.38, 0.07, 0.38, 0x26242a); }
    else if (k < 0.6) barrel(b, x, y + 0.55, z, 0.47, 1.1, 0x6e4a2c); else crate(b, x, y + 0.45, z, 0.9, 0.9, 0.9, 0x8a6c46, r()); }
  for (const [x0, z0, x1, z1] of [[-102, -226, -78, -226], [-42, -226, -18, -226], [-102, -212, -78, -212]]) { const y = hf(x0, z0) + 3.6; b.box((x0 + x1) / 2, y, (z0 + z1) / 2, x1 - x0, 0.04, 0.04, 0x8a8070); for (let t = 0; t < 5; t++) b.box(x0 + 3 + t * 4.5, y - 0.6, z0, 1.2, 1.1, 0.05, [0xd8d0c0, 0x8a4a3a, 0x6a7a9a][t % 3]); }
  // the Rat Pit: a plank ring, benches stepped up around it, lanterns on the posts
  { const n = 40; for (let i = 0; i < n; i++) { const a = i / n * 6.28, rr2 = PIT[2] - 6, x = PIT[0] + Math.cos(a) * rr2, z = PIT[1] + Math.sin(a) * rr2, y = hf(x, z); b.box(x, y + 0.6, z, 0.2, 1.2, rr2 * 6.28 / n + 0.1, 0x6a5038, -a);
      if (i % 5 === 0) { b.box(x, y + 1.6, z, 0.2, 3.2, 0.2, 0x4a3a28); glow.box(x, y + 3.3, z, 0.4, 0.5, 0.4, 0xffa040); }
      for (const [dd, hh] of [[3, 0.6], [5.5, 1.3]]) { const bx = PIT[0] + Math.cos(a) * (rr2 + dd), bz = PIT[1] + Math.sin(a) * (rr2 + dd); b.box(bx, hf(bx, bz) + hh, bz, 1.2, 0.25, rr2 * 6.28 / n + 0.5, 0x5a4430, -a); if (i % 2 === 0) b.box(bx, hf(bx, bz) + hh / 2, bz, 0.2, hh, 0.2, 0x3a2e22, -a); }
      b.box(x, y + 1.24, z, 0.34, 0.1, rr2 * 6.28 / n + 0.12, 0x8a6a44, -a); } }
  // the Collect: rotten pilings of the old fill and a sunken skiff
  for (let i = 0; i < 40; i++) { const a = r() * 6.28, d = CO[2] - 10 + r() * 16, x = CO[0] + Math.cos(a) * d, z = CO[1] + Math.sin(a) * d, y = Math.max(hf(x, z), WY - 1); const hh = 2 + r() * 2; b.cyl(x, y + 1, z, 0.27, hh, 0x3a3428, 6, 0.16); b.cyl(x, y + 0.55, z, 0.31, 0.16, 0x4a6a40, 6); }
  Sx.pirogue(b, CO[0] + 40, CO[1] + 30, WY - 0.2, 1.1, 0x3a3020);
  // the Whyo Warren: brick vault arches in rows, gang lanterns
  for (let k = 0; k < 6; k++) { const x = -286 + k * 12, z = 116; for (const s of [-1, 1]) b.box(x + s * 4, hf(x, z) + 3, z, 1.2, 6, 10, 0x5a3a2a); b.box(x, hf(x, z) + 6.4, z, 9.2, 1.2, 10, 0x5a3a2a); glow.box(x, hf(x, z) + 5.2, z + 4, 0.35, 0.45, 0.35, 0xff6030); }
  // the Tombs' broken floor: slabs fallen into the cavern
  for (let i = 0; i < 18; i++) { const x = 110 + (r() - 0.5) * 50, z = -140 + (r() - 0.5) * 40; if (W.blocked(x, z, 2, map)) continue; b.box(x, hf(x, z) + 0.4, z, 2 + r() * 3, 0.6, 2 + r() * 3, 0x8a8478, r() * 3, (r() - 0.5) * 0.6, (r() - 0.5) * 0.6); }
  // the Caisson Camp: timber shoring overhead, the air-lock shaft up to the river, pumps and air pipes
  for (let x = 180; x <= 262; x += 14) { b.box(x, CEIL - 6, 110, 1, 1, 70, 0x5a4430); b.box(x, (CEIL - 6 + hf(x, 74)) / 2, 74, 1, CEIL - 6 - hf(x, 74), 1, 0x5a4430); b.box(x, (CEIL - 6 + hf(x, 146)) / 2, 146, 1, CEIL - 6 - hf(x, 146), 1, 0x5a4430); }
  { const x = 262, z = 140, y = hf(x, z); b.cyl(x, (y + CEIL) / 2, z, 2.4, CEIL - y, 0x4a4a50, 12); b.box(x - 2.5, y + 1.4, z, 0.2, 2.8, 1.6, 0x2a2a2a); glow.box(x - 2.6, y + 3.2, z, 0.1, 0.4, 0.4, 0xff4020);
    for (let k = 0; k < 3; k++) { b.cyl(250 - k * 6, y + 1, 152, 1.1, 2, 0x5a5a60, 10); glow.box(250 - k * 6, y + 0.5, 153.2, 0.6, 0.3, 0.1, 0xff6020); }
    b.box(230, CEIL - 7.5, 150, 60, 0.4, 0.4, IRON); b.box(262, CEIL - 7.5, 120, 0.4, 0.4, 60, IRON); }
  // the caisson's timber bottom hanging through the roof at the breach, granite blocks fallen with it, the river dripping in
  { const x = 276, z = 10; b.box(x, CEIL - 3, z, 42, 9, 34, 0x4a3a28); for (let k = -3; k <= 3; k++) b.box(x + k * 6, CEIL - 8, z, 0.8, 1.6, 34, 0x3a2a1a);
    for (let i = 0; i < 9; i++) { const bx = x - 24 + r() * 30, bz = z - 18 + r() * 36; if (W.blocked(bx, bz, 2, map)) continue; b.box(bx, hf(bx, bz) + 1, bz, 2.4, 2, 3.4, 0x9a9690, r() * 3, (r() - 0.5) * 0.5, 0); }
    for (let i = 0; i < 14; i++) beams.box(x - 20 + r() * 40, (CEIL - 7 + hf(x, z)) / 2, z - 16 + r() * 32, 0.12, CEIL - 7 - hf(x, z), 0.12, 0x6a9ac8); }
  // the crimps' chutes from Water Street, and the hand pumper in the old engine house
  for (const [x, z] of [[160, 216], [182, 222], [168, 250]]) b.box(x, CEIL - 9, z, 2.4, 18, 2.4, 0x5a4430, 0, 0.35, 0.2);
  { const x = 0, z = 172, y = hf(x, z); b.box(x, y + 1.3, z, 2.2, 1.4, 5, 0x8a2a22); for (const [dx, dz] of [[-1.3, -1.6], [1.3, -1.6], [-1.3, 1.6], [1.3, 1.6]]) wheel(b, x + dx, y + 0.82, z + dz, 0.82, 0, 0x8a2a20); b.cyl(x, y + 2.6, z - 1, 0.45, 1.6, 0xc8a040, 8, 0.2); b.cyl(x, y + 3.5, z - 1, 0.28, 0.4, 0xc8a040, 8);
    for (const s of [-1, 1]) { b.box(x + s * 1.5, y + 2.5, z + 0.6, 0.14, 0.14, 4.4, 0x5a3a24); for (const t of [-1.2, 2.4]) b.box(x + s * 1.3, y + 2.2, z + t, 0.5, 0.1, 0.1, 0x26242a); } b.box(x, y + 2.3, z + 1.2, 0.3, 0.9, 0.3, 0x26242a); b.box(x, y + 2.75, z + 1.2, 3.2, 0.18, 0.18, 0x5a3a24); b.box(x, y + 2.05, z, 2.35, 0.14, 5.15, 0xc8a040); }
  // Tammany Vaults: iron safes, some burst open
  for (let i = 0; i < 8; i++) { const x = -236 + (i % 4) * 8, z = -232 + Math.floor(i / 4) * 6, y = hf(x, z); const a = r() * 0.3, fx = Math.sin(a), fz = Math.cos(a); b.box(x, y + 1.08, z, 2, 1.85, 1.6, 0x2a2a2e, a); b.box(x, y + 2.06, z, 2.14, 0.14, 1.74, 0x46464c, a); for (const s of [-0.8, 0.8]) for (const t of [-0.6, 0.6]) b.box(x + s * fz + t * fx, y + 0.1, z - s * fx + t * fz, 0.26, 0.2, 0.26, 0x1a1a1c, a);
    if (i % 3 === 0) glow.box(x + fx * 0.82, y + 1.08, z + fz * 0.82, 1.2, 1.2, 0.06, 0xd0a030, a); else { b.box(x + fx * 0.82, y + 1.08, z + fz * 0.82, 1.6, 1.45, 0.08, 0x3a3a42, a); b.box(x + fx * 0.9, y + 1.15, z + fz * 0.9, 0.34, 0.34, 0.08, 0xb8893a, a); b.box(x + fx * 0.9 + 0.4 * fz, y + 1.0, z + fz * 0.9 - 0.4 * fx, 0.1, 0.5, 0.08, 0xb8893a, a); } }
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  group.add(beams.mesh(new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.12, depthWrite: false, blending: T.AdditiveBlending, fog: false })));
  const inst = instancer(group);
  const lp = []; for (let x = -104; x <= -16; x += 14) for (const z of [-225.5, -214.5]) lp.push([x, z]); for (let x = 186; x <= 254; x += 14) for (const z of [104.5, 115.5]) lp.push([x, z]);
  lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.8, map) && !W.NPCS.some(n => n.map === map && Math.hypot(n.x - p[0], n.z - p[1]) < 2.5)));
  const place = placer(r, hf, map), hub = (x, z) => Math.hypot(x + 60, z + 235) < 62 || Math.hypot(x - 220, z - 110) < 50 || Math.hypot(x - PIT[0], z - PIT[1]) < PIT[2] + 8 || Math.hypot(x + 60, z - 26) < 14;
  const dryFloor = (x, z) => hf(x, z) > WY + 0.6 && !hub(x, z) && Math.abs(x - cx(z)) > 12 && W.BW_WALLK(x, z) < 0.2;
  // drip-stone hanging from the roof, and growing up to meet it
  inst(new T.ConeGeometry(1, 1, 6).rotateX(Math.PI), new T.MeshLambertMaterial({ color: 0xffffff }), (() => { const o = []; for (let i = 0; i < 520; i++) o.push([(r() - 0.5) * 620, (r() - 0.5) * 620]); return o; })(), (o, p, c) => { const s = 0.8 + r() * 2.2, L = 2 + r() * 7; o.position.set(p[0], CEIL - L / 2, p[1]); o.scale.set(s, L, s); o.rotation.y = r() * 6; const v = 0.7 + r() * 0.3; c.setRGB(0.4 * v, 0.37 * v, 0.33 * v); });
  inst(new T.ConeGeometry(1, 1, 6), new T.MeshLambertMaterial({ color: 0xffffff }), place(260, (x, z) => dryFloor(x, z) && !W.blocked(x, z, 2, map)), (o, p, c) => { const s = 0.6 + r() * 1.6, L = 1.5 + r() * 5; o.position.set(p[0], hf(p[0], p[1]) + L / 2 - 0.2, p[1]); o.scale.set(s, L, s); const v = 0.7 + r() * 0.3; c.setRGB(0.42 * v, 0.39 * v, 0.34 * v); }, true);
  // rubble and fallen fill
  inst(new T.DodecahedronGeometry(1, 0), new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), place(520, (x, z) => dryFloor(x, z) && !W.blocked(x, z, 1.5, map)), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.3, p[1]); const s = 0.4 + r() * 1.2; o.scale.set(s * (0.8 + r()), s * 0.5, s); o.rotation.set(r(), r() * 6.28, r() * 0.4); const f = r(); if (f < 0.6) c.setRGB(0.34, 0.31, 0.27); else c.setRGB(0.42, 0.26, 0.2); }, true);
  // pale fungus glowing along the walls and round the Collect
  const fungus = place(900, (x, z) => (W.BW_WALLK(x, z) > 0.02 && W.BW_WALLK(x, z) < 0.35) || (shoreK(x, z) > 0.4 && hf(x, z) > WY - 0.1) || (rockK(x, z) > 0.1 && rockK(x, z) < 0.5));
  inst(new T.IcosahedronGeometry(0.35, 0), new T.MeshLambertMaterial({ color: 0xffffff, emissive: 0x3a6a50, emissiveIntensity: 1 }), fungus, (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) + 0.1, p[1]); const s = 0.5 + r() * 1.4; o.scale.set(s, s * 0.6, s); const t = r(); if (t < 0.6) c.setRGB(0.5, 0.95, 0.7); else c.setRGB(0.55, 0.75, 1.0); });
  // dead reeds on the Collect shelf
  inst(Sx.southGeos().cane, G.windMatFor(0xffffff), place(700, (x, z) => shoreK(x, z) > 0.3 && hf(x, z) > WY - 0.4), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.3 + r() * 0.15; o.scale.set(s * 1.3, s, s * 1.3); o.rotation.y = r() * 6.28; c.setRGB(0.4, 0.38, 0.3); }, true);
}

G.regionStyles.bowery = buildBowery;

// ---------------- quest pickups ----------------
const PICK = { ballotbox: 1, wirespool: 1 };
const baseModel = G.makeModel;
G.makeModel = function (info) {
  if (info.k !== 'o' || !PICK[info.ty]) return baseModel(info);
  const g = new T.Group(), L = (c, e) => new T.MeshLambertMaterial(Object.assign({ color: c }, e ? { emissive: e } : {}));
  if (info.ty === 'ballotbox') { const bx = new T.Mesh(new T.BoxGeometry(0.6, 0.5, 0.45), L(0x6a4a2a)); bx.position.y = 0.25; g.add(bx); const lid = new T.Mesh(new T.BoxGeometry(0.64, 0.06, 0.49), L(0x4a3018)); lid.position.y = 0.53; g.add(lid); const pp = new T.Mesh(new T.BoxGeometry(0.3, 0.12, 0.02), L(0xf0e8d0)); pp.position.set(0, 0.62, 0); pp.rotation.z = 0.3; g.add(pp); g.userData.h = 0.8; }
  else { const sp = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.4, 12).rotateZ(Math.PI / 2), L(0x5a4430)); sp.position.y = 0.33; g.add(sp); const wire = new T.Mesh(new T.CylinderGeometry(0.26, 0.26, 0.32, 12).rotateZ(Math.PI / 2), L(0x9a9aa4, 0x101014)); wire.position.y = 0.33; wire.scale.set(1, 1.08, 1.08); g.add(wire); g.userData.h = 0.7; }
  g.userData.obj = true; g.userData.spin = 0;
  return g;
};
})();
