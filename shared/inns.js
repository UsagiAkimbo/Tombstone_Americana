// TOMBSTONE: AMERICANA - 0.63: inns and the Snow Globe (WoW's Hearthstone, Mr. Pena's idea), rested XP, day jobs (WoW's
// daily quests), emotes, trading between riders, and Heroic dungeons.
// - Every map has an inn: the hotels, boarding houses and saloons already there, and an innkeeper at the start of any map
//   without one. Talk to an innkeeper to make the inn your home. The Snow Globe in your bags takes you home: shake it and
//   watch the snow settle for ten seconds, then you're there. It rests for thirty minutes after.
// - Rested XP builds while you're logged out (faster if you left at an inn or in a capital) and while you stand in an inn;
//   it doubles the XP from kills until it runs out, up to a level and a half of it.
// - Day jobs: each innkeeper posts two jobs a day against what troubles the map. They come back every day at 3 in the morning
//   Phoenix time (10:00 UTC), as WoW's dailies reset in the early morning.
// - Emotes: /wave, /dance, /bow, /cheer, /salute and more; a rider near you sees them and their rider acts them out.
// - Trading: target another rider and press Trade; each puts up to six items and some money on the table, and the trade goes
//   through when both accept. Bound items stay with their owner.
// - Heroic dungeons: every dungeon, for riders past its level. The mobs are three levels higher and tougher, and every boss
//   drops an extra epic.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };
const hash = (s) => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
World.commands = World.commands || {};
const CMD = World.commands;

// ---------------- inns ----------------
const INN_RX = /\b(inn|hotel|boarding house|innkeeper|hotel keeper|barkeep|saloon)\b/i, NOT_INN = /smith|outfitter|tailor|seamstress/i;
const OUTDOOR = (m) => m === 'zone' || m === 'basin' || !!(D.REGIONS && D.REGIONS[m]);
D.INNS = {};
for (const n of W.NPCS) if (OUTDOOR(n.map || 'zone') && INN_RX.test((n.t || '') + ' ' + n.id) && !NOT_INN.test(n.t || '')) D.INNS[n.id] = { map: n.map || 'zone', n: n.t };
// a map with no inn gets an innkeeper at its start
const KEEPERS = ['Hiram Babcock', 'Odessa Lyle', 'Cornelius Dray', 'Mrs. Henrietta Pike', 'Elias Fenwick', 'Lottie Bramble', 'Augustin Ferrer', 'Mrs. Ada Thibodeaux', 'Josiah Wren',
  'Mrs. Clementine Hale', 'Barnabas Quill', 'Ines Calderon', 'Thaddeus Moore', 'Mrs. Rosalind Fay', 'Ezekiel Booker', 'Mrs. Nell Sorensen', 'Amos Trotter', 'Mrs. Lydia Cartwright',
  'Rufus Tolliver', 'Mrs. Pearl Whitlock', 'Leopold Haas', 'Mrs. Bessie Odom', 'Gideon Marsh', 'Mrs. Willa Dunning'];
{
  const haveInn = new Set(Object.values(D.INNS).map(v => v.map));
  let k = 0;
  for (const m of Object.keys(W.STARTS)) {
    if (!OUTDOOR(m) || haveInn.has(m)) continue;
    const s = W.STARTS[m], id = 'inn_' + m, nm = KEEPERS[k++ % KEEPERS.length];
    let x = s.x + 3.5, z = s.z + 2.5;
    if (W.freeSpot) { const f = W.freeSpot(m, x, z, 0.8); x = f[0]; z = f[1]; }
    W.NPCS.push({ id, n: nm, t: 'Innkeeper', map: m, x, z, ry: Math.PI, col: 0x5a3a28 + (k * 0x050302), hat: 0x2a1e14, look: k % 3 === 0 ? 'bowler' : null, sex: /^Mrs\.|^Odessa |^Lottie |^Ines /.test(nm) ? 'f' : undefined,
      hello: 'A bed, a bath, a hot supper. Stay long enough and you\'ll ride out rested. Want this to be home?' });
    D.INNS[id] = { map: m, n: D.mapName ? D.mapName(m) + ' inn' : 'the inn' };
  }
}
D.NPC_SVC = D.NPC_SVC || {};
for (const id in D.INNS) D.NPC_SVC[id] = (D.NPC_SVC[id] || []).concat(['inn']);
D.isInn = (ty) => own(D.INNS, ty);
const innNear = (w, p, r) => { for (const e of w.npcsAt(p)) if (e.kind === 'npc' && D.INNS[e.ty] && w.same(e, p) && d2(e, p) < (r || 12) * (r || 12)) return e; return null; };
D.innNear = innNear;
D.homeName = (b) => b ? (b.n || D.mapName(b.map)) : 'where you started';

