// SUNDOWN REACH - riding (horses bought at the Livery, Z to saddle up) and stagecoach lines between discovered stops.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };

// ---------------- data ----------------
D.MOUNTS = {
  horse: { n: 'Trail Horse', lvl: 5, price: 400, speed: 0.6, d: 'A steady dun mare. Run 60% faster.' },
  stallion: { n: 'Bone Stallion', lvl: 10, price: 1500, speed: 1.0, d: 'Something the Scorch gave back. Run twice as fast.' },
};
for (const k in D.MOUNTS) D.AURA_SPEED['m_' + k] = D.MOUNTS[k].speed;
D.MOUNT_CAST = 1.5;
// stagecoach stops: each road runs from the stop to the Saltlick hub
D.COACH = {
  saltlick: { n: 'Saltlick Station', x: 48, z: 110, road: [] },
  mine: { n: 'Coldvein Mine Yard', x: -2, z: -140, road: [[25, -90], [64, 0], [70, 108]] },
  chapel: { n: 'Chapel Road (the Scorch)', x: 210, z: -8, road: [[150, 40], [90, 95]] },
  creek: { n: 'Dry Creek Crossing', x: -105, z: 95, road: [[-70, 104], [-20, 104], [30, 104]] },
};
D.COACH_SPEED = 26;
D.coachPath = function (from, to) {
  const A = D.COACH[from], B = D.COACH[to], H = D.COACH.saltlick;
  const pts = [[A.x, A.z]].concat(A.road, [[H.x, H.z]]);
  const back = [[B.x, B.z]].concat(B.road, [[H.x, H.z]]).reverse();
  if (from === 'saltlick') return back; if (to === 'saltlick') return pts;
  return pts.concat(back.slice(1));
};
D.coachPrice = function (from, to) { let d = 0; const p = D.coachPath(from, to); for (let i = 1; i < p.length; i++) d += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return 10 + Math.round(d / 6); };
W.NPCS.push(
  { id: 'juniper', sex: 'f', n: 'Juniper Cole', t: 'Livery', x: -12, z: 112, ry: Math.PI, col: 0x5a4030, hat: 0x7a6040, hello: 'Horses for sale, and none of them bite. Mostly. The pale one came in off the Scorch on its own; I don\'t ask.' },
  { id: 'coach_saltlick', n: 'Silas Brandt', t: 'Stagecoach', coach: 'saltlick', x: 52, z: 108, ry: -Math.PI / 2, col: 0x3a3a2a, hat: 0x2a2014, hello: 'Saltlick Line, running every hour God sends. Where to?' },
  { id: 'coach_mine', n: 'Ollie Banks', t: 'Stagecoach', coach: 'mine', x: -6, z: -136, ry: Math.PI / 2, col: 0x4a3a2a, hat: 0x3a2a1a, hello: 'Miners ride free. You ain\'t a miner. Where to?' },
  { id: 'coach_chapel', sex: 'f', n: 'Ruth Calloway', t: 'Stagecoach', coach: 'chapel', x: 206, z: -4, ry: Math.PI / 2, col: 0x2a2a2a, hat: 0x141414, hello: 'I don\'t stop here after dark. Climb in quick.' },
  { id: 'coach_creek', n: 'Mateo Ruiz', t: 'Stagecoach', coach: 'creek', x: -101, z: 99, ry: Math.PI, col: 0x5a4a30, hat: 0x3a2a1a, hello: 'Kerchiefs hit the coach last month. I carry a scattergun now. Where to?' },
);

