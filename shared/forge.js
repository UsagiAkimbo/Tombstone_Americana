// SUNDOWN REACH - 0.31: forging and the crafting overhaul, the classic MMO way.
// - Smithing forges iron armour, weapons and shields, and needs a forge and anvil (Saltlick's yard by Bess Ironside,
//   Cinder Gap's yard by Josiah Kettle). Leatherworking makes leather and studded armour, cloaks and saddlebags.
//   Tailoring (new, Clementine Pruitt in Saltlick) sews cloth armour, cloaks and bags from cloth that outlaws and the
//   dead carry.
// - Every craft now covers its armour type in every slot from level 2 to 20. Recipes go orange, yellow, green and grey
//   as your skill passes them, and only orange and yellow ones still teach you much.
// - Skill stops at 100 until you train Expert in Cinder Gap (level 10, skill 90). Expert lifts the cap to 200 as you
//   level and opens the basin recipes, made from Brimstone Iron (new veins in the basin), Ashback Hide (skinned from
//   basin beasts) and Ashweave (from the Ashfall folk and the Works dead). Haint Coal, a rare find in deep veins and on
//   basin elites, goes into the best work.
// - Rare and epic recipes are Plans: Expert trainers sell the rare ones; the epic ones only drop (0.32).
// - Weapons can be forged for any class, and Create lets you queue up to 20 of one recipe.
// Runs inside the authoritative world (page for solo, server online). Loaded after prof.js and smith.js.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };
const isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const CMD = World.commands = World.commands || {};
const B = 'basin';

// ---------------- materials ----------------
Object.assign(D.MATS, {
  linen: { n: 'Homespun Linen', v: 5, icon: '▦', col: '#e0d4b8' },
  ashweave: { n: 'Ashweave Cloth', v: 16, icon: '▦', col: '#8a8078' },
  brimiron: { n: 'Brimstone Iron', v: 22, icon: '◆', col: '#c0583a' },
  ashhide: { n: 'Ashback Hide', v: 20, icon: '▤', col: '#6a5040' },
  haint: { n: 'Haint Coal', v: 90, icon: '✦', col: '#7fd8ff' },
});
D.NODE_TYPES.brimiron = { n: 'Brimstone Iron Vein', prof: 'prospecting', req: 90, mat: 'brimiron', amt: [1, 3], map: B };
// veins in the basin: [type, x, z, radius, count, map]
W.NODES.push(
  ['brimiron', -150, 182, 34, 5, B], ['brimiron', -70, 250, 36, 4, B], ['brimiron', 60, -40, 55, 5, B],
  ['brimiron', 120, -140, 28, 3, B], ['brimiron', 95, 205, 30, 3, B],
);
// rare Haint Coal from deep veins
D.HAINT_CH = { silver: 0.05, brimiron: 0.12 };
// cloth from people and the dead
D.CLOTH = { human: 0.4, undead: 0.3 };

// ---------------- professions ----------------
D.PROFS.tailoring = { n: 'Tailoring', trainer: 'pruitt', d: 'Sew linen and ashweave into cloth armor, cloaks and bags.' };
D.PROFS.smithing.expert = 'kettle'; D.PROFS.leather.expert = 'navarro'; D.PROFS.tailoring.expert = 'navarro';
D.PROFS.smithing.station = 'forge';
D.EXPERT = { lvl: 10, skill: 90, cost: 1000 };
// skill cap: 100 until Expert (crafts) and for low levels; gathering and Expert crafts go on to 200 by level 20
D.profCap = function (ch, prof) {
  const base = Math.min(100, 15 + ch.lvl * 9), P = D.PROFS[prof];
  if (P && (P.gather || (ch.expert && ch.expert[prof]))) return Math.max(base, Math.min(200, ch.lvl * 10));
  return base;
};
// orange, yellow, green, grey: how hard a recipe still is for you
D.recipeColor = (skill, req) => skill < req ? '#888' : skill < req + 15 ? '#ff8040' : skill < req + 30 ? '#ffd040' : skill < req + 45 ? '#40c040' : '#909090';