// make this inn your home
CMD.bind = function (w, p) {
  if (!p.ch || p.dead) return;
  const inn = innNear(w, p); if (!inn) return;
  p.ch.bind = { map: p.map, x: inn.x + Math.sin(inn.ry || 0) * 2.5, z: inn.z + Math.cos(inn.ry || 0) * 2.5, n: (inn.npc && inn.npc.t && !/^(Innkeeper|Barkeep|Hotel Keeper)$/i.test(inn.npc.t) ? inn.npc.t : D.mapName(p.map)) };
  w.msg(p.id, 'This inn is your home now: ' + p.ch.bind.n + '. Your Snow Globe brings you back here.', 'sys');
  w.ev({ e: 'bound', to: p.id, n: p.ch.bind.n });
};

// ---------------- the Snow Globe ----------------
D.SNOWGLOBE = { cast: 10, cd: 1800 };
D.CONSUMABLES.snowglobe = { n: 'Snow Globe', price: 100, icon: '❄', keep: true };
D.ABILITIES.snowglobe = { name: 'Snow Globe', icon: '❄', lvl: 1, cost: 0, cd: D.SNOWGLOBE.cd, cast: D.SNOWGLOBE.cast, range: 0, tgt: 'none', item: 'snowglobe', keep: true,
  fx: [{ t: 'globe' }], desc: 'Shake the globe and watch the snow settle: in 10 seconds you\'re back at your home inn. Rests 30 minutes. Talk to any innkeeper to change your home.' };
