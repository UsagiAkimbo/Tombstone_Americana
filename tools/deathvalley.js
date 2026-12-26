// 0.70 Black Noon Rising, chapter four: Death Valley (levels 50 to 60), Panamint City and Old Dustmaw (node)
const fs = require('fs'), base = process.argv[2];
const files = fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z0-9-]+)/)[1]).filter(f => f !== 'host');
require('./thirdlib.js')({ base, files, map: 'deathvalley', quests: 'DV_QUESTS', lvl: [50, 60], water: 0.3, capital: 'phoenix', capitalStation: 'phx_station',
  breadcrumb: ['phx_station', 'dv_call_phoenix'], hubs: [[96, 0, 40], [-108, -112, 24]], first: ['dv_swkeep', 'dv_corn', 'dv_sac'], repairers: ['dv_smith'],
  elite: 'dv_broodguard', wboss: 'dv_dustmaw', wbossQuest: 'dv_dustmaw',
  extra({ ok, W, map, H, D }) {
    // the valley floor is low and the ranges rise on either side
    ok(H(-260, 0) > H(0, 0) + 20 && H(270, -100) > H(0, -100) + 14, 'the Panamints rise in the west and the Funeral Mountains in the east (' + H(-260, 0).toFixed(1) + ', ' + H(270, -100).toFixed(1) + ' over ' + H(0, 0).toFixed(1) + ')');
    ok(Math.abs(H(-20, 220) - 0.5) < 0.2 && Math.abs(H(60, 160) - 0.5) < 0.2, 'the Badwater salt pan lies flat and low');
    ok(H(96, 0) > 3 && Math.abs(H(80, -10) - H(110, 10)) < 0.4, 'Furnace Creek stands level on its fan');
    // the pools are wet but not deep enough to drown in; the crater is a bowl you can walk down into
    ok(H(W.DV_BADWATER[0], W.DV_BADWATER[1]) < W.DV_WATER && H(W.DV_POOL[0], W.DV_POOL[1]) < W.DV_WATER, 'Badwater pool and the Salt Creek pool hold water');
    const cr = W.DV_CRATER; ok(H(cr[0], cr[1] + cr[2]) > H(cr[0], cr[1]) + 2, 'Ubehebe Crater is a bowl inside its cinder rim');
    ok(W.DV_ROCKS.every(k => W.blocked(k[0], k[1], 0, map)), 'the boulders stand in your way');
    ok(W.DV_KILNSPOT.every(([x, z]) => W.blocked(x, z, 0, map)), 'the charcoal kilns stand in your way');
    ok(!W.blocked(W.DV_DOOR.x, W.DV_DOOR.z + 3, 0.5, map) && !W.blocked(W.DV_RAIDDOOR.x, W.DV_RAIDDOOR.z + 3, 0.5, map), 'the crater trail and the Widow\'s Mouth are open');
    ok(W.contestedAt(map, W.DV_PANAMINT[0], W.DV_PANAMINT[1]), 'Panamint City is contested ground');
    ok((D.CAPITAL_MAPS || []).every(c => D.DV_CALLS.includes('dv_call_' + c)) && D.DV_CALLS.length >= 6, 'every capital (' + D.DV_CALLS.length + ') sends riders to Death Valley with The Valley of Death');
    ok(D.RAIL_LINES.filter(l => l[0] === map).length === D.DV_CALLS.length, 'and runs a spur line there at level 50');
  } });
