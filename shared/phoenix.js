// SUNDOWN REACH - 0.33: Phoenix, capital of the Arizona Territory and the Frontiersman capital. A grid city of adobe
// and brick on the Salt River, with the Territorial Capitol on its plaza, the Grand Canal to the north, Camelback
// Mountain and the Papago Buttes on the skyline, and the Black Canyon road running north into outlaw country.
// Riders arrive by rail from Saltlick (level 8) and go on to Brimstone Basin (level 10). Levels 8 to 12 around the city.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const P = 'phoenix';

// ---------------- the ground ----------------
const riverZ = (x) => 236 + 12 * Math.sin(x / 90) + 6 * Math.sin(x / 37 + 1.3);
const HILLS = [[190, -252, 52, 46], [246, -244, 34, 30], [218, -262, 30, 18],      // Camelback Mountain: the hump and the head
  [262, 44, 16, 20], [284, 72, 14, 24], [300, 30, 18, 18], [248, 86, 11, 14],            // the Papago Buttes
  [-120, -262, 60, 16], [-200, -235, 44, 22], [30, -300, 40, 14]];                        // the hills the Black Canyon road climbs into
W.phoenixHeight = function (x, z) {
  let h = 0.9 * noise(x / 70 + 9, z / 70 - 4) + 0.35 * noise(x / 21, z / 21 + 7) + 0.12 * noise(x / 5, z / 5);
  for (const m of HILLS) { const d = Math.hypot(x - m[0], z - m[1]) + noise(x / 9, z / 9) * 5; h += m[3] * ss(m[2] + 8, m[2] * 0.25, d); }
  h += 38 * ss(288, 334, z) * (0.7 + 0.3 * noise(x / 40, 3));                              // South Mountain
  h += 30 * ss(305, 338, Math.abs(x)) + 26 * ss(-300, -338, z);                            // edges of the valley
  // the city sits flat
  const city = ss(190, 168, Math.abs(x)) * ss(-128, -112, z) * ss(176, 160, z); h += (0.25 - h) * city;
  // Pueblo Grande: a low flat-topped platform mound
  const dp = Math.hypot(x - 200, z - 120); h += (2.6 - h) * ss(22, 14, dp) * 0.9;
  // the Grand Canal and the Salt River
  const dc = Math.abs(z + 170); h -= 1.7 * ss(5, 2, dc) * ss(334, 300, Math.abs(x));
  const dr = Math.abs(z - riverZ(x)); h -= 2.4 * ss(24, 9, dr);
  // the rail bed
  h += (0.35 - h) * ss(8, 3, Math.abs(z - 150)) * ss(336, 300, Math.abs(x));
  return h;
};
W.PHX_WATER = { canal: { z: -170, w: 5, y: -1.2 }, river: { z: riverZ, w: 15, y: -1.6 } };

// ---------------- the city ----------------
const XS = [-150, -100, -50, 0, 50, 100, 150], ZS = [-100, -50, 0, 50, 100];
const NAMED = [
  [0, -70, 44, 28, 14, 'capitol', 'Territorial Capitol', 's'],
  [26, 14.5, 36, 16, 12, 'bank', 'Territorial Bank of Phoenix', 'n'],
  [-26, 14.5, 36, 16, 10, 'store', 'Phoenix Trading Post', 'n'],
  [-66, -26, 22, 30, 9, 'office', 'Post Office', 'e'],
  [66, -26, 22, 32, 15, 'hotel', 'Copper Star Hotel', 'w'],
  [-75, 16, 26, 20, 10, 'church', 'St. Mary\'s', 'n'],
  [75, 15, 30, 18, 10, 'saloon', 'The Gilded Gila', 'n'],
  [-125, -27, 30, 22, 7, 'stable', 'Valley Livery', 'e'],
  [60, 132, 40, 14, 9, 'station', 'Phoenix Union Station', 's'],
];
const SKIP = [
  { x0: -48, x1: 48, z0: -98, z1: -4 },                                   // the plaza and the Capitol
  { x0: 4, x1: 47, z0: 5, z1: 24 }, { x0: -47, x1: -4, z0: 5, z1: 24 },     // bank, Trading Post
  { x0: -97, x1: -54, z0: -47, z1: -5 }, { x0: 54, x1: 97, z0: -47, z1: -5 },   // post office, hotel
  { x0: -97, x1: -53, z0: 5, z1: 28 }, { x0: 53, x1: 97, z0: 5, z1: 27 },    // church, saloon
  { x0: -147, x1: -103, z0: -47, z1: -5 },                                 // the livery yard
  { x0: 106, x1: 146, z0: -40, z1: -5 },                                   // the forge yard
];
W.PHX_BUILDINGS = NAMED.concat(W.cityGrid({ xs: XS, zs: ZS, wide: { x0: 12, z0: 12 }, sw: 8, skip: SKIP, seed: 1867, h: [5, 11], dep: [11, 16],
  kinds: [['adobe', 5], ['brick', 4], ['shopfront', 3], ['warehouse', 1]] }));
