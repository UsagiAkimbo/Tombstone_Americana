// SUNDOWN REACH - 0.32: loot tables, the classic MMO way.
// - World drops by quality: ordinary creatures drop gear now and then (mostly Common and Uncommon, a few Rare, and a
//   rare world Epic); elites drop far more often and better. World drops bind when equipped.
// - Named foes and dungeon bosses have their own loot tables of named pieces with fixed stats, which bind on pickup.
//   Dungeon loot is a few item levels above its level.
// - The Brimstone Works bosses drop the Works sets: four Rare pieces per class with two- and four-piece bonuses.
// - Epic Plans and Patterns for level 20 crafting drop from the Works bosses, and very rarely from basin elites.
// - Group loot: with two or more riders in a posse, Rare and better items and Plans go to a Need, Greed or Pass roll.
//   Need only for what your class can use; Need beats Greed, then the higher number wins. 30 seconds to choose.
// Runs inside the authoritative world (page for solo, server online). Loaded after forge.js.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };
const CMD = World.commands = World.commands || {};
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

// ---------------- world drop tables ----------------
// chance of a gear drop, then quality weights [quality, weight]
D.LOOT = {
  normal: { ch: 0.11, q: [[0, 0.6], [1, 0.335], [2, 0.06], [3, 0.005]] },
  elite: { ch: 0.4, q: [[1, 0.55], [2, 0.4], [3, 0.05]] },
};
D.rollQ = (rr, tab) => { let r = rr(), a = 0; for (const [q, w] of tab) { a += w; if (r < a) return q; } return tab[tab.length - 1][0]; };

