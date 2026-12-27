// SUNDOWN REACH - 0.48: the Delta Ruins, the Lawman's third zone (levels 15 to 20), a train ride down the west bank of the
// Mississippi from New Orleans. The last eighty miles of the river: a muddy channel too deep and too fast to swim, held
// between natural levees planted in oranges, with marsh you can wade on either side; then the Head of Passes, where the
// river splits into three passes running out to the Gulf, each with a bar at its mouth shallow enough to wade at low water.
// Pointe a la Hache on the west bank (levels 15 to 17), with its orange groves, its oyster luggers, the crevasse where the
// spring flood broke the levee, and the drowned Belair house; the Isleno trappers across the river; Fort Jackson, where
// gunrunners who call themselves Lafitte's heirs have dug in, facing Fort St. Philip, contested ground, across a chain of
// old hulks; and Pilottown at the Head of Passes (levels 17 to 20), with the mudlumps, Mr. Eads's jetties at South Pass,
// a steamboat wreck, and the old Balize, where the Father of Waters rises out of the river mouth (the world boss).
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const M = 'delta';

// ---------------- the ground ----------------
const HOPZ = 110, RW = 22, PW = 12;                                   // Head of Passes; the river's and the passes' half widths
const rivX = (z) => 20 * Math.sin((z + 340) / 110);
const HOP = [rivX(HOPZ), HOPZ];
const PASSES = [[-250, 340, 'Southwest Pass'], [0, 345, 'South Pass'], [250, 330, 'Pass a Loutre']];
const BAR = [0.6, 0.68];                                               // the bar near each mouth, as a share of the pass's length
const gulfZ = (x) => 285 + 12 * Math.sin(x / 50);
const FERRY = -232, CHAIN = 15;                                        // the ferry flats at Pointe a la Hache, the hulk chain between the forts
const CREV = [-50, -80];                                               // the crevasse in the west levee
const ST_PHILIP = [60, 5, 36];                                         // contested ground before Fort St. Philip
// distance from a pass's centre line, and how far along it (0 at the Head of Passes, 1 at its end)
const passAt = (x, z) => { let best = [1e9, 0, -1]; PASSES.forEach((P, i) => { const dx = P[0] - HOP[0], dz = P[1] - HOP[1], t = Math.max(0, Math.min(1, ((x - HOP[0]) * dx + (z - HOP[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - HOP[0] - dx * t, z - HOP[1] - dz * t); if (d < best[0]) best = [d, t, i]; }); return best; };
const riverD = (x, z) => z <= HOPZ ? Math.abs(x - rivX(z)) : Math.hypot(x - HOP[0], z - HOPZ);   // from the main river's centre line
const barK = (t) => ss(BAR[0] - 0.02, BAR[0] + 0.02, t) * ss(BAR[1] + 0.02, BAR[1] - 0.02, t);
const crossK = (x, z) => Math.max(ss(5.4, 4.2, Math.abs(z - FERRY)), ss(5.4, 4.2, Math.abs(z - CHAIN))) * ss(RW + 22, RW + 13, riverD(x, z));
const crevK = (x, z) => ss(13, 7, Math.abs(z - CREV[1] + noise(x / 20, 7) * 3)) * ss(rivX(CREV[1]) - RW + 6, rivX(CREV[1]) - RW - 4, x) * ss(-150, -120, x);
W.DR_RIVER = rivX; W.DR_HOP = HOP; W.DR_PASSES = PASSES; W.DR_PASSAT = passAt; W.DR_RIVERD = riverD; W.DR_GULF = gulfZ; W.DR_BAR = BAR; W.DR_RW = RW; W.DR_PW = PW;
W.DR_FERRY = FERRY; W.DR_CHAIN = CHAIN; W.DR_CREV = CREV; W.DR_CREVK = crevK; W.DR_PHILIP = ST_PHILIP;
W.DR_WATER = 0.6;
// how much of this spot is levee (dry ground along a channel): 1 on the levee, 0 in the marsh
W.DR_LEVEEK = (x, z) => { const n = noise(x / 26, z / 26); const dm = riverD(x, z) - RW, pa = passAt(x, z), dp = pa[0] - PW;
  return Math.max(ss(72 + 10 * n, 44 + 6 * n, dm), 0.75 * ss(24 + 4 * n, 14, dp) * (pa[2] >= 0 && z > HOPZ - 10 ? 1 : 0)); };
const HUBS = [[-55, -215, 64, 2.3], [45, 88, 50, 2.3], [68, 124, 16, 2.2], [170, -170, 22, 2.1], [-125, -215, 14, 2.1], [35, 240, 22, 2.0], [220, 240, 26, 1.9], [-85, 10, 30, 2.2], [95, 10, 24, 2.1], [-55, -145, 22, 2.2], [-35, -262, 14, 2.3]];
W.deltaHeight = function (x, z) {
  // the marsh: a foot of brown water over mud, with the levees standing up along the river and the passes
  let h = 0.3 + 0.12 * noise(x / 15, z / 15) + 0.06 * noise(x / 6 + 4, z / 6);
  const lk = W.DR_LEVEEK(x, z); h += (2.2 + 0.25 * noise(x / 40, z / 40) - h) * lk;
  for (const t of HUBS) h += (t[3] - h) * ss(t[2], t[2] * 0.6, Math.hypot(x - t[0], z - t[1]));
  // the crevasse: the spring flood broke the west levee and the river runs through the gap into the marsh
  h += (0.25 - h) * crevK(x, z);
  // the river, too deep and fast to swim, but for the ferry flats and the hulk chain
  const dm = riverD(x, z); h -= (h + 4.5) * ss(RW + 8, RW, dm + noise(x / 30, z / 30) * 3) * (1 - crossK(x, z));
  // the passes, deep but for the bar near each mouth
  const pa = passAt(x, z); if (z > HOPZ - 20) { const c = ss(PW + 6, PW, pa[0] + noise(x / 25, z / 25) * 2), b = barK(pa[1]); h -= (h + 4.5) * c * (1 - b); h += (0.2 - h) * c * b; }
  // the Gulf of Mexico
  const gz = gulfZ(x) + noise(x / 40, 9) * 4; h += (0.8 - h) * ss(gz - 18, gz - 6, z) * (1 - ss(gz - 6, gz, z)); h -= (h + 4.5) * ss(gz - 6, gz + 6, z);
  return h;
};
W.NOSWIM[M] = -2.0;
(W.CONTESTED = W.CONTESTED || {})[M] = [{ n: 'Fort St. Philip', x: ST_PHILIP[0], z: ST_PHILIP[1], r: ST_PHILIP[2] }];

// ---------------- the settlements ----------------
const POINTE = [
  [-72, -231, 18, 12, 8, 'hall', 'Plaquemines Parish Courthouse', 's'],
  [-46, -231, 16, 12, 7, 'store', 'Pointe a la Hache Store', 's'],
  [-22, -231, 12, 10, 9, 'church', 'St. Thomas Church', 's'],
  [-72, -199, 14, 12, 6, 'smithy', 'Levee Smithy', 'n'],
  [-46, -199, 14, 12, 6, 'frame', 'Post Office', 'n'],
  [-22, -199, 12, 10, 5, 'cabin', 'Morel House', 'n'],
  [-98, -215, 10, 14, 6, 'shed', 'Railroad Depot', 'e'],
  [-92, -240, 16, 10, 5, 'shed', 'Orange Packing Shed', 'e'],
  [-35, -262, 12, 10, 6, 'cabin', 'Fontenelle Grove House', 's'],
  [-130, -222, 10, 8, 4, 'shed', 'Lugger Landing', 's'],
  [-55, -150, 26, 18, 6, 'ruin', 'Belair House', 's'],
  [170, -178, 12, 10, 5, 'cabin', 'Isleno Camp', 's'],
  [-82, -180, 10, 8, 5, 'cabin', '', 's'], [-30, -178, 10, 8, 5, 'cabin', '', 's'], [-66, -252, 10, 8, 5, 'cabin', '', 's'],
];
const FORTS = [[-85, 10, 28, 28, 6, 'ruin', 'Fort Jackson', 'e'], [95, 10, 26, 26, 6, 'ruin', 'Fort St. Philip', 'w']];
const PILOT = [
  [30, 72, 16, 12, 7, 'hall', 'Bar Pilots\' Station', 's'],
  [60, 72, 16, 12, 7, 'hotel', 'Pilottown Boarding House', 's'],
  [30, 104, 14, 12, 6, 'smithy', 'Pilottown Smithy', 'n'],
  [60, 104, 14, 12, 6, 'store', 'Ship Chandlery', 'n'],
  [75, 128, 10, 8, 5, 'cabin', 'Keeper\'s House', 'w'],
  [35, 232, 14, 10, 5, 'frame', 'Jetty Works Office', 's'],
  [220, 232, 22, 16, 5, 'ruin', 'The Old Balize', 's'],
];
W.DR_BUILDINGS = POINTE.concat(FORTS, PILOT);
const STREETS = [{ x0: -90, x1: -16, z0: -219, z1: -211 }, { x0: 18, x1: 75, z0: 84, z1: 92 }];
W.DR_LIGHT = [62, 120];
W.DR_WRECK = [20, 195];

// ---------------- people ----------------
const NPCS = [
  // Pointe a la Hache
  { id: 'dr_sheriff', n: 'Sheriff Celestin Ronquillo', t: 'Plaquemines Parish', x: -72, z: -222.5, ry: Math.PI, col: 0x2a2a30, hat: 0x6a5a40, quest: true, lvl: 35,
    hello: 'My grandfather\'s grandfather came from the Canary Islands to keep this river for the King of Spain. Now I keep it for the parish, and it is more river than one sheriff. Sit. Tell me who sent you.' },
  { id: 'dr_store', n: 'Mr. Lucien Barthelemy', t: 'Pointe a la Hache Store', x: -46, z: -222.5, ry: Math.PI, col: 0x3a3a4a, hat: 0x7a6040, look: 'straw', vendor: true, lvl: 35,
    hello: 'Coffee, rice, shot, mosquito bar and quinine. The train brings it down from the city and takes oranges and oysters back up.' },
  { id: 'dr_priest', n: 'Father Hyacinthe Duvernay', t: 'St. Thomas Church', x: -22, z: -223.5, ry: Math.PI, col: 0x1e1e22, hat: 0x111114, quest: true, lvl: 35,
    hello: 'I buried eleven people after the crevasse in April, and the river gave back four more in May. Now it is giving them back walking. Pray with me a minute, then I will tell you.' },
  { id: 'dr_smith', n: 'Zenon Encalade', t: 'Levee Smithy', x: -72, z: -207.5, ry: 0, col: 0x3a2a22, hat: null, vendor: true, lvl: 35, hello: 'Oyster tongs, trap springs, lugger irons. Your gear too. Set it here.' },
  { id: 'dr_post', sex: 'f', n: 'Mrs. Eulalie Morel', t: 'Postmistress', x: -46, z: -207.5, ry: 0, col: 0x4a3a4a, hat: null, look: 'bonnet', lvl: 35, talk: 'The mail comes down on the train and goes back up the same night. The box is by the church.' },
  { id: 'dr_morel', n: 'Mr. Narcisse Morel', t: 'Morel House', x: -22, z: -206.5, ry: 0, col: 0x3a2e28, hat: 0x2a2018, quest: true, lvl: 35,
    hello: 'My wife and I bought the Belair tract in sixty-eight, every acre with money we earned, and the deed is written in the courthouse book in my own name. The people who owned us once drowned in that house in the crevasse. They do not believe the deed.' },
  { id: 'dr_station', n: 'Conductor Ovide Lafrance', t: 'New Orleans, Fort Jackson and Gulf Railroad', x: -90.5, z: -215, ry: Math.PI / 2, col: 0x2d3e5a, hat: 0x1a2436, look: 'cap', lvl: 35,
    hello: 'The line runs down the west bank as far as the levee will hold it. Up to New Orleans and back every day, if the crevasse leaves us any track.' },
  { id: 'dr_grower', sex: 'f', n: 'Mme. Adelaide Fontenelle', t: 'Fontenelle Grove', x: -35, z: -254.5, ry: Math.PI, col: 0x5a3a2a, hat: null, look: 'bonnet', quest: true, lvl: 35,
    hello: 'Plaquemines oranges, the sweetest in the country, and the frost never gets this far down the river. Something is getting them, though, and it is not the frost.' },
  { id: 'dr_oyster', n: 'Antun Jurisich', t: 'Lugger Landing', x: -130, z: -215.5, ry: Math.PI, col: 0x2a3a4a, hat: 0x1a2a3a, look: 'cap', quest: true, lvl: 35,
    hello: 'I came from Dalmatia with nothing but my two hands, and now I have three luggers and the best reefs on this side of the river. I mean to keep them.' },
  { id: 'dr_trapper', n: 'Tio Andres Molero', t: 'Isleno Camp', x: 170, z: -170.5, ry: Math.PI, col: 0x4a3a2a, hat: 0x5a4a30, look: 'straw', quest: true, lvl: 35,
    hello: 'We sing the decimas our grandparents brought from the islands, and we trap and fish this marsh the way they did. Sit by the fire. I will sing you one about the flood, if you like sad songs.' },
  // Pilottown
  { id: 'dr_pilot', n: 'Captain Aurelien Gaudet', t: 'Bar Pilots\' Station', x: 30, z: 80.5, ry: Math.PI, col: 0x2a3a4a, hat: 0x1a2a3a, look: 'cap', quest: true, lvl: 35,
    hello: 'Every ship that comes up from the Gulf takes a bar pilot at the mouth and a river pilot here, or it ends on a mudlump. The river moves its bars every season. So do we.' },
  { id: 'dr_inn', sex: 'f', n: 'Mrs. Josephine Bienvenu', t: 'Pilottown Boarding House', x: 60, z: 80.5, ry: Math.PI, col: 0x5a2a3a, hat: null, look: 'bonnet', vendor: true, lvl: 35,
    hello: 'Gumbo, coffee and a dry bed on stilts. The pilots eat here between ships. Sit anywhere the mud isn\'t.' },
  { id: 'dr_smith2', n: 'Hippolyte Treadaway', t: 'Pilottown Smithy', x: 30, z: 95.5, ry: 0, col: 0x3a2a22, hat: null, vendor: true, lvl: 35, hello: 'Anchor chain, boat hooks and buoy irons. Hand me your gear.' },
  { id: 'dr_keeper', sex: 'f', n: 'Keeper Marguerite Lartigue', t: 'Head of Passes Light', x: 67.5, z: 128, ry: -Math.PI / 2, col: 0x22304a, hat: 0x141a2a, look: 'cap', quest: true, lvl: 35,
    hello: 'My husband kept this light until the fever took him, and the Lighthouse Board let me keep it after. I have not missed a night. The river has been doing something it should not, down at the old Balize.' },
  { id: 'dr_engineer', n: 'Mr. Lowell Quint', t: 'Resident Engineer, South Pass Jetties', x: 35, z: 239.5, ry: Math.PI, col: 0x4a3a2a, hat: 0x2a2018, look: 'bowler', quest: true, lvl: 35,
    hello: 'Mr. Eads says if we squeeze the river between two walls of willow and stone, it will dig its own channel through the bar. The river agrees with him so far. Something else in the river does not.' },
];
const TRAINERS = [{ id: 'dr_mentor', n: 'Mr. Theophile Picou', t: 'Mentor of Every Calling', x: -58, z: -211, ry: 0, col: 0x2a2a3a, hat: 0x1a1a24, lvl: 35,
  hello: 'I taught school in the city until the White League closed it. Now I teach anybody who asks, any Calling. The delta will test what you learn.' }];

// ---------------- monsters ----------------
const MOBS = {
  grovecoon: { n: 'Giant Grove Raccoon', kind: 'beast', lvl: [15, 16], model: 'coyote', col: 0x6a6460, scale: 0.75, speed: 1.05, atk: 2.3, social: 10, aggro: 10 },
  reefleech: { n: 'Oyster Reef Leech', kind: 'spider', lvl: [15, 16], model: 'spider', col: 0x3a2a30, scale: 0.85, speed: 1.0, atk: 2.2, social: 10, aggro: 11 },
  leveerat: { n: 'Levee Muskrat', kind: 'beast', lvl: [15, 16], model: 'coyote', col: 0x4a3626, scale: 0.65, speed: 1.1, atk: 2.2, social: 10, aggro: 10 },
  crevdrowned: { n: 'Crevasse Drowned', kind: 'undead', lvl: [16, 17], model: 'human', col: 0x4a4a3a, hat: 0x2a2a22, hunch: true, speed: 0.95, atk: 2.4, social: 12, aggro: 12 },
  belairhaunt: { n: 'Belair Haunt', kind: 'undead', lvl: [16, 17], model: 'wraith', col: 0xb0b0a0, ranged: 20, speed: 1.05, atk: 2.4, social: 10, aggro: 12, school: 'shadow' },
  baratarian: { n: 'Baratarian Heir', kind: 'human', lvl: [17, 18], model: 'human', col: 0x3a2a2a, hat: 0x1a1a1a, kerchief: 0xa0302a, ranged: 22, elite: true, speed: 1.0, atk: 2.5, social: 14, aggro: 14 },
  petitlafitte: { n: 'Le Petit Lafitte', kind: 'human', lvl: [18, 18], model: 'human', col: 0x1a1a2a, hat: 0x0a0a12, kerchief: 0xc0a040, ranged: 24, elite: true, scale: 1.3, speed: 1.0, atk: 2.5, social: 18, aggro: 18, named: true },
  mudcrawler: { n: 'Mudlump Crawler', kind: 'spider', lvl: [18, 19], model: 'spider', col: 0x5a4a32, scale: 1.1, speed: 1.0, atk: 2.5, social: 12, aggro: 13 },
  scaldeddead: { n: 'Scalded Deckhand', kind: 'undead', lvl: [18, 19], model: 'human', col: 0x8a5a4a, hat: 0x3a2a22, hunch: true, glow: 0xff8040, speed: 1.0, atk: 2.5, social: 14, aggro: 13, school: 'fire' },
  riverwraith: { n: 'River Wraith', kind: 'undead', lvl: [19, 19], model: 'wraith', col: 0x6a5a3a, glow: 0xa0c0a0, ranged: 22, speed: 1.1, atk: 2.5, social: 10, aggro: 13, school: 'shadow' },
  mudlumpking: { n: 'The Mudlump King', kind: 'undead', lvl: [19, 19], model: 'wraith', col: 0x4a3a22, glow: 0x9ab040, elite: true, scale: 2.4, ranged: 22, speed: 0.95, atk: 2.6, social: 18, aggro: 18, named: true, school: 'shadow' },
  fatherofwaters: { n: 'The Father of Waters', kind: 'undead', lvl: [20, 20], model: 'wraith', col: 0x6a5434, glow: 0xc0d8b0, elite: true, boss: true, wboss: true, scale: 5.0, ranged: 28, hpMul: 36, speed: 0.95, atk: 2.6, social: 0, aggro: 24, named: true, school: 'shadow',
    rise: 'The river backs up at the Balize and stands on end, brown and roaring, with whole cypress trunks turning in it. The Father of Waters has risen out of the mouth of the Mississippi.' },
  // rare creatures
  grandpelican: { n: 'Le Grand Pelican', kind: 'beast', lvl: [16, 16], model: 'bird', col: 0xe8e4da, scale: 2.2, speed: 1.1, atk: 2.4, social: 4, aggro: 9, named: true, rare: true },
  ramcaptain: { n: 'The Captain of the Ram', kind: 'undead', lvl: [18, 18], model: 'human', col: 0x3a3a3a, hat: 0x1a1a1a, glow: 0x80a0a0, scale: 1.4, speed: 0.95, atk: 2.5, social: 4, aggro: 11, named: true, rare: true },
  oldrouge: { n: 'Old Rouge', kind: 'beast', lvl: [19, 19], model: 'wolf', col: 0x8a4a2a, scale: 1.3, speed: 1.15, atk: 2.5, social: 4, aggro: 12, named: true, rare: true },
};
const NAMED = {
  petitlafitte: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'Lafitte\'s Borrowed Name', s: 'trinket', cls: 'drifter', q: 2, sfx: 'hawk' }, { n: 'Barataria Boarding Pistol', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' },
    { n: 'Gunrunner\'s Frock Coat', s: 'chest', cls: 'drifter', q: 2, sfx: 'sidewinder' }, { n: 'Smuggler\'s Signal Lamp', s: 'offhand', cls: 'lamplighter', q: 2, sfx: 'preacher' }] },
  mudlumpking: { q: 2, ilb: 3, drops: 2, items: [
    { n: 'Crown of Bubbling Mud', s: 'head', cls: 'hexer', q: 2, sfx: 'prophet' }, { n: 'Mudlump Maul', s: 'weapon', cls: 'warden', q: 2, sfx: 'buffalo' },
    { n: 'Bar Pilot\'s Sounding Lead', s: 'weapon', cls: 'lamplighter', q: 2, sfx: 'preacher' }, { n: 'Gas-Vent Gauntlets', s: 'hands', cls: 'warden', q: 2, sfx: 'bulwark' },
    { n: 'Pass a Loutre Long Gun', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' }, { n: 'Silt-Slick Knives', s: 'weapon', cls: 'drifter', q: 2, sfx: 'whirlwind' }] },
  fatherofwaters: { q: 3, ilb: 4, drops: 2, items: [
    { n: 'Heart of the River', s: 'trinket', cls: 'hexer', q: 3, sfx: 'prophet' }, { n: 'Crevasse Breaker', s: 'weapon', cls: 'warden', q: 3, sfx: 'buffalo' },
    { n: 'Head of Passes Lantern', s: 'weapon', cls: 'lamplighter', q: 3, sfx: 'prophet' }, { n: 'Three Passes Blades', s: 'weapon', cls: 'drifter', q: 3, sfx: 'sidewinder' },
    { n: 'Snag-Iron Revolver', s: 'weapon', cls: 'gunslinger', q: 3, sfx: 'rattler' }, { n: 'Mantle of the Spring Flood', s: 'shoulders', cls: 'hexer', q: 3, sfx: 'whirlwind' },
    { n: 'Levee Guard Gorget', s: 'neck', cls: 'warden', q: 3, sfx: 'bulwark' }, { n: 'Oilskin of the Balize', s: 'back', cls: 'drifter', q: 3, sfx: 'hawk' }] },
  grandpelican: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'Pelican-Feather Cape', s: 'back', cls: 'hexer', q: 2, sfx: 'whirlwind' }, { n: 'Beak-Pouch Satchel', s: 'waist', cls: 'drifter', q: 2, sfx: 'hawk' }] },
  ramcaptain: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'Ram-Iron Bracers', s: 'wrist', cls: 'warden', q: 2, sfx: 'grit' }, { n: 'Drowned Captain\'s Spyglass', s: 'trinket', cls: 'gunslinger', q: 2, sfx: 'rattler' }] },
  oldrouge: { q: 2, ilb: 3, drops: 1, items: [
    { n: 'Old Rouge\'s Pelt', s: 'shoulders', cls: 'drifter', q: 2, sfx: 'sidewinder' }, { n: 'Red Wolf Fang', s: 'neck', cls: 'lamplighter', q: 2, sfx: 'preacher' }] },
};

