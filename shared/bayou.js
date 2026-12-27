// SUNDOWN REACH - 0.35: Bayou Teche, Lawman homeland. A Lawman starts in St. Martinville, Louisiana, where the sheriff of
// St. Martin Parish keeps the peace along the Teche under the Evangeline Oak (levels 1 to 5); works north to Breaux
// Bridge, a Cajun crawfish town with trade teachers, a livery and Lake Martin's cypress swamp (5 to 8); then west to
// Catahoula on the edge of the Atchafalaya, where the swamp dead walk and the rougarou hunts (7 to 10); and rides the
// train from St. Martinville to New Orleans. One sheet of water lies under the whole parish: the bayou and the swamp
// pools are shallow enough to wade, Lake Martin's middle and the Atchafalaya channel are not.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const B = 'bayou';

// ---------------- the ground ----------------
const techeX = (z) => -10 + 36 * Math.sin(z / 95 + 0.4) + 12 * Math.sin(z / 33 + 1.2);
const RAIL_X = 112;
W.BAY_TECHE = techeX; W.BAY_RAIL_X = RAIL_X;
W.BAY_WATER = { y: -0.6 };
const TOWNS = [[62, 150, 52, 1.3], [8, -160, 44, 1.3], [-186, 8, 38, 1.5]];
const LAKE = [128, -112, 46];
W.bayouHeight = function (x, z) {
  let h = 1.25 + 0.55 * noise(x / 60 + 2, z / 60 - 5) + 0.25 * noise(x / 17, z / 17 + 3) + 0.08 * noise(x / 5, z / 5);
  // the Atchafalaya swamp in the west: half land, half shallow water, and the river channel at the far edge
  const sw = ss(-160, -205, x + noise(x / 30, z / 30) * 16);
  h += (-0.35 + 1.0 * noise(x / 21 + 9, z / 21) + 0.35 * noise(x / 7, z / 7) - h) * sw;
  h -= 4.6 * ss(-246, -268, x + 6 * Math.sin(z / 40));
  // Lake Martin: a cypress lake, shallow at the edge, deep in the middle
  const dl = Math.hypot(x - LAKE[0], (z - LAKE[1]) * 1.25) + noise(x / 14, z / 14) * 8; h -= (h + 2.7) * ss(LAKE[2], LAKE[2] * 0.35, dl);
  h += (0.2 - h) * ss(LAKE[2] + 12, LAKE[2], dl) * ss(LAKE[2] - 6, LAKE[2] + 2, dl) * 0.6;    // its marshy rim
  // the cane fields and prairie rise a hair to the east
  h += 0.6 * ss(150, 260, x);
  // towns and the rail bed sit dry
  for (const t of TOWNS) { const k = ss(t[2], t[2] * 0.6, Math.hypot(x - t[0], z - t[1])); h += (t[3] - h) * k; }
  h += (1.5 - h) * ss(7, 3, Math.abs(x - RAIL_X));
  // Bayou Teche: narrow and winding, waist deep
  const dt = Math.abs(x - techeX(z)); h -= (h + 1.75) * ss(9, 4, dt);
  return h;
};
W.NOSWIM[B] = -2.0;

// ---------------- the towns ----------------
const SMV = [
  [44, 128, 22, 16, 10, 'courthouse', 'St. Martin Parish Courthouse', 's'],
  [80, 128, 20, 14, 11, 'cathedral1', 'St. Martin de Tours', 's'],
  [44, 172, 18, 14, 7, 'creole', 'Champagne\'s General Store', 'n'],
  [80, 172, 16, 12, 6, 'cottage', 'Post Office', 'n'],
  [26, 150, 12, 16, 6, 'cottage', 'Fishing Camp', 'e'],
  [98, 150, 10, 22, 7, 'depot', 'St. Martinville Depot', 'e'],
  [62, 192, 14, 10, 6, 'cottage', '', 'n'], [42, 192, 12, 10, 6, 'cottage', '', 'n'], [82, 192, 12, 10, 6, 'cottage', '', 'n'],
  [62, 108, 14, 10, 6, 'cottage', '', 's'],
];
const BRX = [
  [8, -176, 18, 14, 7, 'cafe', 'Café Hébert', 's'],
  [-12, -144, 14, 12, 6, 'smithy', 'Teche Forge', 'n'],
  [8, -144, 16, 12, 7, 'creole', 'Trades Hall', 'n'],
  [28, -144, 16, 12, 6, 'stable', 'Breaux Livery', 'n'],
  [30, -176, 14, 12, 6, 'cottage', '', 's'], [-12, -176, 12, 12, 6, 'creole', '', 's'], [46, -160, 10, 14, 6, 'cottage', '', 'w'],
];
const CAT = [
  [-186, -8, 14, 10, 6, 'raised', 'Tante Odile\'s House', 's'],
  [-170, 24, 12, 10, 6, 'raised', 'Levee Office', 'n'],
  [-200, 24, 12, 10, 5, 'raised', '', 'n'], [-210, -6, 10, 10, 5, 'raised', '', 's'],
];
W.BAY_BUILDINGS = SMV.concat(BRX, CAT);
const STREETS = [{ x0: 20, x1: 106, z0: 145, z1: 155 }, { x0: 57, x1: 67, z0: 104, z1: 200 }, { x0: 20, x1: 106, z0: 182, z1: 186 },
  { x0: -26, x1: 52, z0: -165, z1: -155 }, { x0: 3, x1: 13, z0: -190, z1: -130 }, { x0: -214, x1: -160, z0: 4, z1: 12 }];
