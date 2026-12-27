// SUNDOWN REACH - 0.37: the Minnesota frontier, Settler homeland. A Settler starts in St. Cloud on the upper Mississippi,
// where Swedish and German homesteaders are proving up their claims and the Land Office needs help (levels 1 to 5); goes
// south to Anoka at the mouth of the Rum River, a sawmill town of log drivers and river pigs (5 to 8); then west into the
// North Woods to Camp Seven, a logging camp in the white pines where the snow wolves run and the men tell stories about
// the Hidebehind (7 to 10); and rides the St. Paul and Pacific from Anoka to Minneapolis. The Rum River is shallow enough
// to wade; the Mississippi and the middle of Big Pine Lake are not.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const M = 'minnesota';

// ---------------- the ground ----------------
const missX = (z) => 70 + 24 * Math.sin(z / 110) + 8 * Math.sin(z / 37);
const rumZ = (x) => 70 + 10 * Math.sin(x / 40);
const RAIL_X = -84;
const LAKE = [-140, -60, 34], QUARRY = [-130, -220, 28];
W.MN_MISS = missX; W.MN_RUM = rumZ; W.MN_RAIL_X = RAIL_X; W.MN_LAKE = LAKE; W.MN_QUARRY = QUARRY;
W.MN_WATER = { river: 0.5, rum: 0.8, lake: 0.6 };
const TOWNS = [[-30, -150, 50, 2.6], [-30, 130, 48, 2.6], [-210, 0, 34, 3.4]];
// the glacial hills of the North Woods rise in the west
W.MN_WOODS = (x, z) => ss(-110, -190, x + noise(x / 50, z / 50) * 20);
W.minnesotaHeight = function (x, z) {
  let h = 2.6 + 1.1 * noise(x / 80, z / 80) + 0.4 * noise(x / 22 + 5, z / 22) + 0.1 * noise(x / 6, z / 6);
  h += W.MN_WOODS(x, z) * (2.5 + 2.5 * noise(x / 40 + 2, z / 40));
  const dq = Math.hypot(x - QUARRY[0], z - QUARRY[1]) + noise(x / 12, z / 12) * 3; h += (-0.8 - h) * ss(QUARRY[2], QUARRY[2] - 8, dq);
  for (const t of TOWNS) { const k = ss(t[2], t[2] * 0.6, Math.hypot(x - t[0], z - t[1])); h += (t[3] - h) * k; }
  h += (2.6 - h) * ss(7, 3, Math.abs(x - RAIL_X));
  // Big Pine Lake: shallow at the edge, deep in the middle
  const dl = Math.hypot(x - LAKE[0], (z - LAKE[1]) * 1.2) + noise(x / 14, z / 14) * 6; h -= (h + 3.4) * ss(LAKE[2], LAKE[2] * 0.4, dl);
  // the Rum River, waist deep, from the west into the Mississippi
  if (x < missX(rumZ(x))) h -= (h - 0.0) * ss(8, 3, Math.abs(z - rumZ(x)));
  // the Mississippi: wide and deep
  const dr = Math.abs(x - missX(z)); h -= 0.6 * ss(40, 18, dr); h -= (h + 4.5) * ss(18, 8, dr);
  return h;
};
W.NOSWIM[M] = -2.6;

// ---------------- the towns ----------------
const STC = [
  [-50, -168, 18, 14, 8, 'church', 'St. Mary\'s', 's'],
  [-8, -168, 18, 14, 7, 'store', 'Lindgren Mercantile', 's'],
  [-50, -132, 16, 12, 7, 'hotel', 'Stearns House', 'n'],
  [-8, -132, 14, 12, 6, 'frame', 'Land Office', 'n'],
  [-50, -195, 14, 10, 6, 'school', 'Schoolhouse', 's'],
  [-70, -180, 10, 8, 5, 'cabin', '', 's'], [-70, -118, 10, 8, 5, 'cabin', 'Halvorsen Claim', 'n'], [10, -118, 10, 8, 5, 'cabin', '', 'n'], [12, -182, 10, 8, 5, 'cabin', '', 's'],
];
const ANO = [
  [-50, 112, 16, 12, 6, 'smithy', 'Rum River Forge', 's'],
  [-8, 112, 18, 12, 7, 'hotel', 'Jackson Hotel', 's'],
  [14, 112, 16, 14, 8, 'sawmill', 'Anoka Sawmill', 's'],
  [-50, 148, 16, 12, 6, 'store', 'Trades Hall', 'n'],
  [-8, 148, 16, 12, 6, 'stable', 'Anoka Livery', 'n'],
  [-72, 130, 10, 22, 6, 'depot', 'Anoka Depot', 'w'],
  [12, 152, 12, 10, 6, 'frame', '', 'n'], [-30, 170, 12, 10, 6, 'frame', '', 'n'],
];
const CAMP = [
  [-210, -12, 22, 10, 5, 'cabin', 'Bunkhouse', 's'],
  [-186, 14, 14, 10, 5, 'cabin', 'Cook Shack', 'n'],
  [-230, 16, 12, 10, 5, 'cabin', 'Camp Office', 'n'],
  [-240, -12, 14, 10, 5, 'stable', 'Horse Barn', 's'],
];
const FARMS = [
  [-110, -140, 14, 12, 6, 'barn', '', 'e'], [-110, -112, 10, 8, 5, 'cabin', '', 'e'],
  [-120, 190, 14, 12, 6, 'barn', '', 's'], [-100, 190, 10, 8, 5, 'cabin', '', 's'],
  [-20, 30, 14, 12, 6, 'barn', '', 's'], [0, 30, 10, 8, 5, 'cabin', '', 's'],
];
W.MN_BUILDINGS = STC.concat(ANO, CAMP, FARMS);
const STREETS = [{ x0: -80, x1: 20, z0: -155, z1: -145 }, { x0: -35, x1: -25, z0: -188, z1: -110 },
  { x0: -66, x1: 10, z0: 125, z1: 135 }, { x0: -35, x1: -25, z0: 104, z1: 164 }];