const globeItem = () => ({ k: 'con', id: 'snowglobe', n: 'Snow Globe', c: 1, v: 0, keep: 1 });
const hasGlobe = (ch) => ch.bags.some(b => b.k === 'con' && b.id === 'snowglobe');
const baseUpgrade = D.upgradeChar;
D.upgradeChar = function (ch) {
  if (baseUpgrade) baseUpgrade(ch);
  if (ch.bags && !hasGlobe(ch) && !ch.noGlobe) ch.bags.unshift(globeItem());
  if (ch.rest == null) ch.rest = 0;
};
const baseCanUse = World.prototype.canUse;
World.prototype.canUse = function (e, ab, tgtId, quiet) {
  if (ab === 'snowglobe' && e.ch) {
    const say = (t) => { if (!quiet) this.msg(e.id, t, 'err'); return false; };
    if (e.inst || e.bg || e.duel) return say('The snow won\'t settle in here.');
    if (e.combat > 0) return say('Not in a fight.');
  }
  return baseCanUse.call(this, e, ab, tgtId, quiet);
};
const baseTake = World.prototype.takeItem;
World.prototype.takeItem = function (e, id, n) { const A = D.CONSUMABLES[id]; if (A && A.keep) return true; return baseTake.call(this, e, id, n); };
const baseFx = World.prototype.applyFx;
World.prototype.applyFx = function (e, t, fx, ab) {
  if (fx && fx.some(f => f.t === 'globe')) { goHome(this, e); return; }
  return baseFx.call(this, e, t, fx, ab);
};
function goHome(w, p) {
  const b = p.ch.bind || { map: p.ch.home || 'zone', x: (W.STARTS[p.ch.home || 'zone'] || W.START).x, z: (W.STARTS[p.ch.home || 'zone'] || W.START).z };
  if (!W.HEIGHT[b.map] && b.map !== 'zone') return;
  const go = (e) => {
    e.ride = null; for (const a of e.auras) if (a.kind === 'mount') a.t = 0;
    e.map = b.map; e.inst = 0; e.x = b.x + (w.rand() - 0.5) * 2; e.z = b.z + (w.rand() - 0.5) * 2; e.y = W.heightAt(e.map, e.x, e.z); e.tp++; e.target = 0; e.autoOn = false; e.moving = false;
  };
  go(p); p.ch.zone = b.map;
  for (const e of w.ents.values()) if (e.bot && e.lead === p.id) go(e);
  w.msg(p.id, 'The snow settles. You\'re home: ' + D.homeName(b) + '.', 'sys');
  w.ev({ e: 'globe', to: p.id, map: b.map });
}
const baseAdd = World.prototype.addPlayer;
World.prototype.addPlayer = function (ch, opts) {
  const now = Date.now(), away = ch.seen ? Math.max(0, now - ch.seen) : 0, atInn = !!ch.seenInn;
  const e = baseAdd.call(this, ch, opts);
  if (!e.bot) {
    if (!ch.home) ch.home = e.map;
    // rested XP while away: 5% of a level an hour at an inn or in a capital, a quarter of that anywhere else
    if (away > 60000 && ch.lvl < D.MAXLVL) addRest(ch, away / 3600e3 * 0.05 * (atInn ? 1 : 0.25));
    ch.seen = now;
  }
  return e;
};
D.REST_CAP = 1.5;
function addRest(ch, frac) {
  const need = D.XPNEXT[ch.lvl] || 0; if (!need) return;
  ch.rest = Math.min(Math.round(need * D.REST_CAP), Math.round((ch.rest || 0) + need * frac));
}
D.isCapital = (map) => !!(D.GEO && D.GEO[map] && D.GEO[map].capital);
// rested XP doubles what kills give, until it runs out
const baseReward = World.prototype.reward;
World.prototype.reward = function (m, s) { this._kill = true; try { return baseReward.call(this, m, s); } finally { this._kill = false; } };
const baseXp = World.prototype.giveXp;
World.prototype.giveXp = function (e, xp) {
  const ch = e.ch;
  if (this._kill && ch && ch.rest > 0 && ch.lvl < D.MAXLVL && xp > 0) {
    const bonus = Math.min(ch.rest, Math.round(xp)); ch.rest -= bonus;
    baseXp.call(this, e, xp + bonus);
    if (bonus) this.ev({ e: 'restxp', to: e.id, v: bonus });
    return;
  }
  return baseXp.call(this, e, xp);
};
// while a rider stands at an inn (or anywhere in a capital) they rest: 5% of a level every 10 minutes
World.tickHooks = World.tickHooks || [];
World.tickHooks.push(function (w, dt) {
  w._innT = (w._innT || 0) + dt; if (w._innT < 2) return;
  const step = w._innT; w._innT = 0;
  const now = Date.now();
  for (const e of w.ents.values()) {
    if (e.kind !== 'player' || e.bot || !e.ch || e.dead) continue;
    e.ch.seen = now;
    const resting = !e.inst && !e.combat && (innNear(w, e, 18) || D.isCapital(e.map));
    e.ch.seenInn = resting ? 1 : 0;
    if (resting && e.ch.lvl < D.MAXLVL) addRest(e.ch, step / 600 * 0.05);
    if (!!resting !== !!e.resting) { e.resting = !!resting; w.ev({ e: 'resting', to: e.id, on: e.resting ? 1 : 0 }); }
  }
});
World.meHooks = World.meHooks || [];
World.meHooks.push(function (w, p, me) {
  const ch = p.ch; me.rest = ch.rest || 0; me.rs = p.resting ? 1 : 0; me.home = D.homeName(ch.bind || null); me.dd = ch.dday || {};
  me.cdg = Math.max(0, Math.round(p.cds && p.cds.snowglobe || 0));
});

