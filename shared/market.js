// SUNDOWN REACH - the Trading Post: an auction market shared by every rider. List from your bags, bid or buy outright,
// and the goods or the money come to you by mail. Traders from the territory keep a few lots on the board.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };
const lc = (s) => String(s).toLowerCase();

D.MK_HOURS = { 2: 0.05, 8: 0.15, 24: 0.3 };     // listing time -> deposit as a share of the item's value
D.MK_CUT = 0.05;                                 // the post keeps 5% of a sale
D.MK_MAX = 30;                                   // lots per rider
D.MK_PAGE = 12;
D.MK_CATS = { all: 'Everything', weapon: 'Weapons', armor: 'Armor', trinket: 'Rings, necks and trinkets', con: 'Tonics and food', mat: 'Materials', junk: 'Curios' };
D.mkCat = (it) => it.s ? (it.s === 'weapon' ? 'weapon' : it.s === 'trinket' || it.s === 'finger' || it.s === 'neck' ? 'trinket' : 'armor') : (own(D.MK_CATS, it.k) ? it.k : 'junk');
D.mkValue = (it) => Math.max(1, (it.v || 1) * (it.c || 1));
D.mkDeposit = (it, h) => Math.max(5, Math.round(D.mkValue(it) * (D.MK_HOURS[h] || 0.3)));
D.mkMinBid = (L) => L.hi ? L.bid + Math.max(1, Math.ceil(L.bid * 0.05)) : L.bid;
W.NPCS.push({ id: 'auctioneer', n: 'Elias Thorne', t: 'Trading Post', x: 22, z: 108, ry: Math.PI, col: 0x2a3a4a, hat: 0x1a1a1a, hello: 'Buy it, sell it, bid on it. Goods and money travel by Pony Express, so check your box.' });
const POST = 'Trading Post';

const now = (w) => w.clock ? w.clock() : Date.now();
const mk = (w) => { if (!w.shared.market) w.shared.market = { seq: 1, lots: [] }; return w.shared.market; };
const near = (w, p) => { if (p.dead) return false; for (const e of w.npcsAt(p)) if (e.kind === 'npc' && (D.AUCTIONEERS || ['auctioneer']).includes(e.ty) && w.same(e, p) && d2(e, p) < 12 * 12) return true; return false; };
const nm = (it) => it.n + (it.c > 1 ? ' x' + it.c : '');
const pos = (v) => Number.isInteger(v) && v > 0 && v <= 1e8;

// shared-state export picks up the market with outfits and mail
const baseImport = World.prototype.importShared;
World.prototype.importShared = function (s) { baseImport.call(this, s); if (s && s.market && Array.isArray(s.market.lots)) this.shared.market = { seq: s.market.seq | 0 || 1, lots: s.market.lots }; };

// ---------------- settling a lot ----------------
function refund(w, L, why) { if (L.hi) w.sendMail(L.hi, POST, why + ': ' + nm(L.item), 'Your bid of ' + D.money(L.bid) + ' comes back to you.', L.bid, null); }
function sell(w, L, buyer, price) {
  const lots = mk(w).lots, i = lots.indexOf(L); if (i >= 0) lots.splice(i, 1);
  if (!L.bot) { const cut = Math.round(price * D.MK_CUT); w.sendMail(L.seller, POST, 'Sold: ' + nm(L.item), (buyer || 'A buyer') + ' paid ' + D.money(price) + '. The post kept ' + D.money(cut) + ', and your deposit of ' + D.money(L.dep) + ' comes back too.', price - cut + L.dep, null); }
  if (buyer) w.sendMail(buyer, POST, 'Won: ' + nm(L.item), 'Bought from ' + L.seller + ' for ' + D.money(price) + '.', 0, L.item);
  World.fire && buyer && World.fire(w, w.byName(buyer), 'market', 'buy');
  World.fire && !L.bot && World.fire(w, w.byName(L.seller), 'market', 'sell');
}
function expire(w, L) {
  const lots = mk(w).lots, i = lots.indexOf(L); if (i >= 0) lots.splice(i, 1);
  if (L.hi) return sell(w, Object.assign(L, {}), L.hi, L.bid);
  if (!L.bot) w.sendMail(L.seller, POST, 'Expired: ' + nm(L.item), 'Nobody bought it. Here it is back.', 0, L.item);
}

