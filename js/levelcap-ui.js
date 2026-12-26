// TOMBSTONE: AMERICANA - 0.66 in the page: the talent window scrolls now that it has fourteen rows, and shows where
// you stand on the way to 60; the Flats window says which bracket you ride in.
(function () {
'use strict';
const D = WWD, U = UI;
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const prevExtra = U.extraWin;
U.extraWin = function (name) {
  if (name === 'pvp') {   // the bracket under the Flats
    const realWin = U.win;
    U.win = (n, t, b, r, wd) => realWin(n, t, b, n === 'pvp' ? (o) => { if (r) r(o); const old = o.body.querySelector('.bgbracket'); if (old) old.remove(); if (C.me) o.body.prepend(el('p', 'small dim bgbracket', 'Battles and the Bullring match you with riders of ' + D.bracketName(D.bracket(C.me.l || 1)) + '.')); } : r, wd);
    try { if (prevExtra) prevExtra(name); } finally { U.win = realWin; }
    return;
  }
  if (prevExtra) prevExtra(name);
};
// the talent window: fourteen rows, so it scrolls, and the open rows come first in view
const prevTog = U.toggle;
U.toggle = function (name, on) {
  const r = prevTog.apply(this, arguments);
  if (name === 'talents' && U.isOpen('talents')) {
    const box = [...document.querySelectorAll('.win')].find(w => w.querySelector('.trow'));
    if (box) { box.classList.add('talwin'); const lock = box.querySelector('.trow.locked'); if (lock && lock.offsetTop) box.querySelector('.wb').scrollTop = Math.max(0, lock.offsetTop - 220); }
  }
  return r;
};
})();
