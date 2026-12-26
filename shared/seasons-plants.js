// TOMBSTONE: AMERICANA - 0.72: season-only plants. Nine gatherable plants that come up only in their own season and
// only in the climates where they really grow: pasqueflowers on the northern and eastern hills in spring, desert
// marigold along the desert roads after a wet winter, blackberry brambles in the East, the North and on the Gulf in summer, prickly
// pear with ripe red tunas in the desert and the Comstock hills, pawpaws in the eastern and Gulf bottomlands in autumn,
// pinyon cones on the desert and mountain slopes, wintergreen poking through the snow in the North, the East and the
// mountains, yaupon holly heavy with red berries on the Gulf in winter, and Christmas cholla red with fruit in the winter desert.
// - They are a treat, not a living: a handful per map (3 to 8), foraged like any herb at the region's herb skill.
// - What they yield counts as an existing herb (Desert Sage or Ghostbloom, shared/prof.js D.matFits), so every old
//   recipe and tonic takes them; two small dishes ask for them by name (Pawpaw Bread, Wintergreen Tea).
// - The core (shared/seasons.js, D.addSeasonPlant) places the nodes, hides them out of season and makes the materials;
//   this file is only the data. The meshes are role 15's (js/season-plants-model.js, window.SEASON_MODELS).
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D } = S;
if (!D.addSeasonPlant) return;   // the core isn't loaded: no season plants

// { id, n: what the node is called, season, climates, model: mesh name, mat: { n, v, as, d }, req, count per map }
// as: 'sage' (Desert Sage: snake oil, coffee, ironhide, steaks, stews, skewers) or 'ghost' (Ghostbloom: ironhide,
// gunsmoke, vigor, Ghostbloom Pie). Fruit and nuts count as sage, flowers and tea leaves as the scarcer ghostbloom.
const PLANTS = [
  { id: 'sp_pasqueflower', n: 'Pasqueflower', season: 'spring', climates: ['north', 'east'], model: 'season_pasqueflower', req: 'region', count: 5, amt: [1, 2],
    mat: { n: 'Pasqueflower Blossoms', v: 15, as: 'ghost', icon: '❀', col: '#b8a0e0',
      d: 'Lavender cups in silver fur, up on the hillsides before the last snow is gone. The druggist in town buys them dried. Nobody with sense eats them fresh. Counts as Ghostbloom.' } },
  { id: 'sp_desertmarigold', n: 'Desert Marigold in Bloom', season: 'spring', climates: ['desert'], model: 'season_desertmarigold', req: 'region', count: 6, amt: [2, 3],
    mat: { n: 'Marigold Blossoms', v: 7, as: 'sage', icon: '❦', col: '#f0d040',
      d: 'Yellow daisies on woolly grey stems, thick along the wagon roads after a wet winter. Sheepmen curse it, since it sickens a flock that grazes it, but a brewer can use it. Counts as Desert Sage.' } },
  { id: 'sp_blackberry', n: 'Blackberry Bramble', season: 'summer', climates: ['east', 'gulf', 'north'], model: 'season_blackberry', req: 'region', count: 6, amt: [2, 3],
    mat: { n: 'Ripe Blackberries', v: 7, as: 'sage', icon: '●', col: '#3a2040',
      d: 'A hatful of blackberries, picked at the cost of your sleeves. Grandmothers boil them into cordial and swear by it for a summer bellyache. Counts as Desert Sage.' } },
  { id: 'sp_pricklypear', n: 'Prickly Pear with Ripe Tunas', season: 'summer', climates: ['desert', 'mountain'], model: 'season_pricklypear', req: 'region', count: 5, amt: [2, 3],
    mat: { n: 'Prickly Pear Tunas', v: 7, as: 'sage', icon: '❦', col: '#c03050',
      d: 'Red fruit off the cactus pads, sweet as a melon. Roll them in the sand to scrub off the fine stickers before you bite, or you\'ll be picking your lips for a week. Counts as Desert Sage.' } },
  { id: 'sp_pawpaw', n: 'Pawpaw Tree in Fruit', season: 'autumn', climates: ['east', 'gulf'], model: 'season_pawpaw', req: 'region', count: 4, amt: [1, 2],
    mat: { n: 'Ripe Pawpaws', v: 15, as: 'ghost', icon: '●', col: '#a0b050',
      d: 'Soft green fruit with custard inside that tastes of banana and mango. Keelboat men coming down the Missouri have lived on nothing else for days. They don\'t keep, so eat them or bake them. Counts as Ghostbloom.' } },
  { id: 'sp_pinyon', n: 'Pinyon Pine', season: 'autumn', climates: ['desert', 'mountain'], model: 'season_pinyon', req: 'region', count: 4, amt: [2, 3],
    mat: { n: 'Pinyon Nuts', v: 7, as: 'sage', icon: '●', col: '#8a6040',
      d: 'Cones warmed by the fire till they open, then shaken out. Crack the little nuts with your teeth like everybody else; in Santa Fe they sell them by the cupful as piñones. Counts as Desert Sage.' } },
  { id: 'sp_wintergreen', n: 'Wintergreen', season: 'winter', climates: ['north', 'east', 'mountain'], model: 'season_wintergreen', req: 'region', count: 6, amt: [1, 2],
    mat: { n: 'Wintergreen Leaves', v: 15, as: 'ghost', icon: '❦', col: '#40804a',
      d: 'Glossy leaves and red checkerberries, green under the snow all winter. Country folk brew the leaves as mountain tea and rub the oil on sore joints. Counts as Ghostbloom.' } },
  { id: 'sp_yaupon', n: 'Yaupon with Berries', season: 'winter', climates: ['gulf'], model: 'season_yaupon', req: 'region', count: 5, amt: [1, 2],
    mat: { n: 'Berried Yaupon Sprigs', v: 15, as: 'ghost', icon: '❦', col: '#c02a2a',
      d: 'Holly sprigs heavy with red berries. Parch the leaves for tea, the way the coast did when the blockade cut off the coffee; leave the berries for the mockingbirds. Counts as Ghostbloom.' } },
  // the desert's winter find (Sonoran and Chihuahuan deserts: the Reach, Phoenix, Tombstone, and the Tonto country of the
  // Brimstone Basin); it borrows the prickly pear mesh until it has one of its own (season_christmascholla)
  { id: 'sp_xmascholla', n: 'Christmas Cholla', season: 'winter', maps: ['zone', 'phoenix', 'tombstone', 'basin'], model: 'season_pricklypear', req: 'region', count: 4, amt: [1, 2],
    mat: { n: 'Christmas Cholla Fruit', v: 7, as: 'sage', icon: '●', col: '#d0283a',
      d: 'Bright red fruit on a pencil-thin cactus, about the only color in the desert at Christmas time. The quail know where every one is. Mind the spines. Counts as Desert Sage.' } },
];
// The Brimstone Basin has no herb patches of its own, so its desert plants grow at spots of their own on the open ground
// south of Cinder Gap, away from the hounds and the cultists (the core reads at: { map: [[x, z, r], ...] } and reqAt).
const BASIN = { sp_desertmarigold: [[-40, 82, 14], [45, 80, 14]], sp_pricklypear: [[-70, 100, 12], [10, 68, 12]], sp_pinyon: [[70, 100, 12], [-15, 68, 12]], sp_xmascholla: [[-55, 90, 12], [55, 90, 12]] };
for (const P of PLANTS) if (BASIN[P.id]) { P.at = Object.assign({ basin: BASIN[P.id] }, P.at); P.reqAt = Object.assign({ basin: 60 }, P.reqAt); }
for (const P of PLANTS) D.addSeasonPlant(P);
D.SEASON_PLANT_DEFS = PLANTS;

