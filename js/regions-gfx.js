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

// ---------------- 0.73 the pulp prop kit: chunky weird-west props and painted vertex colour, shared by the region files ----------------
// Everything goes into the builders the regions already merge, so it costs no draw calls. Yaw is a turn about +y (local
// +z faces (sin yaw, cos yaw)). Rocks, scrub and grass keep the triangle counts of the primitives they replace.
const KIT = (() => {
  const h3 = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
  const V = (x, y, z) => new T.Vector3(x, y, z), UP = V(0, 1, 0);
  const unit = () => KIT_BOX || (KIT_BOX = new T.BoxGeometry(1, 1, 1));
  let KIT_BOX = null;
  // a square timber (or rod, or rope) from one point to another
  const beam = (b, x0, y0, z0, x1, y1, z1, t, col, t2) => {
    const d = V(x1 - x0, y1 - y0, z1 - z0), L = d.length() || 0.001;
    return b.add(unit(), new T.Matrix4().compose(V((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), new T.Quaternion().setFromUnitVectors(UP, d.multiplyScalar(1 / L)), V(t, L, t2 || t)), col);
  };
  // build something in its own local frame (feet at the origin, front toward +z), then set it down turned by yaw
  const place = (b, x, y, z, yaw, fn, glow) => {
    const l = new G.Builder(), lg = new G.Builder(); fn(l, lg);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    for (const [src, dst] of [[l, b], [lg, glow || b]]) {
      const P = src.pos, N = src.nor;
      for (let i = 0; i < P.length; i += 3) { dst.pos.push(x + P[i] * c + P[i + 2] * s, y + P[i + 1], z - P[i] * s + P[i + 2] * c); dst.nor.push(N[i] * c + N[i + 2] * s, N[i + 1], -N[i] * s + N[i + 2] * c); }
      for (let i = 0; i < src.col.length; i++) dst.col.push(src.col[i]);
    }
  };
  // flat triangles from a list of points (each three make a face, counter-clockwise from outside)
  const tris = (b, pts, col) => {
    const c = new T.Color(col), a = V(0, 0, 0), e = V(0, 0, 0);
    for (let i = 0; i < pts.length; i += 3) {
      a.fromArray(pts[i + 1]).sub(V(...pts[i])); e.fromArray(pts[i + 2]).sub(V(...pts[i])); a.cross(e).normalize();
      for (let k = 0; k < 3; k++) { b.pos.push(...pts[i + k]); b.nor.push(a.x, a.y, a.z); b.col.push(c.r, c.g, c.b); }
    }
  };
  // a gable roof, ridge along x, eaves at y (local frame)
  const gable = (b, x, y, z, w, h, d, col, end) => {
    const a = [x - w / 2, y, z + d / 2], c = [x + w / 2, y, z + d / 2], e = [x - w / 2, y, z - d / 2], f = [x + w / 2, y, z - d / 2], r = [x - w / 2, y + h, z], s = [x + w / 2, y + h, z];
    tris(b, [a, c, s, a, s, r, f, e, r, f, r, s], col); tris(b, [e, a, r, c, f, s], end == null ? col : end);
  };
  // painted light and grime: dark, dusty feet; sun-bleached tops; cool violet under every overhang; a little unevenness
  // from face to face so no two planks match. ground is a height function (or a number).
  const paint = (b, ground, o) => {
    o = o || {}; const P = b.pos, N = b.nor, C = b.col, gf = typeof ground === 'function' ? ground : () => ground || 0, dust = o.dust === false ? 0 : 0.22;
    for (let i = 0; i < P.length; i += 3) {
      const y = P[i + 1] - gf(P[i], P[i + 2]), nx = N[i], ny = N[i + 1], nz = N[i + 2];
      const t = sat(y / 2.6), ao = 0.62 + 0.38 * t * (2 - t) + 0.1 * sat((y - 2.6) / 9);
      const d = nx * P[i] + ny * P[i + 1] + nz * P[i + 2], v = 0.9 + 0.2 * h3(Math.round(nx * 7) + 1, Math.round(ny * 7) + Math.round(d * 3) * 0.37, Math.round(nz * 7));
      let r = ao * v, g = r, bl = r;
      if (ny > 0.6) { r *= 1.14; g *= 1.09; bl *= 0.98; }
      else if (ny < -0.5) { r *= 0.62; g *= 0.56; bl *= 0.74; }
      else if (nx + nz > 0.35) { r *= 1.07; g *= 1.01; bl *= 0.93; }
      else if (nx + nz < -0.35) { r *= 0.86; g *= 0.86; bl *= 1.0; }
      const k = dust * sat(1 - y / 1.1);
      C[i] = C[i] * r * (1 - k) + 0.3 * k; C[i + 1] = C[i + 1] * g * (1 - k) + 0.17 * k; C[i + 2] = C[i + 2] * bl * (1 - k) + 0.09 * k;
    }
    return b;
  };
  // ---- rock, scrub, grass: same triangles as the plain solids, but faceted, painted and uneven
  const cache = {};
  const rockGeo = (seed, o) => {
    const key = 'r' + (seed || 1) + (o && o.tall ? 't' : ''); if (cache[key]) return cache[key];
    const g = new T.DodecahedronGeometry(1, 0), p = g.attributes.position, col = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), id = Math.round(x * 9) * 1.3 + Math.round(y * 9) * 7.7 + Math.round(z * 9) * 17.1;
      const j = 0.72 + h3(id, seed || 1, 2) * 0.62; p.setXYZ(i, x * j, y > 0 ? y * j * (o && o.tall ? 1.35 : 1) : Math.max(y * j, -0.5), z * j);
    }
    g.computeVertexNormals(); const n = g.attributes.normal;
    for (let i = 0; i < p.count; i += 3) {
      const ny = n.getY(i), cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, f = 0.86 + h3(i, seed || 1, 5) * 0.28, band = Math.sin(cy * 8 + (seed || 1)) > 0.35 ? 0.84 : 1;
      let r = f * band, gg = r, b = r;
      if (ny > 0.55) { r = f * 1.3; gg = f * 1.22; b = f * 1.05; } else if (ny < -0.2) { r = 0.4; gg = 0.35; b = 0.48; } else if (cy < -0.2) { r *= 0.7; gg *= 0.66; b *= 0.72; }
      for (let k = 0; k < 3; k++) col.push(r, gg, b);
    }
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    return (cache[key] = g);
  };
  const rock = (b, x, y, z, sx, sy, sz, col, ry, seed) => {
    const g = rockGeo(seed || 1 + Math.floor(h3(x, y, z) * 4)), c = new T.Color(col), from = b.col.length;
    b.add(g, new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromAxisAngle(UP, ry || 0), V(sx, sy, sz)), c);
    const s = g.attributes.color.array; for (let i = 0; i < s.length; i++) b.col[from + i] *= s[i];
    return b;
  };
  // a thorny scrub clump (20 triangles): spikes thrown out, dark at the root, pale at the tips
  const bushGeo = () => {
    if (cache.bush) return cache.bush;
    const g = new T.IcosahedronGeometry(1, 0), p = g.attributes.position, col = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), id = Math.round(x * 9) * 1.3 + Math.round(y * 9) * 7.7 + Math.round(z * 9) * 17.1, hi = h3(id, 3, 9), j = hi > 0.45 ? 1.2 + hi * 0.4 : 0.55 + hi * 0.5;
      p.setXYZ(i, x * j, y * j + 0.6, z * j); const v = 0.45 + sat((y * j + 0.9) / 2) * 0.75 + (j > 1 ? 0.2 : -0.1); col.push(v * 1.04, v, v * 0.88);
    }
    g.computeVertexNormals(); const n = g.attributes.normal;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, n.getX(i) * 0.5, Math.abs(n.getY(i)) * 0.5 + 0.6, n.getZ(i) * 0.5);
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    return (cache.bush = g);
  };
  // a tuft of curved-away blades (both faces drawn): dark at the root, bright at the tip
  const tuftGeo = (rad, hh, blades) => {
    const key = 'g' + rad + ',' + hh + ',' + (blades || 5); if (cache[key]) return cache[key];
    const pos = [], nor = [], col = [], n = blades || 5;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + h3(i, n, 1), ca = Math.cos(a), sa = Math.sin(a), w = rad * 0.34, tall = hh * (0.65 + h3(i, n, 2) * 0.55), out = rad * (0.5 + h3(i, n, 3) * 0.8);
      const p0 = [ca * rad * 0.2 - sa * w, -0.04, sa * rad * 0.2 + ca * w], p1 = [ca * rad * 0.2 + sa * w, -0.04, sa * rad * 0.2 - ca * w], t = [ca * out, tall, sa * out];
      for (const tri of [[p0, p1, t], [p1, p0, t]]) for (const q of tri) { pos.push(...q); nor.push(ca * 0.25, 0.95, sa * 0.25); const v = q === t ? 1.35 : 0.58; col.push(v, v, v * (q === t ? 0.9 : 1)); }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    return (cache[key] = g);
  };
  // ---- small things
  // a longhorn skull, nailed up or lying: facing +z, horns out to the sides
  const skull = (b, x, y, z, yaw, s) => place(b, x, y, z, yaw || 0, (l) => {
    const k = s || 1, bone = 0xe8dcc0;
    l.box(0, 0, 0, 0.42 * k, 0.36 * k, 0.2 * k, bone); l.box(0, -0.3 * k, 0.03 * k, 0.22 * k, 0.34 * k, 0.16 * k, 0xd8c8a8);
    for (const sd of [-1, 1]) { l.box(sd * 0.11 * k, 0.01 * k, 0.11 * k, 0.1 * k, 0.08 * k, 0.02, 0x1a120c); beam(l, sd * 0.18 * k, 0.08 * k, 0, sd * 0.55 * k, 0.1 * k, 0, 0.11 * k, 0xcab890); beam(l, sd * 0.53 * k, 0.09 * k, 0, sd * 0.78 * k, 0.36 * k, 0, 0.07 * k, 0x8a7458); }
  });
  const lantern = (b, glow, x, y, z) => { glow.box(x, y, z, 0.26, 0.34, 0.26, 0xffc060); b.box(x, y + 0.23, z, 0.38, 0.1, 0.38, 0x241c18); b.box(x, y - 0.2, z, 0.32, 0.08, 0.32, 0x241c18); b.box(x, y + 0.36, z, 0.08, 0.18, 0.08, 0x241c18); };
  // a bellied barrel with iron hoops
  const barrel = (b, x, y, z, r, h, col) => {
    b.cyl(x, y + h * 0.25, z, r * 0.86, h * 0.5, col || 0x7a5030, 9, r * 1.08); b.cyl(x, y + h * 0.75, z, r * 1.08, h * 0.5, col || 0x6e4628, 9, r * 0.86);
    for (const k of [0.16, 0.5, 0.84]) b.cyl(x, y + h * k, z, r * (k === 0.5 ? 1.12 : 1.02), h * 0.07, 0x2a2624, 9);
  };
  const crate = (b, x, y, z, s, ry, col) => place(b, x, y, z, ry || 0, (l) => {
    l.box(0, s / 2, 0, s, s * 0.92, s, col || 0x8a6a40);
    for (const sz of [-1, 1]) { for (const yy of [0.06, 0.9]) l.box(0, s * yy, sz * s * 0.5, s * 1.06, s * 0.12, s * 0.06, 0x5a4028); beam(l, -s * 0.45, s * 0.12, sz * s * 0.52, s * 0.45, s * 0.84, sz * s * 0.52, s * 0.09, 0x5a4028, s * 0.03); }
  });
  // a spoked wagon wheel standing in the plane that holds its axle's normal: axle along local x, turned by yaw
  const wheel = (b, x, y, z, R, yaw, col) => place(b, x, y, z, yaw || 0, (l) => {
    const n = 10, c = col || 0x5a3e24;
    for (let i = 0; i < n; i++) { const a = i / n * 6.2832, a1 = (i + 1) / n * 6.2832; beam(l, 0, Math.sin(a) * R, Math.cos(a) * R, 0, Math.sin(a1) * R, Math.cos(a1) * R, R * 0.16, i % 2 ? c : 0x4a3220, R * 0.13); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * 3.1416 + 0.3; beam(l, 0, -Math.sin(a) * R, -Math.cos(a) * R, 0, Math.sin(a) * R, Math.cos(a) * R, R * 0.085, 0x9a7446); }
    l.box(0, 0, 0, R * 0.3, R * 0.3, R * 0.3, 0x2a2420);
  });
  // a tall iron stack: banded, with a flared cap, soot-black at the lip
  const stack = (b, x, y, z, r, h, col) => {
    b.cyl(x, y + h / 2, z, r * 1.1, h, col || 0x4a3430, 9, r * 0.82);
    b.cyl(x, y + 0.5, z, r * 1.45, 1.0, 0x6a5a4a, 9, r * 1.25);
    for (const k of [0.35, 0.65, 0.9]) b.cyl(x, y + h * k, z, r * 1.16, 0.22, 0x221c1a, 9);
    b.cyl(x, y + h + 0.3, z, r * 0.86, 0.6, 0x241c1a, 9, r * 1.35); b.cyl(x, y + h + 0.66, z, r * 1.42, 0.14, 0x120e0c, 9);
  };
  // a plank shack: board-and-batten walls, a corrugated gable roof, a lit window, a crooked stovepipe
  const shack = (b, glow, x, y, z, yaw, w, h, d, o) => place(b, x, y, z, yaw, (l, g) => {
    o = o || {}; const wall = o.wall || 0x8a6a48, roof = o.roof || 0x6a5a56, rise = o.rise || d * 0.3;
    l.box(0, h / 2, 0, w, h, d, wall);
    const n = Math.max(3, Math.round(w / 1.3)); for (let i = 0; i <= n; i++) { const u = -w / 2 + i * w / n; for (const s of [-1, 1]) l.box(u, h / 2, s * d / 2, 0.14, h, 0.1, 0x6a4a30); }
    for (const s of [-1, 1]) for (const t of [-1, 1]) l.box(s * w / 2, h / 2, t * d / 2, 0.26, h + 0.1, 0.26, 0x4a3422);
    gable(l, 0, h, 0, w + 0.9, rise, d + 0.9, roof, wall);
    const m = Math.max(4, Math.round(w / 0.9)); for (let i = 0; i < m; i++) { const u = -w / 2 - 0.3 + (i + 0.5) * (w + 0.6) / m; for (const s of [-1, 1]) beam(l, u, h + 0.04, s * (d / 2 + 0.45), u, h + rise + 0.04, 0, 0.09, i % 3 === 1 ? 0x8a4a30 : 0x4a4244); }
    l.box(0, h + rise + 0.06, 0, w + 1.0, 0.14, 0.24, 0x3a302c);
    const dx = o.door == null ? -w * 0.2 : o.door; l.box(dx, 1.15, d / 2 + 0.05, 1.3, 2.3, 0.08, 0x2e1c10); l.box(dx, 2.38, d / 2 + 0.08, 1.7, 0.18, 0.16, 0x4a3422);
    const wx = dx > 0 ? -w * 0.24 : w * 0.24; l.box(wx, 1.75, d / 2 + 0.04, 1.25, 1.1, 0.08, 0x3a2818); g.box(wx, 1.75, d / 2 + 0.09, 0.95, 0.8, 0.04, 0xffc070); l.box(wx, 1.75, d / 2 + 0.13, 0.07, 0.8, 0.03, 0x3a2818); l.box(wx, 1.75, d / 2 + 0.13, 0.95, 0.07, 0.03, 0x3a2818);
    l.cyl(w * 0.3, h + rise * 0.7 + 0.5, -d * 0.18, 0.22, 1.3, 0x2a2626, 7); beam(l, w * 0.3, h + rise * 0.7 + 1.0, -d * 0.18, w * 0.3 + 0.35, h + rise * 0.7 + 2.0, -d * 0.18, 0.36, 0x2a2626); l.cyl(w * 0.3 + 0.38, h + rise * 0.7 + 2.1, -d * 0.18, 0.34, 0.12, 0x161210, 7);
    if (o.skull) skull(l, dx, 2.95, d / 2 + 0.2, 0, 0.85);
  }, glow);
  // a mine's gallows frame: splayed timber legs on rock footings, crossed braces, a spoked sheave wheel, the cable and
  // the ore bucket on it, a lantern, and a skull on the cap for luck. Front toward +z, hoist house at -z.
  const headframe = (b, glow, x, y, z, yaw, o) => place(b, x, y, z, yaw, (l, g) => {
    o = o || {}; const H = o.H || 12, W0 = o.w || 1.8, c1 = 0x7a5232, c2 = 0x5a3a24, iron = 0x2e2a2c;
    for (const s of [-1, 1]) {
      beam(l, s * (W0 + 0.5), 0, 0, s * W0 * 0.78, H, 0, 0.55, c1); beam(l, s * (W0 + 0.6), 0, -4.4, s * W0 * 0.72, H * 0.9, -0.2, 0.42, c2);
      for (const [zz, xx] of [[0, W0 + 0.5], [-4.4, W0 + 0.6]]) l.box(s * xx, 0.25, zz, 1.0, 0.5, 1.0, 0x8a7e70);
      beam(l, s * (W0 + 0.3), H * 0.3, -3.0, s * (W0 + 0.2), H * 0.3, 0, 0.24, c2); beam(l, s * (W0 + 0.35), 0.6, -3.6, s * W0 * 0.9, H * 0.3, 0, 0.2, c2);
    }
    const lv = [0.5, H * 0.34, H * 0.66, H - 0.45];
    for (let i = 1; i < lv.length; i++) {
      const w1 = W0 * (1.22 - 0.44 * lv[i] / H) + 0.3; l.box(0, lv[i], 0, w1 * 2, 0.34, 0.5, c2);
      for (const s of [-1, 1]) { l.box(s * (w1 - 0.3), lv[i], 0, 0.3, 0.5, 0.64, iron); if (i > 1) beam(l, s * (w1 - 0.2), lv[i - 1], 0.16, -s * (w1 - 0.4), lv[i], 0.16, 0.2, c1); }
    }
    for (const s of [-1, 1]) l.box(s * 0.45, H + 0.55, 0, 0.3, 1.2, 0.6, c2);
    wheel(l, 0, H + 1.35, 0, o.R || 1.35, 0, 0x4a4446);
    beam(l, 0, H + 2.65, 0, 0, H * 0.62, -6.5, 0.08, 0x1c1814); beam(l, 0, H + 1.3, 1.3, 0, 2.9, 1.3, 0.08, 0x1c1814);
    l.cyl(0, 2.35, 1.3, 0.55, 1.1, 0x4a3a34, 8, 0.7); l.cyl(0, 2.9, 1.3, 0.74, 0.12, iron, 8);
    for (let i = 0; i < 5; i++) rock(l, (h3(i, 1, 1) - 0.5) * 0.8, 3.0, 1.3 + (h3(i, 2, 2) - 0.5) * 0.8, 0.28, 0.24, 0.28, i % 2 ? 0x9a9aa8 : 0xc8a860);
    l.box(0, 0.18, 1.3, 2.6, 0.36, 2.6, c2); l.box(0, 0.4, 1.3, 1.8, 0.1, 1.8, 0x0e0a08);
    lantern(l, g, W0 + 0.75, 2.6, 0.45); beam(l, W0, 3.1, 0, W0 + 0.75, 3.05, 0.45, 0.1, iron);
    skull(l, 0, H - 0.45, 0.45, 0, 1.25);
    // the ore heap, barrels and a crate at the foot
    for (let i = 0; i < 7; i++) rock(l, -W0 - 1.6 - h3(i, 3, 1) * 1.6, 0.3 + (i > 4 ? 0.5 : 0), 0.6 + h3(i, 4, 1) * 2.4 - 1, 0.7, 0.55, 0.7, i % 3 === 0 ? 0xb0a488 : 0x7a706a, i);
    barrel(l, W0 + 1.5, 0, -1.6, 0.45, 1.15); barrel(l, W0 + 1.4, 0, -2.6, 0.42, 1.05); crate(l, W0 + 2.3, 0, -1.9, 0.9, 0.5);
  }, glow);
  // a leaning, sun-split fence: tapered posts and uneven rails (three solids a bay, as before); a skull now and then
  const fence = (b, hf, x0, z0, x1, z1, col, o) => {
    o = o || {}; const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / (o.bay || 3))), H = o.h || 1.2, cols = col ? [col, col, col] : [0x7a5a3e, 0x8a6a48, 0x6a4c34];
    let px = x0, pz = z0, py = hf(x0, z0);
    for (let k = 1; k <= n; k++) {
      const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n, y = hf(x, z), j = h3(px, pz, k), lx = (j - 0.5) * 0.18, lz = (h3(pz, px, k) - 0.5) * 0.18;
      beam(b, px, py - 0.1, pz, px + lx, py + H * (0.95 + j * 0.25), pz + lz, 0.22, 0x5a4030);
      beam(b, px, py + H * 0.8 + (j - 0.5) * 0.14, pz, x, y + H * 0.8 - (j - 0.5) * 0.14, z, 0.15, cols[k % 3], 0.1);
      if (o.split) beam(b, px, py + H * 0.22, pz, x, y + H * 0.68, z, 0.14, cols[(k + 1) % 3], 0.1);
      else beam(b, px, py + H * 0.42 - (j - 0.5) * 0.16, pz, x, y + H * 0.42 + (j - 0.5) * 0.16, z, 0.15, cols[(k + 1) % 3], 0.1);
      if (o.skull && k % 9 === 4) skull(b, px + lx, py + H * 1.18, pz + lz, j * 6.28, 0.55);
      px = x; pz = z; py = y;
    }
  };
  // a weathered grave board with a shaped head, or a cross with a hat or a wreath on it
  const grave = (b, x, y, z, i, col) => place(b, x, y, z, (h3(x, z, 1) - 0.5) * 0.5, (l) => {
    const t = (h3(x, z, 2) - 0.5) * 0.28, k = i % 4, c = col || [0x9a8466, 0x8a7458, 0xa89070][i % 3];
    if (k < 2) { beam(l, 0, -0.1, 0, t, 1.6, 0, 0.17, c, 0.13); beam(l, t * 0.7 - 0.45, 1.16, 0, t * 0.7 + 0.45, 1.16 + t * 0.4, 0, 0.16, c, 0.12); if (k === 0 && i % 12 === 0) { l.cyl(t, 1.66, 0, 0.3, 0.05, 0x3a2a1e, 8); l.cyl(t, 1.8, 0, 0.17, 0.26, 0x3a2a1e, 8, 0.13); } }
    else if (k === 2) { beam(l, 0, -0.1, 0, t, 0.95, 0, 0.66, c, 0.14); tris(l, [[t - 0.34, 0.92, 0.075], [t + 0.34, 0.92, 0.075], [t, 1.3, 0.075], [t + 0.34, 0.92, -0.075], [t - 0.34, 0.92, -0.075], [t, 1.3, -0.075]], c); l.box(t, 0.78, 0.09, 0.42, 0.06, 0.02, 0x3a2a1e); l.box(t, 0.6, 0.09, 0.3, 0.06, 0.02, 0x3a2a1e); }
    else { rock(l, 0, 0.3, 0, 0.45, 0.42, 0.35, 0x9a8a74); rock(l, 0.05, 0.75, 0, 0.3, 0.28, 0.25, 0xb0a088); beam(l, 0, 0.8, 0, t, 1.45, 0, 0.1, c); beam(l, -0.22, 1.2, 0, 0.22, 1.24, 0, 0.09, c); }
  });
  // a ridge-pole tent with a dark open flap, guy ropes and pegs
  const tent = (b, hf, x, z, yaw, col) => place(b, x, hf(x, z), z, yaw || 0, (l) => {
    const c = col || 0xe0d4b4, w = 1.6, h = 2.3, d = 1.55, wall = 0.55;
    for (const s of [-1, 1]) {
      const a = [s * w, wall, -d], bb = [s * w, wall, d], r0 = [0, h, -d], r1 = [0, h - 0.12, 0], r2 = [0, h, d], m = [s * w * 0.55, (h + wall) / 2 - 0.16, 0], e0 = [s * w, 0, -d], e1 = [s * w, 0, d];
      const faces = [a, m, r0, a, bb, m, bb, r2, m, r0, m, r1, m, r2, r1];
      const wf = [e0, e1, bb, e0, bb, a];
      for (const set of [[faces, c], [wf, 0xc0b090]]) { const f = set[0]; const out = []; for (let i = 0; i < f.length; i += 3) { if (s > 0) out.push(f[i], f[i + 2], f[i + 1]); else out.push(f[i], f[i + 1], f[i + 2]); } tris(l, out, set[1]); tris(l, out.map((p, i) => out[i - i % 3 + [0, 2, 1][i % 3]]), 0x8a7a60); }
      for (const zz of [-d, d]) { beam(l, s * w, wall, zz, s * (w + 0.9), 0.05, zz * 1.25, 0.04, 0x8a7450); l.box(s * (w + 0.9), 0.14, zz * 1.25, 0.09, 0.3, 0.09, 0x5a4430); }
    }
    tris(l, [[-w, 0, -d], [0, h, -d], [w, 0, -d]].concat([[-w, 0, -d], [-w, wall, -d], [0, h, -d], [w, 0, -d], [0, h, -d], [w, wall, -d]]), 0xc8b894);
    for (const s of [-1, 1]) tris(l, s > 0 ? [[w, 0, d], [w, wall, d], [0, h, d], [w, 0, d], [0, h, d], [0.55, 0, d]] : [[-w, 0, d], [0, h, d], [-w, wall, d], [-w, 0, d], [-0.55, 0, d], [0, h, d]], 0xd8c8a4);
    tris(l, [[-0.55, 0, d - 0.25], [0.55, 0, d - 0.25], [0, h - 0.1, d - 0.02]], 0x2a2018);
    for (const zz of [-d - 0.06, d + 0.06]) beam(l, 0, 0, zz, 0, h + 0.25, zz, 0.12, 0x5a4028);
    beam(l, 0, h, -d - 0.15, 0, h, d + 0.15, 0.1, 0x5a4028);
  });
  // a freight wagon on spoked wheels, canvas tilt on bows if covered, else a heaped load; tongue toward +z
  const wagon = (b, x, y, z, yaw, o) => place(b, x, y, z, yaw, (l) => {
    o = o || {}; const L = o.L || 4.4, W0 = 1.1, bed = o.bed || 0x8a4a2a, R = o.R || 0.85;
    l.box(0, 1.15, 0, W0 * 2, 0.16, L, 0x5a3a22);
    for (const s of [-1, 1]) { l.box(s * W0, 1.55, 0, 0.14, 0.7, L, bed); l.box(s * (W0 + 0.02), 1.93, 0, 0.2, 0.12, L + 0.15, 0xc8a050); for (let k = -2; k <= 2; k++) l.box(s * (W0 + 0.09), 1.52, k * L / 4.6, 0.06, 0.8, 0.14, 0x3a2a1a); }
    for (const s of [-1, 1]) l.box(0, 1.55, s * (L / 2 - 0.06), W0 * 2, 0.7, 0.12, bed);
    for (const zz of [-L / 2 + 0.75, L / 2 - 0.75]) { l.box(0, R, zz, W0 * 2 + 0.6, 0.14, 0.14, 0x2a2420); const rr = zz < 0 ? R * 1.12 : R * 0.9; for (const s of [-1, 1]) wheel(l, s * (W0 + 0.28), rr, zz, rr, 0); }
    beam(l, 0, R, L / 2, 0, 0.45, L / 2 + 2.2, 0.14, 0x5a3a22);
    if (o.cover) { const n = 6, c = o.cover === true ? 0xe8dcc0 : o.cover;
      for (let k = 0; k < 4; k++) { const z0 = -L / 2 + k * L / 4, z1 = z0 + L / 4, sag = (j) => 1 + 0.05 * (j % 2);
        for (let j = 0; j < n; j++) { const a0 = j / n * Math.PI, a1 = (j + 1) / n * Math.PI, p = (a, zz, s) => [Math.cos(a) * W0 * 1.04 * s, 1.9 + Math.sin(a) * 1.35 * s, zz];
          tris(l, [p(a0, z1, sag(k)), p(a0, z0, sag(k)), p(a1, z0, sag(k)), p(a0, z1, sag(k)), p(a1, z0, sag(k)), p(a1, z1, sag(k))], k % 2 ? c : 0xd4c6a6); } }
      for (const s of [-1, 1]) for (let j = 0; j < n; j++) { const a0 = j / n * Math.PI, a1 = (j + 1) / n * Math.PI; const q = [[0, 2.1, s * (L / 2 - 0.15)], [Math.cos(a0) * W0, 1.9 + Math.sin(a0) * 1.3, s * L / 2], [Math.cos(a1) * W0, 1.9 + Math.sin(a1) * 1.3, s * L / 2]]; tris(l, s > 0 ? q : [q[0], q[2], q[1]], 0x4a3a2a); }
    } else if (o.ore) for (let i = 0; i < 14; i++) rock(l, (h3(i, 1, x) - 0.5) * 1.4, 1.9 + (i > 9 ? 0.35 : 0), (h3(i, 2, x) - 0.5) * (L - 1), 0.5, 0.4, 0.5, i % 4 === 0 ? 0xd8ccb8 : o.ore, i);
    else { crate(l, -0.45, 1.2, -L * 0.25, 0.9, 0.1); barrel(l, 0.45, 1.2, L * 0.05, 0.42, 1.0); crate(l, -0.2, 1.2, L * 0.28, 0.75, -0.2, 0xa8844c); }
  });
  // a mule, ox or horse in harness, facing +z (scenery only; riders' beasts are elsewhere)
  const mule = (b, x, y, z, yaw, col) => place(b, x, y, z, yaw, (l) => {
    l.box(0, 1.15, 0.05, 0.66, 0.72, 1.45, col); l.box(0, 1.22, 0.62, 0.74, 0.82, 0.5, col); l.box(0, 1.2, -0.56, 0.72, 0.76, 0.42, col);
    beam(l, 0, 1.3, 0.72, 0, 1.9, 1.12, 0.34, col); beam(l, 0, 1.96, 1.04, 0, 1.6, 1.55, 0.3, col, 0.34); l.box(0, 1.6, 1.54, 0.27, 0.24, 0.2, 0xc8b498);
    for (const s of [-1, 1]) { beam(l, s * 0.1, 2.04, 1.04, s * 0.22, 2.46, 0.96, 0.1, 0x4a3628); for (const zz of [0.55, -0.55]) { beam(l, s * 0.25, 0.95, zz, s * 0.25, 0.42, zz + 0.04, 0.2, col); beam(l, s * 0.25, 0.44, zz + 0.04, s * 0.25, 0, zz, 0.13, 0x2e241c); } }
    l.box(0, 1.72, 0.9, 0.1, 0.42, 0.3, 0x241a12); beam(l, 0, 1.4, -0.75, 0, 0.6, -0.95, 0.14, 0x241a12); l.box(0, 1.25, 0.82, 0.8, 0.14, 0.14, 0x2a1a10); l.box(0, 1.2, 0.84, 0.16, 0.16, 0.14, 0xc8a040);
  });
  // a locomotive: boiler, brass bands, diamond stack, domes, lit cab, spoked drivers, cowcatcher, headlamp. Faces +z.
  const loco = (b, glow, x, y, z, yaw, o) => place(b, x, y, z, yaw, (l, g) => {
    o = o || {}; const red = o.col || 0x8a2418, black = 0x221e22, brass = 0xd0a040;
    const tube = (z0, z1, yy, r, c) => l.add(new T.CylinderGeometry(r, r, 1, 12), new T.Matrix4().compose(V(0, yy, (z0 + z1) / 2), new T.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2), V(1, z1 - z0, 1)), c);
    l.box(0, 1.15, -0.2, 2.1, 0.3, 7.0, black);
    tube(-0.9, 2.5, 2.25, 0.82, 0x34303a); tube(2.5, 3.1, 2.25, 0.9, black); for (const zz of [-0.6, 0.5, 1.6, 2.5]) tube(zz, zz + 0.12, 2.25, 0.87, brass);
    l.cyl(0, 3.45, 2.6, 0.24, 0.9, black, 8); l.cyl(0, 4.2, 2.6, 0.26, 0.7, black, 8, 0.66); l.cyl(0, 4.75, 2.6, 0.68, 0.4, black, 8, 0.32); l.cyl(0, 5.0, 2.6, 0.36, 0.1, brass, 8);
    for (const zz of [0.0, 1.3]) { l.cyl(0, 3.25, zz, 0.3, 0.6, brass, 8); l.cyl(0, 3.6, zz, 0.34, 0.12, brass, 8, 0.12); }
    g.box(0, 3.05, 3.15, 0.44, 0.44, 0.1, 0xfff2b0); l.box(0, 3.05, 3.02, 0.6, 0.6, 0.24, red); l.box(0, 3.4, 3.02, 0.7, 0.08, 0.34, brass);
    l.box(0, 2.3, -2.1, 2.3, 2.1, 2.0, red); l.box(0, 3.5, -2.1, 2.7, 0.2, 2.6, black); l.box(0, 3.64, -2.1, 2.0, 0.14, 2.3, 0x4a2a22);
    for (const s of [-1, 1]) { for (const zz of [-2.55, -1.65]) { g.box(s * 1.17, 2.75, zz, 0.04, 0.7, 0.6, 0xffc070); l.box(s * 1.18, 3.15, zz, 0.06, 0.1, 0.74, brass); } l.box(s * 1.19, 1.9, -2.1, 0.05, 0.14, 1.7, brass); }
    for (const s of [-1, 1]) { for (const zz of [-1.0, 0.45]) wheel(l, s * 0.98, 0.72, zz, 0.72, 0, red); for (const zz of [1.85, 2.75]) wheel(l, s * 0.98, 0.42, zz, 0.42, 0, black); wheel(l, s * 0.98, 0.45, -2.8, 0.45, 0, black); beam(l, s * 1.12, 0.72, -1.0, s * 1.12, 0.72, 0.45, 0.14, 0xb8b0a8, 0.06); beam(l, s * 1.1, 0.72, 0.45, s * 1.0, 0.95, 2.1, 0.12, 0xb8b0a8, 0.06); l.box(s * 0.92, 1.0, 2.25, 0.4, 0.5, 0.8, black); }
    for (let k = -4; k <= 4; k++) beam(l, k * 0.25, 1.1, 3.35, k * 0.33, 0.22, 4.35 - Math.abs(k) * 0.2, 0.12, red);
    l.box(0, 1.12, 3.4, 2.4, 0.22, 0.3, black);
    skull(l, 0, 2.2, 3.22, 0, 0.9);
  }, glow);
  // a wooden coach: clerestory roof, a row of lit windows, painted trim, open end platforms
  const coach = (b, glow, x, y, z, yaw, col) => place(b, x, y, z, yaw, (l, g) => {
    const c = col || 0x6a2a22;
    l.box(0, 2.2, 0, 2.5, 2.0, 6.0, c); l.box(0, 3.3, 0, 2.75, 0.2, 6.5, 0x2a2224); l.box(0, 3.55, 0, 1.5, 0.34, 5.4, c); l.box(0, 3.78, 0, 1.8, 0.14, 5.8, 0x2a2224);
    for (const s of [-1, 1]) {
      for (let w = 0; w < 5; w++) { const zz = -2.3 + w * 1.15; g.box(s * 1.27, 2.55, zz, 0.04, 0.8, 0.66, 0xffc878); l.box(s * 1.28, 3.0, zz, 0.06, 0.1, 0.82, 0xd0a040); }
      l.box(s * 1.28, 2.05, 0, 0.06, 0.1, 6.0, 0xd0a040); l.box(s * 1.28, 1.35, 0, 0.06, 0.16, 6.0, 0xd0a040);
      l.box(0, 1.12, s * 3.25, 2.3, 0.14, 0.6, 0x2a2224); for (const u of [-1.1, 1.1]) l.box(u, 1.65, s * 3.5, 0.07, 1.0, 0.07, 0x2a2224); l.box(0, 2.15, s * 3.5, 2.3, 0.08, 0.07, 0xd0a040);
      for (const zz of [-2.2, -1.3, 1.3, 2.2]) wheel(l, s * 0.98, 0.45, zz, 0.45, 0, 0x34302e);
    }
    l.box(0, 0.9, 0, 1.9, 0.35, 5.8, 0x221e22);
  }, glow);
  // a lighthouse: stone foot, banded tapering tower with windows and a door, railed gallery, glazed lantern, domed cap
  const lighthouse = (b, glow, x, y, z, o) => {
    o = o || {}; const H = o.h || 12, r0 = o.r || 1.9, r1 = r0 * 0.66, c = o.col || 0xf0ece0, c2 = o.stripe || 0xa82a20;
    b.cyl(x, y + 0.5, z, r0 * 1.35, 1.0, 0x8a8278, 12, r0 * 1.2);
    const n = 5; for (let i = 0; i < n; i++) { const a = r0 + (r1 - r0) * i / n, d = r0 + (r1 - r0) * (i + 1) / n; b.cyl(x, y + 1 + (i + 0.5) * (H - 1) / n, z, a, (H - 1) / n, i % 2 ? c2 : c, 12, d); }
    b.box(x, y + 2.0, z + r0 * 0.93, 1.1, 2.0, 0.3, 0x3a2418); b.box(x, y + 3.1, z + r0 * 0.93, 1.5, 0.25, 0.45, 0x6a625a);
    for (const [k, a] of [[0.45, 0.6], [0.68, -0.7], [0.84, 0.2]]) { const rr = r0 + (r1 - r0) * k; b.box(x + Math.sin(a) * rr * 0.97, y + H * k, z + Math.cos(a) * rr * 0.97, 0.6, 0.9, 0.2, 0x3a3230, a); glow.box(x + Math.sin(a) * rr * 1.04, y + H * k, z + Math.cos(a) * rr * 1.04, 0.34, 0.6, 0.06, 0xffd080, a); }
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; beam(b, x + Math.sin(a) * r1, y + H - 0.8, z + Math.cos(a) * r1, x + Math.sin(a) * r1 * 1.6, y + H, z + Math.cos(a) * r1 * 1.6, 0.18, 0x2a2628); }
    b.cyl(x, y + H + 0.15, z, r1 * 1.75, 0.3, 0x2a2628, 12);
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, a1 = (i + 1) / 12 * 6.2832, rr = r1 * 1.66; b.box(x + Math.sin(a) * rr, y + H + 0.65, z + Math.cos(a) * rr, 0.09, 0.9, 0.09, 0x2a2628); beam(b, x + Math.sin(a) * rr, y + H + 1.1, z + Math.cos(a) * rr, x + Math.sin(a1) * rr, y + H + 1.1, z + Math.cos(a1) * rr, 0.09, 0x2a2628); }
    glow.cyl(x, y + H + 1.15, z, r1 * 0.95, 1.7, 0xfff0b0, 8);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; b.box(x + Math.sin(a) * r1, y + H + 1.15, z + Math.cos(a) * r1, 0.12, 1.75, 0.12, 0x2a2628, a); }
    b.cyl(x, y + H + 2.15, z, r1 * 1.4, 0.3, 0x2a2628, 12); b.cyl(x, y + H + 2.7, z, r1 * 1.3, 0.8, c2, 12, r1 * 0.55); b.cyl(x, y + H + 3.3, z, r1 * 0.55, 0.45, c2, 12, 0.12);
    b.cyl(x, y + H + 3.9, z, 0.08, 1.0, 0x2a2628, 5); b.box(x, y + H + 4.2, z, 0.9, 0.3, 0.05, 0x2a2628);
  };
  // a raised water or fuel tank on braced legs, staves banded in iron, a shingle cone, a spout
  const tank = (b, x, y, z, r, legH, o) => {
    o = o || {}; const h = o.h || r * 1.3, leg = r * 0.66;
    for (const s of [-1, 1]) for (const t of [-1, 1]) { beam(b, x + s * leg * 1.25, y - 0.2, z + t * leg * 1.25, x + s * leg, y + legH, z + t * leg, 0.34, 0x6a4a30); }
    for (const s of [-1, 1]) { beam(b, x - leg * 1.2, y + 0.6, z + s * leg * 1.2, x + leg * 1.05, y + legH - 0.4, z + s * leg * 1.05, 0.14, 0x5a3e28); beam(b, x + s * leg * 1.2, y + 0.6, z - leg * 1.2, x + s * leg * 1.05, y + legH - 0.4, z + leg * 1.05, 0.14, 0x5a3e28); }
    b.box(x, y + legH, z, r * 2.1, 0.3, r * 2.1, 0x4a3422);
    b.cyl(x, y + legH + h / 2 + 0.1, z, r, h, o.col || 0x8a6440, 14, r * 0.94);
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.2832; b.box(x + Math.sin(a) * r * 0.975, y + legH + h / 2 + 0.1, z + Math.cos(a) * r * 0.975, 0.09, h, 0.09, 0x6a4a30, a); }
    for (const k of [0.18, 0.5, 0.82]) b.cyl(x, y + legH + h * k, z, r * 1.05, 0.14, 0x2e2826, 14);
    b.cyl(x, y + legH + h + 0.65, z, r * 1.14, 1.1, o.roof || 0x5a3a30, 14, 0.12); b.cyl(x, y + legH + h + 1.45, z, 0.1, 0.6, 0x2e2826, 5);
    beam(b, x + r * 0.9, y + legH + 0.4, z, x + r * 2.1, y + legH - 0.9, z, 0.24, 0x3a3434);
    for (let k = 0; k < Math.floor(legH / 0.5); k++) b.box(x, y + 0.4 + k * 0.5, z + leg * 1.2 + 0.1, 0.6, 0.07, 0.07, 0x3a2a1c);
    for (const u of [-0.32, 0.32]) beam(b, x + u, y, z + leg * 1.25 + 0.1, x + u, y + legH + 0.3, z + leg + 0.1, 0.08, 0x3a2a1c);
  };
  // a swing-boom quarry derrick: mast, guys, boom, block and tackle with a stone slung from it
  const derrick = (b, x, y, z, o) => {
    o = o || {}; const H = o.h || 14, c = 0x7a5232;
    b.box(x, y + 0.3, z, 2.2, 0.6, 2.2, 0x6a5a4a); beam(b, x, y, z, x, y + H, z, 0.55, c);
    for (const [dx, dz] of [[-7, -5], [-6, 6], [2, -8]]) { beam(b, x, y + H, z, x + dx, y, z + dz, 0.07, 0x2a241c); b.box(x + dx, y + 0.25, z + dz, 0.6, 0.5, 0.6, 0x5a4430); }
    const bx = x + 9, by = y + H - 0.8; beam(b, x + 0.3, y + 3, z, bx, by, z, 0.4, c); beam(b, x, y + H, z, bx, by, z, 0.08, 0x2a241c);
    beam(b, x + 0.3, y + 6.5, z, x + 3.4, y + 6.4, z, 0.2, 0x5a3a24);
    const hy = y + (o.load || 4.4); beam(b, bx, by, z, bx, hy + 1.3, z, 0.07, 0x1c1814); b.box(bx, hy + 1.35, z, 0.36, 0.5, 0.2, 0x2e2a2c);
    for (const s of [-1, 1]) beam(b, bx, hy + 1.3, z, bx + s * 0.75, hy + 0.5, z, 0.05, 0x1c1814);
    b.box(bx, hy, z, 1.7, 1.05, 1.05, o.col || 0xc8c0a8, 0.12);
    wheel(b, x - 0.55, y + 1.5, z, 0.8, 0, 0x4a4446); b.box(x - 0.4, y + 0.8, z, 1.0, 0.3, 1.0, 0x5a3a24);
    skull(b, x, y + H + 0.5, z + 0.3, 0, 0.9);
  };
  // a mine ore car on flanged wheels, heaped, facing along z
  const orecar = (b, x, y, z, yaw, ore) => place(b, x, y, z, yaw || 0, (l) => {
    l.box(0, 0.5, 0, 0.9, 0.16, 1.8, 0x2a2624); l.box(0, 0.95, 0, 1.2, 0.75, 1.9, 0x5a4440);
    for (const s of [-1, 1]) { l.box(s * 0.66, 1.34, 0, 0.14, 0.12, 2.1, 0x2e2a2c); l.box(0, 1.34, s * 1.0, 1.44, 0.12, 0.14, 0x2e2a2c); for (const zz of [-0.95, -0.32, 0.32, 0.95]) l.box(s * 0.62, 0.95, zz * 0.92, 0.05, 0.75, 0.12, 0x2e2a2c); for (const zz of [-0.6, 0.6]) l.add(unit(), new T.Matrix4().compose(V(s * 0.6, 0.3, zz), new T.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 4), V(0.14, 0.42, 0.42)), 0x1e1c1e); }
    for (let i = 0; i < 7; i++) rock(l, (h3(i, 1, z) - 0.5) * 0.7, 1.4 + (i > 4 ? 0.22 : 0), (h3(i, 2, z) - 0.5) * 1.4, 0.34, 0.28, 0.34, i % 3 === 0 ? 0xe0c060 : ore || 0x8a8278, i);
  });
  return { orecar, beam, place, tris, gable, paint, rock, rockGeo, bushGeo, tuftGeo, skull, lantern, barrel, crate, wheel, stack, shack, headframe, fence, grave, tent, wagon, mule, loco, coach, lighthouse, tank, derrick };
})();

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
  for (let x = -300; x < 300; x += 26) { const y0 = hf(x, 157); b.box(x, y0 + 4, 157, 0.3, 8, 0.3, 0x4a3a2c); b.box(x, y0 + 7.5, 157, 2.4, 0.2, 0.2, 0x4a3a2c); b.box(x, y0 + 6.8, 157, 1.8, 0.16, 0.16, 0x4a3a2c); for (const u of [-1.05, -0.5, 0.5, 1.05]) b.box(x + u, y0 + 7.72, 157, 0.12, 0.22, 0.12, 0x70c0b0); }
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
  for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = 3 + r() * 13, x = 200 + Math.cos(a) * d, z = 120 + Math.sin(a) * d; b.box(x, hf(x, z) + 0.6, z, 2 + r() * 4, 1.2 + r() * 1.2, 0.7, 0xa8846a, a); KIT.rock(b, x + 1.2, hf(x + 1.2, z + 0.8) + 0.2, z + 0.8, 0.6, 0.45, 0.55, 0xb89478, a); }
  for (let i = 0; i < 16; i++) { const x = -213 + (i % 4) * 5, z = 52 + Math.floor(i / 4) * 5, y = hf(x, z); KIT.grave(b, x, y, z, i); }
  for (const [x, z] of [[-55, -262], [-68, -258], [-62, -275], [-75, -282]]) { const g = new T.ConeGeometry(1, 1, 4); b.geo(g, x, hf(x, z) + 1.5, z, 2.6, 3, 2.2, 0xc8b89a, Math.PI / 4); }
  glow.cyl(-63, hf(-63, -268) + 0.3, -268, 0.8, 0.4, 0xff7020, 8);
  // Hole-in-the-Rock: a red sandstone arch on the buttes
  { const g = new T.TorusGeometry(5, 2.4, 6, 12); b.geo(g, 284, hf(284, 74) + 5, 74, 1, 1, 1, 0x9a4a2e, 0.4); }
  // the summit survey cairn
  for (let i = 0; i < 6; i++) KIT.rock(b, 206 + (i % 2) * 0.2, hf(206, -254) + 0.3 + i * 0.45, -254, 0.9 - i * 0.11, 0.34, 0.9 - i * 0.11, 0x8a7a68, i, 1 + i % 3);
  KIT.paint(b, hf);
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
  inst(KIT.bushGeo(), vcol(G.windMatFor(0xffffff)), place(1300, (x, z) => outside(x, z) && flat(x, z)), (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) - 0.2, p[1]); const s = 0.35 + r() * 0.75; o.scale.set(s, s * 0.7, s); o.rotation.y = r() * 6.28; c.setRGB(0.44 + r() * 0.06, 0.46 + r() * 0.06, 0.26); });
  inst(KIT.rockGeo(3), vcol(new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true })), place(700, (x, z) => outside(x, z) && (hf(x, z) > 3 || !flat(x, z))), (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) - 0.3, p[1]); const s = 0.6 + r() * r() * 3.4; o.scale.set(s * (0.8 + r() * 0.6), s * 0.65, s); o.rotation.set(r(), r() * 6.28, r() * 0.4); const v = 0.8 + r() * 0.3; c.setRGB(0.6 * v, 0.4 * v, 0.3 * v); }, true);
  const cot = new G.Builder(); cot.cyl(0, 2.2, 0, 0.35, 4.4, 0x6a5a48, 7, 0.24); cot.geo(new T.IcosahedronGeometry(1, 0), 0, 5.6, 0, 2.6, 2.0, 2.4, 0x5a7a3a); cot.geo(new T.IcosahedronGeometry(1, 0), 1.1, 6.6, 0.5, 1.8, 1.5, 1.8, 0x6a8a44); cot.geo(new T.IcosahedronGeometry(1, 0), -1.0, 6.0, -0.6, 1.6, 1.4, 1.6, 0x4e6e34);
  const wetPts = place(220, (x, z) => (Math.abs(Math.abs(z + 170) - 12) < 6 || Math.abs(Math.abs(z - W.PHX_WATER.river.z(x)) - 22) < 8) && outside(x, z));
  inst(cot.mesh().geometry, vcol(G.windMatFor(0xffffff)), wetPts, (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.8 + r() * 0.6; o.scale.set(s, s, s); o.rotation.y = r() * 6.28; const v = 0.9 + r() * 0.2; c.setRGB(v, v, v); }, true);
}
const STYLES = { phoenix: buildPhoenix };
// 0.34: other files add their own region styles and borrow the helpers
G.regionStyles = STYLES;
G.rx = { placer, instancer, framer, windows, pick, vcol, FACE, drawPhoenixBuilding, pulp: KIT };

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
