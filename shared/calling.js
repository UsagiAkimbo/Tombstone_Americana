// SUNDOWN REACH - Calling trainers. Each Calling has a trainer in Saltlick, and a mentor in Cinder Gap trains every
// Calling. A Calling's first abilities come with it; every later one unlocks at its level and is then learned from a
// trainer for a fee. Characters made before 0.22 keep every ability their level already gave them.
// Authoritative, like the rest of shared/.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D, W } = S;
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
const d2 = (a, b) => { const dx = a.x - b.x, dz = a.z - b.z; return dx * dx + dz * dz; };
const REACH = 12;

// ---------------- the trainers ----------------
// calling: the Calling a trainer teaches ('*' = every Calling)
D.CALLING_TRAINERS = [
  { id: 'tr_warden', calling: 'warden', n: 'Sergeant Bram Holt', t: 'Warden Trainer', x: 1, z: 90, ry: 0, col: 0x6a5a48, hat: 0x8a8a90, plate: true, weapon: 'shotgun',
    hello: 'Stand up straight. A Warden is the wall everybody else hides behind, so I teach you to be a good wall.' },
  { id: 'tr_gunslinger', sex: 'f', calling: 'gunslinger', n: 'Della Quick', t: 'Gunslinger Trainer', x: -18, z: 90, ry: 0, col: 0x8a6a42, hat: 0x2a2a2a, weapon: 'gun',
    hello: 'Faster is good. Faster and right is better. Show me your draw.' },
  { id: 'tr_lamplighter', sex: 'f', calling: 'lamplighter', n: 'Sister Prudence Gale', t: 'Lamplighter Trainer', x: -41, z: 111, ry: Math.PI, col: 0x3a4a6a, hat: null, lamp: true,
    hello: 'The lamp keeps the dark honest. Come, I will show you how to make it burn brighter.' },
  { id: 'tr_hexer', sex: 'f', calling: 'hexer', n: 'Mother Corvina', t: 'Hexer Trainer', x: -57, z: 95, ry: Math.PI / 2, col: 0x2e2238, hat: null, hex: true,
    hello: 'The graveyard is quiet company, and the dead keep good secrets. Sit, little crow. We have curses to learn.' },
  { id: 'tr_drifter', calling: 'drifter', n: 'Kit Lasko', t: 'Drifter Trainer', x: 29, z: 112, ry: Math.PI, col: 0x5a6a3a, hat: 0x6a4a2a, weapon: 'knife',
    hello: 'Nobody sees a Drifter coming. That is the whole lesson. The rest is knives.' },
  { id: 'tr_mentor', calling: '*', map: 'basin', n: 'Abner Vail', t: 'Mentor of Every Calling', x: 30, z: 162, ry: 0, col: 0x4a3a2e, hat: 0x2a2018, lvl: 20,
    hello: 'I have taught Wardens and Hexers alike, and buried a few of each. Whatever your Calling, I can show you the next step.' },
];
for (const T of D.CALLING_TRAINERS) W.NPCS.push(T);
D.CALLING_TRAINER_BY = {}; for (const T of D.CALLING_TRAINERS) D.CALLING_TRAINER_BY[T.id] = T;
D.trainerFor = (cls) => D.CALLING_TRAINERS.find(T => T.calling === cls);

// the fee for an ability that unlocks at level L
D.trainCost = (L) => Math.max(10, Math.round(10 * Math.pow(L, 1.6) / 5) * 5);
// abilities a Calling starts with (no training needed)
D.startAbility = (ab) => { const A = D.ABILITIES[ab]; return !!A && !!A.cls && A.lvl <= 1; };
D.trainable = (ab) => { const A = D.ABILITIES[ab]; return !!A && !!A.cls && A.lvl > 1; };

// ch.known: trained ability ids. Missing on characters made before 0.22: they keep everything their level gave them.
function ensureKnown(ch) {
  const list = D.CLASS_ABILITIES[ch.cls] || [];
  if (!Array.isArray(ch.known)) ch.known = list.filter(ab => D.trainable(ab) && D.ABILITIES[ab].lvl <= ch.lvl);
  else ch.known = ch.known.filter((ab, i, a) => typeof ab === 'string' && list.includes(ab) && D.trainable(ab) && a.indexOf(ab) === i);
  return ch.known;
}
D.knows = (ch, ab) => D.startAbility(ab) || (Array.isArray(ch.known) && ch.known.includes(ab));

