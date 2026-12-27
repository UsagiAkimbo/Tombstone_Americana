// TOMBSTONE: AMERICANA - 0.74: what you see of the walk-in rooms (shared/walkins.js). Two jobs:
// 1. When a region is built, its exteriors are opened: the doorway is cut out of the walls, painted door and porch posts
//    in front of it, and the inside of the building is cleared. A frame, threshold and steps go round each doorway (one
//    mesh per map) with a dark pane in it until the room itself is drawn (one instanced mesh per map).
// 2. A room is built only when you come near, from the same data the collision uses, and thrown away when you have moved
//    on. It is at most four draws: walls and furniture (one painted texture; a single texel of it keeps furniture plain
//    colour), floor, lamp glow and pictures. Materials are shared by every room. No new lights: the pool that follows you
//    indoors (js/town-gfx.js) lights these rooms from their lamps.
'use strict';
(() => {
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.Builder || !G.interiorKit || !WWW.WALKINS) return;
const T = THREE, D = WWD, W = WWW;
const WALL = 0.3, KEEP = 14, BUILD = 26, SHOW = 15;

// ---------------- remember what each merged mesh was made of ----------------
{
  let deep = 0;
  const wrap = (proto) => {
    if (!proto || !Object.prototype.hasOwnProperty.call(proto, 'add')) return;
    const add = proto.add;
    proto.add = function (...a) {
      const from = this.pos.length / 3; deep++;
      try { return add.apply(this, a); }
      finally { if (!--deep && this.pos.length / 3 > from) (this.parts || (this.parts = [])).push(from); }
    };
  };
  const protos = [G.Builder.prototype, G.Builder.Pen && G.Builder.Pen.prototype, G.rx && G.rx.kit && G.rx.kit.Painted && G.rx.kit.Painted.prototype];
  protos.forEach(wrap);
  const mesh = G.Builder.prototype.mesh;
  G.Builder.prototype.mesh = function (...a) { const m = mesh.apply(this, a); if (this.parts) m.geometry.userData.parts = this.parts.slice(); return m; };
}

// ---------------- cutting boxes out of a mesh ----------------
const NAMES = ['position', 'normal', 'color', 'uv'];
// a triangle's corners are flat arrays of every attribute, the position first
const lerp = (a, b, t) => { const o = new Array(a.length); for (let i = 0; i < a.length; i++) o[i] = a[i] + (b[i] - a[i]) * t; return o; };
function split(poly, axis, at, keepBelow) {   // [the part outside this face of the box, the part on the box's side]
  const out = [], inn = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const da = keepBelow ? a[axis] - at : at - a[axis], db = keepBelow ? b[axis] - at : at - b[axis];
    (da <= 0 ? out : inn).push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const p = lerp(a, b, da / (da - db)); out.push(p); inn.push(p); }
  }
  return [out, inn];
}
function subtract(poly, box, emit) {
  let rest = poly;
  for (let axis = 0; axis < 3; axis++) for (const [at, below] of [[box[axis], true], [box[axis + 3], false]]) {
    const [out, inn] = split(rest, axis, at, below);
    if (out.length >= 3) emit(out);
    rest = inn; if (rest.length < 3) return;
  }
}
const overlaps = (a, b) => a[0] < b[3] && a[3] > b[0] && a[1] < b[4] && a[4] > b[1] && a[2] < b[5] && a[5] > b[2];
function boundsOf(p, i0, i1) {
  const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
  for (let i = i0; i < i1; i++) for (let k = 0; k < 3; k++) { const v = p[i * 3 + k]; if (v < b[k]) b[k] = v; if (v > b[k + 3]) b[k + 3] = v; }
  return b;
}
// cut boxes [x0,y0,z0,x1,y1,z1] (in the mesh's own space) out of a non-indexed geometry; small whole pieces (a post, a
// barrel, a door leaf) standing in a doorway go altogether
function carve(geo, boxes, doorways) {
  const attrs = NAMES.filter(n => geo.attributes[n]), size = attrs.map(n => geo.attributes[n].itemSize), arr = attrs.map(n => geo.attributes[n].array);
  const count = geo.attributes.position.count, pos = arr[0];
  const parts = geo.userData.parts || [0];
  const out = attrs.map(() => []);
  let changed = false;
  const vert = (i) => { const v = []; attrs.forEach((_, a) => { for (let k = 0; k < size[a]; k++) v.push(arr[a][i * size[a] + k]); }); return v; };
  const push = (v) => { let o = 0; attrs.forEach((_, a) => { for (let k = 0; k < size[a]; k++) out[a].push(v[o++]); }); };
  const copy = (i0, n) => { for (let a = 0; a < attrs.length; a++) for (let j = i0 * size[a]; j < (i0 + n) * size[a]; j++) out[a].push(arr[a][j]); };
  const newParts = [];
  for (let q = 0; q < parts.length; q++) {
    const i0 = q ? parts[q] : 0, i1 = q + 1 < parts.length ? parts[q + 1] : count;
    const bb = boundsOf(pos, i0, i1), hits = boxes.filter(b => overlaps(bb, b));
    newParts.push(out[0].length / 3);
    if (!hits.length) { copy(i0, i1 - i0); continue; }
    if (geo.userData.parts && bb[3] - bb[0] <= 2.4 && bb[5] - bb[2] <= 2.4 && hits.some(b => doorways.has(b))) { changed = true; continue; }
    for (let i = i0; i + 2 < i1; i += 3) {
      const tb = boundsOf(pos, i, i + 3);
      let polys = null;
      for (const b of hits) {
        if (!(tb[0] < b[3] && tb[3] > b[0] && tb[1] < b[4] && tb[4] > b[1] && tb[2] < b[5] && tb[5] > b[2])) continue;
        if (!polys) polys = [[vert(i), vert(i + 1), vert(i + 2)]];
        const next = [];
        for (const p of polys) subtract(p, b, (r) => next.push(r));
        polys = next;
      }
      if (!polys) { copy(i, 3); continue; }
      changed = true;
      for (const p of polys) for (let k = 1; k + 1 < p.length; k++) { push(p[0]); push(p[k]); push(p[k + 1]); }
    }
  }
  if (!changed) return false;
  attrs.forEach((n, a) => geo.setAttribute(n, new T.Float32BufferAttribute(out[a], size[a])));
  if (geo.userData.parts) geo.userData.parts = newParts;
  geo.computeBoundingSphere(); geo.computeBoundingBox();
  return true;
}

