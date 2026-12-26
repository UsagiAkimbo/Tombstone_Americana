// TOMBSTONE: AMERICANA - 0.70: the Red Widow wears her black hourglass on her red abdomen, and Quetzalcoatl a crest and a
// ruff of green and gold feathers. Loaded after js/beasts.js, which builds the animals, so this wraps its models.
'use strict';
(() => {
const D = WWD;
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.makeModel) return;
const T = THREE;
const baseModel = G.makeModel;
G.makeModel = function (info) {
  const L = (c, e) => new T.MeshLambertMaterial(Object.assign({ color: c }, e ? { emissive: e } : {}));
  const m = baseModel(info), d = info && (info.k === 'm' || info.k === undefined) ? D.MOBS[info.ty] : null;
  if (!m || !d || !m.userData.species || m.userData.beastWait) return m;
  const body = m.userData.body || m;
  if (d.hourglass && m.userData.species === 'spider') {
    // the black hourglass on top of her red abdomen (model units: the abdomen's top is about 0.95 high at 0.42 behind the waist)
    const hg = new T.Group(), mat = L(0x050505);
    for (const s of [-1, 1]) { const c = new T.Mesh(new T.ConeGeometry(0.09, 0.16, 3), mat); c.position.set(0, 0, s * 0.08); c.rotation.x = s * Math.PI / 2; hg.add(c); }
    hg.scale.set(1, 0.25, 1); hg.position.set(0, 0.96, -0.42); body.add(hg);
  }
  if (d.feathered && m.userData.species === 'serpent') {
    // a crest and a ruff of green and gold feathers, on the head and the first coils so they move with him
    m.updateMatrixWorld(true);
    let head = null, s2 = null; m.traverse(o => { if (o.name === 'head') head = o; if (o.name === 'seg2') s2 = o; });
    const fan = (bone, at, n, spread, len, cols) => {
      if (!bone) return; const wp = new T.Vector3(), q = new T.Quaternion(); bone.getWorldQuaternion(q); const qi = q.clone().invert();
      for (let k = 0; k < n; k++) {
        const a = (k / (n - 1) - 0.5) * spread, f = new T.Mesh(new T.ConeGeometry(0.06, len, 4), L(cols[k % cols.length], k % 2 ? 0x1a1000 : 0x002a10));
        wp.set(at[0] + Math.sin(a) * 0.2, at[1], at[2] - 0.1); m.localToWorld(wp); bone.worldToLocal(wp); f.position.copy(wp);
        const dir = new T.Vector3(Math.sin(a), Math.cos(a) * 0.9, -0.45).normalize().applyQuaternion(m.quaternion).applyQuaternion(qi);
        f.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir); f.scale.set(1, 1, 0.4); bone.add(f);
      }
    };
    fan(head, [0, 1.32, 1.5], 9, 2.2, 0.7, [0x2a9a5a, 0xd8b040, 0x3aaa7a]);
    fan(s2, [0, 1.0, 0.9], 11, 2.8, 0.9, [0x2a8a4a, 0xc8a030]);
  }
  return m;
};
})();
