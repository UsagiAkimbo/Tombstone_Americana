// 0.72 (role 26): a REAL shader compile check. The real page (index.html, the real js/gfx.js and every 0.72 module) is
// loaded in jsdom; the canvas hands three.js a recording WebGL2 context, so three's own WebGLProgram assembles every
// shader exactly as it would in a browser (prefix, defines, chunks, onBeforeCompile season patches). The game is then
// driven through maps, seasons, weather kinds and the High/Low presets and Weather settings, renderer.compile() runs on
// everything in the scene (hidden objects too), and every captured vertex/fragment pair is compiled and linked with
// glslangValidator as GLSL ES 3.00 (Khronos' reference front end).
//
// Run:  node tools/shadercheck.js <project folder>            (from a folder whose node_modules has jsdom and
//       @napi-rs/canvas, e.g. /home/user/tools; glslangValidator is looked for in GLSLANG, PATH and
//       ./glsl/node_modules/glslang-validator-prebuilt-predownloaded/bin; see the note at the bottom)
//       SHADER_DUMP=<dir> also writes every captured shader there.
// The page loader (loadPage) and the fake context are exported for tools/seasonsui.js.
'use strict';
const fs = require('fs');
const path = require('path');

// ---------------------------------------------------------------- the recording WebGL2 context
function makeFakeGL(win, canvas, rec) {
  const names = {}; let nextId = 0x8000;
  const consts = new Map();
  const P = {
    VERSION: 'WebGL 2.0 (fake, recording)', SHADING_LANGUAGE_VERSION: 'WebGL GLSL ES 3.00', VENDOR: 'fake', RENDERER: 'fake',
    MAX_TEXTURE_IMAGE_UNITS: 16, MAX_VERTEX_TEXTURE_IMAGE_UNITS: 16, MAX_COMBINED_TEXTURE_IMAGE_UNITS: 32, MAX_TEXTURE_SIZE: 8192,
    MAX_CUBE_MAP_TEXTURE_SIZE: 8192, MAX_VERTEX_ATTRIBS: 16, MAX_VERTEX_UNIFORM_VECTORS: 1024, MAX_VARYING_VECTORS: 30,
    MAX_FRAGMENT_UNIFORM_VECTORS: 1024, MAX_SAMPLES: 4, MAX_DRAW_BUFFERS: 8, MAX_COLOR_ATTACHMENTS: 8, MAX_3D_TEXTURE_SIZE: 2048,
    MAX_ARRAY_TEXTURE_LAYERS: 2048, MAX_RENDERBUFFER_SIZE: 8192, MAX_UNIFORM_BUFFER_BINDINGS: 24, MAX_UNIFORM_BLOCK_SIZE: 65536,
    UNIFORM_BUFFER_OFFSET_ALIGNMENT: 256,
  };
  class WebGL2RenderingContext {}
  const target = new WebGL2RenderingContext();
  let obj = 1;
  const mk = (kind, extra) => Object.assign({ _fake: kind, _id: obj++ }, extra || {});
  const shaders = rec.shaders;
  const impl = {
    canvas, drawingBufferWidth: 1280, drawingBufferHeight: 720, drawingBufferColorSpace: 'srgb',
    getContextAttributes: () => ({ alpha: true, antialias: true, depth: true, stencil: false, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false }),
    isContextLost: () => false,
    getSupportedExtensions: () => ['EXT_color_buffer_float', 'OES_texture_float_linear', 'EXT_texture_filter_anisotropic'],
    getExtension: (n) => {
      if (n === 'EXT_texture_filter_anisotropic') return { MAX_TEXTURE_MAX_ANISOTROPY_EXT: 0x84FF, TEXTURE_MAX_ANISOTROPY_EXT: 0x84FE };
      if (n === 'EXT_color_buffer_float' || n === 'OES_texture_float_linear' || n === 'EXT_color_buffer_half_float') return {};
      return null;
    },
    getParameter: (p) => {
      const n = names[p];
      if (n === 'MAX_TEXTURE_MAX_ANISOTROPY_EXT' || p === 0x84FF) return 16;
      if (n === 'VIEWPORT' || n === 'SCISSOR_BOX') return new Int32Array([0, 0, 1280, 720]);
      if (n === 'COLOR_CLEAR_VALUE') return new Float32Array([0, 0, 0, 0]);
      if (n in P) return P[n];
      return 0;
    },
    getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }),
    createShader: (type) => mk('shader', { type: names[type] }),
    shaderSource: (s, src) => { s.src = src; },
    compileShader: (s) => { shaders.push(s); },
    getShaderParameter: () => true,
    getShaderInfoLog: () => '',
    getShaderSource: (s) => s.src,
    createProgram: () => mk('program', { sh: [] }),
    attachShader: (p, s) => { p.sh.push(s); },
    linkProgram: (p) => { rec.programs.push(p); },
    getProgramParameter: (p, q) => { const n = names[q]; if (n === 'ACTIVE_UNIFORMS' || n === 'ACTIVE_ATTRIBUTES' || n === 'ACTIVE_UNIFORM_BLOCKS') return 0; return true; },
    getProgramInfoLog: () => '',
    getActiveUniform: () => null, getActiveAttrib: () => null, getAttribLocation: () => -1, getUniformLocation: () => null,
    createBuffer: () => mk('buffer'), createTexture: () => mk('texture'), createFramebuffer: () => mk('fb'), createRenderbuffer: () => mk('rb'),
    createVertexArray: () => mk('vao'), createQuery: () => mk('query'), createSampler: () => mk('sampler'), createTransformFeedback: () => mk('tf'),
    checkFramebufferStatus: () => target.FRAMEBUFFER_COMPLETE,
    getError: () => 0,
    getUniformBlockIndex: () => 0,
    getBufferSubData: () => {}, readPixels: () => {},
    isBuffer: () => true, isTexture: () => true, isProgram: () => true, isShader: () => true,
    drawArrays: () => { rec.draws++; }, drawElements: () => { rec.draws++; }, drawArraysInstanced: () => { rec.draws++; }, drawElementsInstanced: () => { rec.draws++; },
  };
  const gl = new Proxy(target, {
    get(t, k) {
      if (Object.prototype.hasOwnProperty.call(impl, k)) return impl[k];
      if (k === 'constructor') return WebGL2RenderingContext;
      if (typeof k === 'string' && /^[A-Z][A-Z0-9_]*$/.test(k)) {
        if (!consts.has(k)) { const id = k === 'FRAMEBUFFER_COMPLETE' ? 0x8CD5 : nextId++; consts.set(k, id); names[id] = k; }
        return consts.get(k);
      }
      if (typeof k === 'symbol') return t[k];
      return () => null;   // every other call (bind*, uniform*, tex*, viewport ...) records nothing
    },
  });
  win.WebGL2RenderingContext = WebGL2RenderingContext;
  return gl;
}

