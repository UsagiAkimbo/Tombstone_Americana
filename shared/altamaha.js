// TOMBSTONE: AMERICANA - 0.69: Black Noon Rising, chapter three. The Altamaha, Georgia (levels 40 to 50), for riders of
// every Personage, by spur line from every capital.
// The Altamaha comes down out of the pine country and splits into channels on its way to the sea, and between the
// channels lie the old rice islands. Darien stands on the bluff on the north bank: Broad Street, the courthouse, the
// timber exchange, St. Cyprian's of tabby, the First African Baptist Church, the steamboat landing and the sawmill, with
// the tabby ruins of the town that burned in sixty-three below them. A plank bridge crosses the Darien River to Butler
// Island, where freedpeople farm the rice fields on shares, with the old mill chimney among the dikes. The same road runs
// across the island, over the Butler River and up an avenue of live oaks to Belle Noire, a burned plantation house where
// the old rice planters have gathered again as a coven (the 20-rider raid, shared/bellenoire.js). East of town on the
// bluff is Fort King George, where the King's soldiers died of fever in the 1720s; under it the coven's hired occultists
// keep their Lyceum (the chapter's story dungeon, levels 45 to 48). North-east is the Ridge, where the Gullah Geechee
// families keep their church, school and homes; north-west the pine flatwoods and the turpentine still on Cathead Creek;
// west, Lewis Island's old cypress in the river swamp; General's Island in the delta is contested ground; and out east in
// Altamaha Sound the Altamaha-ha has come up out of the deep, sick with the Widow's venom (the world boss).
// The villains are the planters and the occultists they pay. The people who were enslaved at Belle Noire are never
// monsters: the coven has bound their spirits in iron jars, and riders set them free.
(function (root) {
'use strict';
const isNode = typeof require === 'function' && typeof module !== 'undefined';
const S = isNode ? require('./sim.js') : root.WWS;
const C = isNode ? require('./content.js') : root.WWC;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const M = 'altamaha', DG = 'kinggeorge';

// ================= the ground =================
// the river's channels, west to east: [points, half width]
const MAIN = [[-320, 40], [-130, 40]];
const DARIEN = [[-130, 40], [-60, 12], [20, -4], [100, -8], [180, -4], [240, 8], [320, 20]];
const BUTLER = [[-130, 40], [-60, 90], [20, 104], [100, 102], [180, 92], [240, 84], [320, 80]];
const SOUTH = [[-130, 40], [-100, 140], [-40, 200], [40, 220], [140, 222], [240, 214], [320, 210]];
const CHANNELS = [[MAIN, 18, 'Altamaha River'], [DARIEN, 12, 'Darien River'], [BUTLER, 9, 'Butler River'], [SOUTH, 14, 'South Altamaha']];
const TOWN = { x0: 20, x1: 172, z0: -112, z1: -26 };           // Darien, on the bluff
const FORT = [212, -40];                                       // Fort King George
const RIDGE = [200, -168];                                     // the Ridge
const CAMP = [-150, -158];                                     // the Cathead Creek turpentine still
const LEWIS = [-215, 105];                                     // Lewis Island, the old cypress
const GEN = [-80, 48, 16];                                     // General's Island: contested ground
const BN = [90, 162];                                          // Belle Noire
const MILL = [112, 40];                                        // the Butler Island rice mill
const GRAVE = [236, -64];                                      // the soldiers' burying ground by the fort
const MARSH = [250, -104];                                     // the salt marsh where the Lyceum men gather herbs
const SOUND = [292, 150];                                      // Altamaha Sound
const ALTIE = [246, 150];                                      // where the Altamaha-ha comes up
const FIELDS = [[14, 18, 198, 80, 0.3], [-60, 116, -12, 170, 0.5]];   // [x0, z0, x1, z1, floor]: Butler Island and the old Belle Noire fields
const YARD = [78, 26, 134, 56];                                // the mill yard
const DOOR = { x: 212, z: -30 };                               // Fort King George's sally port
const RAIDDOOR = { x: 90.5, z: 140 };                          // the steps of Belle Noire
// raised roads over the water: [x0, z0, x1, z1, half width]
const CAUSE = [[90, -26, 90, 146, 3], [-60, -8, -60, 36, 3], [-170, 14, -170, 66, 3], [150, 196, 150, 250, 3]];
const WY = 0.6;
const segD = (ax, az, bx, bz, x, z) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz; let t = L ? ((x - ax) * dx + (z - az) * dz) / L : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const polyD = (P, x, z) => { let d = 1e9; for (let i = 0; i < P.length - 1; i++) { const v = segD(P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], x, z); if (v < d) d = v; } return d; };
const zAt = (P, x) => { if (x <= P[0][0]) return P[0][1]; for (let i = 0; i < P.length - 1; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1]; if (x <= bx) return az + (bz - az) * (x - ax) / (bx - ax); } return P[P.length - 1][1]; };
const northZ = (x) => x < -130 ? 40 - 18 : zAt(DARIEN, x) - 12;      // the north shore of the river
const waterD = (x, z) => { let d = 1e9; for (const [P, hw] of CHANNELS) d = Math.min(d, polyD(P, x, z) - hw); return d; };
W.AR_CHANNELS = CHANNELS; W.AR_TOWN = TOWN; W.AR_FORT = FORT; W.AR_RIDGE = RIDGE; W.AR_CAMP = CAMP; W.AR_LEWIS = LEWIS; W.AR_GEN = GEN; W.AR_BN = BN; W.AR_MILL = MILL;
W.AR_GRAVE = GRAVE; W.AR_MARSH = MARSH; W.AR_SOUND = SOUND; W.AR_ALTIE = ALTIE; W.AR_FIELDS = FIELDS; W.AR_YARD = YARD; W.AR_DOOR = DOOR; W.AR_RAIDDOOR = RAIDDOOR; W.AR_CAUSE = CAUSE;
W.AR_WATER = WY; W.AR_WATERD = waterD; W.AR_POLYD = polyD; W.AR_SEGD = segD; W.AR_NORTHZ = northZ;
W.AR_UP = (x, z) => northZ(x) - z;
W.AR_MARSHK = (x, z) => ss(236, 262, x) * (northZ(x) - z > 0 ? 1 : 0) + ss(232, 262, x) * (northZ(x) - z <= 0 ? 1 : 0);
W.AR_PINEK = (x, z) => ss(70, 150, northZ(x) - z) * (1 - ss(220, 250, x));
// a rice field cell: 0 outside the fields, 1 on a flooded floor, 2 on a dike
W.AR_FIELDAT = (x, z) => {
  for (const [x0, z0, x1, z1] of FIELDS) {
    if (x < x0 || x > x1 || z < z0 || z > z1) continue;
    if (x > YARD[0] && x < YARD[2] && z > YARD[1] && z < YARD[3]) return 0;
    const lx = x - x0, lz = z - z0, cx = lx % 22, cz = lz % 17;
    return (cx < 3 || cz < 3 || lx > x1 - x0 - 3 || lz > z1 - z0 - 3) ? 2 : 1;
  }
  return 0;
};
const FLATS = [[RIDGE[0], RIDGE[1], 30, 5.6], [CAMP[0], CAMP[1], 26, 5.6], [FORT[0], FORT[1], 22, 4.6], [GRAVE[0], GRAVE[1], 14, 4.4], [BN[0], BN[1], 40, 2.1], [GEN[0], GEN[1], 14, 1.6], [LEWIS[0] + 30, LEWIS[1] - 30, 12, 1.5]];
W.altamahaHeight = function (x, z) {
  let h = 1.25 + 0.22 * noise(x / 38, z / 38) + 0.08 * noise(x / 9 + 3, z / 9);
  // the mainland north of the river: the Darien bluff, then the pine flatwoods
  const up = northZ(x) - z;
  if (up > 0) h += 3.3 * ss(4, 26, up) + 1.2 * ss(60, 150, up) + 0.5 * noise(x / 50 + 5, z / 50) * ss(20, 60, up);
  // salt marsh to the east
  const mk = W.AR_MARSHK(x, z); h += (0.95 + 0.1 * noise(x / 14, z / 14) - h) * mk;
  // Darien and the other flats
  { const dx = Math.max(TOWN.x0 - x, 0, x - TOWN.x1), dz = Math.max(TOWN.z0 - z, 0, z - TOWN.z1); h += (4.6 - h) * ss(14, 0, Math.hypot(dx, dz)); }
  for (const [fx, fz, r, fy] of FLATS) h += (fy - h) * ss(r + 12, r, Math.hypot(x - fx, z - fz));
  // the rice fields: flooded squares inside their dikes
  const fa = W.AR_FIELDAT(x, z);
  if (fa) { const fl = x < 0 ? FIELDS[1][4] : FIELDS[0][4]; h = fa === 2 ? 1.7 : fl; }
  else if (x > YARD[0] && x < YARD[2] && z > YARD[1] && z < YARD[3]) h = 1.5;
  // the channels: banks, shallows, and the deep water in the middle
  for (const [P, hw] of CHANNELS) {
    const d = polyD(P, x, z); if (d > hw + 10) continue;
    h += (0.8 - h) * ss(hw + 10, hw + 2, d); h += (-0.3 - h) * ss(hw + 2, hw - 2, d); h += (-2.4 - h) * ss(hw * 0.7, hw * 0.35, d);
  }
  // the sound
  { const sd = Math.hypot(x - SOUND[0], z - SOUND[1]); if (sd < 44) h += (-2.6 - h) * ss(44, 28, sd); }
  // the raised roads
  for (const [x0, z0, x1, z1, w] of CAUSE) { const d = segD(x0, z0, x1, z1, x, z); if (d < w + 3) h = Math.max(h, h + (1.6 - h) * ss(w + 3, w, d)); }
  return h;
};
W.NOSWIM[M] = -1.0;
(W.CONTESTED = W.CONTESTED || {})[M] = [{ n: 'General\'s Island', x: GEN[0], z: GEN[1], r: GEN[2] + 6 }];

