// SUNDOWN REACH - horses (Z to ride), the Livery, stagecoach dialogs and map pins, and horse and coach models.
(function () {
'use strict';
const D = WWD, U = UI, T = THREE;
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const esc = U.esc;
U.keyCmd = U.keyCmd || {};
U.keyCmd.z = () => { if (C.me && !C.me.ride) C.send({ c: 'mount' }); };
U.AURA.coach = ['Riding the stagecoach', (window.ICONS && ICONS.html('au_coach')) || '⛟', 0];
for (const k in D.MOUNTS) U.AURA['m_' + k] = [D.MOUNTS[k].n + ' (Z to climb down)', (window.ICONS && ICONS.html(ICONS.auraKey('m_' + k))) || '♞', 0];

// ---------- dialogs ----------
const prevDlg = U.dlgExtra;
U.dlgExtra = function (ty, n, body, npc) {
  if (prevDlg) prevDlg(ty, n, body, npc);
  const me = C.me; if (!me) return;
  if (ty === 'juniper') {
    for (const k in D.MOUNTS) {
      const M = D.MOUNTS[k], owned = (me.mounts || []).includes(k);
      const row = el('div', 'rec', `<div class="prow"><span class="rname"><span class="cell xs">${window.ICONS ? ICONS.html(ICONS.auraKey('m_' + k)) : ''}</span><b>${esc(M.n)}</b> <span class="dim small">(level ${M.lvl})</span></span></div><div class="small">${esc(M.d)}</div>`);
      const b = el('button', 'btn' + (owned ? ' ghost' : ''), owned ? 'Owned' : 'Buy ' + D.money(M.price));
      b.disabled = owned || me.l < M.lvl || me.$ < M.price;
      b.onclick = () => { C.send({ c: 'buyMount', m: k }); U.toggle('dlg', false); };
      row.querySelector('.prow').append(b); body.append(row);
    }
    if ((me.mounts || []).length) { const b = el('button', 'btn wide', 'Saddle up (Z)'); b.onclick = () => { U.toggle('dlg', false); C.send({ c: 'mount' }); }; body.append(b); }
  }
  if (n && n.coach) {
    const from = n.coach, known = me.coach || [];
    body.append(el('p', 'small dim', 'Pick a stop. The coach won\'t stop for trouble on the road, and nothing on the road can touch you.'));
    for (const k in D.COACH) {
      if (k === from) continue;
      const c = D.COACH[k], ok = known.includes(k), price = D.coachPrice(from, k);
      const row = el('div', 'prow', `<span>${esc(c.n)}</span>`);
      if (ok) { const b = el('button', 'btn', 'Ride ' + D.money(price)); b.disabled = me.$ < price; b.onclick = () => { C.send({ c: 'coach', from, to: k }); U.toggle('dlg', false); }; row.append(b); }
      else row.append(el('span', 'dim small', 'not found yet'));
      body.append(row);
    }
  }
};
const prevMark = U.npcMarkExtra;
U.npcMarkExtra = (e) => e.info.ty === 'juniper' ? '♞' : e.info.ty.indexOf('coach_') === 0 ? '⛟' : (prevMark ? prevMark(e) : '');
const prevMap = U.mapExtra;
U.mapExtra = function (x, k) {
  if (prevMap) prevMap(x, k);
  const known = (C.me && C.me.coach) || [];
  x.font = '12px serif'; x.textAlign = 'center';
  for (const id in D.COACH) {
    const c = D.COACH[id], px = (c.x + 300) * k, pz = (c.z + 300) * k, on = known.includes(id);
    x.fillStyle = on ? '#ffd890' : 'rgba(120,110,90,.8)'; x.strokeStyle = '#000'; x.lineWidth = 1;
    x.beginPath(); x.rect(px - 5, pz - 5, 10, 10); x.fill(); x.stroke();
    if (on) { x.fillStyle = 'rgba(0,0,0,.7)'; x.fillText('Coach', px + 1, pz + 18); x.fillStyle = '#ffd890'; x.fillText('Coach', px, pz + 17); }
  }
};
window.EXTRA_EVENTS = window.EXTRA_EVENTS || {};
EXTRA_EVENTS.mount = (ev) => { const p = C.ents.get(ev.s); if (p && p.model && typeof GFX !== 'undefined') GFX.burst({ x: ev.x, y: (p.y || 0) + 0.6, z: ev.z }, 0xc8a878, 16); if (window.SFX && SFX.play) SFX.play('step', { x: ev.x, y: 0, z: ev.z }); };

// ---------- models: one shared set of geometry and materials ----------
const G = {};
function shared() {
  if (G.box) return G;
  G.box = new T.BoxGeometry(1, 1, 1); G.wheel = new T.CylinderGeometry(0.55, 0.55, 0.12, 12);
  const L = (c, o) => new T.MeshLambertMaterial(Object.assign({ color: c }, o || {}));
  G.horse = { coat: L(0x8a6238), mane: L(0x2e2018), hoof: L(0x1e1814), saddle: L(0x5a3418), eye: L(0x101010) };
  G.stallion = { coat: L(0xd8d2c0), mane: L(0x3a3a34), hoof: L(0x2a2a26), saddle: L(0x2a1a14), eye: new T.MeshBasicMaterial({ color: 0x80ffa0 }) };
  G.mustang = { coat: L(0xc8a060), mane: L(0x2a1a10), hoof: L(0x241a12), saddle: L(0x6a3a1c), eye: L(0x101010) };   // 0.66: a buckskin mustang
  G.charger = { coat: L(0x120c0a), mane: L(0xc03a10, { emissive: 0x501000 }), hoof: L(0x3a1a0a, { emissive: 0x200800 }), saddle: L(0x5a1010), eye: new T.MeshBasicMaterial({ color: 0xffa020 }) };   // the Hellfire Charger
  G.nightmare = { coat: L(0x14110f), mane: L(0x2a0a06), hoof: L(0x0a0806), saddle: L(0x3a1010), eye: new T.MeshBasicMaterial({ color: 0xff6a10 }) };   // 0.34: the Horseman's
  G.wood = L(0x5a3a22); G.dark = L(0x241810); G.brass = L(0xb08840, { emissive: 0x201000 });
  return G;
}
function bx(par, m, x, y, z, sx, sy, sz) { const o = new T.Mesh(G.box, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; par.add(o); return o; }
function horse(kind) {
  const P = G[kind], g = new T.Group(), legs = [];
  bx(g, P.coat, 0, 1.15, 0, 0.62, 0.62, 1.7);                     // barrel
  const neck = new T.Group(); neck.position.set(0, 1.35, 0.8); neck.rotation.x = -0.6; g.add(neck);
  bx(neck, P.coat, 0, 0.35, 0, 0.32, 0.8, 0.4); bx(neck, P.mane, 0, 0.4, -0.2, 0.1, 0.8, 0.12);
  const head = new T.Group(); head.position.set(0, 0.75, 0.1); neck.add(head); head.rotation.x = 1.2;
  bx(head, P.coat, 0, 0, 0.25, 0.28, 0.3, 0.65); bx(head, P.eye, 0.15, 0.06, 0.15, 0.04, 0.06, 0.06); bx(head, P.eye, -0.15, 0.06, 0.15, 0.04, 0.06, 0.06);
  bx(g, P.saddle, 0, 1.5, -0.05, 0.66, 0.12, 0.6);
  const tail = new T.Group(); tail.position.set(0, 1.3, -0.85); g.add(tail); bx(tail, P.mane, 0, -0.35, -0.1, 0.12, 0.75, 0.12); tail.rotation.x = 0.35;
  for (const [x, z] of [[-0.2, 0.65], [0.2, 0.65], [-0.2, -0.65], [0.2, -0.65]]) { const l = new T.Group(); l.position.set(x, 0.9, z); g.add(l); bx(l, P.coat, 0, -0.42, 0, 0.16, 0.85, 0.18); bx(l, P.hoof, 0, -0.85, 0.02, 0.18, 0.1, 0.22); legs.push(l); }
  g.userData.legs = legs; g.userData.tail = tail; g.userData.head = neck;
  return g;
}
function coach() {
  const g = new T.Group(), s = shared();
  bx(g, s.wood, 0, 1.45, -0.6, 1.7, 1.4, 2.4); bx(g, s.dark, 0, 2.2, -0.6, 1.8, 0.1, 2.5);
  bx(g, s.dark, 0.86, 1.5, -0.6, 0.04, 0.5, 0.9); bx(g, s.dark, -0.86, 1.5, -0.6, 0.04, 0.5, 0.9); // windows
  bx(g, s.wood, 0, 1.2, 0.95, 1.5, 0.15, 0.7); bx(g, s.brass, 0.8, 2.0, 0.7, 0.12, 0.12, 0.12); bx(g, s.brass, -0.8, 2.0, 0.7, 0.12, 0.12, 0.12);
  const wheels = [];
  for (const [x, z] of [[-0.95, 0.3], [0.95, 0.3], [-0.95, -1.4], [0.95, -1.4]]) { const w = new T.Mesh(s.wheel, s.dark); w.rotation.z = Math.PI / 2; w.position.set(x, 0.55, z); g.add(w); wheels.push(w); }
  const team = []; for (const x of [-0.5, 0.5]) { const h = horse('horse'); h.scale.setScalar(0.9); h.position.set(x, 0, 2.8); g.add(h); team.push(h); }
  bx(g, s.dark, 0, 0.95, 1.7, 0.08, 0.08, 1.6); // tongue
  g.userData.wheels = wheels; g.userData.team = team;
  return g;
}
function want(e) { if (e.info.k === 'm') { const M = D.MOBS[e.info.ty]; return M && M.horse && !e.s.dead ? M.horse : ''; } const a = e.s && e.s.a; if (!a) return ''; for (const x of a) { if (x[0] === 'coach') return 'coach'; if (x[0].indexOf('m_') === 0) return x[0].slice(2); } return ''; }
function sync(e) {
  const m = e.model, k = e.s.f & 1 ? '' : want(e);
  if ((m.userData.mk || '') === k) return;
  if (m.userData.mount) { m.remove(m.userData.mount); m.userData.mount = null; }
  if (m.userData.baseH == null) m.userData.baseH = m.userData.h;
  m.userData.mk = k; m.userData.h = m.userData.baseH + (k === 'coach' ? 0.5 : k ? 1.3 : 0);
  if (!k) { const L = m.userData.body.userData.rig; if (L.legL) { L.legL.rotation.z = 0; L.legR.rotation.z = 0; } return; }
  shared(); const r = k === 'coach' ? coach() : horse(D.MOUNTS[k] || G[k] ? k : 'horse'); m.add(r); m.userData.mount = r;
}
const baseAnim = GFX.animate;
GFX.animate = function (m, st, dt) {
  baseAnim(m, st, dt);
  const r = m.userData.mount; if (!r || st.dead) return;
  const body = m.userData.body, L = body.userData.rig, coachRide = m.userData.mk === 'coach';
  const gal = st.moving ? Math.sin(st.ph * 1.3) : 0;
  body.position.y = coachRide ? 1.35 : 0.62 + Math.abs(gal) * 0.12; body.position.z = coachRide ? 0.95 : 0;
  if (L.legL) { L.legL.rotation.x = -1.35; L.legR.rotation.x = -1.35; L.legL.rotation.z = -0.35; L.legR.rotation.z = 0.35; }
  const legsOf = (h) => { const lg = h.userData.legs; lg[0].rotation.x = gal * 0.7; lg[3].rotation.x = gal * 0.7; lg[1].rotation.x = -gal * 0.7; lg[2].rotation.x = -gal * 0.7; h.userData.tail.rotation.x = 0.35 + Math.abs(gal) * 0.3; h.userData.head.rotation.x = -0.6 + gal * 0.08; };
  if (coachRide) { for (const h of r.userData.team) legsOf(h); for (const w of r.userData.wheels) w.rotation.x += dt * (st.moving ? 8 : 0); }
  else { legsOf(r); r.position.y = Math.abs(gal) * 0.08; }
};
const prevFrame = U.frame;
U.frame = function (dt) {
  prevFrame(dt);
  for (const e of C.ents.values()) if (e.model && e.s && (e.info.k === 'p' || (e.info.k === 'm' && (D.MOBS[e.info.ty] || {}).horse))) sync(e);
};
})();
