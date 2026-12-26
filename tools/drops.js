// 0.32 loot tables: world-side checks (node)
const base = process.argv[2];
const S = require(base + '/shared/sim.js');
for (const f of ['content','prof','mounts','rep','social','market','pvp','ach','basin','works','loot','cook','calling','town','townsfolk','smith','forge','drops']) require(base + '/shared/' + f + '.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const w = new World(); const CMD = World.commands;
let norm0 = null; const mob = (ty) => { const m = [...w.ents.values()].find(e => e.kind === 'mob' && e.ty === ty); if (m) return m; norm0 = norm0 || [...w.ents.values()].find(e => e.kind === 'mob' && !e.def.elite && !e.def.boss); return Object.assign({}, norm0, { ty, def: D.MOBS[ty], lvl: D.MOBS[ty].lvl[0], name: D.MOBS[ty].n, id: 990000 + ty.length }); };
const spawnDef = (ty, lvl) => { const m = Object.assign({}, mob('coyote') || [...w.ents.values()].find(e => e.kind === 'mob')); m.ty = ty; m.def = D.MOBS[ty]; m.lvl = lvl; m.name = D.MOBS[ty].n; m.id = 900000 + Math.floor(Math.random() * 1e5); return m; };
const ch = w.newChar('gunslinger', 'Lucky'); ch.lvl = 20; const p = w.addPlayer(ch, {});
const kill = (m, riders) => { m.tag = riders.length > 1 ? null : 'e' + riders[0].id; m.loot = null; if (riders.length > 1) { m.tag = 'p' + riders.party; } w.reward(m, riders[0]); return m.loot; };
// world drops by quality
const norm = mob('coyote') || [...w.ents.values()].find(e => e.kind === 'mob' && !e.def.elite && !e.def.boss);
let n = 0, q = [0, 0, 0, 0, 0], N = 20000;
for (let i = 0; i < N; i++) { norm.tag = 'e' + p.id; p.map = norm.map; p.inst = norm.inst; p.x = norm.x; p.z = norm.z; norm.loot = null; w.reward(norm, p); if (norm.loot) for (const it of norm.loot.items) if (it.k === 'gear') { n++; q[it.q]++; } }
console.log('  ' + N + ' ordinary kills: ' + n + ' gear drops, by quality ' + JSON.stringify(q));
ok(n / N > 0.08 && n / N < 0.14, 'ordinary creatures drop gear about 11% of the time (' + (n / N * 100).toFixed(1) + '%)');
ok(q[0] > q[1] && q[1] > q[2] && q[2] > q[3] && q[3] > 0 && !q[4], 'mostly Common, then Uncommon, a few Rare, a rare world Epic (' + q[3] + ')');
// elites
const el = Object.assign({}, norm, { def: Object.assign({}, norm.def, { elite: true }), ty: 'testelite', name: 'an elite ' + norm.name });
let ne = 0, qe = [0, 0, 0, 0, 0];
for (let i = 0; i < 4000; i++) { el.tag = 'e' + p.id; p.map = el.map; p.inst = el.inst; p.x = el.x; p.z = el.z; el.loot = null; w.reward(el, p); if (el.loot) for (const it of el.loot.items) if (it.k === 'gear') { ne++; qe[it.q]++; } }
ok(ne / 4000 > 0.33 && ne / 4000 < 0.47 && qe[0] === 0 && qe[2] > qe[3] && qe[3] > 0, 'elites (' + el.name + ') drop gear ~40% of the time, Uncommon or better ' + JSON.stringify(qe));
ok(norm.loot === null || (norm.loot.items || []).every(it => it.k !== 'gear' || it.bind === 'boe' || it.q === 0), 'world drops bind when equipped');
// named loot
for (const ty in D.NAMED) ok(!!D.MOBS[ty], 'named loot table ' + ty + ' belongs to ' + (D.MOBS[ty] ? D.MOBS[ty].n : 'NOTHING'));
const a1 = D.namedItem(D.NAMED.foreman.items[1], 10, 3, 'u1'), a2 = D.namedItem(D.NAMED.foreman.items[1], 10, 3, 'u2');
ok(JSON.stringify(a1.st) === JSON.stringify(a2.st) && a1.n === 'Pale Foreman\'s Helm' && a1.at === 'iron' && a1.bind === 'bop' && a1.il === 10 + D.RARITY[2].il + 3, 'a named piece always has the same stats, iron, soulbound, item level ' + a1.il + ' (level 10, Rare, +3 for the dungeon)');
let bad = []; for (const ty in D.NAMED) for (const e of D.NAMED[ty].items) { const it = D.namedItem(e, D.MOBS[ty].lvl[0], D.NAMED[ty].ilb); if (it.n !== e.n || !it.st || !Object.keys(it.st).length || D.cantUse(it, e.cls, 20)) bad.push(e.n); }
ok(!bad.length, 'every named piece builds and its own class can use it' + (bad.length ? ': ' + bad.join(', ') : ''));
const fm = mob('foreman'); let names = new Set(), perKill = [];
for (let i = 0; i < 300; i++) { fm.tag = 'e' + p.id; p.map = fm.map; p.inst = fm.inst; p.x = fm.x; p.z = fm.z; fm.loot = null; w.reward(fm, p); const g = (fm.loot ? fm.loot.items : []).filter(it => it.k === 'gear'); perKill.push(g.length); g.forEach(it => names.add(it.n)); }
ok(perKill.every(c => c === 2) && names.size === D.NAMED.foreman.items.length && [...names].every(nm => D.NAMED.foreman.items.some(e => e.n === nm)), 'the Pale Foreman always drops 2 pieces from his own table, all 8 seen');
const dg = mob('duggan'); dg.tag = 'e' + p.id; p.map = dg.map; p.inst = dg.inst; p.x = dg.x; p.z = dg.z; dg.loot = null; w.reward(dg, p);
ok(dg.loot && dg.loot.items.filter(it => it.k === 'gear').length === 1 && dg.loot.items.find(it => it.k === 'gear').named, 'Black Hat Duggan drops one named piece');
// Works sets and epic plans
const bi = mob('bishop'); let sets = 0, plans = 0, epics = 0, kills = 600;
for (let i = 0; i < kills; i++) { bi.tag = 'e' + p.id; p.map = bi.map; p.inst = bi.inst; p.x = bi.x; p.z = bi.z; bi.loot = null; w.reward(bi, p); for (const it of bi.loot.items) { if (it.set) sets++; if (it.k === 'plan') plans++; if (it.q === 3 && it.named && !it.set) epics++; } }
ok(sets === kills, 'the Brimstone Bishop always drops a Works set piece');
ok(plans / kills > 0.09 && plans / kills < 0.21, 'and epic Plans about 15% of the time (' + plans + '/' + kills + ')');
ok(epics === kills * 2, 'his two named pieces are Epic');
const sp = D.setItem('hellrider', 2); ok(sp.n === 'Hellrider\'s Duster' && sp.at === 'studded' && sp.q === 2 && sp.bind === 'bop' && sp.set === 'hellrider', 'set pieces: Hellrider\'s Duster, studded, Rare, soulbound');
ok(D.EPIC_PLANS().length === 6, 'six epic Plans and Patterns exist');
// set bonuses
const c2 = w.newChar('gunslinger', 'Setty'); c2.lvl = 20; const q2 = w.addPlayer(c2, {});
for (const s of ['head', 'shoulders', 'chest', 'legs']) delete c2.eq[s];
w.recalc(q2); const base0 = { might: q2.st.might, crit: q2.crit, haste: q2.haste };
const pcs = [0, 1, 2, 3].map(i => D.setItem('hellrider', i));
pcs.slice(0, 2).forEach(it => { w.give(q2, it); w.equip(q2, c2.bags.indexOf(it)); });
const own2 = pcs[0].st.might + pcs[1].st.might;
ok(q2.st.might === base0.might + own2 + D.SET_BONUS[2].main, 'two pieces: +14 might on top of their own stats');
pcs.slice(2).forEach(it => { w.give(q2, it); w.equip(q2, c2.bags.indexOf(it)); });
ok(Math.abs(q2.crit - base0.crit - (pcs.reduce((a, it) => a + (it.st.crit || 0), 0) + 4) / 100) < 1e-9 && q2.st.haste >= 4, 'four pieces: +4% crit and +4% haste');
c2.eq.chest.dur = 0; w.recalc(q2); ok(q2.st.haste < 4 + (pcs.reduce((a, it) => a + (it.st.haste || 0), 0)), 'a broken piece stops counting toward the set');
// group rolls
const c3 = w.newChar('warden', 'Tanky'); c3.lvl = 20; const r = w.addPlayer(c3, {});
w.ents.forEach(() => {});
const sl = mob('slagmaster'); for (const e of [p, r]) { e.map = sl.map; e.inst = sl.inst; e.x = sl.x + 2; e.z = sl.z; }
const party = { members: [p.id, r.id], lead: p.id, id: 77 }; w.parties.set(77, party); p.party = 77; r.party = 77;
sl.tag = 'p77'; sl.loot = null; const evs = []; const baseEv = w.ev.bind(w); w.ev = (e) => { evs.push(e); return baseEv(e); };
w.reward(sl, p);
const rolls = [...(w.rolls || new Map()).values()];
ok(rolls.length >= 2 && !(sl.loot && sl.loot.items.some(it => it.k === 'gear' && it.q >= 2)), 'in a posse of two, the boss\'s Rare pieces go to rolls, not the body (' + rolls.length + ' rolls)');
ok(evs.filter(e => e.e === 'roll').length === rolls.length * 2, 'both riders are asked to roll on each');
const R0 = rolls[0], wardenCan = !D.cantUse(R0.it, 'warden', 99), gsCan = !D.cantUse(R0.it, 'gunslinger', 99);
const askP = evs.find(e => e.e === 'roll' && e.to === p.id && e.rid === R0.id); ok(askP && askP.need === (gsCan ? 1 : 0), 'Need is offered only to a class that can use it');
CMD.roll(w, p, { rid: R0.id, k: 'need' }); CMD.roll(w, r, { rid: R0.id, k: 'greed' });
const before = [c3.bags.length, ch.bags.length]; w.tick(0.05);
const winner = gsCan ? ch : (R0.picks[p.id].v >= R0.picks[r.id].v ? ch : c3);
ok(!w.rolls.has(R0.id) && winner.bags.some(it => it.uid === R0.it.uid), 'the roll resolves once both chose, and the item goes to ' + winner.name + (gsCan ? ' (Need beats Greed)' : ' (no Need allowed, so higher Greed)'));
const R1 = rolls[1]; CMD.roll(w, p, { rid: R1.id, k: 'pass' });
for (let i = 0; i < 31 * 20; i++) w.tick(0.05);
ok(!w.rolls.has(R1.id), 'a roll nobody finishes closes after 30 seconds');
const msgs = evs.filter(e => e.e === 'loot' && /wins|passed/.test(e.txt || '')); ok(msgs.length >= 2, 'everyone is told who won');
// full bags send it by post
const sl2 = mob('deacon'); for (const e of [p, r]) { e.map = sl2.map; e.inst = sl2.inst; e.x = sl2.x + 2; e.z = sl2.z; }
sl2.tag = 'p77'; sl2.loot = null; w.reward(sl2, p); const R2 = [...w.rolls.values()][0];
while (c3.bags.length < w.cap(r)) c3.bags.push({ k: 'junk', n: 'x', v: 1 }); let mailed = null; const baseMail = w.sendMail; w.sendMail = (to, from, sub, body, money, item) => { mailed = { to, item }; };
CMD.roll(w, r, { rid: R2.id, k: 'greed' }); CMD.roll(w, p, { rid: R2.id, k: 'pass' }); w.tick(0.05);
ok(mailed && mailed.to === 'Tanky' && mailed.item.uid === R2.it.uid, 'a winner with full bags gets it by post');
w.sendMail = baseMail; c3.bags.length = 0;
// solo: no rolls
const before3 = (w.rolls || new Map()).size; const sl3 = mob('slagmaster'); sl3.tag = 'e' + p.id; sl3.loot = null; p.party = 0; w.reward(sl3, p);
ok(w.rolls.size === before3 && sl3.loot.items.some(it => it.k === 'gear'), 'solo (with hired guns) the loot stays on the body for you');
let err = null; try { for (let i = 0; i < 300; i++) w.tick(0.05); } catch (x) { err = x; } ok(!err, 'the world runs 15 s with the loot tables' + (err ? ': ' + err.stack : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
