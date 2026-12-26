// TOMBSTONE: AMERICANA - 0.72 season ambience (role 11): a sparse, quiet layer of birds, insects, frogs and wind that
// changes with the season, the climate and the time of day. Everything is synthesized with WebAudio, like the rest of
// js/audio.js, and it sits under the game: a few short calls a minute at most, panned left and right, never loud.
//
// SFX.seasonAmb(season, climate, night, indoor) is called by the glue (role 12) about every half second. It only stores
// the state and eases one gain; the sounds come from a single setTimeout chain that picks the next call at random
// (a Poisson-like gap of a few seconds to a minute), so nothing runs per frame and nothing is allocated per frame.
// Persistent nodes: one layer gain -> one "muffle" low-pass -> the ambience bus from SFX.ctxAndBus() (role 10; that bus
// already follows SFX.ambVol), audio.js's noise buffer (or one of our own), and one winter wind loop (stopped when not
// needed). Each call is a handful of short one-shot nodes.
//
// The soundscape (rates are calls a minute before weather; the whole layer is capped near 5, a dawn chorus near 6):
//   spring  dawn: a chorus of songbirds (robin-like warbles, cardinal-like slurs, a warbler trill, chickadee whistles
//           in the north, east and mountains, meadowlark-like falling flutes on the northern prairie); day: fewer birds,
//           mourning-dove coos in the desert, gulf and east; night: spring peepers in the gulf, east and north.
//           Desert spring: cactus-wren-like chatter by day.
//   summer  day: cicada swells in the gulf, east and desert (not the north or the mountains), some birds at dawn;
//           night: crickets everywhere outdoors, a whip-poor-will-like nightjar in the east and gulf, a bullfrog in
//           the gulf. Desert summer: wren chatter in the morning, cicadas in the heat.
//   autumn  crows now and then, geese flying over (panned across the sky), dry leaf rustles; a few crickets on mild
//           nights in the gulf, east and desert; an owl at night.
//   winter  near silence: a colder, whistling wind tone (strongest in the north and mountains, faint in the gulf, none
//           in the desert), an occasional distant crow or chickadee by day, an owl at night.
// Weather (D.weatherNow): rain halves it and muffles it, a storm nearly silences it, snow hushes it a little, a dust
// storm leaves only the wind. With the weather setting Off (G.weatherQ) the weather is ignored here, since its sound is
// off too. Indoors (climate 'indoor' or indoor true) it is silent. It follows SFX.ambVol ("Wind and ambience") through
// the bus, and makes no calls at all when that slider or the master volume is at zero.
// Without SFX.ctxAndBus (or before the audio context exists) it does nothing.
(function () {
'use strict';
if (typeof SFX === 'undefined' || !SFX || SFX._seasonAmb) return;   // loaded once (a second copy would run a second scheduler)
const A = SFX;
const DD = () => (typeof WWD !== 'undefined' ? WWD : null);
const GG = () => (typeof GFX !== 'undefined' ? GFX : null);
const ME = () => { try { return typeof C !== 'undefined' && C ? C.me : null; } catch (e) { return null; } };

const BASE = 0.9;            // layer gain at full ambience volume (voices below are already quiet)
const CAP = 5, CAP_DAWN = 6; // calls a minute at most
const MIN_GAP = 4, MAX_GAP = 45;

// ---------- state ----------
const S = { season: null, climate: null, night: 0, indoor: true, phase: 'day', lastNight: 0, duck: 1, muffle: 1,
  wxK: 'clear', wxI: 0, wxAt: -99, timer: 0, gainT: -1, mufT: 12000, windOn: false };
let au = null;               // { ctx, bus, layer, muf, buf }
let wind = null;             // { src, bp, g }
const LOG = [];              // the last calls made (kind names), for tests and the debug readout
const RATES = {};            // reused table of rates (no allocation per call)

// ---------- audio plumbing ----------
function audio() {
  if (typeof A.ctxAndBus !== 'function') return null;
  let cb = null; try { cb = A.ctxAndBus(); } catch (e) { return null; }
  if (!cb || !cb.ctx || !cb.bus) return null;
  if (au && au.ctx === cb.ctx && au.bus === cb.bus) return au;
  try {
    const ctx = cb.ctx;
    const layer = ctx.createGain(); layer.gain.value = 0;
    const muf = ctx.createBiquadFilter(); muf.type = 'lowpass'; muf.frequency.value = 12000; muf.Q.value = 0.5;
    layer.connect(muf); muf.connect(cb.bus);
    let buf = cb.noise && cb.noise.duration >= 1.3 ? cb.noise : null;   // audio.js's own noise buffer when offered
    if (!buf) { const n = Math.floor(ctx.sampleRate * 1.5), d = (buf = ctx.createBuffer(1, n, ctx.sampleRate)).getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
    if (au && au.layer) { try { au.layer.disconnect(); } catch (e) { /* old graph */ } }
    au = { ctx, bus: cb.bus, layer, muf, buf }; wind = null; S.gainT = -1; S.mufT = 12000; S.windOn = false;
  } catch (e) { au = null; }
  return au;
}
const live = (a) => a && a.ctx && (a.ctx.state == null || a.ctx.state === 'running') && !(A.vol <= 0) && !(A.ambVol <= 0);

// a gain envelope: quiet -> peak in att seconds -> quiet at t0 + dur
function env(g, t0, att, peak, dur) {
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t0 + att);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
}
// one event's output: an optional "far" low-pass and a stereo pan, into the layer
function outlet(a, pan, far) {
  const ctx = a.ctx; let dst = a.layer;
  if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(dst); dst = p; }
  if (far) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = far; f.connect(dst); dst = f; }
  return dst;
}
// a whistled note: frequency path f0 -> f1 (-> f2) over dur
function note(a, dst, t0, dur, f0, f1, f2, peak, type) {
  const ctx = a.ctx, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || 'sine';
  o.frequency.setValueAtTime(f0, t0);
  if (f2) { o.frequency.exponentialRampToValueAtTime(f1, t0 + dur * 0.5); o.frequency.exponentialRampToValueAtTime(f2, t0 + dur); }
  else if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  env(g, t0, Math.min(0.02, dur * 0.3), peak, dur);
  o.connect(g); g.connect(dst); o.start(t0); o.stop(t0 + dur + 0.05);
}
// a filtered noise burst
function hiss(a, dst, t0, dur, type, freq, q, peak, att) {
  const ctx = a.ctx, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = a.buf; f.type = type; f.frequency.value = freq; f.Q.value = q;
  env(g, t0, att || 0.01, peak, dur);
  s.connect(f); f.connect(g); g.connect(dst); s.start(t0, Math.random() * 1.2); s.stop(t0 + dur + 0.05);
}
const R = (a, b) => a + Math.random() * (b - a);
const RI = (a, b) => Math.floor(R(a, b + 1));
const PAN = () => R(-0.85, 0.85);

