// SUNDOWN REACH - 0.29: repairs. Gear wears when you die (shared/items.js); smiths, the Mercantile and provisioners mend it.
// 0.30: gear shops. A gunsmith and an outfitter in Saltlick and in Cinder Gap sell plain (Common) weapons and armour for
// every class and armour type, a few limited Uncommon pieces that change every 15 minutes, buy anything back, keep a
// buyback list and repair. Runs inside the authoritative world (page for solo, server online). Loaded after town.js.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };
const CMD = World.commands = World.commands || {};
World.meHooks = World.meHooks || [];

// who can mend gear (shops added later join this list)
D.REPAIRERS = D.REPAIRERS || ['bess', 'hob', 'tess', 'gideon', 'molly', 'ezra', 'dolores'];
function repairerNear(w, p) { for (const e of w.npcsAt(p)) if (e.kind === 'npc' && D.REPAIRERS.includes(e.ty) && w.same(e, p) && d2(e, p) < 12 * 12) return e; return null; }
World.repairerNear = repairerNear;
D.repairAllCost = (ch) => { let c = 0; for (const s of D.SLOTS) c += D.repairCost(ch.eq[s]); for (const it of ch.bags || []) if (it && it.k === 'gear') c += D.repairCost(it); return c; };

CMD.repair = function (w, p, m) {
  if (p.dead || !repairerNear(w, p)) return w.msg(p.id, 'Find a smith or a shopkeeper to repair your gear.', 'err');
  const ch = p.ch, cost = D.repairAllCost(ch);
  if (!cost) return w.msg(p.id, 'Your gear needs no repair.', 'sys');
  if (ch.money < cost) return w.msg(p.id, 'Repairs cost ' + D.money(cost) + '.', 'err');
  ch.money -= cost;
  for (const s of D.SLOTS) { const it = ch.eq[s]; if (it && it.mdur) it.dur = it.mdur; }
  for (const it of ch.bags) if (it && it.k === 'gear' && it.mdur) it.dur = it.mdur;
  w.recalc(p);
  w.ev({ e: 'loot', to: p.id, txt: 'Your gear is repaired for ' + D.money(cost) + '.', q: -1 });
};