// ---------------- named loot ----------------
// [name, slot, class it is made for (its stats and armour type), quality (default: the table's), suffix, base]
const N = (n, s, cls, q, sfx, base) => ({ n, s, cls, q, sfx, base });
D.NAMED = {
  duggan: { q: 2, ilb: 1, drops: 1, items: [
    N('Duggan\'s Black Hat', 'head', 'drifter', 2, 'rattler', 'Slouch Hat'), N('Duggan\'s Fast Iron', 'weapon', 'gunslinger', 2, 'hawk', 'Revolver'),
    N('Bandit King\'s Duster', 'chest', 'gunslinger', 2, 'sidewinder', 'Duster'), N('Wanted Man\'s Spurs', 'feet', 'gunslinger', 2, 'hawk', 'Spurred Boots')] },
  mother: { q: 2, ilb: 2, drops: 2, items: [
    N('Spinner-Silk Wraps', 'hands', 'hexer', 2, 'whirlwind', 'Silk Wraps'), N('Broodmother\'s Fang', 'weapon', 'drifter', 2, 'rattler', 'Bowie Knife'),
    N('Chitin Carapace', 'chest', 'warden', 2, 'bulwark', 'Breastplate'), N('Web-Strung Charm', 'trinket', 'lamplighter', 2, 'preacher', 'Charm'),
    N('Mandible Bracers', 'wrist', 'drifter', 2, 'buffalo', 'Bracers'), N('Silkweaver\'s Cloak', 'back', 'hexer', 2, 'raven', 'Trail Cloak')] },
  foreman: { q: 2, ilb: 3, drops: 2, items: [
    N('The Foreman\'s Lamp', 'weapon', 'lamplighter', 2, 'prophet', 'Lantern'), N('Pale Foreman\'s Helm', 'head', 'warden', 2, 'bulwark', 'Helm'),
    N('Miner\'s Last Breath', 'neck', 'hexer', 2, 'prophet', 'Locket'), N('Deep-Dark Leggings', 'legs', 'drifter', 2, 'sidewinder', 'Breeches'),
    N('Shiftboss Gloves', 'hands', 'gunslinger', 2, 'rattler', 'Gloves'), N('Coldvein Signet', 'finger', 'warden', 2, 'buffalo', 'Signet Ring'),
    N('Tunnel Prophet\'s Robe', 'chest', 'hexer', 2, 'prophet', 'Frock Coat'), N('Foreman\'s Breaching Gun', 'weapon', 'warden', 2, 'buffalo', 'Breaching Gun')] },
  cinder: { q: 2, ilb: 1, drops: 1, items: [
    N('Mother Cinder\'s Hex Doll', 'weapon', 'hexer', 2, 'whirlwind', 'Hex Doll'), N('Ashfall Vestments', 'chest', 'lamplighter', 2, 'preacher', 'Vestments'),
    N('Cinder-Kissed Gloves', 'hands', 'drifter', 2, 'hawk', 'Gloves'), N('Pyre Band', 'finger', 'hexer', 2, 'whirlwind', 'Ring')] },
  smokestack: { q: 2, ilb: 1, drops: 1, items: [
    N('Smokestack Hide Mantle', 'shoulders', 'gunslinger', 2, 'rattler', 'Mantle'), N('Soot-Black Collar', 'neck', 'warden', 2, 'bulwark', 'Medallion'),
    N('Old Smokestack\'s Fang', 'weapon', 'drifter', 2, 'sidewinder', 'Tomahawk'), N('Chimney Sabatons', 'feet', 'warden', 2, 'buffalo', 'Sabatons')] },
  slagmaster: { q: 2, ilb: 3, drops: 2, items: [
    N('Slagmaster\'s Apron', 'chest', 'drifter', 2, 'sidewinder', 'Jerkin'), N('Gutter Jack\'s Coach Gun', 'weapon', 'warden', 2, 'buffalo', 'Coach Gun'),
    N('Molten Gauntlets', 'hands', 'warden', 2, 'bulwark', 'Gauntlets'), N('Clinker Ring', 'finger', 'gunslinger', 2, 'rattler', 'Ring'),
    N('Furnace-Tender\'s Trousers', 'legs', 'lamplighter', 2, 'prophet', 'Trousers'), N('Ironhide Girdle', 'waist', 'warden', 2, 'bulwark', 'Girdle')] },
  deacon: { q: 2, ilb: 3, drops: 2, items: [
    N('Deacon\'s Censer', 'weapon', 'lamplighter', 2, 'preacher', 'Censer'), N('Ashgrove\'s Cassock', 'chest', 'hexer', 2, 'whirlwind', 'Frock Coat'),
    N('Sermon of Sparks', 'trinket', 'gunslinger', 2, 'rattler', 'Pocket Watch'), N('Penitent\'s Chaps', 'legs', 'gunslinger', 2, 'hawk', 'Chaps'),
    N('Sackcloth Cowl', 'head', 'drifter', 2, 'rattler', 'Slouch Hat'), N('Collection Plate', 'offhand', 'lamplighter', 2, 'prophet', 'Pocket Bible')] },
  bishop: { q: 3, ilb: 4, drops: 2, items: [
    N('The Bishop\'s Scattergun', 'weapon', 'warden', 3, 'buffalo', 'Scattergun'), N('Hellmouth Peacemaker', 'weapon', 'gunslinger', 3, 'sidewinder', 'Peacemaker'),
    N('Last Rites Lantern', 'weapon', 'lamplighter', 3, 'prophet', 'Lantern'), N('Effigy of the Burning Saint', 'weapon', 'hexer', 3, 'whirlwind', 'Hex Doll'),
    N('Sulfur-Tongue Blades', 'weapon', 'drifter', 3, 'sidewinder', 'Twin Blades'), N('Mitre of the Brimstone Bishop', 'head', 'hexer', 3, 'prophet', 'Top Hat'),
    N('Brimstone Signet', 'finger', 'warden', 3, 'sidewinder', 'Signet Ring'), N('Hellfire Pauldrons', 'shoulders', 'warden', 3, 'bulwark', 'Pauldrons')] },
};
// a named item always comes out the same: its stats are seeded by its name
D.namedItem = function (e, lvl, ilb, uid) {
  const rand = D.rng(hash(e.n));
  const at = D.TYPED.includes(e.s) ? D.CLASS_ARMOR[e.cls] : undefined;
  const it = D.makeItem(rand, lvl, e.q, e.s, e.cls, uid, { name: e.n, base: e.base, ilb, bind: 'bop', sfx: e.sfx, at, shield: e.s === 'offhand' ? e.cls === 'warden' : undefined });
  it.named = 1; return it;
};

