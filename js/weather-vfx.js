// TOMBSTONE: AMERICANA - 0.72 weather particles (role 8): rain, storm, snow and dust around the camera.
// - One InstancedMesh, one draw call. Each particle is a quad with a fixed random seed; its place is worked out in the
//   vertex shader from a few uniforms (camera, wind and fall phases, time), wrapped inside a box that follows the camera.
//   The CPU does no per-particle work: each frame it only moves a handful of uniforms and sets the instance count.
// - Particles stay put in the world while the camera moves (the box wraps around them), so walking through rain looks
//   right. Phases are kept small on the CPU (mod 1000 box lengths) so the shader never loses float precision.
// - Rain and storm: thin streaks along the fall direction, slanted with the wind (storm steeper, longer, heavier).
//   Snow: soft round flakes drifting and swirling. Dust: warm tan motes and long faint streaks blowing sideways.
// - G.weatherQ 'high' (up to 6000), 'low' (2000), 'off' (the mesh leaves the scene). Intensity scales count and opacity.
// - Faded near the camera and at the box edges; hidden indoors (instances, rooms, dungeons, inside a town building) and
//   under the roof and porch of the nearest town building. Dimmer at night, brighter in a lightning flash; fog applies.
// - API: G.weatherHandlers.push((k, i, map) => ...), G.weatherFrames.push((dt, cam) => ...), G.weatherVfxStats(),
//   G.weatherWind { x, z } (m/s, the wind these particles blow with; other modules may read it).
(function () {
'use strict';
const G = GFX, T = THREE, D = WWD, W = WWW;
if (!G || G._weatherVfx) return;   // loaded once (a second copy would add a second mesh and handler)
G.weatherHandlers = G.weatherHandlers || [];
G.weatherFrames = G.weatherFrames || [];

const CAP = { high: 6000, low: 2000, off: 0 };
const MAX = CAP.high;
// family 0 = streaks (rain, storm), 1 = flakes (snow), 2 = dust. share: fraction of the cap at full intensity.
// fall/wind in m/s, len/width/size in metres, box in metres (x, y, z), swirl in metres, streak: share drawn as streaks.
const KINDS = {
  rain:  { fam: 0, share: 0.85, fall: 17, wind: 2.6, len: 0.85, width: 0.018, size: 0.03, box: [46, 30, 46], up: 7, swirl: 0, streak: 1, op: 0.50, col: 0xc4d0dc, col2: 0xd0dcea, near: 1.2, fogMix: 0.3 },
  storm: { fam: 0, share: 1.00, fall: 23, wind: 8.5, len: 1.30, width: 0.024, size: 0.03, box: [46, 32, 46], up: 7, swirl: 0, streak: 1, op: 0.58, col: 0xb8c4d0, col2: 0xc4d2e2, near: 1.4, fogMix: 0.3 },
  snow:  { fam: 1, share: 0.75, fall: 1.3, wind: 0.9, len: 0, width: 0, size: 0.055, box: [36, 22, 36], up: 4, swirl: 0.7, streak: 0, op: 0.85, col: 0xf4f8ff, col2: 0xf4f8ff, near: 0.9, fogMix: 0.2 },
  dust:  { fam: 2, share: 0.80, fall: 0.25, wind: 9.5, len: 2.4, width: 0.05, size: 0.05, box: [56, 16, 56], up: 2, swirl: 0.5, streak: 0.22, op: 0.65, col: 0xa47448, col2: 0xe4c69c, near: 1.0, fogMix: 0.12 }
};

// ---------- the shaders ----------
const VS = `
uniform vec3 uCam; uniform vec3 uCamFrac; uniform vec3 uBox; uniform vec3 uCenter; uniform vec3 uPhase;
uniform float uTime; uniform vec3 uVel; uniform float uLen; uniform float uWidth; uniform float uSize;
uniform float uSwirl; uniform float uPix; uniform float uStreak; uniform float uNear;
uniform vec4 uShieldA; uniform float uShieldAY; uniform vec4 uShieldB; uniform float uShieldBY;
attribute vec4 aSeed;
varying vec2 vUv; varying float vA; varying float vStreak;
#include <fog_pars_vertex>
void main() {
  // speed class in 1/16 steps: 1000 * sf is a whole number, so the phase wrap at 1000 is seamless
  float sf = 0.8 + 0.4 * floor(aSeed.w * 16.0) / 16.0;
  vec3 q = fract(aSeed.xyz + uPhase * sf - uCamFrac);
  vec3 world = uCam + uCenter + (q - 0.5) * uBox;
  // swirl and flutter (snow, dust); time wraps at 100 * 2pi and every frequency is a multiple of 0.01
  float ph = aSeed.w * 40.0;
  world.x += uSwirl * (sin(uTime * 0.7 + ph) + 0.5 * sin(uTime * 1.3 + aSeed.x * 30.0));
  world.z += uSwirl * (cos(uTime * 0.6 + aSeed.y * 35.0) + 0.5 * sin(uTime * 1.1 + aSeed.z * 20.0));
  world.y += uSwirl * 0.35 * sin(uTime * 0.9 + aSeed.z * 25.0);
  // fade at the box edges (hides the wrap) and near the camera (no streak in the face)
  vec3 e3 = abs(q - 0.5) * 2.0; float e = max(max(e3.x, e3.z), e3.y * 0.9);
  float a = 1.0 - smoothstep(0.72, 1.0, e);
  vec3 toP = world - cameraPosition; float dist = length(toP);
  a *= smoothstep(uNear, uNear * 2.5, dist);
  // under the nearest building's roof or porch roof: hidden
  if (world.x > uShieldA.x && world.x < uShieldA.z && world.z > uShieldA.y && world.z < uShieldA.w && world.y < uShieldAY) a = 0.0;
  if (world.x > uShieldB.x && world.x < uShieldB.z && world.z > uShieldB.y && world.z < uShieldB.w && world.y < uShieldBY) a = 0.0;
  float streak = step(fract(aSeed.x * 7.31 + aSeed.z * 3.77 + aSeed.y * 1.93), uStreak - 0.0001);
  vec4 mvPosition;
  if (streak > 0.5) {
    // a thin quad along the motion, turned to face the camera; never thinner than about a pixel (energy kept)
    vec3 axis = normalize(uVel + vec3(0.0, 0.0, 0.0001));
    vec3 side = normalize(cross(axis, toP / max(dist, 0.001)) + vec3(0.00001));
    float w = max(uWidth, dist * uPix * 1.1);
    a *= clamp(sqrt(uWidth / w), 0.3, 1.0);
    vec3 p = world + axis * (position.y - 0.5) * uLen * sf + side * position.x * w * 0.5;
    mvPosition = viewMatrix * vec4(p, 1.0);
  } else {
    // a round sprite in view space; small far flakes keep a minimum size and fade instead
    mvPosition = viewMatrix * vec4(world, 1.0);
    float s = uSize * (0.6 + 0.8 * aSeed.y), px = -mvPosition.z * uPix * 1.4, sz = max(s, px);
    a *= clamp((s / sz) * (s / sz) * 1.5, 0.25, 1.0);
    mvPosition.xy += vec2(position.x, position.y * 2.0 - 1.0) * sz;
  }
  vUv = vec2(position.x, streak > 0.5 ? position.y : position.y * 2.0 - 1.0);
  vA = a; vStreak = streak;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const FS = `
uniform vec3 uColor; uniform vec3 uColor2; uniform float uOpacity;
varying vec2 vUv; varying float vA; varying float vStreak;
#include <fog_pars_fragment>
void main() {
  float a;
  if (vStreak > 0.5) a = (1.0 - abs(vUv.x)) * sin(3.14159 * vUv.y);
  else a = 1.0 - smoothstep(0.15, 1.0, length(vUv));
  a *= vA * uOpacity;
  #ifdef USE_FOG
    #ifdef FOG_EXP2
      a *= 1.0 - 0.75 * (1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth));
    #else
      a *= 1.0 - 0.75 * smoothstep(fogNear, fogFar, vFogDepth);
    #endif
  #endif
  if (a < 0.003) discard;
  gl_FragColor = vec4(mix(uColor, uColor2, vStreak), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

// ---------- state ----------
let mesh = null, geo = null, mat = null, U = null;
let qName = 'high';
const tgt = { k: null, i: 0, map: null };
let curK = null, fade = 0, ci = 0, count = 0, indoorK = 0, indoorHard = false, lastOp = 0, inScene = false;
const P = { fall: 0, wind: 0, len: 0, width: 0, size: 0, swirl: 0, streak: 0, op: 0, near: 1, up: 0, bx: 40, by: 24, bz: 40 };
const phase = { x: 0, y: 0, z: 0 };
let clock = 0, shieldT = 0, windAng = 0, windBase = 0, canvasH = 900;
const fwd = new T.Vector3();
const colA = new T.Color(), colB = new T.Color(), tmpC = new T.Color(), tmpC2 = new T.Color();
G.weatherWind = G.weatherWind || { x: 0, z: 0 };

function build() {
  if (mesh || !G.scene) return !!mesh;
  const base = new T.InstancedBufferGeometry();
  // corners: x in -1..1 (across), y in 0..1 (along a streak; mapped to -1..1 for sprites)
  base.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3));
  base.setIndex([0, 1, 2, 0, 2, 3]);
  const seeds = new Float32Array(MAX * 4);
  let s = 0x2f6b1d3 >>> 0; const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  for (let i = 0; i < MAX * 4; i++) seeds[i] = rnd();
  base.setAttribute('aSeed', new T.InstancedBufferAttribute(seeds, 4));
  base.instanceCount = 0;
  geo = base;
  U = T.UniformsUtils.merge([T.UniformsLib.fog, {
    uCam: { value: new T.Vector3() }, uCamFrac: { value: new T.Vector3() }, uBox: { value: new T.Vector3(40, 24, 40) },
    uCenter: { value: new T.Vector3() }, uPhase: { value: new T.Vector3() }, uTime: { value: 0 }, uVel: { value: new T.Vector3(0, -1, 0) },
    uLen: { value: 1 }, uWidth: { value: 0.02 }, uSize: { value: 0.05 }, uSwirl: { value: 0 }, uPix: { value: 0.002 }, uStreak: { value: 1 },
    uNear: { value: 1 }, uShieldA: { value: new T.Vector4(1, 1, -1, -1) }, uShieldAY: { value: -1e5 }, uShieldB: { value: new T.Vector4(1, 1, -1, -1) }, uShieldBY: { value: -1e5 },
    uColor: { value: new T.Color(1, 1, 1) }, uColor2: { value: new T.Color(1, 1, 1) }, uOpacity: { value: 0 }
  }]);
  mat = new T.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, depthTest: true, fog: true, blending: T.NormalBlending });
  mat.name = 'weatherVfx';
  mesh = new T.Mesh(geo, mat);
  mesh.name = 'weatherVfx'; mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.matrixAutoUpdate = false; mesh.visible = false;
  return true;
}

