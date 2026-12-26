// Packs a Blender person (human_<sex>.glb from build_human.py) into js/human/human_<sex>.js, loaded by js/human.js:
// every mesh piece by name (body, head, hair_*, beard_*, geo_*) with quantized positions (u16), normals (i8), atlas UVs
// (u16), joints/weights (u8), indices (u16) and its shape keys as sparse deltas (u16 index + i8 xyz), plus the rig,
// the clips and the joint positions the game uses to fit hats, shoulders and weapons.
// node pack_human.js IN.glb META.json OUT.js SEX
const fs = require('fs');
const [, , IN, META, OUT, SEX] = process.argv;
const meta = JSON.parse(fs.readFileSync(META, 'utf8'));
const b = fs.readFileSync(IN);
const jl = b.readUInt32LE(12), J = JSON.parse(b.slice(20, 20 + jl).toString());
const bin = b.slice(20 + jl + 8);
const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const CT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
function acc(i) {
  const a = J.accessors[i], v = J.bufferViews[a.bufferView], T = CT[a.componentType], n = NC[a.type];
  const out = new Float64Array(a.count * n);
  if (v == null) return out;
  const off = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || 0, es = T.BYTES_PER_ELEMENT;
  for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) {
    const p = off + (stride ? k * stride : k * n * es) + c * es;
    out[k * n + c] = T === Float32Array ? bin.readFloatLE(p) : T === Uint16Array ? bin.readUInt16LE(p) : T === Uint8Array ? bin[p] : T === Uint32Array ? bin.readUInt32LE(p) : T === Int16Array ? bin.readInt16LE(p) : bin.readInt8(p);
  }
  const norm = a.normalized ? (T === Uint16Array ? 65535 : T === Uint8Array ? 255 : T === Int8Array ? 127 : T === Int16Array ? 32767 : 1) : 1;
  if (norm !== 1) for (let k = 0; k < out.length; k++) out[k] /= norm;
  return out;
}
const b64 = (ta) => Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength).toString('base64');
const r5 = (a) => a && a.map(x => +(+x).toFixed(5));

// the rig: every non-mesh node under the scene root, parents first
const sc = J.scenes[J.scene || 0], nodes = [], map = new Map(), meshes = [];
function walk(i, parent) {
  const n = J.nodes[i];
  if (n.mesh != null) { meshes.push({ node: i }); return; }
  const k = nodes.length; map.set(i, k);
  nodes.push({ n: n.name, p: parent, t: r5(n.translation || [0, 0, 0]), r: r5(n.rotation || [0, 0, 0, 1]), s: n.scale ? r5(n.scale) : undefined });
  for (const c of n.children || []) walk(c, k);
}
for (const r of sc.nodes) walk(r, -1);
const skin = J.skins[0];
const joints = skin.joints.map(i => map.get(i));
const ibm = acc(skin.inverseBindMatrices);
const morphNames = (J.meshes[0].extras && J.meshes[0].extras.targetNames) || [];

