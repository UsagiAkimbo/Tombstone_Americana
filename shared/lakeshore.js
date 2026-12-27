// SUNDOWN REACH - 0.42: the Lake Michigan Shore, the Outlaw's second zone (levels 10 to 15), an hour round the bottom of
// the lake from Chicago on the Michigan Central. Sand dunes taller than church steeples, the Hoosier Slide and Mount Baldy
// that sing when the wind blows, beaches strewn with wreckage, bogs between the dunes, oak woods behind them, and the
// inland sea itself, too deep and too cold for anyone. Michigan City, the harbor town under its lighthouse at the mouth of
// Trail Creek (levels 10 to 12), and St. Joseph, the fruit port at the mouth of the St. Joseph River up the Michigan
// shore (levels 12 to 15). Wreckers hang false lights on the dunes; timber pirates strip the government pine; and
// something long and grey has been seen off the St. Joseph piers.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const M = 'lakeshore';

// ---------------- the ground ----------------
const shoreZ = (x) => -120 + 8 * Math.sin(x / 80) + 4 * Math.sin(x / 31);
const sjX = (z) => 262 + 10 * Math.sin(z / 50);
const RAIL_Z = 60, SLIDE = [-180, -80, 46, 26], BALDY = [-110, -86, 34, 16], BOG = [-200, 10, 24];
const PIERS = [[-60, 6], [228, 6]];
W.LS_SHORE = shoreZ; W.LS_SJRIVER = sjX; W.LS_RAIL_Z = RAIL_Z; W.LS_SLIDE = SLIDE; W.LS_BALDY = BALDY; W.LS_BOG = BOG; W.LS_PIERS = PIERS;
W.LS_WATER = 0.6;
W.LS_DUNEK = (x, z) => { const d = z - shoreZ(x); return ss(4, 14, d) * ss(90, 50, d); };
W.LS_PIERK = (x, z) => { let k = 0; for (const p of PIERS) k = Math.max(k, ss(p[1] / 2 + 1, p[1] / 2, Math.abs(x - p[0])) * ss(-44, -36, z - shoreZ(p[0]))); return k; };
const TOWNS = [[-60, 0, 54, 3.0], [200, -40, 46, 3.0]];
W.lakeshoreHeight = function (x, z) {
  let h = 3.2 + 0.6 * noise(x / 70, z / 70) + 0.2 * noise(x / 20 + 4, z / 20) + 0.05 * noise(x / 6, z / 6);
  // the dunes: rolling sand ridges behind the beach, highest near the water
  const dk = W.LS_DUNEK(x, z); h += dk * (3 + 6 * Math.abs(noise(x / 26, z / 22)) + 3 * noise(x / 11, z / 13));
  for (const p of [SLIDE, BALDY]) h += p[3] * ss(p[2], 0, Math.hypot(x - p[0], z - p[1])) * (0.85 + 0.15 * noise(x / 14, z / 14));
  for (const t of TOWNS) { const k = ss(t[2], t[2] * 0.6, Math.hypot(x - t[0], z - t[1])); h += (t[3] - h) * k; }
  h += (3.1 - h) * ss(7, 3, Math.abs(z - RAIL_Z));
  // a bog between the dunes
  const db = Math.hypot(x - BOG[0], z - BOG[1]) + noise(x / 10, z / 10) * 6; h += (0.35 - h) * ss(BOG[2], BOG[2] * 0.5, db);
  // the beach, then the lake: shallow for a few yards, then cold and deep
  const d = z - shoreZ(x); h += (1.3 + 0.3 * noise(x / 9, 1) - h) * ss(6, 0, d);
  h -= (h + 5) * ss(-6, -16, d) * (1 - W.LS_PIERK(x, z));
  // the St. Joseph River, deep, out to the lake
  const dr = Math.abs(x - sjX(z)); h -= 0.6 * ss(30, 14, dr); h -= (h + 4.5) * ss(14, 6, dr);
  return h;
};
W.NOSWIM[M] = -2.6;

