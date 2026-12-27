// SUNDOWN REACH - 0.36: Chicago, the Outlaw capital, two years after the Great Fire. The rebuilt downtown south of the
// river (the Court House going up again in scaffolding, the Board of Trade, the Palmer House, the First National Bank, the
// Custom House), the swing bridges over the Chicago River, Lake Michigan and the Great Central Depot on the lakefront, the
// Burnt District north of the river with the Water Tower standing alone in the ruins, and the West Side lumber yards and
// the Union Stock Yards beyond the South Branch. Levels 10 to 13. Trains from Joliet (level 9), and the trunk lines to New
// York, New Orleans and Phoenix (level 10).
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const C = 'chicago';

// ---------------- the ground ----------------
const shoreX = (z) => 214 + 6 * Math.sin(z / 50);
const branchX = (z) => -120 + 4 * Math.sin(z / 40);
const MAIN_Z = -60;
const BRIDGES_MAIN = [-60, 20, 100], BRIDGES_BRANCH = [-160, 0, 80];
W.CHI_SHORE = shoreX; W.CHI_BRANCH = branchX; W.CHI_MAIN_Z = MAIN_Z; W.CHI_BRIDGES = { main: BRIDGES_MAIN, branch: BRIDGES_BRANCH };
// distance to the river: the main stem from the forks to the lake, and the North and South Branches
W.CHI_RIVERD = (x, z) => Math.min(x > branchX(MAIN_Z) ? Math.abs(z - MAIN_Z) : 1e3, Math.abs(x - branchX(z)));
const onBridge = (x, z) => {
  let k = 0;
  for (const bx of BRIDGES_MAIN) k = Math.max(k, ss(5.2, 4.2, Math.abs(x - bx)) * ss(16, 12, Math.abs(z - MAIN_Z)));
  for (const bz of BRIDGES_BRANCH) k = Math.max(k, ss(5.2, 4.2, Math.abs(z - bz)) * ss(16, 12, Math.abs(x - branchX(z))));
  return k;
};
W.chicagoHeight = function (x, z) {
  let h = 1.4 + 0.2 * noise(x / 60, z / 60) + 0.05 * noise(x / 7, z / 7);
  const dr = W.CHI_RIVERD(x, z);
  h -= (h + 4.0) * ss(10, 5, dr) * (1 - onBridge(x, z));
  const dl = x - shoreX(z); h -= (h + 5.0) * ss(-2, 10, dl);
  return h;
};
W.CHI_WATER = { y: -0.3 };
W.NOSWIM[C] = -2.0;

