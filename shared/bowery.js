// SUNDOWN REACH - 0.44: the Bowery Below, the City Slicker's third zone (levels 15 to 20). The Rat King of Mulberry Bend
// was only the doorman: under lower Manhattan the tunnels open into a cavern as big as the city above, older than the
// Dutch. Grating Town, a shanty town of the lost under the Bowery sidewalk vaults, reached by Mr. Beach's secret pneumatic
// railway (levels 15 to 17); the Canal Street Sewer, too deep to wade, crossed on four brick bridges; the Collect, the
// pond the city filled in and forgot, still there in the dark with something in it (the world boss); the Rat Pit, a
// fighting ring where flagged riders settle things (contested ground); the Whyos' warren in the old Dutch smugglers'
// vaults (elites); the Tombs' undercroft, where the prisoners dig out; and the Caisson Camp under the East River, where
// the Brooklyn Bridge's caisson broke into the cavern and the sandhogs who died in it came back (levels 17 to 20).
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const M = 'bowery';

// ---------------- the cavern ----------------
const CEIL = 34, WALL = 300;
const canalX = (z) => 60 + 6 * Math.sin(z / 50);
const BRIDGES = [-170, -40, 90, 200];
const COLLECT = [-200, -110, 62], PIT = [-60, 80, 36];
const ROCKS = [[-150, 10, 28], [10, -60, 24], [160, -60, 30], [-230, 270, 40], [110, 150, 22], [-280, -20, 26]];
const PILLARS = [[-120, -170], [0, -200], [-20, 20], [-120, 150], [30, 260], [200, 40], [190, -220], [-260, 70], [-110, -40], [100, -250]];
W.BW_CEIL = CEIL; W.BW_WALL = WALL; W.BW_CANAL = canalX; W.BW_BRIDGES = BRIDGES; W.BW_COLLECT = COLLECT; W.BW_PIT = PIT; W.BW_ROCKS = ROCKS; W.BW_PILLARS = PILLARS;
W.BW_WATER = 0.3;
W.BW_BRIDGEK = (x, z) => { let k = 0; for (const bz of BRIDGES) k = Math.max(k, ss(5.2, 4.2, Math.abs(z - bz)) * ss(14, 10, Math.abs(x - canalX(bz)))); return k; };
W.BW_WALLK = (x, z) => ss(WALL - 6, WALL + 24, Math.max(Math.abs(x), Math.abs(z)) + noise(x / 30, z / 30) * 10);
const HUBS = [[-60, -235, 70, 1.6], [220, 110, 56, 1.6], [130, -170, 34, 1.6], [-60, 30, 22, 1.6]];
W.boweryHeight = function (x, z) {
  let h = 1.6 + 0.5 * noise(x / 26, z / 26) + 0.25 * noise(x / 7 + 3, z / 7);
  for (const t of HUBS) h += (t[3] - h) * ss(t[2], t[2] * 0.6, Math.hypot(x - t[0], z - t[1]));
  // the cavern walls, and the rock spurs that part it into chambers
  h += 40 * W.BW_WALLK(x, z);
  for (const r of ROCKS) h += 30 * ss(r[2], r[2] * 0.65, Math.hypot(x - r[0], z - r[1]) + noise(x / 12, z / 12) * 4);
  // the Rat Pit: a sunken fighting ring
  h -= 1.0 * ss(PIT[2] - 4, PIT[2] - 12, Math.hypot(x - PIT[0], z - PIT[1]));
  // the Collect, and the Canal Street Sewer: both too deep to wade
  const dc = Math.hypot(x - COLLECT[0], z - COLLECT[1]) + noise(x / 14, z / 14) * 6; h -= (h + 3.5) * ss(COLLECT[2], COLLECT[2] * 0.55, dc);
  const ds = Math.abs(x - canalX(z)); h -= (h + 3.2) * ss(9, 5, ds) * (1 - W.BW_BRIDGEK(x, z));
  return h;
};
W.NOSWIM[M] = -1.6;
(W.CONTESTED = W.CONTESTED || {})[M] = [{ n: 'The Rat Pit', x: PIT[0], z: PIT[1], r: PIT[2] }];