// ================= the towns =================
// [x, z, w (east-west), d (north-south), height, kind, label, face]
const TOWNB = [
  // Broad Street, north side, facing the street
  [36, -76, 14, 16, 10, 'courthouse', 'McIntosh County Courthouse', 's'], [54, -74, 12, 12, 7, 'store', 'Bell\'s Store', 's'], [72, -74, 12, 12, 7, 'saloon', 'The Altamaha Saloon', 's'],
  [110, -76, 14, 16, 11, 'hotel', 'The Oglethorpe Hotel', 's'], [128, -74, 12, 12, 7, 'office', 'Darien Timber Exchange', 's'], [146, -74, 12, 12, 6, 'smithy', 'Smithy', 's'],
  [162, -76, 12, 14, 9, 'church', 'St. Cyprian\'s Church', 's'],
  // Broad Street, south side
  [36, -46, 12, 12, 7, 'office', 'Post Office', 'n'], [54, -46, 12, 12, 7, 'bank', 'Bank of Darien', 'n'], [72, -46, 12, 12, 7, 'store', 'Ship Chandlery', 'n'],
  [110, -46, 12, 12, 7, 'depot', 'Darien Landing Office', 'n'], [128, -46, 12, 12, 8, 'warehouse', 'Timber Warehouse', 'n'], [146, -46, 12, 12, 6, 'stable', 'Livery Stable', 'n'],
  // behind Broad Street
  [60, -98, 12, 14, 10, 'church', 'First African Baptist Church', 's'], [120, -98, 14, 12, 8, 'school', 'Darien Academy', 's'],
  // the sawmill on the riverbank, west of town
  [0, -32, 18, 12, 8, 'sawmill', 'Darien Sawmill', 'n'],
];
const OUTB = [
  [FORT[0], FORT[1], 10, 10, 9, 'blockhouse', 'Fort King George Blockhouse', 's'],
  [RIDGE[0] - 4, RIDGE[1] - 8, 12, 14, 8, 'cottage', 'Ridge Praise House', 's'], [RIDGE[0] + 16, RIDGE[1] - 8, 12, 10, 6, 'school', 'Ridge School', 'w'], [RIDGE[0] - 16, RIDGE[1] + 12, 10, 10, 5, 'cabin', 'Grant House', 'e'],
  [86, 40, 10, 10, 5, 'cabin', 'Gibbs House', 'e'], [MILL[0], MILL[1], 14, 12, 8, 'mill', 'Butler Island Rice Mill', 'w'],
  [-172, 0, 10, 8, 5, 'cabin', 'Raftsmen\'s Shanty', 'e'], [236, 40, 10, 10, 5, 'cottage', 'Bar Pilot\'s House', 'w'], [-68, 42, 10, 8, 5, 'cabin', 'General\'s Island Toll House', 'w'],
  [CAMP[0] + 6, CAMP[1] - 10, 14, 10, 6, 'shed', 'Cathead Turpentine Still', 's'],
];
W.AR_BUILDINGS = TOWNB.concat(OUTB);
W.AR_BURY = [60, 196];                                         // the burying ground of the people of Belle Noire
const STREETS = [{ x0: 24, x1: 170, z0: -64, z1: -56 }, { x0: 86, x1: 94, z0: -110, z1: -26 }, { x0: 26, x1: 168, z0: -36, z1: -28 }, { x0: 50, x1: 56, z0: -92, z1: -64 }];
W.AR_STREETS = STREETS;
// Belle Noire itself: the burned house stands on its mound (drawn as a ruin); walls you can't walk through
const BNHOUSE = { x0: BN[0] - 12, x1: BN[0] + 12, z0: BN[1] - 12, z1: BN[1] + 4 };
W.AR_BNHOUSE = BNHOUSE;
const ROCKS = [[-200, -60, 6, 5, 4], [-60, -150, 5, 5, 4], [40, -170, 6, 5, 4], [160, -230, 6, 5, 4], [-250, -200, 7, 6, 5]];
W.AR_ROCKS = ROCKS;
const OBST = ROCKS.map(k => ({ x0: k[0] - k[2] / 2, x1: k[0] + k[2] / 2, z0: k[1] - k[3] / 2, z1: k[1] + k[3] / 2 })).concat([BNHOUSE]);

// ================= people =================
const RY = { e: Math.PI / 2, w: -Math.PI / 2, s: 0, n: Math.PI };
const frS = (z, d) => z + d / 2 + 2.5, frN = (z, d) => z - d / 2 - 2.5;
const NPCS = [
  { id: 'ar_landing', n: 'Wharfinger Lemuel Pike', t: 'Darien Landing', x: 110, z: frN(-46, 12), ry: RY.n, col: 0x2d3e5a, hat: 0x1a2436, look: 'cap', quest: true, lvl: 60,
    hello: 'Steamers to Brunswick and Savannah, and the spur line to anywhere you like. Timber goes out, sugar and flour come in, and since the black noon, crates for Belle Noire that nobody signs for.' },
  { id: 'ar_prof', n: 'Profesor Tomás Arriaga', t: 'The Oglethorpe Hotel', x: 106, z: frS(-76, 16), ry: RY.s, col: 0x2a2a3a, hat: 0x1a1a24, look: 'tophat', quest: true, lvl: 60,
    hello: 'Blackwood\'s ledger had one other debtor to the Widow: a coven on the Altamaha. I have been here a week. The river is sick, señor, and the old families meet at night at a house that burned fifteen years ago.' },
  { id: 'ar_inn', n: 'Mr. Hamilton Pruitt', t: 'The Oglethorpe Hotel', x: 114, z: frS(-76, 16), ry: RY.s, col: 0x3a2a2a, hat: null, vendor: true, lvl: 60,
    hello: 'Shrimp and grits in the morning, shad roe in season, and a room off the river where the mosquitoes are only sociable. The gentlemen from Belle Noire do not dine here. I prefer it that way.' },
  { id: 'ar_sheriff', n: 'Sheriff Absalom Reid', t: 'McIntosh County', x: 36, z: frS(-76, 16), ry: RY.s, col: 0x3a3428, hat: 0x1a1610, look: 'star', quest: true, lvl: 60,
    hello: 'I was elected by every man in this county who can vote, and that frightens the old families more than any ghost. They have hired riders to remind folks to stay home on election day. I mean to remind the riders of the law.' },
  { id: 'ar_store', sex: 'f', n: 'Mrs. Sophronia Bell', t: 'Bell\'s Store', x: 54, z: frS(-74, 12), ry: RY.s, col: 0x4a3a4a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 60,
    hello: 'Coffee, quinine, lamp oil and mosquito bar. Quinine sells best. Everybody on this river has the shakes by August, and this year it came in May.' },
  { id: 'ar_smith', n: 'Moses Freeman', t: 'Smithy', x: 146, z: frS(-74, 12), ry: RY.s, col: 0x3a2a22, hat: null, vendor: true, lvl: 60,
    hello: 'I shod horses on Butler Island when I was not my own man. Now the shop is mine and so is the sign. Bring me what is broken.' },
  { id: 'ar_post', sex: 'f', n: 'Miss Adelaide Fraser', t: 'Post Office', x: 36, z: frN(-46, 12), ry: RY.n, col: 0x4a3a4a, hat: null, look: 'bonnet', lvl: 60,
    talk: 'Letters for the Ridge, letters for the timber men, and a great many letters for Belle Noire with black wax on them. I do not open them. I wash my hands after.' },
  { id: 'ar_priest', n: 'Reverend Augustus Ward', t: 'St. Cyprian\'s Church', x: 162, z: frS(-76, 14), ry: RY.s, col: 0x141414, hat: null, quest: true, lvl: 60,
    hello: 'Our people built this church with their own hands, of oyster shell and lime, the way the old tabby was made. It has stood through one fever already this year. Something at the fort sends it.' },
  { id: 'ar_millman', n: 'Angus MacLeod', t: 'Darien Sawmill', x: 0, z: frN(-32, 12), ry: RY.n, col: 0x4a3a2a, hat: 0x2a2018, quest: true, lvl: 60,
    hello: 'My great-grandfather came over from Inverness with the Highlanders in thirty-six and called this place Darien. I cut the timber the rafts bring down. This summer the moss is climbing out of the trees and walking.' },
  { id: 'ar_deacon', n: 'Deacon Isaiah Grant', t: 'First African Baptist Church', x: 60, z: frS(-98, 14), ry: RY.s, col: 0x1a1a1a, hat: 0x141414, quest: true, lvl: 60,
    hello: 'I was born at Belle Noire. So was my mother. When the house burned in sixty-four we walked out and never went back. Now the old master\'s widow sits in that ruin with her kin and her mesmerists from up North, and the people who are buried there cannot rest.' },
  { id: 'ar_rootdoc', sex: 'f', n: 'Mother Ruth Grant', t: 'The Ridge', x: RIDGE[0] - 16 + 7.5, z: RIDGE[1] + 12, ry: RY.e, col: 0x3a3a4a, hat: null, look: 'bonnet', quest: true, lvl: 60,
    hello: 'Haint blue on the door frame and the window, child, and a broom across the threshold. That keeps a haint out. What those people at Belle Noire are doing is not haint business. They are keeping our dead in jars.' },
  { id: 'ar_teacher', sex: 'f', n: 'Miss Harriet Langley', t: 'Ridge School', x: RIDGE[0] + 16 - 8.5, z: RIDGE[1] - 8, ry: RY.w, col: 0x3a2a3a, hat: null, look: 'bonnet', quest: true, lvl: 60,
    hello: 'Forty scholars, from six years old to sixty. They learn their letters faster than any class I had in Philadelphia, because they know what it cost to be kept from them.' },
  { id: 'ar_fortkeeper', n: 'Sergeant Patrick Dunne', t: 'Fort King George', x: DOOR.x + 5, z: DOOR.z + 4, ry: RY.w, col: 0x2d3e5a, hat: 0x1a2436, look: 'cap', quest: true, lvl: 60,
    hello: 'Retired from the Fifth Infantry, and the county pays me to keep the cows off the old fort. Lately I keep other things off it, or try to. There are men in frock coats coming and going underneath it at all hours.' },
  { id: 'ar_rice', sex: 'f', n: 'Mrs. Phoebe Gibbs', t: 'Butler Island', x: 86 + 7.5, z: 40, ry: RY.e, col: 0x4a3a3a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 60,
    hello: 'Twelve families farm these fields on shares now, and the rice is ours to sell. This spring the water in the trunks came in black, and the drowned men came back up on the dikes with their whips. We know those men. We buried them ourselves.' },
  { id: 'ar_raftcap', n: 'Raft Captain Elias Toomer', t: 'Raftsmen\'s Shanty', x: -172 + 7.5, z: 0, ry: RY.e, col: 0x4a3a2a, hat: 0x6a5a40, quest: true, lvl: 60,
    hello: 'Two hundred miles down from the Ocmulgee on a raft of pine, steering by the bends. Every raftsman on this river knows the Altamaha. This spring she is strung across with silk at Lewis Island, and the rafts break up in it.' },
  { id: 'ar_pilot', n: 'Pilot Jonas Haynes', t: 'Altamaha Bar Pilot', x: 236 - 7.5, z: 40, ry: RY.w, col: 0x2a3a4a, hat: 0x1a2430, look: 'cap', quest: true, lvl: 60,
    hello: 'I bring the ships in over the bar to the sound. Thirty years, and I never saw the Altamaha-ha but once, a long way off. Now she comes up every afternoon, and she is sick. The water round her runs red.' },
  { id: 'ar_genkeep', sex: 'f', n: 'Mrs. Clarissa Whitfield', t: 'General\'s Island Toll House', x: -68 - 7.5, z: 42, ry: RY.w, col: 0x4a3a3a, hat: null, look: 'bonnet', quest: true, lvl: 60,
    hello: 'The blue and the gray both want the island, for the landing on the river. I collect the toll from both, and they both pay it, and then they shoot each other in my yard.' },
  { id: 'ar_hale', n: 'Agent Desmond Hale', t: 'Pinkerton National Detective Agency', x: RAIDDOOR.x + 7, z: RAIDDOOR.z - 4, ry: RY.w, col: 0x2a2a2a, hat: 0x141414, look: 'bowler', quest: true, lvl: 60,
    hello: 'Blackwood\'s ledger brought me south. The agency would like a word with the lady of Belle Noire, and so would the Widow, I think. It will take twenty riders to get through that door.' },
];
const TRAINERS = [{ id: 'ar_mentor', n: 'Doctor Nathaniel Ives', t: 'Mentor of Every Calling', x: 128, z: frS(-74, 12), ry: RY.s, col: 0x2a2a2a, hat: 0x1a1a1a, lvl: 60,
  hello: 'I was a surgeon with the Thirty-Third United States Colored Troops on these very islands. I learned more about fighting there than any academy teaches. I can train any Calling.' }];

