// 0.60 looks, items and bandanas (node): a rider's look chosen at creation and kept; the barber; hiding the hat and the
// duster; the WoW-size item catalog (gear named and finished the same everywhere, general items beside it); the
// bandana as the tabard slot (no stats, sold by outfitters, a homeland and a side bandana, a gang's colours); and gangs.
const base = process.argv[2];
const S = require(base + '/shared/sim.js');
const fs = require('fs');
const files = fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z0-9-]+)/)[1]);
for (const f of files) require(base + '/shared/' + f + '.js');
const { World, D } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const w = new World(); const CMD = World.commands;
const msgs = {}; const m0 = w.msg.bind(w); w.msg = (id, t, k) => { (msgs[id] = msgs[id] || []).push(t); return m0(id, t, k); };
let seq = 0;
const mk = (cls, side, look) => { const ch = w.newChar(cls, 'Lk' + (++seq), 'frontiersman', side, look); ch.lvl = 10; ch.money = 5000; return w.addPlayer(ch, {}); };

// ---------------- looks ----------------
const lk = [1, 3, 4, 2, 5, 6, 0, 3, 2, 1];
const a = mk('gunslinger', 'union', lk);
ok(JSON.stringify(a.ch.look) === JSON.stringify(lk), 'a rider keeps the look chosen at creation');
const b = mk('drifter', 'union');
ok(Array.isArray(b.ch.look) && b.ch.look.length === 10 && D.cleanLook(b.ch.look), 'a rider made without one gets a sensible look');
ok(JSON.stringify(D.cleanLook([0, 9, 99, -1, 'x', 0, 3, 0, 0, 0])) === '[0,0,0,0,0,0,3,0,0,0]', 'a look from the client is cleaned');
const m1 = a.ch.money, nl = lk.slice(); nl[4] = 1; CMD.setLook(w, a, { lk: nl });
ok(a.ch.look[4] === 1 && a.ch.money === m1 - (50 + 10 * 10), 'the barber changes the look for 50 plus 10 a level');
CMD.hideSlot(w, a, { s: 'head' }); a.ch.eq.head = D.makeItem(D.rng(1), 10, 1, 'head', 'gunslinger');
ok(!D.gearVisuals(a.ch).head, 'the hat can be hidden'); CMD.hideSlot(w, a, { s: 'head' }); ok(!!D.gearVisuals(a.ch).head, 'and shown again');

// ---------------- the catalog ----------------
const C0 = D.CATALOG, gen = D.generalItems(), bd = D.BANDANAS();
ok(C0.gear + gen.length > 116000, C0.gear.toLocaleString() + ' pieces of gear and ' + gen.length + ' general items: ' + (C0.gear + gen.length).toLocaleString() + ' in all (WoW lists over 116,000)');
let same = 0; for (let i = 0; i < 400; i++) { const id = Math.floor(i * C0.gear / 400), it = D.catalogItem(id); if (it && D.catalogIdOf(it) === id && D.catalogName(id).n === it.n) same++; }
ok(same === 400, 'every catalog item knows its own number and name (' + same + '/400 sampled)');
const drop = D.makeItem(D.rng(77), 12, 2, 'chest', 'warden', null, { at: 'iron' });
ok(drop.cid != null && drop.fin && D.catalogItem(drop.cid).n === drop.n, 'loot is catalog items: ' + drop.n);
ok(!C0.groups.find(g => g.slot === 'neck').bases.some(b => /Bandana|Kerchief|Rag/.test(b[0])), 'bandanas are no longer neck items');

// ---------------- the bandana: WoW's tabard slot ----------------
ok(D.SLOT_NAMES.tabard === 'Bandana' && D.slotsFor('tabard').join() === 'tabard' && !D.SLOTS.includes('tabard'), 'the Bandana slot stands beside the 16 stat slots');
ok(bd.length >= 72 + 3 + 20 && bd.every(x => x.s === 'tabard' && !x.st), bd.length + ' bandanas, none with stats: 6 cuts in 12 colours, the sides\' and a bandana for each map');
ok(gen.filter(x => x.cat === 'Bandanas').length === bd.length, 'the codex lists them');
const shop = D.shopStock('out_s'), sb = shop.filter(e => e.tab === 'tabard');
ok(sb.length === 73 && sb.some(e => e.it.n === 'Sundown Reach Bandana'), 'Molly the outfitter sells 72 bandanas and the Sundown Reach bandana');
const dcB = D.shopStock('out_dc').filter(e => e.tab === 'tabard'), ricB = D.shopStock('out_ric').filter(e => e.tab === 'tabard');
ok(dcB.some(e => e.it.n === 'Union Blue Bandana') && ricB.some(e => e.it.n === 'Confederate Grey Bandana') && !dcB.some(e => e.it.side === 'confed'), 'Washington City sells Union Blue, Richmond Confederate Grey and Butternut');
const it0 = JSON.parse(JSON.stringify(sb[0].it)); a.ch.bags.push(it0); const st0 = JSON.stringify(a.ch.st || {});
w.equip(a, a.ch.bags.length - 1);
ok(a.ch.eq.tabard && a.ch.eq.tabard.n === it0.n && JSON.stringify(a.ch.st || {}) === st0, 'a bandana goes in the Bandana slot and changes no stats');
const gv = D.gearVisuals(a.ch);
ok(gv.tabard && gv.tabard[0] === 'bandana' && gv.tabard[1] === it0.col[0], 'other riders see it in its colours');
ok(D.avgItemLevel(a.ch.eq) === D.avgItemLevel(Object.assign({}, a.ch.eq, { tabard: undefined })), 'it does not count toward item level');

