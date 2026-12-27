// SUNDOWN REACH - 0.49: drawing Mammoth Cave and the Echo Deep.
// Up top: the sinkhole plain in Kentucky woods, the Mammoth Cave Hotel and its village, the spur line, the Historic
// Entrance in the wall of its sinkhole with the guides' stair going down into the dark, and the Green River with its
// ferry. Below: the Echo Deep, a cave of tan limestone with a dark roof hung with stalactites; the saltpeter vats and
// log pipes in the Rotunda, the Giant's Coffin on Broadway, the doctor's stone huts, Echo River with its landing and
// johnboats, the Bottomless Pit with the prophet's pulpit and pews, and the Bone Hall heaped with the bones of the
// Ice Age. Thunderbone gets its own model: a mastodon skeleton with glowing eye sockets.
// Budget like every map: one merged mesh per material, instanced rocks and bones, at most four lights.
'use strict';
(() => {
const D = WWD, W = WWW;
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.rx || !G.rx.east) return;
const T = THREE, { placer, instancer, vcol } = G.rx;
const E = G.rx.east, { ribbon, lamps, rails, CONE8 } = E, K3 = G.rx.pulp;
const sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const TX = G.TEXSETS; if (TX) TX.mammoth = ['grass', 'granite', 'leaf', 'road', 'mud'];
if (window.ICONS && ICONS.map && ICONS.map.d_deep != null && ICONS.map.d_echodeep == null) ICONS.map.d_echodeep = ICONS.map.d_deep;

// ================= the surface =================
const sinkK = (x, z) => { let k = 0; for (const s of W.MC_SINKS) k = Math.max(k, sat(1 - Math.hypot(x - s[0], z - s[1]) / s[2])); return k; };
const riverD = (x, z) => z - W.MC_RIVER(x);
function mcCol(x, z, h, sl, c) {
  let r = 0.34, g = 0.46, b = 0.2; const n = W.noise(x / 24, z / 24) * 0.05; r += n; g += n; b += n * 0.5;
  const rock = sat(sinkK(x, z) * 1.6 - 0.4) + sat((riverD(x, z) + 40) / 20) * sat((-riverD(x, z) - 10) / 6);
  r = r * (1 - rock) + 0.62 * rock; g = g * (1 - rock) + 0.58 * rock; b = b * (1 - rock) + 0.5 * rock;
  const mud = sat((riverD(x, z) + 22) / 8); r = r * (1 - mud) + 0.42 * mud; g = g * (1 - mud) + 0.36 * mud; b = b * (1 - mud) + 0.26 * mud;
  for (const st of G.STREETS.mammoth || []) if (x > st.x0 && x < st.x1 && z > st.z0 && z < st.z1) { r = 0.56; g = 0.48; b = 0.36; break; }
  c.setRGB(r, g, b);
}
function mcSplat(x, z, h, sl, o) {
  let road = 0; for (const st of G.STREETS.mammoth) if (x > st.x0 - 1 && x < st.x1 + 1 && z > st.z0 - 1 && z < st.z1 + 1) { road = 0.9; break; }
  const rock = sat(sinkK(x, z) * 1.6 - 0.4 + sl * 0.6), mud = sat((riverD(x, z) + 22) / 8);
  o[0] = rock * (1 - road); o[1] = (1 - rock) * (1 - mud) * sat(0.25 + W.noise(x / 30, z / 30) * 0.6) * (1 - road); o[2] = road; o[3] = mud * (1 - road);
  return 0.95 + W.noise(x / 90, z / 90) * 0.08;
}
function buildMammoth(group, R) {
  const hf = R.height, r = D.rng(1849), map = 'mammoth', WY = W.MC_WATER;
  G.STREETS.mammoth = R.streets; G.SPLAT.mammoth = mcSplat; G.ROADS.mammoth = [];
  G.buildTerrainFor(hf, mcCol, group, R.buildings, 1e5, map);
  const b = new G.Builder(), glow = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) E.drawEast(B, b, glow, hf, r, lights, group);
  // the Green River
  { const pts = []; for (let x = -360; x <= 360; x += 8) pts.push([x, W.MC_RIVER(x)]); ribbon(group, E.waterMat(), pts, 30, () => WY); }
  // the spur line west out of Cave City, and the platform
  rails(b, hf, [[-60, -64], [-120, -64], [-200, -60], [-280, -52], [-360, -46]], 1.5);
  // the Historic Entrance: a limestone ledge over a dark mouth, the guides' wooden stair going down
  { const D0 = W.MC_DOOR, y = hf(D0.x, D0.z);
    for (let i = -3; i <= 3; i++) { const x = D0.x + i * 3.2, hh = 6 + r() * 3; const d = 4 + r() * 2, c = new T.Color(0.6 + r() * 0.06, 0.56, 0.48), a = r() * 0.3; b.box(x, y + 2 + hh / 2 - 1, D0.z - 4 - Math.abs(i) * 0.6, 3.6, hh, d, c, a); for (let k = 0; k < 3; k++) K3.rock(b, x + (k - 1) * 0.9, y + 1.6 + k * hh * 0.34, D0.z - 2.2 - Math.abs(i) * 0.6, 1.7, 1.0, 1.0, k % 2 ? 0xc0b498 : 0xa89c84, i + k * 2); }
    b.box(D0.x, y + 8.6, D0.z - 2.5, 20, 2.6, 6, 0x8a8070, 0, 0.12);
    b.box(D0.x, y + 2.4, D0.z - 3.2, 9, 6, 1, 0x0a0806); K3.skull(b, D0.x, y + 5.9, D0.z - 1.0, 0, 1.6);                        // the mouth: black
    for (let k = 0; k < 6; k++) b.box(D0.x, y + 0.2 - k * 0.35, D0.z - 0.2 - k * 0.6, 4.6, 0.25, 0.6, 0x5a4430);
    for (const s of [-1, 1]) { b.box(D0.x + s * 2.5, y + 1.2, D0.z, 0.12, 2.4, 0.12, 0x2a2a2e); b.box(D0.x + s * 2.5, y + 2.3, D0.z - 1.6, 0.08, 0.08, 3.4, 0x2a2a2e, 0, -0.35); }
    glow.box(D0.x + 3.6, y + 2.6, D0.z + 0.4, 0.4, 0.5, 0.4, 0xffd080); b.box(D0.x + 3.6, y + 1.2, D0.z + 0.4, 0.1, 2.4, 0.1, 0x2a2a2e);
    if (lights.n < 4) { const l = new T.PointLight(0xffb868, 22, 16, 2); l.position.set(D0.x + 3.6, y + 3, D0.z + 1); group.add(l); G.townLights.push(l); lights.n++; } }
  // the ferry: a flatboat on its rope across the river
  { const x = 96, z = W.MC_RIVER(96) - 4; b.box(x, WY + 0.3, z, 6, 0.6, 10, 0x6a5038); b.box(x, WY + 1, z - 4.6, 6, 0.8, 0.2, 0x5a4430); b.box(x, WY + 3, W.MC_RIVER(96), 0.06, 0.06, 40, 0x3a3020); for (const s of [-1, 1]) { for (let k = -2; k <= 2; k++) b.box(x + s * 2.9, WY + 1.05, z + k * 2.2, 0.18, 1.0, 0.18, 0x5a4430); b.box(x + s * 2.9, WY + 1.55, z, 0.14, 0.14, 9.4, 0x7a5a3a); } K3.barrel(b, x - 1.8, WY + 0.6, z + 3, 0.45, 1.1); K3.crate(b, x + 1.7, WY + 0.6, z + 3.4, 1.0, 0.3); for (const zz of [-20, 20]) b.box(x, hf(x, W.MC_RIVER(96) + zz) + 2, W.MC_RIVER(96) + zz, 0.3, 4, 0.3, 0x4a3a2a); }
  // the hotel lawn: a rail fence and benches
  for (const s of [-1, 1]) K3.fence(b, hf, s * 6, -14.5, s * 30, -14.5, null, { bay: 3, h: 1.1 });
  K3.paint(b, hf);
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  const lp = []; for (let x = -88; x <= 64; x += 16) lp.push([x, -16.5]); lp.push([-82, -40], [-82, -58], [24, 36], [36, 44]);
  lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.8, map) && !W.NPCS.some(n => n.map === map && Math.hypot(n.x - p[0], n.z - p[1]) < 2.5)));
  // the woods: oak, elm and cedar, thinning on the sinkhole plain; none in the village, the sinkholes or the river
  const place = placer(r, hf, map), H = W.MC_HUB;
  const town = (x, z) => x > H.x0 - 6 && x < H.x1 + 6 && z > H.z0 - 6 && z < H.z1 + 6;
  const land = (x, z) => !town(x, z) && sinkK(x, z) < 0.35 && riverD(x, z) < -18 && !W.blocked(x, z, 2, map) && Math.abs(z + 60) > 6;
  E.scatterTrees(group, hf, r, map, place(900, (x, z) => land(x, z) && (z < 60 || r() < 0.4)), 'oak', true);
  E.scatterTrees(group, hf, r, map, place(380, (x, z) => land(x, z) && r() < 0.8), 'elm', true);
  E.scatterTrees(group, hf, r, map, place(420, (x, z) => land(x, z) && (riverD(x, z) > -70 || r() < 0.4)), 'pine', false);
  // limestone breaking through in the sinkholes and along the bluffs
  const inst = instancer(group);
  inst(K3.rockGeo(3), G.rx.vcol(new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true })), place(520, (x, z) => (sinkK(x, z) > 0.3 && sinkK(x, z) < 0.9) || (riverD(x, z) > -40 && riverD(x, z) < -16 && r() < 0.6)), (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) + 0.2, p[1]); const s = 0.8 + r() * 2.2; o.scale.set(s, s * (0.4 + r() * 0.5), s * (0.6 + r() * 0.8)); o.rotation.y = r() * 6.28; const v = 0.85 + r() * 0.2; c.setRGB(0.66 * v, 0.62 * v, 0.54 * v); });
  // ferns and undergrowth
  inst(K3.tuftGeo(0.75, 0.85, 7), vcol(new T.MeshLambertMaterial({ color: 0xffffff })), place(1600, (x, z) => land(x, z) && r() < 0.8), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.05, p[1]); const s = 0.6 + r() * 0.9; o.scale.set(s * 1.4, s, s * 1.4); o.rotation.y = r() * 6.28; const v = 0.8 + r() * 0.3; c.setRGB(0.26 * v, 0.4 * v, 0.16 * v); });
}
G.regionStyles.mammoth = buildMammoth;

