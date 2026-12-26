// Security checks for the game server (node tools/security.js <project dir>). Starts the real server with test
// settings, talks to it over raw websockets (so headers like Origin and X-Forwarded-For can be set), and checks the
// limits the security directive of Dec 26 2026 asks for. Prints PASS/FAIL lines and ALL PASS at the end.
'use strict';
const base = process.argv[2] || '.';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), http = require('http'), crypto = require('crypto');
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const SITE = 'https://tombstoneamericana.vercel.app';
const KEY = 'Tq7-security-test-key-9ZxL';

// ---------- a raw websocket client ----------
function wsOpen(port, headers, pathName) {
  return new Promise((res) => {
    const key = crypto.randomBytes(16).toString('base64');
    const req = http.request({ host: '127.0.0.1', port, path: pathName || '/ws', headers: Object.assign({ Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Version': '13', 'Sec-WebSocket-Key': key }, headers || {}) });
    req.on('upgrade', (r, sock) => {
      const c = { sock, msgs: [], closed: false, code: 0, buf: Buffer.alloc(0) };
      sock.on('data', (d) => {
        c.buf = Buffer.concat([c.buf, d]);
        while (c.buf.length >= 2) {
          let len = c.buf[1] & 0x7f, o = 2; const op = c.buf[0] & 0x0f;
          if (len === 126) { if (c.buf.length < 4) return; len = c.buf.readUInt16BE(2); o = 4; } else if (len === 127) { if (c.buf.length < 10) return; len = Number(c.buf.readBigUInt64BE(2)); o = 10; }
          if (c.buf.length < o + len) return;
          const p = c.buf.subarray(o, o + len); c.buf = c.buf.subarray(o + len);
          if (op === 1) { try { c.msgs.push(JSON.parse(p.toString('utf8'))); } catch (e) { } }
          else if (op === 8) { c.code = p.length >= 2 ? p.readUInt16BE(0) : 1005; }
          else if (op === 9) c.pings = (c.pings || 0) + 1;
        }
      });
      sock.on('close', () => { c.closed = true; }); sock.on('error', () => { c.closed = true; });
      res({ ok: true, status: 101, c });
    });
    req.on('response', (r) => { r.resume(); res({ ok: false, status: r.statusCode }); });
    req.on('error', (e) => res({ ok: false, status: 0, err: e.message }));
    req.end();
  });
}
function frame(op, payload, opts) {
  const p = Buffer.isBuffer(payload) ? payload : Buffer.from(payload, 'utf8'), mk = crypto.randomBytes(4), n = p.length;
  let head; if (n < 126) { head = Buffer.alloc(2); head[1] = 0x80 | n; } else if (n < 65536) { head = Buffer.alloc(4); head[1] = 0x80 | 126; head.writeUInt16BE(n, 2); } else { head = Buffer.alloc(10); head[1] = 0x80 | 127; head.writeBigUInt64BE(BigInt(n), 2); }
  head[0] = ((opts && opts.fin === false) ? 0 : 0x80) | op;
  const m = Buffer.from(p); for (let i = 0; i < m.length; i++) m[i] ^= mk[i & 3];
  return Buffer.concat([head, mk, m]);
}
const sendJ = (c, o) => { try { c.sock.write(frame(1, typeof o === 'string' ? o : JSON.stringify(o))); } catch (e) { } };
async function until(fn, ms) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (fn()) return true; await wait(20); } return !!fn(); }
function httpGet(port, p, headers, method, body) {
  return new Promise((res) => {
    const req = http.request({ host: '127.0.0.1', port, path: p, method: method || 'GET', headers: headers || {} }, (r) => { let b = ''; r.on('data', d => b += d); r.on('end', () => res({ status: r.statusCode, body: b, headers: r.headers })); });
    req.on('error', (e) => res({ status: 0, body: e.message })); if (body) req.write(body); req.end();
  });
}

// ---------- the server ----------
function startServer(env) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tssec-'));
  const port = 20000 + Math.floor(Math.random() * 30000);
  const srv = cp.spawn(process.execPath, [path.join(base, 'server/server.js')], { env: Object.assign({}, process.env, { PORT: String(port), DATA_DIR: tmp, SERVE_STATIC: '0', NET_STATS: '0', WEBSITE_SITE_NAME: '' }, env), stdio: ['ignore', 'pipe', 'pipe'] });
  const S = { port, tmp, srv, log: '' };
  srv.stdout.on('data', d => S.log += d); srv.stderr.on('data', d => S.log += d);
  S.ready = until(() => /server on port/.test(S.log) || srv.exitCode !== null, 20000);
  S.stop = () => new Promise((r) => { if (srv.exitCode !== null) return r(); srv.on('exit', r); srv.kill('SIGTERM'); setTimeout(r, 3000); });
  return S;
}

(async () => {
  // ===== origins (item 8, addendum A) =====
  {
    const S = startServer({ ALLOWED_ORIGINS: SITE + '/', REQUIRE_LOGIN: '1' }); await S.ready;
    const tryO = async (o) => { const r = await wsOpen(S.port, o === null ? {} : { Origin: o }); if (r.ok) r.c.sock.destroy(); return r.status; };
    ok(await tryO(SITE) === 101, 'the real site connects although ALLOWED_ORIGINS is written with a trailing slash');
    ok(await tryO('https://TombstoneAmericana.Vercel.App') === 101, 'the host part is matched without regard to letter case');
    ok(await tryO('https://tombstoneamericana.vercel.app.evil.com') === 403, 'a look-alike site (the real name plus .evil.com) is refused');
    ok(await tryO('https://evil.com') === 403 && await tryO('http://tombstoneamericana.vercel.app') === 403, 'another site, and the real site over plain http, are refused');
    ok(await tryO('null') === 403 && await tryO('') === 403, 'an Origin of "null" (sandboxed or file pages) or an empty one is refused');
    ok(await tryO(null) === 403, 'a connection with no Origin header at all is refused');
    ok(await tryO(SITE + ':443') === 403 && await tryO(SITE + '/') === 403, 'only the exact origin a browser sends is accepted');
    ok(/security: origin/.test(S.log), 'refused origins are logged');
    await S.stop();
    const W = startServer({ ALLOWED_ORIGINS: '*, https://*.vercel.app, ' + SITE }); await W.ready;
    const r1 = await wsOpen(W.port, { Origin: 'https://evil.vercel.app' }); if (r1.ok) r1.c.sock.destroy();
    const r2 = await wsOpen(W.port, { Origin: SITE }); if (r2.ok) r2.c.sock.destroy();
    ok(r1.status === 403 && r2.status === 101 && /ignored an entry/.test(W.log), 'wildcard entries are ignored (and logged), never treated as allow-all');
    await W.stop();
  }

  // ===== client address behind the proxy (item 7, addendum B) =====
  {
    const fill = async (port, hdrs) => { const out = []; for (const h of hdrs) { const r = await wsOpen(port, Object.assign({ Origin: SITE }, h)); out.push(r); } return out; };
    const closeAll = (rs) => rs.forEach(r => r.ok && r.c.sock.destroy());
    // on Azure: the front end's X-Client-IP is the address; a forged X-Forwarded-For changes nothing
    const A = startServer({ ALLOWED_ORIGINS: SITE, TRUST_PROXY: '1', MAX_PER_IP: '3', WEBSITE_SITE_NAME: 'test-site' }); await A.ready;
    let rs = await fill(A.port, [0, 1, 2, 3].map(i => ({ 'X-Client-IP': '203.0.113.7', 'X-Forwarded-For': '198.51.100.' + i + ', 203.0.113.7:5' + i })));
    ok(rs.slice(0, 3).every(r => r.ok) && rs[3].status === 503, 'on Azure, the 4th connection from one X-Client-IP is refused even with a different forged X-Forwarded-For each time');
    closeAll(rs); await wait(200);
    rs = await fill(A.port, [{ 'X-Client-IP': '203.0.113.8:61234' }, { 'X-Client-IP': '203.0.113.8:61235' }, { 'X-Client-IP': '203.0.113.8:61236' }, { 'X-Client-IP': '203.0.113.8:61237' }]);
    ok(rs[3].status === 503, 'an address that includes a port counts as the same address');
    closeAll(rs); await wait(200);
    rs = await fill(A.port, [{ 'X-Client-IP': '[2001:db8::5]:443' }, { 'X-Client-IP': '2001:DB8::5' }, { 'X-Client-IP': '2001:db8::5' }, { 'X-Client-IP': '2001:db8::5' }]);
    ok(rs[3].status === 503, 'IPv6 with brackets, a port or capitals counts as the same address');
    closeAll(rs); await A.stop();
    // behind another proxy: only the last X-Forwarded-For entry (the one the proxy added) counts
    const B = startServer({ ALLOWED_ORIGINS: SITE, TRUST_PROXY: '1', MAX_PER_IP: '3' }); await B.ready;
    rs = await fill(B.port, [0, 1, 2, 3].map(i => ({ 'X-Forwarded-For': '10.0.0.' + i + ', 192.0.2.9' })));
    ok(rs[3].status === 503, 'elsewhere, forged entries before the proxy\'s own X-Forwarded-For entry can\'t dodge the per-address limit');
    closeAll(rs); await B.stop();
    // without TRUST_PROXY nothing from the headers is believed
    const C = startServer({ ALLOWED_ORIGINS: SITE, MAX_PER_IP: '3' }); await C.ready;
    rs = await fill(C.port, [0, 1, 2, 3].map(i => ({ 'X-Client-IP': '203.0.113.' + i, 'X-Forwarded-For': '198.51.100.' + i })));
    ok(rs[3].status === 503, 'without TRUST_PROXY, headers are ignored and the socket address is used');
    closeAll(rs); await C.stop();
  }

  // ===== the keeper key (item 1) =====
  {
    const S = startServer({ ADMIN_KEY: KEY, TRUST_PROXY: '1', WEBSITE_SITE_NAME: 'test-site' }); await S.ready;
    const call = (what, key, ip, extra) => httpGet(S.port, '/admin/' + what + (extra || ''), Object.assign({ 'X-Client-IP': ip || '203.0.113.50' }, key != null ? { 'X-Admin-Key': key } : {}));
    ok((await call('status', KEY)).status === 200, 'the right key in the X-Admin-Key header works');
    ok((await call('status', KEY, null, '?key=' + encodeURIComponent(KEY))).status === 400, 'a key in the address is refused, even the right one');
    ok((await call('status', null)).status === 403 && (await call('status', KEY.slice(0, -1))).status === 403 && (await call('status', KEY + 'x')).status === 403, 'no key, a shorter key or a longer key is refused');
    for (let i = 0; i < 5; i++) await call('status', 'wrong-key-guess-' + i, '203.0.113.60');
    ok((await call('status', KEY, '203.0.113.60')).status === 429, 'after 5 wrong keys an address is shut out, even with the right key');
    ok((await call('status', KEY, '203.0.113.61')).status === 200, 'other addresses are not shut out');
    ok((await call('say', KEY, null, '?text=hello')).status === 200 && /admin: say from 203\.0\.113\.50/.test(S.log), 'keeper actions are logged with the address');
    ok(!S.log.includes(KEY) && !S.log.includes(KEY.slice(0, 12)), 'the key never appears in the log');
    await S.stop();
    for (const weak of ['short-key', 'aaaaaaaaaaaaaaaaaaaa', 'abababababababababab']) {
      const W = startServer({ ADMIN_KEY: weak }); await W.ready;
      const r = await httpGet(W.port, '/admin/status', { 'X-Admin-Key': weak });
      ok(r.status === 404 && /keeper tools OFF/.test(W.log) && !W.log.includes(weak), 'a weak key (' + weak.length + ' characters, ' + new Set(weak).size + ' different) leaves the keeper tools off');
      await W.stop();
    }
    const N = startServer({}); await N.ready; ok((await httpGet(N.port, '/admin/status', { 'X-Admin-Key': '' })).status === 404, 'with no ADMIN_KEY the keeper tools are off'); await N.stop();
  }

  console.log(failed ? failed + ' FAILED' : 'ALL PASS');
  process.exit(failed ? 1 : 0);
})();
