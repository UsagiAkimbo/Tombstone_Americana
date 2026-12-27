// SUNDOWN REACH - 0.34: drawing the East. The Hudson Valley (Albany with its scaffolded Capitol and the Erie Canal,
// Dutch stone houses at Catskill Landing, the Mountain House on its cliff, Sleepy Hollow's church and burying ground)
// and New York City (brownstones, tenements, cast-iron fronts, City Hall, Trinity's spire, Grand Central, the Ninth
// Avenue El, Castle Garden and the towers of the Brooklyn Bridge). Same budget as Phoenix: one merged mesh for the
// buildings, one for the glowing windows, instanced trees and lamps, at most four lights per map, built on first visit.
'use strict';
(() => {
const D = WWD, W = WWW;
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.rx) return;
const T = THREE, { placer, instancer, framer, windows, pick, vcol } = G.rx;
const sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const TX = G.TEXSETS; if (TX) { TX.hudson = ['grass', 'granite', 'leaf', 'mud', 'cobble']; TX.nyc = ['grass', 'granite', 'leaf', 'mud', 'cobble']; }

// ---------------- shapes ----------------
// a gable prism: ridge along local x, rise along y, eaves along z; base at y = 0
const GABLE = (() => {
  const p = [-0.5, 0, -0.5, 0.5, 0, -0.5, 0.5, 1, 0, -0.5, 0, -0.5, 0.5, 1, 0, -0.5, 1, 0,     // back slope
    -0.5, 0, 0.5, -0.5, 1, 0, 0.5, 1, 0, -0.5, 0, 0.5, 0.5, 1, 0, 0.5, 0, 0.5,                   // front slope
    -0.5, 0, -0.5, -0.5, 1, 0, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 1, 0];              // gable ends
  // 0.73: these triangles were wound inside out (the slopes showed black, the near side culled away): turn each one over
  for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
})();
// a gambrel (Dutch barn) roof: two pitches each side
const GAMBREL = (() => {
  const s = [[-0.5, 0], [-0.38, 0.55], [0, 1], [0.38, 0.55], [0.5, 0]], p = [];
  for (let i = 0; i < 4; i++) { const a = s[i], b = s[i + 1]; p.push(-0.5, a[1], a[0], 0.5, b[1], b[0], 0.5, a[1], a[0], -0.5, a[1], a[0], -0.5, b[1], b[0], 0.5, b[1], b[0]); }
  for (const x of [-0.5, 0.5]) for (let i = 1; i < 4; i++) { const a = s[i], b = s[i + 1]; if (x < 0) p.push(x, 0, -0.5, x, b[1], b[0], x, a[1], a[0]); else p.push(x, 0, -0.5, x, a[1], a[0], x, b[1], b[0]); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return g;
})();
const CONE8 = new T.ConeGeometry(1, 1, 8), CONE4 = new T.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4), HEMI = new T.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
// roof helpers in a building's frame: along the front (ridge parallel to the street) or across it (gable end on the street)
// wFront: width along the street, wDepth: depth back from it. A roof along the front has its ridge parallel to the street;
// across, the ridge runs back from the street and the gable end faces it (Dutch houses, churches, porch pediments).
function roofAt(F, geo, u, yy, v, wFront, rise, wDepth, col, across) {
  const [X, Z] = F.P(u, v), ns = F.L === F.w;   // ns: the front runs along world x
  const ridgeX = across ? !ns : ns;
  const sx = across ? wDepth : wFront, sz = across ? wFront : wDepth, ry = ridgeX ? 0 : Math.PI / 2;
  F.b.geo(geo, X, F.y + yy, Z, sx, rise, sz, col, ry);
  trimRoof(F.b, geo, X, F.y + yy, Z, sx, rise, sz, col, ry);
}
const stoop = (F, u, v, col) => { for (let i = 0; i < 4; i++) F.box(u, 0.25 + i * 0.3, v + 2.2 - i * 0.45, 2.2, 0.5 + i * 0.6 * 0, 0.6, col); };

// ---------------- 0.73: the prop kit (painted, chunky pulp props shared by every eastern and southern map) ----------------
const Q = new T.Quaternion(), EU = new T.Euler(), V3 = () => new T.Vector3(), BOX1 = new T.BoxGeometry(1, 1, 1);
const hash = (a, b, c) => { const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return s - Math.floor(s); };
// A Builder that paints as it goes, at no triangle cost: a cool dark foot and a sun-bleached top on every upright piece,
// shaded undersides, a little difference from piece to piece, and whatever colour the shape itself carries.
class Painted extends (G.Builder || Object) {   // (Object: pages that load the UI with a stand-in GFX)
  add(geo, m, col) {
    const i0 = this.pos.length / 3; super.add(geo, m, col);
    const P = this.pos, N = this.nor, C = this.col, n = P.length / 3, own = !geo.index && geo.attributes.color;
    let lo = 1e9, hi = -1e9; for (let i = i0; i < n; i++) { const y = P[i * 3 + 1]; if (y < lo) lo = y; if (y > hi) hi = y; }
    const H = hi - lo, k = sat((H - 0.3) / 1.6), j = hash(P[i0 * 3], lo, P[i0 * 3 + 2]) - 0.5;
    for (let i = i0; i < n; i++) {
      const t = H > 0.001 ? (P[i * 3 + 1] - lo) / H : 1, ny = N[i * 3 + 1], under = ny < -0.6 ? 0.68 : ny > 0.6 ? 1.06 : 1;
      const s = (1 + j * 0.16) * under;
      let r = (1.04 - k * 0.3 + t * k * 0.5) * s, g = (1.03 - k * 0.33 + t * k * 0.5) * s, b = (1.02 - k * 0.24 + t * k * 0.32) * s;
      if (own) { const a = own.array, q = (i - i0) * 3; r *= a[q]; g *= a[q + 1]; b *= a[q + 2]; }
      C[i * 3] *= r; C[i * 3 + 1] *= g; C[i * 3 + 2] *= b;
    }
    return this;
  }
}
// bake a per-face tint into a shape: fn(cx, cy, cz, face) returns [r, g, b] multipliers
function tinted(geo, fn) {
  const g = geo.index ? geo.toNonIndexed() : geo; if (!g.attributes.normal) g.computeVertexNormals();
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let f = 0; f < p.count; f += 3) { const t = fn((p.getX(f) + p.getX(f + 1) + p.getX(f + 2)) / 3, (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / 3, (p.getZ(f) + p.getZ(f + 1) + p.getZ(f + 2)) / 3, f / 3);
    for (let v = 0; v < 3; v++) c.set(t, (f + v) * 3); }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); return g;
}
function tris(list) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(list, 3)); g.computeVertexNormals(); return g; }
// a box turned about y first in its own frame (rz, then rx, then ry), so tilts follow the thing it belongs to
function tbox(b, x, y, z, w, h, d, col, ry, rx, rz) {
  Q.setFromEuler(EU.set(rx || 0, ry || 0, rz || 0, 'YXZ'));
  return b.add(BOX1, new T.Matrix4().compose(V3().set(x, y, z), Q, V3().set(w, h, d)), col);
}
// a square rod from point to point: ropes, rigging, braces, rails
function rod(b, x0, y0, z0, x1, y1, z1, th, col) {
  const d = V3().set(x1 - x0, y1 - y0, z1 - z0), L = d.length() || 1e-3; Q.setFromUnitVectors(V3().set(0, 0, 1), d.multiplyScalar(1 / L));
  return b.add(BOX1, new T.Matrix4().compose(V3().set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Q, V3().set(th, th, L)), col);
}
// local (u across, v ahead) of something turned ry -> world [x, z]
const loc = (x, z, ry) => { const c = Math.cos(ry), s = Math.sin(ry); return (u, v) => [x + u * c + v * s, z - u * s + v * c]; };

// a coopered barrel: bellied staves, alternating tone, a sunk head and two iron hoops
const BARREL = (() => tinted(new T.LatheGeometry([[0.01, -0.5], [0.8, -0.5], [1, -0.16], [1, 0.16], [0.8, 0.5], [0.01, 0.45]].map(p => new T.Vector2(p[0], p[1])), 8),
  (x, y, z) => { if (y > 0.42 && Math.hypot(x, z) < 0.7) return [0.78, 0.76, 0.74]; const k = Math.floor((Math.atan2(x, z) / (Math.PI * 2) + 1) * 8) % 2 ? 1.18 : 0.86; return [k, k, k]; }))();
