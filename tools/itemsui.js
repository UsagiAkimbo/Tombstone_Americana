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
U.toggle('char', true);
ok($$('.cell.pd').length === 17 && $$('.cell.pd').some(c => c.dataset.slot === 'tabard'), 'the Character window has 16 slots and the Bandana slot (' + $$('.cell.pd').length + ')');   // 0.60
ok($$('.cell.pd.empty').length === 2 && $$('.cell.pd.empty').map(c => c.dataset.slot).sort().join() === 'tabard,trinket2', 'the empty second trinket slot and the empty Bandana slot show as empty');
ok($('.cell.pd.broke') && $('.cell.pd.broke').dataset.slot === 'waist', 'a broken belt is marked red');
ok($('.cell.pd.worn') && $('.cell.pd.worn').dataset.slot === 'feet', 'badly worn boots get a yellow mark');
ok(/11\.3/.test($('.pdil').textContent), 'average item level shows');
ok(/Haste/.test($('.pdmid').textContent) && /2%/.test($('.pdmid').textContent), 'haste shows in the stats');
const rb = [...$$('.pdfoot button')][0]; ok(rb && /Repair all \$1\.20/.test(rb.textContent), 'a Repair all button with its price when near a smith');
rb.click(); ok(sent.some(m => m.c === 'repair'), 'pressing it asks the world to repair');
$('.cell.pd[data-slot="neck"]').click(); ok(sent.some(m => m.c === 'unequip' && m.s === 'neck'), 'clicking a worn piece takes it off');
// tooltips
const strip = (h) => h.replace(/<hr>/g, ' | ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const t1 = strip(U.itemTip(eq.weapon)); console.log('  weapon tip: ' + t1);
ok(/Soulbound/.test(t1) && /Main Hand/.test(t1) && /Pistol/.test(t1) && /damage per second/.test(t1) && /Requires Level 10/.test(t1) && /Item Level/.test(t1) && /Durability/.test(t1), 'weapon tooltip in the classic layout');
const t2 = strip(U.itemTip(w.C.me.bags[0], true)); console.log('  bag item tip: ' + t2);
ok(/Binds when equipped/.test(t2) && /Studded/.test(t2) && /If you replace/.test(t2), 'bag item tooltip shows binding, armour type and what changes if you put it on');
const iron = D.makeItem(r, 5, 1, 'chest', 'warden'); const t3 = U.itemTip(iron, true);
ok(/class="red">Iron/.test(t3), 'armour your class cannot wear shows its type in red');
ok(!/If you replace/.test(t3), 'no comparison for gear you cannot wear');
const hst = D.makeItem(r, 8, 2, 'finger', 'gunslinger', null, { sfx: 'hawk' }); ok(/faster/.test(U.itemTip(hst)), 'haste appears as an Equip line');
// icons: every base name maps to an icon that exists (new art or a stand-in)
const I = w.eval('ICONS'); let miss = [];
for (const cls of D.CLASS_LIST) for (const s of D.ITEM_SLOTS) for (let i = 0; i < 6; i++) { const it = D.makeItem(D.rng(i * 31 + s.length), 6, 1, s, cls); const k = I.itemKey(it); if (!I.has(k)) miss.push(it.base + '->' + k); }
ok(!miss.length, 'every item gets an icon' + (miss.length ? ': ' + [...new Set(miss)].slice(0, 8).join(', ') : ''));
for (const s of D.SLOTS) if (!I.has(I.slotKey(s))) miss.push('slot ' + s);
ok(!miss.length, 'every slot has an empty-slot picture');
ok(!errors.length, 'no script errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
