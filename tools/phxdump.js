// dumps the built Phoenix group (from phxui.js's jsdom page) to JSON for a Blender preview render
module.exports = function (grp, T, file) {
  const out = { meshes: [], inst: [] };
  grp.updateMatrixWorld(true);
  grp.traverse(o => {
    if (!o.isMesh) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
    const pos = Array.from(g.attributes.position.array, v => Math.round(v * 100) / 100);
    const col = g.attributes.color ? Array.from(g.attributes.color.array, v => Math.round(v * 255)) : null;
    const mc = o.material && o.material.color ? [o.material.color.r, o.material.color.g, o.material.color.b] : [1, 1, 1];
    const em = o.material && (o.material.emissive && o.material.emissive.getHex() > 0 || o.material === undefined) ? 1 : 0;
    const glow = o.material && o.material.emissive ? o.material.emissive.getHex() : 0;
    const tr = o.material && o.material.transparent ? 1 : 0;
    if (o.isInstancedMesh && g.attributes.leaf) {   // 0.51 trees: foliage takes the tree's tint, bark and moss keep their own colour
      const lf = g.attributes.leaf.array, P = g.attributes.position.array, Cc = g.attributes.color.array, parts = [[[], []], [[], []]];
      for (let t = 0; t < lf.length / 3; t++) { const k = lf[t * 3] >= 0.75 ? 0 : 1; for (let j = t * 9; j < t * 9 + 9; j++) { parts[k][0].push(Math.round(P[j] * 100) / 100); parts[k][1].push(Math.round(Cc[j] * 255)); } }
      const m = [], c = [];
      for (let i = 0; i < o.count; i++) { const M = new T.Matrix4(); o.getMatrixAt(i, M); m.push(Array.from(M.elements, v => Math.round(v * 1000) / 1000)); const cc = new T.Color(); o.getColorAt(i, cc); c.push([cc.r, cc.g, cc.b].map(v => Math.round(Math.min(1, v) * 255))); }
      if (parts[0][0].length) out.inst.push({ pos: parts[0][0], col: parts[0][1], mc: [1, 1, 1], glow: 0, m, c, tint2: 1 });
      if (parts[1][0].length) out.inst.push({ pos: parts[1][0], col: parts[1][1], mc: [1, 1, 1], glow: 0, m, c: null });
      return;
    }
    if (o.isInstancedMesh) {
      const m = [], c = [];
      for (let i = 0; i < o.count; i++) { const M = new T.Matrix4(); o.getMatrixAt(i, M); m.push(Array.from(M.elements, v => Math.round(v * 1000) / 1000)); if (o.instanceColor) { const cc = new T.Color(); o.getColorAt(i, cc); c.push([cc.r, cc.g, cc.b].map(v => Math.round(v * 255))); } }
      out.inst.push({ pos, col: o.material && o.material.vertexColors ? col : null, mc, glow, m, c });
    } else out.meshes.push({ pos, col, mc, glow, tr, mw: Array.from(o.matrixWorld.elements) });
  });
  require('fs').writeFileSync(file, JSON.stringify(out));
  return out;
};