// ---------------- day jobs (daily quests) ----------------
D.dayKey = (t) => Math.floor(((t || Date.now()) - 10 * 3600e3) / 86400e3);   // a new day at 10:00 UTC (3 a.m. in Phoenix)
D.DAILY = {};
{
  const spawnsOn = {};
  for (const s of W.SPAWNS) { const m = s[5] || 'zone', def = D.MOBS[s[0]]; if (!def || def.boss || def.elite || def.rare || def.critter || def.named || def.noloot || !def.lvl) continue; (spawnsOn[m] = spawnsOn[m] || new Set()).add(s[0]); }
  const plural = (n) => /[^aeiou]y$/.test(n) ? n.slice(0, -1) + 'ies' : /(s|x|ch|sh)$/.test(n) ? n + 'es' : /man$/.test(n) ? n.slice(0, -3) + 'men' : n + 's';
  const LINES = [
    ['Thin Them Out', (m) => 'The ' + plural(m) + ' have been getting bolder every day. Thin them out before they get into town.', (m) => 'That\'ll keep them off the road a day or two. Come back tomorrow; they always do.'],
    ['Day Wages', (m) => 'Folks here pay day wages to anyone who\'ll ride out after the ' + plural(m) + '. It\'s honest work, and it\'s there every morning.', (m) => 'Here\'s your wage. Same again tomorrow, if you want it.'],
  ];
  for (const id in D.INNS) {
    const inn = D.INNS[id], list = [...(spawnsOn[inn.map] || [])].sort();
    if (!list.length) continue;
    const h = hash(id);
    for (let j = 0; j < Math.min(2, list.length); j++) {
      const mob = list[(h + j * 7) % list.length], def = D.MOBS[mob], L = LINES[j], lvl = def.lvl[0];
      const qid = 'day_' + id + '_' + j, n = j ? 10 : 8;
      const nm = def.n.replace(/^(The|A|An) /, '');
      D.QUESTS[qid] = { n: L[0] + ': ' + plural(nm), giver: id, lvl, req: [], daily: 1, at: null,
        text: L[1](nm), obj: [{ k: 'kill', mobs: [mob], n, d: plural(nm) + ' killed' }],
        xp: Math.round((D.XPNEXT[Math.min(D.MAXLVL - 1, lvl)] || 2000) * 0.07), money: 40 + lvl * 35, done: L[2](nm) };
      D.QUEST_ORDER.push(qid); D.DAILY[qid] = 1;
    }
  }
}
const Q = D.Q;
const baseCanTake = Q.canTake;
Q.canTake = (ch, id) => {
  const q = D.QUESTS[id]; if (!q || !q.daily) return baseCanTake(ch, id);
  const dd = ch.dday || D.clientDday || {};
  return !ch.quests[id] && ch.lvl >= q.lvl - 1 && dd[id] !== D.dayKey();
};
const baseTurnin = CMD.turnin;
CMD.turnin = function (w, p, m) {
  const q = D.QUESTS[m.q], had = q && p.ch.quests[m.q];
  baseTurnin(w, p, m);
  if (q && q.daily && had && !p.ch.quests[m.q]) { delete p.ch.qdone[m.q]; (p.ch.dday = p.ch.dday || {})[m.q] = D.dayKey(); }
};

// ---------------- emotes ----------------
// [what you see with no target, with a target ('%t'), the pose the rider strikes]
D.EMOTES = {
  wave: ['waves.', 'waves at %t.', 'wave'], dance: ['dances a jig.', 'dances with %t.', 'dance'], bow: ['bows.', 'bows before %t.', 'bow'],
  cheer: ['cheers!', 'cheers at %t!', 'cheer'], salute: ['salutes.', 'salutes %t.', 'salute'], tip: ['tips their hat.', 'tips their hat to %t.', 'tip'],
  point: ['points over yonder.', 'points at %t.', 'point'], laugh: ['laughs.', 'laughs at %t.', 'laugh'], clap: ['claps.', 'applauds %t.', 'clap'],
  kneel: ['kneels.', 'kneels before %t.', 'kneel'], sit: ['sits down.', 'sits down by %t.', 'sit'], cry: ['weeps.', 'weeps on %t\'s shoulder.', 'cry'],
  flex: ['flexes.', 'flexes at %t.', 'flex'], thank: ['says thank you.', 'thanks %t.', 'bow'], yes: ['nods.', 'nods at %t.', 'nod'], no: ['shakes their head.', 'shakes their head at %t.', 'no'],
  roar: ['lets out a yell.', 'hollers at %t.', 'cheer'], shrug: ['shrugs.', 'shrugs at %t.', 'shrug'], spit: ['spits.', 'spits at %t\'s boots.', 'nod'], hello: ['says howdy.', 'greets %t: howdy!', 'wave'],
};
D.EMOTE_LIST = Object.keys(D.EMOTES);
CMD.emote = function (w, p, m) {
  if (!p.ch || typeof m.k !== 'string' || !own(D.EMOTES, m.k)) return;
  if (p.emoT && w.t - p.emoT < 1) return; p.emoT = w.t;
  const E = D.EMOTES[m.k], t = m.t && w.ents.get(m.t);
  const txt = t && t !== p && w.same(t, p) ? E[1].replace('%t', t.name) : E[0];
  w.ev({ e: 'emote', s: p.id, n: p.name, txt, k: p.dead ? '' : E[2], map: p.map, inst: p.inst, x: p.x, z: p.z });
};
if (World.SLASH) {
  for (const k of D.EMOTE_LIST) if (!own(World.SLASH, k)) World.SLASH[k] = (w, p) => CMD.emote(w, p, { k, t: p.target });
  World.SLASH.e = World.SLASH.me = (w, p, a) => { if (a) w.ev({ e: 'emote', s: p.id, n: p.name, txt: String(a).slice(0, 120), k: '', map: p.map, inst: p.inst, x: p.x, z: p.z }); };
  World.SLASH.emotes = (w, p) => w.msg(p.id, 'Emotes: /' + D.EMOTE_LIST.join(', /') + '. /e text for your own.', 'sys');
}

