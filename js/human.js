// SUNDOWN REACH - 0.60: the people of the Reach, drawn from the Blender man, woman and child (js/human/human_m.js,
// _f.js, _c.js). The child is used for spec.child (a boy or a girl) and is loaded only when one is asked for.
// Every rider, townsman and outlaw is one skinned mesh and one draw call: the body and head, the chosen hair and
// beard, the clothing pieces their gear calls for (duster, robe, tall boots, gauntlet cuffs, bandana) and their hat,
// shoulders, weapon, off hand, holster, spurs and neckwear (js/human/gear.js) are merged into one geometry on one
// skeleton, with the face shape and build baked in, and painted into one texture (js/human-paint.js).
// Animation comes from the Blender clips in two layers, legs and upper body, so a rider can run and shoot, ride and
// cast. Older code that posed the box people (sitting, cooking, eating, riding, lighting lamps) still works: their
// limbs live on as stand-ins whose turns are passed on to the real bones.
'use strict';
(() => {
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G) return;
const T = THREE, D = WWD;

// ---------------- loading ----------------
const A = {}, waiting = {};
let gearA = null;
G.humanGen = 0;
const raw = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
function script(src, cb) { const s = document.createElement('script'); s.src = src; s.async = true; s.onload = cb || null; s.onerror = () => { if (cb) cb(); }; document.head.appendChild(s); }
function decodeGear() {
  if (gearA || !window.HUMAN_GEAR) return gearA;
  gearA = {};
  for (const k in HUMAN_GEAR) {
    const M = HUMAN_GEAR[k], q = new Uint16Array(raw(M.pos)), p = new Float32Array(q.length);
    for (let i = 0; i < q.length; i++) { const c = i % 3; p[i] = M.mn[c] + q[i] / 65535 * (M.mx[c] - M.mn[c]); }
    const n8 = new Int8Array(raw(M.nor)), nor = new Float32Array(n8.length); for (let i = 0; i < n8.length; i++) nor[i] = n8[i] / 127;
    const u8 = new Uint8Array(raw(M.uv)), uv = new Float32Array(u8.length); for (let i = 0; i < u8.length; i++) uv[i] = u8[i] / 255;
    const ce = new Uint8Array(raw(M.ce));
    const G1 = GEARFX.parts(p, M.p);
    gearA[k] = { bone: M.b, anchor: M.a, n: M.n, pos: p, nor, uv, ce, idx: new Uint16Array(raw(M.idx)), euv: G1.euv, parts: G1.parts, quarters: M.k };
  }
  return gearA;
}
function decode(H) {
  const ibmF = new Float32Array(raw(H.ibm)), ibm = H.joints.map((_, i) => new T.Matrix4().fromArray(ibmF, i * 16));
  const parts = {};
  for (const k in H.parts) {
    const P = H.parts[k], q = new Uint16Array(raw(P.pos)), p = new Float32Array(q.length);
    for (let i = 0; i < q.length; i++) { const c = i % 3; p[i] = P.mn[c] + q[i] / 65535 * (P.mx[c] - P.mn[c]); }
    const n8 = new Int8Array(raw(P.nor)), nor = new Float32Array(n8.length); for (let i = 0; i < n8.length; i++) nor[i] = n8[i] / 127;
    const u16 = new Uint16Array(raw(P.uv)), uv = new Float32Array(u16.length); for (let i = 0; i < u16.length; i++) uv[i] = u16[i] / 65535;
    const w8 = new Uint8Array(raw(P.w)), w = new Float32Array(w8.length); for (let i = 0; i < w8.length; i++) w[i] = w8[i] / 255;
    const mo = {}; for (const m in P.mo) mo[m] = { i: new Uint16Array(raw(P.mo[m].i)), d: new Int8Array(raw(P.mo[m].d)) };
    parts[k] = { n: P.n, pos: p, nor, uv, j: new Uint8Array(raw(P.j)), w, idx: new Uint16Array(raw(P.idx)), mo };
  }
  const clips = {};
  const LOWER = /^(root|hips|thigh|shin|foot)/;
  for (const k in H.anims) {
    const tracks = H.anims[k].map(t => {
      const name = H.nodes[t.b].n + '.' + t.p, times = new Float32Array(raw(t.t)), vals = new Float32Array(raw(t.v));
      return t.p === 'quaternion' ? new T.QuaternionKeyframeTrack(name, times, vals) : new T.VectorKeyframeTrack(name, times, vals);
    });
    const lo = tracks.filter(t => LOWER.test(t.name)), up = tracks.filter(t => !LOWER.test(t.name));
    clips['L_' + k] = new T.AnimationClip('L_' + k, -1, lo.length ? lo : [tracks[0]]);
    clips['U_' + k] = new T.AnimationClip('U_' + k, -1, up.length ? up : [tracks[0]]);
  }
  const jointOf = {}; H.joints.forEach((ni, i) => { jointOf[H.nodes[ni].n] = i; });
  // rest pose: world transforms of every node, for the stand-in limbs
  const objs = H.nodes.map(n => { const o = new T.Object3D(); o.position.fromArray(n.t); o.quaternion.fromArray(n.r); if (n.s) o.scale.fromArray(n.s); return o; });
  const top = new T.Object3D(); H.nodes.forEach((n, i) => (n.p < 0 ? top : objs[n.p]).add(objs[i])); top.updateMatrixWorld(true);
  const restQ = {}, restP = {}; H.nodes.forEach((n, i) => { restQ[n.n] = objs[i].getWorldQuaternion(new T.Quaternion()); restP[n.n] = objs[i].getWorldPosition(new T.Vector3()); });
  const fz = H.sex === 'f' ? 0.94 : H.sex === 'c' ? 0.66 : 1;   // the duster's sway reaches this much of the way up
  const at = Object.assign({}, H.at, H.sex === 'c' ? CHILD_AT : { head: [0, 1.97 * fz, 0.01], chest: [0, 1.80 * fz, 0], hips: [0, 1.10 * fz, 0] });
  return { H, ibm, parts, clips, jointOf, restQ, restP, at, fz, sex: H.sex };
}
function ready(sex) {
  if (A[sex]) return A[sex];
  const H = window.HUMAN && window.HUMAN[sex]; if (!H || !window.HUMAN_GEAR) return null;
  try { A[sex] = decode(H); decodeGear(); } catch (e) { console.error('human ' + sex, e); A[sex] = false; }
  return A[sex];
}
window.HUMAN_READY = (sex) => { if (ready(sex)) G.humanGen++; const w = waiting[sex]; waiting[sex] = null; if (w) for (const f of w) f(); };
function load(sex, cb) {
  if (ready(sex)) { if (cb) cb(); return; }
  if (A[sex] === false) return;
  if (waiting[sex]) { if (cb) waiting[sex].push(cb); return; }
  waiting[sex] = cb ? [cb] : [];
  const go = () => script('js/human/human_' + sex + '.js');
  if (!window.HUMAN_GEAR) script('js/human/gear.js', () => { if (window.HUMAN && window.HUMAN[sex]) window.HUMAN_READY(sex); });
  go();
}
G.humanLoad = load;
G.humanReady = (sex) => !!ready(sex);
if (typeof document !== 'undefined' && !G.noHumanPreload) setTimeout(() => { load('m'); load('f'); }, 50);

// the child's head, chest and hip joints (build_human.py CZ)
const CHILD_AT = { head: [0, 1.235, 0.01], chest: [0, 1.14, 0], hips: [0, 0.712, 0] };

// ---------------- building a rider ----------------
// the man's joints in the game's frame (build_human.py): gear is modelled on him and moved to the woman's
const MALE_AT = { head: [0, 1.97, 0.01], chest: [0, 1.80, 0], hips: [0, 1.10, 0] };
for (const [s, x] of [['L', 1], ['R', -1]]) Object.assign(MALE_AT, { ['sh' + s]: [0.30 * x, 1.79, -0.01], ['el' + s]: [0.37 * x, 1.43, -0.03], ['wr' + s]: [0.41 * x, 1.13, 0], ['ht' + s]: [0.43 * x, 0.92, 0.02],
  ['hp' + s]: [0.11 * x, 1.08, 0], ['kn' + s]: [0.12 * x, 0.62, 0], ['an' + s]: [0.12 * x, 0.12, -0.02], ['toe' + s]: [0.12 * x, 0.03, 0.16] });
const SWATCH = { hat: 'sw_hat', sho: 'sw_sho', wpn: 'sw_wpn', off: 'sw_off', neck: 'sw_neck', belt: 'sw_misc', spur: 'sw_misc' };
// 0.61: build_human.py makes the head 1.05x (HEAD_SCALE there) about the head joint, so hats and the hair cut follow.
// The child's head is 0.9 of a grown one and a little narrower.
const HEAD_SCALE = 1.05;
const HAT_SCALE = { m: HEAD_SCALE, f: 0.93 * HEAD_SCALE, c: 0.95 * 0.9 * HEAD_SCALE };
const HAT_WRAP = { bonnet: -0.1, rebozo: -0.06, ironhelm: -0.05, fur: -0.02 };
const GEAR_SCALE = { m: 1, f: 0.88, c: 0.62 };
// Gear is modelled on the old man (build_gear.py): these move and resize it on the 0.73 bodies. [scale, dx, dy, dz]
// per sex and gear kind, on top of the move to that rider's joints. dx is toward the body's left (mirrored pieces flip it).
// 0.62 what a woman or child holds sits up in the smaller fist: gear is scaled about the wrist, the fist is closer than that
const HAND_FIT = { f: [1, 0, 0.022, 0], c: [1, 0, 0.040, 0] };
const FIT = {
  m: { sho: [1.1, 0.014, 0.018, 0], neck: [1, 0, -0.004, 0.040], belt: [1, 0.012, 0, 0], spur: [1, 0, 0, -0.012] },
  f: { sho: [1, -0.004, 0.004, 0], neck: [1, 0, -0.004, 0.066], belt: [1, 0.082, -0.02, 0], spur: [1, 0, 0, -0.008] },
  c: { sho: [1, 0, 0, 0], neck: [1, 0, 0, 0.004], belt: [1, -0.035, 0, 0], spur: [1, 0, 0, 0] },
};
const geoCache = new Map(), texCache = new Map();
const LRU_MAX = 72;
function lru(map, key, make, dispose) {
  let v = map.get(key);
  if (v) { map.delete(key); map.set(key, v); return v; }
  v = make(); map.set(key, v);
  if (map.size > LRU_MAX) { const k0 = map.keys().next().value; const v0 = map.get(k0); map.delete(k0); if (dispose) dispose(v0); }
  return v;
}

// the gear slot a clothing piece is dressed by
const geoSlot = (k, gv) => /^geo_coat/.test(k) ? 'back' : /^geo_(plate|vest)/.test(k) ? 'chest' : /^geo_greaves/.test(k) ? 'legs' : /^geo_(belt|pouch)/.test(k) ? 'waist' : /^geo_robe/.test(k) ? (gv.chest && (gv.chest[0] === 'robe' || gv.chest[0] === 'dress') ? 'chest' : 'legs') : /^geo_boots/.test(k) ? 'feet' : /^geo_cuffs/.test(k) ? 'hands' : /^geo_bandana/.test(k) ? (gv.tabard ? 'tabard' : 'neck') : null;
// each attached model is dressed by one slot: its tier and family
const slotOf = (k, gv) => ({ hat: 'head', sho: 'shoulders', wpn: 'weapon', off: 'offhand', neck: 'neck', spur: 'feet' })[k.split('_')[0]] || (gv.weapon ? 'weapon' : 'waist');
// how much of a model a tier shows: [vertices, indices] (its parts are stored lowest tier first)
function shown(M, tier) { let nv = 0, ni = 0; for (const p of M.parts) if (p.tier <= tier) { nv += p.nv; ni += p.ni; } return [nv, ni]; }
// which pieces a spec calls for
function pieces(R, spec) {
  const L = D.LOOK, lk = spec.look, sex = spec.sex === 'f' ? 'f' : 'm', gv = spec.gv || {};
  const P = ['body'];
  if (!spec.headless) {
    P.push('head');
    const hk = L.hair[sex][lk[4]]; if (hk && R.parts['hair_' + hk]) P.push('hair_' + hk);
    const bk = !spec.child && (L.beards[sex] || [])[lk[6]]; if (bk && R.parts['beard_' + bk]) P.push('beard_' + bk);
  }
  if (gv.back) P.push('geo_coat');
  if (!spec.child) {   // armour pieces over the painted clothes, for grown riders only (build_human.py)
    const ch = gv.chest && gv.chest[0];
    if (/^(plate|boiler|scale)$/.test(ch) && !gv.back) P.push('geo_plate');
    else if (ch && !gv.back && ch !== 'robe' && ch !== 'dress' && !gv.tabard) for (let t = 3; t <= Math.min(4, GEARFX.tierOf(gv.chest)); t++) P.push('geo_vest_t' + t);
    if (gv.legs && gv.legs[0] === 'greaves') P.push('geo_greaves');
    if (gv.waist && gv.waist[0] !== 'sash' && gv.waist[0] !== 'cord') { P.push('geo_belt'); if (!gv.back && GEARFX.tierOf(gv.waist) >= 3) P.push('geo_pouch_t3'); }
  }
  if (gv.chest && (gv.chest[0] === 'robe' || gv.chest[0] === 'dress') || gv.legs && gv.legs[0] === 'skirt') P.push('geo_robe');
  if (gv.feet && (gv.feet[0] === 'tallboots' || gv.feet[0] === 'spurred')) P.push('geo_boots');
  if (gv.hands && (gv.hands[0] === 'gauntlet' || gv.hands[0] === 'igauntlet')) P.push('geo_cuffs');
  if (gv.tabard || gv.neck && gv.neck[0] === 'bandana' || spec.kerchief) P.push('geo_bandana');
  if (spec.mask && !spec.headless) P.push('geo_mask');
  if ((spec.undead || spec.ash) && !spec.headless) P.push('geo_glints');
  // under a duster only the front of the belt shows: the buckle and what is round it (to tier 2)
  if (!spec.child && gv.back && P.indexOf('geo_belt') >= 0 && GEARFX.tierOf(gv.waist) >= 2 && R.parts.geo_belt_t2) P.push('geo_belt_t2');
  // tier add-ons of a clothing piece: geo_coat_t2.. t4 from build_human.py are worn with their piece (docs/GEAR_TIERS.md)
  if (!spec.child) for (const k of P.filter(k => k.indexOf('geo_') === 0 && !(k === 'geo_belt' && gv.back))) { const v = gv[geoSlot(k, gv)]; for (let t = 2; v && t <= Math.min(4, GEARFX.tierOf(v)); t++) if (R.parts[k + '_t' + t]) P.push(k + '_t' + t); }
  return P;
}
function attachments(spec) {
  const gv = spec.gv || {}, g = gearA, out = [];
  const add = (k, mirror) => { if (g[k]) out.push([k, mirror]); };
  if (gv.head && !spec.headless) add('hat_' + gv.head[0]);
  if (gv.shoulders) { add('sho_' + gv.shoulders[0]); add('sho_' + gv.shoulders[0], true); }
  if (gv.weapon) add('wpn_' + gv.weapon[0]);
  if (gv.weapon && gv.weapon[0] === 'twinblades' && !gv.offhand) add('wpn_twinblades', true);   // the pair's second knife, mirrored into the other fist
  if (gv.offhand) add('off_' + gv.offhand[0]);
  if (gv.neck && gv.neck[0] !== 'bandana' && !gv.tabard) add('neck_' + gv.neck[0]);   // a bandana covers neckwear
  const w = gv.weapon && gv.weapon[0];
  if (w === 'revolver' || w === 'longiron' || w === 'navy') add('belt_holster');
  if (w === 'bowie' || w === 'tomahawk' || w === 'twinblades' || w === 'caneknife') add('belt_sheath');
  if (gv.feet && gv.feet[0] === 'spurred') { add('spur_L'); add('spur_R'); }
  return out;
}
// the body's triangles that the duster's sleeves or the tall boots do not cover (found by their place in the atlas)
function uncovered(R, P, coat, boots) {
  const reg = R.H.reg, idx = P.idx, out = [];
  const bandT = (g, a) => 1 - ((P.uv[a * 2 + 1] * 512 - g[1]) / g[3] - 0.03) / 0.94;
  const within = (g, t, lo, hi) => {
    let cx = 0, cy = 0; for (const a of t) { cx += P.uv[a * 2] * 512 / 3; cy += P.uv[a * 2 + 1] * 512 / 3; }
    return cx > g[0] && cx < g[0] + g[2] && cy > g[1] && cy < g[1] + g[3] && t.every(a => { const b = bandT(g, a); return b >= lo && b <= hi; });
  };
  for (let i = 0; i < idx.length; i += 3) {
    const t = [idx[i], idx[i + 1], idx[i + 2]];
    if (coat && (within(reg.uarm, t, -1, 2) || within(reg.larm, t, 0.18, 2))) continue;
    if (coat && within(reg.torso, t, -1, 0.86) && t.every(a => Math.abs((P.uv[a * 2] * 512 - reg.torso[0]) / reg.torso[2] - 0.5) / R.H.wrap * Math.PI * 2 > 0.68)) continue;
    if (boots && within(reg.lleg, t, -1, 0.80)) continue;
    out.push(t[0], t[1], t[2]);
  }
  return out;
}
function buildGeometry(R, spec) {
  const L = D.LOOK, lk = spec.look, PN = pieces(R, spec), AT = attachments(spec).filter(([k]) => !(spec.gv && spec.gv.back && /^belt_/.test(k)));   // the duster's skirt hides a holster or sheath
  // face shape and build, baked from the shape keys
  const mw = Object.assign({}, L.faces[lk[3]] || {}); mw['man' + (lk[3] | 0)] = 1; if (lk[9] === 1) mw.heavy = 1; if (lk[9] === 2) mw.lean = 1;   // man0..6: the man's own bone structure per face (build_human.py MEN; others have no such key)
  const hatOn = !!(spec.gv && spec.gv.head) && !spec.headless;
  // hats that wrap the head (a bonnet, a shawl, a helmet, a fur cap) hide the hair down their sides as well
  const cut = R.at.head[1] + (2.185 - 1.97 + (HAT_WRAP[hatOn && spec.gv.head[0]] || 0)) * HAT_SCALE[R.sex];
  let nv = 0, ni = 0;
  const keep = {};
  const coat = PN.indexOf('geo_coat') >= 0, boots = PN.indexOf('geo_boots') >= 0;
  for (const k of PN) {
    const P = R.parts[k]; nv += P.n;
    if (k === 'body' && (coat || boots)) { keep[k] = uncovered(R, P, coat, boots); ni += keep[k].length; continue; }
    if (hatOn && k.indexOf('hair_') === 0) {   // a hat hides the hair under its crown
      const idx = P.idx, kept = [];
      for (let i = 0; i < idx.length; i += 3) { const y = Math.max(P.pos[idx[i] * 3 + 1], P.pos[idx[i + 1] * 3 + 1], P.pos[idx[i + 2] * 3 + 1]); if (y < cut + 0.008) kept.push(idx[i], idx[i + 1], idx[i + 2]); }
      keep[k] = kept; ni += kept.length;
    } else ni += P.idx.length;
  }
  const gv = spec.gv || {}, cuts = AT.map(([k]) => shown(gearA[k], spec.child ? 1 : GEARFX.tierOf(gv[slotOf(k, gv)])));
  for (const c of cuts) { nv += c[0]; ni += c[1]; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3), emi = new Float32Array(nv), sway = new Float32Array(nv);
  const si = new Uint16Array(nv * 4), sw = new Float32Array(nv * 4), index = new Uint32Array(ni);
  const gm = new Uint8Array(nv * 4), euv = new Float32Array(nv * 2), ranges = [];   // gear material: class, tier, family, etch | mark << 1
  let v0 = 0, i0 = 0;
  // the trim cells (hardware, fur, straps): each is dressed by its own slot and material, and is not moved by remap
  const TRIM = window.HUMAN_PAINT.TRIM, trim = new Uint8Array(nv);
  const swayLo = R.sex === 'c' ? 0.9 : 1.36 * R.fz;
  for (const k of PN) {
    const P = R.parts[k];
    pos.set(P.pos, v0 * 3); nor.set(P.nor, v0 * 3); uv.set(P.uv, v0 * 2); si.set(P.j, v0 * 4); sw.set(P.w, v0 * 4);
    for (const m in mw) { const M = P.mo[m], wt = mw[m]; if (!M || !wt) continue; for (let i = 0; i < M.i.length; i++) { const b = (v0 + M.i[i]) * 3; pos[b] += M.d[i * 3] * 0.0005 * wt; pos[b + 1] += M.d[i * 3 + 1] * 0.0005 * wt; pos[b + 2] += M.d[i * 3 + 2] * 0.0005 * wt; } }
    for (let i = 0; i < P.n; i++) { col[(v0 + i) * 3] = col[(v0 + i) * 3 + 1] = col[(v0 + i) * 3 + 2] = 1; }
    if (/^geo_(coat|robe)/.test(k)) for (let i = 0; i < P.n; i++) { const y = P.pos[i * 3 + 1]; sway[v0 + i] = Math.max(0, Math.min(1, (swayLo - y) / (swayLo * 0.7))); }
    if (k === 'geo_glints') for (let i = 0; i < P.n; i++) emi[v0 + i] = 2.2;
    const gs = gv[geoSlot(k, gv)];   // a clothing piece shines as its material and tier do (etching and wards on it are painted)
    if (gs) { const c = GEARFX.classOfPattern(/^geo_coat/.test(k) ? GEARFX.coatTone(gs) : gs[3]), t = GEARFX.tierOf(gs), f = GEARFX.familyOf(gs); for (let i = 0; i < P.n; i++) gm.set([c, t, f, 0], (v0 + i) * 4); }
    if (k.indexOf('geo_') === 0) for (let i = 0; i < P.n; i++) {
      const x = P.uv[i * 2] * 512, y = P.uv[i * 2 + 1] * 512; if (x < 447.9 || y >= 256) continue;
      const cell = TRIM[(y >> 5) * 2 + (x >= 480 ? 1 : 0)].split('_'), v = gv[{ coat: 'back', belt: 'waist', chest: 'chest', legs: 'legs', hands: 'hands', feet: 'feet' }[cell[0]]];
      trim[v0 + i] = 1;
      if (v) gm.set([GEARFX.C[cell[1] === 'lining' ? 'cloth' : cell[1]], GEARFX.tierOf(v), GEARFX.familyOf(v), 0], (v0 + i) * 4);
    }
    const idx = keep[k] || P.idx; for (let i = 0; i < idx.length; i++) index[i0 + i] = idx[i] + v0;
    v0 += P.n; i0 += idx.length;
  }
  const reg = R.H.reg;
  for (let a = 0; a < AT.length; a++) {
    const [k, mirror] = AT[a], [mn, mi] = cuts[a], it = gv[slotOf(k, gv)], tier = spec.child ? 1 : GEARFX.tierOf(it), fam = GEARFX.familyOf(it);
    const M = gearA[k], cat = k.split('_')[0], swk = SWATCH[cat], sr = reg[swk];
    ranges.push({ k, v0, nv: mn, i0, ni: mi });
    for (const p of M.parts) if (p.tier <= tier) for (let i = p.v0; i < p.v0 + p.nv; i++) gm.set([p.cls, tier, fam, p.etch | p.mark << 1], (v0 + i) * 4);
    euv.set(M.euv.subarray(0, mn * 2), v0 * 2);
    let bone = M.bone, anchor = M.anchor;
    if (mirror) { bone = bone.replace(/\.([LR])$/, (m, s) => s === 'L' ? '.R' : '.L'); anchor = anchor.replace(/[LR]$/, (s) => s === 'L' ? 'R' : 'L'); }
    const jb = R.jointOf[bone] != null ? R.jointOf[bone] : R.jointOf.head;
    const amale = MALE_AT[M.anchor] || [0, 0, 0], af = R.at[anchor] || amale;   // the gear was modelled on the man
    const sx = R.sex, fit = (HAND_FIT[sx] && /^hand\./.test(M.bone) ? HAND_FIT[sx] : FIT[sx][cat]) || [1, 0, 0, 0];
    const s = (cat === 'hat' ? HAT_SCALE[sx] : GEAR_SCALE[sx]) * fit[0];
    const fx = mirror || /(R|_R)$/.test(k) || /\.R$/.test(bone) ? -fit[1] : fit[1];
    for (let i = 0; i < mn; i++) {
      let x = M.pos[i * 3], y = M.pos[i * 3 + 1], z = M.pos[i * 3 + 2], nx = M.nor[i * 3], ny = M.nor[i * 3 + 1], nz = M.nor[i * 3 + 2];
      x = (x - amale[0]) * s; y = (y - amale[1]) * s; z = (z - amale[2]) * s;
      if (mirror) { x = -x; nx = -nx; }
      const b = (v0 + i) * 3;
      pos[b] = af[0] + x + fx; pos[b + 1] = af[1] + y + fit[2]; pos[b + 2] = af[2] + z + fit[3];
      nor[b] = nx; nor[b + 1] = ny; nor[b + 2] = nz;
      uv[(v0 + i) * 2] = (sr[0] + sr[2] * M.uv[i * 2]) / 512; uv[(v0 + i) * 2 + 1] = (sr[1] + sr[3] * M.uv[i * 2 + 1]) / 512;
      const sh = M.ce[i * 2] / 255; col[b] = col[b + 1] = col[b + 2] = sh;
      emi[v0 + i] = M.ce[i * 2 + 1] / 255 * 2;
      si[(v0 + i) * 4] = jb; sw[(v0 + i) * 4] = 1;
    }
    for (let i = 0; i < mi; i += 3) {
      if (mirror) { index[i0 + i] = M.idx[i] + v0; index[i0 + i + 1] = M.idx[i + 2] + v0; index[i0 + i + 2] = M.idx[i + 1] + v0; }
      else { index[i0 + i] = M.idx[i] + v0; index[i0 + i + 1] = M.idx[i + 1] + v0; index[i0 + i + 2] = M.idx[i + 2] + v0; }
    }
    v0 += mn; i0 += mi;
  }
  // head, neck, hair and beard read the larger paintings in the strip under the atlas (human-paint.js remap)
  const HP = window.HUMAN_PAINT;
  for (let i = 0; i < nv; i++) { if (trim[i]) { uv[i * 2] *= 512 / HP.W; uv[i * 2 + 1] *= 512 / HP.H; continue; } const m = HP.remap(uv[i * 2] * 512, uv[i * 2 + 1] * 512); uv[i * 2] = m[0] / HP.W; uv[i * 2 + 1] = m[1] / HP.H; }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('emi', new T.BufferAttribute(emi, 1)); g.setAttribute('sway', new T.BufferAttribute(sway, 1));
  g.setAttribute('gm', new T.BufferAttribute(gm, 4)); g.setAttribute('euv', new T.BufferAttribute(euv, 2));
  g.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
  g.setIndex(new T.BufferAttribute(nv > 65535 ? index : Uint16Array.from(index), 1));
  g.boundingSphere = new T.Sphere(new T.Vector3(0, 1.1, 0), 1.9);
  g.userData.tris = ni / 3;
  g.userData.ranges = ranges;
  return g;
}

// one material per rider (its own texture and its own cloth motion), all compiled to the same program
const uTime = { value: 0 };
G.humanTime = uTime;
function material(tex) {
  const m = new T.MeshLambertMaterial({ map: tex, vertexColors: true, side: T.DoubleSide });
  const uMove = { value: 0 }, uLean = { value: 0 };
  m.userData.uMove = uMove;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime; sh.uniforms.uMove = uMove;
    sh.vertexShader = 'uniform float uTime;\nuniform float uMove;\nattribute float emi;\nattribute float sway;\nvarying float vEmi;\nvarying vec3 vNw;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vEmi = emi;
        // a duster's or robe's skirt swings, and streams back when the rider runs
        float sw = sway * sway;
        transformed.z -= sw * (0.05 * sin(uTime * 1.9 + position.x * 3.0) + 0.32 * uMove);
        transformed.x += sw * 0.03 * sin(uTime * 2.3 + position.z * 4.0);
        transformed.y += sw * 0.08 * uMove;`)
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n vNw = normalize(transformedNormal);');
    GEARFX.patch(sh);
    sh.fragmentShader = 'uniform float uTime;\nvarying float vEmi;\nvarying vec3 vNw;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
        // 0.62 the atlas alpha is a glow mask the painter punches (galvanic buttons); the rider stays opaque
        #ifdef USE_MAP
        float glowM = clamp((0.6 - sampledDiffuseColor.a) * 5.0, 0.0, 1.0);
        #else
        float glowM = 0.0;
        #endif
        diffuseColor.a = opacity;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += diffuseColor.rgb * vEmi + diffuseColor.rgb * glowM * 1.8;
        // a painted rim light, as WoW's characters carry: the edges catch the sky
        float rim = pow(1.0 - abs(vNw.z), 3.0);
        totalEmissiveRadiance += diffuseColor.rgb * rim * 0.22;
        // 0.73 faces and hair are never lost in shadow: they sit in the strip under the atlas (v > 512/832)
        #ifdef USE_MAP
        if (vMapUv.y > 0.6154) {
          float toCam = clamp(abs(vNw.z), 0.0, 1.0);
          float key = max(dot(vNw * (gl_FrontFacing ? 1.0 : -1.0), vec3(-0.30, 0.52, 0.80)), 0.0);
          if (vMapUv.x < 0.75) {   // skin: a soft fill from the camera, a sheen that reads on every tone
            float dk = clamp((0.16 - dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))) / 0.14, 0.0, 1.0);   // the deeper tones get more of both
            totalEmissiveRadiance += diffuseColor.rgb * dk * (0.10 + 0.22 * toCam) + vec3(0.030, 0.019, 0.014) * dk * pow(key, 2.0);
            totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.94, 0.9) * (0.10 + 0.16 * toCam) + vec3(0.007, 0.004, 0.003) * toCam;
            totalEmissiveRadiance += vec3(0.042, 0.026, 0.020) * pow(key, 5.0) + vec3(0.012, 0.012, 0.030) * rim;
          } else {                 // hair and beard: a band of shine and a cool edge, so dark hair keeps its form
            totalEmissiveRadiance += diffuseColor.rgb * (0.10 + 0.16 * toCam);
            totalEmissiveRadiance += (diffuseColor.rgb * 0.9 + 0.012) * pow(key, 7.0) * 0.55 + (diffuseColor.rgb * 0.5 + vec3(0.016, 0.014, 0.030)) * rim;
          }
        }
        #endif`);
  };
  m.customProgramCacheKey = () => 'human075';
  return m;
}
function texture(R, spec, size) {
  const key = size + '|' + R.sex + '|' + spec.look.join(',') + '|' + JSON.stringify(spec.gv || {}) + '|' + [spec.shirt, spec.pants, spec.belt, spec.kerchief, spec.undead ? 1 : 0, spec.skinCol, spec.glow, spec.child ? 1 : 0, spec.sex].join(',');
  return lru(texCache, key, () => {
    const cv = document.createElement('canvas'); cv.width = size; cv.height = Math.round(size * window.HUMAN_PAINT.H / window.HUMAN_PAINT.W);
    let ps = Object.assign({ sex: spec.sex === 'f' ? 'f' : 'm', seed: key.length * 131 }, spec);
    if (spec.child) {   // no stubble, no paint on a child's face
      const lk = spec.look.slice(), marks = D.LOOK.marks[ps.sex]; lk[6] = 0; if (/Rouge|Beauty/.test(marks[lk[8]] || '')) lk[8] = 0; ps = Object.assign(ps, { look: lk });
    }
    try { window.HUMAN_PAINT.paint(cv, ps, R.H); } catch (e) { console.warn('paint', e); }
    const t = new T.CanvasTexture(cv); t.flipY = false; t.colorSpace = T.SRGBColorSpace || t.colorSpace; t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter;
    return t;
  }, (t) => t.dispose());
}

