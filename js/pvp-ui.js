// SUNDOWN REACH - duels and Gallows Flats on the client: challenge popups, the countdown, the battleground window (J),
// the score bar, holding flags in the world, red nameplates for foes, and the Bounty Office goods.
(function () {
'use strict';
const D = WWD, W = WWW, U = UI, esc = U.esc, T = THREE;
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const $ = (s, r) => (r || document).querySelector(s);
const TEAM_COL = D.BG.teams.map(t => t.c);

// ---------------- duels ----------------
window.EXTRA_EVENTS = window.EXTRA_EVENTS || {};
EXTRA_EVENTS.duelreq = (ev) => {
  U.log(ev.from + ' challenges you to a duel.', 'sys');
  const b = el('div', 'win', `<div class="wt">Duel</div><div class="wb"><p><b>${esc(ev.from)}</b> challenges you to a duel. Stay near the flag; the first to drop yields.</p></div>`); b.style.display = 'block'; b.style.top = '34%';
  const y = el('button', 'btn', 'Accept'); y.onclick = () => { C.send({ c: 'duelYes' }); b.remove(); };
  const n = el('button', 'btn ghost', 'Decline'); n.onclick = () => { C.send({ c: 'duelNo' }); b.remove(); };
  $('.wb', b).append(y, n); $('#wins').append(b); setTimeout(() => b.remove(), 30000);
};
let countT = 0;
EXTRA_EVENTS.duel = (ev) => {
  if (ev.st === 'count') { countT = 3; U.banner('Duel with ' + ev.o + ' starts in 3'); }
  else if (ev.st === 'go') { countT = 0; U.banner('Draw!'); SFX && SFX.play && SFX.play('quest'); }
};

// ---------------- Gallows Flats ----------------
U.keyWin = U.keyWin || {}; U.keyWin.j = 'pvp';
U.microExtra = (U.microExtra || []).concat([['pvp', 'J', 'Gallows Flats']]);
const fmt = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
let sig = '';
const prevExtra = U.extraWin;
U.extraWin = function (name) {
  if (prevExtra) prevExtra(name);
  if (name !== 'pvp') return;
  U.win('pvp', D.BG.n, null, (o) => {
    const me = C.me || {}, bg = me.bg, s = JSON.stringify([me.bgQ, bg && [bg.done, bg.team], me.honor, me.l, !!me.duel]);
    if (o.body.firstChild && s === sig) return; sig = s;
    o.body.innerHTML = `<p class="small">Five riders a side out on the flats of the Scorch. <b style="color:${TEAM_COL[0]}">${D.BG.teams[0].n}</b> against <b style="color:${TEAM_COL[1]}">${D.BG.teams[1].n}</b>. Hold the Water Tower, the Gallows and the Rail Depot; every holding adds to your score. First to ${D.BG.win} wins, or the higher score after ${D.BG.limit / 60} minutes. Empty saddles are filled by hired guns.</p>
      <p class="small">Wins pay 30 bounty marks, losses 12. Spend them with Tilly Voss at the Bounty Office in Saltlick.</p>
      <div class="prow"><span>Bounty marks</span><b>${me.honor | 0}</b></div>`;
    if (bg) { const b = el('button', 'btn ghost', bg.done ? 'Ride home now' : 'Leave the Flats'); b.onclick = () => C.send({ c: 'bgLeave' }); o.body.append(b); return; }
    if ((me.l || 1) < 3) { o.body.append(el('p', 'small dim', 'Opens at level 3.')); return; }
    const q = el('button', 'btn', me.bgQ ? 'Leave the line' : 'Join the line'); q.onclick = () => C.send({ c: 'bgQueue' }); o.body.append(q);
    if (me.bgQ) o.body.append(el('p', 'small dim', 'Waiting for riders. The match starts within a few seconds.'));
  }, 400);
};
EXTRA_EVENTS.bg = (ev) => {
  const P = D.BG.pts, mine = C.me && C.me.bg ? C.me.bg.team : ev.team;
  if (ev.st === 'start') { U.banner(D.BG.n + ': you ride with the ' + D.BG.teams[ev.team].n); U.log('The gates open in ' + D.BG.prep + ' seconds.', 'party'); }
  else if (ev.st === 'go') U.banner('The gates are open. Take the holdings!');
  else if (ev.st === 'cap') U.log((ev.team === mine ? 'Your side' : 'The ' + D.BG.teams[ev.team].n) + ' took the ' + P[ev.p].n + '.', ev.team === mine ? 'xp' : 'err');
  else if (ev.st === 'lost') U.log('The ' + D.BG.teams[ev.team].n + ' lost the ' + P[ev.p].n + '.', 'sys');
  else if (ev.st === 'end') { U.banner(ev.win < 0 ? 'A draw on the Flats' : ev.win === ev.team ? 'Victory on the Flats!' : 'Defeat on the Flats'); U.log('You earn ' + ev.marks + ' bounty marks and ' + D.money(ev.money) + '.', 'xp'); }
};

// the score bar, scoreboard and flags
let hud = null, board = null; const flags = [];
function makeFlag(i) {
  const g = new T.Group(), P = D.BG.pts[i];
  const pole = new T.Mesh(new T.CylinderGeometry(0.08, 0.1, 7, 6), new T.MeshLambertMaterial({ color: 0x4a3a2a }));
  pole.position.y = 3.5; g.add(pole);
  const cloth = new T.Mesh(new T.PlaneGeometry(2.2, 1.3), new T.MeshBasicMaterial({ color: 0xbbbbbb, side: T.DoubleSide }));
  cloth.position.set(1.1, 6.2, 0); g.add(cloth);
  const ring = new T.Mesh(new T.RingGeometry(D.BG.capR - 0.3, D.BG.capR, 40), new T.MeshBasicMaterial({ color: 0xbbbbbb, transparent: true, opacity: 0.35, side: T.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.15; g.add(ring);
  g.position.set(P.x, W.zoneHeight(P.x, P.z), P.z); g.userData = { cloth, ring }; g.visible = false; GFX.scene.add(g); return g;
}
const prevFrame = U.frame;
U.frame = function (dt) {
  prevFrame(dt);
  if (!C.me) return;
  if (countT > 0) { const before = Math.ceil(countT); countT -= dt; const n = Math.ceil(countT); if (n !== before && n > 0) U.banner(String(n)); }
  const bg = C.me.bg;
  if (!hud) { hud = el('div', '', ''); hud.id = 'bghud'; document.body.append(hud); }
  if (!bg) { if (hud.style.display !== 'none') hud.style.display = 'none'; for (const f of flags) f.visible = false; if (board) { board.remove(); board = null; } return; }
  hud.style.display = '';
  const mine = bg.team, pct = (v) => Math.min(100, v / D.BG.win * 100).toFixed(1);
  const pts = bg.pts.map((p, i) => `<span class="bgpt" style="color:${p[0] < 0 ? '#ccc' : TEAM_COL[p[0]]}">⚑ ${D.BG.pts[i].n}</span>`).join('');
  const html = `<div class="bgrow"><b style="color:${TEAM_COL[0]}">${D.BG.teams[0].n}${mine === 0 ? ' (you)' : ''}</b><span>${bg.pre ? 'Gates open in ' + bg.pre : fmt(bg.t)}</span><b style="color:${TEAM_COL[1]}">${D.BG.teams[1].n}${mine === 1 ? ' (you)' : ''}</b></div>
    <div class="bgbar"><i style="width:${pct(bg.score[0])}%;background:${TEAM_COL[0]}"></i><span>${bg.score[0]} · ${bg.score[1]}</span><i class="r" style="width:${pct(bg.score[1])}%;background:${TEAM_COL[1]}"></i></div><div class="bgpts">${pts}</div>`;
  if (hud._h !== html) { hud._h = html; hud.innerHTML = html; }
  // holdings in the world
  if (!flags.length) for (let i = 0; i < D.BG.pts.length; i++) flags.push(makeFlag(i));
  bg.pts.forEach((p, i) => {
    const f = flags[i]; f.visible = true;
    const c = p[0] >= 0 ? TEAM_COL[p[0]] : Math.abs(p[1]) > 0.05 ? TEAM_COL[p[1] > 0 ? 1 : 0] : '#bbbbbb';
    if (f.userData.c !== c) { f.userData.c = c; f.userData.cloth.material.color.set(c); f.userData.ring.material.color.set(c); }
    f.userData.cloth.position.y = 1.2 + 5 * (p[0] >= 0 ? 1 : Math.abs(p[1]));
    f.userData.cloth.rotation.y = Math.sin(performance.now() / 600 + i) * 0.25;
  });
  // the scoreboard when the match ends
  if (bg.done && bg.board && !board) {
    board = el('div', 'win', `<div class="wt">${D.BG.n}: ${bg.win < 0 ? 'a draw' : D.BG.teams[bg.win].n + ' win'}</div><div class="wb"><table class="bgboard"><tr><th>Rider</th><th>Kills</th><th>Deaths</th><th>Holdings</th></tr>${bg.board.map(r => `<tr style="color:${TEAM_COL[r.t]}"><td>${esc(r.n)}</td><td>${r.k}</td><td>${r.d}</td><td>${r.c}</td></tr>`).join('')}</table><p class="small dim">You ride home in a few seconds.</p></div>`);
    board.style.display = 'block'; board.style.top = '22%'; $('#wins').append(board);
  }
};
const prevMark = U.npcMarkExtra;
U.npcMarkExtra = (e) => e.info && e.info.ty === 'bounty' ? '★' : (prevMark ? prevMark(e) : '');

// target frame: a Duel button when you target another player
const prevOnTarget = U.onTarget;
U.onTarget = function () {
  if (prevOnTarget) prevOnTarget();
  const tf = $('#tframe'); if (!tf) return;
  let row = $('.tacts', tf); if (!row) { row = el('div', 'tacts'); tf.append(row); }
  const t = C.ents.get(C.target);
  row.innerHTML = '';
  if (!t || !t.info || t.info.k !== 'p' || t.id === C.you) return;
  const mk = (n, f) => { const b = el('button', 'btn ghost', n); b.onclick = (e) => { e.stopPropagation(); f(); }; row.append(b); };
  if (U.whisperTo) mk('Whisper', () => U.whisperTo(t.info.n));
  mk('Invite', () => C.send({ c: 'invite', n: t.info.n }));
  if (!(C.me && C.me.bg)) mk('Duel', () => C.send({ c: 'duel', id: t.id }));
};

// Bounty Office
const prevDlg = U.dlgExtra;
U.dlgExtra = function (ty, n, body, npc) {
  if (prevDlg) prevDlg(ty, n, body, npc);
  if (ty !== 'bounty' || !C.me) return;
  body.append(el('p', 'small', '<b>Bounty goods</b> <span class="dim">(you have ' + (C.me.honor | 0) + ' marks)</span>'));
  D.BOUNTY_GOODS.forEach((G, i) => {
    const nm = G[1] === 'weapon' ? G[2] + ' weapon (your class)' : G[2];
    const r = el('div', 'prow', `<span><span class="cell xs" style="border-color:${D.RARITY[2].c}">${U.itemIcon({ k: 'gear', s: G[1], n: G[2], wc: C.me.cls })}</span>${esc(nm)} <span class="small" style="color:${D.RARITY[2].c}">${D.RARITY[2].n} ${G[1]}</span></span>`);
    const b = el('button', 'btn', G[0] + ' marks'); b.disabled = (C.me.honor | 0) < G[0]; b.onclick = () => C.send({ c: 'bountyBuy', i });
    r.append(b); body.append(r);
  });
  const j = el('button', 'btn ghost', 'Gallows Flats (J)'); j.onclick = () => { U.toggle('dlg', false); U.toggle('pvp', true); }; body.append(j);
};
})();
