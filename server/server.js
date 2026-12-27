#!/usr/bin/env node
// SUNDOWN REACH - online server. No dependencies: Node 18+ only.
//   node server/server.js            -> serves the game at http://localhost:8080 and hosts the shared world on the same port
//   PORT=9000 node server/server.js  -> another port
// One authoritative world (30 Hz), per-player snapshots at 10 Hz, characters saved on the server by a private token.
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const S = require('../shared/sim.js');
require('../shared/chatfilter.js');            // the chat filter: no links, rough words masked, slurs refused (0.70.3)
require('../shared/content.js');               // quests, posses, the Hollow Deep (registers world hooks)
require('../shared/prof.js');                  // professions, saddlebags, bank
require('../shared/mounts.js');                // horses and stagecoach lines
require('../shared/rep.js');                   // factions and reputation
require('../shared/social.js');                // chat channels, friends, gangs, mail
require('../shared/market.js');                // the Trading Post auction market
require('../shared/pvp.js');                   // duels and the Gallows Flats battleground
require('../shared/ach.js');                   // achievements
require('../shared/basin.js');                 // Brimstone Basin, the second zone
require('../shared/works.js');                 // the Brimstone Works dungeon
require('../shared/loot.js');                  // corpse loot windows
require('../shared/cook.js');                  // cooking, food and eating
require('../shared/calling.js');               // Calling trainers
require('../shared/town.js'); require('../shared/townsfolk.js');                  // walk-in buildings
require('../shared/smith.js');                 // repairs (0.29), gear shops (0.30)
require('../shared/forge.js');                 // forging, tailoring, Expert crafts (0.31)
require('../shared/drops.js');                 // loot tables, named loot, sets, group rolls (0.32)
require('../shared/thirdzones.js');            // contested ground, world bosses (0.44)
require('../shared/regions.js');               // the region engine, homelands, rail network (0.33)
require('../shared/phoenix.js');               // Phoenix, the Frontiersman capital (0.33)
require('../shared/hudson.js');                // the Hudson Valley, City Slicker homeland (0.34)
require('../shared/nyc.js');                   // New York City, the City Slicker capital (0.34)
require('../shared/bayou.js');                 // Bayou Teche, Lawman homeland (0.35)
require('../shared/nola.js');                  // New Orleans, the Lawman capital (0.35)
require('../shared/prairie.js');               // the Illinois Prairie, Outlaw homeland (0.36)
require('../shared/chicago.js');               // Chicago, the Outlaw capital (0.36)
require('../shared/minnesota.js');             // the Minnesota frontier, Settler homeland (0.37)
require('../shared/minneapolis.js');           // Minneapolis, the Settler capital (0.37)
require('../shared/georgia.js');               // Ogeechee Country, Administrator homeland (0.38)
require('../shared/savannah.js');              // Savannah, the Administrator capital (0.38)
require('../shared/pines.js');                 // the Pine Barrens, City Slicker second zone (0.39)
require('../shared/okefenokee.js');            // the Okefenokee, Administrator second zone (0.40)
require('../shared/redriver.js');              // the Red River Valley, Settler second zone (0.41)
require('../shared/lakeshore.js');             // the Lake Michigan Shore, Outlaw second zone (0.42)
require('../shared/atchafalaya.js');           // the Atchafalaya Basin, Lawman second zone (0.43)
require('../shared/bowery.js');                // the Bowery Below, City Slicker third zone (0.44)
require('../shared/seaislands.js');            // the Sea Islands, Administrator third zone (0.45)
require('../shared/boundary.js');              // the Boundary Waters, Settler third zone (0.46)
require('../shared/littleegypt.js');           // Little Egypt, Outlaw third zone (0.47)
require('../shared/delta.js');                 // the Delta Ruins, Lawman third zone (0.48)
require('../shared/mammoth.js');               // Mammoth Cave and the Echo Deep, the level 20 dungeon (0.49)
require('../shared/tombstone.js');          // Black Noon Rising, chapter one: Tombstone (20-30) and the Toughnut Deep (0.67)
require('../shared/comstock.js');           // Black Noon Rising, chapter two: the Comstock (30-40) and Piper's Opera House (0.68)
require('../shared/hourglass.js');          // the Gilded Hourglass, the 10-rider raid on C Street (0.68)
require('../shared/altamaha.js');           // Black Noon Rising, chapter three: the Altamaha (40-50) and Fort King George (0.69)
require('../shared/bellenoire.js');         // Belle Noire, the 20-rider raid on the coven's plantation (0.69)
require('../shared/deathvalley.js');        // Black Noon Rising, chapter four: Death Valley (50-60) and Ubehebe Crater (0.70)
require('../shared/deepweb.js');            // the Red Widow's Deep Web, the 40-rider raid (0.70)
require('../shared/fauna.js');                 // regional wildlife for the Blender beasts (0.51)
require('../shared/monsters.js');              // giants and the monsters of each region (0.52)
require('../shared/dungeons.js');            // the capital dungeons, three bosses each (0.53)
require('../shared/blight.js');              // the Manitou's blight: corrupted animals on a blighted ground in every region (0.54)
require('../shared/folk.js');                // the weird west's own creatures, region by region, from the old stories (0.55)
require('../shared/elites.js');              // dungeon elites the WoW way: elite beasts in every dungeon, rare elites (0.56)
require('../shared/bestiary.js');            // WoW's creature types and 61 beast families in weird-west terms, new animals, critters, contraptions (0.57)
require('../shared/frontier.js');            // regional ore, herbs, cloth, hides by family, trophies, meats, regional crafts and dishes (0.58)
require('../shared/fishspots.js');            // where the schools of fish can be (made by tools/gen-fishspots.js)
require('../shared/fishing.js');             // Fishing: regional waters and fish, schools, fish of legend, fish dishes (0.58)
require('../shared/journal.js');             // the Frontier Journal: regional keepsakes, trophy wall, catch log, bestiary (0.58)
require('../shared/sides.js');               // the Union and the Confederacy: sides, gated Callings, posses, chat, guards (0.59)
require('../shared/union.js');               // the Union's ground: Gettysburg and Washington City (0.59)
require('../shared/confed.js');              // the Confederacy's ground: the Wilderness and Richmond (0.59)
require('../shared/look.js');                // how a rider looks: heritage, face, hair, build (0.60)
require('../shared/catalog.js');             // the item list and the look of every item (0.60)
require('../shared/inns.js');                // inns, the Snow Globe, rested XP, day jobs, emotes, trading, Heroic dungeons (0.63)
require('../shared/arcana.js');              // Charmwork, Lapidary and sockets, the Wardrobe (0.64)
require('../shared/pets.js');                // companions, tamed beasts and familiars (0.64)
require('../shared/worldevents.js');         // the Bullring, the calendar and holidays, the Brood-Mother, world bonuses (0.65)
require('../shared/levelcap.js');           // the level cap to 60: abilities, talents, mounts, charm and gem tiers, PvP brackets (0.66)
require('../shared/blacknoon.js');          // Black Noon Rising: side capitals get each chapter's spur line and breadcrumb (0.67)
require('../shared/raids.js');             // raids: up to forty riders, raid doors, raid-size hired guns, weekly raid lock (0.68)
require('../shared/artisan.js');            // Master rank: trades from 200 to 300, at Furnace Creek (0.70)
require('../shared/holidays.js');           // holiday packs: decor, quests and creature costumes, one folder each in holidays/ (0.71)
require('../shared/seasons.js');            // seasons by the real date, climates, weather, season-only content (0.72)
require('../shared/seasons-fish.js'); require('../shared/seasons-plants.js'); require('../shared/seasons-creatures.js');
require('../shared/weather-play.js');       // weather's small, friendly effects on play (0.72)
require('../shared/indoors.js');            // townsfolk who stood out front move just inside their building (0.72.1)
require('../shared/walkins.js');                // and each of those buildings has a room to walk into (0.74)
const H = require('../shared/host.js');
const { D, W } = S;