// ---------------- the towns ----------------
const MC = [
  [-90, -21, 18, 14, 8, 'hotel', 'Jewell House', 's'],
  [-30, -20, 16, 12, 7, 'store', 'Barker\'s Store', 's'],
  [-90, 20, 16, 12, 6, 'smithy', 'Trail Creek Smithy', 'n'],
  [-30, 20, 18, 12, 6, 'warehouse', 'Harbor Warehouse', 'n'],
  [-84, -60, 14, 10, 7, 'frame', 'Harbormaster', 's'],
  [-60, 48, 22, 10, 6, 'depot', 'Michigan Central Depot', 's'],
  [-110, -50, 12, 16, 8, 'church', 'Trinity Church', 's'],
  [-10, -50, 10, 8, 5, 'cabin', '', 's'], [-120, 30, 10, 8, 5, 'cabin', '', 'n'],
];
const SJ = [
  [170, -61, 18, 14, 8, 'hotel', 'Lake House', 's'],
  [210, -60, 14, 12, 7, 'store', 'Ship Chandler', 's'],
  [170, -20, 18, 12, 6, 'warehouse', 'Fruit Warehouse', 'n'],
  [210, -20, 14, 10, 6, 'smithy', 'St. Joseph Smithy', 'n'],
  [180, -88, 12, 14, 8, 'church', 'First Congregational', 's'],
];
const WRECKS = [[-252, 40, 10, 8, 5, 'cabin', 'Wreckers\' Shack', 's'], [150, 70, 14, 10, 5, 'shed', 'Pirate Camp', 'n']];
W.LS_BUILDINGS = MC.concat(SJ, WRECKS);
const STREETS = [{ x0: -110, x1: -10, z0: -5, z1: 5 }, { x0: -65, x1: -55, z0: -50, z1: 40 }, { x0: 160, x1: 236, z0: -45, z1: -35 }];
// the beach road along the lake, the road up the Michigan shore to St. Joseph
W.LS_ROAD = [[-10, 0], [40, -10], [100, -30], [160, -40]];
W.LS_LIGHTS = [[-60, shoreZ(-60) - 40], [228, shoreZ(228) - 40]];

