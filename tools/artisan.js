// 0.70 Master rank, the Artisan of WoW (node): trades stop at 200 until Master training at Furnace Creek (level 50, skill
// 190, Expert first for a craft), then climb to 300 by level 60 on the late chapters' hard materials and the Master recipes.
const base = process.argv[2];
const S = require(base + '/shared/sim.js'); const fs = require('fs');
const files = fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z0-9-]+)/)[1]);
for (const f of files) require(base + '/shared/' + f + '.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const w = new World(); const CMD = World.commands;
const msgs = []; const om = w.msg.bind(w); w.msg = (id, t, k) => { msgs.push(t); return om(id, t, k); };
const mk = (lvl) => { const c = w.newChar('warden', 'Art' + lvl, 'settler'); c.lvl = lvl; const p = w.addPlayer(c, {}); p.ch.prof = p.ch.prof || {}; p.ch.money = 1e6; return p; };
const art = [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === 'dv_artisan');
ok(art && art.map === 'deathvalley' && D.REGIONS.deathvalley.svc.dv_artisan, 'Master Artisan Philomena Ashby trains Master at Furnace Creek');
const at = (p) => { p.map = art.map; p.inst = 0; p.x = art.x; p.z = art.z + 2; };
// caps
{ const p = mk(60); p.ch.prof.prospecting = 200; ok(D.profCap(p.ch, 'prospecting') === 200, 'a gathering trade stops at 200 without Master'); }
{ const p = mk(49); p.ch.prof.foraging = 195; at(p); msgs.length = 0; CMD.master(w, p, { p: 'foraging' }); ok(!(p.ch.master && p.ch.master.foraging) && msgs.some(t => /level 50/.test(t)), 'Master needs level 50'); }
{ const p = mk(52); p.ch.prof.foraging = 150; at(p); msgs.length = 0; CMD.master(w, p, { p: 'foraging' }); ok(!(p.ch.master && p.ch.master.foraging) && msgs.some(t => /190/.test(t)), 'and skill 190'); }
{ const p = mk(55); p.ch.prof.smithing = 195; at(p); msgs.length = 0; CMD.master(w, p, { p: 'smithing' }); ok(!(p.ch.master && p.ch.master.smithing) && msgs.some(t => /Expert/.test(t)), 'a craft needs its Expert rank first');
  p.ch.expert = { smithing: 1 }; const m0 = p.ch.money; CMD.master(w, p, { p: 'smithing' }); ok(p.ch.master.smithing && m0 - p.ch.money === D.MASTER.cost, 'then trains for ' + D.money(D.MASTER.cost));
  ok(D.profCap(p.ch, 'smithing') === 210 + 5 * 9, 'the cap climbs with level (' + D.profCap(p.ch, 'smithing') + ' at 55)');
  p.ch.lvl = 60; ok(D.profCap(p.ch, 'smithing') === 300, 'and reaches 300 at level 60');
  CMD.unlearn(w, p, { p: 'smithing' }); ok(!p.ch.master.smithing, 'unlearning a craft forgets its Master rank'); }
{ const p = mk(60); p.ch.prof.foraging = 195; p.x = 0; p.z = 0; p.map = 'zone'; CMD.master(w, p, { p: 'foraging' }); ok(!(p.ch.master && p.ch.master.foraging), 'only at the Master Artisan'); }
// materials to climb on
const req = (map, k) => D.NODE_TYPES[D.REGION_MATS[map][k]].req;
ok(req('comstock', 'o2') === 175 && req('altamaha', 'h2') === 175 && req('deathvalley', 'o1') === 200 && req('deathvalley', 'o2') === 250, 'the Comstock and the Altamaha hold veins and plants of 175, Death Valley of 200 and 250');
ok(['comstock', 'altamaha', 'deathvalley'].every(m => w.nodes.some(n => n.map === m && n.ty === D.REGION_MATS[m].o2)), 'and they are out in the world');
const top = Math.max(...D.MASTER_RECIPES.map(id => (D.RECIPES[id] || D.COOK_RECIPES[id]).s));
ok(D.MASTER_RECIPES.length >= 20 && top >= 290, D.MASTER_RECIPES.length + ' Master recipes, the hardest at ' + top);
for (const pr of ['smithing', 'leather', 'tailoring', 'charmwork', 'lapidary']) { const rs = D.MASTER_RECIPES.filter(id => D.RECIPES[id] && D.RECIPES[id].p === pr).map(id => D.RECIPES[id].s); ok(rs.length >= 3 && Math.max(...rs) + 45 > 300 && Math.min(...rs) <= 225, pr + ' climbs from 200 to 300 on its Master recipes (' + rs.join(', ') + ')'); }
ok(D.MASTER_RECIPES.every(id => { const R = D.RECIPES[id] || D.COOK_RECIPES[id]; return Object.keys(R.m).every(k => D.MATS[k]); }), 'every Master recipe uses materials that exist');
ok(D.MASTER_RECIPES.filter(id => D.RECIPES[id] && D.RECIPES[id].out.gear).every(id => D.RECIPES[id].out.l >= 55), 'Master gear is made for levels 55 to 60');
// a Master can craft at 290 and keeps rising
{ const p = mk(60); p.ch.prof.smithing = 290; p.ch.expert = { smithing: 1 }; p.ch.master = { smithing: 1 };
  const R = D.RECIPES.ms_widowbane; ok(D.profCap(p.ch, 'smithing') > 290 && D.skillChance(290, R.s) > 0, 'Widowbane still teaches a Master Smith at 290'); }
// Tonic Brewing has its Expert rank now
ok(D.PROFS.tonics.expert === 'mabry', 'Tonic Brewing trains Expert with its own teachers, so its tonics past 100 can be brewed');
ok(D.ACH_BY.master_any && D.ACH_BY.master_300, 'two deeds for Master trades');
let err = null; try { for (let i = 0; i < 200; i++) w.tick(0.05); } catch (x) { err = x; } ok(!err, 'the world runs' + (err ? ': ' + err.stack : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
