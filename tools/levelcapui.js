// 0.66 the level cap to 60 in the page: fourteen talent rows, the new abilities icons, the Swift Mustang and the Hellfire Charger, Greater Charms and Flawless gems, Expert Charmwork and PvP brackets (jsdom).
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



// ---- 0.66 in the page ----
const html66 = fs.readFileSync(base + '/index.html', 'utf8');
ok(/shared\/levelcap\.js/.test(html66) && /js\/levelcap-ui\.js/.test(html66), 'the level cap to 60 loads with the page');
const me = w.C.me;
ok(D.MAXLVL === 60 && D.TALENT_LVLS.length === 14, 'the page knows the cap is 60, with fourteen talent rows');
// talents
me.cls = 'gunslinger'; me.l = 30; me.tal = [0, 1, 2, 0, 1, 2, 0, null, null, null, null, null, null, null];
U.toggle('talents', true); U.refresh('talents');
const tw = [...w.document.querySelectorAll('.win')].find(x => x.querySelector('.trow'));
ok(tw && tw.querySelectorAll('.trow').length === 14 && tw.querySelectorAll('.trow.locked').length === 5, 'the talent window has fourteen rows, five still locked at level 30');
ok(/2 points to spend/.test(tw.textContent) && /Silver Bullet deals 30% more damage/.test(tw.textContent) && /Level 60/.test(tw.textContent), 'it shows the points to spend and the new rows (' + tw.querySelector('.wb > div').textContent + ')');
ok(tw.classList.contains('talwin'), 'and scrolls');
sent.length = 0; tw.querySelectorAll('.trow')[7].querySelector('button').onclick(); ok(sent.some(m => m.c === 'talent' && m.row === 7 && m.pick === 0), 'picking a level 24 talent');
me.l = 60; me.tal = new Array(14).fill(0); U.refresh('talents'); ok(/Every talent row is open/.test(tw.textContent), 'at 60 every row is open');
me.l = 33; me.tal = new Array(9).fill(0).concat([null, null, null, null, null]); U.refresh('talents'); ok(/next talent comes at level 36/.test(tw.textContent), 'and between rows it says when the next comes');
// the new abilities have pictures
ok(D.NEW_ABILITIES_66.every(id => /ico/.test(D.ABILITIES[id].icon)), 'all 24 new abilities have their own icons');
ok(/a_w_anvil/.test(w.ICONS.talentKey(D.TALENTS.warden[7][1])) || w.ICONS.talentKey(D.TALENTS.warden[7][1]) === 'a_w_anvil', 'a talent that changes a new ability shows its icon');
// the XP bar at 60
// the Livery
me.mounts = ['horse']; me.$ = 60000; me.l = 40;
w.EXTRA_EVENTS.dlg && w.EXTRA_EVENTS.dlg({ id: 91, ty: 'juniper' }); U.toggle('dlg', true); U.refresh('dlg');
const rows = $$('.rec').filter(r => /Mustang|Charger/.test(r.textContent));
ok(rows.length === 2 && /level 40/.test(rows[0].textContent) && /level 60/.test(rows[1].textContent) && /ico/.test(rows[0].innerHTML), 'the Livery sells the Swift Mustang and the Hellfire Charger, with their pictures');
ok(!rows[0].querySelector('button').disabled && rows[1].querySelector('button').disabled, 'a level 40 rider can buy the Mustang but not yet the Charger');
ok(w.ICONS.auraKey('m_charger', 'mount') === 'i_charger' && w.ICONS.auraKey('m_stallion', 'mount') === 'i_stallion', 'riding shows the right horse on the buff bar');
// charms and gems
ok(/of level 30 or higher/.test(U.itemTip(D.charmItem('ch2_chest'))) && /\+10 Grit/.test(U.itemTip(D.charmItem('ch2_chest'))), 'a Greater Charm says which gear it takes');
ok(w.ICONS.itemKey(D.gemItem('g2_turq')) === 'i_gem_g_turq' && /Fits any socket/.test(U.itemTip(D.gemItem('g3_bgun'))), 'Flawless and Perfect gems have their stone\'s picture and a tooltip');
// Expert Charmwork
me.prof = { charmwork: 100, lapidary: 10 }; me.caps = { charmwork: 100 }; me.expert = {};
U.toggle('craft', true); U.refresh('craft');
const cw = [...w.document.querySelectorAll('.win')].find(x => /Charmwork/.test(x.textContent) && x.querySelector('.profhead'));
const cb = cw && [...cw.querySelectorAll('button')].find(b => /Charmwork/.test(b.textContent)); if (cb) cb.onclick();
const cw2 = [...w.document.querySelectorAll('.win')].find(x => x.querySelector('.profhead'));
ok(cw2 && /teacher in any capital/.test(cw2.textContent), 'Charmwork says to train Expert with its teacher in a capital (' + (cw2 && cw2.querySelector('.profhead').textContent.slice(0, 120)) + ')');
// the bracket in the Flats window
me.l = 44; U.toggle('pvp', true); U.refresh('pvp');
const pv = [...w.document.querySelectorAll('.win')].find(x => x.querySelector('.bgbracket'));
ok(pv && /levels 40 to 49/.test(pv.querySelector('.bgbracket').textContent) && pv.querySelectorAll('.bgbracket').length === 1, 'the Flats window says you ride against levels 40 to 49');
U.refresh('pvp'); ok(pv.querySelectorAll('.bgbracket').length === 1, 'once');
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
