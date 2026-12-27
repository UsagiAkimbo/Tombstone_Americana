// 0.74 walk-in rooms (node tools/interiorsui.js <project dir> [--walk]): every building shared/indoors.js flagged can be
// walked into. Part 1, on the real collision (shared/): from a point in the street, through the doorway, to talking
// range of each person inside, taking the steps a rider takes. Part 2, in headless Chrome or Edge: nothing drawn crosses
// the doorway of any of them, and a room appears when you come up to it. --walk runs part 1 only.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const base = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const S = require(base + '/shared/sim.js');
for (const f of fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z0-9-]+)/)[1])) require(base + '/shared/' + f + '.js');
const { W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };

const flagged = (W.INTERIOR_NEEDS || []).filter(r => !r.hasRooms), rooms = Object.values(W.WALKINS || {}).flat();
ok(flagged.length && rooms.length === flagged.length, 'every flagged building has a room (' + rooms.length + ' of ' + flagged.length + ')');

// a grid search from the street over everything a rider of radius 0.6 can stand on, then the same way walked with
// W.collide in short steps, refusing any step up that the page would refuse (js/main.js moveSelf)
const STEP = 0.25, RAD = 0.6;
function route(B, start, goal) {
  const x0 = Math.min(B.x0, start[0]) - 6, z0 = Math.min(B.z0, start[1]) - 6, x1 = Math.max(B.x1, start[0]) + 6, z1 = Math.max(B.z1, start[1]) + 6;
  const nx = Math.ceil((x1 - x0) / STEP), nz = Math.ceil((z1 - z0) / STEP), prev = new Int32Array(nx * nz).fill(-1);
  const at = (i) => [x0 + (i % nx) * STEP, z0 + Math.floor(i / nx) * STEP];
  const si = Math.round((start[0] - x0) / STEP) + Math.round((start[1] - z0) / STEP) * nx;
  prev[si] = si; const q = [si];
  for (let h = 0; h < q.length; h++) {
    const i = q[h], [x, z] = at(i);
    if (goal(x, z)) { const out = []; for (let k = i; ; k = prev[k]) { out.push(at(k)); if (k === si) break; } return out.reverse(); }
    const cx = i % nx, cz = Math.floor(i / nx);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const a = cx + dx, b = cz + dz; if (a < 0 || b < 0 || a >= nx || b >= nz) continue;
      const j = a + b * nx; if (prev[j] >= 0) continue;
      const [px, pz] = at(j); if (W.blocked(px, pz, RAD, B.map) || tooHigh(B, ...at(i), px, pz, STEP)) continue;
      prev[j] = i; q.push(j);
    }
  }
  return null;
}
// W.blocked keeps spawns out of a whole building for wide radii only, so 0.6 is the plain walls and furniture
// the page's own rule for a step (js/main.js moveSelf)
function tooHigh(B, x, z, ax, az, d) {
  const up = W.onPorch(B.map, ax, az) || W.insideOf(B.map, ax, az) ? 0.45 : 0;
  return W.heightAt(B.map, ax, az) - W.heightAt(B.map, x, z) > Math.max(up, d * 1.25 + 0.03);
}
function walk(B, way) {
  let [x, z] = way[0];
  for (let i = 1; i < way.length; i++) {
    const [tx, tz] = way[i];
    const [ax, az] = W.collide(B.map, x, z, tx, tz, RAD);
    if (Math.hypot(ax - tx, az - tz) > 0.05) return 'stopped at ' + ax.toFixed(1) + ',' + az.toFixed(1);
    if (tooHigh(B, x, z, ax, az, Math.hypot(tx - x, tz - z))) return 'a step too high at ' + ax.toFixed(1) + ',' + az.toFixed(1);
    x = ax; z = az;
  }
  return null;
}
const bad = [], roomsOk = new Set(); let people = 0, reached = 0, streetTalk = 0;
const lists = {}; for (const id in S.D.REGIONS) lists[id] = S.D.REGIONS[id].buildings;
for (const B of rooms) {
  let good = true;
  for (const p of B.npcs) {
    people++;
    const n = W.NPCS.find(q => q.id === p.id);
    // the street: out past the porch, straight out from the door (a step to the side if a neighbour stands there)
    let start = null;
    for (const off of [0, 1.5, -1.5, 3, -3]) { const s = B.lw(B.door.lx + off, -(0.3 + B.fi + B.flat + B.ramp + 1.5)); if (!W.blocked(s[0], s[1], RAD, B.map)) { start = s; break; } }
    let why = null;
    if (!start) why = 'the street out front is blocked';
    else {
      const way = route(B, start, (x, z) => x > B.inner.x0 && x < B.inner.x1 && z > B.inner.z0 && z < B.inner.z1 && Math.hypot(x - n.x, z - n.z) < 3.5);
      if (!way) why = 'no way from the street to ' + n.id;
      else {
        // it has to go in by the doorway
        const door = way.some(([x, z]) => { const [u, v] = B.local(x, z); return Math.abs(u - B.door.lx) < B.door.w / 2 && v > -0.3 && v < 0.3; });
        why = door ? walk(B, way) : 'got to ' + n.id + ' without going through the door';
      }
    }
    if (!why && W.blocked(n.x, n.z, 0.35, B.map)) why = n.id + ' is buried in a wall or the furniture';
    if (why) { good = false; bad.push(B.id + ' ' + B.kind + ' ' + (B.label || '') + ': ' + why); } else reached++;
    if (Math.hypot(n.x - n.from.x, n.z - n.from.z) <= 10) streetTalk++;
  }
  if (good) roomsOk.add(B.id);
}
// and the way up to each door is straight and clear: nothing (a forge, a stall, a lamp post) stands in front of it
const cluttered = [];
for (const B of rooms) for (let o = 0.1; o < 6; o += 0.25) {
  const [x, z] = B.lw(B.door.lx, -(0.3 + B.fi + o));
  if (W.blocked(x, z, 0.6, B.map)) { cluttered.push(B.id + ' ' + B.kind + ' ' + (B.label || '') + ': blocked ' + o.toFixed(1) + ' out from the door'); break; }
}
for (const b of cluttered.slice(0, 80)) console.log('  ' + b);
ok(!cluttered.length, 'the six yards straight out from every door are clear (' + cluttered.length + ' buildings are not)');
for (const b of bad.slice(0, 40)) console.log('  ' + b);
ok(!bad.length, 'walked from the street through the open door to each person: ' + roomsOk.size + ' of ' + rooms.length + ' buildings, ' + reached + ' of ' + people + ' people');
console.log('     (' + streetTalk + ' of ' + people + ' are also within talking range of the spot they used to stand on)');
ok(rooms.every(B => B.items.filter(i => i.s).length >= 2), 'every room is furnished (' + rooms.reduce((a, B) => a + B.items.length, 0) + ' pieces, ' + new Set(rooms.map(B => B.type)).size + ' kinds of room)');
ok(/<script src="shared\/walkins\.js"><\/script>/.test(fs.readFileSync(path.join(base, 'index.html'), 'utf8')), 'the page loads shared/walkins.js, so solo play matches the server');

