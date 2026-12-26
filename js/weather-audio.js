// TOMBSTONE: AMERICANA - 0.72 weather sound (role 10). Every sound is synthesized, like the rest of js/audio.js.
// SFX.weather(k, i, indoor) crossfades looping layers built from the shared noise buffer:
//   rain   a filtered hiss that brightens as it gets heavier, a patter of short high ticks and the odd bright plink
//          (two copies of one pre-built drop loop at different speeds, so the pattern never audibly repeats),
//          and a little low body
//   storm  heavier hiss and patter, a deep rain roar and a low gusting gale
//   snow   a soft, muffled hush that swells slowly; the existing wind bed turns duller (SFX.windTone); a heavy
//          snowfall brings a breath of the gale
//   dust   a gusting mid wind with a gritty high band that rises with each gust
//   fog    a very quiet damp hush and slow, sparse drips
//   clear / cloudy: nothing extra
// Indoors everything goes through a lowpass (rain on the roof, a storm still rumbling) and plays quieter.
// SFX.thunder(delaySec, strength): after the delay (sound travelling from the strike) a close strike cracks and then
// booms; a far one rolls long and low (3 to 6 seconds), through a limiter, at most three rolls at once.
// Everything goes into SFX's ambience bus (follows the Wind and ambience slider); GFX.weatherQ === 'off' fades it all out
// and stops every source. Nothing exists until the audio context does (SFX.init runs on the first click). The nodes are
// built once; a call with the same weather only compares numbers (no nodes, no automation events, no allocation), and a
// silent layer's source is stopped after a while so it costs nothing.
(function () {
'use strict';
if (typeof SFX === 'undefined' || !SFX.ctxAndBus || SFX.weatherState) return;   // loaded once
const A = SFX;
const gfx = () => (typeof GFX !== 'undefined' ? GFX : null);   // GFX is a script const (never window.GFX)
const isOff = () => { const g = gfx(); return !!g && g.weatherQ === 'off'; };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// layer gains at full intensity (intensity 0 plays at 35%); tweak loudness here
const MIX = {
  rain: { body: 0.12, patter: 0.10, roar: 0.03 },
  storm: { body: 0.17, patter: 0.12, roar: 0.13, gale: 0.16 },
  snow: { hush: 0.055 },            // + gale 0.06 * i * i (only a heavy fall)
  dust: { dust: 0.18, grit: 0.045 },
  fog: { damp: 0.016, drip: 0.03 },
};
const FADE = 2.5;       // crossfade time constant, seconds (about 95% there after 7.5 s)
const DOOR = 0.35;      // indoors and out
const INDOOR_GAIN = 0.45, INDOOR_LP = 650, OPEN_LP = 18000;
const SNOW_TONE = 0.55; // the wind bed's brightness under the heaviest snow (1 = as before)
const THUNDER_MAX = 3;

let S = null;

// a 5.3-second loop of raindrops on the ground and leaves: short decaying noise ticks, a few bright plinks
function makePatter(ctx) {
  const secs = 5.3; let buf;
  try { buf = ctx.createBuffer(1, Math.floor(22050 * secs), 22050); } catch (e) { buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * secs), ctx.sampleRate); }
  const d = buf.getChannelData(0), sr = buf.sampleRate, len = d.length, drops = Math.floor(secs * 34);
  for (let k = 0; k < drops; k++) {
    const at = Math.floor(Math.random() * len), r = Math.random(), amp = 0.15 + r * r * 0.85;
    if (Math.random() < 0.12) {             // plink: a drop on something hard
      const f = 1800 + Math.random() * 2600, n = Math.floor(sr * 0.05), w = 2 * Math.PI * f / sr, dec = sr * 0.012;
      for (let j = 0; j < n; j++) d[(at + j) % len] += Math.sin(w * j) * amp * 0.6 * Math.exp(-j / dec);
    } else {                                // tick
      const n = Math.max(8, Math.floor((0.002 + Math.random() * 0.01) * sr)), dec = n * 0.25;
      for (let j = 0; j < n; j++) d[(at + j) % len] += (Math.random() * 2 - 1) * amp * Math.exp(-j / dec);
    }
  }
  let peak = 0; for (let j = 0; j < len; j++) { const a = Math.abs(d[j]); if (a > peak) peak = a; }
  if (peak > 0) { const s = 0.9 / peak; for (let j = 0; j < len; j++) d[j] *= s; }
  return buf;
}