// ================= creatures =================
const MOBS = {
  ar_regulator: { n: 'Belle Noire Regulator', kind: 'human', lvl: [40, 41], model: 'human', col: 0x3a3428, hat: 0x1a1610, kerchief: 0x5a1a1a, ranged: 22, speed: 1.0, atk: 2.7, social: 14, aggro: 13 },
  ar_mesmerist: { n: 'Lyceum Mesmerist', kind: 'human', lvl: [41, 42], model: 'human', col: 0x1a1a2a, hat: 0x0e0e16, kerchief: 0x6a3a8a, look: 'tophat', ranged: 22, speed: 1.0, atk: 2.7, social: 14, aggro: 13, school: 'shadow' },
  ar_overseer: { n: 'Drowned Overseer', kind: 'undead', lvl: [41, 43], model: 'human', col: 0x4a4a3a, hat: 0x2a2a1e, kerchief: 0x3a3a2a, hunch: true, speed: 0.95, atk: 2.8, social: 12, aggro: 12 },
  ar_medium: { n: 'Spiritualist Medium', kind: 'human', lvl: [42, 43], model: 'human', col: 0x2a1a2a, hat: null, kerchief: 0x6a3a8a, look: 'bonnet', skirt: true, sex: 'f', ranged: 22, speed: 1.0, atk: 2.7, social: 14, aggro: 13, school: 'shadow' },
  ar_ricewidow: { n: 'Rice-Field Widowling', kind: 'spider', lvl: [43, 44], model: 'spider', beast: 'spider', col: 0x140808, glow: 0xd01818, scale: 1.2, speed: 1.1, atk: 2.8, social: 12, aggro: 13, school: 'shadow' },
  ar_moss: { n: 'Moss Shambler', kind: 'elemental', lvl: [43, 44], model: 'wraith', col: 0x7a8a6a, glow: 0x9ab070, scale: 1.3, speed: 0.95, atk: 2.8, social: 10, aggro: 12 },
  ar_redcoat: { n: 'Fever-Dead Redcoat', kind: 'undead', lvl: [44, 46], model: 'human', col: 0x8a1a14, pants: 0xd8d0c0, hat: 0x141414, kerchief: 0xe8e0d0, look: 'cap', hunch: true, ranged: 24, speed: 0.95, atk: 2.8, social: 12, aggro: 13 },
  ar_cypress: { n: 'Lewis Island Weaver', kind: 'spider', lvl: [45, 47], model: 'spider', beast: 'spider', col: 0x1a0a0a, glow: 0xd02020, scale: 1.7, speed: 1.1, atk: 2.9, social: 12, aggro: 13, school: 'shadow' },
  ar_planter: { n: 'Belle Noire Planter', kind: 'human', lvl: [46, 48], model: 'human', col: 0xd8d0c0, pants: 0xc8c0b0, hat: 0xd8c8a0, kerchief: 0x1a1a1a, elite: true, ranged: 22, speed: 1.0, atk: 2.9, social: 16, aggro: 14, school: 'shadow' },
  ar_colonel: { n: 'Colonel Ambrose Marchbanks', kind: 'human', lvl: [48, 48], model: 'human', col: 0x6a6a72, hat: 0x2a2a2a, kerchief: 0xc0a060, look: 'tophat', elite: true, scale: 1.4, ranged: 26, speed: 1.0, atk: 3.0, social: 18, aggro: 18, named: true },
  ar_altie: { n: 'The Altamaha-ha', kind: 'beast', lvl: [50, 50], model: 'wolf', beast: 'serpent', col: 0x3a4a3a, glow: 0xd02020, elite: true, boss: true, wboss: true, scale: 6.0, ranged: 30, hpMul: 50, speed: 1.0, atk: 3.0, social: 0, aggro: 24, school: 'shadow',
    rise: 'Out in Altamaha Sound the water heaves and turns red. A long grey back rolls up, and a head like a horse\'s on a neck like a mast. The Altamaha-ha has come up, sick with the Widow\'s venom.' },
  // rare creatures
  ar_raftsman: { n: 'The Phantom Raftsman', kind: 'undead', lvl: [44, 44], model: 'wraith', col: 0x4a6a7a, glow: 0x8ac0d0, scale: 1.5, ranged: 22, speed: 1.05, atk: 2.8, social: 4, aggro: 12, named: true, rare: true, school: 'shadow' },
  ar_snapper: { n: 'Old Granddaddy, the Alligator Snapper', kind: 'beast', lvl: [46, 46], model: 'wolf', beast: 'snapper', col: 0x3a3a26, scale: 2.6, speed: 0.85, atk: 3.0, social: 4, aggro: 10, named: true, rare: true },
  ar_ricebird: { n: 'The Rice Bird King', kind: 'beast', lvl: [48, 48], model: 'wolf', beast: 'crow', col: 0x2a2418, scale: 1.4, speed: 1.2, atk: 2.9, social: 4, aggro: 12, named: true, rare: true },
  // underfoot
  ar_fiddler: { n: 'Fiddler Crab', kind: 'critter', lvl: [1, 1], model: 'wolf', beast: 'crab', col: 0x8a6a4a, scale: 0.35, speed: 1.0, atk: 0.5, social: 0, aggro: 0, critter: true, noloot: true },
};
const N = (n, s, cls, sfx, q) => ({ n, s, cls, q: q || 2, sfx });
const NAMED = {
  ar_colonel: { q: 3, ilb: 3, drops: 2, items: [
    N('Marchbanks\'s Grey Frock Coat', 'chest', 'csoldier', 'bulwark', 3), N('Regulator Captain\'s Colt', 'weapon', 'gunslinger', 'rattler', 3), N('Turpentine-Still Maul', 'weapon', 'warden', 'buffalo', 3),
    N('Cathead Creek Bowie', 'weapon', 'drifter', 'sidewinder', 3), N('Colonel\'s Watch Fob', 'trinket', 'madsci', 'prophet', 3), N('Black-Wax Signet', 'finger', 'hexer', 'raven', 3)] },
  ar_altie: { q: 3, ilb: 5, drops: 2, items: [
    N('Altamaha-ha Scale Duster', 'back', 'drifter', 'hawk', 3), N('Bar Pilot\'s Spyglass', 'trinket', 'gunslinger', 'rattler', 3), N('Sound-Water Lantern', 'weapon', 'lamplighter', 'prophet', 3),
    N('Tidewater Galvanic Coil', 'weapon', 'madsci', 'prophet', 3), N('River-Serpent Breastplate', 'chest', 'warden', 'bulwark', 3), N('Shell-Bank Pauldrons', 'shoulders', 'usoldier', 'bulwark', 3),
    N('Venom-Rinsed Hood', 'head', 'hexer', 'whirlwind', 3), N('Marsh-Tackey Spurs', 'feet', 'csoldier', 'gun', 3)] },
  ar_raftsman: { q: 2, ilb: 2, drops: 1, items: [N('Raftsman\'s Steering Oar', 'weapon', 'warden', 'buffalo'), N('Ocmulgee Pine Charm', 'trinket', 'lamplighter', 'preacher')] },
  ar_snapper: { q: 2, ilb: 3, drops: 1, items: [N('Snapper-Shell Buckler', 'offhand', 'warden', 'bulwark'), N('Beak-Bone Bracers', 'wrist', 'drifter', 'hawk')] },
  ar_ricebird: { q: 2, ilb: 3, drops: 1, items: [N('Rice Bird Feather Hat', 'head', 'gunslinger', 'rattler'), N('Bobolink Mantle', 'shoulders', 'hexer', 'prophet')] },
};

