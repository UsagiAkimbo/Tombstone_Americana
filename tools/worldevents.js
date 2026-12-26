// 0.65 the Bullring (rated arenas), the calendar, holidays and the Midnight Carnival, weekly bonuses, the Black Noon
// Brood-Mother (a world boss) and the Hero's Welcome (node).
const base = process.argv[2];
const S = require(base + '/shared/sim.js');
const fs = require('fs');
const files = fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z0-9-]+)/)[1]);
for (const f of files) require(base + '/shared/' + f + '.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const at = (y, m, d, h) => Date.UTC(y, m - 1, d, (h == null ? 12 : h) + 7);   // noon in Phoenix
D.CAL_NOW = at(2026, 12, 23);
const w = new World(); w.online = true; const CMD = World.commands;
const evs = []; const ev0 = w.ev.bind(w); w.ev = (e) => { evs.push(e); return ev0(e); };
const msgs = {}; const m0 = w.msg.bind(w); w.msg = (id, t, k) => { (msgs[id] = msgs[id] || []).push(t); return m0(id, t, k); };
const last = (p) => (msgs[p.id] || []).slice(-1)[0] || '';
let seq = 0;
const mk = (cls, lvl) => { const ch = w.newChar(cls, 'Ev' + (++seq), 'frontiersman', cls === 'csoldier' || cls === 'lamplighter' ? 'confed' : 'union'); ch.lvl = lvl || 20; ch.money = 50000; return w.addPlayer(ch, {}); };
const run = (sec) => { for (let i = 0; i < sec * 10; i++) w.tick(0.1); };
const npcs = (ty) => [...w.ents.values()].filter(e => e.kind === 'npc' && (typeof ty === 'function' ? ty(e) : e.ty === ty));
const goTo = (p, e) => { p.map = e.map; p.inst = 0; p.x = e.x + 1.5; p.z = e.z + 1; };

// ---------------- the calendar ----------------
const on = (y, m, d) => D.holidaysOn(at(y, m, d));
ok(on(2026, 12, 23).includes('xmas') && on(2026, 7, 4).includes('july4') && on(2026, 6, 19).includes('juneteenth') && on(2026, 10, 31).includes('hallows') && on(2026, 11, 1).includes('muertos'), 'Christmas, Independence Day, Jubilee Day, All Hallows\' Eve and the Day of the Dead fall on their days');
ok(on(2026, 2, 17).includes('mardigras') && !on(2026, 2, 18).includes('mardigras') && on(2027, 2, 9).includes('mardigras'), 'Mardi Gras ends on Fat Tuesday, which moves with Easter (Feb 17, 2026; Feb 9, 2027)');
ok(on(2026, 11, 26).includes('harvest') && !on(2026, 11, 19).includes('harvest'), 'Harvest Home is Thanksgiving week (Nov 26, 2026)');
ok(on(2027, 1, 1).includes('xmas') && !on(2027, 1, 2).includes('xmas') && !on(2026, 8, 10).length, 'Christmas runs to New Year\'s Day; an ordinary August day has none');
ok(D.carnivalOn(at(2027, 1, 3)) && !D.carnivalOn(at(2027, 1, 9)) && D.carnivalOn(at(2027, 1, 3)) !== D.carnivalOn(at(2027, 2, 3)), 'the Midnight Carnival comes the first week of each month, to a different capital (' + D.mapName(D.carnivalOn(at(2027, 1, 3))) + ', then ' + D.mapName(D.carnivalOn(at(2027, 2, 3))) + ')');
const wk = [at(2026, 12, 21), at(2026, 12, 22), at(2026, 12, 28), at(2026, 12, 29)].map(t => D.weeklyOn(t).id);
ok(wk[0] !== wk[1] && wk[1] === wk[2] && wk[2] !== wk[3], 'the weekly bonus changes on Tuesday (' + wk.join(', ') + ')');
const cal = D.calendarMonth(2026, 12);
ok(cal.length === 31 && cal[22].includes('Christmas on the Frontier') && cal[0].some(e => /Carnival/.test(e)), 'the calendar for December 2026 shows Christmas and the Carnival');

// ---------------- holidays in the world ----------------
run(0.2);
const hosts = npcs(e => e.npc && e.npc.hol === 'xmas'), offs = npcs(e => e.npc && e.npc.hol === 'july4');
ok(hosts.length === D.CAPITAL_MAPS.length && !offs.length, 'on Dec 23 a Christmas Host stands in all ' + hosts.length + ' capitals, and no Fourth of July Marshal does');
const a = mk('gunslinger', 15);
run(6);
ok(a.auras.some(x => x.id === 'wb_hol_xmas'), 'every rider gets Christmas Cheer');
const xp0 = a.ch.xp; w.giveXp(a, 100); const got = a.ch.xp - xp0;
ok(got >= 110, 'Christmas Cheer gives a tenth more experience (' + got + ' for 100' + (D.weeklyOn().id === 'trail' ? ', with Trail Week' : '') + ')');
goTo(a, hosts[0]); const m1 = a.ch.money; CMD.holGift(w, a);
ok(a.ch.money > m1 && /gift/.test(evs.filter(e => e.to === a.id && e.e === 'loot').pop().txt), 'the host gives a Christmas gift');
CMD.holGift(w, a); ok(/tomorrow/.test(last(a)), 'once a day');
D.CAL_NOW = at(2027, 7, 3); w._calT = 0; run(0.2); w._wbT = 0; run(0.2);
ok(npcs(e => e.npc && e.npc.hol === 'july4').length === D.CAPITAL_MAPS.length && !npcs(e => e.npc && e.npc.hol === 'xmas').length, 'come July the Christmas Hosts go home and the Fourth of July Marshals arrive');
ok(!a.auras.some(x => x.id === 'wb_hol_xmas') && a.auras.some(x => x.id === 'wb_hol_july4' && x.mods && x.mods.crit), 'and Christmas Cheer gives way to Liberty Fire');
// the Carnival's fortune teller
D.CAL_NOW = at(2027, 1, 2); w._calT = 0; run(0.2);
const zora = npcs(e => e.npc && e.npc.carn);
ok(zora.length === 1 && zora[0].map === D.carnivalOn(), 'Madame Zora tells fortunes at the Midnight Carnival, in ' + D.mapName(zora[0].map));
goTo(a, zora[0]); const m2 = a.ch.money; CMD.fortune(w, a);
ok(a.ch.money === m2 - 10 && a.auras.some(x => x.id === 'wb_fortune') && a.ch.wbuf.some(b => b.id === 'fortune'), 'a dime buys a fortune that lasts an hour');
CMD.fortune(w, a); ok(/twice/.test(last(a)), 'one a day');
// lasting buffs survive logging off
const ch = a.ch; for (const h of World.leaveHooks) h(w, a); w.ents.delete(a.id);
const a2 = w.addPlayer(ch, {}); w._wbT = 0; run(0.2);
ok(a2.auras.some(x => x.id === 'wb_fortune'), 'a fortune is still there after logging back in');

// ---------------- the Brood-Mother ----------------
D.CAL_NOW = at(2026, 12, 23); w._calT = 0;
const bm = [...w.ents.values()].find(e => e.kind === 'mob' && e.ty === 'broodmother');
ok(bm && bm.def.giant && bm.def.wboss && bm.lvl === 20 && bm.mhp > 20000, 'the Black Noon Brood-Mother waits in the Reach (' + (bm && bm.mhp) + ' health)');
ok(D.NAMED.broodmother.items.length === 8 && D.NAMED.broodmother.q === 4, 'with eight epic pieces of her own');
const fighters = [mk('warden', 20), mk('lamplighter', 20), mk('gunslinger', 20)];
for (const f of fighters) { f.map = 'zone'; f.x = bm.x + 4; f.z = bm.z; w.engage(f, bm, 50); }
const far = mk('hexer', 20); far.map = 'nyc'; far.x = W.STARTS.nyc.x; far.z = W.STARTS.nyc.z;
w.damage(fighters[2], bm, bm.hp + 10, 'phys', 'auto');
ok(bm.dead && fighters.every(f => f.ch.bags.some(b => b.id === 'hourglass')), 'every rider who fought her carries off her Hourglass');
run(2); ok(bm.dead, 'she stays down');
w.t += D.WORLD_BOSS.respawn - 200; run(1);
ok((msgs[far.id] || []).some(t => /within five minutes/.test(t)), 'five minutes before she rises again every rider hears the ground tremble, even in New York');
w.t += 300; run(1);
ok(!bm.dead && (msgs[far.id] || []).some(t => /Brood-Mother, a daughter of the Red Widow, has risen/.test(t)), 'and when she rises, all America hears it');
// raising the Hourglass
const r = fighters[0], townie = mk('madsci', 12);
r.map = 'phoenix'; r.x = W.STARTS.phoenix.x; r.z = W.STARTS.phoenix.z; townie.map = 'phoenix'; townie.x = r.x + 5; townie.z = r.z;
const away = mk('drifter', 12); away.map = 'zone'; away.x = 0; away.z = 90;
const hp0 = townie.mhp;
CMD.raiseHourglass(w, fighters[1], { i: fighters[1].ch.bags.findIndex(b => b.id === 'hourglass') });
ok(/capital/.test(last(fighters[1])), 'the Hourglass is raised only in a capital');
CMD.raiseHourglass(w, r, { i: r.ch.bags.findIndex(b => b.id === 'hourglass') });
ok(townie.auras.some(x => x.id === 'wb_hero') && townie.mhp > hp0 && !away.auras.some(x => x.id === 'wb_hero') && !r.ch.bags.some(b => b.id === 'hourglass'), 'raised in Phoenix, it gives everyone there a Hero\'s Welcome (health ' + hp0 + ' to ' + townie.mhp + '), not riders elsewhere');
const r2 = fighters[2]; r2.map = 'phoenix'; r2.x = r.x; r2.z = r.z;
CMD.raiseHourglass(w, r2, { i: r2.ch.bags.findIndex(b => b.id === 'hourglass') }); ok(/still celebrating/.test(last(r2)), 'and Phoenix celebrates one at a time');

// ---------------- the Bullring ----------------
ok(D.CAPITAL_MAPS.every(m => npcs('arena_' + m).length === 1), 'an Arena Master in every capital');
{ const C = D.ARENA.c; let mn = 1e9, mx = -1e9, blocked = 0; for (let a2 = 0; a2 < 6.28; a2 += 0.3) for (const rr of [0, 8, 15, 21]) { const x = C.x + Math.cos(a2) * rr, z = C.z + Math.sin(a2) * rr, h = W.zoneHeight(x, z); mn = Math.min(mn, h); mx = Math.max(mx, h); if (W.blocked && W.blocked('zone', x, z)) blocked++; }
  ok(mx - mn < 3 && !blocked, 'the Bullring stands on open, level ground (' + (mx - mn).toFixed(1) + ' m from high to low)'); }
const low = mk('gunslinger', 8); CMD.arenaQueue(w, low, { size: 2 }); ok(/level 10/.test(last(low)), 'it takes riders from level 10');
const p1 = mk('gunslinger', 20), p2 = mk('lamplighter', 20);
for (const p of [p1, p2]) { p.map = 'zone'; p.x = 0; p.z = 90; }
CMD.arenaQueue(w, p1, { size: 2 }); CMD.arenaQueue(w, p2, { size: 2 });
ok(w.arQ.length === 2, 'two riders get in line for two a side');
run(7);
const A = D.arenaOf(w, p1);
ok(A && A.size === 2 && A.teams[0].length === 2 && A.teams[1].length === 2 && p1.arTeam !== p2.arTeam, 'they meet in the Bullring on opposite sides, each with a hand beside them');
ok(w.hostile(p1, p2) && !w.friendly(p1, p2) && w.friendly(p1, w.ents.get(A.teams[p1.arTeam].find(id => id !== p1.id))), 'foes can hurt each other; teammates can heal each other');
const pre = { x: p1.x, z: p1.z }; p1.x = D.ARENA.c.x; run(0.3);
ok(Math.abs(p1.x - pre.x) < 7, 'before the gates open, everyone waits at their gate');
run(D.ARENA.prep);
ok(evs.some(e => e.e === 'arena' && e.to === p1.id && e.st === 'go'), 'the gates open');
p1.x = D.ARENA.c.x + 60; run(0.2); ok(Math.hypot(p1.x - D.ARENA.c.x, p1.z - D.ARENA.c.z) <= D.ARENA.r + 0.1, 'and nobody leaves the ring');
// the hands fight
let botHit = false; for (let i = 0; i < 300 && !botHit; i++) { w.tick(0.1); if (evs.some(e => e.e === 'dmg' && A.bots.includes(e.s))) botHit = true; }
ok(botHit, 'the hands fight');
// end it: kill the West Gate side
const t0 = A.teams[0].map(id => w.ents.get(id)), r0 = D.arenaRating(p1.ch, 2), r1 = D.arenaRating(p2.ch, 2), winSide = p1.arTeam;
for (const id of A.teams[1 - winSide]) { const e = w.ents.get(id); if (e && !e.dead) { e.hp = 1; w.damage(w.ents.get(A.teams[winSide][0]), e, 999, 'phys', 'auto'); } }
run(0.5);
ok(A.done && A.winner === winSide, 'the last side standing wins');
ok(D.arenaRating(p1.ch, 2) > r0 && D.arenaRating(p2.ch, 2) < r1 && p1.ch.amarks > p2.ch.amarks && p2.ch.amarks > 0, 'the winner\'s rating rises (' + r0 + ' to ' + D.arenaRating(p1.ch, 2) + '), the loser\'s falls, and both earn Arena Marks (' + p1.ch.amarks + ' and ' + p2.ch.amarks + ')');
run(9);
ok(!p1.arena && !p2.arena && p1.map === 'zone' && !p1.inst && !A.bots.some(id => w.ents.has(id)), 'then everyone goes home and the hands are gone');
// the storm
const q1 = mk('warden', 20), q2 = mk('warden', 20); for (const p of [q1, q2]) { p.x = 0; p.z = 90; }
const B2 = D.startArena(w, 2, [[q1], [q2]]); for (const id of B2.bots) { const b = w.ents.get(id); b.ai = 'idle'; }
w.t += D.ARENA.prep + D.ARENA.storm + 1; let hurt = false; const h0 = q1.hp; for (let i = 0; i < 40; i++) { w.tick(0.1); if (q1.hp < h0) hurt = true; }
ok(hurt && evs.some(e => e.e === 'arena' && e.to === q1.id && e.st === 'storm'), 'after three minutes a dust storm wears everyone down');
w.t += 400; run(1); ok(B2.done, 'so no match runs long');
// a posse goes in together
const l1 = mk('warden', 20), l2 = mk('lamplighter', 20), l3 = mk('hexer', 20); for (const p of [l1, l2, l3]) { p.x = 5; p.z = 90; p.map = 'zone'; }
const C2 = require(base + '/shared/content.js'); const party = C2.makeParty(w, l1); for (const e of [l2, l3]) { party.members.push(e.id); e.party = party.id; }
CMD.arenaQueue(w, l1, { size: 2 }); ok(/bigger bracket/.test(last(l1)), 'a posse of three can\'t go in two a side');
CMD.arenaQueue(w, l1, { size: 3 }); run(7);
const A3 = D.arenaOf(w, l1); ok(A3 && A3.size === 3 && [l1, l2, l3].every(p => p.arena === A3.id && p.arTeam === l1.arTeam), 'and goes in three a side, together');
// the goods
const am = npcs('arena_phoenix')[0], buyer = p1; goTo(buyer, am); buyer.ch.amarks = 500;
CMD.arenaBuy(w, buyer, { i: 4 }); ok(/rating of 1700/.test(last(buyer)), 'the Champion\'s weapon asks a rating of 1700');
CMD.arenaBuy(w, buyer, { i: 0 }); const gl = buyer.ch.bags.find(b => /Brawler/.test(b.n || ''));
ok(gl && gl.q === 3 && gl.pvp && gl.bound && buyer.ch.amarks === 380, 'Arena Marks buy Bullring Brawler\'s Gloves');

// ---------------- weekly bonuses ----------------
const findWeek = (id) => { for (let d = 0; d < 35; d++) { const t = at(2027, 3, 1) + d * 864e5; if (D.weeklyOn(t).id === id) return t; } };
D.CAL_NOW = findWeek('gather'); w._wbT = 0; run(0.1);
const gth = mk('drifter', 10); const node = [...w.ents.values()].find(e => e.kind === 'obj' && D.NODE_TYPES[e.ty]);
const N = D.NODE_TYPES[node.ty], c0 = D.countIn(gth.ch.bags, N.mat); for (const h of World.gatherHooks) h(w, gth, node, N);
ok(D.countIn(gth.ch.bags, N.mat) > c0, 'in Prospectors\' Week every vein gives one more');
D.CAL_NOW = findWeek('trail'); w._wbT = 0; run(0.2);
const tr = mk('drifter', 10); const x0 = tr.ch.xp; w.giveXp(tr, 100); ok(tr.ch.xp - x0 === 125, 'in Trail Week experience comes a quarter faster');
console.log(failed ? failed + ' FAILED' : 'ALL PASS');
process.exit(failed ? 1 : 0);
