// SUNDOWN REACH - 0.49: Mammoth Cave, Kentucky, and the Echo Deep, the level 20 dungeon for the third zones.
// Mammoth Cave sits in the middle of the country, and every capital runs a spur line to Cave City from level 18. Up top:
// the Mammoth Cave Hotel, the guides' cabin, the cave chapel and the doctor's cottage, on the sinkhole plain above the
// Green River. Below the Historic Entrance and past the old cave tours lies the Echo Deep, for a posse of four at level
// 20: the War of 1812 saltpeter works and the sergeant who never stopped running them, the stone huts where a doctor
// once kept consumptive patients underground, Echo River and the blind thing that hunts it by sound, the Bottomless Pit
// where the Hollow Prophet preaches to his congregation, and the Bone Hall where Thunderbone, a mastodon older than any
// people on this continent, is being woken. Five bosses, named epic loot, the Deep sets (a second tier, in the slots the
// Works sets leave free), epic Plans, five quests and the deeds.
(function (root) {
'use strict';
const isNode = typeof require === 'function' && typeof module !== 'undefined';
const S = isNode ? require('./sim.js') : root.WWS;
const C = isNode ? require('./content.js') : root.WWC;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const M = 'mammoth', DG = 'echodeep';
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

// ================= Mammoth Cave: the surface =================
const riverZ = (x) => 215 + 14 * Math.sin(x / 80) + 4 * Math.sin(x / 23);
const SINKS = [[40, 68, 28, 7], [-150, 120, 22, 6], [160, -130, 24, 6], [-185, -160, 18, 5], [205, 70, 16, 5], [-40, 150, 14, 4]];   // [x, z, r, depth]
const HUB = { x0: -112, x1: 82, z0: -95, z1: 32 };
W.MC_RIVER = riverZ; W.MC_SINKS = SINKS; W.MC_WATER = 1.0; W.MC_HUB = HUB;
W.mammothHeight = function (x, z) {
  let h = 6 + 3 * noise(x / 70, z / 70) + 1.1 * noise(x / 20 + 4, z / 20);
  // the hotel grounds and the village: level
  const dx = Math.max(HUB.x0 - x, 0, x - HUB.x1), dz = Math.max(HUB.z0 - z, 0, z - HUB.z1), dh = Math.hypot(dx, dz);
  h += (6.4 - h) * ss(18, 0, dh);
  // sinkholes in the karst
  for (const s of SINKS) { const k = ss(s[2], s[2] * 0.25, Math.hypot(x - s[0], z - s[1])); if (k > 0) h = Math.max(h - s[3] * k, Math.min(h, 2 + 0.6 * noise(x / 9, z / 9))); }
  // the Green River in its valley: bluffs, then deep water
  const rd = z - riverZ(x);
  h -= 3 * ss(-70, -20, rd);
  h -= (h + 3) * ss(-16, -9, rd) * ss(30, 14, rd);
  h += 4 * ss(18, 60, rd);
  return h;
};
W.NOSWIM[M] = -1.0;

const BUILDINGS = [
  [0, -30, 30, 14, 9, 'hotel', 'Mammoth Cave Hotel', 's'],
  [40, -30, 12, 10, 6, 'frame', 'Dr. Vance\'s Cottage', 's'],
  [-48, -30, 14, 12, 7, 'church', 'Cave Chapel', 's'],
  [-40, 20, 12, 10, 5, 'smithy', 'Hotel Smithy', 'n'],
  [-10, 20, 12, 10, 6, 'store', 'Post Office and Store', 'n'],
  [-80, 16, 16, 10, 5, 'stable', 'Hotel Livery', 'n'],
  [-90, -80, 24, 10, 6, 'depot', 'Cave City Spur', 's'],
  [76, 10, 12, 9, 5, 'frame', 'Guides\' Cabin', 'w'],
  [96, 182, 10, 8, 4, 'cabin', 'Green River Ferry', 's'],
  [30, 20, 10, 8, 5, 'cabin', '', 'n'], [56, -30, 8, 8, 5, 'cabin', '', 's'],
];
W.MC_BUILDINGS = BUILDINGS;
const STREETS = [{ x0: -100, x1: 70, z0: -15, z1: -7 }, { x0: -96, x1: -84, z0: -74, z1: -15 }];
W.MC_DOOR = { x: 40, z: 54 };          // the Historic Entrance, in the north wall of the big sinkhole

const NPCS = [
  { id: 'dg_station', n: 'Mr. Lyman Proctor', t: 'Cave City Spur', x: -90, z: -72.5, ry: Math.PI, col: 0x2d3e5a, hat: 0x1a2436, look: 'cap', quest: true, lvl: 35,
    hello: 'Every line in the country sends a car down the spur now. Folks come to see the biggest cave in the world. Some of them come to go deeper than the tours. You look like the second kind.' },
  { id: 'dg_hotel', sex: 'f', n: 'Mrs. Della Gaines', t: 'Mammoth Cave Hotel', x: -6, z: -20.5, ry: Math.PI, col: 0x5a2a3a, hat: null, look: 'bonnet', vendor: true, lvl: 35,
    hello: 'Country ham, beaten biscuits and a room with a feather bed. The guests from the long tour sleep twelve hours. The ones who went past the river do not sleep at all.' },
  { id: 'dg_guide', n: 'Mr. Elias Ward', t: 'Chief Guide', x: 52, z: 60, ry: -Math.PI / 2, col: 0x3a3028, hat: 0x2a2018, look: 'straw', quest: true, lvl: 35,
    hello: 'My father guided this cave, and his father before him. We mapped every passage the tourists walk and a good many they never will. Below Echo River the cave keeps going, and lately it has started coming back up.' },
  { id: 'dg_doctor', sex: 'f', n: 'Dr. Harriet Vance', t: 'Dr. Vance\'s Cottage', x: 40, z: -22.5, ry: Math.PI, col: 0x2a2a3a, hat: null, look: 'bonnet', quest: true, lvl: 35,
    hello: 'Thirty years ago a doctor brought consumptive patients into the cave, thinking the still air would cure them. It killed them faster. I came to study what happened. The huts are still down there, and the doctor never left.' },
  { id: 'dg_parson', n: 'Reverend Josiah Coombs', t: 'Cave Chapel', x: -48, z: -21.5, ry: Math.PI, col: 0x1e1e22, hat: 0x111114, look: 'tophat', quest: true, lvl: 35,
    hello: 'Half my congregation walked into the cave in the night, singing, and never walked out. They follow a man who says something old sleeps under the Bottomless Pit, and that it will make them new when it wakes.' },
  { id: 'dg_smith', n: 'Amos Lindsey', t: 'Hotel Smithy', x: -40, z: 12.5, ry: 0, col: 0x3a2a22, hat: null, vendor: true, lvl: 35, hello: 'Horseshoes for the livery and lantern brackets for the guides. Your gear\'s been somewhere damp. Set it down.' },
  { id: 'dg_post', sex: 'f', n: 'Miss Clara Doyle', t: 'Post Office and Store', x: -10, z: 12.5, ry: 0, col: 0x4a3a4a, hat: null, look: 'bonnet', vendor: true, lvl: 35,
    hello: 'Postcards of the cave, lamp oil, candles, rope and the mail. The box is by the door. Write home before you go down.' },
];
const TRAINERS = [{ id: 'dg_mentor', n: 'Captain Wendell Hale', t: 'Mentor of Every Calling', x: 16, z: -20.5, ry: Math.PI, col: 0x2a3a2a, hat: 0x1a2418, lvl: 35,
  hello: 'I led men in the war and I have seen the inside of worse places than this cave. Whatever your Calling, I can sharpen it before you go down.' }];

// ================= the Echo Deep: the dungeon =================
// walkable rectangles [x0, z0, x1, z1]; neighbours overlap so the way through is never a seam
W.ECHO = [
  [-14, -10, 14, 14],       // the stair down from the Historic Entrance
  [-4, -46, 4, -8],         // Houchin's Narrows
  [-36, -100, 36, -42],     // the Rotunda and the saltpeter works
  [34, -78, 88, -64],       // Broadway
  [84, -120, 146, -26],     // the Stone Huts
  [108, -158, 122, -116],   // the Corkscrew
  [60, -236, 170, -154],    // the Echo River landing
  [108, -278, 122, -232],   // the river stair
  [58, -338, 102, -274],    // the Bottomless Pit, west ledge
  [58, -290, 172, -274],    // the Bottomless Pit, north ledge
  [128, -338, 172, -274],   // the Bottomless Pit, east ledge
  [150, -384, 164, -334],   // the Sleeper's Stair
  [96, -472, 220, -380],    // the Bone Hall
];
W.ROOMS[DG] = W.ECHO;
W.ECHO_START = { x: 0, z: 4 };
W.ECHO_EXIT = { x: 0, z: 9 };
W.ECHO_PIT = { x: 115, z: -314, r: 12 };           // the Bottomless Pit (no floor there)
W.ECHO_RIVER = { z: -244, x0: 40, x1: 190 };       // Echo River runs along the landing's south wall
W.ECHO_VATS = [[-26, -54], [-26, -70], [-26, -86], [26, -54], [26, -70], [26, -86]];
W.ECHO_HUTS = [[94, -44], [94, -64], [94, -96], [136, -44], [136, -64], [136, -96]];
W.ECHO_SPAWNS = [
  ['dg_saltghoul', -16, -56], ['dg_saltghoul', -11, -61], ['dg_saltghoul', 15, -57], ['dg_saltghoul', 20, -53], ['dg_militia', 0, -64], ['dg_militia', -20, -78], ['dg_militia', 20, -78],
  ['dg_pruitt', 0, -88],
  ['dg_militia', 52, -71], ['dg_saltghoul', 68, -70],
  ['dg_consumptive', 100, -50], ['dg_consumptive', 104, -56], ['dg_consumptive', 128, -52], ['dg_consumptive', 124, -58], ['dg_orderly', 104, -82], ['dg_orderly', 128, -82],
  ['dg_wren', 115, -106],
  ['dg_cavecrawler', 80, -168], ['dg_cavecrawler', 86, -174], ['dg_cavecrawler', 146, -170], ['dg_cavecrawler', 152, -176], ['dg_eyecrawler', 96, -196], ['dg_eyecrawler', 134, -196],
  ['dg_eyeless', 115, -222],
  ['dg_congregant', 70, -282], ['dg_congregant', 80, -280], ['dg_congregant', 66, -312], ['dg_congregant', 160, -282], ['dg_congregant', 150, -280], ['dg_congregant', 140, -306],
  ['dg_prophet', 150, -326],
  ['dg_direwolf', 132, -392], ['dg_direwolf', 140, -396], ['dg_direwolf', 176, -392], ['dg_direwolf', 168, -396], ['dg_direwolf', 112, -424], ['dg_direwolf', 204, -424],
  ['dg_thunderbone', 158, -446],
];
const BOSSES = ['dg_pruitt', 'dg_wren', 'dg_eyeless', 'dg_prophet', 'dg_thunderbone'];
D.ECHO_BOSSES = BOSSES;

// ---------------- monsters ----------------
Object.assign(D.MOBS, {
  dg_saltghoul: { n: 'Nitre Ghoul', kind: 'undead', lvl: [19, 19], model: 'human', col: 0x8a8070, hat: 0x3a3428, lamp: true, hunch: true, elite: true, speed: 0.85, atk: 2.4, social: 14, aggro: 12, dng: true },
  dg_militia: { n: 'Saltpeter Militiaman', kind: 'undead', lvl: [19, 19], model: 'human', col: 0x2a3a5a, hat: 0x1a1a1a, kerchief: 0xe0dcd0, elite: true, ranged: 22, speed: 0.95, atk: 2.6, social: 14, aggro: 13, dng: true },
  dg_leacher: { n: 'Vat Leacher', kind: 'undead', lvl: [19, 19], model: 'human', col: 0xa09a88, hunch: true, speed: 1.0, atk: 2.2, social: 0, aggro: 25, dng: true, noloot: true },
  dg_consumptive: { n: 'Consumptive Shade', kind: 'undead', lvl: [19, 20], model: 'wraith', col: 0xc8d0c8, elite: true, ranged: 20, speed: 0.95, atk: 2.6, social: 14, aggro: 13, school: 'shadow', dng: true },
  dg_orderly: { n: 'Hospital Orderly', kind: 'undead', lvl: [20, 20], model: 'human', col: 0xd8d4c8, hat: null, hunch: true, elite: true, speed: 1.0, atk: 2.5, social: 14, aggro: 12, dng: true },
  dg_patient: { n: 'Coughing Patient', kind: 'undead', lvl: [19, 19], model: 'wraith', col: 0xe0e4dc, speed: 0.8, atk: 2.8, social: 0, aggro: 25, dng: true, noloot: true },
  dg_cavecrawler: { n: 'Cave Crawler', kind: 'spider', lvl: [20, 20], model: 'spider', col: 0xc8bca8, scale: 1.2, elite: true, speed: 1.1, atk: 2.1, social: 14, aggro: 12, dng: true },
  dg_eyecrawler: { n: 'Eyeless Creeper', kind: 'beast', lvl: [20, 20], model: 'gator', col: 0xe0d8d0, scale: 1.4, elite: true, speed: 1.0, atk: 2.3, social: 14, aggro: 12, dng: true },
  dg_blindling: { n: 'Blindling', kind: 'beast', lvl: [19, 19], model: 'gator', col: 0xf0e8e4, scale: 0.8, speed: 1.15, atk: 1.8, social: 0, aggro: 25, dng: true, noloot: true },
  dg_congregant: { n: 'Hollow Congregant', kind: 'human', lvl: [20, 20], model: 'human', col: 0x2a2420, hat: 0x141210, kerchief: 0x6a6050, elite: true, ranged: 22, speed: 1.0, atk: 2.6, social: 14, aggro: 13, school: 'shadow', dng: true },
  dg_hollowed: { n: 'The Hollowed', kind: 'undead', lvl: [19, 19], model: 'human', col: 0x3a3430, hunch: true, speed: 1.0, atk: 2.2, social: 0, aggro: 25, dng: true, noloot: true },
  dg_direwolf: { n: 'Dire Wolf Bones', kind: 'undead', lvl: [20, 20], model: 'wolf', col: 0xd8ccb0, scale: 1.35, elite: true, speed: 1.1, atk: 2.0, social: 14, aggro: 13, dng: true },
  dg_bonepup: { n: 'Bone Whelp', kind: 'undead', lvl: [19, 19], model: 'coyote', col: 0xe0d4b8, speed: 1.2, atk: 1.8, social: 0, aggro: 25, dng: true, noloot: true },
  dg_pruitt: { n: 'Sergeant Abner Pruitt', kind: 'undead', lvl: [20, 20], model: 'human', col: 0x2a3a6a, hat: 0x101010, kerchief: 0xe0dcd0, lamp: true, elite: true, boss: true, scale: 1.9, speed: 0.9, atk: 2.6, social: 0, aggro: 18, dng: true, hpMul: 20 },
  dg_wren: { n: 'Dr. Silas Wren, the Cave Physician', kind: 'undead', lvl: [20, 20], model: 'human', col: 0x1a1a1a, hat: 0x0a0a0a, kerchief: 0xd8d0c0, elite: true, boss: true, scale: 1.7, ranged: 20, speed: 0.9, atk: 2.5, social: 0, aggro: 20, school: 'shadow', dng: true, hpMul: 20 },
  dg_eyeless: { n: 'The Eyeless', kind: 'beast', lvl: [20, 20], model: 'gator', col: 0xf4ece8, elite: true, boss: true, scale: 3.4, speed: 0.9, atk: 2.6, social: 0, aggro: 20, dng: true, hpMul: 22 },
  dg_prophet: { n: 'The Hollow Prophet', kind: 'human', lvl: [20, 20], model: 'human', col: 0x141210, hat: 0x0a0806, kerchief: 0x8a7a60, lamp: true, elite: true, boss: true, scale: 1.8, ranged: 22, speed: 0.9, atk: 2.5, social: 0, aggro: 22, school: 'shadow', dng: true, hpMul: 22 },
  dg_thunderbone: { n: 'Thunderbone, the Sleeper', kind: 'undead', lvl: [20, 20], model: 'mastodon', col: 0xd8ccb0, elite: true, boss: true, scale: 1.0, speed: 0.85, atk: 2.8, social: 0, aggro: 24, dng: true, hpMul: 32 },
});

// ---------------- the dungeon ----------------
D.DUNGEONS[DG] = { n: 'The Echo Deep', map: DG, zone: M, door: W.MC_DOOR, start: W.ECHO_START, exit: W.ECHO_EXIT, exitName: 'Cave Stair', exitTitle: 'Back up to Mammoth Cave',
  spawns: W.ECHO_SPAWNS, min: 18, lo: 19, hi: 20, last: 'dg_thunderbone',
  blurb: 'Below Echo River in Mammoth Cave, Kentucky. Five bosses: Sergeant Pruitt, Dr. Wren, the Eyeless, the Hollow Prophet and Thunderbone.' };
D.GEO[DG] = { lon: -86.1, lat: 37.18, n: 'The Echo Deep', state: 'Kentucky' };

// ---------------- named loot (epic) ----------------
const N = (n, s, cls, sfx, base) => ({ n, s, cls, q: 3, sfx, base });
const NAMED = {
  dg_pruitt: { q: 3, ilb: 4, drops: 2, items: [
    N('Pruitt\'s Militia Long Iron', 'weapon', 'gunslinger', 'rattler', 'Long Iron'), N('Saltpeter-Stained Jacket', 'chest', 'drifter', 'hawk', 'Buckskin Jacket'),
    N('Leaching-Vat Gauntlets', 'hands', 'warden', 'bulwark', 'Gauntlets'), N('Nitre Charm', 'trinket', 'hexer', 'whirlwind', 'Charm'),
    N('Sergeant\'s Gorget', 'neck', 'warden', 'buffalo', 'Medallion'), N('Powderman\'s Lantern', 'weapon', 'lamplighter', 'preacher', 'Lantern')] },
  dg_wren: { q: 3, ilb: 4, drops: 2, items: [
    N('Dr. Wren\'s Bone Saw', 'weapon', 'drifter', 'sidewinder', 'Bowie Knife'), N('Physician\'s Frock Coat', 'chest', 'lamplighter', 'prophet', 'Frock Coat'),
    N('Laudanum Vial', 'trinket', 'lamplighter', 'preacher', 'Vial of Holy Water'), N('Consumptive\'s Shroud', 'back', 'hexer', 'raven', 'Trail Cloak'),
    N('Fever-Chart Cuffs', 'wrist', 'hexer', 'whirlwind', 'Cuffs'), N('Quarantine Helm', 'head', 'warden', 'bulwark', 'Iron Helm')] },
  dg_eyeless: { q: 3, ilb: 5, drops: 2, items: [
    N('Pale Hide Chaps', 'legs', 'gunslinger', 'rattler', 'Studded Chaps'), N('Riverman\'s Breaching Gun', 'weapon', 'warden', 'buffalo', 'Breaching Gun'),
    N('Pale-Scale Mantle', 'shoulders', 'hexer', 'prophet', 'Mantle'), N('Blindfish Bone Fetish', 'weapon', 'hexer', 'whirlwind', 'Bone Fetish'),
    N('Boatman\'s Signal Lamp', 'weapon', 'lamplighter', 'preacher', 'Signal Lamp'), N('Echo-Lined Duster', 'chest', 'gunslinger', 'sidewinder', 'Duster')] },
  dg_prophet: { q: 3, ilb: 5, drops: 2, items: [
    N('The Hollow Prophet\'s Raven Staff', 'weapon', 'hexer', 'prophet', 'Raven Staff'), N('Pulpit of the Pit', 'offhand', 'lamplighter', 'preacher', 'Pocket Bible'),
    N('Sermon-Scarred Peacemaker', 'weapon', 'gunslinger', 'sidewinder', 'Peacemaker'), N('Hollow Halo', 'head', 'lamplighter', 'prophet', 'Parson\'s Hat'),
    N('Congregation Signet', 'finger', 'hexer', 'whirlwind', 'Signet Ring'), N('Abyssal Twin Blades', 'weapon', 'drifter', 'sidewinder', 'Twin Blades')] },
  dg_thunderbone: { q: 3, ilb: 6, drops: 2, items: [
    N('Tusk-Stock Scattergun', 'weapon', 'warden', 'buffalo', 'Scattergun'), N('Mastodon-Ivory Peacemaker', 'weapon', 'gunslinger', 'rattler', 'Peacemaker'),
    N('Lantern of the Long Sleep', 'weapon', 'lamplighter', 'prophet', 'Lantern'), N('Effigy of the First Beast', 'weapon', 'hexer', 'prophet', 'Hex Doll'),
    N('Tusk-Hafted Tomahawk', 'weapon', 'drifter', 'sidewinder', 'Tomahawk'), N('Sleeper\'s Bone Crown', 'head', 'warden', 'bulwark', 'Iron Helm'),
    N('Ivory Plate Pauldrons', 'shoulders', 'warden', 'bulwark', 'Iron Pauldrons'), N('Heart of the Deep', 'trinket', 'gunslinger', 'rattler', 'Charm')] },
};
if (D.NAMED) Object.assign(D.NAMED, NAMED);

// ---------------- the Deep sets: a second tier, in the slots the Works sets leave free ----------------
const DEEP_SETS = {
  dg_deepwarden: { n: 'Deepwarden\'s Iron', cls: 'warden', pieces: [['hands', 'Deepwarden\'s Gauntlets'], ['waist', 'Deepwarden\'s Girdle'], ['feet', 'Deepwarden\'s Sabatons'], ['wrist', 'Deepwarden\'s Vambraces']], sfx: 'bulwark' },
  dg_echorider: { n: 'Echo Rider\'s Rig', cls: 'gunslinger', pieces: [['hands', 'Echo Rider\'s Gloves'], ['waist', 'Echo Rider\'s Gun Belt'], ['feet', 'Echo Rider\'s Spurred Boots'], ['wrist', 'Echo Rider\'s Bracers']], sfx: 'rattler' },
  dg_longdark: { n: 'Long Dark Vigil', cls: 'lamplighter', pieces: [['hands', 'Long Dark Wraps'], ['waist', 'Long Dark Sash'], ['feet', 'Long Dark Shoes'], ['wrist', 'Long Dark Cuffs']], sfx: 'preacher' },
  dg_boneoracle: { n: 'Bone Oracle\'s Regalia', cls: 'hexer', pieces: [['hands', 'Bone Oracle\'s Wraps'], ['waist', 'Bone Oracle\'s Cord'], ['feet', 'Bone Oracle\'s Slippers'], ['wrist', 'Bone Oracle\'s Cuffs']], sfx: 'whirlwind' },
  dg_blindwalker: { n: 'Blindwalker\'s Leathers', cls: 'drifter', pieces: [['hands', 'Blindwalker\'s Gloves'], ['waist', 'Blindwalker\'s Belt'], ['feet', 'Blindwalker\'s Boots'], ['wrist', 'Blindwalker\'s Bracers']], sfx: 'hawk' },
};
if (D.SETS) Object.assign(D.SETS, DEEP_SETS);
D.DEEP_SET_BY_CLS = {}; for (const k in DEEP_SETS) D.DEEP_SET_BY_CLS[DEEP_SETS[k].cls] = k;
D.deepSetItem = function (setId, i, uid) {
  const Sx = DEEP_SETS[setId], [slot, name] = Sx.pieces[i];
  const it = D.makeItem(D.rng(hash(name)), 20, 3, slot, Sx.cls, uid, { name, ilb: 5, bind: 'bop', sfx: Sx.sfx, at: D.CLASS_ARMOR[Sx.cls] });
  it.set = setId; it.named = 1; return it;
};
D.PLAN_CH_DEEP = { boss: 0.15, last: 0.3, elite: 0.015 };

// set pieces and epic Plans from the Echo Deep; with two or more riders they go to Need or Greed, like the rest
function canNeed(it, e) { if (it.k === 'plan') { const R = D.RECIPES && D.RECIPES[it.id]; return !!(R && e.ch.prof && Object.prototype.hasOwnProperty.call(e.ch.prof, R.p)); } return !D.cantUse(it, e.cls, 99); }
function startRoll(w, m, it, riders) {
  w.rolls = w.rolls || new Map(); w.rollSeq = (w.rollSeq || 0) + 1;
  const o = Object.assign({}, it); delete o.lid;
  const R = { id: w.rollSeq, it: o, who: riders.map(e => e.id), names: {}, picks: {}, end: w.t + (D.ROLL_TIME || 30), map: m.map, inst: m.inst, from: m.name };
  for (const e of riders) R.names[e.id] = e.name;
  w.rolls.set(R.id, R);
  for (const e of riders) w.ev({ e: 'roll', to: e.id, rid: R.id, it: o, end: D.ROLL_TIME || 30, need: canNeed(o, e) ? 1 : 0, from: m.name });
}
World.lootHooks = World.lootHooks || [];
World.lootHooks.push(function (w, m, L, rr, real) {
  if (m.map !== DG || !real || !real.length) return;
  const extra = [], boss = BOSSES.includes(m.ty);
  if (boss && (m.ty === 'dg_thunderbone' || rr() < 0.5)) {
    const e = rr() < 0.75 ? real[Math.floor(rr() * real.length)] : null;
    const setId = e ? D.DEEP_SET_BY_CLS[e.cls] : Object.keys(DEEP_SETS)[Math.floor(rr() * 5)];
    extra.push(D.deepSetItem(setId, Math.floor(rr() * 4)));
  }
  const plans = D.EPIC_PLANS ? D.EPIC_PLANS() : [];
  const ch = m.ty === 'dg_thunderbone' ? D.PLAN_CH_DEEP.last : boss ? D.PLAN_CH_DEEP.boss : m.def.elite ? D.PLAN_CH_DEEP.elite : 0;
  if (plans.length && ch && rr() < ch && D.planItem) extra.push(D.planItem(plans[Math.floor(rr() * plans.length)]));
  for (const it of extra) { if (real.length >= 2) startRoll(w, m, it, real); else L.add(it); }
});

// ---------------- quests ----------------
const atDoor = { x: W.MC_DOOR.x, z: W.MC_DOOR.z, map: M };
const at = (x, z) => ({ x, z, map: M });
const CAPS = [['phoenix', 'phx_station', 'Phoenix'], ['nyc', 'nyc_station', 'New York'], ['nola', 'nola_station', 'New Orleans'], ['chicago', 'chi_station', 'Chicago'], ['minneapolis', 'mpls_station', 'Minneapolis'], ['savannah', 'sav_station', 'Savannah']];
const QUESTS = {};
D.ECHO_CALLS = [];
for (const [cap, st] of CAPS) {
  const id = 'dg_call_' + cap; D.ECHO_CALLS.push(id);
  QUESTS[id] = { n: 'The Long Tour', giver: st, lvl: 18, req: [], at: at(52, 60), fin: true, call: true,
    text: 'A wire came down the line from Mammoth Cave, Kentucky, addressed to anybody with a posse and the nerve. The guides say something is climbing up from below Echo River, a whole congregation went down singing and never came back, and the old saltpeter works are running again with nobody alive to run them. The spur to Cave City runs from this station. Ask for Mr. Elias Ward, the chief guide.',
    obj: [{ k: 'talk', npc: 'dg_guide', n: 1, d: 'Speak with Elias Ward at the Historic Entrance' }], xp: 3000, money: 800, done: '' };
}
Object.assign(QUESTS, {
  dg_saltpeter: { n: 'The Saltpeter Works', giver: 'dg_guide', lvl: 19, req: [], at: atDoor,
    text: 'In the war of eighteen twelve this cave made the saltpeter for the country\'s gunpowder. Men leached the dirt in wooden vats in the Rotunda, and a sergeant named Pruitt drove them hard. The works shut down sixty years ago. Last week my tour heard the pumps running, and a voice calling the roll. Take a posse down and put the sergeant out of the powder business.',
    obj: [{ k: 'kill', mobs: ['dg_pruitt'], n: 1, d: 'Sergeant Abner Pruitt' }], xp: 11000, money: 3200, gear: null, gq: 3,
    done: 'The pumps went quiet an hour ago. My father always said that old sergeant would outlast us all. Seems he very nearly did.' },
  dg_huts: { n: 'The Stone Huts', giver: 'dg_doctor', lvl: 19, req: [], at: atDoor,
    text: 'In eighteen forty-two Dr. Silas Wren put fifteen consumptive patients in stone huts deep in the cave and promised them the cave air would heal their lungs. It did not. His notes say he would not leave them, even at the end. Something in a doctor\'s coat still makes rounds down there, and he is making new patients of anyone he finds. End his practice, please.',
    obj: [{ k: 'kill', mobs: ['dg_wren'], n: 1, d: 'Dr. Silas Wren' }, { k: 'kill', mobs: ['dg_orderly', 'dg_consumptive'], n: 6, d: 'His orderlies and patients put to rest' }], xp: 12000, money: 3400, gear: null, gq: 3,
    done: 'Then they can rest, all of them. I will write it up for the medical journal, and leave out the part they would never print.' },
  dg_echo: { n: 'What Hunts in Echo River', giver: 'dg_guide', lvl: 19, req: ['dg_saltpeter'], at: atDoor,
    text: 'Echo River is where the long tour turns back. The fish in it have no eyes, and neither does the thing that has started taking my boatmen. It hunts by sound. Every word you say down there comes back twice, so it always knows where you are. Cross the landing and kill it before it learns the way up the Corkscrew.',
    obj: [{ k: 'kill', mobs: ['dg_eyeless'], n: 1, d: 'The Eyeless' }], xp: 13000, money: 3600, gear: 'feet', gq: 3,
    done: 'I will take a boat across tomorrow myself. First time in a month a guide can say that.' },
  dg_prophet: { n: 'The Congregation Below', giver: 'dg_parson', lvl: 20, req: [], at: atDoor,
    text: 'The man they follow calls himself the Hollow Prophet. He preaches at the edge of the Bottomless Pit, and he tells my people that what sleeps under it will make them new when it wakes. Whatever they are now, they are not new. Go down past Echo River and silence him. If any of my flock are left, send them home.',
    obj: [{ k: 'kill', mobs: ['dg_prophet'], n: 1, d: 'The Hollow Prophet' }, { k: 'kill', mobs: ['dg_congregant'], n: 6, d: 'Hollow Congregants' }], xp: 14000, money: 4000, gear: null, gq: 3,
    done: 'I prayed you would come back. I will ring the chapel bell for the ones who will not.' },
  dg_sleeper: { n: 'Let It Sleep', giver: 'dg_parson', lvl: 20, req: ['dg_prophet'], at: atDoor,
    text: 'The prophet is dead, but the singing has not stopped. Elias says the Bone Hall below the Pit is full of bones older than the Flood, and the biggest of them have started to move. A mastodon, he says, the size of a church. It slept under Kentucky since before there were people to bury it. Put it back to sleep, and this time for good.',
    obj: [{ k: 'kill', mobs: ['dg_thunderbone'], n: 1, d: 'Thunderbone, the Sleeper' }], xp: 16000, money: 5000, gear: 'legs', gq: 3,
    done: 'The singing stopped at noon. The whole hotel heard the floor settle like a sigh. I think it is asleep now. I think we all will be, tonight.' },
});
const ORDER = D.ECHO_CALLS.concat(['dg_saltpeter', 'dg_huts', 'dg_echo', 'dg_prophet', 'dg_sleeper']);
D.ECHO_QUESTS = ['dg_saltpeter', 'dg_huts', 'dg_echo', 'dg_prophet', 'dg_sleeper'];
// a rider takes the Long Tour from one capital only
if (D.Q && D.Q.canTake) {
  const base = D.Q.canTake;
  D.Q.canTake = (ch, id) => { if (D.ECHO_CALLS.includes(id) && D.ECHO_CALLS.some(c => ch.qdone[c] || ch.quests[c])) return false; return base(ch, id); };
}

// ================= the surface region =================
W.defineRegion({
  id: M, n: 'Mammoth Cave', home: 'Mammoth Cave Hotel', state: 'Kentucky', personage: null, lvl: [18, 20], lon: -86.1, lat: 37.19,
  sky: { hor: 0xdfe4dc, top: 0x5a88b8, sun: 0xfff0d8, k: 0.35 },
  height: W.mammothHeight, buildings: BUILDINGS, streets: STREETS,
  start: { x: -90, z: -64 }, grave: { x: -60, z: -110 }, rail: { x: -90, z: -64, npc: 'dg_station' },
  labels: [['Mammoth Cave Hotel', 0, -48], ['Cave City Spur', -90, -98], ['The Historic Entrance', 40, 40], ['Green River', 0, 228], ['Sinkhole Plain', -150, 95], ['Green River Ferry', 96, 165]],
  area(x, z) {
    if (x > HUB.x0 - 6 && x < HUB.x1 + 6 && z > HUB.z0 - 6 && z < HUB.z1 + 6) return 'Mammoth Cave Hotel';
    if (Math.hypot(x - SINKS[0][0], z - SINKS[0][1]) < SINKS[0][2] + 4) return 'The Historic Entrance';
    const rd = z - riverZ(x); if (rd > -12) return 'Green River'; if (rd > -40) return 'The River Bluffs';
    if (SINKS.some(s => Math.hypot(x - s[0], z - s[1]) < s[2])) return 'A Sinkhole';
    return z > 60 ? 'Sinkhole Plain' : 'The Kentucky Woods';
  },
  npcs: NPCS, trainers: TRAINERS, mobs: {},
  quests: QUESTS, order: ORDER,
  explore: [['Mammoth Cave Hotel', 0, -20, 26], ['The Historic Entrance', 40, 62, 14], ['Green River Ferry', 96, 190, 16], ['Sinkhole Plain', -150, 120, 22]],
  mailboxes: [{ x: -18, z: 12 }], forge: { x: -25, z: 8, n: 'Hotel forge' },
  rails: CAPS.map(c => [M, c[0], 18]),
  repairers: ['dg_smith'],
  svc: { dg_hotel: ['vendor'], dg_station: ['travel'], dg_post: ['bank', 'vendor'], dg_smith: ['vendor'], dg_mentor: ['trainer'] },
  notes: { dg_hotel: 'Hotel: food and drink', dg_station: 'Spur line to every capital', dg_post: 'Post office, store and mailbox', dg_smith: 'Repairs your gear', dg_mentor: 'Trains every Calling',
    dg_guide: 'Chief guide: the way into the Echo Deep' },
});

// ================= boss fights =================
function say(w, e, txt) { w.ev({ e: 'say', s: e.id, n: e.name, txt, map: e.map, inst: e.inst, x: e.x, z: e.z }); }
function adds(w, e, ty, n, rad) {
  const pl = C.partyIn(w, e), out = [];
  for (let i = 0; i < n; i++) {
    const a = i * (6.28 / n) + w.rand(); let x = e.x + Math.cos(a) * rad, z = e.z + Math.sin(a) * rad;
    if (!W.inRooms(e.map, x, z, 0.8)) { x = e.x; z = e.z; }
    const m = w.spawnMob(ty, e.map, e.inst, x, z);
    const t = pl[i % Math.max(1, pl.length)]; if (t) { m.threat.set(t.id, 5); m.inCombat = true; m.tag = e.tag; }
    m.summoner = e.id; out.push(m);
  }
  return out;
}
// a telegraphed blast at (x, z): a warning ring, then damage to every rider still inside
function blast(w, e, x, z, r, delay, frac) {
  const map = e.map, inst = e.inst;
  w.ev({ e: 'tg', x, z, r, dur: delay, map, inst });
  C.later(w, delay, () => {
    if (!w.ents.has(e.id) || e.dead) return;
    w.ev({ e: 'boom', x, y: 0, z, r, map, inst });
    for (const o of w.ents.values()) if (o.kind === 'player' && !o.dead && o.map === map && o.inst === inst && Math.hypot(o.x - x, o.z - z) < r) w.damage(e, o, o.mhp * frac, 'shadow', 'blast');
  });
}
const pickOne = (w, e, r, notTank) => { let pl = C.partyIn(w, e, r); if (notTank && pl.length > 1) { const tk = e.threat && [...e.threat.entries()].sort((a, b) => b[1] - a[1])[0]; if (tk) pl = pl.filter(p => p.id !== tk[0]); } return pl[Math.floor(w.rand() * pl.length)]; };
const msg = (w, e, txt) => w.ev({ e: 'msg', txt, k: 'err', map: e.map, inst: e.inst });
World.bossHooks.push(function (w, e, tgt, dt) {
  if (!e.def.boss || e.map !== DG) return false;
  const hpF = e.hp / e.mhp;
  if (e.ty === 'dg_pruitt') {
    // a keg of powder rolled under a rider
    if ((e.kegT = (e.kegT === undefined ? 5 : e.kegT) - dt) <= 0) {
      e.kegT = e.enrage ? 6 : 9; const v = pickOne(w, e, 45);
      if (v) { say(w, e, 'Powder! Stand clear or stand fast!'); blast(w, e, v.x, v.z, 5, 2.2, 0.32); }
    }
    // at half health he opens the vats: leachers climb out and he works faster
    if (!e.vats && hpF < 0.5) { e.vats = true; e.enrage = true; say(w, e, 'Every man to the vats! The army needs its powder!'); msg(w, e, 'Sergeant Pruitt opens the leaching vats.'); adds(w, e, 'dg_leacher', 3, 9); }
  } else if (e.ty === 'dg_wren') {
    // cave fever on every rider at once: a long shadow burn
    if ((e.feverT = (e.feverT === undefined ? 6 : e.feverT) - dt) <= 0) {
      e.feverT = 14; say(w, e, 'Breathe deep. The cave air will do you good.');
      for (const v of C.partyIn(w, e, 50)) { v.auras = v.auras.filter(a => a.id !== 'cavefever'); v.auras.push({ id: 'cavefever', name: 'Cave Fever', kind: 'dot', t: 8, dur: 8, v: 5 + e.lvl, every: 2, next: 2, ab: 'cavefever', src: e.id, school: 'shadow' }); }
    }
    // quarantine: the ground round him, then step out
    if ((e.quarT = (e.quarT === undefined ? 10 : e.quarT) - dt) <= 0) { e.quarT = 15; say(w, e, 'Quarantine! Nobody leaves my ward.'); blast(w, e, e.x, e.z, 8, 2.4, 0.4); }
    // patients shuffle in and he feeds on their last breath while they live
    if ((e.wardT = (e.wardT === undefined ? 12 : e.wardT) - dt) <= 0) { e.wardT = 22; say(w, e, 'Nurse! Bring the next patients.'); adds(w, e, 'dg_patient', 2, 9); }
    if ((e.feedT = (e.feedT || 2) - dt) <= 0) {
      e.feedT = 2;
      for (const m of w.ents.values()) if (m.kind === 'mob' && !m.dead && m.ty === 'dg_patient' && m.summoner === e.id && m.inst === e.inst) { w.heal(m, e, e.mhp * 0.02, 'feed', true); w.ev({ e: 'fire', s: m.id, t: e.id, ab: 'feed', map: m.map, inst: m.inst, x: m.x, z: m.z }); }
    }
  } else if (e.ty === 'dg_eyeless') {
    // it hears you: a ring under a rider, and the echo of it a moment later
    if ((e.echoT = (e.echoT === undefined ? 5 : e.echoT) - dt) <= 0) {
      e.echoT = 8; const v = pickOne(w, e, 50);
      if (v) { const x = v.x, z = v.z; blast(w, e, x, z, 5, 2.0, 0.3); C.later(w, 2.6, () => { if (!e.dead) blast(w, e, x, z, 7, 1.6, 0.25); }); }
    }
    // twice it calls its young out of the river
    for (const [k, atF] of [['call1', 0.6], ['call2', 0.3]]) if (!e[k] && hpF < atF) { e[k] = true; msg(w, e, 'The Eyeless thrashes, and blindlings swarm out of Echo River.'); adds(w, e, 'dg_blindling', 3, 9); }
  } else if (e.ty === 'dg_prophet') {
    // look into the Pit: a rider who isn't holding him stands frozen
    if ((e.pitT = (e.pitT === undefined ? 7 : e.pitT) - dt) <= 0) {
      e.pitT = 11; const v = pickOne(w, e, 45, true);
      if (v) { v.auras = v.auras.filter(a => a.id !== 'pitgaze'); v.auras.push({ id: 'pitgaze', name: 'Looking into the Pit', kind: 'stun', t: 3, dur: 3, src: e.id }); if (v.cast) w.interruptCast(v); w.msg(v.id, 'The Hollow Prophet makes you look into the Pit!', 'err'); say(w, e, 'Look down, child. See how deep it goes.'); }
    }
    // the hollow sermon: rings under every rider
    if ((e.sermT = (e.sermT === undefined ? 10 : e.sermT) - dt) <= 0) { e.sermT = e.enrage ? 9 : 13; say(w, e, 'The Sleeper hears us. Sing, my people!'); for (const v of C.partyIn(w, e, 50)) blast(w, e, v.x, v.z, 4.5, 2.4, 0.28); }
    for (const [k, atF] of [['flock1', 0.66], ['flock2', 0.33]]) if (!e[k] && hpF < atF) { e[k] = true; if (k === 'flock2') e.enrage = true; msg(w, e, 'The congregation climbs up out of the Pit.'); adds(w, e, 'dg_hollowed', 3, 9); }
  } else if (e.ty === 'dg_thunderbone') {
    // the stomp: a wide ring round its feet; run out
    if ((e.stompT = (e.stompT === undefined ? 6 : e.stompT) - dt) <= 0) { e.stompT = e.enrage ? 6 : 9; msg(w, e, 'Thunderbone rears up. Get clear of its feet!'); blast(w, e, e.x, e.z, 11, 2.4, 0.45); }
    // a tusk swing toward a rider at range
    if ((e.tuskT = (e.tuskT === undefined ? 4 : e.tuskT) - dt) <= 0) { e.tuskT = 7; const v = pickOne(w, e, 50, true); if (v) blast(w, e, v.x, v.z, 5, 1.8, 0.3); }
    if (!e.bones && hpF < 0.5) { e.bones = true; msg(w, e, 'The bones of the Hall pull themselves together and come for you.'); adds(w, e, 'dg_bonepup', 4, 10); }
    if (!e.enrage && hpF < 0.25) { e.enrage = true; msg(w, e, 'Thunderbone is fully awake.'); }
  }
  return false; // default attacks still run
});
World.killHooks.push(function (w, m) {
  if (m.map !== DG) return;
  const clear = (ty) => { for (const e of w.ents.values()) if (e.inst === m.inst && e.kind === 'mob' && !e.dead && e.ty === ty) e.hp = 0; };
  const tell = (txt) => w.ev({ e: 'msg', txt, k: 'quest', map: m.map, inst: m.inst });
  if (m.ty === 'dg_pruitt') { tell('Sergeant Pruitt calls the roll one last time and falls silent. The pumps stop.'); clear('dg_leacher'); }
  if (m.ty === 'dg_wren') { tell('Dr. Wren closes his casebook. His patients lie down in the huts and are still.'); clear('dg_patient'); }
  if (m.ty === 'dg_eyeless') { tell('The Eyeless sinks into Echo River. The echoes die away.'); clear('dg_blindling'); }
  if (m.ty === 'dg_prophet') { tell('The Hollow Prophet topples into the Bottomless Pit. Far below, something stirs.'); clear('dg_hollowed'); }
  if (m.ty === 'dg_thunderbone') { tell('Thunderbone kneels, and the Bone Hall goes still. The Sleeper sleeps again.'); clear('dg_bonepup'); }
});

// ================= deeds =================
if (D.EXPLORE) D.EXPLORE.push(['The Echo Deep', 0, 0, 0, DG]);
if (D.ACH_BY) {
  const add = (a) => { if (D.ACH_BY[a[0]]) return; const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['dg_pruitt', 4, 'Powder Dry', 'Kill Sergeant Abner Pruitt in the Echo Deep.', 15, 1, 'kill:dg_pruitt']);
  add(['dg_wren', 4, 'Malpractice', 'Kill Dr. Silas Wren in the Echo Deep.', 15, 1, 'kill:dg_wren']);
  add(['dg_eyeless', 4, 'Silent River', 'Kill the Eyeless in the Echo Deep.', 15, 1, 'kill:dg_eyeless']);
  add(['dg_prophet', 4, 'The Sermon Ends', 'Kill the Hollow Prophet in the Echo Deep.', 15, 1, 'kill:dg_prophet']);
  add(['dg_thunderbone', 4, 'Let It Sleep', 'Kill Thunderbone, the Sleeper, in the Echo Deep.', 25, 1, 'kill:dg_thunderbone']);
  add(['dg_clear', 4, 'Down to the Bones', 'Kill all five bosses of the Echo Deep.', 30, 5, ch => BOSSES.filter(b => ch.ach && ch.ach.c && ch.ach.c['kill:' + b]).length]);
  add(['dg_quests', 1, 'The Long Tour', 'Complete every Echo Deep quest.', 20, 1, ch => D.ECHO_QUESTS.every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['dg_set', 4, 'Dressed for the Dark', 'Wear four pieces of a Deep set.', 20, 1, ch => { const n = D.setCounts ? D.setCounts(ch.eq || {}) : {}; return Object.keys(DEEP_SETS).some(k => n[k] >= 4) ? 1 : 0; }]);
}

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
