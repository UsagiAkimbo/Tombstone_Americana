// 0.63 inns, the Snow Globe, rested XP, day jobs, emotes, trading and Heroic in the page (jsdom).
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



// ---- 0.63 in the page ----
ok(/shared\/inns\.js/.test(fs.readFileSync(base + '/index.html', 'utf8')) && /js\/inns-ui\.js/.test(fs.readFileSync(base + '/index.html', 'utf8')), 'the inns load with the page');
// the Snow Globe on the action bar
w.C.me.bags.push({ k: 'con', id: 'snowglobe', n: 'Snow Globe', c: 1, v: 0, keep: 1 });
U.rebuildKeys();
const slots = $$('#abar .slot');
ok(slots.length === D.CLASS_ABILITIES.gunslinger.length + 4, 'the Snow Globe sits on the action bar after the class, tonic, coffee and Personage slots (' + slots.length + ' slots)');
// the innkeeper's dialog: make this inn my home
w.C.me.home = 'Saltlick'; w.C.me.rs = 1; w.C.me.dd = {}; w.C.me.q = {}; w.C.me.qd = {};
const innId = Object.keys(D.INNS).find(id => id === 'inn_nyc');
w.EXTRA_EVENTS.dlg({ id: 77, ty: innId });
U.toggle('dlg', true); U.refresh('dlg');
const dlgTxt = [...w.document.querySelectorAll('.win')].map(x => x.textContent).join(' ');
const bindB = $$('button').find(b => /Make this inn my home/.test(b.textContent));
ok(bindB && /Your home: Saltlick/.test(dlgTxt) && /resting here/.test(dlgTxt), 'an innkeeper offers to make the inn your home and says where home is now');
sent.length = 0; bindB && bindB.onclick(); ok(sent.some(m => m.c === 'bind'), 'and the button asks for it');
ok(/Day Wages|Thin Them Out/.test(dlgTxt), 'the innkeeper posts day jobs');
// rested XP on the bar
w.C.me.xp = 30; w.C.me.xn = 100; w.C.me.rest = 40; U.restBar();
const rb = $('#xpbar b.rest');
ok(rb && rb.style.left === '30%' && rb.style.width === '40%' && $('#xpbar').classList.contains('rested'), 'rested XP shows on the bar past what you have (' + (rb && rb.style.left + ' + ' + rb.style.width) + ')');
// emotes: the chat line, and the pose
const ent = { id: 5, st: {}, info: { k: 'p', n: 'Opal' } }; w.C.ents.set(5, ent);
w.EXTRA_EVENTS.emote({ s: 5, n: 'Opal', txt: 'waves.', k: 'wave' });
ok(ent.st.emote && ent.st.emote.k === 'wave' && $$('#log .l.emote').some(l => /Opal waves\./.test(l.textContent)), 'an emote shows in the chat and the rider strikes the pose');
// the trade window
w.EXTRA_EVENTS.trade({ other: 'Opal', mine: { items: [], money: 0, ok: 0 }, theirs: { items: [{ k: 'gear', n: 'Navy Colt', q: 2 }], money: 150, ok: 1 }, mineIdx: [] });
const tw = [...w.document.querySelectorAll('.win')].find(x => x.querySelector('.tradecols'));
ok(tw && /Navy Colt/.test(tw.textContent) && /\$1\.50/.test(tw.textContent) && /ready/.test(tw.textContent), 'the trade window shows both sides, with the other rider ready');
sent.length = 0; const add = tw && tw.querySelector('.tradebag .opt'); add && add.onclick();
ok(sent.some(m => m.c === 'tradeSet' && m.items.length === 1), 'clicking a bag item puts it on the table');
sent.length = 0; const accB = tw && [...tw.querySelectorAll('button')].find(b => /Accept/.test(b.textContent)); accB && accB.onclick(); ok(sent.some(m => m.c === 'tradeOk'), 'Accept sends the accept');
w.EXTRA_EVENTS.tradeEnd({ why: 'done' }); ok(!U.isOpen('trade'), 'the window closes when the trade is done');
// Heroic in the Dungeon Finder
w.C.me.l = 20; w.C.me.lfg = 0; w.C.me.party = null; w.C.me.inst = 0;
U.toggle('finder', true); U.refresh('finder');
const hb = $$('button').filter(b => b.textContent === 'Heroic');
ok(hb.length >= 3 && /4 to 6/.test([...w.document.querySelectorAll('.win')].map(x => x.textContent).join(' ')), 'the Dungeon Finder offers Heroic for dungeons below your level, and says a posse is 4 to 6 (' + hb.length + ' Heroic buttons)');
sent.length = 0; hb[0] && hb[0].onclick({ stopPropagation() {} }); ok(sent.some(m => m.c === 'lfg' && m.heroic), 'and queues for Heroic');
ok(/function emotePose/.test(fs.readFileSync(base + '/js/human.js', 'utf8')), 'the rider animation has emote poses');
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
