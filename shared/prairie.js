// SUNDOWN REACH - 0.36: the Illinois Prairie, Outlaw homeland. An Outlaw starts in Ottawa, Illinois, a canal town where
// the Fox River meets the Illinois and Big Jim Coyle of the Canal Saloon finds work for riders who don't ask questions
// (levels 1 to 5); goes west along the Illinois and Michigan Canal to Utica under the sandstone canyons of Starved Rock,
// where coiners print queer money (5 to 8); then east to Joliet, where convicts have broken out of the limestone
// penitentiary and something works the quarry at night (7 to 10); and rides the Rock Island line from Joliet to Chicago.
// The canal, the Fox and the Des Plaines are shallow enough to wade; the Illinois River is not.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const P = 'prairie';

// ---------------- the ground ----------------
const riverZ = (x) => 200 + 14 * Math.sin(x / 80);
const foxX = (z) => 72 + 9 * Math.sin(z / 45) + 4 * Math.sin(z / 13);
const dpX = (z) => 236 + 10 * Math.sin(z / 55 + 1);
const CANAL_Z = 150, RAIL_Z = 120;
W.PRA_RIVER = riverZ; W.PRA_FOX = foxX; W.PRA_DP = dpX; W.PRA_CANAL_Z = CANAL_Z; W.PRA_RAIL_Z = RAIL_Z;
W.PRA_WATER = { river: 0.5, canal: 0.9, fox: 0.6 };
const TOWNS = [[0, 64, 60, 2.4], [-140, 80, 42, 2.6], [180, 70, 52, 2.6]];
const QUARRY = [90, -130, 34], BUTTE = [-230, 166, 12];
W.PRA_QUARRY = QUARRY; W.PRA_BUTTE = BUTTE;
// the sandstone country in the west: high ground cut by narrow canyons running down to the canal
W.PRA_BLUFF = (x, z) => ss(-150, -192, x + noise(x / 40, z / 40) * 12) * ss(146, 124, z);
W.prairieHeight = function (x, z) {
  let h = 2.5 + 1.0 * noise(x / 90, z / 90) + 0.4 * noise(x / 25 + 3, z / 25) + 0.1 * noise(x / 6, z / 6);
  const bl = W.PRA_BLUFF(x, z);
  if (bl > 0) {
    h += bl * (9 + 5 * noise(x / 40 + 4, z / 40));
    const c = Math.abs(Math.sin(x / 26 + 0.8 * noise(x / 30, z / 30)));
    h -= bl * 10.5 * ss(0.32, 0.08, c);
  }
  // Starved Rock: a sandstone butte over the river
  h += 13 * ss(BUTTE[2] + 2, BUTTE[2] - 5, Math.hypot(x - BUTTE[0], z - BUTTE[1]));
  // the Joliet limestone quarry: a pit with a flat floor
  const dq = Math.hypot(x - QUARRY[0], z - QUARRY[1]) + noise(x / 12, z / 12) * 3; h += (-1.0 - h) * ss(QUARRY[2], QUARRY[2] - 8, dq);
  // bottomland along the river
  const dr = Math.abs(z - riverZ(x)); h -= 0.6 * ss(50, 22, dr);
  // towns and the rail bed sit level
  for (const t of TOWNS) { const k = ss(t[2], t[2] * 0.6, Math.hypot(x - t[0], z - t[1])); h += (t[3] - h) * k; }
  h += (2.4 - h) * ss(7, 3, Math.abs(z - RAIL_Z));
  // the canal, the Fox and the Des Plaines: chest deep
  h -= (h + 0.4) * ss(6, 3, Math.abs(z - CANAL_Z));
  if (z < riverZ(x)) { h -= (h + 0.6) * ss(8, 3, Math.abs(x - foxX(z))); h -= (h + 0.6) * ss(8, 3, Math.abs(x - dpX(z))); }
  // the Illinois River: wide and deep
  h -= (h + 4.5) * ss(20, 8, dr);
  return h;
};
W.NOSWIM[P] = -2.6;

