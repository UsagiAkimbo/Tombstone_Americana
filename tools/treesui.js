// 0.50 the Blender trees in the page (jsdom): every region draws its own species with a near and a far model, the
// far model is light, trees swap between them by distance, nothing is drawn past the fog, and the old placeholder
// shapes and loose moss are gone where a Blender species replaced them.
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
const TM = w.TREE_MODELS;
ok(TM && Object.keys(TM).length >= 24, Object.keys(TM || {}).length + ' tree species from Blender');
let heavy = []; for (const sp in TM) { const t0 = G.treeGeo(sp, 'l0'), t1 = G.treeGeo(sp, 'l1'); const n0 = t0.index.count / 3, n1 = t1.index.count / 3; if (n0 > 2000 || n1 > 100 || !t0.attributes.leaf || !t1.attributes.color) heavy.push(sp + ' ' + n0 + '/' + n1); }
ok(!heavy.length, 'every species has a near model under 2,000 faces and a far model under 100, with bark and leaf colours ' + heavy.join(', '));
const EXPECT = { hudson: ['sugarmaple', 'hemlock'], nyc: ['elm', 'sugarmaple'], pines: ['pitchpine', 'whitecedar', 'scruboak'], bayou: ['liveoak', 'baldcypress'],
  nola: ['liveoak'], atchafalaya: ['baldcypress', 'liveoak'], delta: ['liveoak'], prairie: ['burroak', 'cottonwood'], chicago: ['burroak', 'elm'],
  lakeshore: ['cottonwood', 'whiteoak'], littleegypt: ['sycamore', 'redcedar', 'baldcypress'], minnesota: ['whitepine', 'birch', 'tamarack', 'burroak'],
  minneapolis: ['elm', 'whitepine'], redriver: ['cottonwood', 'burroak'], boundary: ['redpine', 'whitepine', 'birch'], georgia: ['longleaf', 'slashpine', 'liveoak'],
  savannah: ['liveoak', 'magnolia'], okefenokee: ['slashpine', 'baldcypress'], seaislands: ['liveoak', 'slashpine'], mammoth: ['tuliptree', 'redcedar'], phoenix: ['fanpalm'] };
