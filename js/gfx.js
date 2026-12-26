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

// ================= Saltlick and the other buildings =================
const WOOD = [0x8a6a48, 0x7a5a3a, 0x9a7a52, 0x6e5034, 0xa08060], ROOF = [0x5a3a28, 0x4a3a30, 0x6a4a30, 0x3e3a36];
function buildTown() {
  const b = new Builder(), glow = new Builder(); const r = D.rng(99);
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
    if (kind === 'tower') {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(x + sx * 1.8, y + 4, z + sz * 1.8, 0.35, 8, 0.35, 0x6a5038);
      b.cyl(x, y + 10, z, 2.6, 4, 0x7a5a3a, 12); b.cyl(x, y + 12.6, z, 0.2, 1.4, 0x4a3a2a, 8, 2.9);
      return;
    }
    if (kind === 'tent') { const g = new T.ConeGeometry(1, 1, 4); b.geo(g, x, y + 1.5, z, w * 0.55, 3, d * 0.75, 0xc8b89a, Math.PI / 4); return; }
    if (kind === 'wagon') {
      b.box(x, y + 1.2, z, w, 0.7, d, 0x6a4a30); b.box(x, y + 2.2, z, w * 0.9, 1.6, d * 0.9, 0xe8dcc0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.geo(new T.CylinderGeometry(0.8, 0.8, 0.15, 10).rotateX(Math.PI / 2), x + sx * w * 0.35, y + 0.8, z + sz * (d / 2 + 0.1), 1, 1, 1, 0x3a2a1a);
      return;
    }
    if (kind === 'headframe') {
      b.box(x - 2, y + h / 2, z, 0.5, h, 0.5, 0x4a3a2a, 0, 0, 0.12); b.box(x + 2, y + h / 2, z, 0.5, h, 0.5, 0x4a3a2a, 0, 0, -0.12);
      b.box(x, y + h, z, 2.2, 0.5, 2, 0x4a3a2a); b.cyl(x, y + h + 0.6, z, 1.2, 0.3, 0x2a2420, 14);
      for (let i = 1; i < 4; i++) b.box(x, y + i * h / 4, z, 4.4 - i * 0.6, 0.3, 0.3, 0x4a3a2a);
      return;
    }
    if (kind === 'ruin') {
      b.box(x - w / 2 + 0.3, y + h * 0.4, z, 0.6, h * 0.8, d, 0x5a524a); b.box(x, y + h * 0.25, z - d / 2 + 0.3, w, h * 0.5, 0.6, 0x5a524a);
      b.box(x + w * 0.2, y + 0.4, z + 1, 1.4, 0.8, 1.2, 0x4a4440, 0.4); return;
    }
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
function buildTownExtras(b, glow, r) {
  // rails, sleepers and telegraph poles
  for (let x = -330; x < 330; x += 2.2) b.box(x, W.zoneHeight(x, 140) + 0.12, 140, 0.5, 0.18, 3.2, 0x4a3a2c);
  for (const rz of [139, 141]) for (let x = -330; x < 330; x += 20) { const y0 = W.zoneHeight(x + 10, rz); b.box(x + 10, y0 + 0.32, rz, 20, 0.16, 0.14, 0x5a5a60); }
  for (let x = -300; x < 300; x += 26) { const y0 = W.zoneHeight(x, 146); b.box(x, y0 + 4, 146, 0.3, 8, 0.3, 0x5a4634); b.box(x, y0 + 7.5, 146, 2.4, 0.2, 0.2, 0x5a4634); }
  // boardwalk along main street, hitching posts, barrels
  for (const sz of [88, 113]) b.box(0, 0.44, sz, 100, 0.25, 2.6, 0x6a5038);
  for (let i = 0; i < 18; i++) { const x = -45 + r() * 95, z = r() < 0.5 ? 92 + r() * 2 : 108 + r() * 2; b.cyl(x, 0.9, z, 0.45, 1.2, 0x6a4a30, 8); }
  // the mine portal against the ridge
  const M = W.MINE_DOOR, my = W.zoneHeight(M.x, M.z);
  b.box(M.x - 3, my + 3, M.z - 2, 0.8, 6, 0.8, 0x4a3a2a); b.box(M.x + 3, my + 3, M.z - 2, 0.8, 6, 0.8, 0x4a3a2a); b.box(M.x, my + 6.2, M.z - 2, 7.6, 0.9, 1, 0x4a3a2a);
  b.box(M.x, my + 3, M.z - 3.6, 5.4, 6, 2, 0x050403);
  for (let k = 0; k < 2; k++) b.box(M.x + (k ? 1.6 : -1.6), my + 0.12, M.z + 6, 0.22, 0.12, 18, 0x5a5a60);
  b.box(M.x + 2.5, my + 0.8, M.z + 8, 1.6, 1.2, 2.4, 0x5a4434);
  // the Scorch cemetery: crosses and stones
  for (let i = 0; i < 70; i++) {
    const x = 182 + r() * 40, z = -18 + r() * 40; if (W.blocked(x, z, 1)) continue; const y = W.zoneHeight(x, z);
    if (r() < 0.6) { b.box(x, y + 0.8, z, 0.18, 1.6, 0.18, 0x4a4038, r() * 0.3); b.box(x, y + 1.2, z, 0.8, 0.16, 0.16, 0x4a4038, r() * 0.3); }
    else b.box(x, y + 0.5, z, 0.9, 1.0, 0.3, 0x6a6662, r() * 0.4);
    b.box(x, y + 0.08, z + 0.9, 0.9, 0.16, 1.7, 0x4a4036);
  }
  for (let x = 180; x <= 225; x += 2.5) for (const zz of [-20, 24]) b.box(x, W.zoneHeight(x, zz) + 0.6, zz, 0.12, 1.2, 0.12, 0x3a3430);
  // Saltlick's own graveyard
  for (let i = 0; i < 14; i++) { const x = -70 + (i % 5) * 3.2, z = 98 + Math.floor(i / 5) * 4; b.box(x, 0.8, z, 0.18, 1.6, 0.18, 0x6a5a48); b.box(x, 1.2, z, 0.8, 0.16, 0.16, 0x6a5a48); }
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
  cb2.cyl(0, 2.2, 0, 0.42, 4.4, 0xffffff, 8, 0.36); cb2.cyl(0.85, 2.2, 0, 0.26, 1.6, 0xffffff, 6, 0.24); cb2.box(0.45, 1.5, 0, 0.9, 0.42, 0.42, 0xffffff);
  cb2.cyl(-0.8, 2.8, 0, 0.24, 1.4, 0xffffff, 6, 0.22); cb2.box(-0.42, 2.2, 0, 0.8, 0.38, 0.38, 0xffffff);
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
  // scrub brush
  const bush = new T.IcosahedronGeometry(1, 0); bush.translate(0, 0.6, 0);
  inst(bush, windMat(0xffffff), place(1400, steep), (o, p, c) => {
    o.position.set(p[0], W.zoneHeight(p[0], p[1]) - 0.2, p[1]); const s = 0.4 + r() * 0.8; o.scale.set(s, s * 0.7, s); o.rotation.set(0, r() * 6.28, 0);
    const sc = W.scorch(p[0], p[1]); c.setRGB(0.5 - sc * 0.2, 0.48 - sc * 0.15, 0.28 - sc * 0.05);
  });
  // rocks
  const rock = new T.DodecahedronGeometry(1, 0);
  inst(rock, new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), place(700), (o, p, c) => {
    o.position.set(p[0], W.zoneHeight(p[0], p[1]) - 0.3, p[1]); const s = 0.5 + r() * r() * 3; o.scale.set(s * (0.8 + r() * 0.6), s * 0.6, s); o.rotation.set(r(), r() * 6.28, r() * 0.4);
    const v = 0.85 + r() * 0.3; c.setRGB(0.62 * v, 0.44 * v, 0.32 * v);
  }, true);
  // dead trees in the Scorch
  const tb = new Builder();
  tb.cyl(0, 2, 0, 0.3, 4, 0xffffff, 6, 0.18); tb.box(0.6, 3.4, 0, 0.16, 2, 0.16, 0xffffff, 0, 0, -0.8); tb.box(-0.5, 3.8, 0.2, 0.14, 1.6, 0.14, 0xffffff, 0, 0.3, 0.9); tb.box(0.1, 4.4, -0.4, 0.1, 1.2, 0.1, 0xffffff, 0, -0.6, 0.2);
  inst(tb.mesh().geometry, new T.MeshLambertMaterial({ color: 0xffffff }), place(160, (x, z) => W.scorch(x, z) > 0.4 || (z < -120 && z > -180)), (o, p, c) => {
    o.position.set(p[0], W.zoneHeight(p[0], p[1]) - 0.1, p[1]); const s = 0.8 + r() * 0.9; o.scale.set(s, s, s); o.rotation.set(0, r() * 6.28, 0); c.setRGB(0.24, 0.21, 0.19);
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
  const b = new Builder(), glow = new Builder(), vent = new Builder();
  buildings(W.BASIN_BUILDINGS, b, glow, G.basin, hf, 168, r, 3, 'basin');
  // rails and telegraph poles
  for (let x = -330; x < 330; x += 2.2) b.box(x, hf(x, 212) + 0.12, 212, 0.5, 0.18, 3.2, 0x3a302a);
  for (const rz of [211, 213]) for (let x = -330; x < 330; x += 20) { const y0 = hf(x + 10, rz); b.box(x + 10, y0 + 0.32, rz, 20, 0.16, 0.14, 0x55555a); }
  for (let x = -300; x < 300; x += 26) { const y0 = hf(x, 218); b.box(x, y0 + 4, 218, 0.3, 8, 0.3, 0x4a3a2c); b.box(x, y0 + 7.5, 218, 2.4, 0.2, 0.2, 0x4a3a2c); }
  for (const sz of [158, 177]) b.box(0, hf(0, sz) + 0.55, sz, 96, 0.25, 2.6, 0x5a4434);
  // the Works door: a timber portal in the ridge
  const M = W.WORKS_DOOR, my = hf(M.x, M.z);
  b.box(M.x - 3.5, my + 3.5, M.z - 2, 0.9, 7, 0.9, 0x3a2e24); b.box(M.x + 3.5, my + 3.5, M.z - 2, 0.9, 7, 0.9, 0x3a2e24); b.box(M.x, my + 7.2, M.z - 2, 8.6, 1, 1.1, 0x3a2e24);
  b.box(M.x, my + 3.5, M.z - 3.6, 6.2, 7, 2, 0x050403); glow.box(M.x, my + 7.9, M.z - 1.3, 2.2, 0.6, 0.12, 0xff8030);
  // graveyard
  const Gv = W.GRAVES.basin;
  for (let i = 0; i < 12; i++) { const x = Gv.x - 8 + (i % 4) * 3.4, z = Gv.z - 8 + Math.floor(i / 4) * 4, y = hf(x, z); b.box(x, y + 0.8, z, 0.18, 1.6, 0.18, 0x4a4038); b.box(x, y + 1.2, z, 0.8, 0.16, 0.16, 0x4a4038); }
  // Ashfall camp: a fire pit and ash idols
  for (let i = 0; i < 5; i++) { const a = i * 1.257, x = -172 + Math.cos(a) * 9, z = 40 + Math.sin(a) * 9, y = hf(x, z); b.box(x, y + 1.6, z, 0.9, 3.2, 0.9, 0x2a2420, a); glow.box(x, y + 3.0, z, 0.3, 0.3, 0.95, 0xff6020, a); }
  vent.cyl(-172, hf(-172, 40) + 0.3, 40, 1.4, 0.6, 0xff7020, 10, 1.0);
  // sulfur vents in the caldera: glowing cones
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.28, d = 4 + r() * 30, x = W.CALDERA.x + Math.cos(a) * d, z = W.CALDERA.z + Math.sin(a) * d, y = hf(x, z);
    b.geo(new T.ConeGeometry(1, 1, 7), x, y + 0.5, z, 1.2 + r(), 1 + r() * 1.5, 1.2 + r(), 0x8a7a30);
    vent.cyl(x, y + 1.3 + r() * 0.5, z, 0.35, 0.25, 0xffd040, 8);
  }
  // spoil heaps and rusted machinery at the Works
  for (let i = 0; i < 10; i++) { const x = 130 + r() * 80, z = -130 + r() * 80; if (W.blocked(x, z, 2, 'basin')) continue; const y = hf(x, z); if (r() < 0.5) b.geo(new T.ConeGeometry(1, 1, 8), x, y + 1.2, z, 3 + r() * 3, 2.4 + r() * 2, 3 + r() * 3, 0x3a3430); else b.box(x, y + 0.7, z, 2.4, 1.4, 1.5, 0x6a3a22, r() * 3); }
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
  inst(new T.DodecahedronGeometry(1, 0), new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), place(800), (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) - 0.3, p[1]); const s = 0.5 + r() * r() * 3.4; o.scale.set(s * (0.8 + r() * 0.6), s * 0.7, s); o.rotation.set(r(), r() * 6.28, r() * 0.4);
    const v = 0.8 + r() * 0.3; c.setRGB(0.34 * v, 0.27 * v, 0.24 * v);
  }, true);
  const tb = new Builder();
  tb.cyl(0, 2, 0, 0.3, 4, 0xffffff, 6, 0.18); tb.box(0.6, 3.4, 0, 0.16, 2, 0.16, 0xffffff, 0, 0, -0.8); tb.box(-0.5, 3.8, 0.2, 0.14, 1.6, 0.14, 0xffffff, 0, 0.3, 0.9);
  inst(tb.mesh().geometry, new T.MeshLambertMaterial({ color: 0xffffff }), place(240, flat), (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.8 + r() * 1.0; o.scale.set(s, s, s); o.rotation.set(0, r() * 6.28, 0); c.setRGB(0.16, 0.14, 0.13);
  }, true);
  const bush = new T.IcosahedronGeometry(1, 0); bush.translate(0, 0.5, 0);
  inst(bush, windMat(0xffffff), place(1000, flat), (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) - 0.2, p[1]); const s = 0.35 + r() * 0.7; o.scale.set(s, s * 0.6, s); o.rotation.set(0, r() * 6.28, 0); c.setRGB(0.42, 0.36, 0.26);
  });
  G.basin.visible = false;
}