const HOOP = new T.CylinderGeometry(1, 1, 1, 8, 1, true);
function barrel(b, x, y, z, rad, h, col) {   // y is the middle, like a cylinder
  b.geo(BARREL, x, y, z, rad, h, rad, col, hash(x, y, z) * 6);
  for (const s of [-0.27, 0.27]) b.geo(HOOP, x, y + s * h, z, rad * 1.02, h * 0.075, rad * 1.02, 0x34302e);
}
// a slatted crate: corner posts, rim bars and a brace on the two long faces (y is the middle)
function crate(b, x, y, z, w, h, d, col, ry) {
  ry = ry || 0; const P = loc(x, z, ry), dk = new T.Color(col).multiplyScalar(0.55).getHex(), t = Math.min(w, h, d) * 0.12;
  b.box(x, y, z, w * 0.92, h * 0.94, d * 0.92, col, ry);
  for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const [px, pz] = P(u * (w - t) / 2, v * (d - t) / 2); b.box(px, y, pz, t, h, t, dk, ry); }
  for (const v of [-1, 1]) { const [px, pz] = P(0, v * (d - t) / 2);
    for (const e of [-1, 1]) b.box(px, y + e * (h - t) / 2, pz, w - t * 2, t, t, dk, ry);
    tbox(b, px, y, pz, Math.hypot(w - t * 2, h - t * 2), t * 0.8, t * 0.6, dk, ry, 0, Math.atan2(h - t * 2, w - t * 2) * v); }
}
// a cotton bale: burlap bulging between iron bands, white tufts bursting out (y is the middle)
function bale(b, x, y, z, w, h, d, ry) {
  ry = ry || 0; const P = loc(x, z, ry), BURLAP = 0xd8ccae;
  b.box(x, y, z, w, h * 0.9, d * 0.94, BURLAP, ry); b.box(x, y, z, w * 0.9, h, d, BURLAP, ry);
  for (const u of [-0.28, 0.28]) { const [px, pz] = P(u * w, 0); b.box(px, y, pz, w * 0.07, h * 1.04, d * 1.04, 0x4a3c30, ry); }
  const [px, pz] = P(w * 0.02, 0); b.box(px, y + h * 0.5, pz, w * 0.34, h * 0.16, d * 0.5, 0xf6f2e8, ry + 0.3);
}
// a fence run: leaning split posts with sawn caps and two crooked rails (opt.worm for a zigzag third rail)
function fence(b, hf, x0, z0, x1, z1, col, opt) {
  const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), n = Math.ceil(L / 3), wood = col || 0x6a5440, post = new T.Color(wood).multiplyScalar(0.72).getHex();
  const at = (k) => { const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n; return [x, hf(x, z), z, hash(x, 3, z) - 0.5]; };
  let p = at(0);
  for (let k = 0; k <= n; k++) {
    tbox(b, p[0], p[1] + 0.6, p[2], 0.2, 1.3, 0.2, post, a + p[3], p[3] * 0.12, p[3] * 0.16);
    tbox(b, p[0], p[1] + 1.27, p[2], 0.26, 0.1, 0.26, 0xa08a68, a + p[3], p[3] * 0.12, p[3] * 0.16);
    if (k === n) break; const q = at(k + 1);
    rod(b, p[0], p[1] + 0.96 + p[3] * 0.14, p[2], q[0], q[1] + 0.96 - q[3] * 0.14, q[2], 0.14, wood);
    rod(b, p[0], p[1] + 0.5 - p[3] * 0.12, p[2], q[0], q[1] + 0.5 + q[3] * 0.12, q[2], 0.13, wood);
    if (opt && opt.worm) rod(b, p[0], p[1] + 0.2, p[2], q[0], q[1] + 0.78, q[2], 0.11, wood);
    p = q;
  }
}
// a telegraph pole: two crossarms, green glass insulators and knee braces; the arms lie along local z turned ry
function telegraph(b, x, y, z, ry, h) {
  h = h || 8; const P = loc(x, z, ry || 0);
  b.cyl(x, y + h / 2, z, 0.19, h, 0x4a3a2c, 5, 0.12);
  for (const [dy, w] of [[h - 0.45, 2.4], [h - 1.05, 1.8]]) { b.box(x, y + dy, z, 0.16, 0.16, w, 0x5a4634, ry || 0);
    for (const s of [-1, 1]) { const [px, pz] = P(0, s * (w / 2 - 0.14)); b.box(px, y + dy + 0.17, pz, 0.13, 0.2, 0.13, 0x5a9a88); } }
  for (const s of [-1, 1]) { const [px, pz] = P(0, s * 0.7); rod(b, px, y + h - 0.55, pz, x, y + h - 1.5, z, 0.07, 0x3a2e22); }
}
// a spoked wheel standing in the plane along local z (axle along local x), turned ry
function wheel(b, x, y, z, rad, ry, col) {
  Q.setFromEuler(EU.set(0, (ry || 0) + Math.PI / 2, 0));
  b.add(RIM, new T.Matrix4().compose(V3().set(x, y, z), Q, V3().set(rad, rad, rad)), col || 0x4a3626);
  for (let k = 0; k < 4; k++) tbox(b, x, y, z, 0.07, rad * 1.84, 0.07, 0x6a5238, ry || 0, k * Math.PI / 4);
  tbox(b, x, y, z, 0.3, rad * 0.28, rad * 0.28, 0x2a2624, ry || 0);
}
const RIM = new T.TorusGeometry(0.92, 0.1, 4, 12);
// a rounded headstone, foot at y = 0 (used merged and instanced)
const STONE = (() => {
  const s = new T.Shape(); s.moveTo(-0.3, 0); s.lineTo(0.3, 0); s.lineTo(0.3, 0.1); s.lineTo(0.27, 0.1); s.lineTo(0.27, 0.64); s.absarc(0, 0.64, 0.27, 0, Math.PI, false); s.lineTo(-0.27, 0.1); s.lineTo(-0.3, 0.1);
  const g = new T.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: false, curveSegments: 3 }); g.translate(0, 0, -0.08);
  return tinted(g, (x, y, z) => Math.abs(z) > 0.07 && y > 0.3 ? [1.05, 1.05, 1.02] : y < 0.15 ? [0.66, 0.68, 0.58] : [0.86, 0.86, 0.86]);
})();
// a painted hanging sign on an iron bracket, in a building's frame
function sign(F, u, yy, vv, col) {
  F.box(u, yy + 0.66, vv - 0.1, 0.09, 0.09, 1.5, 0x26242a); F.box(u, yy + 0.66, vv + 0.68, 0.16, 0.16, 0.12, 0xb08a3a);
  F.box(u, yy + 0.36, vv + 0.1, 0.04, 0.5, 0.04, 0x26242a); F.box(u, yy + 0.36, vv + 0.5, 0.04, 0.5, 0.04, 0x26242a);
  F.box(u, yy - 0.3, vv + 0.3, 0.12, 0.92, 1.34, 0x3a2416); F.box(u, yy - 0.3, vv + 0.3, 0.16, 0.72, 1.14, col || 0xc89a4a);
  F.box(u, yy - 0.3, vv + 0.3, 0.2, 0.32, 0.32, 0x7a2018, 0.78);
}
// ridge cap, rake boards and eaves on a gable or gambrel roof: ridge along local x, turned ry
function trimRoof(b, geo, X, y, Z, sx, rise, sz, col, ry) {
  if (geo !== GABLE && geo !== GAMBREL) return;
  const P = loc(X, Z, ry), dk = new T.Color(col).multiplyScalar(0.55).getHex(), pale = new T.Color(col).lerp(new T.Color(0xd8c8a0), 0.3).getHex();
  b.box(X, y + rise, Z, sx + 0.3, 0.2, 0.32, dk, ry);
  const prof = geo === GABLE ? [[-0.5, 0], [0, 1], [0.5, 0]] : [[-0.5, 0], [-0.38, 0.55], [0, 1], [0.38, 0.55], [0.5, 0]];
  for (const s of [-1, 1]) {
    for (let i = 1; i < prof.length; i++) { const [a, q] = [prof[i - 1], prof[i]], [x0, z0] = P(s * (sx / 2 + 0.08), a[0] * sz), [x1, z1] = P(s * (sx / 2 + 0.08), q[0] * sz); rod(b, x0, y + a[1] * rise + 0.04, z0, x1, y + q[1] * rise + 0.04, z1, 0.22, pale); }
    const [ex, ez] = P(0, s * sz / 2); b.box(ex, y + 0.02, ez, sx + 0.2, 0.18, 0.2, dk, ry);
    for (let i = 1; i < prof.length; i++) { const a = prof[i - 1], q = prof[i]; if (s * (a[0] + q[0]) <= 0) continue;   // a course of shingle butts on each side
      for (const t of [0.5]) { const [kx, kz] = P(0, (a[0] + (q[0] - a[0]) * t) * sz); b.box(kx, y + (a[1] + (q[1] - a[1]) * t) * rise, kz, sx - 0.1, 0.09, 0.14, dk, ry); } }
  }
}

// ---------------- palettes ----------------
const BRICK = [0x8a4434, 0x7a3a2c, 0x96503c, 0x6e362a, 0x834a3a, 0x9a5a48];
const BROWN = [0x5e4436, 0x6a4c3a, 0x56402f, 0x704f3c];   // brownstone
const CLAP = [0xe8e2d2, 0xd8d0bc, 0xc8b89a, 0x9a9a8a, 0xb0a890, 0xd0c0a0];
const SHUT = [0x2a4a3a, 0x3a2a22, 0x22303e, 0x6a2a22];
const SLATE = 0x3e4248, SHINGLE = 0x5a4a3e, GRANITE = 0xa8a49a, MARBLE = 0xe4e0d6, IRON = 0x2e3034, COPPERG = 0x6aa890, WOODD = 0x4e3624;
const WIN = 0xffcf80;

