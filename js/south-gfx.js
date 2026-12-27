// SUNDOWN REACH - 0.35: drawing the South. Bayou Teche (St. Martinville's courthouse and church under the Evangeline Oak,
// Breaux Bridge, Acadian raised houses at Catahoula, bald cypress in black water hung with Spanish moss, Lake Martin's
// rookery, cane fields to the east) and New Orleans (Creole townhouses with iron galleries, Jackson Square between the
// Cabildo and the Presbytère with St. Louis Cathedral's three spires, the French Market, steamboats at the wharf, the
// whitewashed tombs of St. Louis Cemetery, live oaks in the Garden District). Same budget as the East: one merged mesh for
// the buildings, one for the glowing windows, instanced trees, moss and lamps, at most four lights per map.
'use strict';
(() => {
const D = WWD, W = WWW;
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.rx || !G.rx.east) return;
const T = THREE, { placer, instancer, windows, pick, vcol } = G.rx;
const E = G.rx.east, { roofAt, GABLE, GAMBREL, CONE8, CONE4, HEMI, lamps, ship, rails, IRON, SLATE, WIN } = E;
const { Painted, tinted, tris, tbox, rod, loc, barrel, crate, bale, fence, telegraph, wheel, sign, STONE } = G.rx.kit;
const sat = (v) => v < 0 ? 0 : v > 1 ? 1 : v;
const TX = G.TEXSETS; if (TX) { TX.bayou = ['grass', 'mud', 'leaf', 'road', 'cobble']; TX.nola = ['grass', 'mud', 'leaf', 'flagstone', 'cobble']; }

// ---------------- palettes ----------------
const STUCCO = [0xe8d8b8, 0xd8a890, 0xe0c890, 0xb8c8a8, 0xd4bcc4, 0xa8bcc4, 0xece4d4, 0xc8846a, 0xe4b880];
const SHUT = [0x2a4a3a, 0x3a5a46, 0x2a3a4a, 0x5a2a22, 0x2e3e30];
const CYPRESSW = [0x8a8070, 0x7a7262, 0x9a9282, 0x6e665a];   // weathered cypress boards
const TRIM = 0xf0ece0, BRICKR = 0x9a4a36, TIN = 0x6a6a66, WHITE = 0xf2eee4;

// a run of iron balusters with top and bottom rails: u0..u1 along the front at depth vv, base yy
function railing(F, u0, u1, yy, vv, step) {
  const L = u1 - u0; F.box((u0 + u1) / 2, yy + 1.0, vv, L, 0.08, 0.08, IRON); F.box((u0 + u1) / 2, yy + 0.12, vv, L, 0.06, 0.06, IRON);
  const n = Math.max(2, Math.round(L / (step || 0.55))); for (let i = 0; i <= n; i++) F.box(u0 + L * i / n, yy + 0.56, vv, 0.04, 0.88, 0.04, IRON);
}
// tall French doors with batten shutters folded back, in rows of bays
function bays(F, nb, yy, vv, hgt, sh, glowCol, lit) {
  for (let i = 0; i < nb; i++) {
    const u = -F.L / 2 + (i + 0.5) * F.L / nb;
    F.box(u, yy, vv - 0.02, 1.3, hgt + 0.3, 0.08, TRIM);
    if (lit()) F.glow(u, yy, vv, 0.95, hgt, 0.06, glowCol); else F.box(u, yy, vv, 0.95, hgt, 0.07, 0x2a2420);
    for (const s of [-1, 1]) F.box(u + s * 0.95, yy, vv + 0.02, 0.5, hgt, 0.06, sh);
  }
}

// ---------------- building kinds ----------------
const K = G.rx.kinds = G.rx.kinds || {};
// a Creole townhouse: stucco in pastel, French doors on every floor, cast-iron galleries (on posts over the banquette for the big ones)
function townhouse(F, c, o) {
  const { r, h, L, Dp, v } = c, col = o.col || pick(r, STUCCO), sh = pick(r, SHUT), fh = 3.6, n = Math.max(2, Math.floor(h / fh)), hh = n * fh;
  F.box(0, hh / 2, 0, L, hh, Dp, col);
  F.box(0, hh + 0.3, v + 0.12, L + 0.3, 0.6, 0.45, o.brick ? 0x7a3a2a : TRIM);
  roofAt(F, GABLE, 0, hh, 0, L + 0.2, 2.8, Dp + 0.2, SLATE);
  F.box(L * 0.3, hh + 2.2, -v * 0.3, 0.8, 2.0, 0.8, o.brick ? 0x7a3a2a : col);   // chimney
  const nb = Math.max(2, Math.floor(L / 3.1)), lit = () => r() < 0.55;
  // the ground floor: shop doors and windows under the gallery
  bays(F, nb, 1.5, v + 0.06, 2.6, sh, 0xffd898, () => r() < 0.7);
  for (let f = 1; f < n; f++) bays(F, nb, f * fh + 1.35, v + 0.06, 2.4, sh, WIN, lit);
  const deep = o.posts ? 2.9 : 1.2;
  for (let f = 1; f < n; f++) {
    F.box(0, f * fh, v + deep / 2, L, 0.16, deep, 0x3a3430);
    railing(F, -L / 2, L / 2, f * fh, v + deep - 0.05);
    if (!o.posts) for (let i = 0; i <= 3; i++) F.box(-L / 2 + 0.3 + i * (L - 0.6) / 3, f * fh - 0.35, v + 0.5, 0.08, 0.6, 0.9, IRON, 0.6);   // brackets
  }
  if (o.posts) {   // iron columns down to the street and a tin roof over the top gallery
    const np = Math.max(2, Math.round(L / 3.4)); for (let i = 0; i <= np; i++) F.box(-L / 2 + 0.1 + i * (L - 0.2) / np, (hh - 0.1) / 2, v + deep - 0.1, 0.16, hh - 0.1, 0.16, IRON);
    F.box(0, hh - 0.15, v + deep / 2, L + 0.2, 0.12, deep + 0.3, TIN, 0.08);
  }
  if (F.label) c.lamp(0, 3, v + 2.6);
  if (o.sign) sign(F, L / 2 - 1.2, 2.8, v + deep + 0.05, pick(r, [0xc89a4a, 0xd8ccb0, 0x7a9a80]));
}
K.creole = (F, c) => townhouse(F, c, { posts: c.h > 9 && c.r() < 0.4, sign: !!F.label });
K.creolebig = (F, c) => townhouse(F, c, { posts: true, sign: !!F.label });
K.trades = (F, c) => townhouse(F, c, { posts: true, col: BRICKR, brick: true, sign: true });
// a Creole cottage: one storey on the banquette, a steep side-gabled roof with the eave over the street, four shuttered openings
K.cottage = (F, c) => {
  const { r, L, Dp, v } = c, col = pick(r, STUCCO.concat(CYPRESSW.slice(0, 2))), sh = pick(r, SHUT), hh = 3.6;
  F.box(0, hh / 2, 0, L, hh, Dp, col); F.box(0, 0.25, 0, L + 0.2, 0.5, Dp + 0.2, 0x8a8070);
  roofAt(F, GABLE, 0, hh, 0.5, L + 0.6, 4.4, Dp + 2.0, pick(r, [SLATE, 0x5a4a3e, 0x6a3a2e]));
  const n = L > 11 ? 4 : 3; for (let i = 0; i < n; i++) { const u = -L / 2 + (i + 0.5) * L / n; F.box(u, 1.5, v + 0.06, 1.1, 2.5, 0.08, r() < 0.5 ? sh : 0x2a2420); if (r() < 0.6) F.glow(u, 1.6, v + 0.03, 0.8, 1.8, 0.06, WIN); }
  F.box(0, hh + 3.6, -0.2, 0.9, 1.8, 0.9, 0x8a5a44);
  if (F.label) sign(F, L / 2 - 1, 2.6, v + 1.1);
};
// an Acadian raised house: cypress boards on brick piers, a deep front gallery under the main roof, a stair up from the yard
K.raised = (F, c) => {
  const { r, L, Dp, v } = c, col = pick(r, CYPRESSW), lift = 1.7, hh = 3.2, gal = 2.6;
  for (const u of [-L / 2 + 0.4, 0, L / 2 - 0.4]) for (const vv of [-v + 0.4, 0, v - 0.4]) F.box(u, lift / 2, vv, 0.6, lift, 0.6, 0x8a4a36);
  F.box(0, lift + hh / 2, -gal / 2, L, hh, Dp - gal, col);
  F.box(0, lift + 0.05, v - gal / 2, L, 0.2, gal, 0x6a5a48);
  for (let i = 0; i <= 3; i++) F.box(-L / 2 + 0.2 + i * (L - 0.4) / 3, lift + hh / 2, v - 0.15, 0.2, hh, 0.2, col);
  F.box(0, lift + 0.95, v - 0.1, L, 0.08, 0.08, 0x5a4a3a);
  roofAt(F, GABLE, 0, lift + hh, 0, L + 0.8, 3.8, Dp + 1.0, pick(r, [TIN, 0x5a4a3e, 0x7a6a5a]));
  const vf = v - gal + 0.06; F.box(-L / 4, lift + 1.2, vf, 1.1, 2.3, 0.08, 0x3a2a1e); F.glow(L / 4, lift + 1.5, vf, 1.0, 1.2, 0.06, WIN); F.glow(-L / 4 - 2.2, lift + 1.5, vf, 0.9, 1.2, 0.06, WIN);
  for (let k = 0; k < 4; k++) F.box(0, 0.2 + k * 0.42, v + 0.45 + (3 - k) * 0.45, 1.6, 0.18, 0.5, 0x6a5a48);   // the front stair
  for (const s of [-0.85, 0.85]) { const [ax, az] = F.P(s, v + 2.05), [bx1, bz1] = F.P(s, v + 0.3); rod(c.b, ax, F.y + 1.0, az, bx1, F.y + lift + 0.95, bz1, 0.1, 0x5a4a3a); c.b.box(ax, F.y + 0.55, az, 0.16, 1.1, 0.16, 0x5a4a3a); }
  { const [px, pz] = F.P(-L / 2 + 0.9, v + 0.55); barrel(c.b, px, F.y + 0.85, pz, 0.48, 1.2, 0x7a5230); }
  F.box(L / 2 - 1, lift + hh + 2.6, -1, 0.7, 1.8, 0.7, 0x8a4a36);
};
// a café: a cottage with a gallery on wooden posts, a sign, lanterns
K.cafe = (F, c) => {
  K.cottage(F, c); const { L, v } = c;
  F.box(0, 3.4, v + 1.6, L + 0.4, 0.14, 3.2, TIN, 0.12); for (let i = 0; i <= 4; i++) F.box(-L / 2 + i * L / 4, 1.7, v + 3.0, 0.2, 3.4, 0.2, 0x5a4a3a);
  F.glow(-L / 4, 2.9, v + 2.8, 0.4, 0.5, 0.4, 0xffc060); F.glow(L / 4, 2.9, v + 2.8, 0.4, 0.5, 0.4, 0xffc060);
  for (const u of [-L / 3, 0, L / 3]) { F.box(u, 0.75, v + 1.6, 1.2, 0.08, 1.2, 0x5a3a22); F.box(u, 0.37, v + 1.6, 0.15, 0.74, 0.15, 0x3a2a1a); F.box(u, 0.04, v + 1.6, 0.6, 0.08, 0.6, 0x3a2a1a); F.cyl(u + 0.15, 0.94, v + 1.5, 0.08, 0.3, 0x2a5a3a, 5, 0.03);
    for (const s of [-0.85, 0.85]) { F.box(u + s, 0.45, v + 1.6, 0.46, 0.09, 0.46, 0x7a5a36); F.box(u + s, 0.22, v + 1.6, 0.34, 0.44, 0.34, 0x3a2a1a); F.box(u + s * 1.24, 0.78, v + 1.6, 0.07, 0.62, 0.46, 0x7a5a36); } }
};
// St. Martin Parish Courthouse: Greek revival in white stucco, six columns two storeys tall, a pediment, a cupola with a clock
K.courthouse = (F, c) => {
  const { b, glow, L, Dp, v, h } = c, col = 0xeae2d0, hh = Math.min(h, 9);
  F.box(0, 0.4, 0, L + 1.4, 0.8, Dp + 1.4, 0xb8b0a0); F.box(0, hh / 2 + 0.6, 0, L, hh, Dp, col);
  roofAt(F, GABLE, 0, hh + 0.6, -0.5, L + 0.4, 3.0, Dp - 0.6, SLATE);
  for (let i = 0; i < 3; i++) F.box(0, 0.25 + i * 0.3, v + 3.3 - i * 0.55, 10 - i * 0.6, 0.5, 1.2, 0xc8c0b0);
  for (let i = 0; i < 6; i++) F.cyl(-6 + i * 2.4, hh / 2 + 0.6, v + 2.4, 0.42, hh, WHITE, 10);
  F.box(0, hh + 0.75, v + 1.4, 14.6, 0.7, 3.4, col); roofAt(F, GABLE, 0, hh + 1.1, v + 1.4, 14.6, 2.6, 3.4, col, true);
  windows(F, 2, 2.4, 3.8, 3.0, WIN, 0x2a4a3a); F.box(0, 1.9, v + 0.06, 1.8, 3.2, 0.1, 0x3a2414);
  const [X, Z] = F.P(0, -1); b.box(X, F.y + hh + 4.2, Z, 3.4, 2.4, 3.4, col); b.cyl(X, F.y + hh + 6.2, Z, 1.5, 1.6, col, 8); b.geo(HEMI, X, F.y + hh + 7.0, Z, 1.6, 1.6, 1.6, 0x6a9a8a);
  for (const [dx, dz] of [[0, 1.75], [0, -1.75], [1.75, 0], [-1.75, 0]]) glow.box(X + dx, F.y + hh + 4.3, Z + dz, dz ? 1.2 : 0.1, 1.2, dz ? 0.1 : 1.2, 0xfff0c0);
  c.lamp(0, 3, v + 4.2);
};
// a whitewashed church with a gable to the street and a bell tower over the door (St. Martin de Tours)
K.cathedral1 = (F, c) => {
  const { b, glow, L, Dp, v, h } = c, col = 0xeee6d6, nave = Math.min(h, 8);
  F.box(0, nave / 2, -1, L, nave, Dp - 2, col); roofAt(F, GABLE, 0, nave, -1, L + 0.4, 4.6, Dp - 1.6, 0x4a4440, true);
  for (let i = 0; i < 4; i++) F.box(0, nave + 0.4 + i * 1.1, v - 1.05, L - 2 - i * (L / 5), 1.1, 0.3, col);   // the front gable wall
  const [X, Z] = F.P(0, v - 2.2), th = nave + 8;
  b.box(X, F.y + th / 2, Z, 4, th, 4, col); b.box(X, F.y + th + 0.3, Z, 4.6, 0.6, 4.6, TRIM);
  b.cyl(X, F.y + th + 1.6, Z, 1.6, 2.0, col, 8); b.geo(CONE8, X, F.y + th + 4.6, Z, 1.6, 4.0, 1.6, 0x4a4440);
  b.box(X, F.y + th + 7.1, Z, 0.14, 1.4, 0.14, 0xc8a040); b.box(X, F.y + th + 7.3, Z, 0.8, 0.12, 0.12, 0xc8a040);
  glow.box(X, F.y + th - 1.6, Z, 4.1, 1.4, 1.0, 0xffd080); F.box(0, 2.2, v + 0.06, 2.0, 4.2, 0.12, 0x3a2414);
  const n = Math.max(2, Math.floor((Dp - 5) / 3.4)); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const [wx, wz] = F.P(s * (L / 2 + 0.05), v - 4 - i * 3.4); glow.box(wx, F.y + nave * 0.5, wz, F.L === F.w ? 0.1 : 1.0, nave * 0.45, F.L === F.w ? 1.0 : 0.1, 0xffc878); }
  c.lamp(0, 3, v + 2.4);
};
// St. Louis Cathedral: a broad white front with a tall middle spire and two lower spired towers
K.cathedral3 = (F, c) => {
  const { b, glow, L, Dp, v, h } = c, col = 0xf0eade, nave = Math.min(h, 13);
  F.box(0, nave / 2, -2, L - 6, nave, Dp - 4, col); roofAt(F, GABLE, 0, nave, -2, L - 5.6, 5.6, Dp - 3.6, SLATE, true);
  F.box(0, nave / 2 + 1, v - 1.5, L, nave + 2, 3, col);                                          // the front
  F.box(0, nave / 2 + 1, v + 0.1, L - 1, 0.3, 0.3, TRIM); F.box(0, nave + 2.2, v - 1.4, L + 0.3, 0.5, 3.3, TRIM);
  for (const u of [-L / 2 + 2.4, L / 2 - 2.4]) {
    const [X, Z] = F.P(u, v - 2.4), th = nave + 5;
    b.box(X, F.y + th / 2, Z, 4.6, th, 4.6, col); b.box(X, F.y + th + 0.3, Z, 5.0, 0.6, 5.0, TRIM);
    b.cyl(X, F.y + th + 1.4, Z, 1.7, 1.8, col, 6); b.geo(CONE8, X, F.y + th + 5.3, Z, 1.8, 6.4, 1.8, 0x3a3a40);
    b.box(X, F.y + th + 8.9, Z, 0.12, 1.0, 0.12, 0xc8a040);
    glow.box(X, F.y + th - 1.4, Z, 4.7, 1.2, 1.0, 0xffd080);
  }
  const [X, Z] = F.P(0, v - 2.6), th = nave + 9;
  b.box(X, F.y + th / 2, Z, 5.6, th, 5.0, col); b.box(X, F.y + th + 0.3, Z, 6.0, 0.6, 5.4, TRIM);
  b.cyl(X, F.y + th + 2.2, Z, 2.1, 3.4, col, 6); b.geo(CONE8, X, F.y + th + 8.4, Z, 2.2, 9.6, 2.2, 0x3a3a40);
  b.box(X, F.y + th + 13.6, Z, 0.16, 1.6, 0.16, 0xc8a040); b.box(X, F.y + th + 13.8, Z, 1.0, 0.14, 0.14, 0xc8a040);
  glow.box(X, F.y + th - 2.2, Z, 2.0, 2.0, 5.2, 0xfff0c0);   // the clock
  for (const u of [-3.2, 0, 3.2]) { F.glow(u, 2.4, v + 0.08, 1.8, 4.2, 0.06, 0xffcf80); F.box(u, 4.8, v + 0.08, 2.4, 0.4, 0.1, TRIM); }
  for (const u of [-5, -1.6, 1.6, 5]) F.cyl(u, nave / 2, v + 0.3, 0.4, nave - 0.4, WHITE, 8);
  for (const u of [-3.2, 3.2]) F.glow(u, nave - 3, v + 0.08, 1.2, 2.4, 0.06, WIN);
  const n = Math.max(2, Math.floor((Dp - 7) / 4)); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const [wx, wz] = F.P(s * ((L - 6) / 2 + 0.05), v - 6 - i * 4); glow.box(wx, F.y + nave * 0.55, wz, F.L === F.w ? 0.1 : 1.0, nave * 0.4, F.L === F.w ? 1.0 : 0.1, 0xffc070); }
  c.lamp(0, 3.5, v + 4);
};
// the Cabildo and the Presbytère: a stucco arcade on the ground floor, tall windows above, a mansard roof with a cupola
K.cabildo = (F, c) => {
  const { b, L, Dp, v, h, r } = c, col = 0xd8d0be, hh = Math.min(h, 10), fh = hh / 2;
  F.box(0, hh / 2, 0, L, hh, Dp, col); F.box(0, hh + 0.3, v + 0.15, L + 0.4, 0.6, 0.5, TRIM);
  roofAt(F, GAMBREL, 0, hh + 0.3, 0, L + 0.2, 4.4, Dp + 0.2, 0x3e4248);
  const na = Math.max(3, Math.floor(L / 3.6));
  for (let i = 0; i < na; i++) { const u = -L / 2 + (i + 0.5) * L / na;
    F.glow(u, 1.9, v + 0.06, L / na - 1.4, 3.0, 0.06, 0xffd8a0); F.box(u, 3.6, v + 0.08, L / na - 1.0, 0.5, 0.12, col);
    F.box(u, fh + 2.1, v + 0.05, 1.5, 3.0, 0.08, TRIM); if (r() < 0.7) F.glow(u, fh + 2.1, v + 0.07, 1.1, 2.6, 0.06, WIN); }
  for (let i = 0; i <= na; i++) F.box(-L / 2 + i * L / na, fh / 2, v + 0.3, 0.9, fh, 0.6, col);
  F.box(0, fh, v + 0.9, L * 0.5, 0.16, 1.6, 0x3a3430); railing(F, -L / 4, L / 4, fh, v + 1.65);
  for (let i = 0; i < na - 1; i++) { const [X, Z] = F.P(-L / 2 + (i + 1) * L / na, v - 0.6); b.box(X, F.y + hh + 2.0, Z, 1.2, 1.6, 1.2, col); }   // dormers
  const [X, Z] = F.P(0, 0); b.box(X, F.y + hh + 5.0, Z, 2.6, 1.6, 2.6, col); b.cyl(X, F.y + hh + 6.4, Z, 1.2, 1.2, col, 8); b.geo(HEMI, X, F.y + hh + 7.0, Z, 1.3, 1.4, 1.3, 0x3e4248);
  c.lamp(0, 3, v + 2.4);
};
// the French Market: a long open arcade of columns under a low roof, stalls and lanterns inside
K.market = (F, c) => {
  const { r, L, Dp, v, glow } = c, hh = 5;
  F.box(0, 0.2, 0, L, 0.4, Dp, 0x9a9488);
  const nc = Math.max(4, Math.floor(L / 4)); for (let i = 0; i <= nc; i++) for (const vv of [-v + 0.4, v - 0.4]) F.cyl(-L / 2 + 0.4 + i * (L - 0.8) / nc, hh / 2, vv, 0.32, hh, 0xe8e0d0, 8);
  F.box(0, hh + 0.2, 0, L + 0.6, 0.4, Dp + 0.6, 0xe0d8c8); roofAt(F, GABLE, 0, hh + 0.4, 0, L + 1.6, 2.6, Dp + 2.2, 0x7a4a3a);
  for (let i = 0; i < nc; i++) { const u = -L / 2 + (i + 0.5) * L / nc;
    F.box(u, 0.9, 0, 2.6, 0.9, Dp - 4, 0x6a4a2e);
    for (let k = 0; k < 3; k++) { const vv = -1 + (k % 2) * 2, fc = pick(r, [0xc84a2a, 0xe8a030, 0x5a8a30, 0x8a3a5a, 0xd8c070]); F.cyl(u - 0.8 + k * 0.8, 1.48, vv, 0.28, 0.26, 0x9a7a44, 7, 0.38); F.cyl(u - 0.8 + k * 0.8, 1.72, vv, 0.34, 0.22, fc, 6, 0.08); }
    if (i % 2 === 0) F.glow(u, hh - 0.6, 0, 0.35, 0.5, 0.35, 0xffc060); }
  for (let i = 0; i < 3; i++) { const [X, Z] = F.P(-L / 2 + L * (i + 0.5) / 3, 0); c.b.box(X, F.y + hh + 3.2, Z, 2.0, 1.4, 2.0, 0xe0d8c8); c.b.geo(CONE4, X, F.y + hh + 4.6, Z, 1.6, 1.4, 1.6, 0x7a4a3a); }
};
// a Garden District mansion: white, Greek revival, a two-storey gallery of tall columns across the front
K.mansion = (F, c) => {
  const { r, L, Dp, v, h } = c, col = pick(r, [WHITE, 0xece4d0, 0xe8dcc4, 0xd8c8b0]), sh = pick(r, SHUT), hh = Math.min(h, 9), gal = 3;
  F.box(0, 0.5, 0, L + 0.6, 1.0, Dp + 0.6, 0xb8b0a0);
  F.box(0, hh / 2 + 1, -gal / 2, L, hh, Dp - gal, col);
  roofAt(F, GABLE, 0, hh + 1, 0, L + 1.0, 3.6, Dp + 0.6, SLATE);
  for (const yy of [1.1, hh / 2 + 1]) { F.box(0, yy, v - gal / 2, L, 0.2, gal, 0xd8d0c0); railing(F, -L / 2, L / 2, yy, v - 0.15, 0.4); }
  const nc = Math.max(4, Math.round(L / 3)); for (let i = 0; i <= nc; i++) F.cyl(-L / 2 + 0.3 + i * (L - 0.6) / nc, hh / 2 + 1, v - 0.3, 0.32, hh, WHITE, 10);
  F.box(0, hh + 0.8, v - gal / 2, L + 0.6, 0.6, gal + 0.4, col);
  const vf = v - gal + 0.06, nb = Math.max(3, Math.floor(L / 3.2)), lit = () => r() < 0.6;
  for (let i = 0; i < nb; i++) { const u = -L / 2 + (i + 0.5) * L / nb; for (const yy of [2.6, hh / 2 + 2.4]) { F.box(u, yy, vf - 0.02, 1.4, 2.6, 0.08, TRIM); if (lit()) F.glow(u, yy, vf, 1.0, 2.2, 0.06, WIN); else F.box(u, yy, vf, 1.0, 2.2, 0.07, 0x2a2420); for (const s of [-1, 1]) F.box(u + s * 1.0, yy, vf + 0.03, 0.5, 2.3, 0.06, sh); } }
  F.box(L / 3, hh + 3.8, -v * 0.4, 0.9, 2.4, 0.9, 0x8a5a44); F.box(-L / 3, hh + 3.8, -v * 0.4, 0.9, 2.4, 0.9, 0x8a5a44);
  for (let k = 0; k < 4; k++) F.box(0, 0.15 + k * 0.25, v + 0.35 + (3 - k) * 0.35, 2.6, 0.25, 0.4, 0xc8c0b0);
};
// a brick cotton warehouse with its gable end on the street, loading doors and a hoist beam
K.warehouse = (F, c) => {
  const { L, Dp, v, h, b } = c, hh = Math.min(h, 8);
  F.box(0, hh / 2, 0, L, hh, Dp, 0x8a4a36); roofAt(F, GABLE, 0, hh, 0, L + 0.6, 3.6, Dp + 0.6, TIN, true);
  F.box(0, 2.0, v + 0.06, 3.6, 4.0, 0.12, 0x4a3424); F.box(0, hh - 1.2, v + 0.06, 1.8, 2.0, 0.12, 0x4a3424);
  F.box(0, hh + 1.2, v + 0.9, 0.3, 0.3, 1.8, 0x4a3424); F.box(0, hh + 0.2, v + 1.7, 0.04, 2.0, 0.04, 0x222222);
  windows(F, 1, 4.6, 3, 4.2, 0xffc878, 0x5a4434);
  for (let i = 0; i < 6; i++) { const [X, Z] = F.P(-L / 2 + 1.5 + (i % 3) * 1.3, v + 1.2 + Math.floor(i / 3) * 1.3); bale(b, X, F.y + 0.6, Z, 1.2, 1.15, 1.2, (F.L === F.w ? 0 : Math.PI / 2) + (i % 3) * 0.07); }   // cotton bales
};

