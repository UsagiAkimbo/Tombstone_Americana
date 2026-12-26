// 0.72 seasons and weather: the performance test (role 27, QA performance). docs/SEASONS.md "Budgets".
// Loads the REAL page in jsdom (every script but main.js, the real js/gfx.js with a stand-in WebGL renderer, region
// files served from the project folder), builds real maps, rides a rider round in a circle with the camera behind and
// runs frames the way js/main.js does (updateSky, updateFx, render, UI.frame). For every weather kind at Weather High,
// Low and Off on Minneapolis in winter, the Hudson in autumn, New Orleans in a summer storm, the Reach in spring dust
// and a dungeon it measures, against the budgets:
//   - draw calls and triangles the 0.72 objects add (counted the way the renderer would: visible, in the frustum,
//     instances x index count), and each module's own stats (G.weatherVfxStats, G.weatherStrikeStats, G.cloudStats,
//     G.scatterStats); lights added; scene objects added against the starting scene;
//   - CPU ms per frame of all season and weather work (G.updateSky's weather part, the G.weatherFrames, the U.frame
//     wrappers: the 0.5 s glue tick, the season easing, scatter fill slices and fade-in): median and worst of 600 frames;
//   - allocations per frame of that work (THREE Vector2/3/4, Color, Matrix4, Quaternion, Euler and Float32Array
//     constructors counted, plus V8's sampling heap profiler, attributed to the 0.72 file that asked for the memory);
//   - the worst single-frame spikes: first build, weather change, quality change, map change, indoors and out, scatter
//     refresh while riding;
//   - shader cost estimates: what the season patch adds to the ground shader (texture fetches, noise hashes per pixel,
//     high and low preset), the cloud dome's hashes per pixel (its own branches worked out per pixel), and the screen
//     area the rain, snow and dust quads and the dust gust puffs cover (overdraw at 1920 x 1080).
// Usage (from a folder with jsdom@24 and @napi-rs/canvas, e.g. /home/user/tools):
//   node seasonsperf.js /path/to/SundownReach            full run (a few minutes)
//   QUICK=1 node seasonsperf.js /path/to/SundownReach    fewer frames and kinds (a smoke test)
//   GL=1 ...                                             also compile and time the real ground shader on Mesa's software
//                                                        renderer (needs Xvfb, Mesa llvmpipe and python3; optional)
// Prints PASS / FAIL lines and ALL PASS. Exit code 1 on any FAIL.
'use strict';
const base = process.argv[2];
if (!base) { console.log('usage: node seasonsperf.js /path/to/SundownReach'); process.exit(2); }
const fs = require('fs'), path = require('path');
const jsdom = require('jsdom'); const { JSDOM } = jsdom;
const { createCanvas } = require('@napi-rs/canvas');
const { performance: perf } = require('perf_hooks');
const inspector = require('inspector');
const QUICK = !!process.env.QUICK;
const FRAMES = +process.env.FRAMES || (QUICK ? 240 : 600), WARM = QUICK ? 60 : 120;
const OUT = process.env.OUT || path.join(require('os').tmpdir(), 'seasonsperf');   // OUT=<folder> for the table, results and captured GLSL
try { fs.mkdirSync(OUT, { recursive: true }); } catch (e) { }

