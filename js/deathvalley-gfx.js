// TOMBSTONE: AMERICANA - 0.70: drawing Death Valley, Ubehebe Crater and the Red Widow's Deep Web. The valley floor in
// pale caliche between the brown Panamints and the banded Funeral and Black Mountains; the white salt crust of Badwater
// and the grey spikes of the Devil's Golf Course; the gold dunes of Mesquite Flat and the yellow badlands under Zabriskie
// Point; Furnace Creek's ranch with its date palms, green alfalfa and reservoir; the Harmony Borax Works with its
// boiling tanks and a twenty-mule team hitched to two ore wagons and a water tank; Stovepipe Wells and its stovepipe;
// Panamint City's stone walls and smelter stack; the ten beehive kilns at Wildrose; the Racetrack's stones and their
// tracks; Ubehebe's black cinder rim; the Church of the Black Noon's black canvas tabernacle; the Widow's Mouth with red
// webs over it. Below: Ubehebe's cinder caverns, the borax cavern, the lava tube, the Herald's silk chapel and the
// serpent's chamber open to the sky; the Deep Web's silk descent, cocoon cavern, the lost wagons, the loom hall, the
// larder and the Widow's web. The Red Widow wears her black hourglass, and Quetzalcoatl his crest of green and gold
// feathers. One merged mesh per kind, instanced plants, four lights at most in each place.
'use strict';
(() => {
const D = WWD, W = WWW;
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.rx || !G.rx.east || !W.DV_TOWN) return;
const T = THREE, { placer, instancer, vcol } = G.rx;
const E = G.rx.east, K3 = G.rx.pulp;
const sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const map = 'deathvalley';
if (G.TEXSETS) G.TEXSETS.deathvalley = ['caliche', 'redrock', 'saltpan', 'road', 'dunesand'];
if (G.TREE_STYLE) G.TREE_STYLE.deathvalley = { elm: 'cottonwood', oak: 'cottonwood', palm: 'fanpalm', pine: ['redcedar', 'redcedar', 'pitchpine'], scrub: 'scruboak', desertscrub: ['cholla', 'barrel', 'cholla', 'pricklypear'] };
if (window.ICONS && ICONS.map) for (const k of ['ubehebe', 'deepweb']) if (ICONS.map['d_' + k] == null && ICONS.map.d_works != null) ICONS.map['d_' + k] = ICONS.map.d_works;

const roadD = (x, z) => { let d = 1e9; for (const P of W.DV_ROADS) d = Math.min(d, W.DV_POLYD(P, x, z)); return d; };
const pondD = (x, z) => { let d = 1e9; for (const [px, pz, pr] of W.DV_PONDS) d = Math.min(d, Math.hypot(x - px, z - pz) - pr); return d; };
const mtnK = (x, z) => Math.max(W.DV_WESTK(x, z), W.DV_EASTK(x, z));
const craterK = (x, z) => { const [cx, cz, cr] = W.DV_CRATER, d = Math.hypot(x - cx, z - cz); return sat((cr + 40 - d) / 30); };
const ranchK = (x, z) => sat((40 - Math.hypot(x - (W.DV_FC[0] - 40), z - (W.DV_FC[1] + 40))) / 14);
function dvCol(x, z, h, sl, c) {
  let r = 0.68, g = 0.58, b = 0.44; const n = W.noise(x / 28, z / 28) * 0.05; r += n; g += n; b += n * 0.6;
  // the alluvial fans: darker desert varnish on the gravel the higher you go
  const fan = sat(h / 14); r -= 0.12 * fan; g -= 0.12 * fan; b -= 0.1 * fan;
  // the ranges: the Panamints brown and grey, the Funeral and Black Mountains banded rust, ochre and the green of the Artist's Palette
  const m = sat(mtnK(x, z) * 1.4 + (sl - 0.7) * 1.2);
  if (m > 0) { const band = Math.sin(h * 0.45 + W.noise(x / 40, z / 40) * 3), east = x > 0;
    const mr = east ? 0.56 + 0.12 * band : 0.46, mg = east ? 0.42 + 0.06 * Math.max(0, -band) + (band > 0.85 ? 0.08 : 0) : 0.4, mb = east ? 0.32 + (band > 0.85 ? 0.06 : 0) : 0.36;
    r = r * (1 - m) + mr * m; g = g * (1 - m) + mg * m; b = b * (1 - m) + mb * m; }
  // the badlands: yellow mudstone, darker in the gullies
  const bd = W.DV_BADK(x, z); if (bd > 0) { const gl = 0.85 + 0.2 * Math.sin(x / 7 + 2 * W.noise(x / 20, z / 20)); r = r * (1 - bd) + 0.82 * gl * bd; g = g * (1 - bd) + 0.68 * gl * bd; b = b * (1 - bd) + 0.4 * gl * bd; }
  // dunes, the salt pan and the Golf Course
  const du = W.DV_DUNEK(x, z); r = r * (1 - du) + 0.84 * du; g = g * (1 - du) + 0.7 * du; b = b * (1 - du) + 0.46 * du;
  const pan = W.DV_PANK(x, z); r = r * (1 - pan) + 0.86 * pan; g = g * (1 - pan) + 0.84 * pan; b = b * (1 - pan) + 0.8 * pan;
  const gc = W.DV_GOLFK(x, z); r = r * (1 - gc) + 0.7 * gc; g = g * (1 - gc) + 0.67 * gc; b = b * (1 - gc) + 0.62 * gc;
  // Ubehebe's black cinders; the ranch's green fields; Salt Creek's pickleweed
  const ck = craterK(x, z); r = r * (1 - ck) + 0.2 * ck; g = g * (1 - ck) + 0.17 * ck; b = b * (1 - ck) + 0.16 * ck;
  const rk = ranchK(x, z); r = r * (1 - rk) + 0.4 * rk; g = g * (1 - rk) + 0.52 * rk; b = b * (1 - rk) + 0.26 * rk;
  const cw = sat((10 - W.DV_CREEKD(x, z)) / 8); r = r * (1 - cw * 0.6) + 0.46 * cw * 0.6; g = g * (1 - cw * 0.6) + 0.48 * cw * 0.6; b = b * (1 - cw * 0.6) + 0.32 * cw * 0.6;
  const pd = pondD(x, z); if (pd < 4) { const t = sat((4 - pd) / 4); r = r * (1 - t) + 0.36 * t; g = g * (1 - t) + 0.36 * t; b = b * (1 - t) + 0.28 * t; }
  // roads and streets
  if (roadD(x, z) < 2.2) { r = 0.7; g = 0.62; b = 0.5; }
  for (const st of W.DV_STREETS) if (x > st.x0 && x < st.x1 && z > st.z0 && z < st.z1) { r = 0.72; g = 0.64; b = 0.52; break; }
  c.setRGB(r, g, b);
}
function dvSplat(x, z, h, sl, o) {
  let road = roadD(x, z) < 2.6 ? 0.8 : 0;
  if (!road) for (const st of W.DV_STREETS) if (x > st.x0 - 1 && x < st.x1 + 1 && z > st.z0 - 1 && z < st.z1 + 1) { road = 0.9; break; }
  const rock = sat(Math.max(mtnK(x, z) * 1.3 - 0.15, W.DV_BADK(x, z) * 0.8, craterK(x, z)) + (sl - 0.7) * 1.4);
  const salt = Math.max(W.DV_PANK(x, z), W.DV_GOLFK(x, z) * 0.6), dune = W.DV_DUNEK(x, z);
  o[0] = rock * (1 - road); o[1] = salt * (1 - road) * (1 - rock); o[2] = road; o[3] = dune * (1 - road) * (1 - rock);
  return 0.95 + W.noise(x / 90, z / 90) * 0.08;
}
// a twenty-mule team: two ore wagons and a water tank behind, ten pairs of mules on the jerk line
function muleTeam(b, hf, x, z, a) {
  const ca = Math.cos(a), sa = Math.sin(a), P = (u, v) => [x + u * ca - v * sa, z + u * sa + v * ca], yaw = Math.PI - a;
  const at = (u, v) => { const [px, pz] = P(u, v); return [px, hf(px, pz), pz]; };
  { const [wx, y, wz] = at(0, 0); K3.wagon(b, wx, y, wz, yaw, { ore: 0xe8e0d0, R: 1.1, L: 5.0, bed: 0x8a3a22 }); }
  { const [wx, y, wz] = at(0, 6.4); K3.wagon(b, wx, y, wz, yaw, { cover: true, R: 1.05, L: 4.8, bed: 0x6a5a3a }); }
  { const [wx, y, wz] = at(0, 11.8); K3.place(b, wx, y, wz, yaw, (l) => { for (let k = 0; k < 6; k++) l.geo(new T.CylinderGeometry(1.0, 1.0, 0.56, 12).rotateX(Math.PI / 2), 0, 1.95, -1.4 + k * 0.56, 1, 1, 1, k % 2 ? 0x7a5a3a : 0x6a4a30); for (const zz of [-1.6, 0, 1.6]) l.geo(new T.CylinderGeometry(1.08, 1.08, 0.14, 12).rotateX(Math.PI / 2), 0, 1.95, zz, 1, 1, 1, 0x2a2422); l.cyl(0, 3.05, 0, 0.25, 0.25, 0x2a2422, 8); l.box(0, 1.0, 0, 1.4, 0.2, 3.6, 0x4a3220); for (const s of [-1, 1]) for (const zz of [-1.2, 1.2]) K3.wheel(l, s * 1.2, 0.85, zz, 0.85, 0); }); }
  for (let k = 0; k < 10; k++) for (const du of [-0.7, 0.7]) { const [mx, y, mz] = at(du, -4.6 - k * 2.4); K3.mule(b, mx, y, mz, yaw, k % 3 === 0 ? 0x5a4636 : k % 3 === 1 ? 0x7a5a40 : 0x8a6a4a); }
  for (let k = 0; k < 10; k++) { const [x0, y0, z0] = at(0, -3.4 - k * 2.4), [x1, y1, z1] = at(0, -5.8 - k * 2.4); K3.beam(b, x0, y0 + 1.15, z0, x1, y1 + 1.15, z1, 0.07, 0x2a2420); }
}
// a beehive charcoal kiln: a stone dome with an arched door
function kiln(b, hf, x, z) { const y = hf(x, z), dome = new T.SphereGeometry(2.4, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2); b.geo(dome, x, y, z, 1, 1.5, 1, 0x9a8268); b.cyl(x, y + 0.45, z, 2.62, 0.9, 0x7a6a5a, 12, 2.5); b.cyl(x, y + 1.9, z, 2.34, 0.14, 0x5a4a3e, 12);
  b.box(x, y + 0.9, z + 2.35, 1.1, 1.8, 0.4, 0x1a1410); for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI; K3.rock(b, x + Math.cos(a) * 0.8, y + 1.55 + Math.sin(a) * 0.7, z + 2.45, 0.28, 0.28, 0.25, 0xb0a084, k); } for (const s of [-1, 1]) K3.rock(b, x + s * 0.85, y + 0.6, z + 2.45, 0.32, 0.6, 0.25, 0xa89478, s);
  b.cyl(x, y + 3.65, z, 0.42, 0.4, 0x4a3a30, 8, 0.34); }
