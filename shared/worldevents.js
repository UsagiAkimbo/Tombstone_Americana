// TOMBSTONE: AMERICANA - 0.65: the Bullring (WoW's rated arenas), the calendar with its holidays and world events, the
// Black Noon Brood-Mother (a world boss) and world bonuses.
// - The Bullring: two, three or five a side, last team standing. Queue alone or with your posse; hands fill empty saddles.
//   Every rider has a rating for each size (it starts at 1500 and moves the way chess ratings do), and wins pay Arena Marks,
//   spent with the Arena Master in any capital; the finest goods ask for a rating too. After three minutes a dust storm
//   rolls in and wears everyone down, so no match runs past five.
// - The calendar (Phoenix time): Mardi Gras, Jubilee Day (Juneteenth), Independence Day, All Hallows' Eve, the Day of the
//   Dead, Harvest Home and Christmas on the Frontier come round each year; each puts a host in every capital with a gift a
//   day and lays a holiday bonus on every rider. The Midnight Carnival comes to a different capital the first week of every
//   month, with a fortune teller. Each week has its own bonus (WoW's bonus events), changing on Tuesday.
// - The Black Noon Brood-Mother, a daughter of the Red Widow, rises in the Reach every two hours and every rider in America
//   hears of it. Her Hourglass, raised in any capital, gives every rider there a Hero's Welcome (WoW's world buffs).
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };
const isInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
World.commands = World.commands || {};
const CMD = World.commands;
World.tickHooks = World.tickHooks || []; World.meHooks = World.meHooks || []; World.leaveHooks = World.leaveHooks || []; World.killHooks = World.killHooks || [];
const players = (w) => [...w.ents.values()].filter(e => e.kind === 'player' && !e.bot);
const CAPS = () => D.CAPITAL_MAPS || Object.keys(D.GEO || {}).filter(k => D.GEO[k].capital && W.STARTS[k]);

// ================= the calendar =================
D.now = () => D.CAL_NOW || Date.now() + (D.clockOff || 0);   // 0.72 clockOff: the page's offset to the server's clock (set on 'joined'; never on the server)
D.TZ = -7;   // Phoenix keeps Mountain Standard Time all year
D.localDate = (ms) => new Date((ms == null ? D.now() : ms) + D.TZ * 3600e3);   // read with getUTC*
const ymd = (d) => [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()];
const dayNum = (y, m, d) => Math.floor(Date.UTC(y, m - 1, d) / 864e5);
function easter(y) {   // the Western date of Easter (Anonymous Gregorian algorithm)
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return dayNum(y, mo, da);
}
const nthWeekday = (y, m, wd, n) => { const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(); return dayNum(y, m, 1 + ((wd - first + 7) % 7) + (n - 1) * 7); };
// each holiday: its days in a year [first day number, last day number], the host, the bonus every rider gets, and gifts
D.HOLIDAYS = {
  mardigras: { n: 'Mardi Gras', days: (y) => { const ft = easter(y) - 47; return [ft - 11, ft]; }, host: 'Mardi Gras King', aura: { n: 'Laissez les bons temps rouler', mods: { speed: 0.08 } },
    d: 'Masks, beads and king cake. New Orleans most of all, but every capital turns out.', look: 'beads' },
  juneteenth: { n: 'Jubilee Day', days: (y) => [dayNum(y, 6, 17), dayNum(y, 6, 21)], host: 'Jubilee Day Host', aura: { n: 'Jubilee', money: 0.1 },
    d: 'Juneteenth: freedom read aloud on the courthouse steps, then a barbecue that runs till dark. Kills pay a tenth more.', look: 'jubilee' },
  july4: { n: 'Independence Day', days: (y) => [dayNum(y, 7, 1), dayNum(y, 7, 7)], host: 'Fourth of July Marshal', aura: { n: 'Liberty Fire', mods: { crit: 0.03 } },
    d: 'Bunting on every porch, brass bands, and fireworks every night of the week.', look: 'bunting' },
  hallows: { n: 'All Hallows\' Eve', days: (y) => [dayNum(y, 10, 24), dayNum(y, 11, 1)], host: 'Hallows\' Eve Host', aura: { n: 'Hallows\' Chill', mods: { done: 0.03 } },
    d: 'Jack-o\'-lanterns on the fence posts and every haint in America restless.', look: 'pumpkins' },
  muertos: { n: 'Day of the Dead', days: (y) => [dayNum(y, 10, 31), dayNum(y, 11, 2)], host: 'Day of the Dead Host', aura: { n: 'Remembered', mods: { taken: -0.03 } },
    d: 'Día de los Muertos: ofrendas with marigolds, candles and pan de muerto for the family\'s dead.', look: 'ofrenda' },
  harvest: { n: 'Harvest Home', days: (y) => { const t = nthWeekday(y, 11, 4, 4); return [t - 3, t + 3]; }, host: 'Harvest Home Host', aura: { n: 'Harvest Plenty', mods: { mhp: 0.05 } },
    d: 'Thanksgiving week: corn shocks, pumpkin pie and the whole town at one long table.', look: 'harvest' },
  xmas: { n: 'Christmas on the Frontier', days: (y) => [dayNum(y, 12, 15), dayNum(y, 12, 31) + 1], host: 'Christmas Host', aura: { n: 'Christmas Cheer', xp: 0.1 },
    d: 'A tree in every square, gifts under it, and carolers at the depot. Kills and quests give a tenth more experience.', look: 'xmas' },
};
D.HOLIDAY_GIFTS = {
  xmas: [['con', 'coffee', 3], ['con', 'snakeoil', 3], ['money', 250], ['pet', 'xmasfawn', 1, 0.06]],
  july4: [['con', 'gunsmoke', 2], ['money', 200], ['con', 'coffee', 2]],
  juneteenth: [['money', 300], ['con', 'vigor', 1], ['con', 'coffee', 2]],
  hallows: [['con', 'snakeoil', 2], ['money', 150], ['pet', 'hallowkit', 1, 0.06]],
  muertos: [['con', 'vigor', 1], ['money', 150]],
  harvest: [['con', 'ironhide', 1], ['money', 200], ['con', 'coffee', 2]],
  mardigras: [['money', 250], ['con', 'gunsmoke', 1]],
};
// two holiday companions
if (D.COMPANIONS) Object.assign(D.COMPANIONS, {
  xmasfawn: { n: 'Christmas Fawn', ty: 'hv_whitetail', sc: 0.35, holiday: 'xmas' },
  hallowkit: { n: 'Hallows\' Kitten', ty: 'mn_lynx', sc: 0.32, holiday: 'hallows' },
});
// 0.70.1: asked many times a second by every rider's sheet, so the answer for "now" is kept for a minute
let holT = -1, holV = null;
D.holidaysOn = function (ms) {
  if (ms == null) { const k = Math.floor(D.now() / 60000); if (k === holT) return holV.slice(); holT = k; holV = D.holidaysOn(k * 60000 + 30000); return holV.slice(); }
  const L = D.localDate(ms), [y, m, d] = ymd(L), n = dayNum(y, m, d), out = [];
  for (const id in D.HOLIDAYS) for (const yy of [y - 1, y]) { const [a, b] = D.HOLIDAYS[id].days(yy); if (n >= a && n <= b) { out.push(id); break; } }
  return out;
};
// the Midnight Carnival: the first seven days of every month, in a capital that changes with the month
D.CARNIVAL = { n: 'the Midnight Carnival', days: 7 };
D.carnivalOn = function (ms) {
  const L = D.localDate(ms), [y, m, d] = ymd(L); if (d > D.CARNIVAL.days) return null;
  const caps = CAPS(); return caps[(y * 12 + m) % caps.length];
};
// weekly bonuses (WoW's bonus events), changing on Tuesday
D.WEEKLY = [
  { id: 'bounty', n: 'Bounty Week', d: 'Arena Marks and bounty marks pay half again.' },
  { id: 'deep', n: 'Week of the Deep', d: 'Dungeon bosses carry half again as much money.' },
  { id: 'trail', n: 'Trail Week', d: 'A quarter more experience from everything.' },
  { id: 'gather', n: 'Prospectors\' Week', d: 'Every vein, herb and hide gives one more.' },
];
D.weekIndex = (ms) => { const n = Math.floor(D.localDate(ms).getTime() / 864e5); return Math.floor((n - 5) / 7); };   // day 5 of the epoch was a Tuesday
D.weeklyOn = (ms) => D.WEEKLY[((D.weekIndex(ms) % D.WEEKLY.length) + D.WEEKLY.length) % D.WEEKLY.length];
D.calendarMonth = function (y, m) {   // what the calendar shows for a month: per day, the events
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate(), out = [];
  for (let d = 1; d <= days; d++) {
    const ms = Date.UTC(y, m - 1, d, 12) - D.TZ * 3600e3, ev = D.holidaysOn(ms).map(id => D.HOLIDAYS[id].n);
    const cv = D.carnivalOn(ms); if (cv) ev.push(D.CARNIVAL.n[0].toUpperCase() + D.CARNIVAL.n.slice(1) + ' (' + D.mapName(cv) + ')');
    if (new Date(Date.UTC(y, m - 1, d)).getUTCDay() === 2) ev.push(D.weeklyOn(ms).n + ' begins');
    out.push(ev);
  }
  return out;
};

