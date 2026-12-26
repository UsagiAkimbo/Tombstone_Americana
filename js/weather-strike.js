// TOMBSTONE: AMERICANA - 0.72 weather strikes (role 9, VFX: lightning and impacts). Three small effects that ride on the
// weather the server chose (handed in through GFX.weatherHandlers as (kind, intensity, map)):
// - Lightning in a 'storm': now and then a jagged, branching bolt comes down far off (120 to 300 yards from the camera,
//   never near the rider, inside the camera's far plane), mostly in front of the camera so it is seen. One reused mesh
//   (camera-facing ribbons with a soft halo, additive, one draw call), rebuilt only when a bolt strikes, flickers for
//   about 0.4 s. Each bolt calls GFX.weatherFlash(strength) (role 7) and SFX.thunder(delaySeconds, strength) (role 10),
//   the delay being the distance over the speed of sound (343 m/s, a yard is 0.9 m). In between, faint sheet lightning
//   (a flash only, no bolt, no thunder). Comfort: every flash, bolt or sheet, is at least 4.2 seconds after the last one
//   (so never more than 3 in 10 seconds), counted here as well as in role 7's own cap; strengths stay well short of 1.
// - Rain rings: during 'rain' and 'storm', small rings spread on water near the rider (within about 20 yards). Where the
//   water is comes from the map's own water levels (the same W.*_WATER numbers shared/fishing.js reads), checked on a
//   20 x 20 grid of 2-yard cells around the rider, rebuilt 16 cells a frame (at most 8 mesh rays a frame) when the rider moves on. Rings are
//   one instanced quad mesh (64 at most) whose growth and fade run in the shader: per frame only a clock and the few new
//   rings are sent. One draw call.
// - Dust gusts: during 'dust', every few seconds a low rolling cloud (8 soft camera-facing puffs) sweeps past the rider
//   along the wind (GFX.weatherWind from role 8 when it is there), close to the ground, fading in and out and fading
//   out when it gets near the camera so it never blinds. At most 3 gusts (24 puffs), one instanced mesh, one draw call.
// Quality (GFX.weatherQ): 'off' nothing at all (no bolts, flashes or thunder); 'low' no rings and no gusts, bolts kept
// but about half as often, fewer branches and no sheet lightning; 'high' everything. Indoors (climate 'indoor' or an
// instance) there is nothing. No lights are added and nothing is allocated per frame.
// API: GFX.weatherHandlers / GFX.weatherFrames entries, GFX.weatherStrikeStats() -> { drawCalls, bolts, sheets, ... }.
// Optional: GFX.weatherFlashScale (0..1, a "fewer flashes" setting) is honoured by role 7; GFX.weatherStrikeNow (a
// function returning seconds) replaces this file's own clock in tests.
(function () {
'use strict';
const G = GFX, T = THREE, D = WWD, W = WWW;
if (!G || !T || G._weatherStrike) return;
G._weatherStrike = true;

// ---------- tuning ----------
const BOLT = {
  near: 120, far: 300,          // yards from the camera
  every: [16, 7],               // mean seconds between bolts at storm intensity 0 and 1 (high quality)
  lowX: 2,                      // low quality: bolts this much rarer
  sheet: [10, 6],               // mean seconds between sheet flashes (high quality only)
  gap: 4.2,                     // seconds between any two flashes (contract: one per 4 s; a little over for clock drift)
  win: 10, max: 3,              // and never more than 3 in 10 seconds
  life: 0.42,                   // seconds a bolt stays on screen
  front: 0.75,                  // share of bolts within about 60 degrees of where the camera looks
  sheetS: [0.10, 0.22],         // sheet flash strength
  maxS: 0.85,                   // never full strength
};
const SOUND = 343, YARD = 0.9;  // m/s, metres per yard
const RING = { max: 64, life: 0.95, n: 20, cell: 2, move: 8, perFrame: 16, rays: 8, rate: { rain: [16, 44], storm: [28, 60] } };
const GUST = { max: 3, puffs: 8, every: [9, 4], dist: 42, speed: [9, 14], side: 14 };

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = Math.random;

// ---------- state ----------
const st = { k: 'clear', i: 0, map: null, indoor: true, q: 'high' };
let clock = 0;
const nowS = () => (typeof G.weatherStrikeNow === 'function' ? G.weatherStrikeNow() : clock);
const stats = { drawCalls: 0, bolts: 0, sheets: 0, flashes: 0, thunders: 0, rings: 0, puffs: 0, waterCells: 0, lastBoltDist: 0, lastThunderDelay: 0 };

function quality() { const q = G.weatherQ; return q === 'off' || q === 'low' ? q : 'high'; }
function riderPos(out, cam) {
  const C = window.C, s = C && C.self;
  if (s && isFinite(s.x) && isFinite(s.z)) { out.x = s.x; out.z = s.z; out.y = isFinite(s.y) ? s.y : groundY(s.x, s.z, 0); return out; }
  if (cam) { out.x = cam.matrixWorld.elements[12]; out.y = cam.matrixWorld.elements[13]; out.z = cam.matrixWorld.elements[14]; return out; }
  out.x = 0; out.y = 0; out.z = 0; return out;
}
function groundY(x, z, def) {
  if (!st.map || !W || !W.heightAt) return def;
  let h; try { h = W.heightAt(st.map, x, z); } catch (e) { h = NaN; }
  return isFinite(h) ? h : def;
}
function isIndoor(map) {
  const C = window.C;
  if (!map) return true;
  if (C && C.me && C.me.inst) return true;
  if (W && W.ROOMS && W.ROOMS[map]) return true;
  if (D && typeof D.climateOf === 'function') { try { return D.climateOf(map) === 'indoor'; } catch (e) { } }
  return false;
}

// ---------- the weather handler ----------
function onWeather(k, i, map) {
  const m = map || st.map;
  if (m !== st.map) { resetMap(); st.map = m; }
  st.k = D && D.WEATHER && !D.WEATHER[k] ? 'clear' : (k || 'clear');
  st.i = clamp(+i || 0, 0, 1);
  st.indoor = isIndoor(m);
  if (st.k === 'storm' && L.nextBolt < 0) { L.nextBolt = nowS() + 3 + rnd() * 5; L.nextSheet = nowS() + 2 + rnd() * 4; }
  if (st.k !== 'storm') { L.nextBolt = -1; L.nextSheet = -1; }
}
function resetMap() {
  grid.ready = false; grid.building = false; grid.count = 0; grid.levels = null; grid.levelsMap = null;
  for (const k in wcache) delete wcache[k];   // a region built since is looked at again on the next visit
  for (let g = 0; g < gusts.length; g++) gusts[g].on = false;
  if (ringAttr) { const a = ringAttr.array; for (let j = 0; j < RING.max; j++) a[j * 4 + 3] = -1e4; ringAttr.needsUpdate = true; }
  R.lastSpawn = -1e4;
}

// =====================================================================================================================
// lightning
// =====================================================================================================================
const L = { nextBolt: -1, nextSheet: -1, hist: [-1e9, -1e9, -1e9], hi: 0, boltT: -1e9 };
const MAXS = 72;                                 // segments in one bolt (trunk + branches)
const segA = new Float32Array(MAXS * 3), segB = new Float32Array(MAXS * 3), segW = new Float32Array(MAXS), segC = new Float32Array(MAXS);
let nSeg = 0;
let boltMesh = null, boltGeo = null, boltMat = null, boltPos = null, boltCol = null;
const vP = new T.Vector3(), vF = new T.Vector3(), vA = new T.Vector3(), vB = new T.Vector3(), vD = new T.Vector3(), vV = new T.Vector3(), vS = new T.Vector3(), vR = new T.Vector3();
const trunk = new Float32Array(24 * 3);

function buildBoltMesh() {
  if (boltMesh) return;
  const quads = MAXS * 2, idx = new Uint16Array(quads * 6);
  for (let q = 0; q < quads; q++) { const v = q * 4, o = q * 6; idx[o] = v; idx[o + 1] = v + 1; idx[o + 2] = v + 2; idx[o + 3] = v + 2; idx[o + 4] = v + 1; idx[o + 5] = v + 3; }
  boltGeo = new T.BufferGeometry();
  boltPos = new T.BufferAttribute(new Float32Array(quads * 4 * 3), 3); boltPos.setUsage(T.DynamicDrawUsage);
  boltCol = new T.BufferAttribute(new Float32Array(quads * 4 * 3), 3); boltCol.setUsage(T.DynamicDrawUsage);
  boltGeo.setAttribute('position', boltPos); boltGeo.setAttribute('color', boltCol); boltGeo.setIndex(new T.BufferAttribute(idx, 1));
  boltGeo.setDrawRange(0, 0);
  boltMat = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false, side: T.DoubleSide });
  boltMesh = new T.Mesh(boltGeo, boltMat);
  boltMesh.name = 'weatherBolt'; boltMesh.frustumCulled = false; boltMesh.renderOrder = 4; boltMesh.visible = false; boltMesh.matrixAutoUpdate = false;
}
function addSeg(ax, ay, az, bx, by, bz, w, c) {
  if (nSeg >= MAXS) return;
  const o = nSeg * 3; segA[o] = ax; segA[o + 1] = ay; segA[o + 2] = az; segB[o] = bx; segB[o + 1] = by; segB[o + 2] = bz; segW[nSeg] = w; segC[nSeg] = c; nSeg++;
}
// a camera-facing quad for each segment: a bright core and a wide dim halo, written into the reused buffers
function writeQuads(cx, cy, cz) {
  const P = boltPos.array, Cc = boltCol.array; let q = 0;
  for (let pass = 0; pass < 2; pass++) {
    const wk = pass === 0 ? 4.2 : 1, ck0 = pass === 0 ? 0.15 : 0.78, ck1 = pass === 0 ? 0.17 : 0.85, ck2 = pass === 0 ? 0.30 : 1.0;
    for (let s = 0; s < nSeg; s++) {
      const o = s * 3;
      vA.set(segA[o], segA[o + 1], segA[o + 2]); vB.set(segB[o], segB[o + 1], segB[o + 2]);
      vD.subVectors(vB, vA); vV.set(vA.x - cx, vA.y - cy, vA.z - cz);
      vS.crossVectors(vD, vV); const l = vS.length(); if (l < 1e-6) vS.set(1, 0, 0); else vS.multiplyScalar(1 / l);
      vS.multiplyScalar(segW[s] * wk * 0.5);
      const v = q * 12, c = segC[s];
      P[v] = vA.x - vS.x; P[v + 1] = vA.y - vS.y; P[v + 2] = vA.z - vS.z;
      P[v + 3] = vA.x + vS.x; P[v + 4] = vA.y + vS.y; P[v + 5] = vA.z + vS.z;
      P[v + 6] = vB.x - vS.x; P[v + 7] = vB.y - vS.y; P[v + 8] = vB.z - vS.z;
      P[v + 9] = vB.x + vS.x; P[v + 10] = vB.y + vS.y; P[v + 11] = vB.z + vS.z;
      for (let j = 0; j < 4; j++) { Cc[v + j * 3] = ck0 * c; Cc[v + j * 3 + 1] = ck1 * c; Cc[v + j * 3 + 2] = ck2 * c; }
      q++;
    }
  }
  boltPos.needsUpdate = true; boltCol.needsUpdate = true;
  boltGeo.setDrawRange(0, q * 6);
}
// where and how a bolt comes down; returns its distance from the camera in yards
function makeBolt(cam, low) {
  const m = cam.matrixWorld.elements;
  vP.set(m[12], m[13], m[14]);
  vF.set(-m[8], 0, -m[10]); if (vF.lengthSq() < 1e-6) vF.set(0, 0, -1); vF.normalize();
  const far = cam.far || 900, reach = 0.92 * far;
  let dmax = Math.min(BOLT.far, Math.sqrt(Math.max(0, reach * reach - 60 * 60)));
  if (dmax < BOLT.near) dmax = BOLT.near;
  const d = BOLT.near + rnd() * (dmax - BOLT.near);
  const base = Math.atan2(vF.x, vF.z);
  const ang = rnd() < BOLT.front ? base + (rnd() - 0.5) * 2.1 : rnd() * Math.PI * 2;
  const sx = Math.sin(ang), sz = Math.cos(ang);
  const gx = vP.x + sx * d, gz = vP.z + sz * d, gy = groundY(gx, gz, vP.y - 2);
  // the top: under the cloud base, kept inside the far plane
  const hmax = Math.sqrt(Math.max(0, reach * reach - d * d)) - 4;
  let top = Math.max(gy, vP.y) + 80 + rnd() * 40; if (top - vP.y > hmax) top = vP.y + Math.max(30, hmax);
  // sideways (across the line of sight) and a little lean
  vR.set(sz, 0, -sx);
  const lean = (rnd() - 0.5) * 50, tx = gx + vR.x * lean, tz = gz + vR.z * lean;
  const N = low ? 12 : 14 + Math.floor(rnd() * 5), H = top - gy, seg = H / N;
  // trunk: a random walk pinned at both ends (Brownian bridge) across the line of sight, a little in depth
  let wa = 0, wb = 0;
  for (let k = 0; k <= N; k++) { trunk[k * 3] = wa; trunk[k * 3 + 1] = wb; wa += (rnd() - 0.5) * seg * 1.1; wb += (rnd() - 0.5) * seg * 0.5; }
  const ea = trunk[N * 3], eb = trunk[N * 3 + 1];
  for (let k = 0; k <= N; k++) {
    const t = k / N, a = trunk[k * 3] - ea * t, b = trunk[k * 3 + 1] - eb * t;
    trunk[k * 3] = lerp(tx, gx, t) + vR.x * a + sx * b;
    trunk[k * 3 + 1] = top - H * t + (k > 0 && k < N ? (rnd() - 0.5) * seg * 0.3 : 0);
    trunk[k * 3 + 2] = lerp(tz, gz, t) + vR.z * a + sz * b;
  }
  nSeg = 0;
  for (let k = 0; k < N; k++) addSeg(trunk[k * 3], trunk[k * 3 + 1], trunk[k * 3 + 2], trunk[k * 3 + 3], trunk[k * 3 + 4], trunk[k * 3 + 5], 0.95 - 0.25 * (k / N), 1);
  // branches: down and out from the upper two thirds, each fainter and thinner; sometimes a twig off a branch
  const nb = low ? 1 + Math.floor(rnd() * 2) : 2 + Math.floor(rnd() * 3);
  for (let b = 0; b < nb; b++) {
    const k0 = 1 + Math.floor(rnd() * Math.max(1, N * 0.6));
    let x = trunk[k0 * 3], y = trunk[k0 * 3 + 1], z = trunk[k0 * 3 + 2];
    const side = rnd() < 0.5 ? -1 : 1; let dx = vR.x * side, dz = vR.z * side, dy = -1.1;
    const steps = 3 + Math.floor(rnd() * 4), bl = seg * 0.85;
    for (let s = 0; s < steps; s++) {
      dx += (rnd() - 0.5) * 0.8; dz += (rnd() - 0.5) * 0.8; dy = -0.7 - rnd() * 0.8;
      const l = Math.hypot(dx, dy, dz) || 1, nx = x + dx / l * bl, ny = Math.max(gy + 2, y + dy / l * bl), nz = z + dz / l * bl;
      const f = 1 - s / steps;
      addSeg(x, y, z, nx, ny, nz, 0.45 * (0.5 + 0.5 * f), 0.55 * (0.35 + 0.65 * f));
      if (!low && s === 1 && rnd() < 0.5) {
        const tl = bl * 0.7, ax = nx + vR.x * side * tl * 0.6 + (rnd() - 0.5) * tl, az = nz + vR.z * side * tl * 0.6 + (rnd() - 0.5) * tl;
        addSeg(nx, ny, nz, ax, Math.max(gy + 2, ny - tl * 0.9), az, 0.25, 0.3);
      }
      x = nx; y = ny; z = nz;
    }
  }
  writeQuads(vP.x, vP.y, vP.z);
  // the distance the sound travels: from the camera to the middle of the channel
  return Math.hypot(gx - vP.x, (top + gy) * 0.5 - vP.y, gz - vP.z);
}
function canFlash(now) {
  const last = L.hist[(L.hi + 2) % 3];
  if (now - last < BOLT.gap) return false;
  let n = 0; for (let j = 0; j < 3; j++) if (now - L.hist[j] < BOLT.win) n++;
  return n < BOLT.max;
}
function noteFlash(now) { L.hist[L.hi] = now; L.hi = (L.hi + 1) % 3; stats.flashes++; }
function flash(s) { if (typeof G.weatherFlash === 'function') { try { G.weatherFlash(s); } catch (e) { } } }
function strike(cam, q, now) {
  const low = q === 'low';
  buildBoltMesh(); attach(boltMesh);
  const dist = makeBolt(cam, low);
  boltMesh.visible = true; L.boltT = now;
  const near = 1 - clamp((dist - BOLT.near) / (BOLT.far - BOLT.near), 0, 1);
  const s = Math.min(BOLT.maxS, (0.45 + 0.4 * near) * (0.7 + 0.3 * st.i));
  noteFlash(now); stats.bolts++; stats.lastBoltDist = dist;
  flash(s);
  const delay = dist * YARD / SOUND; stats.lastThunderDelay = delay;
  if (typeof SFX !== 'undefined' && SFX && typeof SFX.thunder === 'function') { try { SFX.thunder(delay, clamp((0.55 + 0.45 * near) * (0.7 + 0.3 * st.i), 0.2, 1)); stats.thunders++; } catch (e) { } }
}
function lightning(dt, cam, q, now) {
  // the flicker of a bolt on screen: strike, dim, re-strike, fade
  if (boltMesh && boltMesh.visible) {
    const t = now - L.boltT;
    if (t > BOLT.life || q === 'off') boltMesh.visible = false;
    else { const e = t < 0.06 ? 1 : t < 0.1 ? 0.25 : t < 0.16 ? 0.85 : 0.85 * (1 - (t - 0.16) / (BOLT.life - 0.16)); boltMat.color.setScalar(Math.max(0, e)); }
  }
  if (q === 'off' || st.indoor || st.k !== 'storm' || !cam) return;
  const i = st.i, low = q === 'low';
  if (L.nextBolt >= 0 && now >= L.nextBolt) {
    if (canFlash(now)) {
      strike(cam, q, now);
      const mean = lerp(BOLT.every[0], BOLT.every[1], i) * (low ? BOLT.lowX : 1);
      L.nextBolt = now + mean * (0.5 + rnd());
      if (L.nextSheet >= 0 && L.nextSheet < now + BOLT.gap) L.nextSheet = now + BOLT.gap + rnd() * 2;
    } else L.nextBolt = now + 0.25;              // wait for the comfort window
  }
  if (!low && L.nextSheet >= 0 && now >= L.nextSheet) {
    // sheet lightning only where it won't crowd the next bolt
    if (canFlash(now) && (L.nextBolt < 0 || L.nextBolt - now > BOLT.gap * 0.5)) {
      noteFlash(now); stats.sheets++;
      flash(lerp(BOLT.sheetS[0], BOLT.sheetS[1], rnd()) * (0.7 + 0.3 * i));
      L.nextSheet = now + lerp(BOLT.sheet[0], BOLT.sheet[1], i) * (0.5 + rnd());
    } else L.nextSheet = now + 1 + rnd();
  }
}

