// TOMBSTONE: AMERICANA - 0.64: pets.
// - Companions (WoW's companion pets): little critters that trot along behind a rider and do nothing else. A Menagerie in every
//   capital sells some; others come off the critters and creatures they're kin to. Learned companions stay with the rider
//   for good; call one from the Companions window (Y).
// - Combat pets: the Drifter tames a beast of any size (Tame Beast on a wild Varmint no higher than their level, not an elite,
//   a rare or a blighted one) and calls it to fight at their side (Call Beast), as WoW's Hunter does. The Hexer binds a small
//   familiar (Bind Familiar): a Grave Bat that spits shadow, a Splintercat that tears, or a Bloat Toad that soaks up blows,
//   each no bigger than a cat (Mr. Pena, Dec 23: the familiar stays, kept small). A pet attacks what its rider attacks and
//   defends its rider; the Drifter's beast and the toad growl to hold a creature's eye when their rider rides alone.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };
const isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
World.commands = World.commands || {};
const CMD = World.commands;

// ---------------- companions ----------------
// ty: the creature whose model it borrows; sc: its size against that creature; price in cents at a Menagerie, or drop: [creature types, chance]
D.COMPANIONS = {
  prairiedog: { n: 'Prairie Dog Pup', ty: 'c_groundsquirrel', sc: 0.85, price: 500 },
  hornedtoad: { n: 'Horny Toad', ty: 'c_hornedtoad', sc: 0.9, price: 400 },
  turtle: { n: 'Box Turtle', ty: 'wd_turtle', sc: 0.8, price: 500 },
  stinker: { n: 'Little Stinker', ty: 'c_polecat', sc: 0.8, price: 600 },
  raccoon: { n: 'Raccoon Kit', ty: 'wd_coon', sc: 0.5, price: 700 },
  foxkit: { n: 'Fox Kit', ty: 'hv_fox', sc: 0.5, price: 800 },
  coyotepup: { n: 'Coyote Pup', ty: 'coyote', sc: 0.45, price: 800 },
  clockbeetle: { n: 'Clockwork Beetle', ty: 'dn_boilerbeetle', sc: 0.3, price: 2500 },
  possum: { n: 'Possum Joey', ty: 'c_possum', sc: 0.75, drop: [/possum/, 0.04] },
  teakettler: { n: 'Teakettler Kit', ty: 'c_teakettler', sc: 0.75, drop: [/teakettler/, 0.04] },
  squonk: { n: 'Weepy Squonk', ty: 'c_squonk', sc: 0.7, drop: [/squonk/, 0.04] },
  jackalope: { n: 'Jackalope Kit', ty: 'jackalope', sc: 0.5, drop: [/^jackalope$|_jackalope$/, 0.03] },
  gila: { n: 'Baby Gila', ty: 'gila', sc: 0.45, drop: [/gila$/, 0.02] },
};
D.petItem = (id) => ({ k: 'pet', id, n: D.COMPANIONS[id].n, c: 1, v: D.COMPANIONS[id].price ? Math.round(D.COMPANIONS[id].price / 4) : 150 });
D.MENAGERIE = Object.keys(D.COMPANIONS).filter(k => D.COMPANIONS[k].price);
const KEEPERS = ['Professor Cornelius Whit', 'Mrs. Dorothea Pell', 'Fergus McAlister', 'Mrs. Lucinda Gray', 'Wendell Stroud', 'Miss Clara Bixby', 'Amos Kettering', 'Mrs. Hattie Moss'];
D.MENAGERIES = {};
(D.CAPITAL_MAPS || Object.keys(D.GEO || {}).filter(k => D.GEO[k].capital && W.STARTS[k])).forEach((m, i) => {
  const s = W.STARTS[m]; let x = s.x + 7, z = s.z + 4;
  if (W.freeSpot) { const f = W.freeSpot(m, x, z, 0.8); x = f[0]; z = f[1]; }
  const id = 'mena_' + m;
  W.NPCS.push({ id, n: KEEPERS[i % KEEPERS.length], t: 'Menagerie', map: m, x, z, ry: Math.atan2(s.x - x, s.z - z), col: 0x4a5a3a, hat: 0x3a2a1a, sex: /^(Mrs\.|Miss )/.test(KEEPERS[i % KEEPERS.length]) ? 'f' : undefined,
    hello: 'Every critter here is tame, fed and house-broke, mostly. Pick one and it\'ll follow you to the ends of the earth, or at least to the depot.' });
  D.MENAGERIES[id] = 1;
});
D.isMenagerie = (ty) => own(D.MENAGERIES, ty);
const npcNear = (w, p, test, r) => { for (const e of w.npcsAt(p)) if (e.kind === 'npc' && test(e.ty) && w.same(e, p) && d2(e, p) < (r || 12) * (r || 12)) return e; return null; };
const ensure = (ch) => { ch.pets = ch.pets || []; return ch; };
CMD.buyPet = function (w, p, m) {
  if (!p.ch || p.dead || !own(D.COMPANIONS, m.id) || !D.COMPANIONS[m.id].price) return;
  if (!npcNear(w, p, D.isMenagerie)) return;
  const C = D.COMPANIONS[m.id], ch = ensure(p.ch);
  if (ch.pets.includes(m.id)) return w.msg(p.id, 'You already have a ' + C.n + '.', 'err');
  if (ch.money < C.price) return w.msg(p.id, 'That costs ' + D.money(C.price) + '.', 'err');
  if (!w.give(p, D.petItem(m.id))) return;
  ch.money -= C.price;
};
CMD.learnPet = function (w, p, m) {
  const ch = p.ch; if (!ch || !isInt(m.i, 0, ch.bags.length - 1)) return;
  const it = ch.bags[m.i]; if (!it || it.k !== 'pet' || !own(D.COMPANIONS, it.id)) return;
  ensure(ch);
  if (ch.pets.includes(it.id)) return w.msg(p.id, 'You already have a ' + D.COMPANIONS[it.id].n + '.', 'err');
  ch.bags.splice(m.i, 1); ch.pets.push(it.id); ch.pet = it.id;
  w.msg(p.id, D.COMPANIONS[it.id].n + ' is yours now, and it follows you. The Companions window (Y) has all of yours.', 'lvl');
  World.fire && World.fire(w, p, 'pet', it.id);
};
CMD.pet = function (w, p, m) {
  const ch = ensure(p.ch || {}); if (!p.ch) return;
  if (m.id === '' || m.id == null) { ch.pet = null; return; }
  if (!ch.pets.includes(m.id)) return;
  ch.pet = ch.pet === m.id ? null : m.id;
};
World.lootHooks = World.lootHooks || [];
World.lootHooks.push(function (w, m, L, rr) {
  for (const id in D.COMPANIONS) { const C = D.COMPANIONS[id]; if (C.drop && C.drop[0].test(m.ty) && rr() < C.drop[1]) { L.add(D.petItem(id)); return; } }
});