function build() {
  const cb = A.ctxAndBus(); if (!cb || !cb.noise) return null;
  const ctx = cb.ctx;
  const P = (param, v) => { param.value = v; return { p: param, v }; };
  const filt = (type, f, q) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const chain = (nodes) => { for (let j = 0; j < nodes.length - 1; j++) nodes[j].connect(nodes[j + 1]); return nodes[0]; };
  const st = { ctx, noise: cb.noise, patter: makePatter(ctx), layers: {}, last: ctx.currentTime, k: 'clear', i: 0, indoor: false, off: false, tEnd: new Float64Array(4) };
  // weather master (on/off, indoors quieter) -> room lowpass (indoors muffled) -> ambience bus
  st.out = ctx.createGain(); st.outG = P(st.out.gain, 0);
  st.room = filt('lowpass', OPEN_LP, 0.5); st.roomF = P(st.room.frequency, OPEN_LP);
  st.out.connect(st.room); st.room.connect(cb.bus);
  // two slow sine LFOs of unrelated rates make the gusts
  const lfo = (hz) => { const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = hz; o.start(); return o; };
  const lfoA = lfo(0.083), lfoB = lfo(0.197);
  const mod = (src, depth, param) => { const g = ctx.createGain(); g.gain.value = depth; src.connect(g); g.connect(param); };
  const gust = (a, b) => { const g = ctx.createGain(); g.gain.value = 1; mod(lfoA, a, g.gain); mod(lfoB, b, g.gain); return g; };
  const layer = (name, buf, rates, head, tail) => {
    const g = ctx.createGain(); g.gain.value = 0; tail.connect(g); g.connect(st.out);
    st.layers[name] = { name, buf, rates, head, gain: g, target: 0, quietSince: 0, srcs: null };
  };
  const N = st.noise, D = st.patter;
  // rain hiss: highpassed noise, the lowpass opens with intensity
  st.bodyLP = filt('lowpass', 3000, 0.5); st.bodyF = P(st.bodyLP.frequency, 3000);
  { const hp = filt('highpass', 350, 0.5); chain([hp, st.bodyLP]); layer('body', N, [1], hp, st.bodyLP); }
  // patter: the drop loop, twice, at unrelated speeds
  { const hp = filt('highpass', 1800, 0.6); layer('patter', D, [1, 0.77], hp, hp); }
  // roar: the low body of heavy rain
  { const lp = filt('lowpass', 800, 0.5); layer('roar', N, [1], lp, lp); }
  // gale: a deep wind for storms, its lowpass and level gusting
  { const lp = filt('lowpass', 240, 1.2); mod(lfoA, 90, lp.frequency); mod(lfoB, 40, lp.frequency); const g = gust(0.45, 0.25); chain([lp, g]); layer('gale', N, [1], lp, g); }
  // dust wind: a mid band that sweeps and gusts
  { const bp = filt('bandpass', 650, 0.7); mod(lfoA, 180, bp.frequency); mod(lfoB, 260, bp.frequency); const g = gust(0.5, 0.3); chain([bp, g]); layer('dust', N, [1], bp, g); }
  // grit: the high band of blown sand, louder in each gust
  { const hp = filt('highpass', 4200, 0.7); const g = gust(0.6, 0.35); chain([hp, g]); layer('grit', N, [1], hp, g); }
  // snow hush: low, soft, slowly swelling
  { const lp = filt('lowpass', 420, 0.3); const g = gust(0.08, 0.2); chain([lp, g]); layer('hush', N, [1], lp, g); }
  // fog: a quiet damp band and slow sparse drips (the drop loop played slow and soft)
  { const bp = filt('bandpass', 1400, 0.4); layer('damp', N, [1], bp, bp); }
  { const bp = filt('bandpass', 1800, 0.9); layer('drip', D, [0.42], bp, bp); }
  // thunder: its own input -> limiter -> the weather master (so it is muffled indoors and silenced by Off).
  // The compressor adds its own make-up gain (about +5.5 dB here), so the input is halved first.
  st.tIn = ctx.createGain(); st.tIn.gain.value = 0.5;
  st.lim = ctx.createDynamicsCompressor();
  st.lim.threshold.value = -10; st.lim.knee.value = 6; st.lim.ratio.value = 12; st.lim.attack.value = 0.002; st.lim.release.value = 0.3;
  st.tIn.connect(st.lim); st.lim.connect(st.out);
  return st;
}

