// SUNDOWN REACH - key bindings. Every action has a default key; players can move any action to another key.
// The game's input code is written against the default keys, so a pressed key is translated back to the
// default key of the action it is bound to. A default key that no action uses any more does nothing.
'use strict';
const KB = (() => {
const K = {};
// [id, label, default key, group]
K.ACTIONS = [
  ['fwd', 'Run forward', 'w', 'Movement'], ['back', 'Run back', 's', 'Movement'],
  ['left', 'Step left', 'a', 'Movement'], ['right', 'Step right', 'd', 'Movement'],   // 0.72.2: A and D strafe; the arrow keys turn
  ['strafel', 'Strafe left', 'q', 'Movement'], ['strafer', 'Strafe right', 'e', 'Movement'],
  ['jump', 'Jump', ' ', 'Movement'], ['mount', 'Saddle up or climb down', 'z', 'Movement'],
  ['interact', 'Talk to the nearest person', 'f', 'Movement'],
  ['fish', 'Cast a line or reel in', 'r', 'Movement'],
  ['s1', 'Action slot 1', '1', 'Action bar'], ['s2', 'Action slot 2', '2', 'Action bar'], ['s3', 'Action slot 3', '3', 'Action bar'],
  ['s4', 'Action slot 4', '4', 'Action bar'], ['s5', 'Action slot 5', '5', 'Action bar'], ['s6', 'Action slot 6', '6', 'Action bar'],
  ['s7', 'Action slot 7', '7', 'Action bar'], ['s8', 'Action slot 8', '8', 'Action bar'], ['s9', 'Action slot 9', '9', 'Action bar'],
  ['s10', 'Action slot 10', '0', 'Action bar'],
  ['char', 'Character', 'c', 'Windows'], ['bags', 'Bags', 'b', 'Windows'], ['talents', 'Talents', 'n', 'Windows'],
  ['quests', 'Quest log', 'l', 'Windows'], ['map', 'Map', 'm', 'Windows'], ['group', 'Group', 'g', 'Windows'],
  ['craft', 'Professions', 'k', 'Windows'], ['cook', 'Cooking', 'v', 'Windows'], ['rep', 'Reputation', 'u', 'Windows'], ['social', 'Social', 'o', 'Windows'],
  ['pvp', 'Gallows Flats', 'j', 'Windows'], ['ach', 'Achievements', 'y', 'Windows'], ['journal', 'Frontier Journal', 't', 'Windows'], ['codex', 'Item Codex', 'x', 'Windows'], ['finder', 'Dungeon Finder', 'i', 'Windows'],
  ['settings', 'Settings', 'p', 'Windows'], ['help', 'Controls', 'h', 'Windows'], ['slash', 'Start a chat command', '/', 'Windows'],
];
K.DEF = {}; K.BY = {};
for (const a of K.ACTIONS) { K.DEF[a[0]] = a[2]; K.BY[a[2]] = a[0]; }
// keys the game keeps for itself
K.RESERVED = { escape: 1, enter: 1, tab: 1, f3: 1, shift: 1, control: 1, alt: 1, meta: 1, capslock: 1, contextmenu: 1, os: 1, dead: 1, unidentified: 1, process: 1 };
const STORE = 'sundown.keys.v1';
let binds = {}, rev = {};
function rebuild() {
  rev = {};
  for (const a of K.ACTIONS) { const k = K.key(a[0]); if (k) rev[k] = a[2]; }
}
K.key = (id) => (id in binds ? binds[id] : K.DEF[id]) || '';
K.load = function () {
  binds = {};
  try { const s = JSON.parse((window.LS && LS.get(STORE)) || '{}'); for (const id in s) if (id in K.DEF && typeof s[id] === 'string' && s[id].length <= 12 && !K.RESERVED[s[id]]) binds[id] = s[id]; } catch (e) { binds = {}; }
  rebuild();
};
function save() { if (window.LS) LS.set(STORE, JSON.stringify(binds)); rebuild(); if (K.onChange) K.onChange(); }
// bind an action to a key; whatever action had that key loses it. Returns the id that lost it, if any.
K.bind = function (id, key) {
  if (!(id in K.DEF)) return null;
  key = String(key || '').toLowerCase(); if (key === 'spacebar') key = ' ';
  if (K.RESERVED[key]) return null;
  let lost = null;
  if (key) for (const a of K.ACTIONS) if (a[0] !== id && K.key(a[0]) === key) { binds[a[0]] = ''; lost = a[0]; }
  binds[id] = key;
  for (const a of K.ACTIONS) if (binds[a[0]] === K.DEF[a[0]]) delete binds[a[0]];
  save(); return lost;
};
K.clear = (id) => { if (id in K.DEF) { binds[id] = ''; save(); } };
K.reset = () => { binds = {}; save(); };
K.changed = () => Object.keys(binds).length;
// pressed key -> the default key the game's input code knows
K.tr = function (k) {
  if (k in rev) return rev[k];
  if (k in K.BY) return '\u0001' + k; // a default key that its action no longer uses
  return k;
};
K.name = function (k) {
  if (!k) return '—';
  if (k === ' ') return 'Space';
  if (k.startsWith('arrow')) return { arrowup: '↑', arrowdown: '↓', arrowleft: '←', arrowright: '→' }[k] || k;
  return k.length === 1 ? k.toUpperCase() : k.charAt(0).toUpperCase() + k.slice(1);
};
// label for the key now doing the job of a default key, e.g. show('c') -> 'X' after Character moved to X
K.show = function (defKey) { const id = K.BY[String(defKey).toLowerCase()]; return id ? K.name(K.key(id)) : defKey; };
K.load();
if (typeof module !== 'undefined') module.exports = K;
if (typeof window !== 'undefined') window.KB = K;
return K;
})();
