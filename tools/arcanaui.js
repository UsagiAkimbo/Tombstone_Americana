// 0.64 charms, gems, the Wardrobe, the Menagerie, companions and the Drifter's beast and the Hexer's familiar in the page (jsdom).
// (header from beastsui.js) 0.51 the Blender beasts in the page (jsdom): eighteen species, each its own file loaded the first time it is needed;
// every creature that used to borrow the wolf or the coyote gets its own animal at a sensible size; three levels of
// detail on one skeleton; six clips that play through walking, running, biting, dying and calling; a regional tint
// that leaves eyes, noses and markings alone; and the stand-in swaps for the animal once its file arrives.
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



// ---- 0.64 in the page ----
const html64 = fs.readFileSync(base + '/index.html', 'utf8');
ok(/shared\/arcana\.js/.test(html64) && /shared\/pets\.js/.test(html64) && /js\/arcana-ui\.js/.test(html64) && /js\/pets-ui\.js/.test(html64), 'charms, gems, the Wardrobe and pets load with the page');
const me = w.C.me; me.prof = { charmwork: 40, lapidary: 20 }; me.pets = []; me.pet = null;
// tooltips
const ench = D.makeItem(D.rng(3), 18, 4, 'head', 'gunslinger'); ench.sk = 2; ench.gems = [{ id: 'g_garnet', n: 'Bold Garnet', st: { might: 3 } }, null]; ench.ench = { id: 'ch_head', n: 'Charm of the Clear Eye', st: { crit: 2 } }; ench.tm = ['stetson', '#333', '#222', 'felt', 2]; ench.tmn = 'Black Stetson';
const tip = U.itemTip(ench);
ok(/Charm of the Clear Eye: \+2 Crit %/.test(tip) && /Bold Garnet: \+3 Might/.test(tip) && /Empty socket/.test(tip) && /Looks like Black Stetson/.test(tip), 'a piece\'s tooltip shows its charm, its gems, an empty socket and its borrowed look');
ok(/\+4 Might/.test(U.itemTip(D.charmItem('ch_wgun'))) && /Fits any socket/.test(U.itemTip(D.gemItem('g_moon'))) && /Companion/.test(U.itemTip(D.petItem('foxkit'))), 'charms, gems and companions have tooltips of their own');
// bags: charms, gems, companions, unmaking
me.bags = [D.charmItem('ch_wgun'), D.gemItem('g_garnet'), D.petItem('foxkit'), D.makeItem(D.rng(5), 12, 2, 'legs', 'gunslinger')];
me.eq.head = ench;
U.toggle('bags', true); U.refresh('bags');
const cells = () => $$('.bagslots').length ? [...$$('.win')].find(x => x.querySelector('.bagslots')).querySelectorAll('.grid .cell') : [];
sent.length = 0; cells()[0].onclick(); ok(sent.some(m => m.c === 'charm' && m.b === 0), 'clicking a charm lays it on');
cells()[1].onclick(); const sw = [...w.document.querySelectorAll('.win')].find(x => x.querySelector('.sockrow'));
ok(sw && /Clear Eye|Head|Stetson|/.test(sw.textContent) && sw.querySelectorAll('.sockrow button').length === 2, 'clicking a gem lists the pieces you wear with sockets');
sent.length = 0; sw.querySelectorAll('.sockrow button')[1].onclick(); ok(sent.some(m => m.c === 'socket' && m.b === 1 && m.s === 'head' && m.i === 1), 'and a socket takes it');
sent.length = 0; cells()[2].onclick(); ok(sent.some(m => m.c === 'learnPet' && m.i === 2), 'clicking a companion makes it yours');
sent.length = 0; const ev = new w.MouseEvent('click', { bubbles: true, cancelable: true, altKey: true }); cells()[3].dispatchEvent(ev);
ok(sent.some(m => m.c === 'unmake' && m.i === 3) && !sent.some(m => m.c === 'equip'), 'Alt-click unmakes a green piece with Charmwork, and doesn\'t put it on');
// the Clothier
const wardTy = Object.keys(D.CLOTHIERS)[0];
w.EXTRA_EVENTS.dlg && w.EXTRA_EVENTS.dlg({ id: 78, ty: wardTy }); U.toggle('dlg', true); U.refresh('dlg');
const wb = $$('button').find(b => /Open the Wardrobe/.test(b.textContent));
sent.length = 0; wb && wb.onclick(); ok(wb && sent.some(m => m.c === 'wardrobe'), 'a Clothier opens the Wardrobe');
me.cls = 'gunslinger'; me.eq.chest = D.makeItem(D.rng(8), 10, 1, 'chest', 'gunslinger', null, { at: 'studded' });
w.EXTRA_EVENTS.ward({ w: { chest: [{ v: ['shirt', '#eee', '#aaa', 'weave', 0], n: 'White Button-Down Shirt', at: 'cloth' }, { v: ['plate', '#999', '#555', 'iron', 2], n: 'Iron Cuirass', at: 'iron' }] } });
const ww = [...w.document.querySelectorAll('.win')].find(x => x.classList.contains('wardwin'));
const row = ww && [...ww.querySelectorAll('.wardrow')].find(r => /Chest/.test(r.textContent));
const opts = row ? [...row.querySelectorAll('option')].map(o => o.textContent) : [];
ok(row && opts.includes('White Button-Down Shirt') && !opts.includes('Iron Cuirass'), 'the Wardrobe offers each piece only the looks it can wear (' + opts.join(', ') + ')');
const sel = row.querySelector('select'); sel.selectedIndex = 1; sent.length = 0; [...row.querySelectorAll('button')].find(b => /Apply/.test(b.textContent)).onclick();
ok(sent.some(m => m.c === 'tmog' && m.s === 'chest' && m.k === 0), 'and Apply dresses it');
// the Menagerie
const menTy = Object.keys(D.MENAGERIES)[0]; me.pets = ['turtle'];
w.EXTRA_EVENTS.dlg && w.EXTRA_EVENTS.dlg({ id: 79, ty: menTy }); U.toggle('dlg', true); U.refresh('dlg');
const mrows = $$('.menarow');
ok(mrows.length === D.MENAGERIE.length && mrows.some(r => /Box Turtle/.test(r.textContent) && r.querySelector('button').disabled), 'a Menagerie lists its ' + mrows.length + ' companions, and the ones you have');
sent.length = 0; mrows.find(r => /Fox Kit/.test(r.textContent)).querySelector('button').onclick(); ok(sent.some(m => m.c === 'buyPet' && m.id === 'foxkit'), 'and sells you one');
// the Companions window
me.cls = 'drifter'; me.tamed = 'Dust Coyote'; me.ally = 0; me.pet = 'turtle';
U.toggle('pets', true); U.refresh('pets');
const pw = [...w.document.querySelectorAll('.win')].find(x => x.classList.contains('petwin'));
ok(pw && /Your beast:/.test(pw.textContent) && /Dust Coyote/.test(pw.textContent) && pw.querySelectorAll('.petcell').length === Object.keys(D.COMPANIONS).length && pw.querySelector('.petcell.on'), 'the Companions window (.) shows the Drifter\'s beast and every companion, yours lit');
sent.length = 0; pw.querySelector('.petcell.on').onclick(); ok(sent.some(m => m.c === 'pet' && m.id === 'turtle'), 'clicking one calls it or sends it home');
ok(w.eval('KB').key && w.eval('UI').keyWin['.'] === 'pets', 'the period key opens it');
me.cls = 'hexer'; me.fam = 'bat'; U.refresh('pets');
const fw = [...w.document.querySelectorAll('.win')].find(x => x.classList.contains('petwin'));
const fc = fw.querySelectorAll('.famrow .petcell');
ok(fc.length === 3 && /Grave Bat/.test(fw.textContent) && fc[0].classList.contains('on'), 'a Hexer picks a small familiar there: Grave Bat, Splintercat or Bloat Toad');
sent.length = 0; fc[2].onclick(); ok(sent.some(m => m.c === 'famPick' && m.f === 'toad'), 'clicking the toad picks it');
// models: a beast that belongs to someone, a companion trotting after its rider
const am = G.makeModel({ k: 'a', i: 900, ty: 'coyote', n: 'Dust Coyote', ow: 1 });
ok(am && am.userData.ally === 1, 'a rider\'s beast is drawn as its creature');
const rid = { id: 31, info: { k: 'p', n: 'Opal', ty: 'gunslinger', cp: 'foxkit' }, s: { x: 0, z: 0, f: 0 }, st: {}, model: new T.Group() };
rid.model.visible = true; w.C.ents.set(31, rid);
if (!G.actors) G.actors = new T.Group();
U.petFrames(0.016); ok(G.companionCount() === 1, 'a rider\'s companion appears beside them');
rid.info.cp = null; U.petFrames(0.016); ok(G.companionCount() === 0, 'and goes when they send it home');
// your beast's frame
const pe = { id: 32, info: { k: 'a', n: 'Dust Coyote', ty: 'coyote' }, s: { h: 120, H: 200 }, st: {} }; w.C.ents.set(32, pe); me.ally = 32;
U.petFrames(0.016); const pf = w.document.getElementById('petframe');
ok(pf && pf.style.display === 'block' && /120 \/ 200/.test(pf.textContent) && pf.querySelector('i').style.width === '60%', 'your beast has a frame under yours with its health');
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