// ================= quests =================
const at = (x, z) => ({ x, z, map: M });
const QUESTS = {};
D.AR_CALLS = [];
// the six Personage capitals (shared/blacknoon.js adds Washington City and Richmond)
const CAPS = () => ['phoenix', 'nyc', 'nola', 'chicago', 'minneapolis', 'savannah'].map(c => [c, [].concat(W.RAIL_STATIONS[c] || [])[0]]).filter(c => c[1]);
for (const [cap, st] of CAPS()) {
  const id = 'ar_call_' + cap; D.AR_CALLS.push(id);
  QUESTS[id] = { n: 'The Other Debtor', giver: st, lvl: 40, req: [], at: at(106, frS(-76, 16)), fin: true, call: true,
    text: 'Profesor Arriaga of the Museo Nacional has wired again, from Darien, Georgia, on the Altamaha River. Blackwood of the Gilded Hourglass owed the Red Widow, and so does a coven of old rice planters there. He says the river is sick and the coven meets at a burned plantation house. He asks for riders. The spur line runs to Darien Landing.',
    obj: [{ k: 'talk', npc: 'ar_prof', n: 1, d: 'Find Profesor Arriaga at the Oglethorpe Hotel, Darien' }], xp: 14000, money: 4000, done: '' };
}
Object.assign(QUESTS, {
  ar_regulators: { n: 'Hired Riders', giver: 'ar_sheriff', lvl: 40, req: [], at: at(-50, -96),
    text: 'The old families pay riders to stop folks on the Darien road: freedmen going to the courthouse, raftsmen coming to town with their pay. They call themselves regulators. I call them highwaymen. Clear ten of them off the road.',
    obj: [{ k: 'kill', mobs: ['ar_regulator'], n: 10, d: 'Belle Noire Regulators' }], xp: 24000, money: 5000, gear: 'wrist', done: 'Ten. The road was full of wagons this morning, going both ways. That is how a road ought to look.' },
  ar_debtor: { n: 'Belle Noire', giver: 'ar_prof', lvl: 41, req: [], at: at(60, frS(-98, 14)),
    text: 'The coven meets at Belle Noire, across the river past Butler Island. I know nothing of the place but its name. Deacon Grant at the First African Baptist Church was born there. He will not speak of it to me. Perhaps he will speak to you.',
    obj: [{ k: 'talk', npc: 'ar_deacon', n: 1, d: 'Speak with Deacon Grant at the First African Baptist Church' }], xp: 14000, money: 3800, done: '' },
  ar_overseers: { n: 'The Drowned Overseers', giver: 'ar_rice', lvl: 41, req: [], at: at(60, 60),
    text: 'In the hurricane of twenty-four the river came over Butler Island and drowned the overseers in the fields. Now they are back on the dikes with their whips, and they do not know the world has changed. Show them. Eight of them.',
    obj: [{ k: 'kill', mobs: ['ar_overseer'], n: 8, d: 'Drowned Overseers' }], xp: 25000, money: 5200, gear: 'hands', done: 'Eight. My grandmother would have liked to see that. The children went out to the fields today without anybody walking them.' },
  ar_trunks: { n: 'Black Water in the Trunks', giver: 'ar_rice', lvl: 42, req: ['ar_overseers'], at: at(100, 22),
    text: 'The trunks are the gates in the dikes that let the river in and out. Somebody has stuffed them with red silk, and the water that comes through is black and kills the rice. Pull the silk out of eight of them.',
    obj: [{ k: 'pick', item: 'ar_plug', n: 8, d: 'Widow-Silk Plugs' }], xp: 23000, money: 5000, done: 'Eight! The water came in clear on the evening tide. The silk is the same as the profesor showed me. It comes from the same spider.' },
  ar_widowlings: { n: 'Spiders in the Rice', giver: 'ar_rice', lvl: 43, req: [], at: at(170, 40),
    text: 'Red-and-black spiders as big as dogs have come up out of the east fields. They bite the oxen and wrap the scarecrows. Kill eight of them.',
    obj: [{ k: 'kill', mobs: ['ar_ricewidow'], n: 8, d: 'Rice-Field Widowlings' }], xp: 26000, money: 5400, gear: 'legs', done: 'Eight. The fields are quiet. Quiet is a blessing out here.' },
  ar_jars: { n: 'What the Coven Kept', giver: 'ar_rootdoc', lvl: 42, req: [], at: at(MARSH[0] - 20, MARSH[1] + 10),
    text: 'The people the widow pays are no conjure folk, child. They are spiritualists and mesmerists from the cities, and they have learned to catch the dead in iron jars. They keep the people who were buried at Belle Noire, our people, to pay the spider. The ones who carry the jars gather herbs in the salt marsh by the fort. Bring me six jars and I will open them by the river the proper way.',
    obj: [{ k: 'drop', mobs: ['ar_mesmerist'], ch: 0.6, item: 'Iron-Banded Jar', n: 6, d: 'Iron-Banded Jars' }], xp: 25000, money: 5200,
    done: 'Six. I opened them at the water with a prayer and a song my mother taught me. The wind smelled of sweetgrass after. They are home now.' },
  ar_mesmerists: { n: 'The Lyceum', giver: 'ar_deacon', lvl: 42, req: ['ar_debtor'], at: at(MARSH[0] - 20, MARSH[1] + 10),
    text: 'The widow at Belle Noire brought down a society of mesmerists from Philadelphia. They call themselves the Lyceum of the Veil and they live under the old fort. They walk the marsh at night gathering what they need. Ten of them, and the Lord will forgive you.',
    obj: [{ k: 'kill', mobs: ['ar_mesmerist'], n: 10, d: 'Lyceum Mesmerists' }], xp: 26000, money: 5400, gear: 'waist', done: 'Ten. The marsh was quiet last night, for the first time since Easter.' },
  ar_mediums: { n: 'Table-Rapping', giver: 'ar_teacher', lvl: 43, req: [], at: at(-30, -54),
    text: 'The Lyceum\'s spiritualist ladies hold séances in the tabby ruins below town, where the old warehouses burned. They call up whatever answers. My scholars hear the knocking from the schoolhouse. Stop eight of them.',
    obj: [{ k: 'kill', mobs: ['ar_medium'], n: 8, d: 'Spiritualist Medium' }], xp: 26000, money: 5400, gear: 'feet', done: 'Eight. The knocking has stopped. The children can learn their sums in peace.' },
  ar_fortcall: { n: 'The Old Fort', giver: 'ar_sheriff', lvl: 44, req: [], at: at(DOOR.x + 5, DOOR.z + 4), fin: true,
    text: 'The Lyceum went to ground under Fort King George, east of town on the bluff. Sergeant Dunne keeps the place for the county. He has seen more than he has told me. Go and see him.',
    obj: [{ k: 'talk', npc: 'ar_fortkeeper', n: 1, d: 'Speak with Sergeant Dunne at Fort King George' }], xp: 14000, money: 3800, done: '' },
  ar_redcoats: { n: 'The King\'s Men', giver: 'ar_fortkeeper', lvl: 44, req: [], at: at(GRAVE[0], GRAVE[1] + 10),
    text: 'A hundred and fifty years ago the King sent a company of soldiers to hold this bluff, and the fever took them one by one. They are buried behind the fort. The Lyceum has woken them, and they stand guard again in their red coats. Put eight of them back in the ground.',
    obj: [{ k: 'kill', mobs: ['ar_redcoat'], n: 8, d: 'Fever-Dead Redcoats' }], xp: 27000, money: 5600, gear: 'shoulders', done: 'Eight. I said a word over them. A soldier should not be made to stand guard forever.' },
  ar_moss: { n: 'The Moss Walks', giver: 'ar_millman', lvl: 44, req: [], at: at(-100, -40),
    text: 'The Spanish moss in the river swamp west of the mill has got up out of the trees and walks about in the shape of men. It chokes the log boom and smothers my sawyers. Pull eight of the things apart.',
    obj: [{ k: 'kill', mobs: ['ar_moss'], n: 8, d: 'Moss Shamblers' }], xp: 27000, money: 5600, gear: 'head', done: 'Eight. The boom is clear. I have stuffed a mattress with what was left. It does not move. Mostly.' },
  ar_pins: { n: 'Broken Rafts', giver: 'ar_raftcap', lvl: 45, req: [], at: at(LEWIS[0] + 15, LEWIS[1] - 25),
    text: 'Three rafts broke up in the webs at Lewis Island this month, and the pins that held them washed up on the shore. A raftsman can build a raft again with good pins. Gather eight of them from the island shore.',
    obj: [{ k: 'pick', item: 'ar_pin', n: 8, d: 'Timber Raft Pins' }], xp: 24000, money: 5200, done: 'Eight good pins. We will have a raft on the river by Sunday.' },
  ar_weavers: { n: 'Silk on the River', giver: 'ar_raftcap', lvl: 46, req: [], at: at(LEWIS[0], LEWIS[1]),
    text: 'The old cypress on Lewis Island is a thousand years old, and now it is hung with webs from bank to bank. The spinners are as big as a mule. Kill eight of them so the rafts can come down.',
    obj: [{ k: 'kill', mobs: ['ar_cypress'], n: 8, d: 'Lewis Island Weavers' }], xp: 29000, money: 6000, gear: 'back', done: 'Eight. A raft came through this morning with the crew singing. The webs went all the way back upstream, they say. Toward the west.' },
  ar_general: { n: 'General\'s Island', giver: 'ar_sheriff', lvl: 45, req: [], at: at(-68 - 7.5, 42), fin: true,
    text: 'General\'s Island lies in the delta west of Butler Island, and the blue and the gray both claim its landing. Their patrols fight there every day. If you ride that way, mind your colours, and look in on Mrs. Whitfield at the toll house.',
    obj: [{ k: 'talk', npc: 'ar_genkeep', n: 1, d: 'Speak with the keeper of the General\'s Island Toll House' }], xp: 14000, money: 3800, done: '' },
  ar_colonel: { n: 'The Regulator Colonel', giver: 'ar_sheriff', lvl: 48, req: ['ar_regulators'], at: at(CAMP[0], CAMP[1]),
    text: 'The regulators answer to Colonel Ambrose Marchbanks, brother-in-law to the widow at Belle Noire. He keeps his riders at the turpentine still on Cathead Creek, up in the pines. I have a warrant for him and no deputies who will serve it. End him.',
    obj: [{ k: 'kill', mobs: ['ar_colonel'], n: 1, d: 'Colonel Ambrose Marchbanks' }], xp: 36000, money: 9000, gq: 3, done: 'Marchbanks. In his saddlebag, a letter in a lady\'s hand: When the Widow is paid, the old order comes back to the river, and every field is ours again. It is signed C. M.' },
  ar_planters: { n: 'The Old Families', giver: 'ar_deacon', lvl: 47, req: ['ar_debtor'], at: at(BN[0] - 46, BN[1] + 10),
    text: 'The widow has called her kin home to Belle Noire: cousins and in-laws from every old rice family on the coast, in their white linen, who lost everything in the war and want it back. They walk the grounds round the house. Eight of them.',
    obj: [{ k: 'kill', mobs: ['ar_planter'], n: 8, d: 'Belle Noire Planters' }], xp: 30000, money: 6400, gear: 'chest', gq: 3, done: 'Eight. God help me, I knew some of their faces.' },
  ar_letters: { n: 'Letters with Black Wax', giver: 'ar_deacon', lvl: 47, req: ['ar_debtor'], at: at(BN[0] - 46, BN[1] + 10),
    text: 'Every one of the old families carries letters sealed with black wax. Bring me five, and the profesor can read what they have bargained for.',
    obj: [{ k: 'drop', mobs: ['ar_planter'], ch: 0.65, item: 'Letter Sealed with Black Wax', n: 5, d: 'Letters Sealed with Black Wax' }], xp: 26000, money: 5600,
    done: 'The profesor read them to me. They have sold Belle Noire to the Red Widow, and the river with it, for the old days back. And the Mesmerist under the fort keeps the bargain for them.' },
  ar_pilot: { n: 'Down to the Sound', giver: 'ar_prof', lvl: 46, req: [], at: at(236 - 7.5, 40), fin: true,
    text: 'The venom runs down the river with the coven\'s black water, and at the mouth it has reached something old. Pilot Haynes at the east end of Butler Island brings the ships over the bar. He has seen it. Ask him.',
    obj: [{ k: 'talk', npc: 'ar_pilot', n: 1, d: 'Speak with Pilot Haynes at the Bar Pilot\'s House' }], xp: 14000, money: 3800, done: '' },
  ar_altie: { n: 'The Altamaha-ha', giver: 'ar_pilot', lvl: 50, req: [], at: at(ALTIE[0], ALTIE[1]),
    text: 'The Altamaha-ha is no devil. She has lived in the sound since before Oglethorpe, and the only harm she ever did was to frighten a fisherman. Now the venom has her, and she rises every afternoon and wrecks whatever she finds. It will take many riders to drive it out of her. Do not kill her if you can help it. Make her sick enough of the fight to go back down.',
    obj: [{ k: 'kill', mobs: ['ar_altie'], n: 1, d: 'The Altamaha-ha' }], xp: 45000, money: 15000, gq: 4,
    done: 'She went down slow and the water ran clear behind her, and the profesor says the morning star showed in the daylight again for a moment. The serpent is still poisoned, he says. But he saw us.' },
});
const ORDER = D.AR_CALLS.concat(['ar_regulators', 'ar_debtor', 'ar_overseers', 'ar_trunks', 'ar_widowlings', 'ar_jars', 'ar_mesmerists', 'ar_mediums', 'ar_fortcall', 'ar_redcoats',
  'ar_moss', 'ar_pins', 'ar_weavers', 'ar_general', 'ar_colonel', 'ar_planters', 'ar_letters', 'ar_pilot', 'ar_altie']);
