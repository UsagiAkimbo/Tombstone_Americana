// Role 11 test (0.72): js/season-ambience.js with a fake AudioContext, fake timers and the real js/audio.js (plain node):
// birds, insects, frogs and wind by season, climate and time of day. node tools/seasonambience.js <game folder>
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = process.argv[2] || require('path').join(__dirname, '..');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL ' + m); } };
const fin = (v) => typeof v === 'number' && isFinite(v);

function makeWorld(opts) {
  const clock = { t: 0 }, timers = []; let tid = 0;
  const stats = { nodes: 0, osc: 0, src: 0, bad: [] };
  class Param { constructor(v) { this.value = v; this.ev = 0; }
    setValueAtTime(v, t) { if (!fin(v) || !fin(t)) stats.bad.push('setValue ' + v + ' ' + t); this.ev++; }
    linearRampToValueAtTime(v, t) { if (!fin(v) || !fin(t)) stats.bad.push('lin ' + v + ' ' + t); this.ev++; }
    exponentialRampToValueAtTime(v, t) { if (!fin(v) || v <= 0 || !fin(t)) stats.bad.push('exp ' + v + ' ' + t); this.ev++; }
    setTargetAtTime(v, t, c) { if (!fin(v) || !fin(t) || !(c > 0)) stats.bad.push('target ' + v); this.value = v; this.ev++; } }
  class Node { constructor() { stats.nodes++; this.out = []; } connect(n) { if (!n) stats.bad.push('connect to nothing'); this.out.push(n); return n; } disconnect() { this.out = []; } }
  class Src extends Node { constructor() { super(); this.started = null; }
    start(t) { if (t != null && !fin(t)) stats.bad.push('start ' + t); if (this.started != null) stats.bad.push('started twice'); this.started = t || 0; }
    stop(t) { if (!fin(t)) stats.bad.push('stop ' + t); if (this.started == null) stats.bad.push('stop before start'); if (t < this.started) stats.bad.push('stop < start'); } }
  class Ctx {
    constructor() { this.sampleRate = 8000; this.state = 'running'; this.destination = new Node(); this.listener = {}; }
    get currentTime() { return clock.t; }
    createGain() { const n = new Node(); n.gain = new Param(1); return n; }
    createBiquadFilter() { const n = new Node(); n.frequency = new Param(350); n.Q = new Param(1); n.type = 'lowpass'; return n; }
    createStereoPanner() { const n = new Node(); n.pan = new Param(0); return n; }
    createPanner() { const n = new Node(); return n; }
    createOscillator() { stats.osc++; const n = new Src(); n.frequency = new Param(440); n.type = 'sine';
      const f = n.frequency, sv = f.setValueAtTime.bind(f); f.setValueAtTime = (v, t) => { if (v < 40 || v > 12000) stats.bad.push('freq ' + v); sv(v, t); }; return n; }
    createBufferSource() { stats.src++; const n = new Src(); n.buffer = null; n.loop = false; return n; }
    createBuffer(ch, len, sr) { const d = new Float32Array(len); return { duration: len / sr, getChannelData: () => d }; }
  }
  const store = {};
  const sb = {
    console, Math, Object, Array, Float32Array, isNaN, JSON,
    setTimeout: (fn, ms) => { const id = ++tid; timers.push({ id, at: clock.t + ms / 1000, fn }); return id; },
    clearTimeout: (id) => { const i = timers.findIndex((x) => x.id === id); if (i >= 0) timers.splice(i, 1); },
    LS: { get: (k) => store[k], set: (k, v) => { store[k] = v; } },
  };
  sb.window = sb; if (opts.ctx !== false) sb.AudioContext = Ctx;
  vm.createContext(sb);
  if (opts.fakeSfx) vm.runInContext('const SFX = { vol: 0.7, ambVol: 1 };', sb);
  else vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/audio.js'), 'utf8'), sb, { filename: 'audio.js' });
  vm.runInContext(`var GFX = { dayT: 0.5, weatherQ: 'high' }; var C = { me: { map: 'zone' } };
    var WX = { k: 'clear', i: 0 }; var WWD = { weatherNow: function (m) { return { k: WX.k, i: WX.i, left: 100 }; } };`, sb);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/season-ambience.js'), 'utf8'), sb, { filename: 'season-ambience.js' });
  const run = (code) => vm.runInContext(code, sb);
  // advance fake time, firing timers in order; call seasonAmb every 0.5 s like the glue
  function advance(sec, args) {
    const end = clock.t + sec;
    let nextGlue = clock.t;
    while (clock.t < end) {
      timers.sort((a, b) => a.at - b.at);
      const nt = timers.length ? timers[0].at : Infinity;
      if (nextGlue <= nt && nextGlue <= end) { clock.t = nextGlue; if (args) sb.SFX.seasonAmb.apply(null, args); nextGlue += 0.5; continue; }
      if (nt > end) { clock.t = end; break; }
      clock.t = nt; const tm = timers.shift(); tm.fn();
    }
  }
  sb.SFX = run('SFX');
  return { sb, run, clock, timers, stats, advance };
}

