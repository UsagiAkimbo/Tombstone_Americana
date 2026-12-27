// SUNDOWN REACH - 0.36: drawing the Midwest. The Illinois Prairie (Ottawa's courthouse and Canal Saloon, the Illinois and
// Michigan Canal with its lock and mule-drawn boats, the Rock Island line, tallgrass and corn, oak groves, the sandstone
// canyons and Starved Rock over the river, the Pinkerton camp, Joliet's limestone penitentiary and its quarry) and Chicago
// two years after the fire (iron fronts and the scaffolded Court House, the swing bridges over the river, schooners and
// the lighthouse, the lakefront trestle, the Burnt District's shells and chimneys around the Water Tower, the West Side
// lumber yards and the stock yards' pens). Same budget as the other homelands: one merged mesh for the buildings, one for
// the glowing windows, instanced plants and lamps, at most four lights per map.
'use strict';
(() => {
const D = WWD, W = WWW;
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.rx || !G.rx.east || !G.rx.south) return;
const T = THREE, { placer, instancer, windows, pick, vcol } = G.rx;
const E = G.rx.east, Sx = G.rx.south, { roofAt, GABLE, CONE8, CONE4, HEMI, lamps, ship, rails, ribbon, IRON, SLATE, SHINGLE, WIN } = E;
const sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const TX = G.TEXSETS; if (TX) { TX.prairie = ['grass', 'redrock', 'leaf', 'road', 'mud']; TX.chicago = ['grass', 'mud', 'ash', 'flagstone', 'cobble']; }
const LIME = 0xc8c0a8, LIMED = 0xa8a08a, CLAP = [0xe8e2d2, 0xd8d0bc, 0xc8b89a, 0xb0a890, 0xd0c0a0, 0x9a8a72], CHAR = 0x2a2420;
const K = G.rx.kinds, K3 = G.rx.pulp;

// ---------------- building kinds ----------------
// a two-storey false-front saloon: the square front hides a gable roof, a porch on posts, a sign and lamplit windows
K.saloon = (F, c) => {
  const { r, L, Dp, v, h } = c, col = pick(r, CLAP), hh = Math.min(h, 8);
  F.box(0, hh / 2, 0, L, hh, Dp, col); roofAt(F, GABLE, 0, hh - 1.4, -0.6, L - 0.2, 2.6, Dp - 1.2, SHINGLE);
  F.box(0, hh + 1.0, v - 0.1, L, 2.4, 0.3, col); F.box(0, hh + 2.25, v, L + 0.3, 0.2, 0.5, 0x5a4434);
  F.box(0, hh * 0.62, v + 0.15, L * 0.7, 1.0, 0.1, 0x3a2a1a); F.box(0, hh * 0.62, v + 0.2, L * 0.66, 0.8, 0.05, 0xe0c070);   // the name board
  for (let i = 0, u = -L * 0.29; u < L * 0.3; i++, u += L * 0.062) if (i % 5 !== 3) { F.box(u, hh * 0.62, v + 0.245, L * 0.034, 0.52, 0.03, 0x5a1c12); F.box(u + (i % 2) * L * 0.008, hh * 0.62 + (i % 3 - 1) * 0.12, v + 0.265, L * 0.018, 0.14, 0.02, 0xe0c070); }
  F.box(0, 3.2, v + 1.4, L, 0.16, 2.8, SHINGLE, 0.1); for (let i = 0; i <= 4; i++) F.box(-L / 2 + 0.2 + i * (L - 0.4) / 4, 1.6, v + 2.7, 0.2, 3.2, 0.2, 0x5a4434);
  F.box(0, 0.2, v + 1.4, L, 0.4, 2.8, 0x6a5440);
  F.box(0, 1.3, v + 0.06, 1.8, 2.6, 0.1, 0x3a2414); F.glow(-L / 4, 1.6, v + 0.06, 2.2, 1.6, 0.06, 0xffc070); F.glow(L / 4, 1.6, v + 0.06, 2.2, 1.6, 0.06, 0xffc070);
  windows(F, 1, hh - 3.2, 3, 3.2, WIN, 0xe8e0d0);
  // carved corbels, a longhorn skull over the doors, bat-wing doors, barrels and a hitching rail
  for (let i = 0; i <= 6; i++) F.box(-L / 2 + 0.3 + i * (L - 0.6) / 6, hh + 1.95, v + 0.2, 0.22, 0.42, 0.34, 0x5a4434);
  { const [sx, sz] = F.P(0, v + 0.38), [ox, oz] = F.P(0, v + 1.38), yaw = Math.atan2(ox - sx, oz - sz);
    K3.skull(c.b, sx, F.y + hh + 1.05, sz, yaw, 1.5);
    for (const s of [-1, 1]) { F.box(s * 0.42, 1.25, v + 0.16, 0.78, 1.3, 0.08, 0x8a5a34); F.box(s * 0.42, 1.95, v + 0.16, 0.6, 0.16, 0.09, 0x8a5a34); }
    const [bx, bz] = F.P(-L / 2 + 0.9, v + 1.0); K3.barrel(c.b, bx, F.y + 0.4, bz, 0.42, 1.05); const [cx, cz] = F.P(L / 2 - 0.9, v + 1.0); K3.barrel(c.b, cx, F.y + 0.4, cz, 0.42, 1.05);
    F.box(L / 4, 1.15, v + 3.4, L * 0.3, 0.16, 0.16, 0x6a5440); for (const s of [-1, 1]) F.box(L / 4 + s * L * 0.14, 0.62, v + 3.4, 0.18, 1.2, 0.18, 0x5a4434); }
  if (F.label) c.lamp(0, 3, v + 2.6);
};
// a wooden grain elevator by the canal: a tall bin house with a headhouse on top and spouts to the boats
K.elevator = (F, c) => {
  const { b, L, Dp, v, h } = c, col = 0x8a6a48;
  F.box(0, h / 2, 0, L, h, Dp, col); roofAt(F, GABLE, 0, h, 0, L + 0.4, 2.4, Dp + 0.4, 0x5a5a58);
  const [X, Z] = F.P(0, -1); b.box(X, F.y + h + 3.4, Z, L * 0.5, 3.0, Dp * 0.5, col); b.geo(GABLE, X, F.y + h + 4.9, Z, L * 0.54, 1.4, Dp * 0.54, 0x5a5a58);
  for (let i = 0; i < 3; i++) F.box(0, 3 + i * 5, v + 0.06, 1.0, 1.4, 0.08, 0x3a2a1a);
  F.box(L / 4, h - 4, v + 2.6, 0.4, 0.4, 5.4, 0x6a5038, 0.7); F.glow(-L / 4, 2, v + 0.06, 1, 1.2, 0.06, WIN);
  // board-and-batten ribs, a painted name band, the loading door, a lightning rod with its blue spark
  for (let i = 0; i <= Math.floor(L / 1.4); i++) { const u = -L / 2 + i * L / Math.floor(L / 1.4); F.box(u, h / 2, v + 0.05, 0.16, h, 0.12, 0x6a4a30); F.box(u, h / 2, -v - 0.05, 0.16, h, 0.12, 0x6a4a30); }
  F.box(0, h - 1.6, v + 0.14, L * 0.86, 1.5, 0.1, 0x8a2a1e); for (let i = 0; i < 7; i++) F.box(-L * 0.33 + i * L * 0.11, h - 1.6, v + 0.21, L * 0.06, 0.8 - (i % 3) * 0.12, 0.04, 0xe8d8a8);
  F.box(0, 1.6, v + 0.12, 2.4, 3.2, 0.1, 0x3a2414); F.box(0, 3.35, v + 0.18, 3.0, 0.3, 0.3, 0x5a4030);
  b.cyl(X, F.y + h + 6.6, Z, 0.06, 2.6, 0x2e2826, 5); c.glow.box(X, F.y + h + 8.0, Z, 0.22, 0.22, 0.22, 0x80d8ff); K3.beam(b, X - 0.8, F.y + h + 6.2, Z, X + 0.8, F.y + h + 6.2, Z, 0.09, 0x2e2826);
};
// the Joliet penitentiary: castellated limestone walls with corner towers, a Gothic front with a central keep, the cellhouse inside
K.prison = (F, c) => {
  const { b, glow, L, Dp, v, h } = c, wh = Math.min(h, 9);
  for (const s of [-1, 1]) { F.box(s * (L / 2 - 0.8), wh / 2, 0, 1.6, wh, Dp, LIME); F.box(0, wh / 2, s * (v - 0.8), L, wh, 1.6, LIME); }
  for (let i = 0; i < Math.floor(L / 2.4); i++) for (const vv of [-v + 0.8, v - 0.8]) F.box(-L / 2 + 1.2 + i * 2.4, wh + 0.5, vv, 1.2, 1.0, 1.7, LIME);   // battlements
  for (let i = 0; i < Math.floor(Dp / 2.4); i++) for (const s of [-1, 1]) F.box(s * (L / 2 - 0.8), wh + 0.5, -v + 1.2 + i * 2.4, 1.7, 1.0, 1.2, LIME);
  for (const su of [-1, 1]) for (const sv of [-1, 1]) { const [X, Z] = F.P(su * (L / 2 - 1.5), sv * (v - 1.5)); b.box(X, F.y + (wh + 4) / 2, Z, 4, wh + 4, 4, LIMED); b.geo(CONE4, X, F.y + wh + 5.2, Z, 3.2, 2.4, 3.2, SLATE); glow.box(X, F.y + wh + 2.4, Z, 4.1, 0.6, 1.2, 0xffd890); }
  // the front building and keep
  F.box(0, (wh + 3) / 2, v - 4, L * 0.45, wh + 3, 6, LIME); for (let i = 0; i < 9; i++) F.box(-L * 0.225 + 0.6 + i * (L * 0.45 - 1.2) / 8, wh + 3.5, v - 1.1, 1.0, 1.0, 0.6, LIME);
  const [kx, kz] = F.P(0, v - 4); b.box(kx, F.y + (wh + 10) / 2, kz, 7, wh + 10, 7, LIMED); for (const s of [-1, 1]) for (const t of [-1, 1]) b.box(kx + s * 3.2, F.y + wh + 10.8, kz + t * 3.2, 1.1, 1.6, 1.1, LIMED);
  glow.box(kx, F.y + wh + 7, kz, 7.1, 1.2, 1.8, 0xffd890);
  F.box(0, 2.4, v + 0.08, 4, 4.8, 0.2, 0x2a2420); F.box(0, 4.9, v + 0.1, 4.6, 0.3, 0.3, LIMED);
  for (let i = 0; i < 6; i++) for (let f = 0; f < 2; f++) F.glow(-L * 0.2 + 1.5 + i * (L * 0.4 - 3) / 5, 3.5 + f * 4, v - 0.94, 0.6, 1.4, 0.06, i % 2 ? WIN : 0xffe0a0);
  // the cellhouse in the yard
  const [cx, cz] = F.P(0, -2); b.box(cx, F.y + 5, cz, F.L === F.w ? L * 0.55 : Dp * 0.4, 10, F.L === F.w ? Dp * 0.4 : L * 0.55, LIMED);
};
// a burned shell: broken brick walls, black window holes, a chimney left standing, rubble in the cellar
K.ruin = (F, c) => {
  const { r, L, Dp, v, h } = c, col = pick(r, [0x6a3a2e, 0x5a342a, 0x7a5a4a, 0x8a7a6a]), hh = Math.min(h, 9);
  const wall = (u, vv, len, along, hgt) => {
    const n = Math.max(1, Math.round(len / 3)), seg = len / n;
    for (let i = 0; i < n; i++) { if (r() < 0.18) continue; const t = -len / 2 + seg * (i + 0.5), sh = hgt * (0.35 + r() * 0.65);
      if (along) F.box(u + t, sh / 2, vv, seg, sh, 0.6, r() < 0.3 ? CHAR : col); else F.box(u, sh / 2, vv + t, 0.6, sh, seg, r() < 0.3 ? CHAR : col);
      if (sh > 3.2 && along) F.box(u + t, sh - 1.6, vv + (vv > 0 ? 0.31 : -0.31), seg * 0.45, 1.6, 0.04, 0x141210); }
  };
  wall(0, v - 0.3, L, true, hh); wall(0, -v + 0.3, L, true, hh * 0.7); wall(-L / 2 + 0.3, 0, Dp, false, hh * 0.8); wall(L / 2 - 0.3, 0, Dp, false, hh * 0.6);
  for (let i = 0; i < 9; i++) { const [X, Z] = F.P((r() - 0.5) * (L + 1), v + 0.6 - r() * 1.6); K3.rock(c.b, X, F.y + 0.3, Z, 0.5 + r() * 0.5, 0.35, 0.5 + r() * 0.4, i % 3 ? col : 0x2a2420, r() * 6); }
  for (let i = 0; i < 3; i++) { const [X, Z] = F.P((i - 1) * L * 0.24, 0); K3.beam(c.b, X - 2.2, F.y + 0.2, Z + i - 1, X + 1.6, F.y + 2.2 + i * 0.5, Z - i + 1, 0.26, 0x1a1412); }
  F.box(L * 0.25 * (r() < 0.5 ? 1 : -1), (hh + 3) / 2, -v * 0.3, 1.0, hh + 3, 1.0, col);
  for (let i = 0; i < 5; i++) F.box((r() - 0.5) * (L - 3), 0.4, (r() - 0.5) * (Dp - 3), 1.5 + r() * 2, 0.8 + r() * 0.6, 1.5 + r() * 2, r() < 0.5 ? 0x3a3430 : col, r());
  if (F.label) { const [X, Z] = F.P(0, 0); c.glow.box(X, F.y + 0.6, Z, 3, 0.4, 3, 0xff6a20); }
};
// the Chicago Water Tower: castellated limestone, a square base with corner turrets and a slender tower in the middle
K.watertower = (F, c) => {
  const { b, glow, L, Dp, v, h } = c, base = 8;
  F.box(0, base / 2, 0, L, base, Dp, LIME); for (const su of [-1, 1]) for (const sv of [-1, 1]) { const [X, Z] = F.P(su * (L / 2 - 0.8), sv * (v - 0.8)); b.cyl(X, F.y + (base + 3) / 2, Z, 0.9, base + 3, LIME, 8); b.geo(CONE8, X, F.y + base + 4, Z, 1.0, 2.0, 1.0, LIMED); }
  for (let i = 0; i < 5; i++) for (const vv of [-v, v]) F.box(-L / 2 + 1.6 + i * (L - 3.2) / 4, base + 0.5, vv, 0.8, 1.0, 0.4, LIME);
  const [X, Z] = F.P(0, 0), th = h - base;
  b.box(X, F.y + base + 2, Z, 5, 4, 5, LIME); b.cyl(X, F.y + base + 4 + th * 0.4, Z, 1.6, th * 0.8, LIME, 8, 1.9);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; b.cyl(X + Math.cos(a) * 1.9, F.y + base + 4 + th * 0.8 + 0.6, Z + Math.sin(a) * 1.9, 0.25, 1.2, LIMED, 6); }
  b.cyl(X, F.y + base + 4 + th * 0.8 + 1.6, Z, 1.2, 2.0, LIME, 8); b.geo(CONE8, X, F.y + base + 6 + th * 0.8 + 1.4, Z, 1.3, 2.8, 1.3, 0x4a4a4e);
  for (let i = 0; i < 4; i++) glow.box(X + (i === 0 ? 1.95 : i === 1 ? -1.95 : 0), F.y + base + 4 + th * 0.5, Z + (i === 2 ? 1.95 : i === 3 ? -1.95 : 0), i < 2 ? 0.1 : 0.8, 2.0, i < 2 ? 0.8 : 0.1, 0xffd890);
  F.box(0, 2.2, v + 0.08, 2.4, 4.4, 0.12, 0x2a2018); windows(F, 1, 4.4, 3, 2.8, WIN, LIMED);
};
// a long stock-yard shed: plank walls, a low roof, open bays
K.shed = (F, c) => {
  const { L, Dp, v, h } = c, hh = Math.min(h, 6);
  F.box(0, hh / 2, 0, L, hh, Dp, 0x7a5a3e); roofAt(F, GABLE, 0, hh, 0, L + 0.8, 2.2, Dp + 1.2, 0x5a5048);
  const n = Math.max(2, Math.floor(L / 5)); for (let i = 0; i < n; i++) F.box(-L / 2 + (i + 0.5) * L / n, 1.6, v + 0.06, 3.0, 3.2, 0.08, 0x2a2018);
  for (let i = 0; i <= n; i++) F.box(-L / 2 + i * L / n, hh / 2, v + 0.14, 0.36, hh, 0.22, 0x5a3e28);
  for (let i = 0; i < n; i++) { const u = -L / 2 + (i + 0.5) * L / n; F.box(u, 3.5, v + 0.2, 3.4, 0.24, 0.3, 0x5a3e28); }
  const [X, Z] = F.P(L / 2 - 2, 0); K3.stack(c.b, X, F.y + hh, Z, 0.55, 6, 0x6a3a2a);
};

