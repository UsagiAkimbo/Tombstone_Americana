// role 3 (art director): js/season-content-gfx.js in the page (jsdom): season plant nodes draw their Blender mesh,
// off nodes hide, night wisps fade by G.night. (0.72) Run beside jsdom@24 and @napi-rs/canvas: node seasoncontentui.js <game folder>
const base = process.argv[2];
if (!base) { console.log('usage: node seasoncontentui.js <game folder>  (from a folder with jsdom@24 and @napi-rs/canvas)'); process.exit(2); }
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
  if (/town-gfx\.js$|main\.js$/.test(f)) continue;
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
w.eval('var C = window.C'); w.C = { ents: new Map(), you: 1, send: (m) => sent.push(m), me: { id: 1, cls: 'gunslinger', race: 'settler', n: 'Tester', l: 10, xp: 0, xn: 100, $: 5000, bags: [mk('legs', 3)], eq, tal: [], st: { hp: 300, armor: 200, grit: 20, might: 60, spirit: 0, crit: 7, haste: 2, wmin: 20, wmax: 30, spd: 1.8 }, q: {}, qd: {}, map: 'zone', party: null, kn: [], fix: 1, fixCost: 120, ilvl: 11.3 }, self: { x: 0, z: 96, ry: 0 } };
const sent = [];
try { U.start(); } catch (e) { errors.push('U.start: ' + e.message); }
const $ = (s) => w.document.querySelector(s), $$ = (s) => [...w.document.querySelectorAll(s)];
const G = w.eval('GFX'), T = w.eval('THREE'), Wd = w.WWW;
const C = w.C; G.scene = G.scene || new T.Scene(); G.actors = G.actors || new T.Group(); G.scene.add(G.actors); G.cam = G.cam || new T.PerspectiveCamera(); G.cam.position.set(0, 5, 0); G.preset = G.preset || { view: 340, veg: 1 };
ok(/js\/season-content-gfx\.js/.test(fs.readFileSync(base + '/index.html', 'utf8')), 'index.html loads js/season-content-gfx.js');
ok(!!w.SEASON_MODELS && !!w.SEASON_MODELS.season_wintergreen && typeof G.seasonNodeGeo === 'function', 'the season models and the module are in the page');
// a winter map: Minneapolis/Minnesota in January
D.CAL_NOW = Date.UTC(2027, 0, 15, 19);
const winterTy = Object.keys(D.NODE_TYPES).find(k => /^ss_/.test(k) && D.NODE_TYPES[k].model === 'season_wintergreen' && D.climateOf(D.NODE_TYPES[k].reg) === 'north');
ok(!!winterTy, 'a wintergreen node type exists on a northern map: ' + winterTy);
const N = D.NODE_TYPES[winterTy];
ok(D.seasonOf() === 'winter' && D.climateOf(N.reg) === 'north', 'it is winter and the map (' + N.reg + ') is northern');
C.me.map = N.reg; C.self = { x: 10, y: 0, z: 10, ry: 0 };
// the entity, as main.js makes it
const mkEnt = (id, ty, on, x, z, r) => { const e = { id, info: { k: 'o', ty }, s: { x, y: 0, z, r: r || 0, on }, x, y: 0, z, ry: r || 0, st: {} }; C.ents.set(id, e); e.model = G.makeModel(e.info); G.actors.add(e.model); e.model.position.set(x, 0, z); e.model.rotation.y = r || 0; return e; };
const e1 = mkEnt(501, winterTy, 1, 30, 10, 0.7);
const mesh = e1.model.children[0];
ok(e1.model.userData.seasonNode === 'season_wintergreen' && mesh && mesh.isMesh && mesh.geometry.userData.tris === w.SEASON_MODELS.season_wintergreen.tris, 'the node is drawn as the Blender wintergreen (' + (mesh && mesh.geometry.userData.tris) + ' tris), not a plain bush');
ok(mesh.material.vertexColors && mesh.material.flatShading && mesh.material.color.r > 1 && mesh.material.color.r < 1.2, 'flat-shaded vertex colours, lifted a little (x' + mesh.material.color.r.toFixed(2) + ')');
{ const sh = { fragmentShader: '#include <emissivemap_fragment>\n' }; mesh.material.onBeforeCompile(sh); ok(/totalEmissiveRadiance \+= diffuseColor\.rgb \* 0\.0\d\d;/.test(sh.fragmentShader), 'and a little of its own colour as glow'); }
const e2 = mkEnt(502, winterTy, 0, -20, 40, 0);
ok(e2.model.children[0].geometry === mesh.geometry && e2.model.children[0].material === mesh.material, 'every wintergreen node shares one geometry and one material');
const s = mesh.scale.x, h = mesh.geometry.boundingBox.max.y;
ok(s > 1 && s <= 1.35 && Math.abs(e1.model.userData.h - (h * s + 0.25)) < 1e-6, 'the knee-high plant is shown a little larger (x' + s.toFixed(2) + ', ' + (h * s).toFixed(2) + ' yd) and its label height follows');
// a frame: content-ui hides off nodes, the tick aims visible ones at the rider
U.frame(0.3);
ok(e1.model.visible === true && e2.model.visible === false, 'the node in season shows; the one marked off (picked, or out of season) hides like other nodes');
{ const wy = mesh.rotation.y + e1.model.rotation.y, fx = Math.sin(wy), fz = Math.cos(wy), dx = C.self.x - 30, dz = C.self.z - 10, L = Math.hypot(dx, dz);
  ok(Math.abs(fx - dx / L) < 1e-6 && Math.abs(fz - dz / L) < 1e-6, 'it turned its front (berries) toward the rider when it came into view'); }
