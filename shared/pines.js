// SUNDOWN REACH - 0.39: the Pine Barrens of New Jersey, the City Slicker's second zone (levels 10 to 15), an hour south
// of New York by the Camden and Atlantic. A million acres of pitch pine and scrub oak on white sand, cedar swamps with
// water the color of tea, cranberry bogs, the Batsto iron furnace and its village (levels 10 to 12), the colliers' charcoal
// pits, the ghost towns of Ong's Hat and Martha Furnace, the Blue Hole that has no bottom, Apple Pie Hill and its fire
// tower, the Pine Robbers' hideout, the Mullica River down to Great Bay, and Leeds Point on the salt marsh, where Mother
// Leeds' thirteenth child flew up the chimney in 1735 (levels 12 to 15). Three rare creatures roam it. The upper Mullica
// can be waded; below Chestnut Neck it runs deep, and so does the bay.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const M = 'pines';

// ---------------- the ground ----------------
const mulZ = (x) => 150 + 20 * Math.sin(x / 90) + 6 * Math.sin(x / 33);
const RAIL_X = -170, LAKE = [-150, -140, 22], BLUEHOLE = [100, -60, 10], HILL = [-230, -230, 64];
const SWAMPS = [[60, -160, 46], [-40, 110, 36]], BOGS = [[-20, -60, 30, -20], [40, -10, 80, 20]];
W.PB_MULLICA = mulZ; W.PB_RAIL_X = RAIL_X; W.PB_LAKE = LAKE; W.PB_BLUEHOLE = BLUEHOLE; W.PB_HILL = HILL; W.PB_SWAMPS = SWAMPS; W.PB_BOGS = BOGS;
W.PB_WATER = { sea: 0.5, swamp: 0.8, bog: 1.05 };
// the bay comes in from the southeast corner, with salt marsh along its edge
W.PB_BAYK = (x, z) => ss(370, 410, x + z + noise(x / 40, z / 40) * 24);
W.PB_MARSHK = (x, z) => ss(310, 360, x + z + noise(x / 30, z / 30) * 20);
W.PB_SWAMPK = (x, z) => { let k = 0; for (const s of SWAMPS) k = Math.max(k, ss(s[2], s[2] * 0.55, Math.hypot(x - s[0], z - s[1]) + noise(x / 16, z / 16) * 8)); return k; };
const TOWNS = [[-110, -60, 56, 2.4], [220, 40, 46, 1.9]];
W.pinesHeight = function (x, z) {
  let h = 2.2 + 0.5 * noise(x / 70, z / 70) + 0.2 * noise(x / 20 + 4, z / 20) + 0.06 * noise(x / 6, z / 6);
  const dh = Math.hypot(x - HILL[0], z - HILL[1]); h += 14 * ss(HILL[2], 0, dh) * (0.8 + 0.2 * noise(x / 30, z / 30));
  for (const t of TOWNS) { const k = ss(t[2], t[2] * 0.6, Math.hypot(x - t[0], z - t[1])); h += (t[3] - h) * k; }
  h += (2.3 - h) * ss(7, 3, Math.abs(x - RAIL_X));
  // cedar swamps and cranberry bogs
  h += (0.5 + 0.15 * noise(x / 9, z / 9) - h) * W.PB_SWAMPK(x, z);
  for (const b of BOGS) { const k = ss(3, 0, Math.max(b[0] - x, x - b[2], b[1] - z, z - b[3])); h += (0.9 - h) * k; }
  // Batsto Lake and the Blue Hole
  const dl = Math.hypot(x - LAKE[0], z - LAKE[1]) + noise(x / 12, z / 12) * 4; h -= (h - 0.0) * ss(LAKE[2], LAKE[2] * 0.4, dl);
  const db = Math.hypot(x - BLUEHOLE[0], z - BLUEHOLE[1]); h -= (h + 6) * ss(BLUEHOLE[2], BLUEHOLE[2] * 0.5, db);
  // the salt marsh and Great Bay
  h += (0.65 + 0.2 * noise(x / 14, z / 14) - h) * W.PB_MARSHK(x, z);
  h -= (h + 4.5) * W.PB_BAYK(x, z);
  // the Mullica: shallow above Chestnut Neck, deep and wide below it
  const deep = ss(-20, 60, x), dr = Math.abs(z - mulZ(x));
  h -= (h - 0.0) * ss(9 + 7 * deep, 3 + 3 * deep, dr) * (1 - deep);
  h -= (h + 4.5) * ss(16, 6, dr) * deep;
  return h;
};
W.NOSWIM[M] = -2.6;