// ---------------- trading between riders ----------------
D.TRADE_SLOTS = 6;
const tradeOf = (w, p) => p.trade && w.trades && w.trades.get(p.trade);
function tradeSend(w, T) {
  for (const id of [T.a, T.b]) {
    const me = w.ents.get(id), other = w.ents.get(id === T.a ? T.b : T.a); if (!me || !other) continue;
    const show = (x) => ({ items: T.off[x].items.map(it => Object.assign({}, it)), money: T.off[x].money, ok: T.ok[x] ? 1 : 0 });
    w.ev({ e: 'trade', to: id, other: other.name, mine: show(id), theirs: show(other.id), mineIdx: T.off[id].items.map(it => me.ch.bags.indexOf(it)) });
  }
}
function tradeClose(w, T, why) {
  if (!T) return; w.trades.delete(T.id);
  for (const id of [T.a, T.b]) { const e = w.ents.get(id); if (e) { e.trade = 0; w.ev({ e: 'tradeEnd', to: id, why: why || '' }); } }
}
CMD.tradeAsk = function (w, p, m) {
  const t = w.ents.get(m.id); if (!p.ch || !t || t.kind !== 'player' || t === p) return;
  if (t.bot) return w.msg(p.id, 'Hired guns don\'t trade.', 'err');
  if (!w.same(t, p) || d2(t, p) > 15 * 15) return w.msg(p.id, t.name + ' is too far away to trade.', 'err');
  if (p.trade || t.trade) return w.msg(p.id, 'One of you is already trading.', 'err');
  if (p.combat > 0 || t.combat > 0 || p.dead || t.dead) return w.msg(p.id, 'Not now.', 'err');
  t.tradeAsk = { from: p.id, t: w.t };
  w.ev({ e: 'tradeAsk', to: t.id, from: p.name });
  w.msg(p.id, 'You ask ' + t.name + ' to trade.', 'sys');
};
CMD.tradeYes = function (w, p) {
  const a = p.tradeAsk; p.tradeAsk = null; if (!a || w.t - a.t > 60) return;
  const o = w.ents.get(a.from); if (!o || o.trade || p.trade || !w.same(o, p) || d2(o, p) > 15 * 15) return w.msg(p.id, 'That trade fell through.', 'err');
  w.trades = w.trades || new Map(); w.tseq = (w.tseq || 0) + 1;
  const T = { id: w.tseq, a: o.id, b: p.id, off: { [o.id]: { items: [], money: 0 }, [p.id]: { items: [], money: 0 } }, ok: {} };
  w.trades.set(T.id, T); o.trade = p.trade = T.id;
  tradeSend(w, T);
};
CMD.tradeSet = function (w, p, m) {
  const T = tradeOf(w, p); if (!T || !Array.isArray(m.items)) return;
  const items = [];
  for (const i of m.items.slice(0, D.TRADE_SLOTS)) {
    if (!Number.isInteger(i) || i < 0 || i >= p.ch.bags.length) continue;
    const it = p.ch.bags[i]; if (items.includes(it)) continue;
    if (it.bound || it.keep || it.k === 'quest') { w.msg(p.id, it.n + ' is bound to you.', 'err'); continue; }
    items.push(it);
  }
  const money = Math.max(0, Math.min(p.ch.money, Math.floor(+m.money || 0)));
  T.off[p.id] = { items, money }; T.ok = {};
  tradeSend(w, T);
};
CMD.tradeOk = function (w, p) {
  const T = tradeOf(w, p); if (!T) return;
  T.ok[p.id] = 1; if (!T.ok[T.a] || !T.ok[T.b]) return tradeSend(w, T);
  const A = w.ents.get(T.a), B = w.ents.get(T.b); if (!A || !B) return tradeClose(w, T, 'The other rider left.');
  const oa = T.off[A.id], ob = T.off[B.id];
  const still = (e, o) => o.items.every(it => e.ch.bags.includes(it)) && e.ch.money >= o.money;
  if (!still(A, oa) || !still(B, ob)) return tradeClose(w, T, 'Something changed hands too soon. The trade is off.');
  const room = (e, give, get) => e.ch.bags.length - give.items.length + get.items.length <= w.cap(e);
  if (!room(A, oa, ob) || !room(B, ob, oa)) { T.ok = {}; tradeSend(w, T); return w.ev({ e: 'msg', txt: 'Not enough room in someone\'s bags.', k: 'err', to: p.id }); }
  A.ch.bags = A.ch.bags.filter(it => !oa.items.includes(it)); B.ch.bags = B.ch.bags.filter(it => !ob.items.includes(it));
  A.ch.bags.push(...ob.items); B.ch.bags.push(...oa.items);
  A.ch.money += ob.money - oa.money; B.ch.money += oa.money - ob.money;
  const line = (o) => [...o.items.map(it => it.n + (it.c > 1 ? ' x' + it.c : '')), o.money ? D.money(o.money) : ''].filter(Boolean).join(', ') || 'nothing';
  w.msg(A.id, 'Trade done with ' + B.name + '. You gave ' + line(oa) + ' and got ' + line(ob) + '.', 'sys');
  w.msg(B.id, 'Trade done with ' + A.name + '. You gave ' + line(ob) + ' and got ' + line(oa) + '.', 'sys');
  tradeClose(w, T, 'done');
};
CMD.tradeNo = function (w, p) { const T = tradeOf(w, p); if (T) tradeClose(w, T, p.name + ' called off the trade.'); else p.tradeAsk = null; };
World.tickHooks.push(function (w) {
  if (!w.trades || !w.trades.size) return;
  for (const T of [...w.trades.values()]) { const A = w.ents.get(T.a), B = w.ents.get(T.b); if (!A || !B || !w.same(A, B) || d2(A, B) > 20 * 20 || A.dead || B.dead) tradeClose(w, T, 'You moved too far apart. The trade is off.'); }
});
World.leaveHooks = World.leaveHooks || [];
World.leaveHooks.push(function (w, e) { const T = tradeOf(w, e); if (T) tradeClose(w, T, 'The other rider left.'); });

