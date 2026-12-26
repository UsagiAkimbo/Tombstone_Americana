// SUNDOWN REACH - 0.58: Fishing, the WoW way with a frontier hook. Every rider can fish (like cooking, it needs no
// trainer): face the water and press R to cast a line, watch the bobber, and press R again when it goes under. Too
// soon and you spook it; too late and it gets away. Every water has its own fish, from Hudson shad and Okefenokee
// bowfin to Red River goldeye, Sea Island red drum, Delta paddlefish and blind cavefish under the Bowery, and the
// deeper the country the harder the fishing. Schools of fish break the surface here and there (cast into one for the
// better fish); every region keeps one fish of legend that only bites in a school, and the water gives up junk,
// curios and the odd wonder. Every catch is weighed, and the journal keeps your biggest. Worms from the chuckwagons
// make the fish bite sooner. Fish cook into regional dishes (Planked Hudson Shad, Catfish Courtbouillon, Lutefisk,
// Shore Lunch Walleye, Paddlefish Caviar). The Reach and the basin are dry country: the nearest water is the Salt
// River at Phoenix.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const CMD = World.commands = World.commands || {};
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };

D.PROFS.fishing = { n: 'Fishing', gather: true, fish: true, d: 'Cast a line in any water (R), and reel in (R) when the bobber goes under. No trainer needed.' };

