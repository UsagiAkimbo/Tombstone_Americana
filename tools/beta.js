// 0.70.1 beta server work (node): creatures far from every rider rest, snapshots carry only what changed, townsfolk
// checks look at one place, and the real server speaks compressed websockets and saves in the background.
const base = require('path').resolve(process.argv[2] || '.');   // a relative path works too (npm test passes .)
const S = require(base + '/shared/sim.js'); const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), http = require('http'), crypto = require('crypto');
const files = fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z0-9-]+)/)[1]);
for (const f of files) require(base + '/shared/' + f + '.js');
const H = require(base + '/shared/host.js');
const { World, D } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };

// ---- creatures rest when nobody is near ----
{
  const w = new World({ seed: 3, online: true }); const host = new H.Host(w);
  const ch = w.newChar('warden', 'Rester', 'frontiersman', 'union'); const id = host.join(ch); const p = w.ents.get(id);
  p.x = 0; p.z = 120;
  for (let i = 0; i < 20; i++) host.step(1 / 30);
  const mobs = [...w.ents.values()].filter(e => e.kind === 'mob' && !e.dead);
  const far = mobs.find(e => e.map !== 'zone'), near = mobs.find(e => e.map === 'zone' && Math.hypot(e.x - p.x, e.z - p.z) < 150 && !(e.def && (e.def.boss || e.def.wboss)));
  ok(far && w.asleep(far), 'a creature in another zone with nobody there rests');
  ok(near && !w.asleep(near), 'a creature within 200 yards of a rider is awake');
  const boss = mobs.find(e => e.def && e.def.wboss);
  ok(!boss || !w.asleep(boss), 'world bosses never rest');
  if (far) { far.threat.set(p.id, 5); ok(!w.asleep(far), 'nor does a creature with anyone on its threat list'); far.threat.clear(); }
  let thought = 0; const mt = w.mobThink.bind(w); w.mobThink = (e, dt) => { thought++; return mt(e, dt); };
  host.step(1 / 30);
  ok(thought > 0 && thought < mobs.length / 3, 'one tick thinks for ' + thought + ' of ' + mobs.length + ' creatures');
  const pet = { kind: 'mob', owner: p.id, map: 'nowhere', inst: 0, x: 9e3, z: 9e3, threat: new Map(), def: {} };
  ok(!w.asleep(pet), 'a rider\'s pet never rests');
  // townsfolk of a place
  const npcs = w.npcsAt(p);
  ok(npcs.length > 5 && npcs.every(e => e.kind === 'npc' && e.map === p.map), 'the townsfolk of the rider\'s place are filed together (' + npcs.length + ')');
  const all = [...w.ents.values()].filter(e => e.kind === 'npc' && e.map === p.map && (e.inst || 0) === 0).length;
  ok(npcs.length === all, 'and none are missed');
  // snapshots: only what changed
  const c = host.clients.get(id);
  const m1 = host.build(id); host.step(1 / 30); const m2 = host.build(id);
  ok(m1.ents.length > 10, 'the first snapshot carries everything in view (' + m1.ents.length + ')');
  ok(m2.ents.length < m1.ents.length && m2.ents.some(o => o.i === id), 'the next carries only what changed (' + m2.ents.length + '), and always the rider');
  const still = m1.ents.find(o => o.i !== id && !m2.ents.some(q => q.i === o.i));
  ok(still && c.seen.has(still.i), 'an unchanged creature stays known to the page without being sent again');
  const tgt = w.ents.get(still.i); tgt.x += 3; host.step(1 / 30);
  const m3 = host.build(id); ok(m3.ents.some(o => o.i === still.i && Math.abs(o.x - tgt.x) < 0.02), 'it is sent again once it changes');
  // the sheet: worked out on action or every 0.3 s
  host.step(1 / 30); const m4 = host.build(id); host.step(1 / 30); host.build(id);
  for (let i = 0; i < 12; i++) host.step(1 / 30);
  ok(c.meCheckT !== undefined, 'the rider\'s sheet is checked on a timer');
  host.command(id, { c: 'emote', e: 'wave' }, 0.1); ok(c.dirty, 'and straight after anything the rider does');
}

