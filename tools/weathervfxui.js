// role 8 own test (0.72): js/weather-vfx.js in the page (jsdom): rain, storm, snow and dust particles in one instanced
// mesh and one draw call, at most 6,000 on High and a third on Low, none on Off or indoors, made once and reused, dimmer
// at night, the shared G.weatherWind, and CPU per frame. Run beside jsdom@24 and @napi-rs/canvas: node weathervfxui.js <game folder>
const base = process.argv[2];
if (!base) { console.log('usage: node weathervfxui.js <game folder>  (from a folder with jsdom@24 and @napi-rs/canvas)'); process.exit(2); }
const fs = require('fs');
const { JSDOM } = require('jsdom');
const { createCanvas } = require('@napi-rs/canvas');
const html = fs.readFileSync(base + '/index.html', 'utf8').replace(/<script[^>]*><\/script>/g, '');
const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.test/' });
const w = dom.window;
// canvases that really draw (napi), so the drawing code runs for real
w.HTMLCanvasElement.prototype.getContext = function (t) { if (t !== '2d') return null; if (!this._c) { this._c = createCanvas(this.width || 300, this.height || 150); } if (this._c.width !== this.width || this._c.height !== this.height) { this._c.width = this.width; this._c.height = this.height; } const cx = this._c.getContext('2d'); if (!cx._wrapped) { const di = cx.drawImage.bind(cx); cx.drawImage = (im, ...a) => di(im && im._c ? im._c : im, ...a); cx._wrapped = 1; } return cx; };
w.HTMLCanvasElement.prototype.toDataURL = function () { return this._c ? this._c.toDataURL() : 'data:,'; };
const errors = []; w.addEventListener('error', (e) => errors.push((e.filename||'') + ': ' + e.message));
const run = (f) => { const sc = w.document.createElement('script'); sc.textContent = fs.readFileSync(base + '/' + f, 'utf8') + '\n//# sourceURL=' + f; w.document.body.appendChild(sc); };
const order = [...fs.readFileSync(base + '/index.html', 'utf8').matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
for (const f of order) {
  if (/town-gfx\.js$/.test(f)) continue; if (/main\.js$/.test(f)) { run('js/weather-vfx.js'); continue; }
  // like the real gfx.js: GFX is a top-level const, NOT a window property; its map image is a canvas
  if (/\/gfx\.js$/.test(f)) { const src = fs.readFileSync(base + '/js/gfx.js', 'utf8'); const a = src.indexOf('class Builder {'), b = src.indexOf('G.Builder = Builder;'); const sc = w.document.createElement('script'); sc.textContent = "const GFX = (() => { const T = THREE; " + src.slice(a, b) + " const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#c8a070'; x.fillRect(0, 0, 64, 64); const scene = new T.Group(); const G = { Builder, scene, zone: new T.Group(), basin: new T.Group(), makeModel: () => new T.Group(), TEXSETS: {}, mapImgs: { zone: c, basin: c }, mapImg: c, dayT: 0.4, mapRev: 0, vegMeshes: [], townLights: [], glowMat: new T.MeshLambertMaterial({ vertexColors: true }), map: 'zone' }; G.windMatFor = (col) => new T.MeshLambertMaterial({ color: col }); G.buildTerrainFor = (hf, colf, group, blds, railZ, map) => { const g = new T.PlaneGeometry(680, 680, 120, 120); g.rotateX(-Math.PI / 2); const p = g.attributes.position, col = new Float32Array(p.count * 3), spl = new Float32Array(p.count * 4), cc = new T.Color(), o4 = [0,0,0,0]; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = hf(x, z); p.setY(i, h); colf(x, z, h, 0.1, cc); col.set([cc.r, cc.g, cc.b], i * 3); G.SPLAT[map](x, z, h, 0.1, o4); spl.set(o4, i * 4); } g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('splat', new T.BufferAttribute(spl, 4)); group.add(new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true }))); }; " + 'const animWolf = () => {}; ' + src.slice(src.indexOf('G.animate = function'), src.indexOf('// ================= effects')) + "return G; })();"; w.document.body.appendChild(sc); continue; }
  run(f);
}
const cssTxt = fs.readFileSync(base + '/style.css', 'utf8'); const stEl = w.document.createElement('style'); stEl.textContent = cssTxt; w.document.head.appendChild(stEl);
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
ok(!errors.length, 'all interface scripts load' + (errors.length ? ': ' + errors.join(' | ') : ''));
const D = w.eval('WWD'), U = w.eval('UI');
const r = D.rng(4), mk = (s, q, o) => D.makeItem(r, 10, q, s, 'gunslinger', null, o);
const eq = {}; for (const s of D.SLOTS) if (s !== 'trinket2') eq[s] = mk(D.typeOfSlot(s), 1 + (s === 'chest' ? 1 : 0)); eq.waist.dur = 0; eq.feet.dur = 5; eq.weapon.bound = 1;

const sent = [];
w.eval('var C = window.C'); w.C = { ents: new Map(), you: 1, send: (m) => sent.push(m), me: { id: 1, cls: 'gunslinger', race: 'settler', n: 'Tester', l: 10, xp: 0, xn: 100, $: 5000, bags: [mk('legs', 3)], eq, tal: [], st: { hp: 300, armor: 200, grit: 20, might: 60, spirit: 0, crit: 7, haste: 2, wmin: 20, wmax: 30, spd: 1.8 }, q: {}, qd: {}, map: 'zone', party: null, kn: [], fix: 1, fixCost: 120, ilvl: 11.3 }, self: { x: 0, z: 96, ry: 0 } };
// ---------------- 0.72 weather particles (role 8) ----------------
const G = w.eval('GFX'), T = w.eval('THREE');
ok(typeof G.weatherVfxStats === 'function' && Array.isArray(G.weatherHandlers) && Array.isArray(G.weatherFrames), 'the module registers a handler, a frame hook and the stats');
// the shader chunks it includes all exist
{ const src = w.eval('GFX')._weatherVfx; const K = src.KINDS; ok(K.rain && K.storm && K.snow && K.dust, 'four kinds of particles'); }
if (!G.scene) G.scene = new T.Scene();
G.cam = new T.PerspectiveCamera(60, 1.6, 0.3, 900); G.cam.position.set(10, 8, 90);
G.night = 0; G.weatherQ = 'high';
const me = w.C.me; me.map = 'zone'; me.inst = 0; w.C.self = { x: 10, z: 100, ry: 0 };
const set = (k, i, map) => { for (const h of G.weatherHandlers) h(k, i, map || me.map); };
const frames = (n, dt) => { for (let j = 0; j < n; j++) for (const f of G.weatherFrames) f(dt || 1 / 60, G.cam); };
const st = () => G.weatherVfxStats();
const meshes = () => { const a = []; G.scene.traverse(o => { if (o.name === 'weatherVfx') a.push(o); }); return a; };
set('clear', 0); frames(30);
ok(st().drawCalls === 0 && st().count === 0 && meshes().length === 0, 'clear sky: nothing drawn and nothing in the scene');
set('rain', 1); frames(600);
const m1 = meshes()[0];
ok(meshes().length === 1 && st().drawCalls === 1 && st().kind === 'rain', 'rain: one mesh, one draw call');
ok(st().count > 4500 && st().count <= 6000, 'heavy rain on high: ' + st().count + ' streaks (<= 6000)');
const mat = m1.material, geo = m1.geometry;
ok(mat.isShaderMaterial && mat.transparent && !mat.depthWrite && mat.fog && m1.frustumCulled === false, 'transparent, no depth write, fog on, not culled');
// shader includes resolve
{ const inc = (s) => [...s.matchAll(/#include <(\w+)>/g)].map(x => x[1]); const miss = inc(mat.vertexShader).concat(inc(mat.fragmentShader)).filter(n => !T.ShaderChunk[n]); ok(!miss.length, 'every shader chunk it includes exists' + (miss.length ? ': ' + miss : '')); }
ok(geo.isInstancedBufferGeometry && geo.attributes.aSeed.count === 6000 && geo.index.count === 6, 'one quad, 6000 seeds made once');
set('rain', 0.1); frames(900);
const lowI = st().count; ok(lowI > 600 && lowI < 2000, 'light rain draws fewer: ' + lowI);
ok(st().opacity < 0.3, 'and fainter: ' + st().opacity.toFixed(3));
set('storm', 1); frames(600);
ok(st().kind === 'storm' && st().count === 6000 && meshes()[0] === m1, 'storm: all 6000, same mesh');
ok(Math.abs(mat.uniforms.uVel.value.x) + Math.abs(mat.uniforms.uVel.value.z) > 4 && mat.uniforms.uLen.value > 1, 'storm slants harder with longer streaks');
G.weatherQ = 'low'; set('storm', 1); frames(300);
ok(st().count === 2000 && st().drawCalls === 1, 'low setting: a third (' + st().count + ')');
G.weatherQ = 'high'; set('snow', 1); frames(60);
const midSwitch = st().kind; frames(600);
ok(st().kind === 'snow' && st().count === Math.round(6000 * 0.75) && mat.uniforms.uStreak.value === 0 && mat.uniforms.uSwirl.value > 0.3, 'snow: soft swirling flakes, ' + st().count + ' (switch faded via ' + midSwitch + ')');
ok(meshes().length === 1 && meshes()[0] === m1 && m1.geometry === geo && m1.material === mat, 'switching kinds keeps the one mesh');
set('dust', 1); frames(600);
ok(st().kind === 'dust' && mat.uniforms.uStreak.value > 0 && mat.uniforms.uStreak.value < 0.5 && Math.abs(mat.uniforms.uVel.value.y) < 0.5, 'dust: motes and a few sideways streaks');
const c = mat.uniforms.uColor.value; ok(c.r > c.b * 1.2, 'dust is warm tan');
// night is dimmer
const dayOp = st().opacity, dayCol = mat.uniforms.uColor.value.r; G.night = 1; frames(10);
ok(st().opacity < dayOp && mat.uniforms.uColor.value.r < dayCol, 'dimmer at night');
G.night = 0;
// indoors: an instance hides at once, a town building fades out
me.inst = 7001; frames(2); ok(st().drawCalls === 0, 'in an instance: hidden');
me.inst = 0; frames(120); ok(st().drawCalls === 1, 'back outside: shown again');
const Wd = w.WWW;
const rm = Object.keys(Wd.ROOMS)[0]; me.map = rm; frames(2); ok(st().drawCalls === 0, 'in a room map (' + rm + '): hidden');
me.map = 'zone'; frames(120);
const B = (Wd.FLOORS.zone || [])[0];
if (B) { w.C.self = { x: (B.inner.x0 + B.inner.x1) / 2, z: (B.inner.z0 + B.inner.z1) / 2 }; G.cam.position.set(w.C.self.x, B.floorY + 3, w.C.self.z); frames(120); ok(st().drawCalls === 0 && st().indoor, 'inside a town building: faded out'); w.C.self = { x: 10, z: 100 }; G.cam.position.set(10, 8, 90); frames(200); ok(st().drawCalls === 1, 'out again: back'); }
else ok(true, '(no town buildings on the zone map to test)');
// the roof shield is set near a building
if (B) { G.cam.position.set(B.x1 + 5, 8, (B.z0 + B.z1) / 2); w.C.self = { x: B.x1 + 12, z: (B.z0 + B.z1) / 2 }; frames(30); ok(mat.uniforms.uShieldAY.value > B.gy, 'near a building its roof shields the particles'); G.cam.position.set(10, 8, 90); w.C.self = { x: 10, z: 100 }; }
// off removes everything
G.weatherQ = 'off'; set('dust', 1); frames(5);
ok(st().drawCalls === 0 && st().count === 0 && meshes().length === 0, 'off: removed from the scene');
G.weatherQ = 'high'; set('rain', 1); frames(300);
ok(meshes().length === 1 && meshes()[0] === m1 && st().drawCalls === 1, 'on again: the same mesh comes back (made once)');
// fog and clear end it
set('fog', 0.7); frames(200); ok(st().drawCalls === 0, 'fog (no particles here) fades the rain out');
// no allocation per frame: the uniforms are the same objects
set('storm', 0.8); frames(300); const u0 = mat.uniforms.uCam.value, c0 = mat.uniforms.uColor.value; frames(30);
ok(mat.uniforms.uCam.value === u0 && mat.uniforms.uColor.value === c0, 'uniforms are reused, nothing new each frame');
// camera far away: the uniforms stay small (precision)
G.cam.position.set(330, 40, -330); frames(5000, 1 / 30);
const ph = mat.uniforms.uPhase.value; ok(Math.abs(ph.x) <= 1000 && Math.abs(ph.y) <= 1000 && mat.uniforms.uTime.value < 629 && mat.uniforms.uCamFrac.value.x >= 0 && mat.uniforms.uCamFrac.value.x < 1, 'phases and time stay small after a long run');
ok(typeof G.weatherWind.x === 'number', 'the wind is shared as G.weatherWind');
// timing: frame cost on the CPU
const t0 = Date.now(); frames(10000); const per = (Date.now() - t0) / 10000; ok(per < 0.05, 'CPU per frame: ' + (per * 1000).toFixed(1) + ' us');
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