// ---------------------------------------------------------------- the real page in jsdom, with the real gfx.js
// opts: { fakeGL: true }   returns { w, errors, rec, G, U, D, T, W, SFX, LS, init(preset), frame(dt), shot() }
function loadPage(base, opts) {
  opts = opts || {};
  const { JSDOM } = require('jsdom');
  const { createCanvas } = require('@napi-rs/canvas');
  const html = fs.readFileSync(base + '/index.html', 'utf8');
  const dom = new JSDOM(html.replace(/<script[^>]*><\/script>/g, ''), { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.test/' });
  const w = dom.window;
  const rec = { shaders: [], programs: [], draws: 0, gl: null };
  w.HTMLCanvasElement.prototype.getContext = function (t) {
    if (t === 'webgl2') { if (!this._gl) { this._gl = makeFakeGL(w, this, rec); rec.gl = this._gl; } return this._gl; }
    if (t !== '2d') return null;
    if (!this._c) this._c = createCanvas(this.width || 300, this.height || 150);
    if (this._c.width !== this.width || this._c.height !== this.height) { this._c.width = this.width; this._c.height = this.height; }
    const cx = this._c.getContext('2d');
    if (!cx._wrapped) { const di = cx.drawImage.bind(cx); cx.drawImage = (im, ...a) => { try { di(im && im._c ? im._c : im, ...a); } catch (e) { } }; cx._wrapped = 1; }
    return cx;
  };
  w.HTMLCanvasElement.prototype.toDataURL = function () { return this._c ? this._c.toDataURL() : 'data:,'; };
  // the fake context must exist before three looks for WebGL2RenderingContext
  makeFakeGL(w, null, { shaders: [], programs: [] });
  const errors = [];
  w.addEventListener('error', (e) => errors.push((e.filename || '') + ': ' + e.message + (e.error && e.error.stack ? ' @ ' + String(e.error.stack).split('\n').slice(1, 3).join(' ') : '')));
  const runSrc = (src, name) => { const sc = w.document.createElement('script'); sc.textContent = src + '\n//# sourceURL=' + name; w.document.body.appendChild(sc); };
  const run = (f) => runSrc(fs.readFileSync(base + '/' + f, 'utf8'), f);
  const order = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
  for (const f of order) {
    if (/main\.js$/.test(f)) continue;
    if (opts.before && opts.before[f]) opts.before[f](w, runSrc);
    run(f);
    if (opts.after && opts.after[f]) opts.after[f](w, runSrc);
  }
  const stEl = w.document.createElement('style'); stEl.textContent = fs.readFileSync(base + '/style.css', 'utf8'); w.document.head.appendChild(stEl);
  const P = { w, errors, rec, order, runSrc, run };
  P.G = w.eval('GFX'); P.U = w.eval('UI'); P.D = w.eval('WWD'); P.T = w.eval('THREE'); P.W = w.WWW; P.SFX = w.eval('SFX'); P.LS = w.eval('LS');
  P.init = (preset) => { const cv = w.document.getElementById('game') || w.document.createElement('canvas'); try { P.G.init(cv, preset || 'high'); } catch (e) { errors.push('GFX.init: ' + e.message + ' ' + String(e.stack).split('\n').slice(1, 4).join(' ')); } };
  // one frame the way main.js runs it (the parts that matter for drawing)
  P.frame = (dt, opt) => {
    const G = P.G, C = w.C; const map = C.me.map; const s = C.self || { x: 0, y: 0, z: 0 };
    G.updateSky(dt, s, map, 0); if (G.townFrame) G.townFrame(dt, s, map);
    G.updateFx(dt);
    if (!opt || !opt.noRender) G.r.render(G.scene, G.cam);
    P.U.frame(dt);
    if (G.updateTrees) G.updateTrees();
  };
  return P;
}

// ---------------------------------------------------------------- glslangValidator
function findGlslang() {
  const cands = [process.env.GLSLANG, path.join(process.cwd(), 'glsl/node_modules/glslang-validator-prebuilt-predownloaded/bin/glslangValidator.linux'),
    path.join(__dirname, 'glsl/node_modules/glslang-validator-prebuilt-predownloaded/bin/glslangValidator.linux'), '/home/user/tools/glsl/node_modules/glslang-validator-prebuilt-predownloaded/bin/glslangValidator.linux'];
  for (const c of cands) if (c && fs.existsSync(c)) return c;
  try { const p = require('child_process').execSync('command -v glslangValidator', { encoding: 'utf8' }).trim(); if (p) return p; } catch (e) { }
  return null;
}
function compilePair(bin, dir, tag, vs, fs_) {
  const cp = require('child_process');
  const vf = path.join(dir, tag + '.vert'), ff = path.join(dir, tag + '.frag');
  // glslang 11.7 knows a built-in average() (an AMD extension) that three's common chunk also defines; a GLSL ES
  // browser compiler has no such built-in, so the copy given to the validator renames three's (same length lines)
  const fix = (s) => s.replace(/\baverage\(/g, 'avg_t3_(');
  fs.writeFileSync(vf, fix(vs)); fs.writeFileSync(ff, fix(fs_));
  const r = cp.spawnSync(bin, ['-l', vf, ff], { encoding: 'utf8' });
  const out = (r.stdout || '') + (r.stderr || '');
  return { ok: r.status === 0, out, vf, ff };
}
// errors with a few lines of the shader around each
function withContext(out, vs, fs_, vf, ff) {
  const lines = []; let cur = null;
  for (const l of out.split('\n')) {
    if (l.trim() === vf) { cur = vs; continue; } if (l.trim() === ff) { cur = fs_; continue; }
    if (/^(ERROR|WARNING)/.test(l)) {
      if (l.includes(vf)) cur = vs; else if (l.includes(ff)) cur = fs_; else if (/Linking/.test(l)) cur = null;
      if (/^WARNING/.test(l) && !/ERROR/.test(out)) continue;
      lines.push((cur === vs ? '[vertex] ' : cur === fs_ ? '[fragment] ' : '[link] ') + l.trim());
      const m = /:(\d+): /.exec(l);
      if (m && cur) { const n = +m[1], src = cur.split('\n'); for (let i = Math.max(1, n - 3); i <= Math.min(src.length, n + 2); i++) lines.push((i === n ? '  >> ' : '     ') + String(i).padStart(5) + '  ' + src[i - 1]); }
    }
  }
  return lines.join('\n');
}

// ---------------------------------------------------------------- the run
function main() {
  const base = process.argv[2];
  if (!base) { console.log('usage: node shadercheck.js <project folder>'); process.exit(2); }
  const bin = findGlslang();
  const t0 = Date.now();
  const P = loadPage(base);
  const { w, errors, rec, D, T } = P;
  let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
  ok(!errors.length, 'the page loads with every 0.72 module' + (errors.length ? ': ' + errors.join(' | ') : ''));
  P.init('high');
  const G = P.G, U = P.U;
  ok(G.r && rec.gl, 'GFX.init made a real WebGLRenderer on the recording WebGL2 context');
  w.eval('var C = window.C');
  w.C = { ents: new Map(), you: 1, send: () => {}, time: 0, cam: { dist: 8, want: 8, pitch: 0.3, yaw: 0, cur: 8 },
    me: { id: 1, cls: 'gunslinger', race: 'settler', n: 'Tester', l: 30, xp: 0, xn: 100, $: 5000, bags: [], eq: {}, tal: [], st: { hp: 300, armor: 200, grit: 20, might: 60, spirit: 0, crit: 7, haste: 2, wmin: 20, wmax: 30, spd: 1.8 }, q: {}, qd: {}, map: 'zone', party: null, kn: [], fix: 1, fixCost: 0, ilvl: 11 },
    self: { x: 0, y: 0, z: 96, ry: 0 } };
  try { U.start(); } catch (e) { errors.push('U.start: ' + e.message); }
  // label every program by what drew it: compile() runs per object, so wrap onBeforeCompile-free: track via material
  const label = new Map();   // gl program -> label
  const T3 = T; const r = G.r;
  const compileAll = (why) => {
    const n0 = rec.programs.length;
    const hidden = []; G.scene.traverse(o => { if (!o.visible) { hidden.push(o); o.visible = true; } });
    try { r.compile(G.scene, G.cam); } catch (e) { errors.push('compile ' + why + ': ' + e.message + ' ' + String(e.stack).split('\n').slice(1, 3).join(' ')); }
    for (const o of hidden) o.visible = false;
    try { r.render(G.scene, G.cam); } catch (e) { errors.push('render ' + why + ': ' + e.message); }
    for (let i = n0; i < rec.programs.length; i++) label.set(rec.programs[i], why);
  };
  const frames = (n, dt) => { for (let i = 0; i < n; i++) { try { P.frame(dt || 0.05); } catch (e) { errors.push('frame: ' + e.message + ' ' + String(e.stack).split('\n').slice(1, 3).join(' ')); break; } } };
  const me = w.C.me;
  const wxSet = (k, i) => { const map = me.map; D.weatherNow = (m) => ({ k, i, left: 600 }); me.wx = [k, i, 600]; };
  const DATES = { spring: Date.UTC(2026, 3, 20, 19), summer: Date.UTC(2026, 6, 20, 19), autumn: Date.UTC(2026, 9, 25, 19), winter: Date.UTC(2027, 0, 20, 19) };
  const realNow = D.weatherNow;
  const maps = ['zone', 'basin'].concat(Object.keys(G.TEXSETS || {}).filter(m => m !== 'zone' && m !== 'basin'));
  const regionMaps = Object.keys(D.REGIONS || {});
  // one map per texture set is enough for the ground; plus a dungeon/room for indoors
  const bySet = new Map(); for (const m of regionMaps) { const reg = D.REGIONS[m]; const k = (reg && (reg.tex || reg.ground || reg.set)) || m; if (!bySet.has(k)) bySet.set(k, m); }
  const visit = ['zone', 'basin', 'minneapolis', 'minnesota', 'nola', 'hudson', 'comstock', 'deathvalley', 'savannah', 'tombstone'].filter(m => m === 'zone' || m === 'basin' || D.REGIONS[m]);
  if (!process.env.SHADER_QUICK) for (const m of bySet.values()) if (!visit.includes(m)) visit.push(m);   // SHADER_QUICK=1: the ten main maps only
  const room = Object.keys(P.W.ROOMS || {})[0];
  console.log('maps visited: ' + visit.length + ' (' + visit.join(',') + ')' + (room ? ' + room ' + room : ''));
  const kinds = ['clear', 'rain', 'storm', 'snow', 'fog', 'dust', 'cloudy'];
  for (const preset of ['high', 'low']) {
    G.setPreset(preset);
    for (const m of visit) {
      me.map = m; me.inst = 0; try { G.setMap(m); } catch (e) { errors.push('setMap ' + m + ': ' + e.message); }
      w.C.self = { x: 0, y: P.W.heightAt ? P.W.heightAt(m, 0, 96) : 0, z: 96, ry: 0 };
      G.cam.position.set(0, w.C.self.y + 6, 106); G.cam.lookAt(0, w.C.self.y + 1, 90);
      for (const s of ['winter', 'autumn', 'spring', 'summer']) {
        D.CAL_NOW = DATES[s];
        for (const k of (m === visit[0] || m === 'minneapolis' ? kinds : ['clear', s === 'winter' ? 'snow' : 'storm'])) {
          wxSet(k, 1); for (const q of (k === 'storm' && m === visit[0] ? ['high', 'low'] : [G.weatherQ === 'off' ? 'high' : G.weatherQ])) { if (G.setWeatherQ) G.setWeatherQ(q); frames(25, 0.05); if (k === 'storm' && G.weatherFlash) G.weatherFlash(1); frames(3, 0.05); compileAll(preset + '/' + m + '/' + s + '/' + k + '/' + q); }
        }
      }
    }
    if (room) { me.map = room; G.setMap(room); frames(10); compileAll(preset + '/' + room); }
  }
  // the lazily made 0.72 meshes: a lightning bolt and rain rings need a storm over water for a while, dust gusts a
  // dust storm, season plant nodes a node in sight; make each happen, then compile again
  G.setPreset('high'); if (G.setWeatherQ) G.setWeatherQ('high');
  const findWater = (m) => { const lv = []; const add = (v) => { if (typeof v === 'number') lv.push(v); else if (v && typeof v === 'object') { if ('y' in v) lv.push(v.y); else for (const k in v) add(v[k]); } };
    const WL = { nola: 'NOLA_WATER', minneapolis: 'MP_WATER', hudson: 'HUD_WATER', bayou: 'BAY_WATER' }; add(P.W[WL[m]]); if (D.WATER_Y && D.WATER_Y[m] != null) add(D.WATER_Y[m]);
    if (!lv.length) return null; const y = Math.min(...lv);
    for (let r0 = 0; r0 < 330; r0 += 6) for (let a = 0; a < 24; a++) { const x = Math.cos(a / 24 * 6.283) * r0, z = Math.sin(a / 24 * 6.283) * r0; if (P.W.heightAt(m, x, z) < y - 0.6) return { x, z, y: P.W.heightAt(m, x + 8, z) }; }
    return null; };
  let stormMap = null;
  for (const m of ['nola', 'bayou', 'minneapolis', 'hudson']) { if (!D.REGIONS[m]) continue; const wpt = findWater(m); if (!wpt) continue; stormMap = m;
    me.map = m; me.inst = 0; G.setMap(m); w.C.self = { x: wpt.x, y: P.W.heightAt(m, wpt.x, wpt.z), z: wpt.z, ry: 0 }; G.cam.position.set(wpt.x, w.C.self.y + 6, wpt.z + 10); G.cam.lookAt(wpt.x, w.C.self.y, wpt.z);
    D.CAL_NOW = DATES.summer; wxSet('storm', 1); frames(2, 0.05); for (let n = 0; n < 900; n++) { try { P.frame(0.05, { noRender: n % 30 !== 0 }); } catch (e) { errors.push('storm frame: ' + e.message); break; } } compileAll('high/' + m + '/summer/storm over water'); break; }
  const sst = G.weatherStrikeStats ? G.weatherStrikeStats() : {};
  ok(sst.bolts > 0 && sst.rings > 0, '45 s of storm over water at ' + stormMap + ' made lightning bolts (' + sst.bolts + ') and rain rings (' + sst.rings + ' live)');
  me.map = 'zone'; G.setMap('zone'); w.C.self = { x: 0, y: P.W.heightAt('zone', 0, 96), z: 96, ry: 0 }; G.cam.position.set(0, w.C.self.y + 6, 106); G.cam.lookAt(0, w.C.self.y, 90);
  D.CAL_NOW = DATES.spring; wxSet('dust', 1); let puffs = 0; for (let n = 0; n < 300 && !puffs; n++) { P.frame(0.05, { noRender: true }); puffs = (G.weatherStrikeStats ? G.weatherStrikeStats().puffs : 0); } frames(3); compileAll('high/zone/spring/dust gusts');
  ok(puffs > 0, 'a dust storm in the Reach blew dust gusts (' + puffs + ' puffs)');
  // every season plant mesh, as the page draws a node of it
  const extras = new T.Group(); extras.name = 'shadercheck-extras'; let nNodes = 0;
  if (G.seasonNodeGeo && G.seasonNodeMat && w.SEASON_MODELS) for (const name of Object.keys(w.SEASON_MODELS)) { const g = G.seasonNodeGeo(name); if (!g) continue; const mm = new T.Mesh(g, G.seasonNodeMat(name)); mm.position.set(0, w.C.self.y, 92); extras.add(mm); nNodes++; }
  G.scene.add(extras); frames(2); compileAll('high/zone/season plant nodes'); G.setPreset('low'); compileAll('low/zone/season plant nodes'); G.setPreset('high'); G.scene.remove(extras);
  ok(nNodes > 0, 'season node meshes added for compiling: ' + nNodes);
  D.weatherNow = realNow;
  // each 0.72 material: did three build a program for it?
  const mats72 = new Map();
  const addM = (what, m) => { if (!m) return; for (const x of (Array.isArray(m) ? m : [m])) if (!mats72.has(x)) mats72.set(x, what); };
  for (const gm of G.groundMats || []) addM('ground (' + (gm.customProgramCacheKey ? gm.customProgramCacheKey() : '?') + ')', gm);
  const walk = (o) => { if (!o.material) return; const n = o.name || '';
    if (/^weather|^scatter:|^season/.test(n)) addM(n.replace(/:.*/, ':') + (n.includes(':') ? n.split(':')[1] : ''), o.material);
    const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) { const k = m.customProgramCacheKey && m.customProgramCacheKey(); if (k && /s072|[edg]072|seasonNode/.test(k)) addM(k.replace(/\|det060.*/, '') + (o.userData && o.userData.tree ? ' (' + o.userData.tree + ')' : ''), m); } };
  G.scene.traverse(walk); extras.traverse(walk);
  const props = r.properties; const progOf = new Map(); let unbuilt = [];
  for (const [m, what] of mats72) { const pr = props.get(m); const cp = pr && (pr.currentProgram || (pr.programs && [...pr.programs.values()][0])); if (!cp) unbuilt.push(what); else progOf.set(m, cp); }
  const kindsSeen = [...new Set([...mats72.values()].map(x => x.replace(/\s*\(.*$/, '').replace(/:.*/, ':*')))];
  ok(!unbuilt.length, 'three built a program for every 0.72 material in the scene (' + mats72.size + ' materials: ' + kindsSeen.join(', ') + ')' + (unbuilt.length ? '; never built: ' + [...new Set(unbuilt)].join(', ') : ''));
  const need = ['ground', 'wind-s072', 'tree051-d072', 'tree051-e072', 'tree051-g072', 'weatherClouds', 'weatherVfx', 'weatherBolt', 'weatherRainRings', 'weatherDustGusts', 'scatter:*', 'seasonNode072'];
  const missK = need.filter(n => !kindsSeen.includes(n)); ok(!missK.length, 'ground, vegetation, all three tree materials (broadleaf, evergreen, gold-leaf birch and tamarack), clouds, particles, bolt, rain rings, dust gusts, scatter and season nodes are all among them' + (missK.length ? ' (missing: ' + missK.join(', ') + ')' : ''));
  const glOf72 = new Map(), glUni = new Map(); for (const [m, cp] of progOf) { const pr = props.get(m), pu = Object.keys(pr.uniforms || m.uniforms || {}); for (const wp of (pr.programs ? [...pr.programs.values()] : [cp])) { glOf72.set(wp.program, mats72.get(m)); glUni.set(wp.program, pu); } }
  ok(!errors.length, 'driving the page through ' + visit.length + ' maps, 4 seasons, 7 weather kinds and both presets threw nothing' + (errors.length ? ': ' + errors.slice(0, 6).join(' | ') : ''));
  // group the shaders into programs and dedupe
  const progs = new Map();
  for (const p of rec.programs) {
    const vs = p.sh.find(s => s.type === 'VERTEX_SHADER'), fsh = p.sh.find(s => s.type === 'FRAGMENT_SHADER');
    if (!vs || !fsh) continue;
    const key = vs.src.length + ':' + fsh.src.length + ':' + require('crypto').createHash('sha1').update(vs.src + '\u0000' + fsh.src).digest('hex');
    if (!progs.has(key)) progs.set(key, { vs: vs.src, fs: fsh.src, labels: new Set(), name: '' });
    progs.get(key).labels.add(label.get(p) || 'start'); if (glOf72.has(p)) { progs.get(key).m72 = glOf72.get(p); progs.get(key).uni = glUni.get(p); }
  }
  // which programs belong to the 0.72 code: look for its markers
  const SEASON_MARK = /\bsSnow\b|\bsWet\b|\buSwirl\b|\buStreak\b|weather|cloud|scatter|\bsBare\b|\buShield/i;
  const info = r.info.programs || [];
  for (const pi of info) { const vs = pi.vertexShader, fsh = pi.fragmentShader; if (!vs || !fsh) continue; for (const v of progs.values()) if (v.vs === vs.src && v.fs === fsh.src) v.name = pi.name + (pi.cacheKey ? ' ' + String(pi.cacheKey).split(',')[0].slice(0, 60) : ''); }
  console.log('programs captured: ' + rec.programs.length + ' (' + progs.size + ' different), ' + rec.draws + ' draw calls recorded, ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s');
  const season = [...progs.values()].filter(p => SEASON_MARK.test(p.vs + p.fs));
  ok([...progs.values()].every(p => /^#version 300 es/.test(p.vs) && /^#version 300 es/.test(p.fs)), 'three built every program for WebGL2 (#version 300 es)');
  ok(season.length > 0, season.length + ' of them carry 0.72 code (season uniforms, weather, clouds, scatter)');
  // what the 0.72 materials are expected to show up as
  const has = (re) => [...progs.values()].some(p => re.test(p.vs) || re.test(p.fs));
  const expect = [['ground with the season patch', /sSnowC \* \(0\.92|sWetK/], ['wind vegetation with the season patch', /sHue\(mix\(ac, sDryC/], ['trees with the season patch', /sSnow \* smoothstep\(0\.35/],
    ['weather particles', /uSwirl|uStreak/], ['clouds', /cloud/i]];
  for (const [n, re] of expect) ok(has(re), 'captured: ' + n);
  if (process.env.SHADER_DUMP) { fs.mkdirSync(process.env.SHADER_DUMP, { recursive: true }); let i = 0; for (const p of progs.values()) { fs.writeFileSync(path.join(process.env.SHADER_DUMP, 'p' + (i) + '.vert'), p.vs); fs.writeFileSync(path.join(process.env.SHADER_DUMP, 'p' + (i++) + '.frag'), p.fs); } }
  if (!bin) {
    console.log('FAIL no GLSL compiler found: install one in this folder with `npm install glslang-validator-prebuilt-predownloaded` (into ./glsl) or set GLSLANG=/path/to/glslangValidator');
    console.log((failed + 1) + ' FAILED'); process.exit(1);
  }
  const ver = require('child_process').spawnSync(bin, ['--version'], { encoding: 'utf8' }).stdout.split('\n')[0];
  console.log('compiler: ' + bin + ' (' + ver + ')');
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'shaders-'));
  let i = 0, bad = 0, checkedUni = 0, maxRows = 0; const report = [], unwired = [], varyBad = [];
  for (const p of progs.values()) {
    const tag = 'p' + (i++);
    const res = compilePair(bin, dir, tag, p.vs, p.fs);
    const is72 = SEASON_MARK.test(p.vs + p.fs) || !!p.m72;
    const what = (p.name || '?') + (p.m72 ? ' = ' + p.m72 : '') + (is72 ? ' [0.72]' : '') + ' — first seen ' + [...p.labels][0] + (p.labels.size > 1 ? ' (+' + (p.labels.size - 1) + ' more states)' : '');
    if (res.ok && p.uni) {   // every uniform the linked program really reads must have a value on the material
      const q = require('child_process').spawnSync(bin, ['-l', '-q', res.vf, res.ff], { encoding: 'utf8' }).stdout || '';
      const sec = q.split('Uniform reflection:')[1]; const names = sec ? sec.split(/\n\s*\n/)[0].split('\n').map(l => l.split(':')[0].trim()).filter(Boolean) : [];
      const BUILTIN = /^(projectionMatrix|modelViewMatrix|normalMatrix|viewMatrix|modelMatrix|cameraPosition|isOrthographic|toneMappingExposure|receiveShadow|logDepthBufFC|boneTexture|bindMatrix|bindMatrixInverse|morphTarget\w*)$/;
      const missing = [...new Set(names.map(n => n.split(/[.\[]/)[0]))].filter(n => !BUILTIN.test(n) && !p.uni.includes(n));
      if (missing.length) { unwired.push(p.m72 + ': ' + missing.join(', ')); }
      checkedUni++;
    }
    if (res.ok && is72) {   // varyings must fit WebGL2's guaranteed 15 vec4 rows (MAX_VARYING_VECTORS minimum)
      const pre = require('child_process').spawnSync(bin, ['-E', res.vf], { encoding: 'utf8' }).stdout || '';
      const SZ = { float: 1, vec2: 2, vec3: 3, vec4: 4, mat2: 4, mat3: 9, mat4: 16, int: 1, ivec2: 2, ivec3: 3, ivec4: 4 }; let rows4 = 0, rows3 = 0, rows2 = 0, rows1 = 0;
      for (const m of pre.matchAll(/^\s*(?:(?:smooth|flat|centroid|highp|mediump|lowp)\s+)*out\s+(?:(?:highp|mediump|lowp)\s+)?(\w+)\s+\w+(?:\[(\d+)\])?\s*;/gm)) { const n = SZ[m[1]] || 4, c = +(m[2] || 1); if (/^mat/.test(m[1])) rows4 += c * (m[1] === 'mat3' ? 3 : m[1] === 'mat2' ? 2 : 4); else if (n === 4) rows4 += c; else if (n === 3) rows3 += c; else if (n === 2) rows2 += c; else rows1 += c; }
      const rows = rows4 + rows3 + Math.ceil(Math.max(0, rows2 - 0) / 2) + Math.max(0, Math.ceil((rows1 - rows3) / 4));   // floats fill the spare lane of vec3 rows first
      maxRows = Math.max(maxRows, rows); if (rows > 15) varyBad.push((p.m72 || p.name) + ': ' + rows + ' rows');
    }
    if (!res.ok) { bad++; const ctx = withContext(res.out, p.vs, p.fs, res.vf, res.ff); report.push('### ' + what + '\n' + ctx); console.log('FAIL compile ' + tag + ': ' + what + '\n' + ctx.split('\n').slice(0, 14).join('\n')); }
  }
  const n72 = [...progs.values()].filter(p => p.m72 || SEASON_MARK.test(p.vs + p.fs)).length, bad72 = report.filter(x => /\[0\.72\]/.test(x.split('\n')[0])).length;
  ok(bad72 === 0, 'every 0.72 program compiles and links (' + (n72 - bad72) + ' of ' + n72 + ')');
  ok(checkedUni > 0 && !unwired.length, 'every uniform a 0.72 program reads has a value on its material (' + checkedUni + ' programs checked by reflection)' + (unwired.length ? ': ' + [...new Set(unwired)].join(' | ') : ''));
  ok(!varyBad.length, 'every 0.72 program\'s varyings fit in 15 vec4 rows, what every WebGL2 GPU guarantees (most used: ' + maxRows + ')' + (varyBad.length ? ': ' + varyBad.join(', ') : ''));
  ok(bad === 0, 'every captured program compiles and links as GLSL ES 3.00 (' + (progs.size - bad) + ' of ' + progs.size + ')');
  // the check itself: the same compiler must reject a 0.72 shader with a planted mistake (else a pass means nothing)
  { const p72 = [...progs.values()].find(p => /sSnowC/.test(p.fs)); let caught = 0, tries = 0;
    if (p72) for (const bug of ['float zzBug = 1;', 'vec3 zzBug = undefinedThing;', 'vec2 zzBug = vec3(1.0);']) { tries++; const f2 = p72.fs.replace(/void main\(\)\s*\{/, (m) => m + ' ' + bug); const r2 = compilePair(bin, dir, 'selftest' + tries, p72.vs, f2); if (!r2.ok) caught++; }
    const v2 = p72 ? p72.vs.replace(/(\n\s*)varying vec3 vViewPosition;/, '$1varying vec2 vViewPosition;') : ''; const r3 = p72 && v2 !== p72.vs ? compilePair(bin, dir, 'selftestlink', v2, p72.fs) : { ok: true };
    ok(p72 && caught === tries && (v2 === p72.vs || !r3.ok), 'the compiler rejects planted mistakes in a 0.72 ground shader (an int where a float goes, an undeclared name, a wrong vector size' + (v2 !== (p72 && p72.vs) ? ', a varying whose type differs between stages' : '') + ')'); }
  if (process.env.SHADER_REPORT) fs.writeFileSync(process.env.SHADER_REPORT, report.join('\n\n') + '\n');
  if (!process.env.SHADER_DUMP) fs.rmSync(dir, { recursive: true, force: true });
  console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
}
if (require.main === module) main();
module.exports = { makeFakeGL, loadPage, findGlslang, compilePair, withContext };
// The compiler: glslangValidator 11.7 (Khronos), installed user-level with
//   cd /home/user/tools && mkdir -p glsl && cd glsl && npm init -y && npm install glslang-validator-prebuilt-predownloaded
// It checks GLSL ES 3.00 exactly as the spec says; a browser's ANGLE adds a few WebGL-only limits on top (identifier
// names starting webgl_, long names), which three's own code never trips.