function quality() {
  let q = G.weatherQ;
  if (!q) { try { q = window.LS && LS.get('sundown.weather'); } catch (e) { q = null; } }
  return CAP[q] != null ? q : 'high';
}
function attach(on) {
  if (!mesh) return;
  if (on && !inScene && G.scene) { G.scene.add(mesh); inScene = true; }
  else if (!on && inScene) { if (mesh.parent) mesh.parent.remove(mesh); inScene = false; mesh.visible = false; geo.instanceCount = 0; count = 0; }
}
function snapParams(def) { P.fall = def.fall; P.wind = def.wind; P.len = def.len; P.width = def.width; P.size = def.size; P.swirl = def.swirl; P.streak = def.streak; P.op = def.op; P.near = def.near; P.up = def.up; P.bx = def.box[0]; P.by = def.box[1]; P.bz = def.box[2]; }
function easeParams(def, f) {
  P.fall += (def.fall - P.fall) * f; P.wind += (def.wind - P.wind) * f; P.len += (def.len - P.len) * f; P.width += (def.width - P.width) * f;
  P.size += (def.size - P.size) * f; P.swirl += (def.swirl - P.swirl) * f; P.op += (def.op - P.op) * f; P.near += (def.near - P.near) * f;
  P.up += (def.up - P.up) * f; P.streak = def.streak;   // box stays: changing it would jump every particle
}
const hash = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };

