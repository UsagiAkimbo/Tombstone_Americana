// SUNDOWN REACH - townsfolk (0.25): the people who live and work in Saltlick's and Cinder Gap's buildings, and the few
// who walk the streets on a routine: Lupe Arrieta selling tamales from her basket, a newsboy calling the headlines, the
// lamplighter who lights the street lamps at dusk and puts them out at dawn, and the deputies on patrol. Also a shared
// day clock, so every rider online sees the same time of day. Authoritative, like the rest of shared/.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };
const DAY_LEN = 24 * 60, DAY0 = 0.66;     // a day is 24 minutes, the world starts late afternoon (as the page always has)
D.isDusk = (t) => t >= 0.74 || t < 0.25;   // the lamps burn from dusk to dawn

// ---------------- people indoors ----------------
// where: a building ('zone:0') and a spot in it: chair k, pew k (+ offset along it), armchair k, or local lx, lz.
// pose: sit, wipe, stock, groom, play (piano), lean. Everything here is original.
const FOLK = [
  // The Last Lantern
  { id: 'ivory', n: 'Ivory Pete', t: 'Piano Player', hall: 'zone:0', at: ['piano'], pose: 'play', col: 0x2a2a30, hat: 0x1a1a1a, look: 'bowler', talk: 'Requests are a nickel. Requests for anything but "Sweet Betsy" are a dime.' },
  { id: 'mabel', sex: 'f', n: 'Mabel Quist', t: 'Card Sharp', hall: 'zone:0', at: ['chair', 1], pose: 'sit', col: 0x5a2a3a, hat: 0x2a1a20, talk: 'Sit down, stranger. The cards don\'t bite. I might.' },
  { id: 'hank', n: 'Hank Tolliver', t: 'Cowhand', hall: 'zone:0', at: ['chair', 5], pose: 'sit', col: 0x7a5a3a, hat: 0x5a4030, talk: 'Drove three hundred head up from the river. Lost twelve to coyotes and one to a thing I won\'t talk about.' },
  { id: 'jeb', n: 'Old Jeb Stark', t: 'Prospector', hall: 'zone:0', at: ['chair', 9], pose: 'sit', col: 0x6a6048, hat: 0x4a4030, look: 'straw', talk: 'Silver in Coldvein, gold in the creek, and something else down that mine they ain\'t telling us about.' },
  { id: 'clem', n: 'Clem Abbott', t: 'Regular', hall: 'zone:0', at: ['local', -5.1, 5.2, '-x'], pose: 'lean', col: 0x4a5a5a, hat: 0x3a3028, talk: 'Lou waters the whiskey. Don\'t tell her I said so.' },
  // Sheriff's office
  { id: 'rourke', n: 'Deputy Eli Rourke', t: 'Deputy', hall: 'zone:1', at: ['chair', 0], pose: 'sit', col: 0x5a4a32, hat: 0x2a2016, look: 'star', talk: 'The Sheriff\'s out front. I keep the coffee hot and the cells full.' },
  { id: 'willis', n: 'Snake-Eye Willis', t: 'Prisoner', hall: 'zone:1', at: ['cell'], pose: 'sit', col: 0x4a3a30, talk: 'I was framed. By a man who looked exactly like me. Doing exactly what I did.' },
  // Pettigrew Mercantile
  { id: 'sadie', sex: 'f', n: 'Sadie Pettigrew', t: 'Clerk', hall: 'zone:2', at: ['shelf'], pose: 'stock', col: 0x6a4a5a, talk: 'Uncle Hob does the haggling. I do the counting. Between us nobody gets cheated, except maybe him.' },
  { id: 'pike', sex: 'f', n: 'Dorothea Pike', t: 'Shopper', hall: 'zone:2', at: ['local', 0.6, 5.0, 'in'], col: 0x3a4a6a, look: 'bonnet', talk: 'Three cents for a spool of thread. Three! In my day it was two and you got the spool back.' },
  // Coldvein Mining Co.
  { id: 'abernathy', n: 'Josiah Abernathy', t: 'Bookkeeper', hall: 'zone:3', at: ['chair', 0], pose: 'sit', col: 0x2a2a32, hat: 0x1a1a1a, look: 'tophat', talk: 'Every ounce out of that mountain goes through this ledger. Every ounce.' },
  // Church of the Long Dawn
  { id: 'harrow', sex: 'f', n: 'Widow Harrow', t: 'Churchgoer', hall: 'zone:4', at: ['pew', 1, 0.3], pose: 'sit', col: 0x1a1a1e, look: 'bonnet', talk: 'I pray for my Walter every morning. And every evening I pray he stays where we buried him.' },
  { id: 'amos', n: 'Brother Amos', t: 'Churchgoer', hall: 'zone:4', at: ['pew', 4, -0.2], pose: 'sit', col: 0x5a5048, talk: 'The Preacher says the dawn is coming. I believe him. I just wish it would hurry.' },
  { id: 'nell', sex: 'f', n: 'Nell Corrigan', t: 'Churchgoer', hall: 'zone:4', at: ['pew', 7, 0.1], pose: 'sit', col: 0x4a5a3a, look: 'bonnet', talk: 'Sunday is for church. The other six days are for watching the hills.' },
  // Livery
  { id: 'moss', n: 'Moss Turner', t: 'Stablehand', hall: 'zone:5', at: ['local', 2.6, 4.2, '+x'], pose: 'groom', col: 0x6a5a3a, hat: 0x5a4a30, look: 'straw', talk: 'Horses can smell a hex on a man. Mine won\'t go near the Scorch, and I don\'t blame \'em.' },
  // Grand Hotel
  { id: 'pratt', sex: 'f', n: 'Wilhelmina Pratt', t: 'Hotel Keeper', hall: 'zone:6', at: ['desk'], col: 0x5a3a5a, look: 'bonnet', talk: 'Rooms are a dollar a night, boots off the bedspread, and no firearms discharged indoors. Again.' },
  { id: 'lowe', n: 'Percival Lowe', t: 'Traveling Salesman', hall: 'zone:6', at: ['armchair', 0], pose: 'sit', col: 0x7a6a4a, hat: 0x3a2a1a, look: 'bowler', talk: 'Dr. Lowe\'s Vitality Bitters, cures what ails you! Well, most of it. Some of it. Buy two.' },
  // Saltlick Savings & Trust
  { id: 'holt', n: 'Ezra Holt', t: 'Rancher', hall: 'zone:7', at: ['local', 1.3, 3.4, 'in'], col: 0x6a4a32, hat: 0x4a3420, talk: 'Fenn says the bank\'s safe as a church. I seen what happens in this church.' },
  // Saltlick Station
  { id: 'otis', n: 'Otis Bell', t: 'Telegraph Clerk', hall: 'zone:8', at: ['local', 7.2, 6.0, 'out'], col: 0x2d3e5a, hat: 0x1a2436, talk: 'Dots and dashes all day. Last week the wire from the Basin spelled out a word I don\'t know. Nobody sent it.' },
  { id: 'rusk', sex: 'f', n: 'Amelia Rusk', t: 'Traveler', hall: 'zone:8', at: ['bench', 0], pose: 'sit', col: 0x6a3a3a, look: 'bonnet', talk: 'I came out to marry a man who wrote lovely letters. The letters, it turns out, were the best of him.' },
  // houses
  { id: 'ozzie', sex: 'f', n: 'Granny Ozzie Pruett', t: 'Resident', hall: 'zone:10', at: ['chair', 0], pose: 'sit', col: 0x5a4a5a, look: 'bonnet', talk: 'Sit a spell. You look like you could use some pie, and a talking-to.' },
  { id: 'farley', n: 'Farley Dunn', t: 'Retired Teamster', hall: 'zone:11', at: ['chair', 1], pose: 'sit', col: 0x5a4a38, talk: 'Forty years driving mules. Now my knees tell me the weather and my wife tells me everything else.' },
  { id: 'ines', sex: 'f', n: 'Ines Morales', t: 'Seamstress', hall: 'zone:12', at: ['chair', 0], pose: 'sit', col: 0x3a5a5a, talk: 'I can mend a bullet hole so it never shows. You\'d be surprised how often folks ask.' },
  // Cinder Gap
  { id: 'sal', sex: 'f', n: 'Cinder Sal', t: 'Rail Worker', hall: 'basin:0', at: ['chair', 2], pose: 'sit', col: 0x4a4038, hat: 0x2a2420, talk: 'We laid that track through ash two feet deep. The ash moved. Ash shouldn\'t move.' },
  { id: 'gus', n: 'Gus Petrakis', t: 'Sulfur Miner', hall: 'basin:0', at: ['chair', 7], pose: 'sit', col: 0x7a7040, hat: 0x4a4430, talk: 'Smell that? That\'s money. Also it\'s eating my lungs. Mostly money.' },
  { id: 'bo', child: true, n: 'Bo Cobb', t: 'Stock Boy', hall: 'basin:1', at: ['shelf'], pose: 'stock', col: 0x5a6a3a, look: 'cap', talk: 'Ma Tess says I\'m the best stock boy in the Basin. I\'m the only stock boy in the Basin.' },
  { id: 'whitlow', n: 'Ranger Dade Whitlow', t: 'Basin Ranger', hall: 'basin:2', at: ['chair', 0], pose: 'sit', col: 0x5a4a2a, hat: 0x3a2a16, look: 'star', talk: 'Captain Hollis does the talking. I do the paperwork. The cult does the rest.' },
  { id: 'fry', sex: 'f', n: 'Hattie Mae Fry', t: 'Innkeeper', hall: 'basin:7', at: ['desk'], col: 0x6a3a2a, look: 'bonnet', talk: 'Ash on your boots stays on the porch, sugar. I just beat these rugs.' },
  { id: 'ambry', n: 'Professor Linus Ambry', t: 'Geologist', hall: 'basin:7', at: ['armchair', 1], pose: 'sit', col: 0x4a4a3a, hat: 0x2a2a20, look: 'tophat', talk: 'The Caldera isn\'t volcanic. I\'ve checked. Twice. I don\'t know what it is.' },
  { id: 'wren', sex: 'f', n: 'Wren Hollister', t: 'Traveler', hall: 'basin:8', at: ['bench', 0], pose: 'sit', col: 0x3a4a3a, hat: 0x2a3020, talk: 'Next train back to Saltlick? Lovely. I\'ve seen enough of the Basin for one lifetime.' },
  { id: 'ezequiel', n: 'Ezequiel Ruiz', t: 'Retired Railman', hall: 'basin:5', at: ['chair', 1], pose: 'sit', col: 0x3a3a4a, hat: 0x2a2a30, talk: 'Drove the first spike at Cinder Gap. The ground hummed when it went in. Never told the foreman.' },
  { id: 'teodora', sex: 'f', n: 'Abuela Teodora Ruiz', t: 'Resident', hall: 'basin:4', at: ['chair', 0], pose: 'sit', col: 0x2a2a2e, look: 'rebozo', talk: 'My granddaughter Lupe sells tamales in Saltlick. My recipe. Tell her to put more chile in.' },
];

