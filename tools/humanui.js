// 0.60 the Blender people in the page (jsdom): the man and the woman load on demand, every rider is one skinned mesh
// with the hair, beard, clothing pieces and gear their look and items call for, painted into one texture; the five
// heritages and every option build; old box-person options (townsfolk, outlaws, the undead, the headless Horseman)
// turn into dressed people; the clips play in two layers; stand-in limbs pass older poses on to the real bones.
// HUMANDUMP=<dir> writes OBJ meshes and atlas PNGs for Blender previews (assets/human-src/render_dump.py).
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
w.eval('window.GFX_NOPRELOAD = 1');
for (const f of order) {
  if (/town-gfx\.js$|main\.js$/.test(f)) continue;
  if (/\/gfx\.js$/.test(f)) { const src = fs.readFileSync(base + '/js/gfx.js', 'utf8'); const a = src.indexOf('class Builder {'), b = src.indexOf('G.Builder = Builder;'); const sc = w.document.createElement('script'); sc.textContent = "const GFX = (() => { const T = THREE; " + src.slice(a, b) + " const c = document.createElement('canvas'); c.width = c.height = 64; const scene = new T.Group(); const G = { Builder, scene, zone: new T.Group(), makeModel: () => new T.Group(), TEXSETS: {}, mapImgs: { zone: c }, mapImg: c, dayT: 0.4, mapRev: 0, vegMeshes: [], townLights: [], noHumanPreload: 1, map: 'zone' }; G.windMatFor = (col) => new T.MeshLambertMaterial({ color: col }); " + 'const animWolf = () => {}; ' + src.slice(src.indexOf('G.animate = function'), src.indexOf('// ================= effects')) + "return G; })();"; w.document.body.appendChild(sc); continue; }
  run(f);
}
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
ok(!errors.length, 'all scripts load' + (errors.length ? ': ' + errors.join(' | ') : ''));
const D = w.eval('WWD'), G = w.eval('GFX'), T = w.eval('THREE'), L = D.LOOK;
const html2 = fs.readFileSync(base + '/index.html', 'utf8');
ok(/js\/human\.js/.test(html2) && /js\/human-paint\.js/.test(html2) && !/js\/human\/human_[mfc]\.js/.test(html2), 'the people load on demand, not with the page');
for (const f of ['js/human/human_m.js', 'js/human/human_f.js', 'js/human/human_c.js']) ok(fs.existsSync(base + '/' + f) && fs.statSync(base + '/' + f).size < 840000, f + ' exists and is under 840 KB');
// the gear file carries every tier's pieces (docs/GEAR_TIERS.md); the server sends it gzipped
{ const b = fs.readFileSync(base + '/js/human/gear.js'), gz = require('zlib').gzipSync(b, { level: 9 }).length; ok(b.length < 900000 && gz < 400000, 'js/human/gear.js is ' + b.length + ' bytes, ' + gz + ' gzipped (budget 900000 / 400000)'); }
ok(!G.humanReady('m'), 'before the files arrive nobody is ready');
G.humanLoad('m');
ok([...w.document.querySelectorAll('script[src]')].some(s => /human_m\.js/.test(s.getAttribute('src'))), 'asking for the man fetches js/human/human_m.js');
run('js/human/gear.js'); run('js/human/human_m.js'); run('js/human/human_f.js');
ok(G.humanReady('m') && G.humanReady('f'), 'the man and the woman decode when their files land');

// ---- gear tiers ----
{ const it = D.makeItem(D.rng(5), 12, 4, 'weapon', null, null), v = D.visualOf(it);
  ok(v.length === 7 && D.MOTIFS.indexOf(v[6]) >= 0 && D.visualOf(JSON.parse(JSON.stringify(it)))[6] === v[6], 'an item has one motif family, the same every time (' + v[6] + ')');
  ok(D.MOTIFS.indexOf(D.motifOfVisual(v.slice(0, 5))) >= 0, 'a visual sent without a family still gets one'); }