// ---------------- opening a region's buildings ----------------
const boxOf = (B, u0, v0, u1, v1, y0, y1) => { const a = B.lw(u0, v0), b = B.lw(u1, v1); return [Math.min(a[0], b[0]), y0, Math.min(a[1], b[1]), Math.max(a[0], b[0]), y1, Math.max(a[1], b[1])]; };
const LINED = new Set(['church', 'dutchchurch', 'trinity', 'cathedral1', 'castle', 'redcastle', 'ironworks', 'gothcap']);   // the way in runs through solid masonry
const opened = {}, frames = {}, fills = {};
const fillMat = new T.MeshBasicMaterial({ color: 0x150d08 });
function open(map) {
  if (opened[map] || !W.WALKINS[map] || !D.REGIONS[map]) return;
  opened[map] = true;
  const t0 = performance.now(), list = W.WALKINS[map], group = G.mapGroup(map);
  const boxes = [], doorways = new Set();
  for (const B of list) {
    const { lx, w, h } = B.door;
    boxes.push(boxOf(B, -B.iw / 2 - 0.12, -0.02, B.iw / 2 + 0.12, B.idp + 0.12, B.floorY - 0.02, B.floorY + B.ceil + 0.05));
    const d = boxOf(B, lx - w / 2, -(WALL + B.fi + Math.max(3.8, B.flat + 0.6)), lx + w / 2, 0.02, B.floorY + 0.02, B.floorY + h);
    boxes.push(d); doorways.add(d);
  }
  group.updateMatrixWorld(true);
  const meshes = [], inst = [];
  group.traverse(o => { if (o.isInstancedMesh) inst.push(o); else if (o.isMesh && !o.isSkinnedMesh && o.geometry.userData.parts) meshes.push(o); });
  for (const m of meshes) {
    const e = m.matrixWorld.elements;
    if (Math.abs(e[0] - 1) > 1e-4 || Math.abs(e[5] - 1) > 1e-4 || Math.abs(e[10] - 1) > 1e-4) continue;   // region scenery is built in world space
    const dx = e[12], dy = e[13], dz = e[14];
    const local = boxes.map(b => [b[0] - dx, b[1] - dy, b[2] - dz, b[3] - dx, b[4] - dy, b[5] - dz]);
    const ways = new Set(local.filter((_, i) => doorways.has(boxes[i])));
    carve(m.geometry, local, ways);
  }
  // nothing instanced (scrub, rocks, palms) grows indoors or across a doorstep
  const m4 = new T.Matrix4(), gone = new T.Matrix4().makeScale(0, 0, 0), p = new T.Vector3();
  for (const im of inst) {
    let hit = false;
    for (let i = 0; i < im.count; i++) {
      im.getMatrixAt(i, m4); p.setFromMatrixPosition(m4).applyMatrix4(im.matrixWorld);
      if (list.some(B => (p.x > B.x0 - 0.3 && p.x < B.x1 + 0.3 && p.z > B.z0 - 0.3 && p.z < B.z1 + 0.3 && p.y > B.gy - 2 && p.y < B.floorY + B.ceil) || (p.x > B.porch.x0 && p.x < B.porch.x1 && p.z > B.porch.z0 && p.z < B.porch.z1 && p.y < B.floorY + 2))) { im.setMatrixAt(i, gone); hit = true; }
    }
    if (hit) im.instanceMatrix.needsUpdate = true;
  }
  clearTrees(group, list);
  group.add(frames[map] = doorFrames(map, list));
  // the dark beyond each doorway, until the room is there
  const fill = new T.InstancedMesh(new T.PlaneGeometry(1, 1), fillMat, list.length), o = new T.Object3D();
  list.forEach((B, i) => {
    const [x, z] = B.lw(B.door.lx, 0.05);
    o.position.set(x, B.floorY + B.door.h / 2, z); o.rotation.set(0, Math.atan2(B.nx, B.nz), 0); o.scale.set(B.door.w, B.door.h, 1); o.updateMatrix();
    fill.setMatrixAt(i, o.matrix); B.fillAt = o.matrix.clone();
  });
  fill.name = 'walkins:fill'; fill.userData.fill = true; fill.userData.noDetail = true; fill.computeBoundingSphere();
  group.add(fills[map] = fill);
  G.walkins.cutMs = (G.walkins.cutMs || 0) + Math.round(performance.now() - t0);
}
// the ten yards in front of a door, where no tree may stand
function inWay(B, x, z) { const [u, v] = B.local(x, z), o = -v - (WALL + B.fi); return o > -0.5 && o < 10 && Math.abs(u - B.door.lx) < B.door.w / 2 + 2.5; }
// a tree goes if it stands against a building or before its door, or if any of its branches come into the room
// (live oaks reach a long way)
function clearTrees(group, list) {
  const m = new T.Matrix4(), box = new T.Box3(), tri = new T.Triangle(), rooms = list.map(B => new T.Box3(new T.Vector3(B.inner.x0 - 0.1, B.floorY - 0.1, B.inner.z0 - 0.1), new T.Vector3(B.inner.x1 + 0.1, B.floorY + B.ceil + 0.1, B.inner.z1 + 0.1)));
  const reaches = (geo, B, room) => {
    if (!geo.boundingBox) geo.computeBoundingBox();
    if (!box.copy(geo.boundingBox).applyMatrix4(m).intersectsBox(room)) return false;
    const p = geo.attributes.position, ix = geo.index, n = ix ? ix.count : p.count;
    for (let i = 0; i < n; i += 3) {
      for (const [k, v] of [tri.a, tri.b, tri.c].entries()) v.fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(m);
      if (room.intersectsTriangle(tri)) return true;
    }
    return false;
  };
  for (const S of G.treeSets || []) {
    if (S.group !== group) continue;
    for (const E of S.parts) for (let i = 0; i < E.n; i++) {
      const x = E.pos[i * 2], z = E.pos[i * 2 + 1];
      const out = list.some((B, q) => {
        if (Math.abs(x - B.cx) > B.w / 2 + 20 || Math.abs(z - B.cz) > B.d / 2 + 20) return false;
        if ((x > B.x0 - 3 && x < B.x1 + 3 && z > B.z0 - 3 && z < B.z1 + 3) || inWay(B, x, z)) return true;
        m.fromArray(E.mats, i * 16);
        return reaches(E.m0.geometry, B, rooms[q]) || reaches(E.m1.geometry, B, rooms[q]);
      });
      if (!out) continue;
      m.makeScale(0, 0, 0).setPosition(x, -50, z);
      m.toArray(E.mats, i * 16); m.toArray(E.m1.instanceMatrix.array, i * 16);
    }
    S.cx = 1e9; S.t = -1e9;
  }
}
// jambs, lintel, threshold and the steps up from the street, one painted mesh for the map
function doorFrames(map, list) {
  const b = new G.Builder(), WOOD = 0x5a3a22, DARK = 0x33231a, STONE = 0x8a8074;
  for (const B of list) {
    const { lx, w, h } = B.door, out = WALL + B.fi, hf = W.HEIGHT[map];
    const bx = (u0, v0, u1, v1, y0, y1, col) => { const q = boxOf(B, u0, v0, u1, v1, y0, y1); b.box((q[0] + q[3]) / 2, (y0 + y1) / 2, (q[2] + q[5]) / 2, q[3] - q[0], y1 - y0, q[5] - q[2], col); };
    const deep = LINED.has(B.kind) && B.frontDrawn ? out : 0.36, y = B.floorY;
    for (const s of [-1, 1]) {
      const u = lx + s * (w / 2 + 0.11);
      bx(u - 0.11, -out - 0.1, u + 0.11, -out + 0.12, y - 0.3, y + h + 0.2, WOOD);      // the frame on the face of the wall
      bx(u - 0.11, -out + 0.1, u + 0.11, -out + deep, y - 0.3, y + h + 0.05, B.fi > 1 && deep > 1 ? STONE : DARK);   // and the reveal through it
    }
    bx(lx - w / 2 - 0.3, -out - 0.14, lx + w / 2 + 0.3, -out + 0.12, y + h, y + h + 0.28, WOOD);
    bx(lx - w / 2, -out + 0.1, lx + w / 2, -out + deep, y + h, y + h + 0.14, DARK);
    bx(lx - w / 2 - 0.1, -out - 0.12, lx + w / 2 + 0.1, 0.02, y - 0.35, y + 0.005, 0x6a5038);   // threshold and passage floor
    // the step or steps: a platform and treads where the floor stands above the street
    const at = (o) => { const p = B.lw(lx, -(out + o)); return hf(p[0], p[1]); };
    const rise = y - Math.min(at(B.flat + B.ramp), at(0.5));
    if (rise > 0.12) {
      const n = Math.max(1, Math.min(14, Math.ceil(rise / 0.24))), hw = w / 2 + 0.45;
      bx(lx - hw, -(out + B.flat), lx + hw, -out, Math.min(y - 0.12, at(B.flat) - 0.2), y - 0.004, B.flat > 2 ? STONE : 0x7a5a3a);
      for (let i = 0; i < n; i++) {
        const v0 = B.flat + B.ramp * i / n, v1 = B.flat + B.ramp * (i + 1) / n, top = y - rise * (i + 0.5) / n;
        if (top - at(v1) > 0.02) bx(lx - hw, -(out + v1), lx + hw, -(out + v0), at(v1) - 0.25, top, i % 2 ? 0x6a4c32 : 0x7a5a3a);
      }
    }
  }
  const m = b.mesh(G.walkins.frameMat || (G.walkins.frameMat = new T.MeshLambertMaterial({ vertexColors: true })));
  m.name = 'walkins:frames'; m.castShadow = false; m.receiveShadow = true;
  return m;
}