// ================= the Echo Deep =================
const CEIL = 15;
let echoBuilt = false;
function buildEcho() {
  echoBuilt = true;
  const map = 'echodeep', grp = G.mapGroup(map), rooms = W.ECHO, r = D.rng(1812);
  const sb = new G.Builder(), b = new G.Builder(), cb = new G.Builder(), glow = new G.Builder(), cold = new G.Builder();
  const PIT = W.ECHO_PIT, inPit = (x, z) => Math.hypot(x - PIT.x, z - PIT.z) < PIT.r + 1.5;
  const C3 = (rr, g, bb) => new T.Color(rr, g, bb);
  // the floor between the three ledges, round the Pit's mouth: seen, never walked (the rooms keep riders off it)
  const inHole = (x, z) => x > 101 && x < 129 && z > -339 && z < -289;
  for (let x = 102; x < 128; x += 4) for (let z = -338; z < -290; z += 4) { if (inPit(x + 2, z + 2)) continue; const v = 0.78 + r() * 0.3; sb.box(x + 2, -0.25, z + 2, 4, 0.5, 4, C3(0.2 * v, 0.18 * v, 0.17 * v)); }
  // floors (no tile twice where rooms overlap, none over the Pit), walls where an edge opens on nothing, the roof
  rooms.forEach((q, qi) => {
    const tone = qi === 12 ? [0.36, 0.33, 0.28] : qi >= 8 && qi <= 10 ? [0.2, 0.18, 0.17] : qi === 6 ? [0.22, 0.22, 0.21] : [0.3, 0.26, 0.21];
    for (let x = q[0]; x < q[2]; x += 4) for (let z = q[1]; z < q[3]; z += 4) {
      const cx = Math.min(x + 2, q[2] - 0.01), cz = Math.min(z + 2, q[3] - 0.01);
      if (rooms.slice(0, qi).some(p => cx > p[0] && cx < p[2] && cz > p[1] && cz < p[3])) continue;
      if (inPit(cx, cz)) continue;
      const v = 0.78 + r() * 0.3; sb.box(cx, -0.25 + r() * 0.08, cz, Math.min(4, q[2] - x), 0.5, Math.min(4, q[3] - z), C3(tone[0] * v, tone[1] * v, tone[2] * v));
    }
    const edge = (x0, z0, x1, z1, nx, nz) => {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 2.2);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
        if (W.inRooms(map, x + nx * 1.4, z + nz * 1.4)) continue;
        if (inPit(x + nx * 1.4, z + nz * 1.4) || inHole(x + nx * 1.4, z + nz * 1.4)) continue;
        const h = 9 + r() * 7, v = 0.78 + r() * 0.3, push = 1.2 + r() * 1.2;
        sb.box(x + nx * push, h / 2 - 0.5, z + nz * push, nx ? 2.6 + r() * 1.4 : len / n + 0.6, h, nz ? 2.6 + r() * 1.4 : len / n + 0.6, C3(0.44 * v, 0.39 * v, 0.32 * v), (r() - 0.5) * 0.25);
        if (r() < 0.35) sb.box(x + nx * (push - 1.2), 0.6 + r() * 0.6, z + nz * (push - 1.2), 1.4 + r() * 1.6, 1.2 + r(), 1.4 + r() * 1.6, C3(0.4 * v, 0.36 * v, 0.3 * v), r());   // flowstone at the foot of the wall
        if (qi >= 6 && r() < 0.06) cold.box(x + nx * 0.3, 1 + r() * 5, z + nz * 0.3, 0.4 + r() * 0.5, 0.6 + r(), 0.4 + r() * 0.5, 0x60c0b0, r(), r() * 0.5, r() * 0.5);   // glowing cave life
      }
    };
    edge(q[0], q[1], q[2], q[1], 0, -1); edge(q[0], q[3], q[2], q[3], 0, 1); edge(q[0], q[1], q[0], q[3], -1, 0); edge(q[2], q[1], q[2], q[3], 1, 0);
    // the roof, dark, with stalactites hanging from it
    cb.box((q[0] + q[2]) / 2, CEIL, (q[1] + q[3]) / 2, q[2] - q[0] + 6, 1.2, q[3] - q[1] + 6, C3(0.16, 0.14, 0.12));
    const ns = Math.round((q[2] - q[0]) * (q[3] - q[1]) / 90);
    for (let k = 0; k < ns; k++) { const x = q[0] + r() * (q[2] - q[0]), z = q[1] + r() * (q[3] - q[1]), L = 1.5 + r() * 3.2, v = 0.7 + r() * 0.3; cb.cyl(x, CEIL - 0.6 - L / 2, z, 0.05, L, C3(0.42 * v, 0.38 * v, 0.32 * v), 5, 0.3 + r() * 0.5); }
  });
  // the Historic Entrance stair coming down, and the guides' lanterns
  for (let k = 0; k < 8; k++) b.box(0, 3.6 - k * 0.45, 13 - k * 0.6, 6, 0.3, 0.7, 0x5a4430);
  glow.box(W.ECHO_EXIT.x, 3, W.ECHO_EXIT.z + 3.5, 5, 5, 0.3, 0xffe0a0);
  for (const [x, z] of [[-10, 0], [10, 0], [3, -20], [-3, -36]]) { b.box(x, 1.2, z, 0.12, 2.4, 0.12, 0x2a2a2e); glow.box(x, 2.6, z, 0.4, 0.5, 0.4, 0xffc070); }
  // the Rotunda: the War of 1812 saltpeter works, leaching vats and log pipes
  for (const [x, z] of W.ECHO_VATS) {
    b.box(x, 1.4, z, 6, 2.8, 10, 0x5a4632); b.box(x, 2.85, z, 5.4, 0.1, 9.4, 0x3a2e22); for (const s of [-1, 1]) { b.box(x, 2.9, z + s * 4.9, 6.2, 0.3, 0.3, 0x7a5a3a); b.box(x + s * 3, 2.9, z, 0.3, 0.3, 10, 0x7a5a3a); } for (const h of [0.6, 2.2]) b.box(x + (x > 0 ? -3.08 : 3.08), h, z, 0.1, 0.22, 10.1, 0x2a2624); K3.barrel(b, x + (x > 0 ? -4.2 : 4.2), 0, z + 3.4, 0.5, 1.2);
    for (let k = -2; k <= 2; k++) b.box(x + (x > 0 ? -3.05 : 3.05), 1.4, z + k * 2, 0.1, 2.9, 0.15, 0x3a2e22);
    b.box(x + (x > 0 ? -4 : 4), 0.6, z, 1.2, 1.2, 1.4, 0x4a3a2a);
  }
  for (const s of [-1, 1]) { b.box(s * 21, 4.6, -70, 0.5, 0.5, 44, 0x4a3828); for (let z = -90; z <= -50; z += 10) b.box(s * 21, 2.3, z, 0.3, 4.6, 0.3, 0x3a2e22); }
  b.box(0, 4.6, -46, 42, 0.5, 0.5, 0x4a3828);
  for (let k = 0; k < 14; k++) { const x = -30 + r() * 60, z = -96 + r() * 50; b.box(x, 0.1, z, 0.25, 0.2, 2 + r() * 3, 0x3a3020, r() * 3); }   // ox-cart ruts and scattered staves
  // Broadway and the Giant's Coffin
  sb.box(62, 2.6, -77.5, 20, 5.2, 5, C3(0.4, 0.36, 0.3), 0.04);
  for (let x = 40; x <= 84; x += 11) { b.box(x, 0.6, -64.6, 0.15, 1.2, 0.15, 0x2a2a2e); }
  // the Stone Huts: the doctor's consumptive ward, with cots and a lantern each
  for (const [x, z] of W.ECHO_HUTS) {
    const s = x < 115 ? 1 : -1, stone = C3(0.5, 0.46, 0.4);
    b.box(x - s * 3.5, 1.6, z, 0.8, 3.2, 8, stone); b.box(x, 1.6, z - 3.6, 7, 3.2, 0.8, stone); b.box(x, 1.6, z + 3.6, 7, 3.2, 0.8, stone);
    b.box(x + s * 3.3, 1.6, z - 2.6, 0.8, 3.2, 2.8, stone); b.box(x + s * 3.3, 1.6, z + 2.6, 0.8, 3.2, 2.8, stone);
    b.box(x - s * 1.4, 0.45, z - 1.6, 3, 0.25, 1.4, 0x7a6a52); b.box(x - s * 1.4, 0.25, z - 1.6, 2.8, 0.5, 1.2, 0x3a2e22); b.box(x - s * 1.4, 0.62, z - 1.6, 2.6, 0.1, 1.2, 0xc8c0b0);
    glow.box(x + s * 3.3, 3.5, z, 0.35, 0.45, 0.35, 0xffd890);
  }
  b.box(115, 0.9, -112, 6, 1.8, 3, 0x4a3a2a); b.box(115, 1.85, -112, 6.2, 0.12, 3.2, 0x2a2018);   // the doctor's desk
  // the Corkscrew: timber steps and a rope rail down
  for (let z = -118; z > -156; z -= 3) b.box(115, 0.08, z, 10, 0.16, 0.5, 0x4a3a2a);
  // Echo River: black water along the landing, the landing itself, johnboats tied up
  { const RV = W.ECHO_RIVER, pos = [], idx = [];
    for (let i = 0; i <= 30; i++) { const x = RV.x0 + (RV.x1 - RV.x0) * i / 30; pos.push(x, -0.7, RV.z + 6, x, -0.7, RV.z - 22); if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const wm = new T.Mesh(g, new T.MeshPhongMaterial({ color: 0x0c1a1e, specular: 0x5a8a90, shininess: 80, emissive: 0x02080a, transparent: true, opacity: 0.94 })); wm.receiveShadow = true; grp.add(wm);
    for (let x = 96; x <= 134; x += 2) b.box(x, 0.05, -233, 1.8, 0.2, 6, 0x5a4430);
    for (let x = 98; x <= 132; x += 8) b.box(x, 0.6, -230.2, 0.3, 1.4, 0.3, 0x3a2e22);
    for (const [x, ry] of [[88, 0.1], [104, -0.05], [140, 0.15]]) { b.box(x, -0.4, -242, 2.2, 0.6, 7, 0x4a3a28, ry); b.box(x, -0.05, -242, 1.8, 0.12, 6.4, 0x6a5038, ry); }
    for (let i = 0; i < 24; i++) { const x = RV.x0 + r() * (RV.x1 - RV.x0); cold.box(x, -0.62, RV.z - 2 - r() * 14, 0.12, 0.05, 0.4, 0x80e0d0, r() * 3); }   // blind fish glinting
  }
  // the Bottomless Pit: a black shaft, rim stones, and the prophet's pulpit and pews
  { const P = W.ECHO_PIT;
    b.cyl(P.x, -20, P.z, P.r + 1, 40, 0x020202, 20, P.r + 1);
    for (let k = 0; k < 28; k++) { const a = k / 28 * 6.283, rr = P.r + 1.6 + r() * 0.8, x = P.x + Math.cos(a) * rr, z = P.z + Math.sin(a) * rr; if (z > -276) continue; sb.box(x, 0.3, z, 1.6 + r(), 0.6 + r() * 0.5, 1.6 + r(), C3(0.32, 0.29, 0.25), a); }
    cold.cyl(P.x, -30, P.z, P.r * 0.5, 0.3, 0x40a090, 16);
    b.box(152, 0.8, -332, 4, 1.6, 3, 0x2a2018); b.box(152, 1.7, -332, 4.4, 0.15, 3.4, 0x3a2a1a); for (const s of [-1, 1]) glow.box(152 + s * 2.4, 1.9, -330.6, 0.18, 0.5, 0.18, 0xffc060);
    for (let row = 0; row < 3; row++) for (const x of [66, 78, 90, 140, 152, 164]) { b.box(x, 0.4, -284 + row * 0.01 - row * 0, 8, 0.15, 1.2, 0x3a2a1a); }
    for (let i = 0; i < 26; i++) { const x = 60 + r() * 110, z = -337 + r() * 62; if (inPit(x, z) || !W.inRooms(map, x, z, 0.5)) continue; glow.box(x, 0.35, z, 0.14, 0.4, 0.14, 0xffd070); }
  }
  // the Bone Hall: tusks, skulls and ribs of the Ice Age heaped round the Sleeper's bed
  for (let k = 0; k < 10; k++) { const a = r() * 6.283, x = 158 + Math.cos(a) * (14 + r() * 26), z = -440 + Math.sin(a) * (10 + r() * 20); if (!W.inRooms(map, x, z, 1)) continue;
    for (let s = 0; s < 4; s++) b.box(x + Math.sin(a) * s * 1.2, 0.5 + s * 0.6 - s * s * 0.1, z + Math.cos(a) * s * 1.2, 0.5, 0.5, 1.5, 0xe0d4b8, a, 0.4 - s * 0.25); }
  for (const [x, z] of [[104, -390], [212, -390], [104, -466], [212, -466], [130, -470], [186, -470]]) { b.cyl(x, 4, z, 1.6, 8, 0x6a6050, 7, 1.0); b.box(x, 8.4, z, 1.6, 1.6, 1.6, 0xe0d4b8, r()); }   // pillars topped with skulls
  // lamps: the Rotunda, the huts, Echo River, the Bone Hall
  for (const [x, y, z, col, i, d] of [[0, 6, -72, 0xffb060, 30, 40], [115, 5, -70, 0xe0d090, 26, 38], [115, 5, -205, 0x60c8c0, 26, 44], [158, 9, -430, 0xd0d8e8, 30, 56]]) { const l = new T.PointLight(col, i, d, 2); l.position.set(x, y, z); grp.add(l); G.townLights.push(l); }
  K3.paint(sb, 0, { dust: false }); K3.paint(b, 0, { dust: false });
  const sm = sb.mesh(); sm.receiveShadow = true; sm.castShadow = true; grp.add(sm);
  const bm = b.mesh(); bm.receiveShadow = true; bm.castShadow = true; grp.add(bm);
  const cm = cb.mesh(); cm.userData.roof = true; grp.add(cm);
  grp.add(glow.mesh(G.glowMat));
  grp.add(cold.mesh(new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x40c0b0, emissiveIntensity: 0.9 })));
  // instanced: stalagmites near the walls, rubble on the floors, bones in the Bone Hall
  const inst = instancer(grp), near = (x, z, m) => !W.inRooms(map, x, z, m);
  const scatter = (n, test) => { const out = []; let k = 0; while (out.length < n && k++ < n * 40) { const q = rooms[Math.floor(r() * rooms.length)], x = q[0] + r() * (q[2] - q[0]), z = q[1] + r() * (q[3] - q[1]); if (!inPit(x, z) && test(x, z)) out.push([x, z]); } return out; };
  inst(new T.ConeGeometry(1, 1, 6), new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), scatter(420, (x, z) => near(x, z, 2.2)), (o, p, c) => { const s = 0.5 + r() * 1.2, h = 1.5 + r() * 5; o.position.set(p[0], h / 2 - 0.2, p[1]); o.scale.set(s, h, s); o.rotation.y = r() * 6.28; const v = 0.75 + r() * 0.3; c.setRGB(0.5 * v, 0.45 * v, 0.37 * v); });
  inst(K3.rockGeo(2).clone().scale(0.5, 0.5, 0.5), G.rx.vcol(new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true })), scatter(600, (x, z) => near(x, z, 4) || r() < 0.15), (o, p, c) => { o.position.set(p[0], 0.05, p[1]); const s = 0.4 + r() * 1.3; o.scale.set(s, s * 0.6, s); o.rotation.set(r(), r() * 6.28, r()); const v = 0.7 + r() * 0.3; c.setRGB(0.42 * v, 0.38 * v, 0.32 * v); });
  { const rib = new G.Builder(); for (let s = 0; s < 5; s++) rib.box(0, 0.3 + Math.sin(s / 4 * 3.1) * 1.2, (s - 2) * 0.7, 0.18, 0.18, 0.9, 0xffffff, 0, 0.6 - s * 0.3); const ribs = []; for (let k = 0; k < 140; k++) { const x = 98 + r() * 120, z = -470 + r() * 88; if (Math.hypot(x - 158, z - 446) > 12) ribs.push([x, z]); }
    inst(rib.mesh().geometry, new T.MeshLambertMaterial({ color: 0xffffff }), ribs, (o, p, c) => { o.position.set(p[0], 0, p[1]); o.rotation.y = r() * 6.28; const s = 0.6 + r() * 0.9; o.scale.set(s, s, s); const v = 0.85 + r() * 0.15; c.setRGB(0.86 * v, 0.8 * v, 0.68 * v); }); }
  grp.visible = G.map === map;
  const p = G.preset; if (p) { for (const l of G.townLights || []) l.visible = p.lights; }
}
G.buildEcho = buildEcho;
const baseEnsure = G.ensureRegion;
G.ensureRegion = function (map) { if (map === 'echodeep' && !echoBuilt) { try { buildEcho(); } catch (e) { console.error('echodeep', e); } } return baseEnsure ? baseEnsure(map) : undefined; };