// one piece of gear by itself, for close looks (assets/human-src/gear_shots.js; icons): slot and its visual, the way
// D.visualOf gives it. A weapon or off-hand is laid level: barrel or blade toward +X, its top up, seen from +Z.
G.gearModel = function (slot, visual, opts) {
  if (!ready('m') || !gearA) return null;
  const gv = {}; gv[slot] = visual;
  const spec = Object.assign({ sex: 'm', look: D.defaultLook('m', 0), gv, size: 512 }, opts);
  const whole = buildGeometry(A.m, spec), pre = { head: 'hat_', shoulders: 'sho_', weapon: 'wpn_', offhand: 'off_', neck: 'neck_' }[slot];
  const R0 = whole.userData.ranges.filter(r => r.k.indexOf(pre) === 0);
  if (!R0.length) return null;
  const nv = R0.reduce((s, r) => s + r.nv, 0), g = new T.BufferGeometry(), index = [];
  for (const n of ['position', 'normal', 'uv', 'color', 'emi', 'sway', 'gm', 'euv']) {
    const src = whole.attributes[n], s = src.itemSize, arr = new src.array.constructor(nv * s);
    let at = 0; for (const r of R0) { arr.set(src.array.subarray(r.v0 * s, (r.v0 + r.nv) * s), at); at += r.nv * s; }
    g.setAttribute(n, new T.BufferAttribute(arr, s));
  }
  let base = 0; for (const r of R0) { const I = whole.index.array; for (let i = r.i0; i < r.i0 + r.ni; i++) index.push(I[i] - r.v0 + base); base += r.nv; }
  g.setIndex(index);
  if (slot === 'weapon' || slot === 'offhand') {
    const flat = gv[slot][0] === 'shield' || gv[slot][0] === 'riot';
    if (!flat) g.applyMatrix4(new T.Matrix4().set(0, -1, 0, 0, 0, 0, 1, 0, -1, 0, 0, 0, 0, 0, 0, 1));   // down the arm -> +X, top (+Z) -> +Y
    else g.rotateY(-Math.PI / 2);
  }
  g.center(); g.computeBoundingSphere(); g.userData.tris = index.length / 3;
  const mesh = new T.Mesh(g, material(texture(A.m, spec, spec.size))), root = new T.Group();
  mesh.castShadow = true; mesh.position.y = -g.boundingBox.min.y; root.add(mesh); root.userData.tris = g.userData.tris;
  return root;
};

