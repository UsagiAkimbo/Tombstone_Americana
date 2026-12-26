// SUNDOWN REACH - 0.58: the Frontier Journal (T), the collections a rider fills as they ride.
// - Keepsakes: every region keeps four curios of its own, things its settlers made, lost, feared or swore by (a
//   ninepin from the Kaatskills and the Headless Horseman's spur, a Cajun Mardi Gras mask and a traiteur's prayer
//   card, a Kensington runestone rubbing and a Swedish troll-cross, a Red River cart pin and a loup-garou's silver
//   bullet, a boo hag's shed skin off the Sea Islands, a witch ball of hair from Little Egypt, a guitar string from
//   the crossroads). They turn up while you gather, fish, skin and fight in that region; a full set pays out and
//   gives you the region's keepsake box, a trinket of your own.
// - Trophy Wall: a place on the wall for each of the 61 families' trophies, filled the first time you skin one.
// - Catch Log: every kind of fish you have landed and the biggest you have weighed, fish of legend included.
// - Bestiary: every creature type and family you have put down, and how many.
// Nothing here goes in your bags: the journal keeps it. Deeds for each collection.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;

// ---------------- keepsakes: [region, set name, [curio, what it is] x4] ----------------
const CUR = [
  ['zone', 'Reach Keepsakes', [['Black Bart\'s Wanted Poster', 'Five hundred dollars, dead or alive. Somebody drew a moustache on it.'], ['Prospector\'s Assay Ledger', 'Every strike in the Reach, and most of them crossed out.'], ['Strongbox Key', 'Off the Saltlick stage. The strongbox was never found.'], ['Devil-Fired Horseshoe', 'Still warm. It has been warm since the Black Noon.']]],
  ['basin', 'Basin Keepsakes', [['Ashfall Hymnal', 'Hymns to something that isn\'t God, in a good hand.'], ['Brimstone Works Pay Token', 'Good for one day\'s wage, payable in hell.'], ['Cinder Gap Miner\'s Lamp', 'It lights itself when the gas comes.'], ['Ember-Priest\'s Censer Chain', 'The links are fused where the coals sat.']]],
  ['phoenix', 'Valley of the Sun Keepsakes', [['Salt River Ferry Token', 'Good for one crossing on Hayden\'s ferry.'], ['Camelback Gold Pan', 'Dented by somebody\'s head, by the look of it.'], ['Mexican Silver Peso of 1867', 'Maximilian\'s face, the year they shot him.'], ['Ojo de Venado', 'A deer\'s-eye seed on a red thread, against the evil eye.']]],
  ['hudson', 'Hudson Valley Keepsakes', [['Kaatskill Ninepin', 'Rip Van Winkle\'s bowling companions left this one behind. You can hear the thunder in it.'], ['The Horseman\'s Spur', 'Found on the Sleepy Hollow bridge. It jingles when nobody is wearing it.'], ['Delftware Tile', 'Blue and white, off a patroon\'s fireplace, painted with a windmill.'], ['Patroon\'s Rent Ledger', 'Every tenant on the manor owed four fat hens a year. Some still do.']]],
  ['bayou', 'Bayou Teche Keepsakes', [['Traiteur\'s Prayer Card', 'A treater\'s prayer for warts, burns and the evil eye. Not to be thanked for.'], ['Rougarou Tooth', 'Off a man who broke Lent seven years running.'], ['Courir de Mardi Gras Mask', 'Wire mesh and a tall capuchon, for begging chickens on horseback.'], ['Feu Follet Lantern Glass', 'A chimney glass that fills with green light over the water.']]],
  ['prairie', 'Illinois Prairie Keepsakes', [['Lincoln-Douglas Broadside', 'Ottawa, 1858. Somebody wrote "the tall one" in the margin.'], ['Joliet Prison Shiv', 'A spoon, filed patient and sharp.'], ['Canal Toll Chit', 'One passage on the Illinois & Michigan Canal, Utica to Joliet.'], ['Fire-Scarred Plowshare', 'The prairie fire went through the field and the share kept its shape.']]],
  ['minnesota', 'Minnesota Frontier Keepsakes', [['Runestone Rubbing', 'Charcoal off a stone near Kensington. The Swedes swear it\'s old. The professors swear it isn\'t.'], ['Dala Horse', 'A red wooden horse from Dalarna, carried across the ocean in a trunk.'], ['Troll-Cross Charm', 'Bent iron, worn at the throat. Trolls can\'t abide it.'], ['Camp Seven Log Hammer', 'Stamps the camp\'s mark into every log sent down the Rum.']]],
  ['georgia', 'Ogeechee Country Keepsakes', [['Bottle-Tree Bottle', 'Cobalt blue, off a bottle tree. Haints crawl in and can\'t get out.'], ['Camp Lawton Carving', 'A soldier\'s name cut into a pine board by a prisoner who didn\'t go home.'], ['Dahlonega Nugget', 'Gold from the hills where the Mint stood.'], ['Asylum Ward Key', 'From the Milledgeville asylum. Nobody will say which ward.']]],
  ['pines', 'Pine Barrens Keepsakes', [['Leeds Devil Hoofprint Cast', 'Plaster from the snow at Leeds Point. Cloven, and two feet apart.'], ['Batsto Glass Bottle', 'Green glass from the Batsto glassworks, blown by a Piney.'], ['Piney Hex Coin', 'A bent penny to keep the Devil off the cranberry bog.'], ['Smuggler\'s Lantern', 'For leading the revenue men astray on the Mullica.']]],
  ['okefenokee', 'Okefenokee Keepsakes', [['Swamper\'s Gator Call', 'A cane tube that grunts like a bull gator. Use with care.'], ['Neverwet Charm', 'Golden club pressed in wax. Keeps the swamp off you, they say.'], ['Moonshiner\'s Copper Coil', 'Off a still sunk in the black water when the revenuers came.'], ['Jack-Lantern Wick', 'The swamp light\'s wick. It never burns down.']]],
  ['redriver', 'Red River Keepsakes', [['Red River Cart Pin', 'A wooden linchpin off a Métis cart. You can hear those carts squeal for miles.'], ['Company Trade Token', 'Good for one made beaver at any Hudson\'s Bay post.'], ['Loup-Garou Silver Bullet', 'Cast from a christening spoon, for the thing that walks on the prairie.'], ['Voyageur\'s Clay Pipe', 'Smoked at every pause on the paddle, which they called a pipe.']]],
  ['lakeshore', 'Lake Michigan Keepsakes', [['Lighthouse Lens Prism', 'A shard of the Fresnel lens from the St. Joseph light.'], ['Drowned Sailor\'s Ring', 'Off a schooner that went down in the gale of \'69.'], ['Vial of Singing Sand', 'It hums when you shake it.'], ['Ore Boat Bell Clapper', 'From a bell that still rings under the lake on stormy nights.']]],
  ['atchafalaya', 'Atchafalaya Keepsakes', [['Saint-Carved Pirogue Paddle', 'Saint Christopher on one blade and Saint Peter on the other, for the trip both ways.'], ['Grunch Tooth', 'The grunch eats travellers on the back roads. Something ate this one.'], ['Steamboat Whistle', 'Off a stern-wheeler that blew its boilers at Morgan City.'], ['Cauchemar\'s Broom Straw', 'Lay a broom across the door and the night hag must count every straw.']]],
  ['bowery', 'Bowery Below Keepsakes', [['Pneumatic Railway Ticket', 'One ride on Beach\'s wind-blown car under Broadway.'], ['Tammany Ballot', 'Voted twice, in two names, both of them dead.'], ['Dead Rabbits Pin', 'A rabbit on a pike, the badge of the Five Points gang.'], ['Gaslight Mantle', 'A lamp mantle that glows with no gas behind it.']]],
  ['seaislands', 'Sea Islands Keepsakes', [['Sweetgrass Basket', 'Coiled sweetgrass and palmetto, the work of a Gullah mother and her grandmother before.'], ['Boo Hag\'s Shed Skin', 'Left on a windowsill while she rode somebody. Salt it.'], ['Wrecker\'s Lantern', 'Tied to a mule\'s head to walk the dunes and lure ships aground.'], ['Blackbeard\'s Doubloon', 'Spanish gold with a bite out of it.']]],
  ['boundary', 'Boundary Waters Keepsakes', [['Ceinture Fléchée Tassel', 'Off a voyageur\'s arrow sash, finger-woven red and blue.'], ['Skyfall Iron Fragment', 'From the iron that came down burning the night of the Black Noon.'], ['Fur Trader\'s Ledger', 'Every pelt from Grand Portage to Lac la Croix, in a cramped hand.'], ['Windbitten Snowshoe', 'Found on the ice with no tracks leading away.']]],
  ['littleegypt', 'Little Egypt Keepsakes', [['Cave-in-Rock Pirate Coin', 'River pirates took it off a flatboat in 1797.'], ['Witch Ball', 'A ball of hair and beeswax. If one hits you, you sicken. This one missed.'], ['Shawneetown Bank Note', 'From the bank that wouldn\'t lend to Chicago. Too far, they said.'], ['Butternut Badge', 'A copper penny cut into a badge. Wear it in Egypt and keep quiet about the war.']]],
  ['comstock', 'Comstock Keepsakes', [['Piper\'s Playbill', 'Madame Vervain in the Last Aria. Nobody who saw it came home.'], ['Enterprise Type Slug', 'A line of lead type from the Territorial Enterprise. It reads BONANZA.'], ['Blue Stuff Specimen', 'Heavy blue clay. The first miners threw it away. It was silver.'], ['Hourglass Faro Chip', 'Gilt and enamel, with a red hourglass on the back. Good at the Gilded Hourglass only.']]],
  ['altamaha', 'Altamaha Keepsakes', [['Tabby Shard', 'Oyster shell set in lime, from a warehouse the war burned in sixty-three. Darien was built of it.'], ['Raftsman\'s Tally Stick', 'A notch for every bend between the Ocmulgee and Darien. Two hundred and eleven notches.'], ['Haint-Blue Chip', 'A flake of paint off a Ridge door frame. Mother Ruth says it still works.'], ['Black-Wax Seal', 'Off a letter to Belle Noire. The crest is an hourglass in a wreath of rice.']]],
  ['deathvalley', 'Death Valley Keepsakes', [['Twenty-Mule Team Bell', 'A brass bell off a lead mule\'s hames. The skinner called her Molly.'], ['Feather of the Morning Star', 'Green and gold and warm to the touch, it fell from the sky over Ubehebe at noon.'], ['Stovepipe Marker', 'A rusted length of stovepipe that once marked the only well for thirty miles.'], ['Cracked Hourglass Shard', 'Black glass from the Red Widow\'s belly. The red sand inside has stopped running.']]],
  ['tombstone', 'Tombstone Keepsakes', [['Bird Cage Faro Chip', 'Ivory, from the table that never closed. The dealer\'s initials are scratched off.'], ['Epitaph Front Page', 'The one about the dark noon. Every other paper laughed.'], ['Horn Silver Specimen', 'Soft enough to cut with a knife. That\'s how you know it\'s rich.'], ['Hourglass Silk Thread', 'Red as a wound and stronger than wire. Arriaga wants more of it.']]],
  ['delta', 'Delta Ruins Keepsakes', [['Crossroads Guitar String', 'Off a guitar that plays better than its owner deserves.'], ['Levee Camp Tally Ticket', 'Good for a day\'s work and a bowl of beans.'], ['Drowned Bell Clapper', 'From the church the river took. It still rings for vespers.'], ['Gambler\'s Marked Card', 'Off a riverboat. The ace of spades, marked three ways.']]],
];
D.CURIO_SETS = {}; D.CURIO = {};
for (const [map, n, list] of CUR) {
  const ids = list.map((c, i) => { const id = 'cu_' + map + '_' + i; D.CURIO[id] = { n: c[0], d: c[1], map }; return id; });
  D.CURIO_SETS[map] = { n, ids, map };
}
const regionName = (map) => (D.REGIONS && D.REGIONS[map] && D.REGIONS[map].n) || (map === 'zone' ? 'Sundown Reach' : map === 'basin' ? 'Brimstone Basin' : map);
const regionHi = (map) => (D.REGIONS && D.REGIONS[map] && D.REGIONS[map].lvl ? D.REGIONS[map].lvl[1] : map === 'basin' ? 20 : 10);

