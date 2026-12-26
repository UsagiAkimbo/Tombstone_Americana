// SUNDOWN REACH - procedural audio: every sound is synthesized, positioned in 3D, with a wind and night ambience.
'use strict';
const SFX = (() => {
const A = {}; let ctx = null, master, amb, noiseBuf, listener;
A.vol = +(LS.get('sundown.vol') || 0.7);
const num = (k, d) => { const v = LS.get(k); return v == null || isNaN(+v) ? d : +v; };
A.fxVol = num('sundown.fxvol', 1); A.ambVol = num('sundown.ambvol', 1);
let fxBus = null, ambBus = null;
A.windTone = 1;   // 0.72: weather-audio.js eases this below 1 under snow (a duller wind bed); 1 = as before
A.init = function () {
  if (ctx) return; try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = ctx.createGain(); master.gain.value = A.vol; master.connect(ctx.destination); listener = ctx.listener;
  fxBus = ctx.createGain(); fxBus.gain.value = A.fxVol; fxBus.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // wind bed
  const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380; f.Q.value = 0.7;
  amb = ctx.createGain(); amb.gain.value = 0.05; n.connect(f); f.connect(amb); amb.connect(master); n.start();
  A.windF = f;
  // 0.72: a bus at the ambience level for weather (js/weather-audio.js) and season ambience (js/season-ambience.js)
  ambBus = ctx.createGain(); ambBus.gain.value = A.ambVol; ambBus.connect(master);
};
A.setVol = function (v) { A.vol = v; LS.set('sundown.vol', v); if (master) master.gain.value = v; };
A.setFx = function (v) { A.fxVol = v; LS.set('sundown.fxvol', v); if (fxBus) fxBus.gain.value = v; };
A.setAmb = function (v) { A.ambVol = v; LS.set('sundown.ambvol', v); if (ambBus) ambBus.gain.value = v; };
// 0.72: { ctx, bus, noise } once the context exists (A.init runs on the first click), else null. bus follows the
// ambience slider; noise is the shared 2-second white noise buffer (read only).
A.ctxAndBus = function () { return ctx && ambBus ? { ctx, bus: ambBus, noise: noiseBuf } : null; };
let lisDir = null;   // 0.72: one scratch vector, so the listener allocates nothing per frame
A.listen = function (cam, t, deep) {
  if (!ctx) return; const p = cam.position, d = cam.getWorldDirection(lisDir || (lisDir = new THREE.Vector3()));
  if (listener.positionX) { listener.positionX.value = p.x; listener.positionY.value = p.y; listener.positionZ.value = p.z; listener.forwardX.value = d.x; listener.forwardY.value = d.y; listener.forwardZ.value = d.z; }
  else { listener.setPosition(p.x, p.y, p.z); listener.setOrientation(d.x, d.y, d.z, 0, 1, 0); }
  amb.gain.value = A.ambVol * (deep ? 0.02 : 0.04 + Math.sin(t * 0.3) * 0.02 + Math.sin(t * 0.07) * 0.015);
  A.windF.frequency.value = (deep ? 160 : 320 + Math.sin(t * 0.21) * 120) * A.windTone;
};
function out(pos) {
  if (!pos) return fxBus || master;
  const p = ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 6; p.maxDistance = 120; p.rolloffFactor = 1.2;
  if (p.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y + 1; p.positionZ.value = pos.z; } else p.setPosition(pos.x, pos.y + 1, pos.z);
  p.connect(fxBus || master); return p;
}
function noise(dst, t0, dur, freq, q, vol, type) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.value = freq; f.Q.value = q || 1;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  s.connect(f); f.connect(g); g.connect(dst); s.start(t0, Math.random()); s.stop(t0 + dur + 0.05);
}
function tone(dst, t0, dur, f0, f1, vol, type) {
  const o = ctx.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t0); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(dst); o.start(t0); o.stop(t0 + dur + 0.05);
}
A.play = function (name, pos) {
  if (!ctx || A.vol <= 0) return; const t = ctx.currentTime, o = out(pos);
  switch (name) {
    // 0.58 fishing: the line whips out, the bobber plops in, a fish strikes, the line reels in
    case 'whip': noise(o, t, 0.28, 1800, 3, 0.22, 'bandpass'); tone(o, t, 0.25, 900, 2400, 0.03, 'sine'); break;
    case 'plop': tone(o, t, 0.12, 520, 180, 0.2, 'sine'); noise(o, t + 0.02, 0.18, 1200, 1.5, 0.12, 'bandpass'); break;
    case 'splash': noise(o, t, 0.45, 1600, 0.8, 0.35, 'bandpass'); noise(o, t + 0.08, 0.5, 700, 0.7, 0.18); tone(o, t, 0.1, 300, 120, 0.15, 'sine'); break;
    case 'reel': for (let i = 0; i < 10; i++) noise(o, t + i * 0.045, 0.02, 3200, 4, 0.12, 'bandpass'); break;
    case 'gun': noise(o, t, 0.25, 2200, 0.8, 0.9); tone(o, t, 0.12, 180, 60, 0.5, 'triangle'); noise(o, t + 0.05, 0.6, 600, 0.5, 0.12); break;
    case 'shotgun': noise(o, t, 0.4, 1400, 0.6, 1.1); tone(o, t, 0.2, 120, 40, 0.7, 'triangle'); break;
    case 'swing': noise(o, t, 0.15, 900, 2, 0.25, 'bandpass'); break;
    case 'hit': noise(o, t, 0.1, 500, 1, 0.5); tone(o, t, 0.08, 140, 70, 0.3); break;
    case 'zap': for (let i = 0; i < 6; i++) noise(o, t + i * 0.03, 0.04, 4200 - i * 300, 6, 0.2, 'bandpass'); tone(o, t, 0.3, 120, 60, 0.12, 'sawtooth'); break;   // 0.59: galvanic crackle
    case 'bugle': [392, 523, 659, 784].forEach((f, i) => tone(o, t + i * 0.16, 0.22, f, f, 0.12, 'square')); break;
    case 'holy': tone(o, t, 0.5, 880, 1320, 0.18); tone(o, t + 0.05, 0.6, 1320, 1760, 0.1); break;
    case 'heal': tone(o, t, 0.6, 660, 990, 0.14); tone(o, t + 0.08, 0.6, 990, 1320, 0.08); break;
    case 'cast': tone(o, t, 0.4, 330, 660, 0.06, 'triangle'); break;
    case 'growl': noise(o, t, 0.4, 300, 4, 0.35, 'bandpass'); tone(o, t, 0.35, 90, 70, 0.25, 'sawtooth'); break;
    case 'wail': tone(o, t, 1.2, 520, 260, 0.12, 'sine'); tone(o, t, 1.2, 530, 255, 0.08, 'sine'); break;
    case 'die': tone(o, t, 0.5, 200, 60, 0.3, 'sawtooth'); break;
    case 'lvl': [523, 659, 784, 1046].forEach((f, i) => tone(master, t + i * 0.12, 0.5, f, 0, 0.18, 'triangle')); break;
    case 'quest': [784, 988, 1175].forEach((f, i) => tone(master, t + i * 0.1, 0.4, f, 0, 0.14, 'triangle')); break;
    case 'click': tone(master, t, 0.05, 1200, 900, 0.05, 'square'); break;
    case 'err': tone(master, t, 0.12, 220, 180, 0.08, 'square'); break;
    case 'coin': tone(master, t, 0.12, 1800, 2400, 0.06); tone(master, t + 0.06, 0.15, 2400, 3000, 0.05); break;
    case 'boom': noise(o, t, 1.2, 300, 0.5, 1.2); tone(o, t, 0.8, 80, 30, 0.8, 'triangle'); break;
    case 'step': noise(o, t, 0.06, 700, 1, 0.05); break;
    case 'sizzle': for (let i = 0; i < 5; i++) noise(o, t + i * 0.09 + Math.random() * 0.05, 0.22, 4200 + Math.random() * 1800, 0.7, 0.05, 'highpass'); break;
    case 'crackle': for (let i = 0; i < 3; i++) noise(o, t + Math.random() * 0.4, 0.04, 1800, 1.5, 0.12, 'bandpass'); break;
    case 'eat': noise(o, t, 0.12, 1200, 2, 0.08, 'bandpass'); noise(o, t + 0.18, 0.1, 1000, 2, 0.06, 'bandpass'); break;
  }
};
return A;
})();