// ---------------- rules ----------------
function ensure(ch) {
  if (!ch.mounts) ch.mounts = [];
  if (!ch.coach) ch.coach = { saltlick: 1 };
  return ch;
}
const mountAura = (p) => p.auras.find(a => a.kind === 'mount');
function dismount(w, p) {
  const i = p.auras.findIndex(a => a.kind === 'mount'); if (i < 0) return false;
  p.auras.splice(i, 1); return true;
}
function bestMount(ch) { let b = null; for (const k of ch.mounts) if (own(D.MOUNTS, k) && (!b || D.MOUNTS[k].speed > D.MOUNTS[b].speed)) b = k; return b; }
World.prototype.mounted = function (e) { return !!mountAura(e); };
World.workHooks = World.workHooks || {};
World.workHooks.mount = function (w, p, wk) {
  const M = D.MOUNTS[wk.m]; if (!M || !W.HEIGHT[p.map] || p.combat > 0 || p.ride) return;
  dismount(w, p);
  p.auras.push({ id: 'm_' + wk.m, name: M.n, dur: 1e5, t: 1e5, kind: 'mount', mods: { speed: M.speed }, src: p.id });
  w.ev({ e: 'mount', s: p.id, map: p.map, inst: p.inst, x: p.x, z: p.z });
};
// using any ability, attacking, or starting other work puts you on foot
const baseUse = World.prototype.use;
World.prototype.use = function (e, ab, tgt) {
  if (e.ride) return false;
  const ok = baseUse.call(this, e, ab, tgt);
  if (ok && e.kind === 'player') dismount(this, e);
  return ok;
};
const baseSetPos = World.prototype.setPos;
World.prototype.setPos = function (e, x, z, ry, dt) { if (e.ride) return; return baseSetPos.call(this, e, x, z, ry, dt); };
// stagecoach passengers can't be hurt or pulled into a fight
const baseEngage = World.prototype.engage;
World.prototype.engage = function (src, tgt, threat) { if (src.ride || tgt.ride) return; return baseEngage.call(this, src, tgt, threat); };
const baseDamage = World.prototype.damage;
World.prototype.damage = function (s, t, v, school, ab, periodic, tm) { if (t && t.ride) return 0; return baseDamage.call(this, s, t, v, school, ab, periodic, tm); };

function finishRide(w, p) {
  const r = p.ride; if (!r) return;
  const end = r.pts[r.pts.length - 1];
  p.x = end[0]; p.z = end[1]; p.y = W.heightAt('zone', p.x, p.z); p.ride = null; p.tp++; p.moving = false;
  const i = p.auras.findIndex(a => a.id === 'coach'); if (i >= 0) p.auras.splice(i, 1);
  w.msg(p.id, 'The stagecoach pulls in at ' + D.COACH[r.to].n + '.', 'sys');
}
World.tickHooks.push(function (w, dt) {
  w.coachT = (w.coachT || 0) + dt; const look = w.coachT >= 1; if (look) w.coachT = 0;
  for (const p of w.ents.values()) {
    if (p.kind !== 'player') continue;
    if (p.ride) {
      const r = p.ride; let left = D.COACH_SPEED * dt;
      while (left > 0 && r.i < r.pts.length) {
        const t = r.pts[r.i], dx = t[0] - p.x, dz = t[1] - p.z, d = Math.hypot(dx, dz);
        if (d <= left) { p.x = t[0]; p.z = t[1]; left -= d; r.i++; }
        else { p.x += dx / d * left; p.z += dz / d * left; p.ry = Math.atan2(dx, dz); left = 0; }
      }
      p.y = W.heightAt('zone', p.x, p.z); p.moving = true; p.combat = 0; p.autoOn = false;
      if (r.i >= r.pts.length) finishRide(w, p);
      continue;
    }
    if (mountAura(p) && (p.dead || !W.HEIGHT[p.map] || p.autoOn || (p.cast && !(p.cast.work && p.cast.work.k === 'mount')))) dismount(w, p);
    if (look && !p.dead && p.map === 'zone' && p.ch) {
      const ch = ensure(p.ch);
      for (const k in D.COACH) { const c = D.COACH[k]; if (!ch.coach[k] && d2(p, c) < 22 * 22) { ch.coach[k] = 1; w.msg(p.id, 'Stagecoach stop found: ' + c.n + '.', 'lvl'); World.fire && World.fire(w, p, 'coach', k); } }
    }
  }
});
World.leaveHooks = World.leaveHooks || [];
World.leaveHooks.push(function (w, p) { if (p.ride) finishRide(w, p); });
World.meHooks = World.meHooks || [];
World.meHooks.push(function (w, p, me) { const ch = ensure(p.ch); me.mounts = ch.mounts; me.coach = Object.keys(ch.coach); if (p.ride) me.ride = p.ride.to; });