// ---------------- swamp trees and moss ----------------
const tagT = (g, k, m, of) => { g.userData.tree = k; g.userData.treeTint = m || 'mul'; if (of) g.userData.mossOf = of; return g; };   // 0.51: marks a tree shape for js/trees.js
function southGeos() {
  if (G._southTrees) return G._southTrees;
  const ico = new T.IcosahedronGeometry(1, 0), cone = (r, h, s) => new T.ConeGeometry(r, h, s || 5);
  // bald cypress: a flared, buttressed foot, a straight trunk, a flat feathery crown
  const cy = new G.Builder(), CB = 0x7a6e60, CC = 0x5a7a3e; cy.cyl(0, 0.9, 0, 0.4, 1.8, CB, 6, 0.8); cy.cyl(0, 5.6, 0, 0.26, 7.8, CB, 5, 0.4);
  cy.geo(ico, 0, 10.6, 0, 3.4, 1.1, 3.2, CC); cy.geo(ico, 1.4, 9.4, 0.8, 2.4, 0.9, 2.2, 0x52703a); cy.geo(ico, -1.2, 8.6, -0.9, 2.2, 0.8, 2.2, 0x4e6a38); cy.geo(ico, 0.3, 11.7, -0.3, 2.0, 0.8, 1.9, 0x62823f);
  // live oak: a short, thick trunk, long limbs reaching sideways, a broad low crown
  const ok = new G.Builder(), OB = 0x5e5248; ok.cyl(0, 1.6, 0, 0.6, 3.2, OB, 7, 0.85);
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + 0.3; ok.box(Math.cos(a) * 2.4, 3.6, Math.sin(a) * 2.4, 0.5, 0.5, 5.2, OB, Math.PI / 2 - a, 0.32); }
  for (const [x, y, z, s, sy] of [[0, 6.2, 0, 4.4, 2.0], [3.6, 5.4, 1.4, 3.2, 1.6], [-3.4, 5.2, -1.6, 3.2, 1.6], [1.2, 5.0, -3.6, 3.0, 1.5], [-1.4, 5.3, 3.4, 3.0, 1.5], [0.4, 7.2, 0.3, 3.0, 1.4]])
    ok.geo(ico, x, y, z, s, sy, s, y > 6 ? 0x4a6a3a : 0x40603a);
  // Spanish moss: grey strands hanging from the crowns (drawn as its own set so it keeps its own colour)
  const strand = cone(0.24, 2.2, 4).rotateX(Math.PI);
  const mc = new G.Builder(); for (let i = 0; i < 5; i++) { const a = i * 1.25, d = 1.6 + (i % 3) * 0.7; mc.geo(strand, Math.cos(a) * d, 8.6 + (i % 2) * 0.8, Math.sin(a) * d, 1, 0.8 + (i % 3) * 0.3, 1, 0xffffff); }
  const mo = new G.Builder(); for (let i = 0; i < 12; i++) { const a = i * 0.53 + 0.3, d = 2.4 + (i % 4) * 1.1; mo.geo(strand, Math.cos(a) * d, 4.0 + (i % 3) * 0.6, Math.sin(a) * d, 1.1, 0.9 + (i % 3) * 0.35, 1.1, 0xffffff); }
  // sugar cane: a clump of tall stalks with leaves; palmetto: a low fan of fronds
  const cn = new G.Builder(); for (let i = 0; i < 3; i++) { const a = i * 2.1; cn.geo(cone(0.18, 3.4, 3), Math.cos(a) * 0.3, 1.7, Math.sin(a) * 0.3, 1, 1, 1, 0xffffff); if (i < 2) cn.box(Math.cos(a) * 0.5, 2.9, Math.sin(a) * 0.5, 0.08, 0.04, 1.6, 0xffffff, a, 0.5); }
  const pm = new G.Builder(); for (let i = 0; i < 5; i++) { const a = i * 1.26; pm.box(Math.cos(a) * 0.55, 0.55, Math.sin(a) * 0.55, 0.9, 0.04, 1.3, 0xffffff, Math.PI / 2 - a, -0.5); }
  return (G._southTrees = { cypress: tagT(cy.mesh().geometry, 'cypress'), oak: tagT(ok.mesh().geometry, 'mossoak'), mossC: tagT(mc.mesh().geometry, 'moss', 'mul', 'cypress'), mossO: tagT(mo.mesh().geometry, 'moss', 'mul', 'mossoak'), cane: cn.mesh().geometry, palm: pm.mesh().geometry });
}
// trees with moss: one set for the trees, one for the moss, sharing each tree's place, size and turn
function mossTrees(group, hf, r, pts, kind) {
  const g = southGeos(), inst = instancer(group);
  const tf = pts.map(p => [p[0], p[1], (p[2] || ((kind === 'cypress' ? 0.75 : 0.7) + r() * 0.55)), r() * 6.28, 0.85 + r() * 0.3]);
  const put = (o, p) => { const s = p[2]; o.position.set(p[0], hf(p[0], p[1]) - 0.15, p[1]); o.scale.set(s, s * p[4], s); o.rotation.y = p[3]; };
  inst(g[kind], vcol(G.windMatFor(0xffffff)), tf, (o, p, c) => { put(o, p); const v = 0.82 + r() * 0.3, hue = (r() - 0.5) * 0.12; c.setRGB(v * (1 + hue), v, v * (1 - hue)); }, true);
  inst(kind === 'cypress' ? g.mossC : g.mossO, G.windMatFor(0xffffff), tf, (o, p, c) => { put(o, p); const v = 0.85 + r() * 0.2; c.setRGB(0.4 * v, 0.44 * v, 0.36 * v); }, true);
  return tf;
}
const bayouWater = () => new T.MeshPhongMaterial({ color: 0x3a4632, specular: 0x6a7a66, shininess: 60, emissive: 0x0a1208, transparent: true, opacity: 0.9 });
const riverWater = () => new T.MeshPhongMaterial({ color: 0x6a5e44, specular: 0x9a9a88, shininess: 55, emissive: 0x141008, transparent: true, opacity: 0.92 });
function sheet(group, mat, y) { const m = new T.Mesh(new T.PlaneGeometry(700, 700, 1, 1).rotateX(-Math.PI / 2), mat); m.position.y = y; m.receiveShadow = true; group.add(m); return m; }
// a whitewashed tomb: a plastered vault with a little pediment, some with a cross
function tomb(b, hf, x, z, ry, r, big) {
  const y = hf(x, z), w = big ? 3.2 : 1.6 + r() * 0.6, hh = big ? 3.2 : 1.6 + r() * 0.8, d = big ? 3.4 : 2.4, col = r() < 0.8 ? 0xe8e4da : pick(r, [0xc8c0b0, 0xb0a898, 0xd8c8b8]), P = loc(x, z, ry);
  b.box(x, y + 0.14, z, w + 0.3, 0.28, d + 0.3, 0x8a8478, ry); b.box(x, y + hh / 2 + 0.1, z, w, hh - 0.2, d, col, ry);
  b.box(x, y + hh - 0.02, z, w + 0.22, 0.16, d + 0.22, 0xf4f0e6, ry); b.geo(GABLE, x, y + hh + 0.06, z, d + 0.1, 0.6, w + 0.2, col, ry + Math.PI / 2);
  { const [px, pz] = P(0, d / 2 + 0.02); b.box(px, y + hh * 0.42, pz, w * 0.56, hh * 0.52, 0.06, 0x6a655c, ry); b.geo(ARCH, px, y + hh * 0.68, pz, w * 0.28, w * 0.2, 0.06, 0x6a655c, ry); }
  for (const s of [-1, 1]) { const [px, pz] = P(s * (w / 2 - 0.12), d / 2 + 0.05); b.box(px, y + hh / 2, pz, 0.18, hh - 0.2, 0.14, 0xd8d2c4, ry); }
  if (r() < 0.35 || big) { b.box(x, y + hh + 1.05, z, 0.16, 1.1, 0.16, 0x8a8478, ry); b.box(x, y + hh + 1.25, z, 0.62, 0.14, 0.14, 0x8a8478, ry); }
}
const ARCH = new T.CylinderGeometry(1, 1, 1, 6, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2);   // a half round, flat side down
// a dugout pirogue: pointed both ends, hollow, with thwarts and a pole laid across
const PIROGUE = (() => {
  const Z = [-2.3, -1.6, -0.6, 0.6, 1.6, 2.3], Wd = [0.04, 0.38, 0.52, 0.52, 0.38, 0.04], Y = [0.58, 0.46, 0.4, 0.4, 0.46, 0.62], p = [], sh = [];
  const quad = (a, bb, c, d, k) => { p.push(...a, ...bb, ...c, ...a, ...c, ...d); sh.push(k, k); };
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
    const out = (j) => [s * Wd[j], Y[j], Z[j]], keel = (j) => [s * Wd[j] * 0.55, j === 0 || j === 5 ? 0.3 : 0, Z[j] * 0.9], lip = (j) => [s * Wd[j] * 0.76, Y[j], Z[j] * 0.95], floor = (j) => [s * Wd[j] * 0.42, 0.14, Z[j] * 0.86], mid = (j, h) => [0, h, Z[j] * (h ? 0.86 : 0.9)];
    const faces = [[keel(i), keel(i + 1), out(i + 1), out(i), 1], [mid(i, 0), mid(i + 1, 0), keel(i + 1), keel(i), 0.7], [out(i), out(i + 1), lip(i + 1), lip(i), 1.55], [lip(i), lip(i + 1), floor(i + 1), floor(i), 0.66], [floor(i), floor(i + 1), mid(i + 1, 0.14), mid(i, 0.14), 0.5]];
    for (const [a, bb, c, d, k] of faces) if (s > 0) quad(a, d, c, bb, k); else quad(a, bb, c, d, k);
  }
  let f = 0; return tinted(tris(p), () => { const k = sh[f++]; return [k, k, k]; });
})();
function pirogue(b, x, z, y, ry, col) {
  const P = loc(x, z, ry); col = col || 0x6a5236;
  b.geo(PIROGUE, x, y - 0.06, z, 1, 1, 1, col, ry);
  for (const v of [-0.9, 0.8]) { const [px, pz] = P(0, v); b.box(px, y + 0.3, pz, 0.82, 0.07, 0.22, 0x9a7a50, ry); }
  const [ax, az] = P(-0.3, -1.3), [bx1, bz1] = P(0.34, 1.7); rod(b, ax, y + 0.4, az, bx1, y + 0.52, bz1, 0.06, 0x9a8058); b.box(bx1, y + 0.52, bz1, 0.2, 0.04, 0.6, 0x8a7048, ry + 0.2);
}
function bridge(b, hf, x0, z0, len, th, y, w) {   // a timber bridge on pilings, its deck at height y, len long along (cos th, -sin th)
  const c = Math.cos(th), s = Math.sin(th);
  b.box(x0, y - 0.06, z0, len, 0.2, w, 0x4a3624, th);
  const np = Math.max(1, Math.round(len / 0.75)); for (let i = 0; i < np; i++) { const t = -len / 2 + (i + 0.5) * len / np; b.box(x0 + c * t, y + 0.1 + (i * 7 % 3) * 0.012, z0 - s * t, len / np - 0.07, 0.1, w + (i * 5 % 3) * 0.08, i % 3 ? 0x7a5c3e : 0x8a6c48, th); }
  for (const k of [-1, 1]) { const ox = s * k * (w / 2 - 0.1), oz = c * k * (w / 2 - 0.1); b.box(x0 + ox, y + 0.95, z0 + oz, len, 0.16, 0.18, 0x6a5238, th);
    for (let t = -len / 2; t <= len / 2 + 0.01; t += 3) { const px = x0 + c * t + ox, pz = z0 - s * t + oz, g = hf(px, pz); b.box(px, y + 0.55, pz, 0.24, 1.1, 0.24, 0x4a3828, th); b.box(px, y + 1.13, pz, 0.32, 0.08, 0.32, 0xa08a64, th);
      if (t + 3 <= len / 2 + 0.01) rod(b, px, y + 0.15, pz, x0 + c * (t + 3) + ox, y + 0.9, z0 - s * (t + 3) + oz, 0.1, 0x5a4430);
      if (g < y - 0.4) b.cyl(px, (y + g) / 2 - 0.6, pz, 0.2, y - g + 1.2, 0x3a2e22, 6, 0.16); } }
}
function poles(b, hf, path, off) { for (let i = 0; i < path.length; i++) { const [x, z] = path[i]; telegraph(b, x + off, hf(x + off, z), z, 0); } }
const segD = (x, z, P) => { let best = 1e9; for (let i = 1; i < P.length; i++) { const a = P[i - 1], q = P[i], dx = q[0] - a[0], dz = q[1] - a[1], L = dx * dx + dz * dz; const t = sat(((x - a[0]) * dx + (z - a[1]) * dz) / L); best = Math.min(best, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)); } return best; };