// hosts: one per holiday in every capital, and the carnival's fortune teller (they stand only while their days last)
const HOLIDAY_NPC = {};
// 0.71: a function, so a holiday added later by a holiday pack (holidays/<id>/pack.js) gets its hosts the same way
D.makeHolidayHosts = function (id) {
  const H = D.HOLIDAYS[id], made = [];
  CAPS().forEach((m) => {
    const s = W.STARTS[m]; let x = s.x - 3, z = s.z + 7; if (W.freeSpot) { const f = W.freeSpot(m, x, z, 0.8); x = f[0]; z = f[1]; }
    const nid = 'hol_' + id + '_' + m; if (HOLIDAY_NPC[nid]) return;
    HOLIDAY_NPC[nid] = { id: nid, n: H.host, t: H.n, map: m, x, z, ry: Math.atan2(s.x - x, s.z - z), col: H.col != null ? H.col : id === 'xmas' ? 0x8a1a1a : id === 'july4' ? 0x2a3a7a : id === 'hallows' ? 0x2a1a2a : 0x6a4a2a, hat: 0x1a1410,
      hello: H.d + ' Come back each day; there\'s always something for you.', hol: id };
    made.push(HOLIDAY_NPC[nid]);
  });
  return made;
};
for (const id in D.HOLIDAYS) D.makeHolidayHosts(id);
CAPS().forEach((m) => {
  const s = W.STARTS[m]; let x = s.x + 9, z = s.z - 6; if (W.freeSpot) { const f = W.freeSpot(m, x, z, 0.8); x = f[0]; z = f[1]; }
  HOLIDAY_NPC['carn_' + m] = { id: 'carn_' + m, n: 'Madame Zora', sex: 'f', t: 'Fortune Teller', map: m, x, z, ry: Math.atan2(s.x - x, s.z - z), col: 0x5a2a5a, hat: null, hex: true,
    hello: 'Cross my palm with a dime, stranger, and I\'ll tell you what the cards say. The Midnight Carnival only stays a week.', carn: 1 };
});
D.HOLIDAY_NPC = HOLIDAY_NPC;
for (const k in HOLIDAY_NPC) W.NPCS.push(Object.assign({ hidden: 1 }, HOLIDAY_NPC[k]));   // known to the page, spawned by the world only in season
// 0.71: a holiday added after this file loaded (by a holiday pack): its dates, its hosts in every capital, its gifts
D.addHoliday = function (id, def, gifts) {
  if (!D.HOLIDAYS[id]) D.HOLIDAYS[id] = def;
  if (gifts) D.HOLIDAY_GIFTS[id] = gifts;
  for (const N of D.makeHolidayHosts(id)) W.NPCS.push(Object.assign({ hidden: 1 }, N));
  holT = -1;   // the cached answer for "now" may change
};
// the world adds every NPC at start; take the out-of-season ones away again
const seasonal = (w) => {
  const on = new Set(D.holidaysOn()), carn = D.carnivalOn();
  for (const nid in HOLIDAY_NPC) {
    const N = HOLIDAY_NPC[nid], want = N.hol ? on.has(N.hol) : N.map === carn;
    let e = null; for (const x of w.ents.values()) if (x.kind === 'npc' && x.ty === nid) { e = x; break; }
    if (want && !e) w.add({ kind: 'npc', ty: nid, name: N.n, title: N.t, map: N.map, inst: 0, x: N.x, z: N.z, ry: N.ry, lvl: 10, hp: 1, mhp: 1, npc: N });
    else if (!want && e) w.remove(e);
  }
};
D.seasonal = seasonal;
World.tickHooks.push(function (w) { if ((w._calT = (w._calT || 0) - 1) <= 0) { w._calT = 600; seasonal(w); } });   // about once a minute
const hostNear = (w, p, test) => { for (const e of w.npcsAt(p)) if (e.kind === 'npc' && test(e) && w.same(e, p) && d2(e, p) < 144) return e; return null; };
CMD.holGift = function (w, p) {
  const ch = p.ch; if (!ch || p.dead) return;
  const h = hostNear(w, p, e => e.npc && e.npc.hol); if (!h) return;
  const id = h.npc.hol, key = id + ':' + D.dayKey(D.now());
  ch.holGot = ch.holGot || {}; if (ch.holGot[id] === key) return w.msg(p.id, 'You\'ve had today\'s gift. Come back tomorrow.', 'err');
  const G = D.HOLIDAY_GIFTS[id] || [['money', 100]], got = [];
  for (const g of G) {
    if (g[0] === 'money') { ch.money += g[1]; got.push(D.money(g[1])); }
    else if (g[0] === 'con' && D.CONSUMABLES[g[1]]) { if (w.give(p, { k: 'con', id: g[1], n: D.CONSUMABLES[g[1]].n, c: g[2], v: 5 }, true)) got.push(g[2] + ' ' + D.CONSUMABLES[g[1]].n); }
    else if (g[0] === 'pet' && D.COMPANIONS[g[1]] && w.rand() < g[3] && !(ch.pets || []).includes(g[1])) { if (w.give(p, D.petItem(g[1]), true)) got.push('a ' + D.COMPANIONS[g[1]].n + '!'); }
  }
  ch.holGot[id] = key;
  w.ev({ e: 'loot', to: p.id, txt: D.HOLIDAYS[id].n + ' gift: ' + got.join(', ') + '.', q: 0 });
  World.fire && World.fire(w, p, 'holiday', id);
};
D.FORTUNES = [{ n: 'The Star', mods: { crit: 0.03 } }, { n: 'The Sun', xp: 0.05 }, { n: 'The Chariot', mods: { speed: 0.06 } }, { n: 'Strength', mods: { mhp: 0.05 } }, { n: 'The Tower', mods: { done: 0.03 } }];
CMD.fortune = function (w, p) {
  const ch = p.ch; if (!ch || p.dead) return;
  if (!hostNear(w, p, e => e.npc && e.npc.carn)) return;
  if (ch.money < 10) return w.msg(p.id, 'A dime, stranger.', 'err');
  const key = 'carn:' + D.dayKey(D.now()); if (ch.fortuneDay === key) return w.msg(p.id, 'The cards don\'t speak twice in a day.', 'err');
  ch.money -= 10; ch.fortuneDay = key;
  const F = D.FORTUNES[Math.floor(w.rand() * D.FORTUNES.length)];
  setBuff(w, p, 'fortune', 'Fortune: ' + F.n, 3600, F);
  w.ev({ e: 'fortune', to: p.id, n: F.n });
};

