// SUNDOWN REACH - 0.29: the item system, built the way classic MMO gear works and dressed for the weird west.
// - 16 equipment slots: head, neck, shoulders, back, chest, wrists, hands, waist, legs, feet, two rings, two trinkets,
//   a main-hand weapon and an off hand.
// - Armour types: Cloth, Leather, Studded (the mail of the Reach) and Iron (plate). A class wears its own type or lighter.
// - Quality: Common, Uncommon, Rare, Epic, Legendary. Item level sets the stat budget; required level gates use.
// - Primary stats Grit (health), Might (gun and blade damage) and Spirit (lamp and hex power, oil);
//   secondary stats Critical strike and Haste (faster swings, casts and global cooldown).
// - Random "of the ..." suffixes decide which stats an Uncommon or better item carries.
// - Binding: Bind on Pickup (dungeon bosses, quest rewards) and Bind on Equip (world drops, crafted goods).
//   Bound items cannot be sold on the Trading Post or mailed.
// - Durability: gear wears 10% when you die and gives nothing while broken. Smiths and outfitters repair it.
(function (root) {
'use strict';
const D = (typeof require === 'function' && typeof module !== 'undefined') ? require('./data.js') : root.WWD;
if (D.ITEMS_V) return;
D.ITEMS_V = 2;

// ---------------- talents: first row at level 10, as in the classic games ----------------
D.TALENT_LVLS = [10, 11, 12, 14, 16, 18, 20, 24, 30, 36, 42, 48, 54, 60];   // 0.66: seven more rows on the way to 60

// ---------------- quality ----------------
D.RARITY = [
  { n: 'Common', c: '#e8e2d4', m: 1, il: 0 },
  { n: 'Uncommon', c: '#4fd16a', m: 1.35, il: 1 },
  { n: 'Rare', c: '#4a9dff', m: 1.75, il: 3 },
  { n: 'Epic', c: '#b06cff', m: 2.3, il: 6 },
  { n: 'Legendary', c: '#ff8a1e', m: 3.0, il: 10 },
];

// ---------------- slots ----------------
// item slot types, and the equipment slots they fit
D.ITEM_SLOTS = ['head', 'neck', 'shoulders', 'back', 'chest', 'wrist', 'hands', 'waist', 'legs', 'feet', 'finger', 'trinket', 'weapon', 'offhand'];
D.SLOTS = ['head', 'neck', 'shoulders', 'back', 'chest', 'wrist', 'hands', 'waist', 'legs', 'feet', 'finger1', 'finger2', 'trinket1', 'trinket2', 'weapon', 'offhand'];
D.SLOT_FITS = { finger: ['finger1', 'finger2'], trinket: ['trinket1', 'trinket2'] };
D.slotsFor = (type) => D.SLOT_FITS[type] || (D.SLOTS.includes(type) ? [type] : []);
D.typeOfSlot = (slot) => slot === 'finger1' || slot === 'finger2' ? 'finger' : slot === 'trinket1' || slot === 'trinket2' ? 'trinket' : slot;
D.SLOT_NAMES = { head: 'Head', neck: 'Neck', shoulders: 'Shoulders', back: 'Back', chest: 'Chest', wrist: 'Wrists', hands: 'Hands', waist: 'Waist', legs: 'Legs', feet: 'Feet',
  finger: 'Finger', finger1: 'Finger', finger2: 'Finger', trinket: 'Trinket', trinket1: 'Trinket', trinket2: 'Trinket', weapon: 'Main Hand', offhand: 'Off Hand' };
// how much of an item's budget each slot gets (chest, legs and head carry the most)
D.SLOT_W = { head: 1, chest: 1, legs: 1, weapon: 1, shoulders: 0.75, hands: 0.75, waist: 0.75, feet: 0.75, trinket: 0.7, neck: 0.56, back: 0.56, wrist: 0.56, finger: 0.56, offhand: 0.56 };
// armour by slot, before the armour type is applied
D.ARMOR_W = { chest: 1, legs: 0.875, head: 0.8, shoulders: 0.75, feet: 0.7, hands: 0.625, waist: 0.56, wrist: 0.44, back: 0.35 };
// durability by slot (rings, necklaces, trinkets and held items never wear)
D.DUR = { head: 60, shoulders: 60, chest: 100, wrist: 35, hands: 35, waist: 35, legs: 75, feet: 50, back: 0, weapon: 90 };

// ---------------- armour types ----------------
D.ARMOR_TYPES = {
  cloth: { n: 'Cloth', rank: 0, m: 0.6 },
  leather: { n: 'Leather', rank: 1, m: 0.8 },
  studded: { n: 'Studded', rank: 2, m: 1.0 },
  iron: { n: 'Iron', rank: 3, m: 1.4 },
};
D.CLASS_ARMOR = { warden: 'iron', gunslinger: 'studded', drifter: 'leather', lamplighter: 'cloth', hexer: 'cloth', usoldier: 'studded', csoldier: 'studded', madsci: 'cloth' };
D.TYPED = ['head', 'shoulders', 'chest', 'wrist', 'hands', 'waist', 'legs', 'feet'];        // slots that come in an armour type
D.canWear = (cls, at) => !at || !D.ARMOR_TYPES[at] || D.ARMOR_TYPES[at].rank <= D.ARMOR_TYPES[D.CLASS_ARMOR[cls] || 'cloth'].rank;

// ---------------- names ----------------
D.BASES = {
  head: { cloth: ['Bowler', 'Top Hat', 'Parson\'s Hat'], leather: ['Stetson', 'Slouch Hat'], studded: ['Ranger Hat', 'Studded Stetson'], iron: ['Iron Brim', 'Iron Helm'] },
  shoulders: { cloth: ['Mantle', 'Shawl'], leather: ['Shoulder Cape', 'Buckskin Shoulders'], studded: ['Studded Spaulders', 'Riveted Shoulders'], iron: ['Iron Pauldrons', 'Plate Spaulders'] },
  chest: { cloth: ['Frock Coat', 'Vestments', 'Waistcoat'], leather: ['Duster', 'Buckskin Jacket'], studded: ['Studded Jerkin', 'Brigandine Vest'], iron: ['Plate Vest', 'Iron Breastplate'] },
  wrist: { cloth: ['Cuffs', 'Sleeve Garters'], leather: ['Bracers', 'Wrist Wraps'], studded: ['Studded Bracers'], iron: ['Iron Vambraces'] },
  hands: { cloth: ['Wraps', 'Silk Gloves'], leather: ['Gloves', 'Riding Gloves'], studded: ['Studded Gloves'], iron: ['Gauntlets', 'Iron Knuckles'] },
  waist: { cloth: ['Sash', 'Cord Belt'], leather: ['Gun Belt', 'Buckskin Belt'], studded: ['Cartridge Belt'], iron: ['Iron Girdle'] },
  legs: { cloth: ['Trousers', 'Linen Pants'], leather: ['Chaps', 'Riding Breeches'], studded: ['Studded Chaps', 'Riveted Leggings'], iron: ['Iron Greaves', 'Plate Leggings'] },
  feet: { cloth: ['Moccasins', 'Town Shoes'], leather: ['Boots', 'Trail Boots'], studded: ['Spurred Boots', 'Studded Boots'], iron: ['Iron Sabatons', 'Plated Boots'] },
  back: ['Poncho', 'Serape', 'Trail Cloak', 'Bedroll Cape'],
  neck: ['Bolo Tie', 'Medallion', 'Bear-Claw Necklace', 'Locket'],
  finger: ['Ring', 'Signet Ring', 'Band', 'Horseshoe-Nail Ring'],
  trinket: ['Charm', 'Pocketwatch', 'Rosary', 'Star Badge', 'Lucky Die', 'Vial of Holy Water'],
  held: ['Pocket Bible', 'Hip Flask', 'Spyglass', 'Deck of Cards'],
  shield: ['Iron Shield', 'Riot Shield'],
};
D.WEAPONS = {
  warden: ['Scattergun', 'Coach Gun', 'Breaching Gun'], gunslinger: ['Revolver', 'Peacemaker', 'Long Iron'], lamplighter: ['Lantern', 'Censer', 'Signal Lamp'],
  hexer: ['Hex Doll', 'Bone Fetish', 'Raven Staff'], drifter: ['Bowie Knife', 'Tomahawk', 'Twin Blades'],
  usoldier: ['Springfield Rifle-Musket', 'Spencer Carbine', 'Henry Rifle'], csoldier: ['Enfield Rifle-Musket', 'Whitworth Rifle', 'Sharps Carbine'], madsci: ['Galvanic Rod', 'Tesla Gauntlet', 'Leyden Staff'],
};
D.WEAPON_TYPE = { warden: 'Shotgun', gunslinger: 'Pistol', lamplighter: 'Lantern', hexer: 'Fetish', drifter: 'Blade', usoldier: 'Rifle', csoldier: 'Rifle', madsci: 'Galvanic' };
D.ADJ = ['Dusty', 'Weathered', 'Sturdy', 'Fine', 'Sun-Bleached', 'Rattlesnake', 'Hangman\'s', 'Prospector\'s', 'Marshal\'s', 'Undertaker\'s', 'Sheriff\'s', 'Drifter\'s',
  'Gravedigger\'s', 'Stagecoach', 'Silver-Chased', 'Blackpowder', 'Copperhead', 'Deadwood'];
// random suffixes: share of the stat budget each stat gets (crit and haste are bought at 4 budget points per percent)
D.SUFFIXES = {
  gun: { n: 'of the Gun', st: { might: 1 } },
  grit: { n: 'of Grit', st: { grit: 1 } },
  lamp: { n: 'of the Lamp', st: { spirit: 1 } },
  buffalo: { n: 'of the Buffalo', st: { might: 0.55, grit: 0.45 } },
  raven: { n: 'of the Raven', st: { spirit: 0.55, grit: 0.45 } },
  rattler: { n: 'of the Rattler', st: { might: 0.7, crit: 0.3 } },
  hawk: { n: 'of the Hawk', st: { might: 0.7, haste: 0.3 } },
  preacher: { n: 'of the Preacher', st: { spirit: 0.7, crit: 0.3 } },
  whirlwind: { n: 'of the Whirlwind', st: { spirit: 0.7, haste: 0.3 } },
  bulwark: { n: 'of the Bulwark', st: { grit: 0.7, armor: 0.3 } },
  sidewinder: { n: 'of the Sidewinder', st: { might: 0.5, grit: 0.25, haste: 0.25 }, min: 2 },
  prophet: { n: 'of the Prophet', st: { spirit: 0.5, grit: 0.25, crit: 0.25 }, min: 2 },
};
D.SUFFIX_FOR = {   // which suffixes suit each main stat (and a tank)
  might: ['gun', 'buffalo', 'rattler', 'hawk', 'sidewinder'], spirit: ['lamp', 'raven', 'preacher', 'whirlwind', 'prophet'], tank: ['grit', 'buffalo', 'bulwark', 'sidewinder'],
};
D.SUFFIX = { grit: 'of Grit', might: 'of the Gun', spirit: 'of the Lamp' };   // kept for old item names

// ---------------- making items ----------------
const pick = (rand, a) => a[Math.floor(rand() * a.length)];
const r1 = (v) => Math.round(v);
D.itemLevel = (it) => it.il || ((it.l || 1) + ((D.RARITY[it.q] || D.RARITY[0]).il || 0));
// D.makeItem(rand, requiredLevel, quality, slotType (or null for random), class to fit (or null), uid, opts)
// opts: { at (armour type), base (name base), name, ilb (extra item levels, e.g. dungeon loot), bind ('bop' | 'boe'), sfx (suffix key), held, shield }
D.makeItem = function (rand, lvl, q, slot, cls, uid, opts) {
  opts = opts || {}; lvl = Math.max(1, Math.min(D.MAXLVL, lvl | 0)); q = Math.max(0, Math.min(4, q | 0));
  slot = D.typeOfSlot(slot || pick(rand, D.ITEM_SLOTS));
  if (!D.ITEM_SLOTS.includes(slot)) slot = 'chest';
  const C = cls && D.CLASSES[cls], R = D.RARITY[q];
  const il = lvl + R.il + (opts.ilb || 0);
  const it = { k: 'gear', s: slot, q, l: lvl, il, st: {} };
  // armour type and the base name
  let base;
  if (D.TYPED.includes(slot)) {
    it.at = opts.at || (C ? D.CLASS_ARMOR[cls] : pick(rand, Object.keys(D.ARMOR_TYPES)));
    base = opts.base || pick(rand, D.BASES[slot][it.at]);
  } else if (slot === 'weapon') {
    it.wc = cls || pick(rand, D.CLASS_LIST); it.wt = D.WEAPON_TYPE[it.wc];
    base = opts.base || pick(rand, D.WEAPONS[it.wc]);
  } else if (slot === 'offhand') {
    const shield = opts.shield != null ? opts.shield : (cls ? cls === 'warden' && rand() < 0.6 : rand() < 0.25);
    if (shield) { it.oh = 'shield'; it.at = 'iron'; base = opts.base || pick(rand, D.BASES.shield); } else { it.oh = 'held'; base = opts.base || pick(rand, D.BASES.held); }
  } else base = opts.base || pick(rand, D.BASES[slot]);
  it.base = base;
  // stats: budget from item level, quality and slot
  const budget = (2 + il * 1.6) * R.m * (D.SLOT_W[slot] || 0.6) * 0.62 * (slot === 'weapon' ? 0.75 : 1);
  const main = C ? C.main : pick(rand, ['might', 'spirit']);
  const tank = C && C.role === 'tank';
  let sfx = opts.sfx;
  if (!sfx || !D.SUFFIXES[sfx]) {
    if (q === 0) sfx = tank ? 'grit' : main === 'spirit' ? 'lamp' : 'gun';
    else { const pool = D.SUFFIX_FOR[tank && rand() < 0.6 ? 'tank' : main].filter(k => (D.SUFFIXES[k].min || 0) <= q); sfx = pick(rand, pool); }
  }
  const S = D.SUFFIXES[sfx];
  for (const k in S.st) {
    const share = budget * S.st[k];
    if (k === 'crit' || k === 'haste') { const v = Math.max(1, Math.round(share / 4)); it.st[k] = Math.min(q >= 3 ? 5 : 3, v); }
    else if (k === 'armor') it.st.armor = (it.st.armor || 0) + Math.max(1, r1(share * 3));
    else it.st[k] = Math.max(1, r1(share));
  }
  // common gear: a little grit on everything that isn't jewellery
  if (q === 0 && !['neck', 'finger', 'trinket'].includes(slot) && !it.st.grit) it.st.grit = Math.max(0, r1(budget * 0.25));
  // armour value
  const aw = D.ARMOR_W[slot] || (it.oh === 'shield' ? 1.6 : 0);
  if (aw) {
    const tm = slot === 'back' ? 0.6 : D.ARMOR_TYPES[it.at || 'cloth'].m;
    it.st.armor = (it.st.armor || 0) + r1((3 + il * 2.2) * aw * tm * (0.8 + R.m * 0.2));
  }
  // weapons: damage from item level and quality
  if (slot === 'weapon') {
    const cw = D.CLASSES[it.wc].weapon, mul = (1 + (il - 1) * 0.2) * (0.85 + R.m * 0.25);
    it.w = { min: r1(cw.min * mul), max: r1(cw.max * mul), spd: cw.spd };
  }
  if (it.st.grit === 0) delete it.st.grit;
  it.sfx = sfx;
  it.n = opts.name || ((q ? pick(rand, D.ADJ) + ' ' : '') + base + (q ? ' ' + S.n : ''));
  // durability, binding, price
  const md = it.oh === 'shield' ? 85 : D.DUR[slot] || 0; if (md) { it.mdur = md; it.dur = md; }
  if (opts.bind) it.bind = opts.bind; else if (q >= 1) it.bind = 'boe';
  if (it.bind === 'bop') it.bound = 1;
  it.v = r1((10 + il * il * 6) * R.m * R.m * (0.5 + (D.SLOT_W[slot] || 0.6) * 0.5));
  it.uid = uid || ('i' + Math.floor(rand() * 1e9).toString(36));
  return it;
};

// ---------------- upgrading items made before 0.29 ----------------
const OLD_IRON = /Plate|Iron|Gauntlet|Breastplate|Helm/, OLD_CLOTH = /Frock|Wraps|Moccasin|Bowler|Vest$/, OLD_STUD = /Spur|Riveted/;
D.upgradeItem = function (it, cls) {
  if (!it || it.k && it.k !== 'gear' || !it.s || it.il) return it;
  it.k = 'gear';
  if (it.s === 'trinket' || D.ITEM_SLOTS.includes(it.s)) { /* same type */ } else it.s = 'trinket';
  if (D.TYPED.includes(it.s) && !it.at) {
    // an old piece takes the armour type of the class that has it, so nobody loses what they wear
    it.at = cls ? D.CLASS_ARMOR[cls] : OLD_IRON.test(it.n) ? 'iron' : OLD_STUD.test(it.n) ? 'studded' : OLD_CLOTH.test(it.n) ? 'cloth' : 'leather';
    const aw = D.ARMOR_W[it.s] || 0; if (aw && it.st && it.st.armor) it.st.armor = Math.max(1, r1(it.st.armor * D.ARMOR_TYPES[it.at].m));
  }
  if (it.s === 'weapon' && it.wc) it.wt = D.WEAPON_TYPE[it.wc];
  it.q = Math.max(0, Math.min(4, it.q | 0)); it.il = (it.l || 1) + D.RARITY[it.q].il;
  const md = D.DUR[it.s] || 0; if (md && it.mdur == null) { it.mdur = md; it.dur = md; }
  if (it.q >= 1 && !it.bind) { it.bind = 'boe'; it.bound = 1; }   // anything you already own counts as yours
  return it;
};
D.upgradeChar = function (ch) {
  if (!ch) return ch;
  ch.eq = ch.eq || {};
  if (ch.eq.trinket && !ch.eq.trinket1) { ch.eq.trinket1 = ch.eq.trinket; }
  delete ch.eq.trinket;
  for (const s of Object.keys(ch.eq)) { if (!D.SLOTS.includes(s)) { (ch.bags = ch.bags || []).push(ch.eq[s]); delete ch.eq[s]; continue; } D.upgradeItem(ch.eq[s], ch.cls); if (ch.eq[s]) ch.eq[s].bound = 1; }
  for (const it of ch.bags || []) if (it && (it.k === 'gear' || (!it.k && it.s))) D.upgradeItem(it, ch.cls);
  if (ch.bank) for (const it of ch.bank) if (it && (it.k === 'gear' || (!it.k && it.s))) D.upgradeItem(it, ch.cls);
  // talents chosen in rows that now open later are handed back
  if (Array.isArray(ch.tal)) ch.tal = ch.tal.map((t, r) => (t != null && ch.lvl >= D.TALENT_LVLS[r] ? t : null));
  while (ch.tal && ch.tal.length && ch.tal[ch.tal.length - 1] == null) ch.tal.pop();
  return ch;
};

// ---------------- rules shared by server and page ----------------
D.broken = (it) => !!(it && it.mdur && it.dur <= 0);
// why a class can't use an item, or '' if it can
D.cantUse = function (it, cls, lvl) {
  if (!it || it.k !== 'gear') return 'That is not something you can wear.';
  if (it.l > lvl) return 'You must be level ' + it.l + ' to use that.';
  if (it.s === 'weapon' && it.wc && it.wc !== cls) return D.CLASSES[cls].name + 's cannot use ' + (D.WEAPON_TYPE[it.wc] || 'that weapon').toLowerCase() + 's.';
  if (it.oh === 'shield' && cls !== 'warden') return 'Only Wardens carry shields.';
  if (it.at && it.oh !== 'shield' && !D.canWear(cls, it.at)) return D.CLASSES[cls].name + 's cannot wear ' + D.ARMOR_TYPES[it.at].n.toLowerCase() + ' armor.';
  return '';
};
// the equipment slot an item goes to: the one asked for if it fits, an empty one, or the first that fits
D.slotFor = function (it, eq, want) {
  const fits = D.slotsFor(it.s); if (!fits.length) return null;
  if (want && fits.includes(want)) return want;
  return fits.find(s => !eq[s]) || fits[0];
};
// how much an item helps a class, for bots and comparisons
D.score = function (it, cls) {
  if (!it || D.broken(it)) return 0; const st = it.st || {}, C = D.CLASSES[cls], main = C.main, tank = C.role === 'tank';
  if (D.cantUse(it, cls, 99)) return 0;
  let s = (st[main] || 0) * 2 + (st.grit || 0) * (tank ? 1.6 : 0.8) + (st.armor || 0) * (tank ? 0.25 : 0.08) + (st.crit || 0) * 6 + (st.haste || 0) * 6;
  if (main === 'might' && st.spirit) s -= st.spirit * 0.5;
  if (main === 'spirit' && st.might) s -= st.might * 0.5;
  if (it.w) s += (it.w.min + it.w.max) / it.w.spd * 1.5;
  return s;
};
D.dps = (it) => it && it.w ? Math.round((it.w.min + it.w.max) / 2 / it.w.spd * 10) / 10 : 0;
// what it costs to mend one item at a smith (half its price for a full repair)
D.repairCost = (it) => (it && it.mdur ? Math.ceil((it.v || 10) * 0.5 * (1 - it.dur / it.mdur)) : 0);
// what 'Sell junk' sells: grey junk, plus plain (Common) gear your class can't use or that is worse than
// what you wear in every slot it fits. Gear you made, quest gear and anything better than what you wear stays.
D.isJunk = function (it, ch) {
  if (!it) return false; if (it.k === 'junk') return true;
  if (it.k !== 'gear' || it.q !== 0 || it.crafted || it.bound) return false;
  if (D.cantUse(it, ch.cls, 99)) return true;
  const sc = D.score(it, ch.cls); const fits = D.slotsFor(it.s);
  return fits.length > 0 && fits.every(s => ch.eq[s] && D.score(ch.eq[s], ch.cls) >= sc);
};
D.avgItemLevel = function (eq) {
  let n = 0, t = 0;
  for (const s of D.SLOTS) { if (s === 'offhand' && !eq.offhand) continue; n++; if (eq[s]) t += D.itemLevel(eq[s]); }
  return n ? Math.round(t / n * 10) / 10 : 0;
};

if (typeof module !== 'undefined' && module.exports) module.exports = D;
})(this);
