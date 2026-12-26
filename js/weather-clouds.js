// TOMBSTONE: AMERICANA - 0.72 seasons and weather: the cloud layer (role 18, sky artist).
// One dome over the rider's head, drawn right after the sky, with a cloud deck painted in its fragment shader:
// - Clouds: value-noise fbm on a flat deck seen through the dome (curved toward the horizon like a real deck), scrolled
//   by the wind; no textures. High = 4 octaves with one cheap sample toward the sun for lit edges and dark bellies;
//   low = a single octave and no sun sample. The first octave decides early whether a pixel can hold cloud at all, so
//   open sky and a clear day cost almost nothing; with nothing to draw the dome is simply hidden.
// - Colour: the sky's own uniforms (G.skyMat: top, horizon, sun colour and direction) are shared by reference, night is G.night,
//   so the clouds follow the time of day and whatever role 7 (js/weather-sky.js) does to the sky for weather. The
//   scene's fog colour is shared the same way, and thicker fog melts the deck into the horizon.
// - Weather: each kind has a target (coverage, darkness, softness, flatness, pale, low layer, storm towers, dust haze,
//   wind speed), scaled by intensity; every value eases toward it over about 20 seconds. The first weather after
//   loading, a map change or coming back outdoors snaps instead of drifting.
// - Hidden indoors: in dungeons, raids, rooms and caverns (climate 'indoor', or the sky itself hidden by G.updateSky).
// - Quality: G.weatherQ 'high' (and not the low graphics preset) = full shader; 'low' or the low preset = the single-
//   octave variant (a different program, by a define); 'off' = no clouds at all (no draw call).
// Cost: 1 draw call (a 24x7 half dome), no textures, no lights, no per-frame allocation (all scratch objects made once).
// API: G.weatherHandlers.push((k, i, map) => ...), G.weatherFrames.push((dt, cam) => ...), G.cloudStats().
// Optional hooks it reads if a neighbour provides them: G.weatherWind ({ x, z } wind direction, any length),
// G.flashLevel (0..1, the current lightning flash) - neither is required.
(function () {
'use strict';
const G = GFX, T = THREE, D = WWD;
if (!G || G.cloudStats) return;   // loaded once
const getC = () => (typeof C !== 'undefined' ? C : window.C);

// ---------------- the looks of each weather (at intensity 0 and 1; the value used is lerped by intensity) ----------
// cover: how much of the sky holds cloud; dark: how grey the cloud is; soft: how soft its edges; flat: how even the
// deck is (little light and shade); pale: washed toward pale grey-white; low: a low, milky layer near the ground;
// tower: storm towers along the horizon; haze: ochre dust haze with no distinct clouds; wind: scroll speed.
const LOOKS = {
  clear:  { cover: [0.25, 0.32], dark: [0, 0],       soft: [0.22, 0.28], flat: [0, 0],       pale: [0, 0],       low: [0, 0],     tower: [0, 0],     haze: [0, 0],       wind: [0.8, 1.1] },
  cloudy: { cover: [0.40, 0.70], dark: [0.10, 0.28], soft: [0.35, 0.50], flat: [0.05, 0.25], pale: [0, 0],       low: [0, 0],     tower: [0, 0],     haze: [0, 0],       wind: [1.2, 1.6] },
  rain:   { cover: [0.88, 0.98], dark: [0.40, 0.60], soft: [0.65, 0.80], flat: [0.35, 0.50], pale: [0, 0],       low: [0, 0.1],   tower: [0, 0],     haze: [0, 0],       wind: [1.5, 2.0] },
  storm:  { cover: [0.93, 1.00], dark: [0.65, 0.90], soft: [0.40, 0.50], flat: [0.05, 0.10], pale: [0, 0],       low: [0, 0],     tower: [0.6, 1.0], haze: [0, 0],       wind: [2.6, 3.4] },
  snow:   { cover: [0.86, 0.98], dark: [0.04, 0.10], soft: [0.85, 1.00], flat: [0.80, 0.90], pale: [0.50, 0.70], low: [0, 0.15],  tower: [0, 0],     haze: [0, 0],       wind: [0.6, 0.9] },
  fog:    { cover: [0.80, 0.95], dark: [0.05, 0.12], soft: [1.00, 1.00], flat: [0.85, 0.95], pale: [0.30, 0.40], low: [0.70, 1.0], tower: [0, 0],     haze: [0, 0],       wind: [0.3, 0.4] },
  dust:   { cover: [0.05, 0.02], dark: [0.10, 0.15], soft: [1.00, 1.00], flat: [0.50, 0.50], pale: [0, 0],       low: [0, 0],     tower: [0, 0],     haze: [0.45, 0.90], wind: [2.6, 3.4] },
};
const KEYS = ['cover', 'dark', 'soft', 'flat', 'pale', 'low', 'tower', 'haze', 'wind'];
const TAU = 20 / 3;            // ease time constant: about 95% of the way in 20 seconds
const NK = KEYS.length, COVER = 0, DARK = 1, SOFT = 2, FLAT = 3, PALE = 4, LOW = 5, TOWER = 6, HAZE = 7, WIND = 8;
// typed arrays: easing them every frame writes numbers in place (no boxed numbers to collect)
const cur = new Float64Array(NK), tgt = new Float64Array(NK);
for (let j = 0; j < NK; j++) { cur[j] = LOOKS.clear[KEYS[j]][0]; tgt[j] = cur[j]; }
const st = { kind: 'clear', i: 0, map: null, indoor: false, snap: true, made: false, variant: 0, off: [0, 0], windA: 0.7, time: 0 };
const stats = { drawCalls: 0, visible: false, variant: 'none', cover: 0, kind: 'clear' };

// ---------------- the shader ----------------
const VERT = 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position.z = gl_Position.w; }';
const FRAG = `
uniform vec3 uTop, uHor, uSunCol, uSunDir, uFogCol, uHazeCol;
uniform float uNight;
uniform vec4 uA, uB;   // the eased weather look, packed (written in place each frame)
uniform vec2 uC, uOff, uCam;
#define uCover uA.x
#define uDark uA.y
#define uSoft uA.z
#define uFlat uA.w
#define uPale uB.x
#define uLow uB.y
#define uTower uB.z
#define uHaze uB.w
#define uFogK uC.x
#define uFlash uC.y
varying vec3 vDir;
// hash without sin (period 256 on the lattice, so the wind offset can wrap at 256 without a seam)
float hash(vec2 p){ p = mod(p, 256.0); vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y); }
#if CLOUD_Q > 1
float fbmRest(vec2 q){ return 0.25 * vnoise(q * 2.0 + vec2(17.0, 31.0)) + 0.125 * vnoise(q * 4.0 + vec2(53.0, 7.0)) + 0.0625 * vnoise(q * 8.0 + vec2(91.0, 113.0)); }
#endif
void main(){
  vec3 dir = normalize(vDir);
  // no discard (it can switch off early depth rejection on some GPUs): empty pixels return fully transparent
  if (dir.y < -0.02) { gl_FragColor = vec4(0.0); return; }
  float day = 1.0 - uNight;
  float horiz = 1.0 - smoothstep(0.0, 0.35, dir.y);          // 1 at the horizon, 0 from about 20 degrees up
  // the deck: a flat layer seen through the dome, curved down toward the horizon; a low layer looks closer and bigger
  vec2 uv = dir.xz / (dir.y + 0.09);
  vec2 q = uv * (0.55 - 0.22 * uLow) + uCam + uOff;
  float soft = mix(0.07, 0.30, uSoft);
  float thr = 0.92 - uCover * (0.80 + soft);                  // full cover leaves no holes, however soft the edges
  float n, d = 0.0;
#if CLOUD_Q > 1
  n = 0.5 * vnoise(q);
  // early out: could the finer octaves (0.34 covers all but the rarest peaks of their 0.4375 range) lift it past the threshold?
  if (n + 0.34 > thr) { n += fbmRest(q); d = smoothstep(thr, thr + soft, n); }
#else
  n = 0.575 * vnoise(q * 2.0) + 0.18;                         // one octave (a size between the full shader's first two), matched to its median and spread
  d = smoothstep(thr, thr + soft, n);
#endif
  // storm towers on the horizon: heights from noise around the compass (no seam), a bright rim at their tops
  float rim = 0.0, tw = 0.0;
  if (uTower > 0.01) {
    vec2 az = normalize(dir.xz + vec2(1e-4)) * 3.0;
    float th = vnoise(az + uOff * 0.05) * 0.7 + vnoise(az * 2.3 + vec2(5.0, 9.0)) * 0.3;
    th = th * th * 0.34 * uTower;
    th += (vnoise(az * 9.0 + vec2(3.0, 1.0)) - 0.5) * 0.05 * uTower;   // billowy, cauliflower tops
    tw = (1.0 - smoothstep(th - 0.025, th, dir.y)) * step(0.0, dir.y);
    rim = tw * smoothstep(th - 0.14, th - 0.02, dir.y) * smoothstep(0.03, 0.08, th);
    d = max(d, tw);
  }
  if (d < 0.003 && uHaze < 0.003) { gl_FragColor = vec4(0.0); return; }
  // light and shade
  float shade;
#if CLOUD_Q > 1
  // one cheap sample toward the sun: thinner there means light is coming through (lit edge), thicker means shadow
  vec2 qs = q + normalize(uSunDir.xz + vec2(1e-4)) * 0.18;
  float ns = 0.5 * vnoise(qs) + 0.25 * vnoise(qs * 2.0 + vec2(17.0, 31.0));
  shade = clamp(0.7 + (n - ns - 0.094) * 2.5, 0.0, 1.0);   // 0.094: the mean of the two octaves ns leaves out
#else
  shade = clamp(1.05 - d * 0.45, 0.0, 1.0);
#endif
  shade = mix(shade, 0.75, uFlat);
  float sunUp = clamp(uSunDir.y * 4.0 + 0.35, 0.0, 1.0);
  vec3 amb = mix(uHor, uTop, 0.3) * 0.35 + vec3(0.5) * day;
  vec3 col = amb * (0.55 + 0.45 * shade) + uSunCol * (0.55 * sunUp * shade);
  float fwd = pow(max(dot(dir, uSunDir), 0.0), 6.0);
  col += uSunCol * fwd * (1.0 - d) * 0.9;                     // silver lining on thin edges near the sun
  col += (uSunCol * 0.6 + vec3(0.25) * day) * rim;            // the sunlit tops of the storm towers
  col *= 1.0 - uDark * (0.55 + 0.25 * d);                     // weather grey, heavier in the thick parts
  col = mix(col, vec3(0.78, 0.8, 0.84) * (0.25 + 0.75 * day), uPale);
  // night: dark grey-blue clouds a shade lighter than the night sky (they hide the stars behind them)
  col = mix(col, uHor * 1.6 + vec3(0.012, 0.014, 0.02), uNight * 0.9);
  // fog and the horizon: the deck melts into the haze near the ground; a low milky layer takes the fog colour
  col = mix(col, uFogCol, clamp(horiz * horiz * (0.75 + 0.25 * uFogK) * (1.0 - 0.6 * tw) + uLow * 0.6, 0.0, 1.0));   // storm towers stand dark against the haze
  col += vec3(uFlash * 0.35) * d;                             // lightning lights the cloud from inside
  float a = d * smoothstep(-0.02, 0.06, dir.y) * (1.0 - 0.25 * uLow * (1.0 - horiz));
  // dust: an ochre haze over everything, thickest low down
  if (uHaze > 0.003) {
    float ha = uHaze * (1.0 - 0.55 * smoothstep(0.0, 0.7, dir.y)) * smoothstep(-0.02, 0.04, dir.y);
    vec3 hc = mix(uHazeCol, uFogCol, 0.35) * (0.3 + 0.7 * day) + uSunCol * 0.12 * sunUp;
    col = mix(col, hc, ha / max(a + ha, 1e-3));
    a = a + ha * (1.0 - a);
  }
  gl_FragColor = vec4(col, a);
}`;

let mesh = null, mat = null, U = null, bound = false;
function make() {
  if (st.made || !G.scene) return;
  st.made = true;
  // a half dome (plus a sliver below the horizon) - 24 x 7 segments; the radius does not matter (drawn at the far plane)
  const geo = new T.SphereGeometry(500, 24, 7, 0, Math.PI * 2, 0, Math.PI * 0.53);
  U = {
    uTop: { value: new T.Color(0x3d7fd0) }, uHor: { value: new T.Color(0xe9cfa6) }, uSunCol: { value: new T.Color(0xffeed0) },
    uSunDir: { value: new T.Vector3(0.3, 0.8, 0.4).normalize() }, uNight: { value: 0 }, uFogCol: { value: new T.Color(0xd8b88a) },
    uHazeCol: { value: new T.Color(0xc08a4a) },
    uA: { value: new T.Vector4(cur[COVER], 0, 0.3, 0) }, uB: { value: new T.Vector4() }, uC: { value: new T.Vector2() },
    uOff: { value: new T.Vector2() }, uCam: { value: new T.Vector2() },
  };
  mat = new T.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, defines: { CLOUD_Q: 2 },
    transparent: true, depthWrite: false, depthTest: true, fog: false, side: T.BackSide });
  mesh = new T.Mesh(geo, mat);
  mesh.name = 'weatherClouds'; mesh.frustumCulled = false; mesh.renderOrder = -0.5; mesh.matrixAutoUpdate = false;
  // follow whatever camera draws it (also works if nobody runs the weather frames)
  mesh.onBeforeRender = function (r, s, cam) { this.matrixWorld.setPosition(cam.matrixWorld.elements[12], cam.matrixWorld.elements[13], cam.matrixWorld.elements[14]); };
  G.scene.add(mesh);
  G.cloudMesh = mesh;
  bindSky();
  setVariant();
}
// share the sky's colour uniforms by reference: whatever G.updateSky or role 7 sets, the clouds see it for free
function bindSky() {
  if (bound || !U || !G.skyMat || !G.skyMat.uniforms) return;
  const s = G.skyMat.uniforms;
  // (not the sky's night: js/weather-sky.js dims that one to hide the stars under cloud, which would light these clouds
  // as if by day on a rainy night; uNight follows G.night every frame instead)
  if (s.top) U.uTop = s.top; if (s.hor) U.uHor = s.hor; if (s.sunCol) U.uSunCol = s.sunCol; if (s.sunDir) U.uSunDir = s.sunDir;
  mat.uniforms = U; bound = true; mat.needsUpdate = true;
}

