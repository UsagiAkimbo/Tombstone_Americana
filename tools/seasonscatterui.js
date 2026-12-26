// role 17's own check of js/season-scatter.js in jsdom (seasonal ground scatter, 0.72): placement, roads, budgets, refresh, indoors.
// Runs without js/seasons-ui.js (the glue would drive the scatter alongside the test). PLOT=<folder> writes top-down PNGs.
// Run beside jsdom@24 and @napi-rs/canvas: node seasonscatterui.js <game folder>
const base = process.argv[2];
if (!base) { console.log('usage: node seasonscatterui.js <game folder>  (from a folder with jsdom@24 and @napi-rs/canvas)'); process.exit(2); }
const fs = require('fs');
const { JSDOM } = require('jsdom');
const { createCanvas } = require('@napi-rs/canvas');
const html = fs.readFileSync(base + '/index.html', 'utf8').replace(/<script[^>]*><\/script>/g, '');
const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.test/' });
const w = dom.window;
w.HTMLCanvasElement.prototype.getContext = function (t) { if (t !== '2d') return null; if (!this._c) { this._c = createCanvas(this.width || 300, this.height || 150); } if (this._c.width !== this.width || this._c.height !== this.height) { this._c.width = this.width; this._c.height = this.height; } const cx = this._c.getContext('2d'); if (!cx._wrapped) { const di = cx.drawImage.bind(cx); cx.drawImage = (im, ...a) => di(im && im._c ? im._c : im, ...a); cx._wrapped = 1; } return cx; };
w.HTMLCanvasElement.prototype.toDataURL = function () { return this._c ? this._c.toDataURL() : 'data:,'; };
const errors = []; w.addEventListener('error', (e) => errors.push((e.filename||'') + ': ' + e.message));
const run = (f) => { const sc = w.document.createElement('script'); sc.textContent = fs.readFileSync(base + '/' + f, 'utf8') + '\n//# sourceURL=' + f; w.document.body.appendChild(sc); };
const order = [...fs.readFileSync(base + '/index.html', 'utf8').matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
for (const f of order) {
  if (/town-gfx\.js$|main\.js$|seasons-ui\.js$/.test(f)) continue;  // the glue would drive the scatter alongside this test
  if (/\/gfx\.js$/.test(f)) { const src = fs.readFileSync(base + '/js/gfx.js', 'utf8'); const a = src.indexOf('class Builder {'), b = src.indexOf('G.Builder = Builder;'); const sc = w.document.createElement('script'); sc.textContent = "const GFX = (() => { const T = THREE; " + src.slice(a, b) + " const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#c8a070'; x.fillRect(0, 0, 64, 64); const scene = new T.Group(); const G = { Builder, scene, zone: new T.Group(), basin: new T.Group(), makeModel: () => new T.Group(), TEXSETS: {}, mapImgs: { zone: c, basin: c }, mapImg: c, dayT: 0.4, mapRev: 0, vegMeshes: [], townLights: [], glowMat: new T.MeshLambertMaterial({ vertexColors: true }), map: 'zone' }; G.windMatFor = (col) => new T.MeshLambertMaterial({ color: col }); G.buildTerrainFor = (hf, colf, group, blds, railZ, map) => { const g = new T.PlaneGeometry(680, 680, 120, 120); g.rotateX(-Math.PI / 2); const p = g.attributes.position, col = new Float32Array(p.count * 3), spl = new Float32Array(p.count * 4), cc = new T.Color(), o4 = [0,0,0,0]; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = hf(x, z); p.setY(i, h); colf(x, z, h, 0.1, cc); col.set([cc.r, cc.g, cc.b], i * 3); G.SPLAT[map](x, z, h, 0.1, o4); spl.set(o4, i * 4); } g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('splat', new T.BufferAttribute(spl, 4)); group.add(new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true }))); }; " + 'const animWolf = () => {}; ' + src.slice(src.indexOf('G.animate = function'), src.indexOf('// ================= effects')) + "return G; })();"; w.document.body.appendChild(sc); continue; }
  run(f);
}
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
ok(!errors.length, 'all interface scripts load' + (errors.length ? ': ' + errors.join(' | ') : ''));
const D = w.eval('WWD'), U = w.eval('UI'), G = w.eval('GFX'), T = w.eval('THREE'), W = w.WWW;
w.eval('var C = window.C');
w.C = { ents: new Map(), you: 1, send: () => {}, me: { id: 1, map: 'minnesota', inst: 0, l: 10 }, self: { x: 0, z: 0, ry: 0 } };
G.preset = { veg: 1, shadows: true }; G.presetName = 'high'; G.cam = new T.PerspectiveCamera(); G.cam.position.set(0, 10, 0);
// role 1's core: the real one when it exists, else a stand-in climate map
if (!D.climateOf && fs.existsSync(base + '/shared/seasons.js')) run('shared/seasons.js');
console.log('  core: ' + (D.seasonLook ? 'shared/seasons.js' : 'stand-in climates'));
if (!D.climateOf) { const CL = { zone: 'desert', phoenix: 'desert', minnesota: 'north', minneapolis: 'north', hudson: 'east', nola: 'gulf' }; D.climateOf = (m) => CL[m] || ((W.ROOMS && W.ROOMS[m]) ? 'indoor' : 'desert'); }
// role 16's models may not exist yet: stand-in packed meshes (a cone of n segments: 2n tris), real ones if present
const useReal = fs.existsSync(base + '/js/season-scatter-model.js');
if (useReal) run('js/season-scatter-model.js');
const fake = (segs, r, h) => { const P = [[0, h, 0]], I = []; for (let i = 0; i < segs; i++) { const a = i / segs * 6.2832; P.push([Math.cos(a) * r, 0, Math.sin(a) * r]); } P.push([0, 0, 0]); const c = P.length - 1; for (let i = 0; i < segs; i++) { const a = 1 + i, b = 1 + (i + 1) % segs; I.push(0, b, a, c, a, b); }
  const mn = [-r, 0, -r], mx = [r, h, r], q = new Uint16Array(P.length * 3); P.forEach((p, i) => { for (let k = 0; k < 3; k++) q[i * 3 + k] = Math.round((p[k] - mn[k]) / (mx[k] - mn[k]) * 65535); });
  const col = new Uint8Array(P.length * 3).fill(200); return { mn, mx, pos: Buffer.from(q.buffer).toString('base64'), col: Buffer.from(col).toString('base64'), idx: Buffer.from(new Uint16Array(I).buffer).toString('base64'), tris: I.length / 3 }; };
w.SEASON_MODELS = w.SEASON_MODELS || {};
const want = { season_snowdrift: [48, 1.2, 0.4], season_leafpile: [55, 0.8, 0.3], season_wildflowers: [60, 0.5, 0.5], season_puddle: [20, 1.1, 0.02], season_tumbleweed: [60, 0.5, 0.9], season_deadgrass: [40, 0.6, 0.5] };
for (const n in want) if (!w.SEASON_MODELS[n]) w.SEASON_MODELS[n] = fake(...want[n]);
console.log('  models: ' + (useReal ? 'role 16 file plus stand-ins for missing' : 'stand-ins') + ': ' + Object.keys(want).map(n => n.slice(7) + ' ' + w.SEASON_MODELS[n].tris).join(', '));
run('js/season-scatter.js');
ok(!errors.length && typeof G.scatterUpdate === 'function' && typeof G.scatterStats === 'function', 'season-scatter.js loads and exposes G.scatterUpdate and G.scatterStats' + (errors.length ? ': ' + errors.join(' | ') : ''));

let clock = 100; G._scatterClock = () => clock;
const upd = (...a) => { G.scatterUpdate(...a); G.scatterFlush(); };
const LOOK = (o) => Object.assign({ snow: 0, autumn: 0, bare: 0, dry: 0, bloom: 0, wet: 0 }, o);
const pieces = () => { const out = []; const m4 = new T.Matrix4(), v = new T.Vector3(), q = new T.Quaternion(), s = new T.Vector3(); for (const m of G.scatterMeshes()) for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, m4); m4.decompose(v, q, s); out.push({ k: m.userData.scatter, x: v.x, y: v.y, z: v.z, s: s.x }); } return out; };
const sig = (P) => P.map(p => p.k + '@' + p.x.toFixed(3) + ',' + p.z.toFixed(3)).sort();
const segDist = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1; let t = ((x - a[0]) * dx + (z - a[1]) * dz) / L; t = Math.max(0, Math.min(1, t)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };

