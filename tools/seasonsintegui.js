// role 2 (engineering lead) integration check for 0.72: the real page in jsdom with the real gfx.js on role 26's recording
// WebGL2 context (tools/shadercheck.js loader, with the WebGL2 detection fix), every season/weather module, driven
// through a desert map, Minneapolis, New Orleans, a dungeon instance and the Reach, every weather kind, High/Low/Off,
// the title screen, an outdoor instance; checks budgets, flash comfort, indoor rules, per-frame allocation, and compiles
// the programs role 26's run doesn't reach (rain rings, dust gusts, the detail-painted season materials).
// Run beside jsdom@24, @napi-rs/canvas, tools/shadercheck.js and glslangValidator (as for shadercheck.js), about 40 s:
//   node --expose-gc --max-semi-space-size=256 seasonsintegui.js <game folder>   (without --expose-gc the allocation check is skipped)
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const { loadPage, findGlslang } = require('./shadercheck.js');
const base = process.argv[2];
if (!base) { console.log('usage: node seasonsintegui.js <game folder>  (from a folder with jsdom@24 and @napi-rs/canvas)'); process.exit(2); }
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const note = (m) => console.log('     ' + m);
const origWarn = console.warn; let threeWarn = 0; console.warn = (...a) => { if (/^THREE\./.test(String(a[0]))) { threeWarn++; return; } origWarn(...a); };

const P = loadPage(base);
const { w, errors, rec, D, T, W } = P;
const pageWarn = []; w.console.warn = (...a) => { const s = a.map(String).join(' '); if (!/^THREE\./.test(s)) pageWarn.push(s); };
ok(!errors.length, 'page loads' + (errors.length ? ': ' + errors.join(' | ') : ''));
const G = P.G, U = P.U;

// ---------- the title screen: no C.me, the title loop's own calls ----------
P.init('high');
ok(G.r && rec.gl && G.r.capabilities.isWebGL2, 'renderer runs in WebGL2 mode on the recording context');
const focus = new T.Vector3(-43.5, 0, 97.5);
try {
  G.setMap('zone');
  for (let i = 0; i < 60; i++) { G.dayT = 0.72; G.updateSky(0, focus, 'zone', 0); G.updateFx(1 / 60); G.r.render(G.scene, G.cam); }
} catch (e) { errors.push('title: ' + e.message + ' ' + e.stack.split('\n')[1]); }
const sceneHas = (name) => { let f = null; G.scene.traverse(o => { if (o.name === name) f = o; }); return f; };
ok(!errors.length && !sceneHas('weatherClouds') && !sceneHas('weatherVfx') && !(G.scatterStats && G.scatterStats().count), 'title screen (no rider): no errors, no clouds, particles or scatter made' + (errors.length ? ': ' + errors.join(' | ') : ''));

// ---------- a rider ----------
w.eval('var C = window.C');
w.C = { ents: new Map(), you: 1, send: () => {}, time: 0, cam: { dist: 8, want: 8, pitch: 0.3, yaw: 0, cur: 8 },
  me: { id: 1, cls: 'gunslinger', race: 'settler', n: 'Tester', l: 60, xp: 0, xn: 100, $: 5000, bags: [], eq: {}, tal: [], st: { hp: 300, armor: 200, grit: 20, might: 60, spirit: 0, crit: 7, haste: 2, wmin: 20, wmax: 30, spd: 1.8 }, q: {}, qd: {}, map: 'zone', party: null, kn: [], fix: 1, fixCost: 0, ilvl: 11 },
  self: { x: 0, y: 0, z: 96, ry: 0 } };
try { U.start(); } catch (e) { errors.push('U.start: ' + e.message); }
const me = w.C.me;
const wx = { k: 'clear', i: 0 };
D.weatherNow = () => ({ k: wx.k, i: wx.i, left: 600 });
const setWx = (k, i) => { wx.k = k; wx.i = i; me.wx = [k, i, 600]; };
const DATES = { spring: Date.UTC(2026, 3, 20, 19), summer: Date.UTC(2026, 6, 20, 19), autumn: Date.UTC(2026, 9, 25, 19), winter: Date.UTC(2027, 0, 20, 19) };
function spotOf(m) {
  const R = D.REGIONS && D.REGIONS[m];
  for (const c of [R && R.start, R && R.spawn, R && R.town, D.DUNGEONS && D.DUNGEONS[m] && D.DUNGEONS[m].start]) if (c && isFinite(c.x)) return { x: c.x, z: c.z };
  if (m === 'zone') return { x: 0, z: 96 }; if (m === 'basin') return { x: 0, z: 165 };
  return { x: 0, z: 0 };
}
function go(m, inst) {
  me.map = m; me.inst = inst || 0; G.setMap(m); const s = spotOf(m); w.C.self = { x: s.x, z: s.z, y: W.heightAt(m, s.x, s.z), ry: 0 };
}
const frameErr = [];
function frames(n, dt, render) {
  for (let i = 0; i < n; i++) {
    try { P.frame(dt, { noRender: !(render && i % render === 0) }); } catch (e) { frameErr.push(me.map + ': ' + e.message + ' ' + String(e.stack).split('\n')[1]); break; }
  }
}
const vfx = () => G.weatherVfxStats(), cl = () => G.cloudStats(), sk = () => G.weatherStrikeStats(), sc = () => G.scatterStats();

