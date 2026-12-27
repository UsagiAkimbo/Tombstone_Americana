// SUNDOWN REACH - Brimstone Basin: the second zone, levels 11 to 20. Reached by rail from Saltlick Station.
// Adds a map ('basin') with its own ground, town (Cinder Gap), people, monsters, quests and deeds.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };
const ss = W.ss, noise = W.noise;
const B = 'basin';

// ---------------- the ground ----------------
W.CINDER = { x: 0, z: 168 };                 // Cinder Gap, the basin's town
W.CALDERA = { x: 40, z: -20 };              // the sulfur vents
W.CRAGS = [[-235, 115, 30, 26], [-120, -125, 24, 22], [232, 150, 28, 22], [105, 85, 15, 14], [-70, 262, 20, 16], [250, -230, 26, 20], [-250, -210, 30, 24]];
const FLAT_B = [[0, 170, 76, 104, 0.5], [-172, 40, 26, 40, 0.8], [160, -78, 30, 48, 1.0], [0, -158, 30, 46, 1.5]];
W.basinHeight = function (x, z) {
  let h = 4.2 * noise(x / 60 + 31, z / 60 - 17) + 1.6 * noise(x / 19 - 5, z / 19 + 11) + 0.4 * noise(x / 5, z / 5);
  h += 58 * ss(-185, -225, z) + 22 * ss(-225, -300, z) * (1 + noise(x / 28, 9));             // the north ridge, where the Works door is
  h += 38 * ss(248, 300, Math.abs(x)) + 34 * ss(255, 300, z);                               // border cliffs
  for (const m of W.CRAGS) { const d = Math.hypot(x - m[0], z - m[1]) + noise(x / 7, z / 7) * 5; h += m[3] * ss(m[2] + 6, m[2] - 2, d); }
  // the caldera: a rim and a sunken floor
  const dc = Math.hypot(x - W.CALDERA.x, z - W.CALDERA.z) + noise(x / 12, z / 12) * 4;
  h += 6 * ss(56, 40, dc) * ss(22, 38, dc) - 5 * ss(36, 18, dc);
  for (const f of FLAT_B) { const d = Math.hypot(x - f[0], z - f[1]); const t = ss(f[3], f[2], d); h += (f[4] - h) * t; }
  const rb = ss(9, 3, Math.abs(z - 212)); h += (0.6 + 0.4 * noise(x / 40, 5) - h) * rb * ss(320, 240, Math.abs(x)); // rail bed
  return h;
};
W.HEIGHT[B] = W.basinHeight;
// how sulfurous the ground is, for colour
W.sulfur = function (x, z) { return ss(70, 25, Math.hypot(x - W.CALDERA.x, z - W.CALDERA.z) + noise(x / 15, z / 15) * 10); };

W.BASIN_BUILDINGS = [
  [-28, 142.5, 25.2, 27, 15, 'saloon', 'The Dry Well'], [-4.5, 145, 18.2, 24, 11.25, 'store', 'Cobb Provisions'], [16.5, 146, 18.2, 21, 10.5, 'office', 'Basin Rangers'],
  [44, 152, 5, 5, 12, 'tower', ''], [-50, 146.75, 14, 19.5, 8.25, 'house', ''],
  [-30, 189.25, 14, 19.5, 8.25, 'house', ''], [-10, 189, 14, 18, 7.5, 'shack', ''], [12, 193, 21, 24, 15, 'hotel', 'Ashfall Inn'], [38, 196.5, 25.2, 21, 9.75, 'station', 'Cinder Gap Station'],
  // the Ashfall camp
  [-182, 30, 7, 5, 3, 'tent', ''], [-160, 52, 7, 5, 3, 'tent', ''], [-190, 52, 7, 5, 3, 'tent', ''], [-165, 24, 8, 4, 3, 'wagon', ''],
  // the Brimstone Works (ruined surface works)
  [150, -62, 10, 8, 5, 'ruin', ''], [178, -88, 12, 9, 6, 'ruin', ''], [140, -96, 9, 7, 4, 'ruin', ''], [196, -60, 8, 6, 16, 'headframe', ''],
  // the Works door yard on the ridge
  [-18, -152, 14, 12, 7.5, 'shack', ''], [24, -146, 8, 6, 14, 'headframe', ''],
];
W.OBSTS[B] = W.obstOf(W.BASIN_BUILDINGS);
W.STARTS[B] = { x: 24, z: 170 };
W.GRAVES[B] = { x: -64, z: 176 };
W.RAIL_STOP = { zone: { x: 30, z: 139, map: 'zone' }, basin: { x: 24, z: 210, map: B } };
W.WORKS_DOOR = { x: 0, z: -168 };