// =====================================================================================================================
// rain rings on water
// =====================================================================================================================
// the map's water levels: the same W.<X>_WATER numbers shared/fishing.js reads for D.WATER_Y, all of them, lowest first
const WLV = { phoenix: 'PHX_WATER', hudson: 'HUD_WATER', nyc: 'NYC_WATER', bayou: 'BAY_WATER', nola: 'NOLA_WATER', prairie: 'PRA_WATER', chicago: 'CHI_WATER', minnesota: 'MN_WATER',
  minneapolis: 'MP_WATER', georgia: 'GA_WATER', savannah: 'SV_WATER', pines: 'PB_WATER', okefenokee: 'OK_WATER', redriver: 'RR_WATER', lakeshore: 'LS_WATER', atchafalaya: 'AC_WATER',
  bowery: 'BW_WATER', seaislands: 'SI_WATER', boundary: 'BD_WATER', littleegypt: 'LE_WATER', delta: 'DR_WATER', tombstone: 'TB_WATER', comstock: 'CS_WATER', altamaha: 'AR_WATER',
  deathvalley: 'DV_WATER', gettysburg: 'GB_WATER', washington: 'DC_WATER', wilderness: 'WD_WATER', richmond: 'RIC_WATER' };
const lv = (v, out) => { if (typeof v === 'number') out.push(v); else if (v && typeof v === 'object') { if ('y' in v) out.push(v.y); else for (const k in v) lv(v[k], out); } return out; };
function waterLevels(map) {
  const out = [];
  if (W && WLV[map] && W[WLV[map]] != null) lv(W[WLV[map]], out);
  if (D && D.WATER_Y && D.WATER_Y[map] != null) out.push(D.WATER_Y[map]);
  const u = []; for (const v of out) if (isFinite(v) && u.indexOf(v) < 0) u.push(v);
  return u.sort((a, b) => a - b);
}
const NN = RING.n * RING.n;
const grid = { cx: 0, cz: 0, ready: false, building: false, bi: 0, bcx: 0, bcz: 0, levels: null, levelsMap: null,
  y: new Float32Array(NN), by: new Float32Array(NN), list: new Int16Array(NN), count: 0 };