// ---------------- the fish ----------------
// id: [name, pounds low, pounds high, value]
const FISH = {
  catfish: ['Channel Catfish', 1, 15, 4], bullhead: ['Brown Bullhead', 0.5, 3, 2], gar: ['Longnose Gar', 2, 20, 4], algar: ['Alligator Gar', 20, 180, 16],
  bass: ['Largemouth Bass', 1, 10, 5], smallmouth: ['Smallmouth Bass', 1, 6, 5], bluegill: ['Bluegill', 0.2, 1.5, 2], crappie: ['Crappie', 0.3, 3, 3],
  perch: ['Yellow Perch', 0.2, 2, 3], pike: ['Northern Pike', 2, 25, 7], muskie: ['Muskellunge', 8, 50, 15], walleye: ['Walleye', 1, 12, 7],
  whitefish: ['Lake Whitefish', 1, 8, 6], laketrout: ['Lake Trout', 3, 40, 9], sturgeon: ['Lake Sturgeon', 20, 150, 18], brooktrout: ['Brook Trout', 0.3, 4, 6],
  shad: ['American Shad', 1, 6, 5], pickerel: ['Chain Pickerel', 0.5, 5, 4], bowfin: ['Bowfin', 1, 12, 4], redfish: ['Red Drum', 3, 40, 8],
  flounder: ['Southern Flounder', 1, 10, 6], sheepshead: ['Sheepshead', 1, 12, 5], mullet: ['Striped Mullet', 0.5, 5, 3], pikeminnow: ['Colorado Pikeminnow', 2, 60, 10],
  sucker: ['Desert Sucker', 0.5, 3, 2], paddlefish: ['Paddlefish', 10, 120, 16], goldeye: ['Goldeye', 0.5, 3, 4], cavefish: ['Blind Cavefish', 0.1, 0.5, 12],
  eel: ['American Eel', 1, 8, 5], cutthroat: ['Lahontan Cutthroat Trout', 1, 18, 8], carp: ['Common Carp', 2, 40, 3], striper: ['Striped Bass', 3, 50, 9],
  atlsturgeon: ['Atlantic Sturgeon', 20, 300, 20],
  pupfish: ['Salt Creek Pupfish', 0.01, 0.05, 14], mosquitofish: ['Ranch Pond Mosquitofish', 0.01, 0.04, 6], bullhead: ['Black Bullhead', 0.5, 3, 4],
};
D.MATS.fish = { n: 'Any Fresh Fish', v: 0, icon: '🐟', col: '#8ab0c0', virtual: true };
D.FISH = {};
for (const id in FISH) { const [n, lo, hi, v] = FISH[id]; D.FISH['f_' + id] = { n, lb: [lo, hi], v }; D.MATS['f_' + id] = { n, v, icon: '🐟', col: '#8ab0c0', food: 1, as: 'fish', fish: 1 }; }
// the fillets off a skinned gar or catfish count as fish too
if (D.MATS.garfillet) D.MATS.garfillet.as = 'fish'; else D.MATS.garfillet = { n: 'Gar Fillet', v: 5, icon: '🐟', col: '#c0b090', food: 1, as: 'fish' };
if (D.MATS.catfillet) D.MATS.catfillet.as = 'fish'; else D.MATS.catfillet = { n: 'Catfish Fillet', v: 5, icon: '🐟', col: '#c0b090', food: 1, as: 'fish' };
// a fish of legend in every region: [name, pounds low, high, the tale]
const LEGEND = {
  phoenix: ['The Salt River Salmon', 60, 95, 'A pikeminnow as long as a canoe. The Pima fishermen say it was old when the canals were dug.'],
  hudson: ['The Kaatskill Grandfather Trout', 9, 16, 'It has watched the ninepin men bowl for two hundred years and it is not impressed.'],
  bayou: ['The Fifolet Choupique', 18, 30, 'A bowfin that glows like a swamp light. Cajun fishermen cross themselves and cut the line. You didn\'t.'],
  prairie: ['Old Starved Rock Flathead', 60, 110, 'A catfish big enough to swallow a dog. It lives under the rock where the Illini starved, and it is always hungry.'],
  minnesota: ['The Rum River Ghost Pike', 30, 48, 'Pale as birch bark. The Swedes say it was a troll once, and it still won\'t cross running water.'],
  georgia: ['The Ogeechee Haint-Bass', 14, 22, 'Every porch on the river is painted haint blue because of this fish. It doesn\'t seem to mind.'],
  pines: ['The Leeds Point Pickerel', 9, 15, 'It has hooves. Nobody can say how. The Pineys won\'t eat it.'],
  okefenokee: ['The Neverwet Bowfin', 20, 32, 'The water slides off it like off the golden club. It comes up out of the river dry.'],
  redriver: ['The Pembina Goldeye King', 6, 9, 'The Métis boatmen tell of a goldeye with a red eye that leads the sturgeon. Here it is.'],
  lakeshore: ['Old Sturgeon of St. Joseph', 180, 260, 'Older than the lighthouse and twice as bright in the eye. The lake gave it up. The lake will want it back.'],
  atchafalaya: ['Ol\' Bayou Chene Gar', 190, 300, 'It has eaten three pirogues and a priest\'s hat. The parish will talk about this for years.'],
  bowery: ['The Croton Aqueduct Albino Eel', 30, 55, 'White as a candle, eyeless, and longer than a horsecar. It came down the aqueduct in \'42 and never left.'],
  seaislands: ['The Wrecker\'s Drum', 60, 90, 'A red drum with a Spanish doubloon in its gut, or so the old men on Hog Hammock swear.'],
  boundary: ['The Old Lady of Vermilion Lake', 55, 80, 'A muskellunge the voyageurs left offerings for. She has a crooked jaw from a hook in 1812.'],
  littleegypt: ['The Cave-in-Rock Blind King', 2, 4, 'A cavefish the size of a trout. The river pirates of Cave-in-Rock said it guarded their silver.'],
  comstock: ['Old Lahontan, the Cutthroat King', 30, 45, 'A cutthroat trout as long as a man\'s leg, down from Pyramid Lake. The Paiute fishermen at the lake knew him. He has come up the Carson for the Black Noon.'],
  deathvalley: ['The Devils Hole Pupfish', 0.5, 1.2, 'A pupfish as long as your hand, blue as the water in the one deep hole in the Amargosa it lives in. It has lived there since the valley was a lake. It came up into Salt Creek the day the noon went black, and it will not go back until the noon is white.'],
  altamaha: ['Old Shellback, the Altamaha Sturgeon', 220, 360, 'An Atlantic sturgeon as long as a bateau, with plates on her back like a gator\'s. The raftsmen say she was old when Oglethorpe came. She has come up out of the sound since the black water.'],
  tombstone: ['The Quicksilver Pikeminnow', 45, 80, 'It swims up from Charleston\'s mill race, bright as the quicksilver they spill there. The millhands say it carries the town\'s luck.'],
  delta: ['The Crossroads Catfish', 90, 160, 'It struck a deal with the man at the crossroads. Now nothing can catch it. Except you, apparently.'],
};
for (const map in LEGEND) { const [n, lo, hi, d] = LEGEND[map]; D.FISH['lg_' + map] = { n, lb: [lo, hi], v: 150, legend: map, d }; D.MATS['lg_' + map] = { n, v: 150, icon: '🐟', col: '#ffd060', legend: map, d }; }
// waters: [the fish and how common, how hard the fishing is]. Cities have their own.
D.WATERS = {
  phoenix: [{ sucker: 4, pikeminnow: 2, catfish: 3, bass: 1 }, 1],
  hudson: [{ shad: 4, brooktrout: 3, smallmouth: 3, eel: 2, perch: 2, striper: 1, sturgeon: 0.3 }, 1],
  bayou: [{ catfish: 4, bowfin: 3, bass: 2, bluegill: 3, gar: 2, redfish: 1 }, 1],
  prairie: [{ catfish: 4, bluegill: 3, crappie: 3, bass: 2, carp: 2, gar: 1 }, 1],
  minnesota: [{ walleye: 4, pike: 3, perch: 3, crappie: 2, muskie: 0.4 }, 1],
  georgia: [{ bass: 3, catfish: 3, bluegill: 3, bowfin: 1, shad: 1 }, 1],
  pines: [{ pickerel: 4, perch: 3, bluegill: 2, eel: 2, bass: 1 }, 2],
  okefenokee: [{ bowfin: 4, pickerel: 3, bass: 2, catfish: 2, gar: 1 }, 2],
  redriver: [{ goldeye: 4, walleye: 3, catfish: 3, pike: 2, sturgeon: 0.4 }, 2],
  lakeshore: [{ perch: 4, whitefish: 3, laketrout: 2, smallmouth: 2, sturgeon: 0.5 }, 2],
  atchafalaya: [{ catfish: 4, gar: 3, bowfin: 2, crappie: 2, algar: 0.6 }, 2],
  bowery: [{ carp: 4, eel: 4, catfish: 2, cavefish: 0.8 }, 3],
  seaislands: [{ redfish: 4, flounder: 3, sheepshead: 3, mullet: 3, striper: 1 }, 3],
  boundary: [{ walleye: 3, pike: 3, laketrout: 3, whitefish: 2, muskie: 0.7 }, 3],
  littleegypt: [{ catfish: 4, crappie: 3, bass: 2, paddlefish: 0.6, cavefish: 0.6 }, 3],
  delta: [{ catfish: 5, gar: 2, crappie: 2, paddlefish: 0.6, algar: 0.6 }, 3],
  tombstone: [{ sucker: 4, pikeminnow: 2, catfish: 3, bass: 1 }, 3],
  comstock: [{ cutthroat: 3, sucker: 4, carp: 2, catfish: 1 }, 3],
  altamaha: [{ shad: 4, catfish: 3, bass: 2, redfish: 1, atlsturgeon: 0.6 }, 3],
  deathvalley: [{ pupfish: 4, mosquitofish: 3, bullhead: 2 }, 3],
  nyc: [{ eel: 3, striper: 3, shad: 2, flounder: 2 }, 2], nola: [{ catfish: 4, redfish: 2, gar: 2, sheepshead: 1 }, 2],
  chicago: [{ perch: 4, carp: 3, catfish: 2, smallmouth: 1 }, 2], minneapolis: [{ walleye: 3, catfish: 3, smallmouth: 2, carp: 1 }, 2],
  savannah: [{ redfish: 3, flounder: 2, catfish: 3, shad: 2 }, 2],
};
const REQ = { 1: 1, 2: 75, 3: 150 };
// how high each map's water stands: the lowest of its rivers, canals and lakes (from the world's own water levels)
const lv = (v) => typeof v === 'number' ? [v] : v && typeof v === 'object' ? ('y' in v ? [v.y] : Object.values(v).flatMap(lv)) : [];
const WLV = { phoenix: 'PHX_WATER', hudson: 'HUD_WATER', nyc: 'NYC_WATER', bayou: 'BAY_WATER', nola: 'NOLA_WATER', prairie: 'PRA_WATER', chicago: 'CHI_WATER', minnesota: 'MN_WATER',
  minneapolis: 'MP_WATER', georgia: 'GA_WATER', savannah: 'SV_WATER', pines: 'PB_WATER', okefenokee: 'OK_WATER', redriver: 'RR_WATER', lakeshore: 'LS_WATER', atchafalaya: 'AC_WATER',
  bowery: 'BW_WATER', seaislands: 'SI_WATER', boundary: 'BD_WATER', littleegypt: 'LE_WATER', delta: 'DR_WATER', tombstone: 'TB_WATER', comstock: 'CS_WATER', altamaha: 'AR_WATER', deathvalley: 'DV_WATER' };
