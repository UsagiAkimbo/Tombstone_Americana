// SUNDOWN REACH - 0.34: New York City, the City Slicker capital and the great city every rider sees in the end (our
// Stormwind). Lower Manhattan between the North River and the East River: Broadway, City Hall and its park, Wall Street,
// Trinity Church, Five Points, the Battery and Castle Garden, the Ninth Avenue El, Grand Central Depot and the edge of
// Central Park, with the towers of the Brooklyn Bridge going up in the East River. Levels 10 to 13 around the city.
// Trains come in from the Hudson Valley (level 9) and from Phoenix on the trunk line (level 10).
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const N = 'nyc';

// ---------------- the ground: an island between two rivers ----------------
const half = (z) => { const f = z < 110 ? 1 : Math.max(0, 1 - ((z - 110) / 140) * ((z - 110) / 140)); return (150 + 8 * Math.sin(z / 70)) * f; };
const bkX = (z) => 228 + 10 * Math.sin(z / 50);
const njX = (z) => -262 + 8 * Math.sin(z / 60 + 1);
W.NYC_HALF = half; W.NYC_BK = bkX;
const TOWERS = [[178, 96], [218, 96]];
// signed distance to land (negative on land)
function landD(x, z) {
  const man = Math.max(Math.abs(x) - half(z), z - 250);
  const bk = Math.max(bkX(z) - x, -150 - z), nj = x - njX(z);
  let d = Math.min(man, bk, nj);
  for (const t of TOWERS) d = Math.min(d, Math.max(Math.abs(x - t[0]) - 7, Math.abs(z - t[1]) - 5));   // the bridge caissons
  // piers on the North River: fingers of land into the water
  for (let pz = -40; pz <= 190; pz += 26) { const sx = -half(pz); d = Math.min(d, Math.max(Math.abs(z - pz) - 3, x - sx, sx - 20 - x)); }
  return d;
}
W.NYC_LANDD = landD;
W.nycHeight = function (x, z) {
  let land = 0.55 + 0.18 * noise(x / 40, z / 40) + 0.06 * noise(x / 7, z / 7);
  land += 1.8 * ss(-120, -200, z) * ss(-80, -20, x) * 0;                                     // (kept flat by the city)
  // Central Park: Manhattan schist breaking through, and the Ramble's knolls
  const park = ss(-186, -200, z) * ss(-16, -24, x) * ss(-150, -140, x);
  land += park * (1.2 * noise(x / 30, z / 30) + 4.5 * Math.max(0, noise(x / 13 + 4, z / 13) - 0.25));
  land += 2.2 * ss(-120, -260, z) * ss(30, 80, x) * (0.6 + 0.4 * noise(x / 50, z / 50));       // Murray Hill and the upper east side
  // Brooklyn Heights and the Jersey shore rise a little
  if (x > 200) land += 4 * ss(240, 290, x) * (0.6 + 0.4 * noise(x / 30, z / 30));
  if (x < -220) land += 3 * ss(-268, -300, x);
  const d = landD(x, z);
  return d < 0 ? land : land - (land + 4.2) * ss(0, 9, d);
};
W.NYC_WATER = { y: -1.15 };
W.NOSWIM[N] = -1.75;

