// Role 10 test (0.72): js/audio.js + js/weather-audio.js against a minimal fake AudioContext (plain node, no jsdom):
// rain, wind, snow hush, thunder, indoor muffling, Weather Off, volume sliders. node tools/weatheraudio.js <game folder>
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = process.argv[2] || require('path').join(__dirname, '..');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };

let created = 0;
class Param {
  constructor(v) { this.value = v; this.ev = []; }
  setValueAtTime(v, t) { this.ev.push(['set', v, t]); this.value = v; return this; }
  linearRampToValueAtTime(v, t) { this.ev.push(['lin', v, t]); return this; }
  exponentialRampToValueAtTime(v, t) { if (!(v > 0)) throw new RangeError('exp ramp to ' + v); this.ev.push(['exp', v, t]); return this; }
  setTargetAtTime(v, t, tau) { if (!(tau > 0)) throw new RangeError('tau'); this.ev.push(['tgt', v, t, tau]); this.target = v; return this; }
  cancelScheduledValues(t) { this.ev.push(['cancel', t]); return this; }
}
class Node {
  constructor(ctx, kind) { created++; this.ctx = ctx; this.kind = kind; this.outs = []; ctx.nodes.push(this); }
  connect(n) { if (!n) throw new Error('connect to nothing'); this.outs.push(n); return n; }
  disconnect() { this.outs = []; this.disc = true; }
}
class Src extends Node {
  constructor(ctx, kind) { super(ctx, kind); this.playbackRate = new Param(1); this.frequency = new Param(440); this.started = null; this.stopped = null; }
  start(t, off) { if (this.started != null) throw new Error('started twice'); this.started = t || 0; this.offset = off || 0; }
  stop(t) { this.stopped = t == null ? this.ctx.currentTime : t; }
}
class Ctx {
  constructor() { this.currentTime = 0; this.sampleRate = 48000; this.nodes = []; this.destination = { kind: 'dest', connect() { } }; this.listener = { setPosition() { }, setOrientation() { } }; }
  createGain() { const n = new Node(this, 'gain'); n.gain = new Param(1); return n; }
  createBiquadFilter() { const n = new Node(this, 'biquad'); n.frequency = new Param(350); n.Q = new Param(1); n.type = 'lowpass'; return n; }
  createBufferSource() { const n = new Src(this, 'buffersrc'); n.loop = false; n.buffer = null; return n; }
  createOscillator() { const n = new Src(this, 'osc'); n.type = 'sine'; return n; }
  createDynamicsCompressor() { const n = new Node(this, 'comp'); for (const k of ['threshold', 'knee', 'ratio', 'attack', 'release']) n[k] = new Param(0); return n; }
  createPanner() { const n = new Node(this, 'panner'); return n; }
  createBuffer(ch, len, sr) { if (sr < 3000) throw new Error('sr'); const d = new Float32Array(len); return { numberOfChannels: ch, length: len, sampleRate: sr, duration: len / sr, getChannelData: () => d }; }
}

const store = {};
const sandbox = { console, Math, Float32Array, Float64Array, isNaN };
sandbox.window = sandbox; sandbox.LS = { get: (k) => store[k], set: (k, v) => { store[k] = v; } };
sandbox.GFX = { weatherQ: 'high' };
sandbox.THREE = { Vector3: class { constructor() { this.x = 0; this.y = 0; this.z = -1; } } };
vm.createContext(sandbox);
const run = (f) => vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sandbox, { filename: f });
run('js/audio.js'); run('js/weather-audio.js');
const SFX = vm.runInContext('SFX', sandbox);

// 1. no context: nothing throws, nothing happens
ok(SFX.ctxAndBus() === null, 'ctxAndBus is null before init');
ok(SFX.weather('rain', 0.5, false) === false, 'weather before init returns false without throwing');
ok(SFX.thunder(2, 0.8) === false, 'thunder before init returns false without throwing');
ok(SFX.weatherState() === null, 'no state before init');
SFX.weatherStop();
ok(created === 0, 'no nodes made before the context exists');

// 2. init with the fake context
let ctx; sandbox.AudioContext = function () { ctx = new Ctx(); return ctx; };
SFX.init();
const cb = SFX.ctxAndBus();
ok(cb && cb.ctx === ctx && cb.bus && cb.bus.kind === 'gain' && cb.noise, 'ctxAndBus gives ctx, bus and noise');
ok(cb.bus.gain.value === SFX.ambVol, 'bus starts at the ambience level');
SFX.setAmb(0.4); ok(cb.bus.gain.value === 0.4, 'setAmb moves the bus'); SFX.setAmb(1);
ok(SFX.windTone === 1, 'windTone starts at 1 (wind bed unchanged)');
// listen still behaves as before with windTone 1
const cam = { position: { x: 0, y: 0, z: 0 }, getWorldDirection: (v) => v };
SFX.listen(cam, 0, false); ok(Math.abs(SFX.windF.frequency.value - 320) < 1e-9, 'wind bed lowpass unchanged at windTone 1');

