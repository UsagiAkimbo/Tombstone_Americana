// SUNDOWN REACH - 0.45: the Sea Islands, the Administrator's third zone (levels 15 to 20), a day down the inland passage
// by steamer from Savannah. A chain of barrier islands: ocean beach and dunes on the east, live oaks and palmetto in the
// middle, salt marsh to the west you can wade at low water, and the sounds between the islands too deep to cross except
// on the low-tide sandbars. Hog Hammock on Sapelo Island, where the island families farm their own land (levels 15 to
// 17); Blackbeard Island and the wreckers on Sapelo's beach; St. Simons Island with its lighthouse, the timber mills and
// the ruins of Fort Frederica, where the Highlanders who fell at Bloody Marsh still stand guard (levels 17 to 20); Bloody
// Marsh itself, contested ground; and Cumberland Island, where the Great Storm sleeps in the ruins of Dungeness (the world
// boss).
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const M = 'seaislands';

// ---------------- the ground ----------------
const shoreX = (z) => 205 + 18 * Math.sin(z / 85) + 6 * Math.sin(z / 31);
const marshX = (z) => -150 + 22 * Math.sin(z / 70);
const SOUNDS = [[-90, 16, 0, 'Doboy Sound'], [150, 16, -30, 'St. Andrew Sound']];   // [z, half width, the sandbar's x, name]
const BLOODY = [-120, 40, 36];
W.SI_SHORE = shoreX; W.SI_MARSH = marshX; W.SI_SOUNDS = SOUNDS; W.SI_BLOODY = BLOODY;
W.SI_WATER = 0.6;
W.SI_BARK = (x, z) => { let k = 0; for (const s of SOUNDS) k = Math.max(k, ss(12, 8, Math.abs(x - s[2])) * ss(s[1] + 12, s[1], Math.abs(z - s[0]))); return k; };
W.SI_MARSHK = (x, z) => ss(marshX(z) + 10, marshX(z) - 10, x + noise(x / 20, z / 20) * 8);
const HUBS = [[-25, -200, 50, 2.2], [90, 90, 46, 2.2], [40, 205, 22, 2.1], [168, -150, 18, 2.4], [-110, -30, 30, 2.1], [-60, -50, 18, 2.2], [182, 104, 18, 2.4], [60, 255, 34, 2.1]];
W.seaislandsHeight = function (x, z) {
  let h = 2.0 + 0.35 * noise(x / 40, z / 40) + 0.12 * noise(x / 9 + 2, z / 9);
  // dunes behind the beach, then the beach and the ocean
  const db = shoreX(z) - x; h += 2.4 * ss(36, 22, db) * ss(6, 14, db) * (0.7 + 0.3 * noise(x / 12, z / 12));
  h += (0.9 - h) * ss(10, 4, db); h -= (h + 4.5) * ss(2, -10, db);
  for (const t of HUBS) h += (t[3] - h) * ss(t[2], t[2] * 0.6, Math.hypot(x - t[0], z - t[1]));
  // the salt marsh: a foot of water over mud
  const mk = W.SI_MARSHK(x, z); h += (0.3 + 0.12 * noise(x / 15, z / 15) - h) * mk;
  // the sounds between the islands: deep, but for one sandbar each at low water
  for (const s of SOUNDS) h -= (h + 4.5) * ss(s[1] + 8, s[1], Math.abs(z - s[0] + noise(x / 30, 3) * 4)) * (1 - ss(12, 8, Math.abs(x - s[2])));
  return h;
};
W.NOSWIM[M] = -2.0;
(W.CONTESTED = W.CONTESTED || {})[M] = [{ n: 'Bloody Marsh', x: BLOODY[0], z: BLOODY[1], r: BLOODY[2] }];

// ---------------- the settlements ----------------
const SAPELO = [
  [-45, -216, 16, 12, 7, 'store', 'Hog Hammock Store', 's'],
  [-5, -216, 16, 12, 7, 'church', 'First African Baptist Church', 's'],
  [-45, -184, 14, 12, 6, 'cabin', 'Praise House', 'n'],
  [-5, -184, 14, 12, 6, 'smithy', 'Island Smithy', 'n'],
  [-110, -205, 14, 10, 5, 'shed', 'Steamboat Landing', 'e'],
  [-80, -168, 10, 8, 5, 'cabin', 'Root Doctor\'s Cabin', 's'],
  [-95, -245, 30, 20, 6, 'ruin', 'South End House Ruins', 's'],
  [168, -150, 12, 10, 6, 'cabin', 'Keeper\'s House', 'w'],
  [125, -290, 12, 10, 4, 'ruin', 'Pirates\' Camp', 's'],
  [25, -230, 10, 8, 5, 'cabin', '', 's'], [-70, -225, 10, 8, 5, 'cabin', '', 's'], [20, -172, 10, 8, 5, 'cabin', '', 'n'],
];
const SIMONS = [
  [70, 74, 18, 12, 8, 'hotel', 'Ocean House', 's'],
  [110, 74, 16, 12, 7, 'frame', 'Pilots\' House', 's'],
  [70, 106, 14, 12, 6, 'smithy', 'St. Simons Smithy', 'n'],
  [110, 106, 16, 12, 7, 'store', 'Mill Company Store', 'n'],
  [178, 100, 12, 10, 6, 'cabin', 'Lighthouse Keeper\'s Dwelling', 'w'],
  [10, 108, 24, 14, 8, 'sawmill', 'Dodge\'s Timber Mill', 's'],
  [-60, -50, 12, 16, 9, 'church', 'Christ Church, Frederica', 'e'],
  [-110, -30, 24, 20, 5, 'ruin', 'Fort Frederica', 'e'],
];
const CUMBERLAND = [[60, 250, 32, 24, 9, 'ruin', 'Dungeness', 's'], [40, 196, 10, 8, 5, 'cabin', 'Signal Station', 's']];
W.SI_BUILDINGS = SAPELO.concat(SIMONS, CUMBERLAND);
const STREETS = [{ x0: -60, x1: 15, z0: -204, z1: -196 }, { x0: 55, x1: 125, z0: 86, z1: 94 }];
W.SI_LIGHTS = [[188, -140], [192, 118]];