// ---------------- Heroic dungeons ----------------
D.HEROIC = { lvl: 3, hp: 1.35, dmg: 1.2, after: 2 };
// a posse may go in on Heroic when every rider (not the hired guns) is past the dungeon's level
D.heroicLvl = (key) => { const d = D.DUNGEONS[key]; return d ? Math.min(D.MAXLVL, d.hi + D.HEROIC.after) : 99; };
D.heroicOk = function (w, party, key) {
  const need = D.heroicLvl(key);
  return party.members.map(i => w.ents.get(i)).filter(e => e && !e.bot).every(e => e.ch.lvl >= need);
};
const baseSpawn = World.prototype.spawnMob;
World.prototype.spawnMob = function (type, map, inst, x, z, r) {
  const e = baseSpawn.call(this, type, map, inst, x, z, r);
  const I = inst && this.insts && this.insts.get(inst);
  if (I && I.heroic && !e.heroic) {
    e.heroic = 1; e.lvl += D.HEROIC.lvl; this.mobStats(e);
    e.mhp = Math.round(e.mhp * D.HEROIC.hp); e.dmg *= D.HEROIC.dmg; e.hp = e.mhp;
  }
  return e;
};
// every Heroic boss drops an extra epic, and the posse is paid for the clear
World.killHooks.push(function (w, m) {
  if (!m.heroic || !m.def || !m.def.boss) return;
  const real = [...w.ents.values()].filter(e => e.kind === 'player' && !e.bot && e.inst === m.inst);
  if (!real.length) return;
  const e = real[Math.floor(w.rand() * real.length)];
  const it = D.makeItem(w.rand, Math.min(D.MAXLVL, m.lvl), 3, null, e.cls, null, { bind: 'bop' }); it.heroic = 1; if (!/^Heroic /.test(it.n)) it.n = 'Heroic ' + it.n;
  w.give(e, Object.assign({ k: 'gear' }, it));
  for (const o of real) { o.ch.money += m.lvl * 40; if (o !== e) w.ev({ e: 'loot', to: o.id, txt: e.name + ' receives ' + it.n + '.', q: 3 }); w.ev({ e: 'loot', to: o.id, txt: 'Heroic purse: ' + D.money(m.lvl * 40) + '.', q: -1 }); }
});
World.meHooks.push(function (w, p, me) { const I = p.inst && w.insts.get(p.inst); if (I && I.heroic) me.hero = 1; });

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
