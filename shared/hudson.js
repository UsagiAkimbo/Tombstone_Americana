// SUNDOWN REACH - 0.34: the Hudson Valley, City Slicker homeland. A City Slicker starts in Albany, where the Erie Canal
// meets the Hudson and the new State Capitol stands in scaffolding; works down the west bank to Catskill Landing under
// the Catskill escarpment (levels 5 to 8: trades, horses, the ghosts of Hendrick Hudson's crew in the high hollows);
// then to Sleepy Hollow (levels 7 to 10) and the Horseman; and rides the Hudson River line from Tarrytown to New York.
// The mechanics come one at a time, the WoW way: fight and loot, your Calling trainer, picking things up, the vendor,
// a first elite, then trades and a horse, a posse, reputation, and the capital at level 10 (docs/WORLD_PLAN.md).
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const H = 'hudson';

// ---------------- the ground ----------------
// north is -z. The Hudson runs down the east side; the Catskill escarpment rises in the west; the Erie Canal comes in
// from the west at Albany; the rail (the West Shore line) keeps to the river bank.
const riverX = (z) => 72 + 20 * Math.sin(z / 130 + 0.6) + 8 * Math.sin(z / 47 + 2);
const railX = (z) => riverX(z) - 20;
W.HUD_RIVER = riverX; W.HUD_RAIL = railX;
const CANAL_Z = -268;
// towns: [x, z, radius, height]
const TOWNS = [[-20, -212, 78, 2.2], [32, 18, 44, 2.3], [-12, 196, 50, 2.2]];
const PEAKS = [[-235, -70, 40, 26], [-262, 10, 46, 34], [-228, 96, 36, 22], [-270, -150, 30, 16], [-180, 150, 28, 12],   // the Catskills
  [250, -120, 40, 14], [262, 40, 46, 18], [245, 190, 36, 14]];                                                                  // the Taconic hills across the river
W.hudsonHeight = function (x, z) {
  let h = 2.4 + 1.8 * noise(x / 64 + 3, z / 64 - 9) + 0.8 * noise(x / 19, z / 19 + 4) + 0.18 * noise(x / 5, z / 5);
  // the Catskill escarpment: a wall of mountains along the west, highest in the middle of the map, cut by the Kaaterskill Clove
  const esc = ss(-128, -205, x + noise(x / 40, z / 40) * 14) * ss(-190, -110, z) * ss(205, 140, z);
  h += 54 * esc * (0.85 + 0.25 * noise(x / 33, z / 33));
  for (const m of PEAKS) { const d = Math.hypot(x - m[0], z - m[1]) + noise(x / 11, z / 11) * 6; h += m[3] * ss(m[2] + 10, m[2] * 0.3, d); }
  h -= 26 * ss(14, 4, Math.abs(z - 4 + 6 * Math.sin(x / 22))) * ss(-120, -180, x);                 // the Kaaterskill Clove
  h += (32 - h) * ss(14, 6, Math.hypot(x + 152, (z - 32) * 0.45)) * 0.92;                                    // the Mountain House ledge
  h += 9 * ss(150, 250, x + noise(x / 30, z / 30) * 10);                                          // the east bank rises to the hills
  h += 4 * ss(-180, -280, z) * ss(-60, -200, x);                                                   // the Helderberg slope above Albany
  // towns sit flat; Albany climbs State Street to the Capitol
  for (const t of TOWNS) { const k = ss(t[2], t[2] * 0.65, Math.hypot(x - t[0], z - t[1])); const tgt = t[3] + (t === TOWNS[0] ? 3.4 * ss(25, -90, x) : 0); h += (tgt - h) * k; }
  // the river, the canal and the rail bed
  const dr = Math.abs(x - riverX(z)); h -= (h + 4.2) * ss(26, 11, dr);
  const dc = Math.abs(z - CANAL_Z); h -= 2.0 * ss(5.5, 2.2, dc) * ss(riverX(CANAL_Z) + 4, riverX(CANAL_Z) - 6, x);
  h += (1.4 - h) * ss(7, 3, Math.abs(x - railX(z)));
  // the Albany wharf: a timber quay along the river below State Street
  h += (0.9 - h) * ss(-256, -250, z) * ss(-182, -188, z) * ss(railX(z) + 14, railX(z) + 10, x) * ss(railX(z) - 2, railX(z) + 2, x);
  return h;
};
W.HUD_WATER = { river: { x: riverX, w: 16, y: -1.5 }, canal: { z: CANAL_Z, w: 4.5, y: -1.1 } };
W.NOSWIM[H] = -2.1;   // wade the shallows, but the Hudson is too deep to walk across

// ---------------- the three towns ----------------
// Albany: State Street climbs west from the docks to the Capitol; Broadway runs north to south by the depot
const ALB = [
  [-100, -214, 40, 34, 13, 'capitolwork', 'New Capitol (building)', 'e'],
  [16, -150, 14, 22, 8, 'depot', 'Albany Union Depot', 'e'],
  [-61, -229, 20, 14, 8, 'office', 'Albany Police', 's'],
  [-29.5, -229, 23, 14, 11, 'cityhall', 'Albany City Hall', 's'],
  [4.5, -229, 21, 14, 9, 'store', 'Van Allen Dry Goods', 's'],
  [-61, -199, 20, 14, 13, 'church', 'St. Peter\'s', 'n'],
  [-29.5, -199, 23, 14, 9, 'office', 'Post Office', 'n'],
  [4.5, -199, 21, 14, 10, 'hotel', 'Delavan House', 'n'],
];
const ALB_SKIP = ALB.map(b => ({ x0: b[0] - b[2] / 2 - 1, x1: b[0] + b[2] / 2 + 1, z0: b[1] - b[3] / 2 - 1, z1: b[1] + b[3] / 2 + 1 }));
const ALB_GRID = W.cityGrid({ xs: [-76, -46, -12, 20], zs: [-262, -214, -166, -128], wide: { 'z-214': 14, 'x-12': 10 }, sw: 8, skip: ALB_SKIP, seed: 1886, h: [6, 11], dep: [10, 14],
  kinds: [['brickrow', 6], ['shopfront', 3], ['frame', 2]] }).filter(b => b[0] + b[2] / 2 < railX(b[1]) - 6);