// ---------- the calls ----------
const CALLS = {
  // robin-like: two to four "cheerily, cheer-up" phrases of rising and falling syllables
  robin(a, t) { const d = outlet(a, PAN()); let x = t; const base = R(2100, 2600);
    for (let p = RI(2, 4); p > 0; p--) { for (let s = RI(2, 3); s > 0; s--) { const f = base * R(0.9, 1.2); note(a, d, x, R(0.12, 0.18), f, f * R(1.15, 1.3), f * R(0.85, 0.95), 0.022); x += R(0.17, 0.24); } x += R(0.25, 0.45); }
    return x - t; },
  // cardinal-like: a run of clear down-slurs ("cheer cheer cheer")
  cardinal(a, t) { const d = outlet(a, PAN()); let x = t; const hi = R(3600, 4200);
    for (let s = RI(4, 7); s > 0; s--) { note(a, d, x, 0.16, hi, hi * 0.48, 0, 0.02); x += R(0.22, 0.28); } return x - t; },
  // warbler-like: a quick high trill
  warbler(a, t) { const d = outlet(a, PAN()); let x = t; const f = R(4600, 5600);
    for (let s = RI(8, 14); s > 0; s--) { note(a, d, x, 0.045, f * R(0.97, 1.04), f * 1.08, 0, 0.012); x += 0.065; } return x - t; },
  // chickadee-like "fee-bee": two pure whistles, the second lower
  chickadee(a, t) { const d = outlet(a, PAN()); const f = R(3700, 4000);
    note(a, d, t, 0.34, f, f * 0.99, 0, 0.02); note(a, d, t + 0.42, 0.3, f * 0.86, f * 0.83, f * 0.85, 0.018);
    if (Math.random() < 0.4) { note(a, d, t + 1.6, 0.34, f, f * 0.99, 0, 0.016); note(a, d, t + 2.02, 0.3, f * 0.86, f * 0.83, f * 0.85, 0.014); return 2.4; }
    return 0.8; },
  // meadowlark-like: a falling string of flute slurs
  meadowlark(a, t) { const d = outlet(a, PAN()); let x = t, f = R(3300, 3800);
    for (let s = RI(4, 6); s > 0; s--) { note(a, d, x, R(0.12, 0.2), f, f * R(0.85, 1.1), f * 0.9, 0.02); x += R(0.16, 0.24); f *= R(0.82, 0.9); } return x - t; },
  // mourning-dove-like: "oo-AH-oo, oo, oo", low and soft
  dove(a, t) { const d = outlet(a, PAN(), 2400); const f = R(480, 540);
    note(a, d, t, 0.5, f, f * 1.25, f * 1.1, 0.03); note(a, d, t + 0.75, 0.6, f * 1.05, f * 0.98, 0, 0.03);
    note(a, d, t + 1.6, 0.6, f * 1.0, f * 0.95, 0, 0.026); note(a, d, t + 2.45, 0.6, f * 0.98, f * 0.93, 0, 0.022); return 3.1; },
  // cactus-wren-like: a harsh, even "char-char-char" chatter
  wren(a, t) { const d = outlet(a, PAN()); let x = t; const f = R(2400, 2900);
    for (let s = RI(6, 10); s > 0; s--) { hiss(a, d, x, 0.07, 'bandpass', f, 3.5, 0.03, 0.006); note(a, d, x, 0.06, f * 0.5, f * 0.44, 0, 0.006, 'square'); x += R(0.11, 0.14); }
    return x - t; },
  // cicada: a long buzzing swell (noise, pulsed by a low oscillator)
  cicada(a, t) { const ctx = a.ctx, d = outlet(a, PAN(), 9000), len = R(4, 7);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), am = ctx.createGain(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    s.buffer = a.buf; s.loop = true; f.type = 'bandpass'; f.frequency.value = R(4400, 5600); f.Q.value = 5;
    am.gain.value = 0.5; lfo.type = 'square'; lfo.frequency.value = R(70, 110); lg.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.02, t + len * 0.35);
    g.gain.setValueAtTime(0.02, t + len * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f); f.connect(am); am.connect(g); g.connect(d); s.start(t, Math.random()); s.stop(t + len + 0.05); lfo.start(t); lfo.stop(t + len + 0.05);
    return len; },
  // crickets: one or two crickets, each a train of three-pulse chirps (one oscillator, gain pulses)
  crickets(a, t) { const n = Math.random() < 0.5 ? 2 : 1; let len = 0;
    for (let k = 0; k < n; k++) { const ctx = a.ctx, d = outlet(a, PAN(), 7000), o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = R(4100, 4700); g.gain.value = 0; const gap = R(0.55, 0.8), chirps = RI(6, 12);
      let x = t + k * R(0.1, 0.4); g.gain.setValueAtTime(0, x);
      for (let c = 0; c < chirps; c++) { for (let p = 0; p < 3; p++) { const y = x + p * 0.04; g.gain.setValueAtTime(0, y); g.gain.linearRampToValueAtTime(0.011, y + 0.008); g.gain.linearRampToValueAtTime(0, y + 0.022); } x += gap; }
      o.connect(g); g.connect(d); o.start(t); o.stop(x + 0.1); len = Math.max(len, x - t); }
    return len; },
  // spring peepers: a little chorus, each frog a rising "peep" over and over
  peepers(a, t) { const n = RI(3, 5), len = R(4, 7);
    for (let k = 0; k < n; k++) { const ctx = a.ctx, d = outlet(a, PAN(), 8000), o = ctx.createOscillator(), g = ctx.createGain();
      const f = R(2700, 3100); o.type = 'sine'; o.frequency.value = f; g.gain.value = 0; let x = t + R(0, 1);
      g.gain.setValueAtTime(0, x);
      while (x < t + len) { o.frequency.setValueAtTime(f * 0.92, x); o.frequency.linearRampToValueAtTime(f * 1.08, x + 0.1);
        g.gain.setValueAtTime(0, x); g.gain.linearRampToValueAtTime(0.012, x + 0.02); g.gain.linearRampToValueAtTime(0, x + 0.11); x += R(0.75, 1.2); }
      o.connect(g); g.connect(d); o.start(t); o.stop(x + 0.1); }
    return len + 1; },
  // whip-poor-will-like nightjar: a three-note whistle, repeated
  nightjar(a, t) { const d = outlet(a, PAN(), 5000); let x = t; const f = R(1200, 1400);
    for (let r = RI(3, 5); r > 0; r--) { note(a, d, x, 0.09, f, f * 1.1, 0, 0.018); note(a, d, x + 0.16, 0.12, f * 0.85, f * 0.82, 0, 0.016); note(a, d, x + 0.33, 0.22, f * 0.85, f * 1.55, 0, 0.02); x += R(0.85, 1.0); }
    return x - t; },
  // bullfrog: a low "jug-o-rum" in the gulf summer night
  bullfrog(a, t) { const d = outlet(a, PAN(), 900); let x = t;
    for (let r = RI(2, 4); r > 0; r--) { note(a, d, x, 0.45, R(110, 130), 95, 0, 0.05, 'triangle'); x += R(0.7, 0.9); } return x - t; },
  // crow: two to four caws, rough and nasal (a far crow is quieter and duller)
  crow(a, t, far) { const ctx = a.ctx, d = outlet(a, PAN(), far ? 1600 : 3200), bp = ctx.createBiquadFilter(); let x = t;
    bp.type = 'bandpass'; bp.frequency.value = 1150; bp.Q.value = 2.2; bp.connect(d); const pk = far ? 0.03 : 0.055, f = R(480, 560);
    for (let c = RI(2, 4); c > 0; c--) { note(a, bp, x, R(0.26, 0.34), f, f * 0.82, 0, pk, 'sawtooth'); x += R(0.42, 0.55); } return x - t; },
  // geese: a flock flying over, honks from several birds, panned from one side of the sky to the other
  geese(a, t) { const ctx = a.ctx, len = R(4, 6), from = Math.random() < 0.5 ? -0.9 : 0.9; let d = a.layer;
    if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.setValueAtTime(from, t); p.pan.linearRampToValueAtTime(-from, t + len); p.connect(a.layer); d = p; }
    const bp = ctx.createBiquadFilter(), g = ctx.createGain(); bp.type = 'bandpass'; bp.frequency.value = 950; bp.Q.value = 3;
    g.gain.setValueAtTime(0.4, t); g.gain.linearRampToValueAtTime(1, t + len * 0.5); g.gain.linearRampToValueAtTime(0.35, t + len);
    bp.connect(g); g.connect(d);
    for (let h = RI(5, 9); h > 0; h--) { const x = t + R(0, len - 0.3), f = R(340, 420); note(a, bp, x, 0.18, f, f * 0.88, 0, 0.03, 'square'); }
    return len; },
  // dry leaves: crackly rustles, a few short high noise bursts
  rustle(a, t) { const d = outlet(a, PAN()); let x = t;
    for (let s = RI(5, 10); s > 0; s--) { hiss(a, d, x, R(0.03, 0.09), 'highpass', R(2500, 4200), 0.7, R(0.006, 0.014), 0.004); x += R(0.05, 0.2); }
    return x - t; },
  // owl: a soft, low "hoo, h-hoo, hoo, hoo" from far away
  owl(a, t) { const d = outlet(a, PAN(), 1400), f = R(330, 380), at = [0, 0.55, 0.72, 1.3, 1.9], du = [0.32, 0.12, 0.3, 0.32, 0.38];
    for (let k = 0; k < at.length; k++) note(a, d, t + at[k], du[k], f * 1.02, f * 0.97, 0, 0.045);
    return 2.4; }
};
// a distant crow (winter): the same call, quieter and duller
CALLS.farcrow = (a, t) => CALLS.crow(a, t, true);
const KINDS = Object.keys(CALLS);

