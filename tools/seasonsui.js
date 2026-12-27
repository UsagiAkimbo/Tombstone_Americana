// 0.72 (role 26): seasons and weather in the real page (jsdom). index.html is loaded with every script it lists, the
// REAL js/gfx.js (GFX.init builds the Reach, the sky and the renderer on tools/shadercheck.js's recording WebGL2
// context, so every frame really renders), and every 0.72 module. A simulated clock drives performance.now, the sky's
// and the lightning's clocks and D.CAL_NOW, so 20-second eases and minutes of storm take moments.
// It folds in the important checks of the builders' own tests: the glue calls every module, the Weather setting
// (High / Low / Off) persists and re-sends, the minimap badge and the calendar line, sky and fog under weather with
// easing, particle counts by setting and indoors, the lightning comfort cap, clouds, scatter budgets and the indoor
// clear, season uniforms that ease on one map and snap on a map change, season plant node meshes, and no page errors,
// across the Reach, Minneapolis, New Orleans, the Hudson, a dungeon and a date in every season.
// Run: node tools/seasonsui.js <project folder>   (from a folder whose node_modules has jsdom and @napi-rs/canvas,
//      with tools/shadercheck.js beside this file)
'use strict';
const base = process.argv[2];
const fs = require('fs');
const SC = require('./shadercheck.js');

let simMs = 1000000;   // the simulated clock (ms)
const P = SC.loadPage(base, { before: { 'vendor/three.min.js': (w) => { try { Object.defineProperty(w.performance, 'now', { configurable: true, value: () => simMs }); } catch (e) { w.performance.now = () => simMs; } } } });
const { w, errors } = P;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const warns = []; const realWarn = w.console.warn; w.console.warn = (...a) => { const s = a.map(String).join(' '); if (!/^THREE\./.test(s)) warns.push(s); };
ok(!errors.length, 'index.html loads with every 0.72 script' + (errors.length ? ': ' + errors.join(' | ') : ''));
const html = fs.readFileSync(base + '/index.html', 'utf8');
const MODS = ['shared/seasons.js', 'shared/seasons-fish.js', 'shared/seasons-plants.js', 'shared/seasons-creatures.js', 'shared/weather-play.js', 'js/season-palette.js', 'js/season-plants-model.js', 'js/season-scatter-model.js', 'js/seasons-gfx.js', 'js/weather-sky.js', 'js/weather-clouds.js', 'js/weather-vfx.js', 'js/weather-strike.js', 'js/weather-audio.js', 'js/season-ambience.js', 'js/season-scatter.js', 'js/seasons-ui.js'];
const idx = (f) => P.order.indexOf(f);
ok(MODS.every(f => idx(f) >= 0) && MODS.slice(5).every((f, n, a) => n === 0 || idx(f) > idx(a[n - 1])) && idx('js/seasons-ui.js') > idx('js/holidays-ui.js') && idx('shared/seasons.js') > idx('shared/holidays.js'), 'index.html lists every 0.72 file in the contract\'s order' + (idx('js/season-content-gfx.js') >= 0 ? ' (plus js/season-content-gfx.js)' : ''));
P.init('high');
const G = P.G, U = P.U, D = P.D, T = P.T, Wd = P.W, SFX = P.SFX, LS = P.LS;
ok(G.r && P.rec.gl && G.scene && G.sun && G.hemi && G.scene.fog, 'the real GFX.init ran (renderer on the recording WebGL2 context, sun, hemisphere light, fog)');
ok(typeof G.seasonApply === 'function' && G.SEASON_U && typeof G.weatherFlash === 'function' && typeof G.cloudStats === 'function' && typeof G.weatherVfxStats === 'function' && typeof G.weatherStrikeStats === 'function' && typeof SFX.weather === 'function' && typeof SFX.thunder === 'function' && typeof SFX.seasonAmb === 'function' && typeof G.scatterUpdate === 'function' && typeof G.setWeatherQ === 'function' && window_has(w, 'SEASON_PALETTE') && window_has(w, 'SEASON_MODELS'),
  'every module is there: season shaders, sky and flash, clouds, particles, lightning, weather sound, ambience, scatter, the glue, palette and models');
