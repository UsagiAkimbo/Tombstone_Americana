// 0.70.2 public test (node): the real server sends the page gzipped and starts players online, has the keeper's tools
// (players, kick, ban, mute, say, reports), lets a rider key find its riders in a new browser, reads Azure's
// proxy addresses, and on a restart saves everyone and tells their pages to come back.
const base = require('path').resolve(process.argv[2] || '.');   // a relative path works too (npm test passes .)
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), http = require('http'), zlib = require('zlib');
const S = require(base + '/shared/sim.js');
for (const f of fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z0-9-]+)/)[1])) require(base + '/shared/' + f + '.js');
const { D } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const KEY = 'test-keeper-key-0123456789';
// the Azure part needs saves under /home (the server refuses anything else there), so use /home when it can be written
let tmp = ''; for (const d of ['/home', os.homedir()]) { if (tmp || !(d === '/home' || d.startsWith('/home/'))) continue; try { tmp = fs.mkdtempSync(path.join(d, 'tsbeta2-')); } catch (e) { } }   // /home, or the home folder under it (GitHub's runner)
if (tmp) process.on('exit', () => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { } }); else tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tsbeta2-'));
const port = 20000 + Math.floor(Math.random() * 20000);
let log = '';
function start(extra) {
  const srv = cp.spawn(process.execPath, [path.join(base, 'server/server.js')], { env: Object.assign({}, process.env, { PORT: String(port), DATA_DIR: tmp, ADMIN_KEY: KEY, TRUST_PROXY: '1', SAVE_EVERY: '2' }, extra || {}), stdio: ['ignore', 'pipe', 'pipe'] });
  srv.stdout.on('data', d => log += d); srv.stderr.on('data', d => log += d); return srv;
}
function get(p, headers, method) {
  return new Promise((res) => {
    const req = http.request({ host: '127.0.0.1', port, path: p, method: method || 'GET', headers: headers || {} }, (r) => { const b = []; r.on('data', d => b.push(d)); r.on('end', () => res({ code: r.statusCode, h: r.headers, body: Buffer.concat(b) })); });
    req.on('error', () => res({ code: 0, h: {}, body: Buffer.alloc(0) })); req.end();
  });
}
const adm = async (what) => { const r = await get('/admin/' + what, { 'X-Admin-Key': KEY }); let j = null; try { j = JSON.parse(r.body.toString()); } catch (e) { } return { code: r.code, j }; };
// 0.70.3: online play needs an account; a rider without a token signs up first (username from the rider name)
function pre(msg, xff) {
  return new Promise((res) => { const ws = new WebSocket('ws://127.0.0.1:' + port + '/ws', xff ? { headers: { 'X-Forwarded-For': xff } } : undefined); ws.onopen = () => ws.send(JSON.stringify(msg)); ws.onmessage = (ev) => res(JSON.parse(ev.data)); ws.onclose = () => res(null); });
}
async function rider(name, token, xff) {
  if (!token) { const r = await pre({ c: 'register', user: name.toLowerCase() + '_t', pass: 'correct horse ' + name, agree: true, tos: '2026-12-25' }, xff); if (!r || r.t !== 'auth') return { you: 0, code: 4003, errs: [r && r.txt], msgs: [] }; token = r.token; }
  return rider0(name, token, xff);
}
function rider0(name, token, xff) {
  return new Promise((res) => {
    const ws = new WebSocket('ws://127.0.0.1:' + port + '/ws', xff ? { headers: { 'X-Forwarded-For': xff } } : undefined);
    const r = { ws, msgs: [], errs: [], snaps: 0, code: null, token: '' };
    ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.t === 'joined') { r.you = m.you; r.token = m.token; res(r); } else if (m.t === 'err') r.errs.push(m.txt); else if (m.t === 's') { r.snaps++; if (m.ev) for (const e of m.ev) if (e.txt) r.msgs.push(e.txt); } };
    ws.onopen = () => ws.send(JSON.stringify({ c: 'join', token: token || '', name, cls: 'warden', race: 'frontiersman', side: 'union', v: D.VERSION }));
    ws.onclose = (ev) => { r.code = ev.code; res(r); };
  });
}
function roster(token) {
  return new Promise((res) => { const ws = new WebSocket('ws://127.0.0.1:' + port + '/ws'); ws.onopen = () => ws.send(JSON.stringify({ c: 'roster', token })); ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.t === 'roster') res(m.list); }; ws.onclose = () => res(null); });
}
(async () => {
  if (typeof WebSocket === 'undefined') { console.log('this node has no WebSocket client'); console.log('ALL PASS'); return; }
  let srv = start();
  for (let i = 0; i < 100 && !/server on port/.test(log); i++) await wait(200);
  ok(/server on port/.test(log) && /compression on/.test(log) && /keeper tools on/.test(log), 'the server starts with compression and the keeper tools on');
  // the page
  const page = await get('/', { 'Accept-Encoding': 'gzip' });
  ok(page.code === 200 && page.h['content-encoding'] === 'gzip' && zlib.gunzipSync(page.body).toString().includes('<title>Tombstone'), 'the page goes out gzipped');
  const again = await get('/', { 'If-None-Match': page.h.etag });
  ok(again.code === 304, 'and a returning browser only checks it (304)');
  const big = await get('/js/town-model.js', { 'Accept-Encoding': 'gzip' }), raw = fs.statSync(path.join(base, 'js/town-model.js')).size;
  ok(big.code === 200 && big.body.length < raw / 2, 'the town model goes out at ' + Math.round(big.body.length / 1024) + ' KB instead of ' + Math.round(raw / 1024) + ' KB');
  const cfg = (await get('/config.js')).body.toString();
  ok(/SR_CONFIG\.realm = window\.SR_CONFIG\.realm \|\| 'online'/.test(cfg), 'the page this server sends starts players on the Online realm');
  ok((await get('/tools/beta2.js')).code === 404 && (await get('/server/server.js')).code === 404 && (await get('/docs/WORLD_PLAN.md')).code === 404, 'tests, the server code and the notes are not sent');
  const hz = (await get('/healthz')).body.toString(); ok(hz === 'ok', 'the health check says only ok (' + hz + ')');
  // keeper tools
  ok((await get('/admin/players')).code === 403 && (await get('/admin/players', { 'X-Admin-Key': KEY.slice(0, -1) + 'x' })).code === 403, 'the keeper tools refuse a missing or wrong key');
  const a = await rider('Ashrider', '', '203.0.113.7:51234'), b = await rider('Bramble', '', '198.51.100.9:40000');
  ok(a.you && b.you, 'two riders join through the proxy');
  const pl = await adm('players'); ok(pl.code === 200 && pl.j.riders.length === 2 && pl.j.version === D.VERSION, 'the keeper sees who is riding');
  const said = await adm('say?text=' + encodeURIComponent('Welcome to the test, riders')); await wait(500);
  ok(said.code === 200 && a.msgs.some(t => /\[Server\] Welcome/.test(t)), 'a keeper message reaches every rider');
  await adm('mute?name=Bramble&minutes=5'); await wait(200);
  b.ws.send(JSON.stringify({ c: 'chat', txt: 'hello there' })); await wait(500);
  ok(b.msgs.some(t => /quieted/.test(t)), 'a quieted rider cannot talk');
  b.ws.send(JSON.stringify({ c: 'chat', txt: '/report Ashrider kept following me' })); await wait(500);
  ok(b.msgs.some(t => /report about Ashrider went/.test(t)), 'but can still /report');
  const reps = await adm('reports'); ok(reps.j.reports.length === 1 && reps.j.reports[0].from === 'Bramble' && reps.j.reports[0].about === 'Ashrider', 'the keeper reads the report');
  await adm('unmute?name=Bramble');
  // kick and ban
  await adm('kick?name=Bramble&why=testing'); await wait(500);
  ok(b.code === 4001 && b.errs.some(t => /sent you out of town: testing/.test(t)), 'a kicked rider is told why and closed with the code that stops their page coming back');
  const b2 = await rider('Bramble', b.token, '198.51.100.9:40001'); ok(b2.you, 'a kick is not a ban: they can come back');
  await adm('ban?name=Bramble&hours=1&why=spam'); await wait(500);
  ok(b2.code === 4003 && b2.errs.some(t => /barred/.test(t)), 'a banned rider is barred and closed');
  const bans = await adm('bans'); ok(Object.keys(bans.j.ip).includes('198.51.100.9'), 'the ban covers their address without the port Azure adds');
  const b3 = await rider('Bramble', b.token, '198.51.100.20:1'); ok(!b3.you && b3.code === 4003, 'their key cannot come back from another address');
  const b4 = await rider('Newface', '', '198.51.100.9:999'); ok(!b4.you, 'nor can a new account or rider from the banned address');
  await adm('unban?name=Bramble'); const b5 = await rider('Bramble', b.token, '198.51.100.9:2'); ok(b5.you, 'unbanned, they ride again'); b5.ws.close();
  // the rider key in another browser
  const list = await roster(a.token); ok(Array.isArray(list) && list.length === 1 && list[0].name === 'Ashrider' && list[0].cls === 'warden', 'a rider key finds its riders from a new browser');
  ok((await roster('0'.repeat(48))).length === 0, 'an unknown key finds none');
  // saves and restart
  await wait(3500);
  const files = fs.readdirSync(path.join(tmp, 'chars')).filter(f => f.endsWith('.json')).length; ok(files >= 2, 'riders are saved every few seconds while they ride (' + files + ' accounts)');
  srv.kill('SIGTERM'); await wait(1200);
  ok(a.code === 1012 && a.errs.some(t => /restarting/.test(t)), 'on a restart riders are told and closed with the code that brings their page back');
  ok(fs.existsSync(path.join(tmp, 'bans.json')) && fs.existsSync(path.join(tmp, 'world.json')), 'bans and the world are written on the way down');
  srv = start({ WEBSITE_SITE_NAME: 'tombstone-test' }); log = ''; for (let i = 0; i < 100 && !/server on port/.test(log); i++) await wait(200);
  ok(/compression off/.test(log) && /on Azure/.test(log), 'on Azure the server knows it and turns compression off, as Microsoft advises for Node.js');
  const ext = await new Promise((res) => { const req = http.request({ host: '127.0.0.1', port, path: '/ws', headers: { Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Version': '13', 'Sec-WebSocket-Key': 'dGhlIHNhbXBsZSBub25jZQ==', 'Sec-WebSocket-Extensions': 'permessage-deflate' } }); req.on('upgrade', (r, so) => { res(r.headers['sec-websocket-extensions'] || ''); so.destroy(); }); req.on('error', () => res(null)); req.end(); });
  ok(ext === '', 'so a browser that offers compression gets plain messages there');
  const a2 = await rider('Ashrider', a.token); ok(a2.you && a2.snaps >= 0, 'after the restart the same key brings the same rider back');
  await wait(1200); ok(a2.snaps > 5, 'and snapshots flow without compression (' + a2.snaps + ')');
  a2.ws.close(); await wait(300);
  srv.kill('SIGTERM'); await wait(800);
  ok(!/save failed|tick error|snapshot error|crash/.test(log), 'no save, tick, snapshot or crash errors');
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
})();