// ---------- what sings when ----------
// phase: 'dawn' | 'day' | 'dusk' | 'night'. Fills out (a reused object) with calls a minute per kind.
function rates(season, climate, phase, out) {
  for (const k of KINDS) out[k] = 0;
  if (!season || !climate || climate === 'indoor') return out;
  const desert = climate === 'desert', gulf = climate === 'gulf', east = climate === 'east', north = climate === 'north', mtn = climate === 'mountain';
  const dawn = phase === 'dawn', day = phase === 'day', dusk = phase === 'dusk', night = phase === 'night';
  const lit = dawn || day || dusk;
  if (season === 'spring') {
    if (desert) { if (lit) { out.wren = dawn ? 2 : 1.4; out.dove = dawn ? 1.2 : 0.7; } if (dawn) out.cardinal = 0.6; if (night) out.owl = 0.3; }
    else {
      if (dawn) { out.robin = 2; out.cardinal = gulf || east ? 1.4 : 0.6; out.warbler = 1.2; out.chickadee = north || east || mtn ? 0.9 : 0; out.meadowlark = north || mtn ? 0.9 : 0; }
      else if (day) { out.robin = 0.8; out.cardinal = gulf || east ? 0.5 : 0.2; out.warbler = 0.6; out.chickadee = north || east || mtn ? 0.4 : 0; out.meadowlark = north || mtn ? 0.4 : 0; out.dove = gulf || east ? 0.4 : 0; out.geese = north || east ? 0.15 : 0; }
      else if (dusk) { out.robin = 1.2; out.cardinal = gulf || east ? 0.4 : 0; out.peepers = gulf || east || north ? 1 : 0; }
      else { out.peepers = gulf || east || north ? 3.2 : 0; out.owl = mtn ? 0.4 : 0.15; }
    }
  } else if (season === 'summer') {
    const cic = desert || gulf || east;
    if (dawn) { out.robin = desert ? 0 : 1; out.cardinal = gulf || east ? 0.8 : 0; out.wren = desert ? 1.6 : 0; out.dove = desert || gulf ? 0.9 : 0.3; out.meadowlark = north || mtn ? 0.6 : 0; }
    else if (day) { out.cicada = cic ? 2.4 : 0; out.dove = desert || gulf || east ? 0.4 : 0; out.wren = desert ? 0.6 : 0; out.robin = north || mtn ? 0.5 : 0.2; out.meadowlark = north || mtn ? 0.3 : 0; }
    else if (dusk) { out.cicada = cic ? 1.2 : 0; out.crickets = 1.2; out.robin = desert ? 0 : 0.5; out.nightjar = east || gulf ? 0.5 : 0; }
    else { out.crickets = 3; out.nightjar = east || gulf ? 0.5 : 0; out.bullfrog = gulf ? 0.6 : 0; out.owl = 0.15; }
  } else if (season === 'autumn') {
    if (lit) { out.crow = desert ? 0.3 : 0.9; out.geese = desert ? 0 : (north || east ? 0.6 : 0.35); out.rustle = desert ? 0.5 : 1.3;
      out.chickadee = north || east || mtn ? 0.3 : 0; out.cardinal = gulf || east ? 0.25 : 0; out.wren = desert && !dusk ? 0.6 : 0; }
    else { out.owl = 0.6; out.crickets = gulf || east || desert ? 0.8 : 0; out.rustle = 0.3; }
  } else if (season === 'winter') {
    if (lit) { out.farcrow = desert ? 0.15 : 0.4; out.chickadee = north || east || mtn ? 0.3 : 0; out.cardinal = gulf ? 0.3 : (east ? 0.15 : 0);
      out.wren = desert && !dusk ? 0.4 : 0; out.rustle = gulf || desert ? 0.2 : 0; }
    else { out.owl = 0.45; out.farcrow = 0; }
  }
  // keep the whole layer sparse
  let sum = 0; for (const k of KINDS) sum += out[k];
  const cap = dawn ? CAP_DAWN : CAP;
  if (sum > cap) { const s = cap / sum; for (const k of KINDS) out[k] *= s; }
  return out;
}
// the winter wind's level by climate (0 means no wind tone)
const WIND_K = { north: 1, mountain: 1, east: 0.7, gulf: 0.3 };
function windLevel(season, climate) {
  if (season !== 'winter') return 0;
  return WIND_K[climate] || 0;
}

