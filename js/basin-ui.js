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
const baseModel = GFX.makeModel;
GFX.makeModel = function (info) {
  if (info.k !== 'o' || info.ty !== 'crystal') return baseModel(info);
  const g = new T.Group();
  const m = new T.Mesh(new T.OctahedronGeometry(0.45, 0), new T.MeshLambertMaterial({ color: 0xe8c838, emissive: 0xc09010, emissiveIntensity: 0.8, flatShading: true }));
  m.scale.set(1, 1.5, 1); m.position.y = 0.6; g.add(m);
  const glow = new T.Mesh(new T.SphereGeometry(0.6, 8, 6), new T.MeshBasicMaterial({ color: 0xffe060, transparent: true, opacity: 0.22, depthWrite: false }));
  glow.position.y = 0.6; g.add(glow);
  g.userData.h = 1.3; g.userData.spin = 1; g.userData.obj = true;
  return g;
};
})();
