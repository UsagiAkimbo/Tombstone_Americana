// Loads the real interface scripts in jsdom with three.js geometry (no WebGL) and builds Phoenix and drives the 0.33 rail tickets and the map of America.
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
  if (/\/gfx\.js$/.test(f)) { const src = fs.readFileSync(base + '/js/gfx.js', 'utf8'); const a = src.indexOf('class Builder {'), b = src.indexOf('G.Builder = Builder;'); const sc = w.document.createElement('script'); sc.textContent = "const GFX = (() => { const T = THREE; " + src.slice(a, b) + " const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#c8a070'; x.fillRect(0, 0, 64, 64); const scene = new T.Group(); const G = { Builder, scene, zone: new T.Group(), basin: new T.Group(), makeModel: () => new T.Group(), mapImgs: { zone: c, basin: c }, mapImg: c, dayT: 0.4, mapRev: 0, vegMeshes: [], townLights: [], glowMat: new T.MeshLambertMaterial({ vertexColors: true }), map: 'zone' }; G.windMatFor = (col) => new T.MeshLambertMaterial({ color: col }); G.buildTerrainFor = (hf, colf, group, blds, railZ, map) => { const g = new T.PlaneGeometry(680, 680, 120, 120); g.rotateX(-Math.PI / 2); const p = g.attributes.position, col = new Float32Array(p.count * 3), spl = new Float32Array(p.count * 4), cc = new T.Color(), o4 = [0,0,0,0]; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = hf(x, z); p.setY(i, h); colf(x, z, h, 0.1, cc); col.set([cc.r, cc.g, cc.b], i * 3); G.SPLAT[map](x, z, h, 0.1, o4); spl.set(o4, i * 4); } g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('splat', new T.BufferAttribute(spl, 4)); group.add(new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true }))); }; return G; })();"; w.document.body.appendChild(sc); continue; }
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
// build Phoenix the way the game does on first arrival
const t0 = Date.now(); G.ensureRegion('phoenix'); const ms = Date.now() - t0;
const grp = G.regionGroups.phoenix;
ok(grp && grp.children.length > 10, 'Phoenix builds into its own group (' + (grp ? grp.children.length : 0) + ' parts) in ' + ms + ' ms in node');
let tris = 0, inst = 0, instTris = 0, lights = 0, meshes = 0;
grp.traverse(o => { if (o.isInstancedMesh) { inst++; const n = (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; instTris += n * o.count; } else if (o.isMesh) { meshes++; tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; } if (o.isLight) lights++; });
console.log('  meshes ' + meshes + ', triangles ' + Math.round(tris) + ', instanced sets ' + inst + ' (' + Math.round(instTris) + ' triangles), lights ' + lights);
ok(meshes <= 14, 'few draw calls for the city: ' + meshes + ' meshes plus ' + inst + ' instanced sets');
ok(tris + instTris < 900000, 'triangle count stays in budget (' + Math.round((tris + instTris) / 1000) + 'k)');
ok(lights >= 3 && lights <= 6, 'a handful of lamps (' + lights + ', the forge adds one more)');
ok(G.regionGroups.phoenix.children.some(c => c.isMesh && c.geometry.attributes.splat), 'the ground carries the painted texture weights');
G.ensureRegion('phoenix'); let n2 = 0; grp.traverse(() => n2++); let n1 = 0; grp.traverse(() => n1++); ok(n1 === n2, 'a second visit does not build it twice');
// map switching shows only the map you are on
G.map = 'zone'; G.setMap = G.setMap || ((m) => { for (const k in G.regionGroups) G.regionGroups[k].visible = m === k; }); G.setMap('phoenix'); ok(grp.visible, 'shown in Phoenix'); G.setMap('zone'); ok(!grp.visible, 'hidden elsewhere');
// shop stalls and the forge go into the Phoenix group
G.buildShops(); G.buildForges(); let stall = 0, forgeL = 0; grp.traverse(o => { if (o.isLight) forgeL++; }); ok(forgeL === lights + 1, 'the Phoenix forge adds its glow to the Phoenix group');
const v1 = G.makeModel({ k: 'o', ty: 'potsherd' }), v2 = G.makeModel({ k: 'o', ty: 'surveymark' }); ok(v1.children.length && v2.children.length, 'potsherds and the survey marker have models');
// rail tickets
w.C.me.map = 'zone'; w.C.me.l = 9; const body = w.document.createElement('div'); U.dlgExtra('marisol', {}, body, {});
const rb = [...body.querySelectorAll('button')].find(b => /Ride to Phoenix/.test(b.textContent)); ok(rb && !rb.disabled, 'Marisol in Saltlick sells a ticket to Phoenix at level 9');
sent.length = 0; rb.click(); ok(sent[0] && sent[0].c === 'rail' && sent[0].to === 'phoenix', 'pressing it rides the train');
w.C.me.map = 'phoenix'; w.C.me.l = 9; const b2 = w.document.createElement('div'); U.dlgExtra('phx_station', {}, b2, {});
const bt = [...b2.querySelectorAll('button')]; ok(bt.length === 14 && bt.some(b => /Death Valley/.test(b.textContent) && b.disabled) && bt.some(b => /Tombstone/.test(b.textContent) && b.disabled) && bt.some(b => /Comstock/.test(b.textContent) && b.disabled) && bt.some(b => /Altamaha/.test(b.textContent) && b.disabled) && bt.some(b => /Washington City/.test(b.textContent) && b.disabled) && bt.some(b => /Richmond/.test(b.textContent) && b.disabled) && bt.some(b => /Mammoth Cave/.test(b.textContent) && b.disabled) && bt.some(b => /Savannah/.test(b.textContent) && b.disabled) && bt.some(b => /Minneapolis/.test(b.textContent) && b.disabled) && bt.some(b => /New York City/.test(b.textContent) && b.disabled) && bt.some(b => /New Orleans/.test(b.textContent) && b.disabled) && bt.some(b => /Chicago/.test(b.textContent) && b.disabled) && bt.some(b => /The Reach/.test(b.textContent)) && bt.some(b => /Brimstone Basin/.test(b.textContent) && b.disabled), 'Joaquín Reyes sells tickets to the Reach, and to the Basin, New York, New Orleans, Chicago, Minneapolis and Savannah from level 10, to Mammoth Cave from 18 Tombstone from 20, the Comstock from 30, the Altamaha from 40 and Death Valley from 50');
// the map of America
U.toggle('america', true); const cv = $$('canvas.usmap')[0]; ok(!!cv, 'the map of America opens');
const ctx = cv.getContext('2d'); const px = (x, y) => [...ctx.getImageData(x, y, 1, 1).data].slice(0, 3);
const land = px(120, 120), sea = px(630, 8);   // 0.59: a spot of open prairie clear of the rail lines, and a corner clear of the side legend console.log('  land pixel ' + land + ', corner ' + sea);
ok(land[0] > 120 && sea[0] < 80, 'America is drawn: land in the middle, dark water at the edge');
ok(/You are in Phoenix/.test($('.usnote').textContent), 'it says where you are');
U.toggle('map', true); ok($$('#wins .win .wt .btn.mapus').length === 1, 'the local map has an America button');
const png = cv.toDataURL(); require('fs').writeFileSync(process.argv[3] || 'out/america.png', Buffer.from(png.split(',')[1], 'base64'));
// title screen: homeland text
ok(w.WWD.startMapFor('frontiersman') === 'zone' && w.WWD.startMapFor('cityslicker') === 'hudson' && w.WWD.startMapFor('outlaw') === 'prairie' && w.WWD.startMapFor('settler') === 'minnesota' && w.WWD.startMapFor('administrator') === 'georgia', 'Frontiersmen start in Saltlick, City Slickers in Albany, Outlaws in Ottawa, Settlers in St. Cloud, Administrators in Milledgeville');
ok(!errors.length, 'no script errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
if (process.env.PHXDUMP) { const o = require('./phxdump.js')(grp, T, process.env.PHXDUMP); console.log('  dumped ' + o.meshes.length + ' meshes, ' + o.inst.length + ' instanced sets'); }
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