// ---- the look options ----
ok(L.heritages.map(h => h.n).join(',') === 'European,Native American,Black,Asian,Hispanic', 'five heritages: ' + L.heritages.map(h => h.n).join(', '));
ok(L.skins.length === 16 && L.faces.length === 7 && L.hair.m.length === 11 && L.hair.f.length === 11 && L.hairColors.length === 12 && L.beards.m.length === 9 && L.eyes.length === 8, 'options: 16 skins, 7 faces, 11 hair styles each, 12 hair colours, 9 beards, 8 eye colours');
ok(D.cleanLook([1, 2, 99, 3, 4, 5, 6, 7, 0, 1]).join() === '1,2,9,3,4,5,0,7,0,1', 'a look out of range is cleaned (women have no beard, and the skin comes from the heritage)');
ok(L.heritages.every(h => h.skin.every(i => i < L.skins.length) && h.hair.m.every(i => i < L.hair.m.length) && h.hair.f.every(i => i < L.hair.f.length)), 'every heritage starts within the options');

// ---- players: gear on the body ----
const r = D.rng(9), gear = (s, q, cls, o) => Object.assign({ k: 'gear' }, D.makeItem(r, 12, q, s, cls, null, o));
function rider(sex, her, cls, slots, opts) {
  const ch = { cls, eq: {}, look: D.defaultLook(sex, her) };
  for (const [s, o] of Object.entries(slots)) ch.eq[s] = s === 'tabard' ? D.BANDANAS().find(b => b.n === o) : gear(s, 2, cls, o);
  return { k: 'p', i: 5, ty: cls, n: 'T', lk: ch.look, gv: D.gearVisuals(ch), ch };
}
const triOf = (m) => { let t = 0; m.traverse(o => { if (o.isMesh && o.geometry.index) t += o.geometry.index.count / 3; }); return t; };
const meshes = (m) => { const a = []; m.traverse(o => { if (o.isMesh) a.push(o); }); return a; };
const builds = [];
const A = rider('m', 0, 'gunslinger', { head: { base: 'Stetson', at: 'leather' }, chest: { base: 'Vaquero Jacket', at: 'leather' }, legs: { base: 'Chaps', at: 'leather' }, feet: { base: 'Spurred Boots', at: 'studded' },
  back: { base: 'Long Duster' }, tabard: 'Turkey Red Wild Rag', neck: { base: 'Bolo Tie' }, weapon: {}, offhand: { base: 'Derringer', shield: false }, hands: { base: 'Riding Gloves', at: 'leather' }, waist: { base: 'Gun Belt', at: 'leather' }, shoulders: { base: 'Fringed Yoke', at: 'leather' } });
const mA = G.humanModel({}, A); builds.push(['gunslinger', A, mA]);
ok(mA && mA.userData.human, 'a player is built from the Blender man');
const skA = meshes(mA).filter(m => m.isSkinnedMesh);
ok(skA.length === 1 && meshes(mA).length === 1, 'one skinned mesh, one draw call (' + meshes(mA).length + ')');
ok(triOf(mA) <= 9000, 'a fully dressed rider is ' + triOf(mA) + ' triangles (budget 9000)');
const gA = skA[0].geometry, si = gA.attributes.skinIndex, sk = skA[0].skeleton;
const boneIdx = (n) => sk.bones.findIndex(b => b.name === n);
const onBone = (n) => { const j = boneIdx(n); let c = 0; for (let i = 0; i < si.count; i++) if (si.getX(i) === j && gA.attributes.skinWeight.getX(i) > 0.99) c++; return c; };
ok(onBone('hand.R') > 60 && onBone('hand.L') > 40, 'the revolver rides the right hand and the derringer the left (' + onBone('hand.R') + ', ' + onBone('hand.L') + ' vertices)');
ok(onBone('head') > 400, 'hat, hair and head ride the head bone');
ok(gA.attributes.sway && [...gA.attributes.sway.array].some(v => v > 0.5), 'the duster\'s skirt is marked to swing');
ok(onBone('upperarm.L') > 50 && onBone('upperarm.R') > 50, 'shoulder pieces on both arms (the right one mirrored)');
{ const gv = Object.assign({}, A.gv); delete gv.back;   // a duster's skirt hides the holster, so it is only drawn without one
  const g = meshes(G.humanBuild({ sex: 'm', look: A.lk, gv, size: 64 }))[0].geometry;
  ok(onBone('foot.L') > 50 && g.userData.ranges.some(r => r.k === 'belt_holster' && r.nv > 40), 'spurs on the boots, and a holster on the hip under no coat'); }
