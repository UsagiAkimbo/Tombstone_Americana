// 0.70.3 accounts: a username and password per player. Passwords are never stored, only a scrypt hash with its own
// salt. Signing in gives the browser a session token (kept 30 days from the last visit); the riders belong to the
// account, so the same riders come up from any browser. Old rider keys (0.70.2) can be joined to a new account.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');

const USER_RE = /^[A-Za-z0-9][A-Za-z0-9_.-]{2,19}$/;
const RESERVED = /admin|moderator|keeper|claude|anthropic|support|official|staff|system|server|sheriff/i;
const COMMON = new Set(['password', 'password1', 'password123', '12345678', '123456789', '1234567890', 'qwerty123', 'qwertyuiop', 'iloveyou', 'letmein1', 'abc12345', '11111111', '00000000', 'football', 'baseball', 'sunshine', 'princess', 'welcome1', 'monkey123', 'dragon123', 'tombstone', 'americana', 'cowboy123', 'password!', 'passw0rd', 'trustno1', 'starwars', 'whatever', 'computer', 'superman', 'michael1', 'shadow123']);
const SESSION_DAYS = 30, MAX_FAILS = 6, LOCK_MS = 15 * 60e3, IP_WINDOW = 10 * 60e3, IP_MAX = 20, IP_MAKE = 6;   // per address in 10 minutes: wrong passwords, new accounts (a whole house or school can share one address)
// password hashing (his decision, Dec 26): scrypt N=2^14, r=8, p=5, always through the async call. Hashes made
// before that (p=1, no kdf field) still work and are rehashed at the next good sign-in. At most HASH_MAX hashes run
// at once; up to HASH_QUEUE more wait their turn; past that a sign-in is told the server is busy.
const KDF_NEW = { N: 16384, r: 8, p: 5 }, KDF_OLD = { N: 16384, r: 8, p: 1 }, MAXMEM = 64 * 1024 * 1024;
const HASH_MAX = 2, HASH_QUEUE = 40;

