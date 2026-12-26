// Packs wolf.glb into a compact JS payload the game loads with no network request:
// quantized positions (u16), u8 colors, u8 joints/weights, u16 indices, f32 animation keys.
const fs = require('fs');
const [, , IN, OUT] = process.argv;
const b = fs.readFileSync(IN);
const jl = b.readUInt32LE(12), J = JSON.parse(b.slice(20, 20 + jl).toString());
const bin = b.slice(20 + jl + 8);
const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
const CT = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array };
function acc(i) {
  const a = J.accessors[i], v = J.bufferViews[a.bufferView], T = CT[a.componentType], n = NC[a.type];
  const off = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || 0, es = T.BYTES_PER_ELEMENT;
  const out = new T(a.count * n);
  for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) {
    const p = off + (stride ? k * stride : k * n * es) + c * es;
    out[k * n + c] = T === Float32Array ? bin.readFloatLE(p) : T === Uint16Array ? bin.readUInt16LE(p) : T === Uint8Array ? bin[p] : T === Uint32Array ? bin.readUInt32LE(p) : T === Int16Array ? bin.readInt16LE(p) : bin.readInt8(p);
  }
  let norm = a.normalized ? (T === Uint16Array ? 65535 : T === Uint8Array ? 255 : 1) : 1;
  if (norm !== 1) return Float32Array.from(out, x => x / norm);
  return out;
}
const b64 = (ta) => Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength).toString('base64');
const r4 = (a) => a && a.map(x => +x.toFixed(5));

// node list (scene graph minus meshes), parents first
const sc = J.scenes[J.scene || 0], nodes = [], map = new Map(), meshes = [];
(function walk(i, parent) {
  const n = J.nodes[i];
  if (n.mesh != null) { meshes.push({ node: i, parent }); return; }
  const k = nodes.length; map.set(i, k);
  nodes.push({ n: n.name, p: parent, t: r4(n.translation || [0, 0, 0]), r: r4(n.rotation || [0, 0, 0, 1]), s: n.scale ? r4(n.scale) : undefined });
  for (const c of n.children || []) walk(c, k);
})(sc.nodes[0], -1);
const skin = J.skins[0];
const joints = skin.joints.map(i => map.get(i));
const ibm = acc(skin.inverseBindMatrices);

const lods = meshes.map(({ node, parent }) => {
  const m = J.meshes[J.nodes[node].mesh], pr = m.primitives[0], A = pr.attributes;
  const pos = acc(A.POSITION), col = acc(A.COLOR_0), jn = acc(A.JOINTS_0), wt = acc(A.WEIGHTS_0), idx = acc(pr.indices);
  const n = pos.length / 3, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { mn[c] = Math.min(mn[c], pos[i * 3 + c]); mx[c] = Math.max(mx[c], pos[i * 3 + c]); }
  const q = new Uint16Array(n * 3);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) q[i * 3 + c] = Math.round((pos[i * 3 + c] - mn[c]) / (mx[c] - mn[c]) * 65535);
  const cs = NC[J.accessors[A.COLOR_0].type];
  const c8 = new Uint8Array(n * 3); for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) c8[i * 3 + c] = Math.round(Math.min(1, col[i * cs + c]) * 255);
  const j8 = Uint8Array.from(jn);
  const w8 = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    let s = 0; for (let c = 0; c < 4; c++) s += wt[i * 4 + c];
    let acc8 = 0, big = 0;
    for (let c = 0; c < 4; c++) { w8[i * 4 + c] = Math.round(wt[i * 4 + c] / s * 255); acc8 += w8[i * 4 + c]; if (w8[i * 4 + c] > w8[i * 4 + big]) big = c; }
    w8[i * 4 + big] += 255 - acc8;
  }
  const i16 = Uint16Array.from(idx);
  return { name: m.name, parent, n, tris: i16.length / 3, mn: r4(mn), mx: r4(mx), pos: b64(q), col: b64(c8), j: b64(j8), w: b64(w8), idx: b64(i16) };
});

const anims = {};
for (const a of J.animations) {
  const tracks = [];
  for (const ch of a.channels) {
    const s = a.samplers[ch.sampler], bi = map.get(ch.target.node);
    if (bi == null) continue;
    const t = acc(s.input), v = acc(s.output);
    // drop channels that never change (still at rest value)
    const nn = v.length / t.length, rest = ch.target.path === 'rotation' ? nodes[bi].r : ch.target.path === 'translation' ? nodes[bi].t : (nodes[bi].s || [1, 1, 1]);
    let still = true; for (let k = 0; k < v.length && still; k++) if (Math.abs(v[k] - rest[k % nn]) > 1e-4) still = false;
    if (still) continue;
    tracks.push({ b: bi, p: { rotation: 'quaternion', translation: 'position', scale: 'scale' }[ch.target.path], t: b64(Float32Array.from(t)), v: b64(Float32Array.from(v)) });
  }
  anims[a.name] = tracks;
}
const out = { nodes, joints, ibm: b64(Float32Array.from(ibm)), lods, anims };
const js = '// Gray wolf: modelled, rigged and animated in Blender for Sundown Reach. Packed from assets/wolf.glb by pack_wolf.js.\nwindow.WOLF_MODEL = ' + JSON.stringify(out) + ';\n';
fs.writeFileSync(OUT, js);
console.log('wrote', OUT, js.length, 'bytes;', lods.map(l => l.name + ' ' + l.tris + ' tris').join(', '), '; anims', Object.entries(anims).map(([k, v]) => k + ':' + v.length).join(' '));