// ================= Bayou Teche =================
const LAKE = [128, -112, 46];
const caneAt = (x, z) => x > 158 && x < 292 && z > -30 && z < 292 && !(x > 196 && x < 224 && z > 120 && z < 150);
const swampW = (x, z) => sat((-150 - x) / 30) + sat((46 + 14 - Math.hypot(x - LAKE[0], (z - LAKE[1]) * 1.25)) / 14) * 0.8;
function bayouCol(x, z, h, sl, c) {
  let r = 0.34, g = 0.44, b = 0.2; const n = W.noise(x / 26, z / 26) * 0.05; r += n; g += n; b += n * 0.5;
  const wet = sat((0.7 - h) / 1.0); r = r * (1 - wet) + 0.3 * wet; g = g * (1 - wet) + 0.32 * wet; b = b * (1 - wet) + 0.2 * wet;
  const under = sat((-0.4 - h) / 0.8); r = r * (1 - under) + 0.24 * under; g = g * (1 - under) + 0.22 * under; b = b * (1 - under) + 0.14 * under;
  const sw = swampW(x, z) * (1 - under); r -= sw * 0.06; g -= sw * 0.04; b -= sw * 0.04;
  if (caneAt(x, z)) { const f = Math.floor((x + 400) / 22) % 3; if (f === 0) { r += 0.06; g += 0.08; } else if (f === 1) { r += 0.14; g += 0.1; b += 0.02; } }
  for (const s of G.STREETS.bayou || []) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) { r = 0.5; g = 0.44; b = 0.34; break; }
  if (segD(x, z, W.BAY_ROAD) < 2.8 || segD(x, z, W.BAY_TRACK) < 2.2) { r = 0.48; g = 0.42; b = 0.32; }
  c.setRGB(r, g, b);
}
function bayouSplat(x, z, h, sl, o) {
  let road = 0; for (const s of G.STREETS.bayou) if (x > s.x0 - 1 && x < s.x1 + 1 && z > s.z0 - 1 && z < s.z1 + 1) { road = 0.95; break; }
  if (!road) { const d = Math.min(segD(x, z, W.BAY_ROAD), segD(x, z, W.BAY_TRACK) + 0.6); road = 0.85 * sat((3.4 - d) / 1.4); }
  const wet = sat((0.8 - h) / 1.0), woods = sat((W.noise(x / 50 + 3, z / 50 - 2) + 0.1) * 2) * 0.7 + swampW(x, z) * 0.4;
  o[0] = Math.max(wet, swampW(x, z) * 0.5) * (1 - road); o[1] = sat(woods) * (1 - wet) * (1 - road) * 0.85; o[2] = road; o[3] = 0;
  return 0.94 + W.noise(x / 90, z / 90) * 0.1;
}
function buildBayou(group, R) {
  const hf = R.height, r = D.rng(1765), map = 'bayou', tx = W.BAY_TECHE, railX = W.BAY_RAIL_X, wy = W.BAY_WATER.y;
  G.STREETS.bayou = R.streets; G.SPLAT.bayou = bayouSplat;
  G.ROADS.bayou = [W.BAY_ROAD, W.BAY_TRACK].flatMap(P => P.slice(1).map((p, i) => [P[i], p]));
  G.buildTerrainFor(hf, bayouCol, group, R.buildings, 1e5, map);
  const b = new Painted(), glow = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) E.drawEast(B, b, glow, hf, r, lights, group);
  sheet(group, bayouWater(), wy);
  // the railroad north from St. Martinville, on its embankment and across Lake Martin; the telegraph beside it
  const rp = []; for (let z = -300; z <= 300; z += 10) rp.push([railX, z]); rails(b, hf, rp, 1.5);
  poles(b, hf, rp.filter((p, i) => i % 3 === 0), 5);
  // bridges over the Teche: the footbridge to the old cemetery, and the bridge that names Breaux Bridge
  for (const [z, len] of [[112, 30], [-157, 32]]) { const x = tx(z), slope = (tx(z + 1) - tx(z - 1)) / 2; bridge(b, hf, x, z, len, Math.atan(slope), 1.7, z > 0 ? 2.6 : 4.2); }
  // the landing at St. Martinville: a dock, a shrimp lugger and pirogues up and down the bayou
  { const z = 150, x = tx(z) + 9; for (let i = 0; i < 5; i++) b.box(x - i * 1.4, 0.9, z, 1.4, 0.2, 6, 0x7a5e40); for (let i = 0; i < 4; i++) { b.cyl(x - 6.4, -0.4, z - 2.6 + i * 1.7, 0.24, 2.8, 0x4a3a28, 6, 0.19); b.cyl(x - 6.4, 1.05, z - 2.6 + i * 1.7, 0.24, 0.12, 0x34302e, 6); }
    barrel(b, x - 4.6, 1.5, z - 2.2, 0.42, 1.0, 0x8a5a30); crate(b, x - 2.2, 1.4, z + 2.1, 0.9, 0.8, 0.9, 0x9a7444, 0.4); crate(b, x - 1.1, 1.35, z + 2.3, 0.7, 0.7, 0.7, 0xb08a54, 1.1); }
  for (const z of [140, 162, 60, -10, -100, -170, 200, 236]) { const x = tx(z) + (r() - 0.5) * 6, ry = Math.atan2((tx(z + 1) - tx(z - 1)) / 2, 1); pirogue(b, x, z, wy, ry + (r() - 0.5) * 0.3); }
  { const z = 176, x = tx(z), ry = Math.atan2((tx(z + 1) - tx(z - 1)) / 2, 1); b.box(x, wy + 0.5, z, 3.2, 1.4, 11, 0xe0dcd0, ry); b.box(x, wy + 1.6, z, 2.8, 0.2, 10.4, 0x7a5e40, ry); b.box(x - Math.sin(ry) * 2, wy + 2.4, z - Math.cos(ry) * 2, 2.2, 1.6, 3, 0xd8d0c0, ry); b.cyl(x + Math.sin(ry) * 2, wy + 5, z + Math.cos(ry) * 2, 0.14, 7, 0x5a4030, 6); }
  // the old cemetery across the bayou: whitewashed tombs and an iron cross
  for (let i = 0; i < 46; i++) { const x = -54 + (i % 9) * 3.2 + (r() - 0.5) * 0.6, z = 100 + Math.floor(i / 9) * 4.4; if (W.blocked(x, z, 1.5, map) || hf(x, z) < 0.3) continue; tomb(b, hf, x, z, (r() - 0.5) * 0.08, r, i === 22); }
  // Smugglers' Bend: a camp of tents, crates and a skiff by the bayou, a fire
  for (const [x, z] of [[-66, 236], [-54, 250], [-74, 252]]) { const y = hf(x, z); b.geo(CONE4, x, y + 1.3, z, 2.6, 2.6, 3.2, 0x8a8066); }
  for (let i = 0; i < 10; i++) { const x = -58 + (r() - 0.5) * 16, z = 242 + (r() - 0.5) * 12; if (!W.blocked(x, z, 1, map)) { if (i % 3 === 2) barrel(b, x, hf(x, z) + 0.55, z, 0.45, 1.1, 0x7a4c2a); else crate(b, x, hf(x, z) + 0.45, z, 0.9, 0.9, 0.9, 0x8a6a40, r()); } }
  glow.box(-60, hf(-60, 244) + 0.4, 244, 0.9, 0.6, 0.9, 0xff8030); pirogue(b, tx(246) - 4, 246, wy, 0.3, 0x3a3028);
  // Lake Martin: the moonshiners' still and shack in the cane; the old duck blind
  { const x = 188, z = -172, y = hf(x, z); b.box(x, y + 1.6, z, 5, 3.2, 4, 0x6a5a48); b.geo(GABLE, x, y + 3.2, z, 5.6, 1.6, 4.6, TIN);
    b.cyl(x + 5, y + 1.0, z + 1, 1.0, 2.0, 0xb06a3a, 10, 1.2); b.cyl(x + 5, y + 2.4, z + 1, 0.3, 1.0, 0xb06a3a, 8); b.box(x + 6.2, y + 2.6, z + 1, 2.2, 0.15, 0.15, 0xb06a3a, 0, 0, -0.3);
    for (let k = 0; k < 4; k++) barrel(b, x + 3 + k * 1.1, y + 0.5, z - 3, 0.44, 1.0, 0x7a5230); glow.box(x + 5, y + 0.3, z + 1, 1.2, 0.4, 1.2, 0xff7a20); }
  { const x = 92, z = -88; b.box(x, wy + 1.2, z, 3, 2, 3, 0x5a5040); for (let k = 0; k < 4; k++) b.box(x + (k < 2 ? -1.3 : 1.3), wy - 0.2, z + (k % 2 ? -1.3 : 1.3), 0.2, 2.6, 0.2, 0x3a2e22); }
  // Catahoula: docks out into the swamp from the raised houses, a fish camp, the Great Cypress with its offerings and bones
  for (const [x0, z0, len] of [[-214, 10, 12], [-196, 30, 10], [-226, -8, 10]]) { for (let i = 0; i < len; i++) b.box(x0 - i * 1.2, 0.8, z0, 1.2, 0.18, 2.2, 0x6a5440); for (let i = 0; i < len; i += 3) for (const s of [-1, 1]) b.cyl(x0 - i * 1.2, -0.3, z0 + s * 1.0, 0.16, 2.4, 0x3a2e22, 6); pirogue(b, x0 - len * 1.2 - 1, z0 + 2, wy, 1.4); }
  { const x = -248, z = -88; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28, d = 7 + r() * 3, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, y = hf(px, pz); if (y > wy) b.box(px, y + 0.1, pz, 0.7, 0.12, 0.2, 0xe8e0c8, a); }
    for (let i = 0; i < 6; i++) { const a = i * 1.05; glow.box(x + Math.cos(a) * 4.6, hf(x, z) + 0.6, z + Math.sin(a) * 4.6, 0.14, 0.4, 0.14, 0xffd070); } }
  // the Evangeline Oak's bench and a hitching rail in St. Martinville; split-rail fences round the cane
  b.box(30, hf(30, 112) + 0.45, 112, 3, 0.1, 0.6, 0x6a5038); for (const s of [-1, 1]) b.box(30 + s * 1.3, hf(30, 112) + 0.22, 112, 0.12, 0.45, 0.5, 0x4a3828);
  for (const yy of [0.72, 0.98]) b.box(30, hf(30, 112) + yy, 111.7, 3.1, 0.16, 0.07, 0x6a5038); for (const s of [-1, 1]) b.box(30 + s * 1.45, hf(30, 112) + 0.6, 111.72, 0.14, 1.0, 0.12, 0x26242a);
  for (const z of [140, 160]) { b.box(36, hf(36, z) + 1.0, z, 0.12, 0.12, 4, 0x5a4430); for (const s of [-1.8, 1.8]) b.box(36, hf(36, z) + 0.5, z + s, 0.16, 1.0, 0.16, 0x5a4430); }
  fence(b, hf, 156, -32, 156, 292); fence(b, hf, 156, -32, 292, -32);
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  const inst = instancer(group), g = southGeos();
  // gas lamps on the square and Breaux Bridge's main street
  const lp = []; for (let x = 24; x <= 100; x += 15) for (const z of [143.5, 156.5]) lp.push([x, z]); for (let z = 120; z <= 196; z += 16) if (Math.abs(z - 150) > 8) lp.push([56.2, z]);
  for (let x = -22; x <= 48; x += 14) for (const z of [-166.5, -153.5]) lp.push([x, z]); lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.6, map)));
  // the trees: bald cypress in the water and on its edges, live oaks on the dry ground, tupelo and willow, palmetto underneath
  const place = placer(r, hf, map), town = (x, z) => Math.hypot(x - 62, z - 150) < 50 || Math.hypot(x - 8, z + 160) < 42 || Math.hypot(x + 186, z - 8) < 26 || Math.hypot(x + 42, z - 112) < 18;
  const chan = (x, z) => Math.abs(x - tx(z)) > 6.5 && Math.abs(x - railX) > 7 && segD(x, z, W.BAY_ROAD) > 4 && segD(x, z, W.BAY_TRACK) > 3.5 && Math.hypot(x - 188, z + 172) > 10 && Math.hypot(x + 60, z - 244) > 14;
  const wetland = (x, z) => { const h = hf(x, z); return h < 0.6 && h > -1.5; };
  const cyp = place(1200, (x, z) => !town(x, z) && chan(x, z) && !caneAt(x, z) && (wetland(x, z) ? r() < 0.9 : r() < 0.06 + swampW(x, z) * 0.5));
  cyp.push([-248, -82, 3.0], [-206, 54, 1.5], [-230, 30, 1.6]);
  const ct = mossTrees(group, hf, r, cyp, 'cypress');
  const oaks = place(320, (x, z) => !town(x, z) && chan(x, z) && !caneAt(x, z) && hf(x, z) > 0.9 && r() < 0.5);
  oaks.push([30, 118, 2.3], [94, 118, 1.3], [24, 176, 1.2], [-30, -186, 1.2], [40, -132, 1.1], [-170, -12, 1.2]);
  mossTrees(group, hf, r, oaks, 'oak');
  E.scatterTrees(group, hf, r, map, place(380, (x, z) => !town(x, z) && chan(x, z) && !caneAt(x, z) && hf(x, z) > 0.4), 'elm');
  inst(g.palm, G.windMatFor(0xffffff), place(1100, (x, z) => !town(x, z) && chan(x, z) && !caneAt(x, z) && hf(x, z) > 0.2), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.8 + r() * 0.8; o.scale.set(s, s, s); o.rotation.y = r() * 6.28; const v = 0.8 + r() * 0.3; c.setRGB(0.24 * v, 0.38 * v, 0.2 * v); });
  // sugar cane in rows east of the railroad
  const cane = []; for (let x = 162; x < 290; x += 3.4) for (let z = -26; z < 290; z += 2.8) if (caneAt(x, z) && r() < 0.6 && !W.blocked(x, z, 1, map) && Math.hypot(x - 188, z + 172) > 10) cane.push([x + (r() - 0.5) * 0.8, z + (r() - 0.5) * 1.2]);
  inst(g.cane, G.windMatFor(0xffffff), cane, (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.8 + r() * 0.4; o.scale.set(s, s * (0.8 + r() * 0.4), s); o.rotation.y = r() * 6.28; const v = 0.85 + r() * 0.25; c.setRGB(0.42 * v, 0.54 * v, 0.24 * v); }, true);
  // the egret rookery on Lake Martin: white birds roosting in the cypress crowns
  const nests = ct.filter(p => Math.hypot(p[0] - 150, p[1] + 60) < 34).slice(0, 26), birds = [];
  for (const p of nests) for (let k = 0; k < 3; k++) { const a = r() * 6.28, d = 1 + r() * 2.2; birds.push([p[0] + Math.cos(a) * d * p[2], p[1] + Math.sin(a) * d * p[2], hf(p[0], p[1]) + (10.4 + r() * 1.2) * p[2] * p[4]]); }
  const bird = new T.SphereGeometry(0.3, 6, 4); bird.scale(0.8, 1, 1.6);
  inst(bird, new T.MeshLambertMaterial({ color: 0xffffff }), birds, (o, p, c) => { o.position.set(p[0], p[2], p[1]); o.rotation.y = r() * 6.28; c.setRGB(0.96, 0.96, 0.94); });
  // water lilies and duckweed on the still water
  inst(new T.CircleGeometry(0.6, 6).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: 0xffffff }), place(900, (x, z) => { const h = hf(x, z); return h < wy - 0.3 && h > -2.2 && Math.abs(x - tx(z)) > 5; }), (o, p, c) => { o.position.set(p[0], wy + 0.04, p[1]); const s = 0.6 + r() * 1.4; o.scale.set(s, 1, s); const v = 0.8 + r() * 0.3; c.setRGB(0.3 * v, 0.46 * v, 0.2 * v); });
}

