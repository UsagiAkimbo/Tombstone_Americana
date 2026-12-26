// SUNDOWN REACH - 0.59: the Union and the Confederacy on the page. A rider made before 0.59 is asked once which side
// they ride for; a rider's side shows as a small flag on the player frame and the character sheet; riders of the
// other side who can fight you show red (C.isFoe, through me.foes); your own side's provost guards are friends.
(function () {
'use strict';
const D = WWD, U = UI;
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const ic = (k, c) => (window.ICONS ? ICONS.html(k, c) : '');
window.EXTRA_EVENTS = window.EXTRA_EVENTS || {};
EXTRA_EVENTS.side = (ev) => { U.banner('You ride for the ' + D.SIDES[ev.s].n); if (typeof SFX !== 'undefined' && SFX.play) SFX.play('bugle'); if (box) { box.remove(); box = null; } };

let box = null, badge = null, sig = '';
function ask() {
  const me = C.me; box = el('div', 'sidebox');
  const gated = (s) => D.CLASS_LIST.filter(k => D.CLASSES[k].side === s).map(k => D.CLASSES[k].name).join(' and ');
  box.innerHTML = `<h2>Which side do you ride for?</h2><p>The war never ended out here: it only went strange. Pick a side. It decides who you ride with, which capital takes you in, and who you fight when you ride flagged. You pick once.</p>`;
  const row = el('div', 'siderow');
  for (const s of ['union', 'confed']) {
    const S0 = D.SIDES[s], ok = D.sideOk(me.cls, s);
    const b = el('button', 'sidebtn big ' + s + (ok ? '' : ' off'), `${ic('f_' + s, 'si')}<b>${U.esc(S0.n)}</b><small>Capital: ${s === 'union' ? 'Washington City' : 'Richmond'}. Only the ${U.esc(D.SIDES[s].n)} has the ${U.esc(gated(s))}.</small>`);
    if (!ok) b.title = 'A ' + D.CLASSES[me.cls].name + ' rides only for the ' + D.SIDES[D.CLASSES[me.cls].side].n + '.';
    b.onclick = () => { if (!ok) return; C.send({ c: 'chooseSide', s }); };
    row.append(b);
  }
  box.append(row);
  document.body.append(box);
}
const prevFrame = U.frame;
U.frame = function (dt) { prevFrame(dt); U.sideTick(); };
U.sideTick = function () {
  const me = C.me; if (!me) return;
  if (me.sideAsk && !box && !U.isTitle) ask();
  if (!me.sideAsk && box) { box.remove(); box = null; }
  const s = me.side || '';
  if (s !== sig) {
    sig = s;
    const host = document.getElementById('pframe') || document.getElementById('player');
    if (!badge) { badge = el('div', 'sidebadge'); (host || document.body).append(badge); }
    badge.className = 'sidebadge ' + s; badge.style.display = s ? '' : 'none';
    badge.innerHTML = s ? ic('f_' + s, 'si') : ''; badge.title = s ? 'You ride for the ' + D.SIDES[s].n + '.' : '';
  }
};
U.sideAskOpen = () => !!box;
})();
