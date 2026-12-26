// SUNDOWN REACH - factions and reputation: earned from quests and kills, spent on faction goods and discounts.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };

// ---------------- data ----------------
D.REP_LEVELS = [['Hated', -6000, '#c03030'], ['Hostile', -3000, '#e05030'], ['Unfriendly', -1000, '#e09030'], ['Neutral', 0, '#d8d040'], ['Friendly', 500, '#40c050'], ['Honored', 1500, '#40c0a0'], ['Revered', 3000, '#40a0e0'], ['Exalted', 6000, '#b070ff']];
D.REP_MIN = -6000; D.REP_MAX = 7000;
D.FACTIONS = {
  saltlick: { n: 'Saltlick Township', d: 'The town, its sheriff and its railroad. Friendly or better: 5% off at the Mercantile, 10% at Honored, 15% at Revered, 20% at Exalted.', qm: 'sheriff', start: 0 },
  coldvein: { n: 'Coldvein Mining Co.', d: 'The company that owns the mine and most of the town\'s debts.', qm: 'cora', start: 0 },
  dawn: { n: 'Church of the Long Dawn', d: 'Lamp-keepers sworn to put the restless dead back in the ground.', qm: 'preacher', start: 0 },
  kerchief: { n: 'Red Kerchief Gang', d: 'Outlaws. Every one you shoot makes the rest hate you more.', start: -3500, enemy: true },
};
D.GIVER_FACTION = { sheriff: 'saltlick', marisol: 'saltlick', hob: 'saltlick', cora: 'coldvein', preacher: 'dawn' };
D.QUEST_REP = 250; D.QUEST_REP_BIG = { duggan: 400, foreman: 500, deep: 400 };
// [faction, amount] gains when you kill a mob type
D.KILL_REP = {
  coyote: [['saltlick', 1]], wolf: [['saltlick', 3]], bandit: [['saltlick', 5], ['kerchief', -10]], gunman: [['saltlick', 6], ['kerchief', -12]], duggan: [['saltlick', 60], ['kerchief', -100]],
  hollowed: [['coldvein', 4], ['dawn', 2]], wailer: [['dawn', 5]], thrall: [['coldvein', 6], ['dawn', 3]], spinner: [['coldvein', 6]], spiderling: [['coldvein', 1]],
  mother: [['coldvein', 120]], foreman: [['coldvein', 150], ['dawn', 150]],
};
// faction goods: [standing needed, slot, quality, item level, name, price in cents]
D.FACTION_GOODS = {
  saltlick: [[4, 'feet', 2, 7, 'Deputy\'s Riding Boots', 600], [5, 'trinket', 2, 9, 'Tin Star of Saltlick', 1200], [6, 'chest', 3, 10, 'Marshal\'s Long Coat', 3000]],
  coldvein: [[4, 'hands', 2, 7, 'Company Work Gloves', 600], [5, 'head', 2, 9, 'Foreman\'s Lamp Helm', 1200], [6, 'legs', 3, 10, 'Coldvein Reinforced Trousers', 3000]],
  dawn: [[4, 'trinket', 2, 7, 'Vial of Dawnwater', 600], [5, 'legs', 2, 9, 'Pilgrim\'s Leggings', 1200], [6, 'weapon', 3, 10, 'Dawnblessed', 3000]],
};
D.repLevel = function (v) { let i = 0; for (let k = 0; k < D.REP_LEVELS.length; k++) if (v >= D.REP_LEVELS[k][1]) i = k; return i; };
D.repDiscount = function (v) { const l = D.repLevel(v); return l >= 7 ? 0.2 : l >= 6 ? 0.15 : l >= 5 ? 0.1 : l >= 4 ? 0.05 : 0; };

