// 0.67 Black Noon Rising, chapter one: Tombstone and the San Pedro Valley (levels 20 to 30), Contention City and the Noon Eclipse (node)
const fs = require('fs'), base = process.argv[2];
const files = fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z0-9-]+)/)[1]).filter(f => f !== 'host');
require('./thirdlib.js')({ base, files, map: 'tombstone', quests: 'TB_QUESTS', lvl: [20, 30], water: 0.9, capital: 'phoenix', capitalStation: 'phx_station',
  breadcrumb: ['phx_station', 'tb_call_phoenix'], hubs: [[-5, -15, 60], [-196, 130, 30]], first: ['tb_marshal', 'tb_irons', 'tb_runningiron'], repairers: ['tb_smith', 'tb_csmith'],
  elite: 'tb_cowboy', wboss: 'tb_eclipse', wbossQuest: 'tb_eclipse',
  extra({ ok, W, map, H, D }) {
    // the San Pedro is shallow: you can wade it anywhere
    for (const z of [-120, 0, 120]) ok(!W.deepAt(map, W.TB_RIVER(z), z) && H(W.TB_RIVER(z), z) < 0.9, 'the San Pedro can be waded at z=' + z);
    ok(W.TB_ROCKS.every(k => W.blocked(k[0], k[1], 0, map)), 'the granite boulders of the Dragoons stand in your way');
    ok(H(W.TB_SINK[0], W.TB_SINK[1]) < H(W.TB_SINK[0] - 60, W.TB_SINK[1]) - 2, 'the Black Sink lies sunk below the flats');
    ok((D.CAPITAL_MAPS || []).every(c => D.TB_CALLS.includes('tb_call_' + c)) && D.TB_CALLS.length >= 6, 'every capital (' + D.TB_CALLS.length + ') sends riders to Tombstone with Black Noon');
    ok(D.RAIL_LINES.filter(l => l[0] === map).length === D.TB_CALLS.length, 'and runs a spur line there at level 20');
  } });
