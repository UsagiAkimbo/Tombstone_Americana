// SUNDOWN REACH - 0.38: Ogeechee Country, the Administrator homeland. An Administrator starts in Milledgeville, the old
// state capital on the Oconee, where the county clerk is trying to put the records and the roads back in order ten years
// after Sherman's army burned through (levels 1 to 5); goes east across the Ogeechee to Louisville, a county seat of
// cotton gins, moonshine stills and crooked railroad men (5 to 8); then south to Millen, the Central of Georgia junction,
// where the War Department's burial corps works among the ruins of Camp Lawton stockade (7 to 10); and takes the Central
// of Georgia from Millen to Savannah. The Ogeechee is shallow enough to wade; the Oconee is not.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const M = 'georgia';

// ---------------- the ground ----------------
const oconX = (z) => -250 + 16 * Math.sin(z / 90) + 6 * Math.sin(z / 31);
const ogeX = (z) => 40 + 22 * Math.sin(z / 80) + 6 * Math.sin(z / 27);
const RAIL_Z = 215;
const SPRING = [275, 165, 14], STOCKADE = [210, 270, 228, 278], CEMETERY = [-110, -255, 20];
W.GA_OCONEE = oconX; W.GA_OGEECHEE = ogeX; W.GA_RAIL_Z = RAIL_Z; W.GA_SPRING = SPRING; W.GA_STOCKADE = STOCKADE; W.GA_CEMETERY = CEMETERY;
W.GA_WATER = { oconee: 0.6, ogeechee: 0.9, spring: 1.0 };
const TOWNS = [[-170, -170, 58, 3.6], [110, -50, 54, 3.2], [155, 185, 50, 2.9]];
// the red-clay Piedmont hills in the north give way to the sand hills and longleaf pine flats in the south
W.GA_HILLS = (x, z) => ss(-10, -170, z + noise(x / 60, z / 60) * 30);
W.GA_PINES = (x, z) => ss(40, 160, z + noise(x / 50 + 3, z / 50) * 30);
W.georgiaHeight = function (x, z) {
  let h = 2.8 + 1.0 * noise(x / 80, z / 80) + 0.4 * noise(x / 22 + 5, z / 22) + 0.1 * noise(x / 6, z / 6);
  h += W.GA_HILLS(x, z) * (2.0 + 3.0 * noise(x / 45 + 2, z / 45));
  for (const t of TOWNS) { const k = ss(t[2], t[2] * 0.6, Math.hypot(x - t[0], z - t[1])); h += (t[3] - h) * k; }
  h += (2.9 - h) * ss(7, 3, Math.abs(z - RAIL_Z));
  // Magnolia Springs: a clear, shallow pool
  const dsp = Math.hypot(x - SPRING[0], z - SPRING[1]) + noise(x / 10, z / 10) * 3; h -= (h - 0.2) * ss(SPRING[2], SPRING[2] * 0.45, dsp);
  // the Ogeechee, waist deep and red with clay
  h -= (h - 0.0) * ss(8, 3, Math.abs(x - ogeX(z)));
  // the Oconee: wide and deep
  const dr = Math.abs(x - oconX(z)); h -= 0.6 * ss(40, 18, dr); h -= (h + 4.5) * ss(18, 8, dr);
  return h;
};
W.NOSWIM[M] = -2.6;

// ---------------- the towns ----------------
const MIL = [
  [-170, -227, 30, 20, 14, 'gothcap', 'Old State Capitol', 's'],
  [-200, -178, 16, 12, 7, 'store', 'Brantley Dry Goods', 's'],
  [-136, -181, 24, 18, 9, 'mansion', 'Governor\'s Mansion', 's'],
  [-200, -151, 18, 14, 9, 'courthouse', 'Baldwin County Courthouse', 'n'],
  [-140, -152, 18, 12, 8, 'hotel', 'Milledgeville Hotel', 'n'],
  [-200, -118, 14, 18, 8, 'church', 'St. Stephen\'s Church', 'n'],
  [-140, -122, 12, 10, 6, 'frame', 'Post Office', 'n'],
  [-120, -205, 14, 10, 6, 'school', 'Schoolhouse', 's'],
  [-100, -110, 26, 22, 8, 'ruin', 'Penitentiary Ruins', 'n'], [-76, -138, 14, 12, 6, 'ruin', '', 'n'],
  [-222, -128, 10, 8, 5, 'cabin', '', 'n'], [-118, -232, 10, 8, 5, 'cabin', '', 's'], [-226, -200, 10, 8, 5, 'cabin', '', 's'],
];
const LOU = [
  [80, -58, 16, 12, 6, 'smithy', 'Ogeechee Forge', 's'],
  [140, -58, 18, 12, 8, 'hotel', 'Jefferson House', 's'],
  [110, -109, 18, 14, 9, 'courthouse', 'Jefferson County Courthouse', 's'],
  [80, -32, 16, 12, 6, 'store', 'Trades Hall', 'n'],
  [140, -31, 16, 14, 6, 'stable', 'Louisville Livery', 'n'],
  [80, -4, 12, 10, 6, 'frame', '', 'n'], [140, -4, 12, 10, 6, 'frame', '', 'n'],
  [176, -86, 16, 12, 6, 'barn', 'Cotton Gin', 's'],
];
const MLN = [
  [120, 168, 14, 10, 6, 'frame', 'Burial Corps Office', 's'],
  [185, 167, 18, 12, 8, 'hotel', 'Millen Hotel', 's'],
  [120, 192, 14, 10, 6, 'store', 'Millen Store', 'n'],
  [185, 204, 22, 10, 6, 'depot', 'Millen Depot', 's'],
];
const FARMS = [
  [-40, -200, 14, 12, 6, 'barn', '', 's'], [-20, -200, 10, 8, 5, 'cabin', '', 's'],
  [200, 40, 14, 12, 6, 'barn', '', 'w'], [200, 62, 10, 8, 5, 'cabin', '', 'w'],
  [-120, 120, 14, 12, 6, 'barn', '', 'n'], [-100, 120, 10, 8, 5, 'cabin', '', 'n'],
];
// the burned plantation by the Ogeechee: chimneys and broken walls since 1864
const RUINS = [[80, 284, 22, 16, 8, 'ruin', 'Burnt Plantation', 'n'], [104, 300, 10, 8, 5, 'ruin', '', 'n']];
W.GA_BUILDINGS = MIL.concat(LOU, MLN, FARMS, RUINS);
const STREETS = [{ x0: -225, x1: -115, z0: -170, z1: -160 }, { x0: -175, x1: -165, z0: -215, z1: -115 },
  { x0: 60, x1: 160, z0: -50, z1: -40 }, { x0: 105, x1: 115, z0: -95, z1: 5 },
  { x0: 105, x1: 205, z0: 175, z1: 185 }, { x0: 145, x1: 155, z0: 140, z1: 205 }];