// Catskill Landing: a Dutch river town of stone houses, a landing and a forge
const CAT = [
  [30, 8, 20, 14, 8, 'inn', 'The Half Moon Inn', 's'],
  [6, 8, 14, 12, 7, 'dutch', 'Brinckerhoff House', 's'],
  [54, 30, 14, 12, 6, 'smithy', 'Landing Forge', 'n'],
  [8, 30, 18, 12, 7, 'stable', 'Kaaterskill Livery', 'n'],
  [30, 30, 16, 12, 7, 'dutch', 'Trades Hall', 'n'],
  [-14, 8, 12, 12, 6, 'dutch', '', 's'], [-14, 30, 12, 10, 6, 'dutch', '', 'n'], [52, 6, 12, 10, 6, 'frame', '', 's'],
];
// Sleepy Hollow: the Old Dutch Church, the burying ground, farms and Tarrytown station
const SLE = [
  [-62, 214, 16, 24, 9, 'dutchchurch', 'Old Dutch Church', 'e'],
  [-14, 182, 18, 14, 7, 'dutch', 'Van Tassel Farm', 's'],
  [16, 182, 16, 12, 6, 'school', 'Schoolhouse', 's'],
  [16, 208, 14, 12, 6, 'frame', 'Van Ripper House', 'n'],
  [-16, 208, 12, 10, 6, 'dutch', '', 'n'],
  [52, 214, 10, 22, 7, 'depot', 'Tarrytown Station', 'e'],
  [-30, 160, 16, 10, 7, 'barn', '', 's'], [38, 232, 16, 12, 8, 'barn', '', 'n'],
];
W.HUD_BUILDINGS = ALB.concat(ALB_GRID, CAT, SLE);
const STREETS = [];
for (const x of [-76, -46, -12, 20]) STREETS.push({ x0: x - (x === -12 ? 5 : 4), x1: x + (x === -12 ? 5 : 4), z0: -266, z1: -162 });
STREETS.push({ x0: -80, x1: 40, z0: -221, z1: -207 }, { x0: -80, x1: 24, z0: -266, z1: -258 }, { x0: -80, x1: 24, z0: -170, z1: -162 }, { x0: 20, x1: 40, z0: -250, z1: -188 });
STREETS.push({ x0: -22, x1: 64, z0: 15, z1: 23 }, { x0: 18, x1: 42, z0: 23, z1: 36 });                 // Catskill Landing
STREETS.push({ x0: -50, x1: 48, z0: 191, z1: 201 }, { x0: -6, x1: 4, z0: 160, z1: 230 });              // Sleepy Hollow
// the river road: the old post road down the west bank, from Albany to Sleepy Hollow
W.HUD_ROAD = [[-4, -170], [-2, -120], [6, -60], [20, -10], [24, 18], [10, 70], [0, 130], [0, 196]];