// ---------------- quests ----------------
const at = (x, z) => ({ x, z, map: M });
const QUESTS = {
  nola_delta: { n: 'Below the City', giver: 'nola_harbor', lvl: 15, req: [], at: at(-72, -222.5), fin: true,
    text: 'Ships coming up from the Gulf tell me the dead walk the levee below the forts, gunrunners fly a pirate flag over Fort Jackson, and the river at the Head of Passes runs backwards some nights. The parish sheriff asked the city for help, and the city is asking you. Take the train down the west bank to Pointe a la Hache and see Sheriff Ronquillo.',
    obj: [{ k: 'talk', npc: 'dr_sheriff', n: 1, d: 'Speak with Sheriff Ronquillo at Pointe a la Hache' }], xp: 2400, money: 600, done: '' },
  dr_coons: { n: 'Raiders in the Grove', giver: 'dr_grower', lvl: 15, req: [], at: at(-45, -290),
    text: 'Raccoons the size of hounds come out of the marsh at night, climb my trees and strip them, and they bit my picker\'s arm to the bone. They den along the levee north of the house. Kill ten of them before there is not an orange left on the coast.',
    obj: [{ k: 'kill', mobs: ['grovecoon'], n: 10, d: 'Giant Grove Raccoons' }], xp: 3000, money: 700, gear: 'wrist', done: 'Ten! The pickers will go back out tomorrow. Take a sack of oranges with you, at least.' },
  dr_oranges: { n: 'Plaquemines Oranges', giver: 'dr_grower', lvl: 15, req: [], at: at(-45, -288),
    text: 'The steamer for the city leaves on Thursday, and half my crop is still lying under the trees where the raccoons knocked it down. Gather eight crates from the grove north of the house and bring them to the packing shed. A good crop pays off the mortgage.',
    obj: [{ k: 'pick', item: 'drorange', n: 8, d: 'Crates of Oranges' }], xp: 2800, money: 700, done: 'Eight crates. Smell them. The city pays a dollar a crate for those, and it will get its money\'s worth.' },
  dr_leeches: { n: 'Leeches on the Reef', giver: 'dr_oyster', lvl: 15, req: [], at: at(-185, -225),
    text: 'Leeches as long as my arm have come into the oyster reefs west of the landing. They bore through the shells and suck the oysters dry, and they will go for a man\'s legs too. Wade out and kill ten before they kill my reefs.',
    obj: [{ k: 'kill', mobs: ['reefleech'], n: 10, d: 'Oyster Reef Leeches' }], xp: 3000, money: 700, gear: 'feet', done: 'Ten. The reefs will come back in a season. Come eat oysters with my family on Sunday.' },
  dr_drowned: { n: 'The Crevasse Dead', giver: 'dr_priest', lvl: 16, req: [], at: at(-65, -80),
    text: 'In April the river broke the levee south of town and poured through the gap into the marsh. It took people from their beds. Now they climb out of the crevasse at night and walk toward the houses they lived in. They are our people. Give eight of them rest, as gently as you can.',
    obj: [{ k: 'kill', mobs: ['crevdrowned'], n: 8, d: 'Crevasse Drowned laid to rest' }], xp: 3200, money: 800, gear: 'hands', done: 'Eight. I knew most of their names. I will say them all at Mass on Sunday.' },
  dr_haunts: { n: 'The House at Belair', giver: 'dr_morel', lvl: 16, req: [], at: at(-55, -128),
    text: 'The family who owned the Belair house drowned in it, and they will not leave. They walk the porch at night, and when my sons go to plant the front field they throw things and scream that it is their land. It was. It is mine now, bought and paid for. Put eight of them out.',
    obj: [{ k: 'kill', mobs: ['belairhaunt'], n: 8, d: 'Belair Haunts' }], xp: 3200, money: 800, gear: 'legs', done: 'Eight. My boys planted the front field today and nobody screamed at them. Thank you.' },
  dr_deed: { n: 'The Deed Book', giver: 'dr_morel', lvl: 16, req: [], at: at(-55, -128),
    text: 'Somebody broke into the courthouse in the flood and tore the pages out of the deed book, my pages and my neighbours\'. The haunts at Belair carry them around, as if tearing them up could make the land theirs again. Bring me six pages and the sheriff will sew them back in.',
    obj: [{ k: 'drop', mobs: ['belairhaunt'], ch: 0.6, item: 'Deed Book Page', n: 6, d: 'Deed Book Pages' }], xp: 3000, money: 800, done: 'Narcisse Morel, Belair tract, three hundred arpents, paid in full. My name, in the parish book. Thank you.' },
  dr_ferry: { n: 'Across the River', giver: 'dr_sheriff', lvl: 16, req: [], at: at(170, -170.5), fin: true,
    text: 'The ferryman\'s cable broke in the flood, so we lashed flatboats together bank to bank below the courthouse and you can walk across. Do not try to swim it. On the far side, out in the marsh, the Isleno trappers have a camp. Tio Andres Molero sent word that the levee on that side is coming apart. Go and see him.',
    obj: [{ k: 'talk', npc: 'dr_trapper', n: 1, d: 'Find Tio Andres at the Isleno camp across the river' }], xp: 2400, money: 600, done: '' },
  dr_muskrats: { n: 'Muskrats in the Levee', giver: 'dr_trapper', lvl: 16, req: [], at: at(80, -125),
    text: 'Muskrats are our living: we trap them all winter for their fur. But these ones have grown big as dogs, and they dig into the east levee so deep that it is going to give way like the west one did. Then the river takes our camp. Kill ten along the levee.',
    obj: [{ k: 'kill', mobs: ['leveerat'], n: 10, d: 'Levee Muskrats' }], xp: 3200, money: 800, gear: 'waist', done: 'Ten. And their pelts are good ones! The levee will hold this year. I will put you in a decima.' },
  dr_heirs: { n: 'The Baratarian Heirs', giver: 'dr_sheriff', lvl: 17, req: [], at: at(-90, -20),
    text: 'Gunrunners have taken Fort Jackson, down the west bank. They fly a pirate flag, call themselves Lafitte\'s heirs, and sell rifles to anybody with money, the White League included. They are hard men behind good walls. Take friends and break six of them.',
    obj: [{ k: 'kill', mobs: ['baratarian'], n: 6, d: 'Baratarian Heirs' }], xp: 3600, money: 900, gear: 'shoulders', gq: 3, done: 'Six. The rest will be watching the river now instead of the levee road. Their leader is still in that fort.' },
  dr_petitlafitte: { n: 'Le Petit Lafitte', giver: 'dr_sheriff', lvl: 18, req: ['dr_heirs'], at: at(-85, -12),
    text: 'Their leader calls himself Le Petit Lafitte and swears Jean Lafitte was his grandfather. I doubt it. He holds the gate of Fort Jackson with two pistols and a cutlass, and he has never been taken. Take a posse and bring his career to an end.',
    obj: [{ k: 'kill', mobs: ['petitlafitte'], n: 1, d: 'Le Petit Lafitte' }], xp: 4200, money: 1600, gq: 3, done: 'Lafitte\'s grandson. Well. His real name was Alcide Plauche and he was from Thibodaux. I will write that on his warrant.' },
  dr_pilottown: { n: 'Down to Pilottown', giver: 'dr_sheriff', lvl: 17, req: [], at: at(30, 80.5), fin: true,
    text: 'The bar pilots at the Head of Passes see everything that comes up the river and everything that comes out of it. Captain Gaudet wrote that the mudlumps are moving. Cross on the ferry flats, follow the east levee past Fort St. Philip, and go and see him at Pilottown.',
    obj: [{ k: 'talk', npc: 'dr_pilot', n: 1, d: 'Find Captain Gaudet at the Bar Pilots\' Station in Pilottown' }], xp: 2400, money: 600, done: '' },
  dr_mudlumps: { n: 'Mudlumps', giver: 'dr_pilot', lvl: 18, req: [], at: at(-70, 220),
    text: 'Mudlumps are islands of clay the river pushes up out of the bottom, overnight, with gas bubbling out of them. This year something crawls out of them too. The ground between Southwest Pass and South Pass is thick with them. Wade the bar at the mouth of South Pass at low water and kill eight.',
    obj: [{ k: 'kill', mobs: ['mudcrawler'], n: 8, d: 'Mudlump Crawlers' }], xp: 3600, money: 900, gear: 'head', done: 'Eight. And the soundings at South Pass came back deeper this morning. Something down there was holding the bar up.' },
  dr_mudking: { n: 'The Mudlump King', giver: 'dr_pilot', lvl: 19, req: ['dr_mudlumps'], at: at(-75, 255),
    text: 'The biggest mudlump rose last week near the mouth, taller than a house, and it walks. The pilots call it the Mudlump King. Every ship that tries the passes now goes aground in front of it. Take a posse and break it back into mud.',
    obj: [{ k: 'kill', mobs: ['mudlumpking'], n: 1, d: 'The Mudlump King' }], xp: 4600, money: 1800, gq: 3, done: 'Mud again. The pilots will bring a ship through tonight. I will be on it, and I will buy you a drink after.' },
  dr_willow: { n: 'Willow Mattresses', giver: 'dr_engineer', lvl: 18, req: [], at: at(18, 212),
    text: 'We build the jetties out of willow mattresses, woven mats of willow sunk with stone, one on top of another. The crew bundled eight and left them up the bank of South Pass when the dead came out of the wreck. Fetch them in so we can sink them on the next tide.',
    obj: [{ k: 'pick', item: 'drwillow', n: 8, d: 'Willow Mattress Bundles' }], xp: 3200, money: 900, done: 'Eight. Mr. Eads will have his channel. Twenty-six feet over the bar, mark my words.' },
  dr_wreck: { n: 'The Belle of the Balize', giver: 'dr_engineer', lvl: 18, req: [], at: at(20, 195),
    text: 'The steamboat Belle of the Balize blew her boilers at the head of South Pass last spring and burned to the waterline. Her deckhands were scalded to death, and now they come up out of the wreck at night still burning, and my crews will not work. Lay eight of them down.',
    obj: [{ k: 'kill', mobs: ['scaldeddead'], n: 8, d: 'Scalded Deckhands' }], xp: 3800, money: 950, gear: 'chest', done: 'Eight. My crews will go back to the mats. It was the owners who would not pay for good boilers, you know. The deckhands paid for it.' },
  dr_balize: { n: 'The Old Balize', giver: 'dr_keeper', lvl: 19, req: [], at: at(190, 215),
    text: 'The old Balize was the pilot station at the mouth of the river for a hundred years, until the river moved its mouth and left it in the marsh. Now the river is coming back for it. Brown shapes rise out of the water there at night and walk upriver. Go east of Pass a Loutre and scatter eight of them.',
    obj: [{ k: 'kill', mobs: ['riverwraith'], n: 8, d: 'River Wraiths' }], xp: 3800, money: 950, gear: 'feet', done: 'Eight. But my light shows the water at the Balize standing higher than the Gulf. That is not possible. Something is gathering.' },
  dr_father: { n: 'The Father of Waters', giver: 'dr_keeper', lvl: 20, req: ['dr_balize'], at: at(225, 254),
    text: 'The old people called the river the Father of Waters. Every flood, every crevasse, every boat it ever drowned, it remembers. At the Balize it is taking a shape, and when it walks it will tear out every levee between here and Baton Rouge. No posse can stand against it alone. Gather every rider in the delta and meet it at the Balize.',
    obj: [{ k: 'kill', mobs: ['fatherofwaters'], n: 1, d: 'The Father of Waters' }], xp: 6000, money: 3000, gq: 4, done: 'The water at the Balize has gone back down. The river is only a river again. I will keep the light tonight, and every night.' },
};
const ORDER = ['nola_delta', 'dr_coons', 'dr_oranges', 'dr_leeches', 'dr_drowned', 'dr_haunts', 'dr_deed', 'dr_ferry', 'dr_muskrats', 'dr_heirs',
  'dr_petitlafitte', 'dr_pilottown', 'dr_mudlumps', 'dr_mudking', 'dr_willow', 'dr_wreck', 'dr_balize', 'dr_father'];