// ================= lasting buffs (holidays, fortunes, Hero's Welcome) =================
// kept on the character with a wall-clock end, laid on the rider as an aura while it lasts
function setBuff(w, p, id, n, sec, spec) {
  const ch = p.ch; ch.wbuf = (ch.wbuf || []).filter(b => b.id !== id);
  ch.wbuf.push({ id, n, until: D.now() + sec * 1000, mods: spec.mods || null, xp: spec.xp || 0, money: spec.money || 0 });
  syncBuffs(w, p);
}
D.setBuff = setBuff;
function syncBuffs(w, p) {
  const ch = p.ch; if (!ch) return; const now = D.now();
  const want = (ch.wbuf || []).filter(b => b.until > now);
  for (const id of D.holidaysOn()) { const H = D.HOLIDAYS[id]; want.push({ id: 'hol_' + id, n: H.aura.n, until: now + 3600e3, mods: H.aura.mods || null, xp: H.aura.xp || 0, money: H.aura.money || 0 }); }
  ch.wbuf = (ch.wbuf || []).filter(b => b.until > now);
  let changed = false;
  for (let i = p.auras.length - 1; i >= 0; i--) { const a = p.auras[i]; if (a.wb && !want.some(b => 'wb_' + b.id === a.id)) { p.auras.splice(i, 1); changed = true; } }
  for (const b of want) {
    let a = p.auras.find(x => x.id === 'wb_' + b.id);
    if (!a) { a = { id: 'wb_' + b.id, kind: 'buff', wb: 1, n: b.n, t: 1, mods: b.mods ? Object.assign({}, b.mods) : undefined }; p.auras.push(a); changed = true; }
    a.t = Math.max(1, (b.until - now) / 1000); a.xp = b.xp; a.money = b.money;
  }
  if (changed) w.recalc(p);
}
D.syncBuffs = syncBuffs;
World.tickHooks.push(function (w) { if ((w._wbT = (w._wbT || 0) - 1) <= 0) { w._wbT = 50; for (const p of players(w)) syncBuffs(w, p); } });
const buffSum = (p, k) => { let v = 0; for (const a of p.auras || []) if (a.wb && a[k]) v += a[k]; return v; };
// experience and money from the bonuses
const baseXp = World.prototype.giveXp;
World.prototype.giveXp = function (e, xp) {
  if (e && e.kind === 'player' && xp > 0) xp = Math.round(xp * (1 + buffSum(e, 'xp') + (D.weeklyOn().id === 'trail' ? 0.25 : 0)));
  return baseXp.call(this, e, xp);
};
World.killHooks.push(function (w, m, s) {
  if (!m || m.kind !== 'mob') return;
  // Jubilee: kills pay a tenth more
  for (const id of m.lootedBy || []) { const p = w.ents.get(id); const k = p ? buffSum(p, 'money') : 0; if (k && p.ch) p.ch.money += Math.max(1, Math.round((m.lvl || 1) * 3 * k * 10)); }
  // Week of the Deep: dungeon bosses carry half again
  if (m.inst && m.def && m.def.boss && D.weeklyOn().id === 'deep') for (const id of m.lootedBy || []) { const p = w.ents.get(id); if (p && p.ch && !p.bot) { const v = Math.round(m.lvl * 30); p.ch.money += v; w.ev({ e: 'loot', to: p.id, txt: 'Week of the Deep: ' + D.money(v) + ' more.', q: -1 }); } }
});
World.gatherHooks = World.gatherHooks || [];
World.gatherHooks.push(function (w, p, node, N) {
  if (D.weeklyOn().id !== 'gather' || !N || !N.mat || !D.MATS[N.mat]) return;
  const M = D.MATS[N.mat]; w.give(p, { k: 'mat', id: N.mat, n: M.n, c: 1, v: M.v }, true);
});
// Bounty Week: half again on bounty marks from the Flats
if (World.fire) {
  const baseFire = World.fire;
  World.fire = function (w, p, kind, arg) {
    if (kind === 'bg' && arg === 'play' && p && p.ch && D.weeklyOn().id === 'bounty') p.ch.honor = (p.ch.honor | 0) + 7;
    return baseFire.apply(this, arguments);
  };
}