// stand-ins for the old box limbs (other code still poses them); each one sits where the old limb hinged
const PROXY = [['legL', -0.22, 0.95, 'thigh.R'], ['legR', 0.22, 0.95, 'thigh.L'], ['armL', -0.46, 1.73, 'upperarm.R'], ['armR', 0.46, 1.73, 'upperarm.L'], ['torso', 0, 0.95, 'spine'], ['head', 0, 1.93, 'head'],
  ['kneeL', -0.22, 0.5, 'shin.R'], ['kneeR', 0.22, 0.5, 'shin.L'], ['elbowL', -0.6, 1.4, 'forearm.R'], ['elbowR', 0.6, 1.4, 'forearm.L']];   // 0.63 knees and elbows for emotes
function weaponClip(gv) {
  const w = gv && gv.weapon && gv.weapon[0];
  if (!w) return 'swing';
  if (/revolver|longiron|navy|pistol/.test(w)) return 'shoot1';
  if (/rifle|enfield|whitworth|carbine|sharps|repeater|shotgun|coachgun|trenchgun|breachgun/.test(w)) return 'shoot2';
  if (/lantern|censer|lamp|galvrod|voltaic|leyden|raven|hexdoll|bonefetish|grisgris|tesla/.test(w)) return 'cast';
  return 'swing';
}
// which body a spec wears: the man, the woman, or the child
const bodyOf = (spec) => spec.child === true ? 'c' : spec.sex === 'f' ? 'f' : 'm';
G.humanBuild = function (spec) {
  const sex = bodyOf(spec), R = ready(sex);
  if (!R) { if (sex === 'c') load('c'); return null; }
  if (!gearA) return null;
  const key = sex + '|' + spec.look.join(',') + '|' + JSON.stringify(spec.gv || {}) + '|' + (spec.headless ? 1 : 0) + (spec.mask ? 1 : 0) + (spec.undead ? 1 : 0) + (spec.ash ? 1 : 0) + (spec.kerchief || '') + (spec.sex === 'f' ? 'f' : 'm');
  const geo = lru(geoCache, key, () => buildGeometry(R, spec), (g) => g.dispose());
  const tex = texture(R, spec, spec.size || 256);
  const root = new T.Group(), body = new T.Group(), inner = new T.Group(); root.add(body); body.add(inner);
  // the skeleton
  const objs = R.H.nodes.map((n, i) => { const b = R.H.joints.includes(i) ? new T.Bone() : new T.Object3D(); b.name = n.n; b.position.fromArray(n.t); b.quaternion.fromArray(n.r); if (n.s) b.scale.fromArray(n.s); return b; });
  R.H.nodes.forEach((n, i) => (n.p < 0 ? inner : objs[n.p]).add(objs[i]));
  const bones = R.H.joints.map(i => objs[i]);
  const sk = new T.Skeleton(bones, R.ibm);
  const mat = material(tex);
  const mesh = new T.SkinnedMesh(geo, mat);
  mesh.castShadow = true; mesh.receiveShadow = false; mesh.frustumCulled = true;
  inner.add(mesh); root.updateMatrixWorld(true); mesh.bind(sk, mesh.matrixWorld.clone());
  const byName = {}; objs.forEach(o => { byName[o.name] = o; });
  // animation
  const mixer = new T.AnimationMixer(inner), act = {};
  for (const k in R.clips) act[k] = mixer.clipAction(R.clips[k]);
  for (const k of ['L_death', 'U_death', 'U_swing', 'U_shoot1', 'U_shoot2']) { if (!act[k]) continue; act[k].setLoop(T.LoopOnce, 1); act[k].clampWhenFinished = true; }
  act.L_idle.play(); act.U_idle.play(); act.L_idle.time = act.U_idle.time = Math.random() * 3;
  // stand-in limbs for older code
  const rig = {};
  for (const [k, x, y] of PROXY) { const o = new T.Group(); o.position.set(x, y, 0); body.add(o); rig[k] = o; }
  body.userData.rig = rig; root.userData.body = body;
  const Hs = { R, mixer, act, cur: { L: 'L_idle', U: 'U_idle' }, spd: 0, lp: null, acc: 0, mat, bones: byName, inner, wclip: weaponClip(spec.gv), one: null, oneT: 0, latched: false, spec, rig, hunch: spec.hunch ? 0.35 : 0 };
  root.userData.human = Hs; root.userData.h = (sex === 'f' ? 2.2 : sex === 'c' ? 1.6 : 2.36) + (spec.gv && spec.gv.head ? 0.12 : 0);
  root.userData.tris = geo.userData.tris;
  // props held by townsfolk and lamps carried by lamplighters
  props(Hs, spec);
  return root;
};
function props(Hs, spec) {
  const hand = (s) => Hs.bones['hand.' + s];
  const M = (c, e) => new T.MeshLambertMaterial(Object.assign({ color: c }, e ? { emissive: e, emissiveIntensity: 1.4 } : {}));
  if (spec.prop === 'pole') {
    const b = hand('L'); if (!b) return;
    const p = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 3.2, 6), M(0x4a3a2a)); p.position.set(0, 0.2, 0); b.add(p);
    const f = new T.Mesh(new T.SphereGeometry(0.12, 8, 6), M(0xffd080, 0xffa030)); f.position.set(0, 1.8, 0); b.add(f); Hs.rig.flame = f; f.castShadow = false;
  }
  if (spec.prop === 'basket') { const b = hand('R'); if (b) { const k = new T.Mesh(new T.CylinderGeometry(0.22, 0.17, 0.24, 10), M(0xa07840)); k.position.set(0, 0.16, 0); b.add(k); } }
  if (spec.prop === 'papers') { const b = hand('L'); if (b) { const k = new T.Mesh(new T.BoxGeometry(0.04, 0.32, 0.26), M(0xe8e4d8)); k.position.set(0, 0.1, -0.05); b.add(k); } }
  if (spec.lampLight) { const b = hand('R'); if (b) { const f = new T.Mesh(new T.SphereGeometry(0.06, 8, 6), new T.MeshBasicMaterial({ color: spec.lampLight })); f.position.set(0, 0.25, 0); b.add(f); } }
}

