// 0.54 to 0.56 in the page (jsdom): a corrupted animal is the same Blender animal in its own corruption material
// (ashen coat, crawling veins, a burning rim and eyes, in its region's colour) with no extra meshes or lights; two
// regions' corruptions are different materials, and a plain animal of the same kind keeps its plain material; the
// corruption shader compiles its pieces into Three's Lambert program; every elite that isn't a boss stands 10% bigger
// than its plain kind; the will-o'-wisps are one glowing sprite that float, flicker and go out when they die; the Dust
// Maw stands half under the ground; and every folklore creature and dungeon elite gets its own Blender animal.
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



const Dm = w.eval('WWD'), MOBS = Dm.MOBS;
const SP = G.BEAST_SPECIES;
for (const s of SP) run('js/beasts/' + s + '.js');
ok(SP.length >= 43 && SP.every(s => G.beastReady({ userData: { beastWait: s } })), SP.length + ' species loaded');
const mats = (m) => { const out = new Set(); m.traverse(o => { if (o.isMesh) out.add(o.material); }); return [...out]; };
const count = (m, f) => { let n = 0; m.traverse(o => { if (f(o)) n++; }); return n; };
// a corrupted deer against a plain one
const cd = G.makeModel({ k: 'm', ty: 'bl_hudson_deer', i: 1, sc: 1 }), pd = G.makeModel({ k: 'm', ty: 'hv_whitetail', i: 2, sc: MOBS.hv_whitetail.scale });
ok(cd.userData.beast && cd.userData.species === 'deer' && cd.userData.corrupt === Dm.BLIGHT_COLOR.hudson, 'a spook-ridden whitetail is the Blender deer, corrupted in the Hudson\'s colour');
const cm = mats(cd)[0], pm = mats(pd)[0];
ok(mats(cd).length === 1 && cm !== pm && cm.customProgramCacheKey() === 'beast054c' && pm.customProgramCacheKey() === 'beast051', 'it wears the corruption material; the plain deer keeps the plain one');
ok(count(cd, o => o.isMesh) === count(pd, o => o.isMesh) && count(cd, o => o.isLight) === 0, 'no extra meshes and no lights: the corruption is all in the one material');
// the shader pieces go into Three's program
{ const sh = { uniforms: {}, vertexShader: T.ShaderLib.lambert.vertexShader, fragmentShader: T.ShaderLib.lambert.fragmentShader };
  cm.onBeforeCompile(sh);
  ok(sh.uniforms.uCor && sh.uniforms.uTime && /vEye = step/.test(sh.vertexShader) && /totalEmissiveRadiance \+= uCor/.test(sh.fragmentShader) && /bnoise/.test(sh.fragmentShader) && /vViewPosition/.test(sh.fragmentShader) && /normal_fragment_begin/.test(sh.fragmentShader),
    'the corruption shader splices into the Lambert program: ashen coat, veins, rim and eyes, after the normal is known');
  ok(sh.fragmentShader.indexOf('normal_fragment_begin') < sh.fragmentShader.indexOf('totalEmissiveRadiance += uCor'), 'its glow is added after the normal is worked out'); }
