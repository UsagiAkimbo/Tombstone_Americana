// 0.68 raids and the Gilded Hourglass, Black Noon Rising's first raid (node): a posse made into a raid takes up to forty,
// hired guns fill it to ten with tanks and healers, the raid's door takes only a raid and a dungeon's door no raid past
// six, ten riders go in, every boss fight runs, bosses drop three or four pieces, the weekly raid lock, the quests.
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
const msgs = []; const om = w.msg.bind(w); w.msg = (id, t, k) => { msgs.push(t); return om(id, t, k); };
const M = 'comstock', RG = 'hourglass';
const d0 = D.DUNGEONS[RG];
ok(d0 && d0.raid === 10 && d0.zone === M && d0.lo === 40, 'the Gilded Hourglass is a raid for ten riders, level 40, on the Comstock');
ok(D.HG_BOSSES.length === 5 && D.HG_BOSSES.every(b => D.MOBS[b].boss && D.NAMED[b] && D.NAMED[b].drops >= 3 && D.NAMED[b].items.length >= 9 && D.RAID_BOSSES[b] === RG), 'five raid bosses, each dropping three pieces or more from nine or more');
ok(D.NAMED.hg_blackwood.items.some(i => i.q === 4) && D.MOBS.hg_blackwood.ogre && D.MOBS.hg_blackwood.look === 'bowler', 'Blackwood is an ogre in a bowler, with a legendary among his loot');
// rooms
const S0 = 2, seen = new Set(), key = (x, z) => x + ',' + z;
{ const st = [[W.HG_START.x, W.HG_START.z]]; seen.add(key(st[0][0], st[0][1]));
  while (st.length) { const [x, z] = st.pop(); for (const [dx, dz] of [[S0, 0], [-S0, 0], [0, S0], [0, -S0]]) { const nx = x + dx, nz = z + dz, k = key(nx, nz); if (!seen.has(k) && W.inRooms(RG, nx, nz, 0.8)) { seen.add(k); st.push([nx, nz]); } } } }
