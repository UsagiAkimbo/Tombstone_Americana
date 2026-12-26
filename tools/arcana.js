// 0.64 Charmwork, Lapidary and sockets, the Wardrobe, companions for everyone, beasts for the Drifter and small familiars for the Hexer (node).
const base = process.argv[2];
const S = require(base + '/shared/sim.js');
const fs = require('fs');
const files = fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z0-9-]+)/)[1]);
for (const f of files) require(base + '/shared/' + f + '.js');
const { World, D, W } = S;
const Host = require(base + '/shared/host.js');
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const w = new World(); w.online = true; const CMD = World.commands;
const evs = []; const ev0 = w.ev.bind(w); w.ev = (e) => { evs.push(e); return ev0(e); };
const msgs = {}; const m0 = w.msg.bind(w); w.msg = (id, t, k) => { (msgs[id] = msgs[id] || []).push(t); return m0(id, t, k); };
const last = (p) => (msgs[p.id] || []).slice(-1)[0] || '';
let seq = 0;
const mk = (cls, lvl) => { const ch = w.newChar(cls, 'Arc' + (++seq), 'frontiersman', cls === 'csoldier' || cls === 'lamplighter' ? 'confed' : 'union'); ch.lvl = lvl || 10; ch.money = 500000; return w.addPlayer(ch, {}); };
const run = (sec) => { for (let i = 0; i < sec * 10; i++) w.tick(0.1); };
const npc = (ty) => [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === ty);
const goTo = (p, e) => { p.map = e.map; p.inst = 0; p.x = e.x + 1.5; p.z = e.z + 1; };
const finish = (p) => { for (let i = 0; i < 80 && p.cast; i++) w.tick(0.1); };
const mat = (p, id) => D.countIn(p.ch.bags, id);

// ---------------- teachers in every capital ----------------
ok(D.CAPITAL_MAPS.length === 8 && D.CAPITAL_MAPS.every(m => npc('charm_' + m) && npc('lapi_' + m) && npc('ward_' + m) && npc('mena_' + m)), 'every one of the ' + D.CAPITAL_MAPS.length + ' capitals has a Charmwork and a Lapidary teacher, a Clothier and a Menagerie');
ok(D.actsAs('charm_nyc') === 'charmer' && D.actsAs('lapi_chicago') === 'lapidary', 'the teachers teach their crafts');
const a = mk('gunslinger', 20);
goTo(a, npc('charm_nyc')); CMD.learn(w, a, { p: 'charmwork' });
goTo(a, npc('lapi_nyc')); CMD.learn(w, a, { p: 'lapidary' });
ok(a.ch.prof.charmwork === 1 && a.ch.prof.lapidary === 1, 'a rider learns Charmwork and Lapidary from them');

// ---------------- unmaking ----------------
const green = D.makeItem(w.rand, 14, 2, 'chest', 'gunslinger'); a.ch.bags.push(green);
const white = D.makeItem(w.rand, 14, 0, 'chest', 'gunslinger'); a.ch.bags.push(white);
CMD.unmake(w, a, { i: a.ch.bags.indexOf(white) });
ok(/green or better/.test(last(a)) && a.ch.bags.includes(white), 'plain gear can\'t be unmade');
CMD.unmake(w, a, { i: a.ch.bags.indexOf(green) }); finish(a);
ok(!a.ch.bags.includes(green) && mat(a, 'spiritess') >= 1, 'a green piece unmakes into Spirit Essence (' + mat(a, 'spiritess') + ' essence, ' + mat(a, 'gravedust') + ' dust)');
const ys = []; for (let q = 1; q <= 4; q++) ys.push(Object.keys(D.unmakeYield({ q, il: 15 }, () => 0.1)).join('+'));
ok(ys[0].includes('gravedust') && ys[2] === 'witchbone' && ys[3] === 'nooncrystal', 'better gear unmakes into rarer stuff: ' + ys.join(', '));