const cd2 = G.makeModel({ k: 'm', ty: 'bl_bayou_gator', i: 3, sc: 1 }), cd3 = G.makeModel({ k: 'm', ty: 'bl_okefenokee_gator', i: 4, sc: 1 });
ok(mats(cd2)[0] !== mats(cd3)[0] && cd2.userData.corrupt !== cd3.userData.corrupt, 'a Cajun fifolet-lit gator and an Okefenokee jack-lit gator are corrupted in different colours');
const before = G.beastTime.value; G.animate(cd, { moving: false }, 0.016); ok(G.beastTime.value >= before && G.beastTime.value > 0, 'the veins pulse with the clock');
// elites are 10% bigger
{ const e = G.makeModel({ k: 'm', ty: 'dn_asylumrat', i: 5, sc: 1 }); const plain = Object.assign({}, MOBS.dn_asylumrat); delete plain.elite; MOBS._plainrat = plain;
  const p = G.makeModel({ k: 'm', ty: '_plainrat', i: 6, sc: 1 }); delete MOBS._plainrat;
  ok(e.userData.elite && Math.abs(e.scale.x / p.scale.x - 1.1) < 0.001, 'an elite asylum rat stands 10% bigger than a plain one (' + (e.scale.x / p.scale.x).toFixed(3) + ')');
  const boss = G.makeModel({ k: 'm', ty: 'oct_ratmother', i: 7, sc: MOBS.oct_ratmother.scale || 1 }); ok(!boss.userData.elite, 'a boss keeps its own size'); }
{ const h = G.makeModel({ k: 'm', ty: 'oct_inmate', i: 8, sc: 1 }); ok(h.userData.elite && Math.abs(h.scale.x - 1.1) < 0.001, 'so does every elite person, ghost and monster (an Octagon inmate stands ' + h.scale.x.toFixed(2) + ')'); }
// wisps
{ const m = G.makeModel({ k: 'm', ty: 'feufollet', i: 9, sc: 1 });
  ok(m.userData.wisp && count(m, o => o.isSprite) === 1 && count(m, o => o.isLight) === 0, 'a feu follet is a will-o\'-wisp: one glowing sprite, no light');
  const y0 = m.userData.body.position.y; for (let i = 0; i < 30; i++) G.animate(m, { moving: false }, 0.05);
  ok(Math.abs(m.userData.body.position.y - y0) > 0.01, 'it floats and wanders');
  for (let i = 0; i < 60; i++) G.animate(m, { dead: true }, 0.05); ok(m.userData.wisp.fade < 0.1, 'and goes out when it dies'); }
ok(['fifolet', 'feufollet', 'irrlicht', 'ab_fifolet', 'wisp', 'jackomylantern', 'stormwisp', 'rare_cockspur'].filter(id => MOBS[id]).every(id => G.makeModel({ k: 'm', ty: id, i: 10, sc: 1 }).userData.wisp), 'every will-o\'-wisp in the game uses the new body');
// the Dust Maw rears out of the ground
{ const m = G.makeModel({ k: 'm', ty: 'dustmaw', i: 11, sc: 1 }); ok(m.userData.species === 'dustmaw' && m.userData.body.position.y < 0 && m.userData.elite, 'the Dust Maw is an elite that stands half under the ground'); }
// every new creature is its own animal
const bad = Dm.FOLK.concat(Dm.DUNGEON_ELITES, Dm.DUNGEON_RARES, Object.keys(Dm.CORRUPTED)).filter(id => { const d = MOBS[id]; if (d.model === 'wisp' || d.model === 'wraith') return false; const m = G.makeModel({ k: 'm', ty: id, i: 12, sc: d.scale || 1 }); return !m.userData.beast || m.userData.species !== d.beast; });
ok(!bad.length, 'every folklore creature, corrupted animal and dungeon elite gets its own Blender animal ' + bad.join(' '));
// each new species walks, runs, attacks and dies
{ const bad2 = []; for (const sp of ['jackalope', 'splintercat', 'gumberoo', 'bloattoad', 'hollowstag', 'gaunt', 'gravebat', 'snallygaster', 'lechuza', 'hoopsnake', 'dustmaw']) {
    const id = Object.keys(MOBS).find(k => MOBS[k].beast === sp); const m = G.makeModel({ k: 'm', ty: id, i: 13, sc: 1 });
    try { for (const st of [{ moving: true }, { atk: 1 }, { dead: true }, {}]) for (let i = 0; i < 20; i++) { m.position.x += st.moving ? 0.2 : 0; G.animate(m, st, 0.05); } } catch (e) { bad2.push(sp + ': ' + e.message); }
    if (!['idle', 'walk', 'run', 'attack', 'death', 'howl'].every(k => m.userData.beast.act[k])) bad2.push(sp + ' clips'); }
  ok(!bad2.length, 'the eleven new creatures walk, run, attack, die and get up again ' + bad2.join(' | ')); }
{ const m = G.makeModel({ k: 'm', ty: 'hoopsnake', i: 14, sc: 1 }); ok(m.userData.beast.act.run.getClip().tracks.some(t => /root/.test(t.name) || t.name.indexOf('.quaternion') > 0), 'the hoop snake has its rolling clip'); }
ok(!errors.length, 'no script errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
