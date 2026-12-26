// SUNDOWN REACH - achievements: deeds across the Reach, each worth points. Counters and checks run on the server
// (or in the page for solo play); World.fire(w, player, type, sub, n) is how other systems report deeds.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);

D.ACH_CATS = ['General', 'Quests', 'Exploration', 'Combat', 'Dungeon', 'Gallows Flats', 'Trades', 'Society'];
D.EXPLORE = [['Saltlick', 0, 100, 60], ['Coldvein Mine Yard', 5, -168, 30], ['Red Kerchief Camp', -190, 55, 30], ['Scorch Chapel', 232, -22, 25], ['Gallows Flats', 150, -110, 40], ['The Hollow Deep', 0, 0, 0]];
const repTop = (ch) => { let b = 0; for (const k in (ch.rep || {})) b = Math.max(b, ch.rep[k]); return b; };
const profTop = (ch) => { let b = 0; for (const k in (ch.prof || {})) b = Math.max(b, ch.prof[k] | 0); return b; };
// [id, category, name, description, points, need, how]: how is a function of the character, or 'type:sub' for a counter
D.ACH = [
  ['lvl5', 0, 'Saddle Sore', 'Reach level 5.', 10, 5, ch => ch.lvl],
  ['lvl10', 0, 'Seasoned Hand', 'Reach level 10.', 20, 10, ch => ch.lvl],
  ['rich', 0, 'Money in the Mattress', 'Hold $25 at once.', 10, 2500, ch => ch.money],
  ['mount', 0, 'Four Legs Better', 'Own a horse.', 10, 1, ch => (ch.mounts || []).length],
  ['stallion', 0, 'What the Scorch Gave Back', 'Own the Bone Stallion.', 20, 1, ch => (ch.mounts || []).includes('stallion') ? 1 : 0],
  ['die10', 0, 'Boot Hill Regular', 'Die 10 times.', 5, 10, 'die:*'],
  ['q5', 1, 'Odd Jobs', 'Complete 5 quests.', 10, 5, ch => Object.keys(ch.qdone || {}).length],
  ['q15', 1, 'Hired Gun', 'Complete 15 quests.', 20, 15, ch => Object.keys(ch.qdone || {}).length],
  ['qall', 1, 'Nothing Left Undone', 'Complete every quest in the Reach.', 30, 1, ch => D.QUEST_ORDER && D.QUEST_ORDER.every(id => ch.qdone && ch.qdone[id]) ? 1 : 0],
  ['ex_all', 2, 'Wanderer of the Reach', 'Visit Saltlick, the Coldvein mine yard, the Red Kerchief camp, the Scorch chapel, the Gallows Flats and the Hollow Deep.', 20, D.EXPLORE.length, ch => D.EXPLORE.filter(X => !X[4] && ((ch.ach && ch.ach.ex) || {})[X[0]]).length],
  ['k_beast', 3, 'Varmint Hunter', 'Kill 50 beasts.', 10, 50, 'kill:beast'],
  ['k_human', 3, 'Outlaw Trouble', 'Kill 50 outlaws.', 10, 50, 'kill:human'],
  ['k_undead', 3, 'Put Them Back Down', 'Kill 50 of the Hollowed dead.', 10, 50, 'kill:undead'],
  ['k_500', 3, 'Body Count', 'Kill 500 creatures.', 25, 500, 'kill:*'],
  ['duggan', 3, 'Wanted: Dead', 'Kill Black Hat Duggan.', 10, 1, 'kill:duggan'],
  ['mother', 4, 'Spider Squasher', 'Kill the Mother Spinner in the Hollow Deep.', 15, 1, 'kill:mother'],
  ['foreman', 4, 'The Deep Goes Quiet', 'Defeat the Pale Foreman.', 25, 1, 'kill:foreman'],
  ['foreman5', 4, 'Graveyard Shift', 'Defeat the Pale Foreman 5 times.', 25, 5, 'kill:foreman'],
  ['duel1', 5, 'Ten Paces', 'Win a duel.', 10, 1, 'duel:win'],
  ['duel10', 5, 'Fastest Hand in the Reach', 'Win 10 duels.', 20, 10, 'duel:win'],
  ['bg1', 5, 'First Blood on the Flats', 'Ride in a Gallows Flats match.', 10, 1, 'bg:play'],
  ['bgw1', 5, 'Flats Victor', 'Win a Gallows Flats match.', 10, 1, 'bg:win'],
  ['bgw10', 5, 'Hero of the Flats', 'Win 10 Gallows Flats matches.', 25, 10, 'bg:win'],
  ['bgk25', 5, 'Regulator', 'Defeat 25 riders on the Gallows Flats.', 15, 25, 'bg:kill'],
  ['bgc10', 5, 'Land Grabber', 'Help take 10 holdings on the Gallows Flats.', 15, 10, 'bg:cap'],
  ['gather50', 6, 'Dirt Under the Nails', 'Gather 50 times from veins and herbs.', 10, 50, 'gather:*'],
  ['skin25', 6, 'Hide and Seek', 'Skin 25 kills.', 10, 25, 'skin:*'],
  ['craft10', 6, 'Handy', 'Make 10 things.', 10, 10, 'craft:*'],
  ['prof75', 6, 'Journeyman', 'Reach 75 skill in a trade.', 15, 75, profTop],
  ['prof150', 6, 'Master of the Trade', 'Reach 150 skill in a trade.', 25, 150, profTop],
  ['outfit', 7, 'Ride Together', 'Join or found a gang.', 10, 1, ch => ch.guild ? 1 : 0],
  ['friends5', 7, 'Well Liked', 'Have 5 friends on your list.', 10, 5, ch => (ch.friends || []).length],
  ['mail', 7, 'Pony Express', 'Send 5 letters.', 5, 5, 'mail:send'],
  ['list10', 7, 'Open for Business', 'Put 10 lots up at the Trading Post.', 10, 10, 'market:list'],
  ['honored', 7, 'Pillar of the Community', 'Reach Honored with any group.', 15, 1500, repTop],
  ['exalted', 7, 'Living Legend', 'Reach Exalted with any group.', 30, 6000, repTop],
].map(a => ({ id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }));
D.ACH_BY = {}; for (const A of D.ACH) D.ACH_BY[A.id] = A;
D.ACH_TOTAL = D.ACH.reduce((s, A) => s + A.pts, 0);

