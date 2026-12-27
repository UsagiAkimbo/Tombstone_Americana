// SUNDOWN REACH - 0.37: Minneapolis, the Settler capital, about 1875. The Mill City at St. Anthony Falls: the Washburn A
// Mill and the flour mills along the west bank, the suspension bridge to Nicollet Island and old St. Anthony on the east
// bank, Bridge Square and the Nicollet House, the Pence Opera House, the Chamber of Commerce, the Winslow House and the
// University on the east side, the log boom upriver and the mill yards below the falls. Levels 10 to 13. Trains from
// Anoka (level 9), and the trunk lines to New York, Chicago, New Orleans and Phoenix (level 10).
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const MP = 'minneapolis';

// ---------------- the ground ----------------
const riverZ = (x) => 20 + 8 * Math.sin(x / 100);
const ISLAND = [-70, 42, 9], BRIDGES = [-40, 150], FALLS_X = 0;
W.MP_RIVER = riverZ; W.MP_ISLAND = ISLAND; W.MP_BRIDGES = BRIDGES; W.MP_FALLS_X = FALLS_X;
W.MP_WATER = { up: 0.6, down: -1.2 };
W.MP_ISLANDK = (x, z) => ss(1.0, 0.75, Math.hypot((x - ISLAND[0]) / ISLAND[1], (z - riverZ(x)) / ISLAND[2]));
const bridgeK = (x, z) => { let k = 0; for (const bx of BRIDGES) k = Math.max(k, ss(5.2, 4.2, Math.abs(x - bx)) * ss(30, 26, Math.abs(z - riverZ(x)))); return k; };
W.MP_BRIDGEK = bridgeK;
W.minneapolisHeight = function (x, z) {
  let h = 2.0 + 0.3 * noise(x / 60, z / 60) + 0.06 * noise(x / 7, z / 7);
  const dr = Math.abs(z - riverZ(x));
  h -= (h + 4.5) * ss(22, 12, dr) * (1 - Math.max(W.MP_ISLANDK(x, z), bridgeK(x, z)));
  return h;
};
W.NOSWIM[MP] = -2.0;

// ---------------- the city ----------------
const XS = [-160, -120, -80, -40, 0, 40, 80, 120, 160], ZS = [80, 120, 160, 200, 240];
const NAMED = [
  [-80, 64, 26, 16, 14, 'hotel', 'Nicollet House', 's'],
  [-20, 100, 30, 30, 14, 'castiron', 'Pence Opera House', 's'],
  [20, 100, 26, 26, 12, 'bank', 'First National Bank', 's'],
  [60, 100, 26, 26, 13, 'exchange', 'Chamber of Commerce', 's'],
  [-100, 140, 30, 12, 9, 'castiron', 'Mechanics\' Hall', 's'],
  [-140, 140, 22, 14, 7, 'stable', 'Hennepin Livery', 's'],
  [-60, 140, 20, 30, 12, 'church', 'Westminster Church', 's'],
  [-186, 96, 14, 26, 9, 'depot', 'Union Depot', 'w'],
  [40, 60, 24, 18, 18, 'mill', 'Washburn A Mill', 's'], [90, 60, 20, 16, 15, 'mill', 'Cataract Mill', 's'], [130, 62, 18, 14, 13, 'mill', '', 's'],
  [-6, -18, 18, 14, 14, 'mill', 'Pillsbury Mill', 's'],
  [40, -50, 30, 20, 16, 'hotel', 'Winslow House', 's'],
  [190, -90, 30, 22, 12, 'cityhall', 'University of Minnesota', 's'],
  [-250, 86, 22, 12, 6, 'sawmill', 'Boom Company Sawmill', 's'],
];
const SKIP = [{ x0: -40, x1: 0, z0: 80, z1: 120 }, { x0: 0, x1: 40, z0: 80, z1: 120 }, { x0: 40, x1: 80, z0: 80, z1: 120 }, { x0: -160, x1: -40, z0: 120, z1: 160 }];
const GRID = W.cityGrid({ xs: XS, zs: ZS, sw: 8, skip: SKIP, seed: 1875, h: [7, 13], dep: [12, 16], kinds: [['brickrow', 3], ['store', 3], ['castiron', 1], ['frame', 2], ['hotel', 1]] });
const NX = [-120, -80, -40, 0, 40, 80, 120], NZ = [-150, -110, -70, -30];
const NORTH = W.cityGrid({ xs: NX, zs: NZ, sw: 8, seed: 1876, h: [6, 9], dep: [10, 13], skip: [{ x0: 20, x1: 60, z0: -70, z1: -30 }], kinds: [['frame', 4], ['store', 2], ['brickrow', 1]] });
W.MP_BUILDINGS = NAMED.concat(GRID, NORTH);
const STREETS = [];
for (const x of XS) STREETS.push({ x0: x - 4, x1: x + 4, z0: 76, z1: 244 });
for (const z of ZS) STREETS.push({ x0: -164, x1: 164, z0: z - 4, z1: z + 4 });
for (const x of NX) STREETS.push({ x0: x - 4, x1: x + 4, z0: -154, z1: -26 });
for (const z of NZ) STREETS.push({ x0: -124, x1: 124, z0: z - 4, z1: z + 4 });
for (const x of BRIDGES) STREETS.push({ x0: x - 4, x1: x + 4, z0: -26, z1: 76 });
STREETS.push({ x0: -204, x1: -164, z0: 76, z1: 84 });
W.MP_STREETS = STREETS;
W.MP_RAIL_X = -200;

