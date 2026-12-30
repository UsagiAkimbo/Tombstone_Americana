// SUNDOWN REACH - quest, dialog, vendor and posse windows, the quest tracker and models for ground objects.
'use strict';
(() => {
const D = WWD, W = WWW, Q = D.Q, U = UI;
const $ = (s, r) => (r || document).querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = U.esc;
const npcName = (ty) => (W.NPCS.find(n => n.id === ty) || {}).n || ty;

// quest marks over heads and on the minimap
U.npcMark = function (e) {
  if (!C.me) return '';
  if (e.info.k === 'o') return e.info.ty === 'door' ? '▼' : e.info.ty === 'exit' ? '▲' : '';
  if (e.info.k !== 'n') return '';
  const ty = e.info.ty;
  for (const id in C.me.q) if (D.QUESTS[id].giver === ty && Q.complete({ quests: C.me.q }, id)) return '?';
  const ch = { quests: C.me.q, qdone: C.me.qd, lvl: C.me.l };
  for (const id of D.QUEST_ORDER) if (D.QUESTS[id].giver === ty && Q.canTake(ch, id)) return '!';
  return U.npcMarkExtra ? U.npcMarkExtra(e) : '';
};
U.questPoints = function () {
  if (!C.me) return [];
  const out = [];
  for (const id in C.me.q) { const q = D.QUESTS[id]; if (Q.complete({ quests: C.me.q }, id)) { const n = W.NPCS.find(x => x.id === q.giver); out.push({ x: n.x, z: n.z, map: n.map || 'zone' }); } else out.push(q.at); }
  return out;
};
U.tracker = function () {
  const box = $('#tracker'); if (!box || !C.me) return;
  const ids = Object.keys(C.me.q);
  let h = '';
  for (const id of ids) {
    const q = D.QUESTS[id], st = C.me.q[id], done = Q.complete({ quests: C.me.q }, id);
    h += `<h4>${esc(q.n)}</h4>` + (done ? `<div class="done">Return to ${esc(npcName(q.giver))}</div>` : q.obj.map((o, i) => `<div${(st[i] || 0) >= o.n ? ' class="done"' : ''}>- ${esc(o.d)}: ${st[i] || 0}/${o.n}</div>`).join(''));
  }
  if (!ids.length && C.me.l < 3 && !Object.keys(C.me.qd).length) h = '<h4>Getting started</h4><div>Talk to Sheriff Ada Holloway (yellow ! in town). Right-click or press F near her.</div>';
  box.innerHTML = h;
};

// windows
const prevExtra = U.extraWin;
U.extraWin = function (name) {
  if (name === 'quests') U.win('quests', 'Quest Log', null, (o) => {
    const ids = Object.keys(C.me.q);
    o.body.innerHTML = ids.length ? '' : '<p class="dim">No quests. Look for a yellow ! over folks\' heads.</p>';
    for (const id of ids) {
      const q = D.QUESTS[id], st = C.me.q[id];
      const d = el('div', 'dlg', `<b>${esc(q.n)}</b> <span class="dim">(level ${q.lvl})</span><p class="small">${esc(q.text)}</p>` + q.obj.map((ob, i) => `<div class="small">- ${esc(ob.d)}: ${st[i] || 0}/${ob.n}</div>`).join(''));
      const ab = el('button', 'btn ghost', 'Abandon'); ab.onclick = () => C.send({ c: 'abandon', q: id }); d.append(ab); o.body.append(d, el('hr'));
    }
    const yearRound = D.QUEST_ORDER.filter(id => !D.QUESTS[id].hol), done = yearRound.filter(id => C.me.qd[id]).length; o.body.append(el('p', 'dim small', `${done} of ${yearRound.length} quests finished.`));   // 0.71: holiday quests come and go, so they aren't counted
  }, 380);
  if (name === 'dlg') U.win('dlg', '', null, (o) => renderDlg(o), 380);
  if (name === 'vendor') U.win('vendor', 'Pettigrew Mercantile', null, (o) => {
    { const n = dlgNpc && W.NPCS.find(x => x.id === dlgNpc.ty), t = o.el.querySelector('.wtt'); if (t) t.textContent = n ? n.n + (n.t ? ' · ' + n.t : '') : 'Pettigrew Mercantile'; }   // 0.72.5: whose shop this is
    const disc = D.repDiscount && C.me.rep ? D.repDiscount(C.me.rep.saltlick || 0) : 0, pr = (c) => D.money(c - Math.floor(c * disc));
    o.body.innerHTML = `<div class="dim">${D.money(C.me.$)} · Click items in your bags to sell them.${disc ? ' · Township discount ' + Math.round(disc * 100) + '%' : ''}</div>`;
    for (const k in D.CONSUMABLES) {
      if (D.CONSUMABLES[k].craft) continue;
      const c = D.CONSUMABLES[k], row = el('div', 'eqrow', `<span>${c.icon} ${esc(c.n)}</span><b>${pr(c.price)}</b>`);
      const b1 = el('button', 'btn', 'Buy'); b1.onclick = (e) => { e.stopPropagation(); C.send({ c: 'buy', it: k, n: 1 }); };
      const b5 = el('button', 'btn ghost', 'Buy 5'); b5.onclick = (e) => { e.stopPropagation(); C.send({ c: 'buy', it: k, n: 5 }); };
      row.append(b1, b5); o.body.append(row);
    }
    { const row = el('div', 'eqrow', `<span>${U.itemIcon({ k: 'bag', sz: 4 })} Small Saddlebag (4 slots)</span><b>${pr(400)}</b>`); const b1 = el('button', 'btn', 'Buy'); b1.onclick = (e) => { e.stopPropagation(); C.send({ c: 'buy', it: 'bag4' }); }; row.append(b1); o.body.append(row); }
    const sj = el('button', 'btn wide', 'Sell junk and outgrown plain gear'); sj.onclick = () => C.send({ c: 'sellJunk' }); o.body.append(sj);
  }, 340);
  if (name === 'group') U.win('group', 'Posse', null, (o) => {
    const p = C.me.party;
    o.body.innerHTML = '';
    if (p) { o.body.append(el('div', 'dim', p.r ? 'Your raid (' + p.m.length + ' riders):' : 'Your posse:')); for (const m of p.m) o.body.append(el('div', 'eqrow', `<b style="color:${D.CLASSES[m.c].color}">${esc(m.n)}</b><span class="dim">${D.CLASSES[m.c].name}${m.b ? ' (hired)' : ''}${m.i === p.lead ? ' · leader' : ''}</span>`)); }
    else o.body.append(el('p', 'dim', 'You ride alone.'));
    const add = (t, cmd, cls) => { const b = el('button', 'btn wide' + (cls ? ' ' + cls : ''), t); b.onclick = () => { C.send(cmd); setTimeout(() => windows_refresh('group'), 150); }; o.body.append(b); };
    if (!p || (p.lead === C.you && p.m.length < 4 && !p.r)) add('Hire guns to fill the posse', { c: 'hire' });
    // 0.68 raids
    if (p && p.r && p.lead === C.you) { for (const n of D.RAID_SIZES || [10, 20, 40]) if (p.m.length < n) add('Hire guns to fill the raid to ' + n, { c: 'hire', n }); }
    if (p && p.lead === C.you && !p.r && !C.me.inst) add('Make the posse a raid (up to ' + (D.RAID_MAX || 40) + ' riders)', { c: 'raid', on: 1 }, 'ghost');
    if (p && p.lead === C.you && p.r && !C.me.inst && p.m.length <= (D.POSSE_MAX || 6)) add('Turn the raid back into a posse', { c: 'raid', on: 0 }, 'ghost');
    if (p && p.lead === C.you && p.m.some(m => m.b)) add('Dismiss hired guns', { c: 'dismiss' }, 'ghost');
    if (p) add('Leave the posse', { c: 'leaveGroup' }, 'ghost');
    if (!p && C.me.lfg) add('Stop looking for a posse (' + (D.DUNGEONS[C.me.lfg] || D.DUNGEONS.deep).n + ')', { c: 'lfg' });
    if (!p && !C.me.lfg) { const b = el('button', 'btn wide', 'Dungeon Finder (I)'); b.onclick = () => U.toggle('finder', true); o.body.append(b); }
    if (C.mode === 'online') {
      const row = el('div', 'online'); const inp = el('input'); inp.placeholder = 'Rider name'; inp.maxLength = 16; inp.addEventListener('keydown', e => e.stopPropagation());
      const b = el('button', 'btn', 'Invite'); b.onclick = () => { if (inp.value.trim()) C.send({ c: 'invite', n: inp.value.trim() }); inp.value = ''; };
      row.append(inp, b); o.body.append(row);
    }
    o.body.append(el('p', 'dim small', 'Dungeons are built for a posse of four. Take a posse to a dungeon door, or use the Dungeon Finder and you go straight in. Hired guns tank, heal or shoot as your posse needs.'));
  }, 340);
  if (prevExtra) prevExtra(name);
};
function windows_refresh(n) { U.toggle(n, true); }

let dlgNpc = null;
function renderDlg(o) {
  if (!dlgNpc) return;
  const ty = dlgNpc.ty, n = W.NPCS.find(x => x.id === ty);
  const dun = D.DUNGEONS[dlgNpc.dun] || D.DUNGEONS.deep;
  $('.wt', o.el).firstChild.textContent = ty === 'door' ? dun.n : n.n;
  o.body.innerHTML = '';
  if (ty === 'door') {
    const flav = dlgNpc.dun === 'works' ? 'Hot air and hymns rise out of the Works door. The cult is down there, and something bigger.' : (!dlgNpc.dun || dlgNpc.dun === 'deep') ? 'Cold air breathes out of the Coldvein. Something down there is digging.' : (dun.blurb || '');
    const id0 = dlgNpc.id, key0 = dlgNpc.dun || 'deep';
    if (dun.raid) {   // 0.68 a raid's door
      const p = C.me.party, size = dun.raid;
      o.body.append(el('p', '', flav + ' This is a raid for up to ' + size + ' riders (built for level ' + dun.lo + ' to ' + dun.hi + '). Each boss can be looted once a week.'));
      const b = el('button', 'btn wide', p && p.r ? 'Hire guns to ' + size + ' and go in' : 'Make a raid, hire guns to ' + size + ' and go in');
      b.onclick = () => { if (!(p && p.r)) C.send({ c: 'raid', on: 1, n: size }); setTimeout(() => C.send({ c: 'hire', n: size }), 80); setTimeout(() => C.send({ c: 'talk', id: id0, go: 1 }), 200); U.toggle('dlg', false); };
      o.body.append(b); return;
    }
    o.body.append(el('p', '', flav + ' This is a dungeon for a posse of ' + (D.DUNGEON_MIN || 4) + ' to ' + (D.POSSE_MAX || 6) + ' (built for level ' + dun.lo + ' to ' + dun.hi + ').'));
    if (dlgNpc.hero) {   // 0.63 a posse past the dungeon's level picks normal or Heroic
      const g = el('button', 'btn wide', 'Go in'); g.onclick = () => { C.send({ c: 'talk', id: id0, go: 1 }); U.toggle('dlg', false); };
      const h = el('button', 'btn wide', 'Go in on Heroic'); h.title = 'Mobs three levels higher and tougher; every boss drops an extra epic.'; h.onclick = () => { C.send({ c: 'talk', id: id0, go: 1, heroic: 1 }); U.toggle('dlg', false); };
      o.body.append(g, h); return;
    }
    const b = el('button', 'btn wide', 'Hire guns and go in'); b.onclick = () => { C.send({ c: 'hire' }); setTimeout(() => C.send({ c: 'talk', id: id0, go: 1 }), 120); U.toggle('dlg', false); }; o.body.append(b);
    if (D.heroicLvl && C.me && C.me.l >= D.heroicLvl(key0)) { const h = el('button', 'btn ghost wide', 'Hire guns and go in on Heroic'); h.title = 'Mobs three levels higher and tougher; every boss drops an extra epic.'; h.onclick = () => { C.send({ c: 'hire' }); setTimeout(() => C.send({ c: 'talk', id: id0, go: 1, heroic: 1 }), 120); U.toggle('dlg', false); }; o.body.append(h); }
    return;
  }
  o.body.append(el('div', 'dim small', n.t));
  const ch = { quests: C.me.q, qdone: C.me.qd, lvl: C.me.l };
  const mine = D.QUEST_ORDER.filter(id => D.QUESTS[id].giver === ty);
  const turn = mine.filter(id => C.me.q[id] && Q.complete(ch, id)), avail = mine.filter(id => Q.canTake(ch, id)), active = mine.filter(id => C.me.q[id] && !Q.complete(ch, id));
  const sel = dlgNpc.sel;
  if (sel) {
    const q = D.QUESTS[sel], done = turn.includes(sel);
    o.body.append(el('h3', '', esc(q.n)), el('p', '', esc(done ? q.done : q.text)));
    if (!done) o.body.append(el('div', 'small', q.obj.map(ob => '- ' + esc(ob.d) + ': ' + ob.n).join('<br>')));
    o.body.append(el('p', 'small g', `Reward: ${q.xp} XP, ${D.money(q.money)}${q.gear !== undefined ? ', a ' + (q.gq >= 3 ? 'epic' : q.gq === 2 ? 'rare' : 'fine') + ' piece of gear' : ''}`));
    if (done) { const b = el('button', 'btn wide', 'Complete quest'); b.onclick = () => { C.send({ c: 'turnin', q: sel }); dlgNpc.sel = null; }; o.body.append(b); }
    else if (avail.includes(sel)) { const b = el('button', 'btn wide', 'Accept'); b.onclick = () => { C.send({ c: 'accept', q: sel }); dlgNpc.sel = null; }; o.body.append(b); }
    const bk = el('button', 'btn ghost wide', 'Back'); bk.onclick = () => { dlgNpc.sel = null; renderDlg(o); }; o.body.append(bk);
    return;
  }
  const hello = { sheriff: 'Saltlick\'s got more trouble than deputies. You looking for work?', preacher: 'The dead walk in the Reach, child. The Long Dawn needs every hand that can hold a light.', cora: 'Coldvein Mining Company. We\'re short-handed, on account of the night shift being dead.', marisol: 'Saltlick Station. Next train\'s whenever the line\'s fixed.', hob: 'Pettigrew Mercantile! Snake oil, coffee, and I buy whatever you drag in.' }[ty] || n.hello || n.talk || 'Howdy.';
  o.body.append(el('p', 'dlg', esc(hello)));
  const box = el('div', 'dlg');
  for (const id of turn) { const a = el('a', 'opt', (window.ICONS ? ICONS.html('q_quest', 'qi') : '? ') + esc(D.QUESTS[id].n) + ' (complete)'); a.onclick = () => { dlgNpc.sel = id; renderDlg(o); }; box.append(a); }
  for (const id of avail) { const a = el('a', 'opt', (window.ICONS ? ICONS.html('q_quest', 'qi') : '! ') + esc(D.QUESTS[id].n)); a.onclick = () => { dlgNpc.sel = id; renderDlg(o); }; box.append(a); }
  for (const id of active) { const a = el('a', 'opt dim', '… ' + esc(D.QUESTS[id].n) + ' (in progress)'); a.onclick = () => { dlgNpc.sel = id; renderDlg(o); }; box.append(a); }
  o.body.append(box);
  if (n.vendor) { const b = el('button', 'btn wide', 'Browse the goods'); b.onclick = () => { U.toggle('dlg', false); U.vendorOpen = true; U.toggle('vendor', true); U.toggle('bags', true); }; o.body.append(b); }
  if (U.dlgExtra) U.dlgExtra(ty, n, o.body, dlgNpc);
  if (!turn.length && !avail.length && !active.length && !n.vendor && mine.length) o.body.append(el('p', 'dim small', mine.every(id => C.me.qd[id]) ? 'Nothing more for you right now. Thank you, rider.' : 'Come back when you\'ve got more experience.'));
}
window.EXTRA_EVENTS = window.EXTRA_EVENTS || {};
EXTRA_EVENTS.dlg = function (ev) {
  dlgNpc = { id: ev.id, ty: ev.ty, sel: null, dun: ev.dun, hero: ev.hero };
  const ch = { quests: C.me.q, qdone: C.me.qd, lvl: C.me.l };
  const mine = D.QUEST_ORDER.filter(id => D.QUESTS[id].giver === ev.ty);
  const turn = mine.filter(id => C.me.q[id] && Q.complete(ch, id)), avail = mine.filter(id => Q.canTake(ch, id));
  if (turn.length + avail.length === 1 && !(U.hasService && U.hasService(ev.ty))) dlgNpc.sel = (turn[0] || avail[0]);
  SFX.play('click'); U.toggle('dlg', true);
};
EXTRA_EVENTS.qp = (ev) => { U.log(ev.txt, 'sys'); U.renderTracker(); };
EXTRA_EVENTS.qdone = (ev) => { SFX.play('quest'); U.banner('Quest complete: ' + D.QUESTS[ev.q].n); };
EXTRA_EVENTS.invite = (ev) => {
  U.log(ev.from + ' invites you to ride in their posse.', 'party');
  const b = el('div', 'win', `<div class="wt">Posse invite</div><div class="wb"><p>${esc(ev.from)} invites you to their posse.</p></div>`); b.style.display = 'block'; b.style.top = '30%';
  const y = el('button', 'btn', 'Join'); y.onclick = () => { C.send({ c: 'join' }); b.remove(); };
  const n = el('button', 'btn ghost', 'Decline'); n.onclick = () => b.remove();
  $('.wb', b).append(y, n); $('#wins').append(b); setTimeout(() => b.remove(), 60000);
};
// close vendor/dialog when walking away
const baseFrame = U.frame;
U.frame = function (dt) {
  baseFrame(dt);
  if (!C.me || !C.self) return;
  for (const e of C.ents.values()) if (e.info && e.info.k === 'o' && e.model) e.model.visible = !!(e.s && e.s.on);
  if (dlgNpc) { const e = C.ents.get(dlgNpc.id); const open = (U._wins && U._wins.dlg && U._wins.dlg.open); if (!e || Math.hypot(e.x - C.self.x, e.z - C.self.z) > 12) { dlgNpc = null; U.toggle('dlg', false); U.toggle('vendor', false); U.vendorOpen = false; } }
  if (U.vendorOpen && (!dlgNpc || !(U.isOpen('vendor') || U.isOpen('shop')))) { U.vendorOpen = false; U.toggle('vendor', false); if (U.isOpen('bags')) U.refresh('bags'); }   // 0.72.5: a closed shop window ends selling
};
// keep the dialog in step with quest changes
const baseOnMe = U.onMe;
U.onMe = function (old, me) { baseOnMe(old, me); };

// models for ground objects
const baseAnim = GFX.animate;
GFX.animate = function (m, st, dt) { if (m.userData.obj) { m.rotation.y += dt * 0.5 * (m.userData.spin || 0); return; } baseAnim(m, st, dt); };
// ---------- 0.73 prop kit: chunky painted props built in code ----------
// Parts are merged into one geometry per material, with the paint baked into vertex colours: darker and violet toward
// the ground and on undersides, warm on top. Shared by the ore, herbs, mailbox, pickups and doors.
function propKit() {
  const T = THREE, pos = [], col = [];
  const hash = (x, y, z, k) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + k * 19.3) * 43758.5453; return s - Math.floor(s) - 0.5; };
  const kit = {
    // geo, colour, position, rotation, scale, jitter
    add(geo, c, p, r, s, j) {
      const g = geo.index ? geo.toNonIndexed() : geo, P = g.attributes.position, C = new T.Color(c), v = new T.Vector3();
      const sc = s == null ? [1, 1, 1] : typeof s === 'number' ? [s, s, s] : s;
      const M = new T.Matrix4().compose(new T.Vector3(...(p || [0, 0, 0])), new T.Quaternion().setFromEuler(new T.Euler(...(r || [0, 0, 0]))), new T.Vector3(...sc));
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i);
        if (j) { const x = v.x, y = v.y, z = v.z; v.x += hash(x, y, z, 1) * j; v.y += hash(x, y, z, 2) * j; v.z += hash(x, y, z, 3) * j; }
        v.applyMatrix4(M); pos.push(v.x, v.y, v.z); col.push(C.r, C.g, C.b);
      }
      if (g !== geo) g.dispose(); geo.dispose();
      return kit;
    },
    box(c, w, h, d, p, r, j) { return kit.add(new T.BoxGeometry(w, h, d), c, p, r, null, j); },
    cyl(c, rt, rb, h, seg, p, r, open) { return kit.add(new T.CylinderGeometry(rt, rb, h, seg, 1, !!open), c, p, r); },
    nug(c, rad, p, r, s) { return kit.add(new T.OctahedronGeometry(rad, 0), c, p, r, s); },
    rock(c, rad, p, s, j, ry) { return kit.add(new T.DodecahedronGeometry(rad, 0), c, p, [0, ry || 0, 0], s, j); },
    // a tapered stick from a to b
    stick(c, a, b, r0, r1, seg) {
      const A = new T.Vector3(...a), d = new T.Vector3(...b).sub(A), L = d.length(); d.normalize();
      const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d), e = new T.Euler().setFromQuaternion(q);
      const g = new T.CylinderGeometry(r1, r0, L, seg || 4, 1, true); g.translate(0, L / 2, 0);
      return kit.add(g, c, a, [e.x, e.y, e.z]);
    },
    geometry(o) {
      o = o || {};
      let y0 = 1e9, y1 = -1e9; for (let i = 1; i < pos.length; i += 3) { y0 = Math.min(y0, pos[i]); y1 = Math.max(y1, pos[i]); }
      const out = new Float32Array(col.length), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), n = new T.Vector3();
      const violet = new T.Color(0x2a1a3a), warm = new T.Color(0xffd890), C = new T.Color();
      const grad = o.grad == null ? 0.55 : o.grad;
      for (let i = 0; i < pos.length; i += 9) {
        a.fromArray(pos, i); b.fromArray(pos, i + 3); c.fromArray(pos, i + 6);
        n.subVectors(c, b).cross(a.sub(b)).normalize();
        for (let k = 0; k < 3; k++) {
          const j = i + k * 3, h = (pos[j + 1] - y0) / Math.max(1e-6, y1 - y0);
          C.setRGB(col[j], col[j + 1], col[j + 2]);
          C.multiplyScalar(1 - grad * 0.55 + grad * h);
          if (n.y > 0) C.lerp(warm, n.y * 0.1); else C.lerp(violet, -n.y * 0.45);
          C.lerp(violet, Math.max(0, 0.3 - h) * grad);
          if (o.facet) C.multiplyScalar(0.82 + 0.28 * Math.max(0, n.x * 0.35 + n.y * 0.75 + n.z * 0.55));
          out[j] = C.r; out[j + 1] = C.g; out[j + 2] = C.b;
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(out, 3));
      g.computeVertexNormals(); g.computeBoundingSphere(); g.computeBoundingBox();
      return g;
    }
  };
  return kit;
}
GFX.propKit = propKit;
const mats = {};
// shared materials for kit geometry: 'lit', 'glow' (unlit), or a lit one that gives off a little of its own colour
GFX.propMat = function (kind) {
  const T = THREE; if (mats[kind]) return mats[kind];
  return (mats[kind] = kind === 'glow' ? new T.MeshBasicMaterial({ vertexColors: true }) : kind === 'halo' ? null : new T.MeshLambertMaterial(kind === 'lit' ? { vertexColors: true, flatShading: true } : { vertexColors: true, flatShading: true, emissive: new T.Color(kind).multiplyScalar(0.22) }));
};
GFX.propMesh = function (geo, mat, shadow) { const m = new THREE.Mesh(geo, GFX.propMat(mat || 'lit')); m.castShadow = shadow !== false; m.receiveShadow = true; return m; };

