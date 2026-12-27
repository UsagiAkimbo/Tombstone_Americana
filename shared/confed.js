// SUNDOWN REACH - 0.59: the Confederacy's own ground. A Confederate Soldier musters in at Camp Ellwood on Wilderness
// Run in Spotsylvania County, Virginia (levels 1 to 10), in the second-growth thickets where two armies fought blind in
// 1864 and the woods caught fire with the wounded still in them: the Rapidan and Germanna Ford, the Orange Turnpike and
// the Orange Plank Road, the ruins of Wilderness Tavern and Chancellorsville, Saunders Field and the Widow Tapp farm,
// the burning woods that never went out, the Mule Shoe and the Bloody Angle, and Spotsylvania Court House with its
// tavern, its church and the new narrow-gauge depot. Then Richmond, the Confederate capital (levels 10 to 13): the
// Capitol on Shockoe Hill and the Washington monument in its square, the gray White House on Clay Street, Broad Street
// and the Fredericksburg depot, Main Street rebuilt after the evacuation fire, the Tredegar Iron Works and Belle Isle
// in the James, Libby Prison on the canal, Church Hill and St. John's, Chimborazo's hospital and Hollywood Cemetery on
// its bluffs. Every rider of every Personage may serve the Confederacy; only the Confederate Soldier and the
// Lamplighter must.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const ss = W.ss, noise = W.noise, bump = W.WAR_BUMP, ridge = W.WAR_RIDGE, row = W.WAR_ROW;
const WD = 'wilderness', RIC = 'richmond';

// ================= the Wilderness: Spotsylvania County =================
const rapZ = (x) => -268 + 10 * Math.sin(x / 80), runX = (z) => -12 + 6 * Math.sin(z / 40);
const CAMP = [-54, -168], TAVERN = [60, -96], SAUNDERS = [-150, -78, 32], TAPP = [-160, 72, 30], CHANC = [252, -70], SPOTSY = [130, 220], ANGLE = [26, 168], FORD = [-150], BURN = [-40, 12, 64];
W.WD_RAPIDAN = rapZ; W.WD_RUN = runX; W.WD_CAMP = CAMP; W.WD_TAVERN = TAVERN; W.WD_SAUNDERS = SAUNDERS; W.WD_TAPP = TAPP; W.WD_CHANC = CHANC; W.WD_SPOTSY = SPOTSY; W.WD_ANGLE = ANGLE; W.WD_BURN = BURN;
W.WD_FORD = FORD[0]; W.WD_RAIL_Z = 252;
W.WD_WATER = { river: 0.5, run: 3.2 };
// the clearings in the thickets: fields, farms and towns; everything else is second-growth scrub
W.WD_OPEN = (x, z) => Math.max(ss(10, 0, Math.hypot(x - SAUNDERS[0], z - SAUNDERS[1]) - SAUNDERS[2]), ss(10, 0, Math.hypot(x - TAPP[0], z - TAPP[1]) - TAPP[2]),
  ss(14, 0, Math.hypot(x - CAMP[0], z - CAMP[1]) - 40), ss(10, 0, Math.hypot(x - TAVERN[0], z - TAVERN[1]) - 26), ss(14, 0, Math.hypot(x - CHANC[0], z - CHANC[1]) - 40),
  ss(16, 0, Math.hypot(x - SPOTSY[0], z - SPOTSY[1]) - 54), ss(10, 0, Math.hypot(x - ANGLE[0], z - ANGLE[1]) - 36));
W.WD_TURNPIKE = [[-330, -80], [-150, -80], [0, -88], [TAVERN[0], TAVERN[1]], [180, -76], [CHANC[0], CHANC[1]], [330, -64]];
W.WD_PLANK = [[-330, 60], [-160, 66], [0, 56], [120, 50], [CHANC[0] - 10, CHANC[1] + 20]];
W.WD_BROCK = [[120, -140], [120, -76], [124, 50], [126, 140], [SPOTSY[0], SPOTSY[1] - 30]];
W.WD_GERMANNA = [[FORD[0], -330], [FORD[0], rapZ(FORD[0])], [-90, -190], [CAMP[0] + 20, CAMP[1] + 10], [TAVERN[0], TAVERN[1]]];
W.wildernessHeight = function (x, z) {
  let h = 6 + 1.1 * noise(x / 70, z / 70) + 0.25 * noise(x / 11, z / 11) + 0.08 * noise(x / 3.5, z / 3.5);
  h += ridge(x, z, -260, -20, 260, 10, 60, 2.2);                          // the low divide between the Rapidan and the Ny
  h -= 1.8 * ss(8, 2, Math.abs(x - runX(z))) * ss(-40, -80, z);            // Wilderness Run, wadeable, north to the river
  h -= 2.4 * ss(18, 4, Math.hypot(x - ANGLE[0], z - ANGLE[1]) - 26) * ss(10, 30, Math.hypot(x - ANGLE[0], z - ANGLE[1]) - 18) * 0.4;
  // the Rapidan along the north edge: deep, except at Germanna Ford
  const dr = rapZ(x) - z, ford = ss(14, 6, Math.abs(x - FORD[0]));
  h -= (h + 4.5) * ss(22, 10, Math.abs(dr)) * (1 - ford) + (h - 1.2) * ss(22, 10, Math.abs(dr)) * ford;
  if (dr > 22) h = 5.5 + noise(x / 40, z / 40);
  // towns and camps sit level
  h += (6.2 - h) * ss(56, 40, Math.hypot(x - SPOTSY[0], z - SPOTSY[1]));
  h += (6.0 - h) * ss(44, 30, Math.hypot(x - CAMP[0], z - CAMP[1]));
  return h;
};
W.NOSWIM[WD] = -2.0;
const WD_NAMED = [
  // Camp Ellwood: the Lacy house on its rise, the quartermaster's barn, the mess and the corral, tents round the parade
  [CAMP[0], CAMP[1] - 28, 20, 14, 9, 'mansion', 'Ellwood', 's'],
  [CAMP[0] - 26, CAMP[1] - 22, 14, 10, 6.5, 'frame', 'Quartermaster', 's'], [CAMP[0] + 28, CAMP[1] - 22, 18, 11, 7, 'barn', 'Mess Barn', 's'],
  [CAMP[0] - 34, CAMP[1] + 20, 16, 12, 6, 'stable', 'Camp Corral', 'e'],
  [TAVERN[0], TAVERN[1] - 8, 16, 11, 7, 'inn', 'Wilderness Tavern (ruin)', 's'],
  [CHANC[0], CHANC[1] - 10, 22, 14, 6, 'ruin', 'Chancellorsville (ruin)', 's'],
  [-176, 52, 14, 10, 6.5, 'frame', 'Widow Tapp\'s House', 's'],
  // Spotsylvania Court House
  [SPOTSY[0], SPOTSY[1] - 22, 22, 16, 11, 'cityhall', 'Spotsylvania Courthouse', 's'],
  [SPOTSY[0] - 30, SPOTSY[1] - 22, 18, 14, 8.5, 'inn', 'Spotsylvania Tavern', 's'],
  [SPOTSY[0] + 30, SPOTSY[1] - 22, 16, 18, 10, 'church', 'Christ Church', 's'],
  [SPOTSY[0] - 30, SPOTSY[1] + 22, 16, 12, 7, 'smithy', 'Courthouse Forge', 'n'],
  [SPOTSY[0], SPOTSY[1] + 22, 18, 12, 7.5, 'store', 'Sanford\'s Store', 'n'],
  [SPOTSY[0] + 30, SPOTSY[1] + 22, 14, 12, 6, 'stable', 'Courthouse Livery', 'n'],
  [SPOTSY[0] + 64, SPOTSY[1] + 16, 26, 11, 7, 'depot', 'Spotsylvania Depot', 'n'],
];
const WD_FILL = []; row(WD_FILL, SPOTSY[0] - 56, SPOTSY[0] - 40, SPOTSY[1] - 22, 11, [5.5, 7], ['frame'], 's', 71); row(WD_FILL, SPOTSY[0] - 56, SPOTSY[0] - 40, SPOTSY[1] + 22, 11, [5.5, 7], ['frame'], 'n', 72);
W.WD_BUILDINGS = WD_NAMED.concat(WD_FILL);
const WD_STREETS = [{ x0: SPOTSY[0] - 58, x1: SPOTSY[0] + 80, z0: SPOTSY[1] - 8, z1: SPOTSY[1] + 8 }, { x0: SPOTSY[0] - 6, x1: SPOTSY[0] + 6, z0: SPOTSY[1] - 40, z1: SPOTSY[1] + 34 },
  { x0: CAMP[0] - 8, x1: CAMP[0] + 8, z0: CAMP[1] - 18, z1: CAMP[1] + 30 }];
W.WD_STREETS = WD_STREETS;

