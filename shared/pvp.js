// SUNDOWN REACH - player against player: duels anywhere in the Reach, and Gallows Flats, a 5 against 5 battleground
// (Union against Confederacy since 0.59) fought over three holdings. Bounty marks from the Flats buy gear at the Bounty Office.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };
const lc = (s) => String(s).toLowerCase();

D.BG = {
  n: 'Gallows Flats', size: 5, win: 150, limit: 480, prep: 15, capT: 6, capR: 8, tickT: 2, wait: 8,
  // 0.59: the Flats are fought Union against Confederacy
  teams: [{ n: 'Union', c: '#5a7ae0', side: 'union', base: { x: 108, z: -150 } }, { n: 'Confederacy', c: '#c8b490', side: 'confed', base: { x: 205, z: -58 } }],
  pts: [{ n: 'Water Tower', x: 122, z: -92 }, { n: 'Gallows', x: 158, z: -112 }, { n: 'Rail Depot', x: 174, z: -84 }],
  bound: { x0: 85, x1: 230, z0: -175, z1: -35 },
};
D.BOUNTY_GOODS = [[60, 'trinket', 'Marshal\'s Star'], [90, 'chest', 'Regulator\'s Duster'], [120, 'weapon', 'Peacemaker\'s']];
W.NPCS.push({ id: 'bounty', sex: 'f', n: 'Tilly Voss', t: 'Bounty Office', x: 44, z: 104, ry: -Math.PI / 2, col: 0x3a2a2a, hat: 0x1a1010, hello: 'The Flats out in the Scorch are where folks settle things with lead. Bring back bounty marks and I\'ll kit you out.' });

// ---------------- who may hurt whom ----------------
const pvp = (a, b) => !!(a && b && a !== b && a.kind === 'player' && b.kind === 'player' &&
  ((a.duelOn && a.duel === b.id && b.duel === a.id) || (a.bg && a.bg === b.bg && a.bgTeam !== b.bgTeam)));
World.pvp = pvp;
const baseHostile = World.prototype.hostile, baseFriendly = World.prototype.friendly;
World.prototype.hostile = function (a, b) { return baseHostile.call(this, a, b) || pvp(a, b); };
World.prototype.friendly = function (a, b) { return baseFriendly.call(this, a, b) && !pvp(a, b) && !(a.bg && b.bg && a.bgTeam !== b.bgTeam); };
const foesOf = (w, p) => { const out = []; if (p.duelOn && p.duel) out.push(p.duel); if (p.bg) for (const e of w.ents.values()) if (e.bg === p.bg && e.bgTeam !== p.bgTeam) out.push(e.id); return out; };

