// SUNDOWN REACH - 0.59: the Union's own ground. Since the Black Noon and the stolen election of 1876 the Southern states
// have walked out again and raised the Confederacy at Richmond; the six Personage capitals have declared themselves
// open cities that trade with both. A Union Soldier musters in at Camp Reynolds on the York Pike outside Gettysburg,
// Pennsylvania (levels 1 to 10), where the battlefield of 1863 has not stayed quiet: the town and the Diamond, the
// Lutheran Seminary on Seminary Ridge, Cemetery Hill and the Evergreen gatehouse, Culp's Hill and Spangler's Spring,
// the Wheatfield and the Peach Orchard, Devil's Den, the Valley of Death, the two Round Tops and Camp Letterman's
// hospital tents, where the Sanitary Commission's galvanists work. Then Washington City, the Union capital (levels 10
// to 13): the Capitol and its new dome on Jenkins Hill, Pennsylvania Avenue, the Treasury and the Executive Mansion,
// the Willard, the Patent Office, Center Market, the Baltimore and Potomac depot on the Mall, the Smithsonian's red
// castle, the unfinished Washington Monument, the Navy Yard, Foggy Bottom's gasworks, the Long Bridge and Arlington.
// Every rider of every Personage may serve the Union; only the Union Soldier and the Mad Scientist must.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const GB = 'gettysburg', DC = 'washington';
const bump = (x, z, cx, cz, r, h) => h * Math.exp(-((x - cx) * (x - cx) + (z - cz) * (z - cz)) / (r * r));
const ridge = (x, z, x0, z0, x1, z1, r, h) => { const dx = x1 - x0, dz = z1 - z0, L2 = dx * dx + dz * dz; let t = ((x - x0) * dx + (z - z0) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; const px = x0 + dx * t, pz = z0 + dz * t; return h * Math.exp(-((x - px) * (x - px) + (z - pz) * (z - pz)) / (r * r)); };
W.WAR_BUMP = bump; W.WAR_RIDGE = ridge;
// a row of buildings along a street: [x0, x1, z, depth, height, kinds, face, gap]
const row = (out, x0, x1, z, dep, h, kinds, face, seed, gap) => { const r = D.rng(seed); let x = x0; while (x < x1 - 6) { const w = Math.min(x1 - x, 9 + Math.floor(r() * 6)); if (w < 7) break; out.push([x + w / 2, z, w - (gap || 1), dep, h[0] + r() * (h[1] - h[0]), kinds[Math.floor(r() * kinds.length)], '', face]); x += w; } return out; };
W.WAR_ROW = row;

// ================= Adams County: Gettysburg and the field of 1863 =================
const creekX = (z) => 150 + 8 * Math.sin(z / 70), plumX = (z) => 8 + 4 * Math.sin(z / 26);
const CAMP = [215, -150], LETTERMAN = [262, -60], EVERGREEN = [8, -70], DEN = [-16, 212], LRT = [44, 196], BRT = [66, 266], CULP = [112, -36];
const WHEAT = [-56, 160, 30], PEACH = [-118, 116, 26], SEMINARY = [-118, -150];
W.GB_CREEK = creekX; W.GB_PLUM = plumX; W.GB_CAMP = CAMP; W.GB_LETTERMAN = LETTERMAN; W.GB_EVERGREEN = EVERGREEN; W.GB_DEN = DEN; W.GB_LRT = LRT; W.GB_BRT = BRT; W.GB_CULP = CULP;
W.GB_WHEAT = WHEAT; W.GB_PEACH = PEACH; W.GB_SEMINARY = SEMINARY; W.GB_RAIL_Z = -216;
W.GB_WATER = { creek: 3.2 };
W.GB_WOODS = (x, z) => Math.max(ss(26, 8, Math.hypot(x - CULP[0], z - CULP[1]) - 26), ss(30, 10, Math.hypot(x - BRT[0], z - BRT[1]) - 30), ss(14, 4, Math.abs(x + 118) - 14) * ss(-240, -200, z) * ss(160, 120, z) * 0.7);
W.gettysburgHeight = function (x, z) {
  let h = 5 + 0.9 * noise(x / 80, z / 80) + 0.18 * noise(x / 13, z / 13);
  h += ridge(x, z, -118, -270, -122, 230, 34, 4.5);                    // Seminary Ridge
  h += ridge(x, z, 12, -60, 28, 150, 26, 3.2);                         // Cemetery Ridge
  h += bump(x, z, EVERGREEN[0], EVERGREEN[1] + 10, 34, 5.5);           // Cemetery Hill
  h += bump(x, z, CULP[0], CULP[1], 36, 11) + bump(x, z, CULP[0] + 22, CULP[1] - 30, 22, 5);
  h += bump(x, z, LRT[0], LRT[1], 26, 15) + bump(x, z, BRT[0], BRT[1], 34, 24);
  h -= bump(x, z, DEN[0] + 8, DEN[1], 22, 2.5);
  // Plum Run in its stony valley, Rock Creek in the east: shallow enough to wade
  h -= 1.6 * ss(7, 1.5, Math.abs(x - plumX(z))) * ss(110, 150, z);
  h -= (h - 1.0) * ss(14, 6, Math.abs(x - creekX(z)));
  // the town sits level
  h += (5.2 - h) * ss(70, 54, Math.hypot(x, (z + 150) * 1.1)) * 0.9;
  h += (5.0 - h) * ss(44, 30, Math.hypot(x - CAMP[0], z - CAMP[1]));
  return h;
};

// ---------------- the town ----------------
const GB_NAMED = [
  [-28, -168, 18, 16, 10.5, 'hotel', 'McClellan House', 's'],
  [27, -168, 16, 14, 9.5, 'frame', 'Wills House', 's'],
  [-28, -128, 18, 14, 9, 'bank', 'Gettysburg National Bank', 'n'],
  [27, -128, 16, 14, 8, 'store', 'Fahnestock Brothers', 'n'],
  [-62, -168, 18, 22, 11, 'church', 'Christ Lutheran Church', 's'],
  [20, -96, 22, 18, 12, 'cityhall', 'Adams County Courthouse', 'w'],
  [62, -168, 16, 12, 6, 'stable', 'Eagle Livery', 's'],
  [62, -128, 18, 14, 7.5, 'smithy', 'Carlisle Street Forge', 'n'],
  [20, -200, 28, 12, 8, 'depot', 'Gettysburg Depot', 's'],
  [SEMINARY[0], SEMINARY[1], 30, 16, 12, 'hall', 'Lutheran Seminary', 'e'],
  [-10, -250, 34, 18, 13, 'hall', 'Pennsylvania College', 's'],
  [EVERGREEN[0], EVERGREEN[1], 12, 7, 8, 'gatehouse', 'Evergreen Cemetery', 'n'],
  // Camp Reynolds: the quartermaster's store, the mess hall and the corral; tents round the drill field
  [CAMP[0] - 20, CAMP[1] - 26, 16, 10, 6.5, 'frame', 'Quartermaster', 's'],
  [CAMP[0] + 20, CAMP[1] - 26, 20, 11, 7, 'barn', 'Mess Hall', 's'],
  [CAMP[0] + 32, CAMP[1] + 22, 16, 12, 6, 'stable', 'Camp Corral', 'w'],
  // Camp Letterman: the Sanitary Commission's galvanic laboratory among the hospital tents
  [LETTERMAN[0], LETTERMAN[1] - 22, 22, 13, 8, 'hall', 'Sanitary Commission Laboratory', 's'],
  // farms on the field: the Trostle barn, the Rose farm, the Bliss barn, the Slyder place
  [-28, 104, 16, 11, 7, 'barn', 'Trostle Farm', 'e'], [-80, 196, 14, 10, 6.5, 'barn', 'Rose Farm', 's'], [-62, 40, 16, 11, 7, 'barn', 'Bliss Farm', 'e'],
  [-60, 252, 12, 9, 6, 'frame', 'Slyder Place', 'e'], [-140, 80, 12, 9, 6, 'frame', 'Sherfy House', 'e'],
];
const GB_FILL = [];
row(GB_FILL, -88, -38, -192.5, 11, [6, 8.5], ['frame', 'brickrow', 'frame'], 's', 61);
row(GB_FILL, 38, 88, -192.5, 11, [6, 8.5], ['brickrow', 'frame', 'store'], 's', 62);
row(GB_FILL, -88, -38, -105.5, 11, [6, 8.5], ['frame', 'brickrow'], 'n', 63);
row(GB_FILL, 40, 88, -105.5, 11, [6, 8], ['frame', 'frame', 'brickrow'], 'n', 64);
row(GB_FILL, -52, -12, -232, 10, [5.5, 7], ['frame'], 's', 65);
row(GB_FILL, 26, 70, -232, 10, [5.5, 7], ['frame', 'brickrow'], 's', 66);
for (const B of GB_FILL) if (Math.abs(B[0]) < 12) B[2] = 0;   // keep Baltimore and Carlisle streets open
W.GB_BUILDINGS = GB_NAMED.concat(GB_FILL.filter(B => B[2] > 6));
const GB_STREETS = [
  { x0: -96, x1: 96, z0: -156, z1: -140 }, { x0: -6, x1: 6, z0: -214, z1: -60 }, { x0: -96, x1: 96, z0: -118, z1: -112 },
  { x0: -16, x1: 16, z0: -164, z1: -132 },   // the Diamond
  { x0: -96, x1: 96, z0: -186, z1: -180 }, { x0: -60, x1: 80, z0: -224, z1: -218 },
  { x0: 96, x1: CAMP[0] - 30, z0: -154, z1: -146 },   // the York Pike to Camp Reynolds
];
W.GB_STREETS = GB_STREETS;
// the Emmitsburg Road and the Taneytown Road south out of town, the Baltimore Pike to Culp's Hill, the Hanover road east
W.GB_ROADS = [[[0, -60], [-30, 0], [-80, 100], [-130, 170], [-190, 260], [-230, 320]], [[0, -60], [14, 40], [26, 140], [30, 300]], [[6, -60], [60, -40], [140, -10], [210, 30], [320, 60]],
  [[CAMP[0] + 24, CAMP[1]], [LETTERMAN[0], LETTERMAN[1] - 6], [320, -40]]];

// ---------------- people ----------------
const blue = 0x2a3a6a, kepi = 0x22305a;
const GB_NPCS = [
  // Camp Reynolds
  { id: 'gb_captain', n: 'Captain Josiah Hale', t: 'Camp Reynolds', x: CAMP[0], z: CAMP[1] - 12, ry: Math.PI, col: blue, hat: kepi, cap: 'kepi', belt: 1, quest: true, lvl: 25,
    hello: 'Welcome to Camp Reynolds, recruit. Every Personage under the flag drills on this field. The war came back with the Black Noon, and the dead of sixty-three came back with it. You will learn to fight both.' },
  { id: 'gb_sgt', sex: 'f', n: 'Sergeant Mary Kowalski', t: 'Drill Sergeant', x: CAMP[0] - 8, z: CAMP[1] + 4, ry: 0, col: blue, hat: kepi, cap: 'kepi', belt: 1, quest: true, lvl: 20,
    hello: 'Feet together, chin up. Ninety days ago I was a seamstress in Pittsburgh. Now I teach farm boys and ironworkers to load nine rounds a minute.' },
  { id: 'gb_qm', n: 'Quartermaster Abner Fry', t: 'Quartermaster', x: CAMP[0] - 20, z: CAMP[1] - 19, ry: 0, col: 0x3a3a4a, hat: kepi, cap: 'kepi', vendor: true, quest: true, lvl: 20,
    hello: 'Hardtack, coffee, powder and caps. Sign here. And here. The Army runs on paper, and the rats run on my hardtack.' },
  { id: 'gb_cook', n: 'Old Hannibal', t: 'Camp Cook', x: CAMP[0] + 20, z: CAMP[1] - 19, ry: 0, col: 0x5a4a3a, hat: 0x2a2a2a, vendor: true, lvl: 15,
    hello: 'Bean soup, salt pork and coffee strong enough to float a cartridge. Eat. You\'ll need it.' },
  { id: 'gb_bugler', child: true, n: 'Bugler Tommy Rourke', t: 'Camp Reynolds', x: CAMP[0] + 6, z: CAMP[1] - 6, ry: Math.PI, col: blue, hat: kepi, cap: 'kepi', amb: 1, lvl: 5, talk: 'Reveille at five, mess call at six, drill till noon. I blow taps for the ones who don\'t come back from the field.' },
  { id: 'gb_guard1', n: 'Provost Sentry', t: 'Camp Reynolds', x: CAMP[0] - 34, z: CAMP[1] - 6, ry: -Math.PI / 2, col: blue, hat: kepi, cap: 'kepi', belt: 1, lvl: 35, talk: 'West down the pike is the town. South past the creek the woods on Culp\'s Hill are thick with rattlers this year.' },
  // Camp Letterman
  { id: 'gb_galvani', sex: 'f', n: 'Dr. Cornelia Voss', t: 'Sanitary Commission Galvanist', x: LETTERMAN[0], z: LETTERMAN[1] - 13, ry: 0, col: 0x4a4a52, hat: null, goggles: 1, quest: true, lvl: 25,
    hello: 'Doctor Letterman taught the Army to save its wounded. We teach electricity to save the rest. Don\'t touch the jars. Don\'t touch anything, actually.' },
  { id: 'gb_nurse', sex: 'f', n: 'Matron Ruth Ellery', t: 'Camp Letterman', x: LETTERMAN[0] - 14, z: LETTERMAN[1] + 2, ry: Math.PI / 2, col: 0x4a3a4a, hat: 0xe8e4dc, look: 'bonnet', quest: true, lvl: 20,
    hello: 'Thirteen years ago this field was twenty thousand wounded under canvas. Now it\'s two hundred, and some of them were dead when they came in.' },
  // Gettysburg
  { id: 'gb_provost', n: 'Provost Marshal Daniel Skelly', t: 'Provost Marshal', x: 8, z: -136, ry: Math.PI, col: blue, hat: kepi, cap: 'kepi', belt: 1, quest: true, lvl: 25,
    hello: 'Gettysburg is a border town again, recruit. Copperheads in the taverns, Gray raiders in the fields, and the battlefield won\'t lie still. My job is all three.' },
  { id: 'gb_mayor', sex: 'f', n: 'Burgess Elizabeth Thorn', t: 'Keeper of Evergreen Cemetery', x: EVERGREEN[0], z: EVERGREEN[1] + 8, ry: 0, col: 0x3a2a2a, hat: null, look: 'bonnet', quest: true, lvl: 20,
    hello: 'I buried a hundred men in this ground in sixty-three while my husband was at the war. I know every grave. Lately some of them are empty in the morning.' },
  { id: 'gb_pastor', n: 'Reverend Samuel Schmucker', t: 'Lutheran Seminary', x: SEMINARY[0] + 18, z: SEMINARY[1], ry: Math.PI / 2, col: 0x1e1e22, hat: 0x111114, look: 'tophat', quest: true, lvl: 20,
    hello: 'General Buford watched the first morning from our cupola. We have watched every morning since. The ridge remembers.' },
  { id: 'gb_farmer', n: 'Abraham Trostle', t: 'Farmer', x: -28, z: 115, ry: 0, col: 0x5a4a3a, hat: 0x6a5a3a, look: 'straw', quest: true, lvl: 15,
    hello: 'They shot sixteen horses in my yard in sixty-three. Now gray riders steal what horses I have left, and crows eat the wheat before it\'s cut.' },
  { id: 'gb_photog', n: 'Mr. Timothy Sullivan', t: 'Battlefield Photographer', x: DEN[0] + 26, z: DEN[1] - 34, ry: -Math.PI / 2, col: 0x3a3a3a, hat: 0x1a1a1a, look: 'tophat', quest: true, lvl: 20,
    hello: 'I made a picture of a dead sharpshooter in Devil\'s Den, once. Posed him myself, God forgive me. He\'s been posing for me since. Every plate I take, he\'s in it, and he\'s closer.' },
  { id: 'gb_store', n: 'Henry Fahnestock', t: 'Dry Goods', x: 27, z: -119, ry: 0, col: 0x4a3a2a, hat: 0x2a2018, vendor: true, lvl: 15, hello: 'Fahnestock Brothers: dry goods, notions and the best coffee in Adams County. I buy what you carry in, too.' },
  { id: 'gb_post', sex: 'f', n: 'Miss Tillie Pierce', t: 'Postmistress', x: -8, z: -146, ry: Math.PI / 2, col: 0x4a3a4a, hat: null, look: 'bonnet', lvl: 15, talk: 'Letters go out on the evening train to Hanover and Harrisburg. The box is out front.' },
  { id: 'gb_station', n: 'Stationmaster Hugh Ziegler', t: 'Gettysburg Depot', x: 20, z: -190, ry: 0, col: 0x2d3e5a, hat: 0x1a2436, quest: true, lvl: 25,
    hello: 'The Gettysburg Railroad: east to Hanover and the main line, and from there to Washington City and every open city that will take a Union fare.' },
  { id: 'gb_smith', n: 'Jacob Weikert', t: 'Smith, teaches Smithing', x: 62, z: -119, ry: 0, col: 0x3a2a22, hat: null, lvl: 15, hello: 'Horseshoes, bayonets and barrel bands. Want to learn the forge? Pump the bellows and listen.' },
  { id: 'gb_tanner', sex: 'f', n: 'Catherine Snyder', t: 'Harness Maker, teaches Leatherworking', x: 50, z: -119, ry: 0, col: 0x6a4a30, hat: null, look: 'bonnet', lvl: 15, hello: 'Cartridge boxes, saddles, brogans. The Army buys all I can make.' },
  { id: 'gb_tailor', sex: 'f', n: 'Mrs. Lydia Ziegler', t: 'Seamstress, teaches Tailoring', x: -50, z: -119, ry: 0, col: 0x5a3a5a, hat: null, look: 'bonnet', lvl: 15, hello: 'Sky-blue kersey for the trousers, dark blue for the coat. I sew a little flag in every lining, for luck.' },
  { id: 'gb_apoth', n: 'Dr. John O\'Neal', t: 'Physician, teaches Tonic Brewing', x: -36, z: -119, ry: 0, col: 0x2a3a2a, hat: 0x1a1a1a, look: 'tophat', lvl: 15, hello: 'Laudanum, quinine and a tonic of my own for the nerves. The field gives everybody nerves.' },
  { id: 'gb_guard2', n: 'Provost Sentry', t: 'Gettysburg', x: -100, z: -148, ry: -Math.PI / 2, col: blue, hat: kepi, cap: 'kepi', belt: 1, lvl: 35, talk: 'West is Seminary Ridge. Past it, the Gray raiders camp in the woods along Willoughby Run.' },
  { id: 'gb_guard3', n: 'Provost Sentry', t: 'Gettysburg', x: 6, z: -54, ry: 0, col: blue, hat: kepi, cap: 'kepi', belt: 1, lvl: 35, talk: 'South is Cemetery Hill, then the ridge, then the Round Tops. Don\'t go to Devil\'s Den after dark. Don\'t go there in the day, either.' },
  { id: 'gb_news', child: true, n: 'Charlie McCurdy', t: 'Newsboy', x: -12, z: -134, ry: 0, col: 0x5a5a6a, hat: 0x3a3a44, look: 'cap', amb: 1, lvl: 3, talk: 'Star and Sentinel! Richmond calls up the militia! Copperhead meeting broke up in Hunterstown! Dead seen walking the Wheatfield!' },
];
const GB_TRAINERS = [
  { id: 'gb_mentor', sex: 'f', n: 'Colonel Abigail Reynolds', t: 'Mentor of Every Calling', x: CAMP[0] + 10, z: CAMP[1] - 14, ry: Math.PI, col: blue, hat: kepi, cap: 'kepi', belt: 1, lvl: 30,
    hello: 'Soldiers, galvanists, gunslingers, lamplighters, hexers, drifters: every Calling serves. My brother died on McPherson\'s Ridge. I train the ones who will finish his war.' },
  { id: 'gb_mentor2', n: 'Sergeant Amos Humiston', t: 'Mentor of Every Calling', x: 0, z: -146, ry: 0, col: blue, hat: kepi, cap: 'kepi', lvl: 30,
    hello: 'They found my picture of my children in my dead hand in sixty-three, so the story goes. I didn\'t stay dead. Let me teach you what I learned.' },
];

// ---------------- creatures ----------------
const GB_MOBS = {
  gb_rat: { n: 'Commissary Rat', kind: 'beast', lvl: [1, 2], model: 'coyote', beast: 'rat', beastLen: 0.9, col: 0x5a524a, speed: 1.05, atk: 1.8, social: 6, aggro: 5 },
  gb_dog: { n: 'Picket-Line Stray', kind: 'beast', lvl: [2, 3], model: 'coyote', col: 0x6a5a48, scale: 0.9, speed: 1.1, atk: 1.9, social: 10, aggro: 9 },
  gb_groundhog: { n: 'Adams County Groundhog', kind: 'beast', lvl: [1, 1], model: 'coyote', beast: 'gopher', beastLen: 0.6, col: 0x7a6040, critter: true, speed: 1.0, atk: 1.0, social: 0, aggro: 0 },
  gb_copper: { n: 'Copperhead Saboteur', kind: 'human', lvl: [3, 4], model: 'human', col: 0x4a3a2a, hat: 0x2a2018, kerchief: 0xb07030, speed: 1.0, atk: 2.0, social: 10, aggro: 10 },
  gb_mott: { n: 'Grand Commander Lamdin Mott', kind: 'human', lvl: [5, 5], model: 'human', col: 0x2a2a2a, hat: 0x141414, kerchief: 0xc08a30, elite: true, scale: 1.1, ranged: 20, speed: 1.0, atk: 2.3, social: 14, aggro: 14, named: true },
  gb_rattler: { n: 'Timber Rattler', kind: 'beast', lvl: [4, 5], model: 'gator', beast: 'rattlesnake', beastLen: 1.8, col: 0x6a5a3a, speed: 0.95, atk: 2.0, social: 6, aggro: 8 },
  gb_raider: { n: 'Gray Raider', kind: 'human', lvl: [5, 7], model: 'human', col: 0x6e6a5e, hat: 0x5a564a, cap: 'slouch', belt: 1, weapon: 'rifle', speed: 1.05, atk: 2.2, social: 12, aggro: 12 },
  gb_crow: { n: 'Wheatfield Crow', kind: 'beast', lvl: [5, 6], model: 'bird', beast: 'crow', beastLen: 1.4, col: 0x1a1a1e, speed: 1.0, atk: 2.0, social: 8, aggro: 8 },
  gb_unquiet: { n: 'Unquiet Soldier of \'63', kind: 'undead', lvl: [7, 8], model: 'human', col: 0x4a5060, hat: 0x2a2e3a, cap: 'kepi', hunch: true, weapon: 'rifle', speed: 0.95, atk: 2.3, social: 12, aggro: 12 },
  gb_shade: { n: 'Valley of Death Shade', kind: 'undead', lvl: [8, 9], model: 'wraith', col: 0xa8b8c8, ranged: 20, speed: 0.9, atk: 2.6, social: 10, aggro: 13, school: 'shadow' },
  gb_sharpshooter: { n: 'The Sharpshooter of Devil\'s Den', kind: 'undead', lvl: [8, 8], model: 'human', col: 0x5a5648, hat: 0x3a382e, cap: 'slouch', weapon: 'rifle', ranged: 32, elite: true, scale: 1.1, speed: 1.0, atk: 2.4, social: 14, aggro: 18, named: true },
  gb_bear: { n: 'Round Top Black Bear', kind: 'beast', lvl: [8, 9], model: 'wolf', beast: 'bear', beastLen: 2.4, col: 0x1e1a18, speed: 1.05, atk: 2.2, social: 8, aggro: 10 },
  gb_brigadier: { n: 'The Pale Brigadier', kind: 'undead', lvl: [10, 10], model: 'human', col: 0xb8c0c8, hat: 0x6a6e78, cap: 'slouch', horse: 'nightmare', elite: true, scale: 1.2, speed: 1.2, atk: 2.4, social: 18, aggro: 16, named: true, school: 'shadow' },
  // provost guards: they leave Union riders alone and go after Confederate ones
  gb_provost: { n: 'Provost Guard', kind: 'human', lvl: [35, 35], model: 'human', col: blue, hat: kepi, cap: 'kepi', belt: 1, weapon: 'rifle', ranged: 26, elite: true, guard: 'union', sight: 26, speed: 1.15, atk: 2.6, social: 0, aggro: 0, hpMul: 3 },
};
const GB_NAMEDLOOT = {
  gb_mott: { q: 1, ilb: 1, drops: 1, items: [
    { n: 'Golden Circle Signet', s: 'finger', cls: 'gunslinger', q: 1, sfx: 'rattler' }, { n: 'Copperhead Lodge Sash', s: 'waist', cls: 'hexer', q: 1, sfx: 'raven' },
    { n: 'Commander\'s Walking Stick', s: 'weapon', cls: 'lamplighter', q: 1, sfx: 'preacher' }, { n: 'Hunterstown Tavern Boots', s: 'feet', cls: 'drifter', q: 1, sfx: 'hawk' },
    { n: 'Butternut Greatcoat', s: 'chest', cls: 'warden', q: 1, sfx: 'grit' }] },
  gb_sharpshooter: { q: 2, ilb: 1, drops: 1, items: [
    { n: 'The Posed Man\'s Rifle', s: 'weapon', cls: 'usoldier', q: 2, sfx: 'rattler' }, { n: 'Den Rock Gloves', s: 'hands', cls: 'warden', q: 2, sfx: 'bulwark' },
    { n: 'Wet-Plate Negative', s: 'trinket', cls: 'hexer', q: 2, sfx: 'prophet' }, { n: 'Sharpshooter\'s Slouch Hat', s: 'head', cls: 'gunslinger', q: 2, sfx: 'hawk' },
    { n: 'Collodion Phial', s: 'trinket', cls: 'madsci', q: 2, sfx: 'preacher' }] },
  gb_brigadier: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'The Brigadier\'s Saber', s: 'weapon', cls: 'drifter', q: 2, sfx: 'sidewinder' }, { n: 'Pale Officer\'s Frock Coat', s: 'chest', cls: 'warden', q: 2, sfx: 'bulwark' },
    { n: 'Round Top Spyglass', s: 'trinket', cls: 'usoldier', q: 2, sfx: 'hawk' }, { n: 'Grave-Cold Gauntlets', s: 'hands', cls: 'madsci', q: 2, sfx: 'prophet' },
    { n: 'Taps for the Fallen', s: 'neck', cls: 'lamplighter', q: 2, sfx: 'preacher' }, { n: 'Cavalry Boots of the Unquiet', s: 'feet', cls: 'gunslinger', q: 2, sfx: 'rattler' }] },
};