function buildDeathValley(group, R) {
  const hf = R.height, r = D.rng(1849), WY = W.DV_WATER;
  G.STREETS.deathvalley = R.streets; G.SPLAT.deathvalley = dvSplat;
  G.ROADS.deathvalley = []; for (const P of W.DV_ROADS) for (let i = 1; i < P.length; i++) G.ROADS.deathvalley.push([P[i - 1], P[i]]);
  G.buildTerrainFor(hf, dvCol, group, R.buildings, 1e5, map);
  const b = new G.Builder(), glow = new G.Builder(), red = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) (G.rx.drawPhoenixBuilding || E.drawEast)(B, b, glow, hf, r, lights, group);
  // the springs and pools: still water a little below the banks
  { const wm = new T.MeshPhongMaterial({ color: 0x5a7a7a, specular: 0xb0c0c0, shininess: 80, emissive: 0x081010, transparent: true, opacity: 0.86 });
    for (const [px, pz, pr] of W.DV_PONDS) { const m = new T.Mesh(new T.CircleGeometry(pr + 1.5, 24).rotateX(-Math.PI / 2), wm); m.position.set(px, WY, pz); m.receiveShadow = true; group.add(m); } }
  // Furnace Creek: the ranch's alfalfa rows and the boardwalk; date palms come with the trees below
  for (let k = 0; k < 6; k++) { const x = W.DV_FC[0] - 62 + k * 4, z = W.DV_FC[1] + 52; b.box(x, hf(x, z) + 0.2, z, 0.3, 0.3, 22, 0x6a5a40); }
  { const y = hf(96, 0); for (const s of [-1, 1]) b.box(96 + s * 11, y + 0.18, 0, 1.6, 0.25, 54, 0x6a5038); }
  // the Harmony Borax Works: the boiling tanks on their stone base, the chimney, the drying vats; a team ready to roll
  { const [bx, bz] = W.DV_BORAX, y = hf(bx, bz);
    b.box(bx - 2, y + 1.0, bz + 6, 18, 2, 6, 0x9a8a74); for (let k = 0; k < 14; k++) K3.rock(b, bx - 10.4 + k * 1.3, y + 0.45 + (k % 2) * 0.3, bz + 9.1, 0.8, 0.55, 0.3, k % 3 ? 0xa89478 : 0x8a7660, k);
    for (let k = 0; k < 4; k++) { const tx = bx - 9 + k * 4.4; b.cyl(tx, y + 3.4, bz + 6, 1.55, 2.8, 0x54504e, 12, 1.7); for (const h of [2.3, 3.4, 4.7]) b.cyl(tx, y + h, bz + 6, 1.76, 0.18, 0x2a2422, 12); b.cyl(tx, y + 4.95, bz + 6, 0.9, 0.3, 0xe8e4d8, 10, 0.3); if (k) K3.beam(b, tx - 4.4, y + 4.3, bz + 6, tx, y + 4.3, bz + 6, 0.24, 0x8a5a30); }
    K3.stack(b, bx + 9, y, bz + 6, 0.75, 14, 0x7a4a36); for (let k = 0; k < 6; k++) { const x = bx - 14 + k * 5; b.box(x, y + 0.4, bz + 16, 4, 0.8, 3, 0x6a5440); b.box(x, y + 0.84, bz + 16, 3.6, 0.1, 2.6, 0xf0ecdc); K3.rock(b, x - 0.6, y + 0.95, bz + 15.6, 0.7, 0.3, 0.6, 0xf4f0e0, k); }
    for (let k = 0; k < 5; k++) K3.barrel(b, bx + 12 + (k % 3) * 1.1, y, bz + 9 + Math.floor(k / 3) * 1.1, 0.48, 1.2);
    muleTeam(b, hf, bx + 24, bz - 6, 0.25); }
  // Stovepipe Wells: the well, its stovepipe marker, a water trough
  { const [sx, sz] = W.DV_SW, y = hf(sx + 4, sz + 4); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; K3.rock(b, sx + 4 + Math.cos(a) * 1.15, y + 0.25 + (i % 2) * 0.45, sz + 4 + Math.sin(a) * 1.15, 0.36, 0.3, 0.36, 0x9a8a74, a); } b.cyl(sx + 4, y + 0.3, sz + 4, 0.95, 0.5, 0x10181a, 12); K3.stack(b, sx + 4, y, sz + 4, 0.26, 3.8, 0x2a2a2a); K3.skull(b, sx + 4, y + 2.9, sz + 4.36, 0, 0.9); b.box(sx + 8, y + 0.4, sz + 2, 4, 0.8, 1, 0x6a5038); b.box(sx + 8, y + 0.82, sz + 2, 3.7, 0.06, 0.75, 0x2a4a50); }
  // Panamint City: roofless stone walls up the canyon, the smelter's tall brick stack
  { const [px, pz] = W.DV_PANAMINT; for (let k = 0; k < 9; k++) { const x = px - 18 + (k % 3) * 12 + (r() - 0.5) * 3, z = pz - 14 + Math.floor(k / 3) * 12 + (r() - 0.5) * 3, y = hf(x, z), hh = 1.4 + r() * 2.4;
      if (Math.hypot(x - px, z - pz) < 8) continue; const L = 5 + r() * 2, a = r() * 0.4; b.box(x, y + hh / 2, z, L, hh, 0.6, 0x8a7a64, a); b.box(x + 2.6, y + hh / 2, z + 2, 0.6, hh * 0.8, 4, 0x8a7a64); for (let i = 0; i < 6; i++) { const t = (i / 5 - 0.5) * (L - 0.6); K3.rock(b, x + Math.cos(a) * t, y + hh + (i % 3 ? 0 : 0.25), z - Math.sin(a) * t, 0.55, 0.3 + (i % 2) * 0.2, 0.42, i % 2 ? 0x9a8a70 : 0x7a6a56, a + i); } K3.rock(b, x - 1, y + 0.2, z + 1.4, 0.7, 0.45, 0.6, 0x8a7a64, k); }
    const y = hf(px + 20, pz + 16); K3.stack(b, px + 20, y, pz + 16, 1.15, 18, 0x8a4a36); b.box(px + 20, y + 1.2, pz + 16, 5, 2.4, 5, 0x6a4a3a); }
  // the ten beehive kilns at Wildrose
  for (const [x, z] of W.DV_KILNSPOT) kiln(b, hf, x, z);
  // the Racetrack: dark stones at the end of long tracks in the dry mud
  { const [rx, rz] = W.DV_RACE; for (let k = 0; k < 22; k++) { const x = rx + (r() - 0.5) * 50, z = rz + (r() - 0.5) * 50, a = 0.8 + (r() - 0.5) * 0.6, L = 6 + r() * 16, y = hf(x, z);
      { const sx = 0.55 + r() * 0.4, sz = 0.5 + r() * 0.3; K3.rock(b, x, y + 0.28, z, sx, 0.48, sz, 0x5a504a, r() * 3); } b.box(x - Math.cos(a) * L / 2, y + 0.03, z - Math.sin(a) * L / 2, L, 0.04, 0.5, 0x8a7a66, -a); } }
  // the Church of the Black Noon: black canvas tents round the tabernacle, red hourglass banners
  { const [zx, zz] = W.DV_ZAB; for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28, x = zx - 26 + Math.cos(a) * 12, z = zz + 14 + Math.sin(a) * 9, y = hf(x, z);
      if (W.blocked(x, z, 2.5, map)) continue; K3.tent(b, hf, x, z, a + 1.57, 0x241c20); }
    for (let k = 0; k < 4; k++) { const x = zx - 36 + k * 6, z = zz + 2, y = hf(x, z); b.box(x, y + 2.5, z, 0.14, 5, 0.14, 0x2a2420); red.box(x + 0.6, y + 4.2, z, 1.2, 1.8, 0.04, 0xc01818); b.box(x + 0.6, y + 5.15, z, 1.35, 0.14, 0.14, 0x2a2420); b.geo(new T.CylinderGeometry(0.36, 0.36, 0.1, 10).rotateX(Math.PI / 2), x + 0.6, y + 4.35, z, 1, 1, 1, 0x0a0808); glow.geo(new T.TorusGeometry(0.4, 0.05, 4, 10), x + 0.6, y + 4.35, z + 0.06, 1, 1, 1, 0xffc040); K3.skull(b, x, y + 5.25, z, 0, 0.6); } }
  // the Widow's Mouth: a black arch in the mountainside hung with red webs
  { const { x, z } = W.DV_RAIDDOOR, y = hf(x, z - 4);
    for (const [dx, dy, dz, s, sy] of [[-6, 3, -8, 6, 0.8], [6, 3.4, -8, 6.4, 0.85], [0, 7, -9, 7, 0.6], [-11, 1.6, -5, 4, 0.7], [11, 1.8, -5, 4.2, 0.7]]) K3.rock(b, x + dx, y + dy, z + dz, s, s * sy, s * 0.8, 0x5a463a, dx, 1 + Math.abs(dx) % 4);
    b.geo(new T.CircleGeometry(3.4, 14, 0, Math.PI), x, y + 0.1, z - 3.4, 1, 1.4, 1, 0x060404);
    for (let k = 0; k < 6; k++) { const cx = x - 6 + k * 2.4, cy = y + 5 + r() * 2, cz = z - 3.4 + r(), R = 1.8 + r() * 1.2, a0 = r() * 3, P = (i, f) => { const a = a0 + i / 7 * 6.2832; return [cx + Math.cos(a) * R * f, cy + Math.sin(a) * R * f, cz]; };
      for (let i = 0; i < 7; i++) { K3.beam(red, cx, cy, cz, ...P(i, 1.25), 0.06, 0xd02828, 0.03); for (const f of [0.45, 0.85]) K3.beam(red, ...P(i, f), ...P(i + 1, f), 0.05, 0xe04040, 0.03); } }
    if (lights.n < 4) { const l = new T.PointLight(0xff3020, 16, 20, 2); l.position.set(x, y + 3, z - 2); group.add(l); G.townLights.push(l); lights.n++; } }
  // Ubehebe: Brother Ferrell's tent and fire on the south rim; the trail down
  { const { x, z } = W.DV_DOOR, y = hf(x + 10, z + 10); K3.tent(b, hf, x + 10, z + 10, -2.4, 0xc8b898); K3.crate(b, x + 7, hf(x + 7, z + 9), z + 9, 0.9, 0.5); glow.box(x + 8, y + 0.3, z + 6, 0.8, 0.4, 0.8, 0xff9040);
    for (let k = 0; k < 6; k++) b.box(x + (k - 2.5) * 1.6, hf(x, z) + 0.15, z - 2 - k * 0.6, 1.2, 0.3, 1.2, 0x2a2422); }
  // Badwater: a sign on a post at the edge of the pool; Dante's View: a cairn
  { const [wx, wz] = W.DV_BADWATER, y = hf(wx - 16, wz - 12); b.box(wx - 16, y + 1.2, wz - 12, 0.16, 2.4, 0.16, 0x4a3a2a); b.box(wx - 16, y + 2.4, wz - 12, 2.2, 0.8, 0.1, 0xd8c8a8); K3.skull(b, wx - 16, y + 3.05, wz - 11.9, 0, 1.0); }
  { const [dx, dz] = W.DV_DANTE, y = hf(dx, dz); for (let k = 0; k < 5; k++) K3.rock(b, dx, y + 0.45 + k * 0.6, dz, 0.95 - k * 0.14, 0.5, 0.95 - k * 0.14, 0x8a7662, k, 1 + k % 4); }
  K3.paint(b, hf);
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  group.add(red.mesh(new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x801010, emissiveIntensity: 0.6, side: T.DoubleSide })));
  const inst = instancer(group), place = placer(r, hf, map);
  { const lp = []; for (let z = -24; z <= 24; z += 12) for (const x of [86.6, 105.4]) lp.push([x, z]); E.lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.8, map) && !W.NPCS.some(n => n.map === map && Math.hypot(n.x - p[0], n.z - p[1]) < 2.5))); }
  const T0 = W.DV_TOWN, near = (p, d) => (x, z) => Math.hypot(x - p[0], z - p[1]) < d;
  const town = (x, z) => (x > T0.x0 - 8 && x < T0.x1 + 8 && z > T0.z0 - 8 && z < T0.z1 + 8) || near(W.DV_BORAX, 30)(x, z) || near(W.DV_SW, 20)(x, z) || near(W.DV_PANAMINT, 28)(x, z) ||
    near(W.DV_KILNS, 30)(x, z) || near(W.DV_RACE, 40)(x, z) || near([W.DV_ZAB[0] - 26, W.DV_ZAB[1] + 14], 20)(x, z) || near(W.DV_MOUTH, 16)(x, z) || near([W.DV_DOOR.x, W.DV_DOOR.z], 14)(x, z);
  const open = (x, z) => !town(x, z) && roadD(x, z) > 3 && !W.blocked(x, z, 1.5, map) && pondD(x, z) > 2 && !W.contestedAt(map, x, z) && W.DV_PANK(x, z) < 0.2 && W.DV_GOLFK(x, z) < 0.2;
  // date palms and cottonwoods at the ranch and the springs; mesquite along Salt Creek; pinyon and juniper high in the Panamints
  const palmTree = new T.BufferGeometry(); palmTree.userData.tree = 'palm';
  inst(palmTree, new T.MeshLambertMaterial({ color: 0xffffff }), place(40, (x, z) => open(x, z) && ranchK(x, z) > 0.2), (o, p) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.8 + r() * 0.4; o.scale.set(s, s * (0.9 + r() * 0.3), s); o.rotation.y = r() * 6.28; });
  E.scatterTrees(group, hf, r, map, place(60, (x, z) => open(x, z) && (pondD(x, z) < 12 || ranchK(x, z) > 0.1)), 'elm', false);
  const scrubTree = new T.BufferGeometry(); scrubTree.userData.tree = 'scrub';
  inst(scrubTree, new T.MeshLambertMaterial({ color: 0xffffff }), place(220, (x, z) => open(x, z) && (W.DV_CREEKD(x, z) < 20 || W.DV_DUNEK(x, z) > 0.2) && r() < 0.6), (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.5 + r() * 0.4; o.scale.set(s * 1.3, s * 0.7, s * 1.3); o.rotation.y = r() * 6.28; c.setRGB(0.48, 0.52, 0.3); });
  E.scatterTrees(group, hf, r, map, place(380, (x, z) => open(x, z) && hf(x, z) > 24 && W.DV_WESTK(x, z) > 0.4), 'pine', false);
  // a few cacti on the high fans
  const scrubGeo = new T.BufferGeometry(); scrubGeo.userData.tree = 'desertscrub';
  inst(scrubGeo, new T.MeshLambertMaterial({ color: 0xffffff }), place(240, (x, z) => open(x, z) && hf(x, z) > 6 && hf(x, z) < 22 && mtnK(x, z) < 0.5 && r() < 0.6), (o, p) => { o.position.set(p[0], hf(p[0], p[1]) - 0.05, p[1]); const s = 0.6 + r() * 0.5; o.scale.set(s, s, s); o.rotation.y = r() * 6.28; });
  // creosote and desert holly, far apart the way they grow
  inst(K3.bushGeo(), G.rx.vcol(G.windMatFor(0xffffff)), place(2600, (x, z) => open(x, z) && W.DV_BADK(x, z) < 0.3 && mtnK(x, z) < 0.6 && r() < 0.7), (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) - 0.2, p[1]); const s = 0.3 + r() * 0.6; o.scale.set(s, s * 0.7, s); o.rotation.y = r() * 6.28; const holly = r() < 0.35; c.setRGB(holly ? 0.72 : 0.44, holly ? 0.74 : 0.48, holly ? 0.68 : 0.26); });
  // pickleweed and arrowweed along Salt Creek and in the Devil's Cornfield, standing in clumps like corn shocks
  inst(K3.tuftGeo(0.42, 1.2, 6), vcol(G.windMatFor(0xffffff)), place(1600, (x, z) => (W.DV_CREEKD(x, z) < 12 || Math.hypot(x - W.DV_CORN[0], z - W.DV_CORN[1]) < 22 || (pondD(x, z) < 6 && pondD(x, z) > 0.5)) && !town(x, z) && roadD(x, z) > 2.5 && !W.blocked(x, z, 1, map)), (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) - 0.05, p[1]); const s = 0.6 + r() * 0.7; o.scale.set(s, s * (0.9 + r() * 0.6), s); o.rotation.y = r() * 6.28; const v = 0.85 + r() * 0.25, red = r() < 0.3; c.setRGB((red ? 0.6 : 0.5) * v, (red ? 0.36 : 0.56) * v, 0.3 * v); });
  // the Devil's Golf Course: jagged salt spikes; salt polygons' raised edges on the pan
  inst(new T.ConeGeometry(0.5, 1.4, 5, 1), new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), place(3600, (x, z) => W.DV_GOLFK(x, z) > 0.35 && !W.blocked(x, z, 0.8, map)), (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.5 + r() * 1.0; o.scale.set(s * (0.8 + r() * 0.6), s * (0.6 + r() * 0.8), s); o.rotation.set((r() - 0.5) * 0.7, r() * 6.28, (r() - 0.5) * 0.7); const v = 0.7 + r() * 0.3; c.setRGB(0.74 * v, 0.7 * v, 0.64 * v); });
  // boulders on the fans; black cinders at Ubehebe
  inst(K3.rockGeo(3), G.rx.vcol(new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true })), place(800, (x, z) => !town(x, z) && roadD(x, z) > 3 && !W.blocked(x, z, 1, map) && W.DV_PANK(x, z) < 0.1 && (mtnK(x, z) > 0.2 || craterK(x, z) > 0.3 || r() < 0.06)), (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) - 0.3, p[1]); const s = 0.5 + r() * r() * 3; o.scale.set(s * (0.8 + r() * 0.6), s * 0.6, s); o.rotation.set(r(), r() * 6.28, r() * 0.4);
    const ck = craterK(p[0], p[1]), v = 0.8 + r() * 0.3; c.setRGB((0.56 - 0.36 * ck) * v, (0.48 - 0.32 * ck) * v, (0.4 - 0.26 * ck) * v); });
  // red web strung in the canyons below the Widow's Mouth
  { const wb = new G.Builder(); for (let i = 0; i < 18; i++) { const x = W.DV_MOUTH[0] - 30 + (r() - 0.5) * 50, z = W.DV_MOUTH[1] + (r() - 0.5) * 50, y = hf(x, z); if (W.blocked(x, z, 1, map)) continue; wb.box(x, y + 2.5 + r() * 2, z, 5 + r() * 4, 3 + r() * 2, 0.04, 0xe8c8c8, r() * 3, 0, (r() - 0.5) * 0.4); }
    group.add(wb.mesh(new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.32, side: T.DoubleSide, emissive: 0x501010, depthWrite: false }))); }
}
G.regionStyles.deathvalley = buildDeathValley;