function quality() {
  let q = G.weatherQ;
  if (!q) { try { q = (window.LS && LS.get('sundown.weather')) || 'high'; } catch (e) { q = 'high'; } }
  if (q === 'off') return 0;
  if (q === 'low' || G.presetName === 'low') return 1;
  return 2;
}
function setVariant() {
  const v = quality();
  if (v === st.variant || !mat) return;
  st.variant = v;
  if (v > 0 && mat.defines.CLOUD_Q !== v) { mat.defines.CLOUD_Q = v; mat.needsUpdate = true; }
}

const indoorMemo = { map: null, v: false };
function climateIndoor(map) {
  if (!map) return false;
  if (map === indoorMemo.map) return indoorMemo.v;
  let v = false; try { v = !!(D.climateOf && D.climateOf(map) === 'indoor'); } catch (e) { v = false; }
  indoorMemo.map = map; indoorMemo.v = v; return v;
}
// a steady wind direction per map (a neighbour can override it with G.weatherWind)
function windFor(map) { let h = 2166136261; const s = String(map || ''); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 6283) / 1000; }

function onWeather(k, i, map) {
  make();
  if (!k || k === 'indoor' || climateIndoor(map)) { st.indoor = true; st.snap = true; return; }
  const L = LOOKS[k] || LOOKS.clear, t = Math.max(0, Math.min(1, +i || 0));
  if (map !== st.map) { st.snap = true; st.map = map; st.windA = windFor(map); }
  if (st.indoor) st.snap = true;
  st.indoor = false; st.kind = LOOKS[k] ? k : 'clear'; st.i = t;
  for (let j = 0; j < NK; j++) { const v = L[KEYS[j]]; tgt[j] = v[0] + (v[1] - v[0]) * t; }
  if (st.snap) { cur.set(tgt); st.snap = false; }
}

