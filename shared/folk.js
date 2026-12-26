// SUNDOWN REACH - 0.55: the weird west's own creatures. The Black Noon gave the old stories teeth, and each region got
// the monsters its own people had been telling each other about: the cowboys' jackalope and the prospectors' Dust
// Maw in the Reach, la lechuza and la Llorona round Phoenix, a black dog in Kaaterskill Clove, the
// Pennsylvania Dutch snallygaster over the Pine Barrens, the Cajun rougarou's get and fifolet in the Basin, the lumber
// camps' fearsome critters (splintercat, gumberoo) up north, the Métis rougarou on the Red River, Rawhead and hoop
// snakes in Georgia, the German Irrlicht on the prairie, a plat-eye in a dog's shape on the Sea Islands, an
// Irish banshee under the Bowery, the hill country's grave bats in Little Egypt, and the Delta's crossroads hellhounds.
// docs/WORLD_PLAN.md, section 6, sets out where each comes from (Woodard's American Nations for who settled where,
// the period folklore of those settlers, and the Native peoples of each region, whose sacred figures are deliberately
// not used as monsters). The creatures are built in Blender (assets/beast-src/), the will-o'-wisps and apparitions
// are drawn in the page (js/folk-gfx.js and the old wraith). The zones already had some of the old stories (the
// Headless Horseman and Hudson's crew, the feu follet and the Rougarou, the plat-eye, the boo hag and the
// jack-muh-lantern, the haints); those keep their places, and the Rougarou and the will-o'-wisps get the new bodies.
(function (root) {
'use strict';
const isNode = typeof require === 'function' && typeof module !== 'undefined';
const S = isNode ? require('./sim.js') : root.WWS;
const { D, W } = S;
const C = D.BLIGHT_COLOR || {};

// [id, map, name, model (a Blender species, or wisp / wraith), length or 0, colour, levels, count, x, z, radius, aggro, extras]
const FOLK = [
  // the Reach (Far West and El Norte): the cowboys' tall tale and the prospectors' worm
  ['jackalope', 'zone', 'Jackalope', 'jackalope', 0.9, 0x8a7254, [3, 4], 7, -193, -31, 20, 0, { speed: 1.35 }],
  ['dustmaw', 'zone', 'Dust Maw', 'dustmaw', 9.5, 0xa88a6a, [9, 10], 2, 119, -187, 18, 14, { elite: 1, sink: 0.95, speed: 0.85, hpMul: 1.5 }],
  // Phoenix (El Norte): the owl-witch and the weeping woman of the canals
  ['lechuza', 'phoenix', 'La Lechuza', 'lechuza', 2.6, 0xb08a58, [10, 11], 5, -157, 131, 18, 12, {}],
  ['llorona', 'phoenix', 'La Llorona', 'wraith', 0, 0xe8ecf4, [12, 12], 1, -79, 191, 6, 14, { elite: 1, kind: 'undead' }],
  // the Hudson (New Netherland and Yankeedom): Irving's Catskill Dutchmen and a stag the Manitou hollowed
  ['clovedog', 'hudson', 'Black Dog of the Clove', 'gaunt', 2.3, 0x141210, [7, 9], 4, 179, -31, 18, 13, { corrupt: 1, ccol: C.hudson }],
  ['hollowstag', 'hudson', 'Hollow Stag', 'hollowstag', 2.6, 0x3e3630, [8, 9], 4, 197, 65, 18, 12, { corrupt: 1, ccol: C.hudson }],
  // the Pine Barrens (the Midlands, the Pennsylvania Dutch): the snallygaster, and the White Stag of the Barrens gone wrong
  ['snallygaster', 'pines', 'Snallygaster', 'snallygaster', 6.0, 0x2e3428, [13, 14], 3, 47, -61, 18, 14, {}],
  ['pb_whitestag', 'pines', 'White Stag of the Barrens', 'hollowstag', 2.8, 0xd8d4c8, [12, 13], 3, 65, 53, 16, 12, { corrupt: 1, ccol: C.pines }],
  // Bayou Teche (New France, the Cajuns): the rougarou and the fifolet
  ['rougaroupack', 'bayou', 'Rougarou Get', 'gaunt', 2.3, 0x3a3228, [7, 9], 4, -37, 5, 18, 14, { corrupt: 1, ccol: C.bayou }],
  ['bayoutoad', 'bayou', 'Teche Bloat Toad', 'bloattoad', 1.3, 0x56583a, [5, 7], 6, 161, 17, 20, 11, {}],
  // the Atchafalaya (New France): bloat toads and feu follet
  ['bloattoad', 'atchafalaya', 'Bloat Toad', 'bloattoad', 1.6, 0x484c30, [11, 13], 6, 131, -1, 20, 11, {}],
  ['ab_fifolet', 'atchafalaya', 'Basin Fifolet', 'wisp', 0, 0x30e8ff, [12, 13], 5, -121, -67, 18, 12, { kind: 'undead' }],
  // the Illinois Prairie (the Midlands and Yankeedom, German settlers): hoop snakes and the Irrlicht
  ['hoopsnake', 'prairie', 'Hoop Snake', 'hoopsnake', 2.8, 0x6a3a20, [5, 7], 6, -61, -151, 20, 12, { speed: 1.3 }],
  ['irrlicht', 'prairie', 'Irrlicht', 'wisp', 0, 0xff6030, [7, 9], 5, -139, -133, 18, 12, { kind: 'undead' }],
  // Lake Michigan Shore (Yankeedom): the logging country's splintercat, and drowned sailors
  ['ls_splintercat', 'lakeshore', 'Dune Splintercat', 'splintercat', 2.4, 0x6a6052, [12, 13], 4, 47, 143, 18, 13, {}],
  ['drownedsailor', 'lakeshore', 'Drowned Sailor', 'wraith', 0, 0x5a8aa0, [11, 13], 5, -19, 191, 18, 13, { kind: 'undead' }],
  // the Minnesota Frontier (Yankeedom, Scandinavian and German loggers): the lumber camps' fearsome critters
  ['splintercat', 'minnesota', 'Splintercat', 'splintercat', 2.4, 0x4c4740, [7, 9], 4, 89, -31, 18, 13, {}],
  ['gumberoo', 'minnesota', 'Gumberoo', 'gumberoo', 2.6, 0x6a5658, [8, 9], 3, 131, 41, 18, 12, { hpMul: 1.4 }],
  // the Red River (Métis, Yankee and Norwegian): the Métis rougarou, and the gumberoo
  ['rr_rougarou', 'redriver', 'Red River Rougarou', 'gaunt', 2.5, 0x4a3a2a, [12, 14], 4, 47, -19, 18, 14, { corrupt: 1, ccol: C.redriver }],
  ['rr_gumberoo', 'redriver', 'Prairie Gumberoo', 'gumberoo', 2.7, 0x7a6466, [13, 14], 3, -37, -73, 18, 12, { hpMul: 1.4 }],
  // the Boundary Waters (Yankeedom and the voyageurs): fearsome critters of the deep woods
  ['bd_gumberoo', 'boundary', 'North Woods Gumberoo', 'gumberoo', 2.8, 0x5a4648, [17, 18], 4, -31, 35, 18, 12, { hpMul: 1.4 }],
  ['bd_splintercat', 'boundary', 'Portage Splintercat', 'splintercat', 2.6, 0x3a3630, [16, 18], 4, 29, -67, 18, 13, {}],
  // Ogeechee Country (the Deep South): hoop snakes and haints
  ['ga_hoopsnake', 'georgia', 'Piedmont Hoop Snake', 'hoopsnake', 2.8, 0x5a3018, [6, 8], 6, -7, 71, 20, 12, { speed: 1.3 }],
  ['rawhead', 'georgia', 'Rawhead Razorback', 'boar', 1.7, 0x2e241c, [7, 9], 4, -91, 65, 16, 14, { corrupt: 1, ccol: C.georgia }],
  // the Okefenokee (the Deep South): bloat toads and the jack-ma-lanterns
  ['oke_bloattoad', 'okefenokee', 'Swamp Bloat Toad', 'bloattoad', 1.7, 0x3a4226, [12, 13], 6, -1, -139, 20, 11, {}],
  ['oke_hoopsnake', 'okefenokee', 'Swamp Hoop Snake', 'hoopsnake', 2.9, 0x3a3018, [11, 13], 6, -109, 89, 20, 12, { speed: 1.3 }],
  // the Sea Islands (the Gullah Geechee): the plat-eye and the boo hag
  ['si_plateye', 'seaislands', 'Plat-Eye Hound', 'gaunt', 2.2, 0x2a2622, [16, 18], 4, -187, -49, 18, 14, { corrupt: 1, ccol: C.seaislands }],
  ['si_bloattoad', 'seaislands', 'Marsh Bloat Toad', 'bloattoad', 1.5, 0x4a4a32, [15, 17], 6, -181, 71, 20, 11, {}],
  // the Bowery Below (New Netherland, Irish and German immigrants): grave bats and the banshee
  ['gravebat', 'bowery', 'Grave Bat', 'gravebat', 2.2, 0x2a201c, [16, 18], 5, 29, -91, 18, 13, {}],
  ['banshee', 'bowery', 'Banshee', 'wraith', 0, 0xd8e0e8, [17, 18], 3, 35, 131, 16, 14, { kind: 'undead' }],
  // Little Egypt (Greater Appalachia): grave bats from Cave-in-Rock and the hill country's hoop snakes
  ['le_gravebat', 'littleegypt', 'Cave-in-Rock Grave Bat', 'gravebat', 2.4, 0x32261e, [16, 17], 5, 47, -49, 18, 13, {}],
  ['le_hoopsnake', 'littleegypt', 'Hill Country Hoop Snake', 'hoopsnake', 3.0, 0x4a2a18, [15, 17], 6, -7, 71, 20, 12, { speed: 1.3 }],
  // the Delta (the Deep South and the blues): crossroads hellhounds and their haints
  ['crossroadshound', 'delta', 'Crossroads Hellhound', 'gaunt', 2.5, 0x1e1a18, [17, 19], 4, -103, 59, 18, 14, { corrupt: 1, ccol: C.delta }],
  ['cs_splintercat', 'comstock', 'Sierra Splintercat', 'splintercat', 2.4, 0x5a4a3a, [34, 35], 4, -250, 250, 18, 12, {}],
  ['cs_jackalope', 'comstock', 'Washoe Jackalope', 'jackalope', 0.9, 0x9a8060, [31, 32], 5, 280, 40, 18, 0, {}],
  // the Altamaha (the Deep South and Darien's Highland Scots): the loggers' hidebehind, the Highland spunkie and the kelpie
  ['ar_hidebehind', 'altamaha', 'Altamaha Hidebehind', 'gaunt', 2.4, 0x2a2a22, [44, 45], 4, -60, -190, 18, 13, {}],
  ['ar_spunkie', 'altamaha', 'Darien Spunkie', 'wisp', 0, 0x60ff90, [42, 43], 5, -36, 128, 12, 12, { kind: 'undead' }],
  ['ar_kelpie', 'altamaha', 'Altamaha Kelpie', 'mustang', 1.15, 0x1a2a2a, [46, 47], 3, -250, 78, 10, 13, {}],
  // Death Valley (the Mojave and its prospectors): the jackalope, the hoop snake that bites its tail and rolls, the lechuza
  ['dv_jackalope', 'deathvalley', 'Amargosa Jackalope', 'jackalope', 1.0, 0xb09a70, [51, 52], 5, 130, -170, 18, 0, {}],
  ['dv_hoopsnake', 'deathvalley', 'Mojave Hoop Snake', 'hoopsnake', 3.0, 0x7a5a30, [54, 55], 6, 20, -110, 20, 12, { speed: 1.3 }],
  ['dv_lechuza', 'deathvalley', 'Panamint Lechuza', 'lechuza', 2.4, 0x3a3028, [57, 58], 4, -170, -170, 16, 13, {}],
  ['tommyknocker', 'tombstone', 'Tommyknocker', 'wisp', 0, 0xd8a040, [23, 24], 4, -40, 160, 16, 12, { kind: 'undead' }],
  ['tb_jackalope', 'tombstone', 'Goose Flats Jackalope', 'jackalope', 0.9, 0x9a8060, [21, 22], 5, -60, -200, 18, 0, {}],
  ['tb_hoopsnake', 'tombstone', 'San Pedro Hoop Snake', 'hoopsnake', 2.8, 0x6a5a3a, [24, 25], 4, 280, 100, 18, 12, {}],
  ['crossroadshaint', 'delta', 'Crossroads Haint', 'wraith', 0, 0x6a80e8, [17, 18], 3, 131, -37, 16, 14, { kind: 'undead' }],
];
const MOBS = {};
for (const [id, map, n, model, len, col, lvl, cnt, x, z, r, aggro, ex] of FOLK) {
  const beast = model !== 'wisp' && model !== 'wraith';
  const m = { n, kind: ex.kind || 'beast', lvl, model: beast ? 'wolf' : model, col, speed: ex.speed || 1.1, atk: 2.0, social: 12, aggro, folk: map };
  if (beast) { m.beast = model; m.beastLen = len; }
  if (model === 'wisp') { m.hpMul = 0.7; m.speed = 1.25; }
  for (const k of ['elite', 'corrupt', 'ccol', 'sink', 'hpMul', 'dmgMul']) if (ex[k] != null) m[k] = ex[k];
  MOBS[id] = m;
  W.SPAWNS.push([id, x, z, r, cnt, map]);
  const R = D.REGIONS && D.REGIONS[map]; if (R) (R.spawns = R.spawns || []).push([id, x, z, r, cnt]);
}
Object.assign(D.MOBS, MOBS);
// the old stories already in the zones get the new bodies
if (D.MOBS.rougarou) Object.assign(D.MOBS.rougarou, { beast: 'gaunt', beastLen: 3.0, corrupt: 1, ccol: C.bayou });
for (const id of ['feufollet', 'wisp', 'stormwisp', 'jackomylantern']) if (D.MOBS[id]) D.MOBS[id].model = 'wisp';
if (D.MEAT) for (const id in MOBS) if (MOBS[id].kind === 'beast' && !D.MEAT[id]) D.MEAT[id] = MOBS[id].lvl[0] >= 10 ? 'houndrib' : 'coymeat';
D.FOLK = FOLK.map(f => f[0]);
D.FOLK_MAP = Object.fromEntries(FOLK.map(f => [f[0], f[1]]));

// deeds
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  const ids = FOLK.map(f => f[0]), kills = (ch, id) => (ch.ach && ch.ach.c && ch.ach.c['kill:' + id]) || 0;
  add(['folk_10', 3, 'Tall Tale Teller', 'Put down ten different creatures out of the old stories.', 15, 10, ch => ids.filter(id => kills(ch, id)).length]);
  add(['folk_all', 3, 'Every Word of It True', 'Put down every creature out of the old stories, from the jackalope in the Reach to the crossroads hellhound in the Delta.', 40, ids.length,
    ch => ids.filter(id => kills(ch, id)).length]);
}

if (isNode) module.exports = { FOLK };
})(typeof self !== 'undefined' ? self : this);