W.LABELS = W.LABELS || {};
W.LABELS[B] = [['Cinder Gap', 0, 140], ['Ashfall Camp', -172, 12], ['The Caldera', 40, -20], ['Brimstone Works', 165, -112], ['Works Door', 0, -186], ['Hound Flats', -70, 244], ['Ash Crags', -150, 170], ['Graveyard', -64, 168]];
W.areaName = function (map, x, z) {
  if (map !== B) return null;
  if (Math.hypot(x - W.CINDER.x, z - W.CINDER.z) < 65) return 'Cinder Gap';
  if (Math.hypot(x - W.CALDERA.x, z - W.CALDERA.z) < 60) return 'The Caldera';
  if (Math.hypot(x + 172, z - 40) < 60) return 'Ashfall Camp';
  if (Math.hypot(x - 165, z + 85) < 70) return 'Brimstone Works';
  if (z < -120) return 'The Works Door';
  return 'Brimstone Basin';
};

// ---------------- people ----------------
W.NPCS.push(
  { id: 'ike', map: B, n: 'Ike Merriweather', t: 'Stationmaster', x: 38, z: 191, ry: Math.PI, col: 0x2d3e5a, hat: 0x1a2436, quest: true, lvl: 20,
    hello: 'Cinder Gap Station. The line back to Saltlick runs whenever you want it. The line anywhere else runs on brimstone, and we\'re short.' },
  { id: 'hollis', sex: 'f', map: B, n: 'Captain Ruth Hollis', t: 'Basin Rangers', x: 16, z: 160, ry: 0, col: 0x6b4a2a, hat: 0x3a2818, quest: true, lvl: 20,
    hello: 'Basin Rangers. All four of us. If you can shoot, I can pay.' },
  { id: 'amaranth', sex: 'f', map: B, n: 'Doc Amaranth Wells', t: 'Surgeon and Chemist', x: -28, z: 160, ry: 0, col: 0x3e2a4a, hat: 0x1e1424, quest: true, lvl: 20,
    hello: 'Sit down before you fall down. Then tell me what you need, and I\'ll tell you what I need.' },
  { id: 'tess', sex: 'f', map: B, n: 'Tess Cobb', t: 'Provisions', x: -6, z: 160, ry: 0, col: 0x5a6a3a, hat: 0x6b5a3a, vendor: true, lvl: 20,
    hello: 'Cobb Provisions. Coffee\'s fresh, snake oil\'s fresher, and I buy anything that isn\'t on fire.' },
  { id: 'wick', map: B, n: 'Wick Daley', t: 'Barkeep', x: -36, z: 160, ry: 0, col: 0x7a6a4a, hat: 0x3a3226, lvl: 20,
    talk: 'The Ashfall folk say the basin is the world\'s chimney and they mean to keep it lit. I say they owe me for six bottles.' },
);