// ---------------- people ----------------
const NPCS = [
  // Michigan City
  { id: 'mc_keeper', sex: 'f', n: 'Miss Harriet Colfax', t: 'Lighthouse Keeper', x: -60, z: -46, ry: Math.PI, col: 0x2a2a3a, hat: null, look: 'bonnet', quest: true, lvl: 30,
    hello: 'I have kept the Michigan City light for fifteen years and never let it go dark one night. Lately ships are steering for lights I never lit, and running onto the bars. Somebody is hanging lanterns on the dunes.' },
  { id: 'mc_master', n: 'Captain Silas Pullman', t: 'Harbormaster', x: -60, z: -10, ry: Math.PI / 2, col: 0x22304a, hat: 0x141a2a, look: 'cap', quest: true, lvl: 30,
    hello: 'Lumber in, lumber out, and the whole of Chicago\'s rebuilding comes past this harbor. The lake gives and the lake takes. This year the dunes have been taking too.' },
  { id: 'mc_inn', sex: 'f', n: 'Mrs. Ellen Jewell', t: 'Jewell House', x: -90, z: -11, ry: Math.PI, col: 0x5a2a2a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 30,
    hello: 'Whitefish, perch, potatoes and a clean bed. The lake men eat here when they\'re ashore and the railroad men when they\'re not.' },
  { id: 'mc_store', n: 'John Barker', t: 'Barker\'s Store', x: -30, z: -11, ry: Math.PI, col: 0x3a3a4a, hat: 0x22222a, vendor: true, quest: true, lvl: 30,
    hello: 'Rope, lamp oil, cartridges and canned oysters. I buy whatever the beach coughs up, if it\'s honestly come by. Mostly.' },
  { id: 'mc_smith', n: 'Henrik Lund', t: 'Trail Creek Smithy', x: -90, z: 11, ry: 0, col: 0x3a2a22, hat: null, lvl: 30, hello: 'Anchors, chain, and your gear. Set it on the anvil.' },
  { id: 'mc_station', n: 'Walter Haines', t: 'Michigan Central Depot', x: -60, z: 56, ry: Math.PI, col: 0x2d3e5a, hat: 0x1a2436, quest: true, lvl: 30,
    hello: 'The Michigan Central. Chicago is an hour round the lake, and Detroit a day the other way.' },
  { id: 'mc_post', sex: 'f', n: 'Mrs. Abigail Hale', t: 'Postmistress', x: -76, z: -11, ry: Math.PI, col: 0x3a3a4a, hat: null, look: 'bonnet', lvl: 30, talk: 'The mail comes by train. The box is on the hotel porch.' },
  { id: 'mc_preacher', n: 'Reverend Josiah Brand', t: 'Trinity Church', x: -110, z: -40, ry: Math.PI, col: 0x1e1e22, hat: 0x111114, quest: true, lvl: 30,
    hello: 'There is a bog in the hollow west of town, between the dunes, where the sand gave way under a wagon in my father\'s time. The family in the wagon has started coming back up.' },
  { id: 'mc_hermit', n: 'Old Ben Bailly', t: 'Dune Hermit', x: BALDY[0] + 8, z: BALDY[1] + 10, ry: Math.PI / 4, col: 0x4a3a2a, hat: 0x2a2018, quest: true, lvl: 30,
    hello: 'You hear that? The sand sings when you walk on it. My grandfather traded furs on this shore before there was a Chicago. I come up here to listen to the dunes. They tell me things.' },
  // St. Joseph
  { id: 'sj_boss', n: 'Mayor Lucius Pike', t: 'St. Joseph', x: 170, z: -51, ry: Math.PI, col: 0x2a2a34, hat: 0x18181e, look: 'tophat', quest: true, lvl: 30,
    hello: 'Peaches, lumber and steamboats. Chicago eats our fruit and builds with our pine. And now there are pirates in the pine and something in the lake that frightens the steamboat men, and I am supposed to fix both.' },
  { id: 'sj_inn', sex: 'f', n: 'Mrs. Opal Graham', t: 'Lake House', x: 182, z: -51, ry: Math.PI, col: 0x6a2a3a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 30,
    hello: 'Peach pie, smoked whitefish and coffee. The view is the lake; the lake is free.' },
  { id: 'sj_chandler', n: 'Gustav Ernst', t: 'Ship Chandler', x: 210, z: -51, ry: Math.PI, col: 0x3a3a3e, hat: 0x2a2a2e, quest: true, lvl: 30,
    hello: 'Canvas, cordage, tar and compasses. Whatever a ship needs, and whatever washes up after a ship stops needing it.' },
  { id: 'sj_smith', n: 'Jacob Kruse', t: 'St. Joseph Smithy', x: 210, z: -29, ry: 0, col: 0x3a2a22, hat: null, lvl: 30, hello: 'Peach knives, saw blades and your gear. Hand it over.' },
  { id: 'sj_agent', n: 'Timber Agent Morris Whitlock', t: 'U.S. Land Office', x: 170, z: -29, ry: 0, col: 0x22304a, hat: 0x141a2a, quest: true, lvl: 30,
    hello: 'The government\'s pine is being cut and floated off by men who never bought an acre. Timber piracy, they call it in Washington. Out here they call it business.' },
];
const TRAINERS = [{ id: 'mc_mentor', n: 'Captain Nils Thorvaldsen', t: 'Mentor of Every Calling', x: -60, z: -30, ry: Math.PI, col: 0x2a2a3a, hat: 0x1a1a24, lvl: 30,
  hello: 'Forty years on the lakes, schooners and steamers. Wrecked three times and never drowned once. I\'ll teach you any Calling.' }];

