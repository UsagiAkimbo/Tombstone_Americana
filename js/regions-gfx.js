// SUNDOWN REACH - 0.33: drawing regions. A region is built the first time a rider goes there: ground (painted with
// the shared terrain textures), water, a city drawn by style (adobe, brick, stone and the landmark buildings), street
// lamps, palms, desert plants and rocks as instanced meshes, rails, and the region's landmarks. Everything for a region
// lives in one group that is hidden when you are elsewhere, so the frame rate only pays for the map you are on.
'use strict';
(() => {
const D = WWD, W = WWW;
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G) return;
const T = THREE;
const sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
G.regionGroups = {}; G.SPLAT = G.SPLAT || {}; G.STREETS = G.STREETS || {}; G.ROADS = G.ROADS || {};
const built = {};
// the group a map's things go in (made empty on first ask; the region fills it when it is built)
G.mapGroup = function (map) {
  if (map === 'zone' || !map) return G.zone;
  if (map === 'basin' && G.basin) return G.basin;
  if (map === 'works' && G.works) return G.works;
  if (map === 'deep' && G.deep) return G.deep;
  if (!G.regionGroups[map]) { const g = new T.Group(); g.visible = G.map === map; G.scene.add(g); G.regionGroups[map] = g; }
  return G.regionGroups[map];
};
G.ensureRegion = function (map) {
  if (built[map] || !D.REGIONS || !D.REGIONS[map] || !STYLES[map]) return;
  built[map] = true;
  const t0 = performance.now();
  try { STYLES[map](G.mapGroup(map), D.REGIONS[map]); } catch (e) { console.error('region', map, e); }
  // match the current video preset
  const p = G.preset; if (p) { for (const m of G.vegMeshes || []) { m.count = Math.floor(m.userData.full * p.veg); m.castShadow = p.shadowVeg && m.userData.tall; } for (const l of G.townLights || []) l.visible = p.lights; }
  G.regionBuildMs = Math.round(performance.now() - t0);
};

// ---------------- helpers ----------------
function placer(r, hf, map, test, R) {
  return (n, extra) => { const out = []; let k = 0; while (out.length < n && k++ < n * 25) { const x = (r() - 0.5) * 600, z = (r() - 0.5) * 600; if (W.blocked(x, z, 2.5, map)) continue; if (test && !test(x, z)) continue; if (extra && !extra(x, z)) continue; out.push([x, z]); } return out; };
}
function instancer(group) {
  return (geo, material, pts, fn, tall) => {
    if (geo.userData && geo.userData.tree && G.treeSwap) { const sw = G.treeSwap(group, geo, pts, fn); if (sw) return sw; }   // 0.51: Blender trees
    const im = new T.InstancedMesh(geo, material, Math.max(1, pts.length)), o = new T.Object3D(), c = new T.Color();
    pts.forEach((p, i) => { fn(o, p, c, i); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c); });
    im.count = pts.length; im.userData.full = pts.length; im.userData.tall = !!tall; im.receiveShadow = true; im.frustumCulled = false; group.add(im); G.vegMeshes.push(im); return im;
  };
}
const FACE = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };
// a building's local frame: u along the front, v out of the front, y up
function framer(b, glow, B, hf) {
  const [x, z, w, d, h, kind, label, face] = B, f = FACE[face || 's'], ns = f[0] === 0;
  const L = ns ? w : d, Dp = ns ? d : w, y = hf(x, z) - 0.25;
  const P = (u, v) => ns ? [x + u * (f[1] > 0 ? -1 : 1) * -1, z + v * f[1]] : [x + v * f[0], z + u * f[0]];
  const box = (bb, u, yy, v, lu, hh, lv, col, rx) => { const [X, Z] = P(u, v); ns ? bb.box(X, y + yy, Z, lu, hh, lv, col, 0, ns ? (rx || 0) * f[1] : 0) : bb.box(X, y + yy, Z, lv, hh, lu, col, 0, 0, -(rx || 0) * f[0]); };
  const cyl = (bb, u, yy, v, r, hh, col, seg, r2) => { const [X, Z] = P(u, v); bb.cyl(X, y + yy, Z, r, hh, col, seg, r2); };
  return { x, z, w, d, h, kind, label, L, D: Dp, y, P, box: (...a) => box(b, ...a), glow: (...a) => box(glow, ...a), cyl: (...a) => cyl(b, ...a), gcyl: (...a) => cyl(glow, ...a), b, glowB: glow };
}
function windows(F, floors, y0, fh, step, col, frame) {
  const n = Math.max(1, Math.floor((F.L - 2) / step)), v = F.D / 2 + 0.06;
  for (let fl = 0; fl < floors; fl++) for (let i = 0; i < n; i++) {
    const u = -F.L / 2 + 1 + (i + 0.5) * (F.L - 2) / n, yy = y0 + fl * fh;
    if (frame != null) F.box(u, yy, v - 0.02, 1.25, 1.75, 0.08, frame);
    F.glow(u, yy, v, 0.9, 1.4, 0.06, col);
  }
}
const pick = (r, a) => a[Math.floor(r() * a.length)];
const vcol = (m) => { m.vertexColors = true; return m; };   // builder geometry carries its own colours; the instance colour tints it

