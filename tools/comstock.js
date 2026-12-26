// 0.68 Black Noon Rising, chapter two: the Comstock (levels 30 to 40), American Flat and the Washoe Zephyr (node)
const fs = require('fs'), base = process.argv[2];
const files = fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z0-9-]+)/)[1]).filter(f => f !== 'host');
require('./thirdlib.js')({ base, files, map: 'comstock', quests: 'CS_QUESTS', lvl: [30, 40], water: 0.9, capital: 'phoenix', capitalStation: 'phx_station',
  breadcrumb: ['phx_station', 'cs_call_phoenix'], hubs: [[-24, -30, 60], [-6, 192, 30]], first: ['cs_ghhotel', 'cs_trestle', 'cs_fuse'], repairers: ['cs_smith', 'cs_ghsmith'],
  elite: 'cs_enforcer', wboss: 'cs_zephyr', wbossQuest: 'cs_storm',
  extra({ ok, W, map, H, D }) {
    // Virginia City climbs the mountain in terraces: B Street above C Street above D Street
    ok(H(-64, -40) > H(-24, -40) + 3 && H(-24, -40) > H(14, -40) + 3, 'Virginia City climbs Mount Davidson in terraces (B ' + H(-64, -40).toFixed(1) + ', C ' + H(-24, -40).toFixed(1) + ', D ' + H(14, -40).toFixed(1) + ')');
    ok(H(-250, 0) > H(-24, 0) + 15, 'Mount Davidson towers over the town');
    ok(H(160, W.CS_CANYON(160)) < H(160, W.CS_CANYON(160) + 50) - 4, 'Six Mile Canyon cuts down below the hills');
    for (const x of [-200, 0, 200]) ok(!W.deepAt(map, x, W.CS_RIVER(x)) && H(x, W.CS_RIVER(x)) < 0.9, 'the Carson can be waded at x=' + x);
    ok(W.CS_ROCKS.every(k => W.blocked(k[0], k[1], 0, map)), 'the rock outcrops stand in your way');
    ok(!W.blocked(W.CS_DOOR.x, W.CS_DOOR.z, 0.5, map) && !W.blocked(W.CS_RAIDDOOR.x, W.CS_RAIDDOOR.z, 0.5, map), 'the doors of the Opera House and the Gilded Hourglass are open to the street');
    ok((D.CAPITAL_MAPS || []).every(c => D.CS_CALLS.includes('cs_call_' + c)) && D.CS_CALLS.length >= 6, 'every capital (' + D.CS_CALLS.length + ') sends riders to the Comstock with The Venom Trail');
    ok(D.RAIL_LINES.filter(l => l[0] === map).length === D.CS_CALLS.length, 'and runs a spur line there at level 30');
  } });