// ---------------- people ----------------
const NPCS = [
  // Albany
  { id: 'alb_doyle', n: 'Captain Cornelius Doyle', t: 'Albany Police', x: 4, z: -212, ry: Math.PI, col: 0x22304a, hat: 0x141a2a, look: 'cap', quest: true, lvl: 20,
    hello: 'Off the train from the city, are you? Albany is the capital of the Empire State, friend. We have a Capitol going up, a canal full of rats and not enough coppers for either.' },
  { id: 'alb_dock', n: 'Big Tom Mulligan', t: 'Dock Foreman', x: railX(-214) + 7, z: -214, ry: -Math.PI / 2, col: 0x5a4a38, hat: 0x3a3a3a, look: 'cap', quest: true, lvl: 15,
    hello: 'Mind the ropes. Half my cargo went in the river when the canal boys rushed the dock, and the other half walked off on its own.' },
  { id: 'alb_store', n: 'Hendrick Van Allen', t: 'Dry Goods', x: 4.5, z: -220.5, ry: Math.PI, col: 0x4a3a2a, hat: 0x2a2018, vendor: true, quest: true, lvl: 15,
    hello: 'Van Allen Dry Goods: tonics, coffee, rope and good advice. I buy what you carry in, too, even the rat tails.' },
  { id: 'alb_lock', n: 'Patrick Rourke', t: 'Lock Keeper', x: 8, z: -262, ry: Math.PI, col: 0x3a4a3a, hat: 0x2a2a20, quest: true, lvl: 15,
    hello: 'Three hundred and sixty miles of ditch from Buffalo to here, and every inch of it ends at my lock. So does every boatman with a grudge.' },
  { id: 'alb_doc', sex: 'f', n: 'Dr. Elspeth Rowan', t: 'Physician', x: -46, z: -210, ry: Math.PI, col: 0x3a2a3a, hat: null, quest: true, lvl: 15,
    hello: 'Folk come out of the Pine Bush with bites that won\'t close and stories that won\'t stop. I treat the bites. The stories I write down.' },
  { id: 'alb_station', n: 'Silas Vedder', t: 'Stationmaster', x: 26, z: -154, ry: Math.PI / 2, col: 0x2d3e5a, hat: 0x1a2436, quest: true, lvl: 20,
    hello: 'Albany Union Depot. The Hudson River line runs south to New York, and from there the trunk line goes all the way west.' },
  { id: 'alb_post', sex: 'f', n: 'Agnes Pruyn', t: 'Postmistress', x: -29.5, z: -207.5, ry: Math.PI, col: 0x4a3a4a, hat: null, lvl: 15,
    talk: 'Letters for the city go down on the night boat. The box is out front.' },
  { id: 'alb_guard1', n: 'Albany Patrolman', t: 'Albany Police', x: -84, z: -259, ry: Math.PI, col: 0x22304a, hat: 0x141a2a, look: 'cap', lvl: 20, talk: 'West along the towpath is canal boy country. They pick pockets in the morning and heads in the afternoon.' },
  { id: 'alb_guard2', n: 'Albany Patrolman', t: 'Albany Police', x: -126, z: -190, ry: -Math.PI / 2, col: 0x22304a, hat: 0x141a2a, look: 'cap', lvl: 20, talk: 'Past the Capitol is the Pine Bush. Sand and scrub pine for miles, and lights in it at night that nobody can explain.' },
  { id: 'alb_news', child: true, n: 'Mickey Flynn', t: 'Newsboy', x: -12, z: -222, ry: 0, col: 0x5a5a6a, hat: 0x3a3a44, look: 'cap', amb: 1, lvl: 3, talk: 'Argus! Capitol costs another million! Witch seen in the Pine Bush! Read all about it!' },
  { id: 'alb_mason', n: 'Giuseppe Moretti', t: 'Stonemason', x: -76, z: -200, ry: -Math.PI / 2, col: 0x8a7a6a, hat: 0xd0c8b0, amb: 1, lvl: 5, talk: 'Twelve years on this Capitol and they keep changing the architect. My grandchildren will finish the roof.' },
  // Catskill Landing
  { id: 'cat_inn', sex: 'f', n: 'Greta Schermerhorn', t: 'The Half Moon Inn', x: 30, z: 17.5, ry: Math.PI, col: 0x6a3a3a, hat: 0xd8d0c0, look: 'bonnet', vendor: true, quest: true, lvl: 20,
    hello: 'Welcome to the Half Moon. Sit, eat. Supper is pea soup and the gossip is free.' },
  { id: 'cat_farmer', n: 'Pieter Brinckerhoff', t: 'Farmer', x: 6, z: 16.5, ry: Math.PI, col: 0x4a5a3a, hat: 0x6a5a3a, look: 'straw', quest: true, lvl: 15,
    hello: 'My grandfather\'s grandfather cleared this land. I\'ll be hanged before I let a flock of blackbirds have it.' },
  { id: 'cat_guide', n: 'Natty Cole', t: 'Mountain Guide', x: -4, z: 22, ry: Math.PI / 2, col: 0x5a4a30, hat: 0x6a4a2a, look: 'furcap', quest: true, lvl: 20,
    hello: 'I take city folk up to the Mountain House and bring most of them back. When it thunders up there on a clear day, I stay home.' },
  { id: 'cat_smith', n: 'Willem Dekker', t: 'Smith, teaches Smithing', x: 54, z: 21.5, ry: 0, col: 0x3a2a22, hat: null, lvl: 15, hello: 'Iron from the Adirondacks and coal from Pennsylvania. Want to learn the hammer?' },
  { id: 'cat_tanner', sex: 'f', n: 'Anneke Hasbrouck', t: 'Tanner, teaches Leatherworking', x: 38, z: 21.5, ry: 0, col: 0x6a4a30, hat: null, look: 'bonnet', lvl: 15, hello: 'Catamount hide makes the finest boots on the river. Hemlock bark tans it. Want to learn?' },
  { id: 'cat_tailor', sex: 'f', n: 'Josephine Leroux', t: 'Seamstress, teaches Tailoring', x: 24, z: 21.5, ry: 0, col: 0x5a3a5a, hat: null, lvl: 15, hello: 'Linen from the valley farms. City cut, country prices.' },
  { id: 'cat_apoth', sex: 'f', n: 'Old Mother Blauvelt', t: 'Herb Woman, teaches Tonic Brewing', x: -14, z: 17.5, ry: Math.PI, col: 0x3a3a2a, hat: null, look: 'rebozo', lvl: 15, hello: 'Sage, ginseng, a little ghostbloom when the moon is right. Sit down and learn something useful.' },
  { id: 'cat_livery', n: 'Jacob Hoes', t: 'Livery', x: 8, z: 21.5, ry: 0, col: 0x5a4030, hat: 0x7a6040, lvl: 15, hello: 'Good Dutch horses. Strong, slow to spook, and they know the river road in the dark.' },
  { id: 'cat_guard', n: 'Landing Watchman', t: 'Catskill Landing', x: -26, z: 19, ry: -Math.PI / 2, col: 0x4a4a3a, hat: 0x2a2a22, lvl: 20, talk: 'Up the Clove are catamounts. Up past them, nobody goes after dark.' },
  { id: 'cat_fiddler', n: 'Dirck the Fiddler', t: 'Musician', x: 18, z: 21, ry: Math.PI / 2, col: 0x6a5a3a, hat: 0x3a2a1a, amb: 1, lvl: 3, talk: 'Requests? I know three reels and a hymn. The hymn is mostly for the funerals.' },
  // Sleepy Hollow
  { id: 'sh_parson', n: 'Dominie Abraham Van Tassel', t: 'Old Dutch Church', x: -51, z: 214, ry: Math.PI / 2, col: 0x1e1e22, hat: 0x111114, look: 'tophat', quest: true, lvl: 20,
    hello: 'This church has stood since before the Revolution. The burying ground behind it has been quiet for most of that time. Most of it.' },
  { id: 'sh_katrina', sex: 'f', n: 'Katrina Van Brunt', t: 'Van Tassel Farm', x: -14, z: 190.5, ry: Math.PI, col: 0x6a3a4a, hat: 0xe0d8c8, look: 'bonnet', quest: true, lvl: 15,
    hello: 'My husband would have run those straw men off himself, once. Now he just tells the story of the schoolmaster again.' },
  { id: 'sh_ripper', n: 'Hans Van Ripper', t: 'Farmer', x: 16, z: 201, ry: 0, col: 0x5a4a3a, hat: 0x3a3022, look: 'straw', quest: true, lvl: 15,
    hello: 'Lent a schoolmaster my best saddle once. Never saw it, or him, again. I don\'t lend saddles anymore.' },
  { id: 'sh_station', n: 'Abel Lent', t: 'Stationmaster, Tarrytown', x: 59, z: 206, ry: Math.PI / 2, col: 0x2d3e5a, hat: 0x1a2436, quest: true, lvl: 20,
    hello: 'Tarrytown station. Twenty-five miles to Grand Central Depot. North to Albany, too, if you\'ve a mind.' },
  { id: 'sh_constable', n: 'Constable Jan Acker', t: 'Sleepy Hollow', x: -4, z: 232, ry: 0, col: 0x3a3a2a, hat: 0x2a2a1e, lvl: 20, talk: 'South is the bridge over the Pocantico. Folk cross it at a run after dark, and they\'re right to.' },
];
const TRAINERS = [
  { id: 'alb_mentor', sex: 'f', n: 'Professor Lydia Ashgrove', t: 'Mentor of Every Calling', x: -12, z: -208, ry: Math.PI, col: 0x3a3048, hat: 0x1a1428, lvl: 25,
    hello: 'Wardens, Gunslingers, Lamplighters, Hexers, Drifters: I taught at the Academy before the sky went red. Show me what you know, and I\'ll show you what comes next.' },
  { id: 'cat_mentor', n: 'Sergeant Hal Bogardus', t: 'Mentor of Every Calling', x: 4, z: 22, ry: -Math.PI / 2, col: 0x3a3a2a, hat: 0x22221a, lvl: 25,
    hello: 'Fought at Gettysburg, trained riders ever since. Whatever your Calling, I can teach you the next part.' },
  { id: 'sh_mentor', sex: 'f', n: 'Mrs. Clementine Hardenbrook', t: 'Mentor of Every Calling', x: -4, z: 190.5, ry: Math.PI, col: 0x4a2a3a, hat: null, look: 'bonnet', lvl: 25,
    hello: 'I was a schoolteacher here. Now I teach other things. Sit.' },
];