const gray = 0x6e6a5e, slouch = 0x5a564a;
const WD_NPCS = [
  { id: 'wd_captain', n: 'Captain Lucius Breckin', t: 'Camp Ellwood', x: CAMP[0], z: CAMP[1] - 16, ry: Math.PI, col: gray, hat: slouch, cap: 'slouch', belt: 1, quest: true, lvl: 25,
    hello: 'Welcome to Camp Ellwood, recruit. Every Personage that rides for Richmond drills on this ground. The Wilderness burned with men in it in sixty-four, and since the Black Noon it has started burning again. You will learn to fight in it.' },
  { id: 'wd_sgt', sex: 'f', n: 'Sergeant Clementine Pryor', t: 'Drill Sergeant', x: CAMP[0] + 8, z: CAMP[1] + 4, ry: 0, col: gray, hat: slouch, cap: 'slouch', belt: 1, quest: true, lvl: 20,
    hello: 'Shoulders back. I ran a mill in Petersburg before this. Now I run you. Load, ram, prime, fire, and don\'t stand in the smoke.' },
  { id: 'wd_qm', n: 'Quartermaster Jubal Tate', t: 'Quartermaster', x: CAMP[0] - 26, z: CAMP[1] - 15, ry: 0, col: 0x4a4a42, hat: slouch, cap: 'slouch', vendor: true, quest: true, lvl: 20,
    hello: 'Cornmeal, bacon, powder and caps. Sign here. Richmond counts every cartridge, and the coons count every biscuit.' },
  { id: 'wd_cook', sex: 'f', n: 'Aunt Delphine', t: 'Camp Cook', x: CAMP[0] + 28, z: CAMP[1] - 15, ry: 0, col: 0x5a3a3a, hat: 0xe8e0d0, look: 'bonnet', vendor: true, lvl: 15,
    hello: 'Cornbread, field peas and coffee made from whatever we can find. Sit down before it\'s gone.' },
  { id: 'wd_drummer', child: true, n: 'Drummer Willie Crane', t: 'Camp Ellwood', x: CAMP[0] - 6, z: CAMP[1] - 6, ry: Math.PI, col: gray, hat: slouch, cap: 'slouch', amb: 1, lvl: 5, talk: 'I beat the long roll when the woods catch fire. That\'s twice this week.' },
  { id: 'wd_lacy', sex: 'f', n: 'Mrs. Betty Lacy', t: 'Mistress of Ellwood', x: CAMP[0] + 12, z: CAMP[1] - 20, ry: Math.PI, col: 0x3a2a3a, hat: null, look: 'bonnet', quest: true, lvl: 20,
    hello: 'Ellwood was a hospital in sixty-three and a headquarters in sixty-four. A general\'s arm is buried in our family plot, if you can believe it. Now the Army has our lawn again.' },
  { id: 'wd_guard1', n: 'Provost Sentry', t: 'Camp Ellwood', x: CAMP[0] + 40, z: CAMP[1] + 4, ry: Math.PI / 2, col: gray, hat: slouch, cap: 'slouch', belt: 1, lvl: 35, talk: 'East down the Germanna road is the old tavern. South of the turnpike the woods are burning again. Not with fire you can put out.' },
  { id: 'wd_preacher', n: 'Brother Silas Rucker', t: 'Lamplighter Preacher', x: TAVERN[0] + 12, z: TAVERN[1] + 2, ry: -Math.PI / 2, col: 0x2a2a2a, hat: 0x1a1a1a, look: 'tophat', quest: true, lvl: 25,
    hello: 'The fire in these woods burned men alive in sixty-four. Their souls never left the flame. I carry a lamp against it, and I teach others to carry one.' },
  { id: 'wd_scout', n: 'Corporal Dabney Hollis', t: 'Scout', x: -110, z: -84, ry: Math.PI / 2, col: gray, hat: slouch, cap: 'slouch', belt: 1, quest: true, lvl: 20,
    hello: 'Saunders Field. Yankee foragers come across the Rapidan at night and camp here, and their scouts wear our gray to get close. Shoot anything that can\'t say the password.' },
  { id: 'wd_widow', sex: 'f', n: 'The Widow Tapp', t: 'Tapp Farm', x: -176, z: 62, ry: 0, col: 0x3a2a2a, hat: null, look: 'bonnet', quest: true, lvl: 15,
    hello: 'Lord, the men who died in my field. Every May they come back through the corn. And now something walks with them that was never a man.' },
  { id: 'wd_judge', n: 'Judge Alexander Pendleton', t: 'Spotsylvania Courthouse', x: SPOTSY[0] - 6, z: SPOTSY[1] - 12, ry: 0, col: 0x2a2a2e, hat: 0x101018, look: 'tophat', quest: true, lvl: 25,
    hello: 'Spotsylvania Court House. Two armies tore up this county for two weeks in sixty-four and the ground at the Mule Shoe has been hungry ever since. The county needs riders.' },
  { id: 'wd_hunter', n: 'Old Cyrus Gentry', t: 'Hunter', x: 200, z: 120, ry: -Math.PI / 2, col: 0x5a4a30, hat: 0x6a4a2a, look: 'furcap', quest: true, lvl: 20,
    hello: 'Painters, my granddaddy called them. Panthers. Gone from these woods for fifty years. They came back with the red sky, and they came back hungry.' },
  { id: 'wd_store', sex: 'f', n: 'Miss Lavinia Sanford', t: 'Sanford\'s Store', x: SPOTSY[0], z: SPOTSY[1] + 14, ry: Math.PI, col: 0x4a3a2a, hat: null, look: 'bonnet', vendor: true, lvl: 15, hello: 'Sanford\'s: salt, coffee when we can get it, and I buy what you carry in.' },
  { id: 'wd_post', n: 'Mr. Beverley Dodd', t: 'Postmaster', x: SPOTSY[0] + 10, z: SPOTSY[1] - 12, ry: 0, col: 0x3a3a4a, hat: 0x22222a, lvl: 15, talk: 'Letters go out on the narrow-gauge to Fredericksburg and Richmond. The box is by the door.' },
  { id: 'wd_station', n: 'Stationmaster Tobias Marye', t: 'Spotsylvania Depot', x: SPOTSY[0] + 64, z: SPOTSY[1] + 8, ry: Math.PI, col: 0x2d3e5a, hat: 0x1a2436, quest: true, lvl: 25,
    hello: 'The narrow-gauge to Fredericksburg, and the Fredericksburg and Potomac down to Richmond. From Richmond, every open city that takes a Confederate fare.' },
  { id: 'wd_smith', n: 'Hezekiah Bowling', t: 'Smith, teaches Smithing', x: SPOTSY[0] - 30, z: SPOTSY[1] + 14, ry: Math.PI, col: 0x3a2a22, hat: null, lvl: 15, hello: 'Plowshares in peacetime, bayonets now. Want to learn the forge?' },
  { id: 'wd_tanner', sex: 'f', n: 'Mrs. Ruth Chewning', t: 'Harness Maker, teaches Leatherworking', x: SPOTSY[0] - 42, z: SPOTSY[1] + 10, ry: Math.PI, col: 0x6a4a30, hat: null, look: 'bonnet', lvl: 15, hello: 'Harness, saddles and cartridge boxes. Leather goes further than iron, and it doesn\'t rust.' },
  { id: 'wd_tailor', sex: 'f', n: 'Mrs. Octavia Herndon', t: 'Seamstress, teaches Tailoring', x: SPOTSY[0] - 42, z: SPOTSY[1] - 10, ry: 0, col: 0x5a3a5a, hat: null, look: 'bonnet', lvl: 15, hello: 'Butternut and gray. I dye it myself with walnut hulls and copperas.' },
  { id: 'wd_apoth', n: 'Dr. Landon Fitzhugh', t: 'Physician, teaches Tonic Brewing', x: SPOTSY[0] - 18, z: SPOTSY[1] - 12, ry: 0, col: 0x2a3a2a, hat: 0x1a1a1a, look: 'tophat', lvl: 15, hello: 'Dogwood bark for fever, sassafras for the blood. The blockade taught us to make our own.' },
  { id: 'wd_guard2', n: 'Provost Sentry', t: 'Spotsylvania', x: SPOTSY[0] - 6, z: SPOTSY[1] - 44, ry: Math.PI, col: gray, hat: slouch, cap: 'slouch', belt: 1, lvl: 35, talk: 'North up the Brock Road is the Wilderness. West of here, past the cornfield, is the Mule Shoe. Don\'t go at night.' },
  { id: 'wd_news', child: true, n: 'Johnny Pitts', t: 'Newsboy', x: SPOTSY[0] + 8, z: SPOTSY[1] + 2, ry: 0, col: 0x5a5a4a, hat: 0x3a3a2a, look: 'cap', amb: 1, lvl: 3, talk: 'Examiner! Washington masses troops on the Potomac! Fire in the Wilderness again! Painter seen on the Catharpin Road!' },
];
const WD_TRAINERS = [
  { id: 'wd_mentor', n: 'Colonel Thaddeus Marsh', t: 'Mentor of Every Calling', x: CAMP[0] - 10, z: CAMP[1] - 16, ry: Math.PI, col: gray, hat: slouch, cap: 'slouch', belt: 1, lvl: 30,
    hello: 'Soldiers, lamplighters, gunslingers, hexers, drifters, wardens: every Calling serves. I lost two brothers in these woods. I train the ones who will hold them.' },
  { id: 'wd_mentor2', sex: 'f', n: 'Mother Agnes Tyree', t: 'Mentor of Every Calling', x: SPOTSY[0] + 6, z: SPOTSY[1] - 12, ry: 0, col: 0x3a2a3a, hat: null, look: 'bonnet', lvl: 30,
    hello: 'I nursed men at the Bloody Angle when I was nineteen. I learned a great deal that the doctors never wrote down. Sit, and I will teach you.' },
];
const WD_MOBS = {
  wd_coon: { n: 'Thicket Raccoon', kind: 'beast', lvl: [1, 2], model: 'coyote', beast: 'coon', beastLen: 1.0, col: 0x6a6258, speed: 1.05, atk: 1.8, social: 6, aggro: 5 },
  wd_hog: { n: 'Piney Woods Rooter', kind: 'beast', lvl: [2, 3], model: 'coyote', beast: 'boar', beastLen: 1.3, col: 0x3a2e26, speed: 1.1, atk: 1.9, social: 10, aggro: 9 },
  wd_turtle: { n: 'Eastern Box Turtle', kind: 'beast', lvl: [1, 1], model: 'gator', beast: 'snapper', beastLen: 0.5, col: 0x6a5a30, critter: true, speed: 0.6, atk: 1.0, social: 0, aggro: 0 },
  wd_forager: { n: 'Yankee Forager', kind: 'human', lvl: [3, 4], model: 'human', col: 0x2a3a6a, hat: 0x22305a, cap: 'kepi', speed: 1.0, atk: 2.0, social: 10, aggro: 10 },
  wd_pell: { n: 'Captain Ezra Pell', kind: 'human', lvl: [5, 5], model: 'human', col: 0x2a3a6a, hat: 0x22305a, cap: 'kepi', belt: 1, weapon: 'rifle', elite: true, scale: 1.1, ranged: 22, speed: 1.0, atk: 2.3, social: 14, aggro: 14, named: true },
  wd_copperhead: { n: 'Thicket Copperhead', kind: 'beast', lvl: [4, 5], model: 'gator', beast: 'cottonmouth', beastLen: 1.6, col: 0x9a5a30, speed: 0.95, atk: 2.0, social: 6, aggro: 8 },
  wd_jessie: { n: 'Jessie Scout', kind: 'human', lvl: [5, 7], model: 'human', col: gray, hat: slouch, cap: 'slouch', belt: 1, weapon: 'rifle', kerchief: 0x2a3a6a, speed: 1.05, atk: 2.2, social: 12, aggro: 12 },
  wd_ember: { n: 'Burning Woods Haint', kind: 'undead', lvl: [5, 6], model: 'wraith', col: 0xff8a40, ranged: 20, speed: 0.95, atk: 2.4, social: 10, aggro: 11, school: 'fire' },
  wd_unquiet: { n: 'Unquiet of the Bloody Angle', kind: 'undead', lvl: [7, 8], model: 'human', col: 0x5a5648, hat: 0x3a382e, cap: 'slouch', hunch: true, weapon: 'rifle', speed: 0.95, atk: 2.3, social: 12, aggro: 12 },
  wd_smoke: { n: 'The Smoke-Walker', kind: 'undead', lvl: [8, 8], model: 'wraith', col: 0x6a6460, glow: 0xff7030, elite: true, scale: 1.4, ranged: 24, speed: 1.0, atk: 2.5, social: 14, aggro: 16, named: true, school: 'fire' },
  wd_painter: { n: 'Wilderness Painter', kind: 'beast', lvl: [8, 9], model: 'wolf', beast: 'cat', beastLen: 2.3, col: 0x8a7050, speed: 1.15, atk: 2.1, social: 8, aggro: 12 },
  wd_horror: { n: 'The Mule Shoe Horror', kind: 'undead', lvl: [10, 10], model: 'human', col: 0x6a5a48, hat: 0x3a3428, hunch: true, elite: true, scale: 1.9, speed: 1.0, atk: 2.5, social: 18, aggro: 16, named: true, ctype: 'abomination', school: 'shadow' },
  wd_provost: { n: 'Provost Guard', kind: 'human', lvl: [35, 35], model: 'human', col: gray, hat: slouch, cap: 'slouch', belt: 1, weapon: 'rifle', ranged: 26, elite: true, guard: 'confed', sight: 26, speed: 1.15, atk: 2.6, social: 0, aggro: 0, hpMul: 3 },
};
const WD_NAMEDLOOT = {
  wd_pell: { q: 1, ilb: 1, drops: 1, items: [
    { n: 'Pell\'s Signal Whistle', s: 'neck', cls: 'gunslinger', q: 1, sfx: 'rattler' }, { n: 'Turncoat\'s Gray Sash', s: 'waist', cls: 'hexer', q: 1, sfx: 'raven' },
    { n: 'Captured Lantern of the Ford', s: 'weapon', cls: 'lamplighter', q: 1, sfx: 'preacher' }, { n: 'Rapidan Wading Boots', s: 'feet', cls: 'drifter', q: 1, sfx: 'hawk' },
    { n: 'Federal Cavalry Jacket', s: 'chest', cls: 'warden', q: 1, sfx: 'grit' }] },
  wd_smoke: { q: 2, ilb: 1, drops: 1, items: [
    { n: 'Ember of Sixty-Four', s: 'trinket', cls: 'lamplighter', q: 2, sfx: 'preacher' }, { n: 'Smoke-Black Gloves', s: 'hands', cls: 'warden', q: 2, sfx: 'bulwark' },
    { n: 'Cinder Rosary', s: 'neck', cls: 'hexer', q: 2, sfx: 'prophet' }, { n: 'Scorched Slouch Hat', s: 'head', cls: 'csoldier', q: 2, sfx: 'hawk' },
    { n: 'Ashwood Carbine', s: 'weapon', cls: 'gunslinger', q: 2, sfx: 'rattler' }] },
  wd_horror: { q: 2, ilb: 2, drops: 1, items: [
    { n: 'Mule Shoe Bayonet', s: 'weapon', cls: 'drifter', q: 2, sfx: 'sidewinder' }, { n: 'Earthwork Breastplate', s: 'chest', cls: 'warden', q: 2, sfx: 'bulwark' },
    { n: 'Bloody Angle Rifle-Musket', s: 'weapon', cls: 'csoldier', q: 2, sfx: 'rattler' }, { n: 'Hungry Ground Lantern', s: 'weapon', cls: 'lamplighter', q: 2, sfx: 'preacher' },
    { n: 'Salient Cord', s: 'waist', cls: 'hexer', q: 2, sfx: 'prophet' }, { n: 'Trench Boots of the Angle', s: 'feet', cls: 'gunslinger', q: 2, sfx: 'hawk' }] },
};
const wat = (x, z) => ({ x, z, map: WD });
const WD_QUESTS = {
  wd_muster: { n: 'Muster In', giver: 'wd_captain', lvl: 1, req: [], at: wat(CAMP[0] - 10, CAMP[1] - 17), fin: true,
    text: 'Every recruit reports to Colonel Marsh before drill. He trains every Calling, and he will teach you something new each time you grow. He is by the flag in front of the house.',
    obj: [{ k: 'talk', npc: 'wd_mentor', n: 1, d: 'Report to Colonel Marsh' }], xp: 180, money: 50, done: '' },
  wd_coons: { n: 'Raiders of the Commissary', giver: 'wd_qm', lvl: 1, req: [], at: wat(CAMP[0] + 30, CAMP[1] + 40),
    text: 'Raccoons are into the commissary tents again, fat as hogs and twice as clever. Kill six of them. Click one to target it and press 1 to fire.',
    obj: [{ k: 'kill', mobs: ['wd_coon'], n: 6, d: 'Thicket Raccoons killed' }], xp: 260, money: 120, done: 'Six. The cornmeal may last till Sunday.' },
  wd_hogs: { n: 'Rooters in the Thicket', giver: 'wd_sgt', lvl: 2, req: [], at: wat(CAMP[0] - 70, CAMP[1] + 40),
    text: 'Wild hogs tore up the picket line west of camp last night and gored a sentry. Put down six of them.',
    obj: [{ k: 'kill', mobs: ['wd_hog'], n: 6, d: 'Piney Woods Rooters' }], xp: 340, money: 150, gear: 'feet', done: 'Good. And we eat well tonight.' },
  wd_powder: { n: 'Wet Powder', giver: 'wd_qm', lvl: 2, req: ['wd_coons'], at: wat(runX(-150), -150),
    text: 'A wagon went into Wilderness Run when the hogs spooked the mules, and the powder kegs floated off downstream. Bring back six before they soak through.',
    obj: [{ k: 'pick', item: 'wd_keg', n: 6, d: 'Powder Kegs' }], xp: 360, money: 160, done: 'Dry enough. You\'ll make corporal yet.' },
  wd_tails: { n: 'Coon Tails for the Sutler', giver: 'wd_qm', lvl: 2, req: ['wd_coons'], at: wat(CAMP[0] + 30, CAMP[1] + 40),
    text: 'The sutler makes caps of them and pays a penny a tail. I pay two. Bring me five. And sell me what you don\'t need: grey junk sells for good coin.',
    obj: [{ k: 'drop', mobs: ['wd_coon'], ch: 0.7, item: 'Ringed Tail', n: 5, d: 'Ringed Tails' }], xp: 340, money: 160, done: 'Ten cents, as promised. Don\'t tell the Colonel.' },
  wd_tavern: { n: 'Report to the Preacher', giver: 'wd_captain', lvl: 3, req: ['wd_hogs'], at: wat(TAVERN[0] + 12, TAVERN[1] + 2), fin: true,
    text: 'Brother Rucker keeps a lamp at the ruins of Wilderness Tavern, down the Germanna road where it meets the turnpike. He knows these woods better than any map. Report to him.',
    obj: [{ k: 'talk', npc: 'wd_preacher', n: 1, d: 'Report to Brother Rucker at Wilderness Tavern' }], xp: 300, money: 80, done: '' },
  wd_foragers: { n: 'Foragers at Saunders Field', giver: 'wd_scout', lvl: 3, req: [], at: wat(SAUNDERS[0], SAUNDERS[1]),
    text: 'Yankee foragers come across Germanna Ford at night and camp in Saunders Field, stripping every farm in the county. Run them back across the river. Eight of them.',
    obj: [{ k: 'kill', mobs: ['wd_forager'], n: 8, d: 'Yankee Foragers' }], xp: 520, money: 200, gear: 'hands', done: 'They will think twice before they cross again.' },
  wd_orders: { n: 'Forager\'s Orders', giver: 'wd_scout', lvl: 4, req: ['wd_foragers'], at: wat(SAUNDERS[0], SAUNDERS[1]),
    text: 'Every forager carries written orders. Bring me five, and I will know who sends them, and when.',
    obj: [{ k: 'drop', mobs: ['wd_forager'], ch: 0.6, item: 'Forager\'s Orders', n: 5, d: 'Forager\'s Orders' }], xp: 560, money: 220, done: 'Signed by one Captain Ezra Pell. He camps by the ford himself.' },
  wd_pell: { n: 'Captain Pell', giver: 'wd_scout', lvl: 5, req: ['wd_orders'], at: wat(FORD[0] + 16, rapZ(FORD[0]) + 40),
    text: 'Captain Pell holds Germanna Ford with his best men round him. He rides better than any of us and shoots better than that. Take a friend or two.',
    obj: [{ k: 'kill', mobs: ['wd_pell'], n: 1, d: 'Captain Ezra Pell' }], xp: 900, money: 400, gq: 1, done: 'The ford is ours. Richmond will hear your name.' },
  wd_snakes: { n: 'Copperheads in the Thicket', giver: 'wd_preacher', lvl: 4, req: [], at: wat(TAVERN[0] + 60, TAVERN[1] + 60),
    text: 'The copperheads in the brush round the tavern have grown long as a man and their bite burns like coal oil. My lamp oil wants their venom: it burns brighter for it. Bring me six glands.',
    obj: [{ k: 'drop', mobs: ['wd_copperhead'], ch: 0.6, item: 'Burning Venom Gland', n: 6, d: 'Venom Glands' }], xp: 580, money: 220, gear: 'legs', done: 'Watch the wick: see how it leaps. Light fears nothing that crawls.' },
  wd_embers: { n: 'The Burning Woods', giver: 'wd_preacher', lvl: 5, req: [], at: wat(BURN[0], BURN[1]),
    text: 'South of the turnpike the woods burn and never burn down. The souls of the men who burned there in sixty-four walk in the flames, and they set fire to anything living. Lay eight to rest.',
    obj: [{ k: 'kill', mobs: ['wd_ember'], n: 8, d: 'Burning Woods Haints laid to rest' }], xp: 640, money: 240, gear: 'chest', done: 'The fire is lower. It will never go out, but it is lower.' },
  wd_jessie: { n: 'Wolves in Gray', giver: 'wd_scout', lvl: 6, req: ['wd_foragers'], at: wat(TAPP[0] + 40, TAPP[1] - 20),
    text: 'Jessie Scouts: Yankee spies who wear our own gray. They have a camp in the woods by the Widow Tapp\'s field. Find them, and don\'t let the uniform fool you. Eight.',
    obj: [{ k: 'kill', mobs: ['wd_jessie'], n: 8, d: 'Jessie Scouts' }], xp: 760, money: 260, gear: 'waist', done: 'Every one wore a blue kerchief under the collar. Remember that.' },
  wd_lanterns: { n: 'Signal Lanterns', giver: 'wd_scout', lvl: 6, req: ['wd_jessie'], at: wat(TAPP[0] + 40, TAPP[1] - 20),
    text: 'The Jessie Scouts signal the Federals across the river with shuttered lanterns. Their camp is full of them. Bring me six, and we will send them a message of our own.',
    obj: [{ k: 'pick', item: 'wd_lantern', n: 6, d: 'Signal Lanterns' }], xp: 780, money: 280, done: 'Red, white, red. Now we know their code.' },
  wd_widow: { n: 'The Widow\'s Field', giver: 'wd_widow', lvl: 7, req: [], at: wat(TAPP[0], TAPP[1]),
    text: 'The smoke comes up out of my field every night and walks like a man, and the dead follow it. My boy says it is the man who set the woods afire in sixty-four. Whoever it is, make it stop. Bring friends.',
    obj: [{ k: 'kill', mobs: ['wd_smoke'], n: 1, d: 'The Smoke-Walker' }], xp: 1400, money: 600, gq: 2, done: 'The field is clear tonight. God bless you.' },
  wd_unquiet: { n: 'The Bloody Angle', giver: 'wd_judge', lvl: 7, req: [], at: wat(ANGLE[0], ANGLE[1]),
    text: 'At the Mule Shoe the armies fought hand to hand for twenty hours in the rain, and the dead lay six deep in the trenches. They have climbed out. Put eight back in the ground.',
    obj: [{ k: 'kill', mobs: ['wd_unquiet'], n: 8, d: 'Unquiet of the Bloody Angle laid to rest' }], xp: 900, money: 300, gear: 'shoulder', done: 'Gray and blue together, you say. The ground never cared which.' },
  wd_relics: { n: 'The Oak Stump', giver: 'wd_judge', lvl: 8, req: ['wd_unquiet'], at: wat(ANGLE[0] - 8, ANGLE[1] + 6),
    text: 'An oak two feet thick was cut down by musket balls at the Angle. Pieces of it are scattered in the trenches, and the dead gather where they lie. Bring me six pieces and I will have them burned.',
    obj: [{ k: 'pick', item: 'wd_stump', n: 6, d: 'Pieces of the Shot-Down Oak' }], xp: 900, money: 300, done: 'Into the fire with them. Maybe the Angle will rest now.' },
  wd_painters: { n: 'Painters on the Catharpin Road', giver: 'wd_hunter', lvl: 8, req: [], at: wat(210, 100),
    text: 'The painters hunt the woods east of the Brock Road. They took a mule and a boy last week. Kill six. They come at you from the trees, so watch above.',
    obj: [{ k: 'kill', mobs: ['wd_painter'], n: 6, d: 'Wilderness Painters' }], xp: 1000, money: 320, gear: 'wrist', done: 'Six hides. My granddaddy would be proud.' },
  wd_horror: { n: 'The Mule Shoe Horror', giver: 'wd_captain', lvl: 9, req: ['wd_unquiet'], at: wat(ANGLE[0], ANGLE[1] + 4),
    text: 'Something has grown out of the earthworks at the Bloody Angle: a thing of mud and bone and old uniforms, big as a barn door. It eats the dead and the living both. Kill it, and the county may sleep.',
    obj: [{ k: 'kill', mobs: ['wd_horror'], n: 1, d: 'The Mule Shoe Horror' }], xp: 2000, money: 900, gq: 2, done: 'The Angle is quiet. You are a soldier now. Richmond will want you.' },
  wd_capital: { n: 'Orders to Richmond', giver: 'wd_station', lvl: 9, req: [], at: { x: 18, z: -6, map: RIC }, fin: true,
    text: 'Orders on the wire: every soldier who can ride is to report to the War Office in Richmond. Take the train from the depot. General Hollister waits on Capitol Square.',
    obj: [{ k: 'talk', npc: 'ric_boss', n: 1, d: 'Report to the War Office in Richmond' }], xp: 900, money: 300, done: '' },
};
const WD_ORDER = ['wd_muster', 'wd_coons', 'wd_hogs', 'wd_powder', 'wd_tails', 'wd_tavern', 'wd_foragers', 'wd_orders', 'wd_pell', 'wd_snakes', 'wd_embers', 'wd_jessie', 'wd_lanterns',
  'wd_widow', 'wd_unquiet', 'wd_relics', 'wd_painters', 'wd_horror', 'wd_capital'];