// ---------------- animating ----------------
const _q = new T.Quaternion(), _e = new T.Euler(), _p = new T.Quaternion(), _pi = new T.Quaternion();
function go(Hs, layer, name, fade) {
  const full = layer + '_' + name; if (Hs.cur[layer] === full || !Hs.act[full]) return;
  const a = Hs.act[full], b = Hs.act[Hs.cur[layer]];
  a.reset(); a.setEffectiveWeight(1); a.play(); if (b) a.crossFadeFrom(b, fade, false);
  Hs.cur[layer] = full;
}
G.humanAnimate = function (m, st, dt) {
  const H = m.userData.human, p = m.position, body = m.userData.body;
  if (H.lp) { const v = Math.hypot(p.x - H.lp.x, p.z - H.lp.z) / Math.max(dt, 1e-3); H.spd += (Math.min(v, 30) - H.spd) * Math.min(1, dt * 8); } else H.lp = new T.Vector3();
  H.lp.copy(p);
  body.position.y = 0; H.inner.position.y = 0;
  const mounted = !!m.userData.mount, moving = st.moving || H.spd > 0.6;
  const atkNow = st.atk || 0; st.atk = Math.max(0, atkNow - dt * 3.5);
  if (st.aim) st.aim = Math.max(0, st.aim - dt * 0.6);   // 0.72.4: the gun comes down about two seconds after the last shot (this never counted down, so the aim pose looped for good)
  let lo = 'idle', up = 'idle';
  if (st.dead) { lo = up = 'death'; H.one = null; }
  else {
    lo = mounted ? 'ride' : moving ? (H.spd > 4.6 ? 'run' : 'walk') : 'idle';
    up = lo;
    if (atkNow > 0.85 && !H.latched) { H.latched = true; H.one = st.casting ? 'cast' : H.wclip; H.oneT = 0; }
    if (atkNow < 0.4) H.latched = false;
    if (st.ranged && (st.aim || 0) > 0.5 && !H.one && H.wclip !== 'swing' && H.wclip !== 'cast') { H.one = H.wclip; H.oneT = 0; }
    if (H.one) { H.oneT += dt; const clip = H.act['U_' + H.one]; if (!clip || H.oneT > clip.getClip().duration + 0.25) H.one = null; else up = H.one; }
    if (st.casting) up = 'cast';
  }
  if (H.cur.L === 'L_death' && lo !== 'death') { H.act.L_death.stop(); H.act.U_death.stop(); H.cur.L = H.cur.U = ''; }
  go(H, 'L', lo, lo === 'death' ? 0.1 : 0.22); go(H, 'U', up, up === lo ? 0.22 : 0.12);
  if (H.one && H.cur.U === 'U_' + H.one && H.oneT < dt * 1.5) { H.act[H.cur.U].reset().play(); }
  const ws = lo === 'walk' ? Math.max(0.7, Math.min(1.8, H.spd / 3.0)) : lo === 'run' ? Math.max(0.75, Math.min(1.6, H.spd / 7.0)) : 1;
  H.act['L_' + lo] && (H.act['L_' + lo].timeScale = ws); if (up === lo && H.act['U_' + up]) H.act['U_' + up].timeScale = ws;
  // far riders update less often
  H.acc += dt;
  const far = G.cam && p.distanceToSquared(G.cam.position) > 40 * 40;
  if (!far || H.acc > 0.066) { H.mixer.update(H.acc); H.acc = 0; }
  if (mounted) H.inner.position.y = -0.16;
  // 0.63 emotes: a pose on the stand-in limbs for a few seconds (sitting, kneeling and dancing last until the rider moves)
  if (st.emote) emotePose(H, st, dt, moving || st.dead);
  // poses other code asked for on the stand-in limbs, last frame
  for (const [k, , , bn] of PROXY) {
    const o = H.rig[k], r = o.rotation; if (!r.x && !r.y && !r.z) continue;
    if (mounted && (k === 'legL' || k === 'legR')) { r.set(0, 0, 0); continue; }
    const b = H.bones[bn]; if (!b) continue;
    _q.setFromEuler(_e.set(r.x, r.y, r.z));
    const par = b.parent && H.R.restQ[b.parent.name]; if (par) { _p.copy(par); _pi.copy(par).invert(); _q.premultiply(_pi).multiply(_p); }
    b.quaternion.premultiply(_q);
    r.set(0, 0, 0);
  }
  if (H.hunch && H.bones.spine) { _q.setFromEuler(_e.set(-H.hunch, 0, 0)); H.bones.spine.quaternion.multiply(_q); }
  H.mat.userData.uMove.value += ((mounted ? 0.35 : Math.min(1, H.spd / 7)) - H.mat.userData.uMove.value) * Math.min(1, dt * 4);
};