const SEASONS = ['spring', 'summer', 'autumn', 'winter'], CLIMS = ['desert', 'gulf', 'east', 'north', 'mountain'];
const PH = { dawn: 0.25, day: 0.5, dusk: 0.75, night: 0.95 };
const NIGHT = { dawn: 0.5, day: 0, dusk: 0.5, night: 1 };

// 1. no audio at all: fake SFX without ctxAndBus, and audio.js without an AudioContext
for (const variant of [{ fakeSfx: true }, { ctx: false }, {}]) {
  const w = makeWorld(variant);
  try {
    if (w.sb.SFX.init) w.sb.SFX.init();
    for (const s of SEASONS) for (const c of CLIMS.concat(['indoor'])) for (const p in PH) { w.sb.GFX.dayT = PH[p]; w.sb.SFX.seasonAmb(s, c, NIGHT[p], false); }
    w.advance(120, ['summer', 'gulf', 0, false]);
    w.sb.SFX.seasonAmb(undefined, undefined, undefined, undefined); w.sb.SFX.seasonAmb('winter', 'north', true, true);
    if (!variant.ctx && variant.ctx !== undefined || variant.fakeSfx) ok(w.stats.osc === 0 && w.stats.src <= 1, 'no sounds without a context (' + JSON.stringify(variant) + ') osc=' + w.stats.osc);
  } catch (e) { ok(false, 'threw without a context ' + JSON.stringify(variant) + ': ' + e.stack); }
}

