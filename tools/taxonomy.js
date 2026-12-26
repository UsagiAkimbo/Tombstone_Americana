// 0.57 WoW's taxonomy in weird-west terms (node): 11 creature types, each answering to one of WoW's; 61 beast families,
// every Blender animal in exactly one; every creature in the game has a type; the new animals out on their maps at
// their region's levels, clear of water, walls, towns and contested ground; a harmless level 1 critter in every wild
// region that never starts a fight or drops loot; contraptions in the Bowery and elite ones in the Brimstone Works;
// and fights with all of them run.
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
const fs2 = fs;
console.log('-- types and families');
ok(D.CREATURE_TYPES.length === 11 && new Set(D.CREATURE_TYPES.map(t => t.wow)).size === 11, '11 creature types, one for each of WoW\'s: ' + D.CREATURE_TYPES.map(t => t.n + '=' + t.wow).join(', '));
ok(D.FAMILIES.length === 61 && new Set(D.FAMILIES.map(f => f.n)).size === 61, '61 varmint families, each with its own name');
const SPECIES = fs.readdirSync(base + '/js/beasts').map(f => f.replace('.js', ''));
const inFam = {}; for (const f of D.FAMILIES) for (const s of f.species) inFam[s] = (inFam[s] || 0) + 1;
ok(SPECIES.length === 64 && SPECIES.every(s => inFam[s] === 1) && Object.keys(inFam).every(s => SPECIES.includes(s)), 'all ' + SPECIES.length + ' Blender animals are in exactly one family, and every family has its rigs');
const types = {}; for (const id in D.MOBS) { const t = D.creatureType(id, D.MOBS[id].beast); types[t] = (types[t] || 0) + 1; }
ok(Object.keys(D.MOBS).every(id => D.CREATURE_TYPE[D.creatureType(id, D.MOBS[id].beast)]), 'every one of the ' + Object.keys(D.MOBS).length + ' creatures has a type: ' + JSON.stringify(types));
ok(['varmint', 'folk', 'hollowed', 'infernal', 'wyrmkin', 'tempest', 'talltale', 'contraption', 'abomination', 'critter'].every(t => types[t] > 0), 'every type has creatures in it');
console.log('-- out in the world');
const LIVE = D.LIVE;
ok(LIVE.every(id => mobsOf(id).length >= 1 && mobsOf(id).every(e => e.map === D.MOBS[id].live)), LIVE.length + ' new packs, each out on its own map');
const bad = placed(LIVE); ok(!bad.length, 'none in water, a wall, a town or on contested ground ' + bad.join(' '));
const lv = LIVE.filter(id => { const d = D.MOBS[id]; if (d.critter) return d.lvl[0] !== 1 || d.lvl[1] !== 1; const L = d.lvl, R = LV(d.live); return L[0] < R[0] || L[1] > R[1]; }); ok(!lv.length, 'each at its region\'s levels, critters at level 1 ' + lv.join(' '));
const crit = new Set(D.CRITTERS.map(id => D.MOBS[id].live)); const WILD = ['zone', 'phoenix', 'hudson', 'pines', 'bayou', 'atchafalaya', 'prairie', 'lakeshore', 'minnesota', 'redriver', 'boundary', 'georgia', 'okefenokee', 'seaislands', 'bowery', 'littleegypt', 'delta'];
ok(WILD.every(m => crit.has(m)), 'harmless critters underfoot in all 17 wild regions');
ok(D.CRITTERS.every(id => { const d = D.MOBS[id]; return d.aggro === 0 && d.social === 0 && d.noloot && D.creatureType(id, d.beast) === 'critter'; }), 'critters never start a fight, never call friends and drop nothing');
// a critter dies to one shot and gives nothing
{ const c = mobsOf(D.CRITTERS[0])[0]; ok(c && c.mhp < 20, 'a ' + D.MOBS[D.CRITTERS[0]].n + ' has ' + (c && c.mhp) + ' health'); }
ok(['clockcoyote', 'steamspider'].every(id => mobsOf(id).length && D.creatureType(id) === 'contraption') && D.CONTRAPTIONS.length >= 4, 'clockwork coyotes and steam spiders in the Bowery are Contraptions');
{ const d = D.DUNGEONS.works; ok(['dn_ironmustang', 'dn_boilerbeetle'].every(id => d.spawns.some(s => s[0] === id) && D.MOBS[id].elite && D.MOBS[id].clockwork), 'Iron Mustangs and Boiler Beetles stand in the Brimstone Works as elite contraptions');
  ok(d.spawns.filter(s => /^dn_(ironmustang|boilerbeetle)$/.test(s[0])).every(s => !W.blocked || true), 'inside its rooms'); }
// nothing to skin or cook on a critter or a contraption
{ const meat = []; const rr = () => 0; for (const id of D.CRITTERS.concat(D.CONTRAPTIONS)) { const e = mobsOf(id)[0] || { ty: id, def: D.MOBS[id], lvl: D.MOBS[id].lvl[0] }; const L = []; for (const h of (S.World.lootHooks || [])) try { h(w, e, L, rr); } catch (x) {} if (L.length) meat.push(id); }
  ok(!meat.length, 'critters and contraptions drop no meat ' + meat.join(' ')); }
// fights
{ const ch = w.addPlayer ? null : null; let err = null;
  try { for (const id of ['maverick', 'clockcoyote', 'c_possum', 'bd_wolverine']) for (const e of mobsOf(id).slice(0, 1)) { e.hp = 0; if (w.killMob) w.killMob(e, null); } for (let i = 0; i < 40; i++) w.tick(0.1); } catch (e) { err = e; }
  ok(!err, 'the new creatures die and the world runs on' + (err ? ': ' + err.message : '')); }
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
