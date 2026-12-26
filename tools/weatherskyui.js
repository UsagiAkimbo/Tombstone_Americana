// role 7 own test (0.72): js/weather-sky.js in jsdom with the real sky slice of js/gfx.js and the real shared world:
// sky, sun, hemisphere light and fog under every weather kind, the sight floor, lightning flash caps, seasons on the sky.
// Run beside jsdom@24: node weatherskyui.js <game folder> [print]
const base = process.argv[2];
if (!base) { console.log('usage: node weatherskyui.js <game folder>  (from a folder with jsdom@24 and @napi-rs/canvas)'); process.exit(2); }
const fs = require('fs');
const { JSDOM } = require('jsdom');
const dom = new JSDOM('<!doctype html><html><body></body></html>', { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.test/' });
const w = dom.window;
const errors = []; w.addEventListener('error', (e) => errors.push((e.filename || '') + ': ' + e.message));
const addSrc = (txt, name) => { const sc = w.document.createElement('script'); sc.textContent = txt + '\n//# sourceURL=' + name; w.document.body.appendChild(sc); };
const run = (f) => addSrc(fs.readFileSync(base + '/' + f, 'utf8'), f);
const order = [...fs.readFileSync(base + '/index.html', 'utf8').matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
for (const f of order) { if (/^vendor\/|^config\.js$|^shared\//.test(f)) run(f); }
for (const f of ['shared/seasons.js']) if (fs.existsSync(base + '/' + f) && !order.includes(f)) run(f);
// GFX: the real sky slice of gfx.js, with the lights and fog G.init makes
const src = fs.readFileSync(base + '/js/gfx.js', 'utf8');
const a = src.indexOf('// ================= sky and day cycle'), b = src.indexOf('// ================= terrain');
addSrc("const GFX = (() => { const T = THREE, D = WWD, W = WWW; const G = {}; " + src.slice(a, b) +
  " G.scene = new T.Scene(); G.cam = new T.PerspectiveCamera(60, 1, 0.3, 900); G.hemi = new T.HemisphereLight(0xbfd8ff, 0x6a4a2a, 0.9); G.sun = new T.DirectionalLight(0xffe2b0, 2.4);" +
  " G.scene.add(G.hemi, G.sun, G.sun.target); G.lamp = new T.PointLight(0xffc878, 0, 26, 2); G.scene.fog = new T.Fog(0xd8b88a, 60, 340); G.preset = { view: 360 }; G.presetName = 'high'; buildSky(); return G; })();", 'gfx-sky-stub.js');
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const G = w.eval('GFX'), D = w.WWD, Wd = w.WWW, T = w.THREE;
const baseUpdate = G.updateSky;
run('js/weather-sky.js');
ok(!errors.length, 'scripts load' + (errors.length ? ': ' + errors.join(' | ') : ''));
ok(G.updateSky !== baseUpdate && typeof G.weatherFlash === 'function' && Array.isArray(G.weatherHandlers) && G.weatherHandlers.length === 1, 'updateSky wrapped, weatherFlash and a weather handler added');
const WS = G.weatherSky; let fakeT = 1000; WS.now = () => fakeT;
const focus = new T.Vector3(0, 0, 0);
const snap = () => ({ near: G.scene.fog.near, far: G.scene.fog.far, sun: G.sun.intensity, hemi: G.hemi.intensity, fog: G.scene.fog.color.clone(), hor: G.skyMat.uniforms.hor.value.clone(), top: G.skyMat.uniforms.top.value.clone(), sunC: G.sun.color.clone(), hemiC: G.hemi.color.clone(), gnd: G.hemi.groundColor.clone(), lamp: G.lamp.intensity });
const sat = (c) => Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b);
const lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
// a fixed noon, no season effect for the weather checks
const realPhase = D.seasonPhase, realOf = D.seasonOf, realClim = D.climateOf, realLook = D.seasonLook;
D.seasonPhase = () => ({ season: 'spring', t: 0.5 }); D.climateOf = () => 'desert'; D.seasonLook = () => ({ snow: 0 });
const frame = (map, dt) => { G.dayT = 0.5; G.updateSky(dt, focus, map, 0); };
const OUT = 'zone';
frame(OUT, 0); const clear0 = snap();
// the unwrapped reference at the same moment
const refFrame = (map) => { G.dayT = 0.5; baseUpdate(0, focus, map, 0); return snap(); };
const ref = refFrame(OUT); frame(OUT, 0);
ok(Math.abs(ref.sun - clear0.sun) < 1e-6 && Math.abs(ref.far - clear0.far) < 1e-6 && ref.hor.equals(clear0.hor), 'clear weather leaves the day cycle exactly as it was');
const kinds = ['cloudy', 'rain', 'storm', 'snow', 'fog', 'dust'], res = {};
for (const k of kinds) {
  G.weatherHandlers[0]('clear', 0, OUT, true); frame(OUT, 0.016);
  G.weatherHandlers[0](k, 1, OUT); frame(OUT, 0.016);
  const s0 = snap();
  for (let n = 0; n < 50; n++) frame(OUT, 0.1);   // 5 s in
  const s5 = snap();
  for (let n = 0; n < 200; n++) frame(OUT, 0.1);  // 25 s in
  const s25 = snap(); res[k] = s25;
  ok(Math.abs(s0.sun - clear0.sun) < 0.05 && s5.sun < s0.sun && s25.sun < s5.sun, k + ': sun eases down (' + clear0.sun.toFixed(2) + ' -> ' + s5.sun.toFixed(2) + ' at 5 s -> ' + s25.sun.toFixed(2) + ' at 25 s)');
  ok(s25.far < clear0.far && s25.near <= clear0.near && s25.far >= 110, k + ': fog in (' + clear0.near.toFixed(0) + '/' + clear0.far.toFixed(0) + ' -> ' + s25.near.toFixed(0) + '/' + s25.far.toFixed(0) + '), sight floor kept');
  ok(s25.fog.equals(G.skyMat.uniforms.hor.value), k + ': fog colour follows the horizon');
}
ok(res.rain.sun < res.cloudy.sun && res.storm.sun < res.rain.sun && lum(res.storm.hor) < lum(res.rain.hor) && lum(res.rain.hor) < lum(res.cloudy.hor), 'rain darker than cloud, storm darker still');
ok(sat(res.cloudy.top) < sat(clear0.top) && sat(res.cloudy.hor) < sat(clear0.hor), 'cloud greys the sky top and horizon');
ok(res.fog.far < res.rain.far && res.dust.far < res.cloudy.far, 'fog and dust shorten sight the most');
ok(res.dust.hor.r > res.dust.hor.b * 1.3 && res.dust.fog.r > res.dust.fog.b * 1.3 && res.dust.sunC.r > res.dust.sunC.b, 'dust tints horizon, fog and sun ochre');
ok(res.snow.hemi > clear0.hemi && lum(res.snow.hor) >= lum(res.cloudy.hor) && res.snow.sunC.b / res.snow.sunC.r > clear0.sunC.b / clear0.sunC.r && lum(res.snow.gnd) > lum(clear0.gnd), 'snow brightens and cools the light and the ground bounce');
ok(res.storm.lamp > 0 && clear0.lamp === 0, 'the lantern glows a little under a storm by day');
// easing out
G.weatherHandlers[0]('clear', 0, OUT); frame(OUT, 0.016); const o0 = snap(); for (let n = 0; n < 100; n++) frame(OUT, 0.1); const o10 = snap(); for (let n = 0; n < 120; n++) frame(OUT, 0.1); const o22 = snap();
ok(o10.sun > o0.sun && o10.sun < clear0.sun - 0.05 && Math.abs(o22.sun - clear0.sun) < 1e-3 && Math.abs(o22.far - clear0.far) < 1e-2, 'clearing eases back over about 20 s');
// a new map snaps
G.weatherHandlers[0]('rain', 1, 'basin'); frame('basin', 0.016); const sn = snap(); G.weatherHandlers[0]('clear', 0, 'basin', true); frame('basin', 0.016);
const basinRef = (() => { G.dayT = 0.5; baseUpdate(0, focus, 'basin', 0.35); return snap(); })();
G.weatherHandlers[0]('rain', 1, 'basin'); frame('basin', 0.016); G.dayT = 0.5; G.updateSky(0, focus, 'basin', 0.35); const sn2 = snap();
ok(sn.sun < basinRef.sun * 0.5, 'arriving on a new map shows its weather at once');
// no allocation: count Color constructions over many frames
let made = 0; const C0 = T.Color; const proto = C0.prototype; const origSet = proto.setHex;
// indoors and caverns untouched
const rooms = Object.keys(Wd.ROOMS || {}); const caves = Object.keys(D.REGIONS || {}).filter(m => D.REGIONS[m].under && !Wd.ROOMS[m]);
ok(rooms.length > 0 && caves.length > 0, 'found rooms (' + rooms.length + ') and caverns (' + caves.join(',') + ')');
for (const m of [rooms[0], caves[0]]) {
  G.weatherHandlers[0]('storm', 1, m, true); const ri = refFrame(m); G.dayT = 0.5; G.updateSky(0.1, focus, m, 0); const rw = snap();
  ok(Math.abs(ri.sun - rw.sun) < 1e-6 && Math.abs(ri.hemi - rw.hemi) < 1e-6 && ri.far === rw.far && ri.near === rw.near && ri.fog.equals(rw.fog), m + ': indoors untouched even with a storm sent');
  ok(G.weatherFlash(1) === false, m + ': no lightning flash indoors');
}
// the flash and its comfort cap
G.weatherHandlers[0]('storm', 1, OUT, true); frame(OUT, 0.016); const stormS = snap();
G.weatherQ = 'off'; ok(G.weatherFlash(1) === false, 'weather Off: no flashes'); G.weatherQ = 'high';
fakeT = 2000; ok(G.weatherFlash(1) === true, 'a flash is accepted');
frame(OUT, 0.016); const fl = snap();
ok(fl.sun > stormS.sun + 1 && fl.sun <= 3.4 + 1e-6 && fl.hemi <= 1.7 + 1e-6 && fl.sunC.b > fl.sunC.r, 'it lifts sun and hemisphere, bluish, under the caps (sun ' + stormS.sun.toFixed(2) + ' -> ' + fl.sun.toFixed(2) + ', hemi ' + stormS.hemi.toFixed(2) + ' -> ' + fl.hemi.toFixed(2) + ')');
ok(!(fl.hor.r >= 0.99 && fl.hor.g >= 0.99 && fl.hor.b >= 0.99) && !(fl.sunC.r >= 0.99 && fl.sunC.g >= 0.99), 'never full white');
for (let n = 0; n < 10; n++) frame(OUT, 0.05); const fl2 = snap();
ok(Math.abs(fl2.sun - stormS.sun) < 0.02, 'it falls off within half a second');
let acc = 0; const times = [];
for (let s = 0; s <= 60; s += 0.25) { fakeT = 2000 + s; if (G.weatherFlash(1)) { acc++; times.push(s); } frame(OUT, 0.25); }
let gapOk = true, winOk = true; for (let j = 1; j < times.length; j++) if (times[j] - times[j - 1] < 4) gapOk = false;
for (const t0 of times) if (times.filter(t => t >= t0 && t < t0 + 10).length > 3) winOk = false;
ok(times[0] >= 4 && gapOk && winOk && acc >= 10, 'asked every quarter second for a minute: ' + acc + ' flashes, at least 4 s apart, never more than 3 in 10 s');
// season (let the last flash fade first)
for (let n = 0; n < 20; n++) frame(OUT, 0.1);
D.seasonPhase = () => ({ season: 'winter', t: 0.5 }); D.climateOf = () => 'north';
G.weatherHandlers[0]('clear', 0, 'minnesota', true); G.dayT = 0.31; G.updateSky(0.016, focus, 'minnesota', 0); const wm = snap();
G.dayT = 0.31; baseUpdate(0, focus, 'minnesota', 0); const wmRef = snap();
ok(wm.sunC.b / wm.sunC.r > wmRef.sunC.b / wmRef.sunC.r + 0.05, 'a northern winter morning is cooler');
D.seasonPhase = () => ({ season: 'summer', t: 0.5 }); D.climateOf = () => 'desert';
G.weatherHandlers[0]('clear', 0, 'zone', true); G.dayT = 0.6; G.updateSky(0.016, focus, 'zone', 0); const sa = snap();
G.dayT = 0.6; baseUpdate(0, focus, 'zone', 0); const saRef = snap();
console.log(JSON.stringify(WS.state()), sa.sunC.getHexString(), saRef.sunC.getHexString(), wm.sunC.getHexString(), wmRef.sunC.getHexString()); ok(sa.sunC.r / sa.sunC.b > saRef.sunC.r / saRef.sunC.b + 0.03, 'a summer afternoon is warmer');
// no per-frame allocation in the wrap: count new Colors/Vectors made by the wrap beyond the base
let cnt = 0; const OC = w.THREE.Color; 
const countRun = (fn) => { const orig = OC.prototype.clone; let c = 0; OC.prototype.clone = function () { c++; return orig.call(this); }; fn(); OC.prototype.clone = orig; return c; };
const cBase = countRun(() => { for (let n = 0; n < 50; n++) { G.dayT = 0.5; baseUpdate(0.016, focus, 'zone', 0); } });
G.weatherHandlers[0]('storm', 0.7, 'zone', true);
const cWrap = countRun(() => { for (let n = 0; n < 50; n++) { G.dayT = 0.5; G.updateSky(0.016, focus, 'zone', 0); } });
ok(cWrap === cBase, 'the wrap clones no colours per frame (' + cBase + ' vs ' + cWrap + ')');
// night: weather never lights up a night sky
D.seasonPhase = () => ({ season: 'spring', t: 0.5 }); D.climateOf = () => 'desert';
for (const k of ['storm', 'snow', 'fog', 'dust']) {
  G.weatherHandlers[0](k, 1, 'zone', true); G.dayT = 0.02; G.updateSky(0.016, focus, 'zone', 0); const nw = snap();
  G.dayT = 0.02; baseUpdate(0, focus, 'zone', 0); const nr = snap();
  ok(lum(nw.hor) <= lum(nr.hor) * 1.15 + 1e-4 && lum(nw.top) <= lum(nr.top) * 1.15 + 1e-4 && nw.sun <= nr.sun + 1e-6 && nw.far >= Math.min(nr.far, 110) - 1e-6, k + ' at night: sky stays dark (' + lum(nr.hor).toFixed(4) + ' -> ' + lum(nw.hor).toFixed(4) + '), sight ' + nr.far.toFixed(0) + ' -> ' + nw.far.toFixed(0));
}
console.log(failed ? failed + ' FAILED' : 'ALL PASS');
// tuning print
if (process.argv[3] === 'print') for (const k of kinds) console.log(k, 'sun', res[k].sun.toFixed(2), 'hemi', res[k].hemi.toFixed(2), 'fog', res[k].near.toFixed(0) + '/' + res[k].far.toFixed(0), 'hor', res[k].hor.getHexString());
process.exit(failed ? 1 : 0);