// ---------------- charms ----------------
a.ch.bags.push({ k: 'mat', id: 'gravedust', n: 'Grave Dust', c: 20, v: 8 }, { k: 'mat', id: 'spiritess', n: 'Spirit Essence', c: 10, v: 30 });
a.ch.prof.charmwork = 40;
CMD.craft(w, a, { r: 'cw_wgun' }); finish(a);
const ci = a.ch.bags.findIndex(b => b.k === 'charm' && b.id === 'ch_wgun');
ok(ci >= 0, 'Charmwork makes a Charm of the Gun');
const might0 = a.st.might;
CMD.charm(w, a, { b: ci });
ok(a.ch.eq.weapon.ench && a.ch.eq.weapon.ench.id === 'ch_wgun' && a.st.might === might0 + 4 && a.ch.eq.weapon.bound, 'laying it on the weapon adds 4 Might and binds it (' + might0 + ' to ' + a.st.might + ')');
CMD.craft(w, a, { r: 'cw_chest' }); finish(a);
const cc = a.ch.bags.findIndex(b => b.k === 'charm' && b.id === 'ch_chest');
const keepChest = a.ch.eq.chest; a.ch.eq.chest = null; CMD.charm(w, a, { b: cc });
ok(/first/.test(last(a)) && a.ch.bags[cc] && a.ch.bags[cc].id === 'ch_chest', 'a chest charm needs a chest piece on');
a.ch.eq.chest = keepChest; w.recalc(a);
ok(Object.keys(D.CHARMS).filter(k => !D.CHARMS[k].il).length === 12 && Object.values(D.RECIPES).filter(R => R.p === 'charmwork' && R.s <= 100).length === 12, '12 charms to make up to skill 100 (0.66 adds Greater and Superior ones past it)');

// ---------------- sockets and gems ----------------
const r = D.rng(9); let ep = 0, ep2 = 0, bl = 0, blS = 0;
for (let i = 0; i < 400; i++) { const e = D.makeItem(r, 18, 4, 'chest', 'warden'); if (e.sk) ep++; if (e.sk === 2) ep2++; const b = D.makeItem(r, 18, 3, 'legs', 'warden'); if (b.sk) blS++; bl++; }
ok(ep === 400 && ep2 > 60 && blS > 120 && blS < 280, 'every epic has a socket and some two (' + ep2 + ' of 400); about half of blues have one (' + blS + ' of ' + bl + ')');
const ring = D.makeItem(r, 18, 4, 'finger', 'warden'); ok(!ring.sk, 'rings and trinkets take no socket');
a.ch.bags.push({ k: 'mat', id: 'r_garnet', n: 'Raw Garnet', c: 3, v: 14 });
a.ch.prof.lapidary = 20; CMD.craft(w, a, { r: 'lp_garnet' }); finish(a);
const gi = a.ch.bags.findIndex(b => b.k === 'gem' && b.id === 'g_garnet');
ok(gi >= 0, 'Lapidary cuts a Raw Garnet into a Bold Garnet');
const head = D.makeItem(r, 18, 4, 'head', 'gunslinger'); head.bound = 0; a.ch.eq.head = head; w.recalc(a);
const m1 = a.st.might;
CMD.socket(w, a, { b: gi, s: 'head', i: 0 });
ok(head.gems && head.gems[0] && head.gems[0].id === 'g_garnet' && a.st.might === m1 + 3 && head.bound, 'setting it in a socket adds 3 Might and binds the piece');
const noSock = D.makeItem(r, 18, 1, 'legs', 'gunslinger'); a.ch.eq.legs = noSock; a.ch.bags.push(D.gemItem('g_turq'));
CMD.socket(w, a, { b: a.ch.bags.length - 1, s: 'legs', i: 0 }); ok(/no socket/.test(last(a)), 'a piece with no socket takes no gem');
// stones in the veins
const node = [...w.ents.values()].find(e => e.kind === 'obj' && D.NODE_TYPES[e.ty] && D.NODE_TYPES[e.ty].prof === 'prospecting');
let st0 = 0; const rr0 = w.rand; let k = 0; w.rand = () => (k++ % 2 ? 0.5 : 0.01);
for (let j = 0; j < 6; j++) for (const h of World.gatherHooks) h(w, a, node, D.NODE_TYPES[node.ty]);
w.rand = rr0; for (const id of ['r_turq', 'r_garnet', 'r_moon']) st0 += mat(a, id);
ok(st0 >= 2, 'raw stones turn up in ore veins');
ok(Object.keys(D.GEMS).filter(k => !D.GEMS[k].ico).length === 7 && Object.values(D.RECIPES).filter(R => R.p === 'lapidary' && R.s <= 100).length === 7, '7 gems to cut up to skill 100 (0.66 adds Flawless and Perfect ones past it)');