// ---------------- quests ----------------
const gat = (x, z) => ({ x, z, map: GB });
const GB_QUESTS = {
  // Camp Reynolds, levels 1 to 4
  gb_muster: { n: 'Muster In', giver: 'gb_captain', lvl: 1, req: [], at: gat(CAMP[0] + 10, CAMP[1] - 13), fin: true,
    text: 'Every recruit reports to Colonel Reynolds before drill. She trains every Calling, and she will teach you something new each time you grow. Go and see her by the flagpole.',
    obj: [{ k: 'talk', npc: 'gb_mentor', n: 1, d: 'Report to Colonel Reynolds' }], xp: 180, money: 50, done: '' },
  gb_rats: { n: 'Rations Under Siege', giver: 'gb_qm', lvl: 1, req: [], at: gat(CAMP[0] - 34, CAMP[1] + 30),
    text: 'Rats as big as terriers have got into the commissary tents behind the drill field. Kill six. Click one to target it and press 1 to fire.',
    obj: [{ k: 'kill', mobs: ['gb_rat'], n: 6, d: 'Commissary Rats killed' }], xp: 260, money: 120, done: 'Six. The hardtack may survive the week.' },
  gb_strays: { n: 'Strays on the Picket Line', giver: 'gb_sgt', lvl: 2, req: [], at: gat(CAMP[0] + 20, CAMP[1] - 84),
    text: 'A pack of strays has gone wild out past the picket line, north of camp in the old orchard. They bit two sentries last night. Put down six of them before they bite a third.',
    obj: [{ k: 'kill', mobs: ['gb_dog'], n: 6, d: 'Picket-Line Strays' }], xp: 340, money: 150, gear: 'feet', done: 'Good. A sentry shouldn\'t have to fight his supper.' },
  gb_powder: { n: 'Powder Detail', giver: 'gb_qm', lvl: 2, req: ['gb_rats'], at: gat(CAMP[0] + 50, CAMP[1] + 6),
    text: 'A wagon spilled its powder kegs along the creek road when the strays spooked the mules. Bring back six kegs. Carefully.',
    obj: [{ k: 'pick', item: 'gb_keg', n: 6, d: 'Powder Kegs' }], xp: 360, money: 160, done: 'All six dry. You\'ll make corporal yet.' },
  gb_tags: { n: 'Rat Tails for the Sutler', giver: 'gb_qm', lvl: 2, req: ['gb_rats'], at: gat(CAMP[0] - 34, CAMP[1] + 30),
    text: 'The sutler pays a penny a tail, and I pay two. Bring me five rat tails. While you are here, sell me anything you don\'t need: grey junk sells for good coin.',
    obj: [{ k: 'drop', mobs: ['gb_rat'], ch: 0.7, item: 'Rat Tail', n: 5, d: 'Rat Tails' }], xp: 340, money: 160, done: 'Ten cents, as promised. Don\'t tell the Colonel.' },
  gb_town: { n: 'Report to the Provost', giver: 'gb_captain', lvl: 3, req: ['gb_strays'], at: gat(8, -137), fin: true,
    text: 'The provost marshal in town has asked for every recruit who can shoot straight. Ride west down the York Pike to the Diamond and report to Marshal Skelly.',
    obj: [{ k: 'talk', npc: 'gb_provost', n: 1, d: 'Report to the provost marshal in Gettysburg' }], xp: 300, money: 80, done: '' },
  // Gettysburg and Culp's Hill, levels 3 to 6
  gb_copper: { n: 'The Copperheads', giver: 'gb_provost', lvl: 3, req: [], at: gat(-150, -200),
    text: 'The Knights of the Golden Circle meet in the woods north of the Seminary, past the railroad cut: Copperheads who want the South to win and the Union to pay for it. They burn our bridges and cut our wires. Arrest them the hard way. Eight.',
    obj: [{ k: 'kill', mobs: ['gb_copper'], n: 8, d: 'Copperhead Saboteurs' }], xp: 520, money: 200, gear: 'hands', done: 'They will think twice about the next bridge.' },
  gb_cipher: { n: 'Golden Circle Ciphers', giver: 'gb_provost', lvl: 4, req: ['gb_copper'], at: gat(-150, -200),
    text: 'Every Copperhead carries a cipher card for the lodge\'s letters. Bring me five, and I will read their mail before Richmond does.',
    obj: [{ k: 'drop', mobs: ['gb_copper'], ch: 0.6, item: 'Golden Circle Cipher', n: 5, d: 'Cipher Cards' }], xp: 560, money: 220, done: 'A meeting at the lodge, and a name: Lamdin Mott. Grand Commander, they call him.' },
  gb_mott: { n: 'The Grand Commander', giver: 'gb_provost', lvl: 5, req: ['gb_cipher'], at: gat(-170, -236),
    text: 'Lamdin Mott holds his lodge in the old sawmill north of the cut, with his guards round him. He is no common Copperhead: he fights like the devil and shoots like one. Take a friend or two.',
    obj: [{ k: 'kill', mobs: ['gb_mott'], n: 1, d: 'Grand Commander Lamdin Mott' }], xp: 900, money: 400, gq: 1, done: 'The lodge is broken. Harrisburg will hear your name.' },
  gb_rattlers: { n: 'Rattlers on Culp\'s Hill', giver: 'gb_galvani', lvl: 4, req: [], at: gat(CULP[0], CULP[1]),
    text: 'The timber rattlers on Culp\'s Hill have gone strange since the Black Noon: their venom glows in the dark. I need the glands for my work. Bring me six, and mind the fangs.',
    obj: [{ k: 'drop', mobs: ['gb_rattler'], ch: 0.6, item: 'Glowing Venom Gland', n: 6, d: 'Venom Glands' }], xp: 580, money: 220, gear: 'legs', done: 'Look: it lights the jar. A current lives in it. Electricity and death are cousins, recruit.' },
  gb_spring: { n: 'Spangler\'s Spring', giver: 'gb_nurse', lvl: 5, req: [], at: gat(CULP[0] + 10, CULP[1] + 56),
    text: 'They say both armies drank from Spangler\'s Spring in sixty-three under a truce. Bring me six jars of the spring water. The wounded who drink it sleep without dreaming of the field.',
    obj: [{ k: 'pick', item: 'gb_spring', n: 6, d: 'Jars of Spring Water' }], xp: 560, money: 200, done: 'Bless you. Tonight, at least, the ward will be quiet.' },
  // the fields, levels 5 to 8
  gb_raiders: { n: 'Raiders in the Wheatfield', giver: 'gb_farmer', lvl: 5, req: [], at: gat(WHEAT[0] - 40, WHEAT[1] + 10),
    text: 'Gray raiders come up from Maryland every week: Confederate riders who burn barns and steal horses. They camp along the Wheatfield and the Rose farm. Run them off. Eight of them.',
    obj: [{ k: 'kill', mobs: ['gb_raider'], n: 8, d: 'Gray Raiders' }], xp: 760, money: 260, gear: 'chest', done: 'My horses can sleep in the barn again. So can I.' },
  gb_dispatch: { n: 'Captured Dispatches', giver: 'gb_provost', lvl: 6, req: ['gb_raiders'], at: gat(-90, 210),
    text: 'The raiders carry dispatch cases from Richmond to their spies in the North. Their camp is by the Rose farm. Bring me every case you can find: six would tell me plenty.',
    obj: [{ k: 'pick', item: 'gb_dispatch', n: 6, d: 'Dispatch Cases' }], xp: 780, money: 280, done: 'Names, and a date. Washington needs to see this.' },
  gb_crows: { n: 'Crows of the Wheatfield', giver: 'gb_farmer', lvl: 6, req: [], at: gat(WHEAT[0], WHEAT[1]),
    text: 'The crows in the Wheatfield are as big as hens and twice as bold, and they don\'t only eat the wheat. Kill ten.',
    obj: [{ k: 'kill', mobs: ['gb_crow'], n: 10, d: 'Wheatfield Crows' }], xp: 720, money: 240, gear: 'waist', done: 'The wheat will make it to harvest. Bless you.' },
  // Devil's Den and the Round Tops, levels 7 to 10
  gb_unquiet: { n: 'The Unquiet of Sixty-Three', giver: 'gb_mayor', lvl: 7, req: [], at: gat(DEN[0] - 30, DEN[1] - 30),
    text: 'The dead from the Wheatfield to Devil\'s Den are getting up and fighting the battle again, blue and gray together, and they fight anyone living who walks in. Put eight of them back to rest.',
    obj: [{ k: 'kill', mobs: ['gb_unquiet'], n: 8, d: 'Unquiet Soldiers laid to rest' }], xp: 900, money: 300, gear: 'shoulder', done: 'They were boys. All of them. Thank you for sending them home.' },
  gb_shades: { n: 'The Valley of Death', giver: 'gb_pastor', lvl: 8, req: [], at: gat(plumX(200), 200),
    text: 'The soldiers named the low ground along Plum Run the Valley of Death. A mist lies in it now that does not lift, and things move in the mist. Lay eight of them to rest.',
    obj: [{ k: 'kill', mobs: ['gb_shade'], n: 8, d: 'Valley of Death Shades' }], xp: 1000, money: 320, gear: 'head', done: 'The mist is thinner. God keep them.' },
  gb_plates: { n: 'Glass Plates', giver: 'gb_photog', lvl: 8, req: [], at: gat(DEN[0], DEN[1]),
    text: 'My wagon tipped in Devil\'s Den when the dead came out of the rocks. My glass negatives are scattered among the boulders. Bring back six before the sharpshooter finds them.',
    obj: [{ k: 'pick', item: 'gb_plate', n: 6, d: 'Glass Negatives' }], xp: 900, money: 300, done: 'Look at this one. He is standing right behind you.' },
  gb_sharpshooter: { n: 'The Sharpshooter\'s Nest', giver: 'gb_photog', lvl: 8, req: ['gb_plates'], at: gat(DEN[0] + 4, DEN[1] + 10),
    text: 'The sharpshooter I posed is in the den, behind the stone wall where I laid him. He has a rifle, he never misses and he never sleeps. Take friends, and end it.',
    obj: [{ k: 'kill', mobs: ['gb_sharpshooter'], n: 1, d: 'The Sharpshooter of Devil\'s Den' }], xp: 1400, money: 600, gq: 2, done: 'I will never pose a dead man again. Never.' },
  gb_bears: { n: 'Big Round Top', giver: 'gb_nurse', lvl: 8, req: [], at: gat(BRT[0], BRT[1]),
    text: 'Black bears have come down off Big Round Top and into the hospital tents twice this month, after the meat stores. Thin them out. Six.',
    obj: [{ k: 'kill', mobs: ['gb_bear'], n: 6, d: 'Round Top Black Bears' }], xp: 1000, money: 320, gear: 'wrist', done: 'The ward can rest. So can the cook.' },
  gb_brigadier: { n: 'The Pale Brigadier', giver: 'gb_captain', lvl: 9, req: ['gb_unquiet'], at: gat(BRT[0] + 6, BRT[1] - 12),
    text: 'The dead have a general now. Nobody knows whose army he rode with. He rides a horse with eyes like coals and he holds the summit of Big Round Top. Kill him, and the field may lie still.',
    obj: [{ k: 'kill', mobs: ['gb_brigadier'], n: 1, d: 'The Pale Brigadier' }], xp: 2000, money: 900, gq: 2, done: 'The field is quiet tonight. You are a soldier now. Washington will want you.' },
  gb_capital: { n: 'Orders to Washington', giver: 'gb_station', lvl: 9, req: [], at: { x: -70, z: -63, map: DC }, fin: true,
    text: 'Orders came on the wire: every soldier who can ride is to report to the War Department in Washington City. Take the train from the depot. General Garfield is waiting at the Willard.',
    obj: [{ k: 'talk', npc: 'dc_boss', n: 1, d: 'Report to the War Department in Washington City' }], xp: 900, money: 300, done: '' },
};
const GB_ORDER = ['gb_muster', 'gb_rats', 'gb_strays', 'gb_powder', 'gb_tags', 'gb_town', 'gb_copper', 'gb_cipher', 'gb_mott', 'gb_rattlers', 'gb_spring', 'gb_raiders', 'gb_dispatch', 'gb_crows',
  'gb_unquiet', 'gb_shades', 'gb_plates', 'gb_sharpshooter', 'gb_bears', 'gb_brigadier', 'gb_capital'];