// ---------------- the looks of a room ----------------
const hashStr = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
// [wall texture, wall colours], floor colours, trim, and what hangs on the walls, by region
const REGION = {
  desert: { walls: [['adobe', 0xd8b088], ['adobe', 0xc89a70], ['boards', 0xa87a50], ['plaster', 0xd8c4a0]], floor: 0x8a6a48, trim: 0x8a4a2a, wain: 0x6a3a22, decor: ['poster', 'lamp', 'picture', 'trophy', 'clock'], style: 'adobe', rug: [0x8a2a1a, 0x9a6a34] },
  north: { walls: [['boards', 0xa8845a], ['boards', 0x8a6a48], ['wallpaper', 0x9a7a5a], ['stone', 0xa8a090]], floor: 0x8a7256, trim: 0x8a6a42, wain: 0x4a3020, decor: ['trophy', 'lamp', 'picture', 'clock', 'map'], style: 'log', rug: [0x5a1e1a, 0x24402e] },
  city: { walls: [['wallpaper', 0x8a4a44], ['wallpaper', 0x4a6a58], ['wallpaper', 0x9a8460], ['brick', 0xb08474], ['plaster', 0xc8c0a8]], floor: 0x74645a, trim: 0xb89040, wain: 0x3a2014, decor: ['picture', 'lamp', 'clock', 'mirror', 'poster', 'map'], style: 'opera', rug: [0x5a1420, 0x8a6a30] },
  south: { walls: [['plaster', 0xd8c8a0], ['plaster', 0xa8b8a0], ['boards', 0xb89878], ['wallpaper', 0xa88a70], ['plaster', 0xc8a080]], floor: 0x8a6e50, trim: 0x2e5a4a, wain: 0x4a5a48, decor: ['shutter', 'picture', 'lamp', 'clock', 'poster'], style: 'nola', rug: [0x22404e, 0x8a7a4a] },
  war: { walls: [['brick', 0x8a8480], ['boards', 0x8a8478], ['plaster', 0xb8b0a0], ['stone', 0x9a948a]], floor: 0x74685a, trim: 0x8a867a, wain: 0x3e4248, decor: ['map', 'lamp', 'picture', 'poster', 'clock'], style: 'fort', rug: [0x1e2c4a, 0x5a5a58] },
};
const REGION_OF = { phoenix: 'desert', tombstone: 'desert', deathvalley: 'desert', comstock: 'desert', hudson: 'city', nyc: 'city', chicago: 'city', bowery: 'city', minneapolis: 'north', minnesota: 'north', boundary: 'north', lakeshore: 'north', prairie: 'north', redriver: 'north', mammoth: 'north',
  bayou: 'south', nola: 'south', atchafalaya: 'south', okefenokee: 'south', savannah: 'south', seaislands: 'south', delta: 'south', altamaha: 'south', georgia: 'south', littleegypt: 'south', pines: 'south', gettysburg: 'war', washington: 'war', wilderness: 'war', richmond: 'war' };
// some kinds of room want their own walls whatever the region
const WALLS_FOR = { 'Smithy': ['brick', 'stone'], 'Stable': ['boards'], 'Works': ['brick', 'boards'], 'Fort': ['stone', 'brick'], 'Trade hall': ['brick', 'boards'], 'Workshop': ['boards'], 'Trading post': ['boards'], 'Bank': ['wallpaper', 'plaster'], 'Church': ['plaster', 'boards', 'stone'], 'Doctor\'s office': ['plaster', 'wallpaper'], 'Barber and baths': ['plaster'] };

const lin = (hex) => new T.Color(hex);
let K = null, TEX = null;
const MATS = {};
function textured(name) {
  if (MATS[name]) return MATS[name];
  const t = TEX[name];
  const m = new T.MeshLambertMaterial({ vertexColors: true, map: t.t, emissive: 0xffffff, emissiveMap: t.t, emissiveIntensity: 0.012 * t.gain });
  m.color.setScalar(t.gain); m.name = 'walkins:' + name;
  return (MATS[name] = m);
}
let glowMat = null, picMat = null;