// Which water stands over this ground. One level: the fishing rule (ground well under it). Several levels (a canal or a
// creek above the river): a high level alone would also count the river's dry banks, so the map's own water meshes
// decide, found the way js/fishing-gfx.js finds them and asked only for these few cells; with no meshes to ask, only the
// lowest level counts (so a ring never floats over a bank or above a lower river).
let raysLeft = 0;
const wcache = {}; const ray = new T.Raycaster(); const rDown = new T.Vector3(0, -1, 0), rFrom = new T.Vector3(), hits = [];
function waterMeshes(map) {
  if (wcache[map]) return wcache[map];   // found once per visit (an empty list too: no traversal of the region every frame while the grid builds)
  const root = (G.regionGroups && G.regionGroups[map]) || null, out = [];
  if (root) root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && o.material && o.material.transparent && o.material.opacity >= 0.55 && o.material.blending === T.NormalBlending && o.geometry && o.geometry.attributes.position && o.geometry.attributes.position.count < 4000) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); out.push(o); } });   // the sphere now, not on the first ray
  return (wcache[map] = out);
}
function cellWater(x, z, lvls, meshes) {
  const h = groundY(x, z, NaN); if (!isFinite(h)) return NaN;
  let j = 0; while (j < lvls.length && !(h < lvls[j] - 0.15)) j++;
  if (j >= lvls.length) return NaN;
  if (lvls.length === 1) return lvls[0];
  if (meshes && meshes.length) {
    raysLeft--;
    rFrom.set(x, lvls[lvls.length - 1] + 4, z); ray.set(rFrom, rDown); ray.far = lvls[lvls.length - 1] - h + 6; hits.length = 0;
    ray.intersectObjects(meshes, false, hits);
    for (let k = 0; k < hits.length; k++) { const y = hits[k].point.y; if (y > h + 0.1) for (let l = j; l < lvls.length; l++) if (Math.abs(y - lvls[l]) < 0.35) { hits.length = 0; return lvls[l]; } }
    hits.length = 0;
    return NaN;
  }
  return j === 0 ? lvls[0] : NaN;
}
function gridStep(px, pz) {
  if (grid.levelsMap !== st.map) { grid.levels = waterLevels(st.map); grid.levelsMap = st.map; grid.ready = false; grid.building = false; }
  const lvls = grid.levels; if (!lvls || !lvls.length) { grid.count = 0; grid.ready = true; return; }
  if (!grid.building) {
    const need = !grid.ready || Math.abs(px - grid.cx) > RING.move || Math.abs(pz - grid.cz) > RING.move;
    if (!need) return;
    grid.building = true; grid.bi = 0; grid.bcx = Math.round(px / 4) * 4; grid.bcz = Math.round(pz / 4) * 4;
  }
  const half = RING.n / 2, stop = Math.min(NN, grid.bi + RING.perFrame), meshes = lvls.length > 1 ? waterMeshes(st.map) : null;
  raysLeft = RING.rays; let end = grid.bi;
  const tEnd = performance.now() + 0.3;   // bounded by time as well as count (at least one cell a frame)
  while (end < stop && raysLeft > 0 && (end === grid.bi || performance.now() < tEnd)) {
    const ix = end % RING.n, iz = (end / RING.n) | 0;
    grid.by[end] = cellWater(grid.bcx + (ix - half + 0.5) * RING.cell, grid.bcz + (iz - half + 0.5) * RING.cell, lvls, meshes);
    end++;
  }
  grid.bi = end;
  if (end >= NN) {
    grid.y.set(grid.by); grid.cx = grid.bcx; grid.cz = grid.bcz; grid.count = 0;
    for (let c = 0; c < NN; c++) if (grid.y[c] === grid.y[c]) grid.list[grid.count++] = c;
    grid.building = false; grid.ready = true; stats.waterCells = grid.count;
  }
}
let ringMesh = null, ringGeo = null, ringMat = null, ringAttr = null;
const R = { slot: 0, acc: 0, lastSpawn: -1e4 };
function buildRingMesh() {
  if (ringMesh) return;
  ringGeo = new T.InstancedBufferGeometry();
  ringGeo.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, -1, 0, 1, 1, 0, 1]), 3));
  ringGeo.setIndex([0, 2, 1, 1, 2, 3]);
  const a = new Float32Array(RING.max * 4); for (let j = 0; j < RING.max; j++) a[j * 4 + 3] = -1e4;
  ringAttr = new T.InstancedBufferAttribute(a, 4); ringAttr.setUsage(T.DynamicDrawUsage);
  ringGeo.setAttribute('iPos', ringAttr); ringGeo.instanceCount = RING.max;
  ringMat = new T.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uBright: { value: 0.3 }, uLife: { value: RING.life } },
    vertexShader: `attribute vec4 iPos; uniform float uTime, uLife; varying vec2 vUv; varying float vAge;
      void main(){ float age = (uTime - iPos.w) / uLife; vAge = age;
        float sz = 0.85 + 0.4 * fract(sin(iPos.w * 91.7) * 43758.5453);
        float s = (age < 0.0 || age > 1.0) ? 0.0 : (0.06 + 0.5 * sqrt(age)) * sz;
        vUv = position.xz; vec3 p = iPos.xyz + vec3(position.x * s, 0.0, position.z * s);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float uBright; varying vec2 vUv; varying float vAge;
      void main(){ float r = length(vUv);
        float o = smoothstep(0.74, 0.86, r) * (1.0 - smoothstep(0.88, 1.0, r));
        float n = smoothstep(0.40, 0.47, r) * (1.0 - smoothstep(0.49, 0.56, r)) * step(0.3, vAge);
        float f = 1.0 - vAge; float a = (o + 0.6 * n) * f * f;
        if (a < 0.01) discard;
        gl_FragColor = vec4(vec3(uBright * a), 1.0); }`,
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false,
  });
  ringMesh = new T.Mesh(ringGeo, ringMat);
  ringMesh.name = 'weatherRainRings'; ringMesh.frustumCulled = false; ringMesh.renderOrder = 5; ringMesh.visible = false; ringMesh.matrixAutoUpdate = false;
}
function rings(dt, cam, q, now) {
  const wet = (st.k === 'rain' || st.k === 'storm') && q === 'high' && !st.indoor;
  if (wet) {
    riderPos(vA, cam); gridStep(vA.x, vA.z);
    if (grid.ready && grid.count > 0) {
      buildRingMesh(); attach(ringMesh);
      const rr = RING.rate[st.k] || RING.rate.rain;
      R.acc += dt * lerp(rr[0], rr[1], st.i);
      let spawned = false, guard = 8;
      while (R.acc >= 1 && guard-- > 0) {
        R.acc -= 1;
        const c = grid.list[(rnd() * grid.count) | 0], ix = c % RING.n, iz = (c / RING.n) | 0, half = RING.n / 2;
        let x = grid.cx + (ix - half + rnd()) * RING.cell, z = grid.cz + (iz - half + rnd()) * RING.cell;
        if (!(groundY(x, z, 1e9) < grid.y[c] - 0.15)) { x = grid.cx + (ix - half + 0.5) * RING.cell; z = grid.cz + (iz - half + 0.5) * RING.cell; }   // the cell's edge is dry: use its middle
        if ((x - vA.x) * (x - vA.x) + (z - vA.z) * (z - vA.z) < 1) continue;     // not on the rider's boots
        const a = ringAttr.array, o = R.slot * 4;
        a[o] = x; a[o + 1] = grid.y[c] + 0.04; a[o + 2] = z; a[o + 3] = now + rnd() * 0.02;
        R.slot = (R.slot + 1) % RING.max; spawned = true; R.lastSpawn = now;
      }
      if (R.acc > 1) R.acc = 1;
      if (spawned) ringAttr.needsUpdate = true;
    } else R.acc = 0;
  } else R.acc = 0;
  if (!ringMesh) return;
  const live = q === 'high' && !st.indoor && now - R.lastSpawn < RING.life + 0.05;
  ringMesh.visible = live;
  if (live) {
    ringMat.uniforms.uTime.value = now;
    ringMat.uniforms.uBright.value = 0.32 * (1 - 0.6 * clamp(+G.night || 0, 0, 1));
    let n = 0; const a = ringAttr.array; for (let j = 0; j < RING.max; j++) if (now - a[j * 4 + 3] < RING.life) n++; stats.rings = n;
  } else stats.rings = 0;
}