// ---------------- the towns ----------------
const OTT = [
  [-20, 52, 22, 14, 10, 'courthouse', 'LaSalle County Courthouse', 's'],
  [22, 52, 18, 14, 8, 'saloon', 'The Canal Saloon', 's'],
  [-48, 52, 12, 16, 8, 'church', 'First Congregational', 's'],
  [-22, 88, 18, 12, 7, 'store', 'Pruett\'s General Store', 'n'],
  [20, 88, 16, 12, 9, 'hotel', 'Clifton House', 'n'],
  [40, 88, 12, 12, 6, 'frame', 'Sheriff\'s Office', 'n'],
  [-46, 88, 10, 12, 6, 'frame', 'Post Office', 'n'],
  [0, 108, 22, 10, 6, 'depot', 'Ottawa Depot', 's'],
  [30, 134, 10, 10, 18, 'elevator', 'Grain Elevator', 's'],
  [-34, 18, 12, 10, 6, 'frame', 'Haskell House', 's'], [-12, 18, 12, 10, 6, 'frame', '', 's'], [12, 18, 12, 10, 6, 'frame', '', 's'], [34, 18, 12, 10, 6, 'frame', '', 's'],
];
const UTC = [
  [-150, 64, 16, 12, 6, 'smithy', 'Canal Forge', 's'],
  [-128, 64, 18, 12, 7, 'hotel', 'Starved Rock Hotel', 's'],
  [-108, 64, 14, 12, 6, 'stable', 'Utica Livery', 's'],
  [-150, 96, 16, 12, 6, 'store', 'Trades Hall', 'n'],
  [-128, 96, 14, 12, 6, 'frame', '', 'n'], [-110, 96, 12, 10, 6, 'frame', '', 'n'],
];
const JOL = [
  [160, 52, 20, 14, 8, 'saloon', 'Rourke\'s Boarding House', 's'],
  [200, 52, 18, 14, 8, 'church', 'St. Mary\'s', 's'],
  [160, 88, 18, 12, 7, 'store', 'Joliet Mercantile', 'n'],
  [200, 88, 16, 12, 7, 'frame', 'Joliet Gazette', 'n'],
  [180, 108, 24, 10, 6, 'depot', 'Joliet Depot', 's'],
  [150, -40, 70, 50, 11, 'prison', 'Joliet Penitentiary', 's'],
];
const FARMS = [
  [-90, -62, 14, 12, 6, 'barn', '', 's'], [-66, -62, 12, 10, 5, 'ruin', 'Haskell Farm', 's'],
  [16, -20, 12, 10, 6, 'frame', '', 's'], [34, -20, 14, 12, 6, 'barn', '', 's'],
  [-120, -10, 12, 10, 6, 'frame', '', 'e'], [-120, 12, 14, 12, 6, 'barn', '', 'e'],
  [110, 180 - 40, 12, 10, 6, 'frame', 'Lock Tender\'s House', 'n'],
];
W.PRA_BUILDINGS = OTT.concat(UTC, JOL, FARMS);
const STREETS = [{ x0: -56, x1: 56, z0: 65, z1: 75 }, { x0: -5, x1: 5, z0: 26, z1: 102 },
  { x0: -176, x1: -102, z0: 75, z1: 85 }, { x0: 140, x1: 222, z0: 65, z1: 75 }, { x0: 175, x1: 185, z0: 30, z1: 102 }];
// the old state road along the canal, and the track up into the canyons
W.PRA_ROAD = [[-176, 80], [-104, 80], [-60, 72], [-56, 70], [56, 70], [100, 74], [140, 70]];
W.PRA_TRACK = [[-176, 80], [-200, 60], [-226, 20], [-250, -30]];
W.PRA_LANE = [[0, 26], [0, -40], [-40, -70], [-80, -70]];

