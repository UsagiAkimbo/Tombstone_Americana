// SUNDOWN REACH - 0.35: New Orleans, the Lawman capital. The Vieux Carré on its crescent of the Mississippi: Jackson
// Square with St. Louis Cathedral between the Cabildo and the Presbytère, Creole townhouses with iron galleries, the
// French Market and the Mint on the levee, steamboats at the wharves, Canal Street and the American side beyond it
// with its mansions and live oaks, St. Louis Cemetery's tombs, the Marigny, and the swamp of Bayou St. John to the
// north. Levels 10 to 13. Trains from Bayou Teche (level 9), and the trunk lines to New York and Phoenix (level 10).
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const N = 'nola';

// ---------------- the ground ----------------
const riverZ = (x) => 152 + 28 * Math.sin(x / 140 + 0.3);
W.NOLA_RIVER = riverZ;
function landD(x, z) {
  let d = z - riverZ(x);                                       // the city sits on the north bank of the crescent
  d = Math.min(d, riverZ(x) + 112 - z < 0 ? -1 : 1e3);         // Algiers, on the far bank
  d = Math.max(d, -(z + 272));                                  // Lake Pontchartrain at the top of the map
  return d;
}
W.NOLA_LANDD = landD;
W.nolaHeight = function (x, z) {
  let land = 1.0 + 0.25 * noise(x / 50, z / 50) + 0.06 * noise(x / 7, z / 7);
  land += 1.4 * ss(-6, 10, riverZ(x) - z) * ss(30, 14, riverZ(x) - z);          // the levee
  // Bayou St. John and the swamp north of the city: shallow, wadeable, with deeper sloughs
  const sw = ss(-188, -215, z + noise(x / 30, z / 30) * 12);
  land += (-0.4 + 1.1 * noise(x / 19 + 4, z / 19) + 0.3 * noise(x / 6, z / 6) - land) * sw;
  land -= (land + 1.6) * ss(9, 3, Math.abs(x - 30 - 18 * Math.sin(z / 30))) * ss(-170, -200, z);   // Bayou St. John itself
  const d = landD(x, z);
  return d < 0 ? land : land - (land + 4.2) * ss(0, 10, d);
};
W.NOLA_WATER = { y: -0.75 };
W.NOSWIM[N] = -1.9;

// ---------------- the city ----------------
const XS = [-120, -80, -40, 0, 40, 80, 120], ZS = [-110, -70, -30, 10, 50, 90];
const NAMED = [
  [0, 30, 26, 28, 14, 'cathedral3', 'St. Louis Cathedral', 's'],
  [-30, 32, 22, 24, 11, 'cabildo', 'The Cabildo', 's'],
  [30, 32, 22, 24, 11, 'cabildo', 'The Presbytère', 's'],
  [-60, 34, 26, 18, 12, 'creolebig', 'Hotel St. Louis', 's'],
  [60, 34, 26, 18, 10, 'creolebig', 'Post Office', 's'],
  [96, 114, 64, 12, 6, 'market', 'French Market', 's'],
  [150, 104, 26, 18, 11, 'bank', 'The Mint', 's'],
  [-176, -40, 22, 26, 13, 'bank', 'Citizens\' Bank', 'e'],
  [-176, 2, 22, 26, 13, 'exchange', 'Merchants\' Exchange', 'e'],
  [-186, 96, 14, 26, 9, 'depot', 'Union Depot', 'e'],
  [-196, 56, 16, 12, 7, 'stable', 'Canal Street Livery', 'e'],
  [-62, 74, 30, 12, 6, 'trades', 'Pontalba Workshops', 's'],
];
const SKIP = [
  { x0: -36, x1: 36, z0: 14, z1: 90 },        // the cathedral, the Cabildo, the Presbytère and Jackson Square
  { x0: -76, x1: -44, z0: 14, z1: 46 }, { x0: 44, x1: 76, z0: 14, z1: 46 },
  { x0: -78, x1: -44, z0: 54, z1: 90 },       // the workshops and the forge yard
  { x0: 82, x1: 118, z0: -68, z1: -32 },      // Place Congo, a plain square with sycamores
];
const GRID = W.cityGrid({ xs: XS, zs: ZS, wide: { z90: 10 }, sw: 8, skip: SKIP, seed: 1718, h: [7, 11], dep: [10, 14], kinds: [['creole', 6], ['cottage', 2], ['creolebig', 2]] });
const MARIGNY = W.cityGrid({ xs: [160, 200, 240], zs: [-90, -50, -10, 30, 70], sw: 8, seed: 1719, h: [5, 7], dep: [9, 12], kinds: [['cottage', 4], ['creole', 1]],
  skip: [{ x0: 202, x1: 238, z0: -8, z1: 28 }] });                  // the warehouse yard