// ================= the Black Noon Brood-Mother =================
D.WORLD_BOSS = { id: 'broodmother', map: 'zone', x: -190, z: 155, respawn: 7200, warn: 300 };
D.MOBS.broodmother = { n: 'The Black Noon Brood-Mother', kind: 'beast', lvl: [20, 20], model: 'wolf', beast: 'spider', beastLen: 11, col: 0x100c0c, corrupt: 1, ccol: 0xc01818,
  elite: true, wboss: true, named: true, giant: true, worldBoss: 1, scale: 5.2, hpMul: 42, speed: 0.9, atk: 2.2, social: 0, aggro: 22, school: 'shadow', shareCh: 0.35,
  rise: 'The ground of the Reach splits and something black climbs out. The Black Noon Brood-Mother, a daughter of the Red Widow, has risen west of Saltlick.' };
W.SPAWNS.push(['broodmother', D.WORLD_BOSS.x, D.WORLD_BOSS.z, 4, 1, 'zone']);
D.NAMED = D.NAMED || {};
D.NAMED.broodmother = { q: 4, ilb: 5, drops: 3, items: [
  { n: 'Hourglass-Marked Carapace', s: 'chest', cls: 'warden', q: 4, sfx: 'bulwark' }, { n: 'Widow-Silk Mantle', s: 'shoulders', cls: 'hexer', q: 4, sfx: 'prophet' },
  { n: 'Brood-Mother\'s Fang', s: 'weapon', cls: 'drifter', q: 4, sfx: 'sidewinder' }, { n: 'Black Noon Repeater', s: 'weapon', cls: 'gunslinger', q: 4, sfx: 'rattler' },
  { n: 'Egg-Sac Lantern', s: 'weapon', cls: 'lamplighter', q: 4, sfx: 'preacher' }, { n: 'Venom-Coil Galvanic Rod', s: 'weapon', cls: 'madsci', q: 4 },
  { n: 'Spinneret Gauntlets', s: 'hands', cls: 'usoldier', q: 4 }, { n: 'Webwalker Boots', s: 'feet', cls: 'csoldier', q: 4 }] };
