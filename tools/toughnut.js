// 0.67 the Toughnut Deep, Black Noon Rising chapter one's story dungeon (node): the rooms joined end to end with every
// creature inside them, five bosses with named epic loot, a posse of five entering, every boss fight running without
// error, boss kills crediting the three dungeon quests and the deeds, the way back up, and the world running.
const base = process.argv[2];
const S = require(base + '/shared/sim.js');
const fs = require('fs');
const files = fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z0-9-]+)/)[1]);
for (const f of files) require(base + '/shared/' + f + '.js');
const C = require(base + '/shared/content.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const w = new World(); const CMD = World.commands;
const npc = (ty) => [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === ty);
const goTo = (p, e, dz) => { p.map = e.map; p.inst = 0; p.x = e.x; p.z = e.z + (dz || 2); p.combat = 0; };
const M = 'tombstone', DG = 'toughnut';
const d0 = D.DUNGEONS[DG];
ok(d0 && d0.zone === M && d0.lo === 27 && d0.hi === 30 && /chapter one/.test(d0.story), 'the Toughnut Deep is a level 27 to 30 dungeon under Tombstone, Black Noon Rising chapter one');
ok(!W.blocked(W.TB_DOOR.x, W.TB_DOOR.z - 3, 0.6, M) && !W.deepAt(M, W.TB_DOOR.x, W.TB_DOOR.z - 3), 'the lower adit can be walked up to');
ok(D.TN_QUESTS.every(id => D.QUESTS[id] && D.QUESTS[id].obj.every(o => !o.mobs || o.mobs.every(m => D.MOBS[m])) && npc(D.QUESTS[id].giver)), 'three dungeon quests, every giver and creature exists');
// the rooms
const rooms = W.ROOMS[DG];
const S0 = 2, seen = new Set(), key = (x, z) => x + ',' + z;
{ const st = [[W.TN_START.x, W.TN_START.z]]; seen.add(key(st[0][0], st[0][1]));
  while (st.length) { const [x, z] = st.pop(); for (const [dx, dz] of [[S0, 0], [-S0, 0], [0, S0], [0, -S0]]) { const nx = x + dx, nz = z + dz, k = key(nx, nz); if (!seen.has(k) && W.inRooms(DG, nx, nz, 0.8)) { seen.add(k); st.push([nx, nz]); } } } }
const reach = (x, z) => { for (let dx = -4; dx <= 4; dx += S0) for (let dz = -4; dz <= 4; dz += S0) if (seen.has(key(Math.round(x / S0) * S0 + dx, Math.round(z / S0) * S0 + dz))) return true; return false; };
const outside = W.TN_SPAWNS.filter(s => !W.inRooms(DG, s[1], s[2], 0.4)).map(s => s[0] + '@' + s[1] + ',' + s[2]);
ok(!outside.length, 'every creature in the Toughnut Deep starts inside a room ' + outside.join(' '));
const unreached = W.TN_SPAWNS.filter(s => !reach(s[1], s[2])).map(s => s[0] + '@' + s[1] + ',' + s[2]);
ok(!unreached.length, 'every room can be walked to from the stair, all the way to the nursery ' + unreached.slice(0, 6).join(' '));
ok(rooms.every(q => reach((q[0] + q[2]) / 2, (q[1] + q[3]) / 2) || W.inRooms(DG, (q[0] + q[2]) / 2, (q[1] + q[3]) / 2, 0) === false), 'no room is cut off');
ok(W.inRooms(DG, W.TN_EXIT.x, W.TN_EXIT.z, 0.5), 'the way out stands inside the adit');
ok(D.TN_BOSSES.length === 5 && D.TN_BOSSES.every(b => D.MOBS[b] && D.MOBS[b].boss && D.NAMED[b] && D.NAMED[b].items.length >= 6), 'five bosses, each with at least six named epic pieces');
const lvls = W.TN_SPAWNS.every(s => D.MOBS[s[0]].lvl[0] >= 27 && D.MOBS[s[0]].lvl[1] <= 30);
ok(lvls && W.TN_SPAWNS.filter(s => !D.MOBS[s[0]].boss).every(s => D.MOBS[s[0]].elite), 'every creature down there is a level 27 to 30 elite');
// a posse goes in
const mk = (cls, n) => { const c = w.newChar(cls, n, 'settler'); c.lvl = 30; const p = w.addPlayer(c, {}); return p; };
const lead = mk('warden', 'Lead'), heal = mk('lamplighter', 'Heal'), d1 = mk('gunslinger', 'Gun'), d2 = mk('hexer', 'Hex'), d3 = mk('madsci', 'Sci');
const party = C.makeParty(w, lead); for (const e of [heal, d1, d2, d3]) { if (World.commands.invite) {} party.members.includes(e.id) || party.members.push(e.id); e.party = party.id; }
for (const e of [lead, heal, d1, d2, d3]) { e.ch.quests = {}; }
lead.ch.qdone = Object.assign(lead.ch.qdone || {}, { tb_star: 1, tb_headline: 1 }); goTo(lead, npc('tb_super')); CMD.accept(w, lead, { q: 'tn_dead' }); CMD.accept(w, lead, { q: 'tn_assay' }); goTo(lead, npc('tb_prof')); CMD.accept(w, lead, { q: 'tn_herald' });
const door = [...w.ents.values()].find(e => e.kind === 'obj' && e.ty === 'door' && e.dun === DG);
ok(door && door.map === M, 'the door to the Toughnut Deep stands at the Toughnut mine yard');
for (const e of [lead, heal, d1, d2, d3]) { e.map = M; e.inst = 0; e.x = door.x; e.z = door.z + 1; }
CMD.talk(w, lead, { id: door.id, go: 1 });   // 0.63 go: 1 skips the normal-or-Heroic question
const inst = lead.inst && w.insts.get(lead.inst);
ok(inst && inst.dun === DG && [lead, heal, d1, d2, d3].every(e => e.map === DG && e.inst === inst.id), 'a posse of five goes in together and gets its own copy');
const mobs = [...w.ents.values()].filter(e => e.kind === 'mob' && e.inst === (inst && inst.id));
ok(mobs.length === W.TN_SPAWNS.length, 'its copy holds all ' + W.TN_SPAWNS.length + ' creatures');
// every boss fight runs: stand the posse by each boss and let it fight for 40 seconds
let fightErr = null;
for (const b of D.TN_BOSSES) {
  const m = mobs.find(e => e.ty === b); if (!m) { fightErr = 'no ' + b; break; }
  for (const e of mobs) if (e !== m && !e.def.boss) { e.dead = true; e.hp = 0; }
  for (const e of [lead, heal, d1, d2, d3]) { e.dead = false; e.hp = e.mhp; e.x = m.x + (Math.random() - 0.5) * 6; e.z = m.z + 6; e.target = m.id; }
  m.threat.set(lead.id, 100); m.inCombat = true;
  try { for (let i = 0; i < 800; i++) { w.tick(0.05); for (const e of [lead, heal, d1, d2, d3]) if (e.dead) { e.dead = false; e.hp = e.mhp; } if (m.dead) break; } } catch (x) { fightErr = b + ': ' + x.stack; break; }
  if (!m.dead) w.damage(lead, m, m.hp + 10, 'phys', 'test');
  try { for (let i = 0; i < 20; i++) w.tick(0.05); } catch (x) { fightErr = b + ' after: ' + x.stack; break; }
}
ok(!fightErr, 'all five boss fights run, mechanics and adds included, without an error ' + (fightErr || ''));
ok(D.TN_BOSSES.every(b => mobs.find(e => e.ty === b).dead || mobs.find(e => e.ty === b).hp <= 0), 'every boss can be killed');
ok(['tn_dead', 'tn_assay', 'tn_herald'].every(q => lead.ch.quests[q] && lead.ch.quests[q][0] === 1), 'boss kills count for the posse\'s quests');
ok(['tn_rook', 'tn_herald'].every(a => lead.ch.ach && lead.ch.ach.c && lead.ch.ach.c['kill:' + a] >= 1), 'boss kills count toward the deeds');
// the way out
const ex = [...w.ents.values()].find(e => e.kind === 'obj' && e.ty === 'exit' && e.inst === (inst && inst.id));
lead.dead = false; lead.x = ex.x; lead.z = ex.z + 1; CMD.talk(w, lead, { id: ex.id });
ok(lead.map !== DG, 'the lower adit leads back up');
let err = null; try { for (let i = 0; i < 400; i++) w.tick(0.05); } catch (x) { err = x; } ok(!err, 'the world runs 20 s with Tombstone and the Toughnut Deep' + (err ? ': ' + err.stack : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