const UPTOWN = W.cityGrid({ xs: [-290, -250, -210], zs: [-150, -100, -60, -20, 20], sw: 8, seed: 1720, h: [8, 10], dep: [12, 16], kinds: [['mansion', 1]] })
  .filter((b, i) => i % 2 === 0);                                      // mansions stand apart in their gardens
const WAREHOUSE = [[220, 2, 30, 14, 8, 'warehouse', 'Marigny Warehouse', 'n'], [258, 60, 18, 26, 7, 'warehouse', '', 'w']];
W.NOLA_BUILDINGS = NAMED.concat(GRID, MARIGNY, UPTOWN, WAREHOUSE);
const STREETS = [];
for (const x of XS) STREETS.push({ x0: x - 4, x1: x + 4, z0: -114, z1: 94 });
for (const z of ZS) STREETS.push({ x0: -124, x1: 124, z0: z - (z === 90 ? 5 : 4), z1: z + (z === 90 ? 5 : 4) });
STREETS.push({ x0: -162, x1: -138, z0: -160, z1: 130 });                                       // Canal Street
STREETS.push({ x0: 144, x1: 156, z0: -120, z1: 100 });                                         // Esplanade
for (const z of [-90, -50, -10, 30, 70]) STREETS.push({ x0: 156, x1: 244, z0: z - 4, z1: z + 4 });
for (const x of [-290, -250, -210]) STREETS.push({ x0: x - 4, x1: x + 4, z0: -150, z1: 40 });
STREETS.push({ x0: -300, x1: -162, z0: -4, z1: 4 });
W.NOLA_STREETS = STREETS;
W.NOLA_LEVEE = (x) => riverZ(x) - 18;                // the wharf road along the top of the levee

