// SUNDOWN REACH - 0.44: contested ground and world bosses on the page. From level 10 a small flag button sits under the
// minimap: press it to ride flagged (or stop, off contested ground). Stepping onto contested ground shows its name and
// whether you can be fought there. A world boss rising is announced in a banner.
(function () {
'use strict';
const D = WWD, W = WWW, U = UI;
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
window.EXTRA_EVENTS = window.EXTRA_EVENTS || {};
EXTRA_EVENTS.wboss = (ev) => { U.banner(ev.n + ' has risen'); U.log(ev.txt, 'lvl'); if (typeof SFX !== 'undefined' && SFX.play) SFX.play('quest'); };
let hud = null, lastWar = '', sig = '';
const prevFrame = U.frame;
U.frame = function (dt) {
  prevFrame(dt);
  const me = C.me; if (!me) return;
  if (!hud) { hud = el('div', '', ''); hud.id = 'warhud'; hud.onclick = () => C.send({ c: 'warFlag' }); document.body.append(hud); }
  const R = D.REGIONS && D.REGIONS[me.map], show = (me.l || 1) >= 10 && (me.flag || (R && R.third) || me.war || me.side);   // 0.59: flagging matters everywhere between the sides
  const s = JSON.stringify([show, me.flag, me.war || '', (me.foes || []).length, me.behind || 0]);
  if (s !== sig) {
    sig = s; hud.style.display = show ? '' : 'none';
    hud.className = me.flag ? 'on' : '';
    const foes = (me.foes || []).length, fn = foes ? ', ' + foes + ' foe' + (foes > 1 ? 's' : '') + ' near' : '';
    hud.innerHTML = (me.flag ? '⚔ Flagged' : '⚑ Not flagged') + (me.behind ? '<small>Behind enemy lines' + fn + '</small>' : me.war ? '<small>' + U.esc(me.war) + ': contested ground' + (me.flag ? fn : ', nobody can fight you') + '</small>' : me.flag && foes ? '<small>' + fn.slice(2) + '</small>' : '');
    hud.title = me.flag ? 'You ride flagged: flagged riders of the other side can fight you anywhere but the six neutral capitals, and you them. Click to stop (off contested ground).' : 'Click to ride flagged: you and flagged riders of the other side can fight anywhere but the six neutral capitals. Wins pay bounty marks.';
  }
  if ((me.war || '') !== lastWar) { if (me.war) U.banner('Contested ground: ' + me.war); lastWar = me.war || ''; }
};
})();
