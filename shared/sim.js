// SUNDOWN REACH - authoritative world simulation. Runs in the page for solo play and on the server online.
(function (root) {
'use strict';
const D = (typeof require === 'function' && typeof module !== 'undefined') ? require('./data.js') : root.WWD;
const W = (typeof require === 'function' && typeof module !== 'undefined') ? require('./world.js') : root.WWW;
if (typeof require === 'function' && typeof module !== 'undefined') require('./items.js'); // 0.29 item rules (the page loads shared/items.js first)
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const dist2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };
const BAG = 20, MOB_RUN = 6.4, LEASH = 50, CORPSE = 8, RESPAWN = 28;

class World {
  constructor(opts) {
    opts = opts || {};
    this.t = 0; this.ents = new Map(); this.nid = 1; this.events = []; this.parties = new Map(); this.pseq = 1;
    this.rand = D.rng(opts.seed || 12345); this.iseq = 1; this.insts = new Map(); this.hooks = [];
    this.online = !!opts.online;
    for (const n of W.NPCS) this.add({ kind: 'npc', ty: n.id, name: n.n, title: n.t, map: n.map || 'zone', inst: 0, x: n.x, z: n.z, ry: n.ry, lvl: n.lvl || 10, hp: 1, mhp: 1, npc: n });
    const r = D.rng(777);
    for (const s of W.SPAWNS) for (let i = 0; i < s[4]; i++) {
      let x, z, k = 0;
      do { const a = r() * 6.283, d = Math.sqrt(r()) * s[3]; x = s[1] + Math.cos(a) * d; z = s[2] + Math.sin(a) * d; } while ((W.blocked(x, z, 2, s[5]) || (W.deepAt && W.deepAt(s[5] || 'zone', x, z))) && ++k < 20);   // 0.59: never in deep water either
      this.spawnMob(s[0], s[5] || 'zone', 0, x, z, r);
    }
    for (const h of World.initHooks) h(this);
  }
  id() { return this.nid++; }
  add(e) {
    e.id = e.id || this.id(); e.y = W.heightAt(e.map, e.x, e.z); e.ry = e.ry || 0; e.auras = e.auras || []; e.cds = e.cds || {};
    e.gcd = 0; e.cast = null; e.target = 0; e.dead = false; e.combat = 0; e.tp = 0; e.vx = 0; e.vz = 0;
    this.ents.set(e.id, e); return e;
  }
  remove(e) { this.ents.delete(e.id); }
  ev(o) { o.at = this.t; this.events.push(o); }
  msg(to, txt, k) { this.ev({ e: 'msg', to, txt, k: k || 'sys' }); }

  // ---------------- mobs ----------------
  spawnMob(type, map, inst, x, z, r) {
    const m = D.MOBS[type]; r = r || this.rand;
    const lvl = m.lvl[0] + Math.floor(r() * (m.lvl[1] - m.lvl[0] + 1));
    const e = this.add({ kind: 'mob', ty: type, name: m.n, map, inst, x, z, ry: r() * 6.28, lvl, spawn: { x, z }, def: m, threat: new Map(), swing: 0, think: r() * 0.5, wander: 2 + r() * 6 });
    this.mobStats(e); e.hp = e.mhp;
    return e;
  }
  mobStats(e) {
    const m = e.def, L = e.lvl;
    e.mhp = Math.round((45 + L * 30) * (m.elite ? 2.6 : 1) * (m.hpMul || 1) * (m.scale && m.scale < 1 ? 0.45 : 1));
    e.dmg = (3 + L * 2.6) * (m.boss ? 2.1 : m.elite ? 1.55 : 1) * (m.scale && m.scale < 1 ? 0.5 : 1) * (m.dmgMul || 1);
    e.armor = L * 12; e.crit = 0.05;
  }
  // ---------------- players ----------------
  newChar(cls, name, race) {
    if (!D.CLASSES[cls]) cls = 'gunslinger';
    if (race === undefined) race = D.RACE_LIST[Math.floor(this.rand() * D.RACE_LIST.length)]; // bots get a random personage
    const c = { cls, race: D.raceKey(race), name, lvl: 1, xp: 0, money: 120, bags: [], eq: {}, tal: [], quests: {}, qdone: {} };
    const r = this.rand;
    c.eq.weapon = D.makeItem(r, 1, 0, 'weapon', cls); c.eq.chest = D.makeItem(r, 1, 0, 'chest', cls);
    c.bags.push({ k: 'con', id: 'snakeoil', n: 'Snake Oil', c: 3, v: 10 });
    return c;
  }
  addPlayer(ch, opts) {
    opts = opts || {};
    if (D.upgradeChar) D.upgradeChar(ch);
    const home = W.STARTS[ch.zone] ? ch.zone : 'zone', spot = opts.spot || W.STARTS[home];
    const e = this.add({ kind: 'player', ty: ch.cls, name: ch.name, map: opts.spot && opts.spot.map ? opts.spot.map : home, inst: 0, x: spot.x + (this.rand() - 0.5) * 4, z: spot.z + (this.rand() - 0.5) * 4, ry: Math.PI, ch, lvl: ch.lvl,
      res: 0, swing: 0, autoOn: false, bot: !!opts.bot, ai: opts.ai || null, party: 0, lastMove: 0, lastPos: null, lfg: false });
    if (W.freeSpot) { const f = W.freeSpot(e.map, e.x, e.z, 0.6); e.x = f[0]; e.z = f[1]; e.y = W.heightAt(e.map, e.x, e.z); }
    this.recalc(e); e.hp = e.mhp; e.res = e.rt === 'fury' ? 0 : e.mres;
    return e;
  }
  recalc(e) {
    const ch = e.ch, C = D.CLASSES[ch.cls], L = ch.lvl;
    const st = { grit: 0, might: 0, spirit: 0, armor: 0, crit: 0, haste: 0 };
    for (const s of D.SLOTS) { const it = ch.eq[s]; if (it && it.st && !(D.broken && D.broken(it))) for (const k in it.st) st[k] = (st[k] || 0) + it.st[k]; }
    if (D.setBonus) D.setBonus(ch.eq, st, ch.cls);   // item set bonuses (0.32)
    const m = { hpPct: 0, dmgPct: 0, healPct: 0, critAdd: 0, armorPct: 0, cdr: {}, costPct: 0, costAb: {}, regenPct: 0, regenRes: 0, threatPct: 0, ab: {}, speedPct: 0, healTaken: 0, resGain: 0, critDmg: 0, castAb: {} };
    (ch.tal || []).forEach((pick, row) => {
      const t = D.TALENTS[ch.cls][row] && D.TALENTS[ch.cls][row][pick]; if (!t) return;
      for (const k in t.m) { const v = t.m[k]; if (typeof v === 'object') { for (const a in v) m[k][a] = (m[k][a] || 0) + v[a]; } else m[k] += v; }
    });
    ch.race = D.raceKey(ch.race); const RC = D.RACES[ch.race];
    for (const k in RC.m) m[k] += RC.m[k];
    let auraHp = 0; for (const a of e.auras) if (a.mods && a.mods.mhp) auraHp += a.mods.mhp;
    e.lvl = L; e.st = st; e.tm = m; e.cls = ch.cls; e.race = ch.race; e.rt = C.rtype;
    const old = e.mhp || 0;
    e.mhp = Math.round((C.hp + C.hpL * (L - 1) + st.grit * 8) * (1 + m.hpPct + auraHp));
    if (old && e.hp) e.hp = Math.min(e.mhp, Math.round(e.hp * e.mhp / old));
    e.armor = Math.round((C.armor + C.armorL * (L - 1) + st.armor) * (1 + m.armorPct));
    e.crit = 0.05 + st.crit / 100 + m.critAdd;
    e.haste = Math.min(0.5, (st.haste || 0) / 100);   // faster swings, casts and global cooldown
    e.power = C.main === 'spirit' ? st.spirit : st.might;
    e.mres = C.rtype === 'oil' ? 100 + st.spirit * 2 : 100;
    const w = ch.eq.weapon && !(D.broken && D.broken(ch.eq.weapon)) && ch.eq.weapon.w;
    const cw = C.weapon, sc = 1 + (L - 1) * 0.12;
    e.wpn = w ? { min: w.min, max: w.max, spd: w.spd, range: cw.range } : { min: cw.min * sc * 0.8, max: cw.max * sc * 0.8, spd: cw.spd, range: cw.range };
    e.speed = D.RUN * (1 + m.speedPct);
    e.threatMul = (C.role === 'tank' ? 1.8 : 1) * (1 + m.threatPct);
  }
  // ---------------- queries ----------------
  same(a, b) { return a.map === b.map && a.inst === b.inst; }
  hostile(a, b) {
    if (!a || !b || a === b || b.kind === 'npc' || a.kind === 'npc' || a.kind === 'obj' || b.kind === 'obj') return false;
    return (a.kind === 'mob') !== (b.kind === 'mob');
  }
  near(e, r, fn) {
    const out = [], r2 = r * r;
    for (const o of this.ents.values()) if (o.map === e.map && o.inst === e.inst && !o.dead && dist2(o, e) <= r2 && (!fn || fn(o))) out.push(o);
    return out;
  }
  partyOf(e) { return e.party ? this.parties.get(e.party) : null; }
  members(e) { const p = this.partyOf(e); return p ? p.members.map(id => this.ents.get(id)).filter(Boolean) : [e]; }
  friendly(a, b) { return a && b && a.kind === 'player' && b.kind === 'player'; }

  // ---------------- tick ----------------
  tick(dt) {
    this.t += dt;
    // 0.70.1: the riders of this tick, for the mobs' aggro checks (it used to walk every entity of every map), and twice a
    // second which places have a rider near enough to matter; an idle mob far from every rider sleeps until one comes
    const PL = this._players = []; for (const e of this.ents.values()) if (e.kind === 'player') PL.push(e);
    if (!(this.t < this._wakeT)) {
      this._wakeT = this.t + 0.5; const near = this._near = new Map();
      for (const p of PL) { if (p.dead) continue; const k = p.map + '|' + (p.inst || 0); let a = near.get(k); if (!a) near.set(k, a = []); a.push(p.x, p.z); }
    }
    for (const e of this.ents.values()) {
      if (e.kind === 'npc' || e.kind === 'obj') continue;
      if (e.dead) { if (e.kind === 'mob') this.mobDead(e, dt); else if (e.ai) this.botThink(e, dt); continue; }
      this.tickAuras(e, dt);
      e.gcd = Math.max(0, e.gcd - dt);
      for (const k in e.cds) { e.cds[k] -= dt; if (e.cds[k] <= 0) delete e.cds[k]; }
      if (e.combat > 0) e.combat -= dt;
      if (e.cast) { e.cast.t += dt; if (e.cast.t >= e.cast.dur) { const c = e.cast; e.cast = null; if (c.work) { const h = World.workHooks && World.workHooks[c.work.k]; if (h) h(this, e, c.work); } else this.resolve(e, c.ab, c.tgt); } }
      if (e.kind === 'player') { this.playerTick(e, dt); if (e.ai) this.botThink(e, dt); }
      else if (!this.asleep(e)) this.mobThink(e, dt);
    }
    for (const h of World.tickHooks) h(this, dt);
  }
  tickAuras(e, dt) {
    let changed = false;
    for (let i = e.auras.length - 1; i >= 0; i--) {
      const a = e.auras[i]; if (!a) continue; if (e.dead) break; a.t -= dt;
      if (a.every) { a.next -= dt; if (a.next <= 0) { a.next += a.every; const src = this.ents.get(a.src) || e;
        if (a.kind === 'hot') this.heal(src, e, a.v, a.ab); else if (a.kind === 'dot') this.damage(src, e, a.v, a.school || 'phys', a.ab, true); } }
      if (a.t <= 0 || (a.kind === 'shield' && a.v <= 0)) { e.auras.splice(i, 1); if (a.mods && a.mods.mhp) changed = true; }
    }
    if (changed && e.kind === 'player') this.recalc(e);
  }
  aura(e, id) { return e.auras.find(a => a.id === id); }
  mod(e, k) { let v = 0; for (const a of e.auras) if (a.mods && a.mods[k]) v += a.mods[k]; return v; }
  stunned(e) { return e.auras.some(a => a.kind === 'stun'); }
  playerTick(e, dt) {
    const C = D.CLASSES[e.cls], m = e.tm;
    if (e.rt === 'focus') e.res = Math.min(e.mres, e.res + dt * 14 * (1 + m.regenRes));
    else if (e.rt === 'oil') e.res = Math.min(e.mres, e.res + dt * (e.cast ? 1 : 3.2 + e.st.spirit * 0.05) * (1 + m.regenRes));
    else if (e.combat <= 0) e.res = Math.max(0, e.res - dt * 4);
    if (e.combat <= 0) { e.hp = Math.min(e.mhp, e.hp + dt * e.mhp * (e.ai ? 0.05 : 0.02)); }
    else if (m.regenPct) e.hp = Math.min(e.mhp, e.hp + dt * e.mhp * m.regenPct);
    // auto attack
    const t = this.ents.get(e.target);
    e.swing = Math.max(0, e.swing - dt);
    if (e.autoOn && t && !t.dead && this.hostile(e, t) && this.same(e, t) && !e.cast && !this.stunned(e)) {
      const reach = e.wpn.range + (t.def && t.def.scale > 1 ? t.def.scale : 0);
      if (dist2(e, t) <= reach * reach && e.swing <= 0) {
        e.swing = e.wpn.spd / (1 + (e.haste || 0));
        const v = e.wpn.min + this.rand() * (e.wpn.max - e.wpn.min) + e.st.might * 0.25;
        this.ev({ e: 'fire', s: e.id, t: t.id, ab: 'auto', map: e.map, inst: e.inst, x: e.x, z: e.z });
        this.damage(e, t, v, C.school || (C.main === 'spirit' ? 'holy' : 'phys'), 'auto');
        if (e.rt === 'fury') this.gain(e, 7);
      }
    } else if (e.autoOn && (!t || t.dead || !this.hostile(e, t))) e.autoOn = false;
  }
  gain(e, v) { if (e.kind !== 'player') return; e.res = clamp(e.res + v * (v > 0 ? 1 + (e.tm.resGain || 0) : 1), 0, e.mres); }

  // ---------------- abilities ----------------
  abCost(e, ab) { const A = D.ABILITIES[ab]; let c = A.cost + ((e.tm && e.tm.costAb[ab]) || 0); return Math.max(0, Math.round(c * (1 + ((e.tm && e.tm.costPct) || 0)))); }
  abCd(e, ab) { const A = D.ABILITIES[ab]; return Math.max(0, A.cd - ((e.tm && e.tm.cdr[ab]) || 0)); }
  canUse(e, ab, tgtId, quiet) {
    const A = D.ABILITIES[ab]; const say = (t) => { if (!quiet) this.msg(e.id, t, 'err'); return false; };
    if (!A) return false;
    if (e.dead) return say('You are dead.');
    if (A.item) { if (!this.bagCount(e, A.item)) return say('You have no ' + A.name + '.'); }
    else if (A.race ? A.race !== e.race : (A.cls !== e.cls || A.lvl > e.lvl)) return false;
    if (this.stunned(e)) return say('You are stunned.');
    if (e.cast) return say('You are busy.');
    if (!A.offgcd && e.gcd > 0) return false;
    const cdKey = A.shared || ab;
    if (e.cds[cdKey]) return say(A.name + ' is not ready yet.');
    if (this.abCost(e, ab) > e.res) return say('Not enough ' + D.CLASSES[e.cls].rname + '.');
    if (A.tgt === 'enemy' || A.tgt === 'friend') {
      let t = this.ents.get(tgtId);
      if (A.tgt === 'friend' && (!t || !this.friendly(e, t))) t = e;
      if (!t || t.dead || !this.same(e, t)) return say('No target.');
      if (A.tgt === 'enemy' && !this.hostile(e, t)) return say('Invalid target.');
      const rr = A.range + (t.def && t.def.scale > 1 ? t.def.scale : 0);
      if (dist2(e, t) > rr * rr) return say('Out of range.');
      if (A.minr && dist2(e, t) < A.minr * A.minr) return say('Too close.');
    }
    return true;
  }
  use(e, ab, tgtId) {
    if (!this.canUse(e, ab, tgtId, !!e.ai)) return false;
    const A = D.ABILITIES[ab];
    let tgt = tgtId;
    if (A.tgt === 'friend') { const t = this.ents.get(tgtId); if (!t || !this.friendly(e, t) || t.dead) tgt = e.id; }
    if (!A.offgcd) e.gcd = Math.max(0.9, D.GCD / (1 + (e.haste || 0)));
    if (A.tgt === 'enemy') { e.autoOn = true; e.target = tgt; }
    const cast = Math.max(0, (A.cast || 0) + ((e.tm && e.tm.castAb[ab]) || 0)) / (1 + (e.haste || 0));
    if (cast > 0) { e.cast = { ab, tgt, t: 0, dur: cast }; this.ev({ e: 'cast', s: e.id, ab, map: e.map, inst: e.inst, x: e.x, z: e.z }); }
    else this.resolve(e, ab, tgt);
    return true;
  }
  interruptCast(e) { if (e.cast) { e.cast = null; e.gcd = 0; this.ev({ e: 'stopcast', s: e.id, map: e.map, inst: e.inst, x: e.x, z: e.z }); } }
  resolve(e, ab, tgtId) {
    const A = D.ABILITIES[ab]; if (!A || e.dead) return;
    let t = this.ents.get(tgtId);
    if (A.tgt === 'enemy' && (!t || t.dead || !this.same(e, t))) return;
    if (A.tgt === 'friend' && (!t || t.dead)) t = e;
    const cost = this.abCost(e, ab); if (cost > e.res) return;
    e.res -= cost;
    const cdKey = A.shared || ab, cd = this.abCd(e, ab); if (cd > 0) e.cds[cdKey] = cd;
    if (A.item) this.takeItem(e, A.item, 1);
    this.ev({ e: 'fire', s: e.id, t: t ? t.id : 0, ab, map: e.map, inst: e.inst, x: e.x, z: e.z });
    this.applyFx(e, t || e, A.fx, ab);
  }
  scale(e) { return 1 + 0.15 * ((e.lvl || 1) - 1); }
  applyFx(e, t, fx, ab) {
    const A = D.ABILITIES[ab] || {};
    for (const f of fx) {
      if (f.t === 'dmg') {
        for (let h = 0; h < (f.hits || 1); h++) {
          let v = f.v * this.scale(e) + (e.power || 0) * (f.coef || 0.4);
          if (f.wc && e.wpn) v += f.wc * (e.wpn.min + this.rand() * (e.wpn.max - e.wpn.min));
          if (A.school === 'holy' && t.def && t.def.kind === 'undead') v *= 2;
          this.damage(e, t, v, A.school || 'phys', ab, false, A.threat);
          if (t.dead) break;
        }
      } else if (f.t === 'heal') this.heal(e, t, f.v * this.scale(e) + (e.power || 0) * (f.coef || 0), ab);
      else if (f.t === 'selfheal') this.heal(e, e, f.v * this.scale(e) + (e.power || 0) * (f.coef || 0), ab);
      else if (f.t === 'cleanse') { e.auras = e.auras.filter(a => a.kind !== 'slow' && a.kind !== 'stun' && a.kind !== 'dot'); }
      else if (f.t === 'healpct') this.heal(e, e, e.mhp * f.v, ab, true);
      else if (f.t === 'respct') this.gain(e, e.mres * f.v);
      else if (f.t === 'aura' || f.t === 'self') {
        const tg = f.t === 'self' ? e : t; const a = Object.assign({}, f.a);
        a.src = e.id; a.ab = ab; a.t = a.dur;
        const ms = (e.tm && e.tm.ab[ab]) || 0;
        if (a.v != null && a.kind !== 'slow') a.v = (a.v * this.scale(e) + (e.power || 0) * (a.coef || 0)) * (1 + ms);
        if (a.every) a.next = a.every;
        if (tg.def && tg.def.boss && (a.kind === 'stun' || a.kind === 'slow')) continue;
        const i = tg.auras.findIndex(x => x.id === a.id); if (i >= 0) tg.auras.splice(i, 1);
        tg.auras.push(a);
        if (a.mods && a.mods.mhp && tg.kind === 'player') this.recalc(tg);
        if (this.hostile(e, tg)) this.engage(e, tg, 5 * (A.threat || 1));
      } else if (f.t === 'taunt') {
        if (t.kind !== 'mob') continue;
        let top = 0; for (const v of t.threat.values()) top = Math.max(top, v);
        t.threat.set(e.id, top * 1.1 + 20); t.taunt = { id: e.id, until: this.t + f.dur }; this.engage(e, t, 0);
      } else if (f.t === 'aoe') {
        const c = f.at === 'self' ? e : t;
        const list = this.near(c, f.r, o => f.friendly ? this.friendly(e, o) : this.hostile(e, o));
        for (const o of list.slice(0, 10)) this.applyFx(e, o, f.fx, ab);
      } else if (f.t === 'charge') {
        const dx = t.x - e.x, dz = t.z - e.z, d = Math.hypot(dx, dz) || 1, k = Math.max(0, d - 2.2) / d;
        e.x += dx * k; e.z += dz * k; e.y = W.heightAt(e.map, e.x, e.z); e.ry = Math.atan2(dx, dz); e.tp++;
      } else if (f.t === 'gain') this.gain(e, f.v);
      else if (f.t === 'wipe') { for (const o of this.ents.values()) if (o.kind === 'mob' && o.threat.has(e.id)) { o.threat.delete(e.id); if (o.taunt && o.taunt.id === e.id) o.taunt = null; } e.combat = 0; }
    }
  }
  engage(src, tgt, threat) {
    src.combat = 6; tgt.combat = 6;
    const mob = src.kind === 'mob' ? src : tgt, pl = src.kind === 'mob' ? tgt : src;
    if (mob.kind !== 'mob' || mob.evading) return;
    if (!mob.tag) mob.tag = pl.party ? 'p' + pl.party : 'e' + pl.id;
    mob.threat.set(pl.id, (mob.threat.get(pl.id) || 0) + threat);
    if (!mob.inCombat) this.aggroMob(mob, pl);
  }
  aggroMob(m, p) {
    m.inCombat = true; m.leash = { x: m.x, z: m.z }; m.combat = 6;
    if (!m.threat.has(p.id)) m.threat.set(p.id, 1);
    // social pull
    if (m.def.social) for (const o of this.near(m, m.def.social, o => o.kind === 'mob' && !o.inCombat && !o.evading && o.def.social && (o.ty === m.ty || o.def.kind === m.def.kind))) { o.inCombat = true; o.leash = { x: o.x, z: o.z }; o.threat.set(p.id, 1); o.tag = o.tag || m.tag; }
  }
  damage(s, t, v, school, ab, periodic, threatMul) {
    if (t.dead || t.evading || t.kind === 'npc') return 0;
    let crit = false;
    if (!periodic) { const cc = (s.crit || 0.05) + this.mod(s, 'crit'); if (this.rand() < cc) { crit = true; v *= 1.5 + ((s.tm && s.tm.critDmg) || 0); } }
    v *= 1 + this.mod(s, 'done') + ((s.tm && s.tm.dmgPct) || 0) + ((s.tm && s.tm.ab[ab]) || 0);
    if (school === 'phys' && t.kind === 'player') v *= 1 - Math.min(0.6, t.armor / (t.armor + 200 + 45 * (s.lvl || 1)));
    v *= Math.max(0.1, 1 + this.mod(t, 'taken'));
    v = Math.max(1, Math.round(v));
    let absorbed = 0;
    for (const a of t.auras) if (a.kind === 'shield' && a.v > 0 && v > 0) { const k = Math.min(a.v, v); a.v -= k; v -= k; absorbed += k; }
    t.hp -= v;
    this.ev({ e: 'dmg', s: s.id, t: t.id, v, c: crit ? 1 : 0, ab, sc: school, ab2: absorbed || undefined, map: t.map, inst: t.inst, x: t.x, z: t.z });
    if (s.kind === 'player') this.engage(s, t, (v + absorbed) * (s.threatMul || 1) * (threatMul || 1));
    else { this.engage(s, t, 0); if (t.rt === 'fury') this.gain(t, (v / t.mhp) * 60); }
    if (t.kind === 'player' && t.cast && !periodic && t.cast.dur > 0) t.cast.dur += 0.2; // pushback
    if (t.hp <= 0) this.kill(t, s);
    return v;
  }
  heal(s, t, v, ab, raw) {
    if (t.dead) return 0;
    let crit = false;
    if (!raw) { if (this.rand() < (s.crit || 0.05) + this.mod(s, 'crit')) { crit = true; v *= 1.5; } v *= 1 + ((s.tm && s.tm.healPct) || 0) + ((s.tm && s.tm.ab[ab]) || 0); }
    v *= 1 + ((t.tm && t.tm.healTaken) || 0);
    v = Math.round(v);
    const real = Math.min(v, t.mhp - t.hp); t.hp += real;
    this.ev({ e: 'heal', s: s.id, t: t.id, v, c: crit ? 1 : 0, ab, map: t.map, inst: t.inst, x: t.x, z: t.z });
    if (real > 0 && s.kind === 'player') for (const m of this.ents.values()) if (m.kind === 'mob' && m.inCombat && m.threat.has(t.id)) { m.threat.set(s.id, (m.threat.get(s.id) || 0) + real * 0.45 * (s.threatMul || 1)); s.combat = 6; }
    return real;
  }
  kill(t, s) {
    t.hp = 0; t.dead = true; t.cast = null; t.deadAt = this.t; t.auras = []; t.autoOn = false;
    this.ev({ e: 'die', id: t.id, map: t.map, inst: t.inst, x: t.x, z: t.z });
    if (t.kind === 'mob') {
      t.inCombat = false;
      this.reward(t, s);
      for (const h of World.killHooks) h(this, t, s);
    } else {
      for (const m of this.ents.values()) if (m.kind === 'mob' && m.threat.delete(t.id) && m.taunt && m.taunt.id === t.id) m.taunt = null;
      if (!t.ai) this.msg(t.id, 'You have died. Release to return to the graveyard.', 'death');
      if (t.ch && !t.bot && !t.duel && !t.bg) this.wear(t, 0.1);
    }
  }
  // xp, money and loot for the tagging group
  reward(m, s) {
    const tag = m.tag; if (!tag) return;
    let grp;
    if (tag[0] === 'p') { const p = this.parties.get(+tag.slice(1)); grp = p ? p.members.map(id => this.ents.get(id)).filter(Boolean) : []; }
    else { const e = this.ents.get(+tag.slice(1)); grp = e ? [e] : []; }
    grp = grp.filter(e => this.same(e, m) && dist2(e, m) < 90 * 90);
    const real = grp.filter(e => !e.bot);
    if (!grp.length) return;
    m.lootedBy = grp.map(e => e.id);
    const n = grp.length, base = (20 + m.lvl * 14) * (m.def.boss ? 6 : m.def.elite ? 2.2 : 1);
    for (const e of real) {
      const diff = m.lvl - e.lvl; if (diff <= -5 && !m.def.boss) continue;
      const xp = Math.round(base * clamp(1 + diff * 0.15, 0.15, 1.6) / n * (1 + 0.15 * (n - 1)));
      this.giveXp(e, xp);
    }
    if (m.def.noloot || !real.length) return;
    const money = Math.round((m.lvl * 9 + this.rand() * m.lvl * 8) * (m.def.boss ? 8 : m.def.elite ? 2.5 : 1));
    const share = Math.max(1, Math.floor(money / real.length));
    for (const e of real) { e.ch.money += share; this.ev({ e: 'loot', to: e.id, txt: 'You loot ' + D.money(share) + '.', q: -1 }); }
    const rr = this.rand;
    if (m.def.kind !== 'undead' || rr() < 0.5) if (rr() < (m.def.elite ? 0.7 : 0.38)) {
      const j = D.JUNK[Math.floor(rr() * D.JUNK.length)];
      const e = real[Math.floor(rr() * real.length)];
      this.give(e, { k: 'junk', n: j[0], v: j[1] + m.lvl * 2, c: 1 });
    }
    const drops = m.def.boss ? 2 : (rr() < (m.def.named ? 1 : m.def.elite ? 0.35 : 0.09) ? 1 : 0);
    for (let i = 0; i < drops; i++) {
      const roll = rr();
      const q = m.def.boss ? (roll < 0.5 ? 3 : 2) : m.def.elite ? (roll < 0.5 ? 2 : 1) : (roll < 0.55 ? 0 : roll < 0.93 ? 1 : 2);
      const e = real[(m.id + i) % real.length];
      const it = D.makeItem(rr, Math.max(1, m.lvl + (rr() < 0.3 ? 1 : 0)), q, null, rr() < 0.7 ? e.cls : null);
      this.give(e, Object.assign({ k: 'gear' }, it));
      for (const o of real) if (o !== e) this.ev({ e: 'loot', to: o.id, txt: e.name + ' receives ' + it.n + '.', q });
    }
  }
  giveXp(e, xp) {
    const ch = e.ch; if (ch.lvl >= D.MAXLVL) return;
    ch.xp += xp; this.ev({ e: 'xp', to: e.id, v: xp });
    while (ch.lvl < D.MAXLVL && ch.xp >= D.XPNEXT[ch.lvl]) {
      ch.xp -= D.XPNEXT[ch.lvl]; ch.lvl++;
      this.recalc(e); e.hp = e.mhp; if (e.rt !== 'fury') e.res = e.mres;
      this.ev({ e: 'lvl', id: e.id, l: ch.lvl, map: e.map, inst: e.inst, x: e.x, z: e.z });
      const nab = D.CLASS_ABILITIES[ch.cls].filter(a => D.ABILITIES[a].lvl === ch.lvl).map(a => D.ABILITIES[a].name);
      this.msg(e.id, 'You reached level ' + ch.lvl + '!' + (nab.length ? (D.trainerFor ? ' New ability to train: ' + nab.join(', ') + '. Visit ' + D.trainerFor(ch.cls).n + ' in Saltlick.' : ' New ability: ' + nab.join(', ') + '.') : '') + (D.TALENT_LVLS.includes(ch.lvl) ? ' You have a talent point to spend (N).' : ''), 'lvl');
      for (const m of this.members(e)) if (m.bot && m.lead === e.id) { m.ch.lvl = ch.lvl; this.recalc(m); m.hp = m.mhp; }
    }
    if (ch.lvl >= D.MAXLVL) ch.xp = 0;
  }
  // ---------------- bags ----------------
  cap(e) { return BAG; }
  bagCount(e, id) { let n = 0; for (const b of e.ch.bags) if (b.k === 'con' && b.id === id) n += b.c; return n; }
  takeItem(e, id, n) { const b = e.ch.bags.findIndex(b => b.k === 'con' && b.id === id); if (b < 0) return; e.ch.bags[b].c -= n; if (e.ch.bags[b].c <= 0) e.ch.bags.splice(b, 1); }
  give(e, it, quiet) {
    if (!e.ch) return false;
    const bags = e.ch.bags;
    if (it && it.k === 'gear') { if (D.upgradeItem) D.upgradeItem(it); if (it.bind === 'bop') it.bound = 1; }
    if (it.k !== 'gear') { const s = bags.find(b => b.k === it.k && b.n === it.n && b.c < 20); if (s) { s.c += it.c || 1; if (!quiet) this.ev({ e: 'loot', to: e.id, txt: 'You receive ' + it.n + '.', q: 0 }); return true; } }
    if (bags.length >= this.cap(e)) { this.msg(e.id, 'Your bags are full. ' + it.n + ' was lost.', 'err'); return false; }
    bags.push(it);
    if (!quiet) this.ev({ e: 'loot', to: e.id, txt: 'You receive ' + it.n + '.', q: it.k === 'gear' ? it.q : 0 });
    if (e.bot && it.k === 'gear') this.equip(e, bags.length - 1, true);
    return true;
  }
  equip(e, i, auto, want) {
    const ch = e.ch, it = ch.bags[i]; if (!it || it.k !== 'gear') return;
    const why = D.cantUse(it, ch.cls, ch.lvl); if (why) { if (!auto) this.msg(e.id, why, 'err'); return; }
    let slot = D.slotFor(it, ch.eq, want); if (!slot) return;
    if (auto) {   // bots: only an upgrade, in the slot where it helps most
      const fits = D.slotsFor(it.s); slot = fits.reduce((b, s) => (D.score(ch.eq[s], ch.cls) < D.score(ch.eq[b], ch.cls) ? s : b), fits[0]);
      if (D.score(it, ch.cls) <= D.score(ch.eq[slot], ch.cls)) return;
    }
    const old = ch.eq[slot]; ch.eq[slot] = it; ch.bags.splice(i, 1); if (old) ch.bags.push(old);
    if (it.bind === 'boe' && !it.bound) { it.bound = 1; if (!auto) this.msg(e.id, it.n + ' is now bound to you.', 'sys'); }
    this.recalc(e);
  }
  // gear wears down when you die; broken gear gives nothing until a smith or outfitter mends it
  wear(e, frac) {
    let broke = 0, low = 0;
    for (const s of D.SLOTS) { const it = e.ch.eq[s]; if (!it || !it.mdur || it.dur <= 0) continue; it.dur = Math.max(0, Math.floor(it.dur - it.mdur * frac)); if (it.dur <= 0) broke++; else if (it.dur <= it.mdur * 0.2) low++; }
    if (broke) { this.msg(e.id, broke + (broke > 1 ? ' pieces of your gear are' : ' piece of your gear is') + ' broken and gives no stats. A smith or outfitter can repair it.', 'err'); this.recalc(e); }
    else if (low) this.msg(e.id, 'Your gear is badly worn. Have it repaired soon.', 'sys');
  }
  unequip(e, s) { const ch = e.ch; if (!ch.eq[s] || ch.bags.length >= this.cap(e)) return; ch.bags.push(ch.eq[s]); delete ch.eq[s]; this.recalc(e); }

  // ---------------- mob AI ----------------
  mobDead(e, dt) {
    if (e.inst) return; // dungeon mobs stay dead
    if (this.t - e.deadAt > RESPAWN + (e.def.named ? 60 : 0) + (e.def.rare ? D.RARE_RESPAWN : 0)) {
      e.dead = false; e.hp = e.mhp; e.x = e.spawn.x; e.z = e.spawn.z; e.y = W.heightAt(e.map, e.x, e.z); e.tag = null; e.lootedBy = null; e.threat.clear(); e.taunt = null; e.tp++; e.inCombat = false; e.evading = false;
      this.ev({ e: 'spawn', id: e.id, map: e.map, inst: e.inst, x: e.x, z: e.z });
    }
  }
  move(e, tx, tz, sp, dt, stopAt) {
    const dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz);
    if (d <= (stopAt || 0.1)) return true;
    const step = Math.min(d - (stopAt || 0), sp * dt);
    const r = W.collide(e.map, e.x, e.z, e.x + dx / d * step, e.z + dz / d * step, e.def && e.def.scale > 1.5 ? 1.5 : 0.6);
    e.x = r[0]; e.z = r[1]; e.y = W.heightAt(e.map, e.x, e.z); e.ry = Math.atan2(dx, dz); e.moving = true;
    return false;
  }
  // a mob sleeps when it is idle (not fighting, not running home, nobody on its threat list) and no rider is within 200
  // yards in its own place; checked twice a second, so a rider riding in wakes it long before its aggro range
  // 0.70.1: the townsfolk of the rider's place, filed once a tick (and again if anyone came or went), so "is a
  // smith near?" checks look at a few dozen people instead of every creature in the world
  npcsAt(p) {
    if (this._npcT !== this.t || this._npcN !== this.ents.size) {
      this._npcT = this.t; this._npcN = this.ents.size; const m = this._npcs = new Map();
      for (const e of this.ents.values()) if (e.kind === 'npc') { const k = e.map + '|' + (e.inst || 0); let a = m.get(k); if (!a) m.set(k, a = []); a.push(e); }
    }
    return this._npcs.get(p.map + '|' + (p.inst || 0)) || [];
  }
  asleep(e) {
    if (e.inCombat || e.evading || e.cast || e.owner || (e.threat && e.threat.size) || (e.def && (e.def.boss || e.def.wboss))) return false;
    if (e._sleepT === this._wakeT) return e._zz;
    e._sleepT = this._wakeT;
    const a = this._near && this._near.get(e.map + '|' + (e.inst || 0)); let zz = true;
    if (a) for (let i = 0; i < a.length; i += 2) { const dx = a[i] - e.x, dz = a[i + 1] - e.z; if (dx * dx + dz * dz < 40000) { zz = false; break; } }
    return (e._zz = zz);
  }
  mobThink(e, dt) {
    e.moving = false;
    const m = e.def;
    if (this.stunned(e)) return;
    const slow = e.auras.some(a => a.kind === 'slow') ? 0.5 : 1;
    if (e.evading) {
      if (this.move(e, e.spawn.x, e.spawn.z, MOB_RUN * 1.6, dt, 0.5)) { e.evading = false; e.hp = e.mhp; e.threat.clear(); e.tag = null; e.taunt = null; }
      return;
    }
    if (!e.inCombat) {
      if (e.hp < e.mhp) e.hp = Math.min(e.mhp, e.hp + e.mhp * 0.1 * dt);
      e.think -= dt;
      if (e.think <= 0) {
        e.think = 0.4;
        if (m.aggro) {
          for (const p of (this._players || this.ents.values())) {
            if (p.kind !== 'player' || p.dead || p.map !== e.map || p.inst !== e.inst) continue;
            const r = clamp(m.aggro + (e.lvl - p.lvl) * 1.5, 4, 24);
            if (dist2(p, e) < r * r) { this.engage(p, e, 1); break; }
          }
        }
        e.wander -= 0.4;
        if (e.wander <= 0 && !e.inst) { e.wander = 5 + this.rand() * 10; const a = this.rand() * 6.28, d = this.rand() * 9; e.goal = { x: e.spawn.x + Math.cos(a) * d, z: e.spawn.z + Math.sin(a) * d }; }
      }
      if (e.goal && this.move(e, e.goal.x, e.goal.z, (m.model === 'bird' ? 4 : 1.8), dt)) e.goal = null;
      if (m.model === 'bird' && !e.goal) { e.wander = 0; }
      return;
    }
    // in combat: pick the top threat target
    let tgt = null;
    if (e.taunt && e.taunt.until > this.t) { const t = this.ents.get(e.taunt.id); if (t && !t.dead && this.same(t, e)) tgt = t; }
    if (!tgt) {
      let best = -1;
      for (const [id, v] of e.threat) { const p = this.ents.get(id); if (!p || p.dead || !this.same(p, e)) { e.threat.delete(id); continue; } if (v > best) { best = v; tgt = p; } }
    }
    const lx = e.leash || e.spawn;
    if (!tgt || (!e.inst && Math.hypot(e.x - lx.x, e.z - lx.z) > LEASH)) {
      e.inCombat = false; e.evading = !e.inst; e.threat.clear(); e.target = 0; e.taunt = null;
      if (e.inst) { e.hp = e.mhp; e.tag = null; e.spawn = { x: e.x, z: e.z }; }
      return;
    }
    e.target = tgt.id;
    for (const h of World.bossHooks) if (h(this, e, tgt, dt)) return;
    const big = (m.scale || 1) > 1 ? m.scale * 0.9 : 0;
    const reach = m.ranged ? m.ranged - 2 : 2.4 + big;
    const d = Math.sqrt(dist2(e, tgt));
    if (d > reach) this.move(e, tgt.x, tgt.z, MOB_RUN * (m.speed || 1) * slow, dt, reach * 0.8);
    else e.ry = Math.atan2(tgt.x - e.x, tgt.z - e.z);
    e.swing -= dt;
    if (d <= reach + 0.5 && e.swing <= 0) {
      e.swing = m.atk * (e.enrage ? 0.6 : 1);
      const v = e.dmg * (0.85 + this.rand() * 0.3);
      this.ev({ e: 'fire', s: e.id, t: tgt.id, ab: m.ranged ? 'shoot' : 'auto', map: e.map, inst: e.inst, x: e.x, z: e.z });
      this.damage(e, tgt, v, m.school || 'phys', m.ranged ? 'shoot' : 'auto');
    }
  }

  // ---------------- bots ----------------
  botThink(b, dt) {
    b.think = (b.think || 0) - dt;
    if (b.dead) {
      if (b.ai === 'party') { const L = this.ents.get(b.lead); if (L && !L.dead && L.combat <= 0 && this.t - b.deadAt > 4) this.revive(b, L, 0.5); }
      else if (this.t - b.deadAt > 12) this.revive(b, this.graveFor(b), 1);
      return;
    }
    if (b.think > 0) { if (b.path) this.botMove(b, dt); return; }
    b.think = 0.25;
    b.path = null;
    if (b.ai === 'party') this.botParty(b); else this.botWander(b);
    if (b.path) this.botMove(b, dt);
  }
  revive(b, at, pct) {
    b.dead = false; b.hp = Math.round(b.mhp * pct); b.res = b.rt === 'fury' ? 0 : b.mres * pct;
    if (at.map && at.map !== b.map) { b.map = at.map; b.inst = at.inst; }
    b.x = at.x + (this.rand() - 0.5) * 3; b.z = at.z + (this.rand() - 0.5) * 3; b.y = W.heightAt(b.map, b.x, b.z); b.tp++;
  }
  botMove(b, dt) {
    if (b.cast || this.stunned(b)) return;
    const sp = b.speed * (1 + this.mod(b, 'speed')) * (b.auras.some(a => a.kind === 'slow') ? 0.5 : 1);
    if (this.move(b, b.path.x, b.path.z, sp, dt, b.path.r || 0.3)) b.path = null;
  }
  botRotation(b, t) {
    const R = (ab, tg) => this.use(b, ab, tg === undefined ? t && t.id : tg);
    const foes = t ? this.near(b, 9, o => o.kind === 'mob' && o.inCombat).length : 0;
    if (b.cls === 'warden') {
      if (b.hp < b.mhp * 0.4 && R('holdline')) return;
      if (foes >= 3 && R('roar')) return;
      if (t && t.target !== b.id && t.inCombat && R('ironwall')) return;
      if (t && dist2(b, t) > 49 && R('charge')) return;
      if (foes >= 2 && b.res >= 20 && R('cleave')) return;
      R('bash');
    } else if (b.cls === 'gunslinger') {
      R('deadeye');
      if (b.hp < b.mhp * 0.3 && R('dustoff')) return;
      if (R('fan')) return; if (!t.auras.some(a => a.id === 'slow') && t.lvl > 0 && R('hamstring')) return;
      if (R('aimed')) return; R('quickdraw');
    } else if (b.cls === 'hexer') {
      if (b.hp < b.mhp * 0.5 && R('boneward')) return;
      if (b.hp < b.mhp * 0.7 && R('drain')) return;
      if (foes >= 3 && R('swarm')) return;
      if (t && !t.auras.some(a => a.id === 'blight' && a.src === b.id) && R('blight')) return;
      if (t && t.target === b.id && !t.auras.some(a => a.id === 'wither') && R('wither')) return;
      if (R('drain')) return; R('hexbolt');
    } else if (b.cls === 'drifter') {
      if (b.hp < b.mhp * 0.4 && R('sidestep')) return;
      if (t && dist2(b, t) > 36 && R('pounce')) return;
      if (t && dist2(b, t) > 36 && R('toss')) return;
      if (t && !t.auras.some(a => a.id === 'gut' && a.src === b.id) && R('gut')) return;
      if (R('flurry')) return; R('slash');
    } else if (b.cls === 'usoldier' || b.cls === 'csoldier') {   // 0.59: the two Soldiers share a drill book
      const k = D.SOLDIER_KIT[b.cls];
      if (b.hp < b.mhp * 0.4 && R(k.dig)) return;
      if (R(k.uniq)) return;
      if (t && dist2(b, t) > 49 && R(k.charge)) return;
      if (foes >= 2 && R(k.can)) return;
      if (t && dist2(b, t) < 30 && R(k.bay)) return;
      if (R(k.heavy)) return; R(k.volley);
    } else if (b.cls === 'madsci') {
      if (foes >= 2 && R('ms_coil')) return;
      R('ms_arc');
    } else {
      R('sunwick');
    }
  }
  botHeal(b) { // healer bots (Lamplighter and Mad Scientist); returns true if busy
    const K = D.HEAL_KIT[b.cls]; if (!K) return false;
    const grp = this.members(b).filter(m => !m.dead && this.same(m, b) && dist2(m, b) < 32 * 32);
    let low = null; for (const m of grp) if (!low || m.hp / m.mhp < low.hp / low.mhp) low = m;
    if (!low) return false;
    const f = low.hp / low.mhp;
    const fight = grp.some(m => m.combat > 0);
    if (f < 0.3 && this.use(b, K.big, low.id)) return true;
    if (fight && this.near(b, 14, o => o.kind === 'mob' && o.inCombat).length >= 2 && grp.filter(m => m.hp / m.mhp < 0.75).length >= 2 && this.use(b, K.aoe)) return true;
    if (f < 0.6 && fight && !this.aura(low, K.shield) && this.use(b, K.shield, low.id)) return true;
    if (f < 0.6 && this.use(b, K.heal, low.id)) return true;
    if (f < 0.85 && !this.aura(low, K.hot) && this.use(b, K.hot, low.id)) return true;
    const tank = grp.find(m => m.cls === 'warden');
    if (fight && tank && tank.hp < tank.mhp * 0.9 && !this.aura(tank, K.hot) && this.use(b, K.hot, tank.id)) return true;
    return false;
  }
  botParty(b) {
    const L = this.ents.get(b.lead);
    if (!L) { this.remove(b); return; }
    if (!this.same(b, L) || dist2(b, L) > 120 * 120) { if (!L.dead) { b.map = L.map; b.inst = L.inst; b.x = L.x + 1; b.z = L.z + 1; b.y = W.heightAt(b.map, b.x, b.z); b.tp++; } return; }
    const grp = this.members(b);
    // what are we fighting?
    let t = null;
    const tank = grp.find(m => m.cls === 'warden' && !m.dead);
    const enemies = this.near(b, 40, o => o.kind === 'mob' && o.inCombat && grp.some(m => o.threat.has(m.id)));
    if (b.cls === 'warden') {
      t = enemies.find(o => { const tg = this.ents.get(o.target); return tg && tg !== b; }) || null;
      if (!t) { const lt = this.ents.get(L.target); if (lt && this.hostile(L, lt) && !lt.dead && (L.autoOn || L.combat > 0 || lt.inCombat)) t = lt; }
      if (!t) t = enemies[0] || null;
    } else {
      const anchor = tank && tank !== L ? tank : L;
      const lt = this.ents.get(anchor.target);
      if (lt && !lt.dead && this.hostile(b, lt) && (lt.inCombat || anchor.autoOn)) t = lt;
      if (!t && L !== anchor) { const l2 = this.ents.get(L.target); if (l2 && !l2.dead && this.hostile(b, l2) && (l2.inCombat || L.autoOn)) t = l2; }
      if (!t) t = enemies[0] || null;
    }
    if (D.HEAL_KIT[b.cls] && this.botHeal(b)) return;
    if (t && !t.dead) {
      b.target = t.id;
      const range = D.CLASSES[b.cls].brange + (D.CLASSES[b.cls].melee && (t.def.scale || 1) > 1 ? t.def.scale : 0);
      const d = Math.sqrt(dist2(b, t));
      if (d > range) { b.path = { x: t.x, z: t.z, r: range * 0.85 }; return; }
      b.ry = Math.atan2(t.x - b.x, t.z - b.z);
      if (D.HEAL_KIT[b.cls]) { if (b.res > b.mres * 0.5) this.botRotation(b, t); }
      else this.botRotation(b, t);
      b.autoOn = true;
      return;
    }
    b.autoOn = false;
    // follow the leader in a loose wedge
    const slot = grp.indexOf(b), ang = L.ry + Math.PI + (slot - 1.5) * 0.6, off = 3.2;
    const fx = L.x + Math.sin(ang) * off, fz = L.z + Math.cos(ang) * off;
    if (Math.hypot(fx - b.x, fz - b.z) > 1.5) b.path = { x: fx, z: fz, r: 0.6 };
  }
  botWander(b) {
    if (b.hp < b.mhp * 0.35 && !b.cds.potion && this.bagCount(b, 'snakeoil')) this.use(b, 'snakeoil');
    if (D.HEAL_KIT[b.cls] && b.hp < b.mhp * 0.55 && !b.cast) { this.use(b, D.HEAL_KIT[b.cls].heal, b.id); return; }
    let t = this.ents.get(b.target);
    if (!t || t.dead || !this.hostile(b, t) || (t.tag && t.tag !== 'e' + b.id)) {
      t = null; b.autoOn = false;
      const att = this.near(b, 30, o => o.kind === 'mob' && o.inCombat && o.threat.has(b.id));
      if (att.length) t = att[0];
      else if (b.hp > b.mhp * 0.8) {
        let best = 1e9;
        for (const o of this.ents.values()) {
          if (o.kind !== 'mob' || o.dead || o.inCombat || o.evading || o.map !== b.map || o.inst || o.def.elite || o.def.model === 'bird') continue;
          if (o.lvl > b.lvl + 1 || o.lvl < b.lvl - 3) continue;
          const d = dist2(o, b); if (d < best && d < 110 * 110) { best = d; t = o; }
        }
        if (!t) { if (!b.roam || Math.hypot(b.roam.x - b.x, b.roam.z - b.z) < 3) b.roam = { x: (this.rand() - 0.5) * 300, z: (this.rand() - 0.2) * 260 }; b.path = { x: b.roam.x, z: b.roam.z }; return; }
      } else return;
      b.target = t.id;
    }
    const range = D.CLASSES[b.cls].brange;
    if (dist2(b, t) > range * range) { b.path = { x: t.x, z: t.z, r: range * 0.85 }; return; }
    b.ry = Math.atan2(t.x - b.x, t.z - b.z);
    this.botRotation(b, t); b.autoOn = true;
  }
  // ---------------- player commands ----------------
  setPos(e, x, z, ry, dt) {
    if (e.dead || this.stunned(e)) { e.tp++; return; }
    const d = Math.hypot(x - e.x, z - e.z);
    // security 3: a movement allowance that fills with real time (at most 0.6 s worth) and empties with distance
    // moved, so sending positions faster than the page does can't add speed; 1.35x the rider's speed covers lag
    const v = Math.max(0.5, e.speed * (1 + this.mod(e, 'speed')) * 1.35);
    e.mvBank = Math.min(0.6, (e.mvBank == null ? 0.3 : e.mvBank) + Math.max(0, Math.min(0.5, dt || 0)));
    if (d > v * e.mvBank + 0.3) { e.tp++; return; } // too fast: snap the client back
    e.mvBank = Math.max(-0.3 / v, e.mvBank - d / v);   // the 0.3 m slack is lent, not given: it is paid back from the next moves
    const r = W.collide(e.map, e.x, e.z, x, z, 0.6);
    if (Math.abs(r[0] - x) > 0.3 || Math.abs(r[1] - z) > 0.3) e.tp++;
    if (d > 0.05 && e.cast) this.interruptCast(e);
    e.moving = d > 0.02; e.x = r[0]; e.z = r[1]; e.y = W.heightAt(e.map, e.x, e.z);
    if (isFinite(ry)) e.ry = ry;
  }
  release(e) {
    if (!e.dead) return;
    const inst = e.inst ? this.insts.get(e.inst) : null;
    const at = inst ? Object.assign({ map: inst.map || 'deep', inst: e.inst }, inst.start || W.DEEP_START) : this.graveFor(e);
    this.revive(e, at, 0.5);
  }
  graveFor(e) { const m = W.GRAVES[e.map] ? e.map : 'zone'; return Object.assign({ map: m, inst: 0 }, W.GRAVES[m]); }
}
World.initHooks = []; World.tickHooks = []; World.killHooks = []; World.bossHooks = [];
World.clamp = clamp; World.dist2 = dist2;
const S = { World, D, W };
if (typeof module !== 'undefined' && module.exports) module.exports = S; else root.WWS = S;
})(typeof self !== 'undefined' ? self : this);
