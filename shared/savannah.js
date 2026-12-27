// SUNDOWN REACH - 0.38: Savannah, the Administrator capital, about 1876. The Forest City on its bluff above the
// Savannah River: Bay Street and the City Exchange, the Cotton Exchange and Factors' Row stepping down to the wharves of
// River Street, General Oglethorpe's grid of wards around shady squares of live oak and Spanish moss, Christ Church and
// the new Cathedral, Forsyth Park and its fountain, the Central of Georgia depot, Colonial Park burying ground, the marsh
// downriver and Bonaventure Cemetery under its oaks. Levels 10 to 13. Trains from Millen (level 9), and the trunk lines to
// New York, Chicago, New Orleans, Minneapolis and Phoenix (level 10).
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const SV = 'savannah';

// ---------------- the ground ----------------
const riverZ = (x) => -190 + 6 * Math.sin(x / 90);
const RAMPS = [-120, 120], BONA = [250, 170, 46], COLPARK = [176, 232, 0, 72];
W.SV_RIVER = riverZ; W.SV_RAMPS = RAMPS; W.SV_BONA = BONA; W.SV_COLPARK = COLPARK;
W.SV_WATER = { river: 0.6, marsh: 0.75 };
W.SV_MARSHK = (x, z) => ss(190, 236, x + noise(x / 30, z / 30) * 14) * ss(-20, -60, z);
W.savannahHeight = function (x, z) {
  let h = 6.2 + 0.25 * noise(x / 60, z / 60) + 0.06 * noise(x / 7, z / 7);
  // the bluff: Bay Street on top, River Street and the wharves at the foot; the ramps let you down gently
  let rk = 0; for (const rx of RAMPS) rk = Math.max(rk, ss(9, 4, Math.abs(x - rx)));
  const bl = ss(-136 - 16 * rk, -122 + 10 * rk, z); h = 1.8 + (h - 1.8) * bl;
  // the marsh downriver
  const mk = W.SV_MARSHK(x, z); h += (0.45 + 0.35 * noise(x / 14, z / 14) - h) * mk;
  // the river, deep, and Hutchinson Island's low marsh beyond it
  const dr = z - riverZ(x);
  if (dr < -24) h = 1.1 + 0.3 * noise(x / 30, z / 30);
  h -= (h + 4.5) * ss(24, 12, Math.abs(dr));
  return h;
};
W.NOSWIM[SV] = -2.0;

// ---------------- the city ----------------
const XS = [-160, -120, -80, -40, 0, 40, 80, 120, 160], ZS = [-112, -72, -32, 8, 48, 88, 128, 168];
const NAMED = [
  [-60, -92, 28, 26, 12, 'hotel', 'Pulaski House', 'n'],
  [-20, -92, 26, 26, 14, 'cityhall', 'City Exchange', 'n'],
  [20, -92, 26, 26, 13, 'exchange', 'Cotton Exchange', 'n'],
  [60, -92, 26, 26, 12, 'bank', 'Merchants\' National Bank', 'n'],
  [-140, -52, 20, 28, 12, 'church', 'Christ Church', 'n'],
  [20, -52, 24, 22, 10, 'hall', 'Savannah Medical College', 'n'],
  [-100, -12, 30, 16, 9, 'castiron', 'Chatham Mechanics\' Hall', 'n'],
  [-140, -12, 22, 14, 7, 'stable', 'Bryan Street Livery', 'n'],
  [100, -12, 26, 30, 14, 'cathedral3', 'Cathedral of St. John the Baptist', 'n'],
  [-60, 28, 20, 28, 12, 'church', 'Independent Presbyterian Church', 'n'],
  [20, 28, 26, 22, 10, 'mansion', 'Owens House', 'n'],
  [-140, 108, 26, 22, 10, 'mansion', 'Telfair House', 'n'],
  [-206, 60, 14, 26, 9, 'depot', 'Central of Georgia Depot', 'w'],
];
// Factors' Row: the cotton warehouses at the foot of the bluff, their doors on River Street
for (let x = -150; x <= 150; x += 20) if (RAMPS.every(rx => Math.abs(x - rx) > 12)) NAMED.push([x, -142, 16, 12, 10, 'warehouse', x === 10 ? 'Factors\' Row' : '', 'n']);
// General Oglethorpe's squares, one in every ward
const SQUARES = []; for (let i = 1; i < XS.length - 1; i += 2) for (let j = 1; j < ZS.length - 1; j += 2) SQUARES.push({ x0: XS[i], x1: XS[i + 1], z0: ZS[j], z1: ZS[j + 1] });
W.SV_SQUARES = SQUARES;
const cell = (x, z) => { const i = XS.findIndex((v, k) => x > v && x < XS[k + 1]), j = ZS.findIndex((v, k) => z > v && z < ZS[k + 1]); return { x0: XS[i], x1: XS[i + 1], z0: ZS[j], z1: ZS[j + 1] }; };
const SKIP = SQUARES.concat(NAMED.filter(B => B[0] > -160 && B[0] < 160 && B[1] > -112 && B[1] < 168).map(B => cell(B[0], B[1])));
const GRID = W.cityGrid({ xs: XS, zs: ZS, sw: 8, skip: SKIP, seed: 1733, h: [7, 11], dep: [12, 16], kinds: [['brickrow', 3], ['brownstone', 2], ['store', 2], ['frame', 1], ['mansion', 1]] });
W.SV_BUILDINGS = NAMED.concat(GRID);
const STREETS = [];
for (const x of XS) STREETS.push({ x0: x - 4, x1: x + 4, z0: -116, z1: 172 });
for (const z of ZS) STREETS.push({ x0: -164, x1: 164, z0: z - 4, z1: z + 4 });
STREETS.push({ x0: -170, x1: 170, z0: -160, z1: -150 });                    // River Street
for (const x of RAMPS) STREETS.push({ x0: x - 4, x1: x + 4, z0: -160, z1: -116 });
STREETS.push({ x0: -204, x1: -164, z0: 44, z1: 52 });
W.SV_STREETS = STREETS;
W.SV_RAIL_X = -220;