// ---------------- shared bits ----------------
function grassGeo() {
  if (G._prairieGrass) return G._prairieGrass;
    const fl = new G.Builder(); fl.cyl(0, 0.45, 0, 0.03, 0.9, 0x5a7a3a, 3); fl.geo(new T.IcosahedronGeometry(0.16, 0), 0, 0.95, 0, 1, 0.7, 1, 0xffffff);
  return (G._prairieGrass = { tuft: K3.tuftGeo(0.5, 1.5, 8), flower: fl.mesh().geometry });
}
function deadTrees(b, hf, pts, r) { for (const [x, z] of pts) { const y = hf(x, z), hh = 4 + r() * 4; b.cyl(x, y + hh / 2, z, 0.18, hh, CHAR, 5, 0.32); for (let k = 0; k < 2; k++) { const a = r() * 6.28; b.box(x + Math.cos(a) * 0.8, y + hh * (0.55 + k * 0.2), z + Math.sin(a) * 0.8, 0.12, 0.12, 2.0, CHAR, Math.PI / 2 - a, 0.6); } } }
const tent = (b, hf, x, z, ry, col) => K3.tent(b, hf, x, z, ry, col);
const fenceLine = (b, hf, x0, z0, x1, z1, col) => K3.fence(b, hf, x0, z0, x1, z1, col, { split: !col, skull: !col });
const freshWater = () => new T.MeshPhongMaterial({ color: 0x4a6a6e, specular: 0x8aa0a8, shininess: 70, emissive: 0x081418, transparent: true, opacity: 0.88 });
const lakeWater = () => new T.MeshPhongMaterial({ color: 0x3e6a7a, specular: 0x9ab8c4, shininess: 80, emissive: 0x08161c, transparent: true, opacity: 0.9 });