// ---------------- people on the streets ----------------
// route: points walked in order and looped; s: seconds to stop at that point (and call out). sp: walking speed.
// shift: 'day' (out from dawn to dusk), 'dusk' (lamplighter: lights at dusk, puts out at dawn), anything else: always.
W.STREETLAMPS = [];
for (const x of [-40, -22, -4, 14, 30, 46]) for (const z of [91.4, 108.6]) W.STREETLAMPS.push({ x, z, map: 'zone' });
const LAMPS = W.STREETLAMPS;
const WALKERS = [
  { id: 'lupe', sex: 'f', n: 'Lupe Arrieta', t: 'Tamales & Champurrado', col: 0x9a3a2a, look: 'rebozo', prop: 'basket', sp: 1.35, shift: 'day', home: [-37, 104],
    shop: ['tamales', 'champurrado'], sell: true,
    hello: '¡Buenas! Tamales de puerco, hot from the pot this morning, and champurrado to wash them down. Two bits keeps you on your feet all the way to the Badlands.',
    calls: ['¡Tamales! Hot tamales, red chile pork!', 'Tamales calientitos! Two bits and they\'re yours!', 'Champurrado! Hot chocolate and masa for the cold nights!', 'Get your tamales before the Sheriff eats them all!', 'Tamales! Steamed this morning, still warm!'],
    route: [[-34, 93.4, 6], [-14, 93.6], [-6, 93.8, 8], [10, 93.6, 7], [26, 93.6], [38, 94, 5], [46, 100], [38, 106.6, 6], [22, 106.6, 7], [8, 106.4], [-8, 106.6, 6], [-24, 106.4], [-33, 106, 6], [-40, 100, 8]] },
  { id: 'jem', child: true, n: 'Jem Fairweather', t: 'Newsboy', col: 0x5a5a6a, look: 'cap', prop: 'papers', sp: 2.0, shift: 'day', home: [16, 104], sell: true,
    hello: 'The Saltlick Sentinel, one cent! All the news that\'s fit to print and most of what ain\'t!',
    calls: ['Extra! Extra! Coldvein strikes a new silver seam!', 'Sheriff closes the Hollow Mine after dark! Read all about it!', 'Night Riders and Regulators clash at Gallows Flats!', 'Rail to Cinder Gap runs on time! Mostly!', 'Strange lights over the Scorch! Sentinel, one cent!', 'Red Kerchief Gang seen at Duggan\'s Hollow!'],
    route: [[-50, 96.4, 5], [-28, 96.4], [-6, 96.6, 5], [16, 96.4], [36, 96.6, 5], [52, 100], [40, 103.6], [18, 103.6, 5], [-4, 103.4], [-26, 103.6, 5], [-50, 103.4], [-56, 100]] },
  { id: 'wickham', n: 'Silas Wickham', t: 'Lamplighter', col: 0x2e2a38, hat: 0x1a1820, prop: 'pole', sp: 1.2, shift: 'dusk', home: [-50, 108.4], lamps: true,
    hello: 'Every lamp in Saltlick, lit by dusk and out by dawn, forty years running. The dark here has teeth, friend. A little light keeps them civil.',
    calls: ['Lamps, lamps! Light against the dark!', 'Mind the flame, now.', 'There\'s one. And another.'] },
  { id: 'burke', n: 'Deputy Cal Burke', t: 'Deputy on Patrol', col: 0x5a4a32, hat: 0x2a2016, look: 'star', weapon: 'shotgun', sp: 1.3, home: [-10, 96],
    hello: 'Keep your iron holstered inside town limits and we\'ll get along fine. Trouble out on the flats, that\'s different.',
    calls: ['Keep it peaceable, folks.', 'Evening. Mind yourselves after dark.', 'Anybody seen a man with a snake tattoo? No? Didn\'t think so.'],
    route: [[-58, 99, 6], [-30, 99.2], [0, 99, 5], [30, 99.2], [50, 100, 6], [30, 100.8], [0, 101, 5], [-30, 100.8]] },
  { id: 'ochoa', sex: 'f', n: 'Ranger Inez Ochoa', t: 'Ranger on Patrol', map: 'basin', col: 0x5a4a2a, hat: 0x3a2a16, look: 'star', weapon: 'shotgun', sp: 1.3, home: [0, 166],
    hello: 'Cinder Gap stays standing because somebody walks this street every hour. Tonight that\'s me.',
    calls: ['Stay out of the Caldera after dark.', 'Cultists don\'t knock. Keep your door barred.', 'All quiet. For now.'],
    route: [[-44, 166, 6], [-20, 166.4], [4, 166, 5], [30, 166.4], [48, 168, 6], [30, 169.8], [4, 170, 5], [-20, 169.8]] },
];
// the lamplighter's route is the lamps themselves, north side west to east, then south side back
{
  const n = LAMPS.filter(l => l.z < 100).sort((a, b) => a.x - b.x), s = LAMPS.filter(l => l.z > 100).sort((a, b) => b.x - a.x);
  WALKERS.find(w => w.id === 'wickham').route = n.concat(s).map(l => [l.x + 0.9, l.z + (l.z < 100 ? 1.3 : -1.3), 3, LAMPS.indexOf(l)]);
}
D.WALKERS = WALKERS;