const ENV = process.env;
const num = (v, d) => (v != null && v !== '' && isFinite(+v) ? +v : d);
const PORT = num(ENV.PORT, 8080);
// security 12: 0, false, off or no (any case) turn the page's files off; unset or anything else leaves them on
const offWord = (v) => /^(0|false|off|no)$/i.test(String(v == null ? '' : v).trim());
const SERVE_STATIC = !offWord(ENV.SERVE_STATIC);                // off when the page lives on Vercel
// a page address as a browser sends it in the Origin header: scheme://host[:port], lower case, no path or trailing slash
// (security 1: the setting may be written with a slash or a path; a wildcard is never accepted)
function normOrigin(v) {
  const t = String(v || '').trim(); if (!t || t.includes('*')) return '';
  try { const u = new URL(t); if (u.protocol !== 'https:' && u.protocol !== 'http:') return ''; return u.origin.toLowerCase(); } catch (e) { return ''; }
}
const ALLOWED_ORIGINS = String(ENV.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean).map((s) => { const o = normOrigin(s); if (!o) console.error('ALLOWED_ORIGINS: ignored an entry that is not a plain page address (no wildcards): ' + s.slice(0, 80)); return o; }).filter(Boolean);
const TRUST_PROXY = ENV.TRUST_PROXY === '1';                    // 1 behind Railway's proxy so per-IP limits see real addresses
// security 6: Basic B1 allows at most 350 websockets, so the cap stays under that whatever the setting says
const WS_HARD_CAP = 340;
const MAX_CLIENTS = Math.min(WS_HARD_CAP, num(ENV.MAX_CLIENTS, 150));
if (num(ENV.MAX_CLIENTS, 150) > WS_HARD_CAP) console.error('MAX_CLIENTS is above ' + WS_HARD_CAP + ' (the plan allows 350 websockets); using ' + WS_HARD_CAP);
const CONN_PER_MIN = num(ENV.CONN_PER_MIN, 60);                 // new connections one address may open a minute (sign-in, roster and riding each open one; a household shares one)
const DEAD_MS = num(ENV.DEAD_SECONDS, 75) * 1000, SLOW_MS = num(ENV.SLOW_SECONDS, 30) * 1000;                        // no bytes from the page for 75 s (it answers pings), or 1 MB unsent for 30 s: closed
const IDLE_MIN = num(ENV.IDLE_MINUTES, 30);                     // a rider who does nothing this many minutes is warned, then sent out (saved first); 0 = off
const MAX_PER_IP = num(ENV.MAX_PER_IP, 8);                      // connections open at once from one address (a household or dorm can share one)
const ADMIN_KEY = String(ENV.ADMIN_KEY || '');                  // 0.70.2: turns on the keeper's /admin/... addresses (16+ characters)
const SAVE_EVERY = num(ENV.SAVE_EVERY, 15) * 1000;              // 0.70.2: each rider is saved this often (seconds)
const NET_STATS = ENV.NET_STATS === '1';                       // 1 logs players, tick time and bandwidth every 10 s
// 0.70.2: Microsoft's notes for Node.js on Linux App Service say to turn websocket compression off, so on Azure
// (which sets WEBSITE_SITE_NAME) it is off unless DEFLATE=1; NO_DEFLATE=1 turns it off anywhere
const ON_AZURE = !!ENV.WEBSITE_SITE_NAME;
const NO_DEFLATE = ENV.NO_DEFLATE === '1' || (ON_AZURE && ENV.DEFLATE !== '1');
// security 9: on Azure the saves must live under /home (kept across restarts and deploys) and outside the deployed
// app folder (a deploy replaces it, and the page could be served from it). The real path is checked, so a
// symlink can't point the saves back into the app folder. A bad setting stops the server rather than lose saves.
function pickDataDir() {
  const raw = ENV.DATA_DIR ? path.resolve(String(ENV.DATA_DIR)) : (ON_AZURE ? '/home/data' : path.join(__dirname, 'data'));
  const realOf = (p0) => { let p = p0; const rest = []; try { while (!fs.existsSync(p) && path.dirname(p) !== p) { rest.unshift(path.basename(p)); p = path.dirname(p); } return path.join(fs.realpathSync(p), ...rest); } catch (e) { return p0; } };
  const real = realOf(raw), app = realOf(path.resolve(__dirname, '..'));
  const inside = (a, b) => a === b || a.startsWith(b.endsWith(path.sep) ? b : b + path.sep);
  if (ON_AZURE && (!inside(real, '/home') || real === '/home' || inside(real, app) || inside(app, real) || inside(real, '/home/site'))) {
    console.error('DATA_DIR must be a folder under /home, outside the app folder (for example /home/data). It resolves to ' + real + '. Not starting, so no saves go where a deploy would wipe them.');
    process.exit(1);
  }
  return real;
}
const DATA_DIR = pickDataDir();
const MAX_MSG = 4 * 1024;                                       // the largest client message is a chat line
const JOIN_TIMEOUT = 10000;                                     // a connection that hasn't signed in and joined by then is closed
const TICK = 1 / 30, SNAP_EVERY = 3;                            // 30 Hz world, 10 Hz snapshots
const ROOT = path.resolve(__dirname, '..');
const ROOT_REAL = (() => { try { return fs.realpathSync(ROOT); } catch (e) { return ROOT; } })();
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
// security 13: one log line per kind and address a minute at most, never a secret or token
const secSeen = new Map();
function secLog(kind, ip, txt) {
  const k = kind + '|' + ip, now = Date.now(), last = secSeen.get(k);
  if (last && now - last.t < 60e3) { last.n++; return; }
  const more = last && last.n ? ' (and ' + last.n + ' more in the last minute)' : '';
  secSeen.set(k, { t: now, n: 0 }); if (secSeen.size > 5000) secSeen.clear();
  console.log('security: ' + kind + ' ' + (ip || '?') + ' ' + String(txt).replace(/[\u0000-\u001f]/g, ' ').slice(0, 200) + more);
}

// ---------------- static files ----------------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
const STATIC_EXT = new Set(Object.keys(MIME));
const SEC_HEADERS = {
  'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' ws: wss:; object-src 'none'; base-uri 'self'; frame-ancestors 'self'",
};
// 0.70.2: text files go out gzipped from memory with an ETag, so a returning player's browser only checks for changes
const fileCache = new Map();   // path -> { mtime, raw, gz, etag }
// 0.70.3: the Terms page carries the operator's name, contact and law when TOS_OPERATOR, TOS_CONTACT, TOS_LAW are set
const htmlEsc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function fillTerms(raw) {
  let t = raw.toString('utf8');
  for (const [cls, v] of [['tos-operator', ENV.TOS_OPERATOR], ['tos-contact', ENV.TOS_CONTACT], ['tos-law', ENV.TOS_LAW]]) if (v) t = t.replace(new RegExp('(<span class="' + cls + '">)[\\s\\S]*?(</span>)', 'g'), '$1' + htmlEsc(String(v).slice(0, 200)) + '$2');
  return Buffer.from(t);
}
function makeEntry(file, st, raw) {
  if (path.relative(ROOT, file) === 'terms.html') raw = fillTerms(raw);
  if (path.relative(ROOT, file) === 'config.js' && SERVE_STATIC) raw = Buffer.concat([raw, Buffer.from("\n// added by the server that sends this page: ride online here unless the player picks otherwise\nwindow.SR_CONFIG.realm = window.SR_CONFIG.realm || 'online';\n")]);
  const text = /\.(html|js|css|svg)$/.test(file);
  return { mtime: st.mtimeMs, raw, gz: text ? zlib.gzipSync(raw, { level: 6 }) : null, etag: '"' + crypto.createHash('sha1').update(raw).digest('base64').slice(0, 16) + '"' };
}
// squeeze the page's files once at start, before anyone connects, so the first players don't wait on it
function prewarm() {
  if (!SERVE_STATIC) return;
  const t0 = Date.now(); let n = 0, raw = 0, gz = 0;
  const list = ['index.html', 'terms.html', 'style.css', 'config.js', 'assets/icons.jpg', 'assets/logo.webp'];
  try { for (const m of fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').matchAll(/<script src="([^"]+)"/g)) list.push(m[1]); } catch (e) { }
  try { for (const id of require('../holidays/packs.js')) for (const f of ['pack', 'quests', 'decor', 'costumes']) list.push('holidays/' + id + '/' + f + '.js'); } catch (e) { }   // 0.71: the holiday packs the page writes in
  for (const rel of list) { try { const f = path.resolve(ROOT, rel), st = fs.statSync(f), e = makeEntry(f, st, fs.readFileSync(f)); fileCache.set(f, e); n++; raw += e.raw.length; gz += (e.gz || e.raw).length; } catch (e) { } }
  console.log(`page ready: ${n} files, ${(raw / 1048576).toFixed(1)} MB, ${(gz / 1048576).toFixed(1)} MB gzipped (${Date.now() - t0} ms)`);
}
function cachedFile(file, cb) {
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return cb(err || new Error('not a file'));
    const hit = fileCache.get(file); if (hit && hit.mtime === st.mtimeMs) return cb(null, hit);
    fs.readFile(file, (e2, raw) => {
      if (e2) return cb(e2);
      const ent = makeEntry(file, st, raw); fileCache.set(file, ent); cb(null, ent);
    });
  });
}
function plain(res, code, text) { res.writeHead(code, Object.assign({ 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }, SEC_HEADERS)); res.end(text); }
const server = http.createServer({ headersTimeout: 15000, requestTimeout: 30000, connectionsCheckingInterval: 5000 }, (req, res) => {   // security 6: slow HTTP requests can't hold sockets open
  // security 12: an error while answering gets a plain reply, never a stack trace or a crash
  try { handleHttp(req, res); } catch (e) { console.error('request error', e && e.message); try { if (!res.headersSent) plain(res, 500, 'server error'); else res.end(); } catch (e2) { } }
});
function handleHttp(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD' && !(req.method === 'POST' && String(req.url || '').startsWith('/admin/'))) return plain(res, 405, 'method not allowed');
  let p;
  try { p = decodeURIComponent((req.url || '/').split('?')[0]); } catch (e) { return plain(res, 400, 'bad request'); }
  if (p === '/healthz') return plain(res, 200, 'ok');   // security 12: says only that the server is up (riders and version are on /admin/status)
  if (p.startsWith('/admin/')) return admin(req, res, p.slice(7));
  if (!SERVE_STATIC) return plain(res, 200, 'Sundown Reach server. Open the game page to play.');
  if (p === '/' || p === '') p = '/index.html';
  if (p.includes('\0')) return plain(res, 400, 'bad request');
  const file = path.resolve(ROOT, '.' + p);
  const rel = path.relative(ROOT, file).split(path.sep).join('/').toLowerCase();
  if (!file.startsWith(ROOT + path.sep) || rel.startsWith('server/') || rel.startsWith('node_modules/') || rel.startsWith('tools/') || rel.startsWith('docs/') || rel.startsWith('assets/terrain-src/') || rel.split('/').some(s => s.startsWith('.')) || !STATIC_EXT.has(path.extname(rel))) return plain(res, 404, 'not found');
  // security 12: follow links and serve only real files inside the game folder, never anything in the save folder
  let real; try { real = fs.realpathSync(file); } catch (e) { return plain(res, 404, 'not found'); }
  if (!real.startsWith(ROOT_REAL + path.sep) || real === DATA_DIR || real.startsWith(DATA_DIR + path.sep)) return plain(res, 404, 'not found');
  cachedFile(file, (err, f) => {
    if (err) return plain(res, 404, 'not found');
    const h = Object.assign({ 'Content-Type': MIME[path.extname(file).toLowerCase()], 'Cache-Control': 'no-cache', ETag: f.etag, Vary: 'Accept-Encoding' }, SEC_HEADERS);
    if (req.headers['if-none-match'] === f.etag) { res.writeHead(304, h); return res.end(); }
    const gz = f.gz && /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''));
    if (gz) h['Content-Encoding'] = 'gzip';
    const body = gz ? f.gz : f.raw; h['Content-Length'] = body.length;
    res.writeHead(200, h); res.end(req.method === 'HEAD' ? undefined : body);
  });
}
server.on('clientError', (err, socket) => { try { socket.end(err && err.code === 'ERR_HTTP_REQUEST_TIMEOUT' ? 'HTTP/1.1 408 Request Timeout\r\n\r\n' : 'HTTP/1.1 400 Bad Request\r\n\r\n'); setTimeout(() => socket.destroy(), 1000).unref(); } catch (e) { } });

