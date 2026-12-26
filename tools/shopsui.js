// Loads the real interface scripts in jsdom (no 3D), builds the HUD and drives the 0.28 minimap like a player would.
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
  if (/\/gfx\.js$/.test(f)) { const sc = w.document.createElement('script'); sc.textContent = "const GFX = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#c8a070'; x.fillRect(0, 0, 64, 64); return { mapImgs: { zone: c, basin: c }, mapImg: c, dayT: 0.4, mapRev: 0 }; })();"; w.document.body.appendChild(sc); continue; }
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
// stand at Gideon's counter
w.C.me.shop = { id: 'gun_s', ep: 3, left: [1, 0, 1] }; w.C.me.bb = [{ it: mk('feet', 1), p: 77 }];
ok(typeof D.SHOPS === 'object' && D.SHOP_BY_NPC.gideon, 'shop data reaches the page');
// talking to Gideon offers the shop
const body = w.document.createElement('div'); U.dlgExtra('gideon', {}, body, {});
const br = [...body.querySelectorAll('button')].find(b => /Browse the guns/.test(b.textContent)); ok(!!br, 'talking to Gideon offers "Browse the guns"');
br.click(); ok(U.isOpen('shop') && U.isOpen('bags') && U.vendorOpen && U.shopOpen === 'gun_s', 'it opens the shop window beside your bags');
const shopBox = () => $$('.shoplist')[0];
const winOf = (node) => { let n = node; while (n && !(n.querySelector && n.querySelector('.wt'))) n = n.parentNode; return n; };
ok(/Gideon Hale/.test(winOf(shopBox()).querySelector('.wt').textContent), 'the window is titled with the shopkeeper');
ok(shopBox() && /Limited stock/.test(shopBox().textContent), 'limited stock section shows');
const all = D.shopFeatured('gun_s', 3), usable = all.map(f => !D.cantUse(f.it, 'gunslinger', 99));
const soldBtns = $$('.shoplist button').filter(b => b.textContent === 'Sold out');
ok(soldBtns.length === (usable[1] ? 1 : 0), 'a limited piece someone bought shows Sold out');
const rows = $$('.shoplist .eqrow.shop'); ok(rows.length > 0 && rows.every(r => !r.classList.contains('nouse')), 'with the filter on, only weapons a gunslinger can use are listed (' + rows.length + ')');
const cb = $$('.pdfoot input[type=checkbox]').find(x => /Only what I can use/.test(x.parentNode.textContent)); cb.checked = false; cb.onchange();
const rows2 = $$('.shoplist .eqrow.shop'); ok(rows2.length > rows.length && rows2.some(r => r.classList.contains('nouse')), 'untick the filter to see every class\'s weapons, the ones you can\'t use greyed (' + rows2.length + ')');
cb.checked = true; cb.onchange();
// buy
sent.length = 0; const buyB = $$('.shoplist .eqrow.shop button').filter(b => !b.disabled).pop(); buyB.click();
ok(sent.length === 1 && sent[0].c === 'shopBuy' && typeof sent[0].k === 'string' && sent[0].k.indexOf('gun_s:') === 0, 'pressing a price asks the world to buy that item');
// tabs
const tabB = (n) => $$('.shoptabs button').find(b => b.textContent === n);
ok(tabB('Weapons') && tabB('Off hand') && tabB('Buyback'), 'gunsmith tabs: Weapons, Off hand, Buyback');
tabB('Off hand').click(); ok($$('.shoplist .eqrow.shop').length > 0, 'the Off hand tab lists held items a gunslinger can use');
tabB('Buyback').click(); const bbRow = $$('.shoplist .eqrow.shop'); ok(bbRow.length === 1 && /\$0\.77/.test(bbRow[0].textContent), 'Buyback lists what you sold here at what you got for it');
sent.length = 0; bbRow[0].querySelector('button').click(); ok(sent[0] && sent[0].c === 'shopBuyback' && sent[0].j === 0, 'pressing it buys it back');
// tooltip on hover
let tipped = ''; const oldTip = U.tip; U.tip = (h) => { if (h) tipped = h; }; bbRow[0].querySelector('span').onmouseenter({}); U.tip = oldTip; ok(/Item Level/.test(tipped), 'hovering an item shows its full tooltip');
// bags click sells while the shop is open
w.C.me.bags = [mk('legs', 1)]; U.refresh('bags'); sent.length = 0;
const bagCells = $$('.cell').filter(c => c.onclick && winOf(c) && /\d+ \/ \d+/.test(winOf(c).textContent) && /to sell/.test(winOf(c).textContent));
if (bagCells[0]) { bagCells[0].onclick(); ok(sent.some(m => m.c === 'sell' && m.i === 0), 'clicking an item in your bags sells it to the shop'); } else ok(false, 'found the bags window cells');
// footer
ok($$('.pdfoot button').some(b => /Sell junk/.test(b.textContent)) && $$('.pdfoot button').some(b => /Repair \$1\.20/.test(b.textContent)), 'Sell junk and Repair buttons');
// outfitter opens on the class's armour type
U.toggle('shop', false); U.frame(0.016); const b2 = w.document.createElement('div'); U.dlgExtra('molly', {}, b2, {}); w.C.me.shop = { id: 'out_s', ep: 3, left: [1, 1, 1] };
[...b2.querySelectorAll('button')].find(b => /clothes and armor/.test(b.textContent)).click();
const on = $$('.shoptabs button').find(b => !b.classList.contains('ghost')); ok(on && on.textContent === 'Studded', 'a gunslinger opens the outfitter on Studded');
ok(['Cloth', 'Leather', 'Studded', 'Iron', 'Dusters', 'Bandanas', 'Buyback'].every(t => tabB(t)), 'outfitter tabs for every armour type, dusters, bandanas and buyback');   // 0.60
tabB('Iron').click(); ok(/Nothing here your class can use/.test(shopBox().textContent), 'Iron shows nothing for a gunslinger with the filter on');
// close when closed
U.toggle('shop', false); U.frame(0.016); ok(!U.shopOpen && !U.vendorOpen, 'closing the shop window stops selling from bags');
ok(!errors.length, 'no script errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