(async () => {
  if (!process.argv.includes('--walk')) await page();
  console.log(failed ? failed + ' FAILED' : 'ALL PASS');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

async function page() {
  const { chromium } = require('playwright-core');
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json' };
  const srv = http.createServer((q, r) => {
    const p = path.join(base, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html'));
    if (!p.startsWith(base) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
  });
  const exe = process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/opt/pw-browsers/chromium'].find(f => fs.existsSync(f));
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch({ executablePath: exe, headless: true, args: ['--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 900, height: 600 } }), errs = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' && !/favicon|status of 404/.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/', { waitUntil: 'load' });
  await pg.waitForFunction(() => typeof GFX !== 'undefined' && GFX.scene && GFX.walkins, null, { timeout: 90000 });
  const out = await pg.evaluate(async () => {
    const G = GFX, T = THREE, W = WWW; window.requestAnimationFrame = () => 0;
    await G.walkins.ready;
    const blocked = []; let rays = 0, built = 0, rooms = 0;
    for (const map in W.WALKINS) {
      G.ensureRegion(map);
      const group = G.mapGroup(map); group.updateMatrixWorld(true);
      for (const B of W.WALKINS[map]) {
        rooms++;
        const R = G.walkins.build(B); if (!R) continue; built++;
        R.group.visible = true; R.group.updateMatrixWorld(true);
        const targets = [];
        for (const root of [group, R.group, G.walkins.frames[map]]) if (root) root.traverse(o => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.userData.fill) targets.push(o); });
        const rc = new T.Raycaster(); let hit = 0;
        // rays straight in through the doorway, from the far side of the porch to a stride inside
        for (const fu of [-0.36, -0.18, 0, 0.18, 0.36]) for (const fy of [0.45, 1.3, B.door.h - 0.25]) {
          const u = B.door.lx + fu * B.door.w, out = 0.3 + B.fi + Math.min(3.2, B.flat + 1);
          const a = B.lw(u, -out), z = B.lw(u, 0.9);
          const from = new T.Vector3(a[0], B.floorY + fy, a[1]), dir = new T.Vector3(z[0] - a[0], 0, z[1] - a[1]);
          rc.set(from, dir.clone().normalize()); rc.far = dir.length(); rays++;
          const h = rc.intersectObjects(targets, false)[0];
          if (h) hit++;
        }
        if (hit) blocked.push(B.id + ' ' + B.kind + ' ' + (B.label || '') + ': ' + hit + ' of 15 rays stopped');
      }
    }
    return { blocked, rays, built, rooms };
  });
  for (const s of out.blocked.slice(0, 40)) console.log('  ' + s);
  ok(out.built === out.rooms, 'the page draws a room in every one of them (' + out.built + ' of ' + out.rooms + ')');
  ok(!out.blocked.length, 'nothing drawn crosses a doorway (' + out.rays + ' rays, ' + out.blocked.length + ' buildings blocked)');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 5).join(' | ').slice(0, 800) : ''));
  await b.close(); srv.close();
}
