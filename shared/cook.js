// SUNDOWN REACH - cooking, food and eating. Every rider can cook at a fire (town cookfires or one you build), from
// meat off beasts and staples sold by Ma Delacroix's chuckwagon in Saltlick. Sitting down to eat or drink out of combat
// restores health or resource; a finished meal leaves you Well Fed. Authoritative, like the rest of shared/.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };
const isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const FIRE_R = 7, EAT_T = 18, FED_AFTER = 10, FED_T = 900, CAMP_T = 120, CAMP_CD = 60;

// ---------------- data ----------------
D.PROFS.cooking = { n: 'Cooking', gather: true, cook: true, d: 'Cook meat and staples at a fire. Food heals while you sit; meals leave you Well Fed.' };
// ingredients are materials: they stack, bank and sell at the Trading Post like ore and herbs
Object.assign(D.MATS, {
  coymeat: { n: 'Stringy Haunch', v: 3, icon: '🍖', col: '#c87a5a', food: 1 },
  lobomeat: { n: 'Lobo Flank', v: 6, icon: '🍖', col: '#b05a48', food: 1 },
  buzzmeat: { n: 'Buzzard Wing', v: 4, icon: '🍗', col: '#c89070', food: 1 },
  spiderleg: { n: 'Spinner Leg', v: 9, icon: '🦴', col: '#8a7060', food: 1 },
  houndrib: { n: 'Brimstone Rib', v: 14, icon: '🍖', col: '#a03a28', food: 1 },
  crawler: { n: 'Crawler Tail', v: 16, icon: '🦂', col: '#9a8a78', food: 1 },
  beansack: { n: 'Sack of Beans', v: 2, icon: '▣', col: '#b0905a', food: 1, buy: 10 },
  cornmeal: { n: 'Cornmeal', v: 2, icon: '▣', col: '#e0c060', food: 1, buy: 8 },
  spices: { n: 'Trail Spices', v: 4, icon: '✿', col: '#c86a3a', food: 1, buy: 15 },
  coffeebean: { n: 'Coffee Beans', v: 3, icon: '●', col: '#6a4028', food: 1, buy: 12 },
});
// meat off a body: [material, chance] by creature, then by kind and level
D.MEAT = { coyote: 'coymeat', wolf: 'lobomeat', vulture: 'buzzmeat', cbuzzard: 'buzzmeat', spinner: 'spiderleg', mother: 'spiderleg',
  crawler: 'crawler', hellhound: 'houndrib', smokestack: 'houndrib', forgehound: 'houndrib', gatehound: 'houndrib' };
