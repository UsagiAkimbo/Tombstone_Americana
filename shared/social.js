// SUNDOWN REACH - social: chat channels and slash commands, whispers, friends and ignore, gangs (WoW's guilds), and mail.
// Gangs and mail live in world.shared, which the server saves to disk and solo play keeps in the browser.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };
const clean = (s, n) => typeof s === 'string' ? s.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, '').trim().slice(0, n) : '';
// 0.70.3: text other riders will read (gang messages, mail) goes through the chat filter; null when it may not be sent
const cleanText = (w, p, s, n) => { const t = clean(s, n); if (!t || !D.chatFilter) return t; const f = D.chatFilter(t); if (!f.ok) { if (f.why) w.msg(p.id, f.why, 'err'); return null; } return f.txt; };
const lc = (s) => String(s).toLowerCase();

D.CHANNELS = { say: 'Say', yell: 'Yell', general: 'General', trade: 'Trade', lfg: 'Looking for Posse', party: 'Posse', guild: 'Gang', officer: 'Officer', whisper: 'Whisper', system: 'System' };
D.GUILD_RANKS = ['Boss', 'Lieutenant', 'Rider'];
D.GUILD_COST = 100; D.GUILD_MAX = 100; D.FRIENDS_MAX = 50; D.MAIL_MAX = 40; D.POSTAGE = 30;
D.GUILD_NAME = /^[A-Za-z][A-Za-z' ]{2,23}$/;
const BAD = /admin|moderator|claude|anthropic|staff|official/i;
W.MAILBOXES = [{ x: 28, z: 112 }, { x: 6, z: -150 }];

// ---------------- shared state ----------------
World.initHooks.push(function (w) {
  w.shared = { guilds: {}, mail: {}, gseq: 1, mseq: 1 };
  for (const b of W.MAILBOXES) w.add({ kind: 'obj', ty: 'mailbox', name: 'Mailbox', title: 'Pony Express', map: b.map || 'zone', inst: 0, x: b.x, z: b.z, lvl: 1, hp: 1, mhp: 1, on: true, auras: [], cds: {} });
});
World.prototype.exportShared = function () { return JSON.parse(JSON.stringify(this.shared)); };
World.prototype.importShared = function (s) {
  if (!s || typeof s !== 'object') return;
  this.shared.guilds = s.guilds && typeof s.guilds === 'object' ? s.guilds : {};
  this.shared.mail = s.mail && typeof s.mail === 'object' ? s.mail : {};
  this.shared.gseq = s.gseq | 0 || 1; this.shared.mseq = s.mseq | 0 || 1;
};
// whether a character with this name exists (the server swaps in its name registry)
World.prototype.nameExists = function (n) { return !!this.byName(n) || own(this.shared.mail, lc(n)); };
World.prototype.byName = function (n) { n = lc(n); for (const e of this.ents.values()) if (e.kind === 'player' && !e.bot && lc(e.name) === n) return e; return null; };
function ensure(ch) {
  if (!Array.isArray(ch.friends)) ch.friends = [];
  if (!Array.isArray(ch.ignore)) ch.ignore = [];
  return ch;
}
const ignores = (p, name) => p.ch && Array.isArray(p.ch.ignore) && p.ch.ignore.includes(lc(name));
function guildOf(w, p) {
  const g = p.ch && p.ch.guild ? w.shared.guilds[p.ch.guild] : null;
  if (!g || !own(g.m, p.ch.name)) { if (p.ch) p.ch.guild = 0; return null; }
  return g;
}
function say(w, p, k, txt, list) {
  for (const t of list) if (t && t.kind === 'player' && !t.bot && !ignores(t, p.name)) w.ev({ e: 'chat', to: t.id, k, n: p.name, s: p.id, txt });
}
const players = (w) => [...w.ents.values()].filter(e => e.kind === 'player' && !e.bot);
function guildMsg(w, g, txt) { for (const t of players(w)) if (t.ch.guild === g.id) w.ev({ e: 'chat', to: t.id, k: 'guild', n: '', txt }); }
const sys = (w, p, txt) => w.msg(p.id, txt, 'sys');

// ---------------- chat and slash commands ----------------
const ZONE = (e) => W.areaName && W.areaName(e.map, e.x, e.z) ? W.areaName(e.map, e.x, e.z) : e.map === 'deep' ? 'The Hollow Deep' : W.scorch && W.scorch(e.x, e.z) > 0.5 ? 'The Scorch' : Math.hypot(e.x - W.TOWN.x, e.z - W.TOWN.z) < 70 ? 'Saltlick' : 'Sundown Reach';
World.zoneName = ZONE;
const SLASH = {};
SLASH.s = SLASH.say = (w, p, a) => { w.ev({ e: 'say', s: p.id, n: p.name, txt: a, map: p.map, inst: p.inst, x: p.x, z: p.z }); };
SLASH.y = SLASH.yell = (w, p, a) => say(w, p, 'yell', a, players(w).filter(t => w.same(t, p) && d2(t, p) < 160 * 160));
SLASH['1'] = SLASH.general = (w, p, a) => say(w, p, 'general', a, players(w));
SLASH['2'] = SLASH.trade = (w, p, a) => say(w, p, 'trade', a, players(w));
SLASH['3'] = SLASH.lfg = (w, p, a) => say(w, p, 'lfg', a, players(w));
SLASH.p = SLASH.party = (w, p, a) => { const pt = w.partyOf(p); if (!pt) return w.msg(p.id, 'You aren\'t in a posse.', 'err'); say(w, p, 'party', a, w.members(p)); };
SLASH.g = SLASH.gang = SLASH.guild = (w, p, a) => { const g = guildOf(w, p); if (!g) return w.msg(p.id, 'You aren\'t in a gang.', 'err'); say(w, p, 'guild', a, players(w).filter(t => t.ch.guild === g.id)); };
SLASH.o = SLASH.officer = (w, p, a) => { const g = guildOf(w, p); if (!g || g.m[p.name] > 1) return w.msg(p.id, 'Only gang lieutenants can use that.', 'err'); say(w, p, 'officer', a, players(w).filter(t => t.ch.guild === g.id && g.m[t.name] <= 1)); };
function whisper(w, p, name, txt) {
  const t = w.byName(name);
  if (!t || t === p) return w.msg(p.id, (name || 'Nobody') + ' is not riding right now.', 'err');
  if (ignores(t, p.name)) return w.msg(p.id, t.name + ' is not listening to you.', 'err');
  // 0.70.3: no pestering: five whispers a minute to someone who hasn't answered is the most
  const now = w.t, q = (p.wsp = p.wsp || {}); q[t.id] = (q[t.id] || []).filter(x => now - x < 60); if (q[t.id].length >= 5) return w.msg(p.id, 'Give ' + t.name + ' a chance to answer first.', 'err');
  q[t.id].push(now); if (t.wsp) delete t.wsp[p.id];
  w.ev({ e: 'chat', to: t.id, k: 'whisper', n: p.name, s: p.id, txt }); t.lastWhisper = p.name;
  w.ev({ e: 'chat', to: p.id, k: 'whisper', n: t.name, out: 1, txt });
}
SLASH.w = SLASH.whisper = SLASH.tell = (w, p, a) => {
  const la = lc(a); let best = null;                     // names can hold spaces, so match the longest online name
  for (const t of players(w)) { const n = lc(t.name); if (la.startsWith(n + ' ') && (!best || n.length > best.length)) best = n; }
  const i = best ? best.length : a.indexOf(' ');
  if (i < 1) return w.msg(p.id, 'Usage: /w Name message', 'err'); whisper(w, p, a.slice(0, i), a.slice(i + 1).trim());
};
SLASH.r = SLASH.reply = (w, p, a) => { if (!p.lastWhisper) return w.msg(p.id, 'Nobody has whispered you yet.', 'err'); whisper(w, p, p.lastWhisper, a); };
SLASH.roll = (w, p) => { const v = 1 + Math.floor(w.rand() * 100); for (const t of players(w)) if (w.same(t, p) && d2(t, p) < 40 * 40) w.ev({ e: 'chat', to: t.id, k: 'system', n: '', txt: p.name + ' rolls ' + v + ' (1-100).' }); };
SLASH.who = (w, p) => {
  const list = players(w).slice(0, 25).map(t => t.name + ' (' + t.ch.lvl + ' ' + D.CLASSES[t.cls].n + ', ' + ZONE(t) + ')');
  sys(w, p, list.length + ' rider' + (list.length === 1 ? '' : 's') + ' online: ' + list.join(', '));
};
SLASH.friend = (w, p, a) => CMD.friendAdd(w, p, { n: a }); SLASH.unfriend = (w, p, a) => CMD.friendDel(w, p, { n: a });
SLASH.ignore = (w, p, a) => CMD.ignoreAdd(w, p, { n: a }); SLASH.unignore = (w, p, a) => CMD.ignoreDel(w, p, { n: a });
SLASH.ginvite = (w, p, a) => CMD.ginvite(w, p, { n: a }); SLASH.gquit = (w, p) => CMD.gleave(w, p, {}); SLASH.gkick = (w, p, a) => CMD.gkick(w, p, { n: a });
SLASH.gpromote = (w, p, a) => CMD.grank(w, p, { n: a, up: 1 }); SLASH.gdemote = (w, p, a) => CMD.grank(w, p, { n: a, up: 0 }); SLASH.gmotd = (w, p, a) => CMD.gmotd(w, p, { txt: a });
SLASH.invite = (w, p, a) => CMD.invite && CMD.invite(w, p, { n: a });
SLASH.help = (w, p) => sys(w, p, 'Chat: /s say, /y yell, /1 General, /2 Trade, /3 Looking for Posse, /p posse, /g gang, /o officers, /w Name whisper, /r reply. Also /who, /roll, /friend, /ignore, /invite, /ginvite, /gquit, /gkick, /gpromote, /gdemote, /gmotd, /duel Name, /yield, /report Name what happened.');
SLASH.report = (w, p) => sys(w, p, 'Reports go to the server keeper when you ride online.');   // 0.70.2: the server replaces this
World.SLASH = SLASH;
World.slash = function (w, p, txt) {
  const m = /^\/(\S+)\s*([\s\S]*)$/.exec(txt); if (!m) return;
  const k = lc(m[1]); if (!own(SLASH, k)) return w.msg(p.id, 'Unknown command /' + k.slice(0, 12) + '. Type /help.', 'err');
  const a = m[2].trim(); if (!a && /^(s|say|y|yell|1|2|3|general|trade|lfg|p|party|g|guild|o|officer|r|reply)$/.test(k)) return;
  SLASH[k](w, p, a);
};

// ---------------- friends, ignore, gangs, mail: commands ----------------
World.commands = World.commands || {};
const CMD = World.commands;
CMD.friendAdd = function (w, p, m) {
  const ch = ensure(p.ch), n = clean(m.n, 16); if (!n) return;
  if (lc(n) === lc(p.name)) return w.msg(p.id, 'You are already your own best friend.', 'err');
  if (!w.nameExists(n)) return w.msg(p.id, 'There is no rider named ' + n + '.', 'err');
  if (ch.friends.some(f => lc(f) === lc(n))) return; if (ch.friends.length >= D.FRIENDS_MAX) return w.msg(p.id, 'Your friends list is full.', 'err');
  const t = w.byName(n); ch.friends.push(t ? t.name : n); sys(w, p, n + ' added to your friends.');
};
CMD.friendDel = function (w, p, m) { const ch = ensure(p.ch), n = lc(clean(m.n, 16)), i = ch.friends.findIndex(f => lc(f) === n); if (i >= 0) ch.friends.splice(i, 1); };
CMD.ignoreAdd = function (w, p, m) { const ch = ensure(p.ch), n = lc(clean(m.n, 16)); if (!n || n === lc(p.name) || ch.ignore.includes(n) || ch.ignore.length >= 50) return; ch.ignore.push(n); sys(w, p, 'You are ignoring ' + n + '.'); };
CMD.ignoreDel = function (w, p, m) { const ch = ensure(p.ch), i = ch.ignore.indexOf(lc(clean(m.n, 16))); if (i >= 0) ch.ignore.splice(i, 1); };
CMD.gcreate = function (w, p, m) {
  const n = clean(m.n, 24).replace(/\s+/g, ' ');
  if (guildOf(w, p)) return w.msg(p.id, 'Leave your gang first.', 'err');
  if (!D.GUILD_NAME.test(n) || BAD.test(n)) return w.msg(p.id, 'Gang names are 3 to 24 letters, spaces or apostrophes.', 'err');
  if (D.nameAllowed && !D.nameAllowed(n)) return w.msg(p.id, 'That gang name isn\'t allowed here.', 'err');
  for (const id in w.shared.guilds) if (lc(w.shared.guilds[id].n) === lc(n)) return w.msg(p.id, 'A gang by that name already rides.', 'err');
  if (p.ch.money < D.GUILD_COST) return w.msg(p.id, 'Founding a gang costs ' + D.money(D.GUILD_COST) + '.', 'err');
  p.ch.money -= D.GUILD_COST;
  const id = 'g' + (w.shared.gseq++); w.shared.guilds[id] = { id, n, motd: '', m: { [p.name]: 0 }, made: Date.now() }; p.ch.guild = id;
  w.msg(p.id, 'You founded ' + n + '. Invite riders from the Social window (O) or with /ginvite Name.', 'lvl'); World.fire && World.fire(w, p, 'guild', 'found');
};
CMD.ginvite = function (w, p, m) {
  const g = guildOf(w, p); if (!g || g.m[p.name] > 1) return w.msg(p.id, 'Only a gang boss or lieutenant can invite.', 'err');
  const t = w.byName(clean(m.n, 16)); if (!t || t === p) return w.msg(p.id, 'No rider by that name is riding right now.', 'err');
  if (guildOf(w, t)) return w.msg(p.id, t.name + ' already rides with a gang.', 'err');
  if (Object.keys(g.m).length >= D.GUILD_MAX) return w.msg(p.id, 'Your gang is full.', 'err');
  if (ignores(t, p.name)) return w.msg(p.id, t.name + ' is not listening to you.', 'err');
  t.ginv = { g: g.id, from: p.name, t: w.t }; w.ev({ e: 'ginv', to: t.id, from: p.name, g: g.n }); sys(w, p, 'You invited ' + t.name + ' to ' + g.n + '.');
};
CMD.gaccept = function (w, p) {
  const inv = p.ginv; p.ginv = null; if (!inv || w.t - inv.t > 120 || guildOf(w, p)) return;
  const g = w.shared.guilds[inv.g]; if (!g || Object.keys(g.m).length >= D.GUILD_MAX) return;
  g.m[p.name] = 2; p.ch.guild = g.id; guildMsg(w, g, p.name + ' joined the gang.'); World.fire && World.fire(w, p, 'guild', 'join');
};
function removeMember(w, g, name) {
  delete g.m[name]; const t = w.byName(name); if (t && t.ch.guild === g.id) t.ch.guild = 0;
  const left = Object.keys(g.m);
  if (!left.length) { delete w.shared.guilds[g.id]; return; }
  if (!left.some(n => g.m[n] === 0)) { const heir = left.sort((a, b) => g.m[a] - g.m[b])[0]; g.m[heir] = 0; guildMsg(w, g, heir + ' now leads the gang.'); }
}
CMD.gleave = function (w, p) { const g = guildOf(w, p); if (!g) return; guildMsg(w, g, p.name + ' left the gang.'); removeMember(w, g, p.name); sys(w, p, 'You left ' + g.n + '.'); };
const member = (g, n) => Object.keys(g.m).find(k => lc(k) === lc(clean(n, 16)));
CMD.gkick = function (w, p, m) {
  const g = guildOf(w, p); if (!g) return; const k = member(g, m.n); if (!k || k === p.name) return;
  if (g.m[p.name] > 1 || g.m[k] <= g.m[p.name]) return w.msg(p.id, 'You can only remove riders ranked below you.', 'err');
  guildMsg(w, g, k + ' was removed from the gang by ' + p.name + '.'); removeMember(w, g, k);
};
CMD.grank = function (w, p, m) {
  const g = guildOf(w, p); if (!g || g.m[p.name] !== 0) return w.msg(p.id, 'Only the gang boss can change ranks.', 'err');
  const k = member(g, m.n); if (!k || k === p.name) return;
  if (m.up && g.m[k] === 1) { g.m[k] = 0; g.m[p.name] = 1; guildMsg(w, g, p.name + ' handed the gang to ' + k + '.'); return; }
  g.m[k] = m.up ? Math.max(1, g.m[k] - 1) : Math.min(2, g.m[k] + 1); guildMsg(w, g, k + ' is now ' + D.GUILD_RANKS[g.m[k]] + '.');
};
CMD.gmotd = function (w, p, m) { const g = guildOf(w, p); if (!g || g.m[p.name] > 1) return; const mt = cleanText(w, p, m.txt, 140); if (mt === null) return; g.motd = mt; guildMsg(w, g, 'Gang message: ' + g.motd); };

// mail: only at a mailbox
const atBox = (w, p) => W.MAILBOXES.some(b => (b.map || 'zone') === p.map && d2(b, p) < 10 * 10);
const box = (w, n) => { const k = lc(n); if (!own(w.shared.mail, k)) w.shared.mail[k] = []; return w.shared.mail[k]; };
const baseTalk = CMD.talk;
CMD.talk = function (w, p, m) {
  const t = w.ents.get(m.id);
  if (t && t.kind === 'obj' && t.ty === 'mailbox') { if (w.same(t, p) && !p.dead && d2(t, p) < 10 * 10) { p.mailOpen = true; w.ev({ e: 'mailbox', to: p.id }); } return; }
  return baseTalk(w, p, m);
};
CMD.mailSend = function (w, p, m) {
  if (!atBox(w, p)) return; const ch = p.ch;
  const to = clean(m.to, 16), sub0 = cleanText(w, p, m.sub, 60), body = cleanText(w, p, m.body, 500); if (sub0 === null || body === null) return; const sub = sub0 || '(no subject)';
  const money = Number.isInteger(m.money) && m.money > 0 && m.money <= 1e7 ? m.money : 0;
  const ii = Number.isInteger(m.i) && m.i >= 0 && m.i < ch.bags.length ? m.i : -1;
  if (!to || lc(to) === lc(p.name)) return w.msg(p.id, 'Who is it for?', 'err');
  if (!w.nameExists(to)) return w.msg(p.id, 'There is no rider named ' + to + '.', 'err');
  if (ch.money < money + D.POSTAGE) return w.msg(p.id, 'You need ' + D.money(money + D.POSTAGE) + ' (postage is ' + D.money(D.POSTAGE) + ').', 'err');
  const b = box(w, to); if (b.length >= D.MAIL_MAX) return w.msg(p.id, to + '\'s mailbox is full.', 'err');
  if (ii >= 0 && ch.bags[ii] && ch.bags[ii].bound) return w.msg(p.id, ch.bags[ii].n + ' is bound to you and can\'t be mailed.', 'err');
  const it = ii >= 0 ? ch.bags.splice(ii, 1)[0] : null;
  ch.money -= money + D.POSTAGE;
  b.push({ id: w.shared.mseq++, from: p.name, sub, body, money, item: it, t: Date.now(), read: 0 });
  w.ev({ e: 'loot', to: p.id, txt: 'Letter sent to ' + to + '.', q: -1 });
  const t = w.byName(to); if (t) w.msg(t.id, 'You have new mail.', 'sys');
};
const letter = (w, p, id) => { const b = box(w, p.name); const i = b.findIndex(l => l.id === id); return i >= 0 ? [b, i, b[i]] : null; };
CMD.mailRead = function (w, p, m) { if (!atBox(w, p)) return; const f = letter(w, p, m.id); if (f) f[2].read = 1; };
CMD.mailTake = function (w, p, m) {
  if (!atBox(w, p)) return; const f = letter(w, p, m.id); if (!f) return; const L = f[2];
  if (L.money) { p.ch.money += L.money; w.ev({ e: 'loot', to: p.id, txt: 'You take ' + D.money(L.money) + ' from the letter.', q: -1 }); L.money = 0; }
  if (L.item) { if (!w.roomFor(p, L.item)) return w.msg(p.id, 'Your bags are full.', 'err'); w.give(p, L.item); L.item = null; }
  L.read = 1;
};
CMD.mailDel = function (w, p, m) { if (!atBox(w, p)) return; const f = letter(w, p, m.id); if (!f) return; if (f[2].money || f[2].item) return w.msg(p.id, 'Take what\'s inside first.', 'err'); f[0].splice(f[1], 1); };

// room in the bags for an item (stacks join a partial stack)
World.prototype.roomFor = function (p, it) {
  const b = p.ch.bags; if (b.length < this.cap(p)) return true;
  return it.k !== 'gear' && b.some(x => x.k === it.k && x.n === it.n && x.c < 20);
};
// letters from the game itself (the trading post, refunds): no postage, a higher cap
World.prototype.sendMail = function (to, from, sub, body, money, item) {
  const b = box(this, to); if (b.length >= D.MAIL_MAX * 2) b.splice(b.findIndex(l => !l.money && !l.item) >>> 0, 1);
  b.push({ id: this.shared.mseq++, from, sub: String(sub).slice(0, 60), body: String(body || '').slice(0, 500), money: money | 0, item: item || null, t: Date.now(), read: 0 });
  const t = this.byName(to); if (t) this.msg(t.id, 'You have new mail.', 'sys');
};

// ---------------- what each player sees ----------------
World.tickHooks.push(function (w) { for (const p of w.ents.values()) if (p.mailOpen && !atBox(w, p)) p.mailOpen = false; });
World.meHooks = World.meHooks || [];
World.meHooks.push(function (w, p, me) {
  const ch = ensure(p.ch);
  me.friends = ch.friends.map(n => { const t = w.byName(n); return t ? { n: t.name, on: 1, l: t.ch.lvl, c: t.cls, z: ZONE(t) } : { n }; });
  me.ignore = ch.ignore;
  const g = guildOf(w, p);
  if (g) me.guild = { n: g.n, r: g.m[p.name], motd: g.motd, col: g.col | 0, m: Object.keys(g.m).map(n => { const t = w.byName(n); return t ? { n, r: g.m[n], on: 1, l: t.ch.lvl, c: t.cls, z: ZONE(t) } : { n, r: g.m[n] }; }) };
  const b = own(w.shared.mail, lc(p.name)) ? w.shared.mail[lc(p.name)] : [];
  me.mailN = b.filter(l => !l.read).length;
  if (p.mailOpen) me.mail = b.slice(-40).map(l => ({ id: l.id, from: l.from, sub: l.sub, body: l.body, money: l.money, item: l.item, t: l.t, read: l.read }));
});

const SO = { ensure };
if (typeof module !== 'undefined' && module.exports) module.exports = SO; else root.WWSO = SO;
})(typeof self !== 'undefined' ? self : this);
