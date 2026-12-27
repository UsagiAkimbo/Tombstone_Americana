// 0.72.1 townsfolk indoors (node tools/indoors.js <project dir>): NPCs who stood in front of a building are now just
// inside it, each such building is flagged with the room it needs, and every one of them can still be talked to,
// traded with and given quests from where players stood before.
'use strict';
const base = require('path').resolve(process.argv[2] || '.');
const fs = require('fs'), path = require('path');
const S = require(base + '/shared/sim.js');
for (const f of fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z0-9-]+)/)[1])) require(base + '/shared/' + f + '.js');
const H = require(base + '/shared/host.js'), { D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };

const needs = W.INTERIOR_NEEDS || [], moved = W.NPCS.filter(n => n.inside);
const lists = { zone: W.BUILDINGS, basin: W.BASIN_BUILDINGS }; for (const id in D.REGIONS) if (D.REGIONS[id].buildings) lists[id] = D.REGIONS[id].buildings;
ok(moved.length >= 300 && needs.length >= 250, 'townsfolk who stood out front are inside (' + moved.length + ' people, ' + needs.length + ' buildings, ' + new Set(needs.map(r => r.map)).size + ' maps)');
// each one is inside the building that was flagged for them, within reach of where they stood
let outside = 0, far = 0, blockedFrom = 0;
// 0.74: where a building now has a walk-in room you go in to them (tools/interiorsui.js walks every one)
const spots = {}; for (const B of Object.values(W.WALKINS || {}).flat()) for (const p of B.talk) spots[p.id] = p;
for (const n of moved) {
  const B = lists[n.inside.map][n.inside.b], m = n.map || 'zone';
  if (!(n.x > B[0] - B[2] / 2 && n.x < B[0] + B[2] / 2 && n.z > B[1] - B[3] / 2 && n.z < B[1] + B[3] / 2)) outside++;
  if (!spots[n.id] && Math.hypot(n.x - n.from.x, n.z - n.from.z) > 7.5) far++;
  if (!spots[n.id] && W.blocked(n.from.x, n.from.z, 0.5, m)) blockedFrom++;
}
ok(!outside, 'every moved NPC stands inside the building flagged for them');
ok(!far && !blockedFrom, 'a moved NPC whose building has no walk-in room is within 7.5 yards of the open spot they stood on');
// the buildings
const noType = needs.filter(r => !r.type || !r.npcs.length).length, flagged = needs.filter(r => !r.hasRooms);
ok(!noType && flagged.every(r => { const B = lists[r.map][r.i]; return B.needsInterior === true && typeof B.interior === 'string' && B.interior === r.type; }), 'each flagged building carries needsInterior and the room it needs (' + flagged.length + ' buildings, ' + new Set(flagged.map(r => r.type)).size + ' kinds of room)');
const t = {}; for (const r of flagged) t[r.type] = (t[r.type] || 0) + 1;
ok(t.Home >= 10 && t.Smithy >= 10 && t.Inn >= 10 && t['General store'] >= 10 && t.Church >= 10, 'rooms include homes and shops (homes ' + t.Home + ', smithies ' + t.Smithy + ', inns ' + t.Inn + ', stores ' + t['General store'] + ', churches ' + t.Church + ')');
const byId = (id) => W.NPCS.find(n => n.id === id);
const ex = [['dv_smith', 'Smithy'], ['dv_inn', 'Inn'], ['dv_ranch', 'General store']].filter(([id]) => byId(id) && byId(id).inside);
ok(ex.length === 3 && ex.every(([id, ty]) => W.interiorOf(byId(id).inside.map, byId(id).inside.b).type === ty), 'in Furnace Creek the smith is in the Smithy, the innkeeper in the boarding house (Inn) and the rancher in the store');
// who stays out
const street = W.NPCS.filter(n => n.inside && (n.amb || n.hol || n.carn || n.hidden || /newsboy|organ grinder|policeman|city watch|sentry/i.test(n.t + ' ' + n.n)));
ok(!street.length, 'street people, the street\'s ambient characters and holiday hosts stay outside');
ok((W.INTERIOR_ELSEWHERE || []).every(e => !byId(e.id).inside) && (W.INTERIOR_ELSEWHERE || []).length > 0, 'people whose trade belongs in another building stay out front and are listed (' + (W.INTERIOR_ELSEWHERE || []).length + ')');
// walk-in towns: anyone moved into a building with rooms stands on open floor
const roomy = moved.filter(n => n.indoors);
ok(roomy.every(n => !W.blocked(n.x, n.z, 0.45, n.map || 'zone')), 'in the walk-in towns, people moved into a building with rooms stand on open floor (' + roomy.length + ')');