let roofMap = null, roofMapV = false;
function isIndoorMap(map) {
  const C = window.C;
  if (C && C.me && C.me.inst) return true;
  if (map !== roofMap) { roofMap = map; roofMapV = mapIsIndoor(map); }   // worked out once per map
  return roofMapV;
}
function mapIsIndoor(map) {
  if (!map) return false;
  if (W.ROOMS && W.ROOMS[map]) return true;
  if (D.REGIONS && D.REGIONS[map] && D.REGIONS[map].under) return true;
  if (D.climateOf) { try { if (D.climateOf(map) === 'indoor') return true; } catch (e) { } }
  return false;
}

// ---------- the weather word (every 0.5 s from the glue) ----------
function onWeather(k, i, map) {
  tgt.k = KINDS[k] ? k : null;
  tgt.i = Math.max(0, Math.min(1, +i || 0));
  if (map !== tgt.map) { tgt.map = map; windBase = hash(String(map || '')) * Math.PI * 2; }
  qName = quality();
  if (qName === 'off') { attach(false); return; }
  if (tgt.k && build()) attach(true);
}
G.weatherHandlers.push(onWeather);
// first-use shader hitch: js/seasons-ui.js builds the mesh once a rider is in the world and has three compile it, hidden
(G.weatherPrewarm = G.weatherPrewarm || []).push(() => (build() ? [mesh] : []));