// ---------- pickups and doors ----------
const geos = {};
function halo(color, r, opacity, y) {
  const T = THREE, key = 'halo' + color;
  if (!geos[key]) geos[key] = { g: new T.IcosahedronGeometry(1, 1), m: new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending }) };
  const h = new T.Mesh(geos[key].g, geos[key].m); h.scale.setScalar(r); h.position.y = y; return h;
}
function spikeGeo() {   // a forged rail spike lying in the dirt, with gold glints over it
  const T = THREE, k = propKit(), gl = propKit();
  k.cyl(0x7a7078, 0.075, 0.035, 0.66, 4, [0.02, 0.17, 0], [0, 0, 1.36]);
  k.cyl(0x5a5058, 0.001, 0.036, 0.16, 4, [0.42, 0.09, 0], [0, 0, -1.78]);
  k.box(0x8a8088, 0.11, 0.24, 0.19, [-0.33, 0.25, 0], [0, 0, -0.21]);
  k.box(0xb0683c, 0.05, 0.13, 0.13, [-0.39, 0.3, 0], [0, 0, -0.21]);
  k.box(0xa45a30, 0.16, 0.03, 0.08, [0.05, 0.215, 0.03], [0, 0, -0.21]);
  for (const [x, z, s] of [[0.3, 0.2, 0.07], [-0.2, -0.22, 0.05], [-0.05, 0.25, 0.04]]) k.rock(0x8a7258, s, [x, s * 0.5, z]);
  for (const [x, y, z, s] of [[-0.3, 0.52, 0.02, 0.09], [0.24, 0.42, 0.1, 0.06], [0.05, 0.64, -0.08, 0.045]]) { gl.nug(0xffe890, s, [x, y, z], null, [0.28, 1, 0.28]); gl.nug(0xffe890, s, [x, y, z], null, [0.9, 0.24, 0.24]); }
  return { body: k.geometry({ grad: 0.3 }), glint: gl.geometry({ grad: 0 }) };
}
function frameGeo(exit) {   // a mine-timber doorway: posts, braces, a slung sign and a lantern
  const k = propKit(), gl = propKit();
  const wood = exit ? 0x7a684a : 0x9a7040, dark = exit ? 0x54442e : 0x6a4626, iron = 0x3c3a44, brass = 0xd0a048;
  for (const s of [-1, 1]) {
    k.box(wood, 0.32, 3.15, 0.32, [s * 1.6, 1.6, 0], [0, 0, s * 0.012], 0.03);
    k.box(dark, 0.42, 0.14, 0.42, [s * 1.6, 2.95, 0]); k.box(dark, 0.4, 0.12, 0.4, [s * 1.6, 0.55, 0]);
    k.stick(dark, [s * 1.55, 2.35, 0], [s * 0.85, 3.1, 0], 0.09, 0.09, 4);
    for (const [dx, r, z] of [[-0.04, 0.2, 0.18], [0.04, 0.14, -0.14], [-0.22, 0.14, -0.1]]) k.rock(0x8a7a66, r, [s * (1.6 + dx), r * 0.55, z], [1, 0.8, 1], 0.08, dx * 9);
    for (const y of [0.55, 2.95]) k.nug(brass, 0.05, [s * 1.6, y, 0.22]);
  }
  k.box(wood, 3.6, 0.34, 0.38, [0, 3.2, 0], [0, 0, 0], 0.04);
  k.box(dark, 3.3, 0.09, 0.44, [0, 3.41, 0]);
  for (const s of [-1, 1]) { k.box(dark, 0.1, 0.4, 0.42, [s * 1.74, 3.2, 0]); k.box(iron, 0.035, 0.26, 0.035, [s * 0.55, 2.93, 0.12]); }
  k.box(exit ? 0xb89c6c : 0xc89858, 1.4, 0.46, 0.1, [0, 2.62, 0.12], [0, 0, exit ? -0.03 : 0.04]);
  k.box(dark, 1.48, 0.06, 0.13, [0, 2.86, 0.12]); k.box(dark, 1.48, 0.06, 0.13, [0, 2.39, 0.12]);
  if (exit) {                                  // a painted arrow: the way out
    k.box(0xb03020, 0.6, 0.09, 0.03, [-0.09, 2.62, 0.19]);
    k.add(new THREE.ConeGeometry(0.15, 0.3, 3), 0xb03020, [0.34, 2.62, 0.19], [0, 0, -Math.PI / 2], [1, 1, 0.2]);
  } else {                                     // a longhorn skull
    const bone = 0xf0e4c4;
    k.rock(bone, 0.17, [0, 2.68, 0.21], [1, 0.9, 0.55]); k.cyl(bone, 0.09, 0.045, 0.26, 5, [0, 2.49, 0.22]);
    for (const s of [-1, 1]) { k.stick(bone, [s * 0.12, 2.72, 0.2], [s * 0.4, 2.73, 0.21], 0.05, 0.035, 4); k.stick(0xe0d0a8, [s * 0.4, 2.73, 0.21], [s * 0.6, 2.9, 0.22], 0.035, 0.004, 4); k.nug(0x1c1410, 0.035, [s * 0.065, 2.68, 0.31]); }
  }
  // the lantern under the left brace
  k.box(iron, 0.02, 0.3, 0.02, [-1.05, 2.9, 0.24]); k.cyl(brass, 0.03, 0.15, 0.1, 6, [-1.05, 2.73, 0.24]); k.cyl(brass, 0.13, 0.13, 0.05, 6, [-1.05, 2.42, 0.24]);
  for (const s of [-1, 1]) k.box(iron, 0.02, 0.27, 0.02, [-1.05 + s * 0.1, 2.57, 0.24]);
  gl.cyl(exit ? 0xa8ecff : 0xffd060, 0.085, 0.085, 0.24, 6, [-1.05, 2.57, 0.24]);
  return { body: k.geometry({ grad: 0.45 }), glint: gl.geometry({ grad: 0 }) };
}

const baseModel = GFX.makeModel;
GFX.makeModel = function (info) {
  if (info.k !== 'o') return baseModel(info);
  const T = THREE, g = new T.Group();
  const kind = info.ty === 'spike' ? 'spike' : info.ty === 'door' ? 'door' : 'exit';
  const G = geos[kind] || (geos[kind] = kind === 'spike' ? spikeGeo() : frameGeo(kind === 'exit'));
  g.add(GFX.propMesh(G.body, 'lit', false), GFX.propMesh(G.glint, 'glow', false));
  if (kind === 'spike') { g.add(halo(0x6a5420, 0.34, 0.2, 0.3)); g.userData.h = 0.8; g.userData.spin = 1; }
  else { const h = halo(kind === 'door' ? 0x805018 : 0x205868, 0.27, 0.45, 2.57); h.position.x = -1.05; h.position.z = 0.24; g.add(h); g.userData.h = 3.4; }
  g.userData.obj = true;
  return g;
};
})();
