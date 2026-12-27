// TOMBSTONE: AMERICANA - 0.73: the spirits. Every haint, shade, fire ghost, drowned man, dust devil, will-o'-wisp, the
// locusts and Thunderbone, rebuilt as pulp-cover creatures: skulls with burning eyes, ribs, hoods, long tattered
// shrouds that stream in the wind, moss, flame, chains and hats. Each is ONE skinned mesh (one draw call, no lights):
// painted vertex colours, a glow channel and a sway channel in the vertex shader, and a handful of rigid bones that are
// the same userData.rig parts (armL, armR, head, legs, tail) G.animate already poses. Geometry is made once per kind.
// Loaded after js/folk-gfx.js and js/deathvalley-mobs.js, so it wraps their models. It also lends its sculpting kit
// (G.sculptKit) to js/horse-gfx.js.
'use strict';
(() => {
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.makeModel) return;
const T = THREE, D = WWD;

// ================= the sculpting kit =================
const C = (c) => (c && c.isColor ? c : new T.Color(c));
const mix = (a, b, k) => C(a).clone().lerp(C(b), k);
const shade = (c, k) => C(c).clone().multiplyScalar(k);
function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619); return h >>> 0; };
const V = (a) => new T.Vector3(a[0], a[1], a[2]);
class Sculpt {
  constructor() { this.p = []; this.c = []; this.g = []; this.s = []; this.b = []; this.bone = 0; }
  tri(v, cols, al, gl, sw, bones) {
    for (let i = 0; i < 3; i++) {
      this.p.push(v[i].x, v[i].y, v[i].z); this.c.push(cols[i].r, cols[i].g, cols[i].b, al[i]);
      this.g.push(gl[i]); this.s.push(sw[i]); this.b.push(bones[i]);
    }
  }
  // any three.js geometry, placed; o: {col, col2 (top), a, glow, sway, bone, at:[x,y,z], rot:[..], scl:[..]|n}
  add(geo, o) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    const sc = o.scl == null ? [1, 1, 1] : typeof o.scl === 'number' ? [o.scl, o.scl, o.scl] : o.scl;
    const m = new T.Matrix4().compose(V(o.at || [0, 0, 0]), new T.Quaternion().setFromEuler(new T.Euler(...(o.rot || [0, 0, 0]))), V(sc));
    g.applyMatrix4(m); g.computeBoundingBox(); const bb = g.boundingBox, P = g.attributes.position;
    const flip = m.determinant() < 0, col = C(o.col), col2 = o.col2 != null ? C(o.col2) : col;
    const bone = o.bone == null ? this.bone : o.bone;
    for (let i = 0; i < P.count; i += 3) {
      const v = [0, 1, 2].map(k => new T.Vector3().fromBufferAttribute(P, i + (flip ? [0, 2, 1][k] : k)));
      const cols = v.map(q => col.clone().lerp(col2, Math.max(0, Math.min(1, (q.y - bb.min.y) / Math.max(1e-5, bb.max.y - bb.min.y)))));
      this.tri(v, cols, [0, 0, 0].map(() => o.a == null ? 1 : o.a), [0, 0, 0].map(() => o.glow || 0), [0, 0, 0].map(() => o.sway || 0), [bone, bone, bone]);
    }
    return this;
  }
  // a skin over a path of elliptical rings. ring: {c:[x,y,z], rx, rz, col, a, glow, sway, bone, jag}
  // o: {n: sides, arc: [from, to] in radians (0 = +z front), cap0, cap1, col}
  loft(rings, o) {
    o = o || {}; const n = o.n || 8, a0 = o.arc ? o.arc[0] : 0, a1 = o.arc ? o.arc[1] : Math.PI * 2, closed = !o.arc;
    const r = o.r || rng(rings.length * 97 + n);
    const up = new T.Vector3(), side = new T.Vector3(), fwd = new T.Vector3(), tan = new T.Vector3();
    const R = rings.map((g, i) => {
      const prev = rings[Math.max(0, i - 1)].c, next = rings[Math.min(rings.length - 1, i + 1)].c;
      tan.set(next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]).normalize();
      const flat = Math.abs(tan.y) > 0.6;   // upright paths ring in the ground plane, level paths stand on end
      if (flat) { up.set(0, 0, 1); if (tan.y < 0) up.set(0, 0, 1); side.crossVectors(tan, up).normalize(); if (tan.y > 0) side.negate(); fwd.crossVectors(side, tan).normalize(); if (fwd.z < 0) fwd.negate(); }
      else { up.set(0, 1, 0); side.crossVectors(up, tan).normalize(); if (side.x < 0) side.negate(); fwd.crossVectors(tan, side).normalize(); if (fwd.y < 0) fwd.negate(); }
      const pts = [];
      for (let k = 0; k <= n; k++) {
        const a = a0 + (a1 - a0) * k / n, q = new T.Vector3(...g.c);
        q.addScaledVector(side, Math.sin(a) * g.rx).addScaledVector(fwd, Math.cos(a) * (g.rz == null ? g.rx : g.rz));
        if (g.jag && (!closed || k < n)) q.y += (k % 2 ? 1 : -0.35) * g.jag * (0.4 + r() * 0.9);
        pts.push(q);
      }
      if (closed) pts[n] = pts[0];
      return pts;
    });
    // wind the faces so they look outward whichever way the path runs
    let out = 0;
    for (let i = 0; i + 1 < R.length; i++) for (let k = 0; k < n; k++) {
      const a = R[i][k], b = R[i + 1][k], c = R[i][k + 1];
      const nr = b.clone().sub(a).cross(c.clone().sub(a)), mid = a.clone().add(c).multiplyScalar(0.5).sub(V(rings[i].c));
      out += Math.sign(nr.dot(mid));
    }
    const fl = out < 0;
    const col = (i, k) => { const g = rings[i], base = C(g.col != null ? g.col : o.col); return k != null && o.stripe ? shade(base, k % 2 ? 1 : o.stripe) : base; };
    const at = (i, k) => [R[i][k], col(i, k), rings[i].a == null ? 1 : rings[i].a, rings[i].glow || 0, rings[i].sway || 0, rings[i].bone == null ? this.bone : rings[i].bone];
    const T3 = (x, y, z) => { const q = fl ? [x, z, y] : [x, y, z]; this.tri(q.map(v => v[0]), q.map(v => v[1]), q.map(v => v[2]), q.map(v => v[3]), q.map(v => v[4]), q.map(v => v[5])); };
    for (let i = 0; i + 1 < R.length; i++) for (let k = 0; k < n; k++) { T3(at(i, k), at(i + 1, k), at(i, k + 1)); T3(at(i, k + 1), at(i + 1, k), at(i + 1, k + 1)); }
    const cap = (i, rev) => {
      const c = [V(rings[i].c), col(i), rings[i].a == null ? 1 : rings[i].a, rings[i].glow || 0, rings[i].sway || 0, rings[i].bone == null ? this.bone : rings[i].bone];
      for (let k = 0; k < n; k++) { if (rev) T3(c, at(i, k), at(i, k + 1)); else T3(c, at(i, k + 1), at(i, k)); }
    };
    if (o.cap0) cap(0, true); if (o.cap1) cap(R.length - 1, false);
    return this;
  }
  // a tapered limb or strand through points; radii per point
  tube(pts, radii, o) {
    return this.loft(pts.map((c, i) => ({ c, rx: radii[i], rz: radii[i] * (o.flat || 1), col: o.col2 != null && i >= pts.length - 1 ? o.col2 : o.col,
      a: o.a == null ? 1 : Array.isArray(o.a) ? o.a[i] : o.a, glow: o.glow || 0, sway: Array.isArray(o.sway) ? o.sway[i] : o.sway || 0, bone: o.bone })), { n: o.n || 5, cap0: o.cap !== false, cap1: o.cap !== false });
  }
  geometry() {
    const g = new T.BufferGeometry(), nv = this.p.length / 3, sk = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4);
    for (let i = 0; i < nv; i++) { sk[i * 4] = this.b[i]; sw[i * 4] = 1; }
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 4));
    g.setAttribute('aglow', new T.Float32BufferAttribute(this.g, 1));
    g.setAttribute('asway', new T.Float32BufferAttribute(this.s, 1));
    g.setAttribute('skinIndex', new T.BufferAttribute(sk, 4));
    g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
    g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }
}
const uTime = { value: 0 };
const matCache = new Map();
// o: {ghost (see-through, depth written), add (light only), rim: colour, rimK}
function material(o) {
  const key = (o.ghost ? 'g' : '') + (o.add ? 'a' : '') + ':' + (o.rim != null ? C(o.rim).getHexString() : '') + ':' + (o.rimK || 0);
  let m = matCache.get(key); if (m) return m;
  m = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide });
  if (o.ghost) { m.transparent = true; m.depthWrite = true; }
  if (o.add) { m.transparent = true; m.depthWrite = false; m.blending = T.AdditiveBlending; }
  const rim = { value: C(o.rim != null ? o.rim : 0x000000).clone().multiplyScalar(o.rimK == null ? 0.6 : o.rimK) };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime; sh.uniforms.uRim = rim;
    sh.vertexShader = 'uniform float uTime;\nattribute float aglow;\nattribute float asway;\nvarying float vGlow;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
vGlow = aglow;
{
  float ph = modelMatrix[3].x * 1.7 + modelMatrix[3].z * 1.3;
  float t = uTime + ph;
  transformed.x += asway * (sin(t * 2.3 + position.y * 3.1 + position.z * 2.0) * 0.11 + sin(t * 5.1 + position.z * 7.0) * 0.03);
  transformed.z += asway * (cos(t * 1.9 + position.y * 2.6 + position.x * 3.0) * 0.12 - 0.06);
  transformed.y += asway * sin(t * 3.1 + position.x * 5.0 + position.z * 4.0) * 0.05;
}`);
    sh.fragmentShader = 'uniform vec3 uRim;\nvarying float vGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
  float rim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0);
  totalEmissiveRadiance += diffuseColor.rgb * vGlow * 1.7 + uRim * rim;
  diffuseColor.rgb *= 1.0 - clamp(vGlow, 0.0, 1.0) * 0.7;
}`);
  };
  m.customProgramCacheKey = () => 'spirit073';
  matCache.set(key, m); return m;
}
const geoCache = new Map();
// a creature: recipe() returns {k: Sculpt, bones: [[name, parent index, [x,y,z] in model space, rest rotation]]}
function assemble(key, recipe, mo) {
  let e = geoCache.get(key);
  if (!e) { const r = recipe(); e = { g: r.k.geometry(), bones: r.bones, info: r.info || {} }; geoCache.set(key, e); }
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const bones = e.bones.map(b => { const o = new T.Bone(); o.name = b[0]; return o; });
  const inv = e.bones.map(b => new T.Matrix4().makeTranslation(-b[2][0], -b[2][1], -b[2][2]));
  e.bones.forEach((b, i) => { const p = b[1] >= 0 ? e.bones[b[1]][2] : [0, 0, 0]; bones[i].position.set(b[2][0] - p[0], b[2][1] - p[1], b[2][2] - p[2]); if (b[1] >= 0) bones[b[1]].add(bones[i]); });
  const mesh = new T.SkinnedMesh(e.g, material(mo));
  e.bones.forEach((b, i) => { if (b[1] < 0) mesh.add(bones[i]); });
  mesh.bind(new T.Skeleton(bones, inv), new T.Matrix4());
  e.bones.forEach((b, i) => { if (b[3]) bones[i].rotation.set(...b[3]); });
  mesh.boundingSphere = e.g.boundingSphere.clone(); mesh.boundingSphere.radius += 1.2;
  mesh.castShadow = !mo.ghost && !mo.add; mesh.receiveShadow = false;
  body.add(mesh); root.userData.body = body;
  const L = {}; e.bones.forEach((b, i) => L[b[0]] = bones[i]);
  body.userData.rig = L;
  return { root, body, mesh, L, info: e.info };
}
G.sculptKit = { Sculpt, assemble, material, uTime, mix, shade, rng, hash, C };