D.GB_QUESTS = GB_ORDER.slice();

W.defineRegion({
  id: GB, n: 'Adams County', home: 'Gettysburg', state: 'Pennsylvania', side: 'union', lvl: [1, 10], lon: -77.23, lat: 39.83,
  sky: { hor: 0xe4e0d4, top: 0x5a86c4, sun: 0xfff2d8, k: 0.3 }, noDust: true,
  height: W.gettysburgHeight, buildings: W.GB_BUILDINGS, streets: GB_STREETS,
  start: { x: CAMP[0], z: CAMP[1] + 4 }, grave: { x: 120, z: -170 }, rail: { x: 20, z: -188, npc: 'gb_station' },
  labels: [['Gettysburg', 0, -150], ['Camp Reynolds', CAMP[0], CAMP[1] - 40], ['Camp Letterman', LETTERMAN[0], LETTERMAN[1] - 40], ['Seminary Ridge', -122, -40], ['Cemetery Hill', EVERGREEN[0], EVERGREEN[1] + 26],
    ['Cemetery Ridge', 24, 60], ['Culp\'s Hill', CULP[0], CULP[1] - 30], ['The Wheatfield', WHEAT[0], WHEAT[1]], ['The Peach Orchard', PEACH[0], PEACH[1]], ['Devil\'s Den', DEN[0], DEN[1] + 22],
    ['Little Round Top', LRT[0], LRT[1] - 20], ['Big Round Top', BRT[0], BRT[1] - 34], ['Valley of Death', plumX(240) - 4, 240], ['Rock Creek', creekX(80), 80], ['Railroad Cut', -150, -214]],
  area(x, z) {
    if (Math.hypot(x - CAMP[0], z - CAMP[1]) < 42) return 'Camp Reynolds';
    if (Math.hypot(x - LETTERMAN[0], z - LETTERMAN[1]) < 32) return 'Camp Letterman';
    if (Math.abs(x) < 96 && z > -240 && z < -100) return 'Gettysburg';
    if (Math.hypot(x - EVERGREEN[0], z - EVERGREEN[1] - 10) < 30) return 'Cemetery Hill';
    if (Math.hypot(x - CULP[0], z - CULP[1]) < 44) return 'Culp\'s Hill';
    if (Math.hypot(x - DEN[0], z - DEN[1]) < 26) return 'Devil\'s Den';
    if (Math.hypot(x - LRT[0], z - LRT[1]) < 26) return 'Little Round Top';
    if (Math.hypot(x - BRT[0], z - BRT[1]) < 38) return 'Big Round Top';
    if (Math.abs(x - plumX(z)) < 12 && z > 150) return 'Valley of Death';
    if (Math.hypot(x - WHEAT[0], z - WHEAT[1]) < WHEAT[2] + 6) return 'The Wheatfield';
    if (Math.hypot(x - PEACH[0], z - PEACH[1]) < PEACH[2] + 6) return 'The Peach Orchard';
    if (Math.abs(x - creekX(z)) < 10) return 'Rock Creek';
    if (Math.abs(x + 120) < 30) return 'Seminary Ridge';
    if (Math.abs(x - 20) < 26 && z > -60 && z < 160) return 'Cemetery Ridge';
    return 'Adams County';
  },
  npcs: GB_NPCS, trainers: GB_TRAINERS, mobs: GB_MOBS, named: GB_NAMEDLOOT,
  spawns: [['gb_rat', CAMP[0] - 40, CAMP[1] + 34, 12, 8], ['gb_rat', CAMP[0] - 54, CAMP[1] + 16, 8, 4],
    ['gb_dog', CAMP[0] + 20, CAMP[1] - 84, 18, 7], ['gb_dog', CAMP[0] + 60, CAMP[1] - 64, 12, 4],
    ['gb_groundhog', 90, -60, 30, 3], ['gb_groundhog', -70, 0, 30, 3], ['gb_groundhog', 120, 120, 30, 3],
    ['gb_copper', -150, -196, 18, 8], ['gb_copper', -190, -176, 12, 4], ['gb_mott', -170, -240, 1, 1],
    ['gb_rattler', CULP[0], CULP[1], 22, 8], ['gb_rattler', CULP[0] + 22, CULP[1] - 30, 12, 4],
    ['gb_raider', WHEAT[0] - 40, WHEAT[1] + 10, 18, 7], ['gb_raider', -92, 206, 14, 5],
    ['gb_crow', WHEAT[0], WHEAT[1], 20, 8], ['gb_crow', PEACH[0], PEACH[1], 18, 5],
    ['gb_unquiet', DEN[0] - 30, DEN[1] - 30, 18, 8], ['gb_unquiet', -40, 120, 16, 5],
    ['gb_shade', plumX(200), 200, 10, 6], ['gb_shade', plumX(250), 250, 10, 4], ['gb_sharpshooter', DEN[0] + 4, DEN[1] + 10, 1, 1],
    ['gb_bear', BRT[0] - 30, BRT[1] + 10, 18, 7], ['gb_bear', BRT[0] + 26, BRT[1] + 20, 12, 3], ['gb_brigadier', BRT[0] + 6, BRT[1] - 6, 1, 1],
    ['gb_provost', CAMP[0] - 38, CAMP[1] + 2, 1, 1], ['gb_provost', CAMP[0] + 40, CAMP[1] - 6, 1, 1], ['gb_provost', -16, -140, 1, 1], ['gb_provost', 84, -150, 1, 1], ['gb_provost', 22, -184, 1, 1]],
  picks: { gb_keg: { hint: 'A small keg of rifle powder, stencilled U.S. The quartermaster wants it back.' }, gb_spring: { hint: 'A stoneware jar for the spring water. Matron Ellery wants six.' },
    gb_dispatch: { hint: 'A leather dispatch case with a Richmond seal. The provost marshal wants it.' }, gb_plate: { hint: 'A glass negative in a wooden sleeve. Mr. Sullivan wants it.' } },
  pickups: [['gb_keg', CAMP[0] + 52, CAMP[1] + 8, 22, 8, 'Powder Keg'], ['gb_spring', CULP[0] + 10, CULP[1] + 60, 10, 8, 'Jar of Spring Water'],
    ['gb_dispatch', -92, 212, 14, 8, 'Dispatch Case'], ['gb_plate', DEN[0], DEN[1], 16, 8, 'Glass Negative']],
  nodes: [['copper', -200, -60, 40, 5], ['sage', 60, 100, 60, 6], ['sage', -180, 150, 40, 4], ['copper', 220, 200, 40, 4], ['silver', CULP[0] + 30, CULP[1] - 40, 20, 3], ['ghost', DEN[0], DEN[1], 18, 3], ['ghost', EVERGREEN[0] + 20, EVERGREEN[1] + 20, 16, 3]],
  quests: GB_QUESTS, order: GB_ORDER,
  explore: [['Camp Reynolds', CAMP[0], CAMP[1], 30], ['Gettysburg', 0, -150, 30], ['The Lutheran Seminary', SEMINARY[0], SEMINARY[1], 18], ['Cemetery Hill', EVERGREEN[0], EVERGREEN[1] + 10, 18],
    ['Culp\'s Hill', CULP[0], CULP[1], 24], ['The Wheatfield', WHEAT[0], WHEAT[1], 22], ['The Peach Orchard', PEACH[0], PEACH[1], 20], ['Devil\'s Den', DEN[0], DEN[1], 16],
    ['Little Round Top', LRT[0], LRT[1], 16], ['Big Round Top', BRT[0], BRT[1], 22], ['Camp Letterman', LETTERMAN[0], LETTERMAN[1], 20]],
  mailboxes: [{ x: -8, z: -160 }, { x: CAMP[0] - 6, z: CAMP[1] - 20 }], forge: { x: 62, z: -112, n: 'Carlisle Street forge' },
  rails: [[GB, DC, 9]],
  acts: { gb_smith: 'bess', gb_tanner: 'crane', gb_tailor: 'pruitt', gb_apoth: 'mabry', gb_cook: 'ma' },
  svc: { gb_qm: ['vendor'], gb_cook: ['vendor'], gb_store: ['vendor'], gb_station: ['travel'], gb_post: ['bank'], gb_smith: ['trainer'], gb_tanner: ['trainer'], gb_tailor: ['trainer'], gb_apoth: ['trainer'],
    gb_mentor: ['trainer'], gb_mentor2: ['trainer'] },
  notes: { gb_qm: 'Quartermaster: powder, rations, sells your junk', gb_cook: 'Camp cook: food and drink', gb_store: 'Dry goods', gb_station: 'Rail to Washington City', gb_post: 'Post office and mailbox',
    gb_smith: 'Smithing trainer, the Carlisle Street forge', gb_tanner: 'Leatherworking trainer', gb_tailor: 'Tailoring trainer', gb_apoth: 'Tonic Brewing trainer',
    gb_mentor: 'Trains every Calling', gb_mentor2: 'Trains every Calling', gb_captain: 'Quartermaster, Grand Army of the Republic goods' },
  factions: { gar: { n: 'Grand Army of the Republic', d: 'The Union\'s soldiers, veterans and galvanists, from Camp Reynolds to the War Department. Friendly or better opens Captain Hale\'s goods. Only Union riders can earn it.', qm: 'gb_captain', start: 0, side: 'union' },
    goldencircle: { n: 'Knights of the Golden Circle', d: 'Copperheads: Northerners sworn in secret to the Confederacy, who burn bridges and cut wires behind Union lines. They hate you more with every one you put down.', start: -3000, enemy: true } },
  giverFaction: Object.fromEntries(GB_ORDER.map(id => [GB_QUESTS[id].giver, 'gar'])),
  killRep: { gb_rat: [['gar', 1]], gb_dog: [['gar', 2]], gb_copper: [['gar', 4], ['goldencircle', -10]], gb_mott: [['gar', 60]], gb_rattler: [['gar', 2]], gb_raider: [['gar', 5]],
    gb_crow: [['gar', 2]], gb_unquiet: [['gar', 4]], gb_shade: [['gar', 4]], gb_sharpshooter: [['gar', 90]], gb_bear: [['gar', 3]], gb_brigadier: [['gar', 150]] },
  factionGoods: { gar: [[4, 'feet', 2, 7, 'Union Army Brogans', 600], [5, 'trinket', 2, 9, 'Corps Badge of the Iron Brigade', 1200], [6, 'chest', 3, 10, 'Sky-Blue Greatcoat', 3000]] },
  questRep: { gb_mott: 350, gb_sharpshooter: 400, gb_brigadier: 500 },
});

