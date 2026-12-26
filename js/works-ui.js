// SUNDOWN REACH - the Dungeon Finder window (I) and the Brimstone Works effects in the page.
(function () {
'use strict';
const D = WWD, W = WWW, U = UI;
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- the Dungeon Finder ----------
U.keyWin = U.keyWin || {}; U.keyWin.i = 'finder';
U.microExtra = (U.microExtra || []).concat([['finder', 'I', 'Dungeon Finder']]);
let sig = '';
const prevExtra = U.extraWin;
U.extraWin = function (name) {
  if (prevExtra) prevExtra(name);
  if (name !== 'finder') return;
  U.win('finder', 'Dungeon Finder', null, (o) => {
    const me = C.me || {}, s = JSON.stringify([me.l, me.lfg, !!me.party, me.inst, me.qd && D.WORKS_QUESTS ? D.WORKS_QUESTS.map(id => me.qd[id] ? 1 : 0) : 0]);
    if (o.body.firstChild && s === sig) return; sig = s;
    o.body.innerHTML = '';
    const role = (D.CLASSES[me.cls] || {}).role || 'dps';
    o.body.append(el('p', 'small dim', 'Pick a dungeon and the Finder puts a posse together for you: riders who are looking too, and hired guns for any empty saddle. You go straight in, and the lift out brings you back where you started. Your role: <b>' + esc(role === 'dps' ? 'damage' : role) + '</b>.'));
    for (const key of Object.keys(D.DUNGEONS)) {
      const d = D.DUNGEONS[key], low = (me.l || 1) < d.min, queued = me.lfg === key;
      const row = el('div', 'eqrow finder', `<span class="rname">${window.ICONS ? ICONS.html('d_' + key, 'di') : ''}<span><b>${esc(d.n)}</b> <span class="dim small">levels ${d.lo} to ${d.hi}</span><br><span class="small dim">${esc(d.blurb || '')}</span></span></span>`);
      const b = el('button', 'btn' + (queued ? ' ghost' : ''), queued ? 'Leave line' : low ? 'Level ' + d.min : 'Find posse');
      b.disabled = (low && !queued) || !!me.party || !!me.inst || (!!me.lfg && !queued);
      b.onclick = (e) => { e.stopPropagation(); C.send(queued ? { c: 'lfg' } : { c: 'lfg', d: key }); sig = ''; setTimeout(() => U.toggle('finder', true), 150); };
      row.append(b);
      // 0.63 Heroic: the same dungeon, harder, for riders past its level
      if (D.heroicLvl && !queued && (me.l || 1) >= D.heroicLvl(key)) { const h = el('button', 'btn ghost', 'Heroic'); h.title = 'Mobs three levels higher and tougher; every boss drops an extra epic.'; h.disabled = b.disabled; h.onclick = (e) => { e.stopPropagation(); C.send({ c: 'lfg', d: key, heroic: 1 }); sig = ''; setTimeout(() => U.toggle('finder', true), 150); }; row.append(h); }
      o.body.append(row);
    }
    if (me.party) o.body.append(el('p', 'small dim', 'You ride with a posse already. Take them to a dungeon door, or leave the posse (G) to use the Finder.'));
    else if (me.inst) o.body.append(el('p', 'small dim', 'You are inside a dungeon now.'));
    else if (me.lfg) o.body.append(el('p', 'small g', 'Looking for a posse for ' + esc((D.DUNGEONS[me.lfg] || {}).n || '') + '...'));
    o.body.append(el('p', 'small dim', 'A dungeon takes a posse of ' + (D.DUNGEON_MIN || 4) + ' to ' + (D.POSSE_MAX || 6) + '. Finish one with a Finder posse and everyone gets a bonus of money and experience when the last boss falls. Heroic opens ' + (D.HEROIC ? D.HEROIC.after : 2) + ' levels past a dungeon\'s top level.'));
  }, 380);
};

// ---------- slag pools and boss lines ----------
window.EXTRA_EVENTS = window.EXTRA_EVENTS || {};
EXTRA_EVENTS.pool = (ev) => { const map = C.me ? C.me.map : 'zone'; GFX.pool(ev.x, W.heightAt(map, ev.x, ev.z), ev.z, ev.r, ev.dur, map); };
})();