// ease an AudioParam toward v; schedules nothing when the target hasn't changed
function setP(P, v, now, tau) {
  if (Math.abs(v - P.v) < 1e-4) return;
  P.v = v; P.p.setTargetAtTime(v, now, tau);
}

function wake(L, now) {
  if (L.srcs) return;
  const ctx = S.ctx; L.srcs = [];
  for (let j = 0; j < L.rates.length; j++) {
    const s = ctx.createBufferSource(); s.buffer = L.buf; s.loop = true; s.playbackRate.value = L.rates[j] * (L.name === 'patter' ? S.patRate : 1);
    s.connect(L.head); s.start(now, Math.random() * L.buf.duration * 0.95); L.srcs.push(s);
  }
}
function sleep(L) {
  if (!L.srcs) return;
  for (let j = 0; j < L.srcs.length; j++) { const s = L.srcs[j]; try { s.stop(); } catch (e) { } try { s.disconnect(); } catch (e) { } }
  L.srcs = null;
}
function setLayer(L, v, now, tau) {
  if (v < 0.001) v = 0;   // too quiet to hear: don't wake a source for it
  if (v > 0) { wake(L, now); L.quietSince = 0; } else if (!L.quietSince) L.quietSince = now;
  if (Math.abs(v - L.target) < 1e-4) return;
  L.target = v; L.gain.gain.setTargetAtTime(v, now, tau);
}

A.weather = function (k, i, indoor) {
  if (!S) { S = build(); if (!S) return false; S.patRate = 1; }
  const now = S.ctx.currentTime, dt = clamp(now - S.last, 0, 2); S.last = now; S.stopped = false;
  const off = isOff(), mix = off ? null : (MIX[k] || null);
  i = clamp(+i || 0, 0, 1); indoor = !!indoor;
  const lvl = 0.35 + 0.65 * i;
  for (const name in S.layers) {
    let v = mix && mix[name] ? mix[name] * lvl : 0;
    if (!off && k === 'snow' && name === 'gale') v = 0.06 * i * i;
    setLayer(S.layers[name], v, now, FADE);
  }
  // heavier rain is brighter and its drops come faster
  if (mix && (k === 'rain' || k === 'storm')) {
    setP(S.bodyF, (k === 'storm' ? 3600 : 2400) + 3600 * i, now, FADE);
    const pr = 0.85 + 0.35 * i + (k === 'storm' ? 0.1 : 0);
    if (Math.abs(pr - S.patRate) > 0.01) {
      S.patRate = pr; const L = S.layers.patter;
      if (L.srcs) for (let j = 0; j < L.srcs.length; j++) L.srcs[j].playbackRate.setTargetAtTime(L.rates[j] * pr, now, FADE);
    }
  }
  setP(S.outG, off ? 0 : indoor ? INDOOR_GAIN : 1, now, off ? 0.25 : DOOR);
  setP(S.roomF, indoor ? INDOOR_LP : OPEN_LP, now, DOOR);
  // snow dulls the existing wind bed (audio.js multiplies its lowpass by windTone every frame)
  const tone = (!off && k === 'snow') ? 1 - (1 - SNOW_TONE) * (0.5 + 0.5 * i) : 1;
  const wt = typeof A.windTone === 'number' ? A.windTone : 1;
  A.windTone = Math.abs(tone - wt) < 0.002 ? tone : wt + (tone - wt) * Math.min(1, dt / 4);
  // stop sources that have been silent a while (quickly when weather sound is off)
  const rest = off ? 1.5 : FADE * 6;
  for (const name in S.layers) { const L = S.layers[name]; if (L.srcs && L.target === 0 && L.quietSince && now - L.quietSince > rest) sleep(L); }
  S.k = k; S.i = i; S.indoor = indoor; S.off = off;
  return true;
};

