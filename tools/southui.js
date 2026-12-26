// Loads the real interface scripts in jsdom with three.js geometry (no WebGL) and builds Bayou Teche and New Orleans (0.35), the alligator and the quest pickups, and drives their tickets and townsfolk dialogs.
const base = process.argv[2];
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

const counts = (grp) => { let tris = 0, inst = 0, instTris = 0, lights = 0, meshes = 0; grp.traverse(o => { if (o.isInstancedMesh) { inst++; const n = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; instTris += n * o.count; } else if (o.isMesh) { meshes++; tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } if (o.isLight) lights++; }); return { tris, inst, instTris, lights, meshes }; };
for (const map of ['bayou', 'nola']) {
  const t0 = Date.now(); G.ensureRegion(map); const ms = Date.now() - t0; const grp = G.regionGroups[map];
  ok(grp && grp.children.length > 10, D.mapName(map) + ' builds into its own group (' + (grp ? grp.children.length : 0) + ' parts) in ' + ms + ' ms in node');
  const c = counts(grp); console.log('  meshes ' + c.meshes + ', triangles ' + Math.round(c.tris) + ', instanced sets ' + c.inst + ' (' + Math.round(c.instTris) + ' triangles), lights ' + c.lights);
  ok(c.meshes <= 16, 'few draw calls: ' + c.meshes + ' meshes plus ' + c.inst + ' instanced sets');
  ok(c.tris + c.instTris < 1100000, 'triangle count stays in budget (' + Math.round((c.tris + c.instTris) / 1000) + 'k)');
  ok(c.lights >= 3 && c.lights <= 4, 'four lamps at most (' + c.lights + ')');
  ok(grp.children.some(o => o.isMesh && o.geometry.attributes.splat), 'the ground carries the painted texture weights');
  ok(G.TEXSETS[map] && G.TEXSETS[map].length === 5 && G.TEXSETS[map].some(n => G.REGION_TEX && G.REGION_TEX.has(n)) && G.TEXSETS[map].every(n => (w.TERRAIN_TEX && w.TERRAIN_TEX[n]) || G.REGION_TEX.has(n)), 'the South uses its own regional ground textures (0.50)');
  let bad = 0; grp.traverse(o => { if (o.isMesh && o.geometry.attributes.position) { const a = o.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 97) if (!isFinite(a[i])) { bad++; break; } } if (o.isInstancedMesh) { const a = o.instanceMatrix.array; for (let i = 0; i < a.length; i++) if (!isFinite(a[i])) { bad++; break; } } });
  ok(!bad, 'no broken geometry (' + bad + ')');
  if (process.env.SETS) grp.traverse(o => { if (o.isInstancedMesh) console.log('   set', o.count, 'x', (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3, '=', Math.round(o.count * (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3)); });
  if (process.env.EASTDUMP) { const o = require('./phxdump.js')(grp, T, process.env.EASTDUMP + '/' + map + '.json'); console.log('  dumped ' + o.meshes.length + ' meshes, ' + o.inst.length + ' instanced sets'); }
}
G.buildShops(); G.buildForges(); let fl = 0; G.regionGroups.bayou.traverse(o => { if (o.isLight) fl++; }); ok(fl >= 4, 'the Teche forge glows in the bayou group');
for (const ty of ['crawtrap', 'birdbook', 'moss', 'glove']) ok(G.makeModel({ k: 'o', ty }).children.length > 0, 'a model for ' + ty);
// 0.51: the alligators are the Blender gator (js/beasts/gator.js), loaded the first time one is seen
run('js/beasts/gator.js');
for (const ty of ['gator', 'pepere', 'citygator']) { const m = G.makeModel({ k: 'm', ty, i: 1, sc: D.MOBS[ty].scale }); let sk = null; m.traverse(o => { if (o.isSkinnedMesh && !sk) sk = o.skeleton; }); const names = sk ? sk.bones.map(b => b.name) : []; ok(m.userData.species === 'gator' && ['thigh.L', 'upperarm.R', 'tail3', 'jaw'].every(n => names.includes(n)), D.MOBS[ty].n + ' is drawn as an alligator with legs, tail and jaws'); }
{ const m = G.makeModel({ k: 'm', ty: 'gator', i: 1, sc: D.MOBS.gator.scale }), st = { moving: true }; let err = null; try { for (let i = 0; i < 20; i++) { m.position.x += 0.1; G.animate(m, st, 0.05); } st.dead = true; G.animate(m, st, 0.5); } catch (e) { err = e; } ok(!err && m.userData.beast.cur === 'death', 'the alligator animates walking and dying' + (err ? ': ' + err.message : '')); }
// rail tickets on the bayou and in New Orleans
w.C.me.map = 'bayou'; w.C.me.l = 9; let body = w.document.createElement('div'); U.dlgExtra('smv_station', {}, body, {});
let bt = [...body.querySelectorAll('button')]; ok(bt.some(b => /New Orleans/.test(b.textContent) && !b.disabled), 'St. Martinville depot sells a ticket to New Orleans at level 9');
w.C.me.map = 'nola'; body = w.document.createElement('div'); U.dlgExtra('nola_station', {}, body, {}); bt = [...body.querySelectorAll('button')];
ok(bt.some(b => /Bayou Teche/.test(b.textContent)) && bt.some(b => /New York/.test(b.textContent) && b.disabled) && bt.some(b => /Phoenix/.test(b.textContent) && b.disabled), 'Union Depot sells the bayou, and New York and Phoenix from level 10');
w.C.me.l = 10; body = w.document.createElement('div'); U.dlgExtra('nola_station', {}, body, {}); bt = [...body.querySelectorAll('button')];
ok(bt.some(b => /New York/.test(b.textContent) && !b.disabled) && bt.some(b => /Phoenix/.test(b.textContent) && !b.disabled), 'and at level 10 the trunk lines open');
// townsfolk doing Saltlick jobs
w.C.me.map = 'bayou'; w.C.me.mounts = []; w.C.me.prof = {}; body = w.document.createElement('div'); U.dlgExtra('brx_livery', {}, body, {});
ok([...body.querySelectorAll('button')].length > 0 && /level/.test(body.textContent), 'the Breaux Bridge livery shows its horses');
body = w.document.createElement('div'); U.dlgExtra('brx_smith', {}, body, {}); ok(/Learn Smithing/.test(body.textContent), 'the Teche smith offers Smithing lessons');
w.C.me.map = 'nola'; body = w.document.createElement('div'); U.dlgExtra('nola_tailor', {}, body, {}); ok(/Learn Tailoring/.test(body.textContent), 'the New Orleans tailor offers Tailoring lessons');
ok(U.npcMarkExtra({ info: { ty: 'brx_livery' } }) === '♞', 'the livery shows the horse mark');
// the map of America shows the Lawman homeland open
U.toggle('america', true); const cv = $$('canvas.usmap')[0]; ok(!!cv, 'the map of America opens');
ok(w.WWD.startMapFor('lawman') === 'bayou', 'Lawmen start in St. Martinville now');
if (process.env.EASTDUMP) { const png = cv.toDataURL(); require('fs').writeFileSync(process.env.EASTDUMP + '/america.png', Buffer.from(png.split(',')[1], 'base64')); }
ok(!errors.length, 'no script errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
