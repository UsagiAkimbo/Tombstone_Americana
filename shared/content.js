// SUNDOWN REACH - content: quests, the Mercantile, posses (groups), Find Group, and the Hollow Deep dungeon with its two bosses.
// Plugs into the world through hooks, so it runs the same in the page (solo) and on the server (online).
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };

// ---------------- quests ----------------
// objective kinds: kill (mob types), drop (quest item from mob types, chance), pick (ground objects), boss
D.QUESTS = {
  coyotes: { n: 'Coyote Trouble', giver: 'sheriff', lvl: 1, req: [], at: { x: 30, z: 190 },
    text: 'Dust coyotes have been running off with Saltlick\'s chickens and one of Pettigrew\'s boots. Thin the pack south of town, past the tracks.',
    obj: [{ k: 'kill', mobs: ['coyote'], n: 8, d: 'Dust Coyotes slain' }], xp: 320, money: 150, done: 'That\'ll keep the henhouse quiet. Here\'s your bounty, deputy.' },
  spikes: { n: 'Spikes for the Line', giver: 'marisol', lvl: 2, req: [], at: { x: 100, z: 140 },
    text: 'The supply train was robbed and the line\'s short of spikes. Plenty were dropped along the rail bed east and west of town. Pick me up six.',
    obj: [{ k: 'pick', item: 'spike', n: 6, d: 'Rail spikes gathered' }], xp: 380, money: 120, gear: 'feet', done: 'Good iron. Those robbers wore red kerchiefs, if the sheriff asks.' },
  kerchiefs: { n: 'Red Kerchiefs', giver: 'sheriff', lvl: 3, req: ['coyotes'], at: { x: -185, z: 50 },
    text: 'The Red Kerchief gang camps in the dry canyon west of town. They robbed Marisol\'s train. Ride out and break them.',
    obj: [{ k: 'kill', mobs: ['bandit'], n: 8, d: 'Red Kerchief Thugs' }, { k: 'kill', mobs: ['gunman'], n: 4, d: 'Red Kerchief Gunmen' }], xp: 800, money: 300, gear: 'hands', done: 'Fine shooting. Their boss is still out there, though.' },
  duggan: { n: 'Wanted: Black Hat Duggan', giver: 'sheriff', lvl: 5, req: ['kerchiefs'], at: { x: -200, z: 58 },
    text: 'Black Hat Duggan runs the Red Kerchiefs from the back of their camp. He\'s tough. Bring friends, or hire some. Bring me his badge.',
    obj: [{ k: 'drop', mobs: ['duggan'], ch: 1, item: 'Duggan\'s Tin Star', n: 1, d: 'Duggan\'s Tin Star' }], xp: 1200, money: 800, gear: 'trinket', gq: 2, done: 'Stole it off a dead marshal, he did. You\'ve earned your own.' },
  miners: { n: 'Missing Miners', giver: 'cora', lvl: 4, req: [], at: { x: 10, z: -140 },
    text: 'My night shift never came home. Folks say they walk the slopes by the mine now, lanterns still lit. If it\'s true, bring back their tags so their families know.',
    obj: [{ k: 'drop', mobs: ['hollowed'], ch: 0.6, item: 'Miner\'s Tag', n: 6, d: 'Miner\'s Tags' }], xp: 900, money: 250, gear: 'head', done: 'Six good men. Something down in the Deep did this. I\'ll find out what.' },
  wailing: { n: 'The Wailing in the Scorch', giver: 'preacher', lvl: 5, req: [], at: { x: 205, z: 0 },
    text: 'East of town lies the Scorch, where the old chapel burned. The dead there scream all night. Lay them to rest with lead or light.',
    obj: [{ k: 'kill', mobs: ['wailer'], n: 8, d: 'Grave Wailers put to rest' }], xp: 1000, money: 300, gear: 'chest', done: 'Quieter already. Bless you, rider.' },
  salts: { n: 'Grave Salts', giver: 'preacher', lvl: 6, req: ['wailing'], at: { x: 190, z: 10 },
    text: 'The dead of the Scorch carry salt in their pockets, an old burial custom. I need it to bless the town\'s doors. Five handfuls should do.',
    obj: [{ k: 'drop', mobs: ['wailer', 'hollowed'], ch: 0.45, item: 'Grave Salt', n: 5, d: 'Grave Salt' }], xp: 1100, money: 300, gear: 'legs', done: 'Salt on every sill. Now, about that mine...' },
  deep: { n: 'Down the Coldvein', giver: 'cora', lvl: 7, req: ['miners'], at: { x: 0, z: -190 },
    text: 'The Coldvein goes down further than any map. My foreman broke into something old down there. Take a posse into the Hollow Deep (the door at the mine) and kill whatever spins webs across my tunnels.',
    obj: [{ k: 'kill', mobs: ['mother'], n: 1, d: 'Mother Spinner slain' }], xp: 1600, money: 900, gear: 'weapon', gq: 2, done: 'A spider the size of a wagon. Lord. And the foreman?' },
  foreman: { n: 'The Pale Foreman', giver: 'preacher', lvl: 8, req: ['deep', 'salts'], at: { x: 0, z: -190 },
    text: 'Cora\'s foreman, Silas Crane, dug up a grave older than the Reach. He wears it now. At the bottom of the Hollow Deep he raises the dead miners. End him.',
    obj: [{ k: 'kill', mobs: ['foreman'], n: 1, d: 'The Pale Foreman slain' }], xp: 2600, money: 2000, gear: null, gq: 3, done: 'The Deep is quiet. Saltlick owes you everything it has, which isn\'t much, but here.' },
};
D.QUEST_ORDER = ['coyotes', 'spikes', 'kerchiefs', 'miners', 'duggan', 'wailing', 'salts', 'deep', 'foreman'];
const Q = {};
Q.canTake = (ch, id) => { const q = D.QUESTS[id]; return q && !ch.qdone[id] && !ch.quests[id] && ch.lvl >= q.lvl - 1 && q.req.every(r => ch.qdone[r]); };
Q.complete = (ch, id) => { const q = D.QUESTS[id], st = ch.quests[id]; return q && st && q.obj.every((o, i) => (st[i] || 0) >= o.n); };
D.Q = Q;

