// SUNDOWN REACH - 0.41: the Red River Valley, the Settler's second zone (levels 10 to 15), out on the Northern Pacific
// from Minneapolis. The flattest land on earth, the bed of a glacial lake drained ten thousand years ago: tallgrass and
// the first bonanza wheat farms, cottonwood and elm only along the river, the old beach ridge of Lake Agassiz on the
// western edge. Fargo, the railroad's new town where the Northern Pacific bridges the Red River (levels 10 to 12), and
// Pembina, the old fur post at the British line where the Red River carts still creak in (levels 12 to 15). The locusts
// came in 1873 and they have not stopped coming. The Red River is too deep to wade; cross it on the railroad bridge.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const M = 'redriver';

// ---------------- the ground ----------------
const rivX = (z) => 30 + 34 * Math.sin(z / 70) + 10 * Math.sin(z / 23);
const RAIL_Z = 180, RIDGE_X = -290;
const FIELDS = [[-300, -20, -140, 40], [-300, 80, -160, 130], [-130, -20, -70, 30], [100, 40, 200, 120]];
W.RR_RIVER = rivX; W.RR_RAIL_Z = RAIL_Z; W.RR_FIELDS = FIELDS; W.RR_RIDGE_X = RIDGE_X;
W.RR_WATER = 0.7;
W.RR_BRIDGEK = (x, z) => ss(5.2, 4.2, Math.abs(z - RAIL_Z)) * ss(26, 22, Math.abs(x - rivX(RAIL_Z)));
const TOWNS = [[-30, 150, 54, 2.4], [-50, -228, 46, 2.4], [-200, 66, 30, 2.3]];
W.redriverHeight = function (x, z) {
  let h = 2.3 + 0.18 * noise(x / 90, z / 90) + 0.06 * noise(x / 20, z / 20) + 0.02 * noise(x / 6, z / 6);
  // the old beach ridge of Lake Agassiz along the western edge
  h += 3.2 * ss(26, 0, Math.abs(x - RIDGE_X + noise(z / 60, 3) * 10)) * (0.85 + 0.15 * noise(z / 30, x / 30));
  for (const t of TOWNS) { const k = ss(t[2], t[2] * 0.6, Math.hypot(x - t[0], z - t[1])); h += (t[3] - h) * k; }
  h += (2.4 - h) * ss(7, 3, Math.abs(z - RAIL_Z));
  // the Red River: narrow, muddy and deep, between low wooded banks; the railroad bridge carries you over
  const dr = Math.abs(x - rivX(z)); h -= 0.6 * ss(30, 14, dr); h -= (h + 4.5) * ss(14, 6, dr) * (1 - W.RR_BRIDGEK(x, z));
  return h;
};
W.NOSWIM[M] = -2.6;

