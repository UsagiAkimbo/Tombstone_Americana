// 0.69 Black Noon Rising, chapter three: the Altamaha (levels 40 to 50), General's Island and the Altamaha-ha (node)
const fs = require('fs'), base = process.argv[2];
const files = fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z0-9-]+)/)[1]).filter(f => f !== 'host');
require('./thirdlib.js')({ base, files, map: 'altamaha', quests: 'AR_QUESTS', lvl: [40, 50], water: 0.6, capital: 'phoenix', capitalStation: 'phx_station',
  breadcrumb: ['phx_station', 'ar_call_phoenix'], hubs: [[96, -62, 60], [200, -168, 30]], first: ['ar_raftcap', 'ar_pins', 'ar_pin'], repairers: ['ar_smith'],
  elite: 'ar_planter', wboss: 'ar_altie', wbossQuest: 'ar_altie',
  extra({ ok, W, map, H, D }) {
    // Darien stands on its bluff over the river; the rice fields lie flooded inside their dikes
    ok(H(96, -62) > H(96, -8) + 3, 'Darien stands on the bluff above the Darien River (' + H(96, -62).toFixed(1) + ' over ' + H(96, -8).toFixed(1) + ')');
    ok(W.AR_FIELDAT(40, 30) === 1 && H(40, 30) < W.AR_WATER && W.AR_FIELDAT(14 + 22, 30) === 2 && H(14 + 22, 30) > W.AR_WATER + 0.5, 'the Butler Island fields lie under water inside dikes you can walk');
    // the channels are deep in the middle, and the raised roads cross them
    for (const [P, hw, n] of W.AR_CHANNELS) { const x = n === 'Altamaha River' ? -250 : 40, z = (() => { let lo = -300; for (let zz = -300; zz < 300; zz += 0.5) if (W.AR_POLYD(P, x, zz) < W.AR_POLYD(P, x, lo)) lo = zz; return lo; })(); ok(W.deepAt(map, x, z), 'the ' + n + ' runs deep in the middle at x=' + x); }
    for (const [x0, z0, x1, z1] of W.AR_CAUSE) { let ok2 = true; for (let t = 0; t <= 1; t += 0.02) { const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; if (W.deepAt(map, x, z) || H(x, z) < W.AR_WATER + 0.3) ok2 = false; } ok(ok2, 'the raised road from ' + x0 + ',' + z0 + ' to ' + x1 + ',' + z1 + ' stays dry all the way across'); }
    ok(W.AR_ROCKS.every(k => W.blocked(k[0], k[1], 0, map)), 'the stones stand in your way');
    ok(W.blocked(W.AR_BN[0], W.AR_BN[1] - 4, 0, map), 'the burned walls of Belle Noire stand in your way');
    ok(!W.blocked(W.AR_DOOR.x, W.AR_DOOR.z + 3, 0.5, map) && !W.blocked(W.AR_RAIDDOOR.x, W.AR_RAIDDOOR.z + 3, 0.5, map), 'the sally port of Fort King George and the steps of Belle Noire are open');
    ok((D.CAPITAL_MAPS || []).every(c => D.AR_CALLS.includes('ar_call_' + c)) && D.AR_CALLS.length >= 6, 'every capital (' + D.AR_CALLS.length + ') sends riders to the Altamaha with The Other Debtor');
    ok(D.RAIL_LINES.filter(l => l[0] === map).length === D.AR_CALLS.length, 'and runs a spur line there at level 40');
  } });
