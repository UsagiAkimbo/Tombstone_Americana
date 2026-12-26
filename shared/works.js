// SUNDOWN REACH - the Brimstone Works: the second dungeon (levels 17 to 20), under the Works door in Brimstone Basin.
// Three bosses: Gutter Jack the Slagmaster, Deacon Ashgrove and the Brimstone Bishop.
(function (root) {
'use strict';
const isNode = typeof require === 'function' && typeof module !== 'undefined';
const S = isNode ? require('./sim.js') : root.WWS;
const C = isNode ? require('./content.js') : root.WWC;
const { World, D, W } = S;
const M = 'works';

// ---------------- the rooms: walkable rectangles [x0, z0, x1, z1] ----------------
W.WORKS = [
  [-12, -10, 12, 12],      // freight yard where the elevator lands
  [-4, -40, 4, -10],       // the intake tunnel
  [-30, -92, 30, -40],     // the Furnace Hall
  [30, -70, 70, -62],      // conveyor gallery
  [70, -100, 112, -34],    // the Ember Chapel
  [86, -140, 96, -100],    // stair down
  [56, -206, 126, -140],   // the Bishop's Sanctum
];
W.ROOMS[M] = W.WORKS;
W.WORKS_START = { x: 0, z: 4 };
W.WORKS_EXIT = { x: 0, z: 9 };
W.WORKS_SPAWNS = [
  ['slagghoul', -16, -56], ['slagghoul', -11, -60], ['slagghoul', 14, -58], ['slagghoul', 19, -54], ['acolyte', 0, -64],
  ['slagmaster', 0, -82],
  ['acolyte', 50, -66],
  ['acolyte', 78, -46], ['slagghoul', 83, -42], ['acolyte', 104, -48], ['slagghoul', 100, -42],
  ['deacon', 91, -84],
  ['forgehound', 70, -152], ['forgehound', 74, -156], ['forgehound', 110, -152], ['forgehound', 106, -156],
  ['bishop', 91, -190],
];
// furnaces, channels of slag and the altar, used by the renderer (kept here so the map and the rules agree)
W.WORKS_FURNACES = [[-24, -50], [-24, -70], [-24, -86], [24, -50], [24, -70], [24, -86]];
W.WORKS_CHANNELS = [[-30, -45, 30, -43], [-30, -89, 30, -87], [56, -168, 126, -166]];

// ---------------- monsters ----------------
Object.assign(D.MOBS, {
  slagghoul: { n: 'Slag Ghoul', kind: 'undead', lvl: [16, 17], model: 'human', col: 0x5a3a2a, hat: 0x2a1a10, lamp: true, hunch: true, elite: true, speed: 0.85, atk: 2.4, social: 14, aggro: 12, dng: true },
  acolyte: { n: 'Ember Acolyte', kind: 'human', lvl: [16, 17], model: 'human', col: 0x4a1410, hat: 0x1a0806, kerchief: 0xff6020, elite: true, ranged: 22, speed: 1.0, atk: 2.6, social: 14, aggro: 13, school: 'shadow', dng: true },
  forgehound: { n: 'Forge Hound', kind: 'beast', lvl: [18, 19], model: 'coyote', col: 0x2a120c, scale: 1.4, elite: true, speed: 1.1, atk: 2.0, social: 14, aggro: 13, dng: true },
  cinderling: { n: 'Cinderling', kind: 'undead', lvl: [18, 18], model: 'wraith', col: 0xd05a18, speed: 0.9, atk: 2.6, social: 0, aggro: 20, ranged: 20, school: 'shadow', dng: true },
  gatehound: { n: 'Hellgate Hound', kind: 'beast', lvl: [19, 19], model: 'coyote', col: 0x4a0e06, scale: 1.1, speed: 1.2, atk: 1.8, social: 0, aggro: 25, dng: true },
  slagmaster: { n: 'Gutter Jack, the Slagmaster', kind: 'undead', lvl: [18, 18], model: 'human', col: 0x6a4a30, hat: 0x2a1a10, lamp: true, elite: true, boss: true, scale: 2.0, speed: 0.85, atk: 2.6, social: 0, aggro: 18, dng: true, hpMul: 18 },
  deacon: { n: 'Deacon Ashgrove', kind: 'human', lvl: [19, 19], model: 'human', col: 0x2a0a08, hat: 0x0e0404, kerchief: 0xff8030, elite: true, boss: true, scale: 1.7, ranged: 20, speed: 0.9, atk: 2.4, social: 0, aggro: 20, school: 'shadow', dng: true, hpMul: 18 },
  bishop: { n: 'The Brimstone Bishop', kind: 'human', lvl: [20, 20], model: 'human', col: 0x8a1a0a, hat: 0xd0a040, kerchief: 0xffc040, elite: true, boss: true, scale: 2.3, speed: 0.9, atk: 2.6, social: 0, aggro: 22, school: 'shadow', dng: true, hpMul: 26 },
});

// ---------------- the dungeon ----------------
D.DUNGEONS.works = { n: 'The Brimstone Works', map: M, zone: 'basin', door: W.WORKS_DOOR, start: W.WORKS_START, exit: W.WORKS_EXIT, exitName: 'Freight Elevator', exitTitle: 'Back up to the basin',
  spawns: W.WORKS_SPAWNS, min: 15, lo: 17, hi: 20, last: 'bishop',
  blurb: 'The cult\'s refinery under Brimstone Basin. Three bosses: Gutter Jack the Slagmaster, Deacon Ashgrove and the Brimstone Bishop.' };

// ---------------- quests (given in Cinder Gap) ----------------
const atDoor = { x: W.WORKS_DOOR.x, z: W.WORKS_DOOR.z, map: 'basin' };
Object.assign(D.QUESTS, {
  furnace: { n: 'Bank the Furnaces', giver: 'hollis', lvl: 17, req: [], at: atDoor,
    text: 'The Ashfall cult runs the old refinery under the Works door, and their furnaces are what keeps the basin choking. Take a posse down there. The man stoking them is Gutter Jack. He used to be a foreman. Now he\'s mostly slag. Put him out, and the preacher who blesses the fires with him.',
    obj: [{ k: 'kill', mobs: ['slagmaster'], n: 1, d: 'Gutter Jack slain' }, { k: 'kill', mobs: ['deacon'], n: 1, d: 'Deacon Ashgrove slain' }], xp: 9000, money: 2400, gear: null, gq: 3,
    done: 'The vents on the ridge are already running thin. I\'ll write the railroad. They won\'t believe me.' },
  bishop: { n: 'The Brimstone Bishop', giver: 'amaranth', lvl: 18, req: ['furnace'], at: atDoor,
    text: 'Everything the cult does goes up to one man: the Bishop. He drinks brimstone and breathes it back out, and the cult swears he opened a door under the Works that goes somewhere hotter. I don\'t care where it goes. Close it, and bring him down.',
    obj: [{ k: 'kill', mobs: ['bishop'], n: 1, d: 'The Brimstone Bishop slain' }], xp: 12000, money: 4000, gear: 'chest', gq: 3,
    done: 'Then it\'s done. I\'ll sleep tonight for the first time since I came to this basin. You should too.' },
});
D.WORKS_QUESTS = ['furnace', 'bishop'];
D.QUEST_ORDER.push(...D.WORKS_QUESTS);

// ---------------- boss fights ----------------
function say(w, e, txt) { w.ev({ e: 'say', s: e.id, n: e.name, txt, map: e.map, inst: e.inst, x: e.x, z: e.z }); }
function adds(w, e, ty, n, rad) {
  const pl = C.partyIn(w, e), out = [];
  for (let i = 0; i < n; i++) {
    const a = i * (6.28 / n) + w.rand(), m = w.spawnMob(ty, e.map, e.inst, e.x + Math.cos(a) * rad, e.z + Math.sin(a) * rad);
    if (!W.inRooms(m.map, m.x, m.z, 0.5)) { m.x = e.x; m.z = e.z; m.y = W.heightAt(m.map, m.x, m.z); }
    const t = pl[i % Math.max(1, pl.length)]; if (t) { m.threat.set(t.id, 5); m.inCombat = true; m.tag = e.tag; }
    m.summoner = e.id; out.push(m);
  }
  return out;
}
// a telegraphed blast at (x, z): a warning ring, then damage to every rider still inside
function blast(w, e, x, z, r, delay, frac, then) {
  const map = e.map, inst = e.inst;
  w.ev({ e: 'tg', x, z, r, dur: delay, map, inst });
  C.later(w, delay, () => {
    if (!w.ents.has(e.id) || e.dead) return;
    w.ev({ e: 'boom', x, y: W.heightAt(map, x, z), z, r, map, inst });
    for (const o of w.ents.values()) if (o.kind === 'player' && !o.dead && o.map === map && o.inst === inst && Math.hypot(o.x - x, o.z - z) < r) w.damage(e, o, o.mhp * frac, 'shadow', 'blast');
    if (then) then();
  });
}
World.bossHooks.push(function (w, e, tgt, dt) {
  if (!e.def.boss || e.map !== M) return false;
  if (e.ty === 'slagmaster') {
    // pours slag under a rider; the pool burns for a while after it lands
    if ((e.slagT = (e.slagT === undefined ? 5 : e.slagT) - dt) <= 0) {
      e.slagT = e.enrage ? 5 : 8;
      const pl = C.partyIn(w, e, 45); const v = pl[Math.floor(w.rand() * pl.length)];
      if (v) {
        const x = v.x, z = v.z;
        say(w, e, 'Mind the pour!');
        blast(w, e, x, z, 5, 2, 0.3, () => {
          w.pools = w.pools || []; w.pools.push({ x, z, r: 4.5, until: w.t + 16, map: e.map, inst: e.inst, src: e.id });
          w.ev({ e: 'pool', x, z, r: 4.5, dur: 16, map: e.map, inst: e.inst });
        });
      }
    }
    // stokes the furnace once at half health: swings faster for the rest of the fight
    if (!e.stoked && e.hp / e.mhp < 0.5) { e.stoked = true; e.enrage = true; say(w, e, 'Stoke it! STOKE IT!'); w.ev({ e: 'msg', txt: 'Gutter Jack stokes the furnace and swings faster.', k: 'err', map: e.map, inst: e.inst }); }
  } else if (e.ty === 'deacon') {
    // calls cinderlings that feed him their fire while they live
    if ((e.riteT = (e.riteT === undefined ? 6 : e.riteT) - dt) <= 0) {
      e.riteT = 20;
      say(w, e, 'Rise, little flames. Feed your deacon.');
      adds(w, e, 'cinderling', 2, 8);
    }
    if ((e.feedT = (e.feedT || 2) - dt) <= 0) {
      e.feedT = 2;
      for (const m of w.ents.values()) if (m.kind === 'mob' && !m.dead && m.ty === 'cinderling' && m.summoner === e.id && m.inst === e.inst) {
        w.heal(m, e, e.mhp * 0.025, 'feed', true);
        w.ev({ e: 'fire', s: m.id, t: e.id, ab: 'feed', map: m.map, inst: m.inst, x: m.x, z: m.z });
      }
    }
    // brands a rider with ash: a long shadow burn
    if ((e.brandT = (e.brandT === undefined ? 4 : e.brandT) - dt) <= 0) {
      e.brandT = 9;
      const pl = C.partyIn(w, e, 40); const v = pl[Math.floor(w.rand() * pl.length)];
      if (v) { v.auras = v.auras.filter(a => a.id !== 'brand'); v.auras.push({ id: 'brand', name: 'Brand of Ash', kind: 'dot', t: 10, dur: 10, v: 6 + e.lvl, every: 2, next: 2, ab: 'brand', src: e.id, school: 'shadow' }); w.msg(v.id, 'Deacon Ashgrove brands you with ash!', 'err'); }
    }
  } else if (e.ty === 'bishop') {
    // rains hellfire under every rider at once
    if ((e.rainT = (e.rainT === undefined ? 7 : e.rainT) - dt) <= 0) {
      e.rainT = e.enrage ? 8 : 11;
      say(w, e, 'Burn, and be clean.');
      for (const v of C.partyIn(w, e, 50)) blast(w, e, v.x, v.z, 4.5, 2.4, 0.3);
    }
    // opens the hellgate twice: hounds come through
    const hpF = e.hp / e.mhp;
    for (const [k, at] of [['gate1', 0.7], ['gate2', 0.35]]) if (!e[k] && hpF < at) {
      e[k] = true;
      say(w, e, 'The gate is open. Come, my hounds.');
      w.ev({ e: 'msg', txt: 'The Bishop opens the Hellgate. Hounds pour through.', k: 'err', map: e.map, inst: e.inst });
      adds(w, e, 'gatehound', 3, 10);
    }
  }
  return false; // default attacks still run
});
// slag pools burn whoever stands in them; they cool and vanish when their time is up or Jack dies
World.tickHooks.push(function (w, dt) {
  if (!w.pools || !w.pools.length) return;
  w.poolT = (w.poolT || 0) - dt; if (w.poolT > 0) return; w.poolT = 1;
  w.pools = w.pools.filter(p => { const s = w.ents.get(p.src); return p.until > w.t && s && !s.dead && w.insts.has(p.inst); });
  for (const p of w.pools) { const s = w.ents.get(p.src); for (const o of w.ents.values()) if (o.kind === 'player' && !o.dead && o.map === p.map && o.inst === p.inst && Math.hypot(o.x - p.x, o.z - p.z) < p.r) w.damage(s, o, o.mhp * 0.06, 'shadow', 'slag', true); }
});
World.killHooks.push(function (w, m) {
  if (m.map !== M) return;
  const clear = (ty) => { for (const e of w.ents.values()) if (e.inst === m.inst && e.kind === 'mob' && !e.dead && e.ty === ty) e.hp = 0; };
  if (m.ty === 'slagmaster') { w.ev({ e: 'msg', txt: 'Gutter Jack topples into his own slag. The Furnace Hall goes dark.', k: 'quest', map: m.map, inst: m.inst }); w.pools = (w.pools || []).filter(p => p.src !== m.id); }
  if (m.ty === 'deacon') { w.ev({ e: 'msg', txt: 'Deacon Ashgrove falls, and his little flames gutter out.', k: 'quest', map: m.map, inst: m.inst }); clear('cinderling'); }
  if (m.ty === 'bishop') { w.ev({ e: 'msg', txt: 'The Brimstone Bishop is dead. The Hellgate grinds shut.', k: 'quest', map: m.map, inst: m.inst }); clear('gatehound'); }
});

// ---------------- deeds ----------------
if (D.EXPLORE) D.EXPLORE.push(['The Brimstone Works', 0, 0, 0, M]);
if (D.ACH_BY) {
  const add = (a) => { const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  add(['slagmaster', 4, 'Banked Fires', 'Kill Gutter Jack, the Slagmaster, in the Brimstone Works.', 15, 1, 'kill:slagmaster']);
  add(['deacon', 4, 'Defrocked', 'Kill Deacon Ashgrove in the Brimstone Works.', 15, 1, 'kill:deacon']);
  add(['bishop', 4, 'The Gate Is Shut', 'Kill the Brimstone Bishop in the Brimstone Works.', 25, 1, 'kill:bishop']);
  add(['qworks', 1, 'Into the Fire', 'Complete both Brimstone Works quests.', 15, 1, ch => D.WORKS_QUESTS.every(id => ch.qdone && ch.qdone[id]) ? 1 : 0]);
  add(['finder', 4, 'Strangers in the Saddle', 'Finish a dungeon with a posse from the Dungeon Finder.', 10, 1, 'finder:*']);
}
// a finder clear counts toward the deed
World.killHooks.push(function (w, m) {
  const inst = m.inst && w.insts.get(m.inst); if (!inst || !inst.finder || !World.fire) return;
  const d = D.DUNGEONS[inst.dun]; if (!d || m.ty !== d.last) return;
  for (const e of w.ents.values()) if (e.kind === 'player' && !e.bot && e.inst === m.inst) World.fire(w, e, 'finder', inst.dun);
});

const X = { };
if (typeof module !== 'undefined' && module.exports) module.exports = X; else root.WWWORKS = X;
})(typeof self !== 'undefined' ? self : this);
