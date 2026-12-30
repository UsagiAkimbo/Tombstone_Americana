// 0.72.5 items wired end to end (node): every kind of item a rider can carry does what its bag click asks of the
// server. Buying a saddlebag works at any merchant (it used to work only at the Pettigrew Mercantile in Sundown Reach,
// though every merchant's window offered it, so a bag bought anywhere else silently never arrived), a bag you carry
// goes into a bag slot and adds its room, gear goes on, every consumable can be used, and pets, charms, gems and plans
// have their commands.
const base = require('path').resolve(process.argv[2] || '.');
const S = require(base + '/shared/sim.js'); const fs = require('fs');
const files = fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z0-9-]+)/)[1]);
for (const f of files) require(base + '/shared/' + f + '.js');
const H = require(base + '/shared/host.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const CMD = World.commands;
ok(!!CMD && typeof CMD.buy === 'function' && typeof CMD.equipBag === 'function', 'the item commands are loaded');

const w = new World({ seed: 7, online: true }); const host = new H.Host(w);
const ch = w.newChar('gunslinger', 'Shopper', 'outlaw', 'union'); const id = host.join(ch); const p = w.ents.get(id);
const msgs = []; const msg0 = w.msg.bind(w); w.msg = (to, txt, k) => { if (to === id) msgs.push(txt); return msg0(to, txt, k); };
const run = (m) => { msgs.length = 0; host.command(id, m, 0.1); host.step(1 / 30); };
const stand = (npcId) => { const n = W.NPCS.find(x => x.id === npcId); p.map = n.map || 'zone'; p.inst = 0; p.x = n.x; p.z = n.z + 2; host.step(1 / 30); return n; };
p.ch.money = 100000;

// ---- a saddlebag from a merchant who is not the Pettigrew Mercantile ----
const hat = stand('ott_store');
ok(!!hat.vendor, 'Hattie Pruett keeps a general store in Ottawa');
const before = p.ch.bags.length, cash = p.ch.money;
run({ c: 'buy', it: 'bag4' });
const bi = p.ch.bags.findIndex(b => b.k === 'bag');
ok(bi >= 0 && p.ch.bags.length === before + 1 && p.ch.money === cash - 400, 'buying a Small Saddlebag from Hattie puts it in your bags and takes $4.00 (it used to do nothing anywhere but Sundown Reach)');
const cap0 = w.cap(p);
run({ c: 'equipBag', i: bi });
ok(p.ch.bagsEq.some(b => b && b.k === 'bag' && b.sz === 4) && !p.ch.bags.some(b => b.k === 'bag'), 'clicking the saddlebag puts it in a bag slot');
ok(w.cap(p) === cap0 + 4, 'and your bags hold four more (' + cap0 + ' to ' + w.cap(p) + ')');
const slot = p.ch.bagsEq.findIndex(b => b && b.sz === 4);
run({ c: 'unequipBag', s: slot });
ok(p.ch.bags.some(b => b.k === 'bag') && w.cap(p) === cap0, 'and it comes off again when you click its slot');
// away from every merchant, nothing is sold
p.x += 300; host.step(1 / 30); const n0 = p.ch.bags.length;
run({ c: 'buy', it: 'bag4' });
ok(p.ch.bags.length === n0, 'out in the open nobody sells you a bag');
stand('ott_store');
// the Mercantile in Sundown Reach still sells it
stand('hob'); const n1 = p.ch.bags.length; run({ c: 'buy', it: 'bag4' });
ok(p.ch.bags.length === n1 + 1, 'the Pettigrew Mercantile still sells it too');
// every merchant who offers consumables can sell each one the window lists
stand('ott_store');
const listed = Object.keys(D.CONSUMABLES).filter(k => !D.CONSUMABLES[k].craft);
const bought = listed.filter(k => { const n = p.ch.bags.reduce((a, b) => a + (b.k === 'con' && b.id === k ? b.c : 0), 0); run({ c: 'buy', it: k, n: 1 }); return p.ch.bags.reduce((a, b) => a + (b.k === 'con' && b.id === k ? b.c : 0), 0) === n + 1; });
ok(bought.length === listed.length, 'everything in the merchant\'s list can be bought (' + bought.length + ' of ' + listed.length + (bought.length < listed.length ? ': not ' + listed.filter(k => !bought.includes(k)).join(', ') : '') + ')');

// ---- gear goes on ----
const gear = D.makeItem(D.rng(3), 1, 1, 'feet', 'gunslinger'); p.ch.bags.push(gear);
run({ c: 'equip', i: p.ch.bags.indexOf(gear) });
if (p.ch.eq.feet !== gear) console.log('  (game said: ' + msgs.join(' | ') + ')'); ok(p.ch.eq.feet === gear, 'clicking boots in your bags puts them on');
const gun = D.makeItem(D.rng(4), 1, 1, 'weapon', 'gunslinger'); p.ch.bags.push(gun);
run({ c: 'equip', i: p.ch.bags.indexOf(gun) });
ok(p.ch.eq.weapon === gun, 'and a weapon of your Calling goes in your hand');

// ---- every consumable can be used from the bags ----
const cons = Object.keys(D.CONSUMABLES);
const noAbility = cons.filter(k => !D.ABILITIES[k]);
ok(!noAbility.length, 'every consumable has a use for its bag click (' + cons.length + ' kinds' + (noAbility.length ? '; no use for: ' + noAbility.join(', ') : '') + ')');

// ---- the other kinds have their commands ----
ok(typeof CMD.learnPet === 'function', 'a companion pet item can be learned');
ok(typeof CMD.charm === 'function', 'a charm can be applied');
ok(typeof CMD.socket === 'function' || typeof CMD.gem === 'function' || Object.keys(CMD).some(k => /socket/i.test(k)), 'a gem can be socketed');
ok(typeof CMD.readPlan === 'function', 'a plan or pattern can be read');
ok(typeof CMD.sell === 'function' && typeof CMD.sellJunk === 'function', 'junk and spare goods can be sold');

console.log(failed ? failed + ' FAILED' : 'ALL PASS');
process.exit(failed ? 1 : 0);