// ---------------- people ----------------
const NPCS = [
  { id: 'nola_mayor', n: 'Mayor Aristide Boisclair', t: 'City of New Orleans', x: -30, z: 46, ry: 0, col: 0x22222e, hat: 0x101018, look: 'tophat', quest: true, lvl: 30,
    hello: 'Bienvenue to the Crescent City. Two hundred thousand souls, half of them in the street on any given night. The other half are in the cemeteries, and lately they won\'t stay there.' },
  { id: 'nola_bank', n: 'Mr. Solomon Delacroix', t: 'Citizens\' Bank', x: -162, z: -40, ry: Math.PI / 2, col: 0x22222e, hat: 0x101018, look: 'tophat', lvl: 30,
    hello: 'One ledger from New York to the Territories. Your vault is waiting, monsieur, madame, exactly as you left it.' },
  { id: 'nola_exch', sex: 'f', n: 'Mme. Isabeau Marchand', t: 'Merchants\' Exchange', x: -162, z: 2, ry: Math.PI / 2, col: 0x4a2a3a, hat: null, quest: true, lvl: 30,
    hello: 'Cotton, sugar, coffee, rum, and everything else in the world. The board here shows every listing in America.' },
  { id: 'nola_inn', sex: 'f', n: 'Madame Rosalie Duplantier', t: 'Hotel St. Louis', x: -60, z: 46.5, ry: 0, col: 0x6a2a3a, hat: null, vendor: true, quest: true, lvl: 30,
    hello: 'The Hotel St. Louis, darling. Gumbo, oysters, café au lait and a bed under the finest dome in the South.' },
  { id: 'nola_post', n: 'Hercule Daigle', t: 'Postmaster', x: 60, z: 46.5, ry: 0, col: 0x3a3a4a, hat: 0x22222a, lvl: 30, talk: 'Every steamboat carries a sack of mail. The box is by the door.' },
  { id: 'nola_station', n: 'Gustave Roussel', t: 'Union Depot', x: -175, z: 104, ry: Math.PI / 2, col: 0x2d3e5a, hat: 0x1a2436, quest: true, lvl: 30,
    hello: 'Union Depot. West to Bayou Teche, and the trunk lines to New York and to Phoenix in the Territories.' },
  { id: 'nola_police', n: 'Captain Bastien Arnaud', t: 'Metropolitan Police', x: 20, z: 62, ry: 0, col: 0x22304a, hat: 0x141a2a, look: 'cap', quest: true, lvl: 30,
    hello: 'Pirates on the river, masks in the Marigny and the dead in the cemeteries. And they gave me forty men.' },
  { id: 'nola_harbor', n: 'Captain Prosper Leclerc', t: 'Harbormaster', x: -40, z: 124, ry: Math.PI, col: 0x2a3a4a, hat: 0x1a2a3a, look: 'cap', quest: true, lvl: 30,
    hello: 'Every steamboat on the Mississippi ties up at these wharves sooner or later. So does every river rat with a knife.' },
  { id: 'nola_sexton', n: 'Old Ti-Jean', t: 'Sexton, St. Louis Cemetery', x: -120, z: -124, ry: 0, col: 0x3a3a3a, hat: 0x2a2a2a, quest: true, lvl: 30,
    hello: 'We bury them above ground here, the water is too high. So when they get up, they don\'t have far to climb.' },
  { id: 'nola_naturalist', n: 'Dr. Félicien Audubon-Roy', t: 'Naturalist', x: 30, z: -168, ry: Math.PI, col: 0x4a4a3a, hat: 0x6a5a3a, look: 'straw', quest: true, lvl: 30,
    hello: 'Bayou St. John: herons, ibis, and alligators who have developed a taste for city dogs.' },
  { id: 'nola_captain', n: 'Captain Josiah Fairbanks', t: 'The Natchez Belle', x: 40, z: 124, ry: Math.PI, col: 0xe8e0d0, hat: 0xe0d8c8, lvl: 30, quest: true,
    hello: 'Captain of the Natchez Belle, fastest boat between here and St. Louis. Ask anyone. Ask me twice.' },
  { id: 'nola_beignet', sex: 'f', n: 'Tante Lulu', t: 'French Market', x: 80, z: 104.5, ry: 0, col: 0x5a3a2a, hat: 0xe8e0d0, look: 'bonnet', amb: 1, lvl: 5, talk: 'Beignets! Hot, with sugar, three for a nickel! Café au lait, chicory, strong!' },
  { id: 'nola_band', n: 'Professor Achille', t: 'Brass Band', x: 0, z: 96, ry: 0, col: 0x2a2a3a, hat: 0x1a1a2a, amb: 1, lvl: 3, talk: 'A funeral march going out and a reel coming back. That\'s how we do it in this city.' },
  // trades at the Pontalba Workshops
  { id: 'nola_smith', n: 'Théophile Ironside', t: 'Ironworker, teaches Smithing', x: -74, z: 82, ry: 0, col: 0x3a2a22, hat: null, lvl: 30, hello: 'Every gallery in the Quarter is my iron. Want to learn?' },
  { id: 'nola_tanner', n: 'Cyprien Boudreaux', t: 'Saddler, teaches Leatherworking', x: -66, z: 82, ry: 0, col: 0x6a4a30, hat: 0x2a2018, lvl: 30, hello: 'Saddles, boots, holsters. Sit down, I\'ll show you.' },
  { id: 'nola_tailor', sex: 'f', n: 'Mlle. Héloïse Dufresne', t: 'Modiste, teaches Tailoring', x: -58, z: 82, ry: 0, col: 0x5a3a5a, hat: null, lvl: 30, hello: 'Silk from Lyon, cotton from the levee. The cut makes the woman, and the man.' },
  { id: 'nola_apoth', n: 'Dr. Marcel Peychaud', t: 'Apothecary, teaches Tonic Brewing', x: -50, z: 82, ry: 0, col: 0x2a3a2a, hat: 0x1a1a1a, look: 'tophat', lvl: 30, hello: 'Bitters, tonics, elixirs. Some cure what ails you. Some just make you not mind.' },
  { id: 'nola_xsmith', n: 'Master Ignace Fer', t: 'Expert Smithing, plans', x: -76, z: 62, ry: Math.PI / 2, col: 0x2a2018, hat: null, lvl: 30, hello: 'Master work. Show me you\'ve earned it.' },
  { id: 'nola_xleather', sex: 'f', n: 'Mme. Clotilde Vasseur', t: 'Expert Leatherworking and Tailoring, patterns', x: -46, z: 62, ry: -Math.PI / 2, col: 0x4a2a3a, hat: null, lvl: 30, hello: 'Patterns from Paris. For experts only.' },
  { id: 'nola_livery', n: 'Baptiste Fontenot', t: 'Livery', x: -186, z: 48, ry: Math.PI / 2, col: 0x5a4030, hat: 0x7a6040, lvl: 30, hello: 'Carriage horses for the Quarter, saddle horses for the road.' },
  // the watch
  { id: 'nola_guard1', n: 'Metropolitan Policeman', t: 'City Watch', x: 168, z: 96, ry: Math.PI / 2, col: 0x22304a, hat: 0x141a2a, look: 'cap', lvl: 35, talk: 'Past the Mint are the downriver wharves. Pirates tie up there and dare us to come look.' },
  { id: 'nola_guard2', n: 'Metropolitan Policeman', t: 'City Watch', x: 150, z: -10, ry: Math.PI / 2, col: 0x22304a, hat: 0x141a2a, look: 'cap', lvl: 35, talk: 'That\'s the Marigny. Somebody in pale masks has taken over a warehouse there.' },
  { id: 'nola_guard3', n: 'Metropolitan Policeman', t: 'City Watch', x: -120, z: -116, ry: 0, col: 0x22304a, hat: 0x141a2a, look: 'cap', lvl: 35, talk: 'The cemetery gates close at sundown. They don\'t keep anything in.' },
];
const TRAINERS = [{ id: 'nola_mentor', n: 'General Hippolyte Dumas', t: 'Mentor of Every Calling', x: -14, z: 62, ry: 0, col: 0x3a3a4a, hat: 0x22222a, lvl: 30,
  hello: 'Every Calling, every lesson. I have taught generals and street boys, and the street boys learned faster.' }];

