// SUNDOWN REACH - the walk-in buildings of Saltlick and Cinder Gap (0.24). The shells, rooms and furniture are modelled in
// Blender (assets/town-src/build_town.py, from the layout in shared/town.js) and packed into js/town-model.js; the
// hand-painted siding, adobe, brick, shingle, tin and interior materials, and the atlas of signs, posters and pictures
// ('signs'), are in js/town-tex.js.
// Draw cost: each town's outside is one mesh per material (about 15 draws). A room is only drawn while you are in or near
// that building, and one shared warm light follows you indoors.
'use strict';
(() => {
const T = THREE, W = WWW, G = GFX;
const TEX = (window.__townTex = {}), MATS = {};
// (1 / texture brightness) ^ 0.75, from the painted textures' mean linear luminance
const INDOOR_GAIN = { floor: 5.2, wood: 3.4, boards: 3.4, wallpaper: 2.8, plaster: 1.8, adobe: 1.9, brick: 3.2, stone: 3.0, siding: 1.6, tin: 2.6, cloth: 3.0, metal: 4.5, straw: 2.2, signs: 1.7 };
const SRGB = new Float32Array(256);
for (let i = 0; i < 256; i++) { const c = i / 255; SRGB[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
const b64 = (s, Ctor) => { const bin = atob(s), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return new Ctor(u8.buffer); };

function tex(name) {
  if (TEX[name]) return TEX[name];
  const t = new T.Texture(); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = G.presetName === 'low' ? 2 : 8;
  t.userData.ok = false; t.userData.users = [];
  const src = window.TOWN_TEX && TOWN_TEX[name];
  if (src) {
    const img = new Image();
    img.onload = () => { t.image = img; t.needsUpdate = true; t.userData.ok = true; for (const m of t.userData.users) { m.map = t; if (m.userData.emap) m.emissiveMap = t; m.needsUpdate = true; } };
    img.src = src;
  }
  return (TEX[name] = t);
}
// one material per surface. The texture is attached once it has decoded, so nothing ever draws black.
function material(name, indoor) {
  const k = name + (indoor ? ':in' : '');
  if (MATS[k]) return MATS[k];
  let m;
  if (name === 'glow') {
    m = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0xffc070, emissiveIntensity: indoor ? 1.1 : 0.6 });
    if (!indoor) G.glowMats.push(m);   // indoor lamps burn day and night
  } else {
    const src = name;
    m = new T.MeshLambertMaterial({ vertexColors: true });
    if (name === 'glass' && !indoor) { m.emissive.setHex(0xffb060); m.emissiveIntensity = 0.15; m.userData.emap = true; G.glowMats.push(m); }
    if (name === 'glass' && indoor) { m.emissive.setHex(0xfff0d8); m.emissiveIntensity = 0.6; m.userData.emap = true; }
    const t = tex(src);
    if (t.userData.ok) { m.map = t; if (m.userData.emap) m.emissiveMap = t; } else t.userData.users.push(m);
    // indoors the painted texture and the building's tint both darkened every surface (a brown texture times a brown
    // tint), which left rooms near black. Each indoor material is lifted by its texture's own brightness, so a wall
    // ends up the colour it was tinted, with the texture's detail on it.
    if (indoor && name !== 'glass' && INDOOR_GAIN[name]) m.color.setScalar(INDOOR_GAIN[name]);
  }
  return (MATS[k] = m);
}
function geometry(b) {
  const q = b.q, P = b64(b.p, Uint16Array), n = P.length / 3, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { pos[i * 3] = q[0] + P[i * 3] / 65535 * q[3]; pos[i * 3 + 1] = q[1] + P[i * 3 + 1] / 65535 * q[4]; pos[i * 3 + 2] = q[2] + P[i * 3 + 2] / 65535 * q[5]; }
  const U = b64(b.u, Uint16Array), uv = new Float32Array(n * 2), uo = b.uo;
  for (let i = 0; i < n; i++) { uv[i * 2] = uo[0] + U[i * 2] * uo[2]; uv[i * 2 + 1] = uo[1] + U[i * 2 + 1] * uo[3]; }
  const C = b64(b.c, Uint8Array), col = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) col[i] = SRGB[C[i]];
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(pos, 3));
  g.setAttribute('normal', new T.BufferAttribute(b64(b.n, Int8Array), 3, true));
  g.setAttribute('uv', new T.BufferAttribute(uv, 2));
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  g.setIndex(new T.BufferAttribute(b64(b.i, b.i32 ? Uint32Array : Uint16Array), 1));
  g.computeBoundingSphere(); g.computeBoundingBox();
  return g;
}