ok(A.gv.tabard && A.gv.tabard[0] === 'bandana' && A.gv.tabard[1] === '#b2321e' && !A.gv.neck === false, 'the bandana is the tabard slot, in its own colours (' + A.gv.tabard.slice(0, 3).join(' ') + ')');
const tex = skA[0].material.map; ok(tex && tex.image && tex.image.width === 512, 'a player gets a 512 px painted texture');
const px = (cv, x, y) => { const d = cv.getContext('2d').getImageData(x, y, 1, 1).data; return [d[0], d[1], d[2]]; };
const reg = w.HUMAN.m.reg, cvA = tex.image;
const coatPx = px(cvA, reg.coat[0] + reg.coat[2] * 0.85, reg.coat[1] + reg.coat[3] * 0.6), coatCol = A.gv.back[1];
const hx = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
ok(coatPx.every((v, i) => Math.abs(v - hx(coatCol)[i]) < 70), 'the duster\'s panel is painted in its finish (' + A.gv.back.slice(0, 2).join(' ') + ')');
const skinPx = px(cvA, reg.head[0] + reg.head[2] * 0.5, reg.head[1] + reg.head[3] * 0.62), skinCol = L.skins[A.lk[2]];
ok(skinPx.every((v, i) => Math.abs(v - hx(skinCol)[i]) < 60), 'the forehead is the rider\'s skin colour');
const nkPx = px(cvA, reg.sw_neck[0] + 20, reg.sw_neck[1] + 20);
ok(Math.abs(nkPx[0] - 0xb2) < 70 && nkPx[1] < 120, 'the bandana is painted in its colour, and covers the bolo tie under it');
// all heritages, both bodies, every hair style and beard build
let built = 0, worst = 0;
for (const sex of ['m', 'f']) for (let her = 0; her < 5; her++) for (let h = 0; h < L.hair[sex].length; h++) {
  const lk = D.defaultLook(sex, her); lk[4] = h; if (sex === 'm') lk[6] = h % L.beards.m.length; lk[3] = (her + h) % 7; lk[9] = h % 3; lk[2] = (her * 3 + h) % 16;
  const m = G.humanBuild({ sex, look: lk, gv: {}, size: 64 }); if (m) { built++; worst = Math.max(worst, triOf(m)); }
}
ok(built === 2 * 5 * 11, 'every heritage, body, hair style, beard, face and build builds (' + built + ', largest ' + worst + ' tris)');
// a woman in a dress with a bonnet
const B = rider('f', 3, 'lamplighter', { head: { base: 'Sun Bonnet', at: 'cloth' }, chest: { base: 'Prairie Dress', at: 'cloth' }, weapon: {}, feet: { base: 'Town Shoes', at: 'cloth' } });
const mB = G.humanModel({}, B); builds.push(['lamplighter', B, mB]);
const gB = meshes(mB)[0].geometry;
ok(mB && gB.attributes.sway && [...gB.attributes.sway.array].filter(v => v > 0.3).length > 50, 'a dress brings the robe skirt, and it swings');
const C2 = rider('m', 2, 'warden', { head: { base: 'Iron Helm', at: 'iron' }, chest: { base: 'Boiler Plate', at: 'iron' }, shoulders: { base: 'Iron Pauldrons', at: 'iron' }, hands: { base: 'Plate Gauntlets', at: 'iron' },
  legs: { base: 'Iron Greaves', at: 'iron' }, feet: { base: 'Iron Sabatons', at: 'iron' }, weapon: {}, offhand: { base: 'Iron Shield', shield: true } });