// ---------------- minimal RFC 6455 websocket (text frames only) ----------------
// 0.70.1: permessage-deflate (RFC 7692). Every browser offers it; each message is squeezed on its own (no shared
// history between messages), which keeps the server simple and its memory flat. Snapshots shrink about six times.
const DEFLATE_MIN = 300;                       // shorter messages go as they are
const DEFLATE_OPTS = { level: 1, finishFlush: zlib.constants.Z_SYNC_FLUSH };
const TAIL = Buffer.from([0x00, 0x00, 0xff, 0xff]);
const net = { sent: 0, raw: 0 };              // bytes out since the server started, after and before compression
function wantsDeflate(req) {
  const h = String(req.headers['sec-websocket-extensions'] || '');
  for (const offer of h.split(',')) {
    const parts = offer.split(';').map(x => x.trim().toLowerCase());
    if (parts[0] !== 'permessage-deflate') continue;
    if (parts.some(x => x.startsWith('server_max_window_bits'))) continue;   // a smaller window than zlib's we don't promise
    return true;
  }
  return false;
}
// security 5: keys that could reach an object's prototype are dropped from every message as it is read
const noProto = (k, v) => (k === '__proto__' || k === 'constructor' || k === 'prototype') ? undefined : v;
function wsAccept(req, socket, ip) {
  const key = req.headers['sec-websocket-key'];
  if (!key || req.headers['sec-websocket-version'] !== '13') { socket.destroy(); return null; }
  const acc = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  const deflate = !NO_DEFLATE && wantsDeflate(req);
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + acc + '\r\n' +
    (deflate ? 'Sec-WebSocket-Extensions: permessage-deflate; server_no_context_takeover; client_no_context_takeover\r\n' : '') + '\r\n');
  socket.setNoDelay(true);
  // token bucket: position updates at ~10 Hz plus casts and clicks; 40 burst, 25 a second
  const ws = { socket, open: true, onmessage: null, onclose: null, buf: Buffer.alloc(0), frag: null, fragZ: false, tok: 40, lastFill: Date.now(), strikes: 0, deflate, lastIn: Date.now(), lastPing: Date.now(), slowSince: 0 };
  ws.send = (text, plain) => {   // plain: a last message before closing goes uncompressed, so the page reads it before the close (0.70.3)
    if (!ws.open) return;
    if (socket.writableLength > 1 << 20) return;               // a client that can't keep up loses snapshots, not memory
    let payload = Buffer.from(text, 'utf8'), z = false;
    net.raw += payload.length;
    if (deflate && !plain && payload.length >= DEFLATE_MIN && !text.startsWith('{"t":"err"')) {   // errors usually come just before a close
      const c = zlib.deflateRawSync(payload, DEFLATE_OPTS);
      payload = c.subarray(c.length - 4).equals(TAIL) ? c.subarray(0, c.length - 4) : c; z = true;
    }
    const n = payload.length; net.sent += n;
    let head;
    if (n < 126) { head = Buffer.alloc(2); head[1] = n; }
    else if (n < 65536) { head = Buffer.alloc(4); head[1] = 126; head.writeUInt16BE(n, 2); }
    else { head = Buffer.alloc(10); head[1] = 127; head.writeBigUInt64BE(BigInt(n), 2); }
    head[0] = z ? 0xc1 : 0x81;                                    // RSV1 marks a squeezed message
    socket.write(Buffer.concat([head, payload]));
  };
  ws.close = (code) => {
    if (!ws.open) return; ws.open = false;
    try { const c = Buffer.from([0x88, 2, 0, 0]); c.writeUInt16BE(code || 1000, 2); socket.write(c); socket.end(); setTimeout(() => socket.destroy(), 2000).unref(); } catch (e) { }
    ws.onclose && ws.onclose();
  };
  const allow = () => {
    const now = Date.now(); ws.tok = Math.min(40, ws.tok + (now - ws.lastFill) / 1000 * 25); ws.lastFill = now;
    if (ws.tok >= 1) { ws.tok--; return true; }
    ws.strikes++; secLog('rate', ip, 'messages over the limit dropped (' + ws.strikes + ' so far on this connection)');
    if (ws.strikes > 200) { secLog('flood', ip, 'connection closed: kept sending over the limit'); ws.close(1008); }
    return false;
  };
  const bad = (code, why) => { secLog('frame', ip, 'connection closed: ' + why); ws.close(code); };
  socket.on('data', (chunk) => {
    ws.lastIn = Date.now();
    ws.buf = ws.buf.length ? Buffer.concat([ws.buf, chunk]) : chunk;
    if (ws.buf.length > MAX_MSG * 4) { bad(1009, 'message too large'); return; }
    while (ws.buf.length >= 2) {
      const b0 = ws.buf[0], b1 = ws.buf[1];
      const fin = b0 & 0x80, op = b0 & 0x0f;
      let len = b1 & 0x7f, o = 2;
      if (len === 126) { if (ws.buf.length < 4) return; len = ws.buf.readUInt16BE(2); o = 4; }
      else if (len === 127) { bad(1009, 'message too large'); return; }
      if (len > MAX_MSG) { bad(1009, 'message too large'); return; }
      if (!(b1 & 0x80)) { bad(1002, 'broken frame'); return; }             // clients must mask
      const rsv1 = b0 & 0x40;
      if ((b0 & 0x30) || (rsv1 && (!deflate || op === 0 || op >= 8))) { bad(1002, 'broken frame'); return; }
      if (op >= 8 && (len > 125 || !fin)) { bad(1002, 'broken frame'); return; }
      if (ws.buf.length < o + 4 + len) return;
      const mk = ws.buf.subarray(o, o + 4);
      let payload = Buffer.from(ws.buf.subarray(o + 4, o + 4 + len));
      for (let i = 0; i < payload.length; i++) payload[i] ^= mk[i & 3];
      ws.buf = ws.buf.subarray(o + 4 + len);
      if (op === 8) { ws.close(); return; }
      if (op === 9) { if (allow()) socket.write(Buffer.concat([Buffer.from([0x8a, payload.length]), payload])); continue; }
      if (op === 10) continue;
      if (op === 2) { bad(1003, 'binary frame'); return; }                 // this game speaks JSON text only
      if (op === 0) {
        if (!ws.frag) { bad(1002, 'broken frame'); return; }
        if (ws.frag.length + payload.length > MAX_MSG) { bad(1009, 'message too large'); return; }
        ws.frag = Buffer.concat([ws.frag, payload]); if (!fin) continue; payload = ws.frag; ws.frag = null;
        if (ws.fragZ) { ws.fragZ = false; payload = inflate(payload); if (!payload) { bad(1009, 'message too large'); return; } }
      } else if (op === 1) {
        if (ws.frag) { bad(1002, 'broken frame'); return; }
        if (!fin) { ws.frag = payload; ws.fragZ = !!rsv1; continue; }
        if (rsv1) { payload = inflate(payload); if (!payload) { bad(1009, 'message too large'); return; } }
      } else { bad(1002, 'broken frame'); return; }
      if (!allow()) continue;
      let msg; try { msg = JSON.parse(payload.toString('utf8'), noProto); } catch (e) { secLog('message', ip, 'unreadable message dropped'); continue; }
      try { ws.onmessage && ws.onmessage(msg); } catch (e) { console.error('message error', e && e.message); secLog('message', ip, 'a message caused an error and was dropped'); }
      if (!ws.open) return;
    }
  });
  // a squeezed message from the page; never more than MAX_MSG once opened, so a small bomb can't fill memory
  function inflate(b) { try { return zlib.inflateRawSync(Buffer.concat([b, TAIL]), { maxOutputLength: MAX_MSG }); } catch (e) { return null; } }
  const end = () => { if (ws.open) { ws.open = false; ws.onclose && ws.onclose(); } };
  socket.on('close', end); socket.on('error', end);
  return ws;
}

