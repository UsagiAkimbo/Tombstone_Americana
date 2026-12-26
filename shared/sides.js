// SUNDOWN REACH - 0.59: the Union and the Confederacy, Sundown Reach's Alliance and Horde. A rider picks a side when
// they are made (a rider made before 0.59 picks one the first time they ride out). Any Personage can ride for either
// side; only four Callings are gated: the Union Soldier and the Mad Scientist ride for the Union, the Confederate
// Soldier and the Lamplighter for the Confederacy.
//
// What a side means, after World of Warcraft's faction rules:
//   - you ride in a posse, a gang, and the General, Trade and Posse channels only with your own side, and you can
//     whisper only your own side (anyone nearby still hears you say things);
//   - hired guns ride for the leader's side, and Gallows Flats is fought Union against Confederacy;
//   - each side has its own homeland and capital (Gettysburg and Washington City, the Wilderness and Richmond), held
//     by provost guards who go after riders from the other side; their people won't deal with the enemy;
//   - the six Personage capitals are neutral ground where nobody fights, and the Trading Post is open to both;
//   - riders who ride flagged can fight flagged riders of the other side anywhere outside neutral ground (WoW's PvP
//     flag), and a rider on the other side's own ground is always fair game there. Duels stay open to anyone.
// Authoritative, like the rest of shared/.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };
const lc = (s) => String(s).toLowerCase();
const CMD = World.commands = World.commands || {};

const sideOf = (e) => { const s = e && e.ch && e.ch.side; return s === 'union' || s === 'confed' ? s : null; };
D.sideOf = sideOf;
D.enemySide = (s) => s === 'union' ? 'confed' : s === 'confed' ? 'union' : null;
D.sideName = (s) => s && D.SIDES[s] ? D.SIDES[s].n : 'neither side';
D.sideMan = (s) => s === 'union' ? 'Yankee' : s === 'confed' ? 'Rebel' : 'stranger';
// each side's own ground (its Soldiers' homeland and capital), filled in as those maps are built
D.SIDE_GROUND = D.SIDE_GROUND || {};
// neutral ground: the six Personage capitals, where nobody fights
D.SANCTUARY = { phoenix: 1, nyc: 1, nola: 1, chicago: 1, minneapolis: 1, savannah: 1 };
D.SIDE_RAIL_LVL = 15;     // the level from which the railroad will carry you behind the other side's lines

// ---------------- making and loading riders ----------------
const baseNew = World.prototype.newChar;
World.prototype.newChar = function (cls, name, race, side) {
  const c = baseNew.call(this, cls, name, race), C = D.CLASSES[cls];
  if (C && C.side) c.side = C.side; else if (side === 'union' || side === 'confed') c.side = side; else if (race !== undefined) c.side = 'union';
  // a Soldier starts in their side's own homeland once it is built
  const H = C && C.side && D.SIDES[C.side];
  if (race !== undefined && H && H.soldier === cls && D.REGIONS && D.REGIONS[H.start]) c.zone = H.start;   // the Mad Scientist and the Lamplighter start in their Personage's homeland
  return c;
};
const fixSide = (ch) => {
  const C = D.CLASSES[ch.cls];
  if (C && C.side) ch.side = C.side;                       // a gated Calling always rides for its side
  else if (ch.side !== 'union' && ch.side !== 'confed') delete ch.side;
};
const baseAdd = World.prototype.addPlayer;
World.prototype.addPlayer = function (ch, opts) { if (ch) fixSide(ch); return baseAdd.call(this, ch, opts); };