D.DR_QUESTS = ORDER.slice();

// ---------------- the region ----------------
const giverFaction = {}; for (const q of Object.values(QUESTS)) if (q.giver.indexOf('nola_') !== 0) giverFaction[q.giver] = 'deltafolk';
// which side of the passes a spot is on: 0 west of Southwest Pass, 1 between it and South Pass, 2 between South Pass and Pass a Loutre, 3 east
const side = (x, z, P) => (P[0] - HOP[0]) * (z - HOP[1]) - (P[1] - HOP[1]) * (x - HOP[0]);
const wedge = (x, z) => PASSES.filter(P => side(x, z, P) < 0).length;
W.DR_WEDGE = wedge;
const passName = (x, z) => { const pa = passAt(x, z); return pa[0] < PW + 4 && z > HOPZ - 4 ? PASSES[pa[2]][2] + (barK(pa[1]) > 0.5 ? ' Bar' : '') : null; };
W.defineRegion({
  id: M, n: 'The Delta Ruins', home: 'Pointe a la Hache', state: 'Louisiana', personage: 'lawman', lvl: [15, 20], third: true, lon: -89.5, lat: 29.35,
  sky: { hor: 0xe2dcc8, top: 0x6a90b0, sun: 0xfff0c8, k: 0.45 }, noDust: true,
  height: W.deltaHeight, buildings: W.DR_BUILDINGS, streets: STREETS,
  start: { x: -85, z: -215 }, grave: { x: -40, z: -252 }, rail: { x: -85, z: -215, npc: 'dr_station' },
  labels: [['Pointe a la Hache', -55, -242], ['The Mississippi', rivX(-150) + 6, -150], ['Belair', -55, -170], ['The Crevasse', -80, -95], ['Isleno Camp', 170, -195], ['Fort Jackson', -85, -15],
    ['Fort St. Philip', 95, -15], ['Pilottown', 45, 60], ['Head of Passes', HOP[0], HOPZ + 14], ['The Mudlumps', -75, 230], ['South Pass Jetties', 20, 270], ['The Old Balize', 220, 210], ['Gulf of Mexico', 0, 320], ['Barataria Marsh', -260, -40], ['Breton Marsh', 260, -60]],
  area(x, z) {
    if (Math.hypot(x + 55, z + 215) < 48) return 'Pointe a la Hache';
    if (Math.hypot(x - 45, z - 88) < 44) return 'Pilottown';
    if (z > gulfZ(x) - 4) return 'Gulf of Mexico';
    if (riverD(x, z) < RW + 2) return Math.abs(z - FERRY) < 5 ? 'The Ferry Flats' : Math.abs(z - CHAIN) < 5 ? 'The Hulk Chain' : 'The Mississippi';
    const pn = passName(x, z); if (pn) return pn;
    if (W.contestedAt(M, x, z)) return 'Fort St. Philip';
    if (crevK(x, z) > 0.5) return 'The Crevasse';
    if (Math.hypot(x + 85, z - 10) < 34) return 'Fort Jackson';
    if (Math.hypot(x + 55, z + 145) < 26) return 'Belair';
    if (Math.hypot(x + 40, z + 285) < 30) return 'Fontenelle Grove';
    if (Math.hypot(x - 170, z + 170) < 26) return 'Isleno Camp';
    if (Math.hypot(x - 220, z - 240) < 34) return 'The Old Balize';
    if (Math.hypot(x - 35, z - 225) < 40) return 'South Pass Jetties';
    if (z > HOPZ) { const w = wedge(x, z); if (w === 1) return 'The Mudlumps'; if (w === 2) return 'Between the Passes'; }
    if (W.DR_LEVEEK(x, z) < 0.3) return x < rivX(Math.min(z, HOPZ)) ? 'Barataria Marsh' : 'Breton Marsh';
    return x < rivX(Math.min(z, HOPZ)) ? 'The West Bank' : 'The East Bank';
  },
  npcs: NPCS, trainers: TRAINERS, mobs: MOBS, named: NAMED,
  spawns: [['grovecoon', -45, -295, 18, 8], ['grovecoon', -70, -315, 10, 3],
    ['reefleech', -185, -225, 20, 8], ['reefleech', -175, -170, 12, 3],
    ['leveerat', 80, -125, 18, 7], ['leveerat', 95, -75, 10, 3],
    ['crevdrowned', -70, -80, 14, 7], ['crevdrowned', -105, -78, 8, 3],
    ['belairhaunt', -55, -128, 12, 7], ['belairhaunt', -82, -150, 8, 3],
    ['baratarian', -95, -24, 12, 6], ['baratarian', -116, 12, 8, 2], ['petitlafitte', -85, -12, 2, 1],
    ['mudcrawler', -70, 220, 16, 8], ['mudcrawler', -45, 190, 8, 3], ['mudlumpking', -75, 255, 2, 1],
    ['scaldeddead', 20, 195, 10, 7], ['scaldeddead', 15, 175, 6, 2],
    ['riverwraith', 190, 215, 14, 8], ['riverwraith', 175, 180, 8, 3], ['fatherofwaters', 225, 254, 2, 1],
    ['grandpelican', -230, -80, 4, 1], ['ramcaptain', -52, 60, 4, 1], ['oldrouge', 250, 120, 4, 1]],
  picks: { drorange: { hint: 'A crate of Plaquemines oranges, knocked down by the raccoons. Mme. Fontenelle wants it.' }, drwillow: { hint: 'A bundle of woven willow, ready to sink as a jetty mattress. Mr. Quint wants it.' } },
  pickups: [['drorange', -45, -290, 16, 10, 'Crate of Oranges'], ['drwillow', 18, 212, 9, 10, 'Willow Mattress Bundle']],
  nodes: [['sage', -100, -280, 40, 4], ['sage', 90, -40, 40, 4], ['copper', -120, -20, 20, 3], ['silver', 60, 200, 20, 3], ['ghost', -70, -80, 18, 3], ['ghost', 190, 215, 18, 3]],
  quests: QUESTS, order: ORDER,
  explore: [['Pointe a la Hache', -55, -215, 30], ['Belair', -55, -145, 20], ['The Crevasse', -75, -80, 18], ['Isleno Camp', 170, -170, 16], ['Fort Jackson', -85, 10, 24],
    ['Fort St. Philip', ST_PHILIP[0], ST_PHILIP[1], 24], ['Pilottown', 45, 88, 26], ['Head of Passes Light', W.DR_LIGHT[0], W.DR_LIGHT[1], 14], ['South Pass Jetties', 35, 240, 18], ['The Old Balize', 220, 240, 22]],
  mailboxes: [{ x: -32, z: -212 }, { x: 48, z: 84 }], forge: { x: -92, z: -198, n: 'Pointe a la Hache forge' },
  rails: [[M, 'nola', 15]],
  repairers: ['dr_smith', 'dr_smith2'],
  svc: { dr_store: ['vendor'], dr_inn: ['vendor'], dr_station: ['travel'], dr_post: ['bank'], dr_smith: ['vendor'], dr_smith2: ['vendor'], dr_mentor: ['trainer'] },
  notes: { dr_store: 'General store: tonics, coffee, sells your junk', dr_inn: 'Boarding house: food and drink', dr_station: 'Rail to New Orleans', dr_post: 'Post office and mailbox',
    dr_smith: 'Repairs your gear', dr_smith2: 'Repairs your gear', dr_mentor: 'Trains every Calling', dr_sheriff: 'Quartermaster, Delta Folk goods' },
  factions: { deltafolk: { n: 'The Delta Folk', d: 'The orange growers and freedmen farmers of Pointe a la Hache, the Isleno trappers, the Dalmatian oystermen and the bar pilots of Pilottown. Friendly or better opens Sheriff Ronquillo\'s goods.', qm: 'dr_sheriff', start: 0 } },
  giverFaction,
  killRep: { grovecoon: [['deltafolk', 3]], reefleech: [['deltafolk', 3]], leveerat: [['deltafolk', 3]], crevdrowned: [['deltafolk', 5]], belairhaunt: [['deltafolk', 5]], baratarian: [['deltafolk', 12]], mudcrawler: [['deltafolk', 5]], scaldeddead: [['deltafolk', 5]], riverwraith: [['deltafolk', 5]],
    petitlafitte: [['deltafolk', 160]], mudlumpking: [['deltafolk', 200]], fatherofwaters: [['deltafolk', 400]], grandpelican: [['deltafolk', 50]], ramcaptain: [['deltafolk', 50]], oldrouge: [['deltafolk', 50]] },
  factionGoods: { deltafolk: [[4, 'back', 2, 17, 'Oysterman\'s Oilskin', 3000], [5, 'trinket', 2, 18, 'Decima Medallion', 4200], [6, 'weapon', 3, 20, 'Parish Sheriff\'s Shotgun', 9000], [6, 'chest', 3, 20, 'Bar Pilot\'s Pea Coat', 9000]] },
  questRep: { dr_petitlafitte: 500, dr_mudking: 600, dr_father: 1000 },
});
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qdelta', 1, 'Head of Passes', 'Complete every quest in the Delta Ruins.', 25, 1, ch => D.DR_QUESTS.every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_delta', 2, 'Down the River', 'Visit Pointe a la Hache, Belair, the Crevasse, the Isleno Camp, Fort Jackson, Fort St. Philip, Pilottown, the Head of Passes Light, the South Pass Jetties and the Old Balize.', 15, 10,
    ch => D.EXPLORE.filter(X => X[4] === M && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['wb_fatherofwaters', 3, 'Only a River', 'Help defeat the Father of Waters, the world boss of the Delta Ruins.', 25, 1, 'wboss:fatherofwaters']);
  add(['rares_delta', 3, 'Delta Legends', 'Defeat the three rare creatures of the Delta Ruins: Le Grand Pelican, the Captain of the Ram and Old Rouge.', 15, 3,
    ch => ['grandpelican', 'ramcaptain', 'oldrouge'].filter(m => ch.ach && ch.ach.c && ch.ach.c['kill:' + m]).length]);
}

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