// one function draws every eastern building kind
function drawEast(B, b, glow, hf, r, lights, group) {
  const F = framer(b, glow, B, hf), { L, D: Dp, h, kind } = F, v = Dp / 2;
  F.w = B[7] === 'n' || B[7] === 's' || !B[7] ? L : -1;   // marks a north or south facing frame for roofAt
  const lamp = (u, yy, vv) => { if (lights.n < 4) { const [X, Z] = F.P(u, vv); const l = new T.PointLight(0xffb868, 24, 18, 2); l.position.set(X, F.y + yy, Z); group.add(l); G.townLights.push(l); lights.n++; } };
  const floors = (fh) => Math.max(1, Math.floor(h / fh));
  if (kind === 'brickrow' || kind === 'tenement' || kind === 'shopfront' || kind === 'store' || kind === 'hotel' || kind === 'office' || kind === 'hall') {
    const tall = kind === 'tenement', col = kind === 'shopfront' ? pick(r, BRICK.concat([0x7a6a5a, 0x5a6a6a])) : kind === 'hall' ? pick(r, BROWN) : kind === 'hotel' && h > 15 ? GRANITE : pick(r, BRICK);
    const fh = 3.3, n = floors(fh);
    F.box(0, h / 2, 0, L, h, Dp, col);
    F.box(0, h + 0.45, v + 0.2, L + 0.5, 0.9, 0.6, tall ? 0x5a4a3e : 0x3e2c24);             // cornice
    F.box(0, h + 0.12, 0, L - 0.2, 0.25, Dp - 0.2, 0x3a3634);                              // flat roof
    for (let fl = 1; fl < n; fl++) F.box(0, fl * fh, v + 0.06, L, 0.16, 0.14, 0xb0a490);   // sill courses
    windows(F, n - 1, fh + 1.7, fh, tall ? 2.3 : 2.9, WIN, 0xe8e0d0);
    // ground floor: shop windows or a door with a stoop
    if (kind === 'brickrow') { F.glow(L / 4, 1.6, v + 0.06, 1, 1.4, 0.06, WIN); F.box(-L / 4, 1.5, v + 0.07, 1.3, 2.6, 0.1, 0x2a1a10); stoop(F, -L / 4, v, 0x8a7a6a); }
    else { F.glow(-L / 4, 1.6, v + 0.06, L / 2 - 1.8, 1.9, 0.06, 0xffd898); F.glow(L / 4, 1.6, v + 0.06, L / 2 - 1.8, 1.9, 0.06, 0xffd898); F.box(0, 1.35, v + 0.07, 1.5, 2.7, 0.1, 0x22160e);
      if (kind !== 'hall') { const aw = pick(r, [0x7a2a22, 0x2a5a3a, 0x2a3a6a, 0x8a7a30, 0x5a2a4a]), na = Math.max(3, Math.round(L / 2.5));
        F.box(0, 3.0, v + 0.9, L - 0.4, 0.12, 1.8, aw, 0.25);
        for (let i = 0; i < na; i++) F.box(-L / 2 + 0.2 + (i + 0.5) * (L - 0.4) / na, 2.6 - (i % 2) * 0.05, v + 1.74, (L - 0.4) / na - 0.06, 0.32, 0.07, i % 2 ? aw : 0xe8dcc0);
        F.box(0, 3.75, v + 0.12, L * 0.66, 0.66, 0.14, 0x2a1a10); F.box(0, 3.75, v + 0.15, L * 0.62, 0.48, 0.14, pick(r, [0xc89a4a, 0xd8ccb0, 0x8a2a20, 0x2a5a48])); } }
    if (kind === 'store') { const [bx0, bz0] = F.P(L / 2 - 0.6, v + 0.55), [cx0, cz0] = F.P(-L / 2 + 0.7, v + 0.6); if (hash(bx0, 1, bz0) < 0.5) barrel(b, bx0, F.y + 0.8, bz0, 0.4, 1.0, 0x8a5a30); else crate(b, cx0, F.y + 0.65, cz0, 0.8, 0.7, 0.7, 0xa8824e, F.L === F.w ? 0.1 : 1.67); }
    if (tall) {   // fire escapes zig-zagging up the front
      for (let fl = 1; fl < n; fl++) { F.box(L * 0.18, fl * fh + 0.05, v + 0.55, L * 0.4, 0.08, 1.0, IRON); F.box(L * 0.18, fl * fh + 0.55, v + 1.0, L * 0.4, 0.05, 0.05, IRON);
        F.box(L * 0.18 + (fl % 2 ? -1 : 1) * L * 0.1, fl * fh - fh / 2 + 0.1, v + 0.6, 0.5, fh * 1.05, 0.06, IRON, 0.9 * (fl % 2 ? 1 : -1)); }
      F.box(-L * 0.3, h + 1, -v * 0.3, 0.6, 2, 0.6, 0x5a3a30);   // chimney
    }
    if (kind === 'hotel') { F.box(0, 3.7, v + 1.4, L * 0.6, 0.25, 2.8, 0x3a2a22); for (const s of [-1, 1]) F.box(s * L * 0.28, 1.8, v + 2.7, 0.25, 3.6, 0.25, IRON); lamp(0, 3.2, v + 3); }
    if (kind === 'store') lamp(0, 3, v + 2.4);
    if (kind === 'hall') { for (let i = 0; i < 4; i++) F.cyl(-4.5 + i * 3, 2.5, v + 1.2, 0.35, 5, 0xc8bca8, 8); F.box(0, 5.2, v + 1.2, 11, 0.6, 1.2, 0xc8bca8); }
    return;
  }
  if (kind === 'brownstone') {   // a row of narrow brownstones, each with a stoop and a bay
    const n = Math.max(1, Math.round(L / 6)), uw = L / n, fh = 3.3, fl = floors(fh), col = pick(r, BROWN);
    F.box(0, h / 2, 0, L, h, Dp, col); F.box(0, h + 0.4, v + 0.25, L + 0.4, 0.8, 0.6, 0x2e2420);
    for (let i = 0; i < n; i++) {
      const u = -L / 2 + uw * (i + 0.5);
      F.box(u, 1.0, v + 0.05, uw - 0.4, 2.0, 0.1, 0x4a3628);                               // the raised basement
      for (let k = 0; k < 4; k++) F.box(u - uw * 0.22, 0.2 + k * 0.42, v + 2.4 - k * 0.5, 1.5, 0.42, 0.6, col);   // stoop
      F.box(u - uw * 0.22, 3.4, v + 0.08, 1.2, 2.4, 0.1, 0x241a12); F.box(u - uw * 0.22, 4.8, v + 0.35, 1.8, 0.3, 0.6, col);
      for (let f = 1; f < fl; f++) { F.glow(u + uw * 0.18, f * fh + 2.1, v + 0.06, 0.8, 1.6, 0.06, WIN); F.glow(u - uw * 0.22, f * fh + 2.1, v + 0.06, 0.8, 1.6, 0.06, WIN); }
      F.glow(u + uw * 0.18, 3.6, v + 0.06, 1.0, 1.6, 0.06, WIN);
    }
    return;
  }
  if (kind === 'castiron') {   // a cast-iron commercial front: pale columns and big windows on every floor
    const fh = 3.6, fl = floors(fh), col = pick(r, [0xd8d0c0, 0xc8c0b0, 0xe0d8c8, 0xb8b0a0]);
    F.box(0, h / 2, 0, L, h, Dp, col); F.box(0, h + 0.5, v + 0.3, L + 0.6, 1.0, 0.8, col);
    const nc = Math.max(2, Math.floor(L / 2.6));
    for (let f = 0; f < fl; f++) { F.box(0, f * fh + 0.1, v + 0.2, L, 0.24, 0.4, col); for (let i = 0; i < nc; i++) { const u = -L / 2 + (i + 0.5) * L / nc; F.glow(u, f * fh + 1.9, v + 0.06, L / nc - 0.7, 2.3, 0.06, f === 0 ? 0xffe0a8 : WIN); } }
    for (let i = 0; i <= nc; i++) F.box(-L / 2 + i * L / nc, h / 2, v + 0.22, 0.32, h, 0.32, col);
    F.box(0, 3.3, v + 1.1, L - 0.4, 0.1, 2.0, pick(r, [0x2a3a5a, 0x5a2a2a, 0x2a4a3a]), 0.22);
    return;
  }
  if (kind === 'frame') {   // a clapboard house: white or painted siding, shutters, a gable roof
    const col = pick(r, CLAP), sh = pick(r, SHUT), hh = Math.min(h, 6.5);
    F.box(0, hh / 2, 0, L, hh, Dp, col); roofAt(F, GABLE, 0, hh, 0, L + 0.8, 3.2, Dp + 1, SHINGLE);
    windows(F, hh > 5 ? 2 : 1, 1.9, 3, 3.2, WIN, sh); F.box(0, 1.3, v + 0.06, 1.2, 2.6, 0.1, sh);
    F.box(0, 2.9, v + 1.2, L * 0.6, 0.15, 2.4, SHINGLE, 0.18); for (const s of [-1, 1]) F.box(s * L * 0.28, 1.4, v + 2.3, 0.18, 2.8, 0.18, 0xe8e0d0);
    F.box(0, 0.12, v + 1.25, L * 0.62, 0.14, 2.3, 0x7a5e40);
    F.box(L * 0.3, hh + 2.6, -v * 0.2, 0.7, 2.2, 0.7, 0x6a4a3a);
    return;
  }
  if (kind === 'dutch' || kind === 'inn' || kind === 'smithy') {   // Hudson Dutch: fieldstone walls, a steep roof, a stepped gable to the street
    const stone = pick(r, [0x8a8274, 0x9a9080, 0x7a7466, 0xa49a88]), hh = Math.min(h, kind === 'inn' ? 7.5 : 5.5);
    F.box(0, hh / 2, 0, L, hh, Dp, stone);
    if (kind === 'inn') roofAt(F, GABLE, 0, hh, 0, L + 0.6, 4.6, Dp + 0.8, 0x6a3a2a);
    else { roofAt(F, GABLE, 0, hh, 0, L + 0.4, 4.2, Dp - 0.3, SLATE, true);
      for (let i = 0; i < 4; i++) { const w = L - i * (L / 4.5); F.box(0, hh + 0.5 + i * 1.0, v - 0.1, w, 1.0, 0.5, stone); F.box(0, hh + 1.04 + i * 1.0, v - 0.1, w + 0.2, 0.12, 0.66, 0x4a4440); } }   // stepped gable on the street
    windows(F, kind === 'inn' ? 2 : 1, 1.8, 3.2, 3.0, WIN, 0x2a4a3a); F.box(0, 1.3, v + 0.06, 1.3, 2.6, 0.1, 0x3a2414);
    F.box(0, 2.2, v + 0.06, 1.5, 0.2, 0.14, 0xe0d8c0);
    if (kind === 'inn') { sign(F, L / 2 - 1, 3.0, v + 0.8); const [bx0, bz0] = F.P(-L / 2 + 0.6, v + 0.55); barrel(b, bx0, F.y + 0.8, bz0, 0.42, 1.1, 0x8a5a30); lamp(0, 3, v + 2.2); F.glow(-L / 4, 1.8, v + 0.06, 2.4, 1.6, 0.06, 0xffc070); }
    if (kind === 'smithy') { F.box(L / 4, hh + 2.2, 0, 1.2, 4.4, 1.2, 0x5a5048); F.glow(-L / 4, 1.3, v + 0.06, 2.4, 2.4, 0.06, 0xff7a30); }
    return;
  }
  if (kind === 'stable' || kind === 'barn') {
    const red = kind === 'barn' ? 0x8a2a22 : 0x7a4a32, hh = Math.min(h, 5);
    F.box(0, hh / 2, 0, L, hh, Dp, red); roofAt(F, GAMBREL, 0, hh, 0, L + 0.6, 4.4, Dp + 0.6, 0x4a3a32, true);
    F.box(0, 2, v + 0.06, 4.2, 4, 0.12, 0x5a2018); F.box(0, 2, v + 0.1, 4.4, 0.25, 0.1, 0xe8e0d0, 0, 0, 0.75); F.box(0, 2, v + 0.1, 4.4, 0.25, 0.1, 0xe8e0d0, 0, 0, -0.75);
    F.box(0, hh + 2.6, v - 0.05, 1.4, 1.4, 0.1, 0x5a2018);
    return;
  }
  if (kind === 'school') {   // a little red schoolhouse with a belfry
    F.box(0, 2.5, 0, L, 5, Dp, 0x9a3428); roofAt(F, GABLE, 0, 5, 0, L + 0.6, 3, Dp + 0.6, SHINGLE, true);
    const [X, Z] = F.P(0, v - 1.5); b.box(X, F.y + 8.4, Z, 1.6, 1.8, 1.6, 0xe8e0d0); b.geo(CONE4, X, F.y + 10, Z, 1.5, 1.6, 1.5, SHINGLE);
    windows(F, 1, 2, 3, 3, WIN, 0xe8e0d0); F.box(0, 1.3, v + 0.06, 1.3, 2.6, 0.1, 0xe8e0d0);
    return;
  }
  if (kind === 'church' || kind === 'dutchchurch' || kind === 'trinity') {   // stone nave, a tower at the front, a spire
    const stone = kind === 'trinity' ? 0x7a5a4e : kind === 'dutchchurch' ? 0x8a8070 : 0x9a8a7a, nave = Math.min(h, kind === 'trinity' ? 13 : 8);
    F.box(0, nave / 2, -2, L, nave, Dp - 4, stone); roofAt(F, GABLE, 0, nave, -2, L + 0.4, kind === 'trinity' ? 7 : 5, Dp - 3.6, SLATE, true);
    const tw = kind === 'trinity' ? 6 : 4.5, th = nave + (kind === 'trinity' ? 18 : 7), [X, Z] = F.P(0, v - tw / 2);
    b.box(X, F.y + th / 2, Z, tw, th, tw, stone);
    for (const s of [-1, 1]) for (const t of [-1, 1]) b.box(X + s * tw / 2, F.y + th + 1.2, Z + t * tw / 2, 0.6, 2.4, 0.6, stone);   // pinnacles
    b.geo(CONE8, X, F.y + th + (kind === 'trinity' ? 13 : 5), Z, tw * 0.52, kind === 'trinity' ? 26 : 10, tw * 0.52, kind === 'dutchchurch' ? 0x3a3a3a : SLATE);
    b.box(X, F.y + th + (kind === 'trinity' ? 26.6 : 10.6), Z, 0.15, 1.4, 0.15, 0xb09040); b.box(X, F.y + th + (kind === 'trinity' ? 26.8 : 10.8), Z, 0.8, 0.12, 0.12, 0xb09040);
    glow.box(X, F.y + th - 2, Z, tw + 0.1, 1.6, 1.0, 0xffd080); F.box(0, 2.2, v + 0.06, 2.0, 4.2, 0.12, 0x2a1a10);
    const n = Math.max(2, Math.floor((Dp - 6) / 4)); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const [wx, wz] = F.P(s * (L / 2 + 0.05), v - tw - 2 - i * 4); glow.box(wx, F.y + nave * 0.55, wz, F.L === F.w ? 0.1 : 1.0, nave * 0.45, F.L === F.w ? 1.0 : 0.1, 0xffc878); }
    if (kind === 'dutchchurch') lamp(0, 3, v + 2);
    return;
  }
  if (kind === 'cityhall') {   // marble, a columned porch, a clock tower and a cupola
    const col = kind === 'cityhall' && F.h > 12 ? MARBLE : 0x9a7a62;
    F.box(0, 0.4, 0, L + 2, 0.8, Dp + 2, 0xb8b0a0); F.box(0, h / 2 + 0.6, 0, L, h, Dp, col); F.box(0, h + 1.0, 0, L + 0.8, 0.8, Dp + 0.8, 0xd8d0c4);
    for (let i = 0; i < 3; i++) F.box(0, 0.25 + i * 0.3, v + 2.2 - i * 0.6, 14 - i, 0.5, 1.4, 0xc8c0b0);
    for (let i = 0; i < 6; i++) F.cyl(-6.5 + i * 2.6, h / 2 + 0.6, v + 2.6, 0.5, h - 0.6, 0xf0ece4, 10);
    roofAt(F, GABLE, 0, h + 1.0, v + 1.6, 16.4, 3, 4.4, 0xe0dcd2, true);
    windows(F, 2, 2.6, Math.max(3.4, h / 2.4), 3.2, WIN, 0xb0a898);
    const [cx, cz] = F.P(0, 0); b.box(cx, F.y + h + 3, cz, 5, 4, 5, col); b.cyl(cx, F.y + h + 6.2, cz, 2.2, 2.4, col, 12); b.geo(HEMI, cx, F.y + h + 7.4, cz, 2.3, 2.2, 2.3, COPPERG);
    for (const [dx, dz] of [[0, 2.55], [0, -2.55], [2.55, 0], [-2.55, 0]]) glow.box(cx + dx, F.y + h + 3.2, cz + dz, dz ? 1.8 : 0.1, 1.8, dz ? 0.1 : 1.8, 0xfff0c0);   // the clock faces
    b.box(cx, F.y + h + 10.2, cz, 0.3, 1.6, 0.3, 0xc8a040);
    lamp(0, 3, v + 5); return;
  }
  if (kind === 'bank' || kind === 'exchange') {   // granite and marble temples of money
    F.box(0, h / 2, 0, L, h, Dp, kind === 'bank' ? GRANITE : MARBLE);
    F.box(0, 0.3, v + 2.2, L - 1, 0.6, 4.4, 0xc8c0b0);
    const nc = kind === 'exchange' ? 8 : 6; for (let i = 0; i < nc; i++) F.cyl(-L / 2 + 2 + i * (L - 4) / (nc - 1), h / 2, v + 3.4, 0.6, h - 1.2, 0xf0ece4, 12);
    F.box(0, h - 0.4, v + 3.4, L - 1, 1.2, 1.6, 0xe0dcd2); roofAt(F, GABLE, 0, h + 0.2, v + 2.4, L - 0.6, 3.4, 4.6, 0xe0dcd2, true);
    windows(F, 2, 3, h / 2.4, 4, WIN, 0x9a9488); F.box(0, 2.2, v + 0.06, 2.4, 4.4, 0.12, 0x3a2a1a);
    lamp(0, 3.5, v + 5); return;
  }
  if (kind === 'capitolwork') {   // the New Capitol going up: granite walls at different heights, scaffolds, derricks
    F.box(0, 0.6, 0, L + 3, 1.2, Dp + 3, 0x9a9488);
    for (let i = 0; i < 5; i++) { const u = -L / 2 + 4 + i * (L - 8) / 4; F.box(u, (5 + (i % 3) * 3) / 2 + 1, v - 1, 7, 5 + (i % 3) * 3, 2, GRANITE); }
    for (const s of [-1, 1]) { F.box(s * (L / 2 - 1), 8, 0, 2, 14, Dp, GRANITE); F.box(s * (L / 2 - 4), 13, -v + 4, 6, 24, 6, GRANITE); }   // corner pavilions
    F.box(0, 6, -v + 1, L, 10, 2, GRANITE); windows(F, 2, 3.5, 4, 4, 0xffd090, 0x6a645a);
    // scaffolding: poles and planks on the front
    for (let i = 0; i <= 8; i++) { const u = -L / 2 + i * L / 8; F.box(u, 7, v + 1.6, 0.18, 14, 0.18, 0x8a6a48); F.box(u, 7, v + 3.0, 0.18, 14, 0.18, 0x8a6a48); }
    for (const yy of [3.5, 7, 10.5, 14]) F.box(0, yy, v + 2.3, L, 0.15, 1.6, 0x9a7a52);
    for (const [u, vv] of [[-8, -4], [9, 2]]) { const [X, Z] = F.P(u, vv); b.box(X, F.y + 11, Z, 0.4, 22, 0.4, 0x6a4a30); b.box(X + 4, F.y + 19, Z, 9, 0.3, 0.3, 0x6a4a30, 0, 0, -0.45); b.box(X + 8, F.y + 14, Z, 0.05, 6, 0.05, 0x222222); b.box(X + 8, F.y + 11, Z, 1.2, 1.0, 1.2, GRANITE); }
    lamp(0, 3, v + 6); return;
  }
  if (kind === 'depot') {   // a brick depot with a long platform canopy on iron posts
    F.box(0, h / 2, 0, L, h, Dp, pick(r, BRICK)); roofAt(F, GABLE, 0, h, 0, L + 0.8, 3, Dp + 0.8, SLATE);
    windows(F, 1, 2.2, 3, 3, WIN, 0xe0d8c0); F.box(0, 1.6, v + 0.06, 2, 3.2, 0.12, 0x2a1a10);
    F.box(0, 3.6, v + 3.2, L * 1.1, 0.2, 6.4, 0x5a4a40, 0.08); for (let i = 0; i <= 4; i++) F.box(-L * 0.55 + i * L * 0.275, 1.8, v + 6, 0.2, 3.6, 0.2, IRON);
    F.box(0, 0.3, v + 3.5, L * 1.2, 0.6, 7, 0x7a7268);
    for (let i = 0; i <= 4; i++) { const u = -L * 0.55 + i * L * 0.275, [ax, az] = F.P(u, v + 6), [bx1, bz1] = F.P(u, v + 4.9); rod(b, ax, F.y + 2.6, az, bx1, F.y + 3.45, bz1, 0.12, IRON); }
    for (const [u, vv, k] of [[-0.36, 0.8, 0], [-0.3, 0.9, 1], [0.34, 0.8, 2], [0.4, 0.9, 0]]) { const [px, pz] = F.P(u * L, v + vv); if (k === 1) barrel(b, px, F.y + 1.1, pz, 0.4, 1.0, 0x7a4e2c); else crate(b, px, F.y + 0.6 + 0.4, pz, 0.85, 0.8, 0.8, k ? 0x9a7444 : 0xb08a54, k * 0.3); }
    lamp(0, 3, v + 4); return;
  }
  if (kind === 'grandcentral') {   // Grand Central Depot: red brick, white trim, three mansard towers, the train shed behind
    F.box(0, h / 2, 0, L, h, Dp, 0x8a3a2e); F.box(0, h + 0.4, v + 0.2, L + 0.4, 0.8, 0.5, 0xe8e0d0);
    for (const u of [-L / 2 + 5, 0, L / 2 - 5]) { const [X, Z] = F.P(u, v - 5); b.box(X, F.y + (h + 8) / 2, Z, 9, h + 8, 9, 0x8a3a2e); b.geo(CONE4, X, F.y + h + 10, Z, 7, 5, 7, SLATE); glow.box(X, F.y + h + 5, Z, 9.1, 1.4, 2.2, 0xfff0c0); b.box(X, F.y + h + 12.8, Z, 0.2, 1.4, 0.2, 0xb09040); }
    windows(F, 3, 2.4, 4, 3.4, WIN, 0xe8e0d0); F.glow(0, 2.2, v + 0.06, 6, 3.4, 0.06, 0xffe0a0);
    const [sx, sz] = F.P(0, -v - 30); b.box(sx, F.y + 7, sz, L - 6, 14, 60, 0x6a6460); b.geo(HEMI, sx, F.y + 13, sz, (L - 6) / 2, 6, 30, 0x5a5a5e);
    lamp(0, 3.5, v + 3); return;
  }
  if (kind === 'castle') {   // Castle Garden: the round sandstone fort on the Battery, now the immigrant depot
    const [cx, cz] = F.P(0, 0), rr = L / 2;
    b.cyl(cx, F.y + h / 2, cz, rr, h, 0xa87a5e, 24); b.cyl(cx, F.y + h + 0.3, cz, rr + 0.4, 0.6, 0x9a6e54, 24);
    b.geo(HEMI, cx, F.y + h + 0.6, cz, rr * 0.7, 4.5, rr * 0.7, 0x6a6a6e); b.cyl(cx, F.y + h + 5.6, cz, 1.2, 2, 0xe0d8c0, 8);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; glow.box(cx + Math.cos(a) * (rr + 0.05), F.y + h * 0.6, cz + Math.sin(a) * (rr + 0.05), 0.2, 1.6, 1.0, WIN, -a); }
    F.box(0, 1.8, v + 0.2, 3, 3.6, 0.4, 0x3a2a1a); lamp(0, 3, v + 2); return;
  }
  // kinds added by other files (0.35: the South)
  if (G.rx.kinds && G.rx.kinds[kind]) return G.rx.kinds[kind](F, { b, glow, hf, r, lamp, L, Dp, h, v });
  // anything else: a brick box with windows
  F.box(0, h / 2, 0, L, h, Dp, pick(r, BRICK)); windows(F, Math.max(1, Math.floor(h / 3.3)), 2, 3.3, 3, WIN, 0xe0d8c0);
}