const ensure = (ch) => { if (!ch.ach || typeof ch.ach !== 'object') ch.ach = {}; const a = ch.ach; a.done = a.done || {}; a.c = a.c || {}; a.ex = a.ex || {}; return a; };
const value = (ch, A) => typeof A.how === 'function' ? (A.how(ch) || 0) : (ensure(ch).c[A.how] || 0);
function earn(w, p, A) {
  const a = ensure(p.ch); if (a.done[A.id]) return;
  a.done[A.id] = Math.round(w.t);
  w.ev({ e: 'ach', to: p.id, id: A.id });
  // the news travels: nearby riders and your gang hear of it
  const txt = p.name + ' has earned the achievement [' + A.n + ']!';
  for (const t of w.ents.values()) if (t.kind === 'player' && !t.bot && t !== p && ((w.same(t, p) && Math.hypot(t.x - p.x, t.z - p.z) < 60) || (p.ch.guild && t.ch.guild === p.ch.guild)))
    w.ev({ e: 'chat', to: t.id, k: 'system', n: '', txt });
}
function check(w, p, filter) {
  for (const A of D.ACH) { if (p.ch.ach.done[A.id] || (filter && !filter(A))) continue; if (value(p.ch, A) >= A.need) earn(w, p, A); }
}
World.fire = function (w, p, type, sub, n) {
  if (!p || p.kind !== 'player' || p.bot || !p.ch || typeof type !== 'string') return;
  const a = ensure(p.ch), k = type + ':' + (sub == null ? '' : sub), all = type + ':*', inc = n || 1;
  a.c[k] = (a.c[k] || 0) + inc; if (k !== all) a.c[all] = (a.c[all] || 0) + inc;
  check(w, p, A => A.how === k || A.how === all);
};
World.achPoints = (ch) => { const a = ensure(ch); let s = 0; for (const id in a.done) if (own(D.ACH_BY, id)) s += D.ACH_BY[id].pts; return s; };

