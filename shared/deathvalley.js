// TOMBSTONE: AMERICANA - 0.70: Black Noon Rising, chapter four. Death Valley, California (levels 50 to 60), for riders
// of every Personage, by spur line from every capital.
// The valley runs north and south between the Panamint Range on the west and the Funeral and Black Mountains on the
// east, and its floor is the lowest ground in America. Furnace Creek stands on its fan on the east side, with the ranch,
// the springs and the Harmony Borax Works, where the twenty-mule teams load; south lie the salt of the Devil's Golf
// Course and the white pan of Badwater; east, the yellow badlands under Zabriskie Point, where the Church of the Black Noon
// keeps its camp; north, Salt Creek, Stovepipe Wells, the Devil's Cornfield and the dunes of Mesquite Flat, and at the far
// north end Ubehebe Crater, where the Red Widow keeps the poisoned feathered serpent (the chapter's story dungeon, level
// 60: the serpent is freed, not slain). In the Panamints are Panamint City, a silver camp both sides want (contested),
// the Racetrack, whose stones walk on their own, and the charcoal kilns at Wildrose. In the Black Mountains above
// Badwater is the Widow's Mouth, the cave that goes down to the Red Widow's Deep Web (the 40-rider raid,
// shared/deepweb.js). Old Dustmaw comes up out of the salt pan (the world boss).
(function (root) {
'use strict';
const isNode = typeof require === 'function' && typeof module !== 'undefined';
const S = isNode ? require('./sim.js') : root.WWS;
const C = isNode ? require('./content.js') : root.WWC;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const M = 'deathvalley', DG = 'ubehebe';

// ================= the ground =================
const FC = [96, 0];                      // Furnace Creek: the ranch and the borax camp
const TOWN = { x0: 70, x1: 132, z0: -26, z1: 26 };
const BORAX = [44, -44];                 // the Harmony Borax Works
const SW = [-108, -112];                 // Stovepipe Wells
const DUNES = [-60, -176];               // Mesquite Flat
const CORN = [-84, -66];                 // the Devil's Cornfield
const SALTCREEK = [[-70, -132], [-48, -100], [-34, -72], [-16, -44]];   // Salt Creek, running down to the valley floor
const POOL = [-34, -72];                 // the pool on Salt Creek where the pupfish school
const GOLF = [-14, 92];                  // the Devil's Golf Course
const PAN = { x0: -60, x1: 76, z0: 120, z1: 270 };   // the Badwater salt pan
const BADWATER = [26, 196];              // the Badwater pool
const ZAB = [168, 46];                   // the badlands under Zabriskie Point: the Church of the Black Noon's camp
const DANTE = [226, 150];                // Dante's View
const MOUTH = [148, 226];                // the Widow's Mouth, in the Black Mountains
const CRATER = [60, -252, 26];           // Ubehebe Crater: [x, z, radius]
const RACE = [-206, -226];               // the Racetrack
const PANAMINT = [-214, 32, 22];         // Panamint City: contested ground
const KILNS = [-196, 164];               // the charcoal kilns at Wildrose
const DOOR = { x: 60, z: -222 };         // the way down into Ubehebe Crater, on its south rim
const RAIDDOOR = { x: 140, z: 226 };     // the Widow's Mouth
// the valley's water: Salt Creek pool, Badwater, the Furnace Creek ranch reservoir, Saratoga Springs at the south end, Mesquite Spring
// by the crater road and the Travertine Springs above the ranch [x, z, radius]
const PONDS = [[POOL[0], POOL[1], 12], [BADWATER[0], BADWATER[1], 14], [FC[0] - 36, FC[1] + 46, 10], [56, 286, 12], [10, -206, 9], [-120, 10, 9]];
W.DV_PONDS = PONDS;
const valleyX = (z) => 8 * Math.sin(z / 110) + 4 * Math.sin(z / 37);
const WY = 0.3;
const segD = (ax, az, bx, bz, x, z) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz; let t = L ? ((x - ax) * dx + (z - az) * dz) / L : 0; t = t < 0 ? 0 : t > 1 ? 1 : t; return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const polyD = (P, x, z) => { let d = 1e9; for (let i = 0; i < P.length - 1; i++) d = Math.min(d, segD(P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], x, z)); return d; };
W.DV_FC = FC; W.DV_TOWN = TOWN; W.DV_BORAX = BORAX; W.DV_SW = SW; W.DV_DUNES = DUNES; W.DV_CORN = CORN; W.DV_SALTCREEK = SALTCREEK; W.DV_POOL = POOL; W.DV_GOLF = GOLF; W.DV_PAN = PAN;
W.DV_BADWATER = BADWATER; W.DV_ZAB = ZAB; W.DV_DANTE = DANTE; W.DV_MOUTH = MOUTH; W.DV_CRATER = CRATER; W.DV_RACE = RACE; W.DV_PANAMINT = PANAMINT; W.DV_KILNS = KILNS; W.DV_DOOR = DOOR;
W.DV_RAIDDOOR = RAIDDOOR; W.DV_VALLEYX = valleyX; W.DV_WATER = WY; W.DV_SEGD = segD; W.DV_POLYD = polyD;
W.DV_WESTK = (x, z) => ss(-120, -250, x);                                   // the Panamint Range
W.DV_EASTK = (x, z) => ss(150, 260, x) * (1 - 0.35 * ss(-40, -160, z));     // the Funeral and Black Mountains
W.DV_PANK = (x, z) => { const dx = Math.max(PAN.x0 - x, 0, x - PAN.x1), dz = Math.max(PAN.z0 - z, 0, z - PAN.z1); return ss(16, 0, Math.hypot(dx, dz) + 22 * noise(x / 46 + 9, z / 46) + 10 - 18 * ss(30, 0, Math.min(x - PAN.x0, PAN.x1 - x, z - PAN.z0, PAN.z1 - z))); };
W.DV_GOLFK = (x, z) => ss(44, 30, Math.hypot(x - GOLF[0], z - GOLF[1]));
W.DV_DUNEK = (x, z) => ss(70, 46, Math.hypot(x - DUNES[0], z - DUNES[1]));
W.DV_BADK = (x, z) => ss(70, 40, Math.hypot(x - ZAB[0], z - ZAB[1]));       // the badlands
W.DV_CREEKD = (x, z) => polyD(SALTCREEK, x, z);
const FLATS = [[FC[0], FC[1], 0, 3.4], [BORAX[0], BORAX[1], 18, 1.8], [SW[0], SW[1], 18, 1.6], [PANAMINT[0], PANAMINT[1], 26, 16], [KILNS[0], KILNS[1], 18, 18], [RACE[0], RACE[1], 30, 20],
  [ZAB[0] - 26, ZAB[1] + 14, 14, 4.2], [MOUTH[0] - 6, MOUTH[1], 14, 5.2], [DANTE[0], DANTE[1], 10, 34], [CRATER[0], CRATER[1] + CRATER[2] + 8, 12, 6]];
W.deathvalleyHeight = function (x, z) {
  // the valley floor, rising on the alluvial fans to the ranges on either side
  const vx = valleyX(z), dx = x - vx;
  let h = 1.0 + 0.004 * dx * dx / 10 * ss(20, 140, Math.abs(dx)) + 0.3 * noise(x / 40, z / 40) + 0.1 * noise(x / 11 + 3, z / 11);
  h += W.DV_WESTK(x, z) * (30 + 10 * noise(x / 46, z / 46) + 4 * noise(x / 15 + 7, z / 15));
  h += W.DV_EASTK(x, z) * (24 + 8 * noise(x / 40 + 2, z / 40) + 3 * noise(x / 13, z / 13 + 4));
  // the badlands: yellow ridges and gullies
  { const k = W.DV_BADK(x, z); if (k > 0) h += k * (3.0 + 2.4 * Math.abs(Math.sin(x / 7 + 2 * noise(x / 20, z / 20))) + 1.4 * noise(x / 6, z / 6)); }
  // the dunes of Mesquite Flat
  { const k = W.DV_DUNEK(x, z); if (k > 0) h += k * (1.6 + 1.6 * Math.sin(x / 11 + z / 17) * Math.sin(z / 9 - x / 23) + 0.8 * noise(x / 9, z / 9)); }
  // the salt pan: flat and white; the Devil's Golf Course: jagged salt you can still pick your way through
  h += (0.5 + 0.03 * noise(x / 30, z / 30) - h) * W.DV_PANK(x, z);
  { const k = W.DV_GOLFK(x, z); if (k > 0) h += (0.7 + 0.45 * Math.abs(noise(x / 2.2, z / 2.2)) - h) * k; }
  // the towns and the other flats
  { const ddx = Math.max(TOWN.x0 - x, 0, x - TOWN.x1), ddz = Math.max(TOWN.z0 - z, 0, z - TOWN.z1); h += (3.4 - h) * ss(16, 0, Math.hypot(ddx, ddz)); }
  for (const [fx, fz, r, fy] of FLATS) if (r) h += (fy - h) * ss(r + 14, r, Math.hypot(x - fx, z - fz));
  // Ubehebe Crater: a rim of cinders round a deep bowl
  // Ubehebe Crater: a field of black cinders built up round the vent, a sharp rim, and a deep bowl inside it
  { const cd = Math.hypot(x - CRATER[0], z - CRATER[1]); if (cd < CRATER[2] + 70) { h += 7 * ss(CRATER[2] + 70, CRATER[2] + 10, cd) + 4 * ss(CRATER[2] + 14, CRATER[2], cd) * ss(CRATER[2] - 6, CRATER[2], cd); h += (1.2 - h) * ss(CRATER[2] - 3, CRATER[2] - 15, cd); } }
  // water: Salt Creek and its pool, the Badwater pool, the ranch reservoir at Furnace Creek
  { const d = W.DV_CREEKD(x, z); if (d < 10) h += (0.6 - h) * ss(10, 3, d); }
  for (const [px, pz, pr] of PONDS) { const d = Math.hypot(x - px, z - pz); if (d < pr + 6) h += (-0.6 - h) * ss(pr, pr * 0.45, d); }
  return h;
};
W.NOSWIM[M] = -1.2;
(W.CONTESTED = W.CONTESTED || {})[M] = [{ n: 'Panamint City', x: PANAMINT[0], z: PANAMINT[1], r: PANAMINT[2] + 6 }];

// ================= the towns =================
// [x, z, w (east-west), d (north-south), height, kind, label, face]
const TOWNB = [
  [78, -14, 12, 12, 6, 'store', 'Greenland Ranch Store', 'e'], [78, 6, 12, 14, 7, 'hotel', 'Furnace Creek Boarding House', 'e'], [78, 22, 10, 10, 5, 'office', 'Stage Office', 'e'],
  [114, -14, 12, 12, 6, 'adobe', 'Smithy', 'w'], [114, 4, 14, 12, 7, 'office', 'Pacific Coast Borax Office', 'w'], [114, 20, 12, 10, 6, 'stable', 'Mule Barn', 'w'],
  [96, -22, 10, 8, 5, 'adobe', 'Assay Office', 's'],
];
const OUTB = [
  [BORAX[0] - 12, BORAX[1] - 6, 16, 10, 7, 'warehouse', 'Harmony Borax Refinery', 'e'], [BORAX[0] + 10, BORAX[1] + 8, 10, 8, 5, 'adobe', 'Borax Workers\' Quarters', 'n'],
  [SW[0] - 8, SW[1] - 8, 12, 10, 5, 'adobe', 'Stovepipe Wells Station', 'e'], [SW[0] + 10, SW[1] + 6, 8, 8, 4, 'adobe', 'Well House', 's'],
  [PANAMINT[0] + 10, PANAMINT[1] - 8, 12, 10, 6, 'saloon', 'Panamint City Saloon', 'w'],
  [ZAB[0] - 34, ZAB[1] + 18, 12, 10, 6, 'church', 'Tabernacle of the Black Noon', 'w'],
  [KILNS[0] + 18, KILNS[1] - 6, 10, 8, 5, 'adobe', 'Kiln Boss\'s Cabin', 'w'],
];
W.DV_BUILDINGS = TOWNB.concat(OUTB);
const STREETS = [{ x0: 86, x1: 106, z0: -28, z1: 28 }, { x0: 60, x1: 132, z0: -4, z1: 4 }];
W.DV_STREETS = STREETS;
// the borax road from Furnace Creek south past the Golf Course to the Widow's Mouth, and north to Stovepipe Wells
const ROADS = [[[FC[0] - 10, FC[1]], [BORAX[0], BORAX[1]], [-20, -60], [SW[0], SW[1]], [DUNES[0] + 20, DUNES[1] + 40], [CRATER[0] - 30, CRATER[1] + 60], [DOOR.x, DOOR.z + 10]],
  [[FC[0], FC[1] + 26], [60, 80], [GOLF[0] + 40, GOLF[1] + 10], [80, 170], [RAIDDOOR.x - 8, RAIDDOOR.z]]];
W.DV_ROADS = ROADS;
const ROCKS = [[-130, 10, 8, 7, 7], [-140, 120, 9, 8, 8], [180, -60, 9, 8, 8], [190, 120, 8, 8, 7], [-150, -200, 10, 9, 8], [120, -140, 8, 7, 6], [220, -20, 9, 8, 8]];
W.DV_ROCKS = ROCKS;
const KILNSPOT = []; for (let i = 0; i < 10; i++) KILNSPOT.push([KILNS[0] - 22 + i * 4.6, KILNS[1] + 10]);
W.DV_KILNSPOT = KILNSPOT;
const OBST = ROCKS.map(k => ({ x0: k[0] - k[2] / 2, x1: k[0] + k[2] / 2, z0: k[1] - k[3] / 2, z1: k[1] + k[3] / 2 }))
  .concat(KILNSPOT.map(([x, z]) => ({ x0: x - 1.8, x1: x + 1.8, z0: z - 1.8, z1: z + 1.8 })));

// ================= people =================
const RY = { e: Math.PI / 2, w: -Math.PI / 2, s: 0, n: Math.PI };
const fr = (x, w, face) => x + (face === 'e' ? w / 2 + 2.5 : -(w / 2 + 2.5));
const NPCS = [
  { id: 'dv_stage', n: 'Stage Agent Horace Lindqvist', t: 'Furnace Creek Stage Office', x: fr(78, 10, 'e'), z: 22, ry: RY.e, col: 0x2d3e5a, hat: 0x1a2436, look: 'cap', quest: true, lvl: 70,
    hello: 'The stage runs out to the spur line at Daggett twice a week, and the borax wagons go out every day with twenty mules apiece. Since the black noon the mules will not go near the Black Mountains. Mules know.' },
  { id: 'dv_prof', n: 'Profesor Tomás Arriaga', t: 'Furnace Creek Boarding House', x: fr(78, 12, 'e'), z: 4, ry: RY.e, col: 0x2a2a3a, hat: 0x1a1a24, look: 'tophat', quest: true, lvl: 70,
    hello: 'This is where it ends, señor. The Coven Mother\'s map was true. Under the crater in the north the Widow keeps the feathered serpent, the morning star, sick with her venom. And under the Black Mountains she keeps herself.' },
  { id: 'dv_inn', sex: 'f', n: 'Mrs. Winifred Oakes', t: 'Furnace Creek Boarding House', x: fr(78, 12, 'e'), z: 9, ry: RY.e, col: 0x4a3a3a, hat: null, look: 'bonnet', vendor: true, lvl: 70,
    hello: 'Water first, then supper, then a bed. In that order, always, in this valley. A man who forgets the water does not need the bed.' },
  { id: 'dv_ranch', n: 'Rancher Ezra Holcomb', t: 'Greenland Ranch Store', x: fr(78, 12, 'e'), z: -14, ry: RY.e, col: 0x4a3a2a, hat: 0x6a5a40, vendor: true, quest: true, lvl: 70,
    hello: 'Alfalfa and dates and hay for the mules, all of it on water out of the springs. Every green thing for a hundred miles is on this ranch. Something has been drinking the springs at night and leaving them red.' },
  { id: 'dv_super', n: 'Superintendent Amos Whitlock', t: 'Pacific Coast Borax Office', x: fr(114, 14, 'w'), z: 0.5, ry: RY.w, col: 0x3a3a3a, hat: 0x2a2a2a, look: 'bowler', quest: true, lvl: 70,
    hello: 'Ten tons of borax to a wagon, two wagons and a water tank to a team, twenty mules to pull it, a hundred and sixty-five miles to the railroad. Nobody else could do it. Now my teams come back short of mules and drivers.' },
  { id: 'dv_smith', n: 'Gustav Brandt', t: 'Smithy', x: fr(114, 12, 'w'), z: -14, ry: RY.w, col: 0x3a2a22, hat: null, vendor: true, lvl: 70,
    hello: 'Wagon tires shrink in this heat and fall off the wheels. I shrink them back on. I mend guns too. The heat does not care which.' },
  { id: 'dv_post', sex: 'f', n: 'Miss Lucinda Pryor', t: 'Assay Office', x: 96, z: -22 + 4 + 2.5, ry: RY.s, col: 0x4a3a4a, hat: null, look: 'bonnet', lvl: 70,
    talk: 'Assays and letters both. The letters come out on the stage and the ore goes out on the wagons. Lately the ore from the Panamints has red threads in it. I do not like to touch it.' },
  { id: 'dv_teamster', n: 'Mule Skinner Jedediah Rusk', t: 'Mule Barn', x: fr(114, 12, 'w'), z: 20, ry: RY.w, col: 0x5a4a38, hat: 0x3a2a1a, quest: true, lvl: 70,
    hello: 'Twenty mules on one jerk line, and I know every one by name. I lost four on the Badwater road last week. They were not killed. They were taken, harness and all, down into the ground.' },
  { id: 'dv_lin', n: 'Foreman Lin Wei', t: 'Harmony Borax Works', x: BORAX[0] + 10, z: BORAX[1] + 8 - 4 - 2.5, ry: RY.n, col: 0x2a3a4a, hat: 0x1a2430, quest: true, lvl: 70,
    hello: 'My crews scrape the cottonball borax off the marsh and boil it down in the tanks. Forty men, all from Guangdong, the best borax hands in the country. In the summer we cannot boil, it is too hot. This year, something comes up out of the marsh at night.' },
  { id: 'dv_swkeep', sex: 'f', n: 'Station Keeper Abigail Marsh', t: 'Stovepipe Wells Station', x: fr(SW[0] - 8, 12, 'e'), z: SW[1] - 8, ry: RY.e, col: 0x4a3a3a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 70,
    hello: 'The well is marked with a length of stovepipe so you can find it when the sand blows. That is all this place is. A well and a stovepipe and me. Drink, and then tell me what you came to kill.' },
  { id: 'dv_prospector', n: 'Old Dutch Hendrik Vos', t: 'Prospector', x: SW[0] + 10, z: SW[1] + 6 + 4 + 2.5, ry: RY.s, col: 0x5a4a38, hat: 0x3a2a1a, quest: true, lvl: 70,
    hello: 'Forty years I have looked for the lost ledge, and I have found every other thing in this valley but that. I found the dead emigrants from forty-nine. They are walking again, out on the flat.' },
  { id: 'dv_pankeep', sex: 'f', n: 'Mrs. Theodosia Crane', t: 'Panamint City Saloon', x: fr(PANAMINT[0] + 10, 12, 'w'), z: PANAMINT[1] - 8, ry: RY.w, col: 0x4a3a3a, hat: null, look: 'bonnet', quest: true, lvl: 70,
    hello: 'The silver is mostly gone and the outlaws mostly hanged, and now the blue and the gray have come up the canyon for what is left. I pour for both. They pay in lead as often as silver.' },
  { id: 'dv_kilnboss', n: 'Kiln Boss Seamus Dooley', t: 'Wildrose Charcoal Kilns', x: fr(KILNS[0] + 18, 10, 'w'), z: KILNS[1] - 6, ry: RY.w, col: 0x3a3028, hat: 0x2a2018, quest: true, lvl: 70,
    hello: 'Ten kilns, each one a beehive of stone, and every one burns pinyon into charcoal for the smelters. Since the black noon the smoke does not go up. It walks.' },
  { id: 'dv_hale', n: 'Agent Desmond Hale', t: 'Pinkerton National Detective Agency', x: RAIDDOOR.x - 4, z: RAIDDOOR.z + 8, ry: RY.n, col: 0x2a2a2a, hat: 0x141414, look: 'bowler', quest: true, lvl: 70,
    hello: 'Blackwood, the coven, and now the creditor herself. The agency\'s file on the Red Widow is one page long and says only: forty riders, or do not go.' },
  { id: 'dv_crater', n: 'Brother Matthias Ferrell', t: 'Ubehebe Crater', x: DOOR.x + 6, z: DOOR.z + 6, ry: RY.w, col: 0x3a2a2a, hat: 0x2a1a1a, quest: true, lvl: 70,
    hello: 'I was one of them, of the Church of the Black Noon. I carried the venom to the crater. Then I saw what she had in the bottom of it, and what it was, and I walked away. I have been sitting on this rim since, praying for someone to go down.' },
];
NPCS.push({ id: 'dv_artisan', sex: 'f', n: 'Master Artisan Philomena Ashby', t: 'Master of Every Trade', x: fr(114, 14, 'w'), z: 4.5, ry: RY.w, col: 0x3a2a3a, hat: 0x2a1a2a, look: 'bonnet', lvl: 70,
  hello: 'Borax refining, assaying, smithing, tanning, cooking for forty men in August. I have done every trade in this valley. When you are fifty and your trade will not go past two hundred, come to me, and I will make you a Master.' });
const TRAINERS = [{ id: 'dv_mentor', sex: 'f', n: 'Captain Josephine Abernathy', t: 'Mentor of Every Calling', x: fr(114, 14, 'w'), z: 9, ry: RY.w, col: 0x3a2a2a, hat: 0x1a1414, lvl: 70,
  hello: 'I led survey parties across this valley for the Army when no one else would go. I can train any Calling. Out here you will want every trick I know, and water.' }];

// ================= creatures =================
const MOBS = {
  dv_roadagent: { n: 'Panamint Road Agent', kind: 'human', lvl: [50, 51], model: 'human', col: 0x5a4a38, hat: 0x3a2a1a, kerchief: 0x8a3a2a, ranged: 22, speed: 1.0, atk: 3.0, social: 14, aggro: 13 },
  dv_saltghoul: { n: 'Salt-Crust Ghoul', kind: 'undead', lvl: [51, 52], model: 'human', col: 0xd8d0c0, hat: null, kerchief: 0xb8b0a0, hunch: true, ash: true, speed: 0.95, atk: 3.0, social: 12, aggro: 12 },
  dv_emigrant: { n: 'Lost Emigrant of Forty-Nine', kind: 'undead', lvl: [52, 53], model: 'human', col: 0x6a5a48, hat: 0x4a3a2a, kerchief: 0x5a4a38, hunch: true, speed: 0.95, atk: 3.0, social: 12, aggro: 12 },
  dv_cultist: { n: 'Black Noon Cultist', kind: 'human', lvl: [52, 53], model: 'human', col: 0x141010, hat: 0x0e0a08, kerchief: 0xc01818, look: 'tophat', ranged: 22, speed: 1.0, atk: 3.0, social: 14, aggro: 13, school: 'shadow' },
  dv_hunter: { n: 'Deep Web Hunter', kind: 'spider', lvl: [53, 54], model: 'spider', beast: 'spider', col: 0x140808, glow: 0xd01818, scale: 1.6, speed: 1.15, atk: 3.1, social: 12, aggro: 13, school: 'shadow' },
  dv_heat: { n: 'Badwater Heat Haunt', kind: 'elemental', lvl: [54, 55], model: 'wisp', col: 0xf0c080, glow: 0xffd090, scale: 1.4, ranged: 20, speed: 1.1, atk: 3.1, social: 10, aggro: 12 },
  dv_sandwalker: { n: 'Mesquite Flat Sandwalker', kind: 'beast', lvl: [54, 55], model: 'wolf', beast: 'dustmaw', col: 0xc8a878, scale: 1.4, speed: 1.05, atk: 3.1, social: 10, aggro: 12 },
  dv_smoke: { n: 'Kiln Smoke Wraith', kind: 'elemental', lvl: [55, 56], model: 'wraith', col: 0x2a2826, glow: 0xff7020, scale: 1.3, ranged: 20, speed: 1.0, atk: 3.1, social: 10, aggro: 12 },
  dv_stone: { n: 'Racetrack Wanderer', kind: 'elemental', lvl: [56, 57], model: 'wraith', col: 0x6a6460, glow: 0xc8c0a0, scale: 1.5, speed: 0.9, atk: 3.2, social: 10, aggro: 12 },
  dv_broodguard: { n: 'Widow\'s Broodguard', kind: 'spider', lvl: [57, 58], model: 'spider', beast: 'spider', col: 0x1a0606, glow: 0xff2010, scale: 2.0, elite: true, speed: 1.05, atk: 3.2, social: 16, aggro: 14, school: 'shadow' },
  dv_prophet: { n: 'Abner Quill, the Prophet of the Black Noon', kind: 'human', lvl: [58, 58], model: 'human', col: 0x0e0808, hat: 0x0a0606, kerchief: 0xd02020, look: 'tophat', elite: true, scale: 1.4, ranged: 26, speed: 1.0, atk: 3.2, social: 18, aggro: 18, named: true, school: 'shadow' },
  dv_dustmaw: { n: 'Old Dustmaw, the Salt-Pan Devourer', kind: 'beast', lvl: [60, 60], model: 'wolf', beast: 'dustmaw', col: 0xd8d0c0, glow: 0xd02020, elite: true, boss: true, wboss: true, scale: 6.0, ranged: 30, hpMul: 56, speed: 1.0, atk: 3.3, social: 0, aggro: 24,
    rise: 'The white crust of Badwater cracks from one side of the pan to the other. Something as long as a borax train heaves up out of the salt, red venom running in its jaws. Old Dustmaw is up.' },
  // rare creatures
  dv_mules: { n: 'The Phantom Twenty-Mule Team', kind: 'undead', lvl: [53, 53], model: 'wraith', col: 0x8a7a6a, glow: 0xd8c8a0, scale: 1.8, speed: 1.15, atk: 3.1, social: 4, aggro: 12, named: true, rare: true },
  dv_ram: { n: 'Old Telescope, the Panamint Ram', kind: 'beast', lvl: [55, 55], model: 'wolf', beast: 'bighorn', col: 0x8a7458, scale: 2.0, speed: 1.15, atk: 3.2, social: 4, aggro: 12, named: true, rare: true },
  dv_toad: { n: 'Grandfather Horny Toad', kind: 'beast', lvl: [57, 57], model: 'wolf', beast: 'hornedtoad', col: 0xa08a68, scale: 2.4, speed: 0.95, atk: 3.2, social: 4, aggro: 12, named: true, rare: true },
  // underfoot
  dv_krat: { n: 'Desert Kangaroo Rat', kind: 'critter', lvl: [1, 1], model: 'wolf', beast: 'rat', col: 0xc8a878, scale: 0.35, speed: 1.2, atk: 0.5, social: 0, aggro: 0, critter: true, noloot: true },
};
const N = (n, s, cls, sfx, q) => ({ n, s, cls, q: q || 2, sfx });
const NAMED = {
  dv_prophet: { q: 3, ilb: 4, drops: 2, items: [
    N('Prophet\'s Black Noon Vestments', 'chest', 'lamplighter', 'prophet', 3), N('Quill\'s Eclipse Revolver', 'weapon', 'gunslinger', 'rattler', 3), N('Tabernacle Door Shield', 'offhand', 'warden', 'bulwark', 3),
    N('Zabriskie Bone Knife', 'weapon', 'drifter', 'sidewinder', 3), N('Red Hourglass Phylactery', 'trinket', 'madsci', 'prophet', 3), N('Black Noon Prayer Beads', 'neck', 'hexer', 'raven', 3)] },
  dv_dustmaw: { q: 3, ilb: 6, drops: 2, items: [
    N('Dustmaw-Hide Duster', 'back', 'drifter', 'hawk', 3), N('Salt-Pan Spyglass', 'trinket', 'gunslinger', 'rattler', 3), N('Badwater Lantern', 'weapon', 'lamplighter', 'prophet', 3),
    N('Devourer-Tooth Galvanic Coil', 'weapon', 'madsci', 'prophet', 3), N('Salt-Crust Breastplate', 'chest', 'warden', 'bulwark', 3), N('Furnace Pauldrons', 'shoulders', 'usoldier', 'bulwark', 3),
    N('Sun-Bleached Hood', 'head', 'hexer', 'whirlwind', 3), N('Twenty-Mule Spurs', 'feet', 'csoldier', 'gun', 3)] },
  dv_mules: { q: 2, ilb: 3, drops: 1, items: [N('Jerk-Line Whip', 'weapon', 'drifter', 'hawk'), N('Lead Mule\'s Bell', 'trinket', 'lamplighter', 'preacher')] },
  dv_ram: { q: 2, ilb: 3, drops: 1, items: [N('Ram\'s-Horn Bracers', 'wrist', 'warden', 'bulwark'), N('Telescope Peak Mantle', 'shoulders', 'hexer', 'prophet')] },
  dv_toad: { q: 2, ilb: 4, drops: 1, items: [N('Horned-Toad Scale Gloves', 'hands', 'gunslinger', 'rattler'), N('Blood-Squirt Charm', 'trinket', 'madsci', 'prophet')] },
};

// ================= quests =================
const at = (x, z) => ({ x, z, map: M });
const QUESTS = {};
D.DV_CALLS = [];
// the six Personage capitals (shared/blacknoon.js adds Washington City and Richmond)
const CAPS = () => ['phoenix', 'nyc', 'nola', 'chicago', 'minneapolis', 'savannah'].map(c => [c, [].concat(W.RAIL_STATIONS[c] || [])[0]]).filter(c => c[1]);
for (const [cap, st] of CAPS()) {
  const id = 'dv_call_' + cap; D.DV_CALLS.push(id);
  QUESTS[id] = { n: 'The Valley of Death', giver: st, lvl: 50, req: [], at: at(fr(78, 12, 'e'), 4), fin: true, call: true,
    text: 'One more wire from Profesor Arriaga, from Furnace Creek in Death Valley, California. The Coven Mother\'s map led him there: to the crater where the Red Widow keeps the poisoned feathered serpent, and to the cave under the Black Mountains where she keeps herself. He asks for every rider who has followed the venom this far. The spur line runs to the stage at Furnace Creek.',
    obj: [{ k: 'talk', npc: 'dv_prof', n: 1, d: 'Find Profesor Arriaga at the Furnace Creek Boarding House' }], xp: 20000, money: 6000, done: '' };
}
Object.assign(QUESTS, {
  dv_roadagents: { n: 'The Panamint Road', giver: 'dv_stage', lvl: 50, req: [], at: at(-60, 20),
    text: 'Road agents out of Panamint City have been stopping the stage on the west side of the valley, and lately they hand what they take to men in black coats. Clear ten of them off the road.',
    obj: [{ k: 'kill', mobs: ['dv_roadagent'], n: 10, d: 'Panamint Road Agents' }], xp: 34000, money: 7000, gear: 'wrist', done: 'Ten. The stage came through this morning with every bag still on top.' },
  dv_ghouls: { n: 'The Devil\'s Golf Course', giver: 'dv_lin', lvl: 51, req: [], at: at(GOLF[0], GOLF[1]),
    text: 'South of the works the salt stands up in spikes as sharp as knives. Nobody walks there. But at night things walk out of it, crusted white, and come to the marsh where my crews work. Put eight of them down.',
    obj: [{ k: 'kill', mobs: ['dv_saltghoul'], n: 8, d: 'Salt-Crust Ghouls' }], xp: 35000, money: 7200, gear: 'hands', done: 'Eight. My crews slept last night. Thank you, from all forty of us.' },
  dv_cottonball: { n: 'Cottonball and Red Thread', giver: 'dv_lin', lvl: 52, req: ['dv_ghouls'], at: at(BORAX[0] - 20, BORAX[1] + 30),
    text: 'The borax grows on the marsh like balls of cotton. This year there are red threads through it, the same as the silk the profesor carries. Gather eight of the threaded balls so he can see where the threads lead.',
    obj: [{ k: 'pick', item: 'dv_cotton', n: 8, d: 'Threaded Cottonball Borax' }], xp: 33000, money: 7000, done: 'Eight. The profesor says every thread runs south and east, toward the Black Mountains.' },
  dv_emigrants: { n: 'The Lost Wagons', giver: 'dv_prospector', lvl: 52, req: [], at: at(DUNES[0] + 10, DUNES[1] + 20),
    text: 'In forty-nine a train of emigrant wagons came into this valley looking for a short cut to the gold fields, and got lost, and burned their wagons and walked out over the Panamints. Not all of them walked out. They are out on Mesquite Flat again, still looking for the way. Show eight of them the way to rest.',
    obj: [{ k: 'kill', mobs: ['dv_emigrant'], n: 8, d: 'Lost Emigrants of Forty-Nine' }], xp: 36000, money: 7400, gear: 'feet', done: 'Eight. One of them said goodbye, Death Valley, as he went. That is how the valley got its name, they say.' },
  dv_cultists: { n: 'The Church of the Black Noon', giver: 'dv_prof', lvl: 52, req: [], at: at(ZAB[0] - 10, ZAB[1] + 10),
    text: 'The Widow\'s worshippers have a camp in the yellow badlands under Zabriskie Point, with a tabernacle of black canvas. They carry the venom to the crater and bring back silk. Ten of them, señor.',
    obj: [{ k: 'kill', mobs: ['dv_cultist'], n: 10, d: 'Black Noon Cultists' }], xp: 36000, money: 7400, gear: 'legs', done: 'Ten. Their hymns are in Latin, badly. They pray for the sun to stay black forever.' },
  dv_vials: { n: 'Venom for the Crater', giver: 'dv_prof', lvl: 53, req: ['dv_cultists'], at: at(ZAB[0] - 10, ZAB[1] + 10),
    text: 'Each cultist carries a vial of the venom they take north to the crater. Bring me six, and I will learn how she keeps the serpent sick.',
    obj: [{ k: 'drop', mobs: ['dv_cultist'], ch: 0.65, item: 'Vial of Widow\'s Venom', n: 6, d: 'Vials of Widow\'s Venom' }], xp: 34000, money: 7200,
    done: 'It is not to kill him. It is to keep him dreaming. A serpent who dreams cannot rise, and the morning star cannot shine, and the noon stays black. If we wake him, the spell breaks.' },
  dv_springs: { n: 'Red Springs', giver: 'dv_ranch', lvl: 53, req: [], at: at(170, -40),
    text: 'Something comes down out of the Funeral Mountains every night and drinks at my springs, and leaves the water red. My hands followed the tracks back into the canyons. Eight legs, not four. Kill eight of the spinners.',
    obj: [{ k: 'kill', mobs: ['dv_hunter'], n: 8, d: 'Deep Web Hunters' }], xp: 37000, money: 7600, gear: 'waist', done: 'Eight. The springs ran clear by morning. The alfalfa will live.' },
  dv_heat: { n: 'Badwater', giver: 'dv_teamster', lvl: 54, req: [], at: at(BADWATER[0] - 30, BADWATER[1] - 20),
    text: 'Down on the Badwater pan the heat stands up off the salt in the shape of men and walks toward you. That is not a mirage. They took my mules. Break eight of them.',
    obj: [{ k: 'kill', mobs: ['dv_heat'], n: 8, d: 'Badwater Heat Haunts' }], xp: 37000, money: 7600, gear: 'shoulders', done: 'Eight. I found Molly\'s bell out there on the salt. Only the bell.' },
  dv_dunes: { n: 'Mesquite Flat', giver: 'dv_swkeep', lvl: 54, req: [], at: at(DUNES[0], DUNES[1]),
    text: 'Something swims in the dunes north of the well, under the sand, and comes up under the wagons. Kill eight of the sandwalkers, and the road north to the crater will be open.',
    obj: [{ k: 'kill', mobs: ['dv_sandwalker'], n: 8, d: 'Mesquite Flat Sandwalkers' }], xp: 37000, money: 7600, gear: 'head', done: 'Eight. The sand lies flat again. You can see the crater road from the top of the big dune.' },
  dv_corn: { n: 'The Devil\'s Cornfield', giver: 'dv_swkeep', lvl: 54, req: [], at: at(CORN[0], CORN[1]),
    text: 'South of the well the arrowweed grows in clumps like shocks of corn, and the Widow\'s spiders have strung their egg sacs in it. Burn eight of the sacs for me.',
    obj: [{ k: 'pick', item: 'dv_sac', n: 8, d: 'Widow\'s Egg Sacs' }], xp: 34000, money: 7200, done: 'Eight. The smoke smelled of copper. I will not forget it.' },
  dv_smoke: { n: 'Smoke That Walks', giver: 'dv_kilnboss', lvl: 55, req: [], at: at(KILNS[0], KILNS[1] + 26),
    text: 'The smoke from my kilns comes out the vents and lies down on the ground and gets up again as something with arms. It chokes my burners. Scatter eight of the smoke wraiths.',
    obj: [{ k: 'kill', mobs: ['dv_smoke'], n: 8, d: 'Kiln Smoke Wraiths' }], xp: 38000, money: 7800, gear: 'back', done: 'Eight. The smoke goes up again, the way smoke ought to.' },
  dv_racetrack: { n: 'The Racetrack', giver: 'dv_kilnboss', lvl: 56, req: [], at: at(RACE[0], RACE[1]),
    text: 'North of here up in the Panamints is a dry lake flat as a table, where stones move by themselves and leave tracks behind them in the mud. Since the black noon they move toward people. Break eight of them.',
    obj: [{ k: 'kill', mobs: ['dv_stone'], n: 8, d: 'Racetrack Wanderers' }], xp: 39000, money: 8000, gear: 'chest', done: 'Eight. The rest have stopped. They are only stones now, sitting in their tracks.' },
  dv_panamint: { n: 'Panamint City', giver: 'dv_stage', lvl: 55, req: [], at: at(fr(PANAMINT[0] + 10, 12, 'w'), PANAMINT[1] - 8), fin: true,
    text: 'Panamint City is a silver camp up Surprise Canyon in the Panamints. The Union and the Confederacy both claim what is left of the silver, and their patrols fight in the street. If you ride that way, mind your colours, and look in on Mrs. Crane at the saloon.',
    obj: [{ k: 'talk', npc: 'dv_pankeep', n: 1, d: 'Speak with Mrs. Crane at the Panamint City Saloon' }], xp: 20000, money: 6000, done: '' },
  dv_prophet: { n: 'The Prophet', giver: 'dv_prof', lvl: 58, req: ['dv_cultists'], at: at(ZAB[0], ZAB[1]),
    text: 'The Church of the Black Noon answers to Abner Quill, who calls himself the Prophet, and preaches from the badlands that the Widow will make the noon black for a thousand years. End him.',
    obj: [{ k: 'kill', mobs: ['dv_prophet'], n: 1, d: 'Abner Quill, the Prophet of the Black Noon' }], xp: 50000, money: 12000, gq: 3, done: 'Quill. His last sermon: Under the crater the serpent dreams, under the mountains the Mother waits, and the noon is hers. Not for long.' },
  dv_crater: { n: 'Ubehebe', giver: 'dv_prof', lvl: 56, req: ['dv_vials'], at: at(DOOR.x + 6, DOOR.z + 6), fin: true,
    text: 'The venom goes north to Ubehebe Crater, at the far end of the valley past the dunes. A man of the church who left them sits on the crater rim. Brother Ferrell. He knows the way down.',
    obj: [{ k: 'talk', npc: 'dv_crater', n: 1, d: 'Speak with Brother Ferrell on the rim of Ubehebe Crater' }], xp: 20000, money: 6000, done: '' },
  dv_broodguards: { n: 'At the Widow\'s Mouth', giver: 'dv_hale', lvl: 58, req: [], at: at(MOUTH[0] - 26, MOUTH[1] - 10),
    text: 'The cave under the Black Mountains is guarded by spiders the size of stagecoaches. Before we go down I want the ground at the mouth clear. Six of them, and take friends.',
    obj: [{ k: 'kill', mobs: ['dv_broodguard'], n: 6, d: 'Widow\'s Broodguards' }], xp: 42000, money: 9000, gear: 'neck', gq: 3, done: 'Six. The mouth is open. It breathes, you know. In and out, slow, like something asleep.' },
  dv_dustmaw: { n: 'Old Dustmaw', giver: 'dv_teamster', lvl: 60, req: [], at: at(BADWATER[0] - 30, BADWATER[1] + 20),
    text: 'The old skinners talk about a thing under the Badwater salt that swallows teams whole. I never believed it. Then the Widow\'s venom woke it, and now it comes up every afternoon. It will take many riders to bring it down.',
    obj: [{ k: 'kill', mobs: ['dv_dustmaw'], n: 1, d: 'Old Dustmaw, the Salt-Pan Devourer' }], xp: 60000, money: 20000, gq: 4, done: 'Down at last. In its belly, harness from forty years of teams, and four mule bells. Molly\'s among them.' },
});
const ORDER = D.DV_CALLS.concat(['dv_roadagents', 'dv_ghouls', 'dv_cottonball', 'dv_emigrants', 'dv_cultists', 'dv_vials', 'dv_springs', 'dv_heat', 'dv_dunes', 'dv_corn', 'dv_smoke',
  'dv_racetrack', 'dv_panamint', 'dv_prophet', 'dv_crater', 'dv_broodguards', 'dv_dustmaw']);
D.DV_QUESTS = ORDER.filter(id => !D.DV_CALLS.includes(id));
if (D.Q && D.Q.canTake) {
  const base = D.Q.canTake;
  D.Q.canTake = (ch, id) => { if (D.DV_CALLS.includes(id) && D.DV_CALLS.some(c => ch.qdone[c] || ch.quests[c])) return false; return base(ch, id); };
}

// ================= the region =================
const giverFaction = {}; for (const q of Object.values(QUESTS)) if (q.giver.indexOf('dv_') === 0) giverFaction[q.giver] = 'valley';
W.defineRegion({
  id: M, n: 'Death Valley', home: 'Furnace Creek', state: 'California', personage: null, lvl: [50, 60], third: true, tier: 7, lon: -116.87, lat: 36.46,
  sky: { hor: 0xf0e4d0, top: 0x4a80c8, sun: 0xfff0d0, k: 0.24 },
  height: W.deathvalleyHeight, buildings: W.DV_BUILDINGS, streets: STREETS, obst: OBST,
  start: { x: 96, z: 12 }, grave: { x: 128, z: 40 }, rail: { x: 92, z: 22, npc: 'dv_stage' },
  labels: [['Furnace Creek', FC[0], FC[1] - 36], ['Harmony Borax Works', BORAX[0], BORAX[1] - 20], ['Badwater', BADWATER[0], BADWATER[1] + 24], ['Devil\'s Golf Course', GOLF[0], GOLF[1] - 30],
    ['Zabriskie Point', ZAB[0], ZAB[1] - 40], ['Dante\'s View', DANTE[0], DANTE[1] - 16], ['The Widow\'s Mouth', MOUTH[0], MOUTH[1] - 22], ['Stovepipe Wells', SW[0], SW[1] - 24], ['Mesquite Flat', DUNES[0], DUNES[1] - 46],
    ['Salt Creek', POOL[0], POOL[1] - 16], ['The Devil\'s Cornfield', CORN[0], CORN[1] + 16], ['Ubehebe Crater', CRATER[0], CRATER[1] - 36], ['The Racetrack', RACE[0], RACE[1] - 34], ['Panamint City', PANAMINT[0], PANAMINT[1] - 30],
    ['Wildrose Kilns', KILNS[0], KILNS[1] + 30], ['Panamint Range', -270, -40], ['Funeral Mountains', 260, -140], ['Black Mountains', 260, 200]],
  area(x, z) {
    if (x > TOWN.x0 - 8 && x < TOWN.x1 + 8 && z > TOWN.z0 - 8 && z < TOWN.z1 + 8) return 'Furnace Creek';
    if (W.contestedAt(M, x, z)) return 'Panamint City';
    if (Math.hypot(x - CRATER[0], z - CRATER[1]) < CRATER[2] + 30) return 'Ubehebe Crater';
    if (Math.hypot(x - BORAX[0], z - BORAX[1]) < 36) return 'Harmony Borax Works';
    if (Math.hypot(x - SW[0], z - SW[1]) < 30) return 'Stovepipe Wells';
    if (Math.hypot(x - CORN[0], z - CORN[1]) < 22) return 'The Devil\'s Cornfield';
    if (W.DV_DUNEK(x, z) > 0.3) return 'Mesquite Flat';
    if (W.DV_CREEKD(x, z) < 16 || Math.hypot(x - POOL[0], z - POOL[1]) < 20) return 'Salt Creek';
    if (Math.hypot(x - MOUTH[0], z - MOUTH[1]) < 34) return 'The Widow\'s Mouth';
    if (W.DV_GOLFK(x, z) > 0.3) return 'Devil\'s Golf Course';
    if (W.DV_PANK(x, z) > 0.4) return 'Badwater';
    if (W.DV_BADK(x, z) > 0.3) return 'Zabriskie Point';
    if (Math.hypot(x - RACE[0], z - RACE[1]) < 46) return 'The Racetrack';
    if (Math.hypot(x - KILNS[0], z - KILNS[1]) < 40) return 'Wildrose Kilns';
    if (Math.hypot(x - DANTE[0], z - DANTE[1]) < 30) return 'Dante\'s View';
    if (W.DV_WESTK(x, z) > 0.3) return 'Panamint Range';
    if (W.DV_EASTK(x, z) > 0.3) return z < 60 ? 'Funeral Mountains' : 'Black Mountains';
    return 'Death Valley';
  },
  npcs: NPCS, trainers: TRAINERS, mobs: MOBS, named: NAMED,
  spawns: [['dv_roadagent', -60, 20, 22, 9], ['dv_roadagent', -100, 70, 14, 4],
    ['dv_saltghoul', GOLF[0], GOLF[1], 22, 8], ['dv_saltghoul', GOLF[0] - 30, GOLF[1] + 30, 12, 3],
    ['dv_emigrant', DUNES[0] + 10, DUNES[1] + 20, 22, 8], ['dv_emigrant', DUNES[0] - 36, DUNES[1] - 10, 12, 3],
    ['dv_cultist', ZAB[0] - 10, ZAB[1] + 10, 20, 9], ['dv_cultist', ZAB[0] + 20, ZAB[1] - 26, 12, 4],
    ['dv_hunter', 176, -44, 18, 8], ['dv_hunter', 150, -90, 12, 3],
    ['dv_heat', BADWATER[0] - 30, BADWATER[1] - 20, 22, 8], ['dv_heat', BADWATER[0] + 30, BADWATER[1] + 34, 14, 4],
    ['dv_sandwalker', DUNES[0], DUNES[1], 26, 8], ['dv_sandwalker', DUNES[0] + 40, DUNES[1] - 30, 12, 3],
    ['dv_smoke', KILNS[0], KILNS[1] + 28, 14, 8], ['dv_smoke', KILNS[0] + 30, KILNS[1] + 40, 10, 3],
    ['dv_stone', RACE[0], RACE[1], 24, 8], ['dv_stone', RACE[0] + 30, RACE[1] + 30, 12, 3],
    ['dv_broodguard', MOUTH[0] - 26, MOUTH[1] - 10, 12, 6], ['dv_broodguard', MOUTH[0] - 46, MOUTH[1] + 20, 10, 3],
    ['dv_prophet', ZAB[0] + 4, ZAB[1] - 4, 2, 1], ['dv_dustmaw', BADWATER[0] - 30, BADWATER[1] + 24, 2, 1],
    ['dv_mules', 30, 120, 4, 1], ['dv_ram', -240, 90, 4, 1], ['dv_toad', 180, 110, 4, 1],
    ['dv_krat', -30, -130, 30, 6], ['dv_krat', 40, 60, 30, 5], ['dv_krat', -120, -30, 20, 4]],
  picks: { dv_cotton: { hint: 'A ball of cottonball borax with red threads through it. Foreman Lin wants it for the profesor.' }, dv_sac: { hint: 'A Widow\'s egg sac strung in the arrowweed. Mrs. Marsh wants it burned.' } },
  pickups: [['dv_cotton', BORAX[0] - 20, BORAX[1] + 30, 18, 10, 'Threaded Cottonball Borax'], ['dv_sac', CORN[0], CORN[1], 16, 10, 'Widow\'s Egg Sac']],
  nodes: [['sage', -30, -10, 50, 4], ['sage', 140, -100, 40, 4], ['copper', BORAX[0] - 20, BORAX[1] + 10, 20, 4], ['copper', 40, 140, 30, 3], ['silver', PANAMINT[0] + 30, PANAMINT[1] + 30, 24, 4],
    ['silver', -200, -110, 26, 3], ['ghost', DUNES[0] - 20, DUNES[1] + 30, 24, 3], ['ghost', MOUTH[0] - 40, MOUTH[1] - 30, 18, 3]],
  quests: QUESTS, order: ORDER,
  explore: [['Furnace Creek', FC[0], FC[1], 30], ['Harmony Borax Works', BORAX[0], BORAX[1], 20], ['Badwater', BADWATER[0], BADWATER[1], 26], ['Devil\'s Golf Course', GOLF[0], GOLF[1], 24],
    ['Zabriskie Point', ZAB[0], ZAB[1], 26], ['Stovepipe Wells', SW[0], SW[1], 20], ['Mesquite Flat', DUNES[0], DUNES[1], 34], ['Salt Creek', POOL[0], POOL[1], 16], ['Ubehebe Crater', CRATER[0], CRATER[1], 34],
    ['The Racetrack', RACE[0], RACE[1], 30], ['Wildrose Kilns', KILNS[0], KILNS[1], 22], ['The Widow\'s Mouth', MOUTH[0], MOUTH[1], 22]],
  mailboxes: [{ x: 92, z: -6 }, { x: SW[0] + 4, z: SW[1] - 2 }, { x: KILNS[0] + 10, z: KILNS[1] + 4 }], forge: { x: 104, z: -10, n: 'Furnace Creek forge' },
  rails: CAPS().map(c => [M, c[0], 50]),
  repairers: ['dv_smith'],
  svc: { dv_ranch: ['vendor'], dv_inn: ['vendor'], dv_stage: ['travel'], dv_post: ['bank'], dv_smith: ['vendor'], dv_swkeep: ['vendor'], dv_mentor: ['trainer'], dv_artisan: ['trainer'] },
  notes: { dv_ranch: 'Ranch store: food, water, sells your junk', dv_inn: 'Boarding house: food and drink', dv_stage: 'Spur line to every capital', dv_post: 'Assay office and mailbox',
    dv_smith: 'Repairs your gear', dv_mentor: 'Trains every Calling', dv_artisan: 'Master training: trades past 200, to 300', dv_super: 'Quartermaster, Death Valley goods', dv_crater: 'The way down into Ubehebe Crater',
    dv_hale: 'The way into the Red Widow\'s Deep Web (40-rider raid)', dv_swkeep: 'Station store: water and food' },
  factions: { valley: { n: 'Death Valley', d: 'The borax men, mule skinners, ranchers, kiln burners and station keepers of Death Valley and the Panamints. Friendly or better opens Superintendent Whitlock\'s goods.', qm: 'dv_super' } },
  giverFaction,
  killRep: { dv_roadagent: [['valley', 6]], dv_saltghoul: [['valley', 6]], dv_emigrant: [['valley', 7]], dv_cultist: [['valley', 7]], dv_hunter: [['valley', 7]], dv_heat: [['valley', 7]],
    dv_sandwalker: [['valley', 7]], dv_smoke: [['valley', 7]], dv_stone: [['valley', 8]], dv_broodguard: [['valley', 16]], dv_prophet: [['valley', 300]], dv_dustmaw: [['valley', 600]],
    dv_mules: [['valley', 70]], dv_ram: [['valley', 70]], dv_toad: [['valley', 70]] },
  factionGoods: { valley: [[4, 'back', 2, 54, 'Twenty-Mule Team Duster', 28000], [5, 'trinket', 2, 56, 'Borax Company Medal', 36000], [6, 'weapon', 3, 58, 'Furnace Creek Sharps', 70000], [6, 'chest', 3, 60, 'Desert Survey Coat', 80000]] },
  questRep: { dv_prophet: 1100, dv_dustmaw: 1600 },
});

// ================= Ubehebe Crater =================
// walkable rectangles [x0, z0, x1, z1]; neighbours overlap
W.UBEHEBE = [
  [-10, -6, 10, 14],        // the trail down the south rim
  [-34, -50, 34, -4],       // the crater floor
  [-12, -96, 12, -46],      // the cinder cut
  [-60, -130, 40, -92],     // the borax cavern, where the stolen teams were taken
  [-80, -190, -40, -126],   // the lava tube
  [-110, -250, -30, -186],  // the cinder chamber
  [-56, -290, 30, -246],    // the silk stair
  [10, -340, 90, -284],     // the Herald's chapel
  [30, -380, 70, -336],     // the descent
  [-30, -500, 130, -376],   // the serpent's chamber, under the crater, open to the sky through the vent
];
W.ROOMS[DG] = W.UBEHEBE;
W.UB_START = { x: 0, z: 8 };
W.UB_EXIT = { x: 0, z: 12 };
W.UB_SPAWNS = [
  ['ub_cultist', -18, -18], ['ub_cultist', 18, -18], ['ub_hunter', -24, -38], ['ub_hunter', 24, -38],
  ['ub_cultist', -6, -70], ['ub_cultist', 6, -80],
  ['ub_mule', -40, -100], ['ub_mule', 20, -100], ['ub_cultist', -40, -122], ['ub_cultist', 20, -122],
  ['ub_foreman', -10, -112],
  ['ub_hunter', -70, -140], ['ub_hunter', -50, -160], ['ub_cinder', -64, -180],
  ['ub_cinder', -100, -200], ['ub_cinder', -40, -200], ['ub_hunter', -100, -240], ['ub_hunter', -40, -240],
  ['ub_stone', -70, -218],
  ['ub_cultist', -40, -260], ['ub_cultist', 10, -270], ['ub_hunter', -20, -280],
  ['ub_cultist', 20, -300], ['ub_cultist', 80, -300], ['ub_hunter', 20, -330], ['ub_hunter', 80, -330],
  ['ub_herald', 50, -314],
  ['ub_hunter', 40, -356], ['ub_hunter', 60, -366],
  ['ub_cinder', -10, -400], ['ub_cinder', 110, -400], ['ub_hunter', -10, -480], ['ub_hunter', 110, -480],
  ['ub_serpent', 50, -440],
];
const BOSSES = ['ub_foreman', 'ub_stone', 'ub_herald', 'ub_cinderwidow', 'ub_serpent'];
// the Cinder Widow waits in the lava tube, between the borax cavern and the cinder chamber
W.UB_SPAWNS.splice(W.UB_SPAWNS.findIndex(s => s[0] === 'ub_stone'), 0, ['ub_cinderwidow', -60, -158]);
D.UB_BOSSES = BOSSES;
const dng = { dng: true };
Object.assign(D.MOBS, {
  ub_cultist: Object.assign({ n: 'Black Noon Acolyte', kind: 'human', lvl: [57, 58], model: 'human', col: 0x141010, hat: 0x0e0a08, kerchief: 0xc01818, look: 'tophat', elite: true, ranged: 22, speed: 1.0, atk: 3.1, social: 14, aggro: 13, school: 'shadow' }, dng),
  ub_hunter: Object.assign({ n: 'Crater Weaver', kind: 'spider', lvl: [57, 58], model: 'spider', beast: 'spider', col: 0x140808, glow: 0xd01818, scale: 1.4, elite: true, speed: 1.1, atk: 3.1, social: 14, aggro: 13, school: 'shadow' }, dng),
  ub_mule: Object.assign({ n: 'Silk-Bound Mule Skinner', kind: 'undead', lvl: [57, 57], model: 'human', col: 0x5a4a38, hat: 0x3a2a1a, hunch: true, elite: true, speed: 0.95, atk: 3.0, social: 14, aggro: 12 }, dng),
  ub_cinder: Object.assign({ n: 'Cinder Imp', kind: 'elemental', lvl: [58, 58], model: 'wisp', col: 0x3a1a0a, glow: 0xff6020, elite: true, ranged: 20, speed: 1.05, atk: 3.0, social: 14, aggro: 12 }, dng),
  ub_spectre: Object.assign({ n: 'Spectral Mule', kind: 'undead', lvl: [58, 58], model: 'wraith', col: 0x9a8a7a, glow: 0xd8c8a0, speed: 1.15, atk: 2.5, social: 0, aggro: 25, noloot: true }, dng),
  ub_pebble: Object.assign({ n: 'Rolling Stone', kind: 'elemental', lvl: [58, 58], model: 'wisp', col: 0x6a6460, glow: 0xa8a080, scale: 0.9, speed: 1.2, atk: 2.5, social: 0, aggro: 25, noloot: true }, dng),
  ub_egg: Object.assign({ n: 'Cinder Hatchling', kind: 'spider', lvl: [58, 58], model: 'spider', beast: 'spider', col: 0x3a0808, glow: 0xff5020, scale: 0.5, speed: 1.2, atk: 2.1, social: 0, aggro: 25, noloot: true }, dng),
  ub_choir: Object.assign({ n: 'Black Noon Choir', kind: 'human', lvl: [59, 59], model: 'human', col: 0x141010, hat: null, kerchief: 0xc01818, skirt: true, sex: 'f', ranged: 22, speed: 1.0, atk: 2.5, social: 0, aggro: 25, noloot: true, school: 'shadow' }, dng),
  ub_cyst: Object.assign({ n: 'Venom Cyst', kind: 'abomination', ctype: 'abomination', lvl: [60, 60], model: 'wisp', col: 0x8a0808, glow: 0xff2020, scale: 1.3, speed: 0.5, atk: 2.4, social: 0, aggro: 25, noloot: true, school: 'shadow' }, dng),
  ub_foreman: Object.assign({ n: 'Foreman Ezekiel Crane, the Salt-Bound', kind: 'undead', lvl: [58, 58], model: 'human', col: 0xd8d0c0, hat: 0x5a4a38, kerchief: 0xc01818, hunch: true, elite: true, boss: true, scale: 2.0, speed: 0.95, atk: 3.2, social: 0, aggro: 20, hpMul: 24 }, dng),
  ub_cinderwidow: Object.assign({ n: 'The Cinder Widow', kind: 'spider', lvl: [58, 58], model: 'spider', beast: 'spider', col: 0x1a0806, glow: 0xff5010, elite: true, boss: true, scale: 3.4, speed: 0.95, atk: 3.2, social: 0, aggro: 20, school: 'shadow', hpMul: 26 }, dng),
  ub_stone: Object.assign({ n: 'The Racetrack Wanderer', kind: 'elemental', lvl: [59, 59], model: 'wraith', col: 0x6a6460, glow: 0xc8c0a0, elite: true, boss: true, scale: 2.8, speed: 0.9, atk: 3.3, social: 0, aggro: 20, hpMul: 28 }, dng),
  ub_herald: Object.assign({ n: 'Sister Gnomon, the Widow\'s Second Herald', kind: 'human', lvl: [59, 59], model: 'human', col: 0x0e0808, hat: null, kerchief: 0xd01818, look: 'bonnet', skirt: true, sex: 'f', elite: true, boss: true, scale: 1.9, ranged: 26, speed: 0.95, atk: 3.3, social: 0, aggro: 22, school: 'shadow', hpMul: 30 }, dng),
  ub_serpent: Object.assign({ n: 'Quetzalcoatl, the Poisoned Morning Star', kind: 'beast', lvl: [60, 60], model: 'wolf', beast: 'serpent', col: 0x2a8a5a, glow: 0xd02020, feathered: true, elite: true, boss: true, scale: 5.0, ranged: 28, speed: 0.9, atk: 3.4, social: 0, aggro: 26, school: 'holy', hpMul: 40 }, dng),
});
D.DUNGEONS[DG] = { n: 'Ubehebe Crater', map: DG, zone: M, door: DOOR, start: W.UB_START, exit: W.UB_EXIT, exitName: 'The Rim Trail', exitTitle: 'Back up onto the crater rim',
  spawns: W.UB_SPAWNS, min: 55, lo: 57, hi: 60, last: 'ub_serpent', story: 'Black Noon Rising, chapter four',
  blurb: 'Ubehebe Crater at the north end of Death Valley, where the Red Widow keeps the feathered serpent dreaming. Black Noon Rising, chapter four. Five bosses: Foreman Crane, the Cinder Widow, the Racetrack Wanderer, Sister Gnomon, and Quetzalcoatl, the Poisoned Morning Star, who is freed, not slain.' };
D.GEO[DG] = { lon: -117.45, lat: 37.01, n: 'Ubehebe Crater', state: 'California' };
const E = (n, s, cls, sfx, q) => ({ n, s, cls, q: q || 3, sfx });
Object.assign(D.NAMED, {
  ub_foreman: { q: 3, ilb: 7, drops: 2, items: [
    E('Salt-Bound Shovel', 'weapon', 'warden', 'buffalo'), E('Borax Foreman\'s Vest', 'chest', 'gunslinger', 'hawk'), E('Twenty-Mule Bell Charm', 'trinket', 'lamplighter', 'preacher'),
    E('Jerk-Line Bracers', 'wrist', 'drifter', 'hawk'), E('Refinery Goggles', 'head', 'madsci', 'prophet'), E('Cottonball Sash', 'waist', 'hexer', 'prophet')] },
  ub_cinderwidow: { q: 3, ilb: 7, drops: 2, items: [
    E('Cinder Widow\'s Fang', 'weapon', 'drifter', 'sidewinder'), E('Lava-Tube Greaves', 'legs', 'warden', 'bulwark'), E('Obsidian Silk Wraps', 'wrist', 'hexer', 'raven'),
    E('Ember Hourglass', 'neck', 'lamplighter', 'prophet'), E('Cinder-Cone Carbine', 'weapon', 'gunslinger', 'rattler'), E('Ash-Silk Belt', 'waist', 'csoldier', 'gun')] },
  ub_stone: { q: 3, ilb: 8, drops: 2, items: [
    E('Wanderer\'s Heart', 'trinket', 'warden', 'bulwark'), E('Playa-Mud Boots', 'feet', 'drifter', 'hawk'), E('Sliding Stone Maul', 'weapon', 'warden', 'buffalo'),
    E('Track-Reader\'s Spectacles', 'head', 'madsci', 'prophet'), E('Racetrack Pauldrons', 'shoulders', 'usoldier', 'bulwark'), E('Dry Lake Lantern', 'weapon', 'lamplighter', 'preacher')] },
  ub_herald: { q: 3, ilb: 8, drops: 2, items: [
    E('Gnomon\'s Sundial Staff', 'weapon', 'lamplighter', 'prophet'), E('Second Herald\'s Mantle', 'back', 'hexer', 'prophet'), E('Black Noon Galvanic Rod', 'weapon', 'madsci', 'prophet'),
    E('Eclipse Derringer', 'weapon', 'gunslinger', 'rattler'), E('Herald\'s Red Veil', 'head', 'hexer', 'raven'), E('Shadow-Line Bracers', 'wrist', 'csoldier', 'bulwark')] },
  ub_serpent: { q: 3, ilb: 9, drops: 3, items: [
    E('Feather of the Morning Star', 'trinket', 'lamplighter', 'prophet', 4), E('Plumed Serpent Mantle', 'back', 'hexer', 'whirlwind'), E('Morning Star Rifle', 'weapon', 'gunslinger', 'rattler'),
    E('Venom-Cast Scale Breastplate', 'chest', 'warden', 'bulwark'), E('Quetzal-Plume Hat', 'head', 'drifter', 'hawk'), E('Dawnlight Galvanic Engine', 'weapon', 'madsci', 'prophet'),
    E('Serpent-Scale Leggings', 'legs', 'usoldier', 'bulwark'), E('Sunrise Sabre', 'weapon', 'csoldier', 'gun'), E('Freed Serpent\'s Fang', 'weapon', 'drifter', 'sidewinder')] },
});
const atDoor = { x: DOOR.x + 6, z: DOOR.z + 6, map: M };
Object.assign(D.QUESTS, {
  ub_teams: { n: 'The Stolen Teams', giver: 'dv_teamster', lvl: 57, req: [], at: atDoor,
    text: 'My mules and my drivers went down into Ubehebe, and Brother Ferrell says the man who took them is Ezekiel Crane, who was borax foreman before Lin Wei, and died on the marsh, and came back crusted in salt. Bring a posse down and stop him.',
    obj: [{ k: 'kill', mobs: ['ub_foreman'], n: 1, d: 'Foreman Ezekiel Crane' }], xp: 60000, money: 15000, gq: 3, done: 'Crane is gone. The mules came up the trail on their own, the ones that could. I will take care of them.' },
  ub_gnomon: { n: 'The Second Herald', giver: 'dv_crater', lvl: 59, req: [], at: atDoor,
    text: 'The Widow sent a second herald after Sister Hourglass fell in Tombstone: Sister Gnomon, who keeps the hours of the Black Noon in a chapel of silk under the crater. She pours the venom into the serpent\'s dreams. End her.',
    obj: [{ k: 'kill', mobs: ['ub_herald'], n: 1, d: 'Sister Gnomon' }], xp: 62000, money: 16000, gq: 3, done: 'The chapel clock has stopped. For the first time in a year I could not hear it ticking from the rim.' },
  ub_serpent: { n: 'The Morning Star', giver: 'dv_prof', lvl: 60, req: ['dv_vials'], at: atDoor,
    text: 'At the bottom of Ubehebe lies the feathered serpent, Quetzalcoatl, the morning star, whom my people have known a long time. The Widow\'s venom keeps him dreaming in a fever, and while he dreams the noon is black. He will fight you, because the venom fights through him. Drive it out. Break the cysts it grows on him. Do not let him die. Wake him.',
    obj: [{ k: 'kill', mobs: ['ub_serpent'], n: 1, d: 'Free Quetzalcoatl from the venom' }], xp: 90000, money: 24000, gear: 'hands', gq: 4,
    done: 'He rose out of the crater, señor, green and gold, and the sun stood white over the valley at noon for the first time in a year. He looked at me. Then he flew south. The Widow is still under the Black Mountains. Now she is alone.' },
});
D.UB_QUESTS = ['ub_teams', 'ub_gnomon', 'ub_serpent'];
D.QUEST_ORDER.push(...D.UB_QUESTS);
D.BLACK_NOON = Object.assign(D.BLACK_NOON || {}, { chapter: 4, chapters: Object.assign((D.BLACK_NOON && D.BLACK_NOON.chapters) || {}, { 4: { zone: M, dungeon: DG, raid: 'deepweb' } }) });

// ================= boss fights =================
function say(w, e, txt) { w.ev({ e: 'say', s: e.id, n: e.name, txt, map: e.map, inst: e.inst, x: e.x, z: e.z }); }
const msg = (w, e, txt) => w.ev({ e: 'msg', txt, k: 'err', map: e.map, inst: e.inst });
const tell = (w, e, txt) => w.ev({ e: 'msg', txt, k: 'quest', map: e.map, inst: e.inst });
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
const dot = (w, e, v, id, name, dur, per, school) => { v.auras = v.auras.filter(a => a.id !== id); v.auras.push({ id, name, kind: 'dot', t: dur, dur, v: per + e.lvl, every: 2, next: 2, ab: id, src: e.id, school: school || 'shadow' }); };
const stun = (w, e, v, t, name, line) => { v.auras = v.auras.filter(a => a.id !== 'ubstun'); v.auras.push({ id: 'ubstun', name, kind: 'stun', t, dur: t, src: e.id }); if (v.cast) w.interruptCast(v); if (line) w.msg(v.id, line, 'err'); };
World.bossHooks.push(function (w, e, tgt, dt) {
  if (!e.def.boss || e.map !== DG) return false;
  const hpF = e.hp / e.mhp;
  if (e.ty === 'ub_foreman') {
    // borax dust under riders; the jerk line yanks one in; spectral mules stampede
    if ((e.dustT = (e.dustT === undefined ? 6 : e.dustT) - dt) <= 0) { e.dustT = e.enrage ? 7 : 10; msg(w, e, 'Crane kicks up a cloud of borax dust!'); for (const v of C.partyIn(w, e, 50)) blast(w, e, v.x, v.z, 4, 2.2, 0.28, 'phys'); }
    if ((e.lineT = (e.lineT === undefined ? 9 : e.lineT) - dt) <= 0) { e.lineT = 13; const v = pickOne(w, e, 45, true); if (v) stun(w, e, v, 3, 'Caught on the Jerk Line', 'The foreman\'s jerk line catches you round the neck!'); }
    for (const [k, atF] of [['m1', 0.7], ['m2', 0.35]]) if (!e[k] && hpF < atF) { e[k] = true; if (k === 'm2') e.enrage = true; say(w, e, 'Gee! Haw! Pull, you devils!'); adds(w, e, 'ub_spectre', 3, 9); }
  } else if (e.ty === 'ub_cinderwidow') {
    // silk binds; the lava tube spits cinders; the eggs hatch in the heat
    if ((e.bindT = (e.bindT === undefined ? 7 : e.bindT) - dt) <= 0) { e.bindT = 11; const v = pickOne(w, e, 45, true); if (v) stun(w, e, v, 3, 'Bound in Burning Silk', 'The Cinder Widow wraps you in smouldering silk!'); }
    if ((e.cinT = (e.cinT === undefined ? 9 : e.cinT) - dt) <= 0) { e.cinT = e.enrage ? 8 : 12; msg(w, e, 'Cinders rain down from the roof of the lava tube!'); for (const v of C.partyIn(w, e, 50)) blast(w, e, v.x, v.z, 4.5, 2.2, 0.3, 'phys'); }
    for (const [k, atF] of [['h1', 0.66], ['h2', 0.33]]) if (!e[k] && hpF < atF) { e[k] = true; if (k === 'h2') e.enrage = true; msg(w, e, 'The egg sacs in the hot rock burst!'); adds(w, e, 'ub_egg', 4, 9); }
  } else if (e.ty === 'ub_stone') {
    // it slides at a rider and leaves a track of crushed rock; it calls rolling stones; it settles and quakes the room
    if ((e.slideT = (e.slideT === undefined ? 5 : e.slideT) - dt) <= 0) { e.slideT = e.enrage ? 5 : 7; const v = pickOne(w, e, 50, true); if (v) { msg(w, e, 'The Wanderer slides across the floor toward you!'); blast(w, e, (e.x + v.x) / 2, (e.z + v.z) / 2, 6, 1.8, 0.3, 'phys'); blast(w, e, v.x, v.z, 5, 1.9, 0.32, 'phys'); } }
    if ((e.quakeT = (e.quakeT === undefined ? 12 : e.quakeT) - dt) <= 0) { e.quakeT = 15; msg(w, e, 'The Wanderer settles with a crash. The whole chamber shakes!'); blast(w, e, e.x, e.z, 14, 2.6, 0.4, 'phys'); }
    for (const [k, atF] of [['r1', 0.7], ['r2', 0.4]]) if (!e[k] && hpF < atF) { e[k] = true; if (k === 'r2') e.enrage = true; msg(w, e, 'Smaller stones roll in after it, leaving tracks in the dust.'); adds(w, e, 'ub_pebble', 4, 9); }
  } else if (e.ty === 'ub_herald') {
    // the hours of the Black Noon: a shadow sweeps the room like the shadow of a sundial; the choir; the venom of dreams
    if ((e.hourT = (e.hourT === undefined ? 8 : e.hourT) - dt) <= 0) { e.hourT = e.enrage ? 8 : 11; say(w, e, 'The hour of the Widow strikes!'); for (let k = 0; k < 4; k++) { const a = (e.hourN = (e.hourN || 0) + 1) * 0.8 + k * 1.57; blast(w, e, e.x + Math.cos(a) * 12, e.z + Math.sin(a) * 12, 7, 2.4, 0.32); } }
    if ((e.dreamT = (e.dreamT === undefined ? 5 : e.dreamT) - dt) <= 0) { e.dreamT = 13; for (const v of C.partyIn(w, e, 60)) dot(w, e, v, 'gnomondream', 'Venom of Dreams', 10, 8); }
    if ((e.sleepT = (e.sleepT === undefined ? 13 : e.sleepT) - dt) <= 0) { e.sleepT = 16; const v = pickOne(w, e, 50, true); if (v) stun(w, e, v, 3, 'Asleep at Noon', 'Sister Gnomon sings you to sleep!'); }
    for (const [k, atF] of [['c1', 0.66], ['c2', 0.33]]) if (!e[k] && hpF < atF) { e[k] = true; if (k === 'c2') e.enrage = true; msg(w, e, 'The choir of the Black Noon files in, singing.'); adds(w, e, 'ub_choir', 3, 9); }
  } else if (e.ty === 'ub_serpent') {
    // the venom fights through him: venom spit, feather storm (holy light and shadow), coils; cysts grow on him, and breaking them hurts the venom, not him
    if ((e.spitT = (e.spitT === undefined ? 5 : e.spitT) - dt) <= 0) { e.spitT = e.enrage ? 5 : 7; const v = pickOne(w, e, 60, true); if (v) { blast(w, e, v.x, v.z, 6, 1.8, 0.34); dot(w, e, v, 'serpentvenom', 'The Widow\'s Venom', 10, 10); } }
    if ((e.featherT = (e.featherT === undefined ? 10 : e.featherT) - dt) <= 0) { e.featherT = e.enrage ? 10 : 13; msg(w, e, 'The serpent\'s feathers flare green and gold, and burning light sweeps the chamber!'); for (const v of C.partyIn(w, e, 70)) blast(w, e, v.x, v.z, 5, 2.4, 0.3, 'holy'); }
    if ((e.coilT = (e.coilT === undefined ? 14 : e.coilT) - dt) <= 0) { e.coilT = 16; msg(w, e, 'Quetzalcoatl coils and lashes out. Get away from him!'); blast(w, e, e.x, e.z, 16, 2.6, 0.42, 'phys'); }
    for (const [k, atF] of [['v1', 0.8], ['v2', 0.6], ['v3', 0.4], ['v4', 0.2]]) if (!e[k] && hpF < atF) {
      e[k] = true; if (k === 'v4') e.enrage = true;
      tell(w, e, k === 'v1' ? 'Red cysts of venom swell on the serpent\'s scales. Break them to draw the venom out!' : 'More of the venom gathers in cysts. Break them!');
      adds(w, e, 'ub_cyst', 3, 10);
    }
    if (e.enrage && !e.wakeSaid && hpF < 0.1) { e.wakeSaid = true; tell(w, e, 'The red goes out of the serpent\'s eyes for a moment. He is waking. Keep going!'); }
  }
  return false;
});
World.killHooks.push(function (w, m) {
  if (m.map !== DG) return;
  const clear = (ty) => { for (const e of w.ents.values()) if (e.inst === m.inst && e.kind === 'mob' && !e.dead && e.ty === ty) e.hp = 0; };
  const told = (txt) => w.ev({ e: 'msg', txt, k: 'quest', map: m.map, inst: m.inst });
  // a broken cyst hurts the venom in the serpent: he takes a twentieth of his health from it, and it never kills him
  if (m.ty === 'ub_cyst') { for (const e of w.ents.values()) if (e.inst === m.inst && e.kind === 'mob' && !e.dead && e.ty === 'ub_serpent') { e.hp = Math.max(e.mhp * 0.02, e.hp - e.mhp * 0.05); told('A cyst bursts, and the serpent shudders as the venom runs out of him.'); } return; }
  if (m.ty === 'ub_foreman') { told('Ezekiel Crane crumbles into a heap of borax. Somewhere above, a mule brays.'); clear('ub_spectre'); }
  if (m.ty === 'ub_cinderwidow') { told('The Cinder Widow curls up in the hot rock and goes dark.'); clear('ub_egg'); }
  if (m.ty === 'ub_stone') { told('The Wanderer stops, and is only a stone, sitting at the end of a long track.'); clear('ub_pebble'); }
  if (m.ty === 'ub_herald') { told('Sister Gnomon falls across her sundial. Its shadow points to the Black Mountains, and then the shadow is gone.'); clear('ub_choir'); }
  if (m.ty === 'ub_serpent') {
    told('The last of the venom pours out of Quetzalcoatl in a black stream and sinks into the stone. He lifts his head, green and gold and white, and rises through the vent into the sky. Up on the rim the noon goes white again. The morning star is free.');
    clear('ub_cyst');
  }
});

// ================= deeds =================
if (D.EXPLORE) D.EXPLORE.push(['Ubehebe Crater', 0, 0, 0, DG]);
if (D.ACH_BY) {
  const add = (a) => { if (D.ACH_BY[a[0]]) return; const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qdeathvalley', 1, 'Goodbye, Death Valley', 'Complete every quest in Death Valley.', 25, 1, ch => D.DV_QUESTS.every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_deathvalley', 2, 'Lowest Ground in America', 'Visit every corner of Death Valley: Furnace Creek, Badwater, Mesquite Flat, Ubehebe Crater and the rest.', 15, 12,
    ch => D.EXPLORE.filter(X => X[4] === M && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['wb_dv_dustmaw', 3, 'Salt of the Earth', 'Help defeat Old Dustmaw, the world boss of Death Valley.', 25, 1, 'wboss:dv_dustmaw']);
  add(['rares_deathvalley', 3, 'Desert Tales', 'Defeat the three rare creatures of Death Valley: the Phantom Twenty-Mule Team, Old Telescope and Grandfather Horny Toad.', 15, 3,
    ch => ['dv_mules', 'dv_ram', 'dv_toad'].filter(k => ch.ach && ch.ach.c && ch.ach.c['kill:' + k]).length]);
  for (const [id, n, t] of [['ub_foreman', 'Whoa, Team', 'Foreman Ezekiel Crane'], ['ub_cinderwidow', 'Cold Ashes', 'the Cinder Widow'], ['ub_stone', 'Stopped in Its Tracks', 'the Racetrack Wanderer'], ['ub_herald', 'Out of Hours', 'Sister Gnomon']])
    add([id, 4, n, 'Kill ' + t + ' in Ubehebe Crater.', 15, 1, 'kill:' + id]);
  add(['ub_serpent', 4, 'The Morning Star Rises', 'Free Quetzalcoatl from the Red Widow\'s venom in Ubehebe Crater.', 30, 1, 'kill:ub_serpent']);
  add(['ub_clear', 4, 'Black Noon Rising: Chapter Four', 'Defeat all five bosses of Ubehebe Crater and free the morning star.', 30, 5, ch => BOSSES.filter(b => ch.ach && ch.ach.c && ch.ach.c['kill:' + b]).length]);
}

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