const jr = (ch) => { if (!ch.jr || typeof ch.jr !== 'object') ch.jr = {}; const j = ch.jr; j.cu = j.cu || {}; j.tr = j.tr || {}; j.k = j.k || {}; j.t = j.t || {}; j.box = j.box || {}; return j; };
D.journal = jr;
function findCurio(w, p, map, ch0) {
  const set = D.CURIO_SETS[map]; if (!set || w.rand() >= ch0) return;
  const j = jr(p.ch), left = set.ids.filter(id => !j.cu[id]); if (!left.length) return;
  const id = left[Math.floor(w.rand() * left.length)], C = D.CURIO[id];
  j.cu[id] = Math.round(w.t) || 1;
  const have = set.ids.filter(i => j.cu[i]).length;
  w.ev({ e: 'loot', to: p.id, txt: 'Journal: you found ' + C.n + ' (' + set.n + ' ' + have + '/' + set.ids.length + ').', q: 3 });
  w.ev({ e: 'journal', to: p.id, k: 'curio', id });
  World.fire && World.fire(w, p, 'curio', map);
  if (have === set.ids.length && !j.box[map]) {   // a full set: money and the region's keepsake box
    j.box[map] = 1;
    const lvl = Math.min(20, regionHi(map)), money = 400 + lvl * 120;
    p.ch.money += money;
    const it = D.makeItem(w.rand, lvl, 2, 'trinket', p.cls, null, { bind: 'bop' }); it.n = set.n.replace('Keepsakes', 'Keepsake Box'); it.k = 'gear';
    w.give(p, it, true);
    w.ev({ e: 'loot', to: p.id, txt: 'You complete ' + set.n + '! ' + D.money(money) + ' and the ' + it.n + '.', q: 4 });
    World.fire && World.fire(w, p, 'curioset', map);
  }
}
World.gatherHooks = World.gatherHooks || []; World.gatherHooks.push((w, p, t) => findCurio(w, p, t.map, 0.025));
World.fishHooks = World.fishHooks || []; World.fishHooks.push((w, p, got, map, pool) => findCurio(w, p, map, pool ? 0.06 : 0.035));
World.skinHooks = World.skinHooks || []; World.skinHooks.push((w, p, m, F, tro) => {
  findCurio(w, p, m.map, 0.015);
  if (F && tro) { const j = jr(p.ch); if (!j.tr[F.id]) { j.tr[F.id] = 1; World.fire && World.fire(w, p, 'newtrophy', F.id); w.ev({ e: 'journal', to: p.id, k: 'trophy', id: F.id }); } }
});
// the bestiary: what you put down, by family and by type; folk and the dead sometimes carry a region's curio
World.killHooks.push(function (w, m) {
  if (!m.def || !m.lootedBy || m.inst) return;
  const F = D.mobFamily ? D.mobFamily(m.ty) : null, T = D.creatureType ? D.creatureType(m.ty) : null;
  for (const id of new Set(m.lootedBy)) {
    const p = w.ents.get(id); if (!p || p.bot || !p.ch || !w.same(p, m)) continue;
    const j = jr(p.ch);
    if (T) j.t[T] = Math.min(99999, (j.t[T] || 0) + 1);
    if (F) { const first = !j.k[F.id]; j.k[F.id] = Math.min(99999, (j.k[F.id] || 0) + 1); if (first) { World.fire && World.fire(w, p, 'newfamily', F.id); w.ev({ e: 'journal', to: p.id, k: 'family', id: F.id }); } }
    if (m.def.kind === 'human' || m.def.kind === 'undead') findCurio(w, p, m.map, m.def.elite || m.def.boss ? 0.05 : 0.01);
  }
});
World.meHooks = World.meHooks || [];
World.meHooks.push(function (w, p, me) { const j = jr(p.ch); me.jr = { cu: j.cu, tr: j.tr, k: j.k, t: j.t, box: j.box }; });