// ---------------- the hamlets ----------------
const BAT = [
  [-110, -112, 26, 18, 10, 'mansion', 'Ironmaster\'s Mansion', 's'],
  [-140, -75, 16, 12, 7, 'store', 'Batsto Store', 's'],
  [-80, -76, 14, 14, 12, 'furnace', 'Batsto Furnace', 's'],
  [-140, -45, 18, 12, 7, 'frame', 'Boarding House', 'n'],
  [-80, -46, 16, 12, 7, 'sawmill', 'Batsto Sawmill', 'n'],
  [-80, -20, 14, 10, 8, 'barn', 'Gristmill', 'n'],
  [-140, -18, 10, 8, 5, 'cabin', '', 'n'], [-125, -18, 10, 8, 5, 'cabin', '', 'n'], [-95, -18, 10, 8, 5, 'cabin', '', 'n'],
  [-158, -80, 10, 18, 6, 'depot', 'Pleasant Mills Station', 'w'],
];
const LEE = [
  [200, 26, 14, 10, 6, 'frame', 'Leeds Point Store', 's'],
  [240, 26, 16, 12, 7, 'hotel', 'Bayman\'s Inn', 's'],
  [200, 54, 12, 10, 6, 'church', 'Leeds Point Meeting House', 'n'],
  [240, 54, 16, 10, 5, 'shed', 'Oyster Shed', 'n'],
  [262, 20, 10, 8, 5, 'cabin', '', 's'], [178, 20, 10, 8, 5, 'cabin', '', 's'],
];
const RUINS = [
  [300, 40, 14, 10, 6, 'ruin', 'Leeds House', 'w'],
  [-250, 70, 12, 10, 5, 'ruin', 'Ong\'s Hat', 's'], [-236, 84, 10, 8, 5, 'ruin', '', 's'],
  [40, -250, 16, 12, 8, 'ruin', 'Martha Furnace', 's'], [62, -238, 10, 8, 5, 'ruin', '', 's'],
];
W.PB_BUILDINGS = BAT.concat(LEE, RUINS);
const STREETS = [{ x0: -160, x1: -60, z0: -65, z1: -55 }, { x0: -115, x1: -105, z0: -100, z1: -20 }, { x0: 180, x1: 262, z0: 35, z1: 45 }];
// the sand roads: Batsto to Leeds Point along the river, and the tracks to the charcoal pits and Apple Pie Hill
W.PB_ROAD = [[-60, -60], [-10, 0], [40, 40], [100, 70], [150, 56], [180, 42]];
W.PB_TRACKS = [[[-110, -100], [-100, -150], [-60, -190], [-40, -200]], [[-160, -60], [-200, -120], [-226, -200]], [[-40, -200], [10, -230], [36, -244]]];