const y0 = mesh.rotation.y; C.self.x = 60; C.self.z = -30; U.frame(0.3);
ok(mesh.rotation.y === y0, 'it does not turn while seen');
e1.s.on = 0; U.frame(0.3); e1.s.on = 1; U.frame(0.3);
ok(mesh.rotation.y !== y0, 'after it was picked and grew back it faces the rider again');
// a plain region herb still gets prof-ui's bush, and an unknown mesh falls back too
const herbTy = Object.keys(D.NODE_TYPES).find(k => !/^ss_/.test(k) && D.NODE_TYPES[k].reg && D.NODE_TYPES[k].prof === 'foraging');
const e3 = mkEnt(503, herbTy, 1, 5, 5, 0);
ok(!e3.model.userData.seasonNode && e3.model.children.length >= 3, 'an ordinary herb (' + herbTy + ') keeps its bush');
const saved = w.SEASON_MODELS.season_wintergreen; delete w.SEASON_MODELS.season_wintergreen;
const e4 = mkEnt(504, winterTy, 1, 8, 8, 0); w.SEASON_MODELS.season_wintergreen = saved;
ok(!e4.model.userData.seasonNode && e4.model.children.length >= 3, 'with its model file missing a season node falls back to the bush');
// every season plant has its mesh
const missing = [...new Set(Object.values(D.NODE_TYPES).filter(n => n.model).map(n => n.model))].filter(n => !w.SEASON_MODELS[n]);
ok(!missing.length && Object.values(D.NODE_TYPES).filter(n => n.model).length >= 8, 'every season plant node names a mesh that exists' + (missing.length ? ': missing ' + missing : ''));
// removed from the scene: dropped from the watch list
G.actors.remove(e2.model); C.ents.delete(502); const n0 = G.seasonNodeCount(); G.seasonNodesTick(); ok(G.seasonNodeCount() === n0 - 1, 'a node taken out of the scene is no longer watched');
// night wisps
const bugTy = Object.keys(D.MOBS).find(k => D.MOBS[k].night && D.MOBS[k].model === 'wisp');
ok(!!bugTy, 'a night wisp exists: ' + (bugTy && D.MOBS[bugTy].n));
const otherWisp = Object.keys(D.MOBS).find(k => !D.MOBS[k].night && D.MOBS[k].model === 'wisp');
const bug = G.makeModel({ k: 'm', ty: bugTy, i: 9 }), folk = otherWisp && G.makeModel({ k: 'm', ty: otherWisp, i: 9 });
ok(bug.userData.nightWisp === true && (!folk || !folk.userData.nightWisp), 'only the night creature is marked to fade (not the folk wisps: ' + otherWisp + ')');
const st = {};
// 0.73: the glow is one sprite (userData.wisp.one) or, for the lightning bugs, one small mesh (userData.body)
const glow = (m) => m.userData.wisp ? m.userData.wisp.one.scale.x : m.userData.body.scale.x;
G.night = 0; bug.visible = true; G.animate(bug, st, 0.016);
ok(bug.visible === false && glow(bug) === 0, 'by day the lightning bugs are not seen');
G.night = 0.5; bug.visible = true; G.animate(bug, st, 0.016); const midS = glow(bug);
ok(bug.visible === true && midS > 0, 'at dusk they come up dim (' + midS.toFixed(2) + ')');
G.night = 1; bug.visible = true; G.animate(bug, st, 0.016); const fullS = glow(bug);
ok(bug.visible === true && fullS > midS * 1.3, 'after dark they shine full (' + fullS.toFixed(2) + ')');
if (folk) { G.night = 0; folk.visible = true; G.animate(folk, {}, 0.016); ok(folk.visible === true && glow(folk) > 0.3, 'the folk wisps still show by day'); }
ok(!errors.length, 'no script errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
