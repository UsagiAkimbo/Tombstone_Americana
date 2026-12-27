// SUNDOWN REACH - 0.47: Little Egypt, the Outlaw's third zone (levels 15 to 20), at the bottom of Illinois where the Ohio
// meets the Mississippi, at the end of the Illinois Central line from Chicago. The Shawnee Hills (levels 15 to 17): Makanda
// on the railroad, the sandstone of Giant City and the Garden of the Gods, the Illinois Iron Furnace, and the gang of
// queer shovers who print the bad money the canyon coiners up north only passed. The Ohio, deep and wide, crossable only by
// ferry or on the low-water bars: Cave-in-Rock, where the river pirates of the old days still keep their hole in the
// bluff, and Fort Massac, contested ground. Cairo (levels 17 to 20), behind its levees at the meeting of the rivers;
// the Cache River swamp; Plug's Bar, where Colonel Plug still sinks boats; and the Sunk Lands, where the New Madrid
// earthquake that ran the Mississippi backward sleeps under the cracked ground (the world boss).
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const M = 'littleegypt';

// ---------------- the ground ----------------
const ohioZ = (x) => 62 + (340 - x) * 0.27 + 9 * Math.sin(x / 55);     // the Ohio's middle, flowing west to Cairo
const missX = (z) => -262 + 10 * Math.sin(z / 60);                     // the Mississippi's middle, flowing south
const OH = 20, MW = 20, WY = 0.8;
const CAVE = [215, 52];           // the hole in the bluff
const BAR = [-70, ohioZ(-70)];    // Plug's Bar: a towhead in the Ohio, joined to the Illinois bank at low water
const MASSAC = [30, 100, 28];     // Fort Massac, contested ground
const SWAMP = [-50, 85, 38];      // the Cache River swamp
const SUNK = [-190, 5, 36];       // the Sunk Lands
const GARDEN = [150, -210];       // the Garden of the Gods
const GIANT = [-20, -140];        // Giant City
W.LE_OHIO = ohioZ; W.LE_MISS = missX; W.LE_WATER = WY; W.LE_BAR = BAR; W.LE_CAVE = CAVE; W.LE_MASSAC = MASSAC; W.LE_SWAMP = SWAMP; W.LE_SUNK = SUNK; W.LE_GARDEN = GARDEN; W.LE_GIANT = GIANT;
const dO = (x, z) => ohioZ(x) - z;                // + north of the Ohio's middle (Illinois), - south (Kentucky)
const dM = (x, z) => x - missX(z);                // + east of the Mississippi's middle (Illinois), - west (Missouri)
const ohk = (x, z) => ss(missX(z) - 16, missX(z) + 4, x);   // the Ohio ends where it joins the Mississippi at Cairo
W.LE_RIVERD = (x, z) => Math.min(ohk(x, z) > 0.5 ? Math.abs(dO(x, z)) : 999, Math.abs(dM(x, z)));
// the sandstone bluff of Cave-in-Rock along the Illinois bank
W.LE_BLUFF = (x, z) => ss(168, 186, x) * ss(282, 264, x) * ss(24, 30, dO(x, z)) * ss(92, 62, dO(x, z));
W.LE_SWAMPK = (x, z) => ss(SWAMP[2], SWAMP[2] - 12, Math.hypot(x - SWAMP[0], z - SWAMP[1]) + noise(x / 18, z / 18) * 6);
W.LE_SUNKK = (x, z) => ss(SUNK[2], SUNK[2] - 12, Math.hypot(x - SUNK[0], z - SUNK[1]));
W.LE_GARDENK = (x, z) => ss(64, 40, Math.hypot(x - GARDEN[0], z - GARDEN[1]) + noise(x / 20, z / 20) * 8);
W.LE_BARK = (x, z) => ss(7, 4, Math.abs(x - BAR[0])) * ss(3, -3, z - BAR[1]);
const HUBS = [[-110, -210, 50, 7.0], [-170, 140, 40, 2.6], [240, -62, 22, 6.6], [80, -258, 14, 6.4], [148, 80, 14, 2.2], [-140, 26, 16, 2.4], [MASSAC[0], MASSAC[1], MASSAC[2] + 4, 2.6]];
W.littleegyptHeight = function (x, z) {
  let h = 2.4 + 0.3 * noise(x / 13 + 3, z / 13);
  // the Shawnee Hills to the north; bottomland toward the rivers; the hills of Kentucky and the bluffs of Missouri across them
  const hk = ss(60, -70, z); h += Math.max(0, hk * (5 + 4 * noise(x / 70, z / 70) + 2.5 * noise(x / 23 + 5, z / 23)));
  h += 5 * ohk(x, z) * ss(0, -40, dO(x, z)) * (0.6 + 0.4 * noise(x / 40, z / 40)); h += 6 * ss(0, -40, dM(x, z)) * (0.6 + 0.4 * noise(x / 40 + 7, z / 40));
  // the Garden of the Gods: a sandstone ridge over the hills
  h += (15 + 2 * noise(x / 11, z / 11) - h) * W.LE_GARDENK(x, z);
  // the river banks run down to mud, and Cairo's levees hold the rivers off the town
  const rd = W.LE_RIVERD(x, z); h += (1.6 - h) * ss(36, 22, rd);
  const lv = ss(20, 60, z) * ss(-90, -120, x) * (ss(25, 28, dO(x, z)) * ss(34, 31, dO(x, z)) + ss(25, 28, dM(x, z)) * ss(34, 31, dM(x, z)) * ss(200, 180, z));
  h += 2.6 * Math.min(1, lv);
  // Cave-in-Rock: the bluff, and the hole in it
  h += 11 * W.LE_BLUFF(x, z);
  h += (2.6 - h) * ss(12, 9, Math.abs(x - CAVE[0])) * ss(20, 24, dO(x, z)) * ss(54, 48, dO(x, z));
  for (const t of HUBS) h += (t[3] - h) * ss(t[2], t[2] * 0.6, Math.hypot(x - t[0], z - t[1]));
  // the Cache River swamp: a foot of black water over the cypress knees
  h += (0.45 + 0.1 * noise(x / 15, z / 15) - h) * W.LE_SWAMPK(x, z);
  // the Sunk Lands: cracked ground and pools where the earthquake dropped it
  const sk = W.LE_SUNKK(x, z); h += (1.3 - h) * sk; h -= 1.0 * sk * ss(0.25, 0.6, noise(x / 9, z / 9));
  // the rivers: deep, but for Plug's Bar at low water and its towhead
  const bark = W.LE_BARK(x, z);
  h -= (h + 4.5) * ss(OH + 6, OH - 2, Math.abs(dO(x, z))) * (1 - bark) * ohk(x, z); h += (0.45 - h) * bark * ss(OH + 4, OH - 2, Math.abs(dO(x, z)));
  h -= (h + 4.5) * ss(MW + 6, MW - 2, Math.abs(dM(x, z)));
  h += (2.0 + 0.2 * noise(x / 5, z / 5) - h) * ss(10, 6, Math.hypot(x - BAR[0], z - BAR[1]));
  return h;
};
W.NOSWIM[M] = -2.0;
(W.CONTESTED = W.CONTESTED || {})[M] = [{ n: 'Fort Massac', x: MASSAC[0], z: MASSAC[1], r: MASSAC[2] }];