// ---------------- people ----------------
const NPCS = [
  // Hog Hammock, Sapelo
  { id: 'si_elder', sex: 'f', n: 'Mother Hagar Bailey', t: 'Hog Hammock', x: -5, z: -207.5, ry: Math.PI, col: 0x3a2a4a, hat: null, look: 'bonnet', quest: true, lvl: 35,
    hello: 'Our people bought this land with our own money after the war, every acre, and we farm it and fish it and nobody tells us how. Sit down, child. You came a long way.' },
  { id: 'si_store', n: 'Mr. Cuffee Walker', t: 'Hog Hammock Store', x: -45, z: -207.5, ry: Math.PI, col: 0x3a3a4a, hat: 0x7a6040, look: 'straw', vendor: true, quest: true, lvl: 35,
    hello: 'Salt, meal, shot, hooks and twine. The steamer brings what we can\'t grow or catch, and I buy what the steamer will take back.' },
  { id: 'si_post', sex: 'f', n: 'Miss Phoebe Grovner', t: 'Post and Praise House', x: -45, z: -192.5, ry: 0, col: 0x4a3a4a, hat: null, look: 'bonnet', lvl: 35, talk: 'The mail comes on the steamer with everything else. The box is by the store.' },
  { id: 'si_smith', n: 'Joshua Hall', t: 'Island Smithy', x: -5, z: -192.5, ry: 0, col: 0x3a2a22, hat: null, vendor: true, lvl: 35, hello: 'Plow points, boat irons, oyster knives. Your gear too. Hand it here.' },
  { id: 'si_station', n: 'Captain Ezra Manigault', t: 'Steamer Lizzie Baker', x: -101.5, z: -205, ry: Math.PI / 2, col: 0x2d3e5a, hat: 0x1a2436, look: 'cap', quest: true, lvl: 35,
    hello: 'The Lizzie Baker runs the inside passage, Savannah to Brunswick and back, and stops wherever there\'s a landing and a fare.' },
  { id: 'si_rootdoc', n: 'Dr. Ishmael Grant', t: 'Root Doctor', x: -80, z: -161.5, ry: Math.PI, col: 0x2a2a2a, hat: 0x1a1a1a, look: 'tophat', quest: true, lvl: 35,
    hello: 'People come to me for what the doctors in Savannah can\'t fix: a fix put on them, a haint at the window, a hag riding them at night. Paint your door haint-blue and keep a broom across it. Then come talk to me.' },
  { id: 'si_keeper', n: 'Keeper Amos Mallory', t: 'Sapelo Light', x: 159.5, z: -150, ry: -Math.PI / 2, col: 0x22304a, hat: 0x141a2a, look: 'cap', quest: true, lvl: 35,
    hello: 'The light has to burn every night from dusk to dawn, and every night lately somebody on the beach is lighting a false one.' },
  // St. Simons
  { id: 'sm_inn', sex: 'f', n: 'Mrs. Lavinia Couper', t: 'Ocean House', x: 70, z: 82.5, ry: Math.PI, col: 0x5a2a3a, hat: null, look: 'bonnet', vendor: true, lvl: 35,
    hello: 'Shrimp and grits, deviled crab, and the sea breeze for nothing. The summer people come in June. You have the place to yourself.' },
  { id: 'sm_pilot', n: 'Captain Isaac Abbott', t: 'Pilots\' House', x: 110, z: 82.5, ry: Math.PI, col: 0x2a3a4a, hat: 0x1a2a3a, look: 'cap', quest: true, lvl: 35,
    hello: 'Every timber ship that comes over the bar takes a pilot from this house, or it goes onto the shoals. We know these waters like our own hands.' },
  { id: 'sm_smith', n: 'Rufus Dart', t: 'St. Simons Smithy', x: 70, z: 97.5, ry: 0, col: 0x3a2a22, hat: null, vendor: true, lvl: 35, hello: 'Saw blades all day for the mill. Your gear makes a change. Set it down.' },
  { id: 'sm_millboss', n: 'Mr. Anson Dodge', t: 'Dodge\'s Timber Mill', x: 10, z: 117.5, ry: Math.PI, col: 0x4a3a2a, hat: 0x2a2018, look: 'bowler', quest: true, lvl: 35,
    hello: 'Yellow pine for the ships of the world, and live oak when we can get it. The navy built Old Ironsides from St. Simons oak, you know. Something out in the woods does not want us cutting the old trees.' },
  { id: 'sm_keeper', n: 'Keeper Frederick Osborne', t: 'St. Simons Light', x: 169.5, z: 100, ry: -Math.PI / 2, col: 0x22304a, hat: 0x141a2a, look: 'cap', lvl: 35,
    talk: 'The new tower went up two years ago, a hundred and four feet. The rebels blew up the old one. They say the man who built this one died of fever before he saw it lit, and some nights he climbs the stairs.' },
  { id: 'sm_rector', n: 'Reverend Anselm Dodge', t: 'Christ Church, Frederica', x: -51.5, z: -50, ry: Math.PI / 2, col: 0x1e1e22, hat: 0x111114, quest: true, lvl: 35,
    hello: 'Mr. Wesley preached under these oaks before there was a church. Now I preach to the living on Sundays, and at night I hear bagpipes from the old fort.' },
  // Cumberland
  { id: 'sm_observer', n: 'Sergeant Willis Hart', t: 'U.S. Signal Service', x: 40, z: 202.5, ry: Math.PI, col: 0x22304a, hat: 0x141a2a, look: 'cap', quest: true, lvl: 35,
    hello: 'I telegraph the wind and the barometer to Washington three times a day. The glass on Cumberland falls every night at the same hour, then rises again by morning. No storm does that. Something in those ruins does.' },
];
const TRAINERS = [{ id: 'si_mentor', n: 'Brother July Spaulding', t: 'Mentor of Every Calling', x: -25, z: -192.5, ry: 0, col: 0x2a2a3a, hat: 0x1a1a24, lvl: 35,
  hello: 'I sailed with the navy in the war, and I came home and taught school. I\'ll teach you any Calling. The islands will test what you learn.' }];