// ---------------- the buildings ----------------
const GRATING = [
  [-90, -238, 22, 14, 8, 'frame', 'Precinct Station', 's'],
  [-30, -238, 22, 14, 8, 'hotel', 'Grating Town Lodging', 's'],
  [-90, -202, 22, 14, 7, 'frame', 'Committee Rooms', 'n'],
  [-30, -202, 18, 14, 7, 'store', 'Undercity Gunsmith', 'n'],
  [-60, -272, 26, 10, 7, 'depot', 'Beach Pneumatic Transit', 's'],
  [-120, -222, 10, 8, 5, 'cabin', '', 'e'], [0, -222, 10, 8, 5, 'cabin', '', 'w'], [-110, -260, 10, 8, 5, 'shed', '', 's'], [-10, -260, 10, 8, 5, 'shed', '', 's'],
];
const PITB = [[-60, 22, 20, 12, 7, 'church', 'Mission of the Lost', 's']];
const TOMBS = [[130, -170, 34, 26, 10, 'cityhall', 'The Tombs Undercroft', 'n']];
const WARRENS = [[-250, 140, 30, 22, 10, 'ruin', 'The Whyo Warren', 's'], [-210, 170, 16, 12, 6, 'warehouse', '', 'w'], [-280, 175, 14, 12, 6, 'warehouse', '', 'e']];
const CAISSON = [
  [200, 94, 18, 12, 7, 'shed', 'Sandhogs\' Bunkhouse', 's'],
  [240, 94, 18, 12, 7, 'frame', 'Engineer\'s Office', 's'],
  [200, 126, 18, 12, 6, 'store', 'Company Store', 'n'],
  [240, 126, 16, 12, 6, 'smithy', 'Air-Lock Smithy', 'n'],
];
const MISC = [[-220, -250, 22, 14, 8, 'ruin', 'Tammany Vaults', 's'], [0, 160, 14, 12, 7, 'ruin', 'Old Engine House', 's'], [170, 236, 18, 10, 5, 'shed', 'The Crimps\' Drop', 'n']];
W.BW_BUILDINGS = GRATING.concat(PITB, TOMBS, WARRENS, CAISSON, MISC);
const STREETS = [{ x0: -110, x1: -10, z0: -224, z1: -216 }, { x0: -64, x1: -56, z0: -264, z1: -224 }, { x0: 182, x1: 258, z0: 106, z1: 114 }];
const OBST = [{ x0: -340, x1: -WALL - 4, z0: -340, z1: 340 }, { x0: WALL + 4, x1: 340, z0: -340, z1: 340 }, { x0: -340, x1: 340, z0: -340, z1: -WALL - 4 }, { x0: -340, x1: 340, z0: WALL + 4, z1: 340 }]
  .concat(ROCKS.map(r => ({ x0: r[0] - r[2] * 0.6, x1: r[0] + r[2] * 0.6, z0: r[1] - r[2] * 0.6, z1: r[1] + r[2] * 0.6 })))
  .concat(PILLARS.map(p => ({ x0: p[0] - 2.4, x1: p[0] + 2.4, z0: p[1] - 2.4, z1: p[1] + 2.4 })));

