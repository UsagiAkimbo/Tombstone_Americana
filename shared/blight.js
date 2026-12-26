// SUNDOWN REACH - 0.54: the blight. Since the Black Noon the Manitou have been loose in the land, and where fear and
// old wrongs pile up they get into the animals. A corrupted animal keeps its shape but not its colour: its coat goes
// ashen, veins of spirit-light crawl through it, its eyes burn (js/beasts.js draws all of that in one material). It is
// tougher and meaner than its kind, and it no longer runs.
//
// Each region's corruption looks and is named the way the people who settled there would see it, because the Black
// Noon gave their own superstitions teeth (see docs/WORLD_PLAN.md, section 6, for the sources): the Dutch Hudson calls
// a corrupted deer spook-ridden and its light is cold moonlight; the Pennsylvania Dutch of the Pines say hexed, under a
// sulphur glow; the Cajuns of the Teche see the blue-green fifolet in a blighted gator's eyes; the Gullah of the Sea
// Islands say hag-ridden; Appalachian Little Egypt says witch-ridden; the Delta says crossroads-cursed, and so on.
// Every region has one blighted ground where a pack of its corrupted animals runs, and every one of the game's
// animals has a corrupted kind somewhere (the dungeons' corrupted elites, 0.56, fill in the rest).
(function (root) {
'use strict';
const isNode = typeof require === 'function' && typeof module !== 'undefined';
const S = isNode ? require('./sim.js') : root.WWS;
const { D, W } = S;

// the corruption's colour in each region and dungeon (js/beasts.js lights the veins, edges and eyes with it)
const COLOR = {
  zone: 0xff7a2a,        // the Reach: devil's fire, the colour of the prospectors' camp tales
  phoenix: 0xffb030,     // El Norte: marigold and votive-candle gold
  hudson: 0xb8d8ff,      // the Dutch Hudson: cold moonlight on Sleepy Hollow
  nyc: 0xffe060, bowery: 0xffe060,   // New York: sick gaslight yellow
  pines: 0xc8ff40,       // the Pine Barrens: sulphur and bog-iron green
  bayou: 0x40ffd0, atchafalaya: 0x30e8ff, nola: 0x40ffd0,   // Acadiana: the fifolet's blue-green
  prairie: 0xff4020, chicago: 0xff4020,   // Illinois: prairie fire and the Great Fire's red
  lakeshore: 0x40c0ff,   // Lake Michigan: drowned-sailor teal
  minnesota: 0x60ffa0, minneapolis: 0x60ffa0,   // the Scandinavian north: northern lights
  redriver: 0xb070ff,    // the Red River: aurora violet over the Métis carts
  boundary: 0x80e0ff,    // the Boundary Waters: ice under the portages
  georgia: 0xff2848, savannah: 0xff2848,   // Ogeechee country: haint-red, the reason porches are painted blue
  okefenokee: 0x90ff30,  // the Okefenokee: swamp-gas jack-ma-lantern green
  seaislands: 0x6a5cff,  // the Sea Islands: a boo hag's indigo, the colour haint blue wards against
  littleegypt: 0xff3a9a, // Appalachian Little Egypt: witch-fire
  delta: 0x4060ff,       // the Delta: crossroads blue at midnight
  tombstone: 0xff3018,   // Tombstone: the red of the hourglass on the dark noon
  comstock: 0xe0b040,    // the Comstock: the gilt of the Hourglass
  altamaha: 0x8a3ab0,    // the Altamaha: the coven's violet
  deathvalley: 0xd01818, // Death Valley: the Widow's own red
  octagon: 0xffe060, calaboose: 0x40ffd0, killingfloor: 0xff4020, amill: 0x60ffa0, pulaski: 0xff2848,
  deep: 0xff7a2a, works: 0xff7a2a, echodeep: 0xff7a2a,
};
// what the region's people call a corrupted animal
const WORD = {
  zone: 'Devil-Fired', phoenix: 'Evil-Eyed', hudson: 'Spook-Ridden', pines: 'Hexed', bayou: 'Fifolet-Lit', atchafalaya: 'Fifolet-Lit',
  prairie: 'Fire-Scarred', lakeshore: 'Drowned', minnesota: 'Troll-Touched', redriver: 'Loup-Ridden', boundary: 'Windbitten', georgia: 'Haint-Ridden',
  okefenokee: 'Jack-Lit', seaislands: 'Hag-Ridden', bowery: 'Gaslit', littleegypt: 'Witch-Ridden', delta: 'Crossroads-Cursed', tombstone: 'Noon-Struck', comstock: 'Kiss-Drunk', altamaha: 'Coven-Bound', deathvalley: 'Widow-Bitten',
};
// each species: [its name in the blight, length nose to tail (or wingspan) in game units at scale 1]
const SPECIES = {
  wolf: ['Wolf', 2.2], coyote: ['Coyote', 1.45], bear: ['Black Bear', 2.5], grizzly: ['Grizzly', 3.0], cat: ['Mountain Lion', 2.3], tiger: ['Tammany Tiger', 3.3],
  bobcat: ['Lynx', 1.25], boar: ['Hog', 1.55], javelina: ['Javelina', 1.15], deer: ['Whitetail', 2.3], moose: ['Moose', 3.9], bison: ['Bison', 3.4],
  rat: ['Sewer Rat', 1.05], coon: ['Raccoon', 1.1], badger: ['Badger', 1.05], gopher: ['Gopher', 0.65], gator: ['Gator', 4.2], hodag: ['Hodag', 3.6],
  gila: ['Gila Monster', 1.1], snapper: ['Snapper', 1.5], jackalope: ['Jackalope', 0.9], splintercat: ['Splintercat', 2.4], gumberoo: ['Gumberoo', 2.5],
  bloattoad: ['Bloat Toad', 1.4], spider: ['Mine Spider', 2.2], tick: ['Wood Tick', 1.3], crab: ['Marsh Crab', 1.6], crawfish: ['Crawfish', 1.4],
  scorpion: ['Scorpion', 1.6], vulture: ['Buzzard', 2.7], crow: ['Crow', 1.4], pelican: ['Pelican', 3.0], devil: ['Leeds Devil', 2.2], serpent: ['Lake Serpent', 9.0],
  gar: ['Gar', 2.6], catfish: ['Catfish', 2.4], gravebat: ['Grave Bat', 2.2], snallygaster: ['Snallygaster', 5.5], lechuza: ['Lechuza', 2.4],
  hoopsnake: ['Hoop Snake', 2.8], dustmaw: ['Dust Maw', 8.5],
  // 0.57: the families added for the bestiary
  fox: ['Fox', 1.1], elk: ['Elk', 3.2], longhorn: ['Longhorn', 3.0], pronghorn: ['Pronghorn', 1.6], bighorn: ['Bighorn', 1.8], mustang: ['Mustang', 2.9],
  skunk: ['Polecat', 0.8], porcupine: ['Porcupine', 0.95], armadillo: ['Armadillo', 0.8], beaver: ['Beaver', 1.1], opossum: ['Possum', 0.85], wolverine: ['Wolverine', 1.2],
  hornedtoad: ['Horned Toad', 0.7], hellbender: ['Hellbender', 1.6], rattlesnake: ['Rattler', 2.2], cottonmouth: ['Cottonmouth', 2.1], eagle: ['Eagle', 2.3],
  heron: ['Heron', 1.9], beetle: ['Beetle', 1.6], teakettler: ['Teakettler', 0.8], squonk: ['Squonk', 0.95],
};
// [map, the blighted ground's name, x, z, radius, species (count each), what the locals say about it]
const SITES = [
  ['zone', 'Hellfire Wash', 131, -121, 22, [['coyote', 3], ['scorpion', 3], ['jackalope', 3], ['dustmaw', 1], ['longhorn', 2], ['mustang', 2], ['rattlesnake', 2], ['armadillo', 2]],
    'The prospectors say the wash burns at night with no fire in it, and the coyotes there will not die right.'],
  ['phoenix', 'Mal de Ojo Arroyo', -91, 125, 22, [['javelina', 3], ['gila', 2], ['lechuza', 2], ['cat', 2], ['bighorn', 2], ['pronghorn', 2], ['hornedtoad', 2]],
    'The abuelas hang eye charms on the children and will not let them near the arroyo. Something there has the evil eye.'],
  ['hudson', 'Spook Hollow', 143, -85, 22, [['deer', 4], ['bear', 2], ['crow', 3], ['fox', 2], ['porcupine', 2], ['eagle', 1]],
    'The old Dutch farmers call it a spook place. Since the Black Noon the deer there look back at you.'],
  ['pines', 'Hexenbruch', 29, -1, 22, [['tick', 3], ['devil', 2], ['snallygaster', 1], ['heron', 2], ['squonk', 2]],
    'The Pennsylvania Dutch put hex signs on every barn this side of the bog. They say the Barrens are hexed, and the ticks big as fists.'],
  ['bayou', 'Fifolet Coulee', 101, -1, 22, [['gator', 2], ['boar', 3], ['crawfish', 3], ['cottonmouth', 2], ['opossum', 2]],
    'The traiteurs say do not follow the fifolet lights into the coulee. What comes back out is not the animal it was.'],
  ['atchafalaya', 'Feu Follet Swamp', -109, -1, 22, [['snapper', 2], ['gar', 3], ['bloattoad', 3]],
    'The fishermen paddle the long way round. The lights over this swamp lure, and the toads have grown fat on what they lured.'],
  ['prairie', 'The Burnt Sections', -133, -67, 22, [['bison', 2], ['badger', 3], ['gopher', 4], ['skunk', 2]],
    'A prairie fire went through on the day of the Black Noon and never quite went out. The bison that came back are scarred and burning.'],
  ['lakeshore', 'Drowned Men\'s Woods', 77, 83, 22, [['bobcat', 3], ['catfish', 2], ['serpent', 1]],
    'Every sailor the lake took walks these woods at night, the Yankee captains say, and the lynx follow them.'],
  ['minnesota', 'Troll Wood', 29, -13, 22, [['wolf', 4], ['splintercat', 2], ['hodag', 1], ['elk', 2], ['beaver', 2], ['teakettler', 2]],
    'The Norwegians in Stearns County call it the Troll Wood and keep their cattle in at dusk. The loggers just call it bad timber.'],
  ['redriver', 'Loup-Garou Coulee', -19, -13, 22, [['grizzly', 2], ['gumberoo', 2], ['moose', 2]],
    'The Métis cart men will not camp at the coulee in Lent. They say the rougarou runs there, and the bears with it.'],
  ['boundary', 'Windbitten Portage', 29, 5, 22, [['wolf', 3], ['moose', 2], ['spider', 3], ['wolverine', 2]],
    'The voyageurs sing louder crossing this portage. The wind here bites like teeth, and so does everything that lives in it.'],
  ['georgia', 'Haint Bottom', -49, 17, 22, [['vulture', 3], ['hoopsnake', 3], ['coon', 3]],
    'Every porch within sight of the bottom is painted haint blue. The haints still get into the animals.'],
  ['okefenokee', 'Jack-Ma-Lantern Prairie', 95, -97, 22, [['bloattoad', 3], ['gator', 2], ['snapper', 2]],
    'The swampers say never follow the jack-ma-lanterns. They lead out onto the prairie, and the prairie eats.'],
  ['seaislands', 'Boo Hag Hammock', -127, 101, 22, [['crab', 4], ['pelican', 2], ['boar', 2]],
    'On the islands they sleep with a broom across the door so the boo hags will stop to count the straws. The hags ride the animals here instead.'],
  ['bowery', 'The Gaslit Vaults', 89, -1, 22, [['rat', 5], ['tiger', 1], ['gator', 2], ['beetle', 2]],
    'Down here the gas lamps burn green and the rats that breed under them come up the size of dogs.'],
  ['littleegypt', 'Witch Hollow', -7, -19, 22, [['gravebat', 3], ['hoopsnake', 3], ['bear', 2], ['hellbender', 2]],
    'The granny women of the hills say a witch rides the hollow. Walk it at night and you will find the bats and the snakes already ridden.'],
  ['delta', 'The Crossroads Bottoms', -43, -31, 22, [['catfish', 2], ['gar', 3], ['gravebat', 3]],
    'Where the levee road crosses the bayou road, a man can make a bargain at midnight. The animals in the bottoms made theirs.'],
  ['tombstone', 'The Dark Noon Wash', 0, 200, 22, [['scorpion', 3], ['javelina', 3], ['vulture', 2], ['rattlesnake', 2]],
    'The wash was in full sun when the noon went black. The animals in it never came back out of that hour, and their eyes are red with it.'],
  ['comstock', 'The Bonanza Sink', 150, 60, 22, [['coyote', 3], ['badger', 2], ['rattlesnake', 3], ['mustang', 2]],
    'The Silk Society pours the spoiled Kiss out in this hollow below the canyon. The animals that drink there come out gilt-eyed and laughing.'],
  ['altamaha', 'The Black Trunk', 170, 160, 20, [['gator', 3], ['boar', 3], ['cottonmouth', 3], ['heron', 2]],
    'The coven opens one rice trunk on the south island to let the black water out of Belle Noire. The animals that drink below it come out violet-eyed and obedient.'],
  ['deathvalley', 'The Devil\'s Cornfield Nest', -40, 30, 22, [['coyote', 3], ['scorpion', 3], ['rattlesnake', 3], ['vulture', 2]],
    'The Widow\'s spiders lay their sacs in the arrowweed and the venom seeps into the sand around it. The animals that den there come out red-eyed and hungry for riders.'],
];
const IN = {}; for (const k in D.REGIONS || {}) IN[k] = D.REGIONS[k].lvl;
IN.zone = IN.zone || [1, 10];
const MOBS = {}, BY_SPECIES = {}, BY_MAP = {};
for (const [map, site, x, z, r, list] of SITES) {
  const [lo, hi] = IN[map] || [1, 10], lvl = [Math.max(lo, hi - 3), Math.max(lo, hi - 1)];
  BY_MAP[map] = [];
  for (const [sp, cnt] of list) {
    const id = 'bl_' + map + '_' + sp, [nm, len] = SPECIES[sp];
    const big = len >= 5;
    MOBS[id] = { n: WORD[map] + ' ' + nm, kind: 'beast', lvl, model: 'wolf', beast: sp, beastLen: len, col: 0x6a6060, corrupt: 1, ccol: COLOR[map],
      hpMul: big ? 2.2 : 1.2, dmgMul: big ? 1.4 : 1.15, speed: sp === 'dustmaw' || sp === 'serpent' ? 0.9 : 1.12, atk: 2.0, social: 14, aggro: 15, blight: map,
      sink: sp === 'dustmaw' ? 0.9 : undefined };
    BY_MAP[map].push(id); (BY_SPECIES[sp] = BY_SPECIES[sp] || []).push(id);
    W.SPAWNS.push([id, x, z, r, cnt, map]);
    const R = D.REGIONS && D.REGIONS[map]; if (R) (R.spawns = R.spawns || []).push([id, x, z, r, cnt]);
  }
}
Object.assign(D.MOBS, MOBS);
if (D.MEAT) for (const id in MOBS) if (!D.MEAT[id]) D.MEAT[id] = MOBS[id].lvl[0] >= 10 ? 'houndrib' : 'coymeat';
D.BLIGHT_COLOR = COLOR; D.BLIGHT_WORD = WORD; D.BLIGHT_SPECIES = SPECIES;
D.BLIGHT_SITES = SITES.map(([map, n, x, z, r, list, lore]) => ({ map, n, x, z, r, lore, mobs: BY_MAP[map] }));
D.CORRUPTED = MOBS; D.CORRUPTED_BY_SPECIES = BY_SPECIES;
D.isCorrupt = (ty) => !!(D.MOBS[ty] && D.MOBS[ty].corrupt);
// 0.54: a corrupted copy of any creature (the dungeons' corrupted elites use this)
D.corruptOf = (id, base, opts) => {
  const b = D.MOBS[base]; if (!b) return null;
  const m = Object.assign({}, b, opts || {}); m.corrupt = 1; m.ccol = (opts && opts.ccol) != null ? opts.ccol : 0x7cff9a;
  delete m.named; delete m.rare; delete m.wboss; D.MOBS[id] = m; return m;
};
// the names the maps show for the blighted grounds
if (W.LABELS) for (const s of D.BLIGHT_SITES) { const L = W.LABELS[s.map]; if (Array.isArray(L)) L.push([s.n, s.x, s.z]); }

// deeds
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  const ids = Object.keys(MOBS), kills = (ch, id) => (ch.ach && ch.ach.c && ch.ach.c['kill:' + id]) || 0;
  add(['blight_100', 3, 'Cleansing Fire', 'Put down 100 corrupted animals.', 15, 100, ch => ids.reduce((t, id) => t + kills(ch, id), 0)]);
  add(['blight_all', 3, 'Blight Walker', 'Put down a corrupted animal on every blighted ground in America, from Hellfire Wash in the Reach to the Crossroads Bottoms in the Delta.', 30, SITES.length,
    ch => SITES.filter(s => BY_MAP[s[0]].some(id => kills(ch, id))).length]);
}

if (isNode) module.exports = { COLOR, WORD, SITES, SPECIES };
})(typeof self !== 'undefined' ? self : this);