// ---------------- monsters ----------------
const MOBS = {
  dockrat: { n: 'Dock Rat', kind: 'beast', lvl: [1, 2], model: 'coyote', col: 0x5a524a, scale: 0.5, speed: 1.05, atk: 1.8, social: 6, aggro: 5 },
  canalboy: { n: 'Canal Boy', kind: 'human', lvl: [2, 3], model: 'human', col: 0x4a4030, hat: 0x3a3a3a, kerchief: 0x6a2a20, speed: 1.0, atk: 2.0, social: 10, aggro: 9 },
  pinewolf: { n: 'Pine Bush Wolf', kind: 'beast', lvl: [3, 4], model: 'wolf', col: 0x6a645a, speed: 1.12, atk: 1.9, social: 12, aggro: 11 },
  pinehaint: { n: 'Pine Bush Haint', kind: 'undead', lvl: [4, 5], model: 'wraith', col: 0x9ad0a0, ranged: 20, speed: 0.9, atk: 2.6, social: 10, aggro: 12, school: 'shadow' },
  hemlock: { sex: 'f', n: 'Granny Hemlock, the Pine Bush Witch', kind: 'human', lvl: [5, 5], model: 'human', col: 0x2a2a22, hunch: true, ranged: 20, school: 'shadow', elite: true, scale: 1.05, speed: 0.95, atk: 2.4, social: 14, aggro: 14, named: true },
  cropcrow: { n: 'Blackbird Swarm', kind: 'beast', lvl: [5, 6], model: 'bird', col: 0x1a1a1e, speed: 1.0, atk: 2.0, social: 0, aggro: 0 },
  catamount: { n: 'Catamount', kind: 'beast', lvl: [5, 7], model: 'wolf', col: 0xa0784a, scale: 1.05, speed: 1.15, atk: 1.9, social: 10, aggro: 12 },
  ninepin: { n: 'Hudson\'s Crewman', kind: 'undead', lvl: [6, 8], model: 'human', col: 0x3a4a5a, hat: 0x2a2a2a, hunch: true, scale: 0.85, speed: 1.0, atk: 2.2, social: 12, aggro: 12 },
  hendrick: { n: 'Captain Hendrick of the Half Moon', kind: 'undead', lvl: [8, 8], model: 'human', col: 0x2a3a5a, hat: 0x1a1a1a, kerchief: 0xc0a040, elite: true, scale: 1.2, speed: 1.0, atk: 2.4, social: 16, aggro: 16, named: true },
  scarecrow: { n: 'Hollow Scarecrow', kind: 'human', lvl: [7, 8], model: 'human', col: 0x8a7040, hat: 0xc8a860, kerchief: 0x6a2a1a, hunch: true, speed: 0.9, atk: 2.1, social: 10, aggro: 10 },
  redcoat: { n: 'Hessian Revenant', kind: 'undead', lvl: [8, 9], model: 'human', col: 0x22305a, hat: 0x1a1a1a, ranged: 22, speed: 1.0, atk: 2.3, social: 12, aggro: 13 },
  mistwraith: { n: 'Pocantico Mist', kind: 'undead', lvl: [9, 10], model: 'wraith', col: 0xc0d0d8, ranged: 20, speed: 0.9, atk: 2.6, social: 10, aggro: 13, school: 'shadow' },
  horseman: { n: 'The Headless Horseman', kind: 'undead', lvl: [10, 10], model: 'human', col: 0x14141a, headless: true, horse: 'nightmare', elite: true, scale: 1.15, speed: 1.25, atk: 2.4, social: 18, aggro: 18, named: true },
};
const NAMED = {
  hemlock: { q: 1, ilb: 1, drops: 1, items: [
    { n: 'Granny Hemlock\'s Shawl', s: 'back', cls: 'hexer', q: 1, sfx: 'raven' }, { n: 'Pine Bush Walking Stick', s: 'weapon', cls: 'lamplighter', q: 1, sfx: 'preacher' },
    { n: 'Witch-Bottle Charm', s: 'trinket', cls: 'warden', q: 1, sfx: 'grit' }, { n: 'Hemlock-Bark Boots', s: 'feet', cls: 'drifter', q: 1, sfx: 'hawk' }] },
  hendrick: { q: 2, ilb: 1, drops: 1, items: [
    { n: 'Half Moon Captain\'s Coat', s: 'chest', cls: 'gunslinger', q: 2, sfx: 'rattler' }, { n: 'Hendrick\'s Ninepin Maul', s: 'weapon', cls: 'warden', q: 2, sfx: 'buffalo' },
    { n: 'Flagon of the Long Sleep', s: 'trinket', cls: 'lamplighter', q: 2, sfx: 'whirlwind' }, { n: 'Drowned Navigator\'s Gloves', s: 'hands', cls: 'hexer', q: 2, sfx: 'prophet' }] },
  horseman: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'The Horseman\'s Saber', s: 'weapon', cls: 'drifter', q: 2, sfx: 'sidewinder' }, { n: 'Hessian Officer\'s Coat', s: 'chest', cls: 'warden', q: 2, sfx: 'bulwark' },
    { n: 'Jack-o\'-Lantern Ember', s: 'trinket', cls: 'hexer', q: 2, sfx: 'prophet' }, { n: 'Riding Boots of the Hollow', s: 'feet', cls: 'gunslinger', q: 2, sfx: 'hawk' },
    { n: 'Brom Bones\' Hat', s: 'head', cls: 'lamplighter', q: 2, sfx: 'preacher' }] },
};

