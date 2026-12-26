// 0.66 the level cap to 60: the XP curve, three new abilities and seven new talent rows for every Calling, the Swift
// Mustang and the Hellfire Charger, Greater and Superior Charms, Flawless and Perfect gems, Expert Charmwork and
// Lapidary, and PvP brackets (node).
const base = process.argv[2];
const S = require(base + '/shared/sim.js');
const fs = require('fs');
const files = fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z0-9-]+)/)[1]);
for (const f of files) require(base + '/shared/' + f + '.js');
const { World, D } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
D.CAL_NOW = Date.UTC(2026, 7, 10, 19);   // an ordinary August day: no holiday bonuses in the numbers
const w = new World(); w.online = true; const CMD = World.commands;
const msgs = {}; const m0 = w.msg.bind(w); w.msg = (id, t, k) => { (msgs[id] = msgs[id] || []).push(t); return m0(id, t, k); };
const last = (p) => (msgs[p.id] || []).slice(-1)[0] || '';
let seq = 0;
const mk = (cls, lvl) => { const ch = w.newChar(cls, 'Lc' + (++seq), 'frontiersman', cls === 'csoldier' ? 'confed' : 'union'); ch.lvl = lvl || 20; ch.money = 900000; return w.addPlayer(ch, {}); };
const run = (sec) => { for (let i = 0; i < sec * 10; i++) w.tick(0.1); };
const npc = (ty) => [...w.ents.values()].find(e => e.kind === 'npc' && (e.ty === ty || D.actsAs && D.actsAs(e.ty) === ty));
const goTo = (p, e) => { p.map = e.map; p.inst = 0; p.x = e.x + 1.5; p.z = e.z + 1; };
const finish = (p) => { for (let i = 0; i < 80 && p.cast; i++) w.tick(0.1); };
run(0.2);

// ---------------- the cap and the curve ----------------
ok(D.MAXLVL === 60 && D.XPNEXT.length === 61 && D.XPNEXT[60] === 0, 'the level cap is 60');
let up = true; for (let l = 2; l < 60; l++) if (!(D.XPNEXT[l] > D.XPNEXT[l - 1])) up = false;
ok(up && D.XPNEXT[19] === 30200 && D.XPNEXT[20] > 30200, 'each level costs more than the last, and levels 1 to 20 cost what they did (' + D.XPNEXT[20] + ' for 20, ' + D.XPNEXT[59] + ' for 59)');
const kills = (l) => Math.round(D.XPNEXT[l] / (20 + l * 14));
ok(kills(20) >= 100 && kills(20) <= 115 && kills(59) >= 170 && kills(59) <= 190, 'about ' + kills(20) + ' even-level kills a level at 20 and ' + kills(59) + ' at 59');
const a = mk('gunslinger', 20); w.giveXp(a, D.XPNEXT[20] + 10);
ok(a.ch.lvl === 21, 'a level 20 rider goes on to 21 (' + last(a) + ')');
a.ch.lvl = 59; a.ch.xp = 0; w.giveXp(a, D.XPNEXT[59] * 3);
ok(a.ch.lvl === 60 && a.ch.xp === 0, 'and stops at 60');
const L20 = mk('warden', 20), L60 = mk('warden', 60);
ok(L60.mhp > L20.mhp * 2.2, 'a level 60 Warden has far more health than a level 20 one (' + L20.mhp + ' to ' + L60.mhp + ')');
const m60 = w.spawnMob('coyote', 'zone', 0, 0, 0); m60.lvl = 60; w.mobStats(m60); m60.hp = m60.mhp;
ok(m60.mhp > 1500, 'monsters scale to 60 the same way (' + m60.mhp + ' health)');
const g60 = D.makeItem(w.rand, 60, 3, 'chest', 'warden'), g20 = D.makeItem(w.rand, 20, 3, 'chest', 'warden');
ok(g60.l === 60 && (g60.st.armor || 0) > (g20.st.armor || 0) * 1.5, 'gear goes to item level 60 (' + g60.n + ', armor ' + g60.st.armor + ' against ' + g20.st.armor + ' at 20)');
ok(D.CATALOG.levels === 60 && D.CATALOG.gear > 400000 && D.catalogItem(D.CATALOG.gear - 1).l === 60, 'the Item Codex runs to level 60: ' + D.CATALOG.gear.toLocaleString() + ' pieces');