// ================= shared anatomy =================
const sph = new T.IcosahedronGeometry(1, 1), lo = new T.IcosahedronGeometry(1, 0), box = new T.BoxGeometry(1, 1, 1),
  cone = new T.ConeGeometry(1, 1, 5), cyl = new T.CylinderGeometry(1, 1, 1, 8), oct = new T.OctahedronGeometry(1, 0);
const torus = (r, t, arc, n) => new T.TorusGeometry(r, t, 4, n || 10, arc || Math.PI * 2);
const BONE = 0xd8ccae, DARK = 0x0c0a0c, IRON = 0x34343a, BRASS = 0xb08a3a, LEATHER = 0x4a3220;
function skull(k, y, z, s, o) {   // cranium, brow, cheeks, jaw and teeth, with sockets and burning eyes
  const bone = o.bone_ || BONE, dk = shade(bone, 0.62), eye = o.eye;
  k.add(sph, { at: [0, y + 0.05 * s, z - 0.04 * s], scl: [0.25 * s, 0.25 * s, 0.27 * s], col: dk, col2: bone });
  for (const q of [-1, 1]) k.add(box, { at: [q * 0.095 * s, y + 0.068 * s, z + 0.19 * s], rot: [-0.18, q * 0.25, q * 0.28], scl: [0.2 * s, 0.05 * s, 0.08 * s], col: shade(bone, 0.82) });
  for (const q of [-1, 1]) {
    k.add(sph, { at: [q * 0.098 * s, y - 0.005 * s, z + 0.19 * s], scl: [0.075 * s, 0.062 * s, 0.05 * s], col: DARK });
    k.add(oct, { at: [q * 0.092 * s, y - 0.012 * s, z + 0.238 * s], rot: [0, 0, q * 0.5], scl: [0.052 * s, 0.028 * s, 0.02 * s], col: eye, glow: 1 });
    k.add(lo, { at: [q * 0.155 * s, y - 0.085 * s, z + 0.14 * s], scl: [0.07 * s, 0.05 * s, 0.075 * s], col: bone });
  }
  k.add(cone, { at: [0, y - 0.085 * s, z + 0.21 * s], rot: [Math.PI, 0, 0], scl: [0.033 * s, 0.07 * s, 0.022 * s], col: DARK });
  k.add(box, { at: [0, y - 0.135 * s, z + 0.135 * s], scl: [0.22 * s, 0.07 * s, 0.13 * s], col: dk });
  const drop = o.wail ? 0.11 : 0;
  k.add(box, { at: [0, y - (0.195 + drop / 2) * s, z + 0.14 * s], scl: [0.15 * s, (0.02 + drop) * s, 0.06 * s], col: DARK });
  for (let i = -3; i <= 3; i++) {
    k.add(box, { at: [i * 0.029 * s, y - 0.18 * s, z + 0.2 * s], scl: [0.021 * s, 0.038 * s, 0.015 * s], col: bone });
    k.add(box, { at: [i * 0.026 * s, y - (0.215 + drop) * s, z + 0.19 * s], scl: [0.019 * s, 0.03 * s, 0.015 * s], col: bone });
  }
  k.add(box, { at: [0, y - (0.245 + drop) * s, z + 0.12 * s], scl: [0.17 * s, 0.045 * s, 0.15 * s], col: dk });
}
function ribs(k, y, col, w) {
  w = w || 1;
  for (let i = 0; i < 7; i++) k.add(lo, { at: [0, y - 0.35 + i * 0.12, -0.08], scl: [0.055, 0.045, 0.055], col: shade(col, 0.7) });
  for (let i = 0; i < 4; i++) for (const q of [-1, 1]) {
    const r = (0.25 - i * 0.022) * w;
    k.add(torus(r, 0.024, Math.PI * 0.86, 8), { at: [q * 0.012, y + 0.2 - i * 0.12, -0.06], rot: [Math.PI / 2 + 0.22, 0, q > 0 ? -Math.PI * 0.46 + Math.PI * 0.07 : Math.PI * 0.6], scl: [1, 0.85, 1], col, col2: col });
  }
  k.add(box, { at: [0, y + 0.02, 0.14 * w], rot: [0.12, 0, 0], scl: [0.055, 0.34, 0.04], col });
}
// a bony arm with a ragged sleeve and a claw; bone index b is the shoulder bone
function arm(k, q, b, o) {
  const sh = [q * 0.36, 2.08, 0], el = [q * 0.55, 1.72, 0.12], wr = [q * 0.56, 1.55, 0.55];
  const bone = o.bone_ || BONE;
  if (o.sleeve != null) k.loft([{ c: [q * 0.3, 2.14, -0.02], rx: 0.14, col: o.sleeve, bone: b }, { c: el, rx: 0.13, col: o.sleeve, bone: b },
    { c: [q * 0.56, 1.63, 0.34], rx: 0.17, col: o.sleeve2, a: 0.8, jag: 0.16, sway: 0.6, bone: b }], { n: 9 });
  k.tube([sh, el], [0.05, 0.04], { col: bone, bone: b }); k.add(lo, { at: el, scl: 0.06, col: bone, bone: b });
  k.tube([el, wr], [0.042, 0.03], { col: bone, bone: b });
  k.add(box, { at: [wr[0], wr[1] - 0.02, wr[2] + 0.06], rot: [0.3, 0, 0], scl: [0.11, 0.045, 0.13], col: shade(bone, 0.85), bone: b });
  for (let i = -1; i <= 2; i++) {
    const x = wr[0] + i * 0.038 - 0.019 + (i === 2 ? q * -0.04 : 0);
    k.tube([[x, wr[1] - 0.03, wr[2] + 0.11], [x + i * 0.012, wr[1] - 0.07, wr[2] + 0.22], [x + i * 0.016, wr[1] - 0.18, wr[2] + 0.25]], [0.017, 0.014, 0.004], { col: bone, bone: b, n: 4 });
  }
}
function chain(k, from, to, col, bone, sag) {
  const n = 9, a = V(from), b = V(to);
  for (let i = 0; i < n; i++) { const t = i / (n - 1), p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * (sag || 0.2);
    k.add(torus(0.05, 0.014, 0, 6), { at: [p.x, p.y, p.z], rot: [i % 2 ? Math.PI / 2 : 0, 0.4 * i, 0.9], col, bone }); }
}
// the long coat of nothing: a shroud from the shoulders down to streaming tatters
function shroud(k, o) {
  const c = o.robe, hi = o.robe2, r = o.r;
  const body = [
    { c: [0, 2.3, -0.03], rx: 0.16, rz: 0.14, col: shade(c, 0.8) },
    { c: [0, 2.16, -0.02], rx: 0.46 * o.w, rz: 0.25, col: hi },
    { c: [0, 1.75, -0.03], rx: 0.34 * o.w, rz: 0.24, col: c },
    { c: [0, 1.3, -0.02], rx: 0.29 * o.w, rz: 0.22, col: shade(c, 0.75), sway: 0.1 },
    { c: [0, 0.9, -0.1], rx: 0.4 * o.w, rz: 0.3, col: c, a: 0.92, sway: 0.45 },
    { c: [0, 0.5, -0.24], rx: 0.48 * o.w, rz: 0.34, col: mix(c, hi, 0.5), a: 0.6, sway: 0.9, jag: 0.2 },
  ];
  // open down the front over the ribs
  if (o.open) { k.loft(body.slice(1, 4), { n: 12, arc: [0.55, Math.PI * 2 - 0.55], r }); k.loft(body.slice(3), { n: 14, r }); k.loft(body.slice(0, 2), { n: 12, r }); }
  else k.loft(body, { n: 14, r, stripe: 0.82 });
  const tails = o.tails == null ? 9 : o.tails;
  for (let i = 0; i < tails; i++) {
    const a = i / tails * Math.PI * 2 + 0.2, sx = Math.sin(a) * 0.38 * o.w, sz = Math.cos(a) * 0.26 - 0.16, len = 0.35 + r() * 0.55;
    const tip = [sx * 1.25, 0.6 - len, sz - 0.2 - r() * 0.35];
    k.tube([[sx, 0.72, sz], [sx * 1.15, 0.62 - len * 0.5, sz - 0.14], tip], [0.11 + r() * 0.05, 0.07, 0.008], { col: i % 2 ? c : hi, col2: hi, a: [0.85, 0.55, 0.05], sway: [0.5, 1.3, 2.2], n: 3, flat: 0.35, cap: false });
  }
}
function hood(k, c, inside, s) {
  s = s || 1;
  const Y = 2.55;
  k.loft([
    { c: [0, Y - 0.34, -0.02], rx: 0.33 * s, rz: 0.27 * s, col: c, jag: 0.07 },
    { c: [0, Y - 0.04, -0.04], rx: 0.34 * s, rz: 0.34 * s, col: c },
    { c: [0, Y + 0.24, -0.06], rx: 0.29 * s, rz: 0.31 * s, col: c },
    { c: [0, Y + 0.38, -0.13], rx: 0.14 * s, rz: 0.19 * s, col: shade(c, 0.85) },
    { c: [0, Y + 0.34, -0.42], rx: 0.02, col: shade(c, 0.7), sway: 0.6 },
  ], { n: 11, arc: [0.8, Math.PI * 2 - 0.8], cap1: false });
  k.add(sph, { at: [0, Y + 0.04, -0.14], scl: [0.27 * s, 0.3 * s, 0.17 * s], col: inside });
}
function hat(k, kind, col, y, o) {
  const bone = k.bone, band = o && o.band || 0x6a2a1a;
  const brim = (r, ry, t) => k.loft([{ c: [0, y - (t || 0), 0], rx: 0.14, rz: 0.15, col: shade(col, 0.8) }, { c: [0, y + (ry || 0), 0], rx: r, rz: r * 1.1, col }], { n: 14 });
  const crown = (r0, r1, h) => { k.loft([{ c: [0, y - 0.01, 0], rx: r0, col }, { c: [0, y + h * 0.75, 0], rx: r1, col }, { c: [0, y + h, 0], rx: r1 * 0.75, col: shade(col, 1.15) }], { n: 10, cap1: true }); k.add(torus(r0 * 1.01, 0.022, 0, 10), { at: [0, y + 0.05, 0], rot: [Math.PI / 2, 0, 0], col: band }); };
  if (kind === 'stetson') { brim(0.5, 0.07); crown(0.22, 0.19, 0.27); }
  else if (kind === 'slouch') { brim(0.46, -0.05); crown(0.22, 0.2, 0.22); }
  else if (kind === 'top') { brim(0.36, 0.03); crown(0.2, 0.21, 0.42); }
  else if (kind === 'kepi') { crown(0.22, 0.19, 0.18); k.add(box, { at: [0, y + 0.01, 0.24], rot: [0.25, 0, 0], scl: [0.28, 0.025, 0.14], col: DARK, bone }); }
  else if (kind === 'sailor') { crown(0.22, 0.29, 0.14); k.add(torus(0.215, 0.03, 0, 12), { at: [0, y + 0.03, 0], rot: [Math.PI / 2, 0, 0], col: 0x1a2a4a }); }
  else if (kind === 'fireman') { crown(0.23, 0.17, 0.26); brim(0.33, -0.03); k.add(box, { at: [0, y + 0.02, -0.34], rot: [-0.35, 0, 0], scl: [0.38, 0.025, 0.24], col, bone }); k.add(box, { at: [0, y + 0.19, 0.2], rot: [-0.2, 0, 0], scl: [0.16, 0.16, 0.03], col: BRASS, glow: 0.25 }); }
  else if (kind === 'miner') { crown(0.23, 0.18, 0.2); brim(0.31, -0.02); k.add(cyl, { at: [0, y + 0.1, 0.23], rot: [Math.PI / 2, 0, 0], scl: [0.06, 0.07, 0.06], col: BRASS }); k.add(oct, { at: [0, y + 0.1, 0.29], scl: 0.04, col: 0xffd080, glow: 1 }); }
  else if (kind === 'crown') { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; k.add(cone, { at: [Math.sin(a) * 0.21, y + 0.1 + (i % 2) * 0.03, Math.cos(a) * 0.21], scl: [0.05, 0.2 + (i % 2) * 0.1, 0.05], col, glow: 0.15 }); } k.add(torus(0.21, 0.035, 0, 12), { at: [0, y, 0], rot: [Math.PI / 2, 0, 0], col }); }
}
function flame(k, at, h, r, col, hot, rnd) {
  const x = at[0], y = at[1], z = at[2], lean = (rnd() - 0.5) * 0.18;
  k.loft([{ c: [x, y, z], rx: r * 0.55, col: hot, glow: 1.1, sway: 0 }, { c: [x + lean * 0.4, y + h * 0.28, z - 0.03], rx: r, col: mix(hot, col, 0.5), glow: 1, sway: 0.35, a: 0.95 },
    { c: [x + lean, y + h * 0.66, z - 0.08], rx: r * 0.55, col, glow: 0.9, sway: 0.9, a: 0.75 }, { c: [x + lean * 1.7, y + h, z - 0.14], rx: 0.004, col: shade(col, 0.6), glow: 0.7, sway: 1.5, a: 0.3 }], { n: 5 });
}
function strands(k, rnd, n, y, rad, len, col, o) {   // hair, moss, weed, drips: hanging strips round a ring
  o = o || {};
  for (let i = 0; i < n; i++) {
    const a = (o.from || 0) + (i + rnd() * 0.5) / n * ((o.to || Math.PI * 2) - (o.from || 0)), x = Math.sin(a) * rad, z = Math.cos(a) * rad * 0.85 + (o.z || 0), l = len * (0.55 + rnd() * 0.7);
    k.tube([[x * 0.8, y, z * 0.8], [x * 1.08, y - l * 0.45, z * 1.1 - (o.back || 0) * 0.5], [x * 1.15, y - l, z * 1.1 - (o.back || 0)]], [o.r || 0.05, (o.r || 0.05) * 0.7, 0.005],
      { col: i % 3 ? col : shade(col, 1.25), sway: [0, 0.4, 1], n: 3, flat: 0.4, cap: false, glow: o.glow, a: o.a, bone: o.bone });
  }
}
// the figure's bones
const FIG = () => [['root', -1, [0, 0, 0]], ['head', 0, [0, 2.36, 0]], ['armL', 0, [-0.36, 2.08, 0]], ['armR', 0, [0.36, 2.08, 0]]];
const HEAD = 1, ARM_L = 2, ARM_R = 3;

