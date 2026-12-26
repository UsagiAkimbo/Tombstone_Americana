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
  F.b.geo(geo, X, F.y + yy, Z, across ? wDepth : wFront, rise, across ? wFront : wDepth, col, ridgeX ? 0 : Math.PI / 2);
}
const stoop = (F, u, v, col) => { for (let i = 0; i < 4; i++) F.box(u, 0.25 + i * 0.3, v + 2.2 - i * 0.45, 2.2, 0.5 + i * 0.6 * 0, 0.6, col); };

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
      if (kind !== 'hall') F.box(0, 3.0, v + 0.9, L - 0.4, 0.12, 1.8, pick(r, [0x7a2a22, 0x2a5a3a, 0x2a3a6a, 0x8a7a30, 0x5a2a4a]), 0.25); }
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
    F.box(L * 0.3, hh + 2.6, -v * 0.2, 0.7, 2.2, 0.7, 0x6a4a3a);
    return;
  }
  if (kind === 'dutch' || kind === 'inn' || kind === 'smithy') {   // Hudson Dutch: fieldstone walls, a steep roof, a stepped gable to the street
    const stone = pick(r, [0x8a8274, 0x9a9080, 0x7a7466, 0xa49a88]), hh = Math.min(h, kind === 'inn' ? 7.5 : 5.5);
    F.box(0, hh / 2, 0, L, hh, Dp, stone);
    if (kind === 'inn') roofAt(F, GABLE, 0, hh, 0, L + 0.6, 4.6, Dp + 0.8, 0x6a3a2a);
    else { roofAt(F, GABLE, 0, hh, 0, L + 0.4, 4.2, Dp + 0.6, SLATE, true);
      for (let i = 0; i < 4; i++) F.box(0, hh + 0.5 + i * 1.0, v - 0.1, L - i * (L / 4.5), 1.0, 0.5, stone); }   // stepped gable on the street
    windows(F, kind === 'inn' ? 2 : 1, 1.8, 3.2, 3.0, WIN, 0x2a4a3a); F.box(0, 1.3, v + 0.06, 1.3, 2.6, 0.1, 0x3a2414);
    F.box(0, 2.2, v + 0.06, 1.5, 0.2, 0.14, 0xe0d8c0);
    if (kind === 'inn') { F.box(L / 2 - 1, 3.2, v + 0.8, 0.12, 0.12, 1.6, IRON); F.box(L / 2 - 1, 2.7, v + 1.5, 1.2, 0.9, 0.08, 0x7a5a2a); lamp(0, 3, v + 2.2); F.glow(-L / 4, 1.8, v + 0.06, 2.4, 1.6, 0.06, 0xffc070); }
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
function lamps(group, hf, pts) {
  const inst = instancer(group), pb = new G.Builder(); pb.cyl(0, 2, 0, 0.08, 4, 0x2a2a2e, 6); pb.box(0, 4.1, 0, 0.5, 0.2, 0.5, 0x2a2a2e);
  inst(pb.mesh().geometry, vcol(new T.MeshLambertMaterial({ color: 0xffffff })), pts, (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]), p[1]); c.setRGB(1, 1, 1); });
  const head = new T.BoxGeometry(0.36, 0.5, 0.36); head.translate(0, 3.75, 0);
  inst(head, new T.MeshLambertMaterial({ color: 0xffe0a0, emissive: 0xffb050, emissiveIntensity: 0.9 }), pts, (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]), p[1]); c.setRGB(1, 1, 1); });
}
function ship(b, x, z, ry, y, kind) {   // a moored ship: hull, deck, masts or a steamer's stacks and paddle boxes
  const c = Math.cos(ry), s = Math.sin(ry), P = (u, v) => [x + u * s + v * c, z + u * c - v * s];
  const hull = kind === 'steamer' ? 0xe8e4da : 0x2a2420;
  b.box(x, y + 0.6, z, kind === 'steamer' ? 7 : 6, 2.4, kind === 'steamer' ? 34 : 26, hull, ry); b.box(x, y + 1.9, z, kind === 'steamer' ? 6.4 : 5.6, 0.2, kind === 'steamer' ? 33 : 25, 0x8a6a48, ry);
  if (kind === 'steamer') {
    b.box(x, y + 3.2, z, 5.4, 2.4, 22, 0xf0ece4, ry); b.box(x, y + 4.6, z, 4.4, 0.3, 20, 0x5a2a22, ry);
    for (const v of [-1, 1]) { const [px, pz] = P(0, v * 3.9); b.cyl(px, y + 2.2, pz, 2.6, 0.8, 0xe0dcd0, 14); }
    for (const u of [-3, 3]) { const [px, pz] = P(u, 0); b.cyl(px, y + 8, pz, 0.6, 8, 0x1a1a1a, 8); }
    const [bx2, bz2] = P(0, 0); b.box(bx2, y + 9, bz2, 0.2, 0.2, 10, 0x1a1a1a, ry);
  } else {
    for (const [u, hh] of [[-8, 16], [0, 19], [7, 15]]) { const [px, pz] = P(u, 0); b.cyl(px, y + 1.9 + hh / 2, pz, 0.22, hh, 0x5a4030, 6); b.box(px, y + 1.9 + hh * 0.6, pz, 7, 0.16, 0.16, 0x5a4030, ry + Math.PI / 2); b.box(px, y + 1.9 + hh * 0.85, pz, 5, 0.14, 0.14, 0x5a4030, ry + Math.PI / 2); }
    const [bpx, bpz] = P(15, 0); b.box(bpx, y + 3, bpz, 0.2, 0.2, 8, 0x5a4030, ry, 0.5);
  }
}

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
  const b = new G.Builder(), glow = new G.Builder(), lights = { n: 0 };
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
  for (let z = -290; z < 290; z += 26) { const x = railX(z) - 5, y0 = hf(x, z); b.box(x, y0 + 4, z, 0.3, 8, 0.3, 0x4a3a2c); b.box(x, y0 + 7.5, z, 0.2, 0.2, 2.4, 0x4a3a2c); }
  // the Albany wharf, its pilings and a Hudson River steamboat; a canal boat at the lock
  for (let z = -250; z < -188; z += 3) b.box(railX(z) + 9, 0.95, z, 8, 0.2, 2.8, 0x7a5e40);
  for (let z = -250; z < -188; z += 6) b.cyl(railX(z) + 13.2, -0.6, z, 0.25, 3.4, 0x4a3a28, 6);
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
  for (const [x, z] of [[-214, -55], [-212, -68], [-198, -70]]) b.cyl(x, hf(x, z) + 0.6, z, 0.6, 1.2, 0x6a4a2a, 10);
  glow.box(-208, hf(-208, -64) + 1.6, -64, 0.5, 0.7, 0.5, 0x80ffc0);
  // Granny Hemlock's cabin in the Pine Bush, with a green glow
  { const x = -254, z = -146, y = hf(x, z); b.box(x, y + 1.6, z, 6, 3.2, 5, 0x5a4430); b.geo(GABLE, x, y + 3.2, z, 6.6, 2.4, 5.6, 0x3a3028); glow.box(x + 3.05, y + 1.4, z, 0.1, 0.9, 0.9, 0x80ff90); }
  // Sleepy Hollow: the burying ground, split-rail fences, the pumpkin fields, the bridge over the Pocantico
  for (let i = 0; i < 60; i++) { const a = r() * 6.28, d = 3 + Math.sqrt(r()) * 17, x = -88 + Math.cos(a) * d, z = 232 + Math.sin(a) * d * 0.8; if (W.blocked(x, z, 1, map)) continue; b.box(x, hf(x, z) + 0.5, z, 0.7, 1.0 + r() * 0.5, 0.18, r() < 0.5 ? 0x8a8a84 : 0x6a6a66, 1.57 + (r() - 0.5) * 0.3, (r() - 0.5) * 0.2); }
  const fence = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), n = Math.ceil(L / 3); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = hf(x, z); b.box(x, y + 0.55, z, 0.12, 0.12, 3.2, 0x6a5440, a, 0.06); b.box(x, y + 0.95, z, 0.12, 0.12, 3.2, 0x6a5440, a, -0.05); b.box(x0 + (x1 - x0) * k / n, hf(x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n) + 0.6, z0 + (z1 - z0) * k / n, 0.18, 1.2, 0.18, 0x5a4430); } };
  fence(14, 120, 74, 120); fence(14, 176, 74, 176); fence(14, 120, 14, 176); fence(-60, 60, 60, 60); fence(-60, 136, 40, 136); fence(-60, 60, -60, 136);
  fence(-110, 214, -110, 250); fence(-110, 250, -66, 250);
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
  const b = new G.Builder(), glow = new G.Builder(), lights = { n: 0 };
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
  for (let i = 0; i < 40; i++) { const x = -44 + r() * 34, z = 146 + r() * 30; if (W.blocked(x, z, 0.8, map)) continue; b.box(x, hf(x, z) + 0.5, z, 0.7, 1.0 + r() * 0.4, 0.18, 0x7a7a74, 1.57 + (r() - 0.5) * 0.3); }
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

