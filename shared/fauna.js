// SUNDOWN REACH - 0.51: regional wildlife. Every homeland, second and third zone gets the animals that really lived
// there in the 1870s (and the Reach its desert mule deer and lions), drawn with the Blender beasts (js/beasts.js): whitetail and black bear in the Catskills and the
// Pine Barrens, mule deer and mountain lions round Phoenix, wild hogs and swamp deer on the Teche, bison on the Illinois
// prairie and the Red River, moose and lynx in the North Woods, Louisiana black bears in the Atchafalaya and the Delta,
// the small deer of the Sea Islands, raccoons in the Okefenokee. Same species, regional coats: each herd has its own
// colour and size, so a Catskill bear and a Shawnee Hills bear, or a Piedmont whitetail and a Sea Island deer, read
// differently. Deer, bison and most moose graze and only fight back; bears, cats, hogs and lynx will come for a rider.
(function (root) {
'use strict';
const isNode = typeof require === 'function' && typeof module !== 'undefined';
const S = isNode ? require('./sim.js') : root.WWS;
const { D, W } = S;

// [id, map, name, species, colour, level range, scale, aggro (0 = only fights back), x, z, radius, count, speed, attack]
const FAUNA = [
  ['reach_muledeer', 'zone', 'Desert Mule Deer', 'deer', 0x9a8a72, [2, 3], 0.95, 0, -131, 238, 30, 7, 1.2, 1.6],
  ['reach_lion', 'zone', 'Reach Mountain Lion', 'cat', 0xb89060, [6, 7], 1.0, 11, -208, -102, 26, 6, 1.18, 2.0],
  ['mtnlion', 'phoenix', 'Desert Mountain Lion', 'cat', 0xb08a5a, [10, 11], 1.0, 12, 263, 249, 28, 6, 1.18, 2.2],
  ['muledeer', 'phoenix', 'Mule Deer', 'deer', 0x8a7a66, [9, 10], 1.0, 0, 289, -70, 30, 6, 1.2, 1.9],
  ['hv_whitetail', 'hudson', 'Whitetail Deer', 'deer', 0x8a6440, [2, 3], 0.95, 0, 100, -215, 30, 8, 1.2, 1.6],
  ['hv_blackbear', 'hudson', 'Catskill Black Bear', 'bear', 0x1e1a16, [6, 7], 1.0, 10, -201, 37, 28, 6, 1.0, 2.1],
  ['bayou_deer', 'bayou', 'Swamp Deer', 'deer', 0x6a4a30, [2, 3], 0.88, 0, 197, 228, 26, 6, 1.2, 1.6],
  ['bayou_boar', 'bayou', 'Teche Wild Hog', 'boar', 0x2e241c, [4, 5], 1.0, 9, 158, 132, 28, 8, 1.1, 1.9],
  ['prairie_bison', 'prairie', 'Prairie Bison', 'bison', 0x4a3020, [4, 6], 1.0, 0, 9, -184, 34, 8, 1.0, 2.0],
  ['prairie_badger', 'prairie', 'Prairie Badger', 'badger', 0x7a6e5a, [2, 3], 1.0, 7, -67, 227, 24, 6, 1.0, 1.7],
  ['mn_moose', 'minnesota', 'Bull Moose', 'moose', 0x3a2a1e, [6, 8], 1.0, 6, -215, 207, 30, 5, 1.05, 2.2],
  ['mn_lynx', 'minnesota', 'Canada Lynx', 'bobcat', 0x9a9488, [4, 5], 1.08, 10, -132, -226, 26, 6, 1.18, 1.8],
  ['ga_whitetail', 'georgia', 'Piedmont Whitetail', 'deer', 0x8a6040, [3, 4], 0.95, 0, -222, -248, 28, 7, 1.2, 1.7],
  ['pb_whitetail', 'pines', 'Barrens Whitetail', 'deer', 0x7a5a3a, [10, 11], 0.95, 0, -69, 90, 28, 7, 1.2, 2.0],
  ['pb_blackbear', 'pines', 'Pine Barrens Black Bear', 'bear', 0x1a1714, [12, 13], 1.0, 11, -245, 15, 28, 6, 1.0, 2.3],
  ['oke_boar', 'okefenokee', 'Okefenokee Razorback', 'boar', 0x241c16, [10, 11], 1.05, 10, -118, 18, 28, 8, 1.12, 2.1],
  ['oke_coon', 'okefenokee', 'Swamp Raccoon', 'coon', 0x5a544c, [10, 11], 1.0, 6, -63, -115, 24, 6, 1.1, 1.9],
  ['rr_bison', 'redriver', 'Red River Bison', 'bison', 0x5a3a22, [11, 13], 1.05, 0, -234, 273, 36, 10, 1.0, 2.3],
  ['rr_grizzly', 'redriver', 'Plains Grizzly', 'grizzly', 0x8a6a48, [13, 14], 1.0, 13, -283, 155, 28, 6, 1.0, 2.5],
  ['ls_whitetail', 'lakeshore', 'Dune Whitetail', 'deer', 0x8a6a48, [10, 11], 0.95, 0, -30, -89, 28, 7, 1.2, 2.0],
  ['ls_lynx', 'lakeshore', 'Shore Lynx', 'bobcat', 0x8a8478, [12, 13], 1.08, 11, -226, 98, 26, 6, 1.18, 2.2],
  ['ab_bear', 'atchafalaya', 'Louisiana Black Bear', 'bear', 0x1c1814, [12, 13], 1.0, 11, -19, 25, 28, 6, 1.0, 2.3],
  ['ab_deer', 'atchafalaya', 'Basin Whitetail', 'deer', 0x6a5034, [10, 11], 0.92, 0, 3, 162, 26, 6, 1.2, 2.0],
  ['si_deer', 'seaislands', 'Sea Island Deer', 'deer', 0x7a6048, [15, 16], 0.82, 0, 94, -156, 26, 7, 1.2, 2.2],
  ['si_coon', 'seaislands', 'Marsh Raccoon', 'coon', 0x6a645a, [15, 16], 1.0, 7, -282, -19, 24, 6, 1.1, 2.2],
  ['bd_moose', 'boundary', 'Border Lakes Moose', 'moose', 0x2e2218, [16, 18], 1.05, 6, -271, 53, 30, 8, 1.05, 2.6],
  ['bd_lynx', 'boundary', 'Boundary Lynx', 'bobcat', 0xa8a298, [15, 16], 1.1, 11, 190, 274, 26, 7, 1.18, 2.3],
  ['bd_bear', 'boundary', 'North Woods Black Bear', 'bear', 0x161412, [17, 18], 1.05, 12, -240, 133, 28, 6, 1.0, 2.6],
  ['le_bear', 'littleegypt', 'Shawnee Hills Black Bear', 'bear', 0x2a221a, [16, 17], 1.0, 12, 113, -5, 28, 6, 1.0, 2.5],
  ['le_bobcat', 'littleegypt', 'Cache Bobcat', 'bobcat', 0x9a7a54, [15, 16], 1.0, 10, 30, -231, 26, 7, 1.18, 2.2],
  ['dr_bear', 'delta', 'Delta Black Bear', 'bear', 0x221c16, [17, 18], 1.0, 12, -207, -25, 28, 6, 1.0, 2.6],
  ['dr_boar', 'delta', 'Levee Hog', 'boar', 0x3a2e24, [15, 16], 1.0, 10, 108, -192, 26, 7, 1.1, 2.3],
  // 0.68 the Comstock
  ['cs_mustang', 'comstock', 'Virginia Range Mustang', 'mustang', 0x6a4a30, [30, 31], 1.0, 0, 260, -60, 28, 7, 1.3, 2.0],
  ['cs_muledeer', 'comstock', 'Washoe Mule Deer', 'deer', 0x8a7a66, [31, 32], 1.0, 0, 140, -120, 26, 6, 1.2, 2.0],
  ['cs_coyote', 'comstock', 'Great Basin Coyote', 'coyote', 0xa08a68, [31, 32], 1.0, 11, 40, -260, 26, 7, 1.15, 2.3],
  ['cs_lion', 'comstock', 'Sierra Mountain Lion', 'cat', 0xa88458, [36, 37], 1.05, 13, -250, -250, 24, 5, 1.2, 2.6],
  // 0.69 the Altamaha
  ['ar_whitetail', 'altamaha', 'Altamaha Swamp Whitetail', 'deer', 0x7a5a3a, [40, 41], 0.92, 0, -120, -210, 28, 7, 1.2, 2.4],
  ['ar_hog', 'altamaha', 'Rice Island Hog', 'boar', 0x2e241c, [42, 43], 1.05, 10, 20, 168, 14, 6, 1.1, 2.7],
  ['ar_bobcat', 'altamaha', 'Pine Flatwoods Bobcat', 'bobcat', 0x8a7050, [43, 44], 1.0, 11, 40, -210, 26, 6, 1.18, 2.7],
  ['ar_bear', 'altamaha', 'Altamaha Black Bear', 'bear', 0x30261a, [45, 46], 1.05, 12, -230, -160, 28, 6, 1.0, 2.9],
  // 0.70 Death Valley
  ['dv_coyote', 'deathvalley', 'Mojave Coyote', 'coyote', 0xb09a74, [50, 51], 1.0, 11, -150, -40, 26, 7, 1.15, 2.4],
  ['dv_burro', 'deathvalley', 'Feral Prospector\'s Burro', 'mustang', 0x8a7a6a, [51, 52], 0.82, 0, 40, -150, 26, 6, 1.1, 2.4],
  ['dv_bighorn', 'deathvalley', 'Nelson\'s Bighorn', 'bighorn', 0x9a8264, [53, 54], 1.0, 11, -250, -60, 24, 6, 1.2, 2.6],
  ['dv_lion', 'deathvalley', 'Panamint Mountain Lion', 'cat', 0xb08c60, [56, 57], 1.05, 13, -240, 210, 24, 5, 1.2, 2.8],
  // 0.67 Tombstone
  ['tb_javelina', 'tombstone', 'Collared Javelina', 'javelina', 0x4a4038, [21, 22], 1.0, 10, 120, -60, 26, 7, 1.1, 2.2],
  ['tb_muledeer', 'tombstone', 'Dragoon Mule Deer', 'deer', 0x8a7a66, [22, 23], 1.0, 0, 250, -80, 28, 6, 1.2, 1.9],
  ['tb_lion', 'tombstone', 'Dragoon Mountain Lion', 'cat', 0xb08a5a, [25, 26], 1.0, 12, 260, -250, 24, 5, 1.18, 2.4],
  ['tb_bear', 'tombstone', 'Huachuca Cinnamon Bear', 'bear', 0x6a4428, [27, 28], 1.0, 12, 200, 260, 24, 4, 1.0, 2.6],
];
// how long each species is at scale 1 (nose to tail tip, game units; people stand 2.2)
const LEN = { deer: 2.3, bear: 2.5, grizzly: 3.0, cat: 2.3, bobcat: 1.2, boar: 1.5, bison: 3.4, moose: 3.9, coon: 1.1, badger: 1.0 };
const MOBS = {};
for (const [id, map, n, beast, col, lvl, scale, aggro, x, z, r, cnt, speed, atk] of FAUNA) {
  MOBS[id] = { n, kind: 'beast', lvl, model: 'wolf', beast, beastLen: LEN[beast] * scale, col, scale, speed, atk, social: beast === 'bison' || beast === 'deer' ? 14 : 10, aggro, fauna: 1 };
}
Object.assign(D.MOBS, MOBS);
for (const [id, map, n, beast, col, lvl, scale, aggro, x, z, r, cnt] of FAUNA) {
  W.SPAWNS.push([id, x, z, r, cnt, map]);
  const R = D.REGIONS && D.REGIONS[map]; if (R) (R.spawns = R.spawns || []).push([id, x, z, r, cnt]);
}
D.FAUNA = FAUNA.map(f => f[0]);
// what the hunters bring home
if (D.MEAT) for (const [id, map, n, beast, col, lvl] of FAUNA) if (!D.MEAT[id]) D.MEAT[id] = lvl[0] >= 10 ? 'houndrib' : 'coymeat';

if (isNode) module.exports = { FAUNA, MOBS };
})(typeof self !== 'undefined' ? self : this);