const mC = G.humanModel({}, C2); builds.push(['warden', C2, mC]);
ok(mC && triOf(mC) <= 9000, 'a Warden in iron with a shield builds (' + triOf(mC) + ' tris)');
const E = rider('f', 1, 'usoldier', { head: { base: 'Forage Cap', at: 'cloth' }, chest: { base: 'Cartridge Vest', at: 'studded' }, back: { base: 'Cavalry Greatcoat' }, weapon: {}, feet: { base: 'Cavalry Boots', at: 'leather' }, legs: { base: 'Cavalry Trousers', at: 'studded' } });
builds.push(['usoldier', E, G.humanModel({}, E)]);
const F2 = rider('m', 4, 'madsci', { head: { base: 'Top Hat', at: 'cloth' }, chest: { base: 'Frock Coat', at: 'cloth' }, weapon: {}, legs: { base: 'Striped Trousers', at: 'cloth' }, neck: { base: 'Bolo Tie' }, hands: { base: 'Silk Gloves', at: 'cloth' } });
builds.push(['madsci', F2, G.humanModel({}, F2)]);
const H2 = rider('m', 1, 'drifter', { chest: { base: 'Buckskin Jacket', at: 'leather' }, legs: { base: 'Buckskin Leggings', at: 'leather' }, feet: { base: 'Moccasins', at: 'cloth' }, weapon: {}, wrist: { base: 'Quilled Cuffs', at: 'leather' } });
builds.push(['drifter', H2, G.humanModel({}, H2)]);

// ---- townsfolk, outlaws, the undead and the Horseman from the old options ----
const nm = G.humanModel({ col: 0x7a1e1a, hat: 0xd8c8a8, look: 'bonnet', skirt: 1, prop: 'basket', seed: 3 }, { k: 'n', ty: 'tf_test', i: 3 });
ok(nm && nm.userData.human && nm.userData.human.spec.sex === 'f' && meshes(nm).length === 2, 'a townswoman in a bonnet with a basket (her basket is a prop in her hand)');
const out = G.humanModel({ col: 0x4a3a2a, hat: 0x2a2a2a, kerchief: 0x8a2a20, weapon: 'gun', seed: 4 }, { k: 'm', ty: 'bandit', i: 4 });
ok(out && out.userData.human.spec.gv.weapon[0] === 'revolver', 'an outlaw with a gun carries a revolver');
const ud = G.humanModel({ col: 0x3a3a30, undead: true, hunch: true, seed: 5 }, { k: 'm', ty: 'ghoul', i: 5 });
const gU = meshes(ud)[0].geometry;
ok(ud && [...gU.attributes.emi.array].some(v => v > 2), 'the undead have glowing eyes');
const hdMob = Object.keys(D.MOBS).find(k => D.MOBS[k].headless);
const hl = hdMob && G.humanModel({ col: 0x101010 }, { k: 'm', ty: hdMob, i: 6 });
ok(!hdMob || (hl && hl.userData.human.spec.headless && triOf(hl) < triOf(ud)), 'the headless Horseman has no head');
builds.push(['townswoman', null, nm], ['outlaw', null, out], ['undead', null, ud]);

