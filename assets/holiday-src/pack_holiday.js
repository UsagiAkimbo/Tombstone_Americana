// Packs a GLB of static, vertex-coloured meshes (one named node per mesh) into a holiday pack's model file:
// quantized u16 positions, u8 sRGB colours, u16 indices, merged into window.HOLIDAY_MODELS so any number of packs can load.
// usage: node pack_holiday.js <in.glb> <out.js> "<header comment>"
const fs = require('fs');
const [, , IN, OUT, HEAD] = process.argv;
const b = fs.readFileSync(IN);
const jl = b.readUInt32LE(12), J = JSON.parse(b.slice(20, 20 + jl).toString());
const bin = b.slice(20 + jl + 8);
const NC = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const CT = { 5121: [Uint8Array, 1], 5123: [Uint16Array, 2], 5125: [Uint32Array, 4], 5126: [Float32Array, 4] };
function acc(i) {
  const a = J.accessors[i], v = J.bufferViews[a.bufferView], [T, es] = CT[a.componentType], n = NC[a.type];
  const off = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || n * es, out = new Float64Array(a.count * n);
  for (let k = 0; k < a.count; k++) for (let c = 0; c < n; c++) {
    const p = off + k * stride + c * es;
    out[k * n + c] = T === Float32Array ? bin.readFloatLE(p) : T === Uint16Array ? bin.readUInt16LE(p) : T === Uint32Array ? bin.readUInt32LE(p) : bin[p];
  }
  const norm = a.normalized ? (T === Uint16Array ? 65535 : T === Uint8Array ? 255 : 1) : 1;
  return { d: norm === 1 ? out : out.map(x => x / norm), n };
}
const b64 = (ta) => Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength).toString('base64');
const toS = (v) => v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
const out = {}; let total = 0;
for (const node of J.nodes) {
  if (node.mesh == null) continue;
  const pr = J.meshes[node.mesh].primitives[0], A = pr.attributes;
  if (!A.COLOR_0) throw new Error(node.name + ' has no vertex colours');
  const P = acc(A.POSITION).d, Cc = acc(A.COLOR_0), I = acc(pr.indices).d;
  const t = node.translation || [0, 0, 0], n = P.length / 3, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { const v = P[i * 3 + c] + t[c]; mn[c] = Math.min(mn[c], v); mx[c] = Math.max(mx[c], v); }
  const q = new Uint16Array(n * 3);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) q[i * 3 + c] = Math.round((P[i * 3 + c] + t[c] - mn[c]) / Math.max(1e-6, mx[c] - mn[c]) * 65535);
  const c8 = new Uint8Array(n * 3);
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) c8[i * 3 + c] = Math.round(Math.min(1, toS(Math.max(0, Cc.d[i * Cc.n + c]))) * 255);
  if (n > 65535) throw new Error(node.name + ' has more than 65535 vertices');
  const idx = Uint16Array.from(I);
  out[node.name] = { mn: mn.map(x => +x.toFixed(4)), mx: mx.map(x => +x.toFixed(4)), pos: b64(q), col: b64(c8), idx: b64(idx), tris: idx.length / 3 };
  total += idx.length / 3;
}
fs.writeFileSync(OUT, (HEAD || '// holiday models') + '\nObject.assign((window.HOLIDAY_MODELS = window.HOLIDAY_MODELS || {}), ' + JSON.stringify(out) + ');\n');
console.log('packed', Object.keys(out).length, 'meshes,', total, 'tris,', fs.statSync(OUT).size, 'bytes');