// the old road down the river, and the tote road west to the logging camp
W.MN_ROAD = [[-30, -110], [-40, -60], [-36, 0], [-30, 60], [-30, 104]];
W.MN_TOTE = [[-36, 0], [-90, 6], [-140, 10], [-190, 4]];

// ---------------- people ----------------
const NPCS = [
  // St. Cloud
  { id: 'stc_agent', n: 'Nils Bergstrom', t: 'Land Office', x: -8, z: -140, ry: 0, col: 0x3a3a4a, hat: 0x22222a, look: 'straw', quest: true, lvl: 20,
    hello: 'Welcome to St. Cloud, and to Minnesota. A hundred and sixty acres is yours if you live on it five years and keep it. Most of the work is keeping it. Let me show you.' },
  { id: 'stc_store', sex: 'f', n: 'Ingrid Lindgren', t: 'Lindgren Mercantile', x: -8, z: -158, ry: Math.PI, col: 0x5a3a4a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 15,
    hello: 'Flour, salt, coffee, cartridges and good wool socks. I buy pelts and whatever else you bring in, and I don\'t cheat newcomers. Much.' },
  { id: 'stc_widow', sex: 'f', n: 'Kari Halvorsen', t: 'Halvorsen Claim', x: -70, z: -125, ry: 0, col: 0x4a3a2a, hat: null, look: 'bonnet', quest: true, lvl: 15,
    hello: 'My husband went for seed grain in the fall and the claim jumpers took the wagon and him with it. I still have the claim. I mean to keep it.' },
  { id: 'stc_pastor', n: 'Pastor Lars Ekberg', t: 'St. Mary\'s', x: -50, z: -158, ry: Math.PI, col: 0x1e1e22, hat: 0x111114, quest: true, lvl: 15,
    hello: 'The winters here are long, and some who died in the last one did not stay in the ground. They come out of the frozen pond west of town on still nights.' },
  { id: 'stc_post', sex: 'f', n: 'Agnes Wold', t: 'Postmistress', x: -14, z: -140, ry: 0, col: 0x3a3a4a, hat: null, lvl: 15, talk: 'Letters go down the river by boat in summer and by sleigh in winter. The box is by the door.' },
  { id: 'stc_sheriff', n: 'Sheriff Gustav Brandt', t: 'Stearns County', x: -42, z: -150, ry: Math.PI / 2, col: 0x4a3a2a, hat: 0x2a2018, look: 'star', lvl: 20,
    talk: 'West are the claims and the claim jumpers. North is the quarry. East is the river, and it\'s deeper than it looks.' },
  // Anoka
  { id: 'ano_hotel', sex: 'f', n: 'Brita Olson', t: 'Jackson Hotel', x: -8, z: 121, ry: Math.PI, col: 0x5a2a2a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 20,
    hello: 'Bergstrom sent you down? Sit. Eat. Anoka cuts more lumber than any town on the river, and every man who cuts it eats here.' },
  { id: 'ano_boss', n: 'Halvor Strand', t: 'Anoka Sawmill', x: 14, z: 122, ry: Math.PI, col: 0x4a3a2a, hat: 0x3a2a1a, quest: true, lvl: 20,
    hello: 'Every log on the Rum comes through my saws. Or it did, until the river pigs started stealing them and stamping their own marks on the ends.' },
  { id: 'ano_station', n: 'Olaf Lunde', t: 'Stationmaster', x: -80, z: 130, ry: -Math.PI / 2, col: 0x2d3e5a, hat: 0x1a2436, quest: true, lvl: 20,
    hello: 'The St. Paul and Pacific. Minneapolis in an hour, and from there anywhere the rails go.' },
  { id: 'ano_smith', n: 'Johan Ekdahl', t: 'Smith, teaches Smithing', x: -50, z: 121, ry: Math.PI, col: 0x3a2a22, hat: null, lvl: 15, hello: 'Saw blades, peaveys and axe heads. Want to learn the hammer?' },
  { id: 'ano_tanner', sex: 'f', n: 'Signe Nyberg', t: 'Tanner, teaches Leatherworking', x: -56, z: 139, ry: 0, col: 0x6a4a30, hat: null, look: 'bonnet', lvl: 15, hello: 'Boots for the river men, mittens for the winter. I\'ll teach you.' },
  { id: 'ano_tailor', sex: 'f', n: 'Greta Lindahl', t: 'Seamstress, teaches Tailoring', x: -50, z: 139, ry: 0, col: 0x5a3a5a, hat: null, lvl: 15, hello: 'Wool and flannel. Nothing else matters out here.' },
  { id: 'ano_apoth', n: 'Doc Erling Moe', t: 'Druggist, teaches Tonic Brewing', x: -44, z: 139, ry: 0, col: 0x2a3a2a, hat: 0x1a1a1a, look: 'tophat', lvl: 15, hello: 'Liniment for the river men, cough syrup for everyone else. I\'ll teach you both.' },
  { id: 'ano_livery', n: 'Peder Holm', t: 'Livery', x: -8, z: 139, ry: 0, col: 0x5a4030, hat: 0x7a6040, lvl: 15, hello: 'Norwegian fjord horses. Small, strong, and they like snow better than I do.' },
  { id: 'ano_guard', n: 'Constable Einar Dahl', t: 'Anoka', x: 12, z: 130, ry: Math.PI / 2, col: 0x4a3a2a, hat: 0x2a2018, look: 'star', lvl: 20, talk: 'North is the Rum River. West, the tote road goes out to Camp Seven in the pines.' },
  // Camp Seven
  { id: 'woo_boss', n: 'Hans Torvald', t: 'Camp Push, Camp Seven', x: -210, z: -4, ry: Math.PI, col: 0x7a2a22, hat: 0x2a2a2a, look: 'furcap', quest: true, lvl: 20,
    hello: 'Forty men, ten teams and a quarter million feet of white pine before the spring drive. Things in these woods have been taking my men, one at a time, and they never take the same way twice.' },
  { id: 'woo_cook', sex: 'f', n: 'Gudrun the Cookee', t: 'Cook Shack', x: -186, z: 7, ry: 0, col: 0x5a4a3a, hat: 0xd8d0c0, look: 'bonnet', vendor: true, quest: true, lvl: 20,
    hello: 'Flapjacks, beans, salt pork and coffee strong enough to float an axe. Eat or get out of my shack.' },
];
const TRAINERS = [
  { id: 'stc_mentor', sex: 'f', n: 'Mother Sigrid Aas', t: 'Mentor of Every Calling', x: -30, z: -140, ry: 0, col: 0x3a3048, hat: null, look: 'bonnet', lvl: 25,
    hello: 'I crossed the ocean with six children and a rifle. I\'ll teach you every Calling, and you\'ll thank me in January.' },
  { id: 'ano_mentor', n: 'Old Torvald Rask', t: 'Mentor of Every Calling', x: -30, z: 121, ry: Math.PI, col: 0x3a3a2a, hat: 0x22221a, lvl: 25, hello: 'Sit on the porch and I\'ll teach you something.' },
  { id: 'woo_mentor', n: 'Brother Matthias', t: 'Mentor of Every Calling', x: -230, z: 9, ry: 0, col: 0x2a2a2a, hat: null, lvl: 25, hello: 'The camp needs a preacher less than it needs a teacher. I do both.' },
];