// ---------- time of day and weather ----------
function phaseOf(night) {
  const G = GG(), t = G && typeof G.dayT === 'number' ? G.dayT : null;
  if (t != null) return t >= 0.19 && t < 0.33 ? 'dawn' : t >= 0.33 && t < 0.70 ? 'day' : t >= 0.70 && t < 0.82 ? 'dusk' : 'night';
  // without the sky clock: night 0..1, the direction of change tells dawn from dusk
  if (night >= 0.75) return 'night';
  if (night <= 0.1) return 'day';
  return night < S.lastNight ? 'dawn' : night > S.lastNight ? 'dusk' : (S.phase === 'night' ? 'dawn' : S.phase === 'day' ? 'dusk' : S.phase);
}
// how much the weather quiets the layer (duck) and how muffled it sounds (muffle 1 = clear)
const WX_DUCK = { clear: 1, cloudy: 0.9, fog: 0.85, snow: 0.7, rain: 0.45, dust: 0.3, storm: 0.15 };
const WX_MUF = { clear: 1, cloudy: 1, fog: 0.6, snow: 0.45, rain: 0.35, dust: 0.4, storm: 0.25 };
function readWeather(now) {
  if (now - S.wxAt < 2) return; S.wxAt = now;
  const D = DD(), G = GG(), me = ME();
  S.wxK = 'clear'; S.wxI = 0;
  if (G && G.weatherQ === 'off') return;
  if (!D || typeof D.weatherNow !== 'function' || !me || !me.map) return;
  try { const w = D.weatherNow(me.map); if (w && w.k) { S.wxK = w.k; S.wxI = Math.max(0, Math.min(1, +w.i || 0)); } } catch (e) { /* keep clear */ }
}
function weatherShape() {
  const k = S.wxK, i = k === 'clear' ? 0 : 0.5 + 0.5 * S.wxI;
  const d = WX_DUCK[k] == null ? 1 : WX_DUCK[k], m = WX_MUF[k] == null ? 1 : WX_MUF[k];
  S.duck = 1 - (1 - d) * i; S.muffle = 1 - (1 - m) * i;
}
// a rainy or stormy sky also thins out what sings: birds and insects mostly wait it out
function weatherKeep(kind) {
  const k = S.wxK; if (k === 'clear' || k === 'cloudy' || k === 'fog') return true;
  if (k === 'storm') return kind === 'owl' || kind === 'farcrow' ? Math.random() < 0.3 : Math.random() < 0.08;
  if (k === 'rain') return kind === 'peepers' || kind === 'bullfrog' ? true : Math.random() < 0.4;   // frogs like the rain
  if (k === 'dust') return kind === 'rustle' || Math.random() < 0.15;
  if (k === 'snow') return Math.random() < 0.6;
  return true;
}

