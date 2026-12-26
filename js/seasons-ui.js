// TOMBSTONE: AMERICANA - 0.72 seasons and weather in the page: the glue (role 12, docs/SEASONS.md "Role 12 runs the show").
// Every half second it reads where the rider is, the season, that place's look and the server's weather, and tells every
// season and weather module (shaders, sky, clouds, rain and snow, lightning, sound, ambience, ground scatter). Every frame
// it runs the modules' frame functions. It also owns the Weather setting (High / Low / Off, kept in this browser), the
// small weather badge on the minimap's rim and the season line in the calendar (comma key).
// Every neighbour is optional: a missing module or one that throws never stops the others or the game.
(function () {
'use strict';
const U = UI, G = GFX;
const D = (typeof WWD !== 'undefined' && WWD) || window.WWD || {};
const S = () => (typeof SFX !== 'undefined' ? SFX : null);   // SFX is a script const, never window.SFX
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ls = { get: (k) => (window.LS ? LS.get(k) : null), set: (k, v) => { if (window.LS) LS.set(k, v); } };
const QS = ['high', 'low', 'off'], KEY = 'sundown.weather';
const SEASON_N = { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const ICON_FALLBACK = { clear: '☀', cloudy: '☁', rain: '🌧', storm: '⛈', snow: '❄', fog: '🌫', dust: '🌪' };
const NOON_WEATHER = { k: 'clear', i: 0, left: 0 };

// ---------- the shared arrays every module pushes into ----------
G.weatherHandlers = G.weatherHandlers || [];
G.weatherFrames = G.weatherFrames || [];

// ---------- one bad module never stops the rest ----------
const warned = new Set(), frameErr = new Map();
function warn(tag, e) { if (warned.has(tag)) return; warned.add(tag); try { console.warn('[seasons-ui] ' + tag + ' failed: ' + (e && e.message || e)); } catch (x) { } }
function call(tag, fn, a, b, c, d, e) { try { return fn(a, b, c, d, e); } catch (err) { warn(tag, err); } }
const fnName = (f, i) => (f && f.name) || ('#' + i);

// ---------- the Weather setting ----------
const chosen = () => QS.includes(ls.get(KEY));
function defaultQ() { const p = G.presetName || ls.get('sundown.preset'); return p === 'low' ? 'low' : 'high'; }
G.weatherQ = chosen() ? ls.get(KEY) : defaultQ();
G.setWeatherQ = function (q) {
  if (!QS.includes(q)) q = 'high';
  G.weatherQ = q; ls.set(KEY, q);
  // send the current weather again at once, as the new quality; every module snaps to it (no 20-second ease), so the
  // change shows the moment it is made
  if (st.started) { st.key = ''; tick(0, true, true); }
  return q;
};
// a rider who never picked a Weather setting follows the graphics preset (Low graphics, Low weather)
if (typeof G.setPreset === 'function' && !G.setPreset._wx) {
  const basePreset = G.setPreset;
  G.setPreset = function (name) {
    const r = basePreset.apply(this, arguments);
    if (!chosen()) {
      const q = name === 'low' ? 'low' : 'high';
      if (q !== G.weatherQ) { G.weatherQ = q; if (st.started) { st.key = ''; tick(0, true, true); } }
      if (U.weatherRowSync) call('U.weatherRowSync', U.weatherRowSync);   // the Settings window shows the new value
    }
    return r;
  };
  G.setPreset._wx = 1;
}
// photosensitivity: "Reduce flashing" (Settings, Video) lights lightning far more gently. js/weather-sky.js scales every
// flash by G.weatherFlashScale, on top of its own caps (one bright flash per 4 s, at most 3 in 10 s, never white).
const FLASH_KEY = 'sundown.wxflash', FLASH_SOFT = 0.35;
G.reduceFlash = () => ls.get(FLASH_KEY) === '1';
G.weatherFlashScale = G.reduceFlash() ? FLASH_SOFT : 1;
G.setReduceFlash = function (on) { on = !!on; ls.set(FLASH_KEY, on ? '1' : '0'); G.weatherFlashScale = on ? FLASH_SOFT : 1; return on; };

// ---------- the state of the show (one object, reused) ----------
const st = {
  started: false, map: null, inst: 0, climate: null, season: null, look: null, indoor: true,
  k: 'clear', i: 0, left: 0, at: 0,    // what the sky does now (as sent: 'clear' indoors and when the setting is Off)
  rawK: 'clear', rawI: 0,              // what the server says outside, whatever the setting
  wet: 0, key: '', sfxT: 0, badgeKey: '', roof: false,
};
G.weatherState = st;   // read-only for other modules and the page tests

const nowMs = () => (D.now ? D.now() : Date.now());
function climateOf(map) {
  if (D.climateOf) { const c = call('D.climateOf', D.climateOf, map); if (c) return c; }
  const Wd = window.WWW;
  if (Wd && Wd.ROOMS && Wd.ROOMS[map]) return 'indoor';
  if (D.REGIONS && D.REGIONS[map] && D.REGIONS[map].under) return 'indoor';
  return 'desert';
}
function weatherOf(map) {
  const w = D.weatherNow ? call('D.weatherNow', D.weatherNow, map) : D.weatherAt ? call('D.weatherAt', D.weatherAt, map, nowMs()) : null;
  if (!w) return NOON_WEATHER;
  if (Array.isArray(w)) return { k: w[0] || 'clear', i: +w[1] || 0, left: +w[2] || 0 };
  return { k: w.k || 'clear', i: +w.i || 0, left: +w.left || 0 };
}
// how wet the ground is from the weather (the season look may add its own); it dries over a few minutes after rain
function wetFrom(k, i) { return k === 'storm' ? 0.6 + 0.4 * i : k === 'rain' ? 0.45 + 0.45 * i : k === 'fog' ? 0.2 : k === 'snow' ? 0.1 : 0; }

// ---------- the half-second tick ----------
// force: send everything again now; snap: and have every module jump to it (a setting changed)
function tick(dt, force, snap) {
  const Cc = window.C, me = Cc && Cc.me; if (!me || !me.map) return;   // no rider in the world yet (title screen): nothing
  const map = me.map, climate = climateOf(map), indoor = climate === 'indoor' || !!me.inst;
  // a new map comes with a loading screen: apply at once, no easing. Going in or out of an instance on the same map
  // (the Bullring stands on the Reach) is told at once too, but the sky, the ground's wetness and the season colours ease
  // across, so the change is never a jump in front of the rider.
  const newMap = map !== st.map, moved = newMap || indoor !== st.indoor;
  const ms = nowMs();
  const season = D.seasonOf ? (call('D.seasonOf', D.seasonOf, ms) || st.season || 'summer') : (st.season || 'summer');
  const look = D.seasonLook ? call('D.seasonLook', D.seasonLook, map, ms) : null;
  const w = indoor ? NOON_WEATHER : weatherOf(map);
  const q = G.weatherQ, off = q === 'off';
  st.started = true; st.map = map; st.inst = me.inst || 0; st.climate = climate; st.indoor = indoor; st.season = season; st.look = look;
  // an instance out under the sky (the Bullring): the core keeps it clear, and the badge says so rather than "indoors"
  st.instOut = !!me.inst && climate !== 'indoor';
  st.rawK = w.k; st.rawI = w.i; st.left = w.left; st.at = ms;
  st.k = indoor || off ? 'clear' : w.k; st.i = indoor || off ? 0 : w.i;

  // season colours (they stay when the Weather setting is Off)
  if (look && G.seasonApply) call('G.seasonApply', G.seasonApply, look, map, climate, season, newMap);
  // the ground's wetness
  const want = indoor || off ? 0 : Math.max(look && +look.wet || 0, wetFrom(st.k, st.i));
  st.wet = newMap || force ? want : Math.max(want, st.wet - (dt || 0) / 240);
  if (G.seasonWet) call('G.seasonWet', G.seasonWet, st.wet);

  // the weather itself: every handler hears about a change (and again when the setting changes or the map changes)
  const key = st.k + '|' + Math.round(st.i * 50) + '|' + map + '|' + q + '|' + (indoor ? 1 : 0);
  if (key !== st.key || moved || force) { st.key = key; dispatch(st.k, st.i, map, newMap || !!snap); st.sfxT = 0; }
  if (!warmed && !indoor && !off) prewarm();
  // inside a town building the weather is heard as from indoors (muffled); the particles already hide in there
  const Wd = window.WWW, self = Cc.self;
  const roof = !indoor && !!(self && Wd && Wd.insideOf && Wd.FLOORS && Wd.FLOORS[map] && Wd.insideOf(map, self.x, self.z));
  if (roof !== !!st.roof) { st.roof = roof; st.sfxT = 0; }
  // weather sound on a change and every few seconds after (so it catches up once the browser lets sound play)
  const sx = S();
  if ((st.sfxT -= (dt || 0)) <= 0 && sx && sx.weather) { st.sfxT = 4; call('SFX.weather', sx.weather, st.k, st.i, indoor || roof); }
  // birds, insects, frogs and wind by season, climate and time of day
  if (sx && sx.seasonAmb) call('SFX.seasonAmb', sx.seasonAmb, season, climate, +G.night || 0, indoor);
  // ground scatter: none indoors (map null tells the scatter to clear itself)
  if (G.scatterUpdate) call('G.scatterUpdate', G.scatterUpdate, indoor ? null : map, season, look);
  badge();
}
// first-use shader hitch: the first rain, storm or dust of a session would compile its programs at that moment (tens of ms
// each on Windows/ANGLE). Once a rider is first outdoors (the map's own build frame), every weather module's meshes are
// built and three compiles their programs with the scene's lights and fog, hidden: nothing is added to the scene, and
// three checks the result only at first use, so the browser compiles in the background. Once a session; not with Off.
let warmed = false;
function prewarm() {
  warmed = true;
  const r = G.r; if (!r || typeof r.compile !== 'function' || !G.scene || !G.cam || typeof THREE === 'undefined') return;
  const list = [], P = G.weatherPrewarm || [];
  for (let n = 0; n < P.length; n++) { const got = typeof P[n] === 'function' ? call('weather prewarm #' + n, P[n]) : null; if (got) for (const o of got) if (o && o.material && list.indexOf(o) < 0) list.push(o); }
  if (G.cloudMesh && G.cloudMesh.material && list.indexOf(G.cloudMesh) < 0) list.push(G.cloudMesh);
  if (!list.length) return;
  const box = new THREE.Object3D(); box.children = list;   // a stand-in for the walk only: each mesh keeps its own parent (none, or the scene)
  call('weather prewarm compile', () => r.compile(box, G.cam, G.scene));
}
G.weatherPrewarmed = () => warmed;
function dispatch(k, i, map, instant) {
  const H = G.weatherHandlers;
  for (let n = 0; n < H.length; n++) if (typeof H[n] === 'function') call('weather handler ' + fnName(H[n], n), H[n], k, i, map, instant);
}
// G.weatherSet / G.weatherFrame from the contract: send to every handler, run every frame function.
// If a module set either to its own function before this file loaded, it joins the list instead of being lost.
if (typeof G.weatherSet === 'function' && !G.weatherSet._glue && !G.weatherHandlers.includes(G.weatherSet)) G.weatherHandlers.push(G.weatherSet);
if (typeof G.weatherFrame === 'function' && !G.weatherFrame._glue && !G.weatherFrames.includes(G.weatherFrame)) G.weatherFrames.push(G.weatherFrame);
G.weatherSet = function (k, i, map) { st.k = k; st.i = +i || 0; dispatch(k, st.i, map || st.map, false); }; G.weatherSet._glue = 1;
G.weatherFrame = runFrames; G.weatherFrame._glue = 1;
G.weatherTick = function () { tick(0, true); };   // for tests and for anyone who wants the show to catch up now

// ---------- every frame ----------
function runFrames(dt, cam) {
  const F = G.weatherFrames;
  for (let n = 0; n < F.length; n++) {
    const f = F[n]; if (typeof f !== 'function') continue;
    try { f(dt, cam); } catch (e) {
      const c = (frameErr.get(f) || 0) + 1; frameErr.set(f, c); warn('weather frame ' + fnName(f, n), e);
      if (c >= 3) { F.splice(n, 1); n--; try { console.warn('[seasons-ui] weather frame ' + fnName(f, n + 1) + ' removed after three errors'); } catch (x) { } }
    }
  }
}
let tickT = 0, fxHooked = false, fxRan = false;
function frame(dt) {
  const Cc = window.C, me = Cc && Cc.me;
  if (me && me.map && (me.map !== st.map || (me.inst || 0) !== st.inst)) { tickT = 0.5; tick(0, false); }
  else if ((tickT -= dt) <= 0) { tickT = 0.5; tick(0.5, false); }
}
// frame functions run just before the picture is drawn (GFX.updateFx is called right before render), so particles and
// flashes are never a frame behind; if that hook is missing they run from the interface frame instead
if (typeof G.updateFx === 'function' && !G.updateFx._wx) {
  const baseFx = G.updateFx;
  G.updateFx = function (dt) { const r = baseFx.apply(this, arguments); fxHooked = true; fxRan = true; if (window.C && C.me) runFrames(dt, G.cam); return r; };
  G.updateFx._wx = 1;
}
const prevFrame = U.frame;
U.frame = function (dt) {
  prevFrame(dt);
  if (!fxHooked || !fxRan) { if (window.C && C.me) runFrames(dt, G.cam); }
  fxRan = false;
  frame(dt);
};

// ---------- names for people ----------
const seasonName = (s) => (D.SEASON_NAMES && D.SEASON_NAMES[s]) || SEASON_N[s] || (s ? s[0].toUpperCase() + s.slice(1) : '');
const wxName = (k) => (D.WEATHER && D.WEATHER[k] && D.WEATHER[k].n) || (k ? k[0].toUpperCase() + k.slice(1) : 'Clear');
const placeName = (map) => { try { return D.mapName ? D.mapName(map) : map; } catch (e) { return map; } };
function wxIcon(k) {
  if (k === 'clear' && (+G.night || 0) > 0.5) return '☾';   // a clear night shows the moon, not the sun
  const ic = D.WEATHER && D.WEATHER[k] && D.WEATHER[k].icon;
  if (ic && window.ICONS && ICONS.html) { const h = call('ICONS.html', ICONS.html, ic); if (h) return h; }
  if (ic && String(ic).length <= 3) return esc(ic);
  return ICON_FALLBACK[k] || '☀';
}
// under a roof (a dungeon, raid, room or cavern). An instance out under the open sky, like the Bullring, is not: the
// core keeps its weather clear, so it reads as a clear day there.
const roofed = () => st.indoor && !st.instOut;
function leftNow() { return Math.max(0, st.left - (nowMs() - st.at) / 1000); }
function inAbout(s) {
  if (s <= 0) return '';
  const m = Math.round(s / 60);
  return m < 1 ? 'in under a minute' : m === 1 ? 'in about a minute' : m < 60 ? 'in about ' + m + ' minutes' : 'in about ' + Math.round(m / 60) + ' hour' + (Math.round(m / 60) > 1 ? 's' : '');
}
function sayWeather() {   // "Snow in Minneapolis, winter"
  const place = placeName(st.map), sn = seasonName(st.season).toLowerCase();
  if (roofed()) return 'Indoors in ' + place + ', ' + sn + ': no weather in here';
  return wxName(st.rawK) + ' in ' + place + ', ' + sn;
}
U.weatherSay = sayWeather;

// ---------- the badge on the minimap's rim ----------
let badgeEl = null;
// the tooltip, line by line: the first line is the headline, the rest are notes (the same words go to screen readers)
function tipLines() {
  const L = [sayWeather()];
  if (!st.indoor) { const t = inAbout(leftNow()); if (t) L.push('The weather may change ' + t + '.'); }
  if (G.weatherQ === 'off' && !roofed()) L.push('Weather is off in Settings (Video), so you won\'t see or hear it.');
  L.push('Click for the calendar.');
  return L;
}
function tipHtml() {
  const L = tipLines(); let h = '<b>' + esc(L[0]) + '</b>';
  for (let n = 1; n < L.length; n++) h += '<br><span class="dim">' + esc(L[n]) + '</span>';
  return h;
}
function tipText() { const L = tipLines(); return L[0] + '. ' + L.slice(1).join(' '); }
// the tooltip beside the badge itself (for keyboard focus, which has no mouse position)
function tipAtBadge() {
  if (!U.tip || !badgeEl) return;
  const r = badgeEl.getBoundingClientRect ? badgeEl.getBoundingClientRect() : null;
  // the minimap sits at the top right: open the tip to the left of the badge
  U.tip(tipHtml(), { clientX: r ? Math.max(4, r.left - 260) : 40, clientY: r ? r.top + r.height / 2 : 120 });
}
function openCalendar() { if (U.toggle) U.toggle('calendar', true); }
let wrapEl = null;   // the minimap's rim, looked up again only when the minimap is rebuilt
function badge() {
  if (!wrapEl || !wrapEl.isConnected) wrapEl = document.querySelector('#mini .mm-wrap');
  const wrap = wrapEl; if (!wrap) return;
  if (!badgeEl || !badgeEl.isConnected) {
    // the minimap is (re)built: the badge goes back on it (a rebuild clears the rim's buttons)
    badgeEl = document.createElement('button'); badgeEl.type = 'button'; badgeEl.className = 'mm-btn mm-wx'; badgeEl.id = 'wxbadge';
    // on the rim at the left, clear of tracking (top left) and mail (lower left); inline so style.css needs no change.
    // It is sized in px like the minimap's other buttons, so the Interface size setting (0.8-1.4) scales it with them.
    badgeEl.style.cssText = 'left:12px;top:96px;font:14px/16px Georgia,"Segoe UI Symbol","Noto Sans Symbols",serif;text-align:center;overflow:hidden;';
    badgeEl.onmouseenter = (e) => { if (U.tip) U.tip(tipHtml(), e); };
    badgeEl.onmouseleave = () => { if (U.tip) U.tip(null); };
    badgeEl.onmousedown = () => { badgeEl._mouse = true; };
    badgeEl.onfocus = () => { if (!badgeEl._mouse) tipAtBadge(); };   // focus from the keyboard or a screen reader
    badgeEl.onblur = () => { if (!badgeEl._mouse && U.tip) U.tip(null); badgeEl._mouse = false; };
    // a mouse click opens the calendar and lets go of the focus, so Space (jump) can't press the badge again
    badgeEl.onclick = (e) => { openCalendar(); if (e && e.detail > 0 && badgeEl.blur) badgeEl.blur(); };
    // Enter and Space on the focused badge open the calendar (the game's own keys don't see them)
    badgeEl.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); e.stopPropagation(); openCalendar(); } };
    badgeEl.onkeyup = (e) => { if (e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); e.stopPropagation(); } };
    wrap.append(badgeEl); st.badgeKey = ''; badgeEl._aria = '';
  }
  const shown = roofed() ? 'indoor' : st.rawK;
  const k = shown + '|' + ((+G.night || 0) > 0.5 ? 1 : 0) + '|' + G.weatherQ;
  if (k !== st.badgeKey) {
    st.badgeKey = k;
    badgeEl.innerHTML = roofed() ? '⌂' : wxIcon(st.rawK);
    badgeEl.style.opacity = roofed() || G.weatherQ === 'off' ? '0.7' : '';
  }
  // what a screen reader says: the whole tooltip (it changes as the minutes count down, so it is checked each tick)
  const aria = tipText();
  if (aria !== badgeEl._aria) { badgeEl._aria = aria; badgeEl.setAttribute('aria-label', aria); }
}
U.weatherBadge = badge;

