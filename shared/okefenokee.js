// SUNDOWN REACH - 0.40: the Okefenokee, the Administrator's second zone (levels 10 to 15), a day south of Savannah by
// the Atlantic and Gulf. The Land of the Trembling Earth: black water a few feet deep over peat, wet prairies of grass and
// lilies, cypress heads hung with moss, floating islands that shake when you walk on them, Billys Lake and Minnie's Lake
// too deep to wade, and pine islands rising out of it all. Waycross, the railroad junction and turpentine town on the
// western edge (levels 10 to 12); Cowhouse Island, a swamper homestead deep in the swamp (levels 12 to 15); and Bugaboo
// Island, where the old people say the giants are buried. Three rare creatures roam it.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const M = 'okefenokee';

// ---------------- the ground ----------------
const RAIL_X = -260, EDGE = -130;
const LAKES = [[60, 150, 30], [180, -120, 22]], ISLANDS = [[120, 60, 52, 2.3], [240, 210, 34, 2.1], [-20, 200, 26, 1.9], [60, -200, 30, 2.0], [220, -10, 22, 1.8], [8, 150, 14, 1.9]];
const PRAIRIES = [[40, -70, 50], [200, 100, 40], [-40, 60, 36]];
W.OK_RAIL_X = RAIL_X; W.OK_LAKES = LAKES; W.OK_ISLANDS = ISLANDS; W.OK_PRAIRIES = PRAIRIES;
W.OK_WATER = 0.8;
// the swamp begins east of the pine flatwoods round Waycross
W.OK_SWAMPK = (x, z) => ss(EDGE - 30, EDGE + 30, x + noise(x / 40, z / 40) * 30);
W.OK_ISLANDK = (x, z) => { let k = 0; for (const i of ISLANDS) k = Math.max(k, ss(i[2], i[2] * 0.6, Math.hypot(x - i[0], z - i[1]) + noise(x / 14, z / 14) * 8)); return k; };
W.OK_PRAIRIEK = (x, z) => { let k = 0; for (const p of PRAIRIES) k = Math.max(k, ss(p[2], p[2] * 0.5, Math.hypot(x - p[0], (z - p[1]) * 1.3) + noise(x / 18, z / 18) * 10)); return k; };
const TOWNS = [[-200, -80, 56, 2.6], [120, 60, 40, 2.3]];
W.okefenokeeHeight = function (x, z) {
  let h = 2.4 + 0.5 * noise(x / 70, z / 70) + 0.15 * noise(x / 18 + 4, z / 18) + 0.05 * noise(x / 6, z / 6);
  // into the swamp: a few inches to a few feet of black water over peat
  const sw = W.OK_SWAMPK(x, z); h += (0.35 + 0.15 * noise(x / 11, z / 11) - h) * sw;
  h += (0.6 - h) * W.OK_PRAIRIEK(x, z) * sw;
  for (const i of ISLANDS) { const k = ss(i[2], i[2] * 0.6, Math.hypot(x - i[0], z - i[1]) + noise(x / 14, z / 14) * 8); h += (i[3] + 0.3 * noise(x / 20, z / 20) - h) * k; }
  for (const t of TOWNS) { const k = ss(t[2], t[2] * 0.6, Math.hypot(x - t[0], z - t[1])); h += (t[3] - h) * k; }
  h += (2.5 - h) * ss(7, 3, Math.abs(x - RAIL_X));
  for (const l of LAKES) { const d = Math.hypot(x - l[0], z - l[1]) + noise(x / 12, z / 12) * 4; h -= (h + 4) * ss(l[2], l[2] * 0.5, d); }
  return h;
};
W.NOSWIM[M] = -2.6;

