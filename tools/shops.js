// 0.30 gear shops: world-side checks (node)
const base = process.argv[2];
const S = require(base + '/shared/sim.js');
for (const f of ['content','prof','mounts','rep','social','market','pvp','ach','basin','works','loot','cook','calling','town','townsfolk','smith']) require(base + '/shared/' + f + '.js');
const { World, D, W } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const w = new World(); const CMD = World.commands;
ok(Object.keys(D.SHOPS).length === 4, 'four gear shops');
const a = D.shopStock('gun_s'), b = D.shopStock('gun_s');
ok(a === b && a.length > 20, 'gunsmith stock is fixed and full (' + a.length + ' items)');
// determinism: same items regardless of cache (fresh worker)
delete require.cache[require.resolve(base + '/shared/smith.js')];
ok(JSON.stringify(D.shopStock('out_s').map(e => e.it.n + e.p)).length > 100, 'outfitter stock builds');
// every class can find a weapon in Saltlick and every armour type has every slot
for (const cls of D.CLASS_LIST) ok(a.some(e => e.it.s === 'weapon' && !D.cantUse(e.it, cls, 10)), 'Gideon sells a ' + cls + ' weapon');
const o = D.shopStock('out_s'); let miss = [];
for (const at of Object.keys(D.ARMOR_TYPES)) for (const s of D.TYPED) if (!o.some(e => e.it.at === at && e.it.s === s)) miss.push(at + ' ' + s);
ok(!miss.length, 'Molly sells every armour type in every armour slot' + (miss.length ? ': missing ' + miss.join(', ') : ''));
ok(o.every(e => e.it.q === 0 && !e.it.bind && !e.it.bound && e.p === e.it.v * 4), 'stock is Common, unbound, priced at four times its sell value');
// NPCs exist and stand where they can be reached
for (const id in D.SHOPS) { const S0 = D.SHOPS[id]; const n = [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === S0.npc); ok(n && n.npc.gearShop === id, S0.n + ' is in the world'); }
// buy
const ch = w.newChar('gunslinger', 'Buyer'); ch.lvl = 10; ch.money = 100000; const p = w.addPlayer(ch, {});
const g = [...w.ents.values()].find(e => e.kind === 'npc' && e.ty === 'gideon');
p.map = g.map; p.inst = 0; p.x = g.x; p.z = g.z + 3 * D.SHOPS.gun_s.face;
ok(World.shopNear(w, p) && World.shopNear(w, p).id === 'gun_s', 'standing at the counter finds the shop');
const me = {}; for (const h of World.meHooks) h(w, p, me);
ok(me.shop && me.shop.id === 'gun_s' && me.shop.left.length === 3 && me.fix === 1, 'the page is told which shop is open, the limited stock and that repairs are here');
const want = a.find(e => e.it.s === 'weapon' && !D.cantUse(e.it, 'gunslinger', 10) && e.it.l === 10);
const m0 = ch.money, n0 = ch.bags.length; CMD.shopBuy(w, p, { k: want.k });
const got = ch.bags[ch.bags.length - 1];
ok(ch.bags.length === n0 + 1 && m0 - ch.money === want.p && got.n === want.it.n && got.uid !== want.it.uid, 'buying ' + want.it.n + ' costs ' + D.money(want.p) + ' and gives a new copy');
got.st.grit = 999; ok(D.shopStock('gun_s').find(e => e.k === want.k).it.st.grit !== 999, 'the bought copy is not tied to the stock');
// featured
const feat = D.shopFeatured('gun_s', me.shop.ep);
ok(feat.length === 3 && feat.every(f => f.it.q === 1 && f.it.bind === 'boe'), 'three Uncommon limited pieces, bind on equip');
ok(JSON.stringify(D.shopFeatured('gun_s', me.shop.ep)) === JSON.stringify(feat), 'limited pieces are the same on page and server for the same 15 minutes');
ok(JSON.stringify(D.shopFeatured('gun_s', me.shop.ep + 1)) !== JSON.stringify(feat), 'they change every 15 minutes');
CMD.shopBuy(w, p, { k: feat[0].k }); const n1 = ch.bags.length; CMD.shopBuy(w, p, { k: feat[0].k });
ok(ch.bags.length === n1 && ch.bags.some(i => i.n === feat[0].it.n), 'a limited piece sells once');
// sell and buyback
const idx = ch.bags.indexOf(got); const m1 = ch.money; CMD.sell(w, p, { i: idx });
ok(!ch.bags.includes(got) && ch.money - m1 === got.v && ch.buyback.length === 1, 'selling at a gear shop pays the sell value and keeps it on the buyback list');
CMD.shopBuyback(w, p, { j: 0 }); ok(ch.bags.includes(got) && ch.buyback.length === 0, 'buyback returns the same item');
for (let i = 0; i < 8; i++) { const it = D.makeItem(D.rng(i), 5, 1, 'feet', 'gunslinger'); w.give(p, it); CMD.shopSell(w, p, { i: ch.bags.indexOf(it) }); }
ok(ch.buyback.length === 6, 'the buyback list keeps the last 6');
// sell junk keeps useful plain gear
const junk = { k: 'junk', n: 'Rusty Spur', v: 3, c: 2 }; w.give(p, junk);
const better = Object.assign(D.makeItem(D.rng(77), 10, 0, 'wrist', 'gunslinger'), {}); better.st = { might: 500 }; w.give(p, better);
const worse = D.makeItem(D.rng(78), 1, 0, 'wrist', 'gunslinger'); worse.st = { might: 0 }; ch.eq.wrist = D.makeItem(D.rng(79), 8, 1, 'wrist', 'gunslinger'); w.give(p, worse);
const wrongType = D.makeItem(D.rng(80), 5, 0, 'legs', 'warden'); w.give(p, wrongType);
CMD.sellJunk(w, p, {});
ok(!ch.bags.includes(junk) && !ch.bags.includes(worse) && !ch.bags.includes(wrongType) && ch.bags.includes(better), 'Sell junk sells grey junk, worse plain gear and iron a gunslinger can\'t wear, and keeps an upgrade');
// bags full and money
ch.money = 0; const n2 = ch.bags.length; CMD.shopBuy(w, p, { k: want.k }); ok(ch.bags.length === n2, 'you can\'t buy without money');
ch.money = 1e7; while (ch.bags.length < w.cap(p)) ch.bags.push({ k: 'junk', n: 'x', v: 1 }); CMD.shopBuy(w, p, { k: want.k }); ok(ch.bags.length === w.cap(p) && ch.money === 1e7, 'you can\'t buy with full bags');
ch.bags.length = 0;
// away from the shop nothing works, and plain vendor sell still works elsewhere
p.x += 60; ok(!World.shopNear(w, p), 'walking away closes the shop'); const n3 = ch.bags.length; CMD.shopBuy(w, p, { k: want.k }); ok(ch.bags.length === n3, 'buying needs the shopkeeper');
// basin shops sell level 11-20
const e = D.shopStock('gun_c'); ok(e.every(x => x.it.l >= 11 && x.it.l <= 20), 'Cinder Gap gunsmith sells levels 11 to 20');
// repair at a shop
const r = D.makeItem(D.rng(3), 10, 1, 'chest', 'gunslinger'); r.dur = 0; ch.eq.chest = r; p.x = g.x; ch.money = 1e6; CMD.repair(w, p, {}); ok(r.dur === r.mdur, 'Gideon repairs gear');
// counter obstacles don't block shopkeepers' fronts: a point in front of each counter is free
if (w.blocked || W.blocked) { const bl = w.blocked ? (x, z, m) => w.blocked(x, z, m) : (x, z, m) => W.blocked(x, z, m); for (const id in D.SHOPS) { const S0 = D.SHOPS[id]; ok(!bl(S0.x, S0.z + S0.face * 1.6, S0.map), S0.n + '\'s customers have room in front of the counter'); } }
let err = null; try { for (let i = 0; i < 300; i++) w.tick(0.05); } catch (x) { err = x; } ok(!err, 'the world runs 15 s with the shops' + (err ? ': ' + err.stack : ''));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