// ---------------- the city ----------------
const XS = [-100, -60, -20, 20, 60, 100, 140], ZS = [-40, 0, 40, 80, 120, 160];
const NAMED = [
  [40, 58, 28, 26, 14, 'capitolwork', 'Court House', 's'],
  [80, 20, 26, 26, 14, 'exchange', 'Board of Trade', 's'],
  [0, 100, 30, 28, 16, 'hotel', 'Palmer House', 's'],
  [-40, 20, 26, 26, 12, 'bank', 'First National Bank', 's'],
  [-80, 100, 26, 26, 12, 'cityhall', 'Custom House and Post Office', 's'],
  [120, 100, 20, 30, 12, 'church', 'Second Presbyterian', 's'],
  [-40, 140, 30, 12, 9, 'castiron', 'Mechanics\' Hall', 's'],
  [-80, 140, 22, 14, 7, 'stable', 'Lake Street Livery', 's'],
  [184, 20, 14, 26, 9, 'depot', 'Great Central Depot', 'e'],
  [40, -200, 12, 12, 26, 'watertower', 'The Water Tower', 's'],
  [110, -240, 40, 20, 8, 'ruin', 'McCormick Reaper Works', 's'],
  [-250, 220, 40, 14, 7, 'shed', 'Union Stock Yards', 'n'], [-196, 266, 30, 12, 6, 'shed', '', 'n'], [-290, 268, 24, 12, 6, 'shed', '', 'n'],
  [-200, -100, 30, 14, 7, 'warehouse', 'Lumber Mill', 'e'], [-246, -100, 24, 14, 7, 'warehouse', '', 'e'],
];
const SKIP = [
  { x0: 20, x1: 60, z0: 40, z1: 80 }, { x0: 60, x1: 100, z0: 0, z1: 40 }, { x0: -20, x1: 20, z0: 80, z1: 120 }, { x0: -60, x1: -20, z0: 0, z1: 40 },
  { x0: -100, x1: -60, z0: 80, z1: 120 }, { x0: 100, x1: 140, z0: 80, z1: 120 }, { x0: -100, x1: -20, z0: 120, z1: 160 },
];
const GRID = W.cityGrid({ xs: XS, zs: ZS, sw: 8, skip: SKIP, seed: 1871, h: [9, 16], dep: [12, 16], kinds: [['brickrow', 3], ['castiron', 3], ['office', 2], ['store', 2], ['hotel', 1]] });
const ZN = [-240, -200, -160, -120, -84];
const RUINS = W.cityGrid({ xs: XS, zs: ZN, sw: 8, seed: 1872, h: [4, 8], dep: [10, 14], kinds: [['ruin', 1]],
  skip: [{ x0: 20, x1: 60, z0: -240, z1: -160 }, { x0: 80, x1: 140, z0: -260, z1: -200 }] }).filter((b, i) => i % 3 !== 1);   // gaps where the rubble was cleared
const WESTX = [-290, -250, -210, -170], WESTZ = [-40, 0, 40, 80, 120];
const WEST = W.cityGrid({ xs: WESTX, zs: WESTZ, sw: 8, seed: 1873, h: [6, 9], dep: [10, 13], kinds: [['frame', 4], ['store', 1], ['tenement', 1]] });
const SOUTHZ = [160, 200, 240, 280, 320];
const SOUTHSIDE = W.cityGrid({ xs: XS, zs: SOUTHZ, sw: 8, seed: 1874, h: [7, 11], dep: [10, 14], kinds: [['brickrow', 3], ['frame', 2], ['store', 1], ['tenement', 1]] }).filter((b, i) => i % 4 !== 3);
W.CHI_BUILDINGS = NAMED.concat(GRID, RUINS, WEST, SOUTHSIDE);
const STREETS = [];
for (const x of XS) { STREETS.push({ x0: x - 4, x1: x + 4, z0: -44, z1: 164 }); STREETS.push({ x0: x - 4, x1: x + 4, z0: -244, z1: -80 }); }
for (const z of ZS) STREETS.push({ x0: -104, x1: 144, z0: z - 4, z1: z + 4 });
for (const z of ZN) STREETS.push({ x0: -104, x1: 144, z0: z - 4, z1: z + 4 });
for (const x of XS) STREETS.push({ x0: x - 4, x1: x + 4, z0: 164, z1: 324 });
for (const z of SOUTHZ.slice(1)) STREETS.push({ x0: -104, x1: 144, z0: z - 4, z1: z + 4 });
for (const x of BRIDGES_MAIN) STREETS.push({ x0: x - 4, x1: x + 4, z0: -80, z1: -40 });
for (const z of BRIDGES_BRANCH) STREETS.push({ x0: -174, x1: -100, z0: z - 4, z1: z + 4 });
for (const x of WESTX) STREETS.push({ x0: x - 4, x1: x + 4, z0: -44, z1: 124 });
for (const z of WESTZ) STREETS.push({ x0: -294, x1: -166, z0: z - 4, z1: z + 4 });
STREETS.push({ x0: -174, x1: -166, z0: 124, z1: 290 });                                          // Halsted Street out to the stock yards
W.CHI_STREETS = STREETS;
W.CHI_RAIL_X = 203;

