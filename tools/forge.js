// 0.31 forging and crafting: world-side checks (node)
const base = process.argv[2];
const S = require(base + '/shared/sim.js');
for (const f of ['content','prof','mounts','rep','social','market','pvp','ach','basin','works','loot','cook','calling','town','townsfolk','smith','forge']) require(base + '/shared/' + f + '.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const w = new World(); const CMD = World.commands;
const finish = (p) => { for (let i = 0; i < 80 && (p.cast || (p.craftQ && p.craftQ.left >= 0 && p.cast)); i++) w.tick(0.05); };
const runCasts = (p, n) => { for (let i = 0; i < n; i++) w.tick(0.05); };
const give = (p, id, c) => w.give(p, { k: 'mat', id, n: D.MATS[id].n, c, v: D.MATS[id].v });
const count = (ch, id) => ch.bags.filter(b => b.k === 'mat' && b.id === id).reduce((a, b) => a + b.c, 0);
// recipe coverage
const byP = {}; for (const id in D.RECIPES) { const R = D.RECIPES[id]; (byP[R.p] = byP[R.p] || []).push(R); }
ok(byP.smithing.length >= 25 && byP.leather.length >= 25 && byP.tailoring.length >= 25, 'recipes: smithing ' + byP.smithing.length + ', leatherworking ' + byP.leather.length + ', tailoring ' + byP.tailoring.length);
const covers = (p, at) => D.TYPED.filter(s => !byP[p].some(R => R.out.gear === s && R.out.at === at));
ok(!covers('smithing', 'iron').length, 'smithing makes iron armour for every slot' + (covers('smithing', 'iron').length ? ': missing ' + covers('smithing', 'iron') : ''));
ok(!covers('leather', 'leather').length, 'leatherworking makes leather for every slot' + (covers('leather', 'leather').length ? ': missing ' + covers('leather', 'leather') : ''));
ok(!covers('leather', 'studded').length, 'leatherworking makes studded for every slot' + (covers('leather', 'studded').length ? ': missing ' + covers('leather', 'studded') : ''));
ok(!covers('tailoring', 'cloth').length, 'tailoring makes cloth for every slot' + (covers('tailoring', 'cloth').length ? ': missing ' + covers('tailoring', 'cloth') : ''));
let badMat = []; for (const id in D.RECIPES) for (const m in D.RECIPES[id].m) if (!D.MATS[m]) badMat.push(id + ':' + m);
ok(!badMat.length, 'every recipe material exists' + (badMat.length ? ': ' + badMat.join(',') : ''));
ok(Object.keys(D.RECIPES).filter(id => D.RECIPES[id].out.q === 3).every(id => D.RECIPES[id].plan && !D.RECIPES[id].pc), 'epic recipes need Plans that only drop');
// trainers in the world
for (const t of ['pruitt', 'kettle', 'navarro']) ok([...w.ents.values()].some(e => e.kind === 'npc' && e.ty === t), t + ' is in the world');
// learn tailoring, craft cloth
const ch = w.newChar('hexer', 'Stitch'); ch.lvl = 8; ch.money = 100000; const p = w.addPlayer(ch, {});
const at = (ty) => { const n = [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === ty); p.map = n.map; p.inst = 0; p.x = n.x; p.z = n.z + 2; return n; };
at('pruitt'); CMD.learn(w, p, { p: 'tailoring' }); ok(ch.prof.tailoring === 1, 'Clementine Pruitt teaches Tailoring');
give(p, 'linen', 20); CMD.craft(w, p, { r: 'c_wrist', n: 3 }); runCasts(p, 160);
const cuffs = ch.bags.filter(b => b.k === 'gear' && /Linen Cuffs/.test(b.n));
ok(cuffs.length === 3 && cuffs[0].at === 'cloth' && cuffs[0].crafted === 'Stitch' && cuffs[0].bind === 'boe', 'Create x3 makes three cloth cuffs, signed by the maker (' + cuffs.length + ')');
ok(count(ch, 'linen') === 11 && ch.prof.tailoring > 1, 'materials used and skill rises (' + ch.prof.tailoring + ')');
// a queue stops when materials run out
CMD.craft(w, p, { r: 'c_wrist', n: 20 }); runCasts(p, 400); ok(count(ch, 'linen') < 3 && !p.craftQ, 'a long queue stops cleanly when the linen runs out');
// plan recipes are locked
ch.prof.tailoring = 160; ch.expert = { tailoring: 1 }; give(p, 'ashweave', 20); give(p, 'haint', 3);
CMD.craft(w, p, { r: 'c_arobe' }); runCasts(p, 60); ok(!ch.bags.some(b => /Emberwarden/.test(b.n || '')), 'a Plans recipe can\'t be made before it is learned');
ch.lvl = 17; at('navarro'); const m0 = ch.money; CMD.buyPlan(w, p, { r: 'c_arobe' });
const pi = ch.bags.findIndex(b => b.k === 'plan' && b.id === 'c_arobe'); ok(pi >= 0 && m0 - ch.money === D.RECIPES.c_arobe.pc, 'Ines Navarro sells the pattern for ' + D.money(D.RECIPES.c_arobe.pc));
CMD.readPlan(w, p, { i: pi }); ok(ch.plans && ch.plans.c_arobe && !ch.bags.some(b => b.k === 'plan'), 'reading the pattern teaches it and uses it up');
CMD.craft(w, p, { r: 'c_arobe' }); runCasts(p, 60); const robe = ch.bags.find(b => /Emberwarden Robe/.test(b.n || ''));
ok(robe && robe.q >= 2 && robe.l === 17 && robe.at === 'cloth', 'then the Emberwarden Robe can be made: rare, level 17 cloth');
CMD.buyPlan(w, p, { r: 'c_hrobe' }); ok(!ch.bags.some(b => b.k === 'plan' && b.id === 'c_hrobe'), 'epic patterns are not for sale');
// skill caps and Expert
const c2 = w.newChar('warden', 'Anvil'); c2.lvl = 10; c2.money = 100000; const q = w.addPlayer(c2, {});
const at2 = (ty) => { const n = [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === ty); q.map = n.map; q.inst = 0; q.x = n.x; q.z = n.z + 2; return n; };
at2('bess'); CMD.learn(w, q, { p: 'smithing' }); c2.prof.smithing = 100;
ok(D.profCap(c2, 'smithing') === 100 && D.profCap(c2, 'prospecting') === 100, 'level 10: crafts and gathering stop at 100');
c2.lvl = 15; ok(D.profCap(c2, 'smithing') === 100 && D.profCap(c2, 'prospecting') === 150, 'level 15: gathering goes to 150, crafts wait for Expert');
CMD.expert(w, q, { p: 'smithing' }); ok(!c2.expert || !c2.expert.smithing, 'Expert must be trained in Cinder Gap');
at2('kettle'); const m1 = c2.money; CMD.expert(w, q, { p: 'smithing' });
ok(c2.expert && c2.expert.smithing && m1 - c2.money === D.EXPERT.cost && D.profCap(c2, 'smithing') === 150, 'Josiah Kettle trains Expert Smithing: cap 150 at level 15');
c2.lvl = 20; ok(D.profCap(c2, 'smithing') === 200, 'and 200 at level 20');
// smithing needs the forge
give(q, 'copper', 20); at2('kettle'); q.x += 40; CMD.craft(w, q, { r: 's_bracers' }); runCasts(q, 60);
ok(!c2.bags.some(b => /Copper Bracers/.test(b.n || '')), 'smithing away from a forge does nothing');
const fg = D.STATIONS.find(s => s.map === 'basin'); q.map = 'basin'; q.x = fg.x; q.z = fg.z + 2.5; CMD.craft(w, q, { r: 's_bracers' }); runCasts(q, 60);
const br = c2.bags.find(b => /Copper Bracers/.test(b.n || '')); ok(br && br.at === 'iron', 'at the Cinder Gap forge: iron Copper Bracers');
// weapons for another class, shields for wardens
give(q, 'brimiron', 30); give(q, 'silver', 10); c2.prof.smithing = 140;
CMD.craft(w, q, { r: 's_bweapon', cls: 'gunslinger' }); runCasts(q, 60);
const gw = c2.bags.find(b => b.s === 'weapon' && b.crafted === 'Anvil'); ok(gw && gw.wc === 'gunslinger' && /Brimstone/.test(gw.n) && !/Weapon/.test(gw.n), 'a warden can forge a gunslinger\'s weapon: ' + (gw && gw.n));
give(q, 'hide', 4); c2.prof.smithing = 40; CMD.craft(w, q, { r: 's_shield' }); runCasts(q, 60);
const sh = c2.bags.find(b => b.oh === 'shield' && b.crafted === 'Anvil'); ok(sh && sh.n === 'Copper Door Shield', 'smiths make shields');
// Saltlick forge position is reachable and its pieces don't block Bess
const sf = D.STATIONS.find(s => s.map === 'zone'); ok(!W.blocked(sf.x, sf.z + 2.6, 0.4, 'zone') && !W.blocked(24, 96, 0.4, 'zone'), 'there is room to stand at the Saltlick forge and around Bess');
const lamps = (W.STREETLAMPS || []).filter(l => Math.hypot(l.x - sf.x, l.z - sf.z) < 4); ok(!lamps.length, 'no street lamp inside the forge yard');
// basin gathering
const bn = w.nodes.filter(n => n.ty === 'brimiron'); ok(bn.length === 20 && bn.every(n => n.map === 'basin'), '20 Brimstone Iron veins in the basin, none in the Reach');
ok(!w.nodes.some(n => n.map === 'zone' && n.ty === 'brimiron'), 'the Reach has no basin veins');
const c3 = w.newChar('drifter', 'Pick'); c3.lvl = 14; const r = w.addPlayer(c3, {});
const v = bn[0]; r.map = 'basin'; r.inst = 0; r.x = v.x + 1; r.z = v.z; c3.prof = { prospecting: 50, foraging: 1, skinning: 1 };
CMD.talk(w, r, { id: v.id }); ok(!r.cast, 'Brimstone Iron needs Prospecting 90');
const calm = () => { for (const m of w.ents.values()) if (m.kind === 'mob' && m.map === 'basin' && !m.dead) { m.dead = true; m.hp = 0; m.deadAt = w.t; m.loot = { money: 1, items: [], who: [] }; } r.combat = 0; };
c3.prof.prospecting = 95; let haint = 0, iron = 0;
for (let i = 0; i < 60; i++) { calm(); v.on = true; r.cast = null; CMD.talk(w, r, { id: v.id }); runCasts(r, 60); }
iron = count(c3, 'brimiron'); haint = count(c3, 'haint');
ok(iron > 60 && haint > 0, 'mining it gives Brimstone Iron (' + iron + ') and now and then Haint Coal (' + haint + ')');
// skinning basin beasts
const hh = [...w.ents.values()].find(e => e.kind === 'mob' && e.ty === 'hellhound');
calm(); hh.dead = true; hh.hp = 0; hh.deadAt = w.t; hh.skinned = false; hh.lootedBy = [r.id]; r.x = hh.x + 1; r.z = hh.z; r.map = hh.map; c3.prof.skinning = 40;
CMD.skin(w, r, { id: hh.id }); ok(!r.cast, 'basin beasts need Skinning 75');
c3.prof.skinning = 80; CMD.skin(w, r, { id: hh.id }); runCasts(r, 60); ok(count(c3, 'ashhide') >= 1, 'then they give Ashback Hide');
// cloth drops
let lin = 0, ash = 0;
const bandit = [...w.ents.values()].find(e => e.kind === 'mob' && e.def.kind === 'human' && e.lvl < 11);
const cult = [...w.ents.values()].find(e => e.kind === 'mob' && e.ty === 'cultist');
for (let i = 0; i < 100; i++) for (const m of [bandit, cult]) { m.tag = 'e' + r.id; r.map = m.map; r.x = m.x; r.z = m.z; m.loot = null; w.reward(m, r); if (m.loot) for (const it of m.loot.items) { if (it.id === 'linen') lin++; if (it.id === 'ashweave') ash++; } }
ok(lin > 20 && ash > 20, 'outlaws drop Homespun Linen (' + lin + '/100) and the Ashfall folk drop Ashweave (' + ash + '/100)');
// me state
const me = {}; for (const h of World.meHooks) h(w, q, me); ok(me.caps && me.caps.smithing === 200 && me.expert.smithing === 1, 'the page is told skill caps and Expert ranks');
// unlearning forgets Expert and plans
CMD.unlearn(w, p, { p: 'tailoring' }); ok(!ch.expert.tailoring && !(ch.plans || {}).c_arobe, 'unlearning a craft forgets its Expert rank and patterns');
let err = null; try { for (let i = 0; i < 300; i++) w.tick(0.05); } catch (x) { err = x; } ok(!err, 'the world runs 15 s with forging' + (err ? ': ' + err.stack : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
