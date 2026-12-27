// TOMBSTONE: AMERICANA - 0.71 in the page: holiday packs. While a holiday with a pack runs, its Blender decor stands
// around the holiday host in every capital and by every inn, and creatures wear its hats and costumes.
// - Decor: one InstancedMesh per piece per map (a capital's whole display is a dozen or two draw calls), built only for
//   the map the rider is on and thrown away on leaving it or when the holiday ends. Solid pieces are flat-shaded vertex
//   colours; each piece's "_glow" part (bulbs, flames, lantern glass) is drawn unlit so it shines at night.
// - Costumes: the last wrapper on GFX.makeModel puts the piece D.costumeOf picks on the creature (hats on the head,
//   scarves round the neck, measured once per species from the animal's own mesh; people on the head bone, their own hat
//   left off under a holiday hat; ghosts on their head; spiders on the front of the body), so it moves with the head. One
//   mesh, one draw call, geometry and material shared. A creature still waiting for its Blender body gets its costume when
//   main.js swaps the body in (it calls GFX.makeModel again); a new day or the end of a holiday re-makes those in view.
// A piece missing from window.HOLIDAY_MODELS (a pack without its decor.js or costumes.js yet) is simply skipped.
(function () {
'use strict';
const D = WWD, U = UI, G = GFX, T = THREE, W = WWW;
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const IH = (k, f) => (window.ICONS && ICONS.html(k)) || f;

// names on the buff bar for holidays a pack added
U.AURA = U.AURA || {};
for (const id in D.HOLIDAYS) if (!U.AURA['wb_hol_' + id]) U.AURA['wb_hol_' + id] = [D.HOLIDAYS[id].aura.n + ' (' + D.HOLIDAYS[id].n + ')', IH('au_hol_' + id, IH('i_star', '★')), 0];
// what a holiday quest pays, shown for this rider
D.holLvlHint = () => (window.C && C.me && C.me.l) || 10;

// ---------------- the meshes ----------------
const raw = (s) => { const bs = atob(s), u = new Uint8Array(bs.length); for (let i = 0; i < bs.length; i++) u[i] = bs.charCodeAt(i); return u.buffer; };
const geoCache = new Map();
function geo(name) {
  if (geoCache.has(name)) return geoCache.get(name);
  const M = window.HOLIDAY_MODELS && HOLIDAY_MODELS[name]; if (!M) { geoCache.set(name, null); return null; }
  const q = new Uint16Array(raw(M.pos)), p = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) { const c = i % 3; p[i] = M.mn[c] + q[i] / 65535 * (M.mx[c] - M.mn[c]); }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  g.setAttribute('color', new T.BufferAttribute(new Uint8Array(raw(M.col)), 3, true));
  g.setIndex(new T.BufferAttribute(new Uint16Array(raw(M.idx)), 1));
  g.computeBoundingSphere(); g.computeBoundingBox();
  g.userData.tris = M.tris; geoCache.set(name, g); return g;
}
let solidMat = null, glowMat = null;
const mats = () => {
  if (!solidMat) solidMat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  if (!glowMat) glowMat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  return [solidMat, glowMat];
};
G.holidayGeo = geo;

// ---------------- decor ----------------
const RING = [3.5, 8, 13, 19];   // ring 0 is the centerpiece by the host; then three rings round it
let decor = null;                // { key, map, group, tris, calls }
function anchors(map, P) {
  const out = [];
  if (D.isCapital && D.isCapital(map)) {
    const N = D.HOLIDAY_NPC && D.HOLIDAY_NPC['hol_' + P.holiday + '_' + map];
    if (N && P.decor.capital) out.push({ x: N.x, z: N.z, list: P.decor.capital, key: map });
  }
  if (P.decor.town && D.INNS) for (const id in D.INNS) {
    if (D.INNS[id].map !== map) continue;
    const n = W.NPCS.find(x => x.id === id); if (!n) continue;
    let x = n.x, z = n.z;
    const B = W.insideOf && W.insideOf(map, x, z);   // a barkeep behind the bar: the decor goes out front of the door
    if (B && B.front) { x = B.front[0]; z = B.front[1]; }   // a door that may face any way (shared/walkins.js)
    else if (B) { x = B.cx + ((B.door && B.door.lx) || 0); z = B.cz + (B.face || 1) * (B.d / 2 + 6); }
    out.push({ x, z, list: P.decor.town, key: id });
  }
  return out;
}
// where each piece of a pack stands on a map: [{ m, x, z, ry }], the same every time. Pieces keep clear of buildings
// (W.freeSpot) and of each other: a piece that would overlap one already placed tries further round its ring, then the
// next ring out, and is left out if there is no room (tight capitals get a smaller display rather than a pile-up).
function layout(map, P) {
  const spots = [], placed = [];
  const clear = (x, z, rad) => placed.every(q => Math.hypot(q.x - x, q.z - z) >= (q.r + rad) * 0.85);
  for (const A of anchors(map, P)) {
    const rings = [[], [], [], []];
    for (const it of A.list) for (let k = 0; k < (it.n || 1); k++) rings[Math.max(0, Math.min(3, it.ring | 0))].push(it.m);
    placed.push({ x: A.x, z: A.z, r: 1.2 });   // the host (or the inn's door) stays reachable
    rings.forEach((list, r) => {
      if (!list.length) return;
      const h0 = hash(A.key + ':' + r) % 628 / 100;
      list.forEach((m, k) => {
        const g = geo(m); if (!g) return;
        const bb = g.boundingBox, rad = Math.max(0.4, Math.min(4, Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2));
        let best = null;
        if (r === 0 && list.length === 1) {   // a big centerpiece keeps clear of the host
          let x = A.x + Math.max(RING[0], rad + 2), z = A.z + 1.5;
          if (W.freeSpot) { const f = W.freeSpot(map, x, z, Math.max(rad, 0.9)); x = f[0]; z = f[1]; }   // 0.9 and up also keeps off the walk-in rooms
          best = [x, z];
        } else {
          const base = h0 + k / list.length * Math.PI * 2;
          for (let rr = r; rr < RING.length + 1 && !best; rr++) {
            const R = rr < RING.length ? RING[rr] : RING[RING.length - 1] + 6;
            for (let t = 0; t < 8 && !best; t++) {
              const a = base + (t % 2 ? 1 : -1) * Math.ceil(t / 2) * (Math.PI / 10);
              let x = A.x + Math.cos(a) * R, z = A.z + Math.sin(a) * R;
              if (W.freeSpot) { const f = W.freeSpot(map, x, z, Math.max(rad, 0.9)); x = f[0]; z = f[1]; }   // 0.9 and up also keeps off the walk-in rooms
              if (clear(x, z, rad)) best = [x, z];
            }
          }
        }
        if (!best) return;
        placed.push({ x: best[0], z: best[1], r: rad });
        spots.push({ m, x: best[0], z: best[1], ry: Math.atan2(A.x - best[0], A.z - best[1]) });   // pieces face the host (their front is +Z)
      });
    });
  }
  return spots;
}
function hAt(map, x, z) { try { return W.heightAt(map, x, z); } catch (e) { return 0; } }
function build(map, packs) {
  const group = new T.Group(), byName = new Map(), [sm, gm] = mats(), o = new T.Object3D();
  let tris = 0, calls = 0;
  for (const pid of packs) for (const s of layout(map, D.HOLIDAY_PACKS[pid])) { if (!byName.has(s.m)) byName.set(s.m, []); byName.get(s.m).push(s); }
  for (const [m, list] of byName) {
    for (const [nm, mat] of [[m, sm], [m + '_glow', gm]]) {
      const g = geo(nm); if (!g) continue;
      const im = new T.InstancedMesh(g, mat, list.length);
      list.forEach((s, i) => { o.position.set(s.x, hAt(map, s.x, s.z), s.z); o.rotation.set(0, s.ry, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
      im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere();
      im.castShadow = mat === sm; im.receiveShadow = false; im.userData.piece = nm;
      group.add(im); calls++; tris += (g.userData.tris || 0) * list.length;
    }
  }
  group.userData = { map, tris, calls, holiday: 1 };
  return group;
}
function dropDecor() {
  if (!decor) return;
  if (decor.group.parent) decor.group.parent.remove(decor.group);
  decor.group.traverse(o => { if (o.isInstancedMesh) o.dispose(); });
  decor = null;
}
U.holidayDecor = function () {
  const me = window.C && C.me; if (!me || !G.scene) return;
  const packs = me.inst ? [] : D.holidayPacksOn().filter(id => D.HOLIDAY_PACKS[id].decor);
  const key = packs.length ? me.map + '|' + packs.join(',') : '';
  if (decor && decor.key === key) return;
  dropDecor(); if (!key) return;
  const group = build(me.map, packs); G.scene.add(group);
  decor = { key, map: me.map, group, tris: group.userData.tris, calls: group.userData.calls };
};
U.holidayDecorInfo = () => decor ? { map: decor.map, tris: decor.tris, calls: decor.calls, pieces: decor.group.children.map(c => [c.userData.piece, c.count, c.material.type]) } : null;
U.holidayLayout = layout;
let decT = 0;
const prevFrame = U.frame;
U.frame = function (dt) {
  if (prevFrame) prevFrame(dt);
  if ((decT -= dt) > 0) return; decT = 0.5;   // twice a second: the decor and the costumes check whether the holiday or the day changed
  U.holidayDecor();
  if (U.holidayCostumeTick) U.holidayCostumeTick();
};

// ---------------- costumes ----------------
// Each piece was modelled on a reference head (a sphere of radius 0.5 at the origin, front -Y in Blender = +Z here).
// Its slot is read from its shape: a piece wholly below the centre rings the neck, one that reaches well below and above
// it encloses the head (a helm), anything else sits on top (hats, antlers, crowns, bands).
// Where it goes is measured once per animal species from the animal's own Blender mesh (the vertices its head, jaw and
// neck bones carry) and kept, so a costume sits on the crown of a bison, a rat, a heron, a rattlesnake or a gator
// alike; people use the Blender person's fixed head; ghosts use their head sphere. One mesh and one draw call per
// dressed creature: the piece's glowing part (lantern-glass eyes) is merged into it and lit from within by the same
// shared material, and geometry and material are shared by every creature wearing that piece (nothing to dispose).
const _m = new T.Matrix4(), _r = new T.Matrix4(), _v = new T.Vector3(), _q = new T.Quaternion(), _s = new T.Vector3();
const cosCache = new Map();
function cosGeo(name) {   // the piece and its _glow part as one geometry; aglow marks the glowing vertices
  if (cosCache.has(name)) return cosCache.get(name);
  const a = geo(name); if (!a) { cosCache.set(name, null); return null; }
  const b = geo(name + '_glow'), parts = b ? [a, b] : [a];
  let nv = 0, ni = 0; for (const g of parts) { nv += g.attributes.position.count; ni += g.index.count; }
  const pos = new Float32Array(nv * 3), col = new Uint8Array(nv * 3), gl = new Uint8Array(nv), idx = new Uint16Array(ni);
  let ov = 0, oi = 0;
  parts.forEach((g, k) => {
    const n = g.attributes.position.count; pos.set(g.attributes.position.array, ov * 3); col.set(g.attributes.color.array, ov * 3);
    if (k) gl.fill(255, ov, ov + n);
    const I = g.index.array; for (let i = 0; i < I.length; i++) idx[oi + i] = I[i] + ov;
    ov += n; oi += I.length;
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3, true));
  g.setAttribute('aglow', new T.BufferAttribute(gl, 1, true)); g.setIndex(new T.BufferAttribute(idx, 1));
  g.computeBoundingSphere(); g.computeBoundingBox();
  const bb = a.boundingBox;
  g.userData.slot = bb.max.y < 0.05 ? 'neck' : (bb.min.y < -0.3 && bb.max.y > 0.3) ? 'helm' : 'head';
  g.userData.tris = (a.userData.tris || 0) + (b ? b.userData.tris || 0 : 0);
  cosCache.set(name, g); return g;
}
let cosMat = null;
function costumeMat() {
  if (cosMat) return cosMat;
  cosMat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  cosMat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute float aglow;\nvarying float vGlow;\n' + sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nvGlow = aglow;');
    sh.fragmentShader = 'varying float vGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow * 1.6;\ndiffuseColor.rgb *= 1.0 - vGlow;');
  };
  cosMat.customProgramCacheKey = () => 'holcos071';
  return cosMat;
}
G.holidayCostumeGeo = cosGeo; G.holidayCostumeMat = costumeMat;
const pct = (a, p) => { if (!a.length) return 0; a.sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(a.length * p))]; };
function boneNamed(m, n) { let b = null; m.traverse(o => { if (!b && o.name === n && !o.isMesh) b = o; }); return b; }
function skinOf(m) { let s = null; m.traverse(o => { if (!s && o.isSkinnedMesh) s = o; }); return s; }
// the model-space positions of the vertices that bones of these names carry most (the model at rest)
function boneVerts(m, sk, names, inv, byIndex) {
  const B = sk.skeleton.bones, want = B.map(b => names.includes(b.name)), g = sk.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, out = byIndex ? new Map() : [];
  if (!want.some(Boolean)) return out;
  for (let i = 0; i < P.count; i++) {
    let bi = 0, bw = -1; for (let c = 0; c < 4; c++) { const w = SW.getComponent(i, c); if (w > bw) { bw = w; bi = SI.getComponent(i, c); } }
    if (!want[bi]) continue;
    const v = new T.Vector3().fromBufferAttribute(P, i); sk.applyBoneTransform(i, v); v.applyMatrix4(sk.matrixWorld).applyMatrix4(inv); if (byIndex) out.set(i, v); else out.push(v);
  }
  return out;
}
const NT = 0.72;   // where along the neck (0 its base, 1 the head joint) a neck piece rings it
const at = (o, inv) => new T.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv);
// where a piece goes on an animal, in model space: { parent, centre, r, axis } or null (no such part)
function beastPlace(m, slot, inv) {
  const sk = skinOf(m); if (!sk) return null;
  const hb = boneNamed(m, 'head');
  if (!hb) {   // spiders, ticks, crabs, scorpions: the hat sits on the front of the body
    if (slot === 'neck') return null;
    const bodyB = boneNamed(m, 'body'); if (!bodyB) return null;
    const V = boneVerts(m, sk, ['body'], inv); if (V.length < 8) return null;
    const bx = new T.Box3().setFromPoints(V), hw = pct(V.map(v => Math.abs(v.x)), 0.85), r = Math.max(0.02, hw * 0.55);
    const zc = bx.max.z - r * 1.3, strip = V.filter(v => Math.abs(v.x) < hw * 0.5 && Math.abs(v.z - zc) < r * 1.2), top = strip.length ? pct(strip.map(v => v.y), 0.9) : bx.max.y;
    return slot === 'helm' ? { parent: bodyB, centre: new T.Vector3(0, top - r * 0.6, zc), r: r * 1.1 } : { parent: bodyB, centre: new T.Vector3(0, top - r * 0.8, zc), r };
  }
  const J = at(hb, inv), jb = boneNamed(m, 'jaw'), jw = jb ? at(jb, inv) : J;
  if (slot === 'neck') {
    const nb = boneNamed(m, 'neck'); if (!nb) return null;   // snakes, fish and the rest without a neck wear a hat instead (fitPiece)
    const Nj = at(nb, inv), seg = J.clone().sub(Nj), L = seg.length(); if (L < 1e-4) return null;
    // the neck's cross-section where the ring goes: where the body's triangles cross that plane
    const d = seg.clone().divideScalar(L), Hv = boneVerts(m, sk, ['head', 'jaw'], inv), tH = pct(Hv.map(v => v.clone().sub(Nj).dot(d) / L), 0.1);
    const nt = Math.max(0.35, Math.min(NT, tH - 0.08));   // keep clear of the head itself (a toad's head sits right on its shoulders)
    const pc = Nj.clone().add(d.clone().multiplyScalar(nt * L)), Vm = boneVerts(m, sk, [nb.name, 'head', 'chest', 'body', 'seg2', 'spine'], inv, true);
    const I = sk.geometry.index.array, sl = [], f = (v) => v.clone().sub(pc).dot(d);
    for (let i = 0; i < I.length; i += 3) {
      const a = Vm.get(I[i]), b = Vm.get(I[i + 1]), c3 = Vm.get(I[i + 2]); if (!a || !b || !c3) continue;
      for (const [p, q] of [[a, b], [b, c3], [c3, a]]) { const fp = f(p), fq = f(q); if ((fp < 0) !== (fq < 0)) sl.push(p.clone().lerp(q, fp / (fp - fq))); }
    }
    if (sl.length < 6) return null;
    const c = sl.reduce((acc, v) => acc.add(v), new T.Vector3()).divideScalar(sl.length), rn = pct(sl.map(v => v.distanceTo(c)), 0.5);
    return { parent: nb, centre: c, r: rn, axis: d };
  }
  const H = boneVerts(m, sk, jb ? ['head', 'jaw'] : ['head'], inv); if (H.length < 8) return null;
  const bx = new T.Box3().setFromPoints(H), lenF = Math.max(0.01, bx.max.z - J.z), dy = Math.max(0.03 * lenF, J.y - jw.y);
  const core = H.filter(v => v.z <= J.z + 0.6 * lenF && v.y <= J.y + 1.6 * dy), ax = (core.length > 8 ? core : H).map(v => Math.abs(v.x));
  const hw = Math.max(0.015, Math.min(pct(ax.slice(), 0.85), 1.8 * pct(ax.slice(), 0.5)));
  const zc = J.z + Math.min(0.2 * lenF, 0.5 * hw), strip = H.filter(v => Math.abs(v.x) < hw * 0.5 && Math.abs(v.z - zc) < hw * 0.7);   // the crown, just ahead of the head joint
  const B = window.BEASTS && window.BEASTS[m.userData.species], cap = B ? 0.24 * Math.max(B.h, B.len) : Infinity;   // 0.73: a bloat toad's head is as wide as its body: the hat stays hat-sized
  const r = Math.min(hw * 1.15, cap), top = Math.max(strip.length ? pct(strip.map(v => v.y), 0.92) : bx.max.y, J.y);
  if (slot === 'helm') { const cb = new T.Box3().setFromPoints(core.length > 8 ? core : H), c = new T.Vector3(); cb.getCenter(c); c.x = 0; return { parent: hb, centre: c, r: Math.max(hw, (cb.max.y - cb.min.y) / 2) * 1.05 }; }
  return { parent: hb, centre: new T.Vector3(0, top - r * 0.85, zc), r };
}
// a ghost's head: the highest mesh near its top (the wraith's sphere); a wisp (sprites only) wears it over its light
function floatPlace(m, inv) {
  const body = m.userData.body || m;
  if (m.userData.wisp) return { parent: body, centre: at(body, inv).add(new T.Vector3(0, 0.15, 0)), r: 0.3 };
  let best = null;
  m.traverse(o => {
    if (!o.isMesh || !o.geometry || (o.userData && o.userData.costume)) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const bb = o.geometry.boundingBox.clone().applyMatrix4(_m.copy(inv).multiply(o.matrixWorld));
    if (!best || bb.max.y > best.max.y) best = bb;
  });
  if (!best) return null;
  const c = new T.Vector3(); best.getCenter(c); const sz = new T.Vector3(); best.getSize(sz);
  const r = Math.max(0.12, Math.min(sz.x, sz.z) / 2);
  return { parent: body, centre: new T.Vector3(c.x, best.max.y - r, c.z), r };
}
const placeCache = new Map();   // species:slot -> { parent bone name, matrix in the parent's space }
// put a piece on a model: upright in the model's own space as it stands (a neck piece follows the neck's line), sized to the
// head or neck it was measured on, parented to the head (or neck, or body) so it moves with it
function dress(m, cos) {
  const g = cosGeo(cos.piece); if (!g) return null;
  let slot = g.userData.slot, piece = new T.Mesh(g, costumeMat());
  piece.castShadow = false; piece.receiveShadow = false; piece.matrixAutoUpdate = true;
  const sp = m.userData.species, key = sp ? sp + ':' + slot : null, hit = key && placeCache.get(key);
  let parent = null;
  if (hit) { parent = hit.name === '' ? m : boneNamed(m, hit.name); if (parent) hit.mat.decompose(piece.position, piece.quaternion, piece.scale); }
  if (!parent) {
    // measure in the pose the animal holds most (the first frame of its idle), so the piece is upright as it stands
    // about, not in the bind pose (a bison's idle drops its head a long way)
    const Bt = m.userData.beast, idle = Bt && Bt.act && Bt.act.idle, t0 = idle ? idle.time : 0;
    if (idle) { idle.time = 0; Bt.mixer.update(0); }
    m.updateMatrixWorld(true);
    const rootW = m.matrixWorld, inv = _r.copy(rootW).clone().invert();
    const rootS = new T.Vector3().setFromMatrixScale(rootW), k0 = rootS.x || 1;
    let P = null;
    if (m.userData.human && m.userData.human.bones && m.userData.human.bones.head) {
      const hb = m.userData.human.bones.head, c = at(hb, inv).add(new T.Vector3(0, 0.1425, 0.02));
      P = { parent: hb, centre: c, r: 0.15 };
    } else if (cos.body === 'float') P = floatPlace(m, inv);
    else if (sp) P = beastPlace(m, slot, inv);
    if (!P && cos.body !== 'float') {   // an older model without a Blender skeleton: its head joint, sized to its height
      const hb = boneNamed(m, 'head'), hLocal = (m.userData.h || 2) / k0;
      if (hb) { const r = Math.max(0.08, Math.min(hLocal, 3) * 0.13), c = at(hb, inv); P = { parent: hb, centre: c.add(new T.Vector3(0, r * 0.55, r * 0.6)), r }; }
    }
    if (!P) { const hLocal = Math.min(4, (m.userData.h || 2) / k0), r = Math.max(0.15, hLocal * 0.16); P = { parent: m, centre: new T.Vector3(0, hLocal - r * 0.4, 0), r }; }
    let local;
    if (slot === 'neck' && P.axis) {   // ring the neck: the piece's up runs along the neck, its front to the throat
      const y = new T.Vector3(0, P.axis.y, P.axis.z); if (y.lengthSq() < 1e-6) y.set(0, 1, 0); y.normalize();
      const x = new T.Vector3(1, 0, 0), z = new T.Vector3().crossVectors(x, y), s = P.r * 1.05 / 0.3;
      local = new T.Matrix4().makeBasis(x, y, z).scale(_s.setScalar(s)).setPosition(P.centre.clone().add(y.clone().multiplyScalar(0.6 * s)));
    } else local = new T.Matrix4().compose(P.centre, _q.identity(), _s.setScalar(P.r / 0.5));   // the reference head is radius 0.5
    parent = P.parent;
    _m.copy(parent.matrixWorld).invert().multiply(rootW).multiply(local);   // model space to the parent's space
    _m.decompose(piece.position, piece.quaternion, piece.scale);
    if (idle) idle.time = t0;
    if (key && sp && (parent === m || parent.isBone || parent.name)) placeCache.set(key, { name: parent === m ? '' : parent.name, mat: new T.Matrix4().compose(piece.position, piece.quaternion, piece.scale) });
  }
  piece.userData.costume = cos.piece; piece.userData.slot = slot; piece.name = 'costume';
  parent.add(piece);
  m.userData.costume = cos.piece;
  return piece;
}
G.holidayDress = dress;
G.holidayPlaceCache = placeCache;
// a person in a hat or a helm leaves their own hat at home (it would poke through)
let bareHead = null;
const baseSpec = G.humanSpecFromOld;
if (baseSpec) G.humanSpecFromOld = function (o, info) { const sp = baseSpec(o, info); if (bareHead && info === bareHead && sp && sp.gv) delete sp.gv.head; return sp; };
// an animal with no neck (spiders, snakes, fish) wears one of the pack's hats instead
function fitPiece(m, cos) {
  const g = cosGeo(cos.piece); if (!g || g.userData.slot !== 'neck' || cos.body !== 'beast' || !m.userData.species) return cos;
  if (boneNamed(m, 'neck')) return cos;
  const P = D.HOLIDAY_PACKS[cos.pack], list = ((P && P.costumes && P.costumes.pieces && P.costumes.pieces.beast) || []).filter(n => { const h = cosGeo(n); return h && h.userData.slot === 'head'; });
  return list.length ? Object.assign({}, cos, { piece: list[hash(cos.piece + (m.userData.species || '')) % list.length], was: cos.piece }) : null;
}
const baseModel = G.makeModel;
G.makeModel = function (info) {
  let cos = null;
  try { if (info && info.k === 'm' && D.costumeOf) cos = D.costumeOf(info); } catch (e) { cos = null; }
  let g = cos && cosGeo(cos.piece);
  // a headless one has nowhere to put a hat (it would float over the stump)
  if (g && cos.body === 'human' && g.userData.slot !== 'neck' && (D.MOBS[info.ty] || {}).headless) g = null;
  if (g && cos.body === 'human' && g.userData.slot !== 'neck') bareHead = info;
  let m; try { m = baseModel(info); } finally { bareHead = null; }
  try {
    if (m && g && !m.userData.beastWait && !m.userData.humanWait) { const c = fitPiece(m, cos); if (c) dress(m, c); }
  } catch (e) { if (window.console) console.warn('holiday costume', e && e.message); }
  return m;
};
// when the day turns or a holiday starts or ends, creatures already in view are re-made with today's costume (once)
let cosKey = null;
U.holidayCostumeTick = function () {
  let k = ''; try { k = D.holidayPacksOn().join(',') + '|' + D.dayKey(D.now()); } catch (e) { return; }
  if (cosKey === null) { cosKey = k; return; }
  if (k === cosKey) return; cosKey = k;
  if (!window.C || !C.ents) return;
  for (const e of C.ents.values()) if (e && e.model && e.info && e.info.k === 'm') e.redress = 1;
};
})();