// ---------------- people ----------------
const NPCS = [
  // Grating Town
  { id: 'bw_inspector', n: 'Inspector Cornelius Vandermeer', t: 'Metropolitan Police', x: -90, z: -228.5, ry: Math.PI, col: 0x22304a, hat: 0x141a2a, look: 'cap', quest: true, lvl: 35,
    hello: 'Headquarters says this place does not exist, so I run a precinct that does not exist, with six men who have been dead to the city since the day they came down the stairs. Welcome to the Bowery Below.' },
  { id: 'bw_inn', sex: 'f', n: 'Mother Mandelbaum\'s Cousin Rose', t: 'Grating Town Lodging', x: -30, z: -228.5, ry: Math.PI, col: 0x5a2a3a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 35,
    hello: 'Two cents a night for a rope to lean on, five for a cot. Soup is free if you don\'t ask what\'s in it.' },
  { id: 'bw_post', n: 'Mr. Tobias Penny', t: 'Dead Letter Office', x: -60, z: -228.5, ry: Math.PI, col: 0x3a3a4a, hat: 0x22222a, lvl: 35, talk: 'Every letter the Post Office gives up on ends up down here, and I deliver them. Yours too. The box is by the lodging house.' },
  { id: 'bw_reformer', sex: 'f', n: 'Mrs. Harriet Stuyvesant', t: 'Committee of Seventy', x: -90, z: -211.5, ry: 0, col: 0x3a2a4a, hat: null, look: 'bonnet', quest: true, lvl: 35,
    hello: 'The Ring stole the courthouse, the parks and the water board, and when we went looking for the money we found the stairs. Boss Tweed\'s men have been bringing things down here for years. We mean to find out what.' },
  { id: 'bw_smith', n: 'Jakob Steinmetz', t: 'Undercity Gunsmith', x: -30, z: -211.5, ry: 0, col: 0x3a2a22, hat: 0x2a2018, vendor: true, lvl: 35, hello: 'Damp gets into everything down here. Powder, springs, men. Give me your gear and I\'ll dry it out.' },
  { id: 'bw_station', n: 'Mr. Alfred Ely Beach', t: 'Beach Pneumatic Transit', x: -60, z: -264.5, ry: Math.PI, col: 0x2d3e5a, hat: 0x1a2436, look: 'tophat', quest: true, lvl: 35,
    hello: 'One car, one tunnel, one great fan, and the finest ride in New York, sir. The city closed my railway, so I extended it. Nobody upstairs need know.' },
  { id: 'bw_missionary', n: 'Reverend Amos Whitcomb', t: 'Mission of the Lost', x: -60, z: 30.5, ry: Math.PI, col: 0x1e1e22, hat: 0x111114, quest: true, lvl: 35,
    hello: 'I preached in Five Points for twenty years and thought I had seen the bottom. Then I followed my flock down the stairs. The Lord is here too. He is just harder to see.' },
  { id: 'bw_warden', n: 'Keeper Abner Coyle', t: 'The Tombs', x: 130, z: -185.5, ry: 0, col: 0x2a2a34, hat: 0x18181e, look: 'cap', quest: true, lvl: 35,
    hello: 'The Tombs is built on the old Collect fill and it is sinking, cell by cell. The prisoners found that out before we did. They dig, and the floor gives, and down they come.' },
  { id: 'bw_surveyor', n: 'Mr. Ambrose Thorne', t: 'City Surveyor', x: -100, z: -150, ry: -Math.PI * 0.75, col: 0x3a3a3a, hat: 0x2a2a2a, look: 'bowler', quest: true, lvl: 35,
    hello: 'They filled the Collect Pond in 1811 and built Five Points on top of it. But you cannot bury water. Look at it. It has been waiting down here for sixty years.' },
  // the Caisson Camp
  { id: 'ss_inn', sex: 'f', n: 'Big Nora Flaherty', t: 'Sandhogs\' Bunkhouse', x: 200, z: 102.5, ry: Math.PI, col: 0x5a3a2a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 35,
    hello: 'Stew, bread and strong tea, and a bunk if you can sleep through the pumps. Mind your ears coming in through the air lock.' },
  { id: 'ss_engineer', sex: 'f', n: 'Miss Adelaide Farrington', t: 'Assistant Engineer', x: 240, z: 102.5, ry: Math.PI, col: 0x3a2a3a, hat: null, look: 'bonnet', quest: true, lvl: 35,
    hello: 'The chief is sick in bed with the caisson disease, so I run the works and carry his orders. The caisson broke through the riverbed into all this. The bridge will still stand. I will see that it does.' },
  { id: 'ss_foreman', n: 'Foreman Patrick Dwyer', t: 'Sandhog Foreman', x: 200, z: 117.5, ry: 0, col: 0x4a3a2a, hat: 0x2a2018, look: 'cap', quest: true, lvl: 35,
    hello: 'Two dollars a day for working under the river in the compressed air, and a man can come up the lock bent double and screaming. Good men. Some of them are still down in the breach. Some of them are still working.' },
  { id: 'ss_smith', n: 'Hans Roebling', t: 'Air-Lock Smithy', x: 240, z: 117.5, ry: 0, col: 0x3a2a22, hat: null, vendor: true, lvl: 35, hello: 'No relation. Everybody asks. Give me your gear.' },
];
const TRAINERS = [{ id: 'bw_mentor', n: 'Professor Ignatius Moss', t: 'Mentor of Every Calling', x: -75, z: -211.5, ry: 0, col: 0x2a2a3a, hat: 0x1a1a24, look: 'tophat', lvl: 35,
  hello: 'I taught at Columbia until I asked too many questions about what the gas company was digging. I\'ll teach you any Calling. Down here, you will need all of them.' }];

