// SUNDOWN REACH - 0.73: casting and wardrobe. Wraps G.humanSpecFromOld (js/human.js) so every townsman and outlaw gets a
// heritage, face, hair, beard and clothes that fit who they are, chosen the same way every time from their id.
// What a record says itself (sex, skirt, col, hat, pants, cap, look, weapon, belt, kerchief...) is kept.
// A record with child: true becomes a child: no beard, make-up, scars or weapons, plain clothes (spec.child = true).
'use strict';
(() => {
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.humanSpecFromOld) return;
const D = WWD, L = D.LOOK;

const hash = (s) => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const darker = (h, k) => { const n = parseInt(String(h).slice(1), 16); return '#' + [n >> 16, n >> 8, n].map(v => Math.round((v & 255) * k).toString(16).padStart(2, '0')).join(''); };

const npcs = new Map();
function record(info) {
  if (!info) return null;
  if (info.k === 'm') return D.MOBS[info.ty] || null;
  if (info.k !== 'n') return null;
  let n = npcs.get(info.ty);
  if (!n) { const W = window.WWW; n = W && W.NPCS.find(x => x.id === info.ty); if (n) npcs.set(info.ty, n); }
  return n || null;
}

// ---------------- who they are ----------------
// heritage (an index into D.LOOK.heritages) where the name or the story says; otherwise a seeded mix
const HER = [
  [4, /Reyes|Ruiz|Morales|Arrieta|Navarro|Vega\b|Delgado|Calder[oó]n|Ochoa|Vasquez|Arriaga|Villase[nñ]or|Ybarra|Molero|Ronquillo|Benito|Ibarra|Se[nñ]ora|^Don |Do[nñ]a |Spanish Guard|Mir[oò]/],
  [2, /Freeman|Keckley|Pompey|Hannibal|Cuffee|Grovner|Hagar Bailey|Deacon Isaiah|Mother Ruth Grant|Reverend Augustus Ward|Coffey|Habersham|Cato Simms|Pankey|Encalade|Picou|\bMorel\b|Phoebe Gibbs|Toomer|July Spaulding|Ishmael Grant|Joshua Hall|Isaiah Knight|Okafor|Moses Lamar|Jubilee Day/],
  [3, /\bLin Wei\b/],
  [1, /Larocque|Desjarlais|Gingras|Morrison/],
  [0, /Brandt|Lindqvist|Halvors|Bergstrom|Lindgren|Lindahl|Haug|Sandvold|Nygaard|Thors|Brekke|Haldorsen|Gunder|Nesheim|Aas\b|Rask|Ekberg|Ekdahl|Nyberg|Olson|Lunde|Holm\b|Wold\b|Moe\b|Berg\b|Schermerhorn|Van |Ten Eyck|Weiss|Vogel|Klein|Feld|Kowalski|Novak|Moretti|Bellini|Bianchi|O'Malley|O'Neill|Flynn|Doyle|Rourke|Dwyer|Mulligan|Kearney|MacLeod|McAlister|Gunn\b|Rees|Pryce|Fontenot|Thibodeaux|Leblanc|Guidry|Broussard|Landry|Boudreaux|Dufresne|Arnaud|Duval/],
];
const MIX = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 4, 4, 2, 2, 2, 1, 1, 3, 3];

