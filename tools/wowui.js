// 0.72.3 WoW-style windows and nameplates in the page (jsdom): every window keeps its close button, windows dock to the
// left side below the portrait (bags on the right, the menu in the middle), names show for everyone in the building
// you are in, quest marks show from further off without the name, and a plate whose head is off the top of the screen
// is held at the top edge.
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
const sent = [];
w.eval("var C = window.C"); w.C = { ents: new Map(), you: 1, send: (m) => sent.push(m), cds: {}, gcd: 0, time: 1, target: 0, soft: 0, me: { id: 1, cls: 'gunslinger', race: 'settler', n: 'Tester', l: 1, xp: 0, xn: 100, $: 0, bags: [], eq: {}, tal: [], q: {}, qd: {}, st: { hp: 100, armor: 0, grit: 1, might: 1, spirit: 0, crit: 0, haste: 0, wmin: 1, wmax: 2 }, map: 'prairie' }, self: { x: 0, y: 0, z: 0, ry: 0 }, setTarget(id) { this.target = id; }, interact() { } };
try { w.eval("UI").start(); } catch (e) { errors.push("U.start: " + e.message); }
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
ok(!errors.length, 'all interface scripts load' + (errors.length ? ': ' + errors.join(' | ') : ''));
const U = w.eval("UI"), G = w.eval("GFX"), T = w.eval("THREE"), Wd = w.WWW, D = w.eval("WWD");
const $ = (s) => w.document.querySelector(s), $$ = (s) => [...w.document.querySelectorAll(s)];
w.innerWidth = 1600; w.innerHeight = 1000;

// ---------------- windows ----------------
U.toggle('dlg', true);
const dlg = $$('#wins .win').find(b => b.style.display === 'block');
dlg.querySelector('.wt').firstChild.textContent = 'Big Jim Coyle';   // what the dialogue code does when it opens for someone
ok(dlg.querySelector('.wt .x') && dlg.querySelector('.wt .wtt').textContent === 'Big Jim Coyle', 'a dialogue window named after its person keeps its close button top right');
ok($$('#wins .win').every(b => b.querySelector('.wt > .x')), 'every window has a close button in its title bar (' + $$('#wins .win').length + ' made so far)');
dlg.querySelector('.wt .x').click();
ok(dlg.style.display === 'none', 'the close button closes it');
U.toggle('char', true);
const winOf = (n) => U._wins ? U._wins[n].el : $$('#wins .win').filter(b => b.style.display === 'block').pop();
const ch = $$('#wins .win').filter(b => b.style.display === 'block').pop();
ok(ch.style.left === '16px' && ch.style.top === '112px' && ch.classList.contains('docked'), 'your Character sheet opens docked on the left below your portrait, not in the middle (' + ch.style.left + ', ' + ch.style.top + ')');
U.toggle('talents', true);
const tl = $$('#wins .win').filter(b => b.style.display === 'block').pop();
ok(parseFloat(tl.style.left) > 16 + 300 && tl.style.top === '112px', 'a second panel opens beside it (' + tl.style.left + ')');
U.toggle('char', false);
ok(tl.style.left === '16px', 'close the first and the second slides over to the left edge');
U.toggle('bags', true);
const bg = $$('#wins .win').filter(b => b.style.display === 'block').pop();
ok(parseFloat(bg.style.left) > 1000, 'your bags open on the right (' + bg.style.left + ')');
U.toggle('menu', true);
const mn = $$('#wins .win').filter(b => b.style.display === 'block').pop();
ok(mn.style.left === '' && !mn.classList.contains('docked'), 'the game menu stays in the middle');
U.toggle('menu', false); U.toggle('bags', false);
// a window you drag stays where you put it
tl.querySelector('.wt').dispatchEvent(new w.MouseEvent('mousedown', { bubbles: true, clientX: 50, clientY: 120 }));
w.dispatchEvent(new w.MouseEvent('mousemove', { bubbles: true, clientX: 450, clientY: 320 })); w.dispatchEvent(new w.MouseEvent('mouseup', { bubbles: true }));
const moved = tl.style.left; U.toggle('talents', false); U.toggle('talents', true);
ok(tl.style.left === moved && moved !== '16px', 'a window you drag stays where you put it (' + moved + ')');
ok(U.closeTop() && tl.style.display === 'none', 'Esc closes the newest window');
// three on the left: the oldest gives way
const shut = (n) => U.toggle(n, false);
w.innerWidth = 1100; U.toggle('char', true); U.toggle('quests', true); U.toggle('social', true);
const openLeft = $$('#wins .win.docked').filter(b => b.style.display === 'block' && parseFloat(b.style.left) < 900).length;
ok(openLeft <= 2, 'on a narrow screen a third panel on the left pushes out the oldest (' + openLeft + ' open on the left)');
['char', 'quests', 'social'].forEach(shut); w.innerWidth = 1600;

