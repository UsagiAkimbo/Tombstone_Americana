// TOMBSTONE: AMERICANA - 0.68: Black Noon Rising, chapter two. The Comstock Lode, Nevada (levels 30 to 40), for riders
// of every Personage, by spur line from every capital.
// Virginia City climbs the east face of Mount Davidson in terraces: B Street with the courthouse and Piper's Opera
// House, C Street with its saloons, the International Hotel and the Gilded Hourglass, D Street with the Virginia and
// Truckee depot. North of town the Consolidated Virginia and Ophir hoists; east, Silver Terrace Cemetery and St. Mary in
// the Mountains; south over the Divide, Gold Hill, the Yellow Jacket mine and the Crown Point trestle; west of Gold Hill,
// American Flat (contested ground). Six Mile Canyon runs east from town to the Silk Society's lodge; north-east, the
// Washoe flats where the Zephyr blows; south, Dayton on the Carson River and the mouth of the Sutro Tunnel.
// Under Piper's Opera House lies the chapter's story dungeon (levels 35 to 38, posses of 4 to 6): five bosses, ending with
// Impresario Augustin Lacroix, who refines the Red Widow's venom into the Widow's Kiss. Through his cellar runs the way into
// the Gilded Hourglass, the 10-rider raid (shared/hourglass.js), whose owner, B. "Bullion" Blackwood, buys the venom.
(function (root) {
'use strict';
const isNode = typeof require === 'function' && typeof module !== 'undefined';
const S = isNode ? require('./sim.js') : root.WWS;
const C = isNode ? require('./content.js') : root.WWC;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const M = 'comstock', DG = 'piper';

// ================= the ground =================
const TOWN = { x0: -90, x1: 36, z0: -112, z1: 50 };
const TERR = [[-90, -45, 21], [-45, -5, 16], [-5, 36, 11]];   // B, C and D Street terraces: [x0, x1, height]
const MINES = [[-30, -152], [-72, -160]];                   // the Consolidated Virginia and the Ophir
const YJ = [-50, 226];                                       // the Yellow Jacket, at Gold Hill
const GH = [-6, 192];                                        // Gold Hill
const CEM = [74, -132];                                      // Silver Terrace Cemetery
const LODGE = [196, -44];                                    // the Silk Society's lodge in Six Mile Canyon
const ZEPH = [214, -210];                                    // the Washoe flats, where the Zephyr blows
const DAY = [196, 228];                                      // Dayton, on the Carson
const SUTRO = [96, 220];                                     // the mouth of the Sutro Tunnel
const AF = [-176, 176, 26];                                  // American Flat: contested ground
const DOOR = { x: -68.5, z: -46 };                           // Piper's Opera House
const RAIDDOOR = { x: -28.5, z: -14 };                       // the Gilded Hourglass, on C Street
const canyonZ = (x) => -60 + 40 * (x - 40) / 300 + 10 * Math.sin(x / 40);
const riverZ = (x) => 272 + 8 * Math.sin(x / 60) + 3 * Math.sin(x / 19);   // the Carson River
const WY = 0.9;
W.CS_TOWN = TOWN; W.CS_TERR = TERR; W.CS_MINES = MINES; W.CS_YJ = YJ; W.CS_GH = GH; W.CS_CEM = CEM; W.CS_LODGE = LODGE; W.CS_ZEPH = ZEPH; W.CS_DAY = DAY; W.CS_SUTRO = SUTRO;
W.CS_AF = AF; W.CS_DOOR = DOOR; W.CS_RAIDDOOR = RAIDDOOR; W.CS_CANYON = canyonZ; W.CS_RIVER = riverZ; W.CS_WATER = WY;
W.CS_CANYOND = (x, z) => x < 30 ? 99 : Math.abs(z - canyonZ(x));
W.CS_RIVERD = (x, z) => Math.abs(z - riverZ(x));
W.CS_DAVIDK = (x, z) => ss(-110, -240, x);                    // Mount Davidson
W.CS_FLOWERYK = (x, z) => ss(120, 220, x) * ss(-110, -200, z);   // the Flowery Range, north-east
const terrH = (x) => { for (let i = 0; i < TERR.length; i++) { const [x0, x1, h] = TERR[i]; if (x >= x0 && x < x1) { const nx = TERR[i + 1]; if (nx && x > x1 - 2.5) return h + (nx[2] - h) * ss(x1 - 2.5, x1 + 0.5, x); return h; } } return x < TERR[0][0] ? TERR[0][2] : TERR[TERR.length - 1][2]; };
const HUBS = [[[GH[0] - 34, GH[0] + 34, GH[1] - 22, GH[1] + 22], 8.0], [[DAY[0] - 24, DAY[0] + 24, DAY[1] - 16, DAY[1] + 16], 3.6], [[AF[0] - 22, AF[0] + 22, AF[1] - 18, AF[1] + 18], 9.0],
  [[LODGE[0] - 16, LODGE[0] + 16, LODGE[1] - 12, LODGE[1] + 12], 3.2], [[CEM[0] - 16, CEM[0] + 16, CEM[1] - 14, CEM[1] + 14], 13.0], [[SUTRO[0] - 14, SUTRO[0] + 14, SUTRO[1] - 12, SUTRO[1] + 10], 4.4]];
W.comstockHeight = function (x, z) {
  // the Virginia Range: sage hills falling east and south toward the Carson
  let h = 10 + 2.2 * noise(x / 46, z / 46) + 0.7 * noise(x / 13 + 4, z / 13) - 0.012 * (z - 0) * ss(60, 300, z);
  h += W.CS_DAVIDK(x, z) * (26 + 8 * noise(x / 40, z / 40) + 4 * noise(x / 15 + 7, z / 15));
  h += W.CS_FLOWERYK(x, z) * (14 + 6 * noise(x / 36 + 2, z / 36));
  // Virginia City's terraces on the mountain's face
  { const dx = Math.max(TOWN.x0 - x, 0, x - TOWN.x1), dz = Math.max(TOWN.z0 - z, 0, z - TOWN.z1), k = ss(18, 0, Math.hypot(dx, dz)); h += (terrH(Math.max(TOWN.x0, Math.min(TOWN.x1, x))) - h) * k; }
  // the mine dumps north of town
  for (const [mx, mz] of MINES.concat([YJ])) h += (18 - h) * ss(15, 8, Math.hypot(x - mx, z - mz)) * (mz > 0 ? 0.6 : 1);
  // the other flats
  for (const [B, hy] of HUBS) { const dx = Math.max(B[0] - x, 0, x - B[1]), dz = Math.max(B[2] - z, 0, z - B[3]); h += (hy - h) * ss(16, 0, Math.hypot(dx, dz)); }
  // Six Mile Canyon cuts east from town
  const cd = W.CS_CANYOND(x, z); h += (2.6 + 0.5 * noise(x / 9, z / 9) - h) * ss(26, 9, cd) * ss(30, 60, x);
  // the Carson: cottonwood bottoms, then the river
  const rd = W.CS_RIVERD(x, z); h += (1.8 - h) * ss(30, 14, rd); h += (0.5 + 0.1 * noise(x / 7, z / 7) - h) * ss(8, 5, rd); h += (0.1 - h) * ss(4.5, 2, rd);
  return h;
};
W.NOSWIM[M] = -1.0;
(W.CONTESTED = W.CONTESTED || {})[M] = [{ n: 'American Flat', x: AF[0], z: AF[1], r: AF[2] }];

// ================= the towns =================
// [x, z, w (east-west), d (north-south), height, kind, label, face]
const BW = -77, BE = -51, CW = -37, CE = -11, DW = 1, DE = 27;
const TOWNB = [
  // C Street, west side, facing the street
  [CW, -94, 12, 14, 7, 'office', 'Ophir Mining Company', 'e'], [CW, -78, 12, 14, 7, 'office', 'Territorial Enterprise', 'e'], [CW, -62, 12, 14, 8, 'saloon', 'Delta Saloon', 'e'],
  [CW, -46, 12, 15, 14, 'hotel', 'International Hotel', 'e'], [CW, -14, 12, 16, 10, 'saloon', 'The Gilded Hourglass', 'e'], [CW, 2, 12, 14, 8, 'bank', 'Wells, Fargo & Co.', 'e'],
  [CW, 18, 12, 14, 8, 'saloon', 'Bucket of Blood Saloon', 'e'], [CW, 34, 12, 14, 12, 'brick', 'Fourth Ward School', 'e'],
  // C Street, east side
  [CE, -94, 12, 14, 7, 'brick', 'Comstock Assay Office', 'w'], [CE, -78, 12, 14, 8, 'saloon', 'Crystal Bar', 'w'], [CE, -62, 12, 14, 9, 'brick', 'Washoe Club', 'w'],
  [CE, -46, 12, 14, 7, 'store', 'Halvorsen Mercantile', 'w'], [CE, -14, 12, 14, 6, 'store', 'Smithy', 'w'], [CE, 2, 12, 14, 8, 'saloon', 'Silver Queen Saloon', 'w'],
  [CE, 18, 12, 14, 8, 'hotel', 'Comstock Boarding House', 'w'], [CE, 34, 12, 14, 6, 'stable', 'Livery Stable', 'w'],
  // B Street
  [BW, -78, 12, 16, 11, 'brick', 'Storey County Courthouse', 'e'], [BW, -46, 12, 18, 13, 'warehouse', 'Piper\'s Opera House', 'e'], [BW, -14, 12, 14, 9, 'brick', 'Miners\' Union Hall', 'e'],
  [BW, 18, 12, 14, 12, 'church', 'First Presbyterian Church', 'e'], [BE, -62, 12, 14, 9, 'brick', 'Masonic Hall', 'w'], [BE, -14, 12, 14, 7, 'office', 'Doctor\'s Office', 'w'],
  // D Street and below
  [DW, -62, 12, 14, 7, 'warehouse', 'V&T Freight House', 'e'], [DW, -46, 12, 14, 7, 'station', 'Virginia & Truckee Depot', 'e'], [DE, -46, 12, 14, 7, 'warehouse', 'Ice House', 'w'],
  [DE, 18, 12, 16, 10, 'brick', 'Mackay Mansion', 'w'], [52, -14, 14, 18, 16, 'church', 'St. Mary in the Mountains', 'w'],
];
const OUTB = [
  [GH[0] - 22, GH[1] - 8, 12, 14, 9, 'hotel', 'Gold Hill Hotel', 'e'], [GH[0] - 22, GH[1] + 10, 12, 12, 6, 'store', 'Gold Hill Store', 'e'],
  [GH[0] + 18, GH[1] - 6, 14, 18, 9, 'warehouse', 'Crown Point Mill', 'w'], [YJ[0] + 14, YJ[1] - 12, 10, 10, 6, 'office', 'Yellow Jacket Hoist Office', 'w'],
  [DAY[0] - 12, DAY[1] - 8, 14, 12, 6, 'store', 'Dayton Store', 's'], [DAY[0] + 12, DAY[1] - 8, 14, 12, 7, 'saloon', 'Union Hotel', 's'], [DAY[0], DAY[1] + 10, 18, 12, 8, 'warehouse', 'Rock Point Mill', 'n'],
  [SUTRO[0] + 12, SUTRO[1] - 6, 12, 10, 6, 'office', 'Sutro Tunnel Office', 's'],
  [LODGE[0] - 6, LODGE[1], 14, 12, 8, 'church', 'Silk Society Lodge', 'e'],
  [AF[0] + 12, AF[1] - 6, 12, 10, 5, 'adobe', 'American Flat Boarding House', 's'],
];
W.CS_BUILDINGS = TOWNB.concat(OUTB);
const STREETS = [{ x0: -68, x1: -60, z0: -110, z1: 46 }, { x0: -28, x1: -20, z0: -110, z1: 46 }, { x0: 10, x1: 18, z0: -110, z1: 46 },
  { x0: -82, x1: 30, z0: -34, z1: -26 }, { x0: -82, x1: 30, z0: 26, z1: 28 }, { x0: GH[0] - 30, x1: GH[0] + 30, z0: GH[1] - 3, z1: GH[1] + 3 }, { x0: DAY[0] - 22, x1: DAY[0] + 22, z0: DAY[1] - 2, z1: DAY[1] + 2 }];
W.CS_STREETS = STREETS;
// the V&T comes up from the Carson by way of Gold Hill and the Crown Point trestle
const RAILS = [[20, -60], [38, -30], [44, 40], [40, 120], [26, 168], [36, 196], [70, 226], [140, 246], [230, 248], [340, 246]];
W.CS_RAILS = RAILS;
const ROCKS = [[-130, -40, 9, 8, 8], [-140, 40, 10, 9, 9], [-120, 110, 8, 8, 7], [150, -150, 9, 8, 8], [170, -250, 11, 9, 9], [250, -150, 8, 8, 7], [120, 60, 7, 7, 6], [260, 120, 9, 8, 8]];
W.CS_ROCKS = ROCKS;
const OBST = ROCKS.map(k => ({ x0: k[0] - k[2] / 2, x1: k[0] + k[2] / 2, z0: k[1] - k[3] / 2, z1: k[1] + k[3] / 2 }))
  .concat(MINES.concat([YJ]).map(([x, z]) => ({ x0: x - 3, x1: x + 3, z0: z - 3, z1: z + 3 })));

// ================= people =================
const fr = (x, w, face) => x + (face === 'e' ? w / 2 + 2.5 : -(w / 2 + 2.5));
const RY = { e: Math.PI / 2, w: -Math.PI / 2, s: 0, n: Math.PI };
const NPCS = [
  { id: 'cs_station', n: 'Station Agent Wilbur Crandall', t: 'Virginia & Truckee Railroad', x: fr(DW, 12, 'e'), z: -46, ry: RY.e, col: 0x2d3e5a, hat: 0x1a2436, look: 'cap', quest: true, lvl: 55,
    hello: 'Thirty trains a day up from the Carson, and every one of them carries timber down and silver back. Since the Widow business, some of them carry other things. I do not look in the crates. I am paid not to.' },
  { id: 'cs_editor', n: 'Editor Josiah Tolliver', t: 'Territorial Enterprise', x: fr(CW, 12, 'e'), z: -78, ry: RY.e, col: 0x2a2a2a, hat: 0x141414, look: 'bowler', quest: true, lvl: 55,
    hello: 'The Enterprise prints the truth when it can and a good story when it cannot. This year the truth has been the better story, and that frightens me.' },
  { id: 'cs_prof', n: 'Profesor Tomás Arriaga', t: 'International Hotel', x: fr(CW, 12, 'e'), z: -46, ry: RY.e, col: 0x2a2a3a, hat: 0x1a1a24, look: 'tophat', quest: true, lvl: 55,
    hello: 'You followed the venom too, then. Good. The herald named Blackwood and the Gilded Hourglass. On this mountain they sell the widow\'s poison as a tonic, and the silver kings drink it.' },
  { id: 'cs_sheriff', sex: 'f', n: 'Sheriff Mercy Calhoun', t: 'Storey County', x: fr(BW, 12, 'e'), z: -78, ry: RY.e, col: 0x2a2a30, hat: 0x141418, look: 'star', quest: true, lvl: 55,
    hello: 'Twenty thousand souls on the side of one mountain, and half of them armed. I keep the peace with two deputies and the fear of God. Lately God has been quiet.' },
  { id: 'cs_super', n: 'Superintendent Owain Pryce', t: 'Consolidated Virginia', x: MINES[0][0] + 12, z: MINES[0][1] + 14, ry: Math.PI, col: 0x3a3a3a, hat: 0x2a2a2a, look: 'bowler', quest: true, lvl: 55,
    hello: 'I came over from Camborne at fourteen. A Cousin Jack knows to leave the knockers a corner of his pasty. These new men from the Hourglass laugh at that. They do not laugh long.' },
  { id: 'cs_store', sex: 'f', n: 'Mrs. Ingrid Halvorsen', t: 'Halvorsen Mercantile', x: fr(CE, 12, 'w'), z: -46, ry: RY.w, col: 0x4a3a4a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 55,
    hello: 'Everything comes up on the V&T and everything costs what the railroad says. Candles, powder, coffee, rope. The rope sells best. I do not ask what for.' },
  { id: 'cs_inn', n: 'Mr. Bartholomew Quince', t: 'International Hotel', x: fr(CW, 12, 'e'), z: -50, ry: RY.e, col: 0x3a2a2a, hat: null, vendor: true, lvl: 55,
    hello: 'The only elevator between Chicago and San Francisco, sir, and a wine list longer than the Bible. Room, board, and no questions about the gentlemen in red.' },
  { id: 'cs_smith', n: 'Hamish Doyle', t: 'Smithy', x: fr(CE, 12, 'w'), z: -14, ry: RY.w, col: 0x3a2a22, hat: null, vendor: true, lvl: 55, hello: 'Drill steel, horseshoes and pistol springs. I sharpen what you bring me and mend what got shot.' },
  { id: 'cs_post', sex: 'f', n: 'Miss Clementine Rowe', t: 'Wells, Fargo & Co.', x: fr(CW, 12, 'e'), z: 2, ry: RY.e, col: 0x4a3a4a, hat: null, look: 'bonnet', lvl: 55, talk: 'Bullion out to San Francisco under armed guard, letters in. The guards are new. Red sashes. I do not care for them.' },
  { id: 'cs_padre', n: 'Father Eamon Keogh', t: 'St. Mary in the Mountains', x: 52 - 9.5, z: -14, ry: RY.w, col: 0x141414, hat: null, quest: true, lvl: 55,
    hello: 'The fire of seventy-five took half the town and this church with it. We built it again, every stone. The ones who burned are not resting easy, child. Something has woken them.' },
  { id: 'cs_ghhotel', sex: 'f', n: 'Mrs. Lavinia Pratt', t: 'Gold Hill Hotel', x: fr(GH[0] - 22, 12, 'e'), z: GH[1] - 8, ry: RY.e, col: 0x4a3a3a, hat: null, look: 'bonnet', quest: true, vendor: true, lvl: 55,
    hello: 'Gold Hill had the gold first and Virginia City got the silver and the airs. We have the oldest hotel in the state and the best pie on the mountain. Sit down.' },
  { id: 'cs_ghsmith', n: 'Tobias Wren', t: 'Gold Hill Store', x: fr(GH[0] - 22, 12, 'e'), z: GH[1] + 10, ry: RY.e, col: 0x3a2a22, hat: 0x6a5a40, vendor: true, lvl: 55, hello: 'Hardware, harness, and repairs. Gold Hill prices, which is to say less than up the hill.' },
  { id: 'cs_foreman', n: 'Foreman Gwilym Rees', t: 'Yellow Jacket Mine', x: fr(YJ[0] + 14, 10, 'w'), z: YJ[1] - 12, ry: RY.w, col: 0x4a3a2a, hat: 0x2a2018, lamp: true, quest: true, lvl: 55,
    hello: 'Thirty-five men died when the Yellow Jacket burned in sixty-nine. The fire is out these ten years. Then the Widow\'s noon came, and the eight-hundred-foot level started glowing again.' },
  { id: 'cs_dayton', n: 'Lorenzo Bianchi', t: 'Dayton Store', x: DAY[0] - 12, z: DAY[1] - 8 + 8.5, ry: 0, col: 0x3a2a22, hat: 0x5a4a30, vendor: true, quest: true, lvl: 55,
    hello: 'Dayton was here before the Comstock, when it was just the river and the emigrant road. Now the mills take the river and the Hourglass men take the road.' },
  { id: 'cs_engineer', sex: 'f', n: 'Engineer Katharina Weiss', t: 'Sutro Tunnel Company', x: SUTRO[0] + 12, z: SUTRO[1] - 6 + 7.5, ry: 0, col: 0x3a3a3a, hat: 0x2a2a2a, look: 'bowler', quest: true, lvl: 55,
    hello: 'Four miles of tunnel to drain the deep mines into the Carson. We broke through last year. Now the water that comes out of the Comstock runs red, and something is spinning in the dark at the far end.' },
  { id: 'cs_stage', sex: 'f', n: 'Stage Manager Rosalind Fairchild', t: 'Piper\'s Opera House', x: DOOR.x + 3, z: DOOR.z + 6, ry: RY.e, col: 0x3a2030, hat: null, look: 'bonnet', quest: true, lvl: 55,
    hello: 'Thirty years in the theatre and I have never been afraid of an audience. Then the Impresario took the house, and now the audience does not leave at the end of the show.' },
  { id: 'cs_pinkerton', n: 'Agent Desmond Hale', t: 'Pinkerton National Detective Agency', x: RAIDDOOR.x + 4, z: RAIDDOOR.z + 6, ry: RY.e, col: 0x2a2a2a, hat: 0x141414, look: 'bowler', quest: true, lvl: 55,
    hello: 'The agency was hired by three silver kings who have stopped answering their letters. I have been watching the Hourglass for a month. Nobody comes out the same as they went in.' },
  { id: 'cs_afkeep', sex: 'f', n: 'Mrs. Hester Gallagher', t: 'American Flat Boarding House', x: AF[0] + 12, z: AF[1] - 6 + 7.5, ry: 0, col: 0x4a3a3a, hat: null, look: 'bonnet', quest: true, lvl: 55,
    hello: 'The blue and the gray both want the road over the Flat, for the bullion that goes down it. I board both and keep the shotgun behind the door for either.' },
];
const TRAINERS = [{ id: 'cs_mentor', sex: 'f', n: 'Major Cordelia Vance', t: 'Mentor of Every Calling', x: fr(BE, 12, 'w'), z: -62, ry: RY.w, col: 0x3a2a2a, hat: 0x1a1414, lvl: 55,
  hello: 'I taught at the Point until they found out I was not my brother. Out here nobody asks. I can teach any Calling, and on this mountain you will want every trick there is.' }];

// ================= creatures =================
const MOBS = {
  cs_jumper: { n: 'Claim Jumper', kind: 'human', lvl: [30, 31], model: 'human', col: 0x5a4a38, hat: 0x3a2a1a, kerchief: 0x6a5a3a, ranged: 22, speed: 1.0, atk: 2.4, social: 14, aggro: 13 },
  cs_knocker: { n: 'Comstock Tommyknocker', kind: 'undead', ctype: 'hollowed', lvl: [31, 32], model: 'wisp', col: 0xd8a040, glow: 0xffc060, scale: 0.8, ranged: 18, speed: 1.15, atk: 2.4, social: 10, aggro: 12, school: 'shadow' },
  cs_initiate: { n: 'Silk Society Initiate', kind: 'human', lvl: [32, 33], model: 'human', col: 0x1a1010, hat: 0x0e0a08, kerchief: 0xc02020, look: 'tophat', ranged: 22, speed: 1.0, atk: 2.5, social: 14, aggro: 13, school: 'shadow' },
  cs_burned: { n: 'Fire of Seventy-Five', kind: 'undead', lvl: [32, 33], model: 'human', col: 0x2a2018, hat: 0x141010, kerchief: 0x3a2a20, hunch: true, ash: true, glow: 0xff7020, speed: 0.95, atk: 2.5, social: 12, aggro: 12, school: 'phys' },
  cs_scalded: { n: 'Scalded Miner', kind: 'undead', lvl: [33, 34], model: 'human', col: 0x8a6a5a, hat: 0x4a3428, lamp: true, hunch: true, speed: 0.95, atk: 2.6, social: 12, aggro: 12 },
  cs_burner: { n: 'Yellow Jacket Burner', kind: 'undead', lvl: [34, 35], model: 'wraith', col: 0x3a1a08, glow: 0xff8020, ranged: 20, speed: 1.0, atk: 2.6, social: 10, aggro: 12, school: 'phys' },
  cs_devil: { n: 'Zephyr Dust Devil', kind: 'elemental', lvl: [35, 36], model: 'wisp', col: 0xc0a878, glow: 0xe0c890, scale: 1.6, ranged: 20, speed: 1.2, atk: 2.6, social: 10, aggro: 12 },
  cs_enforcer: { n: 'Hourglass Enforcer', kind: 'human', lvl: [36, 37], model: 'human', col: 0x1a1010, hat: 0x0e0a08, kerchief: 0xc02020, look: 'bowler', elite: true, ranged: 24, speed: 1.0, atk: 2.7, social: 16, aggro: 14 },
  cs_weaver: { n: 'Sutro Weaver', kind: 'spider', lvl: [37, 38], model: 'spider', beast: 'spider', col: 0x140808, glow: 0xd01818, scale: 1.4, speed: 1.1, atk: 2.6, social: 12, aggro: 13, school: 'shadow' },
  cs_thorne: { n: 'Hierophant Cornelius Thorne', kind: 'human', lvl: [38, 38], model: 'human', col: 0x0e0808, hat: 0x0a0606, kerchief: 0xd02020, look: 'tophat', elite: true, scale: 1.4, ranged: 26, speed: 1.0, atk: 2.8, social: 18, aggro: 18, named: true, school: 'shadow' },
  cs_zephyr: { n: 'The Washoe Zephyr', kind: 'elemental', lvl: [40, 40], model: 'wisp', col: 0xb8a070, glow: 0xe8d0a0, elite: true, boss: true, wboss: true, scale: 6.0, ranged: 30, hpMul: 44, speed: 1.0, atk: 2.9, social: 0, aggro: 24,
    rise: 'The afternoon wind off Mount Davidson turns brown and stands up. Roofs, washtubs and a whole donkey go round in it. The Washoe Zephyr is blowing.' },
  // rare creatures
  cs_canary: { n: 'The Washoe Canary', kind: 'beast', lvl: [33, 33], model: 'wolf', beast: 'mustang', col: 0x7a6a5a, scale: 0.85, speed: 1.1, atk: 2.6, social: 4, aggro: 10, named: true, rare: true },
  cs_firebell: { n: 'The Fire Bell Phantom', kind: 'undead', lvl: [35, 35], model: 'wraith', col: 0x5a2010, glow: 0xff6020, scale: 1.6, ranged: 22, speed: 1.05, atk: 2.7, social: 4, aggro: 12, named: true, rare: true, school: 'phys' },
  cs_bighorn: { n: 'Old Davidson, the Bighorn Ram', kind: 'beast', lvl: [38, 38], model: 'wolf', beast: 'bighorn', col: 0x806850, scale: 1.9, speed: 1.15, atk: 2.8, social: 4, aggro: 12, named: true, rare: true },
  // underfoot
  cs_squirrel: { n: 'Belding\'s Ground Squirrel', kind: 'critter', lvl: [1, 1], model: 'wolf', beast: 'gopher', col: 0x9a8060, scale: 0.4, speed: 1.0, atk: 0.5, social: 0, aggro: 0, critter: true, noloot: true },
};
const N = (n, s, cls, sfx, q) => ({ n, s, cls, q: q || 2, sfx });
const NAMED = {
  cs_thorne: { q: 3, ilb: 3, drops: 2, items: [
    N('Hierophant\'s Silk Stole', 'back', 'hexer', 'prophet', 3), N('Thorne\'s Hourglass Cane', 'weapon', 'lamplighter', 'preacher', 3), N('Lodge Warden\'s Breastplate', 'chest', 'warden', 'bulwark', 3),
    N('Initiate-Killer Knives', 'weapon', 'drifter', 'sidewinder', 3), N('Six Mile Canyon Sharps', 'weapon', 'gunslinger', 'rattler', 3), N('Red Silk Sash', 'waist', 'madsci', 'prophet', 3)] },
  cs_zephyr: { q: 3, ilb: 5, drops: 2, items: [
    N('Eye of the Zephyr', 'trinket', 'gunslinger', 'rattler', 3), N('Washoe Wind Duster', 'back', 'drifter', 'hawk', 3), N('Sage-Storm Lantern', 'weapon', 'lamplighter', 'prophet', 3),
    N('Whirlwind Galvanic Coil', 'weapon', 'madsci', 'prophet', 3), N('Dust-Devil Maul', 'weapon', 'warden', 'buffalo', 3), N('Roof-Tin Pauldrons', 'shoulders', 'usoldier', 'bulwark', 3),
    N('Zephyr-Scoured Hood', 'head', 'hexer', 'whirlwind', 3), N('Flowery Range Spurs', 'feet', 'csoldier', 'gun', 3)] },
  cs_canary: { q: 2, ilb: 2, drops: 1, items: [N('Burro-Hide Saddlebag Belt', 'waist', 'drifter', 'hawk'), N('Washoe Canary\'s Bell', 'trinket', 'lamplighter', 'preacher')] },
  cs_firebell: { q: 2, ilb: 3, drops: 1, items: [N('Fire Company Helmet', 'head', 'warden', 'bulwark'), N('Bell-Rope Bracers', 'wrist', 'hexer', 'prophet')] },
  cs_bighorn: { q: 2, ilb: 3, drops: 1, items: [N('Ram\'s-Horn Grips', 'hands', 'gunslinger', 'rattler'), N('Davidson Fleece Mantle', 'shoulders', 'madsci', 'prophet')] },
};

// ================= quests =================
const at = (x, z) => ({ x, z, map: M });
const QUESTS = {};
D.CS_CALLS = [];
// the six Personage capitals (shared/blacknoon.js adds Washington City and Richmond)
const CAPS = () => ['phoenix', 'nyc', 'nola', 'chicago', 'minneapolis', 'savannah'].map(c => [c, [].concat(W.RAIL_STATIONS[c] || [])[0]]).filter(c => c[1]);
for (const [cap, st] of CAPS()) {
  const id = 'cs_call_' + cap; D.CS_CALLS.push(id);
  QUESTS[id] = { n: 'The Venom Trail', giver: st, lvl: 30, req: [], at: at(fr(CW, 12, 'e'), -46), fin: true, call: true,
    text: 'There is a man from the Museo Nacional of Mexico at the International Hotel in Virginia City who has been sending wires to every station on the line. He says the venom that blackened the noon is being sold on the Comstock, bottled, to the richest men in the country. He asks for riders. The V&T runs up from the Carson twice a day.',
    obj: [{ k: 'talk', npc: 'cs_prof', n: 1, d: 'Find Profesor Arriaga at the International Hotel, Virginia City' }], xp: 9000, money: 2500, done: '' };
}
Object.assign(QUESTS, {
  cs_jumpers: { n: 'Jumped Claims', giver: 'cs_sheriff', lvl: 30, req: [], at: at(-120, -80),
    text: 'Men with no papers and too many guns have staked claims on the face of Mount Davidson above town and are shooting the prospectors who own them. They do it for the Hourglass, which buys the claims for a song after. Clear ten of them off the mountain.',
    obj: [{ k: 'kill', mobs: ['cs_jumper'], n: 10, d: 'Claim Jumpers' }], xp: 16000, money: 3200, gear: 'wrist', done: 'Ten. I will see the claims go back to the men who staked them, what is left of them.' },
  cs_kiss: { n: 'The Widow\'s Kiss', giver: 'cs_prof', lvl: 31, req: [], at: at(fr(CW, 12, 'e'), -46),
    text: 'On C Street they sell a tonic in red bottles called the Widow\'s Kiss. A spoonful and a man feels young and lucky. A month of it and he does what he is told. I need to know who is making it. Editor Tolliver of the Enterprise has been asking the same question. Go and see him.',
    obj: [{ k: 'talk', npc: 'cs_editor', n: 1, d: 'Speak with Editor Tolliver at the Territorial Enterprise' }], xp: 9000, money: 2400, done: '' },
  cs_society: { n: 'The Silk Society', giver: 'cs_editor', lvl: 32, req: ['cs_kiss'], at: at(LODGE[0] - 30, LODGE[1] + 10),
    text: 'They call themselves the Silk Society: bankers\' sons and failed preachers in red silk, and they meet at a lodge they built down in Six Mile Canyon. They carry the Kiss from the lodge to the saloons. Thin them out, ten of them, and I will print every name you bring me.',
    obj: [{ k: 'kill', mobs: ['cs_initiate'], n: 10, d: 'Silk Society Initiates' }], xp: 18000, money: 3600, gear: 'legs', done: 'Ten. Three of them sons of men who advertise in this paper. I will print them anyway.' },
  cs_bottles: { n: 'Red Bottles', giver: 'cs_editor', lvl: 32, req: ['cs_kiss'], at: at(LODGE[0] - 30, LODGE[1] + 10),
    text: 'Bring me bottles of the Kiss off the initiates. Six. The profesor wants to test them and I want the labels for the front page.',
    obj: [{ k: 'drop', mobs: ['cs_initiate'], ch: 0.65, item: 'Bottle of the Widow\'s Kiss', n: 6, d: 'Bottles of the Widow\'s Kiss' }], xp: 16000, money: 3400,
    done: 'The label says Piper\'s Restorative, bottled under the Opera House. The profesor says it is the herald\'s venom, cut with laudanum and sugar.' },
  cs_knockers: { n: 'Knocking in the Ophir', giver: 'cs_super', lvl: 31, req: [], at: at(MINES[1][0] - 10, MINES[1][1] - 26),
    text: 'The knockers in the Ophir have turned. They used to knock to warn a man before the rock came down. Now they knock to bring it down, ever since the Hourglass men stopped leaving them their share. They come up on the dumps at night. Put eight of them to rest.',
    obj: [{ k: 'kill', mobs: ['cs_knocker'], n: 8, d: 'Comstock Tommyknockers' }], xp: 17000, money: 3400, gear: 'hands', done: 'Eight. The rest have gone quiet. Quiet is good, with knockers.' },
  cs_pasties: { n: 'A Corner of the Pasty', giver: 'cs_super', lvl: 32, req: ['cs_knockers'], at: at(MINES[0][0] + 20, MINES[0][1] - 20),
    text: 'A Cousin Jack leaves the crimped corner of his pasty for the knockers. The Hourglass men threw out the dinner pails. Gather eight of the pails left on the dumps, and I will see the knockers get their due again.',
    obj: [{ k: 'pick', item: 'cs_pail', n: 8, d: 'Miners\' Dinner Pails' }], xp: 15000, money: 3200, done: 'Eight pails, and a corner left in every one. The knockers will be easier now.' },
  cs_fire: { n: 'The Fire of Seventy-Five', giver: 'cs_padre', lvl: 32, req: [], at: at(CEM[0], CEM[1] - 20),
    text: 'In seventy-five the fire went through this town in a night. Those who burned lie in Silver Terrace, and since the widow\'s noon they walk it, still burning. Give them rest. Eight of them.',
    obj: [{ k: 'kill', mobs: ['cs_burned'], n: 8, d: 'the Fire of Seventy-Five' }], xp: 17000, money: 3400, gear: 'feet', done: 'Eight. I will say their names at the morning Mass.' },
  cs_threads: { n: 'Red Silk at Silver Terrace', giver: 'cs_padre', lvl: 33, req: ['cs_fire'], at: at(CEM[0], CEM[1] - 20),
    text: 'Every one of the burned dead wore a red silk cord, the same as the profesor showed me from Tombstone. Somebody pays the widow in the dead here too. Bring me six cords.',
    obj: [{ k: 'drop', mobs: ['cs_burned'], ch: 0.6, item: 'Red Silk Cord', n: 6, d: 'Red Silk Cords' }], xp: 15000, money: 3200, done: 'Six. Tied by the same hand. Tied by a hand from the Opera House, the profesor says.' },
  cs_goldhill: { n: 'Over the Divide', giver: 'cs_sheriff', lvl: 33, req: [], at: at(fr(GH[0] - 22, 12, 'e'), GH[1] - 8), fin: true,
    text: 'Gold Hill is a mile south over the Divide, and its trouble is worse than ours. The Yellow Jacket has started to burn again. Mrs. Pratt at the Gold Hill Hotel knows everyone. Go and see her.',
    obj: [{ k: 'talk', npc: 'cs_ghhotel', n: 1, d: 'Speak with Mrs. Pratt at the Gold Hill Hotel' }], xp: 9000, money: 2400, done: '' },
  cs_scalded: { n: 'Hot Water', giver: 'cs_foreman', lvl: 33, req: [], at: at(YJ[0] - 20, YJ[1] + 20),
    text: 'Below eight hundred feet the rock is hot enough to cook an egg and the water comes in at a hundred and fifty degrees. Men died down there in the scalding water. They come up now, steaming. Eight of them, and take a full canteen.',
    obj: [{ k: 'kill', mobs: ['cs_scalded'], n: 8, d: 'Scalded Miners' }], xp: 18000, money: 3600, gear: 'shoulders', done: 'Eight. The cage comes up empty now. Empty is better.' },
  cs_burners: { n: 'The Yellow Jacket Burns Again', giver: 'cs_foreman', lvl: 34, req: ['cs_scalded'], at: at(YJ[0] + 20, YJ[1] + 26),
    text: 'The fire of sixty-nine has come back as something that walks. It burns along the ravine below the shaft and the timbers catch wherever it goes. Put out six of them before the whole hill goes up.',
    obj: [{ k: 'kill', mobs: ['cs_burner'], n: 6, d: 'Yellow Jacket Burners' }], xp: 19000, money: 3800, gear: 'chest', done: 'Six. The smoke has thinned. For thirty-five men, I thank you.' },
  cs_trestle: { n: 'The Crown Point Trestle', giver: 'cs_ghhotel', lvl: 34, req: [], at: at(28, 170),
    text: 'Somebody has been wiring the Crown Point trestle with silk fuses, the red kind that do not burn until they want to. If the trestle goes, the V&T stops and Gold Hill starves. Pull eight fuses off it.',
    obj: [{ k: 'pick', item: 'cs_fuse', n: 8, d: 'Silk Fuses' }], xp: 16000, money: 3400, done: 'Eight. The train came over at noon without a shiver. The Silk Society wants us cut off. Why?' },
  cs_zephyr: { n: 'The Washoe Zephyr', giver: 'cs_ghhotel', lvl: 35, req: [], at: at(ZEPH[0] - 20, ZEPH[1] + 30),
    text: 'Every afternoon the Zephyr blows off the mountain and takes the washing with it. That is ordinary. What is not ordinary is the dust devils that walk out of it on the flats north-east and do not fall down. Break eight of them.',
    obj: [{ k: 'kill', mobs: ['cs_devil'], n: 8, d: 'Zephyr Dust Devils' }], xp: 19000, money: 3800, gear: 'head', done: 'Eight! The washing stayed on the line all afternoon. A miracle on the Comstock.' },
  cs_dayton: { n: 'Down to the Carson', giver: 'cs_ghhotel', lvl: 35, req: [], at: at(DAY[0] - 12, DAY[1] - 0.5), fin: true,
    text: 'The Silk Society\'s wagons go down to Dayton every night with crates, and come back up empty. Lorenzo Bianchi keeps the store on the river and sees everything on the road. Ask him.',
    obj: [{ k: 'talk', npc: 'cs_dayton', n: 1, d: 'Speak with Lorenzo Bianchi at the Dayton Store' }], xp: 9000, money: 2400, done: '' },
  cs_enforcers: { n: 'Red Sashes on the River Road', giver: 'cs_dayton', lvl: 36, req: [], at: at(SUTRO[0] - 10, SUTRO[1] - 30),
    text: 'Hourglass enforcers guard the crates from the Opera House all the way down to the mouth of the Sutro Tunnel. They are good shots and they do not miss twice. Six of them, and bring friends.',
    obj: [{ k: 'kill', mobs: ['cs_enforcer'], n: 6, d: 'Hourglass Enforcers' }], xp: 22000, money: 4400, gear: 'waist', gq: 3, done: 'Six! The road will be quiet tonight.' },
  cs_manifest: { n: 'The Manifests', giver: 'cs_dayton', lvl: 36, req: [], at: at(SUTRO[0] - 10, SUTRO[1] - 30),
    text: 'Every enforcer carries a shipping manifest. Bring me five and we will know where the crates go.',
    obj: [{ k: 'drop', mobs: ['cs_enforcer'], ch: 0.7, item: 'Shipping Manifest', n: 5, d: 'Shipping Manifests' }], xp: 18000, money: 3800,
    done: 'Into the Sutro Tunnel, every crate, and out the far end, under the Comstock. And on the bottom of every manifest: for B. Blackwood, payable in venom from Death Valley.' },
  cs_weavers: { n: 'Spinning in the Tunnel', giver: 'cs_engineer', lvl: 37, req: [], at: at(SUTRO[0] - 20, SUTRO[1] - 14),
    text: 'The mouth of my tunnel is webbed shut every morning, and the spinners are as big as calves. Clear eight of them out, and I can send a crew in to see how far the web goes.',
    obj: [{ k: 'kill', mobs: ['cs_weaver'], n: 8, d: 'Sutro Weavers' }], xp: 21000, money: 4200, gear: 'back', done: 'Eight. The crew went in a mile and came back white. The web goes all the way under the mountain.' },
  cs_thorne: { n: 'The Hierophant', giver: 'cs_editor', lvl: 38, req: ['cs_society'], at: at(LODGE[0], LODGE[1]),
    text: 'The Silk Society answers to a man they call the Hierophant: Cornelius Thorne, who was a preacher in Sacramento until his church burned with the congregation inside. He keeps the lodge in Six Mile Canyon. End him, and the Society scatters.',
    obj: [{ k: 'kill', mobs: ['cs_thorne'], n: 1, d: 'Hierophant Cornelius Thorne' }], xp: 26000, money: 6000, gq: 3, done: 'Thorne. His last sermon is in his coat pocket: The Widow wakes in the Valley of Death, and the Kiss is her sacrament. I will not print that one.' },
  cs_flat: { n: 'American Flat', giver: 'cs_sheriff', lvl: 36, req: [], at: at(AF[0] + 12, AF[1] + 1.5), fin: true,
    text: 'The road over American Flat carries the Gold Hill bullion down to the Carson, and the Union and the Confederacy both claim it. Their patrols fight there every day. If you ride that way, mind your colours, and look in on Mrs. Gallagher at the boarding house.',
    obj: [{ k: 'talk', npc: 'cs_afkeep', n: 1, d: 'Speak with the keeper of the American Flat Boarding House' }], xp: 9000, money: 2400, done: '' },
  cs_storm: { n: 'Blow, Zephyr, Blow', giver: 'cs_prof', lvl: 40, req: ['cs_bottles'], at: at(ZEPH[0], ZEPH[1]),
    text: 'The widow\'s noon woke more than the dead. The Zephyr itself has stood up on the Washoe flats, and it will tear the town off the mountain if it is let. It will take many riders to break it. It walks at the height of the afternoon.',
    obj: [{ k: 'kill', mobs: ['cs_zephyr'], n: 1, d: 'The Washoe Zephyr' }], xp: 30000, money: 10000, gq: 4, done: 'The wind fell all at once, señor, and the morning star showed in the daylight for a moment. He is still poisoned. But he saw us.' },
});
const ORDER = D.CS_CALLS.concat(['cs_jumpers', 'cs_kiss', 'cs_society', 'cs_bottles', 'cs_knockers', 'cs_pasties', 'cs_fire', 'cs_threads', 'cs_goldhill', 'cs_scalded', 'cs_burners',
  'cs_trestle', 'cs_zephyr', 'cs_dayton', 'cs_enforcers', 'cs_manifest', 'cs_weavers', 'cs_thorne', 'cs_flat', 'cs_storm']);
D.CS_QUESTS = ORDER.filter(id => !D.CS_CALLS.includes(id));
if (D.Q && D.Q.canTake) {
  const base = D.Q.canTake;
  D.Q.canTake = (ch, id) => { if (D.CS_CALLS.includes(id) && D.CS_CALLS.some(c => ch.qdone[c] || ch.quests[c])) return false; return base(ch, id); };
}

// ================= the region =================
const giverFaction = {}; for (const q of Object.values(QUESTS)) if (q.giver.indexOf('cs_') === 0) giverFaction[q.giver] = 'comstockers';
W.defineRegion({
  id: M, n: 'The Comstock', home: 'Virginia City', state: 'Nevada', personage: null, lvl: [30, 40], third: true, tier: 5, lon: -119.65, lat: 39.31,
  sky: { hor: 0xe8e0d0, top: 0x3a78c8, sun: 0xfff4e0, k: 0.28 },
  height: W.comstockHeight, buildings: W.CS_BUILDINGS, streets: STREETS, obst: OBST,
  start: { x: 14, z: -36 }, grave: { x: CEM[0] - 14, z: CEM[1] + 18 }, rail: { x: 14, z: -36, npc: 'cs_station' },
  labels: [['Virginia City', -24, -122], ['C Street', -24, 10], ['B Street', -64, -100], ['Piper\'s Opera House', BW, -62], ['Mount Davidson', -230, -40], ['Consolidated Virginia', MINES[0][0], MINES[0][1] - 18],
    ['Silver Terrace Cemetery', CEM[0], CEM[1] - 20], ['Gold Hill', GH[0], GH[1] - 30], ['The Yellow Jacket', YJ[0], YJ[1] + 18], ['Six Mile Canyon', 130, canyonZ(130) - 18], ['The Silk Society Lodge', LODGE[0], LODGE[1] - 18],
    ['Washoe Flats', ZEPH[0], ZEPH[1] - 30], ['Dayton', DAY[0], DAY[1] - 22], ['Carson River', 0, riverZ(0) + 12], ['Sutro Tunnel', SUTRO[0], SUTRO[1] + 18], ['American Flat', AF[0], AF[1] - 30], ['Flowery Range', 260, -280]],
  area(x, z) {
    if (x > TOWN.x0 - 6 && x < TOWN.x1 + 26 && z > TOWN.z0 - 6 && z < TOWN.z1 + 6) return 'Virginia City';
    if (W.contestedAt(M, x, z)) return 'American Flat';
    if (Math.hypot(x - CEM[0], z - CEM[1]) < 24) return 'Silver Terrace Cemetery';
    if (MINES.some(([mx, mz]) => Math.hypot(x - mx, z - mz) < 30)) return 'The Ophir Works';
    if (Math.hypot(x - GH[0], z - GH[1]) < 40 || Math.hypot(x - YJ[0], z - YJ[1]) < 26) return 'Gold Hill';
    if (Math.hypot(x - LODGE[0], z - LODGE[1]) < 26) return 'The Silk Society Lodge';
    if (W.CS_CANYOND(x, z) < 26 && x > 30) return 'Six Mile Canyon';
    if (Math.hypot(x - DAY[0], z - DAY[1]) < 30) return 'Dayton';
    if (Math.hypot(x - SUTRO[0], z - SUTRO[1]) < 24) return 'Sutro Tunnel';
    if (W.CS_RIVERD(x, z) < 30) return 'Carson River';
    if (W.CS_FLOWERYK(x, z) > 0.3) return 'Flowery Range';
    if (x > 120 && z < -100) return 'Washoe Flats';
    if (W.CS_DAVIDK(x, z) > 0.3) return 'Mount Davidson';
    return 'The Comstock';
  },
  npcs: NPCS, trainers: TRAINERS, mobs: MOBS, named: NAMED,
  spawns: [['cs_jumper', -126, -86, 22, 9], ['cs_jumper', -140, 0, 14, 4],
    ['cs_knocker', MINES[1][0] - 12, MINES[1][1] - 30, 16, 8], ['cs_knocker', MINES[0][0] + 26, MINES[0][1] - 28, 10, 4],
    ['cs_initiate', LODGE[0] - 30, LODGE[1] + 8, 18, 9], ['cs_initiate', 120, canyonZ(120), 12, 4],
    ['cs_burned', CEM[0] + 4, CEM[1] - 30, 14, 8], ['cs_burned', CEM[0] + 34, CEM[1] + 6, 10, 3],
    ['cs_scalded', YJ[0] - 22, YJ[1] + 24, 14, 8], ['cs_scalded', YJ[0] - 50, YJ[1] - 4, 10, 3],
    ['cs_burner', YJ[0] + 24, YJ[1] + 30, 14, 7], ['cs_burner', YJ[0] + 50, YJ[1] + 6, 10, 3],
    ['cs_devil', ZEPH[0] - 14, ZEPH[1] + 26, 22, 9], ['cs_devil', ZEPH[0] + 40, ZEPH[1] - 10, 14, 4],
    ['cs_enforcer', SUTRO[0] - 12, SUTRO[1] - 34, 12, 6], ['cs_enforcer', DAY[0] - 40, DAY[1] - 36, 10, 3],
    ['cs_weaver', SUTRO[0] - 26, SUTRO[1] - 10, 12, 8], ['cs_weaver', SUTRO[0] - 46, SUTRO[1] + 10, 8, 3],
    ['cs_thorne', LODGE[0] + 8, LODGE[1] + 4, 2, 1], ['cs_zephyr', ZEPH[0] + 6, ZEPH[1] - 6, 2, 1],
    ['cs_canary', 150, 0, 4, 1], ['cs_firebell', 90, -70, 4, 1], ['cs_bighorn', -220, -160, 4, 1],
    ['cs_squirrel', 90, 100, 30, 5], ['cs_squirrel', -110, 220, 30, 4]],
  picks: { cs_pail: { hint: 'A miner\'s tin dinner pail, thrown out on the dump. Superintendent Pryce wants it.' }, cs_fuse: { hint: 'A red silk fuse wired to the trestle. Mrs. Pratt wants it pulled.' } },
  pickups: [['cs_pail', MINES[0][0] + 22, MINES[0][1] - 24, 14, 10, 'Miner\'s Dinner Pail'], ['cs_fuse', 30, 168, 14, 10, 'Silk Fuse']],
  nodes: [['sage', 100, 80, 50, 4], ['sage', 200, -110, 40, 4], ['silver', MINES[1][0] - 30, MINES[1][1] - 20, 20, 4], ['silver', -150, -150, 26, 4], ['silver', YJ[0] - 30, YJ[1] + 30, 20, 3],
    ['copper', 240, 60, 26, 4], ['ghost', CEM[0], CEM[1] - 26, 16, 3], ['ghost', LODGE[0] - 20, LODGE[1] + 20, 18, 3]],
  quests: QUESTS, order: ORDER,
  explore: [['Virginia City', -24, -30, 40], ['Piper\'s Opera House', BW, -46, 12], ['The Ophir Works', MINES[1][0], MINES[1][1], 18], ['Silver Terrace Cemetery', CEM[0], CEM[1], 18],
    ['Gold Hill', GH[0], GH[1], 26], ['The Yellow Jacket', YJ[0], YJ[1], 16], ['Six Mile Canyon', 130, canyonZ(130), 24], ['The Silk Society Lodge', LODGE[0], LODGE[1], 18], ['Washoe Flats', ZEPH[0], ZEPH[1], 30],
    ['Dayton', DAY[0], DAY[1], 22], ['Sutro Tunnel', SUTRO[0], SUTRO[1], 16], ['American Flat', AF[0], AF[1], 22]],
  mailboxes: [{ x: -18, z: -8 }, { x: GH[0] + 2, z: GH[1] + 4 }, { x: DAY[0] + 2, z: DAY[1] + 2 }], forge: { x: -18, z: -22, n: 'Virginia City forge' },
  rails: CAPS().map(c => [M, c[0], 30]),
  repairers: ['cs_smith', 'cs_ghsmith'],
  svc: { cs_store: ['vendor'], cs_inn: ['vendor'], cs_station: ['travel'], cs_post: ['bank'], cs_smith: ['vendor'], cs_ghsmith: ['vendor'], cs_ghhotel: ['vendor'], cs_dayton: ['vendor'], cs_mentor: ['trainer'] },
  notes: { cs_store: 'General store: tonics, coffee, sells your junk', cs_inn: 'Hotel: food and drink', cs_station: 'Spur line to every capital', cs_post: 'Wells Fargo office and mailbox',
    cs_smith: 'Repairs your gear', cs_ghsmith: 'Repairs your gear', cs_mentor: 'Trains every Calling', cs_editor: 'Quartermaster, Comstock goods', cs_stage: 'The way into Piper\'s Opera House',
    cs_pinkerton: 'The way into the Gilded Hourglass (10-rider raid)', cs_ghhotel: 'Hotel: food and drink', cs_dayton: 'General store' },
  factions: { comstockers: { n: 'The Comstock', d: 'The miners, millmen, merchants, editors and priests of Virginia City, Gold Hill and Dayton. Friendly or better opens Editor Tolliver\'s goods.', qm: 'cs_editor' } },
  giverFaction,
  killRep: { cs_jumper: [['comstockers', 4]], cs_knocker: [['comstockers', 5]], cs_initiate: [['comstockers', 6]], cs_burned: [['comstockers', 5]], cs_scalded: [['comstockers', 5]], cs_burner: [['comstockers', 6]],
    cs_devil: [['comstockers', 6]], cs_enforcer: [['comstockers', 12]], cs_weaver: [['comstockers', 6]], cs_thorne: [['comstockers', 220]], cs_zephyr: [['comstockers', 450]],
    cs_canary: [['comstockers', 50]], cs_firebell: [['comstockers', 50]], cs_bighorn: [['comstockers', 50]] },
  factionGoods: { comstockers: [[4, 'back', 2, 34, 'Washoe Zephyr Duster', 14000], [5, 'trinket', 2, 36, 'Enterprise Press Card', 18000], [6, 'weapon', 3, 38, 'Comstock Bonanza Rifle', 38000], [6, 'chest', 3, 40, 'Silver King\'s Frock Coat', 42000]] },
  questRep: { cs_thorne: 700, cs_storm: 1100 },
});

// ================= Piper's Opera House =================
// walkable rectangles [x0, z0, x1, z1]; neighbours overlap
W.PIPER = [
  [-10, -6, 10, 14],        // the lobby, from B Street
  [-26, -40, 26, -4],       // the parquet: the house seats
  [-30, -64, 30, -38],      // the stage
  [26, -64, 52, -10],       // stage right: the wings and the fly gallery
  [40, -12, 90, 2],         // the dressing-room corridor
  [-52, -64, -26, -10],     // stage left: the scene dock
  [-70, -12, -40, 2],       // the prop room
  [-74, -60, -56, -10],     // the trap room stair
  [-100, -130, -40, -58],   // the cellar under the stage: the Prop Master's menagerie
  [-50, -150, 20, -126],    // the cut to the Hourglass cellars
  [10, -200, 70, -140],     // the Impresario's laboratory
];
W.ROOMS[DG] = W.PIPER;
W.PP_START = { x: 0, z: 8 };
W.PP_EXIT = { x: 0, z: 12 };
W.PP_STAGE = { x0: -30, x1: 30, z0: -64, z1: -40, y: 1.2 };   // the stage stands a little above the house
W.PP_SPAWNS = [
  ['pp_usher', -12, -12], ['pp_usher', 12, -12], ['pp_patron', -18, -22], ['pp_patron', -6, -24], ['pp_patron', 6, -24], ['pp_patron', 18, -22], ['pp_usher', 0, -30],
  ['pp_claque', 0, -34],
  ['pp_stagehand', -20, -50], ['pp_stagehand', 20, -50], ['pp_stagehand', 0, -46],
  ['pp_stagehand', 38, -30], ['pp_stagehand', 44, -20], ['pp_widowling', 40, -56],
  ['pp_flyman', 42, -44],
  ['pp_patron', 56, -6], ['pp_patron', 70, -4], ['pp_usher', 82, -6],
  ['pp_diva', 0, -58],
  ['pp_stagehand', -42, -30], ['pp_stagehand', -58, -4], ['pp_widowling', -64, -40], ['pp_widowling', -66, -24],
  ['pp_widowling', -86, -78], ['pp_widowling', -60, -80], ['pp_widowling', -90, -110], ['pp_widowling', -50, -112],
  ['pp_menagerie', -70, -100],
  ['pp_chemist', -30, -138], ['pp_chemist', 0, -138], ['pp_widowling', 16, -132],
  ['pp_chemist', 22, -156], ['pp_chemist', 58, -156], ['pp_widowling', 20, -186], ['pp_widowling', 60, -186],
  ['pp_impresario', 40, -176],
];
const BOSSES = ['pp_claque', 'pp_flyman', 'pp_diva', 'pp_menagerie', 'pp_impresario'];
D.PP_BOSSES = BOSSES;
const dng = { dng: true };
Object.assign(D.MOBS, {
  pp_usher: Object.assign({ n: 'Hourglass Usher', kind: 'human', lvl: [35, 36], model: 'human', col: 0x3a1010, hat: 0x1a0a0a, kerchief: 0xd0b040, look: 'cap', elite: true, speed: 1.0, atk: 2.6, social: 14, aggro: 13 }, dng),
  pp_patron: Object.assign({ n: 'Kiss-Drunk Patron', kind: 'human', lvl: [35, 35], model: 'human', col: 0x2a2a3a, hat: 0x141420, look: 'tophat', hunch: true, elite: true, speed: 0.95, atk: 2.4, social: 14, aggro: 12 }, dng),
  pp_stagehand: Object.assign({ n: 'Silk-Bound Stagehand', kind: 'undead', lvl: [36, 36], model: 'human', col: 0x4a4038, hat: 0x2a2018, hunch: true, elite: true, speed: 0.95, atk: 2.6, social: 14, aggro: 12 }, dng),
  pp_widowling: Object.assign({ n: 'Opera Widowling', kind: 'spider', lvl: [36, 37], model: 'spider', beast: 'spider', col: 0x140808, glow: 0xd01818, elite: true, speed: 1.1, atk: 2.4, social: 14, aggro: 12, school: 'shadow' }, dng),
  pp_chemist: Object.assign({ n: 'Venom Chemist', kind: 'human', lvl: [37, 37], model: 'human', col: 0xd8d0c0, hat: null, kerchief: 0xc02020, elite: true, ranged: 22, speed: 1.0, atk: 2.6, social: 14, aggro: 13, school: 'shadow' }, dng),
  pp_clapper: Object.assign({ n: 'Paid Claqueur', kind: 'human', lvl: [35, 35], model: 'human', col: 0x3a3028, hat: 0x2a2018, look: 'bowler', speed: 1.05, atk: 2.2, social: 0, aggro: 25, noloot: true }, dng),
  pp_sandbag: Object.assign({ n: 'Fly-Rope Puppet', kind: 'undead', lvl: [36, 36], model: 'human', col: 0x6a6050, hat: 0x3a3428, hunch: true, speed: 1.0, atk: 2.2, social: 0, aggro: 25, noloot: true }, dng),
  pp_chorus: Object.assign({ n: 'Chorus Shade', kind: 'undead', lvl: [36, 36], model: 'wraith', col: 0xe8d0e0, glow: 0xffa0d0, speed: 1.0, atk: 2.2, social: 0, aggro: 25, noloot: true, school: 'shadow' }, dng),
  pp_egg: Object.assign({ n: 'Menagerie Hatchling', kind: 'spider', lvl: [37, 37], model: 'spider', beast: 'spider', col: 0x3a0808, glow: 0xff3030, scale: 0.5, speed: 1.2, atk: 1.9, social: 0, aggro: 25, noloot: true }, dng),
  pp_golem: Object.assign({ n: 'Kiss Golem', kind: 'abomination', ctype: 'abomination', lvl: [37, 37], model: 'wraith', col: 0x8a1010, glow: 0xff4040, speed: 0.9, atk: 2.5, social: 0, aggro: 25, noloot: true }, dng),
  pp_claque: Object.assign({ n: 'Ignatius Rourke, the Claque Captain', kind: 'human', lvl: [36, 36], model: 'human', col: 0x2a1a14, hat: 0x0e0a08, kerchief: 0xd0b040, look: 'bowler', elite: true, boss: true, scale: 1.8, speed: 0.95, atk: 2.7, social: 0, aggro: 20, hpMul: 18 }, dng),
  pp_flyman: Object.assign({ n: 'Old Saul Drummond, the Flyman', kind: 'undead', lvl: [36, 36], model: 'human', col: 0x4a4038, hat: 0x2a2018, hunch: true, elite: true, boss: true, scale: 1.8, ranged: 22, speed: 0.9, atk: 2.7, social: 0, aggro: 20, hpMul: 18 }, dng),
  pp_diva: Object.assign({ n: 'Madame Lucinda Vervain, the Hourglass Soprano', kind: 'human', lvl: [37, 37], model: 'human', col: 0x7a1010, hat: null, kerchief: 0xd0b040, skirt: true, sex: 'f', elite: true, boss: true, scale: 1.7, ranged: 24, speed: 0.95, atk: 2.7, social: 0, aggro: 20, school: 'shadow', hpMul: 20 }, dng),
  pp_menagerie: Object.assign({ n: 'The Prop Master\'s Widow', kind: 'spider', lvl: [37, 37], model: 'spider', beast: 'spider', col: 0x1a0a0a, glow: 0xd02020, elite: true, boss: true, scale: 3.2, speed: 0.95, atk: 2.8, social: 0, aggro: 20, school: 'shadow', hpMul: 24 }, dng),
  pp_impresario: Object.assign({ n: 'Impresario Augustin Lacroix', kind: 'human', lvl: [38, 38], model: 'human', col: 0x0e0a0a, hat: 0x080606, kerchief: 0xc02020, look: 'tophat', elite: true, boss: true, scale: 1.9, ranged: 24, speed: 0.95, atk: 2.9, social: 0, aggro: 24, school: 'shadow', hpMul: 26 }, dng),
});
D.DUNGEONS[DG] = { n: 'Piper\'s Opera House', map: DG, zone: M, door: DOOR, start: W.PP_START, exit: W.PP_EXIT, exitName: 'Lobby Doors', exitTitle: 'Back out onto B Street',
  spawns: W.PP_SPAWNS, min: 33, lo: 35, hi: 38, last: 'pp_impresario', story: 'Black Noon Rising, chapter two',
  blurb: 'Piper\'s Opera House on B Street, Virginia City. Black Noon Rising, chapter two. Five bosses: the Claque Captain, the Flyman, the Hourglass Soprano, the Prop Master\'s Widow and Impresario Lacroix.' };
D.GEO[DG] = { lon: -119.65, lat: 39.31, n: 'Piper\'s Opera House', state: 'Nevada' };
const E = (n, s, cls, sfx) => ({ n, s, cls, q: 3, sfx });
Object.assign(D.NAMED, {
  pp_claque: { q: 3, ilb: 4, drops: 2, items: [
    E('Claque Captain\'s Knuckles', 'weapon', 'drifter', 'sidewinder'), E('Bravo-Shouter\'s Bowler', 'head', 'warden', 'bulwark'), E('Paid Applause Ledger', 'offhand', 'hexer', 'prophet'),
    E('Encore Gloves', 'hands', 'gunslinger', 'rattler'), E('Gallery Usher\'s Lamp', 'weapon', 'lamplighter', 'preacher'), E('Parquet Sabre', 'weapon', 'csoldier', 'gun')] },
  pp_flyman: { q: 3, ilb: 4, drops: 2, items: [
    E('Flyman\'s Rope Belt', 'waist', 'warden', 'buffalo'), E('Sandbag Maul', 'weapon', 'warden', 'buffalo'), E('Counterweight Charm', 'trinket', 'madsci', 'prophet'),
    E('Rigging Gloves', 'hands', 'drifter', 'hawk'), E('Fly Gallery Spyglass', 'trinket', 'gunslinger', 'rattler'), E('Batten-Wood Bracers', 'wrist', 'usoldier', 'bulwark')] },
  pp_diva: { q: 3, ilb: 5, drops: 2, items: [
    E('Soprano\'s Red Silk Gown', 'chest', 'hexer', 'raven'), E('Aria of the Hourglass', 'trinket', 'lamplighter', 'prophet'), E('Prima Donna\'s Derringer', 'weapon', 'gunslinger', 'rattler'),
    E('Opera Glove Bracers', 'wrist', 'madsci', 'prophet'), E('Diva\'s Hatpin', 'weapon', 'drifter', 'sidewinder'), E('Footlight Shoulders', 'shoulders', 'lamplighter', 'preacher')] },
  pp_menagerie: { q: 3, ilb: 5, drops: 2, items: [
    E('Menagerie-Keeper\'s Whip', 'weapon', 'drifter', 'hawk'), E('Trap Room Greaves', 'legs', 'warden', 'bulwark'), E('Widow-Eye Monocle', 'head', 'madsci', 'prophet'),
    E('Cellar Silk Mantle', 'back', 'hexer', 'whirlwind'), E('Prop Master\'s Peacemaker', 'weapon', 'gunslinger', 'rattler'), E('Trapdoor Spring Boots', 'feet', 'usoldier', 'hawk')] },
  pp_impresario: { q: 3, ilb: 6, drops: 2, items: [
    E('Impresario\'s Silver-Topped Cane', 'weapon', 'lamplighter', 'prophet'), E('Lacroix\'s Opera Cloak', 'back', 'hexer', 'prophet'), E('Kiss-Still Galvanic Rod', 'weapon', 'madsci', 'prophet'),
    E('Box Office Scattergun', 'weapon', 'warden', 'buffalo'), E('Curtain Call Revolver', 'weapon', 'gunslinger', 'rattler'), E('Stiletto of the Last Act', 'weapon', 'drifter', 'sidewinder'),
    E('Impresario\'s Frock Coat', 'chest', 'csoldier', 'bulwark'), E('Red-Velvet Pauldrons', 'shoulders', 'usoldier', 'bulwark')] },
});
// dungeon quests, from the stage manager on B Street
const atDoor = { x: DOOR.x + 3, z: DOOR.z + 6, map: M };
Object.assign(D.QUESTS, {
  pp_house: { n: 'The House Is Full', giver: 'cs_stage', lvl: 35, req: [], at: atDoor,
    text: 'Ignatius Rourke leads the claque: the men paid to clap and to hiss. Since the Impresario came, Rourke\'s claque decides who leaves the house and who stays. Take a posse in and stop the applause.',
    obj: [{ k: 'kill', mobs: ['pp_claque'], n: 1, d: 'Ignatius Rourke, the Claque Captain' }], xp: 30000, money: 8000, gq: 3, done: 'The house emptied for the first time in a month. Some of them even found their coats.' },
  pp_aria: { n: 'The Last Aria', giver: 'cs_stage', lvl: 36, req: [], at: atDoor,
    text: 'Lucinda Vervain was the finest voice I ever heard. The Impresario gave her the Kiss before every performance until there was nothing of her left but the voice. It brings men in from the street and they do not leave. Let her finish her aria.',
    obj: [{ k: 'kill', mobs: ['pp_diva'], n: 1, d: 'Madame Lucinda Vervain' }], xp: 30000, money: 8000, gq: 3, done: 'She sang the last note true. Then she was quiet. Thank you.' },
  pp_impresario: { n: 'Final Curtain', giver: 'cs_prof', lvl: 37, req: ['cs_bottles'], at: atDoor,
    text: 'Piper\'s Restorative is bottled in a laboratory under the Opera House by a man called Augustin Lacroix, who calls himself an impresario. He takes the herald\'s venom from the Sutro Tunnel and turns it into the Kiss for Blackwood. Bring down the final curtain on him.',
    obj: [{ k: 'kill', mobs: ['pp_impresario'], n: 1, d: 'Impresario Augustin Lacroix' }], xp: 40000, money: 12000, gear: 'hands', gq: 3,
    done: 'His cellar runs straight into the vaults of the Gilded Hourglass. Blackwood is behind that door, señor, and it will take more than a posse. Agent Hale of the Pinkertons is gathering a raid.' },
});
D.PP_QUESTS = ['pp_house', 'pp_aria', 'pp_impresario'];
D.QUEST_ORDER.push(...D.PP_QUESTS);
D.BLACK_NOON = Object.assign(D.BLACK_NOON || {}, { chapter: 2, chapters: Object.assign((D.BLACK_NOON && D.BLACK_NOON.chapters) || {}, { 2: { zone: M, dungeon: DG, raid: 'hourglass' } }) });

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
const venom = (w, e, v, dur, per) => { v.auras = v.auras.filter(a => a.id !== 'widowkiss'); v.auras.push({ id: 'widowkiss', name: 'Widow\'s Kiss', kind: 'dot', t: dur, dur, v: per + e.lvl, every: 2, next: 2, ab: 'widowkiss', src: e.id, school: 'shadow' }); };
const stun = (w, e, v, t, name, line) => { v.auras = v.auras.filter(a => a.id !== 'ppstun'); v.auras.push({ id: 'ppstun', name, kind: 'stun', t, dur: t, src: e.id }); if (v.cast) w.interruptCast(v); if (line) w.msg(v.id, line, 'err'); };
World.bossHooks.push(function (w, e, tgt, dt) {
  if (!e.def.boss || e.map !== DG) return false;
  const hpF = e.hp / e.mhp;
  if (e.ty === 'pp_claque') {
    // a standing ovation stuns everyone near him; the claque comes down the aisles twice
    if ((e.ovT = (e.ovT === undefined ? 8 : e.ovT) - dt) <= 0) { e.ovT = e.enrage ? 9 : 13; say(w, e, 'On your feet for the lady! ON YOUR FEET!'); msg(w, e, 'The claque roars. Get clear of Rourke!'); blast(w, e, e.x, e.z, 9, 2.2, 0.3, 'phys'); }
    if ((e.hissT = (e.hissT === undefined ? 5 : e.hissT) - dt) <= 0) { e.hissT = 8; const v = pickOne(w, e, 45, true); if (v) blast(w, e, v.x, v.z, 5, 1.8, 0.26, 'phys'); }
    for (const [k, atF] of [['cl1', 0.7], ['cl2', 0.35]]) if (!e[k] && hpF < atF) { e[k] = true; if (k === 'cl2') e.enrage = true; say(w, e, 'Boys! The house wants a show!'); adds(w, e, 'pp_clapper', 3, 9); }
  } else if (e.ty === 'pp_flyman') {
    // sandbags come down from the gallery on riders who aren't holding him; the fly ropes take one rider; the puppets drop in
    if ((e.bagT = (e.bagT === undefined ? 4 : e.bagT) - dt) <= 0) { e.bagT = e.enrage ? 4 : 6; const v = pickOne(w, e, 50, true); if (v) { msg(w, e, 'A sandbag swings down out of the dark!'); blast(w, e, v.x, v.z, 4.5, 1.6, 0.32, 'phys'); } }
    if ((e.ropeT = (e.ropeT === undefined ? 9 : e.ropeT) - dt) <= 0) { e.ropeT = 13; const v = pickOne(w, e, 45, true); if (v) stun(w, e, v, 3, 'Hung in the Fly Ropes', 'The Flyman\'s ropes snatch you up!'); }
    if (!e.puppets && hpF < 0.5) { e.puppets = true; e.enrage = true; say(w, e, 'Lower away!'); adds(w, e, 'pp_sandbag', 4, 9); }
  } else if (e.ty === 'pp_diva') {
    // a high note: a ring round every rider; the Kiss on everyone; the chorus comes on
    if ((e.noteT = (e.noteT === undefined ? 9 : e.noteT) - dt) <= 0) { e.noteT = e.enrage ? 9 : 12; say(w, e, 'Ahhhh-AHHHHHH!'); for (const v of C.partyIn(w, e, 50)) blast(w, e, v.x, v.z, 4.5, 2.4, 0.28); }
    if ((e.kissT = (e.kissT === undefined ? 5 : e.kissT) - dt) <= 0) { e.kissT = 14; for (const v of C.partyIn(w, e, 50)) venom(w, e, v, 8, 6); }
    if ((e.charmT = (e.charmT === undefined ? 12 : e.charmT) - dt) <= 0) { e.charmT = 16; const v = pickOne(w, e, 45, true); if (v) stun(w, e, v, 3, 'Enthralled', 'Madame Vervain\'s voice holds you still!'); }
    for (const [k, atF] of [['ch1', 0.66], ['ch2', 0.33]]) if (!e[k] && hpF < atF) { e[k] = true; if (k === 'ch2') e.enrage = true; msg(w, e, 'The chorus files on from the wings.'); adds(w, e, 'pp_chorus', 3, 9); }
  } else if (e.ty === 'pp_menagerie') {
    // the menagerie keeper's pet: silk binds, egg sacs burst, the trap doors drop
    if ((e.bindT = (e.bindT === undefined ? 7 : e.bindT) - dt) <= 0) { e.bindT = 11; const v = pickOne(w, e, 45, true); if (v) stun(w, e, v, 3, 'Bound in Silk', 'The Widow wraps you in silk!'); }
    if ((e.trapT = (e.trapT === undefined ? 10 : e.trapT) - dt) <= 0) { e.trapT = e.enrage ? 9 : 13; msg(w, e, 'The trap doors spring open under the riders!'); for (const v of C.partyIn(w, e, 50)) blast(w, e, v.x, v.z, 4, 2.2, 0.3, 'phys'); }
    for (const [k, atF] of [['h1', 0.66], ['h2', 0.33]]) if (!e[k] && hpF < atF) { e[k] = true; if (k === 'h2') e.enrage = true; msg(w, e, 'The cages burst. Hatchlings everywhere!'); adds(w, e, 'pp_egg', 4, 9); }
  } else if (e.ty === 'pp_impresario') {
    // the Kiss on everyone that grows; a bottle thrown; golems from his stills; at a third he drinks the Kiss himself
    if ((e.kissT = (e.kissT === undefined ? 5 : e.kissT) - dt) <= 0) { e.kissT = 12; say(w, e, 'One spoonful, my friends, and you will feel young again.'); for (const v of C.partyIn(w, e, 60)) venom(w, e, v, 10, 6 + (e.drank ? 5 : 0)); }
    if ((e.botT = (e.botT === undefined ? 8 : e.botT) - dt) <= 0) { e.botT = e.drank ? 6 : 9; const v = pickOne(w, e, 50, true); if (v) blast(w, e, v.x, v.z, 6, 2.0, 0.34); }
    for (const [k, atF] of [['g1', 0.75], ['g2', 0.5]]) if (!e[k] && hpF < atF) { e[k] = true; msg(w, e, 'The stills boil over, and the Kiss stands up.'); adds(w, e, 'pp_golem', 2, 8); }
    if (!e.drank && hpF < 0.33) { e.drank = true; e.enrage = true; say(w, e, 'Blackwood will not have it all! A toast, to the Widow!'); msg(w, e, 'The Impresario drinks the Kiss straight from the still and swells inside his coat.'); e.scale = (e.scale || 1) * 1.25; e.dmgMul = (e.dmgMul || 1) * 1.2; }
  }
  return false;
});
World.killHooks.push(function (w, m) {
  if (m.map !== DG) return;
  const clear = (ty) => { for (const e of w.ents.values()) if (e.inst === m.inst && e.kind === 'mob' && !e.dead && e.ty === ty) e.hp = 0; };
  const tell = (txt) => w.ev({ e: 'msg', txt, k: 'quest', map: m.map, inst: m.inst });
  if (m.ty === 'pp_claque') { tell('Rourke falls in the aisle. Nobody claps.'); clear('pp_clapper'); }
  if (m.ty === 'pp_flyman') { tell('Old Saul lets go of the last rope, and the curtain comes down slow and straight.'); clear('pp_sandbag'); }
  if (m.ty === 'pp_diva') { tell('Madame Vervain holds the last note until it is true, and then she is quiet.'); clear('pp_chorus'); }
  if (m.ty === 'pp_menagerie') { tell('The Prop Master\'s Widow curls up among the broken cages.'); clear('pp_egg'); }
  if (m.ty === 'pp_impresario') { tell('Lacroix falls among his stills. Behind them a cellar door stands open, with a gilt hourglass painted on it. Beyond is the Gilded Hourglass.'); clear('pp_golem'); }
});

// ================= deeds =================
if (D.EXPLORE) D.EXPLORE.push(['Piper\'s Opera House', 0, 0, 0, DG]);
if (D.ACH_BY) {
  const add = (a) => { if (D.ACH_BY[a[0]]) return; const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qcomstock', 1, 'The Big Bonanza', 'Complete every quest on the Comstock.', 25, 1, ch => D.CS_QUESTS.every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_comstock', 2, 'Up the Mountain and Down the Canyon', 'Visit every corner of the Comstock: Virginia City, Gold Hill, Six Mile Canyon, Dayton and the rest.', 15, 12,
    ch => D.EXPLORE.filter(X => X[4] === M && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['wb_cs_zephyr', 3, 'Calm After the Storm', 'Help defeat the Washoe Zephyr, the world boss of the Comstock.', 25, 1, 'wboss:cs_zephyr']);
  add(['rares_comstock', 3, 'Comstock Tall Tales', 'Defeat the three rare creatures of the Comstock: the Washoe Canary, the Fire Bell Phantom and Old Davidson.', 15, 3,
    ch => ['cs_canary', 'cs_firebell', 'cs_bighorn'].filter(k => ch.ach && ch.ach.c && ch.ach.c['kill:' + k]).length]);
  for (const [id, n, t] of [['pp_claque', 'No Applause', 'Ignatius Rourke'], ['pp_flyman', 'Strike the Set', 'Old Saul Drummond'], ['pp_diva', 'The Last Note', 'Madame Lucinda Vervain'], ['pp_menagerie', 'Animal Act', 'the Prop Master\'s Widow'], ['pp_impresario', 'Final Curtain', 'Impresario Augustin Lacroix']])
    add([id, 4, n, 'Kill ' + t + ' in Piper\'s Opera House.', id === 'pp_impresario' ? 25 : 15, 1, 'kill:' + id]);
  add(['pp_clear', 4, 'Black Noon Rising: Chapter Two', 'Kill all five bosses of Piper\'s Opera House.', 30, 5, ch => BOSSES.filter(b => ch.ach && ch.ach.c && ch.ach.c['kill:' + b]).length]);
}

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