// ================= New Orleans =================
const SQ = { x0: -32, x1: 32, z0: 50, z1: 88 };
const inSquare = (x, z) => x > SQ.x0 && x < SQ.x1 && z > SQ.z0 && z < SQ.z1;
const inCongo = (x, z) => x > 84 && x < 116 && z > -66 && z < -34;
const inCem = (x, z) => x > -150 && x < -90 && z > -180 && z < -122;
const garden = (x, z) => x < -165 && x > -310 && z > -160 && z < 50;
function nolaCol(x, z, h, sl, c) {
  const d = W.NOLA_LANDD(x, z), rz = W.NOLA_RIVER(x);
  let r = 0.45, g = 0.42, b = 0.35; const n = W.noise(x / 22, z / 22) * 0.04; r += n; g += n; b += n;
  const green = inSquare(x, z) || inCongo(x, z) || garden(x, z) || z > rz - 32 || z < -186 || x > 250 || x < -300 || z > rz + 100;
  if (green) { r = 0.36 + n; g = 0.47 + n; b = 0.23; }
  if (z < -186) { const sw = sat((-186 - z) / 20); r -= sw * 0.06; g -= sw * 0.06; b -= sw * 0.04; }
  if (inCem(x, z)) { r = 0.68; g = 0.66; b = 0.6; }
  const shore = sat((d + 5) / 5); r = r * (1 - shore) + 0.36 * shore; g = g * (1 - shore) + 0.32 * shore; b = b * (1 - shore) + 0.24 * shore;
  for (const s of W.NOLA_STREETS) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) { r = 0.44; g = 0.42; b = 0.39; break; }
  c.setRGB(r, g, b);
}
function nolaSplat(x, z, h, sl, o) {
  let road = 0; for (const s of W.NOLA_STREETS) if (x > s.x0 - 1 && x < s.x1 + 1 && z > s.z0 - 1 && z < s.z1 + 1) { road = 0.98; break; }
  const d = W.NOLA_LANDD(x, z), rz = W.NOLA_RIVER(x), green = inSquare(x, z) || inCongo(x, z) || garden(x, z) || z > rz - 32 || z < -186;
  const lot = !green && !road && !inCem(x, z) ? 0.85 : 0, shore = sat((d + 6) / 5), swamp = sat((-190 - z) / 16);
  o[0] = Math.max(shore, swamp * 0.6) * (1 - road); o[1] = (z < -186 ? 0.5 : garden(x, z) ? 0.35 : 0) * (1 - road) * (1 - shore); o[2] = Math.max(lot, inCem(x, z) ? 0.6 : 0) * (1 - road); o[3] = road;
  return 0.95 + W.noise(x / 80, z / 80) * 0.1;
}
function buildNOLA(group, R) {
  const hf = R.height, r = D.rng(1718), map = 'nola', rz = W.NOLA_RIVER, wy = W.NOLA_WATER.y;
  G.STREETS.nola = W.NOLA_STREETS; G.SPLAT.nola = nolaSplat; G.ROADS.nola = [];
  G.buildTerrainFor(hf, nolaCol, group, R.buildings, 1e5, map);
  const b = new Painted(), glow = new G.Builder(), lights = { n: 0 };
  for (const B of R.buildings) E.drawEast(B, b, glow, hf, r, lights, group);
  sheet(group, riverWater(), wy);
  // the wharf along the levee: a timber deck on pilings, cotton bales and barrels; steamboats tied up below the square
  for (let x = -130; x <= 250; x += 4) { const z = rz(x), y = hf(x, z - 6) + 0.25, k = (rz(x + 1) - rz(x - 1)) / 2, a = Math.atan(k);
    b.box(x, y, z + 1, 4.1, 0.24, 12, 0x7a5e40, -a); if (((x + 130) / 4) % 2 === 0) for (const dz of [5, 7]) b.cyl(x, wy - 0.6, z + dz, 0.25, 3.4, 0x4a3a28, 6);
    if (r() < 0.22) { const n = 1 + Math.floor(r() * 4); for (let i = 0; i < n; i++) { const px = x + (r() - 0.5) * 3, py = y + 0.7 + Math.floor(i / 2) * 1.2, pz = z + (r() - 0.5) * 6; if (r() < 0.6) bale(b, px, py, pz, 1.25, 1.15, 1.2, r()); else crate(b, px, py, pz, 1.2, 1.2, 1.2, 0x8a6a40, r()); } } }
  for (let x = -126; x <= 240; x += 9) { if (Math.abs(x) < 12 || r() < 0.3) continue; const z = rz(x) - 14 - r() * 18; if (W.blocked(x, z, 3, map) || z < 98) continue; const y = hf(x, z), kind = r();
    if (kind < 0.45) { const n = 4 + Math.floor(r() * 6); for (let i = 0; i < n; i++) bale(b, x + (i % 3) * 1.3 - 1.3, y + 0.6 + Math.floor(i / 6) * 1.2, z + (Math.floor(i / 3) % 2) * 1.3, 1.22, 1.15, 1.2, 0.05); }
    else if (kind < 0.75) { for (let i = 0; i < 6; i++) barrel(b, x + (i % 3) * 1.0 - 1, y + 0.55, z + Math.floor(i / 3) * 1.0, 0.45, 1.1, i % 2 ? 0x7a4c2a : 0x946a3e); }
    else { const a = r() * 3; b.box(x, y + 1.1, z, 2.0, 0.3, 4.4, 0x6a5038, a); for (const s of [-1, 1]) for (const t of [-1.4, 1.4]) wheel(b, x + Math.cos(a) * s * 1.1 + Math.sin(a) * t, y + 0.62, z - Math.sin(a) * s * 1.1 + Math.cos(a) * t, 0.66, a, 0x4a2a1e); bale(b, x, y + 1.9, z, 1.6, 1.2, 1.7, a);
      for (const s of [-1, 1]) b.box(x + Math.cos(a) * s * 0.98, y + 1.45, z - Math.sin(a) * s * 0.98, 0.1, 0.45, 4.4, 0x8a3a26, a); } }
  for (const x of [-70, 40, 130, 236]) { const k = (rz(x + 1) - rz(x - 1)) / 2; ship(b, x, rz(x) + 14, Math.atan2(1, k), wy - 0.3, x === 236 ? 'sloop' : 'steamer'); }
  ship(b, 60, 214, 1.4, wy - 0.3, 'sloop'); ship(b, -150, 240, 1.75, wy - 0.3, 'steamer');
  // Jackson Square: General Jackson on his rearing horse, an iron fence, paths and benches
  { const x = 0, z = 70, y = hf(x, z), br = 0x4a6050, dk = 0x2e3a30;
    b.box(x, y + 0.2, z, 5.6, 0.4, 5.6, 0xa8a090); b.box(x, y + 1.0, z, 4.4, 1.6, 4.4, 0xd8d0c0); b.box(x, y + 1.9, z, 4.8, 0.3, 4.8, 0xe8e2d4); b.box(x, y + 2.6, z, 3.0, 1.2, 3.6, 0xc8c0b0); b.box(x, y + 3.25, z, 3.4, 0.2, 4.0, 0xe8e2d4);
    for (const s of [-1, 1]) { b.box(x + s * 2.22, y + 1.05, z, 0.06, 0.8, 1.8, 0xb8893a); b.box(x + s * 2.24, y + 1.05, z, 0.06, 0.56, 1.5, dk); }
    tbox(b, x, y + 4.75, z + 0.2, 1.05, 1.15, 2.6, br, 0, -0.55); tbox(b, x, y + 4.4, z - 0.75, 1.15, 1.1, 1.0, br, 0, -0.45); tbox(b, x, y + 5.3, z + 1.15, 1.0, 1.0, 0.9, br, 0, -0.6);
    tbox(b, x, y + 6.0, z + 1.55, 0.55, 1.3, 0.7, br, 0, 0.55); tbox(b, x, y + 6.55, z + 2.05, 0.42, 0.46, 0.95, br, 0, 0.45);
    for (let i = 0; i < 4; i++) tbox(b, x, y + 6.7 - i * 0.36, z + 1.55 - i * 0.24, 0.16, 0.5, 0.4, dk, 0, -0.6);   // the mane
    for (const s of [-0.16, 0.16]) b.box(x + s, y + 6.9, z + 1.85, 0.1, 0.24, 0.1, br);
    for (const s of [-0.38, 0.38]) { rod(b, x + s, y + 4.0, z - 0.8, x + s, y + 3.35, z - 1.15, 0.3, br); rod(b, x + s, y + 4.0, z - 0.8, x + s, y + 3.9, z - 0.3, 0.3, br);
      rod(b, x + s, y + 5.0, z + 1.2, x + s, y + 4.9, z + 2.2, 0.26, br); rod(b, x + s, y + 4.9, z + 2.2, x + s, y + 4.2 + s * 0.6, z + 2.1, 0.22, br); b.box(x + s, y + 4.15 + s * 0.6, z + 2.1, 0.3, 0.2, 0.34, dk);
      rod(b, x + s * 1.5, y + 5.5, z + 0.1, x + s * 1.9, y + 4.6, z + 0.55, 0.3, br); }
    rod(b, x, y + 4.7, z - 1.2, x, y + 4.1, z - 2.1, 0.36, dk); rod(b, x, y + 4.1, z - 2.1, x, y + 3.35, z - 2.15, 0.26, dk);
    tbox(b, x, y + 6.0, z, 0.72, 1.2, 0.5, br, 0, 0.12); tbox(b, x, y + 5.7, z - 0.38, 0.8, 1.1, 0.14, dk, 0, 0.35); b.box(x, y + 6.82, z, 0.4, 0.42, 0.4, br); b.box(x, y + 7.08, z, 0.9, 0.1, 0.42, dk); b.box(x, y + 7.2, z, 0.34, 0.26, 0.3, dk);
    rod(b, x + 0.4, y + 6.35, z, x + 0.6, y + 6.9, z + 0.3, 0.2, br); b.box(x + 0.6, y + 7.05, z + 0.32, 0.7, 0.08, 0.36, dk); }
  for (const [x0, z0, x1, z1] of [[SQ.x0, SQ.z0, SQ.x1, SQ.z0], [SQ.x0, SQ.z1, SQ.x1, SQ.z1], [SQ.x0, SQ.z0, SQ.x0, SQ.z1], [SQ.x1, SQ.z0, SQ.x1, SQ.z1]]) {
    const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), n = Math.round(L / 2);
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; if (Math.abs(x) < 3 || Math.abs(z - 69) < 3) continue; const y = hf(x, z); b.box(x, y + 0.9, z, 0.06, 0.06, 2, IRON, a); b.box(x, y + 0.14, z, 0.06, 0.08, 2, IRON, a); for (let q = 0; q < 4; q++) { const px = x + Math.sin(a) * (q - 1.5) * 0.5, pz = z + Math.cos(a) * (q - 1.5) * 0.5; b.box(px, y + 0.6, pz, 0.05, 1.2, 0.05, IRON); b.box(px, y + 1.24, pz, 0.09, 0.12, 0.09, 0xb08a3a); }
      if (k % 4 === 0) { const px = x - Math.sin(a), pz = z - Math.cos(a); b.box(px, y + 0.75, pz, 0.14, 1.5, 0.14, IRON); b.box(px, y + 1.56, pz, 0.2, 0.16, 0.2, 0xb08a3a); } }
  }
  for (const [x, z] of [[-14, 60], [14, 60], [-14, 80], [14, 80]]) { const y = hf(x, z); for (const dz of [-0.14, 0.14]) b.box(x, y + 0.46, z + dz, 2.4, 0.08, 0.24, 0x7a5a36); for (const yy of [0.72, 0.98]) b.box(x, y + yy, z - 0.3, 2.4, 0.18, 0.07, 0x7a5a36); for (const s of [-1.14, 1.14]) { b.box(x + s, y + 0.24, z, 0.1, 0.48, 0.6, IRON); b.box(x + s, y + 0.62, z - 0.31, 0.1, 1.0, 0.08, IRON); b.box(x + s, y + 0.66, z, 0.1, 0.08, 0.58, IRON); } }
  // St. Louis Cemetery: rows of whitewashed tombs and a few society vaults inside a whitewashed wall
  for (let x = -146; x <= -94; x += 3.6) for (let z = -176; z <= -126; z += 5.2) { if (Math.abs(z + 151) < 2.6 || Math.abs(x + 120) < 1.8) continue; if (r() < 0.82) tomb(b, hf, x + (r() - 0.5) * 0.4, z, 0, r, r() < 0.06); }
  for (const [x0, z0, x1, z1] of [[-152, -182, -88, -182], [-152, -120, -88, -120], [-152, -182, -152, -120], [-88, -182, -88, -120]]) {
    const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), n = Math.round(L / 4);
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; if (Math.abs(x + 120) < 3 || Math.abs(z + 151) < 3) continue; b.box(x, hf(x, z) + 1.1, z, 0.5, 2.2, 4.05, 0xe4e0d6, a); }
  }
  // Canal Street: the mule-car line down the neutral ground, a car waiting at the levee
  rails(b, hf, [[-150, -158], [-150, 128]], 1.5);
  { const x = -150, z = 60, y = hf(x, z); b.box(x, y + 1.6, z, 2.4, 2.4, 6, 0xc8a050); b.box(x, y + 2.95, z, 2.6, 0.3, 6.4, 0x6a3a22); for (let w = 0; w < 4; w++) for (const s of [-1, 1]) glow.box(x + s * 1.22, y + 2.0, z - 2.2 + w * 1.45, 0.06, 0.8, 0.9, WIN); b.box(x, y + 1.0, z + 4.2, 0.6, 1.2, 1.6, 0x5a4434); }
  // the railroad out of Union Depot, along the levee road, and the telegraph
  const rp = [[-168, -170], [-168, 40], [-168, 122]]; rails(b, hf, rp, 1.5); poles(b, hf, [[-168, -150], [-168, -110], [-168, -70], [-168, -30], [-168, 10], [-168, 50]], -4);
  // Algiers on the far bank: cottages and a church among the trees, looked at across the river
  for (let i = 0; i < 26; i++) { const x = -260 + i * 20 + (r() - 0.5) * 8, z = rz(x) + 124 + r() * 30; if (z > 340) continue; const y = hf(x, z), w = 7 + r() * 5, d = 8; b.box(x, y + 2, z, w, 4, d, pick(r, STUCCO)); b.geo(GABLE, x, y + 4, z, w + 0.6, 3, d + 1.6, SLATE); if (r() < 0.5) glow.box(x, y + 1.8, z - d / 2 - 0.05, 1, 1.4, 0.1, WIN); }
  { const x = 40, z = rz(40) + 140, y = hf(x, z); b.box(x, y + 4, z, 10, 8, 16, 0xe8e0d0); b.geo(GABLE, x, y + 8, z, 16.4, 4, 10.4, SLATE, Math.PI / 2); b.box(x, y + 9, z - 8, 3, 18, 3, 0xe8e0d0); b.geo(CONE8, x, y + 20, z - 8, 1.6, 4, 1.6, SLATE); }
  // the Dueling Oaks: a little clearing in the swamp with a stone marker
  b.box(-60, hf(-60, -232) + 0.6, -232, 0.8, 1.2, 0.3, 0xb0a898);
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true; group.add(m);
  group.add(glow.mesh(G.glowMat));
  const inst = instancer(group), g = southGeos();
  // gas lamps at the corners of the Quarter, round the square, down Canal Street and the Esplanade
  const lp = []; for (const x of [-120, -80, -40, 0, 40, 80, 120]) for (const z of [-110, -70, -30, 10, 50, 90]) if (r() < 0.75) lp.push([x + 3.5, z + 3.5]);
  for (let z = -150; z <= 120; z += 18) { lp.push([-160.5, z]); lp.push([-139.5, z]); } for (let z = -110; z <= 90; z += 20) lp.push([145, z]);
  for (const [x, z] of [[-26, 54], [26, 54], [-26, 84], [26, 84]]) lp.push([x, z]); lamps(group, hf, lp.filter(p => !W.blocked(p[0], p[1], 0.6, map)));
  // trees: live oaks in the Garden District and along the Esplanade, sycamores in the squares, cypress in the back swamp
  const place = placer(r, hf, map), land = (x, z) => W.NOLA_LANDD(x, z) < -4;
  const oaks = [];
  for (const x of [-299, -281, -259, -241, -219, -201]) for (let z = -144; z <= 34; z += 15) if (r() < 0.8 && !W.blocked(x, z, 2, map)) oaks.push([x + (r() - 0.5) * 2, z + (r() - 0.5) * 3]);
  for (let z = -110; z <= 90; z += 16) if (!W.blocked(150, z, 2, map)) oaks.push([150, z, 0.75]);
  oaks.push([-70, -226, 1.9], [-50, -240, 1.7], [-64, -246, 1.5], [-46, -222, 1.4]);
  oaks.push(...place(90, (x, z) => land(x, z) && z > -186 && z < -116 && !inCem(x, z) && (x < -160 || x > 128) && r() < 0.6));
  mossTrees(group, hf, r, oaks, 'oak');
  const sq = []; for (const x of [-24, -12, 12, 24]) for (const z of [56, 82]) sq.push([x, z]); for (const z of [62, 76]) for (const x of [-26, 26]) sq.push([x, z]);
  for (let i = 0; i < 14; i++) { const x = 88 + r() * 24, z = -62 + r() * 24; sq.push([x, z]); }
  E.scatterTrees(group, hf, r, map, sq, 'elm');
  E.scatterTrees(group, hf, r, map, place(180, (x, z) => W.NOLA_LANDD(x, z) < -2 && (z > rz(x) + 112 || x > 252 || (x < -300 && z > -160))), 'oak', false);
  const cyp = place(700, (x, z) => z < -192 && z > -270 && land(x, z) && Math.hypot(x + 60, z + 234) > 12 && Math.abs(x - 30 - 18 * Math.sin(z / 30)) > 5);
  mossTrees(group, hf, r, cyp, 'cypress');
  inst(g.palm, G.windMatFor(0xffffff), place(700, (x, z) => land(x, z) && (z < -188 || garden(x, z)) && !W.blocked(x, z, 1.5, map)), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.1, p[1]); const s = 0.8 + r() * 0.7; o.scale.set(s, s, s); o.rotation.y = r() * 6.28; const v = 0.8 + r() * 0.3; c.setRGB(0.24 * v, 0.38 * v, 0.2 * v); });
  // flower beds and banana plants in courtyards and gardens
  const bush = new T.IcosahedronGeometry(1, 0); bush.translate(0, 0.55, 0);
  inst(bush, G.windMatFor(0xffffff), place(420, (x, z) => land(x, z) && (garden(x, z) || (inSquare(x, z) && (Math.abs(x) > 27 || Math.abs(z - 69) > 15) && Math.abs(x) > 3 && Math.abs(z - 69) > 3) || inCongo(x, z)) && !W.blocked(x, z, 1.5, map)), (o, p, c) => { o.position.set(p[0], hf(p[0], p[1]) - 0.15, p[1]); const s = 0.5 + r() * 0.7; o.scale.set(s, s * 0.8, s); const f = r(); if (f < 0.1) c.setRGB(0.62, 0.3, 0.36); else if (f < 0.16) c.setRGB(0.7, 0.62, 0.36); else { const v = 0.8 + r() * 0.3; c.setRGB(0.24 * v, 0.4 * v, 0.2 * v); } });
}

