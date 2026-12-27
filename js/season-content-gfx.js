// TOMBSTONE: AMERICANA - 0.72 seasons in the page: how the season-only content looks (role 3, art director).
// - Season plant nodes: a gather node whose type names a Blender mesh in window.SEASON_MODELS (D.NODE_TYPES[ty].model,
//   set by shared/seasons.js D.addSeasonPlant) is drawn as that mesh instead of js/prof-ui.js's plain bush. One geometry
//   and one material per mesh, shared by every node of it. The material is a touch brighter than the wild vegetation
//   (a colour lift and a little of its own colour as glow) so a rider picks it out as something to gather. The small
//   flowers are shown at least about knee-to-thigh high (never more than 1.35x), like the rest of the heroic-scale world.
//   Each plant turns its front (where its flowers, berries and cones are) toward the rider once, when it comes into view;
//   it never turns while seen. Out of season the server marks the node off and js/content-ui.js hides it like any node.
// - Night creatures: a will-o'-wisp creature whose D.MOBS entry has `night` set (the Lightning Bug Swarm) fades with
//   G.night: unseen by day, coming up at dusk, full at night.
// Cost: nothing per frame for the plants but a check of the few season nodes four times a second; for the night wisps
//   two multiplies in their own animate step. No lights, no new textures, no allocation per frame.
(function () {
'use strict';
const D = WWD, U = UI, G = GFX, T = THREE;
if (!G || !T || !D) return;

// ---------------- the meshes (decoded like js/holidays-ui.js geo()) ----------------
const raw = (s) => { const bs = atob(s), u = new Uint8Array(bs.length); for (let i = 0; i < bs.length; i++) u[i] = bs.charCodeAt(i); return u.buffer; };
const geoCache = new Map();
function geo(name) {
  const M = window.SEASON_MODELS && SEASON_MODELS[name];
  const c = geoCache.get(name); if (c && c.M === M) return c.g;
  if (!M) return null;   // not cached: the model file may arrive later
  const q = new Uint16Array(raw(M.pos)), p = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) { const k = i % 3; p[i] = M.mn[k] + q[i] / 65535 * (M.mx[k] - M.mn[k]); }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  g.setAttribute('color', new T.BufferAttribute(new Uint8Array(raw(M.col)), 3, true));
  g.setIndex(new T.BufferAttribute(new Uint16Array(raw(M.idx)), 1));
  g.computeBoundingSphere(); g.computeBoundingBox();
  g.userData.tris = M.tris; geoCache.set(name, { M, g }); return g;
}
// how much brighter than its vertex colours each plant is drawn (the snowy wintergreen and the butter-yellow pawpaw
// and marigold already sit near the top of the range, so they get less)
const LIFT = { season_wintergreen: 1.05, season_pawpaw: 1.06, season_desertmarigold: 1.07 }, LIFT_DEF = 1.12;
const GLOW = 0.07;   // a little of the plant's own colour added as emission: it still reads in shade and at dusk
const MIN_H = 0.8, MAX_UP = 1.35;
const matCache = new Map();
function matFor(name) {
  let m = matCache.get(name); if (m) return m;
  const k = LIFT[name] || LIFT_DEF;
  m = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, color: new T.Color(k, k, k) });
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * ' + GLOW.toFixed(3) + ';');
  };
  m.customProgramCacheKey = () => 'seasonNode072';
  m.name = 'season-node:' + name;
  matCache.set(name, m); return m;
}
G.seasonNodeGeo = geo; G.seasonNodeMat = matFor;

// ---------------- season plant nodes ----------------
const live = new Set();   // node models in the scene (a handful per map)
function nodeModel(name) {
  const g = geo(name); if (!g) return null;
  const root = new T.Group(), mesh = new T.Mesh(g, matFor(name));
  const h = g.boundingBox.max.y, s = h > 0 && h < MIN_H ? Math.min(MAX_UP, MIN_H / h) : 1;
  mesh.scale.setScalar(s); mesh.name = name;
  root.add(mesh);
  root.userData.obj = true; root.userData.spin = 0; root.userData.h = h * s + 0.25;
  root.userData.seasonNode = name; root.userData.body = mesh; root.userData.sAimed = false;
  live.add(root);
  return root;
}
// turn the plant's front (+Z, the Blender model's -Y) toward the rider; the group's own yaw is the node's (main.js sets it)
function aim(m) {
  const me = window.C && C.self; if (!me) return false;
  const p = m.position, dx = me.x - p.x, dz = me.z - p.z;
  if (p.x === 0 && p.z === 0 && p.y === 0) return false;   // not placed yet
  if (dx * dx + dz * dz < 0.01) return false;
  m.userData.body.rotation.y = Math.atan2(dx, dz) - (m.rotation.y || 0);
  m.userData.sAimed = true; return true;
}
let acc = 0;
G.seasonNodesTick = function () {   // also the test's handle
  for (const m of live) {
    if (!m.parent) { live.delete(m); continue; }
    if (!m.visible) { m.userData.sAimed = false; continue; }   // off, out of season or far: aim again when it shows
    if (!m.userData.sAimed) aim(m);
  }
};
G.seasonNodeCount = () => live.size;

// ---------------- night wisps ----------------
const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
G.seasonNightK = () => sstep(0.3, 0.75, +G.night || 0);   // 0 by day, rising through dusk, 1 at night

// ---------------- hooks ----------------
const baseModel = G.makeModel;
G.makeModel = function (info) {
  if (info && info.k === 'o' && D.NODE_TYPES) {
    const N = D.NODE_TYPES[info.ty];
    if (N && N.model && window.SEASON_MODELS && SEASON_MODELS[N.model]) { const m = nodeModel(N.model); if (m) return m; }
  }
  const m = baseModel(info);
  if (m && info && info.k === 'm' && m.userData && (m.userData.wisp || m.userData.small)) {
    const d = D.MOBS && D.MOBS[info.ty];
    if (d && d.night && d.model === 'wisp') m.userData.nightWisp = true;
  }
  return m;
};
const baseAnimate = G.animate;
G.animate = function (m, st, dt) {
  baseAnimate(m, st, dt);
  if (!m.userData.nightWisp) return;
  const w = m.userData.wisp, k = G.seasonNightK();
  // 0.73: a wisp is one sprite, or (the lightning bugs) one small mesh; both are resized afresh by animate each frame
  if (w) w.one.scale.multiplyScalar(k); else m.userData.body.scale.multiplyScalar(k);
  if (k < 0.01) m.visible = false;
};
if (U && typeof U.frame === 'function') {
  const prev = U.frame;
  U.frame = function (dt) {
    prev.call(this, dt);
    if (!live.size) return;
    acc += dt || 0; if (acc < 0.25) return; acc = 0;
    G.seasonNodesTick();
  };
}
})();