// ---------------- people ----------------
const NPCS = [
  // Ottawa
  { id: 'ott_jim', n: 'Big Jim Coyle', t: 'The Canal Saloon', x: 22, z: 61, ry: Math.PI, col: 0x4a2a22, hat: 0x2a1a14, look: 'bowler', quest: true, lvl: 25,
    hello: 'So you\'re the one. Nobody here cares what you did, friend, only what you can do. I own the Canal Saloon, half the barges on the canal and the sheriff\'s good opinion. Let\'s find you some work.' },
  { id: 'ott_store', sex: 'f', n: 'Hattie Pruett', t: 'General Store', x: -22, z: 80, ry: 0, col: 0x5a3a4a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 15,
    hello: 'Flour, coffee, cartridges, liniment. I buy what you bring in, too, and I don\'t write down who brought it.' },
  { id: 'ott_widow', sex: 'f', n: 'Widow Abigail Haskell', t: 'Haskell House', x: -34, z: 26, ry: Math.PI, col: 0x2a2a2e, hat: null, look: 'bonnet', quest: true, lvl: 15,
    hello: 'My farm burned in the fall, the night the whole prairie went up. Something still burns out there. I see it from the window.' },
  { id: 'ott_lock', n: 'Elijah Moss', t: 'Lock Tender', x: -10, z: 140, ry: 0, col: 0x4a4a3a, hat: 0x5a4a2a, look: 'straw', quest: true, lvl: 15,
    hello: 'Barges, mules and mail sacks, all day long. Except when somebody cuts a barge loose and the sacks go in the water.' },
  { id: 'ott_post', sex: 'f', n: 'Olive Strawn', t: 'Postmistress', x: -46, z: 80, ry: 0, col: 0x3a3a4a, hat: null, lvl: 15, talk: 'Letters go east on the canal packet and west on the cars. The box is by the door.' },
  { id: 'ott_sheriff', n: 'Sheriff Calvin Doolittle', t: 'LaSalle County', x: 40, z: 80, ry: 0, col: 0x4a3a2a, hat: 0x2a2018, look: 'star', lvl: 20,
    talk: 'I don\'t ask and you don\'t tell, and Big Jim keeps the peace. Just don\'t shoot anybody I like.' },
  { id: 'ott_hotel', n: 'Gus Fairweather', t: 'Clifton House', x: 20, z: 80, ry: 0, col: 0x3a3048, hat: null, amb: 1, lvl: 5, talk: 'Lincoln and Douglas argued for three hours in the square across the way. Ottawa hasn\'t stopped arguing since.' },
  // Utica
  { id: 'utc_lodge', sex: 'f', n: 'Mother Agnes Flood', t: 'Starved Rock Hotel', x: -128, z: 72, ry: Math.PI, col: 0x5a2a2a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 20,
    hello: 'Coyle sent you? Then you\'re welcome under my roof. Eat first. The canyons are full of coiners, and the river\'s full of worse.' },
  { id: 'utc_ranger', n: 'Hollis Venable', t: 'Canyon Guide', x: -172, z: 80, ry: -Math.PI / 2, col: 0x4a5a3a, hat: 0x5a4a2a, look: 'furcap', quest: true, lvl: 20,
    hello: 'Eighteen canyons cut into that sandstone, and every one has a waterfall in spring and a spider the size of a dog the rest of the year.' },
  { id: 'utc_ferry', n: 'Captain Lem Tolliver', t: 'Ferryman', x: -120, z: 162, ry: Math.PI, col: 0x2a3a4a, hat: 0x1a2a3a, look: 'cap', quest: true, lvl: 20,
    hello: 'I ran the ferry across the Illinois for twenty years. Then the river pirates took it. Now I watch them use it.' },
  { id: 'utc_smith', n: 'Gunnar Lindqvist', t: 'Smith, teaches Smithing', x: -150, z: 72, ry: Math.PI, col: 0x3a2a22, hat: null, lvl: 15, hello: 'Canal hooks and barge irons mostly. Want to learn the hammer?' },
  { id: 'utc_tanner', sex: 'f', n: 'Ruth Ellery', t: 'Tanner, teaches Leatherworking', x: -156, z: 88, ry: 0, col: 0x6a4a30, hat: null, look: 'bonnet', lvl: 15, hello: 'Harness for the canal mules, holsters for gentlemen like you. I\'ll teach you.' },
  { id: 'utc_tailor', sex: 'f', n: 'Minna Strauss', t: 'Seamstress, teaches Tailoring', x: -150, z: 88, ry: 0, col: 0x5a3a5a, hat: null, lvl: 15, hello: 'Sit. Thread the needle. No, the other end.' },
  { id: 'utc_apoth', n: 'Doc Silas Merritt', t: 'Druggist, teaches Tonic Brewing', x: -144, z: 88, ry: 0, col: 0x2a3a2a, hat: 0x1a1a1a, look: 'tophat', lvl: 15, hello: 'Laudanum, quinine, snake oil. Two of those work. I\'ll teach you which.' },
  { id: 'utc_livery', n: 'Amos Pickett', t: 'Livery', x: -108, z: 72, ry: Math.PI, col: 0x5a4030, hat: 0x7a6040, lvl: 15, hello: 'Canal mules and prairie horses. The mules are smarter, the horses are faster.' },
  { id: 'utc_guard', n: 'Constable Ned Harkins', t: 'Utica', x: -102, z: 82, ry: Math.PI / 2, col: 0x4a3a2a, hat: 0x2a2018, look: 'star', lvl: 20, talk: 'West are the canyons and Starved Rock. Don\'t climb the Rock at night. People fall.' },
  // Joliet
  { id: 'jol_katie', sex: 'f', n: 'Mother Katie Rourke', t: 'Rourke\'s Boarding House', x: 160, z: 61, ry: Math.PI, col: 0x3a4a3a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 25,
    hello: 'Half my boarders are guards at the prison and the other half got out of it. I don\'t mind which, as long as they wipe their boots.' },
  { id: 'jol_chaplain', n: 'Father Tobias Shea', t: 'Prison Chaplain', x: 200, z: 61, ry: Math.PI, col: 0x1e1e22, hat: 0x111114, quest: true, lvl: 25,
    hello: 'I minister to the men inside the walls. Lately some of them go out to the quarry at night, and they don\'t come back the same. Some of them don\'t come back alive.' },
  { id: 'jol_station', n: 'Horace Pettit', t: 'Stationmaster', x: 178, z: 116, ry: Math.PI, col: 0x2d3e5a, hat: 0x1a2436, quest: true, lvl: 20,
    hello: 'The Chicago, Rock Island and Pacific. Chicago in two hours, friend, and from there anywhere.' },
  { id: 'jol_editor', n: 'Phineas Gault', t: 'Joliet Gazette', x: 200, z: 80, ry: 0, col: 0x3a3a3a, hat: 0x22222a, amb: 1, lvl: 5, talk: 'BREAKOUT AT THE PEN, says tomorrow\'s paper. Says it every week lately.' },
  { id: 'jol_turnkey', n: 'Turnkey Obadiah Fisk', t: 'Joliet Penitentiary', x: 150, z: -10, ry: 0, col: 0x3a3a44, hat: 0x2a2a2a, look: 'cap', lvl: 25,
    talk: 'Limestone walls, twenty-five feet. Nobody climbs them. They go out through the quarry gate, and the Warden lets them.' },
];
const TRAINERS = [
  { id: 'ott_mentor', n: 'Doc Ambrose Pettibone', t: 'Mentor of Every Calling', x: -10, z: 61, ry: Math.PI, col: 0x3a3048, hat: 0x1a1428, look: 'bowler', lvl: 25,
    hello: 'I taught at a college once. Then I taught cardsharps, gunmen and two governors. Every Calling, every lesson, no questions asked.' },
  { id: 'utc_mentor', sex: 'f', n: 'Jessamine Cole', t: 'Mentor of Every Calling', x: -118, z: 88, ry: 0, col: 0x3a3a2a, hat: 0x22221a, lvl: 25, hello: 'Sit down on the porch and I\'ll teach you something.' },
  { id: 'jol_mentor', n: 'Brother Ignatius', t: 'Mentor of Every Calling', x: 184, z: 61, ry: Math.PI, col: 0x2a2a2a, hat: null, lvl: 25, hello: 'Twenty years inside the walls. I learned everything a man can learn in there. Now I teach it.' },
];