// ---------------- combat pets ----------------
// a familiar is kept small, whatever creature it is drawn from: sc is its size against that creature
D.FAMILIARS = {
  bat: { n: 'Grave Bat', ty: 'gravebat', sc: 0.45, ranged: 18, school: 'shadow', hp: 0.55, dmg: 1.0, atk: 2.2, d: 'Spits shadow from range. Fragile.' },
  cat: { n: 'Splintercat', ty: 'splintercat', sc: 0.45, ranged: 0, school: 'phys', hp: 0.75, dmg: 1.25, atk: 2.0, d: 'Tears at whatever you curse. Hits hardest.' },
  toad: { n: 'Bloat Toad', ty: 'bloattoad', sc: 0.4, ranged: 0, school: 'phys', hp: 1.15, dmg: 0.7, atk: 2.0, growl: 1, d: 'Swells up and takes the blows meant for you.' },
};
D.FAMILIAR_MAX_SC = 0.5;
D.PET_LVL = 6;
Object.assign(D.ABILITIES, {
  tame: { cls: 'drifter', name: 'Tame Beast', icon: '♞', lvl: D.PET_LVL, cost: 0, cd: 0, cast: 6, range: 20, tgt: 'enemy', fx: [{ t: 'tame' }],
    desc: 'Six seconds of patience and a steady hand: tame a wild beast (a Varmint no higher than your level; not an elite, a rare or a blighted one). It fights beside you, and replaces any beast you had.' },
  callpet: { cls: 'drifter', name: 'Call Beast', icon: '♘', lvl: D.PET_LVL, cost: 0, cd: 3, cast: 2, range: 0, tgt: 'none', fx: [{ t: 'callpet' }],
    desc: 'Whistle up your tamed beast, or send it off. A beast that fell comes back on its feet, a little worse for wear.' },
  familiar: { cls: 'hexer', name: 'Bind Familiar', icon: '♠', lvl: D.PET_LVL, cost: 0, cd: 3, cast: 3, range: 0, tgt: 'none', fx: [{ t: 'familiar' }],
    desc: 'Bind a small familiar to fight at your side, or let it go. Choose the Grave Bat, the Splintercat or the Bloat Toad in the Companions window (.).' },
});
D.CLASS_ABILITIES.drifter.push('tame', 'callpet');
D.CLASS_ABILITIES.hexer.push('familiar');
D.canTame = function (def, lvl) {
  if (!def) return false;
  const ty = D.creatureType ? D.creatureType(def.id || '') : null;
  return !def.elite && !def.boss && !def.rare && !def.giant && !def.corrupt && !def.clockwork && !def.guard && !def.critter && (Array.isArray(def.lvl) ? def.lvl[0] : def.lvl || 1) <= lvl && ty === 'varmint';
};
const tameable = (w, t, lvl) => t && t.kind === 'mob' && !t.dead && t.def && D.canTame(Object.assign({ id: t.ty }, t.def), lvl) && (t.lvl || 1) <= lvl;
const allyOf = (w, p) => { const id = p.ally; const a = id && w.ents.get(id); return a && a.kind === 'ally' && a.owner === p.id ? a : null; };
D.allyOf = allyOf;