// ---------------- people ----------------
const NPCS = [
  { id: 'chi_boss', n: 'Alderman Michael Cassidy', t: 'City of Chicago', x: 40, z: 76, ry: Math.PI, col: 0x22222e, hat: 0x101018, look: 'bowler', quest: true, lvl: 30,
    hello: 'Welcome to Chicago, friend. The whole town burned down two years ago and we built it back bigger in a year. Nobody here asks where your money came from. We just ask that you spend it here.' },
  { id: 'chi_bank', n: 'Mr. Lyman Thorne', t: 'First National Bank', x: -40, z: 36, ry: Math.PI, col: 0x22222e, hat: 0x101018, look: 'tophat', lvl: 30,
    hello: 'Our vault came through the fire with every dollar in it. Yours is waiting, exactly as you left it, in any of our branches from New York to the Territories.' },
  { id: 'chi_exch', n: 'Mr. Barnabas Kett', t: 'Board of Trade', x: 80, z: 36, ry: Math.PI, col: 0x3a2a2a, hat: 0x1a1414, look: 'tophat', quest: true, lvl: 30,
    hello: 'Wheat, corn, pork bellies, and everything else in the world. The board shows every listing in America. Buy low, sell high, and never stand between two brokers.' },
  { id: 'chi_inn', sex: 'f', n: 'Mrs. Honoria Bell', t: 'Palmer House', x: 0, z: 117, ry: Math.PI, col: 0x6a2a3a, hat: null, vendor: true, quest: true, lvl: 30,
    hello: 'The Palmer House, built fireproof, the second time. Steak, oysters, and a barbershop floor tiled with silver dollars. Truly.' },
  { id: 'chi_post', n: 'Augustus Brandt', t: 'Postmaster', x: -80, z: 116, ry: Math.PI, col: 0x3a3a4a, hat: 0x22222a, lvl: 30, talk: 'Letters by every train, east and west. The box is by the steps.' },
  { id: 'chi_station', n: 'Cornelius Ware', t: 'Great Central Depot', x: 196, z: 26, ry: Math.PI / 2, col: 0x2d3e5a, hat: 0x1a2436, quest: true, lvl: 30,
    hello: 'Great Central Depot. The Rock Island to Joliet, and the trunk lines to New York, New Orleans and the Territories.' },
  { id: 'chi_marshal', n: 'Fire Marshal Dennis Swenie', t: 'Chicago Fire Department', x: 0, z: -40, ry: Math.PI, col: 0x22304a, hat: 0x141a2a, look: 'cap', quest: true, lvl: 30,
    hello: 'Across the river is the Burnt District. Two years on and half of it is still ash and chimneys, and the looters and worse come out of it every night.' },
  { id: 'chi_priest', n: 'Father Dominic Hale', t: 'Holy Name Parish', x: 40, z: -191, ry: Math.PI, col: 0x1e1e22, hat: 0x111114, quest: true, lvl: 30,
    hello: 'The Water Tower stood when everything around it burned. I say Mass in its shadow until the church is rebuilt. Lately the ashes in the streets get up and walk.' },
  { id: 'chi_harbor', n: 'Captain Eli Sorensen', t: 'Harbormaster', x: 170, z: -38, ry: Math.PI, col: 0x2a3a4a, hat: 0x1a2a3a, look: 'cap', quest: true, lvl: 30,
    hello: 'Lumber schooners from Michigan, grain boats to Buffalo, and every smuggler on the Lakes. This is the busiest harbor in the world, friend, and the dirtiest.' },
  { id: 'chi_yards', n: 'Otto Kranz', t: 'Union Stock Yards', x: -250, z: 210, ry: 0, col: 0x5a3a2a, hat: 0x3a2a1a, quest: true, lvl: 30,
    hello: 'Every hog and steer between here and Kansas comes through these pens. So do men who kill for a living, and some of them have stopped being particular about what.' },
  { id: 'chi_newsboy', child: true, n: 'Mickey the Newsboy', t: 'Chicago Tribune', x: -20, z: 0, ry: 0, col: 0x5a4a3a, hat: 0x3a3028, look: 'cap', amb: 1, lvl: 5, talk: 'Extra! Board of Trade in uproar! Ghosts on the North Side! Read all about it, two cents!' },
  { id: 'chi_organ', n: 'Signor Bellini', t: 'Organ Grinder', x: 0, z: 84, ry: 0, col: 0x4a2a2a, hat: 0x2a1a1a, amb: 1, lvl: 3, talk: 'Music for the rich, music for the poor, and the monkey takes the pennies.' },
  // trades at Mechanics' Hall
  { id: 'chi_smith', n: 'Henrik Dahl', t: 'Ironworker, teaches Smithing', x: -52, z: 149, ry: Math.PI, col: 0x3a2a22, hat: null, lvl: 30, hello: 'Every iron front on State Street came out of a foundry like mine. Want to learn?' },
  { id: 'chi_tanner', n: 'Josef Novak', t: 'Harness Maker, teaches Leatherworking', x: -44, z: 149, ry: Math.PI, col: 0x6a4a30, hat: 0x2a2018, lvl: 30, hello: 'Leather from the yards, the best in the world. Sit, I\'ll show you.' },
  { id: 'chi_tailor', sex: 'f', n: 'Mrs. Bridget Flynn', t: 'Dressmaker, teaches Tailoring', x: -36, z: 149, ry: Math.PI, col: 0x5a3a5a, hat: null, lvl: 30, hello: 'Silk on Prairie Avenue, wool on the West Side. I sew for both.' },
  { id: 'chi_apoth', n: 'Dr. Felix Amsel', t: 'Chemist, teaches Tonic Brewing', x: -28, z: 149, ry: Math.PI, col: 0x2a3a2a, hat: 0x1a1a1a, look: 'tophat', lvl: 30, hello: 'Bitters, tonics, and something for the lungs. Everyone in this city breathes smoke.' },
  { id: 'chi_xsmith', n: 'Master Anders Kjeldsen', t: 'Expert Smithing, plans', x: -60, z: 128, ry: Math.PI / 2, col: 0x2a2018, hat: null, lvl: 30, hello: 'Master work. Show me you\'ve earned it.' },
  { id: 'chi_xleather', sex: 'f', n: 'Mme. Celestine Roux', t: 'Expert Leatherworking and Tailoring, patterns', x: -20, z: 128, ry: -Math.PI / 2, col: 0x4a2a3a, hat: null, lvl: 30, hello: 'Patterns from Paris and New York. For experts only.' },
  { id: 'chi_livery', n: 'Patrick Doyle', t: 'Livery', x: -80, z: 150, ry: Math.PI, col: 0x5a4030, hat: 0x7a6040, lvl: 30, hello: 'Dray horses, carriage horses and a few that can still run.' },
  // the police
  { id: 'chi_guard1', n: 'Chicago Policeman', t: 'City Police', x: 20, z: -46, ry: Math.PI, col: 0x22304a, hat: 0x141a2a, look: 'cap', lvl: 35, talk: 'Over the bridge is the Burnt District. Keep your gun out and your purse in.' },
  { id: 'chi_guard2', n: 'Chicago Policeman', t: 'City Police', x: -100, z: 80, ry: Math.PI / 2, col: 0x22304a, hat: 0x141a2a, look: 'cap', lvl: 35, talk: 'West over the South Branch, then down Halsted to the stock yards. You\'ll smell them first.' },
  { id: 'chi_guard3', n: 'Chicago Policeman', t: 'City Police', x: 150, z: -30, ry: Math.PI / 2, col: 0x22304a, hat: 0x141a2a, look: 'cap', lvl: 35, talk: 'Smugglers land on the beach north of the river mouth. The harbormaster wants them gone.' },
];
const TRAINERS = [{ id: 'chi_mentor', n: 'Colonel Silas Ward', t: 'Mentor of Every Calling', x: 60, z: 76, ry: Math.PI, col: 0x3a3a4a, hat: 0x22222a, lvl: 30,
  hello: 'Every Calling, every lesson. I trained men for the war, and gunmen for the aldermen after. The aldermen paid better.' }];

