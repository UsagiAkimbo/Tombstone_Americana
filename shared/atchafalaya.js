// SUNDOWN REACH - 0.43: the Atchafalaya Basin, the Lawman's second zone (levels 10 to 15), out on Morgan's Louisiana and
// Texas Railroad from New Orleans. The biggest swamp in the country: black water a foot or two deep under cypress and tupelo
// hung with moss, the Atchafalaya River too deep to wade on the west, Grand Lake in the middle, a natural levee of live
// oaks winding north through it all, and cheniers, little oak ridges, standing up out of the water. Morgan City (once
// Brashear City), the railroad and steamboat town on Berwick Bay (levels 10 to 12), and Bayou Chene, a fishing village deep
// in the basin (levels 12 to 15). River pirates who claim Lafitte's blood, cypress cutters drowned under the pull-boat
// cables, the goat-men the old people call the grunch, and the Cauchemar, the night-hag who sits on sleeping men's chests.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const M = 'atchafalaya';

// ---------------- the ground ----------------
const rivX = (z) => -150 + 26 * Math.sin(z / 80) + 8 * Math.sin(z / 29);
const RAIL_Z = 266;
const LEVEE = [[-40, 190], [0, 120], [40, 40], [110, -60], [140, -170]];
const LAKE = [-40, -80, 40];
const CHENIERS = [[-80, 70, 34, 2.2], [14, -70, 14, 1.9], [-80, -190, 26, 2.1], [220, -60, 28, 2.0], [192, 166, 56, 2.1], [-240, 245, 26, 2.2]];
// the towns stand on filled ground: a box, and how far the fill slopes off into the swamp
const TOWNS = [[-122, 68, 190, 262, 18, 2.6], [72, 208, -228, -172, 14, 2.3]];
const boxD = (x, z, t) => Math.hypot(Math.max(t[0] - x, 0, x - t[1]), Math.max(t[2] - z, 0, z - t[3]));
const segD = (x, z, P) => { let d = 1e9; for (let i = 1; i < P.length; i++) { const [ax, az] = P[i - 1], [bx, bz] = P[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return d; };
W.AC_RIVER = rivX; W.AC_RAIL_Z = RAIL_Z; W.AC_LEVEE = LEVEE; W.AC_LAKE = LAKE; W.AC_CHENIERS = CHENIERS; W.AC_SEGD = segD;
W.AC_WATER = 0.8;
W.AC_BRIDGEK = (x, z) => ss(5.2, 4.2, Math.abs(z - RAIL_Z)) * ss(30, 26, Math.abs(x - rivX(RAIL_Z)));
// how much of the ground here is dry: the levee, the cheniers, the towns and the railroad embankment
W.AC_DRYK = (x, z) => {
  let k = ss(14, 6, segD(x, z, LEVEE) + noise(x / 20, z / 20) * 3);
  for (const c of CHENIERS) k = Math.max(k, ss(c[2], c[2] * 0.6, Math.hypot(x - c[0], z - c[1]) + noise(x / 14, z / 14) * 6));
  for (const t of TOWNS) k = Math.max(k, ss(t[4], 0, boxD(x, z, t)));
  return Math.max(k, ss(7, 3, Math.abs(z - RAIL_Z)));
};
W.atchafalayaHeight = function (x, z) {
  // the swamp floor: a foot or two of black water over mud
  let h = 0.35 + 0.15 * noise(x / 11, z / 11) + 0.1 * noise(x / 40, z / 40);
  h += (1.9 + 0.2 * noise(x / 30, z / 30) - h) * ss(14, 6, segD(x, z, LEVEE) + noise(x / 20, z / 20) * 3);
  for (const c of CHENIERS) { const k = ss(c[2], c[2] * 0.6, Math.hypot(x - c[0], z - c[1]) + noise(x / 14, z / 14) * 6); h += (c[3] + 0.25 * noise(x / 18, z / 18) - h) * k; }
  for (const t of TOWNS) { const k = ss(t[4], 0, boxD(x, z, t)); h += (t[5] - h) * k; }
  h += (2.5 - h) * ss(7, 3, Math.abs(z - RAIL_Z));
  // Grand Lake, and the Atchafalaya River: both too deep to wade; the railroad bridges the river at Berwick Bay
  const dl = Math.hypot(x - LAKE[0], z - LAKE[1]) + noise(x / 12, z / 12) * 5; h -= (h + 4) * ss(LAKE[2], LAKE[2] * 0.5, dl);
  const dr = Math.abs(x - rivX(z)); h -= (h + 4.5) * ss(18, 9, dr) * (1 - W.AC_BRIDGEK(x, z));
  return h;
};
W.NOSWIM[M] = -2.6;

// ---------------- the settlements ----------------
const MC = [
  [-70, 204, 18, 12, 8, 'hotel', 'Brashear House', 's'],
  [-10, 206, 14, 14, 7, 'frame', 'Sheriff\'s Office', 's'],
  [30, 206, 14, 12, 6, 'frame', 'Morgan Line Office', 's'],
  [-104, 200, 12, 16, 8, 'church', 'Sacred Heart', 's'],
  [-70, 236, 16, 12, 7, 'store', 'Berwick Bay Store', 'n'],
  [-10, 236, 14, 12, 6, 'smithy', 'Morgan City Smithy', 'n'],
  [-70, 252, 22, 10, 6, 'depot', 'Louisiana and Texas Depot', 's'],
  [24, 240, 18, 12, 8, 'sawmill', 'Cypress Sawmill', 'n'],
  [-110, 236, 10, 8, 5, 'cabin', '', 'n'], [58, 210, 10, 8, 5, 'cabin', '', 's'],
];
const CHENE = [
  [110, -216, 16, 12, 7, 'store', 'Chene Trading Post', 's'],
  [170, -216, 12, 14, 8, 'church', 'Chapelle des Chenes', 's'],
  [110, -184, 14, 10, 6, 'hotel', 'Larose Boarding House', 'n'],
  [170, -184, 12, 10, 6, 'smithy', 'Boat Wright', 'n'],
  [80, -200, 8, 8, 4, 'cabin', '', 'n'], [200, -200, 8, 8, 4, 'cabin', '', 's'],
];
const CAMP = [
  [190, 160, 18, 10, 6, 'shed', 'Pull-Boat Shed', 's'],
  [220, 182, 14, 10, 5, 'cabin', 'Cutters\' Quarters', 'n'],
  [162, 186, 10, 8, 4, 'cabin', '', 'n'],
];
const PIRATES = [[-80, 56, 12, 10, 5, 'shed', 'Gaspard\'s Landing', 's'], [-100, 82, 8, 8, 4, 'cabin', '', 'n']];
const SHACKS = [[-230, 250, 8, 8, 4, 'cabin', 'Berwick', 'n'], [-250, 240, 8, 8, 4, 'cabin', '', 'n']];
W.AC_BUILDINGS = MC.concat(CHENE, CAMP, PIRATES, SHACKS);
const STREETS = [{ x0: -95, x1: 50, z0: 215, z1: 225 }, { x0: -45, x1: -35, z0: 185, z1: 255 }, { x0: 90, x1: 190, z0: -205, z1: -195 }];

// ---------------- people ----------------
const NPCS = [
  // Morgan City
  { id: 'ac_sheriff', n: 'Sheriff Aurelien Theriot', t: 'St. Mary Parish Sheriff', x: -10, z: 216, ry: Math.PI, col: 0x3a3428, hat: 0x2a2018, look: 'star', quest: true, lvl: 30,
    hello: 'Morgan City, they call it now, after the steamship man, though everybody still says Brashear. Railroad from New Orleans ends at the bay, steamers go on to Texas, and every crook between the two stops here to see what he can steal.' },
  { id: 'ac_master', n: 'Captain Lucien Breaux', t: 'Morgan Line Agent', x: 30, z: 215, ry: Math.PI, col: 0x2a3a4a, hat: 0x1a2a3a, look: 'cap', quest: true, lvl: 30,
    hello: 'Mr. Morgan owns the railroad, the wharves, the steamers and most of the people. I keep his books. Do right by the basin and I can do right by you.' },
  { id: 'ac_inn', sex: 'f', n: 'Mrs. Eulalie Boudreaux', t: 'Brashear House', x: -70, z: 214, ry: Math.PI, col: 0x6a2a3a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 30,
    hello: 'Gumbo, rice, coffee black as the bayou. Sit, sit. You look like you need it.' },
  { id: 'ac_store', n: 'Adolphe Mouton', t: 'Berwick Bay Store', x: -70, z: 226, ry: 0, col: 0x3a3a4a, hat: 0x22222a, vendor: true, quest: true, lvl: 30,
    hello: 'Lamp oil, shot, salt, hooks and line. I buy hides, moss, anything you drag out of the swamp that a man in New Orleans will pay for.' },
  { id: 'ac_smith', n: 'Narcisse Landry', t: 'Morgan City Smithy', x: -10, z: 226, ry: 0, col: 0x3a2a22, hat: null, lvl: 30, hello: 'Boat irons, cable links, chain. And your gear, if it is not too rusted. Everything rusts here.' },
  { id: 'ac_station', n: 'Prosper Guidry', t: 'Louisiana and Texas Depot', x: -70, z: 260, ry: Math.PI, col: 0x2d3e5a, hat: 0x1a2436, quest: true, lvl: 30,
    hello: 'Morgan\'s Louisiana and Texas. Back east to New Orleans, or across the bay on the boat to Texas, if you have the fare.' },
  { id: 'ac_post', sex: 'f', n: 'Mlle. Celestine Fontenot', t: 'Postmistress', x: -50, z: 214, ry: Math.PI, col: 0x3a3a4a, hat: null, look: 'bonnet', lvl: 30, talk: 'The mail comes on the train and goes out on the steamers. The box is by the hotel.' },
  { id: 'ac_priest', n: 'Father Anselme Rouquette', t: 'Sacred Heart', x: -104, z: 212, ry: Math.PI, col: 0x1e1e22, hat: 0x111114, quest: true, lvl: 30,
    hello: 'I say Mass for the living on Sunday and for the drowned every other day of the week. The swamp takes a great many men.' },
  { id: 'ac_fisher', n: 'Ovide Hebert', t: 'Catfisherman', x: 24, z: 96, ry: Math.PI / 2, col: 0x5a4a3a, hat: 0x7a6040, look: 'straw', quest: true, lvl: 30,
    hello: 'Catfish, buffalo fish, gaspergou. I run my lines all through the swamp here, when the gar and the pirates leave me any.' },
  { id: 'ac_logboss', n: 'Mr. Ephraim Kessler', t: 'Atchafalaya Cypress Company', x: 190, z: 168, ry: Math.PI, col: 0x4a3a2a, hat: 0x2a2018, look: 'bowler', quest: true, lvl: 30,
    hello: 'A cypress a thousand years old, and the pull-boat drags it out of the swamp in an afternoon. Wonderful machine. When the cable holds.' },
  { id: 'ac_traiteur', sex: 'f', n: 'Mme. Odile Champagne', t: 'Traiteuse', x: 14, z: -70, ry: Math.PI / 2, col: 0x4a3a4a, hat: null, look: 'rebozo', quest: true, lvl: 30,
    hello: 'I treat, cher. Burns, warts, the sun-stroke, the evil eye. I take no money; it does not work if I take money. Sit and tell me what is wrong with you.' },
  // Bayou Chene
  { id: 'ch_boss', n: 'Placide Verret', t: 'Chene Trading Post', x: 110, z: -207, ry: Math.PI, col: 0x5a3a2a, hat: 0x3a2a1a, look: 'straw', quest: true, lvl: 30,
    hello: 'Bayou Chene. Two hundred souls, a church, a store and more water than ground. We have fished here since before the Americans came. Lately something comes out of the woods at night.' },
  { id: 'ch_inn', sex: 'f', n: 'Mme. Azelie Larose', t: 'Larose Boarding House', x: 110, z: -193, ry: 0, col: 0x6a2a3a, hat: null, look: 'bonnet', vendor: true, lvl: 30,
    hello: 'Courtbouillon and cornbread. Eat. Nobody leaves my table hungry, not even the priest.' },
  { id: 'ch_smith', n: 'Ulysse Bergeron', t: 'Boat Wright', x: 170, z: -193, ry: 0, col: 0x3a2a22, hat: 0x2a2018, quest: true, lvl: 30, hello: 'Pirogues and skiffs, cypress all through. I can mend your gear too, and I can melt silver, if you have silver.' },
];
const TRAINERS = [{ id: 'ac_mentor', n: 'Captain Hippolyte Darby', t: 'Mentor of Every Calling', x: -40, z: 212, ry: Math.PI, col: 0x2a2a3a, hat: 0x1a1a24, lvl: 30,
  hello: 'Forty years a steamboat pilot on the Atchafalaya, and I never ran aground but twice. I\'ll teach you any Calling. The swamp will teach you the rest.' }];

// ---------------- monsters ----------------
const MOBS = {
  swampboar: { n: 'Swamp Boar', kind: 'beast', lvl: [10, 11], model: 'coyote', col: 0x3a2a22, scale: 0.8, speed: 1.0, atk: 2.1, social: 8, aggro: 9 },
  gar: { n: 'Alligator Gar', kind: 'beast', lvl: [10, 11], model: 'gator', col: 0x6a7060, scale: 0.55, speed: 1.0, atk: 2.1, social: 8, aggro: 10 },
  bayoupirate: { n: 'Bayou Pirate', kind: 'human', lvl: [11, 12], model: 'human', col: 0x3a3a44, hat: 0x2a2a2a, kerchief: 0x8a2a2a, ranged: 20, speed: 1.0, atk: 2.3, social: 14, aggro: 13 },
  drownedcutter: { n: 'Drowned Cypress Cutter', kind: 'undead', lvl: [11, 12], model: 'human', col: 0x4a5a4a, hat: 0x2a3a2a, hunch: true, speed: 0.95, atk: 2.3, social: 12, aggro: 12 },
  grunch: { n: 'Grunch', kind: 'beast', lvl: [12, 14], model: 'human', col: 0x5a4030, hat: null, hunch: true, scale: 1.15, speed: 1.1, atk: 2.4, social: 12, aggro: 13 },
  gaspard: { n: 'Capitaine Noel Gaspard', kind: 'human', lvl: [13, 13], model: 'human', col: 0x2a2a3a, hat: 0x141418, kerchief: 0xc02a2a, ranged: 24, elite: true, scale: 1.2, speed: 1.0, atk: 2.4, social: 16, aggro: 16, named: true },
  cauchemar: { n: 'La Cauchemar', kind: 'undead', lvl: [15, 15], model: 'wraith', col: 0x302838, glow: 0xa040ff, elite: true, scale: 2.4, ranged: 22, speed: 1.0, atk: 2.5, social: 20, aggro: 20, named: true, school: 'shadow' },
  // rare creatures
  mossman: { n: 'L\'Homme de Mousse', kind: 'undead', lvl: [11, 11], model: 'wraith', col: 0x8a9a7a, scale: 1.6, ranged: 22, speed: 1.05, atk: 2.4, social: 4, aggro: 12, named: true, rare: true, school: 'shadow' },
  snaggletooth: { n: 'Old Snaggletooth', kind: 'beast', lvl: [12, 12], model: 'gator', col: 0x4a5040, scale: 1.5, speed: 1.0, atk: 2.4, social: 4, aggro: 9, named: true, rare: true },
  panthere: { n: 'La Panthere Noire', kind: 'beast', lvl: [14, 14], model: 'coyote', col: 0x141414, glow: 0xffd040, scale: 1.6, speed: 1.25, atk: 2.4, social: 4, aggro: 12, named: true, rare: true },
};
const NAMED = {
  gaspard: { q: 2, ilb: 1, drops: 1, items: [
    { n: 'Gaspard\'s Red Sash', s: 'waist', cls: 'drifter', q: 2, sfx: 'sidewinder' }, { n: 'Lafitte\'s Boarding Pistol', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' },
    { n: 'Barataria Sea Coat', s: 'chest', cls: 'warden', q: 2, sfx: 'grit' }, { n: 'Pirate\'s Doubloon', s: 'trinket', cls: 'hexer', q: 2, sfx: 'prophet' }] },
  cauchemar: { q: 2, ilb: 2, drops: 2, items: [
    { n: 'Shroud of the Night-Hag', s: 'back', cls: 'hexer', q: 2, sfx: 'prophet' }, { n: 'Broom-Straw Charm', s: 'neck', cls: 'lamplighter', q: 2, sfx: 'preacher' },
    { n: 'Sleepwalker\'s Boots', s: 'feet', cls: 'drifter', q: 2, sfx: 'sidewinder' }, { n: 'Cypress-Heart Maul', s: 'weapon', cls: 'warden', q: 2, sfx: 'buffalo' },
    { n: 'Morning-Bell Rifle', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' }, { n: 'Weight of Dreams', s: 'chest', cls: 'warden', q: 2, sfx: 'bulwark' }] },
  mossman: { q: 2, ilb: 1, drops: 1, items: [
    { n: 'Mantle of Grey Moss', s: 'shoulders', cls: 'lamplighter', q: 2, sfx: 'preacher' }, { n: 'Mossy Wrappings', s: 'wrist', cls: 'drifter', q: 2, sfx: 'sidewinder' }] },
  snaggletooth: { q: 2, ilb: 1, drops: 1, items: [
    { n: 'Gar-Scale Vest', s: 'chest', cls: 'gunslinger', q: 2, sfx: 'rattler' }, { n: 'Snaggletooth Necklace', s: 'neck', cls: 'warden', q: 2, sfx: 'grit' }] },
  panthere: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'Black Panther Hide', s: 'back', cls: 'drifter', q: 2, sfx: 'hawk' }, { n: 'Eye of the Panther', s: 'trinket', cls: 'hexer', q: 2, sfx: 'prophet' }] },
};

// ---------------- quests ----------------
const at = (x, z) => ({ x, z, map: M });
const QUESTS = {
  nola_basin: { n: 'Into the Basin', giver: 'nola_police', lvl: 10, req: [], at: at(-10, 216), fin: true,
    text: 'The sheriff of St. Mary Parish has wired for help, and I have no men to spare. River pirates, drowned men, and worse, he says, all over the Atchafalaya. Take Morgan\'s railroad west to Morgan City and report to Sheriff Theriot.',
    obj: [{ k: 'talk', npc: 'ac_sheriff', n: 1, d: 'Report to Sheriff Theriot in Morgan City' }], xp: 1200, money: 300, done: '' },
  ac_boars: { n: 'Root and Ruin', giver: 'ac_store', lvl: 10, req: [], at: at(70, 190),
    text: 'Wild hogs are rooting up every garden from here to the sawmill, and one of them knocked old Mme. Daigle flat on her own porch. Kill ten. The hams are yours if you want them.',
    obj: [{ k: 'kill', mobs: ['swampboar'], n: 10, d: 'Swamp Boars' }], xp: 1600, money: 450, gear: 'wrist', done: 'Ten! The gardens thank you, and so does Mme. Daigle.' },
  ac_gar: { n: 'Gar in the Nets', giver: 'ac_fisher', lvl: 10, req: [], at: at(120, 90),
    text: 'Alligator gar, as long as a pirogue, with teeth like a saw. They tear my nets and eat my catfish off the hooks. Go into the swamp east of the levee and kill ten of them.',
    obj: [{ k: 'kill', mobs: ['gar'], n: 10, d: 'Alligator Gar' }], xp: 1600, money: 450, gear: 'chest', done: 'Ten gar! My lines might hold a fish now.' },
  ac_lines: { n: 'Trotlines', giver: 'ac_fisher', lvl: 11, req: [], at: at(120, 110),
    text: 'The high water tore my trotlines loose and the gar finished the job. They are snagged all through the cypress out there. Bring me eight, and I can mend them.',
    obj: [{ k: 'pick', item: 'trotline', n: 8, d: 'Tangled Trotlines' }], xp: 1400, money: 400, done: 'Eight. A night with the net needle and I am back in business.' },
  ac_pirates: { n: 'Bayou Pirates', giver: 'ac_sheriff', lvl: 11, req: [], at: at(-80, 90),
    text: 'Pirates hide on the chenier by the river, up the levee from town. They board the steamers at night, rob the passengers and sink the mail. Break them up: eight of them.',
    obj: [{ k: 'kill', mobs: ['bayoupirate'], n: 8, d: 'Bayou Pirates' }], xp: 1900, money: 500, gear: 'hands', done: 'Eight. The steamers will run easier. Their captain is still out there.' },
  ac_manifests: { n: 'Stolen Manifests', giver: 'ac_master', lvl: 11, req: [], at: at(-80, 90),
    text: 'The pirates know which steamers carry gold before the captains do. Somebody in this office is selling them our manifests. Take the papers off the pirates, five of them, and I will find out whose hand wrote them.',
    obj: [{ k: 'drop', mobs: ['bayoupirate'], ch: 0.6, item: 'Stolen Manifest', n: 5, d: 'Stolen Manifests' }], xp: 1800, money: 480, gear: 'legs', done: 'My own clerk\'s writing. Well. Mr. Morgan will be very disappointed in him.' },
  ac_gaspard: { n: 'The Pirate Captain', giver: 'ac_sheriff', lvl: 13, req: ['ac_pirates'], at: at(-80, 66),
    text: 'Capitaine Noel Gaspard says Jean Lafitte was his grandfather, and he acts like it. He keeps a landing on the chenier by the river with his best guns around him. Take a posse and bring him in, alive or otherwise.',
    obj: [{ k: 'kill', mobs: ['gaspard'], n: 1, d: 'Capitaine Noel Gaspard' }], xp: 2600, money: 1000, gq: 2, done: 'Gaspard! The parish owes you more than I can pay, so take this and my hand.' },
  ac_cutters: { n: 'Under the Cable', giver: 'ac_logboss', lvl: 11, req: [], at: at(200, 130),
    text: 'A pull-boat cable snapped last spring and took six men into the water with the log. We never found them. The men say they are working the run again at night, still in their boots, and now nobody will go out. Put them to rest, eight of them, so I can get my crews back.',
    obj: [{ k: 'kill', mobs: ['drownedcutter'], n: 8, d: 'Drowned Cypress Cutters laid to rest' }], xp: 2000, money: 520, gear: 'shoulders', done: 'Eight. Father Rouquette will say a Mass for them. The crews will go back out tomorrow, God help us.' },
  ac_treat: { n: 'The Traiteuse', giver: 'ac_priest', lvl: 11, req: [], at: at(14, -70), fin: true,
    text: 'There is a woman on a little chenier out by Grand Lake, Mme. Champagne. A traiteuse: she treats with prayers and herbs. The Church does not quite approve, but men come back from Bayou Chene with marks on their throats and nightmares that do not end, and she is the only one who knows what it is. Go up the levee and ask her.',
    obj: [{ k: 'talk', npc: 'ac_traiteur', n: 1, d: 'Find Mme. Champagne by Grand Lake' }], xp: 1300, money: 300, done: '' },
  ac_chene: { n: 'Up to Bayou Chene', giver: 'ac_sheriff', lvl: 12, req: [], at: at(110, -207), fin: true,
    text: 'Bayou Chene is the last parish settlement up the basin, at the end of the levee. Placide Verret at the trading post writes that something is coming out of the woods at night. Go up and see.',
    obj: [{ k: 'talk', npc: 'ch_boss', n: 1, d: 'Speak with Placide Verret at Bayou Chene' }], xp: 1500, money: 400, done: '' },
  // Bayou Chene
  ch_grunch: { n: 'The Grunch', giver: 'ch_boss', lvl: 12, req: [], at: at(80, -270),
    text: 'The old people call them the grunch: men with goat legs and goat horns that live in the deep woods and come out on moonless nights to steal. I laughed at that when I was a boy. Now they steal children\'s shoes off the porches and I do not laugh. Kill eight.',
    obj: [{ k: 'kill', mobs: ['grunch'], n: 8, d: 'Grunch' }], xp: 2000, money: 520, gear: 'head', done: 'Eight! The village will sleep a little better. A little.' },
  ch_silver: { n: 'Lafitte\'s Silver', giver: 'ch_smith', lvl: 13, req: [], at: at(-80, -190),
    text: 'The grunch have been digging up the old shell mound west of here, and what they dig up is Spanish silver: Lafitte\'s, they say. Whatever they want it for, we do not let them have it. Bring me six pieces and I will melt them into something useful.',
    obj: [{ k: 'pick', item: 'spanishsilver', n: 6, d: 'Pieces of Spanish Silver' }], xp: 1900, money: 600, done: 'Real pieces of eight. I will cast a silver cross for the chapel door. Let them try to dig that up.' },
  ch_horns: { n: 'Grunch Horn', giver: 'ac_traiteur', lvl: 13, req: [], at: at(80, -270),
    text: 'What comes into the men\'s rooms at night at Bayou Chene is the Cauchemar: a hag who sits on a sleeping man\'s chest until he cannot breathe. The grunch are her goats. For the charm that keeps her off, I need horn from them. Bring me six.',
    obj: [{ k: 'drop', mobs: ['grunch'], ch: 0.5, item: 'Grunch Horn', n: 6, d: 'Grunch Horns' }], xp: 1900, money: 600, done: 'Good. Ground horn, salt, and a broom across the door. She will not cross it.' },
  ch_cauchemar: { n: 'The Cauchemar', giver: 'ac_traiteur', lvl: 14, req: ['ch_horns'], at: at(-30, -270),
    text: 'The charm keeps her out of the houses, so now she will be hungry. She lives in the old drowned cypress north of the shell mound, where the trees are so thick it is night at noon. Bring friends, cher, and wake up before she does.',
    obj: [{ k: 'kill', mobs: ['cauchemar'], n: 1, d: 'La Cauchemar' }], xp: 3200, money: 1500, gq: 2, done: 'She is gone? Then the men of Bayou Chene can sleep. And you, cher, you can sleep too. You have earned it.' },
};
const ORDER = ['nola_basin', 'ac_boars', 'ac_gar', 'ac_lines', 'ac_treat', 'ac_pirates', 'ac_manifests', 'ac_cutters', 'ac_gaspard', 'ac_chene',
  'ch_grunch', 'ch_silver', 'ch_horns', 'ch_cauchemar'];
D.AC_QUESTS = ORDER.slice();

// ---------------- the region ----------------
const giverFaction = {}; for (const q of Object.values(QUESTS)) if (q.giver.indexOf('nola_') !== 0) giverFaction[q.giver] = 'basinfolk';
W.defineRegion({
  id: M, n: 'The Atchafalaya Basin', home: 'Morgan City', state: 'Louisiana', personage: 'lawman', lvl: [10, 15], lon: -91.21, lat: 29.7,
  sky: { hor: 0xe6e4d8, top: 0x6a90b8, sun: 0xfff0d0, k: 0.45 }, noDust: true,
  height: W.atchafalayaHeight, buildings: W.AC_BUILDINGS, streets: STREETS,
  start: { x: -70, z: 260 }, grave: { x: -100, z: 180 }, rail: { x: -70, z: 260, npc: 'ac_station' },
  labels: [['Morgan City', -40, 190], ['Atchafalaya River', rivX(0) - 4, 0], ['Berwick', -240, 230], ['Grand Lake', LAKE[0], LAKE[1]], ['The Levee', 60, 20],
    ['Pirates\' Chenier', -80, 100], ['Pull-Boat Run', 200, 120], ['Bayou Chene', 140, -230], ['Shell Mound', -80, -210], ['The Drowned Wood', -30, -300]],
  area(x, z) {
    if (Math.hypot(x + 40, z - 225) < 56) return 'Morgan City';
    if (Math.hypot(x - 140, z + 200) < 46) return 'Bayou Chene';
    if (W.AC_BRIDGEK(x, z) > 0.5) return 'Berwick Bay Bridge';
    if (Math.abs(x - rivX(z)) < 16) return 'Atchafalaya River';
    if (x < rivX(z)) return z > 120 ? 'Berwick' : 'West Atchafalaya';
    if (Math.hypot(x - LAKE[0], z - LAKE[1]) < LAKE[2]) return 'Grand Lake';
    if (Math.hypot(x - 14, z + 70) < 16) return 'Traiteuse\'s Chenier';
    if (Math.hypot(x + 80, z - 70) < 36) return 'Pirates\' Chenier';
    if (Math.hypot(x - 190, z - 160) < 60) return 'Pull-Boat Run';
    if (Math.hypot(x + 80, z + 190) < 30) return 'Shell Mound';
    if (Math.hypot(x + 30, z + 270) < 40) return 'The Drowned Wood';
    if (segD(x, z, LEVEE) < 14) return 'The Levee';
    return 'The Basin';
  },
  npcs: NPCS, trainers: TRAINERS, mobs: MOBS, named: NAMED,
  spawns: [['swampboar', 70, 190, 18, 8], ['swampboar', 110, 220, 10, 3],
    ['gar', 120, 90, 20, 8], ['gar', 150, 50, 10, 3],
    ['bayoupirate', -76, 92, 14, 8], ['bayoupirate', -90, 44, 8, 3], ['gaspard', -80, 66, 2, 1],
    ['drownedcutter', 200, 130, 16, 8], ['drownedcutter', 230, 110, 8, 3],
    ['grunch', 80, -270, 18, 8], ['grunch', 200, -280, 12, 4], ['cauchemar', -30, -280, 2, 1],
    ['mossman', 70, 0, 4, 1], ['snaggletooth', 4, -30, 4, 1], ['panthere', 220, -60, 4, 1]],
  picks: { trotline: { hint: 'A trotline snagged on a cypress knee, hooks and all. Ovide Hebert wants it.' }, spanishsilver: { hint: 'A blackened piece of eight dug out of the shell mound. Ulysse Bergeron wants it.' } },
  pickups: [['trotline', 120, 110, 26, 10, 'Tangled Trotline'], ['spanishsilver', -80, -190, 16, 8, 'Piece of Spanish Silver']],
  nodes: [['sage', 80, 120, 50, 6], ['sage', 150, -140, 40, 4], ['copper', -80, -190, 24, 3], ['silver', 220, -60, 22, 3], ['ghost', 200, 130, 20, 3], ['ghost', -30, -270, 16, 2]],
  quests: QUESTS, order: ORDER,
  explore: [['Morgan City', -40, 225, 34], ['Berwick Bay Bridge', rivX(RAIL_Z), RAIL_Z, 12], ['Pirates\' Chenier', -80, 70, 20], ['The Pull-Boat Run', 190, 150, 22], ['Grand Lake', LAKE[0] + 44, LAKE[1], 16],
    ['The Traiteuse\'s Chenier', 14, -70, 10], ['The Shell Mound', -80, -190, 18], ['Bayou Chene', 140, -200, 30], ['The Drowned Wood', -30, -270, 20]],
  mailboxes: [{ x: -56, z: 213 }, { x: 124, z: -207 }], forge: { x: 10, z: 228, n: 'Morgan City forge' },
  rails: [[M, 'nola', 10]],
  repairers: ['ac_smith', 'ch_smith'],
  svc: { ac_store: ['vendor'], ac_inn: ['vendor'], ch_inn: ['vendor'], ac_station: ['travel'], ac_post: ['bank'], ac_smith: ['vendor'], ch_smith: ['vendor'], ac_mentor: ['trainer'] },
  notes: { ac_store: 'General store: tonics, coffee, sells your junk', ac_inn: 'Hotel: food and drink', ch_inn: 'Boarding house: food and drink', ac_station: 'Rail to New Orleans', ac_post: 'Post office and mailbox',
    ac_smith: 'Repairs your gear', ch_smith: 'Repairs your gear', ac_mentor: 'Trains every Calling', ac_master: 'Quartermaster, Basin Folk goods' },
  factions: { basinfolk: { n: 'The Basin Folk', d: 'The fishermen, moss pickers, cypress cutters, traiteurs and lawmen of the Atchafalaya. Friendly or better opens the Morgan Line agent\'s goods.', qm: 'ac_master', start: 0 } },
  giverFaction,
  killRep: { swampboar: [['basinfolk', 3]], gar: [['basinfolk', 3]], bayoupirate: [['basinfolk', 5]], drownedcutter: [['basinfolk', 4]], grunch: [['basinfolk', 5]], gaspard: [['basinfolk', 120]], cauchemar: [['basinfolk', 200]],
    mossman: [['basinfolk', 40]], snaggletooth: [['basinfolk', 40]], panthere: [['basinfolk', 40]] },
  factionGoods: { basinfolk: [[4, 'back', 2, 12, 'Moss-Picker\'s Shawl', 1200], [5, 'trinket', 2, 13, 'Traiteuse\'s Gris-Gris', 1800], [6, 'weapon', 3, 15, 'Parish Lawman\'s Shotgun', 4200], [6, 'chest', 3, 15, 'Pilot\'s Oilskin Coat', 4200]] },
  questRep: { ac_gaspard: 400, ch_cauchemar: 600 },
});
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qatchafalaya', 1, 'Law in the Basin', 'Complete every quest in the Atchafalaya Basin.', 20, 1, ch => D.AC_QUESTS.every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_atchafalaya', 2, 'Cypress and Black Water', 'Visit Morgan City, the Berwick Bay Bridge, the Pirates\' Chenier, the Pull-Boat Run, Grand Lake, the Traiteuse\'s Chenier, the Shell Mound, Bayou Chene and the Drowned Wood.', 15, 9,
    ch => D.EXPLORE.filter(X => X[4] === M && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['cauchemar', 3, 'A Good Night\'s Sleep', 'Defeat La Cauchemar.', 15, 1, 'kill:cauchemar']);
  add(['rares_atchafalaya', 3, 'Swamp Legends', 'Defeat the three rare creatures of the Atchafalaya: l\'Homme de Mousse, Old Snaggletooth and la Panthere Noire.', 15, 3,
    ch => ['mossman', 'snaggletooth', 'panthere'].filter(m => ch.ach && ch.ach.c && ch.ach.c['kill:' + m]).length]);
}

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