// ---------------- people ----------------
const NPCS = [
  // Batsto
  { id: 'pin_master', n: 'Ironmaster Benjamin Crowell', t: 'Batsto Iron Works', x: -110, z: -100, ry: Math.PI, col: 0x2a2a34, hat: 0x18181e, look: 'tophat', quest: true, lvl: 30,
    hello: 'Batsto cast cannon for General Washington and stove plates for half of Philadelphia. The bog ore is running thin and the furnace runs cold most nights. Lately the cold has company.' },
  { id: 'pin_store', sex: 'f', n: 'Rebecca Sooy', t: 'Batsto Store', x: -140, z: -66, ry: Math.PI, col: 0x5a3a4a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 30,
    hello: 'Company store. Flour, coffee, cartridges, and scrip if you work for the furnace. Pineys trade me cranberries, charcoal and sphagnum moss. I trade back fair.' },
  { id: 'pin_inn', sex: 'f', n: 'Mrs. Abigail Cramer', t: 'Boarding House', x: -140, z: -54, ry: 0, col: 0x5a2a2a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 30,
    hello: 'A bed, a bowl of clam chowder and a fire. The furnace men all board here. Pay in coin and don\'t ask about the noises on the roof.' },
  { id: 'pin_smith', n: 'Caleb Ford', t: 'Founder and Smith', x: -90, z: -66, ry: Math.PI, col: 0x3a2a22, hat: null, lvl: 30, hello: 'I run the casting floor and mend anything iron. Bring me your gear before it falls apart.' },
  { id: 'pin_station', n: 'Lemuel Adams', t: 'Pleasant Mills Station', x: -166, z: -80, ry: -Math.PI / 2, col: 0x2d3e5a, hat: 0x1a2436, quest: true, lvl: 30,
    hello: 'The Camden and Atlantic stops here twice a day, when it feels like it. New York by way of Camden, and back.' },
  { id: 'pin_post', n: 'Josiah Weeks', t: 'Postmaster', x: -126, z: -66, ry: Math.PI, col: 0x3a3a4a, hat: 0x22222a, lvl: 30, talk: 'The mail comes on the train and goes out the same way. The box is on the store porch.' },
  // the pines
  { id: 'pin_collier', n: 'Old Hezekiah Bozarth', t: 'Collier', x: -40, z: -182, ry: 0, col: 0x2a2620, hat: 0x1a1814, quest: true, lvl: 30,
    hello: 'I burn charcoal for the furnace, same as my father and his. Twenty cords to a pit, ten days to burn, and you sit up every night so it don\'t flare. Lately I ain\'t the only one sitting up.' },
  { id: 'pin_warden', n: 'Fire Warden Asa Ridgway', t: 'Apple Pie Hill Tower', x: HILL[0] + 6, z: HILL[1] + 6, ry: Math.PI / 4, col: 0x4a3a2a, hat: 0x2a2018, quest: true, lvl: 30,
    hello: 'From up here you can see the whole of the Pines, clear to the bay on a good day. One spark in this country and forty thousand acres go up. So I watch.' },
  // Leeds Point
  { id: 'lee_boss', n: 'Captain Amos Somers', t: 'Leeds Point', x: 200, z: 33, ry: Math.PI, col: 0x22304a, hat: 0x141a2a, look: 'cap', quest: true, lvl: 30,
    hello: 'Baymen, oystermen and salt-hay cutters. We were here before the iron and we\'ll be here after it. Something else was here before us, and it never left.' },
  { id: 'lee_inn', sex: 'f', n: 'Mrs. Patience Johnson', t: 'Bayman\'s Inn', x: 240, z: 34, ry: Math.PI, col: 0x6a2a3a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 30,
    hello: 'Oysters, clams, stewed snapper and a bed that doesn\'t rock. Much.' },
  { id: 'lee_minister', n: 'Elder Nathaniel Leeds', t: 'Leeds Point Meeting', x: 200, z: 47, ry: 0, col: 0x1e1e22, hat: 0x111114, quest: true, lvl: 30,
    hello: 'My family has lived on this point since Daniel Leeds wrote his almanacs. You know the story, I expect. The thirteenth child. We would very much like it to be only a story.' },
  { id: 'lee_smith', n: 'Seth Higbee', t: 'Boatwright', x: 240, z: 47, ry: 0, col: 0x3a2a22, hat: null, lvl: 30, hello: 'I mend boats, nets and anything else with iron in it. Gear too.' },
];
const TRAINERS = [{ id: 'pin_mentor', n: 'Doctor Jonathan Haines', t: 'Mentor of Every Calling', x: -110, z: -70, ry: Math.PI, col: 0x2a3a2a, hat: 0x1a1a1a, look: 'tophat', lvl: 30,
  hello: 'Country doctor, schoolmaster, surveyor and justice of the peace. I can teach any Calling. Out here a man has to be everything.' }];