// ---------------- gangs ----------------
ok(D.CHANNELS.guild === 'Gang', 'the guild channel is the Gang channel');
const boss = mk('warden', 'union'), mem = mk('hexer', 'union');
CMD.gcreate(w, boss, { n: 'Hole in the Wall' });
const g = Object.values(w.shared.guilds).find(x => x.n === 'Hole in the Wall');
ok(g && boss.ch.guild === g.id && (msgs[boss.id] || []).some(t => /founded Hole in the Wall/.test(t)), 'a boss founds a gang');
CMD.ginvite(w, boss, { n: mem.name }); CMD.gaccept(w, mem, {});
ok(mem.ch.guild === g.id, 'and invites a rider into it');
CMD.gcolors(w, mem, { i: 3 }); ok(!g.col && (msgs[mem.id] || []).some(t => /Only the gang boss/.test(t)), 'only the boss picks the colours');
CMD.gcolors(w, boss, { i: 7 }); ok(g.col === 7, 'the boss sets the gang\'s colours to ' + D.GANG_COLORS[7][0]);
const mm = mem.ch.money; CMD.gbandana(w, mem, {});
const gb = mem.ch.bags.find(x => x.gang === g.id);
ok(gb && gb.n === 'Hole in the Wall Colors' && gb.col[0] === D.GANG_COLORS[7][1] && mem.ch.money === mm - D.GANG_BANDANA_COST, 'a member buys the gang bandana in those colours (' + gb.n + ')');
const lone = mk('drifter', 'union'); CMD.gbandana(w, lone, {}); ok(!lone.ch.bags.some(x => x.gang), 'a rider with no gang gets none');
ok(!/[Oo]utfit(?!ter)/.test(fs.readFileSync(base + '/shared/social.js', 'utf8') + fs.readFileSync(base + '/js/social-ui.js', 'utf8')), 'the word on every gang message and button is gang');
// 0.62 each Calling starts dressed for it (Mr. Pena's list)
{ const w2 = new S.World(), st = (c, side) => w2.newChar(c, 'S', 'frontiersman', side);
  const g = st('gunslinger').eq, hx = st('hexer').eq, ms = st('madsci').eq, wd = st('warden').eq, dr = st('drifter').eq, us = st('usoldier', 'union').eq, cs = st('csoldier', 'confed').eq;
  ok(g.chest.n === 'White Button-Down Shirt' && D.visualOf(g.chest)[1] === '#eeeae0' && g.weapon, 'the Gunslinger starts in a white button-down shirt, with the gun');
  ok(D.visualOf(hx.chest)[0] === 'rolledshirt' && D.visualOf(hx.chest)[5] === 'gold' && D.visualOf(ms.chest)[0] === 'collarshirt' && D.visualOf(ms.chest)[5] === 'gold' && D.visualOf(ms.chest)[1] === D.visualOf(hx.chest)[1] && ms.legs.n === hx.legs.n, 'the Hexer and the Mad Scientist both wear a white shirt with gold buttons: his sleeves rolled, the professor\'s collar and cuffs');   // 0.62b
  ok(D.visualOf(wd.chest)[0] === 'huntshirt' && D.visualOf(wd.chest)[5] === 'beads' && wd.feet.n === 'Beaded Moccasins' && wd.legs, 'the Warden starts in beaded buckskin, leggings and moccasins');
  ok(D.visualOf(dr.chest)[0] === 'pelt' && D.visualOf(dr.legs)[3] === 'fur' && dr.head.n === 'Coonskin Cap', 'the Drifter starts in pelts');
  ok(us.chest.n === 'Union Sack Coat' && D.visualOf(us.chest)[0] === 'uniform' && D.visualOf(us.head)[0] === 'kepi' && cs.chest.n === 'Confederate Shell Jacket' && D.visualOf(cs.head)[1] === '#8a8c8e', 'each Soldier starts in their side\'s uniform and forage cap');
  ok([g, hx, ms, wd, dr, us, cs].every(e => Object.values(e).every(it => it.l === 1 && it.q === 0 && it.st)), 'starting outfits are plain level 1 items with stats');
  ok(D.cleanLook([0, 1, 0, 0, 0, 0, 0, 0, 0, 0])[2] === D.LOOK.heritages[1].skin[0], 'the heritage sets the skin tone: a tone outside it is put back');
}
console.log(failed ? failed + ' FAILED' : 'ALL PASS');
process.exit(failed ? 1 : 0);
