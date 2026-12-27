// Writes docs/INTERIORS.md: the buildings shared/indoors.js flagged as needing an interior, the kind of room each
// needs, and who now stands inside (node tools/interiors-doc.js <project dir> [--check]). With --check it only says
// whether the file matches the game, for the tests.
'use strict';
const base = require('path').resolve(process.argv[2] || '.');
const fs = require('fs'), path = require('path');
const S = require(base + '/shared/sim.js');
for (const f of fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z0-9-]+)/)[1])) require(base + '/shared/' + f + '.js');
const { D, W } = S;
const name = (m) => m === 'zone' ? 'Sundown Reach' : m === 'basin' ? 'the Basin' : (D.mapName ? D.mapName(m) : m);
const needs = W.INTERIOR_NEEDS || [], elsewhere = W.INTERIOR_ELSEWHERE || [];
const maps = [...new Set(needs.map(r => r.map))];
const types = {}; for (const r of needs) if (!r.hasRooms) types[r.type] = (types[r.type] || 0) + 1;
const out = [];
out.push('# Building interiors');
out.push('');
out.push('Made by `node tools/interiors-doc.js .` from shared/indoors.js (0.74). Townsfolk who stood in the street in front of a building are inside it, and every building below has a walk-in room through an open doorway. The rooms are planned in shared/walkins.js (collision, floor, where people stand, furniture; used by the server and solo play alike) and drawn by js/walkins-gfx.js, which also cuts the doorway out of the exterior. The kind of room is on the building (`interior`) and in `W.INTERIOR_NEEDS`; the rooms themselves are `W.WALKINS`. `node tools/interiorsui.js .` walks from the street to every person through the real collision and checks in the page that nothing drawn crosses a doorway.');
out.push('');
out.push('Street people (newsboys, organ grinders, the watch, sentries), the street\'s ambient characters and holiday hosts stay outside. So does anyone whose own trade belongs in a different building: they are listed at the end, waiting for a building of their own.');
out.push('');
out.push('**' + needs.filter(r => !r.hasRooms).length + ' buildings have walk-in rooms, in ' + maps.length + ' maps; ' + needs.reduce((a, r) => a + r.npcs.length, 0) + ' people moved inside.**');
out.push('');
out.push('| Room | Buildings |'); out.push('|---|---|');
for (const t of Object.keys(types).sort((a, b) => types[b] - types[a] || a.localeCompare(b))) out.push('| ' + t + ' | ' + types[t] + ' |');
out.push('');
for (const m of maps) {
  out.push('## ' + name(m));
  out.push('');
  out.push('| Building | Kind | Room | Who is inside |'); out.push('|---|---|---|---|');
  for (const r of needs.filter(x => x.map === m)) {
    const label = r.label || ('unnamed ' + r.kind + ' at ' + Math.round(r.x) + ', ' + Math.round(r.z));
    const room = r.hasRooms ? r.type + ' (already has rooms)' : r.type;
    out.push('| ' + label + ' | ' + r.kind + ' | ' + room + ' | ' + r.npcs.map(n => n.n + (n.t ? ' (' + n.t + ')' : '')).join('; ') + ' |');
  }
  out.push('');
}
if (elsewhere.length) {
  out.push('## Waiting for a building of their own');
  out.push('');
  out.push('These people stand by a building whose room doesn\'t fit their trade, so they stayed out front.');
  out.push('');
  out.push('| Map | Who | Stands by | Their trade |'); out.push('|---|---|---|---|');
  for (const e of elsewhere) out.push('| ' + name(e.map) + ' | ' + e.n + (e.t ? ' (' + e.t + ')' : '') + ' | ' + e.by + ' | ' + (e.wants || '') + ' |');
  out.push('');
}
const text = out.join('\n') + '\n';
const file = path.join(base, 'docs', 'INTERIORS.md');
if (process.argv.includes('--check')) {
  const same = fs.existsSync(file) && fs.readFileSync(file, 'utf8') === text;
  console.log(same ? 'docs/INTERIORS.md matches the game' : 'docs/INTERIORS.md is out of date: run node tools/interiors-doc.js .');
  process.exit(same ? 0 : 1);
}
fs.writeFileSync(file, text);
console.log('wrote docs/INTERIORS.md: ' + needs.length + ' buildings, ' + elsewhere.length + ' waiting for their own');