// ---------------- workstations ----------------
D.STATIONS = [
  { k: 'forge', map: 'zone', x: 23.5, z: 89.8, n: 'Saltlick forge' },
  { k: 'forge', map: B, x: -44, z: 177, n: 'Cinder Gap forge' },
];
D.STATION_R = 7;
D.stationNear = (k, map, x, z) => D.STATIONS.find(s => s.k === k && s.map === (map || 'zone') && (s.x - x) * (s.x - x) + (s.z - z) * (s.z - z) < D.STATION_R * D.STATION_R) || null;
for (const s of D.STATIONS) {   // hearth, anvil and quench barrel block the way
  const L = W.OBSTS[s.map]; if (!L) continue;
  L.push({ x0: s.x - 1.25, x1: s.x + 1.25, z0: s.z - 0.75, z1: s.z + 0.75 }, { x0: s.x - 2.9, x1: s.x - 2.1, z0: s.z + 1.4, z1: s.z + 1.9 }, { x0: s.x + 2.1, x1: s.x + 2.9, z0: s.z + 0.9, z1: s.z + 1.7 });
}

// ---------------- trainers ----------------
W.NPCS.push(
  { id: 'pruitt', sex: 'f', n: 'Clementine Pruitt', t: 'Dressmaker', x: -10, z: 113.5, ry: Math.PI, col: 0x5a3a5a, hat: 0x3a2a3a,
    hello: 'Bring me linen off the outlaws you shoot. Wash it first, if you love me. I\'ll teach you to make it into something a body can wear.' },
  { id: 'kettle', map: B, n: 'Josiah Kettle', t: 'Master Smith', x: -41, z: 174, ry: Math.PI, col: 0x3a2a22, hat: 0x1a120c, lvl: 22,
    hello: 'Brimstone iron fights the hammer and holds an edge forever. If Bess taught you the basics, I can teach you the rest.' },
  { id: 'navarro', sex: 'f', map: B, n: 'Ines Navarro', t: 'Tailor and Tanner', x: 30, z: 176, ry: Math.PI, col: 0x6a2a2a, hat: 0x2a1a14, lvl: 22,
    hello: 'Ashweave doesn\'t burn and ashback hide doesn\'t tear. Out here that matters. Show me your stitching and I\'ll show you mine.' },
);
D.REPAIRERS.push('kettle');

