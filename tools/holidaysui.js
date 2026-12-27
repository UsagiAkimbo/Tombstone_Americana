// 0.71 holiday packs in the page (jsdom): decor stands round each capital's holiday host and by every inn as one
// InstancedMesh per piece (solid pieces flat-shaded, "_glow" parts unlit), comes down when the holiday ends or the rider
// leaves the map, and stays light (draw calls and triangles counted); creatures wear the costume D.costumeOf picks, on the
// head bone of a person, the head joint of an animal (also after a waiting animal swaps in) or floating over a ghost.
// The real Blender meshes come from each pack's decor.js and costumes.js; this test makes stand-in meshes for every name
// the packs use, and also checks that a name with no mesh is skipped.
const base = process.argv[2];
const fs = require('fs');
const { JSDOM } = require('jsdom');
const { createCanvas } = require('@napi-rs/canvas');
const html = fs.readFileSync(base + '/index.html', 'utf8').replace(/<script[^>]*><\/script>/g, '');
const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.test/' });
const w = dom.window;
w.HTMLCanvasElement.prototype.getContext = function (t) { if (t !== '2d') return null; if (!this._c) { this._c = createCanvas(this.width || 300, this.height || 150); } if (this._c.width !== this.width || this._c.height !== this.height) { this._c.width = this.width; this._c.height = this.height; } const cx = this._c.getContext('2d'); if (!cx._wrapped) { const di = cx.drawImage.bind(cx); cx.drawImage = (im, ...a) => di(im && im._c ? im._c : im, ...a); const cp = cx.createPattern.bind(cx); cx.createPattern = (im, r) => cp(im && im._c ? im._c : im, r); cx._wrapped = 1; } return cx; };
w.HTMLCanvasElement.prototype.toDataURL = function () { return this._c ? this._c.toDataURL() : 'data:,'; };
const errors = []; w.addEventListener('error', (e) => errors.push((e.filename || '') + ': ' + e.message));
const run = (f) => { const sc = w.document.createElement('script'); sc.textContent = fs.readFileSync(base + '/' + f, 'utf8') + '\n//# sourceURL=' + f; w.document.body.appendChild(sc); };
const order = [...fs.readFileSync(base + '/index.html', 'utf8').matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
const LIST = require(base + '/holidays/packs.js');
for (const f of order) {
  if (/town-gfx\.js$|main\.js$/.test(f)) continue;
  if (/\/gfx\.js$/.test(f)) { const src = fs.readFileSync(base + '/js/gfx.js', 'utf8'); const a = src.indexOf('class Builder {'), b = src.indexOf('G.Builder = Builder;'); const sc = w.document.createElement('script'); sc.textContent = "const GFX = (() => { const T = THREE; " + src.slice(a, b) + " const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#c8a070'; x.fillRect(0, 0, 64, 64); const scene = new T.Group(); const G = { Builder, scene, zone: new T.Group(), basin: new T.Group(), makeModel: () => new T.Group(), TEXSETS: {}, mapImgs: { zone: c, basin: c }, mapImg: c, dayT: 0.4, mapRev: 0, vegMeshes: [], townLights: [], glowMat: new T.MeshLambertMaterial({ vertexColors: true }), map: 'zone' }; G.windMatFor = (col) => new T.MeshLambertMaterial({ color: col }); " + 'const animWolf = () => {}; ' + src.slice(src.indexOf('G.animate = function'), src.indexOf('// ================= effects')) + "return G; })();"; w.document.body.appendChild(sc); continue; }
  if (f === 'holidays/packs.js') {   // what its document.write does in a real page: each pack's shared files (the meshes come below)
    run(f);
    for (const id of LIST) for (const p of ['pack', 'quests']) if (fs.existsSync(base + '/holidays/' + id + '/' + p + '.js')) run('holidays/' + id + '/' + p + '.js');
    continue;
  }
  if (f === 'js/holidays-ui.js') continue;   // after the stand-in meshes
  run(f);
}
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const D = w.eval('WWD'), U = w.eval('UI'), G = w.eval('GFX'), T = w.eval('THREE');
// stand-in meshes for every name the packs use (a box sized like the real piece would be), plus a glow part for some
const names = new Set(); const cos = new Set();
for (const id of LIST) { const P = D.HOLIDAY_PACKS[id]; for (const d of [...(P.decor.capital || []), ...(P.decor.town || [])]) names.add(d.m); for (const b in P.costumes.pieces) for (const n of P.costumes.pieces[b]) cos.add(n); }
const MISSING = 'xmas_poinsettia';   // left out on purpose: the page must skip it
const pack = (sx, sy, sz, y0) => {   // a box as the packer stores it: 8 corners, 12 triangles
  const P = [], I = [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3, 3, 7, 4, 3, 4, 0];
  for (const [x, z] of [[0, 0], [1, 0], [1, 1], [0, 1]]) P.push(x, 0, z); for (const [x, z] of [[0, 0], [1, 0], [1, 1], [0, 1]]) P.push(x, 1, z);
  const q = new Uint16Array(P.map(v => v * 65535)), c = new Uint8Array(24).fill(180), b64 = (a) => Buffer.from(a.buffer).toString('base64');
  return { mn: [-sx / 2, y0 || 0, -sz / 2], mx: [sx / 2, (y0 || 0) + sy, sz / 2], pos: b64(q), col: b64(c), idx: b64(new Uint16Array(I)), tris: 12 };
};
const HM = w.HOLIDAY_MODELS = {};
for (const n of names) if (n !== MISSING) { HM[n] = pack(/tree_big|bandstand|deadtree|fountain/.test(n) ? 4 : /arch/.test(n) ? 8 : 1.2, /tree_big|deadtree/.test(n) ? 7 : 2, 1.2); if (/tree|lantern|pumpkins|cauldron/.test(n)) HM[n + '_glow'] = pack(0.6, 0.6, 0.6, 1); }
for (const n of cos) HM[n] = pack(0.9, 0.6, 0.9, 0.3);
run('js/holidays-ui.js');
ok(!errors.length, 'all interface scripts load' + (errors.length ? ': ' + errors.join(' | ') : ''));
ok(/holidays\/packs\.js/.test(fs.readFileSync(base + '/index.html', 'utf8')) && /js\/holidays-ui\.js/.test(fs.readFileSync(base + '/index.html', 'utf8')) && D.HOLIDAY_PACK_ORDER.join() === LIST.join(), 'the page loads the holiday list, every pack (' + LIST.join(', ') + ') and the holiday layer');
ok(U.AURA.wb_hol_valentine && /Sweetheart/.test(U.AURA.wb_hol_valentine[0]), 'the new holiday\'s bonus has a name on the buff bar');
const sent = [];
w.eval('var C = window.C'); w.C = { ents: new Map(), you: 1, send: (m) => sent.push(m), me: { id: 1, cls: 'gunslinger', n: 'Tester', l: 20, map: 'phoenix', inst: 0, hol: ['xmas'], q: {}, qd: {} } };
if (!G.scene) G.scene = new T.Scene();
const me = w.C.me;
// ---- decor ----
D.CAL_NOW = Date.UTC(2026, 11, 23, 19);
U.holidayDecor();
let info = U.holidayDecorInfo();
const P = D.HOLIDAY_PACKS.xmas, wantPieces = new Set(P.decor.capital.map(d => d.m).filter(n => n !== MISSING));
const solid = info ? info.pieces.filter(p => !/_glow$/.test(p[0])) : [], glow = info ? info.pieces.filter(p => /_glow$/.test(p[0])) : [];
ok(info && info.map === 'phoenix' && solid.length === wantPieces.size && solid.every(p => wantPieces.has(p[0])), 'on Dec 23 Phoenix gets its Christmas decor: one instanced mesh for each piece (' + solid.map(p => p[0].replace('xmas_', '') + '×' + p[1]).join(', ') + ')');
ok(info && !info.pieces.some(p => p[0] === MISSING), 'a piece with no mesh yet is skipped');
ok(glow.length && glow.every(p => p[2] === 'MeshBasicMaterial') && solid.every(p => p[2] === 'MeshLambertMaterial'), 'glow parts (' + glow.map(p => p[0].replace('xmas_', '')).join(', ') + ') are drawn unlit, the rest flat-shaded');
const big = solid.find(p => p[0] === 'xmas_tree_big'); ok(big && big[1] === 1, 'one big tree by the host');
const tree = G.scene.children.find(c => c.userData && c.userData.holiday).children.find(c => c.userData.piece === 'xmas_tree_big');
const N = D.HOLIDAY_NPC.hol_xmas_phoenix, mt = new T.Matrix4(); tree.getMatrixAt(0, mt); const tp = new T.Vector3().setFromMatrixPosition(mt);
ok(Math.hypot(tp.x - N.x, tp.z - N.z) < 9, 'the big tree stands by the Christmas Host (' + Math.hypot(tp.x - N.x, tp.z - N.z).toFixed(1) + ' yards)');
const Wd = w.WWW; let inWall = 0, spots = 0;
for (const im of G.scene.children.find(c => c.userData && c.userData.holiday).children) for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, mt); const v = new T.Vector3().setFromMatrixPosition(mt); spots++; if (Wd.blocked(v.x, v.z, 0.3, 'phoenix')) inWall++; }
ok(inWall <= Math.ceil(spots * 0.1), 'pieces stand on open ground, not in walls (' + inWall + ' of ' + spots + ' crowded)');
ok(info.calls <= 2 * names.size && info.calls <= 24, 'a capital\'s whole display is ' + info.calls + ' draw calls');
const again = U.holidayLayout('phoenix', P); ok(JSON.stringify(again) === JSON.stringify(U.holidayLayout('phoenix', P)), 'it stands in the same places every time');
// a town with an inn
const inns = Object.keys(D.INNS).filter(id => D.INNS[id].map === 'zone');
me.map = 'zone'; U.holidayDecor(); info = U.holidayDecorInfo();
ok(info && info.map === 'zone' && info.pieces.some(p => p[0] === 'xmas_tree_small') && !G.scene.children.some(c => c.userData && c.userData.holiday && c.userData.map === 'phoenix'), 'leaving Phoenix takes its decor down; the Reach gets a small tree and lanterns at each of its ' + inns.length + ' inns');
const smallN = info.pieces.find(p => p[0] === 'xmas_tree_small'); ok(smallN && smallN[1] === inns.length, 'one small tree per inn');
me.inst = 5; U.holidayDecor(); ok(!U.holidayDecorInfo(), 'none inside a dungeon'); me.inst = 0;
D.CAL_NOW = Date.UTC(2027, 6, 3, 19); me.map = 'phoenix'; U.holidayDecor(); info = U.holidayDecorInfo();
ok(info && info.pieces.every(p => p[0].startsWith('july4_')) && G.scene.children.filter(c => c.userData && c.userData.holiday).length === 1, 'come July the Christmas decor is gone and the Fourth\'s is up');
D.CAL_NOW = Date.UTC(2027, 7, 10, 19); U.holidayDecor(); ok(!U.holidayDecorInfo() && !G.scene.children.some(c => c.userData && c.userData.holiday), 'on an ordinary day there is none');
// every pack builds in a capital, within the triangle budget (with the stand-ins, so counting draw calls)
for (const id of LIST) {
  const days = { xmas: [2026, 11, 23], valentine: [2027, 1, 14], july4: [2027, 6, 4], hallows: [2026, 9, 31] }[id];
  D.CAL_NOW = Date.UTC(days[0], days[1], days[2], 19); U.holidayDecor(); const inf = U.holidayDecorInfo();
  ok(inf && inf.pieces.length >= 6, id + ' decor stands in Phoenix (' + (inf ? inf.pieces.length : 0) + ' instanced meshes)');
}
// the old hand-built props stay for holidays without a pack, and step aside for ones with a pack
me.hol = ['xmas', 'muertos']; D.CAL_NOW = Date.UTC(2026, 11, 23, 19); U.eventProps && U.eventProps();
const keys = U.eventPropKeys ? U.eventPropKeys() : [];
ok(!keys.includes('hol_xmas_phoenix') && keys.includes('hol_muertos_phoenix'), 'the old hand-made Christmas tree steps aside for the pack; holidays without a pack keep theirs');
me.hol = [];
// ---- costumes ----
D.CAL_NOW = Date.UTC(2026, 11, 23, 19);
run('js/human/gear.js'); run('js/human/human_m.js'); run('js/human/human_f.js');
const MOBS = D.MOBS;
const humBoss = Object.keys(MOBS).find(t => MOBS[t].model === 'human' && MOBS[t].boss && !MOBS[t].headless);
// (this test's stand-in gfx.js has no box people to fall back to, so the Blender person is built directly and dressed the
// way the GFX.makeModel wrapper dresses it; the wrapper itself is checked with the animals and the ghost below)
const want = D.costumeOf({ i: 11, ty: humBoss });
const hm = G.humanModel(MOBS[humBoss], { k: 'm', ty: humBoss, i: 11, n: MOBS[humBoss].n }); if (hm) G.holidayDress(hm, want);
const piece = (m) => { let p = null; m.traverse(o => { if (!p && o !== m && o.userData && o.userData.costume) p = o; }); return p; };
const pc = hm && piece(hm);
ok(/G\.makeModel = function \(info\)[\s\S]*D\.costumeOf\(info\)[\s\S]*dress\(m, c\)/.test(fs.readFileSync(base + '/js/holidays-ui.js', 'utf8')), 'the last GFX.makeModel wrapper dresses every creature D.costumeOf picks');
ok(pc && pc.userData.costume === want.piece && pc.parent === hm.userData.human.bones.head, 'a boss person wears ' + want.piece + ' on the head bone');
hm.updateMatrixWorld(true); const hp = new T.Vector3().setFromMatrixPosition(pc.matrixWorld).applyMatrix4(new T.Matrix4().copy(hm.matrixWorld).invert());
const hq = new T.Quaternion(); pc.getWorldQuaternion(hq); const up = new T.Vector3(0, 1, 0).applyQuaternion(hq).applyQuaternion(hm.getWorldQuaternion(new T.Quaternion()).invert());
ok(hp.y > 1.6 && hp.y < 2.4 && up.y > 0.97, 'it sits at head height (' + hp.y.toFixed(2) + ') and upright');
const bh = hm.userData.human.bones.head, q0 = bh.quaternion.clone(); bh.rotation.x += 0.6; hm.updateMatrixWorld(true);
const hp2 = new T.Vector3().setFromMatrixPosition(pc.matrixWorld); bh.quaternion.copy(q0); hm.updateMatrixWorld(true);
const moved = hp2.distanceTo(new T.Vector3().setFromMatrixPosition(pc.matrixWorld)); ok(moved > 0.02 && pc.parent === bh, 'it moves with the head (' + moved.toFixed(2) + ' when the head nods)');
// a beast: before its file it is a stand-in with no costume; after main.js swaps it in, the animal wears one
const wolfBoss = Object.keys(MOBS).find(t => MOBS[t].model === 'wolf' && MOBS[t].boss && (MOBS[t].beast || 'wolf') === 'wolf' && !MOBS[t].giant) || Object.keys(MOBS).find(t => MOBS[t].model === 'wolf' && MOBS[t].boss);
const st0 = G.makeModel({ k: 'm', ty: wolfBoss, i: 12, sc: MOBS[wolfBoss].scale });
ok(st0.userData.beastWait && !piece(st0), 'a creature still waiting for its Blender body has no costume yet');
const sp = st0.userData.beastWait; run('js/beasts/' + sp + '.js');
const bm = G.makeModel({ k: 'm', ty: wolfBoss, i: 12, sc: MOBS[wolfBoss].scale }), bp = piece(bm), bw = D.costumeOf({ i: 12, ty: wolfBoss });
ok(bp && bp.userData.costume === bw.piece && bp.parent && bp.parent.name === 'head', 'once it swaps in, the ' + sp + ' wears ' + bw.piece + ' on its head joint');
bm.updateMatrixWorld(true); const bq = new T.Quaternion(); bp.getWorldQuaternion(bq); const bup = new T.Vector3(0, 1, 0).applyQuaternion(bq).applyQuaternion(bm.getWorldQuaternion(new T.Quaternion()).invert());
const bpos = new T.Vector3().setFromMatrixPosition(bp.matrixWorld), bb = new T.Box3().setFromObject(bm);
ok(bup.y > 0.97 && bpos.y > bb.min.y + (bb.max.y - bb.min.y) * 0.4, 'upright and up on the head (' + bpos.y.toFixed(2) + ' of ' + bb.max.y.toFixed(2) + ')');
// a ghost
const gh = Object.keys(MOBS).find(t => MOBS[t].model === 'wraith' && MOBS[t].boss);
const gm = G.makeModel({ k: 'm', ty: gh, i: 13, sc: MOBS[gh].scale }), gp = gm && piece(gm);
ok(gp && (gp.parent === gm || gp.parent === gm.userData.body) && D.HOLIDAY_PACKS.xmas.costumes.pieces.float.includes(gp.userData.costume), 'a ghost\'s piece floats on top of it (' + (gp && gp.userData.costume) + ')');
// ordinary creatures by chance; none out of season; none for riders and townsfolk
let dressed = 0; const ord = Object.keys(MOBS).filter(t => MOBS[t].model === 'wraith' && !MOBS[t].boss && !MOBS[t].elite && !MOBS[t].rare && !MOBS[t].named && !MOBS[t].critter).slice(0, 30);
for (let i = 0; i < 120; i++) { const m = G.makeModel({ k: 'm', ty: ord[i % ord.length], i: 400 + i }); if (m && piece(m)) dressed++; }
ok(dressed > 15 && dressed < 45, 'about a quarter of ordinary haints dress up (' + dressed + ' of 120)');
const pl = G.makeModel({ k: 'p', ty: 'gunslinger', i: 2, n: 'Rider' }); ok(!pl || !piece(pl), 'riders don\'t get costumes');
D.CAL_NOW = Date.UTC(2027, 7, 10, 19); const off = G.makeModel({ k: 'm', ty: wolfBoss, i: 12, sc: MOBS[wolfBoss].scale }); ok(off && !piece(off), 'out of season nobody is dressed up');
D.CAL_NOW = Date.UTC(2026, 9, 31, 19); const hw = G.makeModel({ k: 'm', ty: wolfBoss, i: 12, sc: MOBS[wolfBoss].scale }); ok(hw && piece(hw) && /^hallows_/.test(piece(hw).userData.costume), 'on Halloween the boss wears a Halloween piece (' + (hw && piece(hw) && piece(hw).userData.costume) + ')');
// a missing costume mesh is skipped
delete HM[want.piece]; D.CAL_NOW = Date.UTC(2026, 11, 23, 19);
w.eval('GFX.holidayGeo')('__nothing'); const fl = D.HOLIDAY_PACKS.xmas.costumes.pieces.float; D.HOLIDAY_PACKS.xmas.costumes.pieces.float = ['xmas_nomeshyet'];
const nm = G.makeModel({ k: 'm', ty: gh, i: 13, sc: MOBS[gh].scale }); D.HOLIDAY_PACKS.xmas.costumes.pieces.float = fl;
ok(nm && !piece(nm), 'no mesh, no costume');
ok(nm && !errors.length, 'a costume with no mesh yet is skipped without trouble');
// what a holiday quest pays is shown for this rider
const tq = D.addHolidayQuests('xmas', [{ id: 'xmas_uitest', n: 'Test', text: 't', done: 'd', obj: [{ k: 'holkill', n: 1, d: 'x' }] }])[0];
me.l = 10; const x10 = D.QUESTS[tq].xp; me.l = 40; const x40 = D.QUESTS[tq].xp;
ok(x40 > x10 * 3, 'a holiday quest\'s reward in the quest window is for the rider\'s own level (' + x10 + ' XP at 10, ' + x40 + ' at 40)');
phase2();