// ---------------- the city ----------------
const XS = [-126, -88, -48, 0, 48, 88, 126], ZS = [-140, -100, -60, -20, 20, 60, 100, 140, 180];
const NAMED = [
  [0, 58, 40, 22, 13, 'cityhall', 'City Hall', 's'],
  [24, 151, 30, 14, 14, 'bank', 'Gotham Savings Bank', 'n'],
  [24, 129, 30, 14, 16, 'exchange', 'Merchants\' Exchange', 's'],
  [-28, 0, 22, 26, 18, 'hotel', 'The Astor House', 'e'],
  [28, 0, 22, 26, 13, 'office', 'Post Office', 'w'],
  [-26, 160, 18, 30, 12, 'trinity', 'Trinity Church', 'e'],
  [68, 46, 30, 16, 12, 'office', 'Police Headquarters', 's'],
  [-68, 46, 30, 16, 12, 'hall', 'Mechanics\' Institute', 's'],
  [0, -168, 64, 22, 14, 'grandcentral', 'Grand Central Depot', 's'],
  [-36, 228, 24, 24, 7, 'castle', 'Castle Garden', 's'],
  [-30, -150, 16, 12, 7, 'stable', 'Union Livery', 'e'],
];
const SKIP = [
  { x0: -47, x1: 47, z0: 23, z1: 99 },            // City Hall Park
  { x0: -47, x1: -5, z0: 143, z1: 179 },          // Trinity Church and its churchyard
  { x0: 4, x1: 47, z0: 122, z1: 137 }, { x0: 4, x1: 47, z0: 143, z1: 160 },
  { x0: -47, x1: -5, z0: -15, z1: 15 }, { x0: 5, x1: 47, z0: -15, z1: 15 },
  { x0: 50, x1: 87, z0: 36, z1: 56 }, { x0: -87, x1: -50, z0: 36, z1: 56 }, { x0: -87, x1: -50, z0: 62, z1: 98 },   // police, Mechanics' Institute, the forge yard
  { x0: -47, x1: 47, z0: -99, z1: -61 },          // Madison Square
  { x0: 90, x1: 124, z0: 62, z1: 98 },            // Paradise Square, Five Points
  { x0: -45, x1: -6, z0: -158, z1: -142 },        // the livery yard
];
const clipIsland = (b) => Math.abs(b[0]) + b[2] / 2 < half(b[1] - b[3] / 2) - 8 && Math.abs(b[0]) + b[2] / 2 < half(b[1] + b[3] / 2) - 8;
const GRID = W.cityGrid({ xs: XS, zs: ZS, wide: { x0: 14, z140: 10 }, sw: 8, skip: SKIP, seed: 1873, h: [9, 16], dep: [12, 16],
  kinds: [['brownstone', 5], ['tenement', 3], ['castiron', 3], ['brickrow', 2]] }).filter(clipIsland)
  .map(b => (b[0] > 88 && b[1] < 100 && b[1] > 20) ? (b[5] = 'tenement', b) : b);      // Five Points is all tenements
// brownstone rows on the upper east side, past the depot
const UPPER = W.cityGrid({ xs: [40, 88, 126], zs: [-264, -226, -190], sw: 8, seed: 1874, h: [8, 12], dep: [12, 15], kinds: [['brownstone', 1]] }).filter(clipIsland);
W.NYC_BUILDINGS = NAMED.concat(GRID, UPPER);
const STREETS = [];
for (const x of XS) STREETS.push({ x0: x - (x === 0 ? 7 : 4), x1: x + (x === 0 ? 7 : 4), z0: -144, z1: Math.min(200, x === 0 ? 205 : 186) });
for (const z of ZS) { const hw = half(z) - 6; STREETS.push({ x0: -hw, x1: hw, z0: z - (z === 140 ? 5 : 4), z1: z + (z === 140 ? 5 : 4) }); }
STREETS.push({ x0: 36, x1: 130, z0: -230, z1: -222 }, { x0: 36, x1: 130, z0: -194, z1: -186 }, { x0: 84, x1: 92, z0: -270, z1: -144 });
STREETS.push({ x0: -46, x1: 46, z0: 100, z1: 104 });
W.NYC_STREETS = STREETS;
W.NYC_EL_X = -88;                   // the Ninth Avenue elevated railway runs up this avenue