function petStats(p, spec) {
  const L = p.lvl || 1, C = D.CLASSES[p.cls] || D.CLASSES.drifter, pw = p.power || 0;
  return { mhp: Math.round((C.hp + C.hpL * (L - 1)) * spec.hp + (p.st ? p.st.grit : 0) * 3), dmg: Math.round((3 + L * 1.7 + pw * 0.18) * spec.dmg * 10) / 10, armor: Math.round((C.armor + C.armorL * (L - 1)) * 0.8) };
}
function spawnAlly(w, p, kind, hp) {
  const ch = p.ch; let spec;
  if (kind === 'beast') {
    const T = ch.tamed; if (!T || !D.MOBS[T.ty]) return null;
    spec = { n: T.n, ty: T.ty, sc: D.MOBS[T.ty].scale || 1, ranged: D.MOBS[T.ty].ranged || 0, school: D.MOBS[T.ty].school || 'phys', hp: 1.0, dmg: 1.0, atk: 2.0, growl: 1 };
  } else {
    if (ch.cls !== 'hexer') return null;
    spec = Object.assign({}, D.FAMILIARS[ch.fam] || D.FAMILIARS.bat); spec.sc = Math.min(D.FAMILIAR_MAX_SC, spec.sc);
  }
  const old = allyOf(w, p); if (old) w.remove(old);
  const ang = (p.ry || 0) + 2.4, x = p.x + Math.sin(ang) * 2.2, z = p.z + Math.cos(ang) * 2.2;
  const e = w.add({ kind: 'ally', ty: spec.ty, name: spec.n, owner: p.id, pk: kind, map: p.map, inst: p.inst, x, z, y: W.heightAt(p.map, x, z), ry: p.ry || 0,
    lvl: p.lvl, swing: 1, spec, def: { scale: spec.sc }, tp: 0 });
  Object.assign(e, { auras: e.auras || [], cds: e.cds || {}, gcd: 0, combat: 0, crit: 0.05 });
  Object.assign(e, petStats(p, spec)); e.hp = Math.max(1, Math.round(e.mhp * (hp || 1)));
  p.ally = e.id; ch.petOut = kind;
  w.ev({ e: 'allyup', s: e.id, o: p.id, map: e.map, inst: e.inst, x: e.x, z: e.z });
  return e;
}
D.spawnAlly = spawnAlly;
function dismiss(w, p, quiet) { const a = allyOf(w, p); if (a) { w.ev({ e: 'allydown', s: a.id, map: a.map, inst: a.inst, x: a.x, z: a.z }); w.remove(a); } p.ally = 0; if (p.ch) p.ch.petOut = null; if (!quiet) {} }
D.dismissAlly = dismiss;

