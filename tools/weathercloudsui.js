// role 18 self-test (0.72): js/weather-clouds.js in the page (jsdom), loaded the way tools/worldeventsui.js loads the game:
// the cloud dome under every weather kind, High/Low/Off, indoors, night and lightning. Run beside jsdom@24: node weathercloudsui.js <game folder>
const base = process.argv[2];
if (!base) { console.log('usage: node weathercloudsui.js <game folder>  (from a folder with jsdom@24 and @napi-rs/canvas)'); process.exit(2); }
const fs = require('fs');
const { JSDOM } = require('jsdom');
const { createCanvas } = require('@napi-rs/canvas');
const html = fs.readFileSync(base + '/index.html', 'utf8').replace(/<script[^>]*><\/script>/g, '');
const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.test/' });
const w = dom.window;
w.HTMLCanvasElement.prototype.getContext = function (t) { if (t !== '2d') return null; if (!this._c) this._c = createCanvas(this.width || 300, this.height || 150); return this._c.getContext('2d'); };
w.HTMLCanvasElement.prototype.toDataURL = function () { return 'data:,'; };
const errors = []; w.addEventListener('error', (e) => errors.push((e.filename || '') + ': ' + e.message));
const run = (f) => { const sc = w.document.createElement('script'); sc.textContent = fs.readFileSync(base + '/' + f, 'utf8') + '\n//# sourceURL=' + f; w.document.body.appendChild(sc); };
const order = [...fs.readFileSync(base + '/index.html', 'utf8').matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
for (const f of order) {
  if (/town-gfx\.js$|main\.js$/.test(f)) continue;
  if (/\/gfx\.js$/.test(f)) { const sc = w.document.createElement('script'); sc.textContent = "const GFX = (() => { const T = THREE; const G = { scene: new T.Scene(), cam: new T.PerspectiveCamera(60, 1, 0.3, 900), presetName: 'high', dayT: 0.4 }; G.scene.fog = new T.Fog(0xd8b88a, 60, 340); G.skyMat = new T.ShaderMaterial({ uniforms: { top: { value: new T.Color(0x3d7fd0) }, hor: { value: new T.Color(0xe9cfa6) }, sunDir: { value: new T.Vector3(0, 1, 0) }, sunCol: { value: new T.Color(0xffffff) }, night: { value: 0 }, time: { value: 0 } } }); G.sky = new T.Mesh(new T.SphereGeometry(700, 8, 4), G.skyMat); G.scene.add(G.sky); return G; })();"; w.document.body.appendChild(sc); continue; }
  if (/js\/weather-clouds\.js$/.test(f)) continue; // loaded below, once
  run(f);
}
// the shared core may not exist yet: give the page a climateOf if it is missing
w.eval("if (!WWD.climateOf) WWD.climateOf = (m) => (/^(dng|raid|room)/.test(m) || (WWW.ROOMS && WWW.ROOMS[m])) ? 'indoor' : 'desert';");
w.eval('var C = window.C'); w.C = { me: { map: 'zone', inst: 0 } };
const before = errors.length;
run('js/weather-clouds.js');
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
ok(errors.length === before, 'weather-clouds.js loads' + (errors.length ? ': ' + errors.join(' | ') : ''));
const G = w.eval('GFX'), T = w.eval('THREE');
ok(Array.isArray(G.weatherHandlers) && G.weatherHandlers.length >= 1 && Array.isArray(G.weatherFrames) && G.weatherFrames.length >= 1, 'it registers a weather handler and a frame hook (creating the arrays)');
const H = G.weatherHandlers[G.weatherHandlers.length - 1], F = G.weatherFrames[G.weatherFrames.length - 1];
const step = (sec, dt = 1 / 60) => { for (let t = 0; t < sec; t += dt) F(dt, G.cam); };
const count = () => { let n = 0; G.scene.traverse(o => { if (o.name === 'weatherClouds') n++; }); return n; };
H('clear', 0.5, 'zone'); step(0.1);
const snapOk = Math.abs(G.cloudState().cur.cover - (G.CLOUD_LOOKS.clear.cover[0] + G.CLOUD_LOOKS.clear.cover[1]) / 2) < 1e-3;
ok(count() === 1 && G.cloudMesh && G.cloudMesh.material.isShaderMaterial, 'the cloud dome is made once, in the scene');
for (let i = 0; i < 5; i++) { H('cloudy', 0.5, 'zone'); step(0.05); } H('clear', 0.5, 'zone');
ok(count() === 1, 'and only once, however often the weather is set');
const S = () => G.cloudState(), L = G.CLOUD_LOOKS;
ok(G.cloudMesh.material.uniforms.uTop === G.skyMat.uniforms.top && G.cloudMesh.material.uniforms.uSunDir === G.skyMat.uniforms.sunDir && G.cloudMesh.material.uniforms.uFogCol.value === G.scene.fog.color, 'it shares the sky\'s colours, sun and the fog colour by reference');
const tgtOf = (k, i, key) => L[k][key][0] + (L[k][key][1] - L[k][key][0]) * i;
ok(snapOk, 'the first weather snaps (no drift on arrival)');
const st0 = G.cloudStats(); ok(st0.drawCalls === 1 && st0.visible && st0.variant === 'high', 'clear: a few small clouds, one draw call, full shader');
// easing for each weather
const kinds = ['cloudy', 'rain', 'storm', 'snow', 'fog', 'dust', 'clear'];
for (const k of kinds) {
  const from = S().cur.cover, to = tgtOf(k, 0.8, 'cover');
  H(k, 0.8, 'zone'); step(1);
  const after1 = S().cur.cover;
  step(5); const after6 = S().cur.cover;
  step(16); const after22 = S().cur.cover;
  const movingRight = Math.abs(to - from) < 0.02 || (Math.sign(after1 - from) === Math.sign(to - from) && Math.abs(after1 - from) < Math.abs(to - from) * 0.25);
  ok(movingRight && Math.abs(after6 - to) < Math.abs(after1 - to) + 1e-9 && Math.abs(after22 - to) < Math.max(0.05 * Math.abs(to - from), 0.01), k + ': coverage eases toward ' + to.toFixed(2) + ' (' + from.toFixed(2) + ' -> ' + after1.toFixed(2) + ' at 1 s -> ' + after22.toFixed(2) + ' at 22 s)');
  if (k === 'storm') ok(S().cur.tower > 0.5 && S().cur.dark > 0.6, 'storm: dark heavy overcast with towers on the horizon');
  if (k === 'dust') ok(S().cur.haze > 0.5 && S().cur.cover < 0.1 && G.cloudStats().drawCalls === 1, 'dust: ochre haze and no distinct clouds');
  if (k === 'snow') ok(S().cur.flat > 0.7 && S().cur.pale > 0.4 && S().cur.dark < 0.15, 'snow: flat pale overcast');
  if (k === 'fog') ok(S().cur.low > 0.6, 'fog: a low milky layer');
}
// indoors
H('rain', 1, 'zone'); step(1);
w.C.me.map = 'raid_test'; H(null, 0, 'raid_test'); step(0.1);
ok(!G.cloudMesh.visible && G.cloudStats().drawCalls === 0, 'hidden indoors (no draw call)');
w.C.me.map = 'zone'; H('rain', 1, 'zone'); step(0.1);
ok(G.cloudMesh.visible && Math.abs(S().cur.cover - tgtOf('rain', 1, 'cover')) < 1e-6, 'back outdoors it shows again at once with the current weather');
G.sky.visible = false; step(0.1); ok(!G.cloudMesh.visible, 'hidden when the sky is hidden (rooms and caverns in G.updateSky)'); G.sky.visible = true; step(0.1);
H('rain', 1, 'dng_somewhere'); step(0.1); ok(!G.cloudMesh.visible, 'hidden in an indoor climate even if a handler sends weather'); H('rain', 1, 'zone'); step(0.1);
// quality
const m = G.cloudMesh.material;
G.weatherQ = 'high'; step(0.1); const v2 = m.defines.CLOUD_Q, ver2 = m.version;
G.weatherQ = 'low'; step(0.1); const v1 = m.defines.CLOUD_Q;
ok(v2 === 2 && v1 === 1 && m.version > ver2 && G.cloudStats().variant === 'low', 'Weather Low switches to the single-octave shader variant (a new program)');
G.weatherQ = 'high'; G.presetName = 'low'; step(0.1); ok(m.defines.CLOUD_Q === 1, 'the low graphics preset uses the cheap variant too');
G.presetName = 'high'; step(0.1); ok(m.defines.CLOUD_Q === 2 && G.cloudStats().variant === 'high', 'High brings the full shader back');
G.weatherQ = 'off'; step(0.1); ok(!G.cloudMesh.visible && G.cloudStats().drawCalls === 0, 'Weather Off: no clouds, no draw call');
G.weatherQ = 'high'; step(0.1); ok(G.cloudMesh.visible, 'and they come back when it is turned on');
// shader source sanity
const fs2 = m.fragmentShader;
ok(/CLOUD_Q > 1/.test(fs2) && !/texture2D|sampler2D/.test(fs2), 'no textures in the cloud shader');
let bal = 0; for (const ch of fs2) { if (ch === '{') bal++; if (ch === '}') bal--; if (bal < 0) break; } let par = 0; for (const ch of fs2) { if (ch === '(') par++; if (ch === ')') par--; }
ok(bal === 0 && par === 0, 'the shader\'s braces and brackets balance');
// no per-frame allocation (rough: run many frames and compare heap)
H('storm', 1, 'zone'); step(1); if (global.gc) global.gc();
const noop = () => {}; const stepN = (f) => { for (let t = 0; t < 60; t += 1 / 60) f(1 / 60, G.cam); };
stepN(noop); if (global.gc) global.gc(); let b0 = process.memoryUsage().heapUsed; stepN(noop); const hbase = process.memoryUsage().heapUsed - b0;
// the least of five rounds (the JIT installing optimised code also lands on the heap now and then; a real per-frame
// allocation would show in every round)
let best = Infinity; for (let r = 0; r < 5; r++) { stepN(F); if (global.gc) global.gc(); const h0 = process.memoryUsage().heapUsed; stepN(F); best = Math.min(best, process.memoryUsage().heapUsed - h0 - hbase); }
const h0 = 0, h1 = best;
console.log('  heap: empty loop ' + Math.round(hbase / 1024) + ' KB, with clouds (least of 5 rounds) ' + Math.round((best + hbase) / 1024) + ' KB');
ok(h1 - h0 < 3e5, 'running 3,600 frames allocates next to nothing (' + Math.round((h1 - h0) / 1024) + ' KB)');
// camera follow
const cam = new T.PerspectiveCamera(); cam.position.set(120, 30, -40); cam.updateMatrixWorld();
G.cloudMesh.onBeforeRender.call(G.cloudMesh, null, G.scene, cam);
const e = G.cloudMesh.matrixWorld.elements; ok(e[12] === 120 && e[13] === 30 && e[14] === -40, 'the dome follows the camera that draws it');
console.log(failed ? failed + ' FAILED' : 'ALL PASS');
process.exit(failed ? 1 : 0);