// ---------------- quests ----------------
const at = (x, z) => ({ x, z, map: H });
const QUESTS = {
  // Albany, levels 1 to 5: fight and loot, your trainer, picking things up, the vendor, a group, a first elite
  alb_rats: { n: 'Rats on the Basin', giver: 'alb_doyle', lvl: 1, req: [], at: at(30, -262),
    text: 'Welcome to Albany. Before you see the sights, see the canal basin by the lock: rats as big as terriers are chewing through the grain sacks. Kill six of them. Click one to target it and press 1 to fight.',
    obj: [{ k: 'kill', mobs: ['dockrat'], n: 6, d: 'Dock Rats killed' }], xp: 260, money: 120, done: 'Good work. You\'ll need more than a city suit out here, though.' },
  alb_mentor: { n: 'A Word with the Professor', giver: 'alb_doyle', lvl: 1, req: [], at: at(-12, -207), fin: true,
    text: 'Professor Ashgrove trains riders of every Calling, right here on State Street. Go and see her. She\'ll teach you something new each time you grow.',
    obj: [{ k: 'talk', npc: 'alb_mentor', n: 1, d: 'Speak with Professor Ashgrove' }], xp: 180, money: 50, done: '' },
  alb_crates: { n: 'Lost Cargo', giver: 'alb_dock', lvl: 2, req: [], at: at(30, -238),
    text: 'When the canal boys rushed my dock, crates went everywhere. Some are still lying along the wharf and the towpath. Bring back six before somebody else does.',
    obj: [{ k: 'pick', item: 'cargo', n: 6, d: 'Crates of Cargo' }], xp: 340, money: 150, gear: 'feet', done: 'All six, and only one smashed. You can work for me any day.' },
  alb_tails: { n: 'Rat Tails for Bounty', giver: 'alb_store', lvl: 2, req: ['alb_rats'], at: at(30, -262),
    text: 'The city pays a penny a tail and I pay two. Bring me five rat tails from the basin. While you\'re here, sell me anything you don\'t need: grey junk sells for good coin.',
    obj: [{ k: 'drop', mobs: ['dockrat'], ch: 0.7, item: 'Rat Tail', n: 5, d: 'Rat Tails' }], xp: 340, money: 160, done: 'Ten cents, as promised. And a tonic on the house. Don\'t tell my wife.' },
  alb_canal: { n: 'The Canal Boys', giver: 'alb_lock', lvl: 3, req: [], at: at(-150, -262),
    text: 'A gang of canal boys works the towpath west of the lock, robbing boatmen and lock tenders. Thin them out: eight should make the rest think. They fight in packs, so pull one at a time.',
    obj: [{ k: 'kill', mobs: ['canalboy'], n: 8, d: 'Canal Boys' }], xp: 520, money: 200, gear: 'hands', done: 'The boats are moving again. Thank you.' },
  alb_pine: { n: 'Wolves of the Pine Bush', giver: 'alb_doc', lvl: 3, req: [], at: at(-200, -180),
    text: 'The wolves in the Pine Bush west of the Capitol have been biting woodcutters. I need their pelts to see what\'s wrong with them. Bring me six.',
    obj: [{ k: 'drop', mobs: ['pinewolf'], ch: 0.6, item: 'Pine Bush Wolf Pelt', n: 6, d: 'Wolf Pelts' }], xp: 560, money: 200, gear: 'legs', done: 'Look at the skin under the fur: black, like a burn. Something is feeding on them.' },
  alb_haint: { n: 'Lights in the Pine Bush', giver: 'alb_doc', lvl: 4, req: ['alb_pine'], at: at(-232, -128),
    text: 'The lights in the Pine Bush are haints: restless spirits that drain the living. Deep in the scrub, past the wolves, they gather around something. Put six to rest.',
    obj: [{ k: 'kill', mobs: ['pinehaint'], n: 6, d: 'Pine Bush Haints' }], xp: 680, money: 220, done: 'They were circling a cabin, you say? Then the stories about the witch are true.' },
  alb_witch: { n: 'The Pine Bush Witch', giver: 'alb_doyle', lvl: 5, req: ['alb_haint'], at: at(-248, -140),
    text: 'Granny Hemlock has lived in the Pine Bush longer than anyone can remember, and now the haints answer to her. She\'s stronger than anything you\'ve faced. Take a friend, or hire a gun from the posse finder.',
    obj: [{ k: 'kill', mobs: ['hemlock'], n: 1, d: 'Granny Hemlock defeated' }], xp: 1000, money: 500, gq: 2, done: 'Albany sleeps easier tonight. You\'ve outgrown this town, I think.' },
  alb_down: { n: 'Down the River', giver: 'alb_doyle', lvl: 5, req: ['alb_witch'], at: at(30, 17), fin: true,
    text: 'Follow the post road south along the river to Catskill Landing. Greta Schermerhorn keeps the Half Moon Inn there, and she knows everyone who needs a hand. Tell her Doyle sent you.',
    obj: [{ k: 'talk', npc: 'cat_inn', n: 1, d: 'Speak with Greta Schermerhorn at Catskill Landing' }], xp: 400, money: 100, done: '' },
  // Catskill Landing, levels 5 to 8: trades and horses, a two-part chain, a posse
  cat_trade: { n: 'A Trade and a Horse', giver: 'cat_inn', lvl: 5, req: [], at: at(30, 24),
    text: 'A rider needs a trade and a horse. Willem Dekker at the forge, Anneke the tanner, Josephine the seamstress and Mother Blauvelt all teach their crafts, and Jacob Hoes sells horses. Meet Willem and Jacob, then come back.',
    obj: [{ k: 'talk', npc: 'cat_smith', n: 1, d: 'Meet Willem Dekker at the forge' }, { k: 'talk', npc: 'cat_livery', n: 1, d: 'Meet Jacob Hoes at the livery' }],
    xp: 520, money: 200, done: 'Now you look like you mean to stay a while. Press K for your trades.' },
  cat_crows: { n: 'Blackbirds in the Rye', giver: 'cat_farmer', lvl: 5, req: [], at: at(10, 76),
    text: 'Blackbirds have come down on my fields south of the landing, thousands of them, and they don\'t scare. Kill ten swarms before there\'s no harvest left.',
    obj: [{ k: 'kill', mobs: ['cropcrow'], n: 10, d: 'Blackbird Swarms' }], xp: 720, money: 240, gear: 'waist', done: 'The rye will make it to harvest. Bless you.' },
  cat_cat: { n: 'Catamount Country', giver: 'cat_guide', lvl: 5, req: [], at: at(-120, 4),
    text: 'Catamounts have come down out of the Kaaterskill Clove, west of here, and taken two calves and a dog. Kill eight before they take a child.',
    obj: [{ k: 'kill', mobs: ['catamount'], n: 8, d: 'Catamounts' }], xp: 760, money: 250, gear: 'shoulders', done: 'Good. The Clove is the way up the mountain. You\'ll want it clear.' },
  cat_house: { n: 'The Mountain House', giver: 'cat_farmer', lvl: 6, req: [], at: at(-150, 32),
    text: 'My cousin works at the Catskill Mountain House, the great hotel on the cliff top. Nobody has heard from the guests in a week. Climb the Clove road and look at the guest register.',
    obj: [{ k: 'pick', item: 'register', n: 1, d: 'Read the Mountain House register' }], xp: 700, money: 220, done: '"Gone up to see the bowling." Every one of them. What bowling?' },
  cat_flagon: { n: 'Flagons of the Long Sleep', giver: 'cat_guide', lvl: 6, req: [], at: at(-195, -55),
    text: 'In a hollow high above the Clove there\'s a green where the thunder comes from. People who go up come back with old flagons, and the ones who drink from them don\'t come back at all. Bring me six flagons, and don\'t drink.',
    obj: [{ k: 'pick', item: 'flagon', n: 6, d: 'Pewter Flagons' }], xp: 820, money: 260, done: 'Dutch pewter, two hundred years old. It smells of the sea. Rip Van Winkle wasn\'t lying.' },
  cat_thunder: { n: 'Thunder in the Mountains', giver: 'cat_guide', lvl: 7, req: ['cat_flagon'], at: at(-205, -62),
    text: 'It\'s the crew of the Half Moon: Hendrick Hudson\'s men, who never left these mountains. They play ninepins and the thunder rolls, and the Mountain House guests are their pins now. Lay eight of them down.',
    obj: [{ k: 'kill', mobs: ['ninepin'], n: 8, d: 'Hudson\'s Crewmen' }], xp: 960, money: 300, gear: 'chest', done: 'The thunder\'s stopped. But their captain is still up there.' },
  cat_hendrick: { n: 'The Captain of the Half Moon', giver: 'cat_guide', lvl: 8, req: ['cat_thunder'], at: at(-218, -72),
    text: 'Captain Hendrick keeps his crew in the mountains. As long as he stands, they\'ll keep rising. He\'s too much for one rider: gather a posse with the finder or hire guns, and finish it.',
    obj: [{ k: 'kill', mobs: ['hendrick'], n: 1, d: 'Captain Hendrick laid to rest' }], xp: 1500, money: 800, gq: 2, done: 'The guests are coming down the mountain, blinking like owls. You did that.' },
  cat_hollow: { n: 'Down to Sleepy Hollow', giver: 'cat_inn', lvl: 7, req: [], at: at(-51, 214), fin: true,
    text: 'Dominie Van Tassel at the Old Dutch Church in Sleepy Hollow sent word downriver: he needs help, and he wouldn\'t say with what. The river road runs south to the Hollow.',
    obj: [{ k: 'talk', npc: 'sh_parson', n: 1, d: 'Speak with Dominie Van Tassel at the Old Dutch Church' }], xp: 600, money: 150, done: '' },
  // Sleepy Hollow, levels 7 to 10: a story with a climax, then the capital
  sh_scare: { n: 'Straw Men', giver: 'sh_katrina', lvl: 7, req: [], at: at(40, 148),
    text: 'The scarecrows in the pumpkin fields east of the farm have been walking at night, and now in the day as well. Pull eight of them down.',
    obj: [{ k: 'kill', mobs: ['scarecrow'], n: 8, d: 'Hollow Scarecrows' }], xp: 980, money: 300, gear: 'head', done: 'Straw and pumpkin vines, and something black at the heart of each. Show the Dominie.' },
  sh_books: { n: 'The Schoolmaster\'s Books', giver: 'sh_ripper', lvl: 7, req: [], at: at(2, 140),
    text: 'Fifty years ago a schoolmaster rode my horse out of here one night and never came back. Now his books are turning up along the road, bone dry, like they were dropped yesterday. Bring me six.',
    obj: [{ k: 'pick', item: 'schoolbook', n: 6, d: 'Schoolmaster\'s Books' }], xp: 940, money: 280, done: 'Cotton Mather\'s History of New England Witchcraft. Every one of them. Lord help us.' },
  sh_hessians: { n: 'The Burying Ground', giver: 'sh_parson', lvl: 8, req: [], at: at(-86, 232),
    text: 'Hessian soldiers lie in the burying ground behind my church, and they are getting up. They answer to a captain who lost his head to a cannonball in the war. Put eight of them back where they belong.',
    obj: [{ k: 'kill', mobs: ['redcoat'], n: 8, d: 'Hessian Revenants' }], xp: 1100, money: 320, gear: 'legs', done: 'They come up looking for him. Their captain rides again, and they follow.' },
  sh_mist: { n: 'Mist on the Pocantico', giver: 'sh_parson', lvl: 9, req: ['sh_hessians'], at: at(-40, 256),
    text: 'Mist rises off the Pocantico by the bridge every night, and things move in it. When the mist is thick the Horseman rides. Break it: destroy six of the mist spirits.',
    obj: [{ k: 'kill', mobs: ['mistwraith'], n: 6, d: 'Pocantico Mists' }], xp: 1200, money: 340, done: 'The air is clear. Now he has nowhere to hide.' },
  sh_horseman: { n: 'The Headless Horseman', giver: 'sh_parson', lvl: 10, req: ['sh_mist'], at: at(-30, 258),
    text: 'The Horseman rides between the church and the bridge, looking for his head. He took the schoolmaster and he\'ll take more. Gather a posse, meet him at the bridge, and end the ride.',
    obj: [{ k: 'kill', mobs: ['horseman'], n: 1, d: 'The Headless Horseman' }], xp: 2000, money: 1000, gq: 2, done: 'Sleepy Hollow is quiet. For the first time in a hundred years, truly quiet. Go to the city, rider. You\'ve earned it.' },
  sh_city: { n: 'The Empire City', giver: 'sh_station', lvl: 9, req: [], at: at(0, -40), fin: true, atMap: 'nyc',
    text: 'The Mayor of New York wants riders who can handle trouble, and Tarrytown station runs straight to Grand Central Depot. Take the train and report to City Hall. Everything in the world ends up in New York sooner or later.',
    obj: [{ k: 'talk', npc: 'nyc_mayor', n: 1, d: 'Report to the Mayor at City Hall, New York' }], xp: 900, money: 300, done: '' },
};
QUESTS.cat_house.at = at(-145, 32);
QUESTS.sh_city.at = { x: 0, z: 26, map: 'nyc' };
const ORDER = ['alb_rats', 'alb_mentor', 'alb_crates', 'alb_tails', 'alb_canal', 'alb_pine', 'alb_haint', 'alb_witch', 'alb_down',
  'cat_trade', 'cat_crows', 'cat_cat', 'cat_house', 'cat_flagon', 'cat_thunder', 'cat_hendrick', 'cat_hollow',
  'sh_scare', 'sh_books', 'sh_hessians', 'sh_mist', 'sh_horseman', 'sh_city'];
