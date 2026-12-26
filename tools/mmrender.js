// Renders the 0.28 minimap in node (napi canvas) for several situations and checks what it shows.
const base = process.argv[2], outDir = process.argv[3];
const { createCanvas } = require('@napi-rs/canvas');
const fs = require('fs'), path = require('path');
const S = require(base + '/shared/sim.js');
for (const f of ['content','prof','mounts','rep','social','market','pvp','ach','basin','works','loot','cook','calling','town','townsfolk','smith']) require(base + '/shared/' + f + '.js');
global.window = global; global.WWD = S.D; global.WWW = S.W; const D = S.D, W = S.W;
global.document = { createElement: () => createCanvas(1, 1), addEventListener() {} };
global.performance = global.performance || { now: () => Date.now() };
class Color { constructor() { this.r = this.g = this.b = 0; } setRGB(r, g, b) { this.r = r; this.g = g; this.b = b; return this; } lerp(c, t) { this.r += (c.r - this.r) * t; this.g += (c.g - this.g) * t; this.b += (c.b - this.b) * t; return this; } }
const cb = new Color();
function groundCol(x, z, h, slope, out) {
  const n = W.noise(x / 14, z / 14) * 0.5 + W.noise(x / 3, z / 3) * 0.15, sc = W.scorch(x, z);
  let c = out.setRGB(0.78 + n * 0.08, 0.6 + n * 0.07, 0.4 + n * 0.05);
  if (h > 8 || slope > 0.7) c.lerp(cb.setRGB(0.62, 0.38, 0.24), Math.min(1, Math.max((h - 8) / 18, (slope - 0.7) * 2)));
  if (slope > 1.2) c.lerp(cb.setRGB(0.5, 0.3, 0.2), 0.5);
  const scrub = Math.max(0, W.noise(x / 25 + 40, z / 25)) * (1 - sc); c.lerp(cb.setRGB(0.58, 0.58, 0.36), scrub * 0.45);
  c.lerp(cb.setRGB(0.34, 0.33, 0.3), sc * 0.75);
  const town = W.ss(60, 30, Math.hypot(x - W.TOWN.x, z - W.TOWN.z - 5)); c.lerp(cb.setRGB(0.6, 0.47, 0.33), town * 0.6);
  return c;
}
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
// bake the map image
eval(fs.readFileSync(base + '/js/minimap-bake.js', 'utf8'));
const roads = []; { const H = D.COACH.saltlick; for (const k in D.COACH) { if (k === 'saltlick') continue; const A = D.COACH[k]; const pts = [[A.x, A.z]].concat(A.road || [], [[H.x, H.z]]); for (let i = 1; i < pts.length; i++) roads.push([pts[i - 1], pts[i]]); } }
let img = null; const t0 = Date.now();
const job = MMBAKE.job({ N: 512, hf: W.zoneHeight, colf: groundCol, Color, blds: W.BUILDINGS, railZ: 140, streets: [{ x0: -64, x1: 64, z0: 93, z1: 107 }], roads, done: (c) => { img = c; } });
let steps = 0, worst = 0; while (!job.step(4)) { steps++; }
ok(!!img && img.width === 512, `map image baked: 512 px in ${steps} slices, ${Date.now() - t0} ms total in node`);
fs.writeFileSync(path.join(outDir, 'bake-zone.png'), img.toBuffer('image/png'));
global.GFX = { mapImgs: { zone: img }, mapImg: img, dayT: 0.72, mapRev: 1 };
// a client state
const w = new S.World();
global.C = { ents: new Map(), you: 1, me: null, self: null };
const Q = D.Q;
global.UI = { esc: (s) => String(s), zoneName: (x, z) => (W.areaName && W.areaName(C.me.map, x, z)) || (Math.hypot(x - W.TOWN.x, z - W.TOWN.z) < 70 ? 'Saltlick' : W.scorch(x, z) > 0.5 ? 'The Scorch' : 'Sundown Reach'),
  npcMark(e) { if (e.info.k !== 'n') return ''; const ty = e.info.ty; for (const id in C.me.q) if (D.QUESTS[id].giver === ty && Q.complete({ quests: C.me.q }, id)) return '?';
    const ch = { quests: C.me.q, qdone: C.me.qd, lvl: C.me.l }; for (const id of D.QUEST_ORDER) if (D.QUESTS[id].giver === ty && Q.canTake(ch, id)) return '!';
    const T = D.CALLING_TRAINER_BY[ty]; if (T) return T.calling === C.me.cls && C.trainable ? '⚔!' : '⚔'; return ''; } };
