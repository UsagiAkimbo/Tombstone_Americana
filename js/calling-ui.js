// SUNDOWN REACH - Calling trainers: the training list in a trainer's dialog, locked look for untrained abilities on
// the action bar, the trainer mark over their heads.
(function () {
'use strict';
const D = WWD, U = UI;
const $ = (s, r) => (r || document).querySelector(s);
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
const esc = U.esc;

// true when an ability of your Calling has reached its level but hasn't been trained
U.untrained = (ab) => { const me = C.me, A = D.ABILITIES[ab]; return !!(me && A && A.cls === me.cls && D.trainable(ab) && A.lvl <= me.l && Array.isArray(me.kn) && !me.kn.includes(ab)); };
U.canTrainCount = () => { const me = C.me; if (!me || !Array.isArray(me.kn)) return 0; return (D.CLASS_ABILITIES[me.cls] || []).filter(U.untrained).length; };

const prevDlg = U.dlgExtra;
U.dlgExtra = function (ty, n, body, npc) {
  if (prevDlg) prevDlg(ty, n, body, npc);
  const T = D.CALLING_TRAINER_BY[ty]; if (!T || !C.me) return;
  const me = C.me, cls = me.cls, CL = D.CLASSES[cls];
  if (T.calling !== '*' && T.calling !== cls) {
    const mine = D.trainerFor(cls);
    body.append(el('p', 'small', `I only train ${esc(D.CLASSES[T.calling].name)}s. For a ${esc(CL.name)}, look for ${esc(mine.n)} in Saltlick${D.CALLING_TRAINERS.some(x => x.calling === '*') ? ', or Abner Vail in Cinder Gap' : ''}.`));
    return;
  }
  body.append(el('h3', 'trainh', `${window.ICONS ? ICONS.html('c_' + cls, 'ci') : ''}${esc(CL.name)} training`));
  const list = el('div', 'trainlist');
  let total = 0, any = 0;
  for (const ab of D.CLASS_ABILITIES[cls]) {
    if (!D.trainable(ab)) continue;
    const A = D.ABILITIES[ab], known = me.kn && me.kn.includes(ab), ready = A.lvl <= me.l, cost = D.trainCost(A.lvl);
    const row = el('div', 'eqrow trainrow' + (known ? ' known' : ready ? '' : ' later'), `<span><span class="cell xs">${A.icon}</span>${esc(A.name)} <small class="dim">level ${A.lvl}</small></span>`);
    row.onmouseenter = (e) => U.tip(`<b>${esc(A.name)}</b><br>${esc(A.desc)}`, e); row.onmouseleave = () => U.tip(null);
    if (known) row.append(el('b', 'g', 'Known'));
    else if (!ready) row.append(el('b', 'dim', D.money(cost)));
    else {
      total += cost; any++;
      const b = el('button', 'btn' + (me.$ < cost ? ' ghost' : ''), 'Train ' + D.money(cost)); b.disabled = me.$ < cost;
      b.onclick = (e) => { e.stopPropagation(); U.tip(null); C.send({ c: 'trainCalling', ab }); };
      row.append(b);
    }
    list.append(row);
  }
  body.append(list);
  if (any > 1) { const b = el('button', 'btn wide', `Train all (${D.money(total)})`); b.disabled = me.$ < Math.min(...D.CLASS_ABILITIES[cls].filter(U.untrained).map(a => D.trainCost(D.ABILITIES[a].lvl))); b.onclick = () => C.send({ c: 'trainAll' }); body.append(b); }
  if (!any) body.append(el('p', 'dim small', me.l >= D.MAXLVL ? 'You know everything I can teach.' : 'Nothing new for you yet. Come back when you\'ve gained a level or two.'));
};

const prevMark = U.npcMarkExtra;
U.npcMarkExtra = (e) => {
  const T = e.info && D.CALLING_TRAINER_BY[e.info.ty];
  if (T) return C.me && (T.calling === '*' || T.calling === C.me.cls) && U.canTrainCount() ? '⚔!' : '⚔';
  return prevMark ? prevMark(e) : '';
};

window.EXTRA_EVENTS = window.EXTRA_EVENTS || {};
EXTRA_EVENTS.trained = (ev) => { if (ev.to !== C.you) return; if (window.SFX) SFX.play('lvl'); if (U.flashSlot) U.flashSlot(ev.ab); };
})();