D.meatFor = (m) => D.MEAT[m.ty] || (m.def.kind === 'beast' ? (m.lvl >= 10 ? 'houndrib' : 'coymeat') : m.def.kind === 'spider' ? (m.lvl >= 11 ? 'crawler' : 'spiderleg') : null);
// food and drink. t: food or drink. r: share of max health (or resource) back per second while you sit. fed: Well Fed buff
D.FOODS = {
  hardtack: { n: 'Hardtack', t: 'food', r: 0.04, price: 25, d: 'A cracker you could shingle a roof with.' },
  peaches: { n: 'Canned Peaches', t: 'food', r: 0.055, price: 120, d: 'Sweet, sticky and worth the tin.' },
  sarsaparilla: { n: 'Sarsaparilla', t: 'drink', r: 0.05, price: 25, d: 'Root beer for grown folk.' },
  beans: { n: 'Campfire Beans', t: 'food', r: 0.045, d: 'Beans. The trail runs on them.' },
  jerky: { n: 'Coyote Jerky', t: 'food', r: 0.045, fed: { id: 'fed', mods: { mhp: 0.04 }, d: '+4% max health' }, d: 'Chewy enough to last a cattle drive.' },
  cornbread: { n: 'Skillet Cornbread', t: 'food', r: 0.055, d: 'Crusty on the outside, steaming in the middle.' },
  cowcoffee: { n: 'Cowpoke Coffee', t: 'drink', r: 0.06, d: 'Boiled in the pot with the grounds. Strong enough to float a horseshoe.' },
  drumstick: { n: 'Buzzard Drumsticks', t: 'food', r: 0.05, fed: { id: 'fed', mods: { crit: 0.02 }, d: '+2% critical chance' }, d: 'Nobody asks where they came from.' },
  steak: { n: 'Sage-Rubbed Lobo Steak', t: 'food', r: 0.055, fed: { id: 'fed', mods: { mhp: 0.06 }, d: '+6% max health' }, d: 'Charred over mesquite with desert sage.' },
  stew: { n: 'Prospector\'s Stew', t: 'food', r: 0.055, fed: { id: 'fed', mods: { done: 0.04 }, d: '+4% damage' }, d: 'Whatever was in the bag, simmered till it gave up.' },
  roast: { n: 'Spinner Leg Roast', t: 'food', r: 0.06, fed: { id: 'fed', mods: { taken: -0.04 }, d: '4% less damage taken' }, d: 'Crack the shell, eat the white meat, don\'t think about it.' },
  pie: { n: 'Ghostbloom Pie', t: 'food', r: 0.06, fed: { id: 'fedrun', mods: { speed: 0.06 }, d: '6% faster run speed' }, d: 'Faintly blue. Tastes like a cold morning.' },
  chili: { n: 'Brimstone Chili', t: 'food', r: 0.065, fed: { id: 'fed', mods: { done: 0.06, crit: 0.02 }, d: '+6% damage and +2% critical chance' }, d: 'Made with hound rib and enough pepper to wake the Bishop.' },
  tamales: { n: 'Pork Tamales', t: 'food', r: 0.055, price: 40, fed: { id: 'fed', mods: { mhp: 0.03 }, d: '+3% max health' }, d: 'Red chile pork steamed in corn husks, sold hot from Lupe Arrieta\'s basket.' },
  champurrado: { n: 'Champurrado', t: 'drink', r: 0.055, price: 30, d: 'Thick, hot chocolate and masa, stirred with cinnamon. Lupe swears it cures a cold night.' },
  skewer: { n: 'Crawler Tail Skewers', t: 'food', r: 0.065, fed: { id: 'fed', mods: { mhp: 0.08, taken: -0.03 }, d: '+8% max health and 3% less damage taken' }, d: 'Basin folk swear by them.' },
};
D.AURA_SPEED.fedrun = 0.06;
// recipes: s skill needed, m materials, out food id, c how many
D.COOK_RECIPES = {
  c_beans: { n: 'Campfire Beans', s: 1, m: { beansack: 1 }, out: 'beans', c: 2 },
  c_jerky: { n: 'Coyote Jerky', s: 1, m: { coymeat: 1 }, out: 'jerky', c: 2 },
  c_cornbread: { n: 'Skillet Cornbread', s: 10, m: { cornmeal: 2 }, out: 'cornbread', c: 3 },
  c_coffee: { n: 'Cowpoke Coffee', s: 15, m: { coffeebean: 1 }, out: 'cowcoffee', c: 3 },
  c_drum: { n: 'Buzzard Drumsticks', s: 20, m: { buzzmeat: 1, spices: 1 }, out: 'drumstick', c: 2 },
  c_steak: { n: 'Sage-Rubbed Lobo Steak', s: 30, m: { lobomeat: 1, sage: 1 }, out: 'steak', c: 2 },
  c_stew: { n: 'Prospector\'s Stew', s: 45, m: { coymeat: 1, beansack: 1, sage: 1 }, out: 'stew', c: 2 },
  c_roast: { n: 'Spinner Leg Roast', s: 55, m: { spiderleg: 2, spices: 1 }, out: 'roast', c: 2 },
  c_pie: { n: 'Ghostbloom Pie', s: 70, m: { ghost: 1, cornmeal: 2 }, out: 'pie', c: 2 },
  c_chili: { n: 'Brimstone Chili', s: 80, m: { houndrib: 1, beansack: 1, spices: 1 }, out: 'chili', c: 2 },
  c_skewer: { n: 'Crawler Tail Skewers', s: 90, m: { crawler: 2, sage: 1 }, out: 'skewer', c: 2 },
};
for (const id in D.FOODS) {
  const F = D.FOODS[id];
  D.CONSUMABLES[id] = { n: F.n, price: F.price || 0, icon: F.t === 'drink' ? '☕' : '🍲', craft: true, food: 1 };
  D.ABILITIES[id] = { name: F.n, icon: D.CONSUMABLES[id].icon, lvl: 1, cost: 0, cd: 1, cast: 0, range: 0, tgt: 'none', item: id, offgcd: true, shared: 'food', food: true,
    fx: [{ t: 'eat', f: id }], desc: (F.t === 'drink' ? 'Drink' : 'Eat') + ': sit and restore ' + Math.round(F.r * EAT_T * 100) + '% of your ' + (F.t === 'drink' ? 'resource' : 'health') + ' over ' + EAT_T + ' sec.' +
      (F.fed ? ' If you ' + (F.t === 'drink' ? 'drink' : 'eat') + ' for ' + FED_AFTER + ' sec you become Well Fed: ' + F.fed.d + ' for 15 min.' : '') + ' Out of combat only; moving stops it.' };
}
// Ma Delacroix and her chuckwagon; town cookfires
W.NPCS.push({ id: 'ma', sex: 'f', n: 'Ma Delacroix', t: 'Chuckwagon Cook', x: -44, z: 104, ry: Math.PI / 2, col: 0x7a4a3a, hat: 0x5a4030,
  hello: 'Sit, eat, then go get yourself shot at. Bring me meat off anything with legs and I\'ll show you what to do with it. Beans and cornmeal I sell cheap.' });