// ---------------- monsters ----------------
const MOBS = {
  islandhog: { n: 'Sea Island Boar', kind: 'beast', lvl: [15, 16], model: 'coyote', col: 0x3a2a20, scale: 0.85, speed: 1.05, atk: 2.3, social: 10, aggro: 10 },
  marshcrab: { n: 'Giant Marsh Crab', kind: 'spider', lvl: [15, 16], model: 'spider', col: 0x8a3a2a, scale: 0.8, speed: 1.0, atk: 2.2, social: 10, aggro: 11 },
  boohag: { n: 'Boo Hag', kind: 'undead', lvl: [16, 17], model: 'wraith', col: 0xa04040, ranged: 20, speed: 1.05, atk: 2.4, social: 10, aggro: 12, school: 'shadow' },
  mooncusser: { n: 'Mooncusser', kind: 'human', lvl: [16, 17], model: 'human', col: 0x3a3a3a, hat: 0x1a1a1a, kerchief: 0x6a5a3a, ranged: 20, speed: 1.0, atk: 2.4, social: 14, aggro: 13 },
  pirateshade: { n: 'Blackbeard\'s Drowned Crewman', kind: 'undead', lvl: [17, 18], model: 'human', col: 0x3a4a4a, hat: 0x1a2020, kerchief: 0x8a1a1a, hunch: true, elite: true, speed: 1.0, atk: 2.5, social: 14, aggro: 14 },
  highlander: { n: 'Bloody Marsh Highlander', kind: 'undead', lvl: [18, 19], model: 'human', col: 0x2a4a3a, hat: 0x1a2a20, kerchief: 0x8a2a2a, speed: 1.0, atk: 2.5, social: 14, aggro: 13 },
  stormwisp: { n: 'Storm Wisp', kind: 'undead', lvl: [18, 19], model: 'wraith', col: 0x90a8c0, glow: 0xc0e0ff, ranged: 22, speed: 1.1, atk: 2.5, social: 10, aggro: 13, school: 'shadow' },
  teachshade: { n: 'The Shade of Edward Teach', kind: 'undead', lvl: [18, 18], model: 'human', col: 0x1a1a1a, hat: 0x0a0a0a, kerchief: 0xff6020, glow: 0xff6020, ranged: 24, elite: true, scale: 1.35, speed: 1.0, atk: 2.5, social: 18, aggro: 18, named: true },
  grant: { n: 'Captain Alasdair Grant', kind: 'undead', lvl: [19, 19], model: 'human', col: 0x1a3a2a, hat: 0x0e1a14, kerchief: 0xc02a2a, elite: true, scale: 1.4, speed: 1.0, atk: 2.6, social: 18, aggro: 18, named: true },
  greatstorm: { n: 'The Great Storm', kind: 'undead', lvl: [20, 20], model: 'wraith', col: 0x5a6a7a, glow: 0xd0f0ff, elite: true, boss: true, wboss: true, scale: 5.0, ranged: 28, hpMul: 36, speed: 0.95, atk: 2.6, social: 0, aggro: 24, named: true, school: 'shadow',
    rise: 'The sky over Cumberland goes green-black and the wind howls out of the Dungeness ruins. The Great Storm has taken shape again.' },
  // rare creatures
  tabbyman: { n: 'The Tabby Man', kind: 'undead', lvl: [16, 16], model: 'human', col: 0xc8c0a8, hat: null, scale: 1.8, speed: 0.95, atk: 2.4, social: 4, aggro: 10, named: true, rare: true },
  gatorqueen: { n: 'Old Kate of the Marsh', kind: 'beast', lvl: [17, 17], model: 'gator', col: 0x3a4030, scale: 1.8, speed: 1.0, atk: 2.4, social: 4, aggro: 9, named: true, rare: true },
  jackomylantern: { n: 'Jack-muh-Lantern', kind: 'undead', lvl: [19, 19], model: 'wraith', col: 0xd0a040, glow: 0xffc040, scale: 1.5, ranged: 22, speed: 1.15, atk: 2.5, social: 4, aggro: 12, named: true, rare: true, school: 'fire' },
};
const NAMED = {
  teachshade: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'Blackbeard\'s Smoking Hat', s: 'head', cls: 'gunslinger', q: 2, sfx: 'rattler' }, { n: 'Queen Anne\'s Cutlass', s: 'weapon', cls: 'drifter', q: 2, sfx: 'sidewinder' },
    { n: 'Bandolier of Six Pistols', s: 'chest', cls: 'gunslinger', q: 2, sfx: 'rattler' }, { n: 'Teach\'s Black Ribbon', s: 'trinket', cls: 'hexer', q: 2, sfx: 'prophet' }] },
  grant: { q: 2, ilb: 3, drops: 2, items: [
    { n: 'Frederica Claymore', s: 'weapon', cls: 'warden', q: 2, sfx: 'buffalo' }, { n: 'Highland Targe', s: 'offhand', cls: 'warden', q: 2, sfx: 'bulwark' },
    { n: 'Grant\'s Tartan Plaid', s: 'back', cls: 'drifter', q: 2, sfx: 'hawk' }, { n: 'Piper\'s Chanter', s: 'weapon', cls: 'lamplighter', q: 2, sfx: 'preacher' },
    { n: 'Brown Bess of the Marsh', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' }, { n: 'Clan Sgian-Dubh', s: 'weapon', cls: 'hexer', q: 2, sfx: 'whirlwind' }] },
  greatstorm: { q: 3, ilb: 4, drops: 2, items: [
    { n: 'Eye of the Hurricane', s: 'trinket', cls: 'hexer', q: 3, sfx: 'prophet' }, { n: 'Stormbreaker Maul', s: 'weapon', cls: 'warden', q: 3, sfx: 'buffalo' },
    { n: 'Lightning-Rod Lantern', s: 'weapon', cls: 'lamplighter', q: 3, sfx: 'prophet' }, { n: 'Gale-Cut Twin Knives', s: 'weapon', cls: 'drifter', q: 3, sfx: 'sidewinder' },
    { n: 'Barometer Revolver', s: 'weapon', cls: 'gunslinger', q: 3, sfx: 'rattler' }, { n: 'Mantle of the Sea Wind', s: 'shoulders', cls: 'hexer', q: 3, sfx: 'whirlwind' },
    { n: 'Dungeness Gorget', s: 'neck', cls: 'warden', q: 3, sfx: 'bulwark' }, { n: 'Oilskin of the Long Watch', s: 'back', cls: 'drifter', q: 3, sfx: 'hawk' }] },
  tabbyman: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'Oyster-Shell Bracers', s: 'wrist', cls: 'warden', q: 2, sfx: 'grit' }, { n: 'Tabby Fist', s: 'trinket', cls: 'drifter', q: 2, sfx: 'hawk' }] },
  gatorqueen: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'Old Kate\'s Hide Boots', s: 'feet', cls: 'gunslinger', q: 2, sfx: 'rattler' }, { n: 'Marsh Queen\'s Tooth', s: 'neck', cls: 'lamplighter', q: 2, sfx: 'preacher' }] },
  jackomylantern: { q: 2, ilb: 3, drops: 1, items: [
    { n: 'Lantern of the Lost Road', s: 'offhand', cls: 'lamplighter', q: 2, sfx: 'preacher' }, { n: 'Will-o\'-Wisp Sash', s: 'waist', cls: 'hexer', q: 2, sfx: 'whirlwind' }] },
};