// ---------------- monsters ----------------
Object.assign(D.MOBS, {
  hellhound: { n: 'Brimstone Hound', kind: 'beast', lvl: [11, 13], model: 'coyote', col: 0x3a1e18, scale: 1.2, speed: 1.1, atk: 2.0, social: 12, aggro: 13 },
  crawler: { n: 'Ash Crawler', kind: 'spider', lvl: [12, 14], model: 'spider', col: 0x6b6660, scale: 0.95, speed: 1.0, atk: 2.1, social: 10, aggro: 12 },
  cbuzzard: { n: 'Cinder Buzzard', kind: 'beast', lvl: [12, 14], model: 'bird', col: 0x5a2a1a, speed: 1.0, atk: 2.0, social: 0, aggro: 0 },
  cultist: { n: 'Ashfall Cultist', kind: 'human', lvl: [13, 15], model: 'human', col: 0x5a5550, hat: 0x2a2622, kerchief: 0x8a2a10, speed: 1.0, atk: 2.2, social: 12, aggro: 13 },
  epriest: { n: 'Ashfall Ember-Priest', kind: 'human', lvl: [14, 15], model: 'human', col: 0x3a1a14, hat: 0x1a0a08, kerchief: 0xd04010, ranged: 24, speed: 1.0, atk: 2.6, social: 12, aggro: 14, school: 'shadow' },
  cinder: { sex: 'f', n: 'Mother Cinder', kind: 'human', lvl: [16, 16], model: 'human', col: 0x8a2a10, hat: 0x2a0a04, kerchief: 0xffa030, elite: true, scale: 1.25, ranged: 22, speed: 1.0, atk: 2.6, social: 16, aggro: 16, named: true, school: 'shadow' },
  ghoul: { n: 'Gloom Ghoul', kind: 'undead', lvl: [15, 17], model: 'human', col: 0x4a4a5a, hat: 0x2a2a30, hunch: true, speed: 0.9, atk: 2.3, social: 10, aggro: 12 },
  swraith: { n: 'Smoke Wraith', kind: 'undead', lvl: [17, 19], model: 'wraith', col: 0x6a6a6a, ranged: 22, speed: 0.9, atk: 2.6, social: 10, aggro: 14, school: 'shadow' },
  smokestack: { n: 'Old Smokestack', kind: 'beast', lvl: [17, 17], model: 'coyote', col: 0x222222, elite: true, scale: 2.0, speed: 1.0, atk: 2.4, social: 0, aggro: 16, named: true },
});
// [mob, x, z, radius, count, map]
W.SPAWNS.push(
  ['hellhound', -75, 238, 42, 8, B], ['hellhound', 85, 248, 36, 7, B], ['hellhound', 120, 170, 30, 4, B],
  ['crawler', -150, 160, 40, 8, B], ['crawler', -105, 225, 30, 4, B],
  ['cbuzzard', 70, 80, 60, 4, B], ['cbuzzard', -70, 60, 60, 4, B],
  ['cultist', -172, 40, 28, 7, B], ['epriest', -176, 38, 30, 4, B], ['cultist', -130, 0, 25, 3, B], ['cinder', -186, 26, 2, 1, B],
  ['ghoul', 150, -65, 42, 8, B], ['ghoul', 100, -120, 30, 4, B],
  ['swraith', 182, -128, 34, 7, B], ['smokestack', 205, -100, 2, 1, B],
);
// quest pickups: [item, x, z, r, count, map, name]
W.PICKUPS.push(['crystal', W.CALDERA.x, W.CALDERA.z, 28, 10, B, 'Brimstone Crystal']);
D.PICKS.crystal = { hint: 'A lump of yellow brimstone, hot to the touch. Ike at the station is buying.' };

