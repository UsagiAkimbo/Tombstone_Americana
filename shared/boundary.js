// SUNDOWN REACH - 0.46: the Boundary Waters, the Settler's third zone (levels 15 to 20), the canoe country on the British
// border, reached by the train to Duluth and the stage up the Vermilion Trail from Minneapolis. Deep cold lakes you can't
// swim, joined by portage trails over granite, under white and red pine. Winston City on Lake Vermilion, the camp the gold
// rush of '65 left behind (levels 15 to 17), with the Bois Forte families' rice camp on the shore, claim jumpers, the
// shades of the men who died in the shafts, and the drowned canoe brigade at Curtain Falls (the elite area); Basswood
// House, the old fur post on the border lakes (levels 17 to 20), with the whiskey runners of Lac la Croix and Marcel Lavoie;
// Prairie Portage between the lakes, contested ground; and Soudan Hill, where the iron in the ground has stood up and
// walks (the world boss).
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise;
const M = 'boundary';

// ---------------- the ground ----------------
// the lakes: [x, z, half width, half depth, name]; deep and cold, with a wadeable rocky shelf along every shore
const LAKES = [[-50, 110, 165, 42, 'Lake Vermilion'], [-10, -140, 150, 46, 'Basswood Lake'], [-235, -10, 48, 34, 'Crooked Lake'], [120, 20, 55, 30, 'Knife Lake'], [-20, 0, 40, 24, 'Sucker Lake']];
const RICE = [[-140, 140, 20], [125, 44, 14]];          // wild rice beds: shallow bays where the rice grows
const HILL = [232, -62];                                 // Soudan Hill
const PORTAGE = [-20, -58, 30];                          // Prairie Portage, between Sucker Lake and Basswood Lake
const TRAILS = [[[-60, 205], [60, 195], [150, 170], [200, 100], [205, 40], [200, -30], [175, -100], [160, -200], [80, -232], [20, -232]],
  [[-100, 215], [-200, 200], [-245, 120], [-235, 60], [-172, 38], [-165, -50], [-188, -150], [-170, -215], [-60, -232]],
  [[-20, -30], [-20, -88]], [[160, -40], [200, -55], [232, -62]]];
W.BD_LAKES = LAKES; W.BD_RICE = RICE; W.BD_HILL = HILL; W.BD_PORTAGE = PORTAGE; W.BD_TRAILS = TRAILS;
W.BD_WATER = 1.0;
const lakeIn = (x, z, L) => (1 - Math.hypot((x - L[0]) / L[2], (z - L[1]) / L[3]) - noise(x / 25, z / 25) * 0.05) * Math.min(L[2], L[3]);   // distance inside the shore
W.BD_LAKEIN = (x, z) => Math.max(...LAKES.map(L => lakeIn(x, z, L)));
const HUBS = [[-60, 215, 50, 4.2], [20, -235, 48, 4.2], [-130, 172, 14, 4.0], [160, -38, 14, 5.4], [-250, -90, 20, 4.6], [-200, -270, 24, 4.4]];
W.boundaryHeight = function (x, z) {
  let h = 4.6 + 2.0 * noise(x / 60, z / 60) + 0.6 * noise(x / 15 + 2, z / 15);
  h += 3.2 * Math.max(0, noise(x / 34 + 9, z / 34 - 4) - 0.25);                 // granite knobs
  const dh = Math.hypot(x - HILL[0], z - HILL[1]); h += 10 * ss(85, 30, dh); h += (h > 14 ? (15.5 - h) * ss(18, 8, dh) : 0);   // Soudan Hill, flat on top
  for (const t of HUBS) h += (t[3] - h) * ss(t[2], t[2] * 0.6, Math.hypot(x - t[0], z - t[1]));
  // the lakes: a low rocky shore, a shelf of shallow water, then deep
  const d = W.BD_LAKEIN(x, z);
  if (d > -14) { h += (1.7 - h) * ss(-14, 0, d); h += (0.45 - h) * ss(0, 2, d); h += (-4.5 - h) * ss(5, 12, d); }
  for (const r of RICE) { const k = ss(r[2], r[2] * 0.6, Math.hypot(x - r[0], z - r[1])); if (h < 0.35) h += (0.35 - h) * k; }
  return h;
};
W.NOSWIM[M] = -1.5;
(W.CONTESTED = W.CONTESTED || {})[M] = [{ n: 'Prairie Portage', x: PORTAGE[0], z: PORTAGE[1], r: PORTAGE[2] }];