// ---------------- recipes ----------------
// one line per recipe: [id, profession, skill, name, materials, slot, level, quality, extra]
// extra: at (armour type), sh (shield), bag (bag size, slot null), plan (must be learned from Plans), pc (plan price)
const RX = [
  // Smithing (forge): iron armour, weapons, shields, a ring
  ['s_bracers', 'smithing', 1, 'Copper Bracers', { copper: 3 }, 'wrist', 2, 0],
  ['s_boots', 'smithing', 10, 'Copper-Toed Boots', { copper: 5 }, 'feet', 4, 1],
  ['s_belt', 'smithing', 15, 'Riveted Belt', { copper: 4, hide: 1 }, 'waist', 5, 1],
  ['s_shield', 'smithing', 25, 'Copper Door Shield', { copper: 6, hide: 2 }, 'offhand', 6, 1, { sh: 1 }],
  ['s_legs', 'smithing', 35, 'Copper-Plated Leggings', { copper: 7, silver: 1 }, 'legs', 7, 1],
  ['s_shoulder', 'smithing', 50, 'Silverstreak Pauldrons', { silver: 4, copper: 3 }, 'shoulders', 8, 1],
  ['s_ring', 'smithing', 55, 'Silver Band', { silver: 3 }, 'finger', 9, 1],
  ['s_weapon2', 'smithing', 70, 'Silverstreak Weapon', { silver: 8, copper: 4, chitin: 1 }, 'weapon', 10, 2],
  ['s_bbracers', 'smithing', 100, 'Brimstone Bracers', { brimiron: 3 }, 'wrist', 12, 1],
  ['s_bhelm', 'smithing', 105, 'Brimstone Sallet', { brimiron: 5 }, 'head', 12, 1],
  ['s_bgaunt', 'smithing', 110, 'Brimstone Gauntlets', { brimiron: 4, ashhide: 1 }, 'hands', 13, 1],
  ['s_bboots', 'smithing', 120, 'Brimstone Sabatons', { brimiron: 6 }, 'feet', 14, 1],
  ['s_bbelt', 'smithing', 125, 'Brimstone Girdle', { brimiron: 4, ashhide: 2 }, 'waist', 14, 1],
  ['s_blegs', 'smithing', 130, 'Brimstone Legplates', { brimiron: 8 }, 'legs', 15, 1],
  ['s_bweapon', 'smithing', 135, 'Brimstone Weapon', { brimiron: 9, silver: 2 }, 'weapon', 15, 1],
  ['s_bshoulder', 'smithing', 140, 'Brimstone Spaulders', { brimiron: 7 }, 'shoulders', 16, 1],
  ['s_bchest', 'smithing', 150, 'Brimstone Cuirass', { brimiron: 10, haint: 1 }, 'chest', 16, 2, { plan: 1, pc: 3000 }],
  ['s_bshield', 'smithing', 155, 'Brimstone Bulwark', { brimiron: 9, ashhide: 2, haint: 1 }, 'offhand', 17, 2, { sh: 1, plan: 1, pc: 3000 }],
  ['s_bring', 'smithing', 160, 'Haintstone Ring', { brimiron: 3, haint: 2 }, 'finger', 17, 2, { plan: 1, pc: 3500 }],
  ['s_bweapon2', 'smithing', 170, 'Cinderforged Weapon', { brimiron: 12, haint: 2 }, 'weapon', 18, 2, { plan: 1, pc: 4500 }],
  ['s_hweapon', 'smithing', 185, 'Hellforged Weapon', { brimiron: 16, haint: 5, ashhide: 4 }, 'weapon', 20, 3, { plan: 1 }],
  ['s_hchest', 'smithing', 190, 'Hellforged Breastplate', { brimiron: 14, haint: 4 }, 'chest', 20, 3, { plan: 1 }],
  // Leatherworking: leather and studded armour, cloaks, saddlebags
  ['l_bracers', 'leather', 5, 'Rawhide Bracers', { hide: 3 }, 'wrist', 2, 0, { at: 'leather' }],
  ['l_gloves', 'leather', 10, 'Rawhide Gloves', { hide: 4 }, 'hands', 3, 1, { at: 'leather' }],
  ['l_cap', 'leather', 20, 'Coyote-Skin Cap', { hide: 5 }, 'head', 5, 1, { at: 'leather' }],
  ['l_belt', 'leather', 25, 'Tooled Belt', { hide: 4 }, 'waist', 5, 1, { at: 'leather' }],
  ['l_cloak', 'leather', 30, 'Hide Cloak', { hide: 6 }, 'back', 6, 1],
  ['l_shoulder', 'leather', 40, 'Fringed Shoulderpads', { hide: 6, chitin: 1 }, 'shoulders', 7, 1, { at: 'leather' }],
  ['l_sbracers', 'leather', 45, 'Studded Bracers', { hide: 4, copper: 2 }, 'wrist', 8, 1, { at: 'studded' }],
  ['l_sgloves', 'leather', 55, 'Studded Gloves', { hide: 5, copper: 2 }, 'hands', 8, 1, { at: 'studded' }],
  ['l_scap', 'leather', 60, 'Studded Hat', { hide: 6, copper: 3 }, 'head', 9, 1, { at: 'studded' }],
  ['l_sboots', 'leather', 65, 'Studded Riding Boots', { hide: 6, chitin: 2 }, 'feet', 9, 1, { at: 'studded' }],
  ['l_slegs', 'leather', 80, 'Studded Chaps', { hide: 8, chitin: 3, copper: 2 }, 'legs', 10, 2, { at: 'studded' }],
  ['l_sshoulder', 'leather', 85, 'Studded Mantle', { hide: 7, chitin: 3 }, 'shoulders', 10, 2, { at: 'studded' }],
  ['l_abracers', 'leather', 100, 'Ashback Bracers', { ashhide: 3 }, 'wrist', 12, 1, { at: 'leather' }],
  ['l_agloves', 'leather', 105, 'Ashback Gloves', { ashhide: 4 }, 'hands', 12, 1, { at: 'leather' }],
  ['l_acap', 'leather', 110, 'Ashback Hood', { ashhide: 5 }, 'head', 13, 1, { at: 'leather' }],
  ['l_aboots', 'leather', 115, 'Ashback Boots', { ashhide: 5 }, 'feet', 13, 1, { at: 'leather' }],
  ['l_alegs', 'leather', 120, 'Ashback Trousers', { ashhide: 7 }, 'legs', 14, 1, { at: 'leather' }],
  ['l_avest', 'leather', 125, 'Ashback Jerkin', { ashhide: 8 }, 'chest', 14, 1, { at: 'leather' }],
  ['l_acloak', 'leather', 130, 'Ashback Duster Cape', { ashhide: 6, ashweave: 2 }, 'back', 15, 1],
  ['l_sbelt', 'leather', 135, 'Brimstone-Studded Belt', { ashhide: 4, brimiron: 2 }, 'waist', 15, 1, { at: 'studded' }],
  ['l_sshould2', 'leather', 140, 'Brimstone-Studded Mantle', { ashhide: 6, brimiron: 3 }, 'shoulders', 16, 1, { at: 'studded' }],
  ['l_bag3', 'leather', 150, 'Ashback Saddlebag (14 slots)', { ashhide: 10, ashweave: 4 }, null, 15, 0, { bag: 14 }],
  ['l_svest', 'leather', 155, 'Brimstone-Studded Duster', { ashhide: 10, brimiron: 4, haint: 1 }, 'chest', 17, 2, { at: 'studded', plan: 1, pc: 3000 }],
  ['l_avest2', 'leather', 160, 'Smokewalker Jerkin', { ashhide: 10, haint: 1 }, 'chest', 17, 2, { at: 'leather', plan: 1, pc: 3000 }],
  ['l_slegs2', 'leather', 170, 'Cinderstride Chaps', { ashhide: 10, brimiron: 3, haint: 2 }, 'legs', 18, 2, { at: 'studded', plan: 1, pc: 4000 }],
  ['l_hvest', 'leather', 185, 'Hellhound Duster', { ashhide: 14, haint: 4, brimiron: 4 }, 'chest', 20, 3, { at: 'studded', plan: 1 }],
  ['l_hlegs', 'leather', 190, 'Hellhound Leggings', { ashhide: 14, haint: 4 }, 'legs', 20, 3, { at: 'leather', plan: 1 }],
  // Tailoring: cloth armour, cloaks, bags
  ['c_bag', 'tailoring', 1, 'Linen Saddlebag (6 slots)', { linen: 4 }, null, 1, 0, { bag: 6 }],
  ['c_wrist', 'tailoring', 1, 'Linen Cuffs', { linen: 3 }, 'wrist', 2, 0, { at: 'cloth' }],
  ['c_gloves', 'tailoring', 10, 'Linen Gloves', { linen: 4 }, 'hands', 3, 1, { at: 'cloth' }],
  ['c_boots', 'tailoring', 15, 'Felt Slippers', { linen: 4, hide: 1 }, 'feet', 4, 1, { at: 'cloth' }],
  ['c_cap', 'tailoring', 20, 'Linen Bonnet', { linen: 5 }, 'head', 5, 1, { at: 'cloth' }],
  ['c_sash', 'tailoring', 25, 'Embroidered Sash', { linen: 4, sage: 1 }, 'waist', 5, 1, { at: 'cloth' }],
  ['c_cloak', 'tailoring', 30, 'Linen Cloak', { linen: 6 }, 'back', 6, 1],
  ['c_pants', 'tailoring', 40, 'Linen Trousers', { linen: 8 }, 'legs', 7, 1, { at: 'cloth' }],
  ['c_mantle', 'tailoring', 50, 'Preacher\'s Mantle', { linen: 6, ghost: 1 }, 'shoulders', 8, 1, { at: 'cloth' }],
  ['c_bag2', 'tailoring', 60, 'Quilted Saddlebag (10 slots)', { linen: 10, chitin: 1 }, null, 8, 0, { bag: 10 }],
  ['c_robe', 'tailoring', 70, 'Ghostbloom-Dyed Robe', { linen: 10, ghost: 2 }, 'chest', 9, 2, { at: 'cloth' }],
  ['c_hood', 'tailoring', 85, 'Lamplighter\'s Hood', { linen: 8, ghost: 3 }, 'head', 10, 2, { at: 'cloth' }],
  ['c_awrist', 'tailoring', 100, 'Ashweave Cuffs', { ashweave: 3 }, 'wrist', 12, 1, { at: 'cloth' }],
  ['c_agloves', 'tailoring', 105, 'Ashweave Gloves', { ashweave: 4 }, 'hands', 12, 1, { at: 'cloth' }],
  ['c_aboots', 'tailoring', 110, 'Ashweave Shoes', { ashweave: 4, ashhide: 1 }, 'feet', 13, 1, { at: 'cloth' }],
  ['c_acap', 'tailoring', 115, 'Ashweave Cowl', { ashweave: 5 }, 'head', 13, 1, { at: 'cloth' }],
  ['c_asash', 'tailoring', 120, 'Ashweave Sash', { ashweave: 4 }, 'waist', 14, 1, { at: 'cloth' }],
  ['c_apants', 'tailoring', 125, 'Ashweave Trousers', { ashweave: 7 }, 'legs', 14, 1, { at: 'cloth' }],
  ['c_acloak', 'tailoring', 130, 'Ashweave Cloak', { ashweave: 6 }, 'back', 15, 1],
  ['c_amantle', 'tailoring', 140, 'Ashweave Mantle', { ashweave: 6, haint: 1 }, 'shoulders', 16, 1, { at: 'cloth' }],
  ['c_bag3', 'tailoring', 150, 'Ashweave Saddlebag (14 slots)', { ashweave: 12, ashhide: 2 }, null, 15, 0, { bag: 14 }],
  ['c_arobe', 'tailoring', 155, 'Emberwarden Robe', { ashweave: 10, haint: 1 }, 'chest', 17, 2, { at: 'cloth', plan: 1, pc: 3000 }],
  ['c_ahood', 'tailoring', 165, 'Smoke-Seer\'s Hood', { ashweave: 8, haint: 2 }, 'head', 18, 2, { at: 'cloth', plan: 1, pc: 4000 }],
  ['c_hrobe', 'tailoring', 185, 'Robe of the Long Dusk', { ashweave: 14, haint: 5 }, 'chest', 20, 3, { at: 'cloth', plan: 1 }],
  ['c_hcloak', 'tailoring', 190, 'Shroud of the Last Lantern', { ashweave: 12, haint: 4, ghost: 4 }, 'back', 20, 3, { plan: 1 }],
];
for (const [id, p, s, n, m, gear, l, q, x = {}] of RX) {
  const out = x.bag ? { bag: x.bag } : { gear, l, q };
  if (x.at) out.at = x.at; if (x.sh) out.sh = 1;
  D.RECIPES[id] = { p, s, n, m, out };
  if (x.plan) { D.RECIPES[id].plan = 1; if (x.pc) D.RECIPES[id].pc = x.pc; }
}
// older recipes: armour types made clear, weapons can be made for any class
D.RECIPES.s_weapon.n = 'Forged Weapon'; D.BAGS[14] = 'Ashback Saddlebag';
for (const id in D.RECIPES) { const R = D.RECIPES[id]; if (R.p === 'smithing' && R.out.gear && !R.out.at && D.TYPED.includes(R.out.gear)) R.out.at = 'iron'; }
D.RECIPES.l_boots.out.at = 'leather'; D.RECIPES.l_legs.out.at = 'leather'; D.RECIPES.l_vest.out.at = 'studded';
D.recipeKnown = (ch, id) => { const R = D.RECIPES[id]; return !!R && (!R.plan || !!(ch.plans && ch.plans[id])); };
D.planItem = (id) => { const R = D.RECIPES[id]; return { k: 'plan', id, n: (R.p === 'tailoring' ? 'Pattern: ' : R.p === 'leather' ? 'Pattern: ' : 'Plans: ') + R.n, v: Math.round((R.pc || 6000) / 8), q: R.out.q || 1, l: R.out.l || 1 }; };
D.sold = (ty) => Object.keys(D.RECIPES).filter(id => { const R = D.RECIPES[id]; return R.plan && R.pc && D.PROFS[R.p].expert === ty; });