const STREETS = [];
for (const x of XS) STREETS.push({ x0: x - (x === 0 ? 6 : 4), x1: x + (x === 0 ? 6 : 4), z0: -104, z1: 104 });
for (const z of ZS) STREETS.push({ x0: -154, x1: 154, z0: z - (z === 0 ? 6 : 4), z1: z + (z === 0 ? 6 : 4) });
STREETS.push({ x0: -48, x1: 48, z0: -56, z1: -6 }, { x0: -3, x1: 3, z0: -166, z1: -104 }, { x0: 57, x1: 63, z0: 104, z1: 140 });

// ---------------- people ----------------
const NPCS = [
  { id: 'phx_gov', n: 'Governor Thaddeus Marrow', t: 'Arizona Territory', x: 0, z: -52, ry: 0, col: 0x2a2a34, hat: 0x141418, quest: true, lvl: 25,
    hello: 'Welcome to Phoenix. Six years ago this was a canal and a hope. Now it is a capital, and I intend to keep it one.' },
  { id: 'phx_archivist', sex: 'f', n: 'Professor Amelia Vasquez', t: 'Territorial Archive', x: 13, z: -52, ry: 0, col: 0x4a3a52, hat: null, quest: true, lvl: 25,
    hello: 'The people who dug these canals were here a thousand years before us. They left their mark everywhere, if you know how to look.' },
  { id: 'phx_marshal', sex: 'f', n: 'Marshal Inez Calderón', t: 'Territorial Marshal', x: -9, z: -8, ry: 0, col: 0x5a4a32, hat: 0x2a2018, quest: true, lvl: 25,
    hello: 'Every road into this city has somebody waiting on it with a gun. I would like one road that doesn\'t.' },
  { id: 'phx_warden', n: 'Esteban Ruiz', t: 'Canal Warden', x: 12, z: -158, ry: Math.PI, col: 0x4a5a3a, hat: 0x6a5a3a, quest: true, lvl: 25,
    hello: 'The canal is the city\'s blood. Something keeps chewing holes in the gates, and I\'m out of patience.' },
  { id: 'phx_bank', n: 'Horace Gilder', t: 'Territorial Bank of Phoenix', x: 26, z: 4.5, ry: Math.PI, col: 0x2a2a3a, hat: 0x101018, lvl: 25,
    hello: 'Your vault is the same here as in Saltlick, friend. The bank keeps one ledger for the whole Territory.' },
  { id: 'phx_auction', sex: 'f', n: 'Wilhelmina Hart', t: 'Phoenix Trading Post', x: -26, z: 4.5, ry: Math.PI, col: 0x3a4a5a, hat: 0x1a1a1a, lvl: 25,
    hello: 'Same board as Saltlick, bigger crowd. Everything listed anywhere in the Territory shows here.' },
  { id: 'phx_post', n: 'Obadiah Finch', t: 'Postmaster', x: -53, z: -20, ry: Math.PI / 2, col: 0x3a3a4a, hat: 0x22222a, lvl: 25,
    talk: 'Mail goes out on every train. The box is just outside. Letters, parcels, money orders: the Pony Express men still ride the last leg.' },
  { id: 'phx_inn', sex: 'f', n: 'Rosa Delgado', t: 'Copper Star Hotel', x: 53, z: -20, ry: -Math.PI / 2, col: 0x7a3a3a, hat: null, quest: true, lvl: 25,
    hello: 'Hot water, clean sheets and the best chile in the Territory. The water is extra.' },
  { id: 'phx_station', n: 'Joaquín Reyes', t: 'Stationmaster', x: 52, z: 141.5, ry: 0, col: 0x2d3e5a, hat: 0x1a2436, quest: true, lvl: 25,
    hello: 'Phoenix Union Station. West to Saltlick, north to the Basin, and one day east to everywhere else.' },
  { id: 'phx_guard1', n: 'Phoenix Guard', t: 'City Watch', x: -7, z: -150, ry: Math.PI, col: 0x5a5040, hat: 0x3a3226, lvl: 30, talk: 'North of the canal is the Black Canyon road. Ride it in a group if you ride it at all.' },
  { id: 'phx_guard2', n: 'Phoenix Guard', t: 'City Watch', x: 7, z: -150, ry: Math.PI, col: 0x5a5040, hat: 0x3a3226, lvl: 30, talk: 'The rats in the canal are big enough to saddle. Don\'t.' },
  { id: 'phx_guard3', n: 'Phoenix Guard', t: 'City Watch', x: 165, z: -9, ry: Math.PI / 2, col: 0x5a5040, hat: 0x3a3226, lvl: 30, talk: 'East are the buttes and the old pueblo. Javelinas out there will take your leg off at the knee.' },
  { id: 'phx_guard4', n: 'Phoenix Guard', t: 'City Watch', x: -165, z: -9, ry: -Math.PI / 2, col: 0x5a5040, hat: 0x3a3226, lvl: 30, talk: 'The cemetery is west. Folks there mostly stay put. Mostly.' },
  { id: 'phx_water', n: 'Benito', t: 'Water Seller', x: 20, z: -12, ry: 0, col: 0x8a7a5a, hat: 0xa08a5a, amb: 1, lvl: 5, talk: 'Agua fresca! Canal water, boiled twice, sweetened once. A penny a cup.' },
  { id: 'phx_news', child: true, n: 'Little Eddie', t: 'Newsboy', x: -32, z: -4, ry: 0, col: 0x5a5a6a, hat: 0x3a3a44, amb: 1, lvl: 3, talk: 'Herald! Governor opens the new canal gate! Bandits on the Black Canyon road! Read all about it!' },
];
D.CALLING_TRAINERS.push({ id: 'phx_mentor', calling: '*', map: P, n: 'Captain Silas Byrd', t: 'Mentor of Every Calling', x: -13, z: -52, ry: 0, col: 0x4a4a3a, hat: 0x2a2a1a, lvl: 25,
  hello: 'Wardens, Hexers, the lot. I trained recruits for the Territory before I trained anyone else. Show me what you know.' });