// ================= the figure =================
function figure(o) {
  const k = new Sculpt(), r = rng(o.seed), th = o.theme;
  const col = C(o.col), lum = col.r * 0.3 + col.g * 0.59 + col.b * 0.11;
  const robe = o.robe != null ? C(o.robe) : mix(col, 0x0a0a14, lum > 0.3 ? 0.55 : 0.3);
  const robe2 = o.robe2 != null ? C(o.robe2) : mix(col, 0xffffff, lum > 0.25 ? 0.12 : 0.06);
  const eye = C(o.eye), boneCol = C(o.boneCol != null ? o.boneCol : mix(BONE, col, 0.16));
  const sk = { eye, bone_: boneCol, wail: o.wail };
  const w = o.w || 1;

  if (th === 'storm') {   // a twisting funnel of dust, smoke or weather with a face in it
    for (let j = 0; j < 3; j++) {
      const rings = [];
      for (let i = 0; i <= 9; i++) { const t = i / 9, a = t * 7 + j * 2.1, rr = 0.07 + t * t * 0.34;
        rings.push({ c: [Math.sin(a) * rr * 0.75, 0.02 + t * 2.05, Math.cos(a) * rr * 0.6 - 0.05], rx: 0.04 + t * 0.2, col: mix(robe, robe2, (i + j) % 3 / 2), a: 0.25 + t * 0.6, sway: 1.1 - t * 0.8 }); }
      k.loft(rings, { n: 7 });
    }
    for (let i = 0; i < 6; i++) { const y = 0.35 + i * 0.33, rr = 0.2 + i * 0.09;
      k.add(torus(rr, 0.018, Math.PI * (1.1 + r() * 0.5), 14), { at: [0, y, 0], rot: [Math.PI / 2 + (r() - 0.5) * 0.3, (r() - 0.5) * 0.3, r() * 6.28], col: robe2, a: 0.7, sway: 0.5 }); }
    for (let i = 0; i < 22; i++) { const a = r() * 6.28, rr = 0.25 + r() * 0.55, y = 0.2 + r() * 2.3;
      k.add(oct, { at: [Math.sin(a) * rr, y, Math.cos(a) * rr * 0.8], rot: [r() * 3, r() * 3, 0], scl: 0.018 + r() * 0.04, col: o.mote != null ? o.mote : robe2, glow: o.moteGlow || 0, sway: 1.6 }); }
    k.loft([{ c: [0, 1.85, 0], rx: 0.25, rz: 0.2, col: robe, a: 0.85 }, { c: [0, 2.15, -0.02], rx: 0.45 * w, rz: 0.24, col: robe2 }, { c: [0, 2.3, -0.02], rx: 0.14, col: robe }], { n: 12, cap1: true });
  } else if (th === 'stone') {   // a man of hoodoo stone, cracked and burning inside
    const st = C(o.col), st2 = shade(st, 0.62);
    const rock = (at, s, b, rot) => k.add(lo, { at, scl: s, rot: rot || [r() * 3, r() * 3, r() * 3], col: shade(st2, 0.85 + r() * 0.3), col2: shade(st, 0.9 + r() * 0.35), bone: b });
    rock([0, 1.95, -0.02], [0.56 * w, 0.38, 0.34], 0, [0.2, 0.3, 0]); rock([0, 1.45, 0], [0.3, 0.26, 0.24], 0); rock([0, 1.02, -0.04], [0.34, 0.24, 0.26], 0);
    k.add(oct, { at: [0, 1.82, 0.22], scl: [0.13, 0.24, 0.14], col: eye, glow: 1 });
    for (let i = 0; i < 12; i++) { const a = r() * 6.28; rock([Math.sin(a) * (0.1 + r() * 0.35), 0.15 + r() * 0.8, Math.cos(a) * 0.3 - 0.1], 0.05 + r() * 0.09, 0); }
    for (let i = 0; i < 7; i++) k.add(oct, { at: [(r() - 0.5) * 0.7, 1.1 + r() * 1.0, 0.27], rot: [0, 0, r() * 3], scl: [0.02, 0.12 + r() * 0.08, 0.03], col: eye, glow: 0.9 });
    for (const q of [-1, 1]) {
      const b = q < 0 ? ARM_L : ARM_R;
      rock([q * 0.6, 2.13, -0.02], [0.24, 0.22, 0.23], b); rock([q * 0.68, 1.72, 0.1], [0.15, 0.24, 0.15], b); rock([q * 0.72, 1.3, 0.3], [0.21, 0.26, 0.21], b);
      for (let i = -1; i <= 1; i++) k.add(cone, { at: [q * 0.72 + i * 0.09, 1.05, 0.38], rot: [Math.PI + 0.25, 0, 0], scl: [0.05, 0.18, 0.05], col: st2, bone: b });
      k.add(oct, { at: [q * 0.66, 1.93, 0.06], scl: 0.08, col: eye, glow: 1, bone: b });
    }
    k.bone = HEAD; rock([0, 2.48, 0], [0.24, 0.28, 0.23], HEAD, [0, 0.4, 0]);
    k.add(box, { at: [0, 2.55, 0.2], rot: [-0.2, 0, 0], scl: [0.34, 0.08, 0.1], col: st2 });
    for (const q of [-1, 1]) k.add(oct, { at: [q * 0.09, 2.47, 0.23], scl: [0.055, 0.035, 0.03], col: eye, glow: 1 });
    k.add(box, { at: [0, 2.33, 0.2], scl: [0.16, 0.035, 0.05], col: eye, glow: 0.7 });
    for (let i = 0; i < 4; i++) rock([(i - 1.5) * 0.14, 2.74 + r() * 0.06, -0.05], [0.08, 0.1 + r() * 0.1, 0.08], HEAD);
    k.bone = 0;
  } else {
    const open = !!o.open;
    shroud(k, { robe, robe2, r, w, open, tails: o.tails });
    if (open) ribs(k, 1.78, boneCol, w);
    if (open) k.add(oct, { at: [0.05, 1.82, 0.0], scl: [0.07, 0.1, 0.06], col: eye, glow: 1 });
    for (const q of [-1, 1]) arm(k, q, q < 0 ? ARM_L : ARM_R, { bone_: o.armCol != null ? o.armCol : boneCol, sleeve: o.bare ? null : robe, sleeve2: robe2 });
    // ragged shoulder mantle
    k.loft([{ c: [0, 2.3, -0.03], rx: 0.18, rz: 0.17, col: robe2 }, { c: [0, 2.12, -0.03], rx: 0.52 * w, rz: 0.31, col: robe }, { c: [0, 1.93, -0.06], rx: 0.55 * w, rz: 0.36, col: robe2, a: 0.85, sway: 0.5, jag: 0.14 }], { n: 16, arc: open ? [0.45, Math.PI * 2 - 0.45] : null, r });
    k.bone = HEAD;
    skull(k, 2.53, 0.02, o.headS || 1.08, sk);
    if (o.hood) hood(k, robe, shade(robe, 0.25), 1.05);
    k.bone = 0;
  }
  k.bone = HEAD;
  if (th === 'storm') { skull(k, 2.53, 0.02, 1.15, sk); if (o.hood) hood(k, robe, shade(robe, 0.25), 1.05); }
  if (o.hat) hat(k, o.hat, o.hatCol != null ? o.hatCol : mix(robe, 0x1a1008, 0.5), 2.74, o);
  if (o.hair != null) {   // long locks blown out to the sides and back
    strands(k, r, 24, 2.78, 0.29, o.hairLen || 0.95, o.hair, { from: 0.85, to: Math.PI * 2 - 0.85, back: 0.3, r: 0.095, z: -0.02 });
    for (const q of [-1, 1]) for (let i = 0; i < 4; i++) k.tube([[q * 0.2, 2.74 - i * 0.03, 0.08 - i * 0.07], [q * (0.42 + i * 0.05), 2.45 - i * 0.08, 0.02 - i * 0.12], [q * (0.5 + i * 0.07), 2.45 - (o.hairLen || 0.95) * (0.6 + i * 0.12), -0.15 - i * 0.14]], [0.075, 0.07, 0.005], { col: i % 2 ? o.hair : shade(o.hair, 1.4), sway: [0, 0.5, 1.3], n: 3, flat: 0.45, cap: false });
    k.add(sph, { at: [0, 2.7, -0.06], scl: [0.31, 0.21, 0.31], col: o.hair });
  }
  if (o.veil != null) k.loft([{ c: [0, 2.83, -0.05], rx: 0.1, col: o.veil, a: 0.6 }, { c: [0, 2.66, -0.06], rx: 0.33, rz: 0.34, col: o.veil, a: 0.45 }, { c: [0, 2.0, -0.28], rx: 0.5, rz: 0.36, col: o.veil, a: 0.3, sway: 0.6 }, { c: [0, 1.2, -0.55], rx: 0.45, rz: 0.2, col: o.veil, a: 0.05, sway: 1.4, jag: 0.2 }], { n: 14, arc: [0.9, Math.PI * 2 - 0.9] });
  if (o.beard != null) strands(k, r, 11, 2.34, 0.15, 0.5, o.beard, { from: -1.2, to: 1.2, z: 0.07, r: 0.045 });
  if (o.horns != null) for (const q of [-1, 1]) {
    k.tube([[q * 0.14, 2.72, 0.02], [q * 0.4, 2.95, -0.02], [q * 0.46, 3.25, 0.06]], [0.065, 0.045, 0.006], { col: o.horns });
    k.tube([[q * 0.36, 2.91, -0.01], [q * 0.62, 3.02, 0.02], [q * 0.7, 3.2, -0.02]], [0.035, 0.024, 0.004], { col: o.horns });
  }
  if (o.blacksun) {   // the Black Noon behind his head: a dead sun and its corona
    k.add(cyl, { at: [0, 2.62, -0.45], rot: [Math.PI / 2, 0, 0], scl: [0.5, 0.04, 0.5], col: 0x030102 });
    k.add(torus(0.52, 0.035, 0, 24), { at: [0, 2.62, -0.45], col: eye, glow: 1 });
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, l = i % 2 ? 0.22 : 0.42; k.add(cone, { at: [Math.sin(a) * (0.57 + l / 2), 2.62 + Math.cos(a) * (0.57 + l / 2), -0.46], rot: [0, 0, -a], scl: [0.05, l, 0.02], col: eye, glow: 0.8, sway: 0.25 }); }
  }
  k.bone = 0;

  if (th === 'fire') {
    const c = C(o.flame || 0xff6a14), hot = C(o.hot || 0xffd860);
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; flame(k, [Math.sin(a) * 0.15, 0.05 + r() * 0.3, Math.cos(a) * 0.15 - 0.15], 0.5 + r() * 0.35, 0.12, c, hot, r); }
    for (const q of [-1, 1]) { flame(k, [q * 0.42, 2.14, -0.1], 0.55, 0.13, c, hot, r); flame(k, [q * 0.24, 2.2, -0.2], 0.75, 0.14, c, hot, r); }
    flame(k, [0, 2.2, -0.26], 0.95, 0.19, c, hot, r);
    if (!o.hat) { k.bone = HEAD; for (let i = 0; i < 6; i++) flame(k, [(i - 2.5) * 0.085, 2.73 - Math.abs(i - 2.5) * 0.03, -0.06], 0.34 + r() * 0.34, 0.085, c, hot, r); k.bone = 0; }
    k.add(oct, { at: [0, 1.8, 0.06], scl: [0.16, 0.22, 0.12], col: hot, glow: 1.2 });
    for (let i = 0; i < 16; i++) k.add(oct, { at: [(r() - 0.5) * 1.4, 0.4 + r() * 2.7, (r() - 0.5) * 0.8 - 0.2], scl: 0.02 + r() * 0.025, col: i % 2 ? c : hot, glow: 1, sway: 1.8 });
    for (const q of [-1, 1]) flame(k, [q * 0.56, 1.52, 0.6], 0.34, 0.09, c, hot, r);
    if (k.p.length) { /* hands burn */ }
  }
  if (th === 'water') {
    const weed = C(o.weed != null ? o.weed : 0x2a5a48), drop = C(eye);
    strands(k, r, 9, 2.13, 0.44 * w, 0.6, weed, { r: 0.04 });
    strands(k, r, 6, 1.3, 0.3, 0.7, shade(weed, 0.7), { r: 0.035 });
    k.bone = HEAD; strands(k, r, 9, 2.72, 0.24, 0.55, weed, { from: 1.0, to: Math.PI * 2 - 1.0, back: 0.08, r: 0.032 }); k.bone = 0;
    for (let i = 0; i < 16; i++) k.add(oct, { at: [(r() - 0.5) * 1.1, 0.1 + r() * 2.0, (r() - 0.5) * 0.6 + 0.1], scl: [0.016, 0.045, 0.016], col: drop, glow: 0.55, sway: 0.7 });
    for (let i = 0; i < 8; i++) k.add(cone, { at: [(r() - 0.5) * 0.7, 1.5 + r() * 0.7, 0.24], rot: [Math.PI / 2, 0, 0], scl: [0.04, 0.035, 0.04], col: 0x9a9a84 });
  }
  if (th === 'moss') {
    const moss = C(o.weed != null ? o.weed : 0x6a7a48);
    strands(k, r, 18, 2.17, 0.5 * w, 0.85, moss, { r: 0.075 });
    strands(k, r, 12, 1.5, 0.33, 0.75, shade(moss, 0.7), { r: 0.065 });
    for (const q of [-1, 1]) for (let i = 0; i < 4; i++) k.tube([[q * (0.45 + i * 0.03), 1.95 - i * 0.12, 0.04 + i * 0.13], [q * (0.47 + i * 0.03), 1.55 - i * 0.1 - r() * 0.25, 0.04 + i * 0.13]], [0.045, 0.006], { col: moss, sway: [0, 0.8], n: 3, bone: q < 0 ? ARM_L : ARM_R, cap: false });
    k.bone = HEAD; strands(k, r, 14, 2.75, 0.26, 0.7, moss, { from: 0.7, to: Math.PI * 2 - 0.7, r: 0.06 }); k.add(sph, { at: [0, 2.74, -0.05], scl: [0.27, 0.13, 0.27], col: shade(moss, 0.8) }); k.bone = 0;
    for (let i = 0; i < 7; i++) { const x = (r() - 0.5) * 0.8, y = 1.9 + r() * 0.35; k.add(sph, { at: [x, y, 0.24], scl: [0.055, 0.03, 0.055], col: 0xc8a060 }); }
  }
  // what each one carries and wears
  const ex = o.extra || [];
  const has = (n) => ex.includes(n);
  if (has('chain')) { chain(k, [-0.34, 2.1, 0.24], [0.3, 1.35, 0.26], IRON, 0, 0.05); chain(k, [-0.56, 1.55, 0.55], [-0.5, 0.75, 0.3], IRON, ARM_L, 0.1); chain(k, [0.56, 1.55, 0.55], [0.62, 0.9, 0.2], IRON, ARM_R, 0.1); }
  if (has('keys')) for (let i = 0; i < 4; i++) { k.add(torus(0.045, 0.012, 0, 8), { at: [0.2 + i * 0.03, 1.28 - i * 0.015, 0.28], col: BRASS, glow: 0.2 }); k.add(box, { at: [0.2 + i * 0.03, 1.18 - i * 0.015, 0.29], scl: [0.018, 0.12, 0.012], col: BRASS, glow: 0.2 }); }
  if (has('lantern')) {
    const at = [-0.58, 1.18, 0.66], lc = C(o.lampCol != null ? o.lampCol : 0xffd060);
    chain(k, [-0.57, 1.5, 0.66], [at[0], at[1] + 0.2, at[2]], IRON, ARM_L, 0);
    k.add(oct, { at, scl: [0.1, 0.15, 0.1], col: lc, glow: 1.3, bone: ARM_L });
    k.add(cone, { at: [at[0], at[1] + 0.18, at[2]], scl: [0.16, 0.1, 0.16], col: IRON, bone: ARM_L }); k.add(cyl, { at: [at[0], at[1] - 0.15, at[2]], scl: [0.11, 0.035, 0.11], col: IRON, bone: ARM_L });
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.add(box, { at: [at[0] + x * 0.08, at[1], at[2] + z * 0.08], scl: [0.014, 0.3, 0.014], col: IRON, bone: ARM_L });
  }
  if (has('pole')) { k.tube([[0.57, 0.25, 0.5], [0.57, 3.0, 0.62]], [0.032, 0.028], { col: 0x4a3420, bone: ARM_R }); k.tube([[0.57, 3.0, 0.62], [0.66, 3.15, 0.66], [0.76, 3.05, 0.66]], [0.028, 0.022, 0.008], { col: IRON, bone: ARM_R }); }
  if (has('pick')) { k.tube([[0.57, 1.0, 0.5], [0.57, 2.25, 0.68]], [0.035, 0.035], { col: 0x5a3a22, bone: ARM_R }); k.tube([[0.57, 2.1, 0.3], [0.57, 2.28, 0.68], [0.57, 2.12, 1.05]], [0.008, 0.055, 0.008], { col: 0x8a8a92, bone: ARM_R }); }
  if (has('axe')) { k.tube([[0.57, 1.0, 0.5], [0.57, 2.2, 0.68]], [0.035, 0.035], { col: 0x7a2a18, bone: ARM_R }); k.add(box, { at: [0.57, 2.1, 0.84], scl: [0.045, 0.24, 0.24], col: 0x9a9aa2, bone: ARM_R }); }
  if (has('mirror')) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; k.add(oct, { at: [Math.sin(a) * (0.72 + r() * 0.2), 1.75 + Math.cos(a) * (0.9 + r() * 0.2), -0.3], rot: [r(), r() * 3, a], scl: [0.07, 0.19 + r() * 0.1, 0.012], col: i % 2 ? 0xe8f4ff : 0x8aa0c0, glow: 0.45, sway: 0.4 }); }
  if (has('buttons')) { for (let i = 0; i < 5; i++) for (const q of [-1, 1]) k.add(oct, { at: [q * 0.09, 2.0 - i * 0.14, 0.235], scl: 0.027, col: BRASS, glow: 0.2 }); k.add(box, { at: [0, 1.33, 0.02], scl: [0.62 * w, 0.085, 0.47], col: LEATHER }); k.add(box, { at: [0, 1.33, 0.26], scl: [0.14, 0.1, 0.02], col: BRASS, glow: 0.2 }); }
  if (has('cravat')) { k.add(cone, { at: [0, 2.02, 0.23], rot: [Math.PI, 0, 0], scl: [0.11, 0.3, 0.05], col: 0xe8e0d0 }); for (const q of [-1, 1]) k.tube([[q * 0.13, 2.2, 0.18], [q * 0.17, 1.8, 0.26], [q * 0.05, 1.35, 0.23]], [0.05, 0.045, 0.02], { col: shade(robe, 0.5), n: 3, flat: 0.4 }); }
  if (has('bow')) for (const q of [-1, 1]) k.add(cone, { at: [q * 0.08, 1.3, 0.24], rot: [0, 0, q * Math.PI / 2], scl: [0.08, 0.15, 0.04], col: o.accent || 0x7a1a2a });
  if (has('roses')) for (let i = 0; i < 7; i++) { const a = -1.3 + i * 0.43; k.add(lo, { at: [Math.sin(a) * 0.28, 2.77 + Math.cos(a) * 0.02, Math.cos(a) * 0.23 - 0.03], scl: 0.06, col: i % 2 ? (o.accent || 0xc02040) : 0x4a6a3a }); }
  if (has('silk')) for (let i = 0; i < 13; i++) { const y = 0.6 + i * 0.15, rr = i < 4 ? 0.46 - i * 0.04 : 0.34 + Math.max(0, i - 8) * 0.04; k.add(torus(rr * w, 0.035 + r() * 0.02, 0, 14), { at: [0, y, -0.03], rot: [Math.PI / 2 + (r() - 0.5) * 0.5, (r() - 0.5) * 0.5, 0], scl: [1, 0.72, 1], col: i % 3 ? 0xe8e2d8 : 0xb8b0a8 }); }
  if (has('vials')) for (let i = 0; i < 7; i++) { const x = (i - 3) * 0.13, y = 2.18 - Math.abs(i - 3) * 0.04; k.add(cyl, { at: [x, y + 0.14, -0.2], rot: [-0.4, 0, x * -0.6], scl: [0.055, 0.3, 0.055], col: o.accent, glow: 0.8 }); k.add(cyl, { at: [x * 1.12, y + 0.3, -0.27], rot: [-0.4, 0, x * -0.6], scl: [0.065, 0.06, 0.065], col: BRASS }); }
  if (has('coins')) for (let i = 0; i < 26; i++) { const a = r() * 6.28, y = 0.7 + r() * 1.3; k.add(cyl, { at: [Math.sin(a) * 0.4 * w, y, Math.cos(a) * 0.3], rot: [Math.PI / 2, 0, a], scl: [0.055, 0.015, 0.055], col: 0xd8b040, glow: 0.3, sway: 0.3 }); }
  if (has('orbs')) for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + 0.4; k.add(sph, { at: [Math.sin(a) * 0.82, 1.6 + Math.sin(a * 2) * 0.4, Math.cos(a) * 0.6], scl: 0.06, col: eye, glow: 1.2, sway: 1.2 }); }
  if (has('bolts')) for (let j = 0; j < 5; j++) { let p = [(r() - 0.5) * 1.3, 1.6 + r() * 1.0, -0.1 + r() * 0.4]; for (let i = 0; i < 4; i++) { const q = [p[0] + (r() - 0.5) * 0.28, p[1] - 0.2, p[2] + (r() - 0.5) * 0.15]; k.tube([p, q], [0.018, 0.008], { col: o.boltCol || 0xd8f0ff, glow: 1.4, n: 3, sway: 0.5 }); p = q; } }
  return { k, bones: FIG() };
}

