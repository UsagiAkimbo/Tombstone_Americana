// role 9 page test: js/weather-strike.js in jsdom with stand-ins for GFX.weatherFlash and SFX.thunder.
// (0.72) usage, beside jsdom@24 and @napi-rs/canvas: node weatherstrikeui.js <game folder> [alone]
// (the real neighbouring season modules are loaded too unless 'alone' is given)
const base = process.argv[2], WITH = process.argv[3] !== 'alone';
if (!base) { console.log('usage: node weatherstrikeui.js <game folder>  (from a folder with jsdom@24 and @napi-rs/canvas)'); process.exit(2); }
const fs = require('fs');
const { JSDOM } = require('jsdom');
const { createCanvas } = require('@napi-rs/canvas');
const html = fs.readFileSync(base + '/index.html', 'utf8').replace(/<script[^>]*><\/script>/g, '');
const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.test/' });
const w = dom.window;
w.HTMLCanvasElement.prototype.getContext = function (t) { if (t !== '2d') return null; if (!this._c) { this._c = createCanvas(this.width || 300, this.height || 150); } if (this._c.width !== this.width || this._c.height !== this.height) { this._c.width = this.width; this._c.height = this.height; } const cx = this._c.getContext('2d'); if (!cx._wrapped) { const di = cx.drawImage.bind(cx); cx.drawImage = (im, ...a) => di(im && im._c ? im._c : im, ...a); cx._wrapped = 1; } return cx; };
w.HTMLCanvasElement.prototype.toDataURL = function () { return this._c ? this._c.toDataURL() : 'data:,'; };
const errors = []; w.addEventListener('error', (e) => errors.push((e.filename || '') + ': ' + e.message));
const run = (f) => { const sc = w.document.createElement('script'); sc.textContent = fs.readFileSync(base + '/' + f, 'utf8') + '\n//# sourceURL=' + f; w.document.body.appendChild(sc); };
const order = [...fs.readFileSync(base + '/index.html', 'utf8').matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
for (const f of order) {
  if (/town-gfx\.js$|main\.js$|weather-strike\.js$/.test(f)) continue;
  if (/\/gfx\.js$/.test(f)) { const src = fs.readFileSync(base + '/js/gfx.js', 'utf8'); const a = src.indexOf('class Builder {'), b = src.indexOf('G.Builder = Builder;'); const sc = w.document.createElement('script'); sc.textContent = "const GFX = (() => { const T = THREE; " + src.slice(a, b) + " const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#c8a070'; x.fillRect(0, 0, 64, 64); const scene = new T.Group(); const G = { Builder, scene, zone: new T.Group(), basin: new T.Group(), makeModel: () => new T.Group(), TEXSETS: {}, mapImgs: { zone: c, basin: c }, mapImg: c, dayT: 0.4, mapRev: 0, vegMeshes: [], townLights: [], glowMat: new T.MeshLambertMaterial({ vertexColors: true }), map: 'zone' }; G.windMatFor = (col) => new T.MeshLambertMaterial({ color: col }); G.buildTerrainFor = (hf, colf, group, blds, railZ, map) => { const g = new T.PlaneGeometry(680, 680, 120, 120); g.rotateX(-Math.PI / 2); const p = g.attributes.position, col = new Float32Array(p.count * 3), spl = new Float32Array(p.count * 4), cc = new T.Color(), o4 = [0,0,0,0]; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = hf(x, z); p.setY(i, h); colf(x, z, h, 0.1, cc); col.set([cc.r, cc.g, cc.b], i * 3); G.SPLAT[map](x, z, h, 0.1, o4); spl.set(o4, i * 4); } g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('splat', new T.BufferAttribute(spl, 4)); group.add(new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true }))); }; " + 'const animWolf = () => {}; ' + src.slice(src.indexOf('G.animate = function'), src.indexOf('// ================= effects')) + "return G; })();"; w.document.body.appendChild(sc); continue; }
  run(f);
}
if (WITH) for (const f of ['js/weather-sky.js', 'js/weather-clouds.js', 'js/weather-vfx.js', 'js/weather-audio.js', 'js/seasons-ui.js']) if (fs.existsSync(base + '/' + f) && !order.includes(f)) run(f);
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const D = w.eval('WWD'), G = w.eval('GFX'), T = w.eval('THREE'), Wd = w.WWW, SFX = w.eval('SFX');
w.C = { ents: new Map(), you: 1, me: { id: 1, map: 'phoenix', inst: 0, l: 20 }, self: { x: 0, y: 0, z: 0, ry: 0 } };
{ let seed = 12345; w.Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
run('js/weather-strike.js');
ok(!errors.length, 'scripts load' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
ok(typeof G.weatherStrikeStats === 'function' && G.weatherHandlers.length >= 1 && G.weatherFrames.length >= 1, 'registers a weather handler and a frame function and exposes weatherStrikeStats');
// my own handler and frame (the last pushed), so neighbours don't get in the way
const H = G.weatherHandlers[G.weatherHandlers.length - 1], F = G.weatherFrames[G.weatherFrames.length - 1];
// stand-ins
let t = 0; const flashes = [], thunders = []; G.__realFlash = G.weatherFlash;
G.weatherFlash = (s) => { flashes.push({ t, s }); return true; };
SFX.thunder = (d, s) => { const st = G.weatherStrikeStats(); thunders.push({ t, d, s, dist: st.lastBoltDist }); };
if (!G.scene.isScene) { /* the stub scene is a Group: fine for adding meshes */ }
const cam = new T.PerspectiveCamera(60, 1.6, 0.3, 360);
const place = (map, x, z) => { w.C.me.map = map; w.C.self.x = x; w.C.self.z = z; w.C.self.y = Wd.heightAt(map, x, z); cam.position.set(x - 8, w.C.self.y + 4, z - 8); cam.lookAt(x, w.C.self.y + 1.5, z); cam.updateMatrixWorld(); };
let maxDC = 0;
let maxMs = 0; let times = []; const { performance: perf } = require('perf_hooks');
const sim = (sec, onStep) => { const n = Math.round(sec * 60); for (let k = 0; k < n; k++) { t += 1 / 60; const q0 = perf.now(); F(1 / 60, cam); const q1 = perf.now() - q0; if (q1 > maxMs) maxMs = q1; times.push(q1); const s = G.weatherStrikeStats(); if (s.drawCalls > maxDC) maxDC = s.drawCalls; if (onStep) onStep(s); } };
const rep = (n) => { times.sort((a, b) => a - b); const p = (q) => times[Math.min(times.length - 1, Math.floor(times.length * q))].toFixed(3); console.log('  [ms] ' + n + ': p50 ' + p(0.5) + ', p99 ' + p(0.99) + ', p99.9 ' + p(0.999) + ', max ' + maxMs.toFixed(2)); maxMs = 0; times = []; };
const bolt = G.scene.children.find(o => o.name === 'weatherBolt');

// ---- lightning: a simulated minute of a full storm on high ----
G.weatherQ = 'high'; place('phoenix', 40, 40); H('storm', 1, 'phoenix');
let prevB = 0, strikeMs = []; let boltFrames = [], minH = 1e9, maxD3 = 0, boltSeen = 0;
sim(60, (s) => {
  if (s.bolts > prevB) { strikeMs.push(times[times.length - 1]); prevB = s.bolts; }
  const b = G.scene.children.find(o => o.name === 'weatherBolt');
  if (b && b.visible) {
    boltSeen++;
    const p = b.geometry.attributes.position.array, n = b.geometry.drawRange.count / 6 * 4;
    for (let v = 0; v < n; v++) { const x = p[v * 3], y = p[v * 3 + 1], z = p[v * 3 + 2];
      minH = Math.min(minH, Math.hypot(x - w.C.self.x, z - w.C.self.z), Math.hypot(x - cam.position.x, z - cam.position.z));
      maxD3 = Math.max(maxD3, Math.hypot(x - cam.position.x, y - cam.position.y, z - cam.position.z)); }
  }
});
console.log('  strike frames (ms): ' + strikeMs.map(v => v.toFixed(2)).join(' ')); rep('storm minute high'); const st1 = G.weatherStrikeStats();
const ts = flashes.map(f => f.t);
let minGap = 1e9; for (let k = 1; k < ts.length; k++) minGap = Math.min(minGap, ts[k] - ts[k - 1]);
let maxWin = 0; for (let k = 0; k < ts.length; k++) { let n = 0; for (const u of ts) if (u >= ts[k] && u < ts[k] + 10) n++; maxWin = Math.max(maxWin, n); }
console.log('  storm minute: ' + st1.bolts + ' bolts, ' + st1.sheets + ' sheet flashes, ' + flashes.length + ' flash calls, smallest gap ' + minGap.toFixed(2) + ' s, most in 10 s ' + maxWin);
ok(st1.bolts >= 4 && st1.sheets >= 1, 'a full storm brings bolts (' + st1.bolts + ') and faint sheet lightning (' + st1.sheets + ') in a minute');
ok(minGap >= 4 && maxWin <= 3, 'comfort: every flash at least 4 s after the last (' + minGap.toFixed(2) + ') and never more than 3 in 10 s (' + maxWin + ')');
ok(flashes.every(f => f.s > 0 && f.s <= 0.85), 'flash strengths stay short of full (' + Math.min(...flashes.map(f => f.s)).toFixed(2) + ' to ' + Math.max(...flashes.map(f => f.s)).toFixed(2) + ')');
const sheetS = flashes.filter(f => !thunders.some(h => Math.abs(h.t - f.t) < 1e-6));
ok(sheetS.length === st1.sheets && sheetS.every(f => f.s <= 0.25), 'sheet lightning is a faint flash with no thunder (' + sheetS.length + ', at most ' + Math.max(0, ...sheetS.map(f => f.s)).toFixed(2) + ')');
ok(thunders.length === st1.bolts && thunders.every(h => Math.abs(h.d - h.dist * 0.9 / 343) < 1e-9), 'every bolt sends thunder, delayed by distance at 343 m/s (e.g. ' + thunders.slice(0, 3).map(h => h.dist.toFixed(0) + ' yd -> ' + h.d.toFixed(2) + ' s').join(', ') + ')');
ok(thunders.every(h => h.dist >= 120 && h.dist <= 330 && h.d >= 0.31 && h.d <= 0.87 && h.s > 0 && h.s <= 1), 'bolts strike 120 to 300 yards out (sound 0.31 to 0.87 s)');
ok(boltSeen > 0 && minH >= 85, 'the bolt is drawn far from the rider and the camera (nearest vertex ' + minH.toFixed(0) + ' yd across the ground)');
ok(maxD3 < cam.far, 'and inside the camera\'s far plane (' + maxD3.toFixed(0) + ' < ' + cam.far + ')');
const b1 = G.scene.children.find(o => o.name === 'weatherBolt');
ok(b1 && b1.geometry.drawRange.count / 6 <= 144 && b1.material.blending === T.AdditiveBlending && !b1.material.fog, 'the bolt is one mesh of at most 144 quads (core and halo), additive');
ok(maxDC <= 3 && maxDC >= 1, 'draw calls stay at 3 or fewer (most seen ' + maxDC + ')');
// the bolt leaves the screen quickly
H('clear', 0, 'phoenix'); sim(1); ok(!b1.visible && G.weatherStrikeStats().drawCalls === 0, 'a bolt lasts under half a second and clear weather draws nothing');
// low: fewer bolts, no sheets, still within comfort
H('storm', 1, 'phoenix'); const hb0 = G.weatherStrikeStats().bolts; sim(240); const highB = G.weatherStrikeStats().bolts - hb0; H('clear', 0, 'phoenix'); sim(1);
G.weatherQ = 'low'; flashes.length = 0; thunders.length = 0; const b0 = G.weatherStrikeStats().bolts, s0 = G.weatherStrikeStats().sheets;
H('storm', 1, 'phoenix'); sim(240);
rep('storm low'); const lowB = G.weatherStrikeStats().bolts - b0, lowS = G.weatherStrikeStats().sheets - s0;
ok(lowB >= 8 && lowB < highB * 0.8 && lowS === 0, 'Low keeps bolts but fewer (' + lowB + ' in four minutes against ' + highB + ' on High) and no sheet lightning');
// off: nothing
G.weatherQ = 'off'; flashes.length = 0; thunders.length = 0; maxDC = 0; sim(60);
ok(!flashes.length && !thunders.length && maxDC === 0, 'Off: no bolts, flashes, thunder or draw calls');
// indoors: nothing
G.weatherQ = 'high'; w.C.me.inst = 7; sim(30); ok(!flashes.length && !thunders.length, 'indoors (an instance): no lightning'); w.C.me.inst = 0;

rep('off/indoor'); // ---- rain rings on water ----
const L = (() => { const lv = []; const v = Wd.PHX_WATER; lv.push(v.canal.y, v.river.y); return lv; })();
let wet = null; for (let x = -300; x <= 300 && !wet; x += 3) for (let z = -300; z <= 300; z += 3) if (Wd.heightAt('phoenix', x, z) < -2.0) { wet = [x, z]; break; }
let bank = null; for (let r = 4; r <= 16 && !bank; r += 2) for (let a = 0; a < 6.28; a += 0.3) { const x = wet[0] + Math.cos(a) * r, z = wet[1] + Math.sin(a) * r; if (Wd.heightAt('phoenix', x, z) > -1.0) { bank = [x, z]; break; } }
place('phoenix', bank[0], bank[1]); H('rain', 0.8, 'phoenix'); maxDC = 0;
let maxRings = 0; sim(4, (s) => { maxRings = Math.max(maxRings, s.rings); });
const rm = G.scene.children.find(o => o.name === 'weatherRainRings'), ra = rm && rm.geometry.attributes.iPos.array;
const liveR = []; if (ra) for (let j = 0; j < 64; j++) if (t - ra[j * 4 + 3] < 0.95) liveR.push([ra[j * 4], ra[j * 4 + 1], ra[j * 4 + 2]]);
console.log('  rain by the Salt River at (' + bank.map(v => v.toFixed(0)).join(', ') + '): ' + G.weatherStrikeStats().waterCells + ' water cells, up to ' + maxRings + ' rings');
ok(maxRings > 10 && maxRings <= 64 && rm.visible && maxDC <= 1, 'rain on the river beside the rider brings rings (' + maxRings + ', at most 64), one draw call');
ok(liveR.length > 0 && liveR.every(([x, y, z]) => L.some(l => Math.abs(y - (l + 0.04)) < 1e-4) && Wd.heightAt('phoenix', x, z) < y - 0.15 && Math.hypot(x - w.C.self.x, z - w.C.self.z) < 30), 'every ring sits on the water surface (a water level + 0.04) over ground under it, near the rider');
ok(liveR.every(([x, y, z]) => Math.abs(y - (Math.min(...L) + 0.04)) < 1e-4), 'with no water meshes to ask, only the lowest level (the Salt River) counts, so no ring floats over a bank');
H('storm', 0.8, 'phoenix'); sim(2); ok(G.weatherStrikeStats().rings > 10, 'storms ring the water too');
H('snow', 0.8, 'phoenix'); sim(1.5); ok(G.weatherStrikeStats().rings === 0 && !rm.visible, 'snow: no rings (they fade and the mesh hides)');
H('dust', 0.8, 'phoenix'); sim(1.5); ok(G.weatherStrikeStats().rings === 0, 'dust: no rings');
G.weatherQ = 'low'; H('rain', 1, 'phoenix'); sim(2); ok(G.weatherStrikeStats().rings === 0 && !rm.visible, 'Low: rings off');
G.weatherQ = 'high';
let dry = null; for (let x = -300; x <= 300 && !dry; x += 7) for (let z = -300; z <= 300; z += 7) { let good = true; for (let dx = -26; dx <= 26 && good; dx += 2) for (let dz = -26; dz <= 26; dz += 2) if (Wd.heightAt('phoenix', x + dx, z + dz) < -1.0) { good = false; break; } if (good) { dry = [x, z]; break; } }
place('phoenix', dry[0], dry[1]); H('rain', 1, 'phoenix'); sim(3); ok(G.weatherStrikeStats().rings === 0, 'rain away from water: no rings');
place('zone', 0, 96); H('rain', 1, 'zone'); sim(3); ok(G.weatherStrikeStats().rings === 0, 'rain in the Reach (no water there): no rings');
// a map with one water level: the Okefenokee
let okw = null; for (let x = -300; x <= 300 && !okw; x += 5) for (let z = -300; z <= 300; z += 5) if (Wd.heightAt('okefenokee', x, z) < D.WATER_Y.okefenokee - 0.5) { okw = [x, z]; break; }
place('okefenokee', okw[0] + 1, okw[1] + 1); H('rain', 1, 'okefenokee'); sim(3); ok(G.weatherStrikeStats().rings > 10, 'rain in the Okefenokee rings its black water (' + G.weatherStrikeStats().rings + ')');

rep('rings'); // ---- dust gusts ----
place('deathvalley', 0, 0); H('dust', 1, 'deathvalley'); maxDC = 0;
let maxP = 0, puffYOk = true; sim(20, (s) => { maxP = Math.max(maxP, s.puffs); });
const dm = G.scene.children.find(o => o.name === 'weatherDustGusts');
if (dm) { const A = dm.geometry.attributes.iA.array, B = dm.geometry.attributes.iB.array; for (let k = 0; k < 24; k++) if (B[k * 4] > 0) { const h = Wd.heightAt('deathvalley', A[k * 4], A[k * 4 + 2]); if (A[k * 4 + 1] - h > 5 || A[k * 4 + 1] - h < -2 || B[k * 4] > 0.35) puffYOk = false; } }
ok(maxP >= 8 && maxP <= 24 && maxDC === 1, 'dust storms send gusts of rolling puffs past the rider (up to ' + maxP + ' puffs, at most 24), one draw call');
ok(puffYOk, 'the puffs roll low over the ground and stay faint (alpha at most 0.35)');
ok(dm && dm.material.fog === true && dm.material.transparent && dm.material.depthWrite === false, 'they are soft, fogged and write no depth');
H('rain', 1, 'deathvalley'); sim(12); ok(G.weatherStrikeStats().puffs === 0 && !dm.visible, 'no gusts outside a dust storm (the last ones blow through and go)');
H('dust', 1, 'deathvalley'); sim(6); ok(G.weatherStrikeStats().puffs > 0, 'they come back with the dust');
rep('dust'); G.weatherQ = 'low'; sim(1); ok(G.weatherStrikeStats().puffs === 0 && !dm.visible, 'Low: gusts off');
G.weatherQ = 'off'; sim(1); ok(G.weatherStrikeStats().drawCalls === 0, 'Off: nothing drawn');

// ---- with Phoenix really built: the canal rings too, the river's banks don't ----
G.weatherQ = 'high';
{ const t0 = Date.now(); G.ensureRegion('phoenix'); G.scene.updateMatrixWorld(true); { const ms = []; G.regionGroups.phoenix.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.material && o.material.transparent) ms.push(o.material.type + ':' + o.material.opacity + ':' + o.material.blending + ':' + o.geometry.attributes.position.count + '@' + o.position.y.toFixed(2)); }); console.log('  transparent meshes: ' + ms.join(' ')); } console.log('  Phoenix built in ' + (Date.now() - t0) + ' ms');
  const cw = Wd.PHX_WATER.canal; let cx = null; for (let x = -200; x <= 200 && !cx; x += 4) { const h = Wd.heightAt('phoenix', x, cw.z); if (h < cw.y - 0.3 && h > Wd.PHX_WATER.river.y) cx = x; }
  ok(cx !== null, 'found the canal bed in Phoenix (x ' + cx + ')');
  if (cx !== null) {
    let walk = null; for (let dz = 4; dz <= 14 && !walk; dz++) if (Wd.heightAt('phoenix', cx, cw.z + dz) > cw.y + 0.2) walk = cw.z + dz;
    place('phoenix', cx, walk || cw.z + 8); H('rain', 1, 'phoenix');
    let gridMs = 0; maxMs = 0; const t1 = Date.now(); sim(0.5); console.log('  slowest frame while the grid is asked of the meshes: ' + maxMs.toFixed(2) + ' ms'); gridMs = Date.now() - t1; sim(2.5);
    const ra2 = rm.geometry.attributes.iPos.array, live2 = []; for (let j = 0; j < 64; j++) if (t - ra2[j * 4 + 3] < 0.95) live2.push([ra2[j * 4], ra2[j * 4 + 1], ra2[j * 4 + 2]]);
    console.log('  by the canal: ' + G.weatherStrikeStats().waterCells + ' water cells, ' + live2.length + ' live rings; the first half second (grid and rays) took ' + gridMs + ' ms');
    { const hA = Wd.heightAt; let nh = 0, th = 0; Wd.heightAt = function (...a) { const q = perf.now(); const v = hA.apply(this, a); th += perf.now() - q; nh++; return v; };
      const io = T.Raycaster.prototype.intersectObjects; let nr = 0, tr = 0; T.Raycaster.prototype.intersectObjects = function (...a) { const q = perf.now(); const v = io.apply(this, a); tr += perf.now() - q; nr++; return v; };
      place('phoenix', cx + 50, walk || cw.z + 8); nh = 0; th = 0; maxMs = 0; times = []; sim(0.4); const tot = times.reduce((a, b) => a + b, 0);
      console.log('  probe: frames total ' + tot.toFixed(2) + ' ms; heightAt ' + nh + ' calls ' + th.toFixed(2) + ' ms; rays ' + nr + ' ' + tr.toFixed(2) + ' ms');
      Wd.heightAt = hA; T.Raycaster.prototype.intersectObjects = io; }
    for (let r = 0; r < 3; r++) { place('phoenix', cx + 12 * (r + 1), walk || cw.z + 8); maxMs = 0; times = []; sim(0.4); times.sort((a, b) => a - b); console.log('  warm rebuild ' + r + ': slowest frame ' + maxMs.toFixed(2) + ' ms, 90th ' + times[Math.floor(times.length * 0.9)].toFixed(2)); }
    place('phoenix', cx, walk || cw.z + 8); sim(2); maxMs = 0; times = []; sim(5); times.sort((a, b) => a - b); console.log('  steady rain by the canal: p50 ' + times[times.length >> 1].toFixed(3) + ' ms, 90th ' + times[Math.floor(times.length * 0.9)].toFixed(3));
    ok(live2.length > 5 && live2.every(([x, y, z]) => Math.abs(y - (cw.y + 0.04)) < 1e-4 && Math.abs(z - cw.z) <= cw.w + 2), 'by the Arizona Canal the rings sit on the canal, not on the river level');
  }
  place('phoenix', bank[0], bank[1]); H('rain', 0.8, 'phoenix'); sim(3);
  const ra3 = rm.geometry.attributes.iPos.array, live3 = []; for (let j = 0; j < 64; j++) if (t - ra3[j * 4 + 3] < 0.95) live3.push([ra3[j * 4], ra3[j * 4 + 1], ra3[j * 4 + 2]]);
  ok(live3.length > 5 && live3.every(([x, y, z]) => Math.abs(y - (Wd.PHX_WATER.river.y + 0.04)) < 1e-4 && Wd.heightAt('phoenix', x, z) < y - 0.15), 'by the Salt River with the meshes asked: rings on the river only (' + live3.length + '), none on its banks at canal height');
}