// ---------------- the settlements ----------------
const WAY = [
  [-248, -100, 10, 18, 6, 'depot', 'Waycross Depot', 'w'],
  [-230, -96, 16, 12, 7, 'store', 'Hilliard\'s Store', 's'],
  [-170, -96, 18, 12, 8, 'hotel', 'Tebeau House', 's'],
  [-230, -64, 18, 12, 6, 'shed', 'Turpentine Still', 'n'],
  [-170, -64, 16, 12, 7, 'sawmill', 'Waycross Sawmill', 'n'],
  [-200, -132, 12, 16, 8, 'church', 'Union Church', 's'],
  [-230, -38, 10, 8, 5, 'cabin', '', 'n'], [-170, -38, 10, 8, 5, 'cabin', '', 'n'], [-150, -110, 10, 8, 5, 'cabin', '', 's'],
];
const COW = [
  [100, 42, 14, 10, 5, 'cabin', 'Crews Homestead', 's'],
  [140, 42, 14, 12, 6, 'barn', 'Cane Mill', 's'],
  [100, 78, 10, 8, 5, 'cabin', 'Smokehouse', 'n'],
  [140, 78, 12, 10, 6, 'shed', 'Boat Shed', 'n'],
];
const RUINS = [[244, 214, 12, 10, 5, 'ruin', 'Bugaboo Mound', 's']];
W.OK_BUILDINGS = WAY.concat(COW, RUINS);
const STREETS = [{ x0: -240, x1: -160, z0: -85, z1: -75 }, { x0: -205, x1: -195, z0: -120, z1: -40 }, { x0: 90, x1: 150, z0: 55, z1: 65 }];
// the boat trails: poled through the prairies from the Waycross landing out to Cowhouse Island and beyond
W.OK_TRAILS = [[[-150, -80], [-90, -60], [-20, -50], [40, -40], [80, 10], [100, 50]], [[150, 60], [200, 100], [230, 170], [240, 200]], [[100, 80], [60, 120]]];

