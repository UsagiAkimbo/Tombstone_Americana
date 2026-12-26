// 0.51 the Blender beasts in the page (jsdom): eighteen species, each its own file loaded the first time it is needed;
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


const BE = w.eval('GFX');
const QUAD = ['wolf', 'coyote', 'bear', 'grizzly', 'cat', 'tiger', 'bobcat', 'boar', 'javelina', 'deer', 'moose', 'bison', 'rat', 'coon', 'badger', 'gopher', 'gator', 'hodag', 'gila', 'snapper'];
const SP = QUAD.concat(['spider', 'tick', 'crab', 'crawfish', 'scorpion', 'vulture', 'crow', 'pelican', 'devil', 'serpent', 'gar', 'catfish',
  'jackalope', 'splintercat', 'gumberoo', 'bloattoad', 'hollowstag', 'gaunt', 'gravebat', 'snallygaster', 'lechuza', 'hoopsnake', 'dustmaw',   // 0.55
  'fox', 'elk', 'longhorn', 'pronghorn', 'bighorn', 'mustang', 'skunk', 'porcupine', 'armadillo', 'beaver', 'opossum', 'wolverine', 'hornedtoad', 'hellbender',
  'teakettler', 'squonk', 'eagle', 'heron', 'rattlesnake', 'cottonmouth', 'beetle']);   // 0.57
ok(JSON.stringify(G.BEAST_SPECIES) === JSON.stringify(SP), G.BEAST_SPECIES.length + ' Blender species known to the game');
const html2 = fs.readFileSync(base + '/index.html', 'utf8');
ok(!/js\/beasts\/[a-z]+\.js/.test(html2) && !/wolf-model\.js/.test(html2) && /js\/beasts\.js/.test(html2), 'no beast file loads with the page: each species comes on demand (and the old eager wolf file is gone)');
const big = SP.filter(s => !fs.existsSync(base + '/js/beasts/' + s + '.js') || fs.statSync(base + '/js/beasts/' + s + '.js').size > 260000);
ok(!big.length, 'every species file exists and is under 260 KB ' + big.join(' '));
ok(/beastWait && GFX\.beastReady/.test(fs.readFileSync(base + '/js/main.js', 'utf8')), 'the main loop swaps a stand-in for its animal once the file arrives');
// before loading: a stand-in, and a request for the file
const Dm = w.eval('WWD'), MOBS = Dm.MOBS;
const st0 = G.makeModel({ k: 'm', ty: 'mibear', i: 1, sc: MOBS.mibear.scale });
const req = [...w.document.querySelectorAll('script[src]')].map(s => s.getAttribute('src'));
ok(st0.userData.beastWait === 'bear' && req.includes('js/beasts/bear.js'), 'a bear asked for before its file arrives is a stand-in that fetches js/beasts/bear.js');
ok(!G.beastReady(st0), 'the stand-in waits while the file is on its way');
const gen0 = G.beastGen;
for (const s of SP) run('js/beasts/' + s + '.js');
ok(G.beastGen === gen0 + SP.length, 'each file announces its species when it lands (' + (G.beastGen - gen0) + ')');
ok(G.beastReady(st0), 'the stand-in is told its animal is ready');
// every creature that borrowed the wolf, the coyote or the old gator box has an animal
const EXPECT = { mibear: 'bear', swampbear: 'bear', hidebehind: 'grizzly', catamount: 'cat', panthere: 'cat', wampus: 'cat', tammanytiger: 'tiger', bobcat: 'bobcat',
  razorback: 'boar', swampboar: 'boar', islandhog: 'boar', javelina: 'javelina', ghostbuck: 'deer', dunestag: 'deer', mossyhorn: 'deer',
  canalrat: 'rat', sewerrat: 'rat', ratking: 'rat', wharfrat: 'rat', nutria: 'rat', gopher: 'gopher', badger: 'badger', grovecoon: 'coon',
  coyote: 'coyote', prairiewolf: 'coyote', wolf: 'wolf', redwolf: 'wolf', snowwolf: 'wolf', hellhound: 'wolf', gator: 'gator', altamaha: 'gator', hodag: 'hodag',
  spinner: 'spider', woodtick: 'tick', marshcrab: 'crab', crawfish: 'crawfish', vulture: 'vulture', cropcrow: 'crow', grandpelican: 'pelican', jerseydevil: 'devil', serpent: 'serpent', gar: 'gar',
  gila: 'gila', oke_snapper: 'snapper', reach_scorpion: 'scorpion', dr_catfish: 'catfish' };