// ---- no allocation per frame ----
G.weatherQ = 'high'; place('phoenix', bank[0], bank[1]); H('storm', 1, 'phoenix'); sim(5);
let nV = 0, nC = 0, nF = 0; const V0 = T.Vector3, C0 = T.Color, F0 = w.Float32Array;
T.Vector3 = new Proxy(V0, { construct(tg, a) { nV++; return new tg(...a); } }); T.Color = new Proxy(C0, { construct(tg, a) { nC++; return new tg(...a); } });
w.Float32Array = new Proxy(F0, { construct(tg, a) { nF++; return new tg(...a); } });
sim(20); H('dust', 1, 'phoenix'); sim(10);
T.Vector3 = V0; T.Color = C0; w.Float32Array = F0;
ok(nV === 0 && nC === 0 && nF === 0, 'no vectors, colours or typed arrays made per frame (storm with rings, then dust): ' + nV + '/' + nC + '/' + nF);
if (WITH && G.weatherSet && G.weatherFrame) {
  G.weatherFlash = G.__realFlash || G.weatherFlash; G.weatherQ = 'high'; place('phoenix', 40, 40);
  const b0 = G.weatherStrikeStats().bolts; let calls = 0; const rf = SFX.thunder; SFX.thunder = (d, st) => { calls++; };
  G.weatherSet('storm', 1, 'phoenix'); for (let k = 0; k < 3600; k++) { t += 1 / 60; G.weatherFrame(1 / 60, cam); }
  ok(G.weatherStrikeStats().bolts - b0 >= 3 && calls >= 3, 'through the glue (G.weatherSet / G.weatherFrame from seasons-ui.js): ' + (G.weatherStrikeStats().bolts - b0) + ' bolts and thunder in a minute');
}
ok(!errors.length, 'no errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
console.log('  slowest single frame of this module in node: ' + maxMs.toFixed(2) + ' ms');
console.log(failed ? failed + ' FAILED' : 'ALL PASS');
process.exit(failed ? 1 : 0);
