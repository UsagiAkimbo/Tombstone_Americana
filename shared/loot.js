// SUNDOWN REACH - corpse loot. A kill leaves its money and items on the body; the riders who earned it open the
// body (right-click or F) and take what they want. Runs inside the authoritative world (page for solo, server online),
// so every take is checked here: only eligible riders, in reach, once per item.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };
const isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const REACH = 7;          // yards to open a body
const KEEP = 12;          // the window closes past this
const HOLD = 75;          // an unlooted body waits this long (seconds) before the creature comes back
D.LOOT_HOLD = HOLD;

World.lootHooks = World.lootHooks || [];
// junk that fits what you killed (the old mixed list still drops now and then)
D.JUNK_BY_KIND = {
  beast: [['Cracked Fang', 7], ['Matted Fur', 9], ['Coyote Pelt', 14], ['Chewed Bone', 4]],
  spider: [['Spider Silk', 18], ['Broken Mandible', 11], ['Husked Egg Sac', 15]],
  human: [['Torn Kerchief', 10], ['Tarnished Ring', 30], ['Rusty Cartridge', 6], ['Bent Spur', 8], ['Marked Card', 12], ['Wanted Poster', 5]],
  undead: [['Grave Dirt', 9], ['Coffin Nail', 7], ['Miner\'s Tag', 13], ['Chewed Bone', 4]],
};   // (w, mob, loot, rand, riders) -> add to loot.items
const left = (L) => !!L && (L.money > 0 || L.items.length > 0);

// xp is still shared on the kill; money and items now wait on the body
World.prototype.reward = function (m, s) {
  const tag = m.tag; if (!tag) return;
  let grp;
  if (tag[0] === 'p') { const p = this.parties.get(+tag.slice(1)); grp = p ? p.members.map(id => this.ents.get(id)).filter(Boolean) : []; }
  else { const e = this.ents.get(+tag.slice(1)); grp = e ? [e] : []; }
  grp = grp.filter(e => this.same(e, m) && d2(e, m) < 90 * 90);
  const real = grp.filter(e => !e.bot && e.ch);   // security 5: only riders get experience and loot (a creature credited with a kill has no sheet)
  if (!grp.length) return;
  m.lootedBy = grp.map(e => e.id);
  const n = grp.length, base = (20 + m.lvl * 14) * (m.def.boss ? 6 : m.def.elite ? 2.2 : 1);
  for (const e of real) {
    const diff = m.lvl - e.lvl; if (diff <= -5 && !m.def.boss) continue;
    const xp = Math.round(base * clamp(1 + diff * 0.15, 0.15, 1.6) / n * (1 + 0.15 * (n - 1)));
    this.giveXp(e, xp);
  }
  m.loot = null;
  if (m.def.noloot || !real.length) return;
  const rr = this.rand, L = { money: 0, items: [], who: real.map(e => e.id), seq: 1 };
  const add = (it) => { it.lid = L.seq++; L.items.push(it); };
  L.add = add;
  // undead and wraiths carry little coin; outlaws carry the most
  const kind = m.def.kind, coin = kind === 'human' ? 1.25 : kind === 'undead' ? 0.6 : kind === 'beast' || kind === 'spider' ? 0.35 : 1;
  if (kind !== 'beast' || m.def.boss || m.def.elite || rr() < 0.25)
    L.money = Math.max(1, Math.round((m.lvl * 9 + rr() * m.lvl * 8) * (m.def.boss ? 8 : m.def.elite ? 2.5 : 1) * coin));
  if (kind !== 'undead' || rr() < 0.5) if (rr() < (m.def.elite ? 0.7 : 0.38)) {
    const j = D.JUNK_BY_KIND && D.JUNK_BY_KIND[kind] && rr() < 0.7 ? D.JUNK_BY_KIND[kind][Math.floor(rr() * D.JUNK_BY_KIND[kind].length)] : D.JUNK[Math.floor(rr() * D.JUNK.length)];
    add({ k: 'junk', n: j[0], v: j[1] + m.lvl * 2, c: 1 });
  }
  const drops = m.def.boss ? 2 + (real.length > 2 ? 1 : 0) : (rr() < (m.def.named ? 1 : m.def.elite ? 0.35 : 0.09) ? 1 : 0);
  for (let i = 0; i < drops; i++) {
    const roll = rr();
    const q = m.def.boss ? (roll < 0.5 ? 3 : 2) : m.def.elite ? (roll < 0.5 ? 2 : 1) : (roll < 0.55 ? 0 : roll < 0.93 ? 1 : 2);
    const e = real[(m.id + i) % real.length];
    const it = D.makeItem(rr, Math.max(1, m.lvl + (rr() < 0.3 ? 1 : 0)), q, null, rr() < 0.7 ? e.cls : null);
    add(Object.assign({ k: 'gear' }, it));
  }
  for (const h of World.lootHooks) h(this, m, L, rr, real);
  delete L.add;
  if (left(L)) m.loot = L;
};

World.prototype.canLoot = function (m, pid) { return m.kind === 'mob' && m.dead && left(m.loot) && m.loot.who.includes(pid); };
World.prototype.corpseVisible = function (m) { const a = this.t - m.deadAt; return a <= 15 || (a <= HOLD + 2 && left(m.loot)); };