D.PICKS = { spike: { hint: 'Just an old rail spike. Marisol at the station might want these.' } };
function vendorNear(w, p) { for (const e of w.npcsAt(p)) if (e.kind === 'npc' && e.npc && e.npc.vendor && w.same(e, p) && d2(e, p) < 12 * 12) return e; return null; }
function npcNear(w, p, ty) { for (const e of w.npcsAt(p)) if (e.kind === 'npc' && e.ty === ty && w.same(e, p) && d2(e, p) < 12 * 12) return e; return null; }
function progress(w, p, kind, key, chanceRoll) {
  for (const id in p.ch.quests) {
    const q = D.QUESTS[id]; if (!q) continue; const st = p.ch.quests[id];
    q.obj.forEach((o, i) => {
      if (o.k !== kind || (st[i] || 0) >= o.n) return;
      if (kind === 'pick' ? o.item !== key : !o.mobs.includes(key)) return;
      if (kind === 'drop' && chanceRoll() > o.ch) return;
      st[i] = (st[i] || 0) + 1;
      w.ev({ e: 'qp', to: p.id, txt: o.d + ': ' + st[i] + '/' + o.n, q: id });
      if (Q.complete(p.ch, id)) w.msg(p.id, q.n + ' complete. Return to ' + W.NPCS.find(n => n.id === q.giver).n + '.', 'quest');
    });
  }
}
World.killHooks.push(function (w, m, s) {
  if (!m.lootedBy) return;
  for (const id of m.lootedBy) { const p = w.ents.get(id); if (p && !p.bot && p.ch) { progress(w, p, 'kill', m.ty); progress(w, p, 'drop', m.ty, w.rand); } }
});

// ---------------- the world's extra things: ground pickups and doors ----------------
const RESPAWN_PICK = 25;
World.initHooks.push(function (w) {
  const r = D.rng(4242);
  for (const pk of W.PICKUPS) for (let i = 0; i < pk[4]; i++) {
    const zr = pk[6] ? 2 * pk[3] : 5;
    let x, z, k = 0; do { x = pk[1] + (r() - 0.5) * 2 * pk[3]; z = pk[2] + (r() - 0.5) * zr; } while (W.blocked(x, z, 1, pk[5]) && ++k < 20);
    w.add({ kind: 'obj', ty: pk[0], name: pk[6] || 'Rail Spike', map: pk[5] || 'zone', inst: 0, x, z, lvl: 1, hp: 1, mhp: 1, on: true, auras: [], cds: {} });
  }
  for (const k in D.DUNGEONS) { const d = D.DUNGEONS[k]; const o = w.add({ kind: 'obj', ty: 'door', dun: k, name: d.n, title: d.raid ? 'Raid entrance (' + d.raid + ' riders, level ' + d.lo + ')' : 'Dungeon entrance (posse of 4, levels ' + d.lo + ' to ' + d.hi + ')', map: d.zone, inst: 0, x: d.door.x, z: d.door.z + 3, lvl: d.hi, hp: 1, mhp: 1, on: true }); if (k === 'deep') w.door = o; }
  w.lfgQ = []; w.later = [];
});
World.tickHooks.push(function (w, dt) {
  for (const e of w.ents.values()) if (e.kind === 'obj' && !e.on && e.offAt && w.t - e.offAt > RESPAWN_PICK) e.on = true;
  // delayed boss effects
  if (w.later.length) { const now = w.t; const due = w.later.filter(l => l.at <= now); if (due.length) { w.later = w.later.filter(l => l.at > now); for (const l of due) l.fn(); } }
  // find group
  w.lfgT = (w.lfgT || 0) - dt;
  if (w.lfgT <= 0) { w.lfgT = 1; matchLfg(w); }
  // empty dungeon instances close after a minute
  w.instT = (w.instT || 0) - dt;
  if (w.instT <= 0) {
    w.instT = 5;
    for (const [id, inst] of w.insts) {
      const real = [...w.ents.values()].some(e => e.kind === 'player' && !e.bot && e.inst === id);
      if (real) inst.empty = 0; else if ((inst.empty = (inst.empty || 0) + 5) > 60) closeInst(w, id);
    }
  }
});

