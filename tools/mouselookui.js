// 0.72.2 Mouse look in the page (jsdom): A and D strafe, the mouse turns you and the camera, the right button swings the
// camera round you without turning you, Alt frees the cursor, a window opening frees it, and the classic WoW drag
// controls still work with Mouse look off. Runs the real input and movement code from js/main.js with small stand-ins.
const base = process.argv[2];
const fs = require('fs');
const { JSDOM } = require('jsdom');
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const src = fs.readFileSync(base + '/js/main.js', 'utf8');
const a = src.indexOf('function pick('), b = src.indexOf('// ---------------- render loop');
ok(a > 0 && b > a, 'main.js has the picking, input and movement code');
const dom = new JSDOM('<!doctype html><body><canvas id="game"></canvas><div id="title" style="display:none"></div><div id="wins"></div></body>', { runScripts: 'outside-only', pretendToBeVisual: true, url: 'https://example.test/' });
const w = dom.window, doc = w.document, cv = doc.getElementById('game');
// pointer lock as a browser does it: the lock lands a moment later, and the page hears pointerlockchange
let locked = null, lockAsks = 0;
Object.defineProperty(doc, 'pointerLockElement', { get: () => locked, configurable: true });
cv.requestPointerLock = () => { lockAsks++; locked = cv; doc.dispatchEvent(new w.Event('pointerlockchange')); };
doc.exitPointerLock = () => { locked = null; doc.dispatchEvent(new w.Event('pointerlockchange')); };
const store = {};
w.LS = { get: (k) => (k in store ? store[k] : null), set: (k, v) => { store[k] = String(v); } };
w.KB = { tr: (k) => k };
w.SFX = { init() { }, play() { } };
let typing = false;
w.UI = { typing: () => typing };
w.WWD = { RUN: 7, AURA_SPEED: {}, RACES: { settler: { m: {} } }, raceKey: () => 'settler', TALENTS: {} };
w.WWW = { collide: (m, x, z, nx, nz) => [nx, nz], heightAt: () => 0, onPorch: () => false, insideOf: () => false };
// a stand-in camera that projects straight ahead: whatever is dead centre on screen is in front of the camera
w.THREE = { Vector3: class { set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } project() { const P = w.__proj(this); this.x = P[0]; this.y = P[1]; this.z = P[2]; return this; } } };
w.GFX = { cam: { position: { distanceTo: () => 10 } } };
w.innerWidth = 1000; w.innerHeight = 800;
w.eval(`const D = WWD, W = WWW, T = THREE; const $ = (s) => document.querySelector(s);
  const C = { ents: new Map(), me: { map: 'zone' }, you: 1, keys: {}, mouse: { l: false, r: false, moved: 0 }, cam: { yaw: 1, pitch: 0.3, dist: 10, want: 10, cur: 10 }, mode: 'solo', send() { } };
  window.C = C; C.targets = []; C.setTarget = (id) => C.targets.push(id); C.talks = []; C.interact = (id) => C.talks.push(id);
  ` + src.slice(a, b) + `; window.bindInput = bindInput; window.moveSelf = moveSelf; window.pick = pick;`);
const C = w.C;
C.self = { x: 0, y: 0, z: 0, ry: 1, vy: 0, grounded: true };
C.ents.set(1, { id: 1, s: { f: 0, a: [] } });
// one creature straight ahead of the camera (centre of the screen) and one at the cursor spot (100, 100)
C.ents.set(7, { id: 7, model: { visible: true, position: { x: 0, y: 0, z: 0 }, userData: { h: 2 } } });
C.ents.set(8, { id: 8, model: { visible: true, position: { x: 1, y: 0, z: 0 }, userData: { h: 2 } } });
w.__proj = (v) => v.x === 0 ? [0, 0, 0.5] : [100 / 500 - 1, 1 - 100 / 400, 0.5];
w.bindInput();
const mouse = (t, o) => (t === 'mousedown' ? cv : w).dispatchEvent(new w.MouseEvent(t, Object.assign({ bubbles: true }, o)));
const move = (dx, dy) => { const e = new w.MouseEvent('mousemove', { bubbles: true }); Object.defineProperty(e, 'movementX', { value: dx }); Object.defineProperty(e, 'movementY', { value: dy || 0 }); w.dispatchEvent(e); };
const key = (t, k) => w.dispatchEvent(new w.KeyboardEvent(t, { key: k, bubbles: true }));
const step = (n) => { for (let i = 0; i < (n || 1); i++) w.moveSelf(1 / 60); };
const near = (x, y) => Math.abs(x - y) < 1e-6;