// a flat rectangle with its own corners and texture coordinates, wound to face n
function quad(out, c, n, uv, col) {
  const e1 = [c[1][0] - c[0][0], c[1][1] - c[0][1], c[1][2] - c[0][2]], e2 = [c[2][0] - c[0][0], c[2][1] - c[0][1], c[2][2] - c[0][2]];
  const facing = (e1[1] * e2[2] - e1[2] * e2[1]) * n[0] + (e1[2] * e2[0] - e1[0] * e2[2]) * n[1] + (e1[0] * e2[1] - e1[1] * e2[0]) * n[2];
  const order = facing > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
  for (const i of order) { out.pos.push(...c[i]); out.nor.push(...n); out.uv.push(...uv[i]); const k = typeof col === 'function' ? col(c[i][1]) : col; out.col.push(k.r, k.g, k.b); }
}
const meshOf = (parts, mat) => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(parts.pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(parts.nor, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(parts.uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(parts.col, 3));
  g.computeBoundingSphere();
  const m = new T.Mesh(g, mat); m.receiveShadow = false; m.userData.noDetail = true; return m;
};

// ---------------- the furniture this file adds to the kit ----------------
const WOOD = 0x8a5a30, DARK = 0x4a2c18, BRASS = 0xc89a40, IRON = 0x33333a, FLAME = 0xffd080, PAPER = 0xe8dcc0, STONE = 0x8a8278;
const GOODS = [0x8a2a20, 0x2a5a4a, 0xc89a40, 0xd8ccb0, 0x3a4a6a, 0x7a5a30];
function more(f, gl, k, r, H, style) {
  const { box, tube } = k, pick = (a) => a[Math.floor(r() * a.length)];
  const lathe = (F, u, y, v, pts, seg, col) => { const p = F.P(u, y, v); f.lathe(p[0], p[1], p[2], pts, seg, col); };
  const flame = (F, u, y, v, s) => { const p = F.P(u, y, v); gl.lathe(p[0], p[1], p[2], [[0.06 * s, 0], [0.1 * s, 0.12 * s], [0.01, 0.34 * s]], 4, FLAME); };
  const lamp = (F, u, y, v) => { tube(F, [u, y, v], [u, y + 0.2, v], 0.16, 0.1, BRASS, 6, true); flame(F, u, y + 0.22, v, 1.2); };
  const legs = (F, u, v, w, d, h) => { for (const s of [-1, 1]) for (const t of [-1, 1]) box(F, u + s * (w / 2 - 0.1), h / 2, v + t * (d / 2 - 0.1), 0.14, h, 0.14, DARK); };
  const paper = (F, u, y, v) => box(F, u, y, v, 0.5, 0.03, 0.36, PAPER);
  return {
    bureau(F) { box(F, 0, 1.34, 0.75, 3.3, 0.16, 1.45, DARK); for (const s of [-1.15, 1.15]) box(F, s, 0.64, 0.75, 0.8, 1.26, 1.25, WOOD); box(F, 0, 0.8, 1.32, 1.5, 0.9, 0.08, WOOD); paper(F, -0.4, 1.44, 0.7); paper(F, 0.3, 1.45, 0.9); box(F, -1.1, 1.55, 0.7, 0.5, 0.26, 0.4, 0x6a2018); lamp(F, 1.2, 1.42, 0.6); },
    teller(F) { box(F, 0, 0.8, 0.65, 4.5, 1.6, 0.9, DARK); box(F, 0, 1.66, 0.65, 4.6, 0.14, 1.2, WOOD); for (let u = -2.2; u <= 2.21; u += 0.3) tube(F, [u, 1.72, 0.8], [u, 3.0, 0.8], 0.028, 0.028, BRASS, 3); box(F, 0, 3.06, 0.8, 4.6, 0.14, 0.18, BRASS); for (const s of [-1.3, 0.4]) paper(F, s, 1.75, 0.4); lamp(F, 1.8, 1.73, 0.4); },
    ticket(F) { box(F, 0, 0.8, 0.65, 4.1, 1.6, 0.9, WOOD); box(F, 0, 1.66, 0.65, 4.2, 0.14, 1.2, DARK); for (const s of [-2, -0.7, 0.7, 2]) box(F, s, 2.4, 0.7, 0.14, 1.4, 0.14, DARK); box(F, 0, 3.15, 0.7, 4.2, 0.5, 0.2, DARK); box(F, 0, 3.15, 0.82, 3.0, 0.3, 0.04, PAPER); paper(F, -1.3, 1.75, 0.5); lamp(F, 1.4, 1.73, 0.5); },
    bar(F) { box(F, 0, 0.85, 0.65, 4.4, 1.7, 0.9, WOOD); box(F, 0, 1.76, 0.7, 4.6, 0.16, 1.3, DARK); for (let u = -1.5; u <= 1.6; u += 1.5) box(F, u, 0.9, 1.13, 1.05, 1.0, 0.06, DARK); tube(F, [-2.2, 0.3, 1.3], [2.2, 0.3, 1.3], 0.06, 0.06, BRASS, 5); for (let i = 0; i < 4; i++) { const u = -1.6 + i; tube(F, [u, 1.85, 0.7], [u, 2.15, 0.7], 0.1, 0.12, i % 2 ? 0xb8d0d8 : 0x8a5a20, 5, true); } lamp(F, 2, 1.85, 0.5); },
    workbench(F) { box(F, 0, 1.3, 0.75, 3.9, 0.22, 1.4, 0xa07848); legs(F, 0, 0.75, 3.8, 1.3, 1.2); box(F, 0, 0.45, 0.75, 3.6, 0.12, 1.1, DARK); box(F, -1.4, 1.55, 0.9, 0.3, 0.3, 0.5, IRON); tube(F, [-1.4, 1.55, 1.15], [-1.4, 1.55, 1.45], 0.05, 0.05, IRON, 4); for (const [u, c] of [[-0.4, IRON], [0.3, BRASS], [1.0, IRON]]) tube(F, [u, 1.46, 0.6], [u + 0.45, 1.46, 0.95], 0.05, 0.05, c, 4); box(F, 1.55, 1.62, 0.5, 0.5, 0.45, 0.5, pick(GOODS)); },
    anvil(F) { box(F, 0, 0.45, 0.7, 0.9, 0.9, 0.9, 0x6a4628); box(F, 0, 1.05, 0.7, 0.55, 0.3, 0.5, IRON); box(F, 0, 1.35, 0.7, 1.5, 0.3, 0.6, 0x4a4a54); tube(F, [0.72, 1.36, 0.7], [1.08, 1.4, 0.7], 0.14, 0.02, 0x4a4a54, 5); tube(F, [-0.3, 1.52, 0.55], [0.4, 1.55, 0.95], 0.05, 0.05, WOOD, 4); box(F, 0.42, 1.6, 0.96, 0.24, 0.2, 0.3, IRON); },
    forge(F) { box(F, 0, 0.6, 1.0, 3.0, 1.2, 1.9, 0x8a4a34); box(F, 0, 1.25, 1.1, 2.2, 0.14, 1.3, 0x1a1210); for (let i = 0; i < 9; i++) { const p = F.P(-0.8 + r() * 1.6, 1.36, 0.7 + r() * 0.8); gl.box(p[0], p[1], p[2], 0.22, 0.1, 0.22, r() < 0.5 ? 0xff6a20 : 0xffb040); } flame(F, -0.2, 1.4, 1.0, 1.8); flame(F, 0.35, 1.4, 1.2, 1.3); box(F, 0, 3.0, 0.6, 2.6, 0.9, 1.2, 0x6a3a2a); box(F, 0, (3.4 + H) / 2, 0.45, 1.1, Math.max(0.1, H - 3.4), 0.8, 0x7a4432); for (const s of [-1.4, 1.4]) box(F, s, 1.9, 0.25, 0.3, 1.4, 0.4, 0x8a4a34); },
    trough(F) { box(F, 0, 0.55, 0.55, 2.7, 0.7, 0.95, WOOD); box(F, 0, 0.92, 0.55, 2.45, 0.04, 0.7, 0x3a5a6a); for (const s of [-1, 1]) box(F, s, 0.1, 0.55, 0.2, 0.2, 1.0, DARK); tube(F, [1.0, 0.9, 0.3], [1.0, 1.7, 0.3], 0.07, 0.07, IRON, 5); tube(F, [1.0, 1.7, 0.3], [0.7, 1.6, 0.55], 0.05, 0.05, IRON, 4); },
    toolrack(F) { box(F, 0, 2.2, 0.07, 3.2, 1.9, 0.1, 0x6a4a2c); for (let u = -1.35; u <= 1.4; u += 0.45) { const h = 0.7 + r() * 0.7; tube(F, [u, 2.9 - h, 0.22], [u, 2.9, 0.18], 0.04, 0.04, r() < 0.5 ? WOOD : IRON, 4); box(F, u, 2.9 - h, 0.24, 0.26, 0.16 + r() * 0.2, 0.1, IRON); } box(F, 0, 0.55, 0.3, 3.0, 0.14, 0.5, DARK); for (const u of [-1, 0.2, 1.1]) lathe(F, u, 0.62, 0.3, [[0.18, 0], [0.24, 0.35]], 7, IRON); },
    stall(F) { for (const y of [0.7, 1.35, 2.0]) box(F, 0, y, 1.8, 0.14, 0.24, 3.5, WOOD); for (const v of [0.15, 1.8, 3.5]) box(F, 0, 1.2, v, 0.26, 2.4, 0.22, DARK); },
    hay(F) { for (const [u, y, v] of [[-0.55, 0.42, 0.75], [0.6, 0.42, 0.7], [0, 1.2, 0.7]]) { box(F, u, y, v, 1.1, 0.78, 1.05, 0xc8a850); for (const s of [-0.3, 0.3]) box(F, u + s, y, v, 0.07, 0.8, 1.07, 0x6a5030); } for (let i = 0; i < 12; i++) box(F, (r() - 0.5) * 2.2, 0.04, 0.6 + r() * 1.1, 0.4, 0.05, 0.08, 0xd8c070); },
    saddles(F) { for (const u of [-0.85, 0.85]) { tube(F, [u, 1.5, 0.15], [u, 1.5, 1.25], 0.09, 0.09, DARK, 5); box(F, u, 1.72, 0.75, 0.75, 0.28, 0.85, 0x7a4424); box(F, u, 1.95, 1.05, 0.35, 0.25, 0.25, 0x6a3a1e); for (const s of [-0.42, 0.42]) { box(F, u + s, 1.3, 0.75, 0.08, 0.75, 0.55, 0x6a3a1e); box(F, u + s, 0.82, 0.75, 0.1, 0.22, 0.24, IRON); } } lathe(F, 0, 2.5, 0.2, [[0.32, 0], [0.34, 0.08]], 10, 0xb89a68); },
    pew(F) { box(F, 0, 0.6, 0.55, 3.5, 0.14, 0.75, WOOD); box(F, 0, 1.15, 0.12, 3.5, 0.9, 0.12, WOOD); for (const s of [-1.72, 1.72]) box(F, s, 0.75, 0.5, 0.14, 1.5, 0.95, DARK); },
    altar(F) { box(F, 0, 0.14, 0.7, 3.4, 0.28, 1.4, STONE); box(F, 0, 0.95, 0.55, 2.8, 1.35, 0.9, WOOD); box(F, 0, 1.66, 0.6, 3.0, 0.1, 1.0, 0xe8e4d8); box(F, 0, 1.2, 1.06, 0.8, 0.95, 0.04, 0x8a1a22); for (const s of [-1.15, -0.8, 0.8, 1.15]) { tube(F, [s, 1.7, 0.55], [s, 2.25, 0.55], 0.06, 0.06, PAPER, 4); flame(F, s, 2.25, 0.55, 0.8); } const h = Math.min(H - 0.3, 4.6); box(F, 0, (2.3 + h) / 2, 0.1, 0.24, h - 2.3, 0.14, BRASS); box(F, 0, h - 0.55, 0.1, 1.15, 0.22, 0.14, BRASS); },
    lectern(F) { tube(F, [0, 0, 0.45], [0, 1.5, 0.45], 0.12, 0.1, DARK, 6); box(F, 0, 0.07, 0.45, 0.8, 0.14, 0.7, DARK); box(F, 0, 1.6, 0.5, 0.95, 0.14, 0.75, WOOD); box(F, 0, 1.72, 0.5, 0.6, 0.1, 0.46, PAPER); },
    pigeonholes(F) { box(F, 0, 0.55, 0.35, 3.5, 1.1, 0.7, DARK); box(F, 0, 2.25, 0.08, 3.4, 2.3, 0.1, DARK); for (let y = 1.15; y <= 3.45; y += 0.46) box(F, 0, y, 0.3, 3.4, 0.07, 0.42, WOOD); for (let u = -1.68; u <= 1.7; u += 0.48) box(F, u, 2.3, 0.3, 0.07, 2.3, 0.42, WOOD); for (let y = 1.3; y < 3.3; y += 0.46) for (let u = -1.45; u < 1.6; u += 0.48) if (r() < 0.55) box(F, u, y, 0.32, 0.3, 0.2 + r() * 0.1, 0.3, r() < 0.8 ? PAPER : pick(GOODS)); },
    press(F) { box(F, 0, 0.45, 1.3, 2.6, 0.9, 1.8, IRON); box(F, 0, 1.0, 1.3, 2.3, 0.2, 1.5, 0x55555c); for (const s of [-1.15, 1.15]) box(F, s, 2.0, 1.3, 0.26, 2.0, 0.5, IRON); box(F, 0, 3.0, 1.3, 2.6, 0.35, 0.6, IRON); tube(F, [0, 1.9, 1.3], [0, 2.9, 1.3], 0.16, 0.16, BRASS, 7); box(F, 0, 1.75, 1.3, 1.4, 0.22, 1.0, IRON); tube(F, [0.1, 2.4, 1.3], [1.5, 2.2, 2.2], 0.06, 0.06, WOOD, 5); box(F, -0.4, 1.14, 1.5, 0.9, 0.04, 0.7, PAPER); box(F, -1.0, 0.15, 2.3, 0.8, 0.3, 0.55, PAPER); },
    casecab(F) { box(F, 0, 1.7, 0.45, 2.9, 3.4, 0.8, 0x6a4024); box(F, 0, 3.46, 0.5, 3.05, 0.14, 0.95, DARK); for (let y = 0.35; y < 3.2; y += 0.55) for (let u = -0.95; u <= 0.96; u += 0.95) { box(F, u, y, 0.88, 0.8, 0.42, 0.04, WOOD); box(F, u, y + 0.04, 0.92, 0.22, 0.07, 0.04, BRASS); } },
    exam(F) { box(F, 0, 1.0, 1.75, 1.35, 0.2, 3.1, 0x6a2a22); box(F, 0, 1.18, 0.55, 1.25, 0.22, 0.6, PAPER); legs(F, 0, 1.75, 1.3, 3.0, 0.9); box(F, 0, 1.13, 2.3, 1.38, 0.05, 1.5, 0xd8d8d0); },
    mannequin(F) { tube(F, [0, 0, 0.6], [0, 1.2, 0.6], 0.06, 0.06, DARK, 5); box(F, 0, 0.07, 0.6, 0.8, 0.14, 0.8, DARK); const col = pick([0x8a2a3a, 0x2a4a6a, 0x5a3a20, 0x2a2a30, 0x6a5a8a]); lathe(F, 0, 1.0, 0.6, [[0.55, 0], [0.26, 0.75], [0.42, 1.35], [0.16, 1.7], [0.08, 1.85]], 9, col); lathe(F, 0, 2.9, 0.6, [[0.14, 0], [0.18, 0.18], [0.01, 0.34]], 7, 0xd8c8a0); },
    bolts(F) { for (const y of [0.3, 1.1, 1.9, 2.7]) { box(F, 0, y, 0.55, 3.3, 0.1, 1.0, DARK); for (let u = -1.35; u <= 1.4; u += 0.45) if (r() < 0.85) tube(F, [u, y + 0.27, 0.15], [u, y + 0.27, 1.05], 0.2, 0.2, pick([0x9a3a2a, 0x2a5a7a, 0xd8c890, 0x3a6a4a, 0x7a4a7a, 0xc87a30]), 6, true); } for (const s of [-1.65, 1.65]) box(F, s, 1.6, 0.55, 0.14, 3.2, 1.0, WOOD); },
    coffin(F) { for (const v of [0.7, 2.9]) legs(F, 0, v, 1.2, 0.5, 0.7); box(F, 0, 1.0, 1.0, 1.45, 0.6, 1.4, 0x7a4a2a); box(F, 0, 1.0, 2.55, 1.05, 0.58, 1.9, 0x7a4a2a); box(F, 0, 1.34, 1.0, 1.55, 0.1, 1.45, DARK); box(F, 0, 1.33, 2.55, 1.15, 0.08, 1.95, DARK); box(F, 0, 1.41, 1.4, 0.14, 0.04, 1.2, BRASS); box(F, 0, 1.41, 1.15, 0.6, 0.04, 0.14, BRASS); },
    barberchair(F) { lathe(F, 0, 0, 1.1, [[0.55, 0], [0.2, 0.15], [0.16, 0.75]], 9, IRON); box(F, 0, 0.95, 1.15, 1.2, 0.28, 1.1, 0x8a1a22); box(F, 0, 1.85, 0.5, 1.1, 1.6, 0.26, 0x8a1a22); box(F, 0, 2.8, 0.45, 0.6, 0.3, 0.2, PAPER); for (const s of [-0.66, 0.66]) box(F, s, 1.4, 1.15, 0.14, 0.14, 1.1, BRASS); box(F, 0, 0.4, 1.95, 0.8, 0.1, 0.4, IRON); },
    tub(F) { lathe(F, -0.55, 0.25, 0.95, [[0.6, 0], [0.82, 0.9]], 10, 0xb8b4ac); lathe(F, 0.55, 0.25, 0.95, [[0.6, 0], [0.82, 0.9]], 10, 0xb8b4ac); box(F, 0, 0.72, 0.95, 1.2, 0.9, 1.55, 0xb8b4ac); box(F, 0, 1.19, 0.95, 2.4, 0.04, 1.2, 0x8ac0d0); lathe(F, 1.25, 0, 1.6, [[0.2, 0], [0.26, 0.45]], 8, WOOD); },
    pupil(F) { box(F, 0, 1.0, 1.2, 1.9, 0.12, 0.7, WOOD); for (const s of [-0.85, 0.85]) box(F, s, 0.5, 1.2, 0.12, 1.0, 0.6, DARK); box(F, 0, 0.55, 0.35, 1.7, 0.1, 0.5, WOOD); for (const s of [-0.7, 0.7]) box(F, s, 0.27, 0.35, 0.1, 0.55, 0.4, DARK); paper(F, -0.4, 1.08, 1.2); box(F, 0.5, 1.12, 1.2, 0.3, 0.12, 0.4, pick(GOODS)); },
    board(F) { box(F, 0, 2.5, 0.08, 3.6, 2.0, 0.1, WOOD); box(F, 0, 2.5, 0.15, 3.3, 1.75, 0.05, 0x22342c); for (let i = 0; i < 6; i++) box(F, -1.0 + r() * 0.6, 3.1 - i * 0.24, 0.19, 0.5 + r(), 0.05, 0.01, 0xd8e0d8); box(F, 0, 1.45, 0.2, 3.4, 0.08, 0.2, DARK); },
    stage(F) { box(F, 0, 0.45, 1.45, 6, 0.9, 2.9, DARK); box(F, 0, 0.93, 1.45, 6.0, 0.08, 2.95, 0xa07848); for (let u = -2.4; u <= 2.5; u += 0.8) flame(F, u, 0.97, 2.8, 1.0); const h = Math.min(H - 0.3, 5); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) tube(F, [s * (2.8 - k * 0.4), 0.97, 0.3], [s * (2.75 - k * 0.36), h - 0.3, 0.3], 0.26, 0.17, 0x8a1020, 5); box(F, 0, h - 0.2, 0.35, 6, 0.4, 0.3, 0x8a1020); box(F, 0, (1 + h) / 2, 0.06, 4.0, h - 1.4, 0.06, 0x3a5a7a); },
    cargo(F) { for (const [u, y, v, w, h, d] of [[-0.9, 0, 0.9, 1.4, 1.2, 1.4], [0.6, 0, 0.8, 1.3, 1.0, 1.3], [-0.6, 1.2, 0.8, 1.0, 0.8, 1.0], [0.5, 0, 2.0, 0.9, 0.7, 0.9]]) { box(F, u, y + h / 2, v, w, h, d, pick([0xa87c48, 0x8a6438, 0x9a7a50])); box(F, u, y + h / 2, v, w * 1.02, 0.1, d * 1.02, DARK); } for (const u of [1.35, 1.5]) lathe(F, u, 0, 1.7 + (u - 1.35) * 4, [[0.3, 0], [0.4, 0.5], [0.3, 1.0]], 8, 0x7a5030); },
    lathe(F) { box(F, 0, 1.2, 0.7, 3.3, 0.2, 0.8, IRON); for (const s of [-1.4, 1.4]) { box(F, s, 0.6, 0.7, 0.3, 1.1, 1.0, IRON); box(F, s * 0.9, 1.55, 0.7, 0.4, 0.5, 0.6, 0x4a4a54); } tube(F, [-1.1, 1.58, 0.7], [1.1, 1.58, 0.7], 0.11, 0.11, 0xa8a8b0, 8); tube(F, [-1.65, 1.55, 0.7], [-1.5, 1.55, 0.7], 0.55, 0.55, 0x7a3a22, 12, true); box(F, 0.3, 1.42, 1.1, 0.4, 0.24, 0.3, BRASS); },
    flag(F) { tube(F, [0, 0, 0.5], [0, 3.7, 0.5], 0.06, 0.05, WOOD, 6); lathe(F, 0, 0, 0.5, [[0.36, 0], [0.12, 0.2]], 9, BRASS); lathe(F, 0, 3.7, 0.5, [[0.1, 0], [0.01, 0.22]], 6, BRASS); for (let i = 0; i < 6; i++) box(F, 0.14 + (i % 2) * 0.06, 3.45 - i * 0.24, 0.55, 0.4, 0.24, 0.09, i % 2 ? 0xe8e0d0 : 0x9a2a28); box(F, 0.12, 3.25, 0.62, 0.3, 0.6, 0.06, 0x22345a); },
  };
}