// ---------------- monsters ----------------
const MOBS = {
  gopher: { n: 'Striped Gopher', kind: 'beast', lvl: [1, 2], model: 'coyote', col: 0x8a6a40, scale: 0.4, speed: 1.0, atk: 1.8, social: 6, aggro: 5 },
  claimjumper: { n: 'Claim Jumper', kind: 'human', lvl: [2, 4], model: 'human', col: 0x4a4038, hat: 0x3a3028, kerchief: 0x4a2a2a, speed: 1.0, atk: 2.0, social: 10, aggro: 10 },
  timberwolf: { n: 'Timber Wolf', kind: 'beast', lvl: [3, 4], model: 'wolf', col: 0x6a6460, speed: 1.1, atk: 2.1, social: 8, aggro: 9 },
  icehaint: { n: 'Frost Haint', kind: 'undead', lvl: [4, 5], model: 'wraith', col: 0xb0d8ff, ranged: 20, speed: 0.95, atk: 2.6, social: 10, aggro: 12, school: 'shadow' },
  ole: { n: 'Ole Haugen, Claim Jumper', kind: 'human', lvl: [5, 5], model: 'human', col: 0x3a2a22, hat: 0x1a1414, kerchief: 0x8a2a20, ranged: 22, elite: true, scale: 1.15, speed: 1.0, atk: 2.4, social: 14, aggro: 14, named: true },
  woodtick: { n: 'Giant Wood Tick', kind: 'spider', lvl: [5, 6], model: 'spider', col: 0x5a2a1a, speed: 0.95, atk: 2.0, social: 8, aggro: 9 },
  riverpig: { n: 'Rum River Pig', kind: 'human', lvl: [6, 7], model: 'human', col: 0x7a2a22, hat: 0x2a2a2a, speed: 1.0, atk: 2.2, social: 12, aggro: 12 },
  hodag: { n: 'The Hodag', kind: 'beast', lvl: [8, 8], model: 'gator', col: 0x2a2a20, elite: true, scale: 1.7, speed: 0.95, atk: 2.4, social: 16, aggro: 16, named: true },
  snowwolf: { n: 'Snow Wolf', kind: 'beast', lvl: [8, 9], model: 'wolf', col: 0xd8d8d0, glow: 0x80c0ff, speed: 1.15, atk: 2.1, social: 10, aggro: 12 },
  frozendead: { n: 'Frozen Lumberjack', kind: 'undead', lvl: [9, 10], model: 'human', col: 0x8aa0b0, hat: 0x4a5a6a, hunch: true, speed: 0.95, atk: 2.3, social: 12, aggro: 12 },
  hidebehind: { n: 'The Hidebehind', kind: 'beast', lvl: [10, 10], model: 'wolf', col: 0x1a1816, glow: 0xa0ff80, elite: true, scale: 1.8, speed: 1.2, atk: 2.4, social: 18, aggro: 18, named: true },
};
const NAMED = {
  ole: { q: 1, ilb: 1, drops: 1, items: [
    { n: 'Ole\'s Claim Stake', s: 'weapon', cls: 'warden', q: 1, sfx: 'grit' }, { n: 'Jumper\'s Pistol', s: 'weapon', cls: 'gunslinger', q: 1, sfx: 'rattler' },
    { n: 'Stolen Deed Satchel', s: 'trinket', cls: 'hexer', q: 1, sfx: 'prophet' }, { n: 'Homesteader\'s Wool Scarf', s: 'neck', cls: 'lamplighter', q: 1, sfx: 'preacher' }] },
  hodag: { q: 2, ilb: 1, drops: 1, items: [
    { n: 'Hodag Horn Charm', s: 'trinket', cls: 'hexer', q: 2, sfx: 'prophet' }, { n: 'Spiked Hodag Hide', s: 'chest', cls: 'warden', q: 2, sfx: 'bulwark' },
    { n: 'River Pig\'s Peavey', s: 'weapon', cls: 'drifter', q: 2, sfx: 'hawk' }, { n: 'Log Driver\'s Calked Boots', s: 'feet', cls: 'gunslinger', q: 2, sfx: 'sidewinder' }] },
  hidebehind: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'Pelt of the Hidebehind', s: 'back', cls: 'drifter', q: 2, sfx: 'sidewinder' }, { n: 'Double-Bitted Axe of Camp Seven', s: 'weapon', cls: 'warden', q: 2, sfx: 'buffalo' },
    { n: 'Lantern That Sees Behind', s: 'trinket', cls: 'lamplighter', q: 2, sfx: 'preacher' }, { n: 'Pine-Pitch Rifle', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' },
    { n: 'Frostbitten Mittens', s: 'hands', cls: 'hexer', q: 2, sfx: 'prophet' }] },
};