// ---------------- new abilities ----------------
const NEW = D.NEW_ABILITIES_66;
ok(NEW.length === 24 && Object.keys(D.CLASSES).every(c => NEW.filter(id => D.ABILITIES[id].cls === c).map(id => D.ABILITIES[id].lvl).join() === '26,40,54'), 'every Calling learns three new abilities, at 26, 40 and 54');
ok(NEW.every(id => D.CLASS_ABILITIES[D.ABILITIES[id].cls].includes(id) && D.ABILITIES[id].desc && D.trainable(id)), 'each is on its Calling\'s list with a description, and trainable');
const tr = (p) => { const e = [...w.ents.values()].find(e => e.kind === 'npc' && D.CALLING_TRAINER_BY[e.ty] && (D.CALLING_TRAINER_BY[e.ty].calling === p.cls || D.CALLING_TRAINER_BY[e.ty].calling === '*') && !e.inst); goTo(p, e); };
const lo = mk('hexer', 39); tr(lo); CMD.trainCalling(w, lo, { ab: 'h_ledger' });
ok(!D.knows(lo.ch, 'h_ledger') && /level 40/.test(last(lo)), 'Collect the Debt waits for level 40');
lo.ch.lvl = 40; CMD.trainCalling(w, lo, { ab: 'h_ledger' }); ok(D.knows(lo.ch, 'h_ledger'), 'and is trained at 40');
const fight = (cls, ab, lvl) => {
  const p = mk(cls, lvl || 54); tr(p); CMD.trainAll(w, p);
  const mob = w.spawnMob('coyote', p.map, 0, p.x + 3, p.z); mob.lvl = 54; w.mobStats(mob); mob.hp = mob.mhp = mob.mhp * 20;
  p.cds = {}; p.gcd = 0; p.res = p.mres; const tgt = D.ABILITIES[ab].tgt === 'friend' ? p.id : mob.id;
  if (D.ABILITIES[ab].tgt === 'friend') p.hp = Math.round(p.mhp * 0.3);
  const hp0 = mob.hp, me0 = p.hp, used = w.use(p, ab, tgt); finish(p); run(0.3);
  return { p, mob, used, dealt: hp0 - mob.hp, healed: p.hp - me0 };
};
let r = fight('warden', 'w_anvil');
ok(r.used && r.dealt > 0 && r.mob.auras.some(x => x.id === 'dented'), 'Anvil Blow hits and dents the foe (' + r.dealt + ')');
r = fight('warden', 'w_rockslide'); ok(r.used && r.dealt > 0 && r.mob.auras.some(x => x.kind === 'stun'), 'Rockslide buries everything near the Warden');
r = fight('gunslinger', 'g_silver'); ok(r.used && r.dealt > 0, 'Silver Bullet (' + r.dealt + ')');
r = fight('gunslinger', 'g_highnoon'); ok(r.used && r.p.auras.some(x => x.id === 'highnoon'), 'High Noon');
r = fight('lamplighter', 'l_rekindle'); ok(r.used && r.healed > 0 && r.p.auras.some(x => x.id === 'rekindle'), 'Second Dawn heals and wards (' + r.healed + ')');
r = fight('hexer', 'h_deadhand'); ok(r.used && r.dealt > 0 && r.mob.auras.some(x => x.kind === 'stun'), 'Aces and Eights');
r = fight('drifter', 'd_rattler'); ok(r.used && r.mob.auras.some(x => x.id === 'rattler'), 'Rattlesnake Kiss poisons');
r = fight('usoldier', 'us_gatling'); ok(r.used && r.dealt > 0, 'the Gatling Gun (' + r.dealt + ')');
r = fight('csoldier', 'cs_williams'); ok(r.used && r.dealt > 0, 'the Williams Gun (' + r.dealt + ')');
r = fight('madsci', 'ms_lazarus'); ok(r.used && r.healed > 0, 'the Lazarus Engine (' + r.healed + ')');

// ---------------- talents ----------------
const tal = D.TALENTS, cls = Object.keys(D.CLASSES);
ok(D.TALENT_LVLS.length === 14 && D.TALENT_LVLS.slice(7).join() === '24,30,36,42,48,54,60', 'seven more talent rows, at 24, 30, 36, 42, 48, 54 and 60');
ok(cls.every(c => tal[c].length === 14 && tal[c].every(row => row.length === 3 && row.every(t => t.n && t.d && !/undefined|NaN/.test(t.d)))), 'every Calling has fourteen rows of three');
const refsOk = cls.every(c => tal[c].every(row => row.every(t => ['ab', 'cdr', 'costAb', 'castAb'].every(k => !t.m[k] || Object.keys(t.m[k]).every(id => D.ABILITIES[id] && D.ABILITIES[id].cls === c)))));
ok(refsOk, 'every talent that names an ability names one of its own Calling\'s');
const names = cls.every(c => new Set(tal[c].flat().map(t => t.n)).size === 42);
ok(names, 'no Calling has two talents with one name');
const tw = mk('warden', 60), hp0 = tw.mhp; tw.ch.tal = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; w.recalc(tw);
ok(tw.mhp > hp0, 'a level 60 Warden\'s talents add up (' + hp0 + ' to ' + tw.mhp + ' health)');
const tg = mk('gunslinger', 60); tg.ch.tal = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]; w.recalc(tg);
ok(tg.tm.ab.quickdraw >= 0.3 && tg.tm.ab.aimed >= 0.3, 'Deadliest Draw at 60: ' + tal.gunslinger[13][1].d);
const yl = mk('hexer', 30); yl.ch.tal = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; D.fixTalents ? D.fixTalents(yl.ch) : null;
ok(D.TALENT_LVLS.filter(l => l <= 30).length === 9, 'at 30 a rider has nine rows open');