// ---------------- people ----------------
const NPCS = [
  { id: 'nyc_mayor', n: 'Mayor Edmund Ashby', t: 'City of New York', x: 0, z: 74, ry: 0, col: 0x1e1e26, hat: 0x101014, look: 'tophat', quest: true, lvl: 30,
    hello: 'Welcome to the greatest city in the world. A million souls, and every one of them wants something from my office. What can New York do for you?' },
  { id: 'nyc_bank', n: 'Josiah Cartwright', t: 'Gotham Savings Bank', x: 24, z: 142.5, ry: Math.PI, col: 0x22222e, hat: 0x101018, look: 'tophat', lvl: 30,
    hello: 'One ledger from here to the Territories, sir or madam. Your vault is waiting, and it\'s the same vault you left in Saltlick or Phoenix.' },
  { id: 'nyc_auction', sex: 'f', n: 'Cornelia Stuyvesant', t: 'Merchants\' Exchange', x: 24, z: 137.5, ry: 0, col: 0x3a2a4a, hat: null, quest: true, lvl: 30,
    hello: 'Buy, sell, bid, sell short. The board here shows every listing in America, and the commissions keep my lamps lit.' },
  { id: 'nyc_post', n: 'Theodore Bennet', t: 'Postmaster', x: 15, z: 4, ry: -Math.PI / 2, col: 0x3a3a4a, hat: 0x22222a, lvl: 30,
    talk: 'Every letter in the country passes through this building at least once. The mailbox is by the door.' },
  { id: 'nyc_inn', sex: 'f', n: 'Lucinda Fairweather', t: 'The Astor House', x: -15, z: -4, ry: Math.PI / 2, col: 0x6a2a3a, hat: null, vendor: true, quest: true, lvl: 30,
    hello: 'The Astor House: oysters, terrapin, French wine and a bath with hot water from a pipe. The future, darling.' },
  { id: 'nyc_station', n: 'Cyrus Hale', t: 'Grand Central Depot', x: 9, z: -154.5, ry: 0, col: 0x2d3e5a, hat: 0x1a2436, quest: true, lvl: 30,
    hello: 'Grand Central Depot. The Hudson River line goes north to the Valley, and the trunk line goes west, all the way to Phoenix and the Territories.' },
  { id: 'nyc_police', n: 'Inspector Liam Kearney', t: 'Police Headquarters', x: 68, z: 56, ry: 0, col: 0x22304a, hat: 0x141a2a, look: 'cap', quest: true, lvl: 30,
    hello: 'Three hundred thousand people in the Sixth Ward and every one of them is somebody\'s cousin. I need riders who aren\'t.' },
  { id: 'nyc_harbor', n: 'Ezekiel Dunne', t: 'Harbormaster', x: -140, z: 88, ry: -Math.PI / 2, col: 0x2a3a4a, hat: 0x1a2a3a, look: 'cap', quest: true, lvl: 30,
    hello: 'Ships from every port on earth tie up along the North River. Lately some of the men who come up out of the water aren\'t off any ship.' },
  { id: 'nyc_parks', sex: 'f', n: 'Commissioner Ada Whitcomb', t: 'Central Park', x: -80, z: -184, ry: Math.PI, col: 0x3a4a3a, hat: 0x2a3a2a, quest: true, lvl: 30,
    hello: 'Eight hundred acres of meadow, lake and woodland in the middle of the city. Lovely by day. The Ramble after dark is another matter.' },
  { id: 'nyc_scholar', sex: 'f', n: 'Emma Hartley', t: 'New York Herald', x: -16, z: 74, ry: 0, col: 0x4a3a2a, hat: 0x3a2a1a, look: 'bonnet', quest: true, lvl: 30,
    hello: 'Emma Hartley, the Herald. If it happens in New York, I write it down. If it happens anywhere else, I write it down anyway.' },
  { id: 'nyc_castle', n: 'Otto Brandt', t: 'Castle Garden Clerk', x: -36, z: 213, ry: 0, col: 0x3a3a3a, hat: 0x22222a, look: 'cap', quest: true, lvl: 30,
    hello: 'Eight million people have come through this door since \'55. Name, country, trade. Next!' },
  // trade teachers and Experts at the Mechanics' Institute, the livery by the depot
  { id: 'nyc_smith', n: 'Cornelius Van Wyck', t: 'Ironmonger, teaches Smithing', x: -80, z: 56, ry: 0, col: 0x3a2a22, hat: null, lvl: 30, hello: 'Bessemer steel, rolled in Pittsburgh. The anvils are out back. Want to learn?' },
  { id: 'nyc_tanner', n: 'Moses Feldman', t: 'Leather Goods, teaches Leatherworking', x: -72, z: 56, ry: 0, col: 0x6a4a30, hat: 0x2a2018, lvl: 30, hello: 'Boots for the Park, saddles for the Territories. I\'ll teach anyone who listens.' },
  { id: 'nyc_tailor', sex: 'f', n: 'Madame Celeste Arnaud', t: 'Couturière, teaches Tailoring', x: -64, z: 56, ry: 0, col: 0x5a3a5a, hat: null, lvl: 30, hello: 'The cut is everything. Sit up straight and I will teach you.' },
  { id: 'nyc_apoth', n: 'Dr. Ignatius Pell', t: 'Apothecary, teaches Tonic Brewing', x: -56, z: 56, ry: 0, col: 0x2a3a2a, hat: 0x1a1a1a, look: 'tophat', lvl: 30, hello: 'Tonics, tinctures, patent medicines. Some of them even work. Shall I show you which?' },
  { id: 'nyc_xsmith', n: 'Master Jonas Ironwood', t: 'Expert Smithing, plans', x: -84, z: 72, ry: Math.PI / 2, col: 0x2a2018, hat: null, lvl: 30, hello: 'Master work, for those who\'ve earned it. Show me your hands.' },
  { id: 'nyc_xleather', sex: 'f', n: 'Rosalind Okafor', t: 'Expert Leatherworking and Tailoring, patterns', x: -84, z: 86, ry: Math.PI / 2, col: 0x4a2a3a, hat: null, lvl: 30, hello: 'Patterns from Paris and the Territories both. For experts only.' },
  { id: 'nyc_livery', n: 'Dutch Sam Visser', t: 'Livery', x: -20, z: -146, ry: Math.PI / 2, col: 0x5a4030, hat: 0x7a6040, lvl: 30, hello: 'Carriage horses, saddle horses, and one big grey that\'s pulled a hearse. Good animals, all.' },
  // the watch and the street
  { id: 'nyc_guard1', n: 'Metropolitan Policeman', t: 'City Watch', x: -136, z: 60, ry: -Math.PI / 2, col: 0x22304a, hat: 0x141a2a, look: 'cap', lvl: 35, talk: 'Mind the piers after dark. Men come up out of the North River that never went in.' },
  { id: 'nyc_guard2', n: 'Metropolitan Policeman', t: 'City Watch', x: 94, z: 58, ry: Math.PI / 2, col: 0x22304a, hat: 0x141a2a, look: 'cap', lvl: 35, talk: 'That\'s Five Points past me. The Dead Rabbits run it. I don\'t go in alone and neither should you.' },
  { id: 'nyc_guard3', n: 'Metropolitan Policeman', t: 'City Watch', x: -60, z: -178, ry: Math.PI, col: 0x22304a, hat: 0x141a2a, look: 'cap', lvl: 35, talk: 'The Park\'s pleasant enough at noon. At dusk the footpads come out of the Ramble.' },
  { id: 'nyc_guard4', n: 'Metropolitan Policeman', t: 'City Watch', x: 6, z: 200, ry: 0, col: 0x22304a, hat: 0x141a2a, look: 'cap', lvl: 35, talk: 'The Battery. Best breeze in the city, and every ship in the world goes past.' },
  { id: 'nyc_oyster', sex: 'f', n: 'Oyster Kate', t: 'Oyster Cart', x: 10, z: 104, ry: 0, col: 0x5a4a3a, hat: null, look: 'bonnet', amb: 1, lvl: 5, talk: 'Oysters! Fresh from the bay, a penny apiece, all you can eat for six cents!' },
  { id: 'nyc_news', child: true, n: 'Patsy Cline', t: 'Newsboy', x: -8, z: -24, ry: 0, col: 0x5a5a6a, hat: 0x3a3a44, look: 'cap', amb: 1, lvl: 3, talk: 'Herald! Drowned men walk on the North River! Bridge tower tops two hundred feet! Read all about it!' },
  { id: 'nyc_organ', n: 'Luigi', t: 'Organ Grinder', x: 30, z: 104, ry: 0, col: 0x6a3a2a, hat: 0x3a2a1a, amb: 1, lvl: 3, talk: 'The monkey is called Garibaldi. He bites bankers only.' },
];
const TRAINERS = [{ id: 'nyc_mentor', sex: 'f', n: 'Colonel Augusta Breckinridge', t: 'Mentor of Every Calling', x: 16, z: 74, ry: 0, col: 0x3a3a4a, hat: 0x22222a, lvl: 30,
  hello: 'West Point taught me tactics; the war taught me the rest. Every Calling, every rank. Let\'s see what you\'ve got.' }];