// ---------------- the Wardrobe ----------------
const b = mk('warden', 15);
const lookA = D.wardEntry(b.ch.eq.chest);
const coat = D.makeItem(r, 15, 2, 'chest', 'warden', null, { at: 'iron' }); b.ch.bags.push(coat); w.equip(b, b.ch.bags.length - 1);
ok(b.ch.ward && b.ch.ward.chest && b.ch.ward.chest.length >= 2, 'every piece a rider wears goes in their Wardrobe (' + b.ch.ward.chest.length + ' chest looks)');
CMD.tmog(w, b, { s: 'chest', k: 0 }); ok(/Clothier/.test(last(b)) && !b.ch.eq.chest.tm, 'only a Clothier can change a look');
goTo(b, npc('ward_phoenix'));
const money = b.ch.money, cost = D.tmogCost(b.ch.eq.chest);
CMD.tmog(w, b, { s: 'chest', k: 0 });
ok(b.ch.eq.chest.tm && b.ch.eq.chest.tm.join() === lookA.v.join() && b.ch.money === money - cost, 'a Clothier dresses the plate in the starting shirt\'s look for ' + D.money(cost));
ok(D.visualOf(b.ch.eq.chest).join() === lookA.v.join() && D.gearVisuals(b.ch).chest.join() === lookA.v.join(), 'and others see the shirt');
const H = new Host.Host ? new Host.Host(w) : null;
const sig1 = H ? H.apSig(b) : 'x'; b._apT = -1;
CMD.tmog(w, b, { s: 'chest', k: -1 });
const sig2 = H ? H.apSig(b) : 'y';
ok(!b.ch.eq.chest.tm && sig1 !== sig2, 'putting a piece back to its own look sends the change to everyone');
const g2 = mk('gunslinger', 15); g2.ch.ward = { chest: [{ v: ['plate', '#999', '#555', 'iron', 2], n: 'Iron Cuirass', at: 'iron' }] }; goTo(g2, npc('ward_phoenix'));
CMD.tmog(w, g2, { s: 'chest', k: 0 }); ok(/won't do/.test(last(g2)) && !g2.ch.eq.chest.tm, 'a look in armour you can\'t wear won\'t go on');

// ---------------- companions ----------------
const c = mk('lamplighter', 8);
goTo(c, npc('mena_nola'));
const before = c.ch.money; CMD.buyPet(w, c, { id: 'foxkit' });
const pi = c.ch.bags.findIndex(x => x.k === 'pet' && x.id === 'foxkit');
ok(pi >= 0 && c.ch.money === before - D.COMPANIONS.foxkit.price, 'a Menagerie sells a Fox Kit for ' + D.money(D.COMPANIONS.foxkit.price));
CMD.learnPet(w, c, { i: pi });
ok(c.ch.pets.includes('foxkit') && c.ch.pet === 'foxkit' && !c.ch.bags.some(x => x.k === 'pet'), 'using it makes the Fox Kit yours, and it follows you');
if (H) { const inf = H.info(c); ok(inf.cp === 'foxkit', 'everyone nearby sees it trot along'); }
CMD.pet(w, c, { id: 'foxkit' }); ok(c.ch.pet === null, 'and it can be sent home');
ok(Object.keys(D.COMPANIONS).filter(k => !D.COMPANIONS[k].holiday).length === 13 && Object.values(D.COMPANIONS).every(C => D.MOBS[C.ty]), '13 companions (and holiday ones since 0.65), each on a creature the game already draws');
{ const L = { items: [], add(it) { this.items.push(it); } }; const pos = [...w.ents.values()].find(e => e.kind === 'mob' && /possum/.test(e.ty)); for (const h of World.lootHooks) try { h(w, pos, L, () => 0.001); } catch (x) { } ok(L.items.some(it => it.k === 'pet' && it.id === 'possum'), 'a possum now and then leaves a Possum Joey'); }