// ---------------- rules ----------------
const stationFor = (R) => D.PROFS[R.p] && D.PROFS[R.p].station;
function why(w, p, R, id, cls) {
  const ch = p.ch;
  if (!own(ch.prof || {}, R.p)) return 'You don\'t know ' + D.PROFS[R.p].n + '.';
  if (!D.recipeKnown(ch, id)) return 'You haven\'t learned that recipe.';
  if ((ch.prof[R.p] || 0) < R.s) return 'Requires ' + D.PROFS[R.p].n + ' ' + R.s + '.';
  const st = stationFor(R); if (st && !D.stationNear(st, p.map, p.x, p.z)) return 'Requires a forge and anvil.';
  for (const k in R.m) if (countMat(ch, k) < R.m[k]) return 'You are missing materials.';
  return '';
}
function countMat(ch, id) { return D.countIn(ch.bags, id); }
const baseCraft = CMD.craft;
CMD.craft = function (w, p, m) {
  if (!own(D.RECIPES, m.r)) return; const R = D.RECIPES[m.r];
  if (p.cast) return w.msg(p.id, 'You are busy.', 'err');
  const err = why(w, p, R, m.r); if (err) return w.msg(p.id, err, 'err');
  const n = isInt(m.n, 1, 20) ? m.n : 1, cls = R.out.gear === 'weapon' && D.CLASS_LIST.includes(m.cls) ? m.cls : null;
  p.craftQ = { r: m.r, left: n - 1, cls };
  baseCraft(w, p, m);
};
const baseWork = World.workHooks.craft;
World.workHooks.craft = function (w, p, wk) {
  const R = D.RECIPES[wk.r]; if (!R) return;
  const q = p.craftQ && p.craftQ.r === wk.r ? p.craftQ : null;
  const err = why(w, p, R, wk.r); if (err) { p.craftQ = null; return w.msg(p.id, err, 'err'); }
  if (R.out.gear) {   // our own maker so weapon class, shields and armour types come out right
    const ch = p.ch;
    if (ch.bags.length >= w.cap(p)) { p.craftQ = null; return w.msg(p.id, 'Your bags are full.', 'err'); }
    for (const k in R.m) takeMat(ch, k, R.m[k]);
    const o = R.out, sk = ch.prof[R.p] || 0;
    const ql = Math.min(4, o.q + (o.q < 3 && sk >= R.s + 30 && w.rand() < 0.2 ? 1 : 0));   // a skilled hand sometimes makes better work
    const cls = o.sh ? 'warden' : o.gear === 'weapon' ? (q && q.cls) || p.cls : p.cls;
    const it = D.makeItem(w.rand, o.l, ql, o.gear, cls, null, { at: o.at, bind: o.q >= 3 ? 'bop' : 'boe', shield: o.sh ? true : (o.gear === 'offhand' ? false : undefined) });
    it.crafted = ch.name; if (o.gear !== 'weapon') it.n = R.n; else it.n = R.n.replace('Weapon', it.base || 'Weapon');
    if (ql > o.q) it.n = 'Masterwork ' + it.n;
    w.give(p, Object.assign({ k: 'gear' }, it), true);
    if (ql > o.q) w.ev({ e: 'loot', to: p.id, txt: 'Masterwork! Your ' + R.n + ' came out better than the recipe.', q: ql });
    skill(w, p, R);
    World.fire && World.fire(w, p, 'craft', R.p);
  } else baseWork(w, p, wk);
  // keep going with a queued Create
  if (q && q.left > 0 && !why(w, p, R, wk.r) && !p.dead) { q.left--; w.startWork ? w.startWork(p, 'Crafting', 2, { k: 'craft', r: wk.r }) : (p.cast = { ab: 'Crafting', t: 0, dur: 2, work: { k: 'craft', r: wk.r } }, w.ev({ e: 'cast', s: p.id, ab: 'Crafting', map: p.map, inst: p.inst, x: p.x, z: p.z })); }
  else if (q) p.craftQ = null;
};
function takeMat(ch, id, n) { D.takeFrom(ch.bags, id, n); }
function skill(w, p, R) {
  const ch = p.ch, cur = ch.prof[R.p] || 0, cap = D.profCap(ch, R.p);
  if (cur >= cap) return;
  if (w.rand() < D.skillChance(cur, R.s)) { ch.prof[R.p] = cur + 1; w.ev({ e: 'skill', to: p.id, p: R.p, v: cur + 1 }); }
}
// a craft started by hand drops any queue for another recipe; moving or fighting stops the queue at the next one
const baseInterrupt = World.prototype.interruptCast;
World.prototype.interruptCast = function (e) { if (e.craftQ) e.craftQ = null; return baseInterrupt.apply(this, arguments); };