// the post road east from Milledgeville, the road south to Millen, and the track to the burnt plantation
W.GA_ROAD = [[-115, -165], [-60, -140], [-10, -100], [20, -70], [60, -45]];
W.GA_SOUTH = [[110, 5], [118, 60], [130, 110], [150, 140]];
W.GA_TRACK = [[105, 180], [84, 230], [82, 266]];

// ---------------- people ----------------
const NPCS = [
  // Milledgeville
  { id: 'mil_clerk', n: 'Josiah Whitfield', t: 'Clerk of the Superior Court', x: -200, z: -161, ry: 0, col: 0x2a2a34, hat: 0x18181e, look: 'tophat', quest: true, lvl: 20,
    hello: 'You\'re the new county man? Good. The capital went to Atlanta, the records went to the four winds, and the roads went to the hogs. Somebody has to put Baldwin County back together, one page at a time.' },
  { id: 'mil_store', sex: 'f', n: 'Hattie Brantley', t: 'Brantley Dry Goods', x: -200, z: -169, ry: Math.PI, col: 0x5a3a4a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 15,
    hello: 'Calico, coffee, cartridges and quinine. I buy pelts and whatever else you drag in, and I pay in coin, not scrip.' },
  { id: 'mil_archivist', n: 'Amos Reid', t: 'Keeper of the State Records', x: -170, z: -213, ry: Math.PI, col: 0x3a3a3a, hat: 0x222222, look: 'tophat', quest: true, lvl: 15,
    hello: 'They left me the building and took the government. Half the tax rolls of middle Georgia are still lying where the soldiers threw them when they burned the penitentiary. I am too old to go and fetch them.' },
  { id: 'mil_pastor', n: 'Reverend Thomas Ashby', t: 'St. Stephen\'s Church', x: -200, z: -129, ry: 0, col: 0x1e1e22, hat: 0x111114, quest: true, lvl: 15,
    hello: 'The soldiers stabled horses in my church and poured molasses in the organ. That I forgave. What walks in Memory Hill at night is harder to forgive.' },
  { id: 'mil_post', sex: 'f', n: 'Miss Lucy Mims', t: 'Postmistress', x: -140, z: -129, ry: 0, col: 0x3a3a4a, hat: null, look: 'bonnet', lvl: 15, talk: 'The mail goes out by the Macon stage and comes back when it pleases. The box is by the door.' },
  { id: 'mil_sheriff', n: 'Sheriff Wade Pruett', t: 'Baldwin County', x: -186, z: -165, ry: Math.PI / 2, col: 0x4a3a2a, hat: 0x2a2018, look: 'star', lvl: 20,
    talk: 'West is the Oconee, and it\'s deeper than it looks. North is the cemetery. The bushwhackers camp in the pines northeast.' },
  // Louisville
  { id: 'lou_inn', sex: 'f', n: 'Mrs. Odessa Carver', t: 'Jefferson House', x: 140, z: -49, ry: Math.PI, col: 0x5a2a2a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 20,
    hello: 'Whitfield sent you? Sit down before you fall down. Louisville was the capital of Georgia once, before Milledgeville and long before Atlanta. Now it\'s cotton, corn whiskey and men who lie about both.' },
  { id: 'lou_boss', n: 'Colonel Rufus Pettigrew', t: 'Tax Assessor, Jefferson County', x: 110, z: -99, ry: Math.PI, col: 0x2a2a34, hat: 0x18181e, look: 'tophat', quest: true, lvl: 20,
    hello: 'The state sold bonds to build railroads that were never built, and a ring of gentlemen in Atlanta kept the money. Their agents are still out here, buying up land with the stolen funds and burning any deed that gets in the way.' },
  { id: 'lou_revenue', n: 'Deputy Collector Ward Haskins', t: 'Internal Revenue', x: 98, z: -45, ry: Math.PI / 2, col: 0x22304a, hat: 0x141a2a, quest: true, lvl: 20,
    hello: 'Every still in these hollows owes Uncle Sam ninety cents a gallon. The men who run them would rather pay in lead. I could use a second gun.' },
  { id: 'lou_smith', n: 'Isaac Dunbar', t: 'Smith, teaches Smithing', x: 80, z: -49, ry: Math.PI, col: 0x3a2a22, hat: null, lvl: 15, hello: 'Gin saws, plowshares and horseshoes. Want to learn the hammer?' },
  { id: 'lou_tanner', sex: 'f', n: 'Nell Varner', t: 'Tanner, teaches Leatherworking', x: 74, z: -41, ry: 0, col: 0x6a4a30, hat: null, look: 'bonnet', lvl: 15, hello: 'Harness, saddles and boots. I\'ll teach you if you can stand the smell.' },
  { id: 'lou_tailor', sex: 'f', n: 'Mrs. Clara Toombs', t: 'Seamstress, teaches Tailoring', x: 80, z: -41, ry: 0, col: 0x5a3a5a, hat: null, lvl: 15, hello: 'Homespun and calico, and cotton enough to clothe the world. Sit.' },
  { id: 'lou_apoth', n: 'Doc Ambrose Lyle', t: 'Druggist, teaches Tonic Brewing', x: 86, z: -41, ry: 0, col: 0x2a3a2a, hat: 0x1a1a1a, look: 'tophat', lvl: 15, hello: 'Quinine for the fever, laudanum for everything else. I\'ll teach you which is which.' },
  { id: 'lou_livery', n: 'Henry Gaines', t: 'Livery', x: 140, z: -41, ry: 0, col: 0x5a4030, hat: 0x7a6040, lvl: 15, hello: 'Tennessee walkers and a few marsh tackies from the coast. Good horses, honest prices.' },
  { id: 'lou_guard', n: 'Constable Eli Tharpe', t: 'Louisville', x: 125, z: -45, ry: Math.PI / 2, col: 0x4a3a2a, hat: 0x2a2018, look: 'star', lvl: 20, talk: 'The stills are up the hollows northeast. The Ring\'s survey camp is east of town. South is the road to Millen.' },
  // Millen
  { id: 'mln_boss', n: 'Major Ezra Whitlock', t: 'U.S. Burial Corps', x: 120, z: 175, ry: Math.PI, col: 0x22304a, hat: 0x141a2a, look: 'cap', quest: true, lvl: 20,
    hello: 'The War Department sent me to move the dead from Camp Lawton to the national cemetery at Beaufort. Seven hundred graves. The trouble is that some of them will not stay in the wagon.' },
  { id: 'mln_cook', sex: 'f', n: 'Mrs. Delia Hart', t: 'Millen Hotel', x: 185, z: 175, ry: Math.PI, col: 0x5a4a3a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 20,
    hello: 'Biscuits, fried chicken and peach pie, and coffee that\'s mostly coffee now. Eat. The burial men all eat here, and they all look like they need it.' },
  { id: 'mln_station', n: 'Calvin Rhodes', t: 'Stationmaster', x: 185, z: 212, ry: Math.PI, col: 0x2d3e5a, hat: 0x1a2436, quest: true, lvl: 20,
    hello: 'The Central of Georgia. Savannah by supper, and from there anywhere the rails go.' },
];
const TRAINERS = [
  { id: 'mil_mentor', sex: 'f', n: 'Judge Cornelia Vance', t: 'Mentor of Every Calling', x: -170, z: -185, ry: 0, col: 0x2a2030, hat: null, look: 'bonnet', lvl: 25,
    hello: 'I read law by candlelight while my husband sat on the bench and took the credit. I\'ll teach you every Calling, and I\'ll know if you didn\'t do the reading.' },
  { id: 'lou_mentor', n: 'Old Moses Lamar', t: 'Mentor of Every Calling', x: 110, z: -62, ry: Math.PI, col: 0x3a3a2a, hat: 0x22221a, lvl: 25, hello: 'Pull up a chair on the courthouse steps and I\'ll teach you something.' },
  { id: 'mln_mentor', sex: 'f', n: 'Sister Agatha', t: 'Mentor of Every Calling', x: 150, z: 165, ry: Math.PI, col: 0x2a2a2a, hat: null, lvl: 25, hello: 'I nursed both armies. I can teach anyone anything, if they\'ll hold still.' },
];