// ---------------- the settlements ----------------
const MAKANDA = [
  [-160, -222, 18, 12, 7, 'depot', 'Illinois Central Depot', 's'],
  [-125, -222, 16, 12, 7, 'store', 'Makanda General Store', 's'],
  [-95, -222, 14, 12, 6, 'frame', 'U.S. Secret Service', 's'],
  [-65, -222, 16, 12, 8, 'church', 'Makanda Baptist Church', 's'],
  [-125, -198, 14, 12, 6, 'smithy', 'Makanda Smithy', 'n'],
  [-95, -198, 16, 12, 7, 'frame', 'Boarding House', 'n'],
  [-65, -198, 12, 10, 6, 'frame', 'Cobb House', 'n'],
  [-30, -232, 10, 8, 5, 'cabin', '', 's'], [-38, -186, 10, 8, 5, 'cabin', '', 'n'], [-190, -190, 10, 8, 5, 'cabin', '', 'n'],
  [80, -262, 10, 8, 5, 'cabin', 'Hermit\'s Cabin', 's'],
  [240, -72, 14, 14, 11, 'furnace', 'Illinois Iron Furnace', 's'],
  [216, -58, 12, 10, 5, 'shed', 'Charcoal House', 's'],
];
const RIVER = [
  [148, 75, 12, 10, 5, 'cabin', 'Ford\'s Ferry House', 's'],
  [70, 82, 10, 8, 4, 'ruin', 'Massac Blockhouse', 's'],
  [-140, 20, 10, 8, 4, 'shed', 'Survey Camp', 's'],
];
const CAIRO = [
  [-195, 128, 16, 12, 9, 'hotel', 'Halliday House', 's'],
  [-170, 128, 14, 12, 7, 'frame', 'Levee Board', 's'],
  [-145, 128, 16, 12, 7, 'brickrow', 'Cairo Custom House', 's'],
  [-195, 152, 16, 12, 7, 'warehouse', 'Ohio Levee Warehouse', 'n'],
  [-170, 152, 14, 12, 6, 'smithy', 'Cairo Smithy', 'n'],
  [-145, 152, 14, 12, 8, 'shopfront', 'Commercial Avenue', 'n'],
];
W.LE_BUILDINGS = MAKANDA.concat(RIVER, CAIRO);
const STREETS = [{ x0: -175, x1: -50, z0: -214, z1: -206 }, { x0: -208, x1: -132, z0: 136, z1: 144 }];
// the sandstone pillars of the Garden of the Gods and the joints of Giant City block your way
const ROCKS = [[136, -222, 5, 4, 9], [160, -232, 4, 5, 11], [172, -205, 5, 5, 8], [150, -196, 4, 3, 10], [126, -200, 3, 4, 7], [164, -180, 4, 4, 9],
  [-36, -150, 10, 6, 7], [-20, -150, 10, 6, 8], [-36, -132, 10, 6, 7], [-20, -132, 10, 6, 6]];
W.LE_ROCKS = ROCKS;
const OBST = ROCKS.map(k => ({ x0: k[0] - k[2] / 2, x1: k[0] + k[2] / 2, z0: k[1] - k[3] / 2, z1: k[1] + k[3] / 2 }));