// Expert training
CMD.expert = function (w, p, m) {
  const P = D.PROFS[m.p]; if (!own(D.PROFS, m.p) || !P.expert) return;
  let near = false; for (const e of w.npcsAt(p)) if (e.kind === 'npc' && (e.ty === P.expert || D.actsAs(e.ty) === P.expert) && w.same(e, p) && d2(e, p) < 144) near = true;
  if (!near) return;
  const ch = p.ch; ch.expert = ch.expert || {};
  if (!own(ch.prof || {}, m.p)) return w.msg(p.id, 'You need to learn ' + P.n + ' first.', 'err');
  if (ch.expert[m.p]) return w.msg(p.id, 'You are already an Expert.', 'sys');
  if (ch.lvl < D.EXPERT.lvl) return w.msg(p.id, 'Expert training needs level ' + D.EXPERT.lvl + '.', 'err');
  if (ch.prof[m.p] < D.EXPERT.skill) return w.msg(p.id, 'Expert training needs ' + P.n + ' ' + D.EXPERT.skill + '.', 'err');
  if (ch.money < D.EXPERT.cost) return w.msg(p.id, 'Expert training costs ' + D.money(D.EXPERT.cost) + '.', 'err');
  ch.money -= D.EXPERT.cost; ch.expert[m.p] = 1;
  w.msg(p.id, 'You are now an ' + ({ smithing: 'Expert Smith', leather: 'Expert Leatherworker', tailoring: 'Expert Tailor', charmwork: 'Expert Charmworker', lapidary: 'Expert Lapidary', tonics: 'Expert Brewer' }[m.p] || 'Expert in ' + P.n) + '. Your skill can rise to ' + D.profCap(ch, m.p) + ' at your level.', 'lvl');
};
// unlearning a craft forgets its Expert rank and plans too
const baseUnlearn = CMD.unlearn;
CMD.unlearn = function (w, p, m) {
  const had = own(p.ch.prof || {}, m.p); baseUnlearn(w, p, m);
  if (had && !own(p.ch.prof, m.p)) { if (p.ch.expert) delete p.ch.expert[m.p]; if (p.ch.plans) for (const id in p.ch.plans) if (D.RECIPES[id] && D.RECIPES[id].p === m.p) delete p.ch.plans[id]; }
};
// buying Plans and Patterns from an Expert trainer
CMD.buyPlan = function (w, p, m) {
  if (!own(D.RECIPES, m.r)) return; const R = D.RECIPES[m.r], P = D.PROFS[R.p];
  if (!R.plan || !R.pc) return;
  let near = false; for (const e of w.npcsAt(p)) if (e.kind === 'npc' && (e.ty === P.expert || D.actsAs(e.ty) === P.expert) && w.same(e, p) && d2(e, p) < 144) near = true;
  if (!near) return;
  if (p.ch.money < R.pc) return w.msg(p.id, 'You can\'t afford that.', 'err');
  if (!w.give(p, D.planItem(m.r), true)) return w.msg(p.id, 'Your bags are full.', 'err');
  p.ch.money -= R.pc; w.ev({ e: 'loot', to: p.id, txt: 'You buy ' + D.planItem(m.r).n + '.', q: R.out.q || 1 });
};
// reading Plans teaches the recipe
CMD.readPlan = function (w, p, m) {
  const ch = p.ch; if (!isInt(m.i, 0, 80)) return; const it = ch.bags[m.i]; if (!it || it.k !== 'plan' || !own(D.RECIPES, it.id)) return;
  const R = D.RECIPES[it.id];
  if (!own(ch.prof || {}, R.p)) return w.msg(p.id, 'Requires ' + D.PROFS[R.p].n + '.', 'err');
  if ((ch.prof[R.p] || 0) < R.s) return w.msg(p.id, 'Requires ' + D.PROFS[R.p].n + ' ' + R.s + ' to learn.', 'err');
  ch.plans = ch.plans || {}; if (ch.plans[it.id]) return w.msg(p.id, 'You already know that recipe.', 'err');
  ch.plans[it.id] = 1; ch.bags.splice(m.i, 1); w.msg(p.id, 'You learned ' + R.n + '.', 'lvl');
};