// ---------------- deeds ----------------
if (D.ACH_BY) {
  const add = (id, cat, n, d, pts, need, how) => { if (D.ACH_BY[id]) return; const A = { id, cat, n, d, pts, need, how }; D.ACH.push(A); D.ACH_BY[id] = A; D.ACH_TOTAL += pts; };
  add('curio10', 2, 'Magpie', 'Find 10 keepsakes for your journal.', 10, 10, 'curio:*');
  add('curio40', 2, 'Cabinet of Curiosities', 'Find 40 keepsakes.', 20, 40, 'curio:*');
  add('curioall', 2, 'The Whole Frontier in a Trunk', 'Find all ' + Object.keys(D.CURIO).length + ' keepsakes.', 50, Object.keys(D.CURIO).length, 'curio:*');
  add('curioset1', 2, 'Folklorist', 'Complete a region\'s keepsakes.', 10, 1, 'curioset:*');
  add('curioset6', 2, 'Collector of Tales', 'Complete the keepsakes of 6 regions.', 25, 6, 'curioset:*');
  add('trwall20', 6, 'Trophy Room', 'Hang 20 different trophies on your wall.', 15, 20, 'newtrophy:*');
  add('trwall61', 6, 'Great Hall of the Frontier', 'Hang a trophy from every one of the 61 families.', 50, 61, 'newtrophy:*');
  add('fam30', 3, 'Naturalist', 'Put down creatures of 30 different families.', 15, 30, 'newfamily:*');
  add('fam61', 3, 'Audubon With a Rifle', 'Put down creatures of all 61 families.', 40, 61, 'newfamily:*');
}

if (typeof module !== 'undefined' && module.exports) module.exports = { CUR };
})(typeof self !== 'undefined' ? self : this);
