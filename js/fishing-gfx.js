// SUNDOWN REACH - 0.58 fishing, drawn: the cane pole in your hands, the line, the cork bobber riding the water (all
// modelled in Blender, js/fishing-model.js), the dip and splash when a fish strikes, and the schools of fish: rings
// spreading on the surface, a sparkle, and now and then a fish leaping clear. One small material set shared by all;
// rings are a few flat discs and the bobber sits on the real water surface of whatever map you are on.
(function () {
'use strict';
const T = THREE, D = WWD, W = WWW, G = GFX, U = UI;
// ---- the packed props ----
const raw = (s) => { const bs = atob(s), u = new Uint8Array(bs.length); for (let i = 0; i < bs.length; i++) u[i] = bs.charCodeAt(i); return u.buffer; };
const geo = {}; let propMat = null;
function prop(name) {
  if (!(name in geo)) {
    const M = window.FISH_MODEL && FISH_MODEL[name]; if (!M) { geo[name] = null; return null; }
    const q = new Uint16Array(raw(M.pos)), p = new Float32Array(q.length);
    for (let i = 0; i < q.length; i++) { const c = i % 3; p[i] = M.mn[c] + q[i] / 65535 * (M.mx[c] - M.mn[c]); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3));
    g.setAttribute('color', new T.BufferAttribute(new Uint8Array(raw(M.col)), 3, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(raw(M.idx)), 1)); g.computeBoundingSphere();
    geo[name] = g;
  }
  if (!geo[name]) return null;
  if (!propMat) propMat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  return new T.Mesh(geo[name], propMat);
}
G.fishProp = prop;
// ---- where the water is: the map's own water meshes, found once per map and cached ----
const waterCache = {}; const ray = new T.Raycaster(); const down = new T.Vector3(0, -1, 0);
function waterMeshes(map) {
  if (waterCache[map]) return waterCache[map];
  const root = (G.regionGroups && G.regionGroups[map]) || null, out = [];
  if (root) root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.material && o.material.transparent && o.material.opacity >= 0.55 && o.material.blending === T.NormalBlending && o.geometry && o.geometry.attributes.position.count < 4000) out.push(o); });
  return (waterCache[map] = out);
}
function waterY(map, x, z) {
  const base = D.WATER_Y && D.WATER_Y[map] != null ? D.WATER_Y[map] : W.heightAt(map, x, z);
  const list = waterMeshes(map); if (!list.length) return base;
  ray.set(new T.Vector3(x, 60, z), down); ray.far = 120;
  const ground = W.heightAt(map, x, z);
  for (const hit of ray.intersectObjects(list, false)) if (hit.point.y > ground && hit.point.y > base - 1.5 && hit.point.y < base + 3) return hit.point.y;   // the water, not a window
  return Math.max(base, ground + 0.05);
}
// ---- shared rings, splash and line materials ----
let ringGeo = null, ringMat = null, splashMat = null, lineMat = null, sparkMat = null;
function mats() {
  if (ringGeo) return;
  ringGeo = new T.RingGeometry(0.78, 1, 24); ringGeo.rotateX(-Math.PI / 2);
  ringMat = new T.MeshBasicMaterial({ color: 0xdfeff4, transparent: true, opacity: 0.5, depthWrite: false, fog: true });
  splashMat = new T.PointsMaterial({ color: 0xe8f4f8, size: 0.14, transparent: true, opacity: 0.9, depthWrite: false });
  lineMat = new T.LineBasicMaterial({ color: 0xe8e4d8, transparent: true, opacity: 0.75 });
  sparkMat = new T.SpriteMaterial({ color: 0xfff6d0, transparent: true, opacity: 0.0, depthWrite: false, blending: T.AdditiveBlending });
}
// ---- splashes: a little burst of droplets, pooled ----
const splashes = [];
function splash(x, y, z, big) {
  if (!G.scene) return; mats();
  const n = big ? 26 : 12, g = new T.BufferGeometry(), pos = new Float32Array(n * 3), vel = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = (big ? 1.6 : 0.9) * (0.4 + Math.random()); pos.set([x, y, z], i * 3); vel.set([Math.cos(a) * s, (big ? 3.2 : 2) * (0.5 + Math.random()), Math.sin(a) * s], i * 3); }
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  const p = new T.Points(g, splashMat.clone()); p.frustumCulled = false; G.scene.add(p);
  splashes.push({ p, vel, t: 0, y0: y });
  ringAt(x, y, z, big ? 2.2 : 1.2, 0.9);
}
const rings = [];
function ringAt(x, y, z, size, life) {
  if (!G.scene) return; mats();
  const m = new T.Mesh(ringGeo, ringMat.clone()); m.position.set(x, y + 0.03, z); m.scale.setScalar(0.2); m.renderOrder = 3; G.scene.add(m);
  rings.push({ m, t: 0, life: life || 1.4, size });
}
// ---- your rod, line and bobber, one set per fishing rider ----
const lines = new Map();   // entity id -> { rod, bob, line, x, z, y, state, t }
function rodFor(e) {
  const r = prop('prop_rod'); if (!r) return null;
  r.rotation.x = 1.0; r.position.set(0.32, 1.05, 0.15); r.castShadow = true; return r;
}
function startLine(ev) {
  const e = C.ents.get(ev.s); stopLine(ev.s, true);
  const map = C.me ? C.me.map : ev.map; if (ev.map && map !== ev.map) return;
  mats();
  const y = waterY(ev.map, ev.x, ev.z);
  const bob = prop('prop_bobber'); if (bob) { bob.position.set(ev.x, y, ev.z); bob.scale.setScalar(1.6); G.scene.add(bob); }
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3));
  const line = new T.Line(lg, lineMat); line.frustumCulled = false; G.scene.add(line);
  let rod = null; if (e && e.model) { rod = rodFor(e); if (rod) e.model.add(rod); }
  lines.set(ev.s, { rod, bob, line, x: ev.x, z: ev.z, y, state: 'fly', t: 0, owner: e });
  if (window.SFX) SFX.play('whip', ev.s === C.you && C.self ? C.self : { x: ev.x, y, z: ev.z });
}
function stopLine(id, quiet) {
  const L = lines.get(id); if (!L) return;
  if (L.bob) G.scene.remove(L.bob); if (L.line) { G.scene.remove(L.line); L.line.geometry.dispose(); }
  if (L.rod && L.rod.parent) L.rod.parent.remove(L.rod);
  lines.delete(id);
}
const tip = new T.Vector3();
function lineFrame(dt) {
  for (const [id, L] of lines) {
    L.t += dt;
    const e = C.ents.get(id);
    if (!e || !e.model) { stopLine(id); continue; }
    if (L.rod && L.rod.parent !== e.model) e.model.add(L.rod);
    // the bobber: a short arc on the cast, then it rides the water; it dips and jerks when a fish strikes
    let by = L.y, bx = L.x, bz = L.z;
    if (L.state === 'fly') {
      const k = Math.min(1, L.t / 0.45), sp = e.model.position;
      bx = sp.x + (L.x - sp.x) * k; bz = sp.z + (L.z - sp.z) * k; by = (sp.y + 2.6) * (1 - k) + L.y * k + Math.sin(k * Math.PI) * 2.2;
      if (k >= 1) { L.state = 'wait'; L.t = 0; splash(L.x, L.y, L.z, false); if (window.SFX) SFX.play('plop', { x: L.x, y: L.y, z: L.z }); }
    } else if (L.state === 'wait') { by = L.y + Math.sin(L.t * 2.4) * 0.025; if (Math.random() < dt * 0.25) ringAt(L.x, L.y, L.z, 0.7, 1.2); }
    else if (L.state === 'bite') { by = L.y - 0.14 + Math.sin(L.t * 38) * 0.05; bx += Math.sin(L.t * 23) * 0.06; }
    if (L.bob) { L.bob.position.set(bx, by, bz); L.bob.rotation.z = L.state === 'bite' ? Math.sin(L.t * 31) * 0.3 : Math.sin(L.t * 1.7) * 0.08; }
    if (L.rod) {
      L.rod.rotation.x = L.state === 'bite' ? 0.75 + Math.sin(L.t * 30) * 0.06 : 1.0 + Math.sin(L.t * 1.3) * 0.02;
      L.rod.updateWorldMatrix(true, false); tip.set(0, 3.2, 0).applyMatrix4(L.rod.matrixWorld);
    } else { const sp = e.model.position; tip.set(sp.x, sp.y + 2.4, sp.z); }
    const a = L.line.geometry.attributes.position; a.setXYZ(0, tip.x, tip.y, tip.z); a.setXYZ(1, bx, by + 0.35, bz); a.needsUpdate = true;
  }
}
// ---- schools of fish: rings, a glint, and a fish that leaps now and then ----
const pools = new Set();
function poolModel(info) {
  mats();
  const g = new T.Group(); g.userData.pool = { t: Math.random() * 10, next: 1 + Math.random() * 3, jump: null, rings: [] };
  for (let i = 0; i < 3; i++) { const m = new T.Mesh(ringGeo, ringMat.clone()); m.renderOrder = 3; m.userData.ph = i / 3; g.add(m); g.userData.pool.rings.push(m); }
  const sp = new T.Sprite(sparkMat.clone()); sp.scale.setScalar(0.9); g.add(sp); g.userData.pool.spark = sp;
  g.userData.obj = true; g.userData.h = 0.6; g.userData.noShadow = true;
  pools.add(g); return g;
}
function poolFrame(dt) {
  const cam = G.cam && G.cam.position;
  for (const g of pools) {
    if (!g.parent) { pools.delete(g); continue; }
    const P = g.userData.pool; P.t += dt;
    if (!P.y && C.me) { P.y = waterY(C.me.map, g.position.x, g.position.z) - g.position.y; }
    const y = P.y || 0;
    if (cam && cam.distanceToSquared(g.position) > 140 * 140) { g.visible = false; continue; } g.visible = true;
    for (const m of P.rings) { const k = (P.t * 0.45 + m.userData.ph) % 1; m.position.set(Math.sin(m.userData.ph * 9) * 1.2, y + 0.04, Math.cos(m.userData.ph * 9) * 1.2); m.scale.setScalar(0.3 + k * 2.4); m.material.opacity = 0.5 * (1 - k); }
    P.spark.position.set(Math.sin(P.t * 0.7) * 1.5, y + 0.2, Math.cos(P.t * 0.9) * 1.5); P.spark.material.opacity = Math.max(0, Math.sin(P.t * 3.1)) * 0.5;
    P.next -= dt;
    if (P.next <= 0 && !P.jump) {   // a fish leaps
      const f = prop('fish_leap'); P.next = 4 + Math.random() * 7;
      if (f) { const a = Math.random() * 6.28; f.scale.setScalar(0.9 + Math.random() * 0.8); f.rotation.y = a; g.add(f); P.jump = { f, t: 0, a, ox: Math.sin(a + 1) * 1.4, oz: Math.cos(a + 1) * 1.4 }; }
    }
    if (P.jump) {
      const J = P.jump; J.t += dt; const k = J.t / 0.9;
      J.f.position.set(J.ox + Math.cos(J.a) * (k - 0.5) * 2.2, y + Math.sin(Math.min(1, k) * Math.PI) * 1.3 - 0.1, J.oz - Math.sin(J.a) * (k - 0.5) * 2.2);
      J.f.rotation.z = (0.5 - k) * 2.2;
      if (k >= 1) { g.remove(J.f); P.jump = null; splash(g.position.x + J.ox, g.position.y + y, g.position.z + J.oz, false); }
    }
  }
}
const baseModel = G.makeModel;
G.makeModel = function (info) {
  if (info.k === 'o' && info.ty === 'fishpool') return poolModel(info);
  return baseModel(info);
};
// ---- events ----
window.EXTRA_EVENTS = window.EXTRA_EVENTS || {};
EXTRA_EVENTS.fish = function (ev) {
  if (C.me && ev.map && ev.map !== C.me.map) return;
  const L = lines.get(ev.s);
  switch (ev.k) {
    case 'cast': startLine(ev); if (ev.s === C.you) U.fishState && U.fishState('wait'); break;
    case 'bite': if (L) { L.state = 'bite'; L.t = 0; splash(L.x, L.y, L.z, true); }
      if (window.SFX) SFX.play('splash', { x: ev.x, y: L ? L.y : 0, z: ev.z });
      if (ev.s === C.you && U.fishState) U.fishState('bite');
      break;
    case 'catch': if (L) splash(L.x, L.y, L.z, !!ev.legend || ev.lb > 20); if (window.SFX) SFX.play('reel', { x: ev.x, y: L ? L.y : 0, z: ev.z }); stopLine(ev.s);
      if (ev.s === C.you) { if (U.fishState) U.fishState(''); if (ev.legend) U.banner && U.banner('A fish of legend: ' + ev.n + '!'); }
      break;
    default: stopLine(ev.s); if (ev.s === C.you && U.fishState) U.fishState('');
  }
};
// ---- per frame ----
const prevFrame = U.frame;
U.frame = function (dt) { prevFrame(dt); fishFrame(dt); };
function fishFrame(dt) {
  if (!G.scene) return;
  lineFrame(dt); poolFrame(dt);
  for (let i = splashes.length - 1; i >= 0; i--) {
    const S = splashes[i]; S.t += dt; const a = S.p.geometry.attributes.position, v = S.vel;
    for (let k = 0; k < a.count; k++) { v[k * 3 + 1] -= 9 * dt; a.setXYZ(k, a.getX(k) + v[k * 3] * dt, Math.max(S.y0, a.getY(k) + v[k * 3 + 1] * dt), a.getZ(k) + v[k * 3 + 2] * dt); }
    a.needsUpdate = true; S.p.material.opacity = Math.max(0, 0.9 - S.t * 1.2);
    if (S.t > 0.8) { G.scene.remove(S.p); S.p.geometry.dispose(); S.p.material.dispose(); splashes.splice(i, 1); }
  }
  for (let i = rings.length - 1; i >= 0; i--) {
    const R = rings[i]; R.t += dt; const k = R.t / R.life;
    R.m.scale.setScalar(0.2 + k * R.size); R.m.material.opacity = 0.55 * (1 - k);
    if (k >= 1) { G.scene.remove(R.m); R.m.material.dispose(); rings.splice(i, 1); }
  }
};
G.fishWaterY = waterY; G.fishFrame = fishFrame;
G._fishDebug = { lines, pools, splashes, rings };
})();
