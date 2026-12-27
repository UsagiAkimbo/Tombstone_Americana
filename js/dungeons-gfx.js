// SUNDOWN REACH - 0.53: the capital dungeons in the page. Each is built from its floor plan (shared/dungeons.js) the first
// time a posse goes in: floors, walls wherever an edge opens on nothing, a roof, a stair up, lamps, and the dressing of
// its place: the whitewashed wards and barred cells of the Octagon, the stucco cells of the Calaboose with its lower
// floor under black river water, the hooks, rails and pens of the Killing Floor, the posts, millstones and gears of the
// A Mill white with flour dust, the brick casemates, cannon and moat of Fort Pulaski. One merged mesh per material, four
// lamps per dungeon (they follow the lights setting), no shadows from the roof.
'use strict';
(() => {
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.Builder) return;
const T = THREE, D = WWD, W = WWW;
const CEIL = 10.5;
const THEMES = {
  asylum: { floor: [[0.78, 0.76, 0.72], [0.5, 0.48, 0.46]], wall: [0.82, 0.8, 0.74], trim: [0.36, 0.34, 0.32], roof: [0.5, 0.48, 0.44], lamp: 0xffe8b0, check: true },
  calaboose: { floor: [[0.46, 0.42, 0.36]], wall: [0.72, 0.58, 0.4], trim: [0.3, 0.24, 0.18], roof: [0.3, 0.26, 0.2], lamp: 0xffc070, water: 6 },
  stockyard: { floor: [[0.38, 0.24, 0.18]], wall: [0.5, 0.26, 0.2], trim: [0.24, 0.18, 0.14], roof: [0.2, 0.17, 0.14], lamp: 0xffb060 },
  mill: { floor: [[0.7, 0.66, 0.58]], wall: [0.6, 0.5, 0.38], trim: [0.42, 0.32, 0.22], roof: [0.4, 0.33, 0.24], lamp: 0xffd890, dust: true },
  fort: { floor: [[0.52, 0.32, 0.24]], wall: [0.62, 0.34, 0.24], trim: [0.42, 0.4, 0.36], roof: [0.4, 0.24, 0.18], lamp: 0xffc070, water: 6 },
};
const built = {};
function build(id) {
  built[id] = true;
  const d = D.DUNGEONS[id], th = THEMES[d.theme] || THEMES.fort, rooms = W.ROOMS[id], grp = G.mapGroup(id), r = D.rng(id.length * 977 + 13);
  const Pen = G.Builder.Pen, fl = new Pen(), wl = new Pen(), pr = new Pen(), rf = new G.Builder(), glow = new Pen();
  const C3 = (c, v) => new T.Color(c[0] * v, c[1] * v, c[2] * v);
  const inR = (x, z, m) => W.inRooms(id, x, z, m || 0);
  const waterRoom = th.water != null ? rooms[th.water] : null;
  rooms.forEach((q, qi) => {
    for (let x = q[0]; x < q[2]; x += 2) for (let z = q[1]; z < q[3]; z += 2) {
      const cx = Math.min(x + 1, q[2] - 0.01), cz = Math.min(z + 1, q[3] - 0.01);
      if (rooms.slice(0, qi).some(p => cx > p[0] && cx < p[2] && cz > p[1] && cz < p[3])) continue;
      const pal = th.floor, alt = th.check && ((Math.floor(x / 2) + Math.floor(z / 2)) & 1);
      const v = 0.86 + r() * 0.2; fl.slab(cx, -0.25, cz, Math.min(2, q[2] - x), 0.5, Math.min(2, q[3] - z), C3(pal[alt ? 1 : 0], v * (th.dust ? 1 : 1)));
    }
    const edge = (x0, z0, x1, z1, nx, nz) => {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 3);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
        if (inR(x + nx * 1.2, z + nz * 1.2)) continue;
        const v = 0.85 + r() * 0.15, w_ = len / n + 0.05;
        wl.box(x + nx * 0.6, CEIL / 2 - 0.3, z + nz * 0.6, nx ? 1.2 : w_, CEIL + 0.6, nz ? 1.2 : w_, C3(th.wall, v));
        wl.box(x + nx * 0.05, 0.4, z + nz * 0.05, nx ? 0.25 : w_, 0.8, nz ? 0.25 : w_, C3(th.trim, 1));   // skirting
        wl.box(x, 5.6, z, nx ? 0.3 : w_, 0.28, nz ? 0.3 : w_, C3(th.trim, 1.1));   // a moulding course
        if (i % 4 === 0) { pr.box(x, 2.8, z, 0.62, 5.6, 0.62, C3(th.wall, 0.8)); pr.box(x, 5.95, z, 0.95, 0.45, 0.95, C3(th.trim, 1.15)); pr.box(x, 0.45, z, 0.9, 0.9, 0.9, C3(th.trim, 0.9)); }   // pilasters
        if (d.theme === 'fort' && i % 2 === 0) wl.box(x + nx * 0.02, 3.4, z + nz * 0.02, nx ? 0.2 : w_ * 0.8, 0.5, nz ? 0.2 : w_ * 0.8, C3(th.trim, 1.1));   // arch springers
        if (d.theme === 'mill' && i % 2 === 0) pr.box(x - nx * 0.2, CEIL / 2, z - nz * 0.2, 0.5, CEIL, 0.5, C3(th.trim, 0.9));   // wall posts
        if ((d.theme === 'asylum' || d.theme === 'calaboose') && qi % 2 === 0 && i % 3 === 1) {   // barred cell doors
          const ux = nz ? 1 : 0, uz = nx ? 1 : 0, dx = x - nx * 0.15, dz = z - nz * 0.15;
          pr.box(x - nx * 0.02, 1.6, z - nz * 0.02, nx ? 0.06 : 1.8, 3.2, nz ? 0.06 : 1.8, 0x08080a);
          for (let b = -2; b <= 2; b++) pr.tube([dx + ux * b * 0.35, 0, dz + uz * b * 0.35], [dx + ux * b * 0.35, 3.2, dz + uz * b * 0.35], 0.055, 0.055, 0x6a6a72, 4);
          for (const h of [0.9, 2.3]) pr.box(dx, h, dz, nx ? 0.14 : 1.8, 0.14, nz ? 0.14 : 1.8, 0x5a4438);
          for (const s of [-1.05, 1.05]) pr.box(dx + ux * s, 1.65, dz + uz * s, 0.3, 3.3, 0.3, C3(th.trim, 1));
          pr.box(dx, 3.45, dz, nx ? 0.34 : 2.45, 0.34, nz ? 0.34 : 2.45, C3(th.trim, 1.1));
          pr.box(dx - nx * 0.1 + ux * 0.5, 1.6, dz - nz * 0.1 + uz * 0.5, 0.2, 0.26, 0.2, 0x9a7a40);   // the lock
        }
      }
    };
    edge(q[0], q[1], q[2], q[1], 0, -1); edge(q[0], q[3], q[2], q[3], 0, 1); edge(q[0], q[1], q[0], q[3], -1, 0); edge(q[2], q[1], q[2], q[3], 1, 0);
    rf.box((q[0] + q[2]) / 2, CEIL + 0.4, (q[1] + q[3]) / 2, q[2] - q[0] + 2.4, 0.8, q[3] - q[1] + 2.4, C3(th.roof, 1));
    const area = (q[2] - q[0]) * (q[3] - q[1]);
    // beams across the roof
    if (area > 600) for (let z = q[1] + 6; z < q[3] - 3; z += 8) rf.box((q[0] + q[2]) / 2, CEIL - 0.3, z, q[2] - q[0], 0.6, 0.6, C3(th.trim, 0.8));
  });
  // the stair up and its light
  for (let k = 0; k < 7; k++) { const y = 3.2 - k * 0.45, z = 13 - k * 0.6; pr.box(0, y, z, 6, 0.3, 0.7, C3(th.trim, 1)); pr.box(0, y + 0.13, z - 0.34, 6.05, 0.08, 0.1, 0x8a6a3a); if (k % 2 === 0) for (const s of [-3.05, 3.05]) pr.box(s, y + 0.75, z, 0.16, 1.4, 0.16, 0x3a302a); }
  for (const s of [-3.05, 3.05]) pr.beam([s, 4.65, 13], [s, 1.95, 9.4], 0.16, 0x6a4a30);
  glow.box(d.exit.x, 3, d.exit.z + 3.5, 5, 5, 0.3, 0xffe0a0);
  // dressing per place, inside the rooms only
  const spot = (q, m) => { for (let k = 0; k < 20; k++) { const x = q[0] + m + r() * (q[2] - q[0] - 2 * m), z = q[1] + m + r() * (q[3] - q[1] - 2 * m); if (inR(x, z, 1)) return [x, z]; } return null; };
  const big = rooms.filter((q) => (q[2] - q[0]) * (q[3] - q[1]) > 600);
  // a yawed local frame: P(side, up, forward)
  const fr = (x, z, a) => { const c = Math.cos(a), s = Math.sin(a); return (u, v, f) => [x + c * u + s * f, v, z - s * u + c * f]; };
  if (d.theme === 'asylum') {
    for (const q of big) for (let k = 0; k < 8; k++) {   // iron cots: frame, ticking mattress, pillow, straps
      const p = spot(q, 3); if (!p) continue; const ry = r() < 0.5 ? 0 : Math.PI / 2, P = fr(p[0], p[1], ry);
      pr.box(p[0], 0.45, p[1], 0.98, 0.2, 2.05, 0xd8d0bc, ry); pr.box(p[0], 0.31, p[1], 1.06, 0.1, 2.16, 0x3a3a40, ry); pr.box(...P(0, 0.62, -0.75), 0.7, 0.16, 0.4, 0xece8da, ry); pr.box(...P(0, 0.57, 0.35), 1.04, 0.07, 0.9, 0x6a7a80, ry);
      for (const f of [-1.07, 1.07]) { const h = f < 0 ? 1.15 : 0.8; for (const u of [-0.5, 0, 0.5]) pr.tube(P(u, u ? 0 : 0.35, f), P(u, h, f), 0.04, 0.04, 0x4a4a52, 4); pr.beam(P(-0.52, h, f), P(0.52, h, f), 0.08, 0x4a4a52); }
      pr.box(...P(0, 0.6, -0.15), 1.08, 0.06, 0.12, 0x5a3a22, ry);
    }
    for (const q of big) { const p = spot(q, 6); if (!p) continue; pr.lathe(p[0], 0, p[1], [[1.25, 0], [1.6, 0.95], [1.72, 1.05], [1.5, 1.05], [1.35, 0.75]], 12, 0xb8b2a8, { open: true }); pr.lathe(p[0], 0.7, p[1], [[1.42, 0], [0.01, 0.02]], 12, 0x1a3038); for (const h of [0.25, 0.7]) pr.lathe(p[0], h, p[1], [[1.25 + h * 0.37 + 0.03, 0], [1.25 + h * 0.37 + 0.06, 0.1]], 12, 0x4a4038, { open: true }); }   // tubs
  } else if (d.theme === 'calaboose') {
    for (const q of big) for (let k = 0; k < 6; k++) {   // the stocks and their chains
      const p = spot(q, 3); if (!p) continue; const ry = r() * 3, P = fr(p[0], p[1], ry);
      for (const u of [-0.85, 0.85]) pr.box(...P(u, 0.65, 0), 0.2, 1.3, 0.24, 0x5a4028, ry);
      pr.box(...P(0, 0.72, 0), 1.6, 0.3, 0.14, 0x7a5838, ry); pr.box(...P(0, 1.05, 0), 1.6, 0.3, 0.14, 0x6a4a30, ry);
      for (const u of [-0.45, 0, 0.45]) pr.box(...P(u, 0.89, 0.005), u ? 0.16 : 0.3, u ? 0.14 : 0.26, 0.17, 0x100a08, ry);
      for (let c = 0; c < 6; c++) pr.box(...P(0.95 + c * 0.13, Math.max(0.06, 0.8 - c * 0.17), 0.1 + c * 0.04), 0.16, c % 2 ? 0.14 : 0.05, c % 2 ? 0.05 : 0.14, 0x6a6a70, ry);
      pr.lathe(...P(1.75, 0, 0.35), [[0.2, 0], [0.27, 0.18], [0.12, 0.42]], 6, 0x34343a);
    }
  } else if (d.theme === 'stockyard') {
    for (const q of big) {
      for (let z = q[1] + 6; z < q[3] - 3; z += 8) { pr.box((q[0] + q[2]) / 2, 6.6, z, q[2] - q[0] - 4, 0.2, 0.3, 0x5a5058); for (let x = q[0] + 5; x < q[2] - 4; x += 5) {   // rails, hooks and sides of beef
        const a = r(), P = fr(x, z, a);
        pr.tube([x, 6.6, z], [x, 4.8, z], 0.05, 0.05, 0x8a8a90, 3);
        pr.lathe(x, 3.2, z, [[0.1, 0], [0.38, 0.55], [0.5, 1.35], [0.08, 1.75]], 6, 0x9a3a30, { sz: 0.62, rot: -a, jag: 0.1 });
        pr.box(...P(0, 4.2, 0.3), 0.55, 0.09, 0.06, 0xd8c0a0, a);
        for (const u of [-0.2, 0.2]) pr.tube(P(u, 3.35, 0), P(u * 1.6, 2.7, 0), 0.11, 0.05, 0x8a4034, 3);
      } }
      for (let k = 0; k < 3; k++) { const p = spot(q, 6); if (!p) continue; for (let s = 0; s < 4; s++) { const a = s * Math.PI / 2, cx = p[0] + Math.cos(a) * 2.5, cz = p[1] + Math.sin(a) * 2.5;   // pens of posts and rails
        for (const h of [0.45, 1.0]) pr.box(cx, h, cz, s % 2 ? 5 : 0.12, 0.2, s % 2 ? 0.12 : 5, 0x7a5a3a);
        const e = a + Math.PI / 4; pr.tube([p[0] + Math.cos(e) * 3.54, 0, p[1] + Math.sin(e) * 3.54], [p[0] + Math.cos(e) * 3.54, 1.4, p[1] + Math.sin(e) * 3.54], 0.17, 0.14, 0x5a4028, 6, true); }
        pr.skull(p[0] + 2.5, 1.35, p[1], 0.9, Math.PI / 2); }
    }
  } else if (d.theme === 'mill') {
    for (const q of big) {
      for (let x = q[0] + 6; x < q[2] - 4; x += 10) for (let z = q[1] + 6; z < q[3] - 4; z += 10) if (inR(x, z, 1)) { pr.box(x, CEIL / 2, z, 0.56, CEIL, 0.56, C3(th.trim, 1)); pr.box(x, 0.3, z, 0.82, 0.6, 0.82, 0x8a8074); for (const s of [-1, 1]) pr.beam([x, CEIL - 2, z], [x + s * 1.7, CEIL - 0.3, z], 0.3, C3(th.trim, 0.9)); pr.box(x, 3.2, z, 0.66, 0.2, 0.66, 0x3a3438); }   // posts
      for (let k = 0; k < 3; k++) { const p = spot(q, 6); if (!p) continue;   // millstones, dressed, on their spindles
        pr.lathe(p[0], 0, p[1], [[1.45, 0], [1.45, 0.8]], 12, 0xa8a090); pr.lathe(p[0], 0.86, p[1], [[1.35, 0], [1.4, 0.3], [1.2, 0.42]], 12, 0xc0b8a4);
        for (let a = 0; a < 6; a++) pr.box(p[0] + Math.cos(a) * 0.65, 1.3, p[1] + Math.sin(a) * 0.65, 1.0, 0.04, 0.09, 0x5a5248, -a - 0.3);
        pr.tube([p[0], 1.2, p[1]], [p[0], 3.0, p[1]], 0.16, 0.16, 0x5a4434, 6, true); pr.wheel(p[0], 3.1, p[1] + 0.2, 0.95, 0x8a6a42, 0, 4, 0x6a4a30); }
      for (let k = 0; k < 10; k++) { const p = spot(q, 2); if (!p) continue; const a = r() * 3;   // flour sacks, slumped and tied
        pr.lathe(p[0], 0, p[1], [[0.3, 0], [0.4, 0.25], [0.3, 0.6], [0.09, 0.72], [0.17, 0.86]], 7, k % 3 ? 0xd8ccb0 : 0xc4b490, { jag: 0.1, rot: a, sz: 0.8 }); pr.box(p[0], 0.73, p[1], 0.22, 0.06, 0.2, 0x7a3a28, a); }
    }
  } else if (d.theme === 'fort') {
    for (const q of big) for (let k = 0; k < 4; k++) { const p = spot(q, 4); if (!p) continue; const ry = r() * 6.28, P = fr(p[0], p[1], ry);   // siege guns on their carriages
      for (const u of [-0.55, 0.55]) { pr.box(...P(u, 0.62, -0.15), 0.2, 0.36, 1.9, 0x6a4428, ry); pr.wheel(...P(u * 1.55, 0.6, 0.25), 0.6, 0x8a5a34, ry + Math.PI / 2, 4, 0x3a3034); }
      pr.tube(P(-0.95, 0.6, 0.25), P(0.95, 0.6, 0.25), 0.09, 0.09, 0x2a2628, 5);
      pr.tube(P(0, 1.02, -1.15), P(0, 1.14, 1.75), 0.34, 0.2, 0x3a3c44, 9); pr.tube(P(0, 1.02, -1.4), P(0, 1.02, -1.15), 0.1, 0.34, 0x3a3c44, 9);
      for (const f of [-1.0, -0.2, 1.55]) pr.tube(P(0, 1.08 + f * 0.04, f), P(0, 1.085 + f * 0.04, f + 0.16), 0.36 - (f + 1) * 0.045, 0.36 - (f + 1) * 0.045, 0x6a5a40, 9);
      pr.tube(P(0, 1.14, 1.74), P(0, 1.142, 1.77), 0.13, 0.13, 0x050505, 7, true); }
    for (const q of big) for (let k = 0; k < 6; k++) { const p = spot(q, 2); if (!p) continue; const ball = new T.SphereGeometry(0.2, 6, 4);   // stacked shot
      for (const [u, v, f] of [[-0.2, 0.19, -0.2], [0.2, 0.19, -0.2], [-0.2, 0.19, 0.2], [0.2, 0.19, 0.2], [0, 0.46, 0]]) pr.geo(ball, p[0] + u, v, p[1] + f, 1, 1, 1, 0x34343c); }
  }
  // the black water of the last room (the Calaboose's flooded cells, Fort Pulaski's moat)
  if (waterRoom) {
    const q = waterRoom, g = new T.PlaneGeometry(q[2] - q[0] - 6, 8); g.rotateX(-Math.PI / 2);
    const wm = new T.Mesh(g, new T.MeshPhongMaterial({ color: 0x0a1612, specular: 0x406050, shininess: 60, transparent: true, opacity: 0.9 }));
    wm.position.set((q[0] + q[2]) / 2, 0.06, q[1] + 6); grp.add(wm);
    for (let x = q[0] + 4; x < q[2] - 3; x += 2) { pr.box(x, 0.1, q[1] + 10.3, 1.8, 0.2, 0.5, C3(th.trim, 1)); pr.tube([x + 0.95, 0, q[1] + 10.4], [x + 0.95, 0.7, q[1] + 10.4], 0.14, 0.11, 0x4a382a, 5, true); }
  }
  // lamps along the walls, and four real lights
  for (const q of rooms) { const n = Math.max(1, Math.round((q[2] - q[0] + q[3] - q[1]) / 18)); for (let k = 0; k < n; k++) { const p = spot(q, 0.6); if (!p) continue; pr.tube([p[0], 0, p[1]], [p[0], 2.6, p[1]], 0.09, 0.06, 0x3a343a, 5); pr.box(p[0], 0.08, p[1], 0.5, 0.16, 0.5, 0x2a2a2e); pr.lantern(glow, p[0], 2.95, p[1], 1.3, th.lamp); } }
  const L = [[0, 0], [rooms[2][0] / 2 + rooms[2][2] / 2, -60], [(rooms[4][0] + rooms[4][2]) / 2, -78], [(rooms[6][0] + rooms[6][2]) / 2, -183]];
  for (const [x, z] of L) { const l = new T.PointLight(th.lamp, 24, 46, 2); l.position.set(x, 7, z); grp.add(l); (G.townLights = G.townLights || []).push(l); }
  if (th.dust) { const dm = new G.Builder(); for (let k = 0; k < 160; k++) { const q = rooms[2 + Math.floor(r() * 5)], p = spot(q, 1); if (p) dm.box(p[0], 1 + r() * 7, p[1], 0.06, 0.06, 0.06, 0xfff0d0); } grp.add(dm.mesh(G.glowMat)); }
  const fm = fl.mesh(); fm.receiveShadow = true; grp.add(fm);
  const wm = wl.mesh(); wm.receiveShadow = true; wm.castShadow = true; grp.add(wm);
  const pm = pr.mesh(); pm.receiveShadow = true; pm.castShadow = true; grp.add(pm);
  const rm = rf.mesh(); rm.userData.roof = true; grp.add(rm);
  grp.add(glow.mesh(G.glowMat));
  grp.visible = G.map === id;
  const p = G.preset; if (p) for (const l of G.townLights || []) l.visible = p.lights;
}
G.buildCapitalDungeon = build;
const baseEnsure = G.ensureRegion;
G.ensureRegion = function (map) {
  if (D.CAPITAL_DUNGEONS && D.CAPITAL_DUNGEONS.includes(map) && !built[map]) { try { build(map); } catch (e) { console.error('dungeon ' + map, e); } }
  return baseEnsure ? baseEnsure(map) : undefined;
};
})();