const EMO_LEN = { dance: 9, sit: 600, kneel: 600 };
function emotePose(H, st, dt, stop) {
  const E = st.emote; E.t += dt;
  const len = EMO_LEN[E.k] || 2.6;
  if (stop || E.t > len) { st.emote = null; H.inner.position.y = 0; return; }
  const R = H.rig, t = E.t, s = Math.sin, env = Math.min(1, t * 4, (len - t) * 3);
  const set = (k, x, y, z) => { const o = R[k]; if (o) o.rotation.set((o.rotation.x || 0) + x * env, (o.rotation.y || 0) + y * env, (o.rotation.z || 0) + z * env); };
  switch (E.k) {
    case 'wave': set('armR', -2.7, 0, 0.35 * s(t * 9)); break;
    case 'cheer': set('armR', -2.9, 0, 0); set('armL', -2.9, 0, 0); set('head', -0.25, 0, 0); break;
    case 'salute': set('armR', -1.2, 0, 0.6); set('elbowR', -2.4, 0, 0); set('head', -0.08, 0, 0); break;
    case 'tip': set('armR', -2.6 * Math.min(1, s(Math.min(t, 2.4) / 2.4 * Math.PI) * 1.6), 0, 0.3); set('head', 0.25 * s(t * 1.3), 0, 0); break;
    case 'bow': set('torso', 0.75 * s(Math.min(1, t / 2.4) * Math.PI), 0, 0); set('head', 0.3, 0, 0); break;
    case 'point': set('armR', -1.55, 0, 0); break;
    case 'laugh': set('torso', -0.18 + 0.05 * s(t * 18), 0, 0); set('head', -0.35, 0, 0); break;
    case 'clap': { const c = 0.25 * Math.abs(s(t * 10)); set('armR', -1.25, 0, 0.35 - c); set('armL', -1.25, 0, -0.35 + c); break; }
    case 'flex': set('armR', -0.5, 0, 1.3); set('armL', -0.5, 0, -1.3); set('elbowR', -2.3, 0, 0); set('elbowL', -2.3, 0, 0); set('torso', -0.1, 0, 0); break;
    case 'cry': set('head', 0.5, 0, 0); set('armR', -2.1, 0, 0.6); set('torso', 0.2, 0, 0); break;
    case 'nod': set('head', 0.3 * Math.abs(s(t * 7)), 0, 0); break;
    case 'no': set('head', 0, 0.45 * s(t * 9), 0); break;
    case 'shrug': set('armR', -0.4, 0, 0.6); set('armL', -0.4, 0, -0.6); set('head', 0, 0, 0.15); break;
    case 'dance': { const b = s(t * 7); set('armR', -1.6 + 1.2 * b, 0, 0.4); set('armL', -1.6 - 1.2 * b, 0, -0.4); set('legL', 0.5 * Math.max(0, b), 0, 0); set('legR', -0.5 * Math.min(0, b), 0, 0); set('torso', 0, 0.35 * s(t * 3.5), 0.12 * b); H.inner.position.y = 0.06 * Math.abs(b); break; }
    case 'sit': set('legL', -1.5, 0, 0.12); set('legR', -1.5, 0, -0.12); set('kneeL', 0.6, 0, 0); set('kneeR', 0.6, 0, 0); H.inner.position.y = -0.8 * env; break;
    case 'kneel': set('legL', -1.4, 0, 0); set('kneeL', 1.5, 0, 0); set('legR', 0.2, 0, 0); set('kneeR', 1.6, 0, 0); H.inner.position.y = -0.45 * env; break;
  }
}