// ---------------- characters (saved on the server, found by a private token) ----------------
fs.mkdirSync(path.join(DATA_DIR, 'chars'), { recursive: true });
const NAMES_FILE = path.join(DATA_DIR, 'names.json');
let names = {};
try { names = JSON.parse(fs.readFileSync(NAMES_FILE, 'utf8')) || {}; } catch (e) { names = {}; }
const hashTok = (t) => crypto.createHash('sha256').update(t).digest('hex').slice(0, 40);
const acctFile = (h) => path.join(DATA_DIR, 'chars', h + '.json');
// 0.70.1: saves are written in the background so the world never waits on the disk. Each file has at most one
// write under way; a newer save that comes in meanwhile waits its turn and only the newest is written. Every write
// goes to a side file first and is then renamed over the old one, so a crash mid-write leaves the last good save.
const writing = new Map();   // file -> { busy, next }
function writeAtomic(file, text, done) {
  let st = writing.get(file); if (!st) writing.set(file, st = { busy: false, next: null, done: [] });
  st.next = text; if (done) st.done.push(done);
  if (st.busy) return;
  const run = () => {
    const t = st.next, cbs = st.done; st.next = null; st.done = []; st.busy = true;
    const tmp = file + '.tmp-a';
    fs.promises.writeFile(tmp, t).then(() => fs.promises.rename(tmp, file)).catch(e => console.error('save failed', path.basename(file), e.message)).then(() => {
      st.busy = false; for (const cb of cbs) { try { cb(); } catch (e) { } }
      if (st.next !== null) run(); else writing.delete(file);
    });
  };
  run();
}
function writeAtomicSync(file, text) { const tmp = file + '.tmp-s'; fs.writeFileSync(tmp, text); fs.renameSync(tmp, file); }   // only on shutdown
// an account's characters stay in memory while it is connected or a write of it is under way
const accts = new Map();
function loadAcct(h) {
  if (accts.has(h)) return accts.get(h);
  let a = []; try { const r = JSON.parse(fs.readFileSync(acctFile(h), 'utf8')); if (Array.isArray(r)) a = r; } catch (e) { }
  accts.set(h, a); return a;
}
function saveAcct(h, list, sync) {
  accts.set(h, list); const text = JSON.stringify(list);
  if (sync) { try { writeAtomicSync(acctFile(h), text); } catch (e) { console.error('save failed', e.message); } return; }
  writeAtomic(acctFile(h), text, () => { if (!byTok.has(h) && !(writing.get(acctFile(h)) || {}).busy) accts.delete(h); });
}
function saveNames(sync) { const text = JSON.stringify(names); if (sync) { try { writeAtomicSync(NAMES_FILE, text); } catch (e) { console.error('names save failed', e.message); } } else writeAtomic(NAMES_FILE, text); }
const NAME_RE = /^[A-Za-z][A-Za-z' -]{1,13}$/;
const BAD = /admin|moderator|claude|anthropic|sheriff|staff/i;

// ---------------- 0.70.2-0.70.3: accounts, the keeper's tools, cases, bans and appeals ----------------
const TOS_VERSION = '2026-12-25';                                  // the Terms of Service players agree to (terms.html)
const REQUIRE_LOGIN = ENV.REQUIRE_LOGIN !== '0';                   // 0.70.3: online play needs an account (0 lets rider keys in)
const A = require('./accounts.js')({ dir: DATA_DIR, writeAtomic, writeAtomicSync, hashTok, TOS_VERSION, nameAllowed: (n) => !D.nameAllowed || D.nameAllowed(n), acctHasRiders: (h) => loadAcct(h).length > 0, log: (kind, ip, txt) => secLog(kind, ip, txt) });
const AI = require('./ai.js')({});
const CASES = require('./cases.js')({ dir: DATA_DIR, writeAtomic, writeAtomicSync, ai: AI });
const BANS_FILE = path.join(DATA_DIR, 'bans.json');
let bans = { acct: {}, ip: {}, mute: {} };   // key -> { until (ms, 0 = for good), why, name, caseId, made }; mute: acct -> until
try { const b = JSON.parse(fs.readFileSync(BANS_FILE, 'utf8')); if (b && b.acct && b.ip) bans = Object.assign({ mute: {} }, b); } catch (e) { }
const mutes = bans.mute;
const saveBans = (sync) => { const t = JSON.stringify(bans); if (sync) { try { writeAtomicSync(BANS_FILE, t); } catch (e) { } } else writeAtomic(BANS_FILE, t); };
function banned(kind, key) {
  const b = own(bans[kind], key) ? bans[kind][key] : null; if (!b) return null;
  if (b.until && Date.now() > b.until) { delete bans[kind][key]; saveBans(); return null; }
  return b;
}
function banText(b) { return 'This account is barred from the server' + (b.until ? ' until ' + new Date(b.until).toUTCString() : ' for good') + (b.why ? ' (' + String(b.why).slice(0, 120) + ')' : '') + '.'; }
// what a banned player is told, with where their appeal stands: { txt, appeal: 'can' | 'open' | 'done' | 'none' }
function banInfo(acct, b) {
  if (!acct) return { txt: banText(b), appeal: 'none' };
  const open = CASES.openAppeal(acct); if (open) return { txt: banText(b) + ' Your appeal is with the keeper.', appeal: 'open' };
  const last = CASES.lastAppeal(acct, b.made);
  if (last && last.decision) return { txt: banText(b) + ' Your appeal was reviewed and the ban stands.' + (last.decision.note ? ' The keeper wrote: ' + String(last.decision.note).slice(0, 200) : ''), appeal: 'done' };
  return { txt: banText(b) + ' You can appeal once from the sign-in screen.', appeal: 'can' };
}
function clientByName(n) { const k = String(n || '').toLowerCase(); for (const c of clients) if (c.joined) { const p = world.ents.get(c.pid); if (p && p.name.toLowerCase() === k) return c; } return null; }
function clientByAcct(h) { for (const c of clients) if (c.joined && c.h === h) return c; return null; }
// a rider or an account name to its account
function acctOf(n) { const k = String(n || '').trim().toLowerCase(); if (!k) return null; if (own(names, k)) return names[k]; return A.acctOfUser(k); }
function who(h, rider) { return { acct: h, user: A.userOf(h) || null, rider: rider || null }; }

// recent chat, kept in memory only, so a case can show what led up to it
const CHAT_KEEP = 4000, chatLog = [];
function logChat(c, txt) {
  const p = world.ents.get(c.pid); if (!p || typeof txt !== 'string') return;
  let k = 'say', to = null; const m = /^\/(\S+)\s*(.*)$/s.exec(txt.trim());
  if (m) { k = m[1].toLowerCase(); if (/^(w|whisper|tell)$/.test(k)) { const sp = m[2].indexOf(' '); to = sp > 0 ? m[2].slice(0, sp) : m[2]; } }
  chatLog.push({ at: new Date().toISOString().slice(0, 19).replace('T', ' '), from: p.name, acct: c.h, k, to, txt: txt.slice(0, 200) });
  if (chatLog.length > CHAT_KEEP) chatLog.splice(0, chatLog.length - CHAT_KEEP);
}
function contextFor(...people) {   // the last lines from, to or naming these riders
  const ns = people.filter(Boolean).map(s => String(s).toLowerCase()), out = [];
  for (let i = chatLog.length - 1; i >= 0 && out.length < 40; i--) { const l = chatLog[i], t = l.txt.toLowerCase(); if (ns.some(n => l.from.toLowerCase() === n || (l.to && l.to.toLowerCase() === n) || t.includes(n))) out.push(l); }
  return out.reverse().map(({ acct, ...rest }) => rest);
}

// carry out a keeper's decision on a case (or a direct keeper command)
function act(c, d) {
  const h = c.subject && c.subject.acct; const now = Date.now(); const online = h ? clientByAcct(h) : null;
  const tell = (txt) => { if (online) { try { world.msg(online.pid, txt, 'err'); } catch (e) { } } };
  const note = d.note ? ' ' + String(d.note).slice(0, 300) : '';
  switch (d.action) {
    case 'warn': if (online) { tell('Warning from the server keeper:' + (note || ' please follow the Code of Conduct (see the Terms).')); d.delivered = true; } break;
    case 'mute': { if (!h) break; const until = now + Math.max(1, Math.min(1440, d.minutes | 0 || 15)) * 60e3; mutes[h] = until; saveBans(); if (online) { const p = world.ents.get(online.pid); if (p) p.muteUntil = until; tell('The server keeper has quieted you for ' + Math.round((until - now) / 60000) + ' minutes.' + note); d.delivered = true; } break; }
    case 'temp_ban': case 'perm_ban': {
      if (!h) break; const b = { until: d.action === 'temp_ban' ? now + Math.max(1, Math.min(720, d.hours | 0 || 24)) * 3600e3 : 0, why: (d.note || (c.ai && c.ai.rules_broken && c.ai.rules_broken.join(', ')) || '').slice(0, 160), name: c.subject.rider || c.subject.user || '', caseId: c.id, made: new Date().toISOString() };
      bans.acct[h] = b; if (online && d.ip !== false) bans.ip[online.ip] = b; saveBans();
      if (online) { try { online.ws.send(JSON.stringify(Object.assign({ t: 'err', banned: 1 }, (() => { const i = banInfo(h, b); return { txt: i.txt, appeal: i.appeal }; })()))); } catch (e) { } online.ws.close(4003); }
      break;
    }
    case 'lift_ban': if (h) { const old = bans.acct[h]; delete bans.acct[h]; for (const ip in bans.ip) if (old && bans.ip[ip].caseId === old.caseId) delete bans.ip[ip]; saveBans(); } break;
    case 'shorten_ban': if (h && bans.acct[h]) { const until = now + Math.max(1, Math.min(720, d.hours | 0 || 24)) * 3600e3; bans.acct[h].until = until; for (const ip in bans.ip) if (bans.ip[ip].caseId === bans.acct[h].caseId) bans.ip[ip].until = until; saveBans(); } break;
    default: break;   // no_action, keep_ban
  }
  console.log(`keeper: ${d.action} for ${c.subject && (c.subject.rider || c.subject.user)} (case ${c.id})`);
}
// on joining: warnings and mute notices decided while the player was away
function deliverNotices(c) {
  for (const k of CASES.list('decided')) if (k.subject && k.subject.acct === c.h && !k.decision.delivered && (k.decision.action === 'warn' || k.decision.action === 'mute')) {
    world.msg(c.pid, (k.decision.action === 'warn' ? 'Warning from the server keeper:' : 'The server keeper quieted you while you were away.') + (k.decision.note ? ' ' + k.decision.note : ' please follow the Code of Conduct.'), 'err');
    k.decision.delivered = true; CASES.save();
  }
}

// ---------------- the keeper's tools: JSON at /admin/..., and a page at /admin/ ----------------
// security 1: the keeper key turns the tools on only when it is long and varied enough; it is read from the
// X-Admin-Key header only (never the address), compared in constant time on fixed-size digests, and an address
// that gets it wrong 5 times in 15 minutes is shut out for 15 minutes. The key itself is never logged.
const ADMIN_STRONG = ADMIN_KEY.length >= 16 && new Set(ADMIN_KEY).size >= 8;
const ADMIN_DIGEST = crypto.createHash('sha256').update(ADMIN_KEY).digest();
const keyOk = (k) => ADMIN_STRONG && typeof k === 'string' && k.length > 0 && k.length <= 512 && crypto.timingSafeEqual(crypto.createHash('sha256').update(k).digest(), ADMIN_DIGEST);
const ADMIN_FAIL_MAX = 5, ADMIN_FAIL_MS = 15 * 60e3, adminFails = new Map();   // ip -> [times]
const adminFailCount = (ip, add) => { const now = Date.now(), a = (adminFails.get(ip) || []).filter(t => now - t < ADMIN_FAIL_MS); if (add) a.push(now); if (a.length) adminFails.set(ip, a); else adminFails.delete(ip); if (adminFails.size > 10000) adminFails.clear(); return a.length; };
const ADMIN_FILES = { '': ['index.html', 'text/html; charset=utf-8'], 'index.html': ['index.html', 'text/html; charset=utf-8'], 'app.js': ['app.js', 'text/javascript; charset=utf-8'], 'admin.css': ['admin.css', 'text/css; charset=utf-8'] };
const ACTIONS = ['no_action', 'warn', 'mute', 'temp_ban', 'perm_ban', 'lift_ban', 'shorten_ban', 'keep_ban'];
function admin(req, res, what) {
  const json = (code, o) => { res.writeHead(code, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, SEC_HEADERS)); res.end(JSON.stringify(o, null, 1)); };
  if (own(ADMIN_FILES, what)) {   // the keeper's page itself holds no secrets; every action it takes needs the key
    const [f, type] = ADMIN_FILES[what];
    return fs.readFile(path.join(__dirname, 'admin', f), (e, b) => { if (e) return plain(res, 404, 'not found'); res.writeHead(200, Object.assign({ 'Content-Type': type, 'Cache-Control': 'no-cache' }, SEC_HEADERS)); res.end(b); });
  }
  if (!ADMIN_STRONG) return json(404, { error: 'The keeper tools are off. Set ADMIN_KEY (16 or more characters, at least 8 different ones) to turn them on.' });
  const aip = ipOf(req), qs0 = new URL(req.url, 'http://x').searchParams;
  if (['key', 'admin_key', 'adminkey', 'k', 'token'].some(n => qs0.has(n))) { secLog('admin-key-in-url', aip, 'refused a keeper call with a key in the address'); return json(400, { error: 'Send the keeper key in the X-Admin-Key header, never in the address.' }); }
  if (adminFailCount(aip) >= ADMIN_FAIL_MAX) { secLog('admin-locked', aip, 'keeper call refused: too many wrong keys'); return json(429, { error: 'Too many wrong keys from this address. Try again later.' }); }
  if (!keyOk(String(req.headers['x-admin-key'] || ''))) { adminFailCount(aip, true); console.log('security: admin wrong key from ' + aip); return json(403, { error: 'wrong key' }); }
  adminFails.delete(aip);
  if (what !== 'status' && what !== 'players' && what !== 'cases' && what !== 'reports' && what !== 'bans') console.log('admin: ' + String(what).replace(/[^a-z_]/gi, '').slice(0, 20) + ' from ' + aip + (qs0.get('name') ? ' name=' + String(qs0.get('name')).replace(/[^\w' -]/g, '').slice(0, 24) : ''));
  const run = (q, body) => {
    const name = String(q.get('name') || body.name || '').trim(), why = String(q.get('why') || body.why || body.note || '').slice(0, 160);
    const hours = Math.max(0, +(q.get('hours') || body.hours) || 0), minutes = Math.max(1, +(q.get('minutes') || body.minutes) || 15);
    const say = (c, txt) => { try { c.ws.send(JSON.stringify({ t: 'err', txt })); } catch (e) { } };
    switch (what) {
      case 'status': return json(200, { version: D.VERSION, riders: [...clients].filter(c => c.joined).length, accounts: A.count(), ai: CASES.aiOn ? AI.model : null, openCases: CASES.list('open').length, requireLogin: REQUIRE_LOGIN });
      case 'players': return json(200, { version: D.VERSION, riders: [...clients].filter(c => c.joined).map(c => { const p = world.ents.get(c.pid); return p ? { name: p.name, user: A.userOf(c.h), cls: p.cls, lvl: p.ch.lvl, map: p.map, muted: !!(mutes[c.h] && mutes[c.h] > Date.now()) } : null; }).filter(Boolean) });
      case 'kick': { const c = clientByName(name); if (!c) return json(404, { error: 'no rider by that name is online' }); say(c, 'The server keeper sent you out of town' + (why ? ': ' + why : '.')); c.ws.close(4001); console.log('admin: kicked', name); return json(200, { kicked: name }); }
      case 'ban': {
        const h = acctOf(name); if (!h) return json(404, { error: 'no rider or account by that name on this server' });
        const c = clientByName(name) || clientByAcct(h);
        act({ id: 'direct', subject: who(h, name) }, { action: hours ? 'temp_ban' : 'perm_ban', hours, note: why, ip: q.get('ip') !== '0' && body.ip !== false });
        return json(200, { banned: name, hours: hours || 'for good', ip: !!(c && q.get('ip') !== '0' && body.ip !== false) });
      }
      case 'unban': { const h = acctOf(name); let n = 0; for (const k of ['acct', 'ip']) for (const key in bans[k]) if (key === h || (bans[k][key].name || '').toLowerCase() === name.toLowerCase()) { delete bans[k][key]; n++; } saveBans(); return json(200, { unbanned: name, entries: n }); }
      case 'mute': { const h = acctOf(name); if (!h) return json(404, { error: 'no rider or account by that name on this server' }); act({ id: 'direct', subject: who(h, name) }, { action: 'mute', minutes, note: why }); return json(200, { muted: name, minutes }); }
      case 'resetpw': { const u = String(q.get('user') || name || ''); return A.keeperReset(u).then((r) => { if (!r) return json(404, { error: 'no such account' }); console.log('keeper: password reset for', r.user); json(200, { user: r.user, temporaryPassword: r.temp, note: 'Give this to the player privately. They sign in with it and change it in Settings.' }); }, () => json(500, { error: 'reset failed' })); }
      case 'unmute': { const h = acctOf(name); if (h) { delete mutes[h]; saveBans(); } const c = clientByName(name) || (h && clientByAcct(h)); if (c) { const p = world.ents.get(c.pid); if (p) { p.muteUntil = 0; if (p.ch) p.ch.muteUntil = 0; } } return json(200, { unmuted: name }); }
      case 'say': { const txt = String(q.get('text') || body.text || '').replace(/[\u0000-\u001f]/g, '').slice(0, 200); if (!txt) return json(400, { error: 'text is empty' }); for (const c of clients) if (c.joined) world.msg(c.pid, '[Server] ' + txt, 'sys'); return json(200, { said: txt }); }
      case 'reports': return json(200, { reports: CASES.list('all').filter(c => c.type === 'report').slice(0, 100).map(c => ({ at: c.made, from: c.reporter && c.reporter.rider, about: c.subject.rider, what: c.text, case: c.id, decided: c.decision ? c.decision.action : null })) });
      case 'cases': return json(200, { ai: CASES.aiOn ? AI.model : null, cases: CASES.list(q.get('status') || body.status || 'open') });
      case 'review': { const id = String(q.get('id') || body.id || ''); if (!CASES.get(id)) return json(404, { error: 'no such case' }); if (!CASES.aiOn) return json(400, { error: 'AI review is off: set ANTHROPIC_API_KEY on the server' }); CASES.review(id); return json(200, { reviewing: id }); }
      case 'decide': {
        const id = String(body.id || q.get('id') || ''), c = CASES.get(id); if (!c) return json(404, { error: 'no such case' }); if (c.decision) return json(409, { error: 'this case is already decided' });
        const d = { action: String(body.action || q.get('action') || ''), minutes: +(body.minutes || q.get('minutes')) || 0, hours: +(body.hours || q.get('hours')) || 0, note: String(body.note || q.get('note') || '').slice(0, 300), followedAi: !!(c.ai && c.ai.recommendation === body.action) };
        if (!ACTIONS.includes(d.action)) return json(400, { error: 'action must be one of ' + ACTIONS.join(', ') });
        act(c, d); CASES.decide(id, d); return json(200, { decided: id, action: d.action });
      }
      case 'bans': return json(200, bans);
      default: return json(404, { error: 'unknown: use status, players, kick, ban, unban, mute, unmute, say, reports, cases, review, decide or bans' });
    }
  };
  const q = new URL(req.url, 'http://x').searchParams;
  if (req.method !== 'POST') return run(q, {});
  let raw = ''; req.setEncoding('utf8');
  req.on('data', (d) => { raw += d; if (raw.length > 8192) { req.destroy(); } });
  req.on('end', () => { let body = {}; try { body = raw ? JSON.parse(raw) : {}; } catch (e) { return json(400, { error: 'body must be JSON' }); } run(q, body && typeof body === 'object' ? body : {}); });
}

// ---------------- the world ----------------
const world = new S.World({ seed: (Math.random() * 1e9) | 0, online: true });
const host = new H.Host(world);
const WORLD_FILE = path.join(DATA_DIR, 'world.json');        // gangs, mail and the market
try { world.importShared(JSON.parse(fs.readFileSync(WORLD_FILE, 'utf8'))); } catch (e) { }
world.nameExists = (n) => typeof n === 'string' && own(names, n.toLowerCase());
function saveWorld(sync) { try { const text = JSON.stringify(world.exportShared()); if (sync) writeAtomicSync(WORLD_FILE, text); else writeAtomic(WORLD_FILE, text); } catch (e) { console.error('world save failed', e.message); } }
for (let i = 0; i < 4; i++) {                                    // a few riders so a fresh server isn't empty
  const cls = ['warden', 'hexer', 'lamplighter', 'drifter'][i];
  const bc = world.newChar(cls, D.BOTNAMES[i * 3]); bc.lvl = 2 + i * 2; bc.bags.push({ k: 'con', id: 'snakeoil', n: 'Snake Oil', c: 20, v: 10 });
  const b = world.addPlayer(bc, { bot: true, ai: 'wander' }); world.recalc(b); b.hp = b.mhp; b.x = (Math.random() - 0.5) * 200; b.z = 60 + Math.random() * 150; b.y = W.zoneHeight(b.x, b.z);
}
// 0.70.2: /report Name what happened, kept for the keeper (DATA_DIR/reports.jsonl, or /admin/reports)
if (S.World.SLASH) S.World.SLASH.report = (w, p, a) => {
  const m = /^(\S+)\s*([\s\S]*)$/.exec(a || ''); if (!m) return w.msg(p.id, 'Type /report Name and what happened.', 'err');
  p.repT = (p.repT || []).filter(t => w.t - t < 600); if (p.repT.length >= 5) return w.msg(p.id, 'You have sent enough reports for now.', 'err'); p.repT.push(w.t);
  const about = m[1].slice(0, 20), h = acctOf(about), me = [...clients].find(c => c.pid === p.id);
  if (!h) return w.msg(p.id, 'There is no rider named ' + about + ' on this server.', 'err');
  if (me && h === me.h) return w.msg(p.id, 'You can\'t report yourself.', 'err');
  CASES.add({ type: 'report', subject: who(h, about), reporter: me ? who(me.h, p.name) : { rider: p.name }, text: m[2].slice(0, 300) || '(no details)', context: contextFor(about, p.name), map: p.map });
  w.msg(p.id, 'Thanks. Your report about ' + about + ' went to the server keeper.', 'sys');
};
// 0.70.3: a line the filter refused (slurs, hate, threats) opens or joins a case for the keeper
S.World.onChatStrike = (w, p, txt, n) => {
  const me = [...clients].find(c => c.pid === p.id); if (!me) return;
  CASES.add({ type: 'strike', subject: who(me.h, p.name), text: 'The chat filter refused a line (' + n + ' strike' + (n === 1 ? '' : 's') + ' in 10 minutes).', context: contextFor(p.name).concat([{ at: new Date().toISOString().slice(0, 19).replace('T', ' '), from: p.name, k: 'refused', txt: String(txt).slice(0, 200) }]) });
};
const clients = new Set();
const byTok = new Map();
const perIp = new Map();

function persist(c, sync) {
  const p = world.ents.get(c.pid); if (!p) return;
  const list = loadAcct(c.h).slice(); const i = list.findIndex(x => x.name === p.ch.name);
  const ch = JSON.parse(JSON.stringify(p.ch));
  if (i >= 0) list[i] = ch; else list.push(ch);
  saveAcct(c.h, list, sync);
}
// the player's address (security 7). Behind a proxy (TRUST_PROXY=1) only an address the proxy itself wrote counts:
// on Azure the front end's X-Client-IP, which it overwrites on every request (a player can't forge it); elsewhere
// the last X-Forwarded-For entry, the one the nearest proxy added (earlier entries come from the player). Ports
// (Azure adds one) and IPv6 brackets are dropped. The same address serves HTTP, websocket upgrades and every limit.
function cleanIp(v) {
  let ip = String(v || '').trim();
  const v4 = /^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/.exec(ip); if (v4) ip = v4[1];
  const v6 = /^\[([0-9a-f:.]+)\](?::\d+)?$/i.exec(ip); if (v6) ip = v6[1];
  ip = ip.replace(/^::ffff:/i, '');
  return require('net').isIP(ip) ? ip.toLowerCase() : '';
}
function ipOf(req) {
  let ip = '';
  if (TRUST_PROXY) {
    if (ON_AZURE) { ip = cleanIp(req.headers['x-client-ip']); if (!ip) secLog('proxy-xff', '-', 'warning: no X-Client-IP header from Azure\'s front end; using X-Forwarded-For'); }
    if (!ip) { const xf = String(req.headers['x-forwarded-for'] || '').split(',').map(x => x.trim()).filter(Boolean); ip = cleanIp(xf[xf.length - 1]); }
    // security 7: behind the proxy with neither header, the socket address is the proxy's own, shared by everyone.
    // Per-address limits are skipped for it (so players aren't all counted as one) and a warning is logged.
    if (!ip) { secLog('proxy-none', '-', 'warning: no client address headers behind the proxy; per-address limits skipped for this connection'); return 'unknown'; }
  }
  return ip || cleanIp(req.socket && req.socket.remoteAddress) || 'unknown';
}
const rosterOf = (h) => loadAcct(h).map(ch => ({ name: ch.name, cls: ch.cls, race: ch.race, side: ch.side, lvl: ch.lvl, look: ch.look, zone: ch.zone }));
// the account a token belongs to: a signed-in session, or (only when REQUIRE_LOGIN=0) an old rider key
function acctFor(token) {
  const s = A.resolve(token); if (s) return s.acct;
  if (!REQUIRE_LOGIN && typeof token === 'string' && /^[a-f0-9]{48}$/.test(token)) return hashTok(token);
  return null;
}
// 0.70.3: the messages a page may send before riding: sign up, sign in, change password, sign out, appeal a ban,
// list riders. Each gets one answer and the connection closes.
function preJoin(ws, c, m) {
  const send = (o) => { try { ws.send(JSON.stringify(o), true); } catch (e) { } ws.close(1000); };
  const authed = (r) => {
    if (r.err) return send({ t: 'err', txt: r.err, needTos: r.needTos ? TOS_VERSION : undefined });
    const b = banned('acct', r.acct); if (b) { const i = banInfo(r.acct, b); return send({ t: 'auth', token: r.token, user: r.user, list: rosterOf(r.acct), banned: i.txt, appeal: i.appeal }); }
    send({ t: 'auth', token: r.token, user: r.user, list: rosterOf(r.acct), tos: TOS_VERSION });
  };
  const fail = (e) => { console.error('account error', e && e.message); send({ t: 'err', txt: 'Something went wrong. Try again.' }); };
  switch (m.c) {
    case 'register': if (banned('ip', c.ip)) return send({ t: 'err', txt: 'New accounts can\'t be made from this address.' }); return A.register(m, c.ip).then(authed, fail);
    case 'login': return A.login(m, c.ip).then(authed, fail);
    case 'passwd': return A.passwd(m, c.ip).then(authed, fail);
    case 'logout': A.logout(m.token); return send({ t: 'bye' });
    case 'roster': { const h = acctFor(m.token); return send({ t: 'roster', list: h ? rosterOf(h) : [], user: h ? A.userOf(h) : null }); }
    case 'appeal': {
      const s = A.resolve(m.token); if (!s) return send({ t: 'err', txt: 'Sign in to appeal.' });
      const b = banned('acct', s.acct); if (!b) return send({ t: 'err', txt: 'This account isn\'t banned.' });
      const i = banInfo(s.acct, b); if (i.appeal !== 'can') return send({ t: 'err', txt: i.txt });
      let text = typeof m.text === 'string' ? m.text.replace(/[\u0000-\u0009\u000b-\u001f]/g, '').trim().slice(0, 1200) : '';
      if (text.length < 20) return send({ t: 'err', txt: 'Tell the keeper a little more (at least 20 characters).' });
      if (D.chatFilter) { const f = D.chatFilter(text.replace(/\n/g, ' ')); if (!f.ok && /Links/.test(f.why)) return send({ t: 'err', txt: 'Please leave links out of your appeal.' }); }
      const orig = b.caseId ? CASES.get(b.caseId) : null;
      CASES.add({ type: 'appeal', subject: who(s.acct, b.name), text, ban: { until: b.until, why: b.why, made: b.made, caseId: b.caseId }, context: orig ? orig.context.slice(-40) : [] });
      console.log('appeal from', s.user);
      return send({ t: 'appealed', txt: 'Your appeal went to the keeper. Sign in later to see the answer.' });
    }
  }
  return ws.close(1008);
}
function join(ws, c, m) {
  if (m && ['register', 'login', 'passwd', 'logout', 'roster', 'appeal'].includes(m.c)) return preJoin(ws, c, m);
  if (!m || m.c !== 'join') return ws.close(1008);
  if (m.v !== D.VERSION) { ws.send(JSON.stringify({ t: 'err', txt: 'This page is version ' + String(m.v).slice(0, 8) + ' and the server runs ' + D.VERSION + '. Reload the page.' })); return ws.close(1008); }
  let token = typeof m.token === 'string' && /^[a-f0-9]{48}$/.test(m.token) ? m.token : '';
  let h = acctFor(token);
  if (!h) {
    if (REQUIRE_LOGIN) { ws.send(JSON.stringify({ t: 'err', txt: 'Sign in to ride on this server.', signin: 1 })); return ws.close(4002); }
    token = crypto.randomBytes(24).toString('hex'); h = hashTok(token);
  }
  const bn = banned('acct', h) || banned('ip', c.ip); if (bn) { const i = banInfo(banned('acct', h) ? h : null, bn); ws.send(JSON.stringify({ t: 'err', txt: i.txt, banned: 1, appeal: i.appeal })); return ws.close(4003); }
  const name = typeof m.name === 'string' ? m.name.trim().replace(/\s+/g, ' ') : '';
  if (!NAME_RE.test(name) || BAD.test(name)) { ws.send(JSON.stringify({ t: 'err', txt: 'Names are 2 to 14 letters (spaces, hyphens and apostrophes allowed).' })); return ws.close(1008); }
  if (D.nameAllowed && !D.nameAllowed(name)) { ws.send(JSON.stringify({ t: 'err', txt: 'That rider name isn\'t allowed here. Pick another.' })); return ws.close(1008); }
  const key = name.toLowerCase();
  if (own(names, key) && names[key] !== h) { ws.send(JSON.stringify({ t: 'err', txt: 'That name is taken on this server. Make a character with another name.' })); return ws.close(1008); }
  // one connection per token: a second tab takes over from the first (0.70.1: before the
  // account is read, so the new tab gets what the old one just saved)
  const old = byTok.get(h); if (old) { old.ws.send(JSON.stringify({ t: 'err', txt: 'This character signed in somewhere else.' })); old.ws.close(4000); }
  const list = loadAcct(h);
  let ch = list.find(x => x && x.name === name);
  if (!ch) {
    if (!own(D.CLASSES, m.cls)) { ws.send(JSON.stringify({ t: 'err', txt: 'Unknown class.' })); return ws.close(1008); }
    if (list.length >= 8) { ws.send(JSON.stringify({ t: 'err', txt: 'This account already has 8 riders on this server.' })); return ws.close(1008); }
    ch = world.newChar(m.cls, name, D.raceKey(m.race), m.side === 'confed' ? 'confed' : 'union', m.look); list.push(ch); saveAcct(h, list);
    names[key] = h; saveNames();
  }
  const pid = host.join(ch);
  if (mutes[h] && mutes[h] > Date.now()) { const pe = world.ents.get(pid); if (pe) pe.muteUntil = mutes[h]; }
  noteShared(c.ip, h);
  c.pid = pid; c.h = h; c.user = A.userOf(h); c.joined = true; c.lastPos = Date.now(); byTok.set(h, c);
  c.saveAt = Date.now() + 3000 + Math.random() * SAVE_EVERY;           // 0.70.1: saves are spread over the half minute
  ws.send(JSON.stringify({ t: 'joined', you: pid, token, user: c.user, now: Date.now() }));   // 0.72 now: the page's calendar and weather follow the server's clock
  deliverNotices(c);
  world.ev({ e: 'msg', txt: name + ' rides into the Reach.', k: 'sys', map: 'zone', inst: 0 });
  console.log(`${name} (${ch.cls} ${ch.lvl}) joined, ${clients.size} connected`);
}

// security 7: if many different accounts ride from one address, the proxy headers may be misread (everyone would
// look like one address); log a warning so the keeper can check
const sharedSeen = new Map();
function noteShared(ip, h) {
  if (ip === 'unknown') return; const now = Date.now(), m = sharedSeen.get(ip) || new Map(); m.set(h, now);
  for (const [k, t] of m) if (now - t > 600e3) m.delete(k);
  sharedSeen.set(ip, m); if (sharedSeen.size > 5000) sharedSeen.clear();
  if (m.size >= 6) secLog('shared-ip', ip, 'warning: ' + m.size + ' different accounts rode from this address in 10 minutes; check that the proxy headers give each player\'s own address');
}
// security 6: new connections per address in the last minute
const connTimes = new Map();
function connRate(ip) { const now = Date.now(), a = (connTimes.get(ip) || []).filter(t => now - t < 60e3); a.push(now); connTimes.set(ip, a); return a.length; }
setInterval(() => { const now = Date.now(); for (const [ip, a] of connTimes) if (!a.length || now - a[a.length - 1] > 60e3) connTimes.delete(ip); }, 60e3).unref();
// security 6: every few seconds, ping each page and close connections that went silent, that can't keep up, or
// (only when IDLE_MINUTES is set) riders who have sent nothing for that long
setInterval(() => {
  const now = Date.now(); let dead = 0, riding = 0;
  for (const c of clients) if (c.joined) riding++;
  for (const c of clients) {
    const ws = c.ws; if (!ws.open) continue;
    if (now - ws.lastPing >= DEAD_MS / 3) { ws.lastPing = now; try { ws.socket.write(Buffer.from([0x89, 0])); } catch (e) { } }
    if (now - ws.lastIn > DEAD_MS) { dead++; secLog('dead', c.ip, 'closed a connection that stopped answering'); ws.close(1001); continue; }
    if (ws.socket.writableLength > 1 << 20) { ws.slowSince = ws.slowSince || now; if (now - ws.slowSince > SLOW_MS) { secLog('slow', c.ip, 'closed a connection that could not keep up'); ws.close(1008); continue; } }
    else ws.slowSince = 0;
    if (IDLE_MIN > 0 && c.joined) {
      const idle = now - c.lastAct, limit = IDLE_MIN * 60e3, warnAt = Math.max(limit - 120e3, limit * 0.8);
      if (idle > limit) { try { ws.send(JSON.stringify({ t: 'err', txt: 'You were away for ' + IDLE_MIN + ' minutes, so you rode out of town. Your rider is saved. Reload the page to ride again.' }), true); } catch (e) { } ws.close(4004); continue; }
      if (idle > warnAt && !c.idleWarned) {
        c.idleWarned = true; const left = Math.max(1, Math.round((limit - idle) / 60e3));
        try { ws.send(JSON.stringify({ t: 'err', txt: 'You have been still a while. Move or type in the next ' + left + ' minute' + (left > 1 ? 's' : '') + ' to stay in town.' })); } catch (e) { }
        try { world.msg(c.pid, 'Still there, partner? Move or type in the next ' + left + ' minute' + (left > 1 ? 's' : '') + ', or you ride out of town (your rider is saved).', 'err'); } catch (e) { }
      }
    }
  }
  if (dead >= 5 && dead * 2 >= riding) console.error('security: warning: ' + dead + ' of ' + riding + ' riders went silent at once; if this repeats, pings or keep-alives may not be getting through the proxy');
}, 2000).unref();
server.on('upgrade', (req, socket) => {
  socket.on('error', () => { });
  if ((req.url || '').split('?')[0] !== '/ws' || String(req.headers.upgrade || '').toLowerCase() !== 'websocket') { socket.destroy(); return; }
  // only the game's own page may open a connection: exact match on the normalized Origin; no Origin header is refused
  const origin = req.headers.origin === undefined ? '' : String(req.headers.origin).trim().toLowerCase();
  if (ALLOWED_ORIGINS.length && !ALLOWED_ORIGINS.includes(origin)) { secLog('origin', ipOf(req), 'refused a connection from ' + (origin ? origin.slice(0, 80) : 'a page with no Origin header')); socket.end('HTTP/1.1 403 Forbidden\r\n\r\n'); return; }
  const ip = ipOf(req);   // 0.70.3: a barred address may still sign in to read its ban and appeal; riding and new accounts are refused in join()
  const known = ip !== 'unknown';
  if (known && connRate(ip) > CONN_PER_MIN) { secLog('conn-rate', ip, 'refused: more than ' + CONN_PER_MIN + ' new connections in a minute'); socket.end('HTTP/1.1 429 Too Many Requests\r\n\r\n'); return; }
  if (clients.size >= MAX_CLIENTS) { secLog('full', ip, 'refused: the server is full (' + MAX_CLIENTS + ')'); socket.end('HTTP/1.1 503 Service Unavailable\r\n\r\n'); return; }
  if (known && (perIp.get(ip) || 0) >= MAX_PER_IP) { secLog('per-ip', ip, 'refused: ' + MAX_PER_IP + ' connections already open from this address'); socket.end('HTTP/1.1 503 Service Unavailable\r\n\r\n'); return; }
  const ws = wsAccept(req, socket, ip); if (!ws) return;
  perIp.set(ip, (perIp.get(ip) || 0) + 1);
  const c = { ws, ip, pid: 0, h: '', joined: false, lastPos: 0, lastAct: Date.now() };
  clients.add(c);
  const jt = setTimeout(() => { if (!c.joined) ws.close(1008); }, JOIN_TIMEOUT); jt.unref();
  ws.onmessage = (m) => {
    if (!c.joined) return join(ws, c, m);
    if (!m || typeof m.c !== 'string') return;
    if (m.c === 'hb') return;                                  // the page's keep-alive: a sign of life (any frame is), not of play
    c.lastAct = Date.now(); c.idleWarned = false;
    let dt = 0.1;
    if (m.c === 'pos') { const now = Date.now(); dt = Math.min(0.5, Math.max(0, (now - c.lastPos) / 1000)); c.lastPos = now; }   // real time since the last position (sim.setPos keeps the allowance)
    else if (m.c === 'chat') logChat(c, m.txt);
    host.command(c.pid, m, dt);
  };
  ws.onclose = () => {
    clearTimeout(jt); clients.delete(c);
    const n = (perIp.get(ip) || 1) - 1; if (n > 0) perIp.set(ip, n); else perIp.delete(ip);
    if (c.joined) {
      const p = world.ents.get(c.pid);
      if (byTok.get(c.h) === c) byTok.delete(c.h);
      persist(c);
      host.leave(c.pid);
      if (p) console.log(`${p.name} left, ${clients.size} connected`);
    }
  };
});

// ---------------- loop ----------------
let tickN = 0, last = Date.now(), acc = 0;
setInterval(() => {
  const now = Date.now(); acc += Math.min(0.25, (now - last) / 1000); last = now;
  while (acc >= TICK) {
    acc -= TICK;
    const t0 = NET_STATS ? process.hrtime.bigint() : 0n;
    try { host.step(TICK); } catch (e) { console.error('tick error', e && e.stack); }
    if (++tickN % SNAP_EVERY === 0) for (const c of clients) {
      if (!c.joined) continue;
      try { const m = host.build(c.pid); if (m) c.ws.send(JSON.stringify(m)); } catch (e) { console.error('snapshot error', e && e.message); }
    }
    if (NET_STATS) { stat.ms += Number(process.hrtime.bigint() - t0) / 1e6; stat.n++; }
  }
}, 1000 / 60);
// 0.70.1: what an operator needs to see how full the server is (NET_STATS=1)
const stat = { ms: 0, n: 0, sent: 0, raw: 0 };
if (NET_STATS) setInterval(() => {
  let z = 0, on = 0; for (const c of clients) if (c.joined) { on++; if (c.ws.deflate) z++; }
  const ds = net.sent - stat.sent, dr = net.raw - stat.raw; stat.sent = net.sent; stat.raw = net.raw;
  console.log(`stats: ${on} riders (${z} compressed), tick ${(stat.ms / Math.max(1, stat.n)).toFixed(1)} ms of ${(TICK * 1000).toFixed(0)}, out ${(ds / 10240).toFixed(0)} KB/s (${(dr / 10240).toFixed(0)} KB/s before compression)`);
  stat.ms = 0; stat.n = 0;
}, 10000).unref();
// 0.70.1: each rider is saved every 30 s at their own moment, a few a second rather than all at once
setInterval(() => { const now = Date.now(); for (const c of clients) if (c.joined && now >= c.saveAt) { c.saveAt = now + SAVE_EVERY; persist(c); } }, 1000).unref();
setInterval(() => saveWorld(), 30000).unref();
// 0.70.2: on a restart everyone is saved at once and told; their pages reconnect by themselves when the server is back
let stopping = false;
function saveAll() { for (const c of clients) if (c.joined) { try { persist(c, true); } catch (e) { } } try { saveWorld(true); } catch (e) { } try { saveNames(true); saveBans(true); A.save(true); CASES.save(true); } catch (e) { } }
function shutdown() {
  if (stopping) return; stopping = true; saveAll();
  for (const c of clients) { try { c.ws.send(JSON.stringify({ t: 'err', txt: 'The server is restarting. Your rider is saved; the page will reconnect.' })); c.ws.close(1012); } catch (e) { } }
  setTimeout(() => process.exit(0), 300).unref();
}
process.on('SIGINT', shutdown); process.on('SIGTERM', shutdown);
// a crash still saves everyone before the host restarts the server
// security 5: a failed promise somewhere (a sign-in, a keeper call) is logged, not allowed to stop the server for everyone
process.on('unhandledRejection', (e) => console.error('unhandled error', e && e.message));
process.on('uncaughtException', (e) => { console.error('crash', e && e.stack); if (!stopping) { stopping = true; saveAll(); } process.exit(1); });

prewarm();

server.listen(PORT, () => console.log(`Tombstone: Americana ${D.VERSION} server on port ${PORT}` + (SERVE_STATIC ? ` (game at http://localhost:${PORT})` : ' (matches only)') + `, saves in ${DATA_DIR}` +
  `, compression ${NO_DEFLATE ? 'off' : 'on'}` + (REQUIRE_LOGIN ? ', accounts required' : ', rider keys allowed') + (CASES.aiOn ? ', AI review on (' + AI.model + ')' : ', AI review off') + (ON_AZURE ? ', on Azure' : '') + (ADMIN_STRONG ? ', keeper tools on' : ADMIN_KEY ? ', keeper tools OFF (ADMIN_KEY needs 16+ characters with at least 8 different ones)' : '')));