// ---------------- quest pickups ----------------
const PICK = { cargo: 1, register: 1, flagon: 1, schoolbook: 1, plaque: 1, bridgenote: 1 };
const baseModel = G.makeModel;
G.makeModel = function (info) {
  if (info.k === 'm' && D.MOBS[info.ty] && D.MOBS[info.ty].headless) {   // the Horseman: no head, a burning jack-o'-lantern in his hand
    const m = baseModel(info), L = m.userData.body && m.userData.body.userData.rig;
    if (L && L.head) { L.head.visible = false;
      const pk = new T.Mesh(new T.SphereGeometry(0.28, 10, 8), new T.MeshLambertMaterial({ color: 0xff7a10, emissive: 0xff5a00, emissiveIntensity: 0.8 })); pk.scale.y = 0.85; pk.position.set(0, -0.95, 0.12);
      if (L.armR) L.armR.add(pk); const st = new T.Mesh(new T.BoxGeometry(0.06, 0.12, 0.06), new T.MeshLambertMaterial({ color: 0x3a5a20 })); st.position.y = 0.26; pk.add(st);
      const cape = new T.Mesh(new T.BoxGeometry(0.9, 1.2, 0.06), new T.MeshLambertMaterial({ color: 0x0a0a0e })); cape.position.set(0, 0.25, -0.26); L.torso.add(cape); }
    return m;
  }
  if (info.k !== 'o' || !PICK[info.ty]) return baseModel(info);
  const g = new T.Group(), L = (c, e) => new T.MeshLambertMaterial(Object.assign({ color: c }, e ? { emissive: e } : {}));
  if (info.ty === 'cargo') { const c = new T.Mesh(new T.BoxGeometry(0.9, 0.7, 0.7), L(0x8a6a40)); c.position.y = 0.35; c.rotation.y = 0.4; g.add(c); const s = new T.Mesh(new T.BoxGeometry(0.92, 0.1, 0.72), L(0x4a3a28)); s.position.y = 0.5; s.rotation.y = 0.4; g.add(s); g.userData.h = 1; }
  else if (info.ty === 'flagon') { const c = new T.Mesh(new T.CylinderGeometry(0.16, 0.2, 0.45, 10), L(0x9a9aa0, 0x202024)); c.position.y = 0.23; g.add(c); const lid = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 0.05, 10), L(0x8a8a90)); lid.position.y = 0.47; g.add(lid); g.userData.h = 0.8; }
  else if (info.ty === 'plaque') { const p = new T.Mesh(new T.BoxGeometry(0.1, 0.9, 1.3), L(0xb08a3a, 0x302010)); p.position.y = 1.0; g.add(p); const post = new T.Mesh(new T.BoxGeometry(0.3, 0.6, 0.3), L(0x8a8478)); post.position.y = 0.3; g.add(post); g.userData.h = 1.6; }
  else { const stand = info.ty === 'register' || info.ty === 'bridgenote'; if (stand) { const s = new T.Mesh(new T.CylinderGeometry(0.06, 0.12, 1.0, 6), L(0x5a3a22)); s.position.y = 0.5; g.add(s); }
    const bk = new T.Mesh(new T.BoxGeometry(0.5, 0.1, 0.36), L(info.ty === 'schoolbook' ? 0x5a2a1a : 0x2a3a5a)); bk.position.y = stand ? 1.05 : 0.06; bk.rotation.y = 0.3; if (stand) bk.rotation.x = -0.4; g.add(bk);
    const pg = new T.Mesh(new T.BoxGeometry(0.46, 0.04, 0.32), L(0xf0e8d0)); pg.position.y = stand ? 1.11 : 0.12; pg.rotation.copy(bk.rotation); g.add(pg); g.userData.h = stand ? 1.4 : 0.6; }
  g.userData.obj = true; g.userData.spin = 0;
  return g;
};
})();