// ---------- the layer gain, the muffle and the winter wind ----------
function applyLevels(a) {
  const now = a.ctx.currentTime, on = !S.indoor && S.season && S.climate && S.climate !== 'indoor';
  // audio.js's ambience bus already follows SFX.ambVol (its gain is set to it); if a bus ever doesn't, scale here
  const vol = Math.max(0, +A.ambVol || 0), bg = a.bus.gain ? +a.bus.gain.value : NaN;
  const target = on ? BASE * S.duck * (Math.abs(bg - vol) < 1e-3 ? 1 : vol) : 0;
  if (Math.abs(target - S.gainT) > 0.005) { S.gainT = target; try { a.layer.gain.setTargetAtTime(target, now, 0.8); } catch (e) { /* fine */ } }
  const mf = 600 + 11400 * S.muffle * S.muffle;
  if (Math.abs(S.mufT - mf) > 50) { S.mufT = mf; try { a.muf.frequency.setTargetAtTime(mf, now, 1); } catch (e) { /* fine */ } }
  // winter wind: on in winter outdoors (not desert); off otherwise. The loop is stopped once faded out.
  const wl = on ? windLevel(S.season, S.climate) : 0;
  if (wl > 0) {
    if (!wind) wind = startWind(a);
    if (wind) {
      const lvl = 0.012 * wl * (S.wxK === 'dust' ? 0.5 : 1);
      if (!S.windOn || Math.random() < 0.25) {   // wander a little: gusts and pitch, eased
        try { wind.g.gain.setTargetAtTime(lvl * R(0.5, 1.2), now, 2.5); wind.bp.frequency.setTargetAtTime(R(650, 1050), now, 3); } catch (e) { /* fine */ }
      }
      S.windOn = true;
    }
  } else if (wind && S.windOn) {
    S.windOn = false; const w = wind; wind = null;
    try { w.g.gain.setTargetAtTime(0.0001, now, 0.8); w.src.stop(now + 4); } catch (e) { /* fine */ }
  }
}
function startWind(a) {
  try {
    const ctx = a.ctx, src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = a.buf; src.loop = true; bp.type = 'bandpass'; bp.frequency.value = 800; bp.Q.value = 7; g.gain.value = 0.0001;
    let d = a.layer; if (ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = R(-0.4, 0.4); p.connect(a.layer); d = p; }
    src.connect(bp); bp.connect(g); g.connect(d); src.start();
    return { src, bp, g };
  } catch (e) { return null; }
}