D.WD_QUESTS = WD_ORDER.slice();

W.defineRegion({
  id: WD, n: 'The Wilderness', home: 'Spotsylvania Court House', state: 'Virginia', side: 'confed', lvl: [1, 10], lon: -77.75, lat: 38.3,
  sky: { hor: 0xe4dcc8, top: 0x5a84c0, sun: 0xfff0d0, k: 0.32 }, noDust: true,
  height: W.wildernessHeight, buildings: W.WD_BUILDINGS, streets: WD_STREETS,
  start: { x: CAMP[0], z: CAMP[1] + 6 }, grave: { x: CAMP[0] + 60, z: CAMP[1] - 30 }, rail: { x: SPOTSY[0] + 64, z: SPOTSY[1] + 2, npc: 'wd_station' },
  labels: [['Camp Ellwood', CAMP[0], CAMP[1] - 46], ['Spotsylvania Court House', SPOTSY[0], SPOTSY[1] - 50], ['Rapidan River', 60, rapZ(60)], ['Germanna Ford', FORD[0], rapZ(FORD[0]) + 26],
    ['Wilderness Tavern', TAVERN[0], TAVERN[1] - 30], ['Saunders Field', SAUNDERS[0], SAUNDERS[1]], ['Widow Tapp Farm', TAPP[0], TAPP[1]], ['The Burning Woods', BURN[0], BURN[1]],
    ['Chancellorsville', CHANC[0], CHANC[1] - 34], ['The Bloody Angle', ANGLE[0], ANGLE[1] - 26], ['Orange Turnpike', -240, -86], ['Orange Plank Road', -240, 54], ['Brock Road', 132, 0], ['Wilderness Run', runX(-120) - 10, -120]],
  area(x, z) {
    const dr = rapZ(x) - z;
    if (dr > 22) return 'North of the Rapidan';
    if (Math.abs(dr) < 16) return Math.abs(x - FORD[0]) < 14 ? 'Germanna Ford' : 'Rapidan River';
    if (Math.hypot(x - CAMP[0], z - CAMP[1]) < 44) return 'Camp Ellwood';
    if (Math.hypot(x - SPOTSY[0], z - SPOTSY[1]) < 60) return 'Spotsylvania Court House';
    if (Math.hypot(x - TAVERN[0], z - TAVERN[1]) < 28) return 'Wilderness Tavern';
    if (Math.hypot(x - SAUNDERS[0], z - SAUNDERS[1]) < SAUNDERS[2] + 6) return 'Saunders Field';
    if (Math.hypot(x - TAPP[0], z - TAPP[1]) < TAPP[2] + 6) return 'Widow Tapp Farm';
    if (Math.hypot(x - CHANC[0], z - CHANC[1]) < 44) return 'Chancellorsville';
    if (Math.hypot(x - ANGLE[0], z - ANGLE[1]) < 40) return 'The Bloody Angle';
    if (Math.hypot(x - BURN[0], z - BURN[1]) < BURN[2]) return 'The Burning Woods';
    return 'The Wilderness';
  },
  npcs: WD_NPCS, trainers: WD_TRAINERS, mobs: WD_MOBS, named: WD_NAMEDLOOT,
  spawns: [['wd_coon', CAMP[0] + 30, CAMP[1] + 44, 12, 8], ['wd_coon', CAMP[0] + 50, CAMP[1] + 24, 8, 4],
    ['wd_hog', CAMP[0] - 74, CAMP[1] + 40, 18, 7], ['wd_hog', CAMP[0] - 90, CAMP[1] + 10, 12, 4],
    ['wd_turtle', -40, -120, 30, 3], ['wd_turtle', 60, 0, 30, 3], ['wd_turtle', 180, 160, 30, 3],
    ['wd_forager', SAUNDERS[0], SAUNDERS[1], 20, 8], ['wd_forager', SAUNDERS[0] - 40, SAUNDERS[1] - 30, 12, 4], ['wd_pell', FORD[0] + 16, rapZ(FORD[0]) + 40, 1, 1],
    ['wd_copperhead', TAVERN[0] + 60, TAVERN[1] + 60, 22, 8], ['wd_copperhead', TAVERN[0] + 100, TAVERN[1] + 30, 12, 4],
    ['wd_ember', BURN[0], BURN[1], 34, 9], ['wd_ember', BURN[0] - 40, BURN[1] + 30, 14, 3],
    ['wd_jessie', TAPP[0] + 40, TAPP[1] - 20, 18, 7], ['wd_jessie', TAPP[0] + 70, TAPP[1] + 20, 12, 4], ['wd_smoke', TAPP[0], TAPP[1], 1, 1],
    ['wd_unquiet', ANGLE[0], ANGLE[1], 26, 8], ['wd_unquiet', ANGLE[0] - 40, ANGLE[1] + 30, 14, 4], ['wd_horror', ANGLE[0], ANGLE[1] + 6, 1, 1],
    ['wd_painter', 210, 100, 24, 7], ['wd_painter', 250, 150, 14, 3],
    ['wd_provost', CAMP[0] + 42, CAMP[1] - 4, 1, 1], ['wd_provost', CAMP[0] - 42, CAMP[1] - 4, 1, 1], ['wd_provost', SPOTSY[0] - 14, SPOTSY[1] - 44, 1, 1], ['wd_provost', SPOTSY[0] + 84, SPOTSY[1], 1, 1], ['wd_provost', SPOTSY[0] - 62, SPOTSY[1], 1, 1]],
  picks: { wd_keg: { hint: 'A small keg of rifle powder, stencilled C.S. The quartermaster wants it back.' }, wd_lantern: { hint: 'A shuttered signal lantern with red and blue glass. Corporal Hollis wants it.' },
    wd_stump: { hint: 'A splinter of the oak the musket balls cut down, still full of lead. Judge Pendleton wants it.' } },
  pickups: [['wd_keg', runX(-150) + 4, -150, 18, 8, 'Powder Keg'], ['wd_lantern', TAPP[0] + 40, TAPP[1] - 20, 14, 8, 'Signal Lantern'], ['wd_stump', ANGLE[0], ANGLE[1], 20, 8, 'Piece of the Shot-Down Oak']],
  nodes: [['copper', -240, -180, 40, 5], ['sage', -100, 140, 60, 6], ['sage', 200, -160, 40, 4], ['copper', 240, 40, 40, 4], ['silver', -250, 200, 24, 3], ['ghost', BURN[0], BURN[1], 30, 3], ['ghost', ANGLE[0], ANGLE[1], 20, 3]],
  quests: WD_QUESTS, order: WD_ORDER,
  explore: [['Camp Ellwood', CAMP[0], CAMP[1], 30], ['Wilderness Tavern', TAVERN[0], TAVERN[1], 18], ['Saunders Field', SAUNDERS[0], SAUNDERS[1], 22], ['Germanna Ford', FORD[0], rapZ(FORD[0]) + 20, 16],
    ['The Burning Woods', BURN[0], BURN[1], 30], ['Widow Tapp Farm', TAPP[0], TAPP[1], 20], ['Chancellorsville', CHANC[0], CHANC[1], 22], ['The Bloody Angle', ANGLE[0], ANGLE[1], 22],
    ['Spotsylvania Court House', SPOTSY[0], SPOTSY[1], 30], ['The Brock Road', 124, 40, 14]],
  mailboxes: [{ x: SPOTSY[0] + 14, z: SPOTSY[1] - 10 }, { x: CAMP[0] + 6, z: CAMP[1] - 18 }], forge: { x: SPOTSY[0] - 30, z: SPOTSY[1] + 10, n: 'Courthouse forge' },
  rails: [[WD, RIC, 9]],
  acts: { wd_smith: 'bess', wd_tanner: 'crane', wd_tailor: 'pruitt', wd_apoth: 'mabry', wd_cook: 'ma' },
  svc: { wd_qm: ['vendor'], wd_cook: ['vendor'], wd_store: ['vendor'], wd_station: ['travel'], wd_post: ['bank'], wd_smith: ['trainer'], wd_tanner: ['trainer'], wd_tailor: ['trainer'], wd_apoth: ['trainer'],
    wd_mentor: ['trainer'], wd_mentor2: ['trainer'] },
  notes: { wd_qm: 'Quartermaster: powder, rations, sells your junk', wd_cook: 'Camp cook: food and drink', wd_store: 'General store', wd_station: 'Rail to Richmond', wd_post: 'Post office and mailbox',
    wd_smith: 'Smithing trainer, the Courthouse forge', wd_tanner: 'Leatherworking trainer', wd_tailor: 'Tailoring trainer', wd_apoth: 'Tonic Brewing trainer',
    wd_mentor: 'Trains every Calling', wd_mentor2: 'Trains every Calling', wd_captain: 'Quartermaster, Stonewall Brigade goods' },
  factions: { stonewall: { n: 'The Stonewall Brigade', d: 'The Confederacy\'s soldiers and lamplighters, from Camp Ellwood to Spotsylvania. Friendly or better opens Captain Breckin\'s goods. Only Confederate riders can earn it.', qm: 'wd_captain', start: 0, side: 'confed' },
    jessie: { n: 'The Jessie Scouts', d: 'Union spies who wear Confederate gray to get behind the lines. They hate you more with every one you put down.', start: -3000, enemy: true } },
  giverFaction: Object.fromEntries(WD_ORDER.map(id => [WD_QUESTS[id].giver, 'stonewall'])),
  killRep: { wd_coon: [['stonewall', 1]], wd_hog: [['stonewall', 2]], wd_forager: [['stonewall', 4]], wd_pell: [['stonewall', 60]], wd_copperhead: [['stonewall', 2]], wd_jessie: [['stonewall', 5], ['jessie', -10]],
    wd_ember: [['stonewall', 3]], wd_unquiet: [['stonewall', 4]], wd_smoke: [['stonewall', 90]], wd_painter: [['stonewall', 3]], wd_horror: [['stonewall', 150]] },
  factionGoods: { stonewall: [[4, 'feet', 2, 7, 'Richmond Depot Brogans', 600], [5, 'trinket', 2, 9, 'Southern Cross Badge', 1200], [6, 'chest', 3, 10, 'Butternut Shell Jacket', 3000]] },
  questRep: { wd_pell: 350, wd_smoke: 400, wd_horror: 500 },
});