// ---------------- posses (parties) ----------------
const ROLE = new Proxy({}, { get: (o, k) => D.CLASSES[k] && D.CLASSES[k].role });
function makeParty(w, lead) { const id = w.pseq++; const p = { id, lead: lead.id, members: [lead.id] }; w.parties.set(id, p); lead.party = id; return p; }
// 0.63 (Mr. Pena): a posse is up to six riders, and a dungeon takes four to six
D.POSSE_MAX = 6; D.DUNGEON_MIN = 4;
// 0.68 raids: a posse made into a raid takes up to forty (shared/raids.js)
D.RAID_MAX = 40; D.partyCap = (p) => p && p.raid ? (p.raidCap || D.RAID_MAX) : D.POSSE_MAX;
function joinParty(w, p, e) { if (p.members.length >= D.partyCap(p) || p.members.includes(e.id)) return false; p.members.push(e.id); e.party = p.id; return true; }
function leaveParty(w, e, quiet) {
  const p = w.partyOf(e); if (!p) return;
  p.members = p.members.filter(i => i !== e.id); e.party = 0;
  if (e.inst && !quiet && !e.bot) toZone(w, e);
  if (!e.bot) for (const i of p.members) { const m = w.ents.get(i); if (m && !m.bot) w.msg(i, e.name + ' left the posse.', 'party'); }
  const real = p.members.map(i => w.ents.get(i)).filter(m => m && !m.bot);
  if (!real.length) { for (const i of p.members) { const b = w.ents.get(i); if (b) w.remove(b); } w.parties.delete(p.id); return; }
  if (p.lead === e.id) { p.lead = real[0].id; for (const i of p.members) { const b = w.ents.get(i); if (b && b.bot) b.lead = p.lead; } }
}
function hireBot(w, p, cls) {
  const lead = w.ents.get(p.lead); const ch = w.newChar(cls, D.BOTNAMES[Math.floor(w.rand() * D.BOTNAMES.length)]); if (lead.ch && lead.ch.side) ch.side = lead.ch.side;
  ch.lvl = Math.max(lead.ch.lvl, 1);
  for (const s of D.SLOTS) ch.eq[s] = D.makeItem(w.rand, ch.lvl, 1, s, cls);
  ch.bags.push({ k: 'con', id: 'snakeoil', n: 'Snake Oil', c: 5, v: 10 });
  const b = w.addPlayer(ch, { bot: true, ai: 'party', spot: lead });
  b.map = lead.map; b.inst = lead.inst; b.x = lead.x + (w.rand() - 0.5) * 3; b.z = lead.z + (w.rand() - 0.5) * 3; b.y = W.heightAt(b.map, b.x, b.z);
  b.lead = p.lead; joinParty(w, p, b);
  return b;
}
function fillBots(w, p) {
  const have = p.members.map(i => w.ents.get(i)).filter(Boolean).map(m => ROLE[m.cls]);
  const want = ['tank', 'healer', 'dps', 'dps'];
  for (const r of have) { const i = want.indexOf(r); if (i >= 0) want.splice(i, 1); else want.pop(); }
  // 0.59: hired guns ride for the leader's side, so a Union posse gets a Mad Scientist and a Confederate one a Lamplighter
  const L = w.ents.get(p.lead), side = (L && L.ch && L.ch.side) || (w.rand() < 0.5 ? 'union' : 'confed');
  const dps = D.CLASS_LIST.filter(k => D.CLASSES[k].role === 'dps' && (!D.sideOk || D.sideOk(k, side)));
  const cls = (r) => r === 'tank' ? 'warden' : r === 'healer' ? (side === 'union' ? 'madsci' : 'lamplighter') : dps[Math.floor(w.rand() * dps.length)];
  for (const r of want) if (p.members.length < D.DUNGEON_MIN) hireBot(w, p, cls(r));
}
// 0.63 one more hired gun, past the four a dungeon needs, up to six
function addBot(w, p) { const L = w.ents.get(p.lead), side = (L && L.ch && L.ch.side) || 'union'; const dps = D.CLASS_LIST.filter(k => D.CLASSES[k].role === 'dps' && (!D.sideOk || D.sideOk(k, side))); return p.members.length < D.POSSE_MAX ? hireBot(w, p, dps[Math.floor(w.rand() * dps.length)]) : null; }

