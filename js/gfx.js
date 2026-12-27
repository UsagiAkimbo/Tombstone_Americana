// SUNDOWN REACH - rendering: sky and day cycle, terrain, the town of Saltlick, props, the Hollow Deep, character models.
'use strict';
const GFX = (() => {
const T = THREE, D = WWD, W = WWW;
const G = {};
const PRESETS = {
  high: { pr: 1.0, shadow: 2048, shadows: true, veg: 1.0, lights: true, shadowVeg: true, view: 360 },
  medium: { pr: 0.85, shadow: 1024, shadows: true, veg: 0.7, lights: true, shadowVeg: false, view: 300 },
  low: { pr: 0.7, shadow: 0, shadows: false, veg: 0.4, lights: false, shadowVeg: false, view: 220, detail: false },
};
G.PRESETS = PRESETS;
const matCache = new Map();
function mat(col, opt) {
  const k = col + '|' + JSON.stringify(opt || {});
  if (!matCache.has(k)) matCache.set(k, new T.MeshLambertMaterial(Object.assign({ color: col }, opt || {})));
  return matCache.get(k);
}
G.mat = mat;
// ---- geometry merge: add primitives with a transform and a colour, get one mesh ----
class Builder {
  constructor() { this.pos = []; this.nor = []; this.col = []; }
  add(geo, m, col) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const p = g.attributes.position, n = g.attributes.normal, c = new T.Color(col);
    const v = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m); this.pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.nor.push(v.x, v.y, v.z);
      this.col.push(c.r, c.g, c.b);
    }
    return this;
  }
  box(x, y, z, w, h, d, col, ry, rx, rz) {
    const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), new T.Vector3(w, h, d));
    return this.add(BOX, m, col);
  }
  cyl(x, y, z, r, h, col, seg, r2) {
    const g = new T.CylinderGeometry(r2 == null ? r : r2, r, h, seg || 8);
    return this.add(g, new T.Matrix4().makeTranslation(x, y, z), col);
  }
  geo(geo, x, y, z, sx, sy, sz, col, ry) {
    const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry || 0, 0)), new T.Vector3(sx, sy, sz));
    return this.add(geo, m, col);
  }
  mesh(m) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    return new T.Mesh(g, m || new T.MeshLambertMaterial({ vertexColors: true }));
  }
}
const BOX = new T.BoxGeometry(1, 1, 1);
// ================= 0.73 scenery kit: painted vertex colour and chunky pulp shapes =================
// Pen is a Builder that paints as it adds: a light-to-dark wash up each piece, sunlit tops, violet undersides and a
// little grain, so merged scenery reads hand-painted with no new materials or draw calls.
const V = (x, y, z) => new T.Vector3(x, y, z);
const hash = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); };
const UP = V(0, 1, 0);
class Pen extends Builder {
  add(geo, m, col, flat) {   // flat: no wash up the piece (patchwork panels would band)
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (!g.boundingBox) g.computeBoundingBox();
    const p = g.attributes.position, n = g.attributes.normal, c = new T.Color(col);
    const y0 = g.boundingBox.min.y, dy = g.boundingBox.max.y - y0 || 1;
    const v = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(m), nv = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      const t = flat ? 0.65 : (p.getY(i) - y0) / dy;
      v.fromBufferAttribute(p, i).applyMatrix4(m); this.pos.push(v.x, v.y, v.z);
      nv.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); this.nor.push(nv.x, nv.y, nv.z);
      const k = (0.74 + 0.4 * t) * (0.91 + 0.18 * hash(v.x, v.y, v.z)) * (nv.y > 0.6 ? 1.16 : nv.y < -0.6 ? 0.68 : 1);
      const cool = (1 - t) * 0.1;                                    // shadowed feet lean violet, tops warm
      this.col.push(c.r * k * (1 - cool * 0.3), c.g * k * (1 - cool), c.b * k * (1 + cool * 0.5) * (1 - t * 0.06));
    }
    return this;
  }
  // loose triangles with flat normals; corners wound anticlockwise seen from outside
  tris(list, col, wash) {
    const g = new T.BufferGeometry(), a = new Float32Array(list.length * 3);
    list.forEach((q, i) => { a[i * 3] = q[0]; a[i * 3 + 1] = q[1]; a[i * 3 + 2] = q[2]; });
    g.setAttribute('position', new T.BufferAttribute(a, 3)); g.computeVertexNormals();
    return this.add(g, new T.Matrix4(), col, !wash);
  }
  quad(a, b, c, d, col) { return this.tris([a, b, c, a, c, d], col); }
  // a box without its underside (10 triangles): planks, floors, things that sit on the ground
  slab(x, y, z, w, h, d, col, ry, rx, rz) {
    const m = new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), V(w, h, d));
    return this.add(SLAB, m, col);
  }
  // a square timber from a to b
  beam(a, b, w, col, d) {
    const A = V(...a), B = V(...b), dir = B.clone().sub(A), len = dir.length();
    const q = new T.Quaternion().setFromUnitVectors(UP, dir.normalize());
    return this.add(BOX, new T.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, V(w, len, d || w)), col);
  }
  // a round, tapered limb from a to b, open ended (2 * seg triangles)
  tube(a, b, r0, r1, col, seg, capped) {
    const A = V(...a), B = V(...b), dir = B.clone().sub(A), len = dir.length();
    const q = new T.Quaternion().setFromUnitVectors(UP, dir.normalize());
    return this.add(new T.CylinderGeometry(r1, r0, len, seg || 6, 1, !capped), new T.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, V(1, 1, 1)), col);
  }
  // a turned shape: rings [radius, height] from the bottom up, faceted; jag roughens it
  lathe(x, y, z, rings, seg, col, o) {
    o = o || {}; const jag = o.jag || 0, rot = o.rot || 0, L = [];
    const P = rings.map(([r, h], j) => { const a = []; for (let i = 0; i < seg; i++) { const g = rot + i / seg * Math.PI * 2, k = 1 + jag * (hash(x + i, z + j, y + 3) - 0.5) * 2; a.push([x + Math.cos(g) * r * k * (o.sx || 1), y + h + (j && jag ? (hash(z + i, j, x) - 0.5) * jag * 0.8 : 0), z + Math.sin(g) * r * k * (o.sz || 1)]); } return a; });
    for (let j = 0; j < P.length - 1; j++) for (let i = 0; i < seg; i++) {
      const a = P[j][i], b = P[j][(i + 1) % seg], c = P[j + 1][(i + 1) % seg], d = P[j + 1][i];
      if (rings[j + 1][0] > 0) L.push(a, d, c);
      if (rings[j][0] > 0) L.push(a, c, b);
    }
    const T0 = P[P.length - 1];
    if (!o.open && rings[rings.length - 1][0] > 0) for (let i = 1; i < seg - 1; i++) L.push(T0[0], T0[i + 1], T0[i]);
    return this.tris(L, col, true);
  }
  boulder(x, y, z, r, h, col, seg) { return this.lathe(x, y, z, [[r * 0.82, 0], [r, h * 0.42], [r * 0.55, h]], seg || 6, col, { jag: 0.3, rot: hash(x, y, z) * 6 }); }
  barrel(x, y, z, r, h, col, hoop) {
    this.lathe(x, y - h / 2, z, [[r * 0.82, 0], [r * 1.04, h * 0.3], [r * 1.04, h * 0.7], [r * 0.82, h]], 8, col);
    for (const k of [0.17, 0.83]) this.lathe(x, y - h / 2 + h * k - 0.04, z, [[r * 1.0, 0], [r * 1.0, 0.09]], 8, hoop || 0x3a3230, { open: true });
    return this;
  }
  // a spoked wheel standing in the plane across the axis ry (0: faces +z)
  wheel(x, y, z, r, col, ry, spokes, tire) {
    const q = new T.Quaternion().setFromAxisAngle(UP, ry || 0), O = V(x, y, z);
    this.add(new T.TorusGeometry(r * 0.9, r * 0.11, 4, 10), new T.Matrix4().compose(O, q, V(1, 1, 1.3)), tire || 0x2e2622);
    const n = spokes || 4;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI + 0.3, u = V(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85, 0).applyQuaternion(q); this.beam([x - u.x, y - u.y, z - u.z], [x + u.x, y + u.y, z + u.z], r * 0.1, col, r * 0.08); }
    this.add(new T.CylinderGeometry(r * 0.17, r * 0.17, r * 0.4, 6).rotateX(Math.PI / 2), new T.Matrix4().compose(O, q, V(1, 1, 1)), 0x6a5a40);
    return this;
  }
  // a longhorn skull facing +z, turned by ry
  skull(x, y, z, s, ry) {
    const c = Math.cos(ry || 0), n = Math.sin(ry || 0), P = (a, b, d) => [x + (a * c + d * n) * s, y + b * s, z + (d * c - a * n) * s], bone = 0xd8ccae;
    this.tube(P(0, -0.42, 0.14), P(0, 0.12, 0), 0.08 * s, 0.24 * s, bone, 6, true); this.tube(P(0, 0.1, 0), P(0, 0.3, -0.04), 0.24 * s, 0.14 * s, bone, 6, true);
    for (const k of [-1, 1]) {
      this.beam(P(k * 0.11, 0.05, 0.14), P(k * 0.11, -0.03, 0.2), 0.09 * s, 0x1a1210);
      this.tube(P(k * 0.18, 0.18, 0), P(k * 0.62, 0.2, 0), 0.09 * s, 0.06 * s, 0xb8a480, 5); this.tube(P(k * 0.62, 0.2, 0), P(k * 0.86, 0.52, 0.04), 0.06 * s, 0.008, 0x5a4a34, 5);
    }
    return this;
  }
  // a hanging lantern: iron frame here, the flame goes into the glow builder
  lantern(glow, x, y, z, s, flame) {
    this.lathe(x, y + 0.22 * s, z, [[0.2 * s, 0], [0.04 * s, 0.16 * s]], 5, 0x2a2624); this.slab(x, y - 0.22 * s, z, 0.26 * s, 0.07 * s, 0.26 * s, 0x2a2624);
    this.beam([x, y + 0.36 * s, z], [x, y + 0.55 * s, z], 0.03 * s, 0x2a2624);
    glow.lathe(x, y - 0.18 * s, z, [[0.1 * s, 0], [0.15 * s, 0.2 * s], [0.09 * s, 0.4 * s]], 5, flame || 0xffc060);
    return this;
  }
  // a headstone with a rounded shoulder, leaning
  headstone(x, y, z, w, h, col, ry, lean) {
    const c = Math.cos(ry || 0), n = Math.sin(ry || 0), t = 0.13, P = (a, b, d) => [x + a * c + d * n + (lean || 0) * b, y + b, z + d * c - a * n];
    const o = [[-w / 2, 0], [w / 2, 0], [w / 2, h * 0.7], [w * 0.3, h * 0.92], [0, h], [-w * 0.3, h * 0.92], [-w / 2, h * 0.7]];
    for (let i = 1; i < o.length - 1; i++) { this.tris([P(o[0][0], o[0][1], t), P(o[i][0], o[i][1], t), P(o[i + 1][0], o[i + 1][1], t)], col); this.tris([P(o[0][0], o[0][1], -t), P(o[i + 1][0], o[i + 1][1], -t), P(o[i][0], o[i][1], -t)], col); }
    for (let i = 1; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length]; this.quad(P(a[0], a[1], t), P(a[0], a[1], -t), P(b[0], b[1], -t), P(b[0], b[1], t), col); }
    this.beam(P(0, h * 0.42, t + 0.015), P(0, h * 0.8, t + 0.015), 0.07, 0x3a3432, 0.02); this.beam(P(-w * 0.2, h * 0.67, t + 0.015), P(w * 0.2, h * 0.67, t + 0.015), 0.07, 0x3a3432, 0.02);
    return this;
  }
  // a weathered plank cross, crooked
  cross(x, y, z, h, col, ry, tilt) {
    const c = Math.cos(ry || 0), n = Math.sin(ry || 0), k = tilt || 0;
    this.beam([x, y, z], [x + k * h * c, y + h, z - k * h * n], 0.17, col, 0.12);
    const bx = x + k * h * 0.72 * c, bz = z - k * h * 0.72 * n, by = y + h * 0.72, w = h * 0.27;
    this.beam([bx - w * c, by - k * w, bz + w * n], [bx + w * c, by + k * w, bz - w * n], 0.15, col, 0.1);
    return this;
  }
  // a jagged slab of cavern wall: inner face towards (-nx, -nz), 14 triangles
  crag(x, z, nx, nz, w, depth, h, col, r) {
    const ux = -nz, uz = nx, hw = w / 2, hd = depth / 2;       // u runs along the wall
    const P = (a, b, y) => [x + ux * a - nx * b, y, z + uz * a - nz * b];   // b is positive into the room
    const j = () => (r() - 0.5) * 0.9, lv = [-0.5, h * (0.3 + r() * 0.3), h];
    const L = lv.map((y, i) => { const b = hd + (i === 1 ? j() : i === 2 ? -r() * 0.5 : r() * 0.3); return [P(-hw, -hd, y), P(-hw + (i ? j() * 0.4 : 0), b + j() * 0.4, y + (i === 2 ? j() * 2 : j())), P(hw + (i ? j() * 0.4 : 0), b + j() * 0.4, y + (i === 2 ? j() * 2 : j())), P(hw, -hd, y)]; });
    for (let i = 0; i < 2; i++) for (let s = 0; s < 3; s++) this.quad(L[i][s], L[i][s + 1], L[i + 1][s + 1], L[i + 1][s], col);
    return this.quad(L[2][0], L[2][1], L[2][2], L[2][3], col);
  }
  // a cluster of pointed crystals
  crystals(x, y, z, s, col, r, seg) {
    for (let k = 0; k < 3; k++) {
      const a = r() * 6.28, lean = k ? 0.7 : 0.2, len = s * (k ? 0.7 + r() * 0.4 : 1.4), dx = Math.cos(a) * lean, dz = Math.sin(a) * lean, w = s * (k ? 0.16 : 0.24);
      const mid = [x + dx * len * 0.7, y + len * 0.7, z + dz * len * 0.7];
      this.tube([x, y, z], mid, w * 0.7, w, col, seg || 4); this.tube(mid, [x + dx * len, y + len, z + dz * len], w, 0.005, col, seg || 4);
    }
    return this;
  }
}
const SLAB = (() => { const g = BOX.toNonIndexed(), P = g.attributes.position.array, N = g.attributes.normal.array, p = [], n = [];
  for (let i = 0; i < P.length; i += 9) if (N[i + 1] > -0.5) for (let k = 0; k < 9; k++) { p.push(P[i + k]); n.push(N[i + k]); }
  const s = new T.BufferGeometry(); s.setAttribute('position', new T.Float32BufferAttribute(p, 3)); s.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); return s; })();
Builder.Pen = Pen;   // on the class, so whoever holds G.Builder holds the kit too
G.Builder = Builder;
// 0.33: the region builder (js/regions-gfx.js) uses these
G.buildTerrainFor = (...a) => buildTerrain(...a); G.windMatFor = (c) => windMat(c); G.groundMatFor = (s) => groundMat(s); Object.defineProperty(G, 'TEXSETS', { get: () => TEXSETS });

// ================= setup =================
G.init = function (canvas, preset) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  r.shadowMap.type = T.PCFSoftShadowMap;
  G.r = r; G.scene = new T.Scene();
  G.cam = new T.PerspectiveCamera(60, 1, 0.3, 900);
  G.zone = new T.Group(); G.deep = new T.Group(); G.actors = new T.Group(); G.fx = new T.Group();
  G.scene.add(G.zone, G.deep, G.actors, G.fx);
  G.hemi = new T.HemisphereLight(0xbfd8ff, 0x6a4a2a, 0.9);
  G.sun = new T.DirectionalLight(0xffe2b0, 2.4);
  G.sun.shadow.camera.left = -70; G.sun.shadow.camera.right = 70; G.sun.shadow.camera.top = 70; G.sun.shadow.camera.bottom = -70;
  G.sun.shadow.camera.near = 1; G.sun.shadow.camera.far = 400; G.sun.shadow.bias = -0.0006; G.sun.shadow.normalBias = 0.04;
  G.scene.add(G.hemi, G.sun, G.sun.target);
  G.lamp = new T.PointLight(0xffc878, 0, 26, 2); G.scene.add(G.lamp); // the lantern every player carries in the dark
  G.scene.fog = new T.Fog(0xd8b88a, 60, 340);
  G.mapImgs = {}; buildSky(); buildTerrain(); buildTown(); buildProps(); buildDeep(); if (W.basinHeight) buildBasin(); if (W.WORKS) buildWorks(); if (G.buildTownModels) G.buildTownModels(); if (G.buildShops) G.buildShops(); if (G.buildForges) G.buildForges();
  G.setPreset(preset || 'high');
  G.resize();
  addEventListener('resize', G.resize);
};
G.setPreset = function (name) {
  const p = PRESETS[name] || PRESETS.high; G.preset = p; G.presetName = name;
  G.r.shadowMap.enabled = p.shadows; G.sun.castShadow = p.shadows;
  if (p.shadows) { G.sun.shadow.mapSize.set(p.shadow, p.shadow); if (G.sun.shadow.map) { G.sun.shadow.map.dispose(); G.sun.shadow.map = null; } }
  G.prBase = Math.min(devicePixelRatio || 1, 2) * p.pr * (G.rscale || 1); G.dyn = 1; G.r.setPixelRatio(G.prBase);
  for (const m of G.vegMeshes || []) { m.count = Math.floor(m.userData.full * p.veg); m.castShadow = p.shadowVeg && m.userData.tall; }
  G.cam.far = p.view; G.cam.updateProjectionMatrix();
  for (const l of G.townLights || []) l.visible = p.lights;
  for (const gm of G.groundMats || []) gm.userData.u.gQ.value = name === 'low' ? 0 : 1;
  for (const k in texCache) { const tx = texCache[k], an = name === 'low' ? 2 : 8; if (tx.anisotropy !== an) { tx.anisotropy = an; if (tx.userData.ok) tx.needsUpdate = true; } }
  G.scene.traverse(o => { if (o.material) o.material.needsUpdate = true; });
};
// render scale (Settings > Video): a fixed share of the preset's resolution, for slower machines
G.rscale = 1; G.dynOn = true;
try { const v = +LS.get('sundown.rscale'); if (v >= 0.5 && v <= 1) G.rscale = v; G.dynOn = LS.get('sundown.dynres') !== '0'; } catch (e) { }
G.setScale = function (v) { G.rscale = Math.max(0.5, Math.min(1, v)); LS.set('sundown.rscale', G.rscale); if (G.preset) { G.prBase = Math.min(devicePixelRatio || 1, 2) * G.preset.pr * G.rscale; G.dyn = 1; G.r.setPixelRatio(G.prBase); } };
G.setDyn = function (on) { G.dynOn = !!on; LS.set('sundown.dynres', on ? '1' : '0'); if (!on && G.r) { G.dyn = 1; G.r.setPixelRatio(G.prBase); } };
G.resize = function () { const w = innerWidth, h = innerHeight; G.r.setSize(w, h, false); G.cam.aspect = w / h; G.cam.updateProjectionMatrix(); };
// dynamic resolution: drop pixel ratio when frames run long, recover when there is headroom
G.dynRes = function (ms) {
  const t = 1000 / 60;
  if (ms > t * 1.12) G.dyn = Math.max(0.6, G.dyn - 0.02); else if (ms < t * 0.8) G.dyn = Math.min(1, G.dyn + 0.005); else return;
  const pr = Math.round(G.prBase * G.dyn * 20) / 20;
  if (pr !== G.r.getPixelRatio()) G.r.setPixelRatio(pr);
};