const baseCanUse = World.prototype.canUse;
World.prototype.canUse = function (e, ab, tgtId, quiet) {
  const say = (t) => { if (!quiet) this.msg(e.id, t, 'err'); return false; };
  if (ab === 'tame' && e.ch) {
    const t = this.ents.get(tgtId);
    if (!t || t.kind !== 'mob') return say('Tame what? Target a wild beast.');
    if (!tameable(this, t, e.lvl)) return say(t.def && t.def.corrupt ? 'The blight has it. That one can\'t be tamed.' : (t.lvl || 1) > e.lvl ? 'That beast is too strong for you to tame.' : 'That can\'t be tamed.');
    if (t.inCombat && !t.threat.has(e.id)) return say('Someone else is fighting it.');
  }
  if (ab === 'callpet' && e.ch && !e.ch.tamed) return say('You haven\'t tamed a beast yet.');
  return baseCanUse.call(this, e, ab, tgtId, quiet);
};
const baseUse = World.prototype.use;
World.prototype.use = function (e, ab, tgtId) {
  const r = baseUse.call(this, e, ab, tgtId);
  if (r && ab === 'tame') e.autoOn = false;   // a tamer holds still
  return r;
};
const baseFx = World.prototype.applyFx;
World.prototype.applyFx = function (e, t, fx, ab) {
  const f = fx && fx.find(x => x.t === 'tame' || x.t === 'callpet' || x.t === 'familiar');
  if (!f || !e.ch) return baseFx.call(this, e, t, fx, ab);
  const ch = e.ch;
  if (f.t === 'tame') {
    if (!tameable(this, t, e.lvl)) return this.msg(e.id, 'The beast won\'t settle.', 'err');
    const had = ch.tamed && ch.tamed.n;
    ch.tamed = { ty: t.ty, n: t.def.n, l: t.lvl }; ch.petDead = 0;
    for (const m of this.ents.values()) if (m.kind === 'mob' && m.threat) m.threat.delete(t.id);
    if (e.target === t.id) { e.target = 0; e.autoOn = false; }
    t.hp = 0; t.dead = true; t.deadAt = this.t - 15.5; t.loot = null; t.tag = null; t.inCombat = false; t.threat.clear(); t.tamedAway = 1;
    this.ev({ e: 'tamed', s: t.id, o: e.id, map: t.map, inst: t.inst, x: t.x, z: t.z });
    spawnAlly(this, e, 'beast');
    this.msg(e.id, 'You tamed the ' + t.def.n + '.' + (had ? ' Your ' + had + ' goes back to the wild.' : ' Call Beast sends it off or whistles it back.'), 'lvl');
    World.fire && World.fire(this, e, 'tame', t.ty);
    return;
  }
  const kind = f.t === 'callpet' ? 'beast' : 'familiar', cur = allyOf(this, e);
  if (cur && cur.pk === kind) { dismiss(this, e); return; }
  const back = kind === 'beast' && ch.petDead ? 0.5 : 1; if (kind === 'beast') ch.petDead = 0;
  spawnAlly(this, e, kind, back);
};

