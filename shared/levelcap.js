// TOMBSTONE: AMERICANA - 0.66: the level cap goes from 20 to 60 for Black Noon Rising.
// - D.MAXLVL 60 and the XP curve to 60 are in data.js (the catalog reads the cap when it loads), the seven new talent
//   rows' levels (24, 30, 36, 42, 48, 54 and 60) in items.js. Every number in the game already grows with level, so
//   monsters, gear, abilities and money carry on to 60 on their own; WoW's ability ranks are that growth here.
// - Three new abilities for every Calling, at 26, 40 and 54, and the seven new talent rows for each.
// - Two faster mounts at the Livery: the Swift Mustang (40) and the Hellfire Charger (60).
// - Charmwork and Lapidary go on past 100 with Expert training from their own teachers, and two new tiers each:
//   Greater (gear of level 30 or more) and Superior (45 or more) Charms; Flawless and Perfect gems.
// - The Bullring and the Flats match riders by bracket (10-19, 20-29 ... 50-59, 60) the way WoW does.
(function (root) {
'use strict';
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('./sim.js') : root.WWS;
const { World, D } = S;
const CMD = World.commands;
const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);

// ---------------- brackets ----------------
D.bracket = (l) => (l >= D.MAXLVL ? Math.floor(D.MAXLVL / 10) : Math.max(1, Math.floor(l / 10)));
D.bracketName = (b) => (b * 10 >= D.MAXLVL ? 'level ' + D.MAXLVL : 'levels ' + b * 10 + ' to ' + (b * 10 + 9));

// ---------------- new abilities ----------------
const dmg = (v, k, x) => Object.assign({ t: 'dmg', v }, k, x || {});
const aura = (a) => ({ t: 'aura', a });
const NEW_AB = {
  // the Warden
  w_anvil: { cls: 'warden', name: 'Anvil Blow', icon: '⚒', lvl: 26, cost: 15, cd: 6, cast: 0, range: 5, tgt: 'enemy', school: 'phys', threat: 3,
    fx: [dmg(20, { wc: 1.3 }), aura({ id: 'dented', name: 'Dented', dur: 12, kind: 'buff', mods: { taken: 0.08 } })],
    desc: 'A two-handed blow that dents a foe\'s hide or iron: it takes 8% more damage for 12 sec.' },
  w_bulwark: { cls: 'warden', name: 'Bulwark of the Damned', icon: '⛨', lvl: 40, cost: 0, cd: 120, cast: 0, range: 0, tgt: 'none', school: 'phys', offgcd: true, threat: 1,
    fx: [{ t: 'aoe', r: 12, at: 'self', fx: [{ t: 'taunt', dur: 3 }] }, { t: 'self', a: { id: 'bulwark', name: 'Bulwark of the Damned', dur: 15, kind: 'buff', mods: { taken: -0.25, mhp: 0.15 } } }],
    desc: 'Call every foe near you onto your shield and stand: 25% less damage taken and 15% more health for 15 sec.' },
  w_rockslide: { cls: 'warden', name: 'Rockslide', icon: '◍', lvl: 54, cost: 30, cd: 20, cast: 0, range: 0, tgt: 'none', school: 'phys', threat: 3,
    fx: [{ t: 'aoe', r: 10, at: 'self', fx: [dmg(30, { wc: 1.0 }), aura({ id: 'stun', name: 'Buried', dur: 1.5, kind: 'stun' })] }],
    desc: 'Bring the ground down on everything around you, burying them for 1.5 sec.' },
  // the Gunslinger
  g_silver: { cls: 'gunslinger', name: 'Silver Bullet', icon: '◉', lvl: 26, cost: 30, cd: 12, cast: 0, range: 34, tgt: 'enemy', school: 'phys',
    fx: [dmg(34, { wc: 2.4 })], desc: 'The blessed round you keep for something worse than a man.' },
  g_storm: { cls: 'gunslinger', name: 'Bullet Storm', icon: '✺', lvl: 40, cost: 45, cd: 15, cast: 0, range: 26, tgt: 'enemy', school: 'phys',
    fx: [{ t: 'aoe', r: 8, at: 'target', fx: [dmg(6, { wc: 0.45, hits: 3 })] }], desc: 'Empty both guns into a crowd: three shots into everything near your target.' },
  g_highnoon: { cls: 'gunslinger', name: 'High Noon', icon: '☀', lvl: 54, cost: 0, cd: 120, cast: 0, range: 0, tgt: 'none', school: 'phys', offgcd: true,
    fx: [{ t: 'self', a: { id: 'highnoon', name: 'High Noon', dur: 12, kind: 'buff', mods: { crit: 0.2, done: 0.2 } } }],
    desc: 'The clock strikes twelve: 20% more critical chance and 20% more damage for 12 sec.' },
  // the Lamplighter
  l_vigil: { cls: 'lamplighter', name: 'Vigil Lamps', icon: '❂', lvl: 26, cost: 28, cd: 10, cast: 0, range: 0, tgt: 'none', school: 'holy',
    fx: [{ t: 'aoe', r: 20, at: 'self', friendly: true, fx: [{ t: 'heal', v: 36, coef: 0.7 }] }], desc: 'Light a lamp for every friend near you, healing them all.' },
  l_purge: { cls: 'lamplighter', name: 'Cleansing Fire', icon: '✷', lvl: 40, cost: 22, cd: 12, cast: 0, range: 0, tgt: 'none', school: 'holy',
    fx: [{ t: 'aoe', r: 12, at: 'self', fx: [dmg(30, { coef: 0.8 }), aura({ id: 'scorched', name: 'Scorched', dur: 4, kind: 'slow', v: 0.3 })] }],
    desc: 'Holy fire burns out around you, scorching and slowing every foe.' },
  l_rekindle: { cls: 'lamplighter', name: 'Second Dawn', icon: '☼', lvl: 54, cost: 30, cd: 90, cast: 0, range: 32, tgt: 'friend', school: 'holy',
    fx: [{ t: 'heal', v: 240, coef: 3.6 }, aura({ id: 'rekindle', name: 'Second Dawn', dur: 12, kind: 'shield', v: 70, coef: 1.4 })],
    desc: 'A great heal, and a ward of morning light that soaks up damage for 12 sec.' },
  // the Hexer
  h_nightshade: { cls: 'hexer', name: 'Nightshade Curse', icon: '☣', lvl: 26, cost: 14, cd: 0, cast: 0, range: 30, tgt: 'enemy', school: 'shadow',
    fx: [aura({ id: 'nightshade', name: 'Nightshade', dur: 18, kind: 'dot', v: 16, every: 3, coef: 0.45, school: 'shadow' })], desc: 'A slow poison of the soul.' },
  h_ledger: { cls: 'hexer', name: 'Collect the Debt', icon: '✠', lvl: 40, cost: 20, cd: 10, cast: 2.2, range: 30, tgt: 'enemy', school: 'shadow',
    fx: [dmg(44, { coef: 1.5 }), { t: 'selfheal', v: 20, coef: 0.5 }], desc: 'Call in what the foe owes the dark, and keep a little for yourself.' },
  h_deadhand: { cls: 'hexer', name: 'Aces and Eights', icon: '♠', lvl: 54, cost: 28, cd: 30, cast: 0, range: 30, tgt: 'enemy', school: 'shadow',
    fx: [{ t: 'aoe', r: 9, at: 'target', fx: [dmg(30, { coef: 0.9 }), aura({ id: 'stun', name: 'Dealt Out', dur: 2, kind: 'stun' })] }],
    desc: 'Deal the dead man\'s hand to your target and everything near it: they stand stunned for 2 sec.' },
  // the Drifter
  d_rattler: { cls: 'drifter', name: 'Rattlesnake Kiss', icon: '✂', lvl: 26, cost: 25, cd: 6, cast: 0, range: 5, tgt: 'enemy', school: 'phys',
    fx: [dmg(8, { wc: 0.7 }), aura({ id: 'rattler', name: 'Rattler Venom', dur: 12, kind: 'dot', v: 12, every: 2, coef: 0.3 })], desc: 'A venom-dipped blade. The poison does the rest.' },
  d_howl: { cls: 'drifter', name: 'Howl of the Pack', icon: '♞', lvl: 40, cost: 0, cd: 60, cast: 0, range: 0, tgt: 'none', school: 'phys', offgcd: true,
    fx: [{ t: 'aoe', r: 20, at: 'self', friendly: true, fx: [aura({ id: 'howl', name: 'Howl of the Pack', dur: 15, kind: 'buff', mods: { done: 0.08, speed: 0.1 } })] }],
    desc: 'You and every friend near you run 10% faster and hit 8% harder for 15 sec.' },
  d_devil: { cls: 'drifter', name: 'Dust Devil', icon: '✶', lvl: 54, cost: 40, cd: 14, cast: 0, range: 0, tgt: 'none', school: 'phys',
    fx: [{ t: 'aoe', r: 8, at: 'self', fx: [dmg(9, { wc: 0.6, hits: 3 })] }], desc: 'Spin through everything around you, three cuts each.' },
  // the Union Soldier
  us_skirmish: { cls: 'usoldier', name: 'Skirmish Line', icon: '✺', lvl: 26, cost: 25, cd: 10, cast: 0, range: 30, tgt: 'enemy', school: 'phys',
    fx: [{ t: 'aoe', r: 7, at: 'target', fx: [dmg(12, { wc: 0.8 }), aura({ id: 'pinned', name: 'Pinned', dur: 4, kind: 'slow', v: 0.3 })] }], desc: 'Fire by file into a group, pinning them down.' },
  us_gatling: { cls: 'usoldier', name: 'Gatling Gun', icon: '❋', lvl: 40, cost: 50, cd: 18, cast: 0, range: 28, tgt: 'enemy', school: 'phys',
    fx: [dmg(4, { wc: 0.38, hits: 8 })], desc: 'Dr. Gatling\'s crank gun: eight rounds as fast as you can turn it.' },
  us_review: { cls: 'usoldier', name: 'Grand Review', icon: '♫', lvl: 54, cost: 0, cd: 120, cast: 0, range: 0, tgt: 'none', school: 'phys', offgcd: true,
    fx: [{ t: 'aoe', r: 20, at: 'self', friendly: true, fx: [aura({ id: 'review', name: 'Grand Review', dur: 15, kind: 'buff', mods: { done: 0.12, taken: -0.1 } })] }],
    desc: 'Dress the ranks: every friend near you hits 12% harder and takes 10% less for 15 sec.' },
  // the Confederate Soldier
  cs_bushwhack: { cls: 'csoldier', name: 'Bushwhack', icon: '➶', lvl: 26, cost: 25, cd: 12, cast: 0, range: 30, tgt: 'enemy', school: 'phys',
    fx: [dmg(18, { wc: 1.4 }), aura({ id: 'stun', name: 'Ambushed', dur: 1.2, kind: 'stun' })], desc: 'A shot from cover that leaves the foe reeling.' },
  cs_williams: { cls: 'csoldier', name: 'Williams Gun', icon: '❋', lvl: 40, cost: 50, cd: 18, cast: 0, range: 28, tgt: 'enemy', school: 'phys',
    fx: [dmg(4, { wc: 0.38, hits: 8 })], desc: 'Captain Williams\'s crank gun from Lynchburg: eight rounds as fast as you can turn it.' },
  cs_hope: { cls: 'csoldier', name: 'Forlorn Hope', icon: '❖', lvl: 54, cost: 0, cd: 120, cast: 0, range: 0, tgt: 'none', school: 'phys', offgcd: true,
    fx: [{ t: 'self', a: { id: 'hope', name: 'Forlorn Hope', dur: 10, kind: 'buff', mods: { done: 0.3, taken: -0.15 } } }],
    desc: 'Lead the first rush into the breach: 30% more damage and 15% less taken for 10 sec.' },
  // the Mad Scientist
  ms_chain: { cls: 'madsci', name: 'Voltaic Chain', icon: '↯', lvl: 26, cost: 18, cd: 8, cast: 0, range: 30, tgt: 'enemy', school: 'shock',
    fx: [dmg(26, { coef: 0.9 }), { t: 'aoe', r: 7, at: 'target', fx: [dmg(14, { coef: 0.5 })] }], desc: 'Lightning that leaps from the target to everything near it.' },
  ms_mist: { cls: 'madsci', name: 'Aether Mist', icon: '❂', lvl: 40, cost: 28, cd: 10, cast: 0, range: 0, tgt: 'none', school: 'shock',
    fx: [{ t: 'aoe', r: 20, at: 'self', friendly: true, fx: [{ t: 'heal', v: 36, coef: 0.7 }] }], desc: 'An atomized tonic that heals every friend near you.' },
  ms_lazarus: { cls: 'madsci', name: 'Lazarus Engine', icon: '✷', lvl: 54, cost: 30, cd: 90, cast: 0, range: 32, tgt: 'friend', school: 'shock',
    fx: [{ t: 'heal', v: 240, coef: 3.6 }, aura({ id: 'lazarus', name: 'Lazarus Engine', dur: 12, kind: 'shield', v: 70, coef: 1.4 })],
    desc: 'Kick a friend\'s heart back into rhythm: a great heal and a crackling field that soaks up damage for 12 sec.' },
};
for (const id in NEW_AB) { D.ABILITIES[id] = NEW_AB[id]; if (!D.CLASS_ABILITIES[NEW_AB[id].cls].includes(id)) D.CLASS_ABILITIES[NEW_AB[id].cls].push(id); }
D.NEW_ABILITIES_66 = Object.keys(NEW_AB);

// ---------------- talents, levels 24 to 60 ----------------
const pc = (v) => Math.round(Math.abs(v) * 100);
const isHeal = (A) => JSON.stringify(A.fx).match(/"t":"(heal|selfheal)"|"kind":"(hot|shield)"/) && !JSON.stringify(A.fx).match(/"t":"dmg"/);
function describe(m, cls) {
  const R = D.CLASSES[cls].rname, out = [], an = (a) => (D.ABILITIES[a] ? D.ABILITIES[a].name : a);
  for (const k in m) {
    const v = m[k];
    if (k === 'ab') for (const a in v) out.push(an(a) + (isHeal(D.ABILITIES[a] || {}) ? ' heals ' + pc(v[a]) + '% more.' : ' deals ' + pc(v[a]) + '% more damage.'));
    else if (k === 'cdr') for (const a in v) out.push(an(a) + ' cooldown -' + v[a] + ' sec.');
    else if (k === 'costAb') for (const a in v) out.push(an(a) + ' costs ' + (-v[a]) + ' less ' + R + '.');
    else if (k === 'castAb') for (const a in v) out.push(an(a) + ' casts ' + (-v[a]) + ' sec faster.');
    else out.push({ hpPct: '+' + pc(v) + '% max health.', dmgPct: '+' + pc(v) + '% damage.', healPct: '+' + pc(v) + '% healing done.', critAdd: '+' + pc(v) + '% critical chance.',
      critDmg: 'Critical hits deal ' + pc(v) + '% more.', armorPct: '+' + pc(v) + '% armor.', threatPct: '+' + pc(v) + '% threat from everything you do.',
      regenRes: R + ' comes back ' + pc(v) + '% faster.', resGain: 'Generate ' + pc(v) + '% more ' + R + '.', speedPct: '+' + pc(v) + '% run speed.',
      costPct: 'Abilities cost ' + pc(v) + '% less ' + R + '.', healTaken: '+' + pc(v) + '% healing received.', regenPct: 'Regain ' + Math.round(v * 200) + '% health every 2 sec in combat.' }[k]);
  }
  return out.join(' ');
}
const ROWS = {
  warden: [
    [['Granite Hide', { armorPct: 0.12 }], ['Anvil Strike', { ab: { w_anvil: 0.3 } }], ['Bad Blood', { threatPct: 0.3, dmgPct: 0.03 }]],
    [['Ox Blood', { hpPct: 0.1 }], ['Long Grudge', { cdr: { holdline: 10, roar: 15 } }], ['Fury Well', { resGain: 0.2 }]],
    [['Mountain Root', { regenPct: 0.006 }], ['Hammerfall', { ab: { w_rockslide: 0.3, quake: 0.2 } }], ['Bone Breaker', { critAdd: 0.04 }]],
    [['Bulwark Born', { cdr: { w_bulwark: 30 } }], ['Iron Will', { healTaken: 0.15 }], ['Hard Hitter', { dmgPct: 0.08 }]],
    [['Tombstone Hide', { armorPct: 0.1, hpPct: 0.05 }], ['Shield Wall', { ab: { bash: 0.3, w_anvil: 0.2 } }], ['Bloodletter', { critDmg: 0.2 }]],
    [['Unyielding', { hpPct: 0.12 }], ['Hoarded Fury', { costAb: { cleave: -8, quake: -8 } }], ['Herald of Fury', { threatPct: 0.3, resGain: 0.1 }]],
    [['Last Man Standing', { hpPct: 0.1, armorPct: 0.1 }], ['Avalanche', { ab: { w_rockslide: 0.5 }, cdr: { w_rockslide: 6 } }], ['Warlord', { dmgPct: 0.1, critAdd: 0.03 }]],
  ],
  gunslinger: [
    [['Silver Tongue', { ab: { g_silver: 0.3 } }], ['Speed Loader', { regenRes: 0.15 }], ['Thick Skin', { hpPct: 0.08 }]],
    [['Sharp Eye', { critAdd: 0.04 }], ['Hammer Back', { ab: { fan: 0.25 }, costAb: { fan: -8 } }], ['Light Foot', { speedPct: 0.08 }]],
    [['Bullet Hell', { ab: { g_storm: 0.3 } }], ['Rattlesnake Aim', { castAb: { aimed: -0.4 } }], ['Cold Blood', { critDmg: 0.2 }]],
    [['Long Shadow', { cdr: { deadeye: 15, g_highnoon: 30 } }], ['Ricochet Master', { ab: { trickshot: 0.3 } }], ['Survivor', { healTaken: 0.1, hpPct: 0.05 }]],
    [['Hollow Point', { dmgPct: 0.08 }], ['Steady Breath', { costPct: -0.08 }], ['Duck and Cover', { cdr: { dustoff: 10 } }]],
    [['Silver Storm', { ab: { g_silver: 0.25, g_storm: 0.2 } }], ['Hawk\'s Eye', { critAdd: 0.05 }], ['Iron Lung', { hpPct: 0.1 }]],
    [['High Noon Legend', { cdr: { g_highnoon: 45 }, dmgPct: 0.05 }], ['Deadliest Draw', { ab: { quickdraw: 0.3, aimed: 0.3 } }], ['Fastest Gun', { critDmg: 0.25, critAdd: 0.02 }]],
  ],
  lamplighter: [
    [['Steady Wick', { ab: { mend: 0.2 } }], ['Trimmed Lamp', { costPct: -0.08 }], ['Burning Faith', { ab: { sunwick: 0.25 } }]],
    [['Vigil Keeper', { ab: { l_vigil: 0.3 } }], ['Lamp Oil', { regenRes: 0.15 }], ['Hearthside', { hpPct: 0.08 }]],
    [['Quick Wick', { castAb: { mend: -0.3 } }], ['Purifying Fire', { ab: { l_purge: 0.3, halo: 0.2 } }], ['Warm Hands', { healPct: 0.06 }]],
    [['Long Dawn', { cdr: { dawn: 15 } }], ['Leaded Glass', { ab: { ward: 0.3 } }], ['Ember Ward', { healTaken: 0.12 }]],
    [['Harbor Light', { ab: { beacon: 0.3, l_vigil: 0.15 } }], ['Saint\'s Patience', { critAdd: 0.05 }], ['Mercy', { healPct: 0.08 }]],
    [['Morning Comes', { cdr: { l_rekindle: 30 } }], ['Bright Spark', { critAdd: 0.04 }], ['Lamp Guard', { hpPct: 0.1, armorPct: 0.1 }]],
    [['Undying Flame', { healPct: 0.1, costPct: -0.05 }], ['Dawn Everlasting', { ab: { l_rekindle: 0.4, dawn: 0.25 } }], ['Holy Wrath', { dmgPct: 0.12 }]],
  ],
  hexer: [
    [['Nightshade Garden', { ab: { h_nightshade: 0.3 } }], ['Dark Ink', { ab: { hexbolt: 0.2 } }], ['Ward of Bone', { ab: { boneward: 0.3 } }]],
    [['Deep Draught', { ab: { drain: 0.3 } }], ['Hasty Hex', { castAb: { hexbolt: -0.3 } }], ['Cold Blooded', { hpPct: 0.08 }]],
    [['Debt Collector', { ab: { h_ledger: 0.3 } }], ['Plague Wind', { ab: { blight: 0.25, swarm: 0.25 } }], ['Thin Ink', { costPct: -0.1 }]],
    [['Grip of the Grave', { cdr: { grasp: 6 } }], ['Cursed Luck', { critAdd: 0.05 }], ['Bone Pile', { healTaken: 0.1, hpPct: 0.05 }]],
    [['Black Ledger', { dmgPct: 0.08 }], ['Ink Well', { regenRes: 0.2 }], ['Withering Look', { ab: { wither: 0.4 } }]],
    [['Dead Man\'s Draw', { ab: { h_deadhand: 0.3 }, cdr: { h_deadhand: 8 } }], ['Gambler\'s Edge', { critDmg: 0.25 }], ['Tombward', { hpPct: 0.1 }]],
    [['Black Noon Pact', { dmgPct: 0.1, costPct: -0.05 }], ['The House Wins', { ab: { h_ledger: 0.3, h_nightshade: 0.3 } }], ['Bone Throne', { cdr: { boneward: 12 }, hpPct: 0.08 }]],
  ],
  drifter: [
    [['Snake Bite', { ab: { d_rattler: 0.3 } }], ['Far Throw', { ab: { toss: 0.3 } }], ['Tough Hide', { hpPct: 0.08 }]],
    [['Pack Leader', { cdr: { d_howl: 20 } }], ['Whetstone', { critAdd: 0.04 }], ['Second Breath', { regenRes: 0.15 }]],
    [['Whirlwind', { ab: { d_devil: 0.3 } }], ['Bleeding Heart', { ab: { gut: 0.35 } }], ['Eel Skin', { cdr: { sidestep: 8 } }]],
    [['Wolf Pack', { dmgPct: 0.06, speedPct: 0.05 }], ['Knife Juggler', { ab: { flurry: 0.3 } }], ['Scar Tissue', { healTaken: 0.1, armorPct: 0.1 }]],
    [['Big Cat', { cdr: { pounce: 6 } }], ['Rattler\'s Patience', { costPct: -0.08 }], ['Gutter Knife', { critDmg: 0.2 }]],
    [['Sand Cyclone', { ab: { d_devil: 0.25 }, costAb: { d_devil: -10 } }], ['Venom Sac', { ab: { d_rattler: 0.3, gut: 0.2 } }], ['Leather Neck', { hpPct: 0.1 }]],
    [['Lord of the Dust', { dmgPct: 0.1, critAdd: 0.03 }], ['Ghost of the Trail', { cdr: { vanish: 15 }, speedPct: 0.08 }], ['Hide of the Bear', { hpPct: 0.1, armorPct: 0.1 }]],
  ],
  usoldier: [
    [['Skirmish Drill', { ab: { us_skirmish: 0.3 } }], ['Ramrod Drill', { regenRes: 0.15 }], ['Sound Constitution', { hpPct: 0.08 }]],
    [['Sharpshooters', { critAdd: 0.04 }], ['Massed Canister', { ab: { us_canister: 0.3 } }], ['Earthworks', { cdr: { us_entrench: 10 } }]],
    [['Rapid Fire', { ab: { us_gatling: 0.3 } }], ['Steel and Nerve', { ab: { us_bayonet: 0.3 } }], ['Veteran\'s Calm', { costPct: -0.08 }]],
    [['Fixed Bayonets', { cdr: { us_charge: 5 } }], ['Long Range', { ab: { us_minie: 0.25 } }], ['Field Hospital', { healTaken: 0.12 }]],
    [['Iron Brigade', { hpPct: 0.06, armorPct: 0.1 }], ['Gatling Crew', { costAb: { us_gatling: -10 } }], ['Sharps Rifleman', { critDmg: 0.2 }]],
    [['Army of the Potomac', { cdr: { us_review: 30 } }], ['Bucktails', { dmgPct: 0.08 }], ['Salt Pork', { hpPct: 0.1 }]],
    [['The Union Forever', { ab: { us_review: 0.5 }, dmgPct: 0.05 }], ['Hornet\'s Nest', { ab: { us_gatling: 0.25, us_canister: 0.25 } }], ['Rock of Chickamauga', { hpPct: 0.1, armorPct: 0.1 }]],
  ],
  csoldier: [
    [['Bushwhacker', { ab: { cs_bushwhack: 0.3 } }], ['Ramrod Drill', { regenRes: 0.15 }], ['Hard Living', { hpPct: 0.08 }]],
    [['Sharpshooters', { critAdd: 0.04 }], ['Double Grape', { ab: { cs_grape: 0.3 } }], ['Breastworks', { cdr: { cs_stonewall: 10 } }]],
    [['Rapid Fire', { ab: { cs_williams: 0.3 } }], ['Steel and Grit', { ab: { cs_bayonet: 0.3 } }], ['Short Rations', { costPct: -0.08 }]],
    [['Foot Cavalry', { cdr: { cs_charge: 5 }, speedPct: 0.04 }], ['Long Range', { ab: { cs_whitworth: 0.25 } }], ['Field Hospital', { healTaken: 0.12 }]],
    [['Stonewall Brigade', { hpPct: 0.06, armorPct: 0.1 }], ['Gun Crew', { costAb: { cs_williams: -10 } }], ['Whitworth Marksman', { critDmg: 0.2 }]],
    [['Last Volley', { cdr: { cs_hope: 30 } }], ['Partisan Rangers', { dmgPct: 0.08 }], ['Parched Corn', { hpPct: 0.1 }]],
    [['Into the Breach', { ab: { cs_hope: 0.5 }, dmgPct: 0.05 }], ['Devil\'s Den', { ab: { cs_williams: 0.25, cs_grape: 0.25 } }], ['Stone Wall', { hpPct: 0.1, armorPct: 0.1 }]],
  ],
  madsci: [
    [['Stable Formula', { ab: { ms_tonic: 0.2 } }], ['Efficient Coils', { costPct: -0.08 }], ['Overcharge', { ab: { ms_arc: 0.25 } }]],
    [['Chain Reaction', { ab: { ms_chain: 0.3 } }], ['Battery Bank', { regenRes: 0.15 }], ['Gutta-Percha Apron', { hpPct: 0.08 }]],
    [['Fast Titration', { castAb: { ms_tonic: -0.3 } }], ['Atomizer', { ab: { ms_mist: 0.3, ms_field: 0.2 } }], ['Precise Dosage', { healPct: 0.06 }]],
    [['Quick Jolt', { cdr: { ms_jolt: 15 } }], ['Thicker Glass', { ab: { ms_leyden: 0.3 } }], ['Insulated Coat', { healTaken: 0.12 }]],
    [['Wireless Power', { ab: { ms_coil: 0.3 } }], ['Happy Accident', { critAdd: 0.05 }], ['Bedside Manner', { healPct: 0.08 }]],
    [['Lazarus Protocol', { cdr: { ms_lazarus: 30 } }], ['Arc Welding', { dmgPct: 0.08 }], ['Rubber Boots', { hpPct: 0.1, armorPct: 0.1 }]],
    [['Endless Battery', { healPct: 0.1, costPct: -0.05 }], ['Spark of Life', { ab: { ms_lazarus: 0.4, ms_jolt: 0.25 } }], ['Galvanic Wrath', { dmgPct: 0.12 }]],
  ],
};
for (const cls in ROWS) {
  const T = D.TALENTS[cls]; if (!T) continue;
  T.length = Math.min(T.length, 7);
  for (const row of ROWS[cls]) T.push(row.map(([n, m]) => ({ n, d: describe(m, cls), m })));
}

// ---------------- mounts ----------------
D.MOUNTS.mustang = { n: 'Swift Mustang', lvl: 40, price: 9000, speed: 1.3, d: 'A wild-caught buckskin mustang, broke by the best wrangler in the territory. Run 130% faster.' };
D.MOUNTS.charger = { n: 'Hellfire Charger', lvl: 60, price: 50000, speed: 1.6, d: 'Black as Black Noon, with coals for eyes, and it never tires. Run 160% faster.' };
for (const k of ['mustang', 'charger']) D.AURA_SPEED['m_' + k] = D.MOUNTS[k].speed;

// ---------------- Charmwork and Lapidary past 100 ----------------
if (D.PROFS.charmwork) { D.PROFS.charmwork.expert = 'charmer'; D.PROFS.lapidary.expert = 'lapidary'; }
const CH2 = {
  ch2_chest: ['Greater Charm of Hardiness', 'chest', { grit: 10 }, 110, { witchbone: 1, spiritess: 2 }],
  ch2_back: ['Greater Charm of the Thick Hide', 'back', { armor: 55 }, 115, { spiritess: 3 }],
  ch2_feet: ['Greater Charm of the Long Trail', 'feet', { grit: 7 }, 120, { witchbone: 1, spiritess: 2 }],
  ch2_wgun: ['Greater Charm of the Gun', 'weapon', { might: 9 }, 130, { witchbone: 2, spiritess: 2 }],
  ch2_wlamp: ['Greater Charm of the Lamp', 'weapon', { spirit: 9 }, 130, { witchbone: 2, spiritess: 2 }],
  ch2_wrgun: ['Greater Charm of the Steady Wrist', 'wrist', { might: 6 }, 140, { witchbone: 1, spiritess: 3 }],
  ch2_wrlamp: ['Greater Charm of the Quiet Wrist', 'wrist', { spirit: 6 }, 140, { witchbone: 1, spiritess: 3 }],
  ch2_hands: ['Greater Charm of Quick Hands', 'hands', { haste: 4 }, 150, { witchbone: 3 }],
  ch2_legs: ['Greater Charm of the Iron Knee', 'legs', { grit: 9 }, 160, { witchbone: 2, spiritess: 3 }],
};
const CH3 = {
  ch3_chest: ['Superior Charm of Hardiness', 'chest', { grit: 16 }, 170, { nooncrystal: 1, witchbone: 2 }],
  ch3_back: ['Superior Charm of the Thick Hide', 'back', { armor: 90 }, 175, { nooncrystal: 1, spiritess: 4 }],
  ch3_wgun: ['Superior Charm of the Gun', 'weapon', { might: 15 }, 185, { nooncrystal: 2, witchbone: 2 }],
  ch3_wlamp: ['Superior Charm of the Lamp', 'weapon', { spirit: 15 }, 185, { nooncrystal: 2, witchbone: 2 }],
  ch3_hands: ['Superior Charm of Quick Hands', 'hands', { haste: 6 }, 190, { nooncrystal: 1, witchbone: 3 }],
  ch3_legs: ['Superior Charm of the Iron Knee', 'legs', { grit: 14 }, 190, { nooncrystal: 1, witchbone: 3 }],
  ch3_wcrit: ['Superior Charm of the Sure Shot', 'weapon', { crit: 4 }, 200, { nooncrystal: 2, witchbone: 3 }],
  ch3_head: ['Superior Charm of the Clear Eye', 'head', { crit: 4 }, 200, { nooncrystal: 2, witchbone: 2 }],
};
for (const [tbl, il] of [[CH2, 30], [CH3, 45]]) for (const id in tbl) {
  const [n, slot, st, s, m] = tbl[id];
  D.CHARMS[id] = { n, slot, st, il };
  D.RECIPES['cw_' + id] = { p: 'charmwork', s, n, m, out: { charm: id } };
}
const GEM2 = {
  g2_turq: ['Flawless Turquoise', { grit: 8 }, '#40c8b8', 110, { r_turq: 3 }, 'g_turq'],
  g2_garnet: ['Flawless Garnet', { might: 6 }, '#c03030', 120, { r_garnet: 3 }, 'g_garnet'],
  g2_moon: ['Flawless Moonstone', { spirit: 6 }, '#d8e0f0', 120, { r_moon: 3 }, 'g_moon'],
  g2_jet: ['Flawless Jet', { crit: 2 }, '#4a4a58', 150, { r_jet: 3 }, 'g_jet'],
  g2_opal: ['Flawless Fire Opal', { haste: 2 }, '#ff8030', 160, { r_opal: 3 }, 'g_opal'],
  g3_bgun: ['Perfect Bloodstone of the Gun', { might: 6, grit: 6 }, '#4a8040', 190, { r_blood: 2, r_garnet: 2 }, 'g_bgun'],
  g3_blamp: ['Perfect Bloodstone of the Lamp', { spirit: 6, grit: 6 }, '#4a8040', 190, { r_blood: 2, r_moon: 2 }, 'g_blamp'],
};
for (const id in GEM2) {
  const [n, st, col, s, m, ico] = GEM2[id];
  D.GEMS[id] = { n, st, col, ico };
  D.RECIPES['lp_' + id] = { p: 'lapidary', s, n, m, out: { gem: id } };
}
// a Greater or Superior Charm takes to gear of its level and up
const baseCharm = CMD.charm;
CMD.charm = function (w, p, m) {
  const ch = p.ch; if (!ch || p.dead || typeof m.b !== 'number') return baseCharm(w, p, m);
  const c = ch.bags[m.b], Cd = c && c.k === 'charm' && own(D.CHARMS, c.id) ? D.CHARMS[c.id] : null;
  if (Cd && Cd.il) {
    const slot = typeof m.s === 'string' ? m.s : Cd.slot, it = ch.eq && ch.eq[slot];
    if (it && (it.il || it.l || 1) < Cd.il) return w.msg(p.id, Cd.n + ' takes only to gear of level ' + Cd.il + ' or higher.', 'err');
  }
  return baseCharm(w, p, m);
};
// gear from level 30 up unmakes into a little more
const baseYield = D.unmakeYield;
if (baseYield) D.unmakeYield = function (it, rr) {
  const out = baseYield(it, rr), l = it.il || it.l || 1;
  if (l >= 30) for (const k in out) out[k] += l >= 45 ? 2 : 1;
  return out;
};

// ---------------- brackets in the Bullring and the Flats ----------------
// (worldevents.js and pvp.js read D.bracket when they pair up a line)
World.meHooks.push(function (w, p, me) { me.br = D.bracket(p.ch.lvl); });
})(typeof window !== 'undefined' ? window : globalThis);