// ---------------- people ----------------
const NPCS = [
  // Makanda
  { id: 'le_elder', sex: 'f', n: 'Aunt Delphine Cobb', t: 'Cobb House', x: -65, z: -206.5, ry: 0, col: 0x4a3a3a, hat: null, look: 'bonnet', quest: true, lvl: 35,
    hello: 'Folks up north call us Egypt on account of Cairo and Thebes and the corn we sent them the year their crops failed. We are Egyptians, then. Sit, and have a peach.' },
  { id: 'le_store', n: 'Mr. Lafe Hileman', t: 'Makanda General Store', x: -125, z: -213.5, ry: Math.PI, col: 0x3a3a2a, hat: 0x6a5a40, look: 'straw', vendor: true, quest: true, lvl: 35,
    hello: 'Peaches by the trainload in August, and everything else the rest of the year. I take coin. I look at paper money twice.' },
  { id: 'le_agent', n: 'Operative Hiram Brooks', t: 'U.S. Secret Service', x: -95, z: -213.5, ry: Math.PI, col: 0x22222a, hat: 0x111116, look: 'bowler', quest: true, lvl: 35,
    hello: 'The Secret Service was made for one job, and it is not guarding presidents. It is bad money. Half the queer in the country comes out of these hills, and I mean to find the press.' },
  { id: 'le_post', sex: 'f', n: 'Miss Arletta Sims', t: 'Postmistress', x: -95, z: -206.5, ry: 0, col: 0x4a3a4a, hat: null, look: 'bonnet', lvl: 35, talk: 'The mail rides the Illinois Central with the peaches. The box is out front.' },
  { id: 'le_smith', n: 'Gus Treece', t: 'Makanda Smithy', x: -125, z: -206.5, ry: 0, col: 0x3a2a22, hat: null, vendor: true, lvl: 35, hello: 'Pig iron from the furnace, horseshoes for the hill farms. Your gear too. Lay it down.' },
  { id: 'le_station', n: 'Ticket Agent Orville Plott', t: 'Illinois Central', x: -160, z: -213.5, ry: Math.PI, col: 0x2d3e5a, hat: 0x1a2436, look: 'cap', quest: true, lvl: 35,
    hello: 'The Illinois Central, Chicago to Cairo, three hundred and sixty-five miles of it. The longest railroad in the world when they laid it. Where to?' },
  // the hills
  { id: 'le_hermit', n: 'Old Absalom Pankey', t: 'Garden of the Gods', x: 80, z: -255.5, ry: Math.PI, col: 0x5a4a3a, hat: 0x3a3028, quest: true, lvl: 35,
    hello: 'I came up here to be alone with the rocks. Forty years now. Lately the rocks don\'t want to be alone with me.' },
  { id: 'le_iron', n: 'Ironmaster Calvin Hardin', t: 'Illinois Iron Furnace', x: 240, z: -62.5, ry: Math.PI, col: 0x4a3a2a, hat: 0x2a2018, look: 'bowler', quest: true, lvl: 35,
    hello: 'She was the first iron furnace in Illinois. Cannonballs for the Union came out of her in the war. Then she went cold. Now she lights herself at night.' },
  // the river
  { id: 'le_ferry', n: 'Ferryman Jubal Ford', t: 'Ford\'s Ferry', x: 148, z: 82.5, ry: Math.PI, col: 0x3a3a2a, hat: 0x5a4a30, quest: true, lvl: 35,
    hello: 'My people have run this ferry across the Ohio since before Illinois was a state. And my people did some other things too, which I will not talk about with the cave right there.' },
  { id: 'le_prof', n: 'Professor Aurelius Venn', t: 'Smithsonian Institution', x: -140, z: 26.5, ry: Math.PI, col: 0x2a2a3a, hat: 0x1a1a24, look: 'tophat', quest: true, lvl: 35,
    hello: 'In 1811 the ground here rolled like the sea, and the Mississippi ran backward for an hour. The Institution sent me to measure the aftershocks. There should not be any, sixty years on. There are.' },
  // Cairo
  { id: 'le_inn', sex: 'f', n: 'Mrs. Odile Halliday', t: 'Halliday House', x: -195, z: 136.5, ry: Math.PI, col: 0x5a2a3a, hat: null, look: 'bonnet', vendor: true, lvl: 35,
    hello: 'General Grant kept his headquarters upstairs in the war. Now it is steamboat captains and cotton men. Supper is catfish. It is always catfish.' },
  { id: 'le_levee', n: 'Engineer Thaddeus Moss', t: 'Levee Board', x: -170, z: 136.5, ry: Math.PI, col: 0x3a3a3a, hat: 0x22222a, look: 'bowler', quest: true, lvl: 35,
    hello: 'Cairo sits lower than both rivers it stands between. The levees are all that keep us dry, and something is digging at them from the river side.' },
  { id: 'le_pilot', sex: 'f', n: 'Captain Mercy Lindell', t: 'Steamer Belle of Cairo', x: -195, z: 143.5, ry: 0, col: 0x2a3a4a, hat: 0x1a2a3a, look: 'cap', quest: true, lvl: 35,
    hello: 'I pilot the Belle from Cairo to Paducah and back. Three boats have gone down on the Ohio this spring with good water under them. Somebody is sinking them.' },
  { id: 'le_csmith', n: 'Hezekiah Fry', t: 'Cairo Smithy', x: -170, z: 143.5, ry: 0, col: 0x3a2a22, hat: null, vendor: true, lvl: 35, hello: 'Boiler patches and steamboat iron mostly. I can do your gear. Hand it here.' },
];
const TRAINERS = [{ id: 'le_mentor', sex: 'f', n: 'Sister Lucinda Crain', t: 'Mentor of Every Calling', x: -145, z: -206.5, ry: 0, col: 0x3a2a3a, hat: 0x1a1a24, lvl: 35,
  hello: 'I rode with Quantrill\'s men for a season, God forgive me, and I rode with the Union scouts after. I can teach you any Calling. Egypt will teach you the rest.' }];