// ---------------- nameplates ----------------
const cam = G.cam || new T.PerspectiveCamera(60, 1.6, 0.1, 2000); G.cam = cam; cam.aspect = 1.6; cam.updateProjectionMatrix();
w.C.ents.set(1, { id: 1, x: 0, y: 0, z: 0, s: { f: 0, h: 1, H: 1, l: 1 }, info: { k: "p", n: "Tester" }, model: new T.Object3D() });
const jim = Wd.NPCS.find(n => n.id === 'ott_jim'), map = jim.map;
const B = Wd.insideOf(map, jim.x, jim.z);
ok(!!B, 'Big Jim Coyle stands inside the Canal Saloon');
const mkNpc = (id, ty, n, x, z) => { const m = new T.Object3D(); m.position.set(x, 0, z); m.visible = true; m.userData.h = 1.9; w.C.ents.set(id, { id, x, y: Wd.heightAt(map, x, z), z, s: { f: 0, h: 1, H: 1, l: 5 }, info: { k: 'n', ty, n }, model: m }); };
const look = (x, y, z, tx, ty, tz) => { cam.position.set(x, y, z); cam.lookAt(tx, ty, tz); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); };
const frame = () => { try { U.frame(0.016); } catch (e) { errors.push('frame: ' + e.message); } };
const plateOf = (id) => $$('#plates .plate').find(p => p.querySelector('.pn').textContent.startsWith(id));
// out in the street: a plain townsman far off shows nothing; near, his name shows
const ox = jim.x + 60, oz = jim.z + 60;
w.C.self = { x: ox, y: Wd.heightAt(map, ox, oz), z: oz, ry: 0 };
mkNpc(60, 'nobody_here', 'Silas Plain', ox + 30, oz); look(ox, 8, oz - 30, ox + 15, 1, oz); frame();
ok(!plateOf('Silas Plain'), 'out in the street, a townsman 30 yards off with no work shows no name');
w.C.ents.get(60).x = ox + 8; w.C.ents.get(60).model.position.x = ox + 8; frame();
ok(plateOf('Silas Plain') && !plateOf('Silas Plain').classList.contains('noname'), 'walk up to him and his name shows');
w.C.ents.delete(60); frame();
// a quest giver shows the ! from much further off, without the name
mkNpc(61, 'ott_jim', 'Big Jim Coyle', ox + 50, oz); look(ox, 8, oz - 40, ox + 25, 1, oz); frame();
const pj = plateOf('Big Jim Coyle');
ok(pj && pj.classList.contains('noname') && pj.querySelector('.pq').textContent === '!', 'a quest giver 50 yards off shows the yellow ! (without the name)');
w.C.ents.delete(61); frame();
// inside the saloon everyone in the room is named, however far the street rule would say
w.U_PLATE0 = U.PLATE.npcName; U.PLATE.npcName = 0.01;
const cx = (B.inner.x0 + B.inner.x1) / 2, cz = (B.inner.z0 + B.inner.z1) / 2;
w.C.self = { x: cx, y: Wd.heightAt(map, cx, cz), z: cz, ry: 0 };
mkNpc(62, 'nobody_inside', 'Molly Tapp', jim.x, jim.z);
mkNpc(63, 'nobody_out', 'Street Fellow', B.inner.x1 + 6, cz);
look(cx, 2.4, cz, jim.x, 1.4 + w.C.self.y, jim.z); frame();
ok(plateOf('Molly Tapp') && !plateOf('Molly Tapp').classList.contains('noname'), 'step into a building and the names of the people inside appear');
ok(!plateOf('Street Fellow'), 'people out in the street stay unnamed while you are indoors');
U.PLATE.npcName = w.U_PLATE0; w.C.ents.delete(62); w.C.ents.delete(63); frame();
// a head above the top of the screen: the plate is held at the top edge
mkNpc(64, 'ott_jim', 'Big Jim Coyle', jim.x, jim.z);
const gy = Wd.heightAt(map, jim.x, jim.z);
look(jim.x, gy + 1, jim.z + 1.3, jim.x, gy + 1, jim.z); frame();
const pc = plateOf('Big Jim Coyle');
const ty = pc ? +pc.style.transform.match(/translate\([^,]+,(-?[0-9.]+)px\)/)[1] : -1;
ok(pc && ty >= 0 && ty < 40, 'standing right in front of someone, their plate is held at the top of the screen instead of vanishing (' + ty + 'px)');
ok(pc && pc.querySelector('.pq').textContent === '!', 'and their quest mark still shows');
w.C.ents.delete(64); frame();
// ---------------- 0.72.4: the problems found live on Dec 29 ----------------
const drop = (id) => w.C.ents.delete(id);
// a plate that leaves and comes back must come back with its name (the text cache outlived the plate)
w.C.self = { x: ox, y: Wd.heightAt(map, ox, oz), z: oz, ry: 0 };
mkNpc(65, 'nobody_here', 'Silas Plain', ox + 8, oz); look(ox, 8, oz - 30, ox + 15, 1, oz); frame();
ok(!!plateOf('Silas Plain'), 'a townsman near you is named');
w.C.ents.get(65).x = ox + 200; w.C.ents.get(65).model.position.x = ox + 200; frame();
ok(!plateOf('Silas Plain') && !$$('#plates .plate.n').length, 'walk away and his plate goes');
w.C.ents.get(65).x = ox + 8; w.C.ents.get(65).model.position.x = ox + 8; frame();
ok(!!plateOf('Silas Plain'), 'come back and his name is there again (it used to come back blank)');
look(ox, 8, oz + 30, ox, 1, oz + 60); frame(); look(ox, 8, oz - 30, ox + 15, 1, oz); frame();
ok(!!plateOf('Silas Plain'), 'turn away and back, and his name is still there');
drop(65); frame();
mkNpc(66, 'ott_jim', 'Big Jim Coyle', ox + 50, oz); look(ox, 8, oz - 40, ox + 25, 1, oz); frame();
w.C.ents.get(66).x = ox + 300; w.C.ents.get(66).model.position.x = ox + 300; frame();
w.C.ents.get(66).x = ox + 50; w.C.ents.get(66).model.position.x = ox + 50; frame();
ok($$('#plates .plate.n').some(p => p.querySelector('.pq').textContent === '!'), 'a quest giver\'s ! comes back too after he leaves the range and returns');
drop(66); frame();
// someone with work inside another building: their mark shows once you are near, not over the roof from afar
{
  const bx = (B.inner.x0 + B.inner.x1) / 2, bz = (B.inner.z0 + B.inner.z1) / 2;
  mkNpc(67, 'ott_jim', 'Big Jim Coyle', bx, bz);
  const away = (dd) => { w.C.self = { x: bx, y: 0, z: B.inner.z1 + dd, ry: Math.PI }; w.C.self.y = Wd.heightAt(map, w.C.self.x, w.C.self.z); look(bx, w.C.self.y + 9, w.C.self.z + 12, bx, 1, bz); frame(); };
  away(45);
  ok(!$$('#plates .plate.n').some(p => p.querySelector('.pq').textContent), 'from 45 yards outside, a quest giver indoors shows no ! over the roof');
  away(12);
  ok($$('#plates .plate.n').some(p => p.querySelector('.pq').textContent === '!'), 'near the building, their ! shows');
  drop(67); frame();
}
// a window opening frees the mouse every time, the first time too
{
  let freed = 0, resumed = 0; w.C.lookRelease = () => freed++; w.C.lookResume = () => resumed++;
  U.toggle('rep', true); ok(freed === 1, 'opening a panel frees the cursor (the first time it opens, too)');
  U.toggle('rep', false); ok(resumed === 1, 'closing the last panel takes the mouse back');
  U.toggle('rep', true); U.toggle('char', true); U.toggle('char', false); ok(resumed === 1, 'closing one of two panels leaves the cursor free');
  U.toggle('rep', false); w.C.lookRelease = null; w.C.lookResume = null;
}
// the interaction prompt over what F would use
{
  w.C.self = { x: ox, y: Wd.heightAt(map, ox, oz), z: oz, ry: 0 }; look(ox, 6, oz - 12, ox, 1, oz + 4);
  const P = () => $('#plates .iprompt'), shown = () => !!P() && P().style.display === 'block', verb = () => P().querySelector('.iv').textContent, keyc = () => P().querySelector('.ik').textContent;
  const mk = (id, info, s, dx, h) => { const m = new T.Object3D(); m.position.set(ox + (dx || 0), 0, oz + 3); m.visible = true; m.userData.h = h || 1; w.C.ents.set(id, { id, x: ox + (dx || 0), y: Wd.heightAt(map, ox, oz + 3), z: oz + 3, s: Object.assign({ f: 0, h: 1, H: 1, l: 3 }, s), info, model: m }); };
  frame(); ok(!shown(), 'with nothing in reach there is no prompt');
  mk(70, { k: 'm', ty: 'rat', n: 'Canal Rat' }, { f: 1 | 256, h: 0 }); frame();
  ok(shown() && verb() === 'Loot' && /^f$/i.test(keyc()), 'a body you can loot shows "F Loot" over it');
  drop(70);
  mk(71, { k: 'o', ty: 'copper', n: 'Copper Vein' }, { on: true }); frame();
  ok(shown() && verb() === 'Mine', 'an ore vein shows "F Mine"');
  w.C.ents.get(71).s.on = false; frame();
  ok(!shown(), 'a vein already mined shows nothing');
  drop(71);
  mk(72, { k: 'o', ty: 'sage', n: 'Desert Sage' }, { on: true }); frame();
  ok(shown() && verb() === 'Gather', 'a plant shows "F Gather"');
  drop(72);
  mk(73, { k: 'o', ty: 'fire', n: 'Cookfire' }, { on: true }); frame(); ok(shown() && verb() === 'Cook', 'a cookfire shows "F Cook"'); drop(73);
  mk(74, { k: 'o', ty: 'fishpool', n: 'School of Fish' }, { on: true }); frame(); ok(shown() && verb() === 'Fish', 'a school of fish shows "F Fish"'); drop(74);
  mk(75, { k: 'n', ty: 'nobody_here', n: 'Silas Plain' }, {}, 0, 1.9); frame(); ok(shown() && verb() === 'Talk', 'a person in reach shows "F Talk"'); drop(75);
  frame(); ok(!shown(), 'and the prompt goes when nothing is in reach');
}
// the aim pose wears off on the new character models
{
  const H = w.eval('GFX').humanAnimate;
  ok(typeof H === 'function', 'the character animation is loaded');
  const stub = () => ({ reset() { return this; }, play() { return this; }, stop() { }, setEffectiveWeight() { }, crossFadeFrom() { }, timeScale: 1, getClip: () => ({ duration: 0.4 }) });
  const acts = new Proxy({}, { get: (o, k) => (o[k] || (o[k] = stub())) });
  const rig = new Proxy({}, { get: (o, k) => (o[k] || (o[k] = { rotation: { x: 0, y: 0, z: 0, set(a, b, c) { this.x = a; this.y = b; this.z = c; } } })) });
  const m = { position: new T.Vector3(), userData: { human: { act: acts, cur: {}, mixer: { update() { } }, rig, bones: {}, R: { restQ: {} }, inner: { position: { y: 0 } }, mat: { userData: { uMove: { value: 0 } } }, spd: 0, acc: 0, wclip: 'pistol' }, body: { position: { y: 0 } } } };
  const st = { ranged: true, aim: 1.5, atk: 1 };
  let shooting = 0;
  for (let i = 0; i < 60 * 6; i++) { H(m, st, 1 / 60); if (m.userData.human.cur.U === 'U_pistol') shooting = i; }
  ok(st.aim === 0 && shooting < 60 * 4, 'after the last shot the gun comes down within a few seconds (last aimed frame ' + shooting + ' of 360)');
  ok(m.userData.human.cur.U === 'U_idle', 'and the rider stands at ease again');
}
// ---------------- 0.72.5: selling ends when the shop window closes (found live Dec 30) ----------------
{
  const hat = Wd.NPCS.find(n => n.id === 'ott_store');
  w.C.self = { x: hat.x, y: Wd.heightAt(map, hat.x, hat.z), z: hat.z + 2, ry: Math.PI };
  mkNpc(80, 'ott_store', hat.n, hat.x, hat.z);
  const gear = D.makeItem(D.rng(9), 2, 1, 'feet', 'gunslinger');
  w.C.me.bags = [gear];
  const sends = []; w.C.send = (m) => sends.push(m);
  w.EXTRA_EVENTS.dlg({ id: 80, ty: 'ott_store' });
  let browse = $$('#wins .win button').find(b => b.style && /Browse the goods/.test(b.textContent) && b.closest('.win').style.display === 'block');
  if (!browse) { const back = $$('#wins .win button').find(b => /^Back$/.test(b.textContent) && b.closest('.win').style.display === 'block'); if (back) back.click(); browse = $$('#wins .win button').find(b => /Browse the goods/.test(b.textContent) && b.closest('.win').style.display === 'block'); }
  ok(!!browse, 'Hattie Pruett offers her goods');
  browse.click();
  const bagCell = () => $$('#wins .win').find(b => b.style.display === 'block' && /click to equip/.test(b.textContent)).querySelector('.grid .cell');
  ok(U.isOpen('vendor') && U.isOpen('bags'), 'her shop and your bags open');
  sends.length = 0; bagCell().click();
  ok(sends.some(m => m.c === 'sell'), 'with her shop open, clicking a bag item sells it');
  { const t = $$('#wins .win').find(x => x.style.display === 'block' && x.querySelector('.wtt') && /Hattie/.test(x.querySelector('.wtt').textContent));
    ok(!!t, 'the shop window carries her name, not the Pettigrew Mercantile\'s'); }
  w.C.me.bags = [gear, { k: 'bag', sz: 4, n: 'Small Saddlebag', v: 100 }]; U.refresh('bags');
  sends.length = 0; $$('#wins .win').find(x => x.style.display === 'block' && /click to equip/.test(x.textContent)).querySelectorAll('.grid .cell')[1].click();
  ok(sends.some(m => m.c === 'equipBag' && m.i === 1) && !sends.some(m => m.c === 'sell'), 'with her shop open, clicking a saddlebag you bought puts it on (a right-click sells it)');
  w.C.me.bags = [gear]; U.refresh('bags');
  // close the shop with its close button and stay right where you are
  const shopWin = $$('#wins .win').find(b => b.style.display === 'block' && b.querySelector('.wtt') && /Mercantile|Pruett|General/.test(b.querySelector('.wtt').textContent) && !/click to equip/.test(b.textContent));
  ok(!!shopWin, 'the shop window is on screen');
  shopWin.querySelector('.wt .x').click();
  frame();
  ok(!U.isOpen('vendor'), 'the close button shuts her shop');
  sends.length = 0; if (!U.isOpen('bags')) U.toggle('bags', true); bagCell().click();
  ok(!sends.some(m => m.c === 'sell') && sends.some(m => m.c === 'equip'), 'with the shop shut, clicking a bag item equips it (it used to sell it)');
  const ev = new w.MouseEvent('contextmenu', { bubbles: true, cancelable: true }); sends.length = 0; bagCell().dispatchEvent(ev);
  ok(!sends.some(m => m.c === 'sell'), 'and a right-click on it doesn\'t sell it either');
  ok(!/or to sell/.test($$('#wins .win').find(b => b.style.display === 'block' && /click to equip/.test(b.textContent)).textContent), 'the bags no longer say a click sells');
  // Esc closes the shop the same way
  w.EXTRA_EVENTS.dlg({ id: 80, ty: 'ott_store' });
  let b2 = $$('#wins .win button').find(b => /Browse the goods/.test(b.textContent) && b.closest('.win').style.display === 'block');
  if (!b2) { const back = $$('#wins .win button').find(b => /^Back$/.test(b.textContent) && b.closest('.win').style.display === 'block'); if (back) back.click(); b2 = $$('#wins .win button').find(b => /Browse the goods/.test(b.textContent) && b.closest('.win').style.display === 'block'); }
  b2.click(); U.toggle('bags', false);
  ok(U.isOpen('vendor'), 'open her shop again');
  U.closeTop(); frame();
  sends.length = 0; U.toggle('bags', true); bagCell().click();
  ok(sends.some(m => m.c === 'equip') && !sends.some(m => m.c === 'sell'), 'close it with Esc and a bag click equips again');
  U.toggle('bags', false); w.C.ents.delete(80); w.C.me.bags = []; w.C.send = (m) => sent.push(m); frame();
}
const css = fs.readFileSync(base + '/style.css', 'utf8');
ok(/\.plate\.noname \.pn/.test(css) && /\.plate\.soft/.test(css) && /#crosshair\.hot/.test(css), 'the styles for a mark without a name, the soft target and the red crosshair are there');
ok(!errors.length, 'no errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS');
process.exit(failed ? 1 : 0);