// bodies with loot on them hold off the respawn for a while
const baseDead = World.prototype.mobDead;
World.prototype.mobDead = function (e, dt) {
  if (!e.inst && left(e.loot) && this.t - e.deadAt < HOLD) return;
  baseDead.call(this, e, dt);
  if (!e.dead) { e.loot = null; e.skinned = false; }
};

// what a rider sees in the window: items as they are (so tooltips work) plus a loot id to take them by
function view(m) {
  const L = m.loot;
  return { e: 'lootwin', id: m.id, n: m.name, $: L.money, it: L.items.map(it => { const o = Object.assign({}, it); return o; }) };
}
function close(w, p) { if (p.lootWin) { p.lootWin = 0; w.ev({ e: 'lootwin', to: p.id, close: 1 }); } }
function body(w, p, id) {
  const m = w.ents.get(id);
  if (!m || m.kind !== 'mob' || !w.same(m, p) || p.dead) return null;
  if (!w.canLoot(m, p.id)) return null;
  return m;
}
function payMoney(w, m) {
  const L = m.loot; if (!L || L.money <= 0) return;
  const here = L.who.map(id => w.ents.get(id)).filter(e => e && e.ch && w.same(e, m) && d2(e, m) < 90 * 90);
  if (!here.length) return;
  const share = Math.max(1, Math.floor(L.money / here.length));
  for (const e of here) { e.ch.money += share; w.ev({ e: 'loot', to: e.id, txt: here.length > 1 ? 'Your share of the loot: ' + D.money(share) + '.' : 'You loot ' + D.money(share) + '.', q: -1 }); }
  L.money = 0;
}
function takeOne(w, p, m, lid) {
  const L = m.loot;
  if (lid === 0) { payMoney(w, m); return true; }
  const i = L.items.findIndex(it => it.lid === lid); if (i < 0) return false;
  const it = Object.assign({}, L.items[i]); delete it.lid;
  if (!w.give(p, it)) return false; // bags full: it stays on the body
  L.items.splice(i, 1);
  for (const id of L.who) if (id !== p.id) { const o = w.ents.get(id); if (o && w.same(o, m)) w.ev({ e: 'loot', to: id, txt: p.name + ' takes ' + it.n + '.', q: it.k === 'gear' ? it.q : 0 }); }
  if (World.fire) World.fire(w, p, 'loot', it.k);
  return true;
}
function after(w, p, m) {
  // refresh every open window on this body, close the ones that are empty
  for (const id of m.loot ? m.loot.who : []) {
    const o = w.ents.get(id); if (!o || o.lootWin !== m.id) continue;
    if (left(m.loot)) w.ev(Object.assign({ to: id }, view(m))); else close(w, o);
  }
  if (!left(m.loot)) { m.loot = null; if (p.lootWin === m.id) close(w, p); if (World.fire) World.fire(w, p, 'body', m.def.kind); }
}

const CMD = World.commands = World.commands || {};
CMD.lootOpen = function (w, p, m) {
  const id = Number.isInteger(m.id) ? m.id : 0, b = body(w, p, id);
  if (!b) { const t = w.ents.get(id); if (t && t.kind === 'mob' && t.dead && t.loot && !t.loot.who.includes(p.id)) w.msg(p.id, 'That isn\'t yours to loot.', 'err'); return; }
  if (d2(b, p) > REACH * REACH) return w.msg(p.id, 'You are too far away.', 'err');
  p.lootWin = b.id;
  if (m.all) { CMD.lootAll(w, p, { id }); return; }
  w.ev(Object.assign({ to: p.id }, view(b)));
};
CMD.lootTake = function (w, p, m) {
  const b = body(w, p, Number.isInteger(m.id) ? m.id : 0); if (!b || p.lootWin !== b.id || !isInt(m.l, 0, 1e6)) return;
  if (d2(b, p) > KEEP * KEEP) return close(w, p);
  takeOne(w, p, b, m.l); after(w, p, b);
};
CMD.lootAll = function (w, p, m) {
  const b = body(w, p, Number.isInteger(m.id) ? m.id : 0); if (!b || d2(b, p) > KEEP * KEEP) return;
  if (p.lootWin !== b.id) { if (d2(b, p) > REACH * REACH) return; p.lootWin = b.id; }
  payMoney(w, b);
  for (const it of b.loot.items.slice()) if (!takeOne(w, p, b, it.lid)) break;
  after(w, p, b);
};
CMD.lootClose = function (w, p) { if (p.lootWin) p.lootWin = 0; };

World.tickHooks.push(function (w) {
  for (const p of w.ents.values()) {
    if (p.kind !== 'player' || !p.lootWin) continue;
    const m = w.ents.get(p.lootWin);
    if (!m || !w.canLoot(m, p.id) || !w.same(m, p) || d2(m, p) > KEEP * KEEP || p.dead) close(w, p);
  }
});

if (typeof module !== 'undefined' && module.exports) module.exports = { left }; else root.WWL = { left };
})(typeof self !== 'undefined' ? self : this);