// the old Spanish trail along the east bank of the Teche, and the swamp track west to Catahoula
W.BAY_ROAD = [[62, 104], [56, 40], [40, -20], [30, -80], [10, -130], [8, -160]];
W.BAY_TRACK = [[-30, -160], [-80, -120], [-120, -60], [-150, -20], [-170, 8]];

// ---------------- people ----------------
const NPCS = [
  // St. Martinville
  { id: 'smv_sheriff', n: 'Sheriff Évariste Thibodeaux', t: 'St. Martin Parish', x: 54, z: 141, ry: Math.PI, col: 0x4a3a2a, hat: 0x2a2018, look: 'star', quest: true, lvl: 20,
    hello: 'A new deputy. Good. The Teche runs a hundred miles and every mile of it has somebody on it who thinks the law stops at the water. It doesn\'t.' },
  { id: 'smv_priest', n: 'Père Antoine Leblanc', t: 'St. Martin de Tours', x: 80, z: 137.5, ry: Math.PI, col: 0x1e1e22, hat: 0x111114, quest: true, lvl: 20,
    hello: 'This church was built in 1765, for the Acadians who came here with nothing. Lately there are lights in the old cemetery across the bayou. I do not like lights.' },
  { id: 'smv_store', sex: 'f', n: 'Mme. Céleste Champagne', t: 'General Store', x: 44, z: 163, ry: 0, col: 0x6a3a3a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 15,
    hello: 'Coffee, boudin, gunpowder and good advice, cher. I buy pelts too, and anything else you drag out of the swamp that doesn\'t bite.' },
  { id: 'smv_fisher', n: 'Ti-Paul Arceneaux', t: 'Fisherman', x: 33, z: 150, ry: -Math.PI / 2, col: 0x5a5a3a, hat: 0xc8b080, look: 'straw', quest: true, lvl: 15,
    hello: 'Crawfish, catfish, gaspergou. Lately the gators eat better than me, and the smugglers steal my traps.' },
  { id: 'smv_station', n: 'Octave Guidry', t: 'Stationmaster', x: 104, z: 156, ry: Math.PI / 2, col: 0x2d3e5a, hat: 0x1a2436, quest: true, lvl: 20,
    hello: 'The New Orleans, Opelousas and Great Western, cher. New Orleans in a day, and from there anywhere the rails go.' },
  { id: 'smv_post', sex: 'f', n: 'Aurélie Broussard', t: 'Postmistress', x: 80, z: 165, ry: 0, col: 0x4a3a4a, hat: null, lvl: 15, talk: 'Letters go down on the train. The box is out front.' },
  { id: 'smv_deputy', n: 'Deputy Ursin Comeaux', t: 'St. Martin Parish', x: 32, z: 160, ry: -Math.PI / 2, col: 0x4a3a2a, hat: 0x2a2018, look: 'star', lvl: 20, talk: 'Across the bayou is the old cemetery. South is the smugglers\' camp. I\'d rather you went than me.' },
  { id: 'smv_storyteller', sex: 'f', n: 'Grand-mère Fontenot', t: 'Under the Evangeline Oak', x: 32, z: 118, ry: Math.PI / 2, col: 0x3a2a3a, hat: null, look: 'rebozo', amb: 1, lvl: 3,
    talk: 'Under this oak Emmeline waited for her Louis, the one the poem calls Evangeline. She waited too long. Don\'t you wait for anything, child.' },
  { id: 'smv_fiddler', n: 'Nonc Alcide', t: 'Fiddler', x: 70, z: 158, ry: Math.PI, col: 0x6a5a3a, hat: 0x3a2a1a, amb: 1, lvl: 3, talk: 'Jolie blonde, regardez donc quoi t\'as fait. That one always makes the old women cry.' },
  // Breaux Bridge
  { id: 'brx_cafe', sex: 'f', n: 'Mère Hébert', t: 'Café Hébert', x: 8, z: -167.5, ry: 0, col: 0x6a3a3a, hat: 0xd8d0c0, look: 'bonnet', vendor: true, quest: true, lvl: 20,
    hello: 'Sit, cher, eat. Étouffée today, crawfish bisque tomorrow, and coffee strong enough to float a pirogue.' },
  { id: 'brx_guide', n: 'Lucien Savoie', t: 'Swamp Guide', x: 34, z: -160, ry: Math.PI / 2, col: 0x4a5a3a, hat: 0x5a4a2a, look: 'furcap', quest: true, lvl: 20,
    hello: 'I pole folks out to Lake Martin to see the birds. These days I bring a shotgun for the moonshiners and a bigger one for Pépère.' },
  { id: 'brx_smith', n: 'Hippolyte Melançon', t: 'Smith, teaches Smithing', x: -12, z: -152.5, ry: Math.PI, col: 0x3a2a22, hat: null, lvl: 15, hello: 'Hooks, hinges and horseshoes, and a good knife when I\'m asked. Want to learn the hammer?' },
  { id: 'brx_tanner', sex: 'f', n: 'Delphine Robichaux', t: 'Tanner, teaches Leatherworking', x: 2, z: -152.5, ry: Math.PI, col: 0x6a4a30, hat: null, look: 'bonnet', lvl: 15, hello: 'Gator hide makes boots that last a lifetime. I\'ll teach you how.' },
  { id: 'brx_tailor', sex: 'f', n: 'Marguerite Landry', t: 'Seamstress, teaches Tailoring', x: 14, z: -152.5, ry: Math.PI, col: 0x5a3a5a, hat: null, lvl: 15, hello: 'Cotton from the parish, a little lace from the city. Sit and learn.' },
  { id: 'brx_traiteur', sex: 'f', n: 'Mémère Doucet', t: 'Traiteur, teaches Tonic Brewing', x: -22, z: -166, ry: Math.PI / 2, col: 0x3a3a2a, hat: null, look: 'rebozo', lvl: 15, hello: 'A traiteur heals with prayers and plants. The prayers I keep. The plants I\'ll teach you.' },
  { id: 'brx_livery', n: 'Jean-Baptiste Hulin', t: 'Livery', x: 28, z: -152.5, ry: Math.PI, col: 0x5a4030, hat: 0x7a6040, lvl: 15, hello: 'Cajun ponies, small and tough, they don\'t mind the mud. And one big mare that does.' },
  { id: 'brx_guard', n: 'Constable Placide Vincent', t: 'Breaux Bridge', x: -26, z: -160, ry: -Math.PI / 2, col: 0x4a3a2a, hat: 0x2a2018, look: 'star', lvl: 20, talk: 'East is Lake Martin. West, past the bridge, the track goes out to Catahoula and the big swamp.' },
  // Catahoula
  { id: 'cah_odile', sex: 'f', n: 'Tante Odile Latiolais', t: 'Traiteuse', x: -186, z: 0, ry: 0, col: 0x3a2a3a, hat: 0xd8d0c0, look: 'bonnet', quest: true, lvl: 20,
    hello: 'You came out to the edge of the world, cher. The Atchafalaya starts here. Something walks out there that was a man once. You know what we call it.' },
  { id: 'cah_levee', n: 'Captain Narcisse Bergeron', t: 'Levee Board', x: -170, z: 16, ry: Math.PI, col: 0x3a4a5a, hat: 0x2a2a2a, quest: true, lvl: 20,
    hello: 'I keep the levee. The river keeps trying to take it back, and lately the dead help.' },
];
const TRAINERS = [
  { id: 'smv_mentor', sex: 'f', n: 'Marshal Josephine Delahoussaye', t: 'Mentor of Every Calling', x: 66, z: 141, ry: Math.PI, col: 0x3a3048, hat: 0x1a1428, look: 'star', lvl: 25,
    hello: 'I rode with the Rangers before I came home to the Teche. Every Calling, every lesson. Let\'s see what you\'ve got, deputy.' },
  { id: 'brx_mentor', n: 'Old Man Guilbeau', t: 'Mentor of Every Calling', x: -4, z: -168, ry: 0, col: 0x3a3a2a, hat: 0x22221a, lvl: 25, hello: 'Sit on the porch with me and I\'ll teach you something.' },
  { id: 'cah_mentor', sex: 'f', n: 'Sister Marie-Thérèse', t: 'Mentor of Every Calling', x: -178, z: 6, ry: Math.PI / 2, col: 0x1e1e2a, hat: null, look: 'bonnet', lvl: 25, hello: 'The Ursulines taught me letters. The swamp taught me the rest.' },
];