// ---------- the scheduler: one setTimeout chain ----------
function pick() {
  let sum = 0; for (const k of KINDS) sum += RATES[k];
  if (sum <= 0) return null;
  let r = Math.random() * sum; for (const k of KINDS) { r -= RATES[k]; if (r <= 0 && RATES[k] > 0) return k; }
  for (let i = KINDS.length - 1; i >= 0; i--) if (RATES[KINDS[i]] > 0) return KINDS[i];
  return null;
}
function gapFor() {
  let sum = 0; for (const k of KINDS) sum += RATES[k];
  if (sum <= 0) return 6;
  const g = -Math.log(1 - Math.random() * 0.999) * 60 / sum;
  return Math.max(MIN_GAP, Math.min(MAX_GAP, g));
}
function arm(sec) { if (S.timer) clearTimeout(S.timer); S.timer = setTimeout(step, Math.round(sec * 1000)); }
function disarm() { if (S.timer) clearTimeout(S.timer); S.timer = 0; }
function outdoors() { return !S.indoor && !!S.season && !!S.climate && S.climate !== 'indoor'; }

// one scheduling step: maybe make a call, then set the next one
function step() {
  S.timer = 0;
  if (!outdoors()) return;                        // re-armed when the rider steps outside
  const a = audio();
  if (!a) { arm(5); return; }
  rates(S.season, S.climate, S.phase, RATES);
  const k = pick();
  let len = 0;
  if (k && live(a) && weatherKeep(k)) {
    try { len = CALLS[k](a, a.ctx.currentTime + 0.05) || 0; LOG.push(k); if (LOG.length > 40) LOG.shift(); }
    catch (e) { len = 0; }
  }
  arm(Math.max(gapFor(), Math.min(len, 8) + 1.5));
}