// ---------------- people ----------------
const NPCS = [
  { id: 'mpls_boss', n: 'Mayor Erik Sandvold', t: 'City of Minneapolis', x: -40, z: 72, ry: 0, col: 0x22222e, hat: 0x101018, look: 'tophat', quest: true, lvl: 30,
    hello: 'Welcome to the Mill City. The falls turn more millstones than anywhere on earth, and the whole country eats bread made from our flour. Somebody has to keep the city running while the millers count money. That\'s me.' },
  { id: 'mpls_bank', n: 'Mr. Anders Fjeld', t: 'First National Bank', x: 20, z: 116, ry: Math.PI, col: 0x22222e, hat: 0x101018, look: 'tophat', lvl: 30,
    hello: 'One ledger from New York to the Territories. Your vault is waiting, exactly as you left it.' },
  { id: 'mpls_exch', n: 'Mr. Cyrus Whitcomb', t: 'Chamber of Commerce', x: 60, z: 116, ry: Math.PI, col: 0x3a2a2a, hat: 0x1a1414, look: 'tophat', quest: true, lvl: 30,
    hello: 'Wheat, flour, lumber, and everything else in the world. The board here shows every listing in America.' },
  { id: 'mpls_inn', sex: 'f', n: 'Mrs. Astrid Nygaard', t: 'Nicollet House', x: -80, z: 75, ry: Math.PI, col: 0x6a2a3a, hat: null, vendor: true, quest: true, lvl: 30,
    hello: 'The Nicollet House. Walleye, wild rice, venison and a feather bed. The best rooms look out on the falls.' },
  { id: 'mpls_post', n: 'Gunnar Thorsen', t: 'Postmaster', x: -20, z: 117, ry: Math.PI, col: 0x3a3a4a, hat: 0x22222a, lvl: 30, talk: 'Letters by every train. The box is out front of the opera house.' },
  { id: 'mpls_station', n: 'Bjorn Halvorsen', t: 'Union Depot', x: -196, z: 96, ry: -Math.PI / 2, col: 0x2d3e5a, hat: 0x1a2436, quest: true, lvl: 30,
    hello: 'Union Depot. North to Anoka, and the trunk lines to New York, Chicago, New Orleans and the Territories.' },
  { id: 'mpls_miller', n: 'Mr. Thaddeus Pell', t: 'Washburn A Mill', x: 40, z: 72, ry: Math.PI, col: 0xd8d0c0, hat: 0xc8c0b0, quest: true, lvl: 30,
    hello: 'The biggest flour mill in the world, and the most dangerous. Flour dust burns like gunpowder if it catches. Lately something in the dust moves on its own.' },
  { id: 'mpls_priest', n: 'Father Anselm Becker', t: 'Westminster Church', x: -60, z: 158, ry: Math.PI, col: 0x1e1e22, hat: 0x111114, quest: true, lvl: 30,
    hello: 'The falls have taken men every year since there was a mill here. This year they have started giving them back.' },
  { id: 'mpls_boom', n: 'Rasmus Vik', t: 'Boom Master', x: -232, z: 64, ry: 0, col: 0x7a2a22, hat: 0x2a2a2a, look: 'furcap', quest: true, lvl: 30,
    hello: 'Every log that comes down the river stops at my boom and gets sorted by its mark. Lately some of my boom men sort them into their own pockets.' },
  { id: 'mpls_engineer', n: 'Franklin Cooke', t: 'Falls Engineer', x: -10, z: 56, ry: Math.PI, col: 0x3a3a3a, hat: 0x2a2a2a, quest: true, lvl: 30,
    hello: 'Six years ago a tunnel under Hennepin Island caved in and the river nearly took the falls with it. We patched it with an apron and a wall. Something came up out of that tunnel before we sealed it.' },
  { id: 'mpls_newsboy', child: true, n: 'Sven the Newsboy', t: 'Minneapolis Tribune', x: 0, z: 80, ry: 0, col: 0x5a4a3a, hat: 0x3a3028, look: 'cap', amb: 1, lvl: 5, talk: 'Extra! Wheat at a dollar ten! Drowned men walking on Nicollet Island! Read all about it!' },
  // trades at Mechanics' Hall
  { id: 'mpls_smith', n: 'Erik Solberg', t: 'Millwright, teaches Smithing', x: -112, z: 149, ry: Math.PI, col: 0x3a2a22, hat: null, lvl: 30, hello: 'Every mill shaft on the river came out of a shop like mine. Want to learn?' },
  { id: 'mpls_tanner', n: 'Karl Weber', t: 'Harness Maker, teaches Leatherworking', x: -104, z: 149, ry: Math.PI, col: 0x6a4a30, hat: 0x2a2018, lvl: 30, hello: 'Belts for the mills, harness for the teams. Sit, I\'ll show you.' },
  { id: 'mpls_tailor', sex: 'f', n: 'Mrs. Hanna Lind', t: 'Dressmaker, teaches Tailoring', x: -96, z: 149, ry: Math.PI, col: 0x5a3a5a, hat: null, lvl: 30, hello: 'Flour sacking makes a fine apron. Silk makes a finer dress. I sew both.' },
  { id: 'mpls_apoth', n: 'Dr. Oskar Lund', t: 'Chemist, teaches Tonic Brewing', x: -88, z: 149, ry: Math.PI, col: 0x2a3a2a, hat: 0x1a1a1a, look: 'tophat', lvl: 30, hello: 'Something for the lungs. Every miller breathes flour all day.' },
  { id: 'mpls_xsmith', n: 'Master Ivar Nesheim', t: 'Expert Smithing, plans', x: -120, z: 128, ry: Math.PI / 2, col: 0x2a2018, hat: null, lvl: 30, hello: 'Master work. Show me you\'ve earned it.' },
  { id: 'mpls_xleather', sex: 'f', n: 'Mme. Lisette Duval', t: 'Expert Leatherworking and Tailoring, patterns', x: -80, z: 128, ry: -Math.PI / 2, col: 0x4a2a3a, hat: null, lvl: 30, hello: 'Patterns from Paris and Chicago. For experts only.' },
  { id: 'mpls_livery', n: 'Lars Gundersen', t: 'Livery', x: -140, z: 149, ry: Math.PI, col: 0x5a4030, hat: 0x7a6040, lvl: 30, hello: 'Mill teams, carriage horses and a few that can still outrun the train to Anoka.' },
  // the police
  { id: 'mpls_guard1', n: 'Minneapolis Policeman', t: 'City Police', x: -36, z: 50, ry: Math.PI, col: 0x22304a, hat: 0x141a2a, look: 'cap', lvl: 35, talk: 'Over the bridge is Nicollet Island and old St. Anthony. Don\'t stop on the island after dark.' },
  { id: 'mpls_guard2', n: 'Minneapolis Policeman', t: 'City Police', x: -196, z: 70, ry: Math.PI / 2, col: 0x22304a, hat: 0x141a2a, look: 'cap', lvl: 35, talk: 'Upriver is the log boom. The boom men don\'t like visitors.' },
  { id: 'mpls_guard3', n: 'Minneapolis Policeman', t: 'City Police', x: 154, z: 52, ry: Math.PI, col: 0x22304a, hat: 0x141a2a, look: 'cap', lvl: 35, talk: 'Below the falls are the mill yards. The rats there are bigger than the cats.' },
];
const TRAINERS = [{ id: 'mpls_mentor', n: 'Colonel Ingvald Haug', t: 'Mentor of Every Calling', x: 0, z: 72, ry: Math.PI, col: 0x3a3a4a, hat: 0x22222a, lvl: 30,
  hello: 'Every Calling, every lesson. I led a Minnesota regiment in the war. You will find me easier to please than the Confederacy did.' }];