// ================= sky and day cycle =================
function buildSky() {
  const g = new T.SphereGeometry(700, 24, 12);
  G.skyMat = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new T.Color() }, hor: { value: new T.Color() }, sunDir: { value: new T.Vector3() }, sunCol: { value: new T.Color() }, night: { value: 0 }, time: { value: 0 } },
    vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }',
    fragmentShader: `uniform vec3 top, hor, sunCol, sunDir; uniform float night, time; varying vec3 vp;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164)))*43758.5453); }
      void main(){ float y = max(vp.y, 0.0); vec3 c = mix(hor, top, pow(y, 0.55));
        float s = max(dot(vp, sunDir), 0.0); c += sunCol * (pow(s, 600.0) * 3.0 + pow(s, 8.0) * 0.35);
        vec3 q = floor(vp * 220.0); float st = step(0.9965, h(q)) * night * smoothstep(0.0, 0.25, vp.y) * (0.6 + 0.4 * sin(time * 2.0 + h(q) * 40.0));
        c += vec3(st); if (vp.y < 0.0) c = hor * 0.9; gl_FragColor = vec4(c, 1.0); }` });
  G.sky = new T.Mesh(g, G.skyMat); G.sky.renderOrder = -1; G.scene.add(G.sky);
}
const KEYS = [ // dayT, top, horizon, sun colour, sun intensity, hemi intensity
  [0.00, 0x05070f, 0x141a2c, 0x8fa8ff, 0.35, 0.28], [0.22, 0x0c1328, 0x3a2a40, 0xff8a50, 0.4, 0.35], [0.28, 0x3a6fb0, 0xf0a070, 0xffb070, 1.6, 0.65],
  [0.4, 0x3d7fd0, 0xe9cfa6, 0xffeed0, 2.6, 0.95], [0.6, 0x3d7fd0, 0xe9c9a0, 0xffe6c0, 2.6, 0.95], [0.72, 0x45508a, 0xff9a52, 0xff8c40, 1.8, 0.7],
  [0.79, 0x1a1e40, 0x6a3040, 0xff6040, 0.5, 0.4], [0.85, 0x05070f, 0x141a2c, 0x8fa8ff, 0.35, 0.28], [1.0, 0x05070f, 0x141a2c, 0x8fa8ff, 0.35, 0.28]];
const ca = new T.Color(), cb = new T.Color();
function lerpKey(t, i, out) { let k = 0; while (k < KEYS.length - 2 && KEYS[k + 1][0] <= t) k++; const a = KEYS[k], b = KEYS[k + 1], f = (t - a[0]) / (b[0] - a[0]); if (typeof a[i] === 'number' && i >= 4) return a[i] + (b[i] - a[i]) * f; ca.setHex(a[i]).lerp(cb.setHex(b[i]), f); return out ? out.copy(ca) : ca.clone(); }
// 0.72: scratch objects for G.updateSky, so the day cycle allocates nothing per frame (same results as before)
const SKY_TMP = { sunDir: new T.Vector3(), lightDir: new T.Vector3(), top: new T.Color(), hor: new T.Color(), sc: new T.Color(), white: new T.Color(0xffffff),
  basinHor: new T.Color(0xc0703a), basinTop: new T.Color(0x5a4a5a), basinSun: new T.Color(0xff9a50), hauntHor: new T.Color(0x6f8a72), hauntTop: new T.Color(0x2a3a3a) };
G.dayT = 0.66;
G.updateSky = function (dt, focus, map, haunt) {
  G.dayT = (G.dayT + dt / (24 * 60)) % 1;
  const t = G.dayT, ang = (t - 0.25) * Math.PI * 2;
  const sunDir = SKY_TMP.sunDir.set(Math.cos(ang) * 0.6, Math.sin(ang), Math.cos(ang) * 0.8).normalize();
  const night = W.ss(0.05, -0.15, sunDir.y);
  const lightDir = night > 0.5 ? SKY_TMP.lightDir.set(-sunDir.x, Math.max(0.35, -sunDir.y), -sunDir.z).normalize() : sunDir;
  const top = lerpKey(t, 1, SKY_TMP.top), hor = lerpKey(t, 2, SKY_TMP.hor), sc = lerpKey(t, 3, SKY_TMP.sc);
  // the Scorch: green-grey haunted haze
  if (map === 'basin') { hor.lerp(SKY_TMP.basinHor, 0.45); top.lerp(SKY_TMP.basinTop, 0.35); sc.lerp(SKY_TMP.basinSun, 0.3); }
  else if (haunt > 0) { hor.lerp(SKY_TMP.hauntHor, haunt * 0.5); top.lerp(SKY_TMP.hauntTop, haunt * 0.35); }
  else if (D.REGIONS && D.REGIONS[map] && D.REGIONS[map].sky) { const k = D.REGIONS[map].sky, c = k._c || (k._c = [new T.Color(k.hor), new T.Color(k.top), new T.Color(k.sun || 0xffffff)]); hor.lerp(c[0], k.k); top.lerp(c[1], k.k * 0.6); if (k.sun) sc.lerp(c[2], 0.25); }   // 0.34: the East's cooler, damper air
  G.skyMat.uniforms.top.value.copy(top); G.skyMat.uniforms.hor.value.copy(hor); G.skyMat.uniforms.sunDir.value.copy(sunDir);
  G.skyMat.uniforms.sunCol.value.copy(sc).multiplyScalar(1 - night); G.skyMat.uniforms.night.value = night; G.skyMat.uniforms.time.value += dt;
  G.sky.position.copy(G.cam.position);
  const UND = D.REGIONS && D.REGIONS[map] && D.REGIONS[map].under;   // 0.44: a cavern region (the Bowery Below): lit like a dungeon, with its own fog
  if (UND && !W.ROOMS[map]) {
    G.scene.fog.color.setHex(UND.fog); G.scene.fog.near = UND.near || 18; G.scene.fog.far = Math.min(UND.far || 110, G.preset.view); G.scene.background = G.undBg || (G.undBg = new T.Color()); G.undBg.setHex(UND.fog); G.sky.visible = false;
    G.sun.intensity = UND.sunI || 0.4; G.sun.color.setHex(UND.sun || 0x9a8a70); G.hemi.intensity = UND.hemi || 0.45; G.hemi.color.setHex(UND.hemiCol || 0x8a7a6a); G.hemi.groundColor.setHex(UND.ground || 0x1a1410);
    G.lamp.intensity = 34; G.lamp.distance = 26;
  } else if (W.ROOMS[map]) {
    const hot = map === 'works';
    G.scene.fog.color.setHex(hot ? 0x140806 : 0x07090c); G.scene.fog.near = 8; G.scene.fog.far = 70; G.scene.background = G.roomBg || (G.roomBg = new T.Color()); G.roomBg.setHex(hot ? 0x0a0403 : 0x030405); G.sky.visible = false;
    G.sun.intensity = 0.15; G.sun.color.setHex(hot ? 0xa06040 : 0x6080a0); G.hemi.intensity = 0.32; G.hemi.color.setHex(hot ? 0x9a5a3a : 0x5a7a9a); G.hemi.groundColor.setHex(0x1a1410);
    G.lamp.intensity = 40; G.lamp.distance = 30;
  } else {
    G.sky.visible = true; G.scene.background = null;
    G.scene.fog.color.copy(hor); G.scene.fog.near = 40 - haunt * 25; G.scene.fog.far = (G.preset.view - 20) * (1 - haunt * 0.45) * (1 - night * 0.35);
    G.sun.intensity = lerpKey(t, 4) * (1 - haunt * 0.3); G.sun.color.copy(sc); G.hemi.intensity = lerpKey(t, 5);
    G.hemi.color.copy(top).lerp(SKY_TMP.white, 0.45); G.hemi.groundColor.setHex(0x6a4a2a).multiplyScalar(1 - night * 0.7);
    G.lamp.intensity = night * 26; G.lamp.distance = 22;
  }
  G.night = W.ROOMS[map] || UND ? 1 : night;
  for (const m of G.glowMats || []) m.emissiveIntensity = 0.15 + G.night * 1.2;
  G.sun.position.set(focus.x + lightDir.x * 150, focus.y + lightDir.y * 150, focus.z + lightDir.z * 150);
  G.sun.target.position.set(focus.x, focus.y, focus.z);
  G.lamp.position.set(focus.x, focus.y + 3, focus.z);
};

