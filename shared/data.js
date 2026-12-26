// SUNDOWN REACH - game data shared by the page and the server. Original setting: the frontier town of
// Saltlick, the Coldvein Mine and the haunted badlands called the Scorch.
(function (root) {
'use strict';
const D = {};
D.VERSION = '0.72';
// rare creatures (0.39): one of a kind, a silver mark on the nameplate, a long respawn so finding one is an event
D.RARE_RESPAWN = 900;
// how much each aura changes run speed (the page predicts movement with this; the host checks it through aura mods)
D.AURA_SPEED = { dustoff: 0.6, slow: -0.5, web: -0.5, wither: -0.4, dustdevil: 0.5, quake: -0.4, vanish: 0.3, cinders: -0.3 };
D.MAXLVL = 60;   // 0.66: Black Noon Rising raises the cap from 20 to 60
D.XPNEXT = [0, 400, 900, 1500, 2200, 3000, 3900, 4900, 6000, 7200, 8600, 10200, 12000, 14000, 16200, 18600, 21200, 24000, 27000, 30200, 0]; // xp to go from level i to i+1
// 0.66: levels 20 to 59 keep the old curve's feel: a level costs a few more kills each time, about 105 kills at 20 and 180 at 59
for (let l = 20; l < 60; l++) D.XPNEXT[l] = Math.round((20 + l * 14) * (105 + (l - 19) * 1.9) / 100) * 100;
D.XPNEXT[60] = 0;
D.GCD = 1.2;
D.RUN = 7.2; // run speed, units per second

// ---------------- classes ----------------
D.CLASSES = {
  warden: { name: 'Warden', role: 'tank', color: '#c8843a', rtype: 'fury', rname: 'Fury', rmax: 100,
    hp: 130, hpL: 24, armor: 40, armorL: 14, main: 'might', weapon: { min: 7, max: 11, spd: 2.4, range: 4.5, L: 2.6 },
    desc: 'Scattergun and steel plate. Holds the line, takes the hits and keeps the dead off everyone else.' },
  gunslinger: { name: 'Gunslinger', role: 'dps', color: '#e0c35a', rtype: 'focus', rname: 'Focus', rmax: 100,
    hp: 100, hpL: 17, armor: 22, armorL: 7, main: 'might', weapon: { min: 6, max: 9, spd: 1.8, range: 28, L: 2.2 },
    desc: 'Twin revolvers and a cold eye. The most damage in the Reach, from thirty paces.' },
  lamplighter: { name: 'Lamplighter', role: 'healer', color: '#7fd6ff', rtype: 'oil', rname: 'Lamp Oil', rmax: 100,
    hp: 95, hpL: 16, armor: 16, armorL: 6, main: 'spirit', weapon: { min: 4, max: 7, spd: 2.0, range: 24, L: 1.6 },
    desc: 'Carries a lantern lit from the first sunrise. Mends the living and burns the restless dead.' },
  hexer: { name: 'Hexer', role: 'dps', color: '#9b6cd8', rtype: 'oil', rname: 'Ink', rmax: 100, school: 'shadow', rcol: '#7a44c8',
    hp: 92, hpL: 15, armor: 15, armorL: 5, main: 'spirit', weapon: { min: 4, max: 7, spd: 2.0, range: 26, L: 1.6 },
    desc: 'Writes curses in grave ink. Rots foes from a distance, drinks their strength and hides behind bone wards.' },
  drifter: { name: 'Drifter', role: 'dps', color: '#6fbf73', rtype: 'focus', rname: 'Nerve', rmax: 100, melee: true,
    hp: 108, hpL: 18, armor: 26, armorL: 9, main: 'might', weapon: { min: 5, max: 8, spd: 1.6, range: 4.5, L: 2.2 },
    desc: 'Bowie knife and tomahawk. Closes the gap fast, opens wounds and slips away before the blow lands.' },
  // 0.59: Callings gated to a side (Union vs Confederacy, Sundown Reach's Alliance and Horde). Every other Calling is open to both.
  usoldier: { name: 'Union Soldier', role: 'dps', color: '#5a7ae0', rtype: 'focus', rname: 'Powder', rmax: 100, side: 'union',
    hp: 112, hpL: 19, armor: 30, armorL: 10, main: 'might', weapon: { min: 7, max: 10, spd: 2.2, range: 28, L: 2.3 },
    desc: 'Blue sack coat, a Springfield rifle-musket and a bayonet. Fires by the volley, holds ground by the book and charges when the bugle says.' },
  csoldier: { name: 'Confederate Soldier', role: 'dps', color: '#b0a890', rtype: 'focus', rname: 'Powder', rmax: 100, side: 'confed',
    hp: 112, hpL: 19, armor: 30, armorL: 10, main: 'might', weapon: { min: 7, max: 10, spd: 2.2, range: 28, L: 2.3 },
    desc: 'Butternut and gray, an Enfield rifle-musket and a bayonet. Marches light, shoots straight and charges screaming.' },
  madsci: { name: 'Mad Scientist', role: 'healer', color: '#6ee0c8', rtype: 'oil', rname: 'Charge', rmax: 100, school: 'shock', rcol: '#60d8ff', side: 'union',
    hp: 95, hpL: 16, armor: 16, armorL: 6, main: 'spirit', weapon: { min: 4, max: 7, spd: 2.0, range: 24, L: 1.6 },
    desc: 'Goggles, a galvanic rod and a satchel of ghost-rock tonics. Jolts the wounded back to their feet and the dead back into the ground.' },
};
D.CLASSES.lamplighter.side = 'confed';
// the two sides. Personages come from either; only the Callings above are gated.
D.SIDES = {
  union: { n: 'Union', long: 'the United States', col: '#5a7ae0', flag: 'Stars and Stripes', capital: 'washington', start: 'gettysburg', soldier: 'usoldier' },
  confed: { n: 'Confederacy', long: 'the Confederate States', col: '#c8b490', flag: 'Stars and Bars', capital: 'richmond', start: 'wilderness', soldier: 'csoldier' },
};
// what the hired-gun brains use for each healer and each Soldier
D.HEAL_KIT = { lamplighter: { big: 'dawn', aoe: 'halo', shield: 'ward', heal: 'mend', hot: 'kindle' }, madsci: { big: 'ms_jolt', aoe: 'ms_coil', shield: 'ms_leyden', heal: 'ms_tonic', hot: 'ms_galvanize' } };
D.SOLDIER_KIT = { usoldier: { volley: 'us_volley', bay: 'us_bayonet', can: 'us_canister', dig: 'us_entrench', uniq: 'us_hymn', charge: 'us_charge', heavy: 'us_minie' },
  csoldier: { volley: 'cs_volley', bay: 'cs_bayonet', can: 'cs_grape', dig: 'cs_stonewall', uniq: 'cs_yell', charge: 'cs_charge', heavy: 'cs_whitworth' } };
D.sideOk = (cls, side) => { const C = D.CLASSES[cls]; return !!C && (!C.side || C.side === side); };
// how far a bot stands from its target, and whether a class fights up close
D.CLASSES.warden.melee = true;
for (const k in D.CLASSES) D.CLASSES[k].brange = D.CLASSES[k].melee ? 3.2 : D.CLASSES[k].main === 'spirit' ? 24 : 22;
D.CLASS_LIST = Object.keys(D.CLASSES);

// Personages of the Reach (what you were before you came out here): a small passive (talent-style mods) and a
// personage ability on key 9. Looks come from js/gfx.js (hat, badge, mask...); skin tone comes from the character.
D.RACES = {
  cityslicker: { name: 'City Slicker', scale: 1, m: { critAdd: 0.02, costPct: -0.04 }, ab: 'fasttalk', look: 'bowler',
    desc: 'Came out on the train from back East with a good suit and a better line. Talks fast, spends other people\'s money.', perk: '+2% critical chance, abilities cost 4% less.' },
  administrator: { name: 'Administrator', scale: 1, m: { healPct: 0.04, regenRes: 0.05 }, ab: 'requisition', look: 'tophat',
    desc: 'Sent by the territorial office to keep the ledgers straight. Paperwork is a weapon if you file it right.', perk: '+4% healing done, +5% resource regeneration.' },
  settler: { name: 'Settler', scale: 1, m: { hpPct: 0.03, healTaken: 0.05 }, ab: 'stubborn', look: 'straw',
    desc: 'Homesteaders who stayed when the sky went red. Stubborn as fence posts.', perk: '+3% health, +5% healing received.' },
  frontiersman: { name: 'Frontiersman', scale: 0.97, m: { speedPct: 0.05, critAdd: 0.01 }, ab: 'dustdevil', look: 'furcap',
    desc: 'Trappers and scouts who knew the flats before there were towns on them. Lean, quick and hard to pin down.', perk: '+5% run speed, +1% critical chance.' },
  outlaw: { name: 'Outlaw', scale: 1, m: { dmgPct: 0.03 }, ab: 'desperado', look: 'mask',
    desc: 'Wanted in three territories and proud of the poster. Hits first and asks nothing.', perk: '+3% damage.' },
  lawman: { name: 'Lawman', scale: 1.04, m: { armorPct: 0.06, hpPct: 0.02 }, ab: 'tinstar', look: 'star',
    desc: 'A tin star and a long memory. Stands in the street when everyone else is behind the windows.', perk: '+6% armor, +2% health.' },
};
// characters made before 0.21 keep their bonuses under the new names
D.RACE_ALIAS = { dustborn: 'frontiersman', ashen: 'administrator', ironjack: 'lawman' };
D.raceKey = function (k) { const own = (o) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k); return own(D.RACES) ? k : own(D.RACE_ALIAS) ? D.RACE_ALIAS[k] : 'settler'; };
D.RACE_LIST = Object.keys(D.RACES);
// 0.34: townsfolk elsewhere can do a Saltlick person's job (a livery, a trade teacher, an Expert): D.ACTS[their id] = the job's id
D.ACTS = D.ACTS || {};
D.actsAs = (ty) => (typeof ty === 'string' && Object.prototype.hasOwnProperty.call(D.ACTS, ty)) ? D.ACTS[ty] : ty;

// effects: dmg{v,wc,coef}, heal{v,coef}, aura{a}, self{a}, taunt{dur}, aoe{r,at,fx,friendly}, charge, gain{v}, wipe
D.ABILITIES = {
  // Warden
  bash: { cls: 'warden', name: 'Buckshot Bash', icon: '✸', lvl: 1, cost: 0, cd: 0, cast: 0, range: 5, tgt: 'enemy', school: 'phys', threat: 2.2,
    fx: [{ t: 'dmg', v: 6, wc: 1 }, { t: 'gain', v: 14 }], desc: 'Slam the target with the stock. Builds 14 Fury.' },
  ironwall: { cls: 'warden', name: 'Iron Wall', icon: '⛨', lvl: 1, cost: 0, cd: 8, cast: 0, range: 25, tgt: 'enemy', school: 'phys', threat: 1, offgcd: true,
    fx: [{ t: 'taunt', dur: 3 }], desc: 'Taunt: the target turns on you and you take top threat.' },
  cleave: { cls: 'warden', name: 'Cleaving Stock', icon: '⟲', lvl: 2, cost: 20, cd: 4, cast: 0, range: 0, tgt: 'none', school: 'phys', threat: 2.5,
    fx: [{ t: 'aoe', r: 8, at: 'self', fx: [{ t: 'dmg', v: 10, wc: 0.7 }] }], desc: 'Hit every enemy within 8 yards.' },
  holdline: { cls: 'warden', name: 'Hold the Line', icon: '▣', lvl: 4, cost: 0, cd: 40, cast: 0, range: 0, tgt: 'none', school: 'phys', offgcd: true,
    fx: [{ t: 'self', a: { id: 'holdline', name: 'Hold the Line', dur: 8, kind: 'buff', mods: { taken: -0.4 } } }], desc: 'Take 40% less damage for 8 sec.' },
  charge: { cls: 'warden', name: 'Shield Charge', icon: '➤', lvl: 6, cost: 0, cd: 15, cast: 0, range: 25, minr: 6, tgt: 'enemy', school: 'phys', threat: 2,
    fx: [{ t: 'charge' }, { t: 'dmg', v: 8, wc: 0.5 }, { t: 'aura', a: { id: 'stun', name: 'Stunned', dur: 2, kind: 'stun' } }, { t: 'gain', v: 20 }], desc: 'Charge the target, stun it 2 sec and build 20 Fury.' },
  roar: { cls: 'warden', name: 'Last Stand Roar', icon: '❖', lvl: 8, cost: 0, cd: 60, cast: 0, range: 0, tgt: 'none', school: 'phys', threat: 1,
    fx: [{ t: 'aoe', r: 14, at: 'self', fx: [{ t: 'taunt', dur: 4 }] }, { t: 'self', a: { id: 'roar', name: 'Last Stand', dur: 12, kind: 'buff', mods: { mhp: 0.25 } } }], desc: 'Taunt every enemy within 14 yards and gain 25% max health for 12 sec.' },
  // Gunslinger
  quickdraw: { cls: 'gunslinger', name: 'Quickdraw', icon: '➹', lvl: 1, cost: 18, cd: 0, cast: 0, range: 30, tgt: 'enemy', school: 'phys',
    fx: [{ t: 'dmg', v: 10, wc: 1.1 }], desc: 'A fast shot from the hip.' },
  aimed: { cls: 'gunslinger', name: 'Aimed Shot', icon: '◎', lvl: 1, cost: 25, cd: 6, cast: 1.8, range: 34, tgt: 'enemy', school: 'phys',
    fx: [{ t: 'dmg', v: 26, wc: 2.2 }], desc: '1.8 sec aim, then a heavy shot.' },
  fan: { cls: 'gunslinger', name: 'Fan the Hammer', icon: '✺', lvl: 2, cost: 35, cd: 8, cast: 0, range: 24, tgt: 'enemy', school: 'phys',
    fx: [{ t: 'dmg', v: 6, wc: 0.6, hits: 4 }], desc: 'Empty the cylinder: four quick hits.' },
  hamstring: { cls: 'gunslinger', name: 'Kneecap', icon: '⤓', lvl: 4, cost: 20, cd: 10, cast: 0, range: 30, tgt: 'enemy', school: 'phys',
    fx: [{ t: 'dmg', v: 8, wc: 0.6 }, { t: 'aura', a: { id: 'slow', name: 'Kneecapped', dur: 8, kind: 'slow', v: 0.5 } }], desc: 'Damage and slow the target by 50% for 8 sec.' },
  deadeye: { cls: 'gunslinger', name: 'Dead Eye', icon: '◉', lvl: 6, cost: 0, cd: 45, cast: 0, range: 0, tgt: 'none', school: 'phys', offgcd: true,
    fx: [{ t: 'self', a: { id: 'deadeye', name: 'Dead Eye', dur: 10, kind: 'buff', mods: { crit: 0.4, done: 0.15 } } }], desc: '+40% critical chance and 15% damage for 10 sec.' },
  dustoff: { cls: 'gunslinger', name: 'Dust Off', icon: '☁', lvl: 8, cost: 0, cd: 30, cast: 0, range: 0, tgt: 'none', school: 'phys', offgcd: true,
    fx: [{ t: 'wipe' }, { t: 'self', a: { id: 'dustoff', name: 'Dust Off', dur: 3, kind: 'buff', mods: { speed: 0.6 } } }], desc: 'Vanish in a cloud of dust: every enemy forgets you, and you run 60% faster for 3 sec.' },
  // Lamplighter
  sunwick: { cls: 'lamplighter', name: 'Sunwick Bolt', icon: '✦', lvl: 1, cost: 6, cd: 0, cast: 1.5, range: 30, tgt: 'enemy', school: 'holy',
    fx: [{ t: 'dmg', v: 22, coef: 1.0 }], desc: 'Hurl first-sunrise light. Double damage to the undead.' },
  mend: { cls: 'lamplighter', name: 'Mend Flame', icon: '✚', lvl: 1, cost: 12, cd: 0, cast: 1.8, range: 32, tgt: 'friend', school: 'holy',
    fx: [{ t: 'heal', v: 48, coef: 1.4 }], desc: 'A steady heal.' },
  kindle: { cls: 'lamplighter', name: 'Kindle', icon: '❂', lvl: 2, cost: 9, cd: 0, cast: 0, range: 32, tgt: 'friend', school: 'holy',
    fx: [{ t: 'aura', a: { id: 'kindle', name: 'Kindle', dur: 12, kind: 'hot', v: 9, every: 3, coef: 0.35 } }], desc: 'Heal over 12 sec.' },
  ward: { cls: 'lamplighter', name: 'Lantern Ward', icon: '◈', lvl: 4, cost: 12, cd: 10, cast: 0, range: 32, tgt: 'friend', school: 'holy',
    fx: [{ t: 'aura', a: { id: 'ward', name: 'Lantern Ward', dur: 15, kind: 'shield', v: 45, coef: 1.2 } }], desc: 'Absorb damage for 15 sec.' },
  halo: { cls: 'lamplighter', name: 'Searing Halo', icon: '☀', lvl: 6, cost: 18, cd: 10, cast: 0, range: 0, tgt: 'none', school: 'holy',
    fx: [{ t: 'aoe', r: 11, at: 'self', fx: [{ t: 'dmg', v: 16, coef: 0.6 }] }, { t: 'aoe', r: 14, at: 'self', friendly: true, fx: [{ t: 'heal', v: 18, coef: 0.6 }] }], desc: 'Burn enemies within 11 yards and heal allies within 14.' },
  dawn: { cls: 'lamplighter', name: 'Dawnbreak', icon: '✷', lvl: 8, cost: 20, cd: 45, cast: 0, range: 32, tgt: 'friend', school: 'holy',
    fx: [{ t: 'heal', v: 130, coef: 2.5 }], desc: 'A huge instant heal.' },
  // Hexer
  hexbolt: { cls: 'hexer', name: 'Grave Ink Bolt', icon: '✠', lvl: 1, cost: 7, cd: 0, cast: 1.6, range: 30, tgt: 'enemy', school: 'shadow',
    fx: [{ t: 'dmg', v: 21, coef: 1.0 }], desc: 'Fling a bolt of cursed ink.' },
  blight: { cls: 'hexer', name: 'Blight', icon: '☣', lvl: 1, cost: 9, cd: 0, cast: 0, range: 30, tgt: 'enemy', school: 'shadow',
    fx: [{ t: 'aura', a: { id: 'blight', name: 'Blight', dur: 15, kind: 'dot', v: 8, every: 3, coef: 0.3, school: 'shadow' } }], desc: 'Rot the target over 15 sec.' },
  drain: { cls: 'hexer', name: 'Drink Deep', icon: '♨', lvl: 2, cost: 14, cd: 8, cast: 0, range: 28, tgt: 'enemy', school: 'shadow',
    fx: [{ t: 'dmg', v: 14, coef: 0.6 }, { t: 'selfheal', v: 14, coef: 0.6 }], desc: 'Damage the target and heal yourself for the same base amount.' },
  wither: { cls: 'hexer', name: 'Withering Curse', icon: '✇', lvl: 4, cost: 12, cd: 12, cast: 0, range: 30, tgt: 'enemy', school: 'shadow',
    fx: [{ t: 'dmg', v: 6, coef: 0.3 }, { t: 'aura', a: { id: 'wither', name: 'Withered', dur: 10, kind: 'slow', v: 0.4, mods: { done: -0.2 } } }], desc: 'Slow the target 40% and cut its damage by 20% for 10 sec.' },
  boneward: { cls: 'hexer', name: 'Bone Ward', icon: '☠', lvl: 6, cost: 10, cd: 30, cast: 0, range: 0, tgt: 'none', school: 'shadow', offgcd: true,
    fx: [{ t: 'self', a: { id: 'boneward', name: 'Bone Ward', dur: 12, kind: 'shield', v: 40, coef: 1.0 } }], desc: 'Absorb damage for 12 sec.' },
  swarm: { cls: 'hexer', name: 'Locust Swarm', icon: '❋', lvl: 8, cost: 20, cd: 14, cast: 0, range: 30, tgt: 'enemy', school: 'shadow',
    fx: [{ t: 'aoe', r: 8, at: 'target', fx: [{ t: 'aura', a: { id: 'swarm', name: 'Locust Swarm', dur: 8, kind: 'dot', v: 7, every: 2, coef: 0.25, school: 'shadow' } }] }], desc: 'Swarm every enemy within 8 yards of the target, damaging them over 8 sec.' },
  // Drifter
  slash: { cls: 'drifter', name: 'Bowie Slash', icon: '⚔', lvl: 1, cost: 20, cd: 0, cast: 0, range: 5, tgt: 'enemy', school: 'phys',
    fx: [{ t: 'dmg', v: 9, wc: 1.15 }], desc: 'A quick cut with the knife.' },
  toss: { cls: 'drifter', name: 'Tomahawk Toss', icon: '⚒', lvl: 1, cost: 15, cd: 6, cast: 0, range: 25, tgt: 'enemy', school: 'phys',
    fx: [{ t: 'dmg', v: 10, wc: 0.8 }], desc: 'Throw a hatchet from range. Good for pulling.' },
  gut: { cls: 'drifter', name: 'Gut Wound', icon: '✂', lvl: 2, cost: 25, cd: 0, cast: 0, range: 5, tgt: 'enemy', school: 'phys',
    fx: [{ t: 'dmg', v: 5, wc: 0.5 }, { t: 'aura', a: { id: 'gut', name: 'Bleeding', dur: 12, kind: 'dot', v: 6, every: 2, coef: 0.2 } }], desc: 'A deep cut that bleeds for 12 sec.' },
  sidestep: { cls: 'drifter', name: 'Sidestep', icon: '↯', lvl: 4, cost: 0, cd: 25, cast: 0, range: 0, tgt: 'none', school: 'phys', offgcd: true,
    fx: [{ t: 'self', a: { id: 'sidestep', name: 'Sidestep', dur: 5, kind: 'buff', mods: { taken: -0.5 } } }], desc: 'Take 50% less damage for 5 sec.' },
  pounce: { cls: 'drifter', name: 'Pounce', icon: '➶', lvl: 6, cost: 10, cd: 16, cast: 0, range: 22, minr: 5, tgt: 'enemy', school: 'phys',
    fx: [{ t: 'charge' }, { t: 'dmg', v: 8, wc: 0.6 }, { t: 'aura', a: { id: 'stun', name: 'Stunned', dur: 1.5, kind: 'stun' } }], desc: 'Leap at the target and stun it 1.5 sec.' },
  flurry: { cls: 'drifter', name: 'Knife Flurry', icon: '✶', lvl: 8, cost: 35, cd: 12, cast: 0, range: 5, tgt: 'enemy', school: 'phys',
    fx: [{ t: 'dmg', v: 5, wc: 0.55, hits: 5 }], desc: 'Five fast cuts.' },
  // level 12 (Brimstone Basin)
  quake: { cls: 'warden', name: 'Ground Stomp', icon: '◍', lvl: 12, cost: 25, cd: 12, cast: 0, range: 0, tgt: 'none', school: 'phys', threat: 2.5,
    fx: [{ t: 'aoe', r: 9, at: 'self', fx: [{ t: 'dmg', v: 12, wc: 0.6 }, { t: 'aura', a: { id: 'quake', name: 'Staggered', dur: 5, kind: 'slow', v: 0.4 } }] }], desc: 'Stomp: hit and slow every enemy within 9 yards by 40% for 5 sec.' },
  trickshot: { cls: 'gunslinger', name: 'Ricochet', icon: '⟁', lvl: 12, cost: 30, cd: 10, cast: 0, range: 30, tgt: 'enemy', school: 'phys',
    fx: [{ t: 'dmg', v: 12, wc: 1.0 }, { t: 'aoe', r: 7, at: 'target', fx: [{ t: 'dmg', v: 8, wc: 0.5 }] }], desc: 'A shot that skips off the target into every enemy within 7 yards of it.' },
  beacon: { cls: 'lamplighter', name: 'Beacon of Dawn', icon: '☼', lvl: 12, cost: 22, cd: 20, cast: 0, range: 0, tgt: 'none', school: 'holy',
    fx: [{ t: 'aoe', r: 20, at: 'self', friendly: true, fx: [{ t: 'aura', a: { id: 'beacon', name: 'Beacon of Dawn', dur: 10, kind: 'hot', v: 8, every: 2, coef: 0.3 } }] }], desc: 'Heal every ally within 20 yards over 10 sec.' },
  grasp: { cls: 'hexer', name: 'Grave\'s Grasp', icon: '✋', lvl: 12, cost: 14, cd: 20, cast: 0, range: 30, tgt: 'enemy', school: 'shadow',
    fx: [{ t: 'dmg', v: 10, coef: 0.4 }, { t: 'aura', a: { id: 'stun', name: 'Grasped', dur: 2.5, kind: 'stun' } }], desc: 'Hands from the ground hold the target still for 2.5 sec.' },
  vanish: { cls: 'drifter', name: 'Into the Dust', icon: '⁂', lvl: 12, cost: 0, cd: 40, cast: 0, range: 0, tgt: 'none', school: 'phys', offgcd: true,
    fx: [{ t: 'wipe' }, { t: 'self', a: { id: 'vanish', name: 'Into the Dust', dur: 6, kind: 'buff', mods: { done: 0.2, speed: 0.3 } } }], desc: 'Every enemy forgets you, then deal 20% more damage and run 30% faster for 6 sec.' },
  // Union Soldier (0.59)
  us_volley: { cls: 'usoldier', name: 'Volley Fire', icon: '➹', lvl: 1, cost: 20, cd: 0, cast: 0, range: 30, tgt: 'enemy', school: 'phys',
    fx: [{ t: 'dmg', v: 10, wc: 1.15 }], desc: 'Present, aim, fire: a rifle-musket shot.' },
  us_bayonet: { cls: 'usoldier', name: 'Bayonet Thrust', icon: '⚔', lvl: 1, cost: 15, cd: 3, cast: 0, range: 5, tgt: 'enemy', school: 'phys',
    fx: [{ t: 'dmg', v: 9, wc: 1.0 }, { t: 'aura', a: { id: 'pinned', name: 'Pinned', dur: 4, kind: 'slow', v: 0.3 } }], desc: 'Run the target through. It is slowed 30% for 4 sec.' },
  us_canister: { cls: 'usoldier', name: 'Canister Shot', icon: '✺', lvl: 2, cost: 30, cd: 8, cast: 0, range: 20, tgt: 'enemy', school: 'phys',
    fx: [{ t: 'aoe', r: 6, at: 'target', fx: [{ t: 'dmg', v: 8, wc: 0.6 }] }], desc: 'A tin of musket balls: hit the target and every enemy within 6 yards of it.' },
  us_entrench: { cls: 'usoldier', name: 'Dig In', icon: '▣', lvl: 4, cost: 0, cd: 30, cast: 0, range: 0, tgt: 'none', school: 'phys', offgcd: true,
    fx: [{ t: 'self', a: { id: 'entrench', name: 'Dug In', dur: 8, kind: 'buff', mods: { taken: -0.35 } } }], desc: 'Throw up a breastwork: take 35% less damage for 8 sec.' },
  us_hymn: { cls: 'usoldier', name: 'Battle Hymn', icon: '♫', lvl: 6, cost: 0, cd: 60, cast: 0, range: 0, tgt: 'none', school: 'phys', offgcd: true,
    fx: [{ t: 'aoe', r: 20, at: 'self', friendly: true, fx: [{ t: 'aura', a: { id: 'hymn', name: 'Battle Hymn', dur: 12, kind: 'buff', mods: { done: 0.1 } } }] }], desc: 'Union only. Strike up the hymn: you and every ally within 20 yards deal 10% more damage for 12 sec.' },
  us_charge: { cls: 'usoldier', name: 'Bayonet Charge', icon: '➤', lvl: 8, cost: 0, cd: 15, cast: 0, range: 25, minr: 6, tgt: 'enemy', school: 'phys',
    fx: [{ t: 'charge' }, { t: 'dmg', v: 8, wc: 0.6 }, { t: 'aura', a: { id: 'stun', name: 'Stunned', dur: 1.5, kind: 'stun' } }, { t: 'gain', v: 15 }], desc: 'Fix bayonets and charge: stun the target 1.5 sec and gain 15 Powder.' },
  us_minie: { cls: 'usoldier', name: 'Minié Ball', icon: '◎', lvl: 12, cost: 30, cd: 9, cast: 1.6, range: 34, tgt: 'enemy', school: 'phys',
    fx: [{ t: 'dmg', v: 26, wc: 2.2 }], desc: '1.6 sec to load the soft lead ball, then a heavy shot.' },
  // Confederate Soldier (0.59)
  cs_volley: { cls: 'csoldier', name: 'Enfield Volley', icon: '➹', lvl: 1, cost: 20, cd: 0, cast: 0, range: 30, tgt: 'enemy', school: 'phys',
    fx: [{ t: 'dmg', v: 10, wc: 1.15 }], desc: 'Load in nine motions, fire in one: a rifle-musket shot.' },
  cs_bayonet: { cls: 'csoldier', name: 'Bayonet Thrust', icon: '⚔', lvl: 1, cost: 15, cd: 3, cast: 0, range: 5, tgt: 'enemy', school: 'phys',
    fx: [{ t: 'dmg', v: 9, wc: 1.0 }, { t: 'aura', a: { id: 'pinned', name: 'Pinned', dur: 4, kind: 'slow', v: 0.3 } }], desc: 'Run the target through. It is slowed 30% for 4 sec.' },
  cs_grape: { cls: 'csoldier', name: 'Grapeshot', icon: '✺', lvl: 2, cost: 30, cd: 8, cast: 0, range: 20, tgt: 'enemy', school: 'phys',
    fx: [{ t: 'aoe', r: 6, at: 'target', fx: [{ t: 'dmg', v: 8, wc: 0.6 }] }], desc: 'A bag of iron balls: hit the target and every enemy within 6 yards of it.' },
  cs_stonewall: { cls: 'csoldier', name: 'Stonewall', icon: '▣', lvl: 4, cost: 0, cd: 30, cast: 0, range: 0, tgt: 'none', school: 'phys', offgcd: true,
    fx: [{ t: 'self', a: { id: 'entrench', name: 'Stonewall', dur: 8, kind: 'buff', mods: { taken: -0.35 } } }], desc: 'Stand like a stone wall: take 35% less damage for 8 sec.' },
  cs_yell: { cls: 'csoldier', name: 'Rebel Yell', icon: '❖', lvl: 6, cost: 0, cd: 60, cast: 0, range: 0, tgt: 'none', school: 'phys', offgcd: true,
    fx: [{ t: 'aoe', r: 14, at: 'self', fx: [{ t: 'aura', a: { id: 'shaken', name: 'Shaken', dur: 10, kind: 'buff', mods: { done: -0.12 } } }] }, { t: 'self', a: { id: 'yell', name: 'Rebel Yell', dur: 6, kind: 'buff', mods: { speed: 0.3, done: 0.08 } } }], desc: 'Confederacy only. The yell: every enemy within 14 yards deals 12% less damage for 10 sec, and you run 30% faster and deal 8% more for 6 sec.' },
  cs_charge: { cls: 'csoldier', name: 'Wild Charge', icon: '➤', lvl: 8, cost: 0, cd: 15, cast: 0, range: 25, minr: 6, tgt: 'enemy', school: 'phys',
    fx: [{ t: 'charge' }, { t: 'dmg', v: 8, wc: 0.6 }, { t: 'aura', a: { id: 'stun', name: 'Stunned', dur: 1.5, kind: 'stun' } }, { t: 'gain', v: 15 }], desc: 'Charge with the bayonet: stun the target 1.5 sec and gain 15 Powder.' },
  cs_whitworth: { cls: 'csoldier', name: 'Whitworth Shot', icon: '◎', lvl: 12, cost: 30, cd: 9, cast: 1.6, range: 34, tgt: 'enemy', school: 'phys',
    fx: [{ t: 'dmg', v: 26, wc: 2.2 }], desc: '1.6 sec down the long hexagonal barrel, then a heavy shot.' },
  // Mad Scientist (0.59)
  ms_arc: { cls: 'madsci', name: 'Arc Bolt', icon: '↯', lvl: 1, cost: 6, cd: 0, cast: 1.5, range: 30, tgt: 'enemy', school: 'shock',
    fx: [{ t: 'dmg', v: 22, coef: 1.0 }], desc: 'Throw a bolt from the galvanic rod.' },
  ms_tonic: { cls: 'madsci', name: 'Restorative Draught', icon: '✚', lvl: 1, cost: 12, cd: 0, cast: 1.8, range: 32, tgt: 'friend', school: 'shock',
    fx: [{ t: 'heal', v: 48, coef: 1.4 }], desc: 'A steady heal from a corked bottle that hums.' },
  ms_galvanize: { cls: 'madsci', name: 'Galvanize', icon: '❂', lvl: 2, cost: 9, cd: 0, cast: 0, range: 32, tgt: 'friend', school: 'shock',
    fx: [{ t: 'aura', a: { id: 'galvanize', name: 'Galvanized', dur: 12, kind: 'hot', v: 9, every: 3, coef: 0.35 } }], desc: 'A low current that knits wounds over 12 sec.' },
  ms_leyden: { cls: 'madsci', name: 'Leyden Barrier', icon: '◈', lvl: 4, cost: 12, cd: 10, cast: 0, range: 32, tgt: 'friend', school: 'shock',
    fx: [{ t: 'aura', a: { id: 'leyden', name: 'Leyden Barrier', dur: 15, kind: 'shield', v: 45, coef: 1.2 } }], desc: 'A charged jar\'s field absorbs damage for 15 sec.' },
  ms_coil: { cls: 'madsci', name: 'Tesla Coil', icon: '☀', lvl: 6, cost: 18, cd: 10, cast: 0, range: 0, tgt: 'none', school: 'shock',
    fx: [{ t: 'aoe', r: 11, at: 'self', fx: [{ t: 'dmg', v: 16, coef: 0.6 }] }, { t: 'aoe', r: 14, at: 'self', friendly: true, fx: [{ t: 'heal', v: 18, coef: 0.6 }] }], desc: 'Discharge the coil: shock enemies within 11 yards and mend allies within 14.' },
  ms_jolt: { cls: 'madsci', name: 'Reanimating Jolt', icon: '✷', lvl: 8, cost: 20, cd: 45, cast: 0, range: 32, tgt: 'friend', school: 'shock',
    fx: [{ t: 'heal', v: 130, coef: 2.5 }], desc: 'Both electrodes to the chest: a huge instant heal.' },
  ms_field: { cls: 'madsci', name: 'Aether Field', icon: '☼', lvl: 12, cost: 22, cd: 20, cast: 0, range: 0, tgt: 'none', school: 'shock',
    fx: [{ t: 'aoe', r: 20, at: 'self', friendly: true, fx: [{ t: 'aura', a: { id: 'aether', name: 'Aether Field', dur: 10, kind: 'hot', v: 8, every: 2, coef: 0.3 } }] }], desc: 'Heal every ally within 20 yards over 10 sec.' },
  // personage abilities (last action slot)
  fasttalk: { race: 'cityslicker', name: 'Fast Talk', icon: '❝', lvl: 1, cost: 0, cd: 120, cast: 0, range: 0, tgt: 'none', offgcd: true,
    fx: [{ t: 'wipe' }], desc: 'Personage: talk your way out of it. Every enemy forgets you.' },
  requisition: { race: 'administrator', name: 'Requisition', icon: '✎', lvl: 1, cost: 0, cd: 120, cast: 0, range: 0, tgt: 'none', offgcd: true,
    fx: [{ t: 'gain', v: 30 }, { t: 'healpct', v: 0.08 }], desc: 'Personage: sign for fresh supplies. Restore 30 of your resource and 8% of your health.' },
  stubborn: { race: 'settler', name: 'Stubborn Streak', icon: '⚑', lvl: 1, cost: 0, cd: 120, cast: 0, range: 0, tgt: 'none', offgcd: true,
    fx: [{ t: 'healpct', v: 0.2 }, { t: 'cleanse' }], desc: 'Personage: heal 20% of your health and shake off slows and stuns.' },
  dustdevil: { race: 'frontiersman', name: 'Trailblazer', icon: '≋', lvl: 1, cost: 0, cd: 120, cast: 0, range: 0, tgt: 'none', offgcd: true,
    fx: [{ t: 'self', a: { id: 'dustdevil', name: 'Trailblazer', dur: 6, kind: 'buff', mods: { speed: 0.5 } } }], desc: 'Personage: run 50% faster for 6 sec.' },
  desperado: { race: 'outlaw', name: 'Desperado', icon: '✶', lvl: 1, cost: 0, cd: 120, cast: 0, range: 0, tgt: 'none', offgcd: true,
    fx: [{ t: 'self', a: { id: 'desperado', name: 'Desperado', dur: 10, kind: 'buff', mods: { done: 0.12 } } }], desc: 'Personage: deal 12% more damage for 10 sec.' },
  tinstar: { race: 'lawman', name: 'Badge of Office', icon: '★', lvl: 1, cost: 0, cd: 120, cast: 0, range: 0, tgt: 'none', offgcd: true,
    fx: [{ t: 'self', a: { id: 'tinstar', name: 'Badge of Office', dur: 10, kind: 'shield', v: 35, coef: 0.8 } }], desc: 'Personage: stand your ground. A shield absorbs damage for 10 sec.' },
  // consumables (action slots 7 and 8)
  snakeoil: { name: 'Snake Oil', icon: '♥', lvl: 1, cost: 0, cd: 60, cast: 0, range: 0, tgt: 'none', item: 'snakeoil', offgcd: true, shared: 'potion',
    fx: [{ t: 'healpct', v: 0.4 }], desc: 'Drink: restore 40% health. Bought at the Mercantile.' },
  coffee: { name: 'Strong Coffee', icon: '☕', lvl: 1, cost: 0, cd: 60, cast: 0, range: 0, tgt: 'none', item: 'coffee', offgcd: true, shared: 'potion',
    fx: [{ t: 'respct', v: 0.5 }], desc: 'Drink: restore 50% of your resource.' },
};
D.CLASS_ABILITIES = {
  warden: ['bash', 'ironwall', 'cleave', 'holdline', 'charge', 'roar', 'quake'],
  gunslinger: ['quickdraw', 'aimed', 'fan', 'hamstring', 'deadeye', 'dustoff', 'trickshot'],
  lamplighter: ['sunwick', 'mend', 'kindle', 'ward', 'halo', 'dawn', 'beacon'],
  hexer: ['hexbolt', 'blight', 'drain', 'wither', 'boneward', 'swarm', 'grasp'],
  drifter: ['slash', 'toss', 'gut', 'sidestep', 'pounce', 'flurry', 'vanish'],
  usoldier: ['us_volley', 'us_bayonet', 'us_canister', 'us_entrench', 'us_hymn', 'us_charge', 'us_minie'],
  csoldier: ['cs_volley', 'cs_bayonet', 'cs_grape', 'cs_stonewall', 'cs_yell', 'cs_charge', 'cs_whitworth'],
  madsci: ['ms_arc', 'ms_tonic', 'ms_galvanize', 'ms_leyden', 'ms_coil', 'ms_jolt', 'ms_field'],
};

// talents: a row every two levels, pick one of three
D.TALENT_LVLS = [2, 4, 6, 8, 10, 14, 18];
D.TALENTS = {
  warden: [
    [{ n: 'Thick Hide', d: '+10% max health.', m: { hpPct: 0.10 } }, { n: 'Mean Streak', d: 'Buckshot Bash deals 30% more damage.', m: { ab: { bash: 0.3 } } }, { n: 'Loud Mouth', d: '+40% threat from everything you do.', m: { threatPct: 0.4 } }],
    [{ n: 'Iron Hide', d: '+20% armor.', m: { armorPct: 0.2 } }, { n: 'Short Fuse', d: 'Cleaving Stock costs 10 less Fury.', m: { costAb: { cleave: -10 } } }, { n: 'Second Wind', d: 'Regain 1% health every 2 sec in combat.', m: { regenPct: 0.005 } }],
    [{ n: 'Bulwark', d: 'Hold the Line cooldown -15 sec.', m: { cdr: { holdline: 15 } } }, { n: 'Brawler', d: '+8% damage.', m: { dmgPct: 0.08 } }, { n: 'Grudge', d: 'Iron Wall cooldown -4 sec.', m: { cdr: { ironwall: 4 } } }],
    [{ n: 'Bull Rush', d: 'Shield Charge cooldown -6 sec.', m: { cdr: { charge: 6 } } }, { n: 'Sawbones', d: '+15% healing received.', m: { healTaken: 0.15 } }, { n: 'Rage Well', d: 'Generate 25% more Fury.', m: { resGain: 0.25 } }],
    [{ n: 'Unbreakable', d: '+8% max health, +8% armor.', m: { hpPct: 0.08, armorPct: 0.08 } }, { n: 'Executioner', d: '+5% critical chance.', m: { critAdd: 0.05 } }, { n: 'Warcry', d: 'Last Stand Roar cooldown -20 sec.', m: { cdr: { roar: 20 } } }],
    [{ n: 'Earthshaker', d: 'Ground Stomp deals 40% more damage.', m: { ab: { quake: 0.4 } } }, { n: 'Hard Lessons', d: '+10% armor and +5% health.', m: { armorPct: 0.10, hpPct: 0.05 } }, { n: 'Taunting Grin', d: 'Iron Wall cooldown -3 sec.', m: { cdr: { ironwall: 3 } } }],
    [{ n: 'Mountain', d: '+12% max health.', m: { hpPct: 0.12 } }, { n: 'Bloodied Iron', d: '+10% damage.', m: { dmgPct: 0.10 } }, { n: 'Stand Fast', d: 'Hold the Line cooldown -12 sec, +10% healing received.', m: { cdr: { holdline: 12 }, healTaken: 0.10 } }],
  ],
  gunslinger: [
    [{ n: 'Steady Hand', d: '+4% critical chance.', m: { critAdd: 0.04 } }, { n: 'Hair Trigger', d: 'Quickdraw deals 25% more damage.', m: { ab: { quickdraw: 0.25 } } }, { n: 'Leather Lungs', d: '+10% max health.', m: { hpPct: 0.10 } }],
    [{ n: 'Quick Reload', d: 'Fan the Hammer cooldown -3 sec.', m: { cdr: { fan: 3 } } }, { n: 'Eagle Eye', d: 'Aimed Shot deals 25% more damage.', m: { ab: { aimed: 0.25 } } }, { n: 'Cool Head', d: 'Regenerate Focus 20% faster.', m: { regenRes: 0.2 } }],
    [{ n: 'Lead Rain', d: '+8% damage.', m: { dmgPct: 0.08 } }, { n: 'Light Feet', d: 'Run 10% faster.', m: { speedPct: 0.1 } }, { n: 'Cheap Shots', d: 'Abilities cost 15% less Focus.', m: { costPct: -0.15 } }],
    [{ n: 'Deadlier Eye', d: 'Dead Eye cooldown -15 sec.', m: { cdr: { deadeye: 15 } } }, { n: 'Ricochet', d: '+6% critical chance.', m: { critAdd: 0.06 } }, { n: 'Low Profile', d: '-30% threat.', m: { threatPct: -0.3 } }],
    [{ n: 'Legend of the Reach', d: '+10% damage.', m: { dmgPct: 0.10 } }, { n: 'Six Feet Under', d: 'Critical hits deal 30% more.', m: { critDmg: 0.3 } }, { n: 'Ghost Town', d: 'Dust Off cooldown -12 sec.', m: { cdr: { dustoff: 12 } } }],
    [{ n: 'Bank Shot', d: 'Ricochet deals 30% more damage.', m: { ab: { trickshot: 0.3 } } }, { n: 'Deep Pockets', d: 'Regenerate Focus 20% faster.', m: { regenRes: 0.2 } }, { n: 'Thick Duster', d: '+10% max health.', m: { hpPct: 0.10 } }],
    [{ n: 'Fastest in the Basin', d: '+10% damage.', m: { dmgPct: 0.10 } }, { n: 'Marked Man', d: '+6% critical chance.', m: { critAdd: 0.06 } }, { n: 'Empty Chamber', d: 'Fan the Hammer deals 30% more damage.', m: { ab: { fan: 0.3 } } }],
  ],
  lamplighter: [
    [{ n: 'Bright Wick', d: '+10% healing done.', m: { healPct: 0.10 } }, { n: 'Scorch', d: 'Sunwick Bolt deals 25% more damage.', m: { ab: { sunwick: 0.25 } } }, { n: 'Hardy Soul', d: '+10% max health.', m: { hpPct: 0.10 } }],
    [{ n: 'Deep Reservoir', d: 'Lamp oil regenerates 25% faster.', m: { regenRes: 0.25 } }, { n: 'Steady Flame', d: 'Mend Flame casts 0.4 sec faster.', m: { castAb: { mend: -0.4 } } }, { n: 'Thick Glass', d: 'Lantern Ward absorbs 40% more.', m: { ab: { ward: 0.4 } } }],
    [{ n: 'Ember Bloom', d: 'Kindle heals 30% more.', m: { ab: { kindle: 0.3 } } }, { n: 'Thrift', d: 'Spells cost 15% less oil.', m: { costPct: -0.15 } }, { n: 'Burning Halo', d: 'Searing Halo cooldown -4 sec.', m: { cdr: { halo: 4 } } }],
    [{ n: 'Blessed Hands', d: '+5% critical chance.', m: { critAdd: 0.05 } }, { n: 'Quiet Light', d: '-30% threat.', m: { threatPct: -0.3 } }, { n: 'Wellspring', d: '+12% healing done.', m: { healPct: 0.12 } }],
    [{ n: 'First Light', d: 'Dawnbreak cooldown -20 sec.', m: { cdr: { dawn: 20 } } }, { n: 'Purifier', d: '+12% damage.', m: { dmgPct: 0.12 } }, { n: 'Saint of the Reach', d: '+8% healing and health.', m: { healPct: 0.08, hpPct: 0.08 } }],
    [{ n: 'Lighthouse', d: 'Beacon of Dawn heals 30% more.', m: { ab: { beacon: 0.3 } } }, { n: 'Swift Wick', d: 'Mend Flame casts 0.3 sec faster.', m: { castAb: { mend: -0.3 } } }, { n: 'Glare', d: 'Sunwick Bolt deals 30% more damage.', m: { ab: { sunwick: 0.3 } } }],
    [{ n: 'Eternal Flame', d: '+12% healing done.', m: { healPct: 0.12 } }, { n: 'Lamp Oil Saint', d: 'Spells cost 15% less oil.', m: { costPct: -0.15 } }, { n: 'Daybreak', d: 'Dawnbreak cooldown -15 sec.', m: { cdr: { dawn: 15 } } }],
  ],
  hexer: [
    [{ n: 'Black Ink', d: 'Grave Ink Bolt deals 25% more damage.', m: { ab: { hexbolt: 0.25 } } }, { n: 'Deep Rot', d: 'Blight deals 30% more damage.', m: { ab: { blight: 0.3 } } }, { n: 'Grave Dirt', d: '+10% max health.', m: { hpPct: 0.10 } }],
    [{ n: 'Quick Quill', d: 'Grave Ink Bolt casts 0.3 sec faster.', m: { castAb: { hexbolt: -0.3 } } }, { n: 'Full Inkwell', d: 'Ink regenerates 25% faster.', m: { regenRes: 0.25 } }, { n: 'Thick Bone', d: 'Bone Ward absorbs 40% more.', m: { ab: { boneward: 0.4 } } }],
    [{ n: 'Hungry Curse', d: 'Drink Deep cooldown -3 sec.', m: { cdr: { drain: 3 } } }, { n: 'Malice', d: '+8% damage.', m: { dmgPct: 0.08 } }, { n: 'Cheap Ink', d: 'Spells cost 15% less ink.', m: { costPct: -0.15 } }],
    [{ n: 'Evil Eye', d: '+5% critical chance.', m: { critAdd: 0.05 } }, { n: 'Unseen', d: '-30% threat.', m: { threatPct: -0.3 } }, { n: 'Plague Year', d: 'Locust Swarm deals 30% more damage.', m: { ab: { swarm: 0.3 } } }],
    [{ n: 'Master of Curses', d: '+10% damage.', m: { dmgPct: 0.10 } }, { n: 'Bonecaller', d: 'Bone Ward cooldown -12 sec.', m: { cdr: { boneward: 12 } } }, { n: 'Ink in the Veins', d: '+8% health and damage.', m: { hpPct: 0.08, dmgPct: 0.05 } }],
    [{ n: 'Cold Hands', d: 'Grave\'s Grasp cooldown -6 sec.', m: { cdr: { grasp: 6 } } }, { n: 'Leech', d: 'Drink Deep deals 30% more damage.', m: { ab: { drain: 0.3 } } }, { n: 'Hollow Bones', d: '+10% max health.', m: { hpPct: 0.10 } }],
    [{ n: 'Night Ink', d: '+10% damage.', m: { dmgPct: 0.10 } }, { n: 'Curse Weaver', d: '+6% critical chance.', m: { critAdd: 0.06 } }, { n: 'Pestilence', d: 'Blight and Locust Swarm deal 25% more damage.', m: { ab: { blight: 0.25, swarm: 0.25 } } }],
  ],
  drifter: [
    [{ n: 'Keen Edge', d: 'Bowie Slash deals 25% more damage.', m: { ab: { slash: 0.25 } } }, { n: 'Long Arm', d: 'Tomahawk Toss cooldown -2 sec.', m: { cdr: { toss: 2 } } }, { n: 'Rawhide', d: '+10% max health.', m: { hpPct: 0.10 } }],
    [{ n: 'Deep Cuts', d: 'Gut Wound bleeds 30% more.', m: { ab: { gut: 0.3 } } }, { n: 'Cold Nerve', d: 'Nerve regenerates 20% faster.', m: { regenRes: 0.2 } }, { n: 'Thin Blade', d: '+4% critical chance.', m: { critAdd: 0.04 } }],
    [{ n: 'Slippery', d: 'Sidestep cooldown -8 sec.', m: { cdr: { sidestep: 8 } } }, { n: 'Cutthroat', d: '+8% damage.', m: { dmgPct: 0.08 } }, { n: 'Fleet Foot', d: 'Run 10% faster.', m: { speedPct: 0.1 } }],
    [{ n: 'Wildcat', d: 'Pounce cooldown -6 sec.', m: { cdr: { pounce: 6 } } }, { n: 'Twin Blades', d: 'Knife Flurry deals 25% more damage.', m: { ab: { flurry: 0.25 } } }, { n: 'Quiet Step', d: '-30% threat.', m: { threatPct: -0.3 } }],
    [{ n: 'Death by Cuts', d: 'Critical hits deal 30% more.', m: { critDmg: 0.3 } }, { n: 'Born Drifter', d: '+10% damage.', m: { dmgPct: 0.10 } }, { n: 'Scrapper', d: '+6% health, +6% armor.', m: { hpPct: 0.06, armorPct: 0.06 } }],
    [{ n: 'Ghost Walk', d: 'Into the Dust cooldown -12 sec.', m: { cdr: { vanish: 12 } } }, { n: 'Hamstringer', d: 'Gut Wound bleeds 30% more.', m: { ab: { gut: 0.3 } } }, { n: 'Leather Hide', d: '+10% max health.', m: { hpPct: 0.10 } }],
    [{ n: 'Knife Saint', d: '+10% damage.', m: { dmgPct: 0.10 } }, { n: 'Lucky Cut', d: '+6% critical chance.', m: { critAdd: 0.06 } }, { n: 'Second Blade', d: 'Knife Flurry deals 30% more damage.', m: { ab: { flurry: 0.3 } } }],
  ],
};// 0.59: the Soldiers' talents (the two sides share a drill book, each with its own lines), and the Mad Scientist's
function soldierTalents(p, A) {
  return [
    [{ n: 'Marksman', d: A.volley + ' deals 25% more damage.', m: { ab: { [p + A.k.volley]: 0.25 } } }, { n: 'Cold Steel', d: 'Bayonet Thrust deals 30% more damage.', m: { ab: { [p + 'bayonet']: 0.3 } } }, { n: 'Hardtack', d: '+10% max health.', m: { hpPct: 0.10 } }],
    [{ n: 'Cartridge Box', d: 'Powder regenerates 20% faster.', m: { regenRes: 0.2 } }, { n: A.canN, d: A.canister + ' cooldown -3 sec.', m: { cdr: { [p + A.k.can]: 3 } } }, { n: 'Kepi Pulled Low', d: '+4% critical chance.', m: { critAdd: 0.04 } }],
    [{ n: 'Veteran', d: '+8% damage.', m: { dmgPct: 0.08 } }, { n: A.digN, d: A.dig + ' cooldown -10 sec.', m: { cdr: { [p + A.k.dig]: 10 } } }, { n: 'Forced March', d: 'Run 10% faster.', m: { speedPct: 0.1 } }],
    [{ n: 'Skirmisher', d: '-30% threat.', m: { threatPct: -0.3 } }, { n: 'Double Charge', d: A.charge + ' cooldown -5 sec.', m: { cdr: { [p + A.k.charge]: 5 } } }, { n: 'Thick Wool', d: '+15% armor.', m: { armorPct: 0.15 } }],
    [{ n: A.uniqN, d: A.uniq + ' cooldown -20 sec.', m: { cdr: { [p + A.k.uniq]: 20 } } }, { n: 'Sharpshooter', d: 'Critical hits deal 30% more.', m: { critDmg: 0.3 } }, { n: 'Iron Constitution', d: '+8% health and armor.', m: { hpPct: 0.08, armorPct: 0.08 } }],
    [{ n: A.heavyN, d: A.heavy + ' deals 30% more damage.', m: { ab: { [p + A.k.heavy]: 0.3 } } }, { n: 'Light Marching Order', d: 'Abilities cost 15% less Powder.', m: { costPct: -0.15 } }, { n: 'Field Dressing', d: '+15% healing received.', m: { healTaken: 0.15 } }],
    [{ n: A.capN, d: '+10% damage.', m: { dmgPct: 0.10 } }, { n: 'Eagle-Eyed', d: '+6% critical chance.', m: { critAdd: 0.06 } }, { n: 'Grapeshot and Canister', d: A.canister + ' deals 30% more damage.', m: { ab: { [p + A.k.can]: 0.3 } } }],
  ];
}
D.TALENTS.usoldier = soldierTalents('us_', { k: { volley: 'volley', can: 'canister', dig: 'entrench', charge: 'charge', uniq: 'hymn', heavy: 'minie' },
  volley: 'Volley Fire', canister: 'Canister Shot', canN: 'Napoleon Gun', dig: 'Dig In', digN: 'Breastworks', charge: 'Bayonet Charge', uniq: 'Battle Hymn', uniqN: 'Glory, Glory',
  heavy: 'Minié Ball', heavyN: 'Berdan\'s Sharpshooter', capN: 'Grand Army' });
D.TALENTS.csoldier = soldierTalents('cs_', { k: { volley: 'volley', can: 'grape', dig: 'stonewall', charge: 'charge', uniq: 'yell', heavy: 'whitworth' },
  volley: 'Enfield Volley', canister: 'Grapeshot', canN: 'Twelve-Pounder', dig: 'Stonewall', digN: 'Stone Wall Line', charge: 'Wild Charge', uniq: 'Rebel Yell', uniqN: 'Hollering Line',
  heavy: 'Whitworth Shot', heavyN: 'Whitworth Sharpshooter', capN: 'Army of the Old Dominion' });
D.TALENTS.madsci = [
  [{ n: 'Strong Solution', d: '+10% healing done.', m: { healPct: 0.10 } }, { n: 'High Voltage', d: 'Arc Bolt deals 25% more damage.', m: { ab: { ms_arc: 0.25 } } }, { n: 'Rubber Apron', d: '+10% max health.', m: { hpPct: 0.10 } }],
  [{ n: 'Wet Cells', d: 'Charge regenerates 25% faster.', m: { regenRes: 0.25 } }, { n: 'Quick Cork', d: 'Restorative Draught casts 0.4 sec faster.', m: { castAb: { ms_tonic: -0.4 } } }, { n: 'Bigger Jar', d: 'Leyden Barrier absorbs 40% more.', m: { ab: { ms_leyden: 0.4 } } }],
  [{ n: 'Steady Current', d: 'Galvanize heals 30% more.', m: { ab: { ms_galvanize: 0.3 } } }, { n: 'Thrifty Experiment', d: 'Spells cost 15% less Charge.', m: { costPct: -0.15 } }, { n: 'Faster Coil', d: 'Tesla Coil cooldown -4 sec.', m: { cdr: { ms_coil: 4 } } }],
  [{ n: 'Lucky Spark', d: '+5% critical chance.', m: { critAdd: 0.05 } }, { n: 'Insulated', d: '-30% threat.', m: { threatPct: -0.3 } }, { n: 'Distilled Ghost Rock', d: '+12% healing done.', m: { healPct: 0.12 } }],
  [{ n: 'Lazarus Method', d: 'Reanimating Jolt cooldown -20 sec.', m: { cdr: { ms_jolt: 20 } } }, { n: 'Unsound Methods', d: '+12% damage.', m: { dmgPct: 0.12 } }, { n: 'Patent Medicine', d: '+8% healing and health.', m: { healPct: 0.08, hpPct: 0.08 } }],
  [{ n: 'Aetheric Resonance', d: 'Aether Field heals 30% more.', m: { ab: { ms_field: 0.3 } } }, { n: 'Pre-Mixed', d: 'Restorative Draught casts 0.3 sec faster.', m: { castAb: { ms_tonic: -0.3 } } }, { n: 'Overload', d: 'Arc Bolt deals 30% more damage.', m: { ab: { ms_arc: 0.3 } } }],
  [{ n: 'Genius', d: '+12% healing done.', m: { healPct: 0.12 } }, { n: 'Perpetual Motion', d: 'Spells cost 15% less Charge.', m: { costPct: -0.15 } }, { n: 'It\'s Alive', d: 'Reanimating Jolt cooldown -15 sec.', m: { cdr: { ms_jolt: 15 } } }],
];


// ---------------- items ----------------
D.RARITY = [{ n: 'Common', c: '#d8d2c4', m: 1 }, { n: 'Uncommon', c: '#4fd16a', m: 1.35 }, { n: 'Rare', c: '#4a9dff', m: 1.75 }, { n: 'Epic', c: '#b06cff', m: 2.3 }];
D.SLOTS = ['weapon', 'head', 'chest', 'legs', 'hands', 'feet', 'trinket'];
D.SLOT_NAMES = { weapon: 'Weapon', head: 'Head', chest: 'Chest', legs: 'Legs', hands: 'Hands', feet: 'Feet', trinket: 'Trinket' };
D.BASES = {
  head: ['Stetson', 'Slouch Hat', 'Bowler', 'Iron Brim'], chest: ['Duster', 'Vest', 'Frock Coat', 'Plate Vest'], legs: ['Chaps', 'Trousers', 'Riding Breeches'],
  hands: ['Gloves', 'Gauntlets', 'Wraps'], feet: ['Boots', 'Spurred Boots', 'Moccasins'], trinket: ['Charm', 'Locket', 'Pocketwatch', 'Rosary'],
};
D.WEAPONS = {
  warden: ['Scattergun', 'Coach Gun', 'Breaching Gun'], gunslinger: ['Revolver', 'Peacemaker', 'Long Iron'], lamplighter: ['Lantern', 'Censer', 'Signal Lamp'],
  hexer: ['Hex Doll', 'Bone Fetish', 'Raven Staff'], drifter: ['Bowie Knife', 'Tomahawk', 'Twin Blades'],
  usoldier: ['Springfield Rifle-Musket', 'Spencer Carbine', 'Henry Rifle'], csoldier: ['Enfield Rifle-Musket', 'Whitworth Rifle', 'Sharps Carbine'], madsci: ['Galvanic Rod', 'Tesla Gauntlet', 'Leyden Staff'],
};
D.ADJ = ['Dusty', 'Weathered', 'Sturdy', 'Fine', 'Sun-Bleached', 'Rattlesnake', 'Hangman\'s', 'Prospector\'s', 'Marshal\'s', 'Undertaker\'s', 'Sheriff\'s', 'Drifter\'s'];
D.SUFFIX = { grit: 'of Grit', might: 'of the Gun', spirit: 'of the Lamp' };
D.JUNK = [['Bent Spur', 8], ['Coyote Pelt', 14], ['Chewed Bone', 4], ['Rusty Cartridge', 6], ['Torn Kerchief', 10], ['Tarnished Ring', 30], ['Grave Dirt', 9], ['Spider Silk', 18], ['Fool\'s Gold', 22]];
D.CONSUMABLES = { snakeoil: { n: 'Snake Oil', price: 50, icon: '♥' }, coffee: { n: 'Strong Coffee', price: 40, icon: '☕' } };

// ---------------- monsters ----------------
// kind: beast | human | undead | spider. ranged mobs shoot from range.
D.MOBS = {
  coyote: { n: 'Dust Coyote', kind: 'beast', lvl: [1, 3], model: 'coyote', col: 0x9b7a52, speed: 1.0, atk: 2.0, social: 10, aggro: 11 },
  wolf: { n: 'Gray Lobo', kind: 'beast', lvl: [4, 6], model: 'wolf', col: 0x8a8478, speed: 1.15, atk: 1.9, social: 14, aggro: 13 },
  vulture: { n: 'Carrion Buzzard', kind: 'beast', lvl: [2, 4], model: 'bird', col: 0x3c2e2a, speed: 1.0, atk: 2.0, social: 0, aggro: 0 },
  bandit: { n: 'Red Kerchief Thug', kind: 'human', lvl: [3, 5], model: 'human', col: 0x7a3524, hat: 0x2b211b, kerchief: 0xb42a1e, speed: 1.0, atk: 2.2, social: 12, aggro: 13 },
  gunman: { n: 'Red Kerchief Gunman', kind: 'human', lvl: [4, 6], model: 'human', col: 0x5a3a2a, hat: 0x1d1814, kerchief: 0xb42a1e, ranged: 24, speed: 1.0, atk: 2.4, social: 12, aggro: 14 },
  duggan: { n: 'Black Hat Duggan', kind: 'human', lvl: [6, 6], model: 'human', col: 0x222222, hat: 0x0a0a0a, kerchief: 0xb42a1e, elite: true, scale: 1.25, speed: 1.0, atk: 2.4, social: 16, aggro: 16, named: true },
  hollowed: { n: 'Hollowed Miner', kind: 'undead', lvl: [5, 7], model: 'human', col: 0x5d6b58, hat: 0x3b3b33, lamp: true, hunch: true, speed: 0.8, atk: 2.4, social: 10, aggro: 12 },
  wailer: { n: 'Grave Wailer', kind: 'undead', lvl: [6, 8], model: 'wraith', col: 0x8fb5c2, ranged: 22, speed: 0.9, atk: 2.6, social: 10, aggro: 14, school: 'shadow' },
  // the Hollow Deep (dungeon)
  thrall: { n: 'Coldvein Thrall', kind: 'undead', lvl: [8, 9], model: 'human', col: 0x4a5a52, hat: 0x2a2a28, lamp: true, hunch: true, elite: true, speed: 0.85, atk: 2.4, social: 14, aggro: 12, dng: true },
  spinner: { n: 'Tunnel Spinner', kind: 'spider', lvl: [8, 9], model: 'spider', col: 0x3a3330, elite: true, speed: 1.1, atk: 2.0, social: 14, aggro: 12, dng: true },
  spiderling: { n: 'Spinner Brood', kind: 'spider', lvl: [7, 7], model: 'spider', col: 0x5a4b40, scale: 0.5, speed: 1.2, atk: 1.6, social: 30, aggro: 30, dng: true, noloot: true },
  mother: { n: 'Mother Spinner', kind: 'spider', lvl: [9, 9], model: 'spider', col: 0x2b2220, elite: true, boss: true, scale: 2.6, speed: 0.9, atk: 2.2, social: 0, aggro: 18, dng: true, hpMul: 16 },
  foreman: { n: 'The Pale Foreman', kind: 'undead', lvl: [10, 10], model: 'human', col: 0xc9c9b8, hat: 0x55554a, lamp: true, elite: true, boss: true, scale: 1.9, speed: 0.9, atk: 2.6, social: 0, aggro: 20, dng: true, hpMul: 22 },
};

// ---------------- names ----------------
D.FIRST = ['Wyatt', 'Clem', 'Josie', 'Hattie', 'Silas', 'Etta', 'Abel', 'Mercy', 'Jeb', 'Ruth', 'Cole', 'Lettie', 'Amos', 'Pearl', 'Virgil', 'Nell', 'Tobias', 'Ione', 'Gus', 'Delphine', 'Ezra', 'Opal'];
D.BOTNAMES = ['Dustwalker', 'Calicoe', 'Ironvein', 'Lonestar', 'Sagebrush', 'Hollowpoint', 'Tumbleweed', 'Whiskeyjack', 'Coldiron', 'Redmesa', 'Sundance', 'Graveltooth', 'Mesquite', 'Bluesky', 'Lanternjaw', 'Copperhead'];

// deterministic rng
D.rng = function (seed) { let s = seed >>> 0 || 1; return function () { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
D.money = function (c) { c = Math.max(0, Math.floor(c)); const d = Math.floor(c / 100), r = c % 100; return '$' + d + '.' + (r < 10 ? '0' : '') + r; };

// item generator: level, rarity, slot (or random), class to fit weapons
D.makeItem = function (rand, lvl, q, slot, cls, uid) {
  slot = slot || D.SLOTS[Math.floor(rand() * D.SLOTS.length)];
  const mains = ['grit', 'might', 'spirit'];
  const main = cls ? (D.CLASSES[cls].main === 'spirit' ? (rand() < 0.75 ? 'spirit' : 'grit') : (rand() < 0.7 ? 'might' : 'grit')) : mains[Math.floor(rand() * 3)];
  const r = D.RARITY[q];
  const budget = Math.max(1, Math.round((2 + lvl * 1.6) * r.m * (slot === 'trinket' ? 0.8 : slot === 'chest' || slot === 'legs' ? 1.15 : 1)));
  const st = {};
  st[main] = Math.max(1, Math.round(budget * 0.65));
  const other = main === 'grit' ? (cls && D.CLASSES[cls].main === 'spirit' ? 'spirit' : 'might') : 'grit';
  st[other] = (st[other] || 0) + Math.max(0, budget - st[main]);
  if (slot !== 'trinket' && slot !== 'weapon') st.armor = Math.round((3 + lvl * 2.2) * (slot === 'chest' ? 1.6 : slot === 'legs' ? 1.3 : 1) * (0.8 + r.m * 0.2));
  if (q >= 2 && rand() < 0.6) st.crit = q === 3 ? 3 : 2; // percent
  let name, it;
  if (slot === 'weapon') {
    const wc = cls || D.CLASS_LIST[Math.floor(rand() * D.CLASS_LIST.length)];
    const base = D.WEAPONS[wc][Math.floor(rand() * 3)];
    const cw = D.CLASSES[wc].weapon;
    const mul = (1 + (lvl - 1) * 0.22) * (0.85 + r.m * 0.25);
    name = (q ? D.ADJ[Math.floor(rand() * D.ADJ.length)] + ' ' : '') + base + (q ? ' ' + D.SUFFIX[main] : '');
    it = { s: slot, n: name, q, l: lvl, st, wc, w: { min: Math.round(cw.min * mul), max: Math.round(cw.max * mul), spd: cw.spd } };
  } else {
    const bases = D.BASES[slot];
    name = (q ? D.ADJ[Math.floor(rand() * D.ADJ.length)] + ' ' : '') + bases[Math.floor(rand() * bases.length)] + (q ? ' ' + D.SUFFIX[main] : '');
    it = { s: slot, n: name, q, l: lvl, st };
  }
  it.v = Math.round((10 + lvl * lvl * 6) * r.m * r.m); // sell value in cents
  it.uid = uid || ('i' + Math.floor(rand() * 1e9).toString(36));
  return it;
};
D.score = function (it, cls) { // how much an item helps a class, for bots and comparisons
  if (!it) return 0; const st = it.st || {}, main = D.CLASSES[cls].main;
  let s = (st[main] || 0) * 2 + (st.grit || 0) * (cls === 'warden' ? 1.6 : 0.8) + (st.armor || 0) * (cls === 'warden' ? 0.25 : 0.1) + (st.crit || 0) * 3;
  if (it.w) s += (it.w.min + it.w.max) / it.w.spd * 1.5;
  return s;
};

if (typeof module !== 'undefined' && module.exports) module.exports = D; else root.WWD = D;
})(typeof self !== 'undefined' ? self : this);
