// TOMBSTONE: AMERICANA - 0.72 weather in the sky (role 7, lighting and atmosphere). Wraps GFX.updateSky: after the day
// cycle has set the sky, fog, sun and hemisphere light for an outdoor map, the weather the server chose for that map
// (handed in through GFX.weatherHandlers as (kind, intensity, map)) moves them:
// - cloud cover greys the sky top and horizon (keeping their own brightness, so a cloudy night stays a night), lowers the
//   sun, softens and greys the hemisphere light and hides the sun disc and the stars;
// - rain and storm darken further and pull the fog in; the rider's lantern glows a little under a storm by day;
// - fog pulls fog near and far in hard, dust tints the horizon, fog and sky ochre and shortens sight, but sight never
//   drops below SIGHT.far (110 yards to full fog: things 60 yards off are still about half clear);
// - snow brightens and cools the light and lifts the light bounced off the ground;
// - by season (D.seasonOf), winter mornings run cooler and paler, summer afternoons warmer, autumn afternoons golden,
//   more so in the north and less on the Gulf and in the desert; snow lying on the ground (D.seasonLook) lifts the
//   ground bounce.
// Every change eases in and out over EASE (20) seconds (a smoothstep from where it stood to the new target); arriving on
// a new map snaps to its weather at once. Indoors and in caverns (the W.ROOMS and REGIONS[m].under branches of
// updateSky) nothing is touched. GFX.weatherFlash(s) is the lightning light: a quick bluish lift of the existing sun and
// hemisphere light, capped for comfort (one bright flash per 4 seconds at most, never more than 3 in 10 seconds, never
// full white, none at all when the weather setting is Off). No lights are added and nothing is allocated per frame.
(function () {
'use strict';
const G = GFX, T = THREE, D = WWD, W = WWW;
if (!G || typeof G.updateSky !== 'function' || G._weatherSky) return;

// ---- tuning: each weather at full strength ----
// g: how far sky colours go toward the weather's tint (0..1); b: sky brightness against its own (x); tb: extra for the
// sky top (x); tg: share of g used on the top; tint: the weather's colour; sun / hemi: light intensity (x); near / far:
// fog distances (x); st: how far the sun's colour goes toward stc; gnd: ground bounce brightness (x); gg: ground bounce
// toward the tint; stars / disc: star and sun-disc visibility (x); lamp: the lantern's glow by day (candela).
const TUNE = {
  clear:  {},
  cloudy: { g: 0.50, b: 0.92, tb: 0.90, tg: 0.95, tint: 0xb9bec4, sun: 0.55, hemi: 0.95, near: 0.90, far: 0.90, st: 0.35, stc: 0xe8ecf0, gnd: 0.90, gg: 0.25, stars: 0.30, disc: 0.35, lamp: 0 },
  rain:   { g: 0.75, b: 0.62, tb: 0.80, tg: 1.00, tint: 0x9aa3ad, sun: 0.32, hemi: 0.78, near: 0.55, far: 0.62, st: 0.50, stc: 0xd8e0ea, gnd: 0.75, gg: 0.30, stars: 0.05, disc: 0.10, lamp: 6 },
  storm:  { g: 0.88, b: 0.42, tb: 0.70, tg: 1.00, tint: 0x7e8a99, sun: 0.18, hemi: 0.62, near: 0.40, far: 0.48, st: 0.60, stc: 0xc8d2e2, gnd: 0.60, gg: 0.35, stars: 0.00, disc: 0.00, lamp: 10 },
  snow:   { g: 0.70, b: 1.12, tb: 1.00, tg: 0.90, tint: 0xdfe8f4, sun: 0.55, hemi: 1.18, near: 0.45, far: 0.55, st: 0.55, stc: 0xe4ecff, gnd: 1.60, gg: 0.80, stars: 0.10, disc: 0.20, lamp: 2 },
  fog:    { g: 0.72, b: 1.00, tb: 0.92, tg: 0.90, tint: 0xc6cacc, sun: 0.55, hemi: 0.95, near: 0.12, far: 0.30, st: 0.40, stc: 0xf0f0ea, gnd: 0.90, gg: 0.30, stars: 0.00, disc: 0.15, lamp: 4 },
  dust:   { g: 0.70, b: 0.88, tb: 0.80, tg: 0.55, tint: 0xd4a060, sun: 0.50, hemi: 0.85, near: 0.15, far: 0.34, st: 0.55, stc: 0xffb878, gnd: 1.00, gg: 0.35, stars: 0.10, disc: 0.30, lamp: 4 },
};
const EASE = 20;                       // seconds for a change to ease fully in or out
const SIGHT = { far: 110, near: 5 };   // weather never pulls fog closer than this (unless the day cycle already did)
// season: how strongly each climate feels it
const CLIMATE_K = { north: 1.3, mountain: 1.15, east: 1.0, gulf: 0.55, desert: 0.7, indoor: 0 };
const SEASON_COL = { coolSun: 0xcfe0ff, coolSky: 0xc8d8ff, warmSun: 0xffcf96, warmSky: 0xf2c48a, goldSun: 0xffc070, snowGnd: 0xdfe6f0 };
// lightning flash
const FLASH = { gap: 4, win: 10, max: 3, hold: 0.05, fall: 0.09, life: 0.7, sun: 2.2, hemi: 0.9, sunCap: 3.4, hemiCap: 1.7, peak: 0.9, nightK: 0.75,
  sunCol: 0xbcd0ff, hemiCol: 0xb4c6ff, skyCol: 0x8a9cc8, sunTint: 0.85, hemiTint: 0.6, skyLift: 0.45 };

// ---- parameter vectors ----
const P = { g: 0, b: 1, tb: 2, tg: 3, tr: 4, tgc: 5, tbc: 6, sun: 7, hemi: 8, near: 9, far: 10, st: 11, sr: 12, sgc: 13, sbc: 14, gnd: 15, gg: 16, stars: 17, disc: 18, lamp: 19 };
const N = 20;
const lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
const tmp = new T.Color();
function vec(def) {
  const v = new Float32Array(N);
  v[P.g] = def.g || 0; v[P.b] = def.b == null ? 1 : def.b; v[P.tb] = def.tb == null ? 1 : def.tb; v[P.tg] = def.tg == null ? 1 : def.tg;
  tmp.setHex(def.tint == null ? 0xffffff : def.tint); let l = lum(tmp) || 1; v[P.tr] = tmp.r / l; v[P.tgc] = tmp.g / l; v[P.tbc] = tmp.b / l;
  v[P.sun] = def.sun == null ? 1 : def.sun; v[P.hemi] = def.hemi == null ? 1 : def.hemi; v[P.near] = def.near == null ? 1 : def.near; v[P.far] = def.far == null ? 1 : def.far;
  v[P.st] = def.st || 0; tmp.setHex(def.stc == null ? 0xffffff : def.stc); l = lum(tmp) || 1; v[P.sr] = tmp.r / l; v[P.sgc] = tmp.g / l; v[P.sbc] = tmp.b / l;
  v[P.gnd] = def.gnd == null ? 1 : def.gnd; v[P.gg] = def.gg || 0; v[P.stars] = def.stars == null ? 1 : def.stars; v[P.disc] = def.disc == null ? 1 : def.disc; v[P.lamp] = def.lamp || 0;
  return v;
}
const KV = {}; for (const k in TUNE) KV[k] = vec(TUNE[k]);
const CLEAR = KV.clear;
const cur = Float32Array.from(CLEAR), from = Float32Array.from(CLEAR), to = Float32Array.from(CLEAR);
let prog = 1;                           // 0..1 through the current ease
// season scalars (eased the same way, but they change only at season edges)
const sea = { cool: 0, warm: 0, gold: 0, snow: 0, tCool: 0, tWarm: 0, tGold: 0, tSnow: 0, season: '', climate: '', next: 0 };

// ---- state from the weather handler ----
const st = { k: 'clear', i: 0, map: null, seeded: false, q: null, outdoor: false, map2: null, err: 0 };
function strength(k, i) { if (k === 'clear' || !KV[k]) return 0; i = Math.max(0, Math.min(1, i == null || isNaN(+i) ? 0.6 : +i)); return 0.35 + 0.65 * i; }
function retarget(snap) {
  const off = G.weatherQ === 'off';
  const k = off || !KV[st.k] ? 'clear' : st.k, s = strength(k, st.i), kv = KV[k];
  for (let n = 0; n < N; n++) { from[n] = cur[n]; to[n] = CLEAR[n] + (kv[n] - CLEAR[n]) * s; }
  // a tint channel whose weather is not showing yet should start from the new tint, not from white, so colours never
  // pass through an odd hue on the way in
  if (from[P.g] < 0.02) { from[P.tr] = to[P.tr]; from[P.tgc] = to[P.tgc]; from[P.tbc] = to[P.tbc]; }
  if (from[P.st] < 0.02) { from[P.sr] = to[P.sr]; from[P.sgc] = to[P.sgc]; from[P.sbc] = to[P.sbc]; }
  prog = 0; st.q = G.weatherQ;
  if (snap) { for (let n = 0; n < N; n++) cur[n] = from[n] = to[n]; prog = 1; }
}
// (k, i, map, instant): role 12 passes instant when the rider has just arrived on a map or gone in or out of doors
function onWeather(k, i, map, instant) {
  k = KV[k] ? k : 'clear'; i = i == null || isNaN(+i) ? 0.6 : Math.max(0, Math.min(1, +i));
  const newMap = map !== st.map, snap = !st.seeded || newMap || !!instant;
  const changed = k !== st.k || Math.abs(i - st.i) > 0.05;
  st.map = map; st.seeded = true;
  if (!changed && !snap) return;
  st.k = k; st.i = i;
  retarget(snap);
  if (snap) seasonTick(map, WS.clock || 0, true);
}
G.weatherHandlers = G.weatherHandlers || [];
G.weatherHandlers.push(onWeather);

// ---- season ----
function bell(x, c, w) { const d = (x - c) / w; return Math.exp(-d * d); }
function seasonTick(map, now, snap) {
  sea.next = now + 4;
  let season = 'summer', t = 0.5;
  const ms = D.now ? D.now() : Date.now();
  try { const ph = D.seasonPhase ? D.seasonPhase(ms) : null; if (ph && ph.season) { season = ph.season; t = +ph.t || 0; } else if (D.seasonOf) season = D.seasonOf(ms) || season; } catch (e) { }
  let climate = 'desert'; try { if (D.climateOf) climate = D.climateOf(map) || 'desert'; } catch (e) { }
  const k = CLIMATE_K[climate] == null ? 1 : CLIMATE_K[climate];
  let cool = 0, warm = 0, gold = 0;
  if (season === 'winter') cool = 1; else if (season === 'autumn') { gold = 1; if (t > 0.75) cool = (t - 0.75) * 2; if (t < 0.2) warm = (0.2 - t) * 2.5; }
  else if (season === 'summer') warm = 1; else if (season === 'spring') { if (t < 0.25) cool = (0.25 - t) * 2; if (t > 0.8) warm = (t - 0.8) * 2.5; }
  let snow = 0; try { if (D.seasonLook) { const lk = D.seasonLook(map, ms); snow = (lk && lk.snow) || 0; } } catch (e) { }
  sea.tCool = cool * k; sea.tWarm = warm * k; sea.tGold = gold * k; sea.tSnow = climate === 'indoor' ? 0 : snow;
  sea.season = season; sea.climate = climate;
  if (snap) { sea.cool = sea.tCool; sea.warm = sea.tWarm; sea.gold = sea.tGold; sea.snow = sea.tSnow; }
}

// ---- colour helpers (no allocation) ----
const cT = new T.Color(), cA = new T.Color(), cB = new T.Color(), cC = new T.Color(), cD = new T.Color(), cE = new T.Color(), cF = new T.Color(), cG = new T.Color(), cH = new T.Color(), cI = new T.Color();
cA.setHex(SEASON_COL.coolSun); cB.setHex(SEASON_COL.coolSky); cC.setHex(SEASON_COL.warmSun); cD.setHex(SEASON_COL.warmSky); cE.setHex(SEASON_COL.goldSun);
cF.setHex(FLASH.sunCol); cG.setHex(FLASH.hemiCol); cH.setHex(FLASH.skyCol); cI.setHex(SEASON_COL.snowGnd);
const norm = (c, out) => { const l = lum(c) || 1; out.r = c.r / l; out.g = c.g / l; out.b = c.b / l; return out; };
const nCoolSky = norm(cB, new T.Color()), nWarmSky = norm(cD, new T.Color()), nSnowGnd = norm(cI, new T.Color());
const clamp1 = (c) => { if (c.r > 1) c.r = 1; if (c.g > 1) c.g = 1; if (c.b > 1) c.b = 1; return c; };
// move c toward the tint (r, g, b: luminance 1) at c's own brightness times bright, by amt
function tintKeep(c, r, g, b, amt, bright) {
  if (amt <= 0 && bright === 1) return c;
  const l = lum(c) * bright;
  c.r += (r * l - c.r) * amt; c.g += (g * l - c.g) * amt; c.b += (b * l - c.b) * amt;
  if (amt <= 0) { c.r = c.r * bright; c.g = c.g * bright; c.b = c.b * bright; }
  return clamp1(c);
}

// ---- lightning ----
const hist = [-1e9, -1e9, -1e9];         // the last three flash times (seconds)
let hi = 0, fAge = 1e9, fS = 0;
G.flashLevel = 0;
const WS = { TUNE, EASE, SIGHT, CLIMATE_K, FLASH, now: null, hist, st, sea, cur, to };
const nowS = () => (WS.now ? WS.now() : (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now()) / 1000);
G.weatherFlash = function (s) {
  if (G.weatherQ === 'off' || !st.outdoor) return false;
  s = +s; if (!(s > 0)) return false;
  const now = nowS();
  const last = hist[(hi + 2) % 3];
  if (now - last < FLASH.gap) return false;                                   // one bright flash per 4 seconds
  let n = 0; for (let j = 0; j < 3; j++) if (now - hist[j] < FLASH.win) n++;
  if (n >= FLASH.max) return false;                                           // and never more than 3 in 10 seconds
  hist[hi] = now; hi = (hi + 1) % 3;
  const scale = typeof G.weatherFlashScale === 'number' ? Math.max(0, Math.min(1, G.weatherFlashScale)) : 1;
  fS = Math.min(1, s) * FLASH.peak * scale; fAge = 0;                          // never the full strength: no white-out
  return fS > 0;
};
function flashEnv() { if (fAge >= FLASH.life) return 0; return fAge < FLASH.hold ? 1 : Math.exp(-(fAge - FLASH.hold) / FLASH.fall); }

// ---- the wrap ----
const base = G.updateSky;
G.updateSky = function (dt, focus, map, haunt) {
  base.call(this, dt, focus, map, haunt);
  try { after(dt > 0 ? Math.min(dt, 0.5) : 0, map); } catch (e) { if (st.err++ < 3) console.warn('weather sky', e); }
};
G._weatherSky = true;

function after(dt, map) {
  if (!G.sun || !G.hemi || !G.skyMat || !G.scene || !G.scene.fog) return;
  if (G.weatherQ !== st.q) retarget(false);
  // ease
  if (prog < 1) { prog = Math.min(1, prog + dt / EASE); const e = prog * prog * (3 - 2 * prog); for (let n = 0; n < N; n++) cur[n] = from[n] + (to[n] - from[n]) * e; }
  const tick = WS.clock = (WS.clock || 0) + dt;
  if (map !== st.map2 || tick >= sea.next) { const snap = map !== st.map2; st.map2 = map; seasonTick(map, tick, snap); }
  const ks = Math.min(1, dt * 3 / EASE);   // season scalars: a slow exponential ease (about 20 s)
  sea.cool += (sea.tCool - sea.cool) * ks; sea.warm += (sea.tWarm - sea.warm) * ks; sea.gold += (sea.tGold - sea.gold) * ks; sea.snow += (sea.tSnow - sea.snow) * ks;
  fAge += dt;
  // indoors and caverns: untouched
  const UND = D.REGIONS && D.REGIONS[map] && D.REGIONS[map].under;
  if ((W.ROOMS && W.ROOMS[map]) || UND) { st.outdoor = false; G.flashLevel = 0; return; }
  st.outdoor = true;
  const night = G.night || 0, day = 1 - night, U = G.skyMat.uniforms, top = U.top.value, hor = U.hor.value, fog = G.scene.fog;
  const t = G.dayT || 0;
  // weather on the sky colours
  const g = cur[P.g];
  if (g > 0.001 || cur[P.b] !== 1) {
    tintKeep(hor, cur[P.tr], cur[P.tgc], cur[P.tbc], g, cur[P.b]);
    tintKeep(top, cur[P.tr], cur[P.tgc], cur[P.tbc], g * cur[P.tg], cur[P.b] * cur[P.tb]);
  }
  // season on the sky: cool winter mornings, warm summer afternoons
  const cool = sea.cool * (0.35 + 0.65 * bell(t, 0.31, 0.09)), warm = sea.warm * (0.3 + 0.7 * bell(t, 0.6, 0.1)), gold = sea.gold * bell(t, 0.66, 0.07);
  if (cool > 0.001) tintKeep(hor, nCoolSky.r, nCoolSky.g, nCoolSky.b, 0.12 * cool, 1);
  if (warm > 0.001) tintKeep(hor, nWarmSky.r, nWarmSky.g, nWarmSky.b, 0.14 * warm, 1);
  U.night.value *= cur[P.stars];
  U.sunCol.value.multiplyScalar(cur[P.disc]);
  fog.color.copy(hor);
  // fog distance: pulled in, but never below the sight floor (unless the day cycle already sat closer)
  const n0 = fog.near, f0 = fog.far;
  let near = n0 * cur[P.near], far = f0 * cur[P.far];
  const fMin = Math.min(f0, SIGHT.far), nMin = Math.min(n0, SIGHT.near);
  if (far < fMin) far = fMin; if (near < nMin) near = nMin; if (near > far - 20) near = Math.max(0, far - 20);
  fog.near = near; fog.far = far;
  // light
  G.sun.intensity *= cur[P.sun] * (1 - 0.06 * cool);
  G.hemi.intensity *= cur[P.hemi];
  tintKeep(G.sun.color, cur[P.sr], cur[P.sgc], cur[P.sbc], cur[P.st], 1);
  if (cool > 0.001) G.sun.color.lerp(cA, 0.28 * cool * day);
  if (warm > 0.001) G.sun.color.lerp(cC, 0.22 * warm * day);
  if (gold > 0.001) G.sun.color.lerp(cE, 0.15 * gold * day);
  tintKeep(G.hemi.color, cur[P.tr], cur[P.tgc], cur[P.tbc], g * 0.8, 1);
  if (cool > 0.001) G.hemi.color.lerp(cB, 0.15 * cool * day);
  if (warm > 0.001) G.hemi.color.lerp(cD, 0.08 * warm * day);
  tintKeep(G.hemi.groundColor, cur[P.tr], cur[P.tgc], cur[P.tbc], g * cur[P.gg], cur[P.gnd]);
  if (sea.snow > 0.01) tintKeep(G.hemi.groundColor, nSnowGnd.r, nSnowGnd.g, nSnowGnd.b, 0.6 * sea.snow, 1 + 0.8 * sea.snow);
  if (G.lamp && cur[P.lamp] > 0) { const l = cur[P.lamp] * day; if (G.lamp.intensity < l) G.lamp.intensity = l; }
  // lightning
  const env = flashEnv();
  G.flashLevel = env > 0.002 && fS > 0 ? Math.min(1, fS * env) : 0;   // the flash now, 0..1 (js/weather-clouds.js lights the clouds by it)
  if (env > 0.002 && fS > 0) {
    const a = fS * env * (1 - night * (1 - FLASH.nightK));
    G.sun.intensity = Math.max(G.sun.intensity, Math.min(FLASH.sunCap, G.sun.intensity + FLASH.sun * a));     // capped: never a white-out
    G.hemi.intensity = Math.max(G.hemi.intensity, Math.min(FLASH.hemiCap, G.hemi.intensity + FLASH.hemi * a));
    G.sun.color.lerp(cF, FLASH.sunTint * a); G.hemi.color.lerp(cG, FLASH.hemiTint * a);
    top.lerp(cH, FLASH.skyLift * a); hor.lerp(cH, FLASH.skyLift * a * 0.8);
  }
}

// for tests and tuning
WS.state = () => ({ k: st.k, i: st.i, map: st.map, prog, outdoor: st.outdoor, season: sea.season, climate: sea.climate, cool: sea.cool, warm: sea.warm, flash: flashEnv() * fS });
WS.P = P;
G.weatherSky = WS;
})();
