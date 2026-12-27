// TOMBSTONE: AMERICANA - 0.64: WoW's enchanting, gems and transmog, in the setting's own words.
// - Charmwork (WoW's Enchanting): unmake magic gear into Grave Dust, Spirit Essence, Witch-Bone Shards and Black Noon Crystals,
//   and make Charms from them. A Charm is an item, so anyone can lay it on their gear, and it can be traded or sold.
//   One Charm to a piece; a new one replaces the old.
// - Lapidary (WoW's Jewelcrafting): raw stones turn up in ore veins (Turquoise, Garnet, Moonstone, Jet, Fire Opal and the rare
//   Bloodstone); a lapidary cuts them into gems. Finer gear comes with sockets (more often the better the piece), and any gem
//   fits any socket. A gem in a socket stays there until another takes its place.
// - The Wardrobe (WoW's transmog): every piece you have worn is remembered by its look. A Clothier in any capital can dress a
//   piece you wear in a look you have collected, for a small fee; the piece keeps its own stats.
// Teachers of both crafts and a Clothier stand in every capital.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };
const isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
World.commands = World.commands || {};
const CMD = World.commands;

// ---------------- the crafts ----------------
D.PROFS.charmwork = { n: 'Charmwork', trainer: 'charmer', d: 'Unmake magic gear into dust, essence and shards, and work them into Charms that strengthen a piece of gear.' };
D.PROFS.lapidary = { n: 'Lapidary', trainer: 'lapidary', d: 'Cut the raw stones found in ore veins into gems for socketed gear.' };
Object.assign(D.MATS, {
  gravedust: { n: 'Grave Dust', v: 8, icon: '✧', col: '#b8b0a0', unmade: 1 },
  spiritess: { n: 'Spirit Essence', v: 30, icon: '✦', col: '#7ad0ff', unmade: 1 },
  witchbone: { n: 'Witch-Bone Shard', v: 90, icon: '✶', col: '#c890ff', unmade: 1 },
  nooncrystal: { n: 'Black Noon Crystal', v: 400, icon: '✷', col: '#ff9a40', unmade: 1 },
  r_turq: { n: 'Raw Turquoise', v: 12, icon: '●', col: '#40c8b8', stone: 1 },
  r_garnet: { n: 'Raw Garnet', v: 14, icon: '●', col: '#c03030', stone: 1 },
  r_moon: { n: 'Raw Moonstone', v: 14, icon: '●', col: '#d8e0f0', stone: 1 },
  r_jet: { n: 'Raw Jet', v: 20, icon: '●', col: '#2a2a30', stone: 1 },
  r_opal: { n: 'Raw Fire Opal', v: 24, icon: '●', col: '#ff8030', stone: 1 },
  r_blood: { n: 'Raw Bloodstone', v: 90, icon: '●', col: '#3a6030', stone: 1 },
});
// charms: the slot type they go on and what they add
D.CHARMS = {
  ch_chest: { n: 'Charm of Hardiness', slot: 'chest', st: { grit: 5 } },
  ch_back: { n: 'Charm of the Thick Hide', slot: 'back', st: { armor: 25 } },
  ch_feet: { n: 'Charm of the Long Trail', slot: 'feet', st: { grit: 3 } },
  ch_wgun: { n: 'Charm of the Gun', slot: 'weapon', st: { might: 4 } },
  ch_wlamp: { n: 'Charm of the Lamp', slot: 'weapon', st: { spirit: 4 } },
  ch_wrgun: { n: 'Charm of the Steady Wrist', slot: 'wrist', st: { might: 3 } },
  ch_wrlamp: { n: 'Charm of the Quiet Wrist', slot: 'wrist', st: { spirit: 3 } },
  ch_ward: { n: 'Charm of Warding', slot: 'offhand', st: { armor: 30 } },
  ch_hands: { n: 'Charm of Quick Hands', slot: 'hands', st: { haste: 2 } },
  ch_legs: { n: 'Charm of the Iron Knee', slot: 'legs', st: { grit: 4 } },
  ch_wcrit: { n: 'Charm of the Sure Shot', slot: 'weapon', st: { crit: 2 } },
  ch_head: { n: 'Charm of the Clear Eye', slot: 'head', st: { crit: 2 } },
};
// gems: any gem fits any socket
D.GEMS = {
  g_turq: { n: 'Solid Turquoise', st: { grit: 4 }, col: '#40c8b8' },
  g_garnet: { n: 'Bold Garnet', st: { might: 3 }, col: '#c03030' },
  g_moon: { n: 'Brilliant Moonstone', st: { spirit: 3 }, col: '#d8e0f0' },
  g_jet: { n: 'Smooth Jet', st: { crit: 1 }, col: '#4a4a58' },
  g_opal: { n: 'Quick Fire Opal', st: { haste: 1 }, col: '#ff8030' },
  g_bgun: { n: 'Bloodstone of the Gun', st: { might: 3, grit: 3 }, col: '#4a8040' },
  g_blamp: { n: 'Bloodstone of the Lamp', st: { spirit: 3, grit: 3 }, col: '#4a8040' },
};
const charmRec = (id, s, m) => ({ p: 'charmwork', s, n: D.CHARMS[id].n, m, out: { charm: id } });
const gemRec = (id, s, m) => ({ p: 'lapidary', s, n: D.GEMS[id].n, m, out: { gem: id } });
Object.assign(D.RECIPES, {
  cw_chest: charmRec('ch_chest', 1, { gravedust: 2 }),
  cw_back: charmRec('ch_back', 15, { gravedust: 3 }),
  cw_feet: charmRec('ch_feet', 25, { gravedust: 4 }),
  cw_wgun: charmRec('ch_wgun', 35, { gravedust: 4, spiritess: 1 }),
  cw_wlamp: charmRec('ch_wlamp', 35, { gravedust: 4, spiritess: 1 }),
  cw_wrgun: charmRec('ch_wrgun', 45, { spiritess: 2 }),
  cw_wrlamp: charmRec('ch_wrlamp', 45, { spiritess: 2 }),
  cw_ward: charmRec('ch_ward', 50, { gravedust: 6, spiritess: 1 }),
  cw_hands: charmRec('ch_hands', 60, { spiritess: 3 }),
  cw_legs: charmRec('ch_legs', 70, { spiritess: 2, witchbone: 1 }),
  cw_wcrit: charmRec('ch_wcrit', 85, { witchbone: 2, spiritess: 2 }),
  cw_head: charmRec('ch_head', 95, { nooncrystal: 1, witchbone: 1 }),
  lp_turq: gemRec('g_turq', 1, { r_turq: 1 }),
  lp_garnet: gemRec('g_garnet', 15, { r_garnet: 1 }),
  lp_moon: gemRec('g_moon', 15, { r_moon: 1 }),
  lp_jet: gemRec('g_jet', 40, { r_jet: 1 }),
  lp_opal: gemRec('g_opal', 60, { r_opal: 1 }),
  lp_bgun: gemRec('g_bgun', 85, { r_blood: 1, r_garnet: 1 }),
  lp_blamp: gemRec('g_blamp', 85, { r_blood: 1, r_moon: 1 }),
});
D.charmItem = (id, c) => ({ k: 'charm', id, n: D.CHARMS[id].n, c: c || 1, v: 40 });
D.gemItem = (id, c) => ({ k: 'gem', id, n: D.GEMS[id].n, c: c || 1, v: 60 });
D.statText = (st) => Object.keys(st || {}).map(k => '+' + st[k] + ' ' + (k === 'crit' ? 'Crit %' : k === 'haste' ? 'Haste %' : k[0].toUpperCase() + k.slice(1))).join(', ');