// what each spirit is: a theme and its trappings
const THEMES = {
  fire: 'cinderling firebrand furnwraith prairiefire wd_ember cs_firebell cs_burner le_bakeoven am_spark ghostfireman',
  water: 'agassiz drownedsailor ferryman riverwraith ar_raftsman tn_drowned fatherofwaters mistwraith llorona_x',
  moss: 'mossman ar_moss boghaint belairhaunt plateye mudling mudlumpking thecollect',
  storm: 'swraith dustwraith singingsands greatstorm am_dust am_dustshade dv_smoke wd_smoke dc_miasma kg_fever bd_spark kg_ecto',
  stone: 'le_hoodoo le_shakeling le_shaker dv_stone ub_stone',
};
const themeOf = {}; for (const t in THEMES) for (const id of THEMES[t].split(' ')) themeOf[id] = t;
const woman = (hair, extra) => ({ hair, extra: extra || [], w: 0.84, wail: true, hood: false, open: false });
const PART = {
  wailer: { hood: true, wail: true, open: true, extra: ['chain'] },
  keeper: { hat: 'slouch', open: false, extra: ['keys', 'chain', 'lantern'], w: 1.15 },
  lanternman: { hat: 'stetson', hood: false, extra: ['lantern', 'buttons'], lampCol: 0xffe070, open: true },
  cauchemar: Object.assign(woman(0x0a0810, ['orbs']), { horns: 0x181018, eye: 0xc040ff, w: 1.1 }),
  boohag: Object.assign(woman(0x1a0a0a), { boneCol: 0xa04038, eye: 0xffe040, hairLen: 1.2 }),
  llorona: Object.assign(woman(0x101018, ['bow']), { veil: 0xf4f6ff, robe: 0xc0c8da, robe2: 0xf0f4ff, accent: 0x202028, eye: 0x70c0ff }),
  banshee: Object.assign(woman(0xf0f4ff), { hairLen: 1.45, eye: 0x80ffe8 }),
  tb_birdcage: Object.assign(woman(0x4a1a22, ['roses', 'bow']), { accent: 0xc02050 }),
  pp_chorus: Object.assign(woman(0x8a4a20, ['roses', 'bow']), { accent: 0xd04070 }),
  oct_matron: Object.assign(woman(0x8a8a84, ['keys']), { veil: 0xd8d4c0, w: 1.0 }),
  ghostfireman: { hat: 'fireman', hatCol: 0x8a1a10, extra: ['buttons', 'axe'] },
  cs_firebell: { hood: false, hat: 'fireman', hatCol: 0x3a1a10, extra: ['chain', 'axe'] },
  cs_burner: { hat: 'slouch', hatCol: 0x6a5010, extra: ['lantern'], lampCol: 0xff8020 },
  furnwraith: { horns: 0x2a1a14, extra: ['chain'] },
  le_bakeoven: { horns: 0x3a2018, w: 1.2, extra: ['chain'] },
  am_spark: { flame: 0xffc040, hot: 0xfff8d0, w: 0.85 },
  drownedsailor: { hat: 'sailor', hatCol: 0xd8d8c8, extra: ['buttons'], beard: 0x3a6a58, open: true },
  ferryman: { hat: 'slouch', hood: true, extra: ['pole', 'coins'], open: true },
  ar_raftsman: { hat: 'stetson', extra: ['pole'], beard: 0x5a7a70, open: true },
  tn_drowned: { hat: 'miner', extra: ['pick', 'buttons'], open: true },
  fatherofwaters: { hat: 'crown', hatCol: 0xb89a40, beard: 0xc8d8c8, extra: ['pole', 'orbs'], w: 1.35, open: true },
  agassiz: { open: true, beard: 0x6a8a90, extra: ['chain'] },
  mistwraith: { hood: true, veil: 0xe8f0f8 },
  riverwraith: { hood: true, open: true },
  mossman: { horns: 0x6a5434, w: 1.2 },
  ar_moss: { w: 1.25, horns: 0x5a4a2a },
  thecollect: { w: 1.45, open: true, hat: 'top', extra: ['coins', 'chain'], horns: 0x2a2a1a },
  mudling: { w: 1.1 },
  mudlumpking: { hat: 'crown', hatCol: 0x8a7a48, w: 1.35, open: true },
  belairhaunt: { hat: 'top', extra: ['cravat'] },
  plateye: { eye: 0xff4030, headS: 1.35 },
  swraith: { hood: true }, greatstorm: { w: 1.35, extra: ['bolts', 'orbs'] }, bd_spark: { extra: ['bolts'], mote: 0xa0e0ff, moteGlow: 1 },
  am_dust: { w: 1.3, extra: ['orbs'] }, kg_fever: { hat: 'crown', hatCol: 0xd8c040, extra: ['orbs'], w: 1.2 }, dv_smoke: { hat: 'slouch' },
  kg_ecto: { mote: 0x90ffc0, moteGlow: 1, w: 1.15 }, dc_miasma: { hat: 'top' }, wd_smoke: { hat: 'kepi', hatCol: 0x3a4250 },
  le_shaker: { w: 1.4 }, ub_stone: { w: 1.25 },
  pinehaint: { horns: 0x5a4a34, open: true }, icehaint: { hat: 'crown', hatCol: 0xd8f4ff, open: true, extra: ['orbs'] },
  hillhaint: { hat: 'slouch', open: true }, dg_consumptive: { hair: 0x8a8a7a, hairLen: 0.6, open: true, wail: true },
  dg_patient: { open: true, hood: false }, tb_millhaint: { hat: 'miner', open: true, extra: ['chain', 'pick'] },
  tb_noonshade: { hood: true, eye: 0xff3820, blacksun: true },
  tb_eclipse: { hood: true, eye: 0xff5010, blacksun: true, w: 1.3, extra: ['orbs', 'chain'], open: true },
  tn_vial: { extra: ['vials', 'chain'], accent: 0x80ff40, w: 1.45, horns: 0x4a1010 },
  pp_golem: { extra: ['vials', 'roses'], accent: 0xff4070, w: 1.45 },
  dw_colossus: { extra: ['silk'], w: 1.4, hood: true, eye: 0xff2020, robe: 0xc0b8b0, robe2: 0xf4f0e8 },
  bd_shade: { hat: 'miner', open: true }, bd_lostprospector: { hat: 'stetson', hatCol: 0x6a5228, beard: 0xd8d0b8, extra: ['pick', 'lantern', 'coins'], open: true },
  bn_shade: { hat: 'top', extra: ['cravat', 'buttons'] }, bn_mirror: { extra: ['mirror'], hood: true },
  crossroadshaint: { hat: 'top', extra: ['cravat', 'lantern'], lampCol: 0x80a0ff, open: true },
  gb_shade: { hat: 'kepi', hatCol: 0x6a7488, extra: ['buttons'], open: true },
  ric_haunt: { hat: 'slouch', hatCol: 0x5a6070, extra: ['buttons', 'chain'] },
  oct_pox: { hood: true, open: true }, am_dustshade: {},
};
// pale eyes burn in a colour of their own, so they read against a pale face
const EYE = { fire: 0xffe040, water: 0x40ffd0, moss: 0xc8ff40, storm: 0xffc030, stone: 0x60ffe0 };
function specFor(ty, d) {
  const theme = themeOf[ty] || 'shroud', h = hash(ty), col = new T.Color(d.col != null ? d.col : 0x8fb5c2);
  let glow = new T.Color(d.glow != null ? d.glow : (EYE[theme] || 0x70ffe0));
  const hsl = {}; glow.getHSL(hsl); if (hsl.s < 0.35 || hsl.l > 0.8 || hsl.l < 0.3) glow = new T.Color(EYE[theme] || 0x50ffd8);
  const base = { theme, seed: h, col: d.col != null ? d.col : 0x8fb5c2, eye: glow };
  if (theme === 'shroud') Object.assign(base, { hood: h % 4 !== 0, open: h % 3 !== 0 });
  if (theme === 'fire') Object.assign(base, { robe: mix(col, 0x0c0604, 0.82), robe2: mix(col, 0x200a04, 0.6), boneCol: 0x4a3428, open: true, tails: 6, flame: mix(col, 0xff5a08, 0.45) });
  if (theme === 'water') Object.assign(base, { boneCol: mix(BONE, 0x50a090, 0.35) });
  return Object.assign(base, PART[ty] || {});
}
function buildSpirit(ty, d) {
  const o = specFor(ty, d), solid = o.theme === 'stone';
  const e = assemble('spirit:' + ty, () => figure(o), solid ? { rim: o.eye, rimK: 0.18 } : { ghost: true, rim: mix(o.col, o.eye, 0.4), rimK: o.theme === 'fire' ? 0.55 : 0.42 });
  // holiday costumes look here for the head (js/holidays-ui.js measures the highest mesh)
  e.mesh.geometry.boundingBox = new T.Box3(new T.Vector3(-0.27, 2.32, -0.27), new T.Vector3(0.27, 2.86, 0.29));
  e.root.userData.float = true; e.root.userData.h = 3; e.root.userData.spirit = o.theme;
  return e.root;
}