// street lamps are posts you walk around
for (const l of LAMPS) (W.OBSTS[l.map] || W.OBST).push({ x0: l.x - 0.15, x1: l.x + 0.15, z0: l.z - 0.15, z1: l.z + 0.15 });

// ---------------- place them ----------------
const face = (B, f) => typeof f === 'number' ? f : f === 'in' ? (B.face > 0 ? Math.PI : 0) : f === 'out' ? (B.face > 0 ? 0 : Math.PI) : f === '+x' ? (B.face > 0 ? Math.PI / 2 : -Math.PI / 2) : (B.face > 0 ? -Math.PI / 2 : Math.PI / 2);
const toward = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
function nearestItem(B, x, z, types) { let best = null, bd = 1e9; for (const it of B.items) if (types.includes(it.t)) { const d = (it.x - x) ** 2 + (it.z - z) ** 2; if (d < bd) { bd = d; best = it; } } return best; }
function spot(F) {
  const [map, idx] = F.hall.split(':'), B = (W.HALLS[map] || []).find(b => String(b.idx) === idx); if (!B) return null;
  const a = F.at, k = a[0];
  const items = (t) => B.items.filter(it => it.t === t);
  let x, z, ry;
  if (k === 'chair' || k === 'armchair' || k === 'bench') {
    const it = items(k)[a[1] || 0]; if (!it) return null; x = it.x; z = it.z;
    const tb = nearestItem(B, x, z, ['table', 'desk', 'maptable']);
    ry = k === 'bench' ? face(B, B.face > 0 ? '+x' : '+x') : tb && k !== 'armchair' ? toward(it, tb) : it.ry + Math.PI;
    if (k === 'bench') { ry = toward(it, { x: B.cx, z: B.cz }); }
    if (k === 'armchair') ry = toward(it, { x: B.cx, z: B.cz });
  } else if (k === 'pew') {
    const it = items('pew')[a[1] || 0]; if (!it) return null;
    const off = (a[2] || 0) * it.w / 2; x = it.x + off; z = it.z; ry = face(B, 'in');
  } else if (k === 'piano') {
    const it = items('piano')[0]; if (!it) return null; [x, z] = B.lw(it.lx - it.d / 2 - 0.6, it.lz); ry = toward({ x, z }, it);
  } else if (k === 'cell') {
    [x, z] = B.lw(-(B.iw / 2 - 1), B.idp - 1.0); ry = face(B, 'out');
  } else if (k === 'shelf') {
    [x, z] = B.lw(-B.iw / 2 + 1.5, B.idp * 0.42); ry = face(B, '-x');
  } else if (k === 'desk') {
    const it = items('desk')[0]; if (!it) return null; [x, z] = B.lw(it.lx, it.lz + it.d / 2 + 0.55); ry = face(B, 'out');
  } else { const H = W.HEROIC || { w: 1, d: 1 }; [x, z] = B.lw(a[1] * H.w, a[2] * H.d); ry = face(B, a[3]); }   // 0.59: local spots are in the old room's units
  return { x, z, ry, map, B };
}
for (const F of FOLK) {
  const p = spot(F); if (!p) continue;
  W.NPCS.push(Object.assign({}, F, { x: p.x, z: p.z, ry: p.ry, map: p.map === 'zone' ? undefined : p.map, indoors: true, hall: F.hall, amb: true }));
}
// everyone who works indoors knows which building is theirs (the page only draws them while that room is drawn)
for (const n of W.NPCS) if (n.indoors && !n.hall) { const B = W.insideOf(n.map || 'zone', n.x, n.z); if (B) n.hall = B.id; }
for (const Wk of WALKERS) {
  const r0 = Wk.route[0];
  W.NPCS.push({ id: Wk.id, n: Wk.n, t: Wk.t, map: Wk.map, x: Wk.home[0], z: Wk.home[1], ry: 0, col: Wk.col, hat: Wk.hat, look: Wk.look, prop: Wk.prop, weapon: Wk.weapon, sex: Wk.sex, child: Wk.child,
    hello: Wk.hello, shop: Wk.shop, walker: true, amb: true });
  void r0;
}

