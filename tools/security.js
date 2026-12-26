// Security checks for the game server (node tools/security.js <project dir>). Starts the real server with test
// settings, talks to it over raw websockets (so headers like Origin and X-Forwarded-For can be set), and checks the
// limits the security directive of Dec 26 2026 asks for. Prints PASS/FAIL lines and ALL PASS at the end.
'use strict';
const base = require('path').resolve(process.argv[2] || '.');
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
          else if (op === 9) { c.pings = (c.pings || 0) + 1; if (c.pong) try { c.sock.write(frame(10, p)); } catch (e) { } }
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
  head[0] = ((opts && opts.fin === false) ? 0 : 0x80) | ((opts && opts.rsv1) ? 0x40 : 0) | op;
  if (opts && opts.unmasked) { head[1] &= 0x7f; return Buffer.concat([head, p]); }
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
  // as on Azure: the saves must be under /home, so a test that sets WEBSITE_SITE_NAME keeps them there
  let tmp = ''; if (env && env.WEBSITE_SITE_NAME && !env.DATA_DIR) for (const d of ['/home', os.homedir()]) { if (tmp || !(d + '/').startsWith('/home/') && d !== '/home') continue; try { tmp = fs.mkdtempSync(path.join(d, 'tssec-')); } catch (e) { } }   // /home, or the home folder under it (GitHub's runner)
  if (!tmp) tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tssec-'));
  const port = 20000 + Math.floor(Math.random() * 30000);
  const srv = cp.spawn(process.execPath, [path.join(base, 'server/server.js')], { env: Object.assign({}, process.env, { PORT: String(port), DATA_DIR: tmp, SERVE_STATIC: '0', NET_STATS: '0', WEBSITE_SITE_NAME: '' }, env), stdio: ['ignore', 'pipe', 'pipe'] });
  const S = { port, tmp, srv, log: '' }; if (tmp.startsWith('/home/')) srv.on('exit', () => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { } });
  srv.stdout.on('data', d => S.log += d); srv.stderr.on('data', d => S.log += d);
  S.ready = until(() => /server on port/.test(S.log) || srv.exitCode !== null, 20000);
  S.stop = () => new Promise((r) => { if (srv.exitCode !== null) return r(); srv.on('exit', r); srv.kill('SIGTERM'); setTimeout(r, 3000); });
  return S;
}