const miss = [], old = [], over = [];
for (const map in EXPECT) {
  G.ensureRegion(map); const grp = G.regionGroups[map]; const have = new Set(); let oldShapes = 0, tris = 0;
  grp.traverse(o => { if (o.isInstancedMesh && o.userData.tree) have.add(o.userData.tree); if (o.isInstancedMesh && o.geometry.userData.tree && !o.userData.tree) oldShapes++; if (o.isInstancedMesh) tris += o.count * (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; });
  for (const sp of EXPECT[map]) if (!have.has(sp)) miss.push(map + ':' + sp);
  if (oldShapes) old.push(map + ' ' + oldShapes);
  console.log('  ' + map + ': ' + [...have].join(', '));
}
ok(!miss.length, 'every region grows its own species ' + miss.join(' '));
ok(!old.length, 'no placeholder tree shapes or loose moss left where a Blender species stands ' + old.join(' '));
// distance swap: put the camera in Minnesota's woods and sort
{ const S = G.treeSets.find(s => s.map === 'minnesota'); G.cam = G.cam || new T.PerspectiveCamera(); G.cam.position.set(0, 10, 0); G.preset = { veg: 1, view: 300, shadowVeg: true };
  S.group.visible = true; S.t = -1e9; G.updateTrees();
  let near = 0, far = 0, all = 0, badNear = 0, badFar = 0;
  for (const E of S.parts) { near += E.m0.count; far += E.m1.count; all += E.n;
    for (let i = 0; i < E.m0.count; i++) { const x = E.m0.instanceMatrix.array[i * 16 + 12], z = E.m0.instanceMatrix.array[i * 16 + 14]; if (Math.hypot(x, z) > 60.5) badNear++; }
    for (let i = 0; i < E.m1.count; i++) { const x = E.m1.instanceMatrix.array[i * 16 + 12], z = E.m1.instanceMatrix.array[i * 16 + 14]; if (Math.hypot(x, z) < 59.5 || Math.hypot(x, z) > 300.5) badFar++; } }
  ok(near > 0 && far > 0 && near + far < all && !badNear && !badFar, 'trees within 60 m get the full model, the rest the far model, and none past the fog (' + near + ' near, ' + far + ' far of ' + all + ')');
  G.preset.veg = 0.5; S.t = -1e9; G.updateTrees(); let half = 0; for (const E of S.parts) half += E.m0.count + E.m1.count;
  ok(half < (near + far) * 0.7, 'the vegetation setting thins the trees (' + half + ')');
  G.preset.shadowVeg = false; S.t = -1e9; G.updateTrees(); ok(S.parts.every(E => !E.m0.castShadow), 'and the shadow setting turns their shadows off');
  if (process.env.EASTDUMP) { const mp = process.env.TREEMAP || 'minnesota', S2 = G.treeSets.filter(s => s.map === mp); const [cx, cz] = (process.env.TREECAM || '0,0').split(',').map(Number);
    G.cam.position.set(cx, 10, cz); G.preset = { veg: 1, view: 340, shadowVeg: true }; for (const s of S2) { s.group.visible = true; s.t = -1e9; } G.updateTrees();
    const o = require('./phxdump.js')(G.regionGroups[mp], T, process.env.EASTDUMP + '/' + mp + '.json'); console.log('  dumped ' + o.inst.length + ' instanced sets'); }
}
ok(!errors.length, 'no script errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
// 0.60 heroic scale: trees drawn fuller and taller; the Sonoran desert from Blender (saguaros, barrel, prickly pear, cholla, ocotillo)
ok(G.TREE_HEROIC && G.TREE_HEROIC.w >= 1.3 && G.TREE_HEROIC.h >= 1.2, 'trees are drawn at heroic scale (' + G.TREE_HEROIC.w + ' wide, ' + G.TREE_HEROIC.h + ' tall)');
ok(['saguaro', 'saguaro2', 'saguaro3'].every(k => G.treeSpecies('zone', 'cactus').includes(k)) && G.treeSpecies('phoenix', 'desertscrub').length >= 4, 'the Reach and Phoenix grow Blender saguaros, barrels, prickly pear, cholla and ocotillo');
const sgH = (() => { const g = G.treeGeo('saguaro2', 'l0'); g.computeBoundingBox(); return g.boundingBox.max.y; })();
ok(sgH > 9, 'the tallest saguaro stands ' + sgH.toFixed(1) + ' m before placement scaling');
ok(/desert\('cactus'/.test(fs.readFileSync(base + '/js/gfx.js', 'utf8')) && /userData\.tree = 'cactus'/.test(fs.readFileSync(base + '/js/regions-gfx.js', 'utf8')), 'both deserts hand their cacti to the Blender models');
// 0.60 painted materials: one detail texture (wood, stone, plaster, fibre) on every untextured surface
{
  const tx = G.detailTexture(); const dd = tx.image.data;
  const chan = (c) => { let mn = 255, mx = 0; for (let i = c; i < dd.length; i += 4) { mn = Math.min(mn, dd[i]); mx = Math.max(mx, dd[i]); } return mx - mn; };
  ok(tx.image.width === 256 && [0, 1, 2, 3].every(c => chan(c) > 60), 'a 256 px detail texture with wood, stone, plaster and fibre in its four channels');
  const lam = new T.MeshLambertMaterial({ vertexColors: true }), tm = G.treeSets[0] && G.treeSets[0].parts[0].m0.material;
  const sh = (m) => { const S = { uniforms: {}, vertexShader: T.ShaderLib.lambert.vertexShader, fragmentShader: T.ShaderLib.lambert.fragmentShader }; m.onBeforeCompile(S, null); return S; };
  ok(G.detailPatch(lam) && /vDetP = transformed/.test(sh(lam).vertexShader) && /texture2D\(uDet/.test(sh(lam).fragmentShader), 'a plain painted-colour material gets the detail in its shader');
  ok(!G.detailPatch(new T.MeshLambertMaterial({ map: tx })) && !G.detailPatch(new T.MeshLambertMaterial({ transparent: true })), 'textured and see-through materials are left alone');
  const g0 = new T.MeshLambertMaterial(); g0.customProgramCacheKey = () => 'ground3'; ok(!G.detailPatch(g0), 'the painted ground keeps its own textures');
  if (tm) { const n0 = tm.customProgramCacheKey(); const grp = new T.Group(); const im = new T.Mesh(new T.BoxGeometry(), tm); im.userData.tree = 'x'; grp.add(im); G.preset = G.PRESETS ? G.PRESETS.high : { }; G.detailScan(grp, true);
    const S2 = sh(tm); ok(/leaf/.test(S2.vertexShader) && /uDet/.test(S2.fragmentShader) && tm.customProgramCacheKey() !== n0, 'trees keep their wind and tint and gain bark and leaf detail'); }
  const lowP = { detail: false }; const keep = G.preset; G.preset = lowP; G.detailScan(new T.Group(), true); ok(G.DETAIL.uDetAmt.value === 0, 'the low preset turns the detail off'); G.preset = keep;
  ok(/GFX\.detailScan/.test(fs.readFileSync(base + '/js/main.js', 'utf8')) && /detail\.js/.test(fs.readFileSync(base + '/index.html', 'utf8')), 'the game looks for new surfaces every few seconds');
}
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
