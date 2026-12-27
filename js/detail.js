// SUNDOWN REACH - 0.60: painted materials for everything that has none. WoW's world is hand-painted at a low
// resolution: planks show their grain, stone its joints, plaster its speckle, hide and leaves their strokes. Most of
// Sundown Reach's buildings, props, rocks, trees and beasts are coloured per vertex with no texture, so this file gives
// them one shared 256 px detail texture, painted here in code, with four materials in its four channels:
//   R wood grain (long streaks and knots), G stone (blocks, joints and chips), B plaster and adobe (speckle and
//   trowel marks), A fibre (fur, leaf and cloth strokes).
// The shader picks the channel from the surface's own colour (browns read as wood, greys as stone, pale warm tones
// as plaster, greens and everything else as fibre) and maps it in three directions in the model's own space, so it
// moves with an animal and never stretches on a wall. One texture, three lookups per pixel; the low preset leaves
// it off, and the detail fades with distance so far surfaces stay calm.
'use strict';
(() => {
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G) return;
const T = THREE;

// ---------------- the detail texture ----------------
const N = 256;
function noise2(seed) {   // value noise with smooth steps, tiling at N
  const g = new Float32Array(64 * 64); let s = seed >>> 0;
  for (let i = 0; i < g.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; g[i] = s / 4294967296; }
  return (x, y, f) => {   // f cells across the tile (at most 64)
    const gx = (x / N) * f, gy = (y / N) * f, x0 = Math.floor(gx), y0 = Math.floor(gy), tx = gx - x0, ty = gy - y0;
    const at = (i, j) => g[((j % f + f) % f) * 64 + ((i % f + f) % f)];
    const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
    const a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
  };
}
function fbm(n, x, y, f0, oct) { let v = 0, a = 0.5, f = f0, t = 0; for (let o = 0; o < oct; o++) { v += n(x, y, f) * a; t += a; a *= 0.5; f *= 2; } return v / t; }
function paint() {
  const data = new Uint8Array(N * N * 4), nA = noise2(11), nB = noise2(23), nC = noise2(37), nD = noise2(53);
  // stone: irregular fieldstones (cells around scattered seeds, wrapping), so it reads on a wall and on a boulder
  const SEEDS = []; { let s = 977; for (let k = 0; k < 34; k++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; const a = s / 4294967296; s = (Math.imul(s, 1664525) + 1013904223) >>> 0; SEEDS.push([a * N, s / 4294967296 * N, (k * 37 % 11) / 11]); } }
  const cell = (x, y) => { let d1 = 1e9, d2 = 1e9, sh = 0; for (const [sx, sy, v] of SEEDS) for (let ox = -N; ox <= N; ox += N) for (let oy = -N; oy <= N; oy += N) { const dx = x - sx - ox, dy = (y - sy - oy) * 1.25, d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; sh = v; } else if (d < d2) d2 = d; } return [Math.sqrt(d2) - Math.sqrt(d1), sh]; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = (y * N + x) * 4;
    // wood: grain runs along y (boards stand upright; on the ground the planks lie along z)
    const warp = fbm(nA, x, y, 4, 3) * 18;
    const grain = Math.sin((x + warp) * 0.55) * 0.5 + 0.5, streak = fbm(nB, x * 4 % N, y, 4, 3);
    const board = (Math.floor((x + 3) / 32) * 37) % 11 / 11, seam = (x % 32) < 1.6 ? 0.35 : 1;
    let wood = 0.45 + grain * 0.18 + (streak - 0.5) * 0.35 + (board - 0.5) * 0.18;
    const kx = 90, ky = 150, kd = Math.hypot(x - kx, (y - ky) * 0.6); if (kd < 9) wood -= (1 - kd / 9) * 0.3;   // a knot
    wood *= seam;
    // stone: blocks, dark joints, chipped corners, mottling
    const [edge, shade] = cell(x, y), joint = edge < 2.4 ? 0.3 + edge * 0.18 : 1, bevel = edge < 6 ? 0.92 + edge * 0.013 : 1;
    const mott = fbm(nC, x, y, 8, 4), chip = fbm(nD, x, y, 16, 2) > 0.72 ? 0.8 : 1;
    const stone = (0.5 + (mott - 0.5) * 0.55 + (shade - 0.5) * 0.2) * joint * bevel * chip;
    // plaster and adobe: soft blotches, fine speckle and trowel arcs
    const blot = fbm(nA, x, y, 4, 4), speck = (fbm(nD, x, y, 64, 1) > 0.8 ? -0.07 : 0) + (fbm(nB, x, y, 64, 1) > 0.83 ? 0.05 : 0);
    const trowel = Math.sin((x * 0.7 + Math.sin(y * 0.05) * 30) * 0.12) * 0.05;
    const plaster = 0.52 + (blot - 0.5) * 0.4 + speck + trowel;
    // fibre: short strokes running mostly one way (fur, leaves, cloth weave)
    const st1 = fbm(nC, x * 8 % N, y, 8, 2), st2 = fbm(nB, (x * 5 + y) % N, y, 8, 2), clump = fbm(nD, x, y, 4, 3);
    const fibre = 0.5 + (st1 - 0.5) * 0.6 + (st2 - 0.5) * 0.35 + (clump - 0.5) * 0.3;
    data[i] = Math.max(0, Math.min(255, wood * 255)); data[i + 1] = Math.max(0, Math.min(255, stone * 255));
    data[i + 2] = Math.max(0, Math.min(255, plaster * 255)); data[i + 3] = Math.max(0, Math.min(255, fibre * 255));
  }
  const tex = new T.DataTexture(data, N, N, T.RGBAFormat);
  tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.magFilter = T.LinearFilter; tex.minFilter = T.LinearMipmapLinearFilter; tex.generateMipmaps = true;
  tex.anisotropy = 4; tex.needsUpdate = true;
  return tex;
}
let detTex = null;
const U0 = { uDet: { value: null }, uDetAmt: { value: 1 } };
G.detailTexture = () => (detTex || (detTex = paint()));
G.DETAIL = U0;