// ---------------- the Drifter tames a beast ----------------
const d = mk('drifter', 10);
goTo(d, npc('tr_drifter')); CMD.trainCalling(w, d, { ab: 'tame' }); CMD.trainCalling(w, d, { ab: 'callpet' });
ok(D.knows(d.ch, 'tame') && D.knows(d.ch, 'callpet'), 'Kit Lasko trains Tame Beast and Call Beast');
const coy = [...w.ents.values()].find(e => e.kind === 'mob' && e.ty === 'coyote' && !e.dead);
d.map = coy.map; d.inst = 0; d.x = coy.x + 5; d.z = coy.z; d.target = coy.id;
ok(D.CLASS_ABILITIES.drifter.includes('tame') && D.CLASS_ABILITIES.drifter.includes('callpet') && D.CLASS_ABILITIES.hexer.includes('familiar'), 'the Drifter learns Tame Beast and Call Beast, the Hexer Bind Familiar');
const elite = [...w.ents.values()].find(e => e.kind === 'mob' && e.def.elite && !e.dead && D.creatureType(e.ty) === 'varmint');
ok(!w.canUse(d, 'tame', elite.id, true), 'an elite won\'t be tamed');
const blight = [...w.ents.values()].find(e => e.kind === 'mob' && e.def.corrupt && !e.dead);
d.map = blight.map; d.x = blight.x + 3; d.z = blight.z; ok(!w.canUse(d, 'tame', blight.id, true), 'nor a blighted one');
d.map = coy.map; d.x = coy.x + 5; d.z = coy.z;
ok(w.use(d, 'tame', coy.id), 'Tame Beast starts on a Dust Coyote ' + last(d)); finish(d); run(0.2);
const pet = D.allyOf(w, d);
ok(d.ch.tamed && d.ch.tamed.ty === 'coyote' && pet && pet.kind === 'ally' && coy.dead && coy.tamedAway, 'the coyote is the Drifter\'s now, and stands beside them (' + (pet && pet.mhp) + ' health) ' + JSON.stringify([!!d.ch.tamed, !!pet, coy.dead, coy.tamedAway]));
if (H) { const inf = H.info(pet); ok(inf.k === 'a' && inf.ow === d.id && inf.ty === 'coyote', 'riders see it as a coyote that belongs to someone'); }
d.map = 'zone'; d.x = W.STARTS.zone.x; d.z = W.STARTS.zone.z; pet.map = 'zone'; pet.x = d.x - 15; pet.z = d.z; for (const m of w.ents.values()) if (m.kind === 'mob' && m.threat) { m.threat.delete(d.id); m.threat.delete(pet.id); } run(4); ok(Math.hypot(pet.x - d.x, pet.z - d.z) < 4, 'it follows its rider ' + Math.hypot(pet.x - d.x, pet.z - d.z).toFixed(1) + ' ' + [pet.map, d.map, pet.target, w.ents.has(pet.id)] + ' ' + (() => { const t = w.ents.get(pet.target); return t ? [t.ty, t.kind, t.inCombat, t.threat && [...t.threat.keys()].join('/'), d.id, pet.id, t.dead] : 'none'; })());
// it fights what its rider fights
const prey = [...w.ents.values()].filter(e => e.kind === 'mob' && !e.dead && e.map === d.map && !e.def.elite && !e.def.boss && D.creatureType(e.ty) !== 'critter' && e.lvl <= 10 && e.lvl >= 7).sort((x, y) => Math.hypot(x.x - d.x, x.z - d.z) - Math.hypot(y.x - d.x, y.z - d.z))[0];
d.x = prey.x + 3; d.z = prey.z; pet.x = d.x; pet.z = d.z + 1; d.target = prey.id; d.autoOn = true;
const xp0 = d.ch.xp + d.ch.lvl * 1e6; let hitByPet = false;
for (let i = 0; i < 300 && !prey.dead; i++) { w.tick(0.1); if (evs.some(e => e.e === 'dmg' && e.s === pet.id && e.t === prey.id)) hitByPet = true; }
ok(hitByPet, 'the beast goes for what its rider attacks');
ok(prey.dead && d.ch.xp + d.ch.lvl * 1e6 > xp0, 'and the kill counts for the rider ' + [prey.dead, prey.ty, prey.lvl, d.ch.xp, xp0 % 1e6]);
// it holds a creature's eye when its rider rides alone
const prey2 = [...w.ents.values()].filter(e => e.kind === 'mob' && !e.dead && e.map === d.map && !e.def.elite && D.creatureType(e.ty) !== 'critter' && e.lvl <= 8 && e !== prey).sort((x, y) => Math.hypot(x.x - d.x, x.z - d.z) - Math.hypot(y.x - d.x, y.z - d.z))[0];
d.x = prey2.x + 4; d.z = prey2.z; pet.x = prey2.x + 1; pet.z = prey2.z; d.target = prey2.id; d.autoOn = false;
w.engage(d, prey2, 1); run(4);
ok(prey2.target === pet.id || prey2.dead, 'a solo Drifter\'s beast growls and holds the creature on itself');
// it falls, and comes back
pet.hp = 1; w.damage(prey2.dead ? [...w.ents.values()].find(e => e.kind === 'mob' && !e.dead) : prey2, pet, 999, 'phys', 'auto'); run(5.5);
ok(!D.allyOf(w, d) && d.ch.petDead && /fallen/.test(msgs[d.id].join(' ')), 'a beast can fall');
d.combat = 0; for (const m of w.ents.values()) if (m.kind === 'mob' && m.threat) m.threat.delete(d.id); d.cds = {}; d.gcd = 0;
ok(w.use(d, 'callpet', 0), 'Call Beast'); finish(d);
const pet2 = D.allyOf(w, d); ok(pet2 && Math.abs(pet2.hp / pet2.mhp - 0.5) < 0.02, 'brings it back at half health');
d.cds = {}; d.gcd = 0; w.use(d, 'callpet', 0); finish(d); ok(!D.allyOf(w, d), 'and Call Beast again sends it off');
// it follows into another map
d.cds = {}; d.gcd = 0; w.use(d, 'callpet', 0); finish(d); const pet3 = D.allyOf(w, d);
d.map = 'nyc'; d.x = W.STARTS.nyc.x; d.z = W.STARTS.nyc.z; run(0.5);
ok(pet3.map === 'nyc' && Math.hypot(pet3.x - d.x, pet3.z - d.z) < 6, 'it follows its rider onto the train');