D.CALLING_TRAINER_BY.phx_mentor = D.CALLING_TRAINERS[D.CALLING_TRAINERS.length - 1];
W.NPCS.push(Object.assign({}, D.CALLING_TRAINER_BY.phx_mentor));
D.NPC_SVC = Object.assign(D.NPC_SVC || {}, { phx_bank: ['bank'], phx_auction: ['bank'], phx_station: ['travel'], phx_mentor: ['trainer'], phx_inn: ['vendor'], phx_post: ['bank'] });
D.NPC_NOTE = Object.assign(D.NPC_NOTE || {}, { phx_bank: 'Bank vault', phx_auction: 'Trading Post', phx_station: 'Rail to Saltlick and Brimstone Basin', phx_mentor: 'Trains every Calling',
  phx_inn: 'Inn', phx_post: 'Post office and mailbox' });

// ---------------- monsters ----------------
const MOBS = {
  canalrat: { n: 'Canal Rat', kind: 'beast', lvl: [8, 9], model: 'coyote', col: 0x6a625a, scale: 0.55, speed: 1.1, atk: 1.8, social: 8, aggro: 8 },
  javelina: { n: 'Javelina', kind: 'beast', lvl: [9, 10], model: 'coyote', col: 0x4a3a2e, scale: 0.72, speed: 1.0, atk: 2.0, social: 10, aggro: 9 },
  roadagent: { n: 'Black Canyon Road Agent', kind: 'human', lvl: [10, 11], model: 'human', col: 0x4a4038, hat: 0x2a221a, kerchief: 0x6a5a2a, speed: 1.0, atk: 2.2, social: 12, aggro: 13 },
  canyonking: { n: 'Coyote Jack, King of the Canyon', kind: 'human', lvl: [12, 12], model: 'human', col: 0x2a2018, hat: 0x5a4a2a, kerchief: 0xd0a040, elite: true, scale: 1.25, speed: 1.0, atk: 2.4, social: 16, aggro: 16, named: true },
};
D.NAMED = D.NAMED || {};
D.NAMED.canyonking = { q: 2, ilb: 1, drops: 1, items: [
  { n: 'Coyote Jack\'s Crown', s: 'head', cls: 'gunslinger', q: 2, sfx: 'rattler', base: 'Studded Stetson' },
  { n: 'Canyon King\'s Bowie', s: 'weapon', cls: 'drifter', q: 2, sfx: 'hawk', base: 'Bowie Knife' },
  { n: 'Road Agent\'s Duster', s: 'chest', cls: 'drifter', q: 2, sfx: 'sidewinder', base: 'Duster' },
  { n: 'Jack\'s Lucky Silver Dollar', s: 'trinket', cls: 'warden', q: 2, sfx: 'buffalo', base: 'Charm' }] };

