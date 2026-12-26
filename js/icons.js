// SUNDOWN REACH - the icon set: an atlas of original painted icons (assets/icons.jpg, made in Blender and painted by
// assets/icon-src/paint_icons.py) and the rules for which icon goes with each item, ability, aura, stat and window.
'use strict';
const ICONS = (() => {
const D = WWD;
const I = { cols: 16, rows: 23, map: {"i_stetson":0,"i_slouch":1,"i_bowler":2,"i_ironbrim":3,"i_helm":4,"i_duster":5,"i_vest":6,"i_frock":7,"i_platevest":8,"i_chaps":9,"i_trousers":10,"i_breeches":11,"i_gloves":12,"i_gauntlets":13,"i_wraps":14,"i_boots":15,"i_spurboots":16,"i_moccasins":17,"i_charm":18,"i_locket":19,"i_pocketwatch":20,"i_rosary":21,"i_star":22,"i_vial":23,"i_scattergun":24,"i_coachgun":25,"i_breachgun":26,"i_revolver":27,"i_peacemaker":28,"i_longiron":29,"i_lantern":30,"i_censer":31,"i_signallamp":32,"i_hexdoll":33,"i_bonefetish":34,"i_ravenstaff":35,"i_bowie":36,"i_tomahawk":37,"i_twinblades":38,"i_junk_spur":39,"i_junk_pelt":40,"i_junk_bone":41,"i_junk_cartridge":42,"i_junk_kerchief":43,"i_junk_ring":44,"i_junk_dirt":45,"i_junk_silk":46,"i_junk_foolsgold":47,"i_junk_fang":48,"i_junk_fur":49,"i_junk_mandible":50,"i_junk_eggsac":51,"i_junk_card":52,"i_junk_poster":53,"i_junk_nail":54,"i_junk_tag":55,"i_mat_copper":56,"i_mat_silver":57,"i_mat_sage":58,"i_mat_ghost":59,"i_mat_hide":60,"i_mat_chitin":61,"i_con_snakeoil":62,"i_con_coffee":63,"i_con_ironhide":64,"i_con_gunsmoke":65,"i_con_vigor":66,"i_food_beans":67,"i_food_jerky":68,"i_food_cornbread":69,"i_food_cowcoffee":70,"i_food_drumstick":71,"i_food_steak":72,"i_food_stew":73,"i_food_roast":74,"i_food_pie":75,"i_food_chili":76,"i_food_skewer":77,"i_food_hardtack":78,"i_food_peaches":79,"i_food_sarsaparilla":80,"i_food_tamales":81,"i_food_champurrado":82,"i_ing_coymeat":83,"i_ing_lobomeat":84,"i_ing_buzzmeat":85,"i_ing_spiderleg":86,"i_ing_houndrib":87,"i_ing_crawler":88,"i_ing_beansack":89,"i_ing_cornmeal":90,"i_ing_spices":91,"i_ing_coffeebean":92,"i_bag_small":93,"i_bag_hide":94,"i_bag_big":95,"coin":96,"i_horse":97,"i_stallion":98,"a_bash":99,"a_ironwall":100,"a_cleave":101,"a_holdline":102,"a_charge":103,"a_roar":104,"a_quake":105,"a_quickdraw":106,"a_aimed":107,"a_fan":108,"a_hamstring":109,"a_deadeye":110,"a_dustoff":111,"a_trickshot":112,"a_sunwick":113,"a_mend":114,"a_kindle":115,"a_ward":116,"a_halo":117,"a_dawn":118,"a_beacon":119,"a_hexbolt":120,"a_blight":121,"a_drain":122,"a_wither":123,"a_boneward":124,"a_swarm":125,"a_grasp":126,"a_slash":127,"a_toss":128,"a_gut":129,"a_sidestep":130,"a_pounce":131,"a_flurry":132,"a_vanish":133,"a_stubborn":134,"a_dustdevil":135,"a_ashveil":136,"a_overclock":137,"au_stun":138,"au_slow":139,"au_web":140,"au_venom":141,"au_dread":142,"au_brand":143,"au_dot":144,"au_hot":145,"au_buff":146,"au_shield":147,"au_coach":148,"au_eat":149,"au_drink":150,"au_fed":151,"p_prospecting":152,"p_foraging":153,"p_skinning":154,"p_smithing":155,"p_tonics":156,"p_leather":157,"p_cooking":158,"m_char":159,"m_bags":160,"m_quests":161,"m_map":162,"m_group":163,"m_menu":164,"m_craft":165,"m_rep":166,"m_social":167,"m_pvp":168,"m_ach":169,"m_finder":170,"m_settings":171,"m_help":172,"m_cook":173,"m_talents":174,"s_health":175,"s_armor":176,"s_grit":177,"s_might":178,"s_spirit":179,"s_crit":180,"s_weapon":181,"s_damage":182,"s_heal":183,"s_resource":184,"s_speed":185,"s_threat":186,"s_regen":187,"s_thrift":188,"s_cooldown":189,"ac_0":190,"ac_1":191,"ac_2":192,"ac_3":193,"ac_4":194,"ac_5":195,"ac_6":196,"ac_7":197,"f_saltlick":198,"f_coldvein":199,"f_dawn":200,"f_kerchief":201,"c_warden":202,"c_gunslinger":203,"c_lamplighter":204,"c_hexer":205,"c_drifter":206,"r_settler":207,"r_dustborn":208,"r_ashen":209,"r_ironjack":210,"d_deep":211,"d_works":212,"q_quest":213,"r_cityslicker":214,"r_administrator":215,"r_frontiersman":216,"r_outlaw":217,"r_lawman":218,"a_fasttalk":219,"a_requisition":220,"a_desperado":221,"a_tinstar":222,"i_tophat":223,"i_rangerhat":224,"i_mantle":225,"i_shouldercape":226,"i_spaulders":227,"i_pauldrons":228,"i_jerkin":229,"i_cuffs":230,"i_bracers":231,"i_vambraces":232,"i_sash":233,"i_gunbelt":234,"i_cartbelt":235,"i_girdle":236,"i_greaves":237,"i_sabatons":238,"i_poncho":239,"i_serape":240,"i_cloak":241,"i_bolotie":242,"i_medallion":243,"i_clawneck":244,"i_ring":245,"i_signet":246,"i_die":247,"i_bible":248,"i_flask":249,"i_spyglass":250,"i_cards":251,"i_shield":252,"i_mat_linen":253,"i_mat_ashweave":254,"i_mat_brimiron":255,"i_mat_ashhide":256,"i_mat_haint":257,"i_plan":258,"i_ing_fish":259,"i_ing_legendfish":260,"i_mat_pelt":261,"i_mat_scale":262,"i_mat_slick":263,"i_mat_feather":264,"i_mat_carapace":265,"i_ing_worms":266,"p_fishing":267,"m_journal":268,"f_union":269,"f_confed":270,"i_springfield":271,"i_enfield":272,"i_spencer":273,"i_galvrod":274,"c_usoldier":275,"c_csoldier":276,"c_madsci":277,"a_us_volley":278,"a_us_bayonet":279,"a_us_charge":280,"a_us_minie":281,"a_cs_volley":282,"a_cs_bayonet":283,"a_cs_charge":284,"a_cs_whitworth":285,"a_us_canister":286,"a_cs_grape":287,"a_us_entrench":288,"a_cs_stonewall":289,"a_us_hymn":290,"a_cs_yell":291,"a_ms_arc":292,"a_ms_tonic":293,"a_ms_galvanize":294,"a_ms_leyden":295,"a_ms_coil":296,"a_ms_jolt":297,"a_ms_field":298,"i_mat_gravedust":299,"i_mat_spiritess":300,"i_mat_witchbone":301,"i_mat_nooncrystal":302,"i_mat_r_turq":303,"i_mat_r_garnet":304,"i_mat_r_moon":305,"i_mat_r_jet":306,"i_mat_r_opal":307,"i_mat_r_blood":308,"i_gem_g_turq":309,"i_gem_g_garnet":310,"i_gem_g_moon":311,"i_gem_g_jet":312,"i_gem_g_opal":313,"i_gem_g_bgun":314,"i_gem_g_blamp":315,"i_charmitem":316,"i_petcrate":317,"a_tame":318,"a_callpet":319,"a_familiar":320,"i_hourglass":321,"au_hol_xmas":322,"au_hol_july4":323,"au_hol_hallows":324,"au_hol_muertos":325,"au_hol_harvest":326,"au_hol_mardigras":327,"au_hol_juneteenth":328,"au_hero":329,"au_fortune":330,"a_w_anvil":331,"a_w_bulwark":332,"a_w_rockslide":333,"a_g_silver":334,"a_g_storm":335,"a_g_highnoon":336,"a_l_vigil":337,"a_l_purge":338,"a_l_rekindle":339,"a_h_nightshade":340,"a_h_ledger":341,"a_h_deadhand":342,"a_d_rattler":343,"a_d_howl":344,"a_d_devil":345,"a_us_skirmish":346,"a_us_gatling":347,"a_us_review":348,"a_cs_bushwhack":349,"a_cs_williams":350,"a_cs_hope":351,"a_ms_chain":352,"a_ms_mist":353,"a_ms_lazarus":354,"i_mustang":355,"i_charger":356} };
I.has = (k) => k in I.map;
I.html = function (key, cls) {
  const i = I.map[key]; if (i == null) return '';
  const x = (i % I.cols) / (I.cols - 1) * 100, y = Math.floor(i / I.cols) / (I.rows - 1) * 100;
  return '<i class="ico' + (cls ? ' ' + cls : '') + '" style="background-size:' + I.cols * 100 + '% ' + I.rows * 100 + '%;background-position:' + x.toFixed(4) + '% ' + y.toFixed(4) + '%"></i>';
};
// ---- items ----
const WPN = [[/Coach Gun/, 'coachgun'], [/Breaching Gun/, 'breachgun'], [/Scattergun/, 'scattergun'], [/Long Iron/, 'longiron'], [/Peacemaker(?!'s)/, 'peacemaker'], [/Revolver/, 'revolver'],
  [/Signal Lamp/, 'signallamp'], [/Censer/, 'censer'], [/Lantern/, 'lantern'], [/Hex Doll/, 'hexdoll'], [/Bone Fetish/, 'bonefetish'], [/Raven Staff/, 'ravenstaff'],
  [/Bowie/, 'bowie'], [/Tomahawk/, 'tomahawk'], [/Twin Blades/, 'twinblades'],
  [/Springfield|Henry Rifle/, 'springfield'], [/Enfield|Whitworth/, 'enfield'], [/Spencer|Sharps|Carbine/, 'spencer'], [/Galvanic|Tesla|Leyden/, 'galvrod']];   // 0.59
const WPN_DEF = { warden: 'scattergun', gunslinger: 'revolver', lamplighter: 'lantern', hexer: 'hexdoll', drifter: 'bowie', usoldier: 'springfield', csoldier: 'enfield', madsci: 'galvrod' };
const ARM = {   // first match wins; keys missing from the atlas fall back to the last entry that exists
  head: [[/Top Hat|Parson/, 'tophat'], [/Ranger|Studded Stetson/, 'rangerhat'], [/Helm/, 'helm'], [/Iron Brim/, 'ironbrim'], [/Bowler/, 'bowler'], [/Slouch/, 'slouch'], [/./, 'stetson']],
  shoulders: [[/Pauldron|Plate Spaulder/, 'pauldrons'], [/Spaulder|Riveted Shoulder/, 'spaulders'], [/Mantle|Shawl/, 'mantle'], [/./, 'shouldercape']],
  chest: [[/Plate|Breastplate/, 'platevest'], [/Jerkin|Brigandine/, 'jerkin'], [/Waistcoat|Vest$/, 'vest'], [/Frock|Coat|Vestments/, 'frock'], [/./, 'duster']],
  wrist: [[/Vambrace/, 'vambraces'], [/Cuffs|Garter/, 'cuffs'], [/./, 'bracers']],
  hands: [[/Gauntlet|Knuckle/, 'gauntlets'], [/Wraps|Silk/, 'wraps'], [/./, 'gloves']],
  waist: [[/Girdle/, 'girdle'], [/Cartridge/, 'cartbelt'], [/Sash|Cord/, 'sash'], [/./, 'gunbelt']],
  legs: [[/Greaves|Plate Leg/, 'greaves'], [/Chaps|Riveted Leg/, 'chaps'], [/Breeches/, 'breeches'], [/./, 'trousers']],
  feet: [[/Sabaton|Plated Boot/, 'sabatons'], [/Spur|Studded Boot/, 'spurboots'], [/Moccasin|Shoes/, 'moccasins'], [/./, 'boots']],
  back: [[/Serape/, 'serape'], [/Poncho/, 'poncho'], [/./, 'cloak']],
  neck: [[/Bolo/, 'bolotie'], [/Claw/, 'clawneck'], [/Locket/, 'locket'], [/./, 'medallion']],
  finger: [[/Signet/, 'signet'], [/./, 'ring']],
  trinket: [[/Star|Badge/, 'star'], [/Vial|water/i, 'vial'], [/Die/, 'die'], [/Locket/, 'locket'], [/watch/i, 'pocketwatch'], [/Rosary/, 'rosary'], [/./, 'charm']],
  offhand: [[/Shield/, 'shield'], [/Bible/, 'bible'], [/Flask/, 'flask'], [/Spyglass/, 'spyglass'], [/Cards/, 'cards'], [/./, 'bible']],
};
// a stand-in from the old set while a new icon is missing
const STANDIN = { tophat: 'bowler', rangerhat: 'stetson', pauldrons: 'platevest', spaulders: 'vest', mantle: 'frock', shouldercape: 'duster', jerkin: 'vest', vambraces: 'gauntlets',
  cuffs: 'wraps', bracers: 'gloves', girdle: 'platevest', cartbelt: 'cartridge', sash: 'kerchief', gunbelt: 'cartridge', greaves: 'chaps', sabatons: 'boots', serape: 'duster', poncho: 'duster',
  cloak: 'duster', bolotie: 'locket', clawneck: 'fang', medallion: 'star', signet: 'ring', ring: 'ring', die: 'charm', shield: 'platevest', bible: 'rosary', flask: 'vial', spyglass: 'pocketwatch', cards: 'card' };
const JUNK = { 'Bent Spur': 'spur', 'Coyote Pelt': 'pelt', 'Chewed Bone': 'bone', 'Rusty Cartridge': 'cartridge', 'Torn Kerchief': 'kerchief', 'Tarnished Ring': 'ring', 'Grave Dirt': 'dirt',
  'Spider Silk': 'silk', 'Fool\'s Gold': 'foolsgold', 'Cracked Fang': 'fang', 'Matted Fur': 'fur', 'Broken Mandible': 'mandible', 'Husked Egg Sac': 'eggsac', 'Marked Card': 'card',
  'Wanted Poster': 'poster', 'Coffin Nail': 'nail', 'Miner\'s Tag': 'tag' };
const TROPHY = [[/Fang|Tooth|Teeth|Tusk|Claw|Stinger|Pincer|Horn$|Hoof/, 'i_junk_fang'], [/Tail|Brush|Whisker|Tuft|Bristle|Hair|Mane|Plew|Quills/, 'i_junk_fur'],
  [/Antler|Horns|Ivory|Paddle|Curl|Sheath|Skull|Bone|Crown/, 'i_junk_bone'], [/Shell|Scale|Beadskin|Claw|Hide|Skin/, 'i_junk_mandible'], [/Plume|Feather|Wing|Pouch/, 'i_junk_silk'],
  [/Tears|Gland|Musk|Wart|Eye|Tongue|Tick|Trinket/, 'i_vial'], [/./, 'i_junk_bone']];
const STAPLE = { rice: 'i_ing_beansack', flour: 'i_ing_cornmeal' };
const SKIN_ICON = { pelt1: 'i_mat_pelt', pelt2: 'i_mat_pelt', scale1: 'i_mat_scale', scale2: 'i_mat_scale', feather1: 'i_mat_feather', feather2: 'i_mat_feather', slick1: 'i_mat_slick', slick2: 'i_mat_slick', carapace: 'i_mat_carapace' };
const pick = (list, n) => { for (const [re, k] of list) if (re.test(n)) return k; return list[list.length - 1][1]; };
I.itemKey = function (it) {
  if (!it) return null;
  if (it.k === 'gear' || (!it.k && it.s)) {
    if (it.s === 'weapon') { for (const [re, k] of WPN) if (re.test(it.n)) return 'i_' + k; return 'i_' + (WPN_DEF[it.wc] || 'revolver'); }
    const k = pick(ARM[it.s] || ARM.trinket, it.base || it.n || '');
    if (I.has('i_' + k)) return 'i_' + k;
    const sd = STANDIN[k]; return sd && I.has('i_' + sd) ? 'i_' + sd : sd && I.has('i_junk_' + sd) ? 'i_junk_' + sd : 'i_charm';
  }
  if (it.k === 'junk') return 'i_junk_' + (JUNK[it.n] || 'bone');
  if (it.k === 'mat') {
    if (I.has('i_mat_' + it.id)) return 'i_mat_' + it.id; if (I.has('i_ing_' + it.id)) return 'i_ing_' + it.id;
    const M = (D.MATS && D.MATS[it.id]) || {};   // 0.58: regional materials, trophies, fish and the rest borrow the closest icon
    if (M.legend) return I.has('i_ing_legendfish') ? 'i_ing_legendfish' : 'i_ing_crawler';
    if (M.fish || M.as === 'fish') return I.has('i_ing_fish') ? 'i_ing_fish' : 'i_ing_crawler';
    if (M.trophy) return pick(TROPHY, M.n);
    if (M.ichor) return 'i_vial';
    if (M.bait) return I.has('i_ing_worms') ? 'i_ing_worms' : 'i_ing_crawler';
    const own = SKIN_ICON[it.id]; if (own && I.has(own)) return own;
    if (M.as) return I.has('i_mat_' + M.as) ? 'i_mat_' + M.as : 'i_ing_' + M.as;
    if (STAPLE[it.id]) return STAPLE[it.id];
    return 'i_ing_' + it.id;
  }
  if (it.k === 'con') return I.has('i_con_' + it.id) ? 'i_con_' + it.id : 'i_food_' + it.id;
  if (it.k === 'gem') return 'i_gem_' + (D.GEMS && D.GEMS[it.id] && D.GEMS[it.id].ico || it.id);   // 0.64; 0.66 Flawless and Perfect gems share their stone's picture
  if (it.k === 'charm') return 'i_charmitem';
  if (it.k === 'pet') return 'i_petcrate';
  if (it.k === 'bag') return it.sz >= 10 ? 'i_bag_big' : it.sz >= 6 ? 'i_bag_hide' : 'i_bag_small';
  return null;
};
I.item = (it, cls) => I.html(I.itemKey(it), cls);
I.slotKey = (s) => {
  const k = ({ weapon: 'revolver', head: 'stetson', chest: 'duster', legs: 'trousers', hands: 'gloves', feet: 'boots', trinket: 'charm', trinket1: 'charm', trinket2: 'charm', neck: 'medallion', shoulders: 'shouldercape',
    back: 'cloak', wrist: 'bracers', waist: 'gunbelt', finger1: 'ring', finger2: 'ring', finger: 'ring', offhand: 'bible' })[s];
  if (!k) return null; if (I.has('i_' + k)) return 'i_' + k; const sd = STANDIN[k]; return sd && I.has('i_' + sd) ? 'i_' + sd : sd && I.has('i_junk_' + sd) ? 'i_junk_' + sd : 'i_charm';
};
// ---- abilities and auras ----
I.abilityKey = function (ab) {
  if (I.has('a_' + ab)) return 'a_' + ab;
  if (I.has('i_con_' + ab)) return 'i_con_' + ab;
  if (I.has('i_food_' + ab)) return 'i_food_' + ab;
  return 'au_buff';
};
const AURA_KIND = { stun: 'au_stun', slow: 'au_slow', dot: 'au_dot', hot: 'au_hot', shield: 'au_shield', buff: 'au_buff', eat: 'au_eat', ride: 'au_coach', mount: 'i_horse' };
I.auraKey = function (id, kind) {
  if (!id) return 'au_buff';
  if (id.startsWith('eat_')) return 'i_food_' + id.slice(4);
  if (id === 'fed' || id === 'fedrun') return 'au_fed';
  if (id.startsWith('m_')) return I.has('i_' + id.slice(2)) ? 'i_' + id.slice(2) : id === 'm_stallion' ? 'i_stallion' : 'i_horse';
  if (I.has('au_' + id)) return 'au_' + id;
  return AURA_KIND[kind] || null;
};
// ---- talents: the ability they change, or the stat they raise ----
const STAT_OF = { hpPct: 's_health', armorPct: 's_armor', critAdd: 's_crit', critDmg: 's_crit', dmgPct: 's_damage', healPct: 's_heal', healTaken: 's_heal', regenRes: 's_resource',
  resGain: 's_resource', speedPct: 's_speed', threatPct: 's_threat', costPct: 's_thrift', regenPct: 's_regen' };
I.talentKey = function (t) {
  for (const k of ['ab', 'cdr', 'costAb', 'castAb']) if (t.m[k]) { const ab = Object.keys(t.m[k])[0]; if (I.has('a_' + ab)) return 'a_' + ab; }
  for (const k in t.m) if (STAT_OF[k]) return STAT_OF[k];
  return 's_damage';
};
// put icons on the shared tables so every window that shows .icon gets the picture
for (const ab in D.ABILITIES) { const h = I.html(I.abilityKey(ab)); if (h) D.ABILITIES[ab].icon = h; }
for (const k in D.CONSUMABLES) { const h = I.html(I.itemKey({ k: 'con', id: k })); if (h) D.CONSUMABLES[k].icon = h; }
if (D.MATS) for (const k in D.MATS) { const h = I.html(I.itemKey({ k: 'mat', id: k })); if (h) D.MATS[k].icon = h; }
return I;
})();
window.ICONS = ICONS;