// ---------------- monsters ----------------
const MOBS = {
  nutria: { n: 'Swamp Nutria', kind: 'beast', lvl: [1, 2], model: 'coyote', col: 0x5a4a38, scale: 0.5, speed: 1.0, atk: 1.8, social: 6, aggro: 5 },
  smuggler: { n: 'Teche Smuggler', kind: 'human', lvl: [2, 4], model: 'human', col: 0x4a4434, hat: 0x6a5a3a, kerchief: 0x2a4a6a, speed: 1.0, atk: 2.0, social: 10, aggro: 9 },
  gator: { n: 'Bayou Alligator', kind: 'beast', lvl: [3, 4], model: 'gator', col: 0x3a4a2a, speed: 0.85, atk: 2.2, social: 6, aggro: 9 },
  feufollet: { n: 'Feu Follet', kind: 'undead', lvl: [4, 5], model: 'wraith', col: 0xa0ff80, ranged: 20, speed: 0.95, atk: 2.6, social: 10, aggro: 12, school: 'shadow' },
  capnoir: { n: 'Le Capitaine Noir', kind: 'human', lvl: [5, 5], model: 'human', col: 0x1a1a1e, hat: 0x0a0a0e, kerchief: 0xa02020, ranged: 22, elite: true, scale: 1.1, speed: 1.0, atk: 2.4, social: 14, aggro: 14, named: true },
  crawfish: { n: 'Giant Crawfish', kind: 'spider', lvl: [5, 6], model: 'spider', col: 0x9a2a1a, speed: 0.9, atk: 2.0, social: 8, aggro: 9 },
  moonshiner: { n: 'Lake Martin Moonshiner', kind: 'human', lvl: [6, 7], model: 'human', col: 0x5a4a30, hat: 0x3a2a1a, ranged: 22, speed: 1.0, atk: 2.2, social: 12, aggro: 12 },
  pepere: { n: 'Pépère, the Lake Martin Gator', kind: 'beast', lvl: [8, 8], model: 'gator', col: 0x2a3420, elite: true, scale: 1.9, speed: 0.9, atk: 2.4, social: 16, aggro: 16, named: true },
  swampdead: { n: 'Atchafalaya Dead', kind: 'undead', lvl: [8, 9], model: 'human', col: 0x3a4a34, hat: 0x2a3424, hunch: true, speed: 0.95, atk: 2.3, social: 12, aggro: 12 },
  rouspawn: { n: 'Rougarou Spawn', kind: 'beast', lvl: [9, 10], model: 'wolf', col: 0x3a2e24, glow: 0xff3010, scale: 1.1, speed: 1.15, atk: 2.0, social: 12, aggro: 13 },
  rougarou: { n: 'The Rougarou', kind: 'beast', lvl: [10, 10], model: 'wolf', col: 0x2a2018, glow: 0xff2010, elite: true, scale: 1.7, speed: 1.2, atk: 2.4, social: 18, aggro: 18, named: true },
};
const NAMED = {
  capnoir: { q: 1, ilb: 1, drops: 1, items: [
    { n: 'Capitaine Noir\'s Tricorn', s: 'head', cls: 'gunslinger', q: 1, sfx: 'rattler' }, { n: 'Smuggler\'s Cutlass', s: 'weapon', cls: 'drifter', q: 1, sfx: 'hawk' },
    { n: 'Lantern of the Black Pirogue', s: 'trinket', cls: 'lamplighter', q: 1, sfx: 'preacher' }, { n: 'Oilskin Cloak', s: 'back', cls: 'warden', q: 1, sfx: 'grit' }] },
  pepere: { q: 2, ilb: 1, drops: 1, items: [
    { n: 'Pépère\'s Hide Vest', s: 'chest', cls: 'drifter', q: 2, sfx: 'sidewinder' }, { n: 'Gator-Tooth Necklace', s: 'neck', cls: 'hexer', q: 2, sfx: 'prophet' },
    { n: 'Lake Martin Shotgun', s: 'weapon', cls: 'warden', q: 2, sfx: 'buffalo' }, { n: 'Cypress Walking Staff', s: 'weapon', cls: 'lamplighter', q: 2, sfx: 'whirlwind' }] },
  rougarou: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'Rougarou Pelt', s: 'back', cls: 'drifter', q: 2, sfx: 'sidewinder' }, { n: 'Claw of the Loup-Garou', s: 'weapon', cls: 'hexer', q: 2, sfx: 'prophet' },
    { n: 'Traiteur\'s Blessed Cord', s: 'wrist', cls: 'lamplighter', q: 2, sfx: 'preacher' }, { n: 'Silver-Loaded Revolver', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' },
    { n: 'Moon-Scarred Gauntlets', s: 'hands', cls: 'warden', q: 2, sfx: 'bulwark' }] },
};