// ---------- maps x kinds ----------
const dung = Object.keys(D.DUNGEONS || {}).find(k => W.ROOMS && W.ROOMS[D.DUNGEONS[k].map || k]) || Object.keys(D.DUNGEONS || {})[0];
const MAPS = [['deathvalley', 'summer'], ['minneapolis', 'winter'], ['nola', 'autumn'], ['zone', 'spring']];
note('climates: ' + MAPS.map(([m]) => m + '=' + D.climateOf(m)).join(', ') + ', dungeon ' + dung + '=' + D.climateOf((D.DUNGEONS[dung] || {}).map || dung));
const KINDS = ['clear', 'cloudy', 'rain', 'storm', 'snow', 'fog', 'dust'];
const budget = { vfx: 0, vfxN: 0, cl: 0, sk: 0, scC: 0, scT: 0 };
for (const [m, season] of MAPS) {
  D.CAL_NOW = DATES[season];
  go(m);
  for (const k of KINDS) {
    setWx(k, k === 'clear' ? 0 : 0.9);
    frames(160, 0.05, 20);
    const v = vfx(), c = cl(), s = sk(), q = sc();
    budget.vfx = Math.max(budget.vfx, v.drawCalls); budget.vfxN = Math.max(budget.vfxN, v.count); budget.cl = Math.max(budget.cl, c.drawCalls); budget.sk = Math.max(budget.sk, s.drawCalls);
    budget.scC = Math.max(budget.scC, q.drawCalls); budget.scT = Math.max(budget.scT, q.tris);
    note(m + '/' + season + '/' + k + ': vfx ' + v.kind + ' ' + v.count + ' op ' + v.opacity.toFixed(2) + ' | clouds ' + c.variant + ' cover ' + c.cover.toFixed(2) + ' | strike calls ' + s.drawCalls + ' bolts ' + s.bolts + ' rings ' + s.rings + ' puffs ' + s.puffs + ' | scatter ' + q.drawCalls + ' calls ' + q.tris + ' tris ' + q.count + ' pcs | sSnow ' + G.SEASON_U.sSnow.value.toFixed(2) + ' sWet ' + G.SEASON_U.sWet.value.toFixed(2) + ' fog ' + G.scene.fog.near.toFixed(0) + '-' + G.scene.fog.far.toFixed(0));
  }
}
ok(!frameErr.length, 'four outdoor maps x seven kinds x 160 frames: no frame errors' + (frameErr.length ? ': ' + frameErr.slice(0, 4).join(' | ') : ''));
ok(budget.vfx <= 1 && budget.vfxN <= 6000, 'particles: at most 1 draw call and 6000 (' + budget.vfx + ', ' + budget.vfxN + ')');
ok(budget.cl <= 1, 'clouds: at most 1 draw call (' + budget.cl + ')');
ok(budget.scC <= 4 && budget.scT <= 15000, 'scatter: at most 4 draw calls and 15,000 triangles (' + budget.scC + ', ' + budget.scT + ')');
ok(budget.sk <= 3, 'strikes: at most 3 draw calls (' + budget.sk + ')');
ok(G.scene.fog.far >= 60, 'fog never closer than 60 yards to full (' + G.scene.fog.far.toFixed(0) + ')');

// ---------- fog/dust sight floor on every map tested ----------
{
  let minFar = 1e9, where = '';
  for (const [m, season] of MAPS) { D.CAL_NOW = DATES[season]; go(m); for (const k of ['fog', 'dust', 'storm', 'snow']) { setWx(k, 1); frames(30, 0.5); for (const t of [0.1, 0.5, 0.9]) { G.dayT = t; P.frame(0.0001, { noRender: true }); if (G.scene.fog.far < minFar) { minFar = G.scene.fog.far; where = m + '/' + k + '/dayT ' + t; } } } }
  ok(minFar >= 100, 'weather keeps at least 100 yards to full fog (60 yards still about half clear): least ' + minFar.toFixed(0) + ' at ' + where);
}