// ---------------- what a rider, townsman or outlaw wears ----------------
const hex = (c) => '#' + ((c >>> 0) & 0xffffff).toString(16).padStart(6, '0');
const darker = (c, k) => { const r = ((c >> 16) & 255) * k, g = ((c >> 8) & 255) * k, b = (c & 255) * k; return '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); };
const SHIRT = { warden: '#c8c0a8', gunslinger: '#b8a888', lamplighter: '#d8d4c8', hexer: '#4a3a52', drifter: '#a8a070', usoldier: '#5a78a8', csoldier: '#b8ac90', madsci: '#e8e4d8' };
const OLD_HAT = { bowler: 'bowler', tophat: 'tophat', straw: 'straw', furcap: 'fur', bonnet: 'bonnet', rebozo: 'rebozo', cap: 'flatcap' };
const OLD_WPN = { rifle: 'rifle', coil: 'galvrod', gun: 'revolver', shotgun: 'shotgun', knife: 'bowie' };
function hash(s) { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
// the old box-person options (gfx.js humanoid) turned into a body, a look and clothes
G.humanSpecFromOld = function (o, info) {
  const seed = hash((info && (info.ty || '') + ':' + (info.n || '') + ':' + (info.k === 'p' ? info.i : '')) || o.seed || 1);
  const named = info && info.k === 'm' && D.MOBS[info.ty] && (D.MOBS[info.ty].named || D.MOBS[info.ty].boss);
  let sex = o.sex || (o.look === 'bonnet' || o.look === 'rebozo' || o.skirt ? 'f' : (info && info.k === 'm' && !named && !o.undead && (seed % 4 === 0)) ? 'f' : 'm');
  const look = D.defaultLook(sex, seed % D.LOOK.heritages.length, seed);
  if (o.undead) look[2] = 1;
  const gv = {}, r = (n) => (seed >>> 3) % n;
  const coat = o.col != null ? hex(o.col) : '#6a5a48';
  const cStyle = o.plate ? 'plate' : sex === 'f' && o.skirt ? 'dress' : ['frock', 'jacket', 'vest', 'shirt', 'jacket'][r(5)];
  gv.chest = [cStyle, coat, darker(o.col != null ? o.col : 0x6a5a48, 0.6), cStyle === 'plate' ? 'plate' : cStyle === 'jacket' ? 'leather' : 'weave', 0];
  gv.legs = [sex === 'f' && o.skirt ? 'skirt' : 'trousers', o.pants != null ? hex(o.pants) : '#3a3028', '#1e140c', 'weave', 0];
  gv.feet = [['boots', 'tallboots', 'boots', 'spurred'][r(4)], '#3a2618', '#1e140c', 'leather', 0];
  const hatK = o.cap === 'kepi' ? 'kepi' : o.cap === 'slouch' ? 'slouch' : OLD_HAT[o.look] || (o.hat != null ? ['stetson', 'slouch', 'flatbrim', 'highcrown'][r(4)] : null);
  if (hatK) gv.head = [hatK, o.hat != null ? hex(o.hat) : '#5a4a3a', '#2a1e14', hatK === 'straw' ? 'straw' : 'felt', 0];
  const w = o.lamp && !o.weapon ? 'lantern' : o.hex ? 'hexdoll' : OLD_WPN[o.weapon];
  if (w) gv.weapon = [w, o.stock != null ? hex(o.stock) : '#5a3a20', '#3a3c44', 'wood', 0];
  if (o.weapon === 'gun' && info && info.k === 'p') gv.offhand = ['pistol', '#5a3a20', '#3a3c44', 'wood', 0];
  if (o.plate && info && info.k === 'p') gv.shoulders = ['pauldron', '#7a7a82', '#3a3a40', 'plate', 0];
  const spec = { sex, look, gv, shirt: info && info.k === 'p' ? SHIRT[info.ty] : undefined, belt: o.belt != null ? hex(o.belt) : undefined,
    kerchief: o.kerchief != null ? hex(o.kerchief) : undefined, undead: !!o.undead, hunch: !!o.hunch, mask: o.look === 'mask', ash: !!o.ash, prop: o.prop,
    lampLight: o.lamp ? hex(o.lampCol || 0xffb040) : undefined, glow: o.lamp ? hex(o.lampCol || 0xffb040) : undefined, size: info && info.k === 'p' ? 512 : 256 };
  if (o.undead) spec.skinCol = '#9aa88e';
  if (o.child || (info && info.child)) spec.child = true;
  return spec;
};
// a player: their own look and the gear they wear (info.lk, info.gv from the server)
G.humanSpecForPlayer = function (info) {
  const lk = info.lk || D.defaultLook(hash(info.n || 'x') & 1 ? 'f' : 'm', hash(info.n || 'x') % 5, hash(info.n || 'x'));
  const gv = {}; for (const k in info.gv || {}) gv[k] = info.gv[k];
  return { sex: lk[0] === 1 ? 'f' : 'm', look: lk, gv, shirt: SHIRT[info.ty], size: 512 };
};
// called by gfx.js for every person it would have built from boxes: the Blender person if it has loaded
G.humanModel = function (o, info) {
  if (G.noHumans) return null;
  let spec;
  if (info && info.k === 'p') spec = G.humanSpecForPlayer(info);
  else spec = G.humanSpecFromOld(o, info);
  if (info && info.k === 'm' && D.MOBS[info.ty] && D.MOBS[info.ty].headless) spec.headless = true;
  if (!ready(bodyOf(spec)) || !gearA) { load(bodyOf(spec)); return null; }
  const m = G.humanBuild(spec);
  return m;
};
})();
