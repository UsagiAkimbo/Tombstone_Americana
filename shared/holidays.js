// TOMBSTONE: AMERICANA - 0.71: holiday packs. Each holiday is one folder in holidays/ (decor modelled in Blender, quests,
// hats and costumes for creatures), named in one list, holidays/packs.js. Take a name out of that list and the holiday's
// decor, quests and costumes are gone; drop a new folder in and add its name and it is there. The calendar, hosts and
// gifts come from shared/worldevents.js (0.65); this file adds the packs on top. See docs/HOLIDAY_PACKS.md.
// - D.addHolidayPack(spec): a pack registers itself (holidays/<id>/pack.js). A pack for a holiday the calendar doesn't
//   know yet brings its dates and gets hosts in every capital.
// - D.addHolidayQuests(packId, templates): every template becomes one quest per capital, given by that capital's host,
//   open only while the holiday runs, to riders of level 5 and up, with experience and money scaled to the rider's level.
//   Objectives: holkill / holdrop (creatures, by default those in costume, no more than 8 levels below the rider),
//   talk ('host@next' or 'host@<capital>': the host in another capital) and emote (at the host or at other riders).
// - D.costumeOf(ent): which holiday piece a creature wears today, the same answer on the server and in the page
//   (a hash of its id and the day): bosses and rares always, elites and ordinary creatures by chance.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };
World.commands = World.commands || {}; World.killHooks = World.killHooks || [];
const CMD = World.commands;
const CAPS = () => D.CAPITAL_MAPS || Object.keys(D.GEO || {}).filter(k => D.GEO[k].capital && W.STARTS[k]);
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

// ================= packs =================
D.HOLIDAY_PACKS = {};        // pack id -> spec
D.HOLIDAY_PACK_ORDER = [];   // in load order
D.HOLIDAY_QUESTS = {};       // pack id -> [quest ids]
D.addHolidayPack = function (spec) {
  if (!spec || typeof spec.id !== 'string' || !/^[a-z0-9]+$/.test(spec.id)) throw new Error('holiday pack needs a lowercase id');
  const hol = spec.holiday || spec.id;
  if (!D.HOLIDAYS[hol]) {
    if (!spec.def) throw new Error('holiday pack ' + spec.id + ': the calendar has no holiday "' + hol + '" and the pack brings no def');
    if (!D.addHoliday) throw new Error('holiday pack ' + spec.id + ' needs shared/worldevents.js first');
    D.addHoliday(hol, spec.def, spec.gifts || null);
  } else if (spec.gifts) D.HOLIDAY_GIFTS[hol] = spec.gifts;
  spec.holiday = hol; spec.decor = spec.decor || {}; spec.costumes = spec.costumes || null;
  if (!D.HOLIDAY_PACKS[spec.id]) D.HOLIDAY_PACK_ORDER.push(spec.id);
  D.HOLIDAY_PACKS[spec.id] = spec;
  return spec;
};
// the packs whose holiday runs now (or at ms)
D.holidayPacksOn = function (ms) {
  const on = D.holidaysOn(ms); if (!on.length) return [];
  return D.HOLIDAY_PACK_ORDER.filter(id => on.includes(D.HOLIDAY_PACKS[id].holiday));
};
D.packOfHoliday = (hol) => D.HOLIDAY_PACK_ORDER.find(id => D.HOLIDAY_PACKS[id].holiday === hol) || null;

