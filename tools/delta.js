// 0.48 the Lawman's third zone: the Delta Ruins (Pointe a la Hache, Pilottown), Fort St. Philip and the Father of Waters (node)
require('./thirdlib.js')({ base: process.argv[2], map: 'delta', quests: 'DR_QUESTS', lvl: [15, 20], water: 0.6, capital: 'nola', capitalStation: 'nola_station',
  breadcrumb: ['nola_harbor', 'nola_delta'], hubs: [[-55, -215, 44], [45, 88, 40]], first: ['dr_grower', 'dr_oranges', 'drorange'], repairers: ['dr_smith', 'dr_smith2'],
  elite: 'baratarian', wboss: 'fatherofwaters', wbossQuest: 'dr_father',
  extra({ ok, cross, W, map, H }) {
    // the river: too deep to swim, but walkable on the ferry flats and the hulk chain
    for (const z of [-150, -40, 70]) { const x0 = W.DR_RIVER(z) - W.DR_RW - 8, q = cross(x0, z, 1, 0, 70); ok(q.x < W.DR_RIVER(z), 'the Mississippi is too deep to swim at z=' + z + ' (stopped at x=' + q.x.toFixed(0) + ')'); }
    for (const [z, n] of [[W.DR_FERRY, 'the ferry flats'], [W.DR_CHAIN, 'the hulk chain']]) { const x0 = W.DR_RIVER(z) - W.DR_RW - 8, q = cross(x0, z, 1, 0, 70); ok(q.x > W.DR_RIVER(z) + W.DR_RW + 4, 'but ' + n + ' cross it (got to x=' + q.x.toFixed(0) + ')'); }
    // each pass is deep but for its bar near the mouth
    const HP = W.DR_HOP;
    for (const P of W.DR_PASSES) { const along = (t) => [HP[0] + (P[0] - HP[0]) * t, HP[1] + (P[1] - HP[1]) * t], len = Math.hypot(P[0] - HP[0], P[1] - HP[1]), nx = -(P[1] - HP[1]) / len, nz = (P[0] - HP[0]) / len;
      const go = (t) => { const [cx, cz] = along(t), d = W.DR_PW + 10; const q = cross(cx - nx * d, cz - nz * d, nx * 0.5, nz * 0.5, 80); return (q.x - cx) * nx + (q.z - cz) * nz; };
      ok(go(0.4) < 0, P[2] + ' is too deep to wade at its middle'); ok(go((W.DR_BAR[0] + W.DR_BAR[1]) / 2) > W.DR_PW + 2, 'but its bar can be waded near the mouth'); }
    const q = cross(0, W.DR_GULF(0) - 30, 0, 1, 80); ok(q.z < W.DR_GULF(0) + 10, 'the Gulf stops you (stopped at z=' + q.z.toFixed(0) + ')');
    ok(!W.deepAt(map, -230, -80) && H(-230, -80) < 0.6, 'the marsh is shallow water you can wade');
    ok(!W.deepAt(map, -70, -80) && H(-70, -80) < 0.6, 'the crevasse lets the river into the marsh, shallow');
  } });