// ---- what the page builds from only-changed snapshots matches a full one (main.js keeps unchanged entities) ----
{
  const w = new World({ seed: 5, online: true }); const host = new H.Host(w);
  const mk = (n) => { const ch = w.newChar('gunslinger', n, 'frontiersman', 'union'); const id = host.join(ch); const p = w.ents.get(id); p.x = 10; p.z = 110; return id; };
  const A = mk('Oldtimer'); const view = new Map();
  const apply = (m) => { if (m.gone) for (const id of m.gone) view.delete(id); for (const o of m.ents) view.set(o.i, o); };
  for (let k = 0; k < 600; k++) { host.step(1 / 30); const pa = w.ents.get(A); if (k % 30 === 0) { const t = k / 90; pa.x = 10 + Math.cos(t) * 60; pa.z = 110 + Math.sin(t) * 60; } if (k % 3 === 0) apply(host.build(A)); }
  const B = mk('Newcomer'); const pb = w.ents.get(B), pa = w.ents.get(A); pb.x = pa.x; pb.z = pa.z; pb.map = pa.map; pb.inst = pa.inst;
  host.step(1 / 30); apply(host.build(A)); const full = host.build(B);
  const strip = (o) => { const c = Object.assign({}, o); delete c.a; c.f = (c.f || 0) & ~256; return JSON.stringify(c); };
  const fullMap = new Map(full.ents.filter(o => o.i !== A && o.i !== B).map(o => [o.i, strip(o)]));
  let same = 0, diff = 0, missing = 0, extra = 0;
  for (const [i, o] of fullMap) { const v = view.get(i); if (!v) missing++; else if (strip(v) === o) same++; else diff++; }
  for (const i of view.keys()) if (i !== A && i !== B && !fullMap.has(i)) extra++;
  ok(fullMap.size > 10 && same === fullMap.size && !missing && !extra, 'after 20 seconds of riding, the page\'s picture from only-changed snapshots matches a fresh full one (' + same + ' same, ' + diff + ' different, ' + missing + ' missing, ' + extra + ' left over)');
}

// ---- the real server: compression, saves ----
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tsbeta-'));
const port = 20000 + Math.floor(Math.random() * 20000);
// 0.70.3: this test rides with rider keys (REQUIRE_LOGIN=0, still a supported setting); tools/beta3.js covers accounts
const srv = cp.spawn(process.execPath, [path.join(base, 'server/server.js')], { env: Object.assign({}, process.env, { PORT: String(port), DATA_DIR: tmp, SERVE_STATIC: '0', NET_STATS: '0', REQUIRE_LOGIN: '0' }), stdio: ['ignore', 'pipe', 'pipe'] });
let log = ''; srv.stdout.on('data', d => log += d); srv.stderr.on('data', d => log += d);
const wait = (ms) => new Promise(r => setTimeout(r, ms));
function handshake(ext) {
  return new Promise((res) => {
    const key = crypto.randomBytes(16).toString('base64');
    const req = http.request({ host: '127.0.0.1', port, path: '/ws', headers: Object.assign({ Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Version': '13', 'Sec-WebSocket-Key': key }, ext ? { 'Sec-WebSocket-Extensions': ext } : {}) });
    req.on('upgrade', (r, sock) => { res(r.headers['sec-websocket-extensions'] || ''); sock.destroy(); });
    req.on('error', () => res(null)); req.end();
  });
}
(async () => {
  for (let i = 0; i < 100 && !/server on port/.test(log); i++) await wait(200);
  ok(/server on port/.test(log), 'the server starts');
  const e1 = await handshake('permessage-deflate; client_max_window_bits');
  ok(/permessage-deflate/.test(e1) && /server_no_context_takeover/.test(e1) && /client_no_context_takeover/.test(e1), 'a browser that offers compression gets it, one message at a time');
  const e2 = await handshake(null); ok(e2 === '', 'a client that offers none gets plain messages');
  const e3 = await handshake('permessage-deflate; server_max_window_bits=10'); ok(e3 === '', 'an offer the server can\'t keep is turned down, not half kept');
  if (typeof WebSocket === 'undefined') { ok(true, '(this node has no WebSocket client; skipping the play check)'); }
  else {
    const ws = new WebSocket('ws://127.0.0.1:' + port + '/ws'); let joined = null, snaps = 0, bytes = 0, token = '';
    ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.t === 'joined') { joined = m.you; token = m.token; } else if (m.t === 's') { snaps++; bytes += ev.data.length; } };
    ws.onopen = () => ws.send(JSON.stringify({ c: 'join', token: '', name: 'Betarider', cls: 'warden', race: 'frontiersman', side: 'union', v: D.VERSION }));
    for (let i = 0; i < 50 && snaps < 10; i++) await wait(100);
    ok(joined && snaps >= 10, 'a rider joins and gets snapshots (' + snaps + ', ' + Math.round(bytes / 1024) + ' KB once opened)');
    ws.send(JSON.stringify({ c: 'say', txt: 'x'.repeat(900) })); await wait(200);
    ok(ws.readyState === 1, 'a long message from the page, compressed by the browser, is read');
    ws.close(); await wait(800);
    const h = crypto.createHash('sha256').update(token).digest('hex').slice(0, 40);
    const f = path.join(tmp, 'chars', h + '.json');
    ok(fs.existsSync(f) && JSON.parse(fs.readFileSync(f, 'utf8')).some(c => c.name === 'Betarider'), 'leaving saves the rider in the background');
    ok(!fs.readdirSync(path.join(tmp, 'chars')).some(n => /\.tmp/.test(n)), 'and no half-written side file is left');
  }
  srv.kill('SIGTERM'); await wait(800);
  ok(fs.existsSync(path.join(tmp, 'world.json')) && fs.existsSync(path.join(tmp, 'names.json')), 'shutting down writes the world and the names at once');
  ok(!/save failed|tick error|snapshot error/.test(log), 'no save, tick or snapshot errors');
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
})();