// ---------------- quests ----------------
const at = (x, z) => ({ x, z, map: B });
Object.assign(D.QUESTS, {
  hounds: { n: 'Hounds of the Gap', giver: 'hollis', lvl: 11, req: [], at: at(-75, 238),
    text: 'Brimstone hounds den on the flats south of the rail. They took two of Tess\'s mules this week and a ranger\'s leg last month. Thin them out.',
    obj: [{ k: 'kill', mobs: ['hellhound'], n: 10, d: 'Brimstone Hounds slain' }], xp: 3400, money: 600, gear: 'feet', done: 'Good. The mules thank you. Tess thanks you less, she liked those mules.' },
  glands: { n: 'Glands for the Doc', giver: 'amaranth', lvl: 12, req: [], at: at(-150, 160),
    text: 'Ash crawlers in the western crags carry a sulfur gland behind the jaw. Boiled down, it cures lung-rot. Boiled wrong, it causes it. Bring me six.',
    obj: [{ k: 'drop', mobs: ['crawler'], ch: 0.55, item: 'Sulfur Gland', n: 6, d: 'Sulfur Glands' }], xp: 3800, money: 650, gear: 'hands', done: 'Lovely. Don\'t touch your eyes for a day or so.' },
  faithful: { n: 'The Ashfall Faithful', giver: 'hollis', lvl: 13, req: ['hounds'], at: at(-172, 40),
    text: 'The Ashfall cult camps west, past the crags. They pray to the smoke and rob the line to feed it. Break up the camp.',
    obj: [{ k: 'kill', mobs: ['cultist'], n: 8, d: 'Ashfall Cultists' }, { k: 'kill', mobs: ['epriest'], n: 4, d: 'Ember-Priests' }], xp: 4600, money: 800, gear: 'chest', done: 'They\'ll be back. Their mother keeps them coming.' },
  brimstone: { n: 'Brimstone for the Boilers', giver: 'ike', lvl: 13, req: [], at: at(W.CALDERA.x, W.CALDERA.z),
    text: 'The engines run on brimstone and the caldera is full of it. Fumes keep my men out. You look like you breathe less than most. Bring eight crystals.',
    obj: [{ k: 'pick', item: 'crystal', n: 8, d: 'Brimstone Crystals gathered' }], xp: 4200, money: 700, gear: 'legs', done: 'That\'ll keep the 4:10 running till spring.' },
  mothercinder: { n: 'Mother Cinder', giver: 'hollis', lvl: 15, req: ['faithful'], at: at(-186, 26),
    text: 'Mother Cinder leads the Ashfall. She carries a coal she claims came from the first fire. Bring it to me, and bring friends to take it.',
    obj: [{ k: 'drop', mobs: ['cinder'], ch: 1, item: 'Mother Cinder\'s Ember', n: 1, d: 'Mother Cinder\'s Ember' }], xp: 6000, money: 1400, gear: 'trinket', gq: 2, done: 'Still warm. I\'ll drop it down the deepest well I can find.' },
  gloom: { n: 'What Walks the Works', giver: 'amaranth', lvl: 15, req: ['glands'], at: at(150, -65),
    text: 'The Brimstone Works shut after the cave-in. The men buried there got up again, grey as wet ash. They are coming closer to town every night.',
    obj: [{ k: 'kill', mobs: ['ghoul'], n: 10, d: 'Gloom Ghouls put down' }], xp: 5600, money: 900, gear: 'head', done: 'I knew some of them. Thank you for being quick.' },
  ledgers: { n: 'The Works Ledgers', giver: 'ike', lvl: 16, req: ['brimstone'], at: at(165, -90),
    text: 'The company kept ledgers of who went down and what they dug. The dead still carry the pages. I want to know what they found down there.',
    obj: [{ k: 'drop', mobs: ['ghoul', 'swraith'], ch: 0.45, item: 'Works Ledger Page', n: 5, d: 'Works Ledger Pages' }], xp: 6200, money: 1000, gear: 'weapon', done: 'A chamber under the Works, paid for by a man called the Bishop. That name again.' },
  smoke: { n: 'Smoke and Mirrors', giver: 'amaranth', lvl: 17, req: ['gloom'], at: at(182, -128),
    text: 'Smoke wraiths drift out of the Works chimneys. They are what\'s left when the fumes take a man slowly. Scatter them before the wind brings them here.',
    obj: [{ k: 'kill', mobs: ['swraith'], n: 8, d: 'Smoke Wraiths scattered' }], xp: 7000, money: 1100, gear: 'chest', gq: 2, done: 'The air already tastes cleaner. Or I\'m used to it.' },
  smokestack: { n: 'Old Smokestack', giver: 'hollis', lvl: 18, req: ['mothercinder'], at: at(205, -100),
    text: 'A hound the size of a horse lairs in the Works yard. The cult calls it Old Smokestack and feeds it prisoners. It needs to die.',
    obj: [{ k: 'kill', mobs: ['smokestack'], n: 1, d: 'Old Smokestack slain' }], xp: 8000, money: 2000, gear: null, gq: 2, done: 'You\'ve done more for the basin than the railroad ever has. Don\'t tell Ike I said that.' },
});
D.REACH_QUESTS = D.QUEST_ORDER.slice();
D.BASIN_QUESTS = ['hounds', 'glands', 'brimstone', 'faithful', 'gloom', 'mothercinder', 'ledgers', 'smoke', 'smokestack'];
D.QUEST_ORDER.push(...D.BASIN_QUESTS);

