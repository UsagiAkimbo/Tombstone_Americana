// Loads the real interface scripts in jsdom with three.js geometry (no WebGL) and builds the four maps of the Union and the Confederacy (0.59).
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
  if (/\/gfx\.js$/.test(f)) { const src = fs.readFileSync(base + '/js/gfx.js', 'utf8'); const a = src.indexOf('class Builder {'), b = src.indexOf('G.Builder = Builder;'); const sc = w.document.createElement('script'); sc.textContent = "const GFX = (() => { const T = THREE; " + src.slice(a, b) + " const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#c8a070'; x.fillRect(0, 0, 64, 64); const scene = new T.Group(); const G = { Builder, scene, zone: new T.Group(), basin: new T.Group(), makeModel: () => new T.Group(), TEXSETS: {}, mapImgs: { zone: c, basin: c }, mapImg: c, dayT: 0.4, mapRev: 0, vegMeshes: [], townLights: [], glowMat: new T.MeshLambertMaterial({ vertexColors: true }), map: 'zone' }; G.windMatFor = (col) => new T.MeshLambertMaterial({ color: col }); G.buildTerrainFor = (hf, colf, group, blds, railZ, map) => { const g = new T.PlaneGeometry(680, 680, 120, 120); g.rotateX(-Math.PI / 2); const p = g.attributes.position, col = new Float32Array(p.count * 3), spl = new Float32Array(p.count * 4), cc = new T.Color(), o4 = [0,0,0,0]; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = hf(x, z); p.setY(i, h); colf(x, z, h, 0.1, cc); col.set([cc.r, cc.g, cc.b], i * 3); G.SPLAT[map](x, z, h, 0.1, o4); spl.set(o4, i * 4); } g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('splat', new T.BufferAttribute(spl, 4)); group.add(new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true }))); }; return G; })();"; w.document.body.appendChild(sc); continue; }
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

// 0.59 the Union's and the Confederacy's ground in the page: Gettysburg, Washington City, the Wilderness and Richmond
// build from the real scripts inside the draw-call, triangle and lamp budgets with their own regional ground; the rail
// tickets run to each capital and (from level 15) behind the other side's lines; the side badge and the Calling icons.
for (const map of ['gettysburg', 'washington', 'wilderness', 'richmond']) {
  const t0 = Date.now(); G.ensureRegion(map); const ms = Date.now() - t0; const grp = G.regionGroups[map];
  ok(grp && grp.children.length > 10, D.mapName(map) + ' builds into its own group (' + (grp ? grp.children.length : 0) + ' parts) in ' + ms + ' ms in node');
  const c = counts(grp); console.log('  meshes ' + c.meshes + ', triangles ' + Math.round(c.tris) + ', instanced sets ' + c.inst + ' (' + Math.round(c.instTris) + ' triangles), lights ' + c.lights);
  ok(c.meshes <= 16, 'few draw calls: ' + c.meshes + ' meshes plus ' + c.inst + ' instanced sets');
  ok(c.tris + c.instTris < 1100000, 'triangle count stays in budget (' + Math.round((c.tris + c.instTris) / 1000) + 'k)');
  ok(c.lights >= 1 && c.lights <= 4, 'four lamps at most (' + c.lights + ')');
  ok(grp.children.some(o => o.isMesh && o.geometry.attributes.splat), 'the ground carries the painted texture weights');
  ok(G.TEXSETS[map] && G.TEXSETS[map].length === 5 && G.TEXSETS[map].some(n => G.REGION_TEX.has(n)) && G.TEXSETS[map].every(n => (w.TERRAIN_TEX && w.TERRAIN_TEX[n]) || G.REGION_TEX.has(n) || ['basalt', 'road', 'ash', 'cobble', 'mud', 'grass', 'leaf', 'redrock'].includes(n)), 'its own regional ground textures: ' + G.TEXSETS[map].join(', '));
  ok(G.TREE_STYLE[map], 'its own tree species');
  let bad = 0; grp.traverse(o => { if (o.isMesh && o.geometry.attributes.position) { const a = o.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 97) if (!Number.isFinite(a[i])) { bad++; break; } } });
  ok(!bad, 'no broken geometry');
  if (process.env.EASTDUMP) { const o = require('./phxdump.js')(grp, T, process.env.EASTDUMP + '/' + map + '.json'); console.log('  dumped ' + o.meshes.length + ' meshes, ' + o.inst.length + ' instanced sets'); }
}
// rail tickets: to each capital, and behind the other side's lines only from level 15
w.C.me.map = 'gettysburg'; w.C.me.l = 9; w.C.me.side = 'union'; let body = w.document.createElement('div'); U.dlgExtra('gb_station', {}, body, {});
ok([...body.querySelectorAll('button')].some(b => /Washington City/.test(b.textContent) && !b.disabled), 'Gettysburg depot sells a ticket to Washington City at level 9');
w.C.me.map = 'washington'; w.C.me.l = 12; body = w.document.createElement('div'); U.dlgExtra('dc_station', {}, body, {}); let bt = [...body.querySelectorAll('button')];
ok(bt.some(b => /New York/.test(b.textContent) && !b.disabled) && bt.some(b => /Richmond/.test(b.textContent) && b.disabled), 'Washington runs to the open cities, and to Richmond only from level 15');
w.C.me.map = 'wilderness'; w.C.me.l = 9; w.C.me.side = 'confed'; body = w.document.createElement('div'); U.dlgExtra('wd_station', {}, body, {});
ok([...body.querySelectorAll('button')].some(b => /Richmond/.test(b.textContent) && !b.disabled), 'Spotsylvania depot sells a ticket to Richmond at level 9');
// the map of America knows the four new maps and whose they are
ok(['gettysburg', 'washington', 'wilderness', 'richmond'].every(m => D.GEO[m] && D.GEO[m].side), 'the four maps are on the map of America with their side');
// icons for the new Callings, the sides and their weapons
const I = w.eval('typeof ICONS !== "undefined" ? ICONS : window.ICONS');
const has = (k) => !!(I && (I.has ? I.has(k) : (I.MAP || I.map || {})[k]));
ok(I && ['c_usoldier', 'c_csoldier', 'c_madsci', 'f_union', 'f_confed', 'i_springfield', 'i_galvrod', 'a_us_volley', 'a_cs_stonewall', 'a_ms_arc'].every(has), 'icons for the Callings, the sides, their weapons and their abilities');
// the side badge on the player frame
w.C.me.side = 'union'; try { U.sideTick(); } catch (e) { errors.push('U.sideTick: ' + e.message); }
ok(!!$('.sidebadge'), 'the player frame shows the side badge');
ok(!errors.length, 'no script errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