// ================= wisps and the small haunts: one glowing sprite or one mesh each =================
const spriteCache = new Map();
function wispMat(col, kind) {
  const key = col + ':' + kind; let m = spriteCache.get(key); if (m) return m;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext && c.getContext('2d');
  const k = new T.Color(col), css = (a, w) => { const q = k.clone().convertLinearToSRGB().lerp(new T.Color(1, 1, 1), w || 0); return `rgba(${q.r * 255 | 0},${q.g * 255 | 0},${q.b * 255 | 0},${a})`; };
  if (x && x.createRadialGradient) {
    const glow = (cx, cy, r, stops) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); for (const s of stops) g.addColorStop(s[0], s[1]); x.fillStyle = g; x.fillRect(0, 0, 128, 128); };
    glow(64, 70, 60, [[0, css(0.6)], [0.4, css(0.28)], [1, css(0)]]);
    // licks of cold fire
    const lick = (dx, top, w, a) => { x.fillStyle = css(a); x.beginPath(); x.moveTo(64 - w, 76); x.bezierCurveTo(64 - w * 1.2, 52, 64 + dx - w * 0.2, 46, 64 + dx * 1.7, top); x.bezierCurveTo(64 + dx + w * 0.6, 44, 64 + w * 1.2, 54, 64 + w, 76); x.arc(64, 76, w, 0, Math.PI); x.fill(); };
    x.shadowColor = css(1); x.shadowBlur = 12;
    lick(-9, 12, 22, 0.8); lick(12, 28, 19, 0.75); lick(2, 34, 17, 0.95);
    glow(64, 78, 24, [[0, css(1, 0.8)], [0.6, css(0.9, 0.3)], [1, css(0)]]);
    x.shadowBlur = 0;
    if (kind === 'jack') {   // a jack-muh-lantern grins
      x.fillStyle = 'rgba(30,8,0,0.9)';
      for (const s of [-1, 1]) { x.beginPath(); x.moveTo(64 + s * 16, 72); x.lineTo(64 + s * 4, 76); x.lineTo(64 + s * 11, 63); x.fill(); }
      x.beginPath(); x.moveTo(46, 82); for (let i = 0; i <= 8; i++) x.lineTo(46 + i * 4.5, 86 + (i % 2) * 6); x.lineTo(82, 82); x.quadraticCurveTo(64, 104, 46, 82); x.fill();
    } else {   // a face in the flame
      x.fillStyle = 'rgba(0,10,14,0.72)';
      for (const s of [-1, 1]) { x.save(); x.translate(64 + s * 9, 74); x.rotate(s * -0.35); x.beginPath(); x.ellipse(0, 0, 5.5, 7, 0, 0, 7); x.fill(); x.restore(); }
      x.beginPath(); x.ellipse(64, 90, 4.5, 7, 0, 0, 7); x.fill();
    }
  }
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
  m = new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: true, toneMapped: false });
  spriteCache.set(key, m); return m;
}
function wisp(ty, d) {
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const kind = /jack|lantern/i.test(ty + d.n) ? 'jack' : 'face';
  const s = new T.Sprite(wispMat(d.col != null ? d.col : 0x60ffd0, kind)); s.scale.setScalar(2.2); body.add(s);
  body.position.y = 1.6; root.userData.body = body; body.userData.rig = {};
  root.userData.wisp = { one: s, t: Math.random() * 10, fade: 1 };
  root.userData.h = 2.4;
  return root;
}
// dust devils, rolling stones, swarms, threads, cysts, imps and knockers
const SMALL = { cs_devil: 'devil', cs_zephyr: 'devil', ub_pebble: 'pebble', ub_cyst: 'cyst', dw_thread: 'thread', c_sn_lightningbug: 'swarm', ub_cinder: 'imp', tommyknocker: 'knocker', cs_knocker: 'knocker' };
function small(kind, d, seed) {
  const k = new Sculpt(), r = rng(seed), col = C(d.col != null ? d.col : 0x808080);
  if (kind === 'devil') {
    for (let j = 0; j < 4; j++) { const rings = []; for (let i = 0; i <= 10; i++) { const t = i / 10, a = t * 9 + j * 1.6, rr = 0.05 + t * 0.28; rings.push({ c: [Math.sin(a) * rr, t * 2.4, Math.cos(a) * rr], rx: 0.05 + t * t * 0.3, col: mix(shade(col, 0.55), col, (i + j) % 3 / 2), a: 0.3 + 0.45 * (1 - Math.abs(t - 0.5)), sway: 1.3 - t }); } k.loft(rings, { n: 7 }); }
    for (let i = 0; i < 40; i++) { const t = r(), a = r() * 6.28, rr = 0.2 + t * 0.7; k.add(oct, { at: [Math.sin(a) * rr, t * 2.6, Math.cos(a) * rr], rot: [r() * 3, r() * 3, 0], scl: 0.02 + r() * 0.06, col: i % 3 ? shade(col, 0.5) : 0x8a7040, sway: 1.5 }); }
    for (const s of [-1, 1]) k.add(oct, { at: [s * 0.14, 1.75, 0.5], rot: [0, 0, s * 0.45], scl: [0.11, 0.05, 0.04], col: 0xffc040, glow: 1.2 });
    k.add(box, { at: [0, 1.5, 0.45], scl: [0.22, 0.05, 0.03], col: 0x2a1808 });
  } else if (kind === 'pebble') {
    k.add(sph, { at: [0, 0.55, 0], scl: [0.55, 0.5, 0.52], col: shade(col, 0.55), col2: shade(col, 1.1) });
    for (let i = 0; i < 16; i++) { const a = r() * 6.28, b = r() * 3.14; k.add(lo, { at: [Math.sin(b) * Math.sin(a) * 0.5, 0.55 + Math.cos(b) * 0.45, Math.sin(b) * Math.cos(a) * 0.48], scl: 0.08 + r() * 0.13, rot: [r() * 3, r() * 3, 0], col: shade(col, 0.6 + r() * 0.6) }); }
    for (const s of [-1, 1]) k.add(oct, { at: [s * 0.17, 0.68, 0.55], rot: [0, 0, s * 0.4], scl: [0.11, 0.05, 0.05], col: 0x60ffe0, glow: 1.3 });
  } else if (kind === 'cyst') {
    k.add(sph, { at: [0, 0.8, 0], scl: [0.48, 0.56, 0.48], col: shade(col, 0.4), col2: col, a: 0.95 });
    for (let i = 0; i < 12; i++) { const a = r() * 6.28, b = r() * 3.14; k.add(sph, { at: [Math.sin(b) * Math.sin(a) * 0.44, 0.8 + Math.cos(b) * 0.52, Math.sin(b) * Math.cos(a) * 0.44], scl: 0.07 + r() * 0.1, col: i % 3 ? mix(col, 0x40ff20, 0.5) : 0xc0ff40, glow: i % 3 ? 0.25 : 0.9, sway: 0.25 }); }
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; k.tube([[Math.sin(a) * 0.3, 0.5, Math.cos(a) * 0.3], [Math.sin(a) * 0.55, 0.22, Math.cos(a) * 0.55], [Math.sin(a) * 0.62, 0, Math.cos(a) * 0.68]], [0.07, 0.045, 0.012], { col: shade(col, 0.6), sway: [0, 0.4, 0.9] }); }
    k.add(sph, { at: [0, 0.86, 0.44], scl: [0.17, 0.12, 0.08], col: 0xf0e8a0, glow: 0.7 }); k.add(box, { at: [0, 0.86, 0.53], scl: [0.04, 0.17, 0.02], col: DARK });
  } else if (kind === 'thread') {
    for (let j = 0; j < 5; j++) { const pts = [], rad = []; for (let i = 0; i <= 16; i++) { const t = i / 16, a = t * 11 + j * 1.26; pts.push([Math.sin(a) * (0.12 + 0.3 * Math.sin(t * 3.14)), 0.1 + t * 1.5 + Math.sin(a * 2 + j) * 0.08, Math.cos(a) * (0.1 + 0.26 * Math.sin(t * 3.14))]); rad.push(0.028 * (1 - t * 0.5)); } k.tube(pts, rad, { col: j % 2 ? col : mix(col, 0xffffff, 0.3), glow: j % 2 ? 0.35 : 0.15, n: 4, sway: 0.5 }); }
    k.add(oct, { at: [0, 0.95, 0], scl: [0.11, 0.15, 0.11], col: 0xff5030, glow: 1.3 });
  } else if (kind === 'swarm') {
    for (let i = 0; i < 46; i++) { const a = r() * 6.28, b = Math.acos(2 * r() - 1), rr = 0.25 + Math.sqrt(r()) * 0.85, at = [Math.sin(b) * Math.sin(a) * rr, 1.3 + Math.cos(b) * rr * 0.7, Math.sin(b) * Math.cos(a) * rr];
      k.add(oct, { at: [at[0], at[1], at[2] + 0.05], scl: [0.03, 0.025, 0.05], col: 0x1a1408, sway: 1.7 }); k.add(oct, { at: [at[0], at[1], at[2] - 0.02], scl: 0.034, col, glow: 1.5, sway: 1.7 });
      for (const s of [-1, 1]) k.add(oct, { at: [at[0] + s * 0.045, at[1] + 0.02, at[2] + 0.04], rot: [0, 0, s * 0.5], scl: [0.04, 0.004, 0.02], col: 0xc8d8e0, a: 0.55, sway: 1.7 }); }
  } else {   // imps and tommyknockers: little goblin shapes with big ears
    const knock = kind === 'knocker', skin = knock ? mix(col, 0x6a8a70, 0.6) : col, cloth = knock ? 0x5a3a22 : shade(col, 0.6), eye = knock ? 0xffe070 : 0xffa020;
    k.loft([{ c: [0, 0.42, 0], rx: 0.2, rz: 0.15, col: cloth }, { c: [0, 0.75, 0], rx: 0.28, rz: 0.2, col: cloth }, { c: [0, 0.9, 0], rx: 0.1, col: skin }], { n: 8, cap0: true });
    for (const s of [-1, 1]) {
      k.tube([[s * 0.13, 0.45, 0], [s * 0.2, 0.24, 0.1], [s * 0.19, 0.05, 0]], [0.08, 0.06, 0.05], { col: skin }); k.add(box, { at: [s * 0.2, 0.03, 0.06], scl: [0.12, 0.06, 0.22], col: knock ? 0x2a1a10 : skin });
      k.tube([[s * 0.24, 0.8, 0], [s * 0.42, 0.58, 0.06], [s * 0.44, 0.45, 0.26]], [0.075, 0.055, 0.06], { col: skin, bone: s < 0 ? ARM_L : ARM_R });
    }
    k.bone = HEAD;
    k.add(sph, { at: [0, 1.12, 0.02], scl: [0.27, 0.25, 0.25], col: skin });
    for (const s of [-1, 1]) { k.add(cone, { at: [s * 0.37, 1.18, -0.02], rot: [0, 0, -s * 1.25], scl: [0.09, 0.34, 0.04], col: skin }); k.add(oct, { at: [s * 0.1, 1.15, 0.24], rot: [0, 0, s * 0.35], scl: [0.075, 0.045, 0.03], col: eye, glow: 1.2 }); }
    k.add(cone, { at: [0, 1.07, 0.29], rot: [1.5, 0, 0], scl: [0.055, 0.16, 0.055], col: skin }); k.add(box, { at: [0, 0.99, 0.22], scl: [0.22, 0.035, 0.04], col: DARK });
    if (knock) { hat(k, 'miner', 0x8a6a30, 1.33); strands(k, r, 9, 1.0, 0.16, 0.36, 0xc8c0a8, { from: -1.3, to: 1.3, z: 0.08, r: 0.04 }); k.bone = 0; k.tube([[0.44, 0.3, 0.3], [0.44, 0.9, 0.42]], [0.025, 0.025], { col: 0x4a3018, bone: ARM_R }); k.tube([[0.44, 0.82, 0.22], [0.44, 0.92, 0.42], [0.44, 0.82, 0.62]], [0.006, 0.04, 0.006], { col: 0x9a9aa2, bone: ARM_R }); }
    else { const h = rng(5); for (let i = 0; i < 4; i++) flame(k, [(i - 1.5) * 0.09, 1.32, -0.04], 0.3, 0.075, 0xff5a10, 0xffd860, h); k.bone = 0; flame(k, [0, 0.55, -0.22], 0.5, 0.12, 0xff5a10, 0xffd860, h); }
    k.bone = 0;
  }
  return { k, bones: [['root', -1, [0, 0, 0]], ['head', 0, [0, 0.95, 0]], ['armL', 0, [-0.24, 0.8, 0]], ['armR', 0, [0.24, 0.8, 0]]] };
}
const SMALL_H = { devil: 2.7, pebble: 1.3, cyst: 1.6, thread: 1.9, swarm: 2.2, imp: 1.8, knocker: 1.7 };
function buildSmall(ty, d, kind) {
  const e = assemble('small:' + ty, () => small(kind, d, hash(ty)), kind === 'devil' ? { ghost: true, rim: d.col, rimK: 0.25 } : { ghost: kind === 'swarm', rim: d.col, rimK: 0.15 });
  e.root.userData.h = SMALL_H[kind]; e.root.userData.small = { kind, t: Math.random() * 10 };
  return e.root;
}