// ---------------- duels ----------------
function endDuel(w, win, lose, why) {
  for (const [a, b] of [[win, lose], [lose, win]]) if (a) {
    a.duel = 0; a.duelOn = false; a.duelReq = null; a.duelFlag = null;
    if (a.target === (b && b.id)) a.autoOn = false;
    if (b) a.auras = a.auras.filter(x => x.src !== b.id && x.src !== b);
  }
  if (win && lose) {
    for (const e of w.ents.values()) if (e.kind === 'player' && !e.bot && e.map === win.map && e.inst === win.inst && d2(e, win) < 60 * 60) w.ev({ e: 'chat', to: e.id, k: 'system', n: '', txt: win.name + ' has ' + (why === 'flee' ? 'won the duel against ' + lose.name + ', who ran off.' : 'defeated ' + lose.name + ' in a duel.') });
    World.fire && World.fire(w, win, 'duel', 'win');
  }
}
const baseKill = World.prototype.kill;
World.prototype.kill = function (t, s) {
  if (t.kind === 'player' && t.duelOn && s && s.kind === 'player' && s.id === t.duel) { t.hp = 1; t.autoOn = false; t.cast = null; endDuel(this, s, t); return; }
  if (t.kind === 'player' && t.duelOn) { const o = this.ents.get(t.duel); endDuel(this, o, t); }
  if (t.kind === 'player' && t.bg && s && s.kind === 'player' && s.bg === t.bg) bgKill(this, t, s);
  return baseKill.call(this, t, s);
};
World.commands = World.commands || {};
const CMD = World.commands;
CMD.duel = function (w, p, m) {
  const t = w.ents.get(m.id);
  if (!t || t.kind !== 'player' || t === p) return w.msg(p.id, 'Pick another rider to duel.', 'err');
  if (p.map !== 'zone' || p.inst || t.inst !== p.inst || t.map !== p.map || d2(t, p) > 30 * 30) return w.msg(p.id, 'You need to be close to them, out in the Reach.', 'err');
  if (p.dead || t.dead || p.duel || t.duel || p.combat > 0) return w.msg(p.id, 'Not right now.', 'err');
  if (t.ch && Array.isArray(t.ch.ignore) && t.ch.ignore.includes(lc(p.name))) return w.msg(p.id, t.name + ' is not listening to you.', 'err');
  if (t.bot) { if (w.rand() < 0.5) return w.msg(p.id, t.name + ' tips their hat and declines.', 'sys'); t.duelReq = { from: p.id, t: w.t }; return CMD.duelYes(w, t, {}); }
  t.duelReq = { from: p.id, t: w.t }; p.duelAsked = t.id;
  w.ev({ e: 'duelreq', to: t.id, from: p.name }); w.msg(p.id, 'You challenge ' + t.name + ' to a duel.', 'sys');
};
CMD.duelYes = function (w, p) {
  const r = p.duelReq; p.duelReq = null; if (!r || w.t - r.t > 30) return;
  const o = w.ents.get(r.from); if (!o || o.duel || p.duel || o.dead || p.dead || !w.same(o, p) || d2(o, p) > 40 * 40) return;
  const flag = { x: (o.x + p.x) / 2, z: (o.z + p.z) / 2 };
  for (const [a, b] of [[o, p], [p, o]]) { a.duel = b.id; a.duelOn = false; a.duelAt = w.t + 3; a.duelFlag = flag; w.ev({ e: 'duel', to: a.id, st: 'count', o: b.name }); }
};
CMD.duelNo = function (w, p) { const r = p.duelReq; p.duelReq = null; if (r) { const o = w.ents.get(r.from); if (o) w.msg(o.id, p.name + ' declines your duel.', 'sys'); } };
CMD.duelQuit = function (w, p) { if (!p.duel) return; const o = w.ents.get(p.duel); endDuel(w, o, p, 'flee'); };
World.tickHooks.push(function (w) {
  for (const p of w.ents.values()) {
    if (p.kind !== 'player' || !p.duel) continue;
    const o = w.ents.get(p.duel);
    if (!o || o.duel !== p.id) { endDuel(w, null, p); continue; }
    if (!p.duelOn && w.t >= p.duelAt) { p.duelOn = true; w.ev({ e: 'duel', to: p.id, st: 'go', o: o.name }); }
    if (p.duelFlag && (d2(p, p.duelFlag) > 45 * 45 || p.map !== o.map || p.inst !== o.inst)) endDuel(w, o, p, 'flee');
  }
});