// ================= Washington City =================
const potoZ = (x) => 214 + 14 * Math.sin(x / 110), BRIDGE = [-152, -138], ARL = [-200, 286, 40], CAP = [250, 45], MON = [-168, 45];
W.DC_RIVER = potoZ; W.DC_BRIDGE = BRIDGE; W.DC_ARL = ARL; W.DC_CAP = CAP; W.DC_MON = MON;
W.DC_WATER = { river: 0.6, canal: 3.4 };
W.washingtonHeight = function (x, z) {
  let h = 4.2 + 0.4 * noise(x / 70, z / 70) + 0.08 * noise(x / 9, z / 9);
  h += bump(x, z, CAP[0] + 10, CAP[1], 60, 6.5);                            // Jenkins Hill under the Capitol
  h += ss(-120, -260, z) * 3 + bump(x, z, -150, -150, 60, 1.2);             // the city rises north of the Avenue
  // the Potomac, deep, and the Virginia shore beyond it; the Long Bridge crosses on its piers
  const dr = z - potoZ(x), onBridge = x > BRIDGE[0] && x < BRIDGE[1];
  if (dr > 24) h = 4.0 + 0.6 * noise(x / 40, z / 40) + bump(x, z, ARL[0], ARL[1] - 16, 50, 9);
  if (!onBridge) h -= (h + 4.5) * ss(24, 12, Math.abs(dr)); else h = Math.max(h, 4.0);
  return h;
};
W.NOSWIM[DC] = -2.0;
const DXS = [-280, -240, -200, -160, -120, -80, -40, 0, 40, 80, 120, 160, 200], DZS = [-260, -220, -180, -140, -100, -56];
const DC_NAMED = [
  [CAP[0], CAP[1], 40, 34, 18, 'domecap', 'The Capitol', 'w'],
  [MON[0], MON[1], 12, 12, 30, 'monstump', 'Washington Monument (unfinished)', 's'],
  [-112, -84, 34, 22, 15, 'exchange', 'The Treasury', 's'],
  [-176, -88, 30, 20, 12, 'mansion', 'The Executive Mansion', 's'],
  [-60, -76, 28, 20, 15, 'hotel', 'The Willard', 's'],
  [20, -78, 30, 22, 14, 'exchange', 'The Patent Office', 's'],
  [-20, -78, 20, 18, 11, 'castiron', 'Ford\'s Theatre (War Records)', 's'],
  [40, -26, 40, 26, 10, 'castiron', 'Center Market', 'n'],
  [116, -18, 30, 16, 11, 'depot', 'Baltimore and Potomac Depot', 's'],
  [-30, 100, 40, 24, 14, 'redcastle', 'The Smithsonian Institution', 'n'],
  [-104, 98, 26, 18, 10, 'hall', 'Department of Agriculture', 'n'],
  [78, -84, 22, 18, 11, 'bank', 'Riggs and Company', 's'],
  [150, -82, 24, 18, 12, 'church', 'St. John\'s Church', 's'],
  [300, -30, 26, 20, 10, 'warehouse', 'Old Capitol Prison', 'w'],
  [276, 150, 30, 20, 10, 'castiron', 'Navy Yard Machine Shop', 'n'], [248, 150, 18, 16, 9, 'warehouse', 'Navy Yard Stores', 'n'],
  [-262, -14, 24, 18, 9, 'castiron', 'Foggy Bottom Gasworks', 'e'],
  [ARL[0], ARL[1] - 22, 30, 18, 11, 'mansion', 'Arlington House', 'n'],
];
const DC_SKIP = [{ x0: -175, x1: 205, z0: 0, z1: 80 }].concat(DC_NAMED.filter(B => B[1] < -50).map(B => ({ x0: B[0] - B[2] / 2 - 2, x1: B[0] + B[2] / 2 + 2, z0: B[1] - B[3] / 2 - 2, z1: B[1] + B[3] / 2 + 2 })),
  [{ x0: -200, x1: -150, z0: -180, z1: -110 }]);   // Lafayette Square