// ---------------- quests ----------------
const at = (x, z) => ({ x, z, map: B });
const QUESTS = {
  // St. Martinville, levels 1 to 5
  smv_nutria: { n: 'Nutria on the Banks', giver: 'smv_sheriff', lvl: 1, req: [], at: at(30, 210),
    text: 'Welcome to St. Martin Parish, deputy. First job is a small one: nutria are tearing up the bayou banks south of town and the levees with them. Kill six. Click one to target it and press 1 to fight.',
    obj: [{ k: 'kill', mobs: ['nutria'], n: 6, d: 'Swamp Nutria killed' }], xp: 260, money: 120, done: 'Not bad. You\'ll need more than a tin star out here, though.' },
  smv_mentor: { n: 'The Marshal on the Square', giver: 'smv_sheriff', lvl: 1, req: [], at: at(66, 141), fin: true,
    text: 'Marshal Delahoussaye trains riders of every Calling, right here by the courthouse. Go and see her. She\'ll teach you something new each time you grow.',
    obj: [{ k: 'talk', npc: 'smv_mentor', n: 1, d: 'Speak with Marshal Delahoussaye' }], xp: 180, money: 50, done: '' },
  smv_traps: { n: 'Stolen Traps', giver: 'smv_fisher', lvl: 2, req: [], at: at(22, 214),
    text: 'Somebody cut my crawfish traps loose and left them along the bayou south of town. Bring back six before the gars eat what\'s inside.',
    obj: [{ k: 'pick', item: 'crawtrap', n: 6, d: 'Crawfish Traps' }], xp: 340, money: 150, gear: 'feet', done: 'Still full! Come by tonight, I\'ll boil some for you.' },
  smv_pelts: { n: 'Pelts for the Store', giver: 'smv_store', lvl: 2, req: ['smv_nutria'], at: at(30, 210),
    text: 'Nutria pelts sell in the city for hats. Bring me five and I\'ll pay well. And sell me anything you don\'t need: grey junk sells for good coin.',
    obj: [{ k: 'drop', mobs: ['nutria'], ch: 0.7, item: 'Nutria Pelt', n: 5, d: 'Nutria Pelts' }], xp: 340, money: 160, done: 'Fine pelts. Here, take a tonic too, on the house.' },
  smv_smugglers: { n: 'The Smugglers\' Camp', giver: 'smv_sheriff', lvl: 3, req: [], at: at(-56, 228),
    text: 'Smugglers run guns and stolen goods up the Teche from the Gulf and camp where the bayou bends southwest of town. Arrest them with lead: eight should do. They fight in groups, so pull one at a time.',
    obj: [{ k: 'kill', mobs: ['smuggler'], n: 8, d: 'Teche Smugglers' }], xp: 520, money: 200, gear: 'hands', done: 'Good. Their captain is still out there, though.' },
  smv_gators: { n: 'Gator Teeth', giver: 'smv_fisher', lvl: 3, req: [], at: at(96, 226),
    text: 'The gators in the slough southeast of town are eating my catch and my dog. Bring me six teeth to prove you thinned them, and keep your hands away from the front end.',
    obj: [{ k: 'drop', mobs: ['gator'], ch: 0.6, item: 'Gator Tooth', n: 6, d: 'Gator Teeth' }], xp: 560, money: 200, gear: 'legs', done: 'Big ones. My dog thanks you, and so do I.' },
  smv_feu: { n: 'Lights in the Cemetery', giver: 'smv_priest', lvl: 4, req: [], at: at(-42, 112),
    text: 'Feu follets dance in the old cemetery across the bayou: lost souls that lead the living into the water to drown. Wade across and put six of them out. God will forgive the method.',
    obj: [{ k: 'kill', mobs: ['feufollet'], n: 6, d: 'Feux Follets put out' }], xp: 680, money: 220, done: 'They were gathered around a fresh grave, you say? Smugglers bury their dead quick and shallow.' },
  smv_capitaine: { n: 'Le Capitaine Noir', giver: 'smv_sheriff', lvl: 5, req: ['smv_smugglers'], at: at(-66, 240),
    text: 'Le Capitaine Noir runs the smugglers from a black pirogue at the bend. He shoots straight and he doesn\'t go down easy. Take a friend, or hire a gun from the posse finder.',
    obj: [{ k: 'kill', mobs: ['capnoir'], n: 1, d: 'Le Capitaine Noir' }], xp: 1000, money: 500, gq: 2, done: 'The Teche is ours again. You\'re a real deputy now. Time you saw the rest of the parish.' },
  smv_north: { n: 'Up the Teche', giver: 'smv_sheriff', lvl: 5, req: ['smv_capitaine'], at: at(8, -167), fin: true,
    text: 'Follow the old Spanish trail north along the Teche to Breaux Bridge. Mère Hébert keeps the café there and feeds every rider who passes. Tell her Thibodeaux sent you.',
    obj: [{ k: 'talk', npc: 'brx_cafe', n: 1, d: 'Speak with Mère Hébert at Breaux Bridge' }], xp: 400, money: 100, done: '' },
  // Breaux Bridge, levels 5 to 8
  brx_trade: { n: 'A Trade and a Pony', giver: 'brx_cafe', lvl: 5, req: [], at: at(8, -150),
    text: 'Everybody out here has a trade and a pony. Hippolyte at the forge, Delphine the tanner, Marguerite the seamstress and Mémère Doucet the traiteur teach crafts, and Jean-Baptiste sells ponies. Meet Hippolyte and Jean-Baptiste, then come eat.',
    obj: [{ k: 'talk', npc: 'brx_smith', n: 1, d: 'Meet Hippolyte Melançon at the forge' }, { k: 'talk', npc: 'brx_livery', n: 1, d: 'Meet Jean-Baptiste Hulin at the livery' }],
    xp: 520, money: 200, done: 'Now you\'re one of us. Press K for your trades.' },
  brx_crawfish: { n: 'Crawfish Boil', giver: 'brx_cafe', lvl: 5, req: [], at: at(112, -64),
    text: 'The crawfish in the shallows of Lake Martin grew big as dogs this year, and mean. Kill ten of them. I\'ll boil the tails for the whole town.',
    obj: [{ k: 'kill', mobs: ['crawfish'], n: 10, d: 'Giant Crawfish' }], xp: 720, money: 240, gear: 'waist', done: 'Biggest boil Breaux Bridge ever saw. They\'ll write songs.' },
  brx_moonshine: { n: 'The Stills of Lake Martin', giver: 'brx_guide', lvl: 6, req: [], at: at(184, -168),
    text: 'Moonshiners have stills in the cypress north of Lake Martin, and they shoot at my boats. Break up the operation: eight of them.',
    obj: [{ k: 'kill', mobs: ['moonshiner'], n: 8, d: 'Lake Martin Moonshiners' }], xp: 900, money: 280, gear: 'shoulders', done: 'Quiet on the lake again. The herons came back the next morning.' },
  brx_rookery: { n: 'The Rookery', giver: 'brx_guide', lvl: 6, req: [], at: at(150, -60),
    text: 'A naturalist from the city left his notebook at the heron rookery on the east shore of Lake Martin when the gators came. Fetch it for him. Mind the water.',
    obj: [{ k: 'pick', item: 'birdbook', n: 1, d: 'The naturalist\'s notebook' }], xp: 700, money: 220, done: 'Egrets, spoonbills, herons. Beautiful drawings. He\'ll want to thank you.' },
  brx_pepere: { n: 'Pépère', giver: 'brx_guide', lvl: 8, req: ['brx_moonshine'], at: at(92, -132),
    text: 'Pépère has lived in Lake Martin longer than anybody in Breaux Bridge, and now he\'s taking cattle off the bank. He\'s twenty feet long. Get a posse together, find him on the west shore, and end it.',
    obj: [{ k: 'kill', mobs: ['pepere'], n: 1, d: 'Pépère' }], xp: 1500, money: 800, gq: 2, done: 'Twenty-two feet. Mère Hébert wants the tail. Everybody else wants to shake your hand.' },
  brx_west: { n: 'To Catahoula', giver: 'brx_cafe', lvl: 7, req: [], at: at(-186, 0), fin: true,
    text: 'Tante Odile out at Catahoula sent word with the mail boat: she needs help, and she said to send somebody who wears a star. Take the swamp track west over the bridge.',
    obj: [{ k: 'talk', npc: 'cah_odile', n: 1, d: 'Speak with Tante Odile at Catahoula' }], xp: 600, money: 150, done: '' },
  // Catahoula, levels 7 to 10
  cah_moss: { n: 'Spanish Moss', giver: 'cah_odile', lvl: 7, req: [], at: at(-206, 46),
    text: 'Moss from the old cypress, cher, the kind that grows where the dead are restless. I need eight hanks for the charms that keep the rougarou off the doorsteps.',
    obj: [{ k: 'pick', item: 'moss', n: 8, d: 'Hanks of Spanish Moss' }], xp: 940, money: 280, done: 'Good, good. Now every house on the levee gets a charm.' },
  cah_dead: { n: 'The Swamp Dead', giver: 'cah_levee', lvl: 8, req: [], at: at(-236, 62),
    text: 'There\'s an old burying island out in the swamp. The flood last spring opened the graves, and now the dead walk the levee at night and dig at it. Put eight of them down.',
    obj: [{ k: 'kill', mobs: ['swampdead'], n: 8, d: 'Atchafalaya Dead' }], xp: 1100, money: 320, gear: 'chest', done: 'The levee holds. They were all scratched with the same mark, claws, not hands.' },
  cah_spawn: { n: 'The Rougarou\'s Children', giver: 'cah_odile', lvl: 9, req: ['cah_moss'], at: at(-226, -58),
    text: 'A rougarou makes more of its kind. Its spawn run with it, wolves with red eyes, in the swamp north of here. Kill six and its pack is broken.',
    obj: [{ k: 'kill', mobs: ['rouspawn'], n: 6, d: 'Rougarou Spawn' }], xp: 1200, money: 340, gear: 'head', done: 'Now it\'s alone, and angry. It will come to the old cypress tonight.' },
  cah_rougarou: { n: 'The Rougarou', giver: 'cah_odile', lvl: 10, req: ['cah_spawn'], at: at(-248, -88),
    text: 'It was a man once, a man who broke Lent seven years running, the old folks say. Now it is the rougarou. It waits at the great cypress in the north swamp. Bring friends, bring silver, and bring it down.',
    obj: [{ k: 'kill', mobs: ['rougarou'], n: 1, d: 'The Rougarou' }], xp: 2000, money: 1000, gq: 2, done: 'The swamp is quiet, cher. You did that. Go to the city now. New Orleans will want to meet you.' },
  smv_city: { n: 'The Crescent City', giver: 'smv_station', lvl: 9, req: [], at: { x: 0, z: 54, map: 'nola' }, fin: true,
    text: 'The Mayor of New Orleans is asking for riders, and the train from right here runs to the city in a day. Report at the Cabildo on Jackson Square. You\'ve never seen a city like it.',
    obj: [{ k: 'talk', npc: 'nola_mayor', n: 1, d: 'Report to the Mayor at the Cabildo, New Orleans' }], xp: 900, money: 300, done: '' },
};
const ORDER = ['smv_nutria', 'smv_mentor', 'smv_traps', 'smv_pelts', 'smv_smugglers', 'smv_gators', 'smv_feu', 'smv_capitaine', 'smv_north',
  'brx_trade', 'brx_crawfish', 'brx_moonshine', 'brx_rookery', 'brx_pepere', 'brx_west', 'cah_moss', 'cah_dead', 'cah_spawn', 'cah_rougarou', 'smv_city'];