// ---- the child: its own small body, loaded only when asked for ----
ok(!w.HUMAN.c, 'the child is not loaded until somebody needs one');
G.humanLoad('c'); run('js/human/human_c.js');
for (const sex of ['m', 'f']) {
  const lk = D.defaultLook(sex, 1); lk[6] = sex === 'm' ? 3 : 0;
  const m = G.humanBuild({ sex, child: true, look: lk, gv: {}, size: 64 });
  ok(m && m.userData.h < 1.8 && triOf(m) <= 6000, 'a ' + (sex === 'm' ? 'boy' : 'girl') + ' is built small, in ' + (m && triOf(m)) + ' tris (budget 6000)');
}
ok(G.humanSpecFromOld({ child: true, seed: 2 }, { k: 'n', ty: 'newsboy', i: 9 }).child === true && !G.humanSpecFromOld({ seed: 2 }, { k: 'n', ty: 'clerk', i: 9 }).child, 'only a child is drawn as a child');
// every hair on every body under the heaviest outfit stays in budget
let heavy = 0;
for (const sex of ['m', 'f']) for (let h = 0; h < L.hair[sex].length; h++) {
  const lk = D.defaultLook(sex, 0); lk[4] = h; if (sex === 'm') lk[6] = L.beards.m.length - 1;
  const gv = JSON.parse(JSON.stringify(A.gv)); delete gv.head;
  const m = G.humanBuild({ sex, look: lk, gv, size: 64 }); heavy = Math.max(heavy, triOf(m));
}
ok(heavy <= 10000, 'bare-headed in a duster with any hair and the longest beard: ' + heavy + ' tris (budget 10000 with tier add-ons)');
// the top tier shows every add-on piece: every hair, both sexes, the biggest shoulders, with and without a big hat
{ let worst = 0;
  for (const sex of ['m', 'f']) for (let h = 0; h < L.hair[sex].length; h++) for (const hat of [null, 'ironhelm', 'stetson']) {
    const lk = D.defaultLook(sex, 0); lk[4] = h; if (sex === 'm') lk[6] = L.beards.m.length - 1;
    const gv = JSON.parse(JSON.stringify(A.gv)); for (const k in gv) gv[k][4] = 4; gv.shoulders[0] = 'pauldron'; if (hat) gv.head[0] = hat; else delete gv.head;
    worst = Math.max(worst, triOf(G.humanBuild({ sex, look: lk, gv, size: 64 })));
  }
  ok(worst <= 10000, 'the heaviest rider all in Legendary is ' + worst + ' tris (budget 10000 with tier add-ons)'); }

// ---- animation: two layers, stand-in limbs ----
const H = mA.userData.human, st = { moving: true };
const before = H.bones['thigh.L'].quaternion.clone();
mA.position.set(0, 0, 0); G.animate(mA, st, 0.016); mA.position.set(0.1, 0, 0); G.animate(mA, st, 0.05);
for (let i = 0; i < 20; i++) { mA.position.x += 0.1; G.animate(mA, st, 0.05); }
ok(H.cur.L === 'L_walk' || H.cur.L === 'L_run', 'moving plays the legs\' walk or run (' + H.cur.L + ')');
ok(H.bones['thigh.L'].quaternion.angleTo(before) > 0.05, 'the thighs swing');
st.atk = 1; G.animate(mA, st, 0.05);
ok(H.cur.U === 'U_shoot1', 'a gunslinger\'s attack plays the pistol shot in the upper body while the legs keep walking');
st.dead = 1; for (let i = 0; i < 30; i++) G.animate(mA, st, 0.05);
ok(H.cur.L === 'L_death' && H.cur.U === 'U_death', 'death plays on both layers');
st.dead = 0; st.moving = false; for (let i = 0; i < 10; i++) G.animate(mA, st, 0.05);
const rig = mA.userData.body.userData.rig;
ok(rig.legL && rig.armR && rig.torso, 'stand-in limbs exist for older code (sitting, cooking, riding)');
const q0 = H.bones['thigh.R'].quaternion.clone(); rig.legL.rotation.x = -1.5; G.animate(mA, st, 0.05);
ok(H.bones['thigh.R'].quaternion.angleTo(q0) > 0.8 && rig.legL.rotation.x === 0, 'a pose on a stand-in limb turns the real bone, then resets');
mA.userData.mount = {}; for (let i = 0; i < 10; i++) G.humanAnimate(mA, st, 0.05); mA.userData.mount = null;
ok(H.cur.L === 'L_ride', 'mounted riders play the ride clip');
const caster = builds.find(b => b[0] === 'lamplighter')[2], HC = caster.userData.human; const sc = { casting: true };
for (let i = 0; i < 6; i++) G.animate(caster, sc, 0.05);
ok(HC.cur.U === 'U_cast', 'casting raises the hands');

