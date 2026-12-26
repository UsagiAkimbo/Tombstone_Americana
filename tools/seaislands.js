// 0.45 the Administrator's third zone: the Sea Islands (Hog Hammock, St. Simons), Bloody Marsh and the Great Storm (node)
require('./thirdlib.js')({ base: process.argv[2], map: 'seaislands', quests: 'SI_QUESTS', lvl: [15, 20], water: 0.6, capital: 'savannah', capitalStation: 'sav_station',
  breadcrumb: ['sav_boss', 'sav_islands'], hubs: [[-25, -200, 44], [90, 90, 40]], first: ['si_elder', 'si_sweetgrass', 'sweetgrass'], repairers: ['si_smith', 'sm_smith'],
  elite: 'pirateshade', wboss: 'greatstorm', wbossQuest: 'sm_storm',
  extra({ ok, cross, W, map, H }) {
    for (const s of W.SI_SOUNDS) { let q = cross(s[2] + 60, s[0] - s[1] - 14, 0, 1, 60); ok(q.z < s[0], s[3] + ' is too deep to cross (stopped at z=' + q.z.toFixed(0) + ')');
      q = cross(s[2], s[0] - s[1] - 14, 0, 1, 70); ok(q.z > s[0] + s[1] + 4, 'but its sandbar can be walked at low water (got to z=' + q.z.toFixed(0) + ')'); }
    const q = cross(W.SI_SHORE(0) - 10, 0, 1, 0, 60); ok(q.x < W.SI_SHORE(0) + 14, 'the Atlantic stops you past the surf (stopped at x=' + q.x.toFixed(0) + ')');
    ok(!W.deepAt(map, -250, 0) && H(-250, 0) < 0.6, 'the salt marsh is shallow water you can wade');
  } });