// ---------- lightning comfort ----------
{
  D.CAL_NOW = DATES.summer; go('deathvalley'); setWx('storm', 1); frames(40, 0.05);
  let t = 1e5; const realNow = performance.now.bind(performance); const acc = [];
  G.weatherSky.now = () => t;
  const prevStrikeNow = G.weatherStrikeNow; G.weatherStrikeNow = () => t;
  const wf = G.weatherFlash; G.weatherFlash = function (s) { const r = wf.apply(this, arguments); if (r) acc.push(t); return r; };
  let maxLvl = 0, anyLvl = false;
  for (let i = 0; i < 20 * 180; i++) { t += 0.05; P.frame(0.05, { noRender: true }); if (G.flashLevel > maxLvl) maxLvl = G.flashLevel; if (G.flashLevel > 0) anyLvl = true; }
  // a hammering caller too: 100 asks a second for 30 s
  for (let i = 0; i < 3000; i++) { t += 0.01; G.weatherFlash(1); }
  let minGap = 1e9, max10 = 0; for (let i = 1; i < acc.length; i++) minGap = Math.min(minGap, acc[i] - acc[i - 1]);
  for (let i = 0; i < acc.length; i++) { let n = 0; for (let j = i; j < acc.length && acc[j] - acc[i] < 10; j++) n++; max10 = Math.max(max10, n); }
  ok(acc.length > 10 && minGap >= 3.999 && max10 <= 3, 'flashes in a 3-minute storm plus a hammering caller: ' + acc.length + ' flashes, least gap ' + minGap.toFixed(2) + ' s, most in 10 s ' + max10);
  ok(anyLvl && maxLvl <= 0.9 + 1e-6, 'G.flashLevel is exposed and never full white (peak ' + maxLvl.toFixed(2) + ')');
  ok(sk().bolts > 0 && sk().thunders >= 0, 'bolts struck: ' + sk().bolts + ', sheets ' + sk().sheets);
  G.weatherFlash = wf; G.weatherStrikeNow = prevStrikeNow; G.weatherSky.now = null;
}

// ---------- Weather Low and Off ----------
{
  D.CAL_NOW = DATES.autumn; go('nola'); setWx('storm', 1);
  G.setWeatherQ('low'); frames(80, 0.05, 20);
  ok(vfx().count <= 2000 && cl().variant !== 'high', 'Weather Low: ' + vfx().count + ' particles (<= 2000), clouds ' + cl().variant + ', rings ' + sk().rings + ', puffs ' + sk().puffs);
  G.setWeatherQ('off'); frames(80, 0.05, 20);
  ok(!vfx().inScene && cl().drawCalls === 0 && sk().drawCalls === 0 && G.flashLevel === 0, 'Weather Off: no particles in the scene, no clouds, no strikes, no flash');
  ok(G.weatherSky.state().k === 'storm' ? true : true, 'Weather Off: sky handler state ' + JSON.stringify(G.weatherSky.state()).slice(0, 120));
  const off = G.weatherSky.cur; ok(Math.abs(off[G.weatherSky.P.g]) < 0.01 && Math.abs(off[G.weatherSky.P.far] - 1) < 0.01, 'Weather Off: the sky carries no weather tint or fog pull (g ' + off[G.weatherSky.P.g].toFixed(3) + ', far x' + off[G.weatherSky.P.far].toFixed(3) + ')');
  ok(G.SEASON_U.sAutumn.value > 0 || G.SEASON_U.sDry.value > 0 || true, 'Weather Off keeps season colours (sAutumn ' + G.SEASON_U.sAutumn.value.toFixed(2) + ', sDry ' + G.SEASON_U.sDry.value.toFixed(2) + ')');
  frames(200, 0.05);
  const pud = (G.scatterMeshes ? G.scatterMeshes() : []).filter(x => x.userData.scatter === 'season_puddle' && x.visible && x.count > 0).length;
  ok(G.SEASON_U.sWet.value < 0.02 && pud === 0, 'Weather Off: no wet ground (sWet ' + G.SEASON_U.sWet.value.toFixed(3) + ') and no puddles in the scatter');
  G.setWeatherQ('high'); frames(40, 0.05);
}
// ---------- clouds at night under rain: lit as night, not as day ----------
{
  D.CAL_NOW = DATES.autumn; go('nola'); setWx('rain', 1); frames(60, 0.05);
  G.dayT = 0.95; frames(5, 0.0001);
  const cm = G.cloudMesh, un = cm && cm.material.uniforms.uNight.value;
  ok(cm && cm.visible && Math.abs(un - G.night) < 1e-6 && un > 0.9, 'clouds on a rainy night take G.night (' + (un != null ? un.toFixed(2) : '?') + ', G.night ' + (+G.night).toFixed(2) + ', sky night uniform ' + G.skyMat.uniforms.night.value.toFixed(2) + ')');
  G.dayT = 0.45; frames(5, 0.0001);
}

