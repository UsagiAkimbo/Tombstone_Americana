// SUNDOWN REACH - 0.60: the item list, built at the size of World of Warcraft's, and the look of every item.
// - WoW's database runs past 116,000 items, most of them the same few thousand models in other colours, at other
//   levels and with other "of the ..." suffixes. Sundown Reach's list is built the same way: every armour, weapon,
//   duster, bandana, ring and trinket base (240 of them) comes in every level from 1 to 20, in Common, Uncommon,
//   Rare and Epic, with every suffix its quality allows, each in its own finish (Buckskin, Oxblood, Gingham, Blued
//   Iron, Walnut...). Each item has an id, a fixed name and fixed stats, and the loot that drops is the same list:
//   a level 7 Uncommon Oxblood Stetson of the Hawk is item 1234 wherever it comes from.
// - General items (junk, trade goods, food, fish, tonics, keepsakes, plans) are listed beside it; every bestiary
//   family drops its own junk.
// - Every item has a look: the hat, shoulders, chest, sleeves, gloves, belt, trousers, boots, duster, bandana and
//   weapons a rider wears are drawn on the player's body (js/human.js), painted in the item's finish.
// - Capes are gone: the back slot holds Dusters, and the neck slot holds Bandanas as well as bolos and medallions.
(function (root) {
'use strict';
const D = (typeof require === 'function' && typeof module !== 'undefined') ? require('./data.js') : root.WWD;
if (D.CATALOG) return;

// ---------------- the bases, with the model or style each one is drawn with ----------------
// [name, look]: hats name a hat model, shoulders a shoulder model, the rest a painting style on the body
const B = {
  head: {
    cloth: [['Bowler', 'bowler'], ['Top Hat', 'tophat'], ['Parson\'s Hat', 'flatbrim'], ['Flat Cap', 'flatcap'], ['Straw Boater', 'straw'], ['Sun Bonnet', 'bonnet'], ['Rebozo', 'rebozo'], ['Forage Cap', 'kepi']],
    leather: [['Stetson', 'stetson'], ['Slouch Hat', 'slouch'], ['High-Crown Hat', 'highcrown'], ['Sombrero', 'sombrero'], ['Coonskin Cap', 'fur'], ['Flat-Brim Hat', 'flatbrim']],
    studded: [['Ranger Hat', 'highcrown'], ['Studded Stetson', 'stetson'], ['Hardee Hat', 'hardee'], ['Studded Slouch Hat', 'slouch']],
    iron: [['Iron Brim', 'ironhelm'], ['Iron Helm', 'ironhelm'], ['Pot Helm', 'ironhelm'], ['Barred Helm', 'ironhelm']],
  },
  shoulders: {
    cloth: [['Mantle', 'mantle'], ['Shawl', 'mantle'], ['Capelet', 'mantle']],
    leather: [['Shoulder Cape', 'pads'], ['Buckskin Shoulders', 'fringe'], ['Fringed Yoke', 'fringe']],
    studded: [['Studded Spaulders', 'studded'], ['Riveted Shoulders', 'studded'], ['Cavalry Epaulets', 'epaulet']],
    iron: [['Iron Pauldrons', 'pauldron'], ['Plate Spaulders', 'pauldron'], ['Boiler Pauldrons', 'pauldron']],
  },
  chest: {
    cloth: [['Frock Coat', 'frock'], ['Vestments', 'robe'], ['Waistcoat', 'vest'], ['Calico Shirt', 'shirt'], ['Prairie Dress', 'dress'], ['Preacher\'s Robe', 'robe'], ['Smock', 'smock']],
    leather: [['Riding Jacket', 'jacket'], ['Buckskin Jacket', 'fringejacket'], ['Hunting Shirt', 'huntshirt'], ['Vaquero Jacket', 'vaquero']],
    studded: [['Studded Jerkin', 'jerkin'], ['Brigandine Vest', 'brig'], ['Cartridge Vest', 'bandolier'], ['Studded Coat', 'jerkin']],
    iron: [['Plate Vest', 'plate'], ['Iron Breastplate', 'plate'], ['Boiler Plate', 'boiler'], ['Scale Vest', 'scale']],
  },
  wrist: {
    cloth: [['Cuffs', 'cuffs'], ['Sleeve Garters', 'garters'], ['Lace Cuffs', 'cuffs']],
    leather: [['Bracers', 'bracers'], ['Wrist Wraps', 'wraps'], ['Quilled Cuffs', 'quill']],
    studded: [['Studded Bracers', 'sbracers'], ['Riveted Cuffs', 'sbracers']],
    iron: [['Iron Vambraces', 'vambrace'], ['Plate Bracers', 'vambrace']],
  },
  hands: {
    cloth: [['Wraps', 'wraps'], ['Silk Gloves', 'gloves'], ['Fingerless Mitts', 'mitts']],
    leather: [['Gloves', 'gloves'], ['Riding Gloves', 'gloves'], ['Roping Gloves', 'gauntlet']],
    studded: [['Studded Gloves', 'sgloves'], ['Studded Gauntlets', 'gauntlet']],
    iron: [['Gauntlets', 'igauntlet'], ['Iron Knuckles', 'igloves'], ['Plate Gauntlets', 'igauntlet']],
  },
  waist: {
    cloth: [['Sash', 'sash'], ['Cord Belt', 'cord'], ['Cummerbund', 'sash']],
    leather: [['Gun Belt', 'gunbelt'], ['Buckskin Belt', 'belt'], ['Concho Belt', 'concho']],
    studded: [['Cartridge Belt', 'cartridge'], ['Studded Girdle', 'belt']],
    iron: [['Iron Girdle', 'girdle'], ['Plate Belt', 'girdle']],
  },
  legs: {
    cloth: [['Trousers', 'trousers'], ['Linen Pants', 'trousers'], ['Striped Trousers', 'stripes'], ['Prairie Skirt', 'skirt']],
    leather: [['Chaps', 'chaps'], ['Riding Breeches', 'breeches'], ['Buckskin Leggings', 'leggings']],
    studded: [['Studded Chaps', 'chaps'], ['Riveted Leggings', 'leggings'], ['Cavalry Trousers', 'cavalry']],
    iron: [['Iron Greaves', 'greaves'], ['Plate Leggings', 'greaves'], ['Boiler Leggings', 'greaves']],
  },
  feet: {
    cloth: [['Moccasins', 'moccasins'], ['Town Shoes', 'shoes'], ['Spats', 'spats']],
    leather: [['Boots', 'boots'], ['Trail Boots', 'boots'], ['Cavalry Boots', 'tallboots'], ['Riding Boots', 'tallboots']],
    studded: [['Spurred Boots', 'spurred'], ['Studded Boots', 'tallboots'], ['Cowhand Boots', 'spurred']],
    iron: [['Iron Sabatons', 'sabatons'], ['Plated Boots', 'sabatons'], ['Steel-Toe Boots', 'tallboots']],
  },
  back: [['Duster', 'duster'], ['Long Duster', 'duster'], ['Oilskin Slicker', 'slicker'], ['Linen Duster', 'duster'], ['Cavalry Greatcoat', 'greatcoat'],
    ['Buffalo Coat', 'buffalo'], ['Caped Greatcoat', 'greatcoat'], ['Frock Duster', 'duster'], ['Canvas Duster', 'duster']],
  neck: [['Bolo Tie', 'bolo'], ['Medallion', 'medallion'], ['Bear-Claw Necklace', 'claws'], ['Locket', 'medallion'], ['String Tie', 'bolo'], ['Silver Cross', 'medallion']],
  finger: [['Ring', ''], ['Signet Ring', ''], ['Band', ''], ['Horseshoe-Nail Ring', ''], ['Silver Band', ''], ['Turquoise Ring', ''], ['Wedding Band', ''], ['Skull Ring', '']],
  trinket: [['Charm', ''], ['Pocketwatch', ''], ['Rosary', ''], ['Star Badge', ''], ['Lucky Die', ''], ['Vial of Holy Water', ''], ['Rabbit\'s Foot', ''], ['Silver Bullet', ''], ['Tintype', ''], ['Compass', '']],
  held: [['Pocket Bible', 'bible'], ['Hip Flask', 'flask'], ['Spyglass', 'spyglass'], ['Deck of Cards', 'cards'], ['Ledger', 'bible'], ['Hymnal', 'bible'], ['Almanac', 'bible'], ['Derringer', 'pistol']],
  shield: [['Iron Shield', 'shield'], ['Riot Shield', 'riot'], ['Boiler-Plate Shield', 'shield'], ['Cavalry Buckler', 'shield']],
};
const W = {
  warden: [['Scattergun', 'shotgun'], ['Coach Gun', 'coachgun'], ['Breaching Gun', 'breachgun'], ['Trench Gun', 'trenchgun']],
  gunslinger: [['Revolver', 'revolver'], ['Peacemaker', 'revolver'], ['Long Iron', 'longiron'], ['Navy Colt', 'navy']],
  lamplighter: [['Lantern', 'lantern'], ['Censer', 'censer'], ['Signal Lamp', 'signallamp'], ['Ship\'s Lamp', 'shiplamp']],
  hexer: [['Hex Doll', 'hexdoll'], ['Bone Fetish', 'bonefetish'], ['Raven Staff', 'ravenstaff'], ['Gris-Gris Bag', 'grisgris']],
  drifter: [['Bowie Knife', 'bowie'], ['Tomahawk', 'tomahawk'], ['Twin Blades', 'twinblades'], ['Cane Knife', 'caneknife']],
  usoldier: [['Springfield Rifle-Musket', 'rifle'], ['Spencer Carbine', 'carbine'], ['Henry Rifle', 'repeater'], ['Burnside Carbine', 'carbine']],
  csoldier: [['Enfield Rifle-Musket', 'enfield'], ['Whitworth Rifle', 'whitworth'], ['Sharps Carbine', 'sharps'], ['Richmond Rifle', 'rifle']],
  madsci: [['Galvanic Rod', 'galvrod'], ['Tesla Gauntlet', 'teslagauntlet'], ['Leyden Staff', 'leydenstaff'], ['Voltaic Rod', 'voltaicrod']],
};
// the bases loot draws from (names only, the way items.js uses them)
for (const s of ['head', 'shoulders', 'chest', 'wrist', 'hands', 'waist', 'legs', 'feet']) for (const at in B[s]) D.BASES[s][at] = B[s][at].map(x => x[0]);
for (const s of ['back', 'neck', 'finger', 'trinket', 'held', 'shield']) D.BASES[s] = B[s].map(x => x[0]);
for (const c in W) if (D.WEAPONS[c]) D.WEAPONS[c] = W[c].map(x => x[0]);
D.SLOT_NAMES.back = 'Duster';   // WoW's capes, worn as dusters
// 0.60 WoW's tabard slot holds the bandana: no stats, all show. Its colours say who you ride with: your gang, your side
// or your homeland, as a WoW tabard shows a guild or a faction.
D.SLOT_FITS.tabard = ['tabard']; D.SLOT_NAMES.tabard = 'Bandana';

// what each base looks like, and the old names from before 0.60
const LOOK = {};
for (const s in B) { if (Array.isArray(B[s])) for (const [n, l] of B[s]) LOOK[n] = l; else for (const at in B[s]) for (const [n, l] of B[s][at]) LOOK[n] = l; }
for (const c in W) for (const [n, l] of W[c]) LOOK[n] = l;
Object.assign(LOOK, { Duster: 'duster', 'Poncho': 'duster', 'Serape': 'duster', 'Trail Cloak': 'duster', 'Bedroll Cape': 'duster', 'Springfield Rifle-Musket': 'rifle' });
D.BASE_LOOK = LOOK;

// ---------------- finishes: the material and colour of each item, which also names it ----------------
// [name, colour, second colour, pattern]
const FIN = {
  felt: [['Sand', '#b39b78', '#4a3a28', 'felt'], ['Silverbelly', '#cbc2ae', '#3a3028', 'felt'], ['Chocolate', '#4c3424', '#1e1612', 'felt'], ['Black', '#262222', '#7a2a22', 'felt'],
    ['Pecan', '#7c5836', '#2a1e14', 'felt'], ['Slate', '#5c5c60', '#1e1e20', 'felt'], ['Oxblood', '#5c2622', '#c8a050', 'felt'], ['Fawn', '#a4825c', '#5a3a22', 'felt']],
  cloth: [['Linen', '#d6cdb8', '#8a7a5a', 'weave'], ['Gingham', '#5a78ac', '#e8e4dc', 'check'], ['Calico', '#a6483a', '#e8d8b0', 'dots'], ['Broadcloth', '#2e2e36', '#8a8a92', 'weave'],
    ['Tweed', '#6c5c48', '#3a3026', 'tweed'], ['Velvet', '#4c1c30', '#c8a050', 'weave'], ['Chambray', '#5e7a9a', '#2e3a4a', 'weave'], ['Plaid', '#7c2c24', '#1e2a22', 'plaid'],
    ['Muslin', '#e2dac8', '#a89878', 'weave'], ['Pinstripe', '#32363e', '#a8a8b0', 'stripe'], ['Butternut', '#94743e', '#4a3a22', 'weave'], ['Indigo', '#26345a', '#c8c0a8', 'weave']],
  leather: [['Buckskin', '#b08a5a', '#5a3e22', 'suede'], ['Rawhide', '#c6a676', '#6a4a2a', 'hide'], ['Oxblood', '#5c2018', '#c8a050', 'leather'], ['Saddle', '#8c5a2c', '#3a2414', 'leather'],
    ['Black', '#26221f', '#b0a890', 'leather'], ['Smoked', '#6a4a32', '#2a1e14', 'suede'], ['Tooled', '#7c4a26', '#d0a050', 'tooled'], ['Russet', '#94502a', '#3a2010', 'leather']],
  iron: [['Iron', '#727480', '#3a3a40', 'plate'], ['Blued', '#3e4c68', '#a0a8b8', 'plate'], ['Blackened', '#2c2c30', '#8a6a3a', 'plate'], ['Bright', '#a8aab4', '#5a5c64', 'plate'],
    ['Riveted', '#5c5e64', '#b8a060', 'rivet'], ['Brimstone', '#4c2c24', '#ff7a2a', 'plate']],
  coat: [['Dun', '#9a8462', '#4a3a28', 'canvas'], ['Oilskin', '#4c4434', '#2a2418', 'oilskin'], ['Bone', '#cfc2a2', '#6a5a40', 'canvas'], ['Charcoal', '#3c3a38', '#1e1c1a', 'wool'],
    ['Tan', '#a8885c', '#4a3420', 'canvas'], ['Union Blue', '#2e3c5c', '#c8a050', 'wool'], ['Butternut', '#8c6c3c', '#3a2a18', 'wool'], ['Black', '#222020', '#6a6a6a', 'oilskin'], ['Rust', '#7c4428', '#2e1a10', 'canvas']],
  kerchief: [['Red', '#a82a20', '#e8e0d0', 'paisley'], ['Indigo', '#24366c', '#e8e0d0', 'paisley'], ['Black', '#201e1e', '#b8b0a0', 'plain'], ['Green', '#305c34', '#d8d0b0', 'paisley'],
    ['Yellow', '#c29c2c', '#4a2a14', 'plain'], ['White', '#e2ded2', '#5a5a5a', 'plain'], ['Turkey Red', '#b2321e', '#1e1a18', 'paisley'], ['Blue', '#3a64a0', '#e8e0d0', 'dots'],
    ['Brown', '#5c3a22', '#d8c8a0', 'paisley'], ['Orange', '#c0602a', '#2a1a10', 'dots'], ['Grey', '#6a6a6a', '#e0e0e0', 'check'], ['Purple', '#4a2a5a', '#d8c8a0', 'paisley']],
  metal: [['Brass', '#ba9242', '#6a4a1a', 'metal'], ['Silver', '#c2c2ca', '#6a6a72', 'metal'], ['Copper', '#b26c3c', '#5a3018', 'metal'], ['Gold', '#d8b244', '#7a5a14', 'metal'],
    ['Pewter', '#8c8c92', '#4a4a50', 'metal'], ['Turquoise', '#3aa8a0', '#c2c2ca', 'stone']],
  wood: [['Walnut', '#5c3c24', '#6a6c74', 'wood'], ['Maple', '#aa7840', '#4a4c54', 'wood'], ['Hickory', '#7c5c38', '#2e2e34', 'wood'], ['Ebony', '#261e1a', '#c2c2ca', 'wood'],
    ['Bone-Handled', '#d8ccb2', '#6a6c74', 'wood'], ['Rosewood', '#6c2c22', '#ba9242', 'wood']],
  book: [['Calfskin', '#7c4a26', '#c8a050', 'leather'], ['Black', '#26221f', '#c8a050', 'leather'], ['Oxblood', '#5c2018', '#d8b244', 'leather'], ['Green', '#2e4a32', '#ba9242', 'leather']],
};
D.FINISH = FIN;
const FAMILY_OF = (slot, at, look) => {
  if (slot === 'head') return at === 'iron' ? 'iron' : look === 'straw' || look === 'bonnet' || look === 'rebozo' || look === 'kepi' || look === 'flatcap' ? 'cloth' : 'felt';
  if (D.TYPED.includes(slot)) return at === 'cloth' ? 'cloth' : at === 'iron' ? 'iron' : 'leather';
  if (slot === 'back') return 'coat';
  if (slot === 'neck') return look === 'bandana' ? 'kerchief' : 'metal';
  if (slot === 'finger' || slot === 'trinket') return 'metal';
  if (slot === 'weapon') return 'wood';
  if (slot === 'offhand') return look === 'shield' || look === 'riot' ? 'iron' : look === 'pistol' ? 'wood' : look === 'flask' || look === 'spyglass' ? 'metal' : 'book';
  return 'leather';
};

// ---------------- the catalog ----------------
// groups of bases that share a slot and armour type or class; ids count up through every group
const SUF_Q = [['gun', 'grit', 'lamp'], ['gun', 'grit', 'lamp', 'buffalo', 'raven', 'rattler', 'hawk', 'preacher', 'whirlwind', 'bulwark']];
SUF_Q[2] = SUF_Q[1].concat(['sidewinder', 'prophet']); SUF_Q[3] = SUF_Q[2];
const VARIANTS = []; for (let q = 0; q <= 3; q++) for (const s of SUF_Q[q]) VARIANTS.push([q, s]);
const NV = VARIANTS.length, NL = D.MAXLVL;
const GROUPS = [];
for (const s of ['head', 'shoulders', 'chest', 'wrist', 'hands', 'waist', 'legs', 'feet']) for (const at of ['cloth', 'leather', 'studded', 'iron']) GROUPS.push({ slot: s, at, bases: B[s][at] });
GROUPS.push({ slot: 'back', bases: B.back }, { slot: 'neck', bases: B.neck }, { slot: 'finger', bases: B.finger }, { slot: 'trinket', bases: B.trinket },
  { slot: 'offhand', oh: 'held', bases: B.held }, { slot: 'offhand', oh: 'shield', at: 'iron', bases: B.shield });
for (const c of D.CLASS_LIST || Object.keys(W)) if (W[c]) GROUPS.push({ slot: 'weapon', cls: c, bases: W[c] });
let total = 0; const BASE_AT = {};
for (const g of GROUPS) { g.first = total; g.n = g.bases.length * NL * NV; total += g.n; g.bases.forEach((b, i) => { BASE_AT[g.slot + '|' + (g.slot === 'offhand' ? g.oh : g.at || g.cls || '') + '|' + b[0]] = [GROUPS.indexOf(g), i]; }); }
D.CATALOG = { groups: GROUPS, gear: total, variants: VARIANTS, levels: NL };
D.CATALOG_BASES = GROUPS.reduce((a, g) => a + g.bases.length, 0);

const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const ADJ = D.ADJ;
// the finish and name an item of this base, level, quality and suffix has (everywhere: drops, shops, the codex)
function dress(g, bi, l, q, sfx, it) {
  const [bn, look] = g.bases[bi], fam = FAMILY_OF(g.slot, g.at || it && it.at, look), F = FIN[fam], h = hash(bn + '|' + l + '|' + q + '|' + sfx);
  const f = F[h % F.length], S = D.SUFFIXES[sfx];
  let n;
  if (q === 0) n = (fam === 'metal' || fam === 'book' ? '' : f[0] + ' ') + bn;
  else if (q <= 2) n = f[0] + ' ' + bn + ' ' + S.n;
  else n = ADJ[(h >>> 8) % ADJ.length] + ' ' + bn + ' ' + S.n;
  return { n, fin: fam + ':' + F.indexOf(f) };
}
D.catalogIdOf = function (it) {
  if (!it || it.k && it.k !== 'gear' || !it.s || !it.base) return null;
  const key = it.s + '|' + (it.s === 'weapon' ? it.wc : it.s === 'offhand' ? it.oh : D.TYPED.includes(it.s) ? it.at : '') + '|' + it.base;
  const ref = BASE_AT[key]; if (!ref) return null;
  const v = VARIANTS.findIndex(x => x[0] === it.q && x[1] === it.sfx); if (v < 0 || it.l < 1 || it.l > NL) return null;
  const g = GROUPS[ref[0]];
  return g.first + (ref[1] * NL + (it.l - 1)) * NV + v;
};
// the item with this id, made the same way loot makes it
D.catalogItem = function (id) {
  id = Math.floor(id); if (!(id >= 0 && id < total)) return null;
  let g = GROUPS[0]; for (const x of GROUPS) if (id >= x.first && id < x.first + x.n) { g = x; break; }
  const k = id - g.first, v = k % NV, l = Math.floor(k / NV) % NL + 1, bi = Math.floor(k / NV / NL), [q, sfx] = VARIANTS[v];
  const opts = { base: g.bases[bi][0], sfx, at: g.at, bind: q >= 3 ? 'bop' : undefined };
  if (g.oh) opts.shield = g.oh === 'shield';
  const it = D.makeItem(D.rng(id * 7919 + 13), l, q, g.slot, g.cls || null, 'c' + id, opts);
  it.k = 'gear'; it.cid = id;
  return it;
};
D.catalogName = function (id) {   // cheap: the name alone, for searching 120,000 items
  let g = GROUPS[0]; for (const x of GROUPS) if (id >= x.first && id < x.first + x.n) { g = x; break; }
  const k = id - g.first, v = k % NV, l = Math.floor(k / NV) % NL + 1, bi = Math.floor(k / NV / NL), [q, sfx] = VARIANTS[v];
  return { n: dress(g, bi, l, q, sfx, null).n, q, l, g };
};

// every gear item made from now on is a catalog item: it takes the catalog's finish and name for its base
const baseMake = D.makeItem;
D.makeItem = function (rand, lvl, q, slot, cls, uid, opts) {
  const it = baseMake.apply(this, arguments);
  opts = opts || {};
  it.org = '';
  const id = D.catalogIdOf(Object.assign({ k: 'gear' }, it));
  if (id != null) {
    const ref = BASE_AT[it.s + '|' + (it.s === 'weapon' ? it.wc : it.s === 'offhand' ? it.oh : D.TYPED.includes(it.s) ? it.at : '') + '|' + it.base];
    const d = dress(GROUPS[ref[0]], ref[1], it.l, it.q, it.sfx, it);
    it.cid = id; it.fin = d.fin; if (!opts.name) it.n = d.n;
  }
  return it;
};

// ---------------- 0.60 bandanas: the tabard slot ----------------
// six cuts in twelve colours at any outfitter, a bandana for every homeland and region at its own outfitter, the
// Union's and the Confederacy's at their cities, and one in your gang's colours from the gang's own page
const B_KINDS = [['Bandana', 'Plain cotton, folded and tied.'], ['Silk Bandana', 'Silk, soft as a rumour.'], ['Paisley Kerchief', 'Printed cotton from back East.'],
  ['Wild Rag', 'A big silk square for cold country.'], ['Neckerchief', 'A trail hand\'s kerchief.'], ['Calico Kerchief', 'A bright print from the general store.']];
D.BANDANA_KINDS = B_KINDS.map(k => k[0]);
const bandana = (key, n, c1, c2, pat, extra) => Object.assign({ k: 'gear', s: 'tabard', base: 'Bandana', n, q: 1, l: 1, v: 30, uid: 'bd:' + key, bd: key, col: [c1, c2, pat] }, extra || {});
D.SIDE_BANDANAS = {
  union: [['union', 'Union Blue Bandana', '#26345a', '#c8a050', 'plain']],
  confed: [['confed', 'Confederate Grey Bandana', '#7a7a76', '#e8e0d0', 'plain'], ['butternut', 'Butternut Bandana', '#8c6c3c', '#3a2a18', 'plain']],
};
const mapName = (m) => (D.REGIONS && D.REGIONS[m] && D.REGIONS[m].n) || (m === 'zone' ? 'Sundown Reach' : m === 'basin' ? 'Brimstone Basin' : m);
const KF = FIN.kerchief;
D.regionBandana = function (m) {
  const h = hash('bd|' + m), f = KF[h % KF.length], f2 = KF[(h >>> 8) % KF.length];
  return bandana('r:' + m, mapName(m) + ' Bandana', f[1], f2 === f ? f[2] : f2[1], ['paisley', 'dots', 'check', 'plain'][(h >>> 16) % 4], { v: 60, home: m });
};
D.BANDANAS = function () {
  const out = [];
  B_KINDS.forEach(([kn], ki) => KF.forEach((f, fi) => out.push(bandana('k' + ki + ':' + fi, f[0] + ' ' + kn, f[1], f[2], ki === 2 ? 'paisley' : ki === 5 ? 'dots' : ki === 3 ? 'plain' : f[3], { base: kn, v: 20 + ki * 8 }))));
  for (const sd in D.SIDE_BANDANAS) for (const [k, n, c1, c2, pat] of D.SIDE_BANDANAS[sd]) out.push(bandana('s:' + k, n, c1, c2, pat, { side: sd, v: 50 }));
  const maps = ['zone', 'basin'].concat(Object.keys(D.REGIONS || {}));
  for (const m of maps) out.push(D.regionBandana(m));
  return out;
};
D.GANG_COLORS = [['Blood and Bone', '#8a1e18', '#e8e0d0'], ['Midnight', '#1e2236', '#c8a050'], ['Sagebrush', '#6a7a52', '#2a2418'], ['Sunset', '#c0602a', '#3a1a10'],
  ['Gunmetal', '#4a4c54', '#d8d8d8'], ['Turquoise', '#2a8a86', '#f0e8d0'], ['Copperhead', '#9a5a2a', '#2a1a10'], ['Black and Gold', '#1e1c1a', '#d8b244'],
  ['Prairie Fire', '#c8a030', '#8a1e18'], ['Bluebonnet', '#3a5ab0', '#f0f0e8'], ['Rawhide', '#c6a676', '#5a3a22'], ['Plum', '#5a2a4a', '#e0c8a0']];
D.gangBandana = (g) => { const c = D.GANG_COLORS[(g.col | 0) % D.GANG_COLORS.length]; return bandana('g:' + g.id, g.n + ' Colors', c[1], c[2], 'paisley', { gang: g.id, v: 0, bind: 'bop' }); };
// what's for sale: every outfitter has the plain cuts; the homeland's own bandana; the side's at its cities
const baseStock = D.shopStock;
D.shopStock = function (id) {
  const out = baseStock.apply(this, arguments), S0 = D.SHOPS[id];
  if (out.bandanas || !S0 || S0.kind !== 'outfit') return out;
  out.bandanas = 1;
  const add = (it) => out.push({ k: id + ':' + it.bd, it, tab: 'tabard', p: it.v * 4 });
  const all = D.BANDANAS();
  for (const it of all) if (/^k\d:/.test(it.bd)) add(it);
  add(D.regionBandana(S0.map));
  const sd = /^(out_gb|out_dc)$/.test(id) ? 'union' : /^(out_wd|out_ric)$/.test(id) ? 'confed' : null;
  if (sd) for (const it of all) if (it.side === sd) add(it);
  return out;
};

// ---------------- general items ----------------
// junk by bestiary family, as WoW's beasts drop their own teeth and hides
const JUNK_T = {
  fur: [['Matted {n} Fur', 4], ['Broken {n} Tooth', 6], ['Cracked {n} Claw', 7], ['{n} Hide Scrap', 9]],
  scale: [['Shed {n} Skin', 6], ['Chipped {n} Scale', 7], ['{n} Fang', 9], ['Dull {n} Scute', 5]],
  feather: [['Bent {n} Feather', 4], ['Cracked {n} Beak', 7], ['{n} Talon', 8], ['Down of a {n}', 5]],
  chitin: [['{n} Leg', 4], ['Cracked {n} Carapace', 8], ['{n} Mandible', 7], ['Ichor-Stained {n} Husk', 9]],
  shell: [['{n} Shell Shard', 5], ['{n} Pincer', 8], ['Briny {n} Scale', 4], ['Snapped {n} Feeler', 6]],
  iron: [['Stripped {n} Gear', 8], ['Bent {n} Cog', 6], ['Burnt {n} Valve', 9], ['Cracked {n} Gauge', 11]],
};
const famKind = (f) => /Mechanical|contraption/i.test(f.wow + f.id) ? 'iron' : /Spider|Scorpid|Wasp|Beetle|Silithid|Tick|Moth/.test(f.wow) ? 'chitin' : /Crab|Crawfish|Fish|Shark|Shale/.test(f.wow) ? 'shell'
  : /Bird|Owl|Vulture|Carrion|Raptor|Hawk|Bat|Wind|Dragonhawk|Eagle|Heron|Crow/.test(f.wow) ? 'feather' : /Snake|Serpent|Crocolisk|Turtle|Lizard|Basilisk|Toad|Hydra|Salamander|Worm/.test(f.wow) ? 'scale' : 'fur';
D.JUNK_BY_FAMILY = {};
for (const f of D.FAMILIES || []) D.JUNK_BY_FAMILY[f.id] = JUNK_T[famKind(f)].map(([t, v]) => [t.replace('{n}', f.n), v]);
// the general list: everything that isn't gear, gathered from the tables the game already keeps
D.generalItems = function () {
  const out = [], add = (cat, n, extra) => out.push(Object.assign({ cat, n }, extra || {}));
  const seen = new Set(), once = (cat, n, ex) => { if (!n || seen.has(cat + n)) return; seen.add(cat + n); add(cat, n, ex); };
  for (const j of D.JUNK || []) once('Junk', j[0], { v: j[1] });
  for (const k in D.JUNK_BY_KIND || {}) for (const j of D.JUNK_BY_KIND[k]) once('Junk', j[0], { v: j[1] });
  for (const k in D.JUNK_BY_FAMILY) for (const j of D.JUNK_BY_FAMILY[k]) once('Junk', j[0], { v: j[1] });
  for (const k in D.MATS || {}) once('Trade Goods', D.MATS[k].n, { id: k });
  for (const k in D.CONSUMABLES || {}) once(D.CONSUMABLES[k].food ? 'Food and Drink' : 'Consumables', D.CONSUMABLES[k].n, { id: k });
  for (const k in D.FISH || {}) once('Fish', D.FISH[k].n, { id: k });
  for (const k in D.KEEPSAKES || {}) once('Keepsakes', (D.KEEPSAKES[k] || {}).n, { id: k });
  for (const k in D.RECIPES || {}) once('Plans and Patterns', 'Plans: ' + D.RECIPES[k].n, { id: k });
  for (const k in D.NAMED || {}) for (const e of (D.NAMED[k] && D.NAMED[k].items) || []) once('Named Loot', e.n, { boss: k });
  for (const it of D.BANDANAS()) once('Bandanas', it.n, { v: it.v, bd: it.bd });
  return out;
};

// ---------------- whose markings an item carries (docs/GEAR_TIERS.md) ----------------
// Gear shows its quality as a tier, and from Uncommon up it is etched and warded in one of these families of original
// decorative motifs. The family comes from where the item is from, the same for every rider: its own it.mf, a name that
// says so, the map it was first received on (it.org), the boss or shop it comes from, and at last its base and name.
// The order is part of the save data and of the shader's motif texture: add new families at the end only.
D.MOTIFS = ['mesa', 'windgrass', 'marigold', 'sweetgrass', 'ironlace', 'cloud', 'knotwork', 'hexflower', 'frost', 'pomegranate', 'stripweave', 'quilt'];
D.MOTIF_NAMES = { mesa: 'Mesa Sun', windgrass: 'Wind and Seed', marigold: 'Marigold', sweetgrass: 'Sweetgrass Tide', ironlace: 'Iron Lace', cloud: 'Cloud Scroll',
  knotwork: 'Braided Knot', hexflower: 'Barn Flower', frost: 'North Frost', pomegranate: 'Pomegranate Vine', stripweave: 'Strip Weave', quilt: 'Homestead Quilt' };
D.MOTIF_BY_MAP = { zone: 'mesa', basin: 'mesa', phoenix: 'marigold', tombstone: 'marigold', toughnut: 'marigold', deepweb: 'marigold', ubehebe: 'mesa',
  comstock: 'cloud', piper: 'cloud', hourglass: 'cloud', deathvalley: 'cloud',
  hudson: 'quilt', nyc: 'pomegranate', bowery: 'knotwork', octagon: 'knotwork',
  bayou: 'ironlace', nola: 'ironlace', atchafalaya: 'ironlace', calaboose: 'ironlace', delta: 'stripweave',
  prairie: 'hexflower', chicago: 'pomegranate', littleegypt: 'quilt', killingfloor: 'knotwork',
  minnesota: 'frost', minneapolis: 'frost', amill: 'frost', boundary: 'windgrass',
  georgia: 'quilt', savannah: 'sweetgrass', seaislands: 'sweetgrass', altamaha: 'sweetgrass', pulaski: 'sweetgrass', kinggeorge: 'quilt', bellenoire: 'stripweave', okefenokee: 'windgrass',
  pines: 'hexflower', redriver: 'windgrass', lakeshore: 'windgrass', echodeep: 'quilt', mammoth: 'quilt',
  gettysburg: 'hexflower', washington: 'quilt', wilderness: 'windgrass', richmond: 'pomegranate' };
const MOTIF_WORDS = [[/sombrero|vaquero|rebozo|concho|charro|serape/i, 'marigold'], [/moccasin|quill|buckskin|trade-bead|coonskin/i, 'windgrass'], [/sweetgrass|lowcountry|gullah|tidewater/i, 'sweetgrass'],
  [/creole|bayou|cypress|crescent city/i, 'ironlace'], [/jade|silk road|lotus|dragon/i, 'cloud'], [/shamrock|hibernian|donnybrook/i, 'knotwork'], [/dutch|hexenmeister|hex sign/i, 'hexflower'],
  [/north ?woods|viking|norse|voyageur/i, 'frost'], [/parson|preacher|homestead|pioneer|prairie dress|sun bonnet/i, 'quilt']];
let namedMap = null;
const namedFrom = (n) => {   // the home map of the boss a named piece drops from
  if (!namedMap || !namedMap.has(n)) { namedMap = new Map(); for (const b in D.NAMED || {}) for (const e of (D.NAMED[b] && D.NAMED[b].items) || []) namedMap.set(e.n, D.MOBS && D.MOBS[b] && D.MOBS[b].map); }
  return namedMap.get(n);
};
D.motifOf = function (it) {
  if (!it) return D.MOTIFS[0];
  if (it.mf && D.MOTIFS.includes(it.mf)) return it.mf;
  const words = (it.base || '') + ' ' + (it.n || '');
  for (const [re, fam] of MOTIF_WORDS) if (re.test(words)) return fam;
  const shop = D.SHOPS && typeof it.uid === 'string' && D.SHOPS[it.uid.split(':')[0]];
  const from = D.MOTIF_BY_MAP[it.org] || D.MOTIF_BY_MAP[it.named && namedFrom(it.n)] || D.MOTIF_BY_MAP[shop && shop.map];
  return from || D.MOTIFS[hash((it.base || '') + '|' + (it.n || '')) % D.MOTIFS.length];
};
// a look saved without its family (the wardrobe before tiers, the old NPC clothes) still agrees on every page
D.motifOfVisual = (v) => v && D.MOTIFS.includes(v[6]) ? v[6] : D.MOTIFS[hash(v ? v[0] + '|' + v[1] + '|' + v[2] : '') % D.MOTIFS.length];

// ---------------- what an item looks like on the body ----------------
// [look, colour, second colour, pattern, quality, buttons or 0, motif family]
D.visualOf = function (it) {
  if (!it || it.k && it.k !== 'gear' || !it.s) return null;
  let look = it.lk || LOOK[it.base] || LOOK[(it.n || '').replace(/ of .*$/, '').split(' ').slice(-2).join(' ')] || LOOK[(it.n || '').replace(/ of .*$/, '').split(' ').pop()] || '';
  if (!look) {
    const d = { head: it.at === 'iron' ? 'ironhelm' : 'stetson', chest: it.at === 'iron' ? 'plate' : it.at === 'cloth' ? 'shirt' : 'jacket', legs: 'trousers', feet: 'boots', hands: 'gloves', wrist: 'bracers', waist: 'belt',
      back: 'duster', tabard: 'bandana', neck: 'bolo', shoulders: it.at === 'iron' ? 'pauldron' : 'pads', weapon: D.WEAPON_LOOK[it.wc] || 'revolver', offhand: it.oh === 'shield' ? 'shield' : 'bible' };
    look = d[it.s] || '';
  }
  if (it.s === 'tabard' && it.col) return ['bandana', it.col[0], it.col[1], it.col[2] || 'plain', it.q | 0, 0, D.motifOf(it)];
  let fin = it.fin;
  if (!fin) { const fam = FAMILY_OF(it.s, it.at, look), F = FIN[fam]; fin = fam + ':' + (hash(it.uid || it.n || '') % F.length); }
  const [fam, fi] = fin.split(':'), f = (FIN[fam] || FIN.leather)[+fi] || FIN.leather[0];
  return [look, f[1], f[2], f[3], it.q | 0, it.btn || 0, D.motifOf(it)];
};
// 0.62 the cloths of each Calling's starting outfit (kept apart from the catalog's finishes, which name its items)
FIN.starter = [['White', '#eeeae0', '#a8a294', 'weave'], ['Union Blue', '#28344f', '#1c2438', 'wool'], ['Sky Blue', '#7f9bbf', '#3a4a66', 'wool'],
  ['Cadet Gray', '#8a8c8e', '#7a9cc8', 'wool'], ['Gray', '#6c6e72', '#3a3c40', 'wool'], ['Buckskin', '#b48c5c', '#6a4a2a', 'suede'],
  ['Pelt', '#6a4e34', '#9a7650', 'fur'], ['Dark Wool', '#2e2a28', '#55504a', 'wool'], ['Brown Duck', '#5c4630', '#2e2418', 'canvas'],
  ['Wolf Pelt', '#7a7268', '#4a443c', 'fur'], ['Black Leather', '#26221f', '#b0a890', 'leather'], ['Saddle', '#8c5a2c', '#3a2414', 'leather'], ['Moccasin', '#a8865a', '#5a3e22', 'suede']];
// what each Calling starts in (Mr. Pena, 0.62): [slot, base, armour type, starter cloth, name, look, buttons]
D.STARTER_OUTFIT = {
  gunslinger: [['chest', 'Calico Shirt', 'cloth', 0, 'White Button-Down Shirt', 'shirt', 'bone'], ['legs', 'Trousers', 'cloth', 8, 'Duck Trousers'], ['feet', 'Boots', 'leather', 11, 'Trail Boots']],
  hexer: [['chest', 'Calico Shirt', 'cloth', 0, 'Gambler\'s Shirt, Sleeves Rolled', 'rolledshirt', 'gold'], ['legs', 'Trousers', 'cloth', 7, 'Black Wool Trousers'], ['feet', 'Town Shoes', 'cloth', 10, 'Black Town Shoes']],
  madsci: [['chest', 'Calico Shirt', 'cloth', 0, 'Professor\'s Shirt, Collar and Cuffs', 'collarshirt', 'gold'], ['legs', 'Trousers', 'cloth', 7, 'Black Wool Trousers'], ['feet', 'Town Shoes', 'cloth', 10, 'Black Town Shoes']],
  warden: [['chest', 'Hunting Shirt', 'leather', 5, 'Beaded Buckskin Shirt', 'huntshirt', 'beads'], ['legs', 'Buckskin Leggings', 'leather', 5, 'Fringed Buckskin Leggings'],
    ['feet', 'Moccasins', 'cloth', 12, 'Beaded Moccasins'], ['wrist', 'Quilled Cuffs', 'leather', 5, 'Quilled Cuffs']],
  drifter: [['chest', 'Buckskin Jacket', 'leather', 6, 'Pelt Coat', 'pelt'], ['legs', 'Buckskin Leggings', 'leather', 9, 'Wolf-Pelt Leggings'], ['feet', 'Trail Boots', 'leather', 12, 'Fur-Wrapped Boots'],
    ['head', 'Coonskin Cap', 'leather', 6, 'Coonskin Cap']],
  usoldier: [['head', 'Forage Cap', 'cloth', 1, 'Union Forage Cap'], ['chest', 'Studded Coat', 'studded', 1, 'Union Sack Coat', 'uniform', 'brass'], ['legs', 'Cavalry Trousers', 'studded', 2, 'Sky-Blue Trousers', 'trousers'],
    ['feet', 'Boots', 'leather', 10, 'Brogans'], ['waist', 'Cartridge Belt', 'studded', 10, 'U.S. Cartridge Belt']],
  csoldier: [['head', 'Forage Cap', 'cloth', 3, 'Confederate Forage Cap'], ['chest', 'Studded Coat', 'studded', 3, 'Confederate Shell Jacket', 'uniform', 'brass'], ['legs', 'Cavalry Trousers', 'studded', 4, 'Gray Trousers', 'trousers'],
    ['feet', 'Boots', 'leather', 11, 'Brogans'], ['waist', 'Cartridge Belt', 'studded', 11, 'C.S. Cartridge Belt']],
};
D.starterOutfit = function (rand, cls) {
  const out = {};
  for (const [slot, base, at, fi, name, lk, btn] of D.STARTER_OUTFIT[cls] || []) {
    const it = D.makeItem(rand, 1, 0, slot, cls, null, { base, at, name: 1 });
    delete it.org; it.fin = 'starter:' + fi; it.n = name; if (lk) it.lk = lk; if (btn) it.btn = btn; it.starter = 1;
    out[slot] = it;
  }
  return out;
};
D.WEAPON_LOOK = { warden: 'shotgun', gunslinger: 'revolver', lamplighter: 'lantern', hexer: 'hexdoll', drifter: 'bowie', usoldier: 'rifle', csoldier: 'rifle', madsci: 'galvrod' };
// what other riders see: the visible slots and how each is dressed
D.VISIBLE = ['head', 'shoulders', 'chest', 'wrist', 'hands', 'waist', 'legs', 'feet', 'back', 'neck', 'tabard', 'weapon', 'offhand'];
D.gearVisuals = function (ch) {
  const out = {};
  for (const s of D.VISIBLE) { const it = ch.eq && ch.eq[s]; if (it && !(D.broken && D.broken(it) && false)) { const v = D.visualOf(it); if (v && v[0]) out[s] = v; } }
  if (ch.hide) for (const s of ch.hide) delete out[s];   // hats and dusters can be hidden, as WoW hides helms and cloaks
  return out;
};

// ---------------- the server: looks and gear go out with every rider ----------------
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const World = S && S.World;
if (World) {
  const CMD = World.commands = World.commands || {};
  // gear made from now on carries it.org, filled with the map it is first received on; older items have none and never change
  const baseGive = World.prototype.give;
  World.prototype.give = function (e, it) {
    if (it && it.org === '' && e && e.ch && e.map) it.org = e.map;
    return baseGive.apply(this, arguments);
  };
  // 0.62 every Calling starts dressed for it (the weapon stays as it was)
  if (!World.prototype._starterNew) {
    World.prototype._starterNew = World.prototype.newChar;
    World.prototype.newChar = function (cls) {
      const c = this._starterNew.apply(this, arguments);
      try { Object.assign(c.eq, D.starterOutfit(this.rand || Math.random, c.cls)); } catch (e) { /* an unknown Calling keeps the old start */ }
      return c;
    };
  }
  // show or hide your hat and duster
  CMD.hideSlot = function (w, p, m) {
    if (!p.ch || !['head', 'back'].includes(m.s)) return;
    const h = new Set(p.ch.hide || []); h.has(m.s) ? h.delete(m.s) : h.add(m.s); p.ch.hide = [...h];
    p.apv = (p.apv || 0) + 1;
  };
  // a gang's colours (its boss picks them) and the bandana in those colours, for any member
  const gangOf = (w, p) => { const g = p.ch && p.ch.guild && w.shared && w.shared.guilds ? w.shared.guilds[p.ch.guild] : null; return g && g.m && g.m[p.name] != null ? g : null; };
  CMD.gcolors = function (w, p, m) {
    const g = gangOf(w, p); if (!g || g.m[p.name] !== 0) return w.msg(p.id, 'Only the gang boss picks its colors.', 'err');
    const i = Math.floor(+m.i); if (!(i >= 0 && i < D.GANG_COLORS.length)) return;
    g.col = i; for (const t of w.ents.values()) if (t.kind === 'player' && t.ch && t.ch.guild === g.id) w.ev({ e: 'chat', to: t.id, k: 'guild', n: '', txt: p.name + ' set the gang colors to ' + D.GANG_COLORS[i][0] + '.' });
  };
  D.GANG_BANDANA_COST = 25;
  CMD.gbandana = function (w, p) {
    const g = gangOf(w, p); if (!g) return w.msg(p.id, 'You don\'t ride with a gang.', 'err');
    if (p.ch.money < D.GANG_BANDANA_COST) return w.msg(p.id, 'Your gang\'s bandana costs ' + D.money(D.GANG_BANDANA_COST) + '.', 'err');
    if (p.ch.bags.length >= w.cap(p)) return w.msg(p.id, 'Your bags are full.', 'err');
    const it = D.gangBandana(g); it.uid = 'i' + Math.floor(w.rand() * 1e9).toString(36); it.bound = 1;
    if (!w.give(p, it, true)) return; p.ch.money -= D.GANG_BANDANA_COST;
    w.ev({ e: 'loot', to: p.id, txt: 'You tie on the ' + it.n + '.', q: 1 });
  };
  CMD.setLook = function (w, p, m) {   // the barber: a new look, paid for in town (WoW's barbershop)
    const lk = D.cleanLook(m.lk); if (!p.ch || !lk) return;
    const cost = 50 + p.ch.lvl * 10; if (p.ch.money < cost) return w.ev({ e: 'err', to: p.id, txt: 'A new look costs ' + D.money(cost) + '.' });
    p.ch.money -= cost; p.ch.look = lk; p.apv = (p.apv || 0) + 1;
    w.ev({ e: 'loot', to: p.id, txt: 'A fresh look, for ' + D.money(cost) + '.', q: -1 });
  };
}
})(typeof window !== 'undefined' ? window : globalThis);