D.WATER_Y = {}; for (const m in WLV) { const a = lv(W[WLV[m]]); if (a.length) D.WATER_Y[m] = Math.min(...a); }
// fishable: the ground is well under that map's water
W.fishAt = (map, x, z) => D.WATER_Y[map] != null && !!W.HEIGHT[map] && !W.ROOMS[map] && W.HEIGHT[map](x, z) < D.WATER_Y[map] - 0.4;
const ground = (map, x, z) => !W.deepAt(map, x, z) && !W.blocked(x, z, 0.6, map) && !W.fishAt(map, x, z);

// junk and wonders the water gives up
D.FISH_JUNK = [['Waterlogged Boot', 3], ['Rusted Six-Gun', 25], ['Tangle of Trotline', 2], ['Corked Bottle', 6], ['Drowned Man\'s Pocketwatch', 40], ['Snag of Driftwood', 1],
  ['Rusted Horseshoe', 4], ['Sodden Bible', 12], ['Confederate Bank Note', 2], ['Mud-Caked Spur', 8]];
// worms from the chuckwagons: the fish bite sooner and hold on better
D.MATS.worms = { n: 'Can of Worms', v: 1, icon: '∿', col: '#b07060', buy: 5, bait: 1 };
if (D.MA_STOCK && !D.MA_STOCK.includes('worms')) D.MA_STOCK.push('worms');