// ---------------- monsters ----------------
const MOBS = {
  bowerybhoy: { n: 'Bowery B\'hoy', kind: 'human', lvl: [15, 16], model: 'human', col: 0xa02a22, hat: 0x1a1a1a, kerchief: 0x2a2a2a, speed: 1.0, atk: 2.4, social: 14, aggro: 13 },
  wharfrat: { n: 'Sewer Rat', kind: 'beast', lvl: [15, 16], model: 'coyote', col: 0x3a342e, scale: 0.7, speed: 1.1, atk: 2.2, social: 12, aggro: 11 },
  tombsescapee: { n: 'Tombs Escapee', kind: 'human', lvl: [16, 17], model: 'human', col: 0x7a7a70, hat: null, hunch: true, speed: 1.05, atk: 2.4, social: 12, aggro: 13 },
  crimp: { n: 'Water Street Crimp', kind: 'human', lvl: [16, 17], model: 'human', col: 0x2a2a34, hat: 0x1a1a1a, kerchief: 0x3a5a6a, ranged: 20, speed: 1.0, atk: 2.4, social: 14, aggro: 13 },
  mudling: { n: 'Collect Mudling', kind: 'undead', lvl: [17, 18], model: 'wraith', col: 0x5a5038, ranged: 20, speed: 0.95, atk: 2.4, social: 10, aggro: 12, school: 'shadow' },
  whyo: { n: 'Whyo Gangster', kind: 'human', lvl: [17, 18], model: 'human', col: 0x1e1e24, hat: 0x0e0e12, kerchief: 0x8a1a1a, elite: true, speed: 1.0, atk: 2.4, social: 14, aggro: 14 },
  caissondead: { n: 'Caisson Dead', kind: 'undead', lvl: [18, 19], model: 'human', col: 0x4a5a6a, hat: 0x2a3a4a, hunch: true, speed: 0.95, atk: 2.5, social: 12, aggro: 13 },
  dandy: { n: 'Dandy Jack Danvers', kind: 'human', lvl: [18, 18], model: 'human', col: 0x2a2a3a, hat: 0x0a0a0a, kerchief: 0xd0b040, look: 'tophat', ranged: 24, elite: true, scale: 1.25, speed: 1.0, atk: 2.5, social: 18, aggro: 18, named: true },
  sandhog: { n: 'Big Mike Shea, the Drowned Sandhog', kind: 'undead', lvl: [19, 19], model: 'human', col: 0x3a4a5a, hat: 0x1a2a3a, hunch: true, elite: true, scale: 1.7, speed: 0.95, atk: 2.6, social: 18, aggro: 18, named: true },
  thecollect: { n: 'The Collect', kind: 'undead', lvl: [20, 20], model: 'wraith', col: 0x3a3a2a, glow: 0x90ff60, elite: true, boss: true, wboss: true, scale: 4.6, ranged: 26, hpMul: 36, speed: 0.9, atk: 2.6, social: 0, aggro: 24, named: true, school: 'shadow',
    rise: 'The water of the buried Collect Pond heaves, and something as big as a church climbs out of it.' },
  // rare creatures
  tammanytiger: { n: 'The Tammany Tiger', kind: 'beast', lvl: [16, 16], model: 'coyote', col: 0xd07a20, glow: 0xffd040, scale: 1.7, speed: 1.2, atk: 2.4, social: 4, aggro: 12, named: true, rare: true },
  ghostfireman: { n: 'The Ghost of Engine Thirty-Three', kind: 'undead', lvl: [17, 17], model: 'wraith', col: 0xc04020, glow: 0xff6020, scale: 1.6, ranged: 22, speed: 1.1, atk: 2.4, social: 4, aggro: 12, named: true, rare: true, school: 'fire' },
  ferryman: { n: 'The Collect Ferryman', kind: 'undead', lvl: [19, 19], model: 'wraith', col: 0x6080a0, glow: 0x80c0ff, scale: 1.7, ranged: 22, speed: 1.0, atk: 2.5, social: 4, aggro: 12, named: true, rare: true, school: 'shadow' },
};
const NAMED = {
  dandy: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'Dandy Jack\'s Silk Topper', s: 'head', cls: 'hexer', q: 2, sfx: 'prophet' }, { n: 'Whyo Brass Knuckles', s: 'weapon', cls: 'drifter', q: 2, sfx: 'sidewinder' },
    { n: 'Bowery Velvet Waistcoat', s: 'chest', cls: 'gunslinger', q: 2, sfx: 'rattler' }, { n: 'Gang Boss\'s Signet', s: 'finger', cls: 'warden', q: 2, sfx: 'grit' }] },
  sandhog: { q: 2, ilb: 3, drops: 2, items: [
    { n: 'Sandhog\'s Pressure Helm', s: 'head', cls: 'warden', q: 2, sfx: 'bulwark' }, { n: 'Caisson Shovel', s: 'weapon', cls: 'warden', q: 2, sfx: 'buffalo' },
    { n: 'Air-Lock Gauge', s: 'trinket', cls: 'lamplighter', q: 2, sfx: 'preacher' }, { n: 'Drowned Man\'s Oilskins', s: 'legs', cls: 'drifter', q: 2, sfx: 'hawk' },
    { n: 'Bridge-Wire Garrote', s: 'weapon', cls: 'hexer', q: 2, sfx: 'whirlwind' }, { n: 'Riverbed Rifle', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' }] },
  thecollect: { q: 3, ilb: 4, drops: 2, items: [
    { n: 'Heart of the Buried Pond', s: 'trinket', cls: 'hexer', q: 3, sfx: 'prophet' }, { n: 'Five Points Reaper', s: 'weapon', cls: 'warden', q: 3, sfx: 'buffalo' },
    { n: 'Collect-Water Lantern', s: 'weapon', cls: 'lamplighter', q: 3, sfx: 'prophet' }, { n: 'Mudlark\'s Twin Knives', s: 'weapon', cls: 'drifter', q: 3, sfx: 'sidewinder' },
    { n: 'Drowned Alderman\'s Revolver', s: 'weapon', cls: 'gunslinger', q: 3, sfx: 'rattler' }, { n: 'Pondweed Mantle', s: 'shoulders', cls: 'hexer', q: 3, sfx: 'whirlwind' },
    { n: 'Sunken Bell Gorget', s: 'neck', cls: 'warden', q: 3, sfx: 'bulwark' }, { n: 'Cloak of the Forgotten Fill', s: 'back', cls: 'drifter', q: 3, sfx: 'hawk' }] },
  tammanytiger: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'Tiger-Stripe Sash', s: 'waist', cls: 'gunslinger', q: 2, sfx: 'rattler' }, { n: 'Boss\'s Diamond Stickpin', s: 'neck', cls: 'hexer', q: 2, sfx: 'prophet' }] },
  ghostfireman: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'Fireman\'s Leather Helmet', s: 'head', cls: 'warden', q: 2, sfx: 'grit' }, { n: 'Speaking Trumpet', s: 'offhand', cls: 'lamplighter', q: 2, sfx: 'preacher' }] },
  ferryman: { q: 2, ilb: 3, drops: 1, items: [
    { n: 'Ferryman\'s Pole', s: 'weapon', cls: 'warden', q: 2, sfx: 'buffalo' }, { n: 'Coin for the Crossing', s: 'trinket', cls: 'drifter', q: 2, sfx: 'hawk' }] },
};