// ---------------- the Works sets ----------------
D.SETS = {
  gatekeeper: { n: 'Gatekeeper\'s Iron', cls: 'warden', pieces: [['head', 'Gatekeeper\'s Helm'], ['shoulders', 'Gatekeeper\'s Pauldrons'], ['chest', 'Gatekeeper\'s Breastplate'], ['legs', 'Gatekeeper\'s Legplates']], sfx: 'bulwark' },
  hellrider: { n: 'Hellrider\'s Rig', cls: 'gunslinger', pieces: [['head', 'Hellrider\'s Hat'], ['shoulders', 'Hellrider\'s Mantle'], ['chest', 'Hellrider\'s Duster'], ['legs', 'Hellrider\'s Chaps']], sfx: 'rattler' },
  vigil: { n: 'Lamplit Vigil', cls: 'lamplighter', pieces: [['head', 'Vigil Hood'], ['shoulders', 'Vigil Mantle'], ['chest', 'Vigil Vestments'], ['legs', 'Vigil Trousers']], sfx: 'preacher' },
  gallows: { n: 'Gallows Witch\'s Garb', cls: 'hexer', pieces: [['head', 'Gallows Witch\'s Cowl'], ['shoulders', 'Gallows Witch\'s Shawl'], ['chest', 'Gallows Witch\'s Robe'], ['legs', 'Gallows Witch\'s Skirts']], sfx: 'whirlwind' },
  dustwalker: { n: 'Dustwalker\'s Leathers', cls: 'drifter', pieces: [['head', 'Dustwalker\'s Hat'], ['shoulders', 'Dustwalker\'s Shoulderpads'], ['chest', 'Dustwalker\'s Jerkin'], ['legs', 'Dustwalker\'s Breeches']], sfx: 'hawk' },
};
D.SET_BONUS = { 2: { main: 14, txt: '+14 to your main stat' }, 4: { crit: 4, haste: 4, txt: '+4% critical chance and +4% haste' } };
D.SET_BY_CLS = {}; for (const k in D.SETS) D.SET_BY_CLS[D.SETS[k].cls] = k;
D.setItem = function (setId, i, uid) {
  const Sx = D.SETS[setId], [slot, name] = Sx.pieces[i];
  const it = D.makeItem(D.rng(hash(name)), 18, 2, slot, Sx.cls, uid, { name, ilb: 3, bind: 'bop', sfx: Sx.sfx, at: D.CLASS_ARMOR[Sx.cls] });
  it.set = setId; it.named = 1; return it;
};
// count worn pieces (broken ones don't count) and add the bonuses to the stats
D.setCounts = function (eq) { const n = {}; for (const s of D.SLOTS) { const it = eq[s]; if (it && it.set && !(D.broken && D.broken(it))) n[it.set] = (n[it.set] || 0) + 1; } return n; };
D.setBonus = function (eq, st, cls) {
  const n = D.setCounts(eq);
  for (const id in n) {
    const main = D.CLASSES[D.SETS[id] ? D.SETS[id].cls : cls].main;
    if (n[id] >= 2) st[main] = (st[main] || 0) + D.SET_BONUS[2].main;
    if (n[id] >= 4) { st.crit = (st.crit || 0) + D.SET_BONUS[4].crit; st.haste = (st.haste || 0) + D.SET_BONUS[4].haste; }
  }
};