// ---------------- the rail between the zones ----------------
D.RAIL_LVL = 10;
function npcNear(w, p, ty) { for (const e of w.npcsAt(p)) if (e.kind === 'npc' && e.ty === ty && w.same(e, p) && d2(e, p) < 12 * 12) return e; return null; }
function moveTo(w, e, spot) {
  e.ride = null; e.map = spot.map; e.inst = 0; e.x = spot.x + (w.rand() - 0.5) * 3; e.z = spot.z + (w.rand() - 0.5) * 3;
  e.y = W.heightAt(e.map, e.x, e.z); e.tp++; e.target = 0; e.autoOn = false; e.moving = false;
  for (const a of e.auras) if (a.kind === 'mount') a.t = 0;
}
World.commands = World.commands || {};
World.commands.rail = function (w, p, m) {
  if (!p.ch || p.dead || p.inst || p.bg || p.duel) return;
  if (m.to === B) {
    if (p.map !== 'zone' || !npcNear(w, p, 'marisol')) return;
    if (p.ch.lvl < D.RAIL_LVL) return w.msg(p.id, 'The Basin line is for riders level ' + D.RAIL_LVL + ' and up. It\'s rough country.', 'err');
  } else if (m.to === 'zone') {
    if (p.map !== B || !npcNear(w, p, 'ike')) return;
  } else return;
  if (p.combat > 0) return w.msg(p.id, 'Finish your fight first.', 'err');
  moveTo(w, p, W.RAIL_STOP[m.to]); p.ch.zone = m.to;
  for (const e of w.ents.values()) if (e.bot && e.lead === p.id) moveTo(w, e, W.RAIL_STOP[m.to]);
  w.msg(p.id, m.to === B ? 'The train hauls you north and down into Brimstone Basin.' : 'The train climbs out of the basin and rolls into Saltlick.', 'sys');
  w.ev({ e: 'rail', to: p.id, map: m.to });
};
// remember which zone a rider was in when they die out there, so they wake up there next time
World.tickHooks.push(function (w) {
  w.zoneT = (w.zoneT || 0) + 1; if (w.zoneT % 30) return;
  for (const p of w.ents.values()) if (p.kind === 'player' && !p.bot && p.ch && !p.inst && !p.bg && W.HEIGHT[p.map]) p.ch.zone = p.map;
});

// ---------------- deeds ----------------
if (D.EXPLORE) D.EXPLORE.push(['Cinder Gap', W.CINDER.x, W.CINDER.z, 55, B], ['Ashfall Camp', -172, 40, 30, B], ['The Caldera', W.CALDERA.x, W.CALDERA.z, 30, B], ['Brimstone Works', 165, -85, 40, B], ['The Works Door', 0, -160, 30, B]);
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  if (D.ACH_BY.qall) D.ACH_BY.qall.how = ch => D.REACH_QUESTS.every(id => ch.qdone && ch.qdone[id]) ? 1 : 0;
  add(['lvl15', 0, 'Hardened', 'Reach level 15.', 15, 15, ch => ch.lvl]);
  add(['lvl20', 0, 'Legend of the Basin', 'Reach level 20.', 30, 20, ch => ch.lvl]);
  add(['qbasin', 1, 'Basin Ranger', 'Complete every quest in Brimstone Basin.', 30, 1, ch => D.BASIN_QUESTS.every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_basin', 2, 'Down in the Basin', 'Visit Cinder Gap, the Ashfall camp, the Caldera, the Brimstone Works and the Works door.', 20, 5, ch => D.EXPLORE.filter(X => X[4] === B && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['cinder', 3, 'Ashes to Ashes', 'Kill Mother Cinder.', 10, 1, 'kill:cinder']);
  add(['smokestack', 3, 'Put Out the Fire', 'Kill Old Smokestack.', 15, 1, 'kill:smokestack']);
}

const BA = { npcNear, moveTo };
if (typeof module !== 'undefined' && module.exports) module.exports = BA; else root.WWBA = BA;
})(typeof self !== 'undefined' ? self : this);