W.FIRES = [{ x: -48, z: 100, map: 'zone', wagon: 1 }, { x: 14, z: -158, map: 'zone' }, { x: 222, z: -8, map: 'zone' }, { x: -108, z: 106, map: 'zone' }, { x: 26, z: 168, map: 'basin' }];
D.MA_STOCK = ['beansack', 'cornmeal', 'spices', 'coffeebean', 'hardtack', 'sarsaparilla', 'peaches'];

// new deeds
if (D.ACH && D.ACH_BY) {
  const add = (id, cat, n, d, pts, need, how) => { if (D.ACH_BY[id]) return; const A = { id, cat, n, d, pts, need, how }; D.ACH.push(A); D.ACH_BY[id] = A; D.ACH_TOTAL += pts; };
  add('cook1', 6, 'Supper\'s On', 'Cook something at a fire.', 5, 1, 'cook:*');
  add('cook50', 6, 'Chuckwagon Regular', 'Cook 50 meals.', 15, 50, 'cook:*');
  add('cook_chili', 6, 'Three-Alarm', 'Cook Brimstone Chili.', 10, 1, 'cook:c_chili');
  add('fed10', 0, 'Square Meal', 'Become Well Fed 10 times.', 10, 10, 'fed:*');
  add('loot100', 0, 'Picked Clean', 'Loot 100 bodies down to the last cent.', 10, 100, 'body:*');
}

// ---------------- meat on bodies ----------------
World.lootHooks = World.lootHooks || [];
World.lootHooks.push(function (w, m, L, rr) {
  const id = D.meatFor(m); if (!id || m.def.critter || m.def.clockwork || m.def.noloot) return;   // no meat on critters or clockwork (0.57)
  if (!(m.def.elite || m.def.boss || rr() < 0.6)) return;
  const M = D.MATS[id]; L.add({ k: 'mat', id, n: M.n, c: 1 + (rr() < 0.25 ? 1 : 0) + (m.def.boss ? 2 : 0), v: M.v });
});