// ---------------- monsters ----------------
const MOBS = {
  razorback: { n: 'Razorback Hog', kind: 'beast', lvl: [1, 2], model: 'coyote', col: 0x3a2a22, scale: 0.55, speed: 1.0, atk: 1.8, social: 6, aggro: 5 },
  bushwhacker: { n: 'Bushwhacker', kind: 'human', lvl: [2, 4], model: 'human', col: 0x5a5040, hat: 0x4a4030, kerchief: 0x6a5a3a, speed: 1.0, atk: 2.0, social: 10, aggro: 10 },
  redwolf: { n: 'Red Wolf', kind: 'beast', lvl: [3, 4], model: 'wolf', col: 0x8a5030, speed: 1.1, atk: 2.1, social: 8, aggro: 9 },
  hillhaint: { n: 'Memory Hill Haint', kind: 'undead', lvl: [4, 5], model: 'wraith', col: 0xc8d0d8, ranged: 20, speed: 0.95, atk: 2.6, social: 10, aggro: 12, school: 'shadow' },
  creed: { n: 'Captain Jubal Creed', kind: 'human', lvl: [5, 5], model: 'human', col: 0x4a4a3a, hat: 0x2a2a20, kerchief: 0x8a2a20, ranged: 22, elite: true, scale: 1.15, speed: 1.0, atk: 2.4, social: 14, aggro: 14, named: true },
  shiner: { n: 'Hollow Moonshiner', kind: 'human', lvl: [5, 6], model: 'human', col: 0x6a5a40, hat: 0x5a4a30, ranged: 20, speed: 1.0, atk: 2.1, social: 12, aggro: 11 },
  bobcat: { n: 'Piedmont Bobcat', kind: 'beast', lvl: [5, 6], model: 'coyote', col: 0xa08050, scale: 0.6, speed: 1.1, atk: 2.1, social: 6, aggro: 9 },
  ringagent: { n: 'Brass Ring Agent', kind: 'human', lvl: [6, 7], model: 'human', col: 0x2a2a30, hat: 0x1a1a1e, kerchief: 0x8a7a30, speed: 1.0, atk: 2.2, social: 12, aggro: 12 },
  wampus: { n: 'The Wampus Cat', kind: 'beast', lvl: [8, 8], model: 'wolf', col: 0x2a2018, glow: 0xffd040, elite: true, scale: 1.8, speed: 1.2, atk: 2.4, social: 16, aggro: 16, named: true },
  bummer: { n: 'Bummer Revenant', kind: 'undead', lvl: [8, 9], model: 'human', col: 0x3a4a6a, hat: 0x2a3448, hunch: true, speed: 0.95, atk: 2.3, social: 12, aggro: 12 },
  stockdead: { n: 'Stockade Dead', kind: 'undead', lvl: [9, 10], model: 'human', col: 0x6a6a62, hat: 0x3a3a40, hunch: true, speed: 0.95, atk: 2.3, social: 12, aggro: 12 },
  keeper: { n: 'The Stockade Keeper', kind: 'undead', lvl: [10, 10], model: 'wraith', col: 0x9a9a6a, elite: true, scale: 1.8, ranged: 22, speed: 1.0, atk: 2.4, social: 18, aggro: 18, named: true, school: 'shadow' },
};
const NAMED = {
  creed: { q: 1, ilb: 1, drops: 1, items: [
    { n: 'Creed\'s Cavalry Saber', s: 'weapon', cls: 'warden', q: 1, sfx: 'grit' }, { n: 'Bushwhacker\'s Navy Colt', s: 'weapon', cls: 'gunslinger', q: 1, sfx: 'rattler' },
    { n: 'Burned Tax Roll', s: 'trinket', cls: 'hexer', q: 1, sfx: 'prophet' }, { n: 'Faded Officer\'s Sash', s: 'waist', cls: 'lamplighter', q: 1, sfx: 'preacher' }] },
  wampus: { q: 2, ilb: 1, drops: 1, items: [
    { n: 'Wampus Eye Charm', s: 'trinket', cls: 'hexer', q: 2, sfx: 'prophet' }, { n: 'Hide of the Wampus Cat', s: 'back', cls: 'drifter', q: 2, sfx: 'sidewinder' },
    { n: 'Moonshiner\'s Scattergun', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' }, { n: 'Clawed Leather Bracers', s: 'wrist', cls: 'warden', q: 2, sfx: 'bulwark' }] },
  keeper: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'Keeper\'s Iron Ring of Keys', s: 'trinket', cls: 'lamplighter', q: 2, sfx: 'preacher' }, { n: 'Deadline Rifle', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' },
    { n: 'Stockade Gate Bar', s: 'weapon', cls: 'warden', q: 2, sfx: 'buffalo' }, { n: 'Burial Corps Greatcoat', s: 'chest', cls: 'drifter', q: 2, sfx: 'sidewinder' },
    { n: 'Unsent Letters', s: 'trinket', cls: 'hexer', q: 2, sfx: 'prophet' }] },
};

// ---------------- quests ----------------
const at = (x, z) => ({ x, z, map: M });
const QUESTS = {
  // Milledgeville, levels 1 to 5
  mil_hogs: { n: 'Hogs on the Post Road', giver: 'mil_clerk', lvl: 1, req: [], at: at(-160, -95),
    text: 'First order of county business: the razorbacks. Half-wild hogs have taken over the woods south of town and they charge anything on the road. Kill six. Click one to target it and press 1 to fight.',
    obj: [{ k: 'kill', mobs: ['razorback'], n: 6, d: 'Razorback Hogs killed' }], xp: 260, money: 120, done: 'Six. That\'s six fewer hogs than the county had this morning. Write it down; that\'s how government works.' },
  mil_mentor: { n: 'Judge Vance', giver: 'mil_clerk', lvl: 1, req: [], at: at(-170, -185), fin: true,
    text: 'Judge Cornelia Vance, on the street to the old capitol, has taught every kind of rider who passed through this town. Go and see her. She\'ll teach you something new each time you grow.',
    obj: [{ k: 'talk', npc: 'mil_mentor', n: 1, d: 'Speak with Judge Vance' }], xp: 180, money: 50, done: '' },
  mil_ledgers: { n: 'The Tax Rolls', giver: 'mil_archivist', lvl: 2, req: [], at: at(-96, -84),
    text: 'When the soldiers burned the penitentiary, they threw the state tax rolls out of the wagons to make room for loot. The ledgers are still in the ruins and the fields east of here. Bring me six. A county with no rolls collects no taxes, and a county with no taxes has no roads.',
    obj: [{ k: 'pick', item: 'ledger', n: 6, d: 'Water-stained Tax Ledgers' }], xp: 340, money: 150, gear: 'feet', done: 'Six! Wet, chewed by mice, and every one legible. You have no idea how happy this makes an old clerk.' },
  mil_pelts: { n: 'Red Wolf Pelts', giver: 'mil_store', lvl: 3, req: [], at: at(-180, -290),
    text: 'The red wolves up the river north of town have thick coats this year and the Macon furriers pay well. Bring me five. And sell me anything you don\'t need: grey junk sells for good coin.',
    obj: [{ k: 'drop', mobs: ['redwolf'], ch: 0.7, item: 'Red Wolf Pelt', n: 5, d: 'Red Wolf Pelts' }], xp: 420, money: 170, gear: 'legs', done: 'Lovely color. These will go to Macon on the next stage. Here, take a tonic too.' },
  mil_bushwhackers: { n: 'Bushwhackers', giver: 'mil_clerk', lvl: 3, req: [], at: at(-50, -235),
    text: 'Deserters from both armies never went home. They camp in the pines northeast of town and rob every farmer, peddler and tax collector on the road, whatever his color or his politics. Run them off: eight should do. They fight in groups, so pull one at a time.',
    obj: [{ k: 'kill', mobs: ['bushwhacker'], n: 8, d: 'Bushwhackers' }], xp: 520, money: 200, gear: 'hands', done: 'The roads are a little safer. Their captain is still out there, and he has the county\'s last tax collection in his saddlebags.' },
  mil_haints: { n: 'Memory Hill', giver: 'mil_pastor', lvl: 4, req: [], at: at(CEMETERY[0], CEMETERY[1]),
    text: 'The dead in Memory Hill cemetery, north of town, have been rising since the spring floods opened the old graves. They wander the lanes moaning names nobody remembers. Put six of them to rest, and I will say the words over them again.',
    obj: [{ k: 'kill', mobs: ['hillhaint'], n: 6, d: 'Memory Hill Haints laid to rest' }], xp: 680, money: 220, done: 'God keep them. Maybe this time they will stay where we put them.' },
  mil_creed: { n: 'Captain Jubal Creed', giver: 'mil_clerk', lvl: 5, req: ['mil_bushwhackers'], at: at(-30, -255),
    text: 'Jubal Creed calls himself a captain, though no army ever gave him the rank. He leads the bushwhackers and carries the stolen tax money himself. He shoots straight and he doesn\'t go down easy. Take a friend, or hire a gun from the posse finder.',
    obj: [{ k: 'kill', mobs: ['creed'], n: 1, d: 'Captain Jubal Creed' }], xp: 1000, money: 500, gq: 2, done: 'The county\'s money, back in the county\'s safe. You\'ve earned a name here. Time you saw more of the state.' },
  mil_east: { n: 'The Post Road East', giver: 'mil_clerk', lvl: 5, req: ['mil_creed'], at: at(140, -49), fin: true,
    text: 'Take the post road east across the Ogeechee to Louisville. Mrs. Odessa Carver keeps the Jefferson House there and knows everything that happens in Jefferson County. Tell her Whitfield sent you.',
    obj: [{ k: 'talk', npc: 'lou_inn', n: 1, d: 'Speak with Mrs. Carver at Louisville' }], xp: 400, money: 100, done: '' },
  // Louisville, levels 5 to 8
  lou_trade: { n: 'A Trade and a Horse', giver: 'lou_inn', lvl: 5, req: [], at: at(110, -45),
    text: 'A county officer needs a trade and a horse. Isaac at the forge, Nell the tanner, Mrs. Toombs and Doc Lyle teach crafts, and Henry Gaines sells horses. Meet Isaac and Henry, then come eat.',
    obj: [{ k: 'talk', npc: 'lou_smith', n: 1, d: 'Meet Isaac Dunbar at the forge' }, { k: 'talk', npc: 'lou_livery', n: 1, d: 'Meet Henry Gaines at the livery' }],
    xp: 520, money: 200, done: 'Now you\'re one of us. Press K for your trades.' },
  lou_cats: { n: 'Bobcats in the Cotton', giver: 'lou_inn', lvl: 5, req: [], at: at(40, -140),
    text: 'The bobcats along the Ogeechee north of town have taken every chicken in the county and started on the lambs. Kill ten of them.',
    obj: [{ k: 'kill', mobs: ['bobcat'], n: 10, d: 'Piedmont Bobcats' }], xp: 720, money: 240, gear: 'waist', done: 'Ten! There\'ll be eggs for breakfast again.' },
  lou_shine: { n: 'Revenue Men', giver: 'lou_revenue', lvl: 6, req: [], at: at(190, -150),
    text: 'The stills up the hollows northeast of town make more whiskey than the whole state drinks, and pay no tax on any of it. The men who run them shot my last deputy. Break up their camp: eight of them.',
    obj: [{ k: 'kill', mobs: ['shiner'], n: 8, d: 'Hollow Moonshiners' }], xp: 900, money: 280, gear: 'shoulders', done: 'Good. The government thanks you, in the form of this modest sum. They say something big hunts those hollows at night. The moonshiners leave it a jar on the stump.' },
  lou_ring: { n: 'The Brass Ring', giver: 'lou_boss', lvl: 6, req: [], at: at(206, 40),
    text: 'The Ring\'s agents have a survey camp east of town, where a railroad was promised and never built. They are burning deeds and running off families so they can buy the land with the stolen bond money. Put eight of them out of business.',
    obj: [{ k: 'kill', mobs: ['ringagent'], n: 8, d: 'Brass Ring Agents' }], xp: 900, money: 300, gear: 'chest', done: 'Good work. Their papers will be somewhere in that camp.' },
  lou_bonds: { n: 'Forged Bonds', giver: 'lou_boss', lvl: 6, req: [], at: at(220, 50),
    text: 'The Ring keeps a satchel of forged state bonds at their survey camp east of town. Every one is a lie with the governor\'s name on it. Bring it to me and I will see it read aloud in court.',
    obj: [{ k: 'pick', item: 'bonds', n: 1, d: 'Satchel of Forged Bonds' }], xp: 700, money: 220, done: 'A quarter of a million dollars in forgeries. Atlanta is going to have a very bad week.' },
  lou_wampus: { n: 'The Wampus Cat', giver: 'lou_revenue', lvl: 8, req: ['lou_shine'], at: at(225, -205),
    text: 'The moonshiners were right. There is a cat the size of a mule in the hollows northeast, with eyes like lanterns, and it took a mule and its driver last night. The old folks call it the Wampus Cat. Get a posse together and end it.',
    obj: [{ k: 'kill', mobs: ['wampus'], n: 1, d: 'The Wampus Cat' }], xp: 1500, money: 800, gq: 2, done: 'You killed it? Nobody in Jefferson County will ever believe you. Go on south to Millen, the burial corps needs a steady hand.' },
  lou_millen: { n: 'The Road to Millen', giver: 'lou_inn', lvl: 7, req: [], at: at(120, 175), fin: true,
    text: 'Major Whitlock of the burial corps is at Millen, on the railroad south of here, moving the dead from the old prison stockade. He sent word that he needs someone who doesn\'t frighten easily. Take the road south.',
    obj: [{ k: 'talk', npc: 'mln_boss', n: 1, d: 'Speak with Major Whitlock at Millen' }], xp: 600, money: 150, done: '' },
  // Millen, levels 7 to 10
  mln_letters: { n: 'Letters Never Sent', giver: 'mln_boss', lvl: 7, req: [], at: at(240, 252),
    text: 'The men who died in Camp Lawton wrote letters home and never got to send them. My men keep finding them in the ground inside the stockade. Bring me eight and I will see every one reaches a family, if there is a family left to reach.',
    obj: [{ k: 'pick', item: 'letter', n: 8, d: 'Unsent Letters' }], xp: 940, money: 280, done: 'Ohio, Indiana, Michigan, Iowa. Mothers who have waited ten years. Thank you.' },
  mln_bummers: { n: 'The Foragers', giver: 'mln_cook', lvl: 8, req: [], at: at(86, 270),
    text: 'Sherman\'s foragers burned the big house on the Ogeechee in \'64, and they never left. Every night they come back for the hams that aren\'t there, and lately they\'ve come up the track for mine. Lay eight of them to rest.',
    obj: [{ k: 'kill', mobs: ['bummer'], n: 8, d: 'Bummer Revenants laid to rest' }], xp: 1100, money: 320, gear: 'head', done: 'Quiet nights again. Have some pie. Have the whole pie.' },
  mln_dead: { n: 'The War Is Over', giver: 'mln_boss', lvl: 9, req: [], at: at(240, 252),
    text: 'Some of the dead in the stockade rise when my men open their graves, and they fight like men who think the war is still on. They don\'t know it ended, and they don\'t know they died. Lay eight of them to rest so we can carry them home.',
    obj: [{ k: 'kill', mobs: ['stockdead'], n: 8, d: 'Stockade Dead laid to rest' }], xp: 1200, money: 340, gear: 'legs', done: 'Every one facing the guard posts on the wall. Something there still keeps them.' },
  mln_keeper: { n: 'The Stockade Keeper', giver: 'mln_boss', lvl: 10, req: ['mln_dead'], at: at(256, 266),
    text: 'Something walks the deadline inside the stockade wall at night, with a ring of keys and a lantern, and the dead won\'t rest while it does. It was the camp\'s keeper, they say, and it never got word that the gates were opened. Bring friends and give it that word.',
    obj: [{ k: 'kill', mobs: ['keeper'], n: 1, d: 'The Stockade Keeper' }], xp: 2000, money: 1000, gq: 2, done: 'The dead are quiet. We can carry them home now. Go on to Savannah, a rider like you is wanted in the city.' },
  mln_city: { n: 'The Forest City', giver: 'mln_station', lvl: 9, req: [], at: { x: -20, z: -108, map: 'savannah' }, fin: true,
    text: 'Mayor Augustus Ward of Savannah is asking for county officers who can shoot and keep their heads. The Central of Georgia from right here gets you there by supper. Find him at the City Exchange on Bay Street.',
    obj: [{ k: 'talk', npc: 'sav_boss', n: 1, d: 'Report to Mayor Ward at the City Exchange, Savannah' }], xp: 900, money: 300, done: '' },
};
const ORDER = ['mil_hogs', 'mil_mentor', 'mil_ledgers', 'mil_pelts', 'mil_bushwhackers', 'mil_haints', 'mil_creed', 'mil_east',
  'lou_trade', 'lou_cats', 'lou_shine', 'lou_ring', 'lou_bonds', 'lou_wampus', 'lou_millen', 'mln_letters', 'mln_bummers', 'mln_dead', 'mln_keeper', 'mln_city'];
D.GA_QUESTS = ORDER.slice();

// ---------------- the region ----------------
const giverFaction = {}; for (const q of Object.values(QUESTS)) if (q.giver.indexOf('sav_') !== 0) giverFaction[q.giver] = 'counties';
W.defineRegion({
  id: M, n: 'Ogeechee Country', home: 'Milledgeville', state: 'Georgia', personage: 'administrator', lvl: [1, 10], lon: -83.23, lat: 33.08,
  sky: { hor: 0xe8dcc8, top: 0x5a8cc8, sun: 0xfff0d0, k: 0.3 }, noDust: true,
  height: W.georgiaHeight, buildings: W.GA_BUILDINGS, streets: STREETS,
  start: { x: -170, z: -165 }, grave: { x: -210, z: -100 }, rail: { x: 185, z: 212, npc: 'mln_station' },
  labels: [['Milledgeville', -170, -110], ['Oconee River', -270, 0], ['Ogeechee River', 30, 80], ['Louisville', 110, 10], ['Millen', 155, 145], ['Camp Lawton', 240, 292],
    ['Memory Hill', CEMETERY[0], CEMETERY[1] - 26], ['Magnolia Springs', SPRING[0], SPRING[1] - 20], ['Burnt Plantation', 82, 316], ['The Hollows', 210, -230], ['Ring Survey Camp', 210, 70], ['Piney Woods', -80, 140]],
  area(x, z) {
    if (Math.hypot(x + 170, z + 170) < 52) return 'Milledgeville';
    if (Math.hypot(x - 110, z + 50) < 50) return 'Louisville';
    if (Math.hypot(x - 155, z - 185) < 44) return 'Millen';
    if (x > STOCKADE[0] - 4 && x < STOCKADE[1] + 4 && z > STOCKADE[2] - 4 && z < STOCKADE[3] + 4) return 'Camp Lawton';
    if (Math.abs(x - oconX(z)) < 20) return 'Oconee River';
    if (Math.abs(x - ogeX(z)) < 9) return 'Ogeechee River';
    if (Math.hypot(x - CEMETERY[0], z - CEMETERY[1]) < CEMETERY[2] + 4) return 'Memory Hill';
    if (Math.hypot(x - SPRING[0], z - SPRING[1]) < SPRING[2] + 6) return 'Magnolia Springs';
    if (Math.hypot(x - 86, z - 290) < 30) return 'Burnt Plantation';
    if (x > 160 && z < -120) return 'The Hollows';
    if (W.GA_PINES(x, z) > 0.5) return 'Piney Woods';
    return W.GA_HILLS(x, z) > 0.5 ? 'Red Hills' : 'Middle Georgia';
  },
  npcs: NPCS, trainers: TRAINERS, mobs: MOBS, named: NAMED,
  spawns: [['razorback', -160, -95, 18, 7], ['razorback', -200, -70, 12, 4],
    ['bushwhacker', -50, -232, 20, 8], ['bushwhacker', -10, -270, 12, 4], ['creed', -30, -255, 2, 1],
    ['redwolf', -180, -290, 24, 7], ['redwolf', -130, -310, 14, 4],
    ['hillhaint', CEMETERY[0], CEMETERY[1], 14, 6], ['hillhaint', CEMETERY[0] + 20, CEMETERY[1] - 10, 8, 3],
    ['bobcat', 40, -140, 18, 7], ['bobcat', 80, -180, 14, 4],
    ['shiner', 190, -150, 16, 8], ['shiner', 240, -170, 10, 4], ['wampus', 225, -205, 2, 1],
    ['ringagent', 206, 40, 14, 8], ['ringagent', 236, 70, 10, 4],
    ['bummer', 86, 270, 18, 8], ['bummer', 60, 310, 10, 3],
    ['stockdead', 240, 252, 16, 8], ['keeper', 256, 266, 2, 1]],
  picks: { ledger: { hint: 'A water-stained ledger of the state tax rolls. Amos Reid wants it.' }, bonds: { hint: 'A leather satchel stuffed with forged Georgia railroad bonds. Colonel Pettigrew wants it.' },
    letter: { hint: 'A soldier\'s letter home, folded and never sent. Major Whitlock wants it.' } },
  pickups: [['ledger', -96, -84, 24, 8, 'Tax Ledger'], ['bonds', 220, 50, 1, 1, 'Satchel of Forged Bonds'], ['letter', 240, 252, 20, 10, 'Unsent Letter']],
  nodes: [['copper', -60, -300, 30, 5], ['sage', -40, 60, 60, 6], ['sage', 160, 80, 40, 4], ['copper', 250, -260, 40, 4], ['silver', -250, -300, 30, 3], ['ghost', CEMETERY[0], CEMETERY[1], 16, 3], ['ghost', 240, 252, 20, 3]],
  quests: QUESTS, order: ORDER,
  explore: [['Milledgeville', -170, -165, 36], ['Memory Hill', CEMETERY[0], CEMETERY[1], 16], ['The Penitentiary Ruins', -96, -100, 16], ['Louisville', 110, -45, 34],
    ['The Hollows', 210, -190, 22], ['The Ring Survey Camp', 214, 46, 16], ['Millen', 155, 185, 30], ['Camp Lawton', 240, 252, 22], ['Magnolia Springs', SPRING[0], SPRING[1], 16], ['The Burnt Plantation', 86, 280, 18]],
  mailboxes: [{ x: -186, z: -156 }, { x: 125, z: -54 }], forge: { x: 80, z: -72, n: 'Ogeechee forge' },
  rails: [[M, 'savannah', 9]],
  acts: { lou_smith: 'bess', lou_tanner: 'crane', lou_tailor: 'pruitt', lou_apoth: 'mabry', lou_livery: 'juniper', lou_inn: 'ma' },
  svc: { mil_store: ['vendor'], mln_station: ['travel'], mil_post: ['bank'], lou_inn: ['vendor'], mln_cook: ['vendor'], lou_smith: ['trainer'], lou_tanner: ['trainer'], lou_tailor: ['trainer'], lou_apoth: ['trainer'],
    lou_livery: ['travel'], mil_mentor: ['trainer'], lou_mentor: ['trainer'], mln_mentor: ['trainer'] },
  notes: { mil_store: 'General store: tonics, coffee, sells your junk', mln_station: 'Rail to Savannah', mil_post: 'Post office and mailbox', lou_inn: 'Hotel, food and cooking supplies', mln_cook: 'Hotel: food and drink',
    lou_smith: 'Smithing trainer, the Ogeechee forge', lou_tanner: 'Leatherworking trainer', lou_tailor: 'Tailoring trainer', lou_apoth: 'Tonic Brewing trainer', lou_livery: 'Horses for sale',
    mil_mentor: 'Trains every Calling', lou_mentor: 'Trains every Calling', mln_mentor: 'Trains every Calling', mil_clerk: 'Quartermaster, County Courts goods' },
  factions: { counties: { n: 'Georgia County Courts', d: 'The clerks, assessors and judges putting the counties of middle Georgia back in order after the war. Friendly or better opens Josiah Whitfield\'s goods.', qm: 'mil_clerk', start: 0 },
    brassring: { n: 'The Brass Ring', d: 'Railroad bond swindlers who stole the state\'s money and mean to keep it, and the agents who burn deeds for them. They hate you more with every one you put down.', start: -3000, enemy: true } },
  giverFaction,
  killRep: { razorback: [['counties', 1]], bushwhacker: [['counties', 4]], redwolf: [['counties', 2]], hillhaint: [['counties', 3]], creed: [['counties', 60]], bobcat: [['counties', 2]],
    shiner: [['counties', 4]], ringagent: [['counties', 5], ['brassring', -10]], wampus: [['counties', 90]], bummer: [['counties', 3]], stockdead: [['counties', 4]], keeper: [['counties', 150]] },
  factionGoods: { counties: [[4, 'feet', 2, 7, 'Circuit Rider\'s Boots', 600], [5, 'trinket', 2, 9, 'Great Seal of Georgia Fob', 1200], [6, 'chest', 3, 10, 'Comptroller\'s Frock Coat', 3000]] },
  questRep: { mil_creed: 350, lou_wampus: 400, mln_keeper: 500 },
});
if (D.addShop) {
  D.addShop('gun_lou', { npc: 'lou_gun', map: M, kind: 'gun', x: 166, z: -30, face: -1, wl: [5, 7, 9], al: [6, 8], n: 'Silas Peeples', t: 'Gunsmith', col: 0x3a2e26, hat: 0x2a2018 });
  D.addShop('out_lou', { npc: 'lou_out', sex: 'f', map: M, kind: 'outfit', x: 168, z: -60, face: -1, al: [5, 7, 9], n: 'Miss Pearl Hightower', t: 'Outfitter', col: 0x5a3a4a, hat: 0x3a2a36 });
}
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qgeorgia', 1, 'Order in the Court', 'Complete every quest in Ogeechee Country.', 20, 1, ch => D.GA_QUESTS.filter(id => id !== 'mln_city').every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_georgia', 2, 'Circuit Rider', 'Visit Milledgeville, Memory Hill, the Penitentiary Ruins, Louisville, the Hollows, the Ring Survey Camp, Millen, Camp Lawton, Magnolia Springs and the Burnt Plantation.', 15, 10,
    ch => D.EXPLORE.filter(X => X[4] === M && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['wampus', 3, 'Eyes in the Dark', 'Defeat the Wampus Cat.', 10, 1, 'kill:wampus']);
  add(['keeper', 3, 'The Gates Are Open', 'Defeat the Stockade Keeper.', 10, 1, 'kill:keeper']);
}

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