// ---- a real region: Minnesota (north), built from the real page scripts ----
G.ensureRegion('minnesota'); const R = D.REGIONS.minnesota;
const st0 = R.streets && R.streets[0]; const SX = st0 ? (st0.x0 + st0.x1) / 2 : 0, SZ = st0 ? (st0.z1 + 12) : 0;
w.C.self.x = SX; w.C.self.z = SZ; w.C.me.map = 'minnesota';
console.log('  rider in Minnesota at ' + SX.toFixed(0) + ', ' + SZ.toFixed(0) + ' (beside a street of ' + (R.streets || []).length + ')');
const t0 = Date.now(); upd('minnesota', 'winter', LOOK({ snow: 0.85, bare: 0.8 })); const ms = Date.now() - t0;
let S = G.scatterStats(), P = pieces();
ok(S.count > 20 && S.drawCalls >= 1, 'winter in the North lays snowdrifts round the rider (' + S.count + ' pieces, ' + S.drawCalls + ' draw calls, ' + S.tris + ' triangles, ' + ms + ' ms in node, module ' + S.ms + ' ms)');
ok(S.drawCalls <= 4 && S.tris <= 15000, 'within budget on high: <= 4 draw calls and <= 15,000 triangles');
ok(P.every(p => Math.hypot(p.x - SX, p.z - SZ) <= 80.5), 'every piece within the 80-yard ring');
const sp = G.SPLAT.minnesota, o4 = [0, 0, 0, 0];
const offRoad = P.every(p => { const h = W.heightAt('minnesota', p.x, p.z); o4.fill(0); sp(p.x, p.z, h, 0.1, o4); return o4[3] <= 0.3 && !(R.streets || []).some(s => p.x > s.x0 && p.x < s.x1 && p.z > s.z0 && p.z < s.z1) && !(G.ROADS.minnesota || []).some(s => segDist(p.x, p.z, s[0], s[1]) < 4); });
ok(offRoad, 'none on a road or street (splat road weight, street rectangles, road lines)');
ok(P.every(p => !W.blocked(p.x, p.z, 1, 'minnesota') && !(W.insideOf && W.insideOf('minnesota', p.x, p.z))), 'none in a building');
ok(P.every(p => !(W.deepAt && W.deepAt('minnesota', p.x, p.z)) && !(W.fishAt && W.fishAt('minnesota', p.x, p.z))), 'none in water');
ok(P.every(p => p.s < 0.05), 'new pieces start small, to grow in');