ok(C.camCfg.look === true, 'Mouse look is on by default');
ok(doc.getElementById('crosshair') && doc.getElementById('lookhint'), 'the page has a crosshair and a hint for the free cursor');
C.lookHint();
ok(doc.getElementById('lookhint').style.display === 'block' && doc.getElementById('crosshair').style.display === 'none', 'before the first click the hint shows and the crosshair does not');

// A and D strafe: you keep facing the same way and move to the side
C.keys.a = true; let x0 = C.self.x, z0 = C.self.z, r0 = C.self.ry; step(30); C.keys.a = false;
let mvx = C.self.x - x0, mvz = C.self.z - z0;
ok(near(C.self.ry, r0) && Math.hypot(mvx, mvz) > 2, 'A moves you to the side without turning you');
ok(Math.abs(mvx * Math.sin(r0) + mvz * Math.cos(r0)) < 1e-6, 'and the step is square to the way you face');
C.keys.d = true; x0 = C.self.x; z0 = C.self.z; step(30); C.keys.d = false;
ok(near(C.self.ry, r0) && (C.self.x - x0) * mvx + (C.self.z - z0) * mvz < 0, 'D moves you the other way, still without turning');
C.keys.arrowleft = true; step(30); C.keys.arrowleft = false;
ok(C.self.ry > r0 + 1 && near(C.cam.yaw - C.self.ry, 1 - r0), 'the left arrow still turns you, and the camera turns with you');