const reach = (x, z) => { for (let dx = -4; dx <= 4; dx += S0) for (let dz = -4; dz <= 4; dz += S0) if (seen.has(key(Math.round(x / S0) * S0 + dx, Math.round(z / S0) * S0 + dz))) return true; return false; };
const outside = W.HG_SPAWNS.filter(s => !W.inRooms(RG, s[1], s[2], 0.4)).map(s => s[0]);
ok(!outside.length, 'every creature starts inside a room ' + outside.join(' '));
const unreached = W.HG_SPAWNS.filter(s => !reach(s[1], s[2])).map(s => s[0] + '@' + s[1] + ',' + s[2]);
ok(!unreached.length, 'every room can be walked to from the front door to Blackwood\'s parlor ' + unreached.slice(0, 6).join(' '));
// a posse becomes a raid
const lead = (() => { const c = w.newChar('warden', 'Raidlead', 'settler'); c.lvl = 41; return w.addPlayer(c, {}); })();
lead.ch.side = 'union';
const door = [...w.ents.values()].find(e => e.kind === 'obj' && e.ty === 'door' && e.dun === RG);
ok(door && door.map === M && Math.hypot(door.x - W.CS_RAIDDOOR.x, door.z - W.CS_RAIDDOOR.z) < 4, 'the raid\'s door stands on C Street');
CMD.hire(w, lead); let party = w.partyOf(lead);
lead.map = M; lead.x = door.x; lead.z = door.z + 1; msgs.length = 0; CMD.talk(w, lead, { id: door.id, go: 1 });
ok(!lead.inst && msgs.some(t => /is a raid/.test(t)), 'a posse is turned away at the raid\'s door');
CMD.raid(w, lead, { on: 1 }); party = w.partyOf(lead);
ok(party.raid && D.partyCap(party) === 40, 'the leader makes the posse a raid of up to forty');
CMD.hire(w, lead, { n: 10 });
const roles = { tank: 0, healer: 0, dps: 0 }; for (const i of party.members) roles[D.CLASSES[w.ents.get(i).cls].role]++;
ok(party.members.length === 10 && roles.tank >= 2 && roles.healer >= 2 && roles.dps >= 4, 'hired guns fill the raid to ten: ' + JSON.stringify(roles));
ok(party.members.every(i => D.sideOk(w.ents.get(i).cls, 'union')), 'every hired gun rides for the leader\'s side');
const me = {}; for (const h of World.meHooks) h(w, lead, Object.assign(me, { party: { m: [] } }));
ok(me.party.r === 1, 'the page learns the posse is a raid, for the raid frames');
// a raid this size can't go into a five-rider dungeon
const pdoor = [...w.ents.values()].find(e => e.kind === 'obj' && e.ty === 'door' && e.dun === 'piper');
lead.x = pdoor.x; lead.z = pdoor.z + 1; msgs.length = 0; CMD.talk(w, lead, { id: pdoor.id, go: 1 });
ok(!lead.inst && msgs.some(t => /posse of up to 6/.test(t)), 'a raid of ten is turned away at the Opera House');
// and it can't turn back into a posse while it's ten strong
msgs.length = 0; CMD.raid(w, lead, { on: 0 }); ok(party.raid && msgs.some(t => /six riders/.test(t)), 'a raid of ten can\'t turn back into a posse');
// quests, then in
goTo(lead, npc('cs_pinkerton')); CMD.accept(w, lead, { q: 'hg_marker' }); CMD.accept(w, lead, { q: 'hg_ogre' });
ok(lead.ch.quests.hg_marker && lead.ch.quests.hg_ogre, 'Agent Hale gives the two raid quests');
lead.map = M; lead.x = door.x; lead.z = door.z + 1; CMD.talk(w, lead, { id: door.id, go: 1 });
const inst = lead.inst && w.insts.get(lead.inst);
const crew = party.members.map(i => w.ents.get(i));
ok(inst && inst.dun === RG && crew.every(e => e.map === RG && e.inst === inst.id), 'all ten ride in together and get their own copy');
const mobs = [...w.ents.values()].filter(e => e.kind === 'mob' && e.inst === (inst && inst.id));
ok(mobs.length >= W.HG_SPAWNS.length, 'the copy holds every creature (' + mobs.length + ')');
const boss = mobs.find(e => e.ty === 'hg_ox'), tough = mobs.find(e => e.ty === 'hg_tough');
ok(boss.mhp > 40 * tough.mhp / 3 && tough.mhp > 2.5 * mobs.find(e => e.ty === 'dn_vaultrat').mhp, 'raid bosses and raid trash are built for ten (boss ' + Math.round(boss.mhp) + ', tough ' + Math.round(tough.mhp) + ')');
// every boss fight runs
let fightErr = null; const drops = {};
for (const b of D.HG_BOSSES) {
  const m = mobs.find(e => e.ty === b); if (!m) { fightErr = 'no ' + b; break; }
  for (const e of mobs) if (e !== m && !e.def.boss) { e.dead = true; e.hp = 0; }
  for (const e of crew) { e.dead = false; e.hp = e.mhp; e.x = m.x + (Math.random() - 0.5) * 8; e.z = m.z + 7; e.target = m.id; }
  m.threat.set(lead.id, 100); m.inCombat = true;
  try { for (let i = 0; i < 900; i++) { w.tick(0.05); for (const e of crew) if (e.dead) { e.dead = false; e.hp = e.mhp; } if (m.dead) break; } } catch (x) { fightErr = b + ': ' + x.stack; break; }
  if (!m.dead) w.damage(lead, m, m.hp + 10, 'phys', 'test');
  try { for (let i = 0; i < 20; i++) w.tick(0.05); } catch (x) { fightErr = b + ' after: ' + x.stack; break; }
  const L = m.loot; drops[b] = L ? L.items.filter(it => it.k === 'gear' && it.named).length : 0;
}
ok(!fightErr, 'all five raid fights run, mechanics and adds included, without an error ' + (fightErr || ''));
ok(D.HG_BOSSES.every(b => mobs.find(e => e.ty === b).dead), 'every raid boss can be killed');
ok(D.HG_BOSSES.every(b => drops[b] >= 3) && drops.hg_blackwood >= 4, 'each raid boss leaves three named pieces, Blackwood four: ' + JSON.stringify(drops));
ok(D.HG_BOSSES.every(b => lead.ch.rlock && lead.ch.rlock[b] === D.raidWeek()), 'each kill sets the rider\'s weekly raid lock for that boss');
ok(lead.ch.quests.hg_marker[0] === 1 && lead.ch.quests.hg_ogre[0] === 1, 'the Vault Widow and Blackwood count for the raid quests');
ok(lead.ch.ach && lead.ch.ach.c && lead.ch.ach.c['kill:hg_blackwood'] >= 1, 'and toward the raid deeds');
// a locked rider gets nothing from that boss again this week
{ const m2 = w.spawnMob('hg_ox', RG, inst.id, lead.x + 2, lead.z); m2.threat.set(lead.id, 100); m2.tag = 'p' + party.id; msgs.length = 0; w.damage(lead, m2, m2.mhp + 10, 'phys', 'test'); for (let i = 0; i < 10; i++) w.tick(0.05);
  ok(msgs.some(t => /already this week/.test(t)) && !(m2.loot && m2.loot.items && m2.loot.items.some(it => it.k === 'gear')), 'killing a boss again the same week gives a locked rider no loot'); }
// out
const ex = [...w.ents.values()].find(e => e.kind === 'obj' && e.ty === 'exit' && e.inst === inst.id);
lead.dead = false; lead.x = ex.x; lead.z = ex.z + 1; CMD.talk(w, lead, { id: ex.id });
ok(lead.map === M, 'the front doors lead back out onto C Street');
let err = null; try { for (let i = 0; i < 400; i++) w.tick(0.05); } catch (x) { err = x; } ok(!err, 'the world runs 20 s with a raid of ten out on the Comstock' + (err ? ': ' + err.stack : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
