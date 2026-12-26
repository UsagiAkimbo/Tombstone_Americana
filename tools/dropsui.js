// Loads the real interface scripts in jsdom with three.js geometry (no WebGL) and drives the 0.32 loot roll frames and set tooltips.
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
const E = w.EXTRA_EVENTS;
const it = D.setItem('hellrider', 2); const it2 = D.namedItem(D.NAMED.foreman.items[1], 10, 3, 'x');
E.roll({ e: 'roll', rid: 5, it, end: 30, need: 1, from: 'Deacon Ashgrove' });
E.roll({ e: 'roll', rid: 6, it: it2, end: 30, need: 0, from: 'The Pale Foreman' });
ok($$('#rolls .rollf').length === 2, 'two roll frames appear');
const f1 = $$('#rolls .rollf')[0], f2 = $$('#rolls .rollf')[1];
ok(/Hellrider's Duster/.test(f1.textContent) && /Deacon Ashgrove/.test(f1.textContent), 'the frame names the item and who dropped it');
ok(!f1.querySelector('.btn.need').disabled && f2.querySelector('.btn.need').disabled, 'Need is greyed out for what your class can\'t use');
sent.length = 0; f1.querySelector('.btn.greed').click(); ok(sent[0] && sent[0].c === 'roll' && sent[0].rid === 5 && sent[0].k === 'greed', 'Greed sends the roll');
ok(/You rolled Greed/.test(f1.textContent) && !f1.querySelector('button'), 'the frame shows your choice and its buttons go');
for (let i = 0; i < 5; i++) U.frame(0.1);
const wbar = parseFloat(f2.querySelector('.rbar i').style.width); ok(wbar > 90 && wbar <= 100, 'the timer bar counts down (' + wbar + '%)');
E.rollEnd({ e: 'rollEnd', rid: 5 }); ok($$('#rolls .rollf').length === 1, 'the frame closes when the roll ends');
U.onMe(w.C.me, Object.assign({}, w.C.me, { rolls: [{ rid: 6, it: it2, end: 20, need: 0 }, { rid: 7, it: it2, end: 20, need: 0, from: 'x' }] }));
ok($$('#rolls .rollf').length === 2, 'rolls still open when you reconnect come back, without doubles');
// set tooltip
w.C.me.eq = Object.assign({}, w.C.me.eq, { head: D.setItem('hellrider', 0), shoulders: D.setItem('hellrider', 1) });
const tip = U.itemTip(it, true).replace(/&#39;/g, "'").replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
console.log('  set tip: ' + tip.slice(0, 400));
ok(/Hellrider's Rig \(2\/4\)/.test(tip) && /Hellrider's Hat/.test(tip) && /\(2\) Set: \+14/.test(tip) && /\(4\) Set: \+4% critical/.test(tip), 'set tooltips list the pieces and bonuses, with how many you wear');
const raw = U.itemTip(it, true); ok(/class="g">\(2\) Set/.test(raw) && /class="dim">\(4\) Set/.test(raw) && /setp on/.test(raw), 'the bonus you have is green, the one you don\'t is grey, worn pieces lit');
ok(/Soulbound|Binds when picked up/.test(raw), 'set pieces are soulbound');
ok(!errors.length, 'no script errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