(async () => {
// ---- the creator: Personage and Calling, then Customize (WoW's appearance step) ----
{
  const saved = []; let shown = null;
  const U = w.eval('UI'); const realMake = G.makeModel; G.makeModel = (i) => { shown = i; return new T.Group(); };
  w.eval('var W = window.W || { zoneHeight: () => 0 }; window.W = W;');
  try { U.init({ loadChars: () => saved.slice(), saveChars: (a) => { saved.length = 0; saved.push(...a); }, startSolo() {}, startOnline() {}, server: '' }); } catch (e) { errors.push('U.init: ' + e.message); }
  const q = (s) => w.document.querySelector(s), qa = (s) => [...w.document.querySelectorAll(s)];
  const lg = q('#scr-start img.logo'); ok(lg && lg.getAttribute('src') === 'assets/logo.webp' && lg.alt === 'Tombstone: Americana' && fs.existsSync(base + '/assets/logo.webp') && w.document.title === 'Tombstone: Americana', 'the title screen shows the Tombstone: Americana logo');
  // 0.70.3: accounts in Settings, sign-in and sign-up (with the Terms box), the ban screen with its appeal; plus 0.70.2's
  // Online start when the game server sends the page, and the rejoin hook
  {
    const LSx = w.eval('LS');
    ok(/Hired Guns/.test(q('#st-realm').textContent), 'a page from anywhere else starts on the solo realm');
    q('#st-settings').onclick(); ok(!q('#tkin') && !q('#tkout') && !q('#tkeyv'), 'solo Settings has no account section and no rider key');
    q('#fmodal').classList.remove('on');
    try { U.init({ loadChars: () => saved.slice(), saveChars: (a) => { saved.length = 0; saved.push(...a); }, startSolo() {}, startOnline() {}, server: 'ws://127.0.0.1:1', realm: 'online' }); } catch (e) { errors.push('U.init online: ' + e.message); }
    ok(/Online/.test(q('#st-realm').textContent), 'a page the game server sends starts on the Online realm');
    ok(typeof U.autoEnter === 'function' && U.autoEnter('Nobody') === false, 'after a reconnect the page can ride straight back in (and does nothing for an unknown rider)');
    // a stand-in server: each one-message socket gets the answer the test sets
    const sentMsgs = []; let answer = null;
    w.WebSocket = class { constructor(u) { this.url = u; setTimeout(() => this.onopen && this.onopen(), 0); } send(t) { const m = JSON.parse(t); sentMsgs.push(m); setTimeout(() => { this.onmessage && this.onmessage({ data: JSON.stringify(answer(m)) }); this.onclose && this.onclose({ code: 1000 }); }, 0); } close() { } };
    w.eval('var C = window.C || { interact() { }, ents: new Map(), setTarget() { } }; window.C = C;');   // the page\'s load handlers run once the test waits; main.js is not part of this test
    const btn = (label) => qa('#fmodal .mbtns .fbtn').find(b => b.textContent === label);
    const tick = () => new Promise(r => setTimeout(r, 5));
    q('#st-settings').onclick();
    ok(q('#tkin') && /Not signed in/.test(q('#fmodal').textContent) && /terms\.html/.test(q('#fmodal').innerHTML) && !q('#tkeyv'), 'online Settings says not signed in, offers Sign in and links the Terms (no rider key any more)');
    q('#tkin').onclick();
    ok(q('#acu') && q('#acp') && q('#acp').type === 'password' && !q('#actos') && btn('Sign in'), 'Sign in asks for a username and a hidden password');
    q('#acswap').onclick({ preventDefault() { } });
    ok(q('#acp2') && q('#actos') && q('#actos').type === 'checkbox' && /13 or older/.test(q('label.agree').textContent) && q('label.agree a').getAttribute('href') === 'terms.html' && btn('Create account'), 'Create an account adds a second password and the 13-or-older Terms box, linked to the Terms');
    q('#acu').value = 'Opal_Rider'; q('#acp').value = 'longenough1'; q('#acp2').value = 'different22'; btn('Create account').onclick();
    ok(/match/.test(q('#acmsg').textContent) && q('#fmodal').classList.contains('on'), 'passwords that don\'t match are caught on the page');
    q('#acp2').value = 'longenough1'; btn('Create account').onclick();
    ok(/agree/.test(q('#acmsg').textContent) && !sentMsgs.length, 'without the Terms box ticked nothing is sent');
    LSx.set('sundown.token', 'cd'.repeat(24));   // a rider key from before accounts comes along
    answer = (m) => ({ t: 'auth', token: 'ef'.repeat(24), user: m.user, list: [{ name: 'Opal', cls: 'warden', race: 'settler', side: 'union', lvl: 3 }] });
    q('#actos').checked = true; btn('Create account').onclick(); await tick(); await tick();
    const reg = sentMsgs[0];
    ok(reg && reg.c === 'register' && reg.agree === true && reg.tos === '2026-12-25' && reg.legacyToken === 'cd'.repeat(24), 'signing up sends the Terms version agreed and brings the old rider key along');
    ok(LSx.get('sundown.user') === 'Opal_Rider' && LSx.get('sundown.token') === 'ef'.repeat(24) && !q('#fmodal').classList.contains('on'), 'the page keeps the session and closes the dialog');
    q('#st-settings').onclick();
    ok(/Signed in as Opal_Rider/.test(q('#fmodal').textContent) && q('#tkpass') && q('#tkout'), 'Settings shows who is signed in, Change password and Sign out');
    q('#tkpass').onclick(); q('#pw0').value = 'longenough1'; q('#pw1').value = 'short'; q('#pw2').value = 'short'; btn('Change').onclick();
    ok(/8 characters/.test(q('#acmsg').textContent), 'a short new password is caught on the page');
    answer = () => ({ t: 'auth', token: '12'.repeat(24), user: 'Opal_Rider', list: [] });
    q('#pw1').value = 'brand-new-pass'; q('#pw2').value = 'brand-new-pass'; btn('Change').onclick(); await tick(); await tick();
    ok(sentMsgs[sentMsgs.length - 1].c === 'passwd' && LSx.get('sundown.token') === '12'.repeat(24), 'changing the password keeps the new session');
    // the server says sign in again, then a ban with an appeal
    U.needSignIn('Sign in to ride on this server.');
    ok(!LSx.get('sundown.user') && q('#acu') && /Sign in to ride/.test(q('#fmodal').textContent), 'when the server asks, the page signs out and shows Sign in with the reason');
    U.showBan('You are barred from this server until Saturday. You can appeal once from the sign-in screen.', 'can');
    ok(/Barred/.test(q('#fmodal h2').textContent) && q('#apt') && btn('Send appeal'), 'a ban shows why and a box to appeal');
    q('#apt').value = 'sorry'; btn('Send appeal').onclick(); ok(/20 characters/.test(q('#acmsg').textContent), 'a one-word appeal is caught on the page');
    answer = () => ({ t: 'appealed', txt: 'Your appeal went to the keeper. Sign in later to see the answer.' });
    q('#apt').value = 'I lost my temper and I am sorry, it will not happen again.'; btn('Send appeal').onclick(); await tick(); await tick();
    ok(sentMsgs[sentMsgs.length - 1].c === 'appeal' && /went to the keeper/.test(q('#acmsg').textContent) && btn('Send appeal').disabled, 'the appeal is sent once, and the button turns off');
    U.showBan('You are barred from this server. Your appeal is with the keeper.', 'open');
    ok(!q('#apt') && btn('Close'), 'with an appeal already in, the ban screen only explains');
    q('#fmodal').classList.remove('on'); delete w.WebSocket;
    U.init({ loadChars: () => saved.slice(), saveChars: (a) => { saved.length = 0; saved.push(...a); }, startSolo() {}, startOnline() {}, server: '' });
  }
  q('#se-new').onclick();
  ok(q('#scr-create').classList.contains('on') && q('#cr-look').style.display !== 'none' && q('#accept').style.display === 'none', 'a new rider first picks a Personage and a Calling, then presses Customize');
  qa('#classes .opt').find(b => /Warden/.test(b.textContent)).onclick();
  q('#cr-look').onclick();
  ok(q('#scr-create').classList.contains('looking') && qa('#lk-her .fbtn').length === 5 && qa('#lk-sex .fbtn').length === 2, 'Customize shows the body and the five heritages');
  qa('#lk-sex .fbtn')[0].onclick(); qa('#lk-her .fbtn')[2].onclick();
  const rows0 = qa('#lk-rows .lkrow').map(r => r.querySelector('.lkl').textContent);
  ok(rows0.join(',') === 'Face,Hair Style,Hair Color,Facial Hair,Eye Color,Markings,Build', 'a man has seven rows, no skin colour (the heritage sets it): ' + rows0.join(', '));   // 0.62
  const beardRow = qa('#lk-rows .lkrow')[3]; beardRow.querySelectorAll('.lka')[1].onclick(); qa('#lk-rows .lkrow')[3].querySelectorAll('.lka')[1].onclick();
  ok(/Mustache/.test(qa('#lk-rows .lkrow')[3].querySelector('.lkv').textContent), 'the arrows step through facial hair (' + qa('#lk-rows .lkrow')[3].querySelector('.lkv').textContent.trim() + ')');
  qa('#lk-rows .lkrow')[0].querySelectorAll('.lka')[0].onclick();
  ok(shown && shown.lk && shown.lk[1] === 2 && shown.lk[6] === 2 && shown.gv && shown.gv.weapon, 'the preview rider wears the look and the Warden\'s starting gear (' + Object.keys(shown.gv).join(' ') + ')');
  qa('#lk-sex .fbtn')[1].onclick();
  ok(!qa('#lk-rows .lkl').some(l => /Facial/.test(l.textContent)), 'a woman has no facial hair row');
  q('#lk-rand').onclick(); ok(shown.lk[0] === 1 && shown.lk[1] === 2 && L.heritages[2].skin.includes(shown.lk[2]), 'Randomize keeps the body and heritage, and a skin tone of that heritage');
  q('#cname').value = 'Opal'; const lookNow = shown.lk.slice(); q('#accept').onclick();
  ok(saved.length === 1 && saved[0].cls === 'warden' && JSON.stringify(saved[0].look) === JSON.stringify(lookNow), 'Accept makes the rider with that look (' + (saved[0] && saved[0].look) + ')');
  ok(/look: ch\.look/.test(fs.readFileSync(base + '/js/main.js', 'utf8')) && /m\.look\)/.test(fs.readFileSync(base + '/server/server.js', 'utf8')), 'online riders send their look when they join, and the server keeps it');
  G.makeModel = realMake;
}
// ---- dumps for Blender previews ----
if (process.env.HUMANDUMP) {
  const dir = process.env.HUMANDUMP; fs.mkdirSync(dir, { recursive: true });
  const dump = (name, m, pose) => {
    const H = m.userData.human, mesh = meshes(m).find(o => o.isSkinnedMesh), g = mesh.geometry;
    if (pose) { const s = Object.assign({ moving: false }, pose); for (let i = 0; i < 8; i++) G.animate(m, s, 0.05); }
    m.updateMatrixWorld(true); mesh.skeleton.update();
    const P = g.attributes.position, U = g.attributes.uv, v = new T.Vector3(); let o = '';
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); if (pose) mesh.applyBoneTransform(i, v); o += 'v ' + v.x.toFixed(4) + ' ' + v.y.toFixed(4) + ' ' + v.z.toFixed(4) + '\n'; }
    for (let i = 0; i < U.count; i++) o += 'vt ' + U.getX(i).toFixed(5) + ' ' + (1 - U.getY(i)).toFixed(5) + '\n';
    const I = g.index.array; for (let i = 0; i < I.length; i += 3) o += 'f ' + [I[i], I[i + 1], I[i + 2]].map(k => (k + 1) + '/' + (k + 1)).join(' ') + '\n';
    fs.writeFileSync(dir + '/' + name + '.obj', o);
    const cv = mesh.material.map.image; fs.writeFileSync(dir + '/' + name + '.png', cv._c.toBuffer('image/png'));
  };
  for (const [n, , m] of builds) if (m) dump(n, m);
  const P2 = rider('m', 0, 'usoldier', { chest: { base: 'Cartridge Vest', at: 'studded' }, weapon: {}, head: { base: 'Hardee Hat', at: 'studded' }, back: { base: 'Duster' } });
  const mp = G.humanModel({}, P2); dump('pose_shoot2', mp, { atk: 1 });
  const mr = G.humanModel({}, P2); dump('pose_run', mr, { moving: true });
  console.log('dumped to', dir);
}
console.log(failed ? failed + ' FAILED' : 'ALL PASS');
process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('FAIL crashed: ' + (e && e.stack)); process.exit(1); });
