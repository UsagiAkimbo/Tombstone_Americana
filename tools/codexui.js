// 0.60 the Item Codex (X): every item in the game, filtered, searched and shown with its tooltip.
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



const C0 = D.CATALOG;
ok(C0.gear === 415140 && D.CATALOG_BASES === 187 && C0.variants.length === 37 && C0.levels === 60, 'the catalog: ' + D.CATALOG_BASES + ' bases x ' + C0.levels + ' levels x ' + C0.variants.length + ' qualities and suffixes = ' + C0.gear.toLocaleString() + ' pieces of gear');
const gen = D.generalItems();
ok(gen.length > 1500 && C0.gear + gen.length > 116000, 'with ' + gen.length + ' general items that is ' + (C0.gear + gen.length).toLocaleString() + ' items, more than WoW\'s 116,000');
const html3 = fs.readFileSync(base + '/index.html', 'utf8');
ok(/codex-ui\.js/.test(html3) && w.eval('KB').key('codex') === 'x', 'the codex loads with the page and opens on X');
U.toggle('codex', true);
const cw = $('.codexwin');
ok(cw && /415,140/.test(cw.textContent), 'the codex window opens with the gear tab');
const rows = () => $$('.codexwin .cxrow');
ok(rows().length === 40 && /415,140 found/.test($('.codexwin .cxpage').textContent), 'it lists the first 40 of all 415,140');
const sels = () => $$('.codexwin .cxsel');
const pick = (i, v) => { const s = sels()[i]; s.value = String(v); s.onchange(); };
pick(0, 'back'); ok(rows().length && rows().every(r => /Duster|Greatcoat|Coat|Cloak|Serape|Poncho|Slicker/.test(r.textContent)), 'filtering by slot shows dusters (' + $('.codexwin .cxpage').textContent.trim() + '; ' + rows()[0].textContent + ')');
pick(2, 3); pick(3, 20); pick(4, 20);
ok(rows().length > 0 && rows().every(r => r.querySelector('.cxn.q4') && /Lv 20/.test(r.textContent)), 'epic dusters of level 20 only');
const st = U.codexState; const t0 = Date.now(); st.slot = ''; st.q = -1; st.lo = 1; st.hi = 20; st.text = 'stetson'; U.refresh('codex');
const ms = Date.now() - t0;
ok(rows().length > 0 && rows().every(r => /stetson/i.test(r.textContent)), 'searching "stetson" finds stetsons (' + $('.codexwin .cxpage').textContent.trim() + ', first search ' + ms + ' ms)');
rows()[0].onmouseenter({ clientX: 10, clientY: 10 });
const tipEl = [...w.document.querySelectorAll('div')].find(e => /tip/.test(e.id + ' ' + e.className) && /Stetson/i.test(e.innerHTML));
ok(!!tipEl, 'hovering an item shows its tooltip');
$('.codexwin .tabs button:nth-child(2)').onclick();
st.text = ''; U.refresh('codex');
ok(/(1,[7-9]\d\d|2,[0-6]\d\d) found/.test($('.codexwin .cxpage').textContent), 'the general tab lists every general item (' + $('.codexwin .cxpage').textContent.trim() + ')');
const gs = sels()[0]; gs.value = 'Named Loot'; gs.onchange();
ok(rows().length > 0 && rows().every(r => /Named Loot/.test(r.textContent)), 'filtering general items by kind');
gs.value = 'Bandanas'; sels()[0].value = 'Bandanas'; sels()[0].onchange();
ok(rows().length === 40 && /10[3-9] found/.test($('.codexwin .cxpage').textContent), 'the bandanas have their own list (' + $('.codexwin .cxpage').textContent.trim() + ')');
const it = D.makeItem(D.rng(5), 14, 2, 'back', 'gunslinger');
ok(it.cid != null && D.catalogItem(it.cid).n === it.n, 'a dropped item is its catalog entry: ' + it.n + ' (#' + it.cid + ')');
ok(!errors.length, 'no script errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS');
process.exit(failed ? 1 : 0);
