// 0.71 holiday packs (node): the packs load from holidays/packs.js and a name taken out of the list switches that
// holiday off; Sweethearts' Day comes from its own pack with hosts in every capital; quest templates become one quest per
// capital with host givers and host@next deliveries; holiday objectives (creatures in costume, drops, emotes) count by the
// rules; quests open only in season and from level 10, and pay by the rider's level; costumes are the same every time and
// follow the rank chances.
const base = process.argv[2];
const S = require(base + '/shared/sim.js');
const fs = require('fs'), path = require('path'), cp = require('child_process');
const files = fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z0-9-]+)/)[1]);
for (const f of files) require(base + '/shared/' + f + '.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const at = (y, m, d, h) => Date.UTC(y, m - 1, d, (h == null ? 12 : h) + 7);   // noon in Phoenix
const LIST = require(base + '/holidays/packs.js');

// ---------------- the packs ----------------
ok(files.includes('holidays') && JSON.stringify(D.HOLIDAY_PACK_ORDER) === JSON.stringify(LIST), 'the server loads the holiday layer and every pack in holidays/packs.js (' + LIST.join(', ') + ')');
ok(LIST.every(id => fs.existsSync(path.join(base, 'holidays', id, 'pack.js'))) && /holidays\/packs\.js/.test(fs.readFileSync(base + '/index.html', 'utf8')), 'each pack is one folder, and the page loads the same list');
const pg = fs.readFileSync(base + '/holidays/packs.js', 'utf8');
ok(/document\.write/.test(pg) && ['pack', 'quests', 'decor', 'costumes'].every(f => pg.includes("'" + f + "'")), 'in the page the list writes in each pack\'s pack.js, quests.js, decor.js and costumes.js');
ok(D.holidaysOn(at(2027, 2, 14)).includes('valentine') && !D.holidaysOn(at(2027, 2, 9)).includes('valentine') && !D.holidaysOn(at(2027, 2, 17)).includes('valentine'), 'Sweethearts\' Day runs Feb 10 to 16 (a new holiday the pack brings)');
const vh = Object.values(D.HOLIDAY_NPC).filter(n => n.hol === 'valentine');
ok(vh.length === D.CAPITAL_MAPS.length && W.NPCS.filter(n => n.hol === 'valentine').length === D.CAPITAL_MAPS.length && D.HOLIDAY_GIFTS.valentine && D.HOLIDAY_GIFTS.valentine.length, 'it has a host in all ' + vh.length + ' capitals and its own gifts');
ok(D.calendarMonth(2027, 2)[13].includes('Sweethearts\' Day'), 'the calendar shows it');
ok(D.HOLIDAY_PACKS.xmas.holiday === 'xmas' && D.HOLIDAY_PACKS.july4.holiday === 'july4' && D.HOLIDAY_PACKS.hallows.holiday === 'hallows', 'Christmas, the Fourth and Halloween ride on the calendar\'s own holidays');
for (const id of LIST) {
  const P = D.HOLIDAY_PACKS[id], dec = [...(P.decor.capital || []), ...(P.decor.town || [])];
  ok(dec.length && dec.every(d => d.m.startsWith(id + '_') && d.n >= 1) && ['human', 'beast', 'float'].every(b => (P.costumes.pieces[b] || []).every(n => n.startsWith(id + '_'))), id + ': decor for capitals and towns and costumes for people, animals and ghosts, all named for the pack');
}
ok(D.holidayPacksOn(at(2026, 12, 25)).join() === 'xmas' && D.holidayPacksOn(at(2026, 10, 31)).join() === 'hallows' && !D.holidayPacksOn(at(2026, 8, 10)).length, 'the pack that runs follows the calendar (Christmas Day, Halloween, an August day with none)');
// a name out of the list: that holiday is gone, the rest stay; a missing folder is skipped
const kid = cp.spawnSync(process.execPath, ['-e', `
  process.env.NO_HOLIDAY_PACKS = '1';
  const base = ${JSON.stringify(base)}, fs = require('fs'), S = require(base + '/shared/sim.js');
  for (const f of fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\\('\\.\\.\\/shared\\/([a-z]+)\\.js'\\)/g).map(s => s.match(/shared\\/([a-z]+)/)[1])) require(base + '/shared/' + f + '.js');
  const D = S.D; const got = D.loadHolidayPacks(['xmas', 'nosuchpack', 'hallows']);
  console.log(JSON.stringify({ got, val: !!D.HOLIDAYS.valentine, vhosts: Object.values(D.HOLIDAY_NPC).filter(n => n.hol === 'valentine').length, feb: D.holidaysOn(Date.UTC(2027, 1, 14, 19)), j4: D.holidayPacksOn(Date.UTC(2027, 6, 4, 19)) }));
`], { env: Object.assign({}, process.env, { NO_HOLIDAY_PACKS: '1' }), encoding: 'utf8' });
let kj = {}; try { kj = JSON.parse(kid.stdout.trim().split('\n').pop()); } catch (e) { }
ok(kid.status === 0 && kj.got && kj.got.join() === 'xmas,hallows' && !kj.val && kj.vhosts === 0 && !kj.feb.length && !kj.j4.length, 'take a name out of the list and that holiday is gone (no Sweethearts\' Day, no Fourth pack); an unknown name is skipped' + (kid.status ? ': ' + kid.stderr.slice(0, 300) : ''));
ok(/no pack\.js; skipped/.test(kid.stderr), 'and the server says it skipped the missing folder');

// ---------------- quests ----------------
const made = D.addHolidayQuests('xmas', [
  { id: 'xmas_ttest_hats', n: 'Hats Off', text: 'Knock the hats off them.', done: 'Good.', obj: [{ k: 'holkill', n: 3, d: 'Costumed creatures' }] },
  { id: 'xmas_ttest_mail', n: 'Mail Run', text: 'Take this to the next town.', done: 'Thanks.', obj: [{ k: 'talk', npc: 'host@next', n: 1, d: 'Deliver the letter' }, { k: 'holdrop', n: 2, item: 'Lost Mitten', ch: 1, who: 'any', d: 'Lost Mittens' }], req: ['xmas_ttest_hats'], xp: 2, gift: ['con', 'coffee', 2] },
  { id: 'xmas_ttest_carol', n: 'Carols', text: 'Sing for us.', done: 'Lovely.', obj: [{ k: 'emote', emote: 'cheer', at: 'rider', n: 2, d: 'Riders cheered' }, { k: 'emote', emote: 'bow', at: 'host', n: 1, d: 'Bow to the host' }], daily: 1, xp: 0.5 },
]);
const CAPS = D.CAPITAL_MAPS;
ok(made.length === 3 * CAPS.length && CAPS.every(c => D.QUESTS['xmas_ttest_hats_' + c] && D.QUESTS['xmas_ttest_hats_' + c].giver === 'hol_xmas_' + c) && D.QUEST_ORDER.includes('xmas_ttest_mail_nola'), 'each template becomes one quest per capital (' + made.length + '), given by that capital\'s Christmas host');
ok(D.QUESTS.xmas_ttest_mail_phoenix.obj[0].npc === 'hol_xmas_' + CAPS[(CAPS.indexOf('phoenix') + 1) % CAPS.length] && D.QUESTS['xmas_ttest_mail_' + CAPS[CAPS.length - 1]].obj[0].npc === 'hol_xmas_' + CAPS[0] && D.QUESTS.xmas_ttest_mail_nyc.req[0] === 'xmas_ttest_hats_nyc', 'host@next is the next capital\'s host (the last goes round to the first), and a chain stays in its capital');
let threw = 0; try { D.addHolidayQuests('xmas', [{ id: 'wrongprefix', n: 'x', obj: [{ k: 'holkill', n: 1 }] }]); } catch (e) { threw++; } try { D.addHolidayQuests('xmas', [{ id: 'xmas_bad', n: 'x', obj: [{ k: 'emote', emote: 'moonwalk', n: 1 }] }]); } catch (e) { threw++; }
ok(threw === 2, 'a quest id without the pack prefix, or an emote that doesn\'t exist, is refused when the pack loads');

D.CAL_NOW = at(2026, 12, 20);
const w = new World(); w.online = true; const CMD = World.commands;
const evs = []; const ev0 = w.ev.bind(w); w.ev = (e) => { evs.push(e); return ev0(e); };
const msgs = {}; const m0 = w.msg.bind(w); w.msg = (id, t, k) => { (msgs[id] = msgs[id] || []).push(t); return m0(id, t, k); };
let seq = 0;
const mk = (lvl) => { const ch = w.newChar('gunslinger', 'Hol' + (++seq), 'frontiersman', 'union'); ch.lvl = lvl; return w.addPlayer(ch, {}); };
const run = (sec) => { for (let i = 0; i < sec * 10; i++) w.tick(0.1); };
run(0.3);
const host = (cap) => [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === 'hol_xmas_' + cap);
const goTo = (p, e) => { p.map = e.map; p.inst = 0; p.x = e.x + 1.2; p.z = e.z + 1; };
const a = mk(20), low = mk(4), Q = D.Q;
goTo(a, host('phoenix')); goTo(low, host('phoenix'));
ok(host('phoenix') && Q.canTake(a.ch, 'xmas_ttest_hats_phoenix') && !Q.canTake(low.ch, 'xmas_ttest_hats_phoenix') && !Q.canTake(a.ch, 'xmas_ttest_mail_phoenix'), 'in season a level 20 rider can take the quest; a level 4 rider can\'t, and the chain waits for its first part');
D.CAL_NOW = at(2026, 8, 10); ok(!Q.canTake(a.ch, 'xmas_ttest_hats_phoenix'), 'out of season it isn\'t offered'); D.CAL_NOW = at(2026, 12, 20);
CMD.accept(w, a, { q: 'xmas_ttest_hats_phoenix' }); ok(a.ch.quests.xmas_ttest_hats_phoenix, 'the rider takes it from the host');
// creatures in costume
const tys = Object.keys(D.MOBS).filter(t => { const d = D.MOBS[t]; return d.lvl && d.lvl[0] >= 15 && d.lvl[0] <= 25 && !d.boss && !d.elite && !d.rare && !d.critter && !d.named; });
const spawnAt = (ty, lvl) => { const m = w.spawnMob(ty, a.map, 0, a.x + 30, a.z + 30); m.lvl = lvl || 20; return m; };
const pool = []; for (let i = 0; i < 400 && pool.length < 400; i++) pool.push(spawnAt(tys[i % tys.length]));
const dressed = pool.filter(m => D.costumeOf(m)), plain = pool.filter(m => !D.costumeOf(m));
const share = dressed.length / pool.length;
ok(share > 0.17 && share < 0.33, 'about a quarter of ordinary creatures dress up (' + Math.round(share * 100) + '% of ' + pool.length + ')');
const killBy = (m, p) => { m.tag = 'u' + p.id; m.hp = 1; w.kill(m, p); };
const st = () => a.ch.quests.xmas_ttest_hats_phoenix[0] || 0;
killBy(plain[0], a); ok(st() === 0, 'a creature without a costume doesn\'t count');
const lowLvl = dressed.find(m => true); lowLvl.lvl = 9; killBy(lowLvl, a); ok(st() === 0, 'nor one more than 8 levels below the rider');
killBy(dressed[1], a); killBy(dressed[2], a); killBy(dressed[3], a);
ok(st() === 3 && Q.complete(a.ch, 'xmas_ttest_hats_phoenix') && (msgs[a.id] || []).some(t => /complete\. Return to Christmas Host/.test(t)), 'creatures in costume count, and the quest says where to turn in');
const xp0 = a.ch.xp, lvl0 = a.ch.lvl, mo0 = a.ch.money;
CMD.turnin(w, a, { q: 'xmas_ttest_hats_phoenix' });
const want = D.holidayXp(D.QUESTS.xmas_ttest_hats_phoenix, lvl0), gotMo = a.ch.money - mo0;
ok(a.ch.qdone.xmas_ttest_hats_phoenix && (a.ch.lvl > lvl0 || a.ch.xp - xp0 >= want) && gotMo === D.holidayMoney(D.QUESTS.xmas_ttest_hats_phoenix, lvl0), 'turning in pays experience and money for the rider\'s level (' + want + ' XP before bonuses, ' + D.money(gotMo) + ')');
ok(D.holidayXp(D.QUESTS.xmas_ttest_hats_phoenix, 50) > D.holidayXp(D.QUESTS.xmas_ttest_hats_phoenix, 10) * 3 && Math.abs(D.holidayXp(D.QUESTS.xmas_ttest_mail_phoenix, 20) - 2 * D.holidayXp(D.QUESTS.xmas_ttest_hats_phoenix, 20)) <= 1, 'a level 50 rider earns more than a level 10 one; the multipliers apply');
// the chain: a delivery to the next capital and a drop from any creature, with a gift
CMD.accept(w, a, { q: 'xmas_ttest_mail_phoenix' }); ok(a.ch.quests.xmas_ttest_mail_phoenix, 'the second part opens');
killBy(plain[1], a); killBy(plain[2], a); ok(a.ch.quests.xmas_ttest_mail_phoenix[1] === 2, 'who: any counts every creature for the drop');
const next = host(CAPS[(CAPS.indexOf('phoenix') + 1) % CAPS.length]); goTo(a, next); CMD.talk(w, a, { id: next.id });
ok(a.ch.quests.xmas_ttest_mail_phoenix[0] === 1, 'talking to the next capital\'s host makes the delivery');
goTo(a, host('phoenix')); const bags0 = JSON.stringify(a.ch.bags); CMD.turnin(w, a, { q: 'xmas_ttest_mail_phoenix' });
ok(a.ch.qdone.xmas_ttest_mail_phoenix && JSON.stringify(a.ch.bags) !== bags0 && a.ch.bags.some(it => it.id === 'coffee'), 'the finale gives its gift too');
// emotes: at different riders and at the host; a daily
const b = mk(20), c = mk(20); goTo(b, host('phoenix')); goTo(c, host('phoenix'));
CMD.accept(w, a, { q: 'xmas_ttest_carol_phoenix' });
const em = (p, k, t) => { w.t += 2; CMD.emote(w, p, { k, t: t.id }); };
em(a, 'cheer', b); em(a, 'cheer', b);
ok(a.ch.quests.xmas_ttest_carol_phoenix[0] === 1 && /already/.test((msgs[a.id] || []).slice(-1)[0]), 'each rider counts once for an emote objective');
em(a, 'cheer', c); em(a, 'bow', host('nyc') || host('phoenix'));
em(a, 'bow', host('phoenix'));
ok(Q.complete(a.ch, 'xmas_ttest_carol_phoenix'), 'cheering two riders and bowing to the host finishes it');
CMD.turnin(w, a, { q: 'xmas_ttest_carol_phoenix' });
ok(!a.ch.qdone.xmas_ttest_carol_phoenix && !Q.canTake(a.ch, 'xmas_ttest_carol_phoenix') && D.DAILY.xmas_ttest_carol_phoenix, 'a daily is done for today and comes back tomorrow');
// costumes: the same answer every time, by rank
const boss = Object.keys(D.MOBS).filter(t => D.MOBS[t].boss).slice(0, 20), crit = Object.keys(D.MOBS).find(t => D.MOBS[t].critter);
ok(boss.every((t, i) => D.costumeOf({ id: 9000 + i, ty: t })), 'every boss dresses up (' + boss.length + ' tried)');
ok(!crit || !D.costumeOf({ id: 1, ty: crit }), 'critters never do');
const elites = Object.keys(D.MOBS).filter(t => D.MOBS[t].elite && !D.MOBS[t].boss && !D.MOBS[t].rare && !D.MOBS[t].named && !D.MOBS[t].critter);
let eN = 0; for (let i = 0; i < 600; i++) if (D.costumeOf({ id: 20000 + i, ty: elites[i % elites.length] })) eN++;
ok(eN / 600 > 0.5 && eN / 600 < 0.7, 'about six elites in ten dress up (' + Math.round(eN / 6) + '%)');
const same = pool.slice(0, 50).every(m => JSON.stringify(D.costumeOf(m)) === JSON.stringify(D.costumeOf({ i: m.id, ty: m.ty })));
ok(same, 'the server and the page (which knows a creature by its id and kind) pick the same piece');
const hum = Object.keys(D.MOBS).find(t => D.MOBS[t].model === 'human' && D.MOBS[t].boss), wolf = Object.keys(D.MOBS).find(t => D.MOBS[t].model === 'wolf' && D.MOBS[t].boss), ghost = Object.keys(D.MOBS).find(t => D.MOBS[t].model === 'wraith' && D.MOBS[t].boss);
const ch1 = D.costumeOf({ id: 5, ty: hum }), ch2 = D.costumeOf({ id: 5, ty: wolf }), ch3 = D.costumeOf({ id: 5, ty: ghost });
ok(ch1.body === 'human' && D.HOLIDAY_PACKS.xmas.costumes.pieces.human.includes(ch1.piece) && ch2.body === 'beast' && D.HOLIDAY_PACKS.xmas.costumes.pieces.beast.includes(ch2.piece) && ch3.body === 'float', 'pieces suit the body: a person (' + ch1.piece + '), an animal (' + ch2.piece + '), a ghost (' + ch3.piece + ')');
const day1 = D.costumeOf({ id: 77, ty: hum }, at(2026, 12, 20)), day2 = [21, 22, 23, 24, 26, 27].map(d => D.costumeOf({ id: 77, ty: hum }, at(2026, 12, d)).piece);
ok(day2.some(p => p !== day1.piece), 'what a creature wears changes from day to day');
ok(D.costumeOf({ id: 77, ty: hum }, at(2026, 10, 30)).pack === 'hallows' && D.costumeOf({ id: 77, ty: hum }, at(2027, 2, 14)).pack === 'valentine' && D.costumeOf({ id: 77, ty: hum }, at(2026, 7, 4)).pack === 'july4' && !D.costumeOf({ id: 77, ty: hum }, at(2026, 8, 10)), 'Halloween, Sweethearts\' Day and the Fourth dress creatures in their own pieces; an ordinary day, none');
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