// 2. rate tables follow the brief
const w0 = makeWorld({}); const RT = w0.sb.SFX._seasonAmb.rates;
const has = (s, c, p, k) => RT(s, c, p, {})[k] > 0;
const sum = (s, c, p) => { const r = RT(s, c, p, {}); return Object.values(r).reduce((a, b) => a + b, 0); };
for (const c of ['gulf', 'east', 'north']) { ok(has('spring', c, 'night', 'peepers'), 'peepers spring night ' + c); ok(has('spring', c, 'dawn', 'robin'), 'dawn birds spring ' + c); }
ok(!has('spring', 'desert', 'night', 'peepers') && !has('spring', 'mountain', 'night', 'peepers'), 'no peepers in desert/mountain');
ok(has('spring', 'desert', 'day', 'wren') && has('summer', 'desert', 'day', 'wren'), 'desert wren by day');
for (const c of ['gulf', 'east', 'desert']) ok(has('summer', c, 'day', 'cicada'), 'cicadas summer day ' + c);
for (const c of ['north', 'mountain']) ok(!has('summer', c, 'day', 'cicada'), 'no cicadas ' + c);
for (const c of CLIMS) { ok(has('summer', c, 'night', 'crickets') && !has('summer', c, 'night', 'cicada'), 'crickets not cicadas summer night ' + c); ok(!has('summer', c, 'day', 'crickets'), 'no crickets summer day ' + c); }
for (const c of ['gulf', 'east', 'north', 'mountain']) { ok(has('autumn', c, 'day', 'crow') && has('autumn', c, 'day', 'geese') && has('autumn', c, 'day', 'rustle'), 'autumn crows/geese/rustle ' + c); }
for (const c of CLIMS) { ok(has('winter', c, 'night', 'owl'), 'winter owl ' + c); ok(sum('winter', c, 'day') <= 1.2, 'winter near silence by day ' + c + ' ' + sum('winter', c, 'day')); }
for (const s of SEASONS) for (const c of CLIMS) for (const p in PH) { const t = sum(s, c, p); ok(t <= (p === 'dawn' ? 6.001 : 5.001), 'sparse ' + s + ' ' + c + ' ' + p + ' ' + t); }
ok(sum('spring', 'east', 'dawn') > sum('spring', 'east', 'day'), 'dawn chorus louder than day');
ok(sum('spring', 'indoor', 'day') === 0, 'indoor table empty');
ok(Object.keys(RT('summer', 'gulf', 'day', {})).every((k) => k !== 'coyote'), 'no coyotes');
const WL = w0.sb.SFX._seasonAmb.windLevel;
ok(WL('winter', 'north') > WL('winter', 'gulf') && WL('winter', 'desert') === 0 && WL('summer', 'north') === 0, 'winter wind by climate');