// ---------------- monsters ----------------
const MOBS = {
  dunecoyote: { n: 'Dune Coyote', kind: 'beast', lvl: [10, 11], model: 'coyote', col: 0xb09a70, speed: 1.1, atk: 2.1, social: 8, aggro: 9 },
  wrecker: { n: 'Dune Wrecker', kind: 'human', lvl: [11, 12], model: 'human', col: 0x4a4a3a, hat: 0x2a2a20, kerchief: 0x3a3a3a, ranged: 20, speed: 1.0, atk: 2.3, social: 14, aggro: 13 },
  sailor: { n: 'Drowned Sailor', kind: 'undead', lvl: [11, 12], model: 'human', col: 0x3a4a5a, hat: 0x1a2a3a, hunch: true, speed: 0.95, atk: 2.3, social: 12, aggro: 12 },
  boghaint: { n: 'Bog Haint', kind: 'undead', lvl: [12, 13], model: 'wraith', col: 0x90a080, ranged: 20, speed: 0.95, atk: 2.4, social: 10, aggro: 12, school: 'shadow' },
  timberpirate: { n: 'Timber Pirate', kind: 'human', lvl: [12, 13], model: 'human', col: 0x7a2a22, hat: 0x2a2a2a, kerchief: 0x2a2a3a, speed: 1.0, atk: 2.4, social: 14, aggro: 13 },
  mibear: { n: 'Michigan Black Bear', kind: 'beast', lvl: [13, 14], model: 'wolf', col: 0x1a1816, scale: 1.5, speed: 1.05, atk: 2.4, social: 8, aggro: 11 },
  lightner: { n: 'Captain Jack Lightner', kind: 'human', lvl: [13, 13], model: 'human', col: 0x3a3a3a, hat: 0x1a1a1a, kerchief: 0xc0a040, ranged: 24, elite: true, scale: 1.2, speed: 1.0, atk: 2.4, social: 16, aggro: 16, named: true },
  serpent: { n: 'The Serpent of St. Joseph', kind: 'beast', lvl: [15, 15], model: 'gator', col: 0x5a6a6a, glow: 0x80e0ff, elite: true, scale: 2.7, speed: 0.95, atk: 2.5, social: 20, aggro: 20, named: true },
  // rare creatures
  singingsands: { n: 'The Singing Sands', kind: 'undead', lvl: [11, 11], model: 'wraith', col: 0xe0c890, scale: 1.6, ranged: 22, speed: 1.1, atk: 2.4, social: 4, aggro: 12, named: true, rare: true, school: 'shadow' },
  dunestag: { n: 'The Dune Stag', kind: 'beast', lvl: [12, 12], model: 'coyote', col: 0x7a5a3a, scale: 1.7, speed: 1.25, atk: 2.3, social: 4, aggro: 8, named: true, rare: true },
  icewolf: { n: 'The Ice Wolf', kind: 'beast', lvl: [14, 14], model: 'wolf', col: 0xe8f0f8, glow: 0x80c0ff, scale: 1.8, speed: 1.2, atk: 2.4, social: 4, aggro: 12, named: true, rare: true },
};
const NAMED = {
  lightner: { q: 2, ilb: 1, drops: 1, items: [
    { n: 'Wrecker\'s Storm Lantern', s: 'trinket', cls: 'lamplighter', q: 2, sfx: 'preacher' }, { n: 'Lightner\'s Boarding Pistol', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' },
    { n: 'Salvaged Captain\'s Coat', s: 'chest', cls: 'drifter', q: 2, sfx: 'sidewinder' }, { n: 'Sand-Scoured Cutlass', s: 'weapon', cls: 'warden', q: 2, sfx: 'grit' }] },
  serpent: { q: 2, ilb: 2, drops: 2, items: [
    { n: 'Serpent-Scale Hauberk', s: 'chest', cls: 'warden', q: 2, sfx: 'bulwark' }, { n: 'Freshwater Pearl', s: 'neck', cls: 'hexer', q: 2, sfx: 'prophet' },
    { n: 'Lighthouse Lens Charm', s: 'trinket', cls: 'lamplighter', q: 2, sfx: 'preacher' }, { n: 'Harpoon of the Inland Sea', s: 'weapon', cls: 'drifter', q: 2, sfx: 'hawk' },
    { n: 'Steamboat Captain\'s Rifle', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' }, { n: 'Sealskin Sea Boots', s: 'feet', cls: 'warden', q: 2, sfx: 'grit' }] },
  singingsands: { q: 2, ilb: 1, drops: 1, items: [
    { n: 'Glass of Fused Sand', s: 'trinket', cls: 'hexer', q: 2, sfx: 'prophet' }, { n: 'Dune-Wind Wraps', s: 'wrist', cls: 'lamplighter', q: 2, sfx: 'preacher' }] },
  dunestag: { q: 2, ilb: 1, drops: 1, items: [
    { n: 'Antler-Hilt Knife', s: 'weapon', cls: 'drifter', q: 2, sfx: 'sidewinder' }, { n: 'Buckskin Leggings', s: 'legs', cls: 'drifter', q: 2, sfx: 'hawk' }] },
  icewolf: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'Ice Wolf Mantle', s: 'shoulders', cls: 'warden', q: 2, sfx: 'bulwark' }, { n: 'Rime Fang', s: 'neck', cls: 'gunslinger', q: 2, sfx: 'rattler' }] },
};

// ---------------- quests ----------------
const at = (x, z) => ({ x, z, map: M });
const QUESTS = {
  chi_shore: { n: 'Round the Lake', giver: 'chi_boss', lvl: 10, req: [], at: at(-60, -10), fin: true,
    text: 'Half of Chicago\'s new lumber comes in through Michigan City, round the bottom of the lake, and the harbormaster says the ships are wrecking on the bars in clear weather. Somebody is costing this city money. Take the Michigan Central from the depot and find Captain Pullman.',
    obj: [{ k: 'talk', npc: 'mc_master', n: 1, d: 'Speak with Captain Pullman at Michigan City' }], xp: 1200, money: 300, done: '' },
  mc_coyotes: { n: 'Coyotes in the Dunes', giver: 'mc_master', lvl: 10, req: [], at: at(40, -60),
    text: 'Coyotes den in the dunes east of town and come down to the beach after anything washed up, which this year includes sailors. Kill ten of them before they get bold enough to come into town.',
    obj: [{ k: 'kill', mobs: ['dunecoyote'], n: 10, d: 'Dune Coyotes' }], xp: 1600, money: 450, gear: 'wrist', done: 'Ten. The beach is safer to walk now. Mostly.' },
  mc_wreckers: { n: 'False Lights', giver: 'mc_keeper', lvl: 11, req: [], at: at(-240, -100),
    text: 'Wreckers live in the dunes west of the Hoosier Slide. On dark nights they hang lanterns where my light ought to be, and the ships steer for them and run aground, and the wreckers strip the cargo and the dead. Put eight of them down.',
    obj: [{ k: 'kill', mobs: ['wrecker'], n: 8, d: 'Dune Wreckers' }], xp: 1900, money: 500, gear: 'hands', done: 'Eight. Their captain is still out there. Jack Lightner, they call him, and he likes the name.' },
  mc_lanterns: { n: 'Put Out the Lights', giver: 'mc_keeper', lvl: 11, req: [], at: at(-220, -90),
    text: 'Their lanterns are still hanging on poles along the dune tops west of town. Take them down, all of them you can find. Bring me six, so I can show the Lighthouse Board what has been happening on my shore.',
    obj: [{ k: 'pick', item: 'falselantern', n: 6, d: 'False Lanterns' }], xp: 1400, money: 400, done: 'Six. Painted red to look like a harbor light. The devils.' },
  mc_sailors: { n: 'The Wreck of the Augusta', giver: 'mc_master', lvl: 11, req: [], at: at(-150, -112),
    text: 'The Augusta went onto the bar below the Hoosier Slide last fall with eleven men. Her hull is still on the beach. Her crew have started walking up out of the surf at night, looking for the light that killed them. Lay eight of them to rest.',
    obj: [{ k: 'kill', mobs: ['sailor'], n: 8, d: 'Drowned Sailors laid to rest' }], xp: 1800, money: 480, gear: 'legs', done: 'God rest them. I knew some of those men.' },
  mc_baldy: { n: 'The Singing Dunes', giver: 'mc_inn', lvl: 10, req: [], at: at(BALDY[0] + 8, BALDY[1] + 10), fin: true,
    text: 'Old Ben Bailly sits on top of Mount Baldy, the big dune west of town, and listens to the sand sing. He comes down for supper once a week and he hasn\'t come down in two. Take him a basket, and see that he\'s still breathing.',
    obj: [{ k: 'talk', npc: 'mc_hermit', n: 1, d: 'Bring the basket to Old Ben on Mount Baldy' }], xp: 1300, money: 300, done: 'Supper! Sit. Listen. That sound is the sand, rubbing on itself. And that other sound, the one like a voice? That is not the sand.' },
  mc_bog: { n: 'The Bog in the Hollow', giver: 'mc_preacher', lvl: 12, req: [], at: at(BOG[0], BOG[1]),
    text: 'The bog between the dunes west of town swallowed a wagon and a family forty years ago. Now pale things rise out of it at dusk and drift toward the lights of town. Put eight of them down, and I will pray over the hollow.',
    obj: [{ k: 'kill', mobs: ['boghaint'], n: 8, d: 'Bog Haints laid to rest' }], xp: 2000, money: 520, gear: 'shoulders', done: 'Thank you. Peace, at last, for them and for us.' },
  mc_lightner: { n: 'King of the Wreckers', giver: 'mc_keeper', lvl: 12, req: ['mc_wreckers'], at: at(-252, 30),
    text: 'Jack Lightner keeps a shack in the back dunes behind the Hoosier Slide, full of what he has stolen off dead men. He is a fair shot and a worse man. Take a posse, and end his trade on my shore.',
    obj: [{ k: 'kill', mobs: ['lightner'], n: 1, d: 'Captain Jack Lightner' }], xp: 2400, money: 900, gq: 2, done: 'Then the only light on this shore is mine. Thank you. Every captain on the lake owes you, and not one will ever know it.' },
  mc_stjoe: { n: 'Up the Michigan Shore', giver: 'mc_master', lvl: 12, req: [], at: at(170, -51), fin: true,
    text: 'Mayor Pike at St. Joseph, up the shore road to the northeast, writes that timber pirates are working the government pine and something is frightening the steamboats off his piers. He asked for somebody who has dealt with the wreckers. That would be you.',
    obj: [{ k: 'talk', npc: 'sj_boss', n: 1, d: 'Speak with Mayor Pike at St. Joseph' }], xp: 1500, money: 400, done: '' },
  // St. Joseph
  sj_pirates: { n: 'Timber Pirates', giver: 'sj_agent', lvl: 12, req: [], at: at(150, 80),
    text: 'The timber pirates have a camp in the pine south of town, past the railroad. They cut the government\'s trees, stamp their own marks on the logs and float them down to Chicago. Shut them down: eight of them.',
    obj: [{ k: 'kill', mobs: ['timberpirate'], n: 8, d: 'Timber Pirates' }], xp: 2000, money: 520, gear: 'head', done: 'Eight. Washington will send me a letter of commendation in a year or two. I will send you this now.' },
  sj_marks: { n: 'Stolen Brands', giver: 'sj_agent', lvl: 13, req: [], at: at(150, 80),
    text: 'Bring me six of their log brands, the hammers they stamp their false marks with. With those I can prove in court which logs in the Chicago yards were stolen.',
    obj: [{ k: 'drop', mobs: ['timberpirate'], ch: 0.5, item: 'Pirate Log Brand', n: 6, d: 'Pirate Log Brands' }], xp: 1900, money: 600, done: 'Six! The lumber barons in Chicago are going to have some explaining to do.' },
  sj_bears: { n: 'Bears in the Orchards', giver: 'sj_inn', lvl: 13, req: [], at: at(120, -10),
    text: 'Black bears come out of the woods into the peach orchards west of town every fall, and this year they have taken a pickers\' cabin apart to get at the preserves. Kill eight. I\'ll bake you a pie for every one.',
    obj: [{ k: 'kill', mobs: ['mibear'], n: 8, d: 'Michigan Black Bears' }], xp: 2200, money: 560, gear: 'chest', done: 'Eight pies, then. You may want help eating them.' },
  sj_cargo: { n: 'What the Lake Gives Back', giver: 'sj_chandler', lvl: 13, req: [], at: at(140, -110),
    text: 'A schooner broke up off the beach west of town in the last blow, and her cargo is washing up along the sand. The salvage belongs to the owners, and the owners pay me a fee. Bring me six crates before the wreckers find them.',
    obj: [{ k: 'pick', item: 'cargocrate', n: 6, d: 'Washed-up Cargo Crates' }], xp: 1800, money: 500, done: 'Six. Nails, axe heads and tinned peaches. A good honest haul.' },
  sj_serpent: { n: 'The Serpent of St. Joseph', giver: 'sj_boss', lvl: 14, req: ['sj_pirates'], at: at(238, -108),
    text: 'Three steamboat captains have seen it off the north pier: long as a schooner, grey as the lake, with a head like a horse. Last week it came up onto the beach and took a fisherman. Bring friends and kill it, before the steamboats stop calling and the town dies.',
    obj: [{ k: 'kill', mobs: ['serpent'], n: 1, d: 'The Serpent of St. Joseph' }], xp: 3200, money: 1500, gq: 2, done: 'It\'s dead? Then the boats will come back, and the town will live. You have the thanks of every soul in St. Joseph.' },
};
const ORDER = ['chi_shore', 'mc_coyotes', 'mc_baldy', 'mc_wreckers', 'mc_lanterns', 'mc_sailors', 'mc_bog', 'mc_lightner', 'mc_stjoe',
  'sj_pirates', 'sj_marks', 'sj_bears', 'sj_cargo', 'sj_serpent'];
D.LS_QUESTS = ORDER.slice();

// ---------------- the region ----------------
const giverFaction = {}; for (const q of Object.values(QUESTS)) if (q.giver.indexOf('chi_') !== 0) giverFaction[q.giver] = 'lakemen';
W.defineRegion({
  id: M, n: 'The Lake Michigan Shore', home: 'Michigan City', state: 'Indiana and Michigan', personage: 'outlaw', lvl: [10, 15], lon: -86.9, lat: 41.72,
  sky: { hor: 0xe0e6ec, top: 0x4a80c8, sun: 0xfff4e0, k: 0.3 }, noDust: true,
  height: W.lakeshoreHeight, buildings: W.LS_BUILDINGS, streets: STREETS,
  start: { x: -60, z: 56 }, grave: { x: -120, z: 80 }, rail: { x: -60, z: 56, npc: 'mc_station' },
  labels: [['Michigan City', -60, 40], ['Lake Michigan', 0, -220], ['St. Joseph', 200, 0], ['St. Joseph River', sjX(100), 100], ['The Hoosier Slide', SLIDE[0], SLIDE[1] - 30], ['Mount Baldy', BALDY[0], BALDY[1] + 30],
    ['The Bog', BOG[0], BOG[1] + 28], ['Wreck of the Augusta', -150, -100], ['Peach Orchards', 110, 10], ['Pine Woods', 150, 120]],
  area(x, z) {
    if (Math.hypot(x + 60, z) < 52) return 'Michigan City';
    if (Math.hypot(x - 200, z + 40) < 44) return 'St. Joseph';
    if (W.LS_PIERK(x, z) > 0.5) return 'The Pier';
    if (z - shoreZ(x) < -6) return 'Lake Michigan';
    if (Math.abs(x - sjX(z)) < 14) return 'St. Joseph River';
    if (z - shoreZ(x) < 6) return 'The Beach';
    if (Math.hypot(x - SLIDE[0], z - SLIDE[1]) < 30) return 'The Hoosier Slide';
    if (Math.hypot(x - BALDY[0], z - BALDY[1]) < 22) return 'Mount Baldy';
    if (Math.hypot(x - BOG[0], z - BOG[1]) < BOG[2] + 4) return 'The Bog';
    if (W.LS_DUNEK(x, z) > 0.4) return 'The Dunes';
    if (x > 80 && x < 160 && z > -40 && z < 40) return 'Peach Orchards';
    return z > RAIL_Z ? 'Pine Woods' : 'The Oak Woods';
  },
  npcs: NPCS, trainers: TRAINERS, mobs: MOBS, named: NAMED,
  spawns: [['dunecoyote', 40, -60, 20, 8], ['dunecoyote', 80, -70, 12, 3],
    ['wrecker', -240, -96, 16, 8], ['wrecker', -270, -70, 10, 3], ['lightner', -252, 30, 2, 1],
    ['sailor', -150, -110, 12, 8], ['sailor', -120, -112, 6, 3],
    ['boghaint', BOG[0], BOG[1], 16, 8], ['boghaint', BOG[0] + 20, BOG[1] + 18, 8, 3],
    ['timberpirate', 150, 90, 16, 8], ['timberpirate', 120, 110, 8, 3],
    ['mibear', 120, -10, 18, 7], ['mibear', 90, 30, 10, 3], ['serpent', 238, -108, 2, 1],
    ['singingsands', SLIDE[0], SLIDE[1], 4, 1], ['dunestag', -280, 120, 4, 1], ['icewolf', 290, 180, 4, 1]],
  picks: { falselantern: { hint: 'A red-painted lantern on a pole, hung where no harbor is. Miss Colfax wants it.' }, cargocrate: { hint: 'A waterlogged crate stenciled with a Chicago merchant\'s mark. Gustav Ernst wants it.' } },
  pickups: [['falselantern', -220, -90, 30, 10, 'False Lantern'], ['cargocrate', 140, -110, 30, 10, 'Cargo Crate']],
  nodes: [['sage', -40, 100, 60, 6], ['sage', 150, 100, 40, 4], ['copper', SLIDE[0], SLIDE[1], 30, 4], ['silver', 280, 160, 30, 3], ['ghost', -150, -110, 16, 3], ['ghost', BOG[0], BOG[1], 16, 2]],
  quests: QUESTS, order: ORDER,
  explore: [['Michigan City', -60, 0, 34], ['The Michigan City Light', -60, shoreZ(-60) - 36, 8], ['The Hoosier Slide', SLIDE[0], SLIDE[1], 16], ['Mount Baldy', BALDY[0], BALDY[1], 12], ['The Bog', BOG[0], BOG[1], 14],
    ['Wreck of the Augusta', -150, -110, 12], ['St. Joseph', 200, -40, 30], ['The St. Joseph Light', 228, shoreZ(228) - 36, 8], ['The Peach Orchards', 110, 0, 22], ['The Pirate Camp', 150, 80, 16]],
  mailboxes: [{ x: -74, z: -9 }, { x: 196, z: -49 }], forge: { x: -90, z: 34, n: 'Trail Creek forge' },
  rails: [[M, 'chicago', 10]],
  repairers: ['mc_smith', 'sj_smith'],
  svc: { mc_store: ['vendor'], mc_inn: ['vendor'], sj_inn: ['vendor'], mc_station: ['travel'], mc_post: ['bank'], mc_smith: ['vendor'], sj_smith: ['vendor'], mc_mentor: ['trainer'] },
  notes: { mc_store: 'General store: tonics, coffee, sells your junk', mc_inn: 'Hotel: food and drink', sj_inn: 'Hotel: food and drink', mc_station: 'Rail to Chicago', mc_post: 'Post office and mailbox',
    mc_smith: 'Repairs your gear', sj_smith: 'Repairs your gear', mc_mentor: 'Trains every Calling', mc_master: 'Quartermaster, Lake Men\'s goods' },
  factions: { lakemen: { n: 'The Lake Men', d: 'The keepers, captains, fishermen, fruit growers and lumber hands of the Lake Michigan shore. Friendly or better opens the harbormaster\'s goods.', qm: 'mc_master', start: 0 } },
  giverFaction,
  killRep: { dunecoyote: [['lakemen', 3]], wrecker: [['lakemen', 5]], sailor: [['lakemen', 4]], boghaint: [['lakemen', 4]], timberpirate: [['lakemen', 5]], mibear: [['lakemen', 4]], lightner: [['lakemen', 120]], serpent: [['lakemen', 200]],
    singingsands: [['lakemen', 40]], dunestag: [['lakemen', 40]], icewolf: [['lakemen', 40]] },
  factionGoods: { lakemen: [[4, 'back', 2, 12, 'Oilskin Storm Cloak', 1200], [5, 'trinket', 2, 13, 'Lighthouse Brass Key', 1800], [6, 'weapon', 3, 15, 'Life-Saving Service Rifle', 4200], [6, 'chest', 3, 15, 'Lake Captain\'s Pea Coat', 4200]] },
  questRep: { mc_lightner: 400, sj_serpent: 600 },
});
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qlakeshore', 1, 'Lake Man', 'Complete every quest on the Lake Michigan Shore.', 20, 1, ch => D.LS_QUESTS.every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_lakeshore', 2, 'Singing Sands', 'Visit Michigan City, the Michigan City Light, the Hoosier Slide, Mount Baldy, the Bog, the Wreck of the Augusta, St. Joseph, the St. Joseph Light, the Peach Orchards and the Pirate Camp.', 15, 10,
    ch => D.EXPLORE.filter(X => X[4] === M && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['serpent', 3, 'Sea Serpent of the Inland Sea', 'Defeat the Serpent of St. Joseph.', 15, 1, 'kill:serpent']);
  add(['rares_lakeshore', 3, 'Shore Legends', 'Defeat the three rare creatures of the Lake Michigan Shore: the Singing Sands, the Dune Stag and the Ice Wolf.', 15, 3,
    ch => ['singingsands', 'dunestag', 'icewolf'].filter(m => ch.ach && ch.ach.c && ch.ach.c['kill:' + m]).length]);
}

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
