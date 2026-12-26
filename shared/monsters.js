// SUNDOWN REACH - 0.52: giants and the monsters of each region. Every homeland and every wild second and third zone
// gets a creature found nowhere else (desert scorpions in the Reach, Gila monsters round Phoenix, snapping turtles in the
// Hudson kills and the Okefenokee, alligator gar on the Teche, muskellunge in the Rum River, canebrake and timber
// rattlers, sturgeon in Lake Michigan, albino gators in the sewers under Manhattan, cottonmouths on Snake Road, catfish
// in the Delta), and a giant: a roaming elite many times a rider's size, with its own warning when it rises, a shared
// kill for everyone who fights it, named loot and a deed. All of them are drawn with the Blender creatures (js/beasts.js).
(function (root) {
'use strict';
const isNode = typeof require === 'function' && typeof module !== 'undefined';
const S = isNode ? require('./sim.js') : root.WWS;
const { D, W } = S;

// ---------------- the monsters of each region ----------------
// [id, map, name, creature, colour, levels, length (game units), aggro, x, z, radius, count, speed, attack, school]
const REGIONAL = [
  ['reach_scorpion', 'zone', 'Giant Desert Scorpion', 'scorpion', 0xb08a50, [4, 6], 1.9, 11, -98, -148, 26, 8, 1.05, 1.9],
  ['gila', 'phoenix', 'Gila Monster', 'gila', 0x1e1714, [9, 10], 1.7, 9, 152, 138, 26, 8, 0.9, 2.1, 'shadow'],
  ['hv_snapper', 'hudson', 'Rondout Snapping Turtle', 'snapper', 0x42402e, [4, 5], 1.4, 8, -28, -70, 24, 7, 0.8, 1.9],
  ['bayou_gar', 'bayou', 'Teche Alligator Gar', 'gar', 0x6a7060, [6, 7], 2.6, 10, 113, -183, 24, 8, 1.1, 2.0],
  ['il_snapper', 'prairie', 'Kankakee Snapping Turtle', 'snapper', 0x4a4832, [6, 7], 1.5, 9, -70, -217, 24, 7, 0.8, 2.0],
  ['mn_muskie', 'minnesota', 'Rum River Muskellunge', 'gar', 0x7a8060, [6, 7], 2.4, 10, -246, 131, 24, 7, 1.1, 2.0],
  ['ga_rattler', 'georgia', 'Canebrake Rattlesnake', 'serpent', 0x8a7a5a, [4, 5], 2.8, 11, 55, -241, 24, 8, 1.0, 1.9, 'shadow'],
  ['pb_rattler', 'pines', 'Pine Barrens Timber Rattler', 'serpent', 0x5a4a32, [11, 12], 3.0, 12, -289, -92, 24, 8, 1.0, 2.2, 'shadow'],
  ['oke_snapper', 'okefenokee', 'Alligator Snapping Turtle', 'snapper', 0x3a3a2a, [11, 12], 1.9, 10, -278, -7, 24, 8, 0.8, 2.3],
  ['rr_rattler', 'redriver', 'Prairie Rattlesnake', 'serpent', 0x9a8a62, [11, 12], 2.8, 12, -92, -147, 24, 8, 1.0, 2.2, 'shadow'],
  ['ls_sturgeon', 'lakeshore', 'Lake Michigan Sturgeon', 'gar', 0x5a5a4a, [11, 12], 3.2, 9, -259, 172, 24, 7, 1.0, 2.2],
  ['ab_snapper', 'atchafalaya', 'Basin Alligator Snapper', 'snapper', 0x3a3a26, [11, 12], 1.9, 10, 134, 277, 24, 8, 0.8, 2.3],
  ['sewergator', 'bowery', 'Sewer Gator', 'gator', 0xe8e4d8, [16, 17], 3.8, 12, -241, -284, 24, 8, 1.0, 2.5],
  ['si_rattler', 'seaislands', 'Eastern Diamondback', 'serpent', 0x7a6a48, [16, 17], 3.2, 12, -209, 12, 24, 8, 1.0, 2.5, 'shadow'],
  ['bd_minespider', 'boundary', 'Iron Range Mine Spider', 'spider', 0x4a3a32, [16, 17], 2.2, 13, 271, 228, 24, 8, 1.1, 2.5, 'shadow'],
  ['le_cottonmouth', 'littleegypt', 'Snake Road Cottonmouth', 'serpent', 0x2a2a24, [16, 17], 2.8, 12, 39, 26, 24, 8, 1.0, 2.5, 'shadow'],
  ['cs_badger', 'comstock', 'Washoe Badger', 'badger', 0x6a6050, [33, 34], 1.4, 9, 250, 180, 24, 7, 1.0, 2.3, null],
  ['ar_gator', 'altamaha', 'Altamaha Bull Gator', 'gator', 0x2a3020, [44, 45], 3.8, 12, 196, 140, 20, 7, 1.0, 2.8, null],
  ['dv_chuck', 'deathvalley', 'Furnace Chuckwalla', 'gila', 0x3a2a1e, [55, 56], 2.0, 10, 200, -80, 22, 7, 0.95, 2.8, null],
  ['tb_gila', 'tombstone', 'Reticulated Gila Monster', 'gila', 0x2a1e18, [24, 25], 1.7, 9, 60, -250, 26, 7, 0.9, 2.2, 'shadow'],
  ['dr_catfish', 'delta', 'Delta Blue Catfish', 'catfish', 0x4a5258, [16, 17], 2.6, 9, -282, -59, 24, 8, 0.9, 2.5],
];

// ---------------- the giants ----------------
// [id, map, name, creature, colour, level, length, x, z, server scale, hp multiplier, school, rise text, loot quality, items]
const GIANTS = [
  ['old_kingsnake', 'deathvalley', 'The Amargosa Rattler', 'rattlesnake', 0x8a7a5a, 60, 14, -170, 70, 4.8, 13, 'shadow',
    'The ground of the west fan heaves like a blanket over a sleeper. The Amargosa Rattler, longer than a twenty-mule train, uncoils out of the gravel with the Widow\'s venom red in its fangs.', 2,
    [['Rattler-Skin Duster', 'back', 'drifter', 'hawk'], ['Amargosa Fang Charm', 'trinket', 'hexer', 'prophet'], ['Sidewinder Long Rifle', 'weapon', 'gunslinger', 'rattler'], ['Diamondback Pauldrons', 'shoulders', 'warden', 'bulwark'], ['Shed-Skin Prayer Book', 'offhand', 'lamplighter', 'preacher']]],
  ['old_twotoes', 'altamaha', 'Old Two-Toes, the Rice-Field Gator', 'gator', 0x2a2a1a, 50, 12, -32, 150, 4.6, 13, null,
    'The old fields of Belle Noire boil, and a gator longer than a rice barge hauls itself up on the dike. Old Two-Toes lost the rest of his foot to a trap in 1840 and has hated people since.', 2,
    [['Two-Toes Hide Duster', 'back', 'drifter', 'hawk'], ['Gator-Tooth Rosary', 'trinket', 'lamplighter', 'preacher'], ['Rice-Field Long Gun', 'weapon', 'gunslinger', 'rattler'], ['Bull-Gator Pauldrons', 'shoulders', 'warden', 'buffalo'], ['Swamp-Eye Fetish', 'trinket', 'hexer', 'prophet']]],
  ['old_sierra', 'comstock', 'Old Sierra, the Silvertip', 'grizzly', 0x9a8a70, 40, 9, -200, 60, 4.2, 12, null,
    'Something comes down off Mount Davidson tearing the timbering out of the old prospect holes. Old Sierra has smelled the town.', 2,
    [['Silvertip Hide Duster', 'back', 'drifter', 'hawk'], ['Bear-Claw Rosary', 'trinket', 'lamplighter', 'preacher'], ['Sierra Grizzly Rifle', 'weapon', 'gunslinger', 'rattler'], ['Silvertip Shoulder Hide', 'shoulders', 'warden', 'buffalo'], ['Bear-Tooth Fetish', 'trinket', 'hexer', 'prophet']]],
  ['old_diablo', 'tombstone', 'Old Diablo, the Brindle Longhorn', 'longhorn', 0x5a3a24, 30, 9, -150, -260, 3.5, 11, null,
    'The ground shakes south of the Benson road. Old Diablo has come down off the San Pedro, horns wider than a wagon.', 2,
    [['Diablo-Horn Bow', 'weapon', 'drifter', 'hawk'], ['Brindle-Hide Shawl', 'back', 'hexer', 'prophet'], ['Longhorn-Grip Peacemaker', 'weapon', 'gunslinger', 'rattler'], ['Horn-Boss Shoulderguards', 'shoulders', 'warden', 'buffalo'], ['Trail Boss\'s Lantern', 'weapon', 'lamplighter', 'preacher']]],
  ['old_bonepicker', 'zone', 'Old Bonepicker, the Great Vulture', 'vulture', 0x2a221e, 10, 11, -295, -66, 3.5, 9, null,
    'A shadow the size of a barn crosses the Reach. Old Bonepicker is circling.', 2,
    [['Bonepicker\'s Pinion', 'back', 'drifter', 'hawk'], ['Carrion Quill Charm', 'trinket1', 'hexer', 'prophet'], ['Vulture-Wing Duster', 'chest', 'gunslinger', 'rattler'], ['Talon-Hooked Lantern', 'weapon', 'lamplighter', 'preacher'], ['Wing-Bone Cudgel', 'weapon', 'warden', 'buffalo']]],
  ['giant_gila', 'phoenix', 'Old Saguaro, the Great Gila', 'gila', 0x1e1714, 12, 7, 174, 286, 3.5, 10, 'shadow',
    'Something big as a stagecoach crawls out of the desert north of the canals. Old Saguaro is hunting.', 2,
    [['Beaded Gila Hide Vest', 'chest', 'drifter', 'sidewinder'], ['Venom-Gland Phial', 'trinket1', 'hexer', 'prophet'], ['Saguaro-Spine Rifle', 'weapon', 'gunslinger', 'rattler'], ['Gila-Scale Bracers', 'wrist', 'warden', 'bulwark'], ['Desert Night Lamp', 'weapon', 'lamplighter', 'preacher']]],
  ['hudson_serpent', 'hudson', 'The Hudson River Serpent', 'serpent', 0x3a4a48, 10, 22, -163, 129, 4.0, 9, null,
    'The river runs backward for a moment. Something long and grey is coming up out of the Hudson.', 2,
    [['Serpent-Scale Greatcoat', 'chest', 'warden', 'bulwark'], ['River Pearl Pendant', 'neck', 'hexer', 'prophet'], ['Sloop Captain\'s Spyglass', 'trinket1', 'gunslinger', 'hawk'], ['Fang of the Tappan Zee', 'weapon', 'drifter', 'sidewinder'], ['Lighthouse Keeper\'s Lamp', 'weapon', 'lamplighter', 'preacher']]],
  ['grand_ecrevisse', 'bayou', 'Grandpère Écrevisse', 'crawfish', 0xa02a1a, 10, 7, -124, -69, 3.5, 9, null,
    'The mud of the Teche heaves. Grandpère Écrevisse has come up out of his chimney.', 2,
    [['Red Shell Breastplate', 'chest', 'warden', 'bulwark'], ['Pincer Gauntlets', 'hands', 'drifter', 'sidewinder'], ['Boil-Pot Charm', 'trinket1', 'hexer', 'prophet'], ['Mudbug Musket', 'weapon', 'gunslinger', 'rattler'], ['Swamp Lantern of the Écrevisse', 'weapon', 'lamplighter', 'preacher']]],
  ['old_thunder', 'prairie', 'Old Thunder, the Bull Bison', 'bison', 0x3a2416, 10, 10, 166, -205, 3.8, 10, null,
    'The prairie trembles from the south. Old Thunder is running.', 2,
    [['Thunder-Hide Robe', 'back', 'warden', 'buffalo'], ['Horn of Old Thunder', 'trinket1', 'hexer', 'prophet'], ['Hide Hunter\'s Sharps', 'weapon', 'gunslinger', 'rattler'], ['Wallow-Mud Boots', 'feet', 'drifter', 'sidewinder'], ['Prairie Fire Lantern', 'weapon', 'lamplighter', 'preacher']]],
  ['old_ironhorn', 'minnesota', 'Old Ironhorn, the Great Moose', 'moose', 0x2a1e16, 10, 11, -263, -205, 4.0, 10, null,
    'Pines snap like matches in the North Woods. Old Ironhorn is in rut.', 2,
    [['Ironhorn Antler Helm', 'head', 'warden', 'bulwark'], ['Moose-Hide Mittens', 'hands', 'lamplighter', 'preacher'], ['Bull Moose Bugle', 'trinket1', 'hexer', 'prophet'], ['Lumberjack\'s Long Gun', 'weapon', 'gunslinger', 'rattler'], ['Palmate Throwing Axes', 'weapon', 'drifter', 'hawk']]],
  ['ocmulgee_hog', 'georgia', 'The Ocmulgee Hog', 'boar', 0x221a14, 10, 6.5, 160, -232, 3.5, 10, null,
    'Every hound in Ogeechee Country starts howling at once. The Ocmulgee Hog is rooting up the bottoms.', 2,
    [['Tusk-Hilt Bowie', 'weapon', 'drifter', 'sidewinder'], ['Razorback Bristle Vest', 'chest', 'warden', 'bulwark'], ['Hog-Caller\'s Horn', 'trinket1', 'lamplighter', 'preacher'], ['Hog Hunter\'s Scattergun', 'weapon', 'gunslinger', 'rattler'], ['Acorn Fetish', 'neck', 'hexer', 'prophet']]],
  ['barrens_behemoth', 'pines', 'The Barrens Behemoth', 'bear', 0x141210, 15, 9, 277, -13, 4.0, 13, null,
    'The cedar water turns black. The Barrens Behemoth is awake in the Pine Barrens.', 2,
    [['Behemoth-Pelt Mantle', 'shoulders', 'warden', 'buffalo'], ['Cranberry-Bog Talisman', 'trinket1', 'hexer', 'prophet'], ['Furnace Man\'s Rifle', 'weapon', 'gunslinger', 'rattler'], ['Black Claw Knuckles', 'weapon', 'drifter', 'sidewinder'], ['Charcoal Burner\'s Lamp', 'weapon', 'lamplighter', 'preacher']]],
  ['old_mossback', 'okefenokee', 'Old Mossback, the Great Snapper', 'snapper', 0x34301e, 15, 7, 247, -222, 3.8, 13, null,
    'An island in the Okefenokee gets up and walks. It was never an island. Old Mossback is hungry.', 2,
    [['Mossback Shell Shield', 'offhand', 'warden', 'bulwark'], ['Beak-Bone Amulet', 'neck', 'hexer', 'prophet'], ['Snapper-Jaw Trap Gun', 'weapon', 'gunslinger', 'rattler'], ['Peat-Bog Waders', 'legs', 'drifter', 'sidewinder'], ['Swamp Fire Lantern', 'weapon', 'lamplighter', 'preacher']]],
  ['old_ephraim', 'redriver', 'Old Ephraim of the Pembina', 'grizzly', 0x8a6a48, 15, 9, -194, 192, 4.0, 13, null,
    'The métis drivers circle their carts. Old Ephraim has come down out of the Pembina Hills.', 2,
    [['Grizzly-Claw Necklace', 'neck', 'warden', 'buffalo'], ['Red River Coat', 'chest', 'gunslinger', 'rattler'], ['Pemmican Pouch', 'trinket1', 'lamplighter', 'preacher'], ['Pembina Skinning Knife', 'weapon', 'drifter', 'sidewinder'], ['Bear-Grease Fetish', 'trinket1', 'hexer', 'prophet']]],
  ['gar_king', 'atchafalaya', 'The Gar King of Bayou Chene', 'gar', 0x5a6050, 15, 9, 287, -32, 3.8, 13, null,
    'The whole Basin goes quiet. The Gar King is cruising the bayous.', 2,
    [['Gar-Scale Armor', 'chest', 'warden', 'bulwark'], ['Long-Snout Harpoon', 'weapon', 'drifter', 'hawk'], ['Bayou Chene Bell', 'trinket1', 'lamplighter', 'preacher'], ['Swamp Rat\'s Carbine', 'weapon', 'gunslinger', 'rattler'], ['Gar-Tooth Gris-Gris', 'neck', 'hexer', 'prophet']]],
  ['sewer_king', 'bowery', 'The Sewer King', 'gator', 0xf0ece0, 20, 12, -153, -260, 4.5, 20, null,
    'Every manhole on the Bowery rattles. The Sewer King has come up from the drains.', 3,
    [['White Hide Longcoat', 'chest', 'warden', 'bulwark'], ['Sewer King\'s Crown', 'head', 'hexer', 'prophet'], ['Drain-Pipe Shotgun', 'weapon', 'gunslinger', 'rattler'], ['Gator-Tooth Brass Knuckles', 'weapon', 'drifter', 'sidewinder'], ['Bull\'s-Eye Sewer Lamp', 'weapon', 'lamplighter', 'preacher']]],
  ['ghostcrab', 'seaislands', 'The Cumberland Ghost Crab', 'crab', 0xe8dcc0, 20, 7, -9, -299, 4.2, 20, null,
    'The surf on the Sea Islands runs white and rattles like bones. The Cumberland Ghost Crab is on the beach.', 3,
    [['Ghost Shell Pauldrons', 'shoulders', 'warden', 'bulwark'], ['Claw of the Tide', 'weapon', 'drifter', 'sidewinder'], ['Sand-Dollar Charm', 'trinket1', 'hexer', 'prophet'], ['Wrecker\'s Rifle', 'weapon', 'gunslinger', 'rattler'], ['Moon-Tide Lantern', 'weapon', 'lamplighter', 'preacher']]],
  ['iron_widow', 'boundary', 'The Iron Widow', 'spider', 0x2a2420, 20, 9, -186, 187, 4.2, 20, 'shadow',
    'Webs as thick as cable hang across the portages. The Iron Widow has come up from the deep shafts.', 3,
    [['Widow-Silk Shawl', 'back', 'hexer', 'prophet'], ['Hourglass Brooch', 'neck', 'lamplighter', 'preacher'], ['Cable-Silk Gloves', 'hands', 'drifter', 'sidewinder'], ['Shaft Boss\'s Rifle', 'weapon', 'gunslinger', 'rattler'], ['Iron-Leg Breastplate', 'chest', 'warden', 'bulwark']]],
  ['big_muddy', 'littleegypt', 'The Big Muddy Monster', 'grizzly', 0xb8b0a0, 20, 9, -60, 26, 4.2, 20, null,
    'A stink like river mud rolls over Little Egypt. The Big Muddy Monster is out of the bottoms.', 3,
    [['Muddy Pelt Cloak', 'back', 'warden', 'buffalo'], ['River-Bottom Fetish', 'trinket1', 'hexer', 'prophet'], ['Murphysboro Shotgun', 'weapon', 'gunslinger', 'rattler'], ['Mud-Caked Boots', 'feet', 'drifter', 'sidewinder'], ['Bottomland Lantern', 'weapon', 'lamplighter', 'preacher']]],
  ['catfish_king', 'delta', 'Old Whiskers, King of the Catfish', 'catfish', 0x3a4048, 20, 11, 278, 187, 4.5, 20, null,
    'A wave rolls up the levee with no wind behind it. Old Whiskers is feeding in the Delta.', 3,
    [['Whisker-Lash Whip', 'weapon', 'drifter', 'hawk'], ['Catfish-Skin Vest', 'chest', 'warden', 'bulwark'], ['Riverboat Gambler\'s Derringer', 'weapon', 'gunslinger', 'rattler'], ['Mudcat Bone Charm', 'trinket1', 'hexer', 'prophet'], ['Levee Watchman\'s Lamp', 'weapon', 'lamplighter', 'preacher']]],
];

const MOBS = {};
for (const [id, map, n, beast, col, lvl, len, aggro, x, z, r, cnt, speed, atk, school] of REGIONAL) {
  MOBS[id] = { n, kind: 'beast', lvl, model: 'wolf', beast, beastLen: len, col, speed, atk, social: 10, aggro, regional: 1 };
  if (school) MOBS[id].school = school;
}
for (const [id, map, n, beast, col, lvl, len, x, z, scale, hpMul, school, rise] of GIANTS) {
  MOBS[id] = { n, kind: 'beast', lvl: [lvl, lvl], model: 'wolf', beast, beastLen: len, col, elite: true, wboss: true, named: true, giant: true, scale, hpMul,
    speed: 1.0, atk: 2.5, social: 0, aggro: 20, rise };
  if (school) MOBS[id].school = school;
}
Object.assign(D.MOBS, MOBS);
for (const [id, map, n, beast, col, lvl, len, aggro, x, z, r, cnt] of REGIONAL) {
  W.SPAWNS.push([id, x, z, r, cnt, map]);
  const R = D.REGIONS && D.REGIONS[map]; if (R) (R.spawns = R.spawns || []).push([id, x, z, r, cnt]);
}
for (const [id, map, n, beast, col, lvl, len, x, z] of GIANTS) {
  W.SPAWNS.push([id, x, z, 6, 1, map]);
  const R = D.REGIONS && D.REGIONS[map]; if (R) (R.spawns = R.spawns || []).push([id, x, z, 6, 1]);
}
// named loot: one or two pieces each kill, a share for everyone who helped
for (const [id, map, n, beast, col, lvl, len, x, z, scale, hpMul, school, rise, q, items] of GIANTS) {
  D.NAMED[id] = { q, ilb: q >= 3 ? 4 : 2, drops: q >= 3 ? 2 : 1, items: items.map(([nm, s, cls, sfx]) => ({ n: nm, s, cls, q, sfx })) };
}
if (D.MEAT) for (const [id, map, n, beast, col, lvl] of REGIONAL) if (!D.MEAT[id]) D.MEAT[id] = lvl[0] >= 10 ? 'houndrib' : 'coymeat';
D.REGIONAL_MONSTERS = REGIONAL.map(r => r[0]);
D.GIANTS = GIANTS.map(g => g[0]);
D.GIANT_MAP = Object.fromEntries(GIANTS.map(g => [g[0], g[1]]));

// deeds: each giant, and all of them
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  for (const [id, map, n] of GIANTS) add(['giant_' + id, 3, 'Felled: ' + n.split(',')[0], 'Help bring down ' + n + ', a giant of ' + D.mapName(map) + '.', 10, 1, 'wboss:' + id]);
  add(['giant_all', 3, 'Giant Killer', 'Help bring down every giant in America: sixteen of them, from Old Bonepicker in the Reach to Old Whiskers in the Delta.', 50, GIANTS.length,
    ch => GIANTS.filter(g => ch.ach && ch.ach.c && ch.ach.c['wboss:' + g[0]]).length]);
}

if (isNode) module.exports = { REGIONAL, GIANTS };
})(typeof self !== 'undefined' ? self : this);