// ================= Richmond =================
const jamesZ = (x) => 214 + 10 * Math.sin(x / 90), BELLE = [-70, 232, 24], TRED = [-150, 166], HOLLY = [-246, 88, 44], CAPSQ = [0, -40], CHURCH = [246, -30];
W.RIC_RIVER = jamesZ; W.RIC_BELLE = BELLE; W.RIC_TRED = TRED; W.RIC_HOLLY = HOLLY; W.RIC_CAPSQ = CAPSQ; W.RIC_CHURCH = CHURCH;
W.RIC_WATER = { river: 0.7, canal: 2.6 };
W.RIC_CANAL_Z = 184;
W.richmondHeight = function (x, z) {
  let h = 6 + 0.35 * noise(x / 60, z / 60) + 0.07 * noise(x / 8, z / 8);
  h += bump(x, z, CAPSQ[0], CAPSQ[1] - 10, 90, 4.5);                       // Shockoe Hill
  h += bump(x, z, CHURCH[0], CHURCH[1], 60, 6) + bump(x, z, 270, 60, 40, 5); // Church Hill and Chimborazo
  h += bump(x, z, HOLLY[0], HOLLY[1], 60, 4);                              // Hollywood's bluffs
  h -= 3.2 * ss(26, 8, Math.abs(x - 150)) * ss(-160, -40, z) * 0.5;         // Shockoe Bottom
  // the James: deep, with Belle Isle in it and the footbridge from Tredegar
  const dr = z - jamesZ(x), isle = ss(BELLE[2] + 4, BELLE[2] - 6, Math.hypot(x - BELLE[0], z - BELLE[1])), foot = ss(5, 2, Math.abs(x - (BELLE[0] - 30))) * ss(0, 10, -(z - BELLE[1]));
  if (dr > 24) h = 5 + 0.8 * noise(x / 40, z / 40);
  h -= (h + 4.5) * ss(24, 12, Math.abs(dr)) * (1 - Math.max(isle, foot));
  if (isle > 0) h = Math.max(h, 2.6 * isle + h * (1 - isle));
  if (foot > 0.5) h = Math.max(h, 3.0);
  // the canal along the riverbank, below the city
  h -= 1.6 * ss(5, 2, Math.abs(z - 184)) * ss(-240, -200, x) * ss(240, 200, x);
  return h;
};
W.NOSWIM[RIC] = -2.0;
const RXS = [-200, -160, -120, -80, -40, 0, 40, 80, 120, 160, 200], RZS = [-200, -160, -120, -80, 0, 40, 80, 120, 160];
const RIC_NAMED = [
  [CAPSQ[0], CAPSQ[1] - 14, 36, 26, 16, 'temple', 'Virginia State Capitol', 's'],
  [112, -132, 26, 20, 12, 'mansion', 'The Gray House on Clay Street', 's'],
  [44, 12, 18, 26, 12, 'church', 'St. Paul\'s Church', 'w'],
  [-60, 12, 30, 22, 14, 'hotel', 'The Spotswood', 'n'],
  [-40, -172, 30, 16, 10, 'depot', 'Broad Street Depot', 's'],
  [-12, 12, 24, 20, 12, 'exchange', 'Exchange Bank', 'n'],
  [92, 54, 28, 22, 10, 'castiron', 'Shockoe Tobacco Exchange', 'n'],
  [150, 140, 34, 18, 11, 'warehouse', 'Libby Prison', 'n'],
  [TRED[0], TRED[1], 46, 26, 12, 'ironworks', 'Tredegar Iron Works', 'n'],
  [CHURCH[0], CHURCH[1] + 10, 16, 22, 10, 'church', 'St. John\'s Church', 'w'],
  [276, 60, 30, 14, 8, 'hall', 'Chimborazo Hospital', 'w'],
  [-130, 60, 24, 18, 10, 'castiron', 'Richmond Armory', 'n'],
];
const RIC_SKIP = [{ x0: -40, x1: 40, z0: -76, z1: -4 }, { x0: 200, x1: 330, z0: -100, z1: 120 }].concat(RIC_NAMED.map(B => ({ x0: B[0] - B[2] / 2 - 2, x1: B[0] + B[2] / 2 + 2, z0: B[1] - B[3] / 2 - 2, z1: B[1] + B[3] / 2 + 2 })));
const RIC_GRID = W.cityGrid({ xs: RXS, zs: RZS, sw: 8, skip: RIC_SKIP, seed: 1865, h: [9, 14], dep: [12, 16], kinds: [['brickrow', 3], ['castiron', 2], ['store', 2], ['brownstone', 1], ['frame', 1]] });
W.RIC_BUILDINGS = RIC_NAMED.concat(RIC_GRID.filter(B => B[1] < 170 && !(B[0] > -200 && B[0] < -100 && B[1] > 120)));
const RIC_STREETS = [];
for (const x of RXS) RIC_STREETS.push({ x0: x - 4, x1: x + 4, z0: -204, z1: 164 });
for (const z of RZS) RIC_STREETS.push({ x0: -204, x1: 204, z0: z - 4, z1: z + 4 });
RIC_STREETS.push({ x0: -204, x1: 204, z0: -44, z1: -36 }, { x0: 204, x1: 300, z0: -36, z1: -28 });   // Grace Street east to Church Hill
RIC_STREETS.push({ x0: BELLE[0] - 34, x1: BELLE[0] - 26, z0: 180, z1: BELLE[1] });                   // the footbridge to Belle Isle
W.RIC_STREETS = RIC_STREETS;
const RIC_NPCS = [
  { id: 'ric_boss', n: 'General Wade Hollister', t: 'War Office', x: 18, z: -6, ry: 0, col: gray, hat: slouch, cap: 'slouch', belt: 1, quest: true, lvl: 35,
    hello: 'Welcome to Richmond, soldier. The Capitol stands on its hill and the iron works run day and night. Washington is a day\'s ride north. Every open city in the country is watching to see which flag holds. We hold.' },
  { id: 'ric_bank', n: 'Mr. Thomas Branch', t: 'Exchange Bank', x: -12, z: -1, ry: Math.PI, col: 0x22222e, hat: 0x101018, look: 'tophat', lvl: 30,
    hello: 'One ledger from New York to the Territories, war or no war. Your vault is waiting, exactly as you left it.' },
  { id: 'ric_exch', n: 'Mr. Lewis Ginter', t: 'Shockoe Tobacco Exchange', x: 92, z: 39, ry: Math.PI, col: 0x3a2a2a, hat: 0x1a1414, look: 'tophat', quest: true, lvl: 30,
    hello: 'Tobacco sets the price of everything from here to London. The board here lists every lot in the open cities.' },
  { id: 'ric_inn', sex: 'f', n: 'Mrs. Annabelle Carrington', t: 'The Spotswood', x: -60, z: -1, ry: Math.PI, col: 0x6a2a3a, hat: null, vendor: true, quest: true, lvl: 30,
    hello: 'The Spotswood: rebuilt after the evacuation fire, and finer for it. Supper is Brunswick stew and Smithfield ham.' },
  { id: 'ric_post', n: 'Mr. Archer Lyons', t: 'Postmaster', x: -32, z: -1, ry: Math.PI, col: 0x3a3a4a, hat: 0x22222a, lvl: 30, talk: 'Letters by every train. Not to Washington, mind. The box is on Main Street.' },
  { id: 'ric_station', n: 'Stationmaster Peyton Ruffin', t: 'Broad Street Depot', x: -40, z: -162, ry: 0, col: 0x2d3e5a, hat: 0x1a2436, quest: true, lvl: 30,
    hello: 'The Fredericksburg and Potomac north to Spotsylvania, and the trunk lines to Savannah, New Orleans, Chicago, New York, Minneapolis and the Territories. Washington, too, if you have the stripes and the nerve.' },
  { id: 'ric_tredegar', sex: 'f', n: 'Superintendent Ada Rhodes', t: 'Tredegar Iron Works', x: TRED[0], z: TRED[1] - 15, ry: 0, col: 0x3a2a22, hat: null, goggles: 1, quest: true, lvl: 30,
    hello: 'Tredegar cast half the cannon of the last war and every rail in Virginia. Since the Black Noon some of what we cast gets up and walks out of the slag heap on its own.' },
  { id: 'ric_chaplain', n: 'Chaplain Moses Drury Hoge', t: 'Hollywood Cemetery', x: HOLLY[0] + 30, z: HOLLY[1] - 40, ry: 0, col: 0x1e1e22, hat: 0x111114, look: 'tophat', quest: true, lvl: 30,
    hello: 'Eighteen thousand soldiers lie under the stone pyramid on this hill. They were quiet for ten years. They are not quiet now.' },
  { id: 'ric_detective', n: 'Captain Philip Cashmeyer', t: 'Provost Marshal\'s Detectives', x: 150, z: 126, ry: Math.PI, col: 0x2a2a2a, hat: 0x1a1a1a, look: 'tophat', quest: true, lvl: 30,
    hello: 'Washington has its spies in this city: the Blue Lantern Society, they call themselves. They meet in the old Libby warehouse, God help us, as if it were a joke.' },
  { id: 'ric_ferry', n: 'Old Pompey Ruffin', t: 'Belle Isle Ferryman', x: BELLE[0] - 30, z: 178, ry: Math.PI, col: 0x4a3a2a, hat: 0x2a2018, quest: true, lvl: 30,
    hello: 'Belle Isle. Ten thousand Yankee prisoners starved on that island in the war. I row the rocks every morning, and every morning there\'s fewer stones than I counted the night before.' },
  { id: 'ric_widow', sex: 'f', n: 'Mrs. Sallie Putnam', t: 'St. John\'s Church', x: CHURCH[0] - 12, z: CHURCH[1] + 10, ry: -Math.PI / 2, col: 0x3a2a3a, hat: null, look: 'bonnet', quest: true, lvl: 30,
    hello: 'Patrick Henry said give me liberty or give me death in this church. Lately the bell rings by itself at midnight, and someone walks among the tombs who casts no shadow.' },
  { id: 'ric_news', child: true, n: 'Tad the Newsboy', t: 'Richmond Dispatch', x: 20, z: 4, ry: 0, col: 0x5a4a3a, hat: 0x3a3028, look: 'cap', amb: 1, lvl: 5, talk: 'Dispatch! Washington masses on the Potomac! Tredegar works through the night! Pale gentleman seen in Hollywood again!' },
  // trades at Tredegar
  { id: 'ric_smith', n: 'Master Founder Jacob Delaney', t: 'Tredegar, teaches Smithing', x: TRED[0] - 16, z: TRED[1] - 15, ry: 0, col: 0x3a2a22, hat: null, lvl: 30, hello: 'Rails, plate and cannon. Learn the forge at Tredegar and you can learn it anywhere.' },
  { id: 'ric_tanner', sex: 'f', n: 'Mrs. Judith Harvie', t: 'Saddler, teaches Leatherworking', x: TRED[0] - 6, z: TRED[1] - 15, ry: 0, col: 0x6a4a30, hat: null, look: 'bonnet', lvl: 30, hello: 'Saddles for the cavalry, belts for the line. Richmond leather lasts.' },
  { id: 'ric_tailor', sex: 'f', n: 'Mme. Celestine Dubois', t: 'Dressmaker, teaches Tailoring', x: TRED[0] + 6, z: TRED[1] - 15, ry: 0, col: 0x5a3a5a, hat: null, lvl: 30, hello: 'Gray wool, gold lace and a pattern for every rank.' },
  { id: 'ric_apoth', n: 'Dr. Hunter McGuire', t: 'Surgeon, teaches Tonic Brewing', x: TRED[0] + 16, z: TRED[1] - 15, ry: 0, col: 0x2a3a2a, hat: 0x1a1a1a, look: 'tophat', lvl: 30, hello: 'I have taken off more arms than any man living. I would rather teach you tonics.' },
  { id: 'ric_xsmith', n: 'Master Armorer Caleb Anderson', t: 'Expert Smithing, plans', x: TRED[0] - 26, z: TRED[1] - 14, ry: 0, col: 0x2a2018, hat: null, lvl: 30, hello: 'Master work. Show me you\'ve earned it.' },
  { id: 'ric_xleather', sex: 'f', n: 'Mrs. Phoebe Pember', t: 'Expert Leatherworking and Tailoring, patterns', x: TRED[0] + 26, z: TRED[1] - 14, ry: 0, col: 0x4a2a3a, hat: null, look: 'bonnet', lvl: 30, hello: 'I ran a hospital ward. I know what lasts. Patterns for the work that lasts.' },
  { id: 'ric_livery', n: 'Sergeant Rufus Coleman', t: 'Cavalry Remount Depot', x: -120, z: -160, ry: 0, col: gray, hat: slouch, cap: 'slouch', lvl: 30, hello: 'Remounts from the Valley. Every horse broke to gunfire.' },
  { id: 'ric_guard1', n: 'Provost Guard', t: 'Richmond', x: 200, z: -40, ry: Math.PI / 2, col: gray, hat: slouch, cap: 'slouch', belt: 1, lvl: 35, talk: 'East up Grace Street is Church Hill. South is Shockoe Bottom and the old Libby warehouse.' },
  { id: 'ric_guard2', n: 'Provost Guard', t: 'Richmond', x: -204, z: 60, ry: -Math.PI / 2, col: gray, hat: slouch, cap: 'slouch', belt: 1, lvl: 35, talk: 'West is Hollywood Cemetery. The pale gentleman walks there. Don\'t answer if he speaks to you.' },
];
const RIC_TRAINERS = [{ id: 'ric_mentor', sex: 'f', n: 'Colonel Beatrice Lomax', t: 'Mentor of Every Calling', x: 30, z: -6, ry: 0, col: gray, hat: slouch, cap: 'slouch', belt: 1, lvl: 35,
  hello: 'I rode with the cavalry in the Valley in men\'s clothes for two years before anyone noticed. Every Calling, every lesson. Sit.' }];
