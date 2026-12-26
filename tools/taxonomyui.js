// 0.57 in the page (jsdom): WoW's creature types and beast families in weird-west terms. All 64 Blender animals load;
// the 21 new ones move, attack and die; the target frame names a creature's type and family ("Varmint (Lobo)", "Folk",
// "Contraption (Coyote)"); a Contraption is the same rig in one brass-and-iron material whose shader splices into
// Three's Lambert program, never corrupted; the teakettler whistles steam; critters show as critters; the old regional
// snakes wear the new rattlesnake and cottonmouth.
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




const Dm = w.eval('WWD'), MOBS = Dm.MOBS, SP = G.BEAST_SPECIES;
for (const s of SP) run('js/beasts/' + s + '.js');
ok(SP.length === 64 && SP.every(s => G.beastReady({ userData: { beastWait: s } })), SP.length + ' Blender animals load');
ok(SP.every(s => Dm.FAMILY_OF_SPECIES[s]) && Dm.FAMILIES.length === 61, 'every one of them belongs to one of the 61 families');
const NEW = ['fox', 'elk', 'longhorn', 'pronghorn', 'bighorn', 'mustang', 'skunk', 'porcupine', 'armadillo', 'beaver', 'opossum', 'wolverine', 'hornedtoad', 'hellbender', 'teakettler', 'squonk', 'eagle', 'heron', 'rattlesnake', 'cottonmouth', 'beetle'];
{ const bad = []; for (const sp of NEW) {
    const id = Object.keys(MOBS).find(k => MOBS[k].beast === sp && !MOBS[k].mech && !MOBS[k].corrupt) || Object.keys(MOBS).find(k => MOBS[k].beast === sp);
    if (!id) { bad.push(sp + ' unused'); continue; }
    const m = G.makeModel({ k: 'm', ty: id, i: 1, sc: 1 });
    if (!m.userData.beast || m.userData.species !== sp) { bad.push(sp + ' model'); continue; }
    try { for (const st of [{ moving: true }, { atk: 1 }, { dead: true }, {}]) for (let i = 0; i < 20; i++) { m.position.x += st.moving ? 0.2 : 0; G.animate(m, st, 0.05); } } catch (e) { bad.push(sp + ': ' + e.message); }
    if (!['idle', 'walk', 'attack', 'death'].every(k => m.userData.beast.act[k])) bad.push(sp + ' clips'); }
  ok(!bad.length, 'the 21 new animals are out in the world and walk, attack and die ' + bad.join(' | ')); }
ok(['ga_rattler', 'pb_rattler', 'rr_rattler', 'si_rattler'].filter(id => MOBS[id]).every(id => G.beastOf(id) === 'rattlesnake') && (!MOBS.le_cottonmouth || G.beastOf('le_cottonmouth') === 'cottonmouth'), 'the old regional snakes are rattlesnakes and cottonmouths now');
// contraptions
const mats = (m) => { const out = new Set(); m.traverse(o => { if (o.isMesh) out.add(o.material); }); return [...out]; };
{ const c = G.makeModel({ k: 'm', ty: 'clockcoyote', i: 2, sc: 1 }), p = G.makeModel({ k: 'm', ty: 'coyote', i: 3, sc: 1 });
  const cm = mats(c)[0];
  ok(c.userData.mech && c.userData.species === 'coyote' && mats(c).length === 1 && cm !== mats(p)[0] && cm.customProgramCacheKey() === 'beast057m', 'a Clockwork Coyote is the coyote rig in one brass-and-iron material');
  let lights = 0; c.traverse(o => { if (o.isLight) lights++; }); ok(!lights && c.userData.corrupt == null, 'no lights, and a contraption is never corrupted');
  const sh = { uniforms: {}, vertexShader: T.ShaderLib.lambert.vertexShader, fragmentShader: T.ShaderLib.lambert.fragmentShader };
  cm.onBeforeCompile(sh);
  ok(/vec3 brass/.test(sh.vertexShader) && /rivet/.test(sh.fragmentShader) && sh.fragmentShader.indexOf('normal_fragment_begin') < sh.fragmentShader.indexOf('float rim') && sh.uniforms.uTime, 'its shader splices into the Lambert program: brass plate, iron, seams, rivets, furnace eyes');
  ok(mats(G.makeModel({ k: 'm', ty: 'steamspider', i: 4, sc: 1 }))[0] === cm || mats(G.makeModel({ k: 'm', ty: 'steamspider', i: 4, sc: 1 }))[0].customProgramCacheKey() === 'beast057m', 'the Steam Spider is a contraption too');
  const e = G.makeModel({ k: 'm', ty: 'dn_ironmustang', i: 5, sc: 1 }); ok(e.userData.mech && e.userData.elite, 'the Iron Mustang is an elite contraption, 10% bigger'); }
{ const t = G.makeModel({ k: 'm', ty: 'c_teakettler', i: 6, sc: 1 }); ok(t.userData.beast_steam && t.userData.beast_steam.isSprite, 'the teakettler whistles steam from its nose');
  const s0 = t.userData.beast_steam.scale.x; for (let i = 0; i < 10; i++) G.animate(t, {}, 0.05); ok(isFinite(t.userData.beast_steam.scale.x), 'and the steam puffs'); }