// ---------------- rules ----------------
const ensure = (ch) => { if (!ch.prof) ch.prof = { prospecting: 1, foraging: 1, skinning: 1 }; if (!('cooking' in ch.prof)) ch.prof.cooking = 1; return ch; };
const countMat = (ch, id) => D.countIn(ch.bags, id);   // 0.58: stand-ins count (any fish for a fish dish, regional meat for the old recipes)
function takeMat(ch, id, n) { D.takeFrom(ch.bags, id, n); }
function skillUp(w, p, req) {
  const ch = p.ch, cur = ch.prof.cooking || 0, cap = D.profCap ? D.profCap(ch, 'cooking') : D.skillCap(ch.lvl); if (cur >= cap) return;   // 0.58: on to 200 like the other gathering trades
  if (w.rand() < D.skillChance(cur, req)) { ch.prof.cooking = cur + 1; w.ev({ e: 'skill', to: p.id, p: 'cooking', v: cur + 1 }); }
}
function fireNear(w, p) { for (const f of w.fires || []) if (w.ents.has(f.id) && w.same(f, p) && d2(f, p) <= FIRE_R * FIRE_R) return f; return null; }
World.prototype.fireNear = function (p) { return fireNear(this, p); };
function giveFood(w, p, id, c) { return w.give(p, { k: 'con', id, n: D.FOODS[id].n, c, v: Math.max(1, Math.round((D.FOODS[id].price || 30) / 5)) }); }
function busy(w, p) { return p.dead || p.cast || w.stunned(p); }
function startCook(w, p, r, n) {
  p.cast = { ab: 'Cooking', t: 0, dur: 2.5, work: { k: 'cook', r, n } };
  w.ev({ e: 'cast', s: p.id, ab: 'Cooking', map: p.map, inst: p.inst, x: p.x, z: p.z });
}
World.workHooks = World.workHooks || {};
World.workHooks.cook = function (w, p, wk) {
  const R = D.COOK_RECIPES[wk.r], ch = ensure(p.ch); if (!R) return;
  if (!fireNear(w, p)) return w.msg(p.id, 'You need to be next to a fire.', 'err');
  for (const k in R.m) if (countMat(ch, k) < R.m[k]) return w.msg(p.id, 'You are missing ingredients.', 'err');
  const stack = ch.bags.find(b => b.k === 'con' && b.id === R.out && b.c + R.c <= 20);
  if (!stack && ch.bags.length >= w.cap(p)) return w.msg(p.id, 'Your bags are full.', 'err');
  for (const k in R.m) takeMat(ch, k, R.m[k]);
  giveFood(w, p, R.out, R.c);
  skillUp(w, p, R.s);
  if (World.fire) World.fire(w, p, 'cook', wk.r);
  // cook all: keep going while there is enough
  if (wk.n > 1 && Object.keys(R.m).every(k => countMat(ch, k) >= R.m[k])) startCook(w, p, wk.r, wk.n - 1);
};
World.workHooks.campfire = function (w, p) {
  if (p.dead || p.inst || W.ROOMS[p.map]) return;
  for (const f of w.fires) if (f.owner === p.id && w.ents.has(f.id)) w.remove(f);
  w.fires = w.fires.filter(f => w.ents.has(f.id));
  const a = p.ry || 0, x = p.x + Math.sin(a) * 1.8, z = p.z + Math.cos(a) * 1.8;
  const f = w.add({ kind: 'obj', ty: 'fire', name: p.name + '\'s Campfire', map: p.map, inst: 0, x, z, ry: 0, lvl: 1, hp: 1, mhp: 1, on: true, owner: p.id, until: w.t + CAMP_T });
  w.fires.push(f); p.cds.campfire = CAMP_CD;
  w.msg(p.id, 'You build a campfire. It burns for two minutes.', 'sys');
};
// eating: an aura that heals while you sit still and out of combat
const baseCanUse = World.prototype.canUse;
World.prototype.canUse = function (e, ab, tgtId, quiet) {
  const A = D.ABILITIES[ab];
  if (A && A.food && e.kind === 'player') {
    const say = (t) => { if (!quiet) this.msg(e.id, t, 'err'); return false; };
    if (e.combat > 0) return say('You can\'t ' + (D.FOODS[ab].t === 'drink' ? 'drink' : 'eat') + ' while fighting.');
    if (e.cast) return say('You are busy.');
    if (e.auras.some(a => a.kind === 'eat' && a.f === ab)) return false;
  }
  return baseCanUse.call(this, e, ab, tgtId, quiet);
};
const baseFx = World.prototype.applyFx;
World.prototype.applyFx = function (e, t, fx, ab) {
  const rest = [];
  for (const f of fx) {
    if (f.t !== 'eat') { rest.push(f); continue; }
    const F = D.FOODS[f.f]; if (!F) continue;
    e.auras = e.auras.filter(a => !(a.kind === 'eat' && D.FOODS[a.f] && D.FOODS[a.f].t === F.t)); // one food and one drink at a time
    e.auras.push({ id: 'eat_' + f.f, name: F.t === 'drink' ? 'Drinking' : 'Eating', kind: 'eat', f: f.f, t: EAT_T, dur: EAT_T, src: e.id, ab: f.f, ex: e.x, ez: e.z, el: 0 });
    e.autoOn = false;
  }
  if (rest.length) baseFx.call(this, e, t, rest, ab);
};
World.tickHooks.push(function (w, dt) {
  for (const e of w.ents.values()) {
    if (e.kind === 'obj' && e.ty === 'fire' && e.until && w.t > e.until) { w.remove(e); continue; }
    if (e.kind !== 'player' || e.dead || !e.auras.length) continue;
    for (let i = e.auras.length - 1; i >= 0; i--) {
      const a = e.auras[i]; if (a.kind !== 'eat') continue;
      const moved = (e.x - a.ex) * (e.x - a.ex) + (e.z - a.ez) * (e.z - a.ez) > 0.25;
      if (moved || e.cast || e.autoOn || e.combat > 0) { e.auras.splice(i, 1); continue; }
      const F = D.FOODS[a.f]; a.el += dt;
      if (F.t === 'drink') e.res = Math.min(e.mres, e.res + e.mres * F.r * dt); else e.hp = Math.min(e.mhp, e.hp + e.mhp * F.r * dt);
      if (F.fed && !a.fed && a.el >= FED_AFTER) {
        a.fed = 1;
        e.auras = e.auras.filter(b => b.id !== 'fed' && b.id !== 'fedrun');
        e.auras.push({ id: F.fed.id, name: 'Well Fed', kind: 'buff', t: FED_T, dur: FED_T, src: e.id, ab: a.f, mods: F.fed.mods, fedBy: a.f });
        if (F.fed.mods.mhp) w.recalc(e);
        w.msg(e.id, 'You feel well fed: ' + F.fed.d + ' for 15 min.', 'lvl');
        if (World.fire) World.fire(w, e, 'fed', a.f);
      }
    }
  }
});
World.initHooks.push(function (w) {
  w.fires = [];
  for (const F of W.FIRES) w.fires.push(w.add({ kind: 'obj', ty: 'fire', name: 'Cookfire', map: F.map, inst: 0, x: F.x, z: F.z, ry: 0, lvl: 1, hp: 1, mhp: 1, on: true, wagon: F.wagon ? 1 : 0 }));
});
World.meHooks = World.meHooks || [];
World.meHooks.push(function (w, p, me) { ensure(p.ch); me.prof = p.ch.prof; me.fire = fireNear(w, p) ? 1 : 0; });