// ================= terrain =================
// Hand-painted tiling textures (js/terrain-tex.js) blended per vertex: a base layer plus four splat weights, with
// height-based blending (texture brightness is height), a large second sample against tiling, and triplanar rock on
// steep slopes. Until the images decode, and if they never do, the old vertex colours show.
const TEXSETS = { zone: ['sand', 'redrock', 'scrub', 'ash', 'road'], basin: ['cinder', 'basalt', 'sulfur', 'ash', 'road'] };
const texCache = {};
function groundTex(name) {
  if (texCache[name]) return texCache[name];
  const src = window.TERRAIN_TEX && TERRAIN_TEX[name]; const t = new T.Texture();
  t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.userData.ok = false;
  const load = (s) => { if (!s) return; const img = new Image(); img.onload = () => { t.image = img; t.needsUpdate = true; t.userData.ok = true; for (const m of G.groundMats || []) m.userData.check(); }; img.src = s; };
  if (src) load(src); else if (G.texLoad) G.texLoad(name, load);   // 0.50: region textures load on demand (js/terrain-regions.js)
  return (texCache[name] = t);
}
G.groundMats = [];
function groundMat(set) {
  const names = TEXSETS[set] || TEXSETS.zone, tex = names.map(groundTex);
  const u = { gT0: { value: tex[0] }, gT1: { value: tex[1] }, gT2: { value: tex[2] }, gT3: { value: tex[3] }, gT4: { value: tex[4] }, gReady: { value: 0 }, gQ: { value: 1 } };
  const m = new T.MeshLambertMaterial({ vertexColors: true });
  m.userData.check = () => { u.gReady.value = tex.every(t => t.userData.ok) ? 1 : 0; };
  m.userData.u = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 splat; attribute float tint; varying vec4 vSplat; varying float vTint; varying vec3 vGP; varying vec3 vGN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSplat = splat; vTint = tint; vGP = (modelMatrix * vec4(transformed, 1.0)).xyz; vGN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform sampler2D gT0, gT1, gT2, gT3, gT4; uniform float gReady, gQ; varying vec4 vSplat; varying float vTint; varying vec3 vGP; varying vec3 vGN;
vec3 gS(sampler2D t, vec2 uv, vec2 uv2) { vec3 a = texture2D(t, uv).rgb; return gQ > 0.5 ? mix(a, a * texture2D(t, uv2).rgb * 2.2, 0.32) : a; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
if (gReady > 0.5) {
  vec2 uv = vGP.xz / 6.5, uv2 = vec2(vGP.x * 0.8 - vGP.z * 0.6, vGP.x * 0.6 + vGP.z * 0.8) / 41.0;
  vec3 c2 = gS(gT2, uv * 1.1, uv2), c3 = gS(gT3, uv, uv2), c4 = gS(gT4, uv * 0.9, uv2);
  // base layer covers most ground: blend in a rotated copy where the large-scale tint is high, so its repeat breaks up
  vec3 c0 = texture2D(gT0, uv).rgb;
  if (gQ > 0.5) { c0 = mix(c0, texture2D(gT0, vec2(uv.y, -uv.x) * 0.73 + 0.37).rgb, smoothstep(0.93, 1.07, vTint)); c0 = mix(c0, c0 * texture2D(gT0, uv2).rgb * 2.2, 0.32); }
  vec3 c1;
  if (gQ > 0.5) { vec3 n = pow(abs(vGN), vec3(4.0)); n /= (n.x + n.y + n.z); c1 = texture2D(gT1, vGP.zy / 9.0).rgb * n.x + texture2D(gT1, vGP.xz / 9.0).rgb * n.y + texture2D(gT1, vGP.xy / 9.0).rgb * n.z; }
  else c1 = texture2D(gT1, vGP.xz / 9.0).rgb;
  vec4 w = clamp(vSplat, 0.0, 1.0); float w0 = max(0.0, 1.0 - w.x - w.y - w.z - w.w);
  vec3 L = vec3(0.3, 0.55, 0.15);
  float a0 = w0 * (0.6 + dot(c0, L)), a1 = w.x * (0.6 + dot(c1, L)), a2 = w.y * (0.6 + dot(c2, L)), a3 = w.z * (0.6 + dot(c3, L)), a4 = w.w * (0.6 + dot(c4, L));
  float mx = max(max(max(a0, a1), max(a2, a3)), a4) - 0.18;
  float b0 = max(a0 - mx, 0.0), b1 = max(a1 - mx, 0.0), b2 = max(a2 - mx, 0.0), b3 = max(a3 - mx, 0.0), b4 = max(a4 - mx, 0.0);
  vec3 g = (c0 * b0 + c1 * b1 + c2 * b2 + c3 * b3 + c4 * b4) / max(b0 + b1 + b2 + b3 + b4, 1e-4);
  diffuseColor.rgb = diffuse * g * vTint;
}`);
    if (G.seasonPatch) G.seasonPatch(sh, 'ground');   // 0.72 snow, dry grass, wet ground and spring bloom (js/seasons-gfx.js)
  };
  m.customProgramCacheKey = () => 'ground' + set + (G.seasonPatch ? '-s072' : '');
  G.groundMats.push(m); m.userData.check();
  return m;
}
// splat weights [rock, layer2, ash, road] and a tint for macro variation, per map
const sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
function segDist(x, z, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1; let t = ((x - a[0]) * dx + (z - a[1]) * dz) / L; t = sat(t); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); }
let ROADS = null;
function roadLines() {
  if (ROADS) return ROADS; ROADS = [];
  if (D.COACH) { const H = D.COACH.saltlick || { x: 48, z: 110 }; for (const k in D.COACH) { const A = D.COACH[k]; if (k === 'saltlick') continue; const pts = [[A.x, A.z]].concat(A.road || [], [[H.x, H.z]]); for (let i = 1; i < pts.length; i++) ROADS.push([pts[i - 1], pts[i]]); } }
  return ROADS;
}
function zoneSplat(x, z, h, slope, o) {
  const sc = W.scorch(x, z);
  let rock = sat(Math.max((h - 8) / 18, (slope - 0.7) * 2)); if (slope > 1.2) rock = sat(rock + 0.3);
  const scrub = sat((Math.max(0, W.noise(x / 25 + 40, z / 25)) * (1 - sc) - 0.12) * 2.6) * (1 - rock);
  const ash = sat(sc * 1.15 - 0.05) * (1 - rock * 0.7);
  let road = 0;
  if (Math.abs(z - 100) < 7 && Math.abs(x) < 64) road = sat((7 - Math.abs(z - 100)) / 3) * sat((64 - Math.abs(x)) / 6) * 0.95;
  for (const s of roadLines()) road = Math.max(road, sat((3.6 - segDist(x, z, s[0], s[1])) / 2.2) * 0.85);
  road *= (1 - rock);
  const town = W.ss(60, 30, Math.hypot(x - W.TOWN.x, z - W.TOWN.z - 5));
  o[0] = rock; o[1] = scrub * (1 - town * 0.8); o[2] = ash; o[3] = Math.max(road, town * 0.35);
  const n = W.noise(x / 14, z / 14) * 0.5 + W.noise(x / 3, z / 3) * 0.15;
  return 1 + n * 0.25;
}
function basinSplat(x, z, h, slope, o) {
  let rock = sat(Math.max((h - 7) / 16, (slope - 0.7) * 2)); if (slope > 1.2) rock = sat(rock + 0.3);
  const sul = sat(W.sulfur(x, z) * 1.2) * (1 - rock * 0.6);
  const ash = sat(Math.max(0, W.noise(x / 30 - 20, z / 30)) * 0.9 - 0.15) * (1 - rock) * (1 - sul);
  let road = 0; if (Math.abs(z - 168) < 7 && Math.abs(x) < 60) road = sat((7 - Math.abs(z - 168)) / 3) * sat((60 - Math.abs(x)) / 6) * 0.95;
  const town = W.ss(60, 28, Math.hypot(x - W.CINDER.x, z - W.CINDER.z));
  o[0] = rock; o[1] = sul; o[2] = ash; o[3] = Math.max(road * (1 - rock), town * 0.3);
  const n = W.noise(x / 13 + 9, z / 13) * 0.5 + W.noise(x / 3, z / 3) * 0.15;
  return 1 + n * 0.25;
}
// 0.72: the Reach's and the basin's painters, where the other regions' are (js/season-scatter.js reads road weights from them)
G.SPLAT = G.SPLAT || {}; G.SPLAT.zone = G.SPLAT.zone || zoneSplat; G.SPLAT.basin = G.SPLAT.basin || basinSplat;
function groundCol(x, z, h, slope, out) {
  const n = W.noise(x / 14, z / 14) * 0.5 + W.noise(x / 3, z / 3) * 0.15;
  const sc = W.scorch(x, z);
  let c = out.setRGB(0.78 + n * 0.08, 0.6 + n * 0.07, 0.4 + n * 0.05); // sand
  if (h > 8 || slope > 0.7) c.lerp(cb.setRGB(0.62, 0.38, 0.24), Math.min(1, Math.max((h - 8) / 18, (slope - 0.7) * 2))); // red rock
  if (slope > 1.2) c.lerp(cb.setRGB(0.5, 0.3, 0.2), 0.5);
  const scrub = Math.max(0, W.noise(x / 25 + 40, z / 25)) * (1 - sc);
  c.lerp(cb.setRGB(0.58, 0.58, 0.36), scrub * 0.45);
  c.lerp(cb.setRGB(0.34, 0.33, 0.3), sc * 0.75); // ash of the Scorch
  const town = W.ss(60, 30, Math.hypot(x - W.TOWN.x, z - W.TOWN.z - 5)); c.lerp(cb.setRGB(0.6, 0.47, 0.33), town * 0.6);
  if (Math.abs(z - 100) < 6 && Math.abs(x) < 62) c.lerp(cb.setRGB(0.55, 0.42, 0.3), 0.5); // main street ruts
  return c;
}
function buildTerrain(hf, colf, group, blds, railZ, map) {
  hf = hf || W.zoneHeight; colf = colf || groundCol; group = group || G.zone; blds = blds || W.BUILDINGS; railZ = railZ === undefined ? 140 : railZ; map = map || 'zone';
  const S = 680, N = 240, step = S / N;
  const g = new T.PlaneGeometry(S, S, N, N); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new T.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = hf(x, z);
    p.setY(i, h);
    const sl = Math.hypot(hf(x + 1, z) - h, hf(x, z + 1) - h);
    colf(x, z, h, sl, c); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new T.BufferAttribute(col, 3)); g.computeVertexNormals();
  // splat weights for the painted textures
  const spl = new Float32Array(p.count * 4), tin = new Float32Array(p.count), w4 = [0, 0, 0, 0], sf = (G.SPLAT && G.SPLAT[map]) || (map === 'basin' ? basinSplat : zoneSplat);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = p.getY(i), sl = Math.hypot(hf(x + 1, z) - h, hf(x, z + 1) - h);
    tin[i] = sf(x, z, h, sl, w4); spl[i * 4] = w4[0]; spl[i * 4 + 1] = w4[1]; spl[i * 4 + 2] = w4[2]; spl[i * 4 + 3] = w4[3];
  }
  g.setAttribute('splat', new T.BufferAttribute(spl, 4)); g.setAttribute('tint', new T.BufferAttribute(tin, 1));
  const m = new T.Mesh(g, groundMat(map));
  m.receiveShadow = true; group.add(m); if (map === 'zone') G.terrain = m;
  // minimap image
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const cx = cv.getContext('2d'); const img = cx.createImageData(256, 256);
  for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) {
    const x = (i / 256 - 0.5) * 600, z = (j / 256 - 0.5) * 600, h = hf(x, z);
    const sl = Math.hypot(hf(x + 2, z) - h, hf(x, z + 2) - h) / 2;
    colf(x, z, h, sl, c); const sh = 0.75 + Math.min(0.4, (hf(x - 2, z - 2) - h) * -0.08);
    const o = (j * 256 + i) * 4; img.data[o] = c.r * 255 * sh; img.data[o + 1] = c.g * 255 * sh; img.data[o + 2] = c.b * 255 * sh; img.data[o + 3] = 255;
  }
  cx.putImageData(img, 0, 0);
  for (const b of blds) { cx.fillStyle = '#3a2a1c'; cx.fillRect((b[0] - b[2] / 2) / 600 * 256 + 128, (b[1] - b[3] / 2) / 600 * 256 + 128, b[2] / 600 * 256, b[3] / 600 * 256); }
  cx.strokeStyle = '#2a2420'; cx.lineWidth = 1.2; cx.beginPath(); cx.moveTo(0, railZ / 600 * 256 + 128); cx.lineTo(256, railZ / 600 * 256 + 128); cx.stroke();
  G.mapImgs[map] = cv; if (map === 'zone') G.mapImg = cv;
  // 0.28: a sharper painted image replaces this one a few seconds after loading (js/minimap-bake.js)
  if (window.MMBAKE) {
    const streets = (G.STREETS && G.STREETS[map]) || (map === 'zone' ? [{ x0: -64, x1: 64, z0: 93, z1: 107 }] : map === 'basin' ? [{ x0: -60, x1: 60, z0: 161, z1: 175 }] : []);
    MMBAKE.queue(MMBAKE.job({ N: 768, hf, colf, Color: T.Color, blds, railZ, streets, roads: map === 'zone' ? roadLines() : ((G.ROADS && G.ROADS[map]) || []),
      done: (img) => { G.mapImgs[map] = img; if ((G.map || 'zone') === map) G.mapImg = img; G.mapRev = (G.mapRev || 0) + 1; } }), map === 'zone' ? 1500 : 4000);
  }
}

// ================= the code-built buildings: water tower, tents, wagons, headframes, ruins, the Scorch chapel =================
function waterTower(b, x, y, z) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.beam([x + sx * 2.1, y, z + sz * 2.1], [x + sx * 1.6, y + 8.2, z + sz * 1.6], 0.42, 0x6a4a32); b.boulder(x + sx * 2.1, y, z + sz * 2.1, 0.5, 0.5, 0x8a7a6a, 5); }
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const y0 = y + 0.8 + i * 3.6, a = 2.05 - i * 0.2, c = 1.85 - i * 0.2;
    b.beam([x - a, y0, z + s * a], [x + c, y0 + 3.3, z + s * c], 0.18, 0x5a3c28); b.beam([x + a, y0, z + s * a], [x - c, y0 + 3.3, z + s * c], 0.18, 0x5a3c28);
    b.beam([x + s * a, y0, z - a], [x + s * c, y0 + 3.3, z + c], 0.18, 0x5a3c28); b.beam([x + s * a, y0, z + a], [x + s * c, y0 + 3.3, z - c], 0.18, 0x5a3c28); }
  b.slab(x, y + 8.15, z, 5.2, 0.35, 5.2, 0x7a5636);
  for (let i = 0; i < 16; i++) {                                 // the staves, each its own brown
    const a = i / 16 * 6.283, c = (i + 1) / 16 * 6.283, col = [0x8a5a34, 0x9a6a3e, 0x7a4e2e, 0xa87646][(i * 7) % 4];
    const P = (g, r, h) => [x + Math.cos(g) * r, y + h, z + Math.sin(g) * r];
    b.quad(P(a, 2.7, 8.3), P(a, 2.5, 12.1), P(c, 2.5, 12.1), P(c, 2.7, 8.3), col);
  }
  for (const [h, r] of [[8.7, 2.74], [10.1, 2.68], [11.6, 2.6]]) b.lathe(x, y + h, z, [[r, 0], [r, 0.18]], 16, 0x3a302c, { open: true });
  b.lathe(x, y + 12.05, z, [[3.15, 0], [1.6, 0.9], [0.15, 2.0]], 10, 0x8a3a2a); b.lathe(x, y + 12.0, z, [[2.5, 0], [3.15, 0.06]], 10, 0x4a2a20, { open: true });
  b.beam([x, y + 13.9, z], [x, y + 15.2, z], 0.1, 0x2a2420); b.beam([x - 0.7, y + 14.7, z], [x + 0.7, y + 14.7, z], 0.07, 0x2a2420); b.skull(x, y + 10.4, z + 2.75, 1.3);
  b.tube([x + 2.5, y + 8.7, z], [x + 4.2, y + 7.4, z], 0.22, 0.16, 0x5a5250, 6, true); b.beam([x + 4.1, y + 7.4, z], [x + 4.1, y + 5.6, z], 0.05, 0x2a2420);
  for (const s of [-0.35, 0.35]) b.beam([x - 2.2 + s, y, z + 2.45], [x - 1.7 + s, y + 8.2, z + 2.2], 0.09, 0x8a6a46);
  for (let i = 1; i < 14; i++) { const t = i / 14; b.beam([x - 2.55 + t * 0.5, y + t * 8.2, z + 2.45 - t * 0.25], [x - 1.85 + t * 0.5, y + t * 8.2, z + 2.45 - t * 0.25], 0.07, 0x8a6a46); }
}
function tent(b, x, y, z, w, d) {
  const hl = w * 0.36, hw = d * 0.48, H = 3.0, cv = [0xd8c49a, 0xd0ba8e, 0xdecaa0, 0xd4c094];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {          // sagging, patched canvas in three bays
    const x0 = x - hl + i * hl * 2 / 3, x1 = x0 + hl * 2 / 3, xm = (x0 + x1) / 2;
    const top = (a) => [a, y + H - (a === xm ? 0.14 : 0), z], mid = (a) => [a, y + H * 0.45 - (a === xm ? 0.08 : 0), z + s * hw * (a === xm ? 0.51 : 0.56)], low = (a) => [a, y + 0.05, z + s * hw];
    for (const [a, c] of [[x0, xm], [xm, x1]]) for (const [u, l, k] of [[top, mid, 0], [mid, low, 1]]) {
      const col = i === 1 && k === 1 && s < 0 ? 0x9a6a4a : cv[(i + k * 2) % 4];   // one red-brown patch
      s > 0 ? b.quad(l(a), l(c), u(c), u(a), col) : b.quad(l(c), l(a), u(a), u(c), col);
    }
  }
  for (const e of [-1, 1]) {
    const X = x + e * hl, A = [X, y + H, z], L = [X, y, z - hw], R = [X, y, z + hw], Q = (p, q, o) => e > 0 ? b.tris([p, o, q], 0xbca47a) : b.tris([p, q, o], 0xbca47a);
    if (e < 0) Q(L, R, A);
    else {                                                        // the front: dark inside, two flaps tied back
      b.tris([[X - 0.3, y, z - hw * 0.8], [X - 0.3, y + H * 0.85, z], [X - 0.3, y, z + hw * 0.8]].reverse(), 0x2a1c14);
      for (const s of [-1, 1]) { const t = [[X, y + H, z], [X + 0.35, y + 0.9, z + s * hw * 0.72], [X, y, z + s * hw]]; b.tris(s > 0 ? [t[0], t[2], t[1]] : t, 0xe4d4ae); }
    }
    b.beam([X + e * 0.06, y, z], [X + e * 0.06, y + H + 0.35, z], 0.16, 0x6a4a30);
    for (const s of [-1, 1]) { b.beam([X, y + H + 0.1, z], [X + e * 0.9, y, z + s * hw * 0.5], 0.035, 0x8a7a5a); b.beam([X + e * 0.9, y - 0.1, z + s * hw * 0.5], [X + e * 1.0, y + 0.3, z + s * hw * 0.55], 0.1, 0x5a4030); }
  }
  b.beam([x - hl - 0.2, y + H, z], [x + hl + 0.2, y + H, z], 0.14, 0x6a4a30);
  b.slab(x + hl + 0.6, y + 0.45, z - hw * 0.65, 0.8, 0.8, 0.8, 0x8a6236, 0.4); b.tube([x + hl + 0.45, y + 0.4, z + hw * 0.4], [x + hl + 0.55, y + 0.4, z + hw * 0.95], 0.26, 0.26, 0x8a3a2a, 7, true);
}
function wagon(b, glow, x, y, z, w, d) {
  const hl = w * 0.46, hw = d * 0.4;
  b.box(x, y + 1.05, z, hl * 2, 0.2, hw * 2, 0x5a3a26);
  for (const s of [-1, 1]) {
    b.box(x, y + 1.42, z + s * hw, hl * 2 + 0.2, 0.32, 0.14, 0x8a5a34); b.box(x, y + 1.78, z + s * (hw + 0.06), hl * 2 + 0.45, 0.3, 0.14, 0x9a6a3c);
    for (const k of [-0.9, -0.3, 0.3, 0.9]) b.box(x + k * hl, y + 1.55, z + s * (hw + 0.13), 0.14, 0.9, 0.08, 0x3a2c24);
    b.wheel(x - hl * 0.68, y + 0.95, z + s * (hw + 0.38), 0.98, 0x9a7040, 0, 5); b.wheel(x + hl * 0.68, y + 0.78, z + s * (hw + 0.38), 0.8, 0x9a7040, 0, 5);
  }
  for (const k of [-0.68, 0.68]) b.tube([x + k * hl, y + (k < 0 ? 0.95 : 0.78), z - hw - 0.45], [x + k * hl, y + (k < 0 ? 0.95 : 0.78), z + hw + 0.45], 0.09, 0.09, 0x3a2c24, 5);
  const N = 8, L = hl * 1.04, at = (i, a, sag) => { const g = i / N * Math.PI; return [x + a * (1 + 0.1 * Math.sin(g)), y + 1.9 + Math.sin(g) * (1.7 - sag), z - Math.cos(g) * (hw + 0.1 - sag * 0.3)]; };
  const ribs = [-L, -L / 2, 0, L / 2, L];
  for (let k = 0; k < 4; k++) for (let i = 0; i < N; i++) {
    const a = ribs[k], c = ribs[k + 1], m = (a + c) / 2, col = [0xe8dab4, 0xdcc89c, 0xefe4c4, 0xd2bc90][(k + (i > 3 ? 1 : 0)) % 4];
    for (const [p, q, sp, sq] of [[a, m, 0, 0.14], [m, c, 0.14, 0]]) b.quad(at(i, p, sp), at(i + 1, p, sp), at(i + 1, q, sq), at(i, q, sq), col);
  }
  for (const a of ribs) for (let i = 0; i < N; i++) b.beam(at(i, a, -0.03), at(i + 1, a, -0.03), 0.07, 0x8a6a46);
  for (const e of [-1, 1]) for (let i = 0; i < N; i++) { const t = [[x + e * L * 0.93, y + 1.9, z], at(i, e * L * 0.93, 0.1), at(i + 1, e * L * 0.93, 0.1)]; b.tris(e < 0 ? t : [t[0], t[2], t[1]], 0x3a281c); }
  b.beam([x + hl, y + 0.85, z], [x + hl + 1.9, y + 0.2, z], 0.18, 0x6a4a30); b.beam([x + hl + 1.6, y + 0.3, z - 0.7], [x + hl + 1.6, y + 0.3, z + 0.7], 0.12, 0x6a4a30);
  b.barrel(x - 0.3, y + 1.35, z + hw + 0.45, 0.32, 0.8, 0x7a5232); b.lantern(glow, x + hl + 0.25, y + 2.0, z + hw, 0.9);
}
function headframe(b, x, y, z, h) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.beam([x + sx * 2.7, y, z + sz * 2.2], [x + sx * 0.95, y + h, z + sz * 0.8], 0.5, 0x5a3e2a); b.boulder(x + sx * 2.7, y, z + sz * 2.2, 0.6, 0.6, 0x7a6a5a, 5); }
  const at = (t, sx, sz) => [x + sx * (2.7 - 1.75 * t), y + h * t, z + sz * (2.2 - 1.4 * t)];
  for (let i = 0; i < 4; i++) { const t = i / 4, u = (i + 1) / 4;
    for (const s of [-1, 1]) { b.beam(at(u, -1, s), at(u, 1, s), 0.24, 0x6a4a30); b.beam(at(u, s, -1), at(u, s, 1), 0.24, 0x6a4a30);
      b.beam(at(t, -1, s), at(u, 1, s), 0.14, 0x4a3222); b.beam(at(t, 1, s), at(u, -1, s), 0.14, 0x4a3222); b.beam(at(t, s, i % 2 ? 1 : -1), at(u, s, i % 2 ? -1 : 1), 0.14, 0x4a3222); } }
  b.slab(x, y + h + 0.15, z, 2.6, 0.35, 2.2, 0x6a4a30);
  for (const s of [-1, 1]) { b.beam([x + s * 0.55, y + h + 0.2, z - 0.7], [x + s * 0.55, y + h + 1.5, z], 0.2, 0x3a2e28); b.beam([x + s * 0.55, y + h + 0.2, z + 0.7], [x + s * 0.55, y + h + 1.5, z], 0.2, 0x3a2e28); }
  b.wheel(x, y + h + 1.5, z, 1.35, 0x8a4a2a, Math.PI / 2, 6, 0x4a3a34);
  b.beam([x, y + h + 1.5, z + 1.25], [x, y + 3.0, z + 1.25], 0.07, 0x2a2624); b.beam([x, y + h + 1.5, z - 1.25], [x, y + 0.2, z - 2.8], 0.07, 0x2a2624);
  b.barrel(x, y + 2.3, z + 1.25, 0.62, 1.2, 0x6a4430, 0x2a2624); b.beam([x - 0.6, y + 2.9, z + 1.25], [x, y + 3.5, z + 1.25], 0.07, 0x2a2624); b.beam([x + 0.6, y + 2.9, z + 1.25], [x, y + 3.5, z + 1.25], 0.07, 0x2a2624);
}
function ruin(b, x, y, z, w, d, h) {
  const brick = [0x7e5e4c, 0x88685a, 0x765a4c, 0x8c6c58];
  const wall = (x0, z0, x1, z1, H, seed) => {
    const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 1.1), ry = -Math.atan2(z1 - z0, x1 - x0);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, a = x0 + (x1 - x0) * t, c = z0 + (z1 - z0) * t, k = hash(seed, i, x);
      const hh = H * Math.max(0.18, 1 - t * 0.6 + (k - 0.5) * 0.7), col = brick[(i + seed) % 4];
      if (i % 4 === 2 && hh > 2) { b.slab(a, y + 0.5, c, len / n + 0.02, 1.0, 0.6, col, ry); b.slab(a, y + (hh + 2.0) / 2, c, len / n + 0.02, Math.max(0.3, hh - 2.0), 0.6, col, ry); b.slab(a, y + 1.04, c, len / n + 0.1, 0.12, 0.78, 0x4a3426, ry); }
      else { b.slab(a, y + hh / 2, c, len / n + 0.02, hh, 0.6, col, ry); for (const m of [0.55, 1.45, 2.35]) if (m < hh - 0.2) b.slab(a, y + m, c, len / n + 0.03, 0.07, 0.64, 0x4a3830, ry);   // mortar courses
        b.slab(a + (k - 0.5) * 0.3, y + hh + 0.14, c, len / n * 0.55, 0.3, 0.62, brick[(i + seed + 1) % 4], ry); }
    }
  };
  wall(x - w / 2 + 0.3, z - d / 2, x - w / 2 + 0.3, z + d / 2, h * 0.95, 1); wall(x - w / 2 + 0.6, z - d / 2 + 0.3, x + w / 2, z - d / 2 + 0.3, h * 0.75, 2);
  b.slab(x - w / 2 + 0.6, y + h * 0.5, z - d / 2 + 0.6, 1.1, h, 1.1, 0x6a4a3e); b.slab(x - w / 2 + 0.6, y + h + 0.1, z - d / 2 + 0.6, 1.35, 0.3, 1.35, 0x4a3430);
  b.beam([x - w / 2 + 0.5, y + h * 0.6, z + 0.3], [x + w * 0.28, y + 0.1, z + 1.4], 0.3, 0x32241c); b.beam([x - w * 0.1, y + h * 0.55, z - d / 2 + 0.4], [x + w * 0.05, y + 0.1, z + d * 0.3], 0.26, 0x3a2a20);
  b.beam([x, y + 0.2, z - 1], [x + w * 0.42, y + 0.5, z - 0.4], 0.22, 0x2a1e18);
  for (let i = 0; i < 9; i++) { const k = hash(x, i, z), j = hash(z, i, x); b.boulder(x + (k - 0.5) * w * 0.8, y, z + (j - 0.5) * d * 0.8, 0.3 + k * 0.45, 0.3 + j * 0.5, brick[i % 4], 5); }
  b.skull(x + w * 0.2, y + 1.0, z + 1, 0.8, 0.6); b.boulder(x + w * 0.2, y, z + 1, 0.9, 0.75, 0x5a504a);
}
function chapel(b, glow, x, y, z, w, d, h, face) {
  const wood = [0x625c58, 0x726a64, 0x545050], fz = z + (d / 2) * face, F = (q) => fz + q * face;
  b.box(x, y + h / 2, z, w - 0.1, h, d - 0.1, 0x4a4644);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 13; i++) b.slab(x + s * w / 2, y + h / 2 + (hash(i, s, 1) - 0.5) * 0.2, z - d / 2 + (i + 0.5) * d / 13, 0.14, h + 0.1, d / 13 - 0.14, wood[(i * 2 + (s > 0 ? 1 : 0)) % 3]);
    for (let i = 0; i < 10; i++) { b.slab(x - w / 2 + (i + 0.5) * w / 10, y + h / 2, z + s * d / 2, w / 10 - 0.14, h + (hash(i, s, 2) - 0.5) * 0.3, 0.14, wood[(i * 2) % 3]); }
    for (const k of [-0.34, 0, 0.34]) { const bz = z + k * d * 1.3; b.beam([x + s * (w / 2 + 0.55), y, bz], [x + s * (w / 2 + 0.05), y + h * 0.78, bz], 0.42, 0x3a3432); }
    for (let i = -2; i <= 2; i += 2) { const wz = z + i * d / 6 + d / 12 - 0.4, wx = x + s * (w / 2 + 0.1);   // lancet windows
      glow.box(wx, y + h * 0.5, wz, 0.1, 2.2, 0.9, 0x60ffb0); const t = [[wx + s * 0.05, y + h * 0.5 + 1.1, wz + 0.45], [wx + s * 0.05, y + h * 0.5 + 1.9, wz], [wx + s * 0.05, y + h * 0.5 + 1.1, wz - 0.45]]; glow.tris(s > 0 ? t : t.reverse(), 0x60ffb0);
      b.box(wx + s * 0.03, y + h * 0.5, wz, 0.08, 2.3, 0.1, 0x241e1c); b.box(wx + s * 0.08, y + h * 0.5 - 1.2, wz, 0.3, 0.18, 1.3, 0x8a8078); }
  }
  // steep shingled roof in rows, some torn off
  const rh = 4.6, ex = w / 2 + 0.6, ez = d / 2 + 0.45;
  for (const s of [-1, 1]) for (let j = 0; j < 6; j++) {
    const P = (t, zz, lift) => [x + s * ex * (1 - t), y + h - 0.15 + rh * t + lift, zz];
    for (let i = 0; i < 6; i++) { if (hash(i, j, s) > 0.93) continue; const z0 = z - ez + i * ez / 3, z1 = z0 + ez / 3 + 0.02, t0 = j / 6, t1 = (j + 1) / 6, drop = hash(j, i, s) * 0.02;
      const col = [0x3e3432, 0x4a3c36, 0x342c2e, 0x564238][(i + j * 3) % 4];
      s > 0 ? b.quad(P(t0 - drop, z1, 0.14), P(t0 - drop, z0, 0.14), P(t1, z0, 0), P(t1, z1, 0), col) : b.quad(P(t0 - drop, z0, 0.14), P(t0 - drop, z1, 0.14), P(t1, z1, 0), P(t1, z0, 0), col); }
    b.beam(P(0, z - ez, 0.1), P(1, z - ez, 0.1), 0.22, 0x2a2220); b.beam(P(0, z + ez, 0.1), P(1, z + ez, 0.1), 0.22, 0x2a2220);
  }
  for (const s of [-1, 1]) { const zz = z + s * (d / 2 - 0.02), t = [[x - w / 2, y + h, zz], [x + w / 2, y + h, zz], [x, y + h + rh - 0.3, zz]]; b.tris(s > 0 ? t : t.reverse(), 0x5a524e); }
  b.beam([x, y + h + rh - 0.1, z - ez], [x, y + h + rh - 0.1, z + ez], 0.3, 0x241e1c);
  // bell tower: open belfry, bell, needle spire and a cross knocked askew
  const sz = z + (d / 2 - 1.9) * face, ty = y + h + 5.4;
  b.box(x, y + h + 2.6, sz, 3.0, 5.6, 3.0, 0x565050);
  for (const sx of [-1, 1]) for (const s of [-1, 1]) { b.box(x + sx * 1.3, ty + 0.9, sz + s * 1.3, 0.4, 1.9, 0.4, 0x3a3432); b.beam([x + sx * 1.5, y + h + 1.5, sz + s * 1.5], [x + sx * 1.5, ty, sz + s * 1.5], 0.24, 0x2e2826); }
  b.box(x, ty + 1.95, sz, 3.5, 0.3, 3.5, 0x2e2826); b.box(x, ty, sz, 3.4, 0.22, 3.4, 0x2e2826);
  b.lathe(x, ty + 0.4, sz, [[0.75, 0], [0.55, 0.35], [0.4, 0.9], [0.1, 1.15]], 8, 0x8a7440);
  b.lathe(x, ty + 2.1, sz, [[2.4, 0], [1.2, 1.5], [0.06, 6.0]], 4, 0x34303a, { rot: Math.PI / 4 });
  b.cross(x, ty + 7.9, sz, 2.4, 0x241e1c, 0, 0.16);
  // the door, its iron straps, the Black Noon over it and a skull
  b.box(x, y + 1.6, F(0.1), 2.2, 3.2, 0.16, 0x241812); b.tris(face > 0 ? [[x - 1.1, y + 3.2, F(0.18)], [x + 1.1, y + 3.2, F(0.18)], [x, y + 4.3, F(0.18)]] : [[x + 1.1, y + 3.2, F(0.18)], [x - 1.1, y + 3.2, F(0.18)], [x, y + 4.3, F(0.18)]], 0x241812);
  for (const s of [-1, 1]) { b.beam([x + s * 1.3, y, F(0.2)], [x + s * 1.3, y + 3.3, F(0.2)], 0.28, 0x6a5a50); b.beam([x + s * 1.3, y + 3.3, F(0.2)], [x, y + 4.7, F(0.2)], 0.26, 0x6a5a50); b.box(x, y + 1.7 + s * 0.8, F(0.2), 2.0, 0.12, 0.05, 0x6a5040); }
  const oy = y + h - 0.9;
  b.add(new T.CylinderGeometry(0.85, 0.85, 0.12, 12).rotateX(Math.PI / 2), new T.Matrix4().makeTranslation(x, oy, F(0.14)), 0x0c0a0c);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, r1 = i % 2 ? 1.25 : 1.6; glow.beam([x + Math.cos(a) * 0.9, oy + Math.sin(a) * 0.9, F(0.16)], [x + Math.cos(a) * r1, oy + Math.sin(a) * r1, F(0.16)], 0.1, 0x60ffb0, 0.05); }
  b.skull(x, y + 5.1, F(0.35), 0.9, face > 0 ? 0 : Math.PI);
}

// ================= Saltlick and the other buildings =================
const WOOD = [0x8a6a48, 0x7a5a3a, 0x9a7a52, 0x6e5034, 0xa08060], ROOF = [0x5a3a28, 0x4a3a30, 0x6a4a30, 0x3e3a36];
function buildTown() {
  const b = new Pen(), glow = new Pen(); const r = D.rng(99);
  G.townLights = []; G.labels = [];
  buildings(W.BUILDINGS, b, glow, G.zone, W.zoneHeight, 100, r, 4, 'zone');
  buildTownExtras(b, glow, r);
}
// the buildings of a list; streetZ: fronts face the main street; maxLights: how many porch lights this town may have
function buildings(list, b, glow, group, hf, streetZ, r, maxLights, map) {
  let nl = 0;
  list.forEach((B, idx) => {
    const [x, z, w, d, h, kind, label] = B, y = hf(x, z) - 0.2;
    const wc = WOOD[Math.floor(r() * WOOD.length)], rc = ROOF[Math.floor(r() * ROOF.length)];
    const face = z < streetZ ? 1 : -1; // which way the front faces (towards main street)
    // walk-in buildings come from the Blender model (js/town-gfx.js): keep only the porch light and the name here
    if (G.townHasModel && G.townHasModel(map, idx)) {
      if (nl < maxLights && ['saloon', 'hotel', 'store', 'station'].includes(kind)) {
        const L = new T.PointLight(0xffb060, 30, 18, 2); L.position.set(x, y + 3.2, z + (d / 2 + 2.2) * face); group.add(L); G.townLights.push(L); nl++;
      }
      if (label) G.labels.push({ x, z: z + (d / 2 + 0.5) * face, y: y + h + 1.6, t: label });
      return;
    }
    if (kind === 'tower') { waterTower(b, x, y, z); return; }
    if (kind === 'tent') { tent(b, x, y, z, w, d); return; }
    if (kind === 'wagon') { wagon(b, glow, x, y, z, w, d); return; }
    if (kind === 'headframe') { headframe(b, x, y, z, h); return; }
    if (kind === 'ruin') { ruin(b, x, y, z, w, d, h); return; }
    if (kind === 'chapel') { chapel(b, glow, x, y, z, w, d, h, face); if (label) G.labels.push({ x, z: z + (d / 2 + 0.5) * face, y: y + h + 1.6, t: label }); return; }
    // walls
    const wall = kind === 'church' || kind === 'chapel' ? (kind === 'chapel' ? 0x6a6660 : 0xe8e2d4) : kind === 'saloon' ? 0x9a6a42 : wc;
    b.box(x, y + h / 2, z, w, h, d, wall);
    // trim, roof
    if (kind === 'church' || kind === 'chapel') {
      const g = new T.CylinderGeometry(0, 1, 1, 4, 1).rotateY(Math.PI / 4);
      b.geo(g, x, y + h + 2, z, w * 0.75, 4, d * 0.72, kind === 'chapel' ? 0x3a3634 : 0x4a4a50);
      const sz = z + (d / 2 - 2) * face;
      b.box(x, y + h + 3, sz, 3, 6, 3, wall); b.geo(new T.ConeGeometry(2.2, 6, 4).rotateY(Math.PI / 4), x, y + h + 9, sz, 1, 1, 1, 0x3a3a40);
      b.box(x, y + h + 13.2, sz, 0.25, 2.4, 0.25, 0x2a2420); b.box(x, y + h + 13.6, sz, 1.4, 0.25, 0.25, 0x2a2420);
      for (let i = -2; i <= 2; i++) glow.box(x + face * 0 + (w / 2 + 0.06) * (i % 2 ? 1 : -1), y + h * 0.55, z + i * d / 6, 0.12, 2.2, 1.1, kind === 'chapel' ? 0x60ffb0 : 0xffd080);
    } else {
      b.box(x, y + h + 0.3, z, w + 0.8, 0.6, d + 0.8, rc);
      if (kind !== 'shack' && kind !== 'house' && kind !== 'stable') b.box(x, y + h + 1.3, z + (d / 2 + 0.15) * face, w, 2.6, 0.3, wc); // false front
      // porch and posts
      if (kind !== 'shack') {
        const pz = z + (d / 2 + 1.6) * face;
        b.box(x, y + 0.25, pz, w + 0.4, 0.5, 3.2, 0x6a5038); b.box(x, y + 3.6, pz, w + 0.6, 0.25, 3.4, rc);
        for (let i = 0; i <= 3; i++) b.box(x - w / 2 + i * w / 3, y + 1.9, pz + 1.4 * face, 0.25, 3.3, 0.25, 0x5a4030);
      }
      // windows and door on the street side
      const fz = z + (d / 2 + 0.06) * face;
      b.box(x, y + 1.4, fz, 1.6, 2.6, 0.12, 0x3a2418);
      for (const sx of [-1, 1]) { if (w > 8) glow.box(x + sx * w * 0.3, y + 1.9, fz, 1.6, 1.4, 0.12, 0xffc070); if (h > 8) glow.box(x + sx * w * 0.3, y + h * 0.72, fz, 1.4, 1.4, 0.12, 0xffc070); }
      if (kind === 'saloon') { glow.box(x, y + h * 0.72, fz, 2, 1.4, 0.12, 0xffb050); }
      if (nl < maxLights && ['saloon', 'hotel', 'store', 'station'].includes(kind)) {
        const L = new T.PointLight(0xffb060, 30, 18, 2); L.position.set(x, y + 3, z + (d / 2 + 2.5) * face); group.add(L); G.townLights.push(L); nl++;
      }
    }
    if (label) G.labels.push({ x, z: z + (d / 2 + 0.5) * face, y: y + h + 1.6, t: label });
  });
}
// rails on rough sleepers, and telegraph poles with their insulators and sagging wire
function railLine(b, hf, rz, pz, wood, pole) {
  for (let x = -330; x < 330; x += 2.2) { const k = hash(x, rz, 1); b.slab(x, hf(x, rz) + 0.12, rz + (k - 0.5) * 0.2, 0.55, 0.2, 3.1 + k * 0.4, k > 0.5 ? wood : 0x5a4030, (k - 0.5) * 0.14); }
  for (const s of [-1, 1]) for (let x = -330; x < 330; x += 20) { const y0 = hf(x + 10, rz + s); b.box(x + 10, y0 + 0.3, rz + s, 20, 0.12, 0.09, 0x6a4a3c); b.box(x + 10, y0 + 0.4, rz + s, 20, 0.08, 0.17, 0x9a9aa4); }
  for (let x = -300; x < 300; x += 26) {
    const y0 = hf(x, pz), lean = (hash(x, pz, 2) - 0.5) * 0.35;
    b.tube([x, y0 - 0.2, pz], [x + lean, y0 + 8.3, pz], 0.24, 0.13, pole, 6);
    for (const [h, l] of [[7.7, 1.35], [7.05, 1.0]]) { b.box(x + lean, y0 + h, pz, 0.16, 0.18, l * 2, pole); for (const s of [-1, 1]) b.lathe(x + lean, y0 + h + 0.09, pz + s * (l - 0.12), [[0.09, 0], [0.04, 0.22]], 4, 0x60a0a0); }
    b.beam([x + lean, y0 + 6.3, pz], [x + lean, y0 + 7.05, pz + 0.7], 0.08, pole);
    if (x + 26 < 300) { const y1 = hf(x + 26, pz), mid = [x + 13, (y0 + y1) / 2 + 7.35, pz]; for (const s of [-1.23, 1.23]) { b.beam([x + lean, y0 + 8.0, pz + s], [mid[0], mid[1], pz + s], 0.035, 0x2a2624); b.beam([mid[0], mid[1], pz + s], [x + 26, y1 + 8.0, pz + s], 0.035, 0x2a2624); } }
  }
}
function boardwalk(b, sz, len, y, col) {
  for (let x = -len / 2, i = 0; x < len / 2 - 0.01; x += 0.8, i++) { const k = hash(x, sz, 3); b.slab(x + 0.4, y + (k - 0.5) * 0.03, sz, 0.76, 0.2, 2.5 + k * 0.2, [col, 0x7a5838, 0x5e442e, 0x84603c][(i * 3 + (k > 0.7 ? 1 : 0)) % 4]); }
}
// a mine or works portal: fat timbers, knee braces, rock shoulders, a skull and two lanterns
function portal(b, glow, x, y, z, hw, h, wood, rock, flame) {
  for (const s of [-1, 1]) {
    b.tube([x + s * (hw + 0.2), y - 0.3, z], [x + s * hw, y + h, z], 0.55, 0.45, wood, 7);
    b.beam([x + s * hw, y + h - 1.7, z + 0.1], [x + s * (hw - 1.5), y + h, z + 0.1], 0.32, wood);
    for (const k of [0.25, 0.75]) b.box(x + s * (hw + 0.2 - 0.2 * k), y + h * k, z, 1.08, 0.18, 1.08, 0x3a3236);
    for (let i = 0; i < 4; i++) b.boulder(x + s * (hw + 1.1 + hash(i, s, x) * 0.5), y + i * h * 0.27 - 0.4, z - 1.3, 1.2 - i * 0.13, h * 0.34, rock, 6);
    b.lantern(glow, x + s * (hw - 0.75), y + h - 1.3, z + 0.35, 1.2, flame);
  }
  b.tube([x - hw - 1, y + h + 0.3, z], [x + hw + 1, y + h + 0.45, z], 0.46, 0.5, wood, 7, true); b.box(x, y + h + 1.0, z - 0.2, hw * 1.6, 0.3, 0.7, wood, 0, 0, 0.02);
  for (let i = -3; i <= 3; i++) b.boulder(x + i * hw * 0.38, y + h + 0.9, z - 1.3, 0.9, 0.9 + hash(i, x, 2) * 0.8, rock, 6);
  b.skull(x, y + h + 0.45, z + 0.65, 1.5);
}
function graveMound(b, x, y, z, col) { b.lathe(x, y - 0.05, z, [[0.52, 0], [0.32, 0.26]], 6, col, { sz: 1.7, jag: 0.15 }); }
function buildTownExtras(b, glow, r) {
  // rails, sleepers and telegraph poles
  railLine(b, W.zoneHeight, 140, 146, 0x6a4c34, 0x6a5038);
  // boardwalk along main street, barrels
  for (const sz of [88, 113]) boardwalk(b, sz, 100, 0.46, 0x8a6640);
  for (let i = 0; i < 18; i++) {
    const x = -45 + r() * 95, z = r() < 0.5 ? 92 + r() * 2 : 108 + r() * 2;
    if (i % 5 === 3) { b.slab(x, 0.82, z, 0.85, 1.0, 0.85, 0x9a7040, i); b.box(x, 0.82, z, 0.9, 0.12, 0.9, 0x5a3c26, i); b.slab(x + 0.05, 1.55, z, 0.5, 0.48, 0.5, 0x8a6236, i + 0.7); }
    else b.barrel(x, 0.92, z, 0.44, 1.2, i % 2 ? 0x8a5c36 : 0x6e4a2e);
  }
  // the mine portal against the ridge
  const M = W.MINE_DOOR, my = W.zoneHeight(M.x, M.z);
  b.box(M.x, my + 3, M.z - 3.6, 5.4, 6, 2, 0x050403);
  portal(b, glow, M.x, my, M.z - 2, 3, 6, 0x6a4830, 0x8a4a34);
  for (let k = 0; k < 2; k++) b.box(M.x + (k ? 1.0 : -1.0), my + 0.16, M.z + 6, 0.16, 0.12, 18, 0x8a8a92);
  for (let i = 0; i < 20; i++) b.slab(M.x + (hash(i, 1, 1) - 0.5) * 0.2, my + 0.05, M.z - 2.5 + i * 0.9, 2.8, 0.12, 0.36, 0x5a4030, (hash(i, 2, 1) - 0.5) * 0.15);
  { const cx = M.x + 2.5, cz = M.z + 8;                          // an ore cart left off the line, heaped with silver
    b.lathe(cx, my + 0.55, cz, [[0.75, 0], [1.1, 0.95]], 4, 0x7a4a30, { rot: Math.PI / 4, sz: 1.5, open: true }); b.slab(cx, my + 0.62, cz, 1.0, 0.1, 1.5, 0x3a2820);
    b.lathe(cx, my + 1.45, cz, [[1.15, 0], [1.15, 0.12]], 4, 0x3a3236, { rot: Math.PI / 4, sz: 1.5, open: true });
    for (let i = 0; i < 7; i++) b.boulder(cx + (hash(i, 3, 1) - 0.5) * 0.9, my + 1.25, cz + (hash(i, 4, 1) - 0.5) * 1.5, 0.3, 0.45, i % 3 ? 0x6a625c : 0xc8c8d8, 5);
    for (const s of [-1, 1]) for (const k of [-0.7, 0.7]) b.wheel(cx + s * 0.85, my + 0.42, cz + k, 0.42, 0x6a5a50, Math.PI / 2, 2, 0x3a3236); }
  // the Scorch cemetery: crosses and stones
  for (let i = 0; i < 70; i++) {
    const x = 182 + r() * 40, z = -18 + r() * 40; if (W.blocked(x, z, 1)) continue; const y = W.zoneHeight(x, z);
    if (r() < 0.6) { const a = r() * 0.3, t = r() * 0.3; b.cross(x, y - 0.1, z, 1.7, i % 2 ? 0x5a4c40 : 0x46382e, a, t - 0.15); }
    else b.headstone(x, y - 0.05, z, 0.95, 1.15, i % 2 ? 0x86807a : 0x6a6462, r() * 0.4 - 0.2, (hash(i, 5, 1) - 0.5) * 0.3);
    graveMound(b, x, y, z + 1.0, 0x54463a);
    if (i % 11 === 4) b.skull(x + 0.6, y + 0.25, z + 0.7, 0.55, i);
  }
  for (const zz of [-20, 24]) for (let x = 180; x <= 225; x += 2.5) {
    const k = hash(x, zz, 6), y = W.zoneHeight(x, zz), lx = (k - 0.5) * 0.35;
    b.tube([x, y - 0.1, zz], [x + lx, y + 1.25 + k * 0.3, zz], 0.11, 0.02, 0x4a3c34, 4);
    if (x < 224 && k < 0.82) { const y1 = W.zoneHeight(x + 2.5, zz); for (const h of [0.45, 0.95]) b.beam([x, y + h, zz], [x + 2.5, y1 + h - (k < 0.2 ? 0.5 : 0), zz], 0.09, 0x5a4a3e, 0.05); }
  }
  // Saltlick's own graveyard
  for (let i = 0; i < 14; i++) {
    const x = -70 + (i % 5) * 3.2, z = 98 + Math.floor(i / 5) * 4, k = hash(i, 7, 1), y = W.zoneHeight(x, z);
    if (i % 3 === 1) b.headstone(x, y, z, 0.9, 1.25, 0xa8a094, 0, (k - 0.5) * 0.2); else b.cross(x, y, z, 1.65, 0x8a6e50, (k - 0.5) * 0.4, (k - 0.5) * 0.2);
    graveMound(b, x, y, z + 1.1, 0x8a6040);
    for (let j = 0; j < 3; j++) b.boulder(x - 0.3 + j * 0.3, y, z + 0.35 + hash(i, j, 8) * 0.2, 0.17, 0.22, 0xa89880, 5);
    if (i === 6) b.skull(x, y + 1.75, z + 0.1, 0.7);
  }
  const town = b.mesh(); town.castShadow = true; town.receiveShadow = true; G.zone.add(town);
  G.glowMat = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0xffb060, emissiveIntensity: 0.4 });
  G.glowMats = [G.glowMat];
  G.zone.add(glow.mesh(G.glowMat));
}

// ================= vegetation and rocks (instanced, with wind) =================
function windMat(col) {
  const m = new T.MeshLambertMaterial({ color: col });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = G.windT; m.userData.sh = sh;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      vec4 wp = instanceMatrix * vec4(0.0,0.0,0.0,1.0);
      float sway = sin(uTime * 1.7 + wp.x * 0.13 + wp.z * 0.11) * 0.08 + sin(uTime * 4.1 + wp.x) * 0.02;
      transformed.x += sway * max(position.y, 0.0); transformed.z += sway * 0.6 * max(position.y, 0.0);
      #endif`);
    if (G.seasonPatch) G.seasonPatch(sh, 'wind');   // 0.72 dry, autumn, winter and snow tints (js/seasons-gfx.js)
  };
  m.customProgramCacheKey = () => 'wind' + (G.seasonPatch ? '-s072' : '');
  return m;
}
G.windT = { value: 0 };
// instanced prop shapes; their vertex colours are a grey wash the instance colour tints
function sageGeo(n) {
  const pos = [], col = [];
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + hash(i, 1, 9), out = i < 3 ? 0.3 : 0.75 + hash(i, 2, 9) * 0.35, h = i < 3 ? 1.5 + hash(i, 3, 9) * 0.3 : 0.75 + hash(i, 4, 9) * 0.55;
    const tip = [Math.cos(a) * out, h, Math.sin(a) * out], base = [0, 1, 2].map((k) => { const g = a + k * 2.094; return [Math.cos(g) * 0.27 + tip[0] * 0.18, 0.12, Math.sin(g) * 0.27 + tip[2] * 0.18]; });
    for (let k = 0; k < 3; k++) { pos.push(...base[(k + 1) % 3], ...base[k], ...tip); col.push(0.45, 0.45, 0.47, 0.45, 0.45, 0.47, 1.22, 1.18, 1.0); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  const N = g.attributes.normal; for (let i = 0; i < N.count; i++) { const v = V(N.getX(i), N.getY(i) + 1.2, N.getZ(i)).normalize(); N.setXYZ(i, v.x, v.y, v.z); }   // lit like a clump, not like shards
  return g;
}
function sageMat() { const m = windMat(0xffffff); m.vertexColors = true; m.side = T.DoubleSide; return m; }
function rockGeo() {
  const p = new Pen();
  p.lathe(0, -0.75, 0, [[0.85, 0], [1.12, 0.55], [0.9, 0.72], [0.98, 1.0], [0.6, 1.55]], 7, 0xffffff, { jag: 0.2 });
  const g = p.mesh().geometry, P = g.attributes.position, C = g.attributes.color;
  for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = y > 0.6 ? 1.18 : y > 0.14 ? 0.95 : y > -0.02 ? 0.7 : y > -0.4 ? 1.02 : 0.72; const w = k * (0.93 + 0.14 * hash(P.getX(i), y, P.getZ(i))); C.setXYZ(i, w, w, w); }
  return g;
}
function deadTreeGeo() {
  const p = new Pen(), c = 0xffffff;
  p.tube([0, 0, 0], [0.18, 1.7, 0.05], 0.42, 0.25, c, 5); p.tube([0.18, 1.7, 0.05], [-0.12, 3.1, -0.05], 0.25, 0.18, c, 5); p.tube([-0.12, 3.1, -0.05], [0.15, 4.6, -0.2], 0.18, 0.02, c, 5);
  p.tube([0.15, 1.9, 0.05], [1.15, 2.7, 0.1], 0.17, 0.11, c, 4); p.tube([1.15, 2.7, 0.1], [1.25, 4.0, 0.35], 0.11, 0.01, c, 4); p.tube([0.95, 2.55, 0.1], [1.8, 2.8, -0.3], 0.08, 0.01, c, 3);
  p.tube([-0.05, 2.7, 0], [-1.05, 3.4, 0.25], 0.14, 0.08, c, 4); p.tube([-1.05, 3.4, 0.25], [-1.25, 4.5, 0.05], 0.08, 0.01, c, 4); p.tube([-0.85, 3.25, 0.2], [-1.65, 3.2, 0.55], 0.06, 0.01, c, 3);
  for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.4; p.tube([0, 0.45, 0], [Math.cos(a) * 0.95, -0.05, Math.sin(a) * 0.95], 0.2, 0.02, c, 3); }
  return p.mesh().geometry;
}
function buildProps() {
  const r = D.rng(4242); G.vegMeshes = [];
  const place = (n, test) => { const out = []; let k = 0; while (out.length < n && k++ < n * 20) { const x = (r() - 0.5) * 580, z = (r() - 0.5) * 580; if (W.blocked(x, z, 2.5) || Math.hypot(x - W.TOWN.x, z - W.TOWN.z) < 55 || Math.abs(z - 140) < 5) continue; if (test && !test(x, z)) continue; out.push([x, z]); } return out; };
  const steep = (x, z) => Math.hypot(W.zoneHeight(x + 1, z) - W.zoneHeight(x, z), W.zoneHeight(x, z + 1) - W.zoneHeight(x, z)) < 0.6;
  const inst = (geo, material, pts, fn, tall) => {
    const m = new T.InstancedMesh(geo, material, pts.length), o = new T.Object3D(), c = new T.Color();
    pts.forEach((p, i) => { fn(o, p, c); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c); });
    m.userData.full = pts.length; m.userData.tall = !!tall; m.receiveShadow = true; m.frustumCulled = false;
    G.zone.add(m); G.vegMeshes.push(m); return m;
  };
  // saguaro cactus: one merged geometry
  const cb2 = new Builder();
  cb2.cyl(0, 2.2, 0, 0.5, 4.4, 0xffffff, 8, 0.42); cb2.geo(new T.ConeGeometry(0.42, 0.4, 8, 1, true), 0, 4.6, 0, 1, 1, 1, 0xffffff);
  for (const [s, y0, y1] of [[1, 1.5, 3.0], [-1, 2.2, 3.6]]) { cb2.box(s * 0.55, y0, 0, 0.8, 0.45, 0.45, 0xffffff); cb2.cyl(s * 0.95, (y0 + y1) / 2, 0, 0.3, y1 - y0 + 0.45, 0xffffff, 6, 0.24); }
  const cactusGeo = cb2.mesh().geometry;
  const lm = new T.MeshLambertMaterial({ vertexColors: false, color: 0xffffff });
  // 0.60 the Blender saguaros, barrels, prickly pear, cholla and ocotillo at heroic scale (js/trees.js), the old shape as a fallback
  const sagPts = place(260, (x, z) => W.scorch(x, z) < 0.5 && steep(x, z)), sagFn = (o, p, c) => {
    o.position.set(p[0], W.zoneHeight(p[0], p[1]) - 0.1, p[1]); const s = 0.7 + r() * 0.8; o.scale.set(s, s * (0.8 + r() * 0.5), s); o.rotation.set(0, r() * 6.28, 0);
    c.setRGB(0.32 + r() * 0.08, 0.45 + r() * 0.1, 0.24);
  };
  const desert = (kind, pts, fn) => { const stub = new T.BufferGeometry(); stub.userData.tree = kind; return G.treeSwap ? G.treeSwap(G.zone, stub, pts, fn) : null; };
  if (!desert('cactus', sagPts, sagFn)) inst(cactusGeo, lm, sagPts, sagFn, true);
  desert('desertscrub', place(520, (x, z) => W.scorch(x, z) < 0.6 && steep(x, z)), (o, p) => { o.position.set(p[0], W.zoneHeight(p[0], p[1]) - 0.05, p[1]); const s = 1.1 + r() * 0.6; o.scale.set(s, s * (0.85 + r() * 0.3), s); o.rotation.y = r() * 6.28; });
  // scrub brush: a clump of dry blades, pale at the tips
  inst(sageGeo(10), sageMat(), place(1400, steep), (o, p, c) => {
    o.position.set(p[0], W.zoneHeight(p[0], p[1]) - 0.2, p[1]); const s = 0.4 + r() * 0.8; o.scale.set(s, s * 0.7, s); o.rotation.set(0, r() * 6.28, 0);
    const sc = W.scorch(p[0], p[1]); c.setRGB(0.52 - sc * 0.22, 0.43 - sc * 0.16, 0.2 - sc * 0.04);
  });
  // rocks: flat-topped boulders banded with strata
  inst(rockGeo(), new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true, vertexColors: true }), place(700), (o, p, c) => {
    o.position.set(p[0], W.zoneHeight(p[0], p[1]) - 0.3, p[1]); const s = 0.5 + r() * r() * 3; o.scale.set(s * (0.8 + r() * 0.6), s * 0.6, s); const tx = r(); o.rotation.set((tx - 0.5) * 0.3, r() * 6.28, (r() * 2.5 - 0.5) * 0.3);
    const v = 0.85 + r() * 0.3; c.setRGB(0.68 * v, 0.44 * v, 0.3 * v);
  }, true);
  // dead trees in the Scorch
  inst(deadTreeGeo(), new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }), place(160, (x, z) => W.scorch(x, z) > 0.4 || (z < -120 && z > -180)), (o, p, c) => {
    o.position.set(p[0], W.zoneHeight(p[0], p[1]) - 0.1, p[1]); const s = 0.8 + r() * 0.9; o.scale.set(s, s, s); o.rotation.set(0, r() * 6.28, 0); c.setRGB(0.27, 0.22, 0.2);
  }, true);
  // dust motes / ash in the air
  const N = 900, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pos[i * 3] = (r() - 0.5) * 120; pos[i * 3 + 1] = r() * 18; pos[i * 3 + 2] = (r() - 0.5) * 120; }
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pos, 3));
  G.dust = new T.Points(pg, new T.PointsMaterial({ color: 0xe8d8b8, size: 0.14, transparent: true, opacity: 0.55, depthWrite: false }));
  G.dust.frustumCulled = false; G.scene.add(G.dust);
}