// new characters start with nothing trained
const baseNewChar = World.prototype.newChar;
World.prototype.newChar = function (cls, name, race) { const c = baseNewChar.call(this, cls, name, race); c.known = []; return c; };
const baseAdd = World.prototype.addPlayer;
World.prototype.addPlayer = function (ch, opts) { ensureKnown(ch); return baseAdd.call(this, ch, opts); };

// a player can only use what they've trained (bots and posse hands know their whole kit)
const baseCanUse = World.prototype.canUse;
World.prototype.canUse = function (e, ab, tgtId, quiet) {
  const A = D.ABILITIES[ab];
  if (A && e.kind === 'player' && !e.bot && !e.ai && e.ch && A.cls === e.cls && D.trainable(ab) && A.lvl <= e.lvl && !D.knows(e.ch, ab)) {
    if (!quiet) { const T = D.trainerFor(e.cls); this.msg(e.id, 'You haven\'t trained ' + A.name + ' yet. ' + (T ? T.n + ' in Saltlick' : 'A trainer') + ' can teach it.', 'err'); }
    return false;
  }
  return baseCanUse.call(this, e, ab, tgtId, quiet);
};

function trainerNear(w, p) {
  for (const e of w.npcsAt(p)) if (e.kind === 'npc' && own(D.CALLING_TRAINER_BY, e.ty) && e.map === p.map && e.inst === p.inst && d2(e, p) < REACH * REACH) {
    const T = D.CALLING_TRAINER_BY[e.ty]; if (T.calling === '*' || T.calling === p.cls) return T;
  }
  return null;
}

// ---------------- commands ----------------
const CMD = World.commands = World.commands || {};
CMD.trainCalling = function (w, p, m) {
  if (p.dead || !p.ch || !own(D.ABILITIES, m.ab)) return;
  const A = D.ABILITIES[m.ab], ch = p.ch; ensureKnown(ch);
  if (A.cls !== p.cls || !D.trainable(m.ab)) return;
  const T = trainerNear(w, p); if (!T) return w.msg(p.id, 'You need a ' + D.CLASSES[p.cls].name + ' trainer for that.', 'err');
  if (D.knows(ch, m.ab)) return;
  if (A.lvl > ch.lvl) return w.msg(p.id, A.name + ' can be learned at level ' + A.lvl + '.', 'err');
  const cost = D.trainCost(A.lvl);
  if (ch.money < cost) return w.msg(p.id, 'Training ' + A.name + ' costs ' + D.money(cost) + '.', 'err');
  ch.money -= cost; ch.known.push(m.ab);
  w.msg(p.id, 'You learned ' + A.name + '. It is on your action bar.', 'lvl');
  w.ev({ e: 'trained', to: p.id, ab: m.ab });
  if (World.fire) World.fire(w, p, 'train', m.ab);
};
// train everything you can afford, cheapest first
CMD.trainAll = function (w, p) {
  if (p.dead || !p.ch || !trainerNear(w, p)) return;
  const ch = p.ch; ensureKnown(ch);
  const todo = (D.CLASS_ABILITIES[p.cls] || []).filter(ab => D.trainable(ab) && !D.knows(ch, ab) && D.ABILITIES[ab].lvl <= ch.lvl).sort((a, b) => D.ABILITIES[a].lvl - D.ABILITIES[b].lvl);
  for (const ab of todo) { if (ch.money < D.trainCost(D.ABILITIES[ab].lvl)) break; CMD.trainCalling(w, p, { ab }); }
};

World.meHooks = World.meHooks || [];
World.meHooks.push(function (w, p, me) { if (p.ch) me.kn = ensureKnown(p.ch); });

const CL = { ensureKnown, trainerNear };
if (typeof module !== 'undefined' && module.exports) module.exports = CL; else root.WWCL = CL;
})(typeof self !== 'undefined' ? self : this);