// ---------------- quests ----------------
const at = (x, z) => ({ x, z, map: M });
const QUESTS = {
  // St. Cloud, levels 1 to 5
  stc_gophers: { n: 'Gophers in the Wheat', giver: 'stc_agent', lvl: 1, req: [], at: at(-100, -96),
    text: 'First lesson of homesteading: the gophers eat first. They are tearing up the claims west of town. Kill six. Click one to target it and press 1 to fight.',
    obj: [{ k: 'kill', mobs: ['gopher'], n: 6, d: 'Striped Gophers killed' }], xp: 260, money: 120, done: 'Good. Now you know why Minnesota is called the Gopher State. Nobody here calls it that fondly.' },
  stc_mentor: { n: 'Mother Aas', giver: 'stc_agent', lvl: 1, req: [], at: at(-30, -140), fin: true,
    text: 'Mother Aas, on the main street, has taught every kind of rider who came up the river, and buried a few who wouldn\'t learn. Go and see her. She\'ll teach you something new each time you grow.',
    obj: [{ k: 'talk', npc: 'stc_mentor', n: 1, d: 'Speak with Mother Aas' }], xp: 180, money: 50, done: '' },
  stc_seed: { n: 'Seed Grain', giver: 'stc_widow', lvl: 2, req: [], at: at(-150, -100),
    text: 'The claim jumpers who took my husband\'s wagon dumped the seed sacks in the grass west of here when they couldn\'t sell them. Bring back six. Without seed there is no crop, and without a crop there is no claim.',
    obj: [{ k: 'pick', item: 'seedsack', n: 6, d: 'Sacks of Seed Grain' }], xp: 340, money: 150, gear: 'feet', done: 'Six sacks. We plant in the spring. Thank you, neighbor.' },
  stc_pelts: { n: 'Wolf Pelts', giver: 'stc_store', lvl: 3, req: [], at: at(-60, -256),
    text: 'Timber wolf pelts sell for good money down in Minneapolis. Bring me five from the woods north of the quarry. And sell me anything you don\'t need: grey junk sells for good coin.',
    obj: [{ k: 'drop', mobs: ['timberwolf'], ch: 0.7, item: 'Timber Wolf Pelt', n: 5, d: 'Timber Wolf Pelts' }], xp: 420, money: 170, gear: 'legs', done: 'Thick winter coats. These will fetch a price. Here, take a tonic too.' },
  stc_jumpers: { n: 'Claim Jumpers', giver: 'stc_agent', lvl: 3, req: [], at: at(-150, -120),
    text: 'Claim jumpers squat on homesteads west of town while the owners are away and file false papers with crooked clerks. Run them off: eight should do. They fight in groups, so pull one at a time.',
    obj: [{ k: 'kill', mobs: ['claimjumper'], n: 8, d: 'Claim Jumpers' }], xp: 520, money: 200, gear: 'hands', done: 'The claims are safe for now. Their leader is still out there, with a satchel full of stolen deeds.' },
  stc_haints: { n: 'The Frozen Pond', giver: 'stc_pastor', lvl: 4, req: [], at: at(-92, -88),
    text: 'Three who died last winter rose again at the frozen pond west of town, and now there are more. They are cold as the ice and they want the warmth of the living. Put six of them to rest.',
    obj: [{ k: 'kill', mobs: ['icehaint'], n: 6, d: 'Frost Haints laid to rest' }], xp: 680, money: 220, done: 'God keep them. They came from the north, you say? From the woods.' },
  stc_ole: { n: 'Ole Haugen', giver: 'stc_agent', lvl: 5, req: ['stc_jumpers'], at: at(-172, -140),
    text: 'Ole Haugen leads the claim jumpers and keeps the stolen deeds in a satchel on his belt. He shoots straight and he doesn\'t go down easy. Take a friend, or hire a gun from the posse finder.',
    obj: [{ k: 'kill', mobs: ['ole'], n: 1, d: 'Ole Haugen' }], xp: 1000, money: 500, gq: 2, done: 'The deeds! Every family in the county will sleep easier. You\'ve earned a name here. Time you saw more of the country.' },
  stc_south: { n: 'Down the River', giver: 'stc_agent', lvl: 5, req: ['stc_ole'], at: at(-8, 121), fin: true,
    text: 'Follow the river road south to Anoka, at the mouth of the Rum. Brita Olson keeps the Jackson Hotel there and feeds every rider on the river. Tell her Bergstrom sent you.',
    obj: [{ k: 'talk', npc: 'ano_hotel', n: 1, d: 'Speak with Brita Olson at Anoka' }], xp: 400, money: 100, done: '' },
  // Anoka, levels 5 to 8
  ano_trade: { n: 'A Trade and a Horse', giver: 'ano_hotel', lvl: 5, req: [], at: at(-30, 130),
    text: 'A settler needs a trade and a horse. Johan at the forge, Signe the tanner, Greta the seamstress and Doc Moe teach crafts, and Peder sells horses. Meet Johan and Peder, then come eat.',
    obj: [{ k: 'talk', npc: 'ano_smith', n: 1, d: 'Meet Johan Ekdahl at the forge' }, { k: 'talk', npc: 'ano_livery', n: 1, d: 'Meet Peder Holm at the livery' }],
    xp: 520, money: 200, done: 'Now you\'re one of us. Press K for your trades.' },
  ano_ticks: { n: 'Wood Ticks', giver: 'ano_hotel', lvl: 5, req: [], at: at(-120, 176),
    text: 'The wood ticks in the brush south of town grew big as dogs this year. They drop on the mill hands and drain them half dry. Kill ten of them.',
    obj: [{ k: 'kill', mobs: ['woodtick'], n: 10, d: 'Giant Wood Ticks' }], xp: 720, money: 240, gear: 'waist', done: 'Ten! The men can walk to work again without looking up.' },
  ano_pigs: { n: 'River Pigs', giver: 'ano_boss', lvl: 6, req: [], at: at(-120, 80),
    text: 'River pigs are what we call the log drivers. Most are honest. The ones camped up the Rum are not: they steal my logs and stamp their own marks on them. Break them up: eight of them.',
    obj: [{ k: 'kill', mobs: ['riverpig'], n: 8, d: 'Rum River Pigs' }], xp: 900, money: 280, gear: 'shoulders', done: 'Good. Their camp boss is still out there, and the mark hammer with him.' },
  ano_hammer: { n: 'The Mark Hammer', giver: 'ano_boss', lvl: 6, req: [], at: at(-212, 76),
    text: 'They stole my log-mark hammer, the one that stamps my brand on every log. With it they can steal a whole drive and call it theirs. It\'s at their camp up the Rum. Bring it back.',
    obj: [{ k: 'pick', item: 'markhammer', n: 1, d: 'Strand\'s mark hammer' }], xp: 700, money: 220, done: 'My brand! No more stealing my logs with my own mark.' },
  ano_hodag: { n: 'The Hodag', giver: 'ano_boss', lvl: 8, req: ['ano_pigs'], at: at(-160, 230),
    text: 'The river pigs swear the Hodag is real: horns, spikes down its back, the smell of buzzard meat and a grin to its ears. Now it\'s taking oxen in the bog south of town. Get a posse together and end it.',
    obj: [{ k: 'kill', mobs: ['hodag'], n: 1, d: 'The Hodag' }], xp: 1500, money: 800, gq: 2, done: 'It was real. Nobody in the camps will ever believe you. Go on to Camp Seven, Torvald needs a rider there.' },
  ano_woods: { n: 'The Tote Road', giver: 'ano_hotel', lvl: 7, req: [], at: at(-210, -4), fin: true,
    text: 'Hans Torvald runs Camp Seven in the white pines west of the river. He sent word down with the supply sled: men are going missing. Take the tote road west from the river road.',
    obj: [{ k: 'talk', npc: 'woo_boss', n: 1, d: 'Speak with Hans Torvald at Camp Seven' }], xp: 600, money: 150, done: '' },
  // Camp Seven, levels 7 to 10
  woo_axes: { n: 'Lost Axes', giver: 'woo_boss', lvl: 7, req: [], at: at(-250, 40),
    text: 'Every man who went missing dropped his axe where he stood. They\'re lying all through the pines west of camp. Bring back eight. An axe is worth more than a man out here, and I want to know where they fell.',
    obj: [{ k: 'pick', item: 'axe', n: 8, d: 'Lost Axes' }], xp: 940, money: 280, done: 'All facing the same way when they dropped. As if something came up behind them.' },
  woo_wolves: { n: 'Snow Wolves', giver: 'woo_cook', lvl: 8, req: [], at: at(-262, -80),
    text: 'White wolves with eyes like ice came down from the north this fall and they\'re after my pork barrels. Kill eight. Then come eat.',
    obj: [{ k: 'kill', mobs: ['snowwolf'], n: 8, d: 'Snow Wolves' }], xp: 1100, money: 320, gear: 'chest', done: 'Quiet nights again. Have a flapjack. Have three.' },
  woo_dead: { n: 'The Men Who Came Back', giver: 'woo_boss', lvl: 9, req: [], at: at(-200, -120),
    text: 'Some of the men who went missing came back, after a fashion. Frozen through, axes in their hands, walking the shore of Big Pine Lake. They don\'t know their names. Lay eight of them to rest.',
    obj: [{ k: 'kill', mobs: ['frozendead'], n: 8, d: 'Frozen Lumberjacks laid to rest' }], xp: 1200, money: 340, gear: 'head', done: 'Every one with claw marks across the back of the neck. Always the back.' },
  woo_hidebehind: { n: 'The Hidebehind', giver: 'woo_boss', lvl: 10, req: ['woo_dead'], at: at(-290, -140),
    text: 'The old-timers say the Hidebehind is always behind you, no matter how fast you turn. It lairs in the deep pines northwest of the lake. Bring friends, watch each other\'s backs, and bring it down.',
    obj: [{ k: 'kill', mobs: ['hidebehind'], n: 1, d: 'The Hidebehind' }], xp: 2000, money: 1000, gq: 2, done: 'You saw it? Nobody sees it. The camp will tell this story for a hundred years. Go on to Minneapolis, a rider like you belongs in the city now.' },
  ano_city: { n: 'The Mill City', giver: 'ano_station', lvl: 9, req: [], at: { x: -40, z: 76, map: 'minneapolis' }, fin: true,
    text: 'Mayor Erik Sandvold of Minneapolis is asking for riders who can shoot and keep their heads. The train from right here gets you there in an hour. Find him at Bridge Square.',
    obj: [{ k: 'talk', npc: 'mpls_boss', n: 1, d: 'Report to Mayor Sandvold at Bridge Square, Minneapolis' }], xp: 900, money: 300, done: '' },
};
const ORDER = ['stc_gophers', 'stc_mentor', 'stc_seed', 'stc_pelts', 'stc_jumpers', 'stc_haints', 'stc_ole', 'stc_south',
  'ano_trade', 'ano_ticks', 'ano_pigs', 'ano_hammer', 'ano_hodag', 'ano_woods', 'woo_axes', 'woo_wolves', 'woo_dead', 'woo_hidebehind', 'ano_city'];
