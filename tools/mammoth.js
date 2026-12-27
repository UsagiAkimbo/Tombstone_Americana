// 0.49 Mammoth Cave and the Echo Deep, the level 20 dungeon (node): the spur line from every capital at 18, the call
// from each capital (one per rider), the surface, the dungeon's rooms joined end to end with every creature inside them,
// a posse of four entering, every boss fight running without error, boss kills crediting quests and deeds, named loot,
// the Deep sets, and the world running with the dungeon open.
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
const M = 'mammoth', DG = 'echodeep', R = D.REGIONS[M], H = W.HEIGHT[M];
ok(R && R.lvl[0] === 18 && R.lvl[1] === 20, 'Mammoth Cave is a level 18 to 20 region');
const bad = W.NPCS.filter(n => n.map === M && ((!n.inside && W.blocked(n.x, n.z, 0.3, M)) || W.deepAt(M, n.x, n.z))).map(n => n.id);
ok(!bad.length, 'nobody on the surface stands in a wall or the river ' + bad.join(' '));
ok(!W.blocked(W.MC_DOOR.x, W.MC_DOOR.z + 3, 0.6, M) && !W.deepAt(M, W.MC_DOOR.x, W.MC_DOOR.z + 3), 'the Historic Entrance can be walked up to');
// the spur line and the calls
const CAPS = [['phoenix', 'phx_station'], ['nyc', 'nyc_station'], ['nola', 'nola_station'], ['chicago', 'chi_station'], ['minneapolis', 'mpls_station'], ['savannah', 'sav_station']];
const bad2 = [];
for (const [cap, st] of CAPS) {
  const c = w.newChar('warden', 'Rail' + cap, 'settler'), p = w.addPlayer(c, {}); c.lvl = 17; c.money = 1e6;
  if (!npc(st)) { bad2.push(cap + ': no station'); continue; }
  goTo(p, npc(st)); CMD.rail(w, p, { to: M }); if (p.map === M) bad2.push(cap + ': lets level 17 ride');
  c.lvl = 18; goTo(p, npc(st)); CMD.rail(w, p, { to: M }); if (p.map !== M) bad2.push(cap + ': no train at 18');
  goTo(p, npc('dg_station')); CMD.rail(w, p, { to: cap }); if (p.map !== cap) bad2.push(cap + ': no train back');
  goTo(p, npc(st)); CMD.accept(w, p, { q: 'dg_call_' + cap }); if (!c.quests['dg_call_' + cap]) bad2.push(cap + ': no call');
  const other = CAPS.find(x => x[0] !== cap); goTo(p, npc(other[1])); CMD.accept(w, p, { q: 'dg_call_' + other[0] }); if (c.quests['dg_call_' + other[0]]) bad2.push(cap + ': two calls at once');
  goTo(p, npc('dg_guide')); CMD.talk(w, p, { id: npc('dg_guide').id }); if (!c.qdone['dg_call_' + cap]) bad2.push(cap + ': call does not finish at the guide');
  w.ents.delete(p.id);
}
ok(!bad2.length, 'every capital runs the spur line from level 18, gives one call, and the call ends with the chief guide ' + bad2.join('; '));
// quests
const all = D.ECHO_CALLS.concat(D.ECHO_QUESTS);
const npcIds = new Set(W.NPCS.map(n => n.id).concat(D.CALLING_TRAINERS.map(t => t.id)));
const miss = []; for (const id of all) { const q = D.QUESTS[id]; if (!q) { miss.push(id); continue; } if (!npcIds.has(q.giver)) miss.push(id + ':' + q.giver); if (q.text.length > 511) miss.push(id + ' too long'); for (const o of q.obj) { if (o.k === 'talk' && !npcIds.has(o.npc)) miss.push(id + '>' + o.npc); if (o.k === 'kill' && o.mobs.some(m => !D.MOBS[m])) miss.push(id + '>mob'); } for (const r of q.req) if (!D.QUESTS[r]) miss.push(id + '<' + r); }
ok(!miss.length && D.ECHO_QUESTS.length === 5, D.ECHO_QUESTS.length + ' dungeon quests and ' + D.ECHO_CALLS.length + ' calls, every giver, creature and earlier quest exists ' + miss.join(' '));
// the rooms
const rooms = W.ROOMS[DG];
const S0 = 2, seen = new Set(), key = (x, z) => x + ',' + z;
{ const st = [[W.ECHO_START.x, W.ECHO_START.z]]; seen.add(key(st[0][0], st[0][1]));
  while (st.length) { const [x, z] = st.pop(); for (const [dx, dz] of [[S0, 0], [-S0, 0], [0, S0], [0, -S0]]) { const nx = x + dx, nz = z + dz, k = key(nx, nz); if (!seen.has(k) && W.inRooms(DG, nx, nz, 0.8)) { seen.add(k); st.push([nx, nz]); } } } }