// ---------------- people ----------------
const NPCS = [
  // Waycross
  { id: 'oke_master', n: 'Colonel Josiah Hilliard', t: 'Waycross Land Company', x: -230, z: -88, ry: Math.PI, col: 0x2a2a34, hat: 0x18181e, look: 'tophat', quest: true, lvl: 30,
    hello: 'Waycross: where the railroads cross and the swamp begins. Every pine for forty miles bleeds turpentine for the Navy, and every acre of swamp is mine on paper. Getting the swamp to agree is another matter.' },
  { id: 'oke_store', sex: 'f', n: 'Nancy Hilliard', t: 'Hilliard\'s Store', x: -222, z: -88, ry: Math.PI, col: 0x5a3a4a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 30,
    hello: 'Grits, coffee, quinine and cartridges. The swampers trade me gator hides and honey. I trade back fair, which is more than my husband does.' },
  { id: 'oke_inn', sex: 'f', n: 'Mrs. Beulah Tebeau', t: 'Tebeau House', x: -170, z: -88, ry: Math.PI, col: 0x5a2a2a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 30,
    hello: 'Biscuits, cane syrup and swamp cabbage. The railroad men eat here and so do the turpentiners, and I don\'t allow fighting before supper.' },
  { id: 'oke_still', n: 'Marcus Lott', t: 'Turpentine Distiller', x: -230, z: -73, ry: 0, col: 0x4a3a2a, hat: 0x2a2018, quest: true, lvl: 30,
    hello: 'Pine gum in, spirits of turpentine and rosin out. I run the still and I know every pine on the west side of the swamp by her scars.' },
  { id: 'oke_smith', n: 'Abel Thrift', t: 'Smith', x: -186, z: -73, ry: 0, col: 0x3a2a22, hat: null, lvl: 30, hello: 'Saw teeth, still worms, horseshoes and your gear. Hand it here.' },
  { id: 'oke_preacher', n: 'Brother Isaiah Knight', t: 'Union Church', x: -200, z: -122, ry: Math.PI, col: 0x1e1e22, hat: 0x111114, quest: true, lvl: 30,
    hello: 'Lights go bobbing out over the prairies at night, and folks follow them. We find the boats, empty, in the morning.' },
  { id: 'oke_station', n: 'Phineas Bird', t: 'Waycross Depot', x: -256, z: -100, ry: -Math.PI / 2, col: 0x2d3e5a, hat: 0x1a2436, quest: true, lvl: 30,
    hello: 'The Atlantic and Gulf. Savannah one way, and the swamp is the other way, and nobody buys a ticket to the swamp.' },
  { id: 'oke_post', n: 'Mr. Daniel Purdom', t: 'Postmaster', x: -214, z: -88, ry: Math.PI, col: 0x3a3a4a, hat: 0x22222a, lvl: 30, talk: 'Letters by every train. The box is on the store porch.' },
  { id: 'oke_guide', n: 'Lafayette Crews', t: 'Swamp Guide', x: -136, z: -78, ry: Math.PI / 2, col: 0x5a4a30, hat: 0x3a3020, look: 'furcap', quest: true, lvl: 30,
    hello: 'I was born on Cowhouse Island and I\'ll die there. I pole folks in and out, them as I like. You keep to the boat trails and you keep your feet off the batteries. They shake.' },
  // Cowhouse Island
  { id: 'cow_boss', sex: 'f', n: 'Granny Delphine Crews', t: 'Crews Homestead', x: 100, z: 50, ry: Math.PI, col: 0x4a3a2a, hat: null, look: 'bonnet', quest: true, lvl: 30,
    hello: 'Lafayette brought you? Then you\'re welcome. We keep hogs and bees and cane, and we don\'t want for much. What the swamp gives, the swamp takes back. Lately it\'s been taking more than its share.' },
  { id: 'cow_son', n: 'Obadiah Crews', t: 'Boat Shed', x: 140, z: 70, ry: 0, col: 0x5a4030, hat: 0x3a2a1a, quest: true, lvl: 30,
    hello: 'Hunt, fish, trap. I know the swamp better than my own yard. There\'s things in it I don\'t care to know better.' },
  { id: 'cow_cook', sex: 'f', n: 'Mary Ann Crews', t: 'Smokehouse', x: 100, z: 70, ry: 0, col: 0x6a2a3a, hat: null, look: 'bonnet', vendor: true, lvl: 30,
    hello: 'Smoked ham, cane syrup, cornbread and gator tail. Eat.' },
  { id: 'cow_smith', n: 'Uncle Jasper', t: 'Mends Anything', x: 140, z: 50, ry: Math.PI, col: 0x3a2a22, hat: 0x2a2018, lvl: 30, hello: 'Traps, guns, pots and gear. If it\'s broke I\'ll fix it.' },
  { id: 'cow_hermit', n: 'Old Ezekiel', t: 'Hermit of Billys Lake', x: 12, z: 150, ry: Math.PI / 2, col: 0x3a3a2a, hat: 0x2a2a1a, quest: true, lvl: 30,
    hello: 'Forty years on this lake. The gators know me and I know them. Sit. Most people don\'t come this far, and the ones who do don\'t usually go back.' },
];
const TRAINERS = [{ id: 'oke_mentor', n: 'Dr. Ambrose Pittman', t: 'Mentor of Every Calling', x: -200, z: -70, ry: Math.PI, col: 0x2a3a2a, hat: 0x1a1a1a, look: 'tophat', lvl: 30,
  hello: 'Railroad surgeon, county coroner, and the only man in Waycross who reads. I\'ll teach you any Calling.' }];