// ---------------- schools of fish ----------------
// found when the world starts: open water with a bank to stand on within a cast, spread out, a few to a map
W.FISH_SPOTS = {};
const POOL_N = 5;
function findSpots(map) {
  const out = [], r = D.rng(map.length * 7919 + 17);
  for (let x = -280; x <= 280; x += 7) for (let z = -280; z <= 280; z += 7) {
    const px = x + (r() - 0.5) * 4, pz = z + (r() - 0.5) * 4;
    if (!W.fishAt(map, px, pz)) continue;
    let bank = null;
    for (let a = 0; a < 8 && !bank; a++) for (const d of [6, 10]) { const bx = px + Math.cos(a * 0.785) * d, bz = pz + Math.sin(a * 0.785) * d; if (ground(map, bx, bz)) { bank = [bx, bz]; break; } }
    if (bank) out.push([Math.round(px * 10) / 10, Math.round(pz * 10) / 10]);
  }
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  const keep = []; for (const p of out) if (keep.every(q => (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 > 45 * 45)) keep.push(p);
  return keep.slice(0, 24);
}
const POOL_NAME = { phoenix: 'Salt River Eddy', hudson: 'Shad Run', bayou: 'Choupique Hole', prairie: 'Catfish Hole', minnesota: 'Walleye Shoal', georgia: 'Blackwater Eddy', pines: 'Cedar-Water Pool',
  okefenokee: 'Gator Hole Shoal', redriver: 'Goldeye Riffle', lakeshore: 'Perch Shoal', atchafalaya: 'Gar Boil', bowery: 'Sewer Boil', seaislands: 'Drum Run', boundary: 'Walleye Reef',
  littleegypt: 'Paddlefish Hole', delta: 'Catfish Boil', tombstone: 'Mill Race Eddy', comstock: 'Cutthroat Riffle', altamaha: 'Sturgeon Hole', deathvalley: 'Pupfish Shallows', nyc: 'Striper Rip', nola: 'River Eddy', chicago: 'Perch Run', minneapolis: 'Falls Eddy', savannah: 'Tidewater Run' };
function placePool(w, map, avoid) {
  const sp = W.FISH_SPOTS[map]; if (!sp || !sp.length) return null;
  const used = w.fishPools.filter(p => p.map === map);
  const free = sp.filter(s => !used.some(p => Math.hypot(p.x - s[0], p.z - s[1]) < 30) && !(avoid && Math.hypot(avoid[0] - s[0], avoid[1] - s[1]) < 30));
  if (!free.length) return null;
  const s = free[Math.floor(w.rand() * free.length)];
  const e = w.add({ kind: 'obj', ty: 'fishpool', name: POOL_NAME[map] || 'School of Fish', map, inst: 0, x: s[0], z: s[1], ry: 0, lvl: 1, hp: 1, mhp: 1, on: true, left: 3 + Math.floor(w.rand() * 3) });
  w.fishPools.push(e); return e;
}
// the spots are made ahead by tools/gen-fishspots.js (shared/fishspots.js); without that file they are worked out here
World.initHooks.push(function (w) {
  w.fishPools = []; w.fishPoolWait = [];
  for (const map in D.WATERS) { if (!W.FISH_SPOTS[map]) W.FISH_SPOTS[map] = (W.FISH_SPOTS_DATA && W.FISH_SPOTS_DATA[map]) || findSpots(map); for (let i = 0; i < Math.min(POOL_N, W.FISH_SPOTS[map].length); i++) placePool(w, map); }
});

// ---------------- casting, the bite and reeling in ----------------
const BITE = [3, 12], BITE_WORM = [2, 7], WINDOW = 1.6;
function castPoint(w, p) {
  const sx = Math.sin(p.ry || 0), cz = Math.cos(p.ry || 0);
  // a school in front of you within reach is the first choice
  let best = null, bd = 1e9;
  for (const e of w.fishPools) { if (e.map !== p.map || !w.ents.has(e.id)) continue; const dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz); if (d > 18 || d < 2) continue; if ((dx * sx + dz * cz) / d < 0.6) continue; if (d < bd) { bd = d; best = e; } }
  if (best) return { x: best.x, z: best.z, pool: best.id };
  for (let d = 4; d <= 15; d += 0.75) { const x = p.x + sx * d, z = p.z + cz * d; if (W.fishAt(p.map, x, z)) return { x: x + sx * 1.2, z: z + cz * 1.2, pool: 0 }; }
  return null;
}
const say = (w, p, t, k) => w.msg(p.id, t, k || 'err');
function stopFish(w, p, why, k) {
  const f = p.fish; if (!f) return; p.fish = null;
  w.ev({ e: 'fish', s: p.id, k: k || 'stop', map: p.map, inst: p.inst, x: f.x, z: f.z });
  if (why) say(w, p, why, k === 'miss' ? 'sys' : 'err');
}
function startCast(w, p, at) {
  const ch = p.ch; ch.prof = ch.prof || {}; if (!('fishing' in ch.prof)) ch.prof.fishing = 1;
  if (p.dead) return; if (p.inst) return say(w, p, 'There\'s nothing to catch in here.');
  if (p.combat > 0) return say(w, p, 'You can\'t fish while fighting.');
  if (p.cast || w.stunned(p)) return say(w, p, 'You are busy.');
  if (!D.WATERS[p.map]) return say(w, p, D.WATER_Y[p.map] == null ? 'Nothing but dust here. The nearest fishing is the Salt River at Phoenix.' : 'Nothing bites here.');
  const c = at || castPoint(w, p); if (!c) return say(w, p, 'Face the water to cast your line.');
  let worm = false;
  if (D.countIn(ch.bags, 'worms') > 0) { D.takeFrom(ch.bags, 'worms', 1); worm = true; }
  const B = worm ? BITE_WORM : BITE;
  p.fish = { x: c.x, z: c.z, pool: c.pool || 0, t: 0, bite: B[0] + w.rand() * (B[1] - B[0]), state: 'wait', px: p.x, pz: p.z, worm };
  w.ev({ e: 'fish', s: p.id, k: 'cast', map: p.map, inst: p.inst, x: c.x, z: c.z, px: p.x, pz: p.z, pool: c.pool || 0 });
}
function pickFish(w, map, pool, sk, req) {
  const [table] = D.WATERS[map];
  if (pool && LEGEND[map] && sk >= req + 25 && w.rand() < 0.03) return 'lg_' + map;
  let tot = 0; const ent = [];
  for (const id in table) { const F = D.FISH['f_' + id]; const wgt = table[id] * (pool && F.v >= 9 ? 3 : 1); ent.push([id, wgt]); tot += wgt; }
  let r = w.rand() * tot; for (const [id, wgt] of ent) { r -= wgt; if (r <= 0) return 'f_' + id; }
  return 'f_' + ent[0][0];
}
function reel(w, p) {
  const f = p.fish, ch = p.ch;
  if (!f) return;
  if (f.state === 'wait') return stopFish(w, p, 'Too soon! You spooked it.', 'spook');
  const map = p.map, tier = D.WATERS[map][1], req = REQ[tier], sk = ch.prof.fishing || 1;
  const pool = f.pool && w.ents.get(f.pool);
  p.fish = null;
  // the deeper country fights back: below its skill a fish gets off more often
  const off = Math.min(0.6, Math.max(0, (req - sk) / 100)) + 0.04 - (f.worm ? 0.03 : 0);
  if (w.rand() < off) { w.ev({ e: 'fish', s: p.id, k: 'miss', map, inst: p.inst, x: f.x, z: f.z }); say(w, p, 'It threw the hook!', 'sys'); return; }
  const cur = sk, cap = D.profCap ? D.profCap(ch, 'fishing') : D.skillCap(ch.lvl);
  if (cur < cap && w.rand() < D.skillChance(cur, req + (pool ? 10 : 0))) { ch.prof.fishing = cur + 1; w.ev({ e: 'skill', to: p.id, p: 'fishing', v: cur + 1 }); }
  let got = null;
  if (w.rand() < (pool ? 0.05 : 0.1)) {   // junk
    const j = D.FISH_JUNK[Math.floor(w.rand() * D.FISH_JUNK.length)];
    if (w.give(p, { k: 'junk', n: j[0], v: j[1], c: 1 }, true)) got = { n: j[0], junk: 1 };
  } else {
    const id = pickFish(w, map, !!pool, sk, req), F = D.FISH[id];
    const r = w.rand(), lb = Math.round((F.lb[0] + (F.lb[1] - F.lb[0]) * r * r) * 10) / 10;   // big ones are rare
    if (!w.give(p, { k: 'mat', id, n: F.n, c: 1, v: F.v }, true)) { say(w, p, 'Your bags are full. You let it go.'); return; }
    got = { id, n: F.n, lb };
    const log = ch.catch = ch.catch || {}; const first = !log[id];
    if (!log[id] || lb > log[id]) log[id] = lb;
    if (World.fire) { World.fire(w, p, 'fish', id); if (first) World.fire(w, p, 'newfish', id); if (F.legend) { World.fire(w, p, 'legend', id); if (first) World.fire(w, p, 'newlegend', id); } }
  }
  if (pool) { pool.left--; if (pool.left <= 0) { w.remove(pool); w.fishPools = w.fishPools.filter(e => e !== pool); w.fishPoolWait.push({ map, at: w.t + 40, avoid: [pool.x, pool.z] }); } }
  w.ev({ e: 'fish', s: p.id, k: 'catch', map, inst: p.inst, x: f.x, z: f.z, n: got.n, lb: got.lb || 0, junk: got.junk ? 1 : 0, legend: got.id && D.FISH[got.id].legend ? 1 : 0 });
  if (got.id) w.ev({ e: 'loot', to: p.id, txt: 'You catch a ' + got.lb + ' lb ' + got.n + (D.FISH[got.id].legend ? '! A fish of legend!' : '.'), q: D.FISH[got.id].legend ? 4 : -1 });
  else w.ev({ e: 'loot', to: p.id, txt: 'You reel in ' + got.n + '.', q: -1 });
  if (World.fishHooks) for (const h of World.fishHooks) h(w, p, got, map, !!pool);
}
World.tickHooks.push(function (w, dt) {
  for (const e of w.ents.values()) {
    if (e.kind !== 'player' || !e.fish) continue;
    const f = e.fish;
    if (e.dead || e.combat > 0 || e.cast || (e.x - f.px) ** 2 + (e.z - f.pz) ** 2 > 0.8 || !w.ents.has(e.id)) { stopFish(w, e, e.combat > 0 ? 'You drop your line to fight.' : null); continue; }
    f.t += dt;
    if (f.state === 'wait' && f.t >= f.bite) { f.state = 'bite'; f.t = 0; f.win = WINDOW + Math.min(0.6, (e.ch.prof.fishing || 0) / 400); w.ev({ e: 'fish', s: e.id, k: 'bite', map: e.map, inst: e.inst, x: f.x, z: f.z }); }
    else if (f.state === 'bite' && f.t > f.win) stopFish(w, e, 'It got away.', 'miss');
  }
  if (w.fishPoolWait && w.fishPoolWait.length) for (let i = w.fishPoolWait.length - 1; i >= 0; i--) { const q = w.fishPoolWait[i]; if (w.t >= q.at) { w.fishPoolWait.splice(i, 1); placePool(w, q.map, q.avoid); } }
});
CMD.fish = function (w, p, m) {
  if (p.fish) return reel(w, p);
  startCast(w, p);
};
CMD.reel = function (w, p) { if (p.fish) reel(w, p); };
const baseTalk = CMD.talk;
CMD.talk = function (w, p, m) {
  const t = w.ents.get(m && m.id);
  if (t && t.kind === 'obj' && t.ty === 'fishpool') {
    if (!w.same(t, p)) return; if (d2(t, p) > 18 * 18) return say(w, p, 'Get closer to the school to cast into it.');
    if (p.fish) return reel(w, p);
    return startCast(w, p, { x: t.x, z: t.z, pool: t.id });
  }
  return baseTalk(w, p, m);
};
World.meHooks = World.meHooks || [];
World.meHooks.push(function (w, p, me) { const ch = p.ch; if (ch.prof && !('fishing' in ch.prof)) ch.prof.fishing = 1; me.catch = ch.catch || {}; me.fishing = p.fish ? p.fish.state : ''; });