// ---------------- monsters ----------------
const MOBS = {
  drowned: { n: 'North River Drowned', kind: 'undead', lvl: [10, 11], model: 'human', col: 0x3e5a5a, hat: 0x2a3a3a, hunch: true, speed: 0.95, atk: 2.2, social: 10, aggro: 11 },
  footpad: { n: 'Ramble Footpad', kind: 'human', lvl: [10, 11], model: 'human', col: 0x3a3430, hat: 0x2a2420, kerchief: 0x3a3a3a, speed: 1.05, atk: 2.2, social: 12, aggro: 12 },
  rabbit: { n: 'Dead Rabbit', kind: 'human', lvl: [11, 12], model: 'human', col: 0x4a3a30, hat: 0x2a2018, kerchief: 0xa02020, speed: 1.0, atk: 2.3, social: 14, aggro: 13 },
  rabbitgun: { n: 'Dead Rabbit Shooter', kind: 'human', lvl: [11, 12], model: 'human', col: 0x3a3028, hat: 0x2a2018, kerchief: 0xa02020, ranged: 22, speed: 1.0, atk: 2.3, social: 14, aggro: 14 },
  sewerrat: { n: 'Mulberry Bend Rat', kind: 'beast', lvl: [12, 13], model: 'coyote', col: 0x3a342e, scale: 0.6, speed: 1.1, atk: 1.9, social: 10, aggro: 10 },
  ratking: { n: 'The Rat King of Mulberry Bend', kind: 'beast', lvl: [13, 13], model: 'coyote', col: 0x2a2420, elite: true, scale: 1.45, speed: 1.05, atk: 2.4, social: 16, aggro: 16, named: true },
};
const NAMEDLOOT = { ratking: { q: 2, ilb: 2, drops: 1, items: [
  { n: 'Crown of Knotted Tails', s: 'head', cls: 'hexer', q: 2, sfx: 'prophet' }, { n: 'Sewer King\'s Gnawed Cudgel', s: 'weapon', cls: 'warden', q: 2, sfx: 'bulwark' },
  { n: 'Mulberry Bend Overcoat', s: 'chest', cls: 'drifter', q: 2, sfx: 'sidewinder' }, { n: 'Ratcatcher\'s Gauntlets', s: 'hands', cls: 'gunslinger', q: 2, sfx: 'rattler' },
  { n: 'Lucky Rat\'s Tooth', s: 'trinket', cls: 'lamplighter', q: 2, sfx: 'whirlwind' }] } };