// ---------------- monsters ----------------
const MOBS = {
  riverpirate: { n: 'River Pirate', kind: 'human', lvl: [10, 11], model: 'human', col: 0x3a3a44, hat: 0x2a2a2a, kerchief: 0x6a2a2a, speed: 1.0, atk: 2.2, social: 12, aggro: 12 },
  restless: { n: 'Restless Dead', kind: 'undead', lvl: [10, 11], model: 'human', col: 0x6a6a64, hat: 0x3a3a3a, hunch: true, speed: 0.95, atk: 2.2, social: 10, aggro: 11 },
  citygator: { n: 'Bayou St. John Gator', kind: 'beast', lvl: [11, 12], model: 'gator', col: 0x34402a, scale: 1.15, speed: 0.85, atk: 2.2, social: 8, aggro: 10 },
  krewe: { n: 'Pale Krewe Masker', kind: 'human', lvl: [11, 12], model: 'human', col: 0xd8d0c8, hat: 0x2a1a3a, speed: 1.0, atk: 2.3, social: 14, aggro: 13 },
  krewegun: { n: 'Pale Krewe Duelist', kind: 'human', lvl: [11, 12], model: 'human', col: 0xc8c0b8, hat: 0x3a1a2a, ranged: 22, speed: 1.0, atk: 2.3, social: 14, aggro: 14 },
  masque: { n: 'Le Roi Sans Visage', kind: 'human', lvl: [13, 13], model: 'human', col: 0xf0ece4, hat: 0x6a2a8a, kerchief: 0xd0a040, school: 'shadow', ranged: 20, elite: true, scale: 1.25, speed: 1.0, atk: 2.4, social: 16, aggro: 16, named: true },
};
const NAMEDLOOT = { masque: { q: 2, ilb: 2, drops: 1, items: [
  { n: 'Mask of the Faceless King', s: 'head', cls: 'hexer', q: 2, sfx: 'prophet' }, { n: 'Krewe Captain\'s Sword-Cane', s: 'weapon', cls: 'drifter', q: 2, sfx: 'sidewinder' },
  { n: 'Purple and Gold Mantle', s: 'shoulders', cls: 'lamplighter', q: 2, sfx: 'whirlwind' }, { n: 'Dueling Pistol of the Pale Krewe', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' },
  { n: 'Doubloon of the Last Carnival', s: 'trinket', cls: 'warden', q: 2, sfx: 'bulwark' }] } };

// ---------------- quests ----------------
const at = (x, z, map) => ({ x, z, map: map || N });
const QUESTS = {
  nola_tour: { n: 'The Crescent City', giver: 'nola_mayor', lvl: 10, req: [], at: at(-100, 20),
    text: 'Learn the city before you work for it. Meet Mr. Delacroix at the Citizens\' Bank and Madame Marchand at the Exchange, both on Canal Street, Madame Duplantier at the Hotel St. Louis and Gustave Roussel at Union Depot. Then come back.',
    obj: [{ k: 'talk', npc: 'nola_bank', n: 1, d: 'Meet Mr. Delacroix at the bank' }, { k: 'talk', npc: 'nola_exch', n: 1, d: 'Meet Madame Marchand at the Exchange' },
      { k: 'talk', npc: 'nola_inn', n: 1, d: 'Meet Madame Duplantier at the Hotel St. Louis' }, { k: 'talk', npc: 'nola_station', n: 1, d: 'Meet Gustave Roussel at Union Depot' }],
    xp: 1300, money: 500, done: 'Bon. The Pontalba Workshops by the square teach every trade, and their Experts teach the rest.' },
  nola_pirates: { n: 'Pirates at the Wharves', giver: 'nola_harbor', lvl: 10, req: [], at: at(214, 124),
    text: 'River pirates have taken the downriver wharves past the Mint. They board boats at night and cut the throats of anyone who argues. Clear ten of them off my levee.',
    obj: [{ k: 'kill', mobs: ['riverpirate'], n: 10, d: 'River Pirates' }], xp: 1600, money: 450, gear: 'wrist', done: 'The boats can tie up downriver again. Lafitte would be ashamed of them.' },
  nola_tombs: { n: 'Cities of the Dead', giver: 'nola_sexton', lvl: 10, req: [], at: at(-120, -150),
    text: 'The dead in St. Louis Cemetery are leaving their tombs and wandering the aisles at night. They don\'t mean harm, mostly, but they frighten the widows. Put ten of them back to rest.',
    obj: [{ k: 'kill', mobs: ['restless'], n: 10, d: 'Restless Dead laid to rest' }], xp: 1600, money: 450, gear: 'hands', done: 'Quiet, for now. They were all facing the Marigny when you found them. Strange.' },
  nola_gators: { n: 'Gators on Bayou St. John', giver: 'nola_naturalist', lvl: 11, req: [], at: at(34, -226),
    text: 'The alligators on Bayou St. John have grown bold enough to take dogs off the boardwalk. For the sake of science, and the dogs, kill eight of them.',
    obj: [{ k: 'kill', mobs: ['citygator'], n: 8, d: 'Bayou St. John Gators' }], xp: 1800, money: 480, gear: 'legs', done: 'Fine specimens. My monograph will be the talk of Paris.' },
  nola_krewe: { n: 'The Pale Krewe', giver: 'nola_police', lvl: 11, req: [], at: at(220, 30),
    text: 'A krewe in pale masks has taken a warehouse in the Marigny. They don\'t parade. They kidnap. Break them: eight maskers and four of their duelists.',
    obj: [{ k: 'kill', mobs: ['krewe'], n: 8, d: 'Pale Krewe Maskers' }, { k: 'kill', mobs: ['krewegun'], n: 4, d: 'Pale Krewe Duelists' }], xp: 1900, money: 500, gear: 'chest', done: 'Under the masks they had no faces. None. God help this city.' },
  nola_masks: { n: 'Masks Without Faces', giver: 'nola_police', lvl: 11, req: [], at: at(220, 30),
    text: 'Bring me six of their pale masks. Père Antoine\'s friend at the Cathedral wants to see what kind of thing wears them.',
    obj: [{ k: 'drop', mobs: ['krewe', 'krewegun'], ch: 0.5, item: 'Pale Mask', n: 6, d: 'Pale Masks' }], xp: 1700, money: 600, done: 'Porcelain, cold as ice, and they hum when the cathedral bells ring.' },
  nola_king: { n: 'The King Without a Face', giver: 'nola_police', lvl: 12, req: ['nola_krewe'], at: at(220, 12),
    text: 'Their leader calls himself Le Roi Sans Visage and holds court in the warehouse yard. Take a posse and end his carnival. Whatever he is, he is not a man any longer.',
    obj: [{ k: 'kill', mobs: ['masque'], n: 1, d: 'Le Roi Sans Visage' }], xp: 2800, money: 1200, gq: 2, done: 'His mask cracked when he fell, and there was nothing behind it but cold air. The kidnapped came home. You have the city\'s thanks.' },
  nola_oaks: { n: 'Under the Dueling Oaks', giver: 'nola_exch', lvl: 10, req: [], at: at(-60, -232),
    text: 'Gentlemen still settle matters of honor under the great oaks north of the city at dawn. One left a glove with a letter in it that the Exchange very much wants. Fetch it, and don\'t read it.',
    obj: [{ k: 'pick', item: 'glove', n: 1, d: 'The glove under the Dueling Oaks' }], xp: 1300, money: 400, done: 'Unread? Truly? You are a rare thing in this city.' },
  nola_steamboat: { n: 'The Natchez Belle', giver: 'nola_inn', lvl: 10, req: [], at: at(40, 124),
    text: 'Captain Fairbanks of the Natchez Belle stays with us when he\'s in port, and he never pays. He\'s at the wharf by the square. Remind him, gently, and listen to his stories. Everyone else has.',
    obj: [{ k: 'talk', npc: 'nola_captain', n: 1, d: 'Speak with Captain Fairbanks at the wharf' }], xp: 1200, money: 300, done: 'He paid? He paid! You are a marvel.' },
};
const ORDER = ['nola_tour', 'nola_pirates', 'nola_tombs', 'nola_steamboat', 'nola_oaks', 'nola_gators', 'nola_krewe', 'nola_masks', 'nola_king'];
D.NOLA_QUESTS = ORDER.slice();

W.defineRegion({
  id: N, n: 'New Orleans', home: 'New Orleans', state: 'Louisiana', personage: 'lawman', lvl: [10, 13], capital: true, lon: -90.07, lat: 29.95,
  sky: { hor: 0xd8d0b8, top: 0x6a8aac, sun: 0xffecc8, k: 0.35 }, noDust: true,
  height: W.nolaHeight, buildings: W.NOLA_BUILDINGS, streets: STREETS,
  obst: [{ x0: -3, x1: 3, z0: 67, z1: 73 }],                       // the statue in Jackson Square
  start: { x: -168, z: 96 }, grave: { x: -120, z: -170 }, rail: { x: -168, z: 96, npc: 'nola_station' },
  labels: [['New Orleans', 0, -130], ['Jackson Square', 0, 80], ['St. Louis Cathedral', 0, 10], ['French Market', 96, 126], ['The Mint', 150, 86], ['Canal Street', -150, -130],
    ['Mississippi River', 0, 210], ['Algiers', 60, 290], ['St. Louis Cemetery', -120, -178], ['Place Congo', 100, -78], ['The Marigny', 200, -110], ['Garden District', -250, -170],
    ['Bayou St. John', 30, -250], ['Dueling Oaks', -60, -250], ['Lake Pontchartrain', 0, -290]],
  area(x, z) {
    if (Math.abs(x) <= 36 && z > 50 && z < 90) return 'Jackson Square';
    if (x > -125 && x < 125 && z > -115 && z < 95) return 'The Vieux Carré';
    if (x > -162 && x < -138 && z > -160 && z < 130) return 'Canal Street';
    if (Math.hypot(x + 120, z + 150) < 30) return 'St. Louis Cemetery';
    if (x > 155 && x < 250 && z < 95 && z > -100) return 'The Marigny';
    if (x < -165 && z < 60) return 'Garden District';
    if (z < -185 && z > -272) return 'Bayou St. John';
    if (landD(x, z) > 0) return z > -272 ? 'Mississippi River' : 'Lake Pontchartrain';
    if (z > riverZ(x) - 30) return 'The Levee';
    if (z > riverZ(x) + 100) return 'Algiers';
    return 'New Orleans';
  },
  npcs: NPCS, trainers: TRAINERS, mobs: MOBS, named: NAMEDLOOT,
  spawns: [['riverpirate', 214, 124, 18, 7], ['riverpirate', 250, 140, 14, 4],
    ['restless', -120, -150, 16, 8], ['restless', -138, -164, 8, 3],
    ['citygator', 34, -226, 24, 6], ['citygator', 60, -250, 16, 3],
    ['krewe', 220, 12, 12, 7], ['krewegun', 220, 12, 12, 4], ['masque', 220, 20, 2, 1]],
  picks: { glove: { hint: 'A gentleman\'s glove with a sealed letter inside. Madame Marchand wants it, unread.' } },
  pickups: [['glove', -60, -232, 1, 1, 'Dueling Glove']],
  quests: QUESTS, order: ORDER,
  explore: [['Jackson Square', 0, 70, 22], ['St. Louis Cathedral', 0, 30, 18], ['The French Market', 96, 108, 22], ['The Mint', 150, 104, 14], ['St. Louis Cemetery', -120, -150, 22],
    ['Place Congo', 100, -50, 16], ['The Dueling Oaks', -60, -232, 18], ['Union Depot', -180, 100, 14], ['The Garden District', -250, -60, 40]],
  mailboxes: [{ x: 50, z: 48 }, { x: -170, z: 84 }], forge: { x: -60, z: 66, n: 'Pontalba forge' },
  rails: [[N, 'nyc', 10], [N, 'phoenix', 10]],
  bankers: ['nola_bank'], auctioneers: ['nola_exch'],
  acts: { nola_smith: 'bess', nola_tanner: 'crane', nola_tailor: 'pruitt', nola_apoth: 'mabry', nola_xsmith: 'kettle', nola_xleather: 'navarro', nola_livery: 'juniper', nola_inn: 'ma' },
  svc: { nola_bank: ['bank'], nola_exch: ['bank'], nola_post: ['bank'], nola_station: ['travel'], nola_livery: ['travel'], nola_inn: ['vendor'], nola_mentor: ['trainer'],
    nola_smith: ['trainer'], nola_tanner: ['trainer'], nola_tailor: ['trainer'], nola_apoth: ['trainer'], nola_xsmith: ['trainer', 'vendor'], nola_xleather: ['trainer', 'vendor'] },
  notes: { nola_bank: 'Bank vault', nola_exch: 'Trading board (auction)', nola_post: 'Post office and mailbox', nola_station: 'Rail to Bayou Teche, New York and Phoenix', nola_livery: 'Horses for sale',
    nola_inn: 'Hotel, food and cooking supplies', nola_mentor: 'Trains every Calling', nola_smith: 'Smithing trainer, the Pontalba forge', nola_tanner: 'Leatherworking trainer', nola_tailor: 'Tailoring trainer',
    nola_apoth: 'Tonic Brewing trainer', nola_xsmith: 'Expert Smithing, plans', nola_xleather: 'Expert Leatherworking and Tailoring, patterns', nola_mayor: 'Quartermaster, City of New Orleans goods' },
  factions: { nola: { n: 'City of New Orleans', d: 'The Cabildo, the police and the merchants of Canal Street. Friendly or better opens the Mayor\'s goods.', qm: 'nola_mayor', start: 0 },
    krewe: { n: 'The Pale Krewe', d: 'A krewe in porcelain masks that kidnaps instead of parading. They hate you more with every one you unmask.', start: -3500, enemy: true } },
  giverFaction: { nola_mayor: 'nola', nola_harbor: 'nola', nola_sexton: 'nola', nola_naturalist: 'nola', nola_police: 'nola', nola_exch: 'nola', nola_inn: 'nola', nola_station: 'nola' },
  killRep: { riverpirate: [['nola', 4]], restless: [['nola', 4]], citygator: [['nola', 3]], krewe: [['nola', 5], ['krewe', -10]], krewegun: [['nola', 6], ['krewe', -12]], masque: [['nola', 160], ['krewe', -60]] },
  factionGoods: { nola: [[4, 'hands', 2, 11, 'Creole Riding Gloves', 900], [5, 'neck', 2, 12, 'Carnival Doubloon Chain', 1600], [6, 'weapon', 3, 13, 'Cabildo Presentation Saber', 3600]] },
  questRep: { nola_king: 500 },
});
if (D.addShop) {
  D.addShop('gun_nola', { npc: 'nola_gun', map: N, kind: 'gun', x: -20, z: 102, face: -1, wl: [10, 12, 14], al: [11, 13], n: 'Lucien Lefaucheux', t: 'Gunsmith', col: 0x2a2220, hat: 0x1a1414 });
  D.addShop('out_nola', { npc: 'nola_out', sex: 'f', map: N, kind: 'outfit', x: 20, z: 102, face: -1, al: [10, 12, 14], n: 'Philomène Rousseau', t: 'Outfitter', col: 0x4a2a3a, hat: 0x2a1a24 });
}
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qnola', 1, 'Key to the City', 'Complete every quest in New Orleans.', 20, 1, ch => D.NOLA_QUESTS.every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_nola', 2, 'Vieux Carré', 'Visit Jackson Square, the Cathedral, the French Market, the Mint, St. Louis Cemetery, Place Congo, the Dueling Oaks, Union Depot and the Garden District.', 15, 9,
    ch => D.EXPLORE.filter(X => X[4] === N && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['masque', 3, 'Unmasked', 'Defeat Le Roi Sans Visage.', 10, 1, 'kill:masque']);
}
if (D.HOMELANDS) Object.assign(D.HOMELANDS.lawman, { start: 'bayou', capital: N });

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