// in the world: the NPCs spawn inside, and a rider where they used to stand can talk, buy and turn in
const w = new S.World({ seed: 5, online: true }), host = new H.Host(w); w.nameExists = () => false;
const pid = host.join(w.newChar('warden', 'Tester', 'frontiersman', 'union')), P = w.ents.get(pid);
const ent = (id) => [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === id);
const spawned = moved.filter(n => { const e = ent(n.id); return e && Math.abs(e.x - n.x) < 0.01 && Math.abs(e.z - n.z) < 0.01; });
ok(spawned.length === moved.length, 'the world spawns every moved NPC at their new spot inside');
let talked = 0, tried = 0;
const evs = []; const ev0 = w.ev.bind(w); w.ev = (e) => { evs.push(e); return ev0(e); };
for (const n of moved) {
  const e = ent(n.id); if (!e) continue; tried++;
  const at = spots[n.id] ? n : n.from; P.map = e.map; P.inst = 0; P.x = at.x; P.z = at.z; P.y = W.heightAt(P.map, P.x, P.z);
  const side = (D.SIDE_GROUND && D.SIDE_GROUND[e.map]) || 'union'; P.side = side; P.ch.side = side;   // townsfolk on Union or Confederate ground talk only to their own side
  evs.length = 0; host.command(pid, { c: 'talk', id: e.id }, 0.1);
  if (evs.some(x => x.e === 'dlg' && x.to === pid && x.id === e.id)) talked++;
}
ok(tried && talked === tried, 'from inside the room (or the old spot, where there is no walk-in room) a rider can talk to every moved NPC (' + talked + ' of ' + tried + ')');
// a vendor sells from the street
const vend = moved.find(n => n.vendor && n.map === 'deathvalley') || moved.find(n => n.vendor);
if (vend) {
  const e = ent(vend.id); P.map = e.map; P.x = vend.from.x; P.z = vend.from.z; P.ch.money = 100000; P.ch.bags = [];
  const con = Object.keys(D.CONSUMABLES).find(k => !D.CONSUMABLES[k].craft);
  host.command(pid, { c: 'buy', it: con }, 0.1);
  ok(P.ch.bags.length === 1, vend.n + ' (' + vend.t + ') sells through the door from where they used to stand');
} else ok(false, 'found a moved vendor');
// a quest turns in from the street
const qid = Object.keys(D.QUESTS).find(k => { const q = D.QUESTS[k], g = byId(q.giver); return g && g.inside && q.gear === undefined && Array.isArray(q.obj) && q.obj.length; });
if (qid) {
  const q = D.QUESTS[qid], g = byId(q.giver); P.map = g.map || 'zone'; P.x = g.from.x; P.z = g.from.z; P.ch.money = 0; P.ch.quests = { [qid]: q.obj.map(o => o.n) }; P.ch.qdone = {}; P.ch.lvl = Math.max(P.ch.lvl, q.lvl || 1);
  host.command(pid, { c: 'turnin', q: qid }, 0.1);
  ok(!P.ch.quests[qid] && P.ch.qdone[qid], 'a quest is turned in to ' + g.n + ' (inside ' + (W.interiorOf(g.inside.map, g.inside.b).label || 'a building') + ') from the street');
} else ok(false, 'found a quest giver who moved inside');
// the docs list matches
const chk = require('child_process').spawnSync(process.execPath, [path.join(base, 'tools/interiors-doc.js'), base, '--check'], { encoding: 'utf8' });
ok(chk.status === 0, 'docs/INTERIORS.md lists exactly the flagged buildings and their rooms');
// the page loads the same module
ok(/<script src="shared\/indoors\.js"><\/script>/.test(fs.readFileSync(path.join(base, 'index.html'), 'utf8')), 'the page loads shared/indoors.js, so solo play matches the server');

console.log(failed ? failed + ' FAILED' : 'ALL PASS');
process.exit(failed ? 1 : 0);