// ---------- under a roof: inside a town building (hidden), near one (its roof and porch shield the particles) ----------
const NOSHIELD = -1e5;
function updateShield(cam, map) {
  const C = window.C, self = C && C.self;
  let inside = false;
  U.uShieldAY.value = NOSHIELD; U.uShieldBY.value = NOSHIELD;
  const list = W.FLOORS && map && W.FLOORS[map];
  if (!list || !list.length) return false;
  if (self && W.insideOf && W.insideOf(map, self.x, self.z)) inside = true;
  if (!inside && W.insideOf && W.insideOf(map, cam.position.x, cam.position.z)) inside = true;
  // the nearest building to the camera within 18 m
  let best = null, bd = 18 * 18;
  for (let n = 0; n < list.length; n++) {
    const B = list[n], dx = Math.max(B.x0 - cam.position.x, 0, cam.position.x - B.x1), dz = Math.max(B.z0 - cam.position.z, 0, cam.position.z - B.z1), d2 = dx * dx + dz * dz;
    if (d2 < bd) { bd = d2; best = B; }
  }
  if (best) {
    U.uShieldA.value.set(best.x0, best.z0, best.x1, best.z1); U.uShieldAY.value = (best.gy || 0) + (best.h || 6) + 0.6;
    if (best.porch && best.kind !== 'shack') { const q = best.porch, hd = (W.HEROIC && W.HEROIC.h) || 1; U.uShieldB.value.set(q.x0, q.z0, q.x1, q.z1); U.uShieldBY.value = (best.floorY || best.gy || 0) + 3.6 * hd; }
  }
  return inside;
}

