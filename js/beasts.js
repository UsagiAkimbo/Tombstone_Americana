// SUNDOWN REACH - 0.51: the beasts, modelled, rigged and animated in Blender (assets/beast-src/build_beasts.py).
// Eighteen species share the gray wolf's skeleton, so one player drives them all: wolf, coyote, black bear, grizzly,
// cougar, tiger, bobcat, wild boar, javelina, white-tailed deer, moose, bison, rat, raccoon, badger, gopher, alligator
// and the hodag. Each species is its own file in js/beasts/, loaded the first time a region shows one, with three levels
// of detail and its own clips (the bear rears to roar, the cat pounces, the hog charges, the deer stamps, the rat sits
// up, the gator rolls). Every creature that used to borrow the wolf or the coyote now gets the animal it is, and the
// mob's own colour tints the coat (a mask keeps eyes, noses, claws, antlers, bellies and markings their own colour), so
// the same species reads differently from region to region: red wolves on Georgia's coast, white wolves up north,
// lobos in the desert.
'use strict';
(() => {
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G) return;
const T = THREE, D = WWD, W = WWW;

// ---------------- which creature is which animal ----------------
// [species, length nose to tail tip at the mob's own scale, in game units (people stand 2.2)]
const MOB = D.BEAST_MOB;   // 0.58: the mob-to-animal table lives in shared/bestiary.js so the world knows each creature's family too
// anything else on the old shapes keeps its old size: [species, scale per unit of the mob's scale]
const BY_MODEL = { wolf: ['wolf', 1], coyote: ['coyote', 1.08], gator: ['gator', 0.88] };
G.BEAST_SPECIES = ['wolf', 'coyote', 'bear', 'grizzly', 'cat', 'tiger', 'bobcat', 'boar', 'javelina', 'deer', 'moose', 'bison', 'rat', 'coon', 'badger', 'gopher', 'gator', 'hodag',
  'gila', 'snapper', 'spider', 'tick', 'crab', 'crawfish', 'scorpion', 'vulture', 'crow', 'pelican', 'devil', 'serpent', 'gar', 'catfish',   // 0.52: the rest of the bestiary
  'jackalope', 'splintercat', 'gumberoo', 'bloattoad', 'hollowstag', 'gaunt', 'gravebat', 'snallygaster', 'lechuza', 'hoopsnake', 'dustmaw',   // 0.55: the weird west's own
  'fox', 'elk', 'longhorn', 'pronghorn', 'bighorn', 'mustang', 'skunk', 'porcupine', 'armadillo', 'beaver', 'opossum', 'wolverine', 'hornedtoad', 'hellbender',
  'teakettler', 'squonk', 'eagle', 'heron', 'rattlesnake', 'cottonmouth', 'beetle'];   // 0.57: every family of the bestiary
G.BEAST_MOB = MOB;
function speciesOf(ty) {
  const d = D.MOBS[ty]; if (!d) return null;
  if (d.beast) return [d.beast, d.beastLen || null];          // a mob can name its animal outright (0.51 regional animals)
  if (MOB[ty]) return MOB[ty];
  const b = BY_MODEL[d.model]; return b ? [b[0], null, b[1]] : null;
}
G.beastOf = (ty) => { const s = speciesOf(ty); return s ? s[0] : null; };

// ---------------- loading a species ----------------
const A = {}, waiting = {};
G.beastGen = 0;
const raw = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
function decode(B) {
  const ibmF = new Float32Array(raw(B.ibm)), ibm = B.joints.map((_, i) => new T.Matrix4().fromArray(ibmF, i * 16));
  const lods = B.lods.map(L => {
    const q = new Uint16Array(raw(L.pos)), p = new Float32Array(q.length);
    for (let i = 0; i < q.length; i++) { const c = i % 3; p[i] = L.mn[c] + q[i] / 65535 * (L.mx[c] - L.mn[c]); }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(p, 3));
    g.setAttribute('color', new T.BufferAttribute(new Uint8Array(raw(L.col)), 3, true));
    g.setAttribute('tmask', new T.BufferAttribute(new Uint8Array(raw(L.m)), 1, true));
    g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(raw(L.j)), 4));
    g.setAttribute('skinWeight', new T.BufferAttribute(new Uint8Array(raw(L.w)), 4, true));
    g.setIndex(new T.BufferAttribute(new Uint16Array(raw(L.idx)), 1));
    const r = Math.max(B.len, B.h) * 0.75;
    g.boundingSphere = new T.Sphere(new T.Vector3(0, B.h * 0.5, 0), r + 0.6);   // covers lunges, rearing and the death roll
    return { g, parent: L.parent, tris: L.tris };
  });
  const clips = {};
  for (const k in B.anims) {
    const tracks = B.anims[k].map(t => {
      const name = B.nodes[t.b].n + '.' + t.p, times = new Float32Array(raw(t.t)), vals = new Float32Array(raw(t.v));
      return t.p === 'quaternion' ? new T.QuaternionKeyframeTrack(name, times, vals) : new T.VectorKeyframeTrack(name, times, vals);
    });
    clips[k] = new T.AnimationClip(k, -1, tracks);
  }
  return { B, ibm, lods, clips, mats: new Map(), h: B.h, len: B.len, stride: B.stride || 1, ref: B.ref, fly: !!B.fly };
}
function ready(sp) {
  if (A[sp]) return A[sp];
  const B = window.BEASTS && window.BEASTS[sp]; if (!B) return null;
  try { A[sp] = decode(B); } catch (e) { console.error('beast ' + sp, e); A[sp] = false; }
  return A[sp];
}
window.BEAST_READY = (sp) => { if (ready(sp)) G.beastGen++; const w = waiting[sp]; waiting[sp] = null; if (w) for (const f of w) f(); };
function load(sp, cb) {
  if (ready(sp)) { if (cb) cb(); return; }
  if (A[sp] === false) return;
  if (waiting[sp]) { if (cb) waiting[sp].push(cb); return; }
  waiting[sp] = cb ? [cb] : [];
  const sc = document.createElement('script'); sc.src = 'js/beasts/' + sp + '.js'; sc.async = true;
  sc.onerror = () => { A[sp] = false; waiting[sp] = null; };
  document.head.appendChild(sc);
}
G.beastLoad = load;
G.beastReady = (m) => !!(m && m.userData.beastWait && ready(m.userData.beastWait));
// fetch the animals of a region as a rider arrives, so they are ready before the first one comes into view
const baseSetMap = G.setMap;
if (baseSetMap) G.setMap = function (map) {
  const r = baseSetMap.apply(this, arguments);
  try {
    const seen = new Set();
    for (const s of W.SPAWNS || []) { if ((s[5] || 'zone') !== map) continue; const sp = G.beastOf(s[0]); if (sp && !seen.has(sp)) { seen.add(sp); load(sp); } }
  } catch (e) { /* a missing list only means the first sighting loads it */ }
  return r;
};