const DC_GRID = W.cityGrid({ xs: DXS, zs: DZS, sw: 8, skip: DC_SKIP, seed: 1876, h: [9, 14], dep: [12, 16], kinds: [['brickrow', 3], ['brownstone', 2], ['store', 2], ['castiron', 1], ['frame', 1]] });
// the Island, south of the Mall: frame houses and warehouses down to the river
const DC_ISLAND = []; row(DC_ISLAND, -80, 200, 136, 12, [6, 9], ['frame', 'brickrow', 'warehouse'], 'n', 1877); row(DC_ISLAND, 60, 200, 100, 12, [6, 9], ['frame', 'brickrow'], 's', 1878);
W.DC_BUILDINGS = DC_NAMED.concat(DC_GRID, DC_ISLAND.filter(B => !(B[0] > -50 && B[0] < 0)));
const DC_STREETS = [];
for (const x of DXS) DC_STREETS.push({ x0: x - 4, x1: x + 4, z0: -264, z1: -52 });
for (const z of DZS) DC_STREETS.push({ x0: -284, x1: 204, z0: z - 4, z1: z + 4 });
DC_STREETS.push({ x0: -200, x1: CAP[0] - 20, z0: -56, z1: -40 });                 // Pennsylvania Avenue
DC_STREETS.push({ x0: -180, x1: 210, z0: 4, z1: 14 });                            // B Street, along the Mall
DC_STREETS.push({ x0: BRIDGE[0], x1: BRIDGE[1], z0: 120, z1: 300 });              // the Long Bridge
DC_STREETS.push({ x0: -180, x1: 210, z0: 118, z1: 126 }, { x0: 204, x1: 300, z0: 120, z1: 128 });
W.DC_STREETS = DC_STREETS;
W.DC_SQUARE = [-200, -150, -180, -110];