const DOORFILL = new T.PlaneGeometry(1, 1);
let doorM = null; const doorMat = () => doorM || (doorM = new T.MeshBasicMaterial({ color: 0x120b07 }));
G.rooms = [];   // { B, group } for every building you can walk into
G.townReady = false;
G.buildTownModels = function () {
  const M = window.TOWN_MODEL; if (!M || !W.HALLS) return false;
  const parent = { zone: G.zone, basin: G.basin };
  for (const key in M.g) {
    const [map, part, idx] = key.split('/'); if (!parent[map]) continue;
    const grp = new T.Group(); grp.name = 'town:' + key;
    for (const mname in M.g[key]) {
      const mesh = new T.Mesh(geometry(M.g[key][mname]), material(mname, part === 'int'));
      mesh.receiveShadow = true; mesh.castShadow = part === 'ext' && mname !== 'glass' && mname !== 'glow';
      mesh.matrixAutoUpdate = false; grp.add(mesh);
    }
    grp.matrixAutoUpdate = false;
    if (part === 'int') {
      const B = (W.HALLS[map] || []).find(b => String(b.idx) === idx); if (!B) continue;
      grp.visible = false;
      // a dark fill just inside the doorway, so a closed-off room never shows the sky through its door from far away
      const dh = B.door.h || (B.kind === 'stable' || B.kind === 'church' ? 3.2 : 2.7), zf = B.face > 0 ? B.z1 : B.z0;
      const fill = new T.Mesh(DOORFILL, doorMat());
      fill.scale.set(B.door.w + 0.5, dh + 0.5, 1); fill.position.set(B.cx + B.face * B.door.lx, B.floorY + dh / 2, zf - B.face * 0.36);
      fill.rotation.y = B.face > 0 ? 0 : Math.PI; fill.updateMatrix(); fill.matrixAutoUpdate = false;
      parent[map].add(fill);
      G.rooms.push({ B, map, group: grp, fill });
    }
    parent[map].add(grp);
  }
  buildRoomLights();
  G.townReady = true; return true;
};
G.townHasModel = function (map, idx) { return !!(window.TOWN_MODEL && TOWN_MODEL.g[map + '/ext'] && W.HALLS && (W.HALLS[map] || []).some(b => b.idx === idx)); };

// ================= lighting inside (0.26) =================
// Each room is lit by its own practical lights: the oil lamps and chandeliers, the altar candles, the stove, the lamplit
// back bar. Daylight comes in through the door as a soft beam that follows the clock (warm and low at sundown, blue
// moonlight at night), the panes glow with the sky outside, the sky's own light drops away, and your eyes adjust.
// Corners and the floor under counters are darker from the ambient occlusion baked into the room in Blender.
// Budget: a fixed pool of 4 lamp lights and 1 door beam (Medium 3 + beam, Low 1, no beam), placed only in the room you
// are in, so the shader never recompiles as you walk in and out.
const POOL = 4, LAMP_COL = { lamp: 0xffb46b, bar: 0xffa858, candle: 0xff9a40, fire: 0xff7a30 };
const KIND_ORDER = { lamp: 0, bar: 1, candle: 2, fire: 3 };
let pool = [], beam = null, beamTgt = null, expBase = 1.05;
const hemiIn = new T.Color(0xc8a27a), groundIn = new T.Color(0x9a7650), tmpC = new T.Color(), dayCol = new T.Color(), moonCol = new T.Color(0x7f98c8);
function roomSources(B) {
  if (B._src) return B._src;
  const L = [], cy = B.floorY + B.ceil;
  // intensities are candela: a hanging lamp is sized so the floor under it gets about 3 lux-units whatever the ceiling
  // height, and fades out across the room; the bar, candles and stove are low, local pools
  const lampI = (hgt) => 3.2 * hgt * hgt + 8, room = Math.max(B.iw, B.idp);
  for (const it of B.items) {
    if (it.t === 'lamp' || it.t === 'chandelier') { const y = B.floorY + (it.y != null ? it.y : B.ceil - 0.6) - 0.35; L.push({ k: 'lamp', x: it.x, y, z: it.z, i: lampI(y - B.floorY), d: room * 1.1 }); }
    else if (it.t === 'backbar') { const [x, z] = B.lw(it.lx + 1.2, it.lz); L.push({ k: 'bar', x, y: B.floorY + 2.1, z, i: 14, d: 10 }); }
    else if (it.t === 'stove') L.push({ k: 'fire', x: it.x, y: B.floorY + 0.55, z: it.z, i: 6, d: 6 });
  }
  const cand = B.items.filter(it => it.t === 'candles');
  if (cand.length) { const x = cand.reduce((a, it) => a + it.x, 0) / cand.length, z = cand.reduce((a, it) => a + it.z, 0) / cand.length; L.push({ k: 'candle', x, y: B.floorY + 1.6, z, i: 10, d: 9 }); }
  if (!L.some(l => l.k === 'lamp')) L.push({ k: 'lamp', x: B.cx, y: cy - 0.8, z: B.cz, i: lampI(B.ceil - 0.8), d: room * 1.1 });
  L.sort((a, b) => KIND_ORDER[a.k] - KIND_ORDER[b.k]);
  return (B._src = L);
}
function buildRoomLights() {
  for (let i = 0; i < POOL; i++) { const l = new T.PointLight(0xffb46b, 0, 10, 2); l.castShadow = false; G.scene.add(l); pool.push(l); }
  G.roomLight = pool[0];
  beam = new T.SpotLight(0xffffff, 0, 16, 0.95, 0.85, 2); beamTgt = new T.Object3D(); beam.target = beamTgt; G.scene.add(beam, beamTgt);
  if (G.r) expBase = G.r.toneMappingExposure;
  budget(G.presetName || 'high');
}
function budget(name) {
  const n = name === 'low' ? 1 : name === 'medium' ? 3 : POOL;
  pool.forEach((l, i) => { l.visible = i < n; }); if (beam) beam.visible = name !== 'low';
  G.roomLightBudget = n + (name !== 'low' ? 1 : 0);
}
{ const set = G.setPreset; G.setPreset = function (name) { if (pool.length) budget(name); set.call(G, name); }; }
const flick = (t, k) => 1 + (Math.sin(t * 13.1 + k) * 0.5 + Math.sin(t * 7.3 + k * 2.1) * 0.3 + Math.sin(t * 23.7 + k * 0.7) * 0.2) * 0.09;