// ---------------- people ----------------
const NPCS = [
  { id: 'sav_boss', n: 'Mayor Augustus Ward', t: 'City of Savannah', x: -20, z: -108, ry: 0, col: 0x22222e, hat: 0x101018, look: 'tophat', quest: true, lvl: 30,
    hello: 'Welcome to Savannah. General Sherman gave this city to President Lincoln for Christmas, and we have spent ten years taking it back from everyone since. A city runs on clerks, ledgers and patience. And now, apparently, on you.' },
  { id: 'sav_bank', n: 'Mr. Lucius Pendarvis', t: 'Merchants\' National Bank', x: 60, z: -108, ry: 0, col: 0x22222e, hat: 0x101018, look: 'tophat', lvl: 30,
    hello: 'One ledger from New York to the Territories. Your vault is waiting, exactly as you left it.' },
  { id: 'sav_exch', n: 'Mr. Hiram Lovell', t: 'Cotton Exchange', x: 20, z: -108, ry: 0, col: 0x3a2a2a, hat: 0x1a1414, look: 'tophat', quest: true, lvl: 30,
    hello: 'Cotton sets the price of everything from here to Liverpool. The board here shows every listing in America.' },
  { id: 'sav_inn', sex: 'f', n: 'Mrs. Rosalind Fairley', t: 'Pulaski House', x: -60, z: -108, ry: 0, col: 0x6a2a3a, hat: null, vendor: true, quest: true, lvl: 30,
    hello: 'The Pulaski House. Shrimp and grits, she-crab soup, oysters from the marsh, and a room that catches the breeze off the river.' },
  { id: 'sav_post', n: 'Mr. Cato Simms', t: 'Postmaster', x: -34, z: -108, ry: 0, col: 0x3a3a4a, hat: 0x22222a, lvl: 30, talk: 'Letters by every train and every steamer. The box is out front of the Exchange.' },
  { id: 'sav_station', n: 'Elias Bowen', t: 'Central of Georgia Depot', x: -216, z: 60, ry: -Math.PI / 2, col: 0x2d3e5a, hat: 0x1a2436, quest: true, lvl: 30,
    hello: 'The Central of Georgia. Up the line to Millen, and the trunk lines to New York, Chicago, New Orleans, Minneapolis and the Territories.' },
  { id: 'sav_factor', n: 'Mr. Edmund Wylly', t: 'Cotton Factor, Factors\' Row', x: 0, z: -153, ry: 0, col: 0x4a3a2a, hat: 0x2a2018, quest: true, lvl: 30,
    hello: 'Every bale from a hundred plantations comes down the river and through my books. A factor\'s word is his bond, and his samples are his proof.' },
  { id: 'sav_pilot', n: 'Captain Josiah Flint', t: 'Harbor Pilot', x: 150, z: -155, ry: 0, col: 0x22304a, hat: 0x141a2a, look: 'cap', quest: true, lvl: 30,
    hello: 'Twenty miles of river between the ocean and this wharf, and I know every bar and every snag. Lately something in the marsh knows them better.' },
  { id: 'sav_rector', n: 'Reverend Samuel Ellis', t: 'Christ Church', x: -140, z: -69, ry: 0, col: 0x1e1e22, hat: 0x111114, quest: true, lvl: 30,
    hello: 'Christ Church has stood on this square since General Oglethorpe laid out the city. Its burying ground has been closed for twenty years, and something in it has opened up for business.' },
  { id: 'sav_doctor', n: 'Dr. Cornelius Bell', t: 'Board of Health', x: 20, z: -66, ry: 0, col: 0x2a3a2a, hat: 0x1a1a1a, look: 'tophat', quest: true, lvl: 30,
    hello: 'Someone is digging up the fresh graves at Bonaventure and selling what they find to anatomy schools up north. Grave robbers, resurrection men. It is a crime against the dead and a danger to the living.' },
  { id: 'sav_priest', n: 'Father Jeremiah O\'Neill', t: 'Cathedral of St. John the Baptist', x: 100, z: -30, ry: 0, col: 0x1e1e22, hat: 0x111114, quest: true, lvl: 30,
    hello: 'The fever of fifty-four took a thousand souls in this city. Their graves at Bonaventure have been opened by the grave robbers, and some of the dead have walked out on their own.' },
  { id: 'sav_newsboy', child: true, n: 'Tobias the Newsboy', t: 'Savannah Morning News', x: -4, z: -100, ry: 0, col: 0x5a4a3a, hat: 0x3a3028, look: 'cap', amb: 1, lvl: 5, talk: 'Extra! Cotton at fourteen cents! Monster seen in the marsh off Fig Island! Read all about it!' },
  // trades at Chatham Mechanics' Hall
  { id: 'sav_smith', n: 'Patrick Doyle', t: 'Ironworker, teaches Smithing', x: -112, z: -23, ry: 0, col: 0x3a2a22, hat: null, lvl: 30, hello: 'Every iron balcony on Jones Street came out of my shop. Want to learn?' },
  { id: 'sav_tanner', n: 'Moses Habersham', t: 'Saddler, teaches Leatherworking', x: -104, z: -23, ry: 0, col: 0x6a4a30, hat: 0x2a2018, lvl: 30, hello: 'Saddles, harness and boots for the river men. Sit, I\'ll show you.' },
  { id: 'sav_tailor', sex: 'f', n: 'Mrs. Adelaide Bryce', t: 'Dressmaker, teaches Tailoring', x: -96, z: -23, ry: 0, col: 0x5a3a5a, hat: null, lvl: 30, hello: 'Linen for the summer, wool for the winter, silk for the Cotton Ball. I sew all three.' },
  { id: 'sav_apoth', n: 'Dr. Felix Mendes', t: 'Apothecary, teaches Tonic Brewing', x: -88, z: -23, ry: 0, col: 0x2a3a2a, hat: 0x1a1a1a, look: 'tophat', lvl: 30, hello: 'Quinine, camphor and a tonic for the marsh fevers. I\'ll teach you all of it.' },
  { id: 'sav_xsmith', n: 'Master Konrad Vogel', t: 'Expert Smithing, plans', x: -119, z: -12, ry: Math.PI / 2, col: 0x2a2018, hat: null, lvl: 30, hello: 'Master work. Show me you\'ve earned it.' },
  { id: 'sav_xleather', sex: 'f', n: 'Mme. Celestine Roux', t: 'Expert Leatherworking and Tailoring, patterns', x: -81, z: -12, ry: -Math.PI / 2, col: 0x4a2a3a, hat: null, lvl: 30, hello: 'Patterns from Paris and Charleston. For experts only.' },
  { id: 'sav_livery', n: 'Amos Bryan', t: 'Livery', x: -140, z: -22, ry: 0, col: 0x5a4030, hat: 0x7a6040, lvl: 30, hello: 'Carriage horses, marsh tackies and one Kentucky thoroughbred that I\'m not selling. Probably.' },
  // the police
  { id: 'sav_guard1', n: 'Savannah Policeman', t: 'City Police', x: 126, z: -130, ry: Math.PI / 2, col: 0x22304a, hat: 0x141a2a, look: 'cap', lvl: 35, talk: 'Down the ramp is River Street. East along the river is the marsh, and nobody fishes there after dark now.' },
  { id: 'sav_guard2', n: 'Savannah Policeman', t: 'City Police', x: -196, z: 80, ry: Math.PI / 2, col: 0x22304a, hat: 0x141a2a, look: 'cap', lvl: 35, talk: 'The depot and the rail yards. Keep your hand on your wallet.' },
  { id: 'sav_guard3', n: 'Savannah Policeman', t: 'City Police', x: 170, z: 100, ry: -Math.PI / 2, col: 0x22304a, hat: 0x141a2a, look: 'cap', lvl: 35, talk: 'North is Colonial Park, the old burying ground. East, past the city, is Bonaventure. Don\'t go to either one at night.' },
];
const TRAINERS = [{ id: 'sav_mentor', n: 'Captain Absalom Royce', t: 'Mentor of Every Calling', x: 6, z: -108, ry: 0, col: 0x3a3a4a, hat: 0x22222a, lvl: 30,
  hello: 'Every Calling, every lesson. I ran the blockade out of this river eleven times, and I can teach you to run anything.' }];

