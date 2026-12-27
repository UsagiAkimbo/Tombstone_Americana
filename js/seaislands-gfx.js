// SUNDOWN REACH - 0.45: drawing the Sea Islands. The Atlantic to the horizon with its line of surf, wide beaches and dunes
// in sea oats, live oaks hung with grey moss over palmetto and slash pine, the salt marsh of cordgrass with its oyster
// beds, the sounds between the islands, the red-and-white light on Sapelo and the tall white light on St. Simons, the
// steamer at the Sapelo landing, the timber mill and its ships, Fort Frederica's tabby walls and cannon, the treasure
// diggings on Blackbeard Island, the Signal Service post on Cumberland, and the wild horses grazing the Dungeness lawns.
// Same budget as the other zones: one merged mesh for the buildings, one for the glowing windows, instanced plants, at
// most four lights.
'use strict';
(() => {
const D = WWD, W = WWW;
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.rx || !G.rx.east || !G.rx.south || !G.rx.georgia || !G.rx.north) return;
const T = THREE, { placer, instancer, vcol } = G.rx;
const E = G.rx.east, Sx = G.rx.south, GA = G.rx.georgia, NO = G.rx.north, { CONE8, lamps, ribbon, ship, IRON } = E;
const sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const { Painted, rod, barrel, crate, boat, cannon, swampGeos, swampMat } = G.rx.kit;
const TX = G.TEXSETS; if (TX) TX.seaislands = ['sand', 'grass', 'leaf', 'road', 'mud'];

const beachK = (x, z) => sat(1 - (W.SI_SHORE(z) - x - 8) / 22);
const soundD = (x, z) => Math.min(...W.SI_SOUNDS.map(s => Math.abs(z - s[0]) - s[1]));
function siCol(x, z, h, sl, c) {
  let r = 0.36, g = 0.42, b = 0.22; const n = W.noise(x / 22, z / 22) * 0.05; r += n; g += n; b += n * 0.5;
  const s = sat(beachK(x, z) + sat((6 - soundD(x, z)) / 8) * 0.8); r = r * (1 - s) + 0.84 * s; g = g * (1 - s) + 0.78 * s; b = b * (1 - s) + 0.6 * s;
  const m = W.SI_MARSHK(x, z); r = r * (1 - m) + 0.38 * m; g = g * (1 - m) + 0.42 * m; b = b * (1 - m) + 0.24 * m;
  for (const st of G.STREETS.seaislands || []) if (x > st.x0 && x < st.x1 && z > st.z0 && z < st.z1) { r = 0.7; g = 0.64; b = 0.5; break; }
  c.setRGB(r, g, b);
}
function siSplat(x, z, h, sl, o) {
  let road = 0; for (const st of G.STREETS.seaislands) if (x > st.x0 - 1 && x < st.x1 + 1 && z > st.z0 - 1 && z < st.z1 + 1) { road = 0.9; break; }
  const sand = sat(beachK(x, z) + sat((6 - soundD(x, z)) / 8)), m = W.SI_MARSHK(x, z);
  o[0] = (1 - sand) * (1 - m) * 0.7 * (1 - road); o[1] = (1 - sand) * (1 - m) * sat(0.3 + W.noise(x / 30, z / 30) * 0.6) * (1 - road); o[2] = road; o[3] = m * (1 - road);
  return 0.95 + W.noise(x / 90, z / 90) * 0.08;
}
function horseGeo() {
  if (G._siHorse) return G._siHorse;
  const h = new G.Builder(); h.box(0, 1.1, 0, 0.6, 0.7, 1.7, 0xffffff); h.box(0, 1.6, 0.95, 0.32, 0.8, 0.4, 0xffffff, 0, -0.5); h.box(0, 1.9, 1.25, 0.28, 0.3, 0.6, 0xffffff);
  for (const [lx, lz] of [[-0.2, 0.65], [0.2, 0.65], [-0.2, -0.65], [0.2, -0.65]]) h.box(lx, 0.4, lz, 0.12, 0.8, 0.12, 0xffffff); h.box(0, 1.1, -0.95, 0.1, 0.6, 0.12, 0xffffff, 0, 0.4);
  return (G._siHorse = h.mesh().geometry);
}
function lighthouse(b, glow, hf, x, z, hgt, stripes) {
  G.rx.kit.lighthouse(b, glow, x, Math.max(hf(x, z), 1), z, hgt, stripes, 2.2, 1.6);
}
function buildSeaIslands(group, R) {
  const hf = R.height, r = D.rng(1876), map = 'seaislands', sz = W.SI_SHORE, WY = W.SI_WATER;
  G.STREETS.seaislands = R.streets; G.SPLAT.seaislands = siSplat; G.ROADS.seaislands = [];
  G.buildTerrainFor(hf, siCol, group, R.buildings, 1e5, map);
  const b = new Painted(), glow = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) E.drawEast(B, b, glow, hf, r, lights, group);
  // the sea, the sounds and the marsh water; surf along the beach
  Sx.sheet(group, new T.MeshPhongMaterial({ color: 0x3a6a72, specular: 0xc0d8d8, shininess: 90, emissive: 0x081416, transparent: true, opacity: 0.92 }), WY).scale.set(4, 1, 4); // open Atlantic out to the fog
  const surf = []; for (let z = -340; z <= 340; z += 5) { if (W.SI_SOUNDS.some(s => Math.abs(z - s[0]) < s[1] + 4)) { if (surf.length > 1) ribbon(group, new T.MeshLambertMaterial({ color: 0xf0f4f4, emissive: 0x404848, transparent: true, opacity: 0.75 }), surf.splice(0), 0.9, () => WY + 0.03); else surf.length = 0; continue; } surf.push([sz(z) + 3, z]); }
  if (surf.length > 1) ribbon(group, new T.MeshLambertMaterial({ color: 0xf0f4f4, emissive: 0x404848, transparent: true, opacity: 0.75 }), surf, 0.9, () => WY + 0.03);
  // the lights: Sapelo's red and white, St. Simons' tall and white
  lighthouse(b, glow, hf, W.SI_LIGHTS[0][0], W.SI_LIGHTS[0][1], 16, true); lighthouse(b, glow, hf, W.SI_LIGHTS[1][0], W.SI_LIGHTS[1][1], 22, false);
  // the steamer at the Sapelo landing, a dock out into the marsh
  for (let x = -118; x > -150; x -= 2) b.box(x, WY + 0.5, -205, 2.0, 0.25, 4, 0x6a5a48); for (let x = -118; x > -150; x -= 4) for (const s of [-1, 1]) { b.cyl(x, WY - 0.3, -205 + s * 1.8, 0.2, 1.8, 0x3a2e22, 6, 0.16); b.cyl(x, WY + 0.64, -205 + s * 1.8, 0.21, 0.08, 0x8a7a58, 6); }
  for (let k = 0; k < 5; k++) barrel(b, -122 - k * 1.1, WY + 1.15, -206.2 + (k % 2) * 0.3, 0.45, 1.05, 0x7a5230); crate(b, -132, WY + 1.1, -203.8, 1.0, 0.95, 1.0, 0x8a6a40, 0.5);
  ship(b, -156, -212, 0, WY, 'steamer');
  // the timber mill: log rafts on the sound, lumber stacks, a schooner loading
  NO.logs(group, hf, r, (() => { const o = []; for (let i = 0; i < 36; i++) o.push([-10 + r() * 40, 128 + r() * 10, 0, Math.PI / 2 + (r() - 0.5) * 0.3]); return o; })(), WY);
  for (let i = 0; i < 12; i++) { const x = 30 + (i % 4) * 4, z = 96 + Math.floor(i / 4) * 5, y = hf(x, z), hh = 1 + r() * 1.6; const tone = r() < 0.5 ? 0xc0a070 : 0xa88a5a, nl = Math.round(hh / 0.32); for (let k = 0; k < nl; k++) b.box(x + (k % 2) * 0.08, y + (k + 0.5) * hh / nl, z + (k % 3 - 1) * 0.1, 2.4, hh / nl - 0.07, 4.6, k % 2 ? tone : 0xd0b080); for (const s of [-1.6, 1.6]) b.box(x, y + hh / 2, z + s, 2.2, hh - 0.1, 0.16, 0x4a3828); }
  ship(b, 40, 138, Math.PI / 2, WY); ship(b, 130, 150, Math.PI / 2 + 0.2, WY);
  // Fort Frederica: tabby walls and the old guns; a stone at Bloody Marsh
  { const x = -110, z = -30; for (const [dx, dz, w, d] of [[-14, 0, 1.4, 30], [0, -15, 28, 1.4], [0, 15, 28, 1.4]]) b.box(x + dx, hf(x + dx, z + dz) + 1.2, z + dz, w, 2.4, d, 0xc8bca0);
    for (let k = 0; k < 4; k++) { const gx = x + 16, gz = z - 9 + k * 6, y = hf(gx, gz); cannon(b, gx, y, gz, -Math.PI / 2); }
    for (const [dx, dz, w, d] of [[-14, 0, 1.4, 30], [0, -15, 28, 1.4], [0, 15, 28, 1.4]]) for (let t = -0.45; t <= 0.46; t += 0.1) { const px = x + dx + (w > d ? t * w : 0), pz = z + dz + (d > w ? t * d : 0), hh = 0.3 + (Math.abs(t * 37) % 1) * 0.7; b.box(px, hf(x + dx, z + dz) + 2.4 + hh / 2 - 0.05, pz, w > d ? 1.6 : 1.45, hh, d > w ? 1.6 : 1.45, t > 0 ? 0xc0b498 : 0xd0c4a8); } }
  { const [x, z] = W.SI_BLOODY; b.box(x + 30, hf(x + 30, z - 30) + 0.9, z - 30, 0.6, 1.8, 1.2, 0x9a968c); }
  // Blackbeard Island: treasure diggings, spades left standing
  for (let i = 0; i < 16; i++) { const x = 100 + r() * 50, z = -320 + r() * 50, y = hf(x, z); if (W.blocked(x, z, 1.5, map) || y < WY + 0.3) continue; b.box(x, y + 0.02, z, 1.6, 0.06, 1.6, 0x2a2418, r()); b.box(x + 1.4, y + 0.3, z, 1.4, 0.6, 1.0, 0x8a7a5a, r()); if (i % 3 === 0) { b.box(x - 0.9, y + 0.6, z + 0.3, 0.08, 1.2, 0.08, 0x5a4430, 0, 0.2); b.box(x - 0.9, y + 1.22, z + 0.42, 0.36, 0.08, 0.08, 0x5a4430); b.box(x - 0.9, y + 0.14, z + 0.2, 0.32, 0.4, 0.05, 0x5a5a60, 0, 0.2); } if (i % 7 === 3) crate(b, x, y + 0.22, z, 0.9, 0.55, 0.65, 0x6a4a2a, i); }
  // the Signal Service anemometer on Cumberland, and the Dungeness lawns
  { const x = 52, z = 196, y = hf(x, z); b.box(x, y + 4, z, 0.2, 8, 0.2, 0x3a3a3a); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; b.box(x + Math.cos(a) * 0.6, y + 8, z + Math.sin(a) * 0.6, 1.2, 0.06, 0.06, 0x3a3a3a, a); b.cyl(x + Math.cos(a) * 1.2, y + 8, z + Math.sin(a) * 1.2, 0.2, 0.3, 0x3a3a3a, 6); } }
  // Hog Hammock: nets drying, sweetgrass baskets set out on the porches
  for (let k = 0; k < 4; k++) { const x = 8 + k * 4, z = -228, y = hf(x, z); b.box(x, y + 1.2, z, 0.1, 2.4, 0.1, 0x5a4430); if (k) { for (let j = 0; j <= 6; j++) rod(b, x - 3.8 + j * 0.62, y + 2.3, z, x - 3.8 + j * 0.62, y + 0.9 + (j % 2) * 0.15, z, 0.035, 0x9a9070); for (let j = 0; j < 4; j++) b.box(x - 2, y + 1.1 + j * 0.38, z, 3.8, 0.035, 0.035, 0x9a9070); for (let j = 0; j < 4; j++) b.box(x - 3.3 + j * 0.9, y + 2.34, z, 0.2, 0.14, 0.14, 0xc8a060); } }
  for (let i = 0; i < 8; i++) { const x = -50 + i * 6, z = -209.5, y = hf(x, z); if (!W.blocked(x, z, 0.5, map)) b.cyl(x, y + 0.2, z, 0.26, 0.4, 0xc8b070, 10, 0.38); b.cyl(x, y + 0.42, z, 0.41, 0.07, 0x8a6a38, 10); b.cyl(x, y + 0.2, z, 0.335, 0.06, 0x8a6a38, 10); }
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  const inst = instancer(group), sg = Sx.southGeos();
  const lp = []; for (let x = -56; x <= 10; x += 13) for (const z of [-205.5, -194.5]) lp.push([x, z]); for (let x = 58; x <= 122; x += 13) for (const z of [84.5, 95.5]) lp.push([x, z]);
  lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.8, map) && !W.NPCS.some(n => n.map === map && Math.hypot(n.x - p[0], n.z - p[1]) < 2.5)));
  // the trees: live oaks with moss, slash pine, palmetto under them; none in the marsh, the dunes or the towns
  const place = placer(r, hf, map), town = (x, z) => Math.hypot(x + 25, z + 200) < 40 || Math.hypot(x - 90, z - 90) < 38 || (x > -2 && x < 26 && z > 98 && z < 130);
  const land = (x, z) => hf(x, z) > WY + 0.9 && W.SI_MARSHK(x, z) < 0.3 && sz(z) - x > 34 && soundD(x, z) > 10 && !town(x, z) && !W.blocked(x, z, 2, map) && !W.contestedAt(map, x, z);
  Sx.mossTrees(group, hf, r, place(520, (x, z) => land(x, z) && r() < 0.85), 'oak');
  GA.gaTrees(group, hf, r, place(380, (x, z) => land(x, z) && (sz(z) - x < 90 || x < -40) && r() < 0.7), 'lpine');
  inst(sg.palm, vcol(G.windMatFor(0xffffff)), place(1500, (x, z) => hf(x, z) > WY + 0.6 && W.SI_MARSHK(x, z) < 0.3 && sz(z) - x > 18 && !town(x, z) && !W.blocked(x, z, 1, map)), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.05, p[1]); const s = 0.9 + r() * 0.9; o.scale.set(s, s, s); o.rotation.y = r() * 6.28; const v = 0.8 + r() * 0.2; c.setRGB(0.34 * v, 0.5 * v, 0.26 * v); }, true);
  // cordgrass across the marsh, sea oats on the dunes
  inst(sg.cane, G.windMatFor(0xffffff), place(4200, (x, z) => W.SI_MARSHK(x, z) > 0.4 && soundD(x, z) > 4), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.36 + r() * 0.16; o.scale.set(s * 1.5, s, s * 1.5); o.rotation.y = r() * 6.28; const v = 0.85 + r() * 0.2; c.setRGB(0.5 * v, 0.58 * v, 0.3 * v); }, true);
  inst(sg.cane, G.windMatFor(0xffffff), place(1800, (x, z) => { const d = sz(z) - x; return d > 12 && d < 38 && soundD(x, z) > 6 && !town(x, z); }), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.3 + r() * 0.14; o.scale.set(s * 1.4, s, s * 1.4); o.rotation.y = r() * 6.28; c.setRGB(0.72, 0.68, 0.46); }, true);
  // oyster beds along the marsh creeks, driftwood on the beach
  inst(new T.DodecahedronGeometry(0.4, 0), new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), place(700, (x, z) => W.SI_MARSHK(x, z) > 0.6 && r() < 0.5), (o, p, c) => { o.position.set(p[0], WY - 0.05, p[1]); const s = 0.6 + r() * 1.4; o.scale.set(s, 0.35, s * (0.6 + r() * 0.8)); o.rotation.y = r() * 6.28; c.setRGB(0.78, 0.76, 0.7); });
  inst(swampGeos().drift, swampMat(), (() => { const o = []; for (let i = 0; i < 160; i++) { const z = -330 + r() * 660, x = sz(z) - 2 - r() * 9; if (soundD(x, z) > 4 && !W.blocked(x, z, 1, map)) o.push([x, z]); } return o; })(), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) + 0.1, p[1]); o.rotation.y = r() * 6.28; const s = 0.6 + r() * 0.9; o.scale.set(s, 1, 1); c.setRGB(0.74, 0.7, 0.62); });
  // wild horses grazing round Dungeness
  inst(horseGeo(), new T.MeshLambertMaterial({ color: 0xffffff }), place(26, (x, z) => Math.hypot(x - 60, z - 240) < 60 && Math.hypot(x - 60, z - 278) > 14 && hf(x, z) > WY + 1 && !W.blocked(x, z, 2, map)), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]), p[1]); o.rotation.y = r() * 6.28; const f = r(); if (f < 0.4) c.setRGB(0.42, 0.28, 0.18); else if (f < 0.7) c.setRGB(0.22, 0.18, 0.16); else c.setRGB(0.72, 0.64, 0.54); });
}