const wrong = [];
for (const ty in EXPECT) { if (!MOBS[ty]) { wrong.push(ty + ' missing'); continue; } const m = G.makeModel({ k: 'm', ty, i: 3, sc: MOBS[ty].scale }); if (m.userData.species !== EXPECT[ty]) wrong.push(ty + '=' + m.userData.species); }
ok(!wrong.length, 'bears are bears, cats are cats, hogs are hogs, deer are deer and rats are rats ' + wrong.join(' '));
const unmapped = Object.keys(MOBS).filter(ty => ['wolf', 'coyote', 'gator', 'bird'].includes(MOBS[ty].model) && !G.beastOf(ty));
ok(!unmapped.length, 'no creature is left on the old wolf, coyote, gator or bird shapes ' + unmapped.join(' '));
const spiders = Object.keys(MOBS).filter(ty => MOBS[ty].model === 'spider' && !G.beastOf(ty));
ok(spiders.every(ty => /locust/.test(ty)), 'every spider, tick, crab and crawfish has its Blender model (only the locusts keep the old shape) ' + spiders.join(' '));
// the models themselves
const bad = [], sizes = [];
for (const s of SP) {
  const ty = Object.keys(EXPECT).find(t => EXPECT[t] === s) || Object.keys(MOBS).find(t => MOBS[t].beast === s);
  const m = G.makeModel({ k: 'm', ty, i: 5, sc: MOBS[ty].scale });
  const lod = []; m.traverse(o => { if (o.isLOD) lod.push(o); });
  const lv = lod[0] ? lod[0].levels : [];
  const tris = lv.map(l => l.object.geometry.index.count / 3);
  const sk = lv[0] && lv[0].object.skeleton;
  if (lv.length !== 3 || !lv.every(l => l.object.isSkinnedMesh)) bad.push(s + ': not three skinned levels');
  if (tris[0] > 1500 || tris[2] > 500 || !(tris[0] > tris[1] && tris[1] > tris[2])) bad.push(s + ': faces ' + tris.join('/'));
  if (!sk || (QUAD.includes(s) ? sk.bones.length !== 24 : sk.bones.length < 12)) bad.push(s + ': bones ' + (sk && sk.bones.length));
  if (!lv[0] || !lv[0].object.geometry.attributes.tmask) bad.push(s + ': no tint mask');
  const B = m.userData.beast; const clips = Object.keys(B.act);
  if (['idle', 'walk', 'run', 'attack', 'death', 'howl'].some(k => !clips.includes(k))) bad.push(s + ': clips ' + clips.join(','));
  if (!lv[1] || !lv[1].object.castShadow || lv[2].object.castShadow) bad.push(s + ': shadows');
  sizes.push(s + ' ' + (m.userData.h - 0.15).toFixed(2));
}
ok(!bad.length, 'every creature has three levels of detail, a tint mask and all six clips; the four-legged ones share the wolf\'s 24 skinned bones ' + bad.join(' | '));
console.log('  heights at their mobs\' scale: ' + sizes.join(', '));
// clips play: walk, run, bite, die, call, rise again
G.cam = G.cam || new T.PerspectiveCamera(); G.cam.position.set(0, 3, 6);
const errs = [];
for (const s of SP) {
  const ty = Object.keys(EXPECT).find(t => EXPECT[t] === s) || Object.keys(MOBS).find(t => MOBS[t].beast === s);
  const m = G.makeModel({ k: 'm', ty, i: 6, sc: MOBS[ty].scale }); const st = {};
  const bone = (n) => { let b = null; m.traverse(o => { if (o.isBone && o.name === n) b = o; }); return b; };
  const bones = []; m.traverse(o => { if (o.isBone) bones.push(o); }); const q0 = bones.map(b => b.quaternion.clone());
  const th = { quaternion: { angleTo: () => bones.reduce((acc, b, i) => acc + b.quaternion.angleTo(q0[i]), 0) } };
  try {
    const Bt = m.userData.beast, stride = Bt.scale * Bt.stride;   // a walking pace and a running pace for this animal's size
    for (let i = 0; i < 30; i++) { st.moving = true; m.position.x += 1.6 * stride / 30; G.animate(m, st, 1 / 30); }
    const walked = m.userData.beast.cur, moved = th.quaternion.angleTo(q0) > 0.02;
    for (let i = 0; i < 30; i++) { m.position.x += 6.5 * stride / 30; G.animate(m, st, 1 / 30); }
    const ran = m.userData.beast.cur;
    st.moving = false; st.atk = 1; for (let i = 0; i < 10; i++) G.animate(m, st, 1 / 30);
    const bit = m.userData.beast.cur;
    st.dead = true; for (let i = 0; i < 60; i++) G.animate(m, st, 1 / 30);
    const died = m.userData.beast.cur;
    st.dead = false; for (let i = 0; i < 30; i++) G.animate(m, st, 1 / 30);
    const rose = m.userData.beast.cur;
    if (walked !== 'walk' || !moved || ran !== 'run' || bit !== 'attack' || died !== 'death' || rose !== 'idle') errs.push(s + ': ' + [walked, moved, ran, bit, died, rose].join('/'));
  } catch (e) { errs.push(s + ': ' + e.message); }
}
ok(!errs.length, 'every creature walks, runs, attacks, dies and gets up again with its own clips ' + errs.join(' | '));
// birds take to the air and come down when they die
{ const v = G.makeModel({ k: 'm', ty: 'vulture', i: 2, sc: MOBS.vulture.scale }), st = {}; for (let i = 0; i < 90; i++) G.animate(v, st, 1 / 30);
  const up = v.userData.body.position.y * v.scale.y; st.dead = true; for (let i = 0; i < 120; i++) G.animate(v, st, 1 / 30); const down = v.userData.body.position.y * v.scale.y;
  ok(up > 6 && down < 1, 'vultures ride the air about nine units up (' + up.toFixed(1) + ') and fall when shot (' + down.toFixed(1) + ')'); }