const RIC_MOBS = {
  ric_hound: { n: 'Tredegar Slag Hound', kind: 'beast', lvl: [10, 11], model: 'wolf', col: 0x4a4440, glow: 0xff6020, clockwork: true, scale: 1.1, speed: 1.15, atk: 2.1, social: 8, aggro: 10 },
  ric_haunt: { n: 'Belle Isle Haunt', kind: 'undead', lvl: [10, 11], model: 'wraith', col: 0x9ab0c0, ranged: 20, speed: 0.9, atk: 2.4, social: 10, aggro: 11, school: 'shadow' },
  ric_lantern: { n: 'Blue Lantern Saboteur', kind: 'human', lvl: [11, 12], model: 'human', col: 0x2a2a3a, hat: 0x1a1a2a, kerchief: 0x3050a0, speed: 1.0, atk: 2.3, social: 14, aggro: 13 },
  ric_revenant: { n: 'Hollywood Revenant', kind: 'undead', lvl: [11, 12], model: 'human', col: 0x5a5648, hat: 0x3a382e, cap: 'slouch', hunch: true, speed: 0.95, atk: 2.3, social: 12, aggro: 12 },
  ric_vampire: { n: 'The Hollywood Vampire', kind: 'undead', lvl: [13, 13], model: 'human', col: 0x1a1a22, hat: 0x0e0e12, look: 'tophat', glow: 0xc02040, elite: true, scale: 1.3, ranged: 22, speed: 1.15, atk: 2.4, social: 16, aggro: 16, named: true, school: 'shadow' },
  ric_provost: { n: 'Provost Guard', kind: 'human', lvl: [35, 35], model: 'human', col: gray, hat: slouch, cap: 'slouch', belt: 1, weapon: 'rifle', ranged: 26, elite: true, guard: 'confed', sight: 26, speed: 1.15, atk: 2.6, social: 0, aggro: 0, hpMul: 3 },
};
const RIC_NAMEDLOOT = { ric_vampire: { q: 2, ilb: 2, drops: 1, items: [
  { n: 'Mausoleum Velvet Cloak', s: 'back', cls: 'hexer', q: 2, sfx: 'prophet' }, { n: 'Fang of Hollywood', s: 'neck', cls: 'drifter', q: 2, sfx: 'sidewinder' },
  { n: 'Lamp of the Pyramid', s: 'weapon', cls: 'lamplighter', q: 2, sfx: 'preacher' }, { n: 'Tredegar Presentation Carbine', s: 'weapon', cls: 'csoldier', q: 2, sfx: 'rattler' },
  { n: 'Iron-Front Pauldrons', s: 'shoulder', cls: 'warden', q: 2, sfx: 'bulwark' }, { n: 'Grave-Silk Gloves', s: 'hands', cls: 'gunslinger', q: 2, sfx: 'hawk' }] } };