// ---------------- gathering in the basin, cloth, Haint Coal, basin skinning ----------------
World.initHooks.push(function (w) {
  const r = D.rng(9191);
  for (const n of W.NODES) {
    if (!n[5] || n[5] === 'zone') continue;
    for (let i = 0; i < n[4]; i++) {
      let x, z, k = 0;
      do { const a = r() * 6.283, d = Math.sqrt(r()) * n[3]; x = n[1] + Math.cos(a) * d; z = n[2] + Math.sin(a) * d; } while (W.blocked(x, z, 2, n[5]) && ++k < 20);
      w.nodes.push(w.add({ kind: 'obj', ty: n[0], name: D.NODE_TYPES[n[0]].n, map: n[5], inst: 0, x, z, ry: r() * 6.28, lvl: 1, hp: 1, mhp: 1, on: true }));
    }
  }
});
const baseGather = World.workHooks.gather;
World.workHooks.gather = function (w, p, wk) {
  const t = w.ents.get(wk.id), was = t && t.on;
  baseGather(w, p, wk);
  if (t && was && !t.on && D.HAINT_CH[t.ty] && w.rand() < D.HAINT_CH[t.ty]) w.give(p, { k: 'mat', id: 'haint', n: D.MATS.haint.n, c: 1, v: D.MATS.haint.v });
};
// basin beasts give Ashback Hide and need skinning 75
D.SKIN_HI = { lvl: 11, mat: 'ashhide', req: 75 };
const baseSkinCmd = CMD.skin;
CMD.skin = function (w, p, m) {
  const t = w.ents.get(m.id);
  if (t && t.kind === 'mob' && t.dead && t.def && t.def.kind === 'beast' && t.lvl >= D.SKIN_HI.lvl) {
    const sk = (p.ch.prof && p.ch.prof.skinning) || 0;
    if (sk < D.SKIN_HI.req) return w.msg(p.id, 'Requires Skinning ' + D.SKIN_HI.req + ' (you have ' + sk + ').', 'err');
  }
  return baseSkinCmd(w, p, m);
};
const baseSkin = World.workHooks.skin;
World.workHooks.skin = function (w, p, wk) {
  const m = w.ents.get(wk.id);
  if (!m || !m.dead || m.skinned || !m.def || m.def.kind !== 'beast' || m.lvl < D.SKIN_HI.lvl) return baseSkin(w, p, wk);
  if (d2(m, p) > 64) return;
  m.skinned = true; const n = 1 + (w.rand() < 0.4 ? 1 : 0) + (m.def.elite ? 1 : 0);
  w.give(p, { k: 'mat', id: 'ashhide', n: D.MATS.ashhide.n, c: n, v: D.MATS.ashhide.v });
  const ch = p.ch, cur = ch.prof.skinning || 0, cap = D.profCap(ch, 'skinning');
  if (cur < cap && w.rand() < D.skillChance(cur, Math.max(D.SKIN_HI.req, m.lvl * 10 - 25))) { ch.prof.skinning = cur + 1; w.ev({ e: 'skill', to: p.id, p: 'skinning', v: cur + 1 }); }
};
World.lootHooks = World.lootHooks || [];
World.lootHooks.push(function (w, m, L, rr) {
  const kind = m.def && m.def.kind, ch = D.CLOTH[kind]; if (!ch) return;
  if (rr() < (m.def.elite || m.def.boss ? 1 : ch)) {
    const id = m.lvl >= 11 ? 'ashweave' : 'linen', M = D.MATS[id];
    L.add({ k: 'mat', id, n: M.n, c: 1 + (rr() < 0.35 ? 1 : 0) + (m.def.elite ? 1 : 0) + (m.def.boss ? 2 : 0), v: M.v });
  }
  if (m.lvl >= 11 && (m.def.elite || m.def.boss) && rr() < (m.def.boss ? 0.6 : 0.25)) L.add({ k: 'mat', id: 'haint', n: D.MATS.haint.n, c: 1, v: D.MATS.haint.v });
});

World.meHooks = World.meHooks || [];
World.meHooks.push(function (w, p, me) {
  const ch = p.ch; me.expert = ch.expert || {}; me.plans = ch.plans || {};
  me.caps = {}; for (const k in ch.prof || {}) me.caps[k] = D.profCap(ch, k);
  me.cq = p.craftQ ? p.craftQ.left : 0;
});

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