function onFrame(dt, cam) {
  make();
  if (!mesh) return;
  if (!bound) bindSky();
  dt = Math.min(Math.max(+dt || 0, 0), 0.25);
  setVariant();
  const c = getC(), me = c && c.me;
  const indoor = st.indoor || (me && climateIndoor(me.map)) || (G.sky && !G.sky.visible);
  const a = 1 - Math.exp(-dt / TAU);
  for (let j = 0; j < NK; j++) cur[j] += (tgt[j] - cur[j]) * a;
  const show = !indoor && st.variant > 0 && (cur[COVER] > 0.02 || cur[HAZE] > 0.005 || cur[TOWER] > 0.01);
  mesh.visible = show;
  stats.visible = show; stats.drawCalls = show ? 1 : 0; stats.variant = show ? (st.variant === 2 ? 'high' : 'low') : 'none'; stats.cover = cur[COVER]; stats.kind = st.kind;
  if (!show) return;
  // wind: scroll the deck; wrap at 256 (the noise lattice period) so the numbers stay small without a seam
  let wx = Math.cos(st.windA), wz = Math.sin(st.windA);
  const ww = G.weatherWind; if (ww && (ww.x || ww.z)) { const l = Math.hypot(ww.x || 0, ww.z || 0); wx = (ww.x || 0) / l; wz = (ww.z || 0) / l; }
  const sp = 0.006 * cur[WIND];
  st.off[0] = (st.off[0] + wx * sp * dt) % 256; st.off[1] = (st.off[1] + wz * sp * dt) % 256;
  U.uOff.value.set(st.off[0], st.off[1]);
  // a little parallax with the rider's travel (the deck is far up)
  const cp = (cam && cam.position) || (G.cam && G.cam.position);
  if (cp) U.uCam.value.set((cp.x / 3000) % 256, (cp.z / 3000) % 256);
  U.uA.value.set(cur[COVER], cur[DARK], cur[SOFT], cur[FLAT]);
  U.uB.value.set(cur[PALE], cur[LOW], cur[TOWER], cur[HAZE]);
  const fog = G.scene && G.scene.fog;
  if (fog && fog.color) {
    if (U.uFogCol.value !== fog.color) U.uFogCol.value = fog.color;
    const far = fog.far || (fog.density ? 2 / fog.density : 300);
    U.uC.value.x = Math.max(0, Math.min(1, 1 - (far - 60) / 250));
  }
  U.uNight.value = Math.max(0, Math.min(1, +G.night || 0));
  U.uC.value.y = typeof G.flashLevel === 'number' ? Math.max(0, Math.min(1, G.flashLevel)) : 0;
}

G.weatherHandlers = G.weatherHandlers || [];
G.weatherFrames = G.weatherFrames || [];
G.weatherHandlers.push(onWeather);
G.weatherFrames.push(onFrame);
G.cloudStats = function () { return stats; };
// for tests and tuning: the eased values and the targets (read only)
G.cloudState = function () { const o = (a) => { const r = {}; for (let j = 0; j < NK; j++) r[KEYS[j]] = a[j]; return r; }; return { cur: o(cur), tgt: o(tgt), kind: st.kind, i: st.i, indoor: st.indoor, variant: st.variant, made: st.made }; };
G.CLOUD_LOOKS = LOOKS;
})();