// ---------------- monsters ----------------
const MOBS = {
  millrat: { n: 'Mill Yard Rat', kind: 'beast', lvl: [10, 11], model: 'coyote', col: 0xb8b0a0, scale: 0.5, speed: 1.0, atk: 2.1, social: 8, aggro: 9 },
  drowned: { n: 'Falls Drowned', kind: 'undead', lvl: [10, 11], model: 'human', col: 0x4a5a5a, hat: 0x2a3434, hunch: true, speed: 0.95, atk: 2.2, social: 10, aggro: 11 },
  lumbertough: { n: 'Boom Gang Tough', kind: 'human', lvl: [11, 12], model: 'human', col: 0x5a2a22, hat: 0x2a2a2a, kerchief: 0x2a3a5a, speed: 1.0, atk: 2.3, social: 14, aggro: 13 },
  dustwraith: { n: 'Flour Dust Wraith', kind: 'undead', lvl: [11, 12], model: 'wraith', col: 0xf0ece0, ranged: 20, speed: 0.95, atk: 2.4, social: 12, aggro: 13, school: 'shadow' },
  tunnelhorror: { n: 'The Thing from the Tunnel', kind: 'spider', lvl: [13, 13], model: 'spider', col: 0x3a4a4a, elite: true, scale: 2.2, speed: 0.95, atk: 2.4, social: 16, aggro: 16, named: true },
};
const NAMEDLOOT = { tunnelhorror: { q: 2, ilb: 2, drops: 1, items: [
  { n: 'Tunnel Diver\'s Helm', s: 'head', cls: 'warden', q: 2, sfx: 'bulwark' }, { n: 'Millstone Pendant', s: 'neck', cls: 'hexer', q: 2, sfx: 'prophet' },
  { n: 'Flour-Dusted Vestments', s: 'chest', cls: 'lamplighter', q: 2, sfx: 'preacher' }, { n: 'Engineer\'s Long Rifle', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' },
  { n: 'Chitin-Hilt Knife', s: 'weapon', cls: 'drifter', q: 2, sfx: 'sidewinder' }] } };

// ---------------- quests ----------------
const at = (x, z) => ({ x, z, map: MP });
const QUESTS = {
  mpls_tour: { n: 'The Mill City', giver: 'mpls_boss', lvl: 10, req: [], at: at(20, 118),
    text: 'Learn the city before you work for it. Meet Mr. Fjeld at the First National, Mr. Whitcomb at the Chamber of Commerce, Mrs. Nygaard at the Nicollet House and Bjorn Halvorsen at Union Depot. Then come back.',
    obj: [{ k: 'talk', npc: 'mpls_bank', n: 1, d: 'Meet Mr. Fjeld at the bank' }, { k: 'talk', npc: 'mpls_exch', n: 1, d: 'Meet Mr. Whitcomb at the Chamber of Commerce' },
      { k: 'talk', npc: 'mpls_inn', n: 1, d: 'Meet Mrs. Nygaard at the Nicollet House' }, { k: 'talk', npc: 'mpls_station', n: 1, d: 'Meet Bjorn Halvorsen at Union Depot' }],
    xp: 1300, money: 500, done: 'Good. Mechanics\' Hall on Hennepin teaches every trade, and its Experts teach the rest.' },
  mpls_rats: { n: 'Rats in the Mill Yards', giver: 'mpls_miller', lvl: 10, req: [], at: at(200, 80),
    text: 'The rats in the mill yards below the falls have grown fat and white on flour, and bold enough to bite the teamsters. Kill ten of them.',
    obj: [{ k: 'kill', mobs: ['millrat'], n: 10, d: 'Mill Yard Rats' }], xp: 1600, money: 450, gear: 'wrist', done: 'White as ghosts, every one. They\'ve been eating our flour for a year.' },
  mpls_drowned: { n: 'Nicollet Island', giver: 'mpls_priest', lvl: 10, req: [], at: at(-80, 16),
    text: 'The men the falls drowned are walking out of the water onto Nicollet Island at night. Cross the suspension bridge and lay ten of them to rest.',
    obj: [{ k: 'kill', mobs: ['drowned'], n: 10, d: 'Falls Drowned laid to rest' }], xp: 1600, money: 450, gear: 'hands', done: 'They all came up at the lower end of the island, you say, by the tunnel wall. God help us.' },
  mpls_boom: { n: 'The Boom Gang', giver: 'mpls_boom', lvl: 11, req: [], at: at(-260, 66),
    text: 'A gang of my own boom men are stealing logs off the boom, recutting the marks and selling them to the sawmill upriver. They beat a sorter half to death last week. Put eight of them down.',
    obj: [{ k: 'kill', mobs: ['lumbertough'], n: 8, d: 'Boom Gang Toughs' }], xp: 1800, money: 480, gear: 'legs', done: 'The boom is honest again. Mostly. Thank you.' },
  mpls_dust: { n: 'Dust Devils', giver: 'mpls_miller', lvl: 11, req: [], at: at(130, -40),
    text: 'The old mill on the east side burned last spring when the dust caught. Now the dust in its ruins rises up in the shape of men and drifts toward the other mills. If one gets inside the A Mill, it could blow the whole district apart. Put eight of them down.',
    obj: [{ k: 'kill', mobs: ['dustwraith'], n: 8, d: 'Flour Dust Wraiths' }], xp: 1900, money: 500, gear: 'chest', done: 'Thank God. Keep your lantern shut tight near my mill.' },
  mpls_sacks: { n: 'Stolen Flour', giver: 'mpls_miller', lvl: 11, req: [], at: at(200, 80),
    text: 'The rats aren\'t the only thieves in the yards. Somebody has been sending them for our sacks. Bring me six sack tags they dragged off, so I can see whose brand is on them.',
    obj: [{ k: 'drop', mobs: ['millrat'], ch: 0.5, item: 'Torn Sack Tag', n: 6, d: 'Torn Sack Tags' }], xp: 1700, money: 600, done: 'Our brand, all of them, and chewed. So the rats just like our flour. Fair enough.' },
  mpls_notes: { n: 'The Engineer\'s Survey', giver: 'mpls_engineer', lvl: 10, req: [], at: at(-46, 18),
    text: 'My survey of the old tunnel was in a tin box I dropped on Nicollet Island when the drowned came at me. Fetch it. I need to know how far that tunnel really went.',
    obj: [{ k: 'pick', item: 'surveybox', n: 1, d: 'The engineer\'s survey box' }], xp: 1300, money: 400, done: 'It went under the whole island. And something widened it, after.' },
  mpls_horror: { n: 'The Thing from the Tunnel', giver: 'mpls_engineer', lvl: 12, req: ['mpls_drowned'], at: at(-36, 18),
    text: 'Whatever came up out of the Eastman tunnel nests at the lower tip of Nicollet Island, right above the falls, and the drowned are its servants. Take a posse and end it before it undermines the falls for good.',
    obj: [{ k: 'kill', mobs: ['tunnelhorror'], n: 1, d: 'The Thing from the Tunnel' }], xp: 2800, money: 1200, gq: 2, done: 'The drowned went back into the river and stayed there. The falls are safe, and so is the city. You have my thanks, and the Mayor\'s.' },
  mpls_tab: { n: 'The Boom Master\'s Tab', giver: 'mpls_inn', lvl: 10, req: [], at: at(-232, 64),
    text: 'Rasmus Vik the boom master has run a tab at the Nicollet House since the spring drive and never paid it. He\'s at the log boom upriver. Remind him, gently, and listen to his stories. Everyone else has.',
    obj: [{ k: 'talk', npc: 'mpls_boom', n: 1, d: 'Speak with Rasmus Vik at the log boom' }], xp: 1200, money: 300, done: 'He paid? In full? You could run for mayor.' },
};
const ORDER = ['mpls_tour', 'mpls_rats', 'mpls_drowned', 'mpls_notes', 'mpls_tab', 'mpls_boom', 'mpls_dust', 'mpls_sacks', 'mpls_horror'];
D.MP_QUESTS = ORDER.slice();

W.defineRegion({
  id: MP, n: 'Minneapolis', home: 'Minneapolis', state: 'Minnesota', personage: 'settler', lvl: [10, 13], capital: true, lon: -93.27, lat: 44.98,
  sky: { hor: 0xd8dce0, top: 0x6a8cb8, sun: 0xfff0e0, k: 0.35 }, noDust: true,
  height: W.minneapolisHeight, buildings: W.MP_BUILDINGS, streets: STREETS,
  start: { x: -197, z: 96 }, grave: { x: -170, z: 230 }, rail: { x: -197, z: 96, npc: 'mpls_station' },
  labels: [['Minneapolis', 0, 260], ['St. Anthony Falls', 0, 0], ['Mississippi River', -150, 20], ['Nicollet Island', -70, 0], ['Bridge Square', -40, 60], ['Mill District', 90, 40],
    ['St. Anthony', 0, -160], ['University of Minnesota', 190, -120], ['The Log Boom', -260, 40], ['The Mill Yards', 210, 60]],
  area(x, z) {
    if (W.MP_ISLANDK(x, z) > 0.5) return 'Nicollet Island';
    if (Math.abs(z - riverZ(x)) < 22 && bridgeK(x, z) < 0.5) return Math.abs(x - FALLS_X) < 14 ? 'St. Anthony Falls' : 'Mississippi River';
    if (z < riverZ(x)) return x > 150 ? 'University of Minnesota' : 'St. Anthony';
    if (x > -60 && x < -20 && z < 80) return 'Bridge Square';
    if (z < 76 && x > 0 && x < 160) return 'Mill District';
    if (x > 166 && z < 130) return 'The Mill Yards';
    if (x < -210 && z < 120) return 'The Log Boom';
    return 'Minneapolis';
  },
  npcs: NPCS, trainers: TRAINERS, mobs: MOBS, named: NAMEDLOOT,
  spawns: [['millrat', 210, 80, 18, 7], ['millrat', 230, 110, 10, 4],
    ['drowned', -90, riverZ(-90), 5, 8], ['drowned', -58, riverZ(-58), 4, 3],
    ['lumbertough', -262, 66, 14, 8], ['lumbertough', -290, 90, 10, 4],
    ['dustwraith', 140, -40, 12, 7], ['dustwraith', 150, -70, 8, 3], ['tunnelhorror', -36, riverZ(-36), 1, 1]],
  picks: { surveybox: { hint: 'A tin box of tunnel surveys, dented and wet. Franklin Cooke the falls engineer wants it.' } },
  pickups: [['surveybox', -46, riverZ(-46), 1, 1, 'Survey Box']],
  quests: QUESTS, order: ORDER,
  explore: [['St. Anthony Falls', -6, 50, 14], ['Bridge Square', -40, 70, 14], ['The Washburn A Mill', 40, 74, 14], ['Nicollet Island', -80, 16, 14], ['The Winslow House', 40, -36, 14],
    ['The University', 190, -74, 16], ['The Log Boom', -250, 60, 20], ['The Mill Yards', 210, 80, 20], ['Union Depot', -196, 96, 12]],
  mailboxes: [{ x: -30, z: 72 }, { x: -196, z: 112 }], forge: { x: -100, z: 128, n: 'Hennepin forge' },
  rails: [[MP, 'nyc', 10], [MP, 'chicago', 10], [MP, 'phoenix', 10], [MP, 'nola', 10]],
  bankers: ['mpls_bank'], auctioneers: ['mpls_exch'],
  acts: { mpls_smith: 'bess', mpls_tanner: 'crane', mpls_tailor: 'pruitt', mpls_apoth: 'mabry', mpls_xsmith: 'kettle', mpls_xleather: 'navarro', mpls_livery: 'juniper', mpls_inn: 'ma' },
  svc: { mpls_bank: ['bank'], mpls_exch: ['bank'], mpls_post: ['bank'], mpls_station: ['travel'], mpls_livery: ['travel'], mpls_inn: ['vendor'], mpls_mentor: ['trainer'],
    mpls_smith: ['trainer'], mpls_tanner: ['trainer'], mpls_tailor: ['trainer'], mpls_apoth: ['trainer'], mpls_xsmith: ['trainer', 'vendor'], mpls_xleather: ['trainer', 'vendor'] },
  notes: { mpls_bank: 'Bank vault', mpls_exch: 'Trading board (auction)', mpls_post: 'Post office and mailbox', mpls_station: 'Rail to Anoka, New York, Chicago, New Orleans and Phoenix', mpls_livery: 'Horses for sale',
    mpls_inn: 'Hotel, food and cooking supplies', mpls_mentor: 'Trains every Calling', mpls_smith: 'Smithing trainer, the Hennepin forge', mpls_tanner: 'Leatherworking trainer', mpls_tailor: 'Tailoring trainer',
    mpls_apoth: 'Tonic Brewing trainer', mpls_xsmith: 'Expert Smithing, plans', mpls_xleather: 'Expert Leatherworking and Tailoring, patterns', mpls_boss: 'Quartermaster, City of Minneapolis goods' },
  factions: { minneapolis: { n: 'City of Minneapolis', d: 'The millers, the lumbermen and the city they built at the falls. Friendly or better opens the Mayor\'s goods.', qm: 'mpls_boss', start: 0 },
    boomgang: { n: 'The Boom Gang', d: 'Crooked boom men who steal logs off the river and beat anyone who notices. They hate you more with every one you put down.', start: -3000, enemy: true } },
  giverFaction: { mpls_boss: 'minneapolis', mpls_miller: 'minneapolis', mpls_priest: 'minneapolis', mpls_boom: 'minneapolis', mpls_engineer: 'minneapolis', mpls_exch: 'minneapolis', mpls_inn: 'minneapolis', mpls_station: 'minneapolis' },
  killRep: { millrat: [['minneapolis', 3]], drowned: [['minneapolis', 4]], lumbertough: [['minneapolis', 5], ['boomgang', -10]], dustwraith: [['minneapolis', 5]], tunnelhorror: [['minneapolis', 160]] },
  factionGoods: { minneapolis: [[4, 'hands', 2, 11, 'Miller\'s Leather Gloves', 900], [5, 'neck', 2, 12, 'Gold Medal Flour Medallion', 1600], [6, 'weapon', 3, 13, 'Presentation Rifle of the Mill City', 3600]] },
  questRep: { mpls_horror: 500 },
});
if (D.addShop) {
  D.addShop('gun_mpls', { npc: 'mpls_gun', map: MP, kind: 'gun', x: 100, z: 76, face: -1, wl: [10, 12, 14], al: [11, 13], n: 'Haakon Rud', t: 'Gunsmith', col: 0x2a2220, hat: 0x1a1414 });
  D.addShop('out_mpls', { npc: 'mpls_out', sex: 'f', map: MP, kind: 'outfit', x: 112, z: 76, face: -1, al: [10, 12, 14], n: 'Elsa Brun', t: 'Outfitter', col: 0x4a2a3a, hat: 0x2a1a24 });
}
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qminneapolis', 1, 'Mill City', 'Complete every quest in Minneapolis.', 20, 1, ch => D.MP_QUESTS.every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_minneapolis', 2, 'At the Falls', 'Visit St. Anthony Falls, Bridge Square, the Washburn A Mill, Nicollet Island, the Winslow House, the University, the Log Boom, the Mill Yards and Union Depot.', 15, 9,
    ch => D.EXPLORE.filter(X => X[4] === MP && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['tunnelhorror', 3, 'Sealed', 'Defeat the Thing from the Tunnel.', 10, 1, 'kill:tunnelhorror']);
}
if (D.HOMELANDS) Object.assign(D.HOMELANDS.settler, { start: 'minnesota', capital: MP });

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
