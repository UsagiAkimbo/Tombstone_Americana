// TOMBSTONE: AMERICANA - 0.68: raids, the WoW way. A posse leader can make the posse a raid of up to forty riders (and
// back again at six or fewer); hired guns fill a raid to ten, twenty or forty with tanks, healers and guns in raid
// proportions; a raid's door takes only a raid, of no more riders than the raid is built for, and a five-rider dungeon
// takes no raid bigger than a posse. The page gets a raid flag for the compact raid frames. Raid bosses drop more pieces
// (their own NAMED entries say how many), and a rider may loot each raid boss once a week, as in WoW.
'use strict';
(function (root) {
const isNode = typeof module !== 'undefined' && module.exports;
const S = isNode ? require('./sim.js') : root.WWS;
const D = S.D, W = S.W, World = S.World;
const C = isNode ? require('./content.js') : root.WWC;
const CMD = World.commands;
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };
D.RAID_SIZES = [10, 20, 40];
// raid make-up for n riders: a tank for every eight (two at least), a healer for every four, the rest guns
D.raidRoles = (n) => { const tank = Math.max(2, Math.round(n / 8)), healer = Math.max(2, Math.round(n / 4)); return { tank, healer, dps: Math.max(0, n - tank - healer) }; };
const ROLE = (cls) => D.CLASSES[cls] && D.CLASSES[cls].role;

CMD.raid = function (w, p, m) {
  let party = w.partyOf(p); if (!party) party = C.makeParty(w, p);
  if (party.lead !== p.id) return w.msg(p.id, 'Only the posse leader can make a raid.', 'err');
  if (party.inst) return w.msg(p.id, 'Not while your posse is inside.', 'err');
  const off = m && m.on === 0;
  if (party.raid && (off || !(m && m.on))) {
    if (party.members.length > D.POSSE_MAX) return w.msg(p.id, 'A posse takes six riders. Let some go before you turn the raid back into a posse.', 'err');
    party.raid = 0; party.raidFor = 0;
    for (const i of party.members) w.msg(i, 'The raid is a posse again.', 'party');
    return;
  }
  if (off) return;
  party.raid = 1; party.raidCap = D.RAID_MAX;
  if (m && D.RAID_SIZES.includes(m.n)) party.raidFor = m.n;
  for (const i of party.members) w.msg(i, 'The posse is now a raid of up to ' + D.RAID_MAX + ' riders. Hire guns to fill it, or invite riders.', 'party');
};
// fill a raid with hired guns to a size: what is missing of each role, by the leader's side
function raidHire(w, p, party, n) {
  const L = w.ents.get(party.lead), side = (L && L.ch && L.ch.side) || 'union';
  const target = Math.min(D.RAID_MAX, D.RAID_SIZES.includes(n) ? n : (party.raidFor || D.RAID_SIZES.find(s => s > party.members.length) || D.RAID_MAX));
  const want = D.raidRoles(target), have = { tank: 0, healer: 0, dps: 0 };
  for (const i of party.members) { const e = w.ents.get(i); if (e) have[ROLE(e.cls)] = (have[ROLE(e.cls)] || 0) + 1; }
  const dps = D.CLASS_LIST.filter(k => ROLE(k) === 'dps' && D.sideOk(k, side));
  const heal = side === 'union' ? ['madsci', 'madsci', 'lamplighter'].filter(k => D.sideOk(k, side)) : ['lamplighter'];
  let hired = 0, k = 0;
  const hire = (cls) => { if (party.members.length >= target || party.members.length >= D.partyCap(party)) return false; if (C.hireBot(w, party, cls)) { hired++; return true; } return false; };
  for (let i = have.tank; i < want.tank; i++) if (!hire('warden')) break;
  for (let i = have.healer; i < want.healer; i++) if (!hire(heal[k++ % heal.length])) break;
  while (party.members.length < target) if (!hire(dps[k++ % dps.length])) break;
  party.raidFor = target;
  return hired;
}
const baseHire = CMD.hire;
CMD.hire = function (w, p, m) {
  const party = w.partyOf(p);
  if (!party || !party.raid) return baseHire(w, p, m);
  if (party.lead !== p.id) return w.msg(p.id, 'Only the raid leader can hire.', 'err');
  const n = raidHire(w, p, party, m && m.n);
  if (!n) return w.msg(p.id, 'Your raid is full for its size (' + party.members.length + ' riders).', 'err');
  w.msg(p.id, n + ' hired guns join the raid: ' + party.members.length + ' riders now. They follow you, fight what you fight, and tank or heal as the raid needs.', 'party');
};
// doors: a raid's door takes a raid; a posse's door takes no more than a posse
const baseTalk = CMD.talk;
CMD.talk = function (w, p, m) {
  const t = m && w.ents.get(m.id);
  if (t && t.kind === 'obj' && t.ty === 'door' && w.same(t, p) && d2(t, p) <= 100 && !p.dead) {
    const d = D.DUNGEONS[t.dun || 'deep'], party = w.partyOf(p);
    if (d && party && !party.inst) {
      if (d.raid && !party.raid) return w.msg(p.id, d.n + ' is a raid for up to ' + d.raid + ' riders. Make your posse a raid first (Posse window, P).', 'err');
      if (d.raid && party.members.length > d.raid) return w.msg(p.id, d.n + ' takes at most ' + d.raid + ' riders. Your raid has ' + party.members.length + '.', 'err');
      if (!d.raid && party.raid && party.members.length > D.POSSE_MAX) return w.msg(p.id, d.n + ' is for a posse of up to ' + D.POSSE_MAX + '. A raid that size can\'t go in.', 'err');
    }
  }
  return baseTalk(w, p, m);
};
// the page learns the posse is a raid
World.meHooks = World.meHooks || [];
World.meHooks.push(function (w, p, me) { const party = w.partyOf(p); if (me.party && party && party.raid) { me.party.r = 1; me.party.rf = party.raidFor || 0; } });
// a weekly raid lock: each raid boss loots once a week for each rider (WoW's lockout); the week turns on Tuesday
D.raidWeek = (ms) => Math.floor(((ms == null ? Date.now() : ms) / 86400000 + 2) / 7);   // day 0 was a Thursday, so +2 makes the week turn on Tuesday
D.raidLocked = (ch, boss) => !!(ch && ch.rlock && ch.rlock[boss] === D.raidWeek());
D.RAID_BOSSES = D.RAID_BOSSES || {};
World.lootHooks = World.lootHooks || [];
World.lootHooks.unshift(function (w, m, L, rr, real) {
  if (!D.RAID_BOSSES[m.ty]) return;
  const wk = D.raidWeek(), keep = real.filter(e => !(e.ch && e.ch.rlock && e.ch.rlock[m.ty] === wk));
  for (const e of real) if (!keep.includes(e)) w.msg(e.id, 'You looted ' + m.def.n + ' already this week. Your raid lock lifts on Tuesday.', 'sys');
  for (const e of keep) { e.ch.rlock = e.ch.rlock || {}; e.ch.rlock[m.ty] = wk; }
  if (!keep.length) { L.locked = 1; return; }
  real.splice(0, real.length, ...keep);
});
World.lootHooks.push(function (w, m, L) { if (L.locked) { L.items = []; L.money = 0; } });
})(typeof self !== 'undefined' ? self : this);
