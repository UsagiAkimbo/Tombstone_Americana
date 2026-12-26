// SUNDOWN REACH - 0.58: the frontier's trades, region by region. Until now every region handed out the Reach's desert
// set (Desert Sage, Ghostbloom, Coldvein Copper, Silverstreak) and every beast skinned to the same hide. Now:
// - Every region has its own ore, herbs and cloth, named for what was really dug, picked and woven there and for the
//   people who settled it: Globe copper and Silver King ore around Phoenix, Highlands magnetite and Catskill ginseng
//   on the Hudson, salt-dome copper, Spanish moss and Cajun cottonade on the Teche, Galena lead and rattlesnake
//   master on the Illinois prairie, Cuyuna iron and Swedish wadmal in Minnesota, Pine Barrens bog iron, Okefenokee
//   golden club, Hudson's Bay duffel on the Red River, caisson iron and shoddy under the Bowery, Cave-in-Rock
//   fluorspar and butternut jean in Little Egypt, high john root in the Delta. The richer the region, the deeper the
//   veins: second zones yield Expert ore (it stands in for Brimstone Iron), third zones the richest of all.
// - Regional materials stand in for the old ones (shared/prof.js D.matFits), so every old recipe takes them, and each
//   region adds its own smithing, leatherwork and tailoring piece and a folk tonic that ask for its materials by name.
// - Skinning goes by the creature's family: pelts from the furred families, hides from the hoofed ones, scales from
//   reptiles, slick skin from frogs, hellbenders and fish, feathers from birds, chitin and carapace from the armoured
//   ones, each in a plain and a prime grade. Every family also gives a trophy now and then (a lobo fang, a coonskin
//   tail, a rattle, elk ivories, squonk's tears, a hodag horn) that the trophy crafts and the journal want, and a
//   corrupted beast leaves its region's ichor (Fifolet-Lit Ichor, Hag-Ridden Ichor...).
// - Meat goes by family too (venison, buffalo hump, gator tail, frog legs, crawfish tails, beaver tail, hodag steak),
//   and each region cooks its own dishes: sauce piquante and étouffée on the Teche, Brunswick stew in Georgia,
//   pemmican on the Red River, burgoo in Little Egypt, hot tamales in the Delta.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const CMD = World.commands = World.commands || {};
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };

