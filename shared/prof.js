// SUNDOWN REACH - professions (gathering and crafting), saddlebags, and the bank vault.
// Every rider can gather (Prospecting, Foraging, Skinning). Two crafts can be learned from trainers in Saltlick.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };
const isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

// ---------------- data ----------------
D.PROFS = {
  prospecting: { n: 'Prospecting', gather: true, d: 'Mine ore veins.' },
  foraging: { n: 'Foraging', gather: true, d: 'Pick desert herbs.' },
  skinning: { n: 'Skinning', gather: true, d: 'Skin beasts and spiders you killed.' },
  smithing: { n: 'Smithing', trainer: 'bess', d: 'Hammer ore into armor and weapons.' },
  tonics: { n: 'Tonic Brewing', trainer: 'mabry', d: 'Brew snake oil, coffee and battle tonics from herbs.' },
  leather: { n: 'Leatherworking', trainer: 'crane', d: 'Stitch hides into armor and saddlebags.' },
};
D.CRAFT_MAX = 2;
D.MATS = {
  copper: { n: 'Coldvein Copper', v: 6, icon: '◆', col: '#d08a4a' },
  silver: { n: 'Silverstreak Ore', v: 14, icon: '◆', col: '#c8d4e0' },
  sage: { n: 'Desert Sage', v: 5, icon: '❦', col: '#9fbf80' },
  ghost: { n: 'Ghostbloom', v: 12, icon: '❀', col: '#9fe8ff' },
  hide: { n: 'Coyote Hide', v: 6, icon: '▤', col: '#b08860' },
  chitin: { n: 'Tunnel Chitin', v: 14, icon: '⬢', col: '#8a7a70' },
};
// gather nodes: [type, x, z, radius, count]
D.NODE_TYPES = {
  copper: { n: 'Copper Vein', prof: 'prospecting', req: 1, mat: 'copper', amt: [2, 3] },
  silver: { n: 'Silverstreak Vein', prof: 'prospecting', req: 50, mat: 'silver', amt: [1, 3] },
  sage: { n: 'Desert Sage', prof: 'foraging', req: 1, mat: 'sage', amt: [2, 3] },
  ghost: { n: 'Ghostbloom', prof: 'foraging', req: 50, mat: 'ghost', amt: [1, 2] },
};
W.NODES = [
  ['copper', 10, -140, 55, 8], ['copper', 180, -40, 40, 4], ['copper', -150, 20, 30, 3],
  ['silver', 205, 0, 35, 4], ['silver', -180, 40, 30, 3], ['silver', 20, -175, 25, 2],
  ['sage', 40, 175, 70, 9], ['sage', -40, 200, 50, 6], ['sage', 90, 40, 50, 4],
  ['ghost', 200, 10, 40, 6], ['ghost', 160, -60, 30, 3],
];
D.SKIN = { beast: ['hide', 1], spider: ['chitin', 40] };
// recipes: p profession, s skill needed, m materials, out what you get
D.RECIPES = {
  s_knuckle: { p: 'smithing', s: 1, n: 'Copper Knuckleguards', m: { copper: 4 }, out: { gear: 'hands', l: 3, q: 1 } },
  s_helm: { p: 'smithing', s: 20, n: 'Riveted Copper Helm', m: { copper: 6, hide: 2 }, out: { gear: 'head', l: 5, q: 1 } },
  s_weapon: { p: 'smithing', s: 40, n: 'Forged Weapon (your class)', m: { copper: 8, silver: 2 }, out: { gear: 'weapon', l: 7, q: 1 } },
  s_plate: { p: 'smithing', s: 60, n: 'Silverstreak Breastplate', m: { silver: 6, copper: 4 }, out: { gear: 'chest', l: 8, q: 2 } },
  s_trinket: { p: 'smithing', s: 80, n: 'Silver Star Badge', m: { silver: 8, chitin: 3 }, out: { gear: 'trinket', l: 10, q: 2 } },
  t_snake: { p: 'tonics', s: 1, n: 'Snake Oil x2', m: { sage: 2 }, out: { con: 'snakeoil', c: 2 } },
  t_coffee: { p: 'tonics', s: 10, n: 'Strong Coffee x2', m: { sage: 3 }, out: { con: 'coffee', c: 2 } },
  t_iron: { p: 'tonics', s: 30, n: 'Ironhide Tonic', m: { sage: 2, ghost: 1 }, out: { con: 'ironhide', c: 1 } },
  t_gun: { p: 'tonics', s: 50, n: 'Gunsmoke Tonic', m: { ghost: 2, copper: 1 }, out: { con: 'gunsmoke', c: 1 } },
  t_vigor: { p: 'tonics', s: 70, n: 'Tonic of Vigor', m: { ghost: 3, chitin: 1 }, out: { con: 'vigor', c: 1 } },
  l_bag: { p: 'leather', s: 1, n: 'Hide Saddlebag (6 slots)', m: { hide: 4 }, out: { bag: 6 } },
  l_boots: { p: 'leather', s: 15, n: 'Trail Boots', m: { hide: 6 }, out: { gear: 'feet', l: 4, q: 1 } },
  l_legs: { p: 'leather', s: 35, n: 'Rawhide Chaps', m: { hide: 8 }, out: { gear: 'legs', l: 6, q: 1 } },
  l_bag2: { p: 'leather', s: 50, n: 'Big Saddlebag (10 slots)', m: { hide: 8, chitin: 2 }, out: { bag: 10 } },
  l_vest: { p: 'leather', s: 70, n: 'Chitin-Plated Duster', m: { chitin: 6, hide: 6 }, out: { gear: 'chest', l: 9, q: 2 } },
};
D.BAGS = { 4: 'Small Saddlebag', 6: 'Hide Saddlebag', 10: 'Big Saddlebag' };
D.BASE_BAG = 20; D.BAG_SLOTS = 4; D.BANK = 30;
// tonics: drinkable buffs (30 minutes, one tonic at a time)
Object.assign(D.CONSUMABLES, {
  ironhide: { n: 'Ironhide Tonic', price: 0, icon: '⛨', craft: true },
  gunsmoke: { n: 'Gunsmoke Tonic', price: 0, icon: '✹', craft: true },
  vigor: { n: 'Tonic of Vigor', price: 0, icon: '✚', craft: true },
});
const tonic = (id, name, mods, desc) => ({ name, icon: D.CONSUMABLES[id].icon, lvl: 1, cost: 0, cd: 2, cast: 0, range: 0, tgt: 'none', item: id, offgcd: true, shared: 'tonic',
  fx: [{ t: 'self', a: { id: 'tonic', name, dur: 1800, kind: 'buff', mods } }], desc });