// ---------------- the settlements ----------------
const WINSTON = [
  [-100, 199, 16, 12, 7, 'store', 'Vermilion Outfitters', 's'],
  [-60, 199, 16, 12, 7, 'frame', 'Recorder of Claims', 's'],
  [-20, 199, 16, 12, 7, 'inn', 'Gold Strike House', 's'],
  [-100, 231, 14, 12, 6, 'smithy', 'Winston Smithy', 'n'],
  [-60, 231, 14, 12, 6, 'cabin', 'Post Office', 'n'],
  [-20, 231, 14, 12, 6, 'cabin', 'Camp Doctor', 'n'],
  [-140, 215, 14, 10, 5, 'shed', 'Vermilion Trail Stage', 'e'],
  [-130, 168, 10, 8, 4, 'cabin', 'Defoe Family Camp', 's'],
  [20, 240, 12, 10, 5, 'shed', 'Assay Shed', 'w'],
  [-160, 250, 10, 8, 5, 'cabin', '', 's'], [10, 196, 10, 8, 5, 'cabin', '', 's'], [-180, 236, 10, 8, 5, 'cabin', '', 'n'],
];
const BASSWOOD = [
  [-20, -251, 16, 12, 7, 'store', 'Basswood House Trade Store', 's'],
  [20, -251, 18, 12, 8, 'frame', 'Factor\'s House', 's'],
  [60, -251, 16, 12, 7, 'inn', 'Voyageurs\' Hall', 's'],
  [-20, -219, 14, 12, 6, 'smithy', 'Post Smithy', 'n'],
  [20, -219, 14, 12, 6, 'cabin', 'Guides\' Lodge', 'n'],
  [60, -219, 16, 12, 6, 'shed', 'Canoe House', 'n'],
  [160, -40, 12, 10, 5, 'cabin', 'State Survey Camp', 's'],
  [-200, -270, 16, 10, 5, 'ruin', 'Runners\' Camp', 's'],
];
W.BD_BUILDINGS = WINSTON.concat(BASSWOOD);
const STREETS = [{ x0: -125, x1: 5, z0: 211, z1: 219 }, { x0: -45, x1: 85, z0: -239, z1: -231 }];

// ---------------- people ----------------
const NPCS = [
  // Winston City, Lake Vermilion
  { id: 'bd_recorder', n: 'Mr. Horace Pratt', t: 'Recorder of Claims', x: -60, z: 207.5, ry: Math.PI, col: 0x2a2a30, hat: 0x18181e, look: 'bowler', quest: true, lvl: 35,
    hello: 'Eighteen sixty-five, three hundred men came up the trail for Vermilion gold. Most went home with nothing but frostbite. The ones who stayed record their claims with me, and lately somebody else is recording them first.' },
  { id: 'bd_store', sex: 'f', n: 'Mrs. Ingrid Haugen', t: 'Vermilion Outfitters', x: -100, z: 207.5, ry: Math.PI, col: 0x5a3a3a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 35,
    hello: 'Flour, pork, shot, blankets, pans for the creek. Everything comes up the Vermilion Trail by wagon, so everything costs what it costs.' },
  { id: 'bd_inn', n: 'Olaf Brekke', t: 'Gold Strike House', x: -20, z: 207.5, ry: Math.PI, col: 0x4a3a2a, hat: 0x2a2018, vendor: true, lvl: 35,
    hello: 'Pea soup, walleye, coffee that would float a horseshoe. Sit by the stove. Nobody here talks about the old shafts after dark.' },
  { id: 'bd_post', sex: 'f', n: 'Miss Clara Dunne', t: 'Postmistress', x: -60, z: 222.5, ry: 0, col: 0x3a3a4a, hat: null, look: 'bonnet', lvl: 35, talk: 'The mail comes up with the stage twice a month, and the box is out front.' },
  { id: 'bd_smith', n: 'Torvald Lien', t: 'Winston Smithy', x: -100, z: 222.5, ry: 0, col: 0x3a2a22, hat: null, vendor: true, lvl: 35, hello: 'Picks, gads, sledge heads, and your gear when you need it. Put it on the anvil.' },
  { id: 'bd_doctor', n: 'Dr. Asa Whitlock', t: 'Camp Doctor', x: -20, z: 222.5, ry: 0, col: 0x22222a, hat: 0x141418, look: 'tophat', quest: true, lvl: 35,
    hello: 'I set broken legs, I pull teeth, and twice this month I have been called to a man who swears the dead from the old shafts sat on his bunk all night with their lamps lit.' },
  { id: 'bd_station', n: 'Walt Kincaid', t: 'Vermilion Trail Stage', x: -130.5, z: 215, ry: Math.PI / 2, col: 0x2d3e5a, hat: 0x1a2436, look: 'cap', quest: true, lvl: 35,
    hello: 'Duluth by the trail, then the cars to Minneapolis. Eighty miles of corduroy road and mosquitoes. I make it in two days when the bridges hold.' },
  { id: 'bd_elder', sex: 'f', n: 'Mrs. Rose Defoe', t: 'Defoe Family Camp', x: -130, z: 174.5, ry: Math.PI, col: 0x4a3a2a, hat: null, look: 'bonnet', quest: true, lvl: 35,
    hello: 'My family has harvested rice on this lake since before there was a Minnesota. We trade with the store, we guide for the surveyors, and we know every portage from here to Rainy Lake. Sit. You want something, or you are lost?' },
  // Basswood House, on the border lakes
  { id: 'bd_factor', n: 'Mr. Duncan Ross', t: 'Factor, Basswood House', x: 20, z: -242.5, ry: Math.PI, col: 0x3a2a22, hat: 0x1a1410, look: 'furcap', quest: true, lvl: 35,
    hello: 'The beaver trade is half what it was, but the brigades still come through every spring, and the post still feeds anyone who walks in out of the bush. The border is the middle of the lake, and neither crown minds much which side you stand on.' },
  { id: 'bd_trader', sex: 'f', n: 'Josette Morrison', t: 'Basswood House Trade Store', x: -20, z: -242.5, ry: Math.PI, col: 0x5a2a2a, hat: null, look: 'bonnet', vendor: true, quest: true, lvl: 35,
    hello: 'Blankets, kettles, traps, powder, tea. I keep the books in English and French, and my mother\'s people keep the prices honest.' },
  { id: 'bd_hall', n: 'Antoine Bisson', t: 'Voyageurs\' Hall', x: 60, z: -242.5, ry: Math.PI, col: 0x7a2a22, hat: 0x2a2a2a, look: 'furcap', vendor: true, lvl: 35,
    hello: 'Pemmican, galette, and a song if you stay. Every man in a brigade paddles fifteen hours a day and carries two packs over every portage. They eat like it.' },
  { id: 'bd_smith2', n: 'Hamish Gunn', t: 'Post Smithy', x: -20, z: -227.5, ry: 0, col: 0x3a2a22, hat: null, vendor: true, lvl: 35, hello: 'Trap springs and kettle bails, mostly. Give me your gear and I\'ll see what the bush did to it.' },
  { id: 'bd_guide', n: 'Joe Morrison', t: 'Guides\' Lodge', x: 20, z: -227.5, ry: 0, col: 0x3a3a2a, hat: 0x2a2a1a, quest: true, lvl: 35,
    hello: 'My sister keeps the store, I take the canoes out. Surveyors, prospectors, the odd fool who wants to see the falls. Lately what I mostly see is whiskey kegs going places they shouldn\'t.' },
  { id: 'bd_post2', n: 'Ewan MacLeod', t: 'Post Clerk', x: 60, z: -227.5, ry: 0, col: 0x3a3a4a, hat: 0x22222a, lvl: 35, talk: 'Mail goes out with the brigades and comes back with them. The box is by the store.' },
  { id: 'bd_surveyor', n: 'Professor Alden Marsh', t: 'State Geological Survey', x: 160, z: -32.5, ry: Math.PI, col: 0x4a4a3a, hat: 0x2a2a1a, look: 'bowler', quest: true, lvl: 35,
    hello: 'There is more iron in Soudan Hill than in all of Pennsylvania. I would stake my reputation on it. But my compass has been pointing at the hill no matter which way I hold it, and last night the hill moved.' },
];
const TRAINERS = [{ id: 'bd_mentor', n: 'Captain Nils Ekberg', t: 'Mentor of Every Calling', x: -80, z: 222.5, ry: 0, col: 0x2a3a4a, hat: 0x1a2430, lvl: 35,
  hello: 'I was a sergeant at Fort Snelling and a prospector here, and I was better at the first. I\'ll teach you any Calling. This country teaches the rest.' }];