// ---------------- teachers and Clothiers in every capital ----------------
const CHARMERS = ['Dr. Lucius Fell', 'Widow Agatha Thorne', 'Silas Mercer', 'Madame Celestine Roux', 'Tobias Grier', 'Miss Harriet Vance', 'Ambrose Kell', 'Mrs. Nora Quimby'];
const LAPIDARIES = ['Jakob Feld', 'Rosa Delgado', 'Ezra Penhallow', 'Isaac Lowe', 'Gustav Brandt', 'Mrs. Opal Whitaker', 'Samuel Ostrander', 'Miss Lavinia Cole'];
const CLOTHIERS = ['Mrs. Adelaide Finch', 'Henri Lacroix', 'Mrs. Bertha Klein', 'Percival Shaw', 'Miss Josephine Abernathy', 'Samuel Freeman', 'Mrs. Eugenia Platt', 'Octavius Bell'];
D.CAPITAL_MAPS = Object.keys(D.GEO || {}).filter(k => D.GEO[k].capital && W.STARTS[k]);
D.CLOTHIERS = {};
D.ACTS = D.ACTS || {};
D.NPC_SVC = D.NPC_SVC || {};
D.CAPITAL_MAPS.forEach((m, i) => {
  const s = W.STARTS[m];
  const put = (id, n, t, dx, dz, col, hello, extra) => {
    let x = s.x + dx, z = s.z + dz;
    if (W.freeSpot) { const f = W.freeSpot(m, x, z, 0.8); x = f[0]; z = f[1]; }
    W.NPCS.push(Object.assign({ id, n, t, map: m, x, z, ry: Math.atan2(s.x - x, s.z - z), col, hat: 0x2a2018, hello, sex: /^(Mrs\.|Miss |Madame |Widow |Rosa )/.test(n) ? 'f' : undefined }, extra || {}));
  };
  put('charm_' + m, CHARMERS[i % CHARMERS.length], 'Charmwork Trainer', -5, 3, 0x3a2e4a, 'Every gun that killed and every coat that turned a bullet keeps a little of it. I can teach you to draw it out and put it back where it does some good.', { hex: true });
  D.ACTS['charm_' + m] = 'charmer';
  put('lapi_' + m, LAPIDARIES[i % LAPIDARIES.length], 'Lapidary Trainer', -7, -2, 0x4a4038, 'Turquoise, garnet, a bit of jet. The miners throw them on the tailings pile. I cut them, and you wear them.');
  D.ACTS['lapi_' + m] = 'lapidary';
  put('ward_' + m, CLOTHIERS[i % CLOTHIERS.length], 'Clothier', 6, -3, 0x6a3a4a, 'A coat\'s a coat, but how it looks is another matter. Anything you\'ve worn, I can make this look like it.');
  D.CLOTHIERS['ward_' + m] = 1; D.NPC_SVC['ward_' + m] = (D.NPC_SVC['ward_' + m] || []).concat(['ward']);
});
D.isClothier = (ty) => own(D.CLOTHIERS, ty);
const npcNear = (w, p, test, r) => { for (const e of w.npcsAt(p)) if (e.kind === 'npc' && test(e.ty) && w.same(e, p) && d2(e, p) < (r || 12) * (r || 12)) return e; return null; };