// ---------------- quests ----------------
const at = (x, z) => ({ x, z, map: M });
const QUESTS = {
  nyc_bowery: { n: 'The Bowery Below', giver: 'nyc_mayor', lvl: 15, req: [], at: at(-90, -228.5), fin: true,
    text: 'The Rat King was not the end of it. The sewer men say the tunnels under the Bowery open into something larger than the city, and three of my policemen went down and did not come back up. A Mr. Beach runs a secret railway beneath Broadway that goes there. Ride it and report to Inspector Vandermeer.',
    obj: [{ k: 'talk', npc: 'bw_inspector', n: 1, d: 'Report to Inspector Vandermeer in Grating Town' }], xp: 2400, money: 600, done: '' },
  bw_bhoys: { n: 'The B\'hoys of the Beer Vaults', giver: 'bw_inspector', lvl: 15, req: [], at: at(-40, -120),
    text: 'The Bowery B\'hoys have taken the old beer vaults south of town and charge a toll on everyone who passes. Red shirts, plug hats, soaped forelocks; you can\'t miss them. Clear ten of them out of the vaults.',
    obj: [{ k: 'kill', mobs: ['bowerybhoy'], n: 10, d: 'Bowery B\'hoys' }], xp: 3000, money: 700, gear: 'wrist', done: 'Ten. The rest will be back by Saturday. They always are. But the road is open.' },
  bw_ballots: { n: 'Stuffed Ballots', giver: 'bw_reformer', lvl: 15, req: [], at: at(-40, -120),
    text: 'The Ring\'s men carried ballot boxes down here after the last election, already stuffed, to swap in at the count. The B\'hoys guard them in the beer vaults. Bring me eight. With those boxes, we can put Tweed\'s men in the dock.',
    obj: [{ k: 'pick', item: 'ballotbox', n: 8, d: 'Stuffed Ballot Boxes' }], xp: 2800, money: 700, done: 'Three hundred votes in this one, and the precinct has ninety voters. Wonderful. Simply wonderful.' },
  bw_tombs: { n: 'The Sinking Prison', giver: 'bw_inspector', lvl: 16, req: [], at: at(130, -185.5), fin: true,
    text: 'The bottom of the Tombs has fallen into the cavern and the prisoners are walking out through the hole. Keeper Coyle is holding the breach with two men and a shotgun. Cross the sewer on the north bridge and find him.',
    obj: [{ k: 'talk', npc: 'bw_warden', n: 1, d: 'Find Keeper Coyle at the Tombs Undercroft' }], xp: 2400, money: 600, done: '' },
  bw_escapees: { n: 'Out Through the Floor', giver: 'bw_warden', lvl: 16, req: [], at: at(110, -110),
    text: 'Murderers, bank sneaks, river thieves: the whole lower tier of the Tombs. They are hiding in the tunnels south of here. Bring eight of them down. Dead or alive, the court will not know the difference.',
    obj: [{ k: 'kill', mobs: ['tombsescapee'], n: 8, d: 'Tombs Escapees' }], xp: 3000, money: 750, gear: 'hands', done: 'Eight. That leaves twenty-two, if I can count, which the warden says I can\'t.' },
  bw_keys: { n: 'Cell Keys', giver: 'bw_warden', lvl: 16, req: [], at: at(110, -110),
    text: 'Somebody inside sold the escapees a ring of cell keys, and every one of them has a copy. Take the keys off them, six will do, and I can find out which turnkey made them.',
    obj: [{ k: 'drop', mobs: ['tombsescapee'], ch: 0.6, item: 'Stolen Cell Key', n: 6, d: 'Stolen Cell Keys' }], xp: 2800, money: 750, done: 'Cut from a wax mold. Our own locksmith. I will see him in his own cell by supper.' },
  bw_mission: { n: 'The Mission of the Lost', giver: 'bw_inspector', lvl: 17, req: [], at: at(-60, 30.5), fin: true,
    text: 'Reverend Whitcomb keeps a mission on the edge of the Rat Pit, south of town. He hears everything, and he says the Whyos are gathering in the old Dutch vaults. Go and see him. Stay out of the Pit unless you mean to fight.',
    obj: [{ k: 'talk', npc: 'bw_missionary', n: 1, d: 'Find Reverend Whitcomb at the Mission of the Lost' }], xp: 2400, money: 600, done: '' },
  bw_whyos: { n: 'The Whyo Warren', giver: 'bw_missionary', lvl: 17, req: [], at: at(-250, 160),
    text: 'The Whyos are worse than any gang upstairs: they print a price list for a beating, an ear, a murder. They hold the old smugglers\' vaults to the west, and every one of them could take on three men. Bring friends and break six of them.',
    obj: [{ k: 'kill', mobs: ['whyo'], n: 6, d: 'Whyo Gangsters' }], xp: 3600, money: 900, gear: 'shoulders', gq: 3, done: 'Six! I will pray for them, and I will not pray very hard.' },
  bw_dandy: { n: 'Dandy Jack', giver: 'bw_missionary', lvl: 18, req: ['bw_whyos'], at: at(-250, 158),
    text: 'Dandy Jack Danvers leads the Whyos: a silk hat, a diamond in his tie, and a list of prices in his pocket. He holds court on the steps of the warren. Take a posse and end it. Bring me the list.',
    obj: [{ k: 'kill', mobs: ['dandy'], n: 1, d: 'Dandy Jack Danvers' }], xp: 4200, money: 1600, gq: 3, done: 'Ears, two dollars. Leg broke, nineteen. Doing the big job, one hundred and up. God have mercy on him.' },
  bw_mudlings: { n: 'What the Pond Remembers', giver: 'bw_surveyor', lvl: 17, req: [], at: at(-140, -80),
    text: 'Things walk out of the Collect at night: figures of black mud in the shapes of the people who drowned in it before it was filled. They are heading for the Tombs\' foundations. Put down eight of them before the whole prison comes through.',
    obj: [{ k: 'kill', mobs: ['mudling'], n: 8, d: 'Collect Mudlings' }], xp: 3400, money: 850, gear: 'legs', done: 'Eight. And yet the water is rising, a little every day. The pond wants its ground back.' },
  bw_collect: { n: 'The Collect', giver: 'bw_surveyor', lvl: 20, req: ['bw_mudlings'], at: at(-142, -110),
    text: 'The pond itself is waking. When it rises it will take the Tombs, Five Points and half of lower Manhattan with it. When it climbs out of the water, every rider in the Below must be there. No single posse will stop it. Gather everyone you can.',
    obj: [{ k: 'kill', mobs: ['thecollect'], n: 1, d: 'The Collect' }], xp: 6000, money: 3000, gq: 4, done: 'It is going back into the mud. The water is falling. Sixty years of the city\'s dead, laid to rest at last. The city will never know what you did. I will.' },
  bw_caisson: { n: 'Under the River', giver: 'bw_inspector', lvl: 17, req: [], at: at(200, 117.5), fin: true,
    text: 'Far to the east, under the East River, the Brooklyn Bridge caisson broke through into the cavern. The sandhogs have a camp there now, and their foreman says his dead men are still working. Go and see Foreman Dwyer.',
    obj: [{ k: 'talk', npc: 'ss_foreman', n: 1, d: 'Find Foreman Dwyer at the Caisson Camp' }], xp: 2400, money: 600, done: '' },
  ss_rats: { n: 'Rats in the Stores', giver: 'ss_inn', lvl: 16, req: [], at: at(90, 240),
    text: 'Sewer rats the size of terriers come up the Canal Street outfall and into my flour. Kill ten. Get them before they get the bread.',
    obj: [{ k: 'kill', mobs: ['wharfrat'], n: 10, d: 'Sewer Rats' }], xp: 2800, money: 700, gear: 'feet', done: 'Ten! There\'s pie tonight. No rats in it. Probably.' },
  ss_crimps: { n: 'The Crimps\' Drop', giver: 'ss_foreman', lvl: 17, req: [], at: at(170, 220),
    text: 'The crimps on Water Street drug sailors and drop them through a trap into the tunnels, then sell them to any ship short of hands. Last week they took two of my sandhogs. Go to the Drop south of camp and break eight of them.',
    obj: [{ k: 'kill', mobs: ['crimp'], n: 8, d: 'Water Street Crimps' }], xp: 3200, money: 800, gear: 'chest', done: 'Eight! And two of my boys came home. The rest are halfway to Shanghai.' },
  ss_papers: { n: 'Discharge Papers', giver: 'ss_foreman', lvl: 17, req: [], at: at(170, 220),
    text: 'A sailor without his discharge papers is any captain\'s slave. The crimps take the papers off every man they drop. Bring me six sets and the Seamen\'s Society will find the men they belong to.',
    obj: [{ k: 'drop', mobs: ['crimp'], ch: 0.6, item: 'Sailor\'s Discharge Papers', n: 6, d: 'Sailor\'s Discharge Papers' }], xp: 3000, money: 800, done: 'Six free men, once we find them. That\'s a good day\'s work, and better than mine.' },
  ss_wire: { n: 'Bad Wire', giver: 'ss_engineer', lvl: 18, req: [], at: at(255, 60),
    text: 'A contractor has been selling us rejected wire for the bridge cables, the same spools carted round the inspector\'s back and sold again. He hides them down here by the breach. Bring me six spools so I can prove it, before the cables are spun with it.',
    obj: [{ k: 'pick', item: 'wirespool', n: 6, d: 'Spools of Rejected Wire' }], xp: 3200, money: 900, done: 'Brittle as glass. The chief will have the contractor\'s hide. The bridge will stand, with more wire than it needs. I promised.' },
  ss_dead: { n: 'Still Working', giver: 'ss_engineer', lvl: 18, req: [], at: at(265, 20),
    text: 'When the caisson broke through, the river came in and drowned the men in the working chamber. They came back. They are still digging, at the breach east of camp, and they will dig until the tower falls. Lay eight of them to rest.',
    obj: [{ k: 'kill', mobs: ['caissondead'], n: 8, d: 'Caisson Dead laid to rest' }], xp: 3600, money: 900, gear: 'head', done: 'Eight. Mr. Dwyer knew most of them by name. He will want to see them buried properly.' },
  ss_sandhog: { n: 'Big Mike Shea', giver: 'ss_foreman', lvl: 19, req: ['ss_dead'], at: at(275, 0),
    text: 'Big Mike Shea was the strongest sandhog on the river and my friend. He drowned holding the air-lock door shut so the rest of us could get out. Now he leads the dead. Take a posse to the breach and let him rest.',
    obj: [{ k: 'kill', mobs: ['sandhog'], n: 1, d: 'Big Mike Shea' }], xp: 4600, money: 1800, gq: 3, done: 'Rest easy, Mike. You held the door. Every man in this camp is alive because you held the door.' },
};
const ORDER = ['nyc_bowery', 'bw_bhoys', 'bw_ballots', 'bw_tombs', 'bw_escapees', 'bw_keys', 'bw_mission', 'bw_whyos', 'bw_dandy', 'bw_mudlings', 'bw_collect',
  'bw_caisson', 'ss_rats', 'ss_crimps', 'ss_papers', 'ss_wire', 'ss_dead', 'ss_sandhog'];