A.thunder = function (delaySec, strength) {
  if (!S) { S = build(); if (!S) return false; S.patRate = 1; }
  if (isOff()) return false;
  const ctx = S.ctx, now = ctx.currentTime;
  if (S.outG.v === 0 && !S.stopped) setP(S.outG, S.indoor ? INDOOR_GAIN : 1, now, 0.05);   // thunder before any SFX.weather call
  const d = clamp(+delaySec || 0, 0, 12), s = clamp(strength == null || isNaN(+strength) ? 0.6 : +strength, 0.05, 1);
  const t0 = now + d;
  // at most three rolls sounding at once; a busy sky plays each new one quieter
  let busy = 0, slot = 0;
  for (let j = 0; j < S.tEnd.length; j++) { if (S.tEnd[j] > t0) busy++; if (S.tEnd[j] < S.tEnd[slot]) slot = j; }
  if (busy >= THUNDER_MAX) return false;
  const close = d < 1.6 && s > 0.45;
  const len = close ? 3 + s * 1.2 : 3.5 + Math.min(2.5, d * 0.25);   // 3 to 6 seconds
  const vol = s * (close ? 1 : 0.75) * (1 - busy * 0.25);
  S.tEnd[slot] = t0 + len + 0.2;
  const src = (t, dur) => { const n = ctx.createBufferSource(); n.buffer = S.noise; n.loop = true; n.start(t, Math.random() * 1.9); n.stop(t + dur + 0.1); return n; };
  if (close) {
    // the crack: two sharp high snaps and a short ripping tail
    const n = src(t0, 0.5), hp = ctx.createBiquadFilter(), g = ctx.createGain();
    hp.type = 'highpass'; hp.frequency.value = 1500; hp.Q.value = 0.6;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol * 0.9, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(vol * 0.15 + 0.001, t0 + 0.05); g.gain.linearRampToValueAtTime(vol * 0.7, t0 + 0.065);
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.4);
    n.connect(hp); hp.connect(g); g.connect(S.tIn);
    // a sub-bass thump under the boom
    const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(48, t0); o.frequency.exponentialRampToValueAtTime(28, t0 + 2);
    og.gain.setValueAtTime(0.0001, t0); og.gain.exponentialRampToValueAtTime(vol * 0.35 + 0.0002, t0 + 0.03); og.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.2);
    o.connect(og); og.connect(S.tIn); o.start(t0); o.stop(t0 + 2.3);
  }
  // the roll: lowpassed noise whose lowpass sinks as it fades, in a few uneven swells
  const t1 = t0 + (close ? 0.04 : 0), n = src(t1, len), lp = ctx.createBiquadFilter(), g = ctx.createGain();
  lp.type = 'lowpass'; lp.Q.value = 0.7;
  lp.frequency.setValueAtTime(close ? 900 : 420, t1); lp.frequency.exponentialRampToValueAtTime(close ? 160 : 110, t1 + len);
  const peak = vol * (close ? 0.9 : 0.8), atk = close ? 0.03 : 0.25 + Math.random() * 0.5, swells = close ? 3 : 4 + Math.floor(Math.random() * 2);
  g.gain.setValueAtTime(0, t1); g.gain.linearRampToValueAtTime(peak, t1 + atk);
  for (let j = 1; j <= swells; j++) {
    const f = j / (swells + 1);
    g.gain.linearRampToValueAtTime(peak * (0.35 + Math.random() * 0.65) * Math.pow(1 - f, 1.3) + 0.002, t1 + atk + (len - atk) * f * 0.85);
  }
  g.gain.exponentialRampToValueAtTime(0.0005, t1 + len);
  n.connect(lp); lp.connect(g); g.connect(S.tIn);
  return true;
};

// fade all weather sound out now (the same as a call under Off, without changing the setting)
A.weatherStop = function () {
  if (!S) return;
  const now = S.ctx.currentTime;
  for (const name in S.layers) setLayer(S.layers[name], 0, now, 0.25);
  setP(S.outG, 0, now, 0.25); S.k = 'clear'; S.stopped = true;
};
// for tests and the F3 readout: what is playing
A.weatherState = function () {
  if (!S) return null;
  const on = {}; let srcs = 0;
  for (const name in S.layers) { const L = S.layers[name]; on[name] = L.target; if (L.srcs) srcs += L.srcs.length; }
  return { k: S.k, i: S.i, indoor: S.indoor, off: S.off, out: S.outG.v, room: S.roomF.v, layers: on, sources: srcs, windTone: A.windTone };
};
})();