// ---------------- monsters ----------------
const MOBS = {
  okegator: { n: 'Swamp Gator', kind: 'beast', lvl: [10, 11], model: 'gator', col: 0x2a3424, speed: 1.0, atk: 2.1, social: 8, aggro: 9 },
  swampbear: { n: 'Swamp Black Bear', kind: 'beast', lvl: [11, 12], model: 'wolf', col: 0x1a1816, scale: 1.5, speed: 1.05, atk: 2.3, social: 8, aggro: 10 },
  wisp: { n: 'Will-o\'-the-Wisp', kind: 'undead', lvl: [11, 12], model: 'wraith', col: 0xa0ffb0, ranged: 20, speed: 1.0, atk: 2.4, social: 10, aggro: 12, school: 'shadow' },
  plumer: { n: 'Plume Hunter', kind: 'human', lvl: [11, 12], model: 'human', col: 0x5a5a40, hat: 0x3a3a28, kerchief: 0x6a6a5a, ranged: 22, speed: 1.0, atk: 2.3, social: 14, aggro: 13 },
  pratt: { n: 'Captain Hezekiah Pratt', kind: 'human', lvl: [13, 13], model: 'human', col: 0x4a4a3a, hat: 0x1a1a14, kerchief: 0xe8e8e0, ranged: 24, elite: true, scale: 1.2, speed: 1.0, atk: 2.4, social: 16, aggro: 16, named: true },
  mossback: { n: 'Peat Bog Dead', kind: 'undead', lvl: [12, 13], model: 'human', col: 0x3a4a2a, hat: 0x2a3420, hunch: true, speed: 0.95, atk: 2.3, social: 12, aggro: 12 },
  peatcrawler: { n: 'Peat Crawler', kind: 'spider', lvl: [13, 14], model: 'spider', col: 0x2a2016, speed: 1.0, atk: 2.3, social: 10, aggro: 12 },
  bugaboo: { n: 'The Bugaboo Giant', kind: 'undead', lvl: [15, 15], model: 'human', col: 0x5a5040, hat: 0x2a2418, hunch: true, elite: true, scale: 2.6, speed: 0.95, atk: 2.5, social: 20, aggro: 20, named: true },
  // rare creatures
  lanternman: { n: 'The Lantern Man', kind: 'undead', lvl: [11, 11], model: 'wraith', col: 0xffe070, scale: 1.5, ranged: 22, speed: 1.0, atk: 2.4, social: 4, aggro: 12, named: true, rare: true, school: 'fire' },
  whitegator: { n: 'Ghost of Minnie\'s Lake', kind: 'beast', lvl: [12, 12], model: 'gator', col: 0xe8e8e0, glow: 0xb0ffe0, scale: 1.8, speed: 1.0, atk: 2.3, social: 4, aggro: 10, named: true, rare: true },
  hairyman: { n: 'The Hairy Man', kind: 'beast', lvl: [14, 14], model: 'human', col: 0x2a1a10, hat: 0x1a1008, hunch: true, scale: 1.6, speed: 1.1, atk: 2.4, social: 4, aggro: 12, named: true, rare: true },
};
const NAMED = {
  pratt: { q: 2, ilb: 1, drops: 1, items: [
    { n: 'Plume King\'s Hat', s: 'head', cls: 'drifter', q: 2, sfx: 'sidewinder' }, { n: 'Pratt\'s Duck Gun', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' },
    { n: 'Egret-Feather Fan', s: 'trinket', cls: 'hexer', q: 2, sfx: 'prophet' }, { n: 'Poacher\'s Oiled Vest', s: 'chest', cls: 'warden', q: 2, sfx: 'grit' }] },
  bugaboo: { q: 2, ilb: 2, drops: 2, items: [
    { n: 'Giant\'s Jawbone Club', s: 'weapon', cls: 'warden', q: 2, sfx: 'buffalo' }, { n: 'Mound-Builder\'s Gorget', s: 'neck', cls: 'lamplighter', q: 2, sfx: 'preacher' },
    { n: 'Peat-Black Wrappings', s: 'legs', cls: 'hexer', q: 2, sfx: 'prophet' }, { n: 'Swamper\'s Long Rifle', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' },
    { n: 'Trembling-Earth Boots', s: 'feet', cls: 'drifter', q: 2, sfx: 'sidewinder' }, { n: 'Cypress-Knee Shield', s: 'offhand', cls: 'warden', q: 2, sfx: 'bulwark' }] },
  lanternman: { q: 2, ilb: 1, drops: 1, items: [
    { n: 'Lantern Man\'s Lamp', s: 'trinket', cls: 'lamplighter', q: 2, sfx: 'preacher' }, { n: 'Marsh-Light Gloves', s: 'hands', cls: 'hexer', q: 2, sfx: 'prophet' }] },
  whitegator: { q: 2, ilb: 1, drops: 1, items: [
    { n: 'Pale Gator-Hide Belt', s: 'waist', cls: 'drifter', q: 2, sfx: 'sidewinder' }, { n: 'Ghost-Scale Bracers', s: 'wrist', cls: 'warden', q: 2, sfx: 'bulwark' }] },
  hairyman: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'Hairy Man\'s Pelt', s: 'back', cls: 'warden', q: 2, sfx: 'grit' }, { n: 'Conjure Bag', s: 'trinket', cls: 'hexer', q: 2, sfx: 'prophet' }] },
};