// ================= interiors =================
let ubBuilt = false, dwBuilt = false;
// rock along the cave walls: boulders, stalagmites and fallen slabs, so the rooms read as caves and not halls
function caveRocks(b, r, mapId, rooms, col, n) {
  rooms.forEach(q => { const per = Math.max(4, Math.round((q[2] - q[0] + q[3] - q[1]) / 10 * n));
    for (let k = 0; k < per; k++) {
      const side = Math.floor(r() * 4), t = r(); let x = side < 2 ? q[0] + t * (q[2] - q[0]) : side === 2 ? q[0] + 1.6 : q[2] - 1.6, z = side >= 2 ? q[1] + t * (q[3] - q[1]) : side === 0 ? q[1] + 1.6 : q[3] - 1.6;
      if (!W.inRooms(mapId, x, z, 0.2)) continue;
      const v = 0.8 + r() * 0.3, c = new T.Color(col[0] * v, col[1] * v, col[2] * v);
      if (r() < 0.45) { const hh = 3 + r() * 6; b.geo(new T.ConeGeometry(1 + r() * 1.4, hh, 5), x, hh / 2 - 0.2, z, 1, 1, 1, c, r() * 3); }
      else K3.rock(b, x, 0.5, z, 1.8 + r() * 3, 1 + r() * 2.2, 1.8 + r() * 3, c, r() * 3, 1 + (k % 4));
    } });
}
// a shaft of light: a soft, additive cone that casts no shadow
function lightShaft(grp, x, z, r0, h, col) {
  const m = new T.Mesh(new T.CylinderGeometry(r0 * 0.7, r0, h, 20, 1, true), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.16, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
  m.position.set(x, h / 2, z); grp.add(m);
}
function buildUbehebe() {
  ubBuilt = true; if (!G.rx.interior) return;
  const rooms = W.UBEHEBE, I = G.rx.interior('ubehebe', rooms, { seed: 1908, checker: false, wainscot: null,
    floor: (qi) => qi === 3 ? [0.8, 0.76, 0.68] : qi === 7 ? [0.3, 0.12, 0.12] : qi === 9 ? [0.24, 0.22, 0.2] : [0.22, 0.18, 0.17],
    wall: (qi) => qi === 3 ? [0.62, 0.58, 0.5] : qi === 4 || qi === 5 ? [0.2, 0.12, 0.1] : [0.26, 0.22, 0.2], ceil: (qi) => qi === 1 || qi === 9 ? 16 : qi === 7 ? 12 : 9, roof: [0.12, 0.1, 0.1],
    sconce: (qi) => qi === 3 || qi === 7 });
  const { b, glow, red, gold, r } = I;
  // the crater floor: cinder mounds, the cultists' rope ladders, their supply crates
  for (let k = 0; k < 10; k++) b.geo(new T.ConeGeometry(2 + r() * 2, 1.5 + r() * 1.5, 7), -28 + r() * 56, 0.7, -46 + r() * 38, 1, 1, 1, 0x1e1816, r() * 3);
  for (let k = 0; k < 6; k++) b.box(-26 + k * 10, 0.6, -8, 1.4, 1.2, 1.4, 0x5a4a34, r());
  // the borax cavern: white crusted walls, the stolen ore wagons, harness hung on the rock
  for (let k = 0; k < 3; k++) { const x = -40 + k * 30, z = -120; K3.wagon(b, x, 0, z, 0, { ore: 0xf0ece0 }); }
  for (let k = 0; k < 12; k++) b.geo(new T.ConeGeometry(0.4, 2 + r() * 2, 5), -58 + r() * 96, 1, -128 + r() * 34, 1, 1, 1, 0xe8e0d4, r() * 3);
  // the lava tube and the cinder chamber: glowing seams in the black rock, hot pools
  for (let k = 0; k < 14; k++) glow.box(-78 + r() * 46, 0.08, -188 + r() * 60, 0.3 + r() * 0.6, 0.06, 2 + r() * 5, 0xff5018, r() * 3);
  for (let k = 0; k < 4; k++) red.cyl(-100 + k * 22, 0.06, -230 + (k % 2) * 20, 3, 0.1, 0xc03010, 16);
  // the silk stair and the Herald's chapel: silk hangings, a great sundial whose shadow is wrong, black candles
  for (let k = 0; k < 10; k++) red.box(-50 + k * 9, 6, -270 + (k % 2) * 12, 1.2, 8, 0.05, 0xb01818);
  { const cx = 50, cz = -312; b.cyl(cx, 0.4, cz, 6, 0.8, 0x1a1414, 24); gold.box(cx, 2.4, cz, 0.3, 4, 3, 0xc8a040, 0, 0, -0.6); for (let k = 0; k < 12; k++) { const a = k * 0.5236; gold.box(cx + Math.cos(a) * 5, 0.85, cz + Math.sin(a) * 5, 0.3, 0.1, 0.8, 0xc8a040, -a); }
    for (let k = 0; k < 9; k++) { b.cyl(20 + k * 7.5, 1.0, -336, 0.12, 2, 0x0a0a0a, 6); glow.box(20 + k * 7.5, 2.1, -336, 0.1, 0.2, 0.1, 0xffa040); } }
  // the serpent's chamber: a shaft of white daylight down the vent, the venom pooled black on the floor, feathers of green and gold
  caveRocks(b, r, 'ubehebe', rooms, [0.24, 0.2, 0.19], 1.2);
  { const cx = 50, cz = -440; lightShaft(I.grp, cx, cz, 9, 18, 0xfff4d8); red.cyl(cx, 0.06, cz, 20, 0.1, 0x200404, 28);
    for (let k = 0; k < 24; k++) { const a = r() * 6.28, d = 8 + r() * 30; gold.box(cx + Math.cos(a) * d, 0.1, cz + Math.sin(a) * d, 0.5, 0.06, 1.6, r() < 0.5 ? 0x2a9a5a : 0xd8b040, a); }
    for (let k = 0; k < 8; k++) red.geo(new T.SphereGeometry(1.2 + r(), 8, 6), cx - 40 + r() * 80, 0.6, cz - 50 + r() * 100, 1, 0.6, 1, 0x8a0808); }
  I.done([[0, 9, -26, 0xffd0a0, 22, 46], [-60, 5, -210, 0xff5020, 26, 50], [50, 6, -312, 0xff3030, 22, 40], [50, 14, -440, 0xfff4d0, 34, 70]]);
}
function buildDeepWeb() {
  dwBuilt = true; if (!G.rx.interior) return;
  const rooms = W.DEEPWEB, I = G.rx.interior('deepweb', rooms, { seed: 1849, checker: false, wainscot: null,
    floor: (qi) => qi === 4 ? [0.34, 0.28, 0.22] : qi === 6 ? [0.28, 0.2, 0.2] : qi === 10 ? [0.2, 0.06, 0.06] : [0.24, 0.2, 0.18],
    wall: (qi) => qi === 10 ? [0.18, 0.08, 0.08] : qi === 8 ? [0.3, 0.24, 0.2] : [0.26, 0.22, 0.2], ceil: (qi) => qi === 10 ? 22 : qi === 6 || qi === 4 ? 16 : 12, roof: [0.08, 0.06, 0.06],
    sconce: () => false });
  const { b, glow, red, gold, r } = I;
  const silk = new G.Builder();
  caveRocks(b, r, 'deepweb', rooms, [0.26, 0.21, 0.19], 1.1);
  // the silk descent: webs across the shaft, the walls furred white with silk
  for (let k = 0; k < 16; k++) silk.box(-12 + r() * 24, 2 + r() * 8, -10 - k * 4.4, 8 + r() * 10, 4 + r() * 4, 0.05, 0xf0e8e8, r() * 0.4, (r() - 0.5) * 0.8, (r() - 0.5) * 0.6);
  // the cocoon cavern: cocoons hanging from the roof and lying in heaps, some the shape of people
  for (let k = 0; k < 22; k++) { const x = -46 + r() * 92, z = -136 + r() * 56, hang = r() < 0.5; silk.geo(new T.SphereGeometry(1, 8, 6), x, hang ? 8 + r() * 4 : 0.8, z, 0.9, 2 + r(), 0.9, 0xe8e0d8, r()); if (hang) silk.box(x, 13, z, 0.06, 6, 0.06, 0xe8e0d8); }
  // the cavern of the lost wagons: burned wagon frames of forty-nine, ox yokes, a trunk spilling cloth
  for (let k = 0; k < 6; k++) { const x = 110 + (k % 3) * 28, z = -122 - Math.floor(k / 3) * 56, a = r() * 6.28;
    b.box(x, 1.2, z, 2.4, 0.3, 5.6, 0x1e1612, a); for (let s = 0; s < 4; s++) b.box(x + (r() - 0.5) * 2, 2.2, z + (r() - 0.5) * 4, 0.16, 2.2, 0.16, 0x2a1e16, a, 0, (r() - 0.5) * 0.4);
    for (const dz of [-2, 2]) for (const s of [-1.3, 1.3]) if (k % 3 !== 1 || s > 0) K3.wheel(b, x + Math.sin(a) * dz + Math.cos(a) * s, 0.9, z + Math.cos(a) * dz - Math.sin(a) * s, 0.9, a, 0x3a2c20); }
  b.box(140, 0.5, -170, 2, 1, 1.4, 0x5a3a24); red.box(141, 0.3, -169, 1.6, 0.1, 2.6, 0x7a3a3a, 0.3);
  // the loom hall: three great looms of bone and black iron, threads of red running between them and up into the dark
  for (const [x, z] of [[80, -324], [140, -344], [200, -324]]) { for (const dx of [-9, 9]) b.box(x + dx, 7.5, z, 1.2, 15, 1.2, 0xd8d0c4); b.box(x, 14.6, z, 19.6, 1.2, 1.2, 0x2a2a2e); b.box(x, 1.4, z, 19.6, 1.2, 1.2, 0x2a2a2e);
    b.box(x, 0.6, z + 4, 18, 1.2, 6, 0x2a2420); for (let k = 0; k < 26; k++) red.box(x - 8.6 + k * 0.69, 8, z, 0.06, 13, 0.06, 0xd02020); }
  for (let k = 0; k < 10; k++) red.box(80 + r() * 120, 6 + r() * 8, -300 - r() * 70, 30 + r() * 30, 0.05, 0.05, 0xc01818, 0, r() * 3, (r() - 0.5) * 0.4);
  // the larder: things wrapped and stored, bones on the floor, the Consort's shed skins
  for (let k = 0; k < 16; k++) silk.geo(new T.SphereGeometry(1, 8, 6), 86 + r() * 108, 0.9, -444 - r() * 70, 1.2, 0.9, 2 + r(), 0xd8ccc0, r() * 3);
  for (let k = 0; k < 40; k++) b.box(84 + r() * 112, 0.08, -440 - r() * 76, 0.14, 0.12, 0.8 + r() * 0.8, 0xc8c0b0, r() * 6.28);
  // the Deep Web: a vast web filling the cavern, the hourglass carved into the floor, the Widow's eggs
  { const cx = 140, cz = -660; for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283; silk.box(cx + Math.cos(a) * 40, 12, cz + Math.sin(a) * 40, 80, 0.12, 0.12, 0xf0e0e0, 0, -a, 0.15); }
    for (let ring = 1; ring <= 6; ring++) for (let k = 0; k < 16; k++) { const a = (k + 0.5) / 16 * 6.283, d = ring * 13; silk.box(cx + Math.cos(a) * d, 12 + ring * 0.6, cz + Math.sin(a) * d, d * 0.42, 0.08, 0.08, 0xf0e0e0, 0, -a + Math.PI / 2); }
    for (const s of [-1, 1]) red.geo(new T.ConeGeometry(6, 9, 3), cx, 0.08, cz + s * 4.5, 1, 0.02, 1, 0x0a0000, s > 0 ? Math.PI : 0);
    for (let k = 0; k < 20; k++) { const a = r() * 6.28, d = 50 + r() * 30; red.geo(new T.SphereGeometry(0.9 + r() * 0.5, 8, 6), cx + Math.cos(a) * d, 0.7, cz + Math.sin(a) * d * 0.8, 1, 1.2, 1, 0xd8b8a0); } }
  I.grp.add(silk.mesh(new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.62, side: T.DoubleSide, emissive: 0x201414, depthWrite: false })));
  I.done([[0, 8, -40, 0xd0c0c0, 20, 48], [140, 8, -150, 0xffb070, 24, 52], [140, 10, -330, 0xff4030, 30, 64], [140, 16, -660, 0xff2010, 40, 90]]);
}
G.buildUbehebe = buildUbehebe; G.buildDeepWeb = buildDeepWeb;
const baseEnsure = G.ensureRegion;
G.ensureRegion = function (m) {
  if (m === 'ubehebe' && !ubBuilt) { try { buildUbehebe(); } catch (e) { console.error('ubehebe', e); } }
  if (m === 'deepweb' && !dwBuilt) { try { buildDeepWeb(); } catch (e) { console.error('deepweb', e); } }
  return baseEnsure ? baseEnsure(m) : undefined;
};

