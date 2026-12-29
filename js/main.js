// SUNDOWN REACH - the client: title screen, solo host or online connection, controls, camera, prediction, render loop.
'use strict';
const D = WWD, W = WWW, T = THREE;
const C = { ents: new Map(), me: null, you: 0, cds: {}, gcd: 0, target: 0, self: null, keys: {}, mouse: { l: false, r: false, moved: 0 }, cam: { yaw: Math.PI, pitch: 0.38, dist: 13, want: 13, cur: 13 }, time: 0, mode: null };
window.C = C;
const $ = (s) => document.querySelector(s);
const CFG = window.SR_CONFIG || {};

// ---------------- saves (solo) ----------------
const SAVE = 'sundown.chars.v1';
function loadChars() { try { const a = JSON.parse(LS.get(SAVE) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function saveChars(a) { try { LS.set(SAVE, JSON.stringify(a)); } catch (e) { } }
C.saveSolo = function () {
  if (C.mode !== 'solo' || !C.host) return; const p = C.host.w.ents.get(C.you); if (!p) return;
  const a = loadChars(); a[C.slot] = JSON.parse(JSON.stringify(p.ch)); saveChars(a);
  if (C.host.w.exportShared) try { LS.set(WSAVE, JSON.stringify(C.host.w.exportShared())); } catch (e) { }
};
const WSAVE = 'sundown.world.v1';                         // outfits and mail between your own characters

// ---------------- transports ----------------
function startSolo(ch, slot) {
  const w = new WWS.World({ seed: (Math.random() * 1e9) | 0 });
  const host = new WWH.Host(w);
  if (w.importShared) { try { w.importShared(JSON.parse(LS.get(WSAVE) || 'null')); } catch (e) { }
    w.nameExists = (n) => typeof n === 'string' && loadChars().some(c => c && String(c.name).toLowerCase() === n.toLowerCase()); }
  // a few other riders out in the Reach (bots), so the world isn't empty
  for (let i = 0; i < 5; i++) {
    const cls = ['warden', 'gunslinger', 'lamplighter', 'drifter', 'hexer'][i];
    const bc = w.newChar(cls, D.BOTNAMES[(Math.random() * D.BOTNAMES.length) | 0]); bc.lvl = 2 + i; bc.bags.push({ k: 'con', id: 'snakeoil', n: 'Snake Oil', c: 20, v: 10 });
    const b = w.addPlayer(bc, { bot: true, ai: 'wander' }); w.recalc(b); b.hp = b.mhp; b.x = (Math.random() - 0.5) * 200; b.z = 60 + Math.random() * 150; b.y = W.zoneHeight(b.x, b.z);
  }
  C.host = host; C.slot = slot; C.mode = 'solo';
  C.you = host.join(ch);
  C.net = { send: (m) => { host.command(C.you, m, C.lastPosDt || 0.05); } };
  C.acc = 0;
  C.pump = (dt) => {
    C.acc += Math.min(dt, 0.25);
    while (C.acc >= 1 / 30) { C.acc -= 1 / 30; host.step(1 / 30); }
    const m = host.build(C.you); if (m) onMsg(m);
  };
  setInterval(C.saveSolo, 10000); addEventListener('beforeunload', C.saveSolo);
  enterGame();
}
function startOnline(url, ch) {
  let ws;
  try { ws = new WebSocket(url); } catch (e) { UI.titleMsg('That server address is not valid.'); return; }
  UI.titleMsg('Connecting...');
  ws.onopen = () => { ws.send(JSON.stringify({ c: 'join', token: LS.get('sundown.token') || '', name: ch.name, cls: ch.cls, race: ch.race, side: ch.side, look: ch.look, v: D.VERSION })); };
  let lastErr = '';
  ws.onmessage = (ev) => {
    let m; try { m = JSON.parse(ev.data); } catch (e) { return; }
    if (m.t === 'joined') { if (typeof m.now === 'number' && isFinite(m.now)) D.clockOff = m.now - Date.now(); LS.set('sundown.token', m.token); if (m.user) LS.set('sundown.user', m.user); C.you = m.you; C.mode = 'online'; enterGame(); return; }
    if (m.t === 'err') {
      lastErr = m.txt;
      if (C.mode === 'online') { UI.banner(m.txt); return; }
      // 0.70.3: before riding: the session ran out (sign in again) or the account is banned (show why, offer the appeal)
      if (m.signin && UI.needSignIn) { C.handled = true; UI.needSignIn(m.txt); return; }
      if (m.banned && UI.showBan) { C.handled = true; UI.showBan(m.txt, m.appeal); return; }
      UI.titleMsg(m.txt); return;
    }
    onMsg(m);
  };
  // 0.70.2: if the server restarts or the line drops, the page waits for it and comes back on its own to the same
  // rider (a reload also picks up a new version of the page); sent out, barred or signed in elsewhere stays out
  ws.onclose = (ev) => {
    if (C.mode !== 'online') { if (C.handled) { C.handled = false; return; } UI.titleMsg(lastErr || 'Could not reach the server.'); return; }
    if (ev && (ev.code === 4000 || ev.code === 4001 || ev.code === 4003 || ev.code === 4004)) { UI.banner(lastErr || 'Disconnected from the server.'); C.stayOut = true; return; }   // 4004: away too long
    reconnect(url, ch.name);
  };
  C.net = { send: (m) => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); } };
  // a small keep-alive every 20 s while riding, so the server sees the line is open even where pings don't reach it
  const hb = setInterval(() => { if (ws.readyState === 1) { if (C.mode === 'online') ws.send('{"c":"hb"}'); } else if (ws.readyState > 1) clearInterval(hb); }, 20000);
  C.pump = () => { };
}

function reconnect(url, name) {
  try { sessionStorage.setItem('sundown.rejoin', JSON.stringify({ name, t: Date.now() })); } catch (e) { }
  let tries = 0, done = false;
  const tryOnce = () => {
    if (done) return; tries++;
    UI.banner('Lost the server. Reconnecting' + '...'.slice(0, 1 + tries % 3));
    let p; try { p = new WebSocket(url); } catch (e) { return; }
    p.onopen = () => { done = true; try { p.close(); } catch (e) { } location.reload(); };
    p.onerror = () => { };
    p.onclose = () => { if (!done) setTimeout(tryOnce, Math.min(10000, 1500 + tries * 1000)); };
  };
  setTimeout(tryOnce, 1500);
}

// ---------------- messages from the host ----------------
function onMsg(m) {
  if (m.t !== 's') return;
  C.serverT = m.time; C.you = m.you;
  if (m.info) for (const inf of m.info) { const e = C.ents.get(inf.i); if (e) { if (e.model && inf.k === 'p' && (JSON.stringify(inf.gv) !== JSON.stringify(e.info.gv) || String(inf.lk) !== String(e.info.lk))) e.redress = 1; e.info = inf; } else C.ents.set(inf.i, { id: inf.i, info: inf, s: null, model: null, st: {} }); }
  if (m.gone) for (const id of m.gone) { const e = C.ents.get(id); if (e) { if (e.model) GFX.actors.remove(e.model); UI.dropPlate(e); C.ents.delete(id); } }
  for (const s of m.ents) {
    const e = C.ents.get(s.i); if (!e) continue;
    const first = !e.s;
    if (first || s.p !== e.s.p) { e.x = s.x; e.y = s.y; e.z = s.z; e.ry = s.r; }
    e.s = s;
    if (s.i === C.you) {
      if (!C.self || first || s.p !== C.selfTp) { C.self = { x: s.x, y: s.y, z: s.z, ry: s.r, vy: 0 }; C.selfTp = s.p; }
    }
  }
  C.cds = m.cd || {}; C.gcd = m.gcd || 0; C.cdAt = performance.now();
  if (m.me) { const old = C.me; C.me = m.me; UI.onMe(old, m.me); if (!old || old.map !== m.me.map) GFX.setMap(m.me.map); }
  if (m.ev) for (const ev of m.ev) onEvent(ev);
}
function entPos(id) { const e = C.ents.get(id); if (!e) return null; if (id === C.you && C.self) return C.self; return e; }
function onEvent(ev) {
  const s = C.ents.get(ev.s), t = C.ents.get(ev.t);
  switch (ev.e) {
    case 'fire': {
      if (!s || !s.model) break;
      if (D.ABILITIES[ev.ab] && D.ABILITIES[ev.ab].food) { SFX.play('eat', entPos(ev.s)); break; }
      s.st.atk = 1; const A = D.ABILITIES[ev.ab];
      const sp = entPos(ev.s), tp = entPos(ev.t);
      const ranged = s.info.k === 'p' ? (A && A.cls ? A.range > 6 : !(D.CLASSES[s.info.ty] || {}).melee) : !!(D.MOBS[s.info.ty] || {}).ranged || ev.ab === 'shoot';
      if (s.info.k === 'p' && s.info.ty === 'gunslinger') s.st.aim = 1.5;
      const school = A ? A.school : s.info.k === 'p' ? (D.CLASSES[s.info.ty] || {}).school || (s.info.ty === 'lamplighter' ? 'holy' : null) : (D.MOBS[s.info.ty] || {}).school;
      if (tp && sp && ranged && ev.s !== ev.t) {
        const a = new T.Vector3(sp.x, sp.y + 1.5 * (s.info.sc || 1), sp.z), b = new T.Vector3(tp.x, tp.y + 1.1, tp.z);
        if (school === 'holy') GFX.bolt(a, b, 0xfff0a0, 45); else if (school === 'shock') GFX.bolt(a, b, 0x90e8ff, 35); else if (school === 'shadow') GFX.bolt(a, b, s.info.k === 'p' ? 0xb070ff : 0x70ffd0, 25); else GFX.tracer(a, b);
      }
      const snd = school === 'holy' ? 'holy' : school === 'shock' ? 'zap' : school === 'shadow' ? 'wail' : s.info.k === 'p' ? (s.info.ty === 'warden' ? (A && A.tgt === 'none' ? 'swing' : 'shotgun') : s.info.ty === 'drifter' ? 'swing' : 'gun') : ranged ? 'gun' : (s.info.ty === 'coyote' || s.info.ty === 'spinner' || s.info.ty === 'mother') ? 'growl' : 'swing';
      if (A && A.tgt === 'friend') SFX.play('heal', sp); else if (!A || A.tgt !== 'none' || ev.ab === 'cleave' || ev.ab === 'halo') SFX.play(snd, sp);
      if (A && (ev.ab === 'cleave' || ev.ab === 'roar' || ev.ab === 'halo')) GFX.ring({ x: sp.x, y: sp.y, z: sp.z }, ev.ab === 'roar' ? 14 : ev.ab === 'halo' ? 12 : 8, ev.ab === 'halo' ? 0xffe080 : 0xff8040, 0.45);
      const RING = { ms_coil: [11, 0x90e8ff], us_hymn: [20, 0x7a9aff], cs_yell: [14, 0xffb060], ms_field: [20, 0x80ffe0] };   // 0.59
      if (RING[ev.ab] && sp) GFX.ring({ x: sp.x, y: sp.y, z: sp.z }, RING[ev.ab][0], RING[ev.ab][1], 0.5);
      if (ev.ab === 'dustoff' && sp) GFX.burst({ x: sp.x, y: sp.y + 1, z: sp.z }, 0xd8c8a0, 30);
      if (ev.s === C.you && ev.ab !== 'auto') UI.flashSlot(ev.ab);
      break;
    }
    case 'cast': if (s) s.st.casting = true; if (ev.s === C.you || (s && s.info.k === 'p')) SFX.play('cast', entPos(ev.s)); break;
    case 'stopcast': if (s) s.st.casting = false; break;
    case 'dmg': {
      if (t) { t.st.hit = 0.15; const p = entPos(ev.t); if (p) UI.floatText(p, t, ev); if (ev.t === C.you && ev.v > (C.me ? 0.12 * (t.s ? t.s.H : 100) : 99)) C.shake = 0.25; }
      if ((ev.s === C.you || ev.t === C.you) && ev.ab !== 'auto' && ev.c) C.hitstop = 0.04;
      if (t && ev.ab !== 'auto' && ev.ab !== 'shoot') { const p = entPos(ev.t); if (p) GFX.burst({ x: p.x, y: p.y + 1.2, z: p.z }, ev.sc === 'holy' ? 0xfff0a0 : ev.sc === 'shock' ? 0x90e8ff : ev.sc === 'shadow' ? 0x70ffd0 : 0xc03020, 8); }
      UI.combatLog(ev);
      break;
    }
    case 'heal': if (t) { const p = entPos(ev.t); if (p) UI.floatText(p, t, ev); if (ev.ab !== 'kindle') GFX.ring({ x: p.x, y: p.y, z: p.z }, 1.6, 0x80ff90, 0.5); } break;
    case 'die': { const e = C.ents.get(ev.id); if (e) { e.st.casting = false; SFX.play('die', entPos(ev.id)); } if (ev.id === C.target && e && e.info.k === 'm') { } break; }
    case 'lvl': { const p = entPos(ev.id); if (p) { GFX.ring({ x: p.x, y: p.y, z: p.z }, 6, 0xffd040, 1.2); GFX.burst({ x: p.x, y: p.y + 1, z: p.z }, 0xffe060, 40); } if (ev.id === C.you) { SFX.play('lvl'); UI.banner('Level ' + ev.l + '!'); } break; }
    case 'xp': UI.log('You gain ' + ev.v + ' experience.', 'xp'); break;
    case 'loot': UI.log(ev.txt, 'loot', ev.q); if (ev.q === -1) SFX.play('coin'); break;
    case 'msg': UI.sysMsg(ev.txt, ev.k); break;
    case 'say': UI.log('[' + ev.n + ']: ' + ev.txt, 'say'); UI.bubble(ev.s, ev.txt); break;
    case 'tg': GFX.telegraph(ev.x, W.heightAt(C.me ? C.me.map : 'zone', ev.x, ev.z), ev.z, ev.r, ev.dur); break;
    case 'boom': { GFX.ring({ x: ev.x, y: ev.y || 0, z: ev.z }, ev.r, 0xff6020, 0.5); GFX.burst({ x: ev.x, y: (ev.y || 0) + 0.5, z: ev.z }, 0xff8040, 30); SFX.play('boom', { x: ev.x, y: 0, z: ev.z }); if (C.self && Math.hypot(C.self.x - ev.x, C.self.z - ev.z) < 25) C.shake = 0.4; break; }
    default: if (window.EXTRA_EVENTS && EXTRA_EVENTS[ev.e]) EXTRA_EVENTS[ev.e](ev);
  }
}
C.onEvent = onEvent;

// ---------------- controls ----------------
C.send = (m) => C.net && C.net.send(m);
// who you may shoot: monsters, plus players the server says are your foes right now (duels, the battleground)
C.isFoe = (e) => !!(e && e.info && ((e.info.k === 'm' && !(D.MOBS[e.info.ty] && D.MOBS[e.info.ty].guard && (!C.me || D.MOBS[e.info.ty].guard === C.me.side || !C.me.side))) || (e.info.k === 'p' && C.me && C.me.foes && C.me.foes.includes(e.id))));   // 0.59: your own side's guards aren't foes
C.cast = function (ab) {
  if (!C.me) return; const A = D.ABILITIES[ab]; if (!A) return;
  if (A.tgt === 'enemy' && !liveFoe(C.target) && C.soft && liveFoe(C.soft)) C.setTarget(C.soft);   // action targeting
  const t = C.ents.get(C.target);
  // face the target when attacking it
  if (A.tgt === 'enemy' && t && t.s && C.self) { C.self.ry = Math.atan2(t.s.x - C.self.x, t.s.z - C.self.z); C.posDirty = true; }
  C.send({ c: 'cast', ab, id: A.tgt === 'friend' ? (t && t.info.k === 'p' && !C.isFoe(t) && !(t.s.f & 1) ? C.target : C.you) : C.target });
};
// 0.72.3 action targeting (after WoW): in mouse look, the living enemy nearest the crosshair (within a cone, 40 yards)
// is your soft target. Its plate is underlined and the crosshair turns red. An attack with no living enemy targeted
// takes the soft target; a click that misses everything takes it too.
C.soft = 0;
C.softPick = function () {
  if (!C.self || !GFX.cam || !(C.looking && C.looking())) return 0;
  const v = new T.Vector3(), cx = innerWidth / 2, cy = innerHeight / 2, lim = Math.min(innerWidth, innerHeight) * 0.22;
  let best = 0, bk = 1e9;
  for (const e of C.ents.values()) {
    if (!e.s || !e.model || !e.model.visible || !C.isFoe(e) || (e.s.f & 1)) continue;
    const d = Math.hypot(e.x - C.self.x, e.z - C.self.z); if (d > 40) continue;
    const h = e.model.userData.h || 2;
    v.set(e.x, e.y + h * 0.55 + (e.model.userData.fly ? 9 : 0), e.z).project(GFX.cam); if (v.z > 1) continue;
    const sd = Math.hypot((v.x + 1) / 2 * innerWidth - cx, (1 - v.y) / 2 * innerHeight - cy);
    if (sd > lim + 240 * h / Math.max(4, d)) continue;
    const k = sd + d * 4; if (k < bk) { bk = k; best = e.id; }
  }
  return best;
};
const liveFoe = (id) => { const t = C.ents.get(id); return !!(t && t.s && !(t.s.f & 1) && C.isFoe(t)); };
C.setTarget = function (id) { C.target = id; C.send({ c: 'tgt', id }); UI.onTarget(); };
C.interact = function (id) {
  const e = C.ents.get(id); if (!e || !e.s) return;
  C.setTarget(id);
  if (C.isFoe(e) && !(e.s.f & 1)) { C.send({ c: 'atk' }); if (C.self) { C.self.ry = Math.atan2(e.s.x - C.self.x, e.s.z - C.self.z); C.posDirty = true; } }
  else if (e.info.k === 'm') C.send({ c: 'skin', id });
  else if (e.info.k === 'n' || e.info.k === 'o') C.send({ c: 'talk', id });
};
C.tabTarget = function () {
  if (!C.self) return;
  const list = [];
  for (const e of C.ents.values()) {
    if (!e.s || !C.isFoe(e) || (e.s.f & 1)) continue;
    const dx = e.s.x - C.self.x, dz = e.s.z - C.self.z, d = Math.hypot(dx, dz); if (d > 42) continue;
    const ang = Math.abs(((Math.atan2(dx, dz) - C.cam.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
    if (ang > 1.4 && d > 8) continue;
    list.push({ id: e.id, k: d + ang * 12 });
  }
  list.sort((a, b) => a.k - b.k);
  if (!list.length) return;
  const i = list.findIndex(x => x.id === C.target);
  C.setTarget(list[(i + 1) % list.length].id);
};
function pick(mx, my, atCursor) {
  if (!atCursor && C.looking && C.looking()) { mx = innerWidth / 2; my = innerHeight / 2; }   // 0.72.2: in mouse look you aim with the crosshair
  let best = null, bd = 1e9; const v = new T.Vector3();
  for (const e of C.ents.values()) {
    if (!e.model || !e.model.visible || e.id === C.you) continue;
    const h = e.model.userData.h || 2; v.set(e.model.position.x, e.model.position.y + h * 0.55 + (e.model.userData.fly ? 9 : 0), e.model.position.z).project(GFX.cam);
    if (v.z > 1) continue;
    const sx = (v.x + 1) / 2 * innerWidth, sy = (1 - v.y) / 2 * innerHeight;
    const d = Math.hypot(sx - mx, sy - my), lim = 22 + 260 * h / Math.max(4, GFX.cam.position.distanceTo(e.model.position));
    if (d < lim && d < bd) { bd = d; best = e; }
  }
  return best;
}
// camera settings (Settings > Camera): mouse sensitivity, invert up and down, swing behind you when you move
// 0.72.2: Mouse look (on by default) - moving the mouse turns you and the camera; hold the right button to look round you
C.camCfg = { sens: 1, inv: false, follow: true, look: true, actionTarget: true };
try { const v = JSON.parse(LS.get('sundown.cam') || 'null'); if (v) { C.camCfg.sens = Math.max(0.2, Math.min(3, +v.sens || 1)); C.camCfg.inv = !!v.inv; C.camCfg.follow = v.follow !== false; C.camCfg.look = v.look !== false; C.camCfg.actionTarget = v.actionTarget !== false; } } catch (e) { }
C.saveCam = () => LS.set('sundown.cam', JSON.stringify(C.camCfg));
const CAM_MIN = 0, CAM_MAX = 35;
function bindInput() {
  const cv = $('#game');
  addEventListener('keydown', (e) => {
    if (UI.typing() || !C.me || $('#title').style.display !== 'none') return; // the front end handles its own keys
    const k = window.KB ? KB.tr(e.key.toLowerCase()) : e.key.toLowerCase(); C.keys[k] = true;
    if (e.code === 'Tab') { e.preventDefault(); C.tabTarget(); }
    else if (k >= '0' && k <= '9') { const ab = UI.slotAbility(k === '0' ? 9 : +k - 1); if (ab) C.cast(ab); }
    else if (k === 'escape') { if (!UI.closeTop()) { if (C.target) C.setTarget(0); else UI.toggle('menu'); } }
    else if (e.key === 'F3') { e.preventDefault(); UI.toggleFps(); }
    else if (k === 'enter') { e.preventDefault(); UI.openChat(); }
    else if (k === 'c') UI.toggle('char'); else if (k === 'b') UI.toggle('bags'); else if (k === 'n') UI.toggle('talents');
    else if (k === 'l') UI.toggle('quests'); else if (k === 'm') UI.toggle('map'); else if (k === 'h') UI.toggle('help'); else if (k === 'g') UI.toggle('group');
    else if (UI.keyCmd && UI.keyCmd[k]) UI.keyCmd[k]();
    else if (UI.keyWin && UI.keyWin[k]) UI.toggle(UI.keyWin[k]);
    else if (k === 'f') { const n = UI.nearestInteract(); if (n) C.interact(n.id); }
    else if (k === ' ' && C.self && C.self.grounded) { C.self.vy = 7.5; C.self.grounded = false; }
  });
  addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); C.keys[k] = false; if (window.KB) C.keys[KB.tr(k)] = false; });
  addEventListener('blur', () => { C.keys = {}; C.mouse.l = C.mouse.r = false; });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  // ---- 0.72.2 Mouse look ----
  // With Mouse look on (Settings > Camera), a click on the world captures the mouse: moving it turns you and the camera
  // together, holding the right button swings the camera round you without turning you, and a crosshair aims clicks.
  // Alt frees the cursor for menus (Alt again, or a click on the world, takes it back). Opening a window frees it too,
  // and a movement key takes it back once every window is shut. Esc always frees it (the browser's own rule).
  const ML = C.ml = { want: false, altFree: false, hint: null, cross: null };
  C.looking = () => !!(C.camCfg.look && document.pointerLockElement === cv);
  const dead = () => { const me = C.ents.get(C.you); return !!(me && me.s && me.s.f & 1); };
  const winOpen = () => { const ws = document.querySelectorAll('#wins > .win'); for (const w of ws) if (w.style.display === 'block') return true; return false; };
  const lock = () => { if (!C.camCfg.look || document.pointerLockElement || !cv.requestPointerLock) return; try { const pr = cv.requestPointerLock(); if (pr && pr.catch) pr.catch(() => { }); } catch (er) { } };
  const unlock = () => { if (document.pointerLockElement === cv) document.exitPointerLock(); };
  C.lookCapture = lock; C.lookRelease = unlock;
  // 0.72.4: shutting the last panel takes the mouse back (only works when a click or key shut it, the browser's rule), unless Alt freed it
  C.lookResume = () => { if (ML.want && !ML.altFree && !UI.typing() && !winOpen()) lock(); };
  ML.cross = document.createElement('div'); ML.cross.id = 'crosshair'; document.body.append(ML.cross);
  ML.hint = document.createElement('div'); ML.hint.id = 'lookhint'; ML.hint.textContent = 'Click the world for mouse look. Alt frees the cursor.'; document.body.append(ML.hint);
  const showHint = () => {
    const inWorld = !!C.me && $('#title').style.display === 'none' && C.camCfg.look;
    const on = C.looking();
    ML.cross.style.display = on && inWorld ? 'block' : 'none';
    ML.hint.style.display = inWorld && !on && !winOpen() && !UI.typing() ? 'block' : 'none';
  };
  C.lookHint = showHint;
  document.addEventListener('pointerlockchange', () => {
    if (!document.pointerLockElement) { C.mouse.l = C.mouse.r = false; C.cam.back = true; }
    showHint();
  });
  // a window opening frees the cursor so you can use it (only on the moment it opens, so a click on the world still captures)
  { const wins = $('#wins'); if (wins && window.MutationObserver) new MutationObserver((ms) => {
      for (const m of ms) { const t = m.target; if (t.classList && t.classList.contains('win') && t.style.display === 'block' && (!m.oldValue || m.oldValue.indexOf('display: block') < 0)) { unlock(); break; }   // 0.72.4: a window's first opening has no old style at all
        if (m.type === 'childList') for (const n of m.addedNodes) if (n.classList && n.classList.contains('win') && n.style.display === 'block') { unlock(); break; } }
      showHint();
    }).observe(wins, { attributes: true, attributeFilter: ['style'], attributeOldValue: true, subtree: true, childList: true }); }
  addEventListener('keydown', (e) => {
    if (!C.me || $('#title').style.display !== 'none' || !C.camCfg.look) return;
    if (e.key === 'Alt') {   // Alt switches between the cursor and mouse look
      e.preventDefault(); if (e.repeat) return;   // holding Alt down is one press
      if (C.looking()) { ML.altFree = true; unlock(); } else if (!UI.typing()) { ML.altFree = false; ML.want = true; lock(); }
      return;
    }
    // a movement key takes the mouse back once every window is shut (unless you freed it with Alt)
    const k = window.KB ? KB.tr(e.key.toLowerCase()) : e.key.toLowerCase();
    if (ML.want && !ML.altFree && !document.pointerLockElement && !UI.typing() && !winOpen() && ({ w: 1, a: 1, s: 1, d: 1, q: 1, e: 1, ' ': 1, arrowup: 1, arrowdown: 1, arrowleft: 1, arrowright: 1 })[k]) lock();
  });
  addEventListener('keyup', (e) => { if (e.key === 'Alt' && C.me && C.camCfg.look) e.preventDefault(); });
  addEventListener('focus', showHint);
  cv.addEventListener('mousedown', (e) => {
    SFX.init();
    const wasLooking = C.looking();
    if (e.button === 0) C.mouse.l = true; if (e.button === 2) C.mouse.r = true; C.mouse.moved = 0;
    if (!wasLooking) { C.mouse.x = e.clientX; C.mouse.y = e.clientY; }
    C.mouse.atCursor = !wasLooking;   // this click began with a free cursor: it picks where the cursor was
    if (C.camCfg.look) {
      // a click on the world captures the mouse (the click still targets what was under the cursor)
      if (!wasLooking && (e.button === 0 || e.button === 2)) { ML.want = true; ML.altFree = false; lock(); }
      return;   // right button now swings the camera round you without turning you
    }
    if (e.button === 2 && C.self && !dead()) { C.self.ry = C.cam.yaw; C.posDirty = true; }   // classic: right button turns you to face where the camera looks
  });
  addEventListener('mouseup', (e) => {
    const click = C.mouse.moved < 5, onWorld = e.target === cv || C.looking();
    // a click that began with a free cursor picks where the cursor was; one made in mouse look picks at the crosshair
    const pk = () => C.mouse.atCursor ? pick(C.mouse.x != null ? C.mouse.x : e.clientX, C.mouse.y != null ? C.mouse.y : e.clientY, true) : pick(e.clientX, e.clientY);
    const pkSoft = () => pk() || (!C.mouse.atCursor && C.soft ? C.ents.get(C.soft) : null);
    if (e.button === 0 && C.mouse.l) { C.mouse.l = false; if (click && onWorld) { const p = pkSoft(); C.setTarget(p ? p.id : 0); } }
    if (e.button === 2 && C.mouse.r) { C.mouse.r = false; if (C.camCfg.look) C.cam.back = true; if (click && onWorld) { const p = pkSoft(); if (p) C.interact(p.id); } }
    C.mouse.atCursor = false;
    if (!C.camCfg.look && !C.mouse.l && !C.mouse.r && document.pointerLockElement) document.exitPointerLock();
  });
  addEventListener('mousemove', (e) => {
    const dx = e.movementX || 0, dy = e.movementY || 0, k = C.camCfg.sens;
    if (C.looking()) {
      if (C.mouse.l || C.mouse.r) C.mouse.moved += Math.abs(dx) + Math.abs(dy);
      C.cam.yaw -= dx * 0.005 * k; C.cam.pitch = Math.max(-1.2, Math.min(1.45, C.cam.pitch + dy * 0.004 * k * (C.camCfg.inv ? -1 : 1)));
      if (C.mouse.r) C.cam.back = false;   // the right button swings the camera round you; you stay as you are
      else if (C.self && !dead()) { C.self.ry = C.cam.yaw; C.cam.back = false; C.posDirty = true; }   // the mouse turns you and the camera together
      return;
    }
    if (!C.mouse.l && !C.mouse.r) { C.mouse.x = e.clientX; C.mouse.y = e.clientY; return; }
    if (C.camCfg.look) return;   // the click is capturing the mouse; mouse look takes over once it has
    C.mouse.moved += Math.abs(dx) + Math.abs(dy);
    if (C.mouse.moved > 5 && !document.pointerLockElement && cv.requestPointerLock) { try { const pr = cv.requestPointerLock(); if (pr && pr.catch) pr.catch(() => { }); } catch (er) { } }
    // classic (Mouse look off): left drag orbits the camera round you; right drag turns you and the camera together (WoW-style)
    C.cam.yaw -= dx * 0.005 * k; C.cam.pitch = Math.max(-1.2, Math.min(1.45, C.cam.pitch + dy * 0.004 * k * (C.camCfg.inv ? -1 : 1)));
    if (C.mouse.r && C.self) { C.self.ry = C.cam.yaw; C.posDirty = true; }
  });
  // wheel zoom: smooth, from first person (all the way in) out to 35 m
  cv.addEventListener('wheel', (e) => {
    const out = e.deltaY > 0, c = C.cam; let w = c.want;
    if (out) w = w < 1.5 ? 1.8 : w * 1.15; else w = w <= 1.8 ? 0 : w / 1.15;
    c.want = Math.max(CAM_MIN, Math.min(CAM_MAX, w));
  }, { passive: true });
}

// ---------------- movement prediction ----------------
function moveSelf(dt) {
  const s = C.self, me = C.me, ent = C.ents.get(C.you); if (!s || !me || !ent || !ent.s) return;
  const map = me.map, dead = ent.s.f & 1;
  if (me.ride) { const k = Math.min(1, dt * 10); s.x += (ent.s.x - s.x) * k; s.y += (ent.s.y - s.y) * k; s.z += (ent.s.z - s.z) * k; s.ry += ((((ent.s.r - s.ry) + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * k; C.moving = true; C.posDirty = false; return; }
  const stunned = ent.s.a && ent.s.a.some(a => a[0] === 'stun' || a[0] === 'web');
  const K = UI.typing() ? {} : C.keys;
  let fwd = 0, str = 0, turn = 0;
  if (K.w || K.arrowup || (C.mouse.l && C.mouse.r)) fwd += 1; if (K.s || K.arrowdown) fwd -= 1;
  if (K.q) str -= 1; if (K.e) str += 1;
  // 0.72.2: A and D step to the side; the arrow keys still turn you (and strafe while the right button is held, classic)
  if (K.a) str -= 1; if (K.d) str += 1;
  if (K.arrowleft) { if (C.mouse.r && !C.camCfg.look) str -= 1; else turn += 1; }
  if (K.arrowright) { if (C.mouse.r && !C.camCfg.look) str += 1; else turn -= 1; }
  if (str > 1) str = 1; if (str < -1) str = -1;
  if (dead || stunned) { fwd = str = turn = 0; }
  if (turn) { s.ry += turn * 2.6 * dt; if (!C.mouse.l || C.looking()) C.cam.yaw += turn * 2.6 * dt; C.posDirty = true; }   // the arrow keys turn you, and the camera turns with you
  const looking = C.looking();
  if (looking && !C.mouse.r && (fwd || str) && !C.cam.back) { s.ry = C.cam.yaw; C.posDirty = true; }   // in mouse look you run where the camera looks
  // after the right button lets go (or the mouse is freed), the camera swings back behind you
  if (C.cam.back) { const dd = ((s.ry - C.cam.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; if (C.mouse.r || !C.camCfg.look || Math.abs(dd) < 0.01) C.cam.back = false; else C.cam.yaw += dd * Math.min(1, dt * 9); }
  let speed = D.RUN * (1 + (ent.s.a ? ent.s.a.reduce((v, a) => v + (D.AURA_SPEED[a[0]] || 0), 0) : 0));
  { let sp = (D.RACES[D.raceKey(me.race)].m.speedPct || 0); const tl = D.TALENTS[me.cls] || []; (me.tal || []).forEach((p, r) => { const t = tl[r] && tl[r][p]; if (t && t.m.speedPct) sp += t.m.speedPct; }); speed *= 1 + sp; }
  if (fwd < 0) speed *= 0.6;
  let mx = Math.sin(s.ry) * fwd + Math.sin(s.ry - Math.PI / 2) * str, mz = Math.cos(s.ry) * fwd + Math.cos(s.ry - Math.PI / 2) * str;
  const ml = Math.hypot(mx, mz);
  C.moving = ml > 0;
  if (ml > 0) {
    mx /= ml; mz /= ml;
    const nx = s.x + mx * speed * dt, nz = s.z + mz * speed * dt;
    let r = W.collide(map, s.x, s.z, nx, nz, 0.6);
    const g0 = W.heightAt(map, s.x, s.z), g1 = W.heightAt(map, r[0], r[1]);
    // too steep to climb; a porch, stoop or floor is a step you walk up (it used to block at 60 fps: a 0.3 m rise in one frame)
    const stepUp = W.onPorch && (W.onPorch(map, r[0], r[1]) || W.insideOf(map, r[0], r[1])) ? 0.45 : 0;
    if (g1 - g0 > Math.max(stepUp, speed * dt * 1.25 + 0.03)) { r = [s.x, s.z]; }
    s.x = r[0]; s.z = r[1]; C.posDirty = true;
    // the camera eases back behind you while you move (unless you are holding it with the left button)
    if (!looking && !C.mouse.l && !C.mouse.r && C.camCfg.follow && (fwd !== 0 || str !== 0)) C.cam.yaw += (((s.ry - C.cam.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * (fwd > 0 ? 2.5 : 1.2));
  }
  const g = W.heightAt(map, s.x, s.z);
  s.vy -= 22 * dt; s.y += s.vy * dt;
  if (s.y <= g) { s.y = g; s.vy = 0; s.grounded = true; } else if (s.y - g > 0.05 && s.vy <= 0 && s.y - g < 0.6 && ml > 0) { s.y = g; s.vy = 0; s.grounded = true; }
  C.hintT = (C.hintT || 0) + dt; if (C.hintT > 0.5 && C.lookHint) { C.hintT = 0; C.lookHint(); }   // keep the crosshair and the hint true
  C.softT = (C.softT || 0) + dt; if (C.softT > 0.12) { C.softT = 0; C.soft = C.camCfg.actionTarget === false || !C.softPick ? 0 : C.softPick(); const ch = document.getElementById('crosshair'); if (ch) ch.classList.toggle('hot', !!C.soft); }
  C.posT = (C.posT || 0) + dt;
  const rate = C.mode === 'solo' ? 1 / 30 : 0.1;
  if (C.posDirty && C.posT >= rate) { C.lastPosDt = C.posT; C.posT = 0; C.posDirty = false; C.send({ c: 'pos', x: Math.round(s.x * 100) / 100, z: Math.round(s.z * 100) / 100, r: Math.round(s.ry * 1000) / 1000 }); }
  if (ml > 0) { C.stepT = (C.stepT || 0) + dt; if (C.stepT > 0.33) { C.stepT = 0; SFX.play('step', s); } }
}

// ---------------- render loop ----------------
const camPos = new T.Vector3(), look = new T.Vector3();
let last = performance.now(), fpsT = 0, fpsN = 0, fpsShow = 0, msAvg = 16;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (C.hitstop > 0) { C.hitstop -= dt; dt *= 0.15; }
  C.time += dt;
  if (!C.me) { if (C.pump) C.pump(dt); if (UI.titleFrame && $('#title').style.display !== 'none') UI.titleFrame(dt); return; }
  moveSelf(dt);
  if (C.me.day != null && GFX.syncDay) GFX.syncDay(C.me.day);
  if (C.pump) C.pump(dt);
  const map = C.me.map;
  // actors
  const sp = C.self || { x: 0, y: 0, z: 0 };
  let dressBudget = 4;   // 0.60: at most four people re-dressed a frame, so a crowd never stalls a frame
  for (const e of C.ents.values()) {
    if (!e.s) continue;
    if (!e.model) { e.model = GFX.makeModel(e.info); GFX.actors.add(e.model); }
    else if (e.model.userData.beastWait && GFX.beastReady && GFX.beastReady(e.model)) { GFX.actors.remove(e.model); e.model = GFX.makeModel(e.info); GFX.actors.add(e.model); }   // 0.51: its animal has loaded
    else if ((e.redress || (e.model.userData.humanWait && GFX.humanReady && GFX.humanReady('m') && GFX.humanReady('f'))) && dressBudget-- > 0) {   // 0.60: the Blender people have loaded, or a rider changed clothes
      e.redress = 0; const old = e.model; e.model = GFX.makeModel(e.info); e.model.position.copy(old.position); e.model.rotation.copy(old.rotation); GFX.actors.remove(old); GFX.actors.add(e.model);
      if (old.userData.mount) { old.remove(old.userData.mount); }
    }
    let x, y, z, ry;
    if (e.id === C.you && C.self) { x = C.self.x; y = C.self.y; z = C.self.z; ry = C.self.ry; e.x = x; e.y = y; e.z = z; }
    else {
      const k = Math.min(1, dt * 10); e.x += (e.s.x - e.x) * k; e.y += (e.s.y - e.y) * k; e.z += (e.s.z - e.z) * k;
      let dr = ((e.s.r - (e.ry || 0) + Math.PI * 3) % (Math.PI * 2)) - Math.PI; e.ry = (e.ry || 0) + dr * Math.min(1, dt * 10);
      x = e.x; y = e.y; z = e.z; ry = e.ry;
    }
    const far = Math.abs(x - sp.x) > GFX.preset.view * 0.5 || Math.abs(z - sp.z) > GFX.preset.view * 0.5;
    e.model.visible = !far;
    if (far) continue;
    e.model.position.set(x, y, z); e.model.rotation.y = ry;
    e.st.moving = e.id === C.you ? C.moving : !!(e.s.f & 64);
    e.st.dead = !!(e.s.f & 1); e.st.casting = !!e.s.c;
    e.st.ranged = e.info.k === 'p' ? (e.info.ty === 'gunslinger' || e.info.ty === 'hexer') : !!(D.MOBS[e.info.ty] || {}).ranged;
    if (GFX.stHook) GFX.stHook(e);
    const d2 = (x - sp.x) ** 2 + (z - sp.z) ** 2;
    if (d2 < 90 * 90 || e.st.dead) GFX.animate(e.model, e.st, dt);
  }
  // camera
  const s = C.self || sp;
  // WoW-style camera: zoom eases to where the wheel left it; walls, ceilings and the ground pull it in at once and it
  // eases back out when they no longer stand in the way. All the way in is first person.
  const cm = C.cam; cm.dist += (cm.want - cm.dist) * Math.min(1, dt * 9);
  // 0.72.3: the camera turns about a point above your head (more as you zoom out), so you stand below the middle of the
  // screen and the crosshair sits over the world ahead of you, not on your back
  const lift = cm.dist < 0.75 ? 0 : Math.min(W.insideOf && W.insideOf(map, s.x, s.z) ? 0.55 : 1.5, 0.45 + cm.dist * 0.055);   // under a roof it stays low
  const head = look.set(s.x, s.y + 1.75 + lift, s.z);
  if (cm.dist < 0.05) cm.dist = 0;
  const cp = Math.cos(cm.pitch), fx = Math.sin(cm.yaw) * cp, fy = -Math.sin(cm.pitch), fz = Math.cos(cm.yaw) * cp;   // where the camera looks
  camPos.set(head.x - fx * cm.dist, head.y - fy * cm.dist, head.z - fz * cm.dist);
  if (W.ROOMS[map] && camPos.y > 9) camPos.y = 9;
  { const U0 = D.REGIONS && D.REGIONS[map] && D.REGIONS[map].under; if (U0 && camPos.y > U0.ceil - 3) camPos.y = U0.ceil - 3; }   // 0.44: under the cavern roof
  if (GFX.camClip) GFX.camClip(head, camPos, map);
  // the ground: step the camera in along its line until it is above the ground
  { let d = camPos.distanceTo(head); for (let i = 0; i < 8 && d > 0.3; i++) { if (camPos.y >= W.heightAt(map, camPos.x, camPos.z) + 0.35) break; d *= 0.8; camPos.set(head.x - fx * d, head.y - fy * d, head.z - fz * d); } }
  const want = camPos.distanceTo(head);
  cm.cur = want < cm.cur ? want : cm.cur + (want - cm.cur) * Math.min(1, dt * 5);
  GFX.cam.position.set(head.x - fx * cm.cur, head.y - fy * cm.cur, head.z - fz * cm.cur);
  { const gy = W.heightAt(map, GFX.cam.position.x, GFX.cam.position.z) + 0.25; if (GFX.cam.position.y < gy && cm.cur > 0.5) GFX.cam.position.y = gy; }
  if (C.shake > 0) { C.shake -= dt; GFX.cam.position.x += (Math.random() - 0.5) * C.shake * 0.8; GFX.cam.position.y += (Math.random() - 0.5) * C.shake * 0.8; }
  GFX.cam.lookAt(head.x + fx * 4, head.y + fy * 4, head.z + fz * 4);
  // in close, your own body would fill the screen: it fades out like it does in other MMOs
  { const mine = C.ents.get(C.you); if (mine && mine.model) mine.model.visible = cm.cur > 0.75; }
  const haunt = W.ROOMS[map] ? 0 : map === 'basin' ? 0.35 : (D.REGIONS && D.REGIONS[map]) ? 0 : W.scorch(s.x, s.z);
  GFX.updateSky(dt, s, map, haunt);
  if (GFX.townFrame) GFX.townFrame(dt, s, map);
  if (GFX.lampsFrame && map === 'zone') GFX.lampsFrame(dt, C.me.lamps || 0);
  GFX.updateFx(dt);
  SFX.listen(GFX.cam, C.time, !!W.ROOMS[map] || !!(D.REGIONS && D.REGIONS[map] && D.REGIONS[map].under));
  GFX.r.render(GFX.scene, GFX.cam);
  UI.frame(dt);
  if (GFX.updateTrees) GFX.updateTrees();   // 0.51: near and far tree models by distance
  if (GFX.detailScan) GFX.detailScan();   // 0.60: painted materials on anything new (checked every few seconds)
  // fps readout and dynamic resolution
  const ms = performance.now() - now; msAvg = msAvg * 0.95 + (dt * 1000) * 0.05; if (GFX.dynOn !== false) GFX.dynRes(msAvg);
  fpsT += dt; fpsN++;
  if (fpsT >= 0.5) { fpsShow = Math.round(fpsN / fpsT); fpsT = 0; fpsN = 0; UI.fps(fpsShow, msAvg, GFX.r.info.render.calls, GFX.r.info.render.triangles, GFX.r.getPixelRatio()); }
}

function enterGame() {
  $('#title').style.display = 'none'; $('#hud').style.display = 'block'; if (UI.leaveTitle) UI.leaveTitle();
  UI.start();
}
function boot() {
  GFX.init($('#game'), LS.get('sundown.preset') || 'high');
  bindInput();
  const uiOpts = { loadChars, saveChars, startSolo, startOnline, server: CFG.server || '', realm: CFG.realm || '' }; UI.init(uiOpts);
  // 0.70.2: back from a reconnect, ride straight in with the same rider
  let rj = null; try { rj = JSON.parse(sessionStorage.getItem('sundown.rejoin') || 'null'); sessionStorage.removeItem('sundown.rejoin'); } catch (e) { }
  if (rj && typeof rj.name === 'string' && Date.now() - rj.t < 10 * 60e3 && UI.autoEnter) setTimeout(() => UI.autoEnter(rj.name), 400);
  window.SR_refreshTitle = () => { if ($('#title').style.display !== 'none') UI.init(uiOpts); };
  requestAnimationFrame(frame);
}
addEventListener('load', boot);