function window_has(win, k) { return !!win[k]; }
// the sky's and the lightning's clocks follow the simulated clock too
if (G.weatherSky) G.weatherSky.now = () => simMs / 1000;
G.weatherStrikeNow = () => simMs / 1000;
D.CAL_NOW = Date.UTC(2027, 0, 15, 19);   // winter, noon in Phoenix
w.eval('var C = window.C');
w.C = { ents: new Map(), you: 1, send: () => {}, time: 0, cam: { dist: 8, want: 8, pitch: 0.3, yaw: 0, cur: 8 },
  me: { id: 1, cls: 'gunslinger', race: 'settler', n: 'Tester', l: 30, xp: 0, xn: 100, $: 5000, bags: [], eq: {}, tal: [], st: { hp: 300, armor: 200, grit: 20, might: 60, spirit: 0, crit: 7, haste: 2, wmin: 20, wmax: 30, spd: 1.8 }, q: {}, qd: {}, map: 'zone', party: null, kn: [], fix: 1, fixCost: 0, ilvl: 11, wx: ['clear', 0, 600] },
  self: { x: 0, y: 0, z: 96, ry: 0 } };
try { U.start(); } catch (e) { errors.push('U.start: ' + e.message); }
if (w.MINIMAP && !w.document.querySelector('#mini .mm-wrap')) { try { w.MINIMAP.build(); } catch (e) { errors.push('MINIMAP.build: ' + e.message); } }
const me = w.C.me;

// ---- spies on everything the glue drives (wrapped in place, so the real modules still run) ----
const REC = { apply: [], wet: [], sfx: [], amb: [], scat: [], hand: new Map(), frames: new Map() };
const wrap = (obj, k, arr) => { const f = obj[k]; if (typeof f !== 'function') return; obj[k] = function () { arr.push([...arguments]); return f.apply(this, arguments); }; };
wrap(G, 'seasonApply', REC.apply); wrap(G, 'seasonWet', REC.wet); wrap(SFX, 'weather', REC.sfx); wrap(SFX, 'seasonAmb', REC.amb); wrap(G, 'scatterUpdate', REC.scat);
G.weatherHandlers.forEach((f, n) => { const name = (f.name || 'handler') + '#' + n; REC.hand.set(name, []); const g = function (k, i, map, inst) { REC.hand.get(name).push([k, i, map, inst, G.weatherQ]); return f.apply(this, arguments); }; Object.defineProperty(g, 'name', { value: name }); G.weatherHandlers[n] = g; });
G.weatherFrames.forEach((f, n) => { const name = (f.name || 'frame') + '#' + n; REC.frames.set(name, 0); const g = function () { REC.frames.set(name, REC.frames.get(name) + 1); return f.apply(this, arguments); }; Object.defineProperty(g, 'name', { value: name }); G.weatherFrames[n] = g; });
const flashes = []; { const f = G.weatherFlash; G.weatherFlash = function (s) { const r = f.apply(this, arguments); if (r) flashes.push([simMs / 1000, s]); return r; }; }

// ---- the frame, the way main.js runs it ----
let frameN = 0;
const frame = (dt) => { simMs += dt * 1000; w.C.time += dt; frameN++; try { P.frame(dt, { noRender: frameN % 20 !== 0 }); } catch (e) { errors.push('frame: ' + e.message + ' ' + String(e.stack).split('\n').slice(1, 3).join(' ')); } };
const run = (sec, dt) => { dt = dt || 0.05; for (let t = 0; t < sec - 1e-9; t += dt) frame(dt); };
const renderNow = () => { try { G.r.render(G.scene, G.cam); } catch (e) { errors.push('render: ' + e.message); } return G.r.info.render; };
const spot = (map) => { const R = D.REGIONS && D.REGIONS[map]; const st = (R && (R.start || R.spawn)) || (Wd.STARTS && Wd.STARTS[map]) || null; let x = 0, z = 96; if (st && isFinite(st.x)) { x = st.x; z = st.z; } else if (Array.isArray(st)) { x = st[0]; z = st[1]; } return { x, z }; };
const go = (map, inst) => { me.map = map; me.inst = inst || 0; try { G.setMap(map); } catch (e) { errors.push('setMap ' + map + ': ' + e.message); } const p = spot(map); const y = Wd.heightAt ? Wd.heightAt(map, p.x, p.z) : 0; w.C.self = { x: p.x, y, z: p.z, ry: 0 }; G.cam.position.set(p.x, y + 5, p.z + 9); G.cam.lookAt(p.x, y + 1.5, p.z); G.cam.updateMatrixWorld(); };
const wx = (k, i) => { me.wx = [k, i, 600]; };
const DATE = { spring: Date.UTC(2026, 3, 20, 19), summer: Date.UTC(2026, 6, 20, 19), autumn: Date.UTC(2026, 9, 25, 19), winter: Date.UTC(2027, 0, 20, 19) };
const last = (a) => a[a.length - 1];
const SU = G.SEASON_U;
const room = Object.keys(D.DUNGEONS || {}).find(m => D.climateOf(m) === 'indoor') || Object.keys(Wd.ROOMS)[0];