const parts = {};
let totalTris = 0;
for (const { node } of meshes) {
  const m = J.meshes[J.nodes[node].mesh], pr = m.primitives[0], A = pr.attributes;
  const pos = acc(A.POSITION), nor = acc(A.NORMAL), uv = acc(A.TEXCOORD_0), jn = acc(A.JOINTS_0), wt = acc(A.WEIGHTS_0), idx = acc(pr.indices);
  const n = pos.length / 3, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { mn[c] = Math.min(mn[c], pos[i * 3 + c]); mx[c] = Math.max(mx[c], pos[i * 3 + c]); }
  for (let c = 0; c < 3; c++) if (mx[c] - mn[c] < 1e-6) mx[c] = mn[c] + 1e-3;
  const q = new Uint16Array(n * 3);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) q[i * 3 + c] = Math.round((pos[i * 3 + c] - mn[c]) / (mx[c] - mn[c]) * 65535);
  const n8 = new Int8Array(n * 3); for (let i = 0; i < n * 3; i++) n8[i] = Math.round(Math.max(-1, Math.min(1, nor[i])) * 127);
  const u16 = new Uint16Array(n * 2); for (let i = 0; i < n * 2; i++) u16[i] = Math.round(Math.max(0, Math.min(1, uv[i])) * 65535);
  const j8 = Uint8Array.from(jn);
  const w8 = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    let s = 0; for (let c = 0; c < 4; c++) s += wt[i * 4 + c];
    let a8 = 0, big = 0;
    for (let c = 0; c < 4; c++) { w8[i * 4 + c] = Math.round(wt[i * 4 + c] / (s || 1) * 255); a8 += w8[i * 4 + c]; if (w8[i * 4 + c] > w8[i * 4 + big]) big = c; }
    w8[i * 4 + big] += 255 - a8;
  }
  // shape keys: only the vertices each key moves, as i8 deltas in units of 0.5 mm
  const morphs = {};
  (pr.targets || []).forEach((tg, ti) => {
    const d = acc(tg.POSITION), ids = [], dl = [];
    for (let i = 0; i < n; i++) {
      const dx = d[i * 3], dy = d[i * 3 + 1], dz = d[i * 3 + 2];
      if (Math.abs(dx) + Math.abs(dy) + Math.abs(dz) < 2e-4) continue;
      ids.push(i); dl.push(...[dx, dy, dz].map(v => Math.max(-127, Math.min(127, Math.round(v / 0.0005)))));
    }
    if (ids.length) morphs[morphNames[ti] || 'm' + ti] = { i: b64(Uint16Array.from(ids)), d: b64(Int8Array.from(dl)) };
  });
  const tris = idx.length / 3; totalTris += tris;
  parts[m.name] = { n, tris, mn: r5(mn), mx: r5(mx), pos: b64(q), nor: b64(n8), uv: b64(u16), j: b64(j8), w: b64(w8), idx: b64(Uint16Array.from(idx)), mo: morphs };
}

const anims = {};
for (const a of J.animations || []) {
  const tracks = [];
  for (const ch of a.channels) {
    const s = a.samplers[ch.sampler], bi = map.get(ch.target.node);
    if (bi == null) continue;
    const t = acc(s.input), v = acc(s.output);
    const nn = v.length / t.length, rest = ch.target.path === 'rotation' ? nodes[bi].r : ch.target.path === 'translation' ? nodes[bi].t : (nodes[bi].s || [1, 1, 1]);
    let still = true; for (let k = 0; k < v.length && still; k++) if (Math.abs(v[k] - rest[k % nn]) > 1e-4) still = false;
    if (still) continue;
    tracks.push({ b: bi, p: { rotation: 'quaternion', translation: 'position', scale: 'scale' }[ch.target.path], t: b64(Float32Array.from(t)), v: b64(Float32Array.from(v)) });
  }
  anims[a.name] = tracks;
}
// joint positions in the game's frame (Blender x, y, z -> game x, z, -y)
const toGame = (p) => r5([p[0], p[2], -p[1]]);
const jointsAt = {}; for (const k in meta.joints) jointsAt[k] = toGame(meta.joints[k]);
const out = { sex: SEX, h: +meta.height.toFixed(3), head: { cy: -meta.head[1], z0: meta.head[2], z1: meta.head[3] }, at: jointsAt, reg: meta.reg, wrap: meta.wrap,
  nodes, joints, ibm: b64(Float32Array.from(ibm)), morphs: morphNames, parts, anims };
const js = '// The ' + (SEX === 'm' ? 'man' : 'woman') + ' of Sundown Reach: modelled, rigged, unwrapped and animated in Blender (assets/human-src/build_human.py), packed by pack_human.js.\n' +
  '(window.HUMAN = window.HUMAN || {})[' + JSON.stringify(SEX) + '] = ' + JSON.stringify(out) + ';\nif (window.HUMAN_READY) window.HUMAN_READY(' + JSON.stringify(SEX) + ');\n';
fs.writeFileSync(OUT, js);
console.log('wrote', OUT, js.length, 'bytes;', Object.keys(parts).length, 'pieces,', totalTris, 'tris in all; clips', Object.entries(anims).map(([k, v]) => k + ':' + v.length).join(' '), '; morphs', morphNames.join(','));