// mouse look: the first click on the world captures the mouse and still targets what was under the cursor
C.self.ry = C.cam.yaw = 1;
mouse('mousedown', { button: 0, clientX: 100, clientY: 100 });
ok(locked === cv && lockAsks === 1, 'a click on the world captures the mouse');
mouse('mouseup', { button: 0, clientX: 100, clientY: 100 });
ok(C.targets[C.targets.length - 1] === 8, 'that first click targets what was under the cursor');
ok(doc.getElementById('crosshair').style.display === 'block' && doc.getElementById('lookhint').style.display === 'none', 'the crosshair shows while the mouse is captured, and the hint goes');
// plain mouse movement turns you and the camera together, and up and down tilts the camera
const p0 = C.cam.pitch; move(-100, 20);
ok(near(C.cam.yaw, 1.5) && near(C.self.ry, 1.5) && C.cam.pitch > p0, 'moving the mouse turns you and the camera together, and tilts the camera');
C.camCfg.sens = 2; move(50, 0); C.camCfg.sens = 1;
ok(near(C.cam.yaw, 1.0) && near(C.self.ry, 1.0), 'mouse sensitivity scales it');
C.camCfg.inv = true; const p1 = C.cam.pitch; move(0, 20); C.camCfg.inv = false;
ok(C.cam.pitch < p1, 'invert up and down still works');
// a click in mouse look targets what the crosshair is on
mouse('mousedown', { button: 0 }); mouse('mouseup', { button: 0 });
ok(C.targets[C.targets.length - 1] === 7, 'a left-click in mouse look targets what the crosshair is on');
mouse('mousedown', { button: 2 }); mouse('mouseup', { button: 2 });
ok(C.talks[C.talks.length - 1] === 7, 'a right-click in mouse look attacks or talks to what the crosshair is on');
// the right button swings the camera round you without turning you; let go and it comes back behind you
step(40);
mouse('mousedown', { button: 2 }); move(-300, 0);
ok(near(C.cam.yaw, 2.5) && near(C.self.ry, 1.0), 'holding the right button swings the camera round you without turning you');
C.keys.w = true; x0 = C.self.x; z0 = C.self.z; step(10); C.keys.w = false;
ok(near(C.self.ry, 1.0) && Math.abs((C.self.x - x0) - Math.sin(1) * Math.hypot(C.self.x - x0, C.self.z - z0)) < 1e-6, 'while it is held, W still runs the way you face');
mouse('mouseup', { button: 2 });
ok(!C.talks.includes(undefined) && C.talks.length === 1, 'letting go after a swing is not a click');
step(60);
ok(Math.abs(C.cam.yaw - C.self.ry) < 0.02, 'let go and the camera comes back behind you');
// running in mouse look goes where the camera looks
C.self.ry = 0.2; C.keys.w = true; step(1); C.keys.w = false;
ok(near(C.self.ry, C.cam.yaw), 'in mouse look you run where the camera looks');
// dead riders can look around but do not turn
C.ents.get(1).s.f = 1; const rd = C.self.ry; move(-100, 0); C.ents.get(1).s.f = 0;
ok(near(C.self.ry, rd), 'a dead rider\'s camera moves but they do not turn');
// Alt frees the cursor, and Alt again takes it back
key('keydown', 'Alt');
ok(locked === null, 'Alt frees the cursor');
const y1 = C.cam.yaw; move(-200, 0);
ok(near(C.cam.yaw, y1), 'with the cursor free, moving the mouse does not turn the camera');
key('keydown', 'w'); key('keyup', 'w');
ok(locked === null, 'a movement key does not take back a cursor freed with Alt');
key('keydown', 'Alt');
ok(locked === cv, 'Alt again takes the mouse back');
// a window opening frees the cursor; a movement key takes it back once it is shut
const win = doc.createElement('div'); win.className = 'win'; win.style.display = 'none'; doc.getElementById('wins').append(win);
const settle = () => new Promise(r => setTimeout(r, 0));
(async () => {
  await settle();
  win.style.display = 'block'; await settle();
  ok(locked === null, 'opening a window frees the cursor');
  key('keydown', 'w'); key('keyup', 'w');
  ok(locked === null, 'a movement key does not take it back while the window is open');
  win.style.display = 'none'; await settle();
  key('keydown', 'w'); key('keyup', 'w');
  ok(locked === cv, 'once the window is shut, a movement key takes the mouse back');
  // 0.72.4: a window's first opening (no style yet) frees the cursor too; this is what the game's windows do the first time
  key('keydown', 'w'); key('keyup', 'w');
  ok(locked === cv, 'back in mouse look before a new window opens');
  const fresh = doc.createElement('div'); fresh.className = 'win'; doc.getElementById('wins').append(fresh); await settle();
  fresh.style.display = 'block'; await settle();
  ok(locked === null, 'a window opening for the very first time frees the cursor (it used to be missed)');
  fresh.style.display = 'none'; await settle();
  // typing in chat never captures
  doc.exitPointerLock(); typing = true; key('keydown', 'w'); typing = false;
  ok(locked === null, 'typing in chat never captures the mouse');
  // 0.72.3 action targeting: the living enemy nearest the crosshair is the soft target; an attack with nothing targeted takes it
  { const sa = src.indexOf('// 0.72.3 action targeting'), sb = src.indexOf('C.tabTarget = function');
    ok(sa > 0 && sb > sa, 'main.js has the action targeting code');
    w.WWD.ABILITIES = { shot: { tgt: 'enemy' }, salve: { tgt: 'friend' } }; w.WWD.MOBS = { rat: {} };
    const sends = []; C.send = (m) => sends.push(m);
    w.eval('(function () { const T = THREE, D = WWD, W = WWW, C = window.C, UI = window.UI || { onTarget() { } }; ' + src.slice(src.indexOf('C.isFoe = '), sb) + ' })();');
    key('keydown', 'w'); key('keyup', 'w');
    ok(C.looking(), 'back in mouse look');
    C.ents.set(7, { id: 7, x: 0, y: 0, z: 10, s: { f: 0, x: 0, z: 10 }, info: { k: 'm', ty: 'rat' }, model: { visible: true, position: { x: 0, y: 0, z: 10 }, userData: { h: 1 } } });
    C.ents.set(8, { id: 8, x: 1, y: 0, z: 30, s: { f: 0, x: 1, z: 30 }, info: { k: 'm', ty: 'rat' }, model: { visible: true, position: { x: 1, y: 0, z: 30 }, userData: { h: 1 } } });
    C.ents.set(9, { id: 9, x: 0, y: 0, z: 5, s: { f: 0 }, info: { k: 'n', ty: 'barkeep' }, model: { visible: true, position: { x: 0, y: 0, z: 5 }, userData: { h: 2 } } });
    C.self.x = 0; C.self.z = 0;
    w.__proj = (v) => v.z === 10 ? [0.02, 0.03, 0.5] : v.z === 30 ? [0.6, 0.5, 0.5] : [0, 0, 0.5];   // the near rat is on the crosshair, the far one off to the side
    ok(C.softPick() === 7, 'the enemy nearest the crosshair is the soft target (a townsman on the crosshair is not)');
    w.__proj = (v) => v.z === 10 ? [0.9, 0.9, 0.5] : [0.9, -0.9, 0.5];
    ok(C.softPick() === 0, 'nothing near the crosshair: no soft target');
    w.__proj = (v) => v.z === 10 ? [0.02, 0.03, 0.5] : [0.6, 0.5, 0.5];
    C.soft = C.softPick(); C.target = 0; C.setTarget = (id) => { C.target = id; };
    C.cast('shot');
    ok(C.target === 7 && sends.some(m => m.c === 'cast' && m.ab === 'shot' && m.id === 7), 'an attack with nothing targeted takes the soft target');
    C.target = 8; sends.length = 0; C.cast('shot');
    ok(sends.some(m => m.c === 'cast' && m.id === 8), 'an attack keeps a living target you picked yourself');
    C.ents.get(8).s.f = 1; C.cast('shot');
    ok(C.target === 7, 'if your target has died, the attack takes the soft target');
    C.target = 0; C.cast('salve');
    ok(C.target === 0, 'a helpful spell never takes an enemy as its target');
    doc.exitPointerLock(); C.soft = C.softPick();
    ok(C.soft === 0, 'with the cursor free there is no soft target (click to target, as in WoW)');
    ['7', '8', '9'].forEach(id => C.ents.delete(+id));
    const ui = fs.readFileSync(base + '/js/settings-ui.js', 'utf8');
    ok(/Action targeting/.test(ui) && /cfg\.actionTarget/.test(ui), 'Settings > Camera can switch action targeting off');
    ok(/const lift = cm\.dist < 0\.75 \? 0 : Math\.min\(/.test(src) && /look\.set\(s\.x, s\.y \+ 1\.75 \+ lift, s\.z\)/.test(src), 'the camera turns about a point above your head, so you stand below the crosshair');
  }
  // Mouse look off: the classic drag controls
  C.camCfg.look = false; C.self.ry = 0; C.cam.yaw = 0.5;
  mouse('mousedown', { button: 2, clientX: 400, clientY: 400 });
  ok(near(C.self.ry, 0.5), 'with Mouse look off, the right button turns you to face where the camera looks (classic)');
  move(-100, 0);
  ok(locked === cv && near(C.self.ry, 1.0) && near(C.cam.yaw, 1.0), 'and right-drag turns you and the camera together');
  mouse('mouseup', { button: 2 });
  ok(locked === null, 'letting go frees the cursor');
  mouse('mousedown', { button: 0, clientX: 400, clientY: 400 }); move(-100, 0); mouse('mouseup', { button: 0 });
  ok(near(C.cam.yaw, 1.5) && near(C.self.ry, 1.0), 'left-drag looks around you without turning you');
  move(-100, 0);
  ok(near(C.cam.yaw, 1.5), 'and plain mouse movement does nothing');
  C.keys.a = true; const r2 = C.self.ry; step(10); C.keys.a = false;
  ok(near(C.self.ry, r2), 'A still strafes with Mouse look off');
  // the setting is kept with the other camera settings
  C.saveCam(); ok(JSON.parse(store['sundown.cam']).look === false, 'Mouse look is saved with the other camera settings');
  // the rest of the page knows about it
  const ui = fs.readFileSync(base + '/js/ui.js', 'utf8'), st = fs.readFileSync(base + '/js/settings-ui.js', 'utf8'), kb = fs.readFileSync(base + '/js/keys.js', 'utf8'), css = fs.readFileSync(base + '/style.css', 'utf8');
  ok(/Mouse look/.test(st) && /cfg\.look/.test(st), 'Settings > Camera has a Mouse look switch');
  ok(/<td>A D<\/td><td>Step to the side/.test(ui) && /<td>Alt<\/td>/.test(ui), 'the Controls window says A and D step to the side, and what Alt does');
  ok(/'left', 'Step left', 'a'/.test(kb) && /'right', 'Step right', 'd'/.test(kb), 'Settings > Keys calls A and D Step left and Step right');
  ok(/#crosshair\{/.test(css) && /#lookhint\{/.test(css), 'the crosshair and the hint are styled');
  // 0.72.2: the realm address in config.js may be a bare host name; it still reaches the game server
  { const t = fs.readFileSync(base + '/js/title-ui.js', 'utf8').match(/const wsUrl = [^\n]+/); const f = t && new Function('return ' + t[0].replace(/^const wsUrl = /, '').replace(/;$/, ''))();
    ok(f && f('tombstone.westus3-01.azurewebsites.net') === 'wss://tombstone.westus3-01.azurewebsites.net/ws' && f('wss://tombstone.westus3-01.azurewebsites.net') === 'wss://tombstone.westus3-01.azurewebsites.net/ws' && f('https://h.example.net/') === 'wss://h.example.net/ws' && f('ws://localhost:8080') === 'ws://localhost:8080/ws' && f('wss://h.example.net/ws') === 'wss://h.example.net/ws', 'a realm address written as a bare host name, or with https://, still reaches the game server'); }
  console.log(failed ? failed + ' FAILED' : 'ALL PASS');
  process.exit(failed ? 1 : 0);
})();
