// SUNDOWN REACH - achievements window (Y), the gold toast when you earn one, and discovery notes for new places.
(function () {
'use strict';
const D = WWD, U = UI, esc = U.esc;
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
U.keyWin = U.keyWin || {}; U.keyWin.y = 'ach';
U.microExtra = (U.microExtra || []).concat([['ach', 'Y', 'Achievements']]);
let cat = 0, sig = '';
const baseToggle = U.toggle;
U.toggle = function (name, force) { const was = U.isOpen(name); baseToggle(name, force); if (name === 'ach' && U.isOpen('ach') !== was) C.send({ c: 'achOpen', on: U.isOpen('ach') ? 1 : 0 }); };
const prevExtra = U.extraWin;
U.extraWin = function (name) {
  if (prevExtra) prevExtra(name);
  if (name !== 'ach') return;
  U.win('ach', 'Achievements', (o) => o.el.classList.add('achwin'), (o) => {
    const me = C.me || {}, a = me.ach, s = JSON.stringify([cat, me.achPts, a]);
    if (o.body.firstChild && s === sig) return; sig = s;
    o.body.innerHTML = '';
    const done = (a && a.done) || {}, pr = (a && a.pr) || {};
    const head = el('div', 'prow', `<b>${me.achPts | 0} of ${D.ACH_TOTAL} points</b><span class="dim small">${Object.keys(done).length} of ${D.ACH.length} earned</span>`);
    o.body.append(head);
    const tabs = el('div', 'tabs');
    D.ACH_CATS.forEach((n, i) => {
      const list = D.ACH.filter(A => A.cat === i), got = list.filter(A => done[A.id]).length;
      const b = el('button', 'btn' + (cat === i ? '' : ' ghost'), (window.ICONS ? ICONS.html('ac_' + i, 'pi') : '') + esc(n) + ' <small>' + got + '/' + list.length + '</small>'); b.onclick = () => { cat = i; sig = ''; U.toggle('ach', true); };
      tabs.append(b);
    });
    o.body.append(tabs);
    if (!a) { o.body.append(el('p', 'dim small', 'Loading...')); return; }
    const box = el('div', 'achlist'); o.body.append(box);
    for (const A of D.ACH.filter(A => A.cat === cat)) {
      const got = done[A.id] != null, v = got ? A.need : (pr[A.id] || 0);
      const showBar = !got && A.need > 1;
      const shown = A.id === 'rich' ? D.money(v) + ' / ' + D.money(A.need) : v + ' / ' + A.need;
      const r = el('div', 'ach' + (got ? ' got' : ''), `<div class="achi">${window.ICONS ? ICONS.html('ac_' + A.cat) : ''}</div><div class="achp">${A.pts}</div><div class="achm"><b>${esc(A.n)}</b><div class="small dim">${esc(A.d)}</div>${showBar ? `<div class="skillbar"><i style="width:${(v / A.need * 100).toFixed(0)}%"></i></div><div class="small dim">${shown}</div>` : ''}</div><div class="achs">${got ? '✔' : ''}</div>`);
      if (A.id === 'ex_all' && a.ex) r.title = D.EXPLORE.filter(X => !X[4]).map(X => (a.ex[X[0]] ? '✔ ' : '· ') + X[0]).join('\n');
      box.append(r);
    }
  }, 460);
};
// the toast
let toastQ = [], toasting = false;
function toast() {
  if (toasting || !toastQ.length) return; toasting = true;
  const A = toastQ.shift(), t = el('div', 'achtoast', `<div class="small">Achievement earned</div><b>${esc(A.n)}</b><div class="small">${A.pts} points</div>`);
  document.body.append(t); setTimeout(() => t.classList.add('show'), 20);
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => { t.remove(); toasting = false; toast(); }, 400); }, 3800);
}
window.EXTRA_EVENTS = window.EXTRA_EVENTS || {};
EXTRA_EVENTS.ach = (ev) => { const A = D.ACH_BY[ev.id]; if (!A) return; U.log('Achievement earned: [' + A.n + '] (' + A.pts + ' points).', 'xp'); SFX && SFX.play && SFX.play('quest'); toastQ.push(A); toast(); };
EXTRA_EVENTS.explore = (ev) => { U.banner('Discovered: ' + ev.n); U.log('You discovered ' + ev.n + '.', 'xp'); };
})();