D.BAY_QUESTS = ORDER.slice();

// ---------------- the region ----------------
const giverFaction = {}; for (const q of Object.values(QUESTS)) if (q.giver.indexOf('nola_') !== 0) giverFaction[q.giver] = 'teche';
W.defineRegion({
  id: B, n: 'Bayou Teche', home: 'St. Martinville', state: 'Louisiana', personage: 'lawman', lvl: [1, 10], lon: -91.8, lat: 30.2,
  sky: { hor: 0xd0d0b8, top: 0x6a88a8, sun: 0xfff0d0, k: 0.35 }, noDust: true,
  height: W.bayouHeight, buildings: W.BAY_BUILDINGS, streets: STREETS,
  start: { x: 58, z: 148 }, grave: { x: 92, z: 104 }, rail: { x: 106, z: 150, npc: 'smv_station' },
  labels: [['St. Martinville', 62, 96], ['Evangeline Oak', 30, 110], ['Bayou Teche', -30, 60], ['Breaux Bridge', 8, -196], ['Lake Martin', 128, -112],
    ['Catahoula', -186, -26], ['Atchafalaya Swamp', -230, 140], ['Atchafalaya River', -262, -200], ['Old Cemetery', -42, 96], ['Smugglers\' Bend', -60, 256]],
  area(x, z) {
    if (Math.hypot(x - 62, z - 150) < 54) return 'St. Martinville';
    if (Math.hypot(x - 8, z + 160) < 46) return 'Breaux Bridge';
    if (Math.hypot(x + 186, z - 8) < 40) return 'Catahoula';
    if (Math.hypot(x - LAKE[0], (z - LAKE[1]) * 1.25) < LAKE[2] + 20) return 'Lake Martin';
    if (Math.hypot(x + 42, z - 112) < 24) return 'Old Cemetery';
    if (x < -175) return 'Atchafalaya Swamp';
    if (Math.abs(x - techeX(z)) < 14) return 'Bayou Teche';
    return 'Teche Country';
  },
  npcs: NPCS, trainers: TRAINERS, mobs: MOBS, named: NAMED,
  spawns: [['nutria', 30, 212, 22, 7], ['nutria', -20, 180, 20, 5], ['nutria', 0, 80, 20, 3],
    ['smuggler', -56, 230, 22, 8], ['smuggler', -30, 254, 14, 4], ['capnoir', -66, 242, 2, 1],
    ['gator', 96, 226, 26, 7], ['gator', 130, 200, 18, 3],
    ['feufollet', -42, 112, 16, 6], ['feufollet', -60, 90, 12, 3],
    ['crawfish', 112, -64, 18, 7], ['crawfish', 80, -96, 14, 4],
    ['moonshiner', 184, -168, 24, 8], ['moonshiner', 200, -130, 14, 3], ['pepere', 92, -132, 3, 1],
    ['swampdead', -236, 62, 18, 8], ['swampdead', -210, 100, 14, 3],
    ['rouspawn', -226, -58, 22, 6], ['rouspawn', -200, -100, 14, 3], ['rougarou', -248, -88, 3, 1]],
  picks: { crawtrap: { hint: 'A crawfish trap cut loose from its line. Ti-Paul Arceneaux wants it back.' }, birdbook: { hint: 'A naturalist\'s notebook full of bird drawings. Lucien Savoie wants it.' },
    moss: { hint: 'A hank of grey Spanish moss from a graveyard cypress. Tante Odile wants it.' } },
  pickups: [['crawtrap', 20, 214, 22, 8, 'Crawfish Trap'], ['birdbook', 150, -60, 1, 1, 'Naturalist\'s Notebook'], ['moss', -206, 46, 22, 10, 'Spanish Moss']],
  nodes: [['copper', 150, 60, 50, 5], ['sage', -100, 40, 50, 6], ['sage', 160, 180, 40, 5], ['copper', -120, -160, 40, 4], ['silver', 210, -40, 30, 3], ['ghost', -220, 20, 30, 4], ['ghost', -40, 110, 16, 3]],
  quests: QUESTS, order: ORDER,
  explore: [['St. Martinville', 62, 150, 40], ['The Evangeline Oak', 30, 118, 12], ['St. Martin de Tours', 80, 128, 18], ['Breaux Bridge', 8, -160, 30],
    ['Lake Martin Rookery', 150, -60, 16], ['Catahoula', -186, 8, 26], ['The Great Cypress', -248, -88, 18], ['Smugglers\' Bend', -60, 240, 20]],
  mailboxes: [{ x: 72, z: 166 }, { x: 18, z: -166 }], forge: { x: -12, z: -134, n: 'Teche forge' },
  rails: [[B, 'nola', 9]],
  acts: { brx_smith: 'bess', brx_tanner: 'crane', brx_tailor: 'pruitt', brx_traiteur: 'mabry', brx_livery: 'juniper', brx_cafe: 'ma' },
  svc: { smv_store: ['vendor'], smv_station: ['travel'], smv_post: ['bank'], brx_cafe: ['vendor'], brx_smith: ['trainer'], brx_tanner: ['trainer'], brx_tailor: ['trainer'], brx_traiteur: ['trainer'],
    brx_livery: ['travel'], smv_mentor: ['trainer'], brx_mentor: ['trainer'], cah_mentor: ['trainer'] },
  notes: { smv_store: 'General store: tonics, coffee, sells your junk', smv_station: 'Rail to New Orleans', smv_post: 'Post office and mailbox', brx_cafe: 'Café, food and cooking supplies',
    brx_smith: 'Smithing trainer, the Teche forge', brx_tanner: 'Leatherworking trainer', brx_tailor: 'Tailoring trainer', brx_traiteur: 'Tonic Brewing trainer', brx_livery: 'Ponies for sale',
    smv_mentor: 'Trains every Calling', brx_mentor: 'Trains every Calling', cah_mentor: 'Trains every Calling', brx_guide: 'Quartermaster, Teche Country goods' },
  factions: { teche: { n: 'Teche Country Folk', d: 'The Acadian towns along Bayou Teche: fishermen, trappers, farmers and their sheriff. Friendly or better opens Lucien Savoie\'s goods.', qm: 'brx_guide', start: 0 } },
  giverFaction,
  killRep: { nutria: [['teche', 1]], smuggler: [['teche', 4]], gator: [['teche', 2]], feufollet: [['teche', 3]], capnoir: [['teche', 60]], crawfish: [['teche', 2]], moonshiner: [['teche', 4]],
    pepere: [['teche', 90]], swampdead: [['teche', 4]], rouspawn: [['teche', 4]], rougarou: [['teche', 150]] },
  factionGoods: { teche: [[4, 'feet', 2, 7, 'Gator-Hide Boots', 600], [5, 'trinket', 2, 9, 'Traiteur\'s Medal', 1200], [6, 'chest', 3, 10, 'Sheriff\'s Long Coat of St. Martin', 3000]] },
  questRep: { smv_capitaine: 350, brx_pepere: 400, cah_rougarou: 500 },
});
if (D.addShop) {
  D.addShop('gun_brx', { npc: 'brx_gun', map: B, kind: 'gun', x: -6, z: -122, face: -1, wl: [5, 7, 9], al: [6, 8], n: 'Achille Fusilier', t: 'Gunsmith', col: 0x3a2e26, hat: 0x2a2018 });
  D.addShop('out_brx', { npc: 'brx_out', sex: 'f', map: B, kind: 'outfit', x: 24, z: -122, face: -1, al: [5, 7, 9], n: 'Eulalie Mouton', t: 'Outfitter', col: 0x5a3a4a, hat: 0x3a2a36 });
}
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qbayou', 1, 'Laissez les Bons Temps Rouler', 'Complete every quest along Bayou Teche.', 20, 1, ch => D.BAY_QUESTS.filter(id => id !== 'smv_city').every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_bayou', 2, 'Down the Bayou', 'Visit St. Martinville, the Evangeline Oak, St. Martin de Tours, Breaux Bridge, the Lake Martin rookery, Catahoula, the Great Cypress and Smugglers\' Bend.', 15, 8,
    ch => D.EXPLORE.filter(X => X[4] === B && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['rougarou', 3, 'Silver Bullet', 'Bring down the Rougarou.', 10, 1, 'kill:rougarou']);
  add(['pepere', 3, 'See You Later', 'Defeat Pépère, the Lake Martin Gator.', 10, 1, 'kill:pepere']);
}

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
