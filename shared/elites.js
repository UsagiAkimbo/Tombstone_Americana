// SUNDOWN REACH - 0.56: dungeon elites, the way WoW does them. Everything that lives in a dungeon is an elite: it
// has about two and a half times the health of a creature of its level, hits half again as hard, is worth more
// experience and money, drops better loot, wears the gold dragon on its portrait and nameplate, and stands 10% bigger
// than its kind (js/beasts.js). Bosses are elites with a skull; rare elites, with the silver dragon, turn up in only
// some runs (about one in three) and carry their own named loot.
//
// This adds the animals and monsters to the dungeons: every dungeon gets packs of elite beasts that suit it, corrupted
// or not (rats in the Octagon's wards, gators in the Calaboose's flooded cells, steers and hogs on the Killing Floor,
// rats and a splintercat in the A Mill, crabs and hoop snakes in Fort Pulaski's casemates, scorpions and bats in the
// Hollow Deep, gaunts and slag hogs in the Brimstone Works, bats and blind crawfish in the Echo Deep), and a rare elite
// with its own loot. Any dungeon creature that was not yet an elite becomes one.
(function (root) {
'use strict';
const isNode = typeof require === 'function' && typeof module !== 'undefined';
const S = isNode ? require('./sim.js') : root.WWS;
const { D, W } = S;
const COL = D.BLIGHT_COLOR || {};

// [dungeon, id, name, species (or wisp), length, colour, count, corrupt, extras]
const PACKS = [
  ['deep', 'dn_deepscorp', 'Devil-Fired Mine Scorpion', 'scorpion', 1.8, 0xb08a50, 3, 1, {}],
  ['deep', 'dn_deepbat', 'Hollow Deep Grave Bat', 'gravebat', 2.2, 0x2a201c, 2, 0, {}],
  ['works', 'dn_furnacegaunt', 'Furnace Gaunt', 'gaunt', 2.5, 0x1e1c1a, 3, 1, {}],
  ['works', 'dn_slaghog', 'Slag Hog', 'boar', 1.8, 0x3a2e24, 2, 1, {}],
  ['echodeep', 'dn_echobat', 'Echo Grave Bat', 'gravebat', 2.4, 0x3a2e28, 3, 0, {}],
  ['echodeep', 'dn_blindcraw', 'Blind Cave Crawfish', 'crawfish', 1.8, 0xd8d0c4, 3, 1, {}],
  ['toughnut', 'dn_tunnelrat', 'Hourglass-Bitten Tunnel Rat', 'rat', 1.2, 0x4a3a34, 3, 1, {}],
  ['toughnut', 'dn_shaftbat', 'Shaft Grave Bat', 'gravebat', 2.2, 0x2a201c, 2, 0, {}],
  ['piper', 'dn_operarat', 'Kiss-Fed Opera House Rat', 'rat', 1.3, 0x4a3a34, 3, 1, {}],
  ['piper', 'dn_loftbat', 'Fly Loft Grave Bat', 'gravebat', 2.2, 0x2a201c, 2, 0, {}],
  ['hourglass', 'dn_vaultrat', 'Gilt-Fed Vault Rat', 'rat', 1.4, 0x5a4a30, 3, 1, {}],
  ['hourglass', 'dn_cellarbat', 'Wine Cellar Grave Bat', 'gravebat', 2.3, 0x2a201c, 2, 0, {}],
  ['kinggeorge', 'dn_fortrat', 'Fever-Fed Fort Rat', 'rat', 1.3, 0x4a4034, 3, 1, {}],
  ['kinggeorge', 'dn_magazinebat', 'Powder Magazine Grave Bat', 'gravebat', 2.2, 0x2a201c, 2, 0, {}],
  ['bellenoire', 'dn_manorrat', 'Belle Noire Cellar Rat', 'rat', 1.4, 0x3a3430, 3, 1, {}],
  ['bellenoire', 'dn_atticbat', 'Attic Grave Bat', 'gravebat', 2.3, 0x2a201c, 2, 0, {}],
  ['ubehebe', 'dn_cinderrat', 'Cinder-Fed Crater Rat', 'rat', 1.4, 0x3a2a24, 3, 1, {}],
  ['ubehebe', 'dn_tubebat', 'Lava Tube Grave Bat', 'gravebat', 2.3, 0x2a1a18, 2, 0, {}],
  ['deepweb', 'dn_silkrat', 'Silk-Wrapped Rat', 'rat', 1.5, 0xc8c0b8, 3, 1, {}],
  ['deepweb', 'dn_deepbat', 'Deep Web Grave Bat', 'gravebat', 2.4, 0x2a1414, 2, 0, {}],
  ['octagon', 'dn_asylumrat', 'Gaslit Asylum Rat', 'rat', 1.2, 0x5a5048, 4, 1, {}],
  ['octagon', 'dn_belfrybat', 'Belfry Grave Bat', 'gravebat', 2.2, 0x2a201c, 2, 0, {}],
  ['calaboose', 'dn_cellgator', 'Fifolet-Lit Cell Gator', 'gator', 4.0, 0x3a4a2a, 2, 1, {}],
  ['calaboose', 'dn_celltoad', 'Calaboose Bloat Toad', 'bloattoad', 1.5, 0x484c30, 3, 0, {}],
  ['calaboose', 'dn_cellgarou', 'Rougarou Get', 'gaunt', 2.3, 0x3a3228, 2, 1, {}],
  ['killingfloor', 'dn_yardox', 'Fire-Scarred Yard Ox', 'bison', 3.2, 0x5a3a22, 2, 1, {}],
  ['killingfloor', 'dn_packhog', 'Packing House Razorback', 'boar', 1.7, 0x2e241c, 3, 0, {}],
  ['amill', 'dn_millrat', 'Troll-Touched Mill Rat', 'rat', 1.1, 0x9a9488, 4, 1, {}],
  ['amill', 'dn_millcat', 'Millrace Splintercat', 'splintercat', 2.4, 0x6a6458, 2, 0, {}],
  ['pulaski', 'dn_moatcrab', 'Haint-Ridden Moat Crab', 'crab', 1.7, 0x8a3a2a, 3, 1, {}],
  ['pulaski', 'dn_casehoop', 'Casemate Hoop Snake', 'hoopsnake', 3.0, 0x5a3018, 3, 0, {}],
];
// [dungeon, id, name, species (or wisp), length, colour, corrupt, two pieces of named loot: [name, slot, Calling, suffix]]
const RARES = [
  ['deep', 'rare_silvereye', 'Silvereye', 'spider', 3.4, 0xc8c8d0, 1, [['Silvereye Lens', 'trinket1', 'lamplighter', 'prophet'], ['Spinneret Gloves', 'hands', 'drifter', 'sidewinder']]],
  ['works', 'rare_cinderhide', 'Cinderhide', 'boar', 2.6, 0x2a1e18, 1, [['Cinderhide Jerkin', 'chest', 'drifter', 'whirlwind'], ['Slag-Tusk Charm', 'neck', 'warden', 'bulwark']]],
  ['echodeep', 'rare_blindtom', 'Old Blind Tom', 'crawfish', 3.2, 0xe8e0d4, 1, [['Blind Tom\'s Claw', 'offhand', 'warden', 'buffalo'], ['Cave Pearl Ring', 'finger1', 'hexer', 'raven']]],
  ['octagon', 'rare_bedlam', 'Bedlam', 'gaunt', 3.0, 0x141210, 1, [['Bedlam\'s Muzzle Strap', 'wrist', 'warden', 'grit'], ['Ward Keeper\'s Lantern', 'trinket1', 'lamplighter', 'preacher']]],
  ['calaboose', 'rare_grandmere', 'Grand-Mère', 'bloattoad', 2.6, 0x3a4226, 1, [['Grand-Mère\'s Gris-Gris', 'neck', 'hexer', 'prophet'], ['Toadskin Gloves', 'hands', 'gunslinger', 'hawk']]],
  ['killingfloor', 'rare_bigred', 'Big Red', 'bison', 4.2, 0x7a2a1a, 1, [['Big Red\'s Horn Powder Flask', 'trinket1', 'gunslinger', 'rattler'], ['Stockyard Drover\'s Belt', 'waist', 'drifter', 'buffalo']]],
  ['amill', 'rare_kvern', 'The Kvernknurr', 'splintercat', 3.0, 0xd8d0c0, 1, [['Kvernknurr\'s Flour-White Hide', 'back', 'warden', 'bulwark'], ['Millstone Dust Ring', 'finger1', 'lamplighter', 'preacher']]],
  ['pulaski', 'rare_cockspur', 'The Cockspur Jack-Ma-Lantern', 'wisp', 0, 0xff6a40, 0, [['Jack-Ma-Lantern Wick', 'trinket1', 'hexer', 'raven'], ['Cockspur Light Keeper\'s Coat', 'chest', 'lamplighter', 'prophet']]],
];
const RARE_CHANCE = 0.34;

const MOBS = {}, ADDED = {};
const mk = (dk, id, n, sp, len, col, corrupt, extra) => {
  const d = D.DUNGEONS[dk]; const m = { n, kind: sp === 'wisp' ? 'undead' : 'beast', lvl: [d.lo, d.hi], model: sp === 'wisp' ? 'wisp' : 'wolf', col, elite: 1, dng: true,
    speed: sp === 'hoopsnake' ? 1.25 : 1.1, atk: 2.1, social: 14, aggro: 15, dungeonElite: dk };
  if (sp !== 'wisp') { m.beast = sp; m.beastLen = len; }
  if (corrupt) { m.corrupt = 1; m.ccol = COL[dk] != null ? COL[dk] : 0x7cff9a; }
  return Object.assign(m, extra || {});
};
// where to put a pack: next to the dungeon's own trash, clear of the bosses and of each other, inside the rooms
function spots(dk, n, taken) {
  const d = D.DUNGEONS[dk], bosses = d.spawns.filter(s => D.MOBS[s[0]] && D.MOBS[s[0]].boss);
  const trash = d.spawns.filter(s => D.MOBS[s[0]] && !D.MOBS[s[0]].boss && bosses.every(b => Math.hypot(b[1] - s[1], b[2] - s[2]) > 14));
  let best = null, bs = -1;
  for (const a of trash) {
    const sc = Math.min(60, ...taken.map(t => Math.hypot(t[0] - a[1], t[1] - a[2])), 60) + (a === trash[0] ? -30 : 0);
    if (sc > bs) { bs = sc; best = a; }
  }
  if (!best) best = d.spawns[0];
  const out = [], offs = [[2.4, 2.0], [-2.4, 2.0], [0, -2.6], [2.6, -1.4], [-2.6, -1.4]];
  for (let i = 0; i < n; i++) {
    let [ox, oz] = offs[i % offs.length], x = best[1] + ox, z = best[2] + oz, k = 0;
    while (W.inRooms && W.ROOMS[d.map] && !W.inRooms(d.map, x, z, 1.0) && k++ < 4) { x = best[1] + ox * (1 - k * 0.25); z = best[2] + oz * (1 - k * 0.25); }
    out.push([x, z]);
  }
  taken.push([best[1], best[2]]);
  return out;
}
for (const dk of Object.keys(D.DUNGEONS)) {
  const d = D.DUNGEONS[dk]; if (!d.spawns) continue;
  // everything in a dungeon is an elite
  for (const s of d.spawns) { const m = D.MOBS[s[0]]; if (m && !m.elite) m.elite = 1; }
  const taken = []; ADDED[dk] = [];
  for (const [k, id, n, sp, len, col, cnt, corrupt, ex] of PACKS) {
    if (k !== dk) continue;
    MOBS[id] = mk(dk, id, n, sp, len, col, corrupt, ex); D.MOBS[id] = MOBS[id];
    for (const [x, z] of spots(dk, cnt, taken)) { d.spawns.push([id, Math.round(x * 10) / 10, Math.round(z * 10) / 10]); ADDED[dk].push(id); }
  }
  for (const [k, id, n, sp, len, col, corrupt, loot] of RARES) {
    if (k !== dk) continue;
    MOBS[id] = mk(dk, id, n, sp, len, col, corrupt, { rare: 1, named: true, hpMul: 1.6, dmgMul: 1.15, lvl: [d.hi, d.hi] }); D.MOBS[id] = MOBS[id];
    const [[x, z]] = spots(dk, 1, taken);
    d.spawns.push([id, Math.round(x * 10) / 10, Math.round(z * 10) / 10, RARE_CHANCE]);
    D.NAMED[id] = { q: 2, ilb: 3, drops: 1, items: loot.map(([nm, s, cls, sfx]) => ({ n: nm, s, cls, q: 2, sfx })) };
  }
}
if (D.MEAT) for (const id in MOBS) if (MOBS[id].kind === 'beast' && !D.MEAT[id]) D.MEAT[id] = MOBS[id].lvl[0] >= 10 ? 'houndrib' : 'coymeat';
D.DUNGEON_ELITES = PACKS.map(p => p[1]); D.DUNGEON_RARES = RARES.map(r => r[1]); D.RARE_ELITE_CHANCE = RARE_CHANCE; D.DUNGEON_ADDED = ADDED;

// the deeds of 0.54 to 0.56 count kills of each kind of corrupted animal and folklore creature (the deeds module
// counts each boss and named creature by name already, and everything else only by its kind)
if (S.World && S.World.killHooks && S.World.fire) S.World.killHooks.push(function (w, m) {
  const d = m.def || {}; if (!(d.corrupt || d.folk) || d.boss || d.named || m.ty === 'duggan') return;
  const who = new Set(m.lootedBy || []);
  for (const id of who) { const p = w.ents.get(id); if (p && !p.bot && w.same(p, m)) S.World.fire(w, p, 'kill', m.ty); }
});

// deeds
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  const ids = RARES.map(r => r[1]), kills = (ch, id) => (ch.ach && ch.ach.c && ch.ach.c['kill:' + id]) || 0;
  add(['rare_elites', 3, 'Silver Dragon', 'Find and put down four of the dungeons\' rare elites.', 20, 4, ch => ids.filter(id => kills(ch, id)).length]);
}

if (isNode) module.exports = { PACKS, RARES };
})(typeof self !== 'undefined' ? self : this);