// ================= Brimstone Basin (second zone) =================
function basinCol(x, z, h, slope, out) {
  const n = W.noise(x / 13 + 9, z / 13) * 0.5 + W.noise(x / 3, z / 3) * 0.15;
  let c = out.setRGB(0.52 + n * 0.07, 0.42 + n * 0.06, 0.34 + n * 0.05); // ash-grey dirt
  if (h > 7 || slope > 0.7) c.lerp(cb.setRGB(0.36, 0.24, 0.2), Math.min(1, Math.max((h - 7) / 16, (slope - 0.7) * 2))); // dark crag rock
  if (slope > 1.2) c.lerp(cb.setRGB(0.26, 0.2, 0.18), 0.5);
  c.lerp(cb.setRGB(0.66, 0.36, 0.2), Math.max(0, W.noise(x / 30 - 20, z / 30)) * 0.4); // rust streaks
  c.lerp(cb.setRGB(0.82, 0.72, 0.24), W.sulfur(x, z) * 0.7); // sulfur crust round the caldera
  const town = W.ss(60, 28, Math.hypot(x - W.CINDER.x, z - W.CINDER.z)); c.lerp(cb.setRGB(0.5, 0.4, 0.32), town * 0.6);
  if (Math.abs(z - 168) < 6 && Math.abs(x) < 58) c.lerp(cb.setRGB(0.44, 0.35, 0.28), 0.5);
  return c;
}
function buildBasin() {
  const hf = W.basinHeight, r = D.rng(1313);
  G.basin = new T.Group(); G.scene.add(G.basin);
  buildTerrain(hf, basinCol, G.basin, W.BASIN_BUILDINGS, 212, 'basin');
  const b = new Pen(), glow = new Pen(), vent = new Pen();
  buildings(W.BASIN_BUILDINGS, b, glow, G.basin, hf, 168, r, 3, 'basin');
  // rails and telegraph poles
  railLine(b, hf, 212, 218, 0x4a3a30, 0x4a3a2c);
  for (const sz of [158, 177]) boardwalk(b, sz, 96, hf(0, sz) + 0.56, 0x6a5040);
  // the Works door: a timber portal in the ridge
  const M = W.WORKS_DOOR, my = hf(M.x, M.z);
  b.box(M.x, my + 3.5, M.z - 3.6, 6.2, 7, 2, 0x050403);
  portal(b, glow, M.x, my, M.z - 2, 3.5, 7, 0x6e4c36, 0x6e463a, 0xff8030);
  glow.box(M.x, my + 8.4, M.z - 1.4, 2.2, 0.3, 0.12, 0xff8030);
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) b.box(M.x + s * (2.7 - i * 0.22), my + 6.4 - i * 0.2 - Math.sin(i / 7 * 3.14) * 0.6, M.z - 1.4, 0.2, i % 2 ? 0.1 : 0.26, i % 2 ? 0.26 : 0.1, 0x6a6460);
  // graveyard
  const Gv = W.GRAVES.basin;
  for (let i = 0; i < 12; i++) {
    const x = Gv.x - 8 + (i % 4) * 3.4, z = Gv.z - 8 + Math.floor(i / 4) * 4, y = hf(x, z), k = hash(i, 9, 1);
    if (i % 4 === 2) b.headstone(x, y, z, 0.9, 1.2, 0x766c66, 0, (k - 0.5) * 0.2); else b.cross(x, y, z, 1.65, 0x6a5444, (k - 0.5) * 0.4, (k - 0.5) * 0.25);
    graveMound(b, x, y, z + 1.1, 0x5a4438);
  }
  // Ashfall camp: a fire pit and ash idols
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257, x = -172 + Math.cos(a) * 9, z = 40 + Math.sin(a) * 9, y = hf(x, z), ry = -a - Math.PI / 2, fx = Math.sin(ry), fz = Math.cos(ry), sx = Math.cos(ry), sz = -Math.sin(ry);
    const P = (u, v, f) => [x + sx * u + fx * f, y + v, z + sz * u + fz * f];
    b.lathe(x, y - 0.2, z, [[0.78, 0], [0.55, 0.7], [0.62, 2.1], [0.45, 2.4], [0.72, 2.7], [0.66, 3.35], [0.3, 3.8]], 6, 0x5a4a40, { jag: 0.08, rot: ry });
    b.beam(P(-0.62, 3.2, 0.55), P(0.62, 3.2, 0.55), 0.22, 0x241c1a); b.beam(P(0, 3.15, 0.66), P(0, 2.7, 0.74), 0.2, 0x5a4c44);
    for (const s of [-1, 1]) { glow.beam(P(s * 0.32, 3.0, 0.5), P(s * 0.13, 2.94, 0.66), 0.14, 0xff6020); b.tube(P(s * 0.5, 3.4, 0), P(s * 1.25, 3.85, 0.1), 0.2, 0.11, 0x8a7a66, 5); b.tube(P(s * 1.25, 3.85, 0.1), P(s * 1.3, 4.6, 0.25), 0.11, 0.01, 0x8a7a66, 5); }
    for (let j = 0; j < 3; j++) b.beam(P(-0.3 + j * 0.3, 2.45, 0.6), P(-0.3 + j * 0.3, 2.1, 0.68), 0.1, 0xc8bca0);
    glow.box(...P(0, 1.3, 0.62), 0.14, 0.7, 0.08, 0xff6020, ry);
  }
  { const fy = hf(-172, 40);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; b.boulder(-172 + Math.cos(a) * 1.55, fy - 0.1, 40 + Math.sin(a) * 1.55, 0.42, 0.55, 0x5a504a, 5); }
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.4; b.tube([-172 + Math.cos(a) * 1.25, fy + 0.15, 40 + Math.sin(a) * 1.25], [-172 - Math.cos(a) * 0.2, fy + 1.0, 40 - Math.sin(a) * 0.2], 0.17, 0.13, 0x2a1c14, 5, true); }
    for (let i = 0; i < 6; i++) { const a = i * 1.9, r0 = i ? 0.55 : 0; vent.lathe(-172 + Math.cos(a) * r0, fy + 0.2, 40 + Math.sin(a) * r0, [[0.4, 0], [0.48, 0.45], [0.02, i ? 1.2 + (i % 3) * 0.3 : 2.3]], 5, i % 2 ? 0xff5010 : 0xff9a20, { jag: 0.2 }); }
    vent.cyl(-172, fy + 0.12, 40, 1.3, 0.2, 0xc03808, 10, 1.1); }
  // sulfur vents in the caldera: glowing cones
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.28, d = 4 + r() * 30, x = W.CALDERA.x + Math.cos(a) * d, z = W.CALDERA.z + Math.sin(a) * d, y = hf(x, z);
    const sx = 1.2 + r(), hh = 1 + r() * 1.5, sz = 1.2 + r(), top = y + 0.5 + hh / 2, fire = y + 1.3 + r() * 0.5, lip = Math.max(top, fire);
    b.lathe(x, y - 0.1, z, [[1.05, 0], [0.62, (lip - y) * 0.5], [0.42, lip - y + 0.15]], 7, 0x9a7a28, { sx, sz, jag: 0.18, open: true });
    b.lathe(x, lip - 0.1, z, [[0.47, 0], [0.5, 0.25], [0.3, 0.2]], 7, 0xd8c040, { sx, sz, jag: 0.2, open: true });
    vent.cyl(x, lip + 0.02, z, 0.34 * Math.min(sx, sz), 0.12, 0xffd040, 7);
    for (let j = 0; j < 2; j++) b.boulder(x + Math.cos(a + j * 2.5) * sx, y - 0.1, z + Math.sin(a + j * 2.5) * sz, 0.35, 0.5, j ? 0xc8a830 : 0x5a4830, 5);
  }
  // spoil heaps and rusted machinery at the Works
  for (let i = 0; i < 10; i++) {
    const x = 130 + r() * 80, z = -130 + r() * 80; if (W.blocked(x, z, 2, 'basin')) continue; const y = hf(x, z);
    if (r() < 0.5) {
      const sx = 3 + r() * 3, hh = 2.4 + r() * 2, sz = 3 + r() * 3;
      b.lathe(x, y - 0.2, z, [[1.05, 0], [0.66, hh * 0.45], [0.36, hh * 0.82], [0.05, hh * 1.05]], 9, 0x4a3e38, { sx: sx * 0.95, sz: sz * 0.95, jag: 0.2 });
      for (let j = 0; j < 4; j++) b.boulder(x + Math.cos(j * 1.7 + i) * sx * 0.9, y - 0.15, z + Math.sin(j * 1.7 + i) * sz * 0.9, 0.5, 0.6, j % 2 ? 0x6a3c28 : 0x3a302c, 5);
      b.beam([x + 0.3, y + hh * 0.7, z], [x + 1.6, y + hh * 1.3, z + 0.5], 0.18, 0x3a2a20);
    } else {                                                     // a burst boiler, its flywheel and stack
      const ry = r() * 3, c = Math.cos(ry), s = Math.sin(ry), P = (u, v, f) => [x + c * u + s * f, y + v, z - s * u + c * f];
      b.tube(P(-1.2, 0.95, 0), P(1.2, 0.95, 0), 0.75, 0.75, 0x8a4a28, 9, true);
      for (const u of [-0.9, 0, 0.9]) b.tube(P(u - 0.07, 0.95, 0), P(u + 0.07, 0.95, 0), 0.81, 0.81, 0x4a3028, 9);
      for (const u of [-0.8, 0.8]) b.box(...P(u, 0.2, 0), 0.35, 0.5, 1.4, 0x5a4a44, ry);
      b.tube(P(-0.6, 1.6, 0), P(-0.75, 3.4, 0.2), 0.22, 0.28, 0x3a2c28, 7); b.wheel(...P(0.55, 1.0, 0.92), 0.85, 0x9a5a30, ry, 3, 0x5a3a2a);
      b.tube(P(1.2, 0.95, 0), P(1.9, 0.15, 0.3), 0.14, 0.14, 0x6a5a50, 6, true);
    }
  }
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; G.basin.add(m);
  G.basin.add(glow.mesh(G.glowMat));
  G.ventMat = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0xffa020, emissiveIntensity: 1.4 });
  G.basin.add(vent.mesh(G.ventMat));
  // instanced props: rocks, dead trees, ash scrub
  const place = (n, test) => { const out = []; let k = 0; while (out.length < n && k++ < n * 20) { const x = (r() - 0.5) * 580, z = (r() - 0.5) * 580; if (W.blocked(x, z, 2.5, 'basin') || Math.hypot(x - W.CINDER.x, z - W.CINDER.z) < 55 || Math.abs(z - 212) < 5 || W.sulfur(x, z) > 0.5) continue; if (test && !test(x, z)) continue; out.push([x, z]); } return out; };
  const flat = (x, z) => Math.hypot(hf(x + 1, z) - hf(x, z), hf(x, z + 1) - hf(x, z)) < 0.6;
  const inst = (geo, material, pts, fn, tall) => {
    const im = new T.InstancedMesh(geo, material, pts.length), o = new T.Object3D(), c = new T.Color();
    pts.forEach((p, i) => { fn(o, p, c); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c); });
    im.userData.full = pts.length; im.userData.tall = !!tall; im.receiveShadow = true; im.frustumCulled = false; G.basin.add(im); G.vegMeshes.push(im); return im;
  };
  inst(rockGeo(), new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true, vertexColors: true }), place(800), (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) - 0.3, p[1]); const s = 0.5 + r() * r() * 3.4; o.scale.set(s * (0.8 + r() * 0.6), s * 0.7, s); const tx = r(); o.rotation.set((tx - 0.5) * 0.35, r() * 6.28, (r() * 2.5 - 0.5) * 0.3);
    const v = 0.8 + r() * 0.3; c.setRGB(0.34 * v, 0.27 * v, 0.24 * v);
  }, true);
  inst(deadTreeGeo(), new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }), place(240, flat), (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.8 + r() * 1.0; o.scale.set(s, s, s); o.rotation.set(0, r() * 6.28, 0); c.setRGB(0.18, 0.15, 0.14);
  }, true);
  inst(sageGeo(10), sageMat(), place(1000, flat), (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) - 0.2, p[1]); const s = 0.35 + r() * 0.7; o.scale.set(s, s * 0.6, s); o.rotation.set(0, r() * 6.28, 0); c.setRGB(0.5, 0.42, 0.3);
  });
  G.basin.visible = false;
}