// ---------- the API ----------
A.seasonAmb = function (season, climate, night, indoor) {
  const nv = typeof night === 'boolean' ? (night ? 1 : 0) : Math.max(0, Math.min(1, +night || 0));
  const wasOut = outdoors();
  S.season = season || null; S.climate = climate || null; S.indoor = !!indoor || climate === 'indoor';
  S.phase = phaseOf(nv); S.lastNight = nv; S.night = nv;
  const a = audio();
  if (a) { readWeather(a.ctx.currentTime); weatherShape(); try { applyLevels(a); } catch (e) { /* never break the glue */ } }
  if (!outdoors()) { disarm(); return; }
  if (!S.timer) arm(wasOut ? 1 : R(2, 6));      // first call a few seconds after stepping outside
};
// tests and the debug readout: what would sing now, and what did
A.seasonAmbInfo = function () {
  const r = {}; rates(S.season, S.climate, S.phase, r);
  return { season: S.season, climate: S.climate, phase: S.phase, indoor: S.indoor, weather: S.wxK, duck: S.duck, muffle: S.muffle, wind: S.windOn, rates: r, log: LOG.slice(-10) };
};
A._seasonAmb = { rates, phaseOf, windLevel, CALLS, KINDS, step, LOG, S, reset() { disarm(); au = null; wind = null; LOG.length = 0; S.gainT = -1; S.mufT = 12000; S.windOn = false; S.wxAt = -99; } };
})();