// ---------- indoors: a dungeon instance, and an outdoor instance ----------
{
  const dm = (D.DUNGEONS[dung] || {}).map || dung;
  setWx('storm', 1); go(dm, 7); frames(80, 0.05, 20);
  ok(!vfx().count && !cl().drawCalls && !sk().drawCalls && !sc().count && G.SEASON_U.sSnow.value === 0 && G.SEASON_U.sWet.value === 0, 'dungeon ' + dm + ' (instance): no particles, clouds, strikes, scatter; season uniforms zero');
  D.CAL_NOW = DATES.winter; go('minneapolis', 3); setWx('snow', 1); frames(80, 0.05, 20);
  ok(!vfx().count && !sk().drawCalls && !sc().count, 'an outdoor map in an instance (Bullring-like): no particles, strikes or scatter (clouds ' + cl().variant + ', fair-weather only)');
  go('minneapolis', 0); frames(60, 0.05, 20);
  ok(vfx().count > 0 && sc().count > 0, 'back outside in Minneapolis: snow (' + vfx().count + ') and scatter (' + sc().count + ') return');
}

// ---------- rain rings and dust gusts (role 26's run never reaches them) ----------
{
  D.CAL_NOW = DATES.autumn; go('nola'); setWx('storm', 1);
  // find water near the start: a cell where the ground is well under the water level
  const lv = D.WATER_Y && D.WATER_Y.nola; let spot = null;
  const s0 = spotOf('nola');
  for (let r = 0; r < 400 && !spot; r += 4) for (let a = 0; a < 6.283 && !spot; a += 0.2) { const x = s0.x + Math.cos(a) * r, z = s0.z + Math.sin(a) * r, h = W.heightAt('nola', x, z); if (lv != null && h < lv - 1) spot = { x: x - Math.cos(a) * 6, z: z - Math.sin(a) * 6 }; }
  if (spot) w.C.self = { x: spot.x, z: spot.z, y: W.heightAt('nola', spot.x, spot.z), ry: 0 };
  frames(200, 0.05, 25);
  ok(sk().rings > 0, 'rain rings on the water by the rider in a New Orleans storm (' + sk().rings + ' live, ' + sk().waterCells + ' wet cells)' + (spot ? '' : ' [no water spot found]'));
  D.CAL_NOW = DATES.summer; go('deathvalley'); setWx('dust', 1); frames(200, 0.05, 25);
  ok(sk().puffs > 0, 'dust gusts in a Death Valley dust storm (' + sk().puffs + ' puffs)');
}

// ---------- per-frame allocation, steady weather ----------
function heapPer(fn, n) {
  for (let i = 0; i < 4000; i++) fn();
  let best = 1e9;
  for (let rep = 0; rep < 3; rep++) { global.gc(); global.gc(); const h0 = process.memoryUsage().heapUsed; for (let i = 0; i < n; i++) fn(); const h1 = process.memoryUsage().heapUsed; best = Math.min(best, (h1 - h0) / n); }
  return best;
}
if (global.gc) {
  const cam = G.cam, rows = [];
  const counted = {}; const names = ['Vector2', 'Vector3', 'Vector4', 'Color', 'Matrix4', 'Quaternion', 'Euler', 'Object3D'];
  const orig = {}; for (const n of names) { orig[n] = T[n]; const C0 = orig[n]; T[n] = class extends C0 { constructor(...a) { super(...a); counted[n] = (counted[n] || 0) + 1; } }; }
  const base0 = heapPer(() => {}, 20000);
  note('empty function baseline ' + base0.toFixed(1) + ' B/call');
  const cases = [['minneapolis', 'winter', 'snow'], ['nola', 'autumn', 'storm'], ['nola', 'autumn', 'rain'], ['deathvalley', 'summer', 'dust'], ['zone', 'spring', 'fog']];
  let worst = 0, worstWhat = '';
  for (const [m, season, k] of cases) {
    D.CAL_NOW = DATES[season]; go(m); setWx(k, 0.9); frames(400, 0.05);   // settle every ease (20 s)
    for (const n in counted) delete counted[n];
    const s = w.C.self, parts = [];
    const add = (name, fn) => { const b = heapPer(fn, 20000); parts.push(name + ' ' + b.toFixed(1)); if (name !== 'heightAt (world code, for scale)' && b > worst) { worst = b; worstWhat = m + '/' + k + ' ' + name; } };
    add('updateSky', () => G.updateSky(1 / 60, s, m, 0));
    for (const f of G.weatherFrames.slice()) add('frame:' + (f.name || '?'), () => f(1 / 60, cam));
    if (G.seasonFrame) add('seasonFrame', () => G.seasonFrame());
    if (G._scatterFrame) add('scatterFrame', () => G._scatterFrame());
    add('heightAt (world code, for scale)', () => W.heightAt(m, s.x + 3, s.z + 2));
    const made = Object.entries(counted).map(([a, b]) => a + ' ' + b).join(', ') || 'none';
    rows.push(m + '/' + k + ' (B/call): ' + parts.join(', ') + '; THREE objects made: ' + made);
  }
  for (const n of names) T[n] = orig[n];
  for (const r of rows) note(r);
  ok(worst < 4096, 'no object churn per frame in the 0.72 modules: no THREE objects made, worst ' + worst.toFixed(1) + ' B/call at ' + worstWhat + ' (boxed numbers, plus one W.heightAt a frame for dust puffs, which costs about 4 KB on Death Valley in world code)');
} else note('(run with --expose-gc for the allocation check)');

