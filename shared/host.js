// SUNDOWN REACH - host: turns the world into per-player snapshots and checks every player command.
// The same code serves solo play (in the page) and online play (in server/server.js).
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { D, W } = S;
const VIEW = 150;
const r2 = v => Math.round(v * 100) / 100;
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

class Host {
  constructor(world) { this.w = world; this.clients = new Map(); }
  join(ch, opts) {
    const e = this.w.addPlayer(ch, opts);
    this.clients.set(e.id, { id: e.id, seen: new Set(), q: [], me: '', meT: 0 });
    return e.id;
  }
  leave(pid) {
    const e = this.w.ents.get(pid); this.clients.delete(pid);
    if (!e) return;
    if (S.World.leaveHooks) for (const h of S.World.leaveHooks) h(this.w, e);
    for (const m of this.w.ents.values()) if (m.kind === 'mob') { m.threat.delete(pid); if (m.taunt && m.taunt.id === pid) m.taunt = null; }
    this.w.remove(e);
  }
  // world events go to the players who can see them
  route() {
    const w = this.w;
    for (const ev of w.events) {
      if (ev.to) { const c = this.clients.get(ev.to); if (c) c.q.push(ev); continue; }
      for (const c of this.clients.values()) {
        const p = w.ents.get(c.id); if (!p) continue;
        if (ev.map && (ev.map !== p.map || ev.inst !== p.inst)) continue;
        if (ev.x != null && Math.abs(ev.x - p.x) > VIEW || ev.z != null && Math.abs(ev.z - p.z) > VIEW) continue;
        c.q.push(ev);
      }
    }
    w.events.length = 0;
  }
  // 0.70.1: after each tick the entities are filed by place (map and instance) and by square of ground one view
  // across, so a snapshot looks only at the nine squares round its rider
  step(dt) {
    this.w.tick(dt); this.route();
    if (!this.clients.size) { this.byPlace = null; return; }
    const by = this.byPlace = new Map();
    for (const e of this.w.ents.values()) {
      const k = e.map + '|' + (e.inst || 0); let g = by.get(k); if (!g) by.set(k, g = new Map());
      const ck = Math.floor(e.x / VIEW) * 65536 + Math.floor(e.z / VIEW); let a = g.get(ck); if (!a) g.set(ck, a = []); a.push(e);
    }
  }
  ent(e, self) {
    const w = this.w;
    const o = { i: e.id, x: r2(e.x), y: r2(e.y), z: r2(e.z), r: r2(e.ry), h: Math.max(0, Math.round(e.hp)), H: e.mhp, l: e.lvl, p: e.tp };
    let f = 0;
    if (e.dead) f |= 1; if (e.combat > 0 || e.inCombat) f |= 2; if (e.def && e.def.elite) f |= 4; if (e.def && e.def.boss) f |= 8; if (e.def && e.def.rare) f |= 16;
    if (e.evading) f |= 16; if (e.dead && e.loot && w.canLoot && w.canLoot(e, self)) f |= 256; if (e.bot) f |= 32; if (e.moving) f |= 64; if (e.autoOn) f |= 128;
    o.f = f;
    if (e.target) o.g = e.target;
    if (e.cast) o.c = [e.cast.ab, r2(e.cast.t), r2(e.cast.dur)];
    if (e.kind === 'player') { o.e = Math.round(e.res); o.E = e.mres; if (e.party) o.pt = e.party; }
    if (e.auras.length) o.a = e.auras.map(a => [a.id, a.t > 10 ? Math.ceil(a.t) : r2(a.t), a.kind === 'shield' ? Math.round(a.v) : 0, a.src === self ? 1 : 0]);   // 0.72: long auras send whole seconds, so a ticking aura (rain, holiday cheer) does not resend the rider every snapshot
    if (e.kind === 'mob' && e.tag) o.tg = e.tag;
    if (e.kind === 'obj') o.on = e.on ? 1 : 0;
    return o;
  }
  // a short signature of a rider's look and gear, worked out once a tick: a new one sends their info again
  apSig(e) {
    if (e._apT === this.w.t) return e._apSig;
    const ch = e.ch; let s = (ch.look ? ch.look.join('') : '') + '|' + (ch.hide || []).join(',');
    for (const k of D.VISIBLE || []) { const it = ch.eq[k]; s += '|' + (it ? (it.uid || it.n) + (it.tm ? '~' + it.tm.join(',') : '') : ''); }
    if (ch.pet) s += '|cp:' + ch.pet;   // 0.64 transmog and companions show to others
    e._apT = this.w.t; e._apSig = s; return s;
  }
  info(e) {
    const o = { i: e.id, k: e.kind[0], ty: e.ty, n: e.name };
    if (e.title) o.ti = e.title;
    if (e.def && e.def.scale) o.sc = e.def.scale;
    if (e.ch) {
      o.eqw = e.ch.eq.weapon ? e.ch.eq.weapon.q : 0; o.ra = D.raceKey(e.ch.race);
      // 0.60: how the rider looks and what they wear (riders made before 0.60 get a look from their name)
      if (D.defaultLook) {
        if (!e.ch.look) { let h = 0; for (const c of e.ch.name || 'x') h = (h * 31 + c.charCodeAt(0)) >>> 0; e.ch.look = D.defaultLook(h & 1 ? 'f' : 'm', h % D.LOOK.heritages.length, h); }
        o.lk = e.ch.look; o.gv = D.gearVisuals(e.ch); if (e.ch.hide && e.ch.hide.length) o.hd = e.ch.hide; if (e.ch.side) o.sd = e.ch.side;
      }
    }
    if (e.owner) o.ow = e.owner;   // 0.64 a pet's rider
    if (e.ch && e.ch.pet) o.cp = e.ch.pet;   // 0.64 the companion trotting after them
    if (e.npc) { o.q = e.npc.quest ? 1 : 0; o.v = e.npc.vendor || e.npc.shop ? 1 : 0; }
    return o;
  }
  meState(p) {
    const ch = p.ch, party = this.w.partyOf(p);
    const me = { id: p.id, cls: ch.cls, race: p.race, n: ch.name, l: ch.lvl, xp: ch.xp, xn: D.XPNEXT[ch.lvl] || 0, $: ch.money, bags: ch.bags, eq: ch.eq, tal: ch.tal,
      st: { hp: p.mhp, armor: p.armor, crit: Math.round(p.crit * 1000) / 10, haste: Math.round((p.haste || 0) * 100), power: p.power, grit: p.st.grit, might: p.st.might, spirit: p.st.spirit, wmin: Math.round(p.wpn.min), wmax: Math.round(p.wpn.max), spd: p.wpn.spd },
      q: ch.quests, qd: ch.qdone, map: p.map, inst: p.inst, lfg: p.lfg ? (p.lfgD || 'deep') : 0,
      party: party ? { id: party.id, lead: party.lead, m: party.members.map(id => { const m = this.w.ents.get(id); return m ? { i: id, n: m.name, c: m.cls, b: m.bot ? 1 : 0 } : null; }).filter(Boolean) } : null };
    if (S.World.meHooks) for (const h of S.World.meHooks) h(this.w, p, me);
    return me;
  }
  // build the message for one player; full=true for the first snapshot
  build(pid) {
    const c = this.clients.get(pid), w = this.w, p = w.ents.get(pid);
    if (!c || !p) return null;
    const ents = [], infos = [], vis = new Set(), last = c.last || (c.last = new Map());
    const g = this.byPlace && this.byPlace.get(p.map + '|' + (p.inst || 0)); let pool = w.ents.values();
    if (g) { pool = []; const cx = Math.floor(p.x / VIEW), cz = Math.floor(p.z / VIEW); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const l = g.get((cx + a) * 65536 + cz + b); if (l) for (const e of l) pool.push(e); } }
    for (const e of pool) {
      if (e.map !== p.map || e.inst !== p.inst) continue;
      if (e !== p && (Math.abs(e.x - p.x) > VIEW || Math.abs(e.z - p.z) > VIEW)) continue;
      if (e.kind === 'mob' && e.dead && (w.corpseVisible ? !w.corpseVisible(e) : w.t - e.deadAt > 15)) continue;
      vis.add(e.id);
      if (!c.seen.has(e.id)) { c.seen.add(e.id); infos.push(this.info(e)); if (e.ch) (c.apSeen = c.apSeen || new Map()).set(e.id, this.apSig(e)); }
      else if (e.ch && D.gearVisuals) { const sg = this.apSig(e); if ((c.apSeen = c.apSeen || new Map()).get(e.id) !== sg) { c.apSeen.set(e.id, sg); infos.push(this.info(e)); } }   // 0.60: they changed clothes
      // 0.70.1: an entity goes out only when something about it changed since this player last got it (the page keeps
      // the rest as they were until they change or leave)
      // 0.70.1: what an entity looks like is worked out once a tick and shared by everyone who sees it; only loot
      // rights and the viewer's own auras on it need a copy of its own
      let snap = e._snapT === w.t ? e._snap : null;
      if (!snap) { const o0 = this.ent(e, 0); snap = e._snap = { o: o0, sig: JSON.stringify(o0) }; e._snapT = w.t; }
      let o = snap.o, sig = snap.sig;
      if ((e.dead && e.loot) || (e.auras.length && e.auras.some(a => a.src === pid))) { o = this.ent(e, pid); sig = JSON.stringify(o); }
      if (e === p || last.get(e.id) !== sig) { ents.push(o); last.set(e.id, sig); }
    }
    const gone = [];
    for (const id of c.seen) if (!vis.has(id)) { gone.push(id); c.seen.delete(id); last.delete(id); }
    const msg = { t: 's', time: r2(w.t), you: pid, ents };
    if (infos.length) msg.info = infos;
    if (gone.length) msg.gone = gone;
    if (c.q.length) { msg.ev = c.q.map(e => { const o = Object.assign({}, e); delete o.map; delete o.inst; return o; }); c.q = []; }
    const cds = {}; for (const k in p.cds) cds[k] = r2(p.cds[k]);
    msg.cd = cds; msg.gcd = r2(p.gcd);
    // 0.70.1: the rider's own sheet is worked out when they did something, or every 0.3 s at most otherwise
    if (c.dirty || !(w.t - (c.meCheckT || -1) < 0.3)) {
      c.dirty = false; c.meCheckT = w.t;
      const me = JSON.stringify(this.meState(p));
      if (me !== c.me || w.t - c.meT > 5) { c.me = me; c.meT = w.t; msg.me = JSON.parse(me); }
    }
    return msg;
  }
  // ---------- commands: everything a client says is checked here ----------
  command(pid, m, dt) {
    const w = this.w, p = w.ents.get(pid);
    if (!p || !m || typeof m !== 'object' || typeof m.c !== 'string') return;
    if (m.c !== 'pos') { const c = this.clients.get(pid); if (c) c.dirty = true; }
    const id = (v) => (Number.isInteger(v) && v > 0 ? v : 0);
    switch (m.c) {
      case 'pos':
        if (typeof m.x === 'number' && typeof m.z === 'number' && isFinite(m.x) && isFinite(m.z)) w.setPos(p, m.x, m.z, +m.r, dt || 0.1);
        break;
      case 'tgt': { const t = w.ents.get(id(m.id)); p.target = t && w.same(t, p) ? t.id : 0; if (!t || !w.hostile(p, t)) p.autoOn = false; break; }
      case 'atk': { const t = w.ents.get(p.target); if (t && w.hostile(p, t) && !t.dead) p.autoOn = true; break; }
      case 'cast': if (own(D.ABILITIES, m.ab)) w.use(p, m.ab, id(m.id) || p.target); break;
      case 'stop': w.interruptCast(p); break;
      case 'release': w.release(p); break;
      case 'equip': if (isInt(m.i, 0, 40)) w.equip(p, m.i, false, D.SLOTS.includes(m.s) ? m.s : null); break;
      case 'unequip': if (D.SLOTS.includes(m.s)) w.unequip(p, m.s); break;
      case 'destroy': if (isInt(m.i, 0, 40) && p.ch.bags[m.i]) p.ch.bags.splice(m.i, 1); break;
      case 'talent': {
        const row = m.row, pick = m.pick;
        if (!isInt(row, 0, D.TALENT_LVLS.length - 1) || !isInt(pick, 0, 2)) break;
        if (p.ch.lvl < D.TALENT_LVLS[row]) break;
        for (let i = 0; i < row; i++) if (p.ch.tal[i] == null) return w.msg(pid, 'Pick the talents above first.', 'err');
        p.ch.tal[row] = pick; w.recalc(p); break;
      }
      case 'resetTal': p.ch.tal = []; w.recalc(p); break;
      case 'chat': {
        if (typeof m.txt !== 'string') break;
        let txt = m.txt.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').trim().slice(0, 160);
        if (!txt) break;
        // 0.70.2: a rider the server keeper quieted can still use /report, /help and /who
        const quiet = Math.max(p.muteUntil || 0, (p.ch && p.ch.muteUntil) || 0);
        if (quiet && Date.now() < quiet && !/^\/(report|help|who|appeal)\b/i.test(txt)) return w.msg(pid, 'You are quieted for ' + Math.ceil((quiet - Date.now()) / 60000) + ' more minute(s).', 'err');
        const now = w.t; p.chatT = (p.chatT || []).filter(t => now - t < 10); if (p.chatT.length >= 5) return w.msg(pid, 'You are talking too fast.', 'err');
        p.chatT.push(now);
        // 0.70.3: the chat filter (no links, rough words masked, slurs and threats refused with a strike)
        if (D.chatFilter) {
          const f = D.chatFilter(txt, p.chatSt || (p.chatSt = {}));
          if (!f.ok) {
            if (f.why) w.msg(pid, f.why, 'err');
            if (f.strike && p.ch) {
              const L = D.CHAT_STRIKES, t0 = Date.now(); p.ch.strikes = (p.ch.strikes || []).filter(t => t0 - t < L.window); p.ch.strikes.push(t0);
              if (S.World.onChatStrike) S.World.onChatStrike(w, p, txt, p.ch.strikes.length);
              if (p.ch.strikes.length >= L.max) { p.ch.muteUntil = t0 + L.mute; p.ch.strikes = []; w.msg(pid, 'You have been quieted for ' + Math.round(L.mute / 60000) + ' minutes for what you wrote.', 'err'); }
            }
            break;
          }
          txt = f.txt;
        }
        if (txt[0] === '/' && S.World.slash) { S.World.slash(w, p, txt); break; }
        w.ev({ e: 'say', s: pid, n: p.name, txt, map: p.map, inst: p.inst, x: p.x, z: p.z });
        break;
      }
      default:
        if (S.World.commands && own(S.World.commands, m.c)) S.World.commands[m.c](w, p, m, this);
    }
  }
}
const H = { Host };
if (typeof module !== 'undefined' && module.exports) module.exports = H; else root.WWH = H;
})(typeof self !== 'undefined' ? self : this);