// ================= the Hollow Deep =================
function buildDeep() {
  const b = new Builder(), glow = new Builder(), r = D.rng(7);
  const sb = new Builder();
  roomShell(W.DEEP, 'deep', b, glow, r, { floor: [0.22, 0.2, 0.19], wall: [0.3, 0.24, 0.2], crystal: 0x70d8ff, beam: 0x5a4030, sb });
  { const sm = sb.mesh(stoneMat('flagstone', 'redrock')); sm.receiveShadow = true; G.deep.add(sm); }
  // webs in the nest, bones and the ore carts in the Foreman's hall
  for (let i = 0; i < 26; i++) { const x = 64 + r() * 46, z = -102 + r() * 60; b.box(x, 0.05, z, 2 + r() * 3, 0.05, 2 + r() * 3, 0xd0ccc0, r() * 3); }
  for (let i = 0; i < 6; i++) { const x = 60 + r() * 50, z = -200 + r() * 50; b.box(x, 0.6, z, 2.2, 1.2, 1.4, 0x3a3430, r() * 3); }
  // the exit light at the entrance
  glow.box(W.DEEP_EXIT.x, 3, W.DEEP_EXIT.z + 2, 5, 6, 0.3, 0xffe0a0);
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
  const sb = o.sb || b;
  for (const q of rooms) {
    const w = q[2] - q[0], d = q[3] - q[1];
    for (let x = q[0]; x < q[2]; x += 4) for (let z = q[1]; z < q[3]; z += 4) { const v = 0.75 + r() * 0.3; sb.box(x + 2, -0.25 + r() * 0.08, z + 2, 4, 0.5, 4, new T.Color(o.floor[0] * v, o.floor[1] * v, o.floor[2] * v)); }
    // walls where the edge is not shared with another room
    const edge = (x0, z0, x1, z1, nx, nz) => {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 2);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
        if (W.inRooms(map, x + nx * 1.2, z + nz * 1.2)) continue;
        const h = 7 + r() * 3, v = 0.8 + r() * 0.3;
        sb.box(x + nx * 1.2, h / 2 - 0.5, z + nz * 1.2, nx ? 2.4 + r() : len / n + 0.4, h, nz ? 2.4 + r() : len / n + 0.4, new T.Color(o.wall[0] * v, o.wall[1] * v, o.wall[2] * v), r() * 0.2);
        if (r() < 0.12) glow.box(x + nx * 0.2, 1 + r() * 4, z + nz * 0.2, 0.5 + r(), 0.8 + r() * 1.5, 0.5 + r(), o.crystal, r(), r() * 0.5, r() * 0.5);
      }
    };
    edge(q[0], q[1], q[2], q[1], 0, -1); edge(q[0], q[3], q[2], q[3], 0, 1); edge(q[0], q[1], q[0], q[3], -1, 0); edge(q[2], q[1], q[2], q[3], 1, 0);
    // timber supports across corridors and rooms
    if (w < 14 || d < 14) for (let k = 0; k < Math.max(w, d); k += 9) {
      const c = o.beam;
      if (w < d) { const z = q[1] + k; b.box(q[0] + 0.3, 3, z, 0.6, 6, 0.6, c); b.box(q[2] - 0.3, 3, z, 0.6, 6, 0.6, c); b.box((q[0] + q[2]) / 2, 6, z, w, 0.6, 0.7, c); }
      else { const x = q[0] + k; b.box(x, 3, q[1] + 0.3, 0.6, 6, 0.6, c); b.box(x, 3, q[3] - 0.3, 0.6, 6, 0.6, c); b.box(x, 6, (q[1] + q[3]) / 2, 0.7, 0.6, d, c); }
    }
  }
}