// ---------------- monsters ----------------
const MOBS = {
  boghound: { n: 'Bog Hound', kind: 'beast', lvl: [10, 11], model: 'wolf', col: 0x4a3a2a, speed: 1.1, atk: 2.1, social: 8, aggro: 9 },
  furnwraith: { n: 'Furnace Wraith', kind: 'undead', lvl: [11, 12], model: 'wraith', col: 0xff9050, ranged: 20, speed: 0.95, atk: 2.4, social: 10, aggro: 12, school: 'fire' },
  robbershade: { n: 'Pine Robber Shade', kind: 'undead', lvl: [11, 12], model: 'human', col: 0x5a6a5a, hat: 0x2a3a2a, kerchief: 0x3a4a3a, hunch: true, speed: 1.0, atk: 2.3, social: 12, aggro: 12 },
  mulliner: { n: 'Captain Joe Mulliner', kind: 'undead', lvl: [13, 13], model: 'human', col: 0x4a5a4a, hat: 0x1a2a1a, kerchief: 0x8a2a20, ranged: 22, elite: true, scale: 1.2, speed: 1.0, atk: 2.4, social: 16, aggro: 16, named: true },
  cedarspider: { n: 'Cedar Swamp Spider', kind: 'spider', lvl: [12, 13], model: 'spider', col: 0x3a2a1a, speed: 1.0, atk: 2.2, social: 10, aggro: 11 },
  smuggler: { n: 'Mullica Smuggler', kind: 'human', lvl: [12, 13], model: 'human', col: 0x3a3a4a, hat: 0x2a2a30, kerchief: 0x2a3a5a, ranged: 20, speed: 1.0, atk: 2.3, social: 14, aggro: 13 },
  devilkin: { n: 'Leeds Devilkin', kind: 'beast', lvl: [13, 14], model: 'bird', col: 0x5a1a14, speed: 1.15, atk: 2.3, social: 12, aggro: 13 },
  jerseydevil: { n: 'The Jersey Devil', kind: 'beast', lvl: [15, 15], model: 'bird', col: 0x3a1410, glow: 0xff4020, elite: true, scale: 2.6, speed: 1.2, atk: 2.5, social: 20, aggro: 20, named: true },
  // three rare creatures: one of each, a long time between sightings
  ghostbuck: { n: 'The Ghost Buck', kind: 'beast', lvl: [11, 11], model: 'coyote', col: 0xe8e8e0, glow: 0xb0d0ff, scale: 1.5, speed: 1.25, atk: 2.2, social: 4, aggro: 8, named: true, rare: true },
  bluelurker: { n: 'The Blue Hole Lurker', kind: 'spider', lvl: [12, 12], model: 'spider', col: 0x2a4a6a, glow: 0x60a0ff, scale: 1.7, speed: 1.0, atk: 2.3, social: 6, aggro: 12, named: true, rare: true },
  ironjack: { n: 'Iron Jack', kind: 'human', lvl: [14, 14], model: 'human', col: 0x4a4440, hat: 0x2a2624, scale: 1.5, speed: 0.95, atk: 2.4, social: 6, aggro: 12, named: true, rare: true },
};
const NAMED = {
  mulliner: { q: 2, ilb: 1, drops: 1, items: [
    { n: 'Mulliner\'s Hanging Rope', s: 'waist', cls: 'hexer', q: 2, sfx: 'prophet' }, { n: 'Pine Robber\'s Fusil', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' },
    { n: 'Tory Captain\'s Coat', s: 'chest', cls: 'drifter', q: 2, sfx: 'sidewinder' }, { n: 'Saber of the Mullica Raids', s: 'weapon', cls: 'warden', q: 2, sfx: 'grit' }] },
  jerseydevil: { q: 2, ilb: 2, drops: 2, items: [
    { n: 'Wing-Leather Mantle', s: 'shoulders', cls: 'drifter', q: 2, sfx: 'sidewinder' }, { n: 'Thirteenth Child\'s Talisman', s: 'trinket', cls: 'hexer', q: 2, sfx: 'prophet' },
    { n: 'Hoofbreaker Maul', s: 'weapon', cls: 'warden', q: 2, sfx: 'buffalo' }, { n: 'Leeds Almanac', s: 'trinket', cls: 'lamplighter', q: 2, sfx: 'preacher' },
    { n: 'Devil-Hunter\'s Rifle', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' }, { n: 'Scorched Bayman\'s Boots', s: 'feet', cls: 'warden', q: 2, sfx: 'bulwark' }] },
  ghostbuck: { q: 2, ilb: 1, drops: 1, items: [
    { n: 'Antler of the Ghost Buck', s: 'trinket', cls: 'lamplighter', q: 2, sfx: 'preacher' }, { n: 'Pale Hide Leggings', s: 'legs', cls: 'drifter', q: 2, sfx: 'sidewinder' }] },
  bluelurker: { q: 2, ilb: 1, drops: 1, items: [
    { n: 'Bottomless Eye', s: 'trinket', cls: 'hexer', q: 2, sfx: 'prophet' }, { n: 'Blue Silk Wraps', s: 'wrist', cls: 'lamplighter', q: 2, sfx: 'preacher' }] },
  ironjack: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'Bog Iron Gauntlets', s: 'hands', cls: 'warden', q: 2, sfx: 'bulwark' }, { n: 'Furnace-Hot Revolver', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' }] },
};

// ---------------- quests ----------------
const at = (x, z) => ({ x, z, map: M });
const QUESTS = {
  nyc_pines: { n: 'The Pine Barrens', giver: 'nyc_mayor', lvl: 10, req: [], at: at(-110, -100), fin: true,
    text: 'The ironmaster at Batsto, in the Pine Barrens of New Jersey, writes that his furnace men are vanishing and asks the city for help. New York owes Batsto for every stove in the Five Points. Take the train south from the depot and find Benjamin Crowell.',
    obj: [{ k: 'talk', npc: 'pin_master', n: 1, d: 'Speak with Ironmaster Crowell at Batsto' }], xp: 1200, money: 300, done: '' },
  pin_hounds: { n: 'Bog Hounds', giver: 'pin_master', lvl: 10, req: [], at: at(-40, 20),
    text: 'Feral hounds run in packs in the pines east of the village, between here and the cranberry bogs. They have pulled down two mules and a boy who went for the cows. Kill ten of them.',
    obj: [{ k: 'kill', mobs: ['boghound'], n: 10, d: 'Bog Hounds' }], xp: 1600, money: 450, gear: 'wrist', done: 'Ten. The pickers can go out to the bogs again. Tell the boy\'s mother, if you pass her. She\'ll want to thank you.' },
  pin_ore: { n: 'Bog Ore', giver: 'pin_smith', lvl: 10, req: [], at: at(-20, -100),
    text: 'Bog iron grows in the stream beds, like a crop: the water carries the iron and the bog makes it rock again every twenty years. The diggers won\'t go out since the hounds came. Bring me eight lumps from the streams south of the bogs.',
    obj: [{ k: 'pick', item: 'bogore', n: 8, d: 'Lumps of Bog Ore' }], xp: 1300, money: 400, done: 'Good red ore. Enough for a heat. Maybe the furnace will stay warm tonight.' },
  pin_wraiths: { n: 'Cold Furnace', giver: 'pin_master', lvl: 11, req: [], at: at(40, -250),
    text: 'Martha Furnace, south of here, went cold thirty years ago and the village went with it. Now the founders who died at its hearth are walking out of the ruins, burning, and heading for my furnace as if it were theirs. Put eight of them out.',
    obj: [{ k: 'kill', mobs: ['furnwraith'], n: 8, d: 'Furnace Wraiths' }], xp: 1800, money: 480, gear: 'chest', done: 'Thank you. Martha Furnace was a hard place. They say the ironmaster there worked men until they dropped into the casting sand.' },
  pin_collier: { n: 'The Collier', giver: 'pin_master', lvl: 10, req: [], at: at(-40, -182), fin: true,
    text: 'Old Hezekiah Bozarth burns my charcoal at the pits down the south track. He hasn\'t brought a load in a week. Go and see what\'s keeping him.',
    obj: [{ k: 'talk', npc: 'pin_collier', n: 1, d: 'Find Old Hezekiah at the charcoal pits' }], xp: 1100, money: 250, done: '' },
  pin_robbers: { n: 'The Pine Robbers', giver: 'pin_collier', lvl: 11, req: [], at: at(-220, -120),
    text: 'In the war, the Pine Robbers hid in these woods and murdered anybody with a Patriot neighbor. They hanged their captain in Burlington in eighty-one. They didn\'t stay hanged. They come out of the old sand caves west of Batsto and stamp my pits out every night. Lay eight of them down.',
    obj: [{ k: 'kill', mobs: ['robbershade'], n: 8, d: 'Pine Robber Shades' }], xp: 1800, money: 480, gear: 'legs', done: 'Quiet for once. Their captain\'s still out there, I\'d wager. Joe Mulliner never could keep away from a fight.' },
  pin_mulliner: { n: 'Captain Joe Mulliner', giver: 'pin_collier', lvl: 12, req: ['pin_robbers'], at: at(-232, -130),
    text: 'Joe Mulliner, King of the Pine Robbers. Danced at every frolic in the county with a price on his head, and swung for it. Now he holds court in the sand caves west of the village. Bring a posse, and put him in the ground for good.',
    obj: [{ k: 'kill', mobs: ['mulliner'], n: 1, d: 'Captain Joe Mulliner' }], xp: 2400, money: 900, gq: 2, done: 'Hanged twice, now. Third time, I\'ll fetch the preacher myself. Here, take this, and go tell Crowell his charcoal\'s coming.' },
  pin_tower: { n: 'Apple Pie Hill', giver: 'pin_store', lvl: 10, req: [], at: at(HILL[0] + 6, HILL[1] + 6), fin: true,
    text: 'Asa Ridgway keeps the fire tower on Apple Pie Hill, the highest ground in the Pines, up the west track past the station. He orders flour and lamp oil and never comes down to fetch it. Take him this sack, and look around while you\'re up there. They say you can see the ocean.',
    obj: [{ k: 'talk', npc: 'pin_warden', n: 1, d: 'Bring the supplies to Asa Ridgway at the fire tower' }], xp: 1400, money: 350, done: 'Bless you. Look there: the Blue Hole, that black eye east of the bogs. Nobody has found the bottom. And the white deer, if you\'re lucky. Don\'t shoot it. Or do, I suppose, if it charges.' },
  pin_leeds: { n: 'Down the Mullica', giver: 'pin_master', lvl: 12, req: [], at: at(200, 33), fin: true,
    text: 'Captain Amos Somers at Leeds Point, where the Mullica meets the bay, sent word of something on the marsh that kills cattle and screams like a woman. Take the sand road east along the river. He\'ll want a rider who has seen the Pines and lived.',
    obj: [{ k: 'talk', npc: 'lee_boss', n: 1, d: 'Speak with Captain Somers at Leeds Point' }], xp: 1500, money: 400, done: '' },
  // Leeds Point
  lee_smugglers: { n: 'Chestnut Neck', giver: 'lee_boss', lvl: 12, req: [], at: at(120, 130),
    text: 'Smugglers camp on the river at Chestnut Neck, where the privateers hid in the war. They run rum and stolen cloth past the revenue cutters and shoot any bayman who gets curious. Break them up: eight of them.',
    obj: [{ k: 'kill', mobs: ['smuggler'], n: 8, d: 'Mullica Smugglers' }], xp: 2000, money: 520, gear: 'hands', done: 'The river\'s ours again. My nephew can tong oysters without being shot at.' },
  lee_spiders: { n: 'The Cedar Swamp', giver: 'lee_inn', lvl: 12, req: [], at: at(60, -160),
    text: 'The cedar cutters won\'t go into the big swamp north of the river any more. Spiders the size of a washtub nest in the white cedars and drop on anybody who comes under them. Kill ten, and the cutters will buy you supper for a year.',
    obj: [{ k: 'kill', mobs: ['cedarspider'], n: 10, d: 'Cedar Swamp Spiders' }], xp: 2000, money: 520, gear: 'shoulders', done: 'Ten! I\'ll tell the cutters. They pay in cedar shingles, mind.' },
  lee_devilkins: { n: 'Devilkins', giver: 'lee_minister', lvl: 13, req: [], at: at(250, 110),
    text: 'Little winged things with hooves and the faces of horses have been coming up out of the salt marsh south of the point. The children call them devilkins. They kill chickens and sheep and lately a calf. Drive them off: ten of them.',
    obj: [{ k: 'kill', mobs: ['devilkin'], n: 10, d: 'Leeds Devilkins' }], xp: 2200, money: 560, gear: 'head', done: 'Ten. I pray that is enough to bring the mother out. God forgive me for praying it.' },
  lee_hooves: { n: 'Cloven Hooves', giver: 'lee_minister', lvl: 13, req: [], at: at(250, 110),
    text: 'Bring me six of their hooves. I mean to show the Philadelphia men who laugh at us that the creature on this point is no tale for children.',
    obj: [{ k: 'drop', mobs: ['devilkin'], ch: 0.5, item: 'Cloven Hoof', n: 6, d: 'Cloven Hooves' }], xp: 2000, money: 600, done: 'Let them laugh now.' },
  lee_bible: { n: 'The Leeds Bible', giver: 'lee_boss', lvl: 13, req: [], at: at(288, 40),
    text: 'Mother Leeds\' house still stands, what\'s left of it, on the marsh east of the point. The family Bible was never taken out. It would have all thirteen names written in it, and some say the last name is how you put the thing to rest. Fetch it, if you have the stomach.',
    obj: [{ k: 'pick', item: 'leedsbible', n: 1, d: 'The Leeds Family Bible' }], xp: 1800, money: 500, done: 'Twelve names, and a thirteenth scratched out so hard the page is torn. Well. Nathaniel will want to see this.' },
  lee_devil: { n: 'The Jersey Devil', giver: 'lee_minister', lvl: 14, req: ['lee_devilkins'], at: at(300, 40),
    text: 'It has come back to the house it was born in. Horse\'s head, bat\'s wings, cloven hooves and a scream you will hear in your sleep for the rest of your life. Take a posse to the Leeds house on the marsh, and finish what my family could not.',
    obj: [{ k: 'kill', mobs: ['jerseydevil'], n: 1, d: 'The Jersey Devil' }], xp: 3200, money: 1500, gq: 2, done: 'A hundred and forty years. A hundred and forty years we have lived with that thing on our name. I have no words. Take this, and take the thanks of every Leeds who ever lived.' },
};
const ORDER = ['nyc_pines', 'pin_hounds', 'pin_ore', 'pin_tower', 'pin_collier', 'pin_wraiths', 'pin_robbers', 'pin_mulliner', 'pin_leeds',
  'lee_smugglers', 'lee_spiders', 'lee_devilkins', 'lee_hooves', 'lee_bible', 'lee_devil'];
D.PB_QUESTS = ORDER.slice();

// ---------------- the region ----------------
const giverFaction = {}; for (const q of Object.values(QUESTS)) if (q.giver.indexOf('nyc_') !== 0) giverFaction[q.giver] = 'pineys';
W.defineRegion({
  id: M, n: 'The Pine Barrens', home: 'Batsto', state: 'New Jersey', personage: 'cityslicker', lvl: [10, 15], lon: -74.65, lat: 39.65,
  sky: { hor: 0xe0e4e0, top: 0x5a88c0, sun: 0xfff2dc, k: 0.3 }, noDust: true,
  height: W.pinesHeight, buildings: W.PB_BUILDINGS, streets: STREETS,
  start: { x: -167, z: -78 }, grave: { x: -150, z: -20 }, rail: { x: -167, z: -78, npc: 'pin_station' },
  labels: [['Batsto', -110, -10], ['Mullica River', -60, 170], ['Leeds Point', 220, 0], ['Great Bay', 290, 200], ['Apple Pie Hill', HILL[0], HILL[1] - 40], ['The Blue Hole', BLUEHOLE[0], BLUEHOLE[1] - 18],
    ['Cedar Swamp', SWAMPS[0][0], SWAMPS[0][1]], ['Cranberry Bogs', 30, -40], ['Martha Furnace', 40, -280], ['Ong\'s Hat', -250, 50], ['Chestnut Neck', 120, 120], ['The Charcoal Pits', -40, -214], ['Sand Caves', -232, -150]],
  area(x, z) {
    if (Math.hypot(x + 110, z + 60) < 54) return 'Batsto';
    if (Math.hypot(x - 220, z - 40) < 44) return 'Leeds Point';
    if (W.PB_BAYK(x, z) > 0.5) return 'Great Bay';
    if (W.PB_MARSHK(x, z) > 0.5) return 'The Salt Marsh';
    if (Math.abs(z - mulZ(x)) < (x > 20 ? 16 : 9)) return 'Mullica River';
    if (Math.hypot(x - HILL[0], z - HILL[1]) < 40) return 'Apple Pie Hill';
    if (Math.hypot(x - BLUEHOLE[0], z - BLUEHOLE[1]) < BLUEHOLE[2] + 6) return 'The Blue Hole';
    if (W.PB_SWAMPK(x, z) > 0.5) return 'Cedar Swamp';
    if (BOGS.some(b => x > b[0] - 3 && x < b[2] + 3 && z > b[1] - 3 && z < b[3] + 3)) return 'Cranberry Bogs';
    if (Math.hypot(x - 46, z + 246) < 30) return 'Martha Furnace';
    if (Math.hypot(x + 244, z - 76) < 26) return 'Ong\'s Hat';
    if (Math.hypot(x - 120, z - 130) < 24) return 'Chestnut Neck';
    if (Math.hypot(x + 40, z + 196) < 22) return 'The Charcoal Pits';
    if (Math.hypot(x + 226, z + 126) < 26) return 'Sand Caves';
    return 'The Pines';
  },
  npcs: NPCS, trainers: TRAINERS, mobs: MOBS, named: NAMED,
  spawns: [['boghound', -40, 20, 20, 8], ['boghound', 10, 50, 14, 4],
    ['furnwraith', 40, -250, 14, 7], ['furnwraith', 70, -262, 8, 3],
    ['robbershade', -220, -120, 16, 8], ['robbershade', -196, -146, 10, 3], ['mulliner', -232, -130, 2, 1],
    ['cedarspider', 60, -160, 20, 8], ['cedarspider', 30, -130, 10, 4],
    ['smuggler', 120, 130, 14, 8], ['smuggler', 150, 120, 8, 3],
    ['devilkin', 250, 110, 18, 8], ['devilkin', 280, 70, 12, 4], ['jerseydevil', 304, 52, 2, 1],
    ['ghostbuck', -268, -40, 4, 1], ['bluelurker', 100, -76, 2, 1], ['ironjack', 70, -280, 2, 1]],
  picks: { bogore: { hint: 'A rust-red lump of bog iron from the stream bed. Caleb Ford wants it.' }, leedsbible: { hint: 'A swollen, mildewed family Bible. Captain Somers wants it.' } },
  pickups: [['bogore', -20, -100, 24, 10, 'Lump of Bog Ore'], ['leedsbible', 288, 40, 1, 1, 'The Leeds Family Bible']],
  nodes: [['copper', 40, -250, 30, 4], ['sage', -60, 60, 60, 6], ['sage', 120, -20, 40, 4], ['silver', HILL[0], HILL[1], 30, 4], ['ghost', -220, -120, 20, 3], ['ghost', 300, 40, 16, 2]],
  quests: QUESTS, order: ORDER,
  explore: [['Batsto', -110, -60, 34], ['Apple Pie Hill', HILL[0], HILL[1], 16], ['The Blue Hole', BLUEHOLE[0], BLUEHOLE[1] - 14, 10], ['The Cranberry Bogs', 30, -30, 20], ['Martha Furnace', 46, -246, 16],
    ['Ong\'s Hat', -244, 76, 14], ['The Charcoal Pits', -40, -196, 14], ['Chestnut Neck', 120, 130, 16], ['Leeds Point', 220, 40, 30], ['The Leeds House', 300, 40, 12]],
  mailboxes: [{ x: -126, z: -68 }, { x: 214, z: 33 }], forge: { x: -60, z: -78, n: 'Batsto furnace yard' },
  rails: [[M, 'nyc', 10]],
  repairers: ['pin_smith', 'lee_smith'],
  svc: { pin_store: ['vendor'], pin_inn: ['vendor'], lee_inn: ['vendor'], pin_station: ['travel'], pin_post: ['bank'], pin_smith: ['vendor'], lee_smith: ['vendor'], pin_mentor: ['trainer'] },
  notes: { pin_store: 'Company store: tonics, coffee, sells your junk', pin_inn: 'Boarding house: food and drink', lee_inn: 'Inn: food and drink', pin_station: 'Rail to New York', pin_post: 'Post office and mailbox',
    pin_smith: 'Repairs your gear', lee_smith: 'Repairs your gear', pin_mentor: 'Trains every Calling', pin_master: 'Quartermaster, Pineys\' goods' },
  factions: { pineys: { n: 'The Pineys', d: 'The colliers, cranberry pickers, furnace men, cedar cutters and baymen of the Pine Barrens. Folk in the cities laugh at them. Friendly or better opens the ironmaster\'s goods.', qm: 'pin_master', start: 0 } },
  giverFaction,
  killRep: { boghound: [['pineys', 3]], furnwraith: [['pineys', 4]], robbershade: [['pineys', 4]], mulliner: [['pineys', 120]], cedarspider: [['pineys', 4]], smuggler: [['pineys', 5]], devilkin: [['pineys', 5]], jerseydevil: [['pineys', 200]],
    ghostbuck: [['pineys', 40]], bluelurker: [['pineys', 40]], ironjack: [['pineys', 40]] },
  factionGoods: { pineys: [[4, 'back', 2, 12, 'Collier\'s Smoke-Dark Cloak', 1200], [5, 'trinket', 2, 13, 'Cranberry Glass Charm', 1800], [6, 'weapon', 3, 15, 'Batsto Cannon-Iron Rifle', 4200], [6, 'chest', 3, 15, 'Pine Barrens Hunting Coat', 4200]] },
  questRep: { pin_mulliner: 400, lee_devil: 600 },
});
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qpines', 1, 'Piney', 'Complete every quest in the Pine Barrens.', 20, 1, ch => D.PB_QUESTS.every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_pines', 2, 'Lost in the Pines', 'Visit Batsto, Apple Pie Hill, the Blue Hole, the Cranberry Bogs, Martha Furnace, Ong\'s Hat, the Charcoal Pits, Chestnut Neck, Leeds Point and the Leeds House.', 15, 10,
    ch => D.EXPLORE.filter(X => X[4] === M && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['jerseydevil', 3, 'The Thirteenth Child', 'Defeat the Jersey Devil.', 15, 1, 'kill:jerseydevil']);
  add(['rares_pines', 3, 'Something in the Pines', 'Defeat the three rare creatures of the Pine Barrens: the Ghost Buck, the Blue Hole Lurker and Iron Jack.', 15, 3,
    ch => ['ghostbuck', 'bluelurker', 'ironjack'].filter(m => ch.ach && ch.ach.c && ch.ach.c['kill:' + m]).length]);
}

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