D.BW_QUESTS = ORDER.slice();

// ---------------- the region ----------------
const giverFaction = {}; for (const q of Object.values(QUESTS)) if (q.giver.indexOf('nyc_') !== 0) giverFaction[q.giver] = 'seventy';
W.defineRegion({
  id: M, n: 'The Bowery Below', home: 'Grating Town', state: 'New York', personage: 'cityslicker', lvl: [15, 20], third: true, lon: -73.99, lat: 40.72,
  sky: { hor: 0x2a2620, top: 0x14120e, sun: 0xb09070, k: 0.9 }, noDust: true,
  under: { ceil: CEIL, fog: 0x15130f, near: 18, far: 120, sun: 0xb8a080, sunI: 0.55, hemi: 0.55, hemiCol: 0x9a8a72, ground: 0x2a2218 },
  height: W.boweryHeight, buildings: W.BW_BUILDINGS, streets: STREETS, obst: OBST,
  start: { x: -60, z: -258 }, grave: { x: -110, z: -240 }, rail: { x: -60, z: -258, npc: 'bw_station' },
  labels: [['Grating Town', -60, -250], ['The Collect', COLLECT[0], COLLECT[1]], ['Canal Street Sewer', canalX(-100) + 4, -100], ['The Rat Pit', PIT[0], PIT[1]], ['The Whyo Warren', -250, 190],
    ['The Tombs Undercroft', 130, -200], ['The Beer Vaults', -40, -140], ['Caisson Camp', 220, 80], ['The Caisson Breach', 265, 30], ['The Crimps\' Drop', 170, 250], ['Tammany Vaults', -220, -280]],
  area(x, z) {
    if (Math.hypot(x + 60, z + 235) < 62) return 'Grating Town';
    if (Math.hypot(x - 220, z - 110) < 50) return 'Caisson Camp';
    if (W.BW_BRIDGEK(x, z) > 0.5) return 'Canal Street Bridge';
    if (Math.abs(x - canalX(z)) < 10) return 'Canal Street Sewer';
    if (W.contestedAt(M, x, z)) return 'The Rat Pit';
    if (Math.hypot(x - COLLECT[0], z - COLLECT[1]) < COLLECT[2] + 6) return 'The Collect';
    if (Math.hypot(x + 250, z - 160) < 56) return 'The Whyo Warren';
    if (Math.hypot(x - 130, z + 160) < 50) return 'The Tombs Undercroft';
    if (Math.hypot(x - 265, z - 20) < 36) return 'The Caisson Breach';
    if (Math.hypot(x - 170, z - 230) < 40) return 'The Crimps\' Drop';
    if (Math.hypot(x + 40, z + 120) < 40) return 'The Beer Vaults';
    if (Math.hypot(x + 220, z + 250) < 34) return 'Tammany Vaults';
    if (Math.hypot(x, z - 160) < 30) return 'Old Engine House';
    return 'The Bowery Below';
  },
  npcs: NPCS, trainers: TRAINERS, mobs: MOBS, named: NAMED,
  spawns: [['bowerybhoy', -40, -120, 24, 8], ['bowerybhoy', -80, -90, 12, 3],
    ['tombsescapee', 110, -110, 22, 8], ['tombsescapee', 100, -220, 12, 3],
    ['mudling', -140, -80, 14, 6], ['mudling', -132, -150, 12, 4],
    ['whyo', -250, 160, 22, 6], ['whyo', -215, 140, 8, 2], ['dandy', -250, 158, 2, 1],
    ['wharfrat', 90, 240, 22, 8], ['wharfrat', 30, 210, 12, 3],
    ['crimp', 170, 220, 18, 8], ['crimp', 210, 260, 10, 3],
    ['caissondead', 265, 20, 18, 8], ['caissondead', 250, -30, 10, 3], ['sandhog', 275, 0, 2, 1],
    ['thecollect', -142, -110, 2, 1],
    ['tammanytiger', -220, -232, 4, 1], ['ghostfireman', 0, 180, 4, 1], ['ferryman', -150, -60, 4, 1]],
  picks: { ballotbox: { hint: 'A ballot box with its seal already broken and its slot already full. Mrs. Stuyvesant wants it.' }, wirespool: { hint: 'A spool of bridge wire stamped REJECTED, and stamped again over the top. Miss Farrington wants it.' } },
  pickups: [['ballotbox', -40, -120, 24, 10, 'Stuffed Ballot Box'], ['wirespool', 255, 60, 16, 8, 'Spool of Rejected Wire']],
  nodes: [['copper', -150, 40, 30, 3], ['silver', 150, -120, 30, 3], ['silver', -260, -40, 24, 2], ['ghost', -130, -70, 16, 3], ['ghost', 265, 20, 16, 2], ['ghost', -250, 160, 16, 2]],
  quests: QUESTS, order: ORDER,
  explore: [['Grating Town', -60, -235, 34], ['The Collect', -150, -110, 18], ['Canal Street Bridge', canalX(-40), -40, 10], ['The Rat Pit', PIT[0], PIT[1], 24], ['The Whyo Warren', -250, 160, 22],
    ['The Tombs Undercroft', 130, -170, 22], ['Caisson Camp', 220, 110, 28], ['The Caisson Breach', 265, 20, 20], ['Tammany Vaults', -220, -240, 16], ['Old Engine House', 0, 175, 14]],
  mailboxes: [{ x: -46, z: -228 }, { x: 214, z: 104 }], forge: { x: -12, z: -212, n: 'Grating Town forge' },
  rails: [[M, 'nyc', 15]],
  repairers: ['bw_smith', 'ss_smith'],
  svc: { bw_inn: ['vendor'], ss_inn: ['vendor'], bw_station: ['travel'], bw_post: ['bank'], bw_smith: ['vendor'], ss_smith: ['vendor'], bw_mentor: ['trainer'] },
  notes: { bw_inn: 'Lodging house: food and drink', ss_inn: 'Bunkhouse: food and drink', bw_station: 'Pneumatic railway to New York', bw_post: 'Post office and mailbox',
    bw_smith: 'Repairs your gear', ss_smith: 'Repairs your gear', bw_mentor: 'Trains every Calling', bw_reformer: 'Quartermaster, Committee of Seventy goods' },
  factions: { seventy: { n: 'The Committee of Seventy', d: 'The reformers, honest police, missionaries and sandhogs fighting the Ring and what lives under New York. Friendly or better opens Mrs. Stuyvesant\'s goods.', qm: 'bw_reformer', start: 0 } },
  giverFaction,
  killRep: { bowerybhoy: [['seventy', 4]], wharfrat: [['seventy', 3]], tombsescapee: [['seventy', 5]], crimp: [['seventy', 5]], mudling: [['seventy', 5]], whyo: [['seventy', 12]], caissondead: [['seventy', 5]],
    dandy: [['seventy', 160]], sandhog: [['seventy', 200]], thecollect: [['seventy', 400]], tammanytiger: [['seventy', 50]], ghostfireman: [['seventy', 50]], ferryman: [['seventy', 50]] },
  factionGoods: { seventy: [[4, 'back', 2, 17, 'Reformer\'s Inverness Cape', 3000], [5, 'trinket', 2, 18, 'Committee Seal', 4200], [6, 'weapon', 3, 20, 'Honest Policeman\'s Revolver', 9000], [6, 'chest', 3, 20, 'Sandhog\'s Leather Apron', 9000]] },
  questRep: { bw_dandy: 500, ss_sandhog: 600, bw_collect: 1000 },
});
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qbowery', 1, 'The City Beneath the City', 'Complete every quest in the Bowery Below.', 25, 1, ch => D.BW_QUESTS.every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_bowery', 2, 'Down the Stairs', 'Visit Grating Town, the Collect, the Canal Street Bridge, the Rat Pit, the Whyo Warren, the Tombs Undercroft, the Caisson Camp, the Caisson Breach, Tammany Vaults and the Old Engine House.', 15, 10,
    ch => D.EXPLORE.filter(X => X[4] === M && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['wb_collect', 3, 'Fill the Collect', 'Help defeat the Collect, the world boss of the Bowery Below.', 25, 1, 'wboss:thecollect']);
  add(['rares_bowery', 3, 'Legends of the Below', 'Defeat the three rare creatures of the Bowery Below: the Tammany Tiger, the Ghost of Engine Thirty-Three and the Collect Ferryman.', 15, 3,
    ch => ['tammanytiger', 'ghostfireman', 'ferryman'].filter(m => ch.ach && ch.ach.c && ch.ach.c['kill:' + m]).length]);
}

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