// her spawn waits two hours, not the usual world-boss wait; every rider in America hears her rise
const baseDead = World.prototype.mobDead;
World.prototype.mobDead = function (e, dt) {
  if (e.def && e.def.worldBoss && !e.inst) {
    const left = D.WORLD_BOSS.respawn - (this.t - e.deadAt);
    if (left > 0) { if (left < D.WORLD_BOSS.warn && !e.warned) { e.warned = 1; for (const p of players(this)) this.msg(p.id, 'The ground of the Reach is trembling. The Brood-Mother will rise within five minutes.', 'lvl'); } return; }
    e.warned = 0;
    const was = e.dead; baseDead.call(this, e, dt);
    if (was && !e.dead) for (const p of players(this)) if (p.map !== e.map || p.inst) { this.msg(p.id, e.def.rise, 'lvl'); this.ev({ e: 'wboss', to: p.id, n: e.name, txt: e.def.rise }); }
    return;
  }
  return baseDead.call(this, e, dt);
};
// everyone who helped carries off one of her hourglass marks
World.killHooks.push(function (w, m) {
  if (!m.def || !m.def.worldBoss) return;
  const ids = new Set(m.lootedBy || []); for (const id of m.threat ? m.threat.keys() : []) ids.add(id);
  for (const id of ids) { const p = w.ents.get(id); if (p && p.kind === 'player' && !p.bot && p.ch) { w.give(p, { k: 'quest', id: 'hourglass', n: 'The Brood-Mother\'s Hourglass', c: 1, v: 0, use: 1 }); World.fire && World.fire(w, p, 'wboss', 'broodmother'); } }
  w.wbKilled = w.t;
});
// raising the Hourglass in a capital: a Hero's Welcome for every rider there (WoW's world buffs)
D.HERO = { n: 'Hero\'s Welcome', sec: 7200, mods: { crit: 0.05, mhp: 0.1, done: 0.05 }, cd: 1800 };
CMD.raiseHourglass = function (w, p, m) {
  const ch = p.ch; if (!ch || p.dead || !isInt(m.i, 0, ch.bags.length - 1)) return;
  const it = ch.bags[m.i]; if (!it || it.k !== 'quest' || it.id !== 'hourglass') return;
  if (!D.isCapital(p.map) || p.inst) return w.msg(p.id, 'Raise it in a capital, where everyone can see.', 'err');
  w.heroT = w.heroT || {};
  if (w.t - (w.heroT[p.map] || -1e9) < D.HERO.cd) return w.msg(p.id, D.mapName(p.map) + ' is still celebrating the last one. Raise it in another capital, or later.', 'err');
  w.heroT[p.map] = w.t;
  if (--it.c <= 0) ch.bags.splice(m.i, 1);
  let n = 0;
  for (const o of players(w)) if (o.map === p.map && !o.inst) { setBuff(w, o, 'hero', D.HERO.n, D.HERO.sec, D.HERO); n++; w.msg(o.id, p.name + ' raises the Brood-Mother\'s Hourglass over ' + D.mapName(p.map) + '! A Hero\'s Welcome for everyone here.', 'lvl'); w.ev({ e: 'hero', to: o.id, by: p.name }); }
  World.fire && World.fire(w, p, 'hero', p.map);
};

// ================= the Bullring =================
D.ARENA = { n: 'the Bullring', sizes: [2, 3, 5], lvl: 10, prep: 20, storm: 180, limit: 300, wait: 6, map: 'zone', c: { x: -40, z: -30 }, r: 21, gate: 15,
  teams: [{ n: 'East Gate', c: '#e0a040' }, { n: 'West Gate', c: '#40b0e0' }], k: 24, start: 1500 };
D.ARENA_GOODS = [   // [Arena Marks, rating needed, slot, name, quality]
  [120, 0, 'hands', 'Bullring Brawler\'s Gloves', 3], [150, 0, 'trinket', 'Bullring Medallion', 3], [200, 1550, 'shoulders', 'Matador\'s Epaulets', 4],
  [250, 1600, 'chest', 'Champion of the Bullring\'s Coat', 4], [300, 1700, 'weapon', 'Bullring Champion\'s', 4]];