// ---------------- traders who keep the board busy ----------------
function botLot(w) {
  const r = w.rand, t = now(w), name = D.BOTNAMES[Math.floor(r() * D.BOTNAMES.length)], roll = r();
  let it;
  if (roll < 0.45 && D.MATS) { const ids = Object.keys(D.MATS), id = ids[Math.floor(r() * ids.length)], M = D.MATS[id]; it = { k: 'mat', id, n: M.n, c: 1 + Math.floor(r() * 10), v: M.v }; }
  else if (roll < 0.6) { const ids = Object.keys(D.CONSUMABLES), id = ids[Math.floor(r() * ids.length)]; it = { k: 'con', id, n: D.CONSUMABLES[id].n, c: 1 + Math.floor(r() * 5), v: Math.round((D.CONSUMABLES[id].price || 40) / 5) }; }
  else { it = Object.assign({ k: 'gear' }, D.makeItem(r, 2 + Math.floor(r() * 9), r() < 0.8 ? 1 : 2, null, null)); delete it.org; }   // a listed piece looks the same once bought
  const val = D.mkValue(it), bo = Math.round(val * (2.2 + r() * 1.6)), start = Math.round(bo * (0.55 + r() * 0.2));
  return { id: mk(w).seq++, seller: name, bot: 1, item: it, bid: start, start, bo, hi: '', end: t + (2 + Math.floor(r() * 22)) * 3600e3, dep: 0, at: t };
}
World.tickHooks.push(function (w, dt) {
  w.mkT = (w.mkT || 0) + dt; if (w.mkT < 1) return; w.mkT = 0;
  const M = mk(w), t = now(w);
  for (const L of M.lots.slice()) if (L.end <= t) expire(w, L);
  // traders: keep about 24 lots of theirs on the board
  w.mkBotT = (w.mkBotT || 0) + 1;
  if (w.mkBotT >= 20 || M.lots.filter(L => L.bot).length < 12) { w.mkBotT = 0; if (M.lots.filter(L => L.bot).length < 24) M.lots.push(botLot(w)); }
  // a buyer from out of town now and then takes a fairly priced player lot
  w.mkBuyT = (w.mkBuyT || 0) + 1;
  if (w.mkBuyT >= 30) { w.mkBuyT = 0;
    const fair = M.lots.filter(L => !L.bot && L.bo && L.bo <= D.mkValue(L.item) * 3 && t - L.at > 120e3);
    if (fair.length && w.rand() < 0.35) { const L = fair[Math.floor(w.rand() * fair.length)]; refund(w, L, 'Outbid'); sell(w, L, null, L.bo); }
  }
});