// ---------------- monsters ----------------
const MOBS = {
  bd_timberwolf: { n: 'Border Timber Wolf', kind: 'beast', lvl: [15, 16], model: 'wolf', col: 0x5a5650, scale: 1.05, speed: 1.1, atk: 2.3, social: 12, aggro: 12 },
  bd_jumper: { n: 'Vermilion Claim Jumper', kind: 'human', lvl: [15, 16], model: 'human', col: 0x4a3a2a, hat: 0x2a2018, kerchief: 0x7a2a1a, ranged: 20, speed: 1.0, atk: 2.3, social: 12, aggro: 12 },
  bd_shade: { n: 'Shade of the Old Shafts', kind: 'undead', lvl: [16, 17], model: 'wraith', col: 0x8a8070, glow: 0xffd070, ranged: 20, speed: 1.0, atk: 2.4, social: 10, aggro: 12, school: 'shadow' },
  bd_voyageur: { n: 'Drowned Voyageur', kind: 'undead', lvl: [17, 18], model: 'human', col: 0x3a4a5a, hat: 0x8a1a1a, kerchief: 0x2a4a8a, hunch: true, elite: true, speed: 1.0, atk: 2.5, social: 14, aggro: 14 },
  bd_runner: { n: 'Whiskey Runner', kind: 'human', lvl: [18, 19], model: 'human', col: 0x3a3028, hat: 0x1a1410, kerchief: 0x5a4a2a, ranged: 20, speed: 1.0, atk: 2.5, social: 14, aggro: 13 },
  bd_orewalker: { n: 'Ore Walker', kind: 'undead', lvl: [18, 19], model: 'human', col: 0x6a3a2a, hat: null, hunch: true, scale: 1.3, speed: 0.9, atk: 2.6, social: 12, aggro: 12 },
  bd_spark: { n: 'Compass Spark', kind: 'undead', lvl: [19, 19], model: 'wraith', col: 0x8090a0, glow: 0xa0c0ff, ranged: 22, speed: 1.15, atk: 2.5, social: 10, aggro: 13, school: 'shadow' },
  bd_pierre: { n: 'Le Grand Pierre', kind: 'undead', lvl: [18, 18], model: 'human', col: 0x2a3a4a, hat: 0xa01a1a, kerchief: 0xe0c040, glow: 0x80c0e0, elite: true, scale: 1.45, speed: 1.0, atk: 2.5, social: 18, aggro: 18, named: true },
  bd_lavoie: { n: 'Marcel Lavoie', kind: 'human', lvl: [19, 19], model: 'human', col: 0x2a2018, hat: 0x101010, kerchief: 0x8a6a2a, ranged: 24, elite: true, scale: 1.35, speed: 1.0, atk: 2.6, social: 18, aggro: 18, named: true },
  bd_colossus: { n: 'The Soudan Colossus', kind: 'undead', lvl: [20, 20], model: 'human', col: 0x5a2a20, hat: null, hunch: true, glow: 0xff6030, elite: true, boss: true, wboss: true, scale: 5.0, hpMul: 36, speed: 0.9, atk: 2.6, social: 0, aggro: 24, named: true,
    rise: 'Every compass in the Boundary Waters swings east at once. On Soudan Hill the red rock tears itself out of the ground and stands up. The Soudan Colossus walks again.' },
  // rare creatures
  bd_threetoes: { n: 'Old Three-Toes', kind: 'beast', lvl: [16, 16], model: 'wolf', col: 0xc8c4b8, scale: 1.7, speed: 1.15, atk: 2.4, social: 4, aggro: 10, named: true, rare: true },
  bd_hodag: { n: 'The Hodag', kind: 'beast', lvl: [17, 17], model: 'gator', col: 0x2a2a20, scale: 1.6, speed: 1.05, atk: 2.5, social: 4, aggro: 10, named: true, rare: true },
  bd_lostprospector: { n: 'The Lost Prospector', kind: 'undead', lvl: [19, 19], model: 'wraith', col: 0xc0a050, glow: 0xffe080, scale: 1.5, ranged: 22, speed: 1.1, atk: 2.5, social: 4, aggro: 12, named: true, rare: true, school: 'shadow' },
};
const NAMED = {
  bd_pierre: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'Le Grand Pierre\'s Sash', s: 'waist', cls: 'drifter', q: 2, sfx: 'hawk' }, { n: 'Brigade Steersman\'s Paddle', s: 'weapon', cls: 'warden', q: 2, sfx: 'buffalo' },
    { n: 'Red Toque of the Falls', s: 'head', cls: 'lamplighter', q: 2, sfx: 'preacher' }, { n: 'Drowned Man\'s Tumpline', s: 'back', cls: 'gunslinger', q: 2, sfx: 'rattler' }] },
  bd_lavoie: { q: 2, ilb: 3, drops: 2, items: [
    { n: 'Lavoie\'s Smuggling Coat', s: 'chest', cls: 'drifter', q: 2, sfx: 'sidewinder' }, { n: 'Keg-Breaker Axe', s: 'weapon', cls: 'warden', q: 2, sfx: 'buffalo' },
    { n: 'Runner\'s Pocket Pistol', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' }, { n: 'Border Lantern', s: 'weapon', cls: 'lamplighter', q: 2, sfx: 'preacher' },
    { n: 'Two-Crown Signet', s: 'finger', cls: 'hexer', q: 2, sfx: 'prophet' }, { n: 'Oiled Canvas Leggings', s: 'legs', cls: 'drifter', q: 2, sfx: 'hawk' }] },
  bd_colossus: { q: 3, ilb: 4, drops: 2, items: [
    { n: 'Lodestone Heart', s: 'trinket', cls: 'hexer', q: 3, sfx: 'prophet' }, { n: 'Soudan Ore Maul', s: 'weapon', cls: 'warden', q: 3, sfx: 'buffalo' },
    { n: 'True North Lantern', s: 'weapon', cls: 'lamplighter', q: 3, sfx: 'prophet' }, { n: 'Magnetite Twin Hatchets', s: 'weapon', cls: 'drifter', q: 3, sfx: 'sidewinder' },
    { n: 'Iron Range Repeater', s: 'weapon', cls: 'gunslinger', q: 3, sfx: 'rattler' }, { n: 'Mantle of Red Rock', s: 'shoulders', cls: 'hexer', q: 3, sfx: 'whirlwind' },
    { n: 'Colossus Gorget', s: 'neck', cls: 'warden', q: 3, sfx: 'bulwark' }, { n: 'Hematite-Studded Cloak', s: 'back', cls: 'drifter', q: 3, sfx: 'hawk' }] },
  bd_threetoes: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'Three-Toes Pelt Mantle', s: 'shoulders', cls: 'drifter', q: 2, sfx: 'hawk' }, { n: 'Grey Wolf Fang', s: 'neck', cls: 'warden', q: 2, sfx: 'grit' }] },
  bd_hodag: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'Hodag-Hide Gauntlets', s: 'hands', cls: 'gunslinger', q: 2, sfx: 'rattler' }, { n: 'Horn of the Hodag', s: 'trinket', cls: 'hexer', q: 2, sfx: 'whirlwind' }] },
  bd_lostprospector: { q: 2, ilb: 3, drops: 1, items: [
    { n: 'The Prospector\'s Last Lamp', s: 'offhand', cls: 'lamplighter', q: 2, sfx: 'preacher' }, { n: 'Fool\'s Gold Ring', s: 'finger', cls: 'drifter', q: 2, sfx: 'sidewinder' }] },
};