// ---------------- quests ----------------
const at = (x, z) => ({ x, z, map: M });
const QUESTS = {
  sav_islands: { n: 'The Sea Islands', giver: 'sav_boss', lvl: 15, req: [], at: at(-5, -207.5), fin: true,
    text: 'The island families on Sapelo send word that wreckers work their beach, the dead walk at Frederica, and something on Cumberland turns the barometer upside down every night. The state will not send a man, so I am sending you. Take the steamer down the inside passage to Hog Hammock and ask for Mother Bailey.',
    obj: [{ k: 'talk', npc: 'si_elder', n: 1, d: 'Speak with Mother Bailey at Hog Hammock' }], xp: 2400, money: 600, done: '' },
  si_hogs: { n: 'Hogs in the Field', giver: 'si_store', lvl: 15, req: [], at: at(40, -250),
    text: 'Wild boar root up the peas and the corn, and one of them took the Grovner boy\'s leg open last week. They come out of the oaks east of the Hammock. Kill ten, and there\'ll be smoked pork for every house.',
    obj: [{ k: 'kill', mobs: ['islandhog'], n: 10, d: 'Sea Island Boar' }], xp: 3000, money: 700, gear: 'wrist', done: 'Ten! The smokehouse will be full by Sunday.' },
  si_crabs: { n: 'Crabs in the Creek', giver: 'si_store', lvl: 15, req: [], at: at(-200, -220),
    text: 'The fiddler crabs in the marsh have grown the size of washtubs, and they cut the crab lines and the fish traps with one snap. Wade out west of the landing at low water and kill ten.',
    obj: [{ k: 'kill', mobs: ['marshcrab'], n: 10, d: 'Giant Marsh Crabs' }], xp: 3000, money: 700, gear: 'feet', done: 'Ten. And they\'ll boil up sweet, big as they are.' },
  si_sweetgrass: { n: 'Sweetgrass', giver: 'si_elder', lvl: 15, req: [], at: at(165, -230),
    text: 'Our grandmothers brought the basket weaving from Africa, and we sew sweetgrass baskets the same way still. The best grass grows in the dunes behind the beach, east of here, but the wreckers keep us off it. Bring me eight bundles and I\'ll teach my granddaughters with it.',
    obj: [{ k: 'pick', item: 'sweetgrass', n: 8, d: 'Bundles of Sweetgrass' }], xp: 2800, money: 700, done: 'Smell that. That is home. Thank you, child.' },
  si_hags: { n: 'Riding at Night', giver: 'si_rootdoc', lvl: 16, req: [], at: at(-80, -140),
    text: 'A boo hag slips out of her skin at night and rides a sleeping man till morning, and he wakes up tired to the bone. There are too many of them now: half the Hammock sleeps badly. They gather in the oaks by the sound. Put down eight.',
    obj: [{ k: 'kill', mobs: ['boohag'], n: 8, d: 'Boo Hags' }], xp: 3200, money: 800, gear: 'hands', done: 'Eight. Tonight the Hammock sleeps. I will still put salt on the doorsills.' },
  si_wreckers: { n: 'Mooncussers', giver: 'si_keeper', lvl: 16, req: [], at: at(160, -185),
    text: 'Mooncussers, the old sailors called them: men who hate a bright moon, because a dark night is when they hang a lantern on a mule and walk it down the beach, so a ship takes it for my light and runs aground. They are on the beach south of here. Break eight of them.',
    obj: [{ k: 'kill', mobs: ['mooncusser'], n: 8, d: 'Mooncussers' }], xp: 3200, money: 800, gear: 'legs', done: 'Eight. Ships may pass Sapelo in the dark again. I will keep the light.' },
  si_prisms: { n: 'The Stolen Prisms', giver: 'si_keeper', lvl: 16, req: [], at: at(160, -185),
    text: 'Somebody climbed my tower while I slept and pried prisms out of the lens, so my light is weak and theirs looks stronger. The mooncussers have them. Bring me five back.',
    obj: [{ k: 'drop', mobs: ['mooncusser'], ch: 0.6, item: 'Lighthouse Prism', n: 5, d: 'Lighthouse Prisms' }], xp: 3000, money: 800, done: 'Not a scratch on them. Tonight the light reaches twelve miles again.' },
  si_crew: { n: 'Blackbeard\'s Crew', giver: 'si_keeper', lvl: 17, req: [], at: at(125, -275),
    text: 'Blackbeard Island, north up the beach, is named for Edward Teach, and they say he buried treasure there. Something is still digging for it. Drowned men in old sailor\'s clothes, strong as three living ones. Take friends and put six of them back in the sea.',
    obj: [{ k: 'kill', mobs: ['pirateshade'], n: 6, d: 'Blackbeard\'s Drowned Crewmen' }], xp: 3600, money: 900, gear: 'shoulders', gq: 3, done: 'Six of them. And the digging goes on. Their captain is still out there.' },
  si_teach: { n: 'The Shade of Edward Teach', giver: 'si_keeper', lvl: 18, req: ['si_crew'], at: at(130, -298),
    text: 'Blackbeard himself walks the north beach of his island, with slow matches burning in his beard, digging for the gold he hid a hundred and fifty years ago. Take a posse and put him back in his grave, wherever that is.',
    obj: [{ k: 'kill', mobs: ['teachshade'], n: 1, d: 'The Shade of Edward Teach' }], xp: 4200, money: 1600, gq: 3, done: 'Blackbeard. Well. I will tell nobody, because nobody would believe me.' },
  si_simons: { n: 'Over the Bar', giver: 'si_elder', lvl: 17, req: [], at: at(110, 82.5), fin: true,
    text: 'South across Doboy Sound is St. Simons. At low water you can walk the sandbar in the middle of the sound. Do not try it anywhere else. The pilots at St. Simons know everything that happens on these islands. Go and see Captain Abbott.',
    obj: [{ k: 'talk', npc: 'sm_pilot', n: 1, d: 'Find Captain Abbott at the Pilots\' House on St. Simons' }], xp: 2400, money: 600, done: '' },
  sm_frederica: { n: 'The Old Fort', giver: 'sm_pilot', lvl: 17, req: [], at: at(-51.5, -50), fin: true,
    text: 'The rector at Frederica has been hearing bagpipes from the old fort, and now the mill hands won\'t go up the river road at night. He asked for help. Go up to Christ Church, at the north end of the island, and see him.',
    obj: [{ k: 'talk', npc: 'sm_rector', n: 1, d: 'Find Reverend Dodge at Christ Church, Frederica' }], xp: 2400, money: 600, done: '' },
  sm_highlanders: { n: 'Still Standing Guard', giver: 'sm_rector', lvl: 18, req: [], at: at(-80, -10),
    text: 'In 1742 Oglethorpe\'s Highlanders beat the Spanish at Bloody Marsh and saved this colony. Some of them are still at their post at Fort Frederica, and now they take the mill hands for Spanish. Lay eight of them to rest.',
    obj: [{ k: 'kill', mobs: ['highlander'], n: 8, d: 'Bloody Marsh Highlanders laid to rest' }], xp: 3600, money: 900, gear: 'head', done: 'Eight brave men, finally relieved. I will say a prayer for them on Sunday, in Gaelic if I can manage it.' },
  sm_brooches: { n: 'Clan Brooches', giver: 'sm_rector', lvl: 18, req: [], at: at(-80, -10),
    text: 'Each of those men wore his clan\'s brooch on his plaid. If I can bury the brooches in the churchyard with the right words over them, the rest of the garrison may lie quiet. Bring me six.',
    obj: [{ k: 'drop', mobs: ['highlander'], ch: 0.6, item: 'Clan Brooch', n: 6, d: 'Clan Brooches' }], xp: 3400, money: 900, done: 'Grant, MacKay, Cameron, Fraser. They will lie together under the oaks. Thank you.' },
  sm_grant: { n: 'The Last Captain', giver: 'sm_rector', lvl: 19, req: ['sm_highlanders'], at: at(-94, -30),
    text: 'Their captain, Alasdair Grant, still holds the fort gate, sword in hand. He will not stand down while there is a Spaniard in Georgia, and to him every man is a Spaniard. Take a posse and give him leave to go.',
    obj: [{ k: 'kill', mobs: ['grant'], n: 1, d: 'Captain Alasdair Grant' }], xp: 4600, money: 1800, gq: 3, done: 'The pipes have stopped. For the first time since I came here, the fort is quiet. Rest well, Captain.' },
  sm_oak: { n: 'Live Oak', giver: 'sm_millboss', lvl: 17, req: [], at: at(-30, 50),
    text: 'The navy wants live oak knees for its new ships: curved timber grown that way, stronger than iron. My cutters left eight in the woods north of the mill when something in the trees ran them off. Fetch them in.',
    obj: [{ k: 'pick', item: 'livelog', n: 8, d: 'Live Oak Knees' }], xp: 3200, money: 900, done: 'Eight knees. The navy will build a frigate on these. Something was in the trees, you say? Never mind. Don\'t tell the cutters.' },
  sm_cumberland: { n: 'The Falling Glass', giver: 'sm_pilot', lvl: 19, req: [], at: at(40, 202.5), fin: true,
    text: 'South across St. Andrew Sound, on Cumberland, the Signal Service man says his barometer goes mad every night over the Dungeness ruins. Cross on the sandbar at low water and go and see Sergeant Hart.',
    obj: [{ k: 'talk', npc: 'sm_observer', n: 1, d: 'Find Sergeant Hart at the Signal Station on Cumberland' }], xp: 2400, money: 600, done: '' },
  sm_wisps: { n: 'Pieces of the Wind', giver: 'sm_observer', lvl: 19, req: [], at: at(30, 230),
    text: 'Pale lights blow across the island at night like sparks off a fire, and wherever they pass the trees bend flat. They are pieces of something bigger, gathering in the ruins. Scatter eight of them before they finish gathering.',
    obj: [{ k: 'kill', mobs: ['stormwisp'], n: 8, d: 'Storm Wisps' }], xp: 3800, money: 950, gear: 'chest', done: 'Eight. The glass rose half an inch. But it is still gathering, and I cannot stop it with a telegraph key.' },
  sm_storm: { n: 'The Great Storm', giver: 'sm_observer', lvl: 20, req: ['sm_wisps'], at: at(60, 276),
    text: 'In eighteen twenty-four a hurricane drowned these islands. Something of it stayed behind in the Dungeness ruins, and when it takes shape again it will tear the islands from Tybee to Fernandina. No single posse can stand against it. Gather every rider on the islands and meet it at the ruins.',
    obj: [{ k: 'kill', mobs: ['greatstorm'], n: 1, d: 'The Great Storm' }], xp: 6000, money: 3000, gq: 4, done: 'The glass is steady. The wind has gone. Washington will never believe the reading I sent tonight. I will send it anyway.' },
};
const ORDER = ['sav_islands', 'si_hogs', 'si_crabs', 'si_sweetgrass', 'si_hags', 'si_wreckers', 'si_prisms', 'si_crew', 'si_teach', 'si_simons',
  'sm_frederica', 'sm_highlanders', 'sm_brooches', 'sm_grant', 'sm_oak', 'sm_cumberland', 'sm_wisps', 'sm_storm'];
