// TOMBSTONE: AMERICANA - 0.69: drawing the Altamaha, Fort King George and Belle Noire. The river's brown water spread
// over its channels and the flooded rice fields, with green rice standing in the squares between the dikes and a
// wooden trunk gate at every field; Darien's frame and brick buildings on Broad Street, the shell streets, the wharf with
// a steamer and timber schooners, rafts of logs at the sawmill and the tabby ruins below town; the plank bridges and the
// raised roads; the Butler Island mill chimney; Fort King George's palisade, cannon and the soldiers' burying ground; the
// Ridge with haint-blue door frames; Belle Noire's burned walls and white columns at the end of an avenue of live oaks hung
// with moss, its row of standing chimneys and the burying ground of the people who were enslaved there, with shells on
// the graves; Lewis Island's great cypress strung with red-tinged webs; slash pine and saw palmetto in the flatwoods;
// cordgrass in the salt marsh. Inside: the fort's parade ground, blockhouse, Lyceum, fever ward, cistern and observatory;
// Belle Noire's flooded field, oak avenue, burned hall, library, counting room, garden maze, attic of iron jars and the
// cellar chapel. One merged mesh per kind, instanced plants, four lights at most in each place.
'use strict';
(() => {
const D = WWD, W = WWW;
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.rx || !G.rx.east || !G.rx.south || !G.rx.georgia || !G.rx.north || !W.AR_TOWN) return;
const T = THREE, { placer, instancer, vcol } = G.rx;
const E = G.rx.east, Sx = G.rx.south, GA = G.rx.georgia, NO = G.rx.north;
const sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
if (G.TEXSETS) G.TEXSETS.altamaha = ['bayougrass', 'blackmud', 'pinestraw', 'shell', 'marsh'];
if (G.TREE_STYLE) G.TREE_STYLE.altamaha = { oak: 'liveoak', lpine: 'slashpine', pine: 'slashpine', elm: 'magnolia' };
if (window.ICONS && ICONS.map && ICONS.map.d_works != null) { if (ICONS.map.d_kinggeorge == null) ICONS.map.d_kinggeorge = ICONS.map.d_works; if (ICONS.map.d_bellenoire == null) ICONS.map.d_bellenoire = ICONS.map.d_works; }
const { Painted, rod, barrel, crate, boat, cannon, STONE } = G.rx.kit;
const map = 'altamaha';
const K = G.rx.kinds = G.rx.kinds || {};
// a timber blockhouse: the upper storey overhangs the lower, with loopholes, and a pyramid roof
K.blockhouse = (F, c) => {
  const { b, r, L, Dp, h } = c, lo = h * 0.5;
  F.box(0, lo / 2, 0, L, lo, Dp, 0x6a5238); F.box(0, lo + (h - lo) / 2, 0, L + 1.6, h - lo, Dp + 1.6, 0x5e4830);
  for (const u of [-L / 3, 0, L / 3]) { F.box(u, lo * 0.6, Dp / 2 + 0.04, 0.3, 0.5, 0.06, 0x141008); F.box(u, lo + (h - lo) * 0.55, Dp / 2 + 0.84, 0.3, 0.5, 0.06, 0x141008); }
  F.box(0, 1.2, Dp / 2 + 0.05, 1.4, 2.4, 0.1, 0x2a1a10);
  const [X, Z] = F.P(0, 0); b.geo(new T.ConeGeometry((L + 2) * 0.72, 3.2, 4), X, F.y + h + 1.6, Z, 1, 1, 1, 0x4a3a2a, Math.PI / 4);
  b.box(X, F.y + h + 4.2, Z, 0.12, 2.4, 0.12, 0x3a3028); b.box(X + 0.6, F.y + h + 4.9, Z, 1.2, 0.8, 0.04, 0xb02018);
};
const fieldK = (x, z) => W.AR_FIELDAT(x, z) === 1 ? 1 : 0;
const pineK = (x, z) => W.AR_PINEK(x, z);
const bankK = (x, z) => sat((8 - W.AR_WATERD(x, z)) / 8);
function arCol(x, z, h, sl, c) {
  let r = 0.36, g = 0.44, b = 0.2; const n = W.noise(x / 22, z / 22) * 0.05; r += n; g += n; b += n * 0.5;
  const p = pineK(x, z); r = r * (1 - p) + 0.5 * p; g = g * (1 - p) + 0.4 * p; b = b * (1 - p) + 0.24 * p;   // pine straw
  const m = W.AR_MARSHK(x, z); r = r * (1 - m) + 0.5 * m; g = g * (1 - m) + 0.5 * m; b = b * (1 - m) + 0.26 * m; // cordgrass
  const k = bankK(x, z); r = r * (1 - k) + 0.3 * k; g = g * (1 - k) + 0.27 * k; b = b * (1 - k) + 0.2 * k;       // river mud
  const f = W.AR_FIELDAT(x, z); if (f === 1) { r = 0.3; g = 0.3; b = 0.2; } else if (f === 2) { r = 0.4; g = 0.42; b = 0.24; }
  for (const st of W.AR_STREETS) if (x > st.x0 && x < st.x1 && z > st.z0 && z < st.z1) { r = 0.62; g = 0.58; b = 0.5; break; }
  for (const [x0, z0, x1, z1, w] of W.AR_CAUSE) if (W.AR_SEGD(x0, z0, x1, z1, x, z) < w - 0.5) { r = 0.6; g = 0.56; b = 0.46; break; }
  c.setRGB(r, g, b);
}
function arSplat(x, z, h, sl, o) {
  let road = 0; for (const st of W.AR_STREETS) if (x > st.x0 - 1 && x < st.x1 + 1 && z > st.z0 - 1 && z < st.z1 + 1) { road = 0.9; break; }
  if (!road) for (const [x0, z0, x1, z1, w] of W.AR_CAUSE) if (W.AR_SEGD(x0, z0, x1, z1, x, z) < w) { road = 0.8; break; }
  const f = W.AR_FIELDAT(x, z), mud = Math.max(bankK(x, z), f === 1 ? 1 : 0), m = Math.max(W.AR_MARSHK(x, z), f === 2 ? 0.5 : 0);
  o[0] = mud * (1 - road); o[1] = pineK(x, z) * (1 - mud) * (1 - road); o[2] = road; o[3] = m * (1 - mud) * (1 - road);
  return 0.95 + W.noise(x / 90, z / 90) * 0.08;
}
// a trunk: the wooden flood gate set in a dike, with its lifting frame
function trunk(b, x, z, ry) { b.box(x, 1.1, z, 1.6, 1.6, 3.4, 0x5a4a34, ry); for (const v of [-1.72, 0, 1.72]) b.box(x, 1.1, z + v, 1.76, 1.76, 0.16, 0x3a2e22, ry); for (const s of [-0.8, 0.8]) b.box(x + s, 2.55, z, 0.22, 2.1, 0.22, 0x4a3a2a, ry); b.box(x, 3.65, z, 2.1, 0.22, 0.3, 0x6a5440, ry); b.cyl(x, 3.0, z, 0.1, 1.4, 0x2a2624, 6); b.box(x, 2.0, z + 1.8, 1.3, 1.3, 0.14, 0x6a5238, ry); }
function buildAltamaha(group, R) {
  const hf = R.height, r = D.rng(1736), WY = W.AR_WATER;
  G.STREETS.altamaha = R.streets; G.SPLAT.altamaha = arSplat; G.ROADS.altamaha = [];
  G.buildTerrainFor(hf, arCol, group, R.buildings, 1e5, map);
  const b = new Painted(), glow = new G.Builder(), red = new G.Builder(), blue = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) E.drawEast(B, b, glow, hf, r, lights, group);
  // the river: one sheet of brown water over the channels, the fields and the sound
  Sx.sheet(group, new T.MeshPhongMaterial({ color: 0x5a5a40, specular: 0x9a9a80, shininess: 60, emissive: 0x0a0a06, transparent: true, opacity: 0.88 }), WY);
  // Darien's wharf, the steamer at the landing and timber schooners loading
  for (let x = 40; x <= 150; x += 2) { b.box(x, WY + 0.9, -20, 2.0, 0.25, 6, 0x6a5a48); if (x % 8 === 0) for (const dz of [-2.6, 2.6]) { b.cyl(x, WY - 0.2, -20 + dz, 0.22, 2.4, 0x3a2e22, 6, 0.17); b.cyl(x, WY + 1.04, -20 + dz, 0.23, 0.08, 0x8a7a58, 6); } }
  for (let k = 0; k < 18; k++) { const x = 44 + k * 6, z = -21.8 + (k % 3) * 0.4; if (k % 3) barrel(b, x, WY + 1.55, z, 0.46, 1.05, k % 2 ? 0x7a5230 : 0x8e6238); else crate(b, x, WY + 1.5, z, 1.0, 0.95, 1.0, 0x8a6a40, k); }
  E.ship(b, 70, -12, 0, WY, 'steamer'); E.ship(b, 126, -10, 0.05, WY); E.ship(b, 210, 2, -0.1, WY);
  NO.logs(group, hf, r, (() => { const o = []; for (let i = 0; i < 40; i++) o.push([-30 + r() * 40, -12 + r() * 8, 0, Math.PI / 2 + (r() - 0.5) * 0.3]); return o; })(), WY);
  for (let i = 0; i < 10; i++) { const x = 140 + (i % 5) * 4, z = -38 + Math.floor(i / 5) * 5, y = hf(x, z), hh = 1 + r() * 1.4; const tone = r() < 0.5 ? 0xc0a070 : 0xa88a5a, nl = Math.round(hh / 0.32); if (!W.blocked(x, z, 1.4, map)) { for (let k = 0; k < nl; k++) b.box(x + (k % 2) * 0.08, y + (k + 0.5) * hh / nl, z + (k % 3 - 1) * 0.1, 2.4, hh / nl - 0.07, 4.6, k % 2 ? tone : 0xd0b080); for (const s of [-1.6, 1.6]) b.box(x, y + hh / 2, z + s, 2.2, hh - 0.1, 0.16, 0x4a3828); } }
  // the tabby ruins below town: broken walls of oyster shell and lime
  for (const [x, z, w, d, hh] of [[-40, -60, 14, 1.2, 3.4], [-40, -46, 1.2, 28, 2.6], [-26, -66, 1.2, 12, 3.0], [-22, -48, 10, 1.2, 1.8], [-14, -58, 1.2, 8, 2.2], [-34, -40, 8, 1.2, 1.4]]) {
    const y = hf(x, z); b.box(x, y + hh / 2, z, w, hh, d, 0xc8bca4); for (let k = 0; k < 3; k++) b.box(x + (r() - 0.5) * w, y + hh + 0.2, z + (r() - 0.5) * d, 0.8, 0.5, 0.8, 0xc0b49c, r());
  }
  // the plank bridges where the roads cross the water
  { const deck = (x0, z0, z1) => { for (let z = z0; z <= z1; z += 2) { b.box(x0, 1.75, z, 6.2, 0.2, 2.0, 0x6a5a44); if (z % 6 === 0) for (const s of [-3, 3]) { b.box(x0 + s, 1.0, z, 0.3, 2.2, 0.3, 0x3a2e22); b.box(x0 + s, 2.4, z, 0.14, 1.1, 0.14, 0x5a4a36); } } for (const s of [-3, 3]) b.box(x0 + s, 2.9, (z0 + z1) / 2, 0.12, 0.12, z1 - z0, 0x5a4a36); };
    for (const [x0, z0, x1, z1] of W.AR_CAUSE) { let a = null; for (let t = 0; t <= 1.0001; t += 0.01) { const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, wet = W.AR_WATERD(x, z) < 4; if (wet && a === null) a = z; if (!wet && a !== null) { deck(x0, a - 4, z + 4); a = null; } } if (a !== null) deck(x0, a - 4, z1); } }
  // trunk gates along the field dikes, and rice standing in the flooded squares
  for (const [x0, z0, x1, z1] of W.AR_FIELDS) { for (let x = x0 + 12; x < x1 - 6; x += 44) { trunk(b, x, z0 + 1.2, 0); trunk(b, x, z1 - 1.2, 0); } }
  // the Butler Island mill chimney
  { const [mx, mz] = W.AR_MILL, y = hf(mx, mz); b.cyl(mx - 4, y + 10, mz + 7, 1.1, 20, 0x8a4a36, 10, 0.8); b.cyl(mx - 4, y + 19.4, mz + 7, 0.98, 0.5, 0x6a362a, 10); b.cyl(mx - 4, y + 20.2, mz + 7, 0.95, 0.4, 0x5a2e24, 10); for (const hh of [6, 12]) b.cyl(mx - 4, y + hh, mz + 7, 1.14 - hh * 0.015, 0.24, 0x6a362a, 10); b.box(mx - 4, y + 0.8, mz + 7, 3, 1.6, 3, 0x7a4230); }
  // Fort King George: an earthwork ring, the palisade, the guns; the soldiers' burying ground
  { const [fx, fz] = W.AR_FORT, y = hf(fx, fz);
    for (let i = 0; i < 64; i++) { const a = i / 64 * 6.283, x = fx + Math.cos(a) * 15, z = fz + Math.sin(a) * 15; if (Math.abs(x - W.AR_DOOR.x) < 3 && z > fz) continue; const hh = 4.0 + r() * 0.6, y0 = hf(x, z); b.cyl(x, y0 + hh / 2, z, 0.3, hh, i % 2 ? 0x5a4630 : 0x6a5238, 5, 0.26); b.cyl(x, y0 + hh + 0.22, z, 0.26, 0.44, 0x9a7a52, 5, 0.02); }
    for (const [dx, dz] of [[-10, 6], [10, 6], [-10, -8], [10, -8]]) { const x = fx + dx, z = fz + dz; cannon(b, x, y, z, dz > 0 ? Math.PI : 0); }
    const [gx, gz] = W.AR_GRAVE; for (let i = 0; i < 24; i++) { const x = gx - 9 + (i % 6) * 3.4 + (r() - 0.5), z = gz - 6 + Math.floor(i / 6) * 3.6, yy = hf(x, z); b.geo(STONE, x, yy - 0.05, z, 1, 0.8 + r() * 0.3, 1, 0xa8a498, (r() - 0.5) * 0.3); } }
  // the Ridge: haint-blue door frames and window frames, the praise house bell
  for (const B of R.buildings) if (Math.hypot(B[0] - W.AR_RIDGE[0], B[1] - W.AR_RIDGE[1]) < 40) {
    const [x, z, w, d, hh, , , face] = B, y = hf(x, z), fx = face === 'e' ? x + w / 2 + 0.06 : face === 'w' ? x - w / 2 - 0.06 : x, fz = face === 's' ? z + d / 2 + 0.06 : face === 'n' ? z - d / 2 - 0.06 : z;
    const across = face === 'e' || face === 'w'; blue.box(fx, y + 1.2, fz, across ? 0.08 : 1.6, 2.6, across ? 1.6 : 0.08, 0x6ab0c8); blue.box(fx, y + 2.6, fz, across ? 0.1 : 2.0, 0.2, across ? 2.0 : 0.1, 0x6ab0c8);
  }
  { const x = W.AR_RIDGE[0] - 4, z = W.AR_RIDGE[1] - 8, y = hf(x, z); b.box(x, y + 7.4, z, 0.2, 1.6, 0.2, 0x3a3028); b.geo(new T.ConeGeometry(0.5, 0.7, 10, 1, true), x, y + 8.4, z, 1, 1, 1, 0xa88a40); }
  // Belle Noire: the burned brick shell, the white columns of the portico, the chimneys; the coven's red silk
  { const H = W.AR_BNHOUSE, cx = (H.x0 + H.x1) / 2, y = hf(cx, H.z0) - 0.2, wl = 0x5a3a2e, burnt = 0x2a2220;
    for (const [x, z, w, d, hh] of [[H.x0 + 0.5, (H.z0 + H.z1) / 2, 1, H.z1 - H.z0, 9], [H.x1 - 0.5, (H.z0 + H.z1) / 2, 1, H.z1 - H.z0, 7.5], [cx, H.z1 - 0.5, H.x1 - H.x0, 1, 6], [cx - 7, H.z0 + 0.5, 10, 1, 8.5], [cx + 8, H.z0 + 0.5, 8, 1, 5]]) {
      b.box(x, y + hh / 2, z, w, hh, d, wl); b.box(x, y + hh - 0.6, z, w + 0.05, 1.2, d + 0.05, burnt); }
    for (let i = 0; i < 6; i++) { const x = H.x0 + 2 + i * (H.x1 - H.x0 - 4) / 5, z = H.z0 - 3.5; b.cyl(x, y + 5, z, 0.55, 10, i === 4 ? 0x8a8078 : 0xd8d4c8, 10); if (i !== 4) b.box(x, y + 10.2, z, 1.4, 0.4, 1.4, 0xd0ccc0); b.box(x, y + 0.75, z, 1.4, 0.5, 1.4, 0xb8b4a8); if (i !== 4) b.cyl(x, y + 9.8, z, 0.55, 0.4, 0xe8e4d8, 10, 0.75); }
    b.box(cx, y + 10.5, H.z0 - 3.5, H.x1 - H.x0, 0.6, 2.2, 0xc8c4b8, 0, 0, 0.06); b.box(cx, y + 0.3, H.z0 - 4, H.x1 - H.x0 + 2, 0.6, 5, 0xb8b4a8);
    for (const dx of [-6, 6]) b.box(cx + dx, y + 7, (H.z0 + H.z1) / 2, 1.6, 14, 1.6, wl);
    for (const dx of [-9, -3, 3, 9]) red.box(cx + dx, y + 7, H.z0 - 2.4, 1.2, 4, 0.06, 0xa01818);
    if (lights.n < 4) { const l = new T.PointLight(0xc04030, 18, 22, 2); l.position.set(cx, y + 5, H.z0 - 6); group.add(l); G.townLights.push(l); lights.n++; } }
  // the row of standing chimneys where the quarters stood, and the people's burying ground with shells on the graves
  for (let i = 0; i < 6; i++) { const x = W.AR_BN[0] - 30 + i * 12, z = W.AR_BN[1] + 22, y = hf(x, z); b.box(x, y + 2.6, z, 1.4, 5.2, 1.2, 0x7a4a36); b.box(x, y + 0.9, z + 0.1, 2.3, 1.8, 1.3, 0x6a3e2e); b.box(x, y + 0.75, z + 0.77, 1.1, 1.2, 0.05, 0x140c08); b.box(x, y + 1.45, z + 0.8, 1.6, 0.2, 0.14, 0x8a8070); b.box(x, y + 5.3, z, 1.66, 0.24, 1.46, 0x5a3428); b.box(x, y + 0.25, z + 1.6, 3.8, 0.5, 3.4, 0x6a5a4a); }
  { const [bx, bz] = W.AR_BURY; for (let i = 0; i < 28; i++) { const x = bx - 10 + (i % 7) * 3.2 + (r() - 0.5), z = bz - 4 + Math.floor(i / 7) * 2.8, y = hf(x, z);
      b.box(x, y + 0.5, z - 0.9, 0.12, 1.0, 0.12, 0x6a5a44, r() * 0.3); b.box(x, y + 0.08, z, 0.9, 0.16, 1.6, 0x4a4030);
      for (let k = 0; k < 5; k++) b.box(x + (r() - 0.5) * 0.8, y + 0.2, z + (r() - 0.5) * 1.4, 0.2, 0.08, 0.16, 0xe8e0d0, r() * 3); } }
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  group.add(red.mesh(new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x801010, emissiveIntensity: 0.5, side: T.DoubleSide })));
  group.add(blue.mesh(new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x102830, emissiveIntensity: 0.4 })));
  const inst = instancer(group), place = placer(r, hf, map), sg = Sx.southGeos();
  // gas lamps on Broad Street
  { const lp = []; for (let x = 30; x <= 166; x += 14) for (const z of [-65.4, -54.6]) lp.push([x, z]); E.lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.8, map) && !W.NPCS.some(n => n.map === map && Math.hypot(n.x - p[0], n.z - p[1]) < 2.5))); }
  const T0 = W.AR_TOWN, near = (p, d) => (x, z) => Math.hypot(x - p[0], z - p[1]) < d;
  const town = (x, z) => (x > T0.x0 - 6 && x < T0.x1 + 6 && z > T0.z0 - 6 && z < T0.z1 + 4) || near(W.AR_RIDGE, 30)(x, z) || near(W.AR_FORT, 20)(x, z) || near(W.AR_CAMP, 20)(x, z) || near(W.AR_GRAVE, 12)(x, z) ||
    near(W.AR_BURY, 14)(x, z) || (x > W.AR_YARD[0] - 4 && x < W.AR_YARD[2] + 4 && z > W.AR_YARD[1] - 4 && z < W.AR_YARD[3] + 4) || (Math.abs(x - W.AR_BN[0]) < 20 && z > W.AR_BN[1] - 30 && z < W.AR_BN[1] + 26) || (x > -50 && x < -6 && z > -70 && z < -36);
  const road = (x, z) => W.AR_CAUSE.some(([x0, z0, x1, z1, w]) => W.AR_SEGD(x0, z0, x1, z1, x, z) < w + 3);
  const dry = (x, z) => !town(x, z) && !road(x, z) && !W.blocked(x, z, 1.6, map) && W.AR_WATERD(x, z) > 4 && !W.AR_FIELDAT(x, z) && hf(x, z) > WY + 0.5;
  // the avenue of live oaks up to Belle Noire
  const avenue = []; for (let z = W.AR_RAIDDOOR.z - 26; z <= W.AR_RAIDDOOR.z - 4; z += 6) for (const dx of [-9, 9]) avenue.push([W.AR_BN[0] + dx, z]);
  Sx.mossTrees(group, hf, r, avenue, 'oak');
  // live oaks with moss on the bluff and the islands; magnolias in town yards; slash pine in the flatwoods
  Sx.mossTrees(group, hf, r, place(300, (x, z) => dry(x, z) && pineK(x, z) < 0.5 && W.AR_MARSHK(x, z) < 0.3 && Math.hypot(x - W.AR_LEWIS[0], z - W.AR_LEWIS[1]) > 50 && !W.contestedAt(map, x, z)), 'oak');
  GA.gaTrees(group, hf, r, place(520, (x, z) => dry(x, z) && pineK(x, z) > 0.3 && r() < 0.9), 'lpine');
  // the old cypress on Lewis Island and along the river banks, standing in the shallows
  const cyp = place(240, (x, z) => { const d = W.AR_WATERD(x, z); return !road(x, z) && !town(x, z) && ((Math.hypot(x - W.AR_LEWIS[0], z - W.AR_LEWIS[1]) < 52 && d > 2) || (d > -1 && d < 5 && x < 40 && r() < 0.5)) && !W.blocked(x, z, 1.5, map) && !W.deepAt(map, x, z); });
  Sx.mossTrees(group, hf, r, cyp, 'cypress');
  // webs strung between the Lewis Island cypress, red with the Widow's silk
  { const wb = new G.Builder(); for (let i = 0; i < 26; i++) { const x = W.AR_LEWIS[0] + (r() - 0.5) * 80, z = W.AR_LEWIS[1] + (r() - 0.5) * 70, y = Math.max(hf(x, z), WY); if (W.deepAt(map, x, z)) continue; wb.box(x, y + 4 + r() * 3, z, 6 + r() * 5, 4 + r() * 3, 0.04, 0xe8d8d8, r() * 3, 0, (r() - 0.5) * 0.4); }
    const wm = wb.mesh(new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.3, side: T.DoubleSide, emissive: 0x401010, depthWrite: false })); group.add(wm); }
  // saw palmetto under the pines and oaks
  inst(sg.palm, vcol(G.windMatFor(0xffffff)), place(1400, (x, z) => dry(x, z) && W.AR_MARSHK(x, z) < 0.3), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.05, p[1]); const s = 0.6 + r() * 0.6; o.scale.set(s, s * 0.8, s); o.rotation.y = r() * 6.28; const v = 0.85 + r() * 0.2; c.setRGB(0.42 * v, 0.52 * v, 0.3 * v); });
  // cordgrass across the salt marsh and along the banks
  inst(sg.cane, G.windMatFor(0xffffff), place(3000, (x, z) => (W.AR_MARSHK(x, z) > 0.4 || (W.AR_WATERD(x, z) > -2 && W.AR_WATERD(x, z) < 3)) && !road(x, z) && !town(x, z) && !W.deepAt(map, x, z)), (o, p, c) => {
    o.position.set(p[0], Math.max(hf(p[0], p[1]), WY - 0.3) - 0.1, p[1]); const s = 0.34 + r() * 0.16; o.scale.set(s * 1.5, s, s * 1.5); o.rotation.y = r() * 6.28; const v = 0.85 + r() * 0.25; c.setRGB(0.6 * v, 0.6 * v, 0.34 * v); });
  // rice in the flooded squares: bright green, standing in rows
  const tuft = new T.ConeGeometry(0.28, 1.0, 5, 1, true); tuft.translate(0, 0.5, 0);
  inst(tuft, G.windMatFor(0xffffff), place(2800, (x, z) => fieldK(x, z) === 1 && (x < 0 || r() < 0.85)), (o, p, c) => { o.position.set(p[0], WY - 0.25, p[1]); const s = 0.7 + r() * 0.5; o.scale.set(s, s * (0.9 + r() * 0.4), s); o.rotation.y = r() * 6.28;
    const old = p[0] < 0, v = 0.85 + r() * 0.25; c.setRGB((old ? 0.5 : 0.36) * v, (old ? 0.5 : 0.62) * v, (old ? 0.28 : 0.2) * v); });
  // grass tufts on the bluff and the islands
  const gt = new T.ConeGeometry(0.3, 0.7, 5, 1, true); gt.translate(0, 0.3, 0);
  inst(gt, G.windMatFor(0xffffff), place(2600, (x, z) => dry(x, z) && pineK(x, z) < 0.6), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.05, p[1]); const s = 0.6 + r() * 0.6; o.scale.set(s, s * (0.8 + r() * 0.5), s); o.rotation.y = r() * 6.28; const v = 0.85 + r() * 0.3; c.setRGB(0.42 * v, 0.52 * v, 0.24 * v); });
  // oyster shell along the marsh creeks and the sound
  inst(new T.DodecahedronGeometry(0.4, 0), new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), place(500, (x, z) => W.AR_MARSHK(x, z) > 0.5 && W.AR_WATERD(x, z) < 6 && !W.deepAt(map, x, z)), (o, p, c) => {
    o.position.set(p[0], Math.max(hf(p[0], p[1]), WY - 0.4) - 0.05, p[1]); const s = 0.6 + r() * 1.2; o.scale.set(s, s * 0.4, s); o.rotation.y = r() * 6.28; const v = 0.8 + r() * 0.2; c.setRGB(0.82 * v, 0.78 * v, 0.7 * v); });
}
G.regionStyles.altamaha = buildAltamaha;