G.regionStyles.bayou = buildBayou; G.regionStyles.nola = buildNOLA;
G.rx.south = { southGeos, mossTrees, sheet, tomb, bridge, poles, pirogue, segD, railing, STUCCO, SHUT };

// ---------------- the alligator, and quest pickups ----------------
function gator(o) {
  const root = new T.Group(), body = new T.Group(); root.add(body);
  const M = (c, e) => new T.MeshLambertMaterial(Object.assign({ color: c }, e ? { emissive: e } : {}));
  const col = o.col || 0x3a4a2a, dark = new T.Color(col).multiplyScalar(0.7).getHex(), belly = 0xb8b090;
  const part = (g, m, x, y, z, sx, sy, sz, p) => { const k = new T.Mesh(g, m); k.position.set(x, y, z); k.scale.set(sx, sy, sz); k.castShadow = true; (p || body).add(k); return k; };
  const B = new T.BoxGeometry(1, 1, 1), skin = M(col), sd = M(dark), bm = M(belly);
  part(B, skin, 0, 0.36, 0, 0.95, 0.42, 2.2); part(B, bm, 0, 0.2, 0, 0.8, 0.12, 2.0);
  for (let i = 0; i < 6; i++) for (const s of [-0.22, 0.22]) part(B, sd, s, 0.6, -0.9 + i * 0.36, 0.14, 0.1, 0.2);   // the ridged back
  const head = new T.Group(); head.position.set(0, 0.42, 1.08); body.add(head);
  part(B, skin, 0, 0, 0.5, 0.62, 0.24, 1.0, head); part(B, skin, 0, 0.02, 1.2, 0.42, 0.18, 0.7, head);
  for (const s of [-0.2, 0.2]) { part(B, sd, s, 0.16, 0.2, 0.16, 0.12, 0.2, head); part(B, M(0xd8c040, 0x605010), s, 0.2, 0.26, 0.06, 0.06, 0.06, head); }
  part(B, M(0xf0ece0), 0, -0.12, 0.9, 0.44, 0.04, 1.1, head);   // teeth along the jaw line
  part(B, skin, 0, 0.24, 1.6, 0.5, 0.14, 1.5);                     // the lower jaw
  const tail = new T.Group(); tail.position.set(0, 0.36, -1.1); body.add(tail);
  part(B, skin, 0, 0, -0.6, 0.62, 0.36, 1.2, tail); const t2 = new T.Group(); t2.position.z = -1.2; tail.add(t2);
  part(B, skin, 0, -0.04, -0.6, 0.38, 0.26, 1.2, t2); part(B, skin, 0, -0.06, -1.5, 0.2, 0.16, 0.8, t2);
  for (let i = 0; i < 4; i++) part(B, sd, 0, 0.22 - i * 0.03, -0.3 - i * 0.6, 0.1, 0.12, 0.24, i < 2 ? tail : t2);
  const legs = [];
  for (const [x, z] of [[-0.52, 0.7], [0.52, 0.7], [-0.52, -0.62], [0.52, -0.62]]) { const lg = new T.Group(); lg.position.set(x, 0.32, z); body.add(lg); part(B, skin, Math.sign(x) * 0.12, -0.12, 0, 0.3, 0.2, 0.22, lg); part(B, sd, Math.sign(x) * 0.22, -0.26, 0.06, 0.22, 0.08, 0.3, lg); legs.push(lg); }
  body.userData.rig = { legs, tail, head }; root.userData.body = body;
  return root;
}
const PICK = { crawtrap: 1, birdbook: 1, moss: 1, glove: 1 };
const baseModel = G.makeModel;
G.makeModel = function (info) {
  if (info.k === 'm' || info.k === undefined) { const d = D.MOBS[info.ty]; if (d && d.model === 'gator') { const m = gator({ col: d.col }), s = info.sc || 1; m.scale.setScalar(s); m.userData.h = 1.0 * s; return m; } }
  if (info.k !== 'o' || !PICK[info.ty]) return baseModel(info);
  const g = new T.Group(), L = (c, e) => new T.MeshLambertMaterial(Object.assign({ color: c }, e ? { emissive: e } : {}));
  if (info.ty === 'crawtrap') { const c = new T.Mesh(new T.CylinderGeometry(0.32, 0.32, 0.7, 8, 1, true), new T.MeshLambertMaterial({ color: 0x8a8a80, wireframe: true })); c.rotation.z = Math.PI / 2; c.position.y = 0.34; g.add(c);
    for (const s of [-0.35, 0.35]) { const ring = new T.Mesh(new T.TorusGeometry(0.32, 0.03, 4, 12), L(0x6a5a40)); ring.rotation.y = Math.PI / 2; ring.position.set(s, 0.34, 0); g.add(ring); } g.userData.h = 0.8; }
  else if (info.ty === 'moss') { for (let i = 0; i < 5; i++) { const s = new T.Mesh(new T.ConeGeometry(0.12, 0.9, 4), L(0x9aa08a)); s.rotation.x = Math.PI; s.position.set((i - 2) * 0.1, 0.5, (i % 2) * 0.1); g.add(s); } const k = new T.Mesh(new T.BoxGeometry(0.5, 0.06, 0.06), L(0x5a4430)); k.position.y = 0.96; g.add(k); g.userData.h = 1.1; }
  else if (info.ty === 'glove') { const p = new T.Mesh(new T.BoxGeometry(0.3, 0.06, 0.4), L(0xf0ece4)); p.position.y = 0.05; p.rotation.y = 0.5; g.add(p);
    for (let i = 0; i < 4; i++) { const f = new T.Mesh(new T.BoxGeometry(0.05, 0.05, 0.18), L(0xf0ece4)); f.position.set(Math.cos(0.5) * (i - 1.5) * 0.07 + 0.08, 0.05, -Math.sin(0.5) * (i - 1.5) * 0.07 + 0.22); f.rotation.y = 0.5; g.add(f); }
    const env = new T.Mesh(new T.BoxGeometry(0.34, 0.02, 0.22), L(0xe8dcc0)); env.position.set(-0.12, 0.09, -0.04); g.add(env); const seal = new T.Mesh(new T.CylinderGeometry(0.04, 0.04, 0.02, 8), L(0xa02020)); seal.position.set(-0.12, 0.11, -0.04); g.add(seal); g.userData.h = 0.5; }
  else { const bk = new T.Mesh(new T.BoxGeometry(0.42, 0.08, 0.3), L(0x3a5a3a)); bk.position.y = 0.05; bk.rotation.y = 0.3; g.add(bk); const pg = new T.Mesh(new T.BoxGeometry(0.38, 0.03, 0.26), L(0xf0e8d0)); pg.position.y = 0.1; pg.rotation.y = 0.3; g.add(pg);
    const fe = new T.Mesh(new T.BoxGeometry(0.03, 0.02, 0.3), L(0xffffff)); fe.position.set(0.05, 0.13, 0); fe.rotation.y = 0.9; g.add(fe); g.userData.h = 0.5; }
  g.userData.obj = true; g.userData.spin = 0;
  return g;
};
})();