// ---------------- trees ----------------
const tagT = (g, k, m, of) => { g.userData.tree = k; g.userData.treeTint = m || 'mul'; if (of) g.userData.mossOf = of; return g; };   // 0.51: marks a tree shape for js/trees.js
function treeGeos() {
  if (G._eastTrees) return G._eastTrees;
  const oak = new G.Builder(); oak.cyl(0, 2.4, 0, 0.34, 4.8, 0x5a4a3a, 6, 0.22);
  const ico = new T.IcosahedronGeometry(1, 0);
  oak.geo(ico, 0, 6.0, 0, 3.2, 2.6, 3.0, 0xffffff); oak.geo(ico, 1.6, 6.8, 0.6, 2.2, 2.0, 2.2, 0xe8e8e8); oak.geo(ico, -1.4, 6.4, -0.9, 2.1, 1.8, 2.0, 0xd8d8d8); oak.geo(ico, 0.2, 7.8, -0.4, 1.8, 1.4, 1.8, 0xf4f4f4);
  const pine = new G.Builder(); pine.cyl(0, 1.5, 0, 0.26, 3, 0x4a3a2a, 6, 0.18);
  pine.geo(CONE8, 0, 4.2, 0, 2.6, 4.4, 2.6, 0xd8d8d8); pine.geo(CONE8, 0, 6.6, 0, 2.0, 3.6, 2.0, 0xeeeeee); pine.geo(CONE8, 0, 8.6, 0, 1.3, 2.8, 1.3, 0xffffff);
  const elm = new G.Builder(); elm.cyl(0, 3.5, 0, 0.3, 7, 0x5a4a3a, 6, 0.2); elm.geo(ico, 0, 8.5, 0, 3.8, 2.4, 3.8, 0xffffff); elm.geo(ico, 0, 9.8, 0, 2.6, 1.6, 2.6, 0xe8e8e8);
  return (G._eastTrees = { oak: tagT(oak.mesh().geometry, 'oak', 'abs'), pine: tagT(pine.mesh().geometry, 'pine', 'abs'), elm: tagT(elm.mesh().geometry, 'elm', 'abs'), ico });
}
// autumn in the Valley: mostly green, some gold, orange and red
const LEAF = [[0.33, 0.47, 0.2], [0.3, 0.42, 0.18], [0.38, 0.5, 0.22], [0.42, 0.46, 0.18], [0.66, 0.52, 0.16], [0.72, 0.38, 0.12], [0.6, 0.22, 0.1], [0.36, 0.44, 0.2]];
function scatterTrees(group, hf, r, map, pts, kind, autumn) {
  const tg = treeGeos(), inst = instancer(group);
  inst(tg[kind], vcol(G.windMatFor(0xffffff)), pts, (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) - 0.2, p[1]); const s = (kind === 'pine' ? 0.7 : 0.75) + r() * 0.6; o.scale.set(s, s * (0.85 + r() * 0.35), s); o.rotation.y = r() * 6.28;
    if (kind === 'pine') { const v = 0.8 + r() * 0.3; c.setRGB(0.2 * v, 0.33 * v, 0.2 * v); }
    else { const L0 = autumn ? LEAF[Math.floor(r() * LEAF.length)] : LEAF[Math.floor(r() * 3)], v = 0.85 + r() * 0.3; c.setRGB(L0[0] * v * 1.15, L0[1] * v * 1.15, L0[2] * v * 1.15); }
  }, true);
}
function rails(b, hf, path, gauge) {   // sleepers and two iron rails along a polyline of [x, z]
  for (let i = 1; i < path.length; i++) {
    const [x0, z0] = path[i - 1], [x1, z1] = path[i], L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), n = Math.ceil(L / 2.2);
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; b.box(x, hf(x, z) + 0.12, z, 3.0, 0.18, 0.5, 0x3a302a, a); }
    for (const s of [-gauge / 2, gauge / 2]) { const ox = Math.cos(a) * s, oz = -Math.sin(a) * s, xm = (x0 + x1) / 2 + ox, zm = (z0 + z1) / 2 + oz; b.box(xm, hf(xm, zm) + 0.3, zm, 0.14, 0.14, L, 0x5a5a60, a); }
  }
}
function ribbon(group, mat, pts, w, yf) {   // a strip of water along a polyline, each point [x, z]
  const pos = [], idx = [];
  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i], [xa, za] = pts[Math.max(0, i - 1)], [xb, zb] = pts[Math.min(pts.length - 1, i + 1)], dx = xb - xa, dz = zb - za, L = Math.hypot(dx, dz) || 1, nx = -dz / L * w, nz = dx / L * w, y = yf(x, z);
    pos.push(x - nx, y, z - nz, x + nx, y, z + nz); if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new T.Mesh(g, mat); m.receiveShadow = true; group.add(m); return m;
}
const waterMat = () => new T.MeshPhongMaterial({ color: 0x3a5a66, specular: 0x8aa0aa, shininess: 70, emissive: 0x081820, transparent: true, opacity: 0.88 });
// gas lamps: a cast-iron foot and fluted post, a brass collar, a ladder bar and a peaked lantern (instanced)
function lampGeos() {
  if (G._eastLamp) return G._eastLamp;
  const p = new Painted(), IR = 0x2e2a30, BR = 0xb8893a;
  p.cyl(0, 0.14, 0, 0.26, 0.28, IR, 6, 0.21); p.cyl(0, 0.55, 0, 0.17, 0.56, IR, 6, 0.1); p.cyl(0, 0.87, 0, 0.13, 0.1, BR, 6);
  p.cyl(0, 2.1, 0, 0.095, 2.4, IR, 6, 0.065); p.cyl(0, 3.36, 0, 0.11, 0.12, BR, 6);
  p.box(0, 3.14, 0, 0.82, 0.06, 0.06, IR); for (const s of [-1, 1]) { p.box(s * 0.41, 3.14, 0, 0.1, 0.1, 0.1, BR); tbox(p, s * 0.17, 3.0, 0, 0.42, 0.04, 0.04, IR, 0, 0, s * 0.62); }
  p.box(0, 3.49, 0, 0.3, 0.07, 0.3, IR);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) rod(p, sx * 0.11, 3.5, sz * 0.11, sx * 0.19, 3.99, sz * 0.19, 0.04, IR);
  p.box(0, 4.01, 0, 0.46, 0.06, 0.46, BR); p.geo(CONE4, 0, 4.18, 0, 0.36, 0.3, 0.36, 0x3a3236); p.box(0, 4.42, 0, 0.07, 0.2, 0.07, BR);
  const head = new T.CylinderGeometry(0.23, 0.15, 0.48, 4).rotateY(Math.PI / 4); head.translate(0, 3.75, 0);
  return (G._eastLamp = { post: p.mesh().geometry, head });
}
function lamps(group, hf, pts) {
  const inst = instancer(group), g = lampGeos();
  inst(g.post, vcol(new T.MeshLambertMaterial({ color: 0xffffff })), pts, (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]), p[1]); c.setRGB(1, 1, 1); });
  inst(g.head, new T.MeshLambertMaterial({ color: 0xffe0a0, emissive: 0xffb050, emissiveIntensity: 0.9 }), pts, (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]), p[1]); c.setRGB(1, 1, 1); });
}
// a hull from y = 0 to 1, length 1 along z (the bow at +z), width 1: kb the width at the bottom, kt at the top
function hullGeo(kb, kt) {
  const O = [[-0.5, 0.66], [-0.4, 0.96], [-0.1, 1], [0.2, 1], [0.37, 0.68], [0.5, 0.02]], p = [];
  const at = (i, k, y, s) => [s * O[i][1] * k / 2, y, O[i][0] * (y ? 1 : 0.9 + kb * 0.08)];
  for (let i = 0; i < O.length - 1; i++) for (const s of [-1, 1]) {
    const a = at(i, kb, 0, s), bb = at(i + 1, kb, 0, s), c = at(i + 1, kt, 1, s), d = at(i, kt, 1, s);
    if (s > 0) p.push(...a, ...bb, ...c, ...a, ...c, ...d); else p.push(...a, ...c, ...bb, ...a, ...d, ...c);
  }
  p.push(...at(0, kb, 0, -1), ...at(0, kb, 0, 1), ...at(0, kt, 1, 1), ...at(0, kb, 0, -1), ...at(0, kt, 1, 1), ...at(0, kt, 1, -1));   // the transom
  for (let i = 0; i < O.length - 1; i++) { const a = at(i, kt, 1, -1), bb = at(i, kt, 1, 1), c = at(i + 1, kt, 1, 1), d = at(i + 1, kt, 1, -1); p.push(...a, ...c, ...bb, ...a, ...d, ...c); }
  return tris(p);
}
const HULL_LO = hullGeo(0.62, 0.92), HULL_HI = hullGeo(0.92, 1), HULL_BAND = hullGeo(1.02, 1.03);
function ship(b, x, z, ry, y, kind) {   // a moored ship: a pointed hull, bulwarks, masts and furled canvas, or a steamer's stacks and paddle boxes
  const P0 = loc(x, z, ry), P = (u, v) => P0(v, u);   // u along the keel (the bow at +u), v across
  const st = kind === 'steamer', len = st ? 34 : 26, wid = st ? 7 : 6, CANVAS = 0xe4d8b8, SPAR = 0x6a4a32, ROPE = 0x2e2820, BR = 0xc89a40;
  b.geo(HULL_LO, x, y - 0.6, z, wid, 1.3, len, 0x6e2a1e, ry); b.geo(HULL_HI, x, y + 0.7, z, wid, 1.15, len, st ? 0xece6d8 : 0x2e2622, ry);
  b.geo(HULL_BAND, x, y + 1.5, z, wid, 0.18, len, st ? 0x7a2a22 : 0xc8a050, ry);
  b.geo(HULL_BAND, x, y + 1.85, z, wid * 0.93, 0.14, len * 0.98, 0x9a7650, ry);   // the deck
  for (const s of [-1, 1]) {   // bulwark rail and stanchions
    const E0 = [[-0.49, 0.64], [-0.39, 0.95], [-0.1, 0.99], [0.2, 0.99], [0.36, 0.68], [0.49, 0.03]];
    for (let i = 1; i < E0.length; i++) { const [ax, az] = P(E0[i - 1][0] * len, s * E0[i - 1][1] * wid / 2), [bx1, bz1] = P(E0[i][0] * len, s * E0[i][1] * wid / 2);
      rod(b, ax, y + 2.6, az, bx1, y + 2.6, bz1, 0.16, st ? 0xf4f0e6 : 0x5a3a28); b.box((ax + bx1) / 2, y + 2.25, (az + bz1) / 2, 0.14, 0.7, 0.14, st ? 0xf4f0e6 : 0x4a3020, ry); }
  }
  if (st) {
    b.box(x, y + 3.2, z, 5.4, 2.4, 22, 0xf0ece4, ry); b.box(x, y + 4.55, z, 6.0, 0.24, 23.2, 0x7a2a22, ry); b.box(x, y + 4.8, z, 4.4, 0.24, 20, 0x5a2a22, ry);
    for (let k = -4; k <= 4; k++) for (const s of [-1, 1]) { const [px, pz] = P(k * 2.3, s * 2.72); b.box(px, y + 3.25, pz, 0.08, 1.2, 0.9, 0x2a3038, ry); b.box(px, y + 3.98, pz, 0.1, 0.14, 1.2, 0x7a2a22, ry); }
    { const [px, pz] = P(7, 0); b.box(px, y + 6.0, pz, 3.0, 2.2, 3.4, 0xf0ece4, ry); b.box(px, y + 6.3, pz, 3.1, 0.9, 3.5, 0x2a3038, ry); b.box(px, y + 7.25, pz, 3.6, 0.3, 4.0, 0x7a2a22, ry); b.box(px, y + 7.6, pz, 0.16, 0.5, 0.16, BR); }
    const BOXG = new T.CylinderGeometry(1, 1, 1, 10, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).rotateY(Math.PI / 2);   // a paddle box: a half drum, axle athwartships
    for (const v of [-1, 1]) { const [px, pz] = P(0, v * 3.9); b.geo(BOXG, px, y + 1.5, pz, 0.95, 3.0, 3.0, 0xe8e2d2, ry); const [ox, oz] = P(0, v * 4.4);
      for (let k = 0; k < 4; k++) tbox(b, ox, y + 1.5, oz, 0.12, 5.6, 0.18, 0x8a2a20, ry, k * Math.PI / 4);
      tbox(b, ox, y + 1.5, oz, 0.24, 0.8, 0.8, BR, ry, Math.PI / 4); }
    for (const u of [-3, 3]) { const [px, pz] = P(u, 0); b.cyl(px, y + 8, pz, 0.66, 8, 0x1e1c1e, 10, 0.54); for (const hh of [7.0, 10.6]) b.cyl(px, y + hh, pz, 0.72, 0.3, BR, 10); b.cyl(px, y + 12.25, pz, 0.6, 0.7, 0x141214, 10, 1.0); b.cyl(px, y + 12.75, pz, 1.0, 0.3, 0x2a2628, 10); }
    const [bx2, bz2] = P(0, 0); b.box(bx2, y + 9, bz2, 0.2, 0.2, 10, 0x1a1a1a, ry);
    { const [ax, az] = P(15, 0); b.box(ax, y + 4.4, az, 0.14, 5, 0.14, SPAR); b.box(ax, y + 6.6, az + 0, 0.06, 0.9, 1.5, 0xb0382a, ry); }
    for (const [u, v] of [[13, -1.4], [13, 0.2], [-13, 1.2], [-13, -0.4]]) { const [px, pz] = P(u, v); barrel(b, px, y + 2.55, pz, 0.6, 1.2, 0x8a5a30); }
  } else {
    for (const [u, hh] of [[-8, 16], [0, 19], [7, 15]]) {
      const [px, pz] = P(u, 0); b.cyl(px, y + 1.9 + hh / 2, pz, 0.3, hh, SPAR, 7, 0.14);
      for (const [f, w] of [[0.55, 7], [0.82, 5]]) { b.box(px, y + 1.9 + hh * f, pz, 0.18, 0.18, w, SPAR, ry + Math.PI / 2);
        const [ax, az] = P(u + 0.1, -w / 2 + 0.5), [cx, cz] = P(u + 0.1, w / 2 - 0.5); rod(b, ax, y + 1.62 + hh * f, az, cx, y + 1.62 + hh * f, cz, 0.42, CANVAS);
        for (const s of [-0.28, 0.28]) { const [tx, tz] = P(u + 0.1, s * w); b.box(tx, y + 1.65 + hh * f, tz, 0.52, 0.52, 0.12, ROPE, ry); } }
      b.box(px, y + 1.9 + hh * 0.68, pz, 0.9, 0.5, 0.9, 0x4a3020, ry); b.box(px, y + 2.0 + hh, pz, 0.14, 0.3, 0.14, BR);
      for (const s of [-1, 1]) { const [cx, cz] = P(u - 0.6, s * wid * 0.47); rod(b, cx, y + 2.6, cz, px, y + 1.9 + hh * 0.68, pz, 0.06, ROPE); }
    }
    { const [bx1, bz1] = P(12, 0), [tx, tz] = P(18.2, 0); rod(b, bx1, y + 2.4, bz1, tx, y + 4.2, tz, 0.3, SPAR);
      const [mx, mz] = P(7, 0); rod(b, tx, y + 4.2, tz, mx, y + 15.5, mz, 0.06, ROPE);
      const [sx0, sz0] = P(-8, 0), [ex, ez] = P(-12.6, 0); rod(b, sx0, y + 17.2, sz0, ex, y + 2.7, ez, 0.06, ROPE);
      const [fx, fz] = P(0.7, 0); b.box(fx, y + 20.4, fz, 0.05, 0.6, 1.4, 0x9a2a20, ry); }
    { const [px, pz] = P(-10.2, 0); b.box(px, y + 2.8, pz, 3.6, 1.7, 3.4, 0x6a4430, ry); b.box(px, y + 3.75, pz, 4.0, 0.22, 3.8, 0x3a2418, ry); for (const v of [-0.9, 0.9]) { const [wx, wz] = P(-8.48, v); b.box(wx, y + 2.9, wz, 0.7, 0.7, 0.08, 0xd8a850, ry); } }
    { const [px, pz] = P(3.6, 0); b.box(px, y + 2.2, pz, 2.2, 0.5, 2.6, 0x4a3424, ry); }
    for (const [u, v, k] of [[9.4, -1, 0], [10.4, 0.2, 1], [-4, 1.6, 0], [-4.2, 0.2, 1]]) { const [px, pz] = P(u, v); if (k) crate(b, px, y + 2.5, pz, 1.0, 1.0, 1.0, 0x9a7444, ry + u); else barrel(b, px, y + 2.55, pz, 0.55, 1.1, 0x8a5a30); }
  }
}

