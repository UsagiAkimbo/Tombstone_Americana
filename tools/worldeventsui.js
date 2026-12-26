// 0.65 the calendar, holiday hosts and decorations, the Carnival, the Bullring and the Hourglass in the page (jsdom).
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



// ---- 0.65 in the page ----
const html65 = fs.readFileSync(base + '/index.html', 'utf8');
ok(/shared\/worldevents\.js/.test(html65) && /js\/worldevents-ui\.js/.test(html65), 'the Bullring, the calendar and the world events load with the page');
const me = w.C.me;
D.CAL_NOW = Date.UTC(2026, 11, 23, 19);
me.hol = ['xmas']; me.carn = null; me.wb = 3000; me.wbuf = [['fortune', 'Fortune: The Star', 1800]]; me.am = 140; me.ar = { 2: 1532, 3: 1500, 5: 1500 }; me.arN = 4; me.arW = 3; me.l = 20;
// the calendar
U.toggle('calendar', true);
const cw = [...w.document.querySelectorAll('.win')].find(x => x.classList.contains('calwin'));
ok(cw && /December 2026/.test(cw.textContent) && cw.querySelectorAll('.calday.today').length === 1 && /23/.test(cw.querySelector('.calday.today').textContent), 'the calendar (comma key) opens on this month with today marked');
ok(/Christmas on the Frontier/.test(cw.querySelector('.calday.today').textContent) && /Christmas Cheer/.test(cw.textContent) && /Brood-Mother rises again/.test(cw.textContent) && /Fortune: The Star/.test(cw.textContent), 'it shows the holiday, its bonus, when the Brood-Mother rises and your lasting bonuses');
cw.querySelector('.calhead button:last-child').onclick();
ok(/January 2027/.test(cw.textContent) && /Carnival/.test(cw.textContent), 'the next month shows the Midnight Carnival');
ok(w.eval('UI').keyWin[','] === 'calendar', 'the comma key opens it');
// holiday host, fortune teller and Arena Master
const hostTy = 'hol_xmas_phoenix';
w.EXTRA_EVENTS.dlg && w.EXTRA_EVENTS.dlg({ id: 81, ty: hostTy }); U.toggle('dlg', true); U.refresh('dlg');
const gb = $$('button').find(b => /Take today's gift/.test(b.textContent));
sent.length = 0; gb && gb.onclick(); ok(gb && sent.some(m => m.c === 'holGift'), 'the Christmas Host gives today\'s gift');
w.EXTRA_EVENTS.dlg && w.EXTRA_EVENTS.dlg({ id: 82, ty: 'carn_phoenix' }); U.toggle('dlg', true); U.refresh('dlg');
const fb = $$('button').find(b => /Cross her palm/.test(b.textContent));
sent.length = 0; fb && fb.onclick(); ok(fb && sent.some(m => m.c === 'fortune'), 'Madame Zora reads a fortune for a dime');
w.EXTRA_EVENTS.dlg && w.EXTRA_EVENTS.dlg({ id: 83, ty: 'arena_phoenix' }); U.toggle('dlg', true); U.refresh('dlg');
const arows = [...w.document.querySelectorAll('.arbox .menarow')];
ok(arows.length === D.ARENA_GOODS.length && /Arena Marks: 140/.test(w.document.querySelector('.arbox').textContent) && /rating 1700/.test(arows[4].textContent), 'the Arena Master lists the goods, what each costs and the rating each needs');
sent.length = 0; arows[0].querySelector('button').onclick(); ok(sent.some(m => m.c === 'arenaBuy' && m.i === 0), 'and sells them');
// the Bullring in the Flats window
U.toggle('pvp', true); U.refresh('pvp');
const pv = [...w.document.querySelectorAll('.win')].find(x => x.querySelector('.arenabox'));
ok(pv && /The Bullring/.test(pv.textContent) && /2 a side: 1532/.test(pv.textContent) && /Gallows|Flats|holdings/i.test(pv.textContent), 'the Flats window (J) now has the Bullring under it, with your rating for each size');
const qb = [...pv.querySelectorAll('.arbtns button')]; sent.length = 0; qb[1].onclick();
ok(qb.length === 3 && sent.some(m => m.c === 'arenaQueue' && m.size === 3), 'with a button for two, three and five a side');
U.refresh('pvp'); ok(pv.querySelectorAll('.arenabox').length === 1, 'and it is drawn once');
// in the ring
if (!G.scene) G.scene = new T.Scene();
me.map = 'zone'; me.inst = 7001; me.arena = { team: 0, size: 2, on: 0, t: 75, done: 0, win: -1, up: [2, 1], board: [] };
U.arenaHud(); U.eventProps();
const hud = w.document.getElementById('arenahud');
ok(hud && hud.style.display === 'block' && /East Gate: 2 standing/.test(hud.textContent) && /West Gate: 1 standing/.test(hud.textContent) && /1:15/.test(hud.textContent), 'in the ring a bar shows who is still standing and the time');
ok(U.eventPropKeys().includes('ring'), 'and the Bullring\'s walls go up around it');
me.arena = null; me.inst = 0; U.eventProps(); ok(!U.eventPropKeys().includes('ring'), 'they come down when the match is over');
// holiday decorations
me.map = 'phoenix'; me.hol = ['xmas']; me.carn = 'phoenix'; U.eventProps();
ok(U.eventPropKeys().includes('hol_xmas_phoenix') && U.eventPropKeys().includes('carn'), 'in a capital the Christmas tree stands by the host, and the Carnival\'s tent when it\'s in town');
me.hol = ['july4']; me.carn = null; U.eventProps(); ok(U.eventPropKeys().includes('hol_july4_phoenix') && !U.eventPropKeys().includes('hol_xmas_phoenix') && !U.eventPropKeys().includes('carn'), 'and bunting for the Fourth, when Christmas is over');
// the Hourglass
const hg = { k: 'quest', id: 'hourglass', n: 'The Brood-Mother\'s Hourglass', c: 1, v: 0 };
ok(/Hero's Welcome/.test(U.itemTip(hg)) && /ico|⧗/.test(U.itemIcon(hg)), 'the Hourglass has its tooltip and icon');
me.bags = [hg]; U.toggle('bags', true); U.refresh('bags');
const bw = [...w.document.querySelectorAll('.win')].find(x => x.querySelector('.bagslots'));
sent.length = 0; bw.querySelector('.grid .cell').onclick(); ok(sent.some(m => m.c === 'raiseHourglass' && m.i === 0), 'clicking it raises it');
ok(Object.keys(D.HOLIDAYS).every(id => U.AURA['wb_hol_' + id]) && U.AURA.wb_hero && U.AURA.wb_fortune, 'every lasting bonus has a name on the buff bar');
if (process.env.EVDUMP) {
// dump the 0.65 props as OBJ with vertex colours (for a Blender look)
const out = process.env.EVDUMP; const fs2 = require('fs');
const T3 = w.THREE;
for (const [name, fn] of Object.entries(U._eventBuild)) {
  const g = fn(); g.updateMatrixWorld(true);
  const V = [], F = []; let off = 1;
  const add = (geo, mat, col) => { const p = geo.attributes.position, idx = geo.index; const v = new T3.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(mat); V.push(`v ${v.x.toFixed(3)} ${v.y.toFixed(3)} ${v.z.toFixed(3)} ${col.r.toFixed(3)} ${col.g.toFixed(3)} ${col.b.toFixed(3)}`); }
    const n = idx ? idx.count : p.count; for (let i = 0; i < n; i += 3) { const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i + 1) : i + 1, c = idx ? idx.getX(i + 2) : i + 2; F.push(`f ${a + off} ${b + off} ${c + off}`); } off += p.count; };
  g.traverse(o => { if (!o.isMesh) return; const base = o.material.color.clone();
    if (o.isInstancedMesh) { const m = new T3.Matrix4(), c = new T3.Color(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); m.premultiply(o.matrixWorld); if (o.instanceColor) o.getColorAt(i, c); else c.copy(base); add(o.geometry, m, o.instanceColor ? c : base); } }
    else add(o.geometry, o.matrixWorld, base); });
  fs2.writeFileSync(out + '/' + name + '.obj', V.join('\n') + '\n' + F.join('\n') + '\n');
}
console.log('dumped', Object.keys(U._eventBuild).join(','));
}
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
