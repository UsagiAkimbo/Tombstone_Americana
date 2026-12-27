// TOMBSTONE: AMERICANA - 0.73: horses, mules and the Concord stagecoach. A horse is one skinned mesh: a muscled barrel,
// arched neck, a real head with jaw and ears, flowing mane and tail, jointed legs with hooves, and western tack (blanket,
// saddle with horn and cantle, fenders and stirrups, bridle and reins, saddlebags and bedroll). The coach is one more,
// its four spoked wheels turning on bones. The group keeps what js/mounts-ui.js poses: userData.legs [front left, front
// right, back left, back right], userData.tail and userData.head (the neck, resting at rotation.x -0.6).
// Needs js/spirits-gfx.js (the sculpting kit) before it.
'use strict';
(() => {
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.sculptKit) return;
const T = THREE;
const { Sculpt, assemble, mix, shade, rng, hash, C } = G.sculptKit;
const sph = new T.IcosahedronGeometry(1, 1), lo = new T.IcosahedronGeometry(1, 0), box = new T.BoxGeometry(1, 1, 1),
  cone = new T.ConeGeometry(1, 1, 5), cyl = new T.CylinderGeometry(1, 1, 1, 8), oct = new T.OctahedronGeometry(1, 0);
const torus = (r, t, arc, n) => new T.TorusGeometry(r, t, 4, n || 12, arc || Math.PI * 2);

// coat, shade under the belly and down the legs, mane, hoof, saddle leather, blanket, its stripe, eye
const COATS = {
  horse: { coat: 0x9a6a3c, under: 0x6a4424, points: 0x2a1a10, mane: 0x1e120a, hoof: 0x1e1814, saddle: 0x5a3418, blanket: 0x8a2a1e, stripe: 0xd8b070, eye: 0x100804, blaze: 0xe8dcc0 },
  stallion: { coat: 0xd4ceb8, under: 0x8a8674, points: 0x54544a, mane: 0x6a7266, hoof: 0x2a2a26, saddle: 0x241814, blanket: 0x1e2a26, stripe: 0x80c8a0, eye: 0x60ffa0, eyeGlow: 1.3, bones: true },
  mustang: { coat: 0xd0a45c, under: 0xa87c3c, points: 0x24150c, mane: 0x1e1008, hoof: 0x241a12, saddle: 0x7a421c, blanket: 0x2a5a60, stripe: 0xe8d8a8, eye: 0x100804, dorsal: true, feather: true },
  charger: { coat: 0x1c1210, under: 0x2e0e06, points: 0x0c0604, mane: 0xff5a10, hoof: 0x3a1608, saddle: 0x5a1010, blanket: 0x2a0606, stripe: 0xc88a20, eye: 0xffb020, eyeGlow: 1.6, flame: true, armor: 0x4a3a30 },
  nightmare: { coat: 0x18120f, under: 0x0c0806, points: 0x0a0605, mane: 0x240806, hoof: 0x0a0806, saddle: 0x3a1010, blanket: 0x1a0808, stripe: 0x8a1a10, eye: 0xff6a10, eyeGlow: 1.6, ragged: true, smoulder: 0xc03808 },
  pale: { coat: 0xc8d0d8, under: 0x8a98a8, points: 0x5a6878, mane: 0xe8f0ff, hoof: 0x4a5058, saddle: 0x2a2a32, blanket: 0x3a4458, stripe: 0xb0c0e0, eye: 0x80e0ff, eyeGlow: 1.6, ragged: true, smoulder: 0x80c0ff, bones: true },
  mule: { coat: 0x8a7a68, under: 0x6a5a4a, points: 0x3a302a, mane: 0x2a221e, hoof: 0x201c18, saddle: 0x4a3420, blanket: 0x5a4a34, stripe: 0x8a7a5a, eye: 0x100804, ears: 1.9, harness: true },
  team: { coat: 0x7a4a28, under: 0x52301a, points: 0x1e120a, mane: 0x140c06, hoof: 0x1a1410, saddle: 0x2a1a10, blanket: 0x5a2a1a, stripe: 0xb08a3a, eye: 0x100804, harness: true, blaze: 0xd8ccb0 },
};
// bones: 0 root, 1 neck, 2 tail, then each leg's upper and lower part
const BONES = [['root', -1, [0, 0, 0]], ['neck', 0, [0, 1.38, 0.62], [-0.6, 0, 0]], ['tail', 0, [0, 1.44, -0.84], [0.35, 0, 0]]];
const LEGS = [[-0.22, 0.62], [0.22, 0.62], [-0.23, -0.62], [0.23, -0.62]];
LEGS.forEach(([x, z], i) => BONES.push(['leg' + i, 0, [x, 1.0, z]], ['knee' + i, 3 + i * 2, [x, 0.52, z + (i < 2 ? 0.02 : -0.08)]]));

function steed(P, seed, o) {
  const k = new Sculpt(), r = rng(seed), coat = C(P.coat), under = C(P.under), pts = C(P.points), mane = C(P.mane);
  const ghost = o.ghost != null, glow = o.glow;
  const a = ghost ? 0.62 : 1;
  const ring = (c, rx, rz, col, x) => Object.assign({ c, rx, rz, col, a }, x || {});
  // barrel: deep chest, tucked waist, round haunches
  const barrel = [
    [[0, 1.2, -0.93], 0.1, 0.12], [[0, 1.25, -0.82], 0.29, 0.3], [[0, 1.24, -0.58], 0.37, 0.37], [[0, 1.19, -0.3], 0.31, 0.32],
    [[0, 1.16, 0.02], 0.32, 0.34], [[0, 1.19, 0.38], 0.35, 0.39], [[0, 1.2, 0.66], 0.33, 0.37], [[0, 1.19, 0.86], 0.22, 0.27], [[0, 1.17, 0.93], 0.07, 0.09]];
  k.loft(barrel.map((b, i) => ring(b[0], b[1], b[2], i === 3 || i === 4 ? mix(coat, under, 0.18) : coat)), { n: 12, cap0: true, cap1: true });
  for (const s of [-1, 1]) {   // shoulder and thigh muscle
    k.add(sph, { at: [s * 0.2, 1.17, 0.58], rot: [0.35, 0, 0], scl: [0.19, 0.33, 0.22], col: under, col2: coat, a });
    k.add(sph, { at: [s * 0.2, 1.2, -0.62], rot: [-0.3, 0, 0], scl: [0.21, 0.34, 0.26], col: under, col2: coat, a });
  }
  if (P.dorsal) k.tube([[0, 1.6, -0.75], [0, 1.5, -0.35], [0, 1.52, 0.35]], [0.035, 0.03, 0.035], { col: pts });
  // legs
  LEGS.forEach(([x, z], i) => {
    const front = i < 2, up = 3 + i * 2, dn = up + 1, bz = front ? 0.02 : -0.08;
    k.bone = up;
    k.loft([ring([x * 0.9, 1.18, z], 0.12, 0.17, coat), ring([x, 0.92, z + (front ? 0 : -0.02)], 0.105, 0.14, coat), ring([x, 0.7, z + bz * 0.6], 0.068, 0.085, mix(coat, pts, 0.35)), ring([x, 0.52, z + bz], 0.07, 0.084, mix(coat, pts, 0.55))], { n: 7, cap0: true, cap1: true });
    k.bone = dn;
    k.add(lo, { at: [x, 0.52, z + bz], scl: [0.072, 0.085, 0.085], col: mix(coat, pts, 0.6), a });
    k.loft([ring([x, 0.52, z + bz], 0.058, 0.068, mix(coat, pts, 0.7)), ring([x, 0.22, z + bz + (front ? 0 : 0.05)], 0.045, 0.052, pts), ring([x, 0.14, z + bz + (front ? 0.015 : 0.065)], 0.062, 0.07, P.blaze && i % 3 === 0 ? P.blaze : pts), ring([x, 0.09, z + bz + (front ? 0.03 : 0.08)], 0.055, 0.062, P.hoof)], { n: 7 });
    const hz = z + bz + (front ? 0.04 : 0.09);
    k.loft([ring([x, 0.11, hz], 0.066, 0.075, P.hoof), ring([x, 0.0, hz + 0.02], 0.095, 0.11, shade(P.hoof, 0.8))], { n: 8, cap0: true, cap1: true });
    if (P.feather) for (let j = 0; j < 7; j++) { const q = j / 7 * 6.28; k.tube([[x + Math.sin(q) * 0.045, 0.24, z + bz + 0.03 + Math.cos(q) * 0.05], [x + Math.sin(q) * 0.1, 0.07, z + bz + 0.03 + Math.cos(q) * 0.11]], [0.035, 0.004], { col: pts, n: 3, cap: false }); }
    if (P.flame) for (let j = 0; j < 4; j++) { const q = j / 4 * 6.28; k.tube([[x + Math.sin(q) * 0.07, 0.08, hz + Math.cos(q) * 0.08], [x + Math.sin(q) * 0.12, 0.3 + r() * 0.12, hz + Math.cos(q) * 0.13 - 0.12]], [0.045, 0.004], { col: 0xff6a10, glow: 1.2, sway: [0, 0.5], n: 3, cap: false }); }
  });
  // neck and head (built upright of its own frame, tipped with the neck bone at rest)
  k.bone = 1;
  const rest = new T.Matrix4().makeRotationX(-0.6), piv = new T.Vector3(0, 1.38, 0.62);
  const inv = rest.clone().invert();
  // everything below is drawn where it should LOOK at rest, then carried back into the bone's own frame
  const n = (p) => { const v = new T.Vector3(p[0], p[1], p[2]).sub(piv).applyMatrix4(inv).add(piv); return [v.x, v.y, v.z]; };
  const nadd = (geo, ob) => { const q = new T.Quaternion().setFromRotationMatrix(inv).multiply(new T.Quaternion().setFromEuler(new T.Euler(...(ob.rot || [0, 0, 0])))), e = new T.Euler().setFromQuaternion(q); return k.add(geo, Object.assign({}, ob, { at: n(ob.at), rot: [e.x, e.y, e.z] })); };
  const nloft = (rings, lo2) => k.loft(rings.map(g => Object.assign({}, g, { c: n(g.c) })), lo2);
  const ntube = (p, rad, ob) => k.tube(p.map(n), rad, ob);
  const crest = [[0, 1.55, 0.48], [0, 1.83, 0.72], [0, 2.07, 0.9], [0, 2.2, 1.06]];
  nloft([ring([0, 1.22, 0.7], 0.25, 0.3, coat), ring([0, 1.52, 0.86], 0.18, 0.27, coat), ring([0, 1.8, 0.99], 0.125, 0.21, coat), ring([0, 2.02, 1.09], 0.11, 0.16, coat)], { n: 9, cap0: true });
  // skull, jaw and muzzle, angled down and forward
  nloft([ring([0, 2.1, 0.99], 0.11, 0.12, coat), ring([0, 2.09, 1.14], 0.158, 0.17, coat), ring([0, 1.95, 1.28], 0.14, 0.14, coat), ring([0, 1.78, 1.41], 0.085, 0.092, mix(coat, pts, 0.25)), ring([0, 1.64, 1.5], 0.1, 0.1, mix(coat, pts, 0.6)), ring([0, 1.57, 1.54], 0.065, 0.06, pts)], { n: 9, cap0: true, cap1: true });
  if (P.blaze) ntube([[0, 2.2, 1.22], [0, 2.04, 1.38], [0, 1.84, 1.47], [0, 1.69, 1.585]], [0.045, 0.04, 0.026, 0.035], { col: P.blaze, flat: 0.5 });
  for (const s of [-1, 1]) {
    nadd(sph, { at: [s * 0.135, 1.93, 1.2], scl: [0.07, 0.11, 0.09], col: coat, a });   // cheek
    nadd(sph, { at: [s * 0.14, 2.085, 1.22], scl: [0.033, 0.042, 0.05], col: P.eye, glow: P.eyeGlow || 0 });
    nadd(box, { at: [s * 0.14, 2.14, 1.21], rot: [0.75, 0, 0], scl: [0.06, 0.028, 0.13], col: shade(coat, 0.75), a });   // brow
    nadd(sph, { at: [s * 0.066, 1.625, 1.575], scl: [0.024, 0.032, 0.018], col: 0x0a0504 });   // nostril
    const eh = P.ears || 1;
    nadd(cone, { at: [s * (0.095 + (eh - 1) * 0.05), 2.27 + eh * 0.09, 1.04], rot: [-0.1, 0, -s * (0.2 + (eh - 1) * 0.15)], scl: [0.062, 0.21 * eh, 0.04], col: coat, col2: pts, a });
    nadd(cone, { at: [s * (0.095 + (eh - 1) * 0.05), 2.265 + eh * 0.085, 1.062], rot: [-0.1, 0, -s * (0.2 + (eh - 1) * 0.15)], scl: [0.033, 0.15 * eh, 0.02], col: mix(coat, 0x6a3a30, 0.5), a });
  }
  if (P.bones) {   // the Scorch gave him back with his skull showing
    const b = 0xe8e0c8;
    nloft([ring([0, 2.13, 1.15], 0.135, 0.152, b), ring([0, 1.97, 1.31], 0.12, 0.13, b), ring([0, 1.79, 1.43], 0.074, 0.08, shade(b, 0.85))], { n: 9, arc: [-1.35, 1.35] });
    for (const s of [-1, 1]) { nadd(sph, { at: [s * 0.13, 2.085, 1.235], scl: [0.04, 0.062, 0.062], col: 0x0a0806 }); nadd(sph, { at: [s * 0.156, 2.085, 1.245], scl: [0.022, 0.033, 0.033], col: P.eye, glow: 1.5 }); }
    k.bone = 0;
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) k.tube([[s * 0.19, 1.5, 0.33 - i * 0.17], [s * 0.345, 1.25, 0.34 - i * 0.17], [s * 0.3, 0.96, 0.38 - i * 0.17]], [0.02, 0.028, 0.012], { col: b, n: 4 });
    k.bone = 1;
  }
  if (P.armor != null) {
    nloft([ring([0, 2.14, 1.15], 0.14, 0.16, P.armor), ring([0, 1.97, 1.31], 0.13, 0.135, shade(P.armor, 1.3)), ring([0, 1.8, 1.43], 0.08, 0.082, P.armor)], { n: 8, arc: [-1.2, 1.2] });
    nadd(cone, { at: [0, 2.3, 1.24], rot: [0.55, 0, 0], scl: [0.05, 0.3, 0.05], col: 0xd8b060 });
    k.bone = 0; for (let i = 0; i < 4; i++) k.add(torus(0.33, 0.03, Math.PI, 10), { at: [0, 1.17, 0.66 + i * 0.07], scl: [1.02 - i * 0.12, 1.12 - i * 0.1, 1], rot: [0, 0, Math.PI], col: i % 2 ? P.armor : 0xb08030 }); k.bone = 1;
  }
  // mane and forelock: long locks falling off the crest
  const fire = !!P.flame;
  const lock = (from, to, w, ci) => ntube([from, [(from[0] + to[0]) / 2 * 1.2, (from[1] + to[1]) / 2 + 0.05, (from[2] + to[2]) / 2], to], [w, w * 0.8, 0.004],
    { col: fire ? (ci % 2 ? 0xff7a10 : 0xffb028) : ci % 2 ? mane : shade(mane, 1.5), glow: fire ? 0.95 : P.smoulder && ci % 4 === 0 ? 0.8 : 0, sway: [0, fire ? 0.5 : 0.25, fire ? 1.2 : 0.7], n: 3, flat: 0.45, cap: false, a: ghost ? 0.55 : 1 });
  const at = (t) => { const i = Math.min(2, Math.floor(t * 3)), f = t * 3 - i, p = crest[i], q = crest[i + 1]; return [0, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f]; };
  const nl = P.harness && P.ears ? 9 : 18;
  for (let i = 0; i < nl; i++) {
    const t = i / (nl - 1), p = at(t), s = i % 5 === 4 ? 1 : -1, len = (P.ears ? 0.14 : 0.3) + r() * 0.16;
    lock([0, p[1] + 0.03, p[2]], [s * (0.2 + r() * 0.1), p[1] - len + (fire ? len * 1.45 : 0), p[2] - 0.16 - r() * 0.1], 0.065, i);
    if (i % 2 === 0) lock([0, p[1], p[2]], [s * 0.04, p[1] + (fire ? 0.34 : 0.1), p[2] - 0.2], 0.05, i + 1);
  }
  for (let i = 0; i < 4; i++) lock([(i - 1.5) * 0.04, 2.23, 1.1], [(i - 1.5) * 0.11, 2.02 + (fire ? 0.45 : 0) - r() * 0.08, fire ? 1.0 : 1.34], 0.038, i);
  // bridle
  const lea = shade(P.saddle, 0.8), brass = 0xc8a040;
  if (!ghost) {
    nadd(torus(0.103, 0.014), { at: [0, 1.72, 1.45], rot: [0.95, 0, 0], col: lea });
    nadd(torus(0.163, 0.014), { at: [0, 2.08, 1.15], rot: [0.7, 0, 0], col: lea });
    for (const s of [-1, 1]) {
      ntube([[s * 0.115, 2.17, 1.07], [s * 0.155, 1.93, 1.24], [s * 0.1, 1.72, 1.45], [s * 0.095, 1.66, 1.5]], [0.014, 0.014, 0.014, 0.014], { col: lea, n: 3 });
      nadd(torus(0.032, 0.01, 0, 8), { at: [s * 0.112, 1.65, 1.49], rot: [0, Math.PI / 2, 0], col: brass, glow: 0.2 });
      if (!P.harness) ntube([[s * 0.11, 1.65, 1.49], [s * 0.21, 1.52, 1.12], [s * 0.17, 1.64, 0.6], [s * 0.05, 1.66, 0.36]], [0.012, 0.012, 0.012, 0.012], { col: lea, n: 3 });
    }
  }
  k.bone = 0;
  // tail: a full fall of hair
  k.bone = 2;
  for (let i = 0; i < 16; i++) {
    const q = i / 16 * 6.28, x = Math.sin(q) * 0.06, len = 0.75 + r() * 0.3;
    k.tube([[x * 0.4, 1.46, -0.86], [x * 1.9, 1.33 - r() * 0.05, -1.12 + Math.cos(q) * 0.06], [x * 2.6, 1.3 - len * 0.62, -1.17 + Math.cos(q) * 0.1], [x * 1.3, 1.36 - len * 1.08, -1.08]], [0.045, 0.07, 0.055, 0.004],
      { col: fire ? (i % 2 ? 0xff6a10 : 0xffb028) : i % 3 ? mane : shade(mane, 1.5), glow: fire ? 0.9 : P.smoulder && i % 4 === 0 ? 0.8 : 0, sway: [0, 0.1, 0.45, 0.9], n: 3, flat: 0.55, cap: false, a: ghost ? 0.55 : 1 });
  }
  k.bone = 0;
  if (P.ragged) for (let i = 0; i < 16; i++) {   // ghost-light streaming off the belly and legs
    const s = i % 2 ? 1 : -1, z = -0.75 + r() * 1.5, y = 0.45 + r() * 0.65, x = s * (y > 0.9 ? 0.3 : 0.22);
    k.tube([[x, y, z], [x * 1.25, y + 0.02 - r() * 0.1, z - 0.2], [x * 1.3, y + 0.04 + r() * 0.12, z - 0.42]], [0.022, 0.016, 0.002], { col: P.smoulder, glow: 0.8, a: [0.35, 0.2, 0.02], sway: [0.2, 0.9, 1.8], n: 3, cap: false });
  }
  // ---- tack ----
  const arc = [-2.05, 2.05];
  const over = (z0, z1, lift, col, col2) => {   // a cloth or strap lying over the back
    const rings = [];
    for (let i = 0; i <= 3; i++) { const z = z0 + (z1 - z0) * i / 3, t = (z + 0.3) / 0.68, rx = 0.31 + Math.max(0, t) * 0.04, ry = 0.32 + Math.max(0, t) * 0.07, cy = 1.19 + Math.max(0, t) * 0.0; rings.push({ c: [0, cy, z], rx: rx + lift, rz: ry + lift, col: i === 0 || i === 3 ? (col2 != null ? col2 : col) : col }); }
    k.loft(rings, { n: 12, arc });
  };
  if (P.harness) {
    over(0.34, 0.46, 0.03, lea); over(-0.62, -0.52, 0.035, lea);
    const t = new T.Matrix4().makeRotationX(-0.35);
    k.add(torus(0.29, 0.06, 0, 14), { at: [0, 1.32, 0.82], rot: [-0.5, 0, 0], scl: [0.82, 1.14, 1], col: shade(P.saddle, 1.2) });
    k.add(torus(0.29, 0.018, 0, 14), { at: [0, 1.33, 0.87], rot: [-0.5, 0, 0], scl: [0.8, 1.12, 1], col: brass, glow: 0.15 });
    for (const s of [-1, 1]) k.tube([[s * 0.27, 1.22, 0.84], [s * 0.38, 1.18, 0.1], [s * 0.4, 1.14, -0.8], [s * 0.3, 0.9, -1.15]], [0.022, 0.022, 0.022, 0.022], { col: lea, n: 3 });
  } else {
    over(-0.4, 0.33, 0.035, P.blanket, P.stripe);
    over(-0.34, -0.3, 0.043, P.stripe);
    over(-0.27, 0.21, 0.06, P.saddle);
    // the seat, its horn and cantle
    k.loft([{ c: [0, 1.535, -0.27], rx: 0.2, rz: 0.085, col: shade(P.saddle, 1.1) }, { c: [0, 1.52, -0.12], rx: 0.17, rz: 0.065, col: P.saddle }, { c: [0, 1.545, 0.06], rx: 0.12, rz: 0.06, col: P.saddle }, { c: [0, 1.6, 0.19], rx: 0.09, rz: 0.075, col: shade(P.saddle, 1.2) }], { n: 9, cap0: true, cap1: true });
    k.add(torus(0.17, 0.047, Math.PI, 10), { at: [0, 1.545, -0.29], rot: [-0.25, 0, 0], scl: [1, 0.85, 1], col: shade(P.saddle, 1.15) });
    k.tube([[0, 1.6, 0.19], [0, 1.73, 0.23]], [0.038, 0.03], { col: lea }); k.add(cyl, { at: [0, 1.74, 0.232], scl: [0.062, 0.028, 0.062], col: brass, glow: 0.15 });
    over(0.14, 0.2, 0.02, lea);   // cinch
    k.add(torus(0.355, 0.022, Math.PI * 2, 18), { at: [0, 1.19, 0.17], scl: [1, 1.07, 1], col: lea });
    for (const s of [-1, 1]) {
      // fender, stirrup, concho and saddlebag
      k.loft([{ c: [s * 0.37, 1.42, 0.0], rx: 0.02, rz: 0.13, col: P.saddle }, { c: [s * 0.425, 1.08, 0.04], rx: 0.02, rz: 0.11, col: P.saddle }, { c: [s * 0.43, 0.8, 0.06], rx: 0.018, rz: 0.075, col: lea }], { n: 8, cap1: true });
      k.add(torus(0.08, 0.02, 0, 10), { at: [s * 0.44, 0.72, 0.065], rot: [0, Math.PI / 2, 0], scl: [1, 1.15, 1], col: 0x6a5a40 });
      k.add(sph, { at: [s * 0.385, 1.36, -0.02], scl: [0.018, 0.04, 0.04], col: brass, glow: 0.25 });
      k.add(box, { at: [s * 0.37, 1.3, -0.47], rot: [0, 0, s * 0.16], scl: [0.12, 0.28, 0.27], col: P.saddle });
      k.add(box, { at: [s * 0.385, 1.42, -0.47], rot: [0, 0, s * 0.16], scl: [0.13, 0.09, 0.29], col: shade(P.saddle, 1.3) });
      k.add(sph, { at: [s * 0.45, 1.37, -0.47], scl: [0.015, 0.025, 0.025], col: brass, glow: 0.25 });
      k.tube([[s * 0.3, 1.15, 0.8], [s * 0.34, 1.34, 0.45], [s * 0.3, 1.5, 0.22]], [0.018, 0.018, 0.018], { col: lea, n: 3 });   // breast collar
    }
    k.add(torus(0.3, 0.02, Math.PI, 10), { at: [0, 1.15, 0.83], rot: [Math.PI / 2, 0, 0], scl: [1, 0.5, 1], col: lea });
    k.add(cyl, { at: [0, 1.58, -0.43], rot: [0, 0, Math.PI / 2], scl: [0.1, 0.62, 0.1], col: shade(P.blanket, 0.8) });   // bedroll
    for (const s of [-1, 1]) k.add(cyl, { at: [s * 0.2, 1.58, -0.43], rot: [0, 0, Math.PI / 2], scl: [0.106, 0.04, 0.106], col: lea });
    k.add(torus(0.12, 0.018, 0, 12), { at: [0.36, 1.43, 0.16], rot: [0, Math.PI / 2, 0], col: 0xb89a60 }); k.add(torus(0.1, 0.018, 0, 12), { at: [0.385, 1.43, 0.16], rot: [0.2, Math.PI / 2, 0], col: 0xa8884c });   // lariat
  }
  const bones = BONES.map(b => b.slice());
  return { k, bones };
}
// a horse ready to place: kind from COATS; o: {ghost: colour (a spectre), glow}
function makeHorse(kind, o) {
  o = o || {}; let P = COATS[kind] || COATS.horse;
  if (o.ghost != null) { const c = C(o.ghost); P = Object.assign({}, P, { coat: c, under: shade(c, 0.6), points: shade(c, 0.35), mane: shade(c, 0.5), hoof: shade(c, 0.3), eye: C(o.glow), eyeGlow: 1.8, ragged: true, smoulder: C(o.glow), bones: true }); }
  const e = assemble('horse:' + kind + (o.ghost != null ? ':' + C(o.ghost).getHexString() : ''), () => steed(P, hash(kind), o),
    o.ghost != null ? { ghost: true, rim: o.glow, rimK: 0.45 } : { rim: P.smoulder != null ? P.smoulder : P.flame ? 0xc04000 : 0x8a6a40, rimK: P.smoulder != null || P.flame ? 0.4 : 0.1 });
  const g = e.root, L = e.L;
  e.body.userData.rig = {};
  g.userData.legs = [L.leg0, L.leg1, L.leg2, L.leg3]; g.userData.knees = [L.knee0, L.knee1, L.knee2, L.knee3];
  g.userData.tail = L.tail; g.userData.head = L.neck; g.userData.kind = kind; g.userData.h = 2.4;
  return g;
}
// one stride: the same diagonal pairs as before, now with knees and hocks that fold as the leg swings through
function gait(h, ph, moving) {
  const gal = moving ? Math.sin(ph) : 0, co = moving ? Math.cos(ph) : 0, u = h.userData;
  u.legs.forEach((l, i) => {
    const s = i === 0 || i === 3 ? 1 : -1;
    l.rotation.x = gal * 0.65 * s;
    u.knees[i].rotation.x = moving ? Math.max(0, -co * s) * (i < 2 ? 1.3 : -0.95) : 0;
  });
  u.tail.rotation.x = 0.35 + Math.abs(gal) * 0.3 + (moving ? 0.35 : 0);
  u.head.rotation.x = -0.6 + gal * 0.08 + (moving ? 0.06 : Math.sin(performance.now() / 1400) * 0.04);
  G.sculptKit.uTime.value = performance.now() / 1000;
}
G.makeHorse = makeHorse; G.horseGait = gait;