clock += 0.5; U.frame(0.016); const mid = pieces(); clock += 0.6; U.frame(0.016); const full = pieces();
ok(mid.some(p => p.s > 0.2 && p.s < 0.8) && full.every(p => p.s > 0.8) && G.scatterStats().fading === 0, 'they grow to full size over about a second through the frame hook, then the hook has nothing to do');
{ const m4 = new T.Matrix4(), v = new T.Vector3(), q = new T.Quaternion(), sc = new T.Vector3(), up = new T.Vector3(); let worst = 0, n = 0; for (const m of G.scatterMeshes()) { if (!/snowdrift|leafpile|puddle/.test(m.userData.scatter)) continue; for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, m4); m4.decompose(v, q, sc); up.set(0, 1, 0).applyQuaternion(q); const h = W.heightAt('minnesota', v.x, v.z), nn = new T.Vector3(-(W.heightAt('minnesota', v.x + 1, v.z) - h), 1, -(W.heightAt('minnesota', v.x, v.z + 1) - h)).normalize(); worst = Math.max(worst, up.angleTo(nn)); n++; } }
  ok(n > 0 && worst < 0.01, 'drifts, leaves and puddles lie tilted to the slope under them (' + n + ' checked)'); }
if (D.seasonLook) { const ms = Date.UTC(2027, 0, 20, 19), L = D.seasonLook('minnesota', ms); upd('minnesota', D.seasonOf(ms), L); clock += 2; U.frame(0.016); const Sx = G.scatterStats(), Px = pieces();
  ok(D.seasonOf(ms) === 'winter' && Sx.count > 20 && Px.filter(p => p.k === 'season_snowdrift').length > Sx.count * 0.6 && Sx.tris <= 15000 && Sx.drawCalls <= 4, 'with the real core\'s look for Minnesota on Jan 20 (snow ' + L.snow + ', wet ' + L.wet + '): mostly snowdrifts (' + Px.filter(p => p.k === 'season_snowdrift').length + ' of ' + Sx.count + '), ' + Sx.drawCalls + ' draw calls, ' + Sx.tris + ' tris');
  const Ld = D.seasonLook('zone', Date.UTC(2027, 6, 10, 19)); ok(Ld.dry > 0 && D.climateOf('zone') === 'desert', 'and the Reach in July reads desert and dry (' + Ld.dry + ')'); }
