// Packs the Blender gear (gear.json from build_gear.py) into js/human/gear.js: per model its bone, the joint it is
// fitted to, quantized positions (u16), normals (i8), swatch UVs (u8), shade and glow (u8), indices (u16), and its
// parts in tier order: p = [vertices, triangles, flags, ...] with flags = class | etch << 3 | mark << 4 | (tier - 1) << 5
// (docs/GEAR_TIERS.md). Etching coordinates are worked out by js/human.js, so they cost no bytes.
// node pack_gear.js IN.json OUT.js
const fs = require('fs');
const [, , IN, OUT] = process.argv;
const G = JSON.parse(fs.readFileSync(IN, 'utf8'));
const b64 = (ta) => Buffer.from(ta.buffer, ta.byteOffset, ta.byteLength).toString('base64');
const out = {};
for (const k in G) {
  const m0 = G[k];
  // weld corners that share position, normal, UV, shade and glow (Blender gives every face its own corners), within a part
  const m = { bone: m0.bone, anchor: m0.anchor, v: [], n: [], uv: [], c: [], e: [], f: [] }, parts = [];
  let v0 = 0, f0 = 0;
  for (const [nv, nf, cls, tier, flags] of m0.parts) {
    const seen = new Map(), remap = [], start = m.v.length;
    for (let i = v0; i < v0 + nv; i++) {
      const v = m0.v[i];
      // (0.73 the welding is a little coarser: a swatch is only 64 px, so UVs to a quarter pixel and shade to 1/24 are plenty)
      const key = [...v.map(x => Math.round(x * 2e4)), ...m0.n[i].map(x => Math.round(x * 8)), ...m0.uv[i].map(x => Math.round(x * 128)), Math.round(m0.c[i] * 12), Math.round(m0.e[i] * 10)].join(',');
      let j = seen.get(key);
      if (j == null) { j = m.v.length; seen.set(key, j); m.v.push(v); m.n.push(m0.n[i]); m.uv.push(m0.uv[i]); m.c.push(m0.c[i]); m.e.push(m0.e[i]); }
      remap[i] = j;
    }
    for (let i = f0; i < f0 + nf; i++) m.f.push(m0.f[i].map(x => remap[x]));
    parts.push(m.v.length - start, nf, cls | flags << 3 | (tier - 1) << 5);
    v0 += nv; f0 += nf;
  }
  const n = m.v.length, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (const v of m.v) for (let c = 0; c < 3; c++) { mn[c] = Math.min(mn[c], v[c]); mx[c] = Math.max(mx[c], v[c]); }
  for (let c = 0; c < 3; c++) if (mx[c] - mn[c] < 1e-5) mx[c] = mn[c] + 1e-3;
  const q = new Uint16Array(n * 3), nn = new Int8Array(n * 3), uv = new Uint8Array(n * 2), ce = new Uint8Array(n * 2);
  m.v.forEach((v, i) => { for (let c = 0; c < 3; c++) q[i * 3 + c] = Math.round((v[c] - mn[c]) / (mx[c] - mn[c]) * 4095) * 16; });   // twelve bits (under 1 mm) pack far smaller
  m.n.forEach((v, i) => { for (let c = 0; c < 3; c++) nn[i * 3 + c] = Math.round(Math.max(-1, Math.min(1, v[c])) * 31) * 4; });
  m.uv.forEach((v, i) => { uv[i * 2] = Math.round(v[0] * 255); uv[i * 2 + 1] = Math.round(v[1] * 255); });   // a swatch is 64 px: a byte is a quarter pixel
  m.c.forEach((v, i) => { ce[i * 2] = Math.round(Math.min(1, v) * 255); ce[i * 2 + 1] = Math.round(Math.min(2, m.e[i]) / 2 * 255); });
  const idx = Uint16Array.from(m.f.flat());
  out[k] = { b: m.bone, a: m.anchor, n, mn: mn.map(x => +x.toFixed(5)), mx: mx.map(x => +x.toFixed(5)), pos: b64(q), nor: b64(nn), uv: b64(uv), ce: b64(ce), idx: b64(idx), p: parts, k: m0.k };
}
const js = '// Sundown Reach gear models (0.60): hats, shoulders, weapons, off-hands, holsters, spurs and neckwear, made in Blender (assets/human-src/build_gear.py), packed by pack_gear.js.\nwindow.HUMAN_GEAR = ' + JSON.stringify(out) + ';\n';
fs.writeFileSync(OUT, js); console.log('wrote', OUT, js.length, 'bytes,', Object.keys(out).length, 'models');