// =============================================================== the glue calls every module
go('minneapolis'); D.CAL_NOW = DATE.winter; wx('snow', 0.8);
const n0 = { a: REC.apply.length, s: REC.sfx.length, m: REC.amb.length, c: REC.scat.length };
run(1.0);
ok(REC.apply.length > n0.a && last(REC.apply)[1] === 'minneapolis' && last(REC.apply)[2] === 'north' && last(REC.apply)[3] === 'winter' && last(REC.apply)[0].snow > 0.5, 'the glue tells the season shaders: Minneapolis, north, winter, snow ' + (last(REC.apply) ? last(REC.apply)[0].snow.toFixed(2) : '?'));
ok(REC.apply.length - n0.a >= 2 && REC.apply.length - n0.a <= 4, 'about every half second (' + (REC.apply.length - n0.a) + ' calls in 1 s)');
ok([...REC.hand.entries()].every(([n, a]) => a.length && last(a)[0] === 'snow' && Math.abs(last(a)[1] - 0.8) < 1e-9 && last(a)[2] === 'minneapolis'), 'every weather handler hears snow in Minneapolis: ' + [...REC.hand.keys()].join(', '));
ok(REC.hand.size >= 4, REC.hand.size + ' weather handlers (sky, clouds, particles, lightning at least)');
ok([...REC.frames.values()].every(n => n >= 15), 'every weather frame function runs every frame: ' + [...REC.frames.entries()].map(([n, c]) => n + ' ' + c).join(', '));
ok(REC.sfx.length > n0.s && last(REC.sfx)[0] === 'snow' && last(REC.sfx)[2] === false && REC.amb.length > n0.m && last(REC.amb)[0] === 'winter' && last(REC.amb)[1] === 'north' && last(REC.amb)[3] === false, 'weather sound hears snow outdoors, ambience hears winter in the north');
ok(REC.scat.length > n0.c && last(REC.scat)[0] === 'minneapolis' && last(REC.scat)[1] === 'winter', 'the scatter hears Minneapolis in winter');
ok(REC.wet.length && last(REC.wet)[0] > 0.05 && last(REC.wet)[0] < 0.3, 'snow wets the ground a little (' + (REC.wet.length ? last(REC.wet)[0].toFixed(2) : '?') + ')');
ok(!warns.some(x => /\[seasons-ui\]/.test(x)), 'no module failed under the glue' + (warns.some(x => /\[seasons-ui\]/.test(x)) ? ': ' + warns.filter(x => /\[seasons-ui\]/.test(x)).join(' | ') : ''));

// =============================================================== badge and calendar line
run(0.6);
const badge = w.document.getElementById('wxbadge');
ok(badge && badge.closest('#mini') && /❄/.test(badge.innerHTML), 'the weather badge sits on the minimap rim with the snow icon');
{ let tipped = ''; const rt = U.tip; U.tip = (x) => { if (x) tipped = x; }; if (badge && badge.onmouseenter) badge.onmouseenter({}); U.tip = rt;
  ok(/Snow/.test(tipped) && /Minneapolis/.test(tipped) && /winter/i.test(tipped), 'its tooltip names the weather, the place and the season: ' + tipped.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()); }