// ---------------- find group ----------------
function matchLfg(w) {
  w.lfgQ = w.lfgQ.filter(q => { const e = w.ents.get(q.id); return e && e.lfg && !e.party && !e.inst && !e.bg; });
  if (!w.lfgQ.length) return;
  const wait = w.online ? 20 : 0;
  const sideK = (q) => { const e = w.ents.get(q.id); return (e && e.ch && e.ch.side) || ''; };   // 0.59: a posse is one side
  for (const key of Object.keys(D.DUNGEONS)) for (const sd of ['union', 'confed', '']) {
    for (const hq of [0, 1]) {   // 0.63 Heroic riders queue apart
    const line = w.lfgQ.filter(q => q.d === key && sideK(q) === sd && !!q.h === !!hq); if (!line.length) continue;
    // take up to 6 waiting riders (0.63), a tank and a healer first, then up to four damage dealers
    const pick = [], roles = {};
    for (const q of line) { const e = w.ents.get(q.id), r = ROLE[e.cls]; if (pick.length < D.POSSE_MAX && (!roles[r] || (r === 'dps' && roles[r] < 4))) { pick.push(e); roles[r] = (roles[r] || 0) + 1; } }
    const oldest = Math.min(...line.map(q => q.t));
    if (pick.length < D.DUNGEON_MIN && w.t - oldest < wait) continue;
    const p = makeParty(w, pick[0]); p.finder = true;
    for (const e of pick.slice(1)) joinParty(w, p, e);
    const dn = D.DUNGEONS[key].n;
    for (const e of pick) { e.lfg = false; e.lfgD = null; e.ret = { map: e.map, x: e.x, z: e.z }; w.msg(e.id, pick.length > 1 ? 'Posse found! Heading into ' + dn + '.' : 'No riders free, so hired guns ride with you into ' + dn + '.', 'quest'); }
    w.lfgQ = w.lfgQ.filter(q => !pick.some(e => e.id === q.id));
    fillBots(w, p);
    const inst = enterDungeon(w, p, key, hq); if (inst) inst.finder = true;
    }
  }
}

// ---------------- dungeons ----------------
// every dungeon: its own map of rooms, a door out in a zone, a lift back out, its spawns and the boss whose death clears it
D.DUNGEONS = {
  deep: { n: 'The Hollow Deep', map: 'deep', zone: 'zone', door: W.MINE_DOOR, start: W.DEEP_START, exit: W.DEEP_EXIT, exitName: 'Mine Lift', exitTitle: 'Back to the surface', spawns: W.DEEP_SPAWNS, min: 6, lo: 8, hi: 10, last: 'foreman',
    blurb: 'A haunted silver mine under the Coldvein. Two bosses: the Mother Spinner and the Pale Foreman.' },
};
function dunOf(w, e) { const inst = e.inst && w.insts.get(e.inst); return D.DUNGEONS[(inst && inst.dun) || (e.map === 'deep' ? 'deep' : '')] || null; }
function enterDungeon(w, p, key, heroic) {
  let inst = p.inst && w.insts.get(p.inst);
  if (inst && inst.dun !== key) return; // the posse is already in another dungeon
  const d = D.DUNGEONS[key];
  if (!inst) {
    const id = w.iseq++; inst = { id, party: p.id, mobs: [], dun: key, map: d.map, start: d.start, heroic: !!(heroic && D.heroicOk && D.heroicOk(w, p, key)) }; w.insts.set(id, inst); p.inst = id;
    const r = D.rng(id * 991 + 7);
    for (const s of d.spawns) { if (s[3] != null && r() >= s[3]) continue; inst.mobs.push(w.spawnMob(s[0], d.map, id, s[1], s[2], r).id); }   // a fourth number is a chance (0.56: rare elites)
    w.add({ kind: 'obj', ty: 'exit', name: d.exitName, title: d.exitTitle, map: d.map, inst: id, x: d.exit.x, z: d.exit.z, lvl: 1, hp: 1, mhp: 1, on: true });
  }
  for (const i of p.members) {
    const e = w.ents.get(i); if (!e) continue;
    if (e.dead) { e.dead = false; e.hp = e.mhp * 0.5; }
    e.ride = null; for (const a of e.auras) if (a.kind === 'mount') a.t = 0;
    e.map = d.map; e.inst = inst.id; e.x = d.start.x + (w.rand() - 0.5) * 4; e.z = d.start.z + (w.rand() - 0.5) * 3; e.y = W.heightAt(d.map, e.x, e.z); e.tp++; e.ry = Math.PI; e.target = 0; e.autoOn = false;
  }
  return inst;
}
function enterDeep(w, p) { return enterDungeon(w, p, 'deep'); }
function toZone(w, e) {
  const d = dunOf(w, e) || D.DUNGEONS.deep, back = e.ret; e.ret = null;
  if (back && W.HEIGHT[back.map]) { e.map = back.map; e.x = back.x; e.z = back.z; }
  else { e.map = d.zone; e.x = d.door.x + (w.rand() - 0.5) * 4; e.z = d.door.z + 8; }
  e.inst = 0; e.y = W.heightAt(e.map, e.x, e.z); e.tp++; e.target = 0; e.autoOn = false;
  if (e.dead) { e.dead = false; e.hp = e.mhp * 0.5; }
}
function closeInst(w, id) {
  for (const e of [...w.ents.values()]) if (e.inst === id) { if (e.kind === 'player') toZone(w, e); else w.remove(e); }
  w.insts.delete(id);
  for (const p of w.parties.values()) if (p.inst === id) p.inst = 0;
}

