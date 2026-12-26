// 0.46 the Settler's third zone: the Boundary Waters (Winston City, Basswood House), Prairie Portage and the Soudan Colossus (node)
require('./thirdlib.js')({ base: process.argv[2], map: 'boundary', quests: 'BD_QUESTS', lvl: [15, 20], water: 1.0, capital: 'minneapolis', capitalStation: 'mpls_station',
  breadcrumb: ['mpls_exch', 'mpls_boundary'], hubs: [[-60, 215, 44], [20, -235, 40]], first: ['bd_elder', 'bd_rice', 'bd_rice'], repairers: ['bd_smith', 'bd_smith2'],
  elite: 'bd_voyageur', wboss: 'bd_colossus', wbossQuest: 'bd_colossus',
  extra({ ok, cross, W, map, H }) {
    // the big lakes are too deep to swim; their rocky shelf can be waded
    for (const L of W.BD_LAKES.slice(0, 2)) { const q = cross(L[0], L[1] + L[3] + 16, 0, -1, L[3] * 2 + 30); ok(q.z > L[1] + L[3] - 14, L[4] + ' is too deep to swim across (stopped at z=' + q.z.toFixed(0) + ')'); }
    ok(!W.deepAt(map, W.BD_RICE[0][0], W.BD_RICE[0][1]) && H(W.BD_RICE[0][0], W.BD_RICE[0][1]) < 1.0, 'the rice beds are shallow water you can wade');
    ok(W.BD_LAKES.every(L => W.deepAt(map, L[0], L[1])), 'the middle of every lake is deep');
    // the portage trails stay dry
    const wet = []; for (const P of W.BD_TRAILS) for (let i = 1; i < P.length; i++) for (let t = 0; t <= 1; t += 0.05) { const x = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, z = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t; if (H(x, z) < 1.2) wet.push(Math.round(x) + ',' + Math.round(z)); }
    ok(!wet.length, 'the portage trails stay on dry ground ' + wet.slice(0, 6).join(' '));
    ok(H(W.BD_HILL[0], W.BD_HILL[1]) > 12, 'Soudan Hill stands over the lakes (' + H(W.BD_HILL[0], W.BD_HILL[1]).toFixed(1) + ')');
  } });