D.MN_QUESTS = ORDER.slice();

// ---------------- the region ----------------
const giverFaction = {}; for (const q of Object.values(QUESTS)) if (q.giver.indexOf('mpls_') !== 0) giverFaction[q.giver] = 'homestead';
W.defineRegion({
  id: M, n: 'Minnesota Frontier', home: 'St. Cloud', state: 'Minnesota', personage: 'settler', lvl: [1, 10], lon: -94.16, lat: 45.56,
  sky: { hor: 0xd8dce0, top: 0x6a8cb8, sun: 0xfff0e0, k: 0.3 }, noDust: true,
  height: W.minnesotaHeight, buildings: W.MN_BUILDINGS, streets: STREETS,
  start: { x: -30, z: -150 }, grave: { x: -70, z: -150 }, rail: { x: -80, z: 128, npc: 'ano_station' },
  labels: [['St. Cloud', -30, -110], ['Mississippi River', 110, 0], ['Rum River', -160, 56], ['Anoka', -30, 176], ['Camp Seven', -210, 36], ['The North Woods', -260, -180],
    ['Big Pine Lake', LAKE[0], LAKE[1]], ['Granite Quarry', QUARRY[0], QUARRY[1] - 36], ['The Frozen Pond', -92, -70], ['Coon Creek Bog', -160, 260]],
  area(x, z) {
    if (Math.hypot(x + 30, z + 150) < 48) return 'St. Cloud';
    if (Math.hypot(x + 30, z - 130) < 46) return 'Anoka';
    if (Math.hypot(x + 210, z) < 34) return 'Camp Seven';
    if (Math.abs(x - missX(z)) < 20) return 'Mississippi River';
    if (Math.hypot(x - LAKE[0], (z - LAKE[1]) * 1.2) < LAKE[2] + 6) return 'Big Pine Lake';
    if (Math.hypot(x - QUARRY[0], z - QUARRY[1]) < QUARRY[2] + 6) return 'Granite Quarry';
    if (x < missX(rumZ(x)) && Math.abs(z - rumZ(x)) < 10) return 'Rum River';
    if (W.MN_WOODS(x, z) > 0.5) return 'The North Woods';
    return 'Stearns County';
  },
  npcs: NPCS, trainers: TRAINERS, mobs: MOBS, named: NAMED,
  spawns: [['gopher', -100, -96, 18, 7], ['gopher', -60, -80, 12, 4],
    ['claimjumper', -152, -118, 20, 8], ['claimjumper', -176, -152, 12, 4], ['ole', -172, -140, 2, 1],
    ['timberwolf', -60, -256, 24, 7], ['timberwolf', 0, -276, 16, 4],
    ['icehaint', -92, -88, 14, 6], ['icehaint', -110, -70, 8, 3],
    ['woodtick', -120, 176, 18, 7], ['woodtick', -90, 226, 14, 4],
    ['riverpig', -120, 82, 16, 8], ['riverpig', -204, 76, 10, 4], ['hodag', -160, 230, 2, 1],
    ['snowwolf', -262, -80, 20, 7], ['snowwolf', -286, 50, 14, 4],
    ['frozendead', -196, -118, 16, 8], ['hidebehind', -290, -140, 2, 1]],
  picks: { seedsack: { hint: 'A burlap sack of seed wheat. Kari Halvorsen wants it.' }, markhammer: { hint: 'A heavy log-mark hammer with Strand\'s brand on its face. Halvor Strand wants it.' },
    axe: { hint: 'A double-bitted felling axe, dropped in the snow. Hans Torvald wants it.' } },
  pickups: [['seedsack', -150, -100, 24, 8, 'Sack of Seed Grain'], ['markhammer', -212, 76, 1, 1, 'Mark Hammer'], ['axe', -250, 40, 26, 10, 'Lost Axe']],
  nodes: [['copper', -130, -240, 30, 5], ['sage', -80, 40, 60, 6], ['sage', -160, 140, 40, 4], ['copper', -260, -20, 40, 4], ['silver', -280, -200, 30, 3], ['ghost', -92, -88, 16, 3], ['ghost', -240, -120, 20, 3]],
  quests: QUESTS, order: ORDER,
  explore: [['St. Cloud', -30, -150, 36], ['The Granite Quarry', QUARRY[0], QUARRY[1], 22], ['The Frozen Pond', -92, -88, 12], ['Anoka', -30, 130, 34],
    ['The Rum River Camp', -212, 76, 14], ['Coon Creek Bog', -160, 230, 18], ['Camp Seven', -210, 0, 26], ['Big Pine Lake', LAKE[0] - 40, LAKE[1], 16]],
  mailboxes: [{ x: -20, z: -140 }, { x: -20, z: 121 }], forge: { x: -50, z: 100, n: 'Rum River forge' },
  rails: [[M, 'minneapolis', 9]],
  acts: { ano_smith: 'bess', ano_tanner: 'crane', ano_tailor: 'pruitt', ano_apoth: 'mabry', ano_livery: 'juniper', ano_hotel: 'ma' },
  svc: { stc_store: ['vendor'], ano_station: ['travel'], stc_post: ['bank'], ano_hotel: ['vendor'], woo_cook: ['vendor'], ano_smith: ['trainer'], ano_tanner: ['trainer'], ano_tailor: ['trainer'], ano_apoth: ['trainer'],
    ano_livery: ['travel'], stc_mentor: ['trainer'], ano_mentor: ['trainer'], woo_mentor: ['trainer'] },
  notes: { stc_store: 'General store: tonics, coffee, sells your junk', ano_station: 'Rail to Minneapolis', stc_post: 'Post office and mailbox', ano_hotel: 'Hotel, food and cooking supplies', woo_cook: 'Cook shack: food and drink',
    ano_smith: 'Smithing trainer, the Rum River forge', ano_tanner: 'Leatherworking trainer', ano_tailor: 'Tailoring trainer', ano_apoth: 'Tonic Brewing trainer', ano_livery: 'Horses for sale',
    stc_mentor: 'Trains every Calling', ano_mentor: 'Trains every Calling', woo_mentor: 'Trains every Calling', stc_agent: 'Quartermaster, Homesteaders\' goods' },
  factions: { homestead: { n: 'Homesteaders of Stearns County', d: 'The Swedish, Norwegian and German families proving up their claims along the upper Mississippi, and the sawmill towns that buy their timber. Friendly or better opens Nils Bergstrom\'s goods.', qm: 'stc_agent', start: 0 } },
  giverFaction,
  killRep: { gopher: [['homestead', 1]], claimjumper: [['homestead', 4]], timberwolf: [['homestead', 2]], icehaint: [['homestead', 3]], ole: [['homestead', 60]], woodtick: [['homestead', 2]],
    riverpig: [['homestead', 4]], hodag: [['homestead', 90]], snowwolf: [['homestead', 3]], frozendead: [['homestead', 4]], hidebehind: [['homestead', 150]] },
  factionGoods: { homestead: [[4, 'feet', 2, 7, 'Felted Winter Boots', 600], [5, 'trinket', 2, 9, 'Dala Horse Charm', 1200], [6, 'chest', 3, 10, 'Proved-Up Claim Coat', 3000]] },
  questRep: { stc_ole: 350, ano_hodag: 400, woo_hidebehind: 500 },
});
if (D.addShop) {
  D.addShop('gun_ano', { npc: 'ano_gun', map: M, kind: 'gun', x: 16, z: 140, face: -1, wl: [5, 7, 9], al: [6, 8], n: 'Knut Haldorsen', t: 'Gunsmith', col: 0x3a2e26, hat: 0x2a2018 });
  D.addShop('out_ano', { npc: 'ano_out', sex: 'f', map: M, kind: 'outfit', x: 30, z: 132, face: -1, al: [5, 7, 9], n: 'Solveig Brekke', t: 'Outfitter', col: 0x5a3a4a, hat: 0x3a2a36 });
}
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qminnesota', 1, 'Proved Up', 'Complete every quest on the Minnesota frontier.', 20, 1, ch => D.MN_QUESTS.filter(id => id !== 'ano_city').every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_minnesota', 2, 'Up North', 'Visit St. Cloud, the Granite Quarry, the Frozen Pond, Anoka, the Rum River Camp, Coon Creek Bog, Camp Seven and Big Pine Lake.', 15, 8,
    ch => D.EXPLORE.filter(X => X[4] === M && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['hodag', 3, 'Tall Tale', 'Defeat the Hodag.', 10, 1, 'kill:hodag']);
  add(['hidebehind', 3, 'Look Behind You', 'Defeat the Hidebehind.', 10, 1, 'kill:hidebehind']);
}

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