// ---------------- monsters ----------------
const MOBS = {
  canalrat: { n: 'Canal Rat', kind: 'beast', lvl: [1, 2], model: 'coyote', col: 0x5a5048, scale: 0.42, speed: 1.0, atk: 1.8, social: 6, aggro: 5 },
  pinkerton: { n: 'Pinkerton Agent', kind: 'human', lvl: [2, 4], model: 'human', col: 0x2a2a30, hat: 0x1a1a1e, ranged: 20, speed: 1.0, atk: 2.0, social: 10, aggro: 10 },
  prairiewolf: { n: 'Prairie Wolf', kind: 'beast', lvl: [3, 4], model: 'coyote', col: 0x8a7a58, speed: 1.05, atk: 2.1, social: 8, aggro: 9 },
  firebrand: { n: 'Prairie Firebrand', kind: 'undead', lvl: [4, 5], model: 'wraith', col: 0xff8a30, ranged: 20, speed: 0.95, atk: 2.6, social: 10, aggro: 12, school: 'fire' },
  vane: { n: 'Captain Hiram Vane', kind: 'human', lvl: [5, 5], model: 'human', col: 0x1a1a22, hat: 0x0a0a0e, ranged: 22, elite: true, scale: 1.1, speed: 1.0, atk: 2.4, social: 14, aggro: 14, named: true },
  sandspider: { n: 'Sandstone Spider', kind: 'spider', lvl: [5, 6], model: 'spider', col: 0x9a7048, speed: 0.95, atk: 2.0, social: 8, aggro: 9 },
  coiner: { n: 'Canyon Coiner', kind: 'human', lvl: [6, 7], model: 'human', col: 0x4a4434, hat: 0x3a3428, ranged: 22, speed: 1.0, atk: 2.2, social: 12, aggro: 12 },
  ilpirate: { n: 'Illinois River Pirate', kind: 'human', lvl: [6, 7], model: 'human', col: 0x3a3a44, hat: 0x2a2a2a, kerchief: 0x6a2a2a, speed: 1.0, atk: 2.2, social: 12, aggro: 12 },
  nell: { sex: 'f', n: 'Nell Malone, Queen of the Coiners', kind: 'human', lvl: [8, 8], model: 'human', col: 0x5a2a3a, hat: 0x2a1a20, kerchief: 0xd0a040, ranged: 22, elite: true, scale: 1.15, speed: 1.0, atk: 2.4, social: 16, aggro: 16, named: true },
  convict: { n: 'Escaped Convict', kind: 'human', lvl: [7, 8], model: 'human', col: 0x8a8a7a, hat: 0x5a5a50, speed: 1.0, atk: 2.2, social: 12, aggro: 12 },
  prisonhound: { n: 'Penitentiary Hound', kind: 'beast', lvl: [8, 9], model: 'wolf', col: 0x4a4440, speed: 1.15, atk: 2.1, social: 10, aggro: 12 },
  quarryghoul: { n: 'Quarry Ghoul', kind: 'undead', lvl: [9, 10], model: 'human', col: 0xb8b4a4, hat: 0x8a8678, hunch: true, speed: 0.95, atk: 2.3, social: 12, aggro: 12 },
  stonewarden: { n: 'The Stone Warden', kind: 'undead', lvl: [10, 10], model: 'human', col: 0xc8c4b4, hat: 0x2a2a2a, school: 'shadow', ranged: 20, elite: true, scale: 1.5, speed: 0.95, atk: 2.4, social: 18, aggro: 18, named: true },
};
const NAMED = {
  vane: { q: 1, ilb: 1, drops: 1, items: [
    { n: 'Vane\'s Bowler', s: 'head', cls: 'gunslinger', q: 1, sfx: 'rattler' }, { n: 'Pinkerton Sap', s: 'weapon', cls: 'drifter', q: 1, sfx: 'hawk' },
    { n: 'Agency Field Glass', s: 'trinket', cls: 'hexer', q: 1, sfx: 'prophet' }, { n: 'Operative\'s Duster', s: 'back', cls: 'warden', q: 1, sfx: 'grit' }] },
  nell: { q: 2, ilb: 1, drops: 1, items: [
    { n: 'Queen Nell\'s Shawl', s: 'shoulders', cls: 'lamplighter', q: 2, sfx: 'preacher' }, { n: 'Engraver\'s Burin', s: 'weapon', cls: 'hexer', q: 2, sfx: 'prophet' },
    { n: 'Coiner\'s Derringer', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' }, { n: 'Canyon Climber\'s Boots', s: 'feet', cls: 'drifter', q: 2, sfx: 'sidewinder' }] },
  stonewarden: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'Warden\'s Iron Keyring', s: 'trinket', cls: 'warden', q: 2, sfx: 'bulwark' }, { n: 'Quarryman\'s Maul', s: 'weapon', cls: 'warden', q: 2, sfx: 'buffalo' },
    { n: 'Chaplain\'s Stole', s: 'neck', cls: 'lamplighter', q: 2, sfx: 'preacher' }, { n: 'Striped Convict Coat', s: 'chest', cls: 'drifter', q: 2, sfx: 'sidewinder' },
    { n: 'Limestone-Dust Gloves', s: 'hands', cls: 'gunslinger', q: 2, sfx: 'rattler' }] },
};