Object.assign(D.ABILITIES, {
  ironhide: tonic('ironhide', 'Ironhide Tonic', { taken: -0.08 }, 'Drink: take 8% less damage for 30 min. One tonic at a time.'),
  gunsmoke: tonic('gunsmoke', 'Gunsmoke Tonic', { done: 0.06, crit: 0.03 }, 'Drink: +6% damage and +3% critical chance for 30 min. One tonic at a time.'),
  vigor: tonic('vigor', 'Tonic of Vigor', { mhp: 0.08 }, 'Drink: +8% max health for 30 min. One tonic at a time.'),
});
// skill cap grows with level; skill-up chance falls as a recipe or node gets easy for you
D.skillCap = (lvl) => Math.min(100, 15 + lvl * 9);
D.skillChance = (skill, req) => skill < req + 15 ? 1 : skill < req + 30 ? 0.6 : skill < req + 45 ? 0.25 : 0;
W.NPCS.push(
  { id: 'bess', sex: 'f', n: 'Bess Ironside', t: 'Blacksmith', x: 24, z: 96, ry: -Math.PI / 2, col: 0x4a3a30, hat: 0x2a2018, hello: 'Iron, copper, silver if you\'re lucky. Bring me ore and I\'ll teach you to beat it into something useful.' },
  { id: 'mabry', n: 'Doc Mabry', t: 'Apothecary', x: 2, z: 114, ry: Math.PI, col: 0x3a4a4a, hat: 0x202a2a, hello: 'Sage settles the blood, ghostbloom wakes it. Don\'t drink anything that glows unless I brewed it.' },
  { id: 'crane', n: 'Wendell Crane', t: 'Tanner and Saddler', x: -22, z: 114, ry: Math.PI, col: 0x6a4a2a, hat: 0x3a2a1a, hello: 'A good hide and a stout saddlebag. That\'s all a rider needs. Well, that and a gun.' },
  { id: 'fenn', n: 'Augustus Fenn', t: 'Saltlick Savings & Trust', x: 20, z: 112, ry: Math.PI, col: 0x2a2a3a, hat: 0x101018, hello: 'Your valuables are safe in our vault. Safer than under your hat, anyhow.' },
);