// ================= spectral mules =================
function ghostMule(ty, d) {   // the horse of js/horse-gfx.js with long ears, seen through; the Twenty-Mule Team runs as a span
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const team = ty === 'dv_mules', mules = [];
  for (const [x, z] of team ? [[-0.65, 0.2], [0.65, -0.35]] : [[0, 0]]) { const h = G.makeHorse('mule', { ghost: d.col, glow: d.glow || 0xffd890 }); h.position.set(x, 0, z); body.add(h); mules.push(h); }
  root.userData.body = body; body.userData.rig = {}; root.userData.mules = mules; root.userData.h = 2.7;
  return root;
}

// ================= the locusts =================
function locust(d, queen) {
  const k = new Sculpt(), col = C(d.col), dk = shade(col, 0.45), belly = mix(col, 0xd8c060, 0.55), leg = mix(col, 0x8a5a10, 0.4);
  // thorax and saddle plate
  k.loft([{ c: [0, 0.72, -0.15], rx: 0.3, rz: 0.3, col }, { c: [0, 0.82, 0.18], rx: 0.36, rz: 0.34, col: shade(col, 1.2) }, { c: [0, 0.82, 0.52], rx: 0.24, rz: 0.26, col: dk }], { n: 9, cap0: true, cap1: true });
  // the long banded abdomen
  const ab = [];
  for (let i = 0; i <= 8; i++) { const t = i / 8; ab.push({ c: [0, 0.72 - t * 0.2, -0.15 - t * (queen ? 1.75 : 1.3)], rx: (0.29 + Math.sin(t * 2.6) * (queen ? 0.17 : 0.06)) * (1 - t * t * 0.85) * (i % 2 ? 1 : 0.88), col: i % 2 ? belly : dk }); }
  k.loft(ab, { n: 9, cap1: true });
  // head: a long face, great eyes, jaws
  k.bone = 1;
  k.loft([{ c: [0, 0.9, 0.55], rx: 0.2, col }, { c: [0, 0.92, 0.76], rx: 0.23, rz: 0.26, col: shade(col, 1.15) }, { c: [0, 0.66, 0.92], rx: 0.13, rz: 0.12, col: dk }], { n: 8, cap0: true, cap1: true });
  for (const s of [-1, 1]) {
    k.add(sph, { at: [s * 0.2, 1.02, 0.78], scl: [0.1, 0.14, 0.12], col: queen ? 0xff3018 : 0x8a2008, glow: queen ? 0.9 : 0.4 });
    k.tube([[s * 0.07, 0.66, 0.94], [s * 0.1, 0.5, 1.02], [s * 0.01, 0.46, 1.06]], [0.05, 0.035, 0.005], { col: 0x2a1808 });
  }
  if (queen) for (let i = 0; i < 5; i++) { const a = -0.9 + i * 0.45; k.add(cone, { at: [Math.sin(a) * 0.22, 1.2 + Math.cos(a) * 0.05, 0.68], rot: [-0.25, 0, -a * 0.7], scl: [0.045, 0.3 - Math.abs(a) * 0.1, 0.045], col: 0xd8a830, glow: 0.3 }); }
  k.bone = 0;
  // folded wings
  for (const s of [-1, 1]) k.loft([{ c: [s * 0.08, 1.13, 0.2], rx: 0.08, rz: 0.02, col: shade(col, 1.3), a: 0.95 }, { c: [s * 0.2, 1.1, -0.45], rx: 0.2, rz: 0.035, col: mix(col, 0xd8d0a0, 0.6), a: 0.75 }, { c: [s * 0.14, 0.92, -1.55], rx: 0.11, rz: 0.015, col: dk, a: 0.6, sway: 0.2 }], { n: 6, cap1: true });
  const bones = [['root', -1, [0, 0, 0]], ['head', 0, [0, 0.9, 0.55]]];
  const legs = [];
  const addBone = (at) => { bones.push(['leg' + legs.length, 0, at]); legs.push(bones.length - 1); return bones.length - 1; };
  // front and middle legs, then the great hind legs, then the two feelers: eight parts G.animate twitches
  for (const [z, reach] of [[0.38, 0.45], [0.05, 0.05]]) for (const s of [-1, 1]) { const b = addBone([s * 0.25, 0.66, z]); k.tube([[s * 0.25, 0.66, z], [s * 0.62, 0.55, z + reach * 0.5], [s * 0.74, 0.02, z + reach]], [0.075, 0.05, 0.025], { col: leg, bone: b }); k.add(lo, { at: [s * 0.62, 0.55, z + reach * 0.5], scl: 0.065, col: dk, bone: b }); }
  for (const s of [-1, 1]) {
    const b = addBone([s * 0.28, 0.7, -0.2]);
    k.tube([[s * 0.28, 0.7, -0.2], [s * 0.52, 1.0, -0.55], [s * 0.66, 1.32, -0.9]], [0.11, 0.15, 0.05], { col: shade(col, 1.15), bone: b, n: 6 });
    k.tube([[s * 0.66, 1.32, -0.9], [s * 0.74, 0.62, -1.05], [s * 0.8, 0.03, -1.12]], [0.05, 0.038, 0.026], { col: leg, bone: b });
    for (let i = 0; i < 5; i++) k.add(cone, { at: [s * (0.7 + i * 0.02), 1.06 - i * 0.2, -1.04 - i * 0.012], rot: [-Math.PI / 2, 0, 0], scl: [0.022, 0.11, 0.022], col: 0x1a1008, bone: b });
    k.add(box, { at: [s * 0.8, 0.03, -1.02], scl: [0.07, 0.04, 0.22], col: dk, bone: b });
  }
  for (const s of [-1, 1]) { const b = addBone([s * 0.1, 1.12, 0.82]); k.tube([[s * 0.09, 1.08, 0.82], [s * 0.25, 1.55, 1.05], [s * 0.48, 1.68, 0.75], [s * 0.62, 1.52, 0.35]], [0.028, 0.02, 0.014, 0.005], { col: dk, bone: b, sway: [0, 0.1, 0.3, 0.7], n: 4 }); }
  return { k, bones };
}
function buildLocust(ty, d) {
  const e = assemble('locust:' + ty, () => locust(d, /queen/.test(ty)), { rim: 0x806820, rimK: 0.2 });
  const legs = []; for (let i = 0; i < 8; i++) legs.push(e.L['leg' + i]);
  e.body.userData.rig = { legs, head: e.L.head };
  e.root.userData.h = 1.6;
  return e.root;
}