// ================= the Illinois Prairie =================
const FIELDS = [[-112, -50, -58, 30], [-44, -170, 30, -122], [100, -220, 170, -176]];
const fieldAt = (x, z) => FIELDS.some(f => x > f[0] && x < f[2] && z > f[1] && z < f[3]);
const woodsW = (x, z) => sat((W.noise(x / 55 + 7, z / 55) - 0.1) * 2.2) * 0.9 + sat((26 - Math.abs(z - W.PRA_RIVER(x))) / 40) * 0.6;
function prairieCol(x, z, h, sl, c) {
  let r = 0.44, g = 0.5, b = 0.24; const n = W.noise(x / 26, z / 26) * 0.05; r += n; g += n; b += n * 0.5;
  const bl = W.PRA_BLUFF(x, z), bt = Math.hypot(x - W.PRA_BUTTE[0], z - W.PRA_BUTTE[1]) < W.PRA_BUTTE[2] + 3 ? 1 : 0;
  const rock = sat(Math.max(bl > 0.3 ? (sl - 0.35) * 2.2 : 0, bt * sat((sl - 0.3) * 3)));
  r = r * (1 - rock) + 0.72 * rock; g = g * (1 - rock) + 0.56 * rock; b = b * (1 - rock) + 0.38 * rock;
  const q = W.PRA_QUARRY, dq = Math.hypot(x - q[0], z - q[1]); if (dq < q[2]) { const k = sat((q[2] - dq) / 6); r = r * (1 - k) + 0.72 * k; g = g * (1 - k) + 0.7 * k; b = b * (1 - k) + 0.64 * k; }
  const wet = sat((1.2 - h) / 1.4); r = r * (1 - wet) + 0.34 * wet; g = g * (1 - wet) + 0.32 * wet; b = b * (1 - wet) + 0.22 * wet;
  const wd = woodsW(x, z) * (1 - rock); r -= wd * 0.08; g -= wd * 0.04; b -= wd * 0.04;
  if (fieldAt(x, z)) { const f = Math.floor((x + 400) / 16) % 3; if (f === 0) { r += 0.12; g += 0.08; } else if (f === 1) { r += 0.2; g += 0.12; b -= 0.02; } }
  for (const s of G.STREETS.prairie || []) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) { r = 0.5; g = 0.44; b = 0.34; break; }
  if (Sx.segD(x, z, W.PRA_ROAD) < 2.8 || Sx.segD(x, z, W.PRA_TRACK) < 2.2 || Sx.segD(x, z, W.PRA_LANE) < 2) { r = 0.5; g = 0.44; b = 0.34; }
  c.setRGB(r, g, b);
}
function prairieSplat(x, z, h, sl, o) {
  let road = 0; for (const s of G.STREETS.prairie) if (x > s.x0 - 1 && x < s.x1 + 1 && z > s.z0 - 1 && z < s.z1 + 1) { road = 0.95; break; }
  if (!road) { const d = Math.min(Sx.segD(x, z, W.PRA_ROAD), Sx.segD(x, z, W.PRA_TRACK) + 0.6, Sx.segD(x, z, W.PRA_LANE) + 0.8); road = 0.85 * sat((3.4 - d) / 1.4); }
  const bl = W.PRA_BLUFF(x, z), bt = Math.hypot(x - W.PRA_BUTTE[0], z - W.PRA_BUTTE[1]) < W.PRA_BUTTE[2] + 3 ? 1 : 0;
  const rock = sat(Math.max(bl > 0.3 ? (sl - 0.3) * 2.4 : 0, bt * sat((sl - 0.25) * 3)));
  const wet = sat((1.4 - h) / 1.2) + sat((8 - Math.abs(z - W.PRA_CANAL_Z)) / 4) * 0.5;
  o[0] = rock * (1 - road); o[1] = woodsW(x, z) * (1 - rock) * (1 - road) * 0.8; o[2] = road; o[3] = sat(wet) * (1 - rock) * (1 - road);
  return 0.94 + W.noise(x / 90, z / 90) * 0.1;
}
function buildPrairie(group, R) {
  const hf = R.height, r = D.rng(1848), map = 'prairie', rz = W.PRA_RIVER, fx = W.PRA_FOX, dx = W.PRA_DP, CZ = W.PRA_CANAL_Z, RZ = W.PRA_RAIL_Z, WY = W.PRA_WATER;
  G.STREETS.prairie = R.streets; G.SPLAT.prairie = prairieSplat;
  G.ROADS.prairie = [W.PRA_ROAD, W.PRA_TRACK, W.PRA_LANE].flatMap(P => P.slice(1).map((p, i) => [P[i], p]));
  G.buildTerrainFor(hf, prairieCol, group, R.buildings, 1e5, map);
  const b = new G.Builder(), glow = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) E.drawEast(B, b, glow, hf, r, lights, group);
  // the water: the Illinois River, the canal, the Fox and the Des Plaines
  const fw = freshWater(), rp = [], fp = [], dp = [];
  for (let x = -340; x <= 340; x += 8) rp.push([x, rz(x)]); ribbon(group, fw, rp, 26, () => WY.river);
  ribbon(group, fw, [[-340, CZ], [340, CZ]], 6.2, () => WY.canal);
  for (let z = -340; z <= rz(fx(150)) - 4; z += 6) fp.push([fx(z), z]); ribbon(group, fw, fp, 8.5, () => WY.fox);
  for (let z = -340; z <= rz(dx(150)) - 4; z += 6) dp.push([dx(z), z]); ribbon(group, fw, dp, 8.5, () => WY.fox);
  // the canal: stone walls, the towpath, a lock below Ottawa, boats drawn by mules
  for (const s of [-1, 1]) for (let x = -334; x < 334; x += 12) { if (Math.abs(x - fx(CZ)) < 10 || Math.abs(x - dx(CZ)) < 10) continue; b.box(x + 6, WY.canal + 0.5, CZ + s * 6.5, 12, 1.4, 0.6, 0x9a9080); }
  for (const s of [-1, 1]) b.box(-30, hf(-30, CZ + s * 8) + 0.6, CZ + s * 8, 20, 2.0, 2.2, 0x9a9080);
  for (const xg of [-39, -21]) for (const s of [-1, 1]) b.box(xg, WY.canal + 0.9, CZ + s * 2.6, 0.6, 2.4, 5.2, 0x5a4028, s * 0.25);
  { const y = WY.canal; for (const xb of [-120, 120]) { b.box(xb, y + 0.4, CZ, 16, 1.2, 3.6, 0x5a4a38); b.box(xb - 2, y + 1.4, CZ, 6, 1.2, 2.8, 0x7a5a3a); glow.box(xb - 2, y + 1.5, CZ - 1.45, 1, 0.6, 0.06, WIN);
      const mx = xb + 18, mz = CZ - 9.5; for (const m of [0, 2.6]) { const yy = hf(mx + m, mz); b.box(mx + m, yy + 1.1, mz, 1.8, 0.8, 0.6, 0x5a4a3a); b.box(mx + m + 0.9, yy + 1.4, mz, 0.6, 0.5, 0.4, 0x5a4a3a); for (const lx of [-0.6, 0.6]) b.box(mx + m + lx, yy + 0.4, mz, 0.12, 0.8, 0.4, 0x4a3a2a); }
      b.box(xb + 9, y + 2, CZ - 4.6, 18, 0.03, 0.03, 0x8a7a5a, 0, 0, 0.1); } }
  // aqueducts carrying the canal over the Fox and the Des Plaines
  for (const xr of [fx(CZ), dx(CZ)]) { b.box(xr, WY.canal - 0.6, CZ, 20, 1.2, 14, 0x9a9080); for (const s of [-1, 1]) b.box(xr, WY.canal + 0.4, CZ + s * 6.4, 20, 1.4, 0.8, 0x8a8070); for (let k = -1; k <= 1; k++) b.box(xr + k * 6.6, (WY.canal - 1.2 + hf(xr + k * 6.6, CZ - 9)) / 2 - 0.4, CZ, 1.6, 3, 12, 0x8a8070); }
  // the Rock Island line along the valley, with trestles over the rivers and the telegraph
  const rl = []; for (let x = -334; x <= 334; x += 10) rl.push([x, RZ]); rails(b, hf, rl.map(p => [p[0], p[1]]), 1.5);
  for (let x = -330; x < 330; x += 26) { const zz = RZ - 5, y0 = hf(x, zz); b.box(x, y0 + 4, zz, 0.3, 8, 0.3, 0x4a3a2c); b.box(x, y0 + 7.5, zz, 2.4, 0.2, 0.2, 0x4a3a2c); }
  for (const xr of [fx(RZ), dx(RZ)]) for (let k = -2; k <= 2; k++) { const x = xr + k * 4, y = hf(x, RZ); b.box(x, y - 1, RZ, 0.5, 2.6, 4.2, 0x4a3a2a); b.box(x, y - 1, RZ, 0.3, 0.3, 4.6, 0x4a3a2a, 0, 0.7); }
  // the bridge over the Fox on the state road
  Sx.bridge(b, hf, fx(72), 72, 24, 0, 3.0, 4.6);
  // Ottawa: Washington Square's flagpole, a hitching rail, the lock tender's dock
  { const x = -2, z = 40, y = hf(x, z); b.cyl(x, y + 7, z, 0.12, 14, 0xe8e0d0, 6); b.box(x + 1.1, y + 13, z, 2.0, 1.2, 0.04, 0xb02a2a); }
  for (const xx of [-36, 8]) { const z = 63, y = hf(xx, z); b.box(xx, y + 1.0, z, 4, 0.12, 0.12, 0x5a4430); for (const s of [-1.8, 1.8]) b.box(xx + s, y + 0.5, z, 0.16, 1.0, 0.16, 0x5a4430); }
  // the Pinkerton camp: white tents, a wagon, a flag and a fire
  for (const [x, z, a] of [[118, 6, 0.2], [134, 4, -0.3], [122, 22, 1.4], [140, 18, 1.1], [112, 30, 0.6]]) tent(b, hf, x, z, a);
  { const x = 128, z = 14, y = hf(x, z); glow.box(x, y + 0.35, z, 0.9, 0.5, 0.9, 0xff8030); b.cyl(x + 6, y + 5, z - 6, 0.1, 10, 0x6a5a48, 5); b.box(x + 7, y + 9.2, z - 6, 2.0, 1.2, 0.04, 0x2a3a6a);
    K3.wagon(b, x - 8, y, z + 2, 0.4, { cover: true }); K3.mule(b, x - 6.5, y, z + 5.4, 0.4, 0x6a4a32);
    for (let i = 0; i < 6; i++) { const a = i * 1.047; K3.rock(b, x + Math.cos(a) * 0.75, y + 0.12, z + Math.sin(a) * 0.75, 0.32, 0.22, 0.32, 0x8a8078, a); }
    K3.crate(b, x + 5, y, z + 3, 0.9, 0.3); K3.barrel(b, x + 6.2, y, z + 2.4, 0.42, 1.1); }
  // the coiners' hideout at the head of the far canyon: a lean-to, a hand press, crates
  { const x = -258, z = 22, y = hf(x, z); b.box(x, y + 1.2, z - 3, 6, 2.4, 0.3, 0x5a4a38); b.box(x, y + 2.3, z - 1.8, 6, 0.2, 2.8, 0x5a4a38, 0, -0.3); b.box(x + 1, y + 0.8, z - 1, 1.2, 1.6, 1.0, 0x3a3a3a); b.cyl(x + 1, y + 1.9, z - 1, 0.08, 0.8, 0x3a3a3a, 5);
    for (let i = 0; i < 6; i++) K3.crate(b, x - 2 + (i % 3) * 1.0, y + Math.floor(i / 3) * 0.75, z + 2, 0.75, r() * 0.5); glow.box(x - 2, y + 0.4, z - 1, 0.6, 0.4, 0.6, 0xff9040); }
  // the river pirates' landing below the Rock: the stolen ferry and a fire
  { const x = -60, z = rz(-60) - 21, y = WY.river; b.box(x, y + 0.4, z, 8, 0.8, 4, 0x5a4a38); b.box(x, y + 1.0, z, 7.4, 0.12, 3.6, 0x7a5e40); glow.box(x + 6, hf(x + 6, z - 8) + 0.35, z - 8, 0.9, 0.5, 0.9, 0xff8030); }
  // the quarry: a derrick, stacked limestone blocks, cut ledges, and the door the dead are cutting
  { const [qx, qz] = W.PRA_QUARRY, y = hf(qx, qz); K3.derrick(b, qx - 10, y, qz + 6, { col: LIME });
    for (let i = 0; i < 14; i++) b.box(qx + 6 + (i % 4) * 1.7, y + 0.6 + Math.floor(i / 4) * 1.1, qz + 12 + (r() - 0.5), 1.6, 1.0, 1.0, i % 3 ? LIME : LIMED);
    const dz = qz - 30, dyy = hf(qx, dz + 3); b.box(qx, dyy + 2.4, dz, 4, 4.8, 0.6, 0x1a1816); glow.box(qx, dyy + 2.4, dz + 0.35, 3.0, 4.0, 0.06, 0x80ff90); }
  // the burned Haskell farm: dead trees and a well
  deadTrees(b, hf, [[-80, -50], [-58, -46], [-84, -78], [-50, -82], [-96, -90]], r); { const y = hf(-76, -74); b.cyl(-76, y + 0.4, -74, 0.75, 0.8, 0x2a2420, 10); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; K3.rock(b, -76 + Math.cos(a) * 0.95, y + 0.3 + (i % 2) * 0.42, -74 + Math.sin(a) * 0.95, 0.34, 0.3, 0.34, 0x9a9286, a); } for (const s of [-1, 1]) b.box(-76 + s * 0.9, y + 1.5, -74, 0.18, 2.2, 0.18, 0x5a4430); K3.gable(b, -76, y + 2.5, -74, 2.6, 0.8, 2.0, 0x4a3a30); }
  // split-rail fences round the fields
  for (const f of FIELDS) { fenceLine(b, hf, f[0], f[1], f[2], f[1]); fenceLine(b, hf, f[0], f[3], f[2], f[3]); fenceLine(b, hf, f[0], f[1], f[0], f[3]); }
  K3.paint(b, hf);
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  const inst = instancer(group), gg = grassGeo(), sg = Sx.southGeos();
  // lamps on the three main streets
  const lp = []; for (let x = -50; x <= 50; x += 14) for (const z of [63.5, 76.5]) lp.push([x, z]); for (let x = -170; x <= -106; x += 16) for (const z of [73.5, 86.5]) lp.push([x, z]); for (let x = 144; x <= 220; x += 15) for (const z of [63.5, 76.5]) lp.push([x, z]);
  lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.6, map)));
  const place = placer(r, hf, map), town = (x, z) => Math.hypot(x, z - 64) < 62 || Math.hypot(x + 140, z - 80) < 44 || Math.hypot(x - 180, z - 70) < 54;
  const dry = (x, z) => hf(x, z) > 1.3 && Math.abs(z - CZ) > 9 && Math.abs(z - RZ) > 6 && Math.abs(z - rz(x)) > 22 && Math.abs(x - fx(z)) > 9 && Math.abs(x - dx(z)) > 9 && Math.hypot(x - W.PRA_QUARRY[0], z - W.PRA_QUARRY[1]) > W.PRA_QUARRY[2] + 2;
  const open = (x, z) => !town(x, z) && dry(x, z) && !fieldAt(x, z) && Sx.segD(x, z, W.PRA_ROAD) > 4 && Math.hypot(x - 128, z - 16) > 22;
  // oak groves and savanna, cottonwoods along the water, red cedar and pine on the sandstone
  E.scatterTrees(group, hf, r, map, place(900, (x, z) => open(x, z) && W.PRA_BLUFF(x, z) < 0.5 && r() < 0.12 + woodsW(x, z) * 0.8), 'oak', false);
  E.scatterTrees(group, hf, r, map, place(360, (x, z) => !town(x, z) && hf(x, z) > 1.0 && Math.abs(z - CZ) > 9 && (Math.abs(z - rz(x)) < 44 || Math.abs(x - fx(z)) < 20 || Math.abs(x - dx(z)) < 20) && Math.abs(z - rz(x)) > 22 && Math.abs(x - fx(z)) > 9 && Math.abs(x - dx(z)) > 9), 'elm');
  E.scatterTrees(group, hf, r, map, place(520, (x, z) => open(x, z) && (W.PRA_BLUFF(x, z) > 0.4 || Math.hypot(x - W.PRA_BUTTE[0], z - W.PRA_BUTTE[1]) < 16)), 'pine');
  // tallgrass and wildflowers on the open prairie
  inst(gg.tuft, vcol(G.windMatFor(0xffffff)), place(2400, (x, z) => open(x, z) && W.PRA_BLUFF(x, z) < 0.3), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.8 + r() * 0.8; o.scale.set(s, s * (0.8 + r() * 0.6), s); o.rotation.y = r() * 6.28; const v = 0.8 + r() * 0.3, gold = r() * 0.25; c.setRGB((0.5 + gold) * v, (0.56 + gold * 0.4) * v, 0.26 * v); }, true);
  inst(gg.flower, G.windMatFor(0xffffff), place(700, (x, z) => open(x, z) && W.PRA_BLUFF(x, z) < 0.3), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.05, p[1]); const s = 0.8 + r() * 0.6; o.scale.set(s, s, s); const f = r(); if (f < 0.4) c.setRGB(0.6, 0.38, 0.62); else if (f < 0.75) c.setRGB(0.86, 0.72, 0.22); else c.setRGB(0.9, 0.88, 0.8); });
  // corn standing in the fields
  const corn = []; for (const f of FIELDS) for (let x = f[0] + 2; x < f[2] - 1; x += 3) for (let z = f[1] + 2; z < f[3] - 1; z += 2.6) if (r() < 0.75 && !W.blocked(x, z, 1, map) && dry(x, z)) corn.push([x + (r() - 0.5) * 0.6, z + (r() - 0.5) * 0.8]);
  inst(sg.cane, G.windMatFor(0xffffff), corn, (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.6 + r() * 0.25; o.scale.set(s, s * (0.75 + r() * 0.3), s); o.rotation.y = r() * 6.28; const v = 0.85 + r() * 0.2; c.setRGB(0.6 * v, 0.6 * v, 0.28 * v); }, true);
  // sandstone boulders in the canyons, limestone in the quarry
  inst(K3.rockGeo(3), G.rx.vcol(new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true })), place(420, (x, z) => !town(x, z) && dry(x, z) && (W.PRA_BLUFF(x, z) > 0.3 || r() < 0.05)), (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) - 0.3, p[1]); const s = 0.5 + r() * r() * 3; o.scale.set(s * (0.8 + r() * 0.6), s * 0.6, s); o.rotation.set(r(), r() * 6.28, r() * 0.4); const v = 0.8 + r() * 0.25; if (W.PRA_BLUFF(p[0], p[1]) > 0.3) c.setRGB(0.74 * v, 0.58 * v, 0.4 * v); else c.setRGB(0.6 * v, 0.58 * v, 0.52 * v); }, true);
}