const ARENA_INST = 7000;
CAPS().forEach((m, i) => {
  const s = W.STARTS[m]; let x = s.x - 8, z = s.z - 5; if (W.freeSpot) { const f = W.freeSpot(m, x, z, 0.8); x = f[0]; z = f[1]; }
  W.NPCS.push({ id: 'arena_' + m, n: ['Don Ramón Ibarra', 'Captain Wade Harlan', 'Big Jim Corrigan', 'Señora Pilar Vega', 'Colonel Asa Pettibone', 'Miss Ruby Dakota', 'Major Lyle Hutchins', 'Mrs. Delphine Tate'][i % 8],
    t: 'Arena Master', sex: [3, 5, 7].includes(i % 8) ? 'f' : undefined, map: m, x, z, ry: Math.atan2(s.x - x, s.z - z), col: 0x6a1a1a, hat: 0x1a1a1a, hello: 'The Bullring takes two, three or five a side, and the last ones standing win. Bring me Arena Marks and I\'ll dress you like a champion.' });
});
D.isArenaMaster = (ty) => typeof ty === 'string' && /^arena_/.test(ty);
const arOf = (w, p) => p.arena && w.arenas ? w.arenas.get(p.arena) : null;
D.arenaOf = arOf;
const rating = (ch, n) => { ch.ar = ch.ar || {}; return ch.ar[n] || D.ARENA.start; };
D.arenaRating = rating;
// who may hurt whom
const foe = (a, b) => !!(a && b && a !== b && a.arena && a.arena === b.arena && a.arTeam !== b.arTeam && a.kind === 'player' && b.kind === 'player');
const baseHostile = World.prototype.hostile, baseFriendly = World.prototype.friendly;
World.prototype.hostile = function (a, b) { return baseHostile.call(this, a, b) || foe(a, b); };
World.prototype.friendly = function (a, b) { return baseFriendly.call(this, a, b) && !foe(a, b) && !(a && b && (a.arena || b.arena) && a.arena !== b.arena); };
function gateOf(t) { const C = D.ARENA.c; return { x: C.x + (t ? -1 : 1) * D.ARENA.gate, z: C.z }; }
function put(w, e, A, t) {
  e.arBack = e.arBack || { map: e.map, inst: e.inst, x: e.x, z: e.z };
  const G = gateOf(t);
  e.arena = A.id; e.arTeam = t; e.map = D.ARENA.map; e.inst = A.inst; e.ride = null; e.autoOn = false; e.target = 0; e.cast = null;
  e.x = G.x + (w.rand() - 0.5) * 3; e.z = G.z + (w.rand() - 0.5) * 6; e.y = W.heightAt(e.map, e.x, e.z); e.tp++; e.ry = t ? Math.PI / 2 : -Math.PI / 2;
  e.auras = e.auras.filter(a => a.wb); e.cds = {}; if (e.dead) e.dead = false; w.recalc(e); e.hp = e.mhp; e.res = e.rt === 'fury' ? 0 : e.mres;
  A.teams[t].push(e.id); A.stats[e.id] = { n: e.name, t, dmg: 0, heal: 0, k: 0 };
  const al = D.allyOf && D.allyOf(w, e); if (al) { al.map = e.map; al.inst = e.inst; al.x = e.x; al.z = e.z; al.tp++; }
}
function arenaBot(w, A, t, lvl, cls) {
  const used = new Set([].concat(...A.teams).map(id => { const e = w.ents.get(id); return e && e.name; }));
  const pool = (D.BOTNAMES || ['Hand']).filter(n => !used.has(n)), name = pool[Math.floor(w.rand() * pool.length)] || 'Hand';
  const ch = w.newChar(cls, name); ch.lvl = lvl;
  for (const s of ['weapon', 'chest', 'legs', 'head']) ch.eq[s] = Object.assign({ k: 'gear' }, D.makeItem(w.rand, lvl, 2, s, cls));
  ch.bags.push({ k: 'con', id: 'snakeoil', n: 'Snake Oil', c: 2, v: 10 });
  const b = w.addPlayer(ch, { bot: true, ai: 'arena' }); w.recalc(b); b.hp = b.mhp; b.res = b.rt === 'fury' ? 0 : b.mres; A.bots.push(b.id);
  return b;
}
function startArena(w, size, groups) {
  w.arenas = w.arenas || new Map(); w.arSeq = (w.arSeq || 0) + 1;
  const id = w.arSeq, A = { id, inst: ARENA_INST + id, size, teams: [[], []], stats: {}, bots: [], start: w.t, on: w.t + D.ARENA.prep, done: 0, winner: -1, rate: [D.ARENA.start, D.ARENA.start] };
  w.arenas.set(id, A);
  groups.forEach((g, t) => { for (const p of g) put(w, p, A, t); });
  const hum = groups.flat(), lvl = Math.max(D.ARENA.lvl, Math.round(hum.reduce((s, p) => s + p.ch.lvl, 0) / Math.max(1, hum.length)));
  const mix = ['lamplighter', 'warden', 'gunslinger', 'hexer', 'drifter', 'usoldier', 'csoldier', 'madsci'];
  for (let t = 0; t < 2; t++) {
    const hs = A.teams[t].map(i => w.ents.get(i)).filter(Boolean);
    A.rate[t] = hs.length ? Math.round(hs.reduce((s, p) => s + rating(p.ch, size), 0) / hs.length) : null;
    for (let i = A.teams[t].length; i < size; i++) put(w, arenaBot(w, A, t, lvl, mix[(i + t * 3 + id) % mix.length]), A, t);
  }
  for (let t = 0; t < 2; t++) if (A.rate[t] == null) A.rate[t] = Math.round(A.rate[1 - t] + (w.rand() - 0.5) * 100);
  for (let t = 0; t < 2; t++) for (const pid of A.teams[t]) w.ev({ e: 'arena', to: pid, st: 'start', team: t, size, prep: D.ARENA.prep });
  return A;
}
D.startArena = startArena;
function sendBack(w, e) {
  const bk = e.arBack || { map: 'zone', inst: 0, x: W.START.x, z: W.START.z };
  e.arena = 0; e.arTeam = 0; e.arBack = null; e.autoOn = false; e.target = 0;
  if (e.dead) e.dead = false; e.hp = Math.max(e.hp, Math.round(e.mhp * 0.5));
  const rm = !!W.ROOMS[bk.map]; e.map = rm ? 'zone' : bk.map; e.inst = rm ? 0 : bk.inst || 0; e.x = rm ? W.START.x : bk.x; e.z = rm ? W.START.z : bk.z; e.y = W.heightAt(e.map, e.x, e.z); e.tp++;
}
function finishArena(w, A, winner) {
  A.done = w.t; A.winner = winner;
  const exp = (a, b) => 1 / (1 + Math.pow(10, (b - a) / 400));
  for (let t = 0; t < 2; t++) for (const pid of A.teams[t]) {
    const e = w.ents.get(pid); if (!e || e.bot || !e.ch) continue;
    const won = t === winner, score = winner < 0 ? 0.5 : won ? 1 : 0, old = rating(e.ch, A.size);
    const nr = Math.max(0, Math.round(old + D.ARENA.k * (score - exp(A.rate[t], A.rate[1 - t]))));
    e.ch.ar[A.size] = nr; e.ch.arBest = Math.max(e.ch.arBest || 0, nr);
    let marks = won ? 20 : winner < 0 ? 10 : 6; if (D.weeklyOn().id === 'bounty') marks = Math.round(marks * 1.5);
    e.ch.amarks = (e.ch.amarks | 0) + marks; e.ch.arW = (e.ch.arW | 0) + (won ? 1 : 0); e.ch.arN = (e.ch.arN | 0) + 1;
    w.ev({ e: 'arena', to: pid, st: 'end', win: winner, team: t, marks, rating: nr, was: old, size: A.size });
    if (World.fire) { World.fire(w, e, 'arena', 'play'); if (won) World.fire(w, e, 'arena', 'win'); }
  }
}
function closeArena(w, A) {
  for (let t = 0; t < 2; t++) for (const pid of A.teams[t]) { const e = w.ents.get(pid); if (!e) continue; if (e.bot) { for (const h of World.leaveHooks) try { h(w, e); } catch (x) { } w.remove(e); } else sendBack(w, e); }
  w.arenas.delete(A.id);
}
// the dead stay down until it's over
const baseRelease = World.prototype.release;
World.prototype.release = function (e) { if (e.arena) return; return baseRelease.call(this, e); };
// a match's damage and healing for the scoreboard
const baseDmg = World.prototype.damage;
World.prototype.damage = function (s, t, v, school, ab, periodic, tm) {
  const r = baseDmg.call(this, s, t, v, school, ab, periodic, tm);
  if (r > 0 && s && s.arena && t && t.arena) { const A = arOf(this, s); if (A && A.stats[s.id]) { A.stats[s.id].dmg += r; if (t.dead) A.stats[s.id].k++; } }
  return r;
};
const baseHeal = World.prototype.heal;
World.prototype.heal = function (s, t, v, ab, raw) { const r = baseHeal.call(this, s, t, v, ab, raw); if (r > 0 && s && s.arena) { const A = arOf(this, s); if (A && A.stats[s.id]) A.stats[s.id].heal += r; } return r; };
World.tickHooks.push(function (w, dt) {
  // the queue
  if (w.arQ && w.arQ.length) {
    w.arQ = w.arQ.filter(q => q.ids.every(id => { const e = w.ents.get(id); return e && !e.arena && !e.bg && !e.dead && !e.inst; }));
    for (const size of D.ARENA.sizes) {
      const list = w.arQ.filter(q => q.size === size); if (!list.length || w.t - list[0].t < D.ARENA.wait) continue;
      const a = list[0], br = (q) => (D.bracket ? D.bracket(q.lvl || 1) : 0), b = list.find((q, i) => i > 0 && br(q) === br(a)) || null;   // 0.66: same bracket
      w.arQ = w.arQ.filter(q => q !== a && q !== b);
      startArena(w, size, [a.ids.map(id => w.ents.get(id)), b ? b.ids.map(id => w.ents.get(id)) : []]);
    }
  }
  if (!w.arenas) return;
  const C = D.ARENA.c, R = D.ARENA.r;
  for (const A of [...w.arenas.values()]) {
    if (A.done) { if (w.t - A.done > 8) closeArena(w, A); continue; }
    const teams = [0, 1].map(t => A.teams[t].map(id => w.ents.get(id)).filter(e => e && e.arena === A.id));
    for (const team of teams) for (const e of team) {
      if (w.t < A.on) { const G = gateOf(e.arTeam); if (d2(e, G) > 6 * 6) { e.x = G.x; e.z = G.z; e.y = W.heightAt(e.map, e.x, e.z); e.tp++; } continue; }
      const d = Math.sqrt(d2(e, C)); if (!e.dead && d > R) { e.x = C.x + (e.x - C.x) / d * R; e.z = C.z + (e.z - C.z) / d * R; e.tp++; }
    }
    if (!teams.flat().some(e => !e.bot)) { finishArena(w, A, -1); continue; }
    if (w.t < A.on) continue;
    if (!A.opened) { A.opened = 1; for (const e of teams.flat()) w.ev({ e: 'arena', to: e.id, st: 'go' }); }
    const t = w.t - A.on;
    if (t > D.ARENA.storm) {   // the dust storm
      A.stormT = (A.stormT || 0) + dt;
      if (!A.stormed) { A.stormed = 1; for (const e of teams.flat()) w.ev({ e: 'arena', to: e.id, st: 'storm' }); }
      if (A.stormT >= 2) { A.stormT = 0; for (const e of teams.flat()) if (!e.dead) { e.hp -= Math.max(1, Math.round(e.mhp * 0.05)); w.ev({ e: 'dmg', s: e.id, t: e.id, v: Math.round(e.mhp * 0.05), c: 0, ab: 'dust', sc: 'phys', map: e.map, inst: e.inst, x: e.x, z: e.z }); if (e.hp <= 0) w.kill(e, e); } }
    }
    const up = teams.map(tm => tm.filter(e => !e.dead).length);
    if (!up[0] || !up[1] || t > D.ARENA.limit) finishArena(w, A, !up[0] && !up[1] ? -1 : !up[0] ? 1 : !up[1] ? 0 : up[0] === up[1] ? -1 : up[0] > up[1] ? 0 : 1);
  }
});
// arena hands: heal the hurt, then fight the nearest foe
const baseThink = World.prototype.botThink;
World.prototype.botThink = function (b, dt) {
  if (b.ai !== 'arena') return baseThink.call(this, b, dt);
  const A = arOf(this, b); if (!A || b.dead) return;
  b.think = (b.think || 0) - dt;
  if (b.think > 0) { if (b.path) this.botMove(b, dt); return; }
  b.think = 0.3; b.path = null;
  if (this.t < A.on) return;
  const mates = A.teams[b.arTeam].map(id => this.ents.get(id)).filter(e => e && !e.dead);
  if (b.hp < b.mhp * 0.3 && !b.cds.potion && this.bagCount(b, 'snakeoil')) this.use(b, 'snakeoil');
  if (D.HEAL_KIT && D.HEAL_KIT[b.cls]) { let low = null; for (const m of mates) if (d2(m, b) < 30 * 30 && m.hp / m.mhp < 0.65 && (!low || m.hp / m.mhp < low.hp / low.mhp)) low = m; if (low && !b.cast && this.use(b, D.HEAL_KIT[b.cls].heal, low.id)) return; }
  let t = this.ents.get(b.target);
  if (!t || t.dead || !this.hostile(b, t)) { t = null; let best = 1e9; for (const o of this.ents.values()) if (o.inst === b.inst && !o.dead && foe(b, o)) { const d = d2(o, b); if (d < best) { best = d; t = o; } } b.target = t ? t.id : 0; }
  if (!t) return;
  const range = Math.min(20, D.CLASSES[b.cls].brange || 4);
  if (d2(b, t) > range * range) { b.path = { x: t.x, z: t.z, r: range * 0.85 }; this.botMove(b, dt); return; }
  b.ry = Math.atan2(t.x - b.x, t.z - b.z); this.botRotation(b, t); b.autoOn = true;
};
CMD.arenaQueue = function (w, p, m) {
  const ch = p.ch; if (!ch || p.dead) return;
  w.arQ = w.arQ || [];
  const mine = w.arQ.find(q => q.ids.includes(p.id));
  if (mine) { w.arQ = w.arQ.filter(q => q !== mine); return w.msg(p.id, 'You left the line for the Bullring.', 'sys'); }
  const size = D.ARENA.sizes.includes(m.size) ? m.size : 2;
  if (ch.lvl < D.ARENA.lvl) return w.msg(p.id, 'The Bullring takes riders from level ' + D.ARENA.lvl + '.', 'err');
  if (p.inst || p.bg || p.arena || p.duel) return w.msg(p.id, 'Not from here.', 'err');
  const party = w.partyOf ? w.partyOf(p) : null;
  let ids = [p.id];
  if (party) {
    if (party.lead !== p.id) return w.msg(p.id, 'Your posse\'s leader takes the posse into the line.', 'err');
    ids = party.members.filter(id => { const e = w.ents.get(id); return e && !e.bot && !e.dead && !e.inst && e.ch && e.ch.lvl >= D.ARENA.lvl; });
    if (ids.length > size) return w.msg(p.id, 'Your posse has ' + ids.length + ' riders; choose a bigger bracket.', 'err');
  }
  w.arQ.push({ ids, size, t: w.t, lvl: Math.max(...ids.map(id => { const e = w.ents.get(id); return e && e.ch ? e.ch.lvl : 1; })) });
  for (const id of ids) w.msg(id, 'In line for the Bullring, ' + size + ' a side.', 'sys');
};
CMD.arenaLeave = function (w, p) { const A = arOf(w, p); if (!A) return; for (const team of A.teams) { const i = team.indexOf(p.id); if (i >= 0) team.splice(i, 1); } if (!p.dead && !A.done) { p.hp = 0; p.dead = true; p.deadAt = w.t; } sendBack(w, p); w.msg(p.id, 'You walked out of the Bullring.', 'sys'); };
CMD.arenaBuy = function (w, p, m) {
  const G = isInt(m.i, 0, D.ARENA_GOODS.length - 1) && D.ARENA_GOODS[m.i]; if (!G || !p.ch) return;
  if (!hostNear(w, p, e => D.isArenaMaster(e.ty))) return;
  const ch = p.ch, best = Math.max(0, ...D.ARENA.sizes.map(n => (ch.ar && ch.ar[n]) || 0), ch.arBest || 0);
  if ((ch.amarks | 0) < G[0]) return w.msg(p.id, 'You need ' + G[0] + ' Arena Marks.', 'err');
  if (G[1] && best < G[1]) return w.msg(p.id, 'That asks a rating of ' + G[1] + ' in any bracket.', 'err');
  if (!w.roomFor(p, { k: 'gear' })) return w.msg(p.id, 'Your bags are full.', 'err');
  const it = Object.assign({ k: 'gear' }, D.makeItem(w.rand, Math.max(D.ARENA.lvl, ch.lvl), G[4], G[2], p.cls));
  it.n = G[2] === 'weapon' ? G[3] + ' ' + it.base : G[3]; it.st.grit = (it.st.grit || 0) + 3 + G[4]; it.pvp = 1; it.bind = 'bop'; it.bound = 1; it.v = Math.round(it.v * 0.4);
  ch.amarks -= G[0]; w.give(p, it);
};
World.leaveHooks.push(function (w, e) { if (w.arQ) w.arQ = w.arQ.filter(q => !q.ids.includes(e.id)); if (e.arena) { const A = arOf(w, e); if (A) for (const team of A.teams) { const i = team.indexOf(e.id); if (i >= 0) team.splice(i, 1); } if (e.ch) sendBack(w, e); } });
if (World.SLASH) World.SLASH.arena = (w, p, a) => CMD.arenaQueue(w, p, { size: +a || 2 });