// ---------------- quests ----------------
const at = (x, z) => ({ x, z, map: M });
const QUESTS = {
  mpls_boundary: { n: 'The Boundary Waters', giver: 'mpls_exch', lvl: 15, req: [], at: at(-130, 174.5), fin: true,
    text: 'The Chamber has money in the north: gold claims on Lake Vermilion, a fur post on the border, and a state survey that swears there is iron enough up there to build a nation. Lately the reports read like ghost stories. Take the cars to Duluth and the stage up the Vermilion Trail. At Winston City, ask for Mrs. Defoe. Her family knows that country better than any map we own.',
    obj: [{ k: 'talk', npc: 'bd_elder', n: 1, d: 'Speak with Mrs. Defoe at her family\'s camp by Winston City' }], xp: 2400, money: 600, done: '' },
  bd_wolves: { n: 'Wolves at the Woodpile', giver: 'bd_store', lvl: 15, req: [], at: at(120, 240),
    text: 'The timber wolves up here don\'t run from a man, and this winter they came right into camp. They took two of the stage horses and they follow the woodcutters home. They den in the pines east of town. Kill ten, and I\'ll stop sleeping with a rifle.',
    obj: [{ k: 'kill', mobs: ['bd_timberwolf'], n: 10, d: 'Border Timber Wolves' }], xp: 3000, money: 700, gear: 'wrist', done: 'Ten. The woodcutters will be glad, and so will what\'s left of the stage horses.' },
  bd_rice: { n: 'Manoomin', giver: 'bd_elder', lvl: 15, req: [], at: at(-140, 140),
    text: 'The rice is ready in the bay below our camp. The claim jumpers shot at my nephews when they went out to knock it, so we are short of hands. Wade out where it grows and bring me eight bundles. Mind the edge of the shelf. Past it the lake is deep and cold enough to stop your heart.',
    obj: [{ k: 'pick', item: 'bd_rice', n: 8, d: 'Bundles of Wild Rice' }], xp: 2800, money: 700, done: 'Good rice. We will parch it tonight, and you will eat some before you go.' },
  bd_jumpers: { n: 'Jumped Claims', giver: 'bd_recorder', lvl: 15, req: [], at: at(-220, 250),
    text: 'A gang out of Duluth has moved onto the creek claims west of town. They pull up the stakes, burn the cabins, and dare the owners to come back. The law is a hundred miles away, which is the point. Run eight of them off for good.',
    obj: [{ k: 'kill', mobs: ['bd_jumper'], n: 8, d: 'Vermilion Claim Jumpers' }], xp: 3000, money: 750, gear: 'legs', done: 'Eight. The creek men can go back to panning. I\'ll write it in the book as a change of ownership.' },
  bd_deeds: { n: 'Forged Paper', giver: 'bd_recorder', lvl: 16, req: [], at: at(-220, 250),
    text: 'The jumpers carry deeds with my seal on them, forged so well I nearly believed them myself. If those papers reach the land office in Duluth, the claims are theirs by law. Bring me five and I will burn them in my stove.',
    obj: [{ k: 'drop', mobs: ['bd_jumper'], ch: 0.6, item: 'Forged Claim Deed', n: 5, d: 'Forged Claim Deeds' }], xp: 3000, money: 800, done: 'Five. My own signature, near enough. Into the stove with them.' },
  bd_shades: { n: 'Lamps in the Shafts', giver: 'bd_doctor', lvl: 16, req: [], at: at(40, 300),
    text: 'In the winter of \'66 a shaft at the old diggings south of town caved in on nine men, and nobody dug them out. Now lights come up out of the ground at night, and the men who see them don\'t sleep afterwards, or eat. I can\'t cure that with a tonic. Go down to the diggings and put out eight of those lamps.',
    obj: [{ k: 'kill', mobs: ['bd_shade'], n: 8, d: 'Shades of the Old Shafts' }], xp: 3200, money: 800, gear: 'hands', done: 'Eight. Maybe now the others will rest too. I\'ll ask the recorder to put up a stone with their names.' },
  bd_brigade: { n: 'The Drowned Brigade', giver: 'bd_elder', lvl: 17, req: [], at: at(-250, -85),
    text: 'Forty years ago a fur brigade tried to run Curtain Falls instead of carrying around them, and three canoes went over. My grandfather helped pull out the ones he could find. The rest are still in the river, and now they climb out and drown anyone who walks the portage. They are strong. Take friends, go north past Crooked Lake, and send six back to the water.',
    obj: [{ k: 'kill', mobs: ['bd_voyageur'], n: 6, d: 'Drowned Voyageurs' }], xp: 3600, money: 900, gear: 'shoulders', gq: 3, done: 'Six. My grandfather would be glad. He always said they deserved a rest, even if they were fools to run that water.' },
  bd_pierre: { n: 'Le Grand Pierre', giver: 'bd_elder', lvl: 18, req: ['bd_brigade'], at: at(-255, -100),
    text: 'The brigade\'s guide was a giant called Le Grand Pierre, who carried three packs on every portage and sang the whole way. It was his choice to run the falls. He still stands at the top of Curtain Falls, singing, and the others will not lie still while he does. Take a posse and end his song.',
    obj: [{ k: 'kill', mobs: ['bd_pierre'], n: 1, d: 'Le Grand Pierre' }], xp: 4200, money: 1600, gq: 3, done: 'The falls are quiet. Only water now. Thank you.' },
  bd_north: { n: 'To Basswood House', giver: 'bd_elder', lvl: 17, req: [], at: at(20, -242.5), fin: true,
    text: 'North of here, on the border lakes, is the old fur post at Basswood House. Mr. Ross keeps it, and my cousins guide out of it. Take the portage trail around the east end of Vermilion, past Knife Lake, and stay out of the deep water. Tell Mr. Ross that Rose sent you.',
    obj: [{ k: 'talk', npc: 'bd_factor', n: 1, d: 'Find Mr. Ross, the factor at Basswood House' }], xp: 2400, money: 600, done: '' },
  bd_packs: { n: 'Packs on the Portage', giver: 'bd_factor', lvl: 17, req: [], at: at(178, -140),
    text: 'A brigade came over the east portage last week with something on its heels, and the men dropped their packs and ran for the post. Ninety pounds of fur in every pack, and they are lying in the bush along the trail. Bring me eight before the porcupines eat the straps.',
    obj: [{ k: 'pick', item: 'bd_furpack', n: 8, d: 'Fur Packs' }], xp: 3200, money: 900, done: 'Eight packs, every one. The brigade will be ashamed of themselves, which will do them good.' },
  bd_runners: { n: 'Whiskey on the Border', giver: 'bd_guide', lvl: 18, req: [], at: at(-200, -260),
    text: 'Runners from across the line have a camp on Lac la Croix, northwest of here. They trade whiskey cut with tobacco and pepper and worse for furs, guns, anything, and men die of it. The band council asked the factor to put a stop to it, and the factor asked me. Break up eight of them.',
    obj: [{ k: 'kill', mobs: ['bd_runner'], n: 8, d: 'Whiskey Runners' }], xp: 3600, money: 900, gear: 'head', done: 'Eight. The council will hear about it tonight, and they will be pleased.' },
  bd_kegs: { n: 'Pour It Out', giver: 'bd_guide', lvl: 18, req: [], at: at(-200, -260),
    text: 'Every keg those runners carry is somebody\'s funeral. Smash what you can at their camp and bring me six of the bungs, so I can show the council it was done and not just said.',
    obj: [{ k: 'drop', mobs: ['bd_runner'], ch: 0.6, item: 'Whiskey Keg Bung', n: 6, d: 'Whiskey Keg Bungs' }], xp: 3400, money: 900, done: 'Six. The fish in Lac la Croix will be drunk for a week. Better them.' },
  bd_lavoie: { n: 'Marcel Lavoie', giver: 'bd_guide', lvl: 19, req: ['bd_runners'], at: at(-215, -285),
    text: 'The runners work for Marcel Lavoie, who has been thrown out of every post from Grand Portage to Fort Frances. He keeps the camp on Lac la Croix himself, with his best guns around him. He will not go quietly. Take a posse.',
    obj: [{ k: 'kill', mobs: ['bd_lavoie'], n: 1, d: 'Marcel Lavoie' }], xp: 4600, money: 1800, gq: 3, done: 'Lavoie. The council will want to thank you themselves. Go see them when you can. They mean it.' },
  bd_survey: { n: 'The Survey Camp', giver: 'bd_factor', lvl: 18, req: [], at: at(160, -32.5), fin: true,
    text: 'There is a state geologist camped below Soudan Hill, east of Knife Lake, a Professor Marsh. He sent a runner here for a guard and a bottle of laudanum, in that order. Go and see what is wrong with him.',
    obj: [{ k: 'talk', npc: 'bd_surveyor', n: 1, d: 'Find Professor Marsh at the State Survey Camp below Soudan Hill' }], xp: 2400, money: 600, done: '' },
  bd_walkers: { n: 'Walking Ore', giver: 'bd_surveyor', lvl: 19, req: [], at: at(200, -130),
    text: 'Lumps of red ore the size of men are climbing out of the hillside and walking. They knocked my tent flat and carried off my hammers. I am a scientist. I do not believe this. But I would like you to break eight of them before they carry off the rest of the camp.',
    obj: [{ k: 'kill', mobs: ['bd_orewalker'], n: 8, d: 'Ore Walkers' }], xp: 3800, money: 950, gear: 'chest', done: 'Eight. Look at this cross-section: pure hematite. Sixty percent iron, at least. If it would only stay in the ground.' },
  bd_lodestones: { n: 'Samples', giver: 'bd_surveyor', lvl: 19, req: [], at: at(200, -130),
    text: 'In the middle of each of those walking lumps is a core of lodestone, natural magnet. Bring me six cores. The Survey needs samples, and I need to understand what is holding them together.',
    obj: [{ k: 'drop', mobs: ['bd_orewalker'], ch: 0.6, item: 'Lodestone Core', n: 6, d: 'Lodestone Cores' }], xp: 3600, money: 950, done: 'Six. They all point at the top of the hill. Every one of them.' },
  bd_sparks: { n: 'True North', giver: 'bd_surveyor', lvl: 19, req: [], at: at(275, -95),
    text: 'Blue sparks rise from the hill at night and drift like snow, and every compass near them spins. They are gathering on the far side of the hill. Whatever is in that hill is calling them home. Scatter eight before they finish gathering.',
    obj: [{ k: 'kill', mobs: ['bd_spark'], n: 8, d: 'Compass Sparks' }], xp: 3800, money: 950, gear: 'feet', done: 'Eight. My compass found north for almost a minute afterwards. Then it went back to the hill.' },
  bd_colossus: { n: 'The Soudan Colossus', giver: 'bd_surveyor', lvl: 20, req: ['bd_sparks'], at: at(232, -66),
    text: 'All the iron in Soudan Hill has stood up in one piece. It is the size of a church, and it is walking. If it comes down off the hill it will flatten the post and every camp on the lakes. No posse can stop it alone. Gather every rider in the Boundary Waters and meet it on the hilltop.',
    obj: [{ k: 'kill', mobs: ['bd_colossus'], n: 1, d: 'The Soudan Colossus' }], xp: 6000, money: 3000, gq: 4, done: 'It is ore again. A mountain of ore, lying on its back on the hilltop. Someday men will dig it out with steam shovels and never know. I will write a very careful report.' },
};
const ORDER = ['mpls_boundary', 'bd_wolves', 'bd_rice', 'bd_jumpers', 'bd_deeds', 'bd_shades', 'bd_brigade', 'bd_pierre', 'bd_north',
  'bd_packs', 'bd_runners', 'bd_kegs', 'bd_lavoie', 'bd_survey', 'bd_walkers', 'bd_lodestones', 'bd_sparks', 'bd_colossus'];
