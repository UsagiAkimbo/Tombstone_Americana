// TOMBSTONE: AMERICANA - 0.64 in the page: charms, gems and sockets on the tooltips, laying a charm and setting a gem from the
// bags, unmaking gear (Alt-click with Charmwork), the Clothier's Wardrobe, and the Menagerie's counter.
(function () {
'use strict';
const D = WWD, U = UI;
const $ = (s, r) => (r || document).querySelector(s);
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
window.EXTRA_EVENTS = window.EXTRA_EVENTS || {};
const knows = (p) => !!(C.me && C.me.prof && p in C.me.prof);

// ---------- tooltips ----------
const baseTip = U.itemTip;
U.itemTip = function (it, cmp) {
  if (!it) return '';
  if (it.k === 'charm' && D.CHARMS[it.id]) { const Cd = D.CHARMS[it.id]; return `<b class="q2">${esc(it.n)}</b>${it.c > 1 ? ' x' + it.c : ''}<br><span class="g">${D.statText(Cd.st)}</span> on your ${D.SLOT_NAMES[Cd.slot].toLowerCase()}${Cd.il ? ' of level ' + Cd.il + ' or higher' : ''}<br><span class="dim">Click to lay it on the piece you wear there. One charm to a piece; a new one replaces the old. The piece becomes bound to you.</span>`; }
  if (it.k === 'gem' && D.GEMS[it.id]) { const G = D.GEMS[it.id]; return `<b style="color:${G.col}">${esc(it.n)}</b>${it.c > 1 ? ' x' + it.c : ''}<br><span class="g">${D.statText(G.st)}</span><br><span class="dim">Fits any socket. Click to choose a piece. The piece becomes bound to you.</span>`; }
  if (it.k === 'pet' && D.COMPANIONS && D.COMPANIONS[it.id]) return `<b class="q2">${esc(it.n)}</b><br>Companion<br><span class="dim">Click to make it yours. It follows you about and does nothing else. The Companions window (.) has all of yours.</span>`;
  let h = baseTip(it, cmp);
  if (it.k === 'gear') {
    let add = '';
    if (it.ench) add += `<span class="g">${esc(it.ench.n)}: ${D.statText(it.ench.st)}</span><br>`;
    for (let i = 0; i < (it.sk || 0); i++) { const g = it.gems && it.gems[i]; add += g ? `<span style="color:${(D.GEMS[g.id] || {}).col || '#ddd'}">◆ ${esc(g.n)}: ${D.statText(g.st)}</span><br>` : '<span class="dim">◇ Empty socket</span><br>'; }
    if (it.tm) add += `<span class="tmogtxt">Looks like ${esc(it.tmn || 'another piece')}</span><br>`;
    if (knows('charmwork') && D.canUnmake(it) && C.me && C.me.bags && C.me.bags.includes(it)) add += '<span class="dim small">Alt-click to unmake it (Charmwork).</span><br>';
    if (add) { const at = h.lastIndexOf('<span class="dim">Item level'); h = at >= 0 ? h.slice(0, at) + add + h.slice(at) : h + '<br>' + add; }
  }
  return h;
};
U.itemIcon = (function (base) {
  return function (it) {
    if (window.ICONS && it && /^(charm|gem|pet)$/.test(it.k)) { const h = ICONS.item(it); if (h) return h; }
    if (it && it.k === 'charm') return '<span style="color:#9fe8a0">✦</span>';
    if (it && it.k === 'gem') return `<span style="color:${(D.GEMS[it.id] || {}).col || '#ddd'}">◆</span>`;
    if (it && it.k === 'pet') return '<span style="color:#e8c070">❦</span>';
    return base(it);
  };
})(U.itemIcon);

// ---------- clicking charms, gems and companions in the bags ----------
const prevClick = U.itemClick;
U.itemClick = function (it, i) {
  if (it.k === 'charm') return C.send({ c: 'charm', b: i });
  if (it.k === 'gem') { U.gemPick = { i, id: it.id }; U.toggle('sockets', true); U.refresh('sockets'); return; }
  if (it.k === 'pet') return C.send({ c: 'learnPet', i });
  if (prevClick) prevClick(it, i);
};
// Alt-click a piece of gear in the bags to unmake it
document.addEventListener('click', (ev) => {
  if (!ev.altKey || !knows('charmwork')) return;
  const cell = ev.target.closest && ev.target.closest('.grid .cell'); if (!cell) return;
  const win = cell.closest('.win'); if (!win || !win.querySelector('.bagslots')) return;
  const i = [...cell.parentNode.children].indexOf(cell), it = C.me.bags[i];
  if (!it || !D.canUnmake(it)) return;
  ev.stopPropagation(); ev.preventDefault(); U.tip(null);
  C.send({ c: 'unmake', i });
}, true);

// ---------- windows ----------
const prevExtra = U.extraWin;
U.extraWin = function (name) {
  if (prevExtra) prevExtra(name);
  if (name === 'sockets') U.win('sockets', 'Set a gem', null, (o) => {
    const P = U.gemPick, G = P && D.GEMS[P.id], me = C.me;
    if (!G || !me) { o.body.innerHTML = '<p class="dim">Click a gem in your bags.</p>'; return; }
    o.body.innerHTML = `<p><b style="color:${G.col}">${esc(G.n)}</b> <span class="g">${D.statText(G.st)}</span></p>`;
    let any = false;
    for (const s of D.SLOTS) {
      const it = me.eq[s]; if (!it || !it.sk) continue; any = true;
      const row = el('div', 'sockrow', `<span style="color:${D.RARITY[it.q].c}">${esc(it.n)}</span>`);
      for (let k = 0; k < it.sk; k++) {
        const g = it.gems && it.gems[k];
        const b = el('button', 'btn small', g ? '◆ ' + esc(g.n) : '◇ Empty');
        b.title = g ? 'The ' + g.n + ' crumbles when another gem takes its place.' : 'Set it here';
        b.onclick = () => { C.send({ c: 'socket', b: P.i, s, i: k }); U.gemPick = null; U.toggle('sockets', false); };
        row.append(b);
      }
      o.body.append(row);
    }
    if (!any) o.body.append(el('p', 'dim', 'Nothing you wear has a socket. Finer gear (blue and better) often comes with one.'));
  }, 300);
  if (name === 'ward') U.win('ward', 'Wardrobe', (o) => o.el.classList.add('wardwin'), (o) => {
    const me = C.me, W0 = U.wardList || {};
    o.body.innerHTML = '<p class="small dim">Every piece you have worn is here by its look. Dress what you wear in any look that suits it; the piece keeps its own stats. The Clothier charges a little for each.</p>';
    for (const s of D.WARD_SLOTS) {
      const it = me.eq[s]; if (!it) continue;
      const fits = (W0[s] || []).map((e, k) => [e, k]).filter(([e]) => D.lookFits(me.cls, it, e));
      const row = el('div', 'wardrow', `<b>${D.SLOT_NAMES[s]}</b> <span style="color:${D.RARITY[it.q].c}">${esc(it.n)}</span>${it.tm ? ' <span class="tmogtxt">(looks like ' + esc(it.tmn || 'another') + ')</span>' : ''}`);
      const sel = el('select', 'wardsel'); sel.append(el('option', '', 'Choose a look (' + fits.length + ')'));
      for (const [e, k] of fits) { const op = el('option', '', esc(e.n)); op.value = String(k); sel.append(op); }
      const go = el('button', 'btn small', 'Apply ' + D.money(D.tmogCost(it)));
      go.onclick = () => { if (sel.value && sel.selectedIndex > 0) C.send({ c: 'tmog', s, k: +sel.value }); };
      row.append(sel, go);
      if (it.tm) { const rb = el('button', 'btn ghost small', 'Its own look'); rb.onclick = () => C.send({ c: 'tmog', s, k: -1 }); row.append(rb); }
      o.body.append(row);
    }
  }, 460);
};
EXTRA_EVENTS.ward = (ev) => { U.wardList = ev.w || {}; U.toggle('ward', true); U.refresh('ward'); };
EXTRA_EVENTS.tmog = () => { SFX.play('click'); setTimeout(() => { if (U.isOpen('ward')) U.refresh('ward'); if (U.isOpen('char')) U.refresh('char'); }, 250); };
EXTRA_EVENTS.charmed = (ev) => { SFX.play('quest'); U.banner(ev.n); };
EXTRA_EVENTS.socketed = (ev) => { SFX.play('quest'); };

// ---------- the Clothier and the Menagerie ----------
const prevDlg = U.dlgExtra;
U.dlgExtra = function (ty, n, body, npc) {
  if (prevDlg) prevDlg(ty, n, body, npc);
  if (!C.me) return;
  if (D.isClothier && D.isClothier(ty)) {
    const b = el('button', 'btn wide', 'Open the Wardrobe'); b.onclick = () => { C.send({ c: 'wardrobe' }); U.toggle('dlg', false); }; body.append(b);
  }
  if (D.isMenagerie && D.isMenagerie(ty)) {
    const box = el('div', 'menabox');
    for (const id of D.MENAGERIE) {
      const P = D.COMPANIONS[id], have = (C.me.pets || []).includes(id);
      const r = el('div', 'menarow', `<span class="q2">${esc(P.n)}</span> <span class="dim">${D.money(P.price)}</span>`);
      const b = el('button', 'btn small' + (have ? ' ghost' : ''), have ? 'Yours' : 'Buy'); if (have) b.disabled = true;
      b.onclick = () => C.send({ c: 'buyPet', id });
      r.append(b); box.append(r);
    }
    body.append(box);
  }
};
})();