// ---------------- quests ----------------
const at = (x, z, map) => ({ x, z, map: map || N });
const QUESTS = {
  nyc_empire: { n: 'The Empire City', giver: 'phx_station', lvl: 10, req: [], at: at(0, 74), fin: true,
    text: 'The trunk line to New York opened this year. Five days on the cars and you\'re in the biggest city in America. The Mayor asked the Territory for riders. Go see him.',
    obj: [{ k: 'talk', npc: 'nyc_mayor', n: 1, d: 'Report to the Mayor at City Hall, New York' }], xp: 1200, money: 400, done: '' },
  nyc_tour: { n: 'The Greatest City in the World', giver: 'nyc_mayor', lvl: 10, req: [], at: at(0, 40),
    text: 'Before I put you to work, learn your way around. Meet Josiah Cartwright at the bank and Cornelia Stuyvesant at the Exchange, both on Wall Street, Lucinda at the Astor House and Cyrus Hale at Grand Central. Then come back.',
    obj: [{ k: 'talk', npc: 'nyc_bank', n: 1, d: 'Meet Josiah Cartwright at the bank' }, { k: 'talk', npc: 'nyc_auction', n: 1, d: 'Meet Cornelia Stuyvesant at the Exchange' },
      { k: 'talk', npc: 'nyc_inn', n: 1, d: 'Meet Lucinda Fairweather at the Astor House' }, { k: 'talk', npc: 'nyc_station', n: 1, d: 'Meet Cyrus Hale at Grand Central Depot' }],
    xp: 1300, money: 500, done: 'Good. You\'ll find the Mechanics\' Institute teaches every trade, and its Experts teach the rest.' },
  nyc_piers: { n: 'The Drowned of the North River', giver: 'nyc_harbor', lvl: 10, req: [], at: at(-142, 60),
    text: 'Dead men climb out of the North River at the piers and walk into the city. Sailors, mostly, and some I knew. Put ten of them back in the water.',
    obj: [{ k: 'kill', mobs: ['drowned'], n: 10, d: 'North River Drowned' }], xp: 1600, money: 450, gear: 'wrist', done: 'They\'re coming up from somewhere under the city. The sewers all run to the river.' },
  nyc_ramble: { n: 'Footpads in the Ramble', giver: 'nyc_parks', lvl: 10, req: [], at: at(-84, -244),
    text: 'A gang of footpads hides in the Ramble, the wild part of the Park, and robs anyone who walks the paths. Clear out eight of them.',
    obj: [{ k: 'kill', mobs: ['footpad'], n: 8, d: 'Ramble Footpads' }], xp: 1600, money: 450, gear: 'hands', done: 'Ladies are walking the Mall again. The Park is for everyone, and you\'ve kept it that way.' },
  nyc_rabbits: { n: 'The Dead Rabbits', giver: 'nyc_police', lvl: 11, req: [], at: at(107, 80),
    text: 'The Dead Rabbits hold Paradise Square in Five Points. They\'ve been moving guns for someone under Mulberry Street. Break them: eight brawlers and four shooters.',
    obj: [{ k: 'kill', mobs: ['rabbit'], n: 8, d: 'Dead Rabbits' }, { k: 'kill', mobs: ['rabbitgun'], n: 4, d: 'Dead Rabbit Shooters' }], xp: 1900, money: 500, gear: 'legs', done: 'They were taking orders from something in the Mulberry Bend sewer. Nobody would say what.' },
  nyc_watches: { n: 'Stolen Pocket Watches', giver: 'nyc_bank', lvl: 11, req: [], at: at(107, 80),
    text: 'The Dead Rabbits have been lifting gold watches off my depositors on Wall Street. Recover six, and the bank will remember you kindly.',
    obj: [{ k: 'drop', mobs: ['rabbit', 'rabbitgun'], ch: 0.5, item: 'Gold Pocket Watch', n: 6, d: 'Gold Pocket Watches' }], xp: 1700, money: 600, done: 'All six, ticking. My depositors thank you, and so does my blood pressure.' },
  nyc_ratking: { n: 'The Rat King of Mulberry Bend', giver: 'nyc_police', lvl: 12, req: ['nyc_rabbits'], at: at(146, 74),
    text: 'At the Mulberry Bend sewer outfall on the East River something big gives the orders: a rat the size of a pony, with a hundred more around it. Take a posse and kill it. What\'s under the city can wait for another day.',
    obj: [{ k: 'kill', mobs: ['ratking'], n: 1, d: 'The Rat King slain' }], xp: 2800, money: 1200, gq: 2, done: 'A rat. A giant, thinking rat. And the tunnels under the Bowery go deeper than the sewer maps show. Nobody tell the Herald.' },
  nyc_torch: { n: 'The Torch in Madison Square', giver: 'nyc_scholar', lvl: 10, req: [], at: at(14, -80),
    text: 'The French have sent us the arm of a statue: a giant copper hand holding a torch, standing in Madison Square until the rest of the lady arrives. Read the plaque for me. My editor wants the exact words.',
    obj: [{ k: 'pick', item: 'plaque', n: 1, d: 'Read the plaque under the torch' }], xp: 1300, money: 300, done: '"Liberty Enlightening the World." They say she\'ll stand in the harbor one day, three hundred feet tall.' },
  nyc_bridge: { n: 'Over the East River', giver: 'nyc_scholar', lvl: 11, req: ['nyc_torch'], at: at(132, 96),
    text: 'The Brooklyn Bridge: two stone towers in the East River, the cables going up this year. The chief engineer watches it from his window with a telescope. His notes are at the Manhattan anchorage. Copy them for me.',
    obj: [{ k: 'pick', item: 'bridgenote', n: 1, d: 'Copy the engineer\'s notes at the anchorage' }], xp: 1500, money: 350, done: 'Steel wire, spun on the spot. Fourteen years and they\'re nearly there. I may live to walk across it.' },
  nyc_castle: { n: 'Huddled Masses', giver: 'nyc_scholar', lvl: 10, req: [], at: at(-36, 213),
    text: 'Every new American comes through Castle Garden at the Battery. Talk to Otto Brandt, the clerk there. I want a story about who\'s coming and what they\'re running from.',
    obj: [{ k: 'talk', npc: 'nyc_castle', n: 1, d: 'Speak with Otto Brandt at Castle Garden' }], xp: 1200, money: 300, done: 'Irish, Germans, Italians, Chinese. Running from famine and from things worse than famine, he says. That\'s my front page.' },
  nyc_west: { n: 'Go West', giver: 'nyc_station', lvl: 10, req: [], at: at(0, -52, 'phoenix'), fin: true,
    text: 'The trunk line runs all the way to Phoenix, in the Arizona Territory. Governor Marrow out there is asking every rider in the country for help. Five days on the cars. See the frontier before it\'s gone.',
    obj: [{ k: 'talk', npc: 'phx_gov', n: 1, d: 'Report to Governor Marrow in Phoenix' }], xp: 1200, money: 400, done: '' },
};
const ORDER = ['nyc_empire', 'nyc_tour', 'nyc_piers', 'nyc_ramble', 'nyc_torch', 'nyc_castle', 'nyc_rabbits', 'nyc_watches', 'nyc_bridge', 'nyc_ratking', 'nyc_west'];
D.NYC_QUESTS = ORDER.slice();