// ---------------- monsters ----------------
const MOBS = {
  le_wolf: { n: 'Shawnee Hills Wolf', kind: 'beast', lvl: [15, 16], model: 'wolf', col: 0x4a4038, scale: 1.0, speed: 1.1, atk: 2.3, social: 10, aggro: 11 },
  le_shover: { n: 'Queer Shover', kind: 'human', lvl: [16, 17], model: 'human', col: 0x3a3428, hat: 0x2a2018, kerchief: 0x5a6a3a, ranged: 20, speed: 1.0, atk: 2.4, social: 14, aggro: 13 },
  le_hoodoo: { n: 'Sandstone Hoodoo', kind: 'undead', lvl: [16, 17], model: 'wraith', col: 0xc89a60, glow: 0xffb060, ranged: 20, speed: 1.0, atk: 2.4, social: 10, aggro: 12, school: 'shadow' },
  le_furnaceman: { n: 'Furnace Haunt', kind: 'undead', lvl: [16, 17], model: 'human', col: 0x3a2a22, hat: 0x1a1410, kerchief: 0xff6a20, glow: 0xff6020, hunch: true, speed: 1.0, atk: 2.4, social: 12, aggro: 12, school: 'fire' },
  le_cavepirate: { n: 'Cave-in-Rock Pirate', kind: 'undead', lvl: [17, 18], model: 'human', col: 0x3a3a30, hat: 0x1a1a14, kerchief: 0x6a2a1a, hunch: true, elite: true, speed: 1.0, atk: 2.5, social: 14, aggro: 14 },
  le_crawler: { n: 'Levee Crawler', kind: 'beast', lvl: [18, 19], model: 'gator', col: 0x4a4a36, scale: 1.2, speed: 1.0, atk: 2.5, social: 10, aggro: 12 },
  le_shakeling: { n: 'Shakeling', kind: 'undead', lvl: [19, 19], model: 'wraith', col: 0x6a5040, glow: 0xd08040, ranged: 22, speed: 1.05, atk: 2.5, social: 10, aggro: 13, school: 'shadow' },
  le_mason: { n: 'The Shade of Samuel Mason', kind: 'undead', lvl: [18, 18], model: 'human', col: 0x2a2a22, hat: 0x0e0e0a, kerchief: 0xa02a1a, glow: 0x80ff90, ranged: 24, elite: true, scale: 1.35, speed: 1.0, atk: 2.5, social: 18, aggro: 18, named: true },
  le_plug: { n: 'Colonel Plug', kind: 'undead', lvl: [19, 19], model: 'human', col: 0x2a3a4a, hat: 0x101820, kerchief: 0x8a8a2a, elite: true, scale: 1.4, speed: 1.0, atk: 2.6, social: 18, aggro: 18, named: true },
  le_shaker: { n: 'The New Madrid Shaker', kind: 'undead', lvl: [20, 20], model: 'wraith', col: 0x5a4030, glow: 0xff8040, elite: true, boss: true, wboss: true, scale: 5.0, ranged: 28, hpMul: 36, speed: 0.95, atk: 2.6, social: 0, aggro: 24, named: true, school: 'shadow',
    rise: 'The ground rolls under Cairo like a sea swell and the Mississippi runs backward against its banks. The New Madrid Shaker has risen out of the Sunk Lands.' },
  // rare creatures
  le_satan: { n: 'Old Satan of Pounds Hollow', kind: 'beast', lvl: [16, 16], model: 'wolf', col: 0x14120e, scale: 1.6, speed: 1.15, atk: 2.4, social: 4, aggro: 10, named: true, rare: true },
  le_queerman: { n: 'The Counterfeit Man', kind: 'human', lvl: [17, 17], model: 'human', col: 0x7a9a6a, hat: 0x3a4a30, kerchief: 0xd8d0b0, glow: 0x9aff9a, scale: 1.5, ranged: 22, speed: 1.0, atk: 2.4, social: 4, aggro: 10, named: true, rare: true },
  le_bakeoven: { n: 'The Bake Oven Haint', kind: 'undead', lvl: [19, 19], model: 'wraith', col: 0xa04020, glow: 0xff6020, scale: 1.6, ranged: 22, speed: 1.1, atk: 2.5, social: 4, aggro: 12, named: true, rare: true, school: 'fire' },
};
const NAMED = {
  le_mason: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'Mason\'s Continental Coat', s: 'chest', cls: 'drifter', q: 2, sfx: 'hawk' }, { n: 'Liquor Vault Blunderbuss', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' },
    { n: 'Cave-in-Rock Lantern', s: 'weapon', cls: 'lamplighter', q: 2, sfx: 'preacher' }, { n: 'House of Entertainment Sign', s: 'offhand', cls: 'warden', q: 2, sfx: 'bulwark' }] },
  le_plug: { q: 2, ilb: 3, drops: 2, items: [
    { n: 'Colonel Plug\'s Auger', s: 'weapon', cls: 'drifter', q: 2, sfx: 'sidewinder' }, { n: 'Sunken Boat Plank', s: 'offhand', cls: 'warden', q: 2, sfx: 'bulwark' },
    { n: 'Bilge-Soaked Boots', s: 'feet', cls: 'gunslinger', q: 2, sfx: 'rattler' }, { n: 'Drowned Cargo Ledger', s: 'trinket', cls: 'hexer', q: 2, sfx: 'prophet' },
    { n: 'Keelboat Pole', s: 'weapon', cls: 'warden', q: 2, sfx: 'buffalo' }, { n: 'Plug\'s Oilcloth Cape', s: 'back', cls: 'lamplighter', q: 2, sfx: 'preacher' }] },
  le_shaker: { q: 3, ilb: 4, drops: 2, items: [
    { n: 'Heart of the Fault', s: 'trinket', cls: 'hexer', q: 3, sfx: 'prophet' }, { n: 'Reelfoot Maul', s: 'weapon', cls: 'warden', q: 3, sfx: 'buffalo' },
    { n: 'Lantern of the Backward River', s: 'weapon', cls: 'lamplighter', q: 3, sfx: 'prophet' }, { n: 'Fissure-Cut Knives', s: 'weapon', cls: 'drifter', q: 3, sfx: 'sidewinder' },
    { n: 'Aftershock Revolver', s: 'weapon', cls: 'gunslinger', q: 3, sfx: 'rattler' }, { n: 'Mantle of the Sunk Lands', s: 'shoulders', cls: 'hexer', q: 3, sfx: 'whirlwind' },
    { n: 'New Madrid Bedrock Gorget', s: 'neck', cls: 'warden', q: 3, sfx: 'bulwark' }, { n: 'Duster of the Long Tremor', s: 'back', cls: 'drifter', q: 3, sfx: 'hawk' }] },
  le_satan: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'Black Panther Pelt', s: 'back', cls: 'drifter', q: 2, sfx: 'hawk' }, { n: 'Pounds Hollow Claw', s: 'trinket', cls: 'gunslinger', q: 2, sfx: 'rattler' }] },
  le_queerman: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'Banknote Gloves', s: 'hands', cls: 'hexer', q: 2, sfx: 'whirlwind' }, { n: 'Engraver\'s Loupe', s: 'trinket', cls: 'lamplighter', q: 2, sfx: 'preacher' }] },
  le_bakeoven: { q: 2, ilb: 3, drops: 1, items: [
    { n: 'Bake Oven Bricks', s: 'wrist', cls: 'warden', q: 2, sfx: 'grit' }, { n: 'Haint\'s Ember Sash', s: 'waist', cls: 'hexer', q: 2, sfx: 'whirlwind' }] },
};