// ================= Thunderbone =================
function mastodonBones(o) {
  const k = new Sculpt(), bone = C(o.col || 0xd8ccb0), mid = shade(bone, 0.82), dk = shade(bone, 0.5), eye = 0x60fff0, r = rng(11);
  const bones = [['root', -1, [0, 0, 0]], ['head', 0, [0, 3.7, 2.4]], ['tail', 0, [0, 3.45, -2.35]], ['leg0', 0, [-0.9, 3.0, 1.4]], ['leg1', 0, [0.9, 3.0, 1.4]], ['leg2', 0, [-0.85, 2.9, -1.7]], ['leg3', 0, [0.85, 2.9, -1.7]]];
  const knob = (at, s, b, c) => k.add(lo, { at, scl: s, col: c || mid, col2: bone, rot: [r() * 3, r() * 3, 0], bone: b });
  // the backbone and its tall spines, humped over the shoulders
  const spine = (t) => [0, 3.45 + Math.sin(t * 2.6) * 0.45 + Math.max(0, t - 0.55) * 0.9, -2.3 + t * 4.5];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16, p = spine(t); knob(p, [0.24, 0.21, 0.17]);
    const h = 0.25 + Math.max(0, Math.sin((t - 0.35) * 3.4)) * 0.75;
    k.tube([[0, p[1] + 0.1, p[2]], [0, p[1] + h, p[2] - h * 0.45]], [0.1, 0.035], { col: bone, flat: 0.7 });
  }
  k.tube(Array.from({ length: 9 }, (_, i) => spine(i / 8)), Array(9).fill(0.12), { col: dk, n: 6 });
  // curved ribs down to the breastbone
  for (let i = 0; i < 9; i++) {
    const t = 0.22 + i * 0.077, p = spine(t), w = 1.0 + Math.sin(i / 8 * 2.6) * 0.45, low = 1.65 + Math.abs(i - 5) * 0.09;
    for (const s of [-1, 1]) k.tube([[s * 0.14, p[1], p[2]], [s * w * 0.95, p[1] - 0.3, p[2] - 0.04], [s * w * 1.13, p[1] - 1.05, p[2] + 0.02], [s * w * 0.78, low, p[2] + 0.18], [s * w * 0.3, low - 0.22, p[2] + 0.3]], [0.11, 0.095, 0.08, 0.065, 0.03], { col: bone, n: 5, flat: 0.65 });
  }
  k.tube([[0, 1.55, 1.9], [0, 1.42, 0.7], [0, 1.6, -0.1]], [0.1, 0.11, 0.05], { col: mid });
  // the spirit that wakes him, burning in the cage of his ribs
  for (let i = 0; i < 5; i++) flame(k, [(i - 2) * 0.17, 2.05 + (i % 2) * 0.15, 0.5 + (i - 2) * 0.12], 0.8 + r() * 0.4, 0.2, 0x10b8a8, 0xa0fff0, r);
  k.add(oct, { at: [0, 2.35, 0.55], scl: [0.34, 0.45, 0.34], col: 0x80ffe8, glow: 1.3 });
  // pelvis and shoulder blades
  for (const s of [-1, 1]) {
    k.loft([{ c: [s * 0.2, 3.5, -1.85], rx: 0.24, rz: 0.14, col: mid }, { c: [s * 0.75, 3.55, -2.0], rx: 0.42, rz: 0.1, col: bone }, { c: [s * 1.05, 3.15, -1.85], rx: 0.2, rz: 0.08, col: bone }, { c: [s * 0.85, 2.9, -1.7], rx: 0.22, col: mid }], { n: 7, cap0: true, cap1: true });
    k.loft([{ c: [s * 0.55, 4.25, 0.9], rx: 0.1, rz: 0.06, col: bone }, { c: [s * 0.95, 3.7, 1.2], rx: 0.42, rz: 0.08, col: bone }, { c: [s * 0.9, 3.0, 1.4], rx: 0.18, col: mid }], { n: 7, cap0: true, cap1: true });
  }
  // the skull: a high dome, the great nasal opening, deep sockets, grinding teeth, tusks sweeping out and up
  k.bone = 1;
  k.loft([{ c: [0, 3.9, 2.3], rx: 0.45, col: mid }, { c: [0, 4.35, 2.9], rx: 0.78, rz: 0.68, col: bone }, { c: [0, 4.0, 3.45], rx: 0.66, rz: 0.55, col: bone }, { c: [0, 3.35, 3.75], rx: 0.42, rz: 0.34, col: mid }, { c: [0, 2.7, 3.8], rx: 0.33, rz: 0.24, col: mid }], { n: 10, cap0: true, cap1: true });
  k.add(sph, { at: [0, 3.78, 3.96], scl: [0.22, 0.17, 0.1], col: 0x140c08 });
  for (const s of [-1, 1]) {
    k.add(sph, { at: [s * 0.44, 4.1, 3.84], scl: [0.21, 0.18, 0.14], col: 0x0a0606 });
    k.add(oct, { at: [s * 0.44, 4.08, 3.99], rot: [0, 0, s * 0.3], scl: [0.15, 0.09, 0.05], col: eye, glow: 1.4 });
    k.tube([[s * 0.18, 4.32, 3.92], [s * 0.6, 4.3, 3.78], [s * 0.78, 4.05, 3.45]], [0.09, 0.12, 0.07], { col: bone });
    k.tube([[s * 0.7, 3.95, 3.4], [s * 0.74, 3.45, 3.0], [s * 0.45, 3.0, 2.8]], [0.12, 0.09, 0.08], { col: mid });
    k.tube([[s * 0.36, 2.95, 3.62], [s * 0.72, 2.0, 4.15], [s * 1.2, 1.45, 4.95], [s * 1.42, 1.65, 5.8], [s * 1.18, 2.35, 6.25], [s * 0.75, 2.85, 6.2]], [0.21, 0.19, 0.16, 0.125, 0.08, 0.012], { col: mix(bone, 0xfff2d0, 0.5), n: 7 });
    for (const t of [[0.72, 2.0, 4.15], [1.2, 1.45, 4.95]]) k.add(torus(0.19, 0.045, 0, 10), { at: [s * t[0], t[1], t[2]], rot: [0.9, s * 0.4, 0], col: 0x6a5a38 });
    for (let i = 0; i < 4; i++) k.add(box, { at: [s * 0.2, 2.68, 3.42 + i * 0.13], scl: [0.14, 0.2, 0.1], col: dk });
  }
  k.tube([[-0.45, 2.95, 2.85], [-0.28, 2.2, 3.55], [0, 2.08, 3.78], [0.28, 2.2, 3.55], [0.45, 2.95, 2.85]], [0.1, 0.13, 0.12, 0.13, 0.1], { col: mid });
  k.bone = 0;
  for (let i = 0; i < 6; i++) knob([0, 3.45 - i * 0.26, -2.4 - i * 0.22], 0.14 - i * 0.015, 2);
  [[-0.9, 3.0, 1.4], [0.9, 3.0, 1.4], [-0.85, 2.9, -1.7], [0.85, 2.9, -1.7]].forEach(([x, y, z], i) => {
    const b = 3 + i, fz = i < 2 ? 0.08 : -0.1, knee = [x * 1.04, y * 0.52, z + fz], ank = [x * 1.04, 0.42, z - fz * 0.4];
    knob([x, y, z], 0.26, b);
    k.tube([[x, y, z], [(x + knee[0]) / 2, (y + knee[1]) / 2, (z + knee[2]) / 2], knee], [0.21, 0.14, 0.2], { col: bone, bone: b, n: 7 });
    knob(knee, 0.23, b);
    k.tube([knee, [(knee[0] + ank[0]) / 2, (knee[1] + ank[1]) / 2, (knee[2] + ank[2]) / 2], ank], [0.18, 0.11, 0.17], { col: mid, bone: b, n: 7 });
    for (let j = -2; j <= 2; j++) k.tube([[ank[0] + j * 0.07, ank[1], ank[2]], [ank[0] + j * 0.14, 0.18, ank[2] + 0.22 - Math.abs(j) * 0.04], [ank[0] + j * 0.17, 0.03, ank[2] + 0.4 - Math.abs(j) * 0.07]], [0.085, 0.07, 0.035], { col: bone, bone: b });
    // old flint points and rope still on him
    if (i === 1) k.tube([[x * 1.2, 2.6, z], [x * 2.1, 3.3, z - 0.5]], [0.03, 0.03], { col: 0x5a3a20, bone: b });
  });
  for (const [x, z, s] of [[0.55, -0.6, 1], [-0.7, 0.3, -1]]) { k.tube([[x, 3.7, z], [x + s * 0.55, 4.75, z - 0.35]], [0.04, 0.04], { col: 0x5a3a20 }); k.add(cone, { at: [x + s * 0.57, 4.79, z - 0.36], rot: [-0.3, 0, -s * 0.48], scl: [0.08, 0.22, 0.04], col: 0x4a4a52 }); }
  return { k, bones };
}
function mastodon(o) {
  const e = assemble('mastodon:' + (o && o.col), () => mastodonBones(o || {}), { rim: 0x60c8b8, rimK: 0.16 });
  e.body.userData.rig = { head: e.L.head, tail: e.L.tail, legs: [e.L.leg0, e.L.leg1, e.L.leg2, e.L.leg3] };
  e.root.userData.h = 5.6;
  return e.root;
}
G.mastodon = mastodon;

