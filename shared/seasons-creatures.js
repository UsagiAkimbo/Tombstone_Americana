// TOMBSTONE: AMERICANA - 0.72: season-only creatures. A few animals (and two of the old stories) that are only out at one
// time of year, each wearing a coat of its own on a Blender animal the world already has (js/beasts/), spread over the
// climates: winter-white lobos and ermine in the north and on the Comstock, sandhill cranes wintering in the Gulf
// marshes and at the Tombstone crane roosts; velvet-horned jackalopes in the spring desert and the Comstock hills, and spring peepers singing in the east and Gulf; lightning bugs
// over the summer swamps and meadows at dusk, horned lizards out in the summer heat, and a storm-dark snallygaster over
// the Pine Barrens; bull elk bugling in the northern autumn (they never start a fight), the squonk weeping in the autumn hemlocks
// and tarantulas walking the desert roads in autumn.
// The squonk (Pennsylvania lumber camps) and the snallygaster (the Pennsylvania and Maryland Dutch) are settlers' tall
// tales, not anyone's sacred figures. Everything takes its level from the region it lives in (lvl: 'region'); critters
// are level 1 and harmless like the older ones (shared/bestiary.js); no elite packs, and nothing elite on a starter map.
// shared/seasons.js (D.addSeasonCreature) adds them in season and takes them away after; docs/SEASONS.md is the contract.
(function (root) {
'use strict';
const isNode = typeof require === 'function' && typeof module !== 'undefined';
const S = isNode ? require('./sim.js') : root.WWS;
const { D } = S;
if (!D.addSeasonCreature) return;

// the same small, harmless numbers the older critters use (shared/bestiary.js)
const critter = (def) => Object.assign(def, { critter: 1, lvl: [1, 1], aggro: 0, social: 0, atk: 2.0, speed: 1.2, hpMul: 0.08, dmgMul: 0.05, noloot: true });
// Varmints draw with the 'wolf' model and name their Blender animal in beast, length nose to tail in beastLen (like
// shared/fauna.js); the lightning bugs are small will-o'-wisp lights (js/folk-gfx.js).
const CREATURES = [
  // ---------------- winter ----------------
  { id: 'sn_lobo', n: 'Snowcoat Lobo', season: 'winter', maps: ['redriver', 'boundary', 'comstock'],
    kind: 'beast', model: 'wolf', beast: 'wolf', beastLen: 1.9, col: 0xd8d8d2, lvl: 'region', count: 5,
    scale: 1.0, speed: 1.18, atk: 2.1, social: 10, aggro: 12,
    d: 'Gray wolves gone white with the snow, running together when the deep cold drives the game down out of the hills.' },
  critter({ id: 'c_sn_ermine', n: 'Winter Ermine', season: 'winter', maps: ['minnesota', 'redriver', 'boundary', 'lakeshore'],
    kind: 'beast', model: 'wolf', beast: 'wolverine', beastLen: 0.45, col: 0xf2f0ea, count: 5,
    d: 'A weasel in its winter white, all but the black tip of its tail, popping up out of the drifts to see who passed.' }),
  { id: 'sn_crane', n: 'Wintering Sandhill Crane', season: 'winter', maps: ['bayou', 'atchafalaya', 'okefenokee', 'altamaha', 'tombstone'],   // Tombstone: the Sulphur Springs Valley crane roosts
    kind: 'beast', model: 'wolf', beast: 'heron', beastLen: 1.8, col: 0x8e8c88, lvl: 'region', count: 5,
    scale: 1.0, speed: 1.15, atk: 1.9, social: 10, aggro: 0,
    d: 'Tall gray cranes come down from the north for the mild winter, to the Gulf marshes and the valleys around Tombstone, rattling their calls across the water at dawn.' },

  // ---------------- spring ----------------
  { id: 'sn_jackalope', n: 'Velvet-Horn Jackalope', season: 'spring', maps: ['zone', 'phoenix', 'tombstone', 'comstock'],
    kind: 'beast', model: 'wolf', beast: 'jackalope', beastLen: 0.9, col: 0xb49a74, lvl: 'region', count: 6,
    scale: 1.0, speed: 1.35, atk: 1.9, social: 10, aggro: 0,
    d: 'Come spring the jackalopes grow their horns anew in soft velvet and chase each other through the wildflowers.' },
  critter({ id: 'c_sn_peeper', n: 'Spring Peeper', season: 'spring', maps: ['hudson', 'pines', 'gettysburg', 'wilderness', 'littleegypt', 'georgia', 'bayou', 'okefenokee'],
    kind: 'beast', model: 'wolf', beast: 'bloattoad', beastLen: 0.3, col: 0x9a7a4a, count: 5,
    d: 'A frog no bigger than a thumbnail, with a cross on its back, that sings the whole pond awake on the first warm nights.' }),

  // ---------------- summer ----------------
  critter({ id: 'c_sn_lightningbug', n: 'Lightning Bug Swarm', season: 'summer', night: 1,
    maps: ['bayou', 'atchafalaya', 'okefenokee', 'georgia', 'hudson', 'pines', 'littleegypt', 'gettysburg', 'wilderness', 'prairie'],
    kind: 'beast', model: 'wisp', col: 0xd8f060, glow: 0xe8ff70, scale: 0.3, count: 6,
    d: 'A drift of lightning bugs winking over the grass on a warm summer evening. Children chase them with jars.' }),
  { id: 'sn_hornedlizard', n: 'Heat-Shimmer Horned Lizard', season: 'summer', maps: ['phoenix', 'tombstone', 'deathvalley', 'basin'],
    kind: 'beast', model: 'wolf', beast: 'hornedtoad', beastLen: 0.65, col: 0xc8a070, lvl: 'region', count: 4,
    scale: 1.0, speed: 1.05, atk: 2.0, social: 0, aggro: 0,
    d: 'A horned lizard fat on summer ants, so still in the shimmering heat that riders step right over it, and it puffs up cross when they do.' },
  { id: 'sn_snallygaster', n: 'The Thunderhead Snallygaster', season: 'summer', maps: ['pines'],
    kind: 'beast', model: 'wolf', beast: 'snallygaster', beastLen: 7.0, col: 0x3a4658, lvl: [14, 14], count: 1,
    rare: 1, elite: 1, scale: 1.0, speed: 1.15, atk: 2.4, social: 0, aggro: 12, hpMul: 1, dmgMul: 1,
    d: 'The Dutch farmers say the biggest snallygaster rides in on the summer thunderheads, slate-dark and screeching with the storm.' },

  // ---------------- autumn ----------------
  { id: 'sn_elk', n: 'Bugling Bull Elk', season: 'autumn', maps: ['minnesota', 'redriver', 'boundary'],
    kind: 'beast', model: 'wolf', beast: 'elk', beastLen: 3.4, col: 0x8a6a44, lvl: 'region', count: 4,
    scale: 1.05, speed: 1.15, atk: 2.2, social: 6, aggro: 0,   // never starts a fight (it lives on the Minnesota starter map); hit one and the bulls near it join in
    d: 'A bull elk in the autumn rut, bugling across the frosty meadows. Leave him be and he leaves you be, but strike one and the other bulls come running.' },
  critter({ id: 'c_sn_squonk', n: 'Weeping Squonk', season: 'autumn', maps: ['gettysburg', 'pines'],
    kind: 'beast', model: 'wolf', beast: 'squonk', beastLen: 0.9, col: 0x9a6a48, count: 4,
    d: 'The lumbermen\'s sorriest critter, crying under the hemlocks as the leaves fall. Corner one and it melts away into a puddle of tears.' }),
  // the desert's autumn: male tarantulas walk the roads looking for mates (Sonoran and Mojave, the Tonto country too)
  critter({ id: 'c_sn_tarantula', n: 'Wandering Tarantula', season: 'autumn', maps: ['zone', 'phoenix', 'tombstone', 'deathvalley', 'basin'],
    kind: 'beast', model: 'wolf', beast: 'spider', beastLen: 0.35, col: 0x4a3426, count: 4,
    d: 'A big, hairy, gentle spider out walking the wagon roads on an autumn afternoon, looking for a sweetheart. It means no harm. Let it cross.' }),
];

for (const c of CREATURES) D.addSeasonCreature(c);
// the lobos give wolf meat like the other lobos (D.meatFor finds the rest by kind and level)
if (D.MEAT && !D.MEAT.sn_lobo) D.MEAT.sn_lobo = D.MEAT.wolf || 'lobomeat';

D.SEASON_CREATURE_IDS = CREATURES.map(c => c.id);
if (isNode) module.exports = { CREATURES };
})(typeof window !== 'undefined' ? window : globalThis);
