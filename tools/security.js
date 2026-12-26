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

  console.log(failed ? failed + ' FAILED' : 'ALL PASS');
  process.exit(failed ? 1 : 0);
})();