// ================= the Brimstone Works =================
function buildWorks() {
  G.works = new T.Group(); G.scene.add(G.works);
  const b = new Builder(), glow = new Builder(), r = D.rng(11);
  const sb = new Builder();
  roomShell(W.WORKS, 'works', b, glow, r, { floor: [0.2, 0.15, 0.13], wall: [0.26, 0.18, 0.14], crystal: 0xff9a30, beam: 0x3a3a40, sb });
  { const sm = sb.mesh(stoneMat('flagstone', 'basalt')); sm.receiveShadow = true; G.works.add(sm); }
  // furnaces along the Furnace Hall: brick stacks with glowing mouths
  for (const f of W.WORKS_FURNACES) {
    const sx = f[0] < 0 ? -1 : 1;
    b.box(f[0] + sx * 2, 3, f[1], 5, 6, 6, 0x4a2a20); b.box(f[0] + sx * 2.5, 8, f[1], 3, 4, 3, 0x3a2420);
    glow.box(f[0] - sx * 0.6, 1.4, f[1], 0.3, 2, 3, 0xffa040);
  }
  // channels of molten slag across the floor
  for (const c of W.WORKS_CHANNELS) glow.box((c[0] + c[2]) / 2, 0.02, (c[1] + c[3]) / 2, c[2] - c[0], 0.06, c[3] - c[1], 0xff6a20);
  // pipes overhead in the gallery and the chapel
  for (let x = 32; x < 70; x += 6) b.box(x, 6.5, -64, 0.8, 0.8, 0.8, 0x5a5a60);
  b.box(50, 6.5, -64, 40, 0.5, 0.5, 0x4a4a50); b.box(50, 6.5, -68, 40, 0.5, 0.5, 0x4a4a50);
  // the Ember Chapel: pews and an altar of brimstone
  for (let z = -60; z > -76; z -= 4) { b.box(83, 0.5, z, 8, 1, 1.2, 0x2a1a14); b.box(99, 0.5, z, 8, 1, 1.2, 0x2a1a14); }
  b.box(91, 1, -92, 8, 2, 3, 0x3a2a22); glow.box(91, 2.2, -92, 5, 0.4, 1.6, 0xffc040);
  for (const s of [-1, 1]) glow.box(91 + s * 6, 3, -94, 0.6, 6, 0.6, 0xff7a20);
  // the Bishop's Sanctum: a ring of glowing stones around the Hellgate
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28, x = 91 + Math.cos(a) * 16, z = -184 + Math.sin(a) * 12; b.box(x, 2, z, 1.6, 4 + r() * 2, 1.6, 0x2a1a1a, a); glow.box(x, 4.6, z, 0.6, 0.6, 0.6, 0xff5020); }
  glow.box(91, 5, -204.5, 12, 10, 0.4, 0xc02010); b.box(91, 10.5, -204, 14, 1, 1, 0x1a0e0a); for (const s of [-1, 1]) b.box(91 + s * 6.6, 5, -204, 1, 11, 1, 0x1a0e0a);
  // the freight elevator light
  glow.box(W.WORKS_EXIT.x, 3, W.WORKS_EXIT.z + 2, 5, 6, 0.3, 0xffd080);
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