// per frame: show the rooms you are in or near, light the one you are in, and turn the daylight down indoors
let indoorK = 0, lastB = null, clock = 0;
G.townFrame = function (dt, s, map) {
  if (!G.townReady) return;
  clock += dt;
  const inB = W.FLOORS[map] ? W.insideOf(map, s.x, s.z) : null;
  for (const r of G.rooms) {
    if (r.map !== map) { r.group.visible = false; r.fill.visible = true; continue; }
    const B = r.B, dx = Math.max(B.x0 - s.x, 0, s.x - B.x1), dz = Math.max(B.z0 - s.z, 0, s.z - B.z1);
    r.group.visible = r.B === inB || dx * dx + dz * dz < 10 * 10;
    r.fill.visible = !r.group.visible;
  }
  indoorK += ((inB ? 1 : 0) - indoorK) * Math.min(1, dt * 3);
  if (inB) lastB = inB;
  const B = lastB, k = indoorK;
  // daylight as the sky gives it, before we turn it down indoors
  const day = Math.max(0, Math.min(1, (1 - (G.night || 0)) * Math.min(1, G.sun.intensity / 1.2)));
  dayCol.copy(G.sun.color);
  if (B && k > 0.001) {
    // practical lights, nearest first where a big room has more than the budget
    const src = roomSources(B), n = pool.filter(l => l.visible).length;
    const pick = src.length <= n ? src : src.slice().sort((a, b) => ((a.x - s.x) ** 2 + (a.z - s.z) ** 2) - ((b.x - s.x) ** 2 + (b.z - s.z) ** 2)).slice(0, n);
    pool.forEach((l, i) => {
      const q = pick[i]; if (!q || !l.visible) { l.intensity = 0; return; }
      l.position.set(q.x, q.y, q.z); l.color.setHex(LAMP_COL[q.k]); l.distance = q.d;
      const f = q.k === 'lamp' || q.k === 'bar' ? 1 + (flick(clock, i) - 1) * 0.3 : flick(clock * 1.4, i * 3.1);
      l.intensity = k * q.i * f * (1 + G.night * 0.35);   // lamps read brighter once the daylight has gone
    });
    // the door beam: sunlight by day (warm at sundown), moonlight at night, falling into the room from the doorway
    if (beam && beam.visible) {
      const zf = B.face > 0 ? B.z1 : B.z0, dc = B.cx + B.face * B.door.lx;
      if (B.beam) { beam.position.set(B.beam.x, B.floorY + 2.6, B.beam.z); beamTgt.position.set(B.beam.tx, B.floorY, B.beam.tz); }   // a door that faces any way
      else { beam.position.set(dc, B.floorY + 2.6, zf - B.face * 0.45); beamTgt.position.set(dc, B.floorY, zf - B.face * Math.min(6, B.idp * 0.55)); }
      beamTgt.updateMatrixWorld();
      if (day > 0.05) beam.color.copy(dayCol).lerp(tmpC.setHex(0xfff4e0), 0.3); else beam.color.copy(moonCol);
      beam.intensity = k * (day > 0.05 ? 10 + day * 40 : 9 * G.night); beam.distance = B.idp + 6;
    }
  } else { for (const l of pool) l.intensity = 0; if (beam) beam.intensity = 0; }
  // the panes glow with the sky outside: bright by day, a deep blue at night
  const gin = MATS['glass:in'];
  if (gin) { gin.emissive.copy(day > 0.05 ? dayCol : moonCol); gin.emissiveIntensity = day > 0.05 ? 0.25 + day * 0.75 : 0.18; }
  const glowIn = MATS['glow:in']; if (glowIn) glowIn.emissiveIntensity = 1.1 * flick(clock, 1);
  if (k > 0.01) {
    // the sky's light drops away indoors; the room's own warm ambient takes over, and your eyes adjust
    G.sun.intensity *= 1 - k * 0.94;
    G.hemi.color.lerp(hemiIn, k); G.hemi.groundColor.lerp(groundIn, k); G.hemi.intensity = G.hemi.intensity * (1 - k) + 2.0 * k;
    if (G.scene.fog) { G.scene.fog.near += k * 25; G.scene.fog.far += k * 60; }
  }
  if (G.r) G.r.toneMappingExposure = expBase * (1 + 0.2 * k);
  // porch lights: a faint glow by day, a real pool of light after dark
  for (const l of G.townLights || []) l.intensity = 3 + 30 * (G.night || 0);
};