// ---------- the season line in the calendar ----------
// The last day of the season that holds `ms`, worked out from the core (D.seasonOf) day by day on the Phoenix calendar
// (no daylight saving there, so a day is always 24 hours): "until March 19", with the year added when the season runs
// into the next one (winter seen in December).
function seasonUntil(ms) {
  if (!D.seasonOf || !D.localDate) return '';
  const DAY = 864e5, s0 = call('D.seasonOf', D.seasonOf, ms); if (!s0) return '';
  let last = -1;
  for (let k = 1; k <= 120; k++) { if (call('D.seasonOf', D.seasonOf, ms + k * DAY) !== s0) { last = ms + (k - 1) * DAY; break; } }
  if (last < 0) return '';
  const a = D.localDate(ms), b = D.localDate(last);
  return MONTHS[b.getUTCMonth()] + ' ' + b.getUTCDate() + (b.getUTCFullYear() !== a.getUTCFullYear() ? ', ' + b.getUTCFullYear() : '');
}
function calLine(o) {
  if (!o || !o.body) return;
  const old = o.body.querySelector('.calseason'); if (old) old.remove();
  if (!st.started) tick(0, false);
  const ms = nowMs();
  const season = (D.seasonOf && call('D.seasonOf', D.seasonOf, ms)) || st.season;
  if (!season) return;
  const p = document.createElement('div'); p.className = 'calseason';
  const end = seasonUntil(ms);
  let h = '<p><b class="g">' + esc(seasonName(season)) + '</b>' + (end ? ' until ' + esc(end) : '') + '. ';
  if (!st.started) h += '</p>';
  else if (roofed()) h += 'You are indoors in ' + esc(placeName(st.map)) + ', out of the weather.</p>';
  else {
    const t = st.indoor ? '' : inAbout(leftNow());
    h += 'Today in ' + esc(placeName(st.map)) + ': <span class="wxi" aria-hidden="true">' + wxIcon(st.rawK) + '</span> <b>' + esc(wxName(st.rawK)) + '</b>' + (t ? ', changing ' + t : '') + '.</p>';
  }
  p.innerHTML = h; o.body.append(p);
}
const prevExtra = U.extraWin;
U.extraWin = function (name) {
  if (name !== 'calendar') { if (prevExtra) prevExtra(name); return; }
  // the calendar is drawn by js/worldevents-ui.js: add our line after each of its draws
  const realWin = U.win;
  U.win = (n, t, b, r, wd) => realWin(n, t, b, n === 'calendar' ? (o) => { if (r) r(o); calLine(o); } : r, wd);
  try { if (prevExtra) prevExtra(name); } finally { U.win = realWin; }
};
U.calSeasonLine = calLine;
})();