// giants dwarf their kin
{ const gi = (Dm.GIANTS || []).map(ty => G.makeModel({ k: 'm', ty, i: 1, sc: MOBS[ty].scale }));
  ok(gi.length >= 16 && gi.every(m => m.userData.beast && m.userData.giant), gi.length + ' giants drawn with their Blender creatures');
  const og = gi[(Dm.GIANTS || []).indexOf('old_thunder')], bi = G.makeModel({ k: 'm', ty: 'prairie_bison', i: 1, sc: MOBS.prairie_bison.scale });
  ok(og && og.scale.x > bi.scale.x * 2.5, 'Old Thunder stands three times the height of a prairie bison'); }
// regional tint: same species, different coats; markings kept
const mt = (ty) => { let mm = null; G.makeModel({ k: 'm', ty, i: 1, sc: MOBS[ty].scale }).traverse(o => { if (o.isSkinnedMesh && !mm) mm = o.material; }); return mm; };
const fake = (mm) => { const sh = { uniforms: {}, vertexShader: '#include <common>\n#include <color_vertex>\nvoid main(){}' }; mm.onBeforeCompile(sh); return sh; };
const sw = fake(mt('snowwolf')), rw = fake(mt('redwolf'));
ok(/attribute float tmask/.test(sw.vertexShader) && /mix\(vec3\(1\.0\), uTint, tmask\)/.test(sw.vertexShader), 'the coat shader tints only where the mask allows (eyes, noses, claws, antlers and markings keep their colour)');
ok(sw.uniforms.uTint.value.r > rw.uniforms.uTint.value.r * 0.9 && sw.uniforms.uTint.value.b > rw.uniforms.uTint.value.b * 2, 'a white wolf of the north and a red wolf of the Georgia coast wear different coats');
ok(mt('snowwolf') === mt('snowwolf'), 'creatures of one kind share one material');
{ const g0 = mt('hellhound'); ok(g0.emissive.getHex() !== 0, 'the hellhounds still smoulder'); }
const msk = G.makeModel({ k: 'm', ty: 'ghostbuck', i: 1, sc: MOBS.ghostbuck.scale }); let mk0 = null; msk.traverse(o => { if (o.isSkinnedMesh && !mk0) mk0 = o.geometry.attributes.tmask.array; });
ok(mk0 && mk0.some(v => v === 0) && mk0.some(v => v === 255), 'the deer\'s antlers and eyes are masked off while its coat takes the tint');
// regional wildlife: every homeland, second and third zone has its own animals on the new species
const FA = Dm.FAUNA || [];
const regions = new Set(Wd.SPAWNS.filter(sp => FA.includes(sp[0])).map(sp => sp[5] || 'zone'));
const WILD = ['zone', 'phoenix', 'hudson', 'bayou', 'prairie', 'minnesota', 'georgia', 'pines', 'okefenokee', 'redriver', 'lakeshore', 'atchafalaya', 'seaislands', 'boundary', 'littleegypt', 'delta'];
ok(WILD.every(r => regions.has(r)), FA.length + ' regional animals in ' + regions.size + ' regions: every homeland and every wild second and third zone (the cities and the cavern under Manhattan keep their rats) ' + WILD.filter(r => !regions.has(r)).join(' '));
const kinds = new Set(FA.map(id => MOBS[id].beast));
ok(['deer', 'bear', 'grizzly', 'bison', 'moose', 'bobcat', 'boar', 'coon', 'badger', 'cat'].every(k => kinds.has(k)), 'moose, bison, whitetail, mule deer, black bears, grizzlies, lynx, hogs and raccoons all roam somewhere');
const bears = FA.filter(id => MOBS[id].beast === 'bear').map(id => MOBS[id].col);
ok(new Set(bears).size === bears.length, 'each region\'s black bear wears its own coat');
const grazers = FA.filter(id => ['deer', 'bison'].includes(MOBS[id].beast));
ok(grazers.every(id => !MOBS[id].aggro), 'deer and bison graze and only fight back (' + grazers.length + ' herds)');
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