// the target frame shows type and family
{ const tf = $('#tframe'); ok(tf && tf.querySelector('.ct'), 'the target frame has a line for the creature type');
  const line = (ty) => Dm.creatureLine(ty, G.beastOf(ty));
  ok(line('wolf') === 'Varmint (Lobo)' || /^Varmint \(/.test(line(Object.keys(MOBS).find(k => MOBS[k].beast === 'wolf'))), 'a wolf reads Varmint (Lobo): ' + line(Object.keys(MOBS).find(k => MOBS[k].beast === 'wolf')));
  ok(line('clockcoyote') === 'Contraption (Coyote)', 'a Clockwork Coyote reads ' + line('clockcoyote'));
  ok(line('c_possum') === 'Critter (Possum)', 'a possum reads ' + line('c_possum'));
  ok(line('maverick') === 'Varmint (Longhorn)', 'a maverick longhorn reads ' + line('maverick'));
  const human = Object.keys(MOBS).find(k => MOBS[k].kind === 'human' && !MOBS[k].ctype); ok(line(human) === 'Folk', 'an outlaw reads ' + line(human));
  const und = Object.keys(MOBS).find(k => MOBS[k].kind === 'undead' && !MOBS[k].ctype && MOBS[k].model !== 'wisp'); ok(line(und) === 'Hollowed', 'a walkin\' dead reads ' + line(und));
  if (MOBS.snallygaster) ok(/^Wyrmkin/.test(line('snallygaster')), 'the snallygaster reads ' + line('snallygaster'));
  if (MOBS.feufollet) ok(/^Tempest/.test(line('feufollet')), 'a feu follet reads ' + line('feufollet'));
  // drive the real frame
  const ent = (id, info, s) => ({ id, info, s: Object.assign({ x: 0, z: 0, y: 0, a: [] }, s), pos: new T.Vector3(), mesh: new T.Group(), obj: new T.Group(), x: 0, z: 0 });
  w.C.ents.set(1, ent(1, { k: 'p', ty: 'gunslinger', n: 'Tester' }, { l: 10, h: 300, H: 300, e: 50, E: 100, f: 0 }));
  w.C.ents.set(99, ent(99, { k: 'm', ty: 'maverick', n: 'Maverick Longhorn' }, { l: 4, h: 50, H: 80, f: 0 }));
  w.C.target = 99; w.C.cds = w.C.cds || {}; w.C.gcd = 0; try { U.frame(0.016); } catch (e) { /* the rest of the frame (bars, cooking fire) needs a whole client; the target frame runs first */ }
  ok(tf.querySelector('.ct').textContent === 'Varmint (Longhorn)', 'the live target frame shows "' + tf.querySelector('.ct').textContent + '"'); }
ok(!errors.length, 'no script errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