// ================= Chicago =================
const burnt = (x, z) => z < W.CHI_MAIN_Z - 8 && x > W.CHI_BRANCH(z) + 10 && x < W.CHI_SHORE(z) - 12;
const lakePark = (x, z) => x > 146 && x < W.CHI_SHORE(z) - 6 && z > -46;
const yards = (x, z) => x < -176 && z > 150;
function chicagoCol(x, z, h, sl, c) {
  let r = 0.46, g = 0.43, b = 0.37; const n = W.noise(x / 22, z / 22) * 0.04; r += n; g += n; b += n;
  if (burnt(x, z)) { const k = 0.7 + W.noise(x / 9, z / 9) * 0.3; r = 0.3 * k + n; g = 0.28 * k + n; b = 0.26 * k + n; }
  else if (lakePark(x, z) || (x < W.CHI_BRANCH(z) - 10 && !yards(x, z))) { r = 0.36 + n; g = 0.46 + n; b = 0.23; }
  if (yards(x, z)) { r = 0.42 + n; g = 0.36 + n; b = 0.26; }
  const sh = sat((x - W.CHI_SHORE(z) + 12) / 8); r = r * (1 - sh) + 0.66 * sh; g = g * (1 - sh) + 0.6 * sh; b = b * (1 - sh) + 0.46 * sh;
  const rv = sat((14 - W.CHI_RIVERD(x, z)) / 4); r = r * (1 - rv) + 0.34 * rv; g = g * (1 - rv) + 0.32 * rv; b = b * (1 - rv) + 0.26 * rv;
  for (const s of W.CHI_STREETS) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) { r = burnt(x, z) ? 0.36 : 0.44; g = burnt(x, z) ? 0.34 : 0.42; b = burnt(x, z) ? 0.32 : 0.38; break; }
  c.setRGB(r, g, b);
}
function chicagoSplat(x, z, h, sl, o) {
  let road = 0; for (const s of W.CHI_STREETS) if (x > s.x0 - 1 && x < s.x1 + 1 && z > s.z0 - 1 && z < s.z1 + 1) { road = 0.98; break; }
  const green = lakePark(x, z) || (x < W.CHI_BRANCH(z) - 10 && !yards(x, z)), shore = sat((x - W.CHI_SHORE(z) + 10) / 6) + sat((13 - W.CHI_RIVERD(x, z)) / 4) + (yards(x, z) ? 0.7 : 0);
  o[0] = sat(shore) * (1 - road); o[1] = burnt(x, z) ? 0.9 * (1 - road * 0.6) : 0; o[2] = !green && !road && !burnt(x, z) ? 0.85 * (1 - sat(shore)) : 0; o[3] = road * (burnt(x, z) ? 0.6 : 1);
  return 0.95 + W.noise(x / 80, z / 80) * 0.1;
}
function buildChicago(group, R) {
  const hf = R.height, r = D.rng(1873), map = 'chicago', wy = W.CHI_WATER.y, MZ = W.CHI_MAIN_Z, bx = W.CHI_BRANCH, shore = W.CHI_SHORE;
  G.STREETS.chicago = W.CHI_STREETS; G.SPLAT.chicago = chicagoSplat; G.ROADS.chicago = [];
  G.buildTerrainFor(hf, chicagoCol, group, R.buildings, 1e5, map);
  const b = new G.Builder(), glow = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) E.drawEast(B, b, glow, hf, r, lights, group);
  Sx.sheet(group, lakeWater(), wy);
  // the swing bridges: an iron truss on a centre pier over each crossing
  const truss = (x0, z0, len, along) => { const y = hf(x0, z0) + 0.15;
    for (const s of [-1, 1]) { const ox = along ? s * 4.4 : 0, oz = along ? 0 : s * 4.4;
      b.box(x0 + ox, y + 0.2, z0 + oz, along ? 0.3 : len, 0.4, along ? len : 0.3, IRON); b.box(x0 + ox, y + 3.0, z0 + oz, along ? 0.3 : len * 0.7, 0.3, along ? len * 0.7 : 0.3, IRON);
      for (let k = -4; k <= 4; k++) { const t = k * len / 9; b.box(x0 + ox + (along ? 0 : t), y + 1.6, z0 + oz + (along ? t : 0), 0.18, 2.8, 0.18, IRON); b.box(x0 + ox + (along ? 0 : t + len / 18), y + 1.6, z0 + oz + (along ? t + len / 18 : 0), along ? 0.12 : 0.12, 3.2, 0.12, IRON, 0, along ? 0.75 * (k % 2 ? 1 : -1) : 0, along ? 0 : 0.75 * (k % 2 ? 1 : -1)); } }
    b.box(x0, y + 0.02, z0, along ? 8.8 : len, 0.12, along ? len : 8.8, 0x6a5440); b.cyl(x0, wy - 1, z0, 3.0, 3, 0x8a8478, 12); };
  for (const x of W.CHI_BRIDGES.main) truss(x, MZ, 26, true);
  for (const z of W.CHI_BRIDGES.branch) truss(bx(z), z, 26, false);
  // timber dock walls along the river, schooners and a tug, the lighthouse on the harbor pier
  for (let x = bx(MZ) + 12; x < shore(MZ) - 4; x += 6) { if (W.CHI_BRIDGES.main.some(q => Math.abs(q - x) < 9)) continue; for (const s of [-1, 1]) b.box(x, wy + 0.9, MZ + s * 10.4, 6.1, 2.2, 0.5, 0x5a4430); }
  for (let z = -330; z < 330; z += 6) { if (W.CHI_BRIDGES.branch.some(q => Math.abs(q - z) < 9) || Math.abs(z - MZ) < 12) continue; for (const s of [-1, 1]) b.box(bx(z) + s * 10.4, wy + 0.9, z, 0.5, 2.2, 6.1, 0x5a4430); }
  for (const [x, z, a] of [[150, MZ + 3, Math.PI / 2], [-30, MZ - 3, Math.PI / 2], [bx(-260) - 3, -260, 0], [bx(200) + 3, 200, 0]]) ship(b, x, z, a, wy - 0.3, 'sloop');
  ship(b, 260, -120, 0.4, wy - 0.3, 'sloop'); ship(b, 290, 60, 1.3, wy - 0.3, 'steamer');
  { for (let x = shore(MZ - 14) - 2; x < 300; x += 3) { b.box(x, wy + 0.8, MZ - 14, 3.1, 0.3, 4, 0x7a5e40); if (x % 6 < 3) b.cyl(x, wy - 0.6, MZ - 12, 0.25, 3, 0x4a3a28, 6); }
    K3.lighthouse(b, glow, 300, wy + 0.8, MZ - 14, { h: 11, r: 2.0, col: 0xe8e0d0, stripe: 0xa82a20 }); }
  // the Illinois Central on its lakefront embankment, a train at the Great Central Depot
  const RX = W.CHI_RAIL_X; for (const xx of [RX, RX + 3.4]) rails(b, hf, [[xx, -44], [xx, 330]], 1.5);
  { const y = hf(RX, 40) + 0.1; K3.loco(b, glow, RX, y, 43, 0, {});
    for (let k = 0; k < 3; k++) K3.coach(b, glow, RX, y, 34 - k * 7.4, 0, [0x6a2a22, 0x2a4a36, 0x6a2a22][k]); }
  // the State Street horsecar line and a car
  rails(b, hf, [[20, -44], [20, 164]], 1.5);
  { const x = 20, z = 120, y = hf(x, z); K3.coach(b, glow, x, y, z, 0, 0x8a2a20); K3.mule(b, x, y, z + 4.9, 0, 0x6a4a34); }
  // the Burnt District: dead trees, a burned-out horsecar, embers in the reaper works where the Ash King waits
  deadTrees(b, hf, Array.from({ length: 40 }, () => [(r() - 0.5) * 220 + 20, -90 - r() * 160]).filter(p => !W.blocked(p[0], p[1], 1.5, map) && burnt(p[0], p[1])), r);
  for (let i = 0; i < 10; i++) { const x = 90 + r() * 40, z = -236 + r() * 14; glow.box(x, hf(x, z) + 0.2, z, 0.5 + r(), 0.3, 0.5 + r(), r() < 0.5 ? 0xff5a10 : 0xff8a30); }
  // the West Side lumber yards: stacks of planks along the South Branch
  for (let i = 0; i < 40; i++) { const x = -150 - r() * 22, z = -40 + r() * 190; if (W.blocked(x, z, 3, map) || W.CHI_BRIDGES.branch.some(q => Math.abs(q - z) < 7)) continue; const y = hf(x, z), hh = 1 + r() * 2.4; { const col = r() < 0.5 ? 0xb08a5a : 0x9a7a4e, L = 5 + r() * 3, a = r() * 0.2; for (let k = 0; k * 0.42 < hh; k++) b.box(x + (k % 2) * 0.14, y + 0.2 + k * 0.42, z, 2.2 - (k % 3) * 0.12, 0.34, L - (k % 2) * 0.4, col, a); } }
  // the Union Stock Yards: pens of planks, troughs, steers waiting
  const pens = []; for (let x = -300; x <= -186; x += 12) for (let z = 236; z <= 300; z += 10) { if (W.blocked(x + 6, z + 5, 6, map)) continue; pens.push([x + 6, z + 5]); fenceLine(b, hf, x, z, x + 12, z, 0x7a6a50); fenceLine(b, hf, x, z, x, z + 10, 0x7a6a50); }
  K3.paint(b, hf);
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  const inst = instancer(group);
  const steer = new G.Builder(); steer.box(0, 0.9, 0, 0.7, 0.8, 1.6, 0xffffff); steer.box(0, 1.0, 0.95, 0.4, 0.4, 0.5, 0xffffff); for (const [lx, lz] of [[-0.25, 0.6], [0.25, 0.6], [-0.25, -0.6], [0.25, -0.6]]) steer.box(lx, 0.25, lz, 0.14, 0.5, 0.14, 0xffffff); steer.box(0, 1.3, 0.45, 0.6, 0.4, 0.6, 0xffffff); steer.box(0, 0.88, 1.2, 0.3, 0.24, 0.14, 0xd8b8a0); for (const u of [-1, 1]) { K3.beam(steer, u * 0.16, 1.24, 1.0, u * 0.55, 1.26, 1.0, 0.1, 0xe8dcc0); K3.beam(steer, u * 0.53, 1.25, 1.0, u * 0.72, 1.58, 1.05, 0.07, 0x8a7458); } K3.beam(steer, 0, 1.2, -0.8, 0, 0.5, -0.98, 0.09, 0x777777);
  const cattle = []; for (const p of pens) for (let k = 0; k < 3; k++) if (r() < 0.7) cattle.push([p[0] + (r() - 0.5) * 9, p[1] + (r() - 0.5) * 7]);
  inst(steer.mesh().geometry, vcol(new T.MeshLambertMaterial({ color: 0xffffff })), cattle, (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]), p[1]); o.rotation.y = r() * 6.28; const f = r(); if (f < 0.4) c.setRGB(0.42, 0.28, 0.18); else if (f < 0.7) c.setRGB(0.22, 0.18, 0.16); else c.setRGB(0.8, 0.74, 0.66); });
  // gas lamps downtown, on the bridges' approaches and through Lake Park
  const lp = []; for (const x of [-100, -60, -20, 20, 60, 100, 140]) for (const z of [-40, 0, 40, 80, 120, 160]) if (r() < 0.7) lp.push([x + 3.5, z + 3.5]);
  for (let z = -30; z <= 300; z += 22) lp.push([158, z]); for (const x of W.CHI_BRIDGES.main) lp.push([x + 3.6, -43]);
  lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.6, map)));
  // trees: elms in Lake Park and on the West Side, cottonwoods by the river, a few struggling saplings in the ashes
  const place = placer(r, hf, map), land = (x, z) => x < shore(z) - 8 && W.CHI_RIVERD(x, z) > 14;
  E.scatterTrees(group, hf, r, map, place(240, (x, z) => land(x, z) && lakePark(x, z) && Math.abs(x - RX) > 6 && Math.abs(x - 158) > 3 && !(x > 174 && x < 200 && z > 0 && z < 40)), 'elm');
  E.scatterTrees(group, hf, r, map, place(220, (x, z) => land(x, z) && x < bx(z) - 30 && !yards(x, z) && !W.blocked(x, z, 2, map) && !W.CHI_STREETS.some(s => x > s.x0 - 1 && x < s.x1 + 1 && z > s.z0 - 1 && z < s.z1 + 1)), 'elm');
  E.scatterTrees(group, hf, r, map, place(90, (x, z) => land(x, z) && (z < -270 || x < -300 || z > 300)), 'oak', false);
  // rubble heaps in the Burnt District
  inst(K3.rockGeo(3), G.rx.vcol(new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true })), place(380, (x, z) => land(x, z) && burnt(x, z) && !W.CHI_STREETS.some(s => x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1)), (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) - 0.3, p[1]); const s = 0.5 + r() * 1.4; o.scale.set(s * (0.8 + r() * 0.8), s * 0.5, s); o.rotation.set(r(), r() * 6.28, r() * 0.4); const f = r(); if (f < 0.5) c.setRGB(0.42, 0.24, 0.18); else c.setRGB(0.2, 0.18, 0.17); }, true);
}