D.BD_QUESTS = ORDER.slice();

// ---------------- the region ----------------
const giverFaction = {}; for (const q of Object.values(QUESTS)) if (q.giver.indexOf('mpls_') !== 0) giverFaction[q.giver] = 'borderfolk';
const inLake = (x, z, i) => lakeIn(x, z, LAKES[i]) > 0;
W.defineRegion({
  id: M, n: 'The Boundary Waters', home: 'Winston City', state: 'Minnesota', personage: 'settler', lvl: [15, 20], third: true, lon: -91.9, lat: 48.0,
  sky: { hor: 0xdfe4e4, top: 0x4a7aa8, sun: 0xfff0d8, k: 0.4 }, noDust: true,
  height: W.boundaryHeight, buildings: W.BD_BUILDINGS, streets: STREETS,
  start: { x: -126, z: 215 }, grave: { x: -40, z: 262 }, rail: { x: -126, z: 215, npc: 'bd_station' },
  labels: [['Winston City', -60, 245], ['Lake Vermilion', -50, 110], ['Basswood Lake', -10, -140], ['Basswood House', 20, -270], ['Crooked Lake', -235, -10], ['Curtain Falls', -250, -110],
    ['Knife Lake', 120, 20], ['Sucker Lake', -20, 0], ['Prairie Portage', PORTAGE[0], PORTAGE[1]], ['Soudan Hill', HILL[0], HILL[1] - 30], ['Lac la Croix', -200, -300], ['Old Diggings', 40, 300], ['Canada', 120, -320]],
  area(x, z) {
    if (Math.hypot(x + 60, z - 215) < 46) return 'Winston City';
    if (Math.hypot(x - 20, z + 235) < 44) return 'Basswood House';
    for (let i = 0; i < LAKES.length; i++) if (inLake(x, z, i)) { if (i === 0 && RICE.some(r => Math.hypot(x - r[0], z - r[1]) < r[2])) return 'Rice Beds'; return LAKES[i][4]; }
    if (W.contestedAt(M, x, z)) return 'Prairie Portage';
    if (Math.hypot(x - HILL[0], z - HILL[1]) < 70) return 'Soudan Hill';
    if (Math.hypot(x + 250, z + 95) < 40) return 'Curtain Falls';
    if (Math.hypot(x + 200, z + 270) < 50) return 'Lac la Croix';
    if (Math.hypot(x - 40, z - 300) < 40) return 'Old Diggings';
    if (z < -190) return 'The Border Lakes';
    return z > 60 ? 'Vermilion Country' : 'The Portages';
  },
  npcs: NPCS, trainers: TRAINERS, mobs: MOBS, named: NAMED,
  spawns: [['bd_timberwolf', 120, 245, 22, 8], ['bd_timberwolf', 175, 205, 10, 3],
    ['bd_jumper', -220, 255, 20, 8], ['bd_jumper', -265, 195, 10, 3],
    ['bd_shade', 40, 300, 18, 8], ['bd_shade', 100, 300, 10, 3],
    ['bd_voyageur', -250, -85, 16, 6], ['bd_voyageur', -215, -115, 8, 2], ['bd_pierre', -255, -105, 2, 1],
    ['bd_runner', -200, -260, 18, 8], ['bd_runner', -140, -295, 10, 3], ['bd_lavoie', -215, -285, 2, 1],
    ['bd_orewalker', 200, -130, 18, 8], ['bd_orewalker', 270, -20, 10, 3],
    ['bd_spark', 280, -95, 14, 8], ['bd_spark', 230, -150, 8, 3], ['bd_colossus', 232, -66, 2, 1],
    ['bd_threetoes', 250, 280, 4, 1], ['bd_hodag', -295, 110, 4, 1], ['bd_lostprospector', 290, -250, 4, 1]],
  picks: { bd_rice: { hint: 'A bundle of wild rice, knocked into a canoe and tied. Mrs. Defoe wants it.' }, bd_furpack: { hint: 'A ninety-pound pack of beaver and marten, dropped on the portage. Mr. Ross wants it.' } },
  pickups: [['bd_rice', -140, 138, 12, 10, 'Bundle of Wild Rice'], ['bd_furpack', 180, -135, 26, 10, 'Fur Pack']],
  nodes: [['sage', -200, 150, 40, 4], ['sage', 80, -90, 50, 5], ['copper', 240, -30, 30, 4], ['silver', 40, 290, 24, 3], ['ghost', 40, 300, 18, 3], ['ghost', -250, -85, 18, 3]],
  quests: QUESTS, order: ORDER,
  explore: [['Winston City', -60, 215, 30], ['Rice Beds', RICE[0][0], RICE[0][1] + 18, 14], ['Old Diggings', 40, 300, 22], ['Curtain Falls', -255, -100, 20], ['Prairie Portage', PORTAGE[0], PORTAGE[1], 22],
    ['Basswood House', 20, -235, 30], ['Knife Lake', 200, 20, 18], ['Soudan Hill', HILL[0], HILL[1], 22], ['Lac la Croix', -200, -270, 22], ['The East Portage', 178, -130, 18]],
  mailboxes: [{ x: -80, z: 212 }, { x: -2, z: -238 }], forge: { x: -122, z: 240, n: 'Winston City forge' },
  rails: [[M, 'minneapolis', 15]],
  repairers: ['bd_smith', 'bd_smith2'],
  svc: { bd_store: ['vendor'], bd_inn: ['vendor'], bd_hall: ['vendor'], bd_trader: ['vendor'], bd_station: ['travel'], bd_post: ['bank'], bd_smith: ['vendor'], bd_smith2: ['vendor'], bd_mentor: ['trainer'] },
  notes: { bd_store: 'Outfitter: tonics, coffee, sells your junk', bd_inn: 'Boarding house: food and drink', bd_hall: 'Voyageurs\' hall: food and drink', bd_trader: 'Trade store: tonics, coffee, sells your junk',
    bd_station: 'Stage to Duluth and the cars to Minneapolis', bd_post: 'Post office and mailbox', bd_smith: 'Repairs your gear', bd_smith2: 'Repairs your gear', bd_mentor: 'Trains every Calling', bd_elder: 'Quartermaster, Border Lakes Folk goods' },
  factions: { borderfolk: { n: 'The Border Lakes Folk', d: 'The Bois Forte families on Lake Vermilion, the miners of Winston City, and the people of Basswood House. Friendly or better opens Mrs. Defoe\'s goods.', qm: 'bd_elder', start: 0 } },
  giverFaction,
  killRep: { bd_timberwolf: [['borderfolk', 3]], bd_jumper: [['borderfolk', 3]], bd_shade: [['borderfolk', 5]], bd_voyageur: [['borderfolk', 12]], bd_runner: [['borderfolk', 5]], bd_orewalker: [['borderfolk', 5]], bd_spark: [['borderfolk', 5]],
    bd_pierre: [['borderfolk', 160]], bd_lavoie: [['borderfolk', 200]], bd_colossus: [['borderfolk', 400]], bd_threetoes: [['borderfolk', 50]], bd_hodag: [['borderfolk', 50]], bd_lostprospector: [['borderfolk', 50]] },
  factionGoods: { borderfolk: [[4, 'back', 2, 17, 'Hudson\'s Bay Point Blanket', 3000], [5, 'feet', 2, 18, 'Beaded Moose-Hide Moccasins', 4200], [6, 'weapon', 3, 20, 'Guide\'s Long Rifle', 9000], [6, 'chest', 3, 20, 'Brigade Capote', 9000]] },
  questRep: { bd_pierre: 500, bd_lavoie: 600, bd_colossus: 1000 },
});
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qboundary', 1, 'Over the Height of Land', 'Complete every quest in the Boundary Waters.', 25, 1, ch => D.BD_QUESTS.every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_boundary', 2, 'Every Portage', 'Visit Winston City, the Rice Beds, the Old Diggings, Curtain Falls, Prairie Portage, Basswood House, Knife Lake, Soudan Hill, Lac la Croix and the East Portage.', 15, 10,
    ch => D.EXPLORE.filter(X => X[4] === M && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['wb_colossus', 3, 'Back in the Ground', 'Help defeat the Soudan Colossus, the world boss of the Boundary Waters.', 25, 1, 'wboss:bd_colossus']);
  add(['rares_boundary', 3, 'North Woods Legends', 'Defeat the three rare creatures of the Boundary Waters: Old Three-Toes, the Hodag and the Lost Prospector.', 15, 3,
    ch => ['bd_threetoes', 'bd_hodag', 'bd_lostprospector'].filter(m => ch.ach && ch.ach.c && ch.ach.c['kill:' + m]).length]);
}

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