// ---------------------------------------------------------------------------------------------------------------------
// the page
// ---------------------------------------------------------------------------------------------------------------------
const html = fs.readFileSync(base + '/index.html', 'utf8').replace(/<script[^>]*><\/script>/g, '');
const LOADS = [], MISS = [];
class LocalLoader extends jsdom.ResourceLoader {   // js/terrain/*.js, js/beasts/*.js and the like come from the project folder
  fetch(url) { const u = new URL(url), f = base + decodeURIComponent(u.pathname); if (u.hostname === 'example.test' && fs.existsSync(f) && fs.statSync(f).isFile()) { LOADS.push(u.pathname); return Promise.resolve(fs.readFileSync(f)); } MISS.push(url); return Promise.reject(new Error('not served: ' + url)); }
}
const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.test/', resources: new LocalLoader() });
const w = dom.window;
w.HTMLCanvasElement.prototype.getContext = function (t) { if (t !== '2d') return null; if (!this._c) this._c = createCanvas(this.width || 300, this.height || 150); if (this._c.width !== this.width || this._c.height !== this.height) { this._c.width = this.width; this._c.height = this.height; } const cx = this._c.getContext('2d'); if (!cx._wrapped) { const di = cx.drawImage.bind(cx); cx.drawImage = (im, ...a) => { try { di(im && im._c ? im._c : im, ...a); } catch (e) { } }; cx._wrapped = 1; } return cx; };
w.HTMLCanvasElement.prototype.toDataURL = function () { return this._c ? this._c.toDataURL() : 'data:,'; };
Object.defineProperty(w, 'innerWidth', { value: 1920, configurable: true }); Object.defineProperty(w, 'innerHeight', { value: 1080, configurable: true });
const errors = []; w.addEventListener('error', (e) => errors.push((e.filename || '') + ': ' + e.message));
const runSrc = (src, name) => { const sc = w.document.createElement('script'); sc.textContent = src + '\n//# sourceURL=' + name; w.document.body.appendChild(sc); };
const read = (f) => fs.readFileSync(base + '/' + f, 'utf8');
const order = [...read('index.html').matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
// holidays/packs.js writes its pack scripts with document.write while the page parses: run them in place, in order
w.document.write = (h) => { for (const m of String(h).matchAll(/src="([^"]+)"/g)) runSrc(read(m[1]), m[1]); };
// the work clock is wall time. A frame whose process CPU time falls well short of its wall time had the page thread
// waiting on other programs sharing this machine; one whose CPU time runs well over it had V8's helper threads busy
// (parallel garbage collection or compilation) with the main thread waiting. Both are left out of the worst-frame figures
// like a frame a reported garbage collection landed in (all are counted and printed)
const clk = () => perf.now();
const CLOCK = 'wall time; frames the OS took the thread away from left out';
const cpuNow = () => { const u = process.cpuUsage(); return (u.user + u.system) / 1000; };
w.__now = clk;
w.__alloc = { n: 0, by: {} };
w.eval('var C = window.C');
w.C = { ents: new Map(), you: 1, send: () => {}, me: null, self: { x: 0, y: 0, z: 96, ry: 0 }, time: 0, cam: { dist: 8, want: 8, cur: 8, yaw: 0, pitch: 0.32 } };

const SEASON_PAGE = ['js/season-palette.js', 'js/season-plants-model.js', 'js/season-scatter-model.js', 'js/season-content-gfx.js', 'js/seasons-gfx.js', 'js/weather-sky.js', 'js/weather-clouds.js', 'js/weather-vfx.js', 'js/weather-strike.js', 'js/weather-audio.js', 'js/season-ambience.js', 'js/season-scatter.js', 'js/seasons-ui.js'];
const SEASON_FILES = SEASON_PAGE.concat(['shared/seasons.js', 'shared/seasons-fish.js', 'shared/seasons-plants.js', 'shared/seasons-creatures.js', 'shared/weather-play.js']);
// the stand-in renderer: everything the page asks of it, drawing nothing
const FAKE_RENDERER = `(function(){ window.__RealWebGLRenderer = THREE.WebGLRenderer; const info = { render: { calls: 0, triangles: 0, frame: 0 }, memory: {}, programs: [] };
  THREE.WebGLRenderer = function (o) { const t = { domElement: (o && o.canvas) || document.createElement('canvas'), shadowMap: { enabled: false, type: 0 }, info,
    capabilities: { isWebGL2: true, maxTextures: 16, getMaxAnisotropy: () => 8 }, outputColorSpace: '', toneMapping: 0, toneMappingExposure: 1, _pr: 1,
    setPixelRatio(v) { this._pr = v; }, getPixelRatio() { return this._pr; }, setSize(a, b) { this._w = a; this._h = b; }, render() {}, compile() {}, dispose() {}, getContext() { return null; } };
    return new Proxy(t, { get: (o, k) => k in o ? o[k] : () => undefined }); };
})();`;
// timers around the game's own frame functions, put in BEFORE the season modules wrap them: what the season wrappers add
// on top is the 0.72 cost (total minus base). They are made here, in Node's context, not in the page's: V8 never inlines a
// function from another context, so these frames always show on the stack and mark "the older game's own work" for the
// CPU and heap attribution (a page-side wrapper would vanish into its caller once optimised).
function installBaseHooks() {
  const P = w.__P = { sky: { t: 0, a: 0 }, fx: { t: 0, a: 0 }, ui: { t: 0, a: 0 } }, A = w.__alloc;
  const wrap = (obj, key, acc) => { const b = obj[key]; obj[key] = function __r27base() { const t = clk(), a = A.n; const r = b.apply(this, arguments); acc.t += clk() - t; acc.a += A.n - a; return r; }; };
  wrap(w.eval('GFX'), 'updateSky', P.sky); wrap(w.eval('GFX'), 'updateFx', P.fx); wrap(w.eval('UI'), 'frame', P.ui);
}
const tLoad = perf.now();
for (const f of order) {
  if (/(^|\/)main\.js$/.test(f)) continue;
  if (f === SEASON_PAGE.find(x => order.includes(x))) installBaseHooks();
  runSrc(read(f), f);
  if (/three(\.min)?\.js$/.test(f)) runSrc(FAKE_RENDERER, 'r27-renderer');
}
const cssTxt = read('style.css'); const stEl = w.document.createElement('style'); stEl.textContent = cssTxt; w.document.head.appendChild(stEl);

// ---------------------------------------------------------------------------------------------------------------------
// results
// ---------------------------------------------------------------------------------------------------------------------
let failed = 0, warned = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; return c; };
const warn = (m) => { console.log('WARN ' + m); warned++; };
const info = (m) => console.log('     ' + m);
const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
const median = (a) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
const pct = (a, p) => { if (!a.length) return 0; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
const md = []; const mdRow = (cells) => md.push('| ' + cells.join(' | ') + ' |');

ok(!errors.length, 'the real page loads (every script but main.js) with the 0.72 modules' + (errors.length ? ': ' + errors.slice(0, 4).join(' | ') : '') + ' (' + Math.round(perf.now() - tLoad) + ' ms)');
const G = w.eval('GFX'), U = w.eval('UI'), D = w.WWD, Wd = w.WWW, T = w.THREE, P = w.__P;
ok(SEASON_PAGE.filter(f => f !== 'js/season-content-gfx.js').every(f => order.includes(f)) && typeof G.seasonApply === 'function' && typeof G.weatherVfxStats === 'function' && typeof G.weatherStrikeStats === 'function' && typeof G.cloudStats === 'function' && typeof G.scatterStats === 'function' && typeof G.setWeatherQ === 'function',
  'index.html loads the 0.72 page modules (' + SEASON_PAGE.filter(f => order.includes(f)).length + ') and each exposes its stats');

// ---- the game, as G.init builds it ----
const tInit = perf.now();
try { G.init(w.document.createElement('canvas'), 'high'); } catch (e) { errors.push('G.init: ' + e.stack); }
ok(G.scene && G.r && !errors.length, 'GFX.init builds the Reach with the stand-in renderer (' + Math.round(perf.now() - tInit) + ' ms)' + (errors.length ? ': ' + errors.slice(-2).join(' | ') : ''));
const me = {
  id: 1, cls: 'gunslinger', race: 'settler', n: 'Tester', l: 30, xp: 0, xn: 100, $: 5000, bags: [], eq: {}, tal: [],
  st: { hp: 300, armor: 200, grit: 20, might: 60, spirit: 0, crit: 7, haste: 2, wmin: 20, wmax: 30, spd: 1.8 }, q: {}, qd: {}, map: 'zone', inst: 0, party: null, kn: [], fix: 1, fixCost: 0, ilvl: 30, wx: ['clear', 0, 1200]
};
w.C.me = me;
try { U.start(); } catch (e) { errors.push('U.start: ' + e.message); }
if (w.MINIMAP && !w.document.querySelector('#mini .mm-wrap')) { try { w.MINIMAP.build(); } catch (e) { } }

// ---- allocation counters (after load: modules look THREE.X up when they call it) ----
const COUNTED = ['Vector2', 'Vector3', 'Vector4', 'Color', 'Matrix4', 'Matrix3', 'Quaternion', 'Euler', 'Box3', 'Sphere', 'Ray', 'Object3D'];
for (const k of COUNTED) {
  const Orig = T[k]; if (!Orig) continue;
  T[k] = new Proxy(Orig, { construct(t, a, nt) { w.__alloc.n++; w.__alloc.by[k] = (w.__alloc.by[k] || 0) + 1; return Reflect.construct(t, a, nt === T[k] ? t : nt); } });
}
w.eval(`(function(){ const A = window.__alloc; for (const k of ['Float32Array', 'Uint16Array', 'Uint32Array', 'Float64Array', 'Int16Array']) { const O = window[k];
  window[k] = new Proxy(O, { construct(t, a, nt) { A.n++; A.by[k] = (A.by[k] || 0) + 1; return Reflect.construct(t, a, nt === window[k] ? t : nt); } }); } })();`);
const allocNow = () => w.__alloc.n;

// ---------------------------------------------------------------------------------------------------------------------
// what the renderer would draw
// ---------------------------------------------------------------------------------------------------------------------
const SEASON_NAMES = /^(weatherVfx|weatherBolt|weatherRainRings|weatherDustGusts|weatherClouds|scatter:)/;
const frustum = new T.Frustum(), pv = new T.Matrix4();
function drawStats(filterSeason) {   // filterSeason: true = only 0.72 objects, false = everything else
  const cam = G.cam; cam.updateMatrixWorld(); pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frustum.setFromProjectionMatrix(pv);
  const out = { calls: 0, tris: 0, shadowCalls: 0, objects: [], lights: 0 };
  const visit = (o, season) => {
    if (!o.visible) return;
    const isS = season || SEASON_NAMES.test(o.name || '');
    if (o.isLight) out.lights++;
    if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material && (filterSeason == null || filterSeason === isS)) {
      let inView = true;
      if (o.frustumCulled) { try { inView = o.isSprite ? frustum.intersectsSprite(o) : frustum.intersectsObject(o); } catch (e) { inView = true; } }
      if (inView) {
        const g = o.geometry, idx = g.index, n = idx ? idx.count : (g.attributes.position ? g.attributes.position.count : 0);
        const cnt = Math.min(n, g.drawRange ? g.drawRange.count : Infinity);
        const inst = o.isInstancedMesh ? o.count : (g.isInstancedBufferGeometry ? Math.min(g.instanceCount, Infinity) : 1);
        if (cnt > 0 && inst > 0) {
          const calls = Array.isArray(o.material) ? Math.max(1, g.groups.length) : 1;
          out.calls += calls; const tris = o.isMesh ? Math.floor(cnt / 3) * inst : 0; out.tris += tris;
          if (o.castShadow && G.sun && G.sun.castShadow) out.shadowCalls += calls;
          if (isS) out.objects.push((o.name || o.type) + ' ' + tris + ' tris' + (inst > 1 ? ' (' + inst + ' instances)' : ''));
        }
      }
    }
    for (const c of o.children) visit(c, isS);
  };
  visit(G.scene, false);
  return out;
}
const addedBy = [];
const sceneStart = new Set(G.scene.children); let lightsStart = 0; G.scene.traverse(o => { if (o.isLight) lightsStart++; });

// ---------------------------------------------------------------------------------------------------------------------
// the heap sampler: bytes asked for by each 0.72 file (the first non-three.js frame on the stack owns the bytes)
// ---------------------------------------------------------------------------------------------------------------------
const sess = new inspector.Session(); sess.connect();
const post = (m, p) => { let res, err; sess.post(m, p || {}, (e, r) => { err = e; res = r; }); if (err) throw err; return res; };
let heapOn = false;
try { post('HeapProfiler.enable'); heapOn = true; } catch (e) { heapOn = false; }
const SCRIPT = {};   // scriptId -> the name in its sourceURL (jsdom reports the page's address as every script's url)
sess.on('Debugger.scriptParsed', (m) => { SCRIPT[m.params.scriptId] = m.params.url; });
try { post('Debugger.enable'); } catch (e) { }
function heapStart() { if (!heapOn) return; try { post('HeapProfiler.startSampling', { samplingInterval: 256, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); } catch (e) { try { post('HeapProfiler.startSampling', { samplingInterval: 256 }); } catch (e2) { heapOn = false; } } }
const heapFn = {};
// optional CPU profile (PROF=1): what ran inside the worst frame of each run, by function and file
const PROF = !!process.env.PROF; let profBase = 0;
function profStart() { if (!PROF) return; try { post('Profiler.enable'); post('Profiler.setSamplingInterval', { interval: 50 }); post('Profiler.start'); profBase = perf.now(); } catch (e) { } }
function profStop(t0, t3) {
  if (!PROF) return null; let p; try { p = post('Profiler.stop').profile; } catch (e) { return null; }
  const byId = new Map(); for (const n of p.nodes) byId.set(n.id, n);
  const parent = new Map(); for (const n of p.nodes) for (const c of n.children || []) parent.set(c, n.id);
  const name = (n) => { const cf = n.callFrame, f = SCRIPT[cf.scriptId] || cf.url || ''; return (cf.functionName || '(anon)') + ' ' + (/^https?:/.test(f) ? '' : f.replace(/^.*\//, '')) + ':' + (cf.lineNumber + 1); };
  // profile times are microseconds from p.startTime; perf.now() at start ~ p.startTime
  let t = p.startTime; const self = {}, incl = {};
  const lo = (t0 - profBase) * 1000 + p.startTime, hi = (t3 - profBase) * 1000 + p.startTime;
  const fileOf = (n) => { const cf = n.callFrame, f = SCRIPT[cf.scriptId] || cf.url || ''; return /^https?:|^node:|node_modules|jsdom/.test(f) || !f ? '' : f; };
  for (let i = 0; i < p.samples.length; i++) {
    t += p.timeDeltas[i]; if (t < lo || t > hi) continue;
    // owner: the nearest 0.72 frame above the sample, unless the harness's base-hook wrapper (the older game's own frame
    // functions) comes first; older game code called BY 0.72 code (W.heightAt from the scatter, say) is 0.72's cost
    const leaf = byId.get(p.samples[i]); let id = leaf.id, owner = null, older = false;
    while (id != null) { const n = byId.get(id), cf = n.callFrame, f = SCRIPT[cf.scriptId] || cf.url || ''; if (cf.functionName === '__r27base') { older = true; break; } if (SEASON_FILES.includes(f)) { owner = n; break; } id = parent.get(id); }
    if (older) { self['(older game code)'] = (self['(older game code)'] || 0) + 1; continue; }
    if (!owner) { const nm = leaf.callFrame.functionName || '(no frame)'; self[nm] = (self[nm] || 0) + 1; continue; }
    const lf = SCRIPT[leaf.callFrame.scriptId] || leaf.callFrame.url || '';
    const via = leaf === owner ? '' : ' > ' + (/jsdom|nwsapi|SymbolTree|TreeIterator|custom-elements|node_modules/.test(lf) ? 'jsdom DOM' : /three/.test(lf) ? 'three.js ' + (leaf.callFrame.functionName || '') : (leaf.callFrame.functionName || '(anon)') + ' ' + lf.replace(/^.*\//, ''));
    const k = name(owner) + via; incl[k] = (incl[k] || 0) + 1;
  }
  const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => k + ' ' + r2(v * 0.05) + 'ms').join(', ');
  return { self: top(self), incl: top(incl) };
}
function heapStop() {
  if (!heapOn) return null;
  let prof; try { prof = post('HeapProfiler.stopSampling').profile; } catch (e) { return null; }
  const by = {};
  const walk = (n, owner) => {
    const cf = n.callFrame || {}, url = SCRIPT[cf.scriptId] || cf.url || '';
    const f = /^https?:/.test(url) ? '' : url;
    let o = owner;
    if (cf.functionName === '__r27base') o = '(older game code)';                                     // the older game's own frame functions
    else if (SEASON_FILES.includes(f)) o = f;                                            // 0.72 code, and whatever it calls
    else if (!o && f && !/three(\.min)?\.js$/.test(f) && !/^r27-/.test(f) && !/node:|jsdom|node_modules/.test(url)) o = f;   // older code the harness calls
    if (o && SEASON_FILES.includes(o) && f === o && /^G\.(scatterStats|weatherVfxStats|weatherStrikeStats|cloudStats|cloudState|scatterMeshes)$/.test(cf.functionName || '')) o = 'r27-test-api';
    if (n.selfSize) { by[o || '(none)'] = (by[o || '(none)'] || 0) + n.selfSize; if (o && SEASON_FILES.includes(o)) { const fk = o + ':' + (f === o ? (cf.functionName || '(anon)') + '@' + (cf.lineNumber + 1) : (cf.functionName || '(builtin)') + ' in ' + (f || 'builtin')); heapFn[fk] = (heapFn[fk] || 0) + n.selfSize; } }
    for (const c of n.children || []) walk(c, o);
  };
  // walk from the leaves up: owner is the innermost page frame, so walk top-down keeping the deepest page file
  walk(prof.head, null);
  return by;
}

// ---------------------------------------------------------------------------------------------------------------------
// riding and drawing frames like js/main.js
// ---------------------------------------------------------------------------------------------------------------------
const DT = 1 / 60;
const ride = { cx: 0, cz: 0, r: 30, a: 0, speed: 7 };   // yards and yards per second: a run round a circle
function placeRider(map, x, z) { ride.cx = x; ride.cz = z; ride.a = 0; stepRider(map, 0); }
function stepRider(map, dt) {
  ride.a += dt * ride.speed / ride.r;
  const s = w.C.self; s.x = ride.cx + Math.cos(ride.a) * ride.r; s.z = ride.cz + Math.sin(ride.a) * ride.r;
  let h = 0; try { h = Wd.heightAt(map, s.x, s.z); } catch (e) { h = 0; } s.y = isFinite(h) ? h : 0; s.ry = ride.a + Math.PI / 2;
  // the camera behind and above, looking ahead along the path
  const yaw = s.ry, cp = Math.cos(0.32), fx = Math.sin(yaw) * cp, fy = -Math.sin(0.32), fz = Math.cos(yaw) * cp, d = 9;
  G.cam.position.set(s.x - fx * d, s.y + 1.75 - fy * d, s.z - fz * d);
  try { const gy = Wd.heightAt(map, G.cam.position.x, G.cam.position.z) + 0.6; if (G.cam.position.y < gy) G.cam.position.y = gy; } catch (e) { }
  G.cam.lookAt(s.x + fx * 4, s.y + 1.75 + fy * 4, s.z + fz * 4); G.cam.updateMatrixWorld();
}
// one frame; returns the 0.72 work of it: { ms, alloc, tick } (total of the wrapped functions minus the game's own part)
let tickFlag = false;   // the glue's 0.5 s tick always ends by asking the scatter to update: that marks a tick frame
const scatCalls = [];   // the slowest scatter updates of a run, with what the scatter itself says it did
{ const su = G.scatterUpdate; G.scatterUpdate = function () { tickFlag = true; const s0 = G.scatterStats(), c0 = cpuNow(), t = clk(); try { return su.apply(this, arguments); } finally { const d = clk() - t; tickT.scatter += d; if (d > 2) { const s1 = G.scatterStats(); scatCalls.push({ ms: r2(d), cpu: r2(cpuNow() - c0), rebuildMs: s1.ms, builds: s1.builds - s0.builds, fills: s1.fills - s0.fills, pendingBefore: s0.pending, pendingAfter: s1.pending, count: s1.count }); } } }; }
function frame(map, dt) {
  stepRider(map, dt);
  w.C.time += dt;
  const s0 = P.sky.t, f0 = P.fx.t, u0 = P.ui.t, sa0 = P.sky.a, fa0 = P.fx.a, ua0 = P.ui.a;
  const a0 = allocNow(), c0 = cpuNow(), w0 = perf.now(), t0 = w0;
  G.updateSky(dt, w.C.self, map, 0);
  const t1 = clk(), a1 = allocNow();
  G.updateFx(dt);
  const t2 = clk(), a2 = allocNow();
  // (render: nothing to draw here; the clouds' onBeforeRender only moves the dome to the camera)
  U.frame(dt);
  const t3 = clk(), a3 = allocNow(), w3 = t3, cpu = cpuNow() - c0;
  const sky = (t1 - t0) - (P.sky.t - s0), fx = (t2 - t1) - (P.fx.t - f0), ui = (t3 - t2) - (P.ui.t - u0);
  const alloc = (a1 - a0 - (P.sky.a - sa0)) + (a2 - a1 - (P.fx.a - fa0)) + (a3 - a2 - (P.ui.a - ua0));
  const tick = tickFlag; tickFlag = false;
  // descheduled: the process got well under the wall time (other programs ran); VM busy: the process got well over it, so
  // V8's helper threads were working (parallel garbage collection or compilation) and the main thread waited on them
  const wall = w3 - w0, desched = wall > 1 && (cpu < 0.8 * wall || cpu > 1.3 * wall + 0.3);
  return { ms: sky + fx + ui, sky, fx, ui, alloc, tick, t0: w0, t3: w3, wall, desched };
}
// per-module time of the weather frame functions (wrapped in place, names kept for the glue's error log)
const modT = {}; let isoRec = null; const slowStrike = [];
function wrapFrames() {
  const F = G.weatherFrames;
  for (let n = 0; n < F.length; n++) {
    const f = F[n]; if (f._r27) continue;
    const src = String(f); const own = /instanceCount = count|weatherVfx/.test(src) ? 'vfx (r8)' : /lightning\(dt, cam, q, now\)/.test(src) ? 'strike (r9)' : /cur\[COVER\]|setVariant\(\)/.test(src) ? 'clouds (r18)' : 'frame #' + n;
    const acc = modT[own] = modT[own] || { t: 0, n: 0, worst: 0 };
    const isStrike = own === 'strike (r9)';
    const wf = { [f.name || 'onFrame']: function (dt, cam) { const s0 = isStrike ? G.weatherStrikeStats() : null, c0 = cpuNow(), t = clk(); try { return f(dt, cam); } finally { const d = clk() - t; acc.t += d; acc.n++; if (d > acc.worst) acc.worst = d; if (isoRec) isoRec.push([own, d, t]);
      if (isStrike && d > 3) { const s1 = G.weatherStrikeStats(); slowStrike.push({ ms: r2(d), cpu: r2(cpuNow() - c0), bolt: s1.bolts - s0.bolts, sheet: s1.sheets - s0.sheets, waterCells: s1.waterCells, rings: s1.rings, map: (w.C.me || {}).map }); } } } }[f.name || 'onFrame'];
    wf._r27 = 1; F[n] = wf;
  }
}
wrapFrames();
{ const H = G.weatherHandlers; for (let n = 0; n < H.length; n++) { const h = H[n]; if (h._r27) continue; const wh = { [h.name || 'onWeather']: function () { const t = clk(); try { return h.apply(this, arguments); } finally { tickT.handlers += clk() - t; } } }[h.name || 'onWeather']; wh._r27 = 1; H[n] = wh; } }
timeIt(G, 'seasonApply', 'seasonApply'); timeIt(w.eval('SFX'), 'weather', 'sfx'); timeIt(w.eval('SFX'), 'seasonAmb', 'sfx');
const flush = () => new Promise(r => setTimeout(r, 0));
// garbage collections (the whole page's, mostly this harness's and the older game code's): frames they land in are
// reported apart, since the 0.72 code itself allocates next to nothing (see the allocation checks)
const GCS = []; try { const { PerformanceObserver } = require('perf_hooks'); new PerformanceObserver((l) => { for (const e of l.getEntries()) GCS.push([e.startTime, e.startTime + e.duration]); }).observe({ entryTypes: ['gc'] }); } catch (e) { }
const gcIn = (a, b) => GCS.some(g => g[1] > a && g[0] < b);
// the tick's parts: every weather handler, the season colours, the scatter refresh, the sounds
const tickT = { handlers: 0, seasonApply: 0, scatter: 0, sfx: 0 };
function timeIt(obj, key, slot) { const f = obj && obj[key]; if (typeof f !== 'function' || f._r27) return; const wf = function () { const t = clk(); try { return f.apply(this, arguments); } finally { tickT[slot] += clk() - t; } }; wf._r27 = 1; obj[key] = wf; }


// ---------------------------------------------------------------------------------------------------------------------
// the scenarios
// ---------------------------------------------------------------------------------------------------------------------
const KINDS = QUICK ? ['clear', 'rain', 'storm', 'snow', 'dust'] : ['clear', 'cloudy', 'rain', 'storm', 'snow', 'fog', 'dust'];
const QS = ['high', 'low', 'off'];
const start = (m) => { const R = D.REGIONS && D.REGIONS[m]; if (R && R.start) return R.start; if (m === 'zone') return Wd.START || { x: 0, z: 96 }; return { x: 0, z: 0 }; };
const SCEN = [
  { id: 'minneapolis-winter', map: 'minneapolis', date: Date.UTC(2027, 0, 15, 19), main: 'snow', where: start('minneapolis'), off: { x: 0, z: -60 } },
  { id: 'hudson-autumn', map: 'hudson', date: Date.UTC(2026, 9, 20, 19), main: 'rain', where: start('hudson'), off: { x: 40, z: 30 } },
  { id: 'nola-summer', map: 'nola', date: Date.UTC(2026, 6, 20, 19), main: 'storm', where: start('nola'), off: { x: 0, z: -50 } },
  { id: 'zone-spring', map: 'zone', date: Date.UTC(2026, 3, 22, 19), main: 'dust', where: { x: 0, z: 30 }, off: { x: 0, z: 0 } },
];
const DUNGEON = { id: 'toughnut-dungeon', map: 'toughnut', inst: 7001, date: Date.UTC(2027, 0, 15, 19), where: Wd.TN_START || { x: 0, z: 0 }, off: { x: 0, z: 0 } };

const BUDGET = {
  particles: { high: 6000, low: 2000, off: 0 }, particleCalls: 2, cloudCalls: 2, scatterCalls: 4, scatterTris: 15000,
  medianMsHigh: 1.0,      // contract: about 1 ms median on High (jsdom)
  worstMs: 4.0,           // QA threshold: no steady-state frame's season work over a quarter of a 60 FPS frame
  spikeMs: 4.0,           // QA threshold: a repeating event (weather change, quality change, scatter refresh, ring grid)
  mapSpikeMs: 8.0,        // QA threshold: the season part of arriving on a map (the map build itself is older and separate)
  firstMs: 16.7,          // one-off first build of the weather meshes: warn above a whole frame
};
const results = []; const groundInfo = []; const treeInfo = []; const ringInfo = []; let ringWorst = 0; const ringEx = [];
const glob = { allocFrames: 0, frames: 0, tickAllocs: [], nonTickAllocs: [], heap: {}, heapFrames: 0, allocBy: {} };

async function setMap(map, inst) {
  const t = perf.now(); try { G.setMap(map); } catch (e) { errors.push('setMap ' + map + ': ' + e.message); } const ms = perf.now() - t;
  me.map = map; me.inst = inst || 0;
  for (let k = 0; k < 4; k++) await flush();   // region painters loaded by <script> tags
  return ms;
}
function setWx(k, i) { me.wx = [k, i, 1200]; }
function runFrames(map, n, rec) {
  const ms = [], al = [], tk = [];
  for (let f = 0; f < n; f++) {
    const r = frame(map, DT);
    if (rec) { ms.push(r.ms); al.push(r.alloc); if (r.tick) tk.push(r.ms); (r.tick ? glob.tickAllocs : glob.nonTickAllocs).push(r.alloc); glob.frames++; if (r.alloc > 0) glob.allocFrames++; }
  }
  return { ms, al, tk };
}
function sample(map) {   // draw stats on a few frames (the traversal is not part of the timed work)
  const s = drawStats(true), vfx = G.weatherVfxStats(), stk = G.weatherStrikeStats(), cl = G.cloudStats(), sc = G.scatterStats();
  return { calls: s.calls, tris: s.tris, shadowCalls: s.shadowCalls, objects: s.objects, vfx: { calls: vfx.drawCalls, count: vfx.count }, strike: { calls: stk.drawCalls, rings: stk.rings, puffs: stk.puffs, bolts: stk.bolts }, clouds: { calls: cl.drawCalls, variant: cl.variant }, scatter: { calls: sc.drawCalls, tris: sc.tris, count: sc.count, ms: sc.ms, builds: sc.builds } };
}
async function measure(sc, kind, q, preset) {
  if (preset && G.presetName !== preset) G.setPreset(preset);
  G.setWeatherQ(q); setWx(kind, 1);
  for (const k in modT) { modT[k].t = 0; modT[k].n = 0; modT[k].worst = 0; }
  runFrames(sc.map, WARM, false);
  heapStart(); profStart(); const ab0 = Object.assign({}, w.__alloc.by);
  let fills0 = G.scatterStats().fills; const samples = []; const ms = [], al = [], tk = [], fr = []; let builds0 = G.scatterStats().builds, worstScatter = 0;
  for (let f = 0; f < FRAMES; f++) {
    const m0 = {}; for (const k in modT) m0[k] = modT[k].t; const k0 = Object.assign({}, tickT);
    const r = frame(sc.map, DT); ms.push(r.ms); al.push(r.alloc); if (r.tick) tk.push(r.ms);
    const parts = { sky: r.sky, ui: r.ui, fx: r.fx }; { const ss2 = G.scatterStats(); if (ss2.fills !== fills0) { parts['scatter.fillRebuild'] = 1; fills0 = ss2.fills; } } for (const k in modT) parts[k] = modT[k].t - (m0[k] || 0); for (const k in tickT) parts['tick.' + k] = tickT[k] - k0[k];
    fr.push({ ms: r.ms, t0: r.t0, t3: r.t3, tick: r.tick, parts, desched: r.desched });
    (r.tick ? glob.tickAllocs : glob.nonTickAllocs).push(r.alloc); glob.frames++; if (r.alloc > 0) glob.allocFrames++;
    const ss = G.scatterStats(); if (ss.builds !== builds0) { builds0 = ss.builds; worstScatter = Math.max(worstScatter, ss.ms); }
    if (f % 100 === 50) samples.push(sample(sc.map));
  }
  await flush(); await flush();
  const clean = fr.filter(x => !gcIn(x.t0, x.t3) && !x.desched), gcN = fr.filter(x => gcIn(x.t0, x.t3)).length, dsN = fr.filter(x => x.desched && !gcIn(x.t0, x.t3)).length;
  const worstF = clean.reduce((a, x) => (x.ms > a.ms ? x : a), { ms: 0, parts: {} });
  const prof = profStop(worstF.t0, worstF.t3); if (prof && worstF.ms > 1.5) info('  worst frame ' + sc.id + ' ' + kind + ' ' + q + ' ' + r2(worstF.ms) + ' ms, 0.72 samples by innermost function: ' + (prof.incl || 'none') + ' | ' + prof.self);
  const hp = heapStop(); if (hp) { for (const k in hp) glob.heap[k] = (glob.heap[k] || 0) + hp[k]; glob.heapFrames += FRAMES; }
  for (const k in w.__alloc.by) { const d = w.__alloc.by[k] - (ab0[k] || 0); if (d) glob.allocBy[k] = (glob.allocBy[k] || 0) + d; }
  const mx = (f) => Math.max(...samples.map(f));
  const res = {
    scen: sc.id, map: sc.map, kind, q, preset: G.presetName,
    median: median(ms), p95: pct(ms, 0.95), p99: pct(clean.map(x => x.ms), 0.99), over: clean.filter(x => x.ms > BUDGET.worstMs).length, worstRaw: Math.max(...ms), worst: worstF.ms, gcFrames: gcN, dsFrames: dsN, worstParts: Object.fromEntries(Object.entries(worstF.parts).filter(([, v]) => v > 0.05).map(([k, v]) => [k, r2(v)])), worstTick: !!worstF.tick, tickMedian: median(tk), tickWorst: tk.length ? Math.max(...tk) : 0,
    allocMedian: median(al), allocFramesShare: al.filter(x => x > 0).length / al.length, allocMean: al.reduce((a, b) => a + b, 0) / al.length,
    calls: mx(s => s.calls), tris: mx(s => s.tris), shadowCalls: mx(s => s.shadowCalls),
    vfxCalls: mx(s => s.vfx.calls), vfxCount: mx(s => s.vfx.count), strikeCalls: mx(s => s.strike.calls), rings: mx(s => s.strike.rings), puffs: mx(s => s.strike.puffs),
    particleCalls: mx(s => s.vfx.calls + (s.strike.rings > 0 ? 1 : 0) + (s.strike.puffs > 0 ? 1 : 0)),
    cloudCalls: mx(s => s.clouds.calls), cloudVariant: samples[samples.length - 1].clouds.variant,
    scatterCalls: mx(s => s.scatter.calls), scatterTris: mx(s => s.scatter.tris), scatterCount: mx(s => s.scatter.count), scatterRebuildMs: worstScatter,
    objects: samples[samples.length - 1].objects, mods: JSON.parse(JSON.stringify(modT)), heap: hp,
  };
  results.push(res);
  return res;
}

// ---------------------------------------------------------------------------------------------------------------------
// shader cost (expanded three.js programs; counted, not run)
// ---------------------------------------------------------------------------------------------------------------------
function expandShader(s, d = 0) { const CH = T.ShaderChunk; return d > 8 ? s : s.replace(/#include <(\w+)>/g, (_, k) => expandShader(CH[k] || '', d + 1)); }
function groundShaders() {
  const gm = G.groundMats && G.groundMats[0]; if (!gm || !gm.onBeforeCompile) return null;
  const make = (patch) => { const S = { uniforms: {}, vertexShader: T.ShaderLib.lambert.vertexShader, fragmentShader: T.ShaderLib.lambert.fragmentShader, defines: {} }; const keep = G.seasonPatch; if (!patch) G.seasonPatch = null; try { gm.onBeforeCompile(S, G.r); } finally { G.seasonPatch = keep; } return { v: expandShader(S.vertexShader), f: expandShader(S.fragmentShader), u: S.uniforms }; };
  return { with: make(true), without: make(false) };
}
const countRe = (s, re) => (s.match(re) || []).length;
function mainBody(s) { const i = s.indexOf('void main'); return i < 0 ? s : s.slice(i); }

// the cloud dome's per-pixel work, worked out with the shader's own hash and branches (JS copy of js/weather-clouds.js)
function fract(x) { return x - Math.floor(x); }
function chash(px, py) { px = ((px % 256) + 256) % 256; py = ((py % 256) + 256) % 256; let x = fract(px * 0.1031), y = fract(py * 0.1031), z = fract(px * 0.1031); const d = x * (y + 33.33) + y * (z + 33.33) + z * (x + 33.33); x += d; y += d; z += d; return fract((x + y) * z); }
function cnoise(px, py) { const ix = Math.floor(px), iy = Math.floor(py), fx = px - ix, fy = py - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); const a = chash(ix, iy), b = chash(ix + 1, iy), c = chash(ix, iy + 1), d = chash(ix + 1, iy + 1); return (a + (b - a) * ux) + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uy; }
function cloudCost(cam, variant, look) {
  // per pixel of a 192 x 108 grid standing in for 1920 x 1080: hashes evaluated (each vnoise = 4)
  const W2 = 192, H2 = 108, inv = new T.Matrix4().copy(cam.projectionMatrixInverse), rot = new T.Matrix4().extractRotation(cam.matrixWorld), v = new T.Vector3();
  let hashes = 0, cloudPx = 0, skyPx = 0;
  const cover = look.cover, soft = 0.07 + (0.30 - 0.07) * look.soft, thr = 0.92 - cover * (0.80 + soft), low = look.low || 0, tower = look.tower || 0;
  for (let j = 0; j < H2; j++) for (let i = 0; i < W2; i++) {
    v.set((i + 0.5) / W2 * 2 - 1, 1 - (j + 0.5) / H2 * 2, 1).applyMatrix4(inv).applyMatrix4(rot).normalize();
    if (v.y < -0.02) continue;                                       // early return below the horizon
    skyPx++;
    const ux = v.x / (v.y + 0.09), uz = v.z / (v.y + 0.09), qx = ux * (0.55 - 0.22 * low), qz = uz * (0.55 - 0.22 * low);
    let h = 0, n, d = 0;
    if (variant === 2) { n = 0.5 * cnoise(qx, qz); h += 4; if (n + 0.34 > thr) { n += 0.25 * cnoise(qx * 2 + 17, qz * 2 + 31) + 0.125 * cnoise(qx * 4 + 53, qz * 4 + 7) + 0.0625 * cnoise(qx * 8 + 91, qz * 8 + 113); h += 12; d = Math.min(1, Math.max(0, (n - thr) / soft)); } }
    else { n = 0.575 * cnoise(qx * 2, qz * 2) + 0.18; h += 4; d = Math.min(1, Math.max(0, (n - thr) / soft)); }
    if (tower > 0.01) h += 12;
    if (d >= 0.003 || (look.haze || 0) >= 0.003 || tower > 0.01) { cloudPx++; if (variant === 2) h += 8; }
    hashes += h;
  }
  const N = W2 * H2;
  return { skyShare: skyPx / N, cloudShare: cloudPx / N, hashesPerPixel: hashes / N, hashesPerSkyPixel: skyPx ? hashes / skyPx : 0 };
}
// the screen area the weather quads cover (JS copy of js/weather-vfx.js's vertex shader for the live instance count)
function vfxCoverage() {
  const m = G._weatherVfx && G._weatherVfx.mesh(); if (!m || !m.visible || !m.parent) return null;
  const g = m.geometry, Uu = m.material.uniforms, n = g.instanceCount, seeds = g.attributes.aSeed.array, cam = G.cam;
  const Wpx = 1920, Hpx = 1080, focal = Hpx / (2 * Math.tan(cam.fov * Math.PI / 360));
  const camP = cam.position, box = Uu.uBox.value, cen = Uu.uCenter.value, ph = Uu.uPhase.value, cf = Uu.uCamFrac.value, uc = Uu.uCam.value;
  const view = cam.matrixWorldInverse, v = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), vel = Uu.uVel.value.clone().normalize();
  let area = 0, drawn = 0;
  for (let i = 0; i < n; i++) {
    const sx = seeds[i * 4], sy = seeds[i * 4 + 1], sz = seeds[i * 4 + 2], sw = seeds[i * 4 + 3];
    const sf = 0.8 + 0.4 * Math.floor(sw * 16) / 16;
    const qx = fract(sx + ph.x * sf - cf.x), qy = fract(sy + ph.y * sf - cf.y), qz = fract(sz + ph.z * sf - cf.z);
    const x = uc.x + cen.x + (qx - 0.5) * box.x, y = uc.y + cen.y + (qy - 0.5) * box.y, z = uc.z + cen.z + (qz - 0.5) * box.z;
    const e = Math.max(Math.abs(qx - 0.5) * 2, Math.abs(qz - 0.5) * 2, Math.abs(qy - 0.5) * 2 * 0.9);
    let al = 1 - Math.min(1, Math.max(0, (e - 0.72) / 0.28));
    const dist = Math.hypot(x - camP.x, y - camP.y, z - camP.z); const near = Uu.uNear.value;
    al *= Math.min(1, Math.max(0, (dist - near) / (near * 1.5)));
    if (al <= 0) continue;
    v.set(x, y, z).applyMatrix4(view); if (v.z > -0.1) continue;
    const sxp = v.x / -v.z * focal, syp = v.y / -v.z * focal; if (Math.abs(sxp) > Wpx * 0.6 || Math.abs(syp) > Hpx * 0.6) continue;
    const streak = fract(sx * 7.31 + sz * 3.77 + sy * 1.93) < Uu.uStreak.value - 0.0001;
    if (streak) {
      const wd = Math.max(Uu.uWidth.value, dist * Uu.uPix.value * 1.1);
      a.set(x, y, z).addScaledVector(vel, -0.5 * Uu.uLen.value * sf).applyMatrix4(view); b.set(x, y, z).addScaledVector(vel, 0.5 * Uu.uLen.value * sf).applyMatrix4(view);
      const ax = a.x / -a.z * focal, ay = a.y / -a.z * focal, bx = b.x / -b.z * focal, by = b.y / -b.z * focal;
      area += Math.max(1, Math.hypot(bx - ax, by - ay)) * Math.max(1, wd / dist * focal);
    } else {
      const s = Uu.uSize.value * (0.6 + 0.8 * sy), px = dist * Uu.uPix.value * 1.4, szw = Math.max(s, px);
      const side = 2 * szw / dist * focal; area += side * side;
    }
    drawn++;
  }
  return { instances: n, onScreen: drawn, pixels: Math.round(area), overdraw: area / (Wpx * Hpx) };
}
function gustCoverage() {
  let m = null; G.scene.traverse(o => { if (o.name === 'weatherDustGusts') m = o; });
  if (!m || !m.visible) return null;
  const A = m.geometry.attributes.iA.array, B = m.geometry.attributes.iB.array, cam = G.cam, view = cam.matrixWorldInverse, v = new T.Vector3();
  const focal = 1080 / (2 * Math.tan(cam.fov * Math.PI / 360)); let area = 0, n = 0, nearest = 1e9;
  for (let i = 0; i < A.length / 4; i++) {
    if (!(B[i * 4] > 0.004)) continue;
    v.set(A[i * 4], A[i * 4 + 1], A[i * 4 + 2]).applyMatrix4(view); const dz = -v.z; if (dz < 0.1) continue;
    const ss = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };   // as js/weather-strike.js's dust vertex shader fades them
    const fade = ss(5, 14, dz) * (1 - ss(0.35, 0.8, A[i * 4 + 3] / dz)); if (B[i * 4] * fade < 0.004) continue;
    const side = A[i * 4 + 3] / dz * focal; area += Math.min(side * side, 1920 * 1080); n++; nearest = Math.min(nearest, dz);
  }
  return { puffs: n, pixels: Math.round(area), overdraw: area / (1920 * 1080), nearest: r2(nearest) };
}

// the rain-ring water grid (js/weather-strike.js): which water meshes its rays test and what one ray costs
function ringDiag(map) {
  const root = G.regionGroups && G.regionGroups[map]; if (!root) return null;
  const meshes = [];
  root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.material && o.material.transparent && o.material.opacity >= 0.55 && o.material.blending === T.NormalBlending && o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.count < 4000) meshes.push(o); });
  const tris = meshes.reduce((a, o) => a + (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3, 0);
  const ray = new T.Raycaster(), from = new T.Vector3(), down = new T.Vector3(0, -1, 0), hits = [];
  const s = w.C.self; let t = clk(), n = 0;
  for (let k = 0; k < 64; k++) { from.set(s.x + (k % 8) * 2 - 8, 10, s.z + Math.floor(k / 8) * 2 - 8); ray.set(from, down); ray.far = 20; hits.length = 0; ray.intersectObjects(meshes, false, hits); n++; }
  const per = (clk() - t) / n;
  return { meshes: meshes.length, tris: Math.round(tris), msPerRay: per, msPerFrame: per * 8 };
}

// what js/season-scatter.js treeGrid() does on a refresh that meets a leaf-pile cell it hasn't measured yet: a walk over
// the whole map's scene graph and every instanced tree (copied here to time it; the scatter's own is not exported)
function treeGridCost(map) {
  const grp = G.mapGroup ? G.mapGroup(map) : null; if (!grp) return null;
  const NOTREE = /cact|saguaro|barrel|cholla|ocotillo|prickly|palm|yucca|joshua|agave|creosote|desertscrub|scrub/i;
  const s = w.C.self, R2 = 96 * 96; const ts = [];
  let objects = 0, inst = 0, trees = 0;
  for (let k = 0; k < 9; k++) {
    const grid = new Map(), t = clk(); objects = 0; inst = 0; trees = 0;
    grp.traverse((o) => { objects++; if (!o.isInstancedMesh || !o.count) return; const ud = o.userData || {}; const sp = typeof ud.tree === 'string' ? ud.tree : ''; if (!(sp || ud.tall) || ud.scatter || (sp && NOTREE.test(sp))) return; inst++; const a = o.instanceMatrix.array; for (let i = 0; i < o.count; i++) { const x = a[i * 16 + 12], z = a[i * 16 + 14], dx = x - s.x, dz = z - s.z; if (dx * dx + dz * dz < R2) { trees++; const kk = Math.floor(x / 8) * 4096 + Math.floor(z / 8); let arr = grid.get(kk); if (!arr) grid.set(kk, arr = []); arr.push(x, z); } } });
    ts.push(clk() - t);
  }
  return { objects, inst, trees, ms: median(ts) };
}
// what one new scatter cell costs (js/season-scatter.js ground(): the same world queries, timed here per cell)
function groundCellCost(map) {
  const s = w.C.self, splat = (G.SPLAT && G.SPLAT[map]) || null, o4 = [0, 0, 0, 0]; const ts = [];
  for (let k = 0; k < 300; k++) {
    const x = s.x + ((k * 37) % 160) - 80, z = s.z + ((k * 53) % 160) - 80, t = clk();
    try { Wd.blocked(x, z, 1.4, map); if (Wd.insideOf) Wd.insideOf(map, x, z); if (Wd.onPorch) Wd.onPorch(map, x, z); if (Wd.deepAt) Wd.deepAt(map, x, z); if (Wd.fishAt) Wd.fishAt(map, x, z);
      const h = Wd.heightAt(map, x, z); Wd.heightAt(map, x + 1, z); Wd.heightAt(map, x, z + 1); if (splat) splat(x, z, h, 0.1, o4); } catch (e) { }
    ts.push(clk() - t);
  }
  return { median: median(ts), p90: pct(ts, 0.9), max: Math.max(...ts) };
}
// the rain-ring grid rebuild measured live: the rider hops 12 yards every 40 frames in heavy rain (High), and the worst
// frame of js/weather-strike.js's own frame function is taken with its tuning as built and with fewer rays/cells a frame
async function ringExperiment(sc) {
  const RING = G._weatherStrikeTune && G._weatherStrikeTune.RING; if (!RING) return null;
  const keep = { rays: RING.rays, perFrame: RING.perFrame }, out = [];
  for (const [rays, per] of [[keep.rays, keep.perFrame], [2, 4]]) {
    RING.rays = rays; RING.perFrame = per; G.setWeatherQ('high'); setWx('rain', 1);
    placeRider(sc.map, sc.where.x + sc.off.x, sc.where.z + sc.off.z); ride.speed = 0; runFrames(sc.map, 30, false);
    const fr = [];
    for (let f = 0; f < 480; f++) {
      if (f % 40 === 0) { ride.cx += 12; }
      const m0 = (modT['strike (r9)'] || { t: 0 }).t; const r = frame(sc.map, DT); fr.push({ ms: (modT['strike (r9)'] || { t: 0 }).t - m0, t0: r.t0, t3: r.t3, desched: r.desched });
    }
    await flush(); await flush();
    const clean = fr.filter(x => !gcIn(x.t0, x.t3) && !x.desched).map(x => x.ms);
    out.push({ rays, per, worst: Math.max(...clean), p99: pct(clean, 0.99), cells: G.weatherStrikeStats().waterCells });
  }
  RING.rays = keep.rays; RING.perFrame = keep.perFrame; ride.speed = 7;
  return out;
}

// each weather frame function on its own, 3,000 calls riding in heavy weather: its own worst, after leaving out calls a
// garbage collection landed in (what a single frame of the whole page can't show on a shared machine)
async function isoPass(sc, kind) {
  G.setWeatherQ('high'); setWx(kind, 1); placeRider(sc.map, sc.where.x + sc.off.x, sc.where.z + sc.off.z); runFrames(sc.map, 120, false);
  isoRec = []; const cam = G.cam;
  for (let k = 0; k < 3000; k++) { stepRider(sc.map, DT); w.C.time += DT; G.updateFx(DT); }
  const rec = isoRec; isoRec = null; await flush(); await flush();
  const by = {}; for (const [own, d, t] of rec) { if (gcIn(t, t + d)) continue; (by[own] = by[own] || []).push(d); }
  void cam; return Object.fromEntries(Object.entries(by).map(([k, a]) => [k, { n: a.length, median: r3(median(a)), p999: r2(pct(a, 0.999)), max: r2(Math.max(...a)), over1: a.filter(x => x > 1).length }]));
}

// scatter refreshes as events, many of them, so one slow frame on a shared machine can't decide the figure:
// (a) fresh ground: the rider hops 26 yards onto new cells each time; (b) known ground: hops back and forth (all cached);
// (c) a look change with the rider still (the weather turns wet: puddles join). Each is the 0.72 work of the frame the
// refresh lands in plus the following frames that finish its waiting ground (fill slices and the final placing).
async function scatterEvents(sc) {
  const out = {};
  const ev = async (label, n, setup) => {
    const costs = [], rebuild = [], fillMax = [];
    for (let k = 0; k < n; k++) {
      setup(k);
      const b0 = G.scatterStats().builds; let first = null, fills = 0, maxF = 0;
      for (let f = 0; f < 40; f++) { const r = frame(sc.map, DT); const ss = G.scatterStats(); if (first == null && ss.builds !== b0) { first = r; rebuild.push(ss.ms); } else if (first != null) { if (r.ms > maxF) maxF = r.ms; } if (first && !ss.pending && f > 3) break; }
      await flush();
      if (first && !gcIn(first.t0, first.t3) && !first.desched) costs.push(first.ms);
      fillMax.push(maxF);
    }
    out[label] = { n: costs.length, median: r2(median(costs)), p90: r2(pct(costs, 0.9)), max: r2(Math.max(0, ...costs)), rebuildMedian: r2(median(rebuild)), fillFramesMedianWorst: r2(median(fillMax)) };
  };
  const x0 = w.C.self.x, z0 = w.C.self.z;
  await ev('fresh ground (26-yard hops)', 16, (k) => { ride.cx = x0 + 26 * (k + 1) * 0.7; ride.cz = z0 + 26 * (k + 1) * 0.7; });
  await ev('known ground (back and forth)', 16, (k) => { ride.cx = x0 + (k % 2 ? 26 : 0); ride.cz = z0; });
  await ev('look change, standing (rain on and off)', 12, (k) => { ride.cx = x0; ride.cz = z0; setWx(k % 2 ? 'clear' : 'rain', 1); G.weatherTick(); });
  setWx(sc.main, 1); ride.cx = x0; ride.cz = z0;
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// the run
// ---------------------------------------------------------------------------------------------------------------------
(async function main() {
  const T0 = perf.now();
  if (process.env.SCATONLY) { for (const sc of SCEN.slice(0, 2)) { D.CAL_NOW = sc.date; await setMap(sc.map); G.setWeatherQ('high'); setWx(sc.main, 1); placeRider(sc.map, sc.where.x + sc.off.x, sc.where.z + sc.off.z); ride.speed = 0; runFrames(sc.map, 60, false); const ex = await scatterEvents(sc); console.log(sc.id, JSON.stringify(ex)); } process.exit(0); }
  if (process.env.GLONLY) { await flush(); G.setMap('minneapolis'); for (let k = 0; k < 4; k++) await flush(); me.map = 'minneapolis'; G.setWeatherQ('high'); setWx('storm', 1); for (let f = 0; f < 120; f++) frame('minneapolis', DT); setWx('dust', 1); for (let f = 0; f < 400; f++) frame('minneapolis', DT); glTiming(); console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0); }
  const spikes = [];
  const spike = (name, r, budget, note) => { spikes.push({ name, ms: r.ms, budget, note, parts: r.parts, gc: r.gc, raw: r.raw }); return r.ms; };
  // the worst frame of the next n (frames a garbage collection landed in are left out and counted)
  const worstOf = async (map, n) => {
    const fr = [];
    let fills0 = G.scatterStats().fills;
    for (let f = 0; f < n; f++) { const m0 = {}; for (const k in modT) m0[k] = modT[k].t; const k0 = Object.assign({}, tickT); const r = frame(map, DT); const parts = { sky: r.sky, ui: r.ui }; { const ss2 = G.scatterStats(); if (ss2.fills !== fills0) { parts['scatter.fillRebuild'] = 1; fills0 = ss2.fills; } } for (const k in modT) parts[k] = modT[k].t - (m0[k] || 0); for (const k in tickT) parts['tick.' + k] = tickT[k] - k0[k]; fr.push({ ms: r.ms, t0: r.t0, t3: r.t3, parts, f, desched: r.desched }); }
    await flush(); await flush();
    const clean = fr.filter(x => !gcIn(x.t0, x.t3) && !x.desched); const wf = clean.reduce((a, x) => (x.ms > a.ms ? x : a), { ms: 0, parts: {}, f: -1 });
    return { ms: wf.ms, at: wf.f, gc: fr.length - clean.length, raw: Math.max(0, ...fr.map(x => x.ms)), parts: Object.fromEntries(Object.entries(wf.parts).filter(([, v]) => v > 0.05).map(([k, v]) => [k, r2(v)])) };
  };

  // ---- every map built first, so the starting scene (lights, objects) is the game's own before any weather ----
  for (const sc of SCEN.concat([DUNGEON])) { D.CAL_NOW = sc.date; G.setWeatherQ('off'); await setMap(sc.map, sc.inst); }
  sceneStart.clear(); for (const o of G.scene.children) sceneStart.add(o);
  { const add0 = G.scene.add; G.scene.add = function (...objs) { for (const o of objs) if (o && !SEASON_NAMES.test(o.name || '')) { const st = String(new Error().stack).split('\n').slice(2, 5).map(l => l.trim().replace(/\(.*?([a-z0-9_-]+\.js):(\d+):\d+\)/i, '($1:$2)')).join(' < '); addedBy.push((o.name || o.type) + ' from ' + st); } return add0.apply(this, objs); }; } lightsStart = 0; G.scene.traverse(o => { if (o.isLight) lightsStart++; });
  { const a0 = allocNow(); w.eval('new THREE.Vector3(); new THREE.Color(); new Float32Array(4);'); ok(allocNow() - a0 === 3, 'the allocation counters see page code making THREE objects and typed arrays (' + (allocNow() - a0) + ' of 3)'); }
  // ---- the first time weather shows (one-off: builds every mesh) ----
  const sc0 = SCEN[2];
  D.CAL_NOW = sc0.date; await setMap(sc0.map); placeRider(sc0.map, sc0.where.x + sc0.off.x, sc0.where.z + sc0.off.z);
  G.setWeatherQ('high'); setWx('clear', 0); runFrames(sc0.map, 30, false);
  setWx('storm', 1); G.weatherTick(); const first = await worstOf(sc0.map, 30);
  spike('first storm ever (builds the rain mesh, 6,000 seeds; then bolts and rings on demand)', first, BUDGET.firstMs, 'one-off');
  setWx('dust', 1); G.weatherTick(); const firstDust = await worstOf(sc0.map, 400);
  spike('first dust storm (gust mesh built on the first gust)', firstDust, BUDGET.firstMs, 'one-off');

  // ---- the matrix ----
  for (const sc of SCEN) {
    if (process.env.ONLY && !sc.id.includes(process.env.ONLY)) continue;
    D.CAL_NOW = sc.date;
    const mapMs = await setMap(sc.map);
    placeRider(sc.map, sc.where.x + sc.off.x, sc.where.z + sc.off.z);
    G.setWeatherQ('high'); setWx('clear', 0);
    info(sc.id + ': map ready (' + Math.round(mapMs) + ' ms build), season ' + D.seasonOf() + ', climate ' + D.climateOf(sc.map) + ', look ' + JSON.stringify(Object.fromEntries(Object.entries(D.seasonLook(sc.map)).map(([k, v]) => [k, r2(v)]))));
    for (const q of QS) for (const k of KINDS) {
      const r = await measure(sc, k, q, 'high');
      if (k === sc.main && q === 'high') { r.vfxCover = vfxCoverage(); r.gust = gustCoverage(); r.cloudCost = cloudCost(G.cam, 2, G.cloudState().cur); r.cloudCostLow = cloudCost(G.cam, 1, G.cloudState().cur); }
      if (k === 'dust' && q === 'high' && !r.gust) { for (let f = 0; f < 600 && !gustCoverage(); f++) frame(sc.map, DT); r.gust = gustCoverage(); }
    }
    { const gc = groundCellCost(sc.map); groundInfo.push(sc.id + ': median ' + r3(gc.median) + ' ms a cell, p90 ' + r3(gc.p90) + ', max ' + r2(gc.max) + ' (the refresh checks its 2 ms budget only every 8 cells: up to ' + r2(gc.p90 * 8) + ' ms past it at p90)'); }
    { const tg = treeGridCost(sc.map); if (tg) treeInfo.push(sc.id + ': ' + tg.objects.toLocaleString('en-US') + ' objects walked, ' + tg.inst + ' instanced tree meshes, ' + tg.trees + ' trees near the rider: ' + r2(tg.ms) + ' ms a walk'); }
    if (sc.map !== 'zone') { const ex = await ringExperiment(sc); if (ex) { ringEx.push({ id: sc.id, ex }); } }
    if (sc.map !== 'zone') { const rd = ringDiag(sc.map); if (rd) { ringInfo.push(sc.id + ': ' + rd.meshes + ' water-looking meshes, ' + rd.tris.toLocaleString('en-US') + ' triangles tested per ray, ' + r3(rd.msPerRay) + ' ms a ray, up to ' + r2(rd.msPerFrame) + ' ms a frame at 8 rays'); ringWorst = Math.max(ringWorst, rd.msPerFrame); } }
    // the low graphics preset (scatter off) with Low weather
    await measure(sc, sc.main, 'low', 'low'); G.setPreset('high');
  }
  // ---- the dungeon: nothing at all ----
  D.CAL_NOW = DUNGEON.date; await setMap(DUNGEON.map, DUNGEON.inst); placeRider(DUNGEON.map, DUNGEON.where.x, DUNGEON.where.z);
  for (const q of ['high', 'off']) for (const k of ['storm', 'snow', 'dust']) await measure(DUNGEON, k, q, 'high');

  // ---- each weather frame function alone, 3,000 calls ----
  const iso = [];
  for (const [sc, k] of [[SCEN[0], 'storm'], [SCEN[0], 'snow'], [SCEN[1], 'rain'], [SCEN[3], 'dust']]) { D.CAL_NOW = sc.date; await setMap(sc.map); me.inst = 0; iso.push({ id: sc.id + ' ' + k, r: await isoPass(sc, k) }); }
  // ---- spikes: each event done three times, the median of its three worst frames is the figure (one slow frame on a
  // shared machine can't decide it); the worst of the three is printed beside it ----
  const ev3 = async (name, budget, note, n, before, after, frames, map) => {
    const rs = []; for (let k = 0; k < 3; k++) { if (before) await before(k); const r = await worstOf(map(), frames); rs.push(r); if (after) await after(k); }
    rs.sort((x, y) => x.ms - y.ms); const mid = rs[1];
    spikes.push({ name, ms: mid.ms, budget, note, parts: mid.parts, gc: rs.reduce((a, x) => a + x.gc, 0), raw: rs[2].ms, all: rs.map(x => r2(x.ms)) });
  };
  const sm = SCEN[0]; D.CAL_NOW = sm.date; await setMap(sm.map); me.inst = 0; placeRider(sm.map, sm.where.x + sm.off.x, sm.where.z + sm.off.z);
  G.setWeatherQ('high'); setWx('snow', 1); runFrames(sm.map, 120, false);
  for (const [a, b] of [['snow', 'storm'], ['storm', 'dust'], ['dust', 'fog'], ['fog', 'clear'], ['clear', 'rain']])
    await ev3('weather change ' + a + ' to ' + b + ' (worst frame of the next 1.5 s)', BUDGET.spikeMs, '', 3, () => { setWx(a, 1); runFrames(sm.map, 90, false); setWx(b, 1); }, null, 90, () => sm.map);
  setWx('storm', 1); runFrames(sm.map, 60, false);
  for (const [a, b] of [['high', 'low'], ['low', 'off'], ['off', 'high']])
    await ev3('Weather setting ' + a + ' to ' + b + ' in a storm', BUDGET.spikeMs, b !== 'off' ? 'in a real browser the cloud shader also recompiles once (CLOUD_Q define)' : '', 3, () => { G.setWeatherQ(a); runFrames(sm.map, 60, false); G.setWeatherQ(b); }, null, 60, () => sm.map);
  G.setWeatherQ('high');
  // map change between maps already built: the season part of arriving (the map build itself is older and separate)
  const goMap = (to) => { const sc = SCEN.find(s => s.map === to); D.CAL_NOW = sc.date; setWx(sc.main, 1); try { G.setMap(to); } catch (e) { } me.map = to; placeRider(to, sc.where.x + sc.off.x, sc.where.z + sc.off.z); };
  for (const [from, to] of [['minneapolis', 'hudson'], ['hudson', 'nola'], ['nola', 'zone']])
    await ev3('map change ' + from + ' to ' + to + ' (season part: tick, snaps, scatter rebuild, fill slices)', BUDGET.mapSpikeMs, '', 3, () => { goMap(from); runFrames(from, 90, false); goMap(to); }, null, 90, () => to);
  // in and out of a dungeon instance
  await ev3('into an instance (everything hides)', BUDGET.spikeMs, '', 3, () => { me.inst = 0; runFrames(me.map, 60, false); me.inst = 7001; }, null, 30, () => me.map);
  await ev3('back outdoors (weather and scatter come back)', BUDGET.mapSpikeMs, '', 3, () => { me.inst = 7001; runFrames(me.map, 30, false); me.inst = 0; }, null, 120, () => me.map);
  // scatter refreshes as events (fresh ground, known ground, a look change), Minneapolis in snow and the Hudson in autumn
  const scatEv = [];
  for (const sc of SCEN.slice(0, 2)) { goMap(sc.map); ride.speed = 0; runFrames(sc.map, 60, false); scatEv.push({ id: sc.id, ex: await scatterEvents(sc) }); ride.speed = 7; }
  // and a straight ride across fresh snow (15 s)
  { const sc = SCEN[0]; goMap(sc.map); setWx('snow', 1); placeRider(sc.map, sc.where.x, sc.where.z - 120); ride.r = 400; runFrames(sc.map, 30, false);
    const b0 = G.scatterStats().builds; const rr = await worstOf(sc.map, 900);
    spike('the worst frame of a 15 s straight ride across fresh snow (' + (G.scatterStats().builds - b0) + ' scatter refreshes, rain rings, ticks)', rr, BUDGET.spikeMs, 'single run'); ride.r = 30; }

  // =================================================================================================================
  // checks
  // =================================================================================================================
  console.log('\n---- budgets per run (' + FRAMES + ' frames each, rider riding a 30-yard circle at 7 yd/s, camera behind) ----');
  const outdoor = results.filter(x => x.map !== 'toughnut');
  const fmt = (x) => x.scen + ' ' + x.kind + ' ' + x.q + (x.preset !== 'high' ? ' (low preset)' : '');
  const bad = (f) => outdoor.filter(f).map(fmt);
  let b;
  b = bad(x => x.vfxCount > BUDGET.particles[x.q]); ok(!b.length, 'weather particles stay within 6,000 on High, 2,000 on Low and none on Off (worst High ' + Math.max(...outdoor.filter(x => x.q === 'high').map(x => x.vfxCount)) + ', Low ' + Math.max(...outdoor.filter(x => x.q === 'low').map(x => x.vfxCount)) + ', Off ' + Math.max(...outdoor.filter(x => x.q === 'off').map(x => x.vfxCount)) + ')' + (b.length ? ': ' + b.join(', ') : ''));
  b = bad(x => x.particleCalls > BUDGET.particleCalls); ok(!b.length, 'weather particles (rain/snow/dust quads + rain rings + dust gusts) use at most 2 draw calls (worst ' + Math.max(...outdoor.map(x => x.particleCalls)) + ')' + (b.length ? ': ' + b.join(', ') : ''));
  b = bad(x => x.q === 'off' && (x.vfxCalls + x.strikeCalls) > 0); ok(!b.length, 'Weather Off draws no particles, bolts, rings or gusts' + (b.length ? ': ' + b.join(', ') : ''));
  b = bad(x => x.cloudCalls > BUDGET.cloudCalls || (x.q === 'off' && x.cloudCalls > 0)); ok(!b.length, 'clouds use at most 2 draw calls (worst ' + Math.max(...outdoor.map(x => x.cloudCalls)) + '), none on Off' + (b.length ? ': ' + b.join(', ') : ''));
  b = bad(x => x.scatterCalls > BUDGET.scatterCalls || x.scatterTris > BUDGET.scatterTris); ok(!b.length, 'ground scatter stays within 4 draw calls and 15,000 triangles (worst ' + Math.max(...outdoor.map(x => x.scatterCalls)) + ' calls, ' + Math.max(...outdoor.map(x => x.scatterTris)) + ' tris)' + (b.length ? ': ' + b.join(', ') : ''));
  b = bad(x => x.preset === 'low' && x.scatterCalls > 0); ok(!b.length, 'the low graphics preset draws no scatter' + (b.length ? ': ' + b.join(', ') : ''));
  b = bad(x => x.shadowCalls > 0); ok(!b.length, 'no 0.72 object casts a shadow (no extra shadow-map draws)' + (b.length ? ': ' + b.join(', ') : ''));
  const worstCalls = Math.max(...outdoor.map(x => x.calls)), worstTris = Math.max(...outdoor.map(x => x.tris));
  const allowCalls = BUDGET.particleCalls + 1 + BUDGET.cloudCalls + BUDGET.scatterCalls;   // + 1 for the lightning bolt
  b = bad(x => x.calls > allowCalls); ok(!b.length, 'all 0.72 draw calls together (counted like the renderer) stay within ' + allowCalls + ' (particles 2 + bolt 1 + clouds 2 + scatter 4): worst ' + worstCalls + ' calls, ' + worstTris + ' tris' + (b.length ? ': ' + b.join(', ') : ''));
  const dg = results.filter(x => x.map === 'toughnut');
  ok(dg.length && dg.every(x => x.calls === 0 && x.vfxCount === 0 && x.scatterCalls === 0 && x.cloudCalls === 0), 'in a dungeon instance the weather draws nothing at all, whatever the server sends (' + dg.map(x => x.kind + '/' + x.q + ' ' + x.calls).join(', ') + ')');
  let lightsNow = 0; G.scene.traverse(o => { if (o.isLight) lightsNow++; });
  let seasonLights = 0; G.scene.traverse(o => { if (SEASON_NAMES.test(o.name || '')) o.traverse(c => { if (c.isLight) seasonLights++; }); });
  const lightAdds = addedBy.filter(x => /Light/.test(x) && /weather-|season/.test(x));
  ok(seasonLights === 0 && !lightAdds.length, 'no lights added by 0.72 (none inside its objects, none added by its files; the flash only lifts the sun and hemisphere light). Scene lights ' + lightsStart + ' before, ' + lightsNow + ' after' + (lightsNow !== lightsStart ? ' (older game code: ' + addedBy.filter(x => /Light/.test(x)).slice(0, 2).join(' | ') + ')' : ''));
  const added = G.scene.children.filter(o => !sceneStart.has(o)).map(o => o.name || o.type);
  info('scene objects added to the root since the start: ' + (added.join(', ') || 'none'));
  const others = addedBy.filter(x => /weather-|season|seasons-/.test(x)), older = addedBy.filter(x => !/weather-|season|seasons-/.test(x));
  if (older.length) info('added by older game code during the run (not 0.72): ' + [...new Set(older)].slice(0, 6).join(' | '));
  ok(!others.length, 'every object the 0.72 modules add to the scene carries one of their names (weatherVfx, weatherBolt, weatherRainRings, weatherDustGusts, weatherClouds, scatter:*)' + (others.length ? ': ' + others.join(' | ') : ''));

  console.log('\n---- CPU per frame (ms of 0.72 work: weather part of updateSky + weather frames + U.frame wrappers; clock: ' + CLOCK + ') ----');
  const high = outdoor.filter(x => x.q === 'high' && x.preset === 'high');
  const medHigh = Math.max(...high.map(x => x.median)), worstAll = Math.max(...outdoor.map(x => x.worst));
  b = high.filter(x => x.median > BUDGET.medianMsHigh).map(fmt); ok(!b.length, 'median 0.72 work per frame on High is within ' + BUDGET.medianMsHigh + ' ms in jsdom (worst median ' + r3(medHigh) + ' ms)' + (b.length ? ': ' + b.join(', ') : ''));
  const p99All = Math.max(...outdoor.map(x => x.p99));
  b = outdoor.filter(x => x.p99 > BUDGET.worstMs).map(x => fmt(x) + ' p99 ' + r2(x.p99) + ' ms'); ok(!b.length, 'steady state: 99% of frames (riding, ticks and scatter refreshes included) spend under ' + BUDGET.worstMs + ' ms on 0.72 work in every run (worst p99 ' + r2(p99All) + ' ms)' + (b.length ? ': ' + b.join(', ') : ''));
  b = outdoor.filter(x => x.worst > BUDGET.worstMs).map(x => fmt(x) + ' ' + r2(x.worst) + ' ms ' + JSON.stringify(x.worstParts) + (x.over > 1 ? ' (' + x.over + ' frames over)' : ''));
  if (b.length) warn('isolated steady-state frames over ' + BUDGET.worstMs + ' ms (after leaving out GC and descheduled frames; worst ' + r2(worstAll) + ' ms; this machine is shared by the whole studio, so single frames can be other programs, see the scatter events for the repeatable cost): ' + b.slice(0, 12).join(', ') + (b.length > 12 ? ' and ' + (b.length - 12) + ' more' : ''));
  else ok(true, 'no steady-state frame spends over ' + BUDGET.worstMs + ' ms on 0.72 work (worst ' + r2(worstAll) + ' ms)');
  info('frames left out of the worst above: a garbage collection landed in ' + outdoor.reduce((a, x) => a + x.gcFrames, 0) + ', the OS or V8\'s helper threads held the thread in ' + outdoor.reduce((a, x) => a + x.dsFrames, 0) + ', of ' + outdoor.length * FRAMES + '; raw worst with them ' + r2(Math.max(...outdoor.map(x => x.worstRaw))) + ' ms');
  for (const l of ringInfo) info('rain-ring water grid, ' + l);
  for (const e of ringEx) { const [a, b2] = e.ex; info('rain-ring grid rebuild while hopping 12 yd in heavy rain, ' + e.id + ': as built (' + a.rays + ' rays, ' + a.per + ' cells a frame) worst ' + r2(a.worst) + ' ms, p99 ' + r2(a.p99) + ' ms; with ' + b2.rays + ' rays and ' + b2.per + ' cells a frame worst ' + r2(b2.worst) + ' ms, p99 ' + r2(b2.p99) + ' ms'); }
  { const wr = Math.max(0, ...ringEx.map(e => e.ex[0].worst)); ok(wr <= BUDGET.spikeMs, 'the rain-ring water grid rebuild stays within ' + BUDGET.spikeMs + ' ms in its worst frame (worst ' + r2(wr) + ' ms; js/weather-strike.js gridStep/cellWater)'); }
  for (const x of iso) info('alone, 3,000 calls, ' + x.id + ': ' + Object.entries(x.r).map(([k, v]) => k + ' median ' + v.median + ' ms, p99.9 ' + v.p999 + ', max ' + v.max + ' (' + v.over1 + ' calls over 1 ms)').join('; '));
  { const worstIso = Math.max(0, ...iso.flatMap(x => Object.values(x.r).map(v => v.p999))); ok(worstIso <= 1.0, 'each weather frame function alone: 99.9% of 3,000 calls under 1 ms riding in heavy storm, snow, rain and dust (worst p99.9 ' + r2(worstIso) + ' ms)'); }
  for (const l of groundInfo) info('scatter new-cell ground queries, ' + l);
  for (const l of treeInfo) info('scatter treeGrid walk (leaf piles), ' + l);
  info('slow lightning/rings frames (strike over 3 ms): ' + slowStrike.length + (slowStrike.length ? ': ' + slowStrike.slice(0, 8).map(x => JSON.stringify(x)).join(' ') : ''));
  { const sc2 = scatCalls.slice().sort((a, b) => b.ms - a.ms); info('slowest scatter updates during the runs (' + scatCalls.length + ' over 2 ms of ' + glob.frames + ' frames): ' + sc2.slice(0, 6).map(x => JSON.stringify(x)).join(' ')); }
  const tickW = Math.max(...outdoor.map(x => x.tickWorst)), tickM = median(outdoor.map(x => x.tickMedian));
  info('the 0.5 s glue tick frame: median ' + r3(tickM) + ' ms, worst ' + r2(tickW) + ' ms (includes any scatter refresh that tick starts)');
  const modSum = {}; for (const x of high) for (const k in x.mods) { const m = x.mods[k]; modSum[k] = modSum[k] || { t: 0, n: 0, worst: 0 }; modSum[k].t += m.t; modSum[k].n += m.n; modSum[k].worst = Math.max(modSum[k].worst, m.worst); }
  info('weather frame functions on High, mean per frame: ' + Object.entries(modSum).map(([k, m]) => k + ' ' + r3(m.t / Math.max(1, m.n)) + ' ms (worst ' + r2(m.worst) + ')').join(', '));

  console.log('\n---- allocations ----');
  const nonTick = glob.nonTickAllocs, every = nonTick.filter(x => x > 0).length / Math.max(1, nonTick.length);
  info('THREE/typed-array constructors in 0.72 work: ' + glob.frames + ' frames; frames with any: ' + glob.allocFrames + ' (' + r2(100 * glob.allocFrames / glob.frames) + '%); outside the 0.5 s tick: ' + r2(100 * every) + '% of frames; in tick frames median ' + median(glob.tickAllocs) + ', worst ' + Math.max(0, ...glob.tickAllocs) + '; by type ' + JSON.stringify(glob.allocBy));
  ok(median(nonTick) === 0 && every < 0.05, 'no per-frame allocation of THREE objects or typed arrays in the 0.72 frame work (median ' + median(nonTick) + ' per frame outside the tick, ' + r2(100 * every) + '% of frames allocate)');
  if (glob.heapFrames) {
    const per = Object.entries(glob.heap).map(([k, v]) => [k, v / glob.heapFrames]).sort((a, b) => b[1] - a[1]);
    const season = per.filter(([k]) => SEASON_FILES.includes(k));
    info('heap bytes asked for per frame by file (sampling profiler, incl. objects already collected): ' + per.slice(0, 10).map(([k, v]) => k + ' ' + Math.round(v)).join(', '));
    const tot = season.reduce((a, [, v]) => a + v, 0);
    info('0.72 files: ' + (season.map(([k, v]) => k + ' ' + Math.round(v) + ' B').join(', ') || 'none') + '; total ' + Math.round(tot) + ' B per frame (' + Math.round(tot * 60 / 1024) + ' KB/s at 60 FPS)');
    info('where in the 0.72 files (bytes per frame): ' + Object.entries(heapFn).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => k + ' ' + Math.round(v / glob.heapFrames)).join(', '));
    info('(most of these bytes are V8 boxing numbers stored into object fields and uniform values, jsdom DOM getters, the 0.5 s tick\'s strings and look objects, scatter fill slices, and the rain-ring raycasts; THREE objects and typed arrays are counted exactly above)');
    const worstFn = Object.entries(heapFn).filter(([k]) => !/r27-test-api/.test(k)).sort((a, b) => b[1] - a[1])[0];
    ok(!worstFn || worstFn[1] / glob.heapFrames < 4096, 'no single 0.72 function asks for 4 KB or more a frame on average (worst ' + (worstFn ? worstFn[0] + ' ' + Math.round(worstFn[1] / glob.heapFrames) + ' B' : 'none') + ')');
    if (tot > 2048) warn('the 0.72 files together ask for ' + Math.round(tot) + ' B a frame on average in jsdom (about ' + Math.round(tot * 60 / 1024) + ' KB/s of young garbage at 60 FPS): small next to the older UI code, see the list above');
    glob.heapPer = per;
  } else warn('the V8 heap sampler was not available: only constructor counts were taken');

  console.log('\n---- scatter refreshes as events (median of many; the frame the refresh lands in) ----');
  for (const e of scatEv) for (const [k, v] of Object.entries(e.ex)) info(e.id + ', ' + k + ': ' + v.n + ' refreshes, median ' + v.median + ' ms, p90 ' + v.p90 + ', max ' + v.max + ' (rebuild itself median ' + v.rebuildMedian + ' ms; worst later fill frame median ' + v.fillFramesMedianWorst + ' ms)');
  { const meds = scatEv.flatMap(e => Object.entries(e.ex).filter(([, v]) => v.n >= 3).map(([k, v]) => [e.id + ' ' + k, v.median, v.p90])); const worstMed = meds.reduce((a, x) => (x[1] > a[1] ? x : a), ['none', 0, 0]);
    ok(worstMed[1] <= BUDGET.spikeMs, 'a scatter refresh frame stays within ' + BUDGET.spikeMs + ' ms (median of each kind; worst ' + worstMed[0] + ' ' + worstMed[1] + ' ms, its p90 ' + worstMed[2] + ' ms)');
    glob.scatEv = scatEv; }

  console.log('\n---- spikes (worst single frame of 0.72 work after an event; median of three tries) ----');
  for (const s of spikes) { const pp = ' [' + Object.entries(s.parts || {}).map(([k, v]) => k + ' ' + v).join(', ') + (s.all ? '; three tries ' + s.all.join(' / ') + ' ms' : '') + (s.gc ? '; ' + s.gc + ' GC or descheduled frame(s) left out' : '') + ']';
    if (s.note === 'single run') { if (s.ms > s.budget) warn(s.name + ': ' + r2(s.ms) + ' ms (over ' + s.budget + ' ms in a single run; see the scatter events for repeatable figures)' + pp); else ok(true, s.name + ': ' + r2(s.ms) + ' ms (budget ' + s.budget + ' ms)' + pp); continue; }
    if (s.note === 'one-off') { if (s.ms > s.budget) warn(s.name + ': ' + r2(s.ms) + ' ms (over one frame, once per session)' + pp); else ok(true, s.name + ': ' + r2(s.ms) + ' ms (one-off, under one frame)' + pp); }
    else ok(s.ms <= s.budget, s.name + ': ' + r2(s.ms) + ' ms (budget ' + s.budget + ' ms)' + (s.note ? '; ' + s.note : '') + pp); }

  console.log('\n---- shader cost (estimates; no GPU here) ----');
  const gs = groundShaders();
  if (gs) {
    const tex = (s) => countRe(mainBody(s), /\btexture2D\s*\(|\btexture\s*\(/g), nz = (s) => countRe(mainBody(s), /\bsNoise\s*\(/g);
    const addTex = tex(gs.with.f) - tex(gs.without.f), noiseCalls = nz(gs.with.f);
    ok(addTex === 0, 'the season patch adds no texture fetch to the ground shader (' + tex(gs.without.f) + ' before, ' + tex(gs.with.f) + ' after)');
    const gq = /if \(gQ > 0\.5\) \{ n2 = sNoise/.test(gs.with.f);
    ok(noiseCalls <= 2 && gq, 'the ground gets one procedural value noise on Low (4 hashes a pixel) and two on Medium/High (8), no lookups, inside a branch that costs nothing when no season look is on (' + noiseCalls + ' sNoise calls)');
    ok(/sSnow \+ sDry \+ sBloom \+ sWet > 0\.002/.test(gs.with.f), 'the whole ground addition sits behind one uniform test (summer without rain skips it)');
    try { fs.mkdirSync(OUT + '/shaders', { recursive: true }); fs.writeFileSync(OUT + '/shaders/ground_with.frag', gs.with.f); fs.writeFileSync(OUT + '/shaders/ground_without.frag', gs.without.f); fs.writeFileSync(OUT + '/shaders/ground.vert', gs.with.v); } catch (e) { }
  } else ok(false, 'the ground material can be patched for counting');
  const cl = results.filter(x => x.cloudCost);
  for (const x of cl) info('clouds ' + x.scen + ' ' + x.kind + ': sky ' + Math.round(100 * x.cloudCost.skyShare) + '% of the screen, cloud ' + Math.round(100 * x.cloudCost.cloudShare) + '%; High ' + r2(x.cloudCost.hashesPerPixel) + ' hashes a screen pixel (' + r2(x.cloudCost.hashesPerSkyPixel) + ' a sky pixel), Low ' + r2(x.cloudCostLow.hashesPerPixel));
  const vc = results.filter(x => x.vfxCover); for (const x of vc) info('particles ' + x.scen + ' ' + x.kind + ' High: ' + x.vfxCover.instances + ' quads, ' + x.vfxCover.onScreen + ' on screen, ' + x.vfxCover.pixels.toLocaleString('en-US') + ' px = ' + r2(x.vfxCover.overdraw) + 'x the 1080p screen in blended fill');
  const gc = results.filter(x => x.gust); for (const x of gc) info('dust gusts ' + x.scen + ': ' + x.gust.puffs + ' puffs on screen, ' + x.gust.pixels.toLocaleString('en-US') + ' px = ' + r2(x.gust.overdraw) + 'x screen, nearest ' + x.gust.nearest + ' m');
  const maxOver = Math.max(0, ...vc.map(x => x.vfxCover.overdraw)), maxGust = Math.max(0, ...gc.map(x => x.gust.overdraw));
  ok(maxOver < 1.0, 'rain, snow and dust quads cover less than one screen of blended fill at 1080p on High (worst ' + r2(maxOver) + 'x)');
  if (maxGust >= 1.0) warn('dust gust puffs can cover ' + r2(maxGust) + ' screens of blended fill (big soft quads near the camera)'); else ok(true, 'dust gust puffs cover under one screen of fill (worst ' + r2(maxGust) + 'x)');

  // optional: real compile and timing of the ground shader on Mesa llvmpipe
  if (process.env.GL) glTiming();

  // ---- the table ----
  md.push('## 0.72 performance (role 27), ' + new Date().toISOString().slice(0, 16) + 'Z, ' + FRAMES + ' frames a run');
  md.push('');
  mdRow(['place', 'weather', 'setting', 'median ms', 'p95 ms', 'worst ms', 'calls', 'tris', 'particles', 'clouds', 'scatter calls/tris', 'allocs/frame']); mdRow(Array(12).fill('---'));
  for (const x of results) mdRow([x.scen + (x.preset !== 'high' ? ' (low preset)' : ''), x.kind, x.q, r3(x.median), r3(x.p95), r2(x.worst), x.calls, x.tris, x.vfxCount, x.cloudCalls + (x.cloudCalls ? ' ' + x.cloudVariant : ''), x.scatterCalls + ' / ' + x.scatterTris, r2(x.allocMean)]);
  md.push(''); md.push('Spikes:'); for (const s of spikes) md.push('- ' + s.name + ': ' + r2(s.ms) + ' ms (budget ' + s.budget + ')');
  try { fs.writeFileSync(OUT + '/seasonsperf-table.md', md.join('\n') + '\n'); fs.writeFileSync(OUT + '/seasonsperf-results.json', JSON.stringify({ results, spikes, glob: { frames: glob.frames, allocFrames: glob.allocFrames, allocBy: glob.allocBy, heapPer: glob.heapPer } }, null, 1)); info('table: ' + OUT + '/seasonsperf-table.md'); } catch (e) { }
  ok(!errors.length, 'no page errors during the run' + (errors.length ? ': ' + errors.slice(0, 4).join(' | ') : ''));
  info('run took ' + Math.round((perf.now() - T0) / 1000) + ' s; files served ' + LOADS.length + (MISS.length ? ', not served ' + MISS.length + ' (' + MISS.slice(0, 3).join(', ') + ')' : ''));
  console.log(failed ? failed + ' FAILED' + (warned ? ', ' + warned + ' WARN' : '') : 'ALL PASS' + (warned ? ' (' + warned + ' WARN)' : ''));
  process.exit(failed ? 1 : 0);
})().catch(e => { console.log('FAIL the run stopped: ' + (e && e.stack || e)); process.exit(1); });

// ---------------------------------------------------------------------------------------------------------------------
// GL=1: compile the real (expanded) ground program on Mesa's software renderer and time full-screen draws, Low preset
// with snow at 1 against the unpatched ground. Mesa llvmpipe is a CPU rasteriser: its milliseconds are not a GPU's, but
// the ratio says what the patch adds to the ground's own cost, and a compile error here would be one in browsers too.
// ---------------------------------------------------------------------------------------------------------------------
// The exact GLSL three.js would hand the GPU, captured from a real THREE.WebGLRenderer running on a recording stand-in
// WebGL2 context (every material in the scene, the 0.72 ones made visible first), then compiled on Mesa.
function captureprograms() {
  const R = w.__RealWebGLRenderer; if (!R) return null;
  const CONST = {}; let nextC = 0x20000;
  const KNOWN = { VERSION: 0x1F02, SHADING_LANGUAGE_VERSION: 0x8B8C, VENDOR: 0x1F00, RENDERER: 0x1F01, SCISSOR_BOX: 0x0C10, VIEWPORT: 0x0BA2, COMPILE_STATUS: 0x8B81, LINK_STATUS: 0x8B82, ACTIVE_UNIFORMS: 0x8B86, ACTIVE_ATTRIBUTES: 0x8B89, NO_ERROR: 0, VERTEX_SHADER: 0x8B31, FRAGMENT_SHADER: 0x8B30, COMPLETION_STATUS_KHR: 0x91B1 };
  const progs = [], shaders = new Map(), attach = new Map();
  class WebGL2RenderingContext { }
  w.WebGL2RenderingContext = WebGL2RenderingContext;
  const base = new WebGL2RenderingContext();
  const impl = {
    canvas: w.document.createElement('canvas'), drawingBufferWidth: 1920, drawingBufferHeight: 1080,
    getContextAttributes: () => ({ alpha: true, antialias: true, depth: true, stencil: true, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' }),
    getParameter: (k) => k === KNOWN.VERSION ? 'WebGL 2.0' : k === KNOWN.SHADING_LANGUAGE_VERSION ? 'WebGL GLSL ES 3.00' : (k === KNOWN.SCISSOR_BOX || k === KNOWN.VIEWPORT) ? new Int32Array([0, 0, 1920, 1080]) : (k === KNOWN.VENDOR || k === KNOWN.RENDERER) ? 'r27 capture' : 16,
    getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }),
    getExtension: (n) => ({ name: n, COMPLETION_STATUS_KHR: KNOWN.COMPLETION_STATUS_KHR, MAX_TEXTURE_MAX_ANISOTROPY_EXT: 0x84FF }),
    getSupportedExtensions: () => [], isContextLost: () => false, getError: () => 0,
    createShader: (t) => ({ t }), shaderSource: (sh, src) => { shaders.set(sh, src); sh.src = src; }, compileShader: () => {}, getShaderParameter: () => true, getShaderInfoLog: () => '', getShaderSource: (sh) => sh.src || '',
    createProgram: () => ({}), attachShader: (p, sh) => { const a = attach.get(p) || []; a.push(sh); attach.set(p, a); }, linkProgram: (p) => { const a = attach.get(p) || []; const v = a.find(x => x.t === KNOWN.VERTEX_SHADER), f = a.find(x => x.t === KNOWN.FRAGMENT_SHADER); if (v && f) progs.push({ p, v: v.src, f: f.src }); },
    getProgramParameter: (p, k) => (k === KNOWN.ACTIVE_UNIFORMS || k === KNOWN.ACTIVE_ATTRIBUTES) ? 0 : true, getProgramInfoLog: () => '',
    getUniformLocation: () => ({}), getAttribLocation: () => -1, getActiveUniform: () => null, getActiveAttrib: () => null, getUniformBlockIndex: () => 0,
  };
  const gl = new Proxy(base, { get: (o, k) => { if (k === 'constructor') return WebGL2RenderingContext; if (Object.prototype.hasOwnProperty.call(impl, k)) return impl[k]; if (typeof k === 'string' && /^[A-Z0-9_]+$/.test(k)) { if (k in KNOWN) return KNOWN[k]; if (!(k in CONST)) CONST[k] = nextC++; return CONST[k]; } if (typeof k === 'string' && /^create/.test(k)) return () => ({}); return () => undefined; } });
  let r;
  try { r = new R({ canvas: impl.canvas, context: gl, antialias: true }); } catch (e) { return { error: 'renderer: ' + e.message }; }
  if (!r.capabilities.isWebGL2) return { error: 'the stand-in context was not taken for WebGL2' };
  r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.ACESFilmicToneMapping; r.shadowMap.type = T.PCFSoftShadowMap;
  const compileNow = (label) => { const n0 = progs.length; r.shadowMap.enabled = !!(G.preset && G.preset.shadows); try { r.compile(G.scene, G.cam); } catch (e) { return 'compile ' + label + ': ' + e.message; } for (let i = n0; i < progs.length; i++) progs[i].label = label; return null; };
  // every 0.72 object visible and on, so its material is in the scene
  const shown = []; G.scene.traverse(o => { if (SEASON_NAMES.test(o.name || '') && !o.visible) { o.visible = true; shown.push(o); } });
  const errs = [];
  const preset0 = G.presetName;
  G.setPreset('high'); errs.push(compileNow('high'));
  const cm = G.cloudMesh; if (cm && cm.material && cm.material.defines) { cm.material.defines.CLOUD_Q = 1; cm.material.needsUpdate = true; errs.push(compileNow('clouds-low')); cm.material.defines.CLOUD_Q = 2; cm.material.needsUpdate = true; }
  G.setPreset('low'); errs.push(compileNow('low'));
  // the ground without the season patch (for the timing's baseline): a different program key
  const sp = G.seasonPatch; G.seasonPatch = null; for (const m of G.groundMats || []) m.needsUpdate = true;
  G.setPreset('high'); errs.push(compileNow('high-unpatched')); G.setPreset('low'); errs.push(compileNow('low-unpatched'));
  G.seasonPatch = sp; for (const m of G.groundMats || []) m.needsUpdate = true; G.setPreset(preset0 || 'high');
  for (const o of shown) o.visible = false;
  // name and dedupe
  const kind = (pr) => { const f = pr.f, v = pr.v; if (/sSnow/.test(f) && /vGP/.test(f)) return 'ground (season patch)'; if (/vGP/.test(f) && /vSplat/.test(f)) return 'ground (unpatched)'; if (/uStreak/.test(v)) return '0.72 weather particles'; if (/CLOUD_Q/.test(f)) return '0.72 clouds'; if (/attribute vec4 iPos|in vec4 iPos/.test(v)) return '0.72 rain rings'; if (/vSeed/.test(f) && /uCol/.test(f)) return '0.72 dust gusts'; if (/vSH/.test(f)) return 'vegetation (season patch)'; if (/sBt/.test(v)) return 'trees (season patch)'; return null; };
  const seen = new Map();
  for (const pr of progs) { const key = require('crypto').createHash('sha1').update(pr.v + '\u0000' + pr.f).digest('hex'); if (!seen.has(key)) seen.set(key, Object.assign({ kind: kind(pr), labels: [pr.label] }, pr)); else seen.get(key).labels.push(pr.label); }
  return { programs: [...seen.values()], errors: errs.filter(Boolean), total: progs.length };
}
function glTiming() {
  const { execFileSync, spawn } = require('child_process');
  const cap = captureprograms();
  if (!cap || cap.error) { ok(false, 'the real renderer captures the programs: ' + (cap && cap.error)); return; }
  ok(!cap.errors.length, 'a real THREE.WebGLRenderer (recording stand-in context) builds every program in the scene: ' + cap.total + ' builds, ' + cap.programs.length + ' different programs' + (cap.errors.length ? ': ' + cap.errors.join(' | ') : ''));
  const dir = OUT + '/gl'; fs.mkdirSync(dir, { recursive: true });
  const list = [];
  cap.programs.forEach((pr, i) => { const id = 'p' + i; fs.writeFileSync(dir + '/' + id + '.vert', pr.v); fs.writeFileSync(dir + '/' + id + '.frag', pr.f); list.push({ id, kind: pr.kind, labels: [...new Set(pr.labels)].join(',') }); });
  fs.writeFileSync(dir + '/programs.json', JSON.stringify(list));
  const wanted = ['ground (season patch)', 'ground (unpatched)', '0.72 weather particles', '0.72 clouds', '0.72 rain rings', '0.72 dust gusts', 'vegetation (season patch)', 'trees (season patch)'];
  info('captured programs: ' + wanted.map(k => k + ' ' + list.filter(x => x.kind === k).length).join(', ') + '; others ' + list.filter(x => !x.kind).length);
  const py = dir + '/gltime.py'; fs.writeFileSync(py, GL_PY);
  let xv = null; const disp = ':' + (90 + Math.floor(Math.random() * 9));
  try { xv = spawn('Xvfb', [disp, '-screen', '0', '1920x1080x24', '-nolisten', 'tcp'], { stdio: 'ignore' }); execFileSync('sleep', ['1.5']); } catch (e) { warn('GL: Xvfb did not start'); return; }
  try {
    const out = execFileSync('python3', ['-I', py, dir], { env: Object.assign({}, process.env, { DISPLAY: disp, LIBGL_ALWAYS_SOFTWARE: '1', GALLIUM_DRIVER: 'llvmpipe' }), timeout: 900000, maxBuffer: 64 << 20 }).toString();
    const j = JSON.parse(out.trim().split('\n').pop());
    if (j.error) { warn('GL: ' + j.error); return; }
    info('GL: ' + j.renderer);
    const bad = j.compile.filter(c => c.status !== 'ok');
    for (const k of wanted) { const mine = j.compile.filter(c => c.kind === k); if (!mine.length) { warn('GL: no ' + k + ' program was captured'); continue; } const b = mine.filter(c => c.status !== 'ok'); ok(!b.length, 'GL: the ' + k + ' program' + (mine.length > 1 ? 's (' + mine.length + ': ' + mine.map(c => c.labels).join(' / ') + ')' : ' (' + mine[0].labels + ')') + ' compile' + (mine.length > 1 ? '' : 's') + ' and link on Mesa' + (b.length ? ': ' + b.map(c => c.status.slice(0, 500)).join(' || ') : '')); }
    const others = bad.filter(c => !c.kind); if (others.length) warn('GL: ' + others.length + ' older programs did not compile on Mesa (first: ' + others[0].status.slice(0, 200) + ')'); else info('GL: every other program in the scene (' + j.compile.filter(c => !c.kind).length + ') compiles too');
    if (j.times) {
      const t = j.times; info('llvmpipe, 1920x1080 full-screen ground, ms per draw (best of ' + j.reps + ', interleaved): ' + Object.entries(t).map(([k, v]) => k + ' ' + r2(v)).join(', '));
      if (t.low_unpatched && t.low_snow1) {
        const add = t.low_snow1 / t.low_unpatched - 1, addH = t.high_snow1 / t.high_unpatched - 1, off = t.low_off / t.low_unpatched - 1;
        info('the season patch with snow at 1 adds ' + Math.round(add * 100) + '% to the Low-preset ground and ' + Math.round(addH * 100) + '% to the High ground; with no season look on, ' + Math.round(off * 100) + '% on Low');
        if (add < 0.5) ok(true, 'Low preset ground with snow at 1 on the software renderer: ' + r2(t.low_unpatched) + ' to ' + r2(t.low_snow1) + ' ms a 1080p screen (+' + Math.round(add * 100) + '%, under +50%)');
        else warn('Low preset ground with snow at 1 costs ' + Math.round(add * 100) + '% more than the unpatched Low ground on the software renderer (' + r2(t.low_unpatched) + ' to ' + r2(t.low_snow1) + ' ms)');
        glResult = { t, add, addH, off };
      }
    }
  } catch (e) { warn('GL timing did not run: ' + String(e.stderr || e.message).slice(0, 400)); }
  finally { try { xv.kill(); } catch (e) { } }
}
let glResult = null;
const GL_PY = String.raw`
# compile and time the expanded three.js ground program on Mesa (GLX on Xvfb, llvmpipe). ctypes only, nothing installed.
import ctypes, ctypes.util, json, sys, time, os
d = sys.argv[1]
X = ctypes.cdll.LoadLibrary('libX11.so.6'); GL = ctypes.cdll.LoadLibrary('libGL.so.1')
X.XOpenDisplay.restype = ctypes.c_void_p; X.XOpenDisplay.argtypes = [ctypes.c_char_p]
dpy = X.XOpenDisplay(None)
if not dpy: print(json.dumps({'error': 'no display'})); sys.exit(0)
GL.glXChooseFBConfig.restype = ctypes.POINTER(ctypes.c_void_p); GL.glXChooseFBConfig.argtypes = [ctypes.c_void_p, ctypes.c_int, ctypes.POINTER(ctypes.c_int), ctypes.POINTER(ctypes.c_int)]
GLX_DRAWABLE_TYPE, GLX_PBUFFER_BIT, GLX_RENDER_TYPE, GLX_RGBA_BIT = 0x8010, 0x4, 0x8011, 0x1
attrs = (ctypes.c_int * 15)(GLX_DRAWABLE_TYPE, GLX_PBUFFER_BIT, GLX_RENDER_TYPE, GLX_RGBA_BIT, 8, 8, 9, 8, 10, 8, 12, 24, 0, 0, 0)
attrs[4], attrs[6], attrs[8], attrs[10] = 8, 9, 10, 12
attrs = (ctypes.c_int * 13)(GLX_DRAWABLE_TYPE, GLX_PBUFFER_BIT, GLX_RENDER_TYPE, GLX_RGBA_BIT, 8, 8, 9, 8, 10, 8, 12, 24, 0)
n = ctypes.c_int(0)
cfgs = GL.glXChooseFBConfig(dpy, 0, attrs, ctypes.byref(n))
if not cfgs or n.value == 0: print(json.dumps({'error': 'no fbconfig'})); sys.exit(0)
cfg = cfgs[0]
GL.glXGetProcAddressARB.restype = ctypes.c_void_p; GL.glXGetProcAddressARB.argtypes = [ctypes.c_char_p]
def proc(name, res, *args):
    p = GL.glXGetProcAddressARB(name.encode())
    if not p: raise RuntimeError('no ' + name)
    return ctypes.CFUNCTYPE(res, *args)(p)
create = proc('glXCreateContextAttribsARB', ctypes.c_void_p, ctypes.c_void_p, ctypes.c_void_p, ctypes.c_void_p, ctypes.c_int, ctypes.POINTER(ctypes.c_int))
cattr = (ctypes.c_int * 7)(0x2091, 4, 0x2092, 3, 0x9126, 0x1, 0)   # GL 4.3 core
ctx = create(dpy, cfg, None, 1, cattr)
GL.glXCreatePbuffer.restype = ctypes.c_void_p; GL.glXCreatePbuffer.argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.POINTER(ctypes.c_int)]
W, H = 1920, 1080
pb = GL.glXCreatePbuffer(dpy, cfg, (ctypes.c_int * 5)(0x8041, W, 0x8040, H, 0))
GL.glXMakeContextCurrent.argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.c_void_p, ctypes.c_void_p]
if not GL.glXMakeContextCurrent(dpy, pb, pb, ctx): print(json.dumps({'error': 'make current'})); sys.exit(0)
u = ctypes.c_uint; i = ctypes.c_int; f = ctypes.c_float; vp = ctypes.c_void_p; cp = ctypes.c_char_p
GL.glGetString.restype = ctypes.c_char_p
F = {}
def g(name, res, *args):
    F[name] = proc(name, res, *args); return F[name]
glCreateShader = g('glCreateShader', u, u); glShaderSource = g('glShaderSource', None, u, i, ctypes.POINTER(cp), vp)
glCompileShader = g('glCompileShader', None, u); glGetShaderiv = g('glGetShaderiv', None, u, u, ctypes.POINTER(i))
glGetShaderInfoLog = g('glGetShaderInfoLog', None, u, i, vp, ctypes.c_char_p); glCreateProgram = g('glCreateProgram', u)
glAttachShader = g('glAttachShader', None, u, u); glLinkProgram = g('glLinkProgram', None, u); glGetProgramiv = g('glGetProgramiv', None, u, u, ctypes.POINTER(i))
glGetProgramInfoLog = g('glGetProgramInfoLog', None, u, i, vp, ctypes.c_char_p); glUseProgram = g('glUseProgram', None, u)
glGetUniformLocation = g('glGetUniformLocation', i, u, cp); glUniform1f = g('glUniform1f', None, i, f); glUniform3f = g('glUniform3f', None, i, f, f, f)
glUniformMatrix4fv = g('glUniformMatrix4fv', None, i, i, ctypes.c_ubyte, ctypes.POINTER(f)); glUniformMatrix3fv = g('glUniformMatrix3fv', None, i, i, ctypes.c_ubyte, ctypes.POINTER(f))
glGenVertexArrays = g('glGenVertexArrays', None, i, ctypes.POINTER(u)); glBindVertexArray = g('glBindVertexArray', None, u)
glGenBuffers = g('glGenBuffers', None, i, ctypes.POINTER(u)); glBindBuffer = g('glBindBuffer', None, u, u); glBufferData = g('glBufferData', None, u, ctypes.c_ssize_t, vp, u)
glGetAttribLocation = g('glGetAttribLocation', i, u, cp); glEnableVertexAttribArray = g('glEnableVertexAttribArray', None, u); glVertexAttribPointer = g('glVertexAttribPointer', None, u, i, u, ctypes.c_ubyte, i, vp)
glVertexAttrib4f = g('glVertexAttrib4f', None, u, f, f, f, f); glVertexAttrib3f = g('glVertexAttrib3f', None, u, f, f, f)
GL.glViewport.argtypes = [i, i, i, i]; GL.glDrawArrays.argtypes = [u, i, i]; GL.glClear.argtypes = [u]; GL.glFinish.argtypes = []
def compile_prog(vs, fs):
    sh = []
    for kind, src in ((0x8B31, vs), (0x8B30, fs)):
        s = glCreateShader(kind); b = ctypes.c_char_p(src.encode()); glShaderSource(s, 1, ctypes.byref(b), None); glCompileShader(s)
        okv = i(0); glGetShaderiv(s, 0x8B81, ctypes.byref(okv))
        if not okv.value:
            log = ctypes.create_string_buffer(8192); glGetShaderInfoLog(s, 8192, None, log); return None, ('vertex' if kind == 0x8B31 else 'fragment') + ': ' + log.value.decode(errors='replace')
        sh.append(s)
    p = glCreateProgram(); [glAttachShader(p, s) for s in sh]; glLinkProgram(p)
    okv = i(0); glGetProgramiv(p, 0x8B82, ctypes.byref(okv))
    if not okv.value:
        log = ctypes.create_string_buffer(8192); glGetProgramInfoLog(p, 8192, None, log); return None, 'link: ' + log.value.decode(errors='replace')
    return p, 'ok'
res = {'renderer': GL.glGetString(0x1F01).decode() + ' / ' + GL.glGetString(0x1F02).decode(), 'compile': [], 'reps': 0}
plist = json.load(open(os.path.join(d, 'programs.json')))
progs = {}
for pr in plist:
    vs = open(os.path.join(d, pr['id'] + '.vert')).read(); fs = open(os.path.join(d, pr['id'] + '.frag')).read()
    p, msg = compile_prog(vs, fs)
    res['compile'].append({'id': pr['id'], 'kind': pr['kind'], 'labels': pr['labels'], 'status': msg})
    if p: progs[pr['id']] = p
def pick(kind, label):
    for pr in plist:
        labs = pr['labels'].split(',')
        if pr['kind'] == kind and label in labs and pr['id'] in progs: return progs[pr['id']]
    return None
gp = {'low_p': pick('ground (season patch)', 'low'), 'high_p': pick('ground (season patch)', 'high'), 'low_u': pick('ground (unpatched)', 'low-unpatched'), 'high_u': pick('ground (unpatched)', 'high-unpatched')}
if all(gp.values()):
    vao = u(0); glGenVertexArrays(1, ctypes.byref(vao)); glBindVertexArray(vao)
    quad = (f * 18)(-1, -1, 0.5, 1, -1, 0.5, 1, 1, 0.5, -1, -1, 0.5, 1, 1, 0.5, -1, 1, 0.5)
    vbo = u(0); glGenBuffers(1, ctypes.byref(vbo)); glBindBuffer(0x8892, vbo); glBufferData(0x8892, ctypes.sizeof(quad), ctypes.cast(quad, vp), 0x88E4)
    ident = (f * 16)(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1); ident3 = (f * 9)(1, 0, 0, 0, 1, 0, 0, 0, 1)
    def setup(p, snow, gq, dry):
        glUseProgram(p)
        for name in (b'modelMatrix', b'modelViewMatrix', b'projectionMatrix', b'viewMatrix'):
            l = glGetUniformLocation(p, name)
            if l >= 0: glUniformMatrix4fv(l, 1, 0, ident)
        l = glGetUniformLocation(p, b'normalMatrix')
        if l >= 0: glUniformMatrix3fv(l, 1, 0, ident3)
        def u1(n, v):
            l = glGetUniformLocation(p, n)
            if l >= 0: glUniform1f(l, v)
        def u3(n, a, b2, c):
            l = glGetUniformLocation(p, n)
            if l >= 0: glUniform3f(l, a, b2, c)
        u1(b'opacity', 1.0); u3(b'diffuse', 1, 1, 1); u1(b'fogNear', 60); u1(b'fogFar', 340); u3(b'fogColor', 0.8, 0.7, 0.6); u3(b'ambientLightColor', 0.2, 0.2, 0.2); u1(b'toneMappingExposure', 1.05)
        u3(b'directionalLights[0].direction', 0.3, 0.8, 0.4); u3(b'directionalLights[0].color', 2, 1.8, 1.6)
        u3(b'hemisphereLights[0].direction', 0, 1, 0); u3(b'hemisphereLights[0].skyColor', 0.8, 0.9, 1); u3(b'hemisphereLights[0].groundColor', 0.4, 0.3, 0.2)
        u1(b'gQ', gq); u1(b'sSnow', snow); u1(b'sDry', dry); u1(b'sBloom', 0); u1(b'sWet', 0); u1(b'sAutumn', 0); u1(b'sBare', 0)
        u3(b'sSnowC', 0.9, 0.92, 0.95); u3(b'sDryC', 0.7, 0.6, 0.37); u3(b'sGrass', 0.5, 0.6, 0.27); u3(b'sBloomC', 0.8, 0.7, 0.2)
        l = glGetAttribLocation(p, b'position')
        if l >= 0: glEnableVertexAttribArray(l); glVertexAttribPointer(l, 3, 0x1406, 0, 0, None)
        for nm, val in ((b'normal', (0, 1, 0)), (b'color', (0.5, 0.6, 0.3))):
            l = glGetAttribLocation(p, nm)
            if l >= 0: glVertexAttrib3f(l, *val)
        l = glGetAttribLocation(p, b'splat')
        if l >= 0: glVertexAttrib4f(l, 0.2, 0.5, 0.2, 0.1)
    GL.glViewport(0, 0, W, H)
    def one(p, snow, gq, dry):
        setup(p, snow, gq, dry); GL.glDrawArrays(4, 0, 6); GL.glFinish()
        t = time.perf_counter()
        for k in range(3): GL.glDrawArrays(4, 0, 6)
        GL.glFinish(); return (time.perf_counter() - t) * 1000 / 3
    V = {'low_unpatched': (gp['low_u'], 0, 0, 0), 'low_off': (gp['low_p'], 0, 0, 0), 'low_snow1': (gp['low_p'], 1, 0, 0),
         'high_unpatched': (gp['high_u'], 0, 1, 0), 'high_off': (gp['high_p'], 0, 1, 0), 'high_snow1': (gp['high_p'], 1, 1, 0), 'high_dry1': (gp['high_p'], 0, 1, 1)}
    best = {k: 1e9 for k in V}
    res['reps'] = 15
    for r in range(15):   # interleaved, best of 15: other programs on the machine only ever add time
        for k, a in V.items(): best[k] = min(best[k], one(*a))
    res['times'] = best
else:
    res['missing'] = [k for k, v in gp.items() if not v]
print(json.dumps(res))
`;