D.AR_QUESTS = ORDER.filter(id => !D.AR_CALLS.includes(id));
if (D.Q && D.Q.canTake) {
  const base = D.Q.canTake;
  D.Q.canTake = (ch, id) => { if (D.AR_CALLS.includes(id) && D.AR_CALLS.some(c => ch.qdone[c] || ch.quests[c])) return false; return base(ch, id); };
}

// ================= the region =================
const giverFaction = {}; for (const q of Object.values(QUESTS)) if (q.giver.indexOf('ar_') === 0) giverFaction[q.giver] = 'altamaha';
W.defineRegion({
  id: M, n: 'The Altamaha', home: 'Darien', state: 'Georgia', personage: null, lvl: [40, 50], third: true, tier: 6, lon: -81.43, lat: 31.37,
  sky: { hor: 0xe8e4d4, top: 0x5a88c0, sun: 0xfff0d8, k: 0.34 },
  height: W.altamahaHeight, buildings: W.AR_BUILDINGS, streets: STREETS, obst: OBST,
  start: { x: 100, z: -60 }, grave: { x: 100, z: -122 }, rail: { x: 110, z: -60, npc: 'ar_landing' },
  labels: [['Darien', 96, -124], ['Broad Street', 96, -66], ['Darien River', 40, -14], ['Butler Island', 110, 64], ['Butler River', 140, 104], ['Belle Noire', BN[0], BN[1] + 28], ['South Altamaha', 60, 232],
    ['Fort King George', FORT[0], FORT[1] - 18], ['The Ridge', RIDGE[0], RIDGE[1] - 28], ['Cathead Creek', CAMP[0], CAMP[1] - 26], ['The Pine Flatwoods', -60, -220], ['Lewis Island', LEWIS[0], LEWIS[1] + 24],
    ['General\'s Island', GEN[0], GEN[1] + 22], ['Altamaha Sound', SOUND[0], SOUND[1] - 50], ['The Salt Marsh', MARSH[0], MARSH[1] - 24], ['Altamaha River', -240, 40]],
  area(x, z) {
    if (x > TOWN.x0 - 30 && x < TOWN.x1 + 6 && z > TOWN.z0 - 6 && z < TOWN.z1 + 10 && W.AR_UP(x, z) > 0) return 'Darien';
    if (W.contestedAt(M, x, z)) return 'General\'s Island';
    if (Math.hypot(x - FORT[0], z - FORT[1]) < 30 || Math.hypot(x - GRAVE[0], z - GRAVE[1]) < 18) return 'Fort King George';
    if (Math.hypot(x - RIDGE[0], z - RIDGE[1]) < 40) return 'The Ridge';
    if (Math.hypot(x - CAMP[0], z - CAMP[1]) < 36) return 'Cathead Creek';
    if (Math.hypot(x - BN[0], z - BN[1]) < 50) return 'Belle Noire';
    if (Math.hypot(x - SOUND[0], z - SOUND[1]) < 64) return 'Altamaha Sound';
    if (Math.hypot(x - LEWIS[0], z - LEWIS[1]) < 50) return 'Lewis Island';
    if (waterD(x, z) < 0) { let best = 'Altamaha River', bd = 1e9; for (const [P, hw, n] of CHANNELS) { const d = polyD(P, x, z) - hw; if (d < bd) { bd = d; best = n; } } return best; }
    if (W.AR_MARSHK(x, z) > 0.5) return 'The Salt Marsh';
    if (x > 0 && x < 240 && z > 8 && z < 92) return 'Butler Island';
    if (W.AR_UP(x, z) > 70) return 'The Pine Flatwoods';
    return 'The Altamaha';
  },
  npcs: NPCS, trainers: TRAINERS, mobs: MOBS, named: NAMED,
  spawns: [['ar_regulator', -50, -96, 22, 9], ['ar_regulator', -110, -130, 14, 4],
    ['ar_mesmerist', MARSH[0] - 14, MARSH[1] + 6, 20, 9], ['ar_mesmerist', 262, -150, 12, 4],
    ['ar_overseer', 60, 60, 20, 8], ['ar_overseer', 150, 64, 14, 4],
    ['ar_medium', -30, -54, 14, 8], ['ar_medium', 10, -80, 10, 3],
    ['ar_ricewidow', 172, 40, 16, 8], ['ar_ricewidow', 200, 66, 10, 3],
    ['ar_moss', -100, -40, 18, 8], ['ar_moss', -60, -20, 10, 3],
    ['ar_redcoat', GRAVE[0] + 4, GRAVE[1] + 8, 12, 8], ['ar_redcoat', 250, -30, 10, 3],
    ['ar_cypress', LEWIS[0], LEWIS[1], 20, 8], ['ar_cypress', LEWIS[0] - 40, LEWIS[1] + 40, 12, 3],
    ['ar_planter', BN[0] - 46, BN[1] + 10, 14, 7], ['ar_planter', BN[0] + 40, BN[1] - 6, 12, 4],
    ['ar_colonel', CAMP[0] + 4, CAMP[1] + 2, 2, 1], ['ar_altie', ALTIE[0], ALTIE[1], 2, 1],
    ['ar_raftsman', -250, -2, 4, 1], ['ar_snapper', -40, 150, 4, 1], ['ar_ricebird', 130, 70, 4, 1],
    ['ar_fiddler', 250, 110, 26, 6], ['ar_fiddler', 200, 6, 20, 4], ['ar_fiddler', 270, -60, 20, 4]],
  picks: { ar_plug: { hint: 'A wad of red silk stuffed into a rice trunk. Mrs. Gibbs wants it pulled.' }, ar_pin: { hint: 'An oak pin from a broken timber raft, washed up on Lewis Island. Captain Toomer wants it.' } },
  pickups: [['ar_plug', 105, 50, 50, 10, 'Widow-Silk Plug'], ['ar_pin', LEWIS[0] + 15, LEWIS[1] - 25, 18, 10, 'Timber Raft Pin']],
  nodes: [['sage', -40, -120, 40, 4], ['sage', 180, -120, 30, 4], ['copper', -30, -50, 16, 3], ['copper', FORT[0] - 10, FORT[1] + 20, 14, 3], ['silver', LEWIS[0] - 20, LEWIS[1] + 10, 24, 4],
    ['silver', -200, -100, 26, 3], ['ghost', LEWIS[0] + 30, LEWIS[1] - 10, 24, 4], ['ghost', GRAVE[0], GRAVE[1], 12, 3], ['ghost', BN[0] + 30, BN[1] + 30, 16, 3]],
  quests: QUESTS, order: ORDER,
  explore: [['Darien', 96, -62, 40], ['Fort King George', FORT[0], FORT[1], 18], ['The Ridge', RIDGE[0], RIDGE[1], 24], ['Cathead Creek', CAMP[0], CAMP[1], 20], ['The Pine Flatwoods', -60, -220, 40],
    ['Butler Island', 110, 50, 40], ['Belle Noire', BN[0], BN[1], 26], ['Lewis Island', LEWIS[0], LEWIS[1], 30], ['General\'s Island', GEN[0], GEN[1], 18], ['Altamaha Sound', ALTIE[0], ALTIE[1], 26],
    ['The Salt Marsh', MARSH[0], MARSH[1], 26], ['The Tabby Ruins', -30, -54, 16]],
  mailboxes: [{ x: 100, z: -55 }, { x: RIDGE[0] + 2, z: RIDGE[1] + 4 }, { x: 96, z: 56 }], forge: { x: 140, z: -55, n: 'Darien forge' },
  rails: CAPS().map(c => [M, c[0], 40]),
  repairers: ['ar_smith'],
  svc: { ar_store: ['vendor'], ar_inn: ['vendor'], ar_landing: ['travel'], ar_post: ['bank'], ar_smith: ['vendor'], ar_rice: ['vendor'], ar_mentor: ['trainer'] },
  notes: { ar_store: 'General store: tonics, coffee, sells your junk', ar_inn: 'Hotel: food and drink', ar_landing: 'Spur line to every capital', ar_post: 'Post office and mailbox',
    ar_smith: 'Repairs your gear', ar_mentor: 'Trains every Calling', ar_deacon: 'Quartermaster, Altamaha goods', ar_fortkeeper: 'The way into Fort King George',
    ar_hale: 'The way into Belle Noire (20-rider raid)', ar_rice: 'Rice, greens and fish' },
  factions: { altamaha: { n: 'The Altamaha', d: 'The townsfolk of Darien, the families of the Ridge, the rice farmers of Butler Island and the raftsmen of the river. Friendly or better opens Deacon Grant\'s goods.', qm: 'ar_deacon' } },
  giverFaction,
  killRep: { ar_regulator: [['altamaha', 5]], ar_mesmerist: [['altamaha', 6]], ar_overseer: [['altamaha', 6]], ar_medium: [['altamaha', 6]], ar_ricewidow: [['altamaha', 6]], ar_moss: [['altamaha', 6]],
    ar_redcoat: [['altamaha', 6]], ar_cypress: [['altamaha', 7]], ar_planter: [['altamaha', 14]], ar_colonel: [['altamaha', 260]], ar_altie: [['altamaha', 500]],
    ar_raftsman: [['altamaha', 60]], ar_snapper: [['altamaha', 60]], ar_ricebird: [['altamaha', 60]] },
  factionGoods: { altamaha: [[4, 'back', 2, 44, 'Altamaha Mosquito-Bar Duster', 20000], [5, 'trinket', 2, 46, 'Ridge Haint-Blue Charm', 26000], [6, 'weapon', 3, 48, 'Darien Timber Rifle', 52000], [6, 'chest', 3, 50, 'Freedman\'s Sunday Coat', 58000]] },
  questRep: { ar_colonel: 900, ar_altie: 1300 },
});