const DC_NPCS = [
  { id: 'dc_boss', n: 'General James Garfield', t: 'War Department', x: -70, z: -63, ry: 0, col: blue, hat: kepi, cap: 'kepi', belt: 1, quest: true, lvl: 35,
    hello: 'Welcome to Washington City, soldier. The Capitol stands, the dome is finished, and Richmond is a day\'s ride south. Every open city between here and the Territories watches to see which flag holds. We hold.' },
  { id: 'dc_bank', n: 'Mr. George Riggs', t: 'Riggs and Company', x: 78, z: -73, ry: 0, col: 0x22222e, hat: 0x101018, look: 'tophat', lvl: 30,
    hello: 'One ledger from New York to the Territories. Your vault is waiting, exactly as you left it. War or no war.' },
  { id: 'dc_market', sex: 'f', n: 'Mrs. Dorcas Lane', t: 'Center Market', x: 40, z: -43, ry: 0, col: 0x5a3a4a, hat: null, look: 'bonnet', quest: true, lvl: 30,
    hello: 'Center Market: oysters from the bay, terrapin, shad, and a trading board that lists every lot in the open cities.' },
  { id: 'dc_inn', n: 'Mr. Henry Willard', t: 'The Willard', x: -52, z: -63, ry: 0, col: 0x3a2a2a, hat: 0x1a1414, look: 'tophat', vendor: true, quest: true, lvl: 30,
    hello: 'The Willard. Every general, senator and inventor in the Union has slept upstairs and lied in the lobby. Supper is terrapin.' },
  { id: 'dc_post', n: 'Mr. Cyrus Banks', t: 'Postmaster', x: -40, z: -63, ry: 0, col: 0x3a3a4a, hat: 0x22222a, lvl: 30, talk: 'Letters by every train. Not to Richmond, mind. The box is on the Avenue.' },
  { id: 'dc_station', n: 'Stationmaster Oliver Pratt', t: 'Baltimore and Potomac Depot', x: 116, z: -4, ry: 0, col: 0x2d3e5a, hat: 0x1a2436, quest: true, lvl: 30,
    hello: 'The Baltimore and Potomac. Gettysburg, New York, Chicago, Minneapolis, Savannah, New Orleans and the Territories. Richmond, too, if you have the stripes and the nerve.' },
  { id: 'dc_henry', n: 'Professor Joseph Henry', t: 'Secretary of the Smithsonian', x: -30, z: 84, ry: Math.PI, col: 0x2a2a32, hat: null, goggles: 1, quest: true, lvl: 30,
    hello: 'I built the first electromagnet that could lift a man. Now the Union asks me to build things that lift armies. Science serves, soldier, whether it wishes to or not.' },
  { id: 'dc_chap', n: 'Chaplain Ezekiel Moore', t: 'Arlington', x: ARL[0] + 20, z: ARL[1] - 34, ry: 0, col: 0x1e1e22, hat: 0x111114, look: 'tophat', quest: true, lvl: 30,
    hello: 'Sixteen thousand of our dead lie on this hill, in the general\'s own garden. They were quiet for twelve years. They are not quiet now.' },
  { id: 'dc_pinkerton', n: 'Detective Lafayette Baker', t: 'National Detective Police', x: 290, z: -14, ry: Math.PI / 2, col: 0x2a2a2a, hat: 0x1a1a1a, look: 'tophat', quest: true, lvl: 30,
    hello: 'Richmond has more spies in this city than the Treasury has clerks, and half of them drink at the Willard. The rest meet in the Old Capitol, where we used to hang them.' },
  { id: 'dc_doorkeeper', n: 'Mr. Isaac Bassett', t: 'Senate Doorkeeper', x: CAP[0] - 26, z: CAP[1] + 4, ry: -Math.PI / 2, col: 0x22222e, hat: null, quest: true, lvl: 30,
    hello: 'Forty years I\'ve kept the Senate door. I\'ve seen the cat twice. Once in fifty-two, once last week. Both times, somebody died the next day.' },
  { id: 'dc_gas', n: 'Engineer Walter Pike', t: 'Washington Gas Light', x: -246, z: -14, ry: -Math.PI / 2, col: 0x3a3a3a, hat: 0x2a2a2a, look: 'cap', quest: true, lvl: 30,
    hello: 'Foggy Bottom: the gasworks and the fever marsh. The miasma off the flats has started to walk. I need it to stop walking.' },
  { id: 'dc_news', child: true, n: 'Billy the Newsboy', t: 'Evening Star', x: -96, z: -52, ry: 0, col: 0x5a4a3a, hat: 0x3a3028, look: 'cap', amb: 1, lvl: 5, talk: 'Star! Star! Richmond fortifies the Rapidan! Demon Cat seen in the Capitol crypt! Monument fund short again!' },
  // trades at the Navy Yard
  { id: 'dc_smith', n: 'Chief Machinist Owen Reilly', t: 'Navy Yard, teaches Smithing', x: 268, z: 139, ry: Math.PI, col: 0x3a2a22, hat: null, lvl: 30, hello: 'Dahlgren guns, boiler plate and anchor chain. Learn the forge here and you can learn it anywhere.' },
  { id: 'dc_tanner', sex: 'f', n: 'Mrs. Hester Calloway', t: 'Saddler, teaches Leatherworking', x: 278, z: 139, ry: Math.PI, col: 0x6a4a30, hat: null, look: 'bonnet', lvl: 30, hello: 'Saddles for the cavalry, belts for the line. The Army\'s leather comes through my shop.' },
  { id: 'dc_tailor', sex: 'f', n: 'Mme. Elizabeth Keckley', t: 'Dressmaker, teaches Tailoring', x: 288, z: 139, ry: Math.PI, col: 0x5a3a5a, hat: null, lvl: 30, hello: 'I dressed Mrs. Lincoln. I can dress you, and I can teach you to dress yourself.' },
  { id: 'dc_apoth', sex: 'f', n: 'Dr. Mary Walker', t: 'Surgeon, teaches Tonic Brewing', x: 258, z: 139, ry: Math.PI, col: 0x2a3a2a, hat: 0x1a1a1a, look: 'tophat', lvl: 30, hello: 'I hold the Medal of Honor and I wear trousers. Ask me about neither. Ask me about tonics.' },
  { id: 'dc_xsmith', n: 'Master Armorer Thomas Rodman', t: 'Expert Smithing, plans', x: 248, z: 139, ry: Math.PI, col: 0x2a2018, hat: null, lvl: 30, hello: 'Master work. Show me you\'ve earned it.' },
  { id: 'dc_xleather', sex: 'f', n: 'Mrs. Clara Barton', t: 'Expert Leatherworking and Tailoring, patterns', x: 238, z: 139, ry: Math.PI, col: 0x4a2a3a, hat: null, look: 'bonnet', lvl: 30, hello: 'I learned what lasts on a battlefield. Patterns for the work that lasts.' },
  { id: 'dc_livery', n: 'Sergeant Patrick Dwyer', t: 'Cavalry Remount Depot', x: -150, z: -40, ry: Math.PI, col: blue, hat: kepi, cap: 'kepi', lvl: 30, hello: 'Remounts from Giesboro Point. Every horse broke to gunfire.' },
  { id: 'dc_guard1', n: 'Provost Guard', t: 'Washington City', x: 200, z: -40, ry: Math.PI / 2, col: blue, hat: kepi, cap: 'kepi', belt: 1, lvl: 35, talk: 'East is the Capitol. Past it, the Old Capitol Prison, where the spies meet.' },
  { id: 'dc_guard2', n: 'Provost Guard', t: 'Washington City', x: BRIDGE[1] + 6, z: 120, ry: 0, col: blue, hat: kepi, cap: 'kepi', belt: 1, lvl: 35, talk: 'The Long Bridge to Virginia. Arlington is across. The dead there walk at all hours now.' },
];
const DC_TRAINERS = [{ id: 'dc_mentor', n: 'Major General Oliver Howard', t: 'Mentor of Every Calling', x: -20, z: -64, ry: 0, col: blue, hat: kepi, cap: 'kepi', belt: 1, lvl: 35,
  hello: 'I lost my arm at Fair Oaks and held Cemetery Hill with the other. Every Calling, every lesson. Sit.' }];