// ================= the Concord stagecoach =================
const WHEELS = [[-0.95, 0.56, 0.42, 0.56], [0.95, 0.56, 0.42, 0.56], [-0.98, 0.74, -1.45, 0.74], [0.98, 0.74, -1.45, 0.74]];
function coachMesh() {
  const k = new Sculpt(), r = rng(73);
  const red = 0x8a1e14, red2 = 0xb0342a, gold = 0xd8a838, black = 0x17110d, lea = 0x4a2c18, wood = 0x6a4224, straw = 0xc8a22c, iron = 0x2a2a2e;
  // the body: round-bellied, on leather thoroughbraces
  const hull = [[-1.72, 1.24, 0.6, 0.44], [-1.45, 1.66, 0.82, 0.74], [-0.95, 1.6, 0.87, 0.82], [-0.3, 1.6, 0.87, 0.82], [0.2, 1.67, 0.82, 0.74], [0.48, 1.8, 0.66, 0.52]];
  // a squared oval (more like a coach than a barrel)
  const pts = (rx, ry, cy, z) => { const out = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); out.push([Math.sign(s) * Math.pow(Math.abs(s), 0.62) * rx, cy + Math.sign(c) * Math.pow(Math.abs(c), c > 0 ? 0.4 : 0.85) * ry, z]); } return out; };
  const rings = hull.map(h => pts(h[2], h[3], h[1], h[0]));
  const quad = (a, b, c, d, col) => { const v = [a, b, c, d].map(p => new T.Vector3(...p)), cc = C(col); for (const t of [[0, 1, 2], [0, 2, 3]]) k.tri(t.map(i => v[i]), [cc, cc, cc], [1, 1, 1], [0, 0, 0], [0, 0, 0], [0, 0, 0]); };
  for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < 14; j++) quad(rings[i][j], rings[i + 1][j], rings[i + 1][j + 1], rings[i][j + 1], j === 0 || j === 13 ? black : j >= 5 && j <= 8 ? shade(red, 0.7) : red);
  for (const e of [0, rings.length - 1]) { const h = hull[e], mid = [0, h[1], h[0]]; for (let j = 0; j < 14; j++) quad(mid, rings[e][j], rings[e][j + 1], mid, shade(red, 0.85)); }
  // roof with its rail and the luggage
  k.add(box, { at: [0, 2.43, -0.62], scl: [1.58, 0.09, 1.82], col: black });
  for (const s of [-1, 1]) { k.tube([[s * 0.76, 2.62, -1.5], [s * 0.76, 2.62, 0.26]], [0.022, 0.022], { col: gold, glow: 0.12 }); for (let i = 0; i < 5; i++) k.tube([[s * 0.76, 2.46, -1.5 + i * 0.44], [s * 0.76, 2.62, -1.5 + i * 0.44]], [0.018, 0.018], { col: gold, glow: 0.12 }); }
  k.tube([[-0.76, 2.62, -1.5], [0.76, 2.62, -1.5]], [0.022, 0.022], { col: gold, glow: 0.12 });
  const trunk = (at, s, col, ry) => { k.add(box, { at, rot: [0, ry, 0], scl: s, col }); for (const q of [-0.3, 0.3]) k.add(box, { at: [at[0] + Math.cos(ry) * q * s[0], at[1] + 0.005, at[2] - Math.sin(ry) * q * s[0]], rot: [0, ry, 0], scl: [0.06, s[1] + 0.02, s[2] + 0.02], col: black }); };
  trunk([-0.3, 2.65, -1.1], [0.72, 0.34, 0.46], lea, 0.15); trunk([0.35, 2.6, -0.55], [0.5, 0.25, 0.62], 0x6a5a34, -0.2); trunk([-0.2, 2.9, -1.05], [0.46, 0.18, 0.34], 0x2a3a4a, -0.3);
  k.add(cyl, { at: [0.05, 2.6, 0.02], rot: [0, 0, Math.PI / 2], scl: [0.15, 1.05, 0.15], col: 0x8a7a58 });
  // rear boot: a leather cover strapped over the mail
  k.loft([{ c: [0, 1.55, -1.66], rx: 0.66, rz: 0.46, col: lea }, { c: [0, 1.45, -1.98], rx: 0.66, rz: 0.4, col: shade(lea, 0.85) }, { c: [0, 1.32, -2.12], rx: 0.55, rz: 0.24, col: shade(lea, 0.7) }], { n: 8, cap1: true });
  for (const s of [-0.35, 0.35]) k.add(box, { at: [s, 1.5, -1.93], rot: [-0.25, 0, 0], scl: [0.08, 0.82, 0.5], col: black });
  // doors, windows with rolled leather curtains, gold lining
  for (const s of [-1, 1]) {
    const x = s * 0.872;
    const pane = (z, w) => { k.add(box, { at: [x, 1.98, z], scl: [0.03, 0.46, w], col: 0x1a1410 }); k.add(box, { at: [x + s * 0.008, 2.19, z], scl: [0.035, 0.09, w], col: lea }); k.add(box, { at: [x + s * 0.01, 1.735, z], scl: [0.04, 0.03, w + 0.06], col: gold, glow: 0.1 }); for (const q of [-1, 1]) k.add(box, { at: [x + s * 0.008, 1.98, z + q * (w / 2 + 0.02)], scl: [0.035, 0.5, 0.035], col: gold, glow: 0.1 }); };
    pane(-0.62, 0.42); pane(-1.17, 0.3); pane(-0.07, 0.3);
    k.add(box, { at: [x + s * 0.005, 1.38, -0.62], scl: [0.03, 0.6, 0.62], col: red2 });
    for (const [y, h] of [[1.68, 0.025], [1.08, 0.025]]) k.add(box, { at: [x + s * 0.025, y, -0.62], scl: [0.02, h, 0.56], col: gold, glow: 0.12 });
    for (const q of [-0.9, -0.34]) k.add(box, { at: [x + s * 0.025, 1.38, q], scl: [0.02, 0.6, 0.025], col: gold, glow: 0.12 });
    k.add(oct, { at: [x + s * 0.035, 1.38, -0.62], scl: [0.02, 0.15, 0.2], col: gold, glow: 0.2 });
    k.add(sph, { at: [x + s * 0.035, 1.48, -0.4], scl: 0.035, col: gold, glow: 0.3 });
    k.add(box, { at: [x - s * 0.03, 2.33, -0.62], scl: [0.05, 0.1, 1.5], col: gold, glow: 0.1 });
    // thoroughbrace and springs
    k.tube([[s * 0.66, 1.3, -1.98], [s * 0.66, 0.78, -1.2], [s * 0.66, 0.7, -0.5], [s * 0.66, 0.82, 0.25], [s * 0.66, 1.25, 0.75]], [0.06, 0.06, 0.06, 0.06, 0.06], { col: lea, flat: 0.6 });
    k.tube([[s * 0.66, 0.62, -1.95], [s * 0.66, 0.9, -2.05], [s * 0.66, 1.34, -1.98]], [0.055, 0.045, 0.035], { col: iron });
    k.tube([[s * 0.66, 0.56, 0.6], [s * 0.66, 0.95, 0.9], [s * 0.66, 1.3, 0.75]], [0.055, 0.045, 0.035], { col: iron });
    k.tube([[s * 0.56, 0.62, -1.95], [s * 0.5, 0.58, 0.6]], [0.06, 0.06], { col: straw });
    // lamps
    const lx = s * 0.83, lz = 0.62;
    k.add(oct, { at: [lx, 2.07, lz], scl: [0.08, 0.15, 0.08], col: 0xffc860, glow: 1.3 });
    k.add(cone, { at: [lx, 2.27, lz], scl: [0.13, 0.11, 0.13], col: iron }); k.add(cyl, { at: [lx, 1.9, lz], scl: [0.07, 0.05, 0.07], col: gold, glow: 0.15 });
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.add(box, { at: [lx + a * 0.063, 2.07, lz + b * 0.063], scl: [0.014, 0.3, 0.014], col: gold });
    k.tube([[s * 0.66, 1.95, 0.46], [lx, 1.9, lz]], [0.022, 0.022], { col: iron });
  }
  // driver's box and footboard
  k.add(box, { at: [0, 1.66, 0.82], scl: [1.34, 0.34, 0.6], col: red, col2: red2 });
  k.add(box, { at: [0, 1.88, 0.85], scl: [1.38, 0.11, 0.54], col: lea });
  k.add(box, { at: [0, 2.14, 0.55], rot: [-0.18, 0, 0], scl: [1.34, 0.4, 0.07], col: black });
  k.add(box, { at: [0, 1.38, 1.3], rot: [-0.5, 0, 0], scl: [1.26, 0.06, 0.55], col: wood });
  k.add(box, { at: [0, 1.62, 1.55], rot: [0.3, 0, 0], scl: [1.3, 0.3, 0.06], col: black });
  for (const s of [-1, 1]) { k.tube([[s * 0.68, 1.88, 0.6], [s * 0.7, 2.08, 0.85], [s * 0.68, 1.92, 1.1]], [0.025, 0.025, 0.025], { col: iron }); k.tube([[s * 0.55, 1.2, 0.5], [s * 0.6, 1.3, 1.45]], [0.05, 0.04], { col: straw }); }
  // axles, tongue, doubletree
  for (const [y, z, x] of [[0.56, 0.42, 0.95], [0.74, -1.45, 0.98]]) k.tube([[-x, y, z], [x, y, z]], [0.07, 0.07], { col: straw });
  k.tube([[0, 0.56, 0.42], [0, 0.82, 1.7], [0, 0.95, 3.5]], [0.075, 0.06, 0.04], { col: straw });
  k.tube([[-0.8, 0.72, 1.45], [0.8, 0.72, 1.45]], [0.045, 0.045], { col: wood });
  for (const s of [-1, 1]) for (const x of [0.24, 0.76]) k.tube([[s * x, 0.72, 1.45], [s * x * 1.02, 1.06, 2.9]], [0.016, 0.016], { col: black, n: 3 });
  // spoked wheels, each on its own bone
  WHEELS.forEach(([x, y, z, rad], i) => {
    k.bone = i + 1;
    const rot = [0, Math.PI / 2, 0];
    k.add(torus(rad - 0.04, 0.042, 0, 20), { at: [x, y, z], rot, col: straw });
    k.add(torus(rad, 0.026, 0, 20), { at: [x, y, z], rot, col: iron });
    k.add(cyl, { at: [x, y, z], rot: [0, 0, Math.PI / 2], scl: [0.11, 0.2, 0.11], col: red });
    k.add(cyl, { at: [x + Math.sign(x) * 0.11, y, z], rot: [0, 0, Math.PI / 2], scl: [0.05, 0.05, 0.05], col: gold, glow: 0.2 });
    for (let j = 0; j < 12; j++) { const a = j / 12 * Math.PI * 2; k.tube([[x, y, z], [x, y + Math.sin(a) * (rad - 0.05), z + Math.cos(a) * (rad - 0.05)]], [0.032, 0.022], { col: straw, n: 4, cap: false }); }
  });
  k.bone = 0;
  return { k, bones: [['root', -1, [0, 0, 0]]].concat(WHEELS.map((w, i) => ['wheel' + i, 0, [w[0], w[1], w[2]]])) };
}
G.makeCoach = function () {
  const e = assemble('coach', coachMesh, { rim: 0x8a5a30, rimK: 0.1 });
  const g = e.root; e.body.userData.rig = {};
  const team = []; for (const x of [-0.52, 0.52]) { const h = makeHorse('team'); h.scale.setScalar(0.9); h.position.set(x, 0, 2.8); g.add(h); team.push(h); }
  g.userData.wheels = [e.L.wheel0, e.L.wheel1, e.L.wheel2, e.L.wheel3]; g.userData.team = team;
  return g;
};
})();