// =====================================================================================================================
// dust gusts
// =====================================================================================================================
const PMAX = GUST.max * GUST.puffs;
const gusts = []; for (let g = 0; g < GUST.max; g++) gusts.push({ on: false, x: 0, z: 0, vx: 0, vz: 0, t: 0, life: 1, a: 1 });
const puff = []; for (let p = 0; p < PMAX; p++) puff.push({ ox: 0, oz: 0, size: 5, h: 0, rot: 0, spin: 0, gy: 0, a: 0.3, seed: 0, bob: 0 });
let dustMesh = null, dustGeo = null, dustMat = null, dustA = null, dustB = null, nextGust = -1, ggy = 0;
const dustCol = new T.Color(0xc9a679), dustTmp = new T.Color();
function buildDustMesh() {
  if (dustMesh) return;
  dustGeo = new T.InstancedBufferGeometry();
  dustGeo.setAttribute('position', new T.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, -0.5, 0.5, 0, 0.5, 0.5, 0]), 3));
  dustGeo.setIndex([0, 1, 2, 2, 1, 3]);
  dustA = new T.InstancedBufferAttribute(new Float32Array(PMAX * 4), 4); dustA.setUsage(T.DynamicDrawUsage);
  dustB = new T.InstancedBufferAttribute(new Float32Array(PMAX * 4), 4); dustB.setUsage(T.DynamicDrawUsage);
  dustGeo.setAttribute('iA', dustA); dustGeo.setAttribute('iB', dustB); dustGeo.instanceCount = PMAX;
  dustMat = new T.ShaderMaterial({
    uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { uCol: { value: new T.Color() } }]),
    vertexShader: `attribute vec4 iA; attribute vec4 iB; varying vec2 vUv; varying float vA; varying float vSeed;
      #include <fog_pars_vertex>
      void main(){ vUv = position.xy; vSeed = iB.z;
        float c = cos(iB.y), s = sin(iB.y);
        vec2 q = vec2(c * position.x - s * position.y, s * position.x + c * position.y) * iA.w;
        vec4 mvPosition = modelViewMatrix * vec4(iA.xyz, 1.0);
        vA = iB.x * smoothstep(5.0, 14.0, -mvPosition.z);   // gone before it fills the screen: big soft quads up close cost fill for nothing
        vA *= 1.0 - smoothstep(0.35, 0.8, iA.w / max(-mvPosition.z, 0.1));   // and a puff taller than about 70% of the screen fades out
        if (vA < 0.004) q = vec2(0.0);
        mvPosition.xy += q; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform vec3 uCol; varying vec2 vUv; varying float vA; varying float vSeed;
      #include <fog_pars_fragment>
      void main(){ vec2 p = vUv * 2.0; float r = length(p);
        float an = atan(p.y, p.x);
        float lump = 0.78 + 0.13 * sin(an * 3.0 + vSeed * 6.283) + 0.09 * sin(an * 5.0 - vSeed * 3.1);
        float a = vA * (1.0 - smoothstep(0.2, 1.0, r / lump));
        if (a < 0.01) discard;
        gl_FragColor = vec4(uCol, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
    transparent: true, depthWrite: false, fog: true,
  });
  dustMesh = new T.Mesh(dustGeo, dustMat);
  dustMesh.name = 'weatherDustGusts'; dustMesh.frustumCulled = false; dustMesh.renderOrder = 3; dustMesh.visible = false; dustMesh.matrixAutoUpdate = false;
}
function windDir(out) {
  const w = G.weatherWind;
  if (w && (w.x || w.z)) { const l = Math.hypot(w.x || 0, w.z || 0); out.x = (w.x || 0) / l; out.z = (w.z || 0) / l; return out; }
  let h = 7; const s = String(st.map || ''); for (let j = 0; j < s.length; j++) h = (h * 31 + s.charCodeAt(j)) | 0;
  const a = (h % 628) / 100; out.x = Math.cos(a); out.z = Math.sin(a); return out;
}
function spawnGust(px, pz) {
  let g = -1; for (let j = 0; j < GUST.max; j++) if (!gusts[j].on) { g = j; break; }
  if (g < 0) return;
  windDir(vD);
  const G0 = gusts[g], sp = lerp(GUST.speed[0], GUST.speed[1], rnd()) * (0.8 + 0.3 * st.i), dist = GUST.dist * (0.85 + 0.3 * rnd()), side = (rnd() - 0.5) * 2 * GUST.side;
  G0.x = px - vD.x * dist - vD.z * side; G0.z = pz - vD.z * dist + vD.x * side;
  G0.vx = vD.x * sp; G0.vz = vD.z * sp; G0.t = 0; G0.life = (2 * dist) / sp + 1; G0.a = 0.6 + 0.4 * st.i; G0.on = true;
  for (let p = 0; p < GUST.puffs; p++) {
    const P = puff[g * GUST.puffs + p], along = (rnd() - 0.5) * 18, across = (rnd() - 0.5) * 8;
    P.ox = vD.x * along - vD.z * across; P.oz = vD.z * along + vD.x * across;
    P.size = 4.5 + rnd() * 3.5; P.h = P.size * (0.22 + rnd() * 0.12); P.rot = rnd() * 6.283; P.spin = (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.7);
    P.a = 0.2 + rnd() * 0.14; P.seed = rnd(); P.bob = rnd() * 6.283;
    P.gy = groundY(G0.x + P.ox, G0.z + P.oz, ggy);
  }
}
function dust(dt, cam, q, now) {
  const on = st.k === 'dust' && q === 'high' && !st.indoor;
  if (on) {
    riderPos(vB, cam); ggy = vB.y;
    if (nextGust < 0) nextGust = now + 0.5 + rnd() * 2;
    if (now >= nextGust) { spawnGust(vB.x, vB.z); nextGust = now + lerp(GUST.every[0], GUST.every[1], st.i) * (0.6 + 0.8 * rnd()); }
  } else nextGust = -1;
  if (q !== 'high' || st.indoor) for (let g = 0; g < GUST.max; g++) gusts[g].on = false;
  let any = false; for (let g = 0; g < GUST.max; g++) if (gusts[g].on) { any = true; break; }
  if (!any) { if (dustMesh) dustMesh.visible = false; stats.puffs = 0; return; }
  buildDustMesh(); attach(dustMesh);
  const A = dustA.array, B = dustB.array; let n = 0, refresh = (clock * 60) | 0;
  for (let g = 0; g < GUST.max; g++) {
    const G0 = gusts[g];
    if (G0.on) { G0.t += dt; G0.x += G0.vx * dt; G0.z += G0.vz * dt; if (G0.t >= G0.life) G0.on = false; }
    const fade = G0.on ? clamp(G0.t / 1.2, 0, 1) * clamp((G0.life - G0.t) / 1.5, 0, 1) * G0.a : 0;
    for (let p = 0; p < GUST.puffs; p++) {
      const k = g * GUST.puffs + p, P = puff[k], o = k * 4;
      if (fade <= 0) { A[o + 3] = 0; B[o] = 0; continue; }
      const x = G0.x + P.ox, z = G0.z + P.oz;
      if (k === refresh % PMAX) P.gy = groundY(x, z, P.gy);   // the ground under one puff a frame, in turn (W.heightAt is not free on every map)
      P.rot += P.spin * dt; P.bob += dt * 1.3;
      A[o] = x; A[o + 1] = P.gy + P.h + Math.sin(P.bob) * 0.35; A[o + 2] = z; A[o + 3] = P.size * (0.9 + 0.1 * Math.sin(P.bob * 0.7));
      B[o] = P.a * fade; B[o + 1] = P.rot; B[o + 2] = P.seed; B[o + 3] = 0;
      n++;
    }
  }
  dustA.needsUpdate = true; dustB.needsUpdate = true; dustMesh.visible = n > 0; stats.puffs = n;
  const night = clamp(+G.night || 0, 0, 1);
  dustTmp.copy(dustCol).multiplyScalar(1 - 0.72 * night); dustMat.uniforms.uCol.value.copy(dustTmp);
}

// =====================================================================================================================
// the frame
// =====================================================================================================================
function attach(o) { if (G.scene && o.parent !== G.scene) G.scene.add(o); }
function onFrame(dt, cam) {
  dt = +dt || 0; if (dt < 0) dt = 0; if (dt > 0.1) dt = 0.1;
  clock += dt;
  cam = cam || G.cam;
  const q = quality(), now = nowS();
  const me = window.C && window.C.me;
  if (me && st.map && me.map && me.map !== st.map) { resetMap(); st.map = me.map; }
  if (me) st.indoor = isIndoor(st.map);
  if (cam && !cam.parent && cam.updateMatrixWorld) cam.updateMatrixWorld();   // a camera outside the scene: the renderer does the same
  lightning(dt, cam, q, now);
  rings(dt, cam, q, now);
  dust(dt, cam, q, now);
  stats.drawCalls = (boltMesh && boltMesh.visible ? 1 : 0) + (ringMesh && ringMesh.visible ? 1 : 0) + (dustMesh && dustMesh.visible ? 1 : 0);
}

G.weatherHandlers = G.weatherHandlers || [];
G.weatherFrames = G.weatherFrames || [];
G.weatherHandlers.push(onWeather);
G.weatherFrames.push(onFrame);
// first-use shader hitch: js/seasons-ui.js builds these once a rider is in the world and has three compile them, hidden
(G.weatherPrewarm = G.weatherPrewarm || []).push(() => { buildBoltMesh(); buildRingMesh(); buildDustMesh(); return [boltMesh, ringMesh, dustMesh]; });
G.weatherStrikeStats = function () {
  return { drawCalls: stats.drawCalls, bolts: stats.bolts, sheets: stats.sheets, flashes: stats.flashes, thunders: stats.thunders, rings: stats.rings, puffs: stats.puffs,
    waterCells: stats.waterCells, lastBoltDist: stats.lastBoltDist, lastThunderDelay: stats.lastThunderDelay, kind: st.k, indoor: st.indoor, quality: quality() };
};
// for tests: the tuning and the comfort numbers, read-only in spirit
G._weatherStrikeTune = { BOLT, RING, GUST, SOUND, YARD };
})();
