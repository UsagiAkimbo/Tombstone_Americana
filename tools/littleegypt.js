// 0.47 the Outlaw's third zone: Little Egypt (Makanda, Cairo), Fort Massac and the New Madrid Shaker (node)
require('./thirdlib.js')({ base: process.argv[2], map: 'littleegypt', quests: 'LE_QUESTS', lvl: [15, 20], water: 0.8, capital: 'chicago', capitalStation: 'chi_station',
  breadcrumb: ['chi_exch', 'chi_egypt'], hubs: [[-110, -210, 46], [-170, 140, 38]], first: ['le_elder', 'le_ginseng', 'le_ginseng'], repairers: ['le_smith', 'le_csmith'],
  elite: 'le_cavepirate', wboss: 'le_shaker', wbossQuest: 'le_shaker',
  extra({ ok, cross, W, map, H }) {
    // the Ohio is too deep to swim, from the Illinois bank toward Kentucky
    for (const x of [140, 40, -20]) { const z0 = W.LE_OHIO(x) - 30, q = cross(x, z0, 0, 1, 60); ok(q.z < W.LE_OHIO(x), 'the Ohio stops you at x=' + x + ' (stopped at z=' + q.z.toFixed(0) + ')'); }
    // the Mississippi too, from Illinois toward Missouri
    for (const z of [-100, 60]) { const x0 = W.LE_MISS(z) + 34, q = cross(x0, z, -1, 0, 60); ok(q.x > W.LE_MISS(z), 'the Mississippi stops you at z=' + z + ' (stopped at x=' + q.x.toFixed(0) + ')'); }
    // but Plug's Bar can be walked at low water out to the towhead
    { const [bx, bz] = W.LE_BAR; let q = cross(bx, bz - 32, 0, 1, 32); ok(q.z > bz - 3, 'Plug\'s Bar can be walked out to the towhead (got to z=' + q.z.toFixed(0) + ')');
      q = cross(bx, bz, 0, 1, 60); ok(q.z < bz + 20, 'but past the towhead the Ohio is deep again (stopped at z=' + q.z.toFixed(0) + ')'); }
    ok(!W.deepAt(map, W.LE_SWAMP[0], W.LE_SWAMP[1]) && H(W.LE_SWAMP[0], W.LE_SWAMP[1]) < 0.8, 'the Cache River swamp is shallow water you can wade');
    ok(!W.deepAt(map, W.LE_CAVE[0], W.LE_CAVE[1]) && H(W.LE_CAVE[0], W.LE_CAVE[1]) > 1.5 && H(W.LE_CAVE[0] - 30, W.LE_CAVE[1] - 10) > 8, 'the cave floor sits low in the bluff of Cave-in-Rock');
    ok(W.LE_ROCKS.every(k => W.blocked(k[0], k[1], 0, map)), 'the sandstone pillars of the Garden of the Gods and Giant City stand in your way');
  } });
