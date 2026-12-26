// 0.29 item system: world-side checks (node)
const base = process.argv[2];
const S = require(base + '/shared/sim.js');
for (const f of ['content','prof','mounts','rep','social','market','pvp','ach','basin','works','loot','smith','cook','calling','town','townsfolk']) require(base + '/shared/' + f + '.js');
const H = require(base + '/shared/host.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const w = new World(); const r = D.rng(5);
ok(D.TALENT_LVLS[0] === 10, 'first talent row opens at level 10');
ok(D.SLOTS.length === 16, '16 equipment slots');
// every class and slot makes valid items at every quality
let bad = 0;
for (const cls of D.CLASS_LIST) for (const s of D.ITEM_SLOTS) for (let q = 0; q < 5; q++) { const it = D.makeItem(r, 10, q, s, cls); if (!it.n || !it.v || !it.il || !Object.keys(it.st).length || (s === 'weapon' && !it.w) || (D.TYPED.includes(s) && it.at !== D.CLASS_ARMOR[cls]) || D.cantUse(it, cls, 10)) { bad++; if (bad < 4) console.log('  bad', cls, s, q, JSON.stringify(it)); } }
ok(!bad, 'items for every class, slot and quality are complete and wearable by that class');
const it5 = D.makeItem(r, 10, 2, 'chest', 'warden'); ok(it5.at === 'iron' && it5.bind === 'boe' && it5.mdur === 100 && it5.il === 13, 'a rare warden chest: iron, binds when equipped, 100 durability, item level 13');
ok(D.cantUse(D.makeItem(r, 5, 1, 'legs', 'warden'), 'hexer', 10).includes('iron'), 'a hexer cannot wear iron');
ok(!D.cantUse(D.makeItem(r, 5, 1, 'legs', 'hexer'), 'warden', 10), 'a warden can wear cloth (lighter types are allowed)');
ok(D.cantUse(D.makeItem(r, 12, 1, 'legs', 'warden'), 'warden', 10).includes('level 12'), 'required level enforced');
// budgets: a full green kit at 10 vs the old 7-slot kit stays close
const kit = (cls) => { const t = { grit: 0, might: 0, spirit: 0, armor: 0 }; for (const s of D.SLOTS) { const it = D.makeItem(D.rng(9), 10, 1, s, cls); for (const k in t) t[k] += it.st[k] || 0; } return t; };
const g = kit('gunslinger'); console.log('  full green kit, gunslinger 10:', JSON.stringify(g));
const oldTotal = Math.round((2 + 10 * 1.6) * 1.35 * 7.1), newTotal = g.grit + g.might + g.spirit;
ok(newTotal > oldTotal * 0.85 && newTotal < oldTotal * 1.2, 'a full 16-slot green kit carries about the same stats as the old 7-slot kit (' + newTotal + ' vs ' + oldTotal + ')');
// old character migrates
const old = { cls: 'gunslinger', race: 'settler', name: 'Oldie', lvl: 6, xp: 0, money: 500, bags: [{ k: 'gear', s: 'hands', n: 'Fine Gauntlets of the Gun', q: 1, l: 5, st: { might: 4, armor: 20 }, v: 50, uid: 'x1' }], eq: { trinket: { s: 'trinket', n: 'Charm of Grit', q: 1, l: 4, st: { grit: 3 }, v: 20, uid: 'x2' }, chest: { s: 'chest', n: 'Dusty Plate Vest', q: 0, l: 3, st: { armor: 30, grit: 2 }, v: 9, uid: 'x3' } }, tal: [1, 0, 2], quests: {}, qdone: {} };
const p = w.addPlayer(old, {});
ok(old.eq.trinket1 && !old.eq.trinket && old.eq.chest.at === 'studded' && old.bags[0].at === 'studded', 'old save: trinket moved to trinket 1, old armour takes the owner\'s armour type');
ok(old.tal.length === 0, 'old save: talents picked below level 10 are handed back');
ok(old.eq.chest.mdur === 100 && old.eq.chest.bound, 'old gear gets durability and counts as yours');
// equip rings into both finger slots
const host = new H.Host ? null : null;
const r1 = D.makeItem(r, 5, 1, 'finger', 'gunslinger'), r2 = D.makeItem(r, 5, 2, 'finger', 'gunslinger');
w.give(p, r1); w.give(p, r2);
w.equip(p, old.bags.indexOf(r1)); w.equip(p, old.bags.indexOf(r2));
ok(old.eq.finger1 === r1 && old.eq.finger2 === r2 && r1.bound, 'two rings fill both finger slots and bind when equipped');
// haste
const hst = D.makeItem(r, 6, 2, 'neck', 'gunslinger', null, { sfx: 'hawk' }); w.give(p, hst); w.equip(p, old.bags.indexOf(hst));
ok(p.haste > 0 && p.st.haste >= hst.st.haste, 'haste from gear reaches the character (' + p.st.haste + '%)');
// death wears gear; broken gear gives nothing; repair at a smith
const ch0 = old.eq.chest; const arm0 = p.armor;
for (let i = 0; i < 10; i++) w.wear(p, 0.1);
ok(ch0.dur === 0 && p.armor < arm0, 'ten deaths break the chest and its armour stops counting');
const bess = [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === 'bess'); p.x = bess.x + 2; p.z = bess.z; p.map = bess.map; p.inst = 0;
const before = old.money; World.commands.repair(w, p, {}); ok(ch0.dur === 100 && old.money < before && p.armor === arm0, 'repair at Bess Ironside mends everything for ' + D.money(before - old.money));
// bound items cannot be listed or mailed
const bop = D.makeItem(r, 6, 3, 'legs', 'gunslinger', null, { bind: 'bop' }); w.give(p, bop);
ok(bop.bound === 1, 'bind on pickup binds when you get it');
const auc = [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === 'auctioneer'); p.x = auc.x + 1; p.z = auc.z;
const n0 = old.bags.length; World.commands.mkList(w, p, { i: old.bags.indexOf(bop), start: 100, h: 2 }); ok(old.bags.length === n0, 'a bound item cannot go on the Trading Post');
// bots
const bch = w.newChar('warden', 'Botty'); const b = w.addPlayer(bch, { bot: true });
ok(bch.eq.weapon && bch.eq.chest && bch.eq.chest.at === 'iron', 'a new warden starts with an iron chest and a shotgun');
const ring = D.makeItem(r, 1, 2, 'finger', 'warden'); w.give(b, ring); ok(bch.eq.finger1 === ring || bch.eq.finger2 === ring, 'bots equip upgrades into the new slots');
// quest reward binds on pickup
ok(D.makeItem(r, 3, 1, 'feet', 'drifter', null, { bind: 'bop' }).bound === 1, 'quest rewards are soulbound');
// a world simulation keeps running
let err = null; try { for (let i = 0; i < 300; i++) w.tick(0.05); } catch (e) { err = e; } ok(!err, 'the world runs 15 s of ticks with the new items' + (err ? ': ' + err.stack : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
