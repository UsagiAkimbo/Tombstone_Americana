// SUNDOWN REACH - 0.60: how a rider looks, chosen at creation the way World of Warcraft's character creator works.
// - Two bodies, a man and a woman, at heroic scale.
// - Five heritages: European, Native American, Black, Asian and Hispanic. A heritage only picks a starting skin tone,
//   face, hair and eyes; every option stays open to every heritage, as WoW lets any human take any skin colour or face.
// - Skin colour (16 tones), face (7, each a different nose, lips, cheekbones, jaw, brow and eyelids), hair style
//   (11 for men, 11 for women), hair colour (12), facial hair (9 for men), eye colour (8), markings (6) and build
//   (average, heavy or lean).
// A look travels as a short array: [sex, heritage, skin, face, hair, hair colour, beard, eyes, markings, build].
(function (root) {
'use strict';
const D = (typeof require === 'function' && typeof module !== 'undefined') ? require('./data.js') : root.WWD;
if (D.LOOK) return;

const L = D.LOOK = {
  sexes: [{ k: 'm', n: 'Male' }, { k: 'f', n: 'Female' }],
  heritages: [
    { k: 'european', n: 'European', skin: [0, 1, 2, 3, 4], face: [1, 0, 4], hair: { m: [1, 0, 2, 3], f: [0, 1, 5, 7] }, hc: [1, 2, 3, 4, 7, 8], eye: [4, 5, 3, 2, 0] },
    { k: 'native', n: 'Native American', skin: [5, 6, 7, 8, 9, 10], face: [4, 2, 6], hair: { m: [4, 5, 6, 9], f: [1, 2, 3, 0] }, hc: [0, 1], eye: [1, 0, 7] },
    { k: 'black', n: 'Black', skin: [9, 10, 11, 12, 13, 14, 15], face: [2, 5, 6], hair: { m: [0, 7, 8, 1], f: [4, 2, 8, 0] }, hc: [0, 1], eye: [1, 0, 7] },
    { k: 'asian', n: 'Asian', skin: [1, 2, 3, 4, 5, 6], face: [3, 6, 0], hair: { m: [1, 9, 2, 0], f: [0, 1, 3, 7] }, hc: [0, 1], eye: [1, 0, 7] },
    { k: 'hispanic', n: 'Hispanic', skin: [3, 4, 5, 6, 7, 8, 9], face: [5, 4, 1], hair: { m: [1, 2, 3, 4], f: [1, 0, 9, 6] }, hc: [0, 1, 2], eye: [1, 0, 2] },
  ],
  skins: ['#f5d6c6', '#eec4a6', '#e6b896', '#dba680', '#cf9a72', '#c58b62', '#b97c53', '#aa6e48', '#9c613e', '#8c5435', '#7c482e', '#6d3e28', '#5e3423', '#502c1e', '#45251a', '#3b1f16'],
  // each face is a mix of the Blender shape keys
  faces: [
    { noseL: 0.2 },
    { jaw: 0.8, brow: 0.5, noseL: 0.5 },
    { noseW: 0.75, lips: 0.75, cheek: 0.3, jaw: 0.2 },
    { cheek: 0.75, lid: 0.8, noseL: 0.15, brow: 0.1 },
    { noseL: 0.85, cheek: 0.6, jaw: 0.45, brow: 0.35 },
    { lips: 0.5, noseW: 0.45, cheek: 0.5, lid: 0.25 },
    { jaw: 0.35, noseW: 0.3, lid: 0.45, lips: 0.35, cheek: 0.2 },
  ],
  hair: {
    m: ['crop', 'part', 'slick', 'shag', 'long', 'braid', 'braids2', 'afro', 'locs', 'tail', 'bald'],
    f: ['bun', 'longwave', 'braids2', 'braid', 'afro', 'gibson', 'tail', 'bob', 'locs', 'sidebraid', 'cropped'],
  },
  hairNames: { crop: 'Close Crop', part: 'Side Part', slick: 'Slicked Back', shag: 'Shaggy', long: 'Long and Loose', braid: 'Single Braid', braids2: 'Two Braids', afro: 'Full and Round',
    locs: 'Locs', tail: 'Tied Back', bald: 'Shaved', bun: 'Bun', longwave: 'Long Waves', gibson: 'Pinned Up', bob: 'Bob', sidebraid: 'Braid over the Shoulder', cropped: 'Cropped' },
  hairColors: [['Black', '#1c1714'], ['Dark Brown', '#3a2618'], ['Brown', '#5c3a22'], ['Chestnut', '#7a4524'], ['Auburn', '#8a3a20'], ['Red', '#a8472a'],
    ['Ginger', '#c0703a'], ['Dirty Blond', '#a08458'], ['Blond', '#d0b070'], ['Platinum', '#e6dcc0'], ['Grey', '#8c8882'], ['White', '#e8e6e0']],
  beards: { m: ['none', 'stubble', 'mustache', 'handlebar', 'chops', 'full', 'goatee', 'horseshoe', 'long'], f: ['none'] },
  beardNames: { none: 'None', stubble: 'Stubble', mustache: 'Mustache', handlebar: 'Handlebar', chops: 'Mutton Chops', full: 'Full Beard', goatee: 'Goatee', horseshoe: 'Horseshoe', long: 'Long Beard' },
  eyes: [['Brown', '#5a3a22'], ['Dark Brown', '#2e1e14'], ['Hazel', '#7a6a3a'], ['Green', '#4a7a4a'], ['Blue', '#4a7ab0'], ['Grey', '#7a8a96'], ['Amber', '#a8782a'], ['Black', '#141210']],
  marks: { m: ['None', 'Freckles', 'Cheek Scar', 'Brow Scar', 'Weathered', 'Broken Nose'], f: ['None', 'Freckles', 'Beauty Mark', 'Cheek Scar', 'Rouge', 'Weathered'] },
  builds: ['Average', 'Heavy', 'Lean'],
};
// the slots of a look array
L.F = { sex: 0, her: 1, skin: 2, face: 3, hair: 4, hc: 5, beard: 6, eye: 7, mark: 8, build: 9 };
L.count = (sex) => [2, L.heritages.length, L.skins.length, L.faces.length, L.hair[sex].length, L.hairColors.length, L.beards[sex].length, L.eyes.length, L.marks[sex].length, L.builds.length];

// a heritage's own starting look, or one picked at random within it (seed)
D.defaultLook = function (sex, her, seed) {
  sex = sex === 'f' ? 'f' : 'm'; her = Math.max(0, Math.min(L.heritages.length - 1, her | 0));
  const H = L.heritages[her], r = seed == null ? null : D.rng(seed), pick = (a) => r ? a[Math.floor(r() * a.length)] : a[0];
  const beards = L.beards[sex];
  return [sex === 'f' ? 1 : 0, her, pick(H.skin), pick(H.face), pick(H.hair[sex]), pick(H.hc), sex === 'm' && r ? Math.floor(r() * beards.length) : 0, pick(H.eye), r && r() < 0.3 ? 1 + Math.floor(r() * (L.marks[sex].length - 1)) : 0, r ? (r() < 0.2 ? 1 : r() < 0.25 ? 2 : 0) : 0];
};
// keep a look the client sent within the options (anything else falls back to the heritage's own)
D.cleanLook = function (lk) {
  if (!Array.isArray(lk) || lk.length < 10) return null;
  const sex = lk[0] === 1 ? 'f' : 'm', n = L.count(sex), out = [];
  for (let i = 0; i < 10; i++) { const v = Math.floor(+lk[i]); out.push(Number.isFinite(v) && v >= 0 && v < n[i] ? v : 0); }
  if (sex === 'f') out[6] = 0;
  // 0.62 the heritage sets the skin: a tone outside its range goes back to its first
  const H = L.heritages[out[1]]; if (H && !H.skin.includes(out[2])) out[2] = H.skin[0];
  return out;
};
D.lookSex = (lk) => lk && lk[0] === 1 ? 'f' : 'm';

// ---------------- the server: a look chosen at creation, kept on the character, shown to everyone ----------------
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const World = S && S.World;
if (World && !World.prototype._lookNew) {
  World.prototype._lookNew = World.prototype.newChar;
  World.prototype.newChar = function (cls, name, race, side, look) {
    const c = this._lookNew.apply(this, arguments);
    c.look = D.cleanLook(look) || D.defaultLook(this.rand && this.rand() < 0.5 ? 'f' : 'm', Math.floor((this.rand ? this.rand() : Math.random()) * L.heritages.length), Math.floor((this.rand ? this.rand() : Math.random()) * 1e6));
    return c;
  };
}
})(typeof window !== 'undefined' ? window : globalThis);