// ---------------- regional ore, herbs and cloth ----------------
// [map, ore1, ore2, herb1, herb2, cloth, a line on where they come from]
const RM = [
  ['phoenix', 'Globe Copper', 'Silver King Ore', 'Creosote Sprig', 'Moonflower', 'Manta Cotton', 'The Salt River valley: copper from the Globe camps, silver from the Silver King, greasewood and moonflower off the desert.'],
  ['hudson', 'Highlands Magnetite', 'Ulster Galena', 'Catskill Ginseng', 'Hollow Nightshade', 'Linsey-Woolsey', 'Dutch and Yankee country: Highlands iron, Shawangunk lead and silver, ginseng the diggers sell to Canton.'],
  ['bayou', 'Salt-Dome Copper', 'Fifolet Silver', 'Spanish Moss', 'Mamou Bean', 'Cottonade', 'Acadiana: copper from the salt domes, moss off every oak, the mamou bean the traiteurs swear by.'],
  ['prairie', 'Galena Lead', 'Driftless Silver', 'Compass Plant', 'Rattlesnake Master', 'Kentucky Jean', 'The Illinois prairie: Galena lead, compass plant that points north, rattlesnake master for the bite.'],
  ['minnesota', 'Cuyuna Iron', 'Rum River Silver', 'Sweet Fern', 'Ghost Pipe', 'Wadmal', 'The north woods: Cuyuna iron, Rum River silver, ghost pipe in the deep shade, Swedish wadmal on every back.'],
  ['georgia', 'Piedmont Copper', 'Dahlonega Gold Quartz', 'Rabbit Tobacco', 'Haint-Blue Indigo', 'Georgia Homespun', 'Ogeechee Country: Dahlonega gold in the quartz, rabbit tobacco for a cough, indigo for haint-blue porch ceilings.'],
  ['pines', 'Pine Barrens Bog Iron', 'Batsto Furnace Iron', 'Pine Barrens Gentian', 'Devil\'s-Bit', 'Piney Homespun', 'The Pines: bog iron raked from the cedar streams and smelted at Batsto, gentian and devil\'s-bit in the savannas.'],
  ['okefenokee', 'Peat-Bound Silver', 'Blackwater Bog Iron', 'Pitcher Plant', 'Neverwet Golden Club', 'Swamper\'s Ticking', 'The Okefenokee: silver in the peat, iron in the black water, golden club that the water won\'t wet.'],
  ['redriver', 'Pembina Silver', 'Red River Bog Iron', 'Prairie Crocus', 'Buffaloberry', 'Hudson\'s Bay Duffel', 'The Red River: Pembina silver, buffaloberries for pemmican, duffel cloth from the Company\'s posts.'],
  ['lakeshore', 'Singing-Sand Silver', 'Ore-Boat Iron', 'Beach Pea', 'Pitcher\'s Thistle', 'Lake Sailcloth', 'The Lake Michigan shore: silver in the singing sands, iron spilled off the ore boats, thistle on the dunes.'],
  ['atchafalaya', 'Sunken Silver', 'Cypress-Root Bog Iron', 'Water Hyacinth', 'Feu Follet Lily', 'Bayou Chene Cottonade', 'The Atchafalaya: silver from sunk steamers, iron in the cypress roots, the lily that glows like a feu follet.'],
  ['bowery', 'Caisson Iron', 'Gaslight Ironstone', 'Cellar Morel', 'Gaslight Moss', 'Shoddy', 'Under Manhattan: iron from the bridge caissons, ironstone by the gas mains, shoddy cloth pressed from rags.'],
  ['seaislands', 'Wrecker\'s Ballast Iron', 'Hag-Stone Iron', 'Sweetgrass', 'Root-Doctor Snakeroot', 'Sea Island Cotton', 'The Sea Islands: ballast iron off the wrecks, sweetgrass for the baskets, snakeroot the root doctors dig.'],
  ['boundary', 'Vermilion Iron', 'Skyfall Iron', 'Labrador Tea', 'Old Man\'s Beard', 'Voyageur Capote Wool', 'The Boundary Waters: Vermilion Range iron, iron that fell burning out of the sky, capote wool off the voyageurs.'],
  ['littleegypt', 'Cave-in-Rock Fluorspar', 'Shawnee Hills Ironstone', 'Pawpaw', 'Wild Ginseng', 'Butternut Jean', 'Little Egypt: fluorspar from Cave-in-Rock, ironstone for the Hardin County furnace, pawpaws, ginseng, butternut jean.'],
  ['comstock', 'Comstock Blue Stuff', 'Ophir Black Sulphuret', 'Big Sagebrush', 'Mormon Tea', 'Washoe Flannel', 'The Comstock: the blue clay the first miners threw away, which was silver; black sulphurets from the Ophir; sagebrush and Mormon tea on every hill; flannel shirts off the V&T.'],
  ['altamaha', 'Darien Tabby Lime', 'Altamaha Bog Iron', 'Yaupon Holly', 'Resurrection Fern', 'Mosquito Bar', 'The Altamaha: oyster-shell lime burned for tabby, bog iron dug out of the river swamp, yaupon on the bluffs and resurrection fern on every live oak limb; mosquito bar over every bed from Darien to the Ridge.'],
  ['deathvalley', 'Harmony Borax', 'Panamint Silver Glance', 'Desert Holly', 'Arrowweed', 'Mule-Skinner Canvas', 'Death Valley: cottonball borax off the Harmony marsh, silver glance from Panamint City, desert holly silver on the fans and arrowweed along Salt Creek, canvas off the borax wagons.'],
  ['tombstone', 'Toughnut Horn Silver', 'Copper Queen Ore', 'Desert Marigold', 'Gobernadora Creosote', 'Miner\'s Duck', 'Tombstone: horn silver out of the Toughnut, copper ore hauled over from Bisbee, marigold on the flats, creosote the vaqueros call gobernadora, duck canvas off the miners.'],
  ['delta', 'Steamboat Boiler Iron', 'Drowned Bell Bronze', 'Chinaberry', 'High John Root', 'Levee Burlap', 'The Delta: iron off burst boilers, bronze from drowned church bells, high john root sold at the crossroads.'],
];
// how rich a region is: [as, skill, amount] for ore1, ore2, herb1, herb2, then the cloth stands in for
const TIER = {
  1: { o1: ['copper', 1, [2, 3]], o2: ['silver', 50, [1, 3]], h1: ['sage', 1, [2, 3]], h2: ['ghost', 50, [1, 2]], cloth: 'linen', haint: 0.05, lvl: [4, 9], sk: [30, 55, 75] },
  2: { o1: ['silver', 60, [1, 3]], o2: ['brimiron', 90, [1, 3]], h1: ['sage', 40, [2, 3]], h2: ['ghost', 75, [1, 2]], cloth: 'ashweave', haint: 0.1, lvl: [11, 14], sk: [105, 115, 125] },
  3: { o1: ['brimiron', 110, [1, 3]], o2: ['brimiron', 140, [2, 3]], h1: ['ghost', 100, [2, 3]], h2: ['ghost', 140, [1, 2]], cloth: 'ashweave', haint: 0.15, lvl: [16, 18], sk: [150, 160, 170] },
  // 0.70: the Black Noon chapters from level 30 (the Comstock, the Altamaha) and level 50 (Death Valley) carry the hard
  // materials that take a trade from 175 to 300; skill past 200 needs Master training at Furnace Creek (shared/artisan.js)
  4: { o1: ['brimiron', 150, [2, 3]], o2: ['brimiron', 175, [2, 3]], h1: ['ghost', 150, [2, 3]], h2: ['ghost', 175, [1, 2]], cloth: 'ashweave', haint: 0.18, lvl: [31, 38], sk: [180, 190, 200] },
  5: { o1: ['brimiron', 200, [2, 4]], o2: ['brimiron', 250, [2, 3]], h1: ['ghost', 200, [2, 4]], h2: ['ghost', 250, [1, 3]], cloth: 'ashweave', haint: 0.22, lvl: [51, 58], sk: [260, 275, 290] },
};
const tierOf = (map) => { const R = D.REGIONS && D.REGIONS[map]; const lo = R && R.lvl ? R.lvl[0] : 1; return lo >= 50 ? 5 : lo >= 30 ? 4 : lo >= 15 ? 3 : lo >= 10 ? 2 : 1; };
const ICON = { o: ['◆', '#b08060'], h: ['❦', '#8fb070'], c: ['▦', '#d8ccb0'] };
D.REGION_MATS = {};
function addMats(map, o1, o2, h1, h2, cl, d) {
  const T = TIER[tierOf(map)], ids = { o1: map + '_ore1', o2: map + '_ore2', h1: map + '_herb1', h2: map + '_herb2', cloth: map + '_cloth' };
  const base = (as) => D.MATS[as] || {};
  D.MATS[ids.o1] = { n: o1, v: Math.round(base(T.o1[0]).v * 1.15), icon: base(T.o1[0]).icon || ICON.o[0], col: base(T.o1[0]).col || ICON.o[1], as: T.o1[0], reg: map, d };
  D.MATS[ids.o2] = { n: o2, v: Math.round(base(T.o2[0]).v * 1.15), icon: base(T.o2[0]).icon || ICON.o[0], col: base(T.o2[0]).col || ICON.o[1], as: T.o2[0], reg: map, d };
  D.MATS[ids.h1] = { n: h1, v: Math.round(base(T.h1[0]).v * 1.15), icon: base(T.h1[0]).icon || ICON.h[0], col: base(T.h1[0]).col || ICON.h[1], as: T.h1[0], reg: map, d };
  D.MATS[ids.h2] = { n: h2, v: Math.round(base(T.h2[0]).v * 1.15), icon: base(T.h2[0]).icon || ICON.h[0], col: base(T.h2[0]).col || ICON.h[1], as: T.h2[0], reg: map, d };
  D.MATS[ids.cloth] = { n: cl, v: Math.round(base(T.cloth).v * 1.15), icon: base(T.cloth).icon || ICON.c[0], col: base(T.cloth).col || ICON.c[1], as: T.cloth, reg: map, d };
  const nt = (slot, kind, n) => { const [, req, amt] = T[slot]; D.NODE_TYPES[ids[slot]] = { n, prof: kind, req, mat: ids[slot], amt, reg: map }; };
  nt('o1', 'prospecting', o1 + ' Vein'); nt('o2', 'prospecting', o2 + ' Vein'); nt('h1', 'foraging', h1); nt('h2', 'foraging', h2);
  D.HAINT_CH[ids.o2] = T.haint; if (T.o1[0] !== 'copper') D.HAINT_CH[ids.o1] = T.haint / 2;
  D.REGION_MATS[map] = Object.assign({ tier: tierOf(map), d }, ids);
}
for (const row of RM) addMats(...row);
// each regional material gets a colour of its own (for its vein, plant and icon tint), worked out from its name
const hsl = (h, sat, l) => { const f = (n) => { const k = (n + h * 12) % 12, a = sat * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return '#' + [f(0), f(8), f(4)].map(v => v.toString(16).padStart(2, '0')).join(''); };
const tint = (map) => { const R = D.REGION_MATS[map]; for (const k of ['o1', 'o2', 'h1', 'h2', 'cloth']) { const M = D.MATS[R[k]]; let hsh = 0; for (const c of M.n) hsh = (hsh * 31 + c.charCodeAt(0)) >>> 0; M.col = hsl((hsh % 360) / 360, k[0] === 'o' ? 0.35 : k === 'cloth' ? 0.25 : 0.55, k[0] === 'o' ? 0.62 : k === 'cloth' ? 0.72 : 0.55); } }
for (const map in D.REGION_MATS) tint(map);
// Phoenix had no veins of its own: six patches in the Valley of the Sun and along the Black Canyon Road
if (D.REGIONS.phoenix) W.NODES.push(['copper', -187, 185, 18, 4, 'phoenix'], ['sage', -109, 245, 18, 5, 'phoenix'], ['silver', -127, -229, 16, 3, 'phoenix'],
  ['sage', 167, 215, 18, 4, 'phoenix'], ['ghost', -265, 83, 14, 3, 'phoenix'], ['copper', -259, -109, 16, 3, 'phoenix']);
// the Bowery's cellars grow morels by the old copper workings and the silver seams
if (D.REGIONS.bowery) W.NODES.push(['sage', -150, 40, 26, 3, 'bowery'], ['sage', 150, -120, 22, 2, 'bowery']);
// every vein and patch outside the Reach and the basin becomes its region's own
const SLOT = { copper: 'o1', silver: 'o2', sage: 'h1', ghost: 'h2' };
for (const n of W.NODES) { const RMp = D.REGION_MATS[n[5]]; if (RMp && SLOT[n[0]]) n[0] = RMp[SLOT[n[0]]]; }
// 0.59: maps defined after this file (the Union's and the Confederacy's) add their own materials the same way
D.addRegionMats = function (map, o1, o2, h1, h2, cl, d) { addMats(map, o1, o2, h1, h2, cl, d); tint(map); for (const n of W.NODES) { if (n[5] !== map) continue; const RMp = D.REGION_MATS[map]; if (SLOT[n[0]]) n[0] = RMp[SLOT[n[0]]]; } };

// ---------------- skinning by family ----------------
// [plain, prime]: the plain grade stands in for Coyote Hide, the prime for Ashback Hide
Object.assign(D.MATS, {
  pelt1: { n: 'Frontier Pelt', v: 7, icon: '▤', col: '#a08060', as: 'hide' }, pelt2: { n: 'Prime Winter Pelt', v: 22, icon: '▤', col: '#6a5440', as: 'ashhide' },
  hide1: { n: 'Green Rawhide', v: 7, icon: '▤', col: '#b89a70', as: 'hide' }, hide2: { n: 'Bull-Thick Hide', v: 22, icon: '▤', col: '#7a5a3a', as: 'ashhide' },
  scale1: { n: 'Scaly Hide', v: 8, icon: '▤', col: '#7a8a5a', as: 'hide' }, scale2: { n: 'Armored Scutes', v: 24, icon: '▤', col: '#4a5a3a', as: 'ashhide' },
  slick1: { n: 'Slick Skin', v: 7, icon: '▤', col: '#6a7a6a', as: 'hide' }, slick2: { n: 'Rubbery Hide', v: 22, icon: '▤', col: '#3a4a40', as: 'ashhide' },
  feather1: { n: 'Pinfeathers', v: 6, icon: '❧', col: '#c8c0b0', as: 'hide' }, feather2: { n: 'Flight Quills', v: 20, icon: '❧', col: '#8a8070', as: 'ashhide' },
  carapace: { n: 'Plated Carapace', v: 24, icon: '⬢', col: '#5a4a40', as: 'ashhide' },
});
D.SKIN_CLASS = { pelt: ['pelt1', 'pelt2'], hide: ['hide1', 'hide2'], scale: ['scale1', 'scale2'], slick: ['slick1', 'slick2'], feather: ['feather1', 'feather2'], shell: ['chitin', 'carapace'] };
// family: [skin class, trophy, trophy value, meat]
const FAMS = {
  lobo: ['pelt', 'Lobo Fang', 9], coyote: ['pelt', 'Coyote Tail', 6], fox: ['pelt', 'Fox Brush', 10], gaunt: ['hide', 'Gaunt\'s Black Tongue', 30], teakettler: ['pelt', 'Teakettler Whistle-Bone', 14],
  bruin: ['pelt', 'Black Bear Claw', 14, 'bearhaunch'], silvertip: ['pelt', 'Silvertip Claw', 26, 'bearhaunch'], gumberoo: ['slick', 'Gumberoo Hide-Scrap', 24],
  painter: ['pelt', 'Painter\'s Whiskers', 16], lynx: ['pelt', 'Lynx Ear-Tufts', 12], splintercat: ['pelt', 'Splintercat Skull', 28],
  razorback: ['hide', 'Razorback Tusk', 10, 'ham'], javelina: ['hide', 'Javelina Musk Gland', 9, 'ham'], squonk: ['slick', 'Squonk\'s Tears', 30],
  whitetail: ['hide', 'Whitetail Antler', 10, 'venison'], wapiti: ['hide', 'Elk Ivory', 20, 'venison'], moose: ['hide', 'Moose Paddle', 22, 'venison'],
  buffalo: ['hide', 'Buffalo Horn', 18, 'bisonhump'], longhorn: ['hide', 'Pair of Longhorns', 16, 'brisket'], pronghorn: ['hide', 'Pronghorn Sheath', 12, 'venison'],
  bighorn: ['hide', 'Bighorn Curl', 18, 'venison'], mustang: ['hide', 'Mustang Tail-Hair', 12], hollowstag: ['hide', 'Hollow Stag Antler', 32],
  jackalope: ['pelt', 'Jackalope Antlers', 20, 'jackmeat'], rat: ['pelt', 'Rat Tail', 3], gopher: ['pelt', 'Gopher Teeth', 4], coon: ['pelt', 'Ringed Coon Tail', 8, 'coonmeat'],
  badger: ['pelt', 'Badger Bristles', 8], polecat: ['pelt', 'Polecat Musk', 9], quillpig: ['pelt', 'Porcupine Quills', 9], armadillo: ['scale', 'Armadillo Shell', 10],
  beaver: ['pelt', 'Prime Beaver Plew', 16, 'beavertail'], possum: ['pelt', 'Possum Skull', 5, 'possum'], wolverine: ['pelt', 'Wolverine Claw', 24],
  gator: ['scale', 'Gator Tooth', 12, 'gatortail'], snapper: ['scale', 'Snapper Shell', 12, 'turtle'], gila: ['scale', 'Gila Beadskin', 12], hornedtoad: ['scale', 'Horned Toad Crown', 8],
  hellbender: ['slick', 'Hellbender Skin', 16, 'froglegs'], bloattoad: ['slick', 'Bloat Toad Wart', 8, 'froglegs'], rattler: ['scale', 'Rattlesnake Rattle', 12, 'snakemeat'],
  hoopsnake: ['scale', 'Hoop Snake Stinger', 22, 'snakemeat'], hodag: ['scale', 'Hodag Horn', 34, 'hodagsteak'], lakeserpent: ['scale', 'Lake Serpent Scale', 40],
  dustmaw: ['scale', 'Dust Maw Tooth', 36], snallygaster: ['scale', 'Snallygaster\'s Eye', 40], leedsdevil: ['hide', 'Leeds Devil Hoof', 40],
  spider: ['shell', 'Spinner Silk Gland', 9], tick: ['shell', 'Bloated Tick', 5], crab: ['shell', 'Blue Crab Claw', 8, 'bluecrab'], crawdad: ['shell', 'Crawdad Pincer', 7, 'crawtails'],
  scorpion: ['shell', 'Scorpion Stinger', 10], beetle: ['shell', 'Beetle Horn', 14],
  buzzard: ['feather', 'Buzzard Plume', 6], eagle: ['feather', 'Stolen Eyrie Trinket', 18], lechuza: ['feather', 'Lechuza Feather', 22], heron: ['feather', 'Heron Plume', 12, 'fowl'],
  pelican: ['feather', 'Pelican Pouch', 10, 'fowl'], gravebat: ['slick', 'Grave Bat Wing', 14], gar: ['scale', 'Gar Scale', 9, 'garfillet'], catfish: ['slick', 'Catfish Whisker', 7, 'catfillet'],
};
D.TROPHY = {};
for (const f in FAMS) { const [, n, v] = FAMS[f]; D.MATS['tr_' + f] = { n, v, icon: '✧', col: '#d8c090', trophy: f }; D.TROPHY[f] = 'tr_' + f; }
D.skinClassOf = (ty) => { const F = D.mobFamily(ty); if (F && FAMS[F.id]) return FAMS[F.id][0]; const d = D.MOBS[ty]; return d && d.kind === 'spider' ? 'shell' : 'pelt'; };
// a corrupted animal leaves its region's ichor: the Manitou's work, in the local word for it
for (const [map] of RM.concat([['zone']])) { const w = (D.BLIGHT_WORD && D.BLIGHT_WORD[map]) || 'Blighted'; D.MATS['ichor_' + map] = { n: w + ' Ichor', v: 18, icon: '♒', col: '#a0ff9a', ichor: map }; }

const giveMat = (w, p, id, c) => { const M = D.MATS[id]; return w.give(p, { k: 'mat', id, n: M.n, c, v: M.v }); };
World.workHooks = World.workHooks || {};
World.workHooks.skin = function (w, p, wk) {
  const m = w.ents.get(wk.id); if (!m || !m.dead || m.skinned || !m.def || d2(m, p) > 64) return;
  if (!D.SKIN[m.def.kind] || m.def.critter || m.def.clockwork) return;
  const ch = p.ch, F = D.mobFamily(m.ty), cls = D.skinClassOf(m.ty), hi = m.lvl >= D.SKIN_HI.lvl;
  const mat = D.SKIN_CLASS[cls][hi ? 1 : 0];
  m.skinned = true;
  giveMat(w, p, mat, hi ? 1 + (w.rand() < 0.4 ? 1 : 0) + (m.def.elite ? 1 : 0) : 1 + (m.lvl >= 6 ? 1 : 0) + (w.rand() < 0.3 ? 1 : 0));
  let tro = false;
  if (F && D.TROPHY[F.id] && w.rand() < (m.def.boss ? 1 : m.def.elite || m.def.named ? 0.6 : 0.2)) { tro = !!giveMat(w, p, D.TROPHY[F.id], 1); World.fire && World.fire(w, p, 'trophy', F.id); }
  if (m.def.corrupt) { const im = 'ichor_' + (m.def.blight || m.map); if (D.MATS[im] && w.rand() < 0.5) giveMat(w, p, im, 1); }
  const cur = ch.prof.skinning || 0, cap = D.profCap ? D.profCap(ch, 'skinning') : D.skillCap(ch.lvl);
  const req = hi ? Math.max(D.SKIN_HI.req, m.lvl * 10 - 25) : Math.max(D.SKIN[m.def.kind][1], m.lvl * 8 - 10);
  if (cur < cap && w.rand() < D.skillChance(cur, req)) { ch.prof.skinning = cur + 1; w.ev({ e: 'skill', to: p.id, p: 'skinning', v: cur + 1 }); }
  World.fire && World.fire(w, p, 'skin', F ? F.id : m.def.kind);
  if (World.skinHooks) for (const h of World.skinHooks) h(w, p, m, F, tro);
};
// birds, frogs, gators and the rest are beasts already; a regional gather also tells the journal
const baseGather = World.workHooks.gather;
World.workHooks.gather = function (w, p, wk) {
  const t = w.ents.get(wk.id), was = t && t.on; baseGather(w, p, wk);
  if (t && was && !t.on) { const N = D.NODE_TYPES[t.ty]; World.fire && World.fire(w, p, 'gather', N && N.reg ? N.reg : t.map); if (World.gatherHooks) for (const h of World.gatherHooks) h(w, p, t, N); }
};

// ---------------- cloth from people and the dead, by region ----------------
const CLOTH_CH = Object.assign({}, D.CLOTH); D.CLOTH = {};   // the old hook stands down; this one keeps its Haint Coal too
World.lootHooks.push(function (w, m, L, rr) {
  const kind = m.def && m.def.kind, ch = CLOTH_CH[kind];
  if (ch && rr() < (m.def.elite || m.def.boss ? 1 : ch)) {
    const RMp = D.REGION_MATS[m.map], id = RMp && !m.inst ? RMp.cloth : m.lvl >= 11 ? 'ashweave' : 'linen', M = D.MATS[id];
    L.add({ k: 'mat', id, n: M.n, c: 1 + (rr() < 0.35 ? 1 : 0) + (m.def.elite ? 1 : 0) + (m.def.boss ? 2 : 0), v: M.v });
  }
  if (m.lvl >= 11 && (m.def.elite || m.def.boss) && rr() < (m.def.boss ? 0.6 : 0.25)) L.add({ k: 'mat', id: 'haint', n: D.MATS.haint.n, c: 1, v: D.MATS.haint.v });
});

// ---------------- meat by family ----------------
Object.assign(D.MATS, {
  venison: { n: 'Venison Backstrap', v: 7, icon: '🍖', col: '#a04a38', food: 1, as: 'lobomeat' },
  bisonhump: { n: 'Buffalo Hump', v: 10, icon: '🍖', col: '#8a3a2a', food: 1, as: 'lobomeat' },
  brisket: { n: 'Longhorn Brisket', v: 8, icon: '🍖', col: '#9a4a32', food: 1, as: 'lobomeat' },
  ham: { n: 'Razorback Ham', v: 6, icon: '🍖', col: '#c87060', food: 1, as: 'coymeat' },
  bearhaunch: { n: 'Bear Haunch', v: 9, icon: '🍖', col: '#7a3a2a', food: 1, as: 'lobomeat' },
  coonmeat: { n: 'Coon Meat', v: 4, icon: '🍖', col: '#a06050', food: 1, as: 'coymeat' },
  possum: { n: 'Possum Haunch', v: 4, icon: '🍖', col: '#b07060', food: 1, as: 'coymeat' },
  beavertail: { n: 'Beaver Tail', v: 7, icon: '🍖', col: '#6a4a3a', food: 1, as: 'coymeat' },
  jackmeat: { n: 'Jackalope Saddle', v: 9, icon: '🍖', col: '#b06a50', food: 1, as: 'coymeat' },
  gatortail: { n: 'Gator Tail', v: 9, icon: '🍖', col: '#d8c8a0', food: 1, as: 'lobomeat' },
  turtle: { n: 'Snapper Meat', v: 8, icon: '🍖', col: '#8a6a4a', food: 1, as: 'coymeat' },
  snakemeat: { n: 'Rattlesnake Meat', v: 7, icon: '🍖', col: '#e0d0b0', food: 1, as: 'coymeat' },
  froglegs: { n: 'Frog Legs', v: 6, icon: '🍗', col: '#d8c8b0', food: 1, as: 'coymeat' },
  crawtails: { n: 'Crawfish Tails', v: 7, icon: '🦞', col: '#d86040', food: 1, as: 'crawler' },
  bluecrab: { n: 'Blue Crab', v: 9, icon: '🦀', col: '#4a70a0', food: 1, as: 'crawler' },
  fowl: { n: 'Marsh Fowl', v: 6, icon: '🍗', col: '#c89070', food: 1, as: 'buzzmeat' },
  hodagsteak: { n: 'Hodag Steak', v: 24, icon: '🍖', col: '#7a2a1a', food: 1, as: 'houndrib' },
  // two more staples at the chuckwagons
  rice: { n: 'Sack of Rice', v: 2, icon: '▣', col: '#f0ead8', food: 1, buy: 10 },
  flour: { n: 'Sack of Flour', v: 2, icon: '▣', col: '#f4f0e8', food: 1, buy: 10 },
});
if (D.MA_STOCK) for (const s of ['rice', 'flour']) if (!D.MA_STOCK.includes(s)) D.MA_STOCK.splice(4, 0, s);
const ORIG_MEAT = new Set(['coyote', 'wolf', 'vulture', 'cbuzzard', 'spinner', 'mother', 'crawler', 'hellhound', 'smokestack', 'forgehound', 'gatehound']);
const baseMeatFor = D.meatFor;
D.meatFor = (m) => {
  if (ORIG_MEAT.has(m.ty)) return baseMeatFor(m);
  const F = D.mobFamily(m.ty), fm = F && FAMS[F.id] && FAMS[F.id][3];
  if (fm && D.MATS[fm]) return fm;
  return baseMeatFor(m);
};

// ---------------- regional crafts ----------------
// [map, smith piece, slot, leather piece, slot, leather family (its skin and trophy), tailoring piece, slot, extra]
const RC = [
  ['phoenix', 'Silver King Spurred Boots', 'feet', 'Javelina-Hide Chaps', 'legs', 'javelina', 'Manta Cotton Serape', 'back'],
  ['hudson', 'Highlands Magnetite Pauldrons', 'shoulders', 'Red Fox Collar Cloak', 'back', 'fox', 'Linsey-Woolsey Frock Coat', 'chest'],
  ['bayou', 'Salt-Dome Copper Bracers', 'wrist', 'Gator-Hide Boots', 'feet', 'gator', 'Traiteur\'s Cottonade Vestments', 'chest'],
  ['prairie', 'Galena Knuckleguards', 'hands', 'Massasauga-Skin Belt', 'waist', 'rattler', 'Kentucky Jean Breeches', 'legs'],
  ['minnesota', 'Cuyuna Iron Helm', 'head', 'Elk-Hide Mittens', 'hands', 'wapiti', 'Wadmal Cloak', 'back'],
  ['georgia', 'Dahlonega Gold Signet', 'finger', 'Possum-Fur Earflap Cap', 'head', 'possum', 'Haint-Blue Sash', 'waist'],
  ['pines', 'Batsto Iron Sabatons', 'feet', 'Gray Fox Mantle', 'shoulders', 'fox', 'Piney Homespun Hood', 'head'],
  ['okefenokee', 'Bog Iron Girdle', 'waist', 'Cottonmouth-Skin Gloves', 'hands', 'rattler', 'Swamper\'s Ticking Trousers', 'legs'],
  ['redriver', 'Pembina Silver Band', 'finger', 'Buffalo-Robe Coat', 'chest', 'buffalo', 'Hudson\'s Bay Duffel Capote', 'back'],
  ['lakeshore', 'Ore-Boat Iron Greaves', 'legs', 'Beaver-Pelt Cape', 'back', 'beaver', 'Lake Sailcloth Coat', 'chest'],
  ['atchafalaya', 'Cypress-Iron Helm', 'head', 'Gar-Scale Brigandine', 'chest', 'gar', 'Bayou Chene Cottonade Mantle', 'shoulders'],
  ['bowery', 'Caisson Iron Gauntlets', 'hands', 'Caisson Beetle Bracers', 'wrist', 'beetle', 'Shoddy Greatcoat', 'chest'],
  ['seaislands', 'Hag-Stone Iron Shield', 'offhand', 'Marsh Crab Shoulderguards', 'shoulders', 'crab', 'Sea Island Cotton Wraps', 'hands'],
  ['boundary', 'Skyfall Iron Breastplate', 'chest', 'Wolverine-Fur Hood', 'head', 'wolverine', 'Voyageur Sash', 'waist'],
  ['littleegypt', 'Shawnee Hills Ironstone Weapon', 'weapon', 'Hellbender-Skin Boots', 'feet', 'hellbender', 'Butternut Jean Trousers', 'legs'],
  ['comstock', 'Blue Stuff Silver Gorget', 'neck', 'Mustang-Hide Vest', 'chest', 'mustang', 'Washoe Flannel Shirt', 'chest'],
  ['altamaha', 'Bog Iron Gorget', 'neck', 'Gator-Hide Vest', 'chest', 'gator', 'Mosquito-Bar Shirt', 'chest'],
  ['deathvalley', 'Silver Glance Sheriff\'s Star', 'trinket', 'Bighorn-Hide Gauntlets', 'hands', 'bighorn', 'Mule-Skinner Canvas Duster', 'back'],
  ['tombstone', 'Horn Silver Concho Belt', 'waist', 'Javelina-Hide Chaps', 'legs', 'javelina', 'Miner\'s Duck Coat', 'chest'],
  ['delta', 'Drowned Bell-Bronze Pauldrons', 'shoulders', 'Cottonmouth Gunbelt', 'waist', 'rattler', 'Levee Burlap Cloak', 'back'],
];
const ARMOR = (p, q) => p === 'smithing' ? 'iron' : p === 'leather' ? (q >= 2 ? 'studded' : 'leather') : 'cloth';
const UNTYPED = new Set(['back', 'finger', 'neck', 'trinket', 'weapon', 'offhand']);
for (const [map, sn, ss, ln, ls, lf, tn, ts] of RC) {
  const M = D.REGION_MATS[map], t = M.tier, T = TIER[t], skin = D.SKIN_CLASS[FAMS[lf][0]][t === 1 ? 0 : 1], tr = D.TROPHY[lf];
  const add = (id, p, s, n, m, slot, l, q) => {
    const out = { gear: slot, l, q }; if (!UNTYPED.has(slot)) out.at = ARMOR(p, q); if (slot === 'offhand') out.sh = 1;
    D.RECIPES[id] = { p, s, n, m, out, reg: map };
  };
  const smithM = t === 1 ? { [M.o1]: 6, [M.o2]: 2 } : t === 2 ? { [M.o1]: 5, [M.o2]: 4 } : { [M.o2]: 8, [M.o1]: 4, haint: 1 };
  const leatherM = t === 1 ? { [skin]: 6, [tr]: 1 } : t === 2 ? { [skin]: 6, [tr]: 1, [M.o1]: 1 } : { [skin]: 8, [tr]: 2, [M.o2]: 2 };
  const tailorM = t === 1 ? { [M.cloth]: 6, [M.h2]: 2 } : t === 2 ? { [M.cloth]: 7, [M.h2]: 2 } : { [M.cloth]: 8, [M.h2]: 3, ['ichor_' + map]: 1 };
  // from tier 4 the gear is made for the region's own levels
  const lo = t >= 4 ? D.REGIONS[map].lvl[0] : T.lvl[0], hi = t >= 4 ? D.REGIONS[map].lvl[0] + 8 : T.lvl[1];
  add('r_' + map + '_s', 'smithing', T.sk[0], sn, smithM, ss, lo + 1, t >= 5 ? 2 : 1);
  add('r_' + map + '_l', 'leather', T.sk[1], ln, leatherM, ls, lo + 2, 2);
  add('r_' + map + '_t', 'tailoring', T.sk[2], tn, tailorM, ts, hi, t >= 5 ? 2 : 1);
}
// the folk tonics: [map, name, buff, what the bottle says]
const TONICS = [
  ['phoenix', 'Creosote Bitters', { taken: -0.05, mhp: 0.04 }, 'Greasewood steeped in mescal. Tastes like rain on hot rock.'],
  ['hudson', 'Kaatskill Schnapps', { mhp: 0.06 }, 'The ninepin men\'s own. One sip and you won\'t notice twenty years go by.'],
  ['bayou', 'Traiteur\'s Mamou Tea', { taken: -0.06 }, 'A treater\'s cure, said over with a prayer. Don\'t thank her for it, it breaks the charm.'],
  ['prairie', 'Rattlesnake Master Elixir', { done: 0.05 }, 'Settlers swore the root drew out snake venom. It certainly draws out something.'],
  ['minnesota', 'Ghost Pipe Brännvin', { crit: 0.03, mhp: 0.04 }, 'Swedish spirits with ghost pipe in the bottle. For long nights and trolls.'],
  ['georgia', 'Haint-Blue Indigo Draught', { taken: -0.04, crit: 0.02 }, 'Haints won\'t cross water, and they won\'t cross a body full of indigo, either.'],
  ['pines', 'Devil\'s-Bit Cordial', { done: 0.04, crit: 0.02 }, 'They say the Devil bit the root off in spite. The Pineys kept the rest.'],
  ['okefenokee', 'Neverwet Tonic', { taken: -0.07 }, 'Golden club the water won\'t wet. Neither will the blood, if you\'re lucky.'],
  ['redriver', 'Buffaloberry Cordial', { mhp: 0.07 }, 'Sour, red and strong enough to keep a brigade warm on the Pembina trail.'],
  ['lakeshore', 'Dune Thistle Rum', { done: 0.05 }, 'Smuggled rum with thistle root for luck. The lake takes the unlucky.'],
  ['atchafalaya', 'Feu Follet Lily Elixir', { crit: 0.05 }, 'It glows. Follow the light in the bottle, not the one over the water.'],
  ['bowery', 'Gaslight Moss Bitters', { done: 0.06 }, 'Brewed in a Mott Street cellar from moss that grows by the gas mains.'],
  ['seaislands', 'Root-Doctor Snakeroot Tonic', { taken: -0.08 }, 'A root doctor\'s work: drink it and no hag will ride you tonight.'],
  ['boundary', 'Old Man\'s Beard Tea', { mhp: 0.09 }, 'Lichen tea the voyageurs drank on the portages. It keeps the cold out of the bones.'],
  ['littleegypt', 'Wild Ginseng Tonic', { done: 0.04, mhp: 0.05 }, 'Sang dug in the Shawnee Hills. A witch\'s ball won\'t find you through it.'],
  ['comstock', 'Mormon Tea Tonic', { done: 0.04, mhp: 0.05 }, 'Ephedra brewed strong in a miner\'s can. It wakes a man up for the night shift, and keeps him up.'],
  ['altamaha', 'Yaupon Tea', { crit: 0.03, done: 0.04 }, 'Yaupon leaves roasted and steeped strong. The only holly in America with coffee in it, and the raftsmen drink it by the quart.'],
  ['deathvalley', 'Mesquite Bean Atole', { mhp: 0.06, taken: -0.04 }, 'Mesquite pods ground and boiled thick. It keeps a rider on his feet across the salt in August.'],
  ['tombstone', 'Gobernadora Bitters', { crit: 0.03, taken: -0.05 }, 'Creosote steeped in mescal. The vaqueros swear by it. It tastes like the desert after rain.'],
  ['delta', 'High John Conqueror Tonic', { crit: 0.04, done: 0.03 }, 'Sold at the crossroads at midnight. Pay the man, don\'t ask the price.'],
];
const TONIC_SK = { 1: 40, 2: 110, 3: 160, 4: 175, 5: 190 };
for (const [map, n, mods, d] of TONICS) {
  const M = D.REGION_MATS[map], id = 'rt_' + map, t = M.tier;
  D.CONSUMABLES[id] = { n, price: 0, icon: '⚗', craft: true };
  D.ABILITIES[id] = { name: n, icon: '⚗', lvl: 1, cost: 0, cd: 2, cast: 0, range: 0, tgt: 'none', item: id, offgcd: true, shared: 'tonic',
    fx: [{ t: 'self', a: { id: 'tonic', name: n, dur: 1800, kind: 'buff', mods } }],
    desc: 'Drink: ' + Object.keys(mods).map(k => ({ taken: Math.round(-mods[k] * 100) + '% less damage taken', done: '+' + Math.round(mods[k] * 100) + '% damage', crit: '+' + Math.round(mods[k] * 100) + '% critical chance', mhp: '+' + Math.round(mods[k] * 100) + '% max health' })[k]).join(', ') + ' for 30 min. One tonic at a time. ' + d };
  D.RECIPES[id] = { p: 'tonics', s: TONIC_SK[t], n: n + ' x2', m: t === 1 ? { [M.h1]: 2, [M.h2]: 1 } : t === 2 ? { [M.h2]: 2, ['ichor_' + map]: 1 } : { [M.h2]: 2, ['ichor_' + map]: 2 }, out: { con: id, c: 2 }, reg: map };
}
// trophy crafts: what the frontier made of the animals it shot
const TRX = [
  ['x_coonskin', 'leather', 25, 'Coonskin Cap', { pelt1: 4, tr_coon: 1 }, 'head', 5, 1, 'leather'],
  ['x_wolfcollar', 'leather', 35, 'Lobo-Fang Collar Cloak', { pelt1: 6, tr_lobo: 2 }, 'back', 6, 1],
  ['x_jackcharm', 'leather', 50, 'Jackalope-Antler Charm', { tr_jackalope: 1, hide: 2 }, 'trinket', 8, 2],
  ['x_horsebelt', 'leather', 60, 'Horsehair Belt', { tr_mustang: 2, hide1: 4 }, 'waist', 8, 1, 'leather'],
  ['x_quillbracer', 'leather', 70, 'Quill-Spiked Bracers', { tr_quillpig: 2, pelt1: 4 }, 'wrist', 9, 2, 'studded'],
  ['x_rattlehat', 'leather', 85, 'Rattler-Band Stetson', { tr_rattler: 2, scale1: 6 }, 'head', 10, 2, 'studded'],
  ['x_wolvmitts', 'leather', 165, 'Wolverine-Fur Mitts', { tr_wolverine: 2, pelt2: 6 }, 'hands', 17, 2, 'leather'],
  ['x_garbrig', 'leather', 175, 'Alligator Gar Brigandine', { tr_gar: 4, scale2: 8, haint: 1 }, 'chest', 18, 2, 'studded'],
  ['x_beaverhat', 'tailoring', 45, 'Beaver-Felt Top Hat', { tr_beaver: 1, linen: 4 }, 'head', 7, 2, 'cloth'],
  ['x_heronbonnet', 'tailoring', 110, 'Heron-Plume Bonnet', { tr_heron: 2, ashweave: 5 }, 'head', 13, 2, 'cloth'],
  ['x_lechuzashawl', 'tailoring', 170, 'Lechuza-Feather Shawl', { tr_lechuza: 2, ashweave: 6, haint: 1 }, 'shoulders', 18, 2, 'cloth'],
  ['x_squonkvial', 'tailoring', 140, 'Vial of Squonk\'s Tears', { tr_squonk: 1, ashweave: 2 }, 'trinket', 15, 2],
  ['x_armbuckler', 'smithing', 65, 'Armadillo-Back Shield', { tr_armadillo: 2, copper: 6 }, 'offhand', 9, 1, 'iron'],
  ['x_longhornwpn', 'smithing', 75, 'Longhorn-Grip Weapon', { tr_longhorn: 1, silver: 6, copper: 4 }, 'weapon', 10, 2],
  ['x_snapperpaul', 'smithing', 120, 'Snapper-Shell Pauldrons', { tr_snapper: 2, brimiron: 6 }, 'shoulders', 14, 1, 'iron'],
  ['x_hodaghelm', 'smithing', 160, 'Hodag-Horn Helm', { tr_hodag: 1, brimiron: 8, haint: 1 }, 'head', 17, 2, 'iron'],
  ['x_devilspurs', 'smithing', 180, 'Devil\'s-Hoof Spurred Boots', { tr_leedsdevil: 1, brimiron: 10, haint: 2 }, 'feet', 19, 2, 'iron'],
  ['x_snallylocket', 'smithing', 185, 'Snallygaster-Eye Locket', { tr_snallygaster: 1, brimiron: 4, haint: 2 }, 'trinket', 19, 3],
  ['x_grizzlyfob', 'smithing', 150, 'Silvertip-Claw Watch Fob', { tr_silvertip: 2, silver: 4 }, 'trinket', 16, 2],
  ['x_elkivory', 'smithing', 90, 'Elk-Ivory Signet', { tr_wapiti: 2, silver: 4 }, 'finger', 11, 2],
];
for (const [id, p, s, n, m, slot, l, q, at] of TRX) { const out = { gear: slot, l, q }; if (at) out.at = at; if (slot === 'offhand') out.sh = 1; D.RECIPES[id] = { p, s, n, m, out, trophy: 1 }; }

// ---------------- regional cooking ----------------
// [id, map, dish, skill, ingredients, Well Fed buff, a line about it]
const DISH = [
  ['carneseca', 'phoenix', 'Carne Seca Burritos', 30, { brisket: 1, flour: 1, spices: 1 }, { mhp: 0.05 }, 'Sun-dried beef in a flour tortilla, the Sonoran way.'],
  ['chilecolorado', 'phoenix', 'Pronghorn Chile Colorado', 50, { venison: 1, spices: 1, beansack: 1 }, { done: 0.04 }, 'Red chile stew. Lupe says it needs more chile. Lupe always says that.'],
  ['hutspot', 'hudson', 'Venison Hutspot', 25, { venison: 1, beansack: 1, spices: 1 }, { mhp: 0.05 }, 'A Dutch mash and stew, from the siege of Leiden by way of Kinderhook.'],
  ['olykoeks', 'hudson', 'Olykoeks', 40, { flour: 2, cornmeal: 1 }, { crit: 0.02 }, 'Dutch oil-cakes, fried in hog fat. Irving wrote about them, so they must be true.'],
  ['saucepiquante', 'bayou', 'Gator Sauce Piquante', 35, { gatortail: 1, rice: 1, spices: 1 }, { done: 0.05 }, 'Gator tail in a red gravy hot enough to make a traiteur cuss.'],
  ['etouffee', 'bayou', 'Crawfish Étouffée', 55, { crawtails: 2, rice: 1 }, { mhp: 0.06, taken: -0.02 }, 'Smothered crawfish over rice. First you make a roux.'],
  ['corndodgers', 'prairie', 'Corn Dodgers and Ham', 25, { ham: 1, cornmeal: 2 }, { mhp: 0.05 }, 'Hard little corn cakes and a slab of ham. Lincoln was raised on them.'],
  ['rattlefritters', 'prairie', 'Rattlesnake Fritters', 45, { snakemeat: 1, cornmeal: 1, spices: 1 }, { crit: 0.03 }, 'Tastes like chicken. Everyone says so. Nobody believes it.'],
  ['meatballs', 'minnesota', 'Swedish Venison Meatballs', 35, { venison: 1, flour: 1, spices: 1 }, { mhp: 0.06 }, 'Mormor\'s recipe, with venison because the cow was too dear to eat.'],
  ['flapjacks', 'minnesota', 'Bear-Fat Flapjacks', 50, { bearhaunch: 1, flour: 1 }, { taken: -0.03 }, 'Camp Seven breakfast: a stack as tall as Paul Bunyan\'s boot.'],
  ['brunswick', 'georgia', 'Brunswick Stew', 35, { coonmeat: 1, beansack: 1, cornmeal: 1 }, { mhp: 0.06 }, 'Georgia and Virginia both claim it. Georgia has the pot to prove it.'],
  ['possumtaters', 'georgia', 'Possum and Sweet Taters', 50, { possum: 1, spices: 1 }, { done: 0.04 }, 'Roasted till it falls apart, with yams in the drippings.'],
  ['snappersoup', 'pines', 'Snapper Soup', 100, { turtle: 1, spices: 1, flour: 1 }, { done: 0.05, mhp: 0.03 }, 'Thick, brown and sherried, the way they make it in Philadelphia and better in the Pines.'],
  ['piney', 'pines', 'Cranberry-Glazed Venison', 115, { venison: 1, cornmeal: 1 }, { crit: 0.03 }, 'Bog cranberries over a backstrap, with a pine-knot fire under it.'],
  ['froglegs_f', 'okefenokee', 'Fried Frog Legs', 100, { froglegs: 2, cornmeal: 1 }, { crit: 0.03 }, 'They kick in the pan. Pay them no mind.'],
  ['swampcabbage', 'okefenokee', 'Swamp Cabbage and Gator', 120, { gatortail: 1, beansack: 1 }, { mhp: 0.06 }, 'Palmetto heart and gator tail. A swamper\'s Sunday supper.'],
  ['pemmican', 'redriver', 'Buffalo Pemmican', 100, { bisonhump: 1, redriver_herb2: 1 }, { mhp: 0.07 }, 'Dried buffalo, fat and buffaloberries pounded together. It feeds the brigades all winter.'],
  ['bannock', 'redriver', 'Red River Bannock', 110, { flour: 2 }, { taken: -0.03 }, 'Fry bread cooked on a stick over the fire, the way the Métis carters make it.'],
  ['beaversoup', 'lakeshore', 'Beaver-Tail Soup', 105, { beavertail: 1, beansack: 1 }, { mhp: 0.06 }, 'Trappers counted the tail the best part of the beaver. They were right.'],
  ['turtlepiquante', 'atchafalaya', 'Turtle Sauce Piquante', 115, { turtle: 1, rice: 1, spices: 1 }, { done: 0.06 }, 'Bayou Chene does it with snapper and a long Sunday.'],
  ['mysterysausage', 'bowery', 'Bowery Mystery Sausage', 150, { ham: 1, flour: 1, spices: 1 }, { done: 0.06, crit: 0.02 }, 'From a cart on the Bowery. Don\'t ask the vendor what\'s in it. He doesn\'t know either.'],
  ['frogmore', 'seaislands', 'Frogmore Stew', 155, { bluecrab: 2, spices: 1, cornmeal: 1 }, { mhp: 0.08 }, 'Crab, corn and pepper boiled in one pot and dumped on newspaper.'],
  ['hoppinjohn', 'seaislands', 'Hoppin\' John', 165, { ham: 1, beansack: 1, rice: 1 }, { taken: -0.04 }, 'Peas and rice, Gullah-style. Eat it on New Year\'s and the year goes kind.'],
  ['peasoup', 'boundary', 'Voyageur Pea Soup', 150, { ham: 1, beansack: 2 }, { mhp: 0.08 }, 'Split peas and salt pork. The voyageurs paddled sixteen hours a day on it.'],
  ['moosestew', 'boundary', 'Moose Nose Stew', 170, { venison: 2, spices: 1 }, { done: 0.06 }, 'The nose is the best part. You\'ll have to trust the cook on that.'],
  ['burgoo', 'littleegypt', 'Little Egypt Burgoo', 155, { venison: 1, coonmeat: 1, beansack: 1 }, { mhp: 0.08, done: 0.03 }, 'Everything in the woods in one kettle, stirred with a canoe paddle all night.'],
  ['pawpaw', 'littleegypt', 'Pawpaw Pudding', 165, { littleegypt_herb1: 2, flour: 1 }, { crit: 0.04 }, 'Custard from the Hoosier banana. Ripe pawpaws don\'t keep, so eat it now.'],
  ['cousinjack', 'comstock', 'Cousin Jack Pasty', 175, { venison: 1, flour: 2 }, { mhp: 0.08 }, 'Meat and potato in a crimped crust, carried down the shaft in the dinner pail. Leave the corner for the knockers.'],
  ['redrice', 'altamaha', 'Darien Red Rice', 190, { ham: 1, rice: 1, spices: 1 }, { done: 0.06, mhp: 0.04 }, 'Rice cooked red with tomatoes and bacon fat, the way the cooks on the Ridge make it for Sunday dinner.'],
  ['twentymule', 'deathvalley', 'Twenty-Mule Team Stew', 200, { venison: 2, beansack: 1, spices: 1 }, { done: 0.06, mhp: 0.05 }, 'Beans and mutton cooked in the water wagon\'s shade on the long haul to Mojave. The skinners eat it twice a day for ten days.'],
  ['carneseca', 'tombstone', 'Carne Seca and Tortillas', 170, { venison: 1, flour: 1, spices: 1 }, { done: 0.07 }, 'Beef dried on the line in the Sonora sun, shredded with chile and wrapped hot. Doña Celestina makes it best.'],
  ['hottamales', 'delta', 'Delta Hot Tamales', 160, { ham: 1, cornmeal: 2, spices: 1 }, { done: 0.07 }, 'Simmered not steamed, sold three for a nickel off a cart at the crossroads.'],
  ['hodagsteak_f', 'boundary', 'Hodag Steak', 185, { hodagsteak: 1, spices: 1 }, { done: 0.06, mhp: 0.04 }, 'The lumberjacks said a hodag only eats white bulldogs. Now something eats hodags.'],
];
const EAT_T = 18, FED_AFTER = 10;
const fedText = (mods) => Object.keys(mods).map(k => ({ taken: Math.round(-mods[k] * 100) + '% less damage taken', done: '+' + Math.round(mods[k] * 100) + '% damage', crit: '+' + Math.round(mods[k] * 100) + '% critical chance', mhp: '+' + Math.round(mods[k] * 100) + '% max health' })[k]).join(' and ');
D.addFood = function (id, F) {   // a new dish: food, its item and its eat ability, as cook.js does for its own
  D.FOODS[id] = F;
  D.CONSUMABLES[id] = { n: F.n, price: F.price || 0, icon: F.t === 'drink' ? '☕' : '🍲', craft: true, food: 1 };
  D.ABILITIES[id] = { name: F.n, icon: D.CONSUMABLES[id].icon, lvl: 1, cost: 0, cd: 1, cast: 0, range: 0, tgt: 'none', item: id, offgcd: true, shared: 'food', food: true,
    fx: [{ t: 'eat', f: id }], desc: (F.t === 'drink' ? 'Drink' : 'Eat') + ': sit and restore ' + Math.round(F.r * EAT_T * 100) + '% of your ' + (F.t === 'drink' ? 'resource' : 'health') + ' over ' + EAT_T + ' sec.' +
      (F.fed ? ' If you ' + (F.t === 'drink' ? 'drink' : 'eat') + ' for ' + FED_AFTER + ' sec you become Well Fed: ' + F.fed.d + ' for 15 min.' : '') + ' Out of combat only; moving stops it.' };
};
for (const [id, map, n, s, m, mods, d] of DISH) {
  D.addFood(id, { n, t: 'food', r: s >= 150 ? 0.07 : s >= 100 ? 0.065 : 0.055, fed: { id: 'fed', mods, d: fedText(mods) }, d, reg: map });
  D.COOK_RECIPES['c_' + id] = { n, s, m, out: id, c: 2, reg: map };
}
// cooking climbs past 100 like the other gathering trades, now that there are dishes to climb on
D.PROFS.cooking.d = 'Cook meat, fish and staples at a fire. Every region has its own dishes. Food heals while you sit; meals leave you Well Fed.';

// the first dish cooked from each region, and the first gathering in each, count toward the deeds
const baseCook = World.workHooks.cook;
World.workHooks.cook = function (w, p, wk) {
  const R = D.COOK_RECIPES[wk.r], before = p.ch.ach && p.ch.ach.c ? p.ch.ach.c['cook:' + wk.r] || 0 : 0; baseCook(w, p, wk);
  const after = p.ch.ach && p.ch.ach.c ? p.ch.ach.c['cook:' + wk.r] || 0 : 0;
  if (R && R.reg && after > before) { const seen = p.ch.regdish = p.ch.regdish || {}; if (!seen[R.reg]) { seen[R.reg] = 1; World.fire && World.fire(w, p, 'regdish', R.reg); } }
};
World.gatherHooks = World.gatherHooks || [];
World.gatherHooks.push(function (w, p, t, N) { if (!N || !N.reg) return; const seen = p.ch.reggather = p.ch.reggather || {}; if (!seen[N.reg]) { seen[N.reg] = 1; World.fire && World.fire(w, p, 'reggather', N.reg); } });

// ---------------- deeds ----------------
if (D.ACH_BY) {
  const add = (id, cat, n, d, pts, need, how) => { if (D.ACH_BY[id]) return; const A = { id, cat, n, d, pts, need, how }; D.ACH.push(A); D.ACH_BY[id] = A; D.ACH_TOTAL += pts; };
  add('trophy10', 6, 'Mounted on the Wall', 'Take 10 trophies while skinning.', 10, 10, 'trophy:*');
  add('trophy100', 6, 'Taxidermist', 'Take 100 trophies while skinning.', 20, 100, 'trophy:*');
  add('regcook', 6, 'Square Meal in Every State', 'Cook a dish from 10 different regions.', 20, 10, 'regdish:*');
  add('reggather', 6, 'Sample of the Country', 'Gather ore or herbs in 10 different regions.', 15, 10, 'reggather:*');
}

const X = { RM, TIER, FAMS, RC, TONICS, TRX, DISH, tierOf };
if (typeof module !== 'undefined' && module.exports) module.exports = X; else root.WWFR = X;
})(typeof self !== 'undefined' ? self : this);