// ---------------- rules ----------------
function ensure(ch) {
  if (!ch.prof) ch.prof = { prospecting: 1, foraging: 1, skinning: 1 };
  if (!ch.bagsEq) ch.bagsEq = [null, null, null, null];
  if (!ch.bank) ch.bank = [];
  return ch;
}
World.prototype.cap = function (e) { const ch = e.ch; if (!ch) return 0; ensure(ch); let n = D.BASE_BAG; for (const b of ch.bagsEq) if (b) n += b.sz; return n; };
function skillUp(w, p, prof, req) {
  const ch = p.ch, cur = ch.prof[prof] || 0, cap = D.profCap ? D.profCap(ch, prof) : D.skillCap(ch.lvl);
  if (cur >= cap) return;
  if (w.rand() < D.skillChance(cur, req)) { ch.prof[prof] = cur + 1; w.ev({ e: 'skill', to: p.id, p: prof, v: cur + 1 }); }
}
function giveMat(w, p, id, n) { const M = D.MATS[id]; return w.give(p, { k: 'mat', id, n: M.n, c: n, v: M.v }); }
// 0.58: materials can stand in for one another. A regional ore marked as: 'copper' counts as copper in any recipe that
// asks for copper (the exact material is used first), so every old recipe takes every region's materials, while the
// new regional recipes ask for their own materials by name.
D.matFits = (have, want) => have === want || (!!D.MATS[have] && D.MATS[have].as === want);
D.countIn = (bags, id) => { let n = 0; for (const b of bags || []) if (b.k === 'mat' && D.matFits(b.id, id)) n += b.c; return n; };
D.takeFrom = (bags, id, n) => {
  for (const exact of [true, false]) for (let i = bags.length - 1; i >= 0 && n > 0; i--) {
    const b = bags[i]; if (b.k !== 'mat' || (exact ? b.id !== id : b.id === id || !D.matFits(b.id, id))) continue;
    const t = Math.min(n, b.c); b.c -= t; n -= t; if (b.c <= 0) bags.splice(i, 1);
  }
};
function countMat(ch, id) { return D.countIn(ch.bags, id); }
function takeMat(ch, id, n) { D.takeFrom(ch.bags, id, n); }
function startWork(w, p, label, dur, work) {
  if (p.dead || p.cast || w.stunned(p)) return w.msg(p.id, 'You are busy.', 'err');
  if (p.combat > 0 && work.k === 'gather') return w.msg(p.id, 'You can\'t do that while fighting.', 'err');
  p.cast = { ab: label, t: 0, dur, work }; w.ev({ e: 'cast', s: p.id, ab: label, map: p.map, inst: p.inst, x: p.x, z: p.z });
}
World.workHooks = World.workHooks || {};
World.workHooks.gather = function (w, p, wk) {
  const t = w.ents.get(wk.id), N = t && D.NODE_TYPES[t.ty];
  if (!N || !t.on || d2(t, p) > 8 * 8) return;
  t.on = false; t.offAt = w.t;
  const r = N.amt; giveMat(w, p, N.mat, r[0] + Math.floor(w.rand() * (r[1] - r[0] + 1)));
  skillUp(w, p, N.prof, N.req);
};
World.workHooks.skin = function (w, p, wk) {
  const m = w.ents.get(wk.id); if (!m || !m.dead || m.skinned || d2(m, p) > 8 * 8) return;
  const sk = D.SKIN[m.def.kind]; if (!sk || m.def.critter || m.def.clockwork) return;
  m.skinned = true; giveMat(w, p, sk[0], 1 + (m.lvl >= 6 ? 1 : 0) + (w.rand() < 0.3 ? 1 : 0));
  skillUp(w, p, 'skinning', Math.max(sk[1], m.lvl * 8 - 10));
};
World.workHooks.craft = function (w, p, wk) {
  const R = D.RECIPES[wk.r], ch = p.ch; if (!R || (ch.prof[R.p] || 0) < R.s) return;
  for (const k in R.m) if (countMat(ch, k) < R.m[k]) return w.msg(p.id, 'You are missing materials.', 'err');
  if (ch.bags.length >= w.cap(p) && !R.out.con) return w.msg(p.id, 'Your bags are full.', 'err');
  for (const k in R.m) takeMat(ch, k, R.m[k]);
  const o = R.out;
  if (o.gear) {
    const q = o.q + ((ch.prof[R.p] || 0) >= R.s + 30 && w.rand() < 0.2 ? 1 : 0); // a skilled hand sometimes makes better work
    const it = D.makeItem(w.rand, o.l, Math.min(3, q), o.gear, p.cls, null, { at: o.at || (R.p === 'smithing' ? 'iron' : R.p === 'leather' ? (o.q >= 2 ? 'studded' : 'leather') : 'cloth'), bind: 'boe' }); it.crafted = ch.name; if (o.gear !== 'weapon') it.n = R.n; w.give(p, Object.assign({ k: 'gear' }, it));
  } else if (o.con) { const c = D.CONSUMABLES[o.con]; w.give(p, { k: 'con', id: o.con, n: c.n, c: o.c, v: 8 }); }
  else if (o.bag) w.give(p, { k: 'bag', sz: o.bag, n: D.BAGS[o.bag], v: o.bag * 25 });
  skillUp(w, p, R.p, R.s);
  World.fire && World.fire(w, p, 'craft', R.p);
};