// ---------------- sockets on finer gear ----------------
D.SOCKET_SLOTS = ['head', 'chest', 'legs', 'shoulders', 'weapon', 'neck', 'hands', 'feet', 'waist'];
const baseMake = D.makeItem;
D.makeItem = function (rand, lvl, q, slot, cls, uid, opts) {
  const it = baseMake.apply(this, arguments);
  if (it && it.q >= 2 && D.SOCKET_SLOTS.includes(it.s) && !(opts && opts.noSock)) {
    const r = rand(), chance = it.q >= 4 ? 1 : it.q === 3 ? 0.5 : 0.22;
    if (r < chance) it.sk = 1 + (it.q >= 4 && rand() < 0.35 ? 1 : 0);
  }
  return it;
};
// charms and gems count with the rest of the gear
const baseSet = D.setBonus;
D.setBonus = function (eq, st, cls) {
  if (baseSet) baseSet(eq, st, cls);
  for (const s of D.SLOTS) {
    const it = eq[s]; if (!it || (D.broken && D.broken(it))) continue;
    if (it.ench && it.ench.st) for (const k in it.ench.st) st[k] = (st[k] || 0) + it.ench.st[k];
    if (it.gems) for (const g of it.gems) if (g && g.st) for (const k in g.st) st[k] = (st[k] || 0) + g.st[k];
  }
};

