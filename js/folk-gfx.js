// SUNDOWN REACH - 0.55: will-o'-wisps. The fifolet and feu follet of Acadiana, the German settlers' Irrlicht on the
// Illinois prairie, the Okefenokee's will-o'-the-wisp and the Sea Islands' jack-muh-lantern: a floating light that
// wanders, flickers and draws you off the path. Each is two sprites (a hot core and a soft halo) sharing one glow
// texture made once in a canvas, so a wisp costs two draw calls and no light, and the halo fades out with distance.
// Dying, a wisp gutters, shrinks and goes out.
'use strict';
(() => {
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G) return;
const T = THREE, D = WWD;
let tex = null;
function glowTex() {
  if (tex) return tex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext && c.getContext('2d');
  if (x && x.createRadialGradient) {
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.85)'); g.addColorStop(0.6, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  }
  tex = new T.CanvasTexture(c); return tex;
}
const mats = new Map();
function mat(col, k) {
  const key = col + ':' + k; let m = mats.get(key); if (m) return m;
  m = new T.SpriteMaterial({ map: glowTex(), color: new T.Color(col), transparent: true, opacity: k ? 0.35 : 0.95, blending: T.AdditiveBlending, depthWrite: false, fog: true });
  mats.set(key, m); return m;
}
function wisp(d) {
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const core = new T.Sprite(mat(d.col != null ? d.col : 0x60ffd0, 0)); core.scale.setScalar(0.7); body.add(core);
  const halo = new T.Sprite(mat(d.col != null ? d.col : 0x60ffd0, 1)); halo.scale.setScalar(2.6); body.add(halo);
  const white = new T.Sprite(mat(0xffffff, 0)); white.scale.setScalar(0.28); body.add(white);
  body.position.y = 1.6;
  root.userData.body = body; body.userData.rig = {};
  root.userData.wisp = { core, halo, white, t: Math.random() * 10, fade: 1 };
  root.userData.h = 2.4;
  return root;
}
G.makeWisp = wisp;
const baseModel = G.makeModel;
G.makeModel = function (info) {
  if (info && (info.k === 'm' || info.k === undefined)) { const d = D.MOBS[info.ty]; if (d && d.model === 'wisp') { const m = wisp(d); const s = info.sc || 1; m.scale.setScalar(s * (d.elite && !d.boss ? (G.ELITE_SCALE || 1.1) : 1)); m.userData.h *= s; return m; } }
  return baseModel(info);
};
const baseAnimate = G.animate;
G.animate = function (m, st, dt) {
  const w = m.userData.wisp;
  if (!w) return baseAnimate(m, st, dt);
  w.t += dt; const body = m.userData.body;
  w.fade += ((st.dead ? 0 : 1) - w.fade) * Math.min(1, dt * (st.dead ? 1.5 : 4));
  const fl = 0.85 + 0.15 * Math.sin(w.t * 17) * Math.sin(w.t * 5.3);
  const k = w.fade * fl * (st.atk > 0.5 ? 1.35 : 1);
  w.core.scale.setScalar(0.7 * k); w.white.scale.setScalar(0.28 * k); w.halo.scale.setScalar(2.6 * (0.8 + 0.2 * Math.sin(w.t * 2.1)) * w.fade);
  w.halo.visible = !(G.cam && m.position.distanceToSquared(G.cam.position) > 70 * 70);
  body.position.set(Math.sin(w.t * 0.7) * 0.4, 1.6 + Math.sin(w.t * 1.3) * 0.35 - (1 - w.fade) * 1.2, Math.cos(w.t * 0.9) * 0.4);
  st.atk = Math.max(0, (st.atk || 0) - dt * 3.5);
};
})();
