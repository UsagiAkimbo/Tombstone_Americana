// SUNDOWN REACH - Trading Post window: browse and bid, list from your bags, follow your lots and bids.
(function () {
'use strict';
const D = WWD, U = UI, esc = U.esc;
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const $ = (s, r) => (r || document).querySelector(s);
const cents = (s) => Math.round((parseFloat(String(s).replace(/[$,]/g, '')) || 0) * 100);
const dollars = (c) => (c / 100).toFixed(2);
const left = (s) => s < 60 ? 'under a minute' : s < 3600 ? Math.ceil(s / 60) + 'm' : Math.floor(s / 3600) + 'h ' + Math.floor(s % 3600 / 60) + 'm';
const stop = (i) => { i.addEventListener('keydown', (e) => e.stopPropagation()); return i; };
let tab = 'browse', query = { q: '', cat: 'all', page: 0, sort: 'time' }, res = null, pick = -1, wasNear = false;
const search = (extra) => C.send(Object.assign({ c: 'mkSearch', tab }, tab === 'browse' ? query : { page: query.page }, extra || {}));

const prevDlg = U.dlgExtra;
U.dlgExtra = function (ty, n, body, npc) {
  if (prevDlg) prevDlg(ty, n, body, npc);
  if (!(D.isAuctioneer ? D.isAuctioneer(ty) : ty === 'auctioneer')) return;
  const b = el('button', 'btn', 'Open the Trading Post'); b.onclick = () => { U.toggle('dlg', false); open(); }; body.append(b);
};
function open() { tab = 'browse'; res = null; U.toggle('market', true); search(); }
U.openMarket = open;
const prevMark = U.npcMarkExtra;
U.npcMarkExtra = (e) => (D.isAuctioneer ? D.isAuctioneer(e.info.ty) : e.info.ty === 'auctioneer') ? '⚖' : (prevMark ? prevMark(e) : '');

const prevExtra = U.extraWin;
U.extraWin = function (name) {
  if (prevExtra) prevExtra(name);
  if (name !== 'market') return;
  U.win('market', 'Trading Post', (o) => { o.body.innerHTML = '<div class="tabs mk-tabs"></div><div class="mk-top"></div><div class="mk-list"></div><div class="mk-foot small dim"></div>'; o.el.classList.add('mkwin'); },
    (o) => { const f = $('.mk-foot', o.body); if (f && C.me) f.textContent = 'Your money: ' + D.money(C.me.$) + '. Bought goods and sale money arrive by mail.'; if (tab === 'sell') renderSell(o, true); }, 560);
};
function win() { return U.isOpen('market') ? document.querySelector('.mkwin') : null; }
function render() {
  const w = win(); if (!w) return; const body = $('.wb', w);
  const tabs = $('.mk-tabs', body); tabs.innerHTML = '';
  for (const [k, n] of [['browse', 'Browse'], ['sell', 'Sell'], ['mine', 'My lots'], ['bids', 'My bids']]) {
    const b = el('button', 'btn' + (tab === k ? '' : ' ghost'), n); b.onclick = () => { tab = k; res = null; query.page = 0; pick = -1; render(); if (k !== 'sell') search(); }; tabs.append(b);
  }
  const top = $('.mk-top', body); top.innerHTML = '';
  if (tab === 'browse') {
    const row = el('div', 'prow');
    const q = stop(el('input', 'inp')); q.placeholder = 'Search by name'; q.value = query.q; q.maxLength = 30;
    const cat = stop(el('select', 'inp')); for (const k in D.MK_CATS) { const op = el('option', null, D.MK_CATS[k]); op.value = k; cat.append(op); } cat.value = query.cat;
    const so = stop(el('select', 'inp')); for (const [k, n] of [['time', 'Ending soonest'], ['price', 'Cheapest'], ['level', 'Highest level']]) { const op = el('option', null, n); op.value = k; so.append(op); } so.value = query.sort;
    const go = el('button', 'btn', 'Search');
    const run = () => { query = { q: q.value.trim(), cat: cat.value, sort: so.value, page: 0 }; search(); };
    go.onclick = run; q.addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); }); cat.onchange = run; so.onchange = run;
    row.append(q, cat, so, go); top.append(row);
  }
  if (tab === 'sell') renderSell(null); else renderList();
}
function itemCell(it) {
  const s = el('span', 'mk-it', '<span class="cell xs" style="border-color:' + U.itemCol(it) + '">' + U.itemIcon(it) + '</span>' + esc(it.n) + (it.c > 1 ? ' <span class="dim">x' + it.c + '</span>' : '') + (it.l ? ' <span class="small dim">L' + it.l + '</span>' : ''));
  s.style.color = it.q != null && D.RARITY[it.q] ? D.RARITY[it.q].c : '#e8dcc0';
  s.onmouseenter = (e) => U.tip(U.itemTip(it, !!it.s), e); s.onmouseleave = () => U.tip(null); return s;
}
function renderList() {
  const w = win(); if (!w) return; const box = $('.mk-list', w); box.innerHTML = '';
  if (!res) { box.append(el('p', 'dim', 'Looking...')); return; }
  if (!res.rows.length) box.append(el('p', 'dim', tab === 'mine' ? 'You have nothing up. List goods on the Sell tab.' : tab === 'bids' ? 'You hold no top bids.' : 'Nothing matches.'));
  for (const r of res.rows) {
    const row = el('div', 'mk-row');
    const a = el('div', 'mk-a'); a.append(itemCell(r.it)); a.append(el('div', 'small dim', (r.mine ? 'Your lot' : 'from ' + esc(r.s)) + ' · ' + left(r.left) + ' left' + (r.hi === 2 ? ' · <span class="g">you lead</span>' : r.hi ? ' · has bids' : '')));
    const b = el('div', 'mk-b small', 'Bid ' + D.money(r.bid) + (r.bo ? '<br>Buyout ' + D.money(r.bo) : '<br><span class="dim">no buyout</span>'));
    const c = el('div', 'mk-c');
    if (r.mine) { const x = el('button', 'btn ghost', 'Withdraw'); let armed = false; x.title = 'Your deposit stays with the post'; x.onclick = () => { if (!armed) { armed = true; x.textContent = 'Sure?'; return; } C.send({ c: 'mkCancel', id: r.id }); }; c.append(x); }
    else {
      if (r.hi !== 2) { const i = stop(el('input', 'inp mk-amt')); i.value = dollars(r.min); i.title = 'Your bid in dollars'; const bb = el('button', 'btn ghost', 'Bid'); bb.onclick = () => C.send({ c: 'mkBid', id: r.id, amt: cents(i.value), q: Object.assign({ tab }, query) }); bb.disabled = C.me && C.me.$ < r.min; c.append(i, bb); }
      if (r.bo) { const bo = el('button', 'btn', 'Buy'); bo.title = 'Buy now for ' + D.money(r.bo); bo.disabled = C.me && C.me.$ < r.bo; bo.onclick = () => C.send({ c: 'mkBuy', id: r.id, q: Object.assign({ tab }, query) }); c.append(bo); }
    }
    row.append(a, b, c); box.append(row);
  }
  if (res.pages > 1) {
    const pg = el('div', 'prow small'); const pv = el('button', 'btn ghost', '◀'); pv.disabled = res.page === 0; pv.onclick = () => { query.page = res.page - 1; search(); };
    const nx = el('button', 'btn ghost', '▶'); nx.disabled = res.page >= res.pages - 1; nx.onclick = () => { query.page = res.page + 1; search(); };
    pg.append(pv, el('span', null, 'Page ' + (res.page + 1) + ' of ' + res.pages + ' (' + res.n + ' lots)'), nx); box.append(pg);
  }
}
// sell tab: pick from bags, then price it
let sellSig = '';
function renderSell(o, soft) {
  const w = win(); if (!w || !C.me) return; const box = $('.mk-list', w);
  const bags = C.me.bags || [], sig = JSON.stringify([bags.map(b => b && b.n + (b.c || 1)), pick, C.me.$ >= 0]);
  if (soft && sig === sellSig) return; sellSig = sig;
  if (pick >= bags.length) pick = -1;
  box.innerHTML = '';
  if (pick < 0) {
    box.append(el('p', 'small dim', 'Pick something from your bags to put up.'));
    bags.forEach((it, i) => { if (!it || it.bound) return; const r = el('div', 'prow mk-pick'); r.append(itemCell(it)); const b = el('button', 'btn ghost', 'Sell this'); b.onclick = () => { pick = i; renderSell(null); }; r.append(b); box.append(r); });
    if (!bags.length) box.append(el('p', 'dim', 'Your bags are empty.'));
    return;
  }
  const it = bags[pick], val = D.mkValue(it);
  const head = el('div', 'prow'); head.append(itemCell(it)); box.append(head);
  const f = el('div', 'mailform');
  f.innerHTML = `<div class="prow"><span>Starting bid $</span><input class="inp" data-k="start"></div><div class="prow"><span>Buyout $ <span class="small dim">(blank for none)</span></span><input class="inp" data-k="bo"></div>
    <div class="prow"><span>Time</span><select class="inp" data-k="h"><option value="2">2 hours</option><option value="8">8 hours</option><option value="24" selected>24 hours</option></select></div>
    <div class="small dim mk-dep"></div><div class="small dim">A merchant pays ${D.money(val)} for it. The post keeps ${Math.round(D.MK_CUT * 100)}% of a sale and returns your deposit when it sells.</div>`;
  f.querySelectorAll('input,select').forEach(stop);
  const g = (k) => $('[data-k=' + k + ']', f);
  g('start').value = dollars(Math.max(1, Math.round(val * 1.5))); g('bo').value = dollars(Math.max(1, Math.round(val * 2.5)));
  const dep = () => { $('.mk-dep', f).textContent = 'Deposit ' + D.money(D.mkDeposit(it, +g('h').value)) + ', kept if it doesn\'t sell.'; }; g('h').onchange = dep; dep();
  const go = el('button', 'btn', 'List it'), back = el('button', 'btn ghost', 'Back');
  go.onclick = () => { const bo = g('bo').value.trim(); C.send({ c: 'mkList', i: pick, start: cents(g('start').value), bo: bo ? cents(bo) : 0, h: +g('h').value }); pick = -1; tab = 'mine'; res = null; render(); };
  back.onclick = () => { pick = -1; renderSell(null); };
  f.append(go, back); box.append(f);
}
window.EXTRA_EVENTS = window.EXTRA_EVENTS || {};
EXTRA_EVENTS.mkres = (ev) => { if (!U.isOpen('market') || tab === 'sell') return; res = ev; tab = ev.tab; render(); };
// keep the board open only while you stand at the post
const baseFrame = U.frame;
U.frame = function (dt) {
  baseFrame(dt);
  const me = C.me; if (!me) return;
  if (me.mkNear) wasNear = true; else if (wasNear) { wasNear = false; if (U.isOpen('market')) U.toggle('market', false); }
};
const prevToggle = U.toggle;
U.toggle = function (name, force) { prevToggle(name, force); if (name === 'market' && U.isOpen('market') && !win().dataset.ok) { win().dataset.ok = 1; render(); } };
})();