// ---------------- what they do ----------------
// m, f: [chest, legs, feet, hat, waist]; ride: a woman in this work wears trousers; beard, hairM, hairF: choices;
// neck, off, back: extras; heavy: how often a heavy build
const R = (re, o) => Object.assign({ re }, o);
const ROLES = [
  R(/Sheriff|Marshal(?!.*Host)|Deputy|Constable|Ranger|Police|Patrol|Watch\b|Sentry|Guard|Provost|Turnkey|Detective|Inspector|Pinkerton|Operative|Agent Desmond/i,
    { m: ['vest', 'trousers', 'boots', 'stetson', 'gunbelt'], f: ['vest', 'trousers', 'tallboots', 'stetson', 'gunbelt'], ride: 1, beard: ['mustache', 'handlebar', 'stubble', 'none', 'goatee'], badge: 1 }),
  R(/Preacher|Reverend|Father |Père|Pastor|Chaplain|Deacon|Dominie|Sexton|Elder |Brother |Parson|Church|Bishop|\bMission/i,
    { m: ['frock', 'trousers', 'shoes', 'flatbrim', 'belt'], f: ['dress', 'skirt', 'shoes', 'flatbrim', 'cord'], beard: ['none', 'none', 'chops', 'goatee', 'full'], hairM: ['part', 'slick', 'long'], shirt: '#f0ece0', off: 'bible' }),
  R(/Sister |Mère|Matron|Nurse/i, { m: ['frock', 'trousers', 'shoes', 'flatbrim', 'belt'], f: ['dress', 'skirt', 'shoes', 'flatbrim', 'cord'], hairF: ['bun', 'gibson'], modest: 1 }),
  R(/Bank|Commerce|Savings|Mayor|Governor|Alderman|Exchange|Board of|Commissioner|Judge|Mr\. Lucius|Factor\b|Manager|Superintendent|Land Office|Land Company|Riggs|Ledger|Assessor|Collector|Records|Impresario|Planter|Colonel Plug/i,
    { m: ['frock', 'stripes', 'spats', 'tophat', 'belt'], f: ['dress', 'skirt', 'shoes', 'flatbrim', 'sash'], beard: ['mustache', 'chops', 'none', 'goatee'], hairM: ['slick', 'part'], neck: 'bolo', heavy: 0.3 }),
  R(/Doc\b|Doctor|Dr\.|Surgeon|Chemist|Apothecary|Druggist|Physician|Professor|Profesor|Geolog|Engineer|Surveyor|Naturalist|Museum|Museo|Smithsonian|Territorial Archive|Secretary/i,
    { m: ['collarshirt', 'trousers', 'shoes', 'bowler', 'belt'], f: ['frock', 'trousers', 'boots', 'flatbrim', 'belt'], beard: ['goatee', 'mustache', 'none', 'none'], hairM: ['part', 'slick'], hairF: ['gibson', 'bun', 'bob'], shirt: '#e8e4d8' }),
  R(/Barkeep|Saloon|Card |Gambler|Dealer|Sharp|Shill|Croupier|Faro|Roulette|House Tough|Door Man|Piano|Fiddler|Musician|\bBand\b|\bOrgan\b|Stage Manager|Opera|Soprano|Carnival|Fortune|Arena|Sweetheart|Mardi|Claqueur|Usher|Dandy/i,
    { m: ['vest', 'stripes', 'shoes', 'bowler', 'belt'], f: ['dress', 'skirt', 'boots', 'flatbrim', 'sash'], beard: ['handlebar', 'mustache', 'goatee', 'none'], hairM: ['slick', 'part', 'tail'], hairF: ['longwave', 'gibson', 'sidebraid', 'longwave'], shirt: '#e8e0cc', neck: 'medallion', rouge: 1 }),
  R(/Smith|Ironmonger|Ironworker|Iron Works|Ironmaster|Founder|Armorer|Gunmaker|Boatwright|Boat Wright|Millwright|Machinist|Forge|Iron Furnace/i,
    { m: ['rolledshirt', 'trousers', 'boots', 'flatcap', 'belt'], f: ['rolledshirt', 'trousers', 'boots', 'flatcap', 'belt'], ride: 1, beard: ['full', 'stubble', 'mustache', 'chops'], hairM: ['crop', 'shag', 'tail'], hairF: ['tail', 'braid', 'bun'], heavy: 0.45 }),
  R(/Mine|Miner|Prospector|Sulfur|Borax|Collier|Kiln|Sandhog|Mucker|Claim|Lumber|Sawmill|Raft|Stock Yards|Dock|Lock |Canal|Levee|Teamster|Mule|Stable|Livery|Remount|Cart|Turpentine|Distiller|Rail Worker|Foreman|Boom|Camp Push|Gas Light|Navy Yard|Roustabout|Butcher|Deckhand/i,
    { m: ['rolledshirt', 'trousers', 'boots', 'slouch', 'belt'], f: ['shirt', 'trousers', 'boots', 'slouch', 'belt'], ride: 1, beard: ['stubble', 'full', 'mustache', 'stubble'], hairM: ['shag', 'crop', 'part'], hairF: ['tail', 'braid', 'sidebraid'], heavy: 0.25 }),
  R(/Rancher|Cowhand|Cowboy|Vaquero|Rustler|Stage|Coach|Pony|Cavalry|Rider|Bounty|Drifter|Gunslinger|Trail|Stagecoach/i,
    { m: ['jacket', 'chaps', 'spurred', 'stetson', 'gunbelt'], f: ['fringejacket', 'chaps', 'spurred', 'stetson', 'gunbelt'], ride: 1, beard: ['stubble', 'mustache', 'none', 'goatee'], hairF: ['braid', 'sidebraid', 'longwave', 'tail'] }),
  R(/Guide|Hunter|Trapper|Voyageur|Hermit|Swamp|Fisher|Ferry|Pilot\b|Captain|(?<!Hotel )\bKeeper|\bLight\b|Lighthouse|Harbor|Lugger|Wharfinger|Steamer|Sailor|Pirate|Mooncusser|Wrecker|Smuggler|Coiner|Moonshiner|Shiner|Runner|Plume/i,
    { m: ['huntshirt', 'trousers', 'tallboots', 'slouch', 'belt'], f: ['fringejacket', 'trousers', 'tallboots', 'slouch', 'belt'], ride: 1, beard: ['full', 'stubble', 'goatee', 'chops'], hairM: ['long', 'shag', 'tail'], hairF: ['braid', 'tail', 'longwave'] }),
  R(/Sergeant|Corporal|Colonel|Major|General(?! Store)|Soldier|Quartermaster|Drill|Warden|Militia|Regulator|Enforcer|Raider|Forager|Saboteur|Mentor|Calling|Trainer|Riley|Scout/i,
    { m: ['jacket', 'cavalry', 'tallboots', 'stetson', 'gunbelt'], f: ['jacket', 'breeches', 'tallboots', 'stetson', 'gunbelt'], ride: 1, beard: ['mustache', 'goatee', 'stubble', 'full'], hairM: ['part', 'crop', 'slick'], hairF: ['tail', 'braid', 'gibson'] }),
  R(/Bandit|Thug|Gunman|Road Agent|Tough|Whyo|Rabbit|B'hoy|Crimp|Looter|Jumper|Bushwhacker|Thief|Convict|Escap|Footpad|Hireling|Rustl/i,
    { m: ['jacket', 'trousers', 'boots', 'slouch', 'cartridge'], f: ['vest', 'trousers', 'tallboots', 'slouch', 'cartridge'], ride: 1, beard: ['stubble', 'stubble', 'goatee', 'horseshoe', 'mustache'], hairM: ['shag', 'long', 'crop'], scar: 0.45 }),
  R(/Cultist|Acolyte|Priest|Zealot|Adept|Hexmonger|Occult|Choir|Congregant|Medium|Sitter|Coven|Seer|Witch|Prophet|Hierophant|Mesmer/i,
    { m: ['robe', 'trousers', 'boots', 'flatbrim', 'cord'], f: ['dress', 'skirt', 'boots', 'flatbrim', 'cord'], beard: ['none', 'goatee', 'long', 'stubble'], hairM: ['long', 'slick', 'bald'], hairF: ['longwave', 'sidebraid', 'braid'] }),
  R(/Cook|Chuckwagon|Café|Boarding|Hotel|\bInn\b|\bHouse|Innkeeper|Tamales|Water Seller|Oyster|Smokehouse|Market|Provisions/i,
    { m: ['smock', 'trousers', 'shoes', 'flatcap', 'belt'], f: ['dress', 'skirt', 'shoes', 'flatbrim', 'sash'], beard: ['mustache', 'none', 'full', 'stubble'], hairF: ['bun', 'gibson', 'sidebraid', 'braid'], heavy: 0.3 }),
  R(/Farm|Stablehand|Homestead|Collier|Tapp/i,
    { m: ['shirt', 'trousers', 'boots', 'straw', 'belt'], f: ['dress', 'skirt', 'boots', 'straw', 'cord'], beard: ['stubble', 'full', 'none'], hairF: ['braids2', 'braid', 'bun'] }),
  R(/Store|Mercantile|Goods|Trading|Outfit|Tailor|Seamstress|Dressmaker|Saddler|Tanner|Modiste|Couturi|Clothier|Lapidary|Charmwork|Menagerie|Post|Telegraph|Clerk|Editor|Gazette|Herald|Epitaph|Bookkeeper|Office|Station|Depot|Chandler|Leather|Herb|Traiteu|Root|Salesman/i,
    { m: ['vest', 'trousers', 'shoes', 'flatcap', 'belt'], f: ['dress', 'skirt', 'boots', 'flatbrim', 'sash'], beard: ['mustache', 'none', 'goatee', 'chops'], hairM: ['part', 'slick', 'shag'], hairF: ['gibson', 'bun', 'sidebraid', 'longwave'], shirt: '#e8e0cc' }),
];
const PLAIN = { m: ['jacket', 'trousers', 'boots', 'stetson', 'belt'], f: ['dress', 'skirt', 'boots', 'flatbrim', 'sash'] };
// unnamed outlaw kinds that are a mixed company: one in three of them is a woman
const MIXED = /^(bandit|gunman|cultist|epriest|acolyte|footpad|rabbit|rabbitgun|smuggler|moonshiner|riverpirate|bayoupirate|krewe|krewegun|coiner|looter|horsethief|wrecker|mooncusser|hg_dealer|hg_shill|cs_initiate|dv_cultist|ub_cultist|dw_zealot|ric_lantern|gb_copper|tn_guard|dv_roadagent|bd_runner)$/;