// ================= the Hollow Deep =================
function web(b, x, y, z, rad, a0) {
  const P = (i, k, o) => [x + Math.cos(a0 + i * 0.785) * (rad * k + (o || 0)), y, z + Math.sin(a0 + i * 0.785) * (rad * k + (o || 0))];
  const strip = (p, q, w, col) => { const dx = q[0] - p[0], dz = q[2] - p[2], L = Math.hypot(dx, dz) || 1, u = -dz / L * w, v = dx / L * w; b.quad([p[0] + u, p[1], p[2] + v], [q[0] + u, q[1], q[2] + v], [q[0] - u, q[1], q[2] - v], [p[0] - u, p[1], p[2] - v], col); };
  for (let i = 0; i < 8; i++) { strip(P(i, 0), P(i, 1), 0.05, 0xd8d4c8); strip(P(i, 0.65), P(i + 1, 0.6), 0.035, 0xc4c0b4); }
}
function bones(b, x, y, z, a) {
  b.lathe(x, y, z, [[0.22, 0], [0.26, 0.18], [0.12, 0.34]], 6, 0xcabf9e);
  for (const s of [-0.09, 0.09]) b.box(x + Math.sin(a) * 0.22 + Math.cos(a) * s, y + 0.2, z + Math.cos(a) * 0.22 - Math.sin(a) * s, 0.09, 0.08, 0.06, 0x140e0a, a);
  for (let k = 0; k < 3; k++) { const g = a + 1.3 + k * 0.9, px = x + Math.cos(g) * 0.7, pz = z + Math.sin(g) * 0.7; b.tube([px, y + 0.08, pz], [px + Math.cos(g * 2.7) * 0.8, y + 0.1, pz + Math.sin(g * 2.7) * 0.8], 0.06, 0.06, 0xb8ac8a, 4, true); }
}
function buildDeep() {
  const b = new Pen(), glow = new Pen(), r = D.rng(7);
  const sb = new Pen();
  roomShell(W.DEEP, 'deep', b, glow, r, { floor: [0.22, 0.2, 0.19], wall: [0.3, 0.24, 0.2], crystal: 0x70d8ff, beam: 0x5a4030, sb });
  { const sm = sb.mesh(stoneMat('flagstone', 'redrock')); sm.receiveShadow = true; G.deep.add(sm); }
  // webs in the nest, bones and the ore carts in the Foreman's hall
  for (let i = 0; i < 26; i++) { const x = 64 + r() * 46, z = -102 + r() * 60, s = 2 + r() * 3; r(); web(b, x, 0.07 + (i % 4) * 0.012, z, s * 0.65, r() * 3); if (i % 5 === 0) bones(b, x + 0.5, 0, z - 0.4, i); if (i % 5 === 2) b.lathe(x - 0.8, 0, z + 0.6, [[0.25, 0], [0.5, 0.35], [0.4, 0.75], [0.08, 1.05]], 6, 0xd0ccb8, { jag: 0.15 }); }
  for (let i = 0; i < 6; i++) {
    const x = 60 + r() * 50, z = -200 + r() * 50, a = r() * 3, c = Math.cos(a), s = Math.sin(a), P = (u, v, f) => [x + c * u + s * f, v, z - s * u + c * f];
    b.lathe(x, 0.45, z, [[0.8, 0], [1.2, 0.85]], 4, 0x6a4a38, { rot: Math.PI / 4 - a, open: true, sz: 1 }); b.box(x, 0.55, z, 1.3, 0.1, 1.3, 0x32241c, a); b.lathe(x, 1.26, z, [[1.26, 0], [1.26, 0.1]], 4, 0x4a4448, { rot: Math.PI / 4 - a, open: true });
    for (let k = 0; k < 5; k++) b.boulder(x + (hash(i, k, 11) - 0.5) * 1.1, 1.0, z + (hash(k, i, 12) - 0.5) * 1.1, 0.32, 0.55, k === 1 ? 0xd8c080 : 0x5a524c, 5);
    for (const u of [-0.75, 0.75]) for (const f of [-0.7, 0.7]) b.tube(P(u - 0.08, 0.34, f), P(u + 0.08, 0.34, f), 0.34, 0.34, 0x4a4044, 7, true);
    bones(b, ...P(1.5, 0, 0.4), i * 2);
  }
  // the exit light at the entrance, framed in timber
  const X = W.DEEP_EXIT.x, Z = W.DEEP_EXIT.z + 2;
  glow.box(X, 3, Z, 5, 6, 0.3, 0xffe0a0);
  for (const s of [-1, 1]) { b.tube([X + s * 2.9, 0, Z - 0.1], [X + s * 2.65, 6.2, Z - 0.1], 0.42, 0.36, 0x6a4830, 7); b.lantern(glow, X + s * 2.2, 4.4, Z - 0.55, 1.1); }
  b.tube([X - 3.5, 6.35, Z - 0.1], [X + 3.5, 6.35, Z - 0.1], 0.4, 0.4, 0x6a4830, 7, true); b.skull(X, 6.45, Z - 0.6, 1.2, Math.PI);
  const m = b.mesh(); m.receiveShadow = true; m.castShadow = true; G.deep.add(m);
  G.crystalMat = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x40b0ff, emissiveIntensity: 1.2 });
  G.deep.add(glow.mesh(G.crystalMat));
  G.deep.visible = false;
}
// stone for dungeon floors and walls: tops take the floor texture, sides the wall texture (triplanar), tinted by the
// vertex colour and normalised so the average stays the colour the room was designed with
const TEX_LUM = { flagstone: 0.196, redrock: 0.305, basalt: 0.141 };
function stoneMat(floor, wall) {
  const tf = groundTex(floor), tw = groundTex(wall);
  const u = { gF: { value: tf }, gW: { value: tw }, gReady: { value: 0 }, gKF: { value: 1 / TEX_LUM[floor] }, gKW: { value: 1 / TEX_LUM[wall] } };
  const m = new T.MeshLambertMaterial({ vertexColors: true });
  m.userData.check = () => { u.gReady.value = tf.userData.ok && tw.userData.ok ? 1 : 0; }; m.userData.u = Object.assign(u, { gQ: { value: 1 } });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGP; varying vec3 vGN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGP = (modelMatrix * vec4(transformed, 1.0)).xyz; vGN = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D gF, gW; uniform float gReady, gKF, gKW; varying vec3 vGP; varying vec3 vGN;')
      .replace('#include <color_fragment>', `#include <color_fragment>
if (gReady > 0.5) {
  vec3 n = pow(abs(vGN), vec3(4.0)); n /= (n.x + n.y + n.z);
  vec3 top = texture2D(gF, vGP.xz / 5.0).rgb * gKF;
  vec3 side = (texture2D(gW, vGP.zy / 7.0).rgb * n.x + texture2D(gW, vGP.xy / 7.0).rgb * n.z) / max(n.x + n.z, 1e-3) * gKW;
  vec3 lum = vec3(0.2126, 0.7152, 0.0722);
  vec3 t = mix(side, top, n.y);
  diffuseColor.rgb *= mix(vec3(dot(t, lum)), t, 0.55);
}`);
  };
  m.customProgramCacheKey = () => 'stone' + floor + wall;
  G.groundMats.push(m); m.userData.check();
  return m;
}
// floors, walls where an edge isn't shared with another room, glowing bits in the walls and timber across narrow spaces
function roomShell(rooms, map, b, glow, r, o) {
  const sb = o.sb || b, r2 = D.rng(311);
  for (const q of rooms) {
    const w = q[2] - q[0], d = q[3] - q[1];
    for (let x = q[0]; x < q[2]; x += 4) for (let z = q[1]; z < q[3]; z += 4) { const v = 0.75 + r() * 0.3; sb.slab(x + 2, -0.25 + r() * 0.08, z + 2, 4, 0.5, 4, new T.Color(o.floor[0] * v, o.floor[1] * v, o.floor[2] * v)); }
    // walls where the edge is not shared with another room
    const edge = (x0, z0, x1, z1, nx, nz) => {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 2);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
        if (W.inRooms(map, x + nx * 1.2, z + nz * 1.2)) continue;
        const h = 7 + r() * 3, v = 0.8 + r() * 0.3;
        const wr = nx ? 2.4 + r() : 2.4, wc = new T.Color(o.wall[0] * v, o.wall[1] * v, o.wall[2] * v); if (nz) r(); r();
        sb.crag(x + nx * 1.2, z + nz * 1.2, nx, nz, len / n + 0.55, nx ? wr : 2.6, h - 0.5, wc, r2);
        if (i % 13 === 6) sb.boulder(x + nx * 0.25, -0.1, z + nz * 0.25, 0.45 + r2() * 0.45, 0.5 + r2() * 0.9, wc, 5);
        if (r() < 0.12) { const gy = 1 + r() * 4, s0 = 0.5 + r(), s1 = r(); r(); r(); r(); r(); glow.crystals(x - nx * 0.05, gy, z - nz * 0.05, 0.55 + s0 * 0.3 + s1 * 0.2, o.crystal, r2, o.facet); }
      }
    };
    edge(q[0], q[1], q[2], q[1], 0, -1); edge(q[0], q[3], q[2], q[3], 0, 1); edge(q[0], q[1], q[0], q[3], -1, 0); edge(q[2], q[1], q[2], q[3], 1, 0);
    // timber supports across corridors and rooms
    if (w < 14 || d < 14) for (let k = 0; k < Math.max(w, d); k += 9) {
      const c = o.beam;
      const post = (px, pz, ix, iz) => { b.tube([px, 0, pz], [px, 6.1, pz], 0.42, 0.32, c, 5); b.box(px, 4.6, pz, 0.74, 0.16, 0.74, 0x38343a); b.beam([px, 4.4, pz], [px + ix * 1.5, 5.9, pz + iz * 1.5], 0.28, c); };
      if (w < d) { const z = q[1] + k; post(q[0] + 0.3, z, 1, 0); post(q[2] - 0.3, z, -1, 0); b.tube([q[0], 6.1, z], [q[2], 6.1, z], 0.38, 0.38, c, 5); b.lantern(glow, q[0] + 1.1, 4.0, z, 0.8, k % 18 ? o.crystal : 0xffc060); }
      else { const x = q[0] + k; post(x, q[1] + 0.3, 0, 1); post(x, q[3] - 0.3, 0, -1); b.tube([x, 6.1, q[1]], [x, 6.1, q[3]], 0.38, 0.38, c, 5); b.lantern(glow, x, 4.0, q[1] + 1.1, 0.8, k % 18 ? o.crystal : 0xffc060); }
    }
  }
}

