// TOMBSTONE: AMERICANA - 0.67: Black Noon Rising, chapter one. Tombstone and the San Pedro Valley, Arizona Territory
// (levels 20 to 30), for riders of every Personage, by spur line from every capital.
// On Goose Flats: Allen Street with its saloons, the Bird Cage Theatre and Schieffelin Hall, the Epitaph, the
// courthouse and the O.K. Corral, Boothill on the hill road; the silver mines on the hills south of town, where the
// Toughnut broke into the Red Widow's webs on the day the sun went black at noon. West, the San Pedro River in its
// cottonwoods: Charleston and its stamp mills, Contention City (contested ground). North-east, the Dragoon foothills,
// where the Cowboys run stolen cattle and something worse in their whiskey barrels. South-east, the Black Sink, where the
// darkness came down. Below the Toughnut lies the Toughnut Deep, the chapter's story dungeon (levels 27 to 30, posses of 4
// to 6): five bosses, ending with Sister Hourglass, the Red Widow's herald.
// The story: the Red Widow poisoned the great feathered serpent, Quetzalcoatl, and the morning star's light failed at
// noon. Profesor Tomás Arriaga of the National Museum of Mexico reads what happened; the trail of the venom leads north to
// the Comstock (chapter two).
(function (root) {
'use strict';
const isNode = typeof require === 'function' && typeof module !== 'undefined';
const S = isNode ? require('./sim.js') : root.WWS;
const C = isNode ? require('./content.js') : root.WWC;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const M = 'tombstone', DG = 'toughnut';

// ================= the ground =================
const riverX = (z) => -236 + 12 * Math.sin(z / 70) + 4 * Math.sin(z / 23);   // the San Pedro, flowing north
const WY = 0.9;
const TOWN = { x0: -96, x1: 86, z0: -56, z1: 26 };
const MINES = [[30, 96], [-40, 84], [96, 92]];        // the Toughnut, the Lucky Cuss and the Contention hoists
const DOOR = { x: 30, z: 110 };                        // the Toughnut's lower adit, the way into the Deep
const BOOT = [-104, -86];                              // Boothill
const CHARLESTON = [-196, 130];
const CONTENTION = [-200, -150, 26];                   // contested ground
const HIDEOUT = [214, -156];                           // the Cowboys' camp in the Dragoon foothills
const SINK = [176, 176, 38];                           // the Black Sink
const CAMP = [150, 128];                               // Profesor Arriaga's camp at the Sink's rim
W.TB_RIVER = riverX; W.TB_WATER = WY; W.TB_TOWN = TOWN; W.TB_MINES = MINES; W.TB_DOOR = DOOR; W.TB_BOOT = BOOT; W.TB_CHARLESTON = CHARLESTON;
W.TB_CONTENTION = CONTENTION; W.TB_HIDEOUT = HIDEOUT; W.TB_SINK = SINK; W.TB_CAMP = CAMP;
W.TB_DRAGOONK = (x, z) => ss(120, 220, x - z * 0.35) * ss(-40, -140, z);
W.TB_MULEK = (x, z) => ss(150, 250, z) * ss(-40, 60, x);
W.TB_SINKK = (x, z) => ss(SINK[2], SINK[2] - 14, Math.hypot(x - SINK[0], z - SINK[1]) + noise(x / 14, z / 14) * 5);
W.TB_RIVERD = (x, z) => Math.abs(x - riverX(z));
const HUBS = [[[TOWN.x0, TOWN.x1, TOWN.z0, TOWN.z1], 6.0], [[CHARLESTON[0] - 26, CHARLESTON[0] + 26, CHARLESTON[1] - 20, CHARLESTON[1] + 20], 3.0], [[CONTENTION[0] - 22, CONTENTION[0] + 22, CONTENTION[1] - 18, CONTENTION[1] + 18], 3.0],
  [[HIDEOUT[0] - 18, HIDEOUT[0] + 18, HIDEOUT[1] - 14, HIDEOUT[1] + 14], 9.0], [[CAMP[0] - 10, CAMP[0] + 10, CAMP[1] - 8, CAMP[1] + 8], 6.4], [[BOOT[0] - 14, BOOT[0] + 14, BOOT[1] - 12, BOOT[1] + 12], 7.2]];
W.tombstoneHeight = function (x, z) {
  // Goose Flats: a high mesa of grass and creosote, sloping west to the river
  let h = 5 + 0.8 * noise(x / 40, z / 40) + 0.3 * noise(x / 11 + 2, z / 11);
  h -= 3.6 * ss(-120, -200, x);
  // the silver hills south of town
  h += 7 * ss(50, 100, z) * ss(170, 120, z) * ss(-110, -60, x) * ss(150, 110, x) * (0.7 + 0.3 * noise(x / 30, z / 30));
  // the Dragoon Mountains, granite, to the north-east; the Mule Mountains to the south-east
  h += W.TB_DRAGOONK(x, z) * (14 + 10 * noise(x / 45, z / 45) + 5 * noise(x / 17 + 3, z / 17));
  h += W.TB_MULEK(x, z) * (10 + 8 * noise(x / 50 + 9, z / 50));
  // flats for the towns and camps
  for (const [B, hy] of HUBS) { const dx = Math.max(B[0] - x, 0, x - B[1]), dz = Math.max(B[2] - z, 0, z - B[3]); h += (hy - h) * ss(16, 0, Math.hypot(dx, dz)); }
  // the river bottom: cottonwood flats, then the shallow San Pedro itself
  const rd = W.TB_RIVERD(x, z);
  h += (1.8 - h) * ss(34, 16, rd);
  h += (0.55 + 0.1 * noise(x / 7, z / 7) - h) * ss(8, 5, rd);
  // the mine dumps and their benches
  for (const [mx, mz] of MINES) h += (8.4 - h) * ss(14, 8, Math.hypot(x - mx, z - mz));
  h += (8.4 - h) * ss(9, 5, Math.hypot(x - DOOR.x, z - DOOR.z + 4));
  // the Black Sink: black ground, fallen in, with a glassy floor
  const sk = W.TB_SINKK(x, z); h += (1.2 + 0.4 * noise(x / 9, z / 9) - h) * sk;
  return h;
};
W.NOSWIM[M] = -1.0;
(W.CONTESTED = W.CONTESTED || {})[M] = [{ n: 'Contention City', x: CONTENTION[0], z: CONTENTION[1], r: CONTENTION[2] }];

// ================= the towns =================
const TOWNB = [
  // Allen Street, north side
  [-62, -14, 18, 12, 7, 'saloon', 'Oriental Saloon', 's'],
  [-38, -14, 16, 12, 7, 'saloon', 'Crystal Palace', 's'],
  [-12, -14, 20, 12, 9, 'hotel', 'Grand Hotel', 's'],
  [14, -14, 14, 12, 6, 'office', 'Tombstone Epitaph', 's'],
  [38, -14, 16, 12, 7, 'bank', 'Wells, Fargo & Co.', 's'],
  [62, -14, 14, 12, 6, 'store', 'Spangenberg\'s Gun Shop', 's'],
  // Allen Street, south side
  [-62, 14, 18, 12, 7, 'adobe', 'Bird Cage Theatre', 'n'],
  [-38, 14, 16, 12, 7, 'saloon', 'Alhambra Saloon', 'n'],
  [-12, 14, 22, 12, 8, 'adobe', 'Schieffelin Hall', 'n'],
  [14, 14, 14, 12, 6, 'store', 'Tombstone Mercantile', 'n'],
  [38, 14, 16, 12, 6, 'adobe', 'Can Can Restaurant', 'n'],
  [62, 14, 14, 12, 6, 'adobe', 'Assay Office', 'n'],
  // Fremont Street
  [-80, -44, 18, 12, 6, 'station', 'Tombstone Spur Depot', 's'],
  [-52, -44, 18, 12, 5, 'stable', 'O.K. Corral', 's'],
  [-22, -44, 22, 14, 10, 'brick', 'Cochise County Courthouse', 's'],
  [8, -44, 14, 12, 6, 'adobe', 'Smithy', 's'],
  [34, -44, 16, 12, 9, 'church', 'St. Paul\'s Church', 's'],
  [62, -44, 14, 12, 6, 'adobe', 'Fly\'s Photograph Gallery', 's'],
];
const VALLEY = [
  [CHARLESTON[0] - 12, CHARLESTON[1] - 12, 22, 14, 8, 'warehouse', 'Charleston Stamp Mill', 's'],
  [CHARLESTON[0] + 14, CHARLESTON[1] - 12, 14, 12, 6, 'saloon', 'Charleston Saloon', 's'],
  [CHARLESTON[0] - 10, CHARLESTON[1] + 12, 14, 10, 5, 'adobe', 'Mill Office', 'n'],
  [CHARLESTON[0] + 14, CHARLESTON[1] + 12, 14, 10, 5, 'store', 'Charleston Store', 'n'],
  [CONTENTION[0] - 8, CONTENTION[1] - 8, 20, 14, 8, 'warehouse', 'Contention Mill', 's'],
  [CONTENTION[0] + 14, CONTENTION[1] + 8, 12, 10, 5, 'adobe', 'Contention Hotel', 'n'],
  [HIDEOUT[0] - 8, HIDEOUT[1], 12, 10, 5, 'adobe', 'Line Shack', 'e'],
  [HIDEOUT[0] + 10, HIDEOUT[1] - 4, 14, 10, 5, 'stable', 'Rustlers\' Corral', 'w'],
];
W.TB_BUILDINGS = TOWNB.concat(VALLEY);
const STREETS = [{ x0: -84, x1: 76, z0: -4, z1: 4 }, { x0: -92, x1: 76, z0: -34, z1: -28 }, { x0: -4, x1: 4, z0: -34, z1: 4 }];
// the granite boulders of the Dragoons and the headframes of the mines stand in the way
const ROCKS = [[180, -210, 8, 7, 7], [196, -230, 10, 8, 9], [236, -200, 9, 9, 8], [250, -250, 12, 10, 10], [168, -250, 8, 8, 6], [262, -170, 7, 7, 6]];
W.TB_ROCKS = ROCKS;
const OBST = ROCKS.map(k => ({ x0: k[0] - k[2] / 2, x1: k[0] + k[2] / 2, z0: k[1] - k[3] / 2, z1: k[1] + k[3] / 2 }))
  .concat(MINES.map(([x, z]) => ({ x0: x - 3, x1: x + 3, z0: z - 3, z1: z + 3 })));

// ================= people =================
const front = (z, face) => z + (face === 's' ? 8.5 : -8.5);
const NPCS = [
  { id: 'tb_station', sex: 'f', n: 'Station Agent Nell Brannigan', t: 'Tombstone Spur', x: -80, z: front(-44, 's'), ry: 0, col: 0x2d3e5a, hat: 0x1a2436, look: 'cap', quest: true, lvl: 45,
    hello: 'Every capital runs a car out here now, since the sun went out. Half the folks who get off want silver and half want answers. The other half want a drink.' },
  { id: 'tb_editor', n: 'Editor Horace Whitlock', t: 'Tombstone Epitaph', x: 14, z: front(-14, 's'), ry: 0, col: 0x2a2a2a, hat: 0x141414, look: 'bowler', quest: true, lvl: 45,
    hello: 'Every tombstone needs its epitaph, and this town needs its newspaper. I printed the headline myself: SUN GOES BLACK AT NOON. Nobody believed it who was not here.' },
  { id: 'tb_marshal', n: 'Marshal Gideon Teague', t: 'City Marshal', x: -22, z: front(-44, 's'), ry: 0, col: 0x2a2a30, hat: 0x141418, look: 'star', quest: true, lvl: 45,
    hello: 'The ordinance says no guns north of Allen Street. The Cowboys say otherwise. Something out in the Dragoons says otherwise louder.' },
  { id: 'tb_store', sex: 'f', n: 'Mrs. Abigail Sorrell', t: 'Tombstone Mercantile', x: 14, z: front(14, 'n'), ry: Math.PI, col: 0x4a3a4a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 45,
    hello: 'Flour, coffee, cartridges and lamp oil, and every one of them costs twice what it does in Tucson. Blame the freighters, not me.' },
  { id: 'tb_inn', n: 'Mr. Elias Fairweather', t: 'Grand Hotel', x: -12, z: front(-14, 's'), ry: 0, col: 0x3a2a2a, hat: null, vendor: true, lvl: 45,
    hello: 'Brussels carpet, gas lamps and a cook from New Orleans. We are not a mining camp anymore, whatever the Cowboys think.' },
  { id: 'tb_prof', n: 'Profesor Tomás Arriaga', t: 'Museo Nacional, Mexico', x: -12, z: front(14, 'n'), ry: Math.PI, col: 0x2a2a3a, hat: 0x1a1a24, look: 'tophat', quest: true, lvl: 45,
    hello: 'The Museo Nacional sent me north the morning after the sun went out. My people have known the feathered serpent a long time, señor. He is the morning star. He does not go dark on his own.' },
  { id: 'tb_sexton', n: 'Sexton Amos Pike', t: 'Boothill', x: BOOT[0] + 4, z: BOOT[1] + 10, ry: Math.PI, col: 0x2a2420, hat: 0x141210, quest: true, lvl: 45,
    hello: 'Murdered. Hanged by mistake. Shot in a card game. I have buried every kind there is up here. I never had to bury one twice before this month.' },
  { id: 'tb_super', sex: 'f', n: 'Superintendent Lydia Haskell', t: 'Toughnut Mine', x: MINES[0][0] - 12, z: MINES[0][1] - 14, ry: 0, col: 0x3a3a3a, hat: 0x2a2a2a, look: 'bowler', quest: true, lvl: 45,
    hello: 'At noon that day the four-hundred-foot level broke into a cave nobody knew was there. The men came up white. The ones who came up.' },
  { id: 'tb_smith', n: 'Rufus Calderón', t: 'Smithy', x: 8, z: front(-44, 's'), ry: 0, col: 0x3a2a22, hat: null, vendor: true, lvl: 45, hello: 'Shoes for horses, irons for the mines, and I fix whatever the Cowboys shoot holes in.' },
  { id: 'tb_post', sex: 'f', n: 'Miss Henrietta Bell', t: 'Wells, Fargo & Co.', x: 38, z: front(-14, 's'), ry: 0, col: 0x4a3a4a, hat: null, look: 'bonnet', lvl: 45, talk: 'Bullion out on the Benson stage, letters in. The stage has not been robbed this week. That is news.' },
  { id: 'tb_millboss', n: 'Mill Boss Conrad Voss', t: 'Charleston Stamp Mill', x: CHARLESTON[0] - 12, z: CHARLESTON[1] - 3.5, ry: 0, col: 0x4a3a2a, hat: 0x2a2018, look: 'bowler', quest: true, lvl: 45,
    hello: 'Forty stamps, day and night, crushing Tombstone ore down to silver. Lately the night shift will not stay. Something walks the mill floor and it is not a man.' },
  { id: 'tb_csmith', n: 'Pedro Ybarra', t: 'Charleston Store', x: CHARLESTON[0] + 14, z: CHARLESTON[1] + 3.5, ry: Math.PI, col: 0x3a2a22, hat: 0x6a5a40, look: 'straw', vendor: true, lvl: 45,
    hello: 'Charleston is the roughest town on the river, and I sell to all of it. I mend gear too. No questions.' },
  { id: 'tb_ranger', sex: 'f', n: 'Deputy Sheriff Ana Villaseñor', t: 'Cochise County', x: CHARLESTON[0] + 14, z: CHARLESTON[1] - 3.5, ry: 0, col: 0x3a3a2a, hat: 0x2a2018, look: 'star', quest: true, lvl: 45,
    hello: 'The sheriff stays in Tombstone and counts the taxes. I ride the county. The Cowboys have something new to sell, and they are not selling it here.' },
  { id: 'tb_contkeep', sex: 'f', n: 'Mrs. Winifred Oakes', t: 'Contention Hotel', x: CONTENTION[0] + 14, z: CONTENTION[1] + 0.5, ry: 0, col: 0x4a3a3a, hat: null, look: 'bonnet', quest: true, lvl: 45,
    hello: 'Blue patrols in the morning, gray ones in the afternoon, and I serve them both supper as long as they leave the shooting outside. Mostly they do.' },
  { id: 'tb_campcook', sex: 'f', n: 'Doña Celestina Ruiz', t: 'Arriaga\'s Camp', x: CAMP[0] + 3, z: CAMP[1] + 3, ry: Math.PI, col: 0x5a3a3a, hat: null, look: 'bonnet', quest: true, lvl: 45,
    hello: 'I cook for the profesor and I keep the fire lit all night. You do not let a fire go out here. Not since the noon went black.' },
];
const TRAINERS = [{ id: 'tb_mentor', sex: 'f', n: 'Captain Josephine Ambrose', t: 'Mentor of Every Calling', x: -38, z: front(-14, 's'), ry: 0, col: 0x3a2a2a, hat: 0x1a1414, lvl: 45,
  hello: 'I scouted for the army out of Fort Huachuca until the army ran out of things it understood. I can teach any Calling. Out here you will need all of it.' }];

// ================= creatures =================
const MOBS = {
  tb_coyote: { n: 'Goose Flats Coyote', kind: 'beast', lvl: [20, 21], model: 'coyote', col: 0x9a8058, speed: 1.15, atk: 2.4, social: 10, aggro: 12 },
  tb_widowling: { n: 'Widowling', kind: 'spider', lvl: [21, 22], model: 'spider', beast: 'spider', col: 0x140c0c, glow: 0xc01818, scale: 0.9, speed: 1.1, atk: 2.4, social: 12, aggro: 12, school: 'shadow' },
  tb_rustler: { n: 'Cowboy Rustler', kind: 'human', lvl: [21, 22], model: 'human', col: 0x5a4a38, hat: 0x3a2a1a, kerchief: 0x8a2a1a, ranged: 22, speed: 1.0, atk: 2.4, social: 14, aggro: 13 },
  tb_risen: { n: 'Boothill Risen', kind: 'undead', lvl: [22, 23], model: 'human', col: 0x5a5448, hat: 0x2a2620, kerchief: 0x3a3428, hunch: true, speed: 0.95, atk: 2.5, social: 12, aggro: 12 },
  tb_rattler: { n: 'San Pedro Diamondback', kind: 'beast', lvl: [23, 24], model: 'wolf', beast: 'rattlesnake', col: 0x8a7a58, speed: 1.0, atk: 2.5, social: 6, aggro: 10 },
  tb_millhaint: { n: 'Stamp Mill Haint', kind: 'undead', lvl: [24, 25], model: 'wraith', col: 0xb0b0b8, glow: 0xd0e0ff, ranged: 20, speed: 1.0, atk: 2.5, social: 10, aggro: 12, school: 'shadow' },
  tb_cowboy: { n: 'Cowboy Gunman', kind: 'human', lvl: [25, 26], model: 'human', col: 0x4a3a2a, hat: 0x1a1410, kerchief: 0xa02020, elite: true, ranged: 24, speed: 1.0, atk: 2.6, social: 16, aggro: 14 },
  tb_scorpion: { n: 'Hourglass Scorpion', kind: 'beast', lvl: [26, 27], model: 'wolf', beast: 'scorpion', col: 0x1a1010, glow: 0xc02020, speed: 1.05, atk: 2.6, social: 10, aggro: 12 },
  tb_kellum: { n: 'Ash Kellum, the Cowboy King', kind: 'human', lvl: [27, 27], model: 'human', col: 0x2a1a14, hat: 0x0e0a08, kerchief: 0xc02020, elite: true, scale: 1.35, ranged: 26, speed: 1.0, atk: 2.7, social: 18, aggro: 18, named: true },
  tb_noonshade: { n: 'Noon Shade', kind: 'undead', lvl: [28, 29], model: 'wraith', col: 0x0a0808, glow: 0xff3020, ranged: 22, speed: 1.05, atk: 2.6, social: 10, aggro: 13, school: 'shadow' },
  tb_eclipse: { n: 'The Noon Eclipse', kind: 'undead', lvl: [30, 30], model: 'wraith', col: 0x050404, glow: 0xff2010, elite: true, boss: true, wboss: true, scale: 5.0, ranged: 28, hpMul: 40, speed: 0.9, atk: 2.8, social: 0, aggro: 22, school: 'shadow',
    rise: 'At noon the sky over the Black Sink goes black as ink, and a shape the size of a mesa stands up in the dark. The Noon Eclipse has risen.' },
  // rare creatures
  tb_tarantula: { n: 'Tarantula Jack', kind: 'spider', lvl: [24, 24], model: 'spider', beast: 'spider', col: 0x4a3018, scale: 2.0, speed: 1.1, atk: 2.6, social: 4, aggro: 12, named: true, rare: true },
  tb_birdcage: { n: 'The Bird Cage Phantom', kind: 'undead', lvl: [26, 26], model: 'wraith', col: 0xe8d0e0, glow: 0xffa0d0, scale: 1.5, ranged: 22, speed: 1.1, atk: 2.6, social: 4, aggro: 12, named: true, rare: true, school: 'shadow' },
  tb_luckycuss: { n: 'The Lucky Cuss', kind: 'undead', lvl: [29, 29], model: 'human', col: 0x6a5a40, hat: 0x3a3020, kerchief: 0xd0b040, hunch: true, glow: 0xd0b040, scale: 1.5, speed: 1.0, atk: 2.7, social: 4, aggro: 12, named: true, rare: true },
  // underfoot
  tb_toad: { n: 'Horned Toad', kind: 'critter', lvl: [1, 1], model: 'wolf', beast: 'hornedtoad', col: 0x9a8060, scale: 0.4, speed: 0.9, atk: 0.5, social: 0, aggro: 0, critter: true, noloot: true },
};
const N = (n, s, cls, sfx, q) => ({ n, s, cls, q: q || 2, sfx });
const NAMED = {
  tb_kellum: { q: 3, ilb: 3, drops: 2, items: [
    N('The Cowboy King\'s Ivory Colt', 'weapon', 'gunslinger', 'rattler', 3), N('Kellum\'s Red Sash', 'waist', 'drifter', 'hawk', 3), N('Running Iron', 'weapon', 'warden', 'buffalo', 3),
    N('Stolen Brand Book', 'trinket', 'hexer', 'prophet', 3), N('Rustler\'s Lantern', 'weapon', 'lamplighter', 'preacher', 3), N('Galeyville Spurs', 'feet', 'csoldier', 'gun', 3)] },
  tb_eclipse: { q: 3, ilb: 5, drops: 2, items: [
    N('Shard of the Black Noon', 'trinket', 'hexer', 'prophet', 3), N('Eclipse Maul', 'weapon', 'warden', 'buffalo', 3), N('Lantern of the Failing Star', 'weapon', 'lamplighter', 'prophet', 3),
    N('Midday Dark Knives', 'weapon', 'drifter', 'sidewinder', 3), N('Noonday Peacemaker', 'weapon', 'gunslinger', 'rattler', 3), N('Mantle of the Shadowed Sun', 'shoulders', 'madsci', 'prophet', 3),
    N('Black Sink Gorget', 'neck', 'warden', 'bulwark', 3), N('Duster of the Long Shadow', 'back', 'usoldier', 'hawk', 3)] },
  tb_tarantula: { q: 2, ilb: 2, drops: 1, items: [N('Tarantula-Silk Gloves', 'hands', 'hexer', 'whirlwind'), N('Jack\'s Fang', 'trinket', 'drifter', 'hawk')] },
  tb_birdcage: { q: 2, ilb: 2, drops: 1, items: [N('Faro Dealer\'s Visor', 'head', 'gunslinger', 'rattler'), N('Bird Cage Garter', 'wrist', 'lamplighter', 'preacher')] },
  tb_luckycuss: { q: 2, ilb: 3, drops: 1, items: [N('Lucky Cuss Pick', 'weapon', 'warden', 'buffalo'), N('Prospector\'s Ore Sack', 'back', 'madsci', 'prophet')] },
};

// ================= quests =================
const at = (x, z) => ({ x, z, map: M });
const QUESTS = {};
D.TB_CALLS = [];
// the six Personage capitals, as Mammoth Cave has them (this file loads with the zones, before the side capitals exist)
const CAPS = () => ['phoenix', 'nyc', 'nola', 'chicago', 'minneapolis', 'savannah'].map(c => [c, [].concat(W.RAIL_STATIONS[c] || [])[0]]).filter(c => c[1]);
for (const [cap, st] of CAPS()) {
  const id = 'tb_call_' + cap; D.TB_CALLS.push(id);
  QUESTS[id] = { n: 'Black Noon', giver: st, lvl: 20, req: [], at: at(14, -6), fin: true, call: true,
    text: 'On the fourth of last month, at noon, the sun went black over Arizona Territory for the space of an hour. Every paper in the country laughed at the Tombstone Epitaph for printing it. Then the Brood-Mother came out of the Reach. The spur line to Tombstone is open to riders of your seasoning. The Epitaph\'s editor is asking for anyone who will go and find out why.',
    obj: [{ k: 'talk', npc: 'tb_editor', n: 1, d: 'Speak with Editor Whitlock at the Tombstone Epitaph' }], xp: 6000, money: 1500, done: '' };
}
Object.assign(QUESTS, {
  tb_coyotes: { n: 'Goose Flats Coyotes', giver: 'tb_store', lvl: 20, req: [], at: at(-60, -120),
    text: 'The coyotes have gone bold since the dark noon. They came right down Fremont Street last night and took Mrs. Lacey\'s laying hens off the porch. They den on the flats north of town. Thin them out, ten of them, and you can have the pick of my cartridges.',
    obj: [{ k: 'kill', mobs: ['tb_coyote'], n: 10, d: 'Goose Flats Coyotes' }], xp: 9000, money: 1800, gear: 'wrist', done: 'Ten! The hens thank you. So do I.' },
  tb_headline: { n: 'Sun Goes Black at Noon', giver: 'tb_editor', lvl: 20, req: [], at: at(-12, 6),
    text: 'I have been laughed at by the Tucson Star and the San Francisco Chronicle both. But a learned man came up from Mexico City the morning after it happened, and he did not laugh. Profesor Arriaga, at Schieffelin Hall. Go and hear him out, and come back and tell me what he says so I can print it.',
    obj: [{ k: 'talk', npc: 'tb_prof', n: 1, d: 'Hear out Profesor Arriaga at Schieffelin Hall' }], xp: 6000, money: 1200, done: '' },
  tb_star: { n: 'The Morning Star', giver: 'tb_prof', lvl: 21, req: ['tb_headline'], at: at(MINES[0][0], MINES[0][1] - 6),
    text: 'The feathered serpent, Quetzalcoatl, is the morning star. When the star went dark at noon, the old priests would have said the serpent was wounded. I think something has poisoned him. The Toughnut mine broke into a cave that same noon. Bring me the silk off whatever is crawling out of it. Six pieces.',
    obj: [{ k: 'drop', mobs: ['tb_widowling'], ch: 0.6, item: 'Red Widow Silk', n: 6, d: 'Red Widow Silk' }], xp: 10000, money: 2000, done: 'Red, every thread, and it smells of almonds and copper. Venom, señor. This is the silk of a widow, and a widow larger than anything in the codices.' },
  tb_widowlings: { n: 'Out of the Four Hundred', giver: 'tb_super', lvl: 21, req: [], at: at(MINES[0][0] + 6, MINES[0][1] - 10),
    text: 'They come up the shaft at night, little red-backed widows the size of dogs, and they have killed two of my hoistmen. Until something is done the Toughnut does not work, and if the Toughnut does not work, Tombstone does not eat. Kill ten of the things around the hoist.',
    obj: [{ k: 'kill', mobs: ['tb_widowling'], n: 10, d: 'Widowlings' }], xp: 10000, money: 2000, gear: 'hands', done: 'Ten. The hoistmen will go back on in the morning, with shotguns.' },
  tb_rustlers: { n: 'No Guns North of Allen Street', giver: 'tb_marshal', lvl: 21, req: [], at: at(120, -120),
    text: 'The Cowboys used to steal cattle in Mexico and sell them here. Since the dark noon they have gone bolder, riding into the foothills north-east of town armed to the teeth. Their outriders camp on the flats toward the Dragoons. Kill eight of them. If anyone asks, they were carrying guns north of Allen Street.',
    obj: [{ k: 'kill', mobs: ['tb_rustler'], n: 8, d: 'Cowboy Rustlers' }], xp: 10000, money: 2200, gear: 'legs', done: 'Eight. That will give the rest of them something to think about.' },
  tb_irons: { n: 'Running Irons', giver: 'tb_marshal', lvl: 22, req: [], at: at(120, -120),
    text: 'A running iron is a bent rod a rustler heats to change a brand. Carrying one in this county is a crime by itself. The rustlers leave theirs cooling by their fires. Bring me six, and I can hang the brands on the right men in court.',
    obj: [{ k: 'pick', item: 'tb_runningiron', n: 6, d: 'Running Irons' }], xp: 9000, money: 2000, done: 'Six irons and six brands changed with them. The judge will like these.' },
  tb_boothill: { n: 'Boothill Doesn\'t Stay Put', giver: 'tb_sexton', lvl: 22, req: [], at: at(BOOT[0] - 10, BOOT[1] - 20),
    text: 'Since that noon the graves open after dark and the dead walk the hill road. George Johnson, hanged by mistake. Les Moore, four slugs from a forty-four. They walk with a red thread round their necks, like a leash. Put eight of them back down, and I will fill the graves in again.',
    obj: [{ k: 'kill', mobs: ['tb_risen'], n: 8, d: 'Boothill Risen' }], xp: 11000, money: 2200, gear: 'feet', done: 'Eight. And every one of them had that red thread. Somebody is holding the other end.' },
  tb_threads: { n: 'The Red Thread', giver: 'tb_sexton', lvl: 23, req: ['tb_boothill'], at: at(BOOT[0] - 10, BOOT[1] - 20),
    text: 'The thread round their necks does not burn and it does not cut. The profesor in town will want to see it. Take six of them off the Risen and bring them here, and I will walk them down to him myself. Do not wind them round your hand.',
    obj: [{ k: 'drop', mobs: ['tb_risen'], ch: 0.6, item: 'Red Thread', n: 6, d: 'Red Threads' }], xp: 10000, money: 2000, done: 'Six. I will take them to the profesor at sundown. I would rather not carry them after dark.' },
  tb_charleston: { n: 'Down to the River', giver: 'tb_prof', lvl: 23, req: [], at: at(CHARLESTON[0] - 12, CHARLESTON[1] - 3.5), fin: true,
    text: 'The red threads are widow silk, spun fine and tied with intent. Someone has made a bargain with the widow and pays her in the dead. The silver goes down to the mills on the San Pedro to be crushed, and the Charleston mill boss says his night shift has seen things. Ride west to Charleston and speak with him.',
    obj: [{ k: 'talk', npc: 'tb_millboss', n: 1, d: 'Speak with Mill Boss Voss in Charleston' }], xp: 7000, money: 1500, done: '' },
  tb_millhaints: { n: 'The Night Shift', giver: 'tb_millboss', lvl: 24, req: [], at: at(CHARLESTON[0] - 30, CHARLESTON[1] - 30),
    text: 'Men died on the mill floor before I came, caught in the stamps and the belts. They are back, working the night shift, and they do not like the living on their floor. They walk the river bottom by the mill. Put eight of them to rest.',
    obj: [{ k: 'kill', mobs: ['tb_millhaint'], n: 8, d: 'Stamp Mill Haints' }], xp: 12000, money: 2400, gear: 'shoulders', done: 'Eight. The day shift says the stamps sound right again.' },
  tb_quicksilver: { n: 'Quicksilver', giver: 'tb_millboss', lvl: 24, req: [], at: at(CHARLESTON[0] - 20, CHARLESTON[1] + 30),
    text: 'We catch the silver on copper plates painted with quicksilver. Somebody has been stealing my flasks of it, and the haints, or whoever drives them, left them along the river below the mill. Bring back eight flasks. Do not open them. Do not breathe near them.',
    obj: [{ k: 'pick', item: 'tb_flask', n: 8, d: 'Flasks of Quicksilver' }], xp: 11000, money: 2400, done: 'Eight. Somebody was going to use these for something other than silver.' },
  tb_snakes: { n: 'Diamondbacks in the Cottonwoods', giver: 'tb_ranger', lvl: 23, req: [], at: at(-236, 40),
    text: 'The diamondbacks are thick along the river this year and meaner than they have any right to be. They struck two of my horses on the ford road. Kill eight, and take care. The bite of these ones does not stop at the leg.',
    obj: [{ k: 'kill', mobs: ['tb_rattler'], n: 8, d: 'San Pedro Diamondbacks' }], xp: 11000, money: 2200, done: 'Eight. My horses thank you.' },
  tb_whiskey: { n: 'Something in the Whiskey', giver: 'tb_ranger', lvl: 25, req: [], at: at(HIDEOUT[0] - 20, HIDEOUT[1] + 30),
    text: 'The Cowboys are running barrels of whiskey north, not south. That is backward for them. I opened one. There was a flask of something red inside every barrel, packed in sawdust. Their gunmen guard the line shack in the Dragoon foothills. Kill six of the gunmen. They are not ordinary rustlers, so go with friends.',
    obj: [{ k: 'kill', mobs: ['tb_cowboy'], n: 6, d: 'Cowboy Gunmen' }], xp: 14000, money: 3000, gear: 'head', gq: 3, done: 'Six. The rest of them will not be easy to scare.' },
  tb_venom: { n: 'Red Flasks', giver: 'tb_ranger', lvl: 25, req: [], at: at(HIDEOUT[0] - 20, HIDEOUT[1] + 30),
    text: 'Every gunman carries one of those red flasks on him, as wages or as protection. Bring me five. I want to know who is buying.',
    obj: [{ k: 'drop', mobs: ['tb_cowboy'], ch: 0.7, item: 'Red Flask', n: 5, d: 'Red Flasks' }], xp: 12000, money: 2600, done: 'Every flask stamped the same: a red hourglass, and VIRGINIA CITY. The Comstock. Somebody up there is buying widow venom by the barrel.' },
  tb_king: { n: 'The Cowboy King', giver: 'tb_ranger', lvl: 26, req: ['tb_whiskey'], at: at(HIDEOUT[0], HIDEOUT[1]),
    text: 'Ash Kellum runs the Cowboys now. He took the job from a man he shot in Galeyville, and since the dark noon he takes his orders from somebody in Virginia City. He holds court at the line shack in the foothills. Bring your posse. Bring him in dead.',
    obj: [{ k: 'kill', mobs: ['tb_kellum'], n: 1, d: 'Ash Kellum, the Cowboy King' }], xp: 16000, money: 4500, gq: 3, done: 'Kellum. His last letter is signed with an hourglass and a name: B. Blackwood, the Gilded Hourglass, Virginia City. I will wire the Nevada marshals. They will not believe me either.' },
  tb_scorpions: { n: 'The Hourglass Mark', giver: 'tb_prof', lvl: 26, req: [], at: at(150, 60),
    text: 'Scorpions out on the flats toward the Mule Mountains wear a red hourglass on the back, where no scorpion ever wore one. The widow\'s mark spreads to anything that feeds near where the dark came down. Kill eight, and bring me their venom sacs if you can. I will try to make an antidote.',
    obj: [{ k: 'kill', mobs: ['tb_scorpion'], n: 8, d: 'Hourglass Scorpions' }], xp: 13000, money: 2800, gear: 'chest', done: 'Eight. The venom is the same as the silk. The widow is in all of them.' },
  tb_contention: { n: 'Contention', giver: 'tb_marshal', lvl: 26, req: [], at: at(CONTENTION[0] + 14, CONTENTION[1] + 0.5), fin: true,
    text: 'Contention City is a mill town halfway down the river, and the Union and the Confederacy both claim the silver road through it. Their patrols shoot each other there and call it duty. If you wear a side\'s colors, mind yourself. Ride down and see it, so you know the ground.',
    obj: [{ k: 'talk', npc: 'tb_contkeep', n: 1, d: 'Speak with the keeper of the Contention Hotel' }], xp: 8000, money: 1800, done: '' },
  tb_sink: { n: 'Where the Dark Came Down', giver: 'tb_prof', lvl: 27, req: ['tb_star'], at: at(CAMP[0] + 3, CAMP[1] + 3), fin: true,
    text: 'The darkness did not fall everywhere at once. It came down hardest on the flats south-east of town, toward the Mule Mountains, and the ground there is black and glassy now, fallen in. I have made a camp at its rim. Doña Celestina will feed you. Meet me there.',
    obj: [{ k: 'talk', npc: 'tb_campcook', n: 1, d: 'Find Arriaga\'s camp at the rim of the Black Sink' }], xp: 8000, money: 1800, done: '' },
  tb_shades: { n: 'Noon Shades', giver: 'tb_campcook', lvl: 28, req: [], at: at(SINK[0], SINK[1]),
    text: 'They walk out of the Sink in the middle of the day: shadows with nothing to cast them, burning red in the middle. They put out our fire twice. Kill eight, and I will keep the beans warm for you.',
    obj: [{ k: 'kill', mobs: ['tb_noonshade'], n: 8, d: 'Noon Shades' }], xp: 14000, money: 3000, gear: 'waist', done: 'Eight. The fire burned straight up all afternoon. That means something, my grandmother said.' },
  tb_glass: { n: 'Black Noon Glass', giver: 'tb_campcook', lvl: 28, req: [], at: at(SINK[0] - 10, SINK[1] - 10),
    text: 'The profesor wants the black glass from the floor of the Sink, where the dark came down hot enough to melt the sand. Eight pieces. Wrap them in cloth. They are cold, always, even at noon.',
    obj: [{ k: 'pick', item: 'tb_glass', n: 8, d: 'Black Noon Glass' }], xp: 13000, money: 2800, done: 'Cold as the bottom of a well. The profesor will know what to do with them.' },
  tb_eclipse: { n: 'The Noon Eclipse', giver: 'tb_prof', lvl: 30, req: ['tb_shades'], at: at(SINK[0], SINK[1]),
    text: 'The glass told me what the shades are: pieces of the hour when the star went out, still walking. Something larger walks in the Sink at noon, the whole hour itself. If it is broken, the star may shine a little brighter. It will take every rider in the valley. I am told you can gather them.',
    obj: [{ k: 'kill', mobs: ['tb_eclipse'], n: 1, d: 'The Noon Eclipse' }], xp: 20000, money: 8000, gq: 4, done: 'Look east, señor. The morning star rose bright this morning, for the first time in a month. He is still poisoned. But he is still there.' },
});
const ORDER = D.TB_CALLS.concat(['tb_coyotes', 'tb_headline', 'tb_star', 'tb_widowlings', 'tb_rustlers', 'tb_irons', 'tb_boothill', 'tb_threads', 'tb_charleston', 'tb_millhaints',
  'tb_quicksilver', 'tb_snakes', 'tb_whiskey', 'tb_venom', 'tb_king', 'tb_scorpions', 'tb_contention', 'tb_sink', 'tb_shades', 'tb_glass', 'tb_eclipse']);
D.TB_QUESTS = ORDER.filter(id => !D.TB_CALLS.includes(id));
if (D.Q && D.Q.canTake) {
  const base = D.Q.canTake;
  D.Q.canTake = (ch, id) => { if (D.TB_CALLS.includes(id) && D.TB_CALLS.some(c => ch.qdone[c] || ch.quests[c])) return false; return base(ch, id); };
}

// ================= the region =================
const giverFaction = {}; for (const q of Object.values(QUESTS)) if (q.giver.indexOf('tb_') === 0) giverFaction[q.giver] = 'tombstoners';
W.defineRegion({
  id: M, n: 'Tombstone', home: 'Tombstone', state: 'Arizona Territory', personage: null, lvl: [20, 30], third: true, tier: 4, lon: -110.07, lat: 31.71,
  sky: { hor: 0xf0dcc0, top: 0x4a88d0, sun: 0xfff0d0, k: 0.3 },
  height: W.tombstoneHeight, buildings: W.TB_BUILDINGS, streets: STREETS, obst: OBST,
  start: { x: -80, z: -32 }, grave: { x: BOOT[0] + 14, z: BOOT[1] + 18 }, rail: { x: -80, z: -32, npc: 'tb_station' },
  labels: [['Tombstone', -10, -66], ['Allen Street', 40, 0], ['Boothill', BOOT[0], BOOT[1] - 18], ['The Toughnut Mine', MINES[0][0], MINES[0][1] + 18], ['Goose Flats', -60, -150],
    ['San Pedro River', riverX(-40) + 10, -40], ['Charleston', CHARLESTON[0], CHARLESTON[1] + 26], ['Contention City', CONTENTION[0], CONTENTION[1] - 30], ['Dragoon Mountains', 230, -260],
    ['The Line Shack', HIDEOUT[0], HIDEOUT[1] - 20], ['The Black Sink', SINK[0], SINK[1] + 46], ['Mule Mountains', 120, 280], ['Arriaga\'s Camp', CAMP[0], CAMP[1] - 12]],
  area(x, z) {
    if (x > TOWN.x0 - 6 && x < TOWN.x1 + 6 && z > TOWN.z0 - 6 && z < TOWN.z1 + 6) return 'Tombstone';
    if (Math.hypot(x - BOOT[0], z - BOOT[1]) < 22) return 'Boothill';
    if (W.contestedAt(M, x, z)) return 'Contention City';
    if (Math.hypot(x - CHARLESTON[0], z - CHARLESTON[1]) < 34) return 'Charleston';
    if (W.TB_RIVERD(x, z) < 34) return 'San Pedro River';
    if (Math.hypot(x - HIDEOUT[0], z - HIDEOUT[1]) < 28) return 'The Line Shack';
    if (W.TB_SINKK(x, z) > 0.2 || Math.hypot(x - CAMP[0], z - CAMP[1]) < 16) return 'The Black Sink';
    if (MINES.some(([mx, mz]) => Math.hypot(x - mx, z - mz) < 26)) return 'The Silver Hills';
    if (W.TB_DRAGOONK(x, z) > 0.3) return 'Dragoon Mountains';
    if (W.TB_MULEK(x, z) > 0.3) return 'Mule Mountains';
    return 'Goose Flats';
  },
  npcs: NPCS, trainers: TRAINERS, mobs: MOBS, named: NAMED,
  spawns: [['tb_coyote', -60, -130, 26, 9], ['tb_coyote', 40, -150, 16, 4],
    ['tb_widowling', MINES[0][0], MINES[0][1] + 24, 16, 8], ['tb_widowling', MINES[2][0] + 10, MINES[2][1] + 26, 10, 4],
    ['tb_rustler', 120, -120, 18, 8], ['tb_rustler', 150, -80, 10, 3],
    ['tb_risen', BOOT[0] - 14, BOOT[1] - 40, 14, 8], ['tb_risen', BOOT[0] - 40, BOOT[1] - 10, 10, 3],
    ['tb_rattler', -228, 40, 14, 6], ['tb_rattler', -224, -60, 12, 4],
    ['tb_millhaint', CHARLESTON[0] - 26, CHARLESTON[1] - 40, 14, 8], ['tb_millhaint', CHARLESTON[0] + 30, CHARLESTON[1] + 40, 10, 3],
    ['tb_cowboy', HIDEOUT[0] - 26, HIDEOUT[1] + 28, 12, 6], ['tb_cowboy', HIDEOUT[0] + 26, HIDEOUT[1] + 26, 8, 3], ['tb_kellum', HIDEOUT[0], HIDEOUT[1] + 18, 2, 1],
    ['tb_scorpion', 150, 60, 18, 8], ['tb_scorpion', 90, 140, 12, 4],
    ['tb_noonshade', SINK[0] + 10, SINK[1] + 8, 18, 9], ['tb_noonshade', SINK[0] - 40, SINK[1] + 50, 10, 3], ['tb_eclipse', SINK[0] + 6, SINK[1] + 14, 2, 1],
    ['tb_tarantula', -150, 20, 4, 1], ['tb_birdcage', -150, -40, 4, 1], ['tb_luckycuss', 80, 150, 4, 1],
    ['tb_toad', -10, -120, 30, 5], ['tb_toad', 100, 40, 30, 4]],
  picks: { tb_runningiron: { hint: 'A rustler\'s running iron, still warm. Marshal Teague wants it.' }, tb_flask: { hint: 'A stolen flask of quicksilver from the Charleston mill. Mill Boss Voss wants it back.' },
    tb_glass: { hint: 'Black glass from the floor of the Sink, cold as a well at noon. Doña Celestina wants it for the profesor.' } },
  pickups: [['tb_runningiron', 124, -108, 18, 10, 'Running Iron'], ['tb_flask', CHARLESTON[0] - 22, CHARLESTON[1] + 34, 14, 10, 'Flask of Quicksilver'], ['tb_glass', SINK[0] - 10, SINK[1] - 4, 18, 10, 'Black Noon Glass']],
  nodes: [['sage', -80, -150, 50, 4], ['sage', 60, -110, 40, 4], ['silver', MINES[1][0] - 20, MINES[1][1] + 20, 20, 4], ['silver', 220, -230, 26, 4], ['copper', 110, 230, 26, 4], ['ghost', BOOT[0] - 14, BOOT[1] - 40, 16, 3], ['ghost', SINK[0], SINK[1], 20, 3]],
  quests: QUESTS, order: ORDER,
  explore: [['Tombstone', -10, -14, 34], ['Boothill', BOOT[0], BOOT[1], 16], ['The Toughnut Mine', MINES[0][0], MINES[0][1], 16], ['Charleston', CHARLESTON[0], CHARLESTON[1], 24],
    ['Contention City', CONTENTION[0], CONTENTION[1], 22], ['The Line Shack', HIDEOUT[0], HIDEOUT[1], 18], ['The Black Sink', SINK[0], SINK[1], 26], ['Dragoon Mountains', 220, -220, 30]],
  mailboxes: [{ x: 26, z: -6 }, { x: CHARLESTON[0] + 2, z: CHARLESTON[1] + 2 }], forge: { x: 8, z: -30, n: 'Tombstone forge' },
  rails: CAPS().map(c => [M, c[0], 20]),
  repairers: ['tb_smith', 'tb_csmith'],
  svc: { tb_store: ['vendor'], tb_inn: ['vendor'], tb_station: ['travel'], tb_post: ['bank'], tb_smith: ['vendor'], tb_csmith: ['vendor'], tb_mentor: ['trainer'] },
  notes: { tb_store: 'General store: tonics, coffee, sells your junk', tb_inn: 'Hotel: food and drink', tb_station: 'Spur line to every capital', tb_post: 'Wells Fargo office and mailbox',
    tb_smith: 'Repairs your gear', tb_csmith: 'Repairs your gear', tb_mentor: 'Trains every Calling', tb_editor: 'Quartermaster, Tombstone goods', tb_super: 'The way into the Toughnut Deep' },
  factions: { tombstoners: { n: 'The Citizens of Tombstone', d: 'The miners, merchants, lawmen and newspapermen of Tombstone, and the mill hands and ranchers of the San Pedro. Friendly or better opens Editor Whitlock\'s goods.', qm: 'tb_editor' } },
  giverFaction,
  killRep: { tb_coyote: [['tombstoners', 3]], tb_widowling: [['tombstoners', 5]], tb_rustler: [['tombstoners', 5]], tb_risen: [['tombstoners', 5]], tb_rattler: [['tombstoners', 4]], tb_millhaint: [['tombstoners', 5]],
    tb_cowboy: [['tombstoners', 12]], tb_scorpion: [['tombstoners', 5]], tb_noonshade: [['tombstoners', 6]], tb_kellum: [['tombstoners', 200]], tb_eclipse: [['tombstoners', 400]],
    tb_tarantula: [['tombstoners', 50]], tb_birdcage: [['tombstoners', 50]], tb_luckycuss: [['tombstoners', 50]] },
  factionGoods: { tombstoners: [[4, 'back', 2, 24, 'Goose Flats Duster', 9000], [5, 'trinket', 2, 26, 'Epitaph Press Badge', 12000], [6, 'weapon', 3, 28, 'Wells Fargo Coach Gun', 26000], [6, 'chest', 3, 30, 'Silver King\'s Vest', 30000]] },
  questRep: { tb_king: 600, tb_eclipse: 1000 },
});

// ================= the Toughnut Deep =================
// walkable rectangles [x0, z0, x1, z1]; neighbours overlap
W.TOUGHNUT = [
  [-12, -8, 12, 14],        // the lower adit, from the mine yard
  [-4, -50, 4, -6],         // the main drift
  [-40, -96, 40, -48],      // the two-hundred-foot station: hoist, ore cars, the shift boss's shack
  [36, -78, 92, -66],       // the east crosscut
  [86, -130, 150, -32],     // the assay rooms and the stopes
  [110, -170, 124, -126],   // the winze down
  [56, -250, 178, -166],    // the five-hundred-foot level: flooded, the old pump house
  [110, -292, 124, -246],   // the incline
  [60, -360, 174, -288],    // the silk galleries
  [110, -404, 124, -356],   // the throat
  [70, -490, 166, -400],    // the nursery: the herald's web
];
W.ROOMS[DG] = W.TOUGHNUT;
W.TN_START = { x: 0, z: 6 };
W.TN_EXIT = { x: 0, z: 11 };
W.TN_WATER = { x0: 56, x1: 178, z0: -250, z1: -200, y: -0.35 };   // the flooded end of the five hundred
W.TN_SPAWNS = [
  ['tn_miner', -16, -60], ['tn_miner', -10, -64], ['tn_miner', 14, -60], ['tn_miner', 20, -56], ['tn_miner', 0, -70], ['tn_miner', -24, -80], ['tn_miner', 24, -80],
  ['tn_rook', 0, -88],
  ['tn_miner', 54, -72], ['tn_guard', 72, -72],
  ['tn_guard', 96, -44], ['tn_guard', 100, -50], ['tn_guard', 138, -46], ['tn_guard', 134, -52], ['tn_widowling', 104, -84], ['tn_widowling', 132, -84],
  ['tn_vane', 117, -112],
  ['tn_drowned', 80, -180], ['tn_drowned', 86, -186], ['tn_drowned', 150, -180], ['tn_drowned', 156, -186], ['tn_drowned', 96, -200], ['tn_drowned', 138, -200],
  ['tn_pump', 117, -226],
  ['tn_widowling', 72, -300], ['tn_widowling', 80, -304], ['tn_widowling', 70, -330], ['tn_widowling', 162, -300], ['tn_widowling', 154, -304], ['tn_widowling', 160, -330],
  ['tn_matron', 117, -340],
  ['tn_brood', 92, -420], ['tn_brood', 100, -424], ['tn_brood', 136, -420], ['tn_brood', 144, -424], ['tn_brood', 84, -456], ['tn_brood', 152, -456],
  ['tn_herald', 118, -466],
];
const BOSSES = ['tn_rook', 'tn_vane', 'tn_pump', 'tn_matron', 'tn_herald'];
D.TN_BOSSES = BOSSES;
const dng = { dng: true };
Object.assign(D.MOBS, {
  tn_miner: Object.assign({ n: 'Silk-Bound Miner', kind: 'undead', lvl: [27, 27], model: 'human', col: 0x6a6050, hat: 0x3a3428, lamp: true, hunch: true, elite: true, speed: 0.9, atk: 2.5, social: 14, aggro: 12 }, dng),
  tn_guard: Object.assign({ n: 'Hourglass Hireling', kind: 'human', lvl: [27, 28], model: 'human', col: 0x2a2020, hat: 0x141010, kerchief: 0xc02020, elite: true, ranged: 22, speed: 1.0, atk: 2.6, social: 14, aggro: 13 }, dng),
  tn_widowling: Object.assign({ n: 'Deep Widowling', kind: 'spider', lvl: [28, 28], model: 'spider', beast: 'spider', col: 0x140808, glow: 0xd01818, elite: true, speed: 1.1, atk: 2.3, social: 14, aggro: 12, school: 'shadow' }, dng),
  tn_drowned: Object.assign({ n: 'Drowned Pumpman', kind: 'undead', lvl: [28, 28], model: 'wraith', col: 0x5a7080, elite: true, ranged: 20, speed: 0.95, atk: 2.6, social: 14, aggro: 13 }, dng),
  tn_brood: Object.assign({ n: 'Herald\'s Broodguard', kind: 'spider', lvl: [29, 29], model: 'spider', beast: 'spider', col: 0x0c0606, glow: 0xff2020, scale: 1.3, elite: true, speed: 1.1, atk: 2.4, social: 14, aggro: 13, school: 'shadow' }, dng),
  tn_hand: Object.assign({ n: 'Mucker', kind: 'undead', lvl: [27, 27], model: 'human', col: 0x7a7060, hunch: true, speed: 1.0, atk: 2.2, social: 0, aggro: 25, noloot: true }, dng),
  tn_vial: Object.assign({ n: 'Venom Golem', kind: 'abomination', lvl: [27, 27], model: 'wraith', col: 0x8a1010, glow: 0xff4040, speed: 0.9, atk: 2.4, social: 0, aggro: 25, noloot: true }, dng),
  tn_eel: Object.assign({ n: 'Sump Eel', kind: 'beast', lvl: [28, 28], model: 'gator', col: 0x3a4a50, scale: 0.7, speed: 1.15, atk: 2.0, social: 0, aggro: 25, noloot: true }, dng),
  tn_egg: Object.assign({ n: 'Hatchling', kind: 'spider', lvl: [28, 28], model: 'spider', beast: 'spider', col: 0x3a0808, glow: 0xff3030, scale: 0.5, speed: 1.2, atk: 1.8, social: 0, aggro: 25, noloot: true }, dng),
  tn_rook: Object.assign({ n: 'Shift Boss Owen Rook', kind: 'undead', lvl: [28, 28], model: 'human', col: 0x4a4038, hat: 0x2a2018, kerchief: 0xd8d0c0, lamp: true, elite: true, boss: true, scale: 1.9, speed: 0.9, atk: 2.7, social: 0, aggro: 20, hpMul: 18 }, dng),
  tn_vane: Object.assign({ n: 'Assayer Silas Vane', kind: 'human', lvl: [28, 28], model: 'human', col: 0x1a1a1a, hat: 0x0a0a0a, kerchief: 0xc02020, elite: true, boss: true, scale: 1.7, ranged: 22, speed: 0.9, atk: 2.6, social: 0, aggro: 20, school: 'shadow', hpMul: 18 }, dng),
  tn_pump: Object.assign({ n: 'The Pump-House Horror', kind: 'beast', lvl: [29, 29], model: 'gator', col: 0x2a3a40, glow: 0x60a0b0, elite: true, boss: true, scale: 3.4, speed: 0.9, atk: 2.7, social: 0, aggro: 20, hpMul: 22 }, dng),
  tn_matron: Object.assign({ n: 'The Silk Matron', kind: 'spider', lvl: [29, 29], model: 'spider', beast: 'spider', col: 0x1a0a0a, glow: 0xd02020, elite: true, boss: true, scale: 3.0, speed: 0.95, atk: 2.7, social: 0, aggro: 20, school: 'shadow', hpMul: 24 }, dng),
  tn_herald: Object.assign({ n: 'Sister Hourglass, the Widow\'s Herald', kind: 'spider', lvl: [30, 30], model: 'spider', beast: 'spider', col: 0xb01010, glow: 0xff2010, elite: true, boss: true, scale: 4.2, ranged: 26, speed: 0.95, atk: 2.9, social: 0, aggro: 24, school: 'shadow', hpMul: 32 }, dng),
});
D.DUNGEONS[DG] = { n: 'The Toughnut Deep', map: DG, zone: M, door: DOOR, start: W.TN_START, exit: W.TN_EXIT, exitName: 'Lower Adit', exitTitle: 'Back up to the Toughnut mine yard',
  spawns: W.TN_SPAWNS, min: 25, lo: 27, hi: 30, last: 'tn_herald', story: 'Black Noon Rising, chapter one',
  blurb: 'Below the Toughnut mine at Tombstone, Arizona Territory. Black Noon Rising, chapter one. Five bosses: Shift Boss Rook, Assayer Vane, the Pump-House Horror, the Silk Matron and Sister Hourglass.' };
D.GEO[DG] = { lon: -110.06, lat: 31.70, n: 'The Toughnut Deep', state: 'Arizona Territory' };
const E = (n, s, cls, sfx, base) => ({ n, s, cls, q: 3, sfx, base });
Object.assign(D.NAMED, {
  tn_rook: { q: 3, ilb: 4, drops: 2, items: [
    E('Shift Boss\'s Double-Jack', 'weapon', 'warden', 'buffalo'), E('Rook\'s Candle Hat', 'head', 'lamplighter', 'preacher'), E('Muckers\' Gauntlets', 'hands', 'usoldier', 'bulwark'),
    E('Four-Hundred-Foot Tally Board', 'offhand', 'warden', 'bulwark'), E('Powder Monkey\'s Vest', 'chest', 'drifter', 'hawk'), E('Hoist Bell', 'trinket', 'csoldier', 'gun')] },
  tn_vane: { q: 3, ilb: 4, drops: 2, items: [
    E('Assayer\'s Scales', 'trinket', 'madsci', 'prophet'), E('Venom-Etched Derringer', 'weapon', 'gunslinger', 'rattler'), E('Cupel Furnace Gloves', 'hands', 'hexer', 'whirlwind'),
    E('Vane\'s Ledger of Debts', 'offhand', 'hexer', 'prophet'), E('Silver-Assay Frock Coat', 'chest', 'lamplighter', 'prophet'), E('Hourglass Signet', 'finger', 'drifter', 'sidewinder')] },
  tn_pump: { q: 3, ilb: 5, drops: 2, items: [
    E('Cornish Pump Rod', 'weapon', 'warden', 'buffalo'), E('Sump-Slick Boots', 'feet', 'gunslinger', 'rattler'), E('Drowned Level Lantern', 'weapon', 'lamplighter', 'preacher'),
    E('Pump-House Galvanic Coil', 'weapon', 'madsci', 'prophet'), E('Horror-Hide Chaps', 'legs', 'drifter', 'hawk'), E('Five-Hundred Spencer', 'weapon', 'usoldier', 'gun')] },
  tn_matron: { q: 3, ilb: 5, drops: 2, items: [
    E('Matron\'s Silk Shawl', 'back', 'hexer', 'raven'), E('Widow-Fang Knives', 'weapon', 'drifter', 'sidewinder'), E('Web-Strung Bow Rifle', 'weapon', 'csoldier', 'gun'),
    E('Silk Gallery Mantle', 'shoulders', 'lamplighter', 'prophet'), E('Eight-Eyed Charm', 'trinket', 'gunslinger', 'rattler'), E('Spinneret Bracers', 'wrist', 'warden', 'bulwark')] },
  tn_herald: { q: 3, ilb: 6, drops: 2, items: [
    E('Herald\'s Hourglass', 'trinket', 'hexer', 'prophet'), E('Black Noon Scattergun', 'weapon', 'warden', 'buffalo'), E('Sister Hourglass\'s Fang', 'weapon', 'drifter', 'sidewinder'),
    E('Red-Backed Peacemaker', 'weapon', 'gunslinger', 'rattler'), E('Lamp of the Morning Star', 'weapon', 'lamplighter', 'prophet'), E('Venom-Cell Galvanic Rod', 'weapon', 'madsci', 'prophet'),
    E('Widow-Silk Greatcoat', 'chest', 'usoldier', 'hawk'), E('Hourglass Pauldrons', 'shoulders', 'csoldier', 'bulwark')] },
});
// dungeon quests, from the superintendent at the mine yard
const atDoor = { x: DOOR.x, z: DOOR.z - 8, map: M };
Object.assign(D.QUESTS, {
  tn_dead: { n: 'The Dead Shift', giver: 'tb_super', lvl: 27, req: [], at: atDoor,
    text: 'My shift boss, Owen Rook, went down to the two-hundred-foot station to get the men out the noon the level broke through. He did not come up, and neither did they. They are working down there still. Take a posse into the Deep and send Rook home.',
    obj: [{ k: 'kill', mobs: ['tn_rook'], n: 1, d: 'Shift Boss Owen Rook' }], xp: 22000, money: 6000, gq: 3, done: 'The hoist bell rang three times an hour ago with no one on the cage. Three bells means bring the men up. He finished his shift.' },
  tn_assay: { n: 'False Assay', giver: 'tb_super', lvl: 28, req: [], at: atDoor,
    text: 'Silas Vane was the company assayer until he started shipping ore that assayed poor and selling it to buyers in Virginia City for twice its weight. My clerk says Vane went down into the Deep with hired guns. Find him. Bring back his ledger and his life.',
    obj: [{ k: 'kill', mobs: ['tn_vane'], n: 1, d: 'Assayer Silas Vane' }], xp: 22000, money: 6000, gq: 3, done: 'His ledger lists venom by the ounce, not silver. Every shipment to the same buyer: the Gilded Hourglass, Virginia City.' },
  tn_herald: { n: 'The Widow\'s Herald', giver: 'tb_prof', lvl: 29, req: ['tb_star'], at: atDoor,
    text: 'The silk, the threads, the glass, they all lead under the Toughnut. Something of the widow\'s own blood is down there, spinning her web toward the surface: a herald, sent ahead of her. Kill it, and the widow\'s hold on this valley breaks. Then follow the venom north. I will be on the train behind you.',
    obj: [{ k: 'kill', mobs: ['tn_herald'], n: 1, d: 'Sister Hourglass, the Widow\'s Herald' }], xp: 30000, money: 9000, gear: 'legs', gq: 3,
    done: 'With her last breath she named her mother: the Red Widow, under the floor of Death Valley. And her mother\'s buyer: Blackwood, at the Gilded Hourglass. Virginia City, then, and the Comstock. That is the next chapter, señor.' },
});
D.TN_QUESTS = ['tn_dead', 'tn_assay', 'tn_herald'];
D.QUEST_ORDER.push(...D.TN_QUESTS);
D.BLACK_NOON = { chapter: 1, n: 'Black Noon Rising', zone: M, dungeon: DG, next: 'the Comstock' };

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
const venom = (w, e, v, dur, per) => { v.auras = v.auras.filter(a => a.id !== 'widowvenom'); v.auras.push({ id: 'widowvenom', name: 'Widow Venom', kind: 'dot', t: dur, dur, v: per + e.lvl, every: 2, next: 2, ab: 'widowvenom', src: e.id, school: 'shadow' }); };
World.bossHooks.push(function (w, e, tgt, dt) {
  if (!e.def.boss || e.map !== DG) return false;
  const hpF = e.hp / e.mhp;
  if (e.ty === 'tn_rook') {
    // a charge set in the wall near a rider; at half health, the dead shift climbs out of the ore cars
    if ((e.chargeT = (e.chargeT === undefined ? 5 : e.chargeT) - dt) <= 0) { e.chargeT = e.enrage ? 6 : 9; const v = pickOne(w, e, 45); if (v) { say(w, e, 'Fire in the hole!'); blast(w, e, v.x, v.z, 5, 2.2, 0.32, 'phys'); } }
    if (!e.shift && hpF < 0.5) { e.shift = true; e.enrage = true; say(w, e, 'Shift\'s not over, boys! Back to the face!'); msg(w, e, 'The dead shift climbs out of the ore cars.'); adds(w, e, 'tn_hand', 3, 9); }
  } else if (e.ty === 'tn_vane') {
    // the assayer's venom on every rider; a cupel of it thrown at a rider who isn't holding him; venom golems from his crucibles
    if ((e.venT = (e.venT === undefined ? 6 : e.venT) - dt) <= 0) { e.venT = 14; say(w, e, 'Every ounce assays true. Taste it.'); for (const v of C.partyIn(w, e, 50)) venom(w, e, v, 8, 5); }
    if ((e.cupT = (e.cupT === undefined ? 9 : e.cupT) - dt) <= 0) { e.cupT = 12; const v = pickOne(w, e, 45, true); if (v) blast(w, e, v.x, v.z, 6, 2.2, 0.35); }
    for (const [k, atF] of [['gol1', 0.66], ['gol2', 0.33]]) if (!e[k] && hpF < atF) { e[k] = true; msg(w, e, 'Assayer Vane overturns a crucible, and the venom stands up.'); adds(w, e, 'tn_vial', 2, 8); }
  } else if (e.ty === 'tn_pump') {
    // the pump rod comes down: a wide ring round it; the sump eels swarm twice
    if ((e.rodT = (e.rodT === undefined ? 6 : e.rodT) - dt) <= 0) { e.rodT = e.enrage ? 6 : 9; msg(w, e, 'The great pump rod rises. Get clear of the Horror!'); blast(w, e, e.x, e.z, 10, 2.4, 0.42, 'phys'); }
    if ((e.spitT = (e.spitT === undefined ? 4 : e.spitT) - dt) <= 0) { e.spitT = 7; const v = pickOne(w, e, 50, true); if (v) blast(w, e, v.x, v.z, 5, 1.8, 0.28, 'phys'); }
    for (const [k, atF] of [['eel1', 0.6], ['eel2', 0.3]]) if (!e[k] && hpF < atF) { e[k] = true; if (k === 'eel2') e.enrage = true; msg(w, e, 'Sump eels pour out of the flooded drift.'); adds(w, e, 'tn_eel', 3, 9); }
  } else if (e.ty === 'tn_matron') {
    // she binds a rider in silk; rings under everyone; hatchlings
    if ((e.bindT = (e.bindT === undefined ? 7 : e.bindT) - dt) <= 0) {
      e.bindT = 11; const v = pickOne(w, e, 45, true);
      if (v) { v.auras = v.auras.filter(a => a.id !== 'silkbound'); v.auras.push({ id: 'silkbound', name: 'Bound in Silk', kind: 'stun', t: 3, dur: 3, src: e.id }); if (v.cast) w.interruptCast(v); w.msg(v.id, 'The Silk Matron wraps you in silk!', 'err'); }
    }
    if ((e.ringT = (e.ringT === undefined ? 10 : e.ringT) - dt) <= 0) { e.ringT = e.enrage ? 9 : 13; for (const v of C.partyIn(w, e, 50)) blast(w, e, v.x, v.z, 4.5, 2.4, 0.28); }
    for (const [k, atF] of [['h1', 0.66], ['h2', 0.33]]) if (!e[k] && hpF < atF) { e[k] = true; if (k === 'h2') e.enrage = true; msg(w, e, 'Egg sacs burst along the galleries.'); adds(w, e, 'tn_egg', 4, 9); }
  } else if (e.ty === 'tn_herald') {
    // the hourglass: venom on everyone that grows, a sweep of her legs, the web pulled tight
    if ((e.venT = (e.venT === undefined ? 5 : e.venT) - dt) <= 0) { e.venT = 12; say(w, e, 'Mother\'s kiss.'); for (const v of C.partyIn(w, e, 60)) venom(w, e, v, 10, 6 + (e.enrage ? 4 : 0)); }
    if ((e.sweepT = (e.sweepT === undefined ? 8 : e.sweepT) - dt) <= 0) { e.sweepT = e.enrage ? 7 : 10; msg(w, e, 'Sister Hourglass rears back. Get clear of her legs!'); blast(w, e, e.x, e.z, 12, 2.4, 0.45); }
    if ((e.webT = (e.webT === undefined ? 4 : e.webT) - dt) <= 0) { e.webT = 7; const v = pickOne(w, e, 60, true); if (v) blast(w, e, v.x, v.z, 5.5, 1.8, 0.3); }
    if (!e.brood && hpF < 0.5) { e.brood = true; say(w, e, 'Children! Mother is hungry!'); adds(w, e, 'tn_egg', 5, 10); }
    if (!e.enrage && hpF < 0.25) { e.enrage = true; msg(w, e, 'The red hourglass on Sister Hourglass\'s belly blazes. She will not stop now.'); }
  }
  return false;
});
World.killHooks.push(function (w, m) {
  if (m.map !== DG) return;
  const clear = (ty) => { for (const e of w.ents.values()) if (e.inst === m.inst && e.kind === 'mob' && !e.dead && e.ty === ty) e.hp = 0; };
  const tell = (txt) => w.ev({ e: 'msg', txt, k: 'quest', map: m.map, inst: m.inst });
  if (m.ty === 'tn_rook') { tell('Shift Boss Rook rings the hoist bell three times and lies down by the cage. The dead shift is over.'); clear('tn_hand'); }
  if (m.ty === 'tn_vane') { tell('Assayer Vane spills across his own scales. The venom in the crucibles goes still.'); clear('tn_vial'); }
  if (m.ty === 'tn_pump') { tell('The Pump-House Horror sinks into the flooded level, and the old pump coughs and starts to draw.'); clear('tn_eel'); }
  if (m.ty === 'tn_matron') { tell('The Silk Matron curls up in her galleries. The egg sacs stop moving.'); clear('tn_egg'); }
  if (m.ty === 'tn_herald') { tell('Sister Hourglass falls across her web. Far below, something vast stirs, and the morning star burns a little brighter.'); clear('tn_egg'); }
});

// ================= deeds =================
if (D.EXPLORE) D.EXPLORE.push(['The Toughnut Deep', 0, 0, 0, DG]);
if (D.ACH_BY) {
  const add = (a) => { if (D.ACH_BY[a[0]]) return; const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qtombstone', 1, 'The Town Too Tough to Die', 'Complete every quest in Tombstone.', 25, 1, ch => D.TB_QUESTS.every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_tombstone', 2, 'Goose Flats to the Dragoons', 'Visit Tombstone, Boothill, the Toughnut Mine, Charleston, Contention City, the Line Shack, the Black Sink and the Dragoon Mountains.', 15, 8,
    ch => D.EXPLORE.filter(X => X[4] === M && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['wb_tb_eclipse', 3, 'Noon Again', 'Help defeat the Noon Eclipse, the world boss of Tombstone.', 25, 1, 'wboss:tb_eclipse']);
  add(['rares_tombstone', 3, 'Tombstone Tall Tales', 'Defeat the three rare creatures of Tombstone: Tarantula Jack, the Bird Cage Phantom and the Lucky Cuss.', 15, 3,
    ch => ['tb_tarantula', 'tb_birdcage', 'tb_luckycuss'].filter(k => ch.ach && ch.ach.c && ch.ach.c['kill:' + k]).length]);
  for (const [id, n, t] of [['tn_rook', 'End of Shift', 'Shift Boss Owen Rook'], ['tn_vane', 'False Assay', 'Assayer Silas Vane'], ['tn_pump', 'Pumped Dry', 'the Pump-House Horror'], ['tn_matron', 'Unspun', 'the Silk Matron'], ['tn_herald', 'The Herald Silenced', 'Sister Hourglass']])
    add([id, 4, n, 'Kill ' + t + ' in the Toughnut Deep.', id === 'tn_herald' ? 25 : 15, 1, 'kill:' + id]);
  add(['tn_clear', 4, 'Black Noon Rising: Chapter One', 'Kill all five bosses of the Toughnut Deep.', 30, 5, ch => BOSSES.filter(b => ch.ach && ch.ach.c && ch.ach.c['kill:' + b]).length]);
}

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