// ---------------- quests ----------------
const at = (x, z, map) => ({ x, z, map: map || P });
const QUESTS = {
  phx_arrive: { n: 'The Capital of the Territory', giver: 'sheriff', lvl: 8, req: [], at: at(0, -52), fin: true,
    text: 'Phoenix is the Territory\'s capital now, and the Governor asks every rider worth the name to report in. The train from the station runs there. Go see him, and see the big city while you\'re at it.',
    obj: [{ k: 'talk', npc: 'phx_gov', n: 1, d: 'Report to Governor Marrow in Phoenix' }], xp: 900, money: 300, done: '' },
  phx_tour: { n: 'A Capital City', giver: 'phx_gov', lvl: 8, req: [], at: at(0, -20),
    text: 'A capital is only as good as its people. Meet the ones who keep it running: the banker, the Trading Post, the stationmaster and Rosa at the Copper Star. Then come back and tell me what you think.',
    obj: [{ k: 'talk', npc: 'phx_bank', n: 1, d: 'Meet Horace Gilder at the bank' }, { k: 'talk', npc: 'phx_auction', n: 1, d: 'Meet Wilhelmina Hart at the Trading Post' },
      { k: 'talk', npc: 'phx_station', n: 1, d: 'Meet Joaquín Reyes at Union Station' }, { k: 'talk', npc: 'phx_inn', n: 1, d: 'Meet Rosa Delgado at the Copper Star' }],
    xp: 1200, money: 400, done: 'Good. Now you know where everything is, which is more than half my council can say.' },
  phx_rats: { n: 'Rats in the Canal', giver: 'phx_warden', lvl: 9, req: [], at: at(-180, -168),
    text: 'Rats the size of dogs nest along the Grand Canal and chew through the gate timbers. Kill ten before they flood the north quarter.',
    obj: [{ k: 'kill', mobs: ['canalrat'], n: 10, d: 'Canal Rats killed' }], xp: 1500, money: 350, gear: 'hands', done: 'The gates will hold another season. Thank you.' },
  phx_javelina: { n: 'Chile Needs Pork', giver: 'phx_inn', lvl: 9, req: [], at: at(250, 30),
    text: 'My chile verde wants pork and the butcher wants a fortune. Javelinas root around the Papago Buttes east of town. Bring me six haunches and I\'ll feed you for a week.',
    obj: [{ k: 'drop', mobs: ['javelina'], ch: 0.6, item: 'Javelina Haunch', n: 6, d: 'Javelina Haunches' }], xp: 1500, money: 350, done: 'Perfect. Come back at supper.' },
  phx_road: { n: 'The Black Canyon Road', giver: 'phx_marshal', lvl: 10, req: [], at: at(-60, -265),
    text: 'Road agents hold the Black Canyon road north of the canal. They rob the stage, the mail and anyone stupid enough to ride alone. Thin them out: ten will do for now.',
    obj: [{ k: 'kill', mobs: ['roadagent'], n: 10, d: 'Road Agents killed' }], xp: 1900, money: 450, gear: 'legs', done: 'That\'ll make them think. Now for the man who leads them.' },
  phx_king: { n: 'The King of the Canyon', giver: 'phx_marshal', lvl: 11, req: ['phx_road'], at: at(-70, -285),
    text: 'Coyote Jack calls himself the King of the Canyon and keeps his court in the rocks at the top of the road. Take friends. Bring back his crown, or his head, or both.',
    obj: [{ k: 'kill', mobs: ['canyonking'], n: 1, d: 'Coyote Jack defeated' }], xp: 2600, money: 1000, gq: 2, done: 'The road\'s open. The Governor will want to shake your hand, and so do I.' },
  phx_shards: { n: 'Before the Canals', giver: 'phx_archivist', lvl: 10, req: [], at: at(200, 120),
    text: 'East of the city is Pueblo Grande, the great mound of the people who dug the first canals. Their painted pottery lies in the dirt. Bring me eight shards before the souvenir hunters take them all.',
    obj: [{ k: 'pick', item: 'potsherd', n: 8, d: 'Painted Potsherds' }], xp: 1800, money: 400, done: 'Red on buff, every one. Look at this spiral. Somebody made that a thousand years ago.' },
  phx_summit: { n: 'From the Camel\'s Back', giver: 'phx_archivist', lvl: 10, req: ['phx_shards'], at: at(205, -254),
    text: 'From the top of Camelback Mountain you can trace every old canal in the valley. The survey left a brass marker on the summit. Climb up and read it for me.',
    obj: [{ k: 'pick', item: 'surveymark', n: 1, d: 'Read the survey marker on Camelback Mountain' }], xp: 1600, money: 300, done: 'So the old canals ran all the way to the river bend. I knew it.' },
  phx_basin: { n: 'The Basin Line', giver: 'phx_station', lvl: 11, req: [], at: at(38, 191, 'basin'), fin: true,
    text: 'Ike Merriweather runs the station down in Brimstone Basin and he\'s short of riders. The basin line leaves from right here. Ride it and tell him I sent you.',
    obj: [{ k: 'talk', npc: 'ike', n: 1, d: 'Speak with Ike Merriweather in Cinder Gap' }], xp: 1200, money: 300, done: '' },
};
const ORDER = ['phx_arrive', 'phx_tour', 'phx_rats', 'phx_javelina', 'phx_road', 'phx_king', 'phx_shards', 'phx_summit', 'phx_basin'];
D.PHX_QUESTS = ORDER.slice();