// deeds the other systems already know about
World.killHooks.push(function (w, m, s) {
  const who = new Set(); if (m.lootedBy) for (const id of m.lootedBy) who.add(id);
  for (const id of who) { const p = w.ents.get(id); if (!p || p.bot || !w.same(p, m)) continue; World.fire(w, p, 'kill', (D.MOBS[m.ty] || {}).kind || 'other'); if (m.ty === 'duggan' || m.def.boss || m.def.named) World.fire(w, p, 'kill', m.ty); }
});
const baseKill = World.prototype.kill;
World.prototype.kill = function (t, s) { const r = baseKill.call(this, t, s); if (t.kind === 'player') World.fire(this, t, 'die', t.bg ? 'bg' : 'world'); return r; };
if (World.workHooks) for (const k of ['gather', 'skin', 'craft']) { const base = World.workHooks[k]; if (base) World.workHooks[k] = function (w, p, wk) { const b0 = JSON.stringify(p.ch.bags); const r = base.apply(this, arguments); if (JSON.stringify(p.ch.bags) !== b0) World.fire(w, p, k, wk && (wk.p || wk.r) || ''); return r; }; }
const CMD = World.commands = World.commands || {};
const after = (name, type, sub, test) => { const base = CMD[name]; if (!base) return; CMD[name] = function (w, p, m) { const before = test(p); const r = base.apply(this, arguments); if (test(p) !== before) World.fire(w, p, type, sub); return r; }; };
after('mkList', 'market', 'list', p => p.ch.bags.length);
// letters: count only those that actually went out (the box's count for the recipient changes)
{ const base = CMD.mailSend; if (base) CMD.mailSend = function (w, p, m) { const n0 = w.shared && w.shared.mseq; const r = base.apply(this, arguments); if (w.shared && w.shared.mseq !== n0) World.fire(w, p, 'mail', 'send'); return r; }; }

// places
World.tickHooks.push(function (w, dt) {
  w.achT = (w.achT || 0) + dt; if (w.achT < 2) return; w.achT = 0;
  for (const p of w.ents.values()) {
    if (p.kind !== 'player' || p.bot || !p.ch) continue;
    const a = ensure(p.ch);
    for (const X of D.EXPLORE) if (!a.ex[X[0]] && (X[3] ? p.map === (X[4] || 'zone') && !p.inst && Math.hypot(p.x - X[1], p.z - X[2]) < X[3] : p.map === (X[4] || 'deep'))) { a.ex[X[0]] = 1; w.ev({ e: 'explore', to: p.id, n: X[0] }); }
    if (p.bg) { const n = 'Gallows Flats'; if (!a.ex[n]) { a.ex[n] = 1; w.ev({ e: 'explore', to: p.id, n }); } }
    check(w, p, A => typeof A.how === 'function');
  }
});
World.meHooks = World.meHooks || [];
World.meHooks.push(function (w, p, me) {
  const a = ensure(p.ch); me.achPts = World.achPoints(p.ch);
  if (p.achOpen) { const pr = {}; for (const A of D.ACH) if (!a.done[A.id]) pr[A.id] = Math.min(A.need, Math.floor(value(p.ch, A))); me.ach = { done: a.done, pr, ex: a.ex }; }
});
CMD.achOpen = function (w, p, m) { p.achOpen = !!m.on; };
const AC = { ensure, value };
if (typeof module !== 'undefined' && module.exports) module.exports = AC; else root.WWAC = AC;
})(typeof self !== 'undefined' ? self : this);
