// 0.63 inns and the Snow Globe, rested XP, day jobs, emotes, trading and Heroic dungeons, and posses of up to six (node).
const base = process.argv[2];
const S = require(base + '/shared/sim.js');
const fs = require('fs');
const files = fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z0-9-]+)/)[1]);
for (const f of files) require(base + '/shared/' + f + '.js');
const C = require(base + '/shared/content.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const w = new World(); w.online = true; const CMD = World.commands;
const evs = []; const ev0 = w.ev.bind(w); w.ev = (e) => { evs.push(e); return ev0(e); };
const msgs = {}; const m0 = w.msg.bind(w); w.msg = (id, t, k) => { (msgs[id] = msgs[id] || []).push(t); return m0(id, t, k); };
const last = (p) => (msgs[p.id] || []).slice(-1)[0] || '';
let seq = 0;
const mk = (cls, lvl, ch0) => { const ch = ch0 || w.newChar(cls, 'Inn' + (++seq), 'frontiersman', 'union'); ch.lvl = lvl || 10; ch.money = 50000; return w.addPlayer(ch, {}); };
const run = (sec) => { for (let i = 0; i < sec * 10; i++) w.tick(0.1); };

// ---------------- inns and the Snow Globe ----------------
const maps = Object.keys(W.STARTS).filter(m => m === 'zone' || m === 'basin' || D.REGIONS[m]);
const innMaps = new Set(Object.values(D.INNS).map(v => v.map));
ok(maps.every(m => innMaps.has(m)), 'every map has an inn (' + Object.keys(D.INNS).length + ' inns on ' + maps.length + ' maps)');
ok(!D.INNS.dg_smith && D.INNS.pratt && D.INNS.inn_nyc, 'old hotels count, a new innkeeper stands where there was none, and a blacksmith is no inn');
const a = mk('gunslinger', 10);
ok(a.ch.bags.some(b => b.id === 'snowglobe'), 'every rider carries a Snow Globe');
const innA = [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === 'inn_nyc');
a.map = 'nyc'; a.x = innA.x + 2; a.z = innA.z + 1;
CMD.bind(w, a);
ok(a.ch.bind && a.ch.bind.map === 'nyc' && /home/.test(last(a)), 'talking to an innkeeper makes the inn your home (' + a.ch.bind.n + ')');
a.map = 'zone'; a.x = 0; a.z = -150; a.inst = 0;
ok(w.use(a, 'snowglobe'), 'the Snow Globe can be shaken');
ok(a.cast && a.cast.dur === D.SNOWGLOBE.cast, 'it takes ' + D.SNOWGLOBE.cast + ' seconds to settle');
run(D.SNOWGLOBE.cast + 0.5);
ok(a.map === 'nyc' && Math.hypot(a.x - a.ch.bind.x, a.z - a.ch.bind.z) < 3, 'and the rider is home at the inn');
ok(a.ch.bags.some(b => b.id === 'snowglobe') && a.cds.snowglobe > D.SNOWGLOBE.cd - 20, 'the globe is kept, and rests for 30 minutes');
ok(!w.use(a, 'snowglobe'), 'it can\'t be shaken again until then');
a.cds.snowglobe = 0; a.inst = 7; ok(!w.canUse(a, 'snowglobe', 0, true), 'it won\'t work inside a dungeon'); a.inst = 0;

// ---------------- rested XP ----------------
const ch = w.newChar('drifter', 'Rest1', 'frontiersman', 'union'); ch.lvl = 10; ch.seen = Date.now() - 4 * 3600e3; ch.seenInn = 1;
const r = mk('drifter', 10, ch);
ok(r.ch.rest > 0 && Math.abs(r.ch.rest - Math.round(D.XPNEXT[10] * 0.2)) <= 2, 'four hours away from an inn bank a fifth of a level as rested XP (' + r.ch.rest + ')');
const ch2 = w.newChar('drifter', 'Rest2', 'frontiersman', 'union'); ch2.lvl = 10; ch2.seen = Date.now() - 1000 * 3600e3; ch2.seenInn = 1;
const r2 = mk('drifter', 10, ch2); ok(r2.ch.rest === Math.round(D.XPNEXT[10] * D.REST_CAP), 'rested XP stops at a level and a half');
const xp0 = r.ch.xp, rest0 = r.ch.rest; w._kill = true; w.giveXp(r, 100); w._kill = false;
ok(r.ch.xp - xp0 === 200 && r.ch.rest === rest0 - 100, 'a kill while rested gives double, and the bonus comes out of the rest');
const xp1 = r.ch.xp; w.giveXp(r, 100); ok(r.ch.xp - xp1 === 100, 'quest XP is not doubled');
const r3 = mk('hexer', 10); r3.ch.rest = 0; r3.map = 'nyc'; r3.x = innA.x + 1; r3.z = innA.z; run(30);
ok(r3.ch.rest > 0 && r3.resting, 'standing in an inn, a rider rests (' + r3.ch.rest + ' after 30 s)');

// ---------------- day jobs ----------------
const day = Object.keys(D.QUESTS).find(id => D.QUESTS[id].daily && D.QUESTS[id].giver === 'inn_nyc');
ok(Object.keys(D.DAILY).length >= 50 && day, Object.keys(D.DAILY).length + ' day jobs on the inns\' boards');
const dq = D.QUESTS[day], p = mk('gunslinger', Math.max(dq.lvl, 10)); p.map = 'nyc'; p.x = innA.x + 1; p.z = innA.z;
CMD.accept(w, p, { q: day }); ok(!!p.ch.quests[day], 'a day job can be taken: ' + dq.n);
p.ch.quests[day] = dq.obj.map(o => o.n); CMD.turnin(w, p, { q: day });
ok(!p.ch.quests[day] && !p.ch.qdone[day] && p.ch.dday[day] === D.dayKey(), 'turned in, it is marked done for today only');
ok(!D.Q.canTake(p.ch, day), 'it can\'t be taken twice in a day');
p.ch.dday[day] = D.dayKey() - 1; ok(D.Q.canTake(p.ch, day), 'and it comes back the next day');
ok(D.dayKey(Date.UTC(2026, 11, 24, 9, 59)) === D.dayKey(Date.UTC(2026, 11, 23, 12)) && D.dayKey(Date.UTC(2026, 11, 24, 10, 1)) === D.dayKey(Date.UTC(2026, 11, 23, 12)) + 1, 'the day turns at 10:00 UTC (3 a.m. in Phoenix)');

// ---------------- emotes ----------------
evs.length = 0; World.slash(w, a, '/wave');
const em = evs.find(e => e.e === 'emote');
ok(em && em.k === 'wave' && /waves/.test(em.txt), 'emotes: ' + a.name + ' ' + (em && em.txt));
run(1.1); evs.length = 0; a.target = p.id; World.slash(w, a, '/bow'); const em2 = evs.find(e => e.e === 'emote');
ok(em2 && em2.txt === 'bows before ' + p.name + '.', 'an emote at a target names them');
ok(D.EMOTE_LIST.length >= 18, D.EMOTE_LIST.length + ' emotes: /' + D.EMOTE_LIST.join(' /'));
ok(Object.prototype.hasOwnProperty.call(World.SLASH, 'trade') && World.SLASH.trade !== World.SLASH.wave, '/trade is still the trade channel');

// ---------------- trading ----------------
const t1 = mk('gunslinger', 10), t2 = mk('drifter', 10);
t2.map = t1.map; t2.x = t1.x + 2; t2.z = t1.z;
const gun = Object.assign({ k: 'gear' }, D.makeItem(w.rand, 10, 2, 'weapon', 'gunslinger')); t1.ch.bags.push(gun);
const bound = Object.assign({ k: 'gear', bound: 1 }, D.makeItem(w.rand, 10, 2, 'chest', 'gunslinger')); t1.ch.bags.push(bound);
const hat = Object.assign({ k: 'gear' }, D.makeItem(w.rand, 10, 1, 'head', 'drifter')); t2.ch.bags.push(hat);
const m1 = t1.ch.money, m2 = t2.ch.money;
CMD.tradeAsk(w, t1, { id: t2.id }); ok(t2.tradeAsk && evs.some(e => e.e === 'tradeAsk' && e.to === t2.id), 'a rider asks another to trade');
CMD.tradeYes(w, t2); ok(t1.trade && t1.trade === t2.trade, 'the other says yes, and the trade window opens for both');
CMD.tradeSet(w, t1, { items: [t1.ch.bags.indexOf(gun), t1.ch.bags.indexOf(bound), t1.ch.bags.indexOf(gun)], money: 1234 });
const T = w.trades.get(t1.trade);
ok(T.off[t1.id].items.length === 1 && T.off[t1.id].items[0] === gun && T.off[t1.id].money === 1234, 'items and money go on the table; a bound item and a double are refused');
CMD.tradeSet(w, t2, { items: [t2.ch.bags.indexOf(hat)], money: 0 });
CMD.tradeOk(w, t1); ok(t1.trade && T.ok[t1.id], 'one accepts; nothing moves yet');
CMD.tradeSet(w, t2, { items: [t2.ch.bags.indexOf(hat)], money: 5 }); ok(!T.ok[t1.id], 'a change takes the accept back');
CMD.tradeOk(w, t1); CMD.tradeOk(w, t2);
ok(!t1.trade && !t2.trade && t2.ch.bags.includes(gun) && t1.ch.bags.includes(hat) && !t1.ch.bags.includes(gun), 'both accept: the gun and the hat change hands');
ok(t1.ch.money === m1 - 1234 + 5 && t2.ch.money === m2 + 1234 - 5, 'and the money too');
CMD.tradeAsk(w, t1, { id: t2.id }); CMD.tradeYes(w, t2); t2.x += 40; run(0.3); ok(!t1.trade && !t2.trade, 'walking away calls the trade off');

// ---------------- posses of six, dungeons for four to six ----------------
const lead = mk('warden', 20);
CMD.hire(w, lead); const party = w.partyOf(lead);
ok(party && party.members.length === D.DUNGEON_MIN, 'hiring fills a posse to the ' + D.DUNGEON_MIN + ' a dungeon needs');
CMD.hire(w, lead); CMD.hire(w, lead); ok(party.members.length === D.POSSE_MAX, 'hire again for a fifth and a sixth gun');
CMD.hire(w, lead); ok(party.members.length === D.POSSE_MAX && /full/.test(last(lead)), 'a posse is full at six');
const solo = mk('gunslinger', 10), sp = C.makeParty(w, solo);
const door = [...w.ents.values()].find(e => e.kind === 'obj' && e.ty === 'door' && (e.dun || 'deep') === 'deep');
solo.map = door.map; solo.x = door.x; solo.z = door.z + 1; CMD.talk(w, solo, { id: door.id });
ok(!solo.inst && /four|4 to 6/.test(last(solo)), 'a posse of one can\'t go into a dungeon: ' + last(solo));

// ---------------- Heroic ----------------
ok(D.heroicLvl('deep') === Math.min(D.MAXLVL, D.DUNGEONS.deep.hi + 2), 'Heroic opens ' + D.HEROIC.after + ' levels past a dungeon\'s top level (the Hollow Deep: ' + D.heroicLvl('deep') + ')');
lead.map = door.map; lead.x = door.x; lead.z = door.z + 1; evs.length = 0;
CMD.talk(w, lead, { id: door.id });
ok(!lead.inst && evs.some(e => e.e === 'dlg' && e.hero), 'a posse past the level is asked: normal or Heroic?');
CMD.talk(w, lead, { id: door.id, go: 1, heroic: 1 });
const inst = w.insts.get(lead.inst);
ok(inst && inst.heroic, 'and goes in on Heroic');
const hm = [...w.ents.values()].filter(e => e.kind === 'mob' && e.inst === inst.id);
const nm = w.spawnMob(hm[0].ty, 'deep', 0, 0, 0);
ok(hm.every(e => e.heroic) && hm[0].lvl >= D.MOBS[hm[0].ty].lvl[0] + D.HEROIC.lvl && hm[0].mhp > nm.mhp * 1.3, 'Heroic mobs are three levels up and tougher (' + hm[0].name + ' ' + hm[0].lvl + ', ' + hm[0].mhp + ' hp against ' + nm.mhp + ')');
const boss = hm.find(e => e.def.boss); const bags0 = lead.ch.bags.length;
boss.tag = 'p' + party.id; w.kill(boss, lead);
ok(lead.ch.bags.slice(bags0).some(it => it.heroic && it.q === 3), 'a Heroic boss drops an extra epic');
const low = mk('gunslinger', 8); CMD.lfg(w, low, { d: 'deep', heroic: 1 }); ok(!low.lfg && /Heroic/.test(last(low)), 'the Finder won\'t queue a rider for Heroic below its level');

console.log(failed ? failed + ' FAILED' : 'ALL PASS');
process.exit(failed ? 1 : 0);
