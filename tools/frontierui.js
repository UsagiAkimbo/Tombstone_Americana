// 0.58 in the page (jsdom): the frontier's trades, Fishing and the Frontier Journal. Regional veins are rocks flecked
// with their own ore's colour and regional herbs bushes or blooms in theirs; the Professions window tags regional and
// trophy recipes and counts regional materials as stand-ins; every material has an icon; a school of fish is drawn
// with rings and a glint and sometimes a leaping fish; a cast puts the cane pole in the rider's hands, a line and the
// cork bobber on the water; a bite brings up the Reel in! prompt and R sends the reel; a catch clears it all away; the
// Frontier Journal opens on T with its four pages; and the Blender props are all there.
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
const FM = w.eval('window.FISH_MODEL');
ok(FM && ['prop_bobber', 'prop_rod', 'fish_leap', 'prop_worms'].every(k => FM[k] && FM[k].pos), 'the Blender fishing props are packed into the page');
// node models
{ const o1 = Dm.REGION_MATS.hudson.o1, h1 = Dm.REGION_MATS.hudson.h1, h2 = Dm.REGION_MATS.hudson.h2;
  const mk = (ty) => G.makeModel({ k: 'o', ty, i: 1, sc: 1 });
  const cnt = (m) => { let n = 0; m.traverse(o => { if (o.isMesh) n++; }); return n; };
  const v = mk(o1), b = mk(h1), f = mk(h2);
  const fleck = (m) => '#' + m.children[1].material.color.getHexString();
  ok(cnt(v) >= 5 && fleck(v) === Dm.MATS[o1].col, 'a Highlands Magnetite vein is a rock flecked in magnetite\'s own colour (' + fleck(v) + ')');
  ok(cnt(b) === 3 && cnt(f) === 10, 'Catskill Ginseng grows as a low bush, Hollow Nightshade as a stand of blooms');
  ok(G.makeModel({ k: 'o', ty: 'copper', i: 2, sc: 1 }).children.length >= 5, 'the Reach\'s copper veins look as they always did'); }
// icons
{ const I = w.eval('ICONS'); const key = (id) => I.itemKey({ k: 'mat', id });
  const bad = Object.keys(Dm.MATS).filter(id => !Dm.MATS[id].virtual && !I.has(key(id)));
  ok(!bad.length, 'every material, old and new, has an icon (' + Object.keys(Dm.MATS).length + ') ' + bad.slice(0, 8).join(' '));
  ok(key('f_catfish') !== key('copper') && key('tr_gator') !== key('f_catfish'), 'fish, trophies and ores look different'); }
// professions window: regional tag and stand-ins
{ w.C.me.prof = { prospecting: 1, foraging: 1, skinning: 1, cooking: 1, fishing: 1, smithing: 60 }; w.C.me.caps = {}; w.C.me.bags = [{ k: 'mat', id: Dm.REGION_MATS.hudson.o1, n: 'Highlands Magnetite', c: 6, v: 1 }];
  U.toggle('craft', true); const t = $$('.win').find(x => /Professions/.test(x.textContent));
  const txt = t ? t.textContent : '';
  ok(/Hudson Valley/.test(txt) && /Trophy craft/.test(txt), 'the Professions window marks regional recipes with their region and trophy crafts as such');
  ok(Dm.countIn(w.C.me.bags, 'copper') === 6, 'and counts Highlands Magnetite toward recipes that want copper'); U.toggle('craft', false); }