// determinism
const A = sig(full); G.scatterClear(); upd('minnesota', 'winter', LOOK({ snow: 0.85, bare: 0.8 })); clock += 2; U.frame(0.016);
ok(JSON.stringify(sig(pieces())) === JSON.stringify(A), 'placement is deterministic: cleared and placed again, the same pieces at the same spots');
// refresh only after moving
const b0 = G.scatterStats().builds;
w.C.self.x += 10; upd('minnesota', 'winter', LOOK({ snow: 0.85, bare: 0.8 })); w.C.self.x += 10; upd('minnesota', 'winter', LOOK({ snow: 0.85, bare: 0.8 }));
ok(G.scatterStats().builds === b0, 'moving 10 and then 20 yards does not refresh');
w.C.self.x += 8; upd('minnesota', 'winter', LOOK({ snow: 0.85, bare: 0.8 }));
const P2 = pieces();
ok(G.scatterStats().builds === b0 + 1, 'past 25 yards it refreshes once');
const fullMap = new Map(full.map(p => [p.k + '@' + p.x.toFixed(3) + ',' + p.z.toFixed(3), p]));
const shared = P2.filter(p => fullMap.has(p.k + '@' + p.x.toFixed(3) + ',' + p.z.toFixed(3)));
ok(shared.length > P2.length * 0.3 && shared.every(p => p.s > 0.8), 'pieces still in the ring stay where they were and keep their size (' + shared.length + ' of ' + P2.length + '); only new ones grow in');
w.C.self.x -= 28; upd('minnesota', 'winter', LOOK({ snow: 0.85, bare: 0.8 })); clock += 2; U.frame(0.016);
ok(JSON.stringify(sig(pieces())) === JSON.stringify(A), 'back at the start by another path, the same layout');
// look changes
upd('minnesota', 'autumn', LOOK({ autumn: 0.9, dry: 0.2 })); clock += 2; U.frame(0.016);
P = pieces(); const leaves = P.filter(p => p.k === 'season_leafpile');
ok(leaves.length > 5 && P.every(p => p.k !== 'season_snowdrift'), 'autumn: leaf piles (' + leaves.length + '), no snow');
// leaf piles near trees
const treePts = []; G.regionGroups.minnesota.traverse(o => { if (o.isInstancedMesh && o.count && (typeof o.userData.tree === 'string' || o.userData.tall) && !o.userData.scatter) { const a = o.instanceMatrix.array; for (let i = 0; i < o.count; i++) treePts.push([a[i * 16 + 12], a[i * 16 + 14]]); } });
const nt = (p) => Math.min(...treePts.map(t => Math.hypot(t[0] - p.x, t[1] - p.z)));
const nearShare = leaves.length ? leaves.filter(p => nt(p) < 14).length / leaves.length : 0;
ok(treePts.length > 0 && nearShare > 0.6, 'leaf piles lie mostly under and near trees (' + Math.round(nearShare * 100) + '% within 14 yards of one of ' + treePts.length + ' trees)');
upd('minnesota', 'spring', LOOK({ bloom: 1, wet: 0.8 })); clock += 2; U.frame(0.016); P = pieces();
const pud = P.filter(p => p.k === 'season_puddle');
ok(P.some(p => p.k === 'season_wildflowers') && pud.length > 0, 'spring rain: wildflowers and puddles (' + P.filter(p => p.k === 'season_wildflowers').length + ' and ' + pud.length + ')');
ok(pud.every(p => { const h = W.heightAt('minnesota', p.x, p.z); return Math.hypot(W.heightAt('minnesota', p.x + 1, p.z) - h, W.heightAt('minnesota', p.x, p.z + 1) - h) <= 0.2; }), 'puddles only on flat ground');
// all six kinds wanted at once: still at most 4 draw calls
D.weatherNow = () => ({ k: 'dust', i: 1 });
upd('minnesota', 'summer', LOOK({ snow: 0.3, autumn: 1, bloom: 1, dry: 1, wet: 1 })); S = G.scatterStats();
ok(S.drawCalls <= 4 && S.tris <= 15000, 'every kind wanted at once still draws at most 4 kinds and 15,000 triangles (' + S.drawCalls + ', ' + S.tris + ')');
delete D.weatherNow;
// presets
G.preset = { veg: 0.7, shadows: true }; G.presetName = 'medium'; upd('minnesota', 'winter', LOOK({ snow: 1 })); const Smed = G.scatterStats();
G.preset = { veg: 1, shadows: true }; G.presetName = 'high'; upd('minnesota', 'winter', LOOK({ snow: 1 })); const Shi = G.scatterStats();
ok(Smed.tris <= 10500 && Smed.count <= Shi.count, 'medium preset: fewer (' + Smed.count + ' pieces, ' + Smed.tris + ' tris vs high ' + Shi.count + ', ' + Shi.tris + ')');
G.preset = { veg: 0.4, shadows: false }; G.presetName = 'low'; upd('minnesota', 'winter', LOOK({ snow: 1 }));
ok(G.scatterStats().count === 0 && G.scatterStats().drawCalls === 0, 'low preset: none');
G.preset = { veg: 1, shadows: true }; G.presetName = 'high'; G.cam = new T.PerspectiveCamera(); G.cam.position.set(0, 10, 0);
// indoors
upd('minnesota', 'winter', LOOK({ snow: 1 })); ok(G.scatterStats().count > 0, 'back on high, the snow is back');
w.C.me.inst = 7001; upd('minnesota', 'winter', LOOK({ snow: 1 }));
ok(G.scatterStats().count === 0 && G.scatterStats().drawCalls === 0, 'in an instance (C.me.inst) there is none');
upd(null, 'winter', LOOK({ snow: 1 })); ok(G.scatterStats().count === 0, 'a null map (role 12\'s word for indoors) clears it'); upd('minnesota', 'winter', LOOK({ snow: 1 }));
w.C.me.inst = 0; const room = Object.keys(W.ROOMS || {})[0]; w.C.me.map = room; upd(room, 'winter', LOOK({ snow: 1 }));
ok(room && G.scatterStats().count === 0, 'on an indoor map (' + room + ', climate ' + D.climateOf(room) + ') there is none');
// the Reach (desert, no G.SPLAT.zone): summer tumbleweeds and dead grass, off Saltlick's streets and the coach roads
w.C.me.map = 'zone'; w.C.self.x = W.TOWN.x + 40; w.C.self.z = W.TOWN.z + 20;
upd('zone', 'summer', LOOK({ dry: 1 })); clock += 2; U.frame(0.016); P = pieces();
const coach = []; if (D.COACH) { const H = D.COACH.saltlick || { x: 48, z: 110 }; for (const k in D.COACH) { if (k === 'saltlick') continue; const Aa = D.COACH[k]; const pts = [[Aa.x, Aa.z]].concat(Aa.road || [], [[H.x, H.z]]); for (let i = 1; i < pts.length; i++) coach.push([pts[i - 1], pts[i]]); } }
ok(P.length > 10 && P.some(p => p.k === 'season_deadgrass'), 'the Reach in summer: dead grass (' + P.filter(p => p.k === 'season_deadgrass').length + ') and tumbleweeds (' + P.filter(p => p.k === 'season_tumbleweed').length + ')');
ok(P.every(p => !W.blocked(p.x, p.z, 1, 'zone') && !(Math.abs(p.z - 100) < 7 && Math.abs(p.x) < 64) && !coach.some(s => segDist(p.x, p.z, s[0], s[1]) < 3.6)), 'none on Saltlick\'s main street, the coach roads or in a building');
// timing over many refreshes
const hr = () => Number(process.hrtime.bigint()) / 1e6;
let worst = 0, worstF = 0, frames = 0, deferred = 0; const times = [], ftimes = []; for (let i = 0; i < 20; i++) { w.C.self.x += 26 * (i < 10 ? 1 : -1); const a = hr(); G.scatterUpdate('zone', 'summer', LOOK({ dry: 1 })); times.push(hr() - a); worst = Math.max(worst, hr() - a);
  if (G.scatterStats().pending) deferred++; let n = 0; while (G.scatterStats().pending && n < 200) { const b = hr(); G._scatterFrame(); ftimes.push(hr() - b); worstF = Math.max(worstF, hr() - b); n++; } frames = Math.max(frames, n); }