// ================= Fort King George =================
// walkable rectangles [x0, z0, x1, z1]; neighbours overlap
W.KINGGEORGE = [
  [-10, -6, 10, 14],        // the sally port, through the palisade
  [-30, -44, 30, -4],       // the parade ground
  [-14, -70, 14, -40],      // the blockhouse
  [26, -40, 70, -24],       // the barracks
  [62, -84, 92, -30],       // the officers' quarters
  [-70, -40, -26, -24],     // the burying ground
  [-90, -90, -60, -30],     // the magazine stair, down into the tabby
  [-110, -150, -40, -86],   // the Lyceum: the séance hall
  [-50, -170, 30, -140],    // the fever ward
  [20, -220, 80, -160],     // the cistern
  [30, -290, 110, -214],    // Wexley's observatory
];
W.ROOMS[DG] = W.KINGGEORGE;
W.KG_START = { x: 0, z: 8 };
W.KG_EXIT = { x: 0, z: 12 };
W.KG_SPAWNS = [
  ['kg_redcoat', -18, -16], ['kg_redcoat', 18, -16], ['kg_redcoat', -10, -32], ['kg_redcoat', 10, -32],
  ['kg_redcoat', -8, -50], ['kg_redcoat', 8, -50],
  ['kg_sergeant', 0, -60],
  ['kg_redcoat', 40, -32], ['kg_redcoat', 58, -32], ['kg_orderly', 76, -50], ['kg_orderly', 78, -70],
  ['kg_redcoat', -40, -32], ['kg_redcoat', -58, -32], ['kg_adept', -74, -50], ['kg_adept', -76, -76],
  ['kg_adept', -96, -100], ['kg_sitter', -60, -100], ['kg_sitter', -96, -136], ['kg_adept', -56, -136],
  ['kg_medium', -75, -118],
  ['kg_orderly', -36, -150], ['kg_orderly', -36, -162], ['kg_orderly', 16, -150],
  ['kg_fever', -6, -155],
  ['kg_widowling', 26, -176], ['kg_widowling', 74, -176], ['kg_widowling', 28, -210], ['kg_widowling', 72, -210],
  ['kg_widow', 50, -192],
  ['kg_adept', 40, -230], ['kg_adept', 100, -230], ['kg_sitter', 40, -276], ['kg_sitter', 100, -276],
  ['kg_wexley', 70, -258],
];
const BOSSES = ['kg_sergeant', 'kg_medium', 'kg_fever', 'kg_widow', 'kg_wexley'];
D.KG_BOSSES = BOSSES;
const dng = { dng: true };
Object.assign(D.MOBS, {
  kg_redcoat: Object.assign({ n: 'Fever-Dead Grenadier', kind: 'undead', lvl: [45, 46], model: 'human', col: 0x8a1a14, pants: 0xd8d0c0, hat: 0x141414, kerchief: 0xe8e0d0, look: 'cap', hunch: true, elite: true, ranged: 22, speed: 0.95, atk: 2.8, social: 14, aggro: 13 }, dng),
  kg_orderly: Object.assign({ n: 'Fever Orderly', kind: 'undead', lvl: [46, 46], model: 'human', col: 0xc8c0a8, hat: null, kerchief: 0xc8c040, hunch: true, elite: true, speed: 0.95, atk: 2.8, social: 14, aggro: 12, school: 'shadow' }, dng),
  kg_adept: Object.assign({ n: 'Lyceum Adept', kind: 'human', lvl: [46, 47], model: 'human', col: 0x1a1a2a, hat: 0x0e0e16, kerchief: 0x6a3a8a, look: 'tophat', elite: true, ranged: 22, speed: 1.0, atk: 2.8, social: 14, aggro: 13, school: 'shadow' }, dng),
  kg_sitter: Object.assign({ n: 'Entranced Séance Sitter', kind: 'human', lvl: [46, 46], model: 'human', col: 0x3a2a3a, hat: null, look: 'bonnet', skirt: true, sex: 'f', hunch: true, elite: true, speed: 0.95, atk: 2.6, social: 14, aggro: 12, school: 'shadow' }, dng),
  kg_widowling: Object.assign({ n: 'Cistern Widowling', kind: 'spider', lvl: [47, 47], model: 'spider', beast: 'spider', col: 0x140808, glow: 0xd01818, elite: true, speed: 1.1, atk: 2.7, social: 14, aggro: 12, school: 'shadow' }, dng),
  kg_picket: Object.assign({ n: 'Redcoat Picket', kind: 'undead', lvl: [46, 46], model: 'human', col: 0x8a1a14, hat: 0x141414, look: 'cap', hunch: true, ranged: 20, speed: 1.0, atk: 2.3, social: 0, aggro: 25, noloot: true }, dng),
  kg_ecto: Object.assign({ n: 'Ectoplasm', kind: 'undead', lvl: [46, 46], model: 'wraith', col: 0xd8e8d0, glow: 0xb0ffc0, speed: 1.0, atk: 2.3, social: 0, aggro: 25, noloot: true, school: 'shadow' }, dng),
  kg_miasma: Object.assign({ n: 'Fever Miasma', kind: 'elemental', lvl: [47, 47], model: 'wisp', col: 0xc8c040, glow: 0xe0e060, scale: 1.1, speed: 1.0, atk: 2.3, social: 0, aggro: 25, noloot: true }, dng),
  kg_egg: Object.assign({ n: 'Cistern Hatchling', kind: 'spider', lvl: [47, 47], model: 'spider', beast: 'spider', col: 0x3a0808, glow: 0xff3030, scale: 0.5, speed: 1.2, atk: 2.0, social: 0, aggro: 25, noloot: true }, dng),
  kg_double: Object.assign({ n: 'Mesmeric Double', kind: 'human', lvl: [48, 48], model: 'human', col: 0x1a1a2a, hat: 0x0e0e16, kerchief: 0x6a3a8a, look: 'tophat', glow: 0x9a6aff, ranged: 22, speed: 1.0, atk: 2.4, social: 0, aggro: 25, noloot: true, school: 'shadow' }, dng),
  kg_sergeant: Object.assign({ n: 'Colour Sergeant Hugh Pell, of the Independent Company', kind: 'undead', lvl: [46, 46], model: 'human', col: 0x9a1a14, pants: 0xd8d0c0, hat: 0x141414, kerchief: 0xe8e0d0, look: 'cap', elite: true, boss: true, scale: 1.9, ranged: 24, speed: 0.95, atk: 2.9, social: 0, aggro: 20, hpMul: 20 }, dng),
  kg_medium: Object.assign({ n: 'Mrs. Eudora Pickering, the Table-Rapper', kind: 'human', lvl: [46, 46], model: 'human', col: 0x2a1a2a, hat: null, kerchief: 0x6a3a8a, look: 'bonnet', skirt: true, sex: 'f', elite: true, boss: true, scale: 1.7, ranged: 24, speed: 0.95, atk: 2.9, social: 0, aggro: 20, school: 'shadow', hpMul: 20 }, dng),
  kg_fever: Object.assign({ n: 'Yellow Jack, the Fever', kind: 'undead', lvl: [47, 47], model: 'wraith', col: 0xc8b040, glow: 0xe8d040, elite: true, boss: true, scale: 2.4, ranged: 22, speed: 0.95, atk: 2.9, social: 0, aggro: 20, school: 'shadow', hpMul: 22 }, dng),
  kg_widow: Object.assign({ n: 'The Cistern Widow', kind: 'spider', lvl: [47, 47], model: 'spider', beast: 'spider', col: 0x1a0a0a, glow: 0xd02020, elite: true, boss: true, scale: 3.4, speed: 0.95, atk: 3.0, social: 0, aggro: 20, school: 'shadow', hpMul: 26 }, dng),
  kg_wexley: Object.assign({ n: 'Doctor Silas Wexley, the Mesmerist', kind: 'human', lvl: [48, 48], model: 'human', col: 0x0e0e16, hat: 0x08080e, kerchief: 0x6a3a8a, look: 'tophat', elite: true, boss: true, scale: 1.9, ranged: 24, speed: 0.95, atk: 3.0, social: 0, aggro: 24, school: 'shadow', hpMul: 28 }, dng),
});
D.DUNGEONS[DG] = { n: 'Fort King George', map: DG, zone: M, door: DOOR, start: W.KG_START, exit: W.KG_EXIT, exitName: 'Sally Port', exitTitle: 'Back out onto the bluff',
  spawns: W.KG_SPAWNS, min: 43, lo: 45, hi: 48, last: 'kg_wexley', story: 'Black Noon Rising, chapter three',
  blurb: 'Fort King George on the bluff east of Darien, and the Lyceum of the Veil beneath it. Black Noon Rising, chapter three. Five bosses: Colour Sergeant Pell, the Table-Rapper, Yellow Jack, the Cistern Widow and Doctor Wexley, the Mesmerist.' };