const rat = (x, z) => ({ x, z, map: RIC });
const RIC_QUESTS = {
  ric_tour: { n: 'The Capital on the James', giver: 'ric_boss', lvl: 10, req: [], at: rat(92, 39),
    text: 'Learn the city before you fight for it. Meet Mr. Branch at the Exchange Bank, Mr. Ginter at the Tobacco Exchange, Mrs. Carrington at the Spotswood and the stationmaster at the Broad Street depot.',
    obj: [{ k: 'talk', npc: 'ric_bank', n: 1, d: 'Meet Mr. Branch at the bank' }, { k: 'talk', npc: 'ric_exch', n: 1, d: 'Meet Mr. Ginter at the Tobacco Exchange' },
      { k: 'talk', npc: 'ric_inn', n: 1, d: 'Meet Mrs. Carrington at the Spotswood' }, { k: 'talk', npc: 'ric_station', n: 1, d: 'Meet the stationmaster at the depot' }],
    xp: 1300, money: 500, done: 'Good. Tredegar teaches every trade, and its masters teach the rest.' },
  ric_hounds: { n: 'Out of the Slag', giver: 'ric_tredegar', lvl: 10, req: [], at: rat(TRED[0] - 40, TRED[1] + 6),
    text: 'Something in the iron we cast has learned to walk. Hounds of slag and scrap crawl out of the heaps along the canal and attack my puddlers. Break ten of them.',
    obj: [{ k: 'kill', mobs: ['ric_hound'], n: 10, d: 'Tredegar Slag Hounds' }], xp: 1600, money: 450, gear: 'wrist', done: 'Ten. My men can work the night shift again.' },
  ric_belle: { n: 'Belle Isle', giver: 'ric_ferry', lvl: 10, req: [], at: rat(BELLE[0], BELLE[1]),
    text: 'Cross the footbridge from the iron works to Belle Isle. The prisoners who starved there have come back as haints, and they drag down anyone who sets foot on the rocks. Lay ten to rest.',
    obj: [{ k: 'kill', mobs: ['ric_haunt'], n: 10, d: 'Belle Isle Haunts laid to rest' }], xp: 1600, money: 450, gear: 'hands', done: 'God rest them. Whatever coat they wore.' },
  ric_cinders: { n: 'Pig Iron', giver: 'ric_tredegar', lvl: 10, req: [], at: rat(TRED[0] - 40, TRED[1] + 6),
    text: 'The slag hounds dragged off a dozen pigs of good iron when they ran. Bring me six from along the canal bank before the scrap men find them.',
    obj: [{ k: 'pick', item: 'ric_pig', n: 6, d: 'Pigs of Iron' }], xp: 1300, money: 450, done: 'Back in the furnace they go. Iron doesn\'t care who cast it.' },
  ric_lanterns: { n: 'The Blue Lantern Society', giver: 'ric_detective', lvl: 11, req: [], at: rat(150, 160),
    text: 'Washington\'s spies meet in the old Libby warehouse on the canal: the Blue Lantern Society. They cut our telegraph and blow our bridges. Put eight of them down.',
    obj: [{ k: 'kill', mobs: ['ric_lantern'], n: 8, d: 'Blue Lantern Saboteurs' }], xp: 1800, money: 480, gear: 'legs', done: 'Good. Main Street will be a little safer tonight.' },
  ric_letters: { n: 'Letters to Washington', giver: 'ric_detective', lvl: 11, req: [], at: rat(150, 160),
    text: 'Each saboteur carries letters in cipher for Washington. Bring me six, and the War Office will know what Washington knows.',
    obj: [{ k: 'drop', mobs: ['ric_lantern'], ch: 0.5, item: 'Cipher Letter to Washington', n: 6, d: 'Cipher Letters' }], xp: 1700, money: 600, done: 'Every one names a clerk in this city. We will find them all.' },
  ric_hollywood: { n: 'Under the Pyramid', giver: 'ric_chaplain', lvl: 11, req: [], at: rat(HOLLY[0], HOLLY[1]),
    text: 'The soldiers buried round the stone pyramid in Hollywood Cemetery are rising, and they don\'t know which war they are in. Put eight to rest.',
    obj: [{ k: 'kill', mobs: ['ric_revenant'], n: 8, d: 'Hollywood Revenants laid to rest' }], xp: 1900, money: 500, gear: 'chest', done: 'God keep them. Each one wore our gray.' },
  ric_vampire: { n: 'The Hollywood Vampire', giver: 'ric_widow', lvl: 12, req: ['ric_tour'], at: rat(HOLLY[0] - 10, HOLLY[1] + 20),
    text: 'A pale gentleman in a tall hat walks among the tombs of Hollywood at night. He was buried in a mausoleum there before the war. Folk who meet him are found white as paper in the morning. End him. Bring friends.',
    obj: [{ k: 'kill', mobs: ['ric_vampire'], n: 1, d: 'The Hollywood Vampire' }], xp: 2800, money: 1200, gq: 2, done: 'The bell is quiet tonight. You have Richmond\'s thanks.' },
};
const RIC_ORDER = ['ric_tour', 'ric_hounds', 'ric_belle', 'ric_cinders', 'ric_lanterns', 'ric_letters', 'ric_hollywood', 'ric_vampire'];
D.RIC_QUESTS = RIC_ORDER.slice();