// ---------------- fish on the fire ----------------
const DISH = [
  ['panfish', null, 'Pan-Fried Fish', 1, { fish: 1, cornmeal: 1 }, { mhp: 0.03 }, 'Rolled in cornmeal and fried in a skillet. Any fish will do.'],
  ['fishfry', null, 'Fish Fry Supper', 60, { fish: 2, cornmeal: 1, spices: 1 }, { done: 0.04, mhp: 0.02 }, 'Friday night on the riverbank, with the whole town invited.'],
  ['plankedshad', 'hudson', 'Planked Hudson Shad', 40, { f_shad: 1, spices: 1 }, { crit: 0.03 }, 'Nailed to an oak plank and baked by the fire, the way the river men do it every spring.'],
  ['lutefisk', 'minnesota', 'Lutefisk', 45, { fish: 2, flour: 1 }, { taken: -0.03 }, 'Fish cured in lye till it shivers. The Swedes eat it to prove they can.'],
  ['courtbouillon', 'atchafalaya', 'Catfish Courtbouillon', 120, { f_catfish: 1, rice: 1, spices: 1 }, { done: 0.05 }, 'A Cajun fish stew in red gravy, cooked low all afternoon.'],
  ['whitefish', 'lakeshore', 'Planked Whitefish', 110, { f_whitefish: 1, spices: 1 }, { mhp: 0.06 }, 'The Michigan City fishermen\'s pride, served on the board it cooked on.'],
  ['goldeye', 'redriver', 'Smoked Goldeye', 115, { f_goldeye: 1, spices: 1 }, { crit: 0.03 }, 'Smoked over willow till it turns red-gold. Sold on every boat on the Red River.'],
  ['shorelunch', 'boundary', 'Shore Lunch Walleye', 160, { f_walleye: 1, flour: 1, ham: 1 }, { done: 0.06 }, 'Fried in bacon grease on the rocks of a portage, eaten with your fingers.'],
  ['flounder', 'seaislands', 'Fried Flounder and Grits', 160, { f_flounder: 1, cornmeal: 1 }, { taken: -0.04 }, 'Lowcountry breakfast, supper or both.'],
  ['caviar', 'littleegypt', 'Paddlefish Caviar', 170, { f_paddlefish: 1, flour: 1 }, { crit: 0.05 }, 'River caviar on a biscuit. Fancy folk in St. Louis pay a dollar a spoon.'],
  ['troutfry', 'comstock', 'Pan-Fried Cutthroat', 175, { f_cutthroat: 1, flour: 1 }, { crit: 0.04 }, 'Rolled in flour and fried in bacon fat on the bank of the Carson, the way the Dayton millmen do it.'],
  ['pupfishfry', 'deathvalley', 'Furnace Creek Fish Fry', 200, { f_bullhead: 1, cornmeal: 1, spices: 1 }, { taken: -0.04, mhp: 0.04 }, 'Bullheads out of the ranch reservoir, fried for the borax crews on Saturday night. Nobody eats the pupfish. They have been here longer than any of us.'],
  ['shadroe', 'altamaha', 'Shad Roe and Grits', 190, { f_shad: 1, cornmeal: 1 }, { crit: 0.04, mhp: 0.03 }, 'The shad run up the Altamaha every March, and Darien eats the roe fried in butter over grits until April.'],
  ['sanpedrofry', 'tombstone', 'San Pedro Fish Fry', 165, { f_sucker: 1, cornmeal: 1, spices: 1 }, { taken: -0.04 }, 'Charleston\'s Saturday fish fry, eaten off the bridge with the mill thumping behind you.'],
  ['hushpuppies', 'delta', 'Catfish and Hushpuppies', 155, { f_catfish: 1, cornmeal: 2 }, { mhp: 0.07 }, 'Fried corn dodgers thrown to quiet the dogs, and the catfish for everyone else.'],
  ['salmonroast', 'phoenix', 'Salt River Salmon Roast', 55, { f_pikeminnow: 1, spices: 1 }, { mhp: 0.05 }, 'The settlers called the pikeminnow a salmon. It roasts like one, if you don\'t look close.'],
];
const fedText = (mods) => Object.keys(mods).map(k => ({ taken: Math.round(-mods[k] * 100) + '% less damage taken', done: '+' + Math.round(mods[k] * 100) + '% damage', crit: '+' + Math.round(mods[k] * 100) + '% critical chance', mhp: '+' + Math.round(mods[k] * 100) + '% max health' })[k]).join(' and ');
for (const [id, map, n, s, m, mods, d] of DISH) {
  D.addFood(id, { n, t: 'food', r: s >= 150 ? 0.07 : s >= 100 ? 0.065 : 0.055, fed: { id: 'fed', mods, d: fedText(mods) }, d, reg: map || undefined });
  D.COOK_RECIPES['c_' + id] = { n, s, m, out: id, c: 2, reg: map || undefined };
}

// ---------------- deeds ----------------
if (D.ACH_BY) {
  const add = (id, cat, n, d, pts, need, how) => { if (D.ACH_BY[id]) return; const A = { id, cat, n, d, pts, need, how }; D.ACH.push(A); D.ACH_BY[id] = A; D.ACH_TOTAL += pts; };
  add('fish1', 6, 'Gone Fishin\'', 'Catch a fish.', 5, 1, 'fish:*');
  add('fish100', 6, 'River Rat', 'Catch 100 fish.', 15, 100, 'fish:*');
  add('fish500', 6, 'Old Salt', 'Catch 500 fish.', 25, 500, 'fish:*');
  add('fishkinds', 6, 'Life List', 'Catch 20 different kinds of fish.', 20, 20, 'newfish:*');
  add('legend1', 6, 'Fish Tale', 'Land a fish of legend.', 20, 1, 'legend:*');
  add('legend8', 6, 'Liar\'s Bench', 'Land 8 different fish of legend.', 40, 8, 'newlegend:*');
}

if (typeof module !== 'undefined' && module.exports) module.exports = { FISH, LEGEND, findSpots };
})(typeof self !== 'undefined' ? self : this);