// ================= the Brimstone Works =================
function buildWorks() {
  G.works = new T.Group(); G.scene.add(G.works);
  const b = new Pen(), glow = new Pen(), r = D.rng(11);
  const sb = new Pen();
  roomShell(W.WORKS, 'works', b, glow, r, { floor: [0.2, 0.15, 0.13], wall: [0.26, 0.18, 0.14], crystal: 0xff9a30, beam: 0x4a4048, sb, facet: 3 });
  { const sm = sb.mesh(stoneMat('flagstone', 'basalt')); sm.receiveShadow = true; G.works.add(sm); }
  // furnaces along the Furnace Hall: brick stacks with glowing mouths
  for (const f of W.WORKS_FURNACES) {
    const sx = f[0] < 0 ? -1 : 1, X = f[0] + sx * 2, Z = f[1], fx = f[0] - sx * 0.6;
    b.box(X, 2.9, Z, 4.8, 5.8, 5.8, 0x6a3024);
    for (const h of [0.5, 2.9, 5.3]) b.box(X, h, Z, 5.05, 0.3, 6.05, 0x3a3034);
    b.lathe(X + sx * 0.4, 5.8, Z, [[2.6, 0], [1.2, 1.8], [1.0, 4.6], [1.35, 4.9], [1.3, 5.3]], 8, 0x4a2a22);
    glow.box(fx, 1.3, Z, 0.3, 1.9, 2.4, 0xffa040);
    for (let i = 0; i <= 6; i++) { const a = i / 6 * 3.14159; b.box(fx - sx * 0.1, 2.2 + Math.sin(a) * 0.9, Z - Math.cos(a) * 1.55, 0.55, 0.62, 0.62, i % 2 ? 0x8a4a30 : 0xa05c3a, 0, a); }
    for (const s of [-1, 1]) b.box(fx - sx * 0.1, 1.1, Z + s * 1.55, 0.55, 2.2, 0.6, 0x8a4a30);
    for (let i = -2; i <= 2; i++) b.box(fx - sx * 0.22, 1.2, Z + i * 0.48, 0.1, 2.3, 0.11, 0x1a1416);
    b.box(fx - sx * 0.3, 0.2, Z, 1.0, 0.4, 3.8, 0x3a3034); b.skull(fx - sx * 0.35, 3.75, Z, 1.2, -sx * Math.PI / 2);
  }
  // channels of molten slag across the floor, with blackened stone lips
  for (const c of W.WORKS_CHANNELS) {
    const cx = (c[0] + c[2]) / 2, cz = (c[1] + c[3]) / 2, w = c[2] - c[0], d = c[3] - c[1], along = w > d;
    glow.box(cx, 0.02, cz, w, 0.06, d, 0xff6a20);
    for (let t = 0.8, L = along ? w : d; t < L; t += 3.2) for (const s of [-1, 1]) { const k = hash(t, s, cx); const px = along ? c[0] + t : cx + s * (w / 2 + 0.1), pz = along ? cz + s * (d / 2 + 0.1) : c[1] + t; b.slab(px, 0.06, pz, along ? 3.1 : 0.3 + k * 0.2, 0.1 + k * 0.08, along ? 0.3 + k * 0.2 : 3.1, 0x2a1e1a); if (k > 0.7) glow.box(px - (along ? 0 : s * (0.6 + k * 0.3)), 0.06, pz - (along ? s * (0.6 + k * 0.3) : 0), 0.35, 0.05, 0.35, 0xffb040, k * 6); }
  }
  // pipes overhead in the gallery and the chapel: flanged, braced, with valve wheels
  for (let x = 32; x < 70; x += 6) { b.tube([x - 0.2, 6.5, -64], [x + 0.2, 6.5, -64], 0.52, 0.52, 0x8a5a30, 5, true); b.tube([x, 6.5, -68.4], [x, 6.5, -67.6], 0.44, 0.44, 0x8a5a30, 5, true); b.beam([x, 6.8, -64], [x, 8.4, -64], 0.1, 0x3a3438); }
  b.tube([30, 6.5, -64], [70, 6.5, -64], 0.34, 0.34, 0x6a6870, 8, true); b.tube([30, 6.5, -68], [70, 6.5, -68], 0.3, 0.3, 0x7a4a30, 8, true);
  for (const x of [41, 59]) { b.beam([x, 6.2, -64], [x, 5.5, -64], 0.14, 0x3a3438); b.wheel(x, 5.3, -64, 0.45, 0xa02818, 0, 3, 0xa02818); }
  // the Ember Chapel: pews and an altar of brimstone
  for (let z = -60; z > -76; z -= 4) for (const x of [83, 99]) {
    b.box(x, 0.62, z, 7.9, 0.18, 0.95, 0x4a2a1e); b.box(x, 1.2, z + 0.52, 8, 0.75, 0.14, 0x3a2018);
    for (const s of [-3.9, 0, 3.9]) { b.slab(x + s, 0.6, z + 0.1, 0.22, 1.2, 1.2, 0x2a1610); b.lathe(x + s, 1.2, z + 0.1, [[0.2, 0], [0.02, 0.35]], 4, 0x2a1610); }
  }
  b.box(91, 0.3, -92, 9, 0.6, 3.8, 0x3a2a24); b.lathe(91, 0.6, -92, [[2.6, 0], [2.3, 0.5], [2.9, 1.0], [3.0, 1.4]], 4, 0x6a5428, { rot: Math.PI / 4, sx: 1.9, sz: 0.7 });
  glow.box(91, 2.02, -92, 5, 0.1, 1.6, 0xffc040);
  for (let i = 0; i < 7; i++) glow.crystals(89 + i * 0.67, 2.0, -92 + (i % 2) * 0.5 - 0.25, 0.4 + (i === 3 ? 0.45 : 0), 0xffc040, D.rng(40 + i), 3);
  b.skull(91, 1.35, -90.0, 1.3);
  for (const s of [-1, 1]) { const X = 91 + s * 6; glow.box(X, 3, -94, 0.35, 5.4, 0.35, 0xff7a20); b.lathe(X, 0, -94, [[1.0, 0], [0.55, 0.45], [0.5, 0.8]], 6, 0x2a2024); b.lathe(X, 5.6, -94, [[0.3, 0], [0.85, 0.5], [0.8, 0.7]], 6, 0x2a2024); glow.lathe(X, 6.3, -94, [[0.6, 0], [0.45, 0.5], [0.02, 1.4]], 5, 0xffa030, { jag: 0.3 }); for (let k = 0; k < 4; k++) { const a = k * 1.571 + 0.78; b.beam([X + Math.cos(a) * 0.55, 0.7, -94 + Math.sin(a) * 0.55], [X + Math.cos(a) * 0.55, 5.7, -94 + Math.sin(a) * 0.55], 0.1, 0x2a2024); } }
  // the Bishop's Sanctum: a ring of glowing stones around the Hellgate
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * 6.28, x = 91 + Math.cos(a) * 16, z = -184 + Math.sin(a) * 12, h = 4 + r() * 2;
    b.lathe(x, -0.2, z, [[1.15, 0], [0.82, h * 0.55], [0.7, h * 0.8], [0.12, h + 0.5]], 5, 0x3a2426, { jag: 0.14, rot: a });
    glow.crystals(x, h + 0.35, z, 0.42, 0xff5020, D.rng(70 + i), 3); glow.box(x - Math.cos(a) * 0.88, 2.1, z - Math.sin(a) * 0.88, 0.12, 1.1, 0.12, 0xff5020, -a);
  }
  // the Hellgate: a horned arch of black iron stone
  glow.box(91, 5, -204.5, 12, 10, 0.4, 0xc02010);
  for (let i = 0; i < 9; i++) glow.tube([86 + i * 1.25, 0, -204.2], [86 + i * 1.25 + Math.sin(i * 2) * 1.2, 3 + (i % 3) * 1.6, -204.2], 0.6, 0.02, i % 2 ? 0xff6010 : 0xff9020, 4);
  for (const s of [-1, 1]) {
    b.lathe(91 + s * 6.6, -0.2, -204, [[1.3, 0], [0.75, 1.2], [0.7, 9.4], [1.0, 10.2]], 6, 0x241412, { jag: 0.06 });
    b.tube([91 + s * 6.6, 10.2, -204], [91 + s * 3.2, 12.4, -204], 0.8, 0.6, 0x241412, 6); b.tube([91 + s * 3.2, 12.4, -204], [91, 11.3, -204], 0.6, 0.55, 0x241412, 6);
    b.tube([91 + s * 6.6, 10.4, -204], [91 + s * 9.2, 11.6, -204], 0.7, 0.35, 0x8a7a66, 6); b.tube([91 + s * 9.2, 11.6, -204], [91 + s * 8.8, 14.0, -204], 0.35, 0.02, 0x8a7a66, 6);
    for (let i = 0; i < 4; i++) b.tube([91 + s * 6, 2 + i * 2.2, -203.9], [91 + s * 4.7, 2.6 + i * 2.2, -203.9], 0.22, 0.01, 0x8a7a66, 4);
  }
  b.skull(91, 11.2, -203.3, 3.2);
  // the freight elevator light, in its cage
  const EX = W.WORKS_EXIT.x, EZ = W.WORKS_EXIT.z + 2;
  glow.box(EX, 3, EZ, 5, 6, 0.3, 0xffd080);
  for (let i = -3; i <= 3; i++) b.box(EX + i * 0.83, 3, EZ - 0.28, i % 3 ? 0.09 : 0.3, 6.2, 0.12, 0x3a3438);
  for (const h of [0.1, 3.1, 6.2]) b.box(EX, h, EZ - 0.3, 5.6, 0.26, 0.2, 0x4a3c34);
  b.wheel(EX, 7.2, EZ - 0.3, 0.9, 0x8a5a30, 0, 4, 0x4a3c34);
  const m = b.mesh(); m.receiveShadow = true; m.castShadow = true; G.works.add(m);
  G.slagMat = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0xff5010, emissiveIntensity: 1.1 });
  G.works.add(glow.mesh(G.slagMat));
  G.works.visible = false;
}
G.setMap = function (map) {
  if (G.ensureRegion) G.ensureRegion(map);   // 0.33: a region is built the first time a rider goes there
  G.zone.visible = map === 'zone'; G.deep.visible = map === 'deep'; if (G.basin) G.basin.visible = map === 'basin'; if (G.works) G.works.visible = map === 'works'; G.dust.visible = !W.ROOMS[map] && !(D.REGIONS && D.REGIONS[map] && D.REGIONS[map].noDust);
  for (const k in G.regionGroups || {}) G.regionGroups[k].visible = map === k;
  G.mapImg = G.mapImgs[map] || G.mapImgs.zone; G.map = map;
};