// ================= interiors =================
let kgBuilt = false, bnBuilt = false;
function buildKingGeorge() {
  kgBuilt = true; if (!G.rx.interior) return;
  const rooms = W.KINGGEORGE, I = G.rx.interior('kinggeorge', rooms, { seed: 1721, checker: false, wainscot: null,
    floor: (qi) => qi <= 1 || qi === 5 ? [0.52, 0.46, 0.34] : qi <= 4 ? [0.4, 0.3, 0.2] : [0.62, 0.58, 0.5],
    wall: (qi) => qi <= 5 ? [0.38, 0.3, 0.2] : [0.72, 0.68, 0.58], ceil: (qi) => qi === 1 || qi === 5 ? 12 : qi === 10 ? 11 : 7.5, roof: [0.16, 0.14, 0.12],
    sconce: (qi) => qi >= 2 && qi !== 9 });
  const { b, glow, red, gold, r } = I;
  // the parade ground: palisade posts on the walls, guns on their carriages, a flagstaff with the King's colours, gone ragged
  for (let x = -28; x <= 28; x += 1.2) for (const z of [-43.4]) b.box(x, 3, z, 0.5, 6 + r() * 0.8, 0.5, 0x5a4630);
  for (const [x, z] of [[-24, -20], [24, -20], [-24, -34], [24, -34]]) { b.box(x, 0.5, z, 1.4, 0.8, 1.2, 0x4a3a28); b.geo(new T.CylinderGeometry(0.25, 0.32, 2.4, 8).rotateZ(Math.PI / 2), x + Math.sign(-x) * -1.2, 1.0, z, 1, 1, 1, 0x2a2a2e); }
  b.box(0, 6, -24, 0.25, 12, 0.25, 0x4a3a28); red.box(1.4, 10.6, -24, 2.6, 1.6, 0.05, 0xa01818);
  // the blockhouse inside: loopholes and a ladder; the barracks bunks; the officers' table
  for (let z = -66; z <= -44; z += 4) for (const x of [-13.4, 13.4]) glow.box(x, 2.4, z, 0.1, 0.3, 0.6, 0xe0d8a0);
  for (let x = 30; x <= 66; x += 5) { b.box(x, 0.5, -38, 2.2, 0.4, 3.6, 0x6a5238); b.box(x, 1.6, -38, 2.2, 0.4, 3.6, 0x6a5238); }
  b.box(77, 0.9, -58, 8, 0.2, 3, 0x5a4028); for (const [x, z] of [[73, -60], [81, -60], [73, -56], [81, -56]]) b.box(x, 0.45, z, 0.2, 0.9, 0.2, 0x4a3420);
  // the burying ground: low stones in rows
  for (let i = 0; i < 18; i++) { const x = -66 + (i % 9) * 4.6, z = -36 + Math.floor(i / 9) * 6; b.box(x, 0.45, z, 0.7, 0.9, 0.16, 0x8a867c, (r() - 0.5) * 0.3); }
  // the Lyceum: a round séance table, chairs, candles, a spirit cabinet with its curtain
  { const cx = -75, cz = -112; b.cyl(cx, 0.9, cz, 3.4, 0.16, 0x3a2418, 18); b.cyl(cx, 0.45, cz, 0.4, 0.9, 0x3a2418, 8);
    for (let k = 0; k < 8; k++) { const a = k * 0.785; b.box(cx + Math.cos(a) * 4.4, 0.6, cz + Math.sin(a) * 4.4, 0.9, 1.2, 0.9, 0x2a1a14); glow.box(cx + Math.cos(a) * 2.4, 1.2, cz + Math.sin(a) * 2.4, 0.12, 0.4, 0.12, 0xffe0a0); }
    b.box(-104, 3, -140, 6, 6, 4, 0x1a1218); red.box(-104, 3, -137.9, 5, 5.6, 0.1, 0x5a1a4a);
    for (let k = 0; k < 6; k++) red.box(-108 + k * 12, 4, -148.6, 4, 7, 0.1, 0x3a1030); }
  // the fever ward: cots with yellowed sheets and a basin
  for (let k = 0; k < 10; k++) { const x = -44 + (k % 5) * 14, z = k < 5 ? -146 : -166; b.box(x, 0.5, z, 2.0, 0.4, 3.6, 0x5a4a34); b.box(x, 0.8, z, 1.8, 0.2, 3.2, 0xc8c08a); }
  // the cistern: a round pool of dark red water ringed with stone, webs over it
  { const cx = 50, cz = -192; b.cyl(cx, 0.4, cz, 12.6, 0.8, 0x8a867c, 28); red.cyl(cx, 0.82, cz, 11.6, 0.1, 0x5a0808, 28);
    for (let k = 0; k < 8; k++) { const a = k * 0.785; b.box(cx + Math.cos(a) * 18, 4, cz + Math.sin(a) * 18, 8, 6, 0.04, 0xd8d0d0, -a); } }
  // the observatory: the brass telescope, an orrery, tall mirrors round the walls
  { const cx = 70, cz = -258; gold.geo(new T.CylinderGeometry(0.6, 0.9, 9, 12).rotateX(-0.9), cx, 6, cz - 16, 1, 1, 1, 0xc8a040); gold.box(cx, 2, cz - 12, 1.6, 4, 1.6, 0x8a6a30);
    gold.cyl(cx - 20, 1.6, cz + 10, 0.2, 3.2, 0xc8a040, 8); for (let k = 0; k < 5; k++) { const a = k * 1.256; gold.geo(new T.SphereGeometry(0.3 + k * 0.08, 8, 6), cx - 20 + Math.cos(a) * (1 + k * 0.7), 3.2, cz + 10 + Math.sin(a) * (1 + k * 0.7), 1, 1, 1, k === 2 ? 0x4a8ac8 : 0xc8a040); }
    for (let k = 0; k < 6; k++) { b.box(34 + k * 15, 3.4, -288.6, 3, 6, 0.2, 0x9aa8b8); gold.box(34 + k * 15, 6.6, -288.5, 3.4, 0.4, 0.3, 0xc8a040); } }
  I.done([[0, 9, -26, 0xffe0b0, 26, 46], [-75, 5, -114, 0xb070ff, 24, 40], [50, 5, -192, 0xff4030, 22, 40], [70, 7, -252, 0xa0b0ff, 26, 48]]);
}
function buildBelleNoire() {
  bnBuilt = true; if (!G.rx.interior) return;
  const rooms = W.BELLENOIRE, I = G.rx.interior('bellenoire', rooms, { seed: 1864, checker: false, wainscot: 0x2a1a14,
    floor: (qi) => qi === 1 ? [0.28, 0.26, 0.18] : qi <= 3 || qi === 8 ? [0.32, 0.4, 0.2] : qi >= 11 ? [0.3, 0.26, 0.24] : [0.4, 0.3, 0.22],
    wall: (qi) => qi <= 3 || qi === 8 ? [0.26, 0.32, 0.18] : qi === 4 ? [0.24, 0.18, 0.14] : qi >= 11 ? [0.3, 0.26, 0.24] : [0.42, 0.32, 0.26], ceil: (qi) => qi <= 4 || qi === 8 ? 14 : 8, roof: [0.1, 0.1, 0.12],
    sconce: (qi) => qi >= 5 && qi !== 8 });
  const { b, glow, red, gold, r } = I;
  // the landing and the flooded field: black water standing between the dikes, the old trunk gate
  for (let x = -10; x <= 10; x += 2) b.box(x, 0.12, 6, 2, 0.24, 14, 0x5a4a38);
  red.box(0, 0.06, -37, 78, 0.06, 64, 0x0e0a08);
  for (const z of [-24, -50]) b.box(0, 0.4, z, 80, 0.8, 3, 0x3a3a24); for (const x of [-20, 20]) b.box(x, 0.4, -37, 3, 0.8, 64, 0x3a3a24);
  b.box(0, 1.6, -66, 4, 3.2, 3, 0x4a3a28); b.box(0, 4, -66, 0.3, 3, 0.3, 0x3a2a1a);
  // the avenue: live oak trunks with moss hanging down
  for (let z = -124; z <= -70; z += 9) for (const x of [-8, 8]) { b.cyl(x, 5, z, 1.0, 10, 0x4a3e32, 8, 1.3); b.geo(new T.IcosahedronGeometry(1, 0), x * 0.6, 11.5, z, 7, 2.6, 6, 0x2e3a22); for (let k = 0; k < 4; k++) b.box(x * 0.7 + (r() - 0.5) * 6, 8.4, z + (r() - 0.5) * 6, 0.3, 4, 0.3, 0x8a8a78); }
  // the portico: white columns, one fallen; the great hall burned black, fallen beams
  for (let k = 0; k < 6; k++) { const x = -30 + k * 12; if (k === 4) b.geo(new T.CylinderGeometry(0.9, 0.9, 12, 10).rotateZ(Math.PI / 2), x - 4, 0.9, -150, 1, 1, 1, 0x9a948a); else b.cyl(x, 6.5, -164, 0.9, 13, 0xd8d4c8, 10); }
  for (let k = 0; k < 5; k++) b.box(-14 + k * 7, 0.4, -186 - k * 4, 0.6, 0.6, 14, 0x1a1410, r() * 3);
  // the library: shelves of burnt law books and the judge's bench
  for (let z = -210; z <= -184; z += 6) b.box(-88.6, 3.2, z, 0.8, 6.4, 5, 0x3a2418);
  b.box(-66, 1.4, -210, 12, 2.8, 2, 0x2a1810); b.box(-66, 3.6, -211, 2.6, 1.6, 0.8, 0x2a1810);
  // the counting room: clerks' desks, ledgers, rice barrels
  for (let k = 0; k < 4; k++) { b.box(34 + k * 12, 1.0, -190, 3, 2, 1.6, 0x4a3020); gold.box(34 + k * 12, 2.1, -190, 1, 0.2, 0.8, 0x7a5a30); }
  for (let k = 0; k < 10; k++) b.cyl(28 + (k % 5) * 3, 0.9, -208 + Math.floor(k / 5) * 3, 1.0, 1.8, 0x7a5a3a, 10);
  // the garden: a hedge maze and the kennels
  for (let k = 0; k < 7; k++) { const z = -256 - k * 9; b.box(k % 2 ? -20 : 20, 1.6, z, 100, 3.2, 1.6, 0x24321a); }
  for (let k = 0; k < 6; k++) { const x = -72 + k * 6; for (let s = 0; s < 4; s++) b.box(x - 2 + s * 1.3, 1.4, -316, 0.12, 2.8, 0.12, 0x2a2a2e); b.box(x, 2.8, -316, 5, 0.12, 0.12, 0x2a2a2e); }
  // the attic: the great iron-banded jars, faintly lit from inside, mirrors, the Seer's crystal on its table
  { for (let k = 0; k < 10; k++) { const x = 48 + (k % 5) * 16, z = k < 5 ? -362 : -414; b.cyl(x, 1.8, z, 1.5, 3.6, 0x2a2a2e, 12); for (const yy of [0.6, 1.8, 3.0]) gold.cyl(x, yy, z, 1.56, 0.18, 0x5a5a60, 12); glow.cyl(x, 3.65, z, 1.0, 0.06, 0x80b0ff, 12); }
    b.cyl(80, 0.9, -392, 1.6, 0.14, 0x2a1810, 12); glow.geo(new T.SphereGeometry(0.6, 12, 8), 80, 1.6, -392, 1, 1, 1, 0xc0a0ff);
    for (let k = 0; k < 4; k++) b.box(118.6, 3, -400 + k * 10, 0.2, 5, 3, 0x9aa8b8); }
  // the cellar chapel: the altar, black candles, red silk hanging from the vault, the coven's cauldron
  { const cx = -100, cz = -412; b.box(cx, 1, cz - 20, 10, 2, 3, 0x1a1414); red.box(cx, 2.05, cz - 20, 10.4, 0.1, 3.4, 0x7a1010);
    for (let k = 0; k < 9; k++) { b.cyl(cx - 8 + k * 2, 2.6, cz - 20, 0.12, 1.0, 0x0a0a0a, 6); glow.box(cx - 8 + k * 2, 3.2, cz - 20, 0.1, 0.2, 0.1, 0xffa040); }
    b.cyl(cx, 1.0, cz + 6, 2.4, 2.0, 0x1a1a1a, 14); red.cyl(cx, 2.02, cz + 6, 2.1, 0.06, 0x8a2a8a, 14);
    for (let k = 0; k < 10; k++) red.box(cx - 45 + k * 10, 5.5, cz - (k % 2) * 20, 1.2, 5, 0.06, 0xa01818);
    for (let k = 0; k < 12; k++) b.box(cx - 30 + (k % 6) * 12, 0.5, cz + 22 + Math.floor(k / 6) * 6, 6, 1.0, 1.4, 0x2a1a14); }
  I.done([[0, 8, -34, 0x9ab0ff, 22, 50], [0, 7, -190, 0xff9050, 24, 44], [80, 6, -390, 0xa0b0ff, 26, 50], [-100, 6, -410, 0xff4030, 30, 54]]);
}
G.buildKingGeorge = buildKingGeorge; G.buildBelleNoire = buildBelleNoire;
const baseEnsure = G.ensureRegion;
G.ensureRegion = function (m) {
  if (m === 'kinggeorge' && !kgBuilt) { try { buildKingGeorge(); } catch (e) { console.error('kinggeorge', e); } }
  if (m === 'bellenoire' && !bnBuilt) { try { buildBelleNoire(); } catch (e) { console.error('bellenoire', e); } }
  return baseEnsure ? baseEnsure(m) : undefined;
};