// ---------------- quests ----------------
const at = (x, z) => ({ x, z, map: M });
const QUESTS = {
  chi_egypt: { n: 'Down to Egypt', giver: 'chi_exch', lvl: 15, req: [], at: at(-65, -206.5), fin: true,
    text: 'Bad money is coming up the Illinois Central from the bottom of the state, good enough to pass at my own window. Those coiners you broke up in the canyons only passed it. Somebody in Little Egypt prints it, and worse things than coiners live down there. Take the train to Makanda and ask for Aunt Delphine Cobb. She knows everybody in those hills.',
    obj: [{ k: 'talk', npc: 'le_elder', n: 1, d: 'Speak with Aunt Delphine Cobb in Makanda' }], xp: 2400, money: 600, done: '' },
  le_wolves: { n: 'Wolves in the Orchard', giver: 'le_store', lvl: 15, req: [], at: at(-40, -255),
    text: 'Wolves come down out of the hollows at night and kill the calves, and the peach pickers won\'t go out to the orchards before full light. They run in the woods south of town. Kill ten and I\'ll stand you a jar of peach brandy.',
    obj: [{ k: 'kill', mobs: ['le_wolf'], n: 10, d: 'Shawnee Hills Wolves' }], xp: 3000, money: 700, gear: 'wrist', done: 'Ten! The pickers will be out at dawn tomorrow. Here, the brandy, as I said.' },
  le_ginseng: { n: 'Sang Digging', giver: 'le_elder', lvl: 15, req: [], at: at(-8, -158),
    text: 'Wild ginseng grows in the shady hollows past Giant City, and the Chinese merchants in St. Louis pay silver for every root. It keeps half the hill families through the winter. The shovers have run the diggers out. Bring me eight roots and I will see they reach the families who need them.',
    obj: [{ k: 'pick', item: 'le_ginseng', n: 8, d: 'Wild Ginseng Roots' }], xp: 2800, money: 700, done: 'Good, fat roots, and you left the little ones in the ground. You were raised right.' },
  le_shovers: { n: 'Shovers of the Queer', giver: 'le_agent', lvl: 16, req: [], at: at(40, -120),
    text: 'A shover is a man who passes the queer: bad money. These shovers carry it out of the hills by the satchel, and they shoot when they are found. Their camp is in the hills east of Giant City. Break up eight of them.',
    obj: [{ k: 'kill', mobs: ['le_shover'], n: 8, d: 'Queer Shovers' }], xp: 3200, money: 800, gear: 'legs', done: 'Eight. And not one of them would say where the press is. They are more afraid of somebody than they are of the government.' },
  le_plates: { n: 'The Engraved Plates', giver: 'le_agent', lvl: 16, req: [], at: at(40, -120),
    text: 'Every shover carries a plate, or part of one, so no single man can print alone. With five plates I can match the engraver\'s hand and find him. Bring them to me.',
    obj: [{ k: 'drop', mobs: ['le_shover'], ch: 0.6, item: 'Engraved Plate', n: 5, d: 'Engraved Plates' }], xp: 3000, money: 800, done: 'Look at the eagle on this note. That is beautiful work. Whoever cut it learned from a master, and the master has been dead for seventy years.' },
  le_hoodoos: { n: 'The Restless Rocks', giver: 'le_hermit', lvl: 16, req: [], at: at(145, -190),
    text: 'The rocks in the Garden have names: Camel Rock, Anvil Rock, Devil\'s Smokestack. Now some of them get up at night and walk. Little ones, pieces broken off the big ones, burning inside like a kiln. Break eight of them back into sand.',
    obj: [{ k: 'kill', mobs: ['le_hoodoo'], n: 8, d: 'Sandstone Hoodoos' }], xp: 3200, money: 800, gear: 'hands', done: 'Eight. The big rocks are quiet tonight. I think they are listening for something, down by the river.' },
  le_furnace: { n: 'The Cold Furnace', giver: 'le_iron', lvl: 16, req: [], at: at(232, -38),
    text: 'She has not been charged in eight years, and still she glows at night, and the men who died at her mouth are back at work: shoveling charcoal, tapping iron, and burning anyone who comes too close. Lay eight of them to rest.',
    obj: [{ k: 'kill', mobs: ['le_furnaceman'], n: 8, d: 'Furnace Haunts laid to rest' }], xp: 3200, money: 800, gear: 'shoulders', done: 'Eight. The glow has gone down to embers. They were good men. They only wanted their shift to end.' },
  le_pig: { n: 'Cold Pig Iron', giver: 'le_iron', lvl: 17, req: [], at: at(232, -38),
    text: 'Whatever the haunts are tapping out of the furnace, they carry it off in pigs, the old iron ingots. I want to know what they are making with it. Bring me five pigs off them.',
    obj: [{ k: 'drop', mobs: ['le_furnaceman'], ch: 0.6, item: 'Haunted Pig Iron', n: 5, d: 'Haunted Pig Iron' }], xp: 3000, money: 800, done: 'Stamped with a broken anchor, every one. That was a river mark, before my time. Ask at the ferry.' },
  le_river: { n: 'Down to the River', giver: 'le_agent', lvl: 17, req: [], at: at(148, 82.5), fin: true,
    text: 'The engraver\'s hand on these plates belongs to the counterfeiters who worked out of Cave-in-Rock on the Ohio, seventy years ago, beside the river pirates. Go south to the river and see Jubal Ford at the ferry. His family has watched that cave for four generations.',
    obj: [{ k: 'talk', npc: 'le_ferry', n: 1, d: 'Find Jubal Ford at Ford\'s Ferry on the Ohio' }], xp: 2400, money: 600, done: '' },
  le_cavepirates: { n: 'Wilson\'s Liquor Vault', giver: 'le_ferry', lvl: 17, req: [], at: at(220, 60),
    text: 'In my grandfather\'s day a sign hung at the cave: Wilson\'s Liquor Vault and House for Entertainment. Flatboat men stopped for a drink and were never seen again. The men who ran it are back, and they are stronger dead than alive. Take friends and put six of them in the river.',
    obj: [{ k: 'kill', mobs: ['le_cavepirate'], n: 6, d: 'Cave-in-Rock Pirates' }], xp: 3600, money: 900, gear: 'head', gq: 3, done: 'Six. But they answer to somebody, and he is still in the cave.' },
  le_mason: { n: 'Captain Mason', giver: 'le_ferry', lvl: 18, req: ['le_cavepirates'], at: at(215, 52),
    text: 'Samuel Mason fought for General Washington, and then he came west and took this cave and robbed every boat on the river. He kept the counterfeiters under his roof too. His shade sits in the back of the cave, counting money that was never real. Take a posse and finish him.',
    obj: [{ k: 'kill', mobs: ['le_mason'], n: 1, d: 'The Shade of Samuel Mason' }], xp: 4200, money: 1600, gq: 3, done: 'Mason. I will tell my grandson the cave is empty now, and maybe he will believe it.' },
  le_cairo: { n: 'At the End of the Line', giver: 'le_ferry', lvl: 17, req: [], at: at(-195, 143.5), fin: true,
    text: 'The broken anchor on that iron was Colonel Plug\'s mark. He sank boats for their cargo, and they say he still does. Steamers out of Cairo have been going down with good water under them. Follow the river down to Cairo and see Captain Lindell on the levee.',
    obj: [{ k: 'talk', npc: 'le_pilot', n: 1, d: 'Find Captain Lindell on the Cairo levee' }], xp: 2400, money: 600, done: '' },
  le_crawlers: { n: 'Digging at the Levee', giver: 'le_levee', lvl: 18, req: [], at: at(-60, 100),
    text: 'Something with teeth is burrowing into the Ohio levee from the river side, and out of the Cache River swamp at night. If they break through in high water, Cairo drowns. Kill eight of the crawlers.',
    obj: [{ k: 'kill', mobs: ['le_crawler'], n: 8, d: 'Levee Crawlers' }], xp: 3600, money: 900, gear: 'feet', done: 'Eight. The night men say the digging has stopped. We will patch the holes before the June rise.' },
  le_sandbags: { n: 'Sandbags', giver: 'le_levee', lvl: 18, req: [], at: at(-210, 90),
    text: 'The crawlers opened soft spots in the Mississippi levee north of town. The board left sandbags along the crown, but the men won\'t carry them out there at night anymore. Bring eight in and I will set them myself.',
    obj: [{ k: 'pick', item: 'le_sandbag', n: 8, d: 'Sandbags' }], xp: 3200, money: 900, done: 'Eight. That will hold till the river falls. Thank you.' },
  le_plug: { n: 'Colonel Plug', giver: 'le_pilot', lvl: 19, req: ['le_crawlers'], at: at(BAR[0], BAR[1]),
    text: 'Colonel Plug used to hide under the deck of a flatboat with an auger and bore holes in her hull, then pick up her cargo when she sank. His shade has a camp on the towhead out in the Ohio, east of town. At low water you can walk the bar out to it. Take a posse and sink him for good.',
    obj: [{ k: 'kill', mobs: ['le_plug'], n: 1, d: 'Colonel Plug' }], xp: 4600, money: 1800, gq: 3, done: 'The Belle sails tomorrow, and I will sleep the whole way to Paducah. Thank you.' },
  le_sunk: { n: 'The Sunk Lands', giver: 'le_pilot', lvl: 19, req: [], at: at(-140, 26.5), fin: true,
    text: 'There is a Smithsonian man camped north of town in the Sunk Lands, where the big earthquake dropped the ground. He says the ground is moving again, and he wants help nobody in Cairo will give him. Go and see Professor Venn.',
    obj: [{ k: 'talk', npc: 'le_prof', n: 1, d: 'Find Professor Venn at the survey camp in the Sunk Lands' }], xp: 2400, money: 600, done: '' },
  le_shakelings: { n: 'Aftershocks', giver: 'le_prof', lvl: 19, req: [], at: at(-185, -20),
    text: 'They come up out of the cracks like heat off a stove: pieces of the earthquake itself, still shaking after sixty years. Wherever they gather, my pendulum swings. Scatter eight of them before they gather into something whole.',
    obj: [{ k: 'kill', mobs: ['le_shakeling'], n: 8, d: 'Shakelings' }], xp: 3800, money: 950, gear: 'chest', done: 'Eight. The pendulum settled. But the big one is under there, and I can feel it waking.' },
  le_shaker: { n: 'The New Madrid Shaker', giver: 'le_prof', lvl: 20, req: ['le_shakelings'], at: at(-205, 15),
    text: 'In December of 1811 the ground here rose and fell for weeks, church bells rang in Boston, and the Mississippi ran backward. It never finished. It is gathering itself under the Sunk Lands, and when it rises it will throw Cairo into both rivers at once. No posse can stand against it alone. Gather every rider in Egypt and meet it in the Sunk Lands.',
    obj: [{ k: 'kill', mobs: ['le_shaker'], n: 1, d: 'The New Madrid Shaker' }], xp: 6000, money: 3000, gq: 4, done: 'Still. Perfectly still. The Institution will never publish my report. I will write it anyway.' },
};
const ORDER = ['chi_egypt', 'le_wolves', 'le_ginseng', 'le_shovers', 'le_plates', 'le_hoodoos', 'le_furnace', 'le_pig', 'le_river',
  'le_cavepirates', 'le_mason', 'le_cairo', 'le_crawlers', 'le_sandbags', 'le_plug', 'le_sunk', 'le_shakelings', 'le_shaker'];