// ---------------- two small dishes that ask for them by name ----------------
// The core names the materials; find each by the name given above (or by id, if the core keeps the plant's id).
const matId = (P) => {
  if (!D.MATS) return null;
  for (const k of [P.mat.id, P.id, P.id + '_mat', 'mat_' + P.id]) if (k && D.MATS[k] && D.MATS[k].n === P.mat.n) return k;
  for (const k in D.MATS) if (D.MATS[k].n === P.mat.n) return k;
  return null;
};
const byId = (id) => PLANTS.find(P => P.id === id);
const DISHES = [
  // [food id, plant, name, kind, cooking skill, ingredients beyond the plant (plant count first), Well Fed, a line]
  ['sp_pawpawbread', 'sp_pawpaw', 'Pawpaw Bread', 'food', 60, 2, { flour: 1 }, { done: 0.04, mhp: 0.02 }, 'Pawpaw pulp stirred into a sweet loaf and baked in the Dutch oven. The one way to keep a pawpaw past the week.'],
  ['sp_wintertea', 'sp_wintergreen', 'Wintergreen Tea', 'drink', 25, 1, {}, null, 'Mountain tea, steeped from the leaves in a tin cup. It smells like a cold morning in the woods and warms you right through.'],
];
let dishesDone = false;
function addDishes() {
  if (dishesDone || !D.addFood || !D.COOK_RECIPES) return;
  const ids = DISHES.map(r => matId(byId(r[1])));
  if (ids.some(x => !x)) return;   // the core hasn't made the materials yet; try again when a world starts
  dishesDone = true;
  const fedText = (mods) => Object.keys(mods).map(k => ({ taken: Math.round(-mods[k] * 100) + '% less damage taken', done: '+' + Math.round(mods[k] * 100) + '% damage', crit: '+' + Math.round(mods[k] * 100) + '% critical chance', mhp: '+' + Math.round(mods[k] * 100) + '% max health' })[k]).join(' and ');
  DISHES.forEach(([id, , n, t, s, c, extra, mods, d], i) => {
    if (D.FOODS && D.FOODS[id]) return;
    const F = { n, t, r: 0.06, d };
    if (mods) F.fed = { id: 'fed', mods, d: fedText(mods) };
    D.addFood(id, F);
    D.COOK_RECIPES['c_' + id] = { n, s, m: Object.assign({ [ids[i]]: c }, extra), out: id, c: 2 };
  });
}
addDishes();
if (!dishesDone && World && World.initHooks) World.initHooks.push(function () { addDishes(); });

if (typeof module !== 'undefined' && module.exports) module.exports = { PLANTS, DISHES };
})(typeof window !== 'undefined' ? window : globalThis);