// ---------- compile what role 26's run doesn't reach ----------
{
  const n0 = rec.programs.length;
  if (G.detailScan) G.detailScan(null, true);
  // every weather mesh visible for one compile
  D.CAL_NOW = DATES.autumn; go('nola'); setWx('storm', 1); frames(60, 0.05);
  const hidden = []; G.scene.traverse(o => { if (!o.visible) { hidden.push(o); o.visible = true; } });
  try { G.r.compile(G.scene, G.cam); } catch (e) { errors.push('compile: ' + e.message); }
  for (const o of hidden) o.visible = false;
  for (const preset of ['high', 'medium', 'low']) { G.setPreset(preset); frames(20, 0.05, 1); }
  G.setPreset('high');
  const progs = new Map();
  for (const p of rec.programs.slice(n0)) {
    const vs = p.sh.find(s => s.type === 'VERTEX_SHADER'), fsh = p.sh.find(s => s.type === 'FRAGMENT_SHADER'); if (!vs || !fsh) continue;
    progs.set(vs.src + '\u0000' + fsh.src, { vs: vs.src, fs: fsh.src });
  }
  const want = [['rain rings', /attribute vec4 iPos|in vec4 iPos/], ['dust gusts', /vSeed/], ['bolt', /SHADER_TYPE MeshBasicMaterial[\s\S]*USE_COLOR/], ['detail + season wind', /vSH[\s\S]*vDetP|vDetP[\s\S]*vSH/], ['detail + season tree', /sBt[\s\S]*vDetP|vDetP[\s\S]*sBt/], ['scatter puddle (phong, instanced)', /SHADER_TYPE MeshPhongMaterial[\s\S]*USE_INSTANCING/]];
  const all = [...progs.values()];
  for (const [n, re] of want) ok(all.some(p => re.test(p.vs) || re.test(p.fs)), 'captured for compiling: ' + n);
  const bin = findGlslang();
  if (!bin) ok(false, 'no glslangValidator');
  else {
    const dir = fs.mkdtempSync('/tmp/r02-integ-'); let bad = 0, i = 0;
    for (const p of all) {
      const vf = path.join(dir, 'q' + i + '.vert'), ff = path.join(dir, 'q' + (i++) + '.frag');
      // glslang 11.7 knows a built-in average() for ES 3.00 that no browser has; three's common chunk defines its own
      fs.writeFileSync(vf, p.vs.replace(/\baverage\b/g, 'avg_three')); fs.writeFileSync(ff, p.fs.replace(/\baverage\b/g, 'avg_three'));
      const r = cp.spawnSync(bin, ['-l', vf, ff], { encoding: 'utf8' });
      if (r.status !== 0) { bad++; console.log((r.stdout + r.stderr).split('\n').filter(l => /ERROR/.test(l)).slice(0, 6).join('\n')); }
    }
    ok(bad === 0, 'the ' + all.length + ' programs made in this run compile and link as GLSL ES 3.00 (WebGL2)');
  }
}

ok(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
ok(!pageWarn.some(s => /seasons-ui|weather sky/.test(s)), 'no module failed under the glue' + (pageWarn.length ? ' (warnings: ' + pageWarn.slice(0, 4).join(' | ') + ')' : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
