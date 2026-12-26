// 0.54 to 0.56 the corrupted animals, the folklore creatures and the dungeon elites (node): a blighted ground in every
// region with its own corruption colour and name, every one of the game's 43 animals with a corrupted kind somewhere,
// each corrupted animal tougher than its kind; the folklore creatures each on their own map at their region's levels;
// no new creature in water, in a wall, on contested ground or in a town; every creature in every dungeon an elite, the
// new elite packs inside the rooms, a rare elite in about a third of runs with its own loot; the deeds count; and the
// world runs with everything spawned.
const base = process.argv[2];
const S = require(base + '/shared/sim.js');
const fs = require('fs');
const files = fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z0-9-]+)/)[1]);
for (const f of files) require(base + '/shared/' + f + '.js');
const C = require(base + '/shared/content.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const w = new World(); const CMD = World.commands;
const mobsOf = (ty) => [...w.ents.values()].filter(e => e.kind === 'mob' && e.ty === ty && !e.inst);
const mapOf = (ty) => { const s = W.SPAWNS.find(s => s[0] === ty); return s ? (s[5] || 'zone') : null; };
const pos = (e) => e.ty + '@' + e.map + ':' + Math.round(e.x) + ',' + Math.round(e.z);
const LV = (map) => (D.REGIONS[map] && D.REGIONS[map].lvl) || [1, 10];
const placed = (ids) => {
  const bad = [];
  for (const id of ids) for (const e of mobsOf(id)) {
    const npc = W.NPCS.filter(n => (n.map || 'zone') === e.map).some(n => Math.hypot(n.x - e.x, n.z - e.z) < 55);
    if (W.deepAt(e.map, e.x, e.z) || W.blocked(e.x, e.z, 0.4, e.map) || (W.contestedAt && W.contestedAt(e.map, e.x, e.z)) || npc) bad.push(pos(e));
  }
  return bad;
};
// ---------------- 0.54 the blight ----------------
console.log('-- the blight');
const SITES = D.BLIGHT_SITES || [];
const WILD = ['zone', 'phoenix', 'hudson', 'pines', 'bayou', 'atchafalaya', 'prairie', 'lakeshore', 'minnesota', 'redriver', 'boundary', 'georgia', 'okefenokee', 'seaislands', 'bowery', 'littleegypt', 'delta', 'tombstone', 'comstock'];
ok(SITES.length >= 19 && WILD.every(m => SITES.some(s => s.map === m)), SITES.length + ' blighted grounds, one in every homeland and wild zone');
ok(SITES.every(s => s.n && s.lore && s.lore.length > 40 && D.BLIGHT_COLOR[s.map] != null && D.BLIGHT_WORD[s.map]), 'each has a name, what the locals say about it, its own corruption colour and its own word for a corrupted animal');
ok(new Set(SITES.map(s => D.BLIGHT_COLOR[s.map])).size >= 13, 'the corruption looks different from region to region (' + new Set(SITES.map(s => D.BLIGHT_COLOR[s.map])).size + ' colours)');
const BL = Object.keys(D.CORRUPTED || {});
ok(BL.every(id => mobsOf(id).length >= 1 && mobsOf(id).every(e => e.map === D.MOBS[id].blight)), 'every corrupted pack is out there on its own map (' + BL.length + ' kinds)');
const badBL = placed(BL); ok(!badBL.length, 'none in water, a wall, a town or on contested ground ' + badBL.join(' '));
const lvBL = BL.filter(id => { const L = D.MOBS[id].lvl, R = LV(D.MOBS[id].blight); return L[0] < R[0] || L[1] > R[1]; }); ok(!lvBL.length, 'each at its region\'s levels ' + lvBL.join(' '));
const SPECIES = fs.readdirSync(base + '/js/beasts').map(f => f.replace('.js', ''));
const corrSp = new Set(Object.values(D.MOBS).filter(m => m.corrupt && m.beast).map(m => m.beast));
const noCorr = SPECIES.filter(sp => !corrSp.has(sp));
ok(SPECIES.length >= 64 && !noCorr.length, 'every one of the ' + SPECIES.length + ' Blender animals has a corrupted kind somewhere ' + noCorr.join(' '));
{ const id = BL[0], e = mobsOf(id)[0], plain = { def: Object.assign({}, D.MOBS[id], { corrupt: 0, hpMul: 1, dmgMul: 1 }), lvl: e.lvl }; w.mobStats(plain);
  ok(e.mhp > plain.mhp * 1.15 && e.dmg > plain.dmg * 1.1, 'a corrupted animal is tougher and meaner than its kind (' + e.mhp + ' against ' + plain.mhp + ' health)'); }
// ---------------- 0.55 the old stories ----------------
console.log('-- the old stories');
const FOLK = D.FOLK || [];
ok(FOLK.length >= 30, FOLK.length + ' folklore creatures');
ok(WILD.every(m => FOLK.some(id => D.FOLK_MAP[id] === m)), 'every homeland and wild zone has creatures out of its own people\'s stories');
ok(FOLK.every(id => mobsOf(id).length >= 1 && mobsOf(id).every(e => e.map === D.FOLK_MAP[id])), 'each is out there on its own map');
const badF = placed(FOLK); ok(!badF.length, 'none in water, a wall, a town or on contested ground ' + badF.join(' '));
const lvF = FOLK.filter(id => { const L = D.MOBS[id].lvl, R = LV(D.FOLK_MAP[id]); return L[0] < R[0] || L[1] > R[1]; }); ok(!lvF.length, 'each at its region\'s levels ' + lvF.join(' '));
const NEW = ['jackalope', 'splintercat', 'gumberoo', 'bloattoad', 'hollowstag', 'gaunt', 'gravebat', 'snallygaster', 'lechuza', 'hoopsnake', 'dustmaw'];
ok(NEW.every(sp => FOLK.some(id => D.MOBS[id].beast === sp)), 'all eleven new Blender creatures appear in the wild');
ok(['feufollet', 'wisp', 'stormwisp', 'jackomylantern'].every(id => D.MOBS[id].model === 'wisp') && D.MOBS.rougarou.beast === 'gaunt', 'the will-o\'-wisps and the Rougarou already in the zones get their new bodies');
ok(D.MOBS.dustmaw.sink > 0 && D.MOBS.dustmaw.elite, 'the Dust Maw is an elite that rears out of the ground');
// ---------------- 0.56 dungeon elites ----------------
console.log('-- dungeon elites');
const DK = Object.keys(D.DUNGEONS);
ok(DK.length >= 9 && DK.includes('toughnut'), DK.length + ' dungeons');
const notElite = []; for (const k of DK) for (const s of D.DUNGEONS[k].spawns) if (!D.MOBS[s[0]].elite) notElite.push(k + ':' + s[0]);
ok(!notElite.length, 'every creature in every dungeon is an elite ' + notElite.join(' '));
ok(DK.every(k => (D.DUNGEON_ADDED[k] || []).length >= 5 && D.DUNGEON_ADDED[k].some(id => D.MOBS[id].beast)), 'every dungeon has packs of elite animals and monsters');
ok(DK.every(k => D.DUNGEON_ADDED[k].some(id => D.MOBS[id].corrupt)) && D.DUNGEON_ELITES.some(id => !D.MOBS[id].corrupt), 'corrupted and plain alike');
const outside = []; for (const k of DK) for (const s of D.DUNGEONS[k].spawns) if (D.DUNGEON_ELITES.includes(s[0]) || D.DUNGEON_RARES.includes(s[0])) if (!W.inRooms(D.DUNGEONS[k].map, s[1], s[2], 0.4)) outside.push(k + ':' + s[0] + '@' + s[1] + ',' + s[2]);
ok(!outside.length, 'every new elite stands inside the rooms ' + outside.join(' '));
const farBoss = []; for (const k of DK) { const d = D.DUNGEONS[k]; const bosses = d.spawns.filter(s => D.MOBS[s[0]].boss); for (const s of d.spawns) if (D.DUNGEON_ELITES.includes(s[0]) && bosses.some(b => Math.hypot(b[1] - s[1], b[2] - s[2]) < 10)) farBoss.push(k + ':' + s[0]); }
ok(!farBoss.length, 'and clear of the bosses, so a pack doesn\'t join a boss fight ' + farBoss.join(' '));
{ const id = D.DUNGEON_ELITES[0], L = D.MOBS[id].lvl[0], a = { def: D.MOBS[id], lvl: L }, b = { def: Object.assign({}, D.MOBS[id], { elite: 0 }), lvl: L }; w.mobStats(a); w.mobStats(b);
  ok(a.mhp >= b.mhp * 2.5 && a.dmg >= b.dmg * 1.5, 'an elite has two and a half times the health and hits half again as hard (' + a.mhp + ' against ' + b.mhp + ')'); }
ok(D.DUNGEON_RARES.length === 8 && D.DUNGEON_RARES.every(id => D.MOBS[id].rare && D.MOBS[id].elite && D.NAMED[id] && D.NAMED[id].items.length >= 2), 'a rare elite in every dungeon, each with pieces of its own loot (0.59: and one each for the new Callings)');
// in how many runs does the rare elite turn up?
{ let runs = 0, seen = 0;
  for (let i = 0; i < 30; i++) {
    const ch = w.newChar('warden', 'Runner' + i, 'lawman'); ch.lvl = 20; const p = w.addPlayer(ch, {}); C.makeParty(w, p);
    const k = DK[i % DK.length], d = D.DUNGEONS[k]; p.map = d.zone; p.inst = 0;
    const door = [...w.ents.values()].find(e => e.kind === 'obj' && (e.ty === 'door' && e.dun === k));
    let inst = null;
    if (door) { p.x = door.x; p.z = door.z + 1; CMD.talk(w, p, { id: door.id }); inst = p.inst && w.insts.get(p.inst); }
    if (!inst && C.enterDungeon && w.partyOf(p)) inst = C.enterDungeon(w, w.partyOf(p), k);   // 0.63: a posse of one can't use the door
    if (inst) { runs++; if ([...w.ents.values()].some(e => e.kind === 'mob' && e.inst === inst.id && e.def.rare)) seen++; }
    w.ents.delete(p.id);
  }
  ok(runs >= 20 && seen >= Math.round(runs * 0.12) && seen <= Math.round(runs * 0.6), 'the rare elite turns up in some runs and not others (' + seen + ' of ' + runs + ')'); }
// ---------------- kills and deeds ----------------
console.log('-- deeds');
{ const ch = w.newChar('gunslinger', 'Hunter', 'frontiersman'); ch.lvl = 20; const p = w.addPlayer(ch, {});
  let err = null;
  try {
    for (const s of SITES) { const e = mobsOf(s.mobs[0]).find(e => !e.dead); if (!e) continue; p.map = e.map; p.x = e.x + 2; p.z = e.z; e.threat.set(p.id, 10); e.tag = 'e' + p.id; e.inCombat = true; w.kill(e, p); }
    for (const id of FOLK.slice(0, 10)) { const e = mobsOf(id).find(e => !e.dead); if (!e) continue; p.map = e.map; p.x = e.x + 2; p.z = e.z; e.threat.set(p.id, 10); e.tag = 'e' + p.id; e.inCombat = true; w.kill(e, p); }
    for (let i = 0; i < 60; i++) w.tick(0.05);
  } catch (e) { err = e; }
  ok(!err, 'corrupted animals and folklore creatures die without an error' + (err ? ': ' + err.stack : ''));
  const prog = (id) => { const A = D.ACH_BY[id]; return typeof A.how === 'function' ? A.how(ch) : 0; };
  ok(prog('blight_all') === 21, 'Blight Walker counts a corrupted animal put down on every blighted ground (' + prog('blight_all') + ')');
  ok(prog('folk_10') >= 10, 'Tall Tale Teller counts ten different folklore creatures (' + prog('folk_10') + ')');
  ok(['blight_100', 'blight_all', 'folk_10', 'folk_all', 'rare_elites'].every(id => D.ACH_BY[id]), 'the new deeds are in the book'); }
// ---------------- the world runs ----------------
{ let err = null; try { for (let i = 0; i < 400; i++) w.tick(0.05); } catch (e) { err = e; }
  ok(!err, 'the world runs 20 s with every new creature spawned' + (err ? ': ' + err.stack : '')); }
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