// ---------------- commands ----------------
const CMD = World.commands = World.commands || {};
CMD.cook = function (w, p, m) {
  if (!own(D.COOK_RECIPES, m.r)) return; const R = D.COOK_RECIPES[m.r], ch = ensure(p.ch);
  if (busy(w, p)) return w.msg(p.id, 'You are busy.', 'err');
  if ((ch.prof.cooking || 0) < R.s) return w.msg(p.id, 'Requires Cooking ' + R.s + '.', 'err');
  if (!fireNear(w, p)) return w.msg(p.id, 'You need to be next to a fire. Build one from the Cooking window (V).', 'err');
  for (const k in R.m) if (countMat(ch, k) < R.m[k]) return w.msg(p.id, 'You are missing ingredients.', 'err');
  startCook(w, p, m.r, isInt(m.n, 1, 20) ? m.n : 1);
};
CMD.campfire = function (w, p) {
  if (busy(w, p)) return w.msg(p.id, 'You are busy.', 'err');
  if (p.inst || W.ROOMS[p.map]) return w.msg(p.id, 'You can\'t build a fire here.', 'err');
  if (p.combat > 0) return w.msg(p.id, 'You can\'t do that while fighting.', 'err');
  if (p.cds.campfire) return w.msg(p.id, 'You can build another fire in ' + Math.ceil(p.cds.campfire) + ' sec.', 'err');
  p.cast = { ab: 'Building a Fire', t: 0, dur: 2, work: { k: 'campfire' } };
  w.ev({ e: 'cast', s: p.id, ab: 'Building a Fire', map: p.map, inst: p.inst, x: p.x, z: p.z });
};
CMD.cookBuy = function (w, p, m) {
  if (!D.MA_STOCK.includes(m.it)) return;
  let ma = null; for (const e of w.npcsAt(p)) if (e.kind === 'npc' && (e.ty === 'ma' || D.actsAs(e.ty) === 'ma') && w.same(e, p) && d2(e, p) < 12 * 12) ma = e;
  if (!ma) return;
  const n = m.n === 5 ? 5 : m.n === 10 ? 10 : 1, mat = D.MATS[m.it], F = D.FOODS[m.it];
  const price = (mat ? mat.buy : F.price) * n;
  if (p.ch.money < price) return w.msg(p.id, 'You can\'t afford that.', 'err');
  const ok = mat ? w.give(p, { k: 'mat', id: m.it, n: mat.n, c: n, v: mat.v }, true) : giveFood(w, p, m.it, n);
  if (!ok) return;
  p.ch.money -= price; w.ev({ e: 'loot', to: p.id, txt: 'You buy ' + (n > 1 ? n + ' ' : '') + (mat ? mat.n : F.n) + '.', q: -1 });
};
// a talk to a fire just opens the cooking window on the page
const baseTalk = CMD.talk;
CMD.talk = function (w, p, m) { const t = w.ents.get(m.id); if (t && t.kind === 'obj' && t.ty === 'fire') return; return baseTalk ? baseTalk(w, p, m) : undefined; };

const CK = { ensure, countMat };
if (typeof module !== 'undefined' && module.exports) module.exports = CK; else root.WWCK = CK;
})(typeof self !== 'undefined' ? self : this);