// ---------------- mounts ----------------
const liv = npc('juniper');
const rid = mk('drifter', 39); goTo(rid, liv); CMD.buyMount(w, rid, { m: 'mustang' });
ok(!(rid.ch.mounts || []).includes('mustang'), 'the Swift Mustang waits for level 40');
rid.ch.lvl = 40; CMD.buyMount(w, rid, { m: 'mustang' }); ok((rid.ch.mounts || []).includes('mustang') && D.AURA_SPEED.m_mustang === 1.3, 'and then runs 130% faster (' + last(rid) + ')');
rid.ch.lvl = 60; CMD.buyMount(w, rid, { m: 'charger' }); ok((rid.ch.mounts || []).includes('charger') && D.MOUNTS.charger.speed === 1.6, 'the Hellfire Charger at 60');

// ---------------- Charmwork and Lapidary past 100 ----------------
ok(D.PROFS.charmwork.expert === 'charmer' && D.PROFS.lapidary.expert === 'lapidary', 'Charmwork and Lapidary teachers train Experts');
const cw = mk('lamplighter', 30); cw.ch.prof = cw.ch.prof || {}; cw.ch.prof.charmwork = 95;
goTo(cw, npc('charmer')); CMD.expert(w, cw, { p: 'charmwork' });
ok(cw.ch.expert && cw.ch.expert.charmwork && D.profCap(cw.ch, 'charmwork') === 200, 'an Expert Charmworker can reach 200 (' + last(cw) + ')');
const ch2 = Object.keys(D.CHARMS).filter(k => /^ch2_/.test(k)), ch3 = Object.keys(D.CHARMS).filter(k => /^ch3_/.test(k));
ok(ch2.length === 9 && ch3.length === 8 && ch2.concat(ch3).every(id => Object.values(D.RECIPES).some(R => R.out && R.out.charm === id && R.s > 100 && R.s <= 200)), 'nine Greater and eight Superior Charms, made between skill 110 and 200');
const g2 = Object.keys(D.GEMS).filter(k => /^g[23]_/.test(k));
ok(g2.length === 7 && g2.every(id => D.GEMS[id].ico && D.GEMS[D.GEMS[id].ico] && Object.values(D.RECIPES).some(R => R.out && R.out.gem === id && R.p === 'lapidary')), 'seven Flawless and Perfect gems');
cw.ch.eq.chest = Object.assign({ k: 'gear' }, D.makeItem(w.rand, 25, 2, 'chest', 'lamplighter')); cw.ch.bags = [D.charmItem('ch2_chest', 2)];
CMD.charm(w, cw, { b: 0 }); ok(!cw.ch.eq.chest.ench && /level 30/.test(last(cw)), 'a Greater Charm won\'t take to level 25 gear');
cw.ch.eq.chest = Object.assign({ k: 'gear' }, D.makeItem(w.rand, 32, 2, 'chest', 'lamplighter')); w.recalc(cw); const grit0 = cw.st.grit;
CMD.charm(w, cw, { b: 0 }); ok(cw.ch.eq.chest.ench && cw.ch.eq.chest.ench.id === 'ch2_chest' && cw.st.grit === grit0 + 10, 'but does on level 32 gear: +10 grit');
const y30 = D.unmakeYield({ q: 3, l: 45 }, () => 0.9), y10 = D.unmakeYield({ q: 3, l: 10 }, () => 0.9);
ok((y30.witchbone || 0) === (y10.witchbone || 0) + 2, 'level 45 gear unmakes into more (' + JSON.stringify(y30) + ')');

// ---------------- PvP brackets ----------------
ok(D.bracket(10) === 1 && D.bracket(19) === 1 && D.bracket(20) === 2 && D.bracket(59) === 5 && D.bracket(60) === 6 && D.bracketName(6) === 'level 60' && D.bracketName(2) === 'levels 20 to 29', 'brackets 10-19, 20-29 ... 50-59 and 60');
const q1 = mk('gunslinger', 60), q2 = mk('gunslinger', 15), q3 = mk('warden', 60);
for (const p of [q1, q2, q3]) goTo(p, npc('juniper'));
CMD.arenaQueue(w, q1, { size: 2 }); CMD.arenaQueue(w, q2, { size: 2 }); CMD.arenaQueue(w, q3, { size: 2 });
run(D.ARENA.wait + 1.5);
ok(q1.arena && q3.arena && q1.arena === q3.arena && q1.arTeam !== q3.arTeam && (!q2.arena || q2.arena !== q1.arena), 'the Bullring pairs two level 60s and leaves the level 15 for riders of their own levels ' + JSON.stringify([q1.arena, q2.arena, q3.arena]));
console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