// a small boat or barge: the pointed hull with a painted band, the deck, and a mast with a furled sail if asked
function boat(b, x, y, z, len, wid, hgt, col, ry, mast) {
  const P = loc(x, z, ry);
  b.geo(HULL_LO, x, y, z, wid, hgt * 0.55, len, new T.Color(col).multiplyScalar(0.7).getHex(), ry); b.geo(HULL_HI, x, y + hgt * 0.55, z, wid, hgt * 0.45, len, col, ry);
  b.geo(HULL_BAND, x, y + hgt * 0.86, z, wid, hgt * 0.14, len, 0x9a7a50, ry); b.geo(HULL_BAND, x, y + hgt, z, wid * 0.86, 0.06, len * 0.94, 0x6a5238, ry);
  if (mast) { const top = y + hgt + mast; b.cyl(x, y + hgt + mast / 2, z, 0.16, mast, 0x6a4a32, 6, 0.08);
    const [ax, az] = P(0, -len * 0.36), [ex, ez] = P(0, len * 0.52);
    rod(b, x, y + hgt + 1.0, z, ax, y + hgt + 1.2, az, 0.12, 0x6a4a32); rod(b, x, y + hgt + 1.3, z, ax, y + hgt + 1.45, az, 0.34, 0xe4d8b8);
    rod(b, x, top, z, ex, y + hgt + 0.1, ez, 0.04, 0x2e2820); rod(b, x, top, z, ax, y + hgt + 1.2, az, 0.04, 0x2e2820); b.box(x, top - 0.2, z, 0.04, 0.34, 0.7, 0xa0321e, ry); }
}
// a field gun on its carriage, muzzle toward local -z of the yaw a: barrel with swell and bands, spoked wheels, trail and shot
const SHOT = new T.IcosahedronGeometry(1, 0);
function cannon(b, x, y, z, a) {
  const P = loc(x, z, a), IR = 0x34343a, WOOD = 0x6a4a2e;
  const at = (v, yy) => { const [px, pz] = P(0, v); return [px, y + yy, pz]; }, seg = (v0, y0, v1, y1, th, col) => rod(b, ...at(v0, y0), ...at(v1, y1), th, col);
  seg(0.7, 1.02, -0.5, 1.18, 0.46, IR); seg(-0.5, 1.18, -1.7, 1.32, 0.34, IR); seg(-1.5, 1.3, -1.8, 1.34, 0.46, IR); seg(0.7, 1.02, 0.92, 0.99, 0.26, IR); seg(-0.4, 1.17, -0.56, 1.19, 0.52, 0x8a7434);
  { const [mx, my, mz] = at(-1.82, 1.345); b.box(mx, my, mz, 0.2, 0.2, 0.06, 0x0a0806, a); }
  for (const s of [-1, 1]) { const [wx, wz] = P(s * 0.7, 0); wheel(b, wx, y + 0.72, wz, 0.74, a, 0x5a3a24); }
  b.box(x, y + 0.72, z, 1.3, 0.16, 0.16, IR, a); seg(-0.2, 0.86, 2.1, 0.14, 0.26, WOOD); seg(1.9, 0.2, 2.3, 0.12, 0.34, IR);
  { const [cx, cz] = P(0, 0.1); b.box(cx, y + 0.86, cz, 0.56, 0.3, 0.9, WOOD, a); }
  for (const [u, v, h2] of [[1.25, 0.9, 0.17], [1.55, 0.9, 0.17], [1.4, 1.14, 0.17], [1.4, 0.98, 0.4]]) { const [px, pz] = P(u, v); b.geo(SHOT, px, y + h2, pz, 0.17, 0.17, 0.17, IR); }
}
// a lighthouse: a tapering tower (banded if striped), a door and slit windows, a railed gallery and a glazed lantern under a black cap
function lighthouse(b, glow, x, y, z, hgt, stripes, rb, rt) {
  const n = stripes ? 6 : 4, rad = (t) => rb + (rt - rb) * t, IR = 0x262428;
  b.cyl(x, y + 0.3, z, rb + 0.6, 0.6, 0x8a8478, 12, rb + 0.4);
  for (let k = 0; k < n; k++) b.cyl(x, y + hgt * (k + 0.5) / n, z, rad(k / n), hgt / n, stripes && k % 2 ? 0xb02a22 : 0xf0ece0, 12, rad((k + 1) / n));
  b.box(x, y + 1.5, z + rad(0.06), 1.1, 2.0, 0.24, 0x3a2418); b.box(x, y + 2.6, z + rad(0.1), 1.4, 0.24, 0.34, 0x8a8478);
  for (let k = 1; k < 4; k++) { const t = k / 4, a = k * 1.4; b.box(x + Math.sin(a) * rad(t), y + hgt * t, z + Math.cos(a) * rad(t), 0.45, 0.85, 0.16, 0x1a1c22, a); }
  b.cyl(x, y + hgt + 0.15, z, rt, 0.3, IR, 12, rt + 0.85); b.cyl(x, y + hgt + 0.4, z, rt + 0.9, 0.2, IR, 12);
  for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, c = Math.cos(a), s = Math.sin(a), rr = rt + 0.8; b.box(x + s * rr, y + hgt + 0.95, z + c * rr, 0.07, 0.9, 0.07, IR); b.box(x + s * rr * 0.97, y + hgt + 1.38, z + c * rr * 0.97, rr * 0.52, 0.07, 0.07, IR, a); }
  glow.box(x, y + hgt + 1.45, z, rt * 0.86, 1.7, rt * 0.86, 0xfff0b0);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(x + sx * rt * 0.46, y + hgt + 1.45, z + sz * rt * 0.46, 0.12, 1.8, 0.12, IR);
  b.cyl(x, y + hgt + 2.4, z, rt, 0.2, IR, 8); b.geo(CONE8, x, y + hgt + 3.05, z, rt * 0.95, 1.15, rt * 0.95, 0x8a2a20); b.cyl(x, y + hgt + 3.8, z, 0.14, 0.5, 0xc8a040, 6);
}
// swamp wood, as instanced shapes (their vertex tints ride under the instance colour)
function swampGeos() {
  if (G._swampWood) return G._swampWood;
  const V2 = (p) => p.map(q => new T.Vector2(q[0], q[1]));
  const merge = (parts) => { const pos = [], col = []; for (const g of parts) { pos.push(...g.attributes.position.array); col.push(...g.attributes.color.array); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; };
  const lathe = (pts, n, fn) => tinted(new T.LatheGeometry(V2(pts), n), fn);
  const bark = (lo, hi) => (x, y, z) => { const j = 0.88 + hash(Math.round(Math.atan2(x, z) * 3), 1, 2) * 0.26, k = (y < lo ? 0.55 : y > hi ? 1.28 : 0.95) * j; return [k, k, k]; };
  // a pair of cypress knees, knobbed and uneven (few sides: the swamps plant thousands) (origin at the middle of the tall one)
  const knee = (dx, dz, s, lean) => { const g = lathe([[0.2, 0], [0.11, 0.24], [0.12, 0.4], [0.001, 0.76]], 4, bark(0.14, 0.55)); g.applyMatrix4(new T.Matrix4().compose(V3().set(dx, -0.36, dz), Q.setFromEuler(EU.set(lean * dz, 0, -lean * dx)), V3().set(s, s, s))); return g; };
  const knees = merge([knee(0, 0, 1, 0), knee(0.32, 0.14, 0.6, 0.6)]);
  // a felled cypress stump: flared buttresses and a pale sawn face with its rings
  const top = (x, y, z) => { const d = Math.hypot(x, z); if (y > 0.55) { const k = d < 0.22 ? 1.15 : d < 0.45 ? 1.6 : 1.35; return [k, k * 1.02, k * 0.9]; } const j = 0.8 + hash(Math.round(Math.atan2(x, z) * 4), 5, 1) * 0.35; return [j, j, j]; };
  const stump = [lathe([[1.15, -0.6], [0.82, -0.25], [0.7, 0.2], [0.68, 0.6], [0.45, 0.61], [0.22, 0.62], [0.001, 0.62]], 8, top)];
  for (let i = 0; i < 4; i++) { const g = tinted(new T.ConeGeometry(0.3, 0.9, 4), () => [0.75, 0.75, 0.75]); const a = i * 1.6 + 0.4; g.applyMatrix4(new T.Matrix4().compose(V3().set(Math.sin(a) * 0.9, -0.35, Math.cos(a) * 0.9), Q.setFromEuler(EU.set(Math.cos(a) * 0.75, 0, -Math.sin(a) * 0.75)), V3().set(1, 1, 1))); stump.push(g); }
  // a dead snag: flared foot, a splintered top and two bare limbs (7 tall, centred)
  const limb = (x, y, z, len, rx, rz) => { const g = tinted(new T.CylinderGeometry(0.02, 0.09, len, 4), () => [1.05, 1.05, 1.05]); g.translate(0, len / 2, 0); g.applyMatrix4(new T.Matrix4().compose(V3().set(x, y, z), Q.setFromEuler(EU.set(rx, 0, rz)), V3().set(1, 1, 1))); return g; };
  const snag = merge([lathe([[0.55, -3.5], [0.3, -2.7], [0.24, -0.5], [0.16, 2.2], [0.14, 3.2], [0.001, 3.0]], 6, bark(-2.6, 2.6)), limb(0, 0.8, 0, 1.9, 0, -0.95), limb(0, 1.9, 0, 1.4, 0.3, 0.8), limb(0, 2.9, 0, 0.9, 0.2, -0.25)]);
  // a bleached drift log with its root stubs, lying along x
  const dr = tinted(new T.CylinderGeometry(0.13, 0.22, 2.6, 6), (x, y, z) => Math.abs(y) > 1.25 ? [1.2, 1.15, 1.05] : [0.92, 0.92, 0.92]).rotateZ(Math.PI / 2);
  const drift = merge([dr, limb(-1.2, 0, 0, 0.6, 0.7, 0.6), limb(-1.15, 0, 0, 0.5, -0.9, 0.3), limb(0.3, 0.05, 0, 0.55, 0.3, -0.7)]);
  return (G._swampWood = { knees, stump: merge(stump), snag, drift });
}
const swampMat = () => new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });

// ================= the Hudson Valley =================
function hudsonCol(x, z, h, sl, c) {
  const rx = W.HUD_RIVER(z), dr = Math.abs(x - rx);
  let r = 0.36, g = 0.48, b = 0.22; const n = W.noise(x / 28, z / 28) * 0.05; r += n; g += n; b += n * 0.5;
  const rock = sat(Math.max((h - 22) / 18, (sl - 0.7) * 1.6)); r = r * (1 - rock) + 0.5 * rock; g = g * (1 - rock) + 0.49 * rock; b = b * (1 - rock) + 0.45 * rock;
  const wood = forestW(x, z) * (1 - rock); r -= wood * 0.12; g -= wood * 0.1; b -= wood * 0.06;
  const wet = sat((32 - dr) / 10); r = r * (1 - wet) + 0.34 * wet; g = g * (1 - wet) + 0.3 * wet; b = b * (1 - wet) + 0.24 * wet;
  if (fieldsAt(x, z)) { const f = (Math.floor((x + 400) / 26) + Math.floor((z + 400) / 18)) % 3; if (f === 0) { r += 0.2; g += 0.12; } else if (f === 1) { r += 0.08; g -= 0.02; b -= 0.04; } }
  for (const s of G.STREETS.hudson || []) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) { r = 0.44; g = 0.42; b = 0.38; break; }
  c.setRGB(r, g, b);
}
const fieldsAt = (x, z) => (x > -100 && x < W.HUD_RIVER(z) - 34 && ((z > 50 && z < 130) || (z > -150 && z < -40)));
// where the woods are: the mountains, the Pine Bush, the river bluffs, Sleepy Hollow's hills
const forestW = (x, z) => sat(Math.max(W.ss(-110, -150, x) * (z > -110 ? 1 : 0.4), sat((W.noise(x / 55 + 7, z / 55) - 0.05) * 2.5) * 0.9));
function hudsonSplat(x, z, h, sl, o) {
  const rock = sat(Math.max((h - 24) / 16, (sl - 0.75) * 1.8));
  let road = 0; for (const s of G.STREETS.hudson) if (x > s.x0 - 1 && x < s.x1 + 1 && z > s.z0 - 1 && z < s.z1 + 1) { road = 0.95; break; }
  if (!road) { const R0 = W.HUD_ROAD; for (let i = 1; i < R0.length; i++) { const a = R0[i - 1], b = R0[i], dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz; let t = ((x - a[0]) * dx + (z - a[1]) * dz) / L; t = sat(t); const d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (d < 3.2) { road = Math.max(road, 0.8 * sat((3.2 - d) / 1.2)); } } }
  const dr = Math.abs(x - W.HUD_RIVER(z)), bank = sat((34 - dr) / 8) + sat((8 - Math.abs(z + 268)) / 4) * 0.6, field = fieldsAt(x, z) ? 0.55 : 0;
  const pineBush = x < -130 && z < -100 && z > -250 ? 0.5 : 0;
  o[0] = rock; o[1] = forestW(x, z) * (1 - rock) * (1 - road) * 0.9; o[2] = Math.max(bank, field, pineBush) * (1 - rock) * (1 - road); o[3] = road * (1 - rock * 0.8);
  return 0.94 + W.noise(x / 90, z / 90) * 0.1;
}
function buildHudson(group, R) {
  const hf = R.height, r = D.rng(1609), map = 'hudson', rx = W.HUD_RIVER, railX = W.HUD_RAIL;
  G.STREETS.hudson = R.streets; G.SPLAT.hudson = hudsonSplat;   // (set before the terrain so its colours see the streets)
  const road = W.HUD_ROAD; G.ROADS.hudson = road.slice(1).map((p, i) => [road[i], p]);
  G.buildTerrainFor(hf, hudsonCol, group, R.buildings, 1e5, map);
  const b = new Painted(), glow = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) drawEast(B, b, glow, hf, r, lights, group);
  // the river, the canal, the Pocantico; the West Shore rails and the telegraph
  const water = waterMat(); const riverPts = []; for (let z = -340; z <= 340; z += 8) riverPts.push([rx(z), z]);
  ribbon(group, water, riverPts, 34, () => W.HUD_WATER.river.y);
  const cw = W.HUD_WATER.canal, canalEnd = rx(cw.z) - 18;
  ribbon(group, water, [[-340, cw.z], [canalEnd, cw.z]], cw.w, () => cw.y);
  for (const s of [-1, 1]) for (let x = -330; x < canalEnd; x += 14) b.box(x + 7, cw.y + 0.6, cw.z + s * (cw.w + 0.3), 14, 1.6, 0.6, 0x8a8274);   // stone canal walls
  // the lock: stone chambers and timber gates by the lock keeper
  for (const s of [-1, 1]) b.box(10, hf(10, cw.z + s * 6) + 0.6, cw.z + s * 6, 20, 2.2, 2.4, 0x9a9080);
  for (const xg of [1, 19]) for (const s of [-1, 1]) b.box(xg, cw.y + 1.2, cw.z + s * 2.2, 0.6, 2.6, 4.4, 0x5a4028, s * 0.25);
  const rp = []; for (let z = -300; z <= 300; z += 10) rp.push([railX(z), z]); rails(b, hf, rp, 1.5);
  for (let z = -290; z < 290; z += 26) { const x = railX(z) - 5; telegraph(b, x, hf(x, z), z, 0); }
  // the Albany wharf, its pilings and a Hudson River steamboat; a canal boat at the lock
  for (let z = -250; z < -188; z += 3) b.box(railX(z) + 9, 0.95, z, 8, 0.2, 2.8, 0x7a5e40);
  for (let z = -250; z < -188; z += 6) { const x = railX(z) + 13.2; b.cyl(x, -0.6, z, 0.3, 3.4, 0x4a3a28, 6, 0.24); b.cyl(x, 1.16, z, 0.3, 0.14, 0x34302e, 6); }
  for (let i = 0; i < 14; i++) { const z = -246 + i * 4 + (i % 3), x = railX(z) + 6.6 + (i % 4) * 0.5; if (i % 3 === 0) crate(b, x, 1.5, z, 1.0, 0.9, 1.0, 0x9a7444, i); else barrel(b, x, 1.55, z, 0.44, 1.0, i % 2 ? 0x8a5a30 : 0x6e4a2c); }
  ship(b, rx(-220) - 4, -220, 0, W.HUD_WATER.river.y - 0.4, 'steamer');
  ship(b, rx(30) + 6, 40, 0.05, W.HUD_WATER.river.y - 0.4, 'sloop');
  b.box(-40, cw.y + 0.5, cw.z, 14, 1.2, 3.4, 0x5a4a38); b.box(-40, cw.y + 1.6, cw.z, 6, 1.4, 2.6, 0x7a5a3a);
  // Catskill Landing's dock
  for (let i = 0; i < 6; i++) b.box(railX(24) + 8 + i * 2, 0.9, 24, 2, 0.2, 5, 0x7a5e40);
  // the Catskill Mountain House: a long white hotel with a colonnade on the cliff edge, looking east over the valley
  { const x = -156, z = 32, y = hf(-150, 32); b.box(x, y + 6, z, 10, 12, 30, 0xf0ece4); b.box(x + 0.5, y + 12.4, z, 11, 0.8, 31, 0xd8d0c4);
    for (let i = 0; i < 13; i++) b.cyl(x + 6.2, y + 5.6, z - 14 + i * 28 / 12, 0.5, 11.2, 0xfafaf6, 10);
    b.box(x + 6.2, y + 11.6, z, 1.2, 0.8, 30, 0xf0ece4); b.box(x + 3.6, y + 0.3, z, 5, 0.4, 30, 0xb0a890);
    for (let i = 0; i < 9; i++) for (let f = 0; f < 2; f++) glow.box(x + 5.05, y + 3 + f * 5, z - 12 + i * 3, 0.1, 1.6, 0.9, WIN); }
  // Kaaterskill Falls: a white thread down the rock, with mist at the foot
  { const fx = -172, fz = 4, top = hf(-182, 4), bot = hf(fx + 6, fz); const fm = new T.MeshLambertMaterial({ color: 0xdce8ee, emissive: 0x30404a, transparent: true, opacity: 0.8 });
    const f = new T.Mesh(new T.PlaneGeometry(3, Math.max(4, top - bot + 4)), fm); f.position.set(fx, (top + bot) / 2, fz); f.rotation.y = Math.PI / 2; group.add(f);
    const pool = new T.Mesh(new T.CircleGeometry(4.5, 14).rotateX(-Math.PI / 2), waterMat()); pool.position.set(fx + 4, bot + 0.2, fz); group.add(pool); }
  // the Thunder Green: ninepins set up on the grass, kegs, an old ship's lantern
  for (let i = 0; i < 9; i++) { const x = -205 + (i % 3) * 1.4, z = -60 + Math.floor(i / 3) * 1.4; b.cyl(x, hf(x, z) + 0.5, z, 0.16, 1.0, 0xe8e0d0, 6, 0.08); }
  for (const [x, z] of [[-214, -55], [-212, -68], [-198, -70]]) barrel(b, x, hf(x, z) + 0.6, z, 0.62, 1.2, 0x8a5a30);
  glow.box(-208, hf(-208, -64) + 1.6, -64, 0.5, 0.7, 0.5, 0x80ffc0);
  // Granny Hemlock's cabin in the Pine Bush, with a green glow
  { const x = -254, z = -146, y = hf(x, z); b.box(x, y + 1.6, z, 6, 3.2, 5, 0x5a4430); b.geo(GABLE, x, y + 3.2, z, 6.6, 2.4, 5.6, 0x3a3028); glow.box(x + 3.05, y + 1.4, z, 0.1, 0.9, 0.9, 0x80ff90); }
  // Sleepy Hollow: the burying ground, split-rail fences, the pumpkin fields, the bridge over the Pocantico
  for (let i = 0; i < 60; i++) { const a = r() * 6.28, d = 3 + Math.sqrt(r()) * 17, x = -88 + Math.cos(a) * d, z = 232 + Math.sin(a) * d * 0.8; if (W.blocked(x, z, 1, map)) continue; const hh = 1.0 + r() * 0.5, col = r() < 0.5 ? 0x9a9a92 : 0x74746e; b.geo(STONE, x, hf(x, z) - 0.05, z, 1.15, hh, 1, col, 1.57 + (r() - 0.5) * 0.3); }
  const rails2 = (x0, z0, x1, z1) => fence(b, hf, x0, z0, x1, z1);
  rails2(14, 120, 74, 120); rails2(14, 176, 74, 176); rails2(14, 120, 14, 176); rails2(-60, 60, 60, 60); rails2(-60, 136, 40, 136); rails2(-60, 60, -60, 136);
  rails2(-110, 214, -110, 250); rails2(-110, 250, -66, 250);
  { const y = hf(-30, 262) + 1.0; b.box(-30, y, 262, 4, 0.3, 14, 0x6a5038); for (const s of [-1, 1]) { b.box(-30 + s * 1.9, y + 0.6, 262, 0.15, 0.15, 14, 0x5a4430); for (let k = -6; k <= 6; k += 3) b.box(-30 + s * 1.9, y + 0.3, 262 + k, 0.2, 0.9, 0.2, 0x5a4430); } }
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  const inst = instancer(group);
  // pumpkins in the fields east of the Van Tassel farm
  const pk = []; for (let i = 0; i < 160; i++) { const x = 18 + r() * 52, z = 124 + r() * 48; if (!W.blocked(x, z, 0.8, map)) pk.push([x, z]); }
  inst(new T.SphereGeometry(0.5, 8, 6), new T.MeshLambertMaterial({ color: 0xffffff }), pk, (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) + 0.2, p[1]); const s = 0.6 + r() * 0.7; o.scale.set(s * 1.2, s * 0.8, s * 1.2); c.setRGB(0.95, 0.45 + r() * 0.12, 0.08); });
  // corn shocks in the fields north of the Landing
  const shock = new T.ConeGeometry(0.8, 2.4, 6); shock.translate(0, 1.2, 0); const cs = [];
  for (let x = -90; x < W.HUD_RIVER(80) - 40; x += 9) for (let z = 66; z < 128; z += 9) if (r() < 0.55 && !W.blocked(x, z, 1, map)) cs.push([x + (r() - 0.5) * 3, z + (r() - 0.5) * 3]);
  inst(shock, new T.MeshLambertMaterial({ color: 0xffffff }), cs, (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); o.rotation.y = r() * 3; c.setRGB(0.72, 0.6, 0.32); });
  // street lamps in Albany and the Landing
  const lp = []; for (let x = -74; x <= 18; x += 14) for (const z of [-207, -221]) lp.push([x, z]); for (let x = -10; x <= 60; x += 16) lp.push([x, 15]);
  lamps(group, hf, lp);
  // the woods: oaks and maples in autumn colour, hemlock and pitch pine up high and in the Pine Bush
  const place = placer(r, hf, map), inTown = (x, z) => Math.hypot(x + 20, z + 212) < 92 || Math.hypot(x - 32, z - 18) < 50 || Math.hypot(x + 12, z - 196) < 56;
  const dry = (x, z) => Math.abs(x - rx(z)) > 30 && Math.abs(z - W.HUD_WATER.canal.z) > 9 && Math.abs(x - railX(z)) > 6 && !fieldsAt(x, z);
  const clear = (x, z) => Math.hypot(x + 150, z - 32) > 16 && Math.hypot(x + 205, z + 62) > 14 && Math.hypot(x + 172, z - 4) > 8;
  const oaks = place(1500, (x, z) => !inTown(x, z) && dry(x, z) && clear(x, z) && r() < 0.25 + forestW(x, z) * 0.75 && hf(x, z) < 40 && x > -250);
  scatterTrees(group, hf, r, map, oaks, 'oak', true);
  const pines = place(1200, (x, z) => !inTown(x, z) && dry(x, z) && clear(x, z) && (hf(x, z) > 18 || (x < -130 && z < -100) || r() < 0.08));
  scatterTrees(group, hf, r, map, pines, 'pine');
  const bush = new T.IcosahedronGeometry(1, 0); bush.translate(0, 0.55, 0);
  inst(bush, G.windMatFor(0xffffff), place(1400, (x, z) => !inTown(x, z) && dry(x, z)), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.2, p[1]); const s = 0.4 + r() * 0.8; o.scale.set(s, s * 0.75, s); o.rotation.y = r() * 6.28; const L0 = LEAF[Math.floor(r() * 4)], v = 0.8 + r() * 0.3; c.setRGB(L0[0] * v, L0[1] * v, L0[2] * v); });
  inst(new T.DodecahedronGeometry(1, 0), new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), place(650, (x, z) => !inTown(x, z) && dry(x, z) && (hf(x, z) > 12 || x < -120)), (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) - 0.3, p[1]); const s = 0.6 + r() * r() * 3.6; o.scale.set(s * (0.8 + r() * 0.6), s * 0.6, s); o.rotation.set(r(), r() * 6.28, r() * 0.4); const v = 0.75 + r() * 0.3; c.setRGB(0.55 * v, 0.54 * v, 0.5 * v); }, true);
}