// ---------------- the region ----------------
W.defineRegion({
  id: N, n: 'New York City', home: 'New York City', sky: { hor: 0xc0b8a8, top: 0x6a7c98, sun: 0xffe8c8, k: 0.38 }, noDust: true, state: 'New York', personage: 'cityslicker', lvl: [10, 13], capital: true, lon: -74.0, lat: 40.71,
  height: W.nycHeight, buildings: W.NYC_BUILDINGS, streets: STREETS,
  obst: [{ x0: -4, x1: 4, z0: 82, z1: 90 }, { x0: 10, x1: 18, z0: -84, z1: -76 }].concat(TOWERS.map(t => ({ x0: t[0] - 6, x1: t[0] + 6, z0: t[1] - 4, z1: t[1] + 4 }))),
  start: { x: 0, z: -146 }, grave: { x: -40, z: 166 }, rail: { x: 0, z: -146, npc: 'nyc_station' },
  labels: [['New York City', 0, 112], ['City Hall', 0, 40], ['Broadway', 6, -40], ['Wall Street', 60, 140], ['Trinity Church', -26, 186], ['Five Points', 107, 44],
    ['The Battery', 0, 236], ['Castle Garden', -36, 246], ['North River', -200, 40], ['East River', 194, 0], ['Brooklyn', 262, 60], ['Brooklyn Bridge', 198, 116],
    ['Grand Central Depot', 0, -186], ['Central Park', -80, -250], ['Madison Square', 0, -106], ['Jersey City', -282, 120], ['Upper East Side', 84, -246]],
  area(x, z) {
    if (Math.abs(x) <= 47 && z > 23 && z < 99) return 'City Hall Park';
    if (x > 88 && x < 130 && z > 20 && z < 100) return 'Five Points';
    if (Math.abs(z - 140) < 8 && Math.abs(x) < half(z)) return 'Wall Street';
    if (z > 198 && landD(x, z) < 0 && x < 150) return 'The Battery';
    if (x < -16 && x > -150 && z < -186) return 'Central Park';
    if (Math.abs(x) <= 47 && z > -99 && z < -61) return 'Madison Square';
    if (z < -150 && z > -186 && Math.abs(x) < 40) return 'Grand Central Depot';
    if (x > 120 && x < 170 && Math.abs(z - 70) < 26) return 'Mulberry Bend';
    if (x > 200 && landD(x, z) < 0) return 'Brooklyn';
    if (x < -220 && landD(x, z) < 0) return 'Jersey City';
    if (landD(x, z) > 0) return x > 0 ? (z > 240 ? 'Upper Bay' : 'East River') : (z > 240 ? 'Upper Bay' : 'North River');
    if (Math.abs(x) < 9 && z > -150 && z < 205) return 'Broadway';
    return 'Manhattan';
  },
  npcs: NPCS, trainers: TRAINERS, mobs: MOBS, named: NAMEDLOOT,
  spawns: [['drowned', -144, -16, 12, 4], ['drowned', -144, 40, 12, 4], ['drowned', -144, 110, 12, 4], ['drowned', -144, 162, 10, 3],
    ['footpad', -84, -246, 34, 8], ['footpad', -120, -214, 18, 3],
    ['rabbit', 107, 80, 13, 8], ['rabbitgun', 107, 80, 13, 4],
    ['sewerrat', 144, 64, 9, 6], ['ratking', 146, 76, 2, 1]],
  picks: { plaque: { hint: 'The plaque under the copper torch. Emma Hartley wants the exact words.' }, bridgenote: { hint: 'The engineer\'s notebook, left at the anchorage. Emma Hartley wants a copy.' } },
  pickups: [['plaque', 14, -72, 1, 1, 'Torch Plaque'], ['bridgenote', 132, 104, 1, 1, 'Engineer\'s Notes']],
  quests: QUESTS, order: ORDER,
  explore: [['City Hall', 0, 60, 30], ['Trinity Church', -26, 160, 18], ['The Battery', 0, 220, 26], ['Castle Garden', -36, 228, 16], ['Five Points', 107, 80, 18],
    ['Brooklyn Bridge Anchorage', 132, 96, 14], ['The Torch Arm', 14, -80, 10], ['Grand Central Depot', 0, -160, 22], ['The Ramble', -84, -246, 22]],
  mailboxes: [{ x: 13, z: 10 }, { x: -6, z: -150 }], forge: { x: -68, z: 80, n: 'Mechanics\' Institute forge' },
  rails: [[N, 'phoenix', 10]],
  bankers: ['nyc_bank'], auctioneers: ['nyc_auction'],
  acts: { nyc_smith: 'bess', nyc_tanner: 'crane', nyc_tailor: 'pruitt', nyc_apoth: 'mabry', nyc_xsmith: 'kettle', nyc_xleather: 'navarro', nyc_livery: 'juniper', nyc_inn: 'ma' },
  svc: { nyc_bank: ['bank'], nyc_auction: ['bank'], nyc_post: ['bank'], nyc_station: ['travel'], nyc_livery: ['travel'], nyc_inn: ['vendor'], nyc_mentor: ['trainer'],
    nyc_smith: ['trainer'], nyc_tanner: ['trainer'], nyc_tailor: ['trainer'], nyc_apoth: ['trainer'], nyc_xsmith: ['trainer', 'vendor'], nyc_xleather: ['trainer', 'vendor'] },
  notes: { nyc_bank: 'Bank vault', nyc_auction: 'Trading board (auction)', nyc_post: 'Post office and mailbox', nyc_station: 'Rail to the Hudson Valley and Phoenix', nyc_livery: 'Horses for sale',
    nyc_inn: 'Inn, food and cooking supplies', nyc_mentor: 'Trains every Calling', nyc_smith: 'Smithing trainer, the Institute forge', nyc_tanner: 'Leatherworking trainer', nyc_tailor: 'Tailoring trainer',
    nyc_apoth: 'Tonic Brewing trainer', nyc_xsmith: 'Expert Smithing, plans', nyc_xleather: 'Expert Leatherworking and Tailoring, patterns', nyc_mayor: 'Quartermaster, City of New York goods' },
  factions: { nyc: { n: 'City of New York', d: 'City Hall, the Metropolitan Police and the merchants of Wall Street. Friendly or better opens the Mayor\'s goods.', qm: 'nyc_mayor', start: 0 },
    rabbits: { n: 'Dead Rabbits', d: 'The Five Points gang. Every one you put down makes the rest hate you more.', start: -3500, enemy: true } },
  giverFaction: { nyc_mayor: 'nyc', nyc_harbor: 'nyc', nyc_parks: 'nyc', nyc_police: 'nyc', nyc_scholar: 'nyc', nyc_bank: 'nyc', nyc_castle: 'nyc', nyc_station: 'nyc' },
  killRep: { drowned: [['nyc', 4]], footpad: [['nyc', 4]], rabbit: [['nyc', 5], ['rabbits', -10]], rabbitgun: [['nyc', 6], ['rabbits', -12]], sewerrat: [['nyc', 3]], ratking: [['nyc', 160], ['rabbits', -60]] },
  factionGoods: { nyc: [[4, 'hands', 2, 11, 'Kid Leather Driving Gloves', 900], [5, 'head', 2, 12, 'Broadway Silk Hat', 1600], [6, 'weapon', 3, 13, 'Empire City Presentation Piece', 3600]] },
  questRep: { nyc_ratking: 500 },
});
if (D.addShop) {
  D.addShop('gun_nyc', { npc: 'nyc_gun', map: N, kind: 'gun', x: -28, z: 90, face: -1, wl: [10, 12, 14], al: [11, 13], n: 'Eliphalet Remington III', t: 'Gunsmith', col: 0x2a2220, hat: 0x1a1414 });
  D.addShop('out_nyc', { npc: 'nyc_out', sex: 'f', map: N, kind: 'outfit', x: 28, z: 90, face: -1, al: [10, 12, 14], n: 'Bridget O\'Malley', t: 'Outfitter', col: 0x4a2a3a, hat: 0x2a1a24 });
}
// deeds
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qnyc', 1, 'Freedom of the City', 'Complete every quest in New York City.', 20, 1, ch => D.NYC_QUESTS.filter(id => id !== 'nyc_empire' && id !== 'nyc_west').every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_nyc', 2, 'Seeing the Elephant', 'Visit City Hall, Trinity Church, the Battery, Castle Garden, Five Points, the bridge anchorage, the Torch Arm, Grand Central Depot and the Ramble.', 15, 9,
    ch => D.EXPLORE.filter(X => X[4] === N && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['ratking', 3, 'Long Live the Rat King', 'Kill the Rat King of Mulberry Bend.', 10, 1, 'kill:ratking']);
}
// homelands: City Slickers now start in Albany and their capital is New York
if (D.HOMELANDS) Object.assign(D.HOMELANDS.cityslicker, { start: 'hudson', capital: N });

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