U.toggle('calendar', true);
{ const cw = [...w.document.querySelectorAll('.win')].find(x => x.classList.contains('calwin')); const line = cw && cw.querySelector('.calseason');
  ok(line && /Winter/.test(line.textContent) && /Minneapolis/.test(line.textContent) && /Snow/.test(line.textContent), 'the calendar (comma key) shows the season and today\'s weather here: ' + (line ? line.textContent.trim() : 'no line'));
  U.toggle('calendar', false); }

// =============================================================== the Weather setting
const nh0 = [...REC.hand.values()][0].length;
G.setWeatherQ('low');
ok(G.weatherQ === 'low' && LS.get('sundown.weather') === 'low' && [...REC.hand.values()].every(a => last(a)[4] === 'low' && last(a)[0] === 'snow') && [...REC.hand.values()][0].length > nh0, 'Low is saved in the browser and every handler hears the snow again, as Low');
run(3); const vLow = G.weatherVfxStats();
ok(vLow.quality === 'low' || vLow.cap <= 2000, 'particles take the Low cap (' + vLow.cap + ', drawing ' + vLow.count + ')');
G.setWeatherQ('off'); run(1);
ok(LS.get('sundown.weather') === 'off' && [...REC.hand.values()].every(a => last(a)[0] === 'clear' && last(a)[4] === 'off') && last(REC.sfx)[0] === 'clear' && last(REC.wet)[0] === 0, 'Off: handlers hear clear, weather sound stops, the ground dries');
ok(G.weatherVfxStats().drawCalls === 0 && G.weatherVfxStats().count === 0 && G.weatherStrikeStats().drawCalls === 0, 'Off: no particles, no lightning drawn');
ok(SU.sSnow.value > 0.5, 'Off keeps the season colours (snow ' + SU.sSnow.value.toFixed(2) + ')');
U.toggle('settings', true);
{ const sw = [...w.document.querySelectorAll('.win')].find(x => x.querySelector('.wxrow')); const sel = sw && sw.querySelector('.wxrow select');
  ok(sel && sel.value === 'off' && [...sel.options].map(o => o.textContent).join() === 'High,Low,Off', 'Settings > Video shows the Weather row on Off');
  if (sel) { sel.value = 'high'; sel.onchange ? sel.onchange() : sel.dispatchEvent(new w.Event('change')); }
  ok(G.weatherQ === 'high' && LS.get('sundown.weather') === 'high', 'choosing High there saves it');
  U.toggle('settings', false); }
// persists: a fresh page with the saved choice starts on it
{ const P2 = SC.loadPage(base, { before: { 'js/seasons-ui.js': (w2) => { w2.localStorage.setItem('sundown.weather', JSON.stringify('low')); w2.localStorage.setItem('sundown.weather.raw', 'low'); } } });
  const LS2 = P2.LS; let pre = null; try { pre = LS2.get('sundown.weather'); } catch (e) { }
  if (pre !== 'low') { try { LS2.set('sundown.weather', 'low'); } catch (e) { } const P3 = SC.loadPage(base, { before: { 'js/seasons-ui.js': (w3) => { const L3 = w3.eval('LS'); L3.set('sundown.weather', 'low'); } } }); ok(P3.G.weatherQ === 'low' && !P3.errors.length, 'a new page load starts on the saved Weather setting (Low)'); }
  else ok(P2.G.weatherQ === 'low' && !P2.errors.length, 'a new page load starts on the saved Weather setting (Low)'); }