// ---------------- commands ----------------
World.commands = World.commands || {};
const CMD = World.commands;
CMD.mkList = function (w, p, m) {
  if (!near(w, p)) return; const ch = p.ch, M = mk(w);
  const i = Number.isInteger(m.i) && m.i >= 0 && m.i < ch.bags.length ? m.i : -1; if (i < 0) return;
  const h = own(D.MK_HOURS, String(m.h)) ? +m.h : 24, it = ch.bags[i];
  if (it && it.bound) return w.msg(p.id, it.n + ' is bound to you and can\'t be sold at the Trading Post.', 'err');
  if (!pos(m.start)) return w.msg(p.id, 'Set a starting bid.', 'err');
  const bo = m.bo == null || m.bo === 0 ? 0 : m.bo; if (bo && (!pos(bo) || bo < m.start)) return w.msg(p.id, 'The buyout has to be at least the starting bid.', 'err');
  if (M.lots.filter(L => L.seller === p.name).length >= D.MK_MAX) return w.msg(p.id, 'You already have ' + D.MK_MAX + ' lots up.', 'err');
  const dep = D.mkDeposit(it, h); if (ch.money < dep) return w.msg(p.id, 'The deposit is ' + D.money(dep) + '.', 'err');
  ch.money -= dep; ch.bags.splice(i, 1); const t = now(w);
  M.lots.push({ id: M.seq++, seller: p.name, item: it, bid: m.start, start: m.start, bo, hi: '', end: t + h * 3600e3, dep, at: t });
  w.ev({ e: 'loot', to: p.id, txt: nm(it) + ' is up at the Trading Post for ' + h + ' hours (deposit ' + D.money(dep) + ').', q: -1 });
  CMD.mkSearch(w, p, { tab: 'mine' });
};
const lot = (w, id) => mk(w).lots.find(L => L.id === id);
CMD.mkBid = function (w, p, m) {
  if (!near(w, p)) return; const L = lot(w, m.id); if (!L || !pos(m.amt)) return;
  if (L.seller === p.name) return w.msg(p.id, 'That\'s your own lot.', 'err');
  if (L.hi === p.name) return w.msg(p.id, 'You already hold the top bid.', 'err');
  if (L.bo && m.amt >= L.bo) return CMD.mkBuy(w, p, m);
  const min = D.mkMinBid(L); if (m.amt < min) return w.msg(p.id, 'Bid at least ' + D.money(min) + '.', 'err');
  if (p.ch.money < m.amt) return w.msg(p.id, 'You don\'t have ' + D.money(m.amt) + '.', 'err');
  p.ch.money -= m.amt; refund(w, L, 'Outbid'); L.bid = m.amt; L.hi = p.name;
  const t = now(w); if (L.end - t < 5 * 60e3) L.end = t + 5 * 60e3;   // a late bid keeps the lot open a little
  w.msg(p.id, 'You bid ' + D.money(m.amt) + ' on ' + nm(L.item) + '.', 'sys'); CMD.mkSearch(w, p, m.q || {});
};
CMD.mkBuy = function (w, p, m) {
  if (!near(w, p)) return; const L = lot(w, m.id); if (!L || !L.bo) return;
  if (L.seller === p.name) return w.msg(p.id, 'That\'s your own lot.', 'err');
  if (p.ch.money < L.bo) return w.msg(p.id, 'You need ' + D.money(L.bo) + '.', 'err');
  p.ch.money -= L.bo; refund(w, L, 'Bought out'); sell(w, L, p.name, L.bo);
  w.msg(p.id, 'Bought ' + nm(L.item) + '. It\'s waiting in your mailbox.', 'sys'); CMD.mkSearch(w, p, m.q || {});
};
CMD.mkCancel = function (w, p, m) {
  if (!near(w, p)) return; const L = lot(w, m.id); if (!L || L.seller !== p.name) return;
  const lots = mk(w).lots; lots.splice(lots.indexOf(L), 1); refund(w, L, 'Lot withdrawn');
  w.sendMail(p.name, POST, 'Withdrawn: ' + nm(L.item), 'You took it off the board. The deposit stays with the post.', 0, L.item);
  CMD.mkSearch(w, p, { tab: 'mine' });
};
CMD.mkSearch = function (w, p, m) {
  if (!near(w, p)) return; const t = now(w);
  if (p.mkT && t - p.mkT < 250 && !m.tab) return; p.mkT = t;
  const q = typeof m.q === 'string' ? lc(m.q.slice(0, 30)).trim() : '', cat = own(D.MK_CATS, m.cat) ? m.cat : 'all', tab = m.tab === 'mine' || m.tab === 'bids' ? m.tab : 'browse';
  let list = mk(w).lots.filter(L => tab === 'mine' ? L.seller === p.name : tab === 'bids' ? L.hi === p.name : true);
  if (q) list = list.filter(L => lc(L.item.n).includes(q));
  if (cat !== 'all') list = list.filter(L => D.mkCat(L.item) === cat);
  const lvl = Number.isInteger(m.lvl) ? m.lvl : 0; if (lvl) list = list.filter(L => (L.item.l || 1) <= lvl);
  const sort = m.sort === 'price' ? (a, b) => (a.bo || a.bid) - (b.bo || b.bid) : m.sort === 'level' ? (a, b) => (b.item.l || 0) - (a.item.l || 0) : (a, b) => a.end - b.end;
  list.sort(sort);
  const pages = Math.max(1, Math.ceil(list.length / D.MK_PAGE)), page = Math.max(0, Math.min(pages - 1, m.page | 0));
  const rows = list.slice(page * D.MK_PAGE, page * D.MK_PAGE + D.MK_PAGE).map(L => ({ id: L.id, it: L.item, bid: L.bid, min: D.mkMinBid(L), bo: L.bo, hi: L.hi ? (L.hi === p.name ? 2 : 1) : 0, mine: L.seller === p.name ? 1 : 0, s: L.seller, left: Math.max(0, Math.round((L.end - t) / 1000)) }));
  w.ev({ e: 'mkres', to: p.id, rows, page, pages, n: list.length, tab });
};
// walking up to the auctioneer opens the board (the dialog also has a button)
World.meHooks = World.meHooks || [];
World.meHooks.push(function (w, p, me) { me.mkNear = near(w, p) ? 1 : 0; });

const MK = { botLot };
if (typeof module !== 'undefined' && module.exports) module.exports = MK; else root.WWMK = MK;
})(typeof self !== 'undefined' ? self : this);
