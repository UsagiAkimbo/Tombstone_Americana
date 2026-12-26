// SUNDOWN REACH - 0.57: the bestiary, WoW's taxonomy in weird-west terms. World of Warcraft sorts every creature into
// a handful of creature types (Beast, Humanoid, Undead, Demon, Dragonkin, Elemental, Giant, Mechanical, Aberration,
// plus Critter and "not specified"), and splits its beasts into families (61 tameable families as of Midnight), each
// family one shared rig that wears different skins from zone to zone. Sundown Reach now does the same with the frontier's
// own words: Varmint, Folk, Hollowed, Infernal, Wyrmkin, Tempest, Tall Tale, Contraption, Abomination, Critter and
// Curiosity, and 61 varmint families, every one a Blender rig in js/beasts/ wearing regional coats (Lobo, Painter,
// Razorback, Buffalo, Longhorn, Mustang, Rattler, Buzzard... out to the tall-tale families: Jackalope, Splintercat,
// Gumberoo, Hodag, Hoop Snake, Snallygaster, Dust Maw). The target frame and tooltips show a creature's type and family.
//
// This file also adds what the new families needed to be out in the world: twenty more Blender animals (fox, elk,
// longhorn, pronghorn, bighorn, mustang, skunk, porcupine, armadillo, beaver, possum, wolverine, horned toad,
// hellbender, rattlesnake, cottonmouth, eagle, heron, beetle, and the lumber camps' teakettler and squonk), placed
// region by region where they really lived (or where the stories put them); harmless critters in every region, level
// 1 and no threat, the way WoW fills its zones with rabbits and squirrels; and Contraptions, brimstone-driven
// clockwork beasts in brass and iron (js/beasts.js draws them), in the Bowery's machine shops and the Brimstone Works.
(function (root) {
'use strict';
const isNode = typeof require === 'function' && typeof module !== 'undefined';
const S = isNode ? require('./sim.js') : root.WWS;
const { D, W } = S;

// ---------------- creature types ----------------
const TYPES = [
  { id: 'varmint', n: 'Varmint', wow: 'Beast', d: 'The frontier\'s animals, wild or corrupted, from prairie dogs to grizzlies.' },
  { id: 'folk', n: 'Folk', wow: 'Humanoid', d: 'People: outlaws, cultists, claim-jumpers, lawmen gone bad.' },
  { id: 'hollowed', n: 'Hollowed', wow: 'Undead', d: 'The walking dead and the haints, raised or kept by the Black Noon.' },
  { id: 'infernal', n: 'Infernal', wow: 'Demon', d: 'Hellhounds, devils and the things that came up through the Black Noon.' },
  { id: 'wyrmkin', n: 'Wyrmkin', wow: 'Dragonkin', d: 'Serpents, worms and winged reptiles out of the tall tales.' },
  { id: 'tempest', n: 'Tempest', wow: 'Elemental', d: 'Storms, prairie fires and the wandering lights that lead travellers off the road.' },
  { id: 'talltale', n: 'Tall Tale', wow: 'Giant', d: 'Giants out of the old stories, and the animals that grew into legends.' },
  { id: 'contraption', n: 'Contraption', wow: 'Mechanical', d: 'Brimstone-driven clockwork and iron, built by men who should have known better.' },
  { id: 'abomination', n: 'Abomination', wow: 'Aberration', d: 'Things the Manitou made or twisted past anything in nature.' },
  { id: 'critter', n: 'Critter', wow: 'Critter', d: 'Harmless small things that live underfoot.' },
  { id: 'curiosity', n: 'Curiosity', wow: 'Not specified', d: 'Things nobody can rightly name.' },
];
// ---------------- the 61 varmint families: [id, frontier name, WoW family it answers to, species (Blender rigs)] ----------------
const FAMILIES = [
  ['lobo', 'Lobo', 'Wolf', ['wolf']], ['coyote', 'Coyote', 'Hyena', ['coyote']], ['fox', 'Fox', 'Fox', ['fox']], ['gaunt', 'Gaunt', 'Hound', ['gaunt']],
  ['teakettler', 'Teakettler', 'Dog', ['teakettler']], ['bruin', 'Bruin', 'Bear', ['bear']], ['silvertip', 'Silvertip', 'Bear (great)', ['grizzly']],
  ['gumberoo', 'Gumberoo', 'Clefthoof', ['gumberoo']], ['painter', 'Painter', 'Cat', ['cat', 'tiger']], ['lynx', 'Lynx', 'Cat (lynx)', ['bobcat']],
  ['splintercat', 'Splintercat', 'Spirit Beast', ['splintercat']], ['razorback', 'Razorback', 'Boar', ['boar']], ['javelina', 'Javelina', 'Boar (peccary)', ['javelina']],
  ['squonk', 'Squonk', 'Boar (exotic)', ['squonk']], ['whitetail', 'Whitetail', 'Stag', ['deer']], ['wapiti', 'Wapiti', 'Stag (elk)', ['elk']],
  ['moose', 'Moose', 'Clefthoof (moose)', ['moose']], ['buffalo', 'Buffalo', 'Oxen', ['bison']], ['longhorn', 'Longhorn', 'Oxen (cattle)', ['longhorn']],
  ['pronghorn', 'Pronghorn', 'Talbuk', ['pronghorn']], ['bighorn', 'Bighorn', 'Gruffhorn', ['bighorn']], ['mustang', 'Mustang', 'Courser', ['mustang']],
  ['hollowstag', 'Hollow Stag', 'Spirit Beast (stag)', ['hollowstag']], ['jackalope', 'Jackalope', 'Rodent (hare)', ['jackalope']], ['rat', 'Rat', 'Rodent', ['rat']],
  ['gopher', 'Gopher', 'Rodent (burrower)', ['gopher']], ['coon', 'Coon', 'Rodent (raccoon)', ['coon']], ['badger', 'Badger', 'Hyena (badger)', ['badger']],
  ['polecat', 'Polecat', 'Skunk', ['skunk']], ['quillpig', 'Quillpig', 'Porcupine', ['porcupine']], ['armadillo', 'Armadillo', 'Pangolin', ['armadillo']],
  ['beaver', 'Beaver', 'Rodent (beaver)', ['beaver']], ['possum', 'Possum', 'Rodent (marsupial)', ['opossum']], ['wolverine', 'Wolverine', 'Carapid', ['wolverine']],
  ['gator', 'Gator', 'Crocolisk', ['gator']], ['snapper', 'Snapper', 'Turtle', ['snapper']], ['gila', 'Gila', 'Lizard', ['gila']],
  ['hornedtoad', 'Horned Toad', 'Basilisk', ['hornedtoad']], ['hellbender', 'Hellbender', 'Salamander', ['hellbender']], ['bloattoad', 'Bloat Toad', 'Toad', ['bloattoad']],
  ['rattler', 'Rattler', 'Serpent', ['rattlesnake', 'cottonmouth']], ['hoopsnake', 'Hoop Snake', 'Serpent (exotic)', ['hoopsnake']], ['hodag', 'Hodag', 'Devilsaur', ['hodag']],
  ['lakeserpent', 'Lake Serpent', 'Wind Serpent', ['serpent']], ['dustmaw', 'Dust Maw', 'Worm', ['dustmaw']], ['snallygaster', 'Snallygaster', 'Dragonhawk', ['snallygaster']],
  ['leedsdevil', 'Leeds Devil', 'Nether Ray', ['devil']], ['spider', 'Spider', 'Spider', ['spider']], ['tick', 'Tick', 'Blood Beast', ['tick']],
  ['crab', 'Crab', 'Crab', ['crab']], ['crawdad', 'Crawdad', 'Crab (crawfish)', ['crawfish']], ['scorpion', 'Scorpion', 'Scorpid', ['scorpion']],
  ['beetle', 'Beetle', 'Beetle', ['beetle']], ['buzzard', 'Buzzard', 'Carrion Bird', ['vulture', 'crow']], ['eagle', 'Eagle', 'Bird of Prey', ['eagle']],
  ['lechuza', 'Lechuza', 'Bird of Prey (owl)', ['lechuza']], ['heron', 'Heron', 'Crane', ['heron']], ['pelican', 'Pelican', 'Waterfowl', ['pelican']],
  ['gravebat', 'Grave Bat', 'Bat', ['gravebat']], ['gar', 'Gar', 'Riverbeast', ['gar']], ['catfish', 'Catfish', 'Fish', ['catfish']],
];
const FAM = {}, FAM_OF_SPECIES = {};
for (const [id, n, wow, sp] of FAMILIES) { FAM[id] = { id, n, wow, species: sp }; for (const s of sp) FAM_OF_SPECIES[s] = id; }

// ---------------- which Blender animal each older creature uses (0.58: moved here from js/beasts.js so the world
// knows a creature's family too: skinning, meat, trophies and the journal go by it) ----------------
D.BEAST_MOB = {
  // dogs
  coyote: ['coyote', 1.45], dunecoyote: ['coyote', 1.45], prairiewolf: ['coyote', 1.5], dg_bonepup: ['coyote', 1.4],
  hellhound: ['wolf', 2.3], smokestack: ['wolf', 3.9], forgehound: ['wolf', 2.7], gatehound: ['wolf', 2.15],
  // bears
  mibear: ['bear', 2.7], swampbear: ['bear', 2.6], hidebehind: ['grizzly', 3.7],
  // cats
  catamount: ['cat', 2.3], panthere: ['cat', 2.7], wampus: ['cat', 3.2], tammanytiger: ['tiger', 3.6], bobcat: ['bobcat', 1.15],
  // hogs
  razorback: ['boar', 1.35], swampboar: ['boar', 1.6], islandhog: ['boar', 1.6], javelina: ['javelina', 1.15],
  // deer
  ghostbuck: ['deer', 2.4], dunestag: ['deer', 2.5], mossyhorn: ['deer', 2.7],
  // rodents and their like
  canalrat: ['rat', 0.95], dockrat: ['rat', 0.9], sewerrat: ['rat', 1.05], ratking: ['rat', 2.3], millrat: ['rat', 0.9], wharfrat: ['rat', 1.15],
  leveerat: ['rat', 1.1], nutria: ['rat', 1.05], gopher: ['gopher', 0.6], badger: ['badger', 1.05], grovecoon: ['coon', 1.15],
  // reptiles and worse
  gator: ['gator', 4.0], pepere: ['gator', 6.6], citygator: ['gator', 4.5], marshgator: ['gator', 4.3], okegator: ['gator', 4.3], whitegator: ['gator', 6.0],
  snaggletooth: ['gator', 5.6], gatorqueen: ['gator', 6.6], altamaha: ['gator', 7.6], gar: ['gator', 2.4], le_crawler: ['gator', 4.6],
  dg_eyecrawler: ['gator', 5.0], dg_blindling: ['gator', 3.2], dg_eyeless: ['gator', 11], serpent: ['gator', 9.5],
  hodag: ['hodag', 3.6], bd_hodag: ['hodag', 3.5],
  // 0.52: spiders, ticks, crabs and crawfish (length nose to tail)
  spinner: ['spider', 2.2], spiderling: ['spider', 0.9], mother: ['spider', 5.5], crawler: ['spider', 2.0], sandspider: ['spider', 1.8], woodtick: ['tick', 1.3],
  cedarspider: ['spider', 2.0], bluelurker: ['spider', 3.0], peatcrawler: ['spider', 2.1], tunnelhorror: ['spider', 4.6], dg_cavecrawler: ['spider', 2.6],
  marshcrab: ['crab', 1.6], crawfish: ['crawfish', 1.4], mudcrawler: ['crawfish', 2.1], reefleech: ['serpent', 2.2],
  // birds (wingspan)
  vulture: ['vulture', 2.6], cbuzzard: ['vulture', 2.9], cropcrow: ['crow', 1.4], devilkin: ['devil', 2.0], jerseydevil: ['devil', 6.5], grandpelican: ['pelican', 7.0],
  // fish and serpents
  gar: ['gar', 2.6], serpent: ['serpent', 20],
  // 0.57: the old snakes get the rattlesnake and the cottonmouth
  cal_snake: ['cottonmouth', 2.6], fp_snakeling: ['rattlesnake', 1.6], fp_diamondback: ['rattlesnake', 14],
};
const BY_MODEL_SP = { wolf: 'wolf', coyote: 'coyote', gator: 'gator' };
D.mobSpecies = (ty) => { const d = D.MOBS[ty]; if (!d) return null; if (d.beast) return d.beast; const m = D.BEAST_MOB[ty]; if (m) return m[0]; return BY_MODEL_SP[d.model] || null; };
D.mobFamily = (ty) => { const sp = D.mobSpecies(ty); return (sp && FAM[FAM_OF_SPECIES[sp]]) || null; };

// ---------------- which type a creature is ----------------
const WYRM = new Set(['snallygaster', 'dustmaw', 'serpent', 'hodag']);
const INFERNAL = new Set(['hellhound', 'gatehound', 'forgehound', 'smokestack', 'crossroadshound', 'le_satan', 'devilkin', 'jerseydevil', 'bl_pines_devil', 'dn_furnacegaunt']);
const TEMPEST = new Set(['greatstorm', 'prairiefire', 'firebrand', 'stormwisp', 'swraith']);
const TALL = new Set(['bugaboo', 'bd_colossus']);
const ABOM_SPECIES = new Set(['hollowstag', 'gaunt']);
function typeOf(ty, species) {
  const d = D.MOBS[ty]; if (!d) return 'curiosity';
  if (species === undefined && D.mobSpecies) species = D.mobSpecies(ty);
  if (d.ctype) return d.ctype;
  if (d.critter) return 'critter';
  if (d.clockwork) return 'contraption';
  if (TALL.has(ty) || (d.wboss && d.giant)) return 'talltale';
  if (TEMPEST.has(ty) || d.model === 'wisp') return 'tempest';
  if (INFERNAL.has(ty) || species === 'devil') return 'infernal';
  if (WYRM.has(species)) return 'wyrmkin';
  if (ABOM_SPECIES.has(species) || ty === 'rawhead' || ty === 'rougarou') return 'abomination';
  if (d.kind === 'undead') return 'hollowed';
  if (d.kind === 'human') return 'folk';
  if (d.kind === 'beast' || d.kind === 'spider') return 'varmint';
  return 'curiosity';
}

// ---------------- the old snakes get the new rattlesnake and cottonmouth ----------------
for (const id of ['ga_rattler', 'pb_rattler', 'rr_rattler', 'si_rattler']) if (D.MOBS[id]) D.MOBS[id].beast = 'rattlesnake';
if (D.MOBS.le_cottonmouth) D.MOBS.le_cottonmouth.beast = 'cottonmouth';

// ---------------- new animals, critters and contraptions in the wild ----------------
// [id, map, name, species, length, colour, levels, count, x, z, radius, aggro, extras]
const LIVE = [
  // the Reach: cattle gone wild, mustangs, diamondbacks, horned toads
  ['maverick', 'zone', 'Maverick Longhorn', 'longhorn', 3.0, 0xa85a32, [3, 5], 6, 185, 131, 20, 6, {}],
  ['reach_mustang', 'zone', 'Reach Mustang', 'mustang', 2.9, 0x7a4428, [2, 4], 6, -163, -163, 20, 0, { speed: 1.3 }],
  ['reach_rattler', 'zone', 'Desert Diamondback', 'rattlesnake', 2.2, 0x9a8a68, [4, 6], 5, 191, -139, 16, 12, {}],
  ['c_hornedtoad', 'zone', 'Horned Toad', 'hornedtoad', 0.5, 0xb09268, [1, 1], 6, -241, 5, 40, 0, { critter: 1 }],
  // Phoenix: desert bighorn, Sonoran pronghorn, sidewinders, ground squirrels
  ['phx_bighorn', 'phoenix', 'Desert Bighorn', 'bighorn', 1.8, 0x806850, [10, 11], 6, -127, 185, 18, 0, {}],
  ['phx_pronghorn', 'phoenix', 'Sonoran Pronghorn', 'pronghorn', 1.6, 0xc89060, [9, 10], 6, -49, 233, 18, 0, { speed: 1.35 }],
  ['sidewinder', 'phoenix', 'Sidewinder', 'rattlesnake', 1.9, 0xc0a880, [10, 11], 5, -217, 119, 16, 12, {}],
  ['c_groundsquirrel', 'phoenix', 'Round-Tailed Ground Squirrel', 'gopher', 0.45, 0xb09060, [1, 1], 6, 125, -235, 40, 0, { critter: 1 }],
  // the Hudson: red foxes, porcupines, bald eagles, polecats
  ['hv_fox', 'hudson', 'Red Fox', 'fox', 1.1, 0xb05822, [2, 3], 5, 173, 125, 18, 6, {}],
  ['hv_porcupine', 'hudson', 'Catskill Porcupine', 'porcupine', 0.9, 0x42382e, [3, 4], 5, 161, -145, 16, 4, {}],
  ['hv_eagle', 'hudson', 'Hudson Bald Eagle', 'eagle', 2.2, 0x3a2a1c, [5, 6], 3, 221, 11, 18, 10, {}],
  ['c_polecat', 'hudson', 'Polecat', 'skunk', 0.75, 0x161414, [1, 1], 6, 215, -79, 40, 0, { critter: 1 }],
  // the Pine Barrens: gray foxes, herons in the cedar water, the squonk
  ['pb_fox', 'pines', 'Gray Fox', 'fox', 1.0, 0x6a6460, [10, 11], 5, 29, 101, 18, 7, {}],
  ['pb_heron', 'pines', 'Great Blue Heron', 'heron', 1.9, 0x6a7a8a, [11, 12], 4, -31, 155, 16, 0, {}],
  ['c_squonk', 'pines', 'Squonk', 'squonk', 0.9, 0x827260, [1, 1], 5, 107, -121, 40, 0, { critter: 1 }],
  // Bayou Teche: herons, cottonmouths, possums
  ['bay_heron', 'bayou', 'Teche Heron', 'heron', 1.9, 0x6a7a8a, [3, 5], 4, -103, 137, 16, 0, {}],
  ['bay_cottonmouth', 'bayou', 'Bayou Cottonmouth', 'cottonmouth', 2.0, 0x3a3a2e, [5, 7], 5, 167, -43, 16, 12, {}],
  ['c_possum', 'bayou', 'Possum', 'opossum', 0.8, 0x9a968e, [1, 1], 6, 209, 53, 40, 0, { critter: 1 }],
  // the Atchafalaya: great egrets, cottonmouths, possums
  ['ab_egret', 'atchafalaya', 'Great Egret', 'heron', 1.8, 0xf0f0ec, [11, 12], 4, -157, 47, 16, 0, {}],
  ['ab_cottonmouth', 'atchafalaya', 'Basin Cottonmouth', 'cottonmouth', 2.2, 0x2a2a22, [12, 13], 5, -109, -127, 16, 12, {}],
  ['c_ab_possum', 'atchafalaya', 'Swamp Possum', 'opossum', 0.8, 0x8a8680, [1, 1], 6, 161, -55, 40, 0, { critter: 1 }],
  // the Illinois Prairie: massasaugas, prairie foxes, polecats
  ['massasauga', 'prairie', 'Massasauga', 'rattlesnake', 1.6, 0x5a4a3a, [4, 6], 5, 83, -187, 16, 12, {}],
  ['pr_fox', 'prairie', 'Prairie Red Fox', 'fox', 1.1, 0xb86030, [2, 4], 5, -193, -85, 18, 6, {}],
  ['c_pr_polecat', 'prairie', 'Prairie Polecat', 'skunk', 0.75, 0x161414, [1, 1], 6, -133, -193, 40, 0, { critter: 1 }],
  // Lake Michigan Shore: bald eagles, beavers, porcupines, polecats
  ['ls_eagle', 'lakeshore', 'Lake Michigan Bald Eagle', 'eagle', 2.3, 0x3a2a1c, [12, 13], 3, 107, 161, 18, 10, {}],
  ['ls_beaver', 'lakeshore', 'St. Joseph Beaver', 'beaver', 1.1, 0x624026, [10, 11], 5, -79, 191, 16, 3, {}],
  ['ls_porcupine', 'lakeshore', 'Dune Porcupine', 'porcupine', 0.9, 0x4a3e34, [11, 12], 4, 41, 209, 16, 4, {}],
  ['c_ls_polecat', 'lakeshore', 'Shore Polecat', 'skunk', 0.75, 0x161414, [1, 1], 6, -169, 137, 40, 0, { critter: 1 }],
  // the Minnesota Frontier: elk, beavers, foxes, the teakettler
  ['mn_elk', 'minnesota', 'Minnesota Elk', 'elk', 3.2, 0x9a7a52, [6, 8], 5, 119, -85, 20, 0, {}],
  ['mn_beaver', 'minnesota', 'Rum River Beaver', 'beaver', 1.1, 0x5a3a22, [3, 4], 5, 155, -13, 16, 3, {}],
  ['mn_fox', 'minnesota', 'North Woods Fox', 'fox', 1.1, 0xa04a1a, [4, 5], 5, 161, 95, 18, 6, {}],
  ['c_teakettler', 'minnesota', 'Teakettler', 'teakettler', 0.7, 0x5a5a60, [1, 1], 5, 137, -163, 40, 0, { critter: 1, steam: 1 }],
  // the Red River: elk, pronghorn, beavers, flickertails
  ['rr_elk', 'redriver', 'Red River Elk', 'elk', 3.3, 0xa8865c, [12, 13], 5, 29, -79, 12, 0, {}],
  ['rr_pronghorn', 'redriver', 'Plains Pronghorn', 'pronghorn', 1.6, 0xb88048, [11, 12], 6, -79, -31, 18, 0, { speed: 1.35 }],
  ['rr_beaver', 'redriver', 'Red River Beaver', 'beaver', 1.15, 0x624026, [10, 11], 5, 83, 29, 16, 3, {}],
  ['c_flickertail', 'redriver', 'Flickertail', 'gopher', 0.45, 0x9a8060, [1, 1], 6, 107, -49, 40, 0, { critter: 1 }],
  // the Boundary Waters: wolverines, porcupines, bald eagles, teakettlers
  ['bd_wolverine', 'boundary', 'Wolverine', 'wolverine', 1.2, 0x32241a, [16, 18], 4, -55, -19, 16, 14, {}],
  ['bd_porcupine', 'boundary', 'Portage Porcupine', 'porcupine', 1.0, 0x3a3028, [15, 16], 5, 47, 65, 16, 4, {}],
  ['bd_eagle', 'boundary', 'Vermilion Bald Eagle', 'eagle', 2.4, 0x3a2a1c, [16, 17], 3, -109, 41, 18, 10, {}],
  ['c_bd_teakettler', 'boundary', 'Portage Teakettler', 'teakettler', 0.7, 0x4a4a50, [1, 1], 5, -91, -91, 40, 0, { critter: 1, steam: 1 }],
  // Ogeechee Country: gray foxes, cottonmouths, possums
  ['ga_fox', 'georgia', 'Piedmont Gray Fox', 'fox', 1.0, 0x6a6460, [3, 5], 5, -115, 5, 18, 7, {}],
  ['ga_cottonmouth', 'georgia', 'Ogeechee Cottonmouth', 'cottonmouth', 2.0, 0x3a3a2e, [6, 8], 5, -55, 113, 16, 12, {}],
  ['c_ga_possum', 'georgia', 'Possum', 'opossum', 0.8, 0x9a968e, [1, 1], 6, -145, 83, 40, 0, { critter: 1 }],
  // the Okefenokee: sandhill herons, cottonmouths, possums
  ['oke_heron', 'okefenokee', 'Swamp Heron', 'heron', 1.9, 0x5a6a7a, [11, 12], 4, -169, 65, 16, 0, {}],
  ['oke_cottonmouth', 'okefenokee', 'Okefenokee Cottonmouth', 'cottonmouth', 2.3, 0x2a2a22, [12, 13], 5, 161, -85, 16, 12, {}],
  ['c_oke_possum', 'okefenokee', 'Swamp Possum', 'opossum', 0.8, 0x8a8680, [1, 1], 6, -37, -187, 40, 0, { critter: 1 }],
  // the Sea Islands: marsh herons, bald eagles, possums
  ['si_heron', 'seaislands', 'Marsh Heron', 'heron', 1.9, 0x6a7a8a, [15, 16], 4, -109, 191, 16, 0, {}],
  ['si_eagle', 'seaislands', 'Cumberland Bald Eagle', 'eagle', 2.3, 0x3a2a1c, [16, 17], 3, 77, -49, 18, 10, {}],
  ['c_si_possum', 'seaislands', 'Island Possum', 'opossum', 0.8, 0x9a968e, [1, 1], 6, -241, 71, 40, 0, { critter: 1 }],
  // the Bowery Below: caisson beetles, clockwork coyotes and steam spiders from the machine shops, gutter rats
  ['caissonbeetle', 'bowery', 'Caisson Beetle', 'beetle', 1.6, 0x24362a, [16, 17], 5, 149, -25, 16, 13, {}],
  ['clockcoyote', 'bowery', 'Clockwork Coyote', 'coyote', 1.6, 0xb08a40, [16, 18], 5, 77, -61, 16, 14, { clockwork: 1, kind: 'contraption' }],
  ['steamspider', 'bowery', 'Steam Spider', 'spider', 2.4, 0x6a6a70, [17, 18], 4, -43, 167, 16, 14, { clockwork: 1, kind: 'contraption' }],
  ['c_gutterrat', 'bowery', 'Gutter Rat', 'rat', 0.6, 0x5a5048, [1, 1], 6, -187, -19, 40, 0, { critter: 1 }],
  // Little Egypt: Ohio River hellbenders, Cave-in-Rock beetles, possums
  ['le_hellbender', 'littleegypt', 'Ohio River Hellbender', 'hellbender', 1.6, 0x52442e, [15, 17], 5, 101, -103, 16, 12, {}],
  ['le_beetle', 'littleegypt', 'Cave-in-Rock Beetle', 'beetle', 1.5, 0x2a2a20, [16, 17], 5, -217, -85, 16, 13, {}],
  ['c_le_possum', 'littleegypt', 'Hill Possum', 'opossum', 0.8, 0x9a968e, [1, 1], 6, 47, -49, 30, 0, { critter: 1 }],
  // the Delta: herons, cottonmouths, possums
  ['cs_bighornewe', 'comstock', 'Flowery Range Bighorn', 'bighorn', 1.8, 0x806850, [33, 34], 6, 300, -280, 18, 0, {}],
  ['cs_eagle', 'comstock', 'Davidson Golden Eagle', 'eagle', 2.3, 0x5a4428, [35, 36], 4, -100, -260, 18, 12, {}],
  ['c_cs_skunk', 'comstock', 'Western Spotted Skunk', 'skunk', 0.7, 0x1e1c1a, [1, 1], 6, 220, 140, 40, 0, { critter: 1 }],
  ['ar_egret', 'altamaha', 'Altamaha Great Egret', 'heron', 1.9, 0xe8e8e0, [42, 43], 4, 222, 120, 14, 0, {}],
  ['ar_pelican', 'altamaha', 'Altamaha Sound Pelican', 'pelican', 2.0, 0x7a6a5a, [44, 45], 4, 290, -60, 12, 10, {}],
  ['c_ar_possum', 'altamaha', 'Rice Island Possum', 'opossum', 0.8, 0x9a968e, [1, 1], 6, 30, -170, 28, 0, { critter: 1 }],
  ['dv_raven', 'deathvalley', 'Furnace Creek Raven', 'crow', 1.6, 0x141414, [50, 51], 5, 20, 40, 22, 0, {}],
  ['dv_vulture', 'deathvalley', 'Badwater Turkey Vulture', 'vulture', 2.6, 0x2a2420, [52, 53], 4, 110, 110, 20, 12, {}],
  ['c_dv_krat', 'deathvalley', 'Mesquite Flat Kangaroo Rat', 'rat', 0.4, 0xc8a878, [1, 1], 6, 10, -200, 30, 0, { critter: 1 }],
  ['tb_pronghorn', 'tombstone', 'San Pedro Pronghorn', 'pronghorn', 1.6, 0xc89060, [21, 22], 6, 280, -20, 18, 0, { speed: 1.35 }],
  ['tb_buzzard', 'tombstone', 'Boothill Buzzard', 'vulture', 2.7, 0x2a2420, [22, 23], 5, -120, 180, 18, 12, {}],
  ['c_tb_skunk', 'tombstone', 'Hooded Skunk', 'skunk', 0.8, 0x2a2624, [1, 1], 6, -260, -280, 40, 0, { critter: 1 }],
  ['dr_heron', 'delta', 'Delta Heron', 'heron', 1.9, 0x6a7a8a, [15, 16], 4, 53, -55, 16, 0, {}],
  ['dr_cottonmouth', 'delta', 'Delta Cottonmouth', 'cottonmouth', 2.3, 0x2a2a22, [16, 18], 5, -103, 119, 16, 12, {}],
  ['c_dr_possum', 'delta', 'Levee Possum', 'opossum', 0.8, 0x8a8680, [1, 1], 6, -163, 29, 40, 0, { critter: 1 }],
];
const MOBS = {};
for (const [id, map, n, sp, len, col, lvl, cnt, x, z, r, aggro, ex] of LIVE) {
  const m = { n, kind: ex.kind || 'beast', lvl, model: 'wolf', beast: sp, beastLen: len, col, speed: ex.speed || 1.1, atk: 2.0, social: ex.critter ? 0 : 10, aggro, live: map };
  if (ex.critter) Object.assign(m, { critter: 1, hpMul: 0.08, dmgMul: 0.05, noloot: true, speed: 1.2 });
  for (const k of ['clockwork', 'steam', 'hpMul', 'dmgMul']) if (ex[k] != null) m[k] = ex[k];
  if (m.clockwork) Object.assign(m, { hpMul: 1.3, dmgMul: 1.15 });
  MOBS[id] = m;
  W.SPAWNS.push([id, x, z, r, cnt, map]);
  const R = D.REGIONS && D.REGIONS[map]; if (R) (R.spawns = R.spawns || []).push([id, x, z, r, cnt]);
}
Object.assign(D.MOBS, MOBS);
if (D.MEAT) for (const id in MOBS) if (MOBS[id].kind === 'beast' && !MOBS[id].critter && !D.MEAT[id]) D.MEAT[id] = MOBS[id].lvl[0] >= 10 ? 'houndrib' : 'coymeat';

// ---------------- contraptions in the Brimstone Works: clockwork elites ----------------
if (D.DUNGEONS && D.DUNGEONS.works) {
  const d = D.DUNGEONS.works, at = d.spawns.filter(s => D.MOBS[s[0]] && !D.MOBS[s[0]].boss);
  const add = (id, n, sp, len, col, k) => {
    D.MOBS[id] = { n, kind: 'contraption', lvl: [d.lo, d.hi], model: 'wolf', beast: sp, beastLen: len, col, elite: 1, dng: true, clockwork: 1, speed: 1.05, atk: 2.1, social: 14, aggro: 15, dungeonElite: 'works', hpMul: 1.2 };
    const a = at[k % at.length];
    for (const [ox, oz] of [[1.6, 1.2], [-1.6, 1.2]]) { const x = a[1] + ox, z = a[2] + oz; d.spawns.push([id, Math.round(x * 10) / 10, Math.round(z * 10) / 10]); }
  };
  add('dn_ironmustang', 'Iron Mustang', 'mustang', 2.9, 0x6a6a70, 3);
  add('dn_boilerbeetle', 'Boiler Beetle', 'beetle', 1.8, 0xb08a40, 7);
  if (D.DUNGEON_ELITES) D.DUNGEON_ELITES.push('dn_ironmustang', 'dn_boilerbeetle');
  if (D.DUNGEON_ADDED && D.DUNGEON_ADDED.works) D.DUNGEON_ADDED.works.push('dn_ironmustang', 'dn_ironmustang', 'dn_boilerbeetle', 'dn_boilerbeetle');
}

D.CREATURE_TYPES = TYPES; D.CREATURE_TYPE = Object.fromEntries(TYPES.map(t => [t.id, t]));
D.FAMILIES = FAMILIES.map(f => FAM[f[0]]); D.FAMILY = FAM; D.FAMILY_OF_SPECIES = FAM_OF_SPECIES;
D.creatureType = typeOf;
D.familyOfSpecies = (sp) => (sp && FAM[FAM_OF_SPECIES[sp]]) || null;
D.LIVE = LIVE.map(l => l[0]); D.CRITTERS = LIVE.filter(l => l[12].critter).map(l => l[0]); D.CONTRAPTIONS = Object.keys(D.MOBS).filter(k => D.MOBS[k].clockwork);
// a line for the target frame and tooltips: "Varmint (Lobo)", "Folk", "Hollowed"
const FAMILY_SHOWN = new Set(['varmint', 'critter', 'contraption']);
D.creatureLine = (ty, species) => { const t = D.CREATURE_TYPE[typeOf(ty, species)], f = D.familyOfSpecies(species || (D.MOBS[ty] && D.MOBS[ty].beast)); return t.n + (f && FAMILY_SHOWN.has(t.id) ? ' (' + f.n + ')' : ''); };

// deeds
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['k_contraption', 3, 'Scrap Iron', 'Put down 25 contraptions.', 10, 25, 'kill:contraption']);
}

if (isNode) module.exports = { TYPES, FAMILIES, LIVE };
})(typeof self !== 'undefined' ? self : this);