const reach = (x, z) => { for (let dx = -4; dx <= 4; dx += S0) for (let dz = -4; dz <= 4; dz += S0) if (seen.has(key(Math.round(x / S0) * S0 + dx, Math.round(z / S0) * S0 + dz))) return true; return false; };
const outside = W.ECHO_SPAWNS.filter(s => !W.inRooms(DG, s[1], s[2], 0.4)).map(s => s[0] + '@' + s[1] + ',' + s[2]);
ok(!outside.length, 'every creature in the Echo Deep starts inside a room ' + outside.join(' '));
const unreached = W.ECHO_SPAWNS.filter(s => !reach(s[1], s[2])).map(s => s[0] + '@' + s[1] + ',' + s[2]);
ok(!unreached.length, 'every room can be walked to from the stair, all the way to the Bone Hall ' + unreached.slice(0, 6).join(' '));
ok(rooms.every(q => reach((q[0] + q[2]) / 2, (q[1] + q[3]) / 2) || W.inRooms(DG, (q[0] + q[2]) / 2, (q[1] + q[3]) / 2, 0) === false), 'no room is cut off');
ok(W.inRooms(DG, W.ECHO_EXIT.x, W.ECHO_EXIT.z, 0.5), 'the way out stands inside the stair room');
ok(D.ECHO_BOSSES.length === 5 && D.ECHO_BOSSES.every(b => D.MOBS[b] && D.MOBS[b].boss && D.NAMED[b] && D.NAMED[b].items.length >= 6), 'five bosses, each with at least six named epic pieces');
const lvls = W.ECHO_SPAWNS.every(s => D.MOBS[s[0]].lvl[0] >= 19 && D.MOBS[s[0]].lvl[1] <= 20);
ok(lvls && W.ECHO_SPAWNS.filter(s => !D.MOBS[s[0]].boss).every(s => D.MOBS[s[0]].elite), 'every creature down there is a level 19 or 20 elite');
// the Deep sets
const sets = Object.keys(D.SETS).filter(k => k.startsWith('dg_'));
let setErr = null; try { for (const k of sets) for (let i = 0; i < 4; i++) { const it = D.deepSetItem(k, i, 'u' + i); if (!it || it.set !== k || it.q !== 3) throw new Error(k + ' piece ' + i); } } catch (x) { setErr = x.message; }
ok(sets.length === 5 && !setErr, 'five Deep sets, one for each Calling, four epic pieces each ' + (setErr || ''));
// a posse goes in
const mk = (cls, n) => { const c = w.newChar(cls, n, 'settler'); c.lvl = 20; const p = w.addPlayer(c, {}); return p; };
const lead = mk('warden', 'Lead'), heal = mk('lamplighter', 'Heal'), d1 = mk('gunslinger', 'Gun'), d2 = mk('hexer', 'Hex');
const party = C.makeParty(w, lead); for (const e of [heal, d1, d2]) { if (World.commands.invite) {} party.members.includes(e.id) || party.members.push(e.id); e.party = party.id; }
for (const e of [lead, heal, d1, d2]) { e.ch.quests = {}; }
goTo(lead, npc('dg_guide')); CMD.accept(w, lead, { q: 'dg_saltpeter' }); goTo(lead, npc('dg_doctor')); CMD.accept(w, lead, { q: 'dg_huts' });
const door = [...w.ents.values()].find(e => e.kind === 'obj' && e.ty === 'door' && e.dun === DG);
ok(door && door.map === M, 'the door to the Echo Deep stands at the Historic Entrance');
for (const e of [lead, heal, d1, d2]) { e.map = M; e.inst = 0; e.x = door.x; e.z = door.z + 1; }
CMD.talk(w, lead, { id: door.id, go: 1 });   // 0.63 go: 1 skips the normal-or-Heroic question
const inst = lead.inst && w.insts.get(lead.inst);
ok(inst && inst.dun === DG && [lead, heal, d1, d2].every(e => e.map === DG && e.inst === inst.id), 'a posse of four goes in together and gets its own copy');
const mobs = [...w.ents.values()].filter(e => e.kind === 'mob' && e.inst === (inst && inst.id));
ok(mobs.length === W.ECHO_SPAWNS.length, 'its copy holds all ' + W.ECHO_SPAWNS.length + ' creatures');
// every boss fight runs: stand the posse by each boss and let it fight for 40 seconds
let fightErr = null;
for (const b of D.ECHO_BOSSES) {
  const m = mobs.find(e => e.ty === b); if (!m) { fightErr = 'no ' + b; break; }
  for (const e of mobs) if (e !== m && !e.def.boss) { e.dead = true; e.hp = 0; }
  for (const e of [lead, heal, d1, d2]) { e.dead = false; e.hp = e.mhp; e.x = m.x + (Math.random() - 0.5) * 6; e.z = m.z + 6; e.target = m.id; }
  m.threat.set(lead.id, 100); m.inCombat = true;
  try { for (let i = 0; i < 800; i++) { w.tick(0.05); for (const e of [lead, heal, d1, d2]) if (e.dead) { e.dead = false; e.hp = e.mhp; } if (m.dead) break; } } catch (x) { fightErr = b + ': ' + x.stack; break; }
  if (!m.dead) w.damage(lead, m, m.hp + 10, 'phys', 'test');
  try { for (let i = 0; i < 20; i++) w.tick(0.05); } catch (x) { fightErr = b + ' after: ' + x.stack; break; }
}
ok(!fightErr, 'all five boss fights run, mechanics and adds included, without an error ' + (fightErr || ''));
ok(D.ECHO_BOSSES.every(b => mobs.find(e => e.ty === b).dead || mobs.find(e => e.ty === b).hp <= 0), 'every boss can be killed');
ok(lead.ch.quests.dg_saltpeter && lead.ch.quests.dg_saltpeter[0] === 1 && lead.ch.quests.dg_huts && lead.ch.quests.dg_huts[0] === 1, 'boss kills count for the posse\'s quests');
ok(['dg_pruitt', 'dg_thunderbone'].every(a => lead.ch.ach && lead.ch.ach.c && lead.ch.ach.c['kill:' + a] >= 1), 'boss kills count toward the deeds');
// the way out
const ex = [...w.ents.values()].find(e => e.kind === 'obj' && e.ty === 'exit' && e.inst === (inst && inst.id));
lead.dead = false; lead.x = ex.x; lead.z = ex.z + 1; CMD.talk(w, lead, { id: ex.id });
ok(lead.map !== DG, 'the cave stair leads back up');
let err = null; try { for (let i = 0; i < 400; i++) w.tick(0.05); } catch (x) { err = x; } ok(!err, 'the world runs 20 s with Mammoth Cave and the Echo Deep' + (err ? ': ' + err.stack : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
