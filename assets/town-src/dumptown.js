// Dumps shared/town.js's walk-in buildings (walls, rooms, furniture) to assets/town-src/town.json for build_town.py.
// Usage: node assets/town-src/dumptown.js <game folder>
const base = process.argv[2] || require('path').resolve(__dirname, '../..'), fs = require('fs');
const S = require(base + '/shared/sim.js');
for (const f of fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z]+)\.js'\)/g).map(s => s.match(/shared\/([a-z]+)/)[1])) require(base + '/shared/' + f + '.js');
const { W } = S, out = {};
for (const m of Object.keys(W.HALLS)) out[m] = W.HALLS[m].map(B => ({ id: B.id, kind: B.kind, label: B.label, cx: B.cx, cz: B.cz, w: B.w, d: B.d, h: B.h, face: B.face, gy: B.gy, floorY: B.floorY, ceil: B.ceil, door: B.door, items: B.items.map(it => Object.assign({}, it)) }));
fs.writeFileSync(__dirname + '/town.json', JSON.stringify(out)); console.log('ok', Object.keys(out).map(m => m + ' ' + out[m].length).join(', '));