// keep the camera out of walls: inside, it stays in the room under the ceiling; outside, it stops in front of a building
const dir = new T.Vector3();
G.camClip = function (head, cam, map) {
  if (!W.FLOORS[map]) return false;
  dir.subVectors(cam, head); let t = 1;
  const B = W.insideOf(map, head.x, head.z);
  if (B) {
    const m = 0.38, q = B.rectAt ? B.rectAt(head.x, head.z) : B.inner, y1 = B.floorY + B.ceil - 0.3;
    const ex = (lo, hi, p, d) => d > 1e-6 ? (hi - p) / d : d < -1e-6 ? (lo - p) / d : Infinity;
    t = Math.min(1, ex(q.x0 + m, q.x1 - m, head.x, dir.x), ex(q.z0 + m, q.z1 - m, head.z, dir.z), ex(-1e9, y1, head.y, dir.y));
  } else {
    for (const c of W.CAMBOX[map]) {
      if (Math.abs(c.B.cx - head.x) > 45 || Math.abs(c.B.cz - head.z) > 45) continue;
      const x0 = c.x0 - 0.25, x1 = c.x1 + 0.25, z0 = c.z0 - 0.25, z1 = c.z1 + 0.25, y1 = c.B.gy + c.B.h + 0.6;
      if (head.x > x0 && head.x < x1 && head.z > z0 && head.z < z1) continue;   // standing in the doorway
      let tn = 0, tf = 1;
      for (const [p, d, lo, hi] of [[head.x, dir.x, x0, x1], [head.y, dir.y, -1e9, y1], [head.z, dir.z, z0, z1]]) {
        if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) { tn = 2; break; } continue; }
        let a = (lo - p) / d, b = (hi - p) / d; if (a > b) { const k = a; a = b; b = k; }
        tn = Math.max(tn, a); tf = Math.min(tf, b); if (tn > tf) break;
      }
      if (tn <= tf && tn < t) t = Math.max(0, tn - 0.02);
    }
  }
  if (t >= 1) return false;
  t = Math.max(t, 0.04);
  cam.copy(head).addScaledVector(dir, t);
  return true;
};
})();
// texture filtering follows the graphics preset like the ground does
(() => {
  const set = GFX.setPreset;
  GFX.setPreset = function (name) {
    set.call(GFX, name);
    const an = name === 'low' ? 2 : 8;
    for (const k in (window.__townTex || {})) { const t = __townTex[k]; if (t.anisotropy !== an) { t.anisotropy = an; if (t.userData.ok) t.needsUpdate = true; } }
  };
})();
