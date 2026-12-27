// SUNDOWN REACH - 0.48: drawing the Delta Ruins. The Mississippi, brown and fast between its natural levees, splitting at
// the Head of Passes into three passes that run out through the marsh to a blue-green Gulf; roseau cane and cordgrass in
// the marsh, live oaks and orange groves on the levees, cypress and willow along the edges; Pointe a la Hache with its
// courthouse, church and the west-bank railroad; the flatboats lashed across the river at the ferry; the crevasse, where
// the levee broke and the flood left wreckage in the mud; the columns of the drowned Belair house; oyster luggers and
// shell piles at the landing; the Isleno camp with its fur racks and pirogues; Fort Jackson and Fort St. Philip facing each
// other across a chain of old hulks; Pilottown and the Head of Passes light; the mudlumps; Mr. Eads's willow-and-stone
// jetties at South Pass; the burnt-out Belle of the Balize; and the old Balize, sinking into the marsh at the river mouth.
// Same budget as the other zones: one merged mesh for the buildings, one for the glowing windows, instanced plants,
// at most four lights.
'use strict';
(() => {
const D = WWD, W = WWW;
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.rx || !G.rx.east || !G.rx.south || !G.rx.georgia || !G.rx.north) return;
const T = THREE, { placer, instancer, vcol } = G.rx;
const E = G.rx.east, Sx = G.rx.south, GA = G.rx.georgia, { CONE8, lamps, ribbon, ship, rails, IRON } = E;
const sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const TX = G.TEXSETS; if (TX) TX.delta = ['mud', 'grass', 'leaf', 'road', 'sand'];

const chanD = (x, z) => Math.min(W.DR_RIVERD(x, z) - W.DR_RW, W.DR_PASSAT(x, z)[0] - W.DR_PW);   // from the nearest channel bank
const beachK = (x, z) => { const g = W.DR_GULF(x); return sat((z - (g - 22)) / 12) * sat((g + 2 - z) / 4); };
function drCol(x, z, h, sl, c) {
  let r = 0.27, g = 0.28, b = 0.17; const n = W.noise(x / 22, z / 22) * 0.04; r += n; g += n; b += n * 0.5;          // marsh mud and grass
  const lk = W.DR_LEVEEK(x, z); r = r * (1 - lk) + (0.36 + n) * lk; g = g * (1 - lk) + (0.44 + n) * lk; b = b * (1 - lk) + 0.22 * lk;
  const bank = sat((6 - chanD(x, z)) / 6); r = r * (1 - bank) + 0.46 * bank; g = g * (1 - bank) + 0.4 * bank; b = b * (1 - bank) + 0.3 * bank;   // bare mud at the water
  const ck = W.DR_CREVK(x, z); r = r * (1 - ck) + 0.42 * ck; g = g * (1 - ck) + 0.36 * ck; b = b * (1 - ck) + 0.26 * ck;
  const s = beachK(x, z); r = r * (1 - s) + 0.8 * s; g = g * (1 - s) + 0.74 * s; b = b * (1 - s) + 0.58 * s;
  for (const st of G.STREETS.delta || []) if (x > st.x0 && x < st.x1 && z > st.z0 && z < st.z1) { r = 0.52; g = 0.46; b = 0.36; break; }
  c.setRGB(r, g, b);
}
function drSplat(x, z, h, sl, o) {
  let road = 0; for (const st of G.STREETS.delta) if (x > st.x0 - 1 && x < st.x1 + 1 && z > st.z0 - 1 && z < st.z1 + 1) { road = 0.9; break; }
  const lk = W.DR_LEVEEK(x, z), s = beachK(x, z), mud = sat(Math.max((6 - chanD(x, z)) / 6, W.DR_CREVK(x, z)));
  o[0] = lk * (1 - mud) * (1 - road) * 0.8; o[1] = lk * (1 - mud) * sat(0.25 + W.noise(x / 30, z / 30) * 0.6) * (1 - road); o[2] = road; o[3] = s * (1 - road);
  return 0.95 + W.noise(x / 90, z / 90) * 0.08;
}
const { Painted, tbox, rod, barrel, crate, telegraph, boat, cannon, swampGeos, swampMat } = G.rx.kit;
const FRUIT = new T.IcosahedronGeometry(1, 0);
function orangeGeo() {
  if (G._drOrange) return G._drOrange;
  const t = new G.Builder(); t.cyl(0, 0.7, 0, 0.14, 1.4, 0x5a4430, 6, 0.18); t.geo(new T.IcosahedronGeometry(1, 0), 0, 2.0, 0, 1.5, 1.2, 1.5, 0x3a6a2a);
  for (let k = 0; k < 9; k++) { const a = k * 2.4, y = 1.5 + (k % 3) * 0.45; t.box(Math.cos(a) * 1.25, y, Math.sin(a) * 1.25, 0.24, 0.24, 0.24, 0xe08a20); }
  return (G._drOrange = t.mesh().geometry);
}
function hulk(b, x, z, y, a, burnt) {   // an old schooner hull, stripped, one mast stump
  const col = burnt ? 0x1e1a16 : 0x3a2e26; boat(b, x, y - 1.5, z, 16, 5.6, 2.7, col, a);
  for (let k = -2; k <= 2; k++) for (const s of [-1, 1]) { const px = x + s * 2.4 * Math.cos(a) + k * 2.4 * Math.sin(a), pz = z - s * 2.4 * Math.sin(a) + k * 2.4 * Math.cos(a); tbox(b, px, y + 1.6, pz, 0.22, 1.0 + (k & 1) * 0.5, 0.22, 0x2a2018, a, 0, -s * 0.18); }
  b.box(x, y + 3.2, z, 0.4, 4.4, 0.4, 0x3a3026, a, burnt ? 0.4 : 0.1); b.box(x, y + 2.0, z + 3, 1.6, 1.1, 2.2, burnt ? 0x221c16 : 0x5a4432, a);
}
function lighthouse(b, glow, hf, x, z, hgt) { G.rx.kit.lighthouse(b, glow, x, Math.max(hf(x, z), 1), z, hgt, false, 1.9, 1.4); }
function star(b, hf, cx, cz, R, col, broken, r) {   // a five-pointed brick fort wall around a parade ground
  const P = []; for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 + 0.3, rr = k % 2 ? R * 0.72 : R; P.push([cx + Math.cos(a) * rr, cz + Math.sin(a) * rr]); }
  for (let k = 0; k < 10; k++) { const [ax, az] = P[k], [bx, bz] = P[(k + 1) % 10], L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 4);
    for (let i = 0; i < n; i++) { if (broken && r() < 0.22) continue; const t = (i + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, hh = broken ? 2.2 + r() * 1.6 : 3.4, a = -Math.atan2(bz - az, bx - ax), y = hf(x, z); b.box(x, y + hh / 2, z, L / n + 0.3, hh, 1.6, col, a);
      b.box(x, y + 0.3, z, L / n + 0.34, 0.6, 1.95, 0x8a8070, a); if (!broken) { b.box(x, y + hh + 0.1, z, L / n + 0.34, 0.2, 1.85, 0xc0b4a0, a); b.box(x, y + hh + 0.55, z, L / n * 0.55, 0.7, 1.7, col, a); } else b.box(x, y + hh + 0.15, z, L / n * 0.4, 0.4, 1.3, col, a, 0, (i % 2 ? 1 : -1) * 0.25); } }
  return P;
}
function buildDelta(group, R) {
  const hf = R.height, r = D.rng(1878), map = 'delta', WY = W.DR_WATER, rx = W.DR_RIVER, HP = W.DR_HOP;
  G.STREETS.delta = R.streets; G.SPLAT.delta = drSplat; G.ROADS.delta = [];
  G.buildTerrainFor(hf, drCol, group, R.buildings, 1e5, map);
  const b = new Painted(), glow = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) E.drawEast(B, b, glow, hf, r, lights, group);
  // the marsh water out to the horizon, the brown river and its passes, and the blue-green Gulf beyond the bars
  Sx.sheet(group, new T.MeshPhongMaterial({ color: 0x3e4430, specular: 0x8a9078, shininess: 70, emissive: 0x0a0c06, transparent: true, opacity: 0.94 }), WY).scale.set(4, 1, 4);
  const muddy = GA.water(0x6a5236, 0xa09078, 0x161006), rp = []; for (let z = -346; z <= W.DR_HOP[1] + 6; z += 5) rp.push([rx(Math.min(z, W.DR_HOP[1])), z]); ribbon(group, muddy, rp, W.DR_RW + 2, () => WY + 0.03);
  for (const P of W.DR_PASSES) { const pts = []; for (let t = 0; t <= 1.0001; t += 0.05) pts.push([HP[0] + (P[0] - HP[0]) * t, HP[1] + (P[1] - HP[1]) * t]); ribbon(group, muddy, pts, W.DR_PW + 2, () => WY + 0.035); }
  { const gm = new T.Mesh(new T.PlaneGeometry(2800, 1200, 1, 1).rotateX(-Math.PI / 2), new T.MeshPhongMaterial({ color: 0x2e6a6e, specular: 0xc0d8d8, shininess: 90, emissive: 0x061214, transparent: true, opacity: 0.92 }));
    gm.position.set(0, WY + 0.02, 280 + 600); gm.receiveShadow = true; group.add(gm); }
  // the west-bank railroad and its telegraph, broken at the crevasse
  { const path = []; for (let z = -338; z <= -10; z += 8) path.push([rx(z) - 50 - 4 * Math.sin(z / 60), z]); const cut = (p) => Math.abs(p[1] - W.DR_CREV[1]) < 14;
    let seg = []; for (const p of path) { if (cut(p) || W.blocked(p[0], p[1], 2, map)) { if (seg.length > 1) rails(b, hf, seg, 1.5); seg = []; continue; } seg.push(p); } if (seg.length > 1) rails(b, hf, seg, 1.5);
    for (let i = 0; i < path.length; i += 3) { const [x, z] = path[i]; if (cut(path[i]) || W.blocked(x + 3, z, 1, map)) continue; telegraph(b, x + 3, hf(x + 3, z), z, Math.PI / 2, 7); } }
  // the ferry flats at Pointe a la Hache and the hulk chain between the forts: hulls in the river, planks across
  for (const [zc, kind] of [[W.DR_FERRY, 'flat'], [W.DR_CHAIN, 'hulk']]) { const x0 = rx(zc) - W.DR_RW - 4, x1 = rx(zc) + W.DR_RW + 4;
    for (let x = x0; x <= x1; x += 2) { const y = Math.max(hf(x, zc), WY + 0.6); b.box(x, y + 0.12, zc, 2.1, 0.24, 8.4, (x | 0) % 4 ? 0x6a5a46 : 0x5e5040); }
    for (const s of [-1, 1]) for (let x = x0 + 2; x <= x1; x += 3) b.box(x, Math.max(hf(x, zc + s * 4.4), WY + 0.6) + 0.7, zc + s * 4.4, 0.16, 1.1, 0.16, 0x3a3026);
    if (kind === 'flat') for (let x = x0 + 8; x < x1 - 4; x += 9) b.box(x, WY - 0.1, zc, 7.6, 1.2, 9, 0x4a3e30);
    else { for (let x = x0 + 6; x < x1 - 2; x += 7) hulk(b, x, zc, WY - 0.4, r() * 0.06); for (let x = x0; x < x1; x += 1.2) b.box(x, Math.max(hf(x, zc - 5), WY) + 0.5, zc - 5, 0.9, 0.3, 0.3, IRON); } }
  // the crevasse: snapped levee timbers, sandbags, a house carried off and set down crooked, uprooted oaks
  { const [cx, cz] = W.DR_CREV; for (let i = 0; i < 22; i++) { const x = cx - 10 - r() * 60, z = cz - 10 + r() * 20, y = Math.max(hf(x, z), WY); b.box(x, y + 0.15, z, 0.4, 0.3, 3 + r() * 4, 0x5a4a38, r() * 6.28); }
    for (let i = 0; i < 14; i++) { const z = cz - 14 + i * 2, x = rx(cz) - W.DR_RW - 5 - (i % 2) * 0.8; const y = hf(x, z), a = r() * 0.3; for (let k = 0; k < 2; k++) { b.box(x + k * 0.1, y + 0.18 + k * 0.32, z, 0.95 - k * 0.14, 0.34, 1.65 - k * 0.2, k ? 0xbcac84 : 0xa89870, a + k * 0.1); b.box(x + k * 0.1, y + 0.18 + k * 0.32, z, 1.0 - k * 0.14, 0.07, 0.1, 0x6a5a3a, a + k * 0.1); } }
    b.box(cx - 38, WY + 1.2, cz + 4, 7, 4, 6, 0x7a6a58, 0.5, 0.18); b.box(cx - 38, WY + 3.8, cz + 4, 7.4, 0.3, 6.6, 0x4a4440, 0.5, 0.5);
    for (let i = 0; i < 6; i++) { const x = cx - 20 - r() * 50, z = cz - 8 + r() * 16, a = r() * 6.28; b.geo(new T.CylinderGeometry(0.4, 0.6, 9, 6).rotateZ(Math.PI / 2), x, Math.max(hf(x, z), WY) + 0.5, z, 1, 1, 1, 0x4a3a2c, a); } }
  // Belair: the house fell in, but the columns still stand along the front gallery
  { for (let k = 0; k < 8; k++) { const x = -67 + k * 3.4, z = -140, y = hf(x, z); b.box(x, y + 0.2, z, 1.4, 0.4, 1.4, 0xb8b0a0); if (k !== 2 && k !== 5) { b.cyl(x, y + 7.3, z, 0.55, 0.3, 0xf0ead8, 10, 0.8); b.box(x, y + 7.55, z, 1.5, 0.22, 1.5, 0xf0ead8); } if (k === 2 || k === 5) { b.geo(new T.CylinderGeometry(0.5, 0.55, 7, 10).rotateZ(Math.PI / 2), x + 1, y + 0.5, z + 3, 1, 1, 1, 0xd8d0c0, 0.3); continue; } b.cyl(x, y + 3.6, z, 0.5, 7.2, 0xe0d8c8, 10, 0.55); }
    b.box(-55, hf(-55, -140) + 7.4, -140, 26, 0.6, 2, 0xd0c8b8); }
  // the lugger landing: oyster luggers at anchor, shell piles, a dock into the marsh
  for (let x = -136; x > -170; x -= 2) b.box(x, WY + 0.45, -215, 2.0, 0.25, 3.6, 0x6a5a48); for (let x = -136; x > -170; x -= 4) for (const s of [-1, 1]) { b.cyl(x, WY - 0.3, -215 + s * 1.6, 0.2, 1.8, 0x3a2e22, 6, 0.16); b.cyl(x, WY + 0.64, -215 + s * 1.6, 0.21, 0.08, 0x8a7a58, 6); }
  for (let k = 0; k < 6; k++) { if (k % 2) barrel(b, -140 - k * 4.2, WY + 1.1, -213.8, 0.45, 1.05, 0x7a5230); else crate(b, -140 - k * 4.2, WY + 1.05, -216.1, 0.95, 0.9, 0.95, 0x8a6a40, k); }
  for (const [x, z, a] of [[-172, -224, 0.3], [-168, -204, -0.2], [-190, -238, 1.2]]) ship(b, x, z, a, WY - 0.6);
  for (let i = 0; i < 4; i++) { const x = -124 + i * 3, z = -206, y = hf(x, z); b.geo(CONE8, x, y + 0.6, z, 1.6, 1.2, 1.6, 0xd8d2c4); for (let k = 0; k < 9; k++) { const a = k * 2.4 + i, d = 0.5 + (k % 3) * 0.4; b.box(x + Math.cos(a) * d, y + 0.75 - d * 0.45, z + Math.sin(a) * d, 0.3, 0.14, 0.24, k % 2 ? 0xf0ece0 : 0xa8a496, a); } }
  // the Isleno camp: fur stretchers, nets on poles, pirogues pulled up
  { const cx = 170, cz = -164; for (let k = 0; k < 6; k++) { const x = cx - 12 + k * 4, y = hf(x, cz); for (const s of [-1, 1]) rod(b, x, y, cz + s * 0.46, x, y + 1.7, cz + s * 0.16, 0.08, 0x8a6a44); b.box(x, y + 0.85, cz, 0.05, 1.15, 0.6, k % 2 ? 0x6a4a30 : 0x8a6844, 0, 0.1); b.box(x, y + 0.18, cz, 0.05, 0.4, 0.14, 0x3a2a1c); }
    for (let k = 0; k < 4; k++) { const x = cx + 10 + k * 3, z = cz - 12, y = hf(x, z); b.box(x, y + 1.3, z, 0.1, 2.6, 0.1, 0x5a4430); if (k) b.box(x - 1.5, y + 1.7, z, 2.8, 1.4, 0.05, 0x8a8a70); }
    for (let k = 0; k < 4; k++) Sx.pirogue(b, cx - 20 + k * 3, cz + 14, Math.max(hf(cx - 20 + k * 3, cz + 14), WY), 0.2 * k, 0x3a2e22); }
  // the forts: Fort Jackson's brick star, held by the gunrunners under a black flag; Fort St. Philip older, broken, grassed over
  { const P = star(b, hf, -85, 10, 24, 0x8a4a34, false, r); for (let k = 0; k < 10; k += 2) { const [x, z] = P[k], y = hf(x, z); b.box(x, y + 3.6, z, 1.4, 0.8, 1.2, 0x4a3a28); cannon(b, x, y + 3.45, z, Math.atan2(-(x + 85), -(z - 10))); }
    const fy = hf(-80, -2); b.box(-80, fy + 7, -2, 0.25, 14, 0.25, 0x3a3026); b.box(-78.2, fy + 12.6, -2, 3.4, 2.0, 0.06, 0x101010);
    star(b, hf, 95, 10, 22, 0x6a4e3a, true, r); }
  // Pilottown: boardwalks on pilings, pilot boats at the bank; the Head of Passes light
  for (let x = 18; x <= 74; x += 2) { const z = 70 - 8, y = hf(x, z); b.box(x, y + 0.9, z, 2.1, 0.2, 2.4, 0x6a5a48); b.box(x, y + 0.4, z - 1, 0.2, 0.9, 0.2, 0x3a2e22); }
  for (const [x, z, a] of [[rx(60) + 16, 60, 0.05], [rx(30) + 16, 30, -0.05]]) ship(b, x, z, a, WY);
  lighthouse(b, glow, hf, W.DR_LIGHT[0], W.DR_LIGHT[1], 15);
  // the mudlumps: grey clay cones pushed up out of the bottom, gas pools between them
  const mound = new T.DodecahedronGeometry(1, 0);
  // the jetties at South Pass: willow-and-stone walls running out into the Gulf, mattresses stacked at the camp, a pile driver
  { const S = W.DR_PASSES[1]; for (let t = 0.62; t <= 1.0; t += 0.012) { const x = HP[0] + (S[0] - HP[0]) * t, z = HP[1] + (S[1] - HP[1]) * t; for (const s of [-1, 1]) b.box(x + s * (W.DR_PW + 3), WY + 0.25, z, 2.6, 1.3, 3.4, t > 0.82 ? 0x8a8478 : 0x6a5a3a, r() * 0.2); }
    for (let i = 0; i < 6; i++) { const x = 42 + (i % 3) * 4, z = 222 + Math.floor(i / 3) * 4, y = hf(x, z); b.box(x, y + 0.5, z, 3.4, 1.0, 3.4, 0x7a6a40); }
    const px = HP[0] + (S[0] - HP[0]) * 0.74 + 4, pz = HP[1] + (S[1] - HP[1]) * 0.74; b.box(px, WY + 0.3, pz, 6, 1.2, 10, 0x4a3e30); b.box(px, WY + 5, pz + 3, 0.6, 9, 0.6, 0x3a3026); b.box(px, WY + 9.2, pz + 2, 0.4, 0.4, 3.6, 0x3a3026); }
  // the Belle of the Balize, burnt to the waterline: blackened hull, stacks fallen
  { const [x, z] = W.DR_WRECK, y = Math.max(hf(x, z), WY) - 0.4; b.box(x, y + 0.5, z, 7, 2.2, 30, 0x1e1a16, 0.35, 0.06); b.box(x, y + 1.7, z, 6.2, 0.2, 28, 0x2a221a, 0.35, 0.06);
    b.box(x + 2, y + 3.0, z - 2, 0.9, 6, 0.9, 0x141414, 0.35, 0.9); b.box(x - 1.5, y + 2.0, z + 4, 0.9, 6, 0.9, 0x141414, 0.35, -1.3); b.box(x + 3.6, y + 2, z + 8, 0.6, 4, 7, 0x2a221a, 0.35); }
  // the old Balize: pilings standing in the marsh, a lookout tower leaning over
  { for (let i = 0; i < 30; i++) { const x = 196 + r() * 50, z = 222 + r() * 34, y = hf(x, z); if (W.blocked(x, z, 0.5, map)) continue; b.box(x, Math.min(y, WY) + 1.0, z, 0.3, 2.4, 0.3, 0x3a3026); }
    const y = hf(240, 226); b.box(240, y + 6, 226, 2.4, 12, 2.4, 0x5a4a3a, 0, 0.14); b.box(240.9, y + 12.2, 226, 3.6, 0.3, 3.6, 0x4a3a2a, 0, 0.14); }
  // Pointe a la Hache: lamps in the street, a hitch rail, crates of oranges at the packing shed
  for (let i = 0; i < 10; i++) { const x = -86 + (i % 2) * 2.2, z = -232 + Math.floor(i / 2) * 2.4, y = hf(x, z); if (W.blocked(x, z, 0.6, map)) continue; crate(b, x, y + 0.4, z, 1.5, 0.8, 1.1, 0xb08a52, 0); for (let k = 0; k < 8; k++) b.geo(FRUIT, x - 0.5 + (k % 4) * 0.34, y + 0.86, z - 0.24 + Math.floor(k / 4) * 0.46, 0.18, 0.18, 0.18, 0xe88a20, k); }
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  const inst = instancer(group), sg = Sx.southGeos();
  const lp = []; for (let x = -84; x <= -18; x += 13) for (const z of [-219.5, -210.5]) lp.push([x, z]); for (let x = 22; x <= 72; x += 12) for (const z of [83.5, 92.5]) lp.push([x, z]);
  lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.8, map) && !W.NPCS.some(n => n.map === map && Math.hypot(n.x - p[0], n.z - p[1]) < 2.5)));
  // trees: live oaks on the levees, cypress where the levee falls into the marsh, the orange groves, palmetto and willows
  const place = placer(r, hf, map), town = (x, z) => Math.hypot(x + 55, z + 215) < 42 || Math.hypot(x - 45, z - 88) < 38 || Math.hypot(x - 35, z - 236) < 18 || Math.hypot(x - 220, z - 240) < 22;
  const open = (x, z) => !town(x, z) && !W.blocked(x, z, 2, map) && !W.contestedAt(map, x, z) && chanD(x, z) > 6;
  const grove = (x, z) => Math.hypot(x + 45, z + 290) < 30 || Math.hypot(x + 20, z + 320) < 16;
  Sx.mossTrees(group, hf, r, place(360, (x, z) => open(x, z) && W.DR_LEVEEK(x, z) > 0.7 && !grove(x, z) && Math.hypot(x + 85, z - 10) > 30 && r() < 0.8), 'oak');
  Sx.mossTrees(group, hf, r, place(340, (x, z) => open(x, z) && W.DR_LEVEEK(x, z) > 0.15 && W.DR_LEVEEK(x, z) < 0.6 && W.DR_CREVK(x, z) < 0.3 && r() < 0.8), 'cypress');
  inst(orangeGeo(), vcol(G.windMatFor(0xffffff)), place(260, (x, z) => grove(x, z) && open(x, z) && hf(x, z) > WY + 0.9), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.05, p[1]); const s = 0.8 + r() * 0.4; o.scale.set(s, s, s); o.rotation.y = r() * 6.28; const v = 0.85 + r() * 0.2; c.setRGB(v, v, v); }, true);
  inst(sg.palm, vcol(G.windMatFor(0xffffff)), place(900, (x, z) => open(x, z) && hf(x, z) > WY + 0.5 && W.DR_LEVEEK(x, z) > 0.3), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.05, p[1]); const s = 0.8 + r() * 0.8; o.scale.set(s, s, s); o.rotation.y = r() * 6.28; const v = 0.8 + r() * 0.2; c.setRGB(0.32 * v, 0.48 * v, 0.24 * v); }, true);
  // roseau cane along the channels and the passes, cordgrass across the marsh
  inst(sg.cane, G.windMatFor(0xffffff), place(3200, (x, z) => W.DR_LEVEEK(x, z) < 0.4 && !town(x, z) && chanD(x, z) > 2 && beachK(x, z) < 0.3 && hf(x, z) > -0.5), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.34 + r() * 0.16; o.scale.set(s * 1.5, s, s * 1.5); o.rotation.y = r() * 6.28; const v = 0.85 + r() * 0.2; c.setRGB(0.48 * v, 0.54 * v, 0.28 * v); }, true);
  inst(sg.cane, G.windMatFor(0xffffff), place(1500, (x, z) => { const d = chanD(x, z); return d > 1 && d < 9 && !town(x, z) && beachK(x, z) < 0.3; }), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.6 + r() * 0.3; o.scale.set(s * 1.2, s, s * 1.2); o.rotation.y = r() * 6.28; c.setRGB(0.56, 0.58, 0.34); }, true);
  // the mudlumps between Southwest Pass and South Pass, and driftwood along the Gulf beach
  inst(mound, new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), place(90, (x, z) => W.DR_WEDGE(x, z) === 1 && z > 170 && z < W.DR_GULF(x) - 8 && chanD(x, z) > 3 && Math.hypot(x + 75, z - 255) > 8), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.4, p[1]); const s = 1.4 + r() * 2.6; o.scale.set(s, s * (0.5 + r() * 0.6), s); o.rotation.y = r() * 6.28; const v = 0.85 + r() * 0.25; c.setRGB(0.5 * v, 0.48 * v, 0.42 * v); });
  inst(swampGeos().drift, swampMat(), (() => { const o = []; for (let i = 0; i < 160; i++) { const x = -330 + r() * 660, z = W.DR_GULF(x) - 8 - r() * 8; if (chanD(x, z) > 4 && !W.blocked(x, z, 1, map) && hf(x, z) > WY) o.push([x, z]); } return o; })(), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) + 0.1, p[1]); o.rotation.y = r() * 6.28; const s = 0.6 + r() * 0.9; o.scale.set(s, 1, 1); c.setRGB(0.74, 0.7, 0.62); });
}