// ---------------- commands ----------------
World.commands = World.commands || {};
const CMD = World.commands;
const npcNear = (w, p, id) => { for (const e of w.npcsAt(p)) if (e.kind === 'npc' && (e.ty === id || D.actsAs(e.ty) === id) && w.same(e, p) && d2(e, p) < 12 * 12) return true; return false; };
CMD.buyMount = function (w, p, m) {
  if (!own(D.MOUNTS, m.m) || !npcNear(w, p, 'juniper')) return; const M = D.MOUNTS[m.m], ch = ensure(p.ch);
  if (ch.mounts.includes(m.m)) return w.msg(p.id, 'You already own that horse.', 'err');
  if (ch.lvl < M.lvl) return w.msg(p.id, 'You need to be level ' + M.lvl + ' to ride that one.', 'err');
  if (ch.money < M.price) return w.msg(p.id, 'You can\'t afford that.', 'err');
  ch.money -= M.price; ch.mounts.push(m.m);
  w.ev({ e: 'loot', to: p.id, txt: 'You buy a ' + M.n + '. Press Z to ride.', q: -1 }); World.fire && World.fire(w, p, 'mount', m.m);
};
CMD.mount = function (w, p, m) {
  if (mountAura(p)) { dismount(w, p); return; }
  const ch = ensure(p.ch), k = own(D.MOUNTS, m.m) && ch.mounts.includes(m.m) ? m.m : bestMount(ch);
  if (!k) return w.msg(p.id, 'You don\'t own a horse. Juniper Cole at the Saltlick Livery sells them.', 'err');
  if (!W.HEIGHT[p.map]) return w.msg(p.id, 'You can\'t ride down here.', 'err');
  if (p.dead || p.cast || p.ride || w.stunned(p)) return w.msg(p.id, 'You are busy.', 'err');
  if (p.combat > 0) return w.msg(p.id, 'You can\'t mount while fighting.', 'err');
  p.cast = { ab: 'Saddle Up', t: 0, dur: D.MOUNT_CAST, work: { k: 'mount', m: k } };
  w.ev({ e: 'cast', s: p.id, ab: 'Saddle Up', map: p.map, inst: p.inst, x: p.x, z: p.z });
};
CMD.coach = function (w, p, m) {
  const ch = ensure(p.ch); if (!own(D.COACH, m.from) || !own(D.COACH, m.to) || m.from === m.to) return;
  if (!npcNear(w, p, 'coach_' + m.from) || p.map !== 'zone' || p.dead || p.ride) return;
  if (!ch.coach[m.to]) return w.msg(p.id, 'You haven\'t found that stop yet.', 'err');
  if (p.combat > 0) return w.msg(p.id, 'Not while you\'re fighting.', 'err');
  const price = D.coachPrice(m.from, m.to);
  if (ch.money < price) return w.msg(p.id, 'The fare is ' + D.money(price) + '.', 'err');
  ch.money -= price; dismount(w, p); w.interruptCast(p); p.target = 0; p.autoOn = false;
  p.ride = { from: m.from, to: m.to, pts: D.coachPath(m.from, m.to), i: 0 };
  p.auras.push({ id: 'coach', name: 'Stagecoach', dur: 1e5, t: 1e5, kind: 'ride', src: p.id });
  w.ev({ e: 'loot', to: p.id, txt: 'You pay ' + D.money(price) + ' for the coach to ' + D.COACH[m.to].n + '.', q: -1 });
};

const M = { ensure };
if (typeof module !== 'undefined' && module.exports) module.exports = M; else root.WWM = M;
})(typeof self !== 'undefined' ? self : this);