W.defineRegion({
  id: RIC, n: 'Richmond', home: 'Richmond', state: 'Virginia', side: 'confed', lvl: [10, 13], capital: true, lon: -77.44, lat: 37.54,
  sky: { hor: 0xe8dcc8, top: 0x5a88c4, sun: 0xfff0d0, k: 0.34 }, noDust: true,
  height: W.richmondHeight, buildings: W.RIC_BUILDINGS, streets: RIC_STREETS,
  start: { x: -40, z: -156 }, grave: { x: -160, z: -200 }, rail: { x: -40, z: -156, npc: 'ric_station' },
  labels: [['Richmond', 0, -190], ['Capitol Square', CAPSQ[0], CAPSQ[1] + 20], ['James River', 60, jamesZ(60)], ['Belle Isle', BELLE[0], BELLE[1]], ['Tredegar Iron Works', TRED[0], TRED[1] - 26],
    ['Hollywood Cemetery', HOLLY[0], HOLLY[1] - 50], ['Church Hill', CHURCH[0], CHURCH[1] - 30], ['Chimborazo', 276, 90], ['Shockoe Bottom', 150, 90], ['Main Street', -100, 4], ['Broad Street', 60, -164], ['The Canal', 40, 184]],
  area(x, z) {
    const dr = z - jamesZ(x);
    if (Math.hypot(x - BELLE[0], z - BELLE[1]) < BELLE[2] + 2) return 'Belle Isle';
    if (dr > 24) return 'Manchester Shore';
    if (Math.abs(dr) < 24) return 'James River';
    if (Math.hypot(x - TRED[0], z - TRED[1]) < 40) return 'Tredegar Iron Works';
    if (Math.hypot(x - HOLLY[0], z - HOLLY[1]) < HOLLY[2] + 4) return 'Hollywood Cemetery';
    if (Math.hypot(x - CHURCH[0], z - CHURCH[1]) < 40) return 'Church Hill';
    if (x > 240 && z > 20) return 'Chimborazo';
    if (Math.abs(z - 184) < 8) return 'The Canal';
    if (x > -40 && x < 40 && z > -76 && z < -4) return 'Capitol Square';
    if (x > 110 && x < 190 && z > 0) return 'Shockoe Bottom';
    if (z < -150) return 'Broad Street';
    return 'Richmond';
  },
  npcs: RIC_NPCS, trainers: RIC_TRAINERS, mobs: RIC_MOBS, named: RIC_NAMEDLOOT,
  spawns: [['ric_hound', TRED[0] - 40, TRED[1] + 10, 20, 8], ['ric_hound', TRED[0] - 74, TRED[1] - 6, 10, 3],
    ['ric_haunt', BELLE[0], BELLE[1], 16, 8], ['ric_haunt', BELLE[0] + 14, BELLE[1] + 8, 6, 3],
    ['ric_lantern', 150, 162, 16, 8], ['ric_lantern', 190, 168, 10, 3],
    ['ric_revenant', HOLLY[0], HOLLY[1], 30, 8], ['ric_revenant', HOLLY[0] + 10, HOLLY[1] + 36, 12, 4], ['ric_vampire', HOLLY[0] - 10, HOLLY[1] + 24, 1, 1],
    ['ric_provost', -22, -6, 1, 1], ['ric_provost', 22, -78, 1, 1], ['ric_provost', -40, -146, 1, 1], ['ric_provost', 112, -116, 1, 1], ['ric_provost', 204, -32, 1, 1], ['ric_provost', -200, 0, 1, 1]],
  picks: { ric_pig: { hint: 'A pig of cast iron stamped TREDEGAR. The superintendent wants it.' } },
  pickups: [['ric_pig', TRED[0] - 40, 180, 30, 8, 'Pig of Iron']],
  quests: RIC_QUESTS, order: RIC_ORDER,
  explore: [['Capitol Square', CAPSQ[0], CAPSQ[1], 26], ['The Gray House', 112, -116, 14], ['Broad Street Depot', -40, -160, 14], ['Main Street', -60, 4, 18], ['Tredegar Iron Works', TRED[0], TRED[1], 22],
    ['Belle Isle', BELLE[0], BELLE[1], 18], ['Libby Prison', 150, 150, 14], ['Church Hill', CHURCH[0], CHURCH[1], 20], ['Chimborazo', 276, 80, 18], ['Hollywood Cemetery', HOLLY[0], HOLLY[1], 26]],
  mailboxes: [{ x: -26, z: 6 }, { x: -40, z: -150 }], forge: { x: TRED[0], z: TRED[1] - 20, n: 'Tredegar forge' },
  rails: [[RIC, 'nola', 10], [RIC, 'savannah', 10], [RIC, 'phoenix', 10], [RIC, 'chicago', 10], [RIC, 'nyc', 10], [RIC, 'minneapolis', 10], [RIC, 'washington', D.SIDE_RAIL_LVL || 15]],
  bankers: ['ric_bank'], auctioneers: ['ric_exch'],
  acts: { ric_smith: 'bess', ric_tanner: 'crane', ric_tailor: 'pruitt', ric_apoth: 'mabry', ric_xsmith: 'kettle', ric_xleather: 'navarro', ric_livery: 'juniper', ric_inn: 'ma' },
  svc: { ric_bank: ['bank'], ric_exch: ['bank'], ric_post: ['bank'], ric_station: ['travel'], ric_livery: ['travel'], ric_inn: ['vendor'], ric_mentor: ['trainer'],
    ric_smith: ['trainer'], ric_tanner: ['trainer'], ric_tailor: ['trainer'], ric_apoth: ['trainer'], ric_xsmith: ['trainer', 'vendor'], ric_xleather: ['trainer', 'vendor'] },
  notes: { ric_bank: 'Bank vault', ric_exch: 'Trading board (auction)', ric_post: 'Post office and mailbox', ric_station: 'Rail to Spotsylvania, the open cities and (from level 15) Washington City', ric_livery: 'Horses for sale',
    ric_inn: 'Hotel, food and cooking supplies', ric_mentor: 'Trains every Calling', ric_smith: 'Smithing trainer, the Tredegar forge', ric_tanner: 'Leatherworking trainer', ric_tailor: 'Tailoring trainer',
    ric_apoth: 'Tonic Brewing trainer', ric_xsmith: 'Expert Smithing, plans', ric_xleather: 'Expert Leatherworking and Tailoring, patterns', ric_boss: 'Quartermaster, War Office goods' },
  factions: { waroffice: { n: 'The Confederate War Office', d: 'The Confederacy\'s generals, detectives and iron masters in Richmond. Friendly or better opens General Hollister\'s goods. Only Confederate riders can earn it.', qm: 'ric_boss', start: 0, side: 'confed' },
    bluelantern: { n: 'The Blue Lantern Society', d: 'Washington\'s saboteurs in Richmond, meeting in the old Libby warehouse. They hate you more with every one you put down.', start: -3000, enemy: true } },
  giverFaction: Object.fromEntries(RIC_ORDER.map(id => [RIC_QUESTS[id].giver, 'waroffice'])),
  killRep: { ric_hound: [['waroffice', 3]], ric_haunt: [['waroffice', 4]], ric_lantern: [['waroffice', 5], ['bluelantern', -10]], ric_revenant: [['waroffice', 5]], ric_vampire: [['waroffice', 160]] },
  factionGoods: { waroffice: [[4, 'hands', 2, 11, 'Cavalry Gauntlets of the Valley', 900], [5, 'neck', 2, 12, 'Southern Cross of Honor', 1600], [6, 'weapon', 3, 13, 'Presentation Whitworth Rifle', 3600]] },
  questRep: { ric_vampire: 500 },
});
if (D.addShop) {
  D.addShop('gun_wd', { npc: 'wd_gun', map: WD, kind: 'gun', x: SPOTSY[0] + 44, z: SPOTSY[1] - 10, face: 1, wl: [5, 7, 9], al: [6, 8], n: 'Corporal Beau Kemper', t: 'Armorer', col: gray, hat: slouch });
  D.addShop('out_wd', { npc: 'wd_out', sex: 'f', map: WD, kind: 'outfit', x: SPOTSY[0] + 44, z: SPOTSY[1] + 10, face: -1, al: [5, 7, 9], n: 'Miss Dorcas Lightfoot', t: 'Outfitter', col: 0x4a2a3a, hat: 0x2a1a24 });
  D.addShop('gun_ric', { npc: 'ric_gun', map: RIC, kind: 'gun', x: 60, z: -36, face: 1, wl: [10, 12, 14], al: [11, 13], n: 'Mr. Elias Spiller', t: 'Gunmaker', col: 0x2a2220, hat: 0x1a1414 });
  D.addShop('out_ric', { npc: 'ric_out', sex: 'f', map: RIC, kind: 'outfit', x: 74, z: -36, face: 1, al: [10, 12, 14], n: 'Miss Varina Cabell', t: 'Outfitter', col: 0x4a2a3a, hat: 0x2a1a24 });
}
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['qwilderness', 1, 'Mustered In, Gray', 'Complete every quest in the Wilderness.', 20, 1, ch => D.WD_QUESTS.filter(id => id !== 'wd_capital').every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_wilderness', 2, 'Through the Thickets', 'Visit Camp Ellwood, Wilderness Tavern, Saunders Field, Germanna Ford, the Burning Woods, the Widow Tapp Farm, Chancellorsville, the Bloody Angle, Spotsylvania Court House and the Brock Road.', 15, 10,
    ch => D.EXPLORE.filter(X => X[4] === WD && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['mulehorror', 3, 'The Angle Sleeps', 'Defeat the Mule Shoe Horror.', 10, 1, 'kill:wd_horror']);
  add(['qrichmond', 1, 'The Capital on the James', 'Complete every quest in Richmond.', 20, 1, ch => D.RIC_QUESTS.every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['ex_richmond', 2, 'Seven Hills', 'Visit Capitol Square, the Gray House, the Broad Street Depot, Main Street, Tredegar, Belle Isle, Libby Prison, Church Hill, Chimborazo and Hollywood Cemetery.', 15, 10,
    ch => D.EXPLORE.filter(X => X[4] === RIC && ((ch.ach && ch.ach.ex) || {})[X[0]]).length]);
  add(['hollyvamp', 3, 'Stake in the Ground', 'Defeat the Hollywood Vampire.', 10, 1, 'kill:ric_vampire']);
}
if (D.REGION_MATS && D.addRegionMats) D.addRegionMats(WD, 'Brock Road Bog Iron', 'Gold Vein Quartz', 'Dogwood Bark', 'Ember Fern', 'Spotsylvania Homespun', 'The Wilderness: bog iron in the runs, gold in the Rapidan quartz the old mines worked, dogwood bark for fever, ferns that grow out of the ash.');
// fishing: smallmouth and catfish in the Rapidan, shad, catfish and gar below the falls of the James
if (D.WATERS && D.WATER_Y) { D.WATERS[WD] = [{ smallmouth: 3, catfish: 3, pickerel: 2, bluegill: 2 }, 1]; D.WATER_Y[WD] = W.WD_WATER.river; D.WATERS[RIC] = [{ shad: 4, catfish: 4, striper: 2, carp: 2, gar: 1 }, 2]; D.WATER_Y[RIC] = W.RIC_WATER.river; }
if (D.fillNamedCallings) D.fillNamedCallings();

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
