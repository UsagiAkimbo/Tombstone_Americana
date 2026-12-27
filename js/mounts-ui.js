// SUNDOWN REACH - horses (Z to ride), the Livery, stagecoach dialogs and map pins, and horse and coach models.
(function () {
'use strict';
const D = WWD, U = UI;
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

// ---------- models: the horses and the coach are sculpted in js/horse-gfx.js ----------
function want(e) { if (e.info.k === 'm') { const M = D.MOBS[e.info.ty]; return M && M.horse && !e.s.dead ? M.horse : ''; } const a = e.s && e.s.a; if (!a) return ''; for (const x of a) { if (x[0] === 'coach') return 'coach'; if (x[0].indexOf('m_') === 0) return x[0].slice(2); } return ''; }
function sync(e) {
  const m = e.model, k = e.s.f & 1 ? '' : want(e);
  if ((m.userData.mk || '') === k) return;
  if (m.userData.mount) { m.remove(m.userData.mount); m.userData.mount = null; }
  if (m.userData.baseH == null) m.userData.baseH = m.userData.h;
  m.userData.mk = k; m.userData.h = m.userData.baseH + (k === 'coach' ? 0.5 : k ? 1.3 : 0);
  if (!k) { const L = m.userData.body.userData.rig; if (L.legL) { L.legL.rotation.z = 0; L.legR.rotation.z = 0; } return; }
  const r = k === 'coach' ? GFX.makeCoach() : GFX.makeHorse(e.info.ty === 'gb_brigadier' ? 'pale' : k); m.add(r); m.userData.mount = r;
}
// the Blender 'ride' clip sits narrower than the horse's barrel: spread its thighs once (the clip is shared per body)
function straddle(clip, restQ) {
  if (!clip || clip.straddled) return; clip.straddled = 1;
  const T = THREE, q = new T.Quaternion();
  for (const [bone, side] of [['thighR', -1], ['thighL', 1]]) {
    const t = clip.tracks.find(t => t.name.replace(/[._]/g, '') === bone + 'quaternion'); if (!t) continue;
    const hips = restQ.hips; if (!hips) continue;
    const out = new T.Quaternion().setFromEuler(new T.Euler(0, side * 0.18, side * 0.22)).premultiply(hips.clone().invert()).multiply(hips);
    for (let i = 0; i < t.values.length; i += 4) q.fromArray(t.values, i).premultiply(out).toArray(t.values, i);
  }
}
const baseAnim = GFX.animate;
GFX.animate = function (m, st, dt) {
  baseAnim(m, st, dt);
  const r = m.userData.mount; if (!r || st.dead) return;
  const body = m.userData.body, L = body.userData.rig, coachRide = m.userData.mk === 'coach';
  const H = m.userData.human; if (H) straddle(H.R.clips.L_ride, H.R.restQ);
  // its own stride clock: people (js/human.js) never set st.ph, which left a galloping horse's bones at NaN
  st.mph = (st.mph || 0) + dt * (st.moving ? 9 : 2);
  const gal = st.moving ? Math.sin(st.mph * 1.3) : 0;
  body.position.y = coachRide ? 1.35 : 0.62 + Math.abs(gal) * 0.12; body.position.z = coachRide ? 0.95 : 0;
  if (L.legL) { L.legL.rotation.x = -1.35; L.legR.rotation.x = -1.35; L.legL.rotation.z = -0.35; L.legR.rotation.z = 0.35; }
  const legsOf = (h) => GFX.horseGait(h, st.mph * 1.3, st.moving);
  if (coachRide) { for (const h of r.userData.team) legsOf(h); for (const w of r.userData.wheels) w.rotation.x += dt * (st.moving ? 8 : 0); }
  else { legsOf(r); r.position.y = Math.abs(gal) * 0.08; }
};
const prevFrame = U.frame;
U.frame = function (dt) {
  prevFrame(dt);
  for (const e of C.ents.values()) if (e.model && e.s && (e.info.k === 'p' || (e.info.k === 'm' && (D.MOBS[e.info.ty] || {}).horse))) sync(e);
};
})();