// ---------------- quests ----------------
const at = (x, z) => ({ x, z, map: M });
const QUESTS = {
  sav_oke: { n: 'The Trembling Earth', giver: 'sav_boss', lvl: 10, req: [], at: at(-230, -88), fin: true,
    text: 'Colonel Hilliard of the Waycross Land Company claims half the Okefenokee and has asked the city for a county officer to help him hold it. Savannah wants to know what is really going on down there. Take the Atlantic and Gulf from the depot to Waycross.',
    obj: [{ k: 'talk', npc: 'oke_master', n: 1, d: 'Speak with Colonel Hilliard at Waycross' }], xp: 1200, money: 300, done: '' },
  oke_gators: { n: 'Gators at the Landing', giver: 'oke_master', lvl: 10, req: [], at: at(-90, -60),
    text: 'The gators along the boat trail east of town have taken two dogs and a turpentiner\'s mule this month. The swampers won\'t pole out until somebody thins them. Kill ten.',
    obj: [{ k: 'kill', mobs: ['okegator'], n: 10, d: 'Swamp Gators' }], xp: 1600, money: 450, gear: 'wrist', done: 'Ten! Nancy will buy the hides. The swampers will be glad, though they\'d never say so to me.' },
  oke_gum: { n: 'Gum Buckets', giver: 'oke_still', lvl: 10, req: [], at: at(-250, 40),
    text: 'The dippers ran off when the bears came, and left the gum buckets on the trees in the pine woods north of town. Bring me eight full ones before the rain gets in them, or I\'ve got no run this week.',
    obj: [{ k: 'pick', item: 'gumbucket', n: 8, d: 'Buckets of Pine Gum' }], xp: 1300, money: 400, done: 'Good thick gum. The still runs tonight.' },
  oke_bears: { n: 'Bears in the Pines', giver: 'oke_inn', lvl: 11, req: [], at: at(-250, 60),
    text: 'Black bears come out of the swamp into the pine woods north of town after the gum and the hogs, and now they\'ve started on my smokehouse. Kill eight of them.',
    obj: [{ k: 'kill', mobs: ['swampbear'], n: 8, d: 'Swamp Black Bears' }], xp: 1800, money: 480, gear: 'chest', done: 'Good. Bear grease for the biscuits all winter.' },
  oke_wisps: { n: 'Lights on the Prairie', giver: 'oke_preacher', lvl: 11, req: [], at: at(40, -70),
    text: 'The lights bob out over Chesser Prairie, east along the boat trail, and good men follow them into the deep water. They are no lantern any man is carrying. Put out eight of them, and God go with you.',
    obj: [{ k: 'kill', mobs: ['wisp'], n: 8, d: 'Will-o\'-the-Wisps' }], xp: 1800, money: 480, gear: 'legs', done: 'Thank you. The old swampers say there is one light bigger than the rest, that carries a lantern of its own. Let us pray it stays out there.' },
  oke_plumers: { n: 'Plume Hunters', giver: 'oke_guide', lvl: 11, req: [], at: at(-40, 60),
    text: 'Hat makers in New York pay more for an egret plume than for its weight in gold. A gang of plume hunters shoot the rookeries in the spring, when the birds are on their nests, and leave the young to starve. They camp on the prairie north of the trail. Run them off: eight of them.',
    obj: [{ k: 'kill', mobs: ['plumer'], n: 8, d: 'Plume Hunters' }], xp: 1900, money: 500, gear: 'hands', done: 'The birds will come back. Their captain won\'t give up easy, though.' },
  oke_pratt: { n: 'The Plume King', giver: 'oke_guide', lvl: 12, req: ['oke_plumers'], at: at(-56, 74),
    text: 'Captain Hezekiah Pratt runs the plume trade on this swamp and shoots any swamper who argues. He sleeps in a houseboat on the north prairie with a dozen guns around him. Take a posse.',
    obj: [{ k: 'kill', mobs: ['pratt'], n: 1, d: 'Captain Hezekiah Pratt' }], xp: 2400, money: 900, gq: 2, done: 'Pratt\'s done? Then the rookeries are safe a while. You\'ve earned a place in my boat any day.' },
  oke_landing: { n: 'The Swamp Guide', giver: 'oke_store', lvl: 10, req: [], at: at(-136, -78), fin: true,
    text: 'Nobody goes into the swamp without Lafayette Crews, not if they want to come out again. He sits at the boat landing at the east end of the street. Go and meet him, and buy him a plug of tobacco while you\'re at it. He likes to be asked.',
    obj: [{ k: 'talk', npc: 'oke_guide', n: 1, d: 'Meet Lafayette Crews at the boat landing' }], xp: 1100, money: 250, done: '' },
  oke_cowhouse: { n: 'Into the Swamp', giver: 'oke_guide', lvl: 12, req: [], at: at(100, 50), fin: true,
    text: 'My granny keeps the homestead on Cowhouse Island, a day\'s pole into the swamp along the trail. She sent word something is digging up the dead on the island and walking them into the water. Follow the trail east across the prairies and tell her I sent you.',
    obj: [{ k: 'talk', npc: 'cow_boss', n: 1, d: 'Speak with Granny Crews on Cowhouse Island' }], xp: 1500, money: 400, done: '' },
  // Cowhouse Island
  cow_dead: { n: 'Peat Bog Dead', giver: 'cow_boss', lvl: 12, req: [], at: at(200, 100),
    text: 'The peat keeps the dead the way vinegar keeps a pickle. Men who drowned out on the Grand Prairie fifty years ago are walking up out of it, black and wet, and coming for my hogs. Lay eight of them down.',
    obj: [{ k: 'kill', mobs: ['mossback'], n: 8, d: 'Peat Bog Dead laid to rest' }], xp: 2000, money: 520, gear: 'shoulders', done: 'Eight. They\'re coming from Bugaboo Island, Obadiah says. From the old mound.' },
  cow_bones: { n: 'Proper Burial', giver: 'cow_boss', lvl: 12, req: [], at: at(200, 100),
    text: 'Bring me six of their bones. I\'ll bury them on the island in proper ground, with words said, and maybe they\'ll stop walking.',
    obj: [{ k: 'drop', mobs: ['mossback'], ch: 0.5, item: 'Peat-Stained Bone', n: 6, d: 'Peat-Stained Bones' }], xp: 1900, money: 600, done: 'There. Rest easy, whoever you were.' },
  cow_crawlers: { n: 'The Batteries', giver: 'cow_son', lvl: 13, req: [], at: at(60, -200),
    text: 'The floating islands we call batteries shake when you walk on them. On the big one south of here, something else makes them shake: crawlers the size of a hog nest in the peat underneath. Kill ten of them.',
    obj: [{ k: 'kill', mobs: ['peatcrawler'], n: 10, d: 'Peat Crawlers' }], xp: 2200, money: 560, gear: 'head', done: 'Ten! I\'ll trap that island again come fall.' },
  cow_skull: { n: 'The Giant\'s Skull', giver: 'cow_son', lvl: 13, req: [], at: at(236, 196),
    text: 'Granny says the old people buried giants on Bugaboo Island, northeast of here, men eight feet tall in the mounds. The dead walk out of there now. Go and look. If you find a skull bigger than a man\'s, bring it back so I know I ain\'t crazy.',
    obj: [{ k: 'pick', item: 'giantskull', n: 1, d: 'An Enormous Skull' }], xp: 1800, money: 500, done: 'Lord. That\'s no man\'s skull. Or it\'s a man bigger than any man ought to be.' },
  cow_giant: { n: 'The Bugaboo Giant', giver: 'cow_boss', lvl: 14, req: ['cow_dead'], at: at(244, 228),
    text: 'One of the giants in the mound has got up, and it\'s raising the rest. Obadiah saw it walk across the Grand Prairie with water up to its knees where a man would drown. Take friends to Bugaboo Island and put it back in its grave.',
    obj: [{ k: 'kill', mobs: ['bugaboo'], n: 1, d: 'The Bugaboo Giant' }], xp: 3200, money: 1500, gq: 2, done: 'It\'s done? Then we\'ll sleep tonight, for the first time this year. You\'re family on Cowhouse Island now, whether you like it or not.' },
  cow_hermit: { n: 'The Hermit of Billys Lake', giver: 'cow_cook', lvl: 12, req: [], at: at(12, 150), fin: true,
    text: 'Old Ezekiel lives alone on the west shore of Billys Lake, north of the island, and talks to the gators. Take him this ham. He won\'t thank you, but he\'ll tell you things about the swamp nobody else knows.',
    obj: [{ k: 'talk', npc: 'cow_hermit', n: 1, d: 'Bring the ham to Old Ezekiel at Billys Lake' }], xp: 1600, money: 400, done: 'Ham. Hmph. Sit, then. You want to know about the white gator in Minnie\'s Lake? Or the Hairy Man in the north cypress? No. You don\'t. But I\'ll tell you anyway.' },
};
const ORDER = ['sav_oke', 'oke_gators', 'oke_gum', 'oke_landing', 'oke_bears', 'oke_wisps', 'oke_plumers', 'oke_pratt', 'oke_cowhouse',
  'cow_dead', 'cow_bones', 'cow_crawlers', 'cow_skull', 'cow_hermit', 'cow_giant'];