World.tickHooks.push(function (w, dt) {
  // node respawns
  for (const e of w.nodes || []) if (!e.on && w.t - e.offAt > 45) e.on = true;
});
World.initHooks.push(function (w) {
  w.nodes = [];
  const r = D.rng(4242);
  for (const n of W.NODES) if (!n[5] || n[5] === 'zone') for (let i = 0; i < n[4]; i++) {
    let x, z, k = 0;
    do { const a = r() * 6.283, d = Math.sqrt(r()) * n[3]; x = n[1] + Math.cos(a) * d; z = n[2] + Math.sin(a) * d; } while (W.blocked(x, z, 2) && ++k < 20);
    w.nodes.push(w.add({ kind: 'obj', ty: n[0], name: D.NODE_TYPES[n[0]].n, map: 'zone', inst: 0, x, z, ry: r() * 6.28, lvl: 1, hp: 1, mhp: 1, on: true }));
  }
});
World.meHooks = World.meHooks || [];
World.meHooks.push(function (w, p, me) { const ch = ensure(p.ch); me.prof = ch.prof; me.bagsEq = ch.bagsEq; me.bank = ch.bank; me.cap = w.cap(p); });

// ---------------- commands ----------------
World.commands = World.commands || {};
const CMD = World.commands;
const bankerNear = (w, p) => { for (const e of w.npcsAt(p)) if (e.kind === 'npc' && (D.BANKERS || ['fenn']).includes(e.ty) && w.same(e, p) && d2(e, p) < 12 * 12) return true; return false; };
const npcNear = (w, p, id) => { for (const e of w.npcsAt(p)) if (e.kind === 'npc' && (e.ty === id || D.actsAs(e.ty) === id) && w.same(e, p) && d2(e, p) < 12 * 12) return true; return false; };
const baseTalk = CMD.talk;
CMD.talk = function (w, p, m) {
  const t = w.ents.get(m.id);
  if (t && t.kind === 'obj' && own(D.NODE_TYPES, t.ty)) {
    if (!w.same(t, p) || d2(t, p) > 8 * 8 || !t.on) return;
    const N = D.NODE_TYPES[t.ty], sk = ensure(p.ch).prof[N.prof] || 0;
    if (sk < N.req) return w.msg(p.id, 'Requires ' + D.PROFS[N.prof].n + ' ' + N.req + ' (you have ' + sk + ').', 'err');
    return startWork(w, p, N.prof === 'prospecting' ? 'Mining' : 'Foraging', 2.5, { k: 'gather', id: t.id });
  }
  return baseTalk(w, p, m);
};
CMD.skin = function (w, p, m) {
  const t = w.ents.get(m.id); if (!t || t.kind !== 'mob' || !t.dead || !w.same(t, p) || d2(t, p) > 8 * 8) return;
  if (!D.SKIN[t.def.kind] || t.def.critter || t.def.clockwork) return w.msg(p.id, 'You can\'t skin that.', 'err');   // critters and contraptions have nothing to skin (0.57)
  if (t.skinned) return w.msg(p.id, 'Already skinned.', 'err');
  if (!t.lootedBy || !t.lootedBy.includes(p.id)) return w.msg(p.id, 'That isn\'t your kill.', 'err');
  startWork(w, p, 'Skinning', 1.8, { k: 'skin', id: t.id });
};
CMD.craft = function (w, p, m) {
  const R = D.RECIPES[m.r]; if (!own(D.RECIPES, m.r)) return; const ch = ensure(p.ch);
  if (!own(ch.prof, R.p)) return w.msg(p.id, 'You don\'t know ' + D.PROFS[R.p].n + '.', 'err');
  if (ch.prof[R.p] < R.s) return w.msg(p.id, 'Requires ' + D.PROFS[R.p].n + ' ' + R.s + '.', 'err');
  for (const k in R.m) if (countMat(ch, k) < R.m[k]) return w.msg(p.id, 'You are missing materials.', 'err');
  startWork(w, p, 'Crafting', 2, { k: 'craft', r: m.r });
};
CMD.learn = function (w, p, m) {
  const P = D.PROFS[m.p]; if (!own(D.PROFS, m.p) || P.gather || !npcNear(w, p, P.trainer)) return; const ch = ensure(p.ch);
  if (own(ch.prof, m.p)) return;
  const n = Object.keys(ch.prof).filter(k => !D.PROFS[k].gather).length;
  if (n >= D.CRAFT_MAX) return w.msg(p.id, 'You already know two crafts. Unlearn one first.', 'err');
  if (ch.money < 100) return w.msg(p.id, 'Training costs $1.00.', 'err');
  ch.money -= 100; ch.prof[m.p] = 1; w.msg(p.id, 'You learned ' + P.n + '. Press K to craft.', 'lvl'); World.fire && World.fire(w, p, 'learn', m.p);
};
CMD.unlearn = function (w, p, m) { const ch = ensure(p.ch); if (!own(D.PROFS, m.p) || D.PROFS[m.p].gather || !own(ch.prof, m.p)) return; delete ch.prof[m.p]; w.msg(p.id, 'You forgot ' + D.PROFS[m.p].n + '.', 'sys'); };
CMD.equipBag = function (w, p, m) {
  const ch = ensure(p.ch); if (!isInt(m.i, 0, 60)) return; const it = ch.bags[m.i]; if (!it || it.k !== 'bag') return;
  let s = ch.bagsEq.indexOf(null);
  if (s < 0) { // swap with the smallest bag if it's an upgrade
    let min = 0; for (let i = 1; i < D.BAG_SLOTS; i++) if (ch.bagsEq[i].sz < ch.bagsEq[min].sz) min = i;
    if (ch.bagsEq[min].sz >= it.sz) return w.msg(p.id, 'All four bag slots hold bigger bags.', 'err');
    const old = ch.bagsEq[min]; if (ch.bags.length - 1 > w.cap(p) - old.sz + it.sz) return w.msg(p.id, 'Empty some space first.', 'err');
    ch.bagsEq[min] = it; ch.bags.splice(m.i, 1); ch.bags.push(old); return;
  }
  ch.bagsEq[s] = it; ch.bags.splice(m.i, 1);
};
CMD.unequipBag = function (w, p, m) {
  const ch = ensure(p.ch); if (!isInt(m.s, 0, D.BAG_SLOTS - 1) || !ch.bagsEq[m.s]) return;
  const b = ch.bagsEq[m.s];
  if (ch.bags.length + 1 > w.cap(p) - b.sz) return w.msg(p.id, 'Empty the bag first: you need room for everything after it\'s gone.', 'err');
  ch.bagsEq[m.s] = null; ch.bags.push(b);
};
CMD.deposit = function (w, p, m) {
  const ch = ensure(p.ch); if (!isInt(m.i, 0, 60) || !bankerNear(w, p)) return; const it = ch.bags[m.i]; if (!it) return;
  if (it.k !== 'gear' && it.k !== 'bag') { const s = ch.bank.find(b => b.k === it.k && b.n === it.n && b.c + it.c <= 20); if (s) { s.c += it.c; ch.bags.splice(m.i, 1); return; } }
  if (ch.bank.length >= D.BANK) return w.msg(p.id, 'The vault is full.', 'err');
  ch.bank.push(it); ch.bags.splice(m.i, 1);
};
CMD.withdraw = function (w, p, m) {
  const ch = ensure(p.ch); if (!isInt(m.i, 0, D.BANK) || !bankerNear(w, p)) return; const it = ch.bank[m.i]; if (!it) return;
  if (it.k !== 'gear' && it.k !== 'bag') { const s = ch.bags.find(b => b.k === it.k && b.n === it.n && b.c + it.c <= 20); if (s) { s.c += it.c; ch.bank.splice(m.i, 1); return; } }
  if (ch.bags.length >= w.cap(p)) return w.msg(p.id, 'Your bags are full.', 'err');
  ch.bags.push(it); ch.bank.splice(m.i, 1);
};
// every merchant also sells a small saddlebag (0.72.5: it used to sell only at the Pettigrew Mercantile, though every
// merchant's window offered it, so a bag bought anywhere else silently never arrived)
const anyVendorNear = (w, p) => { for (const e of w.npcsAt(p)) if (e.kind === 'npc' && e.npc && e.npc.vendor && w.same(e, p) && d2(e, p) < 12 * 12) return true; return npcNear(w, p, 'hob'); };
const baseBuy = CMD.buy;
CMD.buy = function (w, p, m) {
  if (m.it !== 'bag4') { if (D.CONSUMABLES[m.it] && D.CONSUMABLES[m.it].craft) return; return baseBuy(w, p, m); }
  if (!anyVendorNear(w, p)) return w.msg(p.id, 'Nobody here sells saddlebags.', 'err'); if (p.ch.money < 400) return w.msg(p.id, 'You can\'t afford that.', 'err');
  if (!w.give(p, { k: 'bag', sz: 4, n: D.BAGS[4], v: 100 }, true)) return w.msg(p.id, 'Your bags are full.', 'err'); p.ch.money -= 400; w.ev({ e: 'loot', to: p.id, txt: 'You buy a Small Saddlebag.', q: -1 });
};

const P = { ensure, countMat };
if (typeof module !== 'undefined' && module.exports) module.exports = P; else root.WWP = P;
})(typeof self !== 'undefined' ? self : this);