// ---------------- Phoenix ----------------
const ADOBE = [0xc8a47a, 0xd2b08a, 0xb8946a, 0xdcc0a0, 0xc09670, 0xe0cdb0], ADOBE_TRIM = [0x7a4a2a, 0x2a4a6a, 0x3a6a5a, 0x8a3a2a];
const BRICK = [0x8a4a3a, 0x7a3e30, 0x9a5a44, 0x6e3a2e], PAINT = [0x6a7a5a, 0x7a5a4a, 0x4a5a6a, 0x8a7a5a, 0x5a4a5a];
const STONE = 0xbcae96, COPPER = 0x7aa898, TILE = 0x9a4a32, WOODD = 0x5a3e28;
function phoenixCol(x, z, h, sl, c) {
  const hp = W.PHX_WATER, rz = hp.river.z(x), dw = Math.min(Math.abs(z + 170), Math.abs(z - rz) / 2.4);
  let r = 0.78, g = 0.64, b = 0.46;
  const n = W.noise(x / 30, z / 30) * 0.05; r += n; g += n; b += n * 0.6;
  const rock = sat(Math.max((h - 6) / 14, (sl - 0.6) * 1.8)); r = r * (1 - rock) + 0.55 * rock; g = g * (1 - rock) + 0.36 * rock; b = b * (1 - rock) + 0.26 * rock;
  const wet = sat((12 - dw) / 10) * (1 - rock); r -= wet * 0.25; g -= wet * 0.08; b -= wet * 0.2;
  // farm fields between the city and the river
  if (z > 166 && z < rz - 18 && Math.abs(x) < 290) { const f = (Math.floor((x + 400) / 34) + Math.floor(z / 20)) % 3; if (f === 0) { r -= 0.22; g -= 0.02; b -= 0.18; } else if (f === 1) { r -= 0.1; g -= 0.06; b -= 0.12; } }
  c.setRGB(r, g, b);
}
function phoenixSplat(x, z, h, sl, o) {
  const rock = sat(Math.max((h - 6) / 14, (sl - 0.6) * 1.8));
  let road = 0; for (const s of G.STREETS.phoenix) if (x > s.x0 - 1 && x < s.x1 + 1 && z > s.z0 - 1 && z < s.z1 + 1) { road = 0.95; break; }
  const rz = W.PHX_WATER.river.z(x), farm = z > 166 && z < rz - 18 && Math.abs(x) < 290 ? 0.8 : 0;
  const near = sat((14 - Math.min(Math.abs(z + 170), Math.abs(z - rz) / 2)) / 10);
  const city = Math.abs(x) < 168 && z > -112 && z < 106 ? 0.35 : 0;
  o[0] = rock; o[1] = Math.max(farm, near * 0.8, sat(W.noise(x / 25 + 3, z / 25) - 0.25) * 0.5) * (1 - rock) * (1 - road); o[2] = 0; o[3] = Math.max(road, city) * (1 - rock);
  return 1;
}
function drawPhoenixBuilding(B, b, glow, hf, r, lights, group) {
  const F = framer(b, glow, B, hf), { L, D: Dp, h, kind } = F, v = Dp / 2;
  const lamp = (u, yy, vv) => { if (lights.n < 4) { const [X, Z] = F.P(u, vv); const l = new T.PointLight(0xffb060, 26, 18, 2); l.position.set(X, F.y + yy, Z); group.add(l); G.townLights.push(l); lights.n++; } };
  if (kind === 'adobe' || kind === 'office' || kind === 'stable') {
    const col = kind === 'stable' ? 0x8a4a32 : pick(r, ADOBE), trim = pick(r, ADOBE_TRIM);
    F.box(0, h / 2, 0, L, h, Dp, col);
    F.box(0, h + 0.35, v - 0.25, L + 0.2, 0.7, 0.5, col); F.box(0, h + 0.35, -v + 0.25, L + 0.2, 0.7, 0.5, col);    // parapet
    F.box(-L / 2 + 0.25, h + 0.35, 0, 0.5, 0.7, Dp, col); F.box(L / 2 - 0.25, h + 0.35, 0, 0.5, 0.7, Dp, col);
    const nv = Math.floor(L / 1.6); for (let i = 0; i < nv; i++) F.box(-L / 2 + 0.8 + i * (L - 1.6) / Math.max(1, nv - 1), h - 0.5, v + 0.25, 0.22, 0.22, 0.7, WOODD);   // vigas
    F.box(0, 1.3, v + 0.04, 1.4, 2.6, 0.1, trim); F.box(0, 2.75, v + 0.08, 1.8, 0.2, 0.16, WOODD);
    windows(F, h > 7.5 ? 2 : 1, 1.9, 3.3, 4.2, 0xffc070, trim);
    if (r() < 0.45 || kind === 'office') {   // a portal: a shaded porch on posts
      F.box(0, 3.3, v + 1.5, L - 0.6, 0.25, 3.0, 0x8a6a48); for (let i = 0; i <= 3; i++) F.box(-L / 2 + 0.5 + i * (L - 1) / 3, 1.65, v + 2.8, 0.3, 3.3, 0.3, WOODD);
    }
    if (kind === 'stable') { F.box(0, h + 1.6, 0, L * 0.9, 0.4, Dp * 0.9, 0x6a3a26); F.box(0, 1.8, v + 0.05, 4, 3.6, 0.12, 0x3a2418); }
    return;
  }
  if (kind === 'brick' || kind === 'shopfront' || kind === 'hotel' || kind === 'bank' || kind === 'store') {
    const col = kind === 'bank' ? STONE : kind === 'shopfront' ? pick(r, PAINT) : pick(r, BRICK), floors = Math.max(1, Math.floor(h / 3.4));
    F.box(0, h / 2, 0, L, h, Dp, col);
    F.box(0, h + 0.4, v + 0.15, L + 0.6, 0.8, 0.5, kind === 'bank' ? 0xd8ccb4 : 0x5a3a2a);     // cornice
    for (let fl = 1; fl < floors; fl++) F.box(0, fl * 3.4, v + 0.08, L, 0.18, 0.2, 0x4a2e22);
    windows(F, floors - 1, 3.4 + 1.8, 3.4, 3.0, 0xffc878, 0xe8dcc0);
    // ground floor: shop windows and the door
    F.glow(-L / 4, 1.6, v + 0.06, L / 2 - 2, 1.8, 0.06, 0xffd090); F.glow(L / 4, 1.6, v + 0.06, L / 2 - 2, 1.8, 0.06, 0xffd090);
    F.box(0, 1.35, v + 0.07, 1.6, 2.7, 0.1, 0x2a1a10);
    if (kind === 'shopfront' || kind === 'store') { const aw = pick(r, [0x8a2a22, 0x2a5a3a, 0x2a3a6a, 0xa08030]); F.box(0, 3.0, v + 1.0, L - 0.4, 0.12, 2.0, aw, 0.25); }
    if (kind === 'bank') {   // a columned front
      F.box(0, 0.25, v + 2, L - 2, 0.5, 4, 0xd0c4ac); F.box(0, h - 1, v + 3.6, L - 2, 1.2, 1.2, 0xd8ccb4);
      for (let i = 0; i < 4; i++) F.cyl(-L / 2 + 3 + i * (L - 6) / 3, h / 2, v + 3.6, 0.5, h - 1.6, 0xe0d6c0, 10);
      F.box(0, h + 1.2, v + 3.6, L - 2, 1.0, 1.4, 0xd8ccb4);
    }
    if (kind === 'hotel') {
      F.box(0, 3.6, v + 1.3, L - 1, 0.22, 2.6, WOODD); F.box(0, 4.6, v + 2.5, L - 1, 0.1, 0.1, WOODD);
      for (let i = 0; i <= 5; i++) { F.box(-L / 2 + 0.6 + i * (L - 1.2) / 5, 1.8, v + 2.5, 0.22, 3.6, 0.22, WOODD); F.box(-L / 2 + 0.6 + i * (L - 1.2) / 5, 4.1, v + 2.5, 0.1, 1.0, 0.1, WOODD); }
      lamp(0, 3, v + 3);
    }
    if (kind === 'store') lamp(0, 3, v + 2.5);
    return;
  }
  if (kind === 'warehouse') {
    F.box(0, h / 2, 0, L, h, Dp, 0x8a7a64);
    const g = new T.CylinderGeometry(1, 1, 1, 3, 1); g.rotateZ(Math.PI / 2); const [X, Z] = F.P(0, 0); const ns = B[7] === 'n' || B[7] === 's';
    b.geo(g, X, F.y + h + 1.1, Z, ns ? L : Dp, 2.2, ns ? Dp * 0.58 : L * 0.58, 0x6a6a6e, ns ? Math.PI / 2 : 0);
    F.box(0, 2.2, v + 0.05, 4.4, 4.4, 0.12, 0x5a3a24);
    return;
  }
  if (kind === 'saloon') {
    F.box(0, h / 2, 0, L, h, Dp, 0x9a6a42); F.box(0, h + 1.6, v + 0.15, L, 3.2, 0.3, 0x8a5a36);   // false front
    F.box(0, 3.6, v + 1.6, L + 0.4, 0.25, 3.2, 0x5a3a24); for (let i = 0; i <= 4; i++) F.box(-L / 2 + i * L / 4, 1.8, v + 3.0, 0.25, 3.6, 0.25, WOODD);
    windows(F, 1, 5.6, 3.4, 3.4, 0xffb050, 0x4a2e1a); F.glow(0, 1.6, v + 0.06, 3, 2.2, 0.06, 0xffb050);
    lamp(0, 3, v + 3); return;
  }
  if (kind === 'church') {   // mission style: white adobe, two bell towers
    F.box(0, h / 2, 0, L - 6, h, Dp, 0xece2cc);
    for (const s of [-1, 1]) { F.box(s * (L / 2 - 3), (h + 6) / 2, v - 3, 6, h + 6, 6, 0xe6dcc4); F.box(s * (L / 2 - 3), h + 6.4, v - 3, 6.6, 0.8, 6.6, 0xd8ccb4);
      const [X, Z] = F.P(s * (L / 2 - 3), v - 3); b.geo(new T.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), X, F.y + h + 6.8, Z, 2.4, 2.6, 2.4, 0xd8ccb4); glow.box(X, F.y + h + 3.5, Z, 1.2, 1.8, 6.2, 0xffd080); }
    F.box(0, h + 1.6, v + 0.1, L - 8, 3.2, 0.5, 0xece2cc); F.box(0, 1.8, v + 0.06, 2.2, 3.6, 0.12, 0x3a2418); F.glow(0, h * 0.7, v + 0.06, 1.6, 1.6, 0.06, 0xffd080);
    F.box(0, h + 3.6, v + 0.1, 0.25, 2.2, 0.25, 0x3a2a1a); F.box(0, h + 4.2, v + 0.1, 1.2, 0.22, 0.22, 0x3a2a1a);
    return;
  }
  if (kind === 'capitol') {   // the Territorial Capitol: stone, a columned porch, a copper dome and a winged figure
    F.box(0, 0.5, 0, L + 2, 1, Dp + 2, 0xa89a84);
    F.box(0, h / 2 + 1, 0, L, h, Dp, STONE);
    F.box(0, h + 1.4, 0, L + 0.8, 0.8, Dp + 0.8, 0xd0c4ac);
    for (let i = 0; i < 3; i++) F.box(0, 0.25 + i * 0.3, v + 2.4 - i * 0.6, 16 - i, 0.5, 1.4, 0xc0b49c);   // steps
    for (let i = 0; i < 6; i++) F.cyl(-7 + i * 2.8, h / 2 + 1, v + 2.8, 0.55, h - 0.4, 0xe4dac6, 10);
    F.box(0, h + 1, v + 2.8, 17, 1.0, 2.0, 0xd8ccb4);
    for (let i = 0; i < 4; i++) F.box(0, h + 1.75 + i * 0.4, v + 2.8, 17 - i * 4.4, 0.4, 2.0, i % 2 ? 0xd0c4ac : 0xd8ccb4);
    windows(F, 2, 3.2, 5, 3.6, 0xffd090, 0x8a7a64);
    const [cx, cz] = F.P(0, -1);
    b.cyl(cx, F.y + h + 3.2, cz, 6.2, 3.4, STONE, 20); b.cyl(cx, F.y + h + 5.1, cz, 6.6, 0.5, 0xd0c4ac, 20);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; glow.box(cx + Math.cos(a) * 6.25, F.y + h + 3.4, cz + Math.sin(a) * 6.25, 0.9, 1.6, 0.9, 0xffd090, -a); }
    b.geo(new T.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), cx, F.y + h + 5.3, cz, 6.1, 5.2, 6.1, COPPER);
    b.cyl(cx, F.y + h + 11, cz, 0.9, 1.4, COPPER, 10); b.cyl(cx, F.y + h + 12.4, cz, 0.15, 1.6, 0x8a7a40, 6);
    b.box(cx, F.y + h + 13.6, cz, 0.5, 1.2, 0.4, 0xc8a040); b.box(cx, F.y + h + 13.9, cz, 1.8, 0.5, 0.1, 0xc8a040, 0, 0, 0.3);   // the winged figure
    lamp(0, 3.5, v + 5); return;
  }
  if (kind === 'station') {   // mission revival: tile roofs, an arcade and a tower
    F.box(0, h / 2, 0, L, h, Dp, 0xe0d0b4); F.box(0, h + 0.6, 0, L + 1.2, 1.2, Dp + 1.2, TILE);
    F.box(0, 3.8, v + 2.2, L - 2, 0.6, 4.2, TILE); for (let i = 0; i <= 8; i++) F.box(-L / 2 + 1 + i * (L - 2) / 8, 1.8, v + 4, 0.6, 3.6, 0.6, 0xe0d0b4);
    F.box(L / 2 - 5, (h + 9) / 2, 0, 6, h + 9, 6, 0xe6d6ba); const [X, Z] = F.P(L / 2 - 5, 0);
    b.geo(new T.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4), X, F.y + h + 11, Z, 4.8, 4, 4.8, TILE); glow.box(X, F.y + h + 6, Z, 6.1, 1.4, 2, 0xffd080);
    windows(F, 1, 2, 3.4, 3.6, 0xffc070, 0x8a6a4a); lamp(0, 3, v + 4); return;
  }
  // anything else: a plain adobe box
  F.box(0, h / 2, 0, L, h, Dp, pick(r, ADOBE));
}
function buildPhoenix(group, R) {
  const hf = R.height, r = D.rng(1868), map = 'phoenix';
  G.STREETS.phoenix = R.streets;
  G.SPLAT.phoenix = phoenixSplat;
  G.buildTerrainFor(hf, phoenixCol, group, R.buildings, 150, map);
  const b = new G.Builder(), glow = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) drawPhoenixBuilding(B, b, glow, hf, r, lights, group);
  // rails and telegraph poles
  for (let x = -330; x < 330; x += 2.2) b.box(x, hf(x, 150) + 0.12, 150, 0.5, 0.18, 3.2, 0x3a302a);
  for (const rz of [149, 151]) for (let x = -330; x < 330; x += 20) b.box(x + 10, hf(x + 10, rz) + 0.32, rz, 20, 0.16, 0.14, 0x55555a);
  for (let x = -300; x < 300; x += 26) { const y0 = hf(x, 157); b.box(x, y0 + 4, 157, 0.3, 8, 0.3, 0x4a3a2c); b.box(x, y0 + 7.5, 157, 2.4, 0.2, 0.2, 0x4a3a2c); }
  b.box(60, hf(60, 144) + 0.4, 144, 46, 0.8, 4, 0x8a7a6a);   // the platform
  // the plaza: paving, a fountain, benches
  b.box(0, hf(0, -30) - 0.05, -31, 92, 0.12, 50, 0xb8a888);
  b.cyl(0, hf(0, -30) + 0.4, -30, 4, 0.8, 0xa89a84, 18); b.cyl(0, hf(0, -30) + 2, -30, 0.5, 3, 0xa89a84, 10); b.cyl(0, hf(0, -30) + 3.4, -30, 1.4, 0.3, 0xa89a84, 12);
  const water = new T.MeshLambertMaterial({ color: 0x3a7a8a, emissive: 0x0a2a34, transparent: true, opacity: 0.85 });
  const fw = new T.Mesh(new T.CircleGeometry(3.6, 18).rotateX(-Math.PI / 2), water); fw.position.set(0, hf(0, -30) + 0.7, -30); group.add(fw);
  for (const s of [-1, 1]) for (const zz of [-44, -16]) b.box(s * 22, hf(s * 22, zz) + 0.45, zz, 3.2, 0.2, 0.9, WOODD);
  // the Grand Canal: stone banks, water, a bridge on Central Avenue
  const cw = W.PHX_WATER.canal;
  const canal = new T.Mesh(new T.PlaneGeometry(668, cw.w * 2).rotateX(-Math.PI / 2), water); canal.position.set(0, cw.y, cw.z); group.add(canal);
  for (const s of [-1, 1]) for (let x = -330; x < 330; x += 22) b.box(x + 11, -0.4, cw.z + s * (cw.w + 0.4), 22, 1.4, 0.8, 0x8a7a68);
  b.box(0, 0.35, cw.z, 7, 0.4, cw.w * 2 + 4, 0x6a4a30); for (const s of [-1, 1]) b.box(s * 3.4, 1.0, cw.z, 0.2, 1.0, cw.w * 2 + 4, 0x5a3a24);
  // the Salt River: a ribbon of water down its bed
  { const rv = W.PHX_WATER.river, pos = [], idx = []; let k = 0;
    for (let x = -340; x <= 340; x += 8) { const z = rv.z(x); pos.push(x, rv.y, z - rv.w, x, rv.y, z + rv.w); if (k) idx.push(k * 2 - 2, k * 2 - 1, k * 2, k * 2 - 1, k * 2 + 1, k * 2); k++; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new T.Mesh(g, water); group.add(m); }
  // Pueblo Grande: ruined walls on the mound; the cemetery; the bandit camp on the Black Canyon road
  for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = 3 + r() * 13, x = 200 + Math.cos(a) * d, z = 120 + Math.sin(a) * d; b.box(x, hf(x, z) + 0.6, z, 2 + r() * 4, 1.2 + r() * 1.2, 0.7, 0xa8846a, a); }
  for (let i = 0; i < 16; i++) { const x = -213 + (i % 4) * 5, z = 52 + Math.floor(i / 4) * 5, y = hf(x, z); b.box(x, y + 0.7, z, 0.16, 1.4, 0.16, 0x4a4038); b.box(x, y + 1.05, z, 0.7, 0.14, 0.14, 0x4a4038); }
  for (const [x, z] of [[-55, -262], [-68, -258], [-62, -275], [-75, -282]]) { const g = new T.ConeGeometry(1, 1, 4); b.geo(g, x, hf(x, z) + 1.5, z, 2.6, 3, 2.2, 0xc8b89a, Math.PI / 4); }
  glow.cyl(-63, hf(-63, -268) + 0.3, -268, 0.8, 0.4, 0xff7020, 8);
  // Hole-in-the-Rock: a red sandstone arch on the buttes
  { const g = new T.TorusGeometry(5, 2.4, 6, 12); b.geo(g, 284, hf(284, 74) + 5, 74, 1, 1, 1, 0x9a4a2e, 0.4); }
  // the summit survey cairn
  for (let i = 0; i < 6; i++) b.box(206 + (i % 2) * 0.6, hf(206, -254) + 0.3 + i * 0.35, -254, 1.2 - i * 0.12, 0.35, 1.2 - i * 0.12, 0x6a5a4a, i);
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  // street lamps (no lights of their own: the glass glows)
  const lampPts = []; for (const z of [-6.5, 6.5]) for (let x = -145; x <= 145; x += 22) lampPts.push([x, z]); for (const x of [-7, 7]) for (let z = -95; z <= 100; z += 22) if (z > -56 || z < -100) lampPts.push([x, z]);
  for (const x of [-46, 46]) for (const z of [-50, -10]) lampPts.push([x, z]);
  const inst = instancer(group);
  const pb = new G.Builder(); pb.cyl(0, 2, 0, 0.08, 4, 0x2a2a2e, 6); pb.box(0, 4.1, 0, 0.5, 0.2, 0.5, 0x2a2a2e);
  inst(pb.mesh().geometry, vcol(new T.MeshLambertMaterial({ color: 0xffffff })), lampPts, (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]), p[1]); c.setRGB(1, 1, 1); });
  const head = new T.BoxGeometry(0.36, 0.5, 0.36); head.translate(0, 3.75, 0);
  inst(head, new T.MeshLambertMaterial({ color: 0xffe0a0, emissive: 0xffb050, emissiveIntensity: 0.9 }), lampPts, (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]), p[1]); c.setRGB(1, 1, 1); });
  // palms along Central Avenue, Washington Street, the plaza and the canal
  const palmPts = [];
  for (const x of [-9.5, 9.5]) for (let z = 112; z > -100; z -= 14) if (z > -54 || z < -100) palmPts.push([x, z]);
  for (const z of [-9.5, 9.5]) for (let x = -160; x <= 160; x += 16) if (Math.abs(x) > 14) palmPts.push([x, z]);
  for (let x = -40; x <= 40; x += 10) palmPts.push([x, -9]);
  for (const s of [-1, 1]) for (let x = -320; x <= 320; x += 18) if (Math.abs(x) > 10) palmPts.push([x + (r() - 0.5) * 4, -170 + s * 9]);
  const palm = new G.Builder(); palm.cyl(0, 4.2, 0, 0.3, 8.4, 0x8a6a4a, 7, 0.2); palm.cyl(0, 8.5, 0, 0.42, 0.7, 0x6a5a3a, 7, 0.3);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + (i % 2) * 0.18, tilt = 0.35 + (i % 3) * 0.2, up = i % 4 === 0 ? -0.5 : 0;
    palm.box(Math.cos(a) * 1.4, 8.7 - (tilt + up) * 1.2, Math.sin(a) * 1.4, 2.8, 0.05, 0.36, i % 2 ? 0x3e6e32 : 0x4a7e3a, -a, 0, -(tilt + up));
    palm.box(Math.cos(a) * 2.9, 8.7 - (tilt + up) * 2.6 - 0.5, Math.sin(a) * 2.9, 1.5, 0.04, 0.26, 0x5a8a42, -a, 0, -(tilt + up) - 0.55); }
  const palmGeo = palm.mesh().geometry; palmGeo.userData.tree = 'palm'; palmGeo.userData.treeTint = 'mul';
  inst(palmGeo, vcol(G.windMatFor(0xffffff)), palmPts.filter(p => !W.blocked(p[0], p[1], 0.6, map)), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.85 + r() * 0.35; o.scale.set(s, s * (0.9 + r() * 0.3), s); o.rotation.y = r() * 6.28; const v = 0.85 + r() * 0.3; c.setRGB(v, v, v); }, true);
  // the desert around the city: saguaros, creosote, rocks; cottonwoods by the water
  const place = placer(r, hf, map);
  const outside = (x, z) => !(Math.abs(x) < 175 && z > -118 && z < 165);
  const flat = (x, z) => Math.hypot(hf(x + 1, z) - hf(x, z), hf(x, z + 1) - hf(x, z)) < 0.6;
  const sag = new G.Builder();
  sag.cyl(0, 2.2, 0, 0.42, 4.4, 0xffffff, 8, 0.36); sag.cyl(0.85, 2.2, 0, 0.26, 1.6, 0xffffff, 6, 0.24); sag.box(0.45, 1.5, 0, 0.9, 0.42, 0.42, 0xffffff);
  sag.cyl(-0.8, 2.8, 0, 0.24, 1.4, 0xffffff, 6, 0.22); sag.box(-0.42, 2.2, 0, 0.8, 0.38, 0.38, 0xffffff);
  const dry = (x, z) => Math.abs(z + 170) > 12 && Math.abs(z - W.PHX_WATER.river.z(x)) > 26 && !(z > 160 && z < W.PHX_WATER.river.z(x) - 16);
  const sagGeo = sag.mesh().geometry; sagGeo.userData.tree = 'cactus';   // 0.60 the Blender saguaros (js/trees.js)
  const scrubGeo = new T.BufferGeometry(); scrubGeo.userData.tree = 'desertscrub';
  inst(scrubGeo, new T.MeshLambertMaterial({ color: 0xffffff }), place(420, (x, z) => outside(x, z) && dry(x, z) && flat(x, z)), (o, p) => { o.position.set(p[0], hf(p[0], p[1]) - 0.05, p[1]); const s = 1.1 + r() * 0.6; o.scale.set(s, s * (0.85 + r() * 0.3), s); o.rotation.y = r() * 6.28; });
  inst(sagGeo, new T.MeshLambertMaterial({ color: 0xffffff }), place(320, (x, z) => outside(x, z) && dry(x, z) && flat(x, z)), (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.7 + r() * 0.9; o.scale.set(s, s * (0.8 + r() * 0.5), s); o.rotation.y = r() * 6.28; c.setRGB(0.32 + r() * 0.08, 0.45 + r() * 0.1, 0.24); }, true);
  const bush = new T.IcosahedronGeometry(1, 0); bush.translate(0, 0.6, 0);
  inst(bush, G.windMatFor(0xffffff), place(1300, (x, z) => outside(x, z) && flat(x, z)), (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) - 0.2, p[1]); const s = 0.35 + r() * 0.75; o.scale.set(s, s * 0.7, s); o.rotation.y = r() * 6.28; c.setRGB(0.44 + r() * 0.06, 0.46 + r() * 0.06, 0.26); });
  inst(new T.DodecahedronGeometry(1, 0), new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), place(700, (x, z) => outside(x, z) && (hf(x, z) > 3 || !flat(x, z))), (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) - 0.3, p[1]); const s = 0.6 + r() * r() * 3.4; o.scale.set(s * (0.8 + r() * 0.6), s * 0.65, s); o.rotation.set(r(), r() * 6.28, r() * 0.4); const v = 0.8 + r() * 0.3; c.setRGB(0.6 * v, 0.4 * v, 0.3 * v); }, true);
  const cot = new G.Builder(); cot.cyl(0, 2.2, 0, 0.35, 4.4, 0x6a5a48, 7, 0.24); cot.geo(new T.IcosahedronGeometry(1, 0), 0, 5.6, 0, 2.6, 2.0, 2.4, 0x5a7a3a); cot.geo(new T.IcosahedronGeometry(1, 0), 1.1, 6.6, 0.5, 1.8, 1.5, 1.8, 0x6a8a44); cot.geo(new T.IcosahedronGeometry(1, 0), -1.0, 6.0, -0.6, 1.6, 1.4, 1.6, 0x4e6e34);
  const wetPts = place(220, (x, z) => (Math.abs(Math.abs(z + 170) - 12) < 6 || Math.abs(Math.abs(z - W.PHX_WATER.river.z(x)) - 22) < 8) && outside(x, z));
  inst(cot.mesh().geometry, vcol(G.windMatFor(0xffffff)), wetPts, (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.8 + r() * 0.6; o.scale.set(s, s, s); o.rotation.y = r() * 6.28; const v = 0.9 + r() * 0.2; c.setRGB(v, v, v); }, true);
}
const STYLES = { phoenix: buildPhoenix };
// 0.34: other files add their own region styles and borrow the helpers
G.regionStyles = STYLES;
G.rx = { placer, instancer, framer, windows, pick, vcol, FACE, drawPhoenixBuilding };

