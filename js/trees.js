// SUNDOWN REACH - 0.50: the trees of each region, modelled in Blender (assets/tree-src/make_trees.py, packed in
// js/tree-models.js). Every region's painter still decides where trees stand and how they lean, scale and colour; this
// file swaps the old placeholder shapes for the species that grow there (sugar maples in the Hudson Valley, bur oaks on
// the prairie, live oaks hung with moss in Louisiana, longleaf pine in Georgia, red and white pine on the border lakes),
// and draws each species at two levels of detail: the full Blender model near the camera, a low model farther out, and
// nothing past the fog. Bark keeps its own colour; foliage takes each tree's tint and sways in the wind.
'use strict';
(() => {
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !window.TREE_MODELS) return;
const T = THREE;

// ---------------- the models ----------------
const dec = (s, Ctor) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Ctor(u.buffer); };
const geoCache = {};
function geoOf(sp, lod) {
  const k = sp + lod; if (geoCache[k]) return geoCache[k];
  const m = TREE_MODELS[sp] && TREE_MODELS[sp][lod]; if (!m) return null;
  const p = dec(m.p, Int16Array), c = dec(m.c, Uint8Array), l = dec(m.l, Uint8Array), idx = dec(m.i, Uint16Array);
  const pos = new Float32Array(p.length); for (let i = 0; i < p.length; i++) pos[i] = p[i] / 100;
  const col = new Float32Array(c.length); for (let i = 0; i < c.length; i++) { const v = c[i] / 255; col[i] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  const leaf = new Float32Array(l.length); for (let i = 0; i < l.length; i++) leaf[i] = l[i] / 255;
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('leaf', new T.BufferAttribute(leaf, 1));
  g.setIndex(new T.BufferAttribute(idx, 1)); g.computeVertexNormals(); g.computeBoundingSphere();
  return (geoCache[k] = g);
}
G.treeGeo = geoOf;
G.TREE_SPECIES = Object.keys(TREE_MODELS);
const hasMoss = (sp) => sp === 'liveoak' || sp === 'baldcypress';

// one material for every tree: vertex colours, flat facets, the tint on foliage only, wind on foliage only
// 0.72 two of them: broadleaf trees turn and drop their leaves with the seasons, evergreens only take snow (js/seasons-gfx.js)
// 0.72 a third for birch and tamarack, whose leaves are modelled gold: green in spring and summer, their own gold in autumn
const treeMats = {};
function material(sp) {
  const ever = !!(G.SEASON_EVERGREEN && G.SEASON_EVERGREEN.has(sp)), gold = !ever && (sp === 'birch' || sp === 'tamarack');
  const key = ever ? 'e' : gold ? 'g' : 'd';
  if (treeMats[key]) return treeMats[key];
  const m = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = G.windT || { value: 0 };
    sh.vertexShader = 'uniform float uTime;\nattribute float leaf;\nvarying vec3 vSoftN;\nvarying float vLeafy;\n' + sh.vertexShader
      .replace('#include <defaultnormal_vertex>', `#include <defaultnormal_vertex>
      vSoftN = transformedNormal; vLeafy = leaf;`)
      .replace('#include <color_vertex>', `#include <color_vertex>
      #ifdef USE_INSTANCING_COLOR
      vColor.rgb = color.rgb * mix(vec3(1.0), instanceColor.rgb, step(0.75, leaf));
      #endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
      vec4 wp = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
      float sway = (sin(uTime * 1.7 + wp.x * 0.13 + wp.z * 0.11) * 0.06 + sin(uTime * 4.1 + wp.x + position.y) * 0.015) * step(0.25, leaf);
      transformed.x += sway * max(position.y, 0.0); transformed.z += sway * 0.6 * max(position.y, 0.0);
      #endif`);
    // 0.73 bark keeps its flat facets; the leaf masses are lit mostly by their smoothed normals, so they read as soft
    // painted bunches rather than cut gems
    sh.fragmentShader = 'varying vec3 vSoftN;\nvarying float vLeafy;\n' + sh.fragmentShader.replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      if (vLeafy > 0.4 && dot(vSoftN, vSoftN) > 0.01) normal = normalize(mix(normal, normalize(vSoftN), 0.65));`);
    if (G.seasonPatch) G.seasonPatch(sh, ever ? 'evergreen' : gold ? 'goldleaf' : 'tree');
  };
  m.customProgramCacheKey = () => 'tree051' + (G.seasonPatch ? (ever ? '-e072' : gold ? '-g072' : '-d072') : '');
  return (treeMats[key] = m);
}
G.treeMaterial = material;

// ---------------- which species grow where ----------------
// keys are the kinds the region painters ask for; a list means a mix, picked tree by tree
const DEF = { oak: 'whiteoak', elm: 'elm', pine: 'whitepine', mossoak: 'liveoak', cypress: 'baldcypress', lpine: 'longleaf', magnolia: 'magnolia',
  wpine: 'whitepine', birch: 'birch', tamarack: 'tamarack', pitch: 'pitchpine', scrub: 'scruboak', cedar: 'whitecedar', palm: 'fanpalm',
  cactus: ['saguaro', 'saguaro', 'saguaro2', 'saguaro3'], desertscrub: ['barrel', 'pricklypear', 'pricklypear', 'cholla', 'ocotillo'] };   // 0.60 the Sonoran desert
const STYLE = {
  phoenix: { elm: 'cottonwood', oak: 'cottonwood' },
  hudson: { oak: ['sugarmaple', 'sugarmaple', 'whiteoak'], pine: 'hemlock', elm: 'elm' },
  nyc: { oak: ['sugarmaple', 'whiteoak'], pine: 'hemlock' },
  pines: {},
  bayou: { elm: 'willow' }, nola: { elm: 'willow' }, atchafalaya: { elm: 'willow' }, delta: { elm: 'willow' },
  prairie: { oak: 'burroak', elm: 'cottonwood', pine: 'redcedar' },
  chicago: { oak: 'burroak', elm: 'elm', pine: 'whitepine' },
  lakeshore: { elm: 'cottonwood', oak: ['whiteoak', 'sugarmaple'], pine: 'whitepine' },
  littleegypt: { oak: ['whiteoak', 'whiteoak', 'sugarmaple'], elm: 'sycamore', pine: 'redcedar' },
  minnesota: { oak: 'burroak', wpine: ['whitepine', 'whitepine', 'redpine'] },
  minneapolis: { oak: 'burroak', elm: 'elm' },
  redriver: { oak: 'burroak', elm: 'cottonwood' },
  boundary: { wpine: ['whitepine', 'redpine'], lpine: 'redpine' },
  georgia: { oak: 'whiteoak', pine: 'slashpine' },
  savannah: { oak: 'whiteoak' },
  okefenokee: { lpine: 'slashpine' },
  seaislands: { lpine: 'slashpine' },
  mammoth: { oak: ['whiteoak', 'sugarmaple'], elm: 'tuliptree', pine: 'redcedar' },
  gettysburg: { oak: ['whiteoak', 'whiteoak', 'sugarmaple'], elm: 'elm', pine: 'whitepine' },
  washington: { oak: ['whiteoak', 'tuliptree'], elm: 'elm' },
  wilderness: { oak: ['scruboak', 'scruboak', 'whiteoak'], pine: ['pitchpine', 'redcedar'], elm: 'tuliptree' },
  richmond: { oak: ['whiteoak', 'tuliptree', 'magnolia'], elm: 'elm' },
};
G.TREE_STYLE = STYLE;
G.treeSpecies = (map, kind) => { const s = (STYLE[map] && STYLE[map][kind]) || DEF[kind]; return s ? [].concat(s) : null; };
const mapOf = (group) => { if (group === G.zone) return 'zone'; for (const k in G.regionGroups || {}) if (G.regionGroups[k] === group) return k; return null; };

// the region painters' colour for a tree is either a multiplier on the model's own colour ('mul') or the leaf colour
// itself ('abs', the eastern helper); turn the second kind into a multiplier around an average summer green
const REF = [0.44, 0.62, 0.26];
// 0.60 heroic scale for trees (the desert plants are modelled at heroic size already): WoW draws trees well beyond life
// size and chunkier, so they still read as trees beside its oversized riders and buildings
const HEROIC = { w: 1.45, h: 1.3 }, DESERT = { cactus: 0.8, desertscrub: 1 };   // the old placements scaled a 4.4 m saguaro; the Blender one is 6.5 to 10 m
G.TREE_HEROIC = HEROIC;

// ---------------- levels of detail ----------------
const NEAR = 60, NEAR2 = NEAR * NEAR;
const sets = [];
G.treeSets = sets;
function update(S) {
  const cam = G.cam; if (!cam || !S.group.visible) return;
  const now = performance.now(), cx = cam.position.x, cz = cam.position.z;
  if (now - S.t < 200 && Math.abs(cx - S.cx) + Math.abs(cz - S.cz) < 6) return;
  S.t = now; S.cx = cx; S.cz = cz;
  const p = G.preset, veg = p ? p.veg : 1, far = p ? p.view : 340, far2 = far * far, shadow = !!(p && p.shadowVeg);
  for (const E of S.parts) {
    const n = Math.floor(E.n * veg), a0 = E.m0.instanceMatrix.array, a1 = E.m1.instanceMatrix.array, c0 = E.m0.instanceColor.array, c1 = E.m1.instanceColor.array;
    let k0 = 0, k1 = 0;
    for (let i = 0; i < n; i++) {
      const dx = E.pos[i * 2] - cx, dz = E.pos[i * 2 + 1] - cz, d2 = dx * dx + dz * dz;
      if (d2 < NEAR2) { a0.set(E.mats.subarray(i * 16, i * 16 + 16), k0 * 16); c0.set(E.cols.subarray(i * 3, i * 3 + 3), k0 * 3); k0++; }
      else if (d2 < far2) { a1.set(E.mats.subarray(i * 16, i * 16 + 16), k1 * 16); c1.set(E.cols.subarray(i * 3, i * 3 + 3), k1 * 3); k1++; }
    }
    E.m0.count = k0; E.m1.count = k1;
    E.m0.instanceMatrix.needsUpdate = E.m1.instanceMatrix.needsUpdate = E.m0.instanceColor.needsUpdate = E.m1.instanceColor.needsUpdate = true;
    E.m0.castShadow = shadow; E.m1.castShadow = shadow;
  }
}
G.updateTrees = () => { for (const S of sets) update(S); };

// called by the region instancer for any geometry a painter marked as a tree; returns null to keep the old shape
G.treeSwap = function (group, geo, pts, fn) {
  const kind = geo.userData.tree, map = mapOf(group);
  if (!map || !kind) return null;
  if (kind === 'moss') return G.treeSpecies(map, geo.userData.mossOf || 'mossoak') ? { skipped: true } : null;   // the Blender oaks and cypresses carry their own moss
  const spp = G.treeSpecies(map, kind); if (!spp || !spp.every(s => TREE_MODELS[s])) return null;
  const abs = geo.userData.treeTint === 'abs', o = new T.Object3D(), c = new T.Color();
  const by = {}; for (const s of spp) by[s] = { mats: [], cols: [], pos: [] };
  pts.forEach((pt, i) => {
    o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); c.setRGB(1, 1, 1);
    fn(o, pt, c, i);
    if (!DESERT[kind]) { o.scale.x *= HEROIC.w; o.scale.y *= HEROIC.h; o.scale.z *= HEROIC.w; } else o.scale.multiplyScalar(DESERT[kind]);   // 0.60 heroic scale: fuller, taller trees, as in WoW
    o.updateMatrix();
    let r = c.r, g = c.g, b = c.b; if (abs) { r = Math.min(2, r / REF[0]); g = Math.min(2, g / REF[1]); b = Math.min(2, b / REF[2]); }
    const h = ((Math.round(o.position.x * 7) * 73856093) ^ (Math.round(o.position.z * 7) * 19349663)) >>> 0, sp = spp[h % spp.length], B = by[sp];
    B.mats.push(...o.matrix.elements); B.cols.push(r, g, b); B.pos.push(o.position.x, o.position.z);
  });
  const S = { group, map, parts: [], t: -1e9, cx: 1e9, cz: 1e9 };
  let first = null;
  for (const sp of spp) {
    const B = by[sp], n = B.cols.length / 3; if (!n) continue;
    const mk = (lod) => { const im = new T.InstancedMesh(geoOf(sp, lod), material(sp), n); im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); im.frustumCulled = false; im.receiveShadow = true; im.userData.tree = sp; im.userData.lod = lod; group.add(im); return im; };
    const E = { sp, n, mats: new Float32Array(B.mats), cols: new Float32Array(B.cols), pos: new Float32Array(B.pos), m0: mk('l0'), m1: mk('l1') };
    // until the first frame sorts them, every tree shows its far model
    E.m1.instanceMatrix.array.set(E.mats); E.m1.instanceColor.array.set(E.cols); E.m1.count = n; E.m0.count = 0;
    S.parts.push(E); if (!first) first = E.m1;
  }
  sets.push(S);
  return first || { skipped: true };
};
})();
