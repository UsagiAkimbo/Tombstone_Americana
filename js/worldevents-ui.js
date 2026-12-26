// TOMBSTONE: AMERICANA - 0.65 in the page: the calendar (comma key), holiday hosts and their decorations, the Midnight
// Carnival's tent and fortune teller, the Bullring (its walls, the count of who's standing, the line to get in, the Arena
// Master's goods), the Brood-Mother's Hourglass and the lasting bonuses on the buff bar.
(function () {
'use strict';
const D = WWD, U = UI, G = GFX, T = THREE;
const $ = (s, r) => (r || document).querySelector(s);
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
window.EXTRA_EVENTS = window.EXTRA_EVENTS || {};
U.keyWin = U.keyWin || {}; U.keyWin[','] = 'calendar';
U.microExtra = (U.microExtra || []).concat([['calendar', ',', 'Calendar']]);
const IH = (k, f) => (window.ICONS && ICONS.html(k)) || f;
const mmss = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

// ---------- names on the buff bar ----------
U.AURA = U.AURA || {};
for (const id in D.HOLIDAYS) U.AURA['wb_hol_' + id] = [D.HOLIDAYS[id].aura.n + ' (' + D.HOLIDAYS[id].n + ')', IH('au_hol_' + id, IH('i_star', '★')), 0];
U.AURA.wb_hero = [D.HERO.n + ': 5% crit, 10% health, 5% damage', IH('au_hero', IH('i_star', '★')), 0];
U.AURA.wb_fortune = ['A fortune from Madame Zora', IH('au_fortune', IH('i_cards', '✦')), 0];

// ---------- the calendar ----------
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const calState = { y: 0, m: 0 };
U.calState = calState;
const prevExtra = U.extraWin;
U.extraWin = function (name) {
  if (name === 'pvp') {   // the Bullring goes under the Flats in the same window
    const realWin = U.win;
    U.win = (n, t, b, r, wd) => realWin(n, t, b, n === 'pvp' ? (o) => { if (r) r(o); arenaBox(o); } : r, wd);
    try { if (prevExtra) prevExtra(name); } finally { U.win = realWin; }
    return;
  }
  if (prevExtra) prevExtra(name);
  if (name === 'calendar') U.win('calendar', 'Calendar', (o) => o.el.classList.add('calwin'), drawCal, 470);
};
function drawCal(o) {
  const now = D.localDate(), me = C.me || {};
  if (!calState.y) { calState.y = now.getUTCFullYear(); calState.m = now.getUTCMonth() + 1; }
  const { y, m } = calState, days = D.calendarMonth(y, m), first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  o.body.innerHTML = '';
  const head = el('div', 'calhead');
  const pb = el('button', 'btn small ghost', '‹'), nb = el('button', 'btn small ghost', '›');
  pb.onclick = () => { calState.m--; if (calState.m < 1) { calState.m = 12; calState.y--; } U.refresh('calendar'); };
  nb.onclick = () => { calState.m++; if (calState.m > 12) { calState.m = 1; calState.y++; } U.refresh('calendar'); };
  head.append(pb, el('b', '', MONTHS[m - 1] + ' ' + y), nb); o.body.append(head);
  const grid = el('div', 'calgrid');
  for (const d of ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']) grid.append(el('div', 'caldow', d));
  for (let i = 0; i < first; i++) grid.append(el('div', 'calday none'));
  days.forEach((ev, i) => {
    const today = y === now.getUTCFullYear() && m === now.getUTCMonth() + 1 && i + 1 === now.getUTCDate();
    const c = el('div', 'calday' + (today ? ' today' : '') + (ev.length ? ' has' : ''), `<b>${i + 1}</b>` + ev.map(e => `<small>${esc(e)}</small>`).join(''));
    if (ev.length) c.title = ev.join('\n');
    grid.append(c);
  });
  o.body.append(grid);
  // what's on now
  const box = el('div', 'calnow');
  const hol = (me.hol || D.holidaysOn()).map(id => `<p><b class="g">${esc(D.HOLIDAYS[id].n)}</b>: ${esc(D.HOLIDAYS[id].d)} Every rider has <i>${esc(D.HOLIDAYS[id].aura.n)}</i>, and the ${esc(D.HOLIDAYS[id].host)} in every capital has a gift for you each day.</p>`).join('');
  const W0 = D.weeklyOn(), cv = me.carn || D.carnivalOn();
  box.innerHTML = hol + `<p><b>${esc(W0.n)}</b> (until Tuesday): ${esc(W0.d)}</p>` +
    (cv ? `<p><b>The Midnight Carnival</b> is in ${esc(D.mapName(cv))} until the 7th. Madame Zora reads fortunes for a dime.</p>` : '') +
    (me.wb === -1 ? '<p class="red">The Black Noon Brood-Mother is loose in the Reach, west of Saltlick.</p>' : me.wb != null ? `<p class="dim">The Brood-Mother rises again in the Reach in about ${Math.max(1, Math.round(me.wb / 60))} minutes.</p>` : '') +
    ((me.wbuf || []).length ? '<p>Yours now: ' + me.wbuf.map(b => esc(b[1]) + ' (' + Math.round(b[2] / 60) + ' min)').join(', ') + '</p>' : '');
  o.body.append(box);
}

// ---------- holiday hosts, the fortune teller, the Arena Master ----------
const prevDlg = U.dlgExtra;
U.dlgExtra = function (ty, n, body, npc) {
  if (prevDlg) prevDlg(ty, n, body, npc);
  if (!C.me || !D.HOLIDAY_NPC) return;
  const H = D.HOLIDAY_NPC[ty];
  if (H && H.hol) { const b = el('button', 'btn wide', 'Take today\'s gift'); b.onclick = () => { C.send({ c: 'holGift' }); U.toggle('dlg', false); }; body.append(b); }
  if (H && H.carn) { const b = el('button', 'btn wide', 'Cross her palm ($0.10)'); b.onclick = () => { C.send({ c: 'fortune' }); U.toggle('dlg', false); }; body.append(b); }
  if (D.isArenaMaster(ty)) {
    const me = C.me, best = Math.max(0, ...D.ARENA.sizes.map(s => (me.ar || {})[s] || D.ARENA.start));
    const box = el('div', 'arbox', `<p class="small">Arena Marks: <b>${me.am | 0}</b> · your best rating: <b>${best}</b></p>`);
    D.ARENA_GOODS.forEach((g, i) => {
      const can = (me.am | 0) >= g[0] && (!g[1] || best >= g[1]);
      const r = el('div', 'menarow', `<span style="color:${D.RARITY[g[4]].c}">${esc(g[3])}${g[2] === 'weapon' ? ' (your weapon)' : ''}</span> <span class="dim">${g[0]} marks${g[1] ? ', rating ' + g[1] : ''}</span>`);
      const b = el('button', 'btn small' + (can ? '' : ' ghost'), 'Buy'); b.onclick = () => C.send({ c: 'arenaBuy', i }); r.append(b); box.append(r);
    });
    body.append(box);
  }
};

// ---------- the Bullring in the Flats window ----------
function arenaBox(o) {
  const old = o.body.querySelector('.arenabox'); if (old) old.remove();
  const me = C.me || {}, box = el('div', 'arenabox');
  box.append(el('h4', '', 'The Bullring'));
  box.append(el('p', 'small', 'Two, three or five a side in the ring, last ones standing win. Your rating for each size moves with every match; wins pay 20 Arena Marks, losses 6. After three minutes a dust storm rolls in.'));
  const tb = el('div', 'arrates'); for (const s of D.ARENA.sizes) tb.append(el('span', '', `${s} a side: <b>${(me.ar || {})[s] || D.ARENA.start}</b>`)); box.append(tb);
  if (D.bracket) box.append(el('p', 'small dim', 'You are matched against riders of ' + D.bracketName(D.bracket(me.l || 1)) + '.'));
  box.append(el('p', 'small dim', `Arena Marks: ${me.am | 0} · matches ${me.arN | 0}, won ${me.arW | 0}. Spend marks with the Arena Master in any capital.`));
  if (me.arena) { const b = el('button', 'btn ghost', me.arena.done ? 'Ride home now' : 'Walk out (counts as a loss)'); b.onclick = () => C.send({ c: 'arenaLeave' }); box.append(b); }
  else if ((me.l || 1) < D.ARENA.lvl) box.append(el('p', 'small dim', 'Opens at level ' + D.ARENA.lvl + '.'));
  else if (me.arQ) { const b = el('button', 'btn', 'Leave the line (' + me.arQ + ' a side)'); b.onclick = () => C.send({ c: 'arenaQueue', size: me.arQ }); box.append(b); }
  else { const row = el('div', 'arbtns'); for (const s of D.ARENA.sizes) { const b = el('button', 'btn small', s + ' a side'); b.onclick = () => C.send({ c: 'arenaQueue', size: s }); row.append(b); } box.append(row); }
  o.body.append(box);
}
// the count in the ring
let arHud = null;
function arenaHud() {
  const me = C.me, A = me && me.arena;
  if (!A) { if (arHud) arHud.style.display = 'none'; return; }
  if (!arHud) { arHud = el('div', '', ''); arHud.id = 'arenahud'; ($('#hud') || document.body).append(arHud); }
  arHud.style.display = 'block';
  const T = D.ARENA.teams, mine = A.team;
  arHud.innerHTML = `<b>The Bullring, ${A.size} a side</b> · <span style="color:${T[0].c}">${T[0].n}: ${A.up[0]} standing</span> · <span style="color:${T[1].c}">${T[1].n}: ${A.up[1]} standing</span> · ` +
    (A.done ? (A.win < 0 ? 'a draw' : A.win === mine ? 'you won' : 'you lost') : A.on > 0 ? 'gates open in ' + Math.ceil(A.on) : mmss(A.t) + (A.t > D.ARENA.storm ? ' <span class="red">dust storm</span>' : ''));
}
EXTRA_EVENTS.arena = (ev) => {
  const T = D.ARENA.teams;
  if (ev.st === 'start') { U.banner('The Bullring: you ride out of the ' + T[ev.team].n); U.log('The gates open in ' + ev.prep + ' seconds.', 'party'); }
  else if (ev.st === 'go') { U.banner('The gates are open!'); SFX.play('bugle'); }
  else if (ev.st === 'storm') { U.banner('A dust storm rolls into the ring'); U.log('The dust storm wears at everyone until the match ends.', 'err'); }
  else if (ev.st === 'end') { U.banner(ev.win < 0 ? 'A draw in the Bullring' : ev.win === ev.team ? 'Victory in the Bullring!' : 'Defeat in the Bullring'); U.log('Your ' + ev.size + ' a side rating: ' + ev.was + ' to ' + ev.rating + '. You earn ' + ev.marks + ' Arena Marks.', ev.win === ev.team ? 'xp' : 'sys'); }
  if (U.isOpen('pvp')) U.refresh('pvp');
};
EXTRA_EVENTS.hero = (ev) => { U.banner('A Hero\'s Welcome!'); SFX.play('lvl'); };
EXTRA_EVENTS.fortune = (ev) => { U.banner('Madame Zora turns a card: ' + ev.n); SFX.play('cast'); };

// ---------- the Hourglass ----------
const prevClick = U.itemClick;
U.itemClick = function (it, i) { if (it.k === 'quest' && it.id === 'hourglass') return C.send({ c: 'raiseHourglass', i }); if (prevClick) prevClick(it, i); };
const baseTip = U.itemTip;
U.itemTip = function (it, cmp) {
  if (it && it.k === 'quest') return `<b class="q4">${esc(it.n)}</b>${it.c > 1 ? ' x' + it.c : ''}<br>The red hourglass from the Brood-Mother's belly, still warm.<br><span class="dim">Click it in any capital to raise it: everyone there gets a Hero's Welcome for two hours (5% crit, 10% health, 5% damage).</span>`;
  return baseTip(it, cmp);
};
U.itemIcon = (function (base) { return function (it) { if (it && it.k === 'quest') { const h = window.ICONS && ICONS.html('i_hourglass'); return h || '<span style="color:#ff4040">⧗</span>'; } return base(it); }; })(U.itemIcon);

// ---------- things to look at: the ring's walls, holiday decorations, the Carnival's tent ----------
const props = new Map();   // key -> group
const M = (c, e) => new T.MeshLambertMaterial(Object.assign({ color: c }, e ? { emissive: e } : {}));
const hAt = (map, x, z) => { try { return W.heightAt(map, x, z); } catch (e) { return 0; } };
function ring() {   // the walls, their caps and three rows of seats are three instanced meshes: three draw calls for the whole ring
  const g = new T.Group(), C0 = D.ARENA.c, R = D.ARENA.r + 1.5, n = 36, adobe = M(0xb8875a), cap = M(0x7a5232), seat = M(0x8a6a48);
  const len = 2 * Math.PI * R / n + 0.1, segs = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; if (Math.abs(Math.cos(a)) > 0.985) continue; segs.push(a); }   // the two gates
  const walls = new T.InstancedMesh(new T.BoxGeometry(len, 3.4, 0.7), adobe, segs.length), tops = new T.InstancedMesh(new T.BoxGeometry(len, 0.25, 0.9), cap, segs.length);
  const seats = new T.InstancedMesh(new T.BoxGeometry(len, 0.4, 1.0), seat, segs.length * 3), o = new T.Object3D();
  segs.forEach((a, j) => {
    const x = C0.x + Math.cos(a) * R, z = C0.z + Math.sin(a) * R, y = hAt('zone', x, z);
    o.rotation.set(0, -a + Math.PI / 2, 0);
    o.position.set(x, y + 1.5, z); o.updateMatrix(); walls.setMatrixAt(j, o.matrix);
    o.position.set(x, y + 3.25, z); o.updateMatrix(); tops.setMatrixAt(j, o.matrix);
    for (let k = 0; k < 3; k++) { const rr = R + 1.2 + k * 1.1; o.position.set(C0.x + Math.cos(a) * rr, y + 3.6 + k * 0.7, C0.z + Math.sin(a) * rr); o.updateMatrix(); seats.setMatrixAt(j * 3 + k, o.matrix); }
  });
  g.add(walls, tops, seats);
  for (const sx of [1, -1]) {   // gate posts with a banner each
    for (const sz of [-2.2, 2.2]) { const x = C0.x + sx * R, z = C0.z + sz, y = hAt('zone', x, z); const p = new T.Mesh(new T.BoxGeometry(1.0, 5, 1.0), adobe); p.position.set(x, y + 2.3, z); g.add(p); }
    const x = C0.x + sx * R, y = hAt('zone', x, C0.z), ban = new T.Mesh(new T.PlaneGeometry(3.6, 1.2), M(sx > 0 ? 0xe0a040 : 0x40b0e0)); ban.material.side = T.DoubleSide; ban.position.set(x, y + 4.4, C0.z); ban.rotation.y = Math.PI / 2; g.add(ban);
  }
  g.userData.n = 'ring'; return g;
}
function tree() {   // a Christmas tree: three tiers of green, coloured balls, candles and a star
  const g = new T.Group(), gr = M(0x2f7a3c);
  [[2.6, 2.6, 1.0], [2.0, 2.2, 2.7], [1.3, 1.9, 4.2]].forEach(([r, h, y]) => { const c = new T.Mesh(new T.ConeGeometry(r, h, 9), gr); c.position.y = y + h / 2; g.add(c); });
  const tr = new T.Mesh(new T.CylinderGeometry(0.3, 0.35, 1.1, 6), M(0x4a3020)); tr.position.y = 0.55; g.add(tr);
  const cols = [0xc02020, 0xe0c040, 0x3050c0, 0xe0e0e0], balls = new T.InstancedMesh(new T.SphereGeometry(0.17, 6, 4), M(0xffffff, 0x202020), 26), o = new T.Object3D(), c = new T.Color();
  for (let i = 0; i < 26; i++) { const t = i / 26, a = i * 2.3, r = 2.4 * (1 - t) + 0.25; o.position.set(Math.cos(a) * r, 1.2 + t * 4.6, Math.sin(a) * r); o.updateMatrix(); balls.setMatrixAt(i, o.matrix); balls.setColorAt(i, c.setHex(cols[i % 4])); }
  g.add(balls);
  const star = new T.Mesh(new T.OctahedronGeometry(0.45, 0), M(0xffe070, 0xffc040)); star.position.y = 6.4; g.add(star);
  return g;
}
function pumpkins(n, carved) {
  const g = new T.Group(), skin = M(0xf08a1c, carved ? 0x4a2000 : 0), stem = M(0x4a6a20), body = new T.SphereGeometry(0.45, 10, 7), st = new T.CylinderGeometry(0.05, 0.08, 0.22, 5);
  for (let i = 0; i < n; i++) { const x = (i % 3 - 1) * 1.1, z = Math.floor(i / 3) * 1.1, p = new T.Mesh(body, skin); p.scale.set(1, 0.72, 1); p.position.set(x, 0.33, z); g.add(p); const s = new T.Mesh(st, stem); s.position.set(x, 0.7, z); g.add(s); }
  return g;
}
function bunting() {
  const g = new T.Group();
  for (const x of [-4, 4]) { const p = new T.Mesh(new T.CylinderGeometry(0.08, 0.1, 6, 6), M(0x5a4030)); p.position.set(x, 3, 0); g.add(p); }
  const cols = [0xc02a2a, 0xf0ece0, 0x2a3a8a], tri = new T.ConeGeometry(0.3, 0.6, 3);
  for (let i = 0; i < 15; i++) { const x = -4 + i * 8 / 14, f = new T.Mesh(tri, M(cols[i % 3])); f.rotation.x = Math.PI; f.position.set(x, 5.6 - Math.sin(i / 14 * Math.PI) * 0.8, 0); g.add(f); }
  const flag = new T.Mesh(new T.PlaneGeometry(1.8, 1.1), M(0x2a3a8a)); flag.material.side = T.DoubleSide; flag.position.set(-3.05, 5.3, 0); g.add(flag);
  return g;
}
function ofrenda() {
  const g = new T.Group(), cloth = M(0xd03a6a), tbl = new T.Mesh(new T.BoxGeometry(3, 1, 1.2), cloth); tbl.position.y = 0.5; g.add(tbl);
  const step = new T.Mesh(new T.BoxGeometry(2.2, 0.6, 0.8), M(0x6a2aa0)); step.position.set(0, 1.3, -0.15); g.add(step);
  const mari = M(0xff9a10), sph = new T.SphereGeometry(0.16, 6, 4);
  for (let i = 0; i < 22; i++) { const m = new T.Mesh(sph, mari); m.position.set(-1.5 + (i % 11) * 0.3, 1.05 + (i > 10 ? 0.62 : 0), 0.55 - (i > 10 ? 0.35 : 0)); g.add(m); }
  for (let i = 0; i < 5; i++) { const c = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 0.4, 6), M(0xf0e8d0, 0x302010)); c.position.set(-1 + i * 0.5, 1.8, -0.15); g.add(c); const f = new T.Mesh(new T.SphereGeometry(0.06, 5, 4), M(0xffc040, 0xffa020)); f.position.set(-1 + i * 0.5, 2.05, -0.15); g.add(f); }
  const arch = new T.Mesh(new T.TorusGeometry(1.5, 0.12, 5, 16, Math.PI), mari); arch.position.set(0, 1.6, -0.6); g.add(arch);
  return g;
}
function harvest() {   // pumpkins between two corn shocks, each a sheaf tied at the waist
  const g = pumpkins(4, false), straw = M(0xdcc070), tie = M(0x7a5a2a);
  for (const x of [-2.4, 2.4]) {
    const lo = new T.Mesh(new T.CylinderGeometry(0.35, 0.9, 1.6, 8), straw); lo.position.set(x, 0.8, 0.5); g.add(lo);
    const hi = new T.Mesh(new T.CylinderGeometry(0.05, 0.35, 1.5, 8), straw); hi.position.set(x, 2.35, 0.5); g.add(hi);
    const t = new T.Mesh(new T.TorusGeometry(0.36, 0.05, 4, 10), tie); t.rotation.x = Math.PI / 2; t.position.set(x, 1.6, 0.5); g.add(t);
  }
  return g;
}
function beads() { const g = new T.Group(), p = new T.Mesh(new T.CylinderGeometry(0.1, 0.12, 5, 6), M(0x5a4030)); p.position.y = 2.5; g.add(p); const cols = [0x8a2ac0, 0x20a040, 0xe0b020]; for (let k = 0; k < 9; k++) { const r = new T.Mesh(new T.TorusGeometry(0.5 + (k % 3) * 0.1, 0.04, 4, 14), M(cols[k % 3], cols[k % 3])); r.position.set(0, 4.4 - k * 0.18, 0); r.rotation.x = 1.2 + k * 0.2; g.add(r); } const mask = new T.Mesh(new T.SphereGeometry(0.4, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), M(0xe0b020)); mask.position.y = 5.1; mask.rotation.x = Math.PI / 2; g.add(mask); return g; }
function jubilee() { const g = new T.Group(); const t = new T.Mesh(new T.BoxGeometry(4, 0.12, 1.4), M(0xe8e0d0)); t.position.y = 0.9; g.add(t); for (const x of [-1.8, 1.8]) for (const z of [-0.6, 0.6]) { const l = new T.Mesh(new T.BoxGeometry(0.1, 0.9, 0.1), M(0x5a4030)); l.position.set(x, 0.45, z); g.add(l); } const b = bunting(); b.position.z = -1.5; g.add(b); return g; }
function tent() {
  const g = new T.Group(), n = 12;
  for (let i = 0; i < n; i++) { const s = new T.Mesh(new T.CylinderGeometry(0.01, 4, 4.5, 3, 1, true, i / n * Math.PI * 2, Math.PI * 2 / n), M(i % 2 ? 0x5a1a6a : 0xe0c060)); s.material.side = T.DoubleSide; s.position.y = 4.6; g.add(s); }
  const wall = new T.Mesh(new T.CylinderGeometry(4, 4, 2.4, 12, 1, true), M(0x3a1240)); wall.material.side = T.DoubleSide; wall.position.y = 1.2; g.add(wall);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, l = new T.Mesh(new T.SphereGeometry(0.18, 6, 4), M(0xffd060, 0xffa020)); l.position.set(Math.cos(a) * 4.3, 2.6, Math.sin(a) * 4.3); g.add(l); }
  return g;
}
const LOOK_BUILD = { xmas: tree, july4: bunting, hallows: () => pumpkins(6, true), muertos: ofrenda, harvest, mardigras: beads, juneteenth: jubilee };
function place(key, map, build, x, z) {
  if (props.has(key) || !G.scene) return;
  const g = build(); g.position.set(x, hAt(map, x, z), z); g.userData.map = map; G.scene.add(g); props.set(key, g);
}
function drop(key) { const g = props.get(key); if (!g) return; G.scene.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); if (o.dispose && o.isInstancedMesh) o.dispose(); }); props.delete(key); }
let propT = 0;
const prevFrame = U.frame;
U.frame = function (dt) {
  prevFrame(dt);
  arenaHud();
  if ((propT -= dt) > 0) return; propT = 0.5;
  U.eventProps();
};
U.eventProps = function () {
  const me = C.me; if (!me || !G.scene) return;
  const want = new Set();
  if (me.arena && me.map === D.ARENA.map) { want.add('ring'); place('ring', 'zone', ring, 0, 0); const g = props.get('ring'); if (g) g.position.set(0, 0, 0); }
  if (D.isCapital(me.map) && !me.inst) {
    for (const id of me.hol || []) {
      if (D.packOfHoliday && D.packOfHoliday(id)) continue;   // 0.71: a holiday with a pack has its Blender decor (js/holidays-ui.js)
      const N = D.HOLIDAY_NPC['hol_' + id + '_' + me.map]; if (!N) continue;
      const k = 'hol_' + id + '_' + me.map; want.add(k); place(k, me.map, LOOK_BUILD[id] || tree, N.x + 3.5, N.z + 1.5);
    }
    if (me.carn === me.map) { const N = D.HOLIDAY_NPC['carn_' + me.map]; if (N) { want.add('carn'); place('carn', me.map, tent, N.x + 2, N.z - 5.5); } }
  }
  for (const k of [...props.keys()]) if (!want.has(k)) drop(k);
};
U.eventPropKeys = () => [...props.keys()];
U._eventBuild = Object.assign({ ring, tent }, LOOK_BUILD);   // for the page test's previews
U.arenaHud = arenaHud;
})();