// ---------------- building one room ----------------
function looks(B) {
  const R = REGION[REGION_OF[B.map] || 'north'], r = D.rng(hashStr(B.id + ':looks'));
  const only = WALLS_FOR[B.type];
  let choices = only ? R.walls.filter(w => only.includes(w[0])) : R.walls;
  if (!choices.length) choices = only.map(n => [n, { brick: 0x8a807c, stone: 0x9a948a, boards: 0x9a7a54, plaster: 0xd0c4a8, wallpaper: 0x6a6a58 }[n] || 0xb0a090]);
  const [tex, picked] = choices[Math.floor(r() * choices.length)];
  // the brick texture is a hot red of its own: a grey-blue tint weathers it
  const tint = tex === 'brick' ? (r() < 0.5 ? 0x5a7484 : 0x687880) : picked;
  const floorTex = B.type === 'Smithy' || B.type === 'Stable' || B.type === 'Works' || B.type === 'Fort' ? 'stone' : 'floor';
  const k = (0.9 + r() * 0.2) * (tex === 'brick' ? 0.8 : 0.72);
  return { R, r, tex, tint: lin(tint).multiplyScalar(k), floorTex, floor: lin(floorTex === 'stone' ? 0x8a8274 : R.floor).multiplyScalar((0.92 + r() * 0.16) * 0.8) };
}
function build(B) {
  if (!TEX) return null;
  const { kit, frame, pictures, TEXEL, TILE } = K, Pen = G.Builder.Pen;
  const L = looks(B), { R, r } = L, wallT = TEX[L.tex], floorT = TEX[L.floorTex];
  const H = B.ceil, f = new Pen(), gl = new Pen(), pics = pictures();
  const cfg = { trim: R.trim, style: R.style, wain: R.wain };
  const KT = kit(f, gl, pics, D.rng(hashStr(B.id + ':kit')), H, cfg);
  const extra = more(f, gl, KT, D.rng(hashStr(B.id + ':more')), H, R.style);
  const walls = { pos: [], nor: [], uv: [], col: [] }, floor = { pos: [], nor: [], uv: [], col: [] };
  const at = (u, y, v) => { const p = B.lw(u, v); return [p[0], y, p[1]]; };
  const iw = B.iw, idp = B.idp, { lx, w: dw, h: dh } = B.door;
  const dirU = [B.rx, 0, B.rz], inward = [-B.nx, 0, -B.nz];
  const neg = (a) => a.map(v => -v);
  const tw = TILE[L.tex] || 4;
  const shade = (col) => (y) => col.clone().multiplyScalar(0.72 + 0.28 * Math.min(1, y / 2.2));
  // a length of wall from (u0, v0) to (u1, v1) between two heights, facing n
  const wall = (u0, v0, u1, v1, y0, y1, n) => {
    const len = Math.hypot(u1 - u0, v1 - v0); if (len < 0.02 || y1 - y0 < 0.02) return;
    const mid = y0 < 2.2 && y1 > 2.2 ? [y0, 2.2, y1] : [y0, y1];
    for (let i = 0; i + 1 < mid.length; i++) {
      const a = mid[i], b = mid[i + 1];
      quad(walls, [at(u0, a, v0), at(u1, a, v1), at(u1, b, v1), at(u0, b, v0)], n, [[0, a / tw], [len / tw, a / tw], [len / tw, b / tw], [0, b / tw]], shade(L.tint));
    }
  };
  wall(-iw / 2, idp, iw / 2, idp, 0, H, neg(inward));                                   // back
  wall(-iw / 2, 0, -iw / 2, idp, 0, H, dirU);                                           // sides
  wall(iw / 2, 0, iw / 2, idp, 0, H, neg(dirU));
  wall(-iw / 2, 0, lx - dw / 2, 0, 0, H, inward);                                       // front, round the door
  wall(lx + dw / 2, 0, iw / 2, 0, 0, H, inward);
  wall(lx - dw / 2, 0, lx + dw / 2, 0, dh, H, inward);
  // floor and ceiling
  const ft = TILE[L.floorTex] || 4.5;
  const flat = (out, y, n, t, col) => quad(out, [at(-iw / 2, y, 0), at(iw / 2, y, 0), at(iw / 2, y, idp), at(-iw / 2, y, idp)], n, [[0, 0], [iw / t, 0], [iw / t, idp / t], [0, idp / t]], col);
  flat(floor, 0.012, [0, 1, 0], ft, L.floor);
  const ceilCol = lin(0x8a7254);
  const ceil = { pos: [], nor: [], uv: [], col: [] };
  flat(ceil, H, [0, -1, 0], TILE.boards, ceilCol);
  // trim: wainscot, rail, skirting and cornice along each wall, broken at the door; beams across the ceiling
  const slab = (u0, v0, u1, v1, y0, y1, col) => { const a = at(u0, 0, v0), b = at(u1, 0, v1); f.slab((a[0] + b[0]) / 2, (y0 + y1) / 2, (a[2] + b[2]) / 2, Math.max(0.02, Math.abs(b[0] - a[0])), y1 - y0, Math.max(0.02, Math.abs(b[2] - a[2])), col); };
  const rough = B.type === 'Smithy' || B.type === 'Stable' || B.type === 'Works' || B.type === 'Fort' || L.tex === 'stone' || L.tex === 'adobe';
  const runs = [[-iw / 2, idp, iw / 2, idp, 0, -1], [-iw / 2, 0, -iw / 2, idp, 1, 0], [iw / 2, 0, iw / 2, idp, -1, 0], [-iw / 2, 0, lx - dw / 2 - 0.02, 0, 0, 1], [lx + dw / 2 + 0.02, 0, iw / 2, 0, 0, 1]];
  for (const [u0, v0, u1, v1, du, dv] of runs) {
    if (Math.abs(u1 - u0) + Math.abs(v1 - v0) < 0.1) continue;
    const band = (t, y0, y1, col) => slab(u0 + (du > 0 ? 0 : du * t), v0 + (dv > 0 ? 0 : dv * t), u1 + (du > 0 ? du * t : 0), v1 + (dv > 0 ? dv * t : 0), y0, y1, col);
    if (!rough) { band(0.05, 0, 1.25, R.wain); band(0.11, 1.25, 1.37, R.trim); }
    band(0.09, 0, 0.22, 0x2a1a10);
    band(0.16, H - 0.24, H, 0x5a3c26);
    const len = Math.hypot(u1 - u0, v1 - v0);
    for (let s = 0; s <= len + 0.01; s += len / Math.max(1, Math.round(len / 4.5))) {   // timber posts
      if (!rough && L.tex !== 'boards') break;
      const cu = u0 + (u1 - u0) * s / len, cv = v0 + (v1 - v0) * s / len;
      slab(Math.max(-iw / 2, cu - 0.11), Math.max(0, cv - 0.11) , Math.min(iw / 2, cu + 0.11), Math.min(idp, cv + 0.11), 0, H, 0x4a3020);
    }
  }
  const acrossU = iw <= idp, long = acrossU ? idp : iw, gap = Math.max(3.6, long / 12);
  for (let t = gap * 0.6; t < long - 1; t += gap) {
    if (acrossU) slab(-iw / 2, t - 0.16, iw / 2, t + 0.16, H - 0.3, H - 0.01, 0x5a3c26);
    else slab(-iw / 2 + t - 0.16, 0, -iw / 2 + t + 0.16, idp, H - 0.3, H - 0.01, 0x5a3c26);
  }
  // the furniture, each piece in its own frame: the middle of its back edge, facing (nx, nz)
  const grow = (from, F, k, ky) => [f.pos, gl.pos, pics.pos].forEach((a, j) => { for (let i = from[j]; i < a.length; i += 3) { a[i] = F.ox + (a[i] - F.ox) * k; a[i + 1] *= ky; a[i + 2] = F.oz + (a[i + 2] - F.oz) * k; } });
  const frameOf = (x, z, nx, nz) => frame({ x, z, ux: nz, uz: -nx, nx, nz, len: 0 }, 0);
  for (const it of B.items) {
    if (it.t === 'lamp') {   // the hanging oil lamps the room is lit by
      const y = it.y, c = [it.x, y, it.z];
      f.tube([c[0], y + 0.1, c[2]], [c[0], H - 0.05, c[2]], 0.035, 0.035, IRON, 4);
      f.lathe(c[0], y + 0.05, c[2], [[0.34, 0], [0.1, 0.2]], 8, IRON, { open: true });
      gl.lathe(c[0], y - 0.22, c[2], [[0.08, 0], [0.19, 0.14], [0.07, 0.3]], 6, FLAME);
      f.lathe(c[0], y - 0.32, c[2], [[0.1, 0], [0.16, 0.1]], 8, BRASS);
      continue;
    }
    if (it.hidden) continue;
    const own = extra[it.t], stock = !own && KT.K[it.t];
    if (!own && !stock) continue;
    const F = frameOf(it.x, it.z, it.nx, it.nz);
    const from = [f.pos.length, gl.pos.length, pics.pos.length];
    if (own) own(F); else stock[3](F);
    const ky = Math.min(1.05, Math.max(0.82, it.k), (H - 0.1) / 4.4 < 1 && stock && stock[2] ? (H - 0.1) / 4.4 : 9);
    grow(from, F, it.k, ky);
  }
  // on the walls above: pictures, posters and each region's own work, where nothing tall stands
  const sy = Math.min(1, H / 5);
  const decor = R.decor.slice(), dr = D.rng(hashStr(B.id + ':walls'));
  const tall = B.items.filter(it => it.box && (it.t === 'shelf' || it.t === 'bookcase' || it.t === 'fireplace' || it.t === 'wardrobe' || it.t === 'forge' || it.t === 'guns' || it.t === 'pigeonholes' || it.t === 'casecab' || it.t === 'toolrack' || it.t === 'board' || it.t === 'altar' || it.t === 'stage' || it.t === 'bolts' || it.t === 'saddles' || it.t === 'stove' || it.t === 'vanity' || it.t === 'bunk'));
  let n = Math.floor(dr() * decor.length), hung = 0;
  const walls4 = [[-iw / 2, idp, iw / 2, idp, 0, -1], [-iw / 2, 0, -iw / 2, idp, 1, 0], [iw / 2, idp, iw / 2, 0, -1, 0], [iw / 2, 0, -iw / 2, 0, 0, 1]];
  for (const [u0, v0, u1, v1, du, dv] of walls4) {
    const len = Math.hypot(u1 - u0, v1 - v0);
    for (let s = 2.2; s < len - 1.6 && hung < 12; s += 5.5) {
      const u = u0 + (u1 - u0) * s / len, v = v0 + (v1 - v0) * s / len;
      if (dv > 0 && Math.abs(u - lx) < dw / 2 + 1.4) continue;
      const [x, z] = B.lw(u, v);
      if (tall.some(it => x > it.box.x0 - 1 && x < it.box.x1 + 1 && z > it.box.z0 - 1 && z < it.box.z1 + 1)) continue;
      const d = KT.V[decor[n++ % decor.length]]; if (!d) continue;
      const a = B.lw(u + du, v + dv), F = frameOf(x, z, a[0] - x, a[1] - z);
      const from = [f.pos.length, gl.pos.length, pics.pos.length];
      d[3](F); grow(from, F, 0.85, sy * 0.92); hung++;
    }
  }
  // a rug: painted on the floor in two colours, down the middle of the finer rooms
  if (B.type === 'Inn' || B.type === 'Home' || B.type === 'Church' || B.type === 'Office' || B.type === 'Government hall' || B.type === 'Bank' || B.type === 'Saloon' || B.type === 'Theater' || B.type === 'Clothier' || B.type === 'School or library') {
    const hw = Math.min(B.type === 'Church' || B.type === 'Theater' ? 1.3 : 2.6, iw / 2 - 1), v0 = 1.2, v1 = B.type === 'Church' || B.type === 'Theater' ? idp - 2.4 : Math.min(idp - 1.5, 8);
    if (hw > 0.6 && v1 - v0 > 1.5) {
      const i = dr() < 0.5 ? 0 : 1, rug = R.rug[i], other = R.rug[1 - i];
      slab(lx - hw, v0, lx + hw, v1, 0.012, 0.03, other); slab(lx - hw + 0.25, v0 + 0.25, lx + hw - 0.25, v1 - 0.25, 0.02, 0.038, rug); slab(lx - 0.25, (v0 + v1) / 2 - 0.6, lx + 0.25, (v0 + v1) / 2 + 0.6, 0.03, 0.046, other);
    }
  }
  // plain painted parts point at one texel of the wall texture, so they merge into the walls' draw
  const te = wallT.texel, g = wallT.gain;
  for (let i = 0; i < f.pos.length / 3; i++) {
    walls.pos.push(f.pos[i * 3], f.pos[i * 3 + 1], f.pos[i * 3 + 2]); walls.nor.push(f.nor[i * 3], f.nor[i * 3 + 1], f.nor[i * 3 + 2]); walls.uv.push(TEXEL[0], TEXEL[1]);
    walls.col.push(f.col[i * 3] / (te[0] * g), f.col[i * 3 + 1] / (te[1] * g), f.col[i * 3 + 2] / (te[2] * g));
  }
  // the ceiling shares the floor's mesh and texture
  for (const k of ['pos', 'nor', 'uv', 'col']) for (let i = 0; i < ceil[k].length; i++) floor[k].push(ceil[k][i]);
  const group = new T.Group(); group.name = 'walkins:' + B.id; group.position.y = B.floorY; group.userData.noDetail = true;
  group.add(meshOf(walls, textured(L.tex)), meshOf(floor, textured(L.floorTex)));
  if (gl.pos.length) {
    if (!glowMat) glowMat = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0xffc070, emissiveIntensity: 1.0, name: 'walkins:glow' });
    const m = gl.mesh(glowMat); m.userData.noDetail = true; group.add(m);
  }
  if (pics.pos.length) {
    if (!picMat) picMat = pics.mesh((window.__townTex && window.__townTex.signs) || TEX.signs.t).material;
    const m = pics.mesh(TEX.signs.t); m.material.dispose(); m.material = picMat; m.userData.noDetail = true; m.receiveShadow = false; group.add(m);
  }
  group.visible = false;
  G.mapGroup(B.map).add(group);
  return { B, group };
}