// ---------------- the region ----------------
W.defineRegion({
  id: P, n: 'Phoenix', state: 'Arizona Territory', personage: 'frontiersman', lvl: [8, 12], capital: true, lon: -112.07, lat: 33.45,
  height: W.phoenixHeight, buildings: W.PHX_BUILDINGS, streets: STREETS,
  obst: [{ x0: -4, x1: 4, z0: -34, z1: -26 }],                         // the plaza fountain
  start: { x: 60, z: 146 }, grave: { x: -205, z: 60 }, rail: { x: 60, z: 146, npc: 'phx_station' },
  labels: [['Phoenix', 0, 30], ['Territorial Capitol', 0, -90], ['Grand Canal', -210, -182], ['Salt River', -40, 250], ['Camelback Mountain', 215, -222],
    ['Papago Buttes', 272, 108], ['Pueblo Grande', 200, 100], ['Black Canyon Road', -40, -235], ['Union Station', 60, 120], ['Cemetery', -205, 44]],
  area(x, z) {
    if (Math.abs(x) < 172 && z > -116 && z < 160) return 'Phoenix';
    if (Math.hypot(x - 200, z - 120) < 34) return 'Pueblo Grande';
    if (Math.hypot(x - 275, z - 60) < 55) return 'Papago Buttes';
    if (Math.hypot(x - 210, z + 250) < 70) return 'Camelback Mountain';
    if (Math.abs(z + 170) < 14) return 'Grand Canal';
    if (Math.abs(z - riverZ(x)) < 26) return 'Salt River';
    if (z < -190) return 'Black Canyon Road';
    if (Math.hypot(x + 205, z - 60) < 30) return 'Phoenix Cemetery';
    return 'Valley of the Sun';
  },
  npcs: NPCS, mobs: MOBS,
  spawns: [['canalrat', -190, -168, 45, 6], ['canalrat', 190, -168, 45, 6], ['canalrat', -260, 230, 30, 4],
    ['javelina', 250, 25, 45, 8], ['javelina', 230, 170, 30, 4],
    ['roadagent', -60, -262, 35, 8], ['roadagent', 30, -282, 25, 4], ['canyonking', -72, -287, 2, 1]],
  picks: { potsherd: { hint: 'A shard of painted pottery. Professor Vasquez at the Capitol would want it.' }, surveymark: { hint: 'A brass survey marker. Professor Vasquez wants to know what it says.' } },
  pickups: [['potsherd', 200, 120, 16, 9, 'Painted Potsherd'], ['surveymark', 206, -254, 1, 1, 'Survey Marker']],
  quests: QUESTS, order: ORDER,
  explore: [['Phoenix', 0, 0, 80], ['Camelback Summit', 205, -252, 22], ['Hole-in-the-Rock', 284, 74, 14], ['Pueblo Grande', 200, 120, 22], ['Salt River Ferry', -120, 232, 16]],
  mailboxes: [{ x: -52, z: -12 }], forge: { x: 125, z: -22, n: 'Phoenix forge' },
  rails: [['zone', P, 8], [P, 'basin', 10]],
  bankers: ['phx_bank'], auctioneers: ['phx_auction'],
});
if (D.addShop) {
  D.addShop('gun_p', { npc: 'phx_gun', map: P, kind: 'gun', x: -28, z: -38, face: 1, wl: [8, 11, 14], al: [9, 13], n: 'Augustin Brandt', t: 'Gunsmith', col: 0x3a2e26, hat: 0x2a2018 });
  D.addShop('out_p', { npc: 'phx_out', sex: 'f', map: P, kind: 'outfit', x: 28, z: -38, face: 1, al: [9, 12, 15], n: 'Mae Lindqvist', t: 'Outfitter', col: 0x5a3a4a, hat: 0x3a2a36 });
}
// deeds
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qphoenix', 1, 'Citizen of Phoenix', 'Complete every quest in and around Phoenix.', 20, 1, ch => D.PHX_QUESTS.every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_phoenix', 2, 'Valley of the Sun', 'Visit Phoenix, Camelback Summit, Hole-in-the-Rock, Pueblo Grande and the Salt River ferry.', 15, 5, ch => D.EXPLORE.filter(X => X[4] === P && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['canyonking', 3, 'Long Live the King', 'Defeat Coyote Jack, King of the Canyon.', 10, 1, 'kill:canyonking']);
}

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