// ===== server authority and message checks in the game itself (items 3 and 5) =====
{
  const S = require(path.resolve(base, 'shared/sim.js'));
  for (const f of fs.readFileSync(path.join(base, 'server/server.js'), 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(x => x.match(/shared\/([a-z0-9-]+)/)[1])) require(path.resolve(base, 'shared/' + f + '.js'));
  const H = require(path.resolve(base, 'shared/host.js')), { D, W } = S;
  const w = new S.World({ seed: 9, online: true }), host = new H.Host(w); w.nameExists = (n) => ['Ada', 'Bo'].includes(n);
  const ia = host.join(w.newChar('warden', 'Ada', 'frontiersman', 'union')), ib = host.join(w.newChar('hexer', 'Bo', 'frontiersman', 'union'));
  const A = w.ents.get(ia), B = w.ents.get(ib);
  const put = (e, at) => { e.map = at.map || 'zone'; e.inst = at.inst || 0; e.x = at.x; e.z = at.z; e.y = W.heightAt(e.map, e.x, e.z); e.mvBank = null; };
  const cmd = (id, m) => host.command(id, m, 0.1);
  // impossible speed: positions sent faster than the page sends them add no speed
  {
    put(A, { x: -100, z: 300 }); const v = A.speed * (1 + w.mod(A, 'speed'));
    const run = (rate, step) => { put(A, { x: -100, z: 300 }); const x0 = A.x; for (let i = 0; i < rate * 5; i++) host.command(ia, { c: 'pos', x: A.x + step, z: A.z }, 1 / rate); return (A.x - x0) / 5; };
    const honest = run(10, v / 10), spam = run(25, 0.6), flood = run(200, 0.3), jump = run(25, 3);
    ok(Math.abs(honest - v) < 0.05, 'an honest rider moves at full speed (' + honest.toFixed(1) + ' of ' + v.toFixed(1) + ' yd/s)');
    ok(spam <= v * 1.5 && flood <= v * 1.5 && jump <= v * 1.5, 'spamming small or large position steps stays under 1.5x speed (' + [spam, flood, jump].map(x => x.toFixed(1)).join(', ') + ' yd/s; before: up to 60)');
    ok(A.tp > 0, 'too-fast positions are snapped back');
    const nan = { x: A.x, z: A.z }; cmd(ia, { c: 'pos', x: NaN, z: 1e309 }); cmd(ia, { c: 'pos', x: '5', z: [1] }); ok(A.x === nan.x && A.z === nan.z, 'positions that are not finite numbers are ignored');
  }
  // trades: negative or fractional money, duplicate slots, other riders' items
  {
    put(A, { x: -100, z: 300 }); put(B, { x: -101, z: 300 }); A.ch.money = 1000; B.ch.money = 1000; A.combat = B.combat = 0;
    A.ch.bags = [{ k: 'junk', n: 'Rock', v: 1, c: 1 }]; B.ch.bags = [{ k: 'junk', n: 'Shell', v: 1, c: 1 }];
    cmd(ia, { c: 'tradeAsk', id: ib }); cmd(ib, { c: 'tradeYes' });
    cmd(ia, { c: 'tradeSet', items: [0, 0, 0, 5, -1, '0'], money: -500 }); cmd(ib, { c: 'tradeSet', items: [], money: 2.7 });
    cmd(ia, { c: 'tradeOk' }); cmd(ib, { c: 'tradeOk' });
    ok(A.ch.money === 1002 && B.ch.money === 998 && A.ch.bags.length === 0 && B.ch.bags.filter(x => x.n === 'Rock').length === 1, 'a trade turns negative money into 0, rounds fractions down and moves a listed item once (money ' + A.ch.money + '/' + B.ch.money + ')');
  }
  // the mailbox: negative money, replayed takes
  {
    const box = W.MAILBOXES[0]; put(A, box); put(B, box); A.ch.money = 1000; B.ch.money = 0;
    cmd(ia, { c: 'mailSend', to: 'Bo', sub: 'x', body: 'y', money: -400 }); cmd(ia, { c: 'mailSend', to: 'Bo', sub: 'x', body: 'y', money: 12.5 });
    const L = (w.shared.mail && w.shared.mail['bo']) || Object.values(w.shared.mail || {}).flat();
    ok(A.ch.money >= 1000 - 2 * D.POSTAGE && A.ch.money <= 1000 && [].concat(L).every(l => !l || l.money === 0), 'mail can\'t carry negative or fractional money (only postage was paid)');
    cmd(ia, { c: 'mailSend', to: 'Bo', sub: 'gift', body: 'z', money: 300 });
    const mine = [].concat((w.shared.mail || {})['bo'] || []).find(l => l && l.money === 300) || Object.values(w.shared.mail || {}).flat().find(l => l && l.money === 300);
    if (mine) { for (let i = 0; i < 5; i++) cmd(ib, { c: 'mailTake', id: mine.id }); }
    ok(mine && B.ch.money === 300, 'taking the money from a letter five times pays it once');
  }
  // the bank: no duplicates by depositing and withdrawing the same slot
  {
    const banker = [...w.ents.values()].find(e => e.kind === 'npc' && (D.BANKERS || ['fenn']).includes(e.ty));
    if (banker) {
      put(A, banker); A.x += 1; A.ch.bags = [{ k: 'gear', n: 'Test Hat', slot: 'head', v: 5, q: 1 }]; A.ch.bank = [];
      for (let i = 0; i < 4; i++) { cmd(ia, { c: 'deposit', i: 0 }); cmd(ia, { c: 'withdraw', i: 0 }); cmd(ia, { c: 'deposit', i: -1 }); cmd(ia, { c: 'withdraw', i: 99 }); }
      const hats = A.ch.bags.concat(A.ch.bank).filter(x => x.n === 'Test Hat').length; ok(hats === 1, 'deposits and withdrawals never copy an item (' + hats + ' hat)');
    } else ok(false, 'found a banker to test');
  }
  // the Trading Post: negative bids and starting prices
  {
    const auc = [...w.ents.values()].find(e => e.kind === 'npc' && (D.AUCTIONEERS || ['auctioneer']).includes(e.ty));
    if (auc) {
      put(A, auc); A.x += 1; A.ch.money = 1000; A.ch.bags = [{ k: 'junk', n: 'Pebble', v: 1, c: 1 }];
      for (const st of [-5, 0, 0.5, NaN, '9', 1e308]) cmd(ia, { c: 'mkList', i: 0, start: st, h: 24 });
      ok(A.ch.bags.length === 1, 'a lot can\'t be listed for a negative, zero, fractional or absurd price');
      const before = A.ch.money; for (const amt of [-100, 0, 0.5, NaN]) cmd(ia, { c: 'mkBid', id: 1, amt }); ok(A.ch.money === before, 'negative or broken bids do nothing');
    } else ok(false, 'found an auctioneer to test');
  }
  // vendors: counts are only 1 or 5, selling an empty slot does nothing
  {
    const v = [...w.ents.values()].find(e => e.kind === 'npc' && e.npc && e.npc.vendor); const con = Object.keys(D.CONSUMABLES).find(k => !D.CONSUMABLES[k].craft);
    if (v) { put(A, v); A.x += 1; A.ch.money = 100000; A.ch.bags = []; const m0 = A.ch.money;
      for (const n of [-5, 1e9, 3, 0.5]) cmd(ia, { c: 'buy', it: con, n });
      const got = A.ch.bags.reduce((s, x) => s + (x.c || 1), 0), paid = m0 - A.ch.money;
      ok(got === 4 && paid === D.CONSUMABLES[con].price * 4, 'buying with a negative, huge or odd count buys one each time (' + got + ' bought)');
      for (const i of [-1, 99, '0', 0.5]) cmd(ia, { c: 'sell', i }); ok(A.ch.bags.length > 0, 'selling a slot that is not a number in range does nothing');
    } else ok(false, 'found a vendor to test');
  }
  // replays: a finished quest turned in six times pays once
  {
    const qid = Object.keys(D.QUESTS).find(k => { const q = D.QUESTS[k]; return q && q.giver && q.money > 0 && q.gear === undefined && Array.isArray(q.obj) && q.obj.length && [...w.ents.values()].some(e => e.kind === 'npc' && e.ty === q.giver); });
    const q = qid && D.QUESTS[qid], giver = q && [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === q.giver);
    if (q && giver) {
      put(A, giver); A.x += 1; A.ch.money = 0; A.ch.quests = {}; A.ch.qdone = A.ch.qdone || {}; delete A.ch.qdone[qid];
      A.ch.quests[qid] = q.obj.map(o => o.n);
      for (let i = 0; i < 6; i++) cmd(ia, { c: 'turnin', q: qid });
      ok(A.ch.money === q.money, 'turning a finished quest in six times pays once (' + A.ch.money + ' for a ' + q.money + ' reward)');
      A.ch.quests[qid] = q.obj.map(() => 0); cmd(ia, { c: 'turnin', q: qid }); ok(A.ch.money === q.money, 'an unfinished quest can\'t be turned in');
    } else ok(false, 'found a quest giver to test');
  }
  // chat and names: length limits and markup (item 10); the page draws all of these as text (textContent or esc)
  {
    put(A, { x: -100, z: 300 }); put(B, { x: -101, z: 300 }); A.muteUntil = 0; A.chatT = []; w.evs = w.evs || [];
    const said = []; const ev0 = w.ev.bind(w); w.ev = (e) => { if (e.e === 'say') said.push(e); return ev0(e); };
    cmd(ia, { c: 'chat', txt: 'Howdy <img src=x onerror=alert(1)> ' + 'y'.repeat(400) }); cmd(ia, { c: 'chat', txt: 'a\u0000b\u202ec\u200bd' });
    w.ev = ev0;
    ok(said.length === 2 && said.every(e => e.txt.length <= 160) && said[1].txt === 'abcd', 'chat is held to 160 characters with control and direction characters removed (the page shows it as text)');
    A.ch.money = 1e6; cmd(ia, { c: 'gcreate', n: '<b>Bad</b> Gang' }); ok(!A.ch.guild && !(w.shared.guilds && Object.values(w.shared.guilds).some(g => /</.test(g.n))), 'gang names with markup are refused (letters, spaces and apostrophes only)');
    for (const n of ['<img src=x>', 'A', 'x'.repeat(30), 'Bad"Name']) cmd(ia, { c: 'friendAdd', n }); ok(!(A.ch.friends || []).length, 'friends can only be riders that exist (rider names are 2 to 14 letters)');
  }

  // hostile input on every command: no throw, no prototype changes, money and stacks stay sane, nothing duplicates
  {
    const cmds = Object.keys(S.World.commands).concat(['pos', 'tgt', 'atk', 'cast', 'stop', 'release', 'equip', 'unequip', 'destroy', 'talent', 'resetTal', 'chat']);
    const vals = [0, 1, 2, 3, -1, -1e9, 1e9, 1e308, NaN, Infinity, 0.5, '1', 'x', '__proto__', 'constructor', null, true, [], [0], [-1, 1e9], {}, JSON.parse('{"__proto__":{"polluted":1}}'), 'a'.repeat(4000), ia, ib, 40];
    const keys = ['i', 'j', 'id', 'n', 'c', 'money', 'amt', 'start', 'bo', 'h', 'to', 'sub', 'body', 'it', 's', 'k', 'q', 'tab', 'items', 'v', 'x', 'z', 'r', 'ab', 'row', 'pick', 'slot', 'gem', 'idx', 'g', 'txt', 'name', 'cls', 'e', 'up', 'look', 'side', 'race', 'key', 'map'];
    let seed = 4242; const R = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }, pick = (a) => a[Math.floor(R() * a.length)];
    const places = [...w.ents.values()].filter(e => e.kind === 'npc' || e.kind === 'obj');
    let thrown = 0, bad = '';
    for (let r = 0; r < 12000; r++) {
      if (r % 200 === 0) { const t = pick(places); put(A, t); A.x += 1; put(B, t); B.x += 2; A.ch.money = 5000; }
      const m = { c: pick(cmds) }; for (let k = Math.floor(R() * 4); k > 0; k--) m[pick(keys)] = pick(vals);
      try { cmd(ia, m); if (R() < 0.3) cmd(ib, { c: pick(cmds), id: ia, i: 0, n: 'Ada' }); if (r % 50 === 0) host.step(1 / 30); } catch (e) { thrown++; if (!bad) bad = m.c + ': ' + e.message; }
      if (r % 50 === 0) {
        if (({}).polluted || Object.prototype.polluted) { bad = bad || 'prototype changed by ' + m.c; break; }
        for (const p of [A, B]) {
          if (!Number.isInteger(p.ch.money) || p.ch.money < 0) bad = bad || 'money ' + p.ch.money + ' after ' + m.c;
          const seen = new Set(); for (const it of [...p.ch.bags, ...(p.ch.bank || []), ...Object.values(p.ch.eq || {})].filter(x => x && typeof x === 'object')) { if (seen.has(it)) bad = bad || 'item copied by ' + m.c; seen.add(it); if (it.c != null && (!Number.isInteger(it.c) || it.c <= 0)) bad = bad || 'stack count ' + it.c + ' after ' + m.c; }
        }
      }
    }
    ok(!thrown && !bad, '12,000 hostile messages across ' + cmds.length + ' commands: nothing thrown, no prototype change, money and stacks sane, nothing copied' + (bad ? ' (' + bad + ')' : ''));
  }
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
    ok((await call('say', KEY, null, '?text=hello')).status === 200 && await until(() => /admin: say from 203\.0\.113\.50/.test(S.log), 3000), 'keeper actions are logged with the address');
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

  // ===== identity: accounts, sessions, riders (item 4) =====
  {
    const VER = require(path.resolve(base, 'shared/sim.js')).D.VERSION;
    const S = startServer({ REQUIRE_LOGIN: '1' }); await S.ready;
    const ask = async (m) => { const r = await wsOpen(S.port, { Origin: SITE }); if (!r.ok) return { status: r.status }; sendJ(r.c, m); await until(() => r.c.msgs.length || r.c.closed, 8000); const out = r.c.msgs[0] || {}; out.code = r.c.code; r.c.sock.destroy(); return out; };
    const reg = (user, pass) => ask({ c: 'register', user, pass, agree: true, tos: '2026-12-25' });
    const a = await reg('alice_t', 'canyon-lantern-42'), b = await reg('bobby_t', 'saddle-river-77');
    ok(a.t === 'auth' && b.t === 'auth' && /^[a-f0-9]{48}$/.test(a.token) && a.token !== b.token, 'sign-up gives a random 48-character session token, different per account');
    const ja = await ask({ c: 'join', v: VER, token: a.token, name: 'Alpharider', cls: 'warden', race: 'frontiersman', side: 'union' });
    ok(ja.t === 'joined', 'an account can make and ride its own rider');
    await wait(300);
    const steal1 = await ask({ c: 'join', v: VER, token: b.token, name: 'Alpharider', cls: 'warden' }), steal2 = await ask({ c: 'join', v: VER, token: b.token, name: 'alpharider', cls: 'warden' });
    ok(steal1.t === 'err' && /taken/.test(steal1.txt) && steal2.t === 'err', 'another account can\'t load or take over a rider by sending its name, in any letter case');
    const forged = await ask({ c: 'join', v: VER, token: crypto.randomBytes(24).toString('hex'), name: 'Alpharider', cls: 'warden' }), none = await ask({ c: 'join', v: VER, name: 'Alpharider', cls: 'warden' });
    ok(forged.code === 4002 && none.code === 4002, 'a made-up token, or none, is sent to sign in');
    const ra = await ask({ c: 'roster', token: b.token }); ok(Array.isArray(ra.list) && ra.list.length === 0, 'an account\'s roster lists only its own riders');
    await wait(400);
    const files = fs.readdirSync(S.tmp).map(f => { try { return fs.statSync(path.join(S.tmp, f)).isFile() ? fs.readFileSync(path.join(S.tmp, f), 'utf8') : ''; } catch (e) { return ''; } }).join('\n');
    ok(files.length > 0 && !files.includes(a.token) && !files.includes('canyon-lantern-42') && /"salt"/.test(files), 'saved files hold salted password hashes and hashed tokens, never a password or token');
    const bad = await ask({ c: 'login', user: 'alice_t', pass: 'wrong-guess-xyz' }); ok(bad.t === 'err' && /security: login .*failed sign-in for alice_t/.test(S.log) && !S.log.includes('wrong-guess-xyz'), 'a failed sign-in is logged with the name, never the password');
    let last; for (let i = 0; i < 7; i++) last = await ask({ c: 'passwd', token: a.token, old: 'not-it-' + i, pass: 'new-pass-word-1' });
    ok(last.t === 'err' && /Too many/.test(last.txt), 'guessing the current password in a password change is limited like sign-ins');
    const c2 = await reg('carol_t', 'mesa-coyote-55'); const ch = await ask({ c: 'passwd', token: c2.token, old: 'mesa-coyote-55', pass: 'badge-pistol-19' });
    const oldTok = await ask({ c: 'join', v: VER, token: c2.token, name: 'Carolrider', cls: 'warden' });
    ok(ch.t === 'auth' && oldTok.code === 4002, 'changing a password ends the old sessions');
    await S.stop();
  }

  // sessions expire 30 days after the last visit
  {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tsacct-')), real = Date.now;
    const Acc = require(path.resolve(base, 'server/accounts.js'))({ dir, writeAtomic: (f, t, cb) => { fs.writeFileSync(f, t); if (cb) cb(); }, writeAtomicSync: (f, t) => fs.writeFileSync(f, t), hashTok: (t) => crypto.createHash('sha256').update(t).digest('hex'), TOS_VERSION: 't1' });
    const r = await Acc.register({ user: 'dora_t', pass: 'lasso-cactus-31', agree: true, tos: 't1' }, '192.0.2.1');
    const t0 = real(); Date.now = () => t0 + 29 * 864e5; const alive = !!Acc.resolve(r.token);
    Date.now = () => t0 + 29 * 864e5 + 31 * 864e5; const gone = !Acc.resolve(r.token); Date.now = real;
    ok(alive && gone, 'a session lasts 30 days from the last visit, then stops working');
  }

  // ===== hostile messages on the real server (item 5) and floods (item 6) =====
  {
    const VER = require(path.resolve(base, 'shared/sim.js')).D.VERSION, zlib = require('zlib');
    const S = startServer({ REQUIRE_LOGIN: '0', MAX_PER_IP: '50' }); await S.ready;
    const rider = async (name, hdr) => { const r = await wsOpen(S.port, Object.assign({ Origin: SITE }, hdr || {})); sendJ(r.c, { c: 'join', v: VER, name, cls: 'warden', race: 'frontiersman', side: 'union' }); await until(() => r.c.msgs.some(m => m.t === 'joined') || r.c.closed, 8000); return r.c; };
    const closesWith = async (bytes, hdr) => { const c = await rider('Tester' + String.fromCharCode(97 + Math.floor(Math.random() * 26)) + String.fromCharCode(97 + Math.floor(Math.random() * 26)), hdr); c.sock.write(bytes); await until(() => c.closed || c.code, 4000); const code = c.code; c.sock.destroy(); return code; };
    ok(await closesWith(frame(1, JSON.stringify({ c: 'chat', txt: 'x'.repeat(5000) }))) === 1009, 'a message over the 4 KB limit closes the connection (1009)');
    ok(await closesWith(frame(2, Buffer.from([1, 2, 3]))) === 1003, 'a binary message closes the connection (1003)');
    ok(await closesWith(frame(1, '{"c":"pos"}', { unmasked: true })) === 1002, 'an unmasked frame closes the connection (1002)');
    const tb = zlib.deflateRawSync(Buffer.alloc(3 << 20, 0x61));   // about 3 KB on the wire, under the size limit
    ok(await closesWith(frame(1, tb, { rsv1: true }), { 'Sec-WebSocket-Extensions': 'permessage-deflate' }) === 1009, 'a compressed message that is small on the wire but would unpack to 3 MB is refused (1009)');
    const c = await rider('Fuzzrider');
    for (const t of ['not json', '[1,2', 'null', '42', '"c"', '[]', '{"c":null}', '{"c":"__proto__"}', '{"c":"constructor"}', '{"c":"hasOwnProperty"}', '{"c":"toString"}',
      '{"c":"buy","it":"__proto__","n":5}', '{"c":"tradeSet","__proto__":{"polluted":1},"money":-5}', '{"c":"pos","x":1e999,"z":"NaN"}', '[' .repeat(1500) + ']'.repeat(1500)]) sendJ(c, t);
    await wait(600);
    const h = await httpGet(S.port, '/healthz');
    ok(!c.closed && h.status === 200 && !/message error|TypeError|RangeError/.test(S.log), 'unreadable, odd-shaped and prototype-named messages are dropped: no error, server still up');
    ok(/security: message .*unreadable message dropped/.test(S.log), 'dropped messages are logged');
    for (let i = 0; i < 400; i++) sendJ(c, { c: 'tgt', id: 0 });
    await until(() => c.closed, 3000);
    ok(c.closed && c.code === 1008 && /security: rate /.test(S.log) && /security: flood /.test(S.log), 'a connection that floods messages is limited, logged and then closed (1008)');
    ok(/security: frame .*message too large/.test(S.log), 'closed connections are logged with the reason');
    ok((await httpGet(S.port, '/healthz')).status === 200, 'the server is still up after all of it');
    await S.stop();
  }

  // ===== flooding: caps, connection rate, silent and idle connections (item 6) =====
  {
    const VER = require(path.resolve(base, 'shared/sim.js')).D.VERSION;
    const S = startServer({ REQUIRE_LOGIN: '0', MAX_CLIENTS: '1000', MAX_PER_IP: '50', CONN_PER_MIN: '6', DEAD_SECONDS: '3' }); await S.ready;
    ok(/MAX_CLIENTS is above 340/.test(S.log), 'a MAX_CLIENTS above what the plan allows is held to 340 (and logged)');
    const rs = []; for (let i = 0; i < 7; i++) rs.push(await wsOpen(S.port, { Origin: SITE }));
    ok(rs.slice(0, 6).every(r => r.ok) && rs[6].status === 429 && /security: conn-rate/.test(S.log), 'the 7th new connection in a minute from one address is refused (429) and logged');
    rs.forEach(r => r.ok && r.c.sock.destroy()); await S.stop();
    const D2 = startServer({ REQUIRE_LOGIN: '0', DEAD_SECONDS: '3', IDLE_MINUTES: '0' }); await D2.ready;
    const join = async (name, pong) => { const r = await wsOpen(D2.port, { Origin: SITE }); r.c.pong = pong; sendJ(r.c, { c: 'join', v: VER, name, cls: 'warden', race: 'frontiersman', side: 'union' }); await until(() => r.c.msgs.some(m => m.t === 'joined'), 8000); return r.c; };
    const silent = await join('Quietone', false), live = await join('Liveone', true);
    await until(() => silent.closed, 9000); await wait(500);
    ok(silent.closed && silent.code === 1001 && !live.closed && live.pings > 0 && /security: dead/.test(D2.log), 'a connection that stops answering pings is closed; one that answers stays (IDLE_MINUTES off)');
    live.sock.destroy(); await D2.stop();
    const I = startServer({ REQUIRE_LOGIN: '0', DEAD_SECONDS: '30', IDLE_MINUTES: '0.08' }); await I.ready;
    const r = await wsOpen(I.port, { Origin: SITE }); r.c.pong = true; sendJ(r.c, { c: 'join', v: VER, name: 'Sleepyone', cls: 'warden', race: 'frontiersman', side: 'union' });
    const hbT = setInterval(() => sendJ(r.c, { c: 'hb' }), 400);
    await until(() => r.c.closed, 12000); clearInterval(hbT);
    const errs = r.c.msgs.filter(m => m.t === 'err').map(m => m.txt);
    ok(r.c.code === 4004 && errs.length >= 2 && /still a while/.test(errs[0]) && /saved/.test(errs[errs.length - 1]), 'an idle rider is warned first, then sent out (4004); keep-alives don\'t count as play');
    r.c.sock.destroy(); await I.stop();
    const I2 = startServer({ REQUIRE_LOGIN: '0', DEAD_SECONDS: '30', IDLE_MINUTES: '0.08' }); await I2.ready;
    const r2 = await wsOpen(I2.port, { Origin: SITE }); r2.c.pong = true; sendJ(r2.c, { c: 'join', v: VER, name: 'Busyone', cls: 'warden', race: 'frontiersman', side: 'union' });
    const actT = setInterval(() => sendJ(r2.c, { c: 'tgt', id: 0 }), 1000); await wait(8000); clearInterval(actT);
    ok(!r2.c.closed, 'a rider who keeps playing is never sent out');
    r2.c.sock.destroy(); await I2.stop();
    ok(/IDLE_MINUTES, 30\)/.test(fs.readFileSync(path.join(base, 'server/server.js'), 'utf8')), 'IDLE_MINUTES is 30 unless set (0 turns it off)');
    // misread proxy headers: everyone would look like one address
    const P = startServer({ REQUIRE_LOGIN: '0', TRUST_PROXY: '1', WEBSITE_SITE_NAME: 'test-site', MAX_PER_IP: '3' }); await P.ready;
    const ps = []; for (let i = 0; i < 6; i++) ps.push(await wsOpen(P.port, { Origin: SITE }));
    ok(ps.every(x => x.ok) && /security: proxy-none .*no client address headers/.test(P.log), 'with no client address headers behind the proxy, per-address limits are skipped (players aren\'t lumped together) and a warning is logged');
    ps.forEach(x => x.ok && x.c.sock.destroy()); await wait(200);
    const qs = []; for (let i = 0; i < 6; i++) { const q = await wsOpen(P.port, { Origin: SITE, 'X-Client-IP': '203.0.113.77' }); if (q.ok) { sendJ(q.c, { c: 'join', v: VER, name: 'Housemate' + 'abcdef'[i], cls: 'warden', race: 'frontiersman', side: 'union' }); await until(() => q.c.msgs.some(m => m.t === 'joined') || q.c.closed, 6000); } qs.push(q); if (i === 2) { qs.forEach(x => x.ok && x.c.sock.destroy()); await wait(300); } }
    await until(() => /security: shared-ip/.test(P.log), 3000);
    ok(/security: shared-ip 203\.0\.113\.77 warning: 6 different accounts/.test(P.log), 'when 6 different accounts ride from one address in 10 minutes, a warning says to check the proxy headers');
    qs.forEach(x => x.ok && x.c.sock.destroy()); await P.stop();
    const Dflt = fs.readFileSync(path.join(base, 'server/server.js'), 'utf8');
    ok(/MAX_PER_IP, 8\)/.test(Dflt) && /CONN_PER_MIN, 60\)/.test(Dflt), 'by default an address may hold 8 connections and open 60 a minute (room for a household)');
    const H = startServer({}); await H.ready;
    const slow = await new Promise((res) => { const sock = require('net').connect(H.port, '127.0.0.1', () => { sock.write('GET /healthz HTTP/1.1\r\nHost: x\r\n'); }); const t0 = Date.now(); sock.on('close', () => res(Date.now() - t0)); sock.on('error', () => { }); sock.resume(); setTimeout(() => { res(99999); sock.destroy(); }, 45000); });
    ok(slow < 40000, 'an HTTP request that never finishes its headers is cut off (after ' + Math.round(slow / 1000) + ' s)');
    await H.stop();
  }

  // ===== saves: where they live, and saving on shutdown (item 9, addendum C) =====
  {
    const VER = require(path.resolve(base, 'shared/sim.js')).D.VERSION;
    const refuse = async (dir) => { const S = startServer({ WEBSITE_SITE_NAME: 'test-site', DATA_DIR: dir }); await until(() => S.srv.exitCode !== null, 15000); const r = S.srv.exitCode === 1 && /DATA_DIR must be a folder under \/home/.test(S.log); await S.stop(); return r; };
    ok(await refuse(path.join(os.tmpdir(), 'tssec-outside')), 'on Azure, a DATA_DIR outside /home stops the server with a clear message');
    ok(await refuse(path.resolve(base, 'server/data')) && await refuse('/home/site/wwwroot/data') && await refuse('/home'), 'on Azure, a DATA_DIR inside the app folder, under /home/site or /home itself is refused');
    let linkTested = false; try { let homeTmp = ''; for (const d of ['/home', os.homedir()]) { if (homeTmp || !(d === '/home' || d.startsWith('/home/'))) continue; try { homeTmp = fs.mkdtempSync(path.join(d, 'tssec-')); } catch (e) { } } if (!homeTmp) throw new Error('no /home'); const link = path.join(homeTmp, 'data'); fs.symlinkSync(path.resolve(base, 'server'), link); ok(await refuse(link), 'on Azure, a DATA_DIR under /home that is a link back into the app folder is refused'); fs.rmSync(homeTmp, { recursive: true, force: true }); linkTested = true; } catch (e) { }
    if (!linkTested) ok(true, 'link check skipped (no writable /home on this machine)');
    const S = startServer({ REQUIRE_LOGIN: '0', SAVE_EVERY: '600' }); await S.ready;
    const r = await wsOpen(S.port, { Origin: SITE }); sendJ(r.c, { c: 'join', v: VER, name: 'Saverider', cls: 'warden', race: 'frontiersman', side: 'union' }); await until(() => r.c.msgs.some(m => m.t === 'joined'), 8000);
    await wait(300);
    const file = fs.readdirSync(path.join(S.tmp, 'chars')).map(f => path.join(S.tmp, 'chars', f))[0], before = fs.readFileSync(file, 'utf8');
    sendJ(r.c, { c: 'chat', txt: '/played' }); sendJ(r.c, { c: 'emote', e: 'wave' }); await wait(1200);
    S.srv.kill('SIGTERM'); await until(() => S.srv.exitCode !== null, 8000);
    const after = JSON.parse(fs.readFileSync(file, 'utf8')).find(x => x.name === 'Saverider');
    ok(S.srv.exitCode === 0 && r.c.code === 1012 && after && fs.readFileSync(file, 'utf8') !== before, 'on SIGTERM every rider is saved and told the server is restarting (1012)');
    ok(!fs.readdirSync(path.join(S.tmp, 'chars')).some(f => /\.tmp/.test(f)) && fs.readdirSync(path.join(S.tmp, 'chars')).every(f => /^[a-f0-9]{40}\.json$/.test(f)), 'save files are named by a hash only (no rider or user names in paths) and no half-written files are left');
    r.c.sock.destroy();
  }

  // ===== static files, /healthz and error replies (item 12, addendum D) =====
  {
    for (const v of ['0', 'false', 'OFF', ' no ']) { const S = startServer({ SERVE_STATIC: v }); await S.ready; const r = await httpGet(S.port, '/index.html'); ok(r.status === 200 && !/<html/i.test(r.body) && /matches only/.test(S.log), 'SERVE_STATIC=' + JSON.stringify(v) + ' turns the page\'s files off'); await S.stop(); }
    const dataIn = path.resolve(base, 'server', 'data-sectest-' + process.pid); fs.mkdirSync(dataIn, { recursive: true });
    const S = startServer({ SERVE_STATIC: '1', DATA_DIR: dataIn }); await S.ready;
    const g = (p) => httpGet(S.port, p);
    ok((await g('/index.html')).status === 200, 'with SERVE_STATIC=1 the page is served');
    const blocked = ['/server/server.js', '/server/accounts.js', '/tools/security.js', '/docs/SEASONS.md', '/.git/config', '/.env', '/.github/workflows/main_tombstone-americana.yml', '/package.json', '/DEPLOY.md', '/server/data-sectest-' + process.pid + '/accounts.json',
      '/..%2fserver%2fserver.js', '/js/..%2f..%2fserver/server.js', '/%2e%2e/%2e%2e/etc/passwd', '/js/%2e%2e/server/accounts.js', '/index.html%00.js', '/SERVER/server.js'];
    const res = []; for (const p of blocked) res.push([p, (await g(p)).status]);
    ok(res.every(([, st]) => st === 404 || st === 400), 'source, saves, .env, .git, workflows, docs and path tricks are never served (' + res.filter(([, st]) => st !== 404 && st !== 400).map(x => x.join(' ')).join(', ') + ')');
    const hz = await g('/healthz'); ok(hz.status === 200 && hz.body === 'ok', '/healthz says only "ok" (no riders, version or paths)');
    const nf = await g('/nope.js'), bad = await g('/%E0%A4%A'), m = await httpGet(S.port, '/index.html', {}, 'DELETE');
    ok([nf, bad, m].every(r => r.body.length < 40 && !/at |\/home\/|\/tmp\/|Error|node:/.test(r.body)) && hz.headers['x-content-type-options'] === 'nosniff', 'error replies are short and plain, with no paths or stack traces');
    await S.stop(); fs.rmSync(dataIn, { recursive: true, force: true });
  }

  // password hashing: scrypt N=2^14 r=8 p=5, old p=1 hashes upgraded at sign-in, a cap on hashes at once
  {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tskdf-')), hashTok = (t) => crypto.createHash('sha256').update(t).digest('hex');
    const salt = crypto.randomBytes(16), oldHash = crypto.scryptSync('dusty-trail-88', salt, 32, { N: 16384, r: 8, p: 1, maxmem: 64 << 20 });
    fs.writeFileSync(path.join(dir, 'accounts.json'), JSON.stringify({ users: { oldie_t: { u: 'oldie_t', salt: salt.toString('base64'), hash: oldHash.toString('base64'), acct: 'a'.repeat(40), tos: 't1', fails: 0, lockUntil: 0 } } }));
    const mk = () => require(path.resolve(base, 'server/accounts.js'))({ dir, writeAtomic: (f, t, cb) => { fs.writeFileSync(f, t); if (cb) cb(); }, writeAtomicSync: (f, t) => fs.writeFileSync(f, t), hashTok, TOS_VERSION: 't1' });
    let Acc = mk();
    const bk = path.join(dir, 'accounts.before-p5.json'); ok(fs.existsSync(bk) && JSON.parse(fs.readFileSync(bk, 'utf8')).users.oldie_t.hash === oldHash.toString('base64'), 'before any upgrade, one copy of the accounts is kept as the older server reads them (accounts.before-p5.json)');
    const r1 = await Acc.login({ user: 'oldie_t', pass: 'dusty-trail-88' }, '192.0.2.9');
    const saved = JSON.parse(fs.readFileSync(path.join(dir, 'accounts.json'), 'utf8')).users.oldie_t;
    ok(r1.token && saved.kdf && saved.kdf.N === 16384 && saved.kdf.r === 8 && saved.kdf.p === 5 && saved.hash !== oldHash.toString('base64'), 'an account hashed the old way (p=1) still signs in, and its hash is upgraded to N=2^14, r=8, p=5');
    Acc = mk(); const r2 = await Acc.login({ user: 'oldie_t', pass: 'dusty-trail-88' }, '192.0.2.9'), r3 = await Acc.login({ user: 'oldie_t', pass: 'wrong-trail-88' }, '192.0.2.9');
    ok(r2.token && r3.err, 'after the upgrade the same password still works and a wrong one does not');
    const nw = await Acc.register({ user: 'newbie_t', pass: 'fresh-canyon-12', agree: true, tos: 't1' }, '192.0.2.10');
    ok(nw.token && JSON.parse(fs.readFileSync(path.join(dir, 'accounts.json'), 'utf8')).users.newbie_t.kdf.p === 5, 'new accounts are hashed with p=5');
    // a burst of sign-ins: at most 2 hashes run at once, 40 more wait, the rest are told the server is busy
    let live = 0, peak = 0; const real = crypto.scrypt;
    crypto.scrypt = function (...a) { const cb = a[a.length - 1]; live++; peak = Math.max(peak, live); return real.apply(crypto, a.slice(0, -1).concat([(e, k) => { live--; cb(e, k); }])); };
    const burst = await Promise.all(Array.from({ length: 60 }, (_, i) => Acc.login({ user: 'nobody_' + i, pass: 'x'.repeat(10) }, '198.51.100.' + i)));
    crypto.scrypt = real;
    const busy = burst.filter(b => /busy/.test(b.err || '')).length;
    ok(peak <= 2 && busy >= 10 && busy <= 20, 'a burst of 60 sign-ins runs at most 2 hashes at once (peak ' + peak + ') and tells ' + busy + ' to try again');
  }

  console.log(failed ? failed + ' FAILED' : 'ALL PASS');
  process.exit(failed ? 1 : 0);
})();