// ================= New York City =================
const inPark = (x, z) => (Math.abs(x) <= 47 && z > 23 && z < 99) || (Math.abs(x) <= 47 && z > -99 && z < -61) || (x < -16 && x > -150 && z < -190) || (z > 198);
function nycCol(x, z, h, sl, c) {
  const d = W.NYC_LANDD(x, z);
  let r = 0.42, g = 0.4, b = 0.36; const n = W.noise(x / 24, z / 24) * 0.04; r += n; g += n; b += n;
  if (inPark(x, z) || x > 236 || x < -268) { r = 0.36 + n; g = 0.48 + n; b = 0.24; }
  const shore = sat((d + 6) / 6); r = r * (1 - shore) + 0.36 * shore; g = g * (1 - shore) + 0.32 * shore; b = b * (1 - shore) + 0.26 * shore;
  for (const s of W.NYC_STREETS) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) { r = 0.46; g = 0.44; b = 0.41; break; }
  c.setRGB(r, g, b);
}
function nycSplat(x, z, h, sl, o) {
  const rock = sat((sl - 0.6) * 2) + (x < -16 && z < -190 ? sat((h - 2.6) / 2) : 0);
  let road = 0; for (const s of W.NYC_STREETS) if (x > s.x0 - 1 && x < s.x1 + 1 && z > s.z0 - 1 && z < s.z1 + 1) { road = 0.98; break; }
  const d = W.NYC_LANDD(x, z), green = inPark(x, z) || x > 236 || x < -268;
  const lot = !green && !road ? 0.9 : 0, shore = sat((d + 7) / 5);
  o[0] = sat(rock); o[1] = green && z < -190 ? 0.35 * (1 - road) : 0; o[2] = Math.max(lot * 0.8, shore) * (1 - road); o[3] = road;
  return 0.95 + W.noise(x / 80, z / 80) * 0.1;
}
function buildNYC(group, R) {
  const hf = R.height, r = D.rng(1626), map = 'nyc';
  G.STREETS.nyc = W.NYC_STREETS; G.SPLAT.nyc = nycSplat; G.ROADS.nyc = [];
  G.buildTerrainFor(hf, nycCol, group, R.buildings, 1e5, map);
  const b = new Painted(), glow = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) drawEast(B, b, glow, hf, r, lights, group);
  // the harbor and both rivers: one sheet of water under the island
  const sea = new T.Mesh(new T.PlaneGeometry(700, 700, 1, 1).rotateX(-Math.PI / 2), waterMat()); sea.position.y = W.NYC_WATER.y; sea.receiveShadow = true; group.add(sea);
  // timber decks on the North River piers, with pilings; ships tied up alongside
  for (let pz = -40; pz <= 190; pz += 26) { const sx = -W.NYC_HALF(pz); b.box(sx - 10, 0.75, pz, 22, 0.22, 6.6, 0x7a5e40); for (let k = 0; k < 6; k++) b.cyl(sx - 2 - k * 3.6, -0.8, pz + 3.4, 0.25, 3.2, 0x4a3a28, 6); }
  for (const pz of [-27, 25, 77, 129]) ship(b, -W.NYC_HALF(pz) - 12, pz, Math.PI / 2, W.NYC_WATER.y - 0.3, pz === 77 ? 'steamer' : 'sloop');
  ship(b, 196, 30, 0.1, W.NYC_WATER.y - 0.3, 'steamer'); ship(b, 40, 280, 1.2, W.NYC_WATER.y - 0.3, 'sloop'); ship(b, -120, 270, -0.5, W.NYC_WATER.y - 0.3, 'sloop');
  // the Brooklyn Bridge: granite towers with twin Gothic arches on their caissons, the anchorages, the first cables
  const TOW = [[178, 96], [218, 96]], ANC = [[132, 96], [252, 96]], th = 40;
  for (const [x, z] of TOW) { b.box(x, th / 2 - 1, z, 11, th, 7, 0xb4ac9c); b.box(x, th - 0.4, z, 12, 1.4, 8, 0xa49c8c); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.box(x + sx * 5.55, 21, z + sz * 1.75, 0.2, 18, 2.3, 0x2e2c2a); b.geo(HEMI, x + sx * 5.55, 30, z + sz * 1.75, 0.2, 1.4, 1.15, 0x2e2c2a); } b.box(x, 15, z, 11.2, 0.8, 7.2, 0xa49c8c); }
  for (const [x, z] of ANC) b.box(x, 7, z, 18, 14, 22, 0xa8a090);
  const cable = (x0, y0, x1, y1, sag, dz) => { const n = 18; let px = x0, py = y0; for (let i = 1; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t - sag * 4 * t * (1 - t), L = Math.hypot(x - px, y - py); b.box((x + px) / 2, (y + py) / 2, 96 + dz, L, 0.22, 0.22, 0x3a3a3e, 0, 0, Math.atan2(y - py, x - px)); px = x; py = y; } };
  for (const dz of [-2.6, 2.6]) { cable(ANC[0][0] + 8, 13, TOW[0][0], th, 3, dz); cable(TOW[0][0], th, TOW[1][0], th, 12, dz); cable(TOW[1][0], th, ANC[1][0] - 8, 13, 3, dz); }
  cable(TOW[0][0], th - 2, TOW[1][0], th - 2, 11, 0);   // the temporary footbridge
  // the Ninth Avenue El: iron columns, girders and a track up the west side, with a little steam train
  { const x = W.NYC_EL_X, y0 = 7; const cols = [];
    for (let z = -138; z <= 184; z += 10) for (const s of [-3.4, 3.4]) cols.push([x + s, z]);
    const inst = instancer(group), cg = new T.BoxGeometry(0.4, y0, 0.4); cg.translate(0, y0 / 2, 0);
    inst(cg, new T.MeshLambertMaterial({ color: 0xffffff }), cols, (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]), p[1]); c.setRGB(0.22, 0.24, 0.26); });
    for (const s of [-3.4, 3.4]) b.box(x + s, hf(x, 20) + y0 + 0.5, 23, 0.6, 1.0, 324, IRON);
    for (let z = -138; z <= 184; z += 2.4) b.box(x, hf(x, z) + y0 + 1.1, z, 7.4, 0.2, 0.5, 0x3a302a);
    for (const s of [-0.75, 0.75]) b.box(x + s, hf(x, 20) + y0 + 1.3, 23, 0.12, 0.14, 324, 0x5a5a60);
    const ty = hf(x, 40) + y0 + 1.3; b.box(x, ty + 1.2, 30, 2.4, 2.2, 5, 0x1e1e22); b.cyl(x, ty + 2.8, 31.5, 0.3, 1.4, 0x1e1e22, 6);
    for (let k = 0; k < 2; k++) { b.box(x, ty + 1.4, 36 + k * 7.2, 2.6, 2.6, 7, 0x6a3a22); for (let w = 0; w < 4; w++) for (const s of [-1, 1]) glow.box(x + s * 1.32, ty + 1.8, 33.8 + k * 7.2 + w * 1.5, 0.06, 0.8, 0.9, WIN); } }
  // Grand Central's rail yard: tracks running north out of the city
  for (const xt of [-12, -4, 4, 12]) rails(b, hf, [[xt, -200], [xt, -300]], 1.5);
  // City Hall Park: a fountain and paths; the Torch Arm in Madison Square; Trinity's churchyard; the Battery wall
  b.cyl(0, hf(0, 86) + 0.4, 86, 4, 0.8, 0xb0a898, 18); b.cyl(0, hf(0, 86) + 1.8, 86, 0.6, 2.8, 0xb0a898, 10);
  { const fw = new T.Mesh(new T.CircleGeometry(3.6, 18).rotateX(-Math.PI / 2), waterMat()); fw.position.set(0, hf(0, 86) + 0.7, 86); group.add(fw); }
  { const x = 14, z = -80, y = hf(x, z); b.box(x, y + 1.6, z, 5, 3.2, 5, 0xa8a090); b.cyl(x, y + 7, z, 1.1, 7.6, COPPERG, 10, 0.9); b.box(x, y + 11.4, z, 2.6, 1.6, 1.6, COPPERG);
    b.cyl(x, y + 12.6, z, 0.7, 1.8, COPPERG, 10, 1.1); b.cyl(x, y + 13.8, z, 1.8, 0.5, 0xb09040, 12); glow.box(x, y + 14.8, z, 1.4, 1.8, 1.4, 0xffc040); }
  for (let i = 0; i < 40; i++) { const x = -44 + r() * 34, z = 146 + r() * 30; if (W.blocked(x, z, 0.8, map)) continue; b.geo(STONE, x, hf(x, z) - 0.05, z, 1.15, 1.0 + r() * 0.4, 1, 0x8a8a82, 1.57 + (r() - 0.5) * 0.3); }
  for (let a = -1.2; a <= 1.2; a += 0.06) { const z = 236 + Math.cos(a) * 18, x = Math.sin(a) * 72; if (W.NYC_LANDD(x, z) < 1) b.box(x, hf(x, z) + 0.5, z, 4.4, 1.0, 0.6, 0x8a8478, a); }
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  // gas lamps along Broadway, Wall Street, the parks
  const lp = []; for (let z = -136; z <= 196; z += 16) for (const x of [-8.5, 8.5]) if (!(z > 44 && z < 96)) lp.push([x, z]);
  for (let x = -110; x <= 110; x += 18) lp.push([x, 135]); for (let x = -40; x <= 40; x += 20) for (const z of [26, 96]) lp.push([x, z]);
  lamps(group, hf, lp);
  // trees: elms in the parks and the Battery, the wild Ramble in Central Park, Brooklyn's gardens
  const place = placer(r, hf, map), land = (x, z) => W.NYC_LANDD(x, z) < -3;
  const parks = place(900, (x, z) => land(x, z) && inPark(x, z) && !W.blocked(x, z, 2, map) && !(Math.abs(x) < 8) && Math.hypot(x, z - 86) > 7 && Math.hypot(x - 14, z + 80) > 6 && Math.hypot(x + 36, z - 228) > 18);
  scatterTrees(group, hf, r, map, parks.filter(p => p[1] > -190), 'elm');
  scatterTrees(group, hf, r, map, parks.filter(p => p[1] <= -190), 'oak', true);
  scatterTrees(group, hf, r, map, place(260, (x, z) => land(x, z) && (x > 240 || x < -272)), 'oak', true);
  scatterTrees(group, hf, r, map, place(80, (x, z) => land(x, z) && x < -16 && z < -200 && W.nycHeight(x, z) > 2.5), 'pine');
  const inst = instancer(group);
  inst(new T.DodecahedronGeometry(1, 0), new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), place(160, (x, z) => land(x, z) && x < -16 && z < -190 && W.nycHeight(x, z) > 2.2), (o, p, c) => {
    o.position.set(p[0], hf(p[0], p[1]) - 0.4, p[1]); const s = 1 + r() * 2.4; o.scale.set(s * 1.4, s * 0.5, s); o.rotation.set(r() * 0.3, r() * 6.28, r() * 0.3); const v = 0.7 + r() * 0.2; c.setRGB(0.44 * v, 0.44 * v, 0.46 * v); }, true);
}
G.regionStyles.hudson = buildHudson; G.regionStyles.nyc = buildNYC;
G.rx.kinds = G.rx.kinds || {};
G.rx.east = { drawEast, roofAt, GABLE, GAMBREL, CONE8, CONE4, HEMI, treeGeos, scatterTrees, rails, ribbon, waterMat, lamps, ship, LEAF, WIN, IRON, SLATE, SHINGLE, WOODD, MARBLE };
G.rx.kit = { Painted, tinted, tris, tbox, rod, loc, hash, barrel, crate, bale, fence, telegraph, wheel, sign, trimRoof, STONE, boat, cannon, lighthouse, swampGeos, swampMat };