G.regionStyles.prairie = buildPrairie; G.regionStyles.chicago = buildChicago;

// ---------------- quest pickups ----------------
const PICK = { mailbag: 1, plate: 1, shackle: 1, bellshard: 1 };
const baseModel = G.makeModel;
G.makeModel = function (info) {
  if (info.k !== 'o' || !PICK[info.ty]) return baseModel(info);
  const g = new T.Group(), L = (c, e) => new T.MeshLambertMaterial(Object.assign({ color: c }, e ? { emissive: e } : {}));
  if (info.ty === 'mailbag') { const s = new T.Mesh(new T.CylinderGeometry(0.26, 0.32, 0.7, 8), L(0xb8a880)); s.rotation.z = 1.2; s.position.y = 0.3; g.add(s); const st = new T.Mesh(new T.BoxGeometry(0.06, 0.02, 0.66), L(0x5a3a22)); st.position.set(0, 0.48, 0); g.add(st); g.userData.h = 0.7; }
  else if (info.ty === 'plate') { const p = new T.Mesh(new T.BoxGeometry(0.5, 0.04, 0.3), L(0xb0b4b8, 0x202428)); p.position.y = 0.04; p.rotation.y = 0.4; g.add(p); const n = new T.Mesh(new T.BoxGeometry(0.36, 0.01, 0.18), L(0x3a6a3a)); n.position.y = 0.065; n.rotation.y = 0.4; g.add(n); g.userData.h = 0.4; }
  else if (info.ty === 'shackle') { for (const s of [-0.22, 0.22]) { const t = new T.Mesh(new T.TorusGeometry(0.14, 0.035, 5, 12), L(0x4a4a4e)); t.rotation.x = Math.PI / 2; t.position.set(s, 0.05, 0); g.add(t); } const ch = new T.Mesh(new T.BoxGeometry(0.3, 0.03, 0.03), L(0x3a3a3e)); ch.position.y = 0.05; g.add(ch); g.userData.h = 0.4; }
  else { const sh = new T.Mesh(new T.SphereGeometry(0.4, 10, 6, 0, 2.2, 0, 1.4), L(0x8a6a3a, 0x201408)); sh.material.side = T.DoubleSide; sh.position.y = 0.05; sh.rotation.set(0.6, 0.4, 0); g.add(sh); g.userData.h = 0.6; }
  g.userData.obj = true; g.userData.spin = 0;
  return g;
};
})();