// a rider made before 0.59 picks a side once
CMD.chooseSide = function (w, p, m) {
  if (!p.ch || p.bot || sideOf(p)) return;
  const s = m && m.s; if (s !== 'union' && s !== 'confed') return;
  if (!D.sideOk(p.cls, s)) return w.msg(p.id, 'A ' + D.CLASSES[p.cls].name + ' rides only for the ' + D.sideName(D.CLASSES[p.cls].side) + '.', 'err');
  p.ch.side = s;
  w.msg(p.id, 'You ride for the ' + D.SIDES[s].n + '. ' + (s === 'union' ? 'Washington City' : 'Richmond') + ' is your capital, and the other side\'s riders are your enemies.', 'lvl');
  w.ev({ e: 'side', to: p.id, s });
  if (World.fire) World.fire(w, p, 'side', s);
};

// ---------------- who may hurt, heal and ride with whom ----------------
const flagged = (e) => !!(e && e.ch && e.ch.flag);
// a rider on the other side's own ground is always fair game there
const intruder = (e) => { const g = D.SIDE_GROUND[e.map], s = sideOf(e); return !!(g && s && g !== s); };
const atWar = (e) => !e.dead && (flagged(e) || intruder(e));
function sideWar(a, b) {
  const sa = sideOf(a), sb = sideOf(b);
  if (!sa || !sb || sa === sb || a.map !== b.map || a.inst !== b.inst || a.inst) return false;
  if (D.SANCTUARY[a.map]) return false;
  return atWar(a) && atWar(b);
}
World.sideWar = sideWar;
const duel = (a, b) => !!(a.duelOn && a.duel === b.id && b.duel === a.id);
const guardOf = (e) => e && e.kind === 'mob' && e.def && e.def.guard;
const baseHostile = World.prototype.hostile, baseFriendly = World.prototype.friendly;
World.prototype.hostile = function (a, b) {
  if (!a || !b || a === b) return false;
  if (a.kind === 'player' && b.kind === 'player') {
    if (duel(a, b)) return true;
    if (a.bg || b.bg) return !!(a.bg && a.bg === b.bg && a.bgTeam !== b.bgTeam);
    return sideWar(a, b);
  }
  // provost guards fight only the other side's riders, and only those riders can fight them
  const g = guardOf(a) || guardOf(b);
  if (g) { const pl = a.kind === 'player' ? a : b.kind === 'player' ? b : null; return !!(pl && sideOf(pl) && sideOf(pl) !== g); }
  return baseHostile.call(this, a, b);
};
World.prototype.friendly = function (a, b) {
  if (a && b && a.kind === 'player' && b.kind === 'player') {
    if (this.hostile(a, b)) return false;
    const sa = sideOf(a), sb = sideOf(b);
    return !sa || !sb || sa === sb;
  }
  return baseFriendly.call(this, a, b);
};
// the old contested-ground war (0.44) now runs only between the two sides
if (World.war) { const baseWar = World.war; World.war = (a, b) => { const sa = sideOf(a), sb = sideOf(b); return !(sa && sb && sa === sb) && baseWar(a, b); }; }

// guards go after the other side's riders they can see
World.tickHooks = World.tickHooks || [];
World.tickHooks.push(function (w, dt) {
  w.guardT = (w.guardT || 0) - dt; if (w.guardT > 0) return; w.guardT = 0.5;
  let any = false; for (const g in D.SIDE_GROUND) { any = true; break; } if (!any) return;
  for (const e of w.ents.values()) {
    if (e.kind !== 'mob' || e.dead || e.inCombat || e.evading || !guardOf(e)) continue;
    const foe = D.enemySide(guardOf(e)), r = e.def.sight || 24;
    for (const p of w.ents.values()) {
      if (p.kind !== 'player' || p.dead || p.map !== e.map || p.inst !== e.inst || sideOf(p) !== foe) continue;
      if (d2(p, e) < r * r) { w.engage(p, e, 3); w.ev({ e: 'say', s: e.id, n: e.name, txt: e.def.shout || (foe === 'confed' ? 'Halt! Rebel in the lines!' : 'Halt there, Yankee!'), map: e.map, inst: e.inst, x: e.x, z: e.z }); break; }
    }
  }
});

