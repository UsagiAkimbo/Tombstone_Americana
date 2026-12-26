// Role 28 (QA: accessibility and settings) check of 0.72 seasons and weather in the page (jsdom, real modules).
// Covers: the Weather setting (High / Low / Off: persists, applies at once, follows the graphics preset until picked,
// Off stops particles, lightning and weather sound but keeps season colours), Reduce flashing and the flash caps end to
// end, the minimap badge (keyboard, aria-label, UI scale, no overlap, survives a rebuild), the calendar season line
// (dates from the core, across the year boundary), the title screen (nothing before a rider), outdoor instances (the
// Bullring: clear, no particles), smooth indoor/outdoor changes, and weather sound under the volume sliders.
// Run beside jsdom@24 and @napi-rs/canvas:  node seasonsaccessui.js <game folder>   (0.72, role 28; about 10 s)
const base = process.argv[2];
if (!base) { console.log('usage: node seasonsaccessui.js <game folder>  (from a folder with jsdom@24 and @napi-rs/canvas)'); process.exit(2); }
const fs = require('fs');
const { JSDOM } = require('jsdom');
const { createCanvas } = require('@napi-rs/canvas');
let failed = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };

// ---------- a small fake Web Audio graph: enough to follow every path to the speakers ----------
function fakeAudio(w) {
  const all = [];
  class Param { constructor(v) { this.value = v; this.calls = []; } setTargetAtTime(v, t, tau) { this.calls.push(['target', v, tau]); this.value = v; } setValueAtTime(v) { this.value = v; } linearRampToValueAtTime(v) { this.value = v; } exponentialRampToValueAtTime(v) { this.value = v; } cancelScheduledValues() { } }
  class Node { constructor(ctx, kind) { this.ctx = ctx; this.kind = kind; this.outs = []; all.push(this); } connect(d) { this.outs.push(d); return d; } disconnect() { this.outs = []; } }
  class Ctx {
    constructor() { this.sampleRate = 44100; this.currentTime = 0; this.state = 'running'; this.destination = new Node(this, 'dest'); this.listener = { positionX: new Param(0), positionY: new Param(0), positionZ: new Param(0), forwardX: new Param(0), forwardY: new Param(0), forwardZ: new Param(-1) }; Ctx.last = this; }
    createGain() { const n = new Node(this, 'gain'); n.gain = new Param(1); return n; }
    createBiquadFilter() { const n = new Node(this, 'filter'); n.frequency = new Param(350); n.Q = new Param(1); n.gain = new Param(0); n.type = 'lowpass'; return n; }
    createBuffer(ch, len, sr) { const d = new Float32Array(len); return { getChannelData: () => d, duration: len / sr, sampleRate: sr, length: len, numberOfChannels: ch }; }
    createBufferSource() { const n = new Node(this, 'source'); n.playbackRate = new Param(1); n.start = () => { n.started = true; }; n.stop = () => { n.stopped = true; }; return n; }
    createOscillator() { const n = new Node(this, 'osc'); n.frequency = new Param(440); n.start = () => { n.started = true; }; n.stop = () => { n.stopped = true; }; return n; }
    createDynamicsCompressor() { const n = new Node(this, 'comp'); for (const k of ['threshold', 'knee', 'ratio', 'attack', 'release']) n[k] = new Param(0); return n; }
    createStereoPanner() { const n = new Node(this, 'pan'); n.pan = new Param(0); return n; }
    createPanner() { const n = new Node(this, 'panner'); for (const k of ['positionX', 'positionY', 'positionZ']) n[k] = new Param(0); return n; }
    resume() { return Promise.resolve(); }
  }
  w.AudioContext = Ctx; w.webkitAudioContext = Ctx;
  // the loudest path from a node to the speakers (product of the gains on the way)
  const gainTo = (n, seen = new Set()) => {
    if (!n || !n.kind) return 0; if (n.kind === 'dest') return 1; if (seen.has(n)) return 0; seen.add(n);
    let best = 0; for (const o of n.outs) { const g = gainTo(o, seen); if (g > best) best = g; }
    seen.delete(n); return best * (n.kind === 'gain' ? n.gain.value : 1);
  };
  return { all, gainTo, Ctx };
}

