// SUNDOWN REACH - 0.72 seasons in the shaders (role 6, rendering). One set of shared uniforms, G.SEASON_U, is spliced
// into three materials so every outdoor surface follows the season and the weather without new textures or lights:
//   the ground (js/gfx.js groundMat, every outdoor terrain): snow on upward-facing ground broken up by a cheap value
//     noise (thinner on roads and in town), browned grass in dry spells, darker ground with a faint sky sheen when wet,
//     and a fresher green with a few blossom flecks in spring;
//   the instanced vegetation (js/gfx.js windMat): grass and brush go straw-coloured when dry, rusty in autumn, grey-brown
//     in winter, with snow on their tops;
//   the Blender trees (js/trees.js): green leaves turn to the climate's autumn colours (each tree its own colour and its
//     own pace), bare branches in winter (leaf clumps fade toward bark grey and draw in a little so twigs show), snow
//     on upward faces; evergreens keep their needles and only darken a touch under snow.
// G.seasonApply(look, map, climate, season) sets where the uniforms are heading and they ease there over about 20 s
// (snapping on a map change, so riding into Minneapolis in January arrives in snow). G.seasonWet(v) sets ground
// wetness from the weather. Colours come from window.SEASON_PALETTE (js/season-palette.js) with defaults here.
// Stone rooms and caverns are untouched (their material is never patched), and indoors every look is zero.
'use strict';
(() => {
const G = (typeof GFX !== 'undefined' ? GFX : null);   // GFX is a script const (never window.GFX)
if (!G || G.SEASON_U) return;   // loaded once (the materials hold the first set of uniforms)
const T = THREE;

// ---------------- the shared uniforms ----------------
const col = () => ({ value: new T.Color(0, 0, 0) });
const SU = {
  sSnow: { value: 0 }, sAutumn: { value: 0 }, sBare: { value: 0 }, sDry: { value: 0 }, sBloom: { value: 0 }, sWet: { value: 0 },
  sGrass: col(), sDryC: col(), sSnowC: col(), sAut0: col(), sAut1: col(), sAut2: col(), sBareC: col(), sBloomC: col(),
};
G.SEASON_U = SU;
const KEYS = ['snow', 'autumn', 'bare', 'dry', 'bloom'], UK = ['sSnow', 'sAutumn', 'sBare', 'sDry', 'sBloom'];
const CK = ['sGrass', 'sDryC', 'sSnowC', 'sAut0', 'sAut1', 'sAut2', 'sBareC', 'sBloomC'];

// ---------------- palette (defaults when js/season-palette.js is missing or leaves a colour out) ----------------
const GRASS = { spring: 0x7ea545, summer: 0x6e8f3c, autumn: 0x8c8a48, winter: 0x7d7656 };
const BASE = { dryGrass: 0xb39a5e, snow: 0xe6ebf0, autumn: [0xc65a28, 0xd8a12e, 0x9e3b24], bare: 0x6e6055, bloom: 0xd8b23c };
const CLIM = {
  desert: { dryGrass: 0xc2a468, autumn: [0xb89a48, 0xc9a54a, 0x9a7a3c], bloom: 0xe8b830 },          // desert marigold gold
  gulf: { autumn: [0xa65a2e, 0xb8783a, 0x8e5a30], snow: 0xdfe4e8, bloom: 0xe0a0b8 },                // cypress rust
  north: { autumn: [0xd0482a, 0xe0a82c, 0xb03222], snow: 0xe8eef4, bloom: 0xa98ad0 },               // maple red, birch gold, pasqueflower
  east: { autumn: [0xcc4a26, 0xe0a030, 0xa8302a], bloom: 0xc9a0d8 },
  mountain: { autumn: [0xd8b03a, 0xc98a30, 0xa8662c], bloom: 0xb6a0d8 },                            // aspen gold
};
const tmpC = new T.Color();
function setC(dst, v, fb) {
  if (v == null) v = fb;
  if (Array.isArray(v)) { const k = v.some(x => x > 1) ? 1 / 255 : 1; dst.setRGB(v[0] * k, v[1] * k, v[2] * k, T.SRGBColorSpace); return; }
  try { tmpC.set(v); dst.copy(tmpC); } catch (e) { dst.set(fb); }
}
// target colours, resolved once per climate and season
const TC = {}; for (const k of CK) TC[k] = new T.Color();
let palKey = '';
function resolvePalette(climate, season) {
  const key = climate + '|' + season + '|' + (window.SEASON_PALETTE ? 1 : 0); if (key === palKey) return; palKey = key;
  const P = (window.SEASON_PALETTE && window.SEASON_PALETTE[climate] && window.SEASON_PALETTE[climate][season]) || {};
  const C = CLIM[climate] || {}, fb = (k) => C[k] != null ? C[k] : BASE[k];
  const aut = Array.isArray(P.autumn) && P.autumn.length ? P.autumn : fb('autumn');
  setC(TC.sGrass, P.grass, GRASS[season] || GRASS.summer);
  setC(TC.sDryC, P.dryGrass, fb('dryGrass'));
  setC(TC.sSnowC, P.snow, fb('snow'));
  setC(TC.sAut0, aut[0], fb('autumn')[0]); setC(TC.sAut1, aut[1 % aut.length], fb('autumn')[1]); setC(TC.sAut2, aut[2 % aut.length], fb('autumn')[2]);
  setC(TC.sBareC, P.bare, fb('bare'));
  setC(TC.sBloomC, P.bloom, fb('bloom'));
}
resolvePalette('east', 'summer'); for (const k of CK) SU[k].value.copy(TC[k]);

// ---------------- easing ----------------
const tgt = { snow: 0, autumn: 0, bare: 0, dry: 0, bloom: 0, lookWet: 0, wxWet: 0 };
const ST = { map: null, climate: null, season: null, tgt, settled: true, last: 0, snapUntil: 0 };
G.seasonState = ST;
const TAU = 20 / 3, WET_UP = 5, WET_DOWN = 15;   // 95 % of the way in about 20 s; rain soaks in fast, dries slower
const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
const cl = (v) => (v > 0 ? (v < 1 ? v : 1) : 0);
function snap() {
  for (let i = 0; i < 5; i++) SU[UK[i]].value = tgt[KEYS[i]];
  SU.sWet.value = Math.max(tgt.lookWet, tgt.wxWet);
  for (const k of CK) SU[k].value.copy(TC[k]);
  ST.settled = true;
}
function step(t) {
  const dt = Math.max(0, (t - ST.last) / 1000); ST.last = t;
  if (ST.settled || dt <= 0) return;
  const k = 1 - Math.exp(-dt / TAU); let far = 0;
  for (let i = 0; i < 5; i++) { const u = SU[UK[i]], d = tgt[KEYS[i]] - u.value; u.value += d * k; if (Math.abs(d * (1 - k)) > 0.002) far = 1; }
  const wt = Math.max(tgt.lookWet, tgt.wxWet);
  SU.sWet.value += (wt - SU.sWet.value) * (1 - Math.exp(-dt / (wt > SU.sWet.value ? WET_UP : WET_DOWN))); if (Math.abs(wt - SU.sWet.value) > 0.002) far = 1;
  for (const c of CK) { const a = SU[c].value, b = TC[c]; a.lerp(b, k); if (Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b) > 0.003) far = 1; }
  if (!far) snap();
}
G.seasonFrame = function () { step(now()); };
// look: { snow, autumn, bare, dry, bloom, wet } each 0..1 (D.seasonLook); climate 'indoor' (or no look) clears everything.
// Called every 0.5 s by js/seasons-ui.js; a new map, going indoors or out, or instant snaps instead of easing.
G.seasonApply = function (look, map, climate, season, instant) {   // instant: snap now (js/seasons-ui.js passes it on a map change)
  const t = now(); step(t);
  const indoor = !look || climate === 'indoor';
  for (const k of KEYS) tgt[k] = indoor ? 0 : cl(+look[k] || 0);
  tgt.lookWet = indoor || G.weatherQ === 'off' ? 0 : cl(+look.wet || 0);   // the look's wet is the weather's: none with Weather Off
  if (indoor) tgt.wxWet = 0;
  if (!indoor) resolvePalette(climate || 'east', season || 'summer');
  const first = ST.map === null, moved = map !== ST.map || !!ST.indoor !== indoor;
  ST.map = map; ST.climate = climate; ST.season = season; ST.indoor = indoor; ST.settled = false;
  if (first || moved || instant) { snap(); ST.snapUntil = t + 1500; }   // a new map arrives already dressed for the season
};
// ground wetness 0..1 from the weather (rain, storm, melting snow); role 12 calls it with the weather's intensity
G.seasonWet = function (v) {
  const t = now(); step(t);
  tgt.wxWet = ST.indoor ? 0 : cl(+v || 0);
  if (t < ST.snapUntil) SU.sWet.value = Math.max(tgt.lookWet, tgt.wxWet); else ST.settled = false;
};
// ease every frame (cheap: a dozen numbers once the target is reached, nothing at all once settled)
if (typeof UI !== 'undefined' && UI && typeof UI.frame === 'function') {
  const prev = UI.frame; UI.frame = function (dt) { prev.call(this, dt); if (!ST.settled) step(now()); };
}

// ---------------- the shader patches ----------------
const DECL = `
uniform float sSnow, sAutumn, sBare, sDry, sBloom, sWet;
uniform vec3 sGrass, sDryC, sSnowC, sAut0, sAut1, sAut2, sBareC, sBloomC;
float sLum(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }
vec3 sHue(vec3 to, float L) { return to * (L / max(sLum(to), 0.02)); }
float sHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
`;
const HASH = `
float sNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(sHash(i), sHash(i + vec2(1.0, 0.0)), f.x), mix(sHash(i + vec2(0.0, 1.0)), sHash(i + vec2(1.0, 1.0)), f.x), f.y); }
`;
const UPV = 'normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)';   // world up in view space, like the lit normal
const INST_HASH = 'sHash((instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xz)';   // one random number per plant or tree, from where it stands

// the ground: after the painted layers are blended (needs the ground's own vGP, vGN, vSplat and gQ)
const GROUND_FS = `
float sWetK = 0.0;
if (sSnow + sDry + sBloom + sWet > 0.002) {
  vec3 c = diffuseColor.rgb; float L = sLum(c);
  float gr = smoothstep(-0.01, 0.04, c.g - max(c.r, c.b));
  float n = sNoise(vGP.xz * 0.31), n2 = 0.5;
  if (gQ > 0.5) { n2 = sNoise(vGP.xz * 1.9 + 17.0); n = n * 0.7 + n2 * 0.3; }
  c = mix(c, sHue(sDryC, L), sDry * gr * (0.65 + 0.3 * n));
  c = mix(c, sHue(sGrass, L * 1.05), sBloom * gr * 0.35);
  if (gQ > 0.5) c = mix(c, sBloomC * (0.45 + L), sBloom * gr * smoothstep(0.74, 0.84, n2) * 0.7);
  float up = smoothstep(0.6, 0.93, vGN.y);
  float sv = sSnow * 1.15 * up - (1.0 - up) * 0.25 - clamp(vSplat.w, 0.0, 1.0) * 0.3;
  float sF = smoothstep(n - 0.07, n + 0.07, sv) * min(sSnow * 25.0, 1.0);
  sWetK = clamp(sWet * (0.7 + 0.6 * n), 0.0, 1.0) * (1.0 - sF);
  c *= 1.0 - 0.3 * sWetK;
  c = mix(c, sSnowC * (0.92 + 0.08 * n), sF);
  diffuseColor.rgb = c;
}`;
// a wet sheen: the sky reflected at grazing angles, added as emission (no new light); high and medium only
const GROUND_SHEEN = `
#if NUM_HEMI_LIGHTS > 0
if (sWetK > 0.001 && gQ > 0.5) { float fr = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); fr *= fr; fr *= fr; totalEmissiveRadiance += hemisphereLights[0].skyColor * (fr * sWetK * 0.14); }
#endif`;
// grass, cane and brush
const WIND_VS = `
#ifdef USE_INSTANCING
vSH = ${INST_HASH};
#else
vSH = 0.5;
#endif`;
const WIND_FS = `
if (sSnow + sAutumn + sBare + sDry > 0.002) {
  vec3 c = diffuseColor.rgb; float L = sLum(c);
  float gr = smoothstep(-0.01, 0.04, c.g - max(c.r, c.b));
  vec3 ac = mix(mix(sAut0, sAut1, step(0.34, vSH)), sAut2, step(0.67, vSH));
  c = mix(c, sHue(sDryC, L), sDry * gr * 0.7);
  c = mix(c, sHue(mix(ac, sDryC, 0.45), L * 1.15), sAutumn * gr * (0.55 + 0.45 * vSH));
  c = mix(c, sHue(sBareC, L), sBare * gr * 0.55);
  c = mix(c, sSnowC, sSnow * smoothstep(0.25, 0.8, dot(normal, ${UPV})) * 0.85);
  diffuseColor.rgb = c;
}`;
// the Blender trees: colours per vertex (cheap), thinning of bare crowns, snow per pixel on the flat facets
const TREE_VS = `
float sBt = 0.0;
#ifdef USE_INSTANCING
{
  float sh = ${INST_HASH};
  float lf = step(0.75, leaf);
  #ifdef S_EVERGREEN
  vColor.rgb *= 1.0 - 0.12 * sSnow * lf;
  #else
  #ifdef S_GOLDLEAF
  vec3 sOwn = vColor.rgb;   // birch and tamarack leaves are modelled gold: green until autumn, then back to their own gold
  vColor.rgb = mix(vColor.rgb, sHue(vec3(0.11, 0.21, 0.04), sLum(sOwn) * 0.26), lf);
  float gr = 1.0;
  vec3 ac = sOwn;
  #else
  float gr = smoothstep(0.0, 0.03, color.g - max(color.r, color.b));
  vec3 ac = mix(mix(sAut0, sAut1, step(0.34, sh)), sAut2, step(0.67, sh));
  #endif
  float at = clamp(sAutumn * 1.6 - fract(sh * 7.31) * 0.6, 0.0, 1.0);
  vColor.rgb = mix(vColor.rgb, ac * (0.8 + 0.4 * fract(sh * 3.7)), lf * gr * at);
  sBt = clamp(sBare * 1.35 - fract(sh * 5.13) * 0.35, 0.0, 1.0) * lf;
  vColor.rgb = mix(vColor.rgb, sBareC * (0.8 + 0.4 * fract(sh * 2.3)), sBt);
  #endif
}
#endif`;
const TREE_THIN = `
transformed.xz *= 1.0 - 0.28 * sBt;`;
const TREE_FS = `
if (sSnow > 0.002) diffuseColor.rgb = mix(diffuseColor.rgb, sSnowC, sSnow * smoothstep(0.35, 0.8, dot(normal, ${UPV})) * 0.9);`;

const after = (src, chunk, add) => src.replace('#include <' + chunk + '>', '#include <' + chunk + '>' + add);
// kind: 'ground' | 'wind' | 'tree' | 'evergreen' | 'goldleaf' (birch, tamarack); call last in a material's onBeforeCompile
G.seasonPatch = function (sh, kind) {
  Object.assign(sh.uniforms, SU);
  if (kind === 'ground') {
    sh.fragmentShader = after(after(after(sh.fragmentShader, 'common', DECL + HASH), 'normal_fragment_maps', GROUND_FS), 'emissivemap_fragment', GROUND_SHEEN);
  } else if (kind === 'wind') {
    sh.vertexShader = 'varying float vSH;\n' + after(after(sh.vertexShader, 'common', DECL), 'morphtarget_vertex', WIND_VS);
    sh.fragmentShader = 'varying float vSH;\n' + after(after(sh.fragmentShader, 'common', DECL), 'normal_fragment_maps', WIND_FS);
  } else if (kind === 'tree' || kind === 'evergreen' || kind === 'goldleaf') {
    sh.vertexShader = (kind === 'evergreen' ? '#define S_EVERGREEN\n' : kind === 'goldleaf' ? '#define S_GOLDLEAF\n' : '') + after(after(after(sh.vertexShader, 'common', DECL), 'morphcolor_vertex', TREE_VS), 'morphtarget_vertex', TREE_THIN);
    sh.fragmentShader = after(after(sh.fragmentShader, 'common', DECL), 'normal_fragment_maps', TREE_FS);
  }
  return sh;
};
// evergreens keep their needles (only snow); everything else turns and drops its leaves
G.SEASON_EVERGREEN = new Set(['longleaf', 'slashpine', 'redpine', 'pitchpine', 'whitepine', 'whitecedar', 'hemlock', 'redcedar', 'liveoak', 'magnolia',
  'fanpalm', 'palmetto', 'saguaro', 'saguaro2', 'saguaro3', 'barrel', 'pricklypear', 'cholla', 'ocotillo']);
})();