// ---------------- 0.30 gear shops ----------------
// stalls: [shop id, npc id, map, counter x, z, facing (+1 front faces +z), name, title, coat, hat]
D.SHOPS = {
  gun_s: { npc: 'gideon', map: 'zone', kind: 'gun', x: 42.5, z: 92, face: 1, wl: [1, 4, 7, 10], al: [3, 7], n: 'Gideon Hale', t: 'Gunsmith', col: 0x3a3028, hat: 0x2a2018 },
  out_s: { npc: 'molly', sex: 'f', map: 'zone', kind: 'outfit', x: 8, z: 109.5, face: -1, al: [2, 5, 8], n: 'Molly Briggs', t: 'Outfitter', col: 0x6a3a4a, hat: 0x4a2a36 },
  gun_c: { npc: 'ezra', map: 'basin', kind: 'gun', x: -20, z: 175.5, face: -1, wl: [11, 14, 17, 20], al: [13, 18], n: 'Ezra Pike', t: 'Gunsmith', col: 0x2e2e34, hat: 0x1a1a20 },
  out_c: { npc: 'dolores', sex: 'f', map: 'basin', kind: 'outfit', x: 20, z: 175.5, face: -1, al: [12, 15, 18], n: 'Dolores Vega', t: 'Outfitter', col: 0x7a4a2a, hat: 0x3a2a1a },
};
D.SHOP_BY_NPC = {};
// a shop: its keeper behind the counter and the counter itself (0.33: regions add their own shops with D.addShop)
D.addShop = function (id, S0) { D.SHOPS[id] = S0; setupShop(id); };
for (const id in D.SHOPS) setupShop(id);
function setupShop(id) {
  const S0 = D.SHOPS[id]; S0.id = id; D.SHOP_BY_NPC[S0.npc] = S0;
  // the shopkeeper stands behind the counter, facing the street
  W.NPCS.push({ id: S0.npc, n: S0.n, t: S0.t, map: S0.map === 'zone' ? undefined : S0.map, x: S0.x, z: S0.z - S0.face * 1.3, ry: S0.face > 0 ? 0 : Math.PI, col: S0.col, hat: S0.hat, sex: S0.sex, lvl: S0.map === 'zone' ? 12 : 22, gearShop: id,
    hello: S0.kind === 'gun' ? 'Iron for every hand that can hold one. Look all you like, pay before you shoot.' : 'Coats, chaps and good boots. Cloth to iron, all sizes, no credit.' });
  // the counter and awning posts block the way
  const ob = { x0: S0.x - 1.9, x1: S0.x + 1.9, z0: S0.z - 0.55, z1: S0.z + 0.55 };
  if (W.OBSTS[S0.map]) W.OBSTS[S0.map].push(ob); if (S0.map === 'zone' && W.OBST && W.OBST !== W.OBSTS.zone) W.OBST.push(ob);
  if (D.REPAIRERS && !D.REPAIRERS.includes(S0.npc)) D.REPAIRERS.push(S0.npc);
}
const PRICE = 4;    // shops sell at four times what they pay
// the plain stock of a shop: same for everyone, worked out the same way on server and page
const STOCK = {};
D.shopStock = function (id) {
  if (STOCK[id]) return STOCK[id];
  const S0 = D.SHOPS[id], out = []; let n = 0;
  const add = (lvl, slot, cls, opts, tab) => { const r = D.rng((id.length * 7919 + n * 104729 + lvl * 131) >>> 0); const it = D.makeItem(r, lvl, 0, slot, cls, id + ':' + n, Object.assign({ bind: 'none' }, opts)); delete it.bind; out.push({ k: id + ':' + n, it, tab, p: it.v * PRICE }); n++; };
  if (S0.kind === 'gun') {
    for (const cls of D.CLASS_LIST) for (const L of S0.wl) add(L, 'weapon', cls, { base: D.WEAPONS[cls][Math.min(2, S0.wl.indexOf(L) % 3)] }, 'weapon');
    for (const L of S0.al) { add(L, 'offhand', 'warden', { shield: true }, 'offhand'); for (const b of D.BASES.held.slice(0, 2)) add(L, 'offhand', null, { shield: false, base: b }, 'offhand'); }
  } else {
    for (const at of Object.keys(D.ARMOR_TYPES)) for (const L of S0.al) for (const slot of D.TYPED) add(L, slot, null, { at, base: D.BASES[slot][at][0] }, at);
    for (const L of S0.al) add(L, 'back', null, { base: D.BASES.back[S0.al.indexOf(L) % D.BASES.back.length] }, 'back');
  }
  for (const e of out) { e.it.sfx = null; e.it.st = Object.assign({}, e.it.st); }
  return (STOCK[id] = out);
};
// three limited Uncommon pieces that change every 15 minutes (one of each in stock, first come first served)
D.SHOP_EPOCH = 900;
D.shopFeatured = function (id, ep) {
  const S0 = D.SHOPS[id], r = D.rng((ep * 2654435761 + id.length * 97 + id.charCodeAt(0)) >>> 0), out = [];
  const lv = S0.kind === 'gun' ? S0.wl : S0.al, top = lv[lv.length - 1], lo = lv[0];
  for (let i = 0; i < 3; i++) {
    const L = Math.min(D.MAXLVL, lo + Math.floor(r() * (top - lo + 2)));
    const cls = D.CLASS_LIST[Math.floor(r() * D.CLASS_LIST.length)];
    const slot = S0.kind === 'gun' ? (r() < 0.8 ? 'weapon' : 'offhand') : D.TYPED.concat(['back'])[Math.floor(r() * 9)];
    const it = D.makeItem(r, L, 1, slot, cls, id + ':f' + ep + ':' + i, { bind: 'boe' });
    out.push({ k: id + ':f' + i, it, p: Math.round(it.v * PRICE * 1.25), feat: 1 });
  }
  return out;
};
function shopNear(w, p) { for (const e of w.npcsAt(p)) if (e.kind === 'npc' && e.npc && e.npc.gearShop && w.same(e, p) && d2(e, p) < 12 * 12) return D.SHOPS[e.npc.gearShop]; return null; }
World.shopNear = shopNear;
const epoch = (w) => Math.floor(w.t / D.SHOP_EPOCH);
function featState(w, id) {
  w.shopFeat = w.shopFeat || {}; const ep = epoch(w);
  let f = w.shopFeat[id]; if (!f || f.ep !== ep) f = w.shopFeat[id] = { ep, left: [1, 1, 1] };
  return f;
}
const fresh = (it, w) => { const c = JSON.parse(JSON.stringify(it)); c.uid = 'i' + Math.floor(w.rand() * 1e9).toString(36); return c; };
CMD.shopBuy = function (w, p, m) {
  const S0 = shopNear(w, p); if (!S0 || p.dead || typeof m.k !== 'string') return;
  const ch = p.ch; let e = null, fi = -1;
  if (m.k.indexOf(S0.id + ':f') === 0) { const f = featState(w, S0.id), list = D.shopFeatured(S0.id, f.ep); fi = list.findIndex(x => x.k === m.k); if (fi < 0) return; if (!f.left[fi]) return w.msg(p.id, 'That one is sold out. New stock comes in a while.', 'err'); e = list[fi]; }
  else e = D.shopStock(S0.id).find(x => x.k === m.k);
  if (!e) return;
  if (ch.money < e.p) return w.msg(p.id, 'You can\'t afford that.', 'err');
  if (ch.bags.length >= w.cap(p)) return w.msg(p.id, 'Your bags are full.', 'err');
  const it = fresh(e.it, w); if (!w.give(p, it, true)) return;
  ch.money -= e.p; if (fi >= 0) featState(w, S0.id).left[fi] = 0;
  w.ev({ e: 'loot', to: p.id, txt: 'You buy ' + it.n + ' for ' + D.money(e.p) + '.', q: it.q });
};
// selling at a gear shop goes on a buyback list (the last 6 things you sold here)
CMD.shopSell = function (w, p, m) {
  const S0 = shopNear(w, p); if (!S0 || !Number.isInteger(m.i) || m.i < 0 || m.i >= p.ch.bags.length) return;
  const ch = p.ch, it = ch.bags[m.i], v = (it.v || 1) * (it.c || 1);
  ch.bags.splice(m.i, 1); ch.money += v;
  ch.buyback = (ch.buyback || []).concat([{ it, p: v }]).slice(-6);
  w.ev({ e: 'loot', to: p.id, txt: 'Sold ' + it.n + ' for ' + D.money(v) + '.', q: -1 });
};
CMD.shopBuyback = function (w, p, m) {
  const S0 = shopNear(w, p), ch = p.ch; if (!S0 || !Number.isInteger(m.j) || !ch.buyback || !ch.buyback[m.j]) return;
  const b = ch.buyback[m.j]; if (ch.money < b.p) return w.msg(p.id, 'You can\'t afford that.', 'err');
  if (!w.give(p, b.it, true)) return; ch.money -= b.p; ch.buyback.splice(m.j, 1);
  w.ev({ e: 'loot', to: p.id, txt: 'You buy back ' + b.it.n + '.', q: -1 });
};
// bags clicks send 'sell' while a shop window is open: route those to the gear shop when one is near
const baseSell = CMD.sell;
CMD.sell = function (w, p, m) { if (shopNear(w, p)) return CMD.shopSell(w, p, m); if (baseSell) return baseSell(w, p, m); };
const baseJunk = CMD.sellJunk;
CMD.sellJunk = function (w, p, m) {
  if (!shopNear(w, p)) return baseJunk && baseJunk(w, p, m);
  let v = 0; const sold = [];
  p.ch.bags = p.ch.bags.filter(it => { if (D.isJunk(it, p.ch)) { v += (it.v || 1) * (it.c || 1); if (it.k === 'gear') sold.push({ it, p: (it.v || 1) }); return false; } return true; });
  if (sold.length) p.ch.buyback = (p.ch.buyback || []).concat(sold).slice(-6);
  if (v) { p.ch.money += v; w.ev({ e: 'loot', to: p.id, txt: 'Sold junk for ' + D.money(v) + '.', q: -1 }); }
};
World.meHooks.push(function (w, p, me) {
  const S0 = shopNear(w, p);
  if (S0) { const f = featState(w, S0.id); me.shop = { id: S0.id, ep: f.ep, left: f.left }; me.bb = (p.ch.buyback || []).map(b => ({ it: b.it, p: b.p })); }
});

World.meHooks.push(function (w, p, me) { me.fix = repairerNear(w, p) ? 1 : 0; me.fixCost = me.fix ? D.repairAllCost(p.ch) : 0; me.ilvl = D.avgItemLevel(p.ch.eq); });

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
