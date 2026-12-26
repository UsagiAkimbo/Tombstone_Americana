// SUNDOWN REACH - reputation window (U), faction goods at quartermasters, reputation gains in the log.
(function () {
'use strict';
const D = WWD, U = UI, esc = U.esc;
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
U.keyWin = U.keyWin || {}; U.keyWin.u = 'rep';
U.microExtra = (U.microExtra || []).concat([['rep', 'U', 'Reputation']]);
function bar(v) {
  const i = D.repLevel(v), L = D.REP_LEVELS[i], next = D.REP_LEVELS[i + 1], lo = L[1], hi = next ? next[1] : D.REP_MAX;
  return { name: L[0], col: L[2], pct: Math.max(0, Math.min(100, (v - lo) / (hi - lo) * 100)), txt: next ? (v - lo) + ' / ' + (hi - lo) : 'max' };
}
const prevExtra = U.extraWin;
U.extraWin = function (name) {
  if (prevExtra) prevExtra(name);
  if (name === 'rep') U.win('rep', 'Reputation', null, (o) => {
    const rep = (C.me && C.me.rep) || {};
    o.body.innerHTML = '<div class="dim small">Earned from quests for each group and from the right kills. Quartermasters sell faction goods once you are Friendly.</div>';
    for (const k in D.FACTIONS) {
      const F = D.FACTIONS[k], v = rep[k] != null ? rep[k] : F.start, b = bar(v);
      const r = el('div', 'rec', `<div class="prow"><b>${window.ICONS ? ICONS.html('f_' + k, 'pi') : ''}${esc(F.n)}</b><span style="color:${b.col}">${b.name}</span></div><div class="skillbar"><i style="width:${b.pct}%;background:${b.col}"></i></div><div class="small dim">${b.txt} · ${esc(F.d)}</div>`);
      r.title = F.d; o.body.append(r);
    }
  }, 380);
};
const prevDlg = U.dlgExtra;
U.dlgExtra = function (ty, n, body, npc) {
  if (prevDlg) prevDlg(ty, n, body, npc);
  const f = Object.keys(D.FACTIONS).find(k => D.FACTIONS[k].qm === ty); if (!f || !C.me) return;
  const v = (C.me.rep || {})[f] || 0, lv = D.repLevel(v);
  body.append(el('p', 'small', '<b>' + esc(D.FACTIONS[f].n) + ' goods</b> <span class="dim">(you are ' + D.REP_LEVELS[lv][0] + ')</span>'));
  D.FACTION_GOODS[f].forEach((G, i) => {
    const ok = lv >= G[0], nm = G[1] === 'weapon' ? G[4] + ' weapon (your class)' : G[4];
    const r = el('div', 'prow' + (ok ? '' : ' dim'), `<span><span class="cell xs" style="border-color:${D.RARITY[G[2]].c}">${U.slotIcon(G[1])}</span>${esc(nm)} <span class="small" style="color:${D.RARITY[G[2]].c}">${D.RARITY[G[2]].n} ${G[1]}</span> <span class="small dim">${D.REP_LEVELS[G[0]][0]}</span></span>`);
    const b = el('button', 'btn', D.money(G[5])); b.disabled = !ok || C.me.$ < G[5]; b.onclick = () => C.send({ c: 'factionBuy', f, i });
    r.append(b); body.append(r);
  });
};
window.EXTRA_EVENTS = window.EXTRA_EVENTS || {};
EXTRA_EVENTS.rep = (ev) => { const F = D.FACTIONS[ev.f]; if (F) U.log(F.n + ' reputation ' + (ev.v > 0 ? '+' : '') + ev.v + '.', 'xp'); };
})();
