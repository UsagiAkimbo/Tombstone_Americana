// TOMBSTONE: AMERICANA - townsfolk indoors (0.72.1). Many town NPCs stood out in the street in front of the building
// they work or live in. This moves each of them just inside that building (behind the front wall, facing the door)
// and flags the building as needing an interior, with the kind of room it should get (which shop, or a home where a
// home fits the place better). Rooms are built later; until then a moved NPC is reached from the doorway: the name
// plate and quest mark still show over the door, clicking there picks them, and every talk, shop and quest range
// (8 yards or more) reaches from the street. Loaded after every town and region, before the world is made.
// The list of flagged buildings is W.INTERIOR_NEEDS (docs/INTERIORS.md is made from it by tools/interiors-doc.js).
'use strict';
(function (root) {
const isNode = typeof module !== 'undefined' && module.exports;
const S = isNode ? require('./sim.js') : { D: root.WWD, W: root.WWW };
const D = S.D, W = S.W;

const GAP = 4.5;      // an NPC this close to a building's wall, outside it, is standing in front of it
const INSET = 1.5;    // how far inside the front wall a moved NPC stands
// buildings you can't go into: their people stay where they are
const NOT_A_ROOM = new Set(['ruin', 'tent', 'wagon', 'tower', 'headframe', 'watertower', 'monstump', 'furnace', 'elevator', 'gatehouse', 'capitolwork']);
// houses: a person here who isn't running a business is at home
const HOMES = new Set(['house', 'shack', 'cabin', 'cottage', 'mansion', 'brownstone', 'tenement', 'frame', 'brickrow', 'creole', 'creolebig', 'raised', 'dutch', 'brick']);
const RY = { e: Math.PI / 2, w: -Math.PI / 2, s: 0, n: Math.PI };   // facing out of each wall
// people whose work is the street itself stay outside (and the street's ambience: fiddlers, storytellers, drummers, marked amb)
const STREET = /\b(city watch|policeman|patrolman|newsboy|organ grinder|sentry|picket|crier|bootblack|lookout|sentinel|street|guard)\b/i;
// what room a building needs (first match wins). Business words in the building's own name come first, then words
// that make it somebody's home, then the building's kind, then what the people there do.
const TYPES = [
  [/\btrading post\b/i, 'Trading post'],
  [/\barena\b/i, 'Arena office'],
  [/\b(trades hall|mechanics'? (hall|institute)|workshops)\b/i, 'Trade hall'],
  [/\bmess (hall|barn|house|tent)\b|\bcook ?shack\b|\bchuck/i, 'Eatery'],
  [/\bmachine shop\b/i, 'Works'],
  [/\b(praise house|church|chapel|mission|cathedral|tabernacle|temple|meeting ?house|synagogue)\b/i, 'Church'],
  [/smith(y|ing)?\b|\bforge\b|farrier|\banvil/i, 'Smithy'],
  [/gunsmith|gun shop|\barmor(y|er)\b|\barms\b/i, 'Gunsmith'],
  [/\b(bank|exchange|vault|treasury)\b/i, 'Bank'],
  [/\b(saloon|tavern|cantina|barroom|whiskey|beer hall|ale house|grog)\b/i, 'Saloon'],
  [/\b(hotel|boarding|inn|innkeeper|lodging|hostel)\b/i, 'Inn'],
  [/\b(stable|barn|livery|mule|corral|stock ?yard|wrangler|teamster|drover)s?\b/i, 'Stable'],
  [/\b(priest|preacher|reverend|pastor|padre|rabbi|nun|chaplain)\b/i, 'Church'],
  [/\b(sheriff|marshal|jail|prison|constable|police|precinct|deputy|ranger)s?\b/i, 'Sheriff\'s office'],
  [/\b(court|courthouse|judge|capitol|city hall|cabildo|governor|mayor|senate|legislature|congress)\b/i, 'Government hall'],
  [/\b(landing|wharf|dock|pier|ferry|wharfinger|lugger|steamer|steamboat|pilots?'?)\b/i, 'Landing office'],
  [/\b(station|depot|railroad|railway|stage|conductor|ticket|telegraph)\b/i, 'Station'],
  [/\b(post office|postmaster|postmistress|post|mail|letters|assay|assayer)\b/i, 'Post and assay office'],
  [/\b(doctor|dr\.|surgeon|apothecary|druggist|drug|physician|nurse|hospital|infirmary|medic|herbalist|laboratory|sanitary)\b/i, 'Doctor\'s office'],
  [/\b(tailor|clothier|dressmaker|dress|milliner|hatter|seamstress|wardrobe|haberdasher)\b/i, 'Clothier'],
  [/\b(bakery|butcher|grocer|market|cafe|caf\u00e9|cook|cookee|kitchen|restaurant|eatery|food|candy|confectioner)\b/i, 'Eatery'],
  [/\b(school|teacher|schoolmarm|library|librarian|museum|academy|college|seminary)\b/i, 'School or library'],
  [/\b(newspaper|printer|press|gazette|epitaph|enterprise|dispatch|news)\b/i, 'Newspaper office'],
  [/\b(barber|bathhouse|baths)\b/i, 'Barber and baths'],
  [/\b(undertaker|coffin|mortician)\b/i, 'Undertaker'],
  [/\b(store|mercantile|general|outfitter|trading|supply|supplies|goods|emporium|shop|merchant|quartermaster|sutler|peddler|vendor|sundries)\b/i, 'General store'],
  [/\b(warehouse|mill|sawmill|factory|works|foundry|ironworks|shipyard|cannery|brewery|tannery|kiln|refinery|still|smokehouse|shed|hoist|gasworks|boat ?shed)\b/i, 'Works'],
  [/\b(opera house|theater|theatre|music hall)\b/i, 'Theater'],
  [/\b(trainer|teaches|workshop|artisan)\b/i, 'Workshop'],
  [/\b(office|agent|agency|company|bureau|hall|club|lodge|union|society|consul|customs|secret service|levee|recorder|survey|engineer|land office|committee)\b/i, 'Office'],
];
const HOME_WORDS = /\b(house|home|homestead|cabin|claim|cottage|dwelling|shanty|bunkhouse|mansion|camp|grove|farm|quarters|plantation|place)\b/i;
// a kind that says plainly what it is wins over what the people there do
const KIND_FIRST = { saloon: 'Saloon', hotel: 'Inn', inn: 'Inn', bank: 'Bank', exchange: 'Bank', stable: 'Stable', barn: 'Stable', church: 'Church', chapel: 'Church',
  dutchchurch: 'Church', cathedral1: 'Church', cathedral3: 'Church', trinity: 'Church', temple: 'Church', sheriff: 'Sheriff\'s office', prison: 'Sheriff\'s office',
  courthouse: 'Government hall', cityhall: 'Government hall', capitol: 'Government hall', cabildo: 'Government hall', gothcap: 'Government hall', domecap: 'Government hall',
  station: 'Station', depot: 'Station', grandcentral: 'Station', smithy: 'Smithy', school: 'School or library', cafe: 'Eatery', market: 'Eatery' };
const KIND_LAST = { store: 'General store', shopfront: 'General store', castiron: 'General store', trades: 'Trade hall', office: 'Office', hall: 'Office',
  warehouse: 'Works', sawmill: 'Works', mill: 'Works', ironworks: 'Works', shed: 'Works', blockhouse: 'Fort', castle: 'Fort', redcastle: 'Fort', adobe: 'Office' };

function interiorType(B, npcs) {
  const kind = B[5], label = B[6] || '', titles = npcs.map(n => n.t || '');
  if (npcs.some(n => (D.BANKERS || []).includes(n.id))) return 'Bank';
  if (npcs.some(n => (D.AUCTIONEERS || []).includes(n.id))) return 'Trading post';
  // "Customs House" is an office, "Palmer House" (a hotel) an inn, "Haskell House" a home
  // a plain word like Hall or Office in the name gives way to a kind that says more (Voyageurs' Hall is an inn)
  if (label) for (const [re, t] of TYPES) if (re.test(label)) return t === 'Office' && KIND_FIRST[kind] ? KIND_FIRST[kind] : t;
  if (KIND_FIRST[kind]) return KIND_FIRST[kind];
  if (HOME_WORDS.test(label) && (HOMES.has(kind) || !label.match(/opera|canoe/i))) return 'Home';
  const trade = titles.find(t => TYPES.some(([re]) => re.test(t)));
  if (trade) for (const [re, t] of TYPES) if (re.test(trade)) return t;
  if (KIND_LAST[kind]) return KIND_LAST[kind];
  return HOMES.has(kind) ? 'Home' : 'Office';
}

// every map's buildings: the Reach and the Basin, then each region
function buildingLists() {
  const L = {};
  if (W.BUILDINGS) L.zone = W.BUILDINGS;
  if (W.BASIN_BUILDINGS) L.basin = W.BASIN_BUILDINGS;
  for (const id in D.REGIONS || {}) if (D.REGIONS[id].buildings) L[id] = D.REGIONS[id].buildings;
  return L;
}
// the building a point stands in front of (within GAP of a wall, outside it), and which wall
function frontOf(list, x, z) {
  let best = null;
  list.forEach((B, i) => {
    if (NOT_A_ROOM.has(B[5])) return;
    const x0 = B[0] - B[2] / 2, x1 = B[0] + B[2] / 2, z0 = B[1] - B[3] / 2, z1 = B[1] + B[3] / 2;
    if (x > x0 && x < x1 && z > z0 && z < z1) { best = { B, i, face: null, gap: -1 }; return; }   // already inside
    if (best && best.gap < 0) return;
    const dx = Math.max(x0 - x, 0, x - x1), dz = Math.max(z0 - z, 0, z - z1), gap = Math.hypot(dx, dz);
    if (gap > GAP || (best && gap >= best.gap)) return;
    // only straight in front of a wall (not off a corner)
    const face = dx > 0 && dz > 0 ? null : dx > 0 ? (x < x0 ? 'w' : 'e') : (z < z0 ? 'n' : 's');
    if (face) best = { B, i, face, gap };
  });
  return best && best.face ? best : null;
}
// a spot just inside the wall, opposite where the NPC stood
function insideSpot(B, face, x, z) {
  const hx = B[2] / 2, hz = B[3] / 2, inx = Math.max(0, Math.min(INSET, hx - 0.6)), inz = Math.max(0, Math.min(INSET, hz - 0.6));
  const cx = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const lx = cx(x, B[0] - hx + 0.8, B[0] + hx - 0.8), lz = cx(z, B[1] - hz + 0.8, B[1] + hz - 0.8);
  if (face === 'n') return [lx, B[1] - hz + inz];
  if (face === 's') return [lx, B[1] + hz - inz];
  if (face === 'w') return [B[0] - hx + inx, lz];
  return [B[0] + hx - inx, lz];
}

const L = buildingLists(), needs = [], byKey = new Map(), elsewhere = [];
W.INTERIOR_NEEDS = needs; W.INTERIOR_ELSEWHERE = elsewhere;
// 1. who stands in front of which building
const groups = new Map();
for (const n of W.NPCS) {
  const map = n.map || 'zone', list = L[map];
  if (!list || n.indoors || n.outdoors || n.amb || n.hidden || n.hol || n.carn || typeof n.x !== 'number' || typeof n.z !== 'number') continue;
  if (STREET.test(n.t || '') || STREET.test(n.n || '')) continue;
  const f = frontOf(list, n.x, n.z); if (!f) continue;
  const key = map + ':' + f.i; let g = groups.get(key);
  if (!g) groups.set(key, g = { map, f, npcs: [] });
  g.npcs.push({ n, face: f.face });
}
// what a person's own title says their trade is (null when it names none)
const tradeOf = (n) => { for (const [re, t] of TYPES) if (re.test(n.t || '')) return t; return null; };
const LOOSE = new Set(['Office', 'Home', 'Workshop']);   // trades that fit in any building
// trades that share a building well
const KIN = [['Sheriff\'s office', 'Government hall'], ['Smithy', 'Works', 'Gunsmith'], ['Landing office', 'Works', 'Station'], ['Trading post', 'Bank', 'General store'], ['Inn', 'Saloon', 'Eatery']];
// 2. the room each building needs, and who goes in. Someone whose title names another trade (an innkeeper by the
// depot) is waiting for their own building, so they stay out front and are listed in docs/INTERIORS.md.
for (const [key, g] of groups) {
  const B = L[g.map][g.f.i];
  let type = interiorType(B, g.npcs.map(x => x.n));
  const fits = (n) => {
    const t = tradeOf(n), lab = (B[6] || '').toLowerCase(), tl = (n.t || '').toLowerCase();
    if (!t || LOOSE.has(t) || t === type || KIN.some(g => g.includes(t) && g.includes(type))) return true;
    if (lab && (tl.includes(lab) || lab.includes(tl))) return true;                       // their title is this building's name
    if ((type === 'Trade hall' || type === 'Workshop') && /teaches|trainer/i.test(tl)) return true;   // craft trainers belong in a trades hall
    if (type === 'Home') return !n.vendor;                                                 // anyone but a shopkeeper can be at home
    return LOOSE.has(type) && !(n.vendor || n.quest);
  };
  const goIn = g.npcs.filter(x => fits(x.n)), stay = g.npcs.filter(x => !fits(x.n));
  for (const x of stay) elsewhere.push({ map: g.map, id: x.n.id, n: x.n.n, t: x.n.t || '', by: B[6] || B[5], wants: tradeOf(x.n) });
  if (!goIn.length) continue;
  if (goIn.length !== g.npcs.length) type = interiorType(B, goIn.map(x => x.n));
  // in the walk-in towns (the Reach and the Basin) a building that already has rooms takes them onto its floor
  const hall = W.HALLS && (W.HALLS[g.map] || []).find(h => h.idx === g.f.i);
  const moved = [];
  for (const { n, face } of goIn) {
    let [x, z] = insideSpot(B, face, n.x, n.z);
    if (hall && W.blocked) {
      let ok = !W.blocked(x, z, 0.5, g.map);
      for (let k = 1; !ok && k <= 6; k++) { const t = k * 0.75, p = face === 'n' ? [x, z + t] : face === 's' ? [x, z - t] : face === 'w' ? [x + t, z] : [x - t, z]; if (!W.blocked(p[0], p[1], 0.5, g.map)) { [x, z] = p; ok = true; } }
      if (!ok) continue;   // no free floor by the door: leave them out front
    }
    n.from = { x: n.x, z: n.z };   // where they stood (for the docs and the tests)
    n.x = Math.round(x * 100) / 100; n.z = Math.round(z * 100) / 100; n.ry = RY[face]; n.inside = { map: g.map, b: g.f.i };
    if (hall) n.indoors = true;
    moved.push({ id: n.id, n: n.n, t: n.t || '' });
  }
  if (!moved.length) continue;
  const rec = { map: g.map, i: g.f.i, label: B[6] || '', kind: B[5], x: B[0], z: B[1], hasRooms: !!hall, type, npcs: moved };
  B.interior = hall ? null : type; B.needsInterior = !hall;
  byKey.set(key, rec); needs.push(rec);
}
W.interiorOf = (map, i) => byKey.get(map + ':' + i) || null;

if (isNode) module.exports = W;
})(typeof self !== 'undefined' ? self : this);