// ---------------- the coat: vertex colours, a regional tint through the mask ----------------
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
function tintOf(col, ref) {
  if (col == null || ref == null) return [1, 1, 1];
  const c = [(col >> 16) & 255, (col >> 8) & 255, col & 255].map(lin), r = [(ref >> 16) & 255, (ref >> 8) & 255, ref & 255].map(lin);
  return c.map((v, i) => Math.max(0.04, Math.min(4, (v + 0.004) / (r[i] + 0.004))));
}
// 0.54: the Manitou's corruption. A corrupted animal keeps its own body but loses its colour: the coat goes ashen and
// bruised, veins of the region's spirit-light crawl and pulse through it, the edges burn with it and the eyes blaze
// (the Blender builders mark every eye with a tint-mask value of exactly 3/255). Each region's corruption has its own
// colour (shared/blight.js), so a blighted Cajun gator and a blighted North Woods moose don't read alike.
// Everything is in the one material: no extra draw calls, no textures, no lights.
const uTime = { value: 0 };
G.beastTime = uTime;
const NOISE = `
float bhash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float bnoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(bhash(i), bhash(i + vec3(1, 0, 0)), f.x), mix(bhash(i + vec3(0, 1, 0)), bhash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(bhash(i + vec3(0, 0, 1)), bhash(i + vec3(1, 0, 1)), f.x), mix(bhash(i + vec3(0, 1, 1)), bhash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}`;
// 0.57: Contraptions. The same rigs built as brimstone-driven clockwork: the coat becomes brass plate (iron where the
// mask keeps eyes, claws and horns), with riveted seams, a warm sheen on the edges and furnace-lit eyes. Also one
// material, no textures, no lights.
const MECH_SHADE = `
{
  vec3 q = vPosL;
  float seam = 1.0 - step(0.07, fract(q.y * 5.0 + q.z * 1.5));
  vec2 g = fract(vec2(q.x * 9.0 + q.y * 3.0, q.z * 9.0)) - 0.5; float rivet = 1.0 - smoothstep(0.08, 0.13, length(g));
  diffuseColor.rgb *= 1.0 - 0.45 * seam;
  diffuseColor.rgb += vec3(0.25, 0.2, 0.1) * rivet * (1.0 - seam);
}`;
function material(a, tint, glow, cor, mech) {
  const key = tint.map(v => v.toFixed(2)).join(',') + ':' + (glow || 0) + ':' + (cor == null ? '' : cor) + (mech ? ':mech' : ''); let m = a.mats.get(key);
  if (m) return m;
  if (mech) {
    m = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = uTime;
      sh.vertexShader = 'attribute float tmask;\nvarying vec3 vPosL;\nvarying float vEye;\n' + sh.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
#ifdef USE_COLOR
float lum = dot(color.rgb, vec3(0.3, 0.59, 0.11));
vec3 brass = vec3(0.55, 0.38, 0.14) * (0.65 + 0.7 * lum), iron = vec3(0.16, 0.16, 0.18) * (0.8 + 0.6 * lum);
vColor.rgb = mix(iron, brass, step(0.25, tmask));
#endif
vPosL = position; vEye = step(0.006, tmask) * step(tmask, 0.016);`);
      sh.fragmentShader = 'uniform float uTime;\nvarying vec3 vPosL;\nvarying float vEye;\n' + sh.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + MECH_SHADE)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
  float rim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.5);
  totalEmissiveRadiance += vec3(0.5, 0.36, 0.16) * rim * 0.55 + vec3(1.0, 0.45, 0.12) * vEye * (2.2 + 0.6 * sin(uTime * 6.0));
}`);
    };
    m.customProgramCacheKey = () => 'beast057m';
    a.mats.set(key, m);
    return m;
  }
  if (m) return m;
  m = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: glow || 0x000000 });
  const u = { value: new T.Color(tint[0], tint[1], tint[2]) }, uc = { value: new T.Color(cor == null ? 0 : cor) };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTint = u;
    let vs = 'uniform vec3 uTint;\nattribute float tmask;\n' + sh.vertexShader;
    if (cor == null) vs = vs.replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_COLOR\nvColor.rgb = color.rgb * mix(vec3(1.0), uTint, tmask);\n#endif');
    else {
      sh.uniforms.uCor = uc; sh.uniforms.uTime = uTime;
      vs = 'varying vec3 vPosL;\nvarying float vEye;\n' + vs.replace('#include <color_vertex>', `#include <color_vertex>
#ifdef USE_COLOR
vec3 cc = color.rgb * mix(vec3(1.0), uTint, tmask);
float lum = dot(cc, vec3(0.3, 0.59, 0.11));
vColor.rgb = mix(vec3(lum), cc, 0.3) * vec3(0.6, 0.55, 0.64) + vec3(0.02, 0.0, 0.03);
#endif
vPosL = position; vEye = step(0.006, tmask) * step(tmask, 0.016);`);
      sh.fragmentShader = 'uniform vec3 uCor;\nuniform float uTime;\nvarying vec3 vPosL;\nvarying float vEye;\n' + NOISE + '\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
  vec3 q = vPosL * 6.5 + vec3(0.0, uTime * 0.12, 0.0);
  float n = bnoise(q) * 0.65 + bnoise(q * 2.3) * 0.35;
  float vein = 1.0 - smoothstep(0.0, 0.045, abs(n - 0.5));
  float pulse = 0.55 + 0.45 * sin(uTime * 2.4 + vPosL.y * 4.0 + vPosL.z * 3.0);
  float rim = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0);
  totalEmissiveRadiance += uCor * (vein * 0.85 * pulse + rim * 0.45 + vEye * 2.6);
}`);
    }
    sh.vertexShader = vs;
  };
  m.customProgramCacheKey = () => cor == null ? 'beast051' : 'beast054c';
  a.mats.set(key, m);
  return m;
}
G.beastMaterial = material;

let _steam = null;
function steamMat() {
  if (_steam) return _steam;
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext && c.getContext('2d');
  if (x && x.createRadialGradient) { const g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); }
  _steam = new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, opacity: 0.55, depthWrite: false });
  return _steam;
}

// ---------------- building one ----------------
function build(a, o) {
  const B = a.B, root = new T.Group(), body = new T.Group(); root.add(body);
  const objs = B.nodes.map((n, i) => { const b = B.joints.includes(i) ? new T.Bone() : new T.Object3D(); b.name = n.n; b.position.fromArray(n.t); b.quaternion.fromArray(n.r); if (n.s) b.scale.fromArray(n.s); return b; });
  B.nodes.forEach((n, i) => (n.p < 0 ? body : objs[n.p]).add(objs[i]));
  const sk = new T.Skeleton(B.joints.map(i => objs[i]), a.ibm);
  const lod = new T.LOD(), mat = material(a, tintOf(o.col, a.ref), o.glow, o.cor, o.mech);
  (objs[a.lods[0].parent] || body).add(lod);
  root.updateMatrixWorld(true);
  const dist = [0, 22, 50], sc = o.scale || 1;
  a.lods.forEach((L, i) => {
    const m = new T.SkinnedMesh(L.g, mat); m.castShadow = i < 2; m.receiveShadow = false; m.frustumCulled = true;
    lod.addLevel(m, dist[i] * Math.max(0.6, sc), 0.1);
    m.updateMatrixWorld(true); m.bind(sk, m.matrixWorld.clone());
  });
  const mixer = new T.AnimationMixer(root), act = {};
  for (const k in a.clips) act[k] = mixer.clipAction(a.clips[k]);
  for (const k of ['attack', 'death', 'howl']) if (act[k]) { act[k].setLoop(T.LoopOnce, 1); act[k].clampWhenFinished = true; }
  act.idle.play(); act.idle.time = Math.random() * 3;
  root.userData.beast = { mixer, act, cur: 'idle', spd: 0, lp: null, acc: 0, idleT: 0, scale: sc, stride: a.stride, call: o.call, fly: a.fly, t: Math.random() * 9, alt: 9 };
  if (o.sink) body.position.y = -o.sink;
  if (o.steam) {   // 0.57: the teakettler whistles steam from its nose
    const hb = objs.find(b => b.name === 'head');
    if (hb) { const sp = new T.Sprite(steamMat()); sp.scale.setScalar(0.18); sp.position.set(0, 0.05, -0.18); hb.add(sp); root.userData.beast_steam = sp; }
  }   // 0.55: the Dust Maw rears out of the ground with the rest of it still under
  body.userData.rig = {}; root.userData.body = body;
  return root;
}

const baseModel = G.makeModel;
// 0.56: WoW's elites. Every elite that isn't a boss stands 10% bigger than its kind (and wears the gold dragon on its
// portrait and nameplate, which the interface already draws from the elite flag).
G.ELITE_SCALE = 1.1;
G.makeModel = function (info) {
  const m = makeModel1(info), d = info && (info.k === 'm' || info.k === undefined) ? D.MOBS[info.ty] : null;
  if (m && d && d.elite && !d.boss && !m.userData.beastWait) { m.scale.multiplyScalar(G.ELITE_SCALE); m.userData.h = (m.userData.h || 2) * G.ELITE_SCALE; m.userData.elite = true; }
  return m;
};
function makeModel1(info) {
  if (info && (info.k === 'm' || info.k === undefined)) {
    const s = speciesOf(info.ty), d = D.MOBS[info.ty] || {};
    if (s) {
      const sp = s[0], a = ready(sp);
      const want = info.sc || 1, base = d.scale || 1;
      if (a) {
        const k = s[1] ? s[1] / a.len * (want / base) : want * (s[2] || 1);
        const canid = sp === 'wolf' || sp === 'coyote';
        let glow = d.glow;
        if (!glow && canid && d.col != null) { const c = d.col, lum = (0.3 * ((c >> 16) & 255) + 0.59 * ((c >> 8) & 255) + 0.11 * (c & 255)) / 255; if (lum < 0.2) glow = 0x2a0800; }   // the hounds of the pit smoulder
        const cor = d.corrupt ? (d.ccol != null ? d.ccol : 0x7cff9a) : null;
        const m = build(a, { col: d.col, glow, scale: k, cor: d.clockwork ? null : cor, sink: d.sink, mech: !!d.clockwork, steam: !!d.steam });
        m.scale.setScalar(k); m.userData.h = a.h * k + 0.15 + (a.fly ? 9 : 0) - (d.sink || 0) * k; m.userData.species = sp; if (d.giant) m.userData.giant = true;
        if (cor != null && !d.clockwork) m.userData.corrupt = cor;
        if (d.clockwork) m.userData.mech = true;
        return m;
      }
      if (a !== false) {   // not loaded yet: an empty stand-in that swaps for the animal when its file arrives
        load(sp);
        const g = new T.Group(); g.userData.body = new T.Group(); g.add(g.userData.body); g.userData.body.userData.rig = {};
        g.userData.beastWait = sp; g.userData.h = 1.4 * want; return g;
      }
    }
  }
  return baseModel(info);
}

// ---------------- driving the clips ----------------
function go(Bt, name, fade) {
  if (Bt.cur === name || !Bt.act[name]) return;
  const a = Bt.act[name], b = Bt.act[Bt.cur];
  a.reset(); a.setEffectiveWeight(1); a.play();
  if (b) a.crossFadeFrom(b, fade, false);
  Bt.cur = name;
}
const len = (Bt, k) => Bt.act[k].getClip().duration;
function animBeast(m, st, dt) {
  const Bt = m.userData.beast, p = m.position;
  if (Bt.lp) { const v = Math.hypot(p.x - Bt.lp.x, p.z - Bt.lp.z) / Math.max(dt, 1e-3); Bt.spd += (Math.min(v, 25) - Bt.spd) * Math.min(1, dt * 8); } else Bt.lp = new T.Vector3();
  Bt.lp.copy(p);
  const spd = Bt.spd / (Bt.scale * Bt.stride);   // strides per second in the animal's own size
  if (st.dead) { if (Bt.cur !== 'death') go(Bt, 'death', 0.15); }
  else {
    if (Bt.cur === 'death') { Bt.act.death.stop(); Bt.cur = 'none'; go(Bt, 'idle', 0.01); }
    const atk = (st.atk || 0) > 0.9; st.atk = Math.max(0, (st.atk || 0) - dt * 3.5);
    if (atk && Bt.cur !== 'attack') go(Bt, 'attack', 0.08);
    if (Bt.cur === 'attack' && Bt.act.attack.time < len(Bt, 'attack') - 0.05) { /* let the blow land */ }
    else if (st.moving || Bt.spd > 0.6) {
      Bt.idleT = 0;
      const run = spd > 3.2 || (Bt.cur === 'run' && spd > 2.4);
      go(Bt, run ? 'run' : 'walk', 0.22);
      Bt.act[Bt.cur].timeScale = Math.max(0.6, Math.min(2.2, run ? spd / 6.2 : spd / 1.7));
    } else if (Bt.cur !== 'howl' || !Bt.act.howl.isRunning()) {
      Bt.idleT += dt;
      if (Bt.cur === 'idle' && Bt.idleT > 9 && Math.random() < dt * 0.02) { go(Bt, 'howl', 0.3); Bt.idleT = 0; }
      else if (Bt.cur !== 'idle' && Bt.cur !== 'howl' || (Bt.cur === 'howl' && !Bt.act.howl.isRunning())) go(Bt, 'idle', 0.25);
    }
  }
  // birds ride the air, nine units up, and come down when they die
  if (Bt.fly) {
    Bt.t += dt; const body = m.userData.body;
    const alt = m.userData.flyAlt || 9, want = st.dead ? 0.1 : (alt + Math.sin(Bt.t * 0.5) * Math.min(1.5, alt * 0.15)) / Math.max(0.3, Bt.scale);   // 0.64 a familiar bat flies at its rider's shoulder
    body.position.y += (want - body.position.y) * Math.min(1, dt * (st.dead ? 2.5 : 3));
    body.rotation.z = st.dead ? 0 : Math.sin(Bt.t * 0.35) * 0.2;
  }
  if (m.userData.beast_steam) { const k = 0.5 + 0.5 * Math.sin(performance.now() / 160 + p.x); m.userData.beast_steam.scale.setScalar(0.12 + 0.12 * k); }
  // far animals update their bones less often
  Bt.acc += dt;
  const far = G.cam && p.distanceToSquared(G.cam.position) > 45 * 45;
  if (!far || Bt.acc > 0.05) { Bt.mixer.update(Bt.acc); Bt.acc = 0; }
}
const baseAnimate = G.animate;
G.animate = function (m, st, dt) {
  uTime.value = performance.now() / 1000;
  if (m.userData.beast) return animBeast(m, st, dt);
  if (m.userData.beastWait) return;
  return baseAnimate(m, st, dt);
};
})();
