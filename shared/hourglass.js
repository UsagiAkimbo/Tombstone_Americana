// TOMBSTONE: AMERICANA - 0.68: the Gilded Hourglass, Black Noon Rising's first raid (10 riders, level 40), on C Street in
// Virginia City. The finest gambling hall on the Comstock, and the counting house of the Red Widow's trade: the Widow's
// Kiss goes out of it to the silver kings, and their silver comes back in. Five bosses: Big Ox Mulvaney at the door, the
// Faro Queen in the high-stakes parlor, the croupier and his Wheel of Fortune, the Vault Widow in the counting house, and
// the owner, B. "Bullion" Blackwood: an ogre in a black frock coat, a red waistcoat with gold buttons and a black bowler,
// who came west with the Black Noon and has been buying the Comstock one bad debt at a time.
// Each boss drops three pieces (Blackwood four, with one legendary chance), and each loots once a week per rider.
(function (root) {
'use strict';
const isNode = typeof require === 'function' && typeof module !== 'undefined';
const S = isNode ? require('./sim.js') : root.WWS;
const C = isNode ? require('./content.js') : root.WWC;
const { World, D, W } = S;
const M = 'comstock', RG = 'hourglass';
if (!W.CS_RAIDDOOR) return;

// walkable rectangles [x0, z0, x1, z1]; neighbours overlap
W.HOURGLASS = [
  [-10, -6, 10, 14],        // the vestibule, off C Street
  [-34, -50, 34, -4],       // the saloon floor: the long bar, the faro tables, the stage for the band
  [-26, -82, 26, -46],      // the high-stakes parlor
  [22, -78, 80, -62],       // the gallery east
  [72, -124, 132, -56],     // the roulette room
  [92, -172, 112, -120],    // the stair down
  [52, -242, 152, -168],    // the counting house and the vault
  [86, -272, 118, -238],    // the private passage
  [40, -356, 164, -268],    // Blackwood's parlor, with the ring where debts are settled
];
W.ROOMS[RG] = W.HOURGLASS;
W.HG_START = { x: 0, z: 8 };
W.HG_EXIT = { x: 0, z: 12 };
W.HG_SPAWNS = [
  ['hg_tough', -20, -18], ['hg_tough', 20, -18], ['hg_dealer', -24, -32], ['hg_dealer', 24, -32], ['hg_tough', -10, -40], ['hg_tough', 10, -40],
  ['hg_ox', 0, -30],
  ['hg_sharp', -16, -60], ['hg_sharp', 16, -60], ['hg_dealer', -18, -74], ['hg_dealer', 18, -74],
  ['hg_faro', 0, -70],
  ['hg_tough', 40, -70], ['hg_tough', 62, -70],
  ['hg_dealer', 84, -70], ['hg_dealer', 120, -70], ['hg_sharp', 84, -110], ['hg_sharp', 120, -110],
  ['hg_wheel', 102, -92],
  ['hg_guard', 98, -140], ['hg_guard', 106, -150],
  ['hg_guard', 66, -180], ['hg_guard', 138, -180], ['hg_widowling', 64, -226], ['hg_widowling', 140, -226], ['hg_widowling', 80, -230], ['hg_widowling', 124, -230],
  ['hg_vault', 102, -208],
  ['hg_guard', 96, -256], ['hg_guard', 108, -256],
  ['hg_tough', 60, -290], ['hg_tough', 144, -290], ['hg_guard', 60, -336], ['hg_guard', 144, -336],
  ['hg_blackwood', 102, -320],
];
const BOSSES = ['hg_ox', 'hg_faro', 'hg_wheel', 'hg_vault', 'hg_blackwood'];
D.HG_BOSSES = BOSSES;
const rd = { dng: true, raid: true };
const X = (o) => Object.assign(o, rd);
Object.assign(D.MOBS, {
  hg_tough: X({ n: 'House Tough', kind: 'human', lvl: [39, 39], model: 'human', col: 0x2a1010, hat: 0x141010, kerchief: 0xc02020, look: 'bowler', elite: true, hpMul: 3, speed: 1.0, atk: 2.8, social: 16, aggro: 14 }),
  hg_dealer: X({ n: 'Hourglass Dealer', kind: 'human', lvl: [39, 39], model: 'human', col: 0x101010, hat: null, kerchief: 0xd0b040, elite: true, hpMul: 2.6, ranged: 22, speed: 1.0, atk: 2.7, social: 16, aggro: 13, school: 'shadow' }),
  hg_sharp: X({ n: 'Card Sharp', kind: 'human', lvl: [39, 40], model: 'human', col: 0x3a1a2a, hat: 0x1a0a14, look: 'tophat', elite: true, hpMul: 2.6, ranged: 24, speed: 1.05, atk: 2.8, social: 16, aggro: 13 }),
  hg_guard: X({ n: 'Vault Guard', kind: 'human', lvl: [40, 40], model: 'human', col: 0x1a1a24, hat: 0x0e0e14, kerchief: 0xc02020, look: 'cap', elite: true, hpMul: 3.2, ranged: 24, speed: 1.0, atk: 2.9, social: 16, aggro: 14 }),
  hg_widowling: X({ n: 'Vault Widowling', kind: 'spider', lvl: [40, 40], model: 'spider', beast: 'spider', col: 0x140808, glow: 0xd01818, scale: 1.3, elite: true, hpMul: 2.8, speed: 1.1, atk: 2.7, social: 16, aggro: 13, school: 'shadow' }),
  hg_bruiser: X({ n: 'House Bruiser', kind: 'human', lvl: [39, 39], model: 'human', col: 0x2a1a14, hat: 0x141010, look: 'bowler', speed: 1.05, atk: 2.4, social: 0, aggro: 25, noloot: true }),
  hg_shark: X({ n: 'Card Shark', kind: 'human', lvl: [39, 39], model: 'human', col: 0x3a1a2a, hat: 0x1a0a14, look: 'tophat', ranged: 22, speed: 1.05, atk: 2.4, social: 0, aggro: 25, noloot: true }),
  hg_shill: X({ n: 'Roulette Shill', kind: 'human', lvl: [40, 40], model: 'human', col: 0x5a1010, hat: null, kerchief: 0xd0b040, speed: 1.05, atk: 2.4, social: 0, aggro: 25, noloot: true }),
  hg_egg: X({ n: 'Vault Hatchling', kind: 'spider', lvl: [40, 40], model: 'spider', beast: 'spider', col: 0x3a0808, glow: 0xff3030, scale: 0.55, speed: 1.2, atk: 2.0, social: 0, aggro: 25, noloot: true }),
  hg_debtor: X({ n: 'Indebted Silver King', kind: 'human', lvl: [40, 40], model: 'human', col: 0x2a2a3a, hat: 0x141420, look: 'tophat', hunch: true, speed: 1.0, atk: 2.5, social: 0, aggro: 25, noloot: true }),
  hg_ox: X({ n: 'Big Ox Mulvaney, the Door Man', kind: 'human', lvl: [40, 40], model: 'human', col: 0x2a1410, hat: 0x101010, kerchief: 0xc02020, look: 'bowler', elite: true, boss: true, scale: 2.4, speed: 0.95, atk: 2.9, social: 0, aggro: 22, hpMul: 60 }),
  hg_faro: X({ n: 'Delphine Ashby, the Faro Queen', kind: 'human', lvl: [40, 40], model: 'human', col: 0x101010, hat: null, kerchief: 0xd0b040, skirt: true, sex: 'f', elite: true, boss: true, scale: 1.8, ranged: 26, speed: 1.0, atk: 2.9, social: 0, aggro: 22, school: 'shadow', hpMul: 62 }),
  hg_wheel: X({ n: 'Croupier Sebastien Mott', kind: 'human', lvl: [40, 40], model: 'human', col: 0x5a1010, hat: null, kerchief: 0xd0b040, elite: true, boss: true, scale: 1.8, ranged: 24, speed: 0.95, atk: 2.9, social: 0, aggro: 22, school: 'shadow', hpMul: 66 }),
  hg_vault: X({ n: 'The Vault Widow', kind: 'spider', lvl: [40, 40], model: 'spider', beast: 'spider', col: 0x1a0808, glow: 0xff2010, elite: true, boss: true, scale: 3.8, speed: 0.95, atk: 3.0, social: 0, aggro: 22, school: 'shadow', hpMul: 72 }),
  hg_blackwood: X({ n: 'B. "Bullion" Blackwood', kind: 'human', ogre: true, lvl: [41, 41], model: 'human', col: 0x0e0a0a, pants: 0x0e0a0a, hat: 0x0a0808, kerchief: 0xc01818, belt: 0xd8b040, look: 'bowler', elite: true, boss: true, scale: 2.9,
    speed: 0.95, atk: 3.1, social: 0, aggro: 26, hpMul: 90 }),
});
D.RAID_BOSSES = Object.assign(D.RAID_BOSSES || {}, Object.fromEntries(BOSSES.map(b => [b, RG])));
D.DUNGEONS[RG] = { n: 'The Gilded Hourglass', map: RG, zone: M, door: W.CS_RAIDDOOR, start: W.HG_START, exit: W.HG_EXIT, exitName: 'Front Doors', exitTitle: 'Back out onto C Street',
  spawns: W.HG_SPAWNS, min: 38, lo: 40, hi: 41, last: 'hg_blackwood', raid: 10, story: 'Black Noon Rising, chapter two',
  blurb: 'The Gilded Hourglass on C Street, Virginia City: a raid for 10 riders. Black Noon Rising, chapter two. Five bosses: Big Ox Mulvaney, the Faro Queen, the croupier and his Wheel of Fortune, the Vault Widow and the owner, B. "Bullion" Blackwood.' };
D.GEO[RG] = { lon: -119.65, lat: 39.31, n: 'The Gilded Hourglass', state: 'Nevada' };
const E = (n, s, cls, sfx, q) => ({ n, s, cls, q: q || 3, sfx });
Object.assign(D.NAMED, {
  hg_ox: { q: 3, ilb: 7, drops: 3, items: [
    E('Door Man\'s Brass Knuckles', 'weapon', 'drifter', 'sidewinder'), E('Bum\'s Rush Greaves', 'legs', 'warden', 'bulwark'), E('Mulvaney\'s Bowler', 'head', 'gunslinger', 'rattler'),
    E('Bouncer\'s Billy Club', 'weapon', 'warden', 'buffalo'), E('Velvet Rope Sash', 'waist', 'hexer', 'prophet'), E('Doorway Lantern', 'weapon', 'lamplighter', 'preacher'),
    E('Ox-Hide Gauntlets', 'hands', 'usoldier', 'bulwark'), E('Gilded Door Knocker', 'trinket', 'csoldier', 'gun'), E('Bouncer\'s Watch Fob', 'neck', 'madsci', 'prophet')] },
  hg_faro: { q: 3, ilb: 7, drops: 3, items: [
    E('Faro Queen\'s Dealing Box', 'offhand', 'hexer', 'prophet'), E('Bucking the Tiger', 'weapon', 'gunslinger', 'rattler'), E('Queen of Spades Brooch', 'neck', 'lamplighter', 'prophet'),
    E('Case-Keeper\'s Bracers', 'wrist', 'drifter', 'hawk'), E('Copper-Bet Pauldrons', 'shoulders', 'warden', 'bulwark'), E('High-Stakes Galvanic Rod', 'weapon', 'madsci', 'prophet'),
    E('Dealer\'s Sleeve Garters', 'wrist', 'csoldier', 'gun'), E('Tiger-Striped Waistcoat', 'chest', 'usoldier', 'hawk'), E('Last Turn Ring', 'finger', 'hexer', 'raven')] },
  hg_wheel: { q: 3, ilb: 8, drops: 3, items: [
    E('Rouge et Noir Cloak', 'back', 'lamplighter', 'preacher'), E('Croupier\'s Rake', 'weapon', 'drifter', 'hawk'), E('Double-Zero Revolver', 'weapon', 'gunslinger', 'rattler'),
    E('Wheel-Spoke Shield', 'offhand', 'warden', 'bulwark'), E('Spinning Ball Charm', 'trinket', 'hexer', 'whirlwind'), E('Mott\'s Gilt Spectacles', 'head', 'madsci', 'prophet'),
    E('House Edge Leggings', 'legs', 'lamplighter', 'prophet'), E('Red Thirty-Six Signet', 'finger', 'usoldier', 'gun'), E('Black Seventeen Signet', 'finger', 'csoldier', 'gun')] },
  hg_vault: { q: 3, ilb: 8, drops: 3, items: [
    E('Vault Widow\'s Fang', 'weapon', 'drifter', 'sidewinder'), E('Counting House Ledger', 'offhand', 'lamplighter', 'prophet'), E('Strongbox Breastplate', 'chest', 'warden', 'bulwark'),
    E('Silk-Lined Money Belt', 'waist', 'gunslinger', 'rattler'), E('Combination Lock Bracers', 'wrist', 'madsci', 'prophet'), E('Widow-Silk Robe', 'chest', 'hexer', 'prophet'),
    E('Bullion Bar Boots', 'feet', 'usoldier', 'bulwark'), E('Vault Door Pauldrons', 'shoulders', 'csoldier', 'bulwark'), E('Red Hourglass Locket', 'neck', 'drifter', 'hawk')] },
  hg_blackwood: { q: 3, ilb: 9, drops: 4, items: [
    E('Bullion Blackwood\'s Bowler', 'head', 'warden', 'buffalo', 4), E('The Ogre\'s Ledger', 'offhand', 'hexer', 'prophet'), E('Blackwood\'s Gold-Headed Cane', 'weapon', 'lamplighter', 'prophet'),
    E('All In', 'weapon', 'gunslinger', 'rattler'), E('Debt Collector\'s Cleaver', 'weapon', 'drifter', 'sidewinder'), E('Gilded Hourglass Galvanic Engine', 'weapon', 'madsci', 'prophet'),
    E('Red Waistcoat of the House', 'chest', 'gunslinger', 'hawk'), E('Gold-Button Frock Coat', 'chest', 'lamplighter', 'preacher'), E('Ogre-Hide Gauntlets', 'hands', 'warden', 'bulwark'),
    E('Comstock Bondholder\'s Ring', 'finger', 'hexer', 'raven'), E('House Always Wins', 'trinket', 'madsci', 'prophet'), E('Bullion Spencer', 'weapon', 'usoldier', 'gun'), E('Bullion Whitworth', 'weapon', 'csoldier', 'gun')] },
});
// the raid quests, from the Pinkerton agent on C Street
const atDoor = { x: W.CS_RAIDDOOR.x + 4, z: W.CS_RAIDDOOR.z + 6, map: M };
Object.assign(D.QUESTS, {
  hg_marker: { n: 'Calling the Marker', giver: 'cs_pinkerton', lvl: 40, req: [], at: atDoor,
    text: 'Three silver kings owe Blackwood more than their mines are worth, and he collects in the Widow\'s Kiss. Gather a raid of ten, go in the front door of the Gilded Hourglass, and break the house: the door man, the faro bank, the wheel, the vault. I want the markers out of his vault.',
    obj: [{ k: 'kill', mobs: ['hg_vault'], n: 1, d: 'The Vault Widow' }], xp: 50000, money: 20000, gq: 3, done: 'The markers, every one. Three silver kings are free men this morning, and very sorry for themselves.' },
  hg_ogre: { n: 'The House Always Wins', giver: 'cs_pinkerton', lvl: 40, req: [], at: atDoor,
    text: 'Blackwood is not a man. The agency\'s file says he came out of the ground at Death Valley on the day of the Black Noon, seven feet tall in a borrowed coat, and walked to Virginia City with a sack of the Widow\'s gold. Ten riders, the whole house, and then the owner. Bring me his bowler.',
    obj: [{ k: 'kill', mobs: ['hg_blackwood'], n: 1, d: 'B. "Bullion" Blackwood' }], xp: 70000, money: 30000, gear: 'neck', gq: 4,
    done: 'His last ledger has one creditor of its own, at the bottom of every page: the Red Widow, the Deep Web, Death Valley. The coven in Georgia owes her too, it says. That is where the trail goes, and then down.' },
});
D.HG_QUESTS = ['hg_marker', 'hg_ogre'];
D.QUEST_ORDER.push(...D.HG_QUESTS);

// ================= boss fights =================
function say(w, e, txt) { w.ev({ e: 'say', s: e.id, n: e.name, txt, map: e.map, inst: e.inst, x: e.x, z: e.z }); }
const msg = (w, e, txt) => w.ev({ e: 'msg', txt, k: 'err', map: e.map, inst: e.inst });
function adds(w, e, ty, n, rad) {
  const pl = C.partyIn(w, e), out = [];
  for (let i = 0; i < n; i++) {
    const a = i * (6.28 / n) + w.rand(); let x = e.x + Math.cos(a) * rad, z = e.z + Math.sin(a) * rad;
    if (!W.inRooms(e.map, x, z, 0.8)) { x = e.x; z = e.z; }
    const m = w.spawnMob(ty, e.map, e.inst, x, z);
    const t = pl[i % Math.max(1, pl.length)]; if (t) { m.threat.set(t.id, 5); m.inCombat = true; m.tag = e.tag; }
    m.summoner = e.id; out.push(m);
  }
  return out;
}
function blast(w, e, x, z, r, delay, frac, school) {
  const map = e.map, inst = e.inst;
  w.ev({ e: 'tg', x, z, r, dur: delay, map, inst });
  C.later(w, delay, () => {
    if (!w.ents.has(e.id) || e.dead) return;
    w.ev({ e: 'boom', x, y: 0, z, r, map, inst });
    for (const o of w.ents.values()) if (o.kind === 'player' && !o.dead && o.map === map && o.inst === inst && Math.hypot(o.x - x, o.z - z) < r) w.damage(e, o, o.mhp * frac, school || 'shadow', 'blast');
  });
}
const tankOf = (e) => { const t = e.threat && [...e.threat.entries()].sort((a, b) => b[1] - a[1])[0]; return t ? t[0] : 0; };
const pick = (w, e, r, n, notTank) => { let pl = C.partyIn(w, e, r); if (notTank && pl.length > 1) { const tk = tankOf(e); pl = pl.filter(p => p.id !== tk); } const out = []; while (pl.length && out.length < n) out.push(pl.splice(Math.floor(w.rand() * pl.length), 1)[0]); return out; };
const venom = (w, e, v, dur, per, name) => { v.auras = v.auras.filter(a => a.id !== 'hgvenom'); v.auras.push({ id: 'hgvenom', name: name || 'Widow\'s Kiss', kind: 'dot', t: dur, dur, v: per + e.lvl, every: 2, next: 2, ab: 'hgvenom', src: e.id, school: 'shadow' }); };
const stun = (w, e, v, t, name, line) => { v.auras = v.auras.filter(a => a.id !== 'hgstun'); v.auras.push({ id: 'hgstun', name, kind: 'stun', t, dur: t, src: e.id }); if (v.cast) w.interruptCast(v); if (line) w.msg(v.id, line, 'err'); };
const WHEEL = [['rouge', 'Rouge! The wheel comes up red, and fire runs under every rider!'], ['noir', 'Noir! The wheel comes up black, and the Kiss falls on the whole room!'], ['vert', 'Zero, the green! The house wins, and the shills come running!']];
World.bossHooks.push(function (w, e, tgt, dt) {
  if (!e.def.boss || e.map !== RG) return false;
  const hpF = e.hp / e.mhp;
  if (e.ty === 'hg_ox') {
    // the bum's rush: he charges a rider who isn't holding him; he throws one out (a stun); the house toughs at half
    if ((e.rushT = (e.rushT === undefined ? 7 : e.rushT) - dt) <= 0) { e.rushT = e.enrage ? 7 : 10; const [v] = pick(w, e, 50, 1, true); if (v) { say(w, e, 'You! Out!'); blast(w, e, v.x, v.z, 6, 2.0, 0.34, 'phys'); } }
    if ((e.throwT = (e.throwT === undefined ? 11 : e.throwT) - dt) <= 0) { e.throwT = 14; const [v] = pick(w, e, 30, 1, true); if (v) stun(w, e, v, 2.5, 'Thrown Out', 'Big Ox picks you up and throws you across the room!'); }
    if ((e.stompT = (e.stompT === undefined ? 14 : e.stompT) - dt) <= 0) { e.stompT = 16; msg(w, e, 'Big Ox stamps on the floorboards. Get back!'); blast(w, e, e.x, e.z, 10, 2.4, 0.3, 'phys'); }
    if (!e.toughs && hpF < 0.5) { e.toughs = true; e.enrage = true; say(w, e, 'Boys! Trouble at the door!'); adds(w, e, 'hg_bruiser', 4, 10); }
  } else if (e.ty === 'hg_faro') {
    // she draws two cards: a blast under each of two riders; the card sharps at two thirds and a third; the bank wins at the end
    if ((e.drawT = (e.drawT === undefined ? 6 : e.drawT) - dt) <= 0) { e.drawT = e.enrage ? 7 : 10; say(w, e, 'Soda card, and the loser...'); for (const v of pick(w, e, 55, 2, true)) blast(w, e, v.x, v.z, 5, 2.0, 0.34); }
    if ((e.caseT = (e.caseT === undefined ? 12 : e.caseT) - dt) <= 0) { e.caseT = 15; msg(w, e, 'The Faro Queen deals the whole table in. Every rider takes the Kiss!'); for (const v of C.partyIn(w, e, 60)) venom(w, e, v, 8, 6, 'Dealt In'); }
    for (const [k, atF] of [['s1', 0.66], ['s2', 0.33]]) if (!e[k] && hpF < atF) { e[k] = true; say(w, e, 'Gentlemen, the table is open.'); adds(w, e, 'hg_shark', 3, 10); }
    if (!e.enrage && hpF < 0.25) { e.enrage = true; say(w, e, 'The bank always wins, darling.'); msg(w, e, 'The Faro Queen turns the last card. Get clear of her!'); blast(w, e, e.x, e.z, 14, 2.6, 0.5); }
  } else if (e.ty === 'hg_wheel') {
    // the Wheel of Fortune: every twelve seconds it comes up red, black or green
    if ((e.spinT = (e.spinT === undefined ? 6 : e.spinT) - dt) <= 0) {
      e.spinT = e.enrage ? 9 : 12;
      const [k, line] = WHEEL[Math.floor(w.rand() * WHEEL.length)]; say(w, e, 'Faites vos jeux... rien ne va plus!'); msg(w, e, line);
      if (k === 'rouge') for (const v of C.partyIn(w, e, 60)) blast(w, e, v.x, v.z, 4.5, 2.2, 0.3, 'phys');
      else if (k === 'noir') for (const v of C.partyIn(w, e, 60)) venom(w, e, v, 10, 7, 'Black Seventeen');
      else adds(w, e, 'hg_shill', 3, 10);
    }
    if ((e.ballT = (e.ballT === undefined ? 4 : e.ballT) - dt) <= 0) { e.ballT = 7; const [v] = pick(w, e, 50, 1, true); if (v) blast(w, e, v.x, v.z, 4, 1.6, 0.28, 'phys'); }
    if (!e.enrage && hpF < 0.3) { e.enrage = true; say(w, e, 'The wheel spins faster for the high rollers!'); }
  } else if (e.ty === 'hg_vault') {
    // silk binds two riders; the vault gas fills the room in rings; egg sacs in the strongboxes burst
    if ((e.bindT = (e.bindT === undefined ? 7 : e.bindT) - dt) <= 0) { e.bindT = 12; for (const v of pick(w, e, 50, 2, true)) stun(w, e, v, 3, 'Bound in Silk', 'The Vault Widow wraps you in silk!'); }
    if ((e.gasT = (e.gasT === undefined ? 10 : e.gasT) - dt) <= 0) { e.gasT = e.enrage ? 9 : 13; msg(w, e, 'Venom gas pours out of the strongboxes!'); for (const v of C.partyIn(w, e, 60)) blast(w, e, v.x, v.z, 4.5, 2.4, 0.3); }
    if ((e.sweepT = (e.sweepT === undefined ? 14 : e.sweepT) - dt) <= 0) { e.sweepT = 15; msg(w, e, 'The Vault Widow rears up. Get clear of her legs!'); blast(w, e, e.x, e.z, 12, 2.4, 0.42); }
    for (const [k, atF] of [['h1', 0.7], ['h2', 0.45], ['h3', 0.2]]) if (!e[k] && hpF < atF) { e[k] = true; if (k === 'h3') e.enrage = true; msg(w, e, 'The strongboxes burst open. They are full of hatchlings!'); adds(w, e, 'hg_egg', 5, 10); }
  } else if (e.ty === 'hg_blackwood') {
    // ante up: a slam round him; gold rush: coins at three riders; collecting debts: silver kings at three quarters, a half and a quarter; all in at a fifth
    if ((e.anteT = (e.anteT === undefined ? 9 : e.anteT) - dt) <= 0) { e.anteT = e.allin ? 7 : 11; say(w, e, 'Ante up!'); msg(w, e, 'Blackwood brings both fists down on the floor. Get clear!'); blast(w, e, e.x, e.z, 12, 2.4, 0.4, 'phys'); }
    if ((e.goldT = (e.goldT === undefined ? 5 : e.goldT) - dt) <= 0) { e.goldT = e.allin ? 6 : 8; say(w, e, 'Gold, friends! Catch!'); for (const v of pick(w, e, 60, 3, true)) blast(w, e, v.x, v.z, 4.5, 1.8, 0.3, 'phys'); }
    if ((e.kissT = (e.kissT === undefined ? 14 : e.kissT) - dt) <= 0) { e.kissT = 18; msg(w, e, 'Blackwood pours the Kiss for the house. Every rider drinks!'); for (const v of C.partyIn(w, e, 70)) venom(w, e, v, 10, 8, 'On the House'); }
    for (const [k, atF] of [['d1', 0.75], ['d2', 0.5], ['d3', 0.25]]) if (!e[k] && hpF < atF) { e[k] = true; say(w, e, 'Gentlemen, your notes are due.'); msg(w, e, 'Silver kings shuffle in from the back rooms to pay their debts in blood.'); adds(w, e, 'hg_debtor', 3, 12); }
    if (!e.allin && hpF < 0.2) { e.allin = true; e.dmgMul = (e.dmgMul || 1) * 1.25; say(w, e, 'All in! Everything on the table!'); msg(w, e, 'Blackwood throws his bowler aside. He is fighting for the house now.'); }
  }
  return false;
});
World.killHooks.push(function (w, m) {
  if (m.map !== RG) return;
  const clear = (ty) => { for (const e of w.ents.values()) if (e.inst === m.inst && e.kind === 'mob' && !e.dead && e.ty === ty) e.hp = 0; };
  const tell = (txt) => w.ev({ e: 'msg', txt, k: 'quest', map: m.map, inst: m.inst });
  if (m.ty === 'hg_ox') { tell('Big Ox Mulvaney goes down across the doorway like a felled pine. The band stops playing.'); clear('hg_bruiser'); }
  if (m.ty === 'hg_faro') { tell('The Faro Queen lays down her last card. It is the ace of spades.'); clear('hg_shark'); }
  if (m.ty === 'hg_wheel') { tell('The Wheel of Fortune slows, and stops, and the ball sits in no number at all.'); clear('hg_shill'); }
  if (m.ty === 'hg_vault') { tell('The Vault Widow falls across the strongboxes. The markers of three silver kings spill out of the vault.'); clear('hg_egg'); }
  if (m.ty === 'hg_blackwood') { tell('B. "Bullion" Blackwood sits down hard in his own ring. "Death Valley," he says. "She will want her money." Then he says nothing else.'); clear('hg_debtor'); }
});

// ================= deeds =================
if (D.EXPLORE) D.EXPLORE.push(['The Gilded Hourglass', 0, 0, 0, RG]);
if (D.ACH_BY) {
  const add = (a) => { if (D.ACH_BY[a[0]]) return; const A = { id: a[0], cat: a[1], n: a[2], d: a[3], pts: a[4], need: a[5], how: a[6] }; D.ACH.push(A); D.ACH_BY[A.id] = A; D.ACH_TOTAL += A.pts; };
  for (const [id, n, t] of [['hg_ox', 'Past the Door', 'Big Ox Mulvaney'], ['hg_faro', 'Bucking the Tiger', 'the Faro Queen'], ['hg_wheel', 'Rien Ne Va Plus', 'Croupier Sebastien Mott'], ['hg_vault', 'Cracking the Vault', 'the Vault Widow'], ['hg_blackwood', 'Breaking the House', 'B. "Bullion" Blackwood']])
    add([id, 4, n, 'Kill ' + t + ' in the Gilded Hourglass.', id === 'hg_blackwood' ? 30 : 20, 1, 'kill:' + id]);
  add(['hg_clear', 4, 'The Gilded Hourglass', 'Kill all five bosses of the Gilded Hourglass, the 10-rider raid.', 40, 5, ch => BOSSES.filter(b => ch.ach && ch.ach.c && ch.ach.c['kill:' + b]).length]);
}

if (typeof module !== 'undefined' && module.exports) module.exports = {};
})(typeof self !== 'undefined' ? self : this);