// ================= the Headless Horseman's gear: his lit jack-o'-lantern and a torn black cape =================
let gear = null;
G.horsemanGear = function (L) {
  if (!gear) {
    const p = new Sculpt(), r = rng(31);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; p.add(sph, { at: [Math.sin(a) * 0.1, 0, Math.cos(a) * 0.1], scl: [0.17, 0.24, 0.17], col: i % 2 ? 0xd85808 : 0xf07810, col2: 0xb84404 }); }
    for (const s of [-1, 1]) p.add(oct, { at: [s * 0.1, 0.055, 0.268], rot: [0, s * 0.3, s * 0.5], scl: [0.075, 0.045, 0.025], col: 0xffd040, glow: 1.3 });
    p.add(cone, { at: [0, -0.01, 0.285], scl: [0.03, 0.06, 0.02], col: 0xffd040, glow: 1.3 });
    for (let i = 0; i < 7; i++) p.add(cone, { at: [(i - 3) * 0.05, -0.09 - (3 - Math.abs(i - 3)) * 0.016, 0.275 - Math.abs(i - 3) * 0.012], rot: [0, 0, i % 2 ? 0 : Math.PI], scl: [0.033, 0.075, 0.016], col: 0xffc030, glow: 1.3 });
    p.tube([[0, 0.2, 0], [0.02, 0.31, -0.01], [0.09, 0.36, 0]], [0.045, 0.03, 0.022], { col: 0x3a5a20 });
    for (let i = 0; i < 5; i++) flame(p, [(i - 2) * 0.06, 0.2, -0.02], 0.22 + r() * 0.2, 0.055, 0xff5a08, 0xffd860, r);
    const c = new Sculpt();
    c.loft([{ c: [0, 0.82, -0.18], rx: 0.34, rz: 0.1, col: 0x16161c }, { c: [0, 0.4, -0.3], rx: 0.46, rz: 0.1, col: 0x101016, sway: 0.15 }, { c: [0, -0.15, -0.42], rx: 0.55, rz: 0.12, col: 0x0c0c12, sway: 0.5 }, { c: [0, -0.7, -0.55], rx: 0.62, rz: 0.13, col: 0x08080c, sway: 0.9, jag: 0.22 }], { n: 16, arc: [1.6, Math.PI * 2 - 1.6], r });
    for (const s of [-1, 1]) c.loft([{ c: [s * 0.2, 0.8, -0.14], rx: 0.14, rz: 0.1, col: 0x1a1a22 }, { c: [s * 0.3, 1.08, -0.2], rx: 0.03, col: 0x5a1010 }], { n: 6 });
    gear = { pumpkin: p.geometry(), cape: c.geometry() };
  }
  const mat = material({ rim: 0x803010, rimK: 0.25 });
  if (L.armR) { const m = new T.Mesh(gear.pumpkin, mat); m.position.set(0, -0.95, 0.12); L.armR.add(m); }
  if (L.torso) { const m = new T.Mesh(gear.cape, mat); m.castShadow = true; L.torso.add(m); }
};

// ================= the hooks =================
const baseModel = G.makeModel;
G.makeModel = function (info) {
  if (info && (info.k === 'm' || info.k === undefined)) {
    const d = D.MOBS[info.ty];
    let m = null;
    if (d && d.model === 'wraith') m = (info.ty === 'dv_mules' || info.ty === 'ub_spectre') && G.makeHorse ? ghostMule(info.ty, d) : buildSpirit(info.ty, d);
    else if (d && d.model === 'wisp') m = SMALL[info.ty] ? buildSmall(info.ty, d, SMALL[info.ty]) : wisp(info.ty, d);
    else if (d && d.model === 'spider' && !(G.beastOf && G.beastOf(info.ty))) m = buildLocust(info.ty, d);
    else if (d && d.model === 'mastodon') m = mastodon({ col: d.col });
    if (m) {
      const s = info.sc || 1, elite = d.elite && !d.boss, k = elite ? (G.ELITE_SCALE || 1.1) : 1;
      m.scale.setScalar(s * k); m.userData.h *= s * k; if (elite) m.userData.elite = true;
      return m;
    }
  }
  return baseModel(info);
};
const baseAnimate = G.animate;
G.animate = function (m, st, dt) {
  uTime.value = performance.now() / 1000;
  const u = m.userData, w = u.wisp;
  if (w && w.one) {
    w.t += dt; const body = u.body;
    w.fade += ((st.dead ? 0 : 1) - w.fade) * Math.min(1, dt * (st.dead ? 1.5 : 4));
    const fl = 0.88 + 0.12 * Math.sin(w.t * 17) * Math.sin(w.t * 5.3), s = 2.2 * w.fade * fl * (st.atk > 0.5 ? 1.35 : 1);
    w.one.scale.set(s * (1 + Math.sin(w.t * 9) * 0.04), s * (1 + Math.sin(w.t * 7) * 0.07), 1);
    body.position.set(Math.sin(w.t * 0.7) * 0.4, 1.6 + Math.sin(w.t * 1.3) * 0.35 - (1 - w.fade) * 1.2, Math.cos(w.t * 0.9) * 0.4);
    st.atk = Math.max(0, (st.atk || 0) - dt * 3.5);
    return;
  }
  if (u.mules) {
    st.ph = (st.ph || 0) + dt * (st.moving ? 9 : 2);
    u.body.rotation.x = 0; u.body.position.y = st.dead ? (st.dz = Math.min(1, (st.dz || 0) + dt)) * -2.2 : (st.dz = 0, 0.12 + Math.sin(st.ph * 0.4) * 0.08);
    st.atk = Math.max(0, (st.atk || 0) - dt * 3.5);
    u.mules.forEach((h, i) => { G.horseGait(h, st.moving ? st.ph * 1.3 + i * 1.7 : 0, st.moving, dt); h.rotation.x = -Math.sin(Math.min(1, st.atk) * Math.PI) * 0.3; });
    return;
  }
  if (u.small) {
    const sm = u.small, body = u.body; sm.t += dt;
    st.atk = Math.max(0, (st.atk || 0) - dt * 3.5);
    if (st.dead) { st.dz = Math.min(1, (st.dz || 0) + dt * 2); body.scale.setScalar(1 - st.dz * 0.85); body.position.y = 0; return; }
    st.dz = 0; const sq = 1 + Math.sin(Math.min(1, st.atk) * Math.PI) * 0.25; body.scale.setScalar(sq); body.position.set(0, 0, 0); body.rotation.set(0, 0, 0);
    if (sm.kind === 'devil') { body.rotation.y = sm.t * (st.moving ? 5 : 3); body.rotation.z = Math.sin(sm.t * 1.7) * 0.07; }
    else if (sm.kind === 'pebble') { if (st.moving) { sm.roll = (sm.roll || 0) + dt * 7; } body.rotation.x = sm.roll || 0; const a = body.rotation.x; body.position.set(0, 0.55 - 0.55 * Math.cos(a), -0.55 * Math.sin(a)); }
    else if (sm.kind === 'cyst') { const p = Math.sin(sm.t * 3.2) * 0.07; body.scale.set(sq * (1 + p), sq * (1 - p), sq * (1 + p)); }
    else if (sm.kind === 'thread') { body.rotation.y = sm.t * 2.2; body.position.y = 0.3 + Math.sin(sm.t * 2) * 0.2; }
    else if (sm.kind === 'swarm') { body.rotation.y = sm.t * 0.8; body.position.y = Math.sin(sm.t * 1.6) * 0.2; }
    else { const L = body.userData.rig, sw = st.moving ? Math.sin(sm.t * 11) : 0; body.position.y = Math.abs(sw) * 0.18; L.armL.rotation.x = -sw * 0.7; L.armR.rotation.x = sw * 0.7 - Math.sin(Math.min(1, st.atk) * Math.PI) * 1.6; L.head.rotation.z = Math.sin(sm.t * 2.3) * 0.14; }
    return;
  }
  return baseAnimate(m, st, dt);
};
})();
