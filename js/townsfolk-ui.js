// SUNDOWN REACH - townsfolk on the page (0.25): poses for the people indoors (sitting, playing piano, stocking shelves,
// grooming horses, leaning on the bar), a slower walk for the people on their rounds, the street lamps the lamplighter
// lights, Lupe Arrieta's basket shop, and the shared clock. Indoor people are only drawn while their room is drawn, and
// street folk past 80 m are not drawn at all, so they cost next to nothing.
'use strict';
(() => {
const T = THREE, D = WWD, W = WWW, U = UI, G = GFX;
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const npcOf = new Map(); for (const n of W.NPCS) npcOf.set(n.id, n);
const roomOf = (hall) => (G.rooms || []).find(r => r.B.id === hall);

// ---------------- shared clock ----------------
G.syncDay = function (d) {
  if (typeof d !== 'number' || !isFinite(d)) return;
  let diff = d - G.dayT; diff -= Math.round(diff);   // shortest way round the clock
  if (Math.abs(diff) > 0.015) G.dayT = ((d % 1) + 1) % 1;
};

// ---------------- who is drawn, and in what pose ----------------
const prevSt = G.stHook;
G.stHook = function (e) {
  if (prevSt) prevSt(e);
  if (!e.info || e.info.k !== 'n' || !e.model) return;
  const n = npcOf.get(e.info.ty); if (!n) return;
  const me = C.self;
  if (n.hall) { const r = roomOf(n.hall); if (r && !r.group.visible) { e.model.visible = false; return; } }
  else if (n.amb && me && Math.hypot(e.x - me.x, e.z - me.z) > 80) { e.model.visible = false; return; }
  e.st.pose = e.st.moving ? null : n.pose || null;
  e.st.walk = !!n.walker;
  if (n.prop === 'pole') {   // the lamplighter raises his pole at a lamp during his round
    const near = W.STREETLAMPS.some(l => Math.abs(l.x - e.x) < 1.6 && Math.abs(l.z - e.z) < 1.8);
    e.st.pose = !e.st.moving && near && D.isDusk(G.dayT) ? 'light' : e.st.pose;
  }
};
const prevAnim = G.animate;
G.animate = function (m, st, dt) {
  if (st.walk && st.moving) st.ph = (st.ph || 0) - dt * 4;   // a stroll, not a run
  prevAnim(m, st, dt);
  const body = m.userData.body, L = body && body.userData.rig; if (!L || !L.legL) return;
  if (st.walk && st.moving) { L.legL.rotation.x *= 0.6; L.legR.rotation.x *= 0.6; L.armL.rotation.x *= 0.5; L.armR.rotation.x *= 0.5; body.position.y *= 0.5; if (m.userData.prop === 'basket') L.armL.rotation.x = -0.5; }
  const P = st.pose; if (!P) return;
  st.tt = (st.tt || 0) + dt; const t = st.tt + (st.ph0 || (st.ph0 = Math.random() * 10));
  if (P === 'sit' || P === 'play') {
    body.position.y = -0.48; L.legL.rotation.x = -1.5; L.legR.rotation.x = -1.42; L.torso.rotation.x = 0.04;
    if (P === 'play') { L.armL.rotation.x = -1.2 + Math.sin(t * 7) * 0.08; L.armR.rotation.x = -1.2 + Math.sin(t * 7 + 2) * 0.08; L.armL.rotation.z = 0.1; L.armR.rotation.z = -0.1; if (L.head) L.head.rotation.z = Math.sin(t * 1.6) * 0.08; }
    else { L.armL.rotation.x = -0.55; L.armR.rotation.x = -0.55 - Math.max(0, Math.sin(t * 0.7)) * 0.5; if (L.head) L.head.rotation.y = Math.sin(t * 0.3) * 0.3; }
  } else if (P === 'stock') { L.armR.rotation.x = -2.2 + Math.sin(t * 1.3) * 0.25; L.armL.rotation.x = -0.6; if (L.head) L.head.rotation.x = -0.2; }
  else if (P === 'groom') { L.armR.rotation.x = -1.3 + Math.sin(t * 3) * 0.35; L.armR.rotation.z = -0.2; L.torso.rotation.x = 0.15; }
  else if (P === 'lean') { L.torso.rotation.x = 0.18; L.armL.rotation.x = -1.1; L.armR.rotation.x = -1.0 - Math.max(0, Math.sin(t * 0.5)) * 0.6; L.legR.rotation.x = 0.25; }
  else if (P === 'light') { L.armR.rotation.x = -2.6 + Math.sin(t * 2) * 0.1; L.armL.rotation.x = -0.3; if (L.head) L.head.rotation.x = -0.35; }
};

// ---------------- street lamps ----------------
const lamps = [];
function buildLamps() {
  if (!G.zone || lamps.length) return;
  const post = new T.MeshLambertMaterial({ color: 0x2a2622 }), geoPost = new T.CylinderGeometry(0.07, 0.1, 3.4, 6), geoArm = new T.BoxGeometry(0.06, 0.06, 0.5), geoBox = new T.BoxGeometry(0.34, 0.44, 0.34);
  const haloTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,210,140,1)'); g.addColorStop(1, 'rgba(255,170,80,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new T.CanvasTexture(c); return t; })();
  W.STREETLAMPS.forEach((l, i) => {
    if (l.map !== 'zone') return;
    const y = W.heightAt('zone', l.x, l.z), g = new T.Group(); g.position.set(l.x, y, l.z);
    const p = new T.Mesh(geoPost, post); p.position.y = 1.7; p.castShadow = true; g.add(p);
    const head = new T.Mesh(geoBox, new T.MeshLambertMaterial({ color: 0x3a3428, emissive: 0xffb060, emissiveIntensity: 0.05 })); head.position.y = 3.55; g.add(head);
    const cap = new T.Mesh(new T.ConeGeometry(0.28, 0.24, 4), post); cap.position.y = 3.9; cap.rotation.y = Math.PI / 4; g.add(cap);
    const halo = new T.Sprite(new T.SpriteMaterial({ map: haloTex, color: 0xffc070, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 })); halo.scale.set(2.6, 2.6, 1); halo.position.y = 3.55; g.add(halo);
    void geoArm;
    G.zone.add(g); lamps.push({ i, head, halo, lit: 0 });
  });
}
G.lampsFrame = function (dt, mask) {
  if (!lamps.length) buildLamps();
  for (const L of lamps) {
    const on = (mask >> L.i) & 1; L.lit += ((on ? 1 : 0) - L.lit) * Math.min(1, dt * 3);
    L.head.material.emissiveIntensity = 0.05 + L.lit * 1.8; L.halo.material.opacity = L.lit * 0.75; L.halo.visible = L.lit > 0.02;
  }
};

// ---------------- Lupe's basket ----------------
const prevDlg = U.dlgExtra;
U.dlgExtra = function (ty, n, body, npc) {
  if (prevDlg) prevDlg(ty, n, body, npc);
  if (!n || !Array.isArray(n.shop) || !npc) return;
  body.append(el('p', 'small', 'From the basket:'));
  for (const id of n.shop) {
    const F = D.FOODS[id]; if (!F) continue;
    const it = { k: 'con', id, n: F.n, c: 1 };
    const row = el('div', 'eqrow shop', `<span><span class="cell xs">${U.itemIcon(it)}</span>${esc(F.n)}</span><b>${D.money(F.price)}</b>`);
    if (U.itemTip) { row.onmouseenter = (e) => U.tip(U.itemTip(it), e); row.onmouseleave = () => U.tip(null); }
    for (const k of [1, 5]) { const b = el('button', 'btn' + (k > 1 ? ' ghost' : ''), k > 1 ? 'x' + k : 'Buy'); b.onclick = (e) => { e.stopPropagation(); C.send({ c: 'shopBuy', id: npc.id, it: id, n: k }); }; row.append(b); }
    body.append(row);
  }
};
})();
