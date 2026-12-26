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
const D = w.eval('WWD'), U = w.eval('UI'); w.C = w.C;
// a client state like main.js keeps
w.eval('var C = window.C'); w.C = { ents: new Map(), you: 1, send: (m) => sent.push(m), me: { id: 1, cls: 'gunslinger', race: 'settler', n: 'Tester', l: 2, xp: 0, xn: 100, $: 100, bags: [], eq: {}, tal: [], st: {}, q: { coyotes: [2] }, qd: {}, map: 'zone', party: null, kn: [], mailN: 0 }, self: { x: 0, z: 96, ry: 0 } };
const sent = [];
try { U.start(); } catch (e) { errors.push('U.start: ' + e.message); }
const $ = (s) => w.document.querySelector(s);
try { w.MINIMAP.frame(); } catch (e) { ok(false, 'minimap frame: ' + e.stack); }
ok(!!$('#mini.mm .mm-map') && !!$('#mini .mm-frame'), 'minimap built in the HUD with its map and frame');
ok($('#mini .mm-zone span').textContent === 'Saltlick', 'zone name shows Saltlick');
ok(w.window.GFX === undefined, 'GFX is not on window, as in the real page');
const fcs = w.getComputedStyle($('#mini .mm-frame')); ok(!/rgb\(0, 0, 0\)|#000/.test(fcs.backgroundColor) && fcs.backgroundColor !== 'black', 'the frame canvas has no background covering the map (' + fcs.backgroundColor + ')');
{ const px = $('#mini .mm-map')._c.getContext('2d').getImageData($('#mini .mm-map').width / 2 + 30, $('#mini .mm-map').width / 2 - 40, 1, 1).data; ok(px[3] === 255 && px[0] > 150 && px[1] > 110, 'the map disc is painted with the terrain image (' + px.slice(0, 3).join(',') + ')'); }
ok($('#mini .mm-clock').textContent === '9:36 am', 'the clock follows the game time, not a fixed noon (' + $('#mini .mm-clock').textContent + ')');
ok(/\d+:\d\d (am|pm)/.test($('#mini .mm-clock').textContent), 'clock shows the game time (' + $('#mini .mm-clock').textContent + ')');
ok($('#mini .mm-mail').style.display === 'none' && $('#mini .mm-eye').style.display === 'none', 'mail and finder buttons hidden when nothing waits');
// zoom buttons and wheel
const z0 = w.MINIMAP.state.z; $('#mini .mm-zin').click(); ok(w.MINIMAP.state.z === z0 + 1, 'the + button zooms in');
$('#mini .mm-zout').click(); $('#mini .mm-zout').click(); ok(w.MINIMAP.state.z === z0 - 1, 'the - button zooms out');
const wh = new w.WheelEvent('wheel', { deltaY: -100, bubbles: true, cancelable: true }); $('#mini .mm-map').dispatchEvent(wh); ok(w.MINIMAP.state.z === z0 && wh.defaultPrevented, 'the mouse wheel over the map zooms and does not scroll the page');
// tracking menu
$('#mini .mm-track').click(); const menu = $('#mini .mm-menu'); ok(menu.style.display === 'block' && menu.querySelectorAll('input').length === 7, 'tracking menu opens with 5 kinds plus rotate and 24-hour clock');
const boxes = menu.querySelectorAll('input'); boxes[0].checked = true; boxes[0].dispatchEvent(new w.Event('change'));
ok(w.MINIMAP.state.trk.vendor === 1 && $('#mini .mm-track').classList.contains('on'), 'ticking Vendors turns vendor tracking on and lights the button');
ok(JSON.parse(w.LS.get('sundown.minimap.v1')).trk.vendor === 1, 'tracking choice is saved');
w.document.body.dispatchEvent(new w.MouseEvent('mousedown', { bubbles: true })); ok(menu.style.display === 'none', 'clicking elsewhere closes the menu');
// real quest marks from the game scripts
w.C.me.q = {}; w.C.me.l = 1; const L = w.MINIMAP.collect();
ok(L.marks.some(m => m.ic === '!'), 'real quest marks: a new rider sees the sheriff\'s !');
ok(L.marks.some(m => m.ic === 'vendor'), 'with Vendors on, the Mercantile shows');
ok(!L.marks.some(m => m.ic === 'trainer'), 'trainers stay hidden (not ticked)');
// mail and finder
w.C.me.mailN = 2; w.C.me.lfg = 'deep'; w.MINIMAP.frame();
ok($('#mini .mm-mail').style.display === '' && $('#mini .mm-eye').style.display === '', 'unread mail and the Dungeon Finder queue show their buttons on the frame');
// tracker: click a quest to follow it
w.C.me.q = { coyotes: [2], spikes: [1] }; U.renderTracker();
const hs = w.document.querySelectorAll('#tracker h4'); ok(hs.length === 2 && hs[0].dataset.q, 'tracker titles carry their quest');
hs[1].dispatchEvent(new w.MouseEvent('click', { bubbles: true })); ok(w.MINIMAP.state.tq === hs[1].dataset.q, 'clicking a quest title follows it on the minimap');
ok(w.document.querySelectorAll('#tracker h4.mm-trk').length === 1, 'the followed quest is marked in the tracker');
// indoors name and interior plan
const B = w.WWW.FLOORS.zone.find(b => b.kind === 'store'); w.C.self = { x: B.cx, z: B.cz, ry: 0 }; w.MINIMAP.redraw(); w.MINIMAP.frame();
ok($('#mini .mm-zone span').textContent === 'Pettigrew Mercantile', 'inside the store the name shows ' + $('#mini .mm-zone span').textContent);
// hover tooltip over a marker
w.C.self = { x: 0, z: 96, ry: 0 }; w.MINIMAP.redraw(); w.MINIMAP.frame();
const hit = w.MINIMAP.hits().find(h => !h.area); let tipShown = '';
const prevTip = U.tip; U.tip = (h) => { tipShown = h || ''; };
const cvs = $('#mini .mm-map'); cvs.getBoundingClientRect = () => ({ left: 0, top: 0, width: 176, height: 176 });
cvs.dispatchEvent(new w.MouseEvent('mousemove', { clientX: hit.x, clientY: hit.y, bubbles: true })); U.tip = prevTip;
ok(/<b>/.test(tipShown), 'hovering a marker names it: ' + tipShown.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60));
// basin
w.C.me.map = 'basin'; w.C.self = { x: 0, z: 165, ry: 0 }; w.MINIMAP.frame(); ok($('#mini .mm-zone span').textContent === 'Cinder Gap', 'Brimstone Basin town name');
ok(!errors.length, 'no script errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
