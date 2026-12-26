// Loads the real interface scripts in jsdom with three.js geometry (no WebGL) and drives the 0.31 crafting window, forge yards, Plans and Expert trainers.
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
  if (/\/gfx\.js$/.test(f)) { const src = fs.readFileSync(base + '/js/gfx.js', 'utf8'); const a = src.indexOf('class Builder {'), b = src.indexOf('G.Builder = Builder;'); const sc = w.document.createElement('script'); sc.textContent = "const GFX = (() => { const T = THREE; " + src.slice(a, b) + " const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#c8a070'; x.fillRect(0, 0, 64, 64); return { Builder, zone: new T.Group(), basin: new T.Group(), makeModel: () => new T.Group(), mapImgs: { zone: c, basin: c }, mapImg: c, dayT: 0.4, mapRev: 0 }; })();"; w.document.body.appendChild(sc); continue; }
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
const G = w.eval('GFX');
// forge yards and shop stalls build real three.js geometry
G.buildShops(); G.buildForges();
let tris = 0, lights = 0; const T = w.eval('THREE');
for (const g of [G.zone, G.basin]) g.traverse(o => { if (o.isMesh) tris += o.geometry.attributes.position.count / 3; if (o.isLight) lights++; });
ok(lights === 2, 'two forge lights, one per yard (' + lights + ')');
ok(tris > 500 && tris < 6000, 'stalls and forges together are light: ' + Math.round(tris) + ' triangles');
const vein = G.makeModel({ k: 'o', ty: 'brimiron' }); ok(vein && vein.children.length >= 5, 'Brimstone Iron veins have their own model');
for (let i = 0; i < 10; i++) U.frame(0.05);
// professions window
const me = w.C.me; me.prof = { prospecting: 95, foraging: 1, skinning: 80, smithing: 92, tailoring: 40 }; me.caps = { prospecting: 100, foraging: 100, skinning: 100, smithing: 100, tailoring: 100 }; me.expert = {}; me.plans = {};
me.bags = [{ k: 'mat', id: 'copper', n: 'Coldvein Copper', c: 30 }, { k: 'mat', id: 'silver', n: 'Silverstreak Ore', c: 12 }, { k: 'mat', id: 'hide', n: 'Coyote Hide', c: 6 }, { k: 'mat', id: 'chitin', n: 'Tunnel Chitin', c: 2 }];
U.toggle('craft', true);
const tabs = () => $$('.shoptabs button').map(b => b.textContent);
ok(tabs().includes('Smithing') && tabs().includes('Tailoring'), 'a tab for each craft you know');
ok(/Prospecting/.test($('.gathrow').textContent) && /95/.test($('.gathrow').textContent), 'gathering skills show along the top');
const box = () => $('.reclist');
ok(box() && $$('.reclist .rec.craft').length >= 20, 'Smithing lists its recipes (' + $$('.reclist .rec.craft').length + ')');
ok(/needs a forge and anvil/.test($('.profhead').textContent), 'away from a forge it says where the forges are');
ok($$('.reclist .rec.craft button').filter(b => b.textContent === 'Create').every(b => b.disabled), 'Create is off away from the forge');
ok(/Train Expert|until you train Expert/.test($('.profhead').textContent), 'it explains the 100 cap and Expert training');
// colours: an easy recipe is grey, a hard one orange
const rowOf = (name) => $$('.reclist .rec.craft').find(r => r.textContent.includes(name));
const colOf = (name) => rowOf(name).querySelector('b').style.color;
ok(/144, 144, 144|#909090/.test(colOf('Copper Bracers')), 'Copper Bracers (skill 1) is grey at 92');
ok(/255, 208, 64|#ffd040/.test(colOf('Silverstreak Weapon')) && /255, 128, 64|#ff8040/.test(colOf('Silverstreak Pauldrons')) === false && /153, 153, 153|#999/.test(colOf('Brimstone Bracers')), 'Silverstreak Weapon (70) is yellow at 92, a recipe above your skill is dimmed');
// at the forge
w.C.self.x = 23.5; w.C.self.z = 92.3; U.refresh('craft');
ok(/At the Saltlick forge/.test($('.profhead').textContent), 'standing at the forge shows it');
const wr = rowOf('Silverstreak Weapon'); const sel = wr.querySelector('select');
ok(sel && sel.options.length === D.CLASS_LIST.length && sel.value === 'gunslinger', 'weapons pick a class, your own by default');
sel.value = 'warden'; sel.onchange();
sent.length = 0; rowOf('Silverstreak Weapon').querySelectorAll('button')[1].click();
ok(sent[0] && sent[0].c === 'craft' && sent[0].r === 's_weapon2' && sent[0].cls === 'warden' && sent[0].n === 1, 'Create sends the recipe, count and class');
const kr = rowOf('Copper Bracers'); kr.querySelectorAll('button')[0].click(); sent.length = 0; kr.querySelectorAll('button')[1].click();
ok(sent[0] && sent[0].n === 10, 'All sets the count to what your materials make (10)');
let tipped = ''; const oldTip = U.tip; U.tip = (h) => { if (h) tipped = h; }; rowOf('Silverstreak Pauldrons').querySelector('.rname').onmouseenter({}); U.tip = oldTip;
ok(/Shoulders/.test(tipped) && /Iron/.test(tipped), 'hovering a recipe shows the item it makes');
const plan = rowOf('Brimstone Cuirass'); ok(plan && /Plans sold by Josiah Kettle/.test(plan.textContent), 'Plans recipes say where to get them');
$$('.recfilter input')[0].checked = true; $$('.recfilter input')[0].onchange();
ok($$('.reclist .rec.craft').every(r => !r.classList.contains('no')) && $$('.reclist .rec.craft').length > 0, '"Have materials" keeps only what you can make now (' + $$('.reclist .rec.craft').length + ')');
$$('.recfilter input')[0].checked = false; $$('.recfilter input')[0].onchange();
me.cq = 3; U.refresh('craft'); ok(/3 more after this one/.test($('.profhead').textContent), 'a running Create shows how many are left with a Stop button');
$$('.shoptabs button').find(b => b.textContent === 'Tailoring').click(); ok(rowOf('Linen Cuffs') && !$('.reclist select'), 'Tailoring tab lists cloth recipes');
// plans in bags
me.bags.push(w.WWD.planItem('s_bchest')); U.refresh('bags');
const t2 = U.itemTip(w.WWD.planItem('s_bchest')); ok(/Teaches you how to make Brimstone Cuirass/.test(t2) && /Requires Smithing \(150\)/.test(t2) && /Chest/.test(t2), 'Plans have a recipe tooltip with the item it makes');
sent.length = 0; U.itemClick(me.bags[me.bags.length - 1], me.bags.length - 1); ok(sent[0] && sent[0].c === 'readPlan', 'clicking Plans reads them');
ok(w.ICONS.itemKey(w.WWD.planItem('s_bchest')), 'Plans have an icon');
// Expert trainer dialog
me.l = 12; me.$ = 500000; const body = w.document.createElement('div'); U.dlgExtra('kettle', {}, body, {});
const tb = [...body.querySelectorAll('button')].find(b => /Train Expert Smithing/.test(b.textContent)); ok(tb && !tb.disabled, 'Josiah Kettle offers Expert Smithing');
tb.click(); ok(sent.some(m => m.c === 'expert' && m.p === 'smithing'), 'pressing it asks to train');
const pb = [...body.querySelectorAll('.eqrow button')]; ok(pb.length === 4, 'he sells 4 rare Plans (' + pb.length + ')');
sent.length = 0; pb[0].click(); ok(sent[0] && sent[0].c === 'buyPlan', 'buying Plans');
const b2 = w.document.createElement('div'); U.dlgExtra('navarro', {}, b2, {}); ok(/Expert Leatherworking/.test(b2.textContent) && /Expert Tailoring/.test(b2.textContent), 'Ines Navarro trains both leather and cloth');
ok(!errors.length, 'no script errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
