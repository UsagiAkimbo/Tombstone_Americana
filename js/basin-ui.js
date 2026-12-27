// SUNDOWN REACH - Brimstone Basin in the page: the rail line dialogs, the brimstone crystal model, arrival banner.
(function () {
'use strict';
const D = WWD, W = WWW, U = UI, T = THREE;
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };

// ---------- the rail line ----------
const prevDlg = U.dlgExtra;
U.dlgExtra = function (ty, n, body, npc) {
  if (prevDlg) prevDlg(ty, n, body, npc);
  const me = C.me; if (!me) return;
  if (ty === 'marisol') {
    if (me.l >= D.RAIL_LVL) {
      body.append(el('p', 'small dim', 'The Basin line runs north to Cinder Gap in Brimstone Basin, country for riders level 11 to 20.'));
      const b = el('button', 'btn wide', 'Ride the rail to Brimstone Basin'); b.onclick = () => { C.send({ c: 'rail', to: 'basin' }); U.toggle('dlg', false); }; body.append(b);
    } else body.append(el('p', 'small dim', 'The Basin line opens to riders at level ' + D.RAIL_LVL + '.'));
  }
  if (ty === 'ike') { const b = el('button', 'btn wide', 'Ride the rail back to Saltlick'); b.onclick = () => { C.send({ c: 'rail', to: 'zone' }); U.toggle('dlg', false); }; body.append(b); }
};
// folks who offer a ride open on their main page, not straight into a quest
const prevSvc = U.hasService;
U.hasService = (ty) => ty === 'ike' || (ty === 'marisol' && C.me && C.me.l >= D.RAIL_LVL) || (prevSvc ? prevSvc(ty) : false);
const prevMark = U.npcMarkExtra;
U.npcMarkExtra = (e) => (e.info.ty === 'ike' || (e.info.ty === 'marisol' && C.me && C.me.l >= D.RAIL_LVL)) ? '⛟' : (prevMark ? prevMark(e) : '');
window.EXTRA_EVENTS = window.EXTRA_EVENTS || {};
EXTRA_EVENTS.rail = (ev) => { if (window.SFX) SFX.play('quest'); U.banner(ev.map === 'basin' ? 'Brimstone Basin' : 'Sundown Reach'); };

// ---------- brimstone crystal ----------
let crystal = null;
function crystalGeo() {
  const k = GFX.propKit(), c = GFX.propKit();
  for (const [x, z, s] of [[0, 0, 0.34], [0.3, 0.12, 0.2], [-0.28, 0.14, 0.22], [-0.05, -0.3, 0.2]]) k.rock(0x5a4038, s, [x, s * 0.45, z], [1.1, 0.7, 1.1], 0.09, x * 9);
  // one tall shard and a crown of small ones leaning out of the rubble
  for (const [x, z, h, w, lean, yaw] of [[0, 0, 0.82, 0.19, 0, 0], [0.19, 0.09, 0.5, 0.11, 0.45, 0.45], [-0.2, 0.08, 0.56, 0.12, 0.4, 2.8], [-0.03, -0.2, 0.42, 0.1, 0.55, 4.6], [0.08, 0.22, 0.3, 0.08, 0.7, 1.4], [-0.24, -0.13, 0.26, 0.07, 0.8, 3.7]]) {
    const d = [Math.sin(lean) * Math.cos(yaw), Math.cos(lean), Math.sin(lean) * Math.sin(yaw)], a = [x, 0.16, z];
    const b = [a[0] + d[0] * h, a[1] + d[1] * h, a[2] + d[2] * h], e = [b[0] + d[0] * w * 1.9, b[1] + d[1] * w * 1.9, b[2] + d[2] * w * 1.9];
    c.stick(0xf0c020, a, b, w * 0.78, w, 6); c.stick(0xfff070, b, e, w, 0.004, 6);
  }
  for (const [x, y, z] of [[0.42, 0.9, 0.1], [-0.4, 0.66, -0.16], [0.14, 1.3, -0.2]]) c.nug(0xfff4a0, 0.055, [x, y, z], null, [0.5, 1.3, 0.5]);
  return { rock: k.geometry(), shard: c.geometry({ grad: 0.45, facet: true }), halo: new T.IcosahedronGeometry(0.6, 1), hm: new T.MeshBasicMaterial({ color: 0xffd040, transparent: true, opacity: 0.09, depthWrite: false, blending: T.AdditiveBlending }) };
}
const baseModel = GFX.makeModel;
GFX.makeModel = function (info) {
  if (info.k !== 'o' || info.ty !== 'crystal') return baseModel(info);
  const g = new T.Group(), G = crystal || (crystal = crystalGeo());
  g.add(GFX.propMesh(G.rock), GFX.propMesh(G.shard, 'glow', false));
  const glow = new T.Mesh(G.halo, G.hm); glow.position.y = 0.7; glow.scale.set(1, 1.15, 1); g.add(glow);
  g.userData.h = 1.3; g.userData.spin = 1; g.userData.obj = true;
  return g;
};
})();
