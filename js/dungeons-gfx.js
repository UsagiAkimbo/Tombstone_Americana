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
  const fl = new G.Builder(), wl = new G.Builder(), pr = new G.Builder(), rf = new G.Builder(), glow = new G.Builder();
  const C3 = (c, v) => new T.Color(c[0] * v, c[1] * v, c[2] * v);
  const inR = (x, z, m) => W.inRooms(id, x, z, m || 0);
  const waterRoom = th.water != null ? rooms[th.water] : null;
  rooms.forEach((q, qi) => {
    for (let x = q[0]; x < q[2]; x += 2) for (let z = q[1]; z < q[3]; z += 2) {
      const cx = Math.min(x + 1, q[2] - 0.01), cz = Math.min(z + 1, q[3] - 0.01);
      if (rooms.slice(0, qi).some(p => cx > p[0] && cx < p[2] && cz > p[1] && cz < p[3])) continue;
      const pal = th.floor, alt = th.check && ((Math.floor(x / 2) + Math.floor(z / 2)) & 1);
      const v = 0.86 + r() * 0.2; fl.box(cx, -0.25, cz, Math.min(2, q[2] - x), 0.5, Math.min(2, q[3] - z), C3(pal[alt ? 1 : 0], v * (th.dust ? 1 : 1)));
    }
    const edge = (x0, z0, x1, z1, nx, nz) => {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 3);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
        if (inR(x + nx * 1.2, z + nz * 1.2)) continue;
        const v = 0.85 + r() * 0.15, w_ = len / n + 0.05;
        wl.box(x + nx * 0.6, CEIL / 2 - 0.3, z + nz * 0.6, nx ? 1.2 : w_, CEIL + 0.6, nz ? 1.2 : w_, C3(th.wall, v));
        wl.box(x + nx * 0.05, 0.4, z + nz * 0.05, nx ? 0.25 : w_, 0.8, nz ? 0.25 : w_, C3(th.trim, 1));   // skirting
        if (d.theme === 'fort' && i % 2 === 0) wl.box(x + nx * 0.02, 3.4, z + nz * 0.02, nx ? 0.2 : w_ * 0.8, 0.5, nz ? 0.2 : w_ * 0.8, C3(th.trim, 1.1));   // arch springers
        if (d.theme === 'mill' && i % 2 === 0) pr.box(x - nx * 0.2, CEIL / 2, z - nz * 0.2, 0.5, CEIL, 0.5, C3(th.trim, 0.9));   // wall posts
        if ((d.theme === 'asylum' || d.theme === 'calaboose') && qi % 2 === 0 && i % 3 === 1) {   // barred cell doors
          for (let b = -2; b <= 2; b++) pr.box(x - nx * 0.15 + (nz ? b * 0.35 : 0), 1.6, z - nz * 0.15 + (nx ? b * 0.35 : 0), 0.08, 3.2, 0.08, 0x2a2a2e);
          pr.box(x - nx * 0.15, 3.2, z - nz * 0.15, nx ? 0.12 : 1.8, 0.12, nz ? 0.12 : 1.8, 0x2a2a2e);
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
  for (let k = 0; k < 7; k++) pr.box(0, 3.2 - k * 0.45, 13 - k * 0.6, 6, 0.3, 0.7, C3(th.trim, 1));
  glow.box(d.exit.x, 3, d.exit.z + 3.5, 5, 5, 0.3, 0xffe0a0);
  // dressing per place, inside the rooms only
  const spot = (q, m) => { for (let k = 0; k < 20; k++) { const x = q[0] + m + r() * (q[2] - q[0] - 2 * m), z = q[1] + m + r() * (q[3] - q[1] - 2 * m); if (inR(x, z, 1)) return [x, z]; } return null; };
  const big = rooms.filter((q) => (q[2] - q[0]) * (q[3] - q[1]) > 600);
  if (d.theme === 'asylum') {
    for (const q of big) for (let k = 0; k < 8; k++) { const p = spot(q, 3); if (!p) continue; const ry = r() < 0.5 ? 0 : Math.PI / 2; pr.box(p[0], 0.45, p[1], 1.0, 0.12, 2.1, 0xe8e4dc, ry); pr.box(p[0], 0.22, p[1], 1.05, 0.44, 2.15, 0x3a3a3e, ry); }   // cots
    for (const q of big) { const p = spot(q, 6); if (p) pr.cyl(p[0], 0.5, p[1], 1.6, 1.0, 0xa09890, 8); }   // tubs
  } else if (d.theme === 'calaboose') {
    for (const q of big) for (let k = 0; k < 6; k++) { const p = spot(q, 3); if (!p) continue; pr.box(p[0], 0.3, p[1], 1.6, 0.6, 0.5, 0x4a3a28, r() * 3); for (let c = 0; c < 4; c++) pr.box(p[0] + c * 0.25, 0.65 + c * 0.05, p[1], 0.1, 0.1, 0.4, 0x2a2a2a); }   // stocks and chains
  } else if (d.theme === 'stockyard') {
    for (const q of big) {
      for (let z = q[1] + 6; z < q[3] - 3; z += 8) { pr.box((q[0] + q[2]) / 2, 6.6, z, q[2] - q[0] - 4, 0.2, 0.2, 0x3a3a3e); for (let x = q[0] + 5; x < q[2] - 4; x += 5) { pr.box(x, 5.6, z, 0.1, 2.0, 0.1, 0x5a5a5e); pr.box(x, 4.0, z, 0.9, 1.6, 0.6, 0x8a3a30, r()); } }   // rails and carcasses
      for (let k = 0; k < 3; k++) { const p = spot(q, 6); if (!p) continue; for (let s = 0; s < 4; s++) { const a = s * Math.PI / 2; pr.box(p[0] + Math.cos(a) * 2.5, 0.6, p[1] + Math.sin(a) * 2.5, s % 2 ? 5 : 0.2, 1.2, s % 2 ? 0.2 : 5, 0x6a5038); } }   // pens
    }
  } else if (d.theme === 'mill') {
    for (const q of big) {
      for (let x = q[0] + 6; x < q[2] - 4; x += 10) for (let z = q[1] + 6; z < q[3] - 4; z += 10) if (inR(x, z, 1)) pr.box(x, CEIL / 2, z, 0.6, CEIL, 0.6, C3(th.trim, 1));   // posts
      for (let k = 0; k < 3; k++) { const p = spot(q, 6); if (!p) continue; pr.cyl(p[0], 0.4, p[1], 1.4, 0.8, 0xa09888, 12); pr.cyl(p[0], 1.0, p[1], 1.4, 0.4, 0xb0a898, 12); }   // millstones
      for (let k = 0; k < 10; k++) { const p = spot(q, 2); if (!p) continue; pr.box(p[0], 0.35, p[1], 0.7, 0.7, 0.5, 0xd8d0c0, r() * 3); }   // flour sacks
    }
  } else if (d.theme === 'fort') {
    for (const q of big) for (let k = 0; k < 4; k++) { const p = spot(q, 4); if (!p) continue; const ry = r() * 6.28; pr.box(p[0], 0.5, p[1], 1.2, 0.6, 2.0, 0x4a3a28, ry); pr.geo(new T.CylinderGeometry(0.25, 0.32, 3, 8).rotateX(Math.PI / 2), p[0], 1.0, p[1], 1, 1, 1, 0x222226, ry); }   // cannon
    for (const q of big) for (let k = 0; k < 6; k++) { const p = spot(q, 2); if (!p) continue; pr.geo(new T.SphereGeometry(0.2, 6, 4), p[0], 0.2, p[1], 1, 1, 1, 0x1a1a1e); }   // shot
  }
  // the black water of the last room (the Calaboose's flooded cells, Fort Pulaski's moat)
  if (waterRoom) {
    const q = waterRoom, g = new T.PlaneGeometry(q[2] - q[0] - 6, 8); g.rotateX(-Math.PI / 2);
    const wm = new T.Mesh(g, new T.MeshPhongMaterial({ color: 0x0a1612, specular: 0x406050, shininess: 60, transparent: true, opacity: 0.9 }));
    wm.position.set((q[0] + q[2]) / 2, 0.06, q[1] + 6); grp.add(wm);
    for (let x = q[0] + 4; x < q[2] - 3; x += 2) pr.box(x, 0.1, q[1] + 10.3, 1.8, 0.2, 0.5, C3(th.trim, 1));
  }
  // lamps along the walls, and four real lights
  for (const q of rooms) { const n = Math.max(1, Math.round((q[2] - q[0] + q[3] - q[1]) / 18)); for (let k = 0; k < n; k++) { const p = spot(q, 0.6); if (!p) continue; pr.box(p[0], 2.6, p[1], 0.1, 0.6, 0.1, 0x2a2a2e); glow.box(p[0], 3.0, p[1], 0.35, 0.45, 0.35, th.lamp); } }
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