// ---------------- crafting charms and gems ----------------
function skillUp(w, p, R) {
  const ch = p.ch, cur = ch.prof[R.p] || 0, cap = D.profCap ? D.profCap(ch, R.p) : 100;
  if (cur >= cap) return;
  if (w.rand() < D.skillChance(cur, R.s)) { ch.prof[R.p] = cur + 1; w.ev({ e: 'skill', to: p.id, p: R.p, v: cur + 1 }); }
}
World.workHooks = World.workHooks || {};
const baseCraft = World.workHooks.craft;
World.workHooks.craft = function (w, p, wk) {
  const R = D.RECIPES[wk.r];
  if (!R || !(R.out.charm || R.out.gem)) return baseCraft(w, p, wk);
  const ch = p.ch;
  if ((ch.prof[R.p] || 0) < R.s) { p.craftQ = null; return; }
  for (const k in R.m) if (D.countIn(ch.bags, k) < R.m[k]) { p.craftQ = null; return w.msg(p.id, 'You are missing materials.', 'err'); }
  const it = R.out.charm ? D.charmItem(R.out.charm) : D.gemItem(R.out.gem);
  const stack = ch.bags.find(b => b.k === it.k && b.id === it.id && b.c < 20);
  if (!stack && ch.bags.length >= w.cap(p)) { p.craftQ = null; return w.msg(p.id, 'Your bags are full.', 'err'); }
  for (const k in R.m) D.takeFrom(ch.bags, k, R.m[k]);
  w.give(p, it);
  skillUp(w, p, R);
  World.fire && World.fire(w, p, 'craft', R.p);
  const q = p.craftQ && p.craftQ.r === wk.r ? p.craftQ : null;
  if (q && q.left > 0 && !p.dead && R.s <= (ch.prof[R.p] || 0) && Object.keys(R.m).every(k => D.countIn(ch.bags, k) >= R.m[k])) {
    q.left--; p.cast = { ab: 'Crafting', t: 0, dur: 2, work: { k: 'craft', r: wk.r } }; w.ev({ e: 'cast', s: p.id, ab: 'Crafting', map: p.map, inst: p.inst, x: p.x, z: p.z });
  } else if (q) p.craftQ = null;
};

// ---------------- unmaking gear ----------------
D.unmakeYield = function (it, rr) {
  const out = {}, add = (k, n) => { if (n > 0) out[k] = (out[k] || 0) + n; };
  const hi = (it.il || it.l || 1) >= 12 ? 1 : 0;
  if (it.q === 1) { add('gravedust', 1 + Math.floor(rr() * 2) + hi); if (rr() < 0.2) add('spiritess', 1); }
  else if (it.q === 2) { add('spiritess', 1 + (rr() < 0.4 ? 1 : 0)); add('gravedust', 1 + hi); }
  else if (it.q === 3) { add('witchbone', 1); if (rr() < 0.3 + hi * 0.2) add('witchbone', 1); }
  else if (it.q >= 4) add('nooncrystal', 1);
  return out;
};
D.canUnmake = (it) => !!(it && it.k === 'gear' && it.q >= 1 && it.q <= 4 && !it.starter && !it.quest);
CMD.unmake = function (w, p, m) {
  const ch = p.ch; if (!ch || p.dead) return;
  if (!own(ch.prof || {}, 'charmwork')) return w.msg(p.id, 'You need Charmwork to unmake gear.', 'err');
  if (!isInt(m.i, 0, ch.bags.length - 1) || !D.canUnmake(ch.bags[m.i])) return w.msg(p.id, 'Only magic gear (green or better) can be unmade.', 'err');
  if (p.cast) return w.msg(p.id, 'You are busy.', 'err');
  const it = ch.bags[m.i];
  p.cast = { ab: 'Unmaking', t: 0, dur: 1.5, work: { k: 'unmake', uid: it.uid } }; w.ev({ e: 'cast', s: p.id, ab: 'Unmaking', map: p.map, inst: p.inst, x: p.x, z: p.z });
};
World.workHooks.unmake = function (w, p, wk) {
  const ch = p.ch, i = ch.bags.findIndex(b => b.k === 'gear' && b.uid === wk.uid);
  if (i < 0 || !D.canUnmake(ch.bags[i])) return;
  const it = ch.bags[i]; ch.bags.splice(i, 1);
  const got = D.unmakeYield(it, w.rand);
  const parts = [];
  for (const k in got) { w.give(p, { k: 'mat', id: k, n: D.MATS[k].n, c: got[k], v: D.MATS[k].v }, true); parts.push(got[k] + ' ' + D.MATS[k].n); }
  w.ev({ e: 'loot', to: p.id, txt: 'You unmake ' + it.n + ': ' + parts.join(', ') + '.', q: 0 });
  skillUp(w, p, { p: 'charmwork', s: Math.max(1, Math.min(100, (it.il || it.l || 1) * 5 - 10)) });
  World.fire && World.fire(w, p, 'unmake', it.q);
};