// =============================================================== sky and fog under weather, easing
go('zone'); D.CAL_NOW = DATE.spring; wx('clear', 0); G.dayT = 0.5; run(25);
const sky = () => ({ sun: G.sun.intensity, hemi: G.hemi.intensity, near: G.scene.fog.near, far: G.scene.fog.far });
G.dayT = 0.5; run(0.1); const s0 = sky();
wx('storm', 1); G.dayT = 0.5; run(1); const s1 = sky(); G.dayT = 0.5; run(4); const s5 = sky(); G.dayT = 0.5; run(25); const s30 = sky();
ok(s1.sun < s0.sun && s5.sun < s1.sun && s30.sun < s5.sun - 0.01, 'a storm rolls in: the sun eases down (' + s0.sun.toFixed(2) + ' -> ' + s1.sun.toFixed(2) + ' at 1 s -> ' + s5.sun.toFixed(2) + ' at 5 s -> ' + s30.sun.toFixed(2) + ')');
ok(s30.far < s0.far && s30.far >= 60 * 0.9144 * 0 + 60, 'fog draws in under the storm but keeps at least 60 yards of sight (' + s0.far.toFixed(0) + ' -> ' + s30.far.toFixed(0) + ')');
const fogs = {}; for (const k of ['fog', 'dust', 'rain', 'snow', 'cloudy']) { wx(k, 1); G.dayT = 0.5; run(30); fogs[k] = sky(); }
ok(Object.values(fogs).every(f => f.far >= 60) && fogs.fog.far < s0.far && fogs.dust.far < s0.far, 'fog and dust shorten sight the most and never below 60 (' + Object.entries(fogs).map(([k, f]) => k + ' ' + f.far.toFixed(0)).join(', ') + ')');
ok(G.scene.fog.color.r > G.scene.fog.color.b, 'dust tints the fog ochre');
wx('clear', 0); G.dayT = 0.5; run(30); const sBack = sky();
ok(Math.abs(sBack.sun - s0.sun) < 0.05 && Math.abs(sBack.far - s0.far) < 2, 'clearing eases the sky back to the plain day (' + sBack.sun.toFixed(2) + ' vs ' + s0.sun.toFixed(2) + ')');

// =============================================================== clouds
wx('cloudy', 0.8); run(25); renderNow();
const cl1 = G.cloudStats(); const cm = G.cloudMesh;
ok(cm && cm.parent && cm.visible && (cl1.drawCalls == null || cl1.drawCalls <= 2), 'cloudy: the cloud layer is up' + (cl1.drawCalls != null ? ' in ' + cl1.drawCalls + ' draw call(s)' : ''));
const cover = (G.cloudState && G.cloudState().cur) || {};
wx('clear', 0); run(30); const cover0 = (G.cloudState && G.cloudState().cur) || {};
ok(JSON.stringify(cover) !== JSON.stringify(cover0), 'clear skies change the cloud layer (it eases toward fair weather)');
wx('storm', 0.8); run(10); const vH = G.cloudStats().variant; G.setWeatherQ('low'); run(2); const vL = G.cloudStats().variant;
ok(vH === 'high' && vL === 'low' && G.cloudStats().drawCalls <= 2, 'clouds draw their two-octave program on High and the cheaper one on Low (' + vH + ' / ' + vL + ')');
G.setWeatherQ('off'); run(1); ok(!(G.cloudMesh && G.cloudMesh.visible && G.cloudMesh.parent) || G.cloudStats().drawCalls === 0, 'Weather Off hides the clouds'); G.setWeatherQ('high');
// the title screen: no rider, so no weather frame runs (issue 15 in the build notes)
{ const keep = w.C.me, n1 = [...REC.frames.values()].reduce((a, b) => a + b, 0); w.C.me = null; let threw = null; try { G.updateFx(0.05); U.frame && U.frame(0.05); } catch (e) { threw = e; } const n2 = [...REC.frames.values()].reduce((a, b) => a + b, 0); w.C.me = keep;
  ok(!threw && n2 === n1, 'on the title screen (no rider) no weather frame runs and nothing throws'); }

// =============================================================== particles by setting and indoors
wx('rain', 1); run(30);
let v = G.weatherVfxStats();
ok(v.kind === 'rain' && v.count > 4000 && v.count <= 6000 && v.drawCalls >= 1 && v.drawCalls <= 2, 'heavy rain on High: ' + v.count + ' streaks in ' + v.drawCalls + ' draw call (budget 6,000 in 2)');
G.setWeatherQ('low'); run(10); v = G.weatherVfxStats();
ok(v.count > 0 && v.count <= 2000 && v.drawCalls === 1, 'on Low: ' + v.count + ' (a third)');
G.setWeatherQ('high'); go('minneapolis'); D.CAL_NOW = DATE.winter; wx('snow', 1); run(30); v = G.weatherVfxStats();
ok(v.kind === 'snow' && v.count > 0 && v.count <= 6000, 'snow in Minneapolis: ' + v.count + ' flakes');
go('minneapolis', 9001); run(2); v = G.weatherVfxStats();
ok(v.drawCalls === 0 && G.weatherStrikeStats().drawCalls === 0, 'in an instance: no particles, no lightning');
go(room); run(2); v = G.weatherVfxStats();
ok(v.drawCalls === 0 && last(REC.scat)[0] === null && last(REC.sfx)[2] === true && [...REC.hand.values()].every(a => last(a)[0] === 'clear'), 'in a dungeon (' + room + '): weather is clear, sound told indoors, scatter cleared, no particles');
const scIn = G.scatterStats(); ok(scIn.drawCalls === 0 && scIn.count === 0, 'and no ground scatter is drawn there');
ok(SU.sSnow.value === 0 && SU.sWet.value === 0, 'the season colours clear indoors at once (snow ' + SU.sSnow.value + ', wet ' + SU.sWet.value + ')');