// ================= what each rider sees =================
World.meHooks.push(function (w, p, me) {
  const ch = p.ch || {};
  me.hol = D.holidaysOn(); me.carn = D.carnivalOn(); me.wk = D.weeklyOn().id;
  me.am = ch.amarks | 0; me.ar = ch.ar || {}; me.arW = ch.arW | 0; me.arN = ch.arN | 0;
  const A = arOf(w, p);
  if (A) { me.arena = { team: p.arTeam, size: A.size, on: Math.max(0, A.on - w.t), t: Math.max(0, w.t - A.on), done: A.done ? 1 : 0, win: A.winner, up: [0, 1].map(t => A.teams[t].filter(id => { const e = w.ents.get(id); return e && !e.dead; }).length), board: Object.values(A.stats).map(s => [s.n, s.t, Math.round(s.dmg), Math.round(s.heal), s.k]) };
    me.foes = (me.foes || []).concat([].concat(...A.teams).filter(id => { const e = w.ents.get(id); return e && foe(p, e); })); }
  me.arQ = w.arQ && w.arQ.find(q => q.ids.includes(p.id)) ? w.arQ.find(q => q.ids.includes(p.id)).size : 0;
  if (w._bmT !== w.t) { w._bmT = w.t; w._bm = null; for (const e of w.ents.values()) if (e.kind === 'mob' && e.ty === 'broodmother') { w._bm = e; break; } }   // 0.70.1: looked up once a tick
  const B = w._bm;
  me.wb = B ? (B.dead ? Math.max(0, Math.round(D.WORLD_BOSS.respawn - (w.t - B.deadAt))) : -1) : null;
  me.wbuf = (ch.wbuf || []).filter(b => b.until > D.now()).map(b => [b.id, b.n, Math.round((b.until - D.now()) / 1000)]);
});

if (typeof module !== 'undefined') module.exports = { D };
})(typeof window !== 'undefined' ? window : globalThis);