// a pet's fights count as its rider's
const baseEngage = World.prototype.engage;
World.prototype.engage = function (src, tgt, threat) {
  const al = src && src.kind === 'ally' ? src : tgt && tgt.kind === 'ally' ? tgt : null;
  if (!al) return baseEngage.call(this, src, tgt, threat);
  const mob = al === src ? tgt : src; if (!mob || mob.kind !== 'mob') return;
  src.combat = 6; tgt.combat = 6; if (mob.evading) return;
  const ow = this.ents.get(al.owner);
  if (!mob.tag && ow) mob.tag = ow.party ? 'p' + ow.party : 'e' + ow.id;
  mob.threat.set(al.id, (mob.threat.get(al.id) || 0) + (threat || 0));
  if (!mob.inCombat) this.aggroMob(mob, al);
  if (ow) ow.combat = Math.max(ow.combat || 0, 6);
};
const baseDamage = World.prototype.damage;
World.prototype.damage = function (s, t, v, school, ab, periodic, threatMul) {
  if (s && s.kind === 'ally' && t && t.kind === 'mob') {
    const r = baseDamage.call(this, s, t, v, school, ab, periodic, threatMul);
    if (r > 0 && !t.dead && t.threat) { const ow = this.ents.get(s.owner), solo = !ow || !ow.party; t.threat.set(s.id, (t.threat.get(s.id) || 0) + r * (s.spec && s.spec.growl ? (solo ? 2.2 : 0.6) : 0.8)); }
    return r;
  }
  if (t && t.kind === 'ally' && school === 'phys') v *= 1 - Math.min(0.5, (t.armor || 0) / ((t.armor || 0) + 200 + 45 * (s && s.lvl || 1)));
  return baseDamage.call(this, s, t, v, school, ab, periodic, threatMul);
};
const baseKill = World.prototype.kill;
World.prototype.kill = function (t, s) {
  if (s && s.kind === 'ally') { const ow = this.ents.get(s.owner); if (ow) s = ow; }
  const r = baseKill.call(this, t, s);
  if (t && t.kind === 'ally') { const ow = this.ents.get(t.owner); if (ow && ow.ch && t.pk === 'beast') ow.ch.petDead = 1; if (ow) this.msg(ow.id, 'Your ' + t.name + ' has fallen.' + (t.pk === 'beast' ? ' Call Beast brings it back.' : ' Bind it again when you can.'), 'err'); }
  return r;
};