// ---------------- the day clock and the walkers' routines ----------------
World.initHooks.push(function (w) {
  w.day = DAY0; w.lamps = 0;
  w.walkers = [];
  for (const e of w.ents.values()) if (e.kind === 'npc' && e.npc && e.npc.walker) {
    const Wk = WALKERS.find(k => k.id === e.ty);
    w.walkers.push({ e, Wk, i: 0, wait: 2 + (w.rand ? w.rand() : 0.5) * 4, call: 10 + (w.rand ? w.rand() : 0.5) * 30, onDuty: false });
  }
});
const shiftOn = (Wk, t) => Wk.shift === 'day' ? (t > 0.27 && t < 0.8) : Wk.shift === 'dusk' ? D.isDusk(t) : true;
function hasListener(w, e) { for (const p of w.ents.values()) if (p.kind === 'player' && !p.bot && w.same(p, e) && d2(p, e) < 3.5 * 3.5) return p; return null; }
function say(w, e, txt) { w.ev({ e: 'say', s: e.id, n: e.name, txt, map: e.map, inst: e.inst, x: e.x, z: e.z }); }
World.tickHooks.push(function (w, dt) {
  if (w.day === undefined) w.day = DAY0;
  w.day = (w.day + dt / DAY_LEN) % 1;
  const t = w.day;
  // dawn: every lamp goes out (the lamplighter snuffs them on his first round in the morning, but nobody waits on him)
  if (!D.isDusk(t) && w.lamps) w.lamps = 0;
  for (const st of w.walkers || []) {
    const e = st.e, Wk = st.Wk; e.moving = false;
    const on = shiftOn(Wk, t) && !(Wk.lamps && w.lamps === (1 << LAMPS.length) - 1);   // the lamplighter goes home once every lamp burns
    // a rider standing close gets her attention: stop, turn and wait (so you can buy a tamale or read the paper)
    const p = hasListener(w, e);
    if (p) { e.ry = Math.atan2(p.x - e.x, p.z - e.z); st.call = Math.max(st.call, 4); continue; }
    if (!on) { if (Math.hypot(Wk.home[0] - e.x, Wk.home[1] - e.z) > 0.4) w.move(e, Wk.home[0], Wk.home[1], Wk.sp, dt, 0.3); st.onDuty = false; continue; }
    if (!st.onDuty) { st.onDuty = true; st.i = nearestPoint(Wk.route, e); }
    st.call -= dt;
    if (st.call <= 0 && Wk.calls && !(Wk.lamps && !D.isDusk(t))) { st.call = (Wk.sell ? 30 : 55) + (w.rand ? w.rand() : 0.5) * 30; say(w, e, Wk.calls[Math.floor((w.rand ? w.rand() : Math.random()) * Wk.calls.length)]); }
    if (st.wait > 0) { st.wait -= dt; continue; }
    const pt = Wk.route[st.i];
    if (Math.hypot(pt[0] - e.x, pt[1] - e.z) < 0.35 || w.move(e, pt[0], pt[1], Wk.sp, dt, 0.25)) {
      if (Wk.lamps && pt[3] != null && D.isDusk(t)) w.lamps |= (1 << pt[3]);
      st.wait = pt[2] || 0; st.i = (st.i + 1) % Wk.route.length;
      if (pt[2] && Wk.calls && Wk.sell && st.call < 15 && (w.rand ? w.rand() : 0.5) < 0.5) { st.call = (Wk.sell ? 30 : 55) + (w.rand ? w.rand() : 0.5) * 30; say(w, e, Wk.calls[Math.floor((w.rand ? w.rand() : Math.random()) * Wk.calls.length)]); }
    }
  }
  // after full dark the lamps are lit whether or not he has reached them yet (late joiners see a lit street)
  if (t > 0.9 || t < 0.2) w.lamps = (1 << LAMPS.length) - 1;
});
function nearestPoint(route, e) { let bi = 0, bd = 1e9; route.forEach((p, i) => { const d = (p[0] - e.x) ** 2 + (p[1] - e.z) ** 2; if (d < bd) { bd = d; bi = i; } }); return bi; }
// riders see the shared clock and which lamps are lit
World.meHooks = World.meHooks || [];
World.meHooks.push(function (w, p, me) { me.day = Math.round((w.day === undefined ? DAY0 : w.day) * 100) / 100; me.lamps = w.lamps || 0; });