// ---------------- laying a charm, setting a gem ----------------
const equipped = (ch, s) => own(ch.eq || {}, s) ? ch.eq[s] : null;
CMD.charm = function (w, p, m) {
  const ch = p.ch; if (!ch || p.dead) return;
  if (!isInt(m.b, 0, ch.bags.length - 1)) return;
  const c = ch.bags[m.b]; if (!c || c.k !== 'charm' || !own(D.CHARMS, c.id)) return;
  const Cd = D.CHARMS[c.id], slot = typeof m.s === 'string' ? m.s : Cd.slot, it = equipped(ch, slot);
  if (!it || D.typeOfSlot(slot) !== Cd.slot) return w.msg(p.id, 'Equip a piece for your ' + D.SLOT_NAMES[Cd.slot].toLowerCase() + ' first.', 'err');
  const old = it.ench && it.ench.n;
  it.ench = { id: c.id, n: Cd.n, st: Object.assign({}, Cd.st) }; it.bound = 1;
  if (--c.c <= 0) ch.bags.splice(m.b, 1);
  w.recalc(p);
  w.msg(p.id, Cd.n + ' is laid on your ' + it.n + (old ? ', in place of ' + old : '') + '.', 'sys');
  w.ev({ e: 'charmed', to: p.id, n: Cd.n, it: it.n });
};
CMD.socket = function (w, p, m) {
  const ch = p.ch; if (!ch || p.dead) return;
  if (!isInt(m.b, 0, ch.bags.length - 1) || typeof m.s !== 'string') return;
  const g = ch.bags[m.b]; if (!g || g.k !== 'gem' || !own(D.GEMS, g.id)) return;
  const it = equipped(ch, m.s); if (!it || !it.sk) return w.msg(p.id, 'That piece has no socket.', 'err');
  const i = isInt(m.i, 0, it.sk - 1) ? m.i : Math.max(0, (it.gems || []).findIndex((x, j) => !x && j < it.sk));
  it.gems = it.gems || []; while (it.gems.length < it.sk) it.gems.push(null);
  const G = D.GEMS[g.id], old = it.gems[i];
  it.gems[i] = { id: g.id, n: G.n, st: Object.assign({}, G.st) }; it.bound = 1;
  if (--g.c <= 0) ch.bags.splice(m.b, 1);
  w.recalc(p);
  w.msg(p.id, G.n + ' is set in your ' + it.n + (old ? ', and the ' + old.n + ' crumbles' : '') + '.', 'sys');
  w.ev({ e: 'socketed', to: p.id, n: G.n, it: it.n });
};

// raw stones turn up in ore veins
const STONES = [['r_turq', 1, 0.3], ['r_garnet', 1, 0.22], ['r_moon', 1, 0.22], ['r_jet', 6, 0.12], ['r_opal', 10, 0.1], ['r_blood', 14, 0.04]];
D.STONE_CH = 0.16;
World.gatherHooks = World.gatherHooks || [];
World.gatherHooks.push(function (w, p, node, N) {
  if (!N || N.prof !== 'prospecting' || w.rand() >= D.STONE_CH) return;
  const lv = p.ch.lvl || 1, pool = STONES.filter(s => s[1] <= lv); let tot = 0; for (const s of pool) tot += s[2];
  let r = w.rand() * tot, pick = pool[0];
  for (const s of pool) { r -= s[2]; if (r <= 0) { pick = s; break; } }
  const M = D.MATS[pick[0]];
  w.give(p, { k: 'mat', id: pick[0], n: M.n, c: 1, v: M.v });
});
// and in the pockets of elites and bosses
World.lootHooks = World.lootHooks || [];
World.lootHooks.push(function (w, m, L, rr) {
  if (!(m.def && (m.def.elite || m.def.boss)) || rr() >= (m.def.boss ? 0.35 : 0.06)) return;
  const pool = STONES.filter(s => s[1] <= (m.lvl || 1)), s = pool[Math.floor(rr() * pool.length)], M = D.MATS[s[0]];
  L.add({ k: 'mat', id: s[0], n: M.n, c: 1, v: M.v });
});