// ---------------- the towns ----------------
const FAR = [
  [-60, 124, 22, 18, 10, 'hotel', 'Headquarters Hotel', 's'],
  [0, 126, 14, 14, 7, 'frame', 'Land Office', 's'],
  [-60, 153, 16, 12, 7, 'store', 'Front Street Store', 'n'],
  [0, 153, 14, 12, 6, 'smithy', 'Fargo Smithy', 'n'],
  [-60, 168, 22, 10, 6, 'depot', 'Northern Pacific Depot', 's'],
  [-96, 122, 12, 16, 8, 'church', 'First Presbyterian', 's'],
  [-100, 156, 10, 8, 5, 'cabin', '', 'n'], [24, 112, 10, 8, 5, 'cabin', '', 's'],
];
const PEM = [
  [-70, -244, 18, 12, 7, 'store', 'Pembina Trading Post', 's'],
  [-30, -243, 14, 10, 6, 'frame', 'Customs House', 's'],
  [-70, -216, 16, 12, 7, 'hotel', 'Pembina House', 'n'],
  [-30, -215, 12, 14, 8, 'church', 'Assumption Mission', 'n'],
  [-104, -205, 12, 10, 6, 'smithy', 'Cart Wright', 'n'],
  [-96, -250, 10, 8, 5, 'cabin', '', 's'],
];
const FARM = [
  [-200, 52, 26, 14, 9, 'barn', 'Bonanza Barn', 's'],
  [-176, 80, 12, 10, 6, 'frame', 'Manager\'s House', 'n'],
  [-222, 80, 18, 10, 5, 'cabin', 'Bunkhouse', 'n'],
  [-200, 92, 10, 10, 14, 'elevator', 'Granary', 'n'],
];
const SHACKS = [[110, 160, 10, 8, 5, 'cabin', 'Moorhead', 's'], [130, 150, 10, 8, 5, 'cabin', '', 's'], [-140, -150, 8, 8, 4, 'cabin', '', 's'], [160, -60, 8, 8, 4, 'cabin', '', 's']];
W.RR_BUILDINGS = FAR.concat(PEM, FARM, SHACKS);
const STREETS = [{ x0: -80, x1: 20, z0: 135, z1: 145 }, { x0: -35, x1: -25, z0: 100, z1: 175 }, { x0: -95, x1: -5, z0: -233, z1: -223 }];
// the Pembina trail north along the river, the farm road west
W.RR_TRAIL = [[-30, 100], [-20, 40], [-30, -40], [-40, -120], [-50, -190]];
W.RR_FARMROAD = [[-80, 140], [-140, 110], [-176, 90]];

// ---------------- people ----------------
const NPCS = [
  // Fargo
  { id: 'rr_master', n: 'Mr. Thaddeus Ryland', t: 'Northern Pacific Land Office', x: 0, z: 136, ry: Math.PI, col: 0x2a2a34, hat: 0x18181e, look: 'tophat', quest: true, lvl: 30,
    hello: 'The railroad owns every other section from here to the Pacific, and I sell it by the acre to anyone with a strong back. The soil is black as coal and six feet deep. The trouble is everything else.' },
  { id: 'rr_inn', sex: 'f', n: 'Mrs. Clara Hendricks', t: 'Headquarters Hotel', x: -60, z: 136, ry: Math.PI, col: 0x5a2a2a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 30,
    hello: 'The railroad built this hotel and the town grew up around it like weeds around a pump. Supper is beef and potatoes. It is always beef and potatoes.' },
  { id: 'rr_store', n: 'Ole Thorsgaard', t: 'Front Street Store', x: -60, z: 144, ry: 0, col: 0x3a3a4a, hat: 0x22222a, vendor: true, quest: true, lvl: 30,
    hello: 'Flour, nails, lamp oil, cartridges. I buy hides and pelts and whatever else you drag in off the prairie.' },
  { id: 'rr_smith', n: 'Gunnar Moe', t: 'Fargo Smithy', x: 0, z: 144, ry: 0, col: 0x3a2a22, hat: null, lvl: 30, hello: 'Plowshares, wagon tires, and your gear. Set it down.' },
  { id: 'rr_station', n: 'Elmer Pratt', t: 'Northern Pacific Depot', x: -60, z: 176, ry: Math.PI, col: 0x2d3e5a, hat: 0x1a2436, quest: true, lvl: 30,
    hello: 'The Northern Pacific. Back east to Minneapolis, and west to the end of the track, wherever it is this week.' },
  { id: 'rr_post', sex: 'f', n: 'Mrs. Lina Berg', t: 'Postmistress', x: -44, z: 136, ry: Math.PI, col: 0x3a3a4a, hat: null, look: 'bonnet', lvl: 30, talk: 'The mail comes on the train. The box is by the hotel door.' },
  { id: 'rr_farmer', n: 'Mr. Oliver Dalton', t: 'Bonanza Farm Manager', x: -176, z: 72, ry: Math.PI, col: 0x4a3a2a, hat: 0x7a6040, look: 'straw', quest: true, lvl: 30,
    hello: 'Thirteen thousand acres of wheat under one hand. The Philadelphia men who own it have never seen it. They see the yield. The locusts see it too.' },
  { id: 'rr_prof', n: 'Professor Hiram Whitlow', t: 'Geological Survey', x: -270, z: -112, ry: Math.PI / 2, col: 0x3a3a3a, hat: 0x2a2a2a, quest: true, lvl: 30,
    hello: 'This ridge is a beach. A beach, a thousand miles from any sea! The whole valley was a lake once, bigger than all the Great Lakes together. And the lake, I fear, is not entirely gone.' },
  // Pembina
  { id: 'pem_boss', n: 'Baptiste Larocque', t: 'Pembina Trading Post', x: -70, z: -235, ry: Math.PI, col: 0x5a3a2a, hat: 0x3a2a1a, look: 'furcap', quest: true, lvl: 30,
    hello: 'My grandfather traded furs here before there was a border. The carts still come down from Fort Garry, a hundred at a time, and you hear them for a day before you see them. Lately some of them do not arrive.' },
  { id: 'pem_customs', n: 'Collector Silas Freeman', t: 'U.S. Customs', x: -30, z: -235, ry: Math.PI, col: 0x22304a, hat: 0x141a2a, look: 'cap', quest: true, lvl: 30,
    hello: 'My job is to stop whiskey coming across the line. There is a great deal of whiskey, a great deal of line, and one of me.' },
  { id: 'pem_inn', sex: 'f', n: 'Madame Josette Gingras', t: 'Pembina House', x: -70, z: -225, ry: 0, col: 0x6a2a3a, hat: null, look: 'bonnet', vendor: true, lvl: 30,
    hello: 'Bannock, pemmican stew and tea. Sit by the stove. It is always cold here, even in August.' },
  { id: 'pem_priest', n: 'Father Lucien Belcourt', t: 'Assumption Mission', x: -30, z: -225, ry: 0, col: 0x1e1e22, hat: 0x111114, quest: true, lvl: 30,
    hello: 'The traders bring whiskey across the line and pour it into men who should be home with their families. I have buried too many of them this year.' },
  { id: 'pem_smith', n: 'Antoine Desjarlais', t: 'Cart Wright', x: -104, z: -214, ry: 0, col: 0x3a2a22, hat: 0x2a2018, lvl: 30, hello: 'A Red River cart is all wood and rawhide; not a nail in it. Your gear has nails. I fix those too.' },
];
const TRAINERS = [{ id: 'rr_mentor', n: 'Captain Ezra Holloway', t: 'Mentor of Every Calling', x: -30, z: 126, ry: Math.PI, col: 0x2a2a3a, hat: 0x1a1a24, lvl: 30,
  hello: 'Steamboat captain, back when the Red River had steamboats. I\'ll teach you any Calling. The river is too shallow for my boat now, and too deep for the cattle.' }];