G.regionStyles.seaislands = buildSeaIslands;

// ---------------- quest pickups ----------------
const PICK = { sweetgrass: 1, livelog: 1 };
const baseModel = G.makeModel;
G.makeModel = function (info) {
  if (info.k !== 'o' || !PICK[info.ty]) return baseModel(info);
  const g = new T.Group(), L = (c, e) => new T.MeshLambertMaterial(Object.assign({ color: c }, e ? { emissive: e } : {}));
  if (info.ty === 'sweetgrass') { for (let k = 0; k < 7; k++) { const s = new T.Mesh(new T.BoxGeometry(0.04, 0.8, 0.04), L(0x9aa058)); s.position.set((k - 3) * 0.04, 0.4, 0); s.rotation.z = (k - 3) * 0.08; g.add(s); } const tie = new T.Mesh(new T.BoxGeometry(0.34, 0.06, 0.1), L(0x6a5030)); tie.position.y = 0.3; g.add(tie); g.userData.h = 0.9; }
  else { const k1 = new T.Mesh(new T.BoxGeometry(0.3, 0.3, 1.2), L(0x6a5038)); k1.position.set(0, 0.15, 0); g.add(k1); const k2 = new T.Mesh(new T.BoxGeometry(0.3, 0.9, 0.3), L(0x6a5038)); k2.position.set(0, 0.5, 0.5); k2.rotation.x = -0.3; g.add(k2); g.userData.h = 0.9; }
  g.userData.obj = true; g.userData.spin = 0;
  return g;
};
})();