// =============================================================== season uniforms: snap on a map change, ease on one map
go('minneapolis'); D.CAL_NOW = DATE.winter; wx('clear', 0); run(0.1);
const snowMN = SU.sSnow.value;
ok(snowMN > 0.6, 'arriving in Minneapolis in winter shows the snow at once (' + snowMN.toFixed(2) + ' after 0.1 s)');
go('nola'); run(0.1);
ok(SU.sSnow.value < 0.05, 'and New Orleans in the same week has none at once (' + SU.sSnow.value.toFixed(2) + ')');
const dryN = SU.sDry.value;
go('hudson'); D.CAL_NOW = DATE.winter; run(0.1); const snowH = SU.sSnow.value;
ok(snowH > 0.15 && snowH < snowMN, 'the Hudson\'s winter has lighter snow than Minneapolis (' + snowH.toFixed(2) + ' vs ' + snowMN.toFixed(2) + ')');
D.CAL_NOW = DATE.summer; run(1); const e1 = SU.sSnow.value; run(9); const e10 = SU.sSnow.value; run(30); const e40 = SU.sSnow.value;
ok(e1 < snowH && e1 > e10 && e10 > e40 && e40 < 0.02 && e1 > snowH * 0.6, 'the season turning on the same map eases over about 20 s (' + snowH.toFixed(2) + ' -> ' + e1.toFixed(2) + ' -> ' + e10.toFixed(2) + ' -> ' + e40.toFixed(3) + ')');
D.CAL_NOW = DATE.autumn; run(30); ok(SU.sAutumn.value > 0.4, 'autumn on the Hudson turns the leaves (' + SU.sAutumn.value.toFixed(2) + ')');
go('zone'); D.CAL_NOW = DATE.spring; run(0.1); const bloomZ = SU.sBloom.value; D.CAL_NOW = DATE.summer; run(30); const dryZ = SU.sDry.value;
ok(SU.sSnow.value === 0 && bloomZ > 0 && dryZ > 0, 'the Reach: no snow, wildflowers in spring (' + bloomZ.toFixed(2) + '), browned grass in summer (' + dryZ.toFixed(2) + ')');
// the materials really carry the shared uniforms (stone floors of rooms and dungeons have no season patch)
{ renderNow(); const gms = (G.groundMats || []).filter(m => /^ground.*-s072/.test(m.customProgramCacheKey ? m.customProgramCacheKey() : ''));
  let carried = 0, total = 0; for (const m of gms) { const pr = G.r.properties.get(m); if (!pr || !pr.uniforms) continue; total++; if (pr.uniforms.sSnow === SU.sSnow && pr.uniforms.sWet === SU.sWet) carried++; }
  ok(total > 0 && carried === total, 'every seasonal ground material three built carries the one shared season uniform object (' + carried + ' of ' + total + ')'); }