// how a pet thinks
const PET_RUN = 7.5;
const baseThink = World.prototype.mobThink;
World.prototype.mobThink = function (e, dt) {
  if (e.kind !== 'ally') return baseThink.call(this, e, dt);
  const ow = this.ents.get(e.owner);
  if (!ow || ow.dead || ow.ally !== e.id) { if (ow && ow.ally === e.id) ow.ally = 0; this.remove(e); return; }
  if (ow.map !== e.map || ow.inst !== e.inst || d2(ow, e) > 70 * 70) {   // it follows its rider anywhere
    e.map = ow.map; e.inst = ow.inst; e.x = ow.x - Math.sin(ow.ry || 0) * 2; e.z = ow.z - Math.cos(ow.ry || 0) * 2; e.y = W.heightAt(e.map, e.x, e.z); e.tp++; e.target = 0; return;
  }
  if ((e._st = (e._st || 0) - dt) <= 0) { e._st = 10; const keep = e.hp / e.mhp; Object.assign(e, petStats(ow, e.spec)); e.lvl = ow.lvl; e.hp = Math.min(e.mhp, Math.round(e.mhp * keep)); }
  // what to fight: what its rider fights, else whatever is after them
  let tgt = null;
  const ot = ow.target && this.ents.get(ow.target);
  if (ot && ot.kind === 'mob' && !ot.dead && this.same(ot, e) && (ow.autoOn || ot.inCombat || (ow.combat > 0 && ot.threat && ot.threat.has(ow.id))) && d2(ot, ow) < 45 * 45) tgt = ot;
  if (!tgt) { let best = null, bd = 30 * 30; for (const m of this.ents.values()) if (m.kind === 'mob' && !m.dead && m.inCombat && m.map === e.map && m.inst === e.inst && (m.threat.has(ow.id) || m.threat.has(e.id))) { const dd = d2(m, e); if (dd < bd) { bd = dd; best = m; } } tgt = best; }
  if (!tgt) {
    e.target = 0;
    if (e.combat <= 0 && e.hp < e.mhp) e.hp = Math.min(e.mhp, e.hp + e.mhp * 0.04 * dt);
    const side = (ow.ry || 0) + 2.5, gx = ow.x + Math.sin(side) * 2.4, gz = ow.z + Math.cos(side) * 2.4;
    const far = d2(e, { x: gx, z: gz });
    if (far > 1.2) { e.moving = true; this.move(e, gx, gz, far > 100 ? PET_RUN * 1.6 : PET_RUN, dt, 0.4); } else { e.moving = false; e.ry = ow.ry || 0; }
    return;
  }
  e.target = tgt.id;
  const sp = e.spec || {}, reach = sp.ranged ? sp.ranged - 1 : 2.2 + ((tgt.def && tgt.def.scale > 1) ? tgt.def.scale * 0.9 : 0);
  const d = Math.sqrt(d2(e, tgt));
  if (d > reach) { e.moving = true; this.move(e, tgt.x, tgt.z, PET_RUN, dt, reach * 0.8); } else { e.moving = false; e.ry = Math.atan2(tgt.x - e.x, tgt.z - e.z); }
  e.swing -= dt;
  if (d <= reach + 0.5 && e.swing <= 0) {
    e.swing = sp.atk || 2;
    const v = e.dmg * (0.85 + this.rand() * 0.3), ab = sp.ranged ? 'shoot' : 'auto';
    this.ev({ e: 'fire', s: e.id, t: tgt.id, ab, map: e.map, inst: e.inst, x: e.x, z: e.z });
    this.damage(e, tgt, v, sp.school || 'phys', ab);
  }
};
// a fallen pet lies a moment, then goes
World.tickHooks = World.tickHooks || [];
World.tickHooks.push(function (w) {
  if ((w._petT = (w._petT || 0) + 1) % 10) return;
  for (const e of w.ents.values()) if (e.kind === 'ally' && e.dead && w.t - e.deadAt > 4) { const ow = w.ents.get(e.owner); if (ow && ow.ally === e.id) { ow.ally = 0; if (ow.ch) ow.ch.petOut = null; } w.remove(e); }
});
// a rider who leaves takes their pet; one who comes back whistles it up again
World.leaveHooks = World.leaveHooks || [];
World.leaveHooks.push(function (w, p) { const a = allyOf(w, p); if (a) w.remove(a); });
const baseAdd = World.prototype.addPlayer;
World.prototype.addPlayer = function (ch, opts) {
  const p = baseAdd.call(this, ch, opts);
  if (p && ch && ch.petOut && !p.bot) { const k = ch.petOut; ch.petOut = null; if (k === 'beast' ? ch.tamed && !ch.petDead && ch.cls === 'drifter' : ch.cls === 'hexer') spawnAlly(this, p, k); }
  return p;
};
// a rider who dies loses their pet for now
const baseKillP = World.prototype.kill;
World.prototype.kill = function (t, s) { const r = baseKillP.call(this, t, s); if (t && t.kind === 'player') { const a = allyOf(this, t); if (a) { w2(this, a); t.ally = 0; if (t.ch) t.ch.petOut = null; } } return r; };
function w2(w, a) { w.ev({ e: 'allydown', s: a.id, map: a.map, inst: a.inst, x: a.x, z: a.z }); w.remove(a); }
// a Hexer picks a familiar
CMD.famPick = function (w, p, m) {
  if (!p.ch || p.ch.cls !== 'hexer' || !own(D.FAMILIARS, m.f)) return;
  p.ch.fam = m.f;
  const a = allyOf(w, p); if (a && a.pk === 'familiar') spawnAlly(w, p, 'familiar', a.hp / a.mhp);
  w.msg(p.id, 'Your familiar will be the ' + D.FAMILIARS[m.f].n + '.', 'sys');
};
CMD.releaseBeast = function (w, p) {
  if (!p.ch || !p.ch.tamed) return; const n = p.ch.tamed.n;
  const a = allyOf(w, p); if (a && a.pk === 'beast') dismiss(w, p, true);
  p.ch.tamed = null; p.ch.petDead = 0; w.msg(p.id, 'Your ' + n + ' goes back to the wild.', 'sys');
};
World.meHooks = World.meHooks || [];
World.meHooks.push(function (w, p, me) {
  const ch = p.ch || {};
  me.pets = ch.pets || []; me.pet = ch.pet || null; me.tamed = ch.tamed ? ch.tamed.n : null; me.tamedTy = ch.tamed ? ch.tamed.ty : null;
  me.fam = ch.fam || 'bat'; me.ally = p.ally || 0; me.petDead = ch.petDead ? 1 : 0;
});

if (typeof module !== 'undefined') module.exports = { D };
})(typeof window !== 'undefined' ? window : globalThis);
