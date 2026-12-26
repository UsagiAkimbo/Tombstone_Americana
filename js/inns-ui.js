// TOMBSTONE: AMERICANA - 0.63 in the page: the innkeeper's "make this your home", rested XP on the XP bar, day jobs, emotes
// (the chat line and the rider's pose), and the trade window between two riders.
(function () {
'use strict';
const D = WWD, U = UI;
const $ = (s, r) => (r || document).querySelector(s);
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
window.EXTRA_EVENTS = window.EXTRA_EVENTS || {};

// ---------- the inn ----------
const prevDlg = U.dlgExtra;
U.dlgExtra = function (ty, n, body, npc) {
  if (prevDlg) prevDlg(ty, n, body, npc);
  if (!D.isInn || !D.isInn(ty) || !C.me) return;
  const box = el('div', 'innbox');
  box.append(el('p', 'small dim', 'Your home: <b>' + esc(C.me.home || 'where you started') + '</b>. ' + (C.me.rs ? 'You are resting here.' : 'Stay a while at any inn, or in a capital, and you rest.')));
  const b = el('button', 'btn wide', 'Make this inn my home'); b.onclick = () => { C.send({ c: 'bind' }); U.toggle('dlg', false); };
  box.append(b); body.append(box);
};
EXTRA_EVENTS.bound = (ev) => { U.banner('Home: ' + ev.n); SFX.play('quest'); };
EXTRA_EVENTS.globe = () => { SFX.play('cast'); };
EXTRA_EVENTS.resting = (ev) => U.log(ev.on ? 'You feel rested. Kills give double experience while it lasts.' : 'You are no longer resting.', 'sys');
EXTRA_EVENTS.restxp = (ev) => U.log('Rested bonus: ' + ev.v + ' more experience.', 'xp');
// keep the client's day-job record for the quest dialogs
const prevMe = U.onMe;
U.onMe = function (old, me) { if (prevMe) prevMe(old, me); D.clientDday = (me && me.dd) || {}; };

// rested XP on the bar: a blue stretch past the current XP, and a word in the label
const prevFrame = U.frame;
let rsig = '';
U.frame = function (dt) { prevFrame(dt); U.restBar(); };
U.restBar = function () {
  const me = C.me, xb = $('#xpbar'); if (!me || !xb) return;
  let r = $('.rest', xb); if (!r) { r = el('b', 'rest'); xb.insertBefore(r, xb.firstChild.nextSibling); }
  const s = [me.rest, me.xp, me.xn, me.l, me.rs].join(',');
  if (s === rsig) return; rsig = s;
  const max = me.l >= D.MAXLVL || !me.xn;
  r.style.left = (max ? 0 : Math.min(100, me.xp / me.xn * 100)) + '%';
  r.style.width = (max ? 0 : Math.max(0, Math.min(1 - me.xp / me.xn, (me.rest || 0) / me.xn) * 100)) + '%';
  xb.classList.toggle('rested', !!me.rest && !max);
  xb.title = me.rest && !max ? 'Rested: the next ' + me.rest + ' XP from kills counts double.' + (me.rs ? ' You are resting.' : '') : (me.rs ? 'You are resting.' : '');
};

// ---------- emotes ----------
EXTRA_EVENTS.emote = (ev) => {
  U.log(ev.n + ' ' + ev.txt, 'emote');
  const e = C.ents.get(ev.s); if (e && e.st && ev.k) e.st.emote = { k: ev.k, t: 0 };
};

// ---------- trading ----------
let T = null, pick = [], money = 0;
EXTRA_EVENTS.tradeAsk = (ev) => {
  U.log(ev.from + ' wants to trade.', 'sys');
  const b = el('div', 'win', `<div class="wt">Trade</div><div class="wb"><p>${esc(ev.from)} wants to trade with you.</p></div>`); b.style.display = 'block'; b.style.top = '30%';
  const y = el('button', 'btn', 'Trade'); y.onclick = () => { C.send({ c: 'tradeYes' }); b.remove(); };
  const n = el('button', 'btn ghost', 'Decline'); n.onclick = () => { C.send({ c: 'tradeNo' }); b.remove(); };
  $('.wb', b).append(y, n); $('#wins').append(b); setTimeout(() => b.remove(), 60000);
};
EXTRA_EVENTS.trade = (ev) => { T = ev; pick = ev.mineIdx.filter(i => i >= 0); money = ev.mine.money; U.toggle('trade', true); U.refresh('trade'); };
EXTRA_EVENTS.tradeEnd = (ev) => { T = null; pick = []; money = 0; U.toggle('trade', false); if (ev.why && ev.why !== 'done') U.log(ev.why, 'sys'); else if (ev.why === 'done') SFX.play('quest'); };
const itemLine = (it) => { const c = it.k === 'gear' && D.RARITY[it.q] ? D.RARITY[it.q].c : '#d8ccb0'; return `<span style="color:${c}">${esc(it.n)}${it.c > 1 ? ' x' + it.c : ''}</span>`; };
const send = () => C.send({ c: 'tradeSet', items: pick, money });
const prevExtra = U.extraWin;
U.extraWin = function (name) {
  if (prevExtra) prevExtra(name);
  if (name !== 'trade') return;
  U.win('trade', 'Trade', null, (o) => {
    o.body.innerHTML = '';
    if (!T || !C.me) { o.body.append(el('p', 'dim', 'Target another rider and press Trade.')); return; }
    const cols = el('div', 'tradecols');
    const side = (title, off, mine) => {
      const c = el('div', 'tradecol' + (off.ok ? ' ok' : ''), `<h3>${esc(title)}${off.ok ? ' <span class="g small">ready</span>' : ''}</h3>`);
      for (let i = 0; i < D.TRADE_SLOTS; i++) {
        const it = off.items[i], s = el('div', 'tslot', it ? itemLine(it) : '<span class="dim">empty</span>');
        if (it && mine) { s.title = 'Take it back'; s.onclick = () => { pick.splice(i, 1); send(); }; }
        c.append(s);
      }
      c.append(el('div', 'small', 'Money: ' + D.money(off.money)));
      return c;
    };
    cols.append(side('You', T.mine, true), side(T.other, T.theirs, false)); o.body.append(cols);
    // what to put up: your bags
    const bag = el('div', 'tradebag'); bag.append(el('div', 'small dim', 'Click an item in your bags to put it on the table:'));
    (C.me.bags || []).forEach((it, i) => {
      if (pick.includes(i) || it.bound || it.keep) return;
      const a = el('a', 'opt small', itemLine(it)); a.onclick = () => { if (pick.length < D.TRADE_SLOTS) { pick.push(i); send(); } }; bag.append(a);
    });
    o.body.append(bag);
    const mrow = el('div', 'small', 'Money ($): '); const inp = el('input'); inp.type = 'number'; inp.min = 0; inp.step = '0.01'; inp.value = (money / 100).toFixed(2); inp.style.width = '7em';
    inp.onchange = () => { money = Math.max(0, Math.round((+inp.value || 0) * 100)); send(); }; mrow.append(inp); o.body.append(mrow);
    const ok = el('button', 'btn', T.mine.ok ? 'Waiting...' : 'Accept'); ok.disabled = !!T.mine.ok; ok.onclick = () => C.send({ c: 'tradeOk' });
    const no = el('button', 'btn ghost', 'Cancel'); no.onclick = () => C.send({ c: 'tradeNo' });
    o.body.append(ok, no, el('p', 'small dim', 'Bound items stay with their owner. A change on either side takes both "ready" marks off.'));
  }, 420);
};
// a Trade button on another rider's portrait
const prevOnTarget = U.onTarget;
U.onTarget = function () {
  if (prevOnTarget) prevOnTarget();
  const tf = $('#tframe'), row = tf && $('.tacts', tf), t = C.ents.get(C.target);
  if (!row || !t || !t.info || t.info.k !== 'p' || t.id === C.you || (t.s && t.s.f & 32)) return;
  const b = el('button', 'btn ghost', 'Trade'); b.onclick = (e) => { e.stopPropagation(); C.send({ c: 'tradeAsk', id: t.id }); }; row.append(b);
};
})();