// a win against the other side pays bounty marks, like a win on contested ground
const baseKill = World.prototype.kill;
World.prototype.kill = function (t, s) {
  if (t && s && t.kind === 'player' && s.kind === 'player' && sideWar(s, t) && !(World.war && World.war(s, t))) {
    const ch = s.ch, last = (ch.warLast || (ch.warLast = {})), gap = (D.WAR && D.WAR.gap) || 6, again = (D.WAR && D.WAR.again) || 300, marks = (D.WAR && D.WAR.marks) || 5;
    if (t.ch.lvl > ch.lvl - gap && !(t.ch.name in last && this.t - last[t.ch.name] < again)) {
      last[t.ch.name] = this.t; ch.honor = (ch.honor | 0) + marks;
      if (World.fire) World.fire(this, s, 'side', 'kill');
      this.msg(s.id, 'You beat ' + t.name + ' of the ' + D.sideName(sideOf(t)) + '. +' + marks + ' bounty marks.', 'xp');
    } else this.msg(s.id, 'You beat ' + t.name + ', but there are no marks for it this time.', 'sys');
    const was = t.duel; t.duel = -1; const r = baseKill.call(this, t, s); t.duel = was || 0; return r;   // no repair bill for a death in the war
  }
  return baseKill.call(this, t, s);
};

// ---------------- posses, gangs, chat ----------------
const otherSide = (a, b) => { const sa = sideOf(a), sb = sideOf(b); return !!(sa && sb && sa !== sb); };
const findRider = (w, n) => { n = lc(String(n || '').trim()).slice(0, 16); for (const e of w.ents.values()) if (e.kind === 'player' && !e.bot && lc(e.name) === n) return e; return null; };
const baseInvite = CMD.invite;
CMD.invite = function (w, p, m) {
  const t = m && findRider(w, m.n);
  if (t && otherSide(p, t)) return w.msg(p.id, t.name + ' rides for the ' + D.sideName(sideOf(t)) + '. You can only ride with your own side.', 'err');
  return baseInvite && baseInvite(w, p, m);
};
const baseGInvite = CMD.ginvite;
if (baseGInvite) CMD.ginvite = function (w, p, m) {
  const t = m && findRider(w, m.n);
  if (t && otherSide(p, t)) return w.msg(p.id, t.name + ' rides for the ' + D.sideName(sideOf(t)) + '. Gangs are one side or the other.', 'err');
  return baseGInvite(w, p, m);
};
const SL = World.SLASH;
if (SL) {
  // General, Trade and Looking for Posse are each side's own
  const ignores = (t, name) => t.ch && Array.isArray(t.ch.ignore) && t.ch.ignore.includes(lc(name));
  const chan = (k) => (w, p, a) => {
    for (const t of w.ents.values()) if (t.kind === 'player' && !t.bot && t.ch && !ignores(t, p.name) && !otherSide(p, t)) w.ev({ e: 'chat', to: t.id, k, n: p.name, s: p.id, txt: a });
  };
  SL['1'] = SL.general = chan('general'); SL['2'] = SL.trade = chan('trade'); SL['3'] = SL.lfg = chan('lfg');
  // whispers only reach your own side
  const baseW = SL.w;
  SL.w = SL.whisper = SL.tell = (w, p, a) => {
    const i = String(a || '').indexOf(' '), t = i > 0 && findRider(w, a.slice(0, i));
    if (t && otherSide(p, t)) return w.msg(p.id, t.name + ' rides for the other side and won\'t take your letter.', 'err');
    return baseW(w, p, a);
  };
  const baseR = SL.r;
  SL.r = SL.reply = (w, p, a) => { const t = p.lastWhisper && findRider(w, p.lastWhisper); if (t && otherSide(p, t)) return w.msg(p.id, t.name + ' rides for the other side.', 'err'); return baseR(w, p, a); };
}