// ---------------- quests ----------------
const at = (x, z) => ({ x, z, map: P });
const QUESTS = {
  // Ottawa, levels 1 to 5
  ott_rats: { n: 'Rats in the Canal', giver: 'ott_jim', lvl: 1, req: [], at: at(-40, 160),
    text: 'First job, and an honest one for once: the canal rats south of town are big as terriers and eating the grain on the barges. Kill six. Click one to target it and press 1 to fight.',
    obj: [{ k: 'kill', mobs: ['canalrat'], n: 6, d: 'Canal Rats killed' }], xp: 260, money: 120, done: 'Ha! The bargemen will drink to you tonight. On my tab.' },
  ott_mentor: { n: 'Ask for Doc', giver: 'ott_jim', lvl: 1, req: [], at: at(-10, 61), fin: true,
    text: 'Doc Pettibone, out front of the courthouse, teaches every kind of rider: gunmen, card players, preachers. Go and see him. He\'ll teach you something new each time you grow.',
    obj: [{ k: 'talk', npc: 'ott_mentor', n: 1, d: 'Speak with Doc Pettibone' }], xp: 180, money: 50, done: '' },
  ott_mail: { n: 'Mail in the Water', giver: 'ott_lock', lvl: 2, req: [], at: at(0, 158),
    text: 'Somebody cut a packet boat loose last night and the mail sacks went over the side. They washed up along the bank below the canal. Bring back six before the rats chew them open.',
    obj: [{ k: 'pick', item: 'mailbag', n: 6, d: 'Mail Sacks' }], xp: 340, money: 150, gear: 'feet', done: 'Dry enough to read. Mostly. Thank you, friend.' },
  ott_pelts: { n: 'Wolf Pelts for Hattie', giver: 'ott_store', lvl: 3, req: [], at: at(-20, -80),
    text: 'Prairie wolf pelts fetch a good price in Chicago. Bring me five from the grass north of town. And sell me anything you don\'t need: grey junk sells for good coin.',
    obj: [{ k: 'drop', mobs: ['prairiewolf'], ch: 0.7, item: 'Prairie Wolf Pelt', n: 5, d: 'Prairie Wolf Pelts' }], xp: 420, money: 170, gear: 'legs', done: 'Fine pelts. Here, take a tonic too, on the house.' },
  ott_pinks: { n: 'Pinkertons in the Grove', giver: 'ott_jim', lvl: 3, req: [], at: at(130, 10),
    text: 'The Pinkerton Agency has a camp in the oak grove across the Fox. They\'re hunting riders like you, and they don\'t bother with trials. Wade the river and run them off: eight should do. They shoot from range and fight in groups, so pull one at a time.',
    obj: [{ k: 'kill', mobs: ['pinkerton'], n: 8, d: 'Pinkerton Agents' }], xp: 520, money: 200, gear: 'hands', done: 'Good. Their captain is still out there, and he has your description.' },
  ott_fire: { n: 'The Burning Farm', giver: 'ott_widow', lvl: 4, req: [], at: at(-80, -80),
    text: 'The great fire last October burned my farm north of town, and my husband in it. Now something walks there at night, burning and never burnt. Put six of those things out. Please.',
    obj: [{ k: 'kill', mobs: ['firebrand'], n: 6, d: 'Prairie Firebrands put out' }], xp: 680, money: 220, done: 'They came from the same direction as the fire did. From Chicago.' },
  ott_vane: { n: 'Captain Vane', giver: 'ott_jim', lvl: 5, req: ['ott_pinks'], at: at(126, 14),
    text: 'Captain Hiram Vane runs the Pinkerton camp. He has a list of names, yours among them. He shoots straight and he doesn\'t go down easy. Take a friend, or hire a gun from the posse finder.',
    obj: [{ k: 'kill', mobs: ['vane'], n: 1, d: 'Captain Hiram Vane' }], xp: 1000, money: 500, gq: 2, done: 'Burn the list. You\'re a free rider now, and a known one. Time you saw more of the canal.' },
  ott_west: { n: 'West to Utica', giver: 'ott_jim', lvl: 5, req: ['ott_vane'], at: at(-128, 72), fin: true,
    text: 'Follow the canal road west to Utica, under the canyons. Mother Flood keeps the Starved Rock Hotel and owes me more favors than she\'ll admit. Tell her Coyle sent you.',
    obj: [{ k: 'talk', npc: 'utc_lodge', n: 1, d: 'Speak with Mother Flood at Utica' }], xp: 400, money: 100, done: '' },
  // Utica, levels 5 to 8
  utc_trade: { n: 'Trades on the Canal', giver: 'utc_lodge', lvl: 5, req: [], at: at(-150, 80),
    text: 'A rider needs a trade and a horse. Gunnar at the forge, Ruth the tanner, Minna the seamstress and Doc Merritt teach crafts, and Amos sells horses. Meet Gunnar and Amos, then come eat.',
    obj: [{ k: 'talk', npc: 'utc_smith', n: 1, d: 'Meet Gunnar Lindqvist at the forge' }, { k: 'talk', npc: 'utc_livery', n: 1, d: 'Meet Amos Pickett at the livery' }],
    xp: 520, money: 200, done: 'Now you\'re one of us. Press K for your trades.' },
  utc_spiders: { n: 'The Canyons', giver: 'utc_ranger', lvl: 5, req: [], at: at(-250, -40),
    text: 'The canyons west of town are crawling with sandstone spiders this year, big as dogs and the same color as the rock. Kill ten so folks can walk to the falls again.',
    obj: [{ k: 'kill', mobs: ['sandspider'], n: 10, d: 'Sandstone Spiders' }], xp: 720, money: 240, gear: 'waist', done: 'Ten! The canyons will be safe for a picnic, nearly.' },
  utc_coiners: { n: 'Queer Money', giver: 'utc_lodge', lvl: 6, req: [], at: at(-226, 0),
    text: 'Coiners are printing bad money in the canyons and passing it in every town on the canal. Bad for business, mine and Coyle\'s. Break them up: eight of them.',
    obj: [{ k: 'kill', mobs: ['coiner'], n: 8, d: 'Canyon Coiners' }], xp: 900, money: 280, gear: 'shoulders', done: 'Good. Their queen is still out there with her plates.' },
  utc_plate: { n: 'The Engraver\'s Plate', giver: 'utc_lodge', lvl: 6, req: [], at: at(-258, 18),
    text: 'The coiners\' best engraving plate is hidden in their hideout at the head of the far canyon. Bring it to me. What I do with it is my business.',
    obj: [{ k: 'pick', item: 'plate', n: 1, d: 'The engraver\'s plate' }], xp: 700, money: 220, done: 'Beautiful work. A shame to waste it. Never mind what I said.' },
  utc_pirates: { n: 'River Pirates', giver: 'utc_ferry', lvl: 7, req: [], at: at(-60, 170),
    text: 'River pirates took my ferry and camp on the bank below the canal, east of the Rock. They rob every boat on the Illinois. Clear eight of them off my landing.',
    obj: [{ k: 'kill', mobs: ['ilpirate'], n: 8, d: 'Illinois River Pirates' }], xp: 940, money: 280, gear: 'wrist', done: 'My landing again. Come back in a year and I\'ll ferry you free.' },
  utc_nell: { n: 'The Queen of the Coiners', giver: 'utc_lodge', lvl: 8, req: ['utc_coiners'], at: at(-262, 10),
    text: 'Nell Malone runs the coiners from the head of the far canyon. She was the best engraver in Chicago before the fire and the best shot in it after. Get a posse together and end it.',
    obj: [{ k: 'kill', mobs: ['nell'], n: 1, d: 'Nell Malone' }], xp: 1500, money: 800, gq: 2, done: 'Nell Malone. I knew her in Chicago, before. She had a good hand. Go on to Joliet, the boarding house there needs help.' },
  utc_east: { n: 'The Road to Joliet', giver: 'utc_lodge', lvl: 7, req: [], at: at(160, 61), fin: true,
    text: 'Katie Rourke keeps a boarding house in Joliet, in the shadow of the penitentiary. She sent word: she needs a rider who isn\'t particular. Take the canal road east, past Ottawa.',
    obj: [{ k: 'talk', npc: 'jol_katie', n: 1, d: 'Speak with Katie Rourke at Joliet' }], xp: 600, money: 150, done: '' },
  // Joliet, levels 7 to 10
  jol_irons: { n: 'Leg Irons', giver: 'jol_katie', lvl: 7, req: [], at: at(60, -40),
    text: 'The men who broke out cut their irons off in the woods west of the prison and left them lying. The guards pay a dollar apiece to know which way they went. Bring me eight.',
    obj: [{ k: 'pick', item: 'shackle', n: 8, d: 'Leg Irons' }], xp: 940, money: 280, done: 'West and east both. Half of them doubled back. Clever men.' },
  jol_convicts: { n: 'The Breakout', giver: 'jol_katie', lvl: 8, req: [], at: at(40, -30),
    text: 'Forty men went over the quarry wall last month, and the worst of them stayed close to rob the town. I don\'t mind convicts. I mind thieves who rob my boarders. Put eight of them down.',
    obj: [{ k: 'kill', mobs: ['convict'], n: 8, d: 'Escaped Convicts' }], xp: 1100, money: 320, gear: 'chest', done: 'Quieter. They all said the same thing at the end, you say? The Warden let them out.' },
  jol_hounds: { n: 'The Warden\'s Dogs', giver: 'jol_chaplain', lvl: 8, req: [], at: at(200, -120),
    text: 'The prison hounds ran off after the breakout and went wild in the woods behind the walls. They kill sheep now, and worse. Bring me six of their collars, so I know they are done.',
    obj: [{ k: 'drop', mobs: ['prisonhound'], ch: 0.6, item: 'Penitentiary Collar', n: 6, d: 'Penitentiary Collars' }], xp: 1100, money: 320, gear: 'head', done: 'The Warden\'s brand on every one. He kept them hungry.' },
  jol_ghouls: { n: 'Night Shift', giver: 'jol_chaplain', lvl: 9, req: [], at: at(90, -130),
    text: 'Men go out to the quarry at night who died in the prison months ago. They cut stone and never stop. Lay eight of them to rest, and may God forgive whoever put them to work.',
    obj: [{ k: 'kill', mobs: ['quarryghoul'], n: 8, d: 'Quarry Ghouls laid to rest' }], xp: 1200, money: 340, done: 'They were cutting a door, you say? Into what?' },
  jol_warden: { n: 'The Stone Warden', giver: 'jol_chaplain', lvl: 10, req: ['jol_ghouls'], at: at(90, -140),
    text: 'Warden Ezekiel Crane died in his office the night of the great fire, and nobody buried him. He stands in the quarry now, stone to the waist, and works the dead men. Bring friends and end it.',
    obj: [{ k: 'kill', mobs: ['stonewarden'], n: 1, d: 'The Stone Warden' }], xp: 2000, money: 1000, gq: 2, done: 'The quarry is quiet. You\'ve done this whole country a service, friend. Go on to Chicago. A rider like you will do well there.' },
  jol_city: { n: 'The Windy City', giver: 'jol_station', lvl: 9, req: [], at: { x: 40, z: 78, map: 'chicago' }, fin: true,
    text: 'Alderman Mike Cassidy runs Chicago, whatever the mayor thinks, and he\'s asking for riders who can shoot and keep quiet. The train from right here gets you there in two hours. Find him at the Court House.',
    obj: [{ k: 'talk', npc: 'chi_boss', n: 1, d: 'Report to Alderman Cassidy at the Court House, Chicago' }], xp: 900, money: 300, done: '' },
};
const ORDER = ['ott_rats', 'ott_mentor', 'ott_mail', 'ott_pelts', 'ott_pinks', 'ott_fire', 'ott_vane', 'ott_west',
  'utc_trade', 'utc_spiders', 'utc_coiners', 'utc_plate', 'utc_pirates', 'utc_nell', 'utc_east', 'jol_irons', 'jol_convicts', 'jol_hounds', 'jol_ghouls', 'jol_warden', 'jol_city'];