// ================= costumes =================
const BEAST_MODELS = { wolf: 1, coyote: 1, gator: 1, spider: 1, mastodon: 1, bird: 1 };
D.bodyKind = function (def) {
  if (!def) return null;
  if (def.model === 'human') return 'human';
  if (def.model === 'wraith' || def.model === 'wisp') return 'float';
  if (def.beast || BEAST_MODELS[def.model]) return 'beast';
  return 'float';
};
// ent: { id, ty } (a server mob, or the page's entity info { i, ty }); returns { pack, piece, body } or null
D.costumeOf = function (ent, ms) {
  if (!ent) return null;
  const id = ent.id != null ? ent.id : ent.i, ty = ent.ty, def = D.MOBS[ty];
  if (id == null || !def || def.critter || def.vendor || def.noCostume) return null;
  const packs = D.holidayPacksOn(ms); if (!packs.length) return null;
  const P = D.HOLIDAY_PACKS[packs.find(p => D.HOLIDAY_PACKS[p].costumes) || '']; if (!P) return null;
  const C = P.costumes, body = D.bodyKind(def), list = (C.pieces && C.pieces[body]) || []; if (!list.length) return null;
  const chance = def.boss ? (C.boss != null ? C.boss : 1) : (def.rare || def.named) ? (C.rare != null ? C.rare : 1) : def.elite ? (C.elite != null ? C.elite : 0.6) : (C.mob != null ? C.mob : 0.25);
  const h = hash(P.id + ':' + id + ':' + D.dayKey(ms == null ? D.now() : ms));
  if ((h % 10000) / 10000 >= chance) return null;
  return { pack: P.id, piece: list[(h >>> 14) % list.length], body };
};

// ================= quests =================
D.HOLIDAY_QUEST_MIN = 10;   // the capitals' hosts and the trains between capitals open around level 10
D.HOLIDAY_ROLE = 0.06;   // a holiday quest is worth this share of a level's experience (times its xp multiplier)
const capList = () => CAPS().slice();
function resolveNpc(spec, hol, cap) {
  if (typeof spec !== 'string' || !spec.startsWith('host')) return spec;
  const caps = capList(), at = spec.split('@')[1] || 'next';
  // "next" skips a capital that is one side's own ground (Washington, Richmond): its townsfolk won't talk to the other side
  let i = caps.indexOf(cap); const G = D.SIDE_GROUND || {};
  do i = (i + 1) % caps.length; while (G[caps[i]] && caps[i] !== cap);
  const to = at === 'next' ? caps[i] : at;
  if (!caps.includes(to)) throw new Error('holiday quest talks to an unknown capital: ' + spec);
  return 'hol_' + hol + '_' + to;
}
D.addHolidayQuests = function (packId, templates) {
  const P = D.HOLIDAY_PACKS[packId]; if (!P) throw new Error('addHolidayQuests: no pack ' + packId + ' (load its pack.js first)');
  const hol = P.holiday, all = D.HOLIDAY_QUESTS[packId] = D.HOLIDAY_QUESTS[packId] || [], made = [];   // returns the quests this call made
  for (const t of templates) {
    if (!t || typeof t.id !== 'string' || !/^[a-z0-9_]+$/.test(t.id) || !t.id.startsWith(packId)) throw new Error('holiday quest ids are lowercase and start with the pack id: ' + (t && t.id));
    if (!Array.isArray(t.obj) || !t.obj.length || t.obj.length > 3) throw new Error(t.id + ': one to three objectives');
    for (const cap of capList()) {
      const qid = t.id + '_' + cap; if (D.QUESTS[qid]) continue;
      const obj = t.obj.map(o => {
        const c = Object.assign({}, o);
        if (!['holkill', 'holdrop', 'talk', 'emote'].includes(c.k)) throw new Error(t.id + ': unknown objective ' + c.k);
        if (c.k === 'talk') c.npc = resolveNpc(c.npc || 'host@next', hol, cap);
        if (c.k === 'emote' && !own(D.EMOTES || {}, c.emote)) throw new Error(t.id + ': unknown emote ' + c.emote);
        if (c.k === 'holdrop' && !(c.ch > 0)) c.ch = 0.5;
        if (c.k === 'holkill' || c.k === 'holdrop') c.who = c.who || 'costumed';
        c.n = Math.max(1, c.n | 0); c.mobs = []; return c;
      });
      const q = {
        n: t.n, giver: 'hol_' + hol + '_' + cap, lvl: D.HOLIDAY_QUEST_MIN, req: (t.req || []).map(r => r + '_' + cap), at: null,
        text: t.text, done: t.done, obj, hol, pack: packId, tpl: t.id, xpMul: t.xp || 1, moneyMul: t.money || 1, gift: t.gift || null,
      };
      // what a quest pays depends on who turns it in; the page shows it for its own rider (D.holLvl)
      Object.defineProperty(q, 'xp', { enumerable: true, get() { return D.holidayXp(this, D.holLvl()); } });
      Object.defineProperty(q, 'money', { enumerable: true, get() { return D.holidayMoney(this, D.holLvl()); } });
      if (t.daily) { q.daily = 1; if (D.DAILY) D.DAILY[qid] = 1; }
      D.QUESTS[qid] = q; D.QUEST_ORDER.push(qid); made.push(qid); all.push(qid);
    }
  }
  return made;
};
let rewardLvl = 0;
D.holLvl = () => rewardLvl || (D.holLvlHint ? D.holLvlHint() : 10);
D.holidayXp = (q, lvl) => Math.round((D.XPNEXT[Math.min(D.MAXLVL - 1, Math.max(1, lvl))] || 2000) * D.HOLIDAY_ROLE * (q.xpMul || 1));
D.holidayMoney = (q, lvl) => Math.round((20 + 30 * Math.max(1, lvl)) * (q.moneyMul || 1));
D.isHolidayQuest = (id) => !!(D.QUESTS[id] && D.QUESTS[id].hol);
D.holidayQuestOpen = (id, ms) => { const q = D.QUESTS[id]; return !!(q && q.hol && D.holidaysOn(ms).includes(q.hol)); };