// ---------- every frame ----------
const STEP = 1000;
function onFrame(dt, cam) {
  dt = Math.min(0.1, Math.max(0, +dt || 0));
  cam = cam || G.cam;
  const q = quality();
  if (q !== qName) qName = q;
  if (qName === 'off' || !cam) { attach(false); return; }
  if (!mesh) { if (!tgt.k || !build()) return; }
  if (!inScene) { if (!tgt.k) return; attach(true); }
  const C = window.C, map = (C && C.me && C.me.map) || tgt.map;
  clock = (clock + dt) % (Math.PI * 200);   // 100 * 2pi
  // kind changes: fade out, switch, fade in; rain <-> storm ease without a fade
  const want = tgt.k;
  const sameFam = want && curK && KINDS[want].fam === KINDS[curK].fam;
  if (want !== curK && !sameFam) {
    fade -= dt / 1.2;
    if (fade <= 0) { fade = 0; curK = want; ci = 0; if (curK) snapParams(KINDS[curK]); }
  } else {
    if (want !== curK) curK = want;
    if (curK) fade = Math.min(1, fade + dt / 1.5);
  }
  if (curK) { easeParams(KINDS[curK], Math.min(1, dt / 3)); const di = tgt.i - ci; ci += Math.sign(di) * Math.min(Math.abs(di), dt * 0.25); }   // a full ramp takes 4 s
  // indoors: an instance, room or dungeon hides at once; a town building fades over a moment
  indoorHard = isIndoorMap(map);
  shieldT -= dt;
  if (shieldT <= 0) { shieldT = 0.2; P.inside = updateShield(cam, map); canvasH = (G.r && G.r.domElement && G.r.domElement.height) || 900; }   // the canvas height too: a DOM read, not every frame
  indoorK += ((indoorHard || P.inside ? 1 : 0) - indoorK) * Math.min(1, dt * 4);
  if (indoorHard) indoorK = 1;
  // how many and how strong
  const def = curK && KINDS[curK];
  const cap = CAP[qName];
  count = def ? Math.min(cap, Math.round(cap * def.share * (0.15 + 0.85 * ci))) : 0;
  const night = Math.max(0, Math.min(1, G.night || 0));
  const op = def ? P.op * (0.45 + 0.55 * ci) * fade * (1 - indoorK) * (1 - 0.35 * night) * (qName === 'low' ? 1.15 : 1) : 0;
  lastOp = op;
  if (count <= 0 || op < 0.002) { mesh.visible = false; geo.instanceCount = 0; return; }
  mesh.visible = true; geo.instanceCount = count;
  // wind: a direction for the map that wanders slowly; storms and dust blow harder
  windAng = windBase + 0.35 * Math.sin(clock * 0.03) + 0.15 * Math.sin(clock * 0.07);
  const ws = P.wind * (0.6 + 0.4 * ci), wx = Math.cos(windAng) * ws, wz = Math.sin(windAng) * ws;
  G.weatherWind.x = wx; G.weatherWind.z = wz;
  const fall = P.fall * (0.85 + 0.15 * ci);
  // phases in box lengths, kept small
  phase.x = (phase.x + dt * wx / P.bx) % STEP; phase.y = (phase.y - dt * fall / P.by) % STEP; phase.z = (phase.z + dt * wz / P.bz) % STEP;
  if (def.fam === 2) phase.y = (phase.y + dt * fall * 0.5 / P.by) % STEP;   // dust barely settles
  const u = U, cp = cam.position;
  // the box sits a little ahead of the camera, toward the rider, so a zoomed-out camera still sees weather around them
  cam.getWorldDirection(fwd); fwd.y = 0; const fl = Math.hypot(fwd.x, fwd.z) || 1;
  const self = C && C.self, rd = self ? Math.hypot(self.x - cp.x, self.z - cp.z) : 10;
  const ahead = Math.min(P.bx * 0.3, rd * 0.7);
  const ox = fwd.x / fl * ahead, oz = fwd.z / fl * ahead;
  u.uBox.value.set(P.bx, P.by, P.bz); u.uCenter.value.set(ox, P.up, oz);
  u.uCam.value.copy(cp);
  const fx = (cp.x + ox) / P.bx, fy = (cp.y + P.up) / P.by, fz = (cp.z + oz) / P.bz;
  u.uCamFrac.value.set(fx - Math.floor(fx), fy - Math.floor(fy), fz - Math.floor(fz));
  u.uPhase.value.set(phase.x, phase.y, phase.z); u.uTime.value = clock;
  u.uVel.value.set(wx, def.fam === 2 ? 0.15 : -fall, wz);
  u.uLen.value = P.len * (def.fam === 0 ? 0.8 + 0.4 * ci : 1); u.uWidth.value = P.width; u.uSize.value = P.size * (qName === 'low' ? 1.2 : 1);
  u.uSwirl.value = P.swirl * (0.7 + 0.6 * ci); u.uStreak.value = P.streak; u.uNear.value = P.near;
  u.uPix.value = 2 * Math.tan((cam.fov || 60) * Math.PI / 360) / Math.max(200, canvasH);
  u.uOpacity.value = Math.min(1, op);
  // colour: the kind's own, a little of the fog's air, by the light there is (a flash brightens it)
  const hemiI = G.hemi ? G.hemi.intensity : 0.9;
  const L = (0.22 + 0.78 * (1 - night)) * Math.max(0.6, Math.min(1.6, 0.75 + 0.25 * hemiI / 0.9));
  const fog = G.scene && G.scene.fog && G.scene.fog.color;
  colA.setHex(KINDS[curK].col); colB.setHex(KINDS[curK].col2);
  if (fog) { tmpC.copy(fog); colA.lerp(tmpC, def.fogMix); colB.lerp(tmpC, def.fogMix); }
  if (def.fam === 1) { tmpC2.setRGB(0.55, 0.62, 0.85); colA.lerp(tmpC2, night * 0.35); colB.copy(colA); }   // snow by moonlight
  u.uColor.value.copy(colA).multiplyScalar(L); u.uColor2.value.copy(colB).multiplyScalar(L);
}
G.weatherFrames.push(onFrame);

// ---------- for the performance test ----------
G.weatherVfxStats = function () {
  const on = !!(mesh && inScene && mesh.visible && geo.instanceCount > 0);
  return { drawCalls: on ? 1 : 0, count: on ? geo.instanceCount : 0, kind: curK, quality: qName, cap: CAP[qName], opacity: on ? lastOp : 0, indoor: indoorK > 0.5, built: !!mesh, inScene };
};
G._weatherVfx = { KINDS, CAP, mesh: () => mesh };
})();
