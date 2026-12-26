// TOMBSTONE: AMERICANA - 0.70: Master rank, WoW's Artisan. Every gathering trade, and every craft a rider has trained
// Expert in, stops at 200. At level 50, with 190 skill, Master Artisan Philomena Ashby at the Pacific Coast Borax Office in
// Furnace Creek trains Master in any of them, and the cap climbs from 210 at level 50 to 300 at level 60. The skill comes
// from the hard materials of the late chapters (veins and plants of 175 to 250 in the Comstock, the Altamaha and Death
// Valley, shared/frontier.js tiers 4 and 5) and from the Master recipes here, made with Death Valley's own materials.
// Tonic Brewing also gets its Expert rank now, from its own teachers, so its 0.58 tonics past 100 can be brewed.
(function (root) {
'use strict';
const isNode = typeof require === 'function' && typeof module !== 'undefined';
const S = isNode ? require('./sim.js') : root.WWS;
const { World, D } = S;
const CMD = World.commands;
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const d2 = (a, b) => (a.x - b.x) * (a.x - b.x) + (a.z - b.z) * (a.z - b.z);
const TRAINER = 'dv_artisan';

if (D.PROFS.tonics && !D.PROFS.tonics.expert) D.PROFS.tonics.expert = 'mabry';
D.MASTER = { lvl: 50, skill: 190, cost: 15000, cap: 300, trainer: TRAINER };
// which trades can be Mastered: the gathering trades, and the crafts with an Expert rank (once the rider has it)
D.masterable = (prof) => { const P = D.PROFS[prof]; return !!(P && (P.gather || P.expert)); };
const baseCap = D.profCap;
D.profCap = function (ch, prof) {
  const c = baseCap(ch, prof);
  if (ch.master && ch.master[prof] && ch.lvl >= D.MASTER.lvl) return Math.max(c, Math.min(D.MASTER.cap, 210 + (ch.lvl - D.MASTER.lvl) * 9));
  return c;
};
CMD.master = function (w, p, m) {
  if (!own(D.PROFS, m.p) || !D.masterable(m.p)) return;
  let near = false; for (const e of w.npcsAt(p)) if (e.kind === 'npc' && e.ty === TRAINER && w.same(e, p) && d2(e, p) < 144) near = true;
  if (!near) return;
  const ch = p.ch, P = D.PROFS[m.p]; ch.master = ch.master || {};
  if (!own(ch.prof || {}, m.p)) return w.msg(p.id, 'You need to learn ' + P.n + ' first.', 'err');
  if (ch.master[m.p]) return w.msg(p.id, 'You are already a Master of ' + P.n + '.', 'sys');
  if (P.expert && !P.gather && !(ch.expert && ch.expert[m.p])) return w.msg(p.id, 'Master training needs Expert ' + P.n + ' first.', 'err');
  if (ch.lvl < D.MASTER.lvl) return w.msg(p.id, 'Master training needs level ' + D.MASTER.lvl + '.', 'err');
  if ((ch.prof[m.p] || 0) < D.MASTER.skill) return w.msg(p.id, 'Master training needs ' + P.n + ' ' + D.MASTER.skill + '.', 'err');
  if (ch.money < D.MASTER.cost) return w.msg(p.id, 'Master training costs ' + D.money(D.MASTER.cost) + '.', 'err');
  ch.money -= D.MASTER.cost; ch.master[m.p] = 1;
  w.msg(p.id, 'You are now a Master of ' + P.n + '. Your skill can rise to ' + D.profCap(ch, m.p) + ' at your level, and 300 at level 60.', 'lvl');
  if (World.fire) World.fire(w, p, 'master', m.p);
};
// unlearning a craft forgets its Master rank too
const baseUnlearn = CMD.unlearn;
CMD.unlearn = function (w, p, m) {
  const had = own(p.ch.prof || {}, m.p); baseUnlearn(w, p, m);
  if (had && !own(p.ch.prof, m.p) && p.ch.master) delete p.ch.master[m.p];
};
World.meHooks.unshift((w, p, me) => { me.master = p.ch.master || {}; });   // the caps the page shows already come from D.profCap, which knows Master

// ---------------- the Master recipes ----------------
const R = D.REGION_MATS.deathvalley;
if (R) {
  const o1 = R.o1, o2 = R.o2, h1 = R.h1, h2 = R.h2, cl = R.cloth, ich = 'ichor_deathvalley';
  const ARMOR = (p, q) => p === 'smithing' ? 'iron' : p === 'leather' ? (q >= 2 ? 'studded' : 'leather') : 'cloth';
  const UNTYPED = new Set(['back', 'finger', 'neck', 'trinket', 'weapon', 'offhand']);
  const gear = (id, p, s, n, m, slot, l, q, x) => { const out = Object.assign({ gear: slot, l, q }, x || {}); if (!UNTYPED.has(slot)) out.at = ARMOR(p, q); if (slot === 'offhand') out.sh = 1; D.RECIPES[id] = { p, s, n, m, out, master: 1 }; };
  const skinHi = 'hide2', skinPelt = 'pelt2';
  // smithing: Panamint silver and Harmony borax for the flux
  gear('ms_glance_blade', 'smithing', 215, 'Silver Glance Cavalry Sabre', { [o2]: 8, [o1]: 4, haint: 1 }, 'weapon', 55, 2);
  gear('ms_borax_plate', 'smithing', 240, 'Borax-Fluxed Breastplate', { [o2]: 10, [o1]: 6, haint: 2 }, 'chest', 57, 2);
  gear('ms_furnace_helm', 'smithing', 265, 'Furnace Creek Helm', { [o2]: 10, [o1]: 6, nooncrystal: 1 }, 'head', 58, 2);
  gear('ms_widowbane', 'smithing', 290, 'Widowbane, the Borax-Forged Blade', { [o2]: 16, [o1]: 10, nooncrystal: 3, [ich]: 4 }, 'weapon', 60, 3);
  // leatherwork: bighorn, mule and spider
  gear('ml_bighorn_vest', 'leather', 220, 'Bighorn Hide Vest', { [skinHi]: 10, [o1]: 2 }, 'chest', 55, 2);
  gear('ml_skinner_gloves', 'leather', 245, 'Mule Skinner\'s Gauntlets', { [skinPelt]: 10, [cl]: 4, [o1]: 2 }, 'hands', 57, 2);
  gear('ml_salt_boots', 'leather', 270, 'Salt-Pan Riding Boots', { [skinHi]: 12, [o2]: 3, [ich]: 2 }, 'feet', 58, 2);
  gear('ml_widowhide', 'leather', 295, 'Widow-Silk Lined Duster', { [skinHi]: 18, [cl]: 8, nooncrystal: 3, [ich]: 4 }, 'chest', 60, 3);
  // tailoring: wagon canvas and arrowweed thread
  gear('mt_canvas_robe', 'tailoring', 215, 'Mule-Skinner Canvas Robe', { [cl]: 10, [h2]: 3 }, 'chest', 55, 2);
  gear('mt_holly_mantle', 'tailoring', 240, 'Desert Holly Mantle', { [cl]: 10, [h1]: 6 }, 'shoulders', 57, 2);
  gear('mt_noon_hood', 'tailoring', 265, 'Survey Party Sun Hood', { [cl]: 12, [h2]: 4, [ich]: 2 }, 'head', 58, 2);
  gear('mt_morningstar', 'tailoring', 290, 'Robe of the Morning Star', { [cl]: 18, [h2]: 8, nooncrystal: 3, [ich]: 4 }, 'chest', 60, 3);
  // charmwork: Master Charms take to gear of level 55 and up
  const CH4 = {
    ch4_chest: ['Master Charm of Hardiness', 'chest', { grit: 22 }, 225, { nooncrystal: 2, witchbone: 3, [h1]: 2 }],
    ch4_wgun: ['Master Charm of the Gun', 'weapon', { might: 20 }, 250, { nooncrystal: 3, witchbone: 3, [o2]: 2 }],
    ch4_wlamp: ['Master Charm of the Lamp', 'weapon', { spirit: 20 }, 250, { nooncrystal: 3, witchbone: 3, [h2]: 2 }],
    ch4_hands: ['Master Charm of Quick Hands', 'hands', { haste: 8 }, 275, { nooncrystal: 3, witchbone: 4 }],
    ch4_wcrit: ['Master Charm of the Dead Eye', 'weapon', { crit: 6 }, 300, { nooncrystal: 5, witchbone: 5, [ich]: 2 }],
  };
  if (D.CHARMS) for (const id in CH4) { const [n, slot, st, s, m] = CH4[id]; D.CHARMS[id] = { n, slot, st, il: 55 }; D.RECIPES['cw_' + id] = { p: 'charmwork', s, n, m, out: { charm: id }, master: 1 }; }
  // lapidary: the desert's own stones
  const GEM4 = {
    g4_glance: ['Radiant Silver Glance', { might: 9, crit: 1 }, '#d8dce8', 220, { r_garnet: 2, [o2]: 3 }, 'g_garnet'],
    g4_holly: ['Radiant Desert Moonstone', { spirit: 9, grit: 4 }, '#e8f0ff', 255, { r_moon: 3, [h1]: 3 }, 'g_moon'],
    g4_borax: ['Radiant Borax Opal', { haste: 3, grit: 5 }, '#ffb060', 280, { r_opal: 3, [o1]: 4 }, 'g_opal'],
    g4_star: ['Morning Star Diamond', { might: 8, spirit: 8, grit: 8 }, '#f0fff0', 300, { r_blood: 3, nooncrystal: 2 }, 'g_bgun'],
  };
  if (D.GEMS) for (const id in GEM4) { const [n, st, col, s, m, ico] = GEM4[id]; D.GEMS[id] = { n, st, col, ico }; D.RECIPES['lp_' + id] = { p: 'lapidary', s, n, m, out: { gem: id }, master: 1 }; }
  // cooking: two feasts of the valley
  if (D.addFood) {
    const fed = (mods) => Object.keys(mods).map(k => ({ done: '+' + Math.round(mods[k] * 100) + '% damage', mhp: '+' + Math.round(mods[k] * 100) + '% max health', crit: '+' + Math.round(mods[k] * 100) + '% critical chance', taken: Math.round(-mods[k] * 100) + '% less damage taken' })[k]).join(' and ');
    for (const [id, n, s, m, mods, d] of [
      ['panamintchili', 'Panamint Venison Chili', 245, { venison: 2, beansack: 1, spices: 2 }, { done: 0.08, mhp: 0.05 }, 'Red chili and bighorn venison simmered all day at Panamint City. The saloon keeps a pot going and charges by the bowl.'],
      ['datecake', 'Greenland Ranch Date Cake', 285, { flour: 2, [h1]: 2, spices: 1 }, { crit: 0.05, taken: -0.05 }, 'Dates off the ranch palms baked into a dark cake. Mrs. Oakes cuts it thick for riders going down the Widow\'s Mouth.'],
    ]) { D.addFood(id, { n, t: 'food', r: 0.075, fed: { id: 'fed', mods, d: fed(mods) }, d, reg: 'deathvalley' }); D.COOK_RECIPES['c_' + id] = { n, s, m, out: id, c: 2, reg: 'deathvalley', master: 1 }; }
  }
}
D.MASTER_RECIPES = Object.keys(D.RECIPES).filter(id => D.RECIPES[id].master).concat(Object.keys(D.COOK_RECIPES || {}).filter(id => D.COOK_RECIPES[id].master));

// ---------------- the deed ----------------
if (D.ACH_BY && !D.ACH_BY.master_any) {
  const A = { id: 'master_any', cat: 1, n: 'Master of the Trade', d: 'Train Master in any trade with Philomena Ashby in Furnace Creek.', pts: 10, need: 1, how: ch => ch.master && Object.keys(ch.master).length ? 1 : 0 };
  D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts;
  const B = { id: 'master_300', cat: 1, n: 'Three Hundred', d: 'Raise a trade to 300.', pts: 15, need: 1, how: ch => Object.values(ch.prof || {}).some(v => v >= 300) ? 1 : 0 };
  D.ACH.push(B); D.ACH_BY[B.id] = B; D.ACH_TOTAL += B.pts;
}

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