// ---------------- quest pickups ----------------
const PICK = { cargo: 1, register: 1, flagon: 1, schoolbook: 1, plaque: 1, bridgenote: 1 };
const baseModel = G.makeModel;
G.makeModel = function (info) {
  if (info.k === 'm' && D.MOBS[info.ty] && D.MOBS[info.ty].headless) {   // the Horseman: no head, a burning jack-o'-lantern in his hand
    const m = baseModel(info), L = m.userData.body && m.userData.body.userData.rig;
    if (L && L.head) { L.head.visible = false;
      if (G.horsemanGear) { G.horsemanGear(L); return m; }
      const pk = new T.Mesh(new T.SphereGeometry(0.28, 10, 8), new T.MeshLambertMaterial({ color: 0xff7a10, emissive: 0xff5a00, emissiveIntensity: 0.8 })); pk.scale.y = 0.85; pk.position.set(0, -0.95, 0.12);
      if (L.armR) L.armR.add(pk); const st = new T.Mesh(new T.BoxGeometry(0.06, 0.12, 0.06), new T.MeshLambertMaterial({ color: 0x3a5a20 })); st.position.y = 0.26; pk.add(st);
      const cape = new T.Mesh(new T.BoxGeometry(0.9, 1.2, 0.06), new T.MeshLambertMaterial({ color: 0x0a0a0e })); cape.position.set(0, 0.25, -0.26); L.torso.add(cape); }
    return m;
  }
  if (info.k !== 'o' || !PICK[info.ty]) return baseModel(info);
  const g = new T.Group(), L = (c, e) => new T.MeshLambertMaterial(Object.assign({ color: c }, e ? { emissive: e } : {}));
  if (info.ty === 'cargo') { const k = new Painted(); crate(k, 0, 0.36, 0, 0.9, 0.72, 0.7, 0xa8804c, 0.4); const c = k.mesh(); c.castShadow = true; g.add(c); g.userData.h = 1; }
  else if (info.ty === 'flagon') { const c = new T.Mesh(new T.CylinderGeometry(0.16, 0.2, 0.45, 10), L(0x9a9aa0, 0x202024)); c.position.y = 0.23; g.add(c); const lid = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 0.05, 10), L(0x8a8a90)); lid.position.y = 0.47; g.add(lid); g.userData.h = 0.8; }
  else if (info.ty === 'plaque') { const p = new T.Mesh(new T.BoxGeometry(0.1, 0.9, 1.3), L(0xb08a3a, 0x302010)); p.position.y = 1.0; g.add(p); const post = new T.Mesh(new T.BoxGeometry(0.3, 0.6, 0.3), L(0x8a8478)); post.position.y = 0.3; g.add(post); g.userData.h = 1.6; }
  else { const stand = info.ty === 'register' || info.ty === 'bridgenote'; if (stand) { const s = new T.Mesh(new T.CylinderGeometry(0.06, 0.12, 1.0, 6), L(0x5a3a22)); s.position.y = 0.5; g.add(s); }
    const bk = new T.Mesh(new T.BoxGeometry(0.5, 0.1, 0.36), L(info.ty === 'schoolbook' ? 0x5a2a1a : 0x2a3a5a)); bk.position.y = stand ? 1.05 : 0.06; bk.rotation.y = 0.3; if (stand) bk.rotation.x = -0.4; g.add(bk);
    const pg = new T.Mesh(new T.BoxGeometry(0.46, 0.04, 0.32), L(0xf0e8d0)); pg.position.y = stand ? 1.11 : 0.12; pg.rotation.copy(bk.rotation); g.add(pg); g.userData.h = stand ? 1.4 : 0.6; }
  g.userData.obj = true; g.userData.spin = 0;
  return g;
};
})();