// ---------------- the shader patch ----------------
const VS = `
  #ifndef DET_VARY
  #define DET_VARY
  #endif
  vDetP = transformed;
  vDetN = objectNormal;`;
const FS = `
  {
    vec3 dn = abs(normalize(vDetN)); dn = pow(dn, vec3(4.0)); dn /= (dn.x + dn.y + dn.z + 1e-5);
    vec3 dp = vDetP * DET_SCALE;
    vec4 tx = texture2D(uDet, dp.zy) * dn.x + texture2D(uDet, dp.xz) * dn.y + texture2D(uDet, dp.xy) * dn.z;
    vec3 c = diffuseColor.rgb; float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), sat = (mx - mn) / (mx + 1e-4), lum = dot(c, vec3(0.3, 0.55, 0.15));
    float brown = step(c.b, c.g) * step(c.g, c.r) * smoothstep(0.12, 0.3, sat) * (1.0 - smoothstep(0.5, 0.75, lum));
    float grey = 1.0 - smoothstep(0.08, 0.2, sat);
    float pale = smoothstep(0.42, 0.6, lum) * (1.0 - smoothstep(0.35, 0.55, sat)) * step(c.b, c.r);
    vec4 w = vec4(brown, grey * (1.0 - pale * 0.5), pale * (1.0 - brown), 0.0);
    w.a = max(0.0, 1.0 - w.r - w.g - w.b);
    w /= (w.r + w.g + w.b + w.a + 1e-4);
    float d = dot(tx, w);
    #ifdef DET_TREE
    // 0.73 trees: leaf masses get painted dabs (the cell pattern, small), bark gets long deep furrows (the grain, stretched up)
    vec2 lp = vec2(dp.x + dp.z * 0.8, dp.y - dp.z * 0.45);
    d = mix(d, texture2D(uDet, lp * 1.6).g, w.a * 0.7);
    d = mix(d, texture2D(uDet, vec2((dp.x + dp.z) * 1.4, dp.y * 0.35)).r, w.r * 0.6);
    #endif
    float fade = 1.0 - smoothstep(25.0, 70.0, vDetDepth);
    diffuseColor.rgb *= mix(1.0, 0.62 + d * 0.76, uDetAmt * fade * DET_STRENGTH);
  }`;
const SKIP = /ground|stone|human|det060/;   // the terrain, the textured interiors and the people are painted already
function patch(mat, opts) {
  if (mat && mat.customProgramCacheKey && SKIP.test(String(mat.customProgramCacheKey()))) return false;
  if (!mat || mat.userData.det || mat.map || mat.isShaderMaterial || mat.isRawShaderMaterial || mat.transparent || !(mat.isMeshLambertMaterial || mat.isMeshStandardMaterial || mat.isMeshPhongMaterial)) return false;
  if (mat.emissive && mat.emissive.getHex() && (mat.emissiveIntensity || 0) > 0.3 && !(opts && opts.glowOk)) return false;
  mat.userData.det = 1;
  const scale = (opts && opts.scale) || 0.55, strength = (opts && opts.strength) || 1, tree = !!(opts && opts.tree);
  const prevC = mat.onBeforeCompile, prevK = mat.customProgramCacheKey;
  mat.onBeforeCompile = function (sh, r) {
    if (prevC) prevC.call(this, sh, r);
    sh.uniforms.uDet = { value: G.detailTexture() }; sh.uniforms.uDetAmt = U0.uDetAmt;
    sh.vertexShader = 'varying vec3 vDetP;\nvarying vec3 vDetN;\nvarying float vDetDepth;\n' + sh.vertexShader
      .replace('#include <skinning_vertex>', '#include <skinning_vertex>' + VS)
      .replace('#include <project_vertex>', '#include <project_vertex>\n  vDetDepth = -mvPosition.z;');
    sh.fragmentShader = 'uniform sampler2D uDet;\nuniform float uDetAmt;\nvarying vec3 vDetP;\nvarying vec3 vDetN;\nvarying float vDetDepth;\n#define DET_SCALE ' + scale.toFixed(3) + '\n#define DET_STRENGTH ' + strength.toFixed(3) + (tree ? '\n#define DET_TREE' : '') + '\n' + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>' + FS);
  };
  mat.customProgramCacheKey = function () { return (prevK ? prevK.call(this) : '') + '|det060' + scale + strength + (tree ? 't' : ''); };
  mat.needsUpdate = true;
  return true;
}
G.detailPatch = patch;
// what a surface is: beasts get a finer fur scale; trees take finer bark; everything else is building-sized
function optsFor(o) {
  if (o.isSkinnedMesh || o.userData.beast || (o.parent && o.parent.userData && o.parent.userData.beast)) return { scale: 3.2, strength: 0.8 };
  if (o.userData.tree) return { scale: 1.1, strength: 0.85, tree: true };
  return null;
}
let lastScan = -1e9, scanned = 0;
G.detailScan = function (root, force) {
  const p = G.preset; if (p && p.detail === false) { U0.uDetAmt.value = 0; return 0; }
  U0.uDetAmt.value = 1;
  const now = performance.now(); if (!force && now - lastScan < 2500) return 0; lastScan = now;
  let n = 0;
  (root || G.scene).traverse((o) => {
    if (!o.isMesh || o.userData.noDetail) return;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of ms) if (m && !m.userData.det && patch(m, optsFor(o))) n++;
  });
  scanned += n; G.detailCount = scanned;
  return n;
};
})();