G.regionStyles.delta = buildDelta;

// ---------------- quest pickups ----------------
const PICK = { drorange: 1, drwillow: 1 };
const baseModel = G.makeModel;
G.makeModel = function (info) {
  if (info.k !== 'o' || !PICK[info.ty]) return baseModel(info);
  const g = new T.Group(), L = (c, e) => new T.MeshLambertMaterial(Object.assign({ color: c }, e ? { emissive: e } : {}));
  if (info.ty === 'drorange') { const crate = new T.Mesh(new T.BoxGeometry(0.8, 0.5, 0.55), L(0x9a7a4a)); crate.position.y = 0.25; g.add(crate);
    for (let k = 0; k < 6; k++) { const o = new T.Mesh(new T.IcosahedronGeometry(0.11, 0), L(0xe88a20, 0x301804)); o.position.set(-0.25 + (k % 3) * 0.25, 0.56, -0.1 + Math.floor(k / 3) * 0.2); g.add(o); } g.userData.h = 0.9; }
  else { const mat = new T.Mesh(new T.BoxGeometry(1.4, 0.3, 1.0), L(0x8a7a40)); mat.position.y = 0.15; g.add(mat); for (let k = 0; k < 5; k++) { const s = new T.Mesh(new T.BoxGeometry(1.4, 0.04, 0.06), L(0x5a4a28)); s.position.set(0, 0.31, -0.4 + k * 0.2); g.add(s); } g.userData.h = 0.7; }
  g.userData.obj = true; g.userData.spin = 0;
  return g;
};
})();
