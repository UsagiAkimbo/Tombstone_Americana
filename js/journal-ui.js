// SUNDOWN REACH - 0.58: the Frontier Journal window (T) and the fishing prompt.
// The journal has four pages: Keepsakes (each region's four curios, found or still a mystery, and its keepsake box),
// the Trophy Wall (a place for every family's trophy), the Catch Log (every fish you have landed and the biggest you
// have weighed) and the Bestiary (every creature type and family you have put down). R casts a line or reels in;
// while you fish a small prompt says what the bobber is doing, and when a fish strikes it turns into a big Reel In!
(function () {
'use strict';
const D = WWD, U = UI, esc = U.esc;
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
U.keyWin = U.keyWin || {}; U.keyWin.t = 'journal';
U.keyCmd = U.keyCmd || {}; U.keyCmd.r = () => { if (C.me) C.send({ c: 'fish' }); };
U.microExtra = (U.microExtra || []).concat([['journal', 'T', 'Frontier Journal']]);
const rname = (m) => (D.REGIONS && D.REGIONS[m] && D.REGIONS[m].n) || (m === 'zone' ? 'Sundown Reach' : m === 'basin' ? 'Brimstone Basin' : m);
let page = 'cu', sig = '', famSort = 'type';
const TABS = [['cu', 'Keepsakes'], ['tr', 'Trophy Wall'], ['fi', 'Catch Log'], ['be', 'Bestiary']];
function draw(o) {
  const me = C.me || {}, J = me.jr || { cu: {}, tr: {}, k: {}, t: {}, box: {} }, cat = me.catch || {};
  const s = JSON.stringify([page, famSort, J, cat]); if (o.body.firstChild && s === sig) return; sig = s;
  o.body.innerHTML = '';
  const nCu = Object.keys(D.CURIO).length, gotCu = Object.keys(J.cu).filter(k => D.CURIO[k]).length;
  const nTr = D.FAMILIES.length, gotTr = Object.keys(J.tr).length;
  const fishKinds = Object.keys(D.FISH), gotFish = fishKinds.filter(k => cat[k]).length;
  const gotFam = Object.keys(J.k).length;
  const tabs = el('div', 'tabs');
  const cnt = { cu: gotCu + '/' + nCu, tr: gotTr + '/' + nTr, fi: gotFish + '/' + fishKinds.length, be: gotFam + '/' + nTr };
  for (const [k, n] of TABS) { const b = el('button', 'btn' + (page === k ? '' : ' ghost'), esc(n) + ' <small>' + cnt[k] + '</small>'); b.onclick = () => { page = k; sig = ''; draw(o); }; tabs.append(b); }
  o.body.append(tabs);
  const box = el('div', 'jlist'); o.body.append(box);
  if (page === 'cu') {
    box.append(el('p', 'dim small', 'Every region keeps four keepsakes. They turn up while you gather, fish, skin and fight there. A full set pays out and gives you its keepsake box.'));
    for (const map in D.CURIO_SETS) {
      const S = D.CURIO_SETS[map], got = S.ids.filter(id => J.cu[id]).length;
      const sec = el('div', 'jset' + (got === S.ids.length ? ' done' : ''));
      sec.append(el('div', 'prow', `<b>${esc(S.n)}</b><span class="small ${got === S.ids.length ? 'g' : 'dim'}">${got}/${S.ids.length}${J.box[map] ? ' · box claimed' : ''}</span>`));
      for (const id of S.ids) { const C0 = D.CURIO[id], f = !!J.cu[id]; sec.append(el('div', 'jitem' + (f ? '' : ' no'), f ? `<b>${esc(C0.n)}</b> <span class="dim small">${esc(C0.d)}</span>` : '<span class="dim">??? · still out there in ' + esc(rname(map)) + '</span>')); }
      box.append(sec);
    }
  } else if (page === 'tr') {
    box.append(el('p', 'dim small', 'A place on the wall for every family. A trophy comes off a skinned kill now and then; elites and bosses give one more often.'));
    const grid = el('div', 'jgrid');
    for (const F of D.FAMILIES) {
      const id = D.TROPHY[F.id], M = D.MATS[id] || {}, f = !!J.tr[F.id];
      const c = el('div', 'jcell' + (f ? '' : ' no'), `<span>${f && window.ICONS ? ICONS.item({ k: 'mat', id }) : ''}</span><b>${f ? esc(M.n) : '???'}</b><small>${esc(F.n)}</small>`);
      c.title = F.n + ' family (WoW: ' + F.wow + ')' + (f ? '' : ' · not yet on the wall');
      grid.append(c);
    }
    box.append(grid);
  } else if (page === 'fi') {
    box.append(el('p', 'dim small', 'Press R facing water to cast, and R again when the bobber goes under. Cast into a school of fish for the better ones. Every region keeps a fish of legend that only bites in a school.'));
    const reg = {}; for (const m in D.WATERS) for (const f in D.WATERS[m][0]) (reg['f_' + f] = reg['f_' + f] || []).push(rname(m));
    const t = el('table', 'jtab'); t.innerHTML = '<tr><th>Fish</th><th>Biggest</th><th>Where</th></tr>';
    for (const id of fishKinds.filter(k => !D.FISH[k].legend)) { const F = D.FISH[id], f = cat[id]; const r = el('tr', f ? '' : 'no', `<td>${f ? esc(F.n) : '???'}</td><td>${f ? f + ' lb' : '·'}</td><td class="dim small">${esc((reg[id] || []).slice(0, 3).join(', '))}${(reg[id] || []).length > 3 ? '…' : ''}</td>`); t.append(r); }
    box.append(t);
    box.append(el('div', 'shophd', 'Fish of legend'));
    for (const id of fishKinds.filter(k => D.FISH[k].legend)) { const F = D.FISH[id], f = cat[id]; box.append(el('div', 'jitem' + (f ? ' legend' : ' no'), f ? `<b>${esc(F.n)}</b> · ${f} lb <span class="dim small">${esc(F.d)}</span>` : `<span class="dim">??? · in the schools of ${esc(rname(F.legend))}</span>`)); }
  } else {
    const types = D.CREATURE_TYPES || [];
    const tr = el('div', 'jtypes');
    for (const T0 of types) { const sp = el('span', 'jtype' + (J.t[T0.id] ? '' : ' no'), `<b>${esc(T0.n)}</b> <small>${J.t[T0.id] || 0}</small>`); sp.title = T0.d + ' (WoW: ' + T0.wow + ')'; tr.append(sp); }
    box.append(tr);
    const sb = el('div', 'prow small'); const b1 = el('button', 'btn' + (famSort === 'type' ? '' : ' ghost'), 'By family'), b2 = el('button', 'btn' + (famSort === 'count' ? '' : ' ghost'), 'Most hunted');
    b1.onclick = () => { famSort = 'type'; sig = ''; draw(o); }; b2.onclick = () => { famSort = 'count'; sig = ''; draw(o); }; sb.append(b1, b2); box.append(sb);
    const fams = D.FAMILIES.slice(); if (famSort === 'count') fams.sort((a, b) => (J.k[b.id] || 0) - (J.k[a.id] || 0));
    const grid = el('div', 'jgrid');
    for (const F of fams) { const n = J.k[F.id] || 0; const c = el('div', 'jcell' + (n ? '' : ' no'), `<b>${esc(F.n)}</b><small>${n ? n + ' put down' : 'not yet'}</small><small class="dim">WoW: ${esc(F.wow)}</small>`); c.title = F.species.join(', '); grid.append(c); }
    box.append(grid);
  }
}
const prevExtra = U.extraWin;
U.extraWin = function (name) {
  if (prevExtra) prevExtra(name);
  if (name === 'journal') U.win('journal', 'Frontier Journal', (o) => o.el.classList.add('journalwin'), draw, 520);
};
// ---- the fishing prompt ----
let prompt = null, state = '', biteT = 0;
U.fishState = function (st) {
  state = st;
  if (!prompt) {
    prompt = el('div', 'fishprompt'); document.body.append(prompt);
    prompt.onclick = () => { if (state === 'bite') C.send({ c: 'reel' }); };
  }
  if (!st) { prompt.style.display = 'none'; return; }
  prompt.style.display = '';
  const key = (window.KB ? KB.key('fish') : 'r').toUpperCase();
  if (st === 'bite') { biteT = 0; prompt.className = 'fishprompt bite'; prompt.innerHTML = `<b>Reel in!</b><small>${key} or click</small>`; }
  else { prompt.className = 'fishprompt'; prompt.innerHTML = `<span>Your line is in. Watch the bobber.</span><small>${key} again when it goes under · moving pulls it in</small>`; }
};
// new journal finds: a short line in the log is already sent; flash the micro-menu button
window.EXTRA_EVENTS = window.EXTRA_EVENTS || {};
EXTRA_EVENTS.journal = (ev) => { sig = ''; if (U.isOpen && U.isOpen('journal') && U.refresh) U.refresh('journal'); if (window.SFX) SFX.play('quest'); };
const prevFrame = U.frame; let rt = 0;
U.frame = function (dt) { prevFrame(dt); rt += dt; if (rt > 1) { rt = 0; if (U.isOpen && U.isOpen('journal') && U.refresh) U.refresh('journal'); } };
})();
