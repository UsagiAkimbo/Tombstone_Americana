// role 6 own test (0.72): js/seasons-gfx.js and the season patches in js/gfx.js and js/trees.js (jsdom, real three.js):
// uniforms shared by every material, the patch spliced into the ground, vegetation and the three tree materials, no new
// texture lookups, the low-preset and no-season branches, program keys, easing, palette colours and defaults, indoors and
// wetness. (tools/shadercheck.js compiles the same shaders.) Run beside jsdom@24 and @napi-rs/canvas: node seasonsgfxui.js <game folder>
const base = process.argv[2];
if (!base) { console.log('usage: node seasonsgfxui.js <game folder>  (from a folder with jsdom@24 and @napi-rs/canvas)'); process.exit(2); }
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
  if (/town-gfx\.js$|main\.js$|season-palette\.js$/.test(f)) continue;  /* the palette is loaded later, to test the defaults first */ if (/js\/trees\.js$/.test(f)) { run(f); run('js/seasons-gfx.js'); continue; }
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

// ---------------- role 6: seasons in the shaders ----------------
const SRC = (f) => fs.readFileSync(base + '/' + f, 'utf8');
ok(typeof G.seasonApply === 'function' && typeof G.seasonWet === 'function' && typeof G.seasonPatch === 'function' && G.SEASON_U, 'seasons-gfx.js loads and adds G.SEASON_U, G.seasonApply, G.seasonWet');
const SU = G.SEASON_U;
ok(['sSnow', 'sAutumn', 'sBare', 'sDry', 'sBloom', 'sWet'].every(k => typeof SU[k].value === 'number') && ['sGrass', 'sDryC', 'sSnowC', 'sAut0', 'sAut1', 'sAut2', 'sBareC', 'sBloomC'].every(k => SU[k].value.isColor), 'six amounts and eight colours');
// the real gfx.js, loaded under another name so its groundMat and windMat can be checked
{ const s = SRC('js/gfx.js').replace('const GFX = (() => {', 'window.GFX2 = (() => {'); w.eval('var WWD = window.WWD || {}; var WWW = window.WWW || {};'); const sc = w.document.createElement('script'); sc.textContent = s; w.document.body.appendChild(sc); }
const G2 = w.GFX2; ok(G2 && G2.groundMatFor, 'the real gfx.js loads beside the stub');
G2.seasonPatch = G.seasonPatch; G2.SEASON_EVERGREEN = G.SEASON_EVERGREEN;
const sh = (m) => { const S = { uniforms: {}, vertexShader: T.ShaderLib.lambert.vertexShader, fragmentShader: T.ShaderLib.lambert.fragmentShader }; m.onBeforeCompile(S, null); return S; };
const CH = T.ShaderChunk;
const expand = (s, d = 0) => d > 6 ? s : s.replace(/#include <(\w+)>/g, (_, k) => { if (CH[k] == null) throw new Error('no chunk ' + k); return expand(CH[k], d + 1); });
const balance = (s) => { let b = 0, p = 0; for (const ch of s) { if (ch === '{') b++; if (ch === '}') b--; if (ch === '(') p++; if (ch === ')') p--; if (b < 0 || p < 0) return false; } return b === 0 && p === 0; };
const inMain = (s, needle) => { const i = s.indexOf('void main'), j = s.lastIndexOf(needle); return i >= 0 && j > i; };
const declared = (s, ids) => ids.filter(id => !new RegExp('(uniform|varying|attribute|float|vec3|vec4)\\s[^;]*\\b' + id + '\\b').test(s));
function checkMat(name, m, needV, needF) {
  const S = sh(m), V = expand(S.vertexShader), F = expand(S.fragmentShader);
  ok(['sSnow', 'sSnowC', 'sAut0', 'sWet'].every(k => S.uniforms[k] === SU[k]), name + ': the shared uniforms are in its shader (one object, so one update reaches every material)');
  ok(needV.every(t => V.includes(t)) && needF.every(t => F.includes(t)), name + ': the season code is spliced in (' + needV.concat(needF).join(', ') + ')');
  ok(balance(V) && balance(F), name + ': braces and brackets balance in the expanded shaders');
  ok(needF.every(t => inMain(F, t)) && needV.every(t => inMain(V, t) || /^(varying|uniform)/.test(t)), name + ': the additions sit inside main()');
  const miss = declared(F, ['sSnow', 'sSnowC', 'sLum', 'sHue']).concat(declared(V, needV.includes('vSH =') ? ['vSH'] : []));
  ok(!miss.length || miss.every(x => x === 'sLum' || x === 'sHue'), name + ': what it uses is declared ' + miss.join(','));
  return { S, V, F };
}
const gm = G2.groundMatFor('zone');
const g1 = checkMat('ground', gm, [], ['sNoise(vGP.xz', 'sSnowC * (0.92', 'sWetK', 'hemisphereLights[0].skyColor']);
{ // count texture lookups the season code adds: none
  ok(/float sHash/.test(g1.F) && !/sin\(dot/.test(g1.F.slice(g1.F.indexOf('float sHash'), g1.F.indexOf('float sHash') + 200)), 'the snow noise is a sine-free hash in the shader (steady on every GPU)');
  const before = (() => { const m = G2.groundMatFor('zone'); const keep = G2.seasonPatch; G2.seasonPatch = null; const S = sh(m); G2.seasonPatch = keep; return (expand(S.fragmentShader).match(/texture2D\(/g) || []).length; })();
  const afterN = (g1.F.match(/texture2D\(/g) || []).length;
  ok(afterN === before, 'the ground gains no texture lookups (' + before + ' before and after): its snow noise is computed');
}
ok(/gQ > 0\.5\) \{ n2 = sNoise/.test(g1.F) && /sWetK > 0\.001 && gQ > 0\.5/.test(g1.F), 'the low preset (gQ 0) skips the second noise octave, the blossom flecks and the wet sheen');
ok(/if \(sSnow \+ sDry \+ sBloom \+ sWet > 0\.002\)/.test(g1.F), 'with no season effect (a desert summer) the whole block is skipped');
ok(gm.customProgramCacheKey() === 'groundzone-s072' && G2.groundMatFor('basin').customProgramCacheKey() === 'groundbasin-s072', 'ground programs keep their own cache key per texture set: ' + gm.customProgramCacheKey());
ok(!G.detailPatch(G2.groundMatFor('zone')), 'the painted-detail pass still leaves the ground alone');
const wm = G2.windMatFor(0xffffff);
const w1 = checkMat('vegetation', wm, ['varying float vSH', 'vSH ='], ['sHue(mix(ac, sDryC', 'sBareC', 'sSnowC, sSnow']);
ok(wm.customProgramCacheKey() === 'wind-s072' && G2.windMatFor(0x00ff00).customProgramCacheKey() === 'wind-s072', 'every vegetation material shares one program key');
{ const vm = G2.windMatFor(0xffffff); vm.vertexColors = true; ok(G.detailPatch(vm, null) && /uDet/.test(sh(vm).fragmentShader) && /sSnowC, sSnow/.test(sh(vm).fragmentShader) && /det060/.test(vm.customProgramCacheKey()), 'and the painted-detail pass still composes with it'); }
// trees: build a region so the real treeSwap makes its materials
G.ensureRegion('minnesota'); const grp = G.regionGroups.minnesota; const mats = new Map();
grp.traverse(o => { if (o.isInstancedMesh && o.userData.tree) mats.set(o.userData.tree, o.material); });
const dm = mats.get('burroak'), em = mats.get('whitepine');
const gld = mats.get('birch');
ok(dm && em && gld && dm !== em && gld !== dm && gld !== em && mats.get('redpine') === em, 'trees use three materials: broadleaf (burr oak), gold-leaf (birch, tamarack) and evergreen (pines)');
ok(mats.get('tamarack') === gld && /-g072$/.test(gld.customProgramCacheKey()), 'the tamarack, a conifer that turns gold and drops its needles, shares the gold-leaf material with the birch');
const t1 = checkMat('broadleaf trees', dm, ['vColor.rgb = mix(vColor.rgb, ac', 'sBareC', 'transformed.xz *= 1.0 - 0.28 * sBt'], ['sSnowC, sSnow * smoothstep(0.35']);
const t2 = checkMat('evergreen trees', em, ['vColor.rgb *= 1.0 - 0.12 * sSnow'], ['sSnowC, sSnow * smoothstep(0.35']);
ok(/^#define S_EVERGREEN/.test(t2.S.vertexShader) && !/^#define S_EVERGREEN/.test(t1.S.vertexShader), 'the evergreen program skips the autumn and bare-branch code by a define');
ok(/uniform float uTime;/.test(t1.S.vertexShader) && /step\(0\.75, leaf\)/.test(t1.S.vertexShader) && /instanceColor/.test(t1.S.vertexShader), 'trees keep their wind and their foliage tint');
ok(t1.V.indexOf('vColor.rgb = color.rgb * mix') < t1.V.indexOf('vColor.rgb = mix(vColor.rgb, ac') && t1.V.indexOf('float sway') < t1.V.indexOf('transformed.xz *= 1.0 - 0.28'), 'season colour comes after the tint, crown thinning after the sway');
ok(dm.customProgramCacheKey() === 'tree051-d072' && em.customProgramCacheKey() === 'tree051-e072', 'two tree program keys, compiled once each');
// the old tree check from treesui.js: detail still patches trees and changes their key
{ const n0 = dm.customProgramCacheKey(); const g = new T.Group(); const im = new T.Mesh(new T.BoxGeometry(), dm); im.userData.tree = 'x'; g.add(im); G.preset = G.PRESETS ? G.PRESETS.high : {}; G.detailScan(g, true); const S2 = sh(dm); ok(/uDet/.test(S2.fragmentShader) && /sSnowC/.test(S2.fragmentShader) && dm.customProgramCacheKey() !== n0, 'trees take both the painted detail and the season code'); }
// stone rooms stay untouched
ok(!/seasonPatch/.test(SRC('js/gfx.js').slice(SRC('js/gfx.js').indexOf('function stoneMat'), SRC('js/gfx.js').indexOf('function roomShell'))), 'stone rooms and caverns are not patched');
// ---------------- easing ----------------
let clock = 1000; w.performance.now = () => clock;
G.seasonApply({ snow: 0.85, autumn: 0, bare: 0.9, dry: 0, bloom: 0, wet: 0 }, 'minnesota', 'north', 'winter');
ok(Math.abs(SU.sSnow.value - 0.85) < 1e-6 && Math.abs(SU.sBare.value - 0.9) < 1e-6, 'the first look snaps (arriving in Minnesota in winter, snow is already down): snow ' + SU.sSnow.value.toFixed(2));
G.seasonApply({ snow: 0, autumn: 0, bare: 0, dry: 0, bloom: 0.8, wet: 0 }, 'minnesota', 'north', 'spring');
const s0 = SU.sSnow.value; clock += 5000; G.seasonFrame(); const s5 = SU.sSnow.value; clock += 5000; G.seasonFrame(); const s10 = SU.sSnow.value; clock += 10000; G.seasonFrame(); const s20 = SU.sSnow.value;
ok(s0 > 0.84 && s5 < s0 && s5 > 0.3 && s10 < s5 && s20 < 0.06 && s20 > 0, 'on the same map the look eases over about 20 s: snow ' + [s0, s5, s10, s20].map(v => v.toFixed(2)).join(' > '));
ok(SU.sBloom.value > 0.75, 'and the bloom comes in alongside: ' + SU.sBloom.value.toFixed(2));
clock += 60000; G.seasonFrame(); ok(G.seasonState.settled && SU.sSnow.value === 0, 'it settles exactly on the target and then costs nothing per frame');
// colours follow the palette, with defaults when it is missing
const lin = (hex) => new T.Color(hex);
ok(SU.sSnowC.value.equals(lin(0xe8eef4)), 'without js/season-palette.js the north uses the built-in snow colour');
w.SEASON_PALETTE = { north: { autumn: { grass: '#808040', dryGrass: 0xaa9955, snow: [1, 1, 1], autumn: [0xff0000, '#00ff00', [0, 0, 255]], bare: 0x555555, bloom: 0xff00ff } } };
G.seasonApply({ snow: 0, autumn: 1, bare: 0, dry: 0, bloom: 0 }, 'minnesota', 'north', 'autumn'); clock += 60000; G.seasonFrame();
ok(SU.sAut0.value.equals(lin(0xff0000)) && SU.sAut1.value.equals(lin(0x00ff00)) && Math.abs(SU.sAut2.value.b - 1) < 1e-6 && SU.sSnowC.value.equals(lin(0xffffff)) && SU.sBareC.value.equals(lin(0x555555)), 'window.SEASON_PALETTE colours are used (numbers, strings and [r, g, b])');
ok(SU.sAutumn.value === 1, 'autumn reaches 1');
G.seasonApply({ snow: 0, autumn: 0, bare: 0, dry: 0.7, bloom: 0 }, 'minnesota', 'north', 'summer'); clock += 60000; G.seasonFrame();
ok(SU.sGrass.value.equals(lin(0x6e8f3c)), 'a season the palette leaves out falls back to the defaults');
// map change snaps; indoors clears
G.seasonApply({ snow: 0, autumn: 0, bare: 0, dry: 0.9, bloom: 0.3 }, 'phoenix', 'desert', 'spring');
ok(Math.abs(SU.sDry.value - 0.9) < 1e-6 && SU.sAutumn.value === 0, 'riding to another map snaps to its look');
G.seasonApply({ snow: 1, autumn: 1, bare: 1, dry: 1, bloom: 1, wet: 1 }, 'mammoth_deep', 'indoor', 'winter');
ok(['sSnow', 'sAutumn', 'sBare', 'sDry', 'sBloom', 'sWet'].every(k => SU[k].value === 0), 'indoors every amount is zero at once');
G.seasonWet(1); ok(SU.sWet.value === 0, 'and the weather cannot wet a room');
G.seasonApply({ snow: 0, autumn: 0, bare: 0, dry: 0, bloom: 0, wet: 0 }, 'savannah', 'gulf', 'summer'); clock += 200; G.seasonWet(0.8);
ok(Math.abs(SU.sWet.value - 0.8) < 1e-6, 'right after a map change the weather\'s wetness snaps too');
clock += 5000; G.seasonWet(0); const wA = SU.sWet.value; clock += 5000; G.seasonFrame(); const wB = SU.sWet.value; clock += 30000; G.seasonFrame(); const wC = SU.sWet.value;
ok(wA > 0.7 && wB < wA && wB > 0.4 && wC < 0.15, 'rain stops: the ground dries over about 45 s ' + [wA, wB, wC].map(v => v.toFixed(2)).join(' > '));
clock += 1000; G.seasonWet(1); clock += 5000; G.seasonFrame(); ok(SU.sWet.value > 0.55, 'rain starts: it soaks in within seconds ' + SU.sWet.value.toFixed(2));
G.seasonApply(null, 'savannah', 'gulf', 'summer'); ok(SU.sWet.value === 0, 'no look counts as indoors');
// per-frame work allocates nothing: run the frame many times and look at the colour objects
{ const c0 = SU.sSnowC.value; G.seasonApply({ snow: 0.5, autumn: 0.5, bare: 0.2, dry: 0, bloom: 0 }, 'savannah', 'gulf', 'winter'); clock += 16; for (let i = 0; i < 200; i++) { clock += 16; G.seasonFrame(); } ok(SU.sSnowC.value === c0, 'easing works in place on the same uniform objects'); }
ok(/UI\.frame = function/.test(SRC('js/seasons-gfx.js')), 'it eases every frame by wrapping UI.frame');
G.seasonApply({ snow: 0, autumn: 0, bare: 0, dry: 0, bloom: 0 }, 'savannah', 'gulf', 'summer'); clock += 60000; G.seasonFrame();
G.seasonApply({ snow: 0.6, autumn: 0, bare: 0, dry: 0, bloom: 0 }, 'savannah', 'gulf', 'winter', true); ok(Math.abs(SU.sSnow.value - 0.6) < 1e-6, 'the glue\'s instant flag snaps the look');
// the real palette (role 14) and the real season core (role 1), when present
if (fs.existsSync(base + '/js/season-palette.js') && fs.existsSync(base + '/shared/seasons.js')) {
  run('js/season-palette.js'); if (!D.seasonLook) run('shared/seasons.js');
  const bad = []; let n = 0;
  for (const map of ['minneapolis', 'hudson', 'savannah', 'phoenix', 'comstock', 'zone']) for (const mo of [0, 3, 6, 9]) {
    const ms = Date.UTC(2026, mo, 15, 19); const cl = D.climateOf(map), se = D.seasonOf(ms), lk = D.seasonLook(map, ms);
    G.seasonApply(lk, map + mo, cl, se); n++;
    for (const k of ['sSnow', 'sAutumn', 'sBare', 'sDry', 'sBloom', 'sWet']) if (!(SU[k].value >= 0 && SU[k].value <= 1)) bad.push(map + mo + k);
    for (const k of ['sGrass', 'sDryC', 'sSnowC', 'sAut0', 'sAut1', 'sAut2', 'sBareC', 'sBloomC']) { const c = SU[k].value; if (!(c.r >= 0 && c.r <= 1 && c.g >= 0 && c.g <= 1 && c.b >= 0 && c.b <= 1) || (c.r + c.g + c.b === 0)) bad.push(map + mo + k); }
    if (map === 'minneapolis' && mo === 0) console.log('  Minneapolis in January: snow ' + SU.sSnow.value + ', bare ' + SU.sBare.value + ', snow colour #' + SU.sSnowC.value.getHexString(T.SRGBColorSpace));
    if (map === 'hudson' && mo === 9) console.log('  Hudson in October: autumn ' + SU.sAutumn.value + ', leaves #' + [SU.sAut0, SU.sAut1, SU.sAut2].map(u => u.value.getHexString(T.SRGBColorSpace)).join(' #'));
  }
  ok(n === 24 && !bad.length, 'with the real palette and season core every map and season gives sane amounts and colours ' + bad.join(' '));
}
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