// ---------------- the epic plans ----------------
D.EPIC_PLANS = () => Object.keys(D.RECIPES || {}).filter(id => D.RECIPES[id].plan && !D.RECIPES[id].pc);
D.PLAN_CH = { works: 0.15, basinElite: 0.015, basin: 0.002 };
const WORKS_BOSSES = ['slagmaster', 'deacon', 'bishop'];

// ---------------- rolling the loot ----------------
World.lootHooks = World.lootHooks || [];
World.lootHooks.push(function (w, m, L, rr, real) {
  const def = m.def, ty = m.ty;
  // the old drops are replaced by the tables
  L.items = L.items.filter(it => it.k !== 'gear'); L.items.forEach((it, i) => { it.lid = i + 1; }); L.seq = L.items.length + 1;
  const forCls = () => { const e = real[Math.floor(rr() * real.length)]; return rr() < 0.7 ? e.cls : null; };
  const lvlOf = () => Math.max(1, Math.min(D.MAXLVL, m.lvl + (rr() < 0.3 ? 1 : 0)));
  const T = D.NAMED[ty];
  if (T) {
    const n = T.drops + (def.boss && real.length > 2 ? 1 : 0), pool = T.items.slice();
    // two in a posse makes a class-useful piece likelier: try to put one piece someone can use first
    for (let i = 0; i < n && pool.length; i++) {
      let j = Math.floor(rr() * pool.length);
      if (i === 0 && rr() < 0.6) { const use = pool.map((e, k) => real.some(p => !D.cantUse(Object.assign({ k: 'gear', s: e.s, wc: e.s === 'weapon' ? e.cls : null, at: D.TYPED.includes(e.s) ? D.CLASS_ARMOR[e.cls] : null, oh: e.s === 'offhand' && e.cls === 'warden' ? 'shield' : null, l: 1 }), p.cls, 99)) ? k : -1).filter(k => k >= 0); if (use.length) j = use[Math.floor(rr() * use.length)]; }
      const e = pool.splice(j, 1)[0];
      L.add(D.namedItem(e, m.lvl, T.ilb, null));
    }
  } else if (!def.noloot) {
    const tab = def.elite || def.boss ? D.LOOT.elite : D.LOOT.normal;
    if (rr() < tab.ch) { const q = D.rollQ(rr, tab.q); L.add(D.makeItem(rr, lvlOf(), q, null, forCls())); }
  }
  // the Works sets: every Works boss has a chance, the Bishop always drops one
  if (WORKS_BOSSES.includes(ty) && (ty === 'bishop' || rr() < 0.5)) {
    const e = rr() < 0.75 ? real[Math.floor(rr() * real.length)] : null;
    const setId = e ? D.SET_BY_CLS[e.cls] : Object.keys(D.SETS)[Math.floor(rr() * 5)];
    L.add(D.setItem(setId, Math.floor(rr() * 4)));
  }
  // epic plans
  const plans = D.EPIC_PLANS();
  if (plans.length) {
    const ch = WORKS_BOSSES.includes(ty) ? D.PLAN_CH.works : (m.map === 'basin' || (D.REGIONS && D.REGIONS[m.map] && D.REGIONS[m.map].third)) ? (def.elite ? D.PLAN_CH.basinElite : D.PLAN_CH.basin) : 0;
    if (ch && rr() < ch) L.add(D.planItem(plans[Math.floor(rr() * plans.length)]));
  }
  // group loot: Rare and better, and Plans, go to a roll when two or more riders share the kill
  if (real.length >= 2) {
    const keep = [];
    for (const it of L.items) {
      if ((it.k === 'gear' && it.q >= 2) || it.k === 'plan') startRoll(w, m, it, real); else keep.push(it);
    }
    L.items = keep;
  }
});

