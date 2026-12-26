// SUNDOWN REACH - 0.44 (used by every third zone since): what the third zones (levels 15 to 20) add to the world.
// Contested ground: a few marked places in each third zone where riders who have chosen to ride flagged may fight each
// other. Flagging is your own choice (the J window), it never happens by itself, and nobody can hurt you there unless
// you are flagged too, so the fighting stays with the players who want it. A win pays bounty marks, at most once every
// five minutes for the same rider, and nothing for a rider six or more levels below you; a death costs no repairs.
// World bosses: one huge foe per third zone, with a long respawn and a warning to everyone on the map when it rises.
// Every rider who fought it shares the credit, the quest and a chance at its own loot, not just the first posse.
// Elites in the third zones also have the Brimstone Basin elites' small chance at an epic Plan.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };

D.WBOSS_RESPAWN = 1500;            // seconds a world boss stays down
D.WAR = { marks: 5, again: 300, gap: 6, minLvl: 10 };
if (D.ACH_BY && !D.ACH_BY.warground) { const A = { id: 'warground', cat: 3, n: 'Contested Ground', d: 'Win ten fights against flagged riders on contested ground.', pts: 15, need: 10, how: 'war:kill' }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; }

// ---------------- contested ground ----------------
W.CONTESTED = W.CONTESTED || {};   // map -> [{ n, x, z, r }]
W.contestedAt = (map, x, z) => { const L = W.CONTESTED[map]; if (!L) return null; for (const c of L) if (Math.hypot(x - c.x, z - c.z) < c.r) return c; return null; };
const flagged = (e) => !!(e && e.kind === 'player' && e.ch && e.ch.flag && !e.dead);
const onGround = (e) => !e.inst && !!W.contestedAt(e.map, e.x, e.z);
const war = (a, b) => !!(a && b && a !== b && flagged(a) && flagged(b) && a.map === b.map && a.inst === b.inst && !(a.party && a.party === b.party) && onGround(a) && onGround(b));
World.war = war;
const baseHostile = World.prototype.hostile, baseFriendly = World.prototype.friendly;
World.prototype.hostile = function (a, b) { return baseHostile.call(this, a, b) || war(a, b); };
World.prototype.friendly = function (a, b) { return baseFriendly.call(this, a, b) && !war(a, b); };

World.commands = World.commands || {};
const CMD = World.commands;
CMD.warFlag = function (w, p) {
  const ch = p.ch; if (!ch || p.bot) return;
  if (!ch.flag) {
    if (ch.lvl < D.WAR.minLvl) return w.msg(p.id, 'You can ride flagged from level ' + D.WAR.minLvl + '.', 'err');
    ch.flag = 1; w.msg(p.id, 'You ride flagged. On contested ground, flagged riders of the other side can fight you, and you them.', 'sys');
  } else {
    if (p.combat > 0) return w.msg(p.id, 'Not while you are fighting.', 'err');
    if (onGround(p)) return w.msg(p.id, 'Step off the contested ground first.', 'err');
    ch.flag = 0; w.msg(p.id, 'You no longer ride flagged.', 'sys');
  }
};
// a win on contested ground
const baseKill = World.prototype.kill;
World.prototype.kill = function (t, s) {
  if (t.kind === 'player' && s && s.kind === 'player' && war(s, t)) {
    const ch = s.ch, last = (ch.warLast || (ch.warLast = {}));
    const pay = t.ch.lvl > ch.lvl - D.WAR.gap && !(t.ch.name in last && this.t - last[t.ch.name] < D.WAR.again);
    if (pay) { last[t.ch.name] = this.t; ch.honor = (ch.honor | 0) + D.WAR.marks; World.fire && World.fire(this, s, 'war', 'kill'); this.msg(s.id, 'You beat ' + t.name + ' on contested ground. +' + D.WAR.marks + ' bounty marks.', 'xp'); }
    else this.msg(s.id, 'You beat ' + t.name + ', but there are no marks for it this time.', 'sys');
    for (const k of Object.keys(last)) if (this.t - last[k] > D.WAR.again) delete last[k];
    // a death in a fight you chose costs no repairs: the base kill skips the wear for duellists
    const was = t.duel; t.duel = -1; const r = baseKill.call(this, t, s); t.duel = was || 0; return r;
  }
  return baseKill.call(this, t, s);
};
World.meHooks = World.meHooks || [];
World.meHooks.push(function (w, p, me) {
  if (!p.ch) return;
  me.flag = p.ch.flag ? 1 : 0;
  const c = !p.inst && W.contestedAt(p.map, p.x, p.z); if (c) me.war = c.n;
  if (p.ch.flag && c) {
    const f = []; for (const e of w.ents.values()) if (e.kind === 'player' && e !== p && e.map === p.map && d2(e, p) < 120 * 120 && war(p, e)) f.push(e.id);
    if (f.length) me.foes = (me.foes || []).concat(f);
  }
});

