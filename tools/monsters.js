// 0.52 giants and the monsters of each region (node): every homeland and wild zone has a monster of its own and a
// giant; the giants are single roaming elites, many times a rider's size, with a warning when they rise; two riders who
// fight one both share the kill, the named loot and the deed; a regional monster and a giant can be killed without an
// error; the regional wildlife of 0.51 is still in place; and the world runs with everything spawned.
const base = process.argv[2];
const S = require(base + '/shared/sim.js');
const fs = require('fs');
const files = fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z0-9-]+)/)[1]);
for (const f of files) require(base + '/shared/' + f + '.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const w = new World();
const mobs = (ty) => [...w.ents.values()].filter(e => e.kind === 'mob' && e.ty === ty);
const WILD = ['zone', 'phoenix', 'hudson', 'bayou', 'prairie', 'minnesota', 'georgia', 'pines', 'okefenokee', 'redriver', 'lakeshore', 'atchafalaya', 'bowery', 'seaislands', 'boundary', 'littleegypt', 'delta'];
const RM = D.REGIONAL_MONSTERS || [], GI = D.GIANTS || [];
const mapOf = (ty) => { const s = W.SPAWNS.find(s => s[0] === ty); return s ? (s[5] || 'zone') : null; };
ok(RM.length >= 17, RM.length + ' new regional monsters');
const noMon = WILD.filter(m => !RM.some(ty => mapOf(ty) === m));
ok(!noMon.length, 'every homeland and wild second and third zone has a monster of its own ' + noMon.join(' '));
const badLv = RM.filter(ty => { const R = D.REGIONS[mapOf(ty)], L = D.MOBS[ty].lvl; return R && (L[0] < R.lvl[0] - 1 || L[1] > R.lvl[1]); });
ok(!badLv.length, 'each fits its region\'s levels ' + badLv.join(' '));
const spawned = RM.filter(ty => mobs(ty).length >= 6 && mobs(ty).every(e => e.map === mapOf(ty)));
ok(spawned.length === RM.length, 'every regional monster spawns in a pack on its own map (' + spawned.length + ')');
// the giants
const giantMaps = new Set(GI.map(mapOf));
ok(GI.length >= 16 && ['zone', 'phoenix', 'hudson', 'bayou', 'prairie', 'minnesota', 'georgia', 'pines', 'okefenokee', 'redriver', 'atchafalaya', 'bowery', 'seaislands', 'boundary', 'littleegypt', 'delta'].every(m => giantMaps.has(m)),
  GI.length + ' giants, one in every homeland and wild zone (the Lake Michigan Serpent is the shore\'s own)');
const badG = GI.filter(ty => { const d = D.MOBS[ty]; return !(d.elite && d.wboss && d.named && d.scale >= 3.5 && d.rise && mobs(ty).length === 1 && D.NAMED[ty] && D.NAMED[ty].items.length >= 5); });
ok(!badG.length, 'each giant is a single roaming elite at least three and a half times a rider\'s size, with a warning and named loot ' + badG.join(' '));
const cls = Object.keys(D.CLASSES), badC = GI.filter(ty => cls.some(c => !D.NAMED[ty].items.some(it => it.cls === c)));
ok(!badC.length, 'every Calling can win something from every giant ' + badC.join(' '));
const badT = GI.filter(ty => { const R = D.REGIONS[mapOf(ty)]; return R && D.MOBS[ty].lvl[0] !== R.lvl[1]; });
ok(!badT.length, 'each giant stands at its region\'s top level ' + badT.join(' '));
ok(GI.every(ty => D.ACH_BY['giant_' + ty]) && D.ACH_BY.giant_all, 'a deed for each giant and one for felling them all');
// a fight: two riders take down the Hudson River Serpent
const g = mobs('hudson_serpent')[0];
const mk = (cls, n) => { const c = w.newChar(cls, n, 'cityslicker'); c.lvl = 12; const p = w.addPlayer(c, {}); p.map = g.map; p.inst = 0; p.x = g.x + 3; p.z = g.z + 3; return p; };
const a = mk('warden', 'Ward'), b = mk('gunslinger', 'Gun');
let err = null;
try {
  g.threat.set(a.id, 100); g.threat.set(b.id, 50); g.inCombat = true; a.target = g.id; b.target = g.id;
  for (let i = 0; i < 200; i++) { w.tick(0.05); for (const e of [a, b]) if (e.dead) { e.dead = false; e.hp = e.mhp; } }
  w.damage(a, g, g.hp + 10, 'phys', 'test');
  for (let i = 0; i < 20; i++) w.tick(0.05);
} catch (e) { err = e; }
ok(!err && g.dead, 'the Hudson River Serpent can be fought and killed' + (err ? ': ' + err.stack : ''));
ok([a, b].every(p => p.ch.ach && p.ch.ach.c && p.ch.ach.c['wboss:hudson_serpent'] >= 1), 'both riders share the kill');
ok([a, b].every(p => p.ch.ach && p.ch.ach.done && p.ch.ach.done.giant_hudson_serpent), 'both earn the deed');
// it stays down, then rises with a warning
const msgs = []; const om = w.msg.bind(w); w.msg = (id, txt, k) => { msgs.push(txt); return om(id, txt, k); };
g.deadAt = w.t - D.WBOSS_RESPAWN - 1;
for (let i = 0; i < 400 && g.dead; i++) w.tick(0.05);
ok(!g.dead && msgs.some(t => /coming up out of the Hudson/.test(t)), 'it rises again with its warning once its time is up');
// a regional monster dies cleanly
const r = mobs('gila')[0], h = mk('drifter', 'Hunter'); h.map = r.map; h.x = r.x + 2; h.z = r.z;
err = null; try { r.threat.set(h.id, 10); r.inCombat = true; w.damage(h, r, r.hp + 5, 'phys', 'test'); for (let i = 0; i < 40; i++) w.tick(0.05); } catch (e) { err = e; }
ok(!err && r.dead, 'a Gila monster can be killed' + (err ? ': ' + err.stack : ''));
ok((D.FAUNA || []).length >= 32, 'the regional wildlife of 0.51 is still in place');
err = null; try { for (let i = 0; i < 400; i++) w.tick(0.05); } catch (e) { err = e; }
ok(!err, 'the world runs 20 s with every monster and giant spawned' + (err ? ': ' + err.stack : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