D.GEO[DG] = { lon: -81.42, lat: 31.36, n: 'Fort King George', state: 'Georgia' };
const E = (n, s, cls, sfx) => ({ n, s, cls, q: 3, sfx });
Object.assign(D.NAMED, {
  kg_sergeant: { q: 3, ilb: 5, drops: 2, items: [
    E('Colour Sergeant\'s Halberd', 'weapon', 'warden', 'buffalo'), E('Independent Company Coat', 'chest', 'usoldier', 'bulwark'), E('King George\'s Shilling', 'trinket', 'gunslinger', 'rattler'),
    E('Grenadier\'s Mitre Cap', 'head', 'csoldier', 'gun'), E('Brown Bess Musket', 'weapon', 'gunslinger', 'rattler'), E('Pipeclay Crossbelt', 'waist', 'drifter', 'hawk')] },
  kg_medium: { q: 3, ilb: 5, drops: 2, items: [
    E('Spirit Trumpet', 'offhand', 'hexer', 'prophet'), E('Table-Rapper\'s Shawl', 'back', 'lamplighter', 'preacher'), E('Planchette Charm', 'trinket', 'madsci', 'prophet'),
    E('Séance Gloves', 'hands', 'hexer', 'raven'), E('Cabinet Medium\'s Bonnet', 'head', 'lamplighter', 'prophet'), E('Rapping Cane', 'weapon', 'drifter', 'sidewinder')] },
  kg_fever: { q: 3, ilb: 6, drops: 2, items: [
    E('Yellow Jack\'s Flag', 'back', 'warden', 'bulwark'), E('Quinine-Bark Bracers', 'wrist', 'lamplighter', 'preacher'), E('Fever-Dream Galvanic Rod', 'weapon', 'madsci', 'prophet'),
    E('Shaking Ague Knives', 'weapon', 'drifter', 'sidewinder'), E('Miasma Lantern', 'weapon', 'hexer', 'whirlwind'), E('Fever Ward Boots', 'feet', 'usoldier', 'hawk')] },
  kg_widow: { q: 3, ilb: 6, drops: 2, items: [
    E('Cistern Widow\'s Fang', 'weapon', 'drifter', 'sidewinder'), E('Wellhead Greaves', 'legs', 'warden', 'bulwark'), E('Widow-Silk Wraps', 'wrist', 'hexer', 'prophet'),
    E('Red Hourglass Pendant', 'neck', 'lamplighter', 'prophet'), E('Cistern-Diver\'s Repeater', 'weapon', 'gunslinger', 'rattler'), E('Silk-Bound Belt', 'waist', 'csoldier', 'gun')] },
  kg_wexley: { q: 3, ilb: 7, drops: 2, items: [
    E('Wexley\'s Mesmeric Watch', 'trinket', 'hexer', 'prophet'), E('Lyceum of the Veil Robe', 'chest', 'hexer', 'raven'), E('Animal-Magnetism Engine', 'weapon', 'madsci', 'prophet'),
    E('Observatory Glass', 'offhand', 'lamplighter', 'prophet'), E('Hypnotist\'s Derringer', 'weapon', 'gunslinger', 'rattler'), E('Veil-Cutter', 'weapon', 'drifter', 'sidewinder'),
    E('Philadelphia Frock Coat', 'chest', 'usoldier', 'bulwark'), E('Trance-Breaker Maul', 'weapon', 'warden', 'buffalo')] },
});
// dungeon quests, from the fort's keeper and the town
const atDoor = { x: DOOR.x + 5, z: DOOR.z + 4, map: M };
Object.assign(D.QUESTS, {
  kg_pell: { n: 'Stand Down, Sergeant', giver: 'ar_fortkeeper', lvl: 45, req: [], at: atDoor,
    text: 'Under the blockhouse the Lyceum has raised the King\'s own colour sergeant, Hugh Pell, and he drills his dead men on the parade ground every night. A soldier to a soldier: take a posse in and give him leave to stand down.',
    obj: [{ k: 'kill', mobs: ['kg_sergeant'], n: 1, d: 'Colour Sergeant Hugh Pell' }], xp: 42000, money: 11000, gq: 3, done: 'Stood down. I will put a stone up for him. The county will pay, or I will.' },
  kg_yellowjack: { n: 'Yellow Jack', giver: 'ar_priest', lvl: 46, req: [], at: atDoor,
    text: 'The fever that killed the King\'s soldiers never left the fort, and the Lyceum has given it a shape. They call it Yellow Jack, after the flag the ships fly when the fever is aboard. It is sending the fever up the river into my congregation. Go down and end it.',
    obj: [{ k: 'kill', mobs: ['kg_fever'], n: 1, d: 'Yellow Jack, the Fever' }], xp: 42000, money: 11000, gq: 3, done: 'The fever broke in town last night, every case at once. The doctor cannot explain it. I can.' },
  kg_wexley: { n: 'The Mesmerist', giver: 'ar_prof', lvl: 47, req: ['ar_letters'], at: atDoor,
    text: 'The bargain was made by Doctor Silas Wexley of the Lyceum of the Veil, a mesmerist from Philadelphia, who sold the widow of Belle Noire on the Red Widow and keeps the venom in the fort\'s old cistern. He holds the coven together. Break the man and you break the spell.',
    obj: [{ k: 'kill', mobs: ['kg_wexley'], n: 1, d: 'Doctor Silas Wexley' }], xp: 56000, money: 16000, gear: 'hands', gq: 3,
    done: 'His last notes, señor: The Coven Mother waits at Belle Noire with all her kin, and when the Widow is paid in full the old order rises on the river. Agent Hale has come south with Blackwood\'s ledger. He is gathering twenty riders on the steps of Belle Noire.' },
});
D.KG_QUESTS = ['kg_pell', 'kg_yellowjack', 'kg_wexley'];
D.QUEST_ORDER.push(...D.KG_QUESTS);
D.BLACK_NOON = Object.assign(D.BLACK_NOON || {}, { chapter: 3, chapters: Object.assign((D.BLACK_NOON && D.BLACK_NOON.chapters) || {}, { 3: { zone: M, dungeon: DG, raid: 'bellenoire' } }) });

