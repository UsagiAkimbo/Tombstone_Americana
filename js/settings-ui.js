// SUNDOWN REACH - the Settings window (P): video, sound, interface and key bindings. Everything is kept in this browser.
(function () {
'use strict';
const U = UI;
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = (k, d) => { const v = LS.get(k); return v == null || isNaN(+v) ? d : +v; };

// ---------- interface options, applied at load ----------
U.uiScale = Math.max(0.8, Math.min(1.4, num('sundown.uiscale', 1)));
U.setUiScale = function (v) { U.uiScale = Math.max(0.8, Math.min(1.4, +v || 1)); LS.set('sundown.uiscale', U.uiScale); document.documentElement.style.setProperty('--ui', U.uiScale); };
const FLAGS = { plates: ['sundown.noplates', 'noplates'], ftext: ['sundown.noftext', 'noftext'] };
U.setShow = function (what, on) { const f = FLAGS[what]; if (!f) return; LS.set(f[0], on ? '0' : '1'); document.body.classList.toggle(f[1], !on); };
U.shows = (what) => LS.get(FLAGS[what][0]) !== '1';
function applyAll() { U.setUiScale(U.uiScale); for (const k in FLAGS) U.setShow(k, U.shows(k)); }
if (document.body) applyAll(); else addEventListener('DOMContentLoaded', applyAll);

// ---------- key bindings follow the player's choices ----------
U.keyWin = U.keyWin || {}; U.keyWin.p = 'settings';
U.microExtra = (U.microExtra || []).concat([['settings', 'P', 'Settings']]);
KB.onChange = () => { if (U.rebuildKeys) U.rebuildKeys(); };
let capture = null; // action id waiting for a key
U.capturing = () => !!capture;
addEventListener('keydown', (e) => {
  if (!capture) return;
  e.preventDefault(); e.stopImmediatePropagation();
  const k = e.key.toLowerCase(), id = capture;
  if (k === 'escape') { capture = null; U.settingsMsg = ''; }
  else if (k === 'backspace' || k === 'delete') { capture = null; KB.clear(id); U.settingsMsg = 'Cleared the key for ' + label(id) + '.'; }
  else if (KB.RESERVED[k]) { U.settingsMsg = KB.name(k) + ' is kept for the game. Pick another key, or press Escape.'; }
  else { capture = null; const lost = KB.bind(id, k); U.settingsMsg = label(id) + ' is now on ' + KB.name(k) + '.' + (lost ? ' ' + label(lost) + ' had that key and now has none.' : ''); }
  redraw();
}, true);
addEventListener('keyup', (e) => { if (capture) { e.stopImmediatePropagation(); } }, true);
function label(id) { const a = KB.ACTIONS.find(x => x[0] === id); return a ? a[1] : id; }

let tab = 'video', winO = null;
function redraw() { if (winO && winO.open) render(winO); }
function slider(lab, val, min, max, step, fmt, set) {
  const w = el('label', 'srow', `<span>${lab}</span><input type="range" min="${min}" max="${max}" step="${step}"><b></b>`);
  const i = w.querySelector('input'), b = w.querySelector('b'); i.value = val; b.textContent = fmt(+val);
  i.oninput = () => { b.textContent = fmt(+i.value); set(+i.value); };
  return w;
}
function check(lab, on, set) {
  const w = el('label', 'srow chk', `<input type="checkbox"> <span>${lab}</span>`);
  const i = w.querySelector('input'); i.checked = !!on; i.onchange = () => set(i.checked);
  return w;
}
const pct = (v) => Math.round(v * 100) + '%';
// 0.72: the Weather rows (js/seasons-ui.js owns both settings; these only show and change them)
function weatherRow() {
  const f = document.createDocumentFragment();
  const s = el('label', 'srow wxrow', '<span>Weather</span><select><option value="high">High</option><option value="low">Low</option><option value="off">Off</option></select>');
  const sel = s.querySelector('select');
  const sync = () => { sel.value = GFX.weatherQ || LS.get('sundown.weather') || 'high'; };
  sync();
  sel.onchange = () => { if (GFX.setWeatherQ) GFX.setWeatherQ(sel.value); else { GFX.weatherQ = sel.value; LS.set('sundown.weather', sel.value); } };
  // until the player picks a Weather setting, the Graphics row above changes it too: keep the shown value true
  U.weatherRowSync = () => { if (sel.isConnected) sync(); };
  // photosensitivity: lightning lights the scene far more gently (js/weather-sky.js reads GFX.weatherFlashScale)
  const fl = check('Reduce flashing (softer, dimmer lightning)', GFX.reduceFlash ? GFX.reduceFlash() : LS.get('sundown.wxflash') === '1',
    (on) => { if (GFX.setReduceFlash) GFX.setReduceFlash(on); else { LS.set('sundown.wxflash', on ? '1' : '0'); GFX.weatherFlashScale = on ? 0.35 : 1; } });
  fl.classList.add('wxflash');
  f.append(s, fl);
  return f;
}
function render(o) {
  winO = o; const b = o.body; b.innerHTML = '';
  const tabs = el('div', 'tabs');
  [['video', 'Video'], ['sound', 'Sound'], ['ui', 'Interface'], ['cam', 'Camera'], ['keys', 'Keys']].forEach(([k, t]) => {
    const x = el('button', 'btn' + (tab === k ? '' : ' ghost'), t); x.dataset.tab = k; x.onclick = () => { tab = k; capture = null; U.settingsMsg = ''; render(o); }; tabs.append(x);
  });
  b.append(tabs);
  if (tab === 'video') {
    const s = el('label', 'srow', '<span>Graphics</span><select><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select>');
    const sel = s.querySelector('select'); sel.value = GFX.presetName || 'high'; sel.onchange = () => { GFX.setPreset(sel.value); LS.set('sundown.preset', sel.value); };
    b.append(s,
      slider('Render scale', GFX.rscale || 1, 0.5, 1, 0.05, pct, (v) => GFX.setScale(v)),
      check('Lower resolution by itself when frames run slow', GFX.dynOn !== false, (on) => GFX.setDyn(on)),
      check('Show frame rate (F3)', document.getElementById('fpsbox') && document.getElementById('fpsbox').style.display === 'block', () => U.toggleFps()),
      weatherRow(),
      el('p', 'dim small', 'High has soft sun shadows, all plants and town lights. Medium cuts plant shadows and density. Low turns shadows off. Render scale draws fewer pixels on slower machines, and 100% is sharpest.'),
      el('p', 'dim small wxnote', 'Weather means rain, snow, fog and dust storms, and their sounds. Low draws about a third as many raindrops and snowflakes. Off stops the weather and its sounds, but the seasons\' colours stay.'));
  } else if (tab === 'sound') {
    b.append(slider('Master volume', SFX.vol, 0, 1, 0.05, pct, (v) => SFX.setVol(v)),
      slider('Effects', SFX.fxVol, 0, 1, 0.05, pct, (v) => SFX.setFx(v)),
      slider('Wind and ambience', SFX.ambVol, 0, 1, 0.05, pct, (v) => SFX.setAmb(v)));
  } else if (tab === 'cam') {
    const cfg = C.camCfg, save = () => C.saveCam();
    b.append(slider('Mouse sensitivity', cfg.sens, 0.2, 3, 0.05, pct, (v) => { cfg.sens = v; save(); }),
      check('Invert mouse up and down', cfg.inv, (on) => { cfg.inv = on; save(); }),
      check('Mouse look: moving the mouse turns you and the camera', cfg.look !== false, (on) => { cfg.look = on; save(); if (!on && C.lookRelease) C.lookRelease(); if (C.lookHint) C.lookHint(); }),
      check('Action targeting: in mouse look, an attack with no target takes the enemy nearest the crosshair', cfg.actionTarget !== false, (on) => { cfg.actionTarget = on; save(); }),
      check('Camera swings back behind you when you move (Mouse look off)', cfg.follow, (on) => { cfg.follow = on; save(); }),
      el('p', 'dim small', 'Mouse look: click the world and the mouse turns you and the camera together, with a small crosshair to aim at. Hold the right button to swing the camera round you without turning; let go and it comes back behind you. Left-click targets what the crosshair is on, right-click attacks or talks. Alt frees the cursor for menus and Alt again takes it back (so does a click on the world); opening a window frees it too, and a movement key takes it back once every window is shut. Esc always frees it. W and S run, A and D step to the side, the arrow keys turn, and the wheel zooms, all the way in to first person. With Mouse look off: left-drag looks around you, right-drag turns you and the camera, and holding both buttons runs. Walls and ceilings pull the camera in.'));
  } else if (tab === 'ui') {
    b.append(slider('Interface size', U.uiScale, 0.8, 1.4, 0.05, pct, (v) => U.setUiScale(v)),
      check('Names over heads', U.shows('plates'), (on) => U.setShow('plates', on)),
      check('Floating combat numbers', U.shows('ftext'), (on) => U.setShow('ftext', on)),
      check('Auto loot (take everything when you open a body; Shift + right-click does the opposite)', U.autoLoot ? U.autoLoot() : false, (on) => U.setAutoLoot && U.setAutoLoot(on)),
      el('p', 'dim small', 'Interface size scales the frames, the action bar, the chat and the windows.'));
  } else {
    b.append(el('p', 'dim small', 'Click a key, then press the new one. Backspace clears it and Escape cancels. Arrow keys always move you, and Escape, Enter, Tab and F3 stay as they are.'));
    if (U.settingsMsg) b.append(el('p', 'small g kmsg', esc(U.settingsMsg)));
    let grp = '';
    const tbl = el('table', 'keys binds');
    for (const [id, lab, , g] of KB.ACTIONS) {
      if (g !== grp) { grp = g; tbl.append(el('tr', 'kg', `<td colspan="2">${g}</td>`)); }
      const tr = el('tr', '', `<td>${lab}</td><td></td>`);
      const k = KB.key(id), btn = el('button', 'btn kbtn' + (capture === id ? ' on' : '') + (k ? '' : ' ghost'), capture === id ? 'Press a key…' : esc(KB.name(k)));
      btn.dataset.id = id; btn.onclick = () => { capture = capture === id ? null : id; U.settingsMsg = ''; render(o); };
      tr.lastChild.append(btn); tbl.append(tr);
    }
    b.append(tbl);
    const r = el('button', 'btn wide ghost', 'Put every key back to the start'); r.dataset.a = 'reset';
    r.onclick = () => { capture = null; KB.reset(); U.settingsMsg = 'Every key is back where it started.'; render(o); };
    b.append(r);
  }
}
const prevExtra = U.extraWin;
U.extraWin = function (name) {
  if (prevExtra) prevExtra(name);
  if (name !== 'settings') return;
  U.win('settings', 'Settings', null, (o) => { if (o.shown) return; o.shown = 1; render(o); }, 380);
};
// close stops a capture
const prevToggle = U.toggle;
U.toggle = function (name, force) { const r = prevToggle(name, force); if (name === 'settings' && !U.isOpen('settings')) { capture = null; if (winO) winO.shown = 0; } return r; };
})();
