// TOMBSTONE: AMERICANA - 0.72: small, friendly effects of the weather on play (role 24, docs/SEASONS.md). Weather never
// hurts and never blocks anyone; it only gives a little, and every gift is shown on the buff bar or in a line of text.
// - Rain on the Water: while rain or a storm is falling on your map, the fish bite a quarter sooner, and now and then the
//   rain brings a better fish up after the one you landed (5% of catches).
// - Rain-Fresh Ground: while it rains, and for the whole weather spell after it stops, herbs come up fuller: a fifth of
//   foraged plants give one more.
// - Warm by the Fire: when rain, a storm or snow is falling, stand by a fire or an inn's hearth (near the innkeeper) out of a
//   fight for 15 seconds and you warm through: for 15 minutes your health comes back half again as fast out of a fight.
// Snow, fog and dust storms carry nothing mechanical beyond the fireside. Every check asks the server's word for the
// rider's map, D.weatherAt(map), from shared/seasons.js (role 1); without it this file does nothing.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
World.commands = World.commands || {};
const CMD = World.commands;
World.tickHooks = World.tickHooks || []; World.fishHooks = World.fishHooks || []; World.gatherHooks = World.gatherHooks || [];
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };

// the numbers, in one place for the balance designer
D.WEATHER_PLAY = {
  biteMul: 0.75,     // rain: the wait for a bite is three quarters as long
  rainFish: 0.05,    // rain: chance of a second, better fish after a catch
  herbCh: 0.2,       // rain and the spell after it: chance a foraged plant gives one more
  warmAfter: 15,     // seconds by a fire or hearth in rain or snow before you warm through
  warmT: 900,        // Warm by the Fire lasts 15 minutes
  warmRegen: 0.01,   // out of a fight, 1% more health a second (the usual is 2%)
  fireR: 7,          // how near a fire (the cooking range)
  hearthR: 12,       // how near an innkeeper
};
const P = D.WEATHER_PLAY;
// the auras, with their names and icons for the buff bar (the page reads these below)
D.WX_AURAS = {
  wx_rain: { n: 'Rain on the Water', d: 'fish bite sooner, a better one rises now and then, and herbs come up fuller', icon: 'i_ing_fish', g: '☂' },
  wx_fresh: { n: 'Rain-Fresh Ground', d: 'after the rain, herbs come up fuller', icon: 'i_mat_sage', g: '❦' },
  wx_warm: { n: 'Warm by the Fire', d: 'health comes back faster out of a fight', icon: 'i_con_coffee', g: '♨' },
};

// ---------------- the weather where a rider stands ----------------
const RAIN = { rain: 1, storm: 1 }, COLD = { rain: 1, storm: 1, snow: 1 };
const now = () => (D.now ? D.now() : Date.now());
const slotSec = () => { const s = +D.WEATHER_SLOT || 20; return s <= 120 ? s * 60 : s < 1e5 ? s : s / 1000; };   // minutes, seconds or ms
const outdoors = (map, inst) => !inst && !(W.ROOMS && W.ROOMS[map]) && !(D.climateOf && D.climateOf(map) === 'indoor');
// { k, i, left, wet } for a map, or null indoors or without the core; wet: rain now or in the spell before
function wxOf(map, inst, cache) {
  if (!D.weatherAt || !map || !outdoors(map, inst)) return null;
  if (cache && cache.has(map)) return cache.get(map);
  let r = null;
  try {
    const t = now(), a = D.weatherAt(map, t);
    if (a && a.k) {
      const was = RAIN[a.k] ? null : D.weatherAt(map, t - slotSec() * 1000);
      r = { k: a.k, i: +a.i || 0, left: Math.max(1, +a.left || 1), rain: !!RAIN[a.k], fresh: !RAIN[a.k] && !!(was && RAIN[was.k]) };
    }
  } catch (e) { r = null; }
  if (cache) cache.set(map, r);
  return r;
}
D.weatherPlayOf = (map, inst) => wxOf(map, inst, null);
const slotKey = () => Math.floor(now() / (slotSec() * 1000));
const setAura = (p, id, t, fresh) => {
  let a = p.auras.find(x => x.id === id);
  if (!a) { a = { id, name: D.WX_AURAS[id].n, kind: 'buff', t, dur: t }; p.auras.push(a); return true; }
  a.t = t; if (fresh) a.dur = t; return false;
};
const dropAura = (p, id) => { const i = p.auras.findIndex(x => x.id === id); if (i >= 0) p.auras.splice(i, 1); };