// ---------------- monsters ----------------
const MOBS = {
  marshgator: { n: 'Marsh Gator', kind: 'beast', lvl: [10, 11], model: 'gator', col: 0x3a4a2a, speed: 1.0, atk: 2.1, social: 8, aggro: 9 },
  plateye: { n: 'Plat-Eye', kind: 'undead', lvl: [10, 11], model: 'wraith', col: 0x90b090, ranged: 20, speed: 0.95, atk: 2.4, social: 10, aggro: 11, school: 'shadow' },
  resurrection: { n: 'Resurrection Man', kind: 'human', lvl: [11, 12], model: 'human', col: 0x2a2a2a, hat: 0x1a1a1a, kerchief: 0x3a3a3a, speed: 1.0, atk: 2.3, social: 14, aggro: 13 },
  yellowjack: { n: 'Yellow Jack Revenant', kind: 'undead', lvl: [11, 12], model: 'human', col: 0xa8a060, hat: 0x5a5a3a, hunch: true, speed: 0.95, atk: 2.3, social: 12, aggro: 12 },
  altamaha: { n: 'The Altamaha-ha', kind: 'beast', lvl: [13, 13], model: 'gator', col: 0x2a4a4a, glow: 0x60ffd0, elite: true, scale: 2.4, speed: 0.95, atk: 2.4, social: 16, aggro: 16, named: true },
};
const NAMEDLOOT = { altamaha: { q: 2, ilb: 2, drops: 1, items: [
  { n: 'Altamaha Scale Mail', s: 'chest', cls: 'warden', q: 2, sfx: 'bulwark' }, { n: 'Tooth of the Marsh', s: 'neck', cls: 'hexer', q: 2, sfx: 'prophet' },
  { n: 'Harbor Pilot\'s Oilskin', s: 'back', cls: 'lamplighter', q: 2, sfx: 'preacher' }, { n: 'Blockade Runner\'s Rifle', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' },
  { n: 'Oyster-Shell Knife', s: 'weapon', cls: 'drifter', q: 2, sfx: 'sidewinder' }] } };

// ---------------- quests ----------------
const at = (x, z) => ({ x, z, map: SV });
const QUESTS = {
  sav_tour: { n: 'The Forest City', giver: 'sav_boss', lvl: 10, req: [], at: at(20, -108),
    text: 'Learn the city before you work for it. Meet Mr. Pendarvis at the Merchants\' National Bank, Mr. Lovell at the Cotton Exchange, Mrs. Fairley at the Pulaski House and Elias Bowen at the Central of Georgia depot. Then come back.',
    obj: [{ k: 'talk', npc: 'sav_bank', n: 1, d: 'Meet Mr. Pendarvis at the bank' }, { k: 'talk', npc: 'sav_exch', n: 1, d: 'Meet Mr. Lovell at the Cotton Exchange' },
      { k: 'talk', npc: 'sav_inn', n: 1, d: 'Meet Mrs. Fairley at the Pulaski House' }, { k: 'talk', npc: 'sav_station', n: 1, d: 'Meet Elias Bowen at the depot' }],
    xp: 1300, money: 500, done: 'Good. Chatham Mechanics\' Hall on Bryan Street teaches every trade, and its Experts teach the rest.' },
  sav_gators: { n: 'Gators in the Marsh', giver: 'sav_pilot', lvl: 10, req: [], at: at(250, -90),
    text: 'The gators in the marsh downriver have grown bold enough to take a man out of a rowboat. Something is driving them up out of the deep water. Kill ten of them.',
    obj: [{ k: 'kill', mobs: ['marshgator'], n: 10, d: 'Marsh Gators' }], xp: 1600, money: 450, gear: 'wrist', done: 'Ten. And every one running from something bigger. I don\'t like it.' },
  sav_plateye: { n: 'Colonial Park', giver: 'sav_rector', lvl: 10, req: [], at: at(204, 36),
    text: 'The old folks from the Sea Islands call them plat-eyes: haints that take the shape of a dog, a cat, or a man with one eye. They have come into Colonial Park, the old burying ground on the east edge of town. Lay ten of them to rest. Haint-blue paint on the porch ceilings is not keeping them out any more.',
    obj: [{ k: 'kill', mobs: ['plateye'], n: 10, d: 'Plat-Eyes laid to rest' }], xp: 1600, money: 450, gear: 'hands', done: 'God keep them. They came from the east, you say. From Bonaventure.' },
  sav_cotton: { n: 'Samples in the Marsh', giver: 'sav_factor', lvl: 10, req: [], at: at(240, -70),
    text: 'A cotton lighter overturned in the marsh downriver when something big came up under her, and my sample bags went into the reeds. Without samples I can\'t prove the grade, and without the grade the whole crop sells as trash. Bring me six bags.',
    obj: [{ k: 'pick', item: 'cotton', n: 6, d: 'Cotton Sample Bags' }], xp: 1300, money: 450, done: 'Middling fair, every bag. You have saved half a dozen planters from ruin and they will never know your name.' },
  sav_tab: { n: 'The Pilot\'s Tab', giver: 'sav_inn', lvl: 10, req: [], at: at(150, -155),
    text: 'Captain Flint the harbor pilot has eaten oysters at the Pulaski House on credit since Christmas and never paid. He\'s down on River Street by the east ramp. Remind him, gently, and listen to his stories. Everyone else has.',
    obj: [{ k: 'talk', npc: 'sav_pilot', n: 1, d: 'Speak with Captain Flint on River Street' }], xp: 1200, money: 300, done: 'He paid? In full? You could run for mayor.' },
  sav_resurrect: { n: 'The Resurrection Men', giver: 'sav_doctor', lvl: 11, req: [], at: at(232, 160),
    text: 'The grave robbers work Bonaventure Cemetery, east of the city under the live oaks. They dig by lantern and ship what they find north in barrels marked turpentine. Put eight of them down. The police will not go out there at night.',
    obj: [{ k: 'kill', mobs: ['resurrection'], n: 8, d: 'Resurrection Men' }], xp: 1800, money: 480, gear: 'legs', done: 'Good. The dead of this city can rest a little easier.' },
  sav_rings: { n: 'Mourning Rings', giver: 'sav_rector', lvl: 11, req: [], at: at(232, 160),
    text: 'The resurrection men strip the dead of their mourning rings before they ship them north: little gold rings with a lock of hair under glass. Bring back six, so the families can have them again.',
    obj: [{ k: 'drop', mobs: ['resurrection'], ch: 0.5, item: 'Stolen Mourning Ring', n: 6, d: 'Stolen Mourning Rings' }], xp: 1700, money: 600, done: 'Every one has a name engraved inside. We will find the families.' },
  sav_fever: { n: 'Yellow Jack', giver: 'sav_priest', lvl: 11, req: [], at: at(280, 130),
    text: 'The grave robbers opened the fever graves from fifty-four at the far end of Bonaventure, and the dead walked out yellow and burning. If they reach the city, God knows what they will carry. Put eight of them to rest.',
    obj: [{ k: 'kill', mobs: ['yellowjack'], n: 8, d: 'Yellow Jack Revenants laid to rest' }], xp: 1900, money: 500, gear: 'chest', done: 'Thank God. Burn your gloves, and say a prayer for them.' },
  sav_altamaha: { n: 'The Altamaha-ha', giver: 'sav_pilot', lvl: 12, req: ['sav_gators'], at: at(300, -110),
    text: 'The river men down the coast have a name for it: the Altamaha-ha. Long as a steamboat, with flippers and a snout full of teeth. It came up the river into our marsh and it is drowning the oystermen. Take a posse and end it before it takes a steamer.',
    obj: [{ k: 'kill', mobs: ['altamaha'], n: 1, d: 'The Altamaha-ha' }], xp: 2800, money: 1200, gq: 2, done: 'The marsh is quiet. The oystermen will sing about you, badly. You have the city\'s thanks, and the Mayor\'s.' },
};
const ORDER = ['sav_tour', 'sav_gators', 'sav_plateye', 'sav_cotton', 'sav_tab', 'sav_resurrect', 'sav_rings', 'sav_fever', 'sav_altamaha'];
D.SV_QUESTS = ORDER.slice();

W.defineRegion({
  id: SV, n: 'Savannah', home: 'Savannah', state: 'Georgia', personage: 'administrator', lvl: [10, 13], capital: true, lon: -81.1, lat: 32.08,
  sky: { hor: 0xe8dcc8, top: 0x5a8cc8, sun: 0xfff0d0, k: 0.35 }, noDust: true,
  height: W.savannahHeight, buildings: W.SV_BUILDINGS, streets: STREETS,
  start: { x: -217, z: 60 }, grave: { x: -180, z: 240 }, rail: { x: -217, z: 60, npc: 'sav_station' },
  labels: [['Savannah', 0, 230], ['Savannah River', -150, -190], ['Bay Street', -100, -112], ['River Street', -60, -155], ['Forsyth Park', 0, 200], ['Colonial Park', 204, 10],
    ['Bonaventure Cemetery', BONA[0], BONA[1] - 50], ['The Marsh', 270, -80], ['Hutchinson Island', 0, -240], ['Central of Georgia Yards', -250, 120]],
  area(x, z) {
    const dr = z - riverZ(x);
    if (dr < -24) return 'Hutchinson Island';
    if (Math.abs(dr) < 24) return 'Savannah River';
    if (W.SV_MARSHK(x, z) > 0.5) return 'The Marsh';
    if (z < -134) return 'River Street';
    if (Math.hypot(x - BONA[0], z - BONA[1]) < BONA[2] + 2) return 'Bonaventure Cemetery';
    if (x > COLPARK[0] - 4 && x < COLPARK[1] + 4 && z > COLPARK[2] - 4 && z < COLPARK[3] + 4) return 'Colonial Park';
    if (z > 172 && Math.abs(x) < 44) return 'Forsyth Park';
    if (z < -100 && x > -164 && x < 164) return 'Bay Street';
    if (x < -200) return 'Central of Georgia Yards';
    return 'Savannah';
  },
  npcs: NPCS, trainers: TRAINERS, mobs: MOBS, named: NAMEDLOOT,
  spawns: [['marshgator', 250, -90, 16, 7], ['marshgator', 284, -60, 10, 4],
    ['plateye', 204, 36, 14, 8], ['plateye', 196, 60, 6, 3],
    ['resurrection', 232, 160, 14, 8], ['resurrection', 262, 196, 10, 4],
    ['yellowjack', 280, 130, 12, 7], ['yellowjack', 286, 160, 8, 3], ['altamaha', 300, -110, 1, 1]],
  picks: { cotton: { hint: 'A canvas bag of cotton samples, tagged with a planter\'s mark. Mr. Wylly the factor wants it.' } },
  pickups: [['cotton', 240, -70, 20, 8, 'Cotton Sample Bag']],
  quests: QUESTS, order: ORDER,
  explore: [['Bay Street', -20, -110, 14], ['River Street', 0, -155, 14], ['The Cotton Exchange', 20, -110, 12], ['Christ Church', -140, -70, 12], ['Forsyth Park', 0, 215, 18],
    ['Colonial Park', 204, 36, 16], ['Bonaventure Cemetery', BONA[0], BONA[1], 22], ['The Marsh', 260, -80, 20], ['The Central of Georgia Depot', -216, 60, 12], ['The Cathedral', 100, -30, 12]],
  mailboxes: [{ x: -28, z: -104 }, { x: -216, z: 76 }], forge: { x: -100, z: 1, n: 'Bryan Street forge' },
  rails: [[SV, 'nyc', 10], [SV, 'chicago', 10], [SV, 'phoenix', 10], [SV, 'nola', 10], [SV, 'minneapolis', 10]],
  bankers: ['sav_bank'], auctioneers: ['sav_exch'],
  acts: { sav_smith: 'bess', sav_tanner: 'crane', sav_tailor: 'pruitt', sav_apoth: 'mabry', sav_xsmith: 'kettle', sav_xleather: 'navarro', sav_livery: 'juniper', sav_inn: 'ma' },
  svc: { sav_bank: ['bank'], sav_exch: ['bank'], sav_post: ['bank'], sav_station: ['travel'], sav_livery: ['travel'], sav_inn: ['vendor'], sav_mentor: ['trainer'],
    sav_smith: ['trainer'], sav_tanner: ['trainer'], sav_tailor: ['trainer'], sav_apoth: ['trainer'], sav_xsmith: ['trainer', 'vendor'], sav_xleather: ['trainer', 'vendor'] },
  notes: { sav_bank: 'Bank vault', sav_exch: 'Trading board (auction)', sav_post: 'Post office and mailbox', sav_station: 'Rail to Millen, New York, Chicago, New Orleans, Minneapolis and Phoenix', sav_livery: 'Horses for sale',
    sav_inn: 'Hotel, food and cooking supplies', sav_mentor: 'Trains every Calling', sav_smith: 'Smithing trainer, the Bryan Street forge', sav_tanner: 'Leatherworking trainer', sav_tailor: 'Tailoring trainer',
    sav_apoth: 'Tonic Brewing trainer', sav_xsmith: 'Expert Smithing, plans', sav_xleather: 'Expert Leatherworking and Tailoring, patterns', sav_boss: 'Quartermaster, City of Savannah goods' },
  factions: { savannah: { n: 'City of Savannah', d: 'The aldermen, factors, pilots and clerks who keep the Forest City running. Friendly or better opens the Mayor\'s goods.', qm: 'sav_boss', start: 0 },
    resurrection: { n: 'The Resurrection Men', d: 'Grave robbers who sell the dead of Savannah to anatomy schools up north. They hate you more with every one you put down.', start: -3000, enemy: true } },
  giverFaction: { sav_boss: 'savannah', sav_factor: 'savannah', sav_pilot: 'savannah', sav_rector: 'savannah', sav_doctor: 'savannah', sav_priest: 'savannah', sav_exch: 'savannah', sav_inn: 'savannah', sav_station: 'savannah' },
  killRep: { marshgator: [['savannah', 3]], plateye: [['savannah', 4]], resurrection: [['savannah', 5], ['resurrection', -10]], yellowjack: [['savannah', 5]], altamaha: [['savannah', 160]] },
  factionGoods: { savannah: [[4, 'hands', 2, 11, 'Factor\'s Kid Gloves', 900], [5, 'neck', 2, 12, 'Haint-Blue Locket', 1600], [6, 'weapon', 3, 13, 'Presentation Saber of the Chatham Artillery', 3600]] },
  questRep: { sav_altamaha: 500 },
});
if (D.addShop) {
  D.addShop('gun_sav', { npc: 'sav_gun', map: SV, kind: 'gun', x: 60, z: -154, face: -1, wl: [10, 12, 14], al: [11, 13], n: 'Jacob Mordecai', t: 'Gunsmith', col: 0x2a2220, hat: 0x1a1414 });
  D.addShop('out_sav', { npc: 'sav_out', sex: 'f', map: SV, kind: 'outfit', x: 74, z: -154, face: -1, al: [10, 12, 14], n: 'Miss Eugenia Tattnall', t: 'Outfitter', col: 0x4a2a3a, hat: 0x2a1a24 });
}
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qsavannah', 1, 'Forest City', 'Complete every quest in Savannah.', 20, 1, ch => D.SV_QUESTS.every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_savannah', 2, 'On the Bluff', 'Visit Bay Street, River Street, the Cotton Exchange, Christ Church, Forsyth Park, Colonial Park, Bonaventure Cemetery, the Marsh, the Central of Georgia Depot and the Cathedral.', 15, 10,
    ch => D.EXPLORE.filter(X => X[4] === SV && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['altamaha', 3, 'Sea Serpent', 'Defeat the Altamaha-ha.', 10, 1, 'kill:altamaha']);
}
if (D.HOMELANDS) Object.assign(D.HOMELANDS.administrator, { start: 'georgia', capital: SV, startName: 'Milledgeville', slon: -83.23, slat: 33.08 });

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