// ---------------- world bosses ----------------
const baseDead = World.prototype.mobDead;
World.prototype.mobDead = function (e, dt) {
  if (e.def && e.def.wboss && !e.inst && this.t - e.deadAt < D.WBOSS_RESPAWN) return;
  const was = e.dead; baseDead.call(this, e, dt);
  if (was && !e.dead && e.def && e.def.wboss) wbossRises(this, e);
};
function wbossRises(w, e) {
  const R = D.REGIONS[e.map], txt = (e.def.rise || e.name + ' has risen.') + (R ? ' (' + (W.areaName(e.map, e.x, e.z) || R.n) + ')' : '');
  for (const p of w.ents.values()) if (p.kind === 'player' && !p.bot && p.map === e.map && !p.inst) { w.msg(p.id, txt, 'lvl'); w.ev({ e: 'wboss', to: p.id, n: e.name, txt }); }
}
// everyone who fought it shares the kill
const baseReward = World.prototype.reward;
World.prototype.reward = function (m, s) {
  const r = baseReward.call(this, m, s);
  if (!m.def || !m.def.wboss || m.inst) return r;
  const had = new Set(m.lootedBy || []), extra = [];
  for (const id of m.threat.keys()) { const p = this.ents.get(id); if (p && p.kind === 'player' && !p.bot && !had.has(id) && this.same(p, m) && d2(p, m) < 120 * 120) extra.push(p); }
  for (const p of extra) {
    const diff = m.lvl - p.ch.lvl; this.giveXp(p, Math.round((20 + m.lvl * 14) * 6 * Math.max(0.3, Math.min(1.4, 1 + diff * 0.15)) / 4));
    const money = Math.round(m.lvl * 40 * (0.8 + this.rand() * 0.4)); p.ch.money += money; this.ev({ e: 'loot', to: p.id, txt: 'You share in the bounty on ' + m.name + ': ' + D.money(money) + '.', q: -1 });
    const T = D.NAMED[m.ty];
    if (T && this.rand() < (m.def.shareCh || 0.25)) { const pool = T.items.filter(e => !e.cls || e.cls === p.cls); const pick = (pool.length ? pool : T.items)[Math.floor(this.rand() * (pool.length || T.items.length))]; const it = D.namedItem(pick, m.lvl, T.ilb, null); this.give(p, Object.assign({ k: 'gear' }, it)); }
  }
  if (extra.length) m.lootedBy = (m.lootedBy || []).concat(extra.map(p => p.id));
  for (const id of m.lootedBy || []) { const p = this.ents.get(id); if (p && !p.bot) World.fire && World.fire(this, p, 'wboss', m.ty); }
  for (const p of this.ents.values()) if (p.kind === 'player' && !p.bot && p.map === m.map && !p.inst) this.msg(p.id, m.name + ' has fallen.', 'lvl');
  return r;
};

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