// ---------------- bosses ----------------
function partyIn(w, boss, r) { return w.near(boss, r || 60, o => o.kind === 'player' && !o.dead); }
function later(w, sec, fn) { w.later.push({ at: w.t + sec, fn }); }
World.bossHooks.push(function (w, e, tgt, dt) {
  if (!e.def.boss) return false;
  e.bt = (e.bt || 0) + dt;
  const hpF = e.hp / e.mhp;
  if (!e.enrage && hpF < (e.ty === 'mother' ? 0.3 : 0.2)) { e.enrage = true; w.ev({ e: 'msg', txt: e.name + ' becomes enraged!', k: 'err', map: e.map, inst: e.inst }); }
  if (e.ty === 'mother') {
    if ((e.brood = (e.brood || 8) - dt) <= 0) { // call the brood
      e.brood = 15;
      w.ev({ e: 'say', s: e.id, n: e.name, txt: '*The walls skitter as the brood answers her call.*', map: e.map, inst: e.inst, x: e.x, z: e.z });
      const pl = partyIn(w, e);
      for (let i = 0; i < 4; i++) {
        const a = i * 1.57 + w.rand(), m = w.spawnMob('spiderling', e.map, e.inst, e.x + Math.cos(a) * 9, e.z + Math.sin(a) * 9);
        if (!W.inDeep(m.x, m.z, 0.5)) { m.x = e.x; m.z = e.z; m.y = W.heightAt(m.map, m.x, m.z); }
        const t = pl[i % Math.max(1, pl.length)]; if (t) { m.threat.set(t.id, 5); m.inCombat = true; m.tag = e.tag; }
      }
    }
    if ((e.webT = (e.webT || 5) - dt) <= 0) { // web a rider who is not her target
      e.webT = 10;
      const pl = partyIn(w, e, 40).filter(o => o.id !== tgt.id); const v = pl[Math.floor(w.rand() * pl.length)];
      if (v) { v.auras = v.auras.filter(a => a.id !== 'web'); v.auras.push({ id: 'web', name: 'Webbed', kind: 'stun', t: 4, dur: 4, src: e.id }); if (v.cast) w.interruptCast(v); w.msg(v.id, 'You are wrapped in web!', 'err'); w.ev({ e: 'fire', s: e.id, t: v.id, ab: 'shoot', map: e.map, inst: e.inst, x: e.x, z: e.z }); }
    }
  } else if (e.ty === 'foreman') {
    if ((e.caveT = (e.caveT || 6) - dt) <= 0) { // cave-in under a rider
      e.caveT = e.enrage ? 6 : 9;
      const pl = partyIn(w, e, 45); const v = pl[Math.floor(w.rand() * pl.length)];
      if (v) {
        const x = v.x, z = v.z, r = 6, map = e.map, inst = e.inst;
        w.ev({ e: 'tg', x, z, r, dur: 2.2, map, inst });
        w.ev({ e: 'say', s: e.id, n: e.name, txt: 'The mountain remembers you.', map, inst, x: e.x, z: e.z });
        later(w, 2.2, () => {
          if (!w.ents.has(e.id) || e.dead) return;
          w.ev({ e: 'boom', x, y: W.heightAt(map, x, z), z, r, map, inst });
          for (const o of w.ents.values()) if (o.kind === 'player' && !o.dead && o.map === map && o.inst === inst && Math.hypot(o.x - x, o.z - z) < r) w.damage(e, o, o.mhp * 0.45, 'phys', 'cavein');
        });
      }
    }
    if ((e.dreadT = (e.dreadT || 14) - dt) <= 0) { // dread on everyone nearby
      e.dreadT = 18;
      for (const o of partyIn(w, e, 30)) { o.auras = o.auras.filter(a => a.id !== 'dread'); o.auras.push({ id: 'dread', name: 'Dread', kind: 'dot', t: 10, dur: 10, v: 4 + e.lvl, every: 2, next: 2, ab: 'dread', src: e.id, school: 'shadow' }); }
      w.ev({ e: 'say', s: e.id, n: e.name, txt: 'Dig. Dig. DIG.', map: e.map, inst: e.inst, x: e.x, z: e.z });
    }
    if (!e.raised && hpF < 0.5) { // raise two thralls
      e.raised = true;
      for (let i = 0; i < 2; i++) { const m = w.spawnMob('thrall', e.map, e.inst, e.x + (i ? 6 : -6), e.z + 4); const pl = partyIn(w, e); const t = pl[Math.floor(w.rand() * pl.length)]; if (t) { m.threat.set(t.id, 5); m.inCombat = true; m.tag = e.tag; } }
      w.ev({ e: 'say', s: e.id, n: e.name, txt: 'Up, boys. Shift\'s not over.', map: e.map, inst: e.inst, x: e.x, z: e.z });
    }
  }
  return false; // default melee still runs
});
World.killHooks.push(function (w, m) {
  if (m.ty === 'mother') w.ev({ e: 'msg', txt: 'The Mother Spinner is dead. The lower tunnels open.', k: 'quest', map: m.map, inst: m.inst });
  if (m.ty === 'foreman') { w.ev({ e: 'msg', txt: 'The Pale Foreman falls. The Hollow Deep goes quiet.', k: 'quest', map: m.map, inst: m.inst }); for (const e of w.ents.values()) if (e.inst === m.inst && e.kind === 'mob' && e.ty === 'spiderling') e.hp = 0; }
});
// the Dungeon Finder pays a bonus to every rider in a finder posse when the dungeon's last boss falls
World.killHooks.push(function (w, m) {
  const inst = m.inst && w.insts.get(m.inst); if (!inst || !inst.dun) return;
  const d = D.DUNGEONS[inst.dun]; if (!d || m.ty !== d.last || inst.cleared) return;
  inst.cleared = true;
  if (!inst.finder) return;
  for (const e of w.ents.values()) if (e.kind === 'player' && !e.bot && e.inst === m.inst) {
    const money = d.hi * 60, xp = Math.round((D.XPNEXT[e.ch.lvl] || 0) * 0.15);
    if (xp) w.giveXp(e, xp); e.ch.money += money;
    w.ev({ e: 'loot', to: e.id, txt: 'Dungeon Finder bonus: ' + D.money(money) + (xp ? ' and ' + xp + ' XP' : '') + '.', q: -1 });
  }
});
// a dot aura ticks in the sim only if the sim knows it; make sure the boss's 'dread' and 'web' work with the default aura code
World.leaveHooks = World.leaveHooks || [];
World.leaveHooks.push(function (w, e) { if (w.lfgQ) w.lfgQ = w.lfgQ.filter(q => q.id !== e.id); leaveParty(w, e, true); });