// ---------------- buying from a townsperson with a basket ----------------
const CMD = World.commands = World.commands || {};
CMD.shopBuy = function (w, p, m) {
  const t = w.ents.get(m && m.id); if (!t || t.kind !== 'npc' || !t.npc || !Array.isArray(t.npc.shop) || !w.same(t, p) || d2(t, p) > 8 * 8 || p.dead) return;
  if (typeof m.it !== 'string' || !t.npc.shop.includes(m.it) || !own(D.FOODS, m.it)) return;
  const F = D.FOODS[m.it], n = m.n === 5 ? 5 : 1, price = F.price * n;
  if (p.ch.money < price) return w.msg(p.id, 'You can\'t afford that.', 'err');
  if (!w.give(p, { k: 'con', id: m.it, n: F.n, c: n, v: Math.max(1, Math.round(F.price / 5)) }, true)) return w.msg(p.id, 'Your bags are full.', 'err');
  p.ch.money -= price; w.ev({ e: 'loot', to: p.id, txt: 'You buy ' + (n > 1 ? n + ' ' : '') + F.n + '.', q: -1 });
  if (w.rand && w.rand() < 0.5) say(w, t, n > 1 ? '¡Gracias! Share them with your posse.' : '¡Gracias! Careful, it\'s hot.');
};

const TF = { FOLK, WALKERS, LAMPS };
if (typeof module !== 'undefined' && module.exports) module.exports = TF; else root.WWTF = TF;
})(typeof self !== 'undefined' ? self : this);