// ---------------- the Wardrobe ----------------
D.WARD_MAX = 40;
D.WARD_SLOTS = ['head', 'shoulders', 'chest', 'wrist', 'hands', 'waist', 'legs', 'feet', 'back', 'neck', 'weapon', 'offhand'];
const baseVis = D.visualOf;
D.visualOfOwn = baseVis;
D.visualOf = function (it) {
  if (it && it.tm && Array.isArray(it.tm) && typeof it.tm[0] === 'string' && (!it.k || it.k === 'gear')) return it.tm.slice(0, 7);
  return baseVis(it);
};
// what an item looks like, and what could wear that look
D.wardEntry = function (it) {
  const v = baseVis(it); if (!v || !v[0]) return null;
  return { v, n: it.n, at: it.at || '', wc: it.wc || '', oh: it.oh || '' };
};
D.collectLooks = function (ch) {
  if (!ch || !ch.eq) return 0;
  ch.ward = ch.ward || {}; let n = 0;
  for (const s of D.WARD_SLOTS) {
    const it = ch.eq[s]; if (!it) continue;
    const e = D.wardEntry(it); if (!e) continue;
    const list = ch.ward[s] = ch.ward[s] || [], same = (v) => v.slice(0, 5).join('|') + '|' + (v[5] || ''), key = same(e.v);
    if (list.some(x => same(x.v) === key)) continue;
    list.push(e); n++; if (list.length > D.WARD_MAX) list.shift();
  }
  return n;
};
D.lookFits = function (cls, it, e) {
  if (!it || !e) return false;
  if (it.s === 'weapon') return e.wc === (it.wc || '');
  if (it.s === 'offhand') return e.oh === (it.oh || '');
  if (D.TYPED.includes(it.s)) return !e.at || D.canWear(cls, e.at);
  return true;
};
D.tmogCost = (it) => Math.max(10, Math.round((it.il || it.l || 1) * 6));
const baseRecalc = World.prototype.recalc;
World.prototype.recalc = function (e) {
  const r = baseRecalc.apply(this, arguments);
  if (e && e.ch && e.kind === 'player' && !e.bot) {
    let sig = ''; for (const s of D.WARD_SLOTS) { const it = e.ch.eq[s]; sig += (it ? it.uid || it.n : '') + ','; }
    if (e._wsig !== sig) { e._wsig = sig; D.collectLooks(e.ch); }
  }
  return r;
};
CMD.wardrobe = function (w, p) {
  if (!p.ch) return; D.collectLooks(p.ch);
  w.ev({ e: 'ward', to: p.id, w: p.ch.ward });
};
CMD.tmog = function (w, p, m) {
  const ch = p.ch; if (!ch || p.dead) return;
  if (!npcNear(w, p, D.isClothier)) return w.msg(p.id, 'Find a Clothier in any capital.', 'err');
  const s = typeof m.s === 'string' && D.WARD_SLOTS.includes(m.s) ? m.s : null; if (!s) return;
  const it = ch.eq[s]; if (!it) return w.msg(p.id, 'Wear something there first.', 'err');
  const cost = D.tmogCost(it);
  if (m.k === -1) { if (!it.tm) return; delete it.tm; w.msg(p.id, 'Your ' + it.n + ' looks like itself again.', 'sys'); w.ev({ e: 'tmog', to: p.id, s }); return; }
  const list = (ch.ward && ch.ward[s]) || []; if (!isInt(m.k, 0, list.length - 1)) return;
  const e = list[m.k]; if (!D.lookFits(ch.cls, it, e)) return w.msg(p.id, 'That look won\'t do for this piece.', 'err');
  if (ch.money < cost) return w.msg(p.id, 'That costs ' + D.money(cost) + '.', 'err');
  ch.money -= cost; it.tm = e.v.slice(); it.tmn = e.n;
  w.msg(p.id, 'Your ' + it.n + ' now looks like ' + e.n + ' (' + D.money(cost) + ').', 'sys');
  w.ev({ e: 'tmog', to: p.id, s });
};
// the server sends what the rider needs for the windows
World.meHooks = World.meHooks || [];
World.meHooks.push(function (w, p, me) { me.cwn = p.ch && p.ch.ward ? Object.keys(p.ch.ward).reduce((n, k) => n + p.ch.ward[k].length, 0) : 0; });

if (typeof module !== 'undefined') module.exports = { D };
})(typeof window !== 'undefined' ? window : globalThis);
