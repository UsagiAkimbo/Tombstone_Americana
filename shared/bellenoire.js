// TOMBSTONE: AMERICANA - 0.69: Belle Noire, Black Noon Rising's second raid (20 riders, level 50), on the rice island
// south of Butler Island on the Altamaha. A rice plantation that burned in 1864, where the widow of its last master has
// called the old planter families home as a coven, with the mesmerists of the Lyceum of the Veil in their pay, and has
// sold the river to the Red Widow for the old order back. Six bosses: the Drowned Overseer in the flooded field at the
// landing, Judge Ashworth in the library, the Factor in the counting room, the Black Dog of Belle Noire in the garden,
// Lady Haverford the Seer in the attic, and in the cellar chapel the Coven Mother, Mistress Celestine Marchbanks.
// The people who were enslaved at Belle Noire are not monsters here: the coven keeps their spirits in iron jars, and when
// riders break the coven's hold they stand with the riders against the Coven Mother.
// Each boss drops four pieces (the Coven Mother five, with one legendary chance), and each loots once a week per rider.
(function (root) {
'use strict';
const isNode = typeof require === 'function' && typeof module !== 'undefined';
const S = isNode ? require('./sim.js') : root.WWS;
const C = isNode ? require('./content.js') : root.WWC;
const { World, D, W } = S;
const M = 'altamaha', RG = 'bellenoire';
if (!W.AR_RAIDDOOR) return;

// walkable rectangles [x0, z0, x1, z1]; neighbours overlap
W.BELLENOIRE = [
  [-12, -6, 12, 14],        // the rice landing on the Butler River
  [-40, -70, 40, -4],       // the flooded field below the house, with the old trunk gate
  [-10, -130, 10, -66],     // the avenue of live oaks
  [-44, -170, 44, -126],    // the front lawn and the portico
  [-24, -214, 24, -166],    // the great hall, open to the sky where it burned
  [-90, -214, -20, -180],   // the library, west wing
  [20, -214, 90, -180],     // the counting room, east wing
  [-24, -250, 24, -210],    // the back gallery
  [-80, -320, 80, -246],    // the garden and the kennels
  [60, -360, 84, -316],     // the attic stair
  [40, -420, 120, -356],    // the attic: the Seer's parlor
  [-84, -360, -60, -316],   // the cellar stair
  [-150, -440, -50, -356],  // the cellar chapel, where the coven meets
];
W.ROOMS[RG] = W.BELLENOIRE;
W.BN_START = { x: 0, z: 8 };
W.BN_EXIT = { x: 0, z: 12 };
W.BN_SPAWNS = [
  ['bn_regulator', -10, -16], ['bn_regulator', 10, -16],
  ['bn_drowned', -26, -30], ['bn_drowned', 26, -30], ['bn_drowned', -20, -58], ['bn_drowned', 20, -58],
  ['bn_overseer', 0, -42],
  ['bn_regulator', -6, -90], ['bn_regulator', 6, -90], ['bn_regulator', -6, -112], ['bn_regulator', 6, -112],
  ['bn_cousin', -30, -140], ['bn_cousin', 30, -140], ['bn_occultist', -20, -158], ['bn_occultist', 20, -158], ['bn_widowling', -38, -160], ['bn_widowling', 38, -160],
  ['bn_cousin', -14, -180], ['bn_cousin', 14, -180], ['bn_shade', 0, -200],
  ['bn_occultist', -36, -190], ['bn_occultist', -36, -206],
  ['bn_judge', -66, -197],
  ['bn_cousin', 36, -190], ['bn_cousin', 36, -206],
  ['bn_factor', 66, -197],
  ['bn_shade', -12, -230], ['bn_shade', 12, -230],
  ['bn_widowling', -60, -260], ['bn_widowling', 60, -260], ['bn_whelpk', -40, -300], ['bn_whelpk', 40, -300],
  ['bn_hound', 0, -284],
  ['bn_occultist', 72, -330], ['bn_shade', 52, -370], ['bn_shade', 108, -370], ['bn_cousin', 52, -408], ['bn_cousin', 108, -408],
  ['bn_seer', 80, -392],
  ['bn_occultist', -72, -330], ['bn_shade', -140, -370], ['bn_shade', -60, -370], ['bn_cousin', -140, -430], ['bn_cousin', -60, -430],
  ['bn_mother', -100, -406],
];
const BOSSES = ['bn_overseer', 'bn_judge', 'bn_factor', 'bn_hound', 'bn_seer', 'bn_mother'];
D.BN_BOSSES = BOSSES;
const rd = { dng: true, raid: true };
const X = (o) => Object.assign(o, rd);
Object.assign(D.MOBS, {
  bn_regulator: X({ n: 'Belle Noire Regulator', kind: 'human', lvl: [49, 49], model: 'human', col: 0x3a3428, hat: 0x1a1610, kerchief: 0x5a1a1a, elite: true, hpMul: 5, ranged: 22, speed: 1.0, atk: 3.0, social: 16, aggro: 14 }),
  bn_cousin: X({ n: 'Coven Cousin', kind: 'human', lvl: [49, 50], model: 'human', col: 0x141418, hat: null, kerchief: 0x6a3a8a, look: 'bonnet', skirt: true, sex: 'f', elite: true, hpMul: 4.6, ranged: 24, speed: 1.0, atk: 3.0, social: 16, aggro: 13, school: 'shadow' }),
  bn_occultist: X({ n: 'Lyceum Hexmonger', kind: 'human', lvl: [49, 50], model: 'human', col: 0x1a1a2a, hat: 0x0e0e16, kerchief: 0x6a3a8a, look: 'tophat', elite: true, hpMul: 4.6, ranged: 24, speed: 1.0, atk: 3.0, social: 16, aggro: 13, school: 'shadow' }),
  bn_shade: X({ n: 'Marchbanks Ancestor', kind: 'undead', lvl: [50, 50], model: 'wraith', col: 0xd8d0c0, glow: 0x9a80c0, elite: true, hpMul: 5.2, ranged: 22, speed: 1.0, atk: 3.0, social: 16, aggro: 14, school: 'shadow' }),
  bn_widowling: X({ n: 'Belle Noire Widowling', kind: 'spider', lvl: [50, 50], model: 'spider', beast: 'spider', col: 0x140808, glow: 0xd01818, scale: 1.4, elite: true, hpMul: 5, speed: 1.1, atk: 3.0, social: 16, aggro: 13, school: 'shadow' }),
  bn_drowned: X({ n: 'Drowned Overseer', kind: 'undead', lvl: [49, 49], model: 'human', col: 0x4a4a3a, hat: 0x2a2a1e, kerchief: 0x3a3a2a, hunch: true, elite: true, hpMul: 4.6, speed: 0.95, atk: 3.0, social: 16, aggro: 13 }),
  bn_whelpk: X({ n: 'Black Dog Whelp', kind: 'beast', lvl: [50, 50], model: 'wolf', beast: 'gaunt', col: 0x0e0c0c, glow: 0xff2010, scale: 1.3, elite: true, hpMul: 4.6, speed: 1.15, atk: 3.0, social: 16, aggro: 14, school: 'shadow' }),
  // what the bosses call in
  bn_drownling: X({ n: 'Drowned Hireling', kind: 'undead', lvl: [49, 49], model: 'human', col: 0x4a4a3a, hat: 0x2a2a1e, hunch: true, speed: 1.0, atk: 2.5, social: 0, aggro: 25, noloot: true }),
  bn_bailiff: X({ n: 'Ashworth\'s Bailiff', kind: 'human', lvl: [50, 50], model: 'human', col: 0x2a2a2a, hat: 0x141414, look: 'bowler', speed: 1.05, atk: 2.5, social: 0, aggro: 25, noloot: true }),
  bn_clerk: X({ n: 'Factor\'s Clerk', kind: 'human', lvl: [50, 50], model: 'human', col: 0x3a3a3a, hat: null, kerchief: 0x1a1a1a, ranged: 22, speed: 1.0, atk: 2.5, social: 0, aggro: 25, noloot: true, school: 'shadow' }),
  bn_whelp: X({ n: 'Black Dog Pup', kind: 'beast', lvl: [50, 50], model: 'wolf', beast: 'gaunt', col: 0x0e0c0c, glow: 0xff2010, scale: 0.8, speed: 1.2, atk: 2.4, social: 0, aggro: 25, noloot: true }),
  bn_mirror: X({ n: 'Shade in the Glass', kind: 'undead', lvl: [50, 50], model: 'wraith', col: 0xc8d0e0, glow: 0xa0b0ff, speed: 1.0, atk: 2.5, social: 0, aggro: 25, noloot: true, school: 'shadow' }),
  bn_sister: X({ n: 'Coven Sister', kind: 'human', lvl: [51, 51], model: 'human', col: 0x0e0a10, hat: null, kerchief: 0xc01818, look: 'bonnet', skirt: true, sex: 'f', ranged: 22, speed: 1.0, atk: 2.6, social: 0, aggro: 25, noloot: true, school: 'shadow' }),
  // the bosses
  bn_overseer: X({ n: 'Overseer Jubal Craddock, the Drowned Man', kind: 'undead', lvl: [50, 50], model: 'human', col: 0x3a3a2e, hat: 0x1e1e16, kerchief: 0x3a3a2a, hunch: true, elite: true, boss: true, scale: 2.4, speed: 0.95, atk: 3.1, social: 0, aggro: 22, hpMul: 130 }),
  bn_judge: X({ n: 'Judge Leland Ashworth, the Hanging Judge', kind: 'human', lvl: [50, 50], model: 'human', col: 0x0e0e0e, hat: 0x0a0a0a, kerchief: 0xe8e0d0, look: 'tophat', elite: true, boss: true, scale: 2.0, ranged: 26, speed: 0.95, atk: 3.1, social: 0, aggro: 22, school: 'shadow', hpMul: 135 }),
  bn_factor: X({ n: 'Mr. Hollis Greaves, the Factor', kind: 'human', lvl: [50, 50], model: 'human', col: 0x3a3a3e, hat: 0x1a1a1a, kerchief: 0x1a1a1a, look: 'bowler', elite: true, boss: true, scale: 2.0, ranged: 24, speed: 0.95, atk: 3.1, social: 0, aggro: 22, school: 'shadow', hpMul: 140 }),
  bn_hound: X({ n: 'The Black Dog of Belle Noire', kind: 'beast', lvl: [51, 51], model: 'wolf', beast: 'gaunt', col: 0x0a0808, glow: 0xff2010, elite: true, boss: true, scale: 4.2, speed: 1.0, atk: 3.2, social: 0, aggro: 22, school: 'shadow', hpMul: 150 }),
  bn_seer: X({ n: 'Lady Arabella Haverford, the Seer', kind: 'human', lvl: [51, 51], model: 'human', col: 0x1a1020, hat: null, kerchief: 0x9a80c0, look: 'bonnet', skirt: true, sex: 'f', elite: true, boss: true, scale: 1.9, ranged: 26, speed: 0.95, atk: 3.2, social: 0, aggro: 22, school: 'shadow', hpMul: 155 }),
  bn_mother: X({ n: 'Mistress Celestine Marchbanks, the Coven Mother', kind: 'human', lvl: [52, 52], model: 'human', col: 0x0a080a, hat: null, kerchief: 0xc01818, look: 'bonnet', skirt: true, sex: 'f', elite: true, boss: true, scale: 2.2, ranged: 28, speed: 0.95, atk: 3.3, social: 0, aggro: 26, school: 'shadow', hpMul: 190 }),
});
D.RAID_BOSSES = Object.assign(D.RAID_BOSSES || {}, Object.fromEntries(BOSSES.map(b => [b, RG])));
D.DUNGEONS[RG] = { n: 'Belle Noire', map: RG, zone: M, door: W.AR_RAIDDOOR, start: W.BN_START, exit: W.BN_EXIT, exitName: 'The Rice Landing', exitTitle: 'Back to the steps of Belle Noire',
  spawns: W.BN_SPAWNS, min: 48, lo: 50, hi: 52, last: 'bn_mother', raid: 20, story: 'Black Noon Rising, chapter three',
  blurb: 'Belle Noire, a burned rice plantation on the Altamaha: a raid for 20 riders. Black Noon Rising, chapter three. Six bosses: the Drowned Overseer, Judge Ashworth, the Factor, the Black Dog of Belle Noire, Lady Haverford the Seer and the Coven Mother, Mistress Celestine Marchbanks.' };
D.GEO[RG] = { lon: -81.45, lat: 31.33, n: 'Belle Noire', state: 'Georgia' };
const E = (n, s, cls, sfx, q) => ({ n, s, cls, q: q || 3, sfx });
Object.assign(D.NAMED, {
  bn_overseer: { q: 3, ilb: 10, drops: 4, items: [
    E('Drowned Man\'s Lash', 'weapon', 'drifter', 'sidewinder'), E('Trunk-Gate Greaves', 'legs', 'warden', 'bulwark'), E('Hurricane of Twenty-Four Charm', 'trinket', 'lamplighter', 'preacher'),
    E('Waterlogged Wide-Brim', 'head', 'gunslinger', 'rattler'), E('Dike-Breaker Maul', 'weapon', 'warden', 'buffalo'), E('River-Mud Bracers', 'wrist', 'hexer', 'prophet'),
    E('Tidewater Galvanic Pump', 'weapon', 'madsci', 'prophet'), E('Floodgate Pauldrons', 'shoulders', 'usoldier', 'bulwark'), E('Rice-Trunk Key', 'neck', 'csoldier', 'gun'),
    E('Silted Signet', 'finger', 'drifter', 'hawk')] },
  bn_judge: { q: 3, ilb: 10, drops: 4, items: [
    E('The Hanging Judge\'s Gavel', 'weapon', 'lamplighter', 'prophet'), E('Black Robe of the Bench', 'chest', 'hexer', 'raven'), E('Writ of Habeas Corpus', 'offhand', 'lamplighter', 'preacher'),
    E('Bailiff\'s Billy', 'weapon', 'warden', 'buffalo'), E('Ashworth\'s Pince-Nez', 'head', 'madsci', 'prophet'), E('Sentencing Revolver', 'weapon', 'gunslinger', 'rattler'),
    E('Law-Library Bracers', 'wrist', 'usoldier', 'gun'), E('Courthouse Bell Charm', 'trinket', 'csoldier', 'bulwark'), E('Judge\'s Watch Chain', 'neck', 'drifter', 'sidewinder'),
    E('Overruled', 'finger', 'hexer', 'prophet')] },
  bn_factor: { q: 3, ilb: 11, drops: 4, items: [
    E('Factor\'s Ledger', 'offhand', 'hexer', 'prophet'), E('Commission Clerk\'s Sleeves', 'wrist', 'lamplighter', 'prophet'), E('Carolina Gold Scales', 'trinket', 'madsci', 'prophet'),
    E('Bale-Hook Knives', 'weapon', 'drifter', 'sidewinder'), E('Counting-House Waistcoat', 'chest', 'gunslinger', 'hawk'), E('Mortgage-Breaker Shield', 'offhand', 'warden', 'bulwark'),
    E('Greaves\'s Bowler', 'head', 'usoldier', 'bulwark'), E('Promissory Note Charm', 'trinket', 'csoldier', 'gun'), E('Sea Island Cotton Sash', 'waist', 'lamplighter', 'preacher'),
    E('Factor\'s Pocket Pistol', 'weapon', 'gunslinger', 'rattler')] },
  bn_hound: { q: 3, ilb: 11, drops: 4, items: [
    E('Black Dog Hide Duster', 'back', 'drifter', 'hawk'), E('Hellhound Collar', 'neck', 'warden', 'bulwark'), E('Ember-Eye Charm', 'trinket', 'gunslinger', 'rattler'),
    E('Kennel-Iron Gauntlets', 'hands', 'usoldier', 'bulwark'), E('Howl of Belle Noire', 'weapon', 'hexer', 'whirlwind'), E('Garden-Maze Boots', 'feet', 'drifter', 'sidewinder'),
    E('Black Dog Fang Hatchet', 'weapon', 'warden', 'buffalo'), E('Moonlit Hedge Mantle', 'shoulders', 'lamplighter', 'prophet'), E('Leash of the Familiar', 'waist', 'madsci', 'prophet'),
    E('Hound\'s-Tooth Ring', 'finger', 'csoldier', 'gun')] },
  bn_seer: { q: 3, ilb: 12, drops: 4, items: [
    E('Haverford Crystal', 'offhand', 'hexer', 'prophet'), E('Seer\'s Mourning Veil', 'head', 'lamplighter', 'prophet'), E('Scrying-Glass Galvanic Lens', 'weapon', 'madsci', 'prophet'),
    E('Attic-Dust Shawl', 'back', 'hexer', 'raven'), E('Second Sight', 'weapon', 'gunslinger', 'rattler'), E('Tarot-Card Bracers', 'wrist', 'drifter', 'hawk'),
    E('Silvered Mirror Shield', 'offhand', 'warden', 'bulwark'), E('Widow\'s Weeds Gown', 'chest', 'lamplighter', 'preacher'), E('Locket of the Lost', 'neck', 'usoldier', 'gun'),
    E('Seventh Daughter Ring', 'finger', 'csoldier', 'bulwark')] },
  bn_mother: { q: 3, ilb: 13, drops: 5, items: [
    E('The Coven Mother\'s Black Veil', 'head', 'hexer', 'prophet', 4), E('Grimoire of Belle Noire', 'offhand', 'lamplighter', 'prophet'), E('Marchbanks Cane of Office', 'weapon', 'lamplighter', 'preacher'),
    E('Old Order\'s End', 'weapon', 'gunslinger', 'rattler'), E('Coven-Breaker', 'weapon', 'warden', 'buffalo'), E('Unbound Galvanic Engine', 'weapon', 'madsci', 'prophet'),
    E('Widow\'s Bargain Dagger', 'weapon', 'drifter', 'sidewinder'), E('Mourning Silk Gown', 'chest', 'hexer', 'raven'), E('Mistress\'s Keys', 'trinket', 'madsci', 'prophet'),
    E('Chapel Candle Pauldrons', 'shoulders', 'warden', 'bulwark'), E('Freedom Bell', 'trinket', 'lamplighter', 'preacher'), E('Belle Noire Spencer', 'weapon', 'usoldier', 'gun'),
    E('Belle Noire Whitworth', 'weapon', 'csoldier', 'gun'), E('Red Hourglass Signet', 'finger', 'drifter', 'hawk')] },
});
// the raid quests, from the Pinkerton agent on the steps and from Mother Ruth on the Ridge
const atDoor = { x: W.AR_RAIDDOOR.x + 7, z: W.AR_RAIDDOOR.z - 4, map: M };
Object.assign(D.QUESTS, {
  bn_unbound: { n: 'Unbound', giver: 'ar_rootdoc', lvl: 50, req: [], at: atDoor,
    text: 'The jars you brought me were the small ones, child. The great jars are in that house, and Lady Haverford keeps them in her attic to see by. Every soul who was buried at Belle Noire is in them. Take twenty riders up the avenue, break the Seer, and let them out.',
    obj: [{ k: 'kill', mobs: ['bn_seer'], n: 1, d: 'Lady Arabella Haverford, the Seer' }], xp: 80000, money: 30000, gq: 3,
    done: 'I felt them go by, all at once, like a wind off the river. Deacon Grant rang the church bell for an hour and nobody asked him why. Thank you, child. Thank you.' },
  bn_mother: { n: 'The Coven Mother', giver: 'ar_hale', lvl: 50, req: [], at: atDoor,
    text: 'Mistress Celestine Marchbanks, widow of the last master of Belle Noire, called her kin home, hired the Lyceum, and sold the river to the Red Widow for the old order back. Twenty riders, through the house, and down into the cellar chapel where the coven meets. End it.',
    obj: [{ k: 'kill', mobs: ['bn_mother'], n: 1, d: 'Mistress Celestine Marchbanks' }], xp: 110000, money: 45000, gear: 'neck', gq: 4,
    done: 'In her prayer book, a map: a crater in the desert, and under it a cave, and under that a web. The Deep Web, Death Valley. And a line in her hand: the Widow keeps the feathered serpent there. That is where it ends.' },
});
D.BN_QUESTS = ['bn_unbound', 'bn_mother'];
D.QUEST_ORDER.push(...D.BN_QUESTS);

// ================= boss fights =================
function say(w, e, txt) { w.ev({ e: 'say', s: e.id, n: e.name, txt, map: e.map, inst: e.inst, x: e.x, z: e.z }); }
const msg = (w, e, txt) => w.ev({ e: 'msg', txt, k: 'err', map: e.map, inst: e.inst });
const tellAll = (w, e, txt) => w.ev({ e: 'msg', txt, k: 'quest', map: e.map, inst: e.inst });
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
const tankOf = (e) => { const t = e.threat && [...e.threat.entries()].sort((a, b) => b[1] - a[1])[0]; return t ? t[0] : 0; };
const pick = (w, e, r, n, notTank) => { let pl = C.partyIn(w, e, r); if (notTank && pl.length > 1) { const tk = tankOf(e); pl = pl.filter(p => p.id !== tk); } const out = []; while (pl.length && out.length < n) out.push(pl.splice(Math.floor(w.rand() * pl.length), 1)[0]); return out; };
const curse = (w, e, v, id, name, dur, per) => { v.auras = v.auras.filter(a => a.id !== id); v.auras.push({ id, name, kind: 'dot', t: dur, dur, v: per + e.lvl, every: 2, next: 2, ab: id, src: e.id, school: 'shadow' }); };
const stun = (w, e, v, t, name, line) => { v.auras = v.auras.filter(a => a.id !== 'bnstun'); v.auras.push({ id: 'bnstun', name, kind: 'stun', t, dur: t, src: e.id }); if (v.cast) w.interruptCast(v); if (line) w.msg(v.id, line, 'err'); };
const buff = (v, id, name, t, mods) => { v.auras = v.auras.filter(a => a.id !== id); v.auras.push({ id, name, kind: 'buff', t, dur: t, mods }); };
World.bossHooks.push(function (w, e, tgt, dt) {
  if (!e.def.boss || e.map !== RG) return false;
  const hpF = e.hp / e.mhp;
  if (e.ty === 'bn_overseer') {
    // the lash at a rider who isn't holding him; the tide comes in over the field in rings; drowned men climb out of the water
    if ((e.lashT = (e.lashT === undefined ? 5 : e.lashT) - dt) <= 0) { e.lashT = e.enrage ? 6 : 8; for (const v of pick(w, e, 45, 2, true)) blast(w, e, v.x, v.z, 4, 1.6, 0.3, 'phys'); }
    if ((e.tideT = (e.tideT === undefined ? 10 : e.tideT) - dt) <= 0) { e.tideT = e.enrage ? 10 : 14; say(w, e, 'Open the trunk! Let the river in!'); msg(w, e, 'Black water floods the field. Get up on the dikes!'); for (const v of C.partyIn(w, e, 60)) blast(w, e, v.x, v.z, 5, 2.4, 0.3); }
    if ((e.grabT = (e.grabT === undefined ? 12 : e.grabT) - dt) <= 0) { e.grabT = 15; const [v] = pick(w, e, 40, 1, true); if (v) stun(w, e, v, 3, 'Held Under', 'Drowned hands drag you under the black water!'); }
    for (const [k, atF] of [['a1', 0.75], ['a2', 0.5], ['a3', 0.25]]) if (!e[k] && hpF < atF) { e[k] = true; if (k === 'a3') e.enrage = true; msg(w, e, 'More drowned men climb out of the field.'); adds(w, e, 'bn_drownling', 4, 10); }
  } else if (e.ty === 'bn_judge') {
    // sentence: three riders held for the gallows; the gavel comes down round him; the court in contempt; bailiffs
    if ((e.senT = (e.senT === undefined ? 9 : e.senT) - dt) <= 0) { e.senT = e.enrage ? 10 : 13; say(w, e, 'The court finds you guilty. Sentence to be carried out at once.'); for (const v of pick(w, e, 55, 3, true)) stun(w, e, v, 3, 'Sentenced', 'Judge Ashworth sentences you. The rope tightens!'); }
    if ((e.gavT = (e.gavT === undefined ? 6 : e.gavT) - dt) <= 0) { e.gavT = e.enrage ? 7 : 10; msg(w, e, 'Order! The gavel comes down. Get clear of the bench!'); blast(w, e, e.x, e.z, 12, 2.4, 0.4, 'phys'); }
    if ((e.conT = (e.conT === undefined ? 14 : e.conT) - dt) <= 0) { e.conT = 16; msg(w, e, 'Judge Ashworth holds the whole room in contempt.'); for (const v of C.partyIn(w, e, 60)) curse(w, e, v, 'contempt', 'Contempt of Court', 10, 8); }
    for (const [k, atF] of [['b1', 0.66], ['b2', 0.33]]) if (!e[k] && hpF < atF) { e[k] = true; if (k === 'b2') e.enrage = true; say(w, e, 'Bailiffs! Clear my court!'); adds(w, e, 'bn_bailiff', 4, 10); }
  } else if (e.ty === 'bn_factor') {
    // the debt: a curse that grows on two riders; bales thrown; the clerks come with the books; the account closes
    if ((e.debtT = (e.debtT === undefined ? 6 : e.debtT) - dt) <= 0) { e.debtT = 10; say(w, e, 'Your account is overdrawn, I am afraid.'); for (const v of pick(w, e, 55, 2, false)) curse(w, e, v, 'factordebt', 'Compound Interest', 12, 12 + (e.enrage ? 6 : 0)); }
    if ((e.baleT = (e.baleT === undefined ? 4 : e.baleT) - dt) <= 0) { e.baleT = e.enrage ? 5 : 7; for (const v of pick(w, e, 50, 2, true)) blast(w, e, v.x, v.z, 4.5, 1.8, 0.3, 'phys'); }
    for (const [k, atF] of [['c1', 0.7], ['c2', 0.4]]) if (!e[k] && hpF < atF) { e[k] = true; msg(w, e, 'The Factor\'s clerks come out of the back room with their ledgers.'); adds(w, e, 'bn_clerk', 4, 10); }
    if (!e.enrage && hpF < 0.25) { e.enrage = true; say(w, e, 'The account is closed. Everything is forfeit!'); msg(w, e, 'The Factor calls in every debt at once. Get away from him!'); blast(w, e, e.x, e.z, 16, 2.8, 0.5); }
  } else if (e.ty === 'bn_hound') {
    // the howl stuns everyone near; it leaps on a rider; its eyes burn; the pups come out of the hedges
    if ((e.howlT = (e.howlT === undefined ? 10 : e.howlT) - dt) <= 0) { e.howlT = e.enrage ? 11 : 15; msg(w, e, 'The Black Dog howls. Every rider near it freezes!'); for (const v of C.partyIn(w, e, 16)) stun(w, e, v, 2, 'Frozen by the Howl', 'The howl goes through you and you cannot move!'); }
    if ((e.leapT = (e.leapT === undefined ? 5 : e.leapT) - dt) <= 0) { e.leapT = e.enrage ? 5 : 7; const [v] = pick(w, e, 55, 1, true); if (v) { msg(w, e, 'The Black Dog leaps!'); blast(w, e, v.x, v.z, 6, 1.6, 0.36, 'phys'); } }
    if ((e.eyeT = (e.eyeT === undefined ? 8 : e.eyeT) - dt) <= 0) { e.eyeT = 12; for (const v of pick(w, e, 60, 3, false)) curse(w, e, v, 'emberye', 'Ember Eyes', 8, 10); }
    for (const [k, atF] of [['w1', 0.75], ['w2', 0.5], ['w3', 0.25]]) if (!e[k] && hpF < atF) { e[k] = true; if (k === 'w3') e.enrage = true; msg(w, e, 'Pups pour out of the hedges with fire in their eyes.'); adds(w, e, 'bn_whelp', 5, 12); }
  } else if (e.ty === 'bn_seer') {
    // visions: a blast where each of four riders will stand; the crystal holds a rider; the mirrors give up shades; she draws on the jars
    if ((e.visT = (e.visT === undefined ? 6 : e.visT) - dt) <= 0) { e.visT = e.enrage ? 7 : 10; say(w, e, 'I see where you will fall...'); for (const v of pick(w, e, 60, 4, true)) blast(w, e, v.x, v.z, 5, 2.0, 0.32); }
    if ((e.cryT = (e.cryT === undefined ? 11 : e.cryT) - dt) <= 0) { e.cryT = 14; const [v] = pick(w, e, 50, 1, true); if (v) stun(w, e, v, 3.5, 'Lost in the Crystal', 'Lady Haverford draws you into her crystal!'); }
    if ((e.jarT = (e.jarT === undefined ? 15 : e.jarT) - dt) <= 0) { e.jarT = 18; msg(w, e, 'The Seer lays her hands on the great iron jars and draws on what is inside. The whole attic goes cold.'); for (const v of C.partyIn(w, e, 70)) curse(w, e, v, 'seerchill', 'Grave Chill', 10, 9); }
    for (const [k, atF] of [['s1', 0.7], ['s2', 0.45], ['s3', 0.2]]) if (!e[k] && hpF < atF) { e[k] = true; if (k === 's3') e.enrage = true; msg(w, e, 'Shades climb out of the attic mirrors.'); adds(w, e, 'bn_mirror', 4, 10); }
  } else if (e.ty === 'bn_mother') {
    // the hex on everyone; the cauldron boils over under riders; the coven sisters; the Widow's bargain; and at a third, the freed
    if ((e.hexT = (e.hexT === undefined ? 5 : e.hexT) - dt) <= 0) { e.hexT = 11; say(w, e, 'Belle Noire was ours, and it will be ours again.'); for (const v of C.partyIn(w, e, 70)) curse(w, e, v, 'motherhex', 'The Coven Mother\'s Hex', 10, 9 + (e.bargain ? 6 : 0)); }
    if ((e.caulT = (e.caulT === undefined ? 8 : e.caulT) - dt) <= 0) { e.caulT = e.bargain ? 7 : 10; msg(w, e, 'The coven\'s cauldron boils over!'); for (const v of pick(w, e, 60, 4, true)) blast(w, e, v.x, v.z, 5, 2.0, 0.32); }
    if ((e.slamT = (e.slamT === undefined ? 13 : e.slamT) - dt) <= 0) { e.slamT = 15; msg(w, e, 'The Coven Mother raises both hands. Get away from the altar!'); blast(w, e, e.x, e.z, 13, 2.6, 0.42); }
    for (const [k, atF] of [['k1', 0.8], ['k2', 0.6], ['k3', 0.45]]) if (!e[k] && hpF < atF) { e[k] = true; say(w, e, 'Sisters! To me!'); adds(w, e, 'bn_sister', 4, 12); }
    if (!e.bargain && hpF < 0.5) { e.bargain = true; e.dmgMul = (e.dmgMul || 1) * 1.15; say(w, e, 'Widow! I have paid you! Keep your bargain!'); msg(w, e, 'Red silk pours down from the chapel roof, and the Coven Mother drinks the Widow\'s venom from a silver cup.'); }
    if (!e.freed && hpF < 0.33) {
      e.freed = true; e.dmgMul = (e.dmgMul || 1) * 0.75;
      tellAll(w, e, 'The coven\'s hold is broken. The people of Belle Noire, free at last, stand between the riders and the Coven Mother, and her hexes break on them.');
      say(w, e, 'No! You belong to this house! You belong to me!');
      buff(e, 'bnfreed', 'Faced by the Freed', 60, { taken: 0.2 });
      for (const v of C.partyIn(w, e, 90)) { v.auras = v.auras.filter(a => a.id !== 'motherhex'); buff(v, 'bnfreed', 'The Freed Stand With You', 60, { taken: -0.2 }); }
    }
  }
  return false;
});
World.killHooks.push(function (w, m) {
  if (m.map !== RG) return;
  const clear = (ty) => { for (const e of w.ents.values()) if (e.inst === m.inst && e.kind === 'mob' && !e.dead && e.ty === ty) e.hp = 0; };
  const tell = (txt) => w.ev({ e: 'msg', txt, k: 'quest', map: m.map, inst: m.inst });
  if (m.ty === 'bn_overseer') { tell('Jubal Craddock sinks into the field he drowned in. The black water drains out through the trunk and runs clear.'); clear('bn_drownling'); }
  if (m.ty === 'bn_judge') { tell('Judge Ashworth falls across his bench. His law books burn without smoke.'); clear('bn_bailiff'); }
  if (m.ty === 'bn_factor') { tell('Mr. Greaves closes his ledger for the last time. Every page in it is blank.'); clear('bn_clerk'); }
  if (m.ty === 'bn_hound') { tell('The Black Dog of Belle Noire lies down in the garden, and the fire goes out of its eyes. It was only ever the coven\'s.'); clear('bn_whelp'); }
  if (m.ty === 'bn_seer') { tell('Lady Haverford\'s crystal cracks, and the iron bands burst off the great jars in her attic. Something passes through the house like a wind off the river, going home.'); clear('bn_mirror'); }
  if (m.ty === 'bn_mother') { tell('Mistress Celestine Marchbanks falls before her altar. The red silk rots on the chapel roof, and the bell at the Ridge begins to ring.'); clear('bn_sister'); }
});

// ================= deeds =================
if (D.EXPLORE) D.EXPLORE.push(['Belle Noire', 0, 0, 0, RG]);
if (D.ACH_BY) {
  const add = (a) => { if (D.ACH_BY[a[0]]) return; const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  for (const [id, n, t] of [['bn_overseer', 'Clear Water', 'Overseer Jubal Craddock'], ['bn_judge', 'Court Adjourned', 'Judge Leland Ashworth'], ['bn_factor', 'Paid in Full', 'Mr. Hollis Greaves, the Factor'],
    ['bn_hound', 'Let Sleeping Dogs Lie', 'the Black Dog of Belle Noire'], ['bn_seer', 'Unbound', 'Lady Arabella Haverford'], ['bn_mother', 'The End of the Old Order', 'Mistress Celestine Marchbanks']])
    add([id, 4, n, 'Kill ' + t + ' at Belle Noire.', id === 'bn_mother' ? 35 : 20, 1, 'kill:' + id]);
  add(['bn_clear', 4, 'Belle Noire', 'Kill all six bosses of Belle Noire, the 20-rider raid.', 50, 6, ch => BOSSES.filter(b => ch.ach && ch.ach.c && ch.ach.c['kill:' + b]).length]);
}

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