// ---------------- monsters ----------------
const MOBS = {
  badger: { n: 'Prairie Badger', kind: 'beast', lvl: [10, 11], model: 'coyote', col: 0x6a6050, scale: 0.45, speed: 0.95, atk: 2.1, social: 6, aggro: 8 },
  locust: { n: 'Rocky Mountain Locust', kind: 'spider', lvl: [10, 11], model: 'spider', col: 0x7a7a30, scale: 0.6, speed: 1.15, atk: 2.0, social: 12, aggro: 10 },
  horsethief: { n: 'Horse Thief', kind: 'human', lvl: [11, 12], model: 'human', col: 0x5a4a3a, hat: 0x3a2a1a, kerchief: 0x4a2a20, ranged: 20, speed: 1.0, atk: 2.3, social: 14, aggro: 13 },
  greywolf: { n: 'Prairie Wolf', kind: 'beast', lvl: [11, 12], model: 'wolf', col: 0x9a8a70, speed: 1.1, atk: 2.2, social: 10, aggro: 11 },
  agassiz: { n: 'Lake Agassiz Drowned', kind: 'undead', lvl: [12, 13], model: 'wraith', col: 0x80a0c0, ranged: 20, speed: 0.95, atk: 2.4, social: 10, aggro: 12, school: 'shadow' },
  trader: { n: 'Whiskey Trader', kind: 'human', lvl: [13, 14], model: 'human', col: 0x4a3a30, hat: 0x2a2018, kerchief: 0x6a2a20, ranged: 22, speed: 1.0, atk: 2.4, social: 14, aggro: 14 },
  whiskeyjack: { n: 'Whiskey Jack Dumont', kind: 'human', lvl: [13, 13], model: 'human', col: 0x3a2a20, hat: 0x1a1410, kerchief: 0xa02a20, ranged: 24, elite: true, scale: 1.2, speed: 1.0, atk: 2.4, social: 16, aggro: 16, named: true },
  locustqueen: { n: 'The Locust Queen', kind: 'spider', lvl: [15, 15], model: 'spider', col: 0x8a8a20, glow: 0xd0ff40, elite: true, scale: 2.6, speed: 1.0, atk: 2.5, social: 20, aggro: 20, named: true },
  // rare creatures
  prairiefire: { n: 'The Prairie Fire', kind: 'undead', lvl: [11, 11], model: 'wraith', col: 0xff6020, scale: 1.6, ranged: 22, speed: 1.15, atk: 2.4, social: 4, aggro: 12, named: true, rare: true, school: 'fire' },
  mossyhorn: { n: 'Old Mossyhorn', kind: 'beast', lvl: [12, 12], model: 'coyote', col: 0x4a3020, scale: 1.9, speed: 1.05, atk: 2.4, social: 4, aggro: 8, named: true, rare: true },
  pembinawolf: { n: 'The Pembina Wolf', kind: 'beast', lvl: [14, 14], model: 'wolf', col: 0x3a3a3a, glow: 0xffd060, scale: 1.8, speed: 1.2, atk: 2.4, social: 4, aggro: 12, named: true, rare: true },
};
const NAMED = {
  whiskeyjack: { q: 2, ilb: 1, drops: 1, items: [
    { n: 'Whiskey Jack\'s Sash', s: 'waist', cls: 'drifter', q: 2, sfx: 'sidewinder' }, { n: 'Smuggler\'s Trade Gun', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' },
    { n: 'Hudson\'s Bay Blanket Coat', s: 'chest', cls: 'warden', q: 2, sfx: 'grit' }, { n: 'Flask of the Northern Line', s: 'trinket', cls: 'hexer', q: 2, sfx: 'prophet' }] },
  locustqueen: { q: 2, ilb: 2, drops: 2, items: [
    { n: 'Chitin Swarmplate', s: 'chest', cls: 'warden', q: 2, sfx: 'bulwark' }, { n: 'Wing of the Swarm', s: 'back', cls: 'lamplighter', q: 2, sfx: 'preacher' },
    { n: 'Plague-Year Almanac', s: 'trinket', cls: 'hexer', q: 2, sfx: 'prophet' }, { n: 'Thresher-Blade Scythe', s: 'weapon', cls: 'warden', q: 2, sfx: 'buffalo' },
    { n: 'Bonanza Rifle', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' }, { n: 'Locust-Leg Boots', s: 'feet', cls: 'drifter', q: 2, sfx: 'sidewinder' }] },
  prairiefire: { q: 2, ilb: 1, drops: 1, items: [
    { n: 'Ember of the Burning Grass', s: 'trinket', cls: 'lamplighter', q: 2, sfx: 'preacher' }, { n: 'Singed Leather Gloves', s: 'hands', cls: 'drifter', q: 2, sfx: 'sidewinder' }] },
  mossyhorn: { q: 2, ilb: 1, drops: 1, items: [
    { n: 'Mossyhorn\'s Horn Bow', s: 'weapon', cls: 'drifter', q: 2, sfx: 'hawk' }, { n: 'Buffalo Robe', s: 'back', cls: 'warden', q: 2, sfx: 'bulwark' }] },
  pembinawolf: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'Pembina Wolf Pelt', s: 'shoulders', cls: 'warden', q: 2, sfx: 'grit' }, { n: 'Fang of the Border', s: 'neck', cls: 'hexer', q: 2, sfx: 'prophet' }] },
};

// ---------------- quests ----------------
const at = (x, z) => ({ x, z, map: M });
const QUESTS = {
  mpls_red: { n: 'The Red River Valley', giver: 'mpls_boss', lvl: 10, req: [], at: at(0, 136), fin: true,
    text: 'The Northern Pacific is selling the Red River Valley to every Swede and Norwegian who gets off a boat, and half of them are coming through this city to get there. The land office at Fargo says something is going badly wrong out there. Take the train west and find Mr. Ryland.',
    obj: [{ k: 'talk', npc: 'rr_master', n: 1, d: 'Speak with Mr. Ryland at the Fargo land office' }], xp: 1200, money: 300, done: '' },
  rr_badgers: { n: 'Badgers on the Line', giver: 'rr_master', lvl: 10, req: [], at: at(-100, 220),
    text: 'Badgers are digging under the railroad embankment south of town, and one bad hole will put a train in the grass. Kill ten of them. They bite like bear traps, so mind your boots.',
    obj: [{ k: 'kill', mobs: ['badger'], n: 10, d: 'Prairie Badgers' }], xp: 1600, money: 450, gear: 'wrist', done: 'Ten. The section gang will fill the holes. The railroad thanks you, in its fashion.' },
  rr_locusts: { n: 'The Plague Years', giver: 'rr_farmer', lvl: 10, req: [], at: at(150, 80),
    text: 'The locusts came out of the west in seventy-three like a snowstorm made of teeth, and every summer since. These are bigger than any I\'ve seen, big as dogs, and they are chewing through the wheat across the river by Moorhead. Cross on the railroad bridge and kill ten.',
    obj: [{ k: 'kill', mobs: ['locust'], n: 10, d: 'Rocky Mountain Locusts' }], xp: 1600, money: 450, gear: 'chest', done: 'Ten! And a thousand more where they came from. But it\'s a start.' },
  rr_eggs: { n: 'Egg Pods', giver: 'rr_farmer', lvl: 11, req: [], at: at(150, 80),
    text: 'Every locust you kill has laid a hundred eggs in the ground first. The pods are in the field across the river, just under the dirt. Dig up eight and bring them to me to burn, or next summer will be worse.',
    obj: [{ k: 'pick', item: 'eggpod', n: 8, d: 'Locust Egg Pods' }], xp: 1400, money: 400, done: 'Into the stove they go. Every one is a hundred fewer.' },
  rr_wolves: { n: 'Prairie Wolves', giver: 'rr_store', lvl: 11, req: [], at: at(-120, -80),
    text: 'The prairie wolves north of town have a winter coat already, and the Minneapolis furriers pay well for them. Bring me five pelts. Watch yourself: they hunt in packs, and they are not shy of a man alone.',
    obj: [{ k: 'drop', mobs: ['greywolf'], ch: 0.7, item: 'Prairie Wolf Pelt', n: 5, d: 'Prairie Wolf Pelts' }], xp: 1700, money: 480, gear: 'legs', done: 'Thick and grey. Good pelts. These go on the next train east.' },
  rr_thieves: { n: 'Horse Thieves', giver: 'rr_master', lvl: 11, req: [], at: at(-60, 260),
    text: 'A gang of horse thieves runs stolen stock up and down the river and sells it on the other side of the line. They hide in the river woods south of town. A settler without a team is a settler without a crop. Run them off: eight of them.',
    obj: [{ k: 'kill', mobs: ['horsethief'], n: 8, d: 'Horse Thieves' }], xp: 1900, money: 500, gear: 'hands', done: 'Good. The settlers will get some of their teams back. The rest are across the line by now.' },
  rr_ridge: { n: 'The Beach Ridge', giver: 'rr_inn', lvl: 10, req: [], at: at(-270, -112), fin: true,
    text: 'A professor from the Survey has been living in a tent out on the gravel ridge at the west edge of the valley, digging for seashells. Seashells! He owes me two weeks\' board. Go and find him, and see if he\'s gone mad.',
    obj: [{ k: 'talk', npc: 'rr_prof', n: 1, d: 'Find Professor Whitlow on the beach ridge' }], xp: 1300, money: 300, done: '' },
  rr_drowned: { n: 'The Lake That Was', giver: 'rr_prof', lvl: 12, req: [], at: at(-260, -140),
    text: 'At night the old shore comes back. I have seen it: water to the horizon where the prairie should be, and figures walking up out of it onto this beach. Whatever drowned in Lake Agassiz is coming ashore. Put eight of them down before they walk east to the farms.',
    obj: [{ k: 'kill', mobs: ['agassiz'], n: 8, d: 'Lake Agassiz Drowned laid to rest' }], xp: 2000, money: 520, gear: 'shoulders', done: 'Extraordinary. Terrible, but extraordinary. I must write to the Survey at once. They will not believe a word.' },
  rr_pembina: { n: 'Up the Pembina Trail', giver: 'rr_master', lvl: 12, req: [], at: at(-70, -235), fin: true,
    text: 'Baptiste Larocque keeps the old trading post at Pembina, up the trail north along the river to the British line. He writes that his carts are disappearing and his customs man can\'t stop the whiskey. Ride north and see what you can do.',
    obj: [{ k: 'talk', npc: 'pem_boss', n: 1, d: 'Speak with Baptiste Larocque at Pembina' }], xp: 1500, money: 400, done: '' },
  // Pembina
  pem_traders: { n: 'Across the Line', giver: 'pem_customs', lvl: 12, req: [], at: at(-60, -300),
    text: 'The whiskey traders camp right on the border north of town, so they can step across whenever I come close. They sell rotgut to anybody with a coin or a fur and shoot anybody who asks questions. Break them up: eight of them.',
    obj: [{ k: 'kill', mobs: ['trader'], n: 8, d: 'Whiskey Traders' }], xp: 2000, money: 520, gear: 'head', done: 'Eight. The line is quieter. Their boss is still out there.' },
  pem_jack: { n: 'Whiskey Jack', giver: 'pem_customs', lvl: 13, req: ['pem_traders'], at: at(-80, -316),
    text: 'Whiskey Jack Dumont runs the trade on both sides of the line and laughs at the badge. He sits in a sod fort right on the border with his guns and his kegs. Take a posse and bring him in, or put him down.',
    obj: [{ k: 'kill', mobs: ['whiskeyjack'], n: 1, d: 'Whiskey Jack Dumont' }], xp: 2600, money: 1000, gq: 2, done: 'Whiskey Jack. Well. The government owes you more than I can pay, so take this and my thanks.' },
  pem_furs: { n: 'The Lost Carts', giver: 'pem_boss', lvl: 12, req: [], at: at(-30, -170),
    text: 'Three of my carts went into the river bottom south of town last week when something spooked the oxen, and the fur bales spilled all over. Bring me six before the river takes them. That is a winter\'s trapping for a dozen families.',
    obj: [{ k: 'pick', item: 'furbale', n: 6, d: 'Bales of Fur' }], xp: 1800, money: 500, done: 'Six bales. Some families will eat this winter, thanks to you.' },
  pem_jugs: { n: 'Trade Whiskey', giver: 'pem_priest', lvl: 13, req: [], at: at(-60, -300),
    text: 'Bring me six of the traders\' jugs. I will pour them out in front of the mission, where everybody can see, and maybe a few men will take the pledge.',
    obj: [{ k: 'drop', mobs: ['trader'], ch: 0.5, item: 'Jug of Trade Whiskey', n: 6, d: 'Jugs of Trade Whiskey' }], xp: 1900, money: 600, done: 'It smells like turpentine and gunpowder. God forgive the men who sell it.' },
  pem_queen: { n: 'The Locust Queen', giver: 'pem_boss', lvl: 14, req: ['pem_furs'], at: at(-200, -260),
    text: 'What spooked my oxen came out of the egg beds west of town, on the old lake bottom: a locust the size of a cart, with every locust in the valley flying around it like a cloud. The Métis call it the mother of the swarm. Bring friends and kill it, and maybe the valley gets a summer without the plague.',
    obj: [{ k: 'kill', mobs: ['locustqueen'], n: 1, d: 'The Locust Queen' }], xp: 3200, money: 1500, gq: 2, done: 'Mother of God. It is dead? Then the wheat may stand this year. You will be in every song sung at Pembina for fifty years.' },
};
const ORDER = ['mpls_red', 'rr_badgers', 'rr_locusts', 'rr_eggs', 'rr_ridge', 'rr_wolves', 'rr_thieves', 'rr_drowned', 'rr_pembina',
  'pem_traders', 'pem_furs', 'pem_jugs', 'pem_jack', 'pem_queen'];
D.RR_QUESTS = ORDER.slice();

// ---------------- the region ----------------
const giverFaction = {}; for (const q of Object.values(QUESTS)) if (q.giver.indexOf('mpls_') !== 0) giverFaction[q.giver] = 'valley';
W.defineRegion({
  id: M, n: 'The Red River Valley', home: 'Fargo', state: 'Dakota Territory', personage: 'settler', lvl: [10, 15], lon: -96.79, lat: 46.88,
  sky: { hor: 0xe0e4e8, top: 0x5a88c8, sun: 0xfff2dc, k: 0.3 }, noDust: true,
  height: W.redriverHeight, buildings: W.RR_BUILDINGS, streets: STREETS,
  start: { x: -60, z: 176 }, grave: { x: -100, z: 100 }, rail: { x: -60, z: 176, npc: 'rr_station' },
  labels: [['Fargo', -30, 100], ['Red River of the North', 70, -10], ['Moorhead', 120, 140], ['Pembina', -50, -190], ['The British Line', 0, -330], ['Bonanza Farm', -220, 20],
    ['The Beach Ridge', RIDGE_X, -60], ['Egg Beds', -200, -290], ['River Woods', -60, 290]],
  area(x, z) {
    if (Math.hypot(x + 30, z - 150) < 52) return 'Fargo';
    if (Math.hypot(x + 50, z + 228) < 44) return 'Pembina';
    if (W.RR_BRIDGEK(x, z) > 0.5) return 'Northern Pacific Bridge';
    if (Math.abs(x - rivX(z)) < 14) return 'Red River of the North';
    if (x > rivX(z)) return z > 20 && z < 200 ? 'Moorhead' : 'Clay County';
    if (Math.abs(x - RIDGE_X) < 24) return 'The Beach Ridge';
    if (Math.hypot(x + 200, z + 260) < 40) return 'Egg Beds';
    if (FIELDS.some(f => x > f[0] && x < f[2] && z > f[1] && z < f[3]) || Math.hypot(x + 200, z - 66) < 30) return 'Bonanza Farm';
    if (z < -290) return 'The British Line';
    return 'Cass County';
  },
  npcs: NPCS, trainers: TRAINERS, mobs: MOBS, named: NAMED,
  spawns: [['badger', -100, 220, 18, 8], ['badger', -150, 240, 10, 3],
    ['locust', 150, 80, 20, 8], ['locust', 180, 100, 12, 4],
    ['greywolf', -120, -80, 20, 7], ['greywolf', -170, -110, 12, 4],
    ['horsethief', -60, 260, 14, 8], ['horsethief', -90, 280, 8, 3],
    ['agassiz', -260, -140, 16, 8], ['agassiz', -280, -180, 10, 3],
    ['trader', -60, -300, 16, 8], ['trader', -110, -296, 8, 3], ['whiskeyjack', -80, -316, 2, 1], ['locustqueen', -200, -260, 2, 1],
    ['prairiefire', -200, -40, 4, 1], ['mossyhorn', -260, 210, 4, 1], ['pembinawolf', -160, -200, 4, 1]],
  picks: { eggpod: { hint: 'A finger-long pod of locust eggs, just under the dirt. Mr. Dalton wants it.' }, furbale: { hint: 'A rawhide-bound bale of beaver and mink. Baptiste Larocque wants it.' } },
  pickups: [['eggpod', 150, 80, 24, 10, 'Locust Egg Pod'], ['furbale', -30, -170, 16, 8, 'Bale of Fur']],
  nodes: [['sage', -150, 0, 60, 6], ['sage', 150, 80, 40, 4], ['copper', RIDGE_X, -100, 40, 4], ['silver', RIDGE_X, 100, 30, 3], ['ghost', -260, -140, 20, 3], ['ghost', -60, -300, 16, 2]],
  quests: QUESTS, order: ORDER,
  explore: [['Fargo', -30, 150, 34], ['The Northern Pacific Bridge', rivX(RAIL_Z), RAIL_Z, 12], ['Moorhead', 120, 150, 20], ['The Bonanza Farm', -200, 66, 22], ['The Beach Ridge', RIDGE_X + 10, -120, 18],
    ['The River Woods', -60, 260, 18], ['Pembina', -50, -228, 30], ['The British Line', -60, -310, 20], ['The Egg Beds', -200, -260, 18]],
  mailboxes: [{ x: -46, z: 132 }, { x: -50, z: -236 }], forge: { x: 0, z: 168, n: 'Fargo forge' },
  rails: [[M, 'minneapolis', 10]],
  repairers: ['rr_smith', 'pem_smith'],
  svc: { rr_store: ['vendor'], rr_inn: ['vendor'], pem_inn: ['vendor'], rr_station: ['travel'], rr_post: ['bank'], rr_smith: ['vendor'], pem_smith: ['vendor'], rr_mentor: ['trainer'] },
  notes: { rr_store: 'General store: tonics, coffee, sells your junk', rr_inn: 'Hotel: food and drink', pem_inn: 'Inn: food and drink', rr_station: 'Rail to Minneapolis', rr_post: 'Post office and mailbox',
    rr_smith: 'Repairs your gear', pem_smith: 'Repairs your gear', rr_mentor: 'Trains every Calling', rr_master: 'Quartermaster, Valley Settlers\' goods' },
  factions: { valley: { n: 'Red River Valley Settlers', d: 'The homesteaders, bonanza hands, railroad men, Métis carters and traders of the Red River of the North. Friendly or better opens the land office\'s goods.', qm: 'rr_master', start: 0 } },
  giverFaction,
  killRep: { badger: [['valley', 3]], locust: [['valley', 3]], horsethief: [['valley', 5]], greywolf: [['valley', 4]], agassiz: [['valley', 4]], trader: [['valley', 5]], whiskeyjack: [['valley', 120]], locustqueen: [['valley', 200]],
    prairiefire: [['valley', 40]], mossyhorn: [['valley', 40]], pembinawolf: [['valley', 40]] },
  factionGoods: { valley: [[4, 'back', 2, 12, 'Red River Sash Cloak', 1200], [5, 'trinket', 2, 13, 'Lake Agassiz Seashell', 1800], [6, 'weapon', 3, 15, 'Northern Pacific Rifle', 4200], [6, 'chest', 3, 15, 'Capote of the Carters', 4200]] },
  questRep: { pem_jack: 400, pem_queen: 600 },
});
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qredriver', 1, 'Proved Up on the Red', 'Complete every quest in the Red River Valley.', 20, 1, ch => D.RR_QUESTS.every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_redriver', 2, 'Flat as a Table', 'Visit Fargo, the Northern Pacific Bridge, Moorhead, the Bonanza Farm, the Beach Ridge, the River Woods, Pembina, the British Line and the Egg Beds.', 15, 9,
    ch => D.EXPLORE.filter(X => X[4] === M && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['locustqueen', 3, 'End of the Plague', 'Defeat the Locust Queen.', 15, 1, 'kill:locustqueen']);
  add(['rares_redriver', 3, 'Prairie Legends', 'Defeat the three rare creatures of the Red River Valley: the Prairie Fire, Old Mossyhorn and the Pembina Wolf.', 15, 3,
    ch => ['prairiefire', 'mossyhorn', 'pembinawolf'].filter(m => ch.ach && ch.ach.c && ch.ach.c['kill:' + m]).length]);
}

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