D.LE_QUESTS = ORDER.slice();

// ---------------- the region ----------------
const giverFaction = {}; for (const q of Object.values(QUESTS)) if (q.giver.indexOf('chi_') !== 0) giverFaction[q.giver] = 'egyptians';
W.defineRegion({
  id: M, n: 'Little Egypt', home: 'Makanda', state: 'Illinois', personage: 'outlaw', lvl: [15, 20], third: true, lon: -89.18, lat: 37.2,
  sky: { hor: 0xe8e2d0, top: 0x6a98c8, sun: 0xfff0d0, k: 0.4 },
  height: W.littleegyptHeight, buildings: W.LE_BUILDINGS, streets: STREETS, obst: OBST,
  start: { x: -160, z: -209 }, grave: { x: -60, z: -250 }, rail: { x: -160, z: -209, npc: 'le_station' },
  labels: [['Shawnee Hills', 40, -290], ['Makanda', -110, -235], ['Giant City', GIANT[0], GIANT[1] - 22], ['Garden of the Gods', GARDEN[0], GARDEN[1] - 50], ['Illinois Iron Furnace', 240, -95],
    ['Cave-in-Rock', CAVE[0], CAVE[1] - 14], ['The Ohio River', 120, ohioZ(120)], ['Fort Massac', MASSAC[0], MASSAC[1]], ['Cache River Swamp', SWAMP[0], SWAMP[1]], ['Plug\'s Bar', BAR[0], BAR[1] + 12],
    ['Cairo', -170, 115], ['The Mississippi River', missX(-150), -150], ['The Sunk Lands', SUNK[0], SUNK[1] - 30], ['Kentucky', 60, 300], ['Missouri', -320, -60]],
  area(x, z) {
    if (Math.hypot(x + 110, z + 210) < 48) return 'Makanda';
    if (Math.hypot(x + 170, z - 140) < 40) return 'Cairo';
    if (dO(x, z) < 26 && dO(x, z) > -26 && x > missX(z) + 20) return Math.hypot(x - BAR[0], z - BAR[1]) < 12 || (W.LE_BARK(x, z) > 0.5) ? 'Plug\'s Bar' : 'The Ohio River';
    if (Math.abs(dM(x, z)) < 26) return 'The Mississippi River';
    if (dO(x, z) < 0) return 'Kentucky';
    if (dM(x, z) < 0) return 'Missouri';
    if (W.contestedAt(M, x, z)) return 'Fort Massac';
    if (W.LE_BLUFF(x, z) > 0.3 || Math.hypot(x - CAVE[0], z - CAVE[1]) < 24) return 'Cave-in-Rock';
    if (W.LE_SWAMPK(x, z) > 0.5) return 'Cache River Swamp';
    if (W.LE_SUNKK(x, z) > 0.3) return 'The Sunk Lands';
    if (W.LE_GARDENK(x, z) > 0.4) return 'Garden of the Gods';
    if (Math.hypot(x - GIANT[0], z - GIANT[1]) < 26) return 'Giant City';
    if (Math.hypot(x - 238, z + 60) < 34) return 'Illinois Iron Furnace';
    return z < 20 ? 'Shawnee Hills' : 'The Bottoms';
  },
  npcs: NPCS, trainers: TRAINERS, mobs: MOBS, named: NAMED,
  spawns: [['le_wolf', -40, -260, 22, 8], ['le_wolf', -180, -140, 12, 3],
    ['le_shover', 40, -120, 16, 8], ['le_shover', 0, -84, 10, 3],
    ['le_hoodoo', 148, -186, 16, 7], ['le_hoodoo', 112, -232, 10, 3],
    ['le_furnaceman', 232, -36, 14, 8], ['le_furnaceman', 268, -92, 8, 3],
    ['le_cavepirate', 228, 50, 14, 6], ['le_cavepirate', 250, 40, 8, 2], ['le_mason', CAVE[0], CAVE[1], 2, 1],
    ['le_crawler', -60, 92, 18, 8], ['le_crawler', -110, 130, 10, 3], ['le_plug', BAR[0], BAR[1], 2, 1],
    ['le_shakeling', -188, -24, 16, 8], ['le_shakeling', -150, -50, 10, 3], ['le_shaker', -205, 15, 2, 1],
    ['le_satan', 90, -60, 4, 1], ['le_queerman', -50, -40, 4, 1], ['le_bakeoven', -215, -130, 4, 1]],
  picks: { le_ginseng: { hint: 'A wild ginseng root, forked like a little man. Aunt Delphine wants it.' }, le_sandbag: { hint: 'A sandbag left on the levee crown. Engineer Moss wants it.' } },
  pickups: [['le_ginseng', -8, -158, 22, 10, 'Wild Ginseng'], ['le_sandbag', -208, 90, 12, 10, 'Sandbag']],
  nodes: [['sage', 0, -260, 50, 4], ['sage', -60, 40, 50, 5], ['copper', 240, -100, 24, 4], ['silver', 200, 20, 24, 3], ['ghost', -60, 92, 18, 3], ['ghost', -188, -24, 18, 3]],
  quests: QUESTS, order: ORDER,
  explore: [['Makanda', -110, -210, 30], ['Giant City', GIANT[0], GIANT[1], 18], ['Garden of the Gods', GARDEN[0], GARDEN[1], 30], ['Illinois Iron Furnace', 240, -62, 18], ['Cave-in-Rock', CAVE[0], CAVE[1] + 6, 16],
    ['Fort Massac', MASSAC[0], MASSAC[1], 22], ['Plug\'s Bar', BAR[0], BAR[1], 10], ['Cache River Swamp', SWAMP[0], SWAMP[1], 26], ['Cairo', -170, 140, 30], ['The Sunk Lands', SUNK[0], SUNK[1], 26]],
  mailboxes: [{ x: -140, z: -208 }, { x: -182, z: 142 }], forge: { x: -110, z: -238, n: 'Makanda forge' },
  rails: [[M, 'chicago', 15]],
  repairers: ['le_smith', 'le_csmith'],
  svc: { le_store: ['vendor'], le_inn: ['vendor'], le_station: ['travel'], le_post: ['bank'], le_smith: ['vendor'], le_csmith: ['vendor'], le_mentor: ['trainer'] },
  notes: { le_store: 'General store: tonics, coffee, sells your junk', le_inn: 'Hotel: food and drink', le_station: 'Illinois Central to Chicago', le_post: 'Post office and mailbox',
    le_smith: 'Repairs your gear', le_csmith: 'Repairs your gear', le_mentor: 'Trains every Calling', le_elder: 'Quartermaster, Egyptian goods' },
  factions: { egyptians: { n: 'The Egyptians', d: 'The hill families of the Shawnee Hills, the ferrymen and rivermen of the Ohio, and the levee men of Cairo. Friendly or better opens Aunt Delphine\'s goods.', qm: 'le_elder', start: 0 } },
  giverFaction,
  killRep: { le_wolf: [['egyptians', 3]], le_shover: [['egyptians', 5]], le_hoodoo: [['egyptians', 5]], le_furnaceman: [['egyptians', 5]], le_cavepirate: [['egyptians', 12]], le_crawler: [['egyptians', 5]], le_shakeling: [['egyptians', 5]],
    le_mason: [['egyptians', 160]], le_plug: [['egyptians', 200]], le_shaker: [['egyptians', 400]], le_satan: [['egyptians', 50]], le_queerman: [['egyptians', 50]], le_bakeoven: [['egyptians', 50]] },
  factionGoods: { egyptians: [[4, 'back', 2, 17, 'Peach-Picker\'s Duster', 3000], [5, 'trinket', 2, 18, 'Sang Root Charm', 4200], [6, 'weapon', 3, 20, 'Ferryman\'s Swivel Gun', 9000], [6, 'chest', 3, 20, 'Levee Man\'s Oilskin', 9000]] },
  questRep: { le_mason: 500, le_plug: 600, le_shaker: 1000 },
});
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qlittleegypt', 1, 'Out of Egypt', 'Complete every quest in Little Egypt.', 25, 1, ch => D.LE_QUESTS.every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_littleegypt', 2, 'Where the Rivers Meet', 'Visit Makanda, Giant City, the Garden of the Gods, the Illinois Iron Furnace, Cave-in-Rock, Fort Massac, Plug\'s Bar, the Cache River Swamp, Cairo and the Sunk Lands.', 15, 10,
    ch => D.EXPLORE.filter(X => X[4] === M && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['wb_le_shaker', 3, 'Solid Ground', 'Help defeat the New Madrid Shaker, the world boss of Little Egypt.', 25, 1, 'wboss:le_shaker']);
  add(['rares_littleegypt', 3, 'Egyptian Legends', 'Defeat the three rare creatures of Little Egypt: Old Satan of Pounds Hollow, the Counterfeit Man and the Bake Oven Haint.', 15, 3,
    ch => ['le_satan', 'le_queerman', 'le_bakeoven'].filter(m => ch.ach && ch.ach.c && ch.ach.c['kill:' + m]).length]);
}

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