// ---------------- Rain on the Water: the fish bite sooner ----------------
function rainCast(w, p, had) {
  if (had || !p.fish || p.fish.state !== 'wait' || p.fish.t || p.fish.wx) return;
  const wx = wxOf(p.map, p.inst, null); if (!wx || !wx.rain) return;
  p.fish.wx = 1; p.fish.bite *= P.biteMul;
  const k = slotKey();
  if (p._wxFishMsg !== k) { p._wxFishMsg = k; w.msg(p.id, 'Rain on the water: the fish are rising, and they\'ll bite sooner.', 'sys'); }
}
for (const name of ['fish', 'talk']) {
  const base = CMD[name]; if (typeof base !== 'function') continue;
  CMD[name] = function (w, p, m) { const had = !!(p && p.fish); const r = base.apply(this, arguments); if (p && p.ch) rainCast(w, p, had); return r; };
}
// a better fish rises after the one you landed
World.fishHooks.push(function (w, p, got, map) {
  if (!got || !got.id || got.junk || !D.WATERS || !D.WATERS[map] || !p.ch) return;
  const F0 = D.FISH[got.id]; if (!F0 || F0.legend) return;
  const wx = wxOf(map, p.inst, null); if (!wx || !wx.rain || w.rand() >= P.rainFish) return;
  const table = D.WATERS[map][0]; let ent = [];
  for (const id in table) { const F = D.FISH['f_' + id]; if (F && F.v >= 7) ent.push([id, table[id]]); }
  if (!ent.length) { let best = null; for (const id in table) { const F = D.FISH['f_' + id]; if (F && (!best || F.v > D.FISH['f_' + best].v)) best = id; } if (best) ent = [[best, 1]]; }
  if (!ent.length) return;
  let tot = 0; for (const e of ent) tot += e[1];
  let r = w.rand() * tot, pick = ent[0][0]; for (const [id, wgt] of ent) { r -= wgt; if (r <= 0) { pick = id; break; } }
  const id = 'f_' + pick, F = D.FISH[id], bags = p.ch.bags;
  if (bags.length >= w.cap(p) && !bags.some(b => b.k === 'mat' && b.n === F.n && b.c < 20)) return;   // no room: nothing lost, nothing said
  if (!w.give(p, { k: 'mat', id, n: F.n, c: 1, v: F.v }, true)) return;
  const q = w.rand(), lb = Math.round((F.lb[0] + (F.lb[1] - F.lb[0]) * q * q) * 10) / 10;
  const log = p.ch.catch = p.ch.catch || {}; const first = !log[id];
  if (!log[id] || lb > log[id]) log[id] = lb;
  if (World.fire) { World.fire(w, p, 'fish', id); if (first) World.fire(w, p, 'newfish', id); }
  w.ev({ e: 'loot', to: p.id, txt: 'Rain on the water: a ' + lb + ' lb ' + F.n + ' rises after it, and you land that too.', q: -1 });
});

// ---------------- Rain-Fresh Ground: herbs come up fuller ----------------
World.gatherHooks.push(function (w, p, node, N) {
  if (!N || N.prof !== 'foraging' || !N.mat || !D.MATS[N.mat] || !node || !p.ch) return;
  const wx = wxOf(node.map, node.inst, null); if (!wx || !(wx.rain || wx.fresh) || w.rand() >= P.herbCh) return;
  const M = D.MATS[N.mat];
  if (w.give(p, { k: 'mat', id: N.mat, n: M.n, c: 1, v: M.v }, true)) w.ev({ e: 'loot', to: p.id, txt: 'Rain-fresh ground: you gather extra ' + M.n + ' (+1).', q: -1 });
});

// ---------------- Warm by the Fire, and the weather on the buff bar ----------------
const fireNear = (w, p) => { const r = P.fireR * P.fireR; for (const f of w.fires || []) if (w.ents.has(f.id) && w.same(f, p) && d2(f, p) <= r) return true; return false; };
const hearthNear = (w, p) => !!(D.innNear && D.innNear(w, p, P.hearthR));
World.tickHooks.push(function (w, dt) {
  if (!D.weatherAt) return;
  w._wxT = (w._wxT || 0) + dt; if (w._wxT < 1) return;
  const step = w._wxT; w._wxT = 0;
  const cache = new Map();
  for (const p of w.ents.values()) {
    if (p.kind !== 'player' || p.bot || !p.ch || p.dead) continue;
    const wx = wxOf(p.map, p.inst, cache);
    // what the weather gives here, on the buff bar while it lasts
    if (wx && wx.rain) { setAura(p, 'wx_rain', wx.left, true); dropAura(p, 'wx_fresh'); }
    else if (wx && wx.fresh) { setAura(p, 'wx_fresh', wx.left, true); dropAura(p, 'wx_rain'); }
    else { dropAura(p, 'wx_rain'); dropAura(p, 'wx_fresh'); }
    // warming through: rain, a storm or snow outside, a fire or a hearth close by, no fight
    if (wx && COLD[wx.k] && !(p.combat > 0) && (fireNear(w, p) || hearthNear(w, p))) {
      p._wxWarm = (p._wxWarm || 0) + step;
      if (p._wxWarm >= P.warmAfter) {
        const had = p.auras.some(a => a.id === 'wx_warm');
        setAura(p, 'wx_warm', P.warmT, true);
        if (!had) w.msg(p.id, (wx.k === 'snow' ? 'Snow outside and a fire at your feet: you\'re warm through.' : 'Rain outside and a fire at your feet: you\'re warm through.') + ' Warm by the Fire: your health comes back faster out of a fight for 15 minutes.', 'sys');
      }
    } else p._wxWarm = 0;
    // and the gift itself: health back half again as fast out of a fight
    if (!(p.combat > 0) && p.hp < p.mhp && p.auras.some(a => a.id === 'wx_warm')) p.hp = Math.min(p.mhp, p.hp + p.mhp * P.warmRegen * step);
  }
});

// ---------------- in the page: names and icons on the buff bar ----------------
if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  const reg = () => {
    if (typeof UI === 'undefined' || !UI) return;   // UI is the page's script const (js/ui.js), loaded after this file
    UI.AURA = UI.AURA || {};
    const IH = (k, f) => (typeof ICONS !== 'undefined' && ICONS && ICONS.html(k)) || f;
    for (const id in D.WX_AURAS) { const A = D.WX_AURAS[id]; UI.AURA[id] = [A.n + ': ' + A.d, IH(A.icon, A.g), 0]; }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', reg); else setTimeout(reg, 0);
}
})(typeof window !== 'undefined' ? window : globalThis);