const DC_MOBS = {
  dc_rat: { n: 'Canal Rat', kind: 'beast', lvl: [10, 11], model: 'coyote', beast: 'rat', beastLen: 1.1, col: 0x4a443c, speed: 1.1, atk: 2.1, social: 8, aggro: 9 },
  dc_miasma: { n: 'Foggy Bottom Miasma', kind: 'undead', lvl: [10, 11], model: 'wraith', col: 0xb0c090, ranged: 20, speed: 0.9, atk: 2.4, social: 10, aggro: 11, school: 'shadow' },
  dc_spy: { n: 'Gray Cabinet Agent', kind: 'human', lvl: [11, 12], model: 'human', col: 0x2a2a2a, hat: 0x1a1a1a, look: 'tophat', speed: 1.0, atk: 2.3, social: 14, aggro: 13 },
  dc_dead: { n: 'Arlington Dead', kind: 'undead', lvl: [11, 12], model: 'human', col: 0x4a5060, hat: 0x2a2e3a, cap: 'kepi', hunch: true, speed: 0.95, atk: 2.3, social: 12, aggro: 12 },
  dc_cat: { n: 'The Demon Cat of the Capitol', kind: 'beast', lvl: [13, 13], model: 'wolf', beast: 'cat', beastLen: 3.4, col: 0x141418, glow: 0xffc040, elite: true, scale: 2.0, speed: 1.2, atk: 2.4, social: 16, aggro: 16, named: true, school: 'shadow' },
  dc_provost: { n: 'Provost Guard', kind: 'human', lvl: [35, 35], model: 'human', col: blue, hat: kepi, cap: 'kepi', belt: 1, weapon: 'rifle', ranged: 26, elite: true, guard: 'union', sight: 26, speed: 1.15, atk: 2.6, social: 0, aggro: 0, hpMul: 3 },
};
const DC_NAMEDLOOT = { dc_cat: { q: 2, ilb: 2, drops: 1, items: [
  { n: 'Crypt-Cat Hide Jerkin', s: 'chest', cls: 'drifter', q: 2, sfx: 'sidewinder' }, { n: 'Eye of the Demon Cat', s: 'neck', cls: 'hexer', q: 2, sfx: 'prophet' },
  { n: 'Senate Doorkeeper\'s Lantern', s: 'weapon', cls: 'lamplighter', q: 2, sfx: 'preacher' }, { n: 'Capitol Guard\'s Rifle-Musket', s: 'weapon', cls: 'usoldier', q: 2, sfx: 'rattler' },
  { n: 'Dome-Iron Pauldrons', s: 'shoulder', cls: 'warden', q: 2, sfx: 'bulwark' }, { n: 'Henry\'s Electromagnet', s: 'trinket', cls: 'madsci', q: 2, sfx: 'prophet' }] } };
const dat = (x, z) => ({ x, z, map: DC });
const DC_QUESTS = {
  dc_tour: { n: 'The Federal City', giver: 'dc_boss', lvl: 10, req: [], at: dat(40, -43),
    text: 'Learn the city before you fight for it. Meet Mr. Riggs at his bank, Mrs. Lane at Center Market, Mr. Willard at his hotel and the stationmaster at the Baltimore and Potomac depot on the Mall.',
    obj: [{ k: 'talk', npc: 'dc_bank', n: 1, d: 'Meet Mr. Riggs at the bank' }, { k: 'talk', npc: 'dc_market', n: 1, d: 'Meet Mrs. Lane at Center Market' },
      { k: 'talk', npc: 'dc_inn', n: 1, d: 'Meet Mr. Willard at the Willard' }, { k: 'talk', npc: 'dc_station', n: 1, d: 'Meet the stationmaster at the depot' }],
    xp: 1300, money: 500, done: 'Good. The Navy Yard teaches every trade, and its masters teach the rest.' },
  dc_rats: { n: 'The City Canal', giver: 'dc_market', lvl: 10, req: [], at: dat(60, 40),
    text: 'The old city canal along the Mall is an open sewer, and the rats in it have grown big enough to drag a market basket off a cart. Kill ten.',
    obj: [{ k: 'kill', mobs: ['dc_rat'], n: 10, d: 'Canal Rats' }], xp: 1600, money: 450, gear: 'wrist', done: 'Ten. My oysters thank you.' },
  dc_miasma: { n: 'Fever Flats', giver: 'dc_gas', lvl: 10, req: [], at: dat(-262, 60),
    text: 'The marsh along Foggy Bottom breeds the fever, everyone knows that. Since the Black Noon the fever has a shape, and it walks into the gasworks at night. Lay ten of them to rest.',
    obj: [{ k: 'kill', mobs: ['dc_miasma'], n: 10, d: 'Foggy Bottom Miasmas' }], xp: 1600, money: 450, gear: 'hands', done: 'The retorts will burn clean tonight. Thank you.' },
  dc_coil: { n: 'Parts for the Professor', giver: 'dc_henry', lvl: 10, req: [], at: dat(-262, 40),
    text: 'My induction coil needs copper wire, and the only spools in the city are at the gasworks, where the miasma walks. Bring me six spools from the yard.',
    obj: [{ k: 'pick', item: 'dc_wire', n: 6, d: 'Spools of Copper Wire' }], xp: 1300, money: 450, done: 'Splendid. Now watch: a spark a foot long. The Union will have lightning, soldier.' },
  dc_spies: { n: 'The Gray Cabinet', giver: 'dc_pinkerton', lvl: 11, req: [], at: dat(300, 10),
    text: 'Richmond\'s spies meet in the Old Capitol Prison, east of the Capitol: the Gray Cabinet, they call themselves. They steal our plans and poison our wells. Put eight of them down.',
    obj: [{ k: 'kill', mobs: ['dc_spy'], n: 8, d: 'Gray Cabinet Agents' }], xp: 1800, money: 480, gear: 'legs', done: 'Good. The Avenue will be a little safer tonight.' },
  dc_letters: { n: 'Letters to Richmond', giver: 'dc_pinkerton', lvl: 11, req: [], at: dat(300, 10),
    text: 'Each agent of the Gray Cabinet carries letters in cipher for Richmond. Bring me six, and the War Department will know what Richmond knows.',
    obj: [{ k: 'drop', mobs: ['dc_spy'], ch: 0.5, item: 'Cipher Letter to Richmond', n: 6, d: 'Cipher Letters' }], xp: 1700, money: 600, done: 'Every one names a clerk in this city. We will find them all.' },
  dc_arlington: { n: 'The General\'s Garden', giver: 'dc_chap', lvl: 11, req: [], at: dat(ARL[0], ARL[1]),
    text: 'Cross the Long Bridge to Arlington. The Union dead are rising from the old general\'s garden, and they do not know the war they died in is over and begun again. Put eight to rest.',
    obj: [{ k: 'kill', mobs: ['dc_dead'], n: 8, d: 'Arlington Dead laid to rest' }], xp: 1900, money: 500, gear: 'chest', done: 'God keep them. Each one wore our blue.' },
  dc_cat: { n: 'The Demon Cat', giver: 'dc_doorkeeper', lvl: 12, req: ['dc_tour'], at: dat(CAP[0] + 40, CAP[1] + 40),
    text: 'They call it the Demon Cat: a black cat in the Capitol crypt that swells to the size of a tiger when a guard looks at it. It came up out of the crypt last week and killed a watchman on the east lawn. Kill it. Bring friends.',
    obj: [{ k: 'kill', mobs: ['dc_cat'], n: 1, d: 'The Demon Cat of the Capitol' }], xp: 2800, money: 1200, gq: 2, done: 'The crypt is quiet. The Senate will never know. You have the Union\'s thanks.' },
};
const DC_ORDER = ['dc_tour', 'dc_rats', 'dc_miasma', 'dc_coil', 'dc_spies', 'dc_letters', 'dc_arlington', 'dc_cat'];
D.DC_QUESTS = DC_ORDER.slice();