D.SI_QUESTS = ORDER.slice();

// ---------------- the region ----------------
const giverFaction = {}; for (const q of Object.values(QUESTS)) if (q.giver.indexOf('sav_') !== 0) giverFaction[q.giver] = 'islandfolk';
const RZ = 0;
W.defineRegion({
  id: M, n: 'The Sea Islands', home: 'Hog Hammock', state: 'Georgia', personage: 'administrator', lvl: [15, 20], third: true, lon: -81.28, lat: 31.4,
  sky: { hor: 0xe4e6dc, top: 0x5a90c0, sun: 0xfff0d0, k: 0.4 }, noDust: true,
  height: W.seaislandsHeight, buildings: W.SI_BUILDINGS, streets: STREETS,
  start: { x: -96, z: -205 }, grave: { x: -40, z: -240 }, rail: { x: -96, z: -205, npc: 'si_station' },
  labels: [['Sapelo Island', 0, -270], ['Hog Hammock', -25, -225], ['Blackbeard Island', 125, -310], ['Doboy Sound', 80, SOUNDS[0][0]], ['St. Simons Island', 20, 20], ['Fort Frederica', -110, -60],
    ['Bloody Marsh', BLOODY[0], BLOODY[1]], ['St. Andrew Sound', 100, SOUNDS[1][0]], ['Cumberland Island', 20, 300], ['Dungeness', 60, 230], ['The Atlantic', 290, 0], ['Salt Marsh', -250, 0]],
  area(x, z) {
    if (Math.hypot(x + 25, z + 200) < 46) return 'Hog Hammock';
    if (Math.hypot(x - 90, z - 90) < 44) return 'St. Simons Village';
    for (const s of SOUNDS) if (Math.abs(z - s[0]) < s[1] + 6) return Math.abs(x - s[2]) < 12 ? s[3] + ' Bar' : s[3];
    if (x > shoreX(z) - 6) return x > shoreX(z) + 4 ? 'The Atlantic' : 'The Beach';
    if (W.contestedAt(M, x, z)) return 'Bloody Marsh';
    if (W.SI_MARSHK(x, z) > 0.5) return 'Salt Marsh';
    if (z < SOUNDS[0][0]) { if (x > 80 && z < -240) return 'Blackbeard Island'; if (Math.hypot(x + 95, z + 245) < 34) return 'South End Ruins'; return 'Sapelo Island'; }
    if (z < SOUNDS[1][0]) { if (Math.hypot(x + 105, z + 30) < 34) return 'Fort Frederica'; if (Math.hypot(x - 10, z - 110) < 26) return 'Dodge\'s Timber Mill'; return 'St. Simons Island'; }
    return Math.hypot(x - 60, z - 255) < 40 ? 'Dungeness' : 'Cumberland Island';
  },
  npcs: NPCS, trainers: TRAINERS, mobs: MOBS, named: NAMED,
  spawns: [['islandhog', 40, -250, 22, 8], ['islandhog', 70, -215, 10, 3],
    ['marshcrab', -200, -220, 22, 8], ['marshcrab', -190, -150, 12, 3],
    ['boohag', -80, -140, 14, 7], ['boohag', -30, -140, 10, 3],
    ['mooncusser', 160, -185, 14, 8], ['mooncusser', 150, -232, 10, 3],
    ['pirateshade', 125, -270, 18, 6], ['pirateshade', 95, -300, 8, 2], ['teachshade', 130, -302, 2, 1],
    ['highlander', -80, -10, 18, 8], ['highlander', -72, -60, 8, 3], ['grant', -94, -30, 2, 1],
    ['stormwisp', 30, 230, 18, 8], ['stormwisp', 100, 215, 10, 3], ['greatstorm', 60, 278, 2, 1],
    ['tabbyman', -55, -250, 4, 1], ['gatorqueen', -230, -40, 4, 1], ['jackomylantern', -60, 285, 4, 1]],
  picks: { sweetgrass: { hint: 'A bundle of sweetgrass, pulled from the dunes. Mother Bailey wants it.' }, livelog: { hint: 'A live oak knee, grown in a curve as strong as iron. Mr. Dodge wants it.' } },
  pickups: [['sweetgrass', 160, -228, 12, 10, 'Bundle of Sweetgrass'], ['livelog', -30, 50, 24, 10, 'Live Oak Knee']],
  nodes: [['sage', 20, -240, 40, 4], ['sage', 0, 40, 50, 5], ['copper', -100, -250, 20, 3], ['silver', 60, 250, 24, 3], ['ghost', -80, -10, 18, 3], ['ghost', 30, 230, 18, 3]],
  quests: QUESTS, order: ORDER,
  explore: [['Hog Hammock', -25, -200, 30], ['South End Ruins', -95, -245, 22], ['Sapelo Light', 180, -140, 14], ['Blackbeard Island', 125, -280, 22], ['Doboy Sound Bar', SOUNDS[0][2], SOUNDS[0][0], 10],
    ['Fort Frederica', -105, -30, 22], ['Bloody Marsh', BLOODY[0], BLOODY[1], 24], ['St. Simons Light', 186, 112, 14], ['St. Andrew Sound Bar', SOUNDS[1][2], SOUNDS[1][0], 10], ['Dungeness', 60, 255, 26]],
  mailboxes: [{ x: -58, z: -208 }, { x: 84, z: 82 }], forge: { x: 30, z: -200, n: 'Hog Hammock forge' },
  rails: [[M, 'savannah', 15]],
  repairers: ['si_smith', 'sm_smith'],
  svc: { si_store: ['vendor'], sm_inn: ['vendor'], si_station: ['travel'], si_post: ['bank'], si_smith: ['vendor'], sm_smith: ['vendor'], si_mentor: ['trainer'] },
  notes: { si_store: 'General store: tonics, coffee, sells your junk', sm_inn: 'Hotel: food and drink', si_station: 'Steamer to Savannah', si_post: 'Post office and mailbox',
    si_smith: 'Repairs your gear', sm_smith: 'Repairs your gear', si_mentor: 'Trains every Calling', si_elder: 'Quartermaster, Sea Island Folk goods' },
  factions: { islandfolk: { n: 'The Sea Island Folk', d: 'The island families of Sapelo, the pilots and mill hands of St. Simons, and the keepers of the lights. Friendly or better opens Mother Bailey\'s goods.', qm: 'si_elder', start: 0 } },
  giverFaction,
  killRep: { islandhog: [['islandfolk', 3]], marshcrab: [['islandfolk', 3]], boohag: [['islandfolk', 5]], mooncusser: [['islandfolk', 5]], pirateshade: [['islandfolk', 12]], highlander: [['islandfolk', 5]], stormwisp: [['islandfolk', 5]],
    teachshade: [['islandfolk', 160]], grant: [['islandfolk', 200]], greatstorm: [['islandfolk', 400]], tabbyman: [['islandfolk', 50]], gatorqueen: [['islandfolk', 50]], jackomylantern: [['islandfolk', 50]] },
  factionGoods: { islandfolk: [[4, 'back', 2, 17, 'Sweetgrass Cloak', 3000], [5, 'trinket', 2, 18, 'Haint-Blue Charm', 4200], [6, 'weapon', 3, 20, 'Pilot\'s Signal Gun', 9000], [6, 'chest', 3, 20, 'Keeper\'s Storm Coat', 9000]] },
  questRep: { si_teach: 500, sm_grant: 600, sm_storm: 1000 },
});
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qseaislands', 1, 'Low Water', 'Complete every quest in the Sea Islands.', 25, 1, ch => D.SI_QUESTS.every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_seaislands', 2, 'The Inside Passage', 'Visit Hog Hammock, the South End Ruins, Sapelo Light, Blackbeard Island, the Doboy Sound Bar, Fort Frederica, Bloody Marsh, St. Simons Light, the St. Andrew Sound Bar and Dungeness.', 15, 10,
    ch => D.EXPLORE.filter(X => X[4] === M && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['wb_greatstorm', 3, 'Calm After the Storm', 'Help defeat the Great Storm, the world boss of the Sea Islands.', 25, 1, 'wboss:greatstorm']);
  add(['rares_seaislands', 3, 'Island Legends', 'Defeat the three rare creatures of the Sea Islands: the Tabby Man, Old Kate of the Marsh and Jack-muh-Lantern.', 15, 3,
    ch => ['tabbyman', 'gatorqueen', 'jackomylantern'].filter(m => ch.ach && ch.ach.c && ch.ach.c['kill:' + m]).length]);
}

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