if (process.env.TIMES) console.log("  refresh ms: " + times.map(x => x.toFixed(1)).join(" ")); const med = (a) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[b.length >> 1] : 0; };
const load = require('os').loadavg()[0].toFixed(1);
ok(med(times) < 8 && med(ftimes) < 4 && deferred > 0, 'a refresh is cheap (load average ' + load + ' on ' + require('os').cpus().length + ' cores while measuring): ' + deferred + ' of 20 refreshes handed new ground to the frame hook; median of 20 refresh calls ' + med(times).toFixed(1) + ' ms (worst ' + worst.toFixed(1) + ', a garbage collection can land in it), frame-hook slices median ' + med(ftimes).toFixed(1) + ' ms (worst ' + worstF.toFixed(1) + '), new ground done within ' + frames + ' frames (node)');
// no models: nothing breaks
const keep = w.SEASON_MODELS; w.SEASON_MODELS = undefined; G.scatterUpdate('zone', 'summer', LOOK({ dry: 1 })); ok(G.scatterStats().count === 0, 'without the model file there is simply no scatter'); w.SEASON_MODELS = keep;
if (process.env.PLOT) { const { createCanvas: cc } = require('@napi-rs/canvas'); const plot = (map, px, pz, season, look, file) => { w.C.me.map = map; w.C.self.x = px; w.C.self.z = pz; G.scatterClear(); upd(map, season, look); clock += 2; U.frame(0.016);
  const S2 = 4, N = 180, cv = cc(N * S2, N * S2), x = cv.getContext('2d'), sp2 = G.SPLAT[map], o = [0,0,0,0];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const X = px - 90 + i, Z = pz - 90 + j; let col = '#5a6b3a'; if (W.blocked(X, Z, 0, map)) col = '#a33'; else if (W.deepAt && W.deepAt(map, X, Z)) col = '#246'; else if (sp2) { o.fill(0); sp2(X, Z, W.heightAt(map, X, Z), 0.1, o); if (o[3] > 0.3) col = '#998'; else if (o[0] > 0.5) col = '#776'; } x.fillStyle = col; x.fillRect(i * S2, j * S2, S2, S2); }
  const C2 = { season_snowdrift: '#fff', season_leafpile: '#e70', season_wildflowers: '#f4f', season_deadgrass: '#dc6', season_tumbleweed: '#851', season_puddle: '#6af' };
  for (const p of pieces()) { x.fillStyle = C2[p.k]; x.beginPath(); x.arc((p.x - px + 90) * S2, (p.z - pz + 90) * S2, 3, 0, 6.3); x.fill(); }
  x.strokeStyle = '#ff0'; for (const r of (G.STREETS[map] || [])) x.strokeRect((r.x0 - px + 90) * S2, (r.z0 - pz + 90) * S2, (r.x1 - r.x0) * S2, (r.z1 - r.z0) * S2);
  x.strokeStyle = '#000'; x.beginPath(); x.arc(90 * S2, 90 * S2, 80 * S2, 0, 6.3); x.stroke(); x.fillStyle = '#000'; x.fillRect(90 * S2 - 3, 90 * S2 - 3, 6, 6);
  fs.writeFileSync(process.env.PLOT + '/' + file, cv.toBuffer('image/png')); };
  plot('minnesota', -30, -133, 'winter', LOOK({ snow: 0.85, bare: 0.9, dry: 0.5 }), 'scatter_minnesota_winter.png');
  plot('minnesota', -30, -133, 'autumn', LOOK({ autumn: 0.9, bare: 0.3, dry: 0.35, wet: 0.6 }), 'scatter_minnesota_autumn_rain.png'); }
ok(!errors.length, 'no errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