// ---------------- commands ----------------
World.commands = World.commands || {};
const CMD = World.commands;
CMD.talk = function (w, p, m) {
  const t = w.ents.get(m.id); if (!t || !w.same(t, p) || d2(t, p) > 10 * 10 || p.dead) return;
  if (t.kind === 'npc') { w.ev({ e: 'dlg', to: p.id, id: t.id, ty: t.ty }); return; }
  if (t.kind !== 'obj') return;
  if (own(D.PICKS, t.ty)) {
    if (!t.on) return;
    const need = Object.keys(p.ch.quests).some(id => D.QUESTS[id].obj.some((o, i) => o.k === 'pick' && o.item === t.ty && (p.ch.quests[id][i] || 0) < o.n));
    if (!need) return w.msg(p.id, D.PICKS[t.ty].hint, 'err');
    t.on = false; t.offAt = w.t; progress(w, p, 'pick', t.ty);
  } else if (t.ty === 'door') {
    const party = w.partyOf(p);
    const key = t.dun || 'deep';
    if (!party) return w.ev({ e: 'dlg', to: p.id, id: t.id, ty: 'door', dun: key });
    if (party.lead !== p.id && !party.inst) return w.msg(p.id, 'Your posse leader opens the way in.', 'err');
    if (party.inst) { const pi = w.insts.get(party.inst); if (pi && pi.dun !== key) return w.msg(p.id, 'Your posse is inside ' + D.DUNGEONS[pi.dun].n + '. Finish there first.', 'err'); }
    if (!party.inst && m.go == null && party.lead === p.id && D.heroicOk && D.heroicOk(w, party, key)) return w.ev({ e: 'dlg', to: p.id, id: t.id, ty: 'door', dun: key, hero: 1 });   // 0.63 normal or Heroic?
    if (!party.inst && party.members.length < D.DUNGEON_MIN && !(D.DUNGEONS[key] && D.DUNGEONS[key].raid)) return w.msg(p.id, 'A dungeon takes a posse of ' + D.DUNGEON_MIN + ' to ' + D.POSSE_MAX + '. Hire guns or find riders to fill it.', 'err');
    enterDungeon(w, party, key, m.heroic);
  } else if (t.ty === 'exit') toZone(w, p);
};
CMD.accept = function (w, p, m) {
  const q = D.QUESTS[m.q]; if (!own(D.QUESTS, m.q) || !npcNear(w, p, q.giver)) return;
  if (!Q.canTake(p.ch, m.q)) return w.msg(p.id, 'You can\'t take that yet.', 'err');
  if (Object.keys(p.ch.quests).length >= 10) return w.msg(p.id, 'Your quest log is full.', 'err');
  p.ch.quests[m.q] = q.obj.map(() => 0); w.msg(p.id, 'Quest accepted: ' + q.n, 'quest');
};
CMD.abandon = function (w, p, m) { if (own(p.ch.quests, m.q)) { delete p.ch.quests[m.q]; w.msg(p.id, 'Quest abandoned: ' + D.QUESTS[m.q].n, 'sys'); } };
CMD.turnin = function (w, p, m) {
  const q = D.QUESTS[m.q]; if (!own(D.QUESTS, m.q) || !npcNear(w, p, q.giver) || !Q.complete(p.ch, m.q)) return;
  if (q.gear !== undefined && p.ch.bags.length >= w.cap(p)) return w.msg(p.id, 'Make room in your bags first.', 'err');
  delete p.ch.quests[m.q]; p.ch.qdone[m.q] = 1;
  w.giveXp(p, q.xp); p.ch.money += q.money; w.ev({ e: 'loot', to: p.id, txt: 'You receive ' + D.money(q.money) + '.', q: -1 });
  if (q.gear !== undefined) { const it = D.makeItem(w.rand, Math.max(q.lvl + 1, p.ch.lvl), q.gq || 1, q.gear || null, p.cls, null, { bind: 'bop' }); w.give(p, Object.assign({ k: 'gear' }, it)); }
  w.ev({ e: 'qdone', to: p.id, q: m.q });
};
CMD.buy = function (w, p, m) {
  const c = D.CONSUMABLES[m.it]; if (!own(D.CONSUMABLES, m.it) || !vendorNear(w, p)) return;
  const n = m.n === 5 ? 5 : 1;
  if (p.ch.money < c.price * n) return w.msg(p.id, 'You can\'t afford that.', 'err');
  if (!w.give(p, { k: 'con', id: m.it, n: c.n, c: n, v: Math.round(c.price / 5) }, true)) return w.msg(p.id, 'Your bags are full.', 'err');
  p.ch.money -= c.price * n; w.ev({ e: 'loot', to: p.id, txt: 'You buy ' + (n > 1 ? n + ' ' : '') + c.n + '.', q: -1 });
};
CMD.sell = function (w, p, m) {
  if (!Number.isInteger(m.i) || m.i < 0 || m.i >= p.ch.bags.length || !vendorNear(w, p)) return;
  const it = p.ch.bags[m.i]; const v = (it.v || 1) * (it.c || 1);
  p.ch.bags.splice(m.i, 1); p.ch.money += v; w.ev({ e: 'loot', to: p.id, txt: 'Sold ' + it.n + ' for ' + D.money(v) + '.', q: -1 });
};
CMD.sellJunk = function (w, p) {
  if (!vendorNear(w, p)) return; let v = 0;
  p.ch.bags = p.ch.bags.filter(it => { if (D.isJunk ? D.isJunk(it, p.ch) : (it.k === 'junk' || (it.k === 'gear' && it.q === 0))) { v += (it.v || 1) * (it.c || 1); return false; } return true; });
  if (v) { p.ch.money += v; w.ev({ e: 'loot', to: p.id, txt: 'Sold junk for ' + D.money(v) + '.', q: -1 }); }
};
CMD.hire = function (w, p) { // fill your posse with hired guns
  let party = w.partyOf(p); if (!party) party = makeParty(w, p);
  if (party.lead !== p.id) return w.msg(p.id, 'Only the posse leader can hire.', 'err');
  if (party.members.length >= D.POSSE_MAX) return w.msg(p.id, 'Your posse is full (' + D.POSSE_MAX + ' riders).', 'err');
  if (party.members.length >= D.DUNGEON_MIN) { const b = addBot(w, party); if (b) w.msg(p.id, b.name + ' rides with you too. A posse takes up to ' + D.POSSE_MAX + '.', 'party'); return; }
  fillBots(w, party); w.msg(p.id, 'Hired guns join your posse. They follow you, fight what you fight, and heal or tank as needed. Hire again for a fifth and sixth gun.', 'party');
};
CMD.dismiss = function (w, p) { const party = w.partyOf(p); if (!party || party.lead !== p.id) return; for (const i of [...party.members]) { const b = w.ents.get(i); if (b && b.bot) leaveParty(w, b, true); } };
CMD.leaveGroup = function (w, p) { if (p.lfg) { p.lfg = false; w.msg(p.id, 'You left the Find Group line.', 'party'); } leaveParty(w, p); };
CMD.lfg = function (w, p, m) {
  if (p.lfg) { p.lfg = false; p.lfgD = null; w.lfgQ = w.lfgQ.filter(q => q.id !== p.id); return w.msg(p.id, 'You left the Find Group line.', 'party'); }
  const key = m && typeof m.d === 'string' && own(D.DUNGEONS, m.d) ? m.d : 'deep', d = D.DUNGEONS[key];
  if (p.party) return w.msg(p.id, 'Leave your posse first, or take your posse to the dungeon door.', 'err');
  if (p.inst || p.bg || p.duel || p.dead) return w.msg(p.id, 'You can\'t look for a posse right now.', 'err');
  if (p.ch.lvl < d.min) return w.msg(p.id, d.n + ' is for level ' + d.min + ' and up. It\'s built for level ' + d.lo + ' to ' + d.hi + '.', 'err');
  const hq = !!(m && m.heroic) && D.heroicLvl && p.ch.lvl >= D.heroicLvl(key);
  if (m && m.heroic && !hq) return w.msg(p.id, 'Heroic ' + d.n + ' is for level ' + D.heroicLvl(key) + ' and up.', 'err');
  p.lfg = true; p.lfgD = key; p.lfgH = hq; w.lfgQ.push({ id: p.id, t: w.t, d: key, h: hq ? 1 : 0 }); w.msg(p.id, (w.online ? 'Looking for a posse for ' + d.n + '. If no riders answer in 20 seconds, hired guns fill the gaps.' : 'Rounding up hired guns for ' + d.n + '...'), 'party');
};
CMD.invite = function (w, p, m) { // online: invite another rider by name
  if (typeof m.n !== 'string') return; const n = m.n.trim().toLowerCase().slice(0, 16);
  const t = [...w.ents.values()].find(e => e.kind === 'player' && !e.bot && e.name.toLowerCase() === n && e !== p);
  if (!t) return w.msg(p.id, 'No rider by that name is riding right now.', 'err');
  if (t.party) return w.msg(p.id, t.name + ' already rides with a posse.', 'err');
  let party = w.partyOf(p); if (!party) party = makeParty(w, p);
  if (party.lead !== p.id) return w.msg(p.id, 'Only the posse leader can invite.', 'err');
  t.invite = { party: party.id, from: p.name, t: w.t };
  w.ev({ e: 'invite', to: t.id, from: p.name });
  w.msg(p.id, 'Invited ' + t.name + '.', 'party');
};
CMD.join = function (w, p) {
  const inv = p.invite; p.invite = null; if (!inv || w.t - inv.t > 60) return;
  const party = w.parties.get(inv.party); if (!party || p.party) return;
  // drop a bot to make room
  if (party.members.length >= D.partyCap(party)) { const b = party.members.map(i => w.ents.get(i)).find(m => m && m.bot); if (b) leaveParty(w, b, true); }
  if (!joinParty(w, party, p)) return w.msg(p.id, 'That posse is full.', 'err');
  for (const i of party.members) w.msg(i, p.name + ' joins the posse.', 'party');
};
CMD.promote = function () { };

const C = { Q, enterDeep, enterDungeon, toZone, dunOf, makeParty, fillBots, addBot, hireBot, joinParty, leaveParty, partyIn, later };
if (typeof module !== 'undefined' && module.exports) module.exports = C; else root.WWC = C;
})(typeof self !== 'undefined' ? self : this);