module.exports = function makeAccounts(o) {
  const { dir, writeAtomic, writeAtomicSync, hashTok, nameAllowed, acctHasRiders } = o;
  const log = typeof o.log === 'function' ? o.log : () => { };   // security 13: failed sign-ins (the name only, cleaned; never a password)
  const safeName = (u) => String(u || '').replace(/[^A-Za-z0-9_.-]/g, '?').slice(0, 20) || '(blank)';
  const FILE = path.join(dir, 'accounts.json'), SFILE = path.join(dir, 'sessions.json');
  let users = {}, sessions = {};
  try { const a = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (a && a.users) users = a.users; } catch (e) { }
  // for a rollback: before any password is rehashed with p=5, keep one copy of the accounts as the older server
  // reads them (accounts.before-p5.json, written once, next to accounts.json)
  try { const BK = path.join(dir, 'accounts.before-p5.json'); if (fs.existsSync(FILE) && !fs.existsSync(BK) && !Object.values(users).some(U => U && U.kdf)) fs.copyFileSync(FILE, BK); } catch (e) { console.error('accounts backup failed', e.message); }
  try { const s = JSON.parse(fs.readFileSync(SFILE, 'utf8')); if (s && s.sessions) sessions = s.sessions; } catch (e) { }
  const byAcct = new Map(); for (const k in users) byAcct.set(users[k].acct, k);
  const ipTries = new Map();
  let sDirty = false;
  const save = (sync) => {
    const a = JSON.stringify({ users }), s = JSON.stringify({ sessions });
    if (sync) { try { writeAtomicSync(FILE, a); writeAtomicSync(SFILE, s); } catch (e) { console.error('accounts save failed', e.message); } }
    else { writeAtomic(FILE, a); writeAtomic(SFILE, s); }
    sDirty = false;
  };
  setInterval(() => { if (sDirty) { const s = JSON.stringify({ sessions }); writeAtomic(SFILE, s); sDirty = false; } }, 60e3).unref();
  let hashing = 0; const waiting = [];
  const takeSlot = () => { if (hashing < HASH_MAX) { hashing++; return Promise.resolve(); } if (waiting.length >= HASH_QUEUE) { log('busy', '-', 'sign-in refused: ' + HASH_QUEUE + ' password checks already waiting'); return Promise.reject(Object.assign(new Error('busy'), { busy: true })); } return new Promise((r) => waiting.push(r)); };
  const giveSlot = () => { const next = waiting.shift(); if (next) next(); else hashing--; };
  const kdfOf = (U) => (U && U.kdf && [U.kdf.N, U.kdf.r, U.kdf.p].every(Number.isInteger)) ? U.kdf : KDF_OLD;
  const scrypt = async (pass, salt, kdf) => {
    await takeSlot();
    try { const { N, r, p } = kdf || KDF_NEW; return await new Promise((res, rej) => crypto.scrypt(String(pass).normalize('NFKC'), salt, 32, { N, r, p, maxmem: MAXMEM }, (e, k) => e ? rej(e) : res(k))); }
    finally { giveSlot(); }
  };
  // a new hash for an account, with the settings it was made with
  const setPass = async (U, pass) => { const salt = crypto.randomBytes(16); U.salt = salt.toString('base64'); U.hash = (await scrypt(pass, salt, KDF_NEW)).toString('base64'); U.kdf = Object.assign({}, KDF_NEW); };
  const BUSY = { err: 'The server is busy signing riders in. Try again in a moment.' };
  const guard = (fn) => async function () { try { return await fn.apply(this, arguments); } catch (e) { if (e && e.busy) return BUSY; throw e; } };
  const own = (ob, k) => Object.prototype.hasOwnProperty.call(ob, k);
  // counts per address: only wrong passwords and new accounts count, so good sign-ins from a shared address never lock it
  function ipCount(kind, ip, add) {
    if (ip === 'unknown') return 0;   // no real address (proxy headers missing): only the per-account limits apply
    const k = kind + ip, now = Date.now(), a = (ipTries.get(k) || []).filter(t => now - t < IP_WINDOW);
    if (add) a.push(now); if (a.length) ipTries.set(k, a); else ipTries.delete(k); return a.length;
  }
  setInterval(() => { const now = Date.now(); for (const [k, a] of ipTries) if (!a.length || now - a[a.length - 1] > IP_WINDOW) ipTries.delete(k); }, 60e3).unref();
  function newSession(acct, user) {
    const token = crypto.randomBytes(24).toString('hex');
    sessions[hashTok(token)] = { acct, user, exp: Date.now() + SESSION_DAYS * 864e5, made: Date.now() }; sDirty = true;
    // tidy expired sessions now and then
    if (Math.random() < 0.05) { const now = Date.now(); for (const k in sessions) if (sessions[k].exp < now) delete sessions[k]; }
    return token;
  }
  function checkNew(user, pass) {
    if (typeof user !== 'string' || !USER_RE.test(user)) return 'Usernames are 3 to 20 letters, digits, dots, dashes or underscores, starting with a letter or digit.';
    if (RESERVED.test(user) || (nameAllowed && !nameAllowed(user))) return 'That username isn\'t allowed. Pick another.';
    if (typeof pass !== 'string' || pass.length < 8) return 'Passwords need at least 8 characters.';
    if (pass.length > 128) return 'Passwords can be at most 128 characters.';
    if (pass.toLowerCase() === user.toLowerCase() || COMMON.has(pass.toLowerCase())) return 'That password is too easy to guess. Pick another.';
    return null;
  }
  return {
    USER_RE,
    // { user, pass, agree, tos, legacyToken }
    register: guard(async function (m, ip) {
      if (ipCount('m', ip) >= IP_MAKE) { log('limit', ip, 'new account refused: too many from this address'); return { err: 'Too many new accounts from this address. Wait a few minutes.' }; }
      const user = String(m.user || '').trim(), pass = m.pass;
      const bad = checkNew(user, pass); if (bad) return { err: bad };
      if (m.tos !== o.TOS_VERSION || m.agree !== true) return { err: 'Please read and agree to the Terms of Service first.' };
      const key = user.toLowerCase(); if (own(users, key)) return { err: 'That username is taken. Pick another, or sign in.' };
      let acct = crypto.randomBytes(20).toString('hex');
      if (typeof m.legacyToken === 'string' && /^[a-f0-9]{48}$/.test(m.legacyToken)) {   // bring riders made before accounts along
        const h = hashTok(m.legacyToken); if (!byAcct.has(h) && acctHasRiders(h)) acct = h;
      }
      const salt = crypto.randomBytes(16);
      const hash = await scrypt(pass, salt, KDF_NEW);
      if (own(users, key)) return { err: 'That username is taken. Pick another, or sign in.' };
      users[key] = { u: user, salt: salt.toString('base64'), hash: hash.toString('base64'), kdf: Object.assign({}, KDF_NEW), acct, made: new Date().toISOString(), tos: o.TOS_VERSION, tosAt: new Date().toISOString(), fails: 0, lockUntil: 0 };
      byAcct.set(acct, key); ipCount('m', ip, true); save();
      return { token: newSession(acct, user), user, acct };
    }),
    login: guard(async function (m, ip) {
      if (ipCount('f', ip) >= IP_MAX) { log('limit', ip, 'sign-in refused: too many wrong passwords from this address'); return { err: 'Too many tries from this address. Wait a few minutes.' }; }
      const key = String(m.user || '').trim().toLowerCase(), U = own(users, key) ? users[key] : null;
      if (U && U.lockUntil > Date.now()) return { err: 'Too many wrong passwords. Try again in ' + Math.ceil((U.lockUntil - Date.now()) / 60000) + ' minutes.' };
      // the same work for a missing user, so timing doesn't tell which usernames exist
      const salt = U ? Buffer.from(U.salt, 'base64') : crypto.randomBytes(16), kdf = U ? kdfOf(U) : KDF_NEW;
      const pass = typeof m.pass === 'string' ? m.pass.slice(0, 128) : '';
      const k = await scrypt(pass, salt, kdf);
      if (!U || !crypto.timingSafeEqual(k, Buffer.from(U.hash, 'base64'))) {
        if (U && kdf.p < KDF_NEW.p) await scrypt(pass, salt, { N: kdf.N, r: kdf.r, p: KDF_NEW.p - kdf.p });   // pad an old-style check to the new cost
        ipCount('f', ip, true);
        if (U) { U.fails = (U.fails || 0) + 1; if (U.fails >= MAX_FAILS) { U.lockUntil = Date.now() + LOCK_MS; U.fails = 0; log('lock', ip, 'account ' + safeName(U.u) + ' locked for 15 minutes after ' + MAX_FAILS + ' wrong passwords'); } save(); }
        log('login', ip, 'failed sign-in for ' + safeName(m.user) + (U ? '' : ' (no such account)'));
        return { err: 'Wrong username or password.' };
      }
      U.fails = 0; U.lockUntil = 0; U.last = new Date().toISOString();
      if (kdf.p !== KDF_NEW.p || kdf.N !== KDF_NEW.N || kdf.r !== KDF_NEW.r) await setPass(U, pass);   // an old hash is upgraded now that the password is known
      if (m.tos === o.TOS_VERSION && m.agree === true && U.tos !== o.TOS_VERSION) { U.tos = o.TOS_VERSION; U.tosAt = new Date().toISOString(); }
      save();
      if (U.tos !== o.TOS_VERSION) return { needTos: true, err: 'The Terms of Service have changed. Please read and agree to them to go on.' };
      return { token: newSession(U.acct, U.u), user: U.u, acct: U.acct };
    }),
    // the keeper sets a one-time password for a player who forgot theirs (no email yet); every session ends
    keeperReset: guard(async function (user) {
      const key = String(user || '').trim().toLowerCase(), U = own(users, key) ? users[key] : null; if (!U) return null;
      const words = ['dust', 'spur', 'mesa', 'lasso', 'canyon', 'cactus', 'saddle', 'lantern', 'coyote', 'river', 'pistol', 'badge'];
      const pick = () => words[crypto.randomInt(words.length)];
      const temp = pick() + '-' + pick() + '-' + crypto.randomInt(100, 1000);
      await setPass(U, temp);
      U.fails = 0; U.lockUntil = 0; for (const h in sessions) if (sessions[h].acct === U.acct) delete sessions[h];
      save(); return { user: U.u, temp };
    }),
    passwd: guard(async function (m, ip) {
      const s = this.resolve(m.token); if (!s) return { err: 'Sign in again first.' };
      const key = s.user.toLowerCase(), U = users[key]; if (!U) return { err: 'Sign in again first.' };
      // security 4: guessing the current password counts like wrong sign-ins (per address and per account), so a
      // stolen session can't be used to find the password
      if (ipCount('f', ip) >= IP_MAX) { log('limit', ip, 'password change refused: too many wrong passwords from this address'); return { err: 'Too many tries from this address. Wait a few minutes.' }; }
      if (U.lockUntil > Date.now()) return { err: 'Too many wrong passwords. Try again in ' + Math.ceil((U.lockUntil - Date.now()) / 60000) + ' minutes.' };
      const k = await scrypt(typeof m.old === 'string' ? m.old.slice(0, 128) : '', Buffer.from(U.salt, 'base64'), kdfOf(U));
      if (!crypto.timingSafeEqual(k, Buffer.from(U.hash, 'base64'))) {
        ipCount('f', ip, true); U.fails = (U.fails || 0) + 1;
        if (U.fails >= MAX_FAILS) { U.lockUntil = Date.now() + LOCK_MS; U.fails = 0; log('lock', ip, 'account ' + safeName(U.u) + ' locked for 15 minutes after ' + MAX_FAILS + ' wrong passwords'); }
        save(); log('login', ip, 'wrong current password in a password change for ' + safeName(U.u));
        return { err: 'Your current password is wrong.' };
      }
      U.fails = 0;
      const bad = checkNew(U.u, m.pass); if (bad) return { err: bad };
      await setPass(U, m.pass);
      for (const h in sessions) if (sessions[h].acct === U.acct) delete sessions[h];   // sign out everywhere else
      save();
      return { token: newSession(U.acct, U.u), user: U.u, acct: U.acct };
    }),
    logout(token) { if (typeof token === 'string') { const h = hashTok(token); if (sessions[h]) { delete sessions[h]; sDirty = true; } } },
    resolve(token) {
      if (typeof token !== 'string' || !/^[a-f0-9]{48}$/.test(token)) return null;
      const s = sessions[hashTok(token)]; if (!s) return null;
      if (s.exp < Date.now()) { delete sessions[hashTok(token)]; sDirty = true; return null; }
      if (s.exp - Date.now() < (SESSION_DAYS - 1) * 864e5) { s.exp = Date.now() + SESSION_DAYS * 864e5; sDirty = true; }
      return { acct: s.acct, user: s.user };
    },
    userOf(acct) { const k = byAcct.get(acct); return k ? users[k].u : null; },
    acctOfUser(user) { const k = String(user || '').toLowerCase(); return own(users, k) ? users[k].acct : null; },
    count() { return Object.keys(users).length; },
    save,
  };
};