const baseSpec = G.humanSpecFromOld;
G.humanSpecFromOld = function (o, info) {
  const rec = record(info);
  if (!rec) return baseSpec(o, info);
  const mob = info.k === 'm', named = !mob || rec.named || rec.boss;
  const variant = named ? 0 : ((info.i | 0) % 3 + 3) % 3;
  const id = info.ty + (variant ? '#' + variant : '');
  const name = rec.n || '', text = (rec.t || '') + ' | ' + name;
  const child = !!(rec.child || o.child);
  let sex = rec.sex || o.sex;
  if (!sex) {
    if (o.skirt || o.look === 'bonnet' || o.look === 'rebozo') sex = 'f';
    else if (mob && !named && !o.undead && variant === 2 && MIXED.test(info.ty)) sex = 'f';
    else if (/^(Jubilee Day|Hallows' Eve|Day of the Dead|Harvest Home|Christmas|Sweethearts' Day) Host$/.test(name)) sex = hash(info.ty) & 1 ? 'f' : 'm';
    else sex = 'm';
  }
  const spec = baseSpec(Object.assign({}, o, { sex }), info);

  // ---- the person ----
  // a fresh seeded stream for every trait, so one choice never follows from another
  const pick = (key, a) => a[Math.floor(D.rng(hash(id + '/' + key))() * a.length)];
  const roll = (key) => D.rng(hash(id + '/' + key))();
  let her = null; for (const [h, re] of HER) if (re.test(name)) { her = h; break; }
  if (her == null) her = pick('her', MIX);
  const H = L.heritages[her];
  // the title says the work; an honorific like Sheriff, Nurse or Doc speaks louder than where they stand
  const first = /^(Sheriff|Marshal|Deputy|Nurse|Sister|Reverend|Father|Preacher|Doc|Dr\.|Doctor|Professor|Profesor)\b/.exec(name);
  const find = (s) => ROLES.find(r => r.re.test(s));
  const role = child ? null : (first && find(first[0] + ' ')) || find(rec.t || '') || find(name) || null;
  const old = !child && /\bOld\b|Granny|Abuela|Grand-m|Mémère|\bMa\b|Mother |Elder |Uncle|Nonc|Hermit/.test(name);
  const hairOf = (keys) => L.hair[sex].indexOf(pick('hair', keys));
  const markOf = (k) => L.marks[sex].indexOf(k);
  const afro = her === 2 ? (sex === 'f' ? ['afro', 'locs', 'bun'] : ['crop', 'afro', 'locs', 'crop']) : null;
  let hair, beard = 0, mark = 0, build = 0;
  if (child) {
    hair = hairOf(sex === 'f' ? ['braids2', 'braid', 'tail', 'bob'] : her === 2 ? ['crop', 'afro'] : ['crop', 'part', 'shag']);
    if (her === 0 && roll('mark') < 0.4) mark = markOf('Freckles');
  } else if (sex === 'f') {
    const base = (role && role.hairF) || ['longwave', 'gibson', 'sidebraid', 'bun', 'longwave', 'braid'];
    hair = hairOf(afro && roll('afro') < 0.6 ? afro : base);
    const m = roll('mark');
    if (role && role.rouge && m < 0.7) mark = markOf('Rouge');
    else if (old) mark = markOf('Weathered');
    else if (role && role.modest) mark = 0;
    else if (m < 0.35) mark = markOf('Rouge');
    else if (m < 0.5) mark = markOf('Beauty Mark');
    else if (m < 0.56 && her === 0) mark = markOf('Freckles');
    else if (role && role.scar && m > 0.8) mark = markOf('Cheek Scar');
    if (roll('build') < (role && role.heavy || 0) * 0.5) build = 1;
  } else {
    const base = (role && role.hairM) || H.hair.m.concat(['part', 'slick']);
    hair = hairOf(afro && roll('afro') < 0.7 ? afro : base);
    beard = L.beards.m.indexOf(pick('beard', old ? ['full', 'long', 'mustache', 'chops'] : (role && role.beard) || ['none', 'stubble', 'stubble', 'mustache', 'goatee', 'handlebar']));
    const m = roll('mark');
    if (old) mark = markOf('Weathered');
    else if (m < (role && role.scar || 0.12)) mark = markOf(pick('scar', ['Cheek Scar', 'Brow Scar', 'Broken Nose']));
    else if (m > 0.85) mark = markOf('Weathered');
    if (roll('build') < (role && role.heavy || 0.05)) build = 1;
  }
  const faces = sex === 'f' ? [0, 3, 5, 6, 2].concat(H.face) : [1, 4, 6, 1, 4, 3].concat(H.face);
  spec.sex = sex;
  spec.look = [sex === 'f' ? 1 : 0, her, o.undead ? 1 : pick('skin', H.skin), pick('face', child ? [0, 3, 5, 6] : faces), Math.max(0, hair),
    old ? pick('grey', [10, 11]) : pick('hc', H.hc), Math.max(0, beard), pick('eye', H.eye), o.undead ? 0 : Math.max(0, mark), build];

  // ---- the clothes ----
  const gv = spec.gv, col = o.col != null ? gv.chest[1] : '#6a5a48', trim = darker(col, 0.6);
  const hatByData = o.cap === 'kepi' || o.cap === 'slouch' || ['bowler', 'tophat', 'straw', 'furcap', 'bonnet', 'rebozo', 'cap'].includes(o.look);
  const item = (k, c1, c2, pat) => [k, c1, c2 || darker(c1, 0.6), pat || 'weave', 0];
  if (child) {
    spec.child = true;
    const girl = sex === 'f';
    gv.chest = item(girl ? 'dress' : pick('chest', ['shirt', 'vest', 'jacket']), col, trim);
    gv.legs = item(girl ? 'skirt' : pick('legs', ['trousers', 'breeches']), o.pants != null ? gv.legs[1] : girl ? trim : '#4a3a2c');
    gv.feet = item(pick('feet', ['shoes', 'boots']), '#3a2618', '#1e140c', 'leather');
    if (gv.head && !hatByData) gv.head = item('flatcap', gv.head[1], gv.head[2], 'felt');
    delete gv.weapon; delete gv.offhand; delete gv.shoulders; delete gv.back; delete gv.neck;
    spec.lampLight = spec.glow = undefined; spec.mask = false; spec.hunch = false;
    return spec;
  }
  const r = role || PLAIN, rides = !o.skirt && (r.ride || (o.weapon && !o.hex));
  let w = sex === 'f' ? r.f : r.m;
  // a woman at riding or heavy work, or armed, wears trousers; otherwise a skirt
  if (sex === 'f' && o.skirt) w = ['dress', 'skirt', w[2] === 'spurred' ? 'boots' : w[2], w[3], 'sash'];
  else if (sex === 'f' && rides && w[1] === 'skirt') w = ['vest', 'trousers', 'tallboots', w[3], 'belt'];
  let chest = o.plate ? 'plate' : w[0];
  // some plain folk vary their coats
  if (!o.plate && sex === 'm' && !role) chest = pick('chest', ['jacket', 'vest', 'frock', 'shirt', 'rolledshirt', 'huntshirt']);
  // working women often wear a blouse and skirt rather than a one-colour dress
  if (chest === 'dress' && !o.skirt && !(r.rouge || r.modest) && roll('blouse') < 0.4) chest = pick('blouse', ['shirt', 'vest', 'jacket']);
  gv.chest = item(chest, col, trim, chest === 'plate' ? 'plate' : chest === 'jacket' || chest === 'fringejacket' ? 'leather' : chest === 'huntshirt' ? 'suede' : chest === 'frock' ? 'wool' : 'weave');
  const legCol = o.pants != null ? gv.legs[1] : w[1] === 'skirt' ? darker(col, 0.75) : pick('legc', ['#3a3028', '#2e3038', '#5a4630', '#44382c']);
  gv.legs = item(w[1], legCol, '#1e140c', w[1] === 'chaps' ? 'hide' : 'weave');
  gv.feet = item(w[2], pick('bootc', ['#3a2618', '#241a14', '#5a3a22']), '#1e140c', 'leather');
  if (gv.head && !hatByData) {
    let hat = w[3];
    if (!role) hat = pick('hat', sex === 'f' ? ['flatbrim', 'stetson', 'straw'] : ['stetson', 'slouch', 'flatbrim', 'highcrown']);
    gv.head = item(hat, gv.head[1], gv.head[2], hat === 'straw' ? 'straw' : 'felt');
  }
  const waistCol = spec.belt || (w[4] === 'sash' ? pick('sash', ['#8a2a28', '#2a4a6a', '#6a3a5a', '#b88a30']) : '#3a2618');
  gv.waist = item(w[4], waistCol, '#1e140c', 'leather');
  spec.shirt = r.shirt || pick('shirt', ['#e8e0cc', '#d6cdb8', '#c8b898', '#b8c0c4', '#a4604c']);
  // accessories: a lawman's star, a preacher's book, a banker's bolo
  if (r.badge || o.look === 'star') gv.neck = ['medallion', '#d8b040', '#8a6a20', 'metal', 3];
  else if (r.neck && spec.kerchief == null) gv.neck = [r.neck, '#b8923e', '#3a2a1e', 'metal', 2];
  if (r.off && !gv.weapon && !gv.offhand && !o.prop) gv.offhand = item(r.off, '#2a1a14', '#8a6a30', 'leather');
  // long coats that move, for the riding sort
  if (rides && !o.plate && !o.cap && roll('duster') < (named ? 0.3 : 0.2)) gv.back = item('duster', pick('duster', ['#6a5238', '#3a3028', '#8a7452', '#2a2a30']), null, 'canvas');
  return spec;
};
// a hand bone's +Y points down the fingers, so the lamplighter's pole and a carried basket came out upside down
const baseHumanModel = G.humanModel;
if (baseHumanModel) G.humanModel = function (o, info) {
  const m = baseHumanModel(o, info), H = m && m.userData.human, prop = H && H.spec.prop;
  const hand = prop === 'pole' ? H.bones['hand.L'] : prop === 'basket' ? H.bones['hand.R'] : null;
  if (hand) for (const c of hand.children) if (c.isMesh) { c.rotation.x = Math.PI; if (prop === 'pole') c.position.y = -c.position.y; }
  return m;
};
})();
