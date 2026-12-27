// 0.59 the Union and the Confederacy (node): eight Callings, four of them gated to a side; any Personage rides for either
// side; Soldiers start in their side's own homeland, the Mad Scientist and the Lamplighter in their Personage's; the
// four new maps (Gettysburg, Washington City, the Wilderness, Richmond) with their quests, creatures, guards, trainers,
// banks, rail and reputation; who can fight whom (flagged riders on contested ground, intruders on the other side's
// ground, never in the open cities, never your own side); guards that leave their own side alone and go after the
// other; the other side's people won't deal with you; posses, gangs and chat stay on one side; the train behind enemy
// lines from level 15; side reputations answer only to their own riders; every named foe drops something for every
// Calling; and WoW's heroic scale in the walk-in buildings.
const base = process.argv[2];
const S = require(base + '/shared/sim.js');
const fs = require('fs');
const files = fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z0-9-]+)/)[1]);
for (const f of files) require(base + '/shared/' + f + '.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const w = new World(); const CMD = World.commands;
const run = (n, dt) => { for (let i = 0; i < n; i++) w.tick(dt || 0.1); };
const msgs = {}; const m0 = w.msg.bind(w); w.msg = (id, t, k) => { (msgs[id] = msgs[id] || []).push(t); return m0(id, t, k); };
let seq = 0;
const mk = (cls, side, lvl, map, x, z, race) => { const ch = w.newChar(cls, 'R' + (++seq), race || 'frontiersman', side); ch.lvl = lvl || 10; const p = w.addPlayer(ch, {}); if (map) { p.map = map; p.inst = 0; } if (x !== undefined) { p.x = x; p.z = z; } return p; };
const npc = (id) => [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === id);
const mobsOn = (map) => [...w.ents.values()].filter(e => e.kind === 'mob' && e.map === map);
const MAPS = ['gettysburg', 'washington', 'wilderness', 'richmond'];

// ---------------- the Callings ----------------
ok(D.CLASS_LIST.length === 8 && ['usoldier', 'csoldier', 'madsci'].every(c => D.CLASS_LIST.includes(c)), 'eight Callings: ' + D.CLASS_LIST.join(', '));
ok(D.CLASSES.usoldier.side === 'union' && D.CLASSES.madsci.side === 'union' && D.CLASSES.csoldier.side === 'confed' && D.CLASSES.lamplighter.side === 'confed', 'the Union Soldier and the Mad Scientist ride for the Union, the Confederate Soldier and the Lamplighter for the Confederacy');
const gated = D.CLASS_LIST.filter(c => D.CLASSES[c].side); ok(gated.length === 4, 'and only those four are gated to a side');
ok(['warden', 'gunslinger', 'hexer', 'drifter'].every(c => D.sideOk(c, 'union') && D.sideOk(c, 'confed')) && !D.sideOk('lamplighter', 'union') && !D.sideOk('madsci', 'confed'), 'the other Callings may serve either side');
ok(['usoldier', 'csoldier', 'madsci'].every(c => D.CLASS_ABILITIES[c] && D.CLASS_ABILITIES[c].length >= 7 && D.TALENTS[c] && D.TALENTS[c].length >= 5 && (D.WEAPONS[c] || []).length >= 3), 'each new Calling has its abilities, talents and weapons');
// any Personage, either side
const races = Object.keys(D.RACES);
ok(races.every(r => { const a = w.newChar('gunslinger', 'Ga' + r, r, 'union'), b = w.newChar('drifter', 'Gb' + r, r, 'confed'); return a.side === 'union' && b.side === 'confed'; }), 'every Personage (' + races.length + ') can ride for the Union or the Confederacy');
ok(w.newChar('lamplighter', 'Lx', 'cityslicker', 'union').side === 'confed' && w.newChar('madsci', 'Mx', 'administrator', 'confed').side === 'union', 'a gated Calling always takes its own side, whatever is asked');
// where they start
const us = mk('usoldier', null, 1, null, undefined, undefined, 'settler'), cs = mk('csoldier', null, 1, null, undefined, undefined, 'outlaw');
ok(us.map === 'gettysburg' && W.areaName(us.map, us.x, us.z) === 'Camp Reynolds', 'a Union Soldier musters in at Camp Reynolds, Gettysburg (' + us.map + ')');
ok(cs.map === 'wilderness' && W.areaName(cs.map, cs.x, cs.z) === 'Camp Ellwood', 'a Confederate Soldier musters in at Camp Ellwood in the Wilderness (' + cs.map + ')');
const ms = mk('madsci', null, 1, null, undefined, undefined, 'cityslicker'), ll = mk('lamplighter', null, 1, null, undefined, undefined, 'lawman');
ok(ms.map === D.startMapFor('cityslicker') && ll.map === D.startMapFor('lawman'), 'the Mad Scientist and the Lamplighter start in their Personage\'s homeland (' + ms.map + ', ' + ll.map + ')');
for (const e of [us, cs, ms, ll]) w.ents.delete(e.id);

// ---------------- the four maps ----------------
ok(MAPS.every(m => D.REGIONS[m]), 'the four maps exist');
ok(D.SIDE_GROUND.gettysburg === 'union' && D.SIDE_GROUND.washington === 'union' && D.SIDE_GROUND.wilderness === 'confed' && D.SIDE_GROUND.richmond === 'confed', 'two are Union ground and two Confederate');
ok(D.REGIONS.gettysburg.lvl.join() === '1,10' && D.REGIONS.wilderness.lvl.join() === '1,10' && D.REGIONS.washington.capital && D.REGIONS.richmond.capital && D.REGIONS.washington.lvl.join() === '10,13', 'a level 1 to 10 homeland and a level 10 to 13 capital for each side');
ok(D.SIDES.union.capital === 'washington' && D.SIDES.confed.capital === 'richmond' && D.SIDES.union.start === 'gettysburg' && D.SIDES.confed.start === 'wilderness', 'D.SIDES names them');
for (const m of MAPS) {
  const R = D.REGIONS[m], mobs = mobsOn(m), bad = mobs.filter(e => W.blocked(e.spawn.x, e.spawn.z, 0.4, m) || W.deepAt(m, e.spawn.x, e.spawn.z));
  const npcs = W.NPCS.filter(n => n.map === m), nb = npcs.filter(n => (!n.inside && W.blocked(n.x, n.z, 0.3, m)) || W.deepAt(m, n.x, n.z));   // (people moved inside a building on purpose are checked in tools/indoors.js)
  ok(!bad.length && !nb.length, R.n + ': ' + mobs.length + ' creatures and ' + npcs.length + ' people, none in walls or deep water ' + bad.concat(nb).map(e => (e.ty || e.id) + '@' + Math.round(e.x) + ',' + Math.round(e.z)).join(' '));
  const qs = R.order, missing = qs.filter(id => { const Q = D.QUESTS[id]; return !Q || !npc(Q.giver) || Q.obj.some(o => (o.k === 'kill' || o.k === 'drop') && o.mobs.some(t => !mobsOn(m).some(e => e.ty === t))); });
  ok(qs.length >= 8 && !missing.length, R.n + ': ' + qs.length + ' quests, every giver and creature there ' + missing.join(' '));
  const lv = mobs.filter(e => !e.def.guard && !e.def.critter && (e.lvl < R.lvl[0] - 1 || e.lvl > R.lvl[1]));
  ok(!lv.length, R.n + ': every creature is level ' + R.lvl.join(' to ') + ' (critters are level 1) ' + lv.map(e => e.ty + ':' + e.lvl).join(' '));
  ok(mobs.filter(e => e.def.guard === D.SIDE_GROUND[m]).length >= 5, R.n + ': provost guards of its own side (' + mobs.filter(e => e.def.guard).length + ')');
  ok(D.CALLING_TRAINERS.some(T => T.map === m), R.n + ': a mentor of every Calling');
  ok(W.PICKUPS.filter(p => p[5] === m).every(p => !W.deepAt(m, p[1], p[2]) && !W.blocked(p[1], p[2], 0.4, m)), R.n + ': quest pickups lie on open ground');
  const st = W.STARTS[m]; ok(!W.blocked(st.x, st.z, 0.5, m) && !W.deepAt(m, st.x, st.z), R.n + ': you arrive on open ground (' + W.areaName(m, st.x, st.z) + ')');
}
ok(D.REGIONS.gettysburg.mobs.gb_groundhog.critter && D.REGIONS.wilderness.mobs.wd_turtle.critter, 'each homeland has its critter, as in WoW');
ok(D.BANKERS.includes('dc_bank') && D.BANKERS.includes('ric_bank') && D.AUCTIONEERS.includes('dc_market') && D.AUCTIONEERS.includes('ric_exch'), 'each capital has its bank and its trading board');
ok(D.STATIONS.filter(s => s.k === 'forge' && MAPS.includes(s.map)).length === 4, 'a forge on each map');
ok(D.REGION_MATS.gettysburg && D.REGION_MATS.wilderness && W.NODES.filter(n => n[5] === 'gettysburg').every(n => D.NODE_TYPES[n[0]] && D.NODE_TYPES[n[0]].reg === 'gettysburg'), 'Adams County and the Wilderness gather their own ore, herbs and cloth');
// the quest chain from muster to the capital
{ const p = mk('usoldier', 'union', 1, 'gettysburg'); const ch = p.ch; const goTo = (id) => { const n = npc(id); p.x = n.x + 1; p.z = n.z; };
  goTo('gb_captain'); CMD.accept(w, p, { q: 'gb_muster' }); ok(ch.quests.gb_muster, 'Captain Hale sends a new soldier to the Colonel');
  goTo('gb_mentor'); CMD.talk(w, p, { id: npc('gb_mentor').id }); run(2);
  ok(ch.qdone && ch.qdone.gb_muster || (ch.quests.gb_muster && ch.quests.gb_muster.done), 'and talking to her finishes it');
  ch.lvl = 9; goTo('gb_station'); CMD.accept(w, p, { q: 'gb_capital' }); CMD.rail(w, p, { to: 'washington' }); ok(p.map === 'washington', 'the train runs from Gettysburg to Washington City');
  goTo('dc_station'); ch.lvl = 12; CMD.rail(w, p, { to: 'nyc' }); ok(p.map === 'nyc', 'and on to the open cities');
  goTo('nyc_station'); CMD.rail(w, p, { to: 'washington' }); ok(p.map === 'washington', 'and back');
  goTo('dc_station'); CMD.rail(w, p, { to: 'richmond' }); ok(p.map === 'washington' && msgs[p.id].some(t => /behind Confederacy lines/.test(t) || /under level 15/.test(t)), 'no train to Richmond for a Union rider under level 15');
  ch.lvl = 15; CMD.rail(w, p, { to: 'richmond' }); ok(p.map === 'richmond' && msgs[p.id].some(t => /behind Confederacy lines/.test(t)), 'at 15 the train carries you behind the lines, with a warning');
  // the other side's people won't deal with you, and their guards come for you
  const n = npc('ric_inn'); p.x = n.x + 1; p.z = n.z; CMD.talk(w, p, { id: n.id }); ok(msgs[p.id].some(t => /won't deal with a Yankee/.test(t)), 'Richmond\'s innkeeper won\'t deal with a Yankee');
  const g = mobsOn('richmond').find(e => e.def.guard === 'confed'); p.x = g.x + 6; p.z = g.z; p.hp = p.mhp; run(15);
  ok(g.threat.has(p.id) || p.hp < p.mhp || p.dead, 'and a Confederate provost guard goes after him');
  w.ents.delete(p.id); }
// guards leave their own side alone
{ const p = mk('csoldier', 'confed', 12, 'richmond'); const g = mobsOn('richmond').find(e => e.def.guard === 'confed' && !e.inCombat); p.x = g.x + 4; p.z = g.z; run(8);
  ok(!g.threat.has(p.id) && !w.hostile(g, p) && w.hostile(g, mk('gunslinger', 'union', 12, 'richmond', g.x + 30, g.z + 30)), 'guards leave their own side alone and are hostile to the other'); w.ents.delete(p.id); }

// ---------------- who can fight whom ----------------
{ const C0 = (W.CONTESTED.seaislands || [])[0];
  const a = mk('gunslinger', 'union', 18, 'seaislands', C0.x, C0.z), b = mk('drifter', 'confed', 18, 'seaislands', C0.x + 2, C0.z), c = mk('hexer', 'union', 18, 'seaislands', C0.x - 2, C0.z);
  ok(!w.hostile(a, b), 'unflagged riders of the two sides cannot fight on contested ground'); CMD.warFlag(w, a, {}); CMD.warFlag(w, b, {}); CMD.warFlag(w, c, {});
  ok(w.hostile(a, b) && w.hostile(b, c), 'flagged, they can'); ok(!w.hostile(a, c) && w.friendly(a, c), 'two riders of the same side never can, flagged or not, and can heal each other');
  ok(!w.friendly(a, b), 'nor can you heal the other side'); for (const e of [a, b, c]) w.ents.delete(e.id); }
{ const a = mk('gunslinger', 'union', 12, 'nyc', 0, 0), b = mk('drifter', 'confed', 12, 'nyc', 2, 0); a.ch.flag = 1; b.ch.flag = 1;
  ok(!w.hostile(a, b), 'the open cities are sanctuaries: no fighting in New York, flagged or not'); w.ents.delete(a.id); w.ents.delete(b.id); }
{ const st = W.STARTS.wilderness, a = mk('gunslinger', 'union', 16, 'wilderness', st.x, st.z), b = mk('drifter', 'confed', 16, 'wilderness', st.x + 3, st.z), b2 = mk('hexer', 'confed', 16, 'wilderness', st.x + 5, st.z);
  b.ch.flag = 1; ok(w.hostile(a, b), 'a Union rider in the Wilderness is fair game for flagged Confederates there'); ok(!w.hostile(a, b2), 'though not for an unflagged one');
  for (const e of [a, b, b2]) w.ents.delete(e.id); }
// posses, gangs, chat
{ const a = mk('gunslinger', 'union', 12, 'nyc', 0, 0), b = mk('drifter', 'confed', 12, 'nyc', 2, 0), c = mk('hexer', 'union', 12, 'nyc', 4, 0);
  CMD.invite(w, a, { n: b.name }); ok(msgs[a.id].some(t => /only ride with your own side/.test(t)), 'no posse across the sides');
  w.events.length = 0; World.SLASH.general(w, a, 'Howdy'); const got = w.events.filter(e => e.e === 'chat' && e.k === 'general').map(e => e.to);
  ok(got.includes(c.id) && !got.includes(b.id), 'General chat stays on your own side');
  World.SLASH.w(w, a, b.name + ' hello'); ok(msgs[a.id].some(t => /won't take your letter/.test(t)), 'and so do whispers'); for (const e of [a, b, c]) w.ents.delete(e.id); }
// side reputations
{ const a = mk('drifter', 'confed', 12, 'gettysburg'), b = mk('drifter', 'union', 12, 'gettysburg');
  w.repGain(a, 'gar', 100); w.repGain(b, 'gar', 100); ok((a.ch.rep && a.ch.rep.gar || 0) === D.FACTIONS.gar.start && b.ch.rep.gar === D.FACTIONS.gar.start + 100, 'the Grand Army of the Republic answers only to Union riders');
  w.repGain(a, 'stonewall', 100); ok(a.ch.rep.stonewall === D.FACTIONS.stonewall.start + 100, 'and the Stonewall Brigade to Confederates'); w.ents.delete(a.id); w.ents.delete(b.id); }
// an old rider picks a side once
{ const ch = w.newChar('warden', 'Oldtimer'); delete ch.side; const p = w.addPlayer(ch, {}); ok(!ch.side, 'a rider from before 0.59 has no side yet');
  CMD.chooseSide(w, p, { s: 'confed' }); ok(ch.side === 'confed', 'and picks one'); CMD.chooseSide(w, p, { s: 'union' }); ok(ch.side === 'confed', 'once'); w.ents.delete(p.id); }

// ---------------- loot for every Calling ----------------
const named = Object.keys(D.NAMED).filter(k => D.NAMED[k].items && D.NAMED[k].items.length); const missing = named.filter(k => ['usoldier', 'csoldier', 'madsci'].some(c => !D.NAMED[k].items.some(it => it.cls === c)));
ok(!missing.length, 'every named foe (' + named.length + ') drops something for the Union Soldier, the Confederate Soldier and the Mad Scientist ' + missing.slice(0, 8).join(' '));
const full = named.filter(k => ['warden', 'gunslinger', 'lamplighter', 'hexer', 'drifter'].every(c => D.NAMED[k].items.some(it => it.cls === c)));
ok(full.every(k => D.CLASS_LIST.every(c => D.NAMED[k].items.some(it => it.cls === c))), 'and every foe that dropped for all five old Callings drops for all eight (' + full.length + ')');
ok(['gb_brigadier', 'dc_cat', 'wd_horror', 'ric_vampire'].every(k => D.NAMED[k] && D.MOBS[k].elite), 'the four new bosses are elites with named loot');

// ---------------- heroic scale ----------------
ok(W.HEROIC && W.HEROIC.w === 1.4 && W.HEROIC.d === 1.5 && W.HEROIC.h === 1.5 && W.HEROIC.f === 1.25, 'heroic scale: rooms 1.4 wide and 1.5 deep and tall, furniture 1.25 (' + JSON.stringify(W.HEROIC) + ')');
const halls = []; for (const map in W.HALLS || {}) for (const B of W.HALLS[map]) halls.push(B);
ok(halls.length >= 20 && halls.every(B => B.door && B.door.h >= 3.9 && B.door.w >= 3.5), 'every walk-in door is at least 3.9 tall and 3.5 wide (' + halls.length + ' buildings)');
const saloon = halls.find(B => B.kind === 'saloon'); ok(saloon && saloon.ceil >= 9, 'the saloon ceiling stands ' + (saloon && saloon.ceil) + ' high');

console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