// ================= character models =================
const geo = { box: BOX, head: new T.SphereGeometry(0.5, 10, 8), cyl: new T.CylinderGeometry(1, 1, 1, 10), cone: new T.ConeGeometry(1, 1, 8), lamp: new T.SphereGeometry(0.22, 8, 6) };
function part(g, col, x, y, z, sx, sy, sz, parent, opt) { const m = new T.Mesh(g, opt ? mat(col, opt) : mat(col)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; parent.add(m); return m; }
function limb(parent, x, y, z) { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; }
const SKIN = [0xe0b090, 0xc08860, 0x8a5a3a, 0xf0c8a8, 0xa87050];
const CLS_COL = { warden: [0x6a5a48, 0x4a4038, 0x8a8a90], gunslinger: [0x8a6a42, 0x3a2a20, 0x2a2a2a], lamplighter: [0x3a4a6a, 0xd8d0c0, 0x6a5030], hexer: [0x2e2238, 0x1e1a22, 0x18141c], drifter: [0x5a6a3a, 0x4a3a28, 0x6a4a2a] , usoldier: [0x2a3a6a, 0x5a78a8, 0x22305a], csoldier: [0x7a7468, 0x8a7350, 0x6a5a40], madsci: [0xd8d2c0, 0x2a2a30, 0x2a2a2a] };
const tint = (c, k) => { const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255, f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return (f(r) << 16) | (f(g) << 8) | f(b); };
function humanoid(o) {
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const coat = o.col, skin = o.skin || SKIN[o.seed % SKIN.length];
  const L = {}; const hunch = o.hunch ? 0.35 : 0;
  L.legL = limb(body, -0.22, 0.95, 0); part(geo.box, o.pants || 0x3a3028, 0, -0.45, 0, 0.26, 0.9, 0.28, L.legL); part(geo.box, 0x2a1a10, 0, -0.9, 0.06, 0.28, 0.2, 0.42, L.legL);
  L.legR = limb(body, 0.22, 0.95, 0); part(geo.box, o.pants || 0x3a3028, 0, -0.45, 0, 0.26, 0.9, 0.28, L.legR); part(geo.box, 0x2a1a10, 0, -0.9, 0.06, 0.28, 0.2, 0.42, L.legR);
  L.torso = limb(body, 0, 0.95, 0); L.torso.rotation.x = hunch;
  part(geo.box, coat, 0, 0.42, 0, 0.72, 0.85, 0.42, L.torso);
  part(geo.box, coat, 0, 0.05, 0, 0.78, 0.5, 0.46, L.torso); // coat tails
  if (o.plate) part(geo.box, 0x8a8a92, 0, 0.5, 0.18, 0.66, 0.5, 0.12, L.torso);
  if (o.kerchief) part(geo.box, o.kerchief, 0, 0.82, 0.16, 0.36, 0.14, 0.12, L.torso);
  L.head = limb(L.torso, 0, 0.98, 0);
  part(geo.head, skin, 0, 0.12, 0, 0.5, 0.56, 0.5, L.head);
  if (o.undead) { part(geo.box, 0xa0ffb0, -0.1, 0.16, 0.24, 0.07, 0.05, 0.04, L.head, { emissive: 0x80ff90 }); part(geo.box, 0xa0ffb0, 0.1, 0.16, 0.24, 0.07, 0.05, 0.04, L.head, { emissive: 0x80ff90 }); }
  const look = o.look;
  if (o.cap === 'kepi') {   // 0.59: a Union forage cap, flat-topped and tipped forward, with a brass bugle badge
    const k = part(geo.cyl, o.hat, 0, 0.46, 0.02, 0.27, 0.24, 0.27, L.head); k.rotation.x = 0.18; part(geo.box, 0x1a1a1a, 0, 0.34, 0.26, 0.4, 0.03, 0.16, L.head);
    part(geo.box, 0xd8b050, 0, 0.44, 0.27, 0.12, 0.06, 0.02, L.head, { emissive: 0x5a4010, emissiveIntensity: 0.4 });
  } else if (o.cap === 'slouch') {   // a broad slouch hat, brim turned down
    part(geo.cyl, o.hat, 0, 0.36, 0, 0.62, 0.035, 0.62, L.head); part(geo.cyl, o.hat, 0, 0.49, 0, 0.27, 0.24, 0.27, L.head); part(geo.cyl, 0x3a2a1a, 0, 0.4, 0, 0.275, 0.05, 0.275, L.head);
  } else if (o.hat != null) {
    // personage headwear keeps the class's hat colour where it can, so a class still reads at a glance
    if (look === 'bowler') { part(geo.cyl, o.hat, 0, 0.36, 0, 0.4, 0.04, 0.4, L.head); part(geo.head, o.hat, 0, 0.47, 0, 0.29, 0.22, 0.29, L.head); }
    else if (look === 'tophat') { part(geo.cyl, o.hat, 0, 0.36, 0, 0.44, 0.04, 0.44, L.head); part(geo.cyl, o.hat, 0, 0.6, 0, 0.25, 0.46, 0.25, L.head); part(geo.cyl, 0x7a1a1a, 0, 0.42, 0, 0.255, 0.06, 0.255, L.head); }
    else if (look === 'straw') { part(geo.cyl, 0xd8c080, 0, 0.36, 0, 0.66, 0.035, 0.66, L.head); part(geo.cyl, 0xc8ae70, 0, 0.46, 0, 0.26, 0.2, 0.26, L.head); part(geo.cyl, 0x6a3a20, 0, 0.39, 0, 0.265, 0.05, 0.265, L.head); }
    else if (look === 'furcap') { part(geo.cyl, 0x6a4a2a, 0, 0.42, 0, 0.27, 0.22, 0.27, L.head); const t = part(geo.box, 0x5a3a20, 0, 0.3, -0.3, 0.1, 0.1, 0.42, L.head); t.rotation.x = 0.9; part(geo.box, 0x2a1a10, 0, 0.2, -0.46, 0.11, 0.11, 0.1, L.head); }
    else { part(geo.cyl, o.hat, 0, 0.36, 0, 0.5, 0.05, 0.5, L.head); part(geo.cyl, o.hat, 0, 0.5, 0, 0.27, 0.28, 0.27, L.head); }
  }
  if (look === 'tophat') { part(geo.box, 0xd0e4ee, -0.1, 0.15, 0.25, 0.1, 0.07, 0.02, L.head, { emissive: 0x405060, emissiveIntensity: 0.4 }); part(geo.box, 0xd0e4ee, 0.1, 0.15, 0.25, 0.1, 0.07, 0.02, L.head, { emissive: 0x405060, emissiveIntensity: 0.4 }); part(geo.box, 0x8a7a40, 0, 0.15, 0.25, 0.06, 0.015, 0.015, L.head); }
  if (look === 'mask') { part(geo.box, 0x7a1a14, 0, 0.0, 0.2, 0.46, 0.2, 0.14, L.head); part(geo.cone, 0x7a1a14, 0, -0.14, 0.24, 0.12, 0.14, 0.04, L.head).rotation.x = Math.PI; }
  if (look === 'star') part(geo.box, 0xe8c860, -0.18, 0.62, 0.22, 0.13, 0.13, 0.03, L.torso, { emissive: 0x6a5010, emissiveIntensity: 0.5 }).rotation.z = Math.PI / 4;
  if (look === 'bowler') { part(geo.box, 0x7a5a3a, 0, 0.5, 0.215, 0.36, 0.42, 0.02, L.torso); part(geo.box, 0xe0c060, 0.08, 0.42, 0.23, 0.18, 0.02, 0.02, L.torso, { emissive: 0x6a5010, emissiveIntensity: 0.4 }); }
  if (look === 'furcap') part(geo.box, 0x8a6a40, 0, 0.42, 0.215, 0.3, 0.75, 0.02, L.torso);
  L.armL = limb(L.torso, -0.46, 0.78, 0); part(geo.box, coat, 0, -0.35, 0, 0.2, 0.72, 0.22, L.armL); part(geo.box, skin, 0, -0.76, 0, 0.16, 0.16, 0.16, L.armL);
  L.armR = limb(L.torso, 0.46, 0.78, 0); part(geo.box, coat, 0, -0.35, 0, 0.2, 0.72, 0.22, L.armR); part(geo.box, skin, 0, -0.76, 0, 0.16, 0.16, 0.16, L.armR);
  if (o.weapon === 'rifle') {   // 0.59: a rifle-musket with a socket bayonet, held across the body
    const r = limb(L.armR, 0, -0.8, 0.1); r.rotation.x = -0.15; L.rifle = r;
    part(geo.box, o.stock || 0x5a3a20, 0, 0, -0.1, 0.09, 0.14, 0.7, r); part(geo.box, 0x2a2a2e, 0, 0.02, 0.6, 0.05, 0.05, 1.0, r); part(geo.box, 0xb8b8c0, 0, 0.02, 1.32, 0.02, 0.03, 0.46, r);
    for (const z of [0.25, 0.75]) part(geo.box, 0x8a8a90, 0, 0.02, z, 0.07, 0.07, 0.03, r);
  }
  if (o.weapon === 'coil') {   // a galvanic rod: wound copper coil, two brass balls and a crackling tip
    part(geo.cyl, 0x3a2a1a, 0, -0.7, 0.2, 0.04, 1.2, 0.04, L.armR).rotation.x = Math.PI / 2;
    part(geo.cyl, 0xc87a3a, 0, -0.82, 0.62, 0.09, 0.3, 0.09, L.armR).rotation.x = Math.PI / 2;
    const t = part(geo.head, 0xa0f0ff, 0, -0.82, 0.88, 0.14, 0.14, 0.14, L.armR, { emissive: 0x60d8ff, emissiveIntensity: 1.6 }); t.castShadow = false; L.spark = t;
    part(geo.box, 0x6a5a3a, -0.4, 0.2, -0.24, 0.3, 0.36, 0.18, L.torso);   // satchel of tonics
    for (const x of [-0.48, -0.36]) part(geo.cyl, 0x60e0a0, x, 0.46, -0.24, 0.04, 0.14, 0.04, L.torso, { emissive: 0x30a060, emissiveIntensity: 0.8 });
  }
  if (o.goggles) { for (const x of [-0.11, 0.11]) part(geo.cyl, 0xc8a050, x, 0.2, 0.26, 0.08, 0.05, 0.08, L.head).rotation.x = Math.PI / 2; part(geo.box, 0x2a2018, 0, 0.2, 0, 0.52, 0.05, 0.52, L.head); }
  if (o.belt) { part(geo.box, o.belt, 0, 0.12, 0, 0.74, 0.08, 0.44, L.torso); part(geo.box, 0xd8b050, 0, 0.12, 0.225, 0.14, 0.07, 0.02, L.torso, { emissive: 0x5a4010, emissiveIntensity: 0.3 }); part(geo.box, o.belt, 0, 0.45, 0.0, 0.08, 0.95, 0.44, L.torso).rotation.z = 0.7; }
  if (o.weapon === 'gun') { part(geo.box, 0x2a2a2c, 0, -0.82, 0.18, 0.08, 0.14, 0.38, L.armR); part(geo.box, 0x2a2a2c, 0, -0.82, 0.18, 0.08, 0.14, 0.38, L.armL); }
  if (o.weapon === 'shotgun') { part(geo.box, 0x3a3028, 0, -0.8, 0.32, 0.1, 0.12, 1.1, L.armR); part(geo.box, 0x7a7a80, -0.08, 0.1, 0.32, 0.12, 0.9, 0.7, L.armL); }
  if (o.weapon === 'knife') { part(geo.box, 0xc8c8d0, 0, -0.84, 0.26, 0.04, 0.06, 0.5, L.armR); part(geo.box, 0x5a3a20, 0, -0.84, 0.2, 0.12, 0.1, 0.22, L.armL); part(geo.box, 0x9a9aa0, 0, -0.84, 0.36, 0.04, 0.2, 0.14, L.armL); }
  if (o.hex) { const d = part(geo.lamp, 0x9b6cd8, 0, -0.95, 0.12, 0.8, 1.1, 0.8, L.armL, { emissive: 0x7a40c0, emissiveIntensity: 1.2 }); d.castShadow = false; part(geo.cyl, 0x2a2018, 0, -0.6, 0.18, 0.04, 1.9, 0.04, L.armR); part(geo.box, 0xd8d0c0, 0, 0.36, 0.18, 0.16, 0.16, 0.16, L.armR); }
  if (o.iron) { part(geo.box, 0x7a7a82, 0, -0.35, 0, 0.23, 0.74, 0.25, L.armL); part(geo.cyl, 0x8a7a5a, 0.2, 0.55, -0.2, 0.06, 0.4, 0.06, L.torso); }
  if (o.ash) { part(geo.box, 0xffe0a0, -0.1, 0.16, 0.24, 0.06, 0.04, 0.03, L.head, { emissive: 0xffc060, emissiveIntensity: 0.8 }); part(geo.box, 0xffe0a0, 0.1, 0.16, 0.24, 0.06, 0.04, 0.03, L.head, { emissive: 0xffc060, emissiveIntensity: 0.8 }); }
  if (o.lamp) { const l = part(geo.lamp, 0xffd080, 0, -0.98, 0.1, 1, 1.2, 1, o.lampHand === 'R' ? L.armR : L.armL, { emissive: o.lampCol || 0xffb040, emissiveIntensity: 1.5 }); l.castShadow = false; }
  // townsfolk headwear and what they carry (0.25)
  if (look === 'bonnet') { const c = o.hat || 0xd8c8a8; part(geo.head, c, 0, 0.2, -0.04, 0.56, 0.56, 0.56, L.head); part(geo.cyl, c, 0, 0.22, 0.14, 0.34, 0.04, 0.34, L.head).rotation.x = 1.25; part(geo.box, c, 0, -0.12, 0.12, 0.3, 0.04, 0.04, L.head); }
  if (look === 'rebozo') { part(geo.head, 0x7a1e1a, 0, 0.18, -0.05, 0.56, 0.54, 0.56, L.head); part(geo.box, 0x7a1e1a, 0, 0.62, -0.02, 0.8, 0.34, 0.46, L.torso); part(geo.box, 0xe8c050, 0, 0.5, 0.0, 0.81, 0.04, 0.47, L.torso); part(geo.box, 0x2a4a6a, 0, 0.56, 0.0, 0.81, 0.03, 0.47, L.torso); part(geo.box, 0xe8e0d0, 0, 0.02, 0.18, 0.5, 0.7, 0.06, L.torso); }
  if (look === 'cap') { part(geo.cyl, o.hat || 0x5a5048, 0, 0.36, 0.02, 0.3, 0.14, 0.3, L.head); part(geo.box, o.hat || 0x5a5048, 0, 0.32, 0.26, 0.36, 0.03, 0.2, L.head); }
  if (o.prop === 'basket') { const b = part(geo.cyl, 0xa07840, 0, -1.0, 0.16, 0.3, 0.26, 0.22, L.armL); part(geo.box, 0xe8e0d0, 0, -0.86, 0.16, 0.42, 0.04, 0.32, L.armL); part(geo.box, 0xb8382a, 0, -0.855, 0.16, 0.12, 0.045, 0.33, L.armL); b.castShadow = false; }
  if (o.prop === 'papers') { part(geo.box, 0x6a4a2a, 0.36, 0.0, 0.0, 0.12, 0.42, 0.5, L.torso); part(geo.box, 0xe8e4d8, 0.4, 0.14, 0.0, 0.1, 0.22, 0.42, L.torso); part(geo.box, 0xe8e4d8, 0, -0.9, 0.16, 0.04, 0.32, 0.24, L.armR); }
  if (o.prop === 'pole') { part(geo.cyl, 0x4a3a2a, 0, -0.9, 0.1, 0.035, 3.2, 0.035, L.armR).position.y = 0.2; const f = part(geo.lamp, 0xffd080, 0, 1.85, 0.1, 0.35, 0.5, 0.35, L.armR, { emissive: 0xffa030, emissiveIntensity: 1.8 }); f.castShadow = false; L.flame = f; }
  body.userData.rig = L; root.userData.body = body;
  return root;
}
function quad(o) { // coyote
  const root = new T.Group(), body = new T.Group(); root.add(body); const L = {};
  part(geo.box, o.col, 0, 0.75, 0, 0.42, 0.42, 1.2, body); L.head = limb(body, 0, 0.95, 0.62); part(geo.box, o.col, 0, 0, 0.18, 0.32, 0.3, 0.42, L.head); part(geo.box, 0x2a2018, 0, -0.04, 0.44, 0.14, 0.12, 0.16, L.head);
  part(geo.cone, o.col, -0.1, 0.2, 0.08, 0.06, 0.18, 0.06, L.head); part(geo.cone, o.col, 0.1, 0.2, 0.08, 0.06, 0.18, 0.06, L.head);
  L.tail = limb(body, 0, 0.85, -0.6); part(geo.box, o.col, 0, 0, -0.3, 0.14, 0.14, 0.6, L.tail); L.tail.rotation.x = 0.5;
  L.legs = []; for (const [x, z] of [[-0.15, 0.45], [0.15, 0.45], [-0.15, -0.45], [0.15, -0.45]]) { const g = limb(body, x, 0.6, z); part(geo.box, o.col, 0, -0.3, 0, 0.12, 0.6, 0.12, g); L.legs.push(g); }
  body.userData.rig = L; root.userData.body = body; return root;
}
// ---- gray wolf: the 0.28 Blender wolf, kept as a fallback (0.51: js/beasts.js draws every beast from js/beasts/) ----
let WOLF_A = null;
function wolfAsset() {
  if (WOLF_A !== null) return WOLF_A;
  const W = window.WOLF_MODEL; if (!W) return (WOLF_A = false);
  const raw = (s) => { const bs = atob(s), u = new Uint8Array(bs.length); for (let i = 0; i < bs.length; i++) u[i] = bs.charCodeAt(i); return u.buffer; };
  const ibmF = new Float32Array(raw(W.ibm)), ibm = W.joints.map((_, i) => new T.Matrix4().fromArray(ibmF, i * 16));
  const lods = W.lods.map(L => {
    const q = new Uint16Array(raw(L.pos)), p = new Float32Array(q.length);
    for (let i = 0; i < q.length; i++) { const c = i % 3; p[i] = L.mn[c] + q[i] / 65535 * (L.mx[c] - L.mn[c]); }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    g.setAttribute('color', new T.BufferAttribute(new Uint8Array(raw(L.col)), 3, true));
    g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(raw(L.j)), 4));
    g.setAttribute('skinWeight', new T.BufferAttribute(new Uint8Array(raw(L.w)), 4, true));
    g.setIndex(new T.BufferAttribute(new Uint16Array(raw(L.idx)), 1));
    g.boundingSphere = new T.Sphere(new T.Vector3(0, 0.7, 0), 1.6); // covers lunges and the death roll
    return { g, parent: L.parent, tris: L.tris };
  });
  const clips = {};
  for (const k in W.anims) {
    const tracks = W.anims[k].map(t => {
      const name = W.nodes[t.b].n + '.' + t.p, times = new Float32Array(raw(t.t)), vals = new Float32Array(raw(t.v));
      return t.p === 'quaternion' ? new T.QuaternionKeyframeTrack(name, times, vals) : new T.VectorKeyframeTrack(name, times, vals);
    });
    clips[k] = new T.AnimationClip(k, -1, tracks);
  }
  return (WOLF_A = { W, ibm, lods, clips, mats: new Map() });
}
function wolfMat(A, col, glow) {
  const key = col + ':' + glow; let m = A.mats.get(key);
  if (!m) { m = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, color: col, emissive: glow || 0x000000 }); A.mats.set(key, m); }
  return m;
}
// coat tint from the mob colour: keep the wolf's own markings, shift hue and darken for hounds
function wolfTint(col) {
  if (col == null) return [0xffffff, 0];
  const r = ((col >> 16) & 255) / 255, g = ((col >> 8) & 255) / 255, b = (col & 255) / 255, mx = Math.max(r, g, b, 1e-3);
  const k = Math.max(0.22, Math.min(1, (0.3 * r + 0.59 * g + 0.11 * b) / 0.42));
  const f = (v) => Math.round(Math.min(1, (0.45 + 0.55 * v / mx) * k) * 255);
  return [(f(r) << 16) | (f(g) << 8) | f(b), k < 0.5 ? 0x2a0800 : 0]; // dark hounds smoulder
}
function wolf(o) {
  const A = wolfAsset(); if (!A) return null;
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const objs = A.W.nodes.map((n, i) => { const b = A.W.joints.includes(i) ? new T.Bone() : new T.Object3D(); b.name = n.n; b.position.fromArray(n.t); b.quaternion.fromArray(n.r); if (n.s) b.scale.fromArray(n.s); return b; });
  A.W.nodes.forEach((n, i) => (n.p < 0 ? body : objs[n.p]).add(objs[i]));
  const sk = new T.Skeleton(A.W.joints.map(i => objs[i]), A.ibm);
  const tn = wolfTint(o.col), lod = new T.LOD(), mat = wolfMat(A, tn[0], o.glow || tn[1]);
  const host = objs[A.lods[0].parent] || body; host.add(lod);
  root.updateMatrixWorld(true);
  const dist = [0, 24, 55];
  A.lods.forEach((L, i) => {
    const m = new T.SkinnedMesh(L.g, mat); m.castShadow = i < 2; m.receiveShadow = false; m.frustumCulled = true;
    lod.addLevel(m, dist[i] * (o.scale || 1), 0.1);
    m.updateMatrixWorld(true); m.bind(sk, m.matrixWorld.clone());
  });
  const mixer = new T.AnimationMixer(root), act = {};
  for (const k in A.clips) act[k] = mixer.clipAction(A.clips[k]);
  for (const k of ['attack', 'death', 'howl']) { act[k].setLoop(T.LoopOnce, 1); act[k].clampWhenFinished = true; }
  act.idle.play(); act.idle.time = Math.random() * 3;
  root.userData.wolf = { mixer, act, cur: 'idle', spd: 0, lp: null, acc: 0, atk: 0, idleT: 0, scale: o.scale || 1 };
  body.userData.rig = {}; root.userData.body = body;
  return root;
}
function wolfGo(W, name, fade) {
  if (W.cur === name) return;
  const a = W.act[name], b = W.act[W.cur];
  a.reset(); a.setEffectiveWeight(1); a.play();
  if (b) a.crossFadeFrom(b, fade, false);
  W.cur = name;
}
function animWolf(m, st, dt) {
  const W = m.userData.wolf, p = m.position;
  if (W.lp) { const v = Math.hypot(p.x - W.lp.x, p.z - W.lp.z) / Math.max(dt, 1e-3); W.spd += (Math.min(v, 25) - W.spd) * Math.min(1, dt * 8); } else W.lp = new T.Vector3();
  W.lp.copy(p);
  const s = W.scale, spd = W.spd / s;
  if (st.dead) { if (W.cur !== 'death') wolfGo(W, 'death', 0.15); }
  else {
    if (W.cur === 'death') { W.act.death.stop(); W.cur = 'none'; wolfGo(W, 'idle', 0.01); }
    const atk = (st.atk || 0) > 0.9; st.atk = Math.max(0, (st.atk || 0) - dt * 3.5);
    if (atk && W.cur !== 'attack') wolfGo(W, 'attack', 0.08);
    if (W.cur === 'attack' && W.act.attack.time < A_LEN(W, 'attack') - 0.05) { /* finish the bite */ }
    else if (st.moving || spd > 0.6) {
      W.idleT = 0;
      const run = spd > 3.2 || (W.cur === 'run' && spd > 2.4);
      wolfGo(W, run ? 'run' : 'walk', 0.22);
      W.act[W.cur].timeScale = Math.max(0.6, Math.min(2.2, run ? spd / 6.2 : spd / 1.7));
    } else if (W.cur !== 'howl' || !W.act.howl.isRunning()) {
      W.idleT += dt;
      if (W.cur === 'idle' && W.idleT > 9 && Math.random() < dt * 0.02) { wolfGo(W, 'howl', 0.3); W.idleT = 0; }
      else if (W.cur !== 'idle' && W.cur !== 'howl' || (W.cur === 'howl' && !W.act.howl.isRunning())) wolfGo(W, 'idle', 0.25);
    }
  }
  // far wolves update less often
  W.acc += dt;
  const far = G.cam && p.distanceToSquared(G.cam.position) > 45 * 45;
  if (!far || W.acc > 0.05) { W.mixer.update(W.acc); W.acc = 0; }
}
const A_LEN = (W, k) => W.act[k].getClip().duration;
function bird(o) {
  const root = new T.Group(), body = new T.Group(); root.add(body); const L = {};
  part(geo.box, o.col, 0, 0, 0, 0.4, 0.35, 0.9, body); part(geo.head, 0x8a4a3a, 0, 0.1, 0.5, 0.28, 0.28, 0.28, body);
  L.wL = limb(body, -0.2, 0.05, 0); part(geo.box, o.col, -0.8, 0, 0, 1.6, 0.06, 0.6, L.wL);
  L.wR = limb(body, 0.2, 0.05, 0); part(geo.box, o.col, 0.8, 0, 0, 1.6, 0.06, 0.6, L.wR);
  body.userData.rig = L; root.userData.body = body; root.userData.fly = true; return root;
}
function wraith(o) {
  const root = new T.Group(), body = new T.Group(); root.add(body); const L = {};
  const m = mat(o.col, { transparent: true, opacity: 0.55, emissive: 0x305060, depthWrite: false });
  const robe = new T.Mesh(geo.cone, m); robe.scale.set(0.6, 2, 0.6); robe.rotation.x = Math.PI; robe.position.y = 1.4; body.add(robe);
  const head = new T.Mesh(geo.head, m); head.position.y = 2.6; head.scale.setScalar(0.6); body.add(head);
  part(geo.box, 0xa0fff0, -0.1, 2.65, 0.25, 0.08, 0.05, 0.05, body, { emissive: 0x80ffe0 }); part(geo.box, 0xa0fff0, 0.1, 2.65, 0.25, 0.08, 0.05, 0.05, body, { emissive: 0x80ffe0 });
  L.armL = limb(body, -0.4, 2.1, 0); const a1 = new T.Mesh(geo.box, m); a1.scale.set(0.15, 0.9, 0.15); a1.position.y = -0.4; L.armL.add(a1);
  L.armR = limb(body, 0.4, 2.1, 0); const a2 = new T.Mesh(geo.box, m); a2.scale.set(0.15, 0.9, 0.15); a2.position.y = -0.4; L.armR.add(a2);
  body.userData.rig = L; root.userData.body = body; root.userData.float = true; return root;
}
function spider(o) {
  const root = new T.Group(), body = new T.Group(); root.add(body); const L = { legs: [] };
  part(geo.head, o.col, 0, 0.7, 0.3, 0.9, 0.6, 0.9, body); part(geo.head, o.col, 0, 0.85, -0.6, 1.4, 1.1, 1.6, body);
  part(geo.box, 0xff4030, -0.15, 0.8, 0.72, 0.08, 0.08, 0.06, body, { emissive: 0xff2010 }); part(geo.box, 0xff4030, 0.15, 0.8, 0.72, 0.08, 0.08, 0.06, body, { emissive: 0xff2010 });
  for (let i = 0; i < 8; i++) { const side = i < 4 ? -1 : 1, k = i % 4; const g = limb(body, side * 0.35, 0.7, 0.5 - k * 0.3); g.rotation.y = side * (0.4 - k * 0.3); g.rotation.z = side * -0.6; part(geo.box, 0x1a1410, side * 0.7, 0, 0, 1.4, 0.08, 0.08, g); L.legs.push(g); }
  body.userData.rig = L; root.userData.body = body; return root;
}
// 0.60: people are the Blender man and woman (js/human.js) once they have loaded; until then, the old box people
const person = (o, info) => {
  const hm = G.humanModel && G.humanModel(o, info);
  if (hm) return hm;
  const m = humanoid(o); m.userData.humanWait = 1; return m;
};
G.makeModel = function (info) {
  let m, h = 2.2;
  if (info.k === 'p') {
    const cc = CLS_COL[info.ty] || CLS_COL.gunslinger, seed = info.i * 7, R = D.RACES[D.raceKey(info.ra)];
    const sold = info.ty === 'usoldier' || info.ty === 'csoldier';
    m = person({ col: cc[0], pants: cc[1], hat: info.ty === 'lamplighter' || info.ty === 'hexer' ? null : cc[2], seed, look: R.look,
      cap: info.ty === 'usoldier' ? 'kepi' : info.ty === 'csoldier' ? 'slouch' : null, belt: sold ? (info.ty === 'usoldier' ? 0x1a1a1a : 0x6a4a2a) : null, goggles: info.ty === 'madsci',
      stock: info.ty === 'csoldier' ? 0x7a5030 : 0x5a3a20,
      weapon: info.ty === 'warden' ? 'shotgun' : info.ty === 'gunslinger' ? 'gun' : info.ty === 'drifter' ? 'knife' : sold ? 'rifle' : info.ty === 'madsci' ? 'coil' : null, lamp: info.ty === 'lamplighter', lampHand: 'R', lampCol: 0x80d0ff, plate: info.ty === 'warden',
      hex: info.ty === 'hexer', kerchief: R.look === 'furcap' ? 0xb08a5a : info.ty === 'drifter' && R.look !== 'mask' ? 0x8a2a20 : null }, info);
    if (m.userData.human) h = m.userData.h;
    if (R.scale !== 1) { m.userData.body.scale.setScalar(R.scale); h *= R.scale; }
  } else if (info.k === 'n') {
    const n = W.NPCS.find(x => x.id === info.ty) || {};
    m = person({ col: n.col || 0x6a5a48, hat: n.look === 'bonnet' || n.look === 'rebozo' || n.look === 'cap' ? undefined : n.hat, seed: info.i * 3, weapon: n.weapon, plate: n.plate, hex: n.hex, cap: n.cap, belt: n.belt, goggles: n.goggles, stock: n.stock, lamp: n.lamp, lampHand: 'R', lampCol: 0x80d0ff, look: n.look, prop: n.prop, pants: n.skirt ? n.col : undefined, skirt: n.skirt, sex: n.sex }, info); m.userData.prop = n.prop;
    if (m.userData.human) h = m.userData.h;
  } else {
    const d = D.MOBS[info.ty] || {};
    if (d.model === 'coyote' || d.model === 'wolf') {
      const cs = d.model === 'coyote' ? 0.8 : 1; // coyotes are about half a wolf's weight
      m = wolf({ col: d.col, glow: d.glow, scale: (info.sc || 1) * cs });
      if (m) { m.userData.body.scale.setScalar(cs); h = 1.35 * cs; } else { m = quad({ col: d.col }); h = 1.3; }
    }
    else if (d.model === 'bird') { m = bird({ col: d.col }); h = 1; }
    else if (d.model === 'wraith') { m = wraith({ col: d.col }); h = 3; }
    else if (d.model === 'spider') { m = spider({ col: d.col }); h = 1.6; }
    else { m = person({ col: d.col, hat: d.hat, kerchief: d.kerchief, undead: d.kind === 'undead', hunch: d.hunch, lamp: d.lamp, lampCol: 0x80ffa0, weapon: d.weapon || (d.ranged ? 'gun' : null), cap: d.cap, belt: d.belt, pants: d.pants, stock: d.stock, seed: info.i, skin: d.kind === 'undead' ? 0x8a9a80 : undefined, look: d.look, sex: d.sex }, info); if (m.userData.human) h = m.userData.h; }
    const s = info.sc || 1; m.scale.setScalar(s); h *= s;
  }
  m.userData.h = h;
  return m;
};
// procedural animation: walking, swinging, casting, dying
G.animate = function (m, st, dt) {
  if (m.userData.wolf) return animWolf(m, st, dt);
  if (m.userData.human && G.humanAnimate) return G.humanAnimate(m, st, dt);
  const body = m.userData.body, L = body.userData.rig; st.ph = (st.ph || 0) + dt * (st.moving ? 9 : 2);
  const sw = st.moving ? Math.sin(st.ph) : 0;
  if (st.dead) { st.dz = Math.min(1, (st.dz || 0) + dt * 3); body.rotation.x = -st.dz * Math.PI / 2; body.position.y = st.dz * 0.3; return; } else { st.dz = 0; body.rotation.x = 0; body.position.y = 0; }
  if (m.userData.fly) { body.position.y = 9 + Math.sin(st.ph * 0.3) * 1.5; const f = Math.sin(st.ph * 2.2) * 0.5; L.wL.rotation.z = f; L.wR.rotation.z = -f; body.rotation.z = -0.3; return; }
  if (m.userData.float) { body.position.y = 0.4 + Math.sin(st.ph * 0.6) * 0.25; }
  st.atk = Math.max(0, (st.atk || 0) - dt * 3.5);
  const atk = Math.sin(Math.min(1, st.atk) * Math.PI);
  if (L.legL) { L.legL.rotation.x = sw * 0.7; L.legR.rotation.x = -sw * 0.7; }
  if (L.legs && L.legs.length === 4) L.legs.forEach((g, i) => g.rotation.x = (i % 2 ? sw : -sw) * 0.8 * (i < 2 ? 1 : -1));
  if (L.legs && L.legs.length === 8) L.legs.forEach((g, i) => g.rotation.x = Math.sin(st.ph * 1.6 + i) * (st.moving ? 0.4 : 0.05));
  if (L.armL) {
    const cast = st.casting ? 1 : 0;
    L.armL.rotation.x = -sw * 0.6 - cast * 1.2 - atk * 0.4;
    L.armR.rotation.x = sw * 0.6 - cast * 1.4 - (st.ranged ? 1.4 * Math.min(1, st.aim || 0) : 0) - atk * 1.6;
    if (st.ranged) st.aim = Math.max(0, (st.aim || 0) - dt * 0.6);
  }
  if (L.head && L.head.rotation) L.head.rotation.x = atk * 0.3;
  if (L.tail) L.tail.rotation.y = Math.sin(st.ph * 0.8) * 0.3;
  body.position.y += Math.abs(sw) * 0.06;
};