// use step() with a forced table to render each kind through the real graph
{ const w = makeWorld({}); w.sb.SFX.init();
  const X = w.sb.SFX._seasonAmb, seen = {};
  for (const s of SEASONS) for (const c of CLIMS) for (const p in PH) {
    w.sb.GFX.dayT = PH[p];
    w.advance(15 * 60, [s, c, NIGHT[p], false]);   // 15 minutes of each
    const r = X.rates(s, c, p, {}), log = X.LOG.splice(0);
    const bad = log.filter((k) => !(r[k] > 0)); ok(bad.length === 0, 'only fitting calls ' + s + ' ' + c + ' ' + p + ': ' + bad.join(','));
    ok(log.length / 15 <= 6.5, 'a few calls a minute ' + s + ' ' + c + ' ' + p + ': ' + (log.length / 15).toFixed(1));
    const total = Object.values(r).reduce((a, b) => a + b, 0); if (total >= 1) ok(log.length > 0, 'something sings ' + s + ' ' + c + ' ' + p);
    for (const k of log) seen[k] = (seen[k] || 0) + 1;
  }
  for (const k of X.KINDS) ok(seen[k] > 0, 'call heard at least once: ' + k);
  ok(w.stats.bad.length === 0, 'all params valid: ' + w.stats.bad.slice(0, 5).join(' | '));
  console.log('calls heard over 80 sim-hours:', JSON.stringify(seen));
  // indoor: silent, timer off, layer target 0
  w.advance(5, ['summer', 'gulf', 0, false]); const nOsc = w.stats.osc;
  w.advance(600, ['summer', 'indoor', 1, true]);
  ok(w.stats.osc === nOsc, 'indoor makes no calls');
  ok(w.timers.length === 0, 'indoor leaves no timer: ' + w.timers.length);
  ok(X.S.gainT === 0, 'indoor layer gain 0');
  w.advance(600, ['summer', 'gulf', 0, true]);
  ok(w.stats.osc === nOsc, 'indoor flag silent even with an outdoor climate');
  // outside again: resumes
  w.advance(300, ['summer', 'gulf', 0, false]); ok(w.stats.osc > nOsc, 'resumes outdoors');
  // weather: storm ducks and nearly silences; rain keeps peepers
  w.sb.WX.k = 'storm'; w.sb.WX.i = 1; w.sb.GFX.dayT = 0.5; X.LOG.length = 0;
  w.advance(1800, ['summer', 'gulf', 0, false]); const storm = X.LOG.length;
  ok(X.S.duck < 0.3 && X.S.muffle < 0.4, 'storm ducks and muffles ' + X.S.duck);
  w.sb.WX.k = 'clear'; w.sb.WX.i = 0; X.LOG.length = 0;
  w.advance(1800, ['summer', 'gulf', 0, false]); const clear = X.LOG.length;
  ok(storm < clear * 0.4, 'storm quieter than clear: ' + storm + ' vs ' + clear);
  ok(X.S.duck === 1, 'clear: no duck');
  w.sb.WX.k = 'rain'; w.sb.WX.i = 0.8; w.sb.GFX.dayT = 0.95; X.LOG.length = 0;
  w.advance(1200, ['spring', 'gulf', 1, false]); ok(X.LOG.filter((k) => k === 'peepers').length > 5, 'peepers sing in the rain');
  // weather setting off: ignored
  w.sb.GFX.weatherQ = 'off'; w.advance(5, ['spring', 'gulf', 1, false]); ok(X.S.duck === 1, 'weather off: no duck');
  w.sb.GFX.weatherQ = 'high'; w.sb.WX.k = 'clear';
  // ambience volume zero: no calls
  w.sb.SFX.setAmb(0); X.LOG.length = 0; w.advance(600, ['spring', 'east', 0, false]); ok(X.LOG.length === 0, 'ambVol 0: no calls');
  w.sb.SFX.setAmb(0.5); w.advance(1, ['spring', 'east', 0, false]); ok(Math.abs(X.S.gainT - 0.9) < 1e-6, 'bus follows ambVol, layer not scaled twice: ' + X.S.gainT);
  // winter wind on in the north, off in the desert and in summer
  w.sb.SFX.setAmb(1); w.advance(5, ['winter', 'north', 0, false]); ok(X.S.windOn, 'winter wind on in the north');
  const src0 = w.stats.src; w.advance(30, ['winter', 'north', 0, false]); ok(w.stats.src - src0 < 10, 'wind loop reused, not remade');
  w.advance(5, ['winter', 'desert', 0, false]); ok(!X.S.windOn, 'no winter wind in the desert');
  w.advance(5, ['winter', 'north', 0, false]); w.advance(5, ['summer', 'north', 0, false]); ok(!X.S.windOn, 'wind off in summer');
  // suspended context: no calls
  w.sb.SFX.ctxAndBus().ctx.state = 'suspended'; X.LOG.length = 0; w.advance(300, ['spring', 'east', 0, false]); ok(X.LOG.length === 0, 'suspended context: no calls');
  ok(w.stats.bad.length === 0, 'all params valid at the end: ' + w.stats.bad.slice(0, 5).join(' | '));
}
// 4. without the sky clock: phases from the night value's direction
{ const w = makeWorld({}); w.sb.GFX.dayT = undefined; const S = w.sb.SFX;
  S.seasonAmb('spring', 'east', 1, false); ok(S.seasonAmbInfo().phase === 'night', 'night from value');
  S.seasonAmb('spring', 'east', 0.5, false); ok(S.seasonAmbInfo().phase === 'dawn', 'dawn when night falls away');
  S.seasonAmb('spring', 'east', 0, false); ok(S.seasonAmbInfo().phase === 'day', 'day');
  S.seasonAmb('spring', 'east', 0.4, false); ok(S.seasonAmbInfo().phase === 'dusk', 'dusk when night rises');
  S.seasonAmb('spring', 'east', true, false); ok(S.seasonAmbInfo().phase === 'night', 'boolean night');
}
console.log(fails ? fails + ' FAILED' : 'season-ambience: ALL PASS');
process.exit(fails ? 1 : 0);