// =============================================================== lightning comfort cap
go('nola'); D.CAL_NOW = DATE.summer; wx('storm', 1); G.setWeatherQ('high'); run(5);
const f0 = flashes.length, t0 = simMs / 1000; let maxFL = 0, maxSun = 0, whiteHit = false;
for (let t = 0; t < 120; t += 0.05) { frame(0.05); if (G.flashLevel > maxFL) maxFL = G.flashLevel; if (G.sun.intensity > maxSun) maxSun = G.sun.intensity; const c = G.sun.color; if (c.r > 0.995 && c.g > 0.995 && c.b > 0.995 && G.flashLevel > 0.5) whiteHit = true; }
const fl = flashes.slice(f0).map(x => x[0]);
let gapOk = true, winOk = true; for (let j = 1; j < fl.length; j++) if (fl[j] - fl[j - 1] < 4 - 1e-6) gapOk = false;
for (const a of fl) if (fl.filter(b => b >= a && b < a + 10).length > 3) winOk = false;
const ss = G.weatherStrikeStats();
ok(fl.length >= 5 && ss.bolts > 0, 'two minutes of heavy storm over New Orleans: ' + ss.bolts + ' bolts, ' + fl.length + ' flashes accepted by the sky');
ok(gapOk && winOk, 'flashes at least 4 s apart and never more than 3 in 10 s (gaps ' + fl.slice(1).map((x, j) => (x - fl[j]).toFixed(1)).slice(0, 8).join(', ') + ')');
ok(maxFL <= 1 && !whiteHit && maxSun < 6, 'never full white (flash level max ' + maxFL.toFixed(2) + ', sun max ' + maxSun.toFixed(2) + ')');
ok(ss.thunders > 0 && ss.lastThunderDelay > 0, 'thunder follows each bolt after the light (last delay ' + (ss.lastThunderDelay || 0).toFixed(2) + ' s)');
ok(ss.drawCalls <= 3, 'lightning, rain rings and dust gusts stay within 3 draw calls (' + ss.drawCalls + ')');
// "Reduce flashing" softens them
if (G.setReduceFlash) { G.setReduceFlash(true); ok(G.weatherFlashScale < 1, 'Reduce flashing scales every flash down (' + G.weatherFlashScale + ')'); G.setReduceFlash(false); }
G.setWeatherQ('off'); const fOff = flashes.length; run(30); ok(flashes.length === fOff, 'Weather Off: no flashes at all'); G.setWeatherQ('high');
go(room); wx('storm', 1); const fIn = flashes.length; run(20); ok(flashes.length === fIn && G.weatherFlash(1) === false, 'indoors: no flashes even with a storm sent');

// =============================================================== scatter budgets
const SCAT = {};
for (const [m, s] of [['minneapolis', 'winter'], ['hudson', 'autumn'], ['zone', 'summer'], ['nola', 'spring'], ['minneapolis', 'summer']]) {
  go(m); D.CAL_NOW = DATE[s]; wx(s === 'winter' ? 'snow' : 'clear', 0.6); run(3); if (G.scatterFlush) G.scatterFlush(); run(3);
  const sc = G.scatterStats(); SCAT[m + '/' + s] = sc;
}
ok(Object.values(SCAT).every(sc => sc.drawCalls <= 4 && sc.tris <= 15000), 'ground scatter within budget everywhere (<= 4 draw calls, <= 15,000 triangles): ' + Object.entries(SCAT).map(([k, sc]) => k + ' ' + sc.drawCalls + '/' + sc.tris).join(', '));
ok(Object.values(SCAT).some(sc => sc.count > 0), 'and some scatter is actually drawn (' + Object.entries(SCAT).map(([k, sc]) => k + ' ' + sc.count).join(', ') + ')');
G.setPreset('low'); go('minneapolis'); D.CAL_NOW = DATE.winter; run(3); if (G.scatterFlush) G.scatterFlush(); run(2); const scLow = G.scatterStats(); G.setPreset('high');
ok(scLow.drawCalls === 0 && scLow.tris === 0, 'the Low graphics preset draws no scatter at all (its documented low path; High drew ' + SCAT['minneapolis/winter'].tris + ' triangles there)');

