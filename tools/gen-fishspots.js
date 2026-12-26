// 0.58: works out where the schools of fish can be in each water (open water with a bank in reach) and writes
// shared/fishspots.js, so the game doesn't spend most of a second finding them every time it starts.
// Run again after changing a map's terrain or water: node tools/gen-fishspots.js <game folder>
const base = process.argv[2] || process.cwd();
const fs = require('fs'); const S = require(base + '/shared/sim.js');
const files = fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z0-9-]+)/)[1]).filter(f => f !== 'fishspots' && f !== 'journal');
for (const f of files) require(base + '/shared/' + f + '.js');
const F = require(base + '/shared/fishing.js');
const out = {}; for (const m in S.D.WATERS) out[m] = F.findSpots(m);
fs.writeFileSync(base + '/shared/fishspots.js', '// SUNDOWN REACH - 0.58: where the schools of fish can be, map by map. Made by tools/gen-fishspots.js; don\'t edit by hand.\n' +
  "(function (root) { const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS; S.W.FISH_SPOTS_DATA = " + JSON.stringify(out) + '; })(typeof self !== \'undefined\' ? self : this);\n');
console.log(Object.entries(out).map(([k, v]) => k + ':' + v.length).join(' '));