D.PRA_QUESTS = ORDER.slice();

// ---------------- the region ----------------
const giverFaction = {}; for (const q of Object.values(QUESTS)) if (q.giver.indexOf('chi_') !== 0) giverFaction[q.giver] = 'canal';
W.defineRegion({
  id: P, n: 'Illinois Prairie', home: 'Ottawa', state: 'Illinois', personage: 'outlaw', lvl: [1, 10], lon: -88.84, lat: 41.35,
  sky: { hor: 0xdcd8c8, top: 0x5a84b8, sun: 0xfff0d8, k: 0.3 }, noDust: true,
  height: W.prairieHeight, buildings: W.PRA_BUILDINGS, streets: STREETS,
  start: { x: 0, z: 70 }, grave: { x: -64, z: 110 }, rail: { x: 180, z: 118, npc: 'jol_station' },
  labels: [['Ottawa', 0, 0], ['Fox River', 90, -150], ['Illinois and Michigan Canal', -60, 140], ['Illinois River', 0, 230], ['Utica', -140, 40], ['Starved Rock', -230, 144],
    ['The Canyons', -250, -60], ['Joliet', 180, 30], ['Joliet Penitentiary', 150, -76], ['The Quarry', 90, -176], ['Des Plaines River', 250, -180], ['Pinkerton Camp', 130, 40], ['Haskell Farm', -70, -40]],
  area(x, z) {
    if (Math.hypot(x, z - 64) < 58) return 'Ottawa';
    if (Math.hypot(x + 140, z - 80) < 44) return 'Utica';
    if (Math.hypot(x - 180, z - 70) < 50) return 'Joliet';
    if (x > 114 && x < 186 && z > -66 && z < -14) return 'Joliet Penitentiary';
    if (Math.hypot(x - QUARRY[0], z - QUARRY[1]) < QUARRY[2] + 6) return 'The Quarry';
    if (Math.hypot(x - BUTTE[0], z - BUTTE[1]) < BUTTE[2] + 6) return 'Starved Rock';
    if (Math.abs(z - riverZ(x)) < 22) return 'Illinois River';
    if (Math.abs(z - CANAL_Z) < 8) return 'Illinois and Michigan Canal';
    if (W.PRA_BLUFF(x, z) > 0.5) return 'The Canyons';
    if (Math.abs(x - foxX(z)) < 10 && z < riverZ(x)) return 'Fox River';
    return 'The Prairie';
  },
  npcs: NPCS, trainers: TRAINERS, mobs: MOBS, named: NAMED,
  spawns: [['canalrat', -40, 162, 18, 7], ['canalrat', 40, 164, 14, 4],
    ['pinkerton', 130, 10, 22, 8], ['pinkerton', 112, 34, 12, 4], ['vane', 126, 14, 2, 1],
    ['prairiewolf', -20, -84, 26, 7], ['prairiewolf', 40, -110, 18, 4],
    ['firebrand', -80, -84, 14, 6], ['firebrand', -56, -100, 10, 3],
    ['sandspider', -250, -40, 20, 7], ['sandspider', -270, 40, 14, 4],
    ['coiner', -226, 0, 20, 8], ['coiner', -240, 60, 12, 4], ['nell', -262, 10, 2, 1],
    ['ilpirate', -60, 168, 10, 7], ['ilpirate', -168, 166, 8, 4],
    ['convict', 40, -40, 22, 8], ['convict', 262, 20, 14, 4],
    ['prisonhound', 200, -124, 20, 7], ['prisonhound', 250, -80, 12, 3],
    ['quarryghoul', 90, -126, 20, 8], ['stonewarden', 90, -140, 2, 1]],
  picks: { mailbag: { hint: 'A canvas mail sack, wet through. Elijah Moss the lock tender wants it.' }, plate: { hint: 'A steel engraving plate for counterfeit banknotes. Mother Flood wants it.' },
    shackle: { hint: 'A leg iron, sawn through. Katie Rourke wants it.' } },
  pickups: [['mailbag', 0, 160, 26, 8, 'Mail Sack'], ['plate', -258, 18, 1, 1, 'Engraver\'s Plate'], ['shackle', 60, -50, 26, 10, 'Leg Irons']],
  nodes: [['copper', -230, -80, 40, 5], ['sage', -40, -40, 60, 6], ['sage', 120, -40, 40, 4], ['copper', 60, -150, 40, 4], ['silver', -270, -20, 30, 3], ['ghost', -70, -70, 20, 3], ['ghost', 90, -120, 20, 3]],
  quests: QUESTS, order: ORDER,
  explore: [['Ottawa', 0, 64, 40], ['Starved Rock', BUTTE[0], BUTTE[1], 10], ['Utica', -140, 80, 30], ['The Canyons', -250, -20, 24],
    ['Joliet', 180, 70, 36], ['Joliet Penitentiary', 150, -10, 14], ['The Quarry', 90, -130, 24], ['The Pinkerton Camp', 126, 14, 18]],
  mailboxes: [{ x: -36, z: 80 }, { x: 170, z: 80 }], forge: { x: -150, z: 50, n: 'Canal forge' },
  rails: [[P, 'chicago', 9]],
  acts: { utc_smith: 'bess', utc_tanner: 'crane', utc_tailor: 'pruitt', utc_apoth: 'mabry', utc_livery: 'juniper', utc_lodge: 'ma' },
  svc: { ott_store: ['vendor'], jol_station: ['travel'], ott_post: ['bank'], utc_lodge: ['vendor'], jol_katie: ['vendor'], utc_smith: ['trainer'], utc_tanner: ['trainer'], utc_tailor: ['trainer'], utc_apoth: ['trainer'],
    utc_livery: ['travel'], ott_mentor: ['trainer'], utc_mentor: ['trainer'], jol_mentor: ['trainer'] },
  notes: { ott_store: 'General store: tonics, coffee, sells your junk', jol_station: 'Rail to Chicago', ott_post: 'Post office and mailbox', utc_lodge: 'Hotel, food and cooking supplies', jol_katie: 'Boarding house: food and drink',
    utc_smith: 'Smithing trainer, the canal forge', utc_tanner: 'Leatherworking trainer', utc_tailor: 'Tailoring trainer', utc_apoth: 'Tonic Brewing trainer', utc_livery: 'Horses for sale',
    ott_mentor: 'Trains every Calling', utc_mentor: 'Trains every Calling', jol_mentor: 'Trains every Calling', ott_jim: 'Quartermaster, Canal Country goods' },
  factions: { canal: { n: 'Canal Country', d: 'The towns along the Illinois and Michigan Canal: bargemen, farmers, saloon keepers and folk who don\'t ask where a rider came from. Friendly or better opens Big Jim Coyle\'s goods.', qm: 'ott_jim', start: 0 },
    pinkerton: { n: 'Pinkerton Agency', d: 'The detective agency that hunts outlaws for the railroads and the banks. They hate you more with every agent you put down.', start: -3000, enemy: true } },
  giverFaction,
  killRep: { canalrat: [['canal', 1]], pinkerton: [['canal', 3], ['pinkerton', -8]], prairiewolf: [['canal', 2]], firebrand: [['canal', 3]], vane: [['canal', 60], ['pinkerton', -60]], sandspider: [['canal', 2]],
    coiner: [['canal', 4]], ilpirate: [['canal', 4]], nell: [['canal', 90]], convict: [['canal', 4]], prisonhound: [['canal', 3]], quarryghoul: [['canal', 4]], stonewarden: [['canal', 150]] },
  factionGoods: { canal: [[4, 'feet', 2, 7, 'Bargeman\'s Boots', 600], [5, 'trinket', 2, 9, 'Big Jim\'s Lucky Chip', 1200], [6, 'chest', 3, 10, 'Canal Boss\'s Frock Coat', 3000]] },
  questRep: { ott_vane: 350, utc_nell: 400, jol_warden: 500 },
});
if (D.addShop) {
  D.addShop('gun_utc', { npc: 'utc_gun', map: P, kind: 'gun', x: -172, z: 64, face: -1, wl: [5, 7, 9], al: [6, 8], n: 'Lars Bergstrom', t: 'Gunsmith', col: 0x3a2e26, hat: 0x2a2018 });
  D.addShop('out_utc', { npc: 'utc_out', sex: 'f', map: P, kind: 'outfit', x: -172, z: 96, face: -1, al: [5, 7, 9], n: 'Dorothea Quill', t: 'Outfitter', col: 0x5a3a4a, hat: 0x3a2a36 });
}
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qprairie', 1, 'No Questions Asked', 'Complete every quest on the Illinois Prairie.', 20, 1, ch => D.PRA_QUESTS.filter(id => id !== 'jol_city').every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_prairie', 2, 'Canal Country', 'Visit Ottawa, Starved Rock, Utica, the Canyons, Joliet, the Penitentiary, the Quarry and the Pinkerton Camp.', 15, 8,
    ch => D.EXPLORE.filter(X => X[4] === P && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['nell', 3, 'Bad Money', 'Defeat Nell Malone, Queen of the Coiners.', 10, 1, 'kill:nell']);
  add(['stonewarden', 3, 'Paroled', 'Defeat the Stone Warden.', 10, 1, 'kill:stonewarden']);
}

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