// ---------------- quest pickups in regions ----------------
const baseModel = G.makeModel;
G.makeModel = function (info) {
  if (info.k !== 'o' || (info.ty !== 'potsherd' && info.ty !== 'surveymark')) return baseModel(info);
  const g = new T.Group();
  if (info.ty === 'potsherd') {
    const m = new T.Mesh(new T.CylinderGeometry(0.42, 0.35, 0.08, 6, 1, false, 0, 2.2), new T.MeshLambertMaterial({ color: 0xc8744a }));
    m.rotation.set(0.3, 0, 0.2); m.position.y = 0.12; g.add(m);
    const s = new T.Mesh(new T.TorusGeometry(0.16, 0.025, 4, 10, 4.5), new T.MeshBasicMaterial({ color: 0x5a2a1a })); s.rotation.x = -Math.PI / 2 + 0.3; s.position.set(0.05, 0.17, 0.05); g.add(s);
    g.userData.h = 0.6;
  } else {
    const m = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 0.1, 12), new T.MeshLambertMaterial({ color: 0xd0a040, emissive: 0x403010 }));
    m.position.y = 1.0; g.add(m); const post = new T.Mesh(new T.CylinderGeometry(0.08, 0.1, 1, 6), new T.MeshLambertMaterial({ color: 0x6a5a4a })); post.position.y = 0.5; g.add(post);
    g.userData.h = 1.3;
  }
  g.userData.obj = true; g.userData.spin = 0;
  return g;
};
})();