// ---------------- rules ----------------
function ensure(ch) {
  if (!ch.rep) ch.rep = {};
  for (const k in D.FACTIONS) if (typeof ch.rep[k] !== 'number') ch.rep[k] = D.FACTIONS[k].start;
  return ch;
}
function gain(w, p, f, v) {
  if (D.FACTIONS[f] && D.FACTIONS[f].side && p.ch.side && p.ch.side !== D.FACTIONS[f].side) return;   // 0.59: a side's own factions answer only to its riders
  const ch = ensure(p.ch), old = ch.rep[f], nv = Math.max(D.REP_MIN, Math.min(D.REP_MAX, old + v));
  if (nv === old) return; ch.rep[f] = nv;
  w.ev({ e: 'rep', to: p.id, f, v: nv - old });
  const a = D.repLevel(old), b = D.repLevel(nv);
  if (a !== b) { w.msg(p.id, 'You are now ' + D.REP_LEVELS[b][0] + ' with ' + D.FACTIONS[f].n + '.', b > a ? 'lvl' : 'sys'); World.fire && World.fire(w, p, 'rep', f + ':' + b); }
}
World.prototype.repGain = function (p, f, v) { if (p && p.ch && !p.bot && own(D.FACTIONS, f)) gain(this, p, f, v); };
World.killHooks.push(function (w, m) {
  const list = D.KILL_REP[m.ty]; if (!list || !m.lootedBy) return;
  for (const id of m.lootedBy) { const p = w.ents.get(id); if (!p || p.bot || !p.ch || p.ch.lvl - m.lvl > 6) continue; for (const [f, v] of list) gain(w, p, f, v); }
});
World.meHooks = World.meHooks || [];
World.meHooks.push(function (w, p, me) { me.rep = ensure(p.ch).rep; });

// ---------------- commands ----------------
World.commands = World.commands || {};
const CMD = World.commands;
const npcNear = (w, p, id) => { for (const e of w.npcsAt(p)) if (e.kind === 'npc' && e.ty === id && d2(e, p) < 12 * 12) return true; return false; };
const baseTurnin = CMD.turnin;
CMD.turnin = function (w, p, m) {
  const before = !!(p.ch.qdone && p.ch.qdone[m.q]);
  baseTurnin(w, p, m);
  if (!before && p.ch.qdone[m.q] && own(D.QUESTS, m.q)) { const f = D.GIVER_FACTION[D.QUESTS[m.q].giver]; if (f) gain(w, p, f, D.QUEST_REP_BIG[m.q] || D.QUEST_REP); }
};
// standing with the town takes a cut off Mercantile prices (paid back after the sale)
const baseBuy = CMD.buy;
CMD.buy = function (w, p, m) {
  const before = p.ch.money; baseBuy(w, p, m);
  const spent = before - p.ch.money, disc = D.repDiscount(ensure(p.ch).rep.saltlick);
  if (spent > 0 && disc > 0) { const back = Math.floor(spent * disc); p.ch.money += back; if (back > 0) w.ev({ e: 'loot', to: p.id, txt: 'Township discount: ' + D.money(back) + ' back.', q: -1 }); }
};
CMD.factionBuy = function (w, p, m) {
  if (!own(D.FACTION_GOODS, m.f) || !Number.isInteger(m.i)) return; const G = D.FACTION_GOODS[m.f][m.i]; if (!G) return;
  if (!npcNear(w, p, D.FACTIONS[m.f].qm)) return; const ch = ensure(p.ch);
  if (D.repLevel(ch.rep[m.f]) < G[0]) return w.msg(p.id, 'You need to be ' + D.REP_LEVELS[G[0]][0] + ' with ' + D.FACTIONS[m.f].n + '.', 'err');
  if (ch.money < G[5]) return w.msg(p.id, 'You can\'t afford that.', 'err');
  const it = D.makeItem(w.rand, G[3], G[2], G[1], p.cls);
  it.n = G[1] === 'weapon' ? G[4] + ' ' + it.base : G[4]; it.fac = m.f; it.bind = 'bop'; it.bound = 1;
  if (!w.give(p, Object.assign({ k: 'gear' }, it), true)) return w.msg(p.id, 'Your bags are full.', 'err');
  ch.money -= G[5]; w.ev({ e: 'loot', to: p.id, txt: 'You buy ' + it.n + '.', q: -1 });
};

const R = { ensure, gain };
if (typeof module !== 'undefined' && module.exports) module.exports = R; else root.WWR = R;
})(typeof self !== 'undefined' ? self : this);