// ---------------- the Hexer's familiar, kept small (Mr. Pena) ----------------
const h = mk('hexer', 10);
goTo(h, npc('tr_hexer')); CMD.trainCalling(w, h, { ab: 'familiar' });
CMD.famPick(w, h, { f: 'toad' }); ok(h.ch.fam === 'toad', 'a Hexer picks a familiar');
h.map = 'zone'; h.x = W.STARTS.zone.x; h.z = W.STARTS.zone.z;
ok(w.use(h, 'familiar', 0), 'Bind Familiar'); finish(h);
const fam = D.allyOf(w, h); ok(fam && fam.ty === 'bloattoad' && fam.mhp > 0, 'binds a Bloat Toad to fight beside them (' + (fam && fam.mhp) + ' health)');
ok(Object.values(D.FAMILIARS).every(F => F.sc <= D.FAMILIAR_MAX_SC) && fam.def.scale <= 0.5 && H.info(fam).sc <= 0.5, 'a familiar is kept small: no more than half its kind\'s size (' + fam.def.scale + ')');
ok(pet3.def.scale === (D.MOBS.coyote.scale || 1), 'while the Drifter\'s beast is its full size');
CMD.famPick(w, h, { f: 'bat' }); const fam2 = D.allyOf(w, h); ok(fam2 && fam2.ty === 'gravebat' && fam2.spec.ranged, 'choosing the Grave Bat swaps it, and the bat spits from range');
ok(!w.canUse(h, 'tame', coy.id, true) && !w.canUse(h, 'callpet', 0, true), 'a Hexer can\'t tame a beast; that\'s the Drifter\'s');
for (const hk of World.leaveHooks) hk(w, h); w.ents.delete(h.id);
const h2 = w.addPlayer(h.ch, {}); ok(D.allyOf(w, h2) && D.allyOf(w, h2).ty === 'gravebat', 'a Hexer who comes back has the familiar back');
// a rider who logs off takes the pet, and gets it back
const ch = d.ch; for (const hk of World.leaveHooks) hk(w, d); w.ents.delete(d.id);
ok(![...w.ents.values()].some(e => e.kind === 'ally' && e.owner === d.id), 'a rider who leaves takes their beast');
const d2 = w.addPlayer(ch, {}); ok(D.allyOf(w, d2) && D.allyOf(w, d2).ty === 'coyote', 'and comes back with it');
// a dead rider's pet goes too
w.kill(d2, null); ok(!D.allyOf(w, d2), 'when its rider dies, the beast goes');
run(2);
console.log(failed ? failed + ' FAILED' : 'ALL PASS');
process.exit(failed ? 1 : 0);