// =============================================================== season plant nodes (role 3's js/season-content-gfx.js)
{ const types = Object.entries(D.NODE_TYPES || {}).filter(([k, N]) => N.model && /^season_/.test(N.model));
  ok(types.length > 0, types.length + ' season plant node types name a Blender model');
  const models = [...new Set(types.map(([k, N]) => N.model))];
  const haveMesh = models.filter(m => w.SEASON_MODELS && w.SEASON_MODELS[m]);
  ok(haveMesh.length === models.length, 'every one of their models is in SEASON_MODELS (' + haveMesh.length + ' of ' + models.length + (haveMesh.length < models.length ? '; missing ' + models.filter(m => !haveMesh.includes(m)).join(', ') : '') + ')');
  if (G.seasonNodeGeo) {
    const tris = models.map(m => { const g = G.seasonNodeGeo(m); return g ? (g.index ? g.index.count / 3 : g.attributes.position.count / 3) : -1; });
    ok(tris.every(t => t > 0 && t <= 480), 'each plant mesh decodes, at most 480 triangles (art bible: up to 1.6x the old 300) (' + models.map((m, n) => m.replace('season_', '') + ' ' + tris[n]).join(', ') + ')');
    const [ty, N] = types.find(([k, N]) => N.reg === 'minnesota' || /minnesota/.test(k)) || types[0];
    go(N.reg && D.REGIONS[N.reg] ? N.reg : 'zone');
    const mdl = G.makeModel({ k: 'o', ty, n: N.n });
    let body = null; mdl && mdl.traverse(o => { if (o.isMesh && /^season_/.test(o.name)) body = o; });
    ok(mdl && body && body.name === N.model && mdl.userData.seasonNode === N.model, 'a gather node of ' + ty + ' is drawn as its own mesh (' + (body ? body.name : 'a plain bush') + '), not js/prof-ui.js\'s bush');
    const mdl2 = G.makeModel({ k: 'o', ty, n: N.n }); let body2 = null; mdl2.traverse(o => { if (o.isMesh && /^season_/.test(o.name)) body2 = o; });
    ok(body2 && body2.geometry === body.geometry && body2.material === body.material, 'nodes of one plant share one geometry and one material');
    const h = new T.Box3().setFromObject(mdl).getSize(new T.Vector3()).y;
    ok(h > 0.6 && h < 3.5, 'it stands knee to waist high or a little more (' + h.toFixed(2) + ')');
    mdl.position.set(w.C.self.x + 5, w.C.self.y, w.C.self.z); G.scene.add(mdl); run(0.6);
    ok(mdl.userData.sAimed === true, 'it turns its front to the rider once, when it shows');
    renderNow(); const pr = G.r.properties.get(body.material); ok(pr && pr.currentProgram, 'and three builds its program');
    G.scene.remove(mdl); G.scene.remove(mdl2);
    // the Lightning Bug Swarm fades by night
    if (G.seasonNightK) { G.night = 0; const kd = G.seasonNightK(); G.night = 1; const kn = G.seasonNightK(); G.night = 0; ok(kd === 0 && kn === 1, 'night wisps (Lightning Bug Swarm) are unseen by day and full at night'); }
  } else ok(false, 'js/season-content-gfx.js (G.seasonNodeGeo) is not loaded');
}

// =============================================================== a few maps and dates, rendered, no errors
const tour = [['zone', 'spring', 'dust'], ['zone', 'summer', 'storm'], ['minneapolis', 'winter', 'snow'], ['minneapolis', 'autumn', 'rain'], ['nola', 'winter', 'fog'], ['nola', 'summer', 'storm'], ['hudson', 'winter', 'snow'], ['hudson', 'spring', 'rain'], [room, 'summer', 'storm']];
let worst = { calls: 0, tris: 0 };
for (const [m, s, k] of tour) { go(m); D.CAL_NOW = DATE[s]; wx(k, 0.9); run(6); const ri = renderNow(); if (ri.calls > worst.calls) worst = { calls: ri.calls, tris: ri.triangles, at: m + '/' + s + '/' + k }; }
ok(!errors.length, 'a tour of ' + tour.length + ' map, season and weather states, every frame drawn by the real renderer, raised no page error' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
ok(!warns.some(x => /\[seasons-ui\]/.test(x)), 'and no module failed under the glue' + (warns.some(x => /\[seasons-ui\]/.test(x)) ? ': ' + warns.filter(x => /\[seasons-ui\]/.test(x)).join(' | ') : ''));
console.log('  (busiest frame: ' + worst.calls + ' draw calls, ' + worst.tris + ' triangles at ' + worst.at + '; ' + frameN + ' frames simulated)');
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