// ---------------- Gallows Flats ----------------
const BG_INST = 5000;
const bgOf = (w, p) => p.bg && w.bgs ? w.bgs.get(p.bg) : null;
function botFor(w, bg, team, lvl, cls) {
  const used = new Set([].concat(...bg.teams).map(id => { const e = w.ents.get(id); return e && e.name; }));
  const pool = D.BOTNAMES.filter(n => !used.has(n)), name = pool[Math.floor(w.rand() * pool.length)] || 'Drifter';
  const ch = w.newChar(cls, name); ch.lvl = lvl;
  for (const s of ['weapon', 'chest', 'legs']) ch.eq[s] = Object.assign({ k: 'gear' }, D.makeItem(w.rand, lvl, 1, s, cls));
  ch.bags.push({ k: 'con', id: 'snakeoil', n: 'Snake Oil', c: 3, v: 10 });
  const b = w.addPlayer(ch, { bot: true, ai: 'bg' }); w.recalc(b); b.hp = b.mhp; b.res = b.rt === 'fury' ? 0 : b.mres;
  return b;
}
function put(w, e, bg, team) {
  const B = D.BG.teams[team].base;
  e.bgBack = e.bgBack || { map: e.map, inst: e.inst, x: e.x, z: e.z };
  e.bg = bg.id; e.bgTeam = team; e.map = 'zone'; e.inst = bg.inst; e.ride = null; e.autoOn = false; e.target = 0;
  e.x = B.x + (w.rand() - 0.5) * 6; e.z = B.z + (w.rand() - 0.5) * 6; e.y = W.zoneHeight(e.x, e.z); e.tp++;
  e.auras = e.auras.filter(a => a.kind === 'aura' || a.kind === 'buff');
  bg.teams[team].push(e.id); bg.stats[e.id] = { k: 0, d: 0, c: 0, n: e.name, t: team };
}
function startBg(w, players) {
  w.bgs = w.bgs || new Map(); w.bgSeq = (w.bgSeq || 0) + 1;
  const id = w.bgSeq, bg = { id, inst: BG_INST + id, teams: [[], []], score: [0, 0], pts: D.BG.pts.map(() => ({ own: -1, cap: 0 })), start: w.t, on: w.t + D.BG.prep, tickT: 0, done: 0, stats: {}, bots: [] };
  w.bgs.set(id, bg);
  // 0.59: riders fight for their own side; anyone who hasn't chosen one fills the smaller team, strongest first
  const sided = players.filter(p => p.ch.side === 'union' || p.ch.side === 'confed'), free = players.filter(p => !sided.includes(p));
  for (const p of sided) put(w, p, bg, p.ch.side === 'union' ? 0 : 1);
  free.sort((a, b) => b.ch.lvl - a.ch.lvl).forEach(p => put(w, p, bg, bg.teams[0].length <= bg.teams[1].length ? 0 : 1));
  const lvl = Math.max(1, Math.round(players.reduce((s, p) => s + p.ch.lvl, 0) / players.length));
  const mix = [['warden', 'usoldier', 'madsci', 'drifter', 'gunslinger'], ['warden', 'csoldier', 'lamplighter', 'drifter', 'hexer']];
  for (let t = 0; t < 2; t++) for (let i = bg.teams[t].length; i < D.BG.size; i++) { const b = botFor(w, bg, t, Math.max(1, lvl + (i % 3) - 1), mix[t][i]); b.ch.side = D.BG.teams[t].side; bg.bots.push(b.id); put(w, b, bg, t); }
  for (let t = 0; t < 2; t++) for (const pid of bg.teams[t]) w.ev({ e: 'bg', to: pid, st: 'start', team: t });
  return bg;
}
function sendBack(w, e) {
  const bk = e.bgBack || { map: 'zone', inst: 0, x: W.START.x, z: W.START.z };
  e.bg = 0; e.bgTeam = 0; e.bgBack = null; e.autoOn = false; e.target = 0;
  if (e.dead) { e.dead = false; e.hp = Math.round(e.mhp * 0.5); }
  const rm = !!W.ROOMS[bk.map]; e.map = rm ? 'zone' : bk.map; e.inst = 0; e.x = rm ? W.START.x : bk.x; e.z = rm ? W.START.z : bk.z; e.y = W.heightAt(e.map, e.x, e.z); e.tp++;
}
function finish(w, bg, winner) {
  bg.done = w.t; bg.winner = winner;
  for (let t = 0; t < 2; t++) for (const pid of bg.teams[t]) {
    const e = w.ents.get(pid); if (!e || e.bot) continue;
    const won = t === winner, marks = won ? 30 : winner < 0 ? 18 : 12, money = Math.round((won ? 60 : 25) * e.ch.lvl), xp = Math.round((D.XPNEXT[e.ch.lvl] || 0) * (won ? 0.18 : 0.08));
    e.ch.honor = (e.ch.honor | 0) + marks; e.ch.money += money; if (xp) w.giveXp(e, xp);
    e.ch.bgW = (e.ch.bgW | 0) + (won ? 1 : 0); e.ch.bgN = (e.ch.bgN | 0) + 1;
    w.ev({ e: 'bg', to: pid, st: 'end', win: winner, team: t, marks, money, score: bg.score });
    if (World.fire) { World.fire(w, e, 'bg', 'play'); if (won) World.fire(w, e, 'bg', 'win'); }
  }
}
function closeBg(w, bg) {
  for (let t = 0; t < 2; t++) for (const pid of bg.teams[t]) { const e = w.ents.get(pid); if (!e) continue; if (e.bot) w.remove(e); else sendBack(w, e); }
  w.bgs.delete(bg.id);
}
function bgKill(w, t, s) {
  const bg = bgOf(w, t); if (!bg) return;
  if (bg.stats[s.id]) bg.stats[s.id].k++; if (bg.stats[t.id]) bg.stats[t.id].d++;
  if (!s.bot) World.fire && World.fire(w, s, 'bg', 'kill');
}
function bgLeave(w, e, quiet) {
  const bg = bgOf(w, e); if (!bg) return;
  for (const team of bg.teams) { const i = team.indexOf(e.id); if (i >= 0) team.splice(i, 1); }
  sendBack(w, e); if (!quiet) w.msg(e.id, 'You left ' + D.BG.n + '.', 'sys');
}
// the release button sends you to your side's camp
const baseRelease = World.prototype.release;
World.prototype.release = function (e) {
  const bg = bgOf(this, e);
  if (bg && e.dead) { const B = D.BG.teams[e.bgTeam].base; return this.revive(e, { map: 'zone', inst: bg.inst, x: B.x, z: B.z }, 1); }
  return baseRelease.call(this, e);
};
World.tickHooks.push(function (w, dt) {
  // the queue: start as soon as someone has waited a few seconds; bots fill the empty saddles
  if (w.bgQ && w.bgQ.length) {
    w.bgQ = w.bgQ.filter(q => { const e = w.ents.get(q.id); return e && !e.bg && !e.dead; });
    if (w.bgQ.length && (w.t - w.bgQ[0].t >= D.BG.wait || w.bgQ.length >= D.BG.size * 2)) {
      // 0.66: one bracket at a time (10-19, 20-29 ... 60), the first in line's
      const br = (q) => { const e = w.ents.get(q.id); return D.bracket && e && e.ch ? D.bracket(e.ch.lvl) : 0; }, b0 = br(w.bgQ[0]);
      const mine = w.bgQ.filter(q => br(q) === b0).slice(0, D.BG.size * 2); w.bgQ = w.bgQ.filter(q => !mine.includes(q));
      const take = mine.map(q => w.ents.get(q.id)).filter(e => e && !e.duel && e.map === 'zone' && !e.inst);
      if (take.length) startBg(w, take);
    }
  }
  if (!w.bgs) return;
  for (const bg of [...w.bgs.values()]) {
    if (bg.done) { if (w.t - bg.done > 12) closeBg(w, bg); continue; }
    const members = [0, 1].map(t => bg.teams[t].map(id => w.ents.get(id)).filter(Boolean));
    for (const team of members) for (const e of team) {
      // stay on the Flats; the dead come back at camp
      const Bd = D.BG.bound; if (!e.dead && (e.x < Bd.x0 || e.x > Bd.x1 || e.z < Bd.z0 || e.z > Bd.z1)) { e.x = Math.max(Bd.x0, Math.min(Bd.x1, e.x)); e.z = Math.max(Bd.z0, Math.min(Bd.z1, e.z)); e.tp++; }
      if (e.dead && w.t - e.deadAt > (e.bot ? 6 : 20)) w.release(e);
      // before the gates open nobody leaves camp
      if (w.t < bg.on) { const B = D.BG.teams[e.bgTeam].base; if (d2(e, B) > 14 * 14) { e.x = B.x; e.z = B.z; e.y = W.zoneHeight(e.x, e.z); e.tp++; } }
    }
    if (!members[0].concat(members[1]).some(e => !e.bot)) { finish(w, bg, -1); continue; }
    if (w.t < bg.on) continue;
    if (!bg.opened) { bg.opened = 1; for (const team of members) for (const e of team) w.ev({ e: 'bg', to: e.id, st: 'go' }); }
    // holdings
    bg.pts.forEach((P, i) => {
      const at = D.BG.pts[i], n = [0, 0];
      for (let t = 0; t < 2; t++) for (const e of members[t]) if (!e.dead && d2(e, at) < D.BG.capR * D.BG.capR) n[t]++;
      if (n[0] && n[1]) return;               // contested
      const t = n[0] ? 0 : n[1] ? 1 : -1; if (t < 0) return;
      const dir = t ? 1 : -1, rate = dt / D.BG.capT * (1 + 0.25 * (Math.min(3, n[t]) - 1));
      if (P.own === t) { P.cap = dir; return; }
      P.cap = Math.max(-1, Math.min(1, P.cap + dir * rate));
      if (P.own >= 0 && Math.sign(P.cap) !== (P.own ? 1 : -1)) { P.own = -1; for (const e of members[0].concat(members[1])) w.ev({ e: 'bg', to: e.id, st: 'lost', p: i, team: 1 - t }); }
      if (Math.abs(P.cap) >= 1) { P.own = t; for (const e of members[t]) if (!e.dead && d2(e, at) < D.BG.capR * D.BG.capR && bg.stats[e.id]) { bg.stats[e.id].c++; if (!e.bot) World.fire && World.fire(w, e, 'bg', 'cap'); } for (const e of members[0].concat(members[1])) w.ev({ e: 'bg', to: e.id, st: 'cap', p: i, team: t }); }
    });
    bg.tickT += dt;
    if (bg.tickT >= D.BG.tickT) { bg.tickT = 0; for (const P of bg.pts) if (P.own >= 0) bg.score[P.own] = Math.min(D.BG.win, bg.score[P.own] + (bg.pts.filter(q => q.own === P.own).length === 3 ? 3 : 2)); }
    const humans = members[0].concat(members[1]).filter(e => !e.bot).length;
    if (bg.score[0] >= D.BG.win || bg.score[1] >= D.BG.win || w.t - bg.on > D.BG.limit || !humans)
      finish(w, bg, bg.score[0] === bg.score[1] ? -1 : bg.score[0] > bg.score[1] ? 0 : 1);
  }
});
World.leaveHooks = World.leaveHooks || [];
World.leaveHooks.push(function (w, e) {
  if (w.bgQ) w.bgQ = w.bgQ.filter(q => q.id !== e.id);
  if (e.duel) { const o = w.ents.get(e.duel); endDuel(w, o, e, 'flee'); }
  if (e.bg) bgLeave(w, e, true);
});
CMD.bgQueue = function (w, p) {
  w.bgQ = w.bgQ || [];
  const i = w.bgQ.findIndex(q => q.id === p.id);
  if (i >= 0) { w.bgQ.splice(i, 1); return w.msg(p.id, 'You left the line for ' + D.BG.n + '.', 'sys'); }
  if (p.bg) return; if (p.inst || p.map !== 'zone') return w.msg(p.id, 'Finish where you are first.', 'err');
  if (p.ch.lvl < 3) return w.msg(p.id, D.BG.n + ' opens at level 3.', 'err');
  w.bgQ.push({ id: p.id, t: w.t }); w.msg(p.id, 'You are in line for ' + D.BG.n + '. Riders will be found for any empty saddles.', 'party');
};
CMD.bgLeave = function (w, p) { if (p.bg) bgLeave(w, p); };
CMD.bountyBuy = function (w, p, m) {
  const G = Number.isInteger(m.i) && D.BOUNTY_GOODS[m.i]; if (!G) return;
  let ok = false; for (const e of w.npcsAt(p)) if (e.kind === 'npc' && e.ty === 'bounty' && w.same(e, p) && d2(e, p) < 12 * 12) ok = true; if (!ok) return;
  if ((p.ch.honor | 0) < G[0]) return w.msg(p.id, 'You need ' + G[0] + ' bounty marks.', 'err');
  if (!w.roomFor(p, { k: 'gear' })) return w.msg(p.id, 'Your bags are full.', 'err');
  const lvl = Math.max(3, p.ch.lvl), it = Object.assign({ k: 'gear' }, D.makeItem(w.rand, lvl, 2, G[1], p.cls));
  it.n = G[1] === 'weapon' ? G[2] + ' ' + it.base : G[2]; it.v = Math.round(it.v * 0.5); it.st.grit = (it.st.grit || 0) + 2; it.pvp = 1; it.bind = 'bop'; it.bound = 1;
  p.ch.honor -= G[0]; w.give(p, it);
};
function fight(w, b, t) {
  const range = Math.min(20, D.CLASSES[b.cls].brange);
  if (d2(b, t) > range * range) { b.path = { x: t.x, z: t.z, r: range * 0.85 }; return; }
  b.ry = Math.atan2(t.x - b.x, t.z - b.z); w.botRotation(b, t); b.autoOn = true;
}
// bots on the Flats: fight the nearest foe, otherwise ride for a holding your side doesn't have
const baseThink = World.prototype.botThink;
World.prototype.botThink = function (b, dt) {
  if (b.ai === 'party') { const L = this.ents.get(b.lead); if (L && L.bg && !b.bg) { b.autoOn = false; b.path = null; return; } }
  if (b.duelOn && !b.dead) { const o = this.ents.get(b.duel); if (o) { b.think = (b.think || 0) - dt; if (b.think > 0) { if (b.path) this.botMove(b, dt); return; } b.think = 0.25; b.path = null; b.target = o.id; fight(this, b, o); return; } }
  if (b.ai !== 'bg') return baseThink.call(this, b, dt);
  const bg = bgOf(this, b); if (!bg || b.dead) return;
  b.think = (b.think || 0) - dt;
  if (b.think > 0) { if (b.path) this.botMove(b, dt); return; }
  b.think = 0.25; b.path = null;
  if (this.t < bg.on) return;
  const team = bg.teams[b.bgTeam].map(id => this.ents.get(id)).filter(e => e && !e.dead && this.same(e, b));
  if (b.hp < b.mhp * 0.3 && !b.cds.potion && this.bagCount(b, 'snakeoil')) this.use(b, 'snakeoil');
  if (D.HEAL_KIT[b.cls]) { let low = null; for (const m of team) if (d2(m, b) < 30 * 30 && m.hp / m.mhp < 0.6 && (!low || m.hp / m.mhp < low.hp / low.mhp)) low = m; if (low && !b.cast && this.use(b, D.HEAL_KIT[b.cls].heal, low.id)) return; }
  let t = this.ents.get(b.target);
  if (!t || t.dead || !this.hostile(b, t) || d2(t, b) > 34 * 34) {
    t = null; b.autoOn = false; let best = 26 * 26;
    for (const o of this.ents.values()) if (o.inst === b.inst && !o.dead && this.hostile(b, o)) { const d = d2(o, b); if (d < best) { best = d; t = o; } }
    b.target = t ? t.id : 0;
  }
  if (t) return fight(this, b, t);
  // pick a holding: one we don't own, nearest first; a few guard what we have
  let goal = null, gd = 1e9;
  const guard = b.id % 4 === 0, open = D.BG.pts.filter((P, i) => bg.pts[i].own !== b.bgTeam);
  const pick = guard || !open.length ? D.BG.pts.filter((P, i) => bg.pts[i].own === b.bgTeam) : open;
  for (const P of pick.length ? pick : D.BG.pts) { const d = d2(P, b); if (d < gd) { gd = d; goal = P; } }
  if (goal) { const a = (b.id * 2.4) % 6.28; b.path = { x: goal.x + Math.sin(a) * 3, z: goal.z + Math.cos(a) * 3, r: 1 }; }
};