// ================= quest pickups (the Widow's hourglass and the serpent's feathers are in js/deathvalley-mobs.js) =================
const PICK = { dv_cotton: 1, dv_sac: 1 };
const baseModel = G.makeModel;
G.makeModel = function (info) {
  const L = (c, e) => new T.MeshLambertMaterial(Object.assign({ color: c }, e ? { emissive: e } : {}));
  if (info.k === 'o' && PICK[info.ty]) {
    const g = new T.Group();
    if (info.ty === 'dv_cotton') { const w = new T.Mesh(new T.IcosahedronGeometry(0.28, 1), L(0xf0ece4)); w.position.y = 0.25; w.scale.set(1.2, 0.8, 1); g.add(w);
      for (let k = 0; k < 3; k++) { const t = new T.Mesh(new T.BoxGeometry(0.02, 0.02, 0.6), L(0xd02020, 0x500808)); t.position.set(0, 0.25 + (k - 1) * 0.08, 0); t.rotation.y = k * 1.1; g.add(t); } }
    else { const s = new T.Mesh(new T.SphereGeometry(0.22, 10, 8), L(0xe8d8c8, 0x200808)); s.position.y = 0.6; s.scale.set(1, 1.3, 1); g.add(s); const st = new T.Mesh(new T.BoxGeometry(0.02, 0.7, 0.02), L(0xe8d8d8)); st.position.y = 1.0; g.add(st); }
    g.userData.h = 0.6; g.userData.obj = true; g.userData.spin = 0; return g;
  }
  return baseModel(info);
};
})();