// 3. rain
ctx.currentTime = 1;
ok(SFX.weather('rain', 0.6, false) === true, 'weather rain runs');
let st = SFX.weatherState();
ok(st.k === 'rain' && st.layers.body > 0 && st.layers.patter > 0 && st.layers.roar > 0 && st.layers.gale === 0 && st.layers.dust === 0, 'rain layers up, others silent');
ok(st.sources === 4, 'rain runs 4 sources (body, two patter, roar): ' + st.sources);
ok(st.out === 1 && st.room === 18000, 'outdoors: full level, open filter');
// same call again: no new nodes, no new automation events
const n0 = created, evCount = () => ctx.nodes.reduce((a, n) => a + Object.values(n).filter((p) => p instanceof Param).reduce((b, p) => b + p.ev.length, 0), 0);
const e0 = evCount();
for (let k = 0; k < 50; k++) { ctx.currentTime += 0.5; SFX.weather('rain', 0.6, false); }
ok(created === n0, 'repeated same weather makes no nodes');
ok(evCount() === e0, 'repeated same weather schedules no automation events');
// the patter buffer
const pat = ctx.nodes.find((n) => n.kind === 'buffersrc' && n.buffer && n.buffer.sampleRate === 22050);
ok(pat && pat.loop && pat.buffer.duration > 5, 'patter loop is a 5.3 s buffer at 22050 Hz');
const pd = pat.buffer.getChannelData(); let pk = 0; for (const v of pd) pk = Math.max(pk, Math.abs(v));
ok(pk > 0.85 && pk <= 0.9001, 'patter normalised to 0.9 peak');

// 4. crossfade to storm: rain layers ramp, gale wakes
ctx.currentTime += 0.5; SFX.weather('storm', 1, false); st = SFX.weatherState();
ok(st.layers.gale > 0 && st.layers.roar > st.layers.body * 0.5, 'storm adds the gale and roar');
const galeGain = ctx.nodes.filter((n) => n.kind === 'gain' && n.gain.target === st.layers.gale);
ok(galeGain.length >= 1 && galeGain[0].gain.ev.some((e) => e[0] === 'tgt' && e[3] === 2.5), 'gale ramps in with setTargetAtTime (tau 2.5)');

// 5. snow: rain layers fade to 0 and their sources stop later; windTone goes down
ctx.currentTime += 0.5; SFX.weather('snow', 1, false); st = SFX.weatherState();
ok(st.layers.body === 0 && st.layers.patter === 0 && st.layers.hush > 0, 'snow: rain gone, hush up');
for (let k = 0; k < 40; k++) { ctx.currentTime += 0.5; SFX.weather('snow', 1, false); }
st = SFX.weatherState();
ok(st.sources === 2, 'silent layers stopped after the fade (hush + gale left): ' + st.sources);
ok(Math.abs(SFX.windTone - 0.55) < 0.01, 'snow dulls the wind bed: windTone ' + SFX.windTone.toFixed(3));
SFX.listen(cam, 0, false); ok(SFX.windF.frequency.value < 320 * 0.6, 'wind bed lowpass follows windTone');

// 6. dust, fog, clear, cloudy, unknown
for (const [k, want] of [['dust', ['dust', 'grit']], ['fog', ['damp', 'drip']]]) {
  ctx.currentTime += 0.5; SFX.weather(k, 0.5, false); st = SFX.weatherState();
  const up = Object.keys(st.layers).filter((n) => st.layers[n] > 0);
  ok(JSON.stringify(up.sort()) === JSON.stringify(want.sort()), k + ' layers: ' + up.join(','));
}
for (const k of ['clear', 'cloudy', 'nonsense', undefined]) {
  ctx.currentTime += 0.5; SFX.weather(k, 1, false); st = SFX.weatherState();
  ok(Object.values(st.layers).every((v) => v === 0), String(k) + ': nothing extra');
}
for (let k = 0; k < 40; k++) { ctx.currentTime += 0.5; SFX.weather('clear', 0, false); }
ok(SFX.weatherState().sources === 0 && Math.abs(SFX.windTone - 1) < 0.003, 'clear: every source asleep, wind bed back to normal');

