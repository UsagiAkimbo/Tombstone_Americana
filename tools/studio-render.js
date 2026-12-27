// The art studio's camera (0.73): photographs the game's own models with the game's own renderer, lights and shaders, in
// headless Chrome, so every department reviews what players see and not a Blender approximation.
//   node tools/studio-render.js SHOTS.json OUT.png [--root <game dir>] [--cell 360x480] [--cols 6] [--bg #8b7a66]
// Needs playwright-core (NODE_PATH may point at it) and Chrome or Edge (CHROME=<path> to name one).
// SHOTS is a list of cells: { label, kind, ..., yaw (degrees, 0 = facing us), pitch, focus, dist, fov, clip, t }
//   kind 'human': spec = { sex, look: [...10], gv: {slot: [look, c1, c2, pattern, q]}, size, undead, mask, hunch... }
//   kind 'mob' | 'npc' | 'obj': info passed to GFX.makeModel ({ k, ty, sc, i, n })
//   kind 'js': code = the body of a function (G, T, D, W) that returns an Object3D (props, buildings, anything else)
//   kind 'part': a human piece by name: { sex, parts: ['head', ...] }
//   focus: 'body' (default: fit the whole model) | 'face' | 'bust' | [x, y, z] with dist
//   before: "<code run once before this cell>" (async allowed)
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright-core');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const root = path.resolve(opt('root', path.join(__dirname, '..')));
const [cw, ch] = opt('cell', '360x480').split('x').map(Number), bg = opt('bg', '#8b7a66');
const shots = JSON.parse(fs.readFileSync(args[0], 'utf8')), OUT = args[1], cols = Math.min(shots.length, +opt('cols', 6));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json' };
const srv = http.createServer((q, r) => {
  const p = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html'));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
const chrome = process.env.CHROME || ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/opt/pw-browsers/chromium'].find(f => fs.existsSync(f));
(async () => {
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch({ executablePath: chrome, headless: true, args: ['--use-angle=' + (process.env.ANGLE || 'default'), '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 900, height: 600 } });
  const errs = []; pg.on('pageerror', e => errs.push(e.message)); pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning' && /paint|THREE|shader/i.test(m.text())) errs.push(m.text()); });
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/', { waitUntil: 'load' });
  await pg.waitForFunction(() => typeof GFX !== 'undefined' && GFX.humanReady && GFX.humanReady('m') && GFX.humanReady('f'), null, { timeout: 90000 });
  const url = await pg.evaluate(async ({ shots, cw, ch, cols, bg }) => {
    const G = GFX, T = THREE, D = WWD, W = WWW, rows = Math.ceil(shots.length / cols), lab = 24;
    window.requestAnimationFrame = () => 0;            // the title screen stops drawing; the studio has the GPU
    const out = document.createElement('canvas'); out.width = cols * cw; out.height = rows * (ch + lab); const X = out.getContext('2d'); X.fillStyle = '#14100c'; X.fillRect(0, 0, out.width, out.height);
    const cv = document.createElement('canvas'), r = new T.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true });
    r.setPixelRatio(1); r.setSize(cw, ch, false); r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    const wait = (ms) => new Promise(f => setTimeout(f, ms)), log = [];
    for (let i = 0; i < shots.length; i++) {
      const s = shots[i], sc = new T.Scene(); sc.background = new T.Color(s.bg || bg);
      sc.add(new T.HemisphereLight(0xbfd8ff, 0x6a4a2a, 0.9)); const sun = new T.DirectionalLight(0xffe2b0, 2.4); sc.add(sun, sun.target);
      let m = null, err = '';
      try {
        if (s.before) await (new Function('G', 'T', 'D', 'W', 'return (async () => {' + s.before + '})()'))(G, T, D, W);
        if (s.kind === 'human') m = G.humanBuild(Object.assign({ gv: {}, size: 512 }, s.spec));
        else if (s.kind === 'js') m = await (new Function('G', 'T', 'D', 'W', 'return (async () => {' + s.code + '})()'))(G, T, D, W);
        else if (s.kind === 'part') { const R = window.HUMAN[s.sex || 'm']; m = G.humanBuild({ sex: s.sex || 'm', look: s.look || D.defaultLook(s.sex || 'm', 0), gv: {}, size: 512 }); }
        else { const info = Object.assign({ k: s.kind === 'npc' ? 'n' : s.kind === 'obj' ? 'o' : 'm', i: 7, sc: 1 }, s.info);
          for (let t = 0; t < 60; t++) { m = G.makeModel(info); if (m && !m.userData.beastWait && !m.userData.humanWait && !m.userData.wait) break; await wait(100); } }
      } catch (e) { err = String(e && e.stack || e).slice(0, 300); }
      if (!m) { log.push((s.label || i) + ': no model ' + err); X.fillStyle = '#a03020'; X.fillText((s.label || '') + ' FAILED', (i % cols) * cw + 8, Math.floor(i / cols) * (ch + lab) + 20); continue; }
      sc.add(m);
      const hs = m.userData.human, bt = m.userData.beast;
      if (hs) { hs.mixer.stopAllAction(); const c = s.clip || 'idle'; for (const L of ['L_', 'U_']) { const a = hs.act[L + c]; if (a) { a.reset(); a.play(); } } hs.mixer.setTime(s.t == null ? 0.4 : s.t); }
      if (bt) { bt.mixer.stopAllAction(); const a = bt.act[s.clip || 'idle'] || bt.act.idle; a.reset(); a.play(); bt.mixer.setTime(s.t == null ? 0.4 : s.t); if (bt.fly && s.alt == null) m.userData.body.position.y = 1; }
      m.updateMatrixWorld(true);
      const box = new T.Box3(), v = new T.Vector3(); let tris = 0, calls = 0;
      m.traverse(o => { if (!o.isMesh || !o.geometry.attributes.position) return; let vis = true; for (let q = o; q; q = q.parent) if (!q.visible) vis = false; if (!vis) return;
        if (o.parent && o.parent.isLOD && o.parent.levels[0].object !== o) return;
        const P = o.geometry.attributes.position, n = o.geometry.index ? o.geometry.index.count : P.count; tris += n / 3 * (o.isInstancedMesh ? o.count : 1); calls++;
        if (o.isInstancedMesh) { box.expandByObject(o); return; }
        const st = Math.max(1, Math.floor(P.count / 4000)); for (let k = 0; k < P.count; k += st) { v.fromBufferAttribute(P, k); if (o.isSkinnedMesh) o.applyBoneTransform(k, v); v.applyMatrix4(o.matrixWorld); box.expandByPoint(v); } });
      const c = box.getCenter(new T.Vector3()), sz = box.getSize(new T.Vector3());
      const cam = new T.PerspectiveCamera(s.fov || 28, cw / ch, 0.05, 2000), yaw = (s.yaw || 0) * Math.PI / 180, pit = (s.pitch == null ? 6 : s.pitch) * Math.PI / 180;
      let f = c, dist;
      const tan = Math.tan(cam.fov * Math.PI / 360);
      if (hs && (s.focus === 'face' || s.focus === 'bust')) { const hb = hs.bones.head.getWorldPosition(new T.Vector3()); f = hb.add(new T.Vector3(0, s.focus === 'face' ? 0.16 : -0.12, 0.02)); dist = (s.focus === 'face' ? 0.27 : 0.62) / tan; }
      else if (Array.isArray(s.focus)) { f = new T.Vector3(...s.focus); dist = s.dist || 5; }
      else { const w2 = Math.abs(Math.cos(yaw)) * sz.x + Math.abs(Math.sin(yaw)) * sz.z, d2 = Math.abs(Math.sin(yaw)) * sz.x + Math.abs(Math.cos(yaw)) * sz.z; dist = Math.max(sz.y * 0.56 / tan, w2 * 0.56 / tan / cam.aspect) + d2 * 0.5; }
      if (s.dist) dist = s.dist;
      cam.position.set(f.x + Math.sin(yaw) * Math.cos(pit) * dist, f.y + Math.sin(pit) * dist, f.z + Math.cos(yaw) * Math.cos(pit) * dist); cam.lookAt(f);
      const R = Math.max(sz.x, sz.y, sz.z) * 0.8 + 0.5, sa = yaw + 0.6; sun.position.set(c.x + Math.sin(sa) * R * 3, c.y + R * 2.4, c.z + Math.cos(sa) * R * 3); sun.target.position.copy(c); sun.castShadow = true;
      Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 0.1, far: R * 9 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
      const gnd = new T.Mesh(new T.CircleGeometry(R * 6, 40), new T.MeshLambertMaterial({ color: s.ground || '#a48a68' })); gnd.rotation.x = -Math.PI / 2; gnd.position.y = Math.min(0, box.min.y) - 0.002; gnd.receiveShadow = true; if (s.noGround !== true) sc.add(gnd);
      r.render(sc, cam); if (m.traverse) m.traverse(o => { if (o.isLOD) o.update(cam); }); r.render(sc, cam);
      const x = (i % cols) * cw, y = Math.floor(i / cols) * (ch + lab); X.drawImage(cv, x, y); X.fillStyle = '#e8c88a'; X.font = '13px Georgia'; X.fillText((s.label || s.kind) + (s.noStats ? '' : '  ' + Math.round(tris) + ' tris, ' + calls + ' dc'), x + 6, y + ch + 16);
      log.push((s.label || i) + ': ' + Math.round(tris) + ' tris, ' + calls + ' draw calls, size ' + [sz.x, sz.y, sz.z].map(q => q.toFixed(2)).join(' x '));
      sc.remove(m); sun.shadow.map && sun.shadow.map.dispose();
    }
    window._log = log; return out.toDataURL('image/png');
  }, { shots, cw, ch, cols, bg });
  fs.mkdirSync(path.dirname(path.resolve(OUT)), { recursive: true }); fs.writeFileSync(OUT, Buffer.from(url.split(',')[1], 'base64'));
  for (const l of await pg.evaluate(() => window._log)) console.log(l);
  for (const e of [...new Set(errs)].slice(0, 12)) console.log('PAGE: ' + e.slice(0, 400));
  await b.close(); srv.close(); console.log('wrote', OUT);
})().catch(e => { console.error(e); process.exit(1); });