// ================= with the real Blender meshes and the real creature builders =================
// A second page with the real js/gfx.js (people, ghosts and the older shapes), every beast file, the Blender people, and
// each pack's real decor.js and costumes.js: every piece of every pack stands in a capital and a small town within the
// frame budget; costumes sit where they should on people, animals of all shapes, birds, spiders, ghosts and wisps, cost
// one draw call each and share their geometry and material; a new day or the end of a holiday re-dresses creatures once.
// a page with the real gfx.js, every beast, the Blender people and the packs in `list` (each file loaded if `keep` says so
// and it exists: what the browser gets when holidays/packs.js writes its script tags, a missing file being a 404)
function realPage(list, keep) {
  const dom2 = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.test/' });
  const w2 = dom2.window;
  w2.HTMLCanvasElement.prototype.getContext = w.HTMLCanvasElement.prototype.getContext; w2.HTMLCanvasElement.prototype.toDataURL = w.HTMLCanvasElement.prototype.toDataURL;
  const err2 = []; w2.addEventListener('error', (e) => err2.push((e.filename || '') + ': ' + e.message));
  const run2 = (f) => { const sc = w2.document.createElement('script'); sc.textContent = fs.readFileSync(base + '/' + f, 'utf8') + '\n//# sourceURL=' + f; w2.document.body.appendChild(sc); };
  w2.eval('window.GFX_NOPRELOAD = 1');
  const have = {};
  for (const f of order) {
    if (/town-gfx\.js$|main\.js$/.test(f)) continue;
    if (f === 'holidays/packs.js') { run2(f); for (const id of list) for (const p of ['pack', 'quests', 'decor', 'costumes']) { const ex = fs.existsSync(base + '/holidays/' + id + '/' + p + '.js') && keep(id, p); have[id + '/' + p] = ex; if (ex) run2('holidays/' + id + '/' + p + '.js'); } continue; }
    run2(f);
  }
  run2('js/human/gear.js'); run2('js/human/human_m.js'); run2('js/human/human_f.js');
  for (const f of fs.readdirSync(base + '/js/beasts')) run2('js/beasts/' + f);
  return { w2, err2, have, run2 };
}
function phase2() {
  console.log('--- real meshes ---');
  const { w2, err2, have } = realPage(LIST, () => true);
  ok(!err2.length, 'the page loads with the real gfx.js, every beast and every pack\'s Blender meshes' + (err2.length ? ': ' + err2.slice(0, 3).join(' | ') : ''));
  const D = w2.eval('WWD'), U = w2.eval('UI'), G = w2.eval('GFX'), T = w2.eval('THREE'), HM = w2.HOLIDAY_MODELS || {}, MOBS = D.MOBS;
  w2.eval('var C = window.C'); w2.C = { ents: new Map(), you: 1, send: () => {}, me: { id: 1, cls: 'gunslinger', n: 'Tester', l: 20, map: 'phoenix', inst: 0, hol: [], q: {}, qd: {} } };
  if (!G.scene) G.scene = new T.Scene();
  const me = w2.C.me;
  ok(LIST.every(id => have[id + '/decor'] && have[id + '/costumes']), 'every pack has its decor.js and costumes.js');
  // ---- decor: every piece, the budget, glow unlit, nothing left behind ----
  const DAY = { xmas: Date.UTC(2026, 11, 23, 19), valentine: Date.UTC(2027, 1, 14, 19), july4: Date.UTC(2027, 6, 4, 19), hallows: Date.UTC(2026, 9, 31, 19) };
  const caps = D.CAPITAL_MAPS, townMaps = [...new Set(Object.values(D.INNS).map(v => v.map))].filter(m => !D.isCapital(m));
  const base0 = G.scene.children.length, rows = [];
  for (const id of LIST) {
    const P = D.HOLIDAY_PACKS[id]; D.CAL_NOW = DAY[id] || Date.UTC(2026, 11, 23, 19);
    const capWant = [...new Set(P.decor.capital.map(d => d.m))], townWant = [...new Set(P.decor.town.map(d => d.m))];
    const noMesh = [...new Set([...capWant, ...townWant])].filter(n => !HM[n]);
    ok(!noMesh.length, id + ': every decor piece pack.js names has a Blender mesh' + (noMesh.length ? ' (missing ' + noMesh.join(', ') + ')' : ''));
    let worstCap = null, glowOk = true, allPieces = true;
    for (const cap of caps) {
      me.map = cap; U.holidayDecor(); const inf = U.holidayDecorInfo();
      if (!inf) { allPieces = false; continue; }
      const got = new Set(inf.pieces.map(p => p[0]));
      if (!capWant.every(n => !HM[n] || got.has(n))) allPieces = false;
      for (const p of inf.pieces) { const glow = /_glow$/.test(p[0]); if (glow !== (p[2] === 'MeshBasicMaterial')) glowOk = false; }
      const im = G.scene.children.find(c => c.userData && c.userData.holiday); if (im) im.children.forEach(c => { if (/_glow$/.test(c.userData.piece) && (c.material.toneMapped !== false || c.castShadow)) glowOk = false; });
      if (!worstCap || inf.tris > worstCap.tris) worstCap = Object.assign({ cap }, inf);
    }
    ok(allPieces, id + ': all ' + capWant.length + ' kinds of capital decor stand in every one of the ' + caps.length + ' capitals');
    ok(worstCap && worstCap.calls <= 25 && worstCap.tris <= 25000, id + ': the busiest capital (' + (worstCap && worstCap.cap) + ') costs ' + (worstCap && worstCap.calls) + ' draw calls and ' + (worstCap && worstCap.tris) + ' triangles (budget 25 and 25,000)');
    ok(glowOk, id + ': the glowing parts are unlit (MeshBasicMaterial, no tone mapping, no shadow), the rest lit');
    let worstTown = null, townAll = true;
    for (const tm of townMaps) {
      me.map = tm; U.holidayDecor(); const inf = U.holidayDecorInfo(); if (!inf) { townAll = false; continue; }
      const got = new Set(inf.pieces.map(p => p[0])), inns = Object.values(D.INNS).filter(v => v.map === tm).length;
      if (!townWant.every(n => !HM[n] || got.has(n))) townAll = false;
      if (!worstTown || inf.tris > worstTown.tris) worstTown = Object.assign({ tm, inns }, inf);
    }
    ok(townAll && worstTown && worstTown.calls <= 25 && worstTown.tris <= 25000, id + ': every small town with an inn (' + townMaps.length + ' maps) gets all ' + townWant.length + ' kinds of town decor; the busiest (' + (worstTown && worstTown.tm) + ', ' + (worstTown && worstTown.inns) + ' inns) costs ' + (worstTown && worstTown.calls) + ' draw calls and ' + (worstTown && worstTown.tris) + ' triangles');
    rows.push(id + ' capital ' + worstCap.calls + '/' + worstCap.tris + ' town ' + worstTown.calls + '/' + worstTown.tris);
  }
  console.log('     (draw calls/triangles at worst: ' + rows.join('; ') + ')');
  me.map = 'phoenix'; D.CAL_NOW = DAY.xmas; U.holidayDecor(); const g1 = G.scene.children.find(c => c.userData && c.userData.holiday);
  me.map = caps.find(c => c !== 'phoenix'); U.holidayDecor();
  ok(g1 && !g1.parent && G.scene.children.filter(c => c.userData && c.userData.holiday).length === 1, 'changing map takes the old map\'s decor out of the scene (one display at a time)');
  D.CAL_NOW = Date.UTC(2027, 7, 10, 19); U.holidayDecor();
  ok(G.scene.children.length === base0 && !U.holidayDecorInfo(), 'when the holiday ends nothing is left in the scene (' + G.scene.children.length + ' objects, as before)');
  me.inst = 3; D.CAL_NOW = DAY.xmas; U.holidayDecor(); ok(!U.holidayDecorInfo() && G.scene.children.length === base0, 'nor inside an instance'); me.inst = 0;
  // ---- costumes: the meshes ----
  const pieces = new Set(); for (const id of LIST) for (const b in D.HOLIDAY_PACKS[id].costumes.pieces) for (const n of D.HOLIDAY_PACKS[id].costumes.pieces[b]) pieces.add(n);
  const noCos = [...pieces].filter(n => !HM[n]); ok(!noCos.length, 'every costume piece the packs name has a Blender mesh (' + pieces.size + ')' + (noCos.length ? ': missing ' + noCos.join(', ') : ''));
  const slotBad = [], heavy = [];
  for (const id of LIST) {
    const mf = base + '/assets/holiday-src/' + id + '_costumes.json'; if (!fs.existsSync(mf)) continue;
    for (const e of JSON.parse(fs.readFileSync(mf, 'utf8'))) { const g = G.holidayCostumeGeo(e.name); if (!g) continue; if (g.userData.slot !== e.slot) slotBad.push(e.name + ' ' + g.userData.slot + '/' + e.slot); if (g.userData.tris > 250) heavy.push(e.name + ' ' + g.userData.tris); }
  }
  ok(!slotBad.length, 'the page reads each piece\'s slot (head, neck, helm) from its shape the same as the Blender manifest says' + (slotBad.length ? ': ' + slotBad.join(', ') : ''));
  ok(!heavy.length, 'each costume piece is within 250 triangles, glow included' + (heavy.length ? ': ' + heavy.join(', ') : ''));
  // ---- costumes on real creatures ----
  const force = (pc, body, f) => { const o = D.costumeOf; D.costumeOf = () => ({ pack: pc.split('_')[0], piece: pc, body }); try { return f(); } finally { D.costumeOf = o; } };
  const costumeOn = (m) => { const out = []; m.traverse(o => { if (o !== m && o.userData && o.userData.costume) out.push(o); }); return out; };
  const beastTy = (sp) => Object.keys(MOBS).find(t => !MOBS[t].critter && G.beastOf(t) === sp && !MOBS[t].elite && !MOBS[t].giant) || Object.keys(MOBS).find(t => G.beastOf(t) === sp);
  const mk = (ty, pc, body, i) => force(pc, body, () => G.makeModel({ k: 'm', ty, i: i || 50, n: MOBS[ty].n, sc: MOBS[ty].scale }));
  const inModel = (m, o) => { m.updateMatrixWorld(true); return new T.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(new T.Matrix4().copy(m.matrixWorld).invert()); };
  const sizeIn = (m, o) => { const b = new T.Box3().setFromObject(o), s = new T.Vector3(); b.getSize(s); return Math.max(s.x, s.y, s.z) / m.scale.x; };
  const headBox = (m) => { const hb = m.getObjectByName('head'); return hb; };
  // a hatted boss: on the head bone, above it, the size of a head; their own hat stays home
  const man = Object.keys(MOBS).find(t => MOBS[t].model === 'human' && MOBS[t].boss && typeof MOBS[t].hat === 'number' && !MOBS[t].headless && MOBS[t].sex !== 'f');
  const mh = mk(man, 'xmas_santahat', 'human'), ms = mk(man, 'xmas_scarf', 'human');
  const ph = costumeOn(mh)[0], ps = costumeOn(ms)[0], H = mh.userData.human;
  const hy = H && inModel(mh, H.bones.head).y, py = ph && inModel(mh, ph).y;
  ok(ph && ph.parent === H.bones.head && py > hy + 0.05 && py < hy + 0.3 && sizeIn(mh, ph) > 0.25 && sizeIn(mh, ph) < 0.6, 'a hatted boss (' + MOBS[man].n + ') wears the Santa hat on the head bone, ' + (py - hy).toFixed(2) + ' above the joint, ' + (ph ? sizeIn(mh, ph).toFixed(2) : '?') + ' across');
  const triOf = (m) => { let n = 0; m.traverse(o => { if (o.isSkinnedMesh) n += o.geometry.index.count / 3; }); return n; };
  // 0.73: asked of the clothes worn, not the triangle count (the hair a hat hides now weighs more than the hat)
  ok(!H.spec.gv.head && !!ms.userData.human.spec.gv.head, 'with a hat on, the boss leaves their own hat off (the boss in a scarf still wears theirs)');
  const boxC = (m, o) => { m.updateMatrixWorld(true); const b = new T.Box3().setFromObject(o), c = new T.Vector3(); b.getCenter(c); return c.applyMatrix4(new T.Matrix4().copy(m.matrixWorld).invert()); };
  ok(ps && boxC(ms, ps).y < hy && ps.userData.slot === 'neck', 'a scarf rings a person\'s neck, below the head');
  const pump = mk(man, 'hallows_pumpkinhelm', 'human'), pp = costumeOn(pump)[0];
  ok(pp && pp.isMesh && !pp.children.length && pp.geometry.attributes.aglow && Math.abs(inModel(pump, pp).y - hy - 0.14) < 0.08 && sizeIn(pump, pp) > 0.35, 'the jack-o\'-lantern helm encloses the head and is one mesh, its glowing face merged in (one draw call)');
  // animals of every shape
  const shapes = ['wolf', 'bear', 'bison', 'gator', 'crow', 'eagle', 'heron', 'rat', 'deer', 'moose', 'rattlesnake', 'bloattoad'];
  const bad = [], seen = [];
  for (const sp of shapes) {
    const ty = beastTy(sp); if (!ty) { bad.push(sp + ': no creature'); continue; }
    const mh2 = mk(ty, 'xmas_santahat', 'beast'), p = costumeOn(mh2)[0], hb = headBox(mh2);
    if (!p || p.parent !== hb) { bad.push(sp + ' hat not on the head joint'); continue; }
    const pv = boxC(mh2, p), jv = inModel(mh2, hb), sz = sizeIn(mh2, p), H2 = window_h(mh2);
    if (pv.y < jv.y - 0.05 * H2 || sz > 0.8 * H2 || sz < 0.03 * H2) bad.push(sp + ' hat at ' + (pv.y - jv.y).toFixed(2) + ' size ' + sz.toFixed(2) + ' of ' + H2.toFixed(2));
    seen.push(sp + ' ' + sz.toFixed(2));
    const mn = mk(ty, 'xmas_scarf', 'beast'), pn = costumeOn(mn)[0];
    if (!pn) bad.push(sp + ' no neck piece'); else if (mn.getObjectByName('neck') ? pn.parent.name !== 'neck' : pn.userData.slot !== 'head') bad.push(sp + ' neck piece on ' + pn.parent.name + ' as ' + pn.userData.slot);
  }
  function window_h(m) { const sp = m.userData.species, B = w2.BEASTS[sp]; return B ? Math.max(B.h, B.len) : 2; }
  ok(!bad.length, 'hats sit on the head joint, on top and head-sized, and scarves ring the neck, on ' + shapes.join(', ') + (bad.length ? ': ' + bad.join('; ') : ' (hat across, in the animal\'s own units: ' + seen.join(', ') + ')'));
  // no head bone, or no neck
  const spi = beastTy('spider'), sm = mk(spi, 'xmas_santahat', 'beast'), sp1 = costumeOn(sm)[0];
  ok(sp1 && sp1.parent.name === 'body' && inModel(sm, sp1).z > 0, 'a spider (no head bone) wears its hat on the front of its body');
  const sn = mk(spi, 'xmas_scarf', 'beast'), sn1 = costumeOn(sn)[0];
  ok(sn1 && sn1.userData.slot === 'head' && D.HOLIDAY_PACKS.xmas.costumes.pieces.beast.includes(sn1.userData.costume), 'and with no neck to ring, one of the pack\'s hats (' + (sn1 && sn1.userData.costume) + ') in place of the scarf, so it still shows it is in costume');
  // ghosts and wisps
  const wr = Object.keys(MOBS).find(t => MOBS[t].model === 'wraith' && MOBS[t].boss), wm = mk(wr, 'xmas_santahat', 'float'), wp = costumeOn(wm)[0];
  let headY = 0; wm.traverse(o => { if (o.isSkinnedMesh && o !== wp) headY = o.geometry.boundingBox.getCenter(new T.Vector3()).y; });   // 0.73: a spirit is one skinned mesh whose boundingBox marks its head

  ok(wp && Math.abs(inModel(wm, wp).y - headY) < 0.2, 'a haint\'s hat sits on its head (' + (wp ? inModel(wm, wp).y.toFixed(2) : '?') + ', head at ' + headY.toFixed(2) + ')');
  const ws = Object.keys(MOBS).find(t => MOBS[t].model === 'wisp'), wsm = mk(ws, 'xmas_santahat', 'float'), wsp = costumeOn(wsm)[0];
  ok(wsp && wsp.parent === wsm.userData.body, 'a wisp\'s hat rides its bobbing light');
  // frame rate: one mesh, shared geometry and material, no per-frame hooks, a per-species measurement done once
  const a1 = mk(beastTy('wolf'), 'xmas_santahat', 'beast', 61), a2 = mk(beastTy('wolf'), 'xmas_santahat', 'beast', 62), b1 = mk(beastTy('bison'), 'xmas_santahat', 'beast', 63);
  const c1 = costumeOn(a1), c2 = costumeOn(a2)[0], c3 = costumeOn(b1)[0];
  ok(c1.length === 1 && c1[0].isMesh && c1[0].geometry === c2.geometry && c1[0].material === c2.material && c3.material === c2.material && !c1[0].castShadow, 'each costume is one small mesh (one draw call, no shadow), and every creature wearing a piece shares its geometry and its material (nothing to dispose)');
  ok(!c1[0].onBeforeRender.toString().includes('{') || c1[0].onBeforeRender === T.Object3D.prototype.onBeforeRender, 'no per-frame hook on a costume');
  ok(G.holidayPlaceCache.has('wolf:head') && G.holidayPlaceCache.has('bison:head') && G.holidayPlaceCache.has('wolf:neck'), 'where a piece goes is measured once per species and kept');
  let t0 = Date.now(); for (let i = 0; i < 200; i++) mk(beastTy('wolf'), 'xmas_santahat', 'beast', 1000 + i); const ms200 = Date.now() - t0;
  t0 = Date.now(); for (let i = 0; i < 200; i++) G.makeModel({ k: 'm', ty: beastTy('wolf'), i: 1000 + i, sc: MOBS[beastTy('wolf')].scale }); const msPlain = Date.now() - t0;
  console.log('     (200 wolves: ' + ms200 + ' ms dressed, ' + msPlain + ' ms as they come)');
  // every creature in the game takes a hat and a scarf without trouble
  let made = 0, miss = []; t0 = Date.now();
  for (const ty in MOBS) {
    const d = MOBS[ty]; if (d.critter || d.vendor) continue;
    for (const pc of ['valentine_heartband', 'july4_bandana']) {
      let m; try { m = mk(ty, pc, D.bodyKind(d), 7); } catch (e) { miss.push(ty + ' threw ' + e.message); continue; }
      made++; const bare = d.headless && D.bodyKind(d) === 'human' && pc === 'valentine_heartband';   // 0.73: no head, so no head piece
      if (!m.userData.humanWait && !m.userData.beastWait && !costumeOn(m).length !== !!bare) miss.push(ty + ' ' + pc + (bare ? ' floats over the stump' : ''));
    }
  }
  ok(!miss.length, 'every one of the game\'s creature kinds can be dressed (' + made + ' tried in ' + (Date.now() - t0) + ' ms)' + (miss.length ? ': ' + miss.slice(0, 8).join(', ') : ''));
  // the day turns or a holiday ends: creatures in view are re-made once; otherwise nothing per frame
  D.CAL_NOW = DAY.xmas;
  const e1 = { model: mk(beastTy('wolf'), 'xmas_santahat', 'beast'), info: { k: 'm', ty: beastTy('wolf'), i: 5 } }, e2 = { model: new T.Group(), info: { k: 'p', ty: 'gunslinger', i: 2 } };
  w2.C.ents.set(5, e1); w2.C.ents.set(2, e2);
  const tick = () => U.holidayCostumeTick();   // what U.frame runs every half second (the other U.frame parts need a camera)
  ok(/decT = 0\.5;[^\n]*\n\s*U\.holidayDecor\(\);\s*\n\s*if \(U\.holidayCostumeTick\) U\.holidayCostumeTick\(\);/.test(fs.readFileSync(base + '/js/holidays-ui.js', 'utf8')), 'the costume check shares the decor\'s half-second clock, not every frame');
  for (let i = 0; i < 6; i++) tick();
  ok(!e1.redress && !e2.redress, 'from one check to the next nothing is re-made');
  D.CAL_NOW = DAY.xmas + 86400e3; for (let i = 0; i < 3; i++) tick();
  ok(e1.redress === 1 && !e2.redress, 'when the day turns, the creatures in view are re-made (with today\'s costume), riders are not');
  e1.redress = 0; for (let i = 0; i < 3; i++) tick(); ok(!e1.redress, 'once');
  D.CAL_NOW = Date.UTC(2027, 0, 3, 19); for (let i = 0; i < 3; i++) tick(); ok(e1.redress === 1, 'and when the holiday ends, so the costumes come off');
  // ---- the server and the page dress the same creatures in the same pieces ----
  const kid = require('child_process').spawnSync(process.execPath, ['-e', `
    const base = ${JSON.stringify(base)}, fs = require('fs'), S = require(base + '/shared/sim.js');
    for (const f of fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\\('\\.\\.\\/shared\\/([a-z]+)\\.js'\\)/g).map(s => s.match(/shared\\/([a-z]+)/)[1])) require(base + '/shared/' + f + '.js');
    const D = S.D, tys = Object.keys(D.MOBS).filter(t => !D.MOBS[t].critter).slice(0, 400), out = [];
    for (const ms of ${JSON.stringify(Object.values(DAY).concat([Date.UTC(2026, 11, 26, 19), Date.UTC(2027, 7, 10, 19)]))}) tys.forEach((t, k) => out.push(D.costumeOf({ id: 3000 + k, ty: t }, ms)));
    console.log(JSON.stringify({ tys, out }));
  `], { encoding: 'utf8', maxBuffer: 1 << 26 });
  let sj = null; try { sj = JSON.parse(kid.stdout.trim().split('\n').pop()); } catch (e) { }
  let agree = 0, differ = 0, dressedN = 0;
  if (sj) { let k = 0; for (const ms of Object.values(DAY).concat([Date.UTC(2026, 11, 26, 19), Date.UTC(2027, 7, 10, 19)])) sj.tys.forEach((t, j) => { const a = JSON.stringify(D.costumeOf({ i: 3000 + j, ty: t }, ms)), b = JSON.stringify(sj.out[k++]); if (a === b) agree++; else differ++; if (b !== 'null') dressedN++; }); }
  ok(sj && agree > 0 && !differ, 'the server (Node, loading holidays/packs.js) and the page pick the same piece for the same creature on the same day (' + agree + ' checks over six days, ' + dressedN + ' in costume)' + (sj ? '' : ': ' + kid.stderr.slice(0, 300)));
  phase3();
}
// ================= taking a holiday out =================
function phase3() {
  console.log('--- a holiday taken out, a folder deleted, a folder half there ---');
  const short = LIST.filter(id => id !== 'valentine').concat(['nosuchpack']);
  const { w2, err2 } = realPage(short, (id, f) => !(id === 'hallows' && (f === 'decor' || f === 'costumes')));   // Halloween's meshes 404
  const D = w2.eval('WWD'), U = w2.eval('UI'), G = w2.eval('GFX'), T = w2.eval('THREE');
  w2.eval('var C = window.C'); w2.C = { ents: new Map(), you: 1, send: () => {}, me: { id: 1, cls: 'gunslinger', n: 'Tester', l: 20, map: 'phoenix', inst: 0, hol: [], q: {}, qd: {} } };
  if (!G.scene) G.scene = new T.Scene();
  ok(!err2.length && D.HOLIDAY_PACK_ORDER.join() === LIST.filter(id => id !== 'valentine').join(), 'with Sweethearts\' Day out of the list and a name whose folder is gone, the page loads without an error and has the other packs' + (err2.length ? ': ' + err2.slice(0, 2).join(' | ') : ''));
  const feb = Date.UTC(2027, 1, 14, 19); D.CAL_NOW = feb; U.holidayDecor();
  const vq = Object.keys(D.QUESTS).filter(q => D.QUESTS[q].pack === 'valentine');
  ok(!D.HOLIDAYS.valentine && !D.holidaysOn(feb).includes('valentine') && !U.holidayDecorInfo() && !vq.length && !Object.keys(w2.HOLIDAY_MODELS || {}).some(n => n.startsWith('valentine_')), 'on February 14 there is no Sweethearts\' Day: no holiday, no decor, no quests, no meshes');
  const boss = Object.keys(D.MOBS).find(t => D.MOBS[t].boss && D.MOBS[t].model === 'wraith');
  ok(!D.costumeOf({ i: 9, ty: boss }, feb), 'and no costumes');
  D.CAL_NOW = Date.UTC(2026, 11, 23, 19); U.holidayDecor(); const xi = U.holidayDecorInfo();
  ok(xi && xi.pieces.length >= 8, 'Christmas still stands in Phoenix (' + (xi && xi.pieces.length) + ' instanced meshes)');
  D.CAL_NOW = Date.UTC(2026, 9, 31, 19); U.holidayDecor(); let hm = null, he = null;
  try { hm = G.makeModel({ k: 'm', ty: boss, i: 9 }); } catch (e) { he = e; }
  let hp = null; if (hm) hm.traverse(o => { if (o !== hm && o.userData && o.userData.costume) hp = o; });
  const hdi = U.holidayDecorInfo();
  ok(!he && (!hdi || (!hdi.pieces.length && !hdi.calls)) && hm && !hp && D.costumeOf({ i: 9, ty: boss }) && !err2.length, 'Halloween with its meshes missing (a 404): its quests and costumes still count on the server side, the page just shows no decor and no hat, without an error');
  console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
}