// ================= quest pickups =================
const PICK = { ar_plug: 1, ar_pin: 1 };
const baseModel = G.makeModel;
G.makeModel = function (info) {
  if (info.k !== 'o' || !PICK[info.ty]) return baseModel(info);
  const g = new T.Group(), L = (c, e) => new T.MeshLambertMaterial(Object.assign({ color: c }, e ? { emissive: e } : {}));
  if (info.ty === 'ar_plug') {
    const w = new T.Mesh(new T.IcosahedronGeometry(0.22, 0), L(0xc01818, 0x500808)); w.position.y = 0.2; w.scale.set(1.2, 0.8, 1); g.add(w);
    for (let k = 0; k < 3; k++) { const t = new T.Mesh(new T.BoxGeometry(0.02, 0.5, 0.02), L(0xd02020, 0x500808)); t.position.set((k - 1) * 0.1, 0.32, 0.08); t.rotation.z = (k - 1) * 0.5; g.add(t); }
    g.userData.h = 0.5;
  } else {
    const p = new T.Mesh(new T.CylinderGeometry(0.06, 0.08, 0.9, 8), L(0x7a5a38)); p.rotation.z = Math.PI / 2; p.position.y = 0.08; g.add(p);
    const hd = new T.Mesh(new T.CylinderGeometry(0.11, 0.11, 0.08, 8), L(0x6a4a2a)); hd.rotation.z = Math.PI / 2; hd.position.set(0.46, 0.08, 0); g.add(hd); g.userData.h = 0.3;
  }
  g.userData.obj = true; g.userData.spin = 0;
  return g;
};
})();