D.OK_QUESTS = ORDER.slice();

// ---------------- the region ----------------
const giverFaction = {}; for (const q of Object.values(QUESTS)) if (q.giver.indexOf('sav_') !== 0) giverFaction[q.giver] = 'swampers';
W.defineRegion({
  id: M, n: 'The Okefenokee', home: 'Waycross', state: 'Georgia', personage: 'administrator', lvl: [10, 15], lon: -82.3, lat: 30.95,
  sky: { hor: 0xe4e0d0, top: 0x5a88c0, sun: 0xfff0d0, k: 0.32 }, noDust: true,
  height: W.okefenokeeHeight, buildings: W.OK_BUILDINGS, streets: STREETS,
  start: { x: -257, z: -100 }, grave: { x: -220, z: -20 }, rail: { x: -257, z: -100, npc: 'oke_station' },
  labels: [['Waycross', -200, -30], ['Cowhouse Island', 120, 10], ['Billys Lake', LAKES[0][0], LAKES[0][1] + 36], ['Minnie\'s Lake', LAKES[1][0], LAKES[1][1] - 28], ['Chesser Prairie', 40, -110],
    ['Grand Prairie', 200, 140], ['Bugaboo Island', 240, 250], ['The Batteries', 60, -240], ['Pine Woods', -250, 60], ['North Cypress', 180, -250]],
  area(x, z) {
    if (Math.hypot(x + 200, z + 80) < 54) return 'Waycross';
    if (Math.hypot(x - 120, z - 60) < 46) return 'Cowhouse Island';
    for (const [l, n] of [[LAKES[0], 'Billys Lake'], [LAKES[1], 'Minnie\'s Lake']]) if (Math.hypot(x - l[0], z - l[1]) < l[2] + 2) return n;
    if (Math.hypot(x - 240, z - 210) < 36) return 'Bugaboo Island';
    if (Math.hypot(x - 60, z + 200) < 32) return 'The Batteries';
    if (Math.hypot(x - 40, (z + 70) * 1.3) < 50) return 'Chesser Prairie';
    if (Math.hypot(x - 200, (z - 100) * 1.3) < 40) return 'Grand Prairie';
    if (x < EDGE - 10) return z > -20 ? 'Pine Woods' : 'Ware County';
    return z < -180 && x > 120 ? 'North Cypress' : 'The Okefenokee';
  },
  npcs: NPCS, trainers: TRAINERS, mobs: MOBS, named: NAMED,
  spawns: [['okegator', -90, -50, 18, 7], ['okegator', -30, -30, 12, 4],
    ['swampbear', -250, 60, 20, 7], ['swampbear', -210, 100, 12, 3],
    ['wisp', 40, -70, 18, 8], ['wisp', 70, -50, 10, 3],
    ['plumer', -40, 60, 16, 8], ['plumer', -20, 86, 8, 3], ['pratt', -56, 74, 2, 1],
    ['mossback', 200, 100, 18, 8], ['mossback', 220, 70, 10, 4],
    ['peatcrawler', 60, -200, 18, 8], ['peatcrawler', 40, -176, 10, 4], ['bugaboo', 244, 230, 2, 1],
    ['lanternman', 10, -96, 2, 1], ['whitegator', 196, -110, 2, 1], ['hairyman', 180, -250, 4, 1]],
  picks: { gumbucket: { hint: 'A clay cup nailed under a pine\'s scar, full of sticky gum. Marcus Lott wants it.' }, giantskull: { hint: 'A skull far too big for any man, black with peat. Obadiah Crews wants it.' } },
  pickups: [['gumbucket', -250, 40, 26, 10, 'Bucket of Pine Gum'], ['giantskull', 236, 196, 1, 1, 'An Enormous Skull']],
  nodes: [['sage', -250, 40, 40, 6], ['sage', 120, 60, 40, 4], ['copper', 60, -200, 30, 3], ['silver', 240, 210, 26, 3], ['ghost', 200, 100, 20, 3], ['ghost', 40, -70, 20, 2]],
  quests: QUESTS, order: ORDER,
  explore: [['Waycross', -200, -80, 34], ['The Boat Landing', -136, -78, 10], ['Chesser Prairie', 40, -70, 22], ['Cowhouse Island', 120, 60, 30], ['Billys Lake', 12, 150, 14],
    ['Minnie\'s Lake', 196, -104, 14], ['The Grand Prairie', 200, 100, 22], ['Bugaboo Island', 240, 210, 20], ['The Batteries', 60, -200, 18], ['The North Cypress', 180, -250, 18]],
  mailboxes: [{ x: -214, z: -90 }, { x: 112, z: 52 }], forge: { x: -186, z: -50, n: 'Waycross forge' },
  rails: [[M, 'savannah', 10]],
  repairers: ['oke_smith', 'cow_smith'],
  svc: { oke_store: ['vendor'], oke_inn: ['vendor'], cow_cook: ['vendor'], oke_station: ['travel'], oke_post: ['bank'], oke_smith: ['vendor'], cow_smith: ['vendor'], oke_mentor: ['trainer'] },
  notes: { oke_store: 'General store: tonics, coffee, sells your junk', oke_inn: 'Hotel: food and drink', cow_cook: 'Smokehouse: food and drink', oke_station: 'Rail to Savannah', oke_post: 'Post office and mailbox',
    oke_smith: 'Repairs your gear', cow_smith: 'Repairs your gear', oke_mentor: 'Trains every Calling', oke_master: 'Quartermaster, Swampers\' goods' },
  factions: { swampers: { n: 'Okefenokee Swampers', d: 'The families who have lived on the swamp\'s islands for generations, and the turpentiners and railroad folk at its edge. Friendly or better opens Colonel Hilliard\'s goods.', qm: 'oke_master', start: 0 } },
  giverFaction,
  killRep: { okegator: [['swampers', 3]], swampbear: [['swampers', 4]], wisp: [['swampers', 4]], plumer: [['swampers', 5]], pratt: [['swampers', 120]], mossback: [['swampers', 4]], peatcrawler: [['swampers', 4]], bugaboo: [['swampers', 200]],
    lanternman: [['swampers', 40]], whitegator: [['swampers', 40]], hairyman: [['swampers', 40]] },
  factionGoods: { swampers: [[4, 'back', 2, 12, 'Moss-Hung Cloak', 1200], [5, 'trinket', 2, 13, 'Gator-Tooth Necklace', 1800], [6, 'weapon', 3, 15, 'Cypress Pole Rifle', 4200], [6, 'chest', 3, 15, 'Swamper\'s Hide Jerkin', 4200]] },
  questRep: { oke_pratt: 400, cow_giant: 600 },
});
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qokefenokee', 1, 'Swamper', 'Complete every quest in the Okefenokee.', 20, 1, ch => D.OK_QUESTS.every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_okefenokee', 2, 'Land of the Trembling Earth', 'Visit Waycross, the Boat Landing, Chesser Prairie, Cowhouse Island, Billys Lake, Minnie\'s Lake, the Grand Prairie, Bugaboo Island, the Batteries and the North Cypress.', 15, 10,
    ch => D.EXPLORE.filter(X => X[4] === M && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['bugaboo', 3, 'Giant Killer', 'Defeat the Bugaboo Giant.', 15, 1, 'kill:bugaboo']);
  add(['rares_okefenokee', 3, 'Things in the Swamp', 'Defeat the three rare creatures of the Okefenokee: the Lantern Man, the Ghost of Minnie\'s Lake and the Hairy Man.', 15, 3,
    ch => ['lanternman', 'whitegator', 'hairyman'].filter(m => ch.ach && ch.ach.c && ch.ach.c['kill:' + m]).length]);
}

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