// ================= Thunderbone: a mastodon skeleton =================
function mastodon(o) {
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const bone = new T.MeshLambertMaterial({ color: o.col || 0xd8ccb0 }), dark = new T.MeshLambertMaterial({ color: 0x6a6050 }), eye = new T.MeshLambertMaterial({ color: 0x80fff0, emissive: 0x40e0d0, emissiveIntensity: 1.2 });
  const B = new T.BoxGeometry(1, 1, 1);
  const part = (m, x, y, z, sx, sy, sz, p, rx, ry, rz) => { const k = new T.Mesh(B, m); k.position.set(x, y, z); k.scale.set(sx, sy, sz); k.rotation.set(rx || 0, ry || 0, rz || 0); k.castShadow = true; (p || body).add(k); return k; };
  // spine, ribs and pelvis
  for (let i = 0; i < 9; i++) part(bone, 0, 3.6 + Math.sin(i / 8 * 3.1) * 0.5, -1.8 + i * 0.5, 0.35, 0.5, 0.42);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const z = -0.8 + i * 0.5; part(bone, s * 0.9, 3.0, z, 0.14, 1.6, 0.16, body, 0, 0, s * 0.35); part(bone, s * 1.2, 2.1, z, 0.14, 1.0, 0.16, body, 0, 0, -s * 0.15); }
  part(bone, 0, 3.4, -2.0, 1.6, 0.8, 0.9); part(dark, 0, 2.6, 0.5, 1.2, 0.2, 2.4);
  // the head: skull, glowing sockets, tusks curving out and up
  const head = new T.Group(); head.position.set(0, 3.7, 2.6); body.add(head);
  part(bone, 0, 0.3, 0.6, 1.5, 1.6, 1.4, head); part(bone, 0, -0.5, 1.2, 0.9, 0.8, 0.8, head);
  for (const s of [-1, 1]) { part(eye, s * 0.45, 0.55, 1.32, 0.22, 0.2, 0.06, head); for (let k = 0; k < 5; k++) part(bone, s * (0.5 + k * 0.12), -0.7 - k * 0.15 + k * k * 0.06, 1.4 + k * 0.5, 0.22 - k * 0.02, 0.22 - k * 0.02, 0.6, head, -0.4 + k * 0.28, s * 0.18, 0); }
  // legs: thick columns
  const legs = [];
  for (const [x, z] of [[-0.9, 1.4], [0.9, 1.4], [-0.9, -1.6], [0.9, -1.6]]) { const lg = new T.Group(); lg.position.set(x, 3.0, z); body.add(lg); part(bone, 0, -0.8, 0, 0.42, 1.6, 0.42, lg); part(bone, 0, -2.2, 0.05, 0.36, 1.4, 0.36, lg); part(bone, 0, -2.95, 0.15, 0.55, 0.2, 0.65, lg); legs.push(lg); }
  const tail = new T.Group(); tail.position.set(0, 3.4, -2.4); body.add(tail); for (let k = 0; k < 4; k++) part(bone, 0, -k * 0.3, -k * 0.35, 0.18, 0.18, 0.34, tail);
  body.userData.rig = { legs, head, tail }; root.userData.body = body;
  return root;
}
G.mastodon = mastodon;
const baseModel = G.makeModel;
G.makeModel = function (info) {
  if (info.k === 'm' || info.k === undefined) { const d = D.MOBS[info.ty]; if (d && d.model === 'mastodon') { const m = mastodon({ col: d.col }), s = info.sc || 1; m.scale.setScalar(s); m.userData.h = 5.6 * s; return m; } }
  return baseModel(info);
};
})();