// fishing
const ent = (id, info, s) => ({ id, info, s: Object.assign({ x: 0, z: 0, y: 0, a: [], l: 10, h: 100, H: 100, f: 0 }, s), pos: new T.Vector3(), model: null, st: {}, x: 0, y: 0, z: 0 });
const me = ent(1, { k: 'p', ty: 'gunslinger', n: 'Tester' }, {}); me.model = new T.Group(); G.scene.add(me.model); me.model.position.set(10, 0, 10); w.C.ents.set(1, me); w.C.self = { x: 10, z: 10, ry: 0 }; w.C.me.map = 'bayou';
const sentB = []; w.C.send = (m) => sentB.push(m);
{ const pool = G.makeModel({ k: 'o', ty: 'fishpool', i: 3, sc: 1 }); G.scene.add(pool); pool.position.set(20, -1, 20);
  let rings = 0; pool.traverse(o => { if (o.isMesh) rings++; });
  ok(rings === 3 && pool.children.some(o => o.isSprite), 'a school of fish is three spreading rings and a glint on the water');
  for (let i = 0; i < 200; i++) G.fishFrame(0.05);
  ok(pool.userData.pool.t > 5, 'and it animates (a fish leaps every few seconds)'); }
{ const EX = w.eval('EXTRA_EVENTS');
  EX.fish({ e: 'fish', s: 1, k: 'cast', map: 'bayou', x: 14, z: 14, px: 10, pz: 10 });
  const L = G._fishDebug.lines.get(1);
  ok(L && L.bob && L.bob.parent === G.scene && L.line && L.rod && L.rod.parent === me.model, 'casting puts the cane pole in your hands, a line out and the cork bobber on the water');
  for (let i = 0; i < 20; i++) G.fishFrame(0.05);
  ok(L.state === 'wait' && Math.abs(L.bob.position.x - 14) < 0.2, 'the bobber flies out and settles where the line went in');
  const prompt = () => $('.fishprompt');
  ok(prompt() && prompt().style.display !== 'none' && /Watch the bobber/.test(prompt().textContent), 'a small prompt says your line is in');
  EX.fish({ e: 'fish', s: 1, k: 'bite', map: 'bayou', x: 14, z: 14 });
  ok(L.state === 'bite' && /Reel in/.test(prompt().textContent) && prompt().classList.contains('bite'), 'when a fish strikes the bobber goes under and the prompt shouts Reel in!');
  const y0 = L.y; G.fishFrame(0.05); ok(L.bob.position.y < y0, 'the bobber dips');
  prompt().onclick(); ok(sentB.some(m => m.c === 'reel'), 'clicking it reels in');
  w.eval('UI').keyCmd.r(); ok(sentB.some(m => m.c === 'fish'), 'and R casts or reels');
  EX.fish({ e: 'fish', s: 1, k: 'catch', map: 'bayou', x: 14, z: 14, n: 'Bowfin', lb: 6.2 });
  ok(!G._fishDebug.lines.has(1) && !L.rod.parent && !L.bob.parent && prompt().style.display === 'none', 'a catch reels it all in: pole, line, bobber and prompt');
  const sp0 = G._fishDebug.splashes.slice(); for (let i = 0; i < 40; i++) G.fishFrame(0.05); ok(sp0.length > 0 && sp0.every(x => !G._fishDebug.splashes.includes(x)), 'and the splash clears away'); }   // 0.64: a school jumping nearby may splash anew meanwhile
// the journal
{ w.C.me.jr = { cu: { cu_hudson_0: 1, cu_hudson_1: 1 }, tr: { gator: 1 }, k: { fox: 3, lobo: 1 }, t: { varmint: 4 }, box: {} }; w.C.me.catch = { f_bowfin: 6.2, lg_bayou: 22 };
  U.toggle('journal', true); const win = $$('.win').find(x => /Frontier Journal/.test(x.textContent));
  ok(win && /Keepsakes/.test(win.textContent) && /Trophy Wall/.test(win.textContent) && /Catch Log/.test(win.textContent) && /Bestiary/.test(win.textContent), 'T opens the Frontier Journal with its four pages');
  ok(/Kaatskill Ninepin/.test(win.textContent) && /2\/4/.test(win.textContent), 'Keepsakes shows the two Hudson keepsakes found and the rest as mysteries');
  const tab = (n) => [...win.querySelectorAll('button')].find(b => b.textContent.startsWith(n));
  tab('Trophy Wall').onclick(); ok(/Gator Tooth/.test(win.textContent) && /Lobo/.test(win.textContent), 'the Trophy Wall shows the Gator Tooth and empty places for the rest');
  tab('Catch Log').onclick(); ok(/Bowfin/.test(win.textContent) && /6\.2 lb/.test(win.textContent) && /Fifolet Choupique/.test(win.textContent), 'the Catch Log shows the biggest bowfin and the fish of legend');
  tab('Bestiary').onclick(); ok(/Varmint/.test(win.textContent) && /3 put down/.test(win.textContent), 'the Bestiary counts what you put down by type and family');
  ok(w.eval('KB').key('journal') === 't' && w.eval('KB').key('fish') === 'r', 'the keys are on the Controls list (R to fish, T for the journal)'); }
ok(!errors.length, 'no script errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