// ---------- load the page's scripts (real modules; a gfx.js stand-in with a sky, sun, light and fog) ----------
function load(prefs) {
  const html = fs.readFileSync(base + '/index.html', 'utf8').replace(/<script[^>]*><\/script>/g, '');
  const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.test/' });
  const w = dom.window;
  for (const k in (prefs || {})) w.localStorage.setItem(k, prefs[k]);
  w.HTMLCanvasElement.prototype.getContext = function (t) { if (t !== '2d') return null; if (!this._c) { this._c = createCanvas(this.width || 300, this.height || 150); } if (this._c.width !== this.width || this._c.height !== this.height) { this._c.width = this.width; this._c.height = this.height; } const cx = this._c.getContext('2d'); if (!cx._wrapped) { const di = cx.drawImage.bind(cx); cx.drawImage = (im, ...a) => di(im && im._c ? im._c : im, ...a); cx._wrapped = 1; } return cx; };
  w.HTMLCanvasElement.prototype.toDataURL = function () { return this._c ? this._c.toDataURL() : 'data:,'; };
  const audio = fakeAudio(w);
  const errors = []; w.addEventListener('error', (e) => errors.push((e.filename || '') + ': ' + e.message));
  const runSrc = (src, name) => { const sc = w.document.createElement('script'); sc.textContent = src + '\n//# sourceURL=' + name; w.document.body.appendChild(sc); };
  const order = [...fs.readFileSync(base + '/index.html', 'utf8').matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
  const SKY = " G.scene = new T.Scene(); G.scene.fog = new T.Fog(0xe9cfa6, 60, 420); G.sky = { visible: true };" +
    " G.sun = new T.DirectionalLight(0xffffff, 3); G.hemi = new T.HemisphereLight(0xddeeff, 0x886644, 1.2);" +
    " G.skyMat = { uniforms: { top: { value: new T.Color() }, hor: { value: new T.Color() }, night: { value: 0 }, sunCol: { value: new T.Color() }, sunDir: { value: new T.Vector3(0, 1, 0) } } };" +
    " G.updateSky = function (dt, focus, map, haunt) { G.sun.intensity = 3; G.sun.color.setHex(0xfff0dd); G.hemi.intensity = 1.2; G.hemi.color.setHex(0xddeeff); G.hemi.groundColor.setHex(0x886644); const u = G.skyMat.uniforms; u.top.value.setHex(0x3d7fd0); u.hor.value.setHex(0xe9cfa6); u.night.value = 0; u.sunCol.value.setHex(0xffeed0); G.scene.fog.near = 60; G.scene.fog.far = 420; G.scene.fog.color.setHex(0xe9cfa6); };" +
    " G.cam = new T.PerspectiveCamera(60, 1, 0.3, 900); G.cam.position.set(0, 2, 96); G.scene.add(G.cam); G.cam.updateMatrixWorld();" +
    " G.updateFx = function (dt) { G._fxN = (G._fxN || 0) + 1; }; G.setPreset = function (n) { G.preset = { view: 400 }; G.presetName = n; }; G.setMap = function () {}; G.night = 0; G.preset = { view: 400 };";
  for (const f of order) {
    if (/town-gfx\.js$|main\.js$/.test(f)) continue;
    if (/\/gfx\.js$/.test(f)) { const src = fs.readFileSync(base + '/js/gfx.js', 'utf8'); const a = src.indexOf('class Builder {'), b = src.indexOf('G.Builder = Builder;'); runSrc("const GFX = (() => { const T = THREE; " + src.slice(a, b) + " const c = document.createElement('canvas'); c.width = c.height = 64; const G = { Builder, zone: new T.Group(), basin: new T.Group(), makeModel: () => new T.Group(), TEXSETS: {}, mapImgs: { zone: c, basin: c }, mapImg: c, dayT: 0.5, mapRev: 0, vegMeshes: [], townLights: [], glowMat: new T.MeshLambertMaterial({ vertexColors: true }), map: 'zone' }; G.windMatFor = (col) => new T.MeshLambertMaterial({ color: col }); G.buildTerrainFor = () => {}; const animWolf = () => {}; " + src.slice(src.indexOf('G.animate = function'), src.indexOf('// ================= effects')) + SKY + " return G; })();", 'gfx-stub'); continue; }
    runSrc(fs.readFileSync(base + '/' + f, 'utf8'), f);
  }
  const cssTxt = fs.readFileSync(base + '/style.css', 'utf8'); const stEl = w.document.createElement('style'); stEl.textContent = cssTxt; w.document.head.appendChild(stEl);
  const E = { w, errors, audio, D: w.eval('WWD'), U: w.eval('UI'), G: w.eval('GFX'), SFX: w.eval('SFX'), LS: w.LS };
  E.D.CAL_NOW = Date.UTC(2026, 11, 26, 19);   // Dec 26 2026, noon in Phoenix
  w.C = { ents: new Map(), you: 1, send: () => {}, me: null, self: null };
  return E;
}
function enter(E, map) {
  const { w, U } = E;
  w.C.me = { id: 1, cls: 'gunslinger', race: 'settler', n: 'Tester', l: 30, xp: 0, xn: 100, $: 5000, bags: [], eq: {}, tal: [], st: { hp: 300, armor: 200, grit: 20, might: 60, spirit: 0, crit: 7, haste: 2, wmin: 20, wmax: 30, spd: 1.8 }, q: {}, qd: {}, map, party: null, kn: [], fix: 1, fixCost: 0, ilvl: 11 };
  w.C.self = { x: 0, y: 0, z: 96, ry: 0, grounded: true };
  try { U.start(); } catch (e) { E.errors.push('U.start: ' + e.message); }
  if (w.MINIMAP && !w.document.querySelector('#mini .mm-wrap')) { try { w.MINIMAP.build(); } catch (e) { E.errors.push('MM.build: ' + e.message); } }
}
// one game frame the way main.js runs it: sky, effects (weather frames), then the interface frame (the glue's tick)
function frames(E, secs, dt, each) {
  dt = dt || 1 / 30; const { G, U, w } = E; const n = Math.round(secs / dt);
  for (let k = 0; k < n; k++) {
    E.t = (E.t || 0) + dt;
    if (E.audio.Ctx.last) E.audio.Ctx.last.currentTime += dt;   // the sound clock runs with the game
    G.updateSky(dt, null, w.C.me ? w.C.me.map : 'zone', 0);
    G.updateFx(dt);
    if (w.C.me) U.frame(dt);
    if (each) each(E.t);
  }
}

// =====================================================================================================================
// 1. title screen: nothing before a rider is in the world
// =====================================================================================================================
const E = load({});
const { w, D, U, G, SFX, LS } = E;
ok(!E.errors.length, 'every script loads' + (E.errors.length ? ': ' + E.errors.join(' | ') : ''));
G.weatherSky.now = () => E.t || 0; G.weatherStrikeNow = () => E.t || 0;
G.setPreset('high');            // GFX.init does this at boot
SFX.init();                     // the first click on the title screen starts sound
{
  // the title screen calls GFX.updateSky (the Reach at sunset) and GFX.updateFx every frame, with C.me still null
  const strikes0 = G.weatherStrikeStats().flashes;
  for (let k = 0; k < 300; k++) { E.t = (E.t || 0) + 1 / 30; G.updateSky(0, null, 'zone', 0); G.updateFx(1 / 30); }
  const cs = G.cloudState ? G.cloudState() : { made: false }, vs = G.weatherVfxStats ? G.weatherVfxStats() : { built: false };
  ok(!G.weatherState.started && !cs.made && !vs.built && G.weatherStrikeStats().flashes === strikes0 && G.weatherStrikeStats().drawCalls === 0,
    'title screen: no weather frames run (no clouds built, no particles, no lightning) before a rider is in the world');
  ok(SFX.weatherState() === null && !(SFX.seasonAmbInfo && SFX.seasonAmbInfo().season), 'title screen: no weather sound and no season ambience before a rider is in the world');
  const ws = G.weatherSky.state();
  ok(ws.k === 'clear' && ws.flash === 0, 'title screen: the sky carries no weather and no flash');
}

// =====================================================================================================================
// 2. the Weather setting
// =====================================================================================================================
enter(E, 'nola');
const me = w.C.me;
me.wx = ['storm', 0.9, 900];
frames(E, 1);
ok(G.weatherQ === 'high' && LS.get('sundown.weather') == null, 'never picked: Weather starts High with High graphics (nothing saved)');
ok(G.weatherState.k === 'storm' && G.weatherVfxStats().count > 0, 'a storm in New Orleans: the glue sends it and rain falls (' + G.weatherVfxStats().count + ' drops)');
// Settings > Video shows the rows
U.toggle('settings', true);
const sw = () => [...w.document.querySelectorAll('.win')].find(x => x.querySelector('.wxrow'));
const sel = () => sw() && sw().querySelector('.wxrow select');
const flBox = () => sw() && sw().querySelector('.wxflash input[type=checkbox]');
ok(sel() && sel().value === 'high' && flBox() && !flBox().checked, 'Settings > Video: a Weather row (High) and a "Reduce flashing" checkbox under it (off)');
ok(sel() && sel().closest('label') && /Weather/.test(sel().closest('label').textContent) && flBox().closest('label') && /Reduce flashing/.test(flBox().closest('label').textContent), 'both controls sit inside their labels (screen readers name them)');
{ const rows = [...sw().querySelectorAll('.srow')]; const a = rows.findIndex(r => r.classList.contains('wxrow')), b = rows.findIndex(r => r.classList.contains('wxflash')); ok(a >= 0 && b === a + 1, 'Reduce flashing sits right under the Weather row'); }
// follows the graphics preset until chosen, and the shown value follows too
const gsel = [...sw().querySelectorAll('select')].find(s => [...s.options].some(o => o.value === 'medium'));
gsel.value = 'low'; gsel.onchange();
ok(G.weatherQ === 'low' && sel().value === 'low' && LS.get('sundown.weather') == null, 'never picked: Low graphics turns Weather to Low, and the Weather row shows Low at once (still not saved)');
frames(E, 0.6);
ok(G.weatherVfxStats().cap <= 2000 && G.weatherVfxStats().quality === 'low', 'Low draws at most a third (cap ' + G.weatherVfxStats().cap + ')');
gsel.value = 'high'; gsel.onchange();
ok(G.weatherQ === 'high' && sel().value === 'high', 'back to High graphics: Weather back to High');
// the player picks Off
sel().value = 'off'; sel().onchange();
const afterOff = G.weatherVfxStats(), sky0 = G.weatherSky.state();
ok(LS.get('sundown.weather') === 'off' && G.weatherQ === 'off', 'Off is saved');
ok(!afterOff.inScene && afterOff.count === 0 && afterOff.drawCalls === 0, 'Off applies at once: the rain mesh leaves the scene in the same moment (no frame needed)');
ok(sky0.k === 'clear' && sky0.prog === 1, 'Off applies at once: the sky drops the storm without a 20-second ease');
{
  const st0 = G.weatherStrikeStats(); const seasonLooks = []; const realApply = G.seasonApply; G.seasonApply = function (look) { seasonLooks.push(look); return realApply.apply(this, arguments); };
  frames(E, 60);
  const st1 = G.weatherStrikeStats(), ws = SFX.weatherState();
  ok(st1.flashes === st0.flashes && st1.bolts === st0.bolts && st1.drawCalls === 0, 'Off: a minute of storm brings no bolts, no sheet lightning, no flashes');
  ok(ws && ws.off && ws.out === 0 && Object.values(ws.layers).every(v => v === 0) && ws.sources === 0, 'Off: weather sound is silent and its sources are stopped' + (ws ? ' (' + JSON.stringify({ out: ws.out, sources: ws.sources }) + ')' : ''));
  ok(SFX.thunder(1, 1) === false, 'Off: thunder refuses to play');
  ok(!G.cloudStats().visible, 'Off: the cloud layer hides');
  ok(G.weatherVfxStats().count === 0 && !G.weatherVfxStats().inScene, 'Off: still no particles after a minute');
  ok(seasonLooks.length > 50 && seasonLooks.every(l => l && typeof l.dry === 'number'), 'Off keeps the season colours (the look is still applied, ' + seasonLooks.length + ' times)');
  G.seasonApply = realApply;
}
gsel.value = 'low'; gsel.onchange();
ok(G.weatherQ === 'off' && sel().value === 'off', 'once picked, the graphics preset no longer changes Weather');
sel().value = 'high'; sel().onchange(); frames(E, 0.5);
ok(G.weatherVfxStats().count > 0 && G.weatherSky.state().k === 'storm', 'High again: the storm is back at once');
// persists: a fresh page with the saved choice
{
  const E2 = load({ 'sundown.weather': 'low', 'sundown.preset': 'high', 'sundown.wxflash': '1' });
  E2.G.setPreset('high');
  ok(E2.G.weatherQ === 'low', 'a reload keeps the saved Weather (Low), even with High graphics');
  ok(E2.G.weatherFlashScale === 0.35 && E2.G.reduceFlash() === true, 'a reload keeps Reduce flashing (flash scale 0.35)');
  const E3 = load({ 'sundown.preset': 'low' }); E3.G.setPreset('low');
  ok(E3.G.weatherQ === 'low' && E3.G.weatherFlashScale === 1, 'a new player with Low graphics saved starts on Low weather, full flashes');
}

// =====================================================================================================================
// 3. photosensitivity: the flash caps end to end, and Reduce flashing
// =====================================================================================================================
function flashRun(E, secs) {
  const times = [], peaks = []; let peak = 0, whiteish = 0, overCap = 0;
  const cap = E.G.weatherSky.FLASH.sunCap;
  let last = E.G.weatherStrikeStats().flashes;
  frames(E, secs, 1 / 60, (t) => {
    const s = E.G.weatherStrikeStats().flashes; if (s !== last) { times.push(t); last = s; }
    const f = E.G.weatherSky.state().flash; if (f > peak) peak = f;
    const c = E.G.sun.color; if (c.r > 0.97 && c.g > 0.97 && c.b > 0.97 && f > 0.01) whiteish++;
    if (E.G.sun.intensity > cap + 1e-6) overCap++;
  });
  return { times, peak, whiteish, overCap };
}
function capsHold(times) {
  let gap = Infinity; for (let k = 1; k < times.length; k++) gap = Math.min(gap, times[k] - times[k - 1]);
  let win = 0; for (let k = 0; k < times.length; k++) { let n = 0; for (let j = k; j < times.length && times[j] - times[k] < 10; j++) n++; win = Math.max(win, n); }
  return { gap, win };
}
{
  // a heavy storm for three minutes, every flash counted where it lights the scene
  const accepted = []; const realFlash = G.weatherFlash;
  G.weatherFlash = function (s) { const r = realFlash(s); if (r) accepted.push(E.t); return r; };
  me.wx = ['storm', 1, 900];
  const run = flashRun(E, 180);
  const c1 = capsHold(run.times), c2 = capsHold(accepted);
  ok(run.times.length >= 10, 'a heavy storm brings lightning (' + run.times.length + ' flashes in 3 minutes)');
  ok(c1.gap >= 4 && c1.win <= 3, 'bolts and sheets: at least 4 s apart (closest ' + c1.gap.toFixed(2) + ' s) and never more than 3 in 10 s (most ' + c1.win + ')');
  ok(c2.gap >= 4 && c2.win <= 3, 'flashes that light the scene: at least 4 s apart (closest ' + c2.gap.toFixed(2) + ' s), at most 3 in 10 s (most ' + c2.win + ')');
  ok(run.peak <= 0.9 + 1e-6 && run.whiteish === 0 && run.overCap === 0, 'never white: flash strength at most 0.9 (peak ' + run.peak.toFixed(2) + '), the sun never turns white, its light stays under the cap');
  // anyone asking for a flash every frame still gets the caps
  const spam = []; frames(E, 30, 1 / 60, (t) => { if (realFlash(1)) spam.push(t); });
  const c3 = capsHold(spam);
  ok(spam.length <= 8 && c3.gap >= 4 && c3.win <= 3, 'a flash asked for every frame for 30 s: ' + spam.length + ' let through, closest ' + c3.gap.toFixed(2) + ' s, at most ' + c3.win + ' in 10 s');
  G.weatherFlash = realFlash;
  frames(E, 1, 1 / 60);   // let the last flash the spam got through fade out first, so it isn't counted in the soft run
  // Reduce flashing: the checkbox, saved, and the light is much softer
  flBox().checked = true; flBox().onchange();
  ok(G.weatherFlashScale === 0.35 && LS.get('sundown.wxflash') === '1', 'Reduce flashing: checking it sets the flash scale to 0.35 and saves it');
  const soft = flashRun(E, 120);
  ok(soft.times.length >= 5 && soft.peak <= 0.9 * 0.35 + 1e-6 && soft.peak < run.peak * 0.5, 'Reduce flashing: every flash is at most 0.32 strong (peak ' + soft.peak.toFixed(3) + ' against ' + run.peak.toFixed(2) + ')');
  ok(capsHold(soft.times).gap >= 4, 'Reduce flashing: the 4-second cap still holds');
  flBox().checked = false; flBox().onchange();
  ok(G.weatherFlashScale === 1 && LS.get('sundown.wxflash') === '0', 'unchecking it brings full flashes back (saved)');
}

// =====================================================================================================================
// 4. the badge on the minimap
// =====================================================================================================================
me.map = 'minneapolis'; me.wx = ['snow', 0.7, 780]; frames(E, 1);
{
  const b = w.document.getElementById('wxbadge');
  ok(b && b.closest('#mini .mm-wrap') && b.tagName === 'BUTTON' && b.tabIndex === 0 && !b.disabled, 'the badge is a real button on the minimap rim (keyboard focusable)');
  const al = b.getAttribute('aria-label') || '';
  ok(/^Snow in Minneapolis, winter\. /.test(al) && /may change in about 1[23] minutes/.test(al) && /Click for the calendar/.test(al), 'its aria-label reads the whole tooltip: "' + al + '"');
  ok(/❄/.test(b.textContent), 'it shows the snow icon');
  // focus from the keyboard shows the tooltip beside it; blur hides it
  const tip = w.document.getElementById('tip');
  b.focus(); ok(w.document.activeElement === b && tip.style.display === 'block' && /Snow in Minneapolis/.test(tip.innerHTML), 'keyboard focus shows the tooltip');
  b.blur(); ok(tip.style.display === 'none', 'and blur hides it');
  // Enter on the focused badge opens the calendar and the game's own Enter (chat) does not see it
  U.toggle('calendar', false); let leaked = 0; const spy = (e) => { if (e.key === 'Enter' || e.key === ' ') leaked++; }; w.addEventListener('keydown', spy);
  b.focus(); b.dispatchEvent(new w.KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  ok(U.isOpen('calendar') && leaked === 0, 'Enter on the focused badge opens the calendar, and the key does not reach the game');
  U.toggle('calendar', false); b.dispatchEvent(new w.KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
  ok(U.isOpen('calendar') && leaked === 0, 'Space does the same (no jump)');
  w.removeEventListener('keydown', spy); U.toggle('calendar', false);
  // a mouse click opens it and lets go of the focus (so Space later jumps instead of pressing the badge)
  b.dispatchEvent(new w.MouseEvent('mousedown', { bubbles: true })); b.focus(); b.dispatchEvent(new w.MouseEvent('click', { bubbles: true, detail: 1 }));
  ok(U.isOpen('calendar') && w.document.activeElement !== b, 'a mouse click opens the calendar and does not keep the focus');
  U.toggle('calendar', false);
  // no overlap with the rim's other buttons: centres from the stylesheet, every pair at least a button apart
  const cs = (el) => { const s = w.getComputedStyle(el); return [parseFloat(el.style.left || s.left), parseFloat(el.style.top || s.top)]; };
  const btns = [...w.document.querySelectorAll('#mini .mm-btn')];
  const bc = cs(b); let near = Infinity, who = '';
  for (const o of btns) { if (o === b) continue; const c = cs(o); const d = Math.hypot(c[0] - bc[0], c[1] - bc[1]); if (d < near) { near = d; who = o.className; } }
  ok(btns.length >= 6 && near >= 28, 'the badge keeps clear of the minimap\'s ' + (btns.length - 1) + ' other buttons (nearest ' + who.replace('mm-btn ', '') + ' at ' + near.toFixed(0) + ' px; a button is 24 px)');
  // the rim: centre of the map at (108, 108) with radius 88, frame out to 108
  const rr = Math.hypot(bc[0] - 108, bc[1] - 108);
  ok(rr > 86 && rr < 106, 'it sits on the rim, not over the map (' + rr.toFixed(0) + ' px from the centre)');
  // UI scale: the minimap scales as a whole (zoom), so the badge keeps its place among the buttons; its glyph stays readable
  const fs0 = parseFloat(b.style.fontSize || w.getComputedStyle(b).fontSize);
  for (const sc of [0.8, 1.4]) U.setUiScale(sc);
  const zoomed = /#hud>\*[^{]*\{zoom:var\(--ui/.test(fs.readFileSync(base + '/style.css', 'utf8')) && w.document.getElementById('mini').parentElement.id === 'hud';
  ok(zoomed && fs0 * 0.8 >= 11 && fs0 * 1.4 <= 22, 'at Interface size 80-140% the badge scales with the minimap (glyph ' + (fs0 * 0.8).toFixed(1) + '-' + (fs0 * 1.4).toFixed(1) + ' px, inside its ' + (24 * 0.8).toFixed(0) + '-' + (24 * 1.4).toFixed(0) + ' px button)');
  U.setUiScale(1);
  // survives a minimap rebuild
  w.MINIMAP.build(); frames(E, 0.6);
  const b2 = w.document.getElementById('wxbadge');
  ok(b2 && b2 !== b && b2.closest('#mini .mm-wrap') && /❄/.test(b2.textContent) && /Snow in Minneapolis/.test(b2.getAttribute('aria-label')), 'after the minimap is rebuilt the badge comes back, icon and label and all');
  ok(w.document.querySelectorAll('#wxbadge').length === 1, 'and only once');
  // a clear night shows the moon
  me.map = 'zone'; me.wx = ['clear', 0, 600]; G.night = 0.9; frames(E, 0.6);
  ok(/☾/.test(w.document.getElementById('wxbadge').textContent), 'a clear night shows the moon');
  G.night = 0;
}

// =====================================================================================================================
// 5. the calendar season line: dates from the core
// =====================================================================================================================
{
  const box = w.document.createElement('div');
  const line = (ms) => { D.CAL_NOW = ms; U.calSeasonLine({ body: box }); const p = box.querySelector('.calseason'); return p ? p.textContent : ''; };
  const at = (y, m, d, h) => Date.UTC(y, m - 1, d, h == null ? 19 : h);   // 19:00 UTC is noon in Phoenix
  const cases = [
    [at(2026, 12, 26), /^Winter until March 19, 2027\./, 'Dec 26 2026 (winter runs into next year)'],
    [at(2026, 12, 21), /^Winter until March 19, 2027\./, 'Dec 21 2026 (first day of winter)'],
    [at(2026, 12, 20), /^Autumn until December 20\./, 'Dec 20 2026 (last day of autumn)'],
    [at(2026, 12, 21, 6), /^Autumn until December 20\./, '06:00 UTC Dec 21 is still Dec 20 in Phoenix'],
    [at(2027, 1, 5), /^Winter until March 19\./, 'Jan 5 2027 (same year as its end)'],
    [at(2027, 3, 19), /^Winter until March 19\./, 'Mar 19 2027 (last day of winter)'],
    [at(2027, 3, 20), /^Spring until June 20\./, 'Mar 20 2027'],
    [at(2027, 6, 21), /^Summer until September 21\./, 'Jun 21 2027'],
    [at(2027, 9, 22), /^Autumn until December 20\./, 'Sep 22 2027'],
    [at(2028, 2, 29), /^Winter until March 19\./, 'Feb 29 2028 (a leap day)'],
  ];
  for (const [ms, re, what] of cases) { const t = line(ms); ok(re.test(t), 'calendar: ' + what + ': "' + t.slice(0, 60) + '"'); }
  const src = fs.readFileSync(base + '/js/seasons-ui.js', 'utf8');
  ok(!/June 20'|September 21'|December 20'|March 19'/.test(src), 'no hardcoded season dates left in js/seasons-ui.js');
  D.CAL_NOW = at(2026, 12, 26);
  // the real calendar window
  me.map = 'minneapolis'; me.wx = ['snow', 0.7, 780]; frames(E, 0.6);
  U.toggle('calendar', true);
  const cw = [...w.document.querySelectorAll('.win')].find(x => x.classList.contains('calwin'));
  const cl = cw && cw.querySelector('.calseason');
  ok(cl && /^Winter until March 19, 2027\. Today in Minneapolis: .*Snow/.test(cl.textContent), 'the calendar window shows it: "' + (cl ? cl.textContent : '') + '"');
  U.toggle('calendar', false);
}

// =====================================================================================================================
// 6. outdoor instances (the Bullring) and 7. indoor/outdoor changes
// =====================================================================================================================
{
  me.map = 'zone'; me.inst = 0; me.wx = ['dust', 0.9, 900]; frames(E, 3);
  ok(G.weatherState.k === 'dust' && G.weatherVfxStats().count > 0, 'a dust storm on the Reach: dust blows');
  const scat = []; const realScat = G.scatterUpdate; G.scatterUpdate = function (m) { scat.push(m); return realScat && realScat.apply(this, arguments); };
  // into the Bullring: same map, an instance; the server sends clear there
  me.inst = 7; me.wx = ['clear', 0, 0]; frames(E, 1 / 30);
  const s1 = G.weatherSky.state();
  ok(G.weatherState.k === 'clear' && s1.k === 'clear', 'the Bullring (an instance on the Reach): the sky is told clear at once');
  ok(s1.prog < 0.1, 'and it eases there from the dust (no jump in front of the rider; ' + (s1.prog * 20).toFixed(1) + ' s into a 20 s ease)');
  frames(E, 2);
  ok(G.weatherVfxStats().count === 0 && G.weatherStrikeStats().drawCalls === 0 && scat[scat.length - 1] === null, 'no particles, no strikes and no ground scatter in the Bullring');
  frames(E, 25);
  ok(G.weatherSky.state().prog === 1 && G.cloudState().kind === 'clear', 'after the ease the Bullring sky and clouds are clear, like the core says');
  const b = w.document.getElementById('wxbadge');
  ok(b && !/⌂/.test(b.textContent) && /^Clear in The Reach/.test(b.getAttribute('aria-label')), 'the badge says "Clear in The Reach", not "indoors": ' + b.getAttribute('aria-label'));
  ok(SFX.weatherState().out < 1e-3 || Object.values(SFX.weatherState().layers).every(v => v === 0), 'no weather sound in the Bullring');
  // and out again: the dust eases back in
  me.inst = 0; me.wx = ['dust', 0.9, 900]; frames(E, 1 / 30);
  const s2 = G.weatherSky.state();
  ok(s2.k === 'dust' && s2.prog < 0.1, 'leaving the Bullring: the dust eases back in');
  // a dungeon (a new map behind a loading screen) snaps; and back out snaps to the weather outside
  frames(E, 3); const wd = D.DUNGEONS && Object.values(D.DUNGEONS).find(d => d.map); me.map = wd ? wd.map : 'deep'; me.wx = ['clear', 0, 0]; frames(E, 1 / 30);
  ok(G.weatherState.indoor && G.weatherSky.state().prog === 1 && G.weatherState.wet === 0, 'into a dungeon (a new map): indoors at once, dry, no weather');
  ok(/⌂/.test(w.document.getElementById('wxbadge').textContent) && /^Indoors in /.test(w.document.getElementById('wxbadge').getAttribute('aria-label')), 'the badge shows the roof there');
  me.map = 'nola'; me.wx = ['rain', 0.8, 900]; frames(E, 1 / 30);
  ok(G.weatherSky.state().k === 'rain' && G.weatherSky.state().prog === 1, 'out of the dungeon to New Orleans: the rain is there at once (the loading screen hides the change)');
  // the sound crosses over gently (time constants, never an instant cut)
  const wsA = SFX.weatherState();
  ok(wsA && !wsA.indoor && wsA.out === 1, 'weather sound outdoors at full');
  const taus = []; for (const n of E.audio.all) for (const k of ['gain']) if (n[k] && n[k].calls) for (const c of n[k].calls) if (c[0] === 'target') taus.push(c[2]);
  ok(taus.length && taus.every(t => t >= 0.24), 'every weather sound change eases (shortest time constant ' + Math.min(...taus).toFixed(2) + ' s)');
  G.scatterUpdate = realScat;
}

// =====================================================================================================================
// 8. weather sound under the volume sliders
// =====================================================================================================================
{
  const A = E.audio;
  me.map = 'nola'; me.wx = ['storm', 1, 900]; frames(E, 1);
  SFX.weather('storm', 1, false);
  const bus = SFX.ctxAndBus().bus;
  const reaches = (n, t, seen = new Set()) => { if (n === t) return true; if (!n || !n.outs || seen.has(n)) return false; seen.add(n); return n.outs.some(o => reaches(o, t, seen)); };
  const live = (n) => (n.kind === 'source' || n.kind === 'osc') && n.started && !n.stopped;
  const wxSrcs = () => A.all.filter(n => live(n) && reaches(n, bus));
  const loud = () => Math.max(0, ...wxSrcs().map(n => A.gainTo(n)));
  SFX.setVol(1); SFX.setAmb(1); const g11 = loud();
  ok(wxSrcs().length > 0 && g11 > 0, 'storm sound reaches the speakers (loudest path gain ' + g11.toFixed(3) + ')');
  SFX.setAmb(0.5); const gA = loud();
  ok(Math.abs(gA - g11 * 0.5) < 1e-6, 'the Wind and ambience slider at 50% halves it');
  SFX.setAmb(0); ok(loud() === 0, 'the ambience slider at 0 silences it');
  SFX.setAmb(1); SFX.setVol(0.4); ok(Math.abs(loud() - g11 * 0.4) < 1e-6, 'Master volume at 40% scales it to 40%');
  SFX.setVol(0); ok(loud() === 0, 'Master volume at 0 silences it');
  SFX.setVol(1);
  const m2 = A.all.length; const played = SFX.thunder(0.5, 1);
  const th = A.all.slice(m2).filter(n => n.kind === 'source' || n.kind === 'osc');
  ok(played && th.length && th.every(n => reaches(n, bus)), 'thunder plays into the ambience bus (' + th.length + ' sources)');
  const gt = Math.max(...th.map(n => A.gainTo(n)));
  SFX.setAmb(0); const gt0 = Math.max(...th.map(n => A.gainTo(n))); SFX.setAmb(1);
  SFX.setVol(0); const gt1 = Math.max(...th.map(n => A.gainTo(n))); SFX.setVol(1);
  ok(th.length && gt > 0 && gt0 === 0 && gt1 === 0, 'thunder goes through the same sliders (silent with ambience or master at 0)');
}

ok(!E.errors.length, 'no page errors' + (E.errors.length ? ': ' + E.errors.join(' | ') : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