// Need, Greed, Pass
D.ROLL_TIME = 30;
function canNeed(it, e) { if (it.k === 'plan') { const R = D.RECIPES[it.id]; return !!(R && e.ch.prof && Object.prototype.hasOwnProperty.call(e.ch.prof, R.p)); } return !D.cantUse(it, e.cls, 99); }
function startRoll(w, m, it, riders) {
  w.rolls = w.rolls || new Map(); w.rollSeq = (w.rollSeq || 0) + 1;
  const o = Object.assign({}, it); delete o.lid;
  const R = { id: w.rollSeq, it: o, who: riders.map(e => e.id), names: {}, picks: {}, end: w.t + D.ROLL_TIME, map: m.map, inst: m.inst, from: m.name };
  for (const e of riders) R.names[e.id] = e.name;
  w.rolls.set(R.id, R);
  for (const e of riders) w.ev({ e: 'roll', to: e.id, rid: R.id, it: o, end: D.ROLL_TIME, need: canNeed(o, e) ? 1 : 0, from: m.name });
}
function resolve(w, R) {
  w.rolls.delete(R.id);
  let best = null;
  const lines = [];
  for (const id of R.who) {
    const pk = R.picks[id]; if (!pk || pk.k === 'pass') continue;
    const v = pk.v; lines.push(R.names[id] + ' ' + (pk.k === 'need' ? 'Need' : 'Greed') + ' ' + v);
    const rank = (pk.k === 'need' ? 1000 : 0) + v;
    if (!best || rank > best.rank) best = { id, rank, k: pk.k, v };
  }
  const tell = (txt, q) => { for (const id of R.who) { const e = w.ents.get(id); if (e) w.ev({ e: 'loot', to: id, txt, q }); w.ev({ e: 'rollEnd', to: id, rid: R.id }); } };
  if (!best) return tell('Everyone passed on ' + R.it.n + '.', 0);
  const win = w.ents.get(best.id), it = R.it;
  tell(R.names[best.id] + ' wins ' + it.n + ' (' + (best.k === 'need' ? 'Need' : 'Greed') + ' ' + best.v + ')' + (lines.length > 1 ? ': ' + lines.join(', ') + '.' : '.'), it.q || 1);
  if (win && win.ch && w.give(win, it, true)) return;
  // bags full or gone: it comes by post
  if (w.sendMail) w.sendMail(R.names[best.id], 'Posse Loot', 'Won: ' + it.n, 'You won this from ' + R.from + ' but had no room. Here it is.', 0, it);
}
World.tickHooks.push(function (w) {
  if (!w.rolls || !w.rolls.size) return;
  for (const R of [...w.rolls.values()]) {
    const allIn = R.who.every(id => R.picks[id] || !w.ents.get(id));
    if (allIn || w.t >= R.end) resolve(w, R);
  }
});
CMD.roll = function (w, p, m) {
  if (!w.rolls || !isInt(m.rid, 1, 1e9)) return; const R = w.rolls.get(m.rid);
  if (!R || !R.who.includes(p.id) || R.picks[p.id]) return;
  let k = m.k === 'need' ? 'need' : m.k === 'greed' ? 'greed' : 'pass';
  if (k === 'need' && !canNeed(R.it, p)) k = 'greed';
  R.picks[p.id] = { k, v: k === 'pass' ? 0 : 1 + Math.floor(w.rand() * 100) };
  if (k !== 'pass') for (const id of R.who) w.ev({ e: 'loot', to: id, txt: p.name + ' rolls ' + (k === 'need' ? 'Need' : 'Greed') + ' ' + R.picks[p.id].v + ' for ' + R.it.n + '.', q: 0 });
};
// riders who join late see rolls still open
World.meHooks = World.meHooks || [];
World.meHooks.push(function (w, p, me) {
  if (!w.rolls || !w.rolls.size) return;
  const open = []; for (const R of w.rolls.values()) if (R.who.includes(p.id) && !R.picks[p.id]) open.push({ rid: R.id, it: R.it, end: Math.max(0, Math.round(R.end - w.t)), need: canNeed(R.it, p) ? 1 : 0, from: R.from });
  if (open.length) me.rolls = open;
});

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
