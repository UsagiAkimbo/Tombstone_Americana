// SUNDOWN REACH - 0.60: painting a rider's texture, the way World of Warcraft composes its character skins.
// One atlas per rider, laid out by the Blender unwrap (assets/human-src/build_human.py): the skin first (with painted
// light and shade, since WoW's textures carry their own), then the face (eyes, brows, lips, markings, stubble), hair
// and beard colour, then each worn item in its own band: trousers, boots, shirt or coat, sleeves, gloves, bracers,
// belt, the duster's panels, the bandana, and small swatches for the hat, shoulders, weapon and off hand.
// Every item is painted from its look and finish (shared/catalog.js): Oxblood leather, Gingham, Blued iron, Walnut...
// with a hand-painted pattern for its material and more trim the better its quality.
'use strict';
(() => {
const HP = window.HUMAN_PAINT = {};
const TAU = Math.PI * 2;
const hexRGB = (h) => { const n = parseInt(String(h).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const rgb = (c) => 'rgb(' + c.map(v => Math.max(0, Math.min(255, Math.round(v)))).join(',') + ')';
const shade = (h, k) => rgb(hexRGB(h).map(v => v * k));
const mix = (a, b, t) => { const A = hexRGB(a), B = hexRGB(b); return rgb(A.map((v, i) => v + (B[i] - v) * t)); };
const rnd = (seed) => { let s = seed >>> 0 || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

// ---------------- material tiles: small hand-painted patterns, made once ----------------
const tiles = {};
function tileCanvas(n) { const c = document.createElement('canvas'); c.width = c.height = n; return c; }
function tile(kind, c1, c2) {
  const key = kind + c1 + c2; if (tiles[key]) return tiles[key];
  const N = 32, cv = tileCanvas(N), x = cv.getContext('2d'), r = rnd(kind.length * 977 + N);
  x.fillStyle = c1; x.fillRect(0, 0, N, N);
  const dots = (n, sz, col, a) => { x.globalAlpha = a; x.fillStyle = col; for (let i = 0; i < n; i++) x.fillRect(r() * N, r() * N, sz, sz); x.globalAlpha = 1; };
  const lines = (step, col, a, w, vert) => { x.globalAlpha = a; x.fillStyle = col; for (let i = 0; i < N; i += step) vert ? x.fillRect(i, 0, w, N) : x.fillRect(0, i, N, w); x.globalAlpha = 1; };
  const dk = shade(c1, 0.72), lt = shade(c1, 1.2);
  switch (kind) {
    case 'weave': lines(2, dk, 0.18, 1, true); lines(2, dk, 0.14, 1, false); dots(30, 1, lt, 0.2); break;
    case 'tweed': for (let i = 0; i < 120; i++) { x.fillStyle = r() < 0.5 ? dk : lt; x.globalAlpha = 0.35; x.fillRect(r() * N, r() * N, 2, 1); } x.globalAlpha = 1; break;
    case 'check': x.fillStyle = c2; x.globalAlpha = 0.55; for (let i = 0; i < N; i += 8) { x.fillRect(i, 0, 4, N); x.fillRect(0, i, N, 4); } x.globalAlpha = 1; break;
    case 'plaid': x.fillStyle = c2; x.globalAlpha = 0.5; for (let i = 0; i < N; i += 16) { x.fillRect(i, 0, 6, N); x.fillRect(0, i, N, 6); } x.fillStyle = lt; x.globalAlpha = 0.3; for (let i = 8; i < N; i += 16) { x.fillRect(i, 0, 1, N); x.fillRect(0, i, N, 1); } x.globalAlpha = 1; break;
    case 'stripe': lines(6, c2, 0.6, 1, true); break;
    case 'dots': x.fillStyle = c2; for (let i = 0; i < 8; i++) { x.beginPath(); x.arc((i % 4) * 8 + 4 + (i >= 4 ? 4 : 0), (i < 4 ? 4 : 20), 1.6, 0, TAU); x.fill(); } dots(10, 1, c2, 0.5); break;
    case 'paisley': x.strokeStyle = c2; x.lineWidth = 1.2; for (let i = 0; i < 4; i++) { const cx = (i % 2) * 16 + 8, cy = (i >> 1) * 16 + 8; x.beginPath(); x.arc(cx, cy, 4, 0, TAU * 0.8); x.stroke(); x.fillStyle = c2; x.fillRect(cx - 1, cy - 1, 2, 2); } break;
    case 'suede': dots(220, 1, dk, 0.22); dots(120, 1, lt, 0.18); break;
    case 'hide': dots(160, 2, dk, 0.16); x.globalAlpha = 0.25; x.fillStyle = shade(c1, 0.6); for (let i = 0; i < 4; i++) { x.beginPath(); x.ellipse(r() * N, r() * N, 3 + r() * 5, 2 + r() * 3, r() * 3, 0, TAU); x.fill(); } x.globalAlpha = 1; break;
    case 'leather': dots(90, 1, dk, 0.25); x.strokeStyle = dk; x.globalAlpha = 0.15; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(r() * N, r() * N); x.lineTo(r() * N, r() * N); x.stroke(); } x.globalAlpha = 1; break;
    case 'tooled': dots(60, 1, dk, 0.25); x.strokeStyle = c2; x.globalAlpha = 0.45; x.lineWidth = 1; for (let i = 0; i < 2; i++) { x.beginPath(); x.arc(8 + i * 16, 16, 6, 0, TAU); x.stroke(); x.beginPath(); x.arc(8 + i * 16, 16, 2.5, 0, TAU); x.stroke(); } x.globalAlpha = 1; break;
    case 'plate': { const g = x.createLinearGradient(0, 0, 0, N); g.addColorStop(0, lt); g.addColorStop(0.5, c1); g.addColorStop(1, dk); x.fillStyle = g; x.fillRect(0, 0, N, N); lines(16, shade(c1, 0.5), 0.6, 1, false); dots(30, 1, lt, 0.3); break; }
    case 'rivet': lines(16, shade(c1, 0.5), 0.5, 1, false); x.fillStyle = c2; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(4 + i * 8, 4, 1.5, 0, TAU); x.fill(); } dots(20, 1, lt, 0.3); break;
    case 'scale': for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { x.strokeStyle = dk; x.lineWidth = 1; x.beginPath(); x.arc(i * 8 + (j % 2) * 4, j * 7, 4.5, 0, Math.PI); x.stroke(); } break;
    case 'canvas': lines(2, dk, 0.12, 1, true); dots(150, 1, dk, 0.15); break;
    case 'oilskin': { const g = x.createLinearGradient(0, 0, N, N); g.addColorStop(0, lt); g.addColorStop(0.5, c1); g.addColorStop(1, dk); x.fillStyle = g; x.fillRect(0, 0, N, N); dots(30, 1, lt, 0.25); break; }
    case 'wool': dots(260, 1, dk, 0.14); dots(160, 1, lt, 0.1); break;
    case 'felt': dots(200, 1, dk, 0.12); dots(80, 1, lt, 0.12); break;
    case 'metal': { const g = x.createLinearGradient(0, 0, N, N); g.addColorStop(0, lt); g.addColorStop(0.45, c1); g.addColorStop(0.55, lt); g.addColorStop(1, dk); x.fillStyle = g; x.fillRect(0, 0, N, N); break; }
    case 'stone': dots(80, 2, shade(c1, 0.6), 0.4); break;
    case 'wood': x.strokeStyle = dk; x.globalAlpha = 0.35; for (let i = 0; i < 10; i++) { x.beginPath(); const y = r() * N; x.moveTo(0, y); x.bezierCurveTo(10, y + 3, 20, y - 3, N, y + r() * 2); x.stroke(); } x.globalAlpha = 1; break;
    case 'fur': for (let i = 0; i < 160; i++) { x.strokeStyle = r() < 0.5 ? dk : lt; x.globalAlpha = 0.35; x.beginPath(); const px = r() * N, py = r() * N; x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 2, py + 3 + r() * 3); x.stroke(); } x.globalAlpha = 1; break;
    case 'hair': for (let i = 0; i < N; i++) { x.fillStyle = r() < 0.5 ? dk : lt; x.globalAlpha = 0.18 + r() * 0.25; x.fillRect(i, 0, 1, N); } x.globalAlpha = 1; break;
    case 'skin': dots(120, 1, dk, 0.05); dots(60, 1, lt, 0.05); break;
    case 'straw': lines(3, dk, 0.35, 1, false); lines(5, lt, 0.2, 1, true); break;
    default: dots(80, 1, dk, 0.12);
  }
  return (tiles[key] = cv);
}

// ---------------- the painter ----------------
// spec: { sex: 'm'|'f', look: [...], gv: { slot: [look, c1, c2, pattern, q] }, size, undead, skinCol, shirt, pants }
HP.paint = function (cv, spec, H) {
  const S = cv.width / 512, X = cv.getContext('2d');
  // 0.62 the atlas starts opaque: its alpha is now a glow mask (human.js lights whatever is punched out at the end)
  X.globalCompositeOperation = 'source-over'; X.globalAlpha = 1; X.fillStyle = '#6a6a6a'; X.fillRect(0, 0, cv.width, cv.height);
  const GLOW = [];
  const REG = H.reg, WRAP = H.wrap;
  const L = window.WWD.LOOK, lk = spec.look || [0, 0, 3, 0, 0, 1, 0, 0, 0, 0], sex = spec.sex;
  const r = rnd(spec.seed || 7);
  const R = (k) => { const g = REG[k]; return { x: g[0] * S, y: g[1] * S, w: g[2] * S, h: g[3] * S }; };
  const AX = (g, a) => g.x + g.w * (0.5 + a / TAU * WRAP);        // angle (0 = front) to x in a band
  const TY = (g, t) => g.y + g.h * (0.03 + (1 - t) * 0.94);         // 0 bottom .. 1 top to y
  const BW = (g) => g.w * WRAP / TAU;                                  // pixels per radian
  // fill a band between two angles and heights, wrapping round the back
  const fillA = (g, a0, a1, t0, t1, style) => {
    X.fillStyle = style; const y0 = TY(g, t1), y1 = TY(g, t0);
    for (const k of [-1, 0, 1]) { const xa = AX(g, a0 + k * TAU), xb = AX(g, a1 + k * TAU); if (xb < g.x || xa > g.x + g.w) continue; X.fillRect(Math.max(g.x, xa), y0, Math.min(g.x + g.w, xb) - Math.max(g.x, xa), y1 - y0); }
  };
  const fillR = (g, style) => { X.fillStyle = style; X.fillRect(g.x, g.y, g.w, g.h); };
  const pat = (kind, c1, c2) => X.createPattern(tile(kind, c1, c2 || c1), 'repeat');
  const clip = (g, fn) => { X.save(); X.beginPath(); X.rect(g.x, g.y, g.w, g.h); X.clip(); fn(); X.restore(); };
  // a vertical gradient over a band: darker at the joints, lighter in the middle (painted light, as WoW's textures carry)
  const modelLight = (g, top = 1.0, mid = 1.0, bot = 0.82, sides = 0.78) => {
    clip(g, () => {
      X.globalCompositeOperation = 'multiply';
      const gv = X.createLinearGradient(0, g.y, 0, g.y + g.h);
      gv.addColorStop(0, rgb([255 * top, 255 * top, 255 * top])); gv.addColorStop(0.5, rgb([255 * mid, 255 * mid, 255 * mid])); gv.addColorStop(1, rgb([255 * bot, 255 * bot, 255 * bot]));
      X.fillStyle = gv; X.fillRect(g.x, g.y, g.w, g.h);
      const gh = X.createLinearGradient(g.x, 0, g.x + g.w, 0), c = (v) => rgb([255 * v, 255 * v, 255 * v]);
      gh.addColorStop(0, c(sides)); gh.addColorStop(0.27, c(0.93)); gh.addColorStop(0.5, c(1)); gh.addColorStop(0.73, c(0.93)); gh.addColorStop(1, c(sides));
      X.fillStyle = gh; X.fillRect(g.x, g.y, g.w, g.h);
      X.globalCompositeOperation = 'source-over';
    });
  };
  const line = (x0, y0, x1, y1, col, w) => { X.strokeStyle = col; X.lineWidth = Math.max(0.6, w * S); X.beginPath(); X.moveTo(x0, y0); X.lineTo(x1, y1); X.stroke(); };
  const dot = (x, y, rr, col) => { X.fillStyle = col; X.beginPath(); X.arc(x, y, Math.max(0.5, rr * S), 0, TAU); X.fill(); };
  const GV = spec.gv || {};
  const tierMetal = (q) => ['#7a7a80', '#b8923e', '#c4c4cc', '#d8b040', '#ffcf5a'][q || 0];

  // ---- skin ----
  const skinHex = spec.skinCol || L.skins[lk[2]] || '#c58b62';
  const sk = hexRGB(skinHex);
  for (const k of ['head', 'torso', 'uarm', 'larm', 'hand', 'uleg', 'lleg', 'foot']) {
    const g = R(k); fillR(g, skinHex); X.fillStyle = pat('skin', skinHex); X.fillRect(g.x, g.y, g.w, g.h);
  }
  // warmth on the cheeks, nose and knuckles; shade under the jaw and on the torso's sides
  const head = R('head'), torso = R('torso');
  const warm = mix(skinHex, '#c04a3a', 0.25);
  X.globalAlpha = 0.35; for (const s of [-1, 1]) { X.fillStyle = warm; X.beginPath(); X.ellipse(AX(head, s * 0.5), TY(head, 0.39), 7 * S, 5 * S, 0, 0, TAU); X.fill(); } X.globalAlpha = 1;
  modelLight(head, 1.0, 1.0, 0.86, 0.72); modelLight(torso, 0.86, 1.0, 0.86, 0.74);
  for (const k of ['uarm', 'larm', 'uleg', 'lleg']) modelLight(R(k), 0.9, 1.0, 0.86, 0.8);

  // ---- the face (front of the head band) ----
  const eyeT = 0.515, browT = 0.6, mouthT = 0.27, noseT = 0.4;
  const F = (a, t) => [AX(head, a), TY(head, t)];
  const hairHex = (L.hairColors[lk[5]] || L.hairColors[1])[1], eyeHex = (L.eyes[lk[7]] || L.eyes[0])[1];
  const ink = mix(skinHex, '#1a0e08', 0.62);
  // eye sockets: a soft shadow above and around each eye
  X.globalAlpha = 0.25; for (const s of [-1, 1]) { const [ex, ey] = F(s * 0.37, eyeT + 0.01); X.fillStyle = shade(skinHex, 0.7); X.beginPath(); X.ellipse(ex, ey, 7.5 * S, 4.5 * S, 0, 0, TAU); X.fill(); } X.globalAlpha = 1;
  const face = L.faces[lk[3]] || {};
  const lid = face.lid || 0;
  for (const s of [-1, 1]) {
    const [ex, ey] = F(s * 0.37, eyeT), ew = (5.2 - lid * 0.6) * S, eh = (2.6 - lid * 0.6) * S;
    X.fillStyle = '#efe8dc'; X.beginPath(); X.ellipse(ex, ey, ew, eh, s * -0.08 * lid, 0, TAU); X.fill();
    dot(ex + s * 0.3 * S, ey, 1.9, spec.undead ? '#b8ffc8' : eyeHex); dot(ex + s * 0.3 * S, ey, 0.9, '#0e0a08');
    dot(ex + s * 0.3 * S - 0.6 * S, ey - 0.7 * S, 0.45, '#ffffff');
    line(ex - ew, ey - eh * 0.6, ex + ew, ey - eh * 0.6 - s * lid * 1.2 * S, ink, 1.3 + lid * 0.5);            // the upper lid line
    if (sex === 'f') { line(ex - s * ew * 0.6, ey - eh * 0.9, ex - s * ew * 1.25, ey - eh * 1.25, ink, 0.9); }
    // brows in the hair colour
    const [bx, by] = F(s * 0.37, browT), arch = sex === 'f' ? 1.4 : 0.6;
    X.strokeStyle = mix(hairHex, '#120c08', 0.3); X.lineWidth = (sex === 'f' ? 1.3 : 2.1) * S; X.lineCap = 'round';
    X.beginPath(); X.moveTo(bx - s * 5.5 * S, by + 0.8 * S); X.quadraticCurveTo(bx, by - arch * S, bx + s * 6.5 * S, by + 0.6 * S); X.stroke();
  }
  // nose: a shadow down one side and under the tip
  { const [nx, ny] = F(0, noseT); X.globalAlpha = 0.4; X.fillStyle = shade(skinHex, 0.62); X.beginPath(); X.ellipse(nx, ny + 1.5 * S, 4.2 * S * (1 + (face.noseW || 0) * 0.4), 1.6 * S, 0, 0, TAU); X.fill();
    X.fillRect(nx + 1.5 * S, TY(head, 0.53), 1.2 * S, (TY(head, noseT) - TY(head, 0.53))); X.globalAlpha = 1;
    dot(nx - 2.2 * S, ny + 1.2 * S, 0.9, shade(skinHex, 0.4)); dot(nx + 2.2 * S, ny + 1.2 * S, 0.9, shade(skinHex, 0.4)); }
  // mouth: lips a shade deeper than the skin, a line between them
  { const [mx, my] = F(0, mouthT), lw = (6.5 + (face.lips || 0) * 1.6) * S, lh = (1.6 + (face.lips || 0) * 0.9) * S;
    const mark = L.marks[sex][lk[8]] || 'None';
    const lip = mark === 'Rouge' ? '#a8323a' : mix(skinHex, sex === 'f' ? '#9a3a3a' : '#7a3a30', 0.35);
    X.fillStyle = lip; X.beginPath(); X.ellipse(mx, my - lh * 0.4, lw, lh, 0, Math.PI, TAU); X.fill(); X.beginPath(); X.ellipse(mx, my + lh * 0.2, lw * 0.9, lh * 1.15, 0, 0, Math.PI); X.fill();
    line(mx - lw, my, mx + lw, my, shade(skinHex, 0.45), 0.9);
    X.globalAlpha = 0.3; X.fillStyle = shade(skinHex, 0.7); X.beginPath(); X.ellipse(mx, TY(head, 0.13), 6 * S, 2.5 * S, 0, 0, TAU); X.fill(); X.globalAlpha = 1; }   // under the chin
  // markings
  { const mark = L.marks[sex][lk[8]] || 'None';
    if (mark === 'Freckles') { X.globalAlpha = 0.55; for (let i = 0; i < 26; i++) { const a = (r() - 0.5) * 1.3, t = 0.36 + r() * 0.12; dot(AX(head, a), TY(head, t), 0.55, shade(skinHex, 0.66)); } X.globalAlpha = 1; }
    if (mark === 'Cheek Scar') { line(AX(head, -0.55), TY(head, 0.48), AX(head, -0.42), TY(head, 0.3), mix(skinHex, '#e8c0b0', 0.5), 1.4); }
    if (mark === 'Brow Scar') { line(AX(head, 0.3), TY(head, 0.66), AX(head, 0.42), TY(head, 0.5), mix(skinHex, '#e8c0b0', 0.5), 1.3); }
    if (mark === 'Weathered') { X.globalAlpha = 0.35; for (const s of [-1, 1]) { line(AX(head, s * 0.58), TY(head, 0.52), AX(head, s * 0.66), TY(head, 0.48), ink, 0.7); line(AX(head, s * 0.2), TY(head, 0.32), AX(head, s * 0.3), TY(head, 0.22), ink, 0.7); } X.globalAlpha = 1; }
    if (mark === 'Broken Nose') { line(AX(head, -0.02), TY(head, 0.5), AX(head, 0.05), TY(head, 0.44), shade(skinHex, 0.55), 1.2); }
    if (mark === 'Beauty Mark') dot(AX(head, 0.3), TY(head, 0.33), 1.0, '#2a1810'); }
  // stubble and the shaved scalp
  const beardKey = (L.beards[sex] || ['none'])[lk[6]] || 'none';
  const hairKey = (L.hair[sex] || [])[lk[4]] || 'crop';
  if (sex === 'm' && beardKey !== 'none') {
    X.globalAlpha = beardKey === 'stubble' ? 0.38 : 0.28; X.fillStyle = mix(hairHex, skinHex, 0.25);
    X.beginPath(); X.moveTo(AX(head, -1.4), TY(head, 0.42)); X.quadraticCurveTo(AX(head, 0), TY(head, 0.36), AX(head, 1.4), TY(head, 0.42)); X.lineTo(AX(head, 1.5), TY(head, 0.0)); X.lineTo(AX(head, -1.5), TY(head, 0.0)); X.closePath(); X.fill();
    X.globalAlpha = 1; const [mx, my] = F(0, mouthT); X.fillStyle = skinHex; X.globalAlpha = 0.5; X.beginPath(); X.ellipse(mx, my, 7.5 * S, 3 * S, 0, 0, TAU); X.fill(); X.globalAlpha = 1;
  }
  // the hairline painted on the scalp, so short and shaved styles read
  { X.fillStyle = hairHex; X.globalAlpha = hairKey === 'bald' ? 0.22 : 0.85;
    X.beginPath(); X.moveTo(head.x, head.y); X.lineTo(head.x + head.w, head.y);
    for (let i = 0; i <= 24; i++) { const a = Math.PI - TAU * i / 24, ca = Math.cos(a), hl = ca > 0 ? 2.11 + (2.205 - 2.11) * Math.pow(ca, 1.5) : 2.11 + (2.03 - 2.11) * Math.pow(-ca, 1.2); X.lineTo(AX(head, a), TY(head, (hl - 1.95) / 0.35)); }
    X.closePath(); X.fill(); X.fillStyle = pat('hair', hairHex); X.globalAlpha *= 0.8; X.fill(); X.globalAlpha = 1; }
  // hair and beard bands: strands in the hair colour, darker at the roots
  for (const k of ['hair', 'beard']) {
    const g = R(k); fillR(g, hairHex); X.fillStyle = pat('hair', hairHex); X.fillRect(g.x, g.y, g.w, g.h);
    clip(g, () => { const gr = X.createLinearGradient(0, g.y, 0, g.y + g.h); gr.addColorStop(0, shade(hairHex, 1.25)); gr.addColorStop(0.6, hairHex); gr.addColorStop(1, shade(hairHex, 0.7)); X.globalCompositeOperation = 'multiply'; X.globalAlpha = 0.6; X.fillStyle = gr; X.fillRect(g.x, g.y, g.w, g.h); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; });
  }

  // ---- clothing, bottom up ----
  const uleg = R('uleg'), lleg = R('lleg'), foot = R('foot'), uarm = R('uarm'), larm = R('larm'), hand = R('hand');
  const fabric = (g, a0, a1, t0, t1, v, extra) => { fillA(g, a0, a1, t0, t1, v[1]); fillA(g, a0, a1, t0, t1, pat(v[3] || 'weave', v[1], v[2])); };
  const metalFor = (v) => tierMetal(v[4]);
  // 0.62 buttons an item names for itself: gold, brass, bone, or galvanic glass that glows blue
  const BTN = { gold: '#eab84a', brass: '#c8a050', bone: '#ece6d4', glow: '#9af6ff' };
  const btnFor = (v) => BTN[v[5]] || metalFor(v);
  const button = (v, x, y, rr) => { dot(x, y, v[5] === 'glow' ? rr * 1.35 : rr, btnFor(v)); if (v[5] === 'glow') GLOW.push([x, y, rr * 2.2]); };
  // trousers (always: a rider is never bare-legged), then whatever the legs slot says
  const pants = GV.legs || ['trousers', spec.pants || '#3c3428', '#20180f', 'weave', 0];
  const lookL = pants[0];
  fabric(torso, -Math.PI, Math.PI, 0, 0.42, pants); fabric(uleg, -Math.PI, Math.PI, 0, 1, pants); fabric(lleg, -Math.PI, Math.PI, 0, 1, pants);
  for (const g of [uleg, lleg]) { line(AX(g, Math.PI / 2), g.y, AX(g, Math.PI / 2), g.y + g.h, shade(pants[1], 0.6), 1); }
  if (lookL === 'stripes') for (const g of [uleg, lleg]) clip(g, () => { X.fillStyle = pat('stripe', pants[1], pants[2]); X.fillRect(g.x, g.y, g.w, g.h); });
  if (lookL === 'cavalry') for (const g of [uleg, lleg]) fillA(g, Math.PI / 2 - 0.12, Math.PI / 2 + 0.12, 0, 1, pants[2] === '#20180f' ? '#c8a050' : pants[2]);
  if (lookL === 'chaps' || lookL === 'leggings') {
    const lc = lookL === 'chaps' ? pants : pants; for (const g of [uleg, lleg]) { fillA(g, -1.2, 2.2, 0.05, 1, lc[1]); fillA(g, -1.2, 2.2, 0.05, 1, pat('hide', lc[1], lc[2])); }
    for (const g of [uleg, lleg]) for (let i = 0; i < 14; i++) line(AX(g, 2.2) + i % 2, g.y + g.h * i / 14, AX(g, 2.45), g.y + g.h * (i + 0.6) / 14, shade(lc[1], 1.15), 1.4);   // fringe down the seam
    if (lookL === 'chaps' && pants[4] >= 1) for (let i = 0; i < 3; i++) dot(AX(uleg, 1.8), uleg.y + uleg.h * (0.3 + i * 0.25), 2.2, metalFor(pants));
  }
  if (lookL === 'breeches') { fabric(uleg, -Math.PI, Math.PI, 0, 1, pants); modelLight(uleg, 1.05, 1.1, 0.8, 0.7); }
  if (lookL === 'greaves') for (const g of [uleg, lleg]) { fillA(g, -1.4, 1.4, 0.05, 0.95, pants[1]); fillA(g, -1.4, 1.4, 0.05, 0.95, pat('plate', pants[1], pants[2])); for (let i = 0; i < 4; i++) dot(AX(g, -1.2 + i * 0.8), g.y + g.h * 0.12, 1.4, metalFor(pants)); }
  // boots and shoes
  const ft = GV.feet || ['shoes', '#3a2a1e', '#1e140c', 'leather', 0], lookF = ft[0];
  fillR(foot, ft[1]); clip(foot, () => { X.fillStyle = pat(ft[3], ft[1], ft[2]); X.fillRect(foot.x, foot.y, foot.w, foot.h); });
  fillA(foot, Math.PI * 0.62, Math.PI * 1.38, 0, 1, shade(ft[1], 0.5)); fillA(foot, -Math.PI * 1.38, -Math.PI * 0.62, 0, 1, shade(ft[1], 0.5));   // the sole
  const shaft = lookF === 'tallboots' || lookF === 'spurred' ? 0.95 : lookF === 'boots' || lookF === 'sabatons' ? 0.55 : lookF === 'spats' ? 0.3 : lookF === 'moccasins' ? 0.12 : 0.08;
  fabric(lleg, -Math.PI, Math.PI, 0, shaft, ft);
  if (shaft > 0.4) { fillA(lleg, -Math.PI, Math.PI, shaft - 0.06, shaft, shade(ft[1], 0.65)); line(AX(lleg, -Math.PI / 2), TY(lleg, shaft), AX(lleg, -Math.PI / 2), TY(lleg, 0.05), shade(ft[1], 0.6), 1); }
  if (lookF === 'moccasins') { for (let i = 0; i < 7; i++) dot(foot.x + foot.w * (0.3 + i * 0.06), foot.y + foot.h * 0.6, 1.2, ['#c83030', '#e8e0c8', '#2a5a9a', '#e8b030'][i % 4]); }
  if (lookF === 'spats') fillA(lleg, -Math.PI, Math.PI, 0.02, 0.3, ft[2] === '#1e140c' ? '#d8d0bc' : ft[2]);
  if (lookF === 'sabatons') { fillR(foot, ft[1]); clip(foot, () => { X.fillStyle = pat('plate', ft[1], ft[2]); X.fillRect(foot.x, foot.y, foot.w, foot.h); }); }
  // shirt, the default under everything
  const shirt = spec.shirt || '#d6cdb8';
  fabric(torso, -Math.PI, Math.PI, 0.4, 1, ['shirt', shirt, shade(shirt, 0.7), 'weave', 0]);
  for (const g of [uarm, larm]) fabric(g, -Math.PI, Math.PI, 0, 1, ['shirt', shirt, shade(shirt, 0.7), 'weave', 0]);
  fillA(larm, -Math.PI, Math.PI, 0.0, 0.08, shade(shirt, 0.85));
  // what the chest slot is: a coat, a vest, a jacket, a breastplate...
  const ch = GV.chest, lookC = ch && ch[0];
  if (ch) {
    const c1 = ch[1], c2 = ch[2], full = (g) => fabric(g, -Math.PI, Math.PI, 0, 1, ch);
    const placket = (col) => { line(AX(torso, 0), TY(torso, 0.97), AX(torso, 0), TY(torso, 0.4), col, 1.5); for (let i = 0; i < 5; i++) button(ch, AX(torso, 0) + 2 * S, TY(torso, 0.9 - i * 0.11), 1.2); };
    const collar = (col) => { X.fillStyle = col; X.beginPath(); X.moveTo(AX(torso, -0.6), TY(torso, 1)); X.lineTo(AX(torso, 0), TY(torso, 0.88)); X.lineTo(AX(torso, 0.6), TY(torso, 1)); X.closePath(); X.fill(); };
    const sleeves = () => { full(uarm); full(larm); fillA(larm, -Math.PI, Math.PI, 0, 0.1, shade(c1, 0.75)); };
    switch (lookC) {
      case 'shirt': case 'smock': case 'rolledshirt': case 'collarshirt':
        fabric(torso, -Math.PI, Math.PI, 0.38, 1, ch); sleeves(); placket(shade(c1, 0.7)); collar(shade(c1, 0.85)); if (lookC === 'smock') fillA(torso, -1.2, 1.2, 0.8, 0.95, c2);
        if (lookC === 'rolledshirt') {   // 0.62 a gambler's sleeves, rolled to the elbow: bare forearms under a fat fold of cloth
          fillA(larm, -Math.PI, Math.PI, 0, 0.7, skinHex); fillA(larm, -Math.PI, Math.PI, 0, 0.7, pat('skin', skinHex));
          fillA(larm, -Math.PI, Math.PI, 0.68, 0.86, shade(c1, 0.95)); fillA(larm, -Math.PI, Math.PI, 0.68, 0.71, shade(c1, 0.72)); fillA(larm, -Math.PI, Math.PI, 0.77, 0.79, shade(c1, 0.8));
        }
        if (lookC === 'collarshirt') {   // 0.62 a professor's starched stand collar and turned-back cuffs, with links to match the buttons
          fillA(torso, -Math.PI, Math.PI, 0.93, 1, '#fbfaf6'); fillA(torso, -Math.PI, Math.PI, 0.925, 0.935, shade(c1, 0.7));
          line(AX(torso, -0.06), TY(torso, 0.995), AX(torso, -0.02), TY(torso, 0.935), shade(c1, 0.6), 1); line(AX(torso, 0.06), TY(torso, 0.995), AX(torso, 0.02), TY(torso, 0.935), shade(c1, 0.6), 1);
          fillA(larm, -Math.PI, Math.PI, 0, 0.17, '#fbfaf6'); fillA(larm, -Math.PI, Math.PI, 0.165, 0.18, shade(c1, 0.7));
          for (const a of [Math.PI / 2, -Math.PI / 2]) button(ch, AX(larm, a), TY(larm, 0.09), 1.2);
        }
        break;
      case 'frock': case 'dress': case 'robe':
        fabric(torso, -Math.PI, Math.PI, lookC === 'frock' ? 0.18 : 0.38, 1, ch); sleeves();
        if (lookC === 'frock') { fillA(torso, -0.32, 0.32, 0.45, 0.98, shirt); fillA(torso, -0.32, -0.2, 0.45, 1, shade(c1, 0.6)); fillA(torso, 0.2, 0.32, 0.45, 1, shade(c1, 0.6)); for (let i = 0; i < 4; i++) { dot(AX(torso, -0.4), TY(torso, 0.85 - i * 0.12), 1.3, metalFor(ch)); dot(AX(torso, 0.4), TY(torso, 0.85 - i * 0.12), 1.3, metalFor(ch)); } }
        else if (lookC === 'robe') { fillA(torso, -0.22, -0.1, 0.38, 1, c2); fillA(torso, 0.1, 0.22, 0.38, 1, c2); }
        else { placket(shade(c1, 0.7)); fillA(torso, -Math.PI, Math.PI, 0.96, 1, shade(c2, 1)); }
        break;
      case 'vest': fabric(torso, -Math.PI, Math.PI, 0.4, 0.92, ch); fillA(torso, -0.3, 0.3, 0.72, 0.92, shirt); fillA(larm, -Math.PI, Math.PI, 0.6, 0.66, shade(shirt, 0.8));
        for (let i = 0; i < 4; i++) dot(AX(torso, 0), TY(torso, 0.68 - i * 0.07), 1.2, metalFor(ch));
        X.strokeStyle = tierMetal(Math.max(1, ch[4])); X.lineWidth = 0.9 * S; X.beginPath(); X.moveTo(AX(torso, 0.05), TY(torso, 0.55)); X.quadraticCurveTo(AX(torso, 0.25), TY(torso, 0.48), AX(torso, 0.4), TY(torso, 0.55)); X.stroke(); break;
      case 'jacket': case 'fringejacket': case 'huntshirt': case 'vaquero': {
        const lo = lookC === 'vaquero' ? 0.5 : 0.32; fabric(torso, -Math.PI, Math.PI, lo, 1, ch); sleeves();
        if (lookC !== 'huntshirt') { fillA(torso, -0.12, 0.12, lo, 0.9, shirt); line(AX(torso, -0.12), TY(torso, 0.9), AX(torso, -0.12), TY(torso, lo), shade(c1, 0.6), 1); line(AX(torso, 0.12), TY(torso, 0.9), AX(torso, 0.12), TY(torso, lo), shade(c1, 0.6), 1); }
        else { X.strokeStyle = shade(c1, 0.5); X.lineWidth = 0.8 * S; for (let i = 0; i < 4; i++) { const y = TY(torso, 0.95 - i * 0.05); X.beginPath(); X.moveTo(AX(torso, -0.08), y); X.lineTo(AX(torso, 0.08), y + 3 * S); X.stroke(); } }
        if (lookC === 'fringejacket' || lookC === 'huntshirt') { for (const g of [uarm, larm]) for (let i = 0; i < 12; i++) line(AX(g, Math.PI / 2) + (i % 3) * S, g.y + g.h * i / 12, AX(g, Math.PI / 2 + 0.25), g.y + g.h * (i + 0.7) / 12, shade(c1, 1.18), 1.5);
          fillA(torso, -Math.PI, Math.PI, 0.82, 0.86, c2); for (let i = 0; i < 30; i++) { const a = -Math.PI + TAU * i / 30; line(AX(torso, a), TY(torso, 0.82), AX(torso, a + 0.03), TY(torso, 0.74), shade(c1, 1.15), 1.2); } }
        if (lookC === 'vaquero') { X.strokeStyle = tierMetal(Math.max(1, ch[4])); X.lineWidth = 1 * S; for (const s of [-1, 1]) { X.beginPath(); X.arc(AX(torso, s * 0.5), TY(torso, 0.7), 5 * S, 0, TAU); X.stroke(); } fillA(torso, -Math.PI, Math.PI, 0.5, 0.53, c2); }
        collar(shade(c1, 0.75)); break; }
      case 'jerkin': case 'brig': case 'bandolier':
        fabric(torso, -Math.PI, Math.PI, 0.36, 0.97, ch); sleeves();
        if (lookC !== 'bandolier') for (let j = 0; j < 6; j++) for (let i = 0; i < 18; i++) { const a = -Math.PI + TAU * (i + 0.5 * (j % 2)) / 18; dot(AX(torso, a), TY(torso, 0.45 + j * 0.09), 1.3, metalFor(ch)); }
        if (lookC === 'brig') for (let j = 0; j < 5; j++) fillA(torso, -Math.PI, Math.PI, 0.44 + j * 0.1, 0.45 + j * 0.1, shade(c1, 0.55));
        if (lookC === 'bandolier') for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const t = 0.42 + i * 0.045, a = s * (0.65 - i * 0.1); dot(AX(torso, a), TY(torso, t), 1.5, '#b8923e'); dot(AX(torso, a + Math.PI * s * -1 + (s > 0 ? 0 : 0)), TY(torso, t), 1.5, '#b8923e'); }
        for (const g of [uarm]) for (let i = 0; i < 6; i++) dot(AX(g, Math.PI / 2), g.y + g.h * (0.15 + i * 0.14), 1.2, metalFor(ch));
        break;
      case 'plate': case 'boiler': case 'scale':
        fabric(torso, -Math.PI, Math.PI, 0.36, 1, ['', '#5a4a3a', '#3a2a20', 'leather', 0]); sleeves();
        fillA(torso, -Math.PI, Math.PI, 0.42, 0.95, c1); fillA(torso, -Math.PI, Math.PI, 0.42, 0.95, pat(lookC === 'scale' ? 'scale' : lookC === 'boiler' ? 'rivet' : 'plate', c1, c2));
        for (let i = 0; i < 16; i++) { const a = -Math.PI + TAU * i / 16; dot(AX(torso, a), TY(torso, 0.92), 1.3, metalFor(ch)); dot(AX(torso, a), TY(torso, 0.45), 1.3, metalFor(ch)); }
        fillA(uarm, -Math.PI, Math.PI, 0.5, 1, c1); fillA(uarm, -Math.PI, Math.PI, 0.5, 1, pat('plate', c1, c2));
        break;
      case 'uniform': {   // 0.62 a soldier's coat: closed to the collar, one row of buttons, a standing collar and cuffs in the trim colour
        fabric(torso, -Math.PI, Math.PI, 0.3, 1, ch); sleeves();
        line(AX(torso, 0), TY(torso, 0.97), AX(torso, 0), TY(torso, 0.32), shade(c1, 0.6), 1.2);
        for (let i = 0; i < 6; i++) button(ch, AX(torso, 0) + 2 * S, TY(torso, 0.92 - i * 0.1), 1.4);
        fillA(torso, -Math.PI, Math.PI, 0.95, 1, c2); fillA(larm, -Math.PI, Math.PI, 0.04, 0.12, c2);
        for (const s2 of [-1, 1]) fillA(torso, s2 > 0 ? 1.3 : -1.7, s2 > 0 ? 1.7 : -1.3, 0.93, 1, c2);   // shoulder straps
        break; }
      case 'pelt': {   // 0.62 a Drifter's clothes of pelts: patched skins, laced at the front, the hems left ragged
        fabric(torso, -Math.PI, Math.PI, 0.28, 1, ch); sleeves();
        for (let i = 0; i < 9; i++) { const a = -Math.PI + TAU * r(), t = 0.35 + r() * 0.55; fillA(torso, a, a + 0.5 + r() * 0.6, t, Math.min(1, t + 0.12 + r() * 0.12), pat('fur', c2, shade(c2, 1.25))); }
        for (const g of [uarm, larm]) for (let i = 0; i < 3; i++) { const a = -Math.PI + TAU * r(); fillA(g, a, a + 0.9, 0.15 + i * 0.28, 0.32 + i * 0.28, pat('fur', c2, shade(c2, 1.25))); }
        for (let i = 0; i < 6; i++) line(AX(torso, -0.09), TY(torso, 0.9 - i * 0.09), AX(torso, 0.09), TY(torso, 0.86 - i * 0.09), '#d8c8a0', 1);   // rawhide lacing
        for (let i = 0; i < 24; i++) { const a = -Math.PI + TAU * i / 24; line(AX(torso, a), TY(torso, 0.3), AX(torso, a + 0.06), TY(torso, 0.24 + r() * 0.04), shade(c1, 0.8), 2.2); }   // ragged hem
        fillA(torso, -Math.PI, Math.PI, 0.9, 1, pat('fur', shade(c1, 1.2), c2));   // a fur collar
        break; }
      default: fabric(torso, -Math.PI, Math.PI, 0.38, 1, ch); sleeves();
    }
    if (ch[5] === 'beads') {   // 0.62 trade-bead bands across the chest and down the sleeves
      const BC = ['#b8302a', '#ece6d4', '#2a5a9a', '#e8b030', '#1e1e1e'];
      for (let i = 0; i < 40; i++) { const a = -Math.PI + TAU * i / 40; dot(AX(torso, a), TY(torso, 0.84), 1.3, BC[i % 5]); dot(AX(torso, a), TY(torso, 0.8), 1.3, BC[(i + 2) % 5]); }
      for (const g of [uarm, larm]) for (let i = 0; i < 9; i++) dot(AX(g, Math.PI / 2), g.y + g.h * (0.1 + i * 0.1), 1.3, BC[i % 5]);
    }
    if (ch[4] >= 2 && !['plate', 'boiler', 'scale'].includes(lookC)) {   // piping and embroidery on better pieces
      fillA(torso, -Math.PI, Math.PI, 0.95, 0.97, tierMetal(ch[4])); fillA(larm, -Math.PI, Math.PI, 0.1, 0.12, tierMetal(ch[4]));
    }
  }
  // wrists
  const wr = GV.wrist;
  if (wr) {
    const look = wr[0];
    if (look === 'garters') fillA(uarm, -Math.PI, Math.PI, 0.32, 0.38, wr[1]);
    else if (look === 'cuffs') { fillA(larm, -Math.PI, Math.PI, 0.0, 0.16, wr[1]); dot(AX(larm, Math.PI / 2), TY(larm, 0.08), 1.2, metalFor(wr)); }
    else { fabric(larm, -Math.PI, Math.PI, 0.08, 0.55, wr); if (look === 'quill') for (let i = 0; i < 4; i++) fillA(larm, -Math.PI, Math.PI, 0.15 + i * 0.09, 0.19 + i * 0.09, ['#c83030', '#e8e0c8', '#2a5a9a', '#e8b030'][i]);
      if (look === 'sbracers' || look === 'vambrace') for (let i = 0; i < 10; i++) { const a = -Math.PI + TAU * i / 10; dot(AX(larm, a), TY(larm, 0.5), 1.1, metalFor(wr)); dot(AX(larm, a), TY(larm, 0.12), 1.1, metalFor(wr)); }
      fillA(larm, -Math.PI, Math.PI, 0.5, 0.55, shade(wr[1], 0.65)); }
  }
  // hands
  const hd = GV.hands;
  if (hd) {
    fillR(hand, hd[1]); clip(hand, () => { X.fillStyle = pat(hd[3], hd[1], hd[2]); X.fillRect(hand.x, hand.y, hand.w, hand.h); });
    if (hd[0] === 'mitts') fillA(hand, -Math.PI, Math.PI, 0, 0.42, skinHex);
    if (hd[0] === 'gauntlet' || hd[0] === 'igauntlet') fabric(larm, -Math.PI, Math.PI, 0, 0.5, hd);
    else fillA(larm, -Math.PI, Math.PI, 0, 0.1, hd[1]);
    if (hd[0] === 'sgloves' || hd[0] === 'igloves' || hd[0] === 'igauntlet') for (let i = 0; i < 4; i++) dot(AX(hand, Math.PI / 2 + (i - 1.5) * 0.35), TY(hand, 0.45), 1.3, metalFor(hd));
    line(AX(hand, Math.PI / 2 - 0.6), TY(hand, 0.42), AX(hand, Math.PI / 2 + 0.6), TY(hand, 0.42), shade(hd[1], 0.6), 1);
  } else { const g = hand; X.globalAlpha = 0.25; line(AX(g, Math.PI / 2 - 0.5), TY(g, 0.42), AX(g, Math.PI / 2 + 0.5), TY(g, 0.42), shade(skinHex, 0.6), 1); X.globalAlpha = 1; }
  // the belt
  const wa = GV.waist || (spec.belt ? ['gunbelt', spec.belt, '#1e140c', 'leather', 0] : ['belt', '#3a2618', '#1e140c', 'leather', 0]);
  { const thick = wa[0] === 'sash' ? 0.075 : wa[0] === 'cord' ? 0.015 : wa[0] === 'gunbelt' || wa[0] === 'cartridge' || wa[0] === 'girdle' ? 0.05 : 0.035, t0 = 0.4;
    fabric(torso, -Math.PI, Math.PI, t0 - thick, t0 + thick, wa);
    if (wa[0] === 'cartridge' || wa[0] === 'gunbelt') for (let i = 0; i < 26; i++) { const a = -Math.PI + TAU * i / 26; if (Math.abs(a) < 0.3) continue; fillA(torso, a, a + 0.08, t0 - thick * 0.6, t0 + thick * 0.6, '#b8923e'); }
    if (wa[0] === 'concho') for (let i = 0; i < 10; i++) dot(AX(torso, -Math.PI + TAU * (i + 0.5) / 10), TY(torso, t0), 2.2, tierMetal(Math.max(2, wa[4])));
    if (wa[0] === 'sash') fillA(torso, 0.3, 0.45, t0 - 0.16, t0 + thick, shade(wa[1], 0.85));
    if (wa[0] !== 'cord' && wa[0] !== 'sash') { const bx = AX(torso, 0), by = TY(torso, t0); X.fillStyle = metalFor(wa[4] ? wa : [0, 0, 0, 0, 1]); X.fillRect(bx - 3.5 * S, by - 2.6 * S, 7 * S, 5.2 * S); X.fillStyle = shade(wa[1], 0.6); X.fillRect(bx - 1.8 * S, by - 1.2 * S, 3.6 * S, 2.4 * S); }
  }

  // ---- the duster (back slot): its own panels ----
  const bk = GV.back;
  if (bk) {
    const coat = R('coat'), s1 = R('sleeve1'), s2 = R('sleeve2'), sk2 = R('skirt'), tone = bk[0] === 'buffalo' ? 'fur' : bk[3];
    for (const g of [coat, s1, s2, sk2]) { fillR(g, bk[1]); clip(g, () => { X.fillStyle = pat(tone, bk[1], bk[2]); X.fillRect(g.x, g.y, g.w, g.h); }); }
    modelLight(coat, 0.95, 1.0, 0.85, 0.75); modelLight(sk2, 1.0, 0.95, 0.78, 0.7);
    for (const g of [s1, s2]) modelLight(g, 0.95, 1.0, 0.86, 0.75);
    // seams, the vent at the back, the lapels and the hem
    line(AX(sk2, Math.PI) - 0.5, sk2.y + sk2.h * 0.35, AX(sk2, Math.PI) - 0.5, sk2.y + sk2.h, shade(bk[1], 0.5), 1.4);
    line(AX(coat, Math.PI), coat.y, AX(coat, Math.PI), coat.y + coat.h, shade(bk[1], 0.7), 1);
    fillA(coat, -0.62, -0.36, 0.55, 1.1, shade(bk[1], 0.78)); fillA(coat, 0.36, 0.62, 0.55, 1.1, shade(bk[1], 0.78));
    fillA(sk2, -Math.PI, Math.PI, 0.0, 0.04, shade(bk[1], 0.62)); fillA(s2, -Math.PI, Math.PI, 0.0, 0.1, shade(bk[1], 0.7));
    if (bk[0] === 'greatcoat') { fillA(coat, -Math.PI, Math.PI, 0.55, 1.1, shade(bk[1], 1.06)); fillA(coat, -Math.PI, Math.PI, 0.55, 0.58, shade(bk[1], 0.6));
      for (let i = 0; i < 5; i++) { dot(AX(coat, -0.5), TY(coat, 0.85 - i * 0.16), 1.6, metalFor(bk)); dot(AX(coat, 0.5), TY(coat, 0.85 - i * 0.16), 1.6, metalFor(bk)); } }
    if (bk[0] === 'slicker') fillA(coat, -Math.PI, Math.PI, 0.95, 1.1, bk[2]);
    if (bk[4] >= 2) { fillA(sk2, -Math.PI, Math.PI, 0.04, 0.06, tierMetal(bk[4])); fillA(coat, -0.62, -0.58, 0.5, 1.1, tierMetal(bk[4])); fillA(coat, 0.58, 0.62, 0.5, 1.1, tierMetal(bk[4])); }
  }
  // robes and dresses fill their skirt
  if (ch && (lookC === 'robe' || lookC === 'dress') || lookL === 'skirt') {
    const rv = (ch && (lookC === 'robe' || lookC === 'dress')) ? ch : pants, g = R('robe');
    fillR(g, rv[1]); clip(g, () => { X.fillStyle = pat(rv[3], rv[1], rv[2]); X.fillRect(g.x, g.y, g.w, g.h); });
    modelLight(g, 0.95, 1.0, 0.8, 0.72); fillA(g, -Math.PI, Math.PI, 0.0, 0.05, shade(rv[1], 0.62));
    if (lookC === 'robe') { fillA(g, -0.22, -0.1, 0, 1, rv[2]); fillA(g, 0.1, 0.22, 0, 1, rv[2]); }
  }

  // ---- swatches for the models: hat, shoulders, weapon, off hand, neck, holster and spurs ----
  const sw = (key, v, kinds) => {
    const g = R(key), h2 = g.w / 2;
    kinds.forEach((k, q) => {
      if (!k) return; const x = g.x + (q % 2) * h2, y = g.y + (q >> 1) * h2;
      X.fillStyle = k[0]; X.fillRect(x, y, h2, h2);
      if (k[1]) { X.fillStyle = X.createPattern(tile(k[1], k[0], k[2] || k[0]), 'repeat'); X.fillRect(x, y, h2, h2); }
    });
  };
  const metalTile = (q) => [tierMetal(q), 'metal'];
  const glowCol = spec.glow || '#ffd080';
  if (GV.head) { const v = GV.head; sw('sw_hat', v, [[v[1], v[0] === 'straw' ? 'straw' : v[3]], [v[2], v[0] === 'ironhelm' ? 'plate' : 'leather'], metalTile(v[4]), [glowCol, null]]); }
  if (GV.shoulders) { const v = GV.shoulders; sw('sw_sho', v, [[v[1], v[3], v[2]], [v[2], 'leather'], metalTile(v[4]), [v[2], 'fur']]); }
  if (GV.weapon) { const v = GV.weapon, glass = { lantern: '#ffd890', censer: '#ffa040', galvrod: '#a0f0ff', leydenstaff: '#a0f0ff', teslagauntlet: '#a0f0ff', hexdoll: '#c090ff', ravenstaff: '#c090ff' }[v[0]] || '#e8e0d0';
    const steel = v[0] === 'hexdoll' ? ['#8a6a4a', 'hide'] : v[0] === 'ravenstaff' ? ['#24201e', 'wood'] : [v[2], 'metal'];
    sw('sw_wpn', v, [steel, [v[1], 'wood'], metalTile(Math.max(v[4], v[0] === 'lantern' || v[0] === 'censer' || v[0] === 'galvrod' ? 1 : 0)), [glass, null]]); }
  if (GV.offhand) { const v = GV.offhand, paper = v[0] === 'bible' || v[0] === 'cards';
    sw('sw_off', v, [[v[1], v[3], v[2]], [v[2], 'wood'], metalTile(v[4]), [paper ? '#e8e0c8' : '#d8e8f0', null]]); }
  const nk = GV.tabard || GV.neck;   // 0.60 the bandana is the tabard slot; it covers any neckwear
  if (nk) { if (nk[0] === 'bandana') { const g = R('sw_neck'); fillR(g, nk[1]); X.fillStyle = pat(nk[3] || 'plain', nk[1], nk[2]); X.fillRect(g.x, g.y, g.w, g.h); }
    else sw('sw_neck', nk, [[nk[1], 'metal'], ['#3a2a1e', 'leather'], metalTile(Math.max(1, nk[4])), [nk[0] === 'medallion' ? '#3aa8a0' : '#d8ccb0', null]]); }
  else if (spec.kerchief) { const g = R('sw_neck'); fillR(g, spec.kerchief); X.fillStyle = pat('paisley', spec.kerchief, '#e8e0d0'); X.fillRect(g.x, g.y, g.w, g.h); }
  // misc: holster leather, spur iron, and the glow in an undead's eyes
  sw('sw_misc', null, [spec.undead ? ['#c0ffd0', null] : [wa[1] || '#4a3020', 'leather'], ['#2a1e14', 'leather'], metalTile(ft[4] || 0), ['#ffe0a0', null]]);
  if (spec.undead) {   // grave-pale skin, the clothes rotted
    for (const k of ['head', 'torso', 'uarm', 'larm', 'hand', 'uleg', 'lleg', 'foot', 'coat', 'skirt']) { const g = R(k); clip(g, () => { X.globalAlpha = 0.25; for (let i = 0; i < 40; i++) { X.fillStyle = r() < 0.5 ? '#1a1a12' : '#5a6a4a'; X.beginPath(); X.ellipse(g.x + r() * g.w, g.y + r() * g.h, 2 + r() * 6 * S, 1 + r() * 3 * S, r() * 3, 0, TAU); X.fill(); } X.globalAlpha = 1; }); }
  }
  // 0.62 punch the glow mask: human.js makes these pixels shine (galvanic buttons)
  if (GLOW.length) { X.save(); X.globalCompositeOperation = 'destination-out'; X.globalAlpha = 0.6; X.fillStyle = '#000';
    for (const [gx, gy, gr] of GLOW) { X.beginPath(); X.arc(gx, gy, Math.max(0.8, gr * S), 0, TAU); X.fill(); } X.restore(); }
};
})();