// ================= boss fights =================
function say(w, e, txt) { w.ev({ e: 'say', s: e.id, n: e.name, txt, map: e.map, inst: e.inst, x: e.x, z: e.z }); }
const msg = (w, e, txt) => w.ev({ e: 'msg', txt, k: 'err', map: e.map, inst: e.inst });
function adds(w, e, ty, n, rad) {
  const pl = C.partyIn(w, e), out = [];
  for (let i = 0; i < n; i++) {
    const a = i * (6.28 / n) + w.rand(); let x = e.x + Math.cos(a) * rad, z = e.z + Math.sin(a) * rad;
    if (!W.inRooms(e.map, x, z, 0.8)) { x = e.x; z = e.z; }
    const m = w.spawnMob(ty, e.map, e.inst, x, z);
    const t = pl[i % Math.max(1, pl.length)]; if (t) { m.threat.set(t.id, 5); m.inCombat = true; m.tag = e.tag; }
    m.summoner = e.id; out.push(m);
  }
  return out;
}
function blast(w, e, x, z, r, delay, frac, school) {
  const map = e.map, inst = e.inst;
  w.ev({ e: 'tg', x, z, r, dur: delay, map, inst });
  C.later(w, delay, () => {
    if (!w.ents.has(e.id) || e.dead) return;
    w.ev({ e: 'boom', x, y: 0, z, r, map, inst });
    for (const o of w.ents.values()) if (o.kind === 'player' && !o.dead && o.map === map && o.inst === inst && Math.hypot(o.x - x, o.z - z) < r) w.damage(e, o, o.mhp * frac, school || 'shadow', 'blast');
  });
}
const pickOne = (w, e, r, notTank) => { let pl = C.partyIn(w, e, r); if (notTank && pl.length > 1) { const tk = e.threat && [...e.threat.entries()].sort((a, b) => b[1] - a[1])[0]; if (tk) pl = pl.filter(p => p.id !== tk[0]); } return pl.length ? pl[Math.floor(w.rand() * pl.length)] : null; };
const dot = (w, e, v, id, name, dur, per, stack) => {
  const old = v.auras.find(a => a.id === id), n = stack && old ? Math.min(5, (old.stacks || 1) + 1) : 1;
  v.auras = v.auras.filter(a => a.id !== id); v.auras.push({ id, name: n > 1 ? name + ' (' + n + ')' : name, kind: 'dot', t: dur, dur, v: (per + e.lvl) * n, every: 2, next: 2, ab: id, src: e.id, school: 'shadow', stacks: n });
};
const stun = (w, e, v, t, name, line) => { v.auras = v.auras.filter(a => a.id !== 'kgstun'); v.auras.push({ id: 'kgstun', name, kind: 'stun', t, dur: t, src: e.id }); if (v.cast) w.interruptCast(v); if (line) w.msg(v.id, line, 'err'); };
World.bossHooks.push(function (w, e, tgt, dt) {
  if (!e.def.boss || e.map !== DG) return false;
  const hpF = e.hp / e.mhp;
  if (e.ty === 'kg_sergeant') {
    // the volley: a line of fire under every rider; fix bayonets: a charge at one rider; the drum beats the pickets in
    if ((e.volT = (e.volT === undefined ? 8 : e.volT) - dt) <= 0) { e.volT = e.enrage ? 9 : 12; say(w, e, 'Present! Give fire!'); for (const v of C.partyIn(w, e, 50)) blast(w, e, v.x, v.z, 4, 2.2, 0.28, 'phys'); }
    if ((e.bayT = (e.bayT === undefined ? 5 : e.bayT) - dt) <= 0) { e.bayT = 8; const v = pickOne(w, e, 45, true); if (v) { msg(w, e, 'The colour sergeant levels his halberd and charges!'); blast(w, e, v.x, v.z, 5, 1.8, 0.34, 'phys'); } }
    for (const [k, atF] of [['p1', 0.7], ['p2', 0.35]]) if (!e[k] && hpF < atF) { e[k] = true; if (k === 'p2') e.enrage = true; say(w, e, 'Beat to arms! Fall in, the company!'); adds(w, e, 'kg_picket', 3, 9); }
  } else if (e.ty === 'kg_medium') {
    // the séance: tables fly at a rider; the spirits she calls answer as ectoplasm; the cabinet holds a rider still
    if ((e.tabT = (e.tabT === undefined ? 5 : e.tabT) - dt) <= 0) { e.tabT = e.enrage ? 5 : 7; const v = pickOne(w, e, 50, true); if (v) { msg(w, e, 'A séance table flies across the room!'); blast(w, e, v.x, v.z, 4.5, 1.6, 0.3, 'phys'); } }
    if ((e.rapT = (e.rapT === undefined ? 10 : e.rapT) - dt) <= 0) { e.rapT = 13; say(w, e, 'Is there anybody there? Knock once for yes...'); msg(w, e, 'The knocking comes from under every rider!'); for (const v of C.partyIn(w, e, 50)) blast(w, e, v.x, v.z, 4, 2.4, 0.26); }
    if ((e.cabT = (e.cabT === undefined ? 12 : e.cabT) - dt) <= 0) { e.cabT = 16; const v = pickOne(w, e, 45, true); if (v) stun(w, e, v, 3, 'In the Spirit Cabinet', 'Mrs. Pickering shuts you in her spirit cabinet!'); }
    for (const [k, atF] of [['x1', 0.66], ['x2', 0.33]]) if (!e[k] && hpF < atF) { e[k] = true; if (k === 'x2') e.enrage = true; msg(w, e, 'Ectoplasm pours from the medium\'s mouth and stands up.'); adds(w, e, 'kg_ecto', 3, 9); }
  } else if (e.ty === 'kg_fever') {
    // the fever climbs on everyone, stacking; the miasma rises out of the floor; the shaking ague holds a rider
    if ((e.fevT = (e.fevT === undefined ? 4 : e.fevT) - dt) <= 0) { e.fevT = e.enrage ? 6 : 8; for (const v of C.partyIn(w, e, 60)) dot(w, e, v, 'yellowjack', 'Yellow Fever', 10, 4, true); }
    if ((e.miaT = (e.miaT === undefined ? 9 : e.miaT) - dt) <= 0) { e.miaT = 12; msg(w, e, 'Yellow mist seeps up through the floorboards!'); for (const v of C.partyIn(w, e, 50)) blast(w, e, v.x, v.z, 5, 2.4, 0.26); }
    if ((e.agueT = (e.agueT === undefined ? 14 : e.agueT) - dt) <= 0) { e.agueT = 16; const v = pickOne(w, e, 45, true); if (v) stun(w, e, v, 2.5, 'The Shaking Ague', 'The ague takes you and you cannot hold still!'); }
    for (const [k, atF] of [['m1', 0.7], ['m2', 0.4]]) if (!e[k] && hpF < atF) { e[k] = true; if (k === 'm2') e.enrage = true; say(w, e, 'Hot... and cold... and hot...'); adds(w, e, 'kg_miasma', 3, 9); }
  } else if (e.ty === 'kg_widow') {
    // silk binds a rider; the cistern water foams with venom; the eggs in the walls burst
    if ((e.bindT = (e.bindT === undefined ? 7 : e.bindT) - dt) <= 0) { e.bindT = 11; const v = pickOne(w, e, 45, true); if (v) stun(w, e, v, 3, 'Bound in Silk', 'The Cistern Widow wraps you in silk!'); }
    if ((e.foamT = (e.foamT === undefined ? 10 : e.foamT) - dt) <= 0) { e.foamT = e.enrage ? 9 : 13; msg(w, e, 'The cistern foams red. Get out of the wet!'); for (const v of C.partyIn(w, e, 50)) blast(w, e, v.x, v.z, 4.5, 2.2, 0.3); }
    if ((e.biteT = (e.biteT === undefined ? 6 : e.biteT) - dt) <= 0) { e.biteT = 9; const v = pickOne(w, e, 40, false); if (v) dot(w, e, v, 'cisternbite', 'Widow\'s Bite', 8, 8, false); }
    for (const [k, atF] of [['h1', 0.66], ['h2', 0.33]]) if (!e[k] && hpF < atF) { e[k] = true; if (k === 'h2') e.enrage = true; msg(w, e, 'The egg sacs in the cistern walls split open!'); adds(w, e, 'kg_egg', 4, 9); }
  } else if (e.ty === 'kg_wexley') {
    // mesmerism: two riders held in a trance; the pendulum swings across the room; doubles step out of the mirrors; at a third he opens the veil
    if ((e.tranceT = (e.tranceT === undefined ? 8 : e.tranceT) - dt) <= 0) { e.tranceT = e.veil ? 10 : 13; say(w, e, 'Look into my eyes. You are very, very sleepy.'); for (let i = 0; i < 2; i++) { const v = pickOne(w, e, 50, true); if (v) stun(w, e, v, 3, 'Mesmerised', 'Doctor Wexley\'s eyes hold you fast!'); } }
    if ((e.pendT = (e.pendT === undefined ? 5 : e.pendT) - dt) <= 0) { e.pendT = e.veil ? 6 : 8; const v = pickOne(w, e, 50, true); if (v) blast(w, e, v.x, v.z, 6, 2.0, 0.34); }
    if ((e.dreamT = (e.dreamT === undefined ? 12 : e.dreamT) - dt) <= 0) { e.dreamT = 14; for (const v of C.partyIn(w, e, 60)) dot(w, e, v, 'wexdream', 'Waking Dream', 10, 6 + (e.veil ? 4 : 0), false); }
    for (const [k, atF] of [['d1', 0.75], ['d2', 0.5]]) if (!e[k] && hpF < atF) { e[k] = true; msg(w, e, 'Doctor Wexley steps into a mirror, and steps out of two more.'); adds(w, e, 'kg_double', 2, 8); }
    if (!e.veil && hpF < 0.33) { e.veil = true; e.enrage = true; say(w, e, 'You have seen nothing yet. I will show you what is behind the veil!'); msg(w, e, 'Wexley tears the veil open. The room goes dark red, and the Widow\'s venom pours through.'); e.dmgMul = (e.dmgMul || 1) * 1.2; }
  }
  return false;
});
World.killHooks.push(function (w, m) {
  if (m.map !== DG) return;
  const clear = (ty) => { for (const e of w.ents.values()) if (e.inst === m.inst && e.kind === 'mob' && !e.dead && e.ty === ty) e.hp = 0; };
  const tell = (txt) => w.ev({ e: 'msg', txt, k: 'quest', map: m.map, inst: m.inst });
  if (m.ty === 'kg_sergeant') { tell('Colour Sergeant Pell grounds his halberd. "Company... dismissed." His men lie down where they stand.'); clear('kg_picket'); }
  if (m.ty === 'kg_medium') { tell('The séance table falls still. The knocking stops.'); clear('kg_ecto'); }
  if (m.ty === 'kg_fever') { tell('Yellow Jack shrinks to a cold yellow mist, and the mist blows out through the gunports.'); clear('kg_miasma'); }
  if (m.ty === 'kg_widow') { tell('The Cistern Widow sinks into the dark water. The venom in it goes black and still.'); clear('kg_egg'); }
  if (m.ty === 'kg_wexley') { tell('Doctor Wexley\'s watch stops. On his desk, the bargain with the Red Widow, and a map of Belle Noire with the cellar marked in red.'); clear('kg_double'); }
});

// ================= deeds =================
if (D.EXPLORE) D.EXPLORE.push(['Fort King George', 0, 0, 0, DG]);
if (D.ACH_BY) {
  const add = (a) => { if (D.ACH_BY[a[0]]) return; const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qaltamaha', 1, 'Down the Altamaha', 'Complete every quest on the Altamaha.', 25, 1, ch => D.AR_QUESTS.every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_altamaha', 2, 'Rice Islands and Pine Woods', 'Visit every corner of the Altamaha: Darien, the Ridge, Butler Island, Belle Noire and the rest.', 15, 12,
    ch => D.EXPLORE.filter(X => X[4] === M && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['wb_ar_altie', 3, 'Back to the Deep', 'Help drive the Widow\'s venom out of the Altamaha-ha, the world boss of the Altamaha.', 25, 1, 'wboss:ar_altie']);
  add(['rares_altamaha', 3, 'River Tales', 'Defeat the three rare creatures of the Altamaha: the Phantom Raftsman, Old Granddaddy and the Rice Bird King.', 15, 3,
    ch => ['ar_raftsman', 'ar_snapper', 'ar_ricebird'].filter(k => ch.ach && ch.ach.c && ch.ach.c['kill:' + k]).length]);
  for (const [id, n, t] of [['kg_sergeant', 'Company Dismissed', 'Colour Sergeant Hugh Pell'], ['kg_medium', 'Nobody There', 'Mrs. Eudora Pickering'], ['kg_fever', 'The Fever Breaks', 'Yellow Jack'], ['kg_widow', 'Still Water', 'the Cistern Widow'], ['kg_wexley', 'Wide Awake', 'Doctor Silas Wexley']])
    add([id, 4, n, 'Kill ' + t + ' in Fort King George.', id === 'kg_wexley' ? 25 : 15, 1, 'kill:' + id]);
  add(['kg_clear', 4, 'Black Noon Rising: Chapter Three', 'Kill all five bosses of Fort King George.', 30, 5, ch => BOSSES.filter(b => ch.ach && ch.ach.c && ch.ach.c['kill:' + b]).length]);
}

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