// ================= effects =================
const fxList = [];
const tracerMat = new T.LineBasicMaterial({ color: 0xffe0a0, transparent: true });
G.tracer = function (a, b, col) {
  const g = new T.BufferGeometry().setFromPoints([a, b]); const m = tracerMat.clone(); m.color.setHex(col || 0xffe0a0);
  const l = new T.Line(g, m); G.fx.add(l); fxList.push({ o: l, t: 0.09, kind: 'line' });
};
const boltGeo = new T.SphereGeometry(0.3, 8, 6);
G.bolt = function (a, b, col, spd) {
  const m = new T.Mesh(boltGeo, new T.MeshBasicMaterial({ color: col || 0xffe080 })); m.position.copy(a); G.fx.add(m);
  fxList.push({ o: m, a: a.clone(), b: b.clone(), t: 0, dur: Math.max(0.12, a.distanceTo(b) / (spd || 40)), kind: 'bolt' });
};
const ringGeo = new T.RingGeometry(0.85, 1, 40); ringGeo.rotateX(-Math.PI / 2);
const discGeo = new T.CircleGeometry(1, 40); discGeo.rotateX(-Math.PI / 2);
G.ring = function (p, r, col, dur) {
  const m = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.8, depthWrite: false })); m.position.set(p.x, p.y + 0.2, p.z); m.scale.setScalar(0.2);
  G.fx.add(m); fxList.push({ o: m, t: 0, dur: dur || 0.5, r, kind: 'ring' });
};
G.telegraph = function (x, y, z, r, dur) { // boss ground marker: fills up, then goes off
  const grp = new T.Group(); grp.position.set(x, y + 0.15, z);
  const edge = new T.Mesh(ringGeo, new T.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: 0.9, depthWrite: false })); edge.scale.setScalar(r);
  const fill = new T.Mesh(discGeo, new T.MeshBasicMaterial({ color: 0xff5020, transparent: true, opacity: 0.3, depthWrite: false })); fill.scale.setScalar(0.01);
  grp.add(edge, fill); G.fx.add(grp); fxList.push({ o: grp, fill, t: 0, dur, r, kind: 'tele' });
};
G.pool = function (x, y, z, r, dur, map) { // a pool of slag that burns, glows and cools
  const m = new T.Mesh(discGeo, new T.MeshBasicMaterial({ color: 0xff6a20, transparent: true, opacity: 0.75, depthWrite: false })); m.scale.setScalar(r); m.position.set(x, y + 0.12, z);
  G.fx.add(m); fxList.push({ o: m, t: 0, dur, r, map, kind: 'pool' });
};
G.burst = function (p, col, n) {
  const N = n || 14, pos = new Float32Array(N * 3), vel = [];
  for (let i = 0; i < N; i++) { pos.set([p.x, p.y, p.z], i * 3); vel.push(new T.Vector3((Math.random() - 0.5) * 6, Math.random() * 5, (Math.random() - 0.5) * 6)); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3));
  const m = new T.Points(g, new T.PointsMaterial({ color: col || 0xffd080, size: 0.35, transparent: true, depthWrite: false })); G.fx.add(m);
  fxList.push({ o: m, vel, t: 0, dur: 0.7, kind: 'burst' });
};
G.updateFx = function (dt) {
  G.windT.value += dt;
  for (let i = fxList.length - 1; i >= 0; i--) {
    const f = fxList[i]; f.t += dt;
    if (f.kind === 'line') { if (f.t <= 0) { G.fx.remove(f.o); f.o.geometry.dispose(); fxList.splice(i, 1); } else f.o.material.opacity = f.t / 0.09; f.t -= 2 * dt; continue; }
    const k = Math.min(1, f.t / f.dur);
    if (f.kind === 'bolt') f.o.position.lerpVectors(f.a, f.b, k);
    else if (f.kind === 'ring') { f.o.scale.setScalar(0.2 + k * f.r); f.o.material.opacity = 0.8 * (1 - k); }
    else if (f.kind === 'pool') { f.o.visible = !f.map || f.map === G.map; f.o.material.opacity = 0.75 * (1 - k * k) * (0.85 + 0.15 * Math.sin(f.t * 6)); }
    else if (f.kind === 'tele') { f.fill.scale.setScalar(Math.max(0.01, k * f.r)); f.fill.material.opacity = 0.2 + k * 0.3; }
    else if (f.kind === 'burst') { const p = f.o.geometry.attributes.position; for (let j = 0; j < f.vel.length; j++) { f.vel[j].y -= 9 * dt; p.setXYZ(j, p.getX(j) + f.vel[j].x * dt, p.getY(j) + f.vel[j].y * dt, p.getZ(j) + f.vel[j].z * dt); } p.needsUpdate = true; f.o.material.opacity = 1 - k; }
    if (k >= 1) { G.fx.remove(f.o); fxList.splice(i, 1); }
  }
  if (G.dust && G.dust.visible) { const p = G.cam.position; G.dust.position.set(Math.floor(p.x / 120) * 120, 0, Math.floor(p.z / 120) * 120); G.dust.rotation.y += dt * 0.01; }
};
return G;
})();