D.HUD_QUESTS = ORDER.slice();

// ---------------- the region ----------------
const giverFaction = {}; for (const q of Object.values(QUESTS)) if (q.giver.indexOf('nyc_') !== 0) giverFaction[q.giver] = 'hudson';
W.defineRegion({
  id: H, n: 'Hudson Valley', home: 'Albany', sky: { hor: 0xbac8d0, top: 0x5a7aa8, sun: 0xfff2dc, k: 0.4 }, noDust: true, state: 'New York', personage: 'cityslicker', lvl: [1, 10], lon: -73.9, lat: 42.2,
  height: W.hudsonHeight, buildings: W.HUD_BUILDINGS, streets: STREETS,
  obst: [{ x0: -161, x1: -150.5, z0: 17, z1: 47 }],   // the Mountain House
  start: { x: 2, z: -210 }, grave: { x: -100, z: -168 }, rail: { x: 28, z: -148, npc: 'alb_station' },
  stations: [{ npc: 'sh_station', x: 64, z: 212, from: ['nyc'] }],
  labels: [['Albany', -30, -180], ['New Capitol', -96, -240], ['Erie Canal', -200, -278], ['Pine Bush', -210, -200], ['Hudson River', 110, -100],
    ['Catskill Landing', 30, 46], ['Kaaterskill Clove', -150, 0], ['Catskill Mountain House', -150, 52], ['The Thunder Green', -205, -86],
    ['Catskill Mountains', -250, 40], ['Sleepy Hollow', -10, 240], ['Old Dutch Church', -62, 236], ['Pocantico Bridge', -30, 272], ['Tarrytown Station', 64, 232]],
  area(x, z) {
    if (Math.hypot(x + 20, z + 212) < 80 && z > -258) return 'Albany';
    if (Math.abs(z - CANAL_Z) < 16) return 'Erie Canal';
    if (x < -140 && z < -100 && z > -240) return 'Pine Bush';
    if (Math.hypot(x - 32, z - 18) < 46) return 'Catskill Landing';
    if (Math.hypot(x + 150, z - 32) < 26) return 'Catskill Mountain House';
    if (Math.hypot(x + 205, z + 62) < 40) return 'The Thunder Green';
    if (x < -110 && Math.abs(z - 4) < 22) return 'Kaaterskill Clove';
    if (x < -130 && z > -110 && z < 170) return 'Catskill Mountains';
    if (Math.hypot(x + 12, z - 200) < 60 || (z > 230 && x < 30)) return 'Sleepy Hollow';
    if (Math.abs(x - riverX(z)) < 24) return 'Hudson River';
    if (x > riverX(z) + 20) return 'Taconic Hills';
    return 'Hudson Valley';
  },
  npcs: NPCS, trainers: TRAINERS, mobs: MOBS, named: NAMED,
  spawns: [['dockrat', 0, -263, 18, 5], ['dockrat', -46, -264, 15, 5], ['dockrat', railX(-240) + 7, -240, 7, 4],
    ['canalboy', -150, -264, 40, 7], ['canalboy', -220, -270, 30, 5],
    ['pinewolf', -190, -186, 40, 8], ['pinewolf', -150, -150, 28, 4],
    ['pinehaint', -232, -128, 28, 6], ['pinehaint', -210, -110, 18, 3], ['hemlock', -248, -140, 2, 1],
    ['cropcrow', 10, 84, 30, 8], ['cropcrow', -30, 110, 30, 4],
    ['catamount', -122, 4, 30, 6], ['catamount', -100, -40, 26, 4], ['catamount', -110, 56, 24, 3],
    ['ninepin', -200, -58, 26, 8], ['ninepin', -180, -96, 18, 4], ['hendrick', -218, -72, 2, 1],
    ['scarecrow', 42, 146, 30, 8], ['scarecrow', -36, 132, 22, 3],
    ['redcoat', -88, 232, 22, 8], ['redcoat', -110, 200, 16, 3],
    ['mistwraith', -40, 258, 24, 6], ['mistwraith', 10, 268, 16, 3], ['horseman', -30, 258, 3, 1]],
  picks: { cargo: { hint: 'A crate from Big Tom Mulligan\'s dock.' }, register: { hint: 'The Mountain House guest register, left open on its stand.' },
    flagon: { hint: 'An old Dutch pewter flagon. It smells of the sea. Natty Cole wants it.' }, schoolbook: { hint: 'A schoolmaster\'s book, dry as a bone. Hans Van Ripper wants it.' } },
  pickups: [['cargo', railX(-226) + 7, -226, 9, 4, 'Crate of Cargo'], ['cargo', -40, -261, 28, 4, 'Crate of Cargo'],
    ['register', -145, 32, 1, 1, 'Guest Register'], ['flagon', -196, -58, 20, 8, 'Pewter Flagon'], ['schoolbook', 2, 140, 40, 8, 'Schoolmaster\'s Book']],
  nodes: [['copper', -120, -230, 40, 4], ['sage', -180, -180, 50, 6], ['copper', -140, -20, 40, 5], ['sage', -40, 60, 60, 7], ['silver', -200, -40, 30, 3],
    ['silver', -180, 110, 30, 3], ['ghost', -70, 240, 30, 4], ['sage', 20, 140, 40, 4]],
  quests: QUESTS, order: ORDER,
  explore: [['Albany', -10, -212, 60], ['The New Capitol', -96, -214, 26], ['Erie Canal Lock', 6, -268, 14], ['Catskill Mountain House', -150, 32, 16],
    ['The Thunder Green', -205, -62, 22], ['Kaaterskill Falls', -170, 4, 14], ['Old Dutch Church', -62, 214, 18], ['Pocantico Bridge', -30, 262, 12]],
  mailboxes: [{ x: -20, z: -208 }, { x: 24, z: 26 }], forge: { x: 54, z: 40, n: 'Landing forge' },
  rails: [[H, 'nyc', 9]],
  acts: { cat_smith: 'bess', cat_tanner: 'crane', cat_tailor: 'pruitt', cat_apoth: 'mabry', cat_livery: 'juniper', cat_inn: 'ma' },
  svc: { alb_store: ['vendor'], alb_station: ['travel'], sh_station: ['travel'], alb_post: ['bank'], cat_inn: ['vendor'], cat_smith: ['trainer'], cat_tanner: ['trainer'], cat_tailor: ['trainer'],
    cat_apoth: ['trainer'], cat_livery: ['travel'], alb_mentor: ['trainer'], cat_mentor: ['trainer'], sh_mentor: ['trainer'] },
  notes: { alb_store: 'Dry goods: tonics, coffee, sells your junk', alb_station: 'Rail to New York City', sh_station: 'Rail to New York City and Albany', alb_post: 'Post office and mailbox',
    cat_inn: 'Inn, food and cooking supplies', cat_smith: 'Smithing trainer, the Landing forge', cat_tanner: 'Leatherworking trainer', cat_tailor: 'Tailoring trainer', cat_apoth: 'Tonic Brewing trainer',
    cat_livery: 'Horses for sale', alb_mentor: 'Trains every Calling', cat_mentor: 'Trains every Calling', sh_mentor: 'Trains every Calling', cat_farmer: 'Quartermaster, Hudson Valley goods' },
  factions: { hudson: { n: 'Hudson Valley Folk', d: 'The river towns from Albany to Sleepy Hollow: Dutch farmers, canal men and city people who came up the river. Friendly or better opens the quartermaster\'s goods.', qm: 'cat_farmer', start: 0 } },
  giverFaction,
  killRep: { dockrat: [['hudson', 1]], canalboy: [['hudson', 4]], pinewolf: [['hudson', 2]], pinehaint: [['hudson', 3]], hemlock: [['hudson', 60]], cropcrow: [['hudson', 2]], catamount: [['hudson', 3]],
    ninepin: [['hudson', 4]], hendrick: [['hudson', 90]], scarecrow: [['hudson', 3]], redcoat: [['hudson', 4]], mistwraith: [['hudson', 4]], horseman: [['hudson', 150]] },
  factionGoods: { hudson: [[4, 'feet', 2, 7, 'Hudson Valley Riding Boots', 600], [5, 'trinket', 2, 9, 'Knickerbocker Pocket Watch', 1200], [6, 'back', 3, 10, 'Patroon\'s Greatcoat', 3000]] },
  questRep: { alb_witch: 350, cat_hendrick: 400, sh_horseman: 500 },
});
if (D.addShop) {
  D.addShop('gun_cat', { npc: 'cat_gun', map: H, kind: 'gun', x: -4, z: 40, face: -1, wl: [5, 7, 9], al: [6, 8], n: 'Barent Ten Eyck', t: 'Gunsmith', col: 0x3a2e26, hat: 0x2a2018 });
  D.addShop('out_cat', { npc: 'cat_out', sex: 'f', map: H, kind: 'outfit', x: 64, z: 40, face: -1, al: [5, 7, 9], n: 'Sarah Ostrander', t: 'Outfitter', col: 0x5a3a4a, hat: 0x3a2a36 });
}
// deeds
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qhudson', 1, 'Up and Down the Hudson', 'Complete every quest from Albany to Sleepy Hollow.', 20, 1, ch => D.HUD_QUESTS.filter(id => id !== 'sh_city').every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_hudson', 2, 'River Rambler', 'Visit Albany, the New Capitol, the canal lock, the Mountain House, the Thunder Green, Kaaterskill Falls, the Old Dutch Church and the Pocantico Bridge.', 15, 8,
    ch => D.EXPLORE.filter(X => X[4] === H && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['horseman', 3, 'Heads Will Roll', 'Defeat the Headless Horseman.', 10, 1, 'kill:horseman']);
  add(['hendrick', 3, 'Ninepins', 'Lay Captain Hendrick of the Half Moon to rest.', 10, 1, 'kill:hendrick']);
}

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
