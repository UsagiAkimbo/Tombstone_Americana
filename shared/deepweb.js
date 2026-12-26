// TOMBSTONE: AMERICANA - 0.70: the Red Widow's Deep Web, Black Noon Rising's last raid (40 riders, level 60), down the
// Widow's Mouth, a cave in the Black Mountains above Badwater in Death Valley. Seven bosses: the Cocoon Colossus at the
// foot of the silk descent; the Wagonmaster of the lost wagons of forty-nine, whom the Widow took into the ground; the
// Widow's three daughters in the loom hall, Spindle, Measure and Shears, who spin, measure and cut every thread of the
// Black Noon; the Consort, the Widow's half-eaten mate, in her larder; and in the deepest web the Red Widow herself, a
// black widow with a red body and a black hourglass, as big as a church. When she dies, the Black Noon is over.
// Each boss drops five pieces (the Widow six, with two legendary chances), and each loots once a week per rider.
(function (root) {
'use strict';
const isNode = typeof require === 'function' && typeof module !== 'undefined';
const S = isNode ? require('./sim.js') : root.WWS;
const C = isNode ? require('./content.js') : root.WWC;
const { World, D, W } = S;
const M = 'deathvalley', RG = 'deepweb';
if (!W.DV_RAIDDOOR) return;

// walkable rectangles [x0, z0, x1, z1]; neighbours overlap
W.DEEPWEB = [
  [-12, -6, 12, 14],        // the Widow's Mouth
  [-14, -80, 14, -4],       // the silk descent
  [-50, -140, 50, -76],     // the cocoon cavern
  [44, -120, 110, -100],    // the crawlway east
  [100, -200, 180, -100],   // the cavern of the lost wagons
  [130, -260, 150, -196],   // the drop
  [40, -380, 240, -256],    // the loom hall of the three daughters
  [130, -440, 150, -376],   // the larder passage
  [80, -520, 200, -436],    // the Consort's larder
  [130, -580, 150, -516],   // the last descent
  [40, -740, 240, -576],    // the Deep Web, where the Widow waits
];
W.ROOMS[RG] = W.DEEPWEB;
W.DW_START = { x: 0, z: 8 };
W.DW_EXIT = { x: 0, z: 12 };
W.DW_SPAWNS = [
  ['dw_zealot', -8, -24], ['dw_zealot', 8, -24], ['dw_broodling', -8, -50], ['dw_broodling', 8, -50], ['dw_broodling', 0, -66],
  ['dw_husk', -36, -90], ['dw_husk', 36, -90], ['dw_husk', -36, -130], ['dw_husk', 36, -130],
  ['dw_colossus', 0, -112],
  ['dw_weaver', 60, -110], ['dw_weaver', 92, -110],
  ['dw_wagoner', 112, -116], ['dw_wagoner', 170, -116], ['dw_wagoner', 112, -186], ['dw_wagoner', 170, -186], ['dw_zealot', 124, -150], ['dw_zealot', 160, -150],
  ['dw_wagonmaster', 140, -158],
  ['dw_broodling', 136, -220], ['dw_broodling', 144, -240],
  ['dw_silkguard', 60, -270], ['dw_silkguard', 220, -270], ['dw_weaver', 60, -370], ['dw_weaver', 220, -370], ['dw_zealot', 110, -280], ['dw_zealot', 170, -280],
  ['dw_spindle', 80, -324], ['dw_measure', 140, -344], ['dw_shears', 200, -324],
  ['dw_broodling', 136, -400], ['dw_broodling', 144, -420],
  ['dw_husk', 90, -446], ['dw_husk', 190, -446], ['dw_silkguard', 90, -510], ['dw_silkguard', 190, -510],
  ['dw_consort', 140, -484],
  ['dw_silkguard', 136, -540], ['dw_silkguard', 144, -560],
  ['dw_silkguard', 60, -590], ['dw_silkguard', 220, -590], ['dw_weaver', 60, -730], ['dw_weaver', 220, -730], ['dw_zealot', 90, -600], ['dw_zealot', 190, -600],
  ['dw_widow', 140, -670],
];
const BOSSES = ['dw_colossus', 'dw_wagonmaster', 'dw_spindle', 'dw_measure', 'dw_shears', 'dw_consort', 'dw_widow'];
D.DW_BOSSES = BOSSES;
const rd = { dng: true, raid: true };
const X = (o) => Object.assign(o, rd);
Object.assign(D.MOBS, {
  dw_zealot: X({ n: 'Black Noon Zealot', kind: 'human', lvl: [59, 59], model: 'human', col: 0x141010, hat: 0x0e0a08, kerchief: 0xc01818, look: 'tophat', elite: true, hpMul: 8, ranged: 24, speed: 1.0, atk: 3.2, social: 16, aggro: 14, school: 'shadow' }),
  dw_broodling: X({ n: 'Widow\'s Broodling', kind: 'spider', lvl: [59, 60], model: 'spider', beast: 'spider', col: 0x140808, glow: 0xd01818, scale: 1.4, elite: true, hpMul: 8, speed: 1.15, atk: 3.2, social: 16, aggro: 13, school: 'shadow' }),
  dw_husk: X({ n: 'Cocooned Husk', kind: 'undead', lvl: [59, 60], model: 'human', col: 0xd8d0c8, hat: null, kerchief: 0xc8c0b8, hunch: true, ash: true, elite: true, hpMul: 8.4, speed: 0.95, atk: 3.2, social: 16, aggro: 13 }),
  dw_weaver: X({ n: 'Deep Web Weaver', kind: 'spider', lvl: [60, 60], model: 'spider', beast: 'spider', col: 0x1a0808, glow: 0xff2010, scale: 1.8, elite: true, hpMul: 8.4, ranged: 22, speed: 1.05, atk: 3.2, social: 16, aggro: 14, school: 'shadow' }),
  dw_wagoner: X({ n: 'Lost Wagon Guard', kind: 'undead', lvl: [60, 60], model: 'human', col: 0x6a5a48, hat: 0x4a3a2a, kerchief: 0x5a4a38, hunch: true, elite: true, hpMul: 8.6, ranged: 24, speed: 0.95, atk: 3.3, social: 16, aggro: 14 }),
  dw_silkguard: X({ n: 'Widow\'s Silkguard', kind: 'spider', lvl: [60, 60], model: 'spider', beast: 'spider', col: 0x1a0606, glow: 0xff2010, scale: 2.4, elite: true, hpMul: 9.6, speed: 1.0, atk: 3.3, social: 16, aggro: 14, school: 'shadow' }),
  // what the bosses call in
  dw_shed: X({ n: 'Shed Husk', kind: 'undead', lvl: [60, 60], model: 'human', col: 0xd8d0c8, hat: null, hunch: true, speed: 1.0, atk: 2.7, social: 0, aggro: 25, noloot: true }),
  dw_emigrant: X({ n: 'Emigrant of the Lost Wagons', kind: 'undead', lvl: [60, 60], model: 'human', col: 0x6a5a48, hat: 0x4a3a2a, hunch: true, ranged: 22, speed: 1.0, atk: 2.7, social: 0, aggro: 25, noloot: true }),
  dw_thread: X({ n: 'Living Thread', kind: 'elemental', lvl: [61, 61], model: 'wisp', col: 0xc01818, glow: 0xff2020, scale: 0.9, speed: 1.15, atk: 2.7, social: 0, aggro: 25, noloot: true, school: 'shadow' }),
  dw_maggot: X({ n: 'Larder Grub', kind: 'beast', lvl: [61, 61], model: 'wolf', beast: 'tick', col: 0xd8c8b0, scale: 0.9, speed: 1.1, atk: 2.7, social: 0, aggro: 25, noloot: true }),
  dw_brood: X({ n: 'Red Widow\'s Brood', kind: 'spider', lvl: [62, 62], model: 'spider', beast: 'spider', col: 0x8a0808, glow: 0xff3030, scale: 0.8, speed: 1.2, atk: 2.8, social: 0, aggro: 25, noloot: true, school: 'shadow' }),
  // the bosses
  dw_colossus: X({ n: 'The Cocoon Colossus', kind: 'undead', lvl: [61, 61], model: 'wraith', col: 0xe0d8d0, glow: 0xd01818, elite: true, boss: true, scale: 3.8, speed: 0.9, atk: 3.4, social: 0, aggro: 22, hpMul: 260 }),
  dw_wagonmaster: X({ n: 'Captain Silas Ambry, the Wagonmaster of Forty-Nine', kind: 'undead', lvl: [61, 61], model: 'human', col: 0x5a4a38, hat: 0x3a2a1a, kerchief: 0xc01818, hunch: true, elite: true, boss: true, scale: 2.4, ranged: 26, speed: 0.95, atk: 3.4, social: 0, aggro: 22, hpMul: 270 }),
  dw_spindle: X({ n: 'Spindle, the Widow\'s Eldest Daughter', kind: 'spider', lvl: [62, 62], model: 'spider', beast: 'spider', col: 0x1a0808, glow: 0xd8d0c8, elite: true, boss: true, scale: 3.0, ranged: 26, speed: 0.95, atk: 3.4, social: 0, aggro: 22, school: 'shadow', hpMul: 210 }),
  dw_measure: X({ n: 'Measure, the Widow\'s Middle Daughter', kind: 'spider', lvl: [62, 62], model: 'spider', beast: 'spider', col: 0x1a0808, glow: 0xd8b040, elite: true, boss: true, scale: 3.0, ranged: 26, speed: 0.95, atk: 3.4, social: 0, aggro: 22, school: 'shadow', hpMul: 210 }),
  dw_shears: X({ n: 'Shears, the Widow\'s Youngest Daughter', kind: 'spider', lvl: [62, 62], model: 'spider', beast: 'spider', col: 0x1a0808, glow: 0xff2010, elite: true, boss: true, scale: 3.0, speed: 0.95, atk: 3.5, social: 0, aggro: 22, school: 'shadow', hpMul: 210 }),
  dw_consort: X({ n: 'The Consort', kind: 'spider', lvl: [62, 62], model: 'spider', beast: 'spider', col: 0x3a2a24, glow: 0x9a3020, elite: true, boss: true, scale: 4.2, speed: 0.95, atk: 3.5, social: 0, aggro: 22, school: 'shadow', hpMul: 300 }),
  dw_widow: X({ n: 'The Red Widow', kind: 'spider', lvl: [63, 63], model: 'spider', beast: 'spider', col: 0xb01010, glow: 0xff2010, hourglass: true, elite: true, boss: true, scale: 7.0, ranged: 30, speed: 0.95, atk: 3.6, social: 0, aggro: 28, school: 'shadow', hpMul: 400 }),
});
D.RAID_BOSSES = Object.assign(D.RAID_BOSSES || {}, Object.fromEntries(BOSSES.map(b => [b, RG])));
D.DUNGEONS[RG] = { n: 'The Red Widow\'s Deep Web', map: RG, zone: M, door: W.DV_RAIDDOOR, start: W.DW_START, exit: W.DW_EXIT, exitName: 'The Widow\'s Mouth', exitTitle: 'Back out into the Black Mountains',
  spawns: W.DW_SPAWNS, min: 58, lo: 60, hi: 63, last: 'dw_widow', raid: 40, story: 'Black Noon Rising, the end',
  blurb: 'The Red Widow\'s Deep Web, down the Widow\'s Mouth in the Black Mountains of Death Valley: a raid for 40 riders. Black Noon Rising, the end. Seven bosses: the Cocoon Colossus, the Wagonmaster of Forty-Nine, the Widow\'s daughters Spindle, Measure and Shears, the Consort, and the Red Widow.' };
D.GEO[RG] = { lon: -116.76, lat: 36.23, n: 'The Red Widow\'s Deep Web', state: 'California' };
const E = (n, s, cls, sfx, q) => ({ n, s, cls, q: q || 3, sfx });
Object.assign(D.NAMED, {
  dw_colossus: { q: 3, ilb: 14, drops: 5, items: [
    E('Colossus-Silk Mantle', 'back', 'hexer', 'prophet'), E('Cocoon-Breaker Maul', 'weapon', 'warden', 'buffalo'), E('Husk-Hide Bracers', 'wrist', 'drifter', 'hawk'), E('Silk-Wrapped Revolver', 'weapon', 'gunslinger', 'rattler'),
    E('Descent Lantern', 'weapon', 'lamplighter', 'preacher'), E('Wrapping Cloth Robe', 'chest', 'lamplighter', 'prophet'), E('Colossus Heart', 'trinket', 'warden', 'bulwark'), E('Cave-Mouth Pauldrons', 'shoulders', 'usoldier', 'bulwark'),
    E('Silk-Cord Galvanic Coil', 'weapon', 'madsci', 'prophet'), E('Unwrapped Signet', 'finger', 'csoldier', 'gun'), E('Cocooned Boots', 'feet', 'hexer', 'raven'), E('Red Thread Choker', 'neck', 'drifter', 'sidewinder')] },
  dw_wagonmaster: { q: 3, ilb: 14, drops: 5, items: [
    E('Wagonmaster\'s Bullwhip', 'weapon', 'drifter', 'hawk'), E('Forty-Niner\'s Hawken Rifle', 'weapon', 'gunslinger', 'rattler'), E('Burned Wagon Shield', 'offhand', 'warden', 'bulwark'), E('Emigrant Bible', 'offhand', 'lamplighter', 'preacher'),
    E('Ambry\'s Buckskin Coat', 'chest', 'drifter', 'sidewinder'), E('Goodbye, Death Valley', 'trinket', 'hexer', 'prophet'), E('Wagon-Tire Gauntlets', 'hands', 'usoldier', 'bulwark'), E('Ox-Yoke Pauldrons', 'shoulders', 'warden', 'buffalo'),
    E('Lost Compass', 'trinket', 'madsci', 'prophet'), E('Gold-Rush Signet', 'finger', 'csoldier', 'gun'), E('Overland Boots', 'feet', 'lamplighter', 'prophet'), E('Wagon-Train Sash', 'waist', 'gunslinger', 'hawk')] },
  dw_spindle: { q: 3, ilb: 15, drops: 5, items: [
    E('Spindle\'s Distaff', 'weapon', 'lamplighter', 'prophet'), E('Spun-Silk Gown', 'chest', 'hexer', 'raven'), E('First Thread Charm', 'trinket', 'lamplighter', 'preacher'), E('Spinner\'s Gloves', 'hands', 'madsci', 'prophet'),
    E('Whorl-Bone Knife', 'weapon', 'drifter', 'sidewinder'), E('Eldest Daughter\'s Veil', 'head', 'hexer', 'prophet'), E('Loom-Frame Shield', 'offhand', 'warden', 'bulwark'), E('Spindle Carbine', 'weapon', 'gunslinger', 'rattler'),
    E('Silk-Spun Leggings', 'legs', 'usoldier', 'bulwark'), E('Thread-of-Life Ring', 'finger', 'csoldier', 'bulwark'), E('Spinning-Wheel Belt', 'waist', 'drifter', 'hawk'), E('Loom-Hall Mantle', 'shoulders', 'lamplighter', 'prophet')] },
  dw_measure: { q: 3, ilb: 15, drops: 5, items: [
    E('Measure\'s Rod', 'weapon', 'lamplighter', 'preacher'), E('Measured Life Charm', 'trinket', 'gunslinger', 'rattler'), E('Yardstick Maul', 'weapon', 'warden', 'buffalo'), E('Tailor\'s Tape Bracers', 'wrist', 'hexer', 'prophet'),
    E('Middle Daughter\'s Shawl', 'back', 'lamplighter', 'prophet'), E('Plumb-Line Repeater', 'weapon', 'gunslinger', 'rattler'), E('Surveyor\'s Galvanic Engine', 'weapon', 'madsci', 'prophet'), E('Fathom Boots', 'feet', 'usoldier', 'gun'),
    E('Gauge Spectacles', 'head', 'madsci', 'prophet'), E('Even Weight Signet', 'finger', 'drifter', 'hawk'), E('Measured Step Greaves', 'legs', 'warden', 'bulwark'), E('Span Belt', 'waist', 'csoldier', 'gun')] },
  dw_shears: { q: 3, ilb: 15, drops: 5, items: [
    E('Shears of the Last Thread', 'weapon', 'drifter', 'sidewinder'), E('Youngest Daughter\'s Hood', 'head', 'drifter', 'hawk'), E('Snipped Thread Charm', 'trinket', 'hexer', 'raven'), E('Cutter\'s Gauntlets', 'hands', 'warden', 'bulwark'),
    E('Severance Scattergun', 'weapon', 'warden', 'buffalo'), E('Blade-Silk Robe', 'chest', 'lamplighter', 'preacher'), E('Last Cut Revolver', 'weapon', 'gunslinger', 'rattler'), E('Shorn-Silk Mantle', 'back', 'madsci', 'prophet'),
    E('Thread-Cutter Sabre', 'weapon', 'csoldier', 'gun'), E('Scissor-Hinge Bracers', 'wrist', 'usoldier', 'bulwark'), E('Final Snip Ring', 'finger', 'hexer', 'prophet'), E('Cut Cord Sash', 'waist', 'lamplighter', 'prophet')] },
  dw_consort: { q: 3, ilb: 16, drops: 5, items: [
    E('Consort\'s Mandible', 'weapon', 'drifter', 'sidewinder', 4), E('Larder-Key Charm', 'trinket', 'warden', 'bulwark'), E('Half-Eaten Carapace', 'chest', 'warden', 'bulwark'), E('Courtship Silk', 'back', 'hexer', 'raven'),
    E('Widower\'s Lantern', 'weapon', 'lamplighter', 'prophet'), E('Last Supper Revolver', 'weapon', 'gunslinger', 'rattler'), E('Consort-Leg Pauldrons', 'shoulders', 'usoldier', 'bulwark'), E('Hunger Engine', 'weapon', 'madsci', 'prophet'),
    E('Devoured Signet', 'finger', 'csoldier', 'gun'), E('Larder Boots', 'feet', 'drifter', 'hawk'), E('Mate\'s Tribute Necklace', 'neck', 'lamplighter', 'preacher'), E('Carapace Greaves', 'legs', 'gunslinger', 'hawk')] },
  dw_widow: { q: 3, ilb: 17, drops: 6, items: [
    E('The Red Widow\'s Hourglass', 'trinket', 'hexer', 'prophet', 4), E('Black Noon\'s End', 'weapon', 'gunslinger', 'rattler', 4), E('Widow-Silk Duster', 'back', 'drifter', 'hawk'), E('Crown of the Deep Web', 'head', 'lamplighter', 'prophet'),
    E('Red Carapace Breastplate', 'chest', 'warden', 'bulwark'), E('Venom-Fang Knives', 'weapon', 'drifter', 'sidewinder'), E('Widowmaker Scattergun', 'weapon', 'warden', 'buffalo'), E('Deep Web Galvanic Engine', 'weapon', 'madsci', 'prophet'),
    E('Silk-Mother\'s Robe', 'chest', 'hexer', 'raven'), E('Morning Star Lantern', 'weapon', 'lamplighter', 'preacher'), E('Red Widow Spencer', 'weapon', 'usoldier', 'gun'), E('Red Widow Whitworth', 'weapon', 'csoldier', 'gun'),
    E('Hourglass Signet', 'finger', 'gunslinger', 'hawk'), E('Eight-Legged Greaves', 'legs', 'usoldier', 'bulwark'), E('Widow\'s Kiss Pendant', 'neck', 'hexer', 'prophet'), E('Black Noon Survivor\'s Medal', 'trinket', 'csoldier', 'bulwark')] },
});
// the raid quests, from the Pinkerton agent and the profesor at the Widow's Mouth
const atDoor = { x: W.DV_RAIDDOOR.x - 4, z: W.DV_RAIDDOOR.z + 8, map: M };
Object.assign(D.QUESTS, {
  dw_fates: { n: 'Spin, Measure, Cut', giver: 'dv_hale', lvl: 60, req: [], at: atDoor,
    text: 'The Widow has three daughters in a hall of looms halfway down. One spins every thread of the Black Noon, one measures it, and one cuts it. The agency wants all three stopped. Forty riders, and do not let them work together long.',
    obj: [{ k: 'kill', mobs: ['dw_shears'], n: 1, d: 'Shears, the Widow\'s Youngest Daughter' }], xp: 120000, money: 50000, gq: 3, done: 'The looms are still. In Virginia City and Darien and Tombstone the red threads fell off everything at once. People are sweeping them up in the streets.' },
  dw_widow: { n: 'Black Noon\'s End', giver: 'dv_prof', lvl: 60, req: ['ub_serpent'], at: atDoor,
    text: 'The morning star is free, and the Widow is alone in her web. She poisoned him, blackened the noon, fed her venom to the silver kings and bought the planters with it. At the bottom of the Deep Web she waits, as big as a church, with the hourglass on her belly. Forty riders. End the Black Noon.',
    obj: [{ k: 'kill', mobs: ['dw_widow'], n: 1, d: 'The Red Widow' }], xp: 160000, money: 80000, gear: 'neck', gq: 4,
    done: 'It is over, señor. I felt it at noon: the sun stood white and hot over the whole country, and the morning star showed beside it for a moment, the way he does when he is glad. Thank you, all of you. My people will tell this story a long time.' },
});
D.DW_QUESTS = ['dw_fates', 'dw_widow'];
D.QUEST_ORDER.push(...D.DW_QUESTS);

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
const tankOf = (e) => { const t = e.threat && [...e.threat.entries()].sort((a, b) => b[1] - a[1])[0]; return t ? t[0] : 0; };
const pick = (w, e, r, n, notTank) => { let pl = C.partyIn(w, e, r); if (notTank && pl.length > 1) { const tk = tankOf(e); pl = pl.filter(p => p.id !== tk); } const out = []; while (pl.length && out.length < n) out.push(pl.splice(Math.floor(w.rand() * pl.length), 1)[0]); return out; };
const dot = (w, e, v, id, name, dur, per) => { v.auras = v.auras.filter(a => a.id !== id); v.auras.push({ id, name, kind: 'dot', t: dur, dur, v: per + e.lvl, every: 2, next: 2, ab: id, src: e.id, school: 'shadow' }); };
const stun = (w, e, v, t, name, line) => { v.auras = v.auras.filter(a => a.id !== 'dwstun'); v.auras.push({ id: 'dwstun', name, kind: 'stun', t, dur: t, src: e.id }); if (v.cast) w.interruptCast(v); if (line) w.msg(v.id, line, 'err'); };
World.bossHooks.push(function (w, e, tgt, dt) {
  if (!e.def.boss || e.map !== RG) return false;
  const hpF = e.hp / e.mhp;
  if (e.ty === 'dw_colossus') {
    // the slam; a wave of silk rolls out under six riders; it sheds husks as it is cut open
    if ((e.slamT = (e.slamT === undefined ? 8 : e.slamT) - dt) <= 0) { e.slamT = e.enrage ? 8 : 11; msg(w, e, 'The Colossus raises both arms. Get clear!'); blast(w, e, e.x, e.z, 13, 2.4, 0.42, 'phys'); }
    if ((e.waveT = (e.waveT === undefined ? 5 : e.waveT) - dt) <= 0) { e.waveT = e.enrage ? 6 : 9; for (const v of pick(w, e, 60, 6, true)) blast(w, e, v.x, v.z, 5, 2.0, 0.3); }
    if ((e.wrapT = (e.wrapT === undefined ? 12 : e.wrapT) - dt) <= 0) { e.wrapT = 15; for (const v of pick(w, e, 50, 3, true)) stun(w, e, v, 3, 'Wrapped', 'The Colossus wraps you in its trailing silk!'); }
    for (const [k, atF] of [['s1', 0.75], ['s2', 0.5], ['s3', 0.25]]) if (!e[k] && hpF < atF) { e[k] = true; if (k === 's3') e.enrage = true; msg(w, e, 'Husks tear loose from the Colossus and stagger toward the riders.'); adds(w, e, 'dw_shed', 6, 12); }
  } else if (e.ty === 'dw_wagonmaster') {
    // circle the wagons: emigrants come; burning wagons under riders; a volley of Hawken rifles; lost: he holds riders still with the despair of the desert
    if ((e.volT = (e.volT === undefined ? 6 : e.volT) - dt) <= 0) { e.volT = e.enrage ? 7 : 10; say(w, e, 'Make ready! Fire!'); for (const v of pick(w, e, 60, 8, true)) blast(w, e, v.x, v.z, 4, 2.0, 0.3, 'phys'); }
    if ((e.burnT = (e.burnT === undefined ? 11 : e.burnT) - dt) <= 0) { e.burnT = 14; msg(w, e, 'The Wagonmaster fires the wagons, as they did in forty-nine!'); for (const v of pick(w, e, 60, 5, false)) blast(w, e, v.x, v.z, 6, 2.4, 0.34, 'phys'); }
    if ((e.lostT = (e.lostT === undefined ? 14 : e.lostT) - dt) <= 0) { e.lostT = 17; for (const v of pick(w, e, 60, 4, true)) stun(w, e, v, 3, 'Lost in the Valley', 'You forget which way is out. The valley is all there is.'); }
    for (const [k, atF] of [['c1', 0.7], ['c2', 0.4]]) if (!e[k] && hpF < atF) { e[k] = true; say(w, e, 'Circle the wagons!'); adds(w, e, 'dw_emigrant', 6, 12); }
    if (!e.enrage && hpF < 0.2) { e.enrage = true; say(w, e, 'We will not walk out of this valley. Neither will you.'); }
  } else if (e.ty === 'dw_spindle') {
    // she spins threads that bind riders, and living threads
    if ((e.spinT = (e.spinT === undefined ? 7 : e.spinT) - dt) <= 0) { e.spinT = e.enrage ? 8 : 11; say(w, e, 'I spin, little ones. I spin you.'); for (const v of pick(w, e, 70, 5, true)) stun(w, e, v, 3, 'Spun Into the Loom', 'Spindle spins a thread round you and pulls it tight!'); }
    if ((e.threadT = (e.threadT === undefined ? 12 : e.threadT) - dt) <= 0) { e.threadT = 15; adds(w, e, 'dw_thread', 4, 10); }
    if ((e.boltT = (e.boltT === undefined ? 4 : e.boltT) - dt) <= 0) { e.boltT = 6; for (const v of pick(w, e, 70, 2, true)) blast(w, e, v.x, v.z, 4.5, 1.8, 0.3); }
  } else if (e.ty === 'dw_measure') {
    // she measures a rider's life: a curse that lasts as long as she says; she lays out a line across the hall
    if ((e.measT = (e.measT === undefined ? 6 : e.measT) - dt) <= 0) { e.measT = e.enrage ? 7 : 10; say(w, e, 'This one is long enough. Too long.'); for (const v of pick(w, e, 80, 4, false)) dot(w, e, v, 'measured', 'Measured', 12, 18); }
    if ((e.lineT = (e.lineT === undefined ? 10 : e.lineT) - dt) <= 0) { e.lineT = 13; msg(w, e, 'Measure lays a thread straight across the hall. Get off the line!'); const [v] = pick(w, e, 80, 1, false); if (v) for (let k = -3; k <= 3; k++) blast(w, e, e.x + (v.x - e.x) * (0.5 + k * 0.25), e.z + (v.z - e.z) * (0.5 + k * 0.25), 4, 2.4, 0.36); }
  } else if (e.ty === 'dw_shears') {
    // she cuts: a great cleave round her, a cut thread that bleeds a rider
    if ((e.cutT = (e.cutT === undefined ? 7 : e.cutT) - dt) <= 0) { e.cutT = e.enrage ? 7 : 10; say(w, e, 'Snip.'); blast(w, e, e.x, e.z, 11, 2.2, 0.44, 'phys'); }
    if ((e.snipT = (e.snipT === undefined ? 5 : e.snipT) - dt) <= 0) { e.snipT = 8; for (const v of pick(w, e, 60, 3, true)) { blast(w, e, v.x, v.z, 4, 1.6, 0.32, 'phys'); dot(w, e, v, 'cutthread', 'Cut Thread', 8, 14); } }
  } else if (e.ty === 'dw_consort') {
    // the Widow's mate, half eaten and starving: he seizes a rider; the larder rots under riders; grubs; at a third the hunger takes him
    if ((e.seizeT = (e.seizeT === undefined ? 8 : e.seizeT) - dt) <= 0) { e.seizeT = e.frenzy ? 8 : 12; for (const v of pick(w, e, 50, 2, true)) stun(w, e, v, 3.5, 'Seized by the Consort', 'The Consort seizes you and begins to wrap you for later!'); }
    if ((e.rotT = (e.rotT === undefined ? 6 : e.rotT) - dt) <= 0) { e.rotT = 9; msg(w, e, 'The larder floor heaves with rot!'); for (const v of pick(w, e, 60, 6, false)) blast(w, e, v.x, v.z, 5, 2.2, 0.3); }
    if ((e.stompT = (e.stompT === undefined ? 13 : e.stompT) - dt) <= 0) { e.stompT = 15; msg(w, e, 'The Consort rears on his broken legs. Get away from him!'); blast(w, e, e.x, e.z, 14, 2.6, 0.42, 'phys'); }
    for (const [k, atF] of [['g1', 0.75], ['g2', 0.5]]) if (!e[k] && hpF < atF) { e[k] = true; msg(w, e, 'Grubs boil up out of the larder.'); adds(w, e, 'dw_maggot', 8, 12); }
    if (!e.frenzy && hpF < 0.33) { e.frenzy = true; e.enrage = true; e.dmgMul = (e.dmgMul || 1) * 1.25; msg(w, e, 'The Consort\'s hunger takes him. He tears into anything that moves!'); }
  } else if (e.ty === 'dw_widow') {
    // the Red Widow: her bite on the tank; webs on riders; venom rain; her brood; at half the hourglass turns and the sand runs; at a quarter the web comes down
    if ((e.biteT = (e.biteT === undefined ? 4 : e.biteT) - dt) <= 0) { e.biteT = 8; const tk = w.ents.get(tankOf(e)); if (tk && tk.kind === 'player') dot(w, e, tk, 'widowbite', 'The Red Widow\'s Bite', 12, 30); }
    if ((e.webT = (e.webT === undefined ? 9 : e.webT) - dt) <= 0) { e.webT = e.collapse ? 9 : 12; say(w, e, 'Hold still, my dears. You are dinner.'); for (const v of pick(w, e, 80, 6, true)) stun(w, e, v, 3, 'Caught in the Deep Web', 'The Red Widow throws her web over you!'); }
    if ((e.rainT = (e.rainT === undefined ? 6 : e.rainT) - dt) <= 0) { e.rainT = e.collapse ? 6 : 9; msg(w, e, 'Venom rains down from the web overhead!'); for (const v of pick(w, e, 90, 10, false)) blast(w, e, v.x, v.z, 5, 2.2, 0.32); }
    if ((e.legT = (e.legT === undefined ? 14 : e.legT) - dt) <= 0) { e.legT = 16; msg(w, e, 'The Red Widow rears up on her back legs. Get out from under her!'); blast(w, e, e.x, e.z, 20, 2.8, 0.5, 'phys'); }
    for (const [k, atF] of [['b1', 0.85], ['b2', 0.7], ['b3', 0.55], ['b4', 0.4]]) if (!e[k] && hpF < atF) { e[k] = true; msg(w, e, 'The Red Widow\'s brood pours out of the web.'); adds(w, e, 'dw_brood', 8, 14); }
    if (!e.glass && hpF < 0.5) { e.glass = true; say(w, e, 'The hourglass turns. When the sand runs out, so do you.'); msg(w, e, 'The black hourglass on the Widow\'s belly turns over, and red sand begins to run.'); }
    if (e.glass && (e.sandT = (e.sandT === undefined ? 10 : e.sandT) - dt) <= 0) { e.sandT = 10; e.sands = (e.sands || 0) + 1; msg(w, e, 'The sand runs. The whole web shudders.'); for (const v of C.partyIn(w, e, 120)) w.damage(e, v, v.mhp * Math.min(0.4, 0.05 * e.sands), 'shadow', 'blast'); }
    if (!e.collapse && hpF < 0.25) { e.collapse = true; e.enrage = true; e.dmgMul = (e.dmgMul || 1) * 1.15; say(w, e, 'If I fall, the whole web falls with me!'); msg(w, e, 'The Deep Web tears loose from the cavern roof and comes down in pieces!'); for (const v of pick(w, e, 120, 12, false)) blast(w, e, v.x, v.z, 6, 2.6, 0.36, 'phys'); }
  }
  return false;
});
World.killHooks.push(function (w, m) {
  if (m.map !== RG) return;
  const clear = (ty) => { for (const e of w.ents.values()) if (e.inst === m.inst && e.kind === 'mob' && !e.dead && e.ty === ty) e.hp = 0; };
  const tell = (txt) => w.ev({ e: 'msg', txt, k: 'quest', map: m.map, inst: m.inst });
  // when one daughter falls, her sisters take up her work and grow stronger
  const SIS = ['dw_spindle', 'dw_measure', 'dw_shears'];
  if (SIS.includes(m.ty)) {
    let left = 0; for (const e of w.ents.values()) if (e.inst === m.inst && e.kind === 'mob' && !e.dead && SIS.includes(e.ty) && e !== m) { left++; e.dmgMul = (e.dmgMul || 1) * 1.2; e.enrage = true; }
    tell(left ? 'The Widow\'s daughter falls, and her sisters shriek and take up her work.' : 'The last of the Widow\'s daughters falls among the looms. The threads go slack all through the Deep Web.');
    if (m.ty === 'dw_spindle') clear('dw_thread');
  }
  if (m.ty === 'dw_colossus') { tell('The Cocoon Colossus comes apart into empty silk. Inside it, nothing at all.'); clear('dw_shed'); }
  if (m.ty === 'dw_wagonmaster') { tell('Captain Ambry looks up at the cavern roof as if it were the sky. "Goodbye, Death Valley," he says, and lies down by his wagons.'); clear('dw_emigrant'); }
  if (m.ty === 'dw_consort') { tell('The Consort sinks down in his larder. Far below, something enormous stirs in the web, and begins to hurry.'); clear('dw_maggot'); }
  if (m.ty === 'dw_widow') {
    tell('The Red Widow falls in her own web, and the red goes out of her, and the black hourglass cracks across. All over the country, at that moment, the sun stands white at noon. The Black Noon is over.');
    clear('dw_brood');
  }
});

// ================= deeds =================
if (D.EXPLORE) D.EXPLORE.push(['The Red Widow\'s Deep Web', 0, 0, 0, RG]);
if (D.ACH_BY) {
  const add = (a) => { if (D.ACH_BY[a[0]]) return; const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  for (const [id, n, t] of [['dw_colossus', 'Unwrapped', 'the Cocoon Colossus'], ['dw_wagonmaster', 'Out of the Valley', 'Captain Silas Ambry'], ['dw_spindle', 'Unspun', 'Spindle'], ['dw_measure', 'Beyond Measure', 'Measure'],
    ['dw_shears', 'Uncut', 'Shears'], ['dw_consort', 'Widower', 'the Consort'], ['dw_widow', 'Black Noon\'s End', 'the Red Widow']])
    add([id, 4, n, 'Kill ' + t + ' in the Red Widow\'s Deep Web.', id === 'dw_widow' ? 50 : 25, 1, 'kill:' + id]);
  add(['dw_clear', 4, 'The Red Widow\'s Deep Web', 'Kill all seven bosses of the Red Widow\'s Deep Web, the 40-rider raid.', 60, 7, ch => BOSSES.filter(b => ch.ach && ch.ach.c && ch.ach.c['kill:' + b]).length]);
  add(['blacknoon_done', 1, 'Black Noon Rising', 'Finish the story: the Toughnut Deep, Piper\'s Opera House, Fort King George, Ubehebe Crater, and the end of the Red Widow.', 50, 5,
    ch => ['ttd_last', 'pp_impresario', 'kg_wexley', 'ub_serpent', 'dw_widow'].filter(k => ch.ach && ch.ach.c && ch.ach.c['kill:' + (k === 'ttd_last' ? (D.TB_LAST || 'tn_hourglass') : k)]).length]);
}

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