// ---------------- coming and going ----------------
const live = new Map(), zero = new T.Matrix4().makeScale(0, 0, 0);
function setFill(B, on) {
  const m = fills[B.map]; if (!m) return;
  const i = W.WALKINS[B.map].indexOf(B);
  m.setMatrixAt(i, on ? B.fillAt : zero); m.instanceMatrix.needsUpdate = true;
}
function drop(R) {
  R.group.parent && R.group.parent.remove(R.group);
  R.group.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  live.delete(R.B.id); setFill(R.B, true);
}
const dist = (B, s) => Math.hypot(Math.max(B.x0 - s.x, 0, s.x - B.x1), Math.max(B.z0 - s.z, 0, s.z - B.z1));
function update(s, map) {
  const list = W.WALKINS[map];
  if (!list || !TEX) return;
  if (!opened[map]) { if (G.ensureRegion) G.ensureRegion(map); open(map); }
  const inB = W.insideOf(map, s.x, s.z);
  let built = false;
  for (const B of list) {
    const d = dist(B, s);
    let R = live.get(B.id);
    // one room a frame at most, the one you are in first
    if (!R && (B === inB || (d < BUILD && !built))) { R = build(B); if (R) { live.set(B.id, R); built = true; } }
    if (!R) continue;
    const show = B === inB || d < SHOW;
    if (R.group.visible !== show) { R.group.visible = show; setFill(B, !show); }
    R.d = d;
  }
  // keep only the nearest few
  if (live.size > KEEP) {
    for (const R of live.values()) if (R.B.map !== map) R.d = 1e9;
    for (const R of [...live.values()].sort((a, b) => b.d - a.d).slice(0, live.size - KEEP)) if (R.B !== inB) drop(R);
  }
}
const ready = (() => {
  K = G.interiorKit();
  const names = ['wallpaper', 'boards', 'plaster', 'adobe', 'brick', 'stone', 'floor', 'signs'];
  return Promise.all(names.map(n => K.load(n))).then(all => { TEX = {}; names.forEach((n, i) => TEX[n] = all[i]); }).catch(e => console.warn('walkins textures', e));
})();
G.walkins = { ready, build, open, update, frames, fills, live };
{ const prev = G.ensureRegion; G.ensureRegion = function (map) { prev.call(G, map); if (W.WALKINS[map]) { try { open(map); } catch (e) { console.warn('walkins', map, e); } } }; }
{ const prev = G.townFrame; G.townFrame = function (dt, s, map) { try { update(s, map); } catch (e) { if (!G.walkins.err) { G.walkins.err = e; console.warn('walkins', e); } } if (prev) prev.call(G, dt, s, map); }; }
})();