// ---------------- monsters ----------------
const MOBS = {
  looter: { n: 'Burnt District Looter', kind: 'human', lvl: [10, 11], model: 'human', col: 0x3a3632, hat: 0x2a2622, kerchief: 0x4a3a2a, speed: 1.0, atk: 2.2, social: 12, aggro: 12 },
  ashdead: { n: 'Ash Revenant', kind: 'undead', lvl: [10, 11], model: 'human', col: 0x4a4440, hat: 0x2a2826, hunch: true, speed: 0.95, atk: 2.2, social: 10, aggro: 11 },
  lakesmuggler: { n: 'Lake Smuggler', kind: 'human', lvl: [11, 12], model: 'human', col: 0x2a3a4a, hat: 0x1a2a3a, ranged: 22, speed: 1.0, atk: 2.3, social: 14, aggro: 13 },
  butcher: { n: 'Packingtown Butcher', kind: 'human', lvl: [11, 12], model: 'human', col: 0xd8d0c0, hat: 0x6a2a22, speed: 1.0, atk: 2.4, social: 14, aggro: 14 },
  ashking: { n: 'The Ash King', kind: 'undead', lvl: [13, 13], model: 'human', col: 0x2a2624, hat: 0x6a1a0a, kerchief: 0xd06020, school: 'fire', ranged: 20, elite: true, scale: 1.35, speed: 1.0, atk: 2.4, social: 16, aggro: 16, named: true },
};
const NAMEDLOOT = { ashking: { q: 2, ilb: 2, drops: 1, items: [
  { n: 'Crown of Cinders', s: 'head', cls: 'hexer', q: 2, sfx: 'prophet' }, { n: 'Fire Axe of Engine Company 5', s: 'weapon', cls: 'warden', q: 2, sfx: 'buffalo' },
  { n: 'Smoke-Stained Vestments', s: 'chest', cls: 'lamplighter', q: 2, sfx: 'preacher' }, { n: 'October Revolver', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' },
  { n: 'Coal-Black Gauntlets', s: 'hands', cls: 'drifter', q: 2, sfx: 'sidewinder' }] } };

// ---------------- quests ----------------
const at = (x, z) => ({ x, z, map: C });
const QUESTS = {
  chi_tour: { n: 'The Windy City', giver: 'chi_boss', lvl: 10, req: [], at: at(20, 40),
    text: 'Learn the town before you work for it. Meet Mr. Thorne at the First National, Mr. Kett at the Board of Trade, Mrs. Bell at the Palmer House and Cornelius Ware at the Great Central Depot on the lakefront. Then come back.',
    obj: [{ k: 'talk', npc: 'chi_bank', n: 1, d: 'Meet Mr. Thorne at the bank' }, { k: 'talk', npc: 'chi_exch', n: 1, d: 'Meet Mr. Kett at the Board of Trade' },
      { k: 'talk', npc: 'chi_inn', n: 1, d: 'Meet Mrs. Bell at the Palmer House' }, { k: 'talk', npc: 'chi_station', n: 1, d: 'Meet Cornelius Ware at the depot' }],
    xp: 1300, money: 500, done: 'Good. Mechanics\' Hall on Lake Street teaches every trade, and its Experts teach the rest.' },
  chi_looters: { n: 'Looters in the Ashes', giver: 'chi_marshal', lvl: 10, req: [], at: at(-20, -160),
    text: 'Looters still pick through the Burnt District across the river, and they knife anybody who finds something first. Cross a bridge and clear ten of them out.',
    obj: [{ k: 'kill', mobs: ['looter'], n: 10, d: 'Burnt District Looters' }], xp: 1600, money: 450, gear: 'wrist', done: 'Fewer of them, anyway. They all wore a burnt cross on the arm. That\'s new.' },
  chi_bell: { n: 'The Court House Bell', giver: 'chi_marshal', lvl: 10, req: [], at: at(-20, -150),
    text: 'The great bell of the old Court House rang the fire alarm until the tower fell in on it. Looters carted the pieces north to sell. The city wants them back for the new tower. Find six.',
    obj: [{ k: 'pick', item: 'bellshard', n: 6, d: 'Pieces of the Court House Bell' }], xp: 1300, money: 400, done: 'They\'ll melt it down and ring it again. Chicago doesn\'t throw anything away.' },
  chi_ash: { n: 'Ashes to Ashes', giver: 'chi_priest', lvl: 10, req: [], at: at(20, -220),
    text: 'Three hundred died in the fire, and not all of them were found. Now the ashes in the North Side streets rise up in the shapes of men. Lay ten of them to rest.',
    obj: [{ k: 'kill', mobs: ['ashdead'], n: 10, d: 'Ash Revenants laid to rest' }], xp: 1600, money: 450, gear: 'hands', done: 'They walk toward the ruins of the reaper works. Something there is calling them.' },
  chi_smugglers: { n: 'Smugglers on the Beach', giver: 'chi_harbor', lvl: 11, req: [], at: at(190, -170),
    text: 'Smugglers run whiskey and stolen goods in from the Canadian side and land them on the beach north of the river mouth. They shoot at my harbor boats. Clear eight off my beach.',
    obj: [{ k: 'kill', mobs: ['lakesmuggler'], n: 8, d: 'Lake Smugglers' }], xp: 1800, money: 480, gear: 'legs', done: 'Good. Whatever you found on them is yours. I didn\'t see it.' },
  chi_butchers: { n: 'Packingtown', giver: 'chi_yards', lvl: 11, req: [], at: at(-240, 250),
    text: 'Some of the butchers in the pens have gone strange since the fire. They work all night, they don\'t talk, and they\'ve started on the yard hands. Put eight of them down.',
    obj: [{ k: 'kill', mobs: ['butcher'], n: 8, d: 'Packingtown Butchers' }], xp: 1900, money: 500, gear: 'chest', done: 'Ash on their aprons, every one. Like they\'d been rolling in it.' },
  chi_cleavers: { n: 'The Cleavers', giver: 'chi_yards', lvl: 11, req: [], at: at(-240, 250),
    text: 'Bring me six of their cleavers. The handles are carved with something, and the Father at the Water Tower wants to see what.',
    obj: [{ k: 'drop', mobs: ['butcher'], ch: 0.5, item: 'Carved Cleaver', n: 6, d: 'Carved Cleavers' }], xp: 1700, money: 600, done: 'A crown made of flames, cut into every one. You know where to take them.' },
  chi_ashking: { n: 'The Ash King', giver: 'chi_priest', lvl: 12, req: ['chi_ash'], at: at(110, -222),
    text: 'Whatever started the fire did not burn with the city. It sits in the ruins of the McCormick Reaper Works and calls itself the Ash King, and it wants Chicago to burn again. Take a posse and end it.',
    obj: [{ k: 'kill', mobs: ['ashking'], n: 1, d: 'The Ash King' }], xp: 2800, money: 1200, gq: 2, done: 'It fell apart into cinders and the wind off the lake took them. The North Side will build again. You have the city\'s thanks, and mine.' },
  chi_schooner: { n: 'The Lumber Schooner', giver: 'chi_inn', lvl: 10, req: [], at: at(170, -38),
    text: 'Captain Sorensen the harbormaster has run a tab at the Palmer House since the fire and never paid it. He\'s at the river mouth. Remind him, gently, and listen to his stories. Everyone else has.',
    obj: [{ k: 'talk', npc: 'chi_harbor', n: 1, d: 'Speak with Captain Sorensen at the river mouth' }], xp: 1200, money: 300, done: 'He paid? In full? You could run for alderman.' },
};
const ORDER = ['chi_tour', 'chi_looters', 'chi_bell', 'chi_ash', 'chi_schooner', 'chi_smugglers', 'chi_butchers', 'chi_cleavers', 'chi_ashking'];
D.CHI_QUESTS = ORDER.slice();

W.defineRegion({
  id: C, n: 'Chicago', home: 'Chicago', state: 'Illinois', personage: 'outlaw', lvl: [10, 13], capital: true, lon: -87.63, lat: 41.88,
  sky: { hor: 0xd0ccc0, top: 0x6a84a8, sun: 0xffe8c8, k: 0.35 }, noDust: true,
  height: W.chicagoHeight, buildings: W.CHI_BUILDINGS, streets: STREETS,
  start: { x: 198, z: 20 }, grave: { x: 168, z: 140 }, rail: { x: 198, z: 20, npc: 'chi_station' },
  labels: [['Chicago', 20, 190], ['Court House', 40, 44], ['Board of Trade', 80, 4], ['State Street', 20, 150], ['Chicago River', 60, -64], ['Lake Michigan', 270, 0],
    ['The Burnt District', 0, -260], ['The Water Tower', 40, -214], ['Great Central Depot', 184, 50], ['South Branch', -150, 40], ['North Branch', -150, -200],
    ['West Side', -230, -60], ['Union Stock Yards', -240, 290], ['Lake Park', 170, 100]],
  area(x, z) {
    if (W.CHI_RIVERD(x, z) < 10 && !onBridge(x, z)) return 'Chicago River';
    if (x > shoreX(z)) return 'Lake Michigan';
    if (Math.hypot(x - 40, z + 200) < 18) return 'The Water Tower';
    if (z < MAIN_Z && x > branchX(z)) return 'The Burnt District';
    if (x < -170 && z > 150) return 'Union Stock Yards';
    if (x < branchX(z)) return 'West Side';
    if (x > 146) return 'Lake Park';
    if (x > -105 && x < 145 && z > -45 && z < 165) return 'Downtown';
    if (x > -105 && x < 145 && z >= 165) return 'South Side';
    return 'Chicago';
  },
  npcs: NPCS, trainers: TRAINERS, mobs: MOBS, named: NAMEDLOOT,
  spawns: [['looter', -20, -160, 16, 8], ['looter', 100, -120, 12, 4],
    ['ashdead', 20, -240, 16, 8], ['ashdead', -60, -200, 12, 4],
    ['lakesmuggler', 192, -180, 14, 7], ['lakesmuggler', 194, -120, 10, 4],
    ['butcher', -230, 250, 20, 8], ['butcher', -200, 200, 12, 4], ['ashking', 110, -222, 2, 1]],
  picks: { bellshard: { hint: 'A curved piece of broken bronze from the old Court House bell. The Fire Marshal wants it.' } },
  pickups: [['bellshard', -20, -150, 34, 9, 'Piece of the Court House Bell']],
  quests: QUESTS, order: ORDER,
  explore: [['The Court House', 40, 76, 16], ['The Board of Trade', 80, 38, 14], ['The Palmer House', 0, 118, 14], ['The Water Tower', 40, -190, 14], ['The Burnt District', 0, -160, 30],
    ['Great Central Depot', 196, 20, 14], ['Union Stock Yards', -240, 240, 30], ['The River Mouth', 180, -50, 16], ['The West Side', -230, 40, 36]],
  mailboxes: [{ x: 30, z: 77 }, { x: 196, z: 40 }], forge: { x: -40, z: 128, n: 'Lake Street forge' },
  rails: [[C, 'nyc', 10], [C, 'phoenix', 10], [C, 'nola', 10]],
  bankers: ['chi_bank'], auctioneers: ['chi_exch'],
  acts: { chi_smith: 'bess', chi_tanner: 'crane', chi_tailor: 'pruitt', chi_apoth: 'mabry', chi_xsmith: 'kettle', chi_xleather: 'navarro', chi_livery: 'juniper', chi_inn: 'ma' },
  svc: { chi_bank: ['bank'], chi_exch: ['bank'], chi_post: ['bank'], chi_station: ['travel'], chi_livery: ['travel'], chi_inn: ['vendor'], chi_mentor: ['trainer'],
    chi_smith: ['trainer'], chi_tanner: ['trainer'], chi_tailor: ['trainer'], chi_apoth: ['trainer'], chi_xsmith: ['trainer', 'vendor'], chi_xleather: ['trainer', 'vendor'] },
  notes: { chi_bank: 'Bank vault', chi_exch: 'Trading board (auction)', chi_post: 'Post office and mailbox', chi_station: 'Rail to Joliet, New York, New Orleans and Phoenix', chi_livery: 'Horses for sale',
    chi_inn: 'Hotel, food and cooking supplies', chi_mentor: 'Trains every Calling', chi_smith: 'Smithing trainer, the Lake Street forge', chi_tanner: 'Leatherworking trainer', chi_tailor: 'Tailoring trainer',
    chi_apoth: 'Tonic Brewing trainer', chi_xsmith: 'Expert Smithing, plans', chi_xleather: 'Expert Leatherworking and Tailoring, patterns', chi_boss: 'Quartermaster, City of Chicago goods' },
  factions: { chicago: { n: 'City of Chicago', d: 'Aldermen, gamblers and the Board of Trade, who run the city together and don\'t ask where a rider\'s money came from. Friendly or better opens the Alderman\'s goods.', qm: 'chi_boss', start: 0 },
    ashen: { n: 'The Ash Brotherhood', d: 'Looters and worse who worship the fire that burned the city and want it to burn again. They hate you more with every one you put down.', start: -3500, enemy: true } },
  giverFaction: { chi_boss: 'chicago', chi_marshal: 'chicago', chi_priest: 'chicago', chi_harbor: 'chicago', chi_yards: 'chicago', chi_exch: 'chicago', chi_inn: 'chicago', chi_station: 'chicago' },
  killRep: { looter: [['chicago', 4], ['ashen', -8]], ashdead: [['chicago', 4]], lakesmuggler: [['chicago', 5]], butcher: [['chicago', 5], ['ashen', -6]], ashking: [['chicago', 160], ['ashen', -60]] },
  factionGoods: { chicago: [[4, 'hands', 2, 11, 'Board of Trade Gloves', 900], [5, 'neck', 2, 12, 'Alderman\'s Watch Chain', 1600], [6, 'weapon', 3, 13, 'Gold-Inlaid Pocket Revolver', 3600]] },
  questRep: { chi_ashking: 500 },
});
if (D.addShop) {
  D.addShop('gun_chi', { npc: 'chi_gun', map: C, kind: 'gun', x: 96, z: 76, face: -1, wl: [10, 12, 14], al: [11, 13], n: 'Ezekiel Ross', t: 'Gunsmith', col: 0x2a2220, hat: 0x1a1414 });
  D.addShop('out_chi', { npc: 'chi_out', sex: 'f', map: C, kind: 'outfit', x: 104, z: 76, face: -1, al: [10, 12, 14], n: 'Clara Weiss', t: 'Outfitter', col: 0x4a2a3a, hat: 0x2a1a24 });
}
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qchicago', 1, 'City of the Big Shoulders', 'Complete every quest in Chicago.', 20, 1, ch => D.CHI_QUESTS.every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_chicago', 2, 'Rebuilt from the Ashes', 'Visit the Court House, the Board of Trade, the Palmer House, the Water Tower, the Burnt District, the Great Central Depot, the Union Stock Yards, the River Mouth and the West Side.', 15, 9,
    ch => D.EXPLORE.filter(X => X[4] === C && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['ashking', 3, 'Fire Out', 'Defeat the Ash King.', 10, 1, 'kill:ashking']);
}
if (D.HOMELANDS) Object.assign(D.HOMELANDS.outlaw, { start: 'prairie', capital: C });

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
