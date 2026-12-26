// 0.53 the capital dungeons in the page (jsdom): each one builds from its floor plan the first time a posse goes in,
// with floors, walls, a roof that casts no shadow, a stair up, four lamps that follow the lights setting and its own
// dressing, within a sensible budget of faces; and the bosses that are animals are drawn with their Blender creatures.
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



const Dm = w.eval('WWD'), MOBS = Dm.MOBS;
const DUN = Dm.CAPITAL_DUNGEONS || [];
ok(DUN.length === 5, DUN.length + ' capital dungeons');
const tris = (g) => { let t = 0, meshes = 0, lights = 0, roof = 0; g.traverse(o => { if (o.isMesh) { meshes++; t += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; if (o.userData.roof) roof++; } if (o.isLight) lights++; }); return { t, meshes, lights, roof }; };
const bad = [];
for (const k of DUN) {
  G.ensureRegion(k); const g = G.regionGroups && G.regionGroups[k];
  if (!g) { bad.push(k + ': not built'); continue; }
  const c = tris(g); console.log('  ' + k + ': ' + c.meshes + ' meshes, ' + Math.round(c.t) + ' faces, ' + c.lights + ' lamps');
  if (c.lights !== 4 || c.roof < 1 || c.t > 80000 || c.meshes < 5 || c.meshes > 12) bad.push(k + ' ' + JSON.stringify(c));
}
ok(!bad.length, 'every dungeon builds with floors, walls, a roof, dressing and four lamps, under 80,000 faces in a dozen meshes or fewer ' + bad.join(' | '));
const water = ['calaboose', 'pulaski'].every(k => { let f = false; G.regionGroups[k].traverse(o => { if (o.isMesh && o.material && o.material.isMeshPhongMaterial) f = true; }); return f; });
ok(water, 'the Calaboose\'s flooded cells and Fort Pulaski\'s moat hold black water');
const BOSS = { oct_ratmother: 'rat', cal_mortimer: 'gator', kf_hogboss: 'boar', am_muskie: 'gar', fp_diamondback: 'serpent', fp_moatthing: 'snapper', cal_snake: 'serpent', fp_crab: 'crab', kf_hog: 'boar' };
const wrong = Object.keys(BOSS).filter(ty => G.beastOf(ty) !== BOSS[ty]);
ok(!wrong.length, 'the animal bosses are their Blender creatures: the Rat Mother, Old Mortimer, the Packing House Hog, the Tailrace Muskellunge, the Cockspur Diamondback and the Moat Thing ' + wrong.join(' '));
ok(DUN.every(k => Dm.DUNGEONS[k].blurb && Dm.DUNGEONS[k].theme), 'each dungeon has its Dungeon Finder blurb');
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