const Q = D.Q;
const baseCanTake = Q.canTake;
Q.canTake = (ch, id) => {
  const q = D.QUESTS[id]; if (!q || !q.hol) return baseCanTake(ch, id);
  if (!D.holidayQuestOpen(id) || ch.lvl < D.HOLIDAY_QUEST_MIN || !q.req.every(r => ch.qdone[r])) return false;
  return baseCanTake(ch, id);
};
const baseTurnin = CMD.turnin;
CMD.turnin = function (w, p, m) {
  const q = D.QUESTS[m.q];
  if (!q || !q.hol || !p.ch) return baseTurnin(w, p, m);
  const had = !!p.ch.quests[m.q];
  rewardLvl = p.ch.lvl;
  try { baseTurnin(w, p, m); } finally { rewardLvl = 0; }
  if (had && !p.ch.quests[m.q] && q.gift) giveGift(w, p, q.gift);
  if (had && !p.ch.quests[m.q] && p.ch.holEmo) for (const k in p.ch.holEmo) if (k.startsWith(m.q + ':')) delete p.ch.holEmo[k];
};
function giveGift(w, p, g) {
  if (g[0] === 'con' && D.CONSUMABLES[g[1]]) { if (w.give(p, { k: 'con', id: g[1], n: D.CONSUMABLES[g[1]].n, c: g[2] || 1, v: 5 }, true)) w.ev({ e: 'loot', to: p.id, txt: 'You receive ' + (g[2] || 1) + ' ' + D.CONSUMABLES[g[1]].n + '.', q: -1 }); }
  else if (g[0] === 'pet' && D.COMPANIONS && D.COMPANIONS[g[1]] && !(p.ch.pets || []).includes(g[1]) && D.petItem) { if (w.give(p, D.petItem(g[1]), true)) w.ev({ e: 'loot', to: p.id, txt: 'You receive a ' + D.COMPANIONS[g[1]].n + '!', q: -1 }); }
  else if (g[0] === 'money') { p.ch.money += g[1] | 0; }
}
function credit(w, p, qid, i, o) {
  const st = p.ch.quests[qid]; st[i] = (st[i] || 0) + 1;
  w.ev({ e: 'qp', to: p.id, txt: o.d + ': ' + st[i] + '/' + o.n, q: qid });
  const q = D.QUESTS[qid];
  if (Q.complete(p.ch, qid)) { const g = W.NPCS.find(n => n.id === q.giver); w.msg(p.id, q.n + ' complete. Return to ' + (g ? g.n : 'the host') + '.', 'quest'); }
}
// a creature counts for a holiday objective
D.holidayMobCounts = function (o, p, m, packId) {
  const def = m.def || D.MOBS[m.ty]; if (!def || def.critter || def.vendor) return false;
  if ((m.lvl || 1) < p.ch.lvl - 8) return false;
  if (o.kind && def.kind !== o.kind) return false;
  if (o.who === 'costumed') { const c = D.costumeOf(m); if (!c || c.pack !== packId) return false; }
  return true;
};
World.killHooks.push(function (w, m) {
  if (!m.lootedBy || m.kind !== 'mob') return;
  for (const pid of m.lootedBy) {
    const p = w.ents.get(pid); if (!p || p.bot || !p.ch || !p.ch.quests) continue;
    for (const qid in p.ch.quests) {
      const q = D.QUESTS[qid]; if (!q || !q.hol) continue; const st = p.ch.quests[qid];
      q.obj.forEach((o, i) => {
        if ((o.k !== 'holkill' && o.k !== 'holdrop') || (st[i] || 0) >= o.n) return;
        if (!D.holidayMobCounts(o, p, m, q.pack)) return;
        if (o.k === 'holdrop' && w.rand() > o.ch) return;
        credit(w, p, qid, i, o);
      });
    }
  }
});
// emote objectives: at the holiday host, or at other riders (each rider once)
const baseEmote = CMD.emote;
if (baseEmote) CMD.emote = function (w, p, m) {
  const before = p.emoT;
  baseEmote(w, p, m);
  if (!p.ch || !p.ch.quests || p.emoT === before || p.dead) return;
  const t = m.t && w.ents.get(m.t); if (!t || t === p || !w.same(t, p) || d2(t, p) > 15 * 15) return;
  for (const qid in p.ch.quests) {
    const q = D.QUESTS[qid]; if (!q || !q.hol) continue; const st = p.ch.quests[qid];
    q.obj.forEach((o, i) => {
      if (o.k !== 'emote' || o.emote !== m.k || (st[i] || 0) >= o.n) return;
      if (o.at === 'rider') {
        if (t.kind !== 'player' || t.bot) return;
        const k = qid + ':' + i, seen = (p.ch.holEmo = p.ch.holEmo || {})[k] = p.ch.holEmo[k] || [];
        if (seen.includes(t.name)) return w.msg(p.id, 'You\'ve already done that with ' + t.name + '. Find someone else.', 'err');
        seen.push(t.name); if (seen.length > 20) seen.shift();
      } else if (!(t.kind === 'npc' && t.npc && t.npc.hol === q.hol)) return;
      credit(w, p, qid, i, o);
    });
  }
};
const baseAbandon = CMD.abandon;
if (baseAbandon) CMD.abandon = function (w, p, m) { baseAbandon(w, p, m); if (p.ch && p.ch.holEmo && typeof m.q === 'string') for (const k in p.ch.holEmo) if (k.startsWith(m.q + ':')) delete p.ch.holEmo[k]; };

// ================= loading the packs =================
D.loadHolidayPacks = function (list) {   // the server (and the tests) load from the list; the page writes script tags (holidays/packs.js)
  const path = require('path'), fs = require('fs'), dir = path.join(__dirname, '..', 'holidays');
  const ids = list || require(path.join(dir, 'packs.js'));
  for (const id of ids) {
    if (!/^[a-z0-9]+$/.test(id)) throw new Error('bad holiday pack name in holidays/packs.js: ' + id);
    const p = path.join(dir, id, 'pack.js'); if (!fs.existsSync(p)) { console.error('holiday pack ' + id + ' has no pack.js; skipped'); continue; }
    require(p);
    const qf = path.join(dir, id, 'quests.js'); if (fs.existsSync(qf)) require(qf);
  }
  return D.HOLIDAY_PACK_ORDER.slice();
};
if (typeof module !== 'undefined' && typeof window === 'undefined' && !process.env.NO_HOLIDAY_PACKS) D.loadHolidayPacks();

if (typeof module !== 'undefined') module.exports = { D };
})(typeof window !== 'undefined' ? window : globalThis);