if (World.SLASH) {
  World.SLASH.duel = (w, p, a) => { const n = lc(a); let t = null; if (n) { for (const e of w.ents.values()) if (e.kind === 'player' && lc(e.name) === n) t = e; } else t = w.ents.get(p.target); if (!t) return w.msg(p.id, 'Duel whom? Target a rider or type /duel Name.', 'err'); CMD.duel(w, p, { id: t.id }); };
  World.SLASH.yield = (w, p) => CMD.duelQuit(w, p, {});
}

// ---------------- what each player sees ----------------
World.meHooks = World.meHooks || [];
World.meHooks.push(function (w, p, me) {
  me.honor = p.ch.honor | 0;
  const f = foesOf(w, p); if (f.length) me.foes = f;
  if (p.duel) { const o = w.ents.get(p.duel); me.duel = { o: o ? o.name : '', on: p.duelOn ? 1 : 0, f: p.duelFlag }; }
  if (w.bgQ && w.bgQ.some(q => q.id === p.id)) me.bgQ = 1;
  const bg = bgOf(w, p);
  if (bg) me.bg = { team: p.bgTeam, score: bg.score, pts: bg.pts.map(P => [P.own, Math.round(P.cap * 100) / 100]), t: Math.max(0, Math.round(bg.on + D.BG.limit - w.t)), pre: Math.max(0, Math.ceil(bg.on - w.t)), done: bg.done ? 1 : 0, win: bg.winner,
    board: bg.done ? Object.values(bg.stats).sort((a, b) => a.t - b.t || b.k - a.k) : null };
});

const PV = { startBg, pvp };
if (typeof module !== 'undefined' && module.exports) module.exports = PV; else root.WWPV = PV;
})(typeof self !== 'undefined' ? self : this);