// 7. indoors: quieter and muffled, storm not silent
ctx.currentTime += 0.5; SFX.weather('storm', 1, true); st = SFX.weatherState();
ok(st.out === 0.45 && st.room === 650 && st.layers.body > 0 && st.sources > 0, 'indoor storm: quieter, lowpassed, still sounding');
ctx.currentTime += 0.5; SFX.weather('storm', 1, false); st = SFX.weatherState();
ok(st.out === 1 && st.room === 18000, 'back outside: open again');

// 8. off silences and stops everything; thunder refused
sandbox.GFX.weatherQ = 'off';
ctx.currentTime += 0.5; SFX.weather('storm', 1, false); st = SFX.weatherState();
ok(st.off && st.out === 0 && Object.values(st.layers).every((v) => v === 0), 'off: master and layers to 0');
const outGain = ctx.nodes.find((n) => n.kind === 'gain' && n.gain.ev.some((e) => e[0] === 'tgt' && e[1] === 0 && e[3] === 0.25));
ok(!!outGain, 'off fades the weather master quickly (tau 0.25)');
for (let k = 0; k < 5; k++) { ctx.currentTime += 0.5; SFX.weather('storm', 1, false); }
ok(SFX.weatherState().sources === 0, 'off: every source stopped within a couple of seconds');
const nT = created; ok(SFX.thunder(1, 1) === false && created === nT, 'off: thunder makes nothing');
sandbox.GFX.weatherQ = 'low';
ctx.currentTime += 0.5; SFX.weather('rain', 0.5, false); st = SFX.weatherState();
ok(!st.off && st.out === 1 && st.sources === 4, 'back on: rain wakes again');

// 9. thunder: delay, crack vs roll, length, cap
const before = ctx.nodes.length; ctx.currentTime = 100;
ok(SFX.thunder(0.5, 1) === true, 'close thunder scheduled');
let mine = ctx.nodes.slice(before);
let srcs = mine.filter((n) => n.kind === 'buffersrc' || n.kind === 'osc');
ok(srcs.length === 3 && srcs.every((s) => s.started >= 100.5 - 1e-9), 'close strike: crack + sub + roll, all start after the delay');
const hps = mine.filter((n) => n.kind === 'biquad' && n.type === 'highpass'); ok(hps.length === 1, 'close strike has a high crack');
const rollStop = Math.max(...srcs.map((s) => s.stopped)); ok(rollStop - 100.5 >= 3 && rollStop - 100.5 <= 6.3, 'close roll lasts ' + (rollStop - 100.5).toFixed(2) + ' s');
const b2 = ctx.nodes.length; ok(SFX.thunder(8, 0.5) === true, 'far thunder scheduled');
mine = ctx.nodes.slice(b2); srcs = mine.filter((n) => n.kind === 'buffersrc' || n.kind === 'osc');
ok(srcs.length === 1 && Math.abs(srcs[0].started - 108) < 1e-9, 'far strike: one roll, starts after 8 s');
ok(mine.filter((n) => n.kind === 'biquad' && n.type === 'highpass').length === 0, 'far strike has no crack');
const lp = mine.find((n) => n.kind === 'biquad' && n.type === 'lowpass'); ok(lp.frequency.ev[0][1] <= 420, 'far roll is low (lowpass starts at ' + lp.frequency.ev[0][1] + ' Hz)');
const dur = srcs[0].stopped - 108; ok(dur >= 3.5 && dur <= 6.2, 'far roll lasts ' + dur.toFixed(2) + ' s');
ok(SFX.thunder(1, 0.3) === true, 'third overlapping thunder allowed');
const b3 = ctx.nodes.length; ok(SFX.thunder(1, 1) === false && ctx.nodes.length === b3, 'a fourth overlapping thunder is refused (cap)');
ctx.currentTime = 130; ok(SFX.thunder(0, 1) === true, 'after the rolls end, thunder plays again');
ok(SFX.thunder(-5, 7) === true && SFX.thunder(99, 'x') === true, 'odd arguments are clamped, not thrown');
const lim = ctx.nodes.find((n) => n.kind === 'comp'); ok(lim && lim.threshold.value === -10 && lim.ratio.value === 12, 'thunder goes through a limiter');
// every thunder gain sent to the limiter input path
// 10. weatherStop
SFX.weatherStop(); st = SFX.weatherState(); ok(st.out === 0 && Object.values(st.layers).every((v) => v === 0), 'weatherStop fades all out');

console.log(fails ? fails + ' FAILED' : 'ALL PASS'); process.exit(fails ? 1 : 0);