global.LS = { m: {}, get(k) { return this.m[k] || null; }, set(k, v) { this.m[k] = String(v); } };
eval(fs.readFileSync(base + '/js/minimap.js', 'utf8'));
const MM = window.MINIMAP;
function setMe(o) { C.me = Object.assign({ id: 1, cls: 'gunslinger', l: 3, q: {}, qd: {}, map: 'zone', party: null }, o.me); C.self = Object.assign({ x: 0, z: 96, ry: 0 }, o.self); C.ents = new Map(); for (const e of o.ents || []) C.ents.set(e.id, e); }
function scene(name, o, check) {
  setMe(o); Object.assign(MM.state, { z: 3, trk: {}, rot: 0, h24: 0, tq: '' }, o.st || {});
  const out = createCanvas(216, 250), x = out.getContext('2d');
  x.fillStyle = '#7a6448'; x.fillRect(0, 0, 216, 250);
  const fr = createCanvas(432, 432); MM.drawFrame(fr);
  const mc = createCanvas(352, 352), mx = mc.getContext('2d'); mx.setTransform(2, 0, 0, 2, 0, 0);
  const list = MM.collect(); const r = MM.render(mx, { now: 1, list });
  x.drawImage(mc, 20, 46, 176, 176); x.drawImage(fr, 0, 26, 216, 216);
  const p = MM.place(); x.font = 'bold 13px Georgia'; x.textAlign = 'center'; x.fillStyle = '#3a2412'; x.fillRect(22, 0, 172, 22); x.fillStyle = p.col; x.fillText(p.n, 108, 15);
  x.fillStyle = '#d9a94c'; x.fillRect(80, 222, 56, 16); x.fillStyle = '#2a1806'; x.font = 'bold 11px Georgia'; x.fillText(MM.clock(GFX.dayT), 108, 234);
  for (const [bx, by] of [[37, 37], [179, 37], [203, 142], [193, 170]]) { x.beginPath(); x.arc(bx, by + 26, 12, 0, 6.283); x.fillStyle = '#c89a44'; x.fill(); x.strokeStyle = '#1e1204'; x.stroke(); }
  const big = createCanvas(432, 500), bx2 = big.getContext('2d'); bx2.imageSmoothingEnabled = true; bx2.drawImage(out, 0, 0, 432, 500);
  fs.writeFileSync(path.join(outDir, name + '.png'), big.toBuffer('image/png'));
  check(list, r, p);
}
const npc = (id, ty, x, z, extra) => Object.assign({ id, x, z, info: Object.assign({ k: 'n', ty, n: ty, ti: '' }, extra || {}), s: { f: 0 } });
const mob = (id, x, z) => ({ id, x, z, info: { k: 'm', ty: 'coyote', n: 'Dust Coyote' }, s: { f: 0 } });
// 1: a new rider in Saltlick: only quest givers
scene('01-town-new', { me: { l: 1 }, self: { x: 0, z: 96, ry: 0 }, ents: [npc(10, 'hob', 12, 79), npc(11, 'lupe', -37, 104, { v: 1 }), npc(12, 'ivory', -24, 73), mob(13, 10, 120)] }, (L, r, p) => {
  ok(L.marks.some(m => m.ic === '!'), 'new rider sees a ! quest giver');
  ok(!L.marks.some(m => ['vendor', 'trainer', 'travel', 'bank', 'auction', 'coach', 'mail'].includes(m.ic)), 'no vendors, trainers, travel or bank markers while tracking is off');
  ok(!L.marks.some(m => m.tip.includes('ivory') || m.tip.includes('Ivory')), 'ordinary townsfolk are hidden');
  ok(p.n === 'Saltlick' && p.col === '#8ee88a', 'zone name Saltlick in town green');
});
// 2: tracking everything on, at zoom in
scene('02-town-tracking', { me: { l: 5 }, self: { x: 4, z: 100, ry: 1.2 }, st: { z: 4, trk: { vendor: 1, trainer: 1, travel: 1, bank: 1 } }, ents: [npc(11, 'lupe', -20, 104, { v: 1 })] }, (L) => {
  for (const k of ['vendor', 'trainer', 'travel', 'bank', 'auction', 'coach', 'mail']) ok(L.marks.some(m => m.ic === k), 'tracking shows ' + k);
  ok(L.marks.some(m => m.ic === 'vendor' && m.tip.includes('lupe')), 'the walking tamale seller shows as a vendor where she is now');
});
// 3: a quest in progress, area off the map -> edge arrow; spikes on the ground nearby
const qs = { coyotes: [3] };
scene('03-quest-arrow', { me: { l: 2, q: qs }, self: { x: 0, z: 96, ry: 2.5 }, ents: [] }, (L, r) => {
  ok(L.areas.length === 1 && L.arrow && !L.arrow.done, 'active quest gives an area and a tracked target');
  ok(r.hits.some(h => /yards away/.test(h.tip)), 'edge arrow drawn for the off-map quest area, with its distance');
});
scene('04-quest-area', { me: { l: 2, q: { coyotes: [3], spikes: [1] } }, self: { x: 70, z: 160, ry: 0 }, ents: [{ id: 30, x: 92, z: 150, info: { k: 'o', ty: 'spike', n: 'Rail Spike' }, s: { on: 1, f: 0 } }, { id: 31, x: 60, z: 150, info: { k: 'o', ty: 'copper', n: 'Copper Vein' }, s: { on: 1, f: 0 } }] }, (L) => {
  ok(L.marks.some(m => m.ic === 'pickup'), 'a rail spike you still need shows as a quest item');
  ok(!L.marks.some(m => m.ic === 'ore'), 'ore hidden while ore and herbs tracking is off');
  ok(L.areas.length === 2, 'both quest areas drawn');
});
// 5: quest complete -> turn-in ? at the giver; tracked quest picked in the tracker
scene('05-turn-in', { me: { l: 3, q: { coyotes: [8] } }, self: { x: 0, z: 150, ry: 3.1 }, st: { tq: 'coyotes', z: 2 }, ents: [] }, (L) => {
  ok(L.marks.some(m => m.ic === '?'), 'finished quest shows ? at the giver');
  ok(L.arrow && L.arrow.done, 'tracked finished quest points at the giver');
});
// 6: indoors in the saloon
const sal = W.FLOORS.zone.find(B => B.kind === 'saloon');
scene('06-indoors-saloon', { me: { l: 3 }, self: { x: sal.cx, z: sal.cz + 1, ry: 0.4 }, ents: [] }, (L, r, p) => {
  ok(!!r.inB && p.n === 'The Last Lantern', 'inside the saloon the minimap shows its floor plan and name (' + p.n + ')');
});
// 7: underground with a posse
const dun = D.DUNGEONS.deep, st0 = dun.start;
scene('07-deep-party', { me: { l: 9, map: 'deep', party: { m: [{ i: 1, n: 'Me' }, { i: 40, n: 'Bram' }, { i: 41, n: 'Ada' }] } }, self: { x: st0.x, z: st0.z, ry: 0 },
  ents: [{ id: 40, x: st0.x + 8, z: st0.z + 6, info: { k: 'p', ty: 'player', n: 'Bram' }, s: { f: 0 } }, { id: 41, x: st0.x + 120, z: st0.z + 10, info: { k: 'p', ty: 'player', n: 'Ada' }, s: { f: 0 } }] }, (L, r, p) => {
  ok(L.party.length === 2, 'posse members on the map');
  ok(p.n === 'The Hollow Deep', 'dungeon name shows (' + p.n + ')');
});
// 8: battleground
scene('08-gallows', { me: { l: 6, bg: { team: 0, pts: [[0, 1], [-1, 0], [1, 1]] } }, self: { x: 150, z: -100, ry: 0 }, st: { z: 1 }, ents: [] }, (L, r, p) => {
  ok(L.flags.length === 5, 'three flags and two camps on the battleground');
  ok(p.n === D.BG.n, 'battleground name shows');
});
// 9: rotate mode, zoomed out, nodes on
scene('09-rotate-nodes', { me: { l: 5 }, self: { x: 20, z: -130, ry: 0.9 }, st: { rot: 1, z: 0, trk: { nodes: 1 } }, ents: [{ id: 50, x: 26, z: -136, info: { k: 'o', ty: 'copper', n: 'Copper Vein' }, s: { on: 1 } }, { id: 51, x: 14, z: -120, info: { k: 'o', ty: 'sage', n: 'Desert Sage' }, s: { on: 1 } }, { id: 52, x: 0, z: -125, info: { k: 'o', ty: 'copper', n: 'Copper Vein' }, s: { on: 0 } }] }, (L) => {
  ok(L.marks.filter(m => m.ic === 'ore').length === 1 && L.marks.some(m => m.ic === 'herb'), 'ore and herbs tracking shows nodes that can be gathered, not spent ones');
  ok(L.marks.some(m => m.ic === 'door'), 'the mine door shows as contextual navigation');
});
// 10: calling trainer with new skills
C.trainable = true;
scene('10-trainer-ready', { me: { l: 4, cls: 'gunslinger' }, self: { x: -10, z: 96, ry: 0 }, ents: [] }, (L) => {
  ok(L.marks.some(m => m.ic === 'trainer!'), 'your Calling trainer shows when you have skills to learn, even with tracking off');
  ok(L.marks.filter(m => m.ic === 'trainer!').length === 1, 'only your own Calling trainer shows');
});
C.trainable = false;
// zoom and settings persistence
MM.state.z = 3; ok(MM.zoomBy(1) && MM.state.z === 4, 'zoom in works'); MM.zoomBy(5); ok(MM.state.z === 5, 'zoom stops at the closest level'); MM.zoomBy(-9); ok(MM.state.z === 0, 'zoom stops at the farthest level');
ok(/"z":0/.test(LS.get('sundown.minimap.v1')), 'zoom is saved');
MM.state.h24 = 1; ok(MM.clock(0.75) === '18:00', '24-hour clock'); MM.state.h24 = 0; ok(MM.clock(0.75) === '6:00 pm', '12-hour clock');
// basin uses its own image name and colours
setMe({ me: { l: 12, map: 'basin' }, self: { x: 0, z: 165 } }); ok(MM.place().n === 'Cinder Gap', 'basin town name');
// speed: collect + render per call
setMe({ me: { l: 5, q: { coyotes: [2], spikes: [1] } }, self: { x: 0, z: 100 } }); Object.assign(MM.state, { trk: { vendor: 1, trainer: 1, travel: 1, bank: 1, nodes: 1 }, z: 3 });
const mc = createCanvas(352, 352), mx = mc.getContext('2d'); mx.setTransform(2, 0, 0, 2, 0, 0);
let t1 = process.hrtime.bigint(); for (let i = 0; i < 300; i++) MM.render(mx, { now: i / 30 }); const ms = Number(process.hrtime.bigint() - t1) / 1e6 / 300;
ok(ms < 2.5, `one minimap draw takes ${ms.toFixed(2)} ms on this CPU renderer (budget 2.5 ms; it draws at most 30 times a second)`);
console.log(failed ? failed + ' FAILED' : 'ALL PASS');
process.exit(failed ? 1 : 0);