// ---------------- the other side's ground ----------------
// their people won't deal with you
const baseTalk = CMD.talk;
CMD.talk = function (w, p, m) {
  const t = m && w.ents.get(m.id);
  if (t && t.kind === 'npc' && D.SIDE_GROUND[t.map] && sideOf(p) && sideOf(p) !== D.SIDE_GROUND[t.map]) {
    const n = (W.NPCS.find(x => x.id === t.ty) || {}).n || t.name || 'They';
    return w.msg(p.id, n + ' won\'t deal with a ' + D.sideMan(sideOf(p)) + '.', 'err');
  }
  return baseTalk ? baseTalk(w, p, m) : undefined;
};
// the railroad carries you behind the other side's lines only from level 15, and says so
const baseRail = CMD.rail;
CMD.rail = function (w, p, m) {
  const g = m && D.SIDE_GROUND[m.to];
  if (g && p.ch && sideOf(p) && sideOf(p) !== g) {
    if (p.ch.lvl < D.SIDE_RAIL_LVL) return w.msg(p.id, 'No train runs behind ' + D.sideName(g) + ' lines for riders under level ' + D.SIDE_RAIL_LVL + '.', 'err');
    const r = baseRail(w, p, m);
    if (p.map === m.to) w.msg(p.id, 'You are behind ' + D.sideName(g) + ' lines. Their guards will come for you, and so may their riders.', 'err');
    return r;
  }
  return baseRail(w, p, m);
};

// ---------------- what the page needs ----------------
World.meHooks = World.meHooks || [];
World.meHooks.push(function (w, p, me) {
  if (!p.ch || p.bot) return;
  const s = sideOf(p); me.side = s || '';
  if (!s) me.sideAsk = 1;
  if (intruder(p)) me.behind = 1;
  // riders of the other side who can fight you right now, so their names show red
  if (s && !D.SANCTUARY[p.map] && !p.inst) {
    const f = []; for (const e of (w._players || w.ents.values())) if (e.kind === 'player' && e !== p && e.map === p.map && d2(e, p) < 120 * 120 && sideWar(p, e)) f.push(e.id);
    if (f.length) me.foes = (me.foes || []).concat(f);
  }
});

const SD = { sideOf, sideWar, intruder };
// ---------------- named loot for the new Callings ----------------
// Every boss and giant already drops a named piece for each of the five old Callings. The Soldiers and the Mad
// Scientist get their own piece off every one of them: the same slot as the Gunslinger's (the Soldiers) or the
// Lamplighter's (the Mad Scientist), with its own name, so every Calling can win something from every named foe.
const NEW_FROM = { usoldier: 'gunslinger', csoldier: 'gunslinger', madsci: 'lamplighter' };
const WEAP = { usoldier: 'Rifle-Musket', csoldier: 'Carbine', madsci: 'Galvanic Rod' };
const short = (ty) => { const m = D.MOBS[ty]; if (!m) return 'Nameless'; let n = m.n.split(',')[0].replace(/^The /, ''); return n; };
const poss = (n) => /s$/.test(n) ? n + '\'' : n + '\'s';
D.fillNamedCallings = function () {
  if (!D.NAMED) return 0; let n = 0;
  for (const ty in D.NAMED) {
    const T = D.NAMED[ty]; if (!T || !T.items || !T.items.length) continue;
    for (const cls in NEW_FROM) {
      if (T.items.some(it => it.cls === cls)) continue;
      const src = T.items.find(it => it.cls === NEW_FROM[cls]) || T.items[0];
      let name;
      if (src.s === 'weapon') name = poss(short(ty)) + ' ' + WEAP[cls];
      else if (cls === 'usoldier') name = src.n + ' of the Line';
      else if (cls === 'csoldier') name = src.n + ' of the Gray';
      else name = 'Galvanized ' + src.n.replace(/^The /, '');
      T.items.push(Object.assign({}, src, { n: name, cls })); n++;
    }
  }
  return n;
};
D.fillNamedCallings();

if (typeof module !== 'undefined' && module.exports) module.exports = SD; else root.WWSD = SD;
})(typeof self !== 'undefined' ? self : this);