W.defineRegion({
  id: DC, n: 'Washington City', home: 'Washington City', state: 'District of Columbia', side: 'union', lvl: [10, 13], capital: true, lon: -77.03, lat: 38.9,
  sky: { hor: 0xe6e0d0, top: 0x5a88c6, sun: 0xfff0d4, k: 0.33 }, noDust: true,
  height: W.washingtonHeight, buildings: W.DC_BUILDINGS, streets: DC_STREETS,
  start: { x: 116, z: 9 }, grave: { x: -240, z: -220 }, rail: { x: 116, z: 9, npc: 'dc_station' },
  labels: [['Washington City', 0, -200], ['The Capitol', CAP[0], CAP[1] - 30], ['The Mall', 20, 40], ['Pennsylvania Avenue', 40, -48], ['Potomac River', 0, potoZ(0)], ['The Long Bridge', BRIDGE[0] - 16, 170],
    ['Arlington', ARL[0], ARL[1]], ['Foggy Bottom', -262, 40], ['The Navy Yard', 270, 170], ['Lafayette Square', -175, -145], ['Washington Monument', MON[0], MON[1] - 20], ['The Island', 100, 130]],
  area(x, z) {
    const dr = z - potoZ(x);
    if (dr > 24) return Math.hypot(x - ARL[0], z - ARL[1]) < ARL[2] + 10 ? 'Arlington' : 'Virginia Shore';
    if (Math.abs(dr) < 24) return x > BRIDGE[0] && x < BRIDGE[1] ? 'The Long Bridge' : 'Potomac River';
    if (Math.hypot(x - CAP[0], z - CAP[1]) < 44) return 'The Capitol';
    if (x > 230 && z > 120) return 'The Navy Yard';
    if (x < -230 && z > -40) return 'Foggy Bottom';
    if (z > 0 && z < 80 && x > -180 && x < 210) return 'The Mall';
    if (z > -58 && z < -38) return 'Pennsylvania Avenue';
    if (x > -200 && x < -150 && z > -180 && z < -110) return 'Lafayette Square';
    if (z > 80) return 'The Island';
    return 'Washington City';
  },
  npcs: DC_NPCS, trainers: DC_TRAINERS, mobs: DC_MOBS, named: DC_NAMEDLOOT,
  spawns: [['dc_rat', 40, 40, 30, 7], ['dc_rat', -90, 60, 20, 4],
    ['dc_miasma', -262, 60, 18, 8], ['dc_miasma', -280, 100, 12, 3],
    ['dc_spy', 300, 10, 16, 8], ['dc_spy', 300, -60, 10, 3],
    ['dc_dead', ARL[0], ARL[1], 30, 8], ['dc_dead', ARL[0] + 40, ARL[1] + 20, 12, 4], ['dc_cat', CAP[0] + 44, CAP[1] + 44, 1, 1],
    ['dc_provost', CAP[0] - 28, CAP[1] - 18, 1, 1], ['dc_provost', CAP[0] - 28, CAP[1] + 22, 1, 1], ['dc_provost', -150, -48, 1, 1], ['dc_provost', 100, 9, 1, 1], ['dc_provost', BRIDGE[0] - 6, 120, 1, 1], ['dc_provost', -60, -36, 1, 1]],
  picks: { dc_wire: { hint: 'A wooden spool of copper wire, stamped Washington Gas Light. Professor Henry wants it.' } },
  pickups: [['dc_wire', -262, 40, 16, 8, 'Spool of Copper Wire']],
  quests: DC_QUESTS, order: DC_ORDER,
  explore: [['The Capitol', CAP[0], CAP[1], 30], ['Pennsylvania Avenue', 40, -48, 20], ['The Mall', 20, 40, 26], ['The Executive Mansion', -176, -70, 16], ['The Smithsonian', -30, 120, 16],
    ['The Washington Monument', MON[0], MON[1], 16], ['The Navy Yard', 270, 160, 18], ['Foggy Bottom', -262, 40, 20], ['Arlington', ARL[0], ARL[1], 26], ['The Long Bridge', (BRIDGE[0] + BRIDGE[1]) / 2, 210, 14]],
  mailboxes: [{ x: -30, z: -40 }, { x: 116, z: 16 }], forge: { x: 276, z: 132, n: 'Navy Yard forge' },
  rails: [[DC, 'nyc', 10], [DC, 'chicago', 10], [DC, 'phoenix', 10], [DC, 'minneapolis', 10], [DC, 'savannah', 10], [DC, 'nola', 10]],
  bankers: ['dc_bank'], auctioneers: ['dc_market'],
  acts: { dc_smith: 'bess', dc_tanner: 'crane', dc_tailor: 'pruitt', dc_apoth: 'mabry', dc_xsmith: 'kettle', dc_xleather: 'navarro', dc_livery: 'juniper', dc_inn: 'ma' },
  svc: { dc_bank: ['bank'], dc_market: ['bank'], dc_post: ['bank'], dc_station: ['travel'], dc_livery: ['travel'], dc_inn: ['vendor'], dc_mentor: ['trainer'],
    dc_smith: ['trainer'], dc_tanner: ['trainer'], dc_tailor: ['trainer'], dc_apoth: ['trainer'], dc_xsmith: ['trainer', 'vendor'], dc_xleather: ['trainer', 'vendor'] },
  notes: { dc_bank: 'Bank vault', dc_market: 'Trading board (auction)', dc_post: 'Post office and mailbox', dc_station: 'Rail to Gettysburg, the open cities and (from level 15) Richmond', dc_livery: 'Horses for sale',
    dc_inn: 'Hotel, food and cooking supplies', dc_mentor: 'Trains every Calling', dc_smith: 'Smithing trainer, the Navy Yard forge', dc_tanner: 'Leatherworking trainer', dc_tailor: 'Tailoring trainer',
    dc_apoth: 'Tonic Brewing trainer', dc_xsmith: 'Expert Smithing, plans', dc_xleather: 'Expert Leatherworking and Tailoring, patterns', dc_boss: 'Quartermaster, War Department goods' },
  factions: { wardept: { n: 'The War Department', d: 'The Union\'s generals, detectives and scientists in Washington City. Friendly or better opens General Garfield\'s goods. Only Union riders can earn it.', qm: 'dc_boss', start: 0, side: 'union' },
    graycabinet: { n: 'The Gray Cabinet', d: 'Richmond\'s spy ring in Washington City, meeting in the Old Capitol Prison. They hate you more with every one you put down.', start: -3000, enemy: true } },
  giverFaction: Object.fromEntries(DC_ORDER.map(id => [DC_QUESTS[id].giver, 'wardept'])),
  killRep: { dc_rat: [['wardept', 3]], dc_miasma: [['wardept', 4]], dc_spy: [['wardept', 5], ['graycabinet', -10]], dc_dead: [['wardept', 5]], dc_cat: [['wardept', 160]] },
  factionGoods: { wardept: [[4, 'hands', 2, 11, 'Signal Corps Gauntlets', 900], [5, 'neck', 2, 12, 'Medal of Honor (Replica)', 1600], [6, 'weapon', 3, 13, 'Presentation Henry Rifle', 3600]] },
  questRep: { dc_cat: 500 },
});
if (D.addShop) {
  D.addShop('gun_gb', { npc: 'gb_gun', map: GB, kind: 'gun', x: -62, z: -112, face: 1, wl: [5, 7, 9], al: [6, 8], n: 'Corporal Eli Spangler', t: 'Armorer', col: blue, hat: kepi });
  D.addShop('out_gb', { npc: 'gb_out', sex: 'f', map: GB, kind: 'outfit', x: -76, z: -112, face: 1, al: [5, 7, 9], n: 'Mrs. Harriet Bayly', t: 'Outfitter', col: 0x4a2a3a, hat: 0x2a1a24 });
  D.addShop('gun_dc', { npc: 'dc_gun', map: DC, kind: 'gun', x: 120, z: -64, face: 1, wl: [10, 12, 14], al: [11, 13], n: 'Mr. Christopher Spencer', t: 'Gunmaker', col: 0x2a2220, hat: 0x1a1414 });
  D.addShop('out_dc', { npc: 'dc_out', sex: 'f', map: DC, kind: 'outfit', x: 134, z: -64, face: 1, al: [10, 12, 14], n: 'Miss Vinnie Ream', t: 'Outfitter', col: 0x4a2a3a, hat: 0x2a1a24 });
}
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qgettysburg', 1, 'Mustered In', 'Complete every quest in Adams County.', 20, 1, ch => D.GB_QUESTS.filter(id => id !== 'gb_capital').every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_gettysburg', 2, 'Walk the Field', 'Visit Camp Reynolds, Gettysburg, the Seminary, Cemetery Hill, Culp\'s Hill, the Wheatfield, the Peach Orchard, Devil\'s Den, both Round Tops and Camp Letterman.', 15, 11,
    ch => D.EXPLORE.filter(X => X[4] === GB && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['brigadier', 3, 'The Field Lies Still', 'Defeat the Pale Brigadier.', 10, 1, 'kill:gb_brigadier']);
  add(['qwashington', 1, 'The Federal City', 'Complete every quest in Washington City.', 20, 1, ch => D.DC_QUESTS.every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_washington', 2, 'Capital Tour', 'Visit the Capitol, Pennsylvania Avenue, the Mall, the Executive Mansion, the Smithsonian, the Monument, the Navy Yard, Foggy Bottom, Arlington and the Long Bridge.', 15, 10,
    ch => D.EXPLORE.filter(X => X[4] === DC && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['democat', 3, 'Nine Lives', 'Defeat the Demon Cat of the Capitol.', 10, 1, 'kill:dc_cat']);
}
if (D.REGION_MATS && D.addRegionMats) D.addRegionMats(GB, 'Cumberland Valley Iron', 'Diabase Copper', 'Mountain Laurel', 'Spangler\'s Watercress', 'Union Kersey', 'Adams County: Cumberland Valley iron, copper in the Gettysburg diabase, laurel on the Round Tops, sky-blue kersey off the Army\'s looms.');
// fishing: smallmouth and brook trout in Rock Creek, shad and striped bass running up the Potomac
if (D.WATERS && D.WATER_Y) { D.WATERS[GB] = [{ smallmouth: 3, brooktrout: 3, bluegill: 3, catfish: 2 }, 1]; D.WATER_Y[GB] = W.GB_WATER.creek; D.WATERS[DC] = [{ shad: 4, striper: 3, catfish: 3, carp: 2, eel: 2 }, 2]; D.WATER_Y[DC] = W.DC_WATER.river; }
if (D.fillNamedCallings) D.fillNamedCallings();

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
