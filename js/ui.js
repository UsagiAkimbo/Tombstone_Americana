// SUNDOWN REACH - the interface: title screen, unit frames, action bar, windows, nameplates, combat text, minimap.
'use strict';
const UI = (() => {
const D = WWD, W = WWW;
const U = {};
const $ = (s, r) => (r || document).querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
U.esc = esc;
let opts, windows = {}, openStack = [];
// aura names and icons
const AI = (k, g) => (window.ICONS && ICONS.html(k)) || g;
const AURA = { stun: ['Stunned', AI('au_stun', '✖'), 1], slow: ['Slowed', AI('au_slow', '⤓'), 1], web: ['Webbed', AI('au_web', '#'), 1], venom: ['Venom', AI('au_venom', '☠'), 1], dread: ['Dread', AI('au_dread', '☾'), 1], brand: ['Brand of Ash', AI('au_brand', '✹'), 1] };
for (const k in D.ABILITIES) { const A = D.ABILITIES[k]; for (const f of A.fx) { if (f.a) AURA[f.a.id] = AURA[f.a.id] || [f.a.name, (f.a.id === 'stun' || f.a.id === 'slow') ? AI('au_' + f.a.id, A.icon) : A.icon, f.a.kind === 'stun' || f.a.kind === 'slow' || f.a.kind === 'dot']; if (f.fx) for (const g of f.fx) if (g.a) AURA[g.a.id] = [g.a.name, A.icon, 0]; } }
U.AURA = AURA;

// ================= title screen =================
U.init = function (o) {
  opts = o;
  const chars = o.loadChars();
  const list = $('#chars'); list.innerHTML = '';
  chars.forEach((ch, i) => {
    if (!ch) return;
    const row = el('div', 'charrow', `<b style="color:${D.CLASSES[ch.cls].color}">${esc(ch.name)}</b><span>Level ${ch.lvl} ${D.RACES[D.raceKey(ch.race)].name} ${D.CLASSES[ch.cls].name}</span>`);
    const play = el('button', 'btn', 'Play'); play.onclick = () => o.startSolo(ch, i);
    const del = el('button', 'btn ghost', 'Delete'); del.onclick = () => { if (confirm('Delete ' + ch.name + ' for good?')) { const a = o.loadChars(); a.splice(i, 1); o.saveChars(a); U.init(o); } };
    row.append(play, del); list.append(row);
  });
  if (!chars.filter(Boolean).length) list.innerHTML = '<p class="dim">No riders yet. Make one below.</p>';
  const cl = $('#classes'); cl.innerHTML = '';
  let pickC = 'gunslinger', pickR = 'settler';
  const rc = $('#races'); if (rc) { rc.innerHTML = '';
    for (const k in D.RACES) { const r = D.RACES[k], A = D.ABILITIES[r.ab];
      const card = el('div', 'clscard racecard' + (k === pickR ? ' on' : ''), `<h3>${window.ICONS ? ICONS.html('r_' + k, 'ci') : ''}${r.name}</h3><small>${r.perk}</small><p class="dim">${A.icon} ${A.name}: ${A.desc.replace('Personage: ', '')}</p>`);
      card.title = r.desc;
      card.onclick = () => { pickR = k; const rd = $('#rdesc'); if (rd) rd.textContent = r.desc; rc.querySelectorAll('.clscard').forEach(x => x.classList.remove('on')); card.classList.add('on'); };
      rc.append(card); }
    const rd = $('#rdesc'); if (rd) rd.textContent = D.RACES[pickR].desc; }
  for (const k in D.CLASSES) {
    const c = D.CLASSES[k];
    const card = el('div', 'clscard' + (k === pickC ? ' on' : ''), `<h3 style="color:${c.color}">${window.ICONS ? ICONS.html('c_' + k, 'ci') : ''}${c.name}</h3><small>${c.role === 'tank' ? 'Tank' : c.role === 'healer' ? 'Healer' : 'Damage'}</small><p>${c.desc}</p>`);
    card.onclick = () => { pickC = k; cl.querySelectorAll('.clscard').forEach(x => x.classList.remove('on')); card.classList.add('on'); };
    cl.append(card);
  }
  const nm = $('#cname'); if (!nm.value) nm.value = D.FIRST[Math.floor(Math.random() * D.FIRST.length)];
  const mk = () => { const name = nm.value.replace(/[^A-Za-z' -]/g, '').trim().slice(0, 16) || 'Drifter'; return { name, cls: pickC, race: pickR }; };
  $('#solo').onclick = () => {
    SFX.init();
    const a = o.loadChars(); if (a.filter(Boolean).length >= 6) return U.titleMsg('Six riders is the limit. Delete one first.');
    const w = new WWS.World(); const ch = w.newChar(pickC, mk().name, pickR, (D.CLASSES[pickC] && D.CLASSES[pickC].side) || 'union'); a.push(ch); o.saveChars(a); o.startSolo(ch, a.length - 1);
  };
  const ver = $('#ver'); if (ver) ver.textContent = D.VERSION;
  const srv = $('#server'); const same = /^https?:$/.test(location.protocol) && !/claude\.(ai|site)$|claudeusercontent/.test(location.hostname) ? (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host : '';
  srv.value = LS.get('sundown.server') || o.server || same;
  $('#online').onclick = () => { SFX.init(); const url = srv.value.trim(); if (!/^wss?:\/\//.test(url)) return U.titleMsg('Enter a server address that starts with wss:// (see DEPLOY.md).'); LS.set('sundown.server', url); o.startOnline(/^wss?:\/\/[^/]+\/?$/.test(url) ? url.replace(/\/?$/, '/ws') : url, mk()); };
  const ps = $('#tpreset'); ps.value = GFX.presetName; ps.onchange = () => { GFX.setPreset(ps.value); LS.set('sundown.preset', ps.value); };
};
U.titleMsg = (t) => { $('#tmsg').textContent = t; };

// ================= HUD build =================
U.start = function () {
  const hud = $('#hud');
  hud.innerHTML = `
  <div id="pframe" class="uframe"><div class="port"></div><div class="uf"><div class="nm"></div><div class="bar hp"><i></i><span></span></div><div class="bar res"><i></i><span></span></div></div><div class="lv"></div></div>
  <div id="buffs"></div>
  <div id="tframe" class="uframe tf"><div class="port"></div><div class="uf"><div class="nm"></div><div class="ct"></div><div class="bar hp"><i></i><span></span></div><div class="bar res"><i></i><span></span></div><div class="tcast"><i></i><span></span></div></div><div class="lv"></div><div class="tbuffs"></div><div class="tot"></div></div>
  <div id="party"></div>
  <div id="castbar"><i></i><span></span><b></b></div>
  <div id="abar"></div>
  <div id="xpbar"><i></i><span></span></div>
  <div id="micro"></div>
  <div id="mini"><canvas width="176" height="176"></canvas><div class="zn"></div><div class="clock"></div></div>
  <div id="tracker"></div>
  <div id="log"><div class="lines"></div><input id="chatin" maxlength="160" placeholder="Say something (Enter)"></div>
  <div id="plates"></div><div id="ftext"></div>
  <div id="sysmsg"></div><div id="bannerbox"></div>
  <div id="death"><h2>You have died</h2><button class="btn" id="release">Release to the graveyard</button></div>
  <pre id="fpsbox"></pre><div id="tip"></div><div id="wins"></div>`;
  buildBar(); buildMicro();
  $('#release').onclick = () => C.send({ c: 'release' });
  const ci = $('#chatin');
  ci.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { const t = ci.value.trim(); if (t) C.send({ c: 'chat', txt: t }); ci.value = ''; ci.blur(); } if (e.key === 'Escape') { ci.value = ''; ci.blur(); } });
  U.log('Welcome to Sundown Reach. Talk to folks with a yellow ! over their head (right-click or F). Press H for controls.', 'sys');
  if (LS.get('sundown.fps') === '1') U.toggleFps();
};
U.typing = () => document.activeElement && (document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA');
U.openChat = () => $('#chatin').focus();
// ---------- action bar ----------
let slots = [];
U.slotAbility = (i) => slots[i] && slots[i].ab;
U.rebuildKeys = () => { if (!$('#abar')) return; buildBar(); buildMicro(); };
function buildBar() {
  const bar = $('#abar'); bar.innerHTML = ''; slots = [];
  if (typeof cache !== 'undefined') for (const k of [...cache.keys()]) if (/^(st|cd|ct)/.test(k)) cache.delete(k); // new slot elements start unstyled
  const abs = C.me ? D.CLASS_ABILITIES[C.me.cls].concat(['snakeoil', 'coffee', D.RACES[D.raceKey(C.me.race)].ab], D.ABILITIES.snowglobe ? ['snowglobe'] : []) : [];   // 0.63 the Snow Globe
  abs.forEach((ab, i) => {
    const A = D.ABILITIES[ab];
    const s = el('div', 'slot', `<span class="ic">${A.icon}</span><span class="key">${window.KB ? KB.show(String((i + 1) % 10)) : (i + 1) % 10}</span><span class="cnt"></span><div class="cd"></div><span class="cdt"></span>`);
    s.onclick = () => C.cast(ab);
    s.onmouseenter = (e) => U.tip(abilityTip(ab), e); s.onmouseleave = () => U.tip(null);
    bar.append(s); slots.push({ ab, el: s, cd: $('.cd', s), cdt: $('.cdt', s), cnt: $('.cnt', s) });
  });
}
function abilityTip(ab) {
  const A = D.ABILITIES[ab], me = C.me;
  const rn = me ? D.CLASSES[me.cls].rname : '';
  let h = `<b>${A.name}</b><br>`;
  if (A.cost) h += `<span class="dim">${A.cost} ${rn}</span> `;
  h += `<span class="dim">${A.cast ? A.cast + ' sec cast' : 'Instant'}${A.range ? ', ' + A.range + ' yd range' : ''}${A.cd ? ', ' + A.cd + ' sec cooldown' : ''}</span><br>${A.desc}`;
  if (me && A.lvl > me.l) h += `<br><span class="red">Learned at level ${A.lvl}</span>`;
  else if (U.untrained && U.untrained(ab)) { const near = (D.CALLING_TRAINERS || []).find(T => (T.map || 'zone') === me.map && (T.calling === me.cls || T.calling === '*')); h += `<br><span class="red">Not trained yet: visit ${near ? esc(near.n) : esc(D.trainerFor(me.cls).n) + ' in Saltlick'}</span>`; }
  return h;
}
U.flashSlot = (ab) => { const s = slots.find(x => x.ab === ab); if (s) { s.el.classList.remove('flash'); void s.el.offsetWidth; s.el.classList.add('flash'); } };
function buildMicro() {
  const m = $('#micro'); m.innerHTML = '';
  [['char', 'C', 'Character'], ['bags', 'B', 'Bags'], ['talents', 'N', 'Talents'], ['quests', 'L', 'Quest Log']].concat(U.microExtra || [], [['map', 'M', 'Map'], ['group', 'G', 'Group'], ['menu', 'Esc', 'Menu']]).forEach(([w, k, t]) => {
    const b = el('button', 'mbtn', `${window.ICONS ? ICONS.html('m_' + w, 'mi') : ''}<b>${k.length === 1 && window.KB ? KB.show(k) : k}</b><span>${t}</span>`); b.title = t + ' (' + k + ')'; b.onclick = () => U.toggle(w); m.append(b);
  });
}
// ---------- me changed ----------
U.onMe = function (old, me) {
  if (!old || old.cls !== me.cls) buildBar();
  if (old && me.l > old.l) buildBar();
  for (const w in windows) if (windows[w].refresh) windows[w].refresh();
  U.renderTracker();
};
// ---------- per-frame updates ----------
const cache = new Map();
function setText(node, key, v) { if (cache.get(key) !== v) { cache.set(key, v); node.textContent = v; } }
function setW(node, key, v) { v = Math.max(0, Math.min(1, v)); const s = (v * 100).toFixed(1) + '%'; if (cache.get(key) !== s) { cache.set(key, s); node.style.width = s; } }
const RCOL = { fury: '#c0392b', focus: '#d4a92a', oil: '#3a7bd5' };
function unitFrame(root, e, key) {
  const s = e.s, inf = e.info;
  const cls = inf.k === 'p' ? D.CLASSES[inf.ty] : null;
  setText($('.nm', root), key + 'n', inf.n + (s.f & 4 ? (s.f & 8 ? ' (Boss)' : ' (Elite)') : ''));
  setText($('.lv', root), key + 'l', s.f & 8 ? '??' : String(s.l));
  const ct = $('.ct', root);   // 0.57: creature type and family, as WoW's target frame shows "Beast" or "Wolf"
  if (ct) setText(ct, key + 'ct', inf.k === 'm' && D.creatureLine ? D.creatureLine(inf.ty, typeof GFX !== 'undefined' && GFX.beastOf ? GFX.beastOf(inf.ty) : null) : '');
  const hp = $('.hp', root);
  setW($('i', hp), key + 'h', s.H ? s.h / s.H : 0); setText($('span', hp), key + 'ht', s.f & 1 ? 'Dead' : s.h + ' / ' + s.H);
  const hostile = inf.k === 'm' || (inf.k === 'p' && !!(C.isFoe && C.isFoe(e)));
  const hc = hostile ? (s.tg && C.me && s.tg !== (C.me.party ? 'p' + C.me.party.id : 'e' + C.you) ? '#888' : '#c0392b') : inf.k === 'n' ? '#d4b030' : '#3fa34d';
  if (cache.get(key + 'hc') !== hc) { cache.set(key + 'hc', hc); $('i', hp).style.background = hc; }
  const res = $('.res', root);
  if (s.E) { res.style.display = ''; setW($('i', res), key + 'r', s.e / s.E); setText($('span', res), key + 'rt', s.e + ' / ' + s.E); const rc = (cls && cls.rcol) || RCOL[cls ? cls.rtype : 'oil']; if (cache.get(key + 'rc') !== rc) { cache.set(key + 'rc', rc); $('i', res).style.background = rc; } }
  else res.style.display = 'none';
  const port = $('.port', root); const pt = cls ? cls.name[0] : inf.k === 'n' ? '★' : (D.MOBS[inf.ty] || {}).kind === 'undead' ? '☠' : (D.MOBS[inf.ty] || {}).kind === 'spider' ? '✶' : (D.MOBS[inf.ty] || {}).kind === 'beast' ? '❦' : '✦';
  setText(port, key + 'p', pt); if (cls) port.style.color = cls.color;
  root.classList.toggle('elite', !!(s.f & 4)); root.classList.toggle('rare', !!(s.f & 16));
}
function auraIcons(node, key, list, mineOnly) {
  const str = list ? list.map(a => a[0] + Math.ceil(a[1])).join() : '';
  if (cache.get(key) === str) return; cache.set(key, str);
  node.innerHTML = (list || []).filter(a => !mineOnly || a[3] || AURA[a[0]] && AURA[a[0]][2]).map(a => { const i = AURA[a[0]] || [a[0], (window.ICONS && ICONS.html(ICONS.auraKey(a[0]))) || '•', 0]; return `<div class="aura${i[2] ? ' bad' : ''}" title="${esc(i[0])}">${i[1]}<small>${a[1] > 0 && a[1] < 600 ? Math.ceil(a[1]) : ''}</small></div>`; }).join('');
}
U.frame = function (dt) {
  if (!C.me) return;
  const me = C.ents.get(C.you); if (!me || !me.s) return;
  unitFrame($('#pframe'), me, 'P');
  auraIcons($('#buffs'), 'buffs', me.s.a);
  const t = C.ents.get(C.target);
  const tf = $('#tframe');
  if (t && t.s) {
    tf.style.display = ''; unitFrame(tf, t, 'T'); auraIcons($('.tbuffs', tf), 'tb', t.s.a, true);
    const tc = $('.tcast', tf);
    if (t.s.c) { tc.style.display = ''; setW($('i', tc), 'tcw', t.s.c[1] / t.s.c[2]); setText($('span', tc), 'tcn', (D.ABILITIES[t.s.c[0]] || { name: t.s.c[0] }).name); } else tc.style.display = 'none';
    const tot = t.s.g && C.ents.get(t.s.g);
    setText($('.tot', tf), 'tot', tot && tot.info ? '→ ' + (t.s.g === C.you ? 'You' : tot.info.n) : '');
  } else tf.style.display = 'none';
  // cast bar
  const cb = $('#castbar');
  if (me.s.c) { cb.style.display = 'block'; const A = D.ABILITIES[me.s.c[0]]; setW($('i', cb), 'cbw', me.s.c[1] / me.s.c[2]); setText($('span', cb), 'cbn', A ? A.name : me.s.c[0]); setText($('b', cb), 'cbt', Math.max(0, me.s.c[2] - me.s.c[1]).toFixed(1)); }
  else cb.style.display = 'none';
  // action bar cooldowns, range, cost
  const el2 = (performance.now() - (C.cdAt || 0)) / 1000;
  const dist = t && t.s ? Math.hypot(t.s.x - C.self.x, t.s.z - C.self.z) : 0;
  for (const s of slots) {
    const A = D.ABILITIES[s.ab]; const key = A.shared || s.ab;
    let rem = Math.max(0, (C.cds[key] || 0) - el2), tot = A.shared ? 60 : A.cd;
    const g = Math.max(0, C.gcd - el2);
    if (!A.offgcd && g > rem) { rem = g; tot = D.GCD; }
    const frac = rem > 0 ? rem / tot : 0;
    const k2 = 'cd' + s.ab, v = frac > 0 ? `conic-gradient(rgba(0,0,0,.72) ${(frac * 360).toFixed(0)}deg, transparent 0)` : 'none';
    if (cache.get(k2) !== v) { cache.set(k2, v); s.cd.style.background = v; }
    setText(s.cdt, 'ct' + s.ab, rem > 1.6 ? Math.ceil(rem) + '' : '');
    const locked = A.lvl > C.me.l || (U.untrained && U.untrained(s.ab)), poor = A.cost && (me.s.e < A.cost), far = A.range && t && t.s && ((A.tgt === 'enemy' && (t.info.k === 'm' || (C.isFoe && C.isFoe(t)))) || (A.tgt === 'friend' && t.info.k === 'p')) && dist > A.range + (t.info.sc > 1 ? t.info.sc : 0);
    const st = locked ? 'locked' : far ? 'far' : poor ? 'poor' : '';
    if (cache.get('st' + s.ab) !== st) { cache.set('st' + s.ab, st); s.el.className = 'slot ' + st; }
    if (A.item) { const n = C.me.bags.filter(b => b.k === 'con' && b.id === A.item).reduce((a, b) => a + b.c, 0); setText(s.cnt, 'n' + s.ab, String(n)); }
  }
  // xp
  const xb = $('#xpbar');
  setW($('i', xb), 'xp', C.me.xn ? C.me.xp / C.me.xn : 1); setText($('span', xb), 'xpt', C.me.l >= D.MAXLVL ? 'Level ' + D.MAXLVL + ' (max)' : 'Level ' + C.me.l + '   ' + C.me.xp + ' / ' + C.me.xn + ' XP');
  // death
  $('#death').style.display = me.s.f & 1 ? 'block' : 'none';
  partyFrames();
  plates(); floatTick(dt); minimap();
  if (windows.map && windows.map.open) windows.map.draw();
};
function partyFrames() {
  const p = C.me.party, box = $('#party');
  const key = p ? p.m.map(m => m.i).join() : '';
  if (cache.get('party') !== key) {
    cache.set('party', key); box.innerHTML = ''; box.classList.toggle('raid', !!(p && (p.r || p.m.length > 6)));   // 0.68 raid frames
    if (p) for (const m of p.m) if (m.i !== C.you) { const f = el('div', 'pf', `<div class="nm" style="color:${D.CLASSES[m.c].color}">${esc(m.n)}${m.b ? ' <small>(hired)</small>' : ''}</div><div class="bar hp"><i></i></div><div class="bar res"><i></i></div><div class="pa"></div>`); f.dataset.id = m.i; f.onclick = () => C.setTarget(m.i); box.append(f); }
  }
  for (const f of box.children) {
    const e = C.ents.get(+f.dataset.id);
    if (!e || !e.s) { f.classList.add('far'); continue; } f.classList.remove('far');
    setW($('.hp i', f), 'ph' + f.dataset.id, e.s.h / e.s.H); setW($('.res i', f), 'pr' + f.dataset.id, e.s.E ? e.s.e / e.s.E : 0);
    $('.res i', f).style.background = RCOL[D.CLASSES[e.info.ty].rtype];
    f.classList.toggle('dead', !!(e.s.f & 1)); f.classList.toggle('sel', C.target === e.id);
  }
}
// ---------- nameplates ----------
const plateMap = new Map(); const pv = new THREE.Vector3(), pv2 = new THREE.Vector3();
const forgetPlate = (id) => { cache.delete('pn' + id); cache.delete('pb' + id); cache.delete('pq' + id); };   // 0.72.4: the text cache must die with the plate
U.dropPlate = (e) => { const p = plateMap.get(e.id); if (p) { p.remove(); plateMap.delete(e.id); } forgetPlate(e.id); };
// 0.72.3 (after WoW): names show for people near you, for your target, and for everyone in the building you are in;
// a quest mark (! or ?) shows from much further off so you can find who has work; a plate whose head is above the
// screen top is held at the top edge instead of vanishing (close cameras indoors put heads off the top).
U.PLATE = { npcName: 22, npcMark: 70, npcMarkIndoors: 30, mob: 42, player: 42 };
function plates() {
  const box = $('#plates'), cam = GFX.cam, sp = C.self;
  const used = new Set(), map = C.me && C.me.map;
  const inB = W.insideOf && map ? W.insideOf(map, sp.x, sp.z) : null;
  for (const e of C.ents.values()) {
    if (!e.s || !e.model || !e.model.visible || e.id === C.you) continue;
    const d = Math.hypot(e.x - sp.x, e.z - sp.z), k = e.info.k;
    if (k === 'm' && e.s.f & 1 && e.id !== C.target) continue;
    const q = U.npcMark ? U.npcMark(e) : '';
    let showName = true;
    if (k === 'n') {
      const theirB = W.insideOf(map, e.x, e.z), sameRoom = !!inB && theirB === inB;
      showName = sameRoom || d <= U.PLATE.npcName || C.target === e.id || C.soft === e.id;
      const markRange = theirB && !sameRoom ? U.PLATE.npcMarkIndoors : U.PLATE.npcMark;   // 0.72.4: someone inside another building: their mark shows once you are near the door
      if (!showName && !(q && d <= markRange)) continue;
      if (!sameRoom && d > U.PLATE.npcMark) continue;
    } else if (d > (k === 'o' ? 35 : k === 'm' ? U.PLATE.mob : U.PLATE.player)) continue;
    const top = e.y + (e.model.userData.h || 2) + 0.5 + (e.model.userData.fly ? 9 : 0);
    pv.set(e.x, top, e.z).project(cam);
    if (pv.z > 1 || Math.abs(pv.x) > 1.1) continue;
    if (pv.y > 0.97) { pv2.set(e.x, e.y + 1, e.z).project(cam); if (pv2.z > 1 || pv2.y > 1.05 || pv2.y < -1.05) continue; pv.y = 0.97; }   // the body is on screen: hold the plate at the top edge
    else if (pv.y < -1.1) continue;
    let p = plateMap.get(e.id);
    if (!p) {
      forgetPlate(e.id);   // 0.72.4: a plate made again (after it left the screen or the range) used to come back blank, its name and mark 'already set'
      p = el('div', 'plate ' + k, `<div class="pn"></div><div class="pb"><i></i></div><div class="pq"></div>`); box.append(p); plateMap.set(e.id, p);
    }
    used.add(e.id);
    p.style.transform = `translate(${((pv.x + 1) / 2 * innerWidth).toFixed(0)}px,${((1 - pv.y) / 2 * innerHeight).toFixed(0)}px) translate(-50%,-100%)`;
    const nm = k === 'n' ? e.info.n : e.info.n + (k === 'm' ? ' ' + e.s.l : '');
    setText($('.pn', p), 'pn' + e.id, nm);
    setW($('.pb i', p), 'pb' + e.id, e.s.h / e.s.H);
    p.classList.toggle('noname', !showName);
    p.classList.toggle('sel', C.target === e.id); p.classList.toggle('soft', C.soft === e.id && C.target !== e.id);
    p.classList.toggle('tapped', !!(e.s.tg && C.me && e.s.tg !== (C.me.party ? 'p' + C.me.party.id : 'e' + C.you)));
    p.classList.toggle('elite', !!(e.s.f & 4)); p.classList.toggle('rare', !!(e.s.f & 16));
    if (k === 'p') p.classList.toggle('foe', !!(C.isFoe && C.isFoe(e)));
    setText($('.pq', p), 'pq' + e.id, q);
  }
  for (const [id, p] of plateMap) if (!used.has(id)) { p.remove(); plateMap.delete(id); forgetPlate(id); }
  interactPrompt();
}
// ---------- 0.72.4 interaction prompt (after WoW's interact key) ----------
// Over the one thing the interact key (F) would use right now: a body to loot, ore or plants to gather, a fire, a
// school of fish, a door, a mailbox or a person to talk to. It follows the thing on screen and names the key.
U.interactVerb = function (e) {
  if (!e || !e.info) return '';
  const k = e.info.k, ty = e.info.ty;
  if (k === 'm') return 'Loot';
  if (k === 'n') return 'Talk';
  if (k !== 'o') return '';
  const N = D.NODE_TYPES && D.NODE_TYPES[ty];
  if (N) return N.prof === 'prospecting' ? 'Mine' : 'Gather';
  return { fire: 'Cook', fishpool: 'Fish', door: 'Enter', exit: 'Leave', mailbox: 'Mail' }[ty] || 'Pick up';
};
let promptEl = null; const pq = new THREE.Vector3();
function interactPrompt() {
  if (!promptEl) { promptEl = el('div', 'iprompt', '<b class="ik"></b><span class="iv"></span>'); $('#plates').append(promptEl); }
  const e = C.self && U.nearestInteract && !U.typing() ? U.nearestInteract() : null;
  if (!e || !e.model || !GFX.cam) { if (promptEl.style.display !== 'none') promptEl.style.display = 'none'; U.promptFor = 0; return; }
  pq.set(e.x, e.y + Math.min(2.6, (e.model.userData.h || 1.2)) + (e.info.k === 'n' ? 0.2 : 0.35), e.z).project(GFX.cam);
  if (pq.z > 1 || Math.abs(pq.x) > 1.05 || Math.abs(pq.y) > 1.05) { promptEl.style.display = 'none'; U.promptFor = 0; return; }
  const key = window.KB ? KB.name(KB.key('interact')) : 'F';
  setText($('.ik', promptEl), 'ipk', key); setText($('.iv', promptEl), 'ipv', U.interactVerb(e));
  promptEl.style.display = 'block'; U.promptFor = e.id;
  // a person's plate already floats over them: the prompt sits just above it
  promptEl.style.transform = `translate(${((pq.x + 1) / 2 * innerWidth).toFixed(0)}px,${((1 - pq.y) / 2 * innerHeight).toFixed(0)}px) translate(-50%,${e.info.k === 'n' ? '-260%' : '-100%'})`;
}
U.interactPrompt = interactPrompt;
// ---------- floating combat text ----------
const floats = [];
U.floatText = function (pos, ent, ev) {
  const mine = ev.s === C.you || ev.t === C.you || (C.me && C.me.party && C.me.party.m.some(m => m.i === ev.s && ev.e === 'heal'));
  if (!mine) return;
  const d = el('div', 'ft ' + (ev.e === 'heal' ? 'heal' : ev.t === C.you ? 'taken' : 'dealt') + (ev.c ? ' crit' : ''), (ev.e === 'heal' ? '+' : '') + ev.v + (ev.ab2 ? ` <small>(${ev.ab2} absorbed)</small>` : ''));
  $('#ftext').append(d);
  floats.push({ d, x: pos.x + (Math.random() - 0.5), y: pos.y + (ent.model ? ent.model.userData.h : 2) + 0.3, z: pos.z, t: 0 });
  if (floats.length > 40) { const f = floats.shift(); f.d.remove(); }
};
function floatTick(dt) {
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i]; f.t += dt;
    pv.set(f.x, f.y + f.t * 2.2, f.z).project(GFX.cam);
    if (f.t > 1.2 || pv.z > 1) { f.d.remove(); floats.splice(i, 1); continue; }
    f.d.style.transform = `translate(${((pv.x + 1) / 2 * innerWidth).toFixed(0)}px,${((1 - pv.y) / 2 * innerHeight).toFixed(0)}px) translate(-50%,-50%) scale(${f.t < 0.1 ? 1.4 - f.t * 4 : 1})`;
    f.d.style.opacity = f.t > 0.8 ? (1.2 - f.t) / 0.4 : 1;
  }
}
// ---------- chat log, messages ----------
U.log = function (txt, cls, q) {
  const box = $('#log .lines'); if (!box) return;
  const l = el('div', 'l ' + (cls || ''), esc(txt)); if (q != null && q >= 0 && D.RARITY[q] && cls === 'loot') l.style.color = D.RARITY[q].c;
  box.append(l); while (box.children.length > 80) box.firstChild.remove(); box.scrollTop = box.scrollHeight;
};
U.combatLog = function (ev) {
  if (ev.s !== C.you || ev.ab === 'auto') return;
  const t = C.ents.get(ev.t), A = D.ABILITIES[ev.ab]; if (!t || !A) return;
  if (ev.c) U.log(`${A.name} crits ${t.info.n} for ${ev.v}.`, 'cmb');
};
let sysT = 0;
U.sysMsg = function (txt, k) {
  if (k === 'err') { const b = $('#sysmsg'); b.textContent = txt; b.className = 'err show'; clearTimeout(sysT); sysT = setTimeout(() => b.className = '', 1800); SFX.play('err'); return; }
  U.log(txt, k === 'lvl' ? 'lvl' : 'sys');
  if (k === 'quest') { SFX.play('quest'); U.banner(txt); }
};
let banT = 0;
U.banner = function (t) { const b = $('#bannerbox'); b.textContent = t; b.className = 'show'; clearTimeout(banT); banT = setTimeout(() => b.className = '', 3200); };
U.bubble = function (id, txt) { const p = plateMap.get(id); if (!p) return; let b = $('.bub', p); if (!b) { b = el('div', 'bub'); p.prepend(b); } b.textContent = txt; clearTimeout(b._t); b._t = setTimeout(() => b.remove(), 5000); };
// ---------- minimap ----------
function minimap() {
  if (window.MINIMAP) return MINIMAP.frame(); // 0.28: js/minimap.js
  const cv = $('#mini canvas'), x = cv.getContext('2d'), s = C.self; if (!s) return;
  const deep = !!W.ROOMS[C.me.map], R = 88, zoom = deep ? 1.6 : 1.25; // pixels per unit
  x.save(); x.clearRect(0, 0, 176, 176); x.beginPath(); x.arc(R, R, R - 2, 0, 6.283); x.clip();
  if (deep) {
    x.fillStyle = '#0a0b0e'; x.fillRect(0, 0, 176, 176); x.fillStyle = '#4a4038';
    for (const q of W.ROOMS[C.me.map]) x.fillRect(R + (q[0] - s.x) * zoom, R + (q[1] - s.z) * zoom, (q[2] - q[0]) * zoom, (q[3] - q[1]) * zoom);
  } else {
    const img = GFX.mapImg, k = 256 / 600;
    const sw = 176 / zoom * k;
    x.drawImage(img, (s.x + 300) * k - sw / 2, (s.z + 300) * k - sw / 2, sw, sw, 0, 0, 176, 176);
  }
  for (const e of C.ents.values()) {
    if (!e.s || e.id === C.you || (e.s.f & 1)) continue;
    const dx = (e.x - s.x) * zoom, dz = (e.z - s.z) * zoom; if (dx * dx + dz * dz > (R - 6) ** 2) continue;
    const q = U.npcMark ? U.npcMark(e) : '';
    if (q) { x.fillStyle = q === '?' ? '#ffe040' : '#ffd000'; x.font = 'bold 13px sans-serif'; x.fillText(q, R + dx - 3, R + dz + 4); continue; }
    x.fillStyle = e.info.k === 'm' ? (e.s.f & 4 ? '#ff7030' : '#e03a30') : e.info.k === 'n' ? '#e8d060' : (C.me.party && C.me.party.m.some(m => m.i === e.id)) ? '#50a0ff' : '#50e070';
    x.beginPath(); x.arc(R + dx, R + dz, e.info.k === 'm' ? 2.2 : 2.8, 0, 6.283); x.fill();
  }
  if (U.questPoints && !deep) for (const qp of U.questPoints()) { if ((qp.map || 'zone') !== C.me.map) continue; const dx = (qp.x - s.x) * zoom, dz = (qp.z - s.z) * zoom; const d = Math.hypot(dx, dz), m = R - 8; const k2 = d > m ? m / d : 1; x.strokeStyle = '#ffd000'; x.lineWidth = 2; x.beginPath(); x.arc(R + dx * k2, R + dz * k2, 4, 0, 6.283); x.stroke(); }
  x.restore();
  // player arrow (map is north-up; +z is south on screen)
  x.save(); x.translate(R, R); x.rotate(-s.ry + Math.PI); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -7); x.lineTo(5, 5); x.lineTo(0, 2); x.lineTo(-5, 5); x.closePath(); x.fill(); x.restore();
  setText($('#mini .zn'), 'zn', deep ? ((Object.values(D.DUNGEONS || {}).find(d => d.map === C.me.map) || {}).n || 'Underground') : zoneName(s.x, s.z));
  const h = Math.floor(GFX.dayT * 24), mi = Math.floor((GFX.dayT * 24 - h) * 60);
  setText($('#mini .clock'), 'clk', (h % 12 || 12) + ':' + String(mi).padStart(2, '0') + (h < 12 ? ' am' : ' pm'));
}
function zoneName(x, z) {
  if (W.areaName && C.me && W.areaName(C.me.map, x, z)) return W.areaName(C.me.map, x, z);
  if (Math.hypot(x - W.TOWN.x, z - W.TOWN.z) < 70) return 'Saltlick';
  if (W.scorch(x, z) > 0.5) return 'The Scorch';
  if (z < -110) return 'Coldvein Mine';
  if (Math.hypot(x + 190, z - 55) < 60) return 'Red Kerchief Camp';
  if (z > 160) return 'Dry Wash';
  return 'Sundown Reach';
}
U.zoneName = zoneName;
// ---------- tooltips ----------
U.tip = function (html, e) {
  const t = $('#tip'); if (!html) { t.style.display = 'none'; return; }
  t.innerHTML = html; t.style.display = 'block';
  const x = Math.min(innerWidth - t.offsetWidth - 10, e.clientX + 14), y = Math.min(innerHeight - t.offsetHeight - 10, e.clientY + 14);
  t.style.left = x + 'px'; t.style.top = Math.max(4, y - t.offsetHeight / 2) + 'px';
};
U.itemTip = function (it, cmp) {
  if (!it) return '';
  if (it.k === 'junk') return `<b class="q0">${esc(it.n)}</b><br><span class="dim">Sells for ${D.money(it.v)} each</span>`;
  if (it.k === 'mat') return `<b style="color:${U.itemCol(it)}">${esc(it.n)}</b> x${it.c}<br><span class="dim">Crafting material · sells for ${D.money(it.v)} each</span>`;
  if (it.k === 'bag') return `<b>${esc(it.n)}</b><br>${it.sz} slots<br><span class="dim">Click to put it on your saddle (bag slots at the top of the Bags window).</span>`;
  if (it.k === 'con') return `<b>${esc(it.n)}</b> x${it.c}<br>${D.ABILITIES[it.id] ? D.ABILITIES[it.id].desc : ''}<br><span class="dim">Click to use.</span>`;
  let h = `<b style="color:${D.RARITY[it.q].c}">${esc(it.n)}</b><br><span class="dim">${D.SLOT_NAMES[it.s]}${it.wc ? ' · ' + D.CLASSES[it.wc].name + ' weapon' : ''}</span><br>`;
  if (it.w) h += `${it.w.min} - ${it.w.max} damage, ${it.w.spd.toFixed(1)} speed<br>`;
  const st = it.st || {};
  for (const k of ['armor', 'grit', 'might', 'spirit', 'crit']) if (st[k]) h += `<span class="g">+${st[k]}${k === 'crit' ? '% critical chance' : ' ' + k[0].toUpperCase() + k.slice(1)}</span><br>`;
  if (it.crafted) h += `<span class="g">Made by ${esc(it.crafted)}</span><br>`;
  if (it.fac && D.FACTIONS && D.FACTIONS[it.fac]) h += `<span class="dim">${esc(D.FACTIONS[it.fac].n)} goods</span><br>`;
  h += `<span class="dim">Item level ${it.l} · sells for ${D.money(it.v)}</span>`;
  if (C.me && it.l > C.me.l) h += `<br><span class="red">Requires level ${it.l}</span>`;
  if (C.me && it.wc && it.wc !== C.me.cls) h += `<br><span class="red">Your class cannot use this weapon.</span>`;
  if (cmp && C.me) {
    const cur = C.me.eq[it.s];
    if (cur && cur !== it) { const a = D.score(it, C.me.cls), b = D.score(cur, C.me.cls); h += `<hr><span class="dim">Equipped: </span><span style="color:${D.RARITY[cur.q].c}">${esc(cur.n)}</span><br>` + (a > b ? '<span class="g">An upgrade for you</span>' : '<span class="red">Weaker than what you wear</span>'); }
    else if (!cur) h += '<hr><span class="g">Empty slot: an upgrade</span>';
  }
  return h;
};

// ================= windows =================
function win(name, title, build, refresh, w) {
  // 0.72.3: the title has its own span, so renaming a window (dialogues, shops, loot) never writes over its close button
  const box = el('div', 'win', `<div class="wt"><span class="wtt">${title}</span><button class="x" title="Close (Esc)">✕</button></div><div class="wb"></div>`);
  if (w) box.style.width = w + 'px';
  $('#wins').append(box); $('.x', box).onclick = () => U.toggle(name, false);
  const o = { el: box, body: $('.wb', box), open: false, refresh: () => { if (o.open && refresh) refresh(o); } };
  build && build(o); windows[name] = o;
  // drag by title
  const t = $('.wt', box); t.onmousedown = (e) => { if (e.target.closest && e.target.closest('.x')) return; o.dragged = true; const z = U.uiScale || 1, cs = getComputedStyle(box), l0 = parseFloat(cs.left) || box.offsetLeft, t0 = parseFloat(cs.top) || box.offsetTop, sx = e.clientX, sy = e.clientY; const mv = (ev) => { box.style.left = l0 + (ev.clientX - sx) / z + 'px'; box.style.top = t0 + (ev.clientY - sy) / z + 'px'; }; const up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); }; addEventListener('mousemove', mv); addEventListener('mouseup', up); };
  return o;
}
U.win = win; U.isOpen = (n) => !!(windows[n] && windows[n].open);
// 0.72.5: a bag click sells only while a merchant's window is really open (the flag outlived a closed shop window,
// so after closing the shop every bag click sold the item instead of equipping it)
U.selling = () => !!U.vendorOpen && (U.isOpen('vendor') || U.isOpen('shop')); U.refresh = (n) => { if (windows[n]) windows[n].refresh(); };
U.toggle = function (name, force) {
  if (!windows[name]) makeWin(name);
  const w = windows[name]; if (!w) return;
  const open = force == null ? !w.open : force;
  w.open = open; w.el.style.display = open ? 'block' : 'none';
  openStack = openStack.filter(n => n !== name); if (open) { openStack.push(name); w.refresh(); SFX.play('click'); }
  if (!open && (name === 'vendor' || name === 'shop') && U.vendorOpen && !U.isOpen(name === 'vendor' ? 'shop' : 'vendor')) { U.vendorOpen = false; if (U.isOpen('bags')) U.refresh('bags'); }
  U.layoutWins(open ? name : null);
  // 0.72.4: a panel opening frees the cursor (mouse look); closing the last one with a click takes it back
  if (open && U.placeOf(name) !== 'keep' && window.C && C.lookRelease) C.lookRelease();
  if (!open && window.C && C.lookResume && !openStack.length) C.lookResume();
  U.tip(null);
};
// ---------- 0.72.3 panel layout (after WoW's): people's windows, quests, shops and your own sheets open docked on
// the left below your portrait, side by side; bags open on the right above the action bar; the game menu, Settings,
// the map and help stay in the middle. A third panel on the left pushes out the oldest. A window you drag stays put.
U.WIN_PLACE = { bags: 'right', menu: 'center', settings: 'center', map: 'center', help: 'center', loot: 'keep', ach: 'center', codex: 'center', journal: 'center', calendar: 'center' };
U.placeOf = (name) => U.WIN_PLACE[name] || 'left';
U.layoutWins = function (opened) {
  const z = U.uiScale || 1, W0 = innerWidth, H0 = innerHeight, gap = 10, top0 = 112, left0 = 16;
  const lefts = openStack.filter(n => windows[n] && windows[n].open && U.placeOf(n) === 'left' && !windows[n].dragged);
  // too many on the left: the oldest gives way (like WoW, two side by side and a third in the middle at most)
  let x = left0, room = W0 - 360;
  const widths = lefts.map(n => windows[n].el.getBoundingClientRect().width || 340);
  while (lefts.length > 1 && widths.reduce((a, b) => a + b + gap, left0) > room) { const n = lefts.shift(); widths.shift(); if (n !== opened) { windows[n].open = false; windows[n].el.style.display = 'none'; openStack = openStack.filter(k => k !== n); } else { lefts.push(n); widths.push(340); break; } }
  lefts.forEach((n, i) => { const b = windows[n].el; b.style.left = (x / z) + 'px'; b.style.top = (top0 / z) + 'px'; b.classList.add('docked'); x += widths[i] + gap; });
  for (const n of openStack) {
    const o = windows[n]; if (!o || !o.open || o.dragged) continue;
    const pl = U.placeOf(n), b = o.el, r = b.getBoundingClientRect();
    if (pl === 'right') { b.style.left = (Math.max(left0, W0 - (r.width || 340) - 16) / z) + 'px'; b.style.top = (Math.max(top0, H0 - (r.height || 300) - 150) / z) + 'px'; b.classList.add('docked'); }
    else if (pl === 'center') { b.style.left = ''; b.style.top = ''; b.classList.remove('docked'); }
  }
};
addEventListener('resize', () => U.layoutWins && U.layoutWins(null));
U.closeTop = function () { const n = openStack.pop(); if (!n) return false; U.toggle(n, false); return true; };
function makeWin(name) {
  if (name === 'char') win('char', 'Character', null, (o) => {
    const me = C.me, st = me.st;
    o.body.innerHTML = `<div class="dim">Level ${me.l} ${D.CLASSES[me.cls].name} · ${D.money(me.$)}</div><div class="eq"></div>
    <div class="stats">${[['s_health', 'Health', st.hp], ['s_armor', 'Armor', st.armor], ['s_grit', 'Grit', st.grit], ['s_might', 'Might', st.might], ['s_spirit', 'Spirit', st.spirit], ['s_crit', 'Critical', st.crit + '%'], ['s_weapon', 'Weapon', st.wmin + '-' + st.wmax + ' / ' + st.spd + 's']].map(([k, n, v]) => `<div>${window.ICONS ? ICONS.html(k, 'si') : ''}${n} <b>${v}</b></div>`).join('')}</div>`;
    const eq = $('.eq', o.body);
    for (const s of D.SLOTS) {
      const it = me.eq[s];
      const r = el('div', 'eqrow eqi', `<span class="dim"><span class="cell xs${it ? '' : ' empty'}" style="border-color:${it ? D.RARITY[it.q].c : '#3a2a18'}">${it ? U.itemIcon(it) : slotIcon(s)}</span>${D.SLOT_NAMES[s]}</span><b style="color:${it ? D.RARITY[it.q].c : '#666'}">${it ? esc(it.n) : 'empty'}</b>`);
      if (it) { r.onmouseenter = (e) => U.tip(U.itemTip(it), e); r.onmouseleave = () => U.tip(null); r.onclick = () => { C.send({ c: 'unequip', s }); U.tip(null); }; }
      eq.append(r);
    }
  }, 300);
  if (name === 'bags') win('bags', 'Bags', null, (o) => {
    const me = C.me, cap = me.cap || 20; o.body.innerHTML = `<div class="dim">${D.money(me.$)} · ${me.bags.length} / ${cap} · click to equip or use${U.selling() ? ', or to sell' : U.bankOpen ? ', or to store in the vault' : ''}</div><div class="bagslots"></div><div class="grid"></div>`;
    const bs = $('.bagslots', o.body);
    if (me.bagsEq) me.bagsEq.forEach((b, s) => { const c = el('div', 'cell bs', b ? `<span>${U.itemIcon(Object.assign({ k: 'bag' }, b))}</span><small>${b.sz}</small>` : '<span class="dim">·</span>'); if (b) { c.title = b.n + ' (click to take off)'; c.onclick = () => C.send({ c: 'unequipBag', s }); } else c.title = 'Empty bag slot'; bs.append(c); });
    const g = $('.grid', o.body);
    for (let i = 0; i < cap; i++) {
      const it = me.bags[i];
      const c = el('div', 'cell', it ? `<span>${U.itemIcon(it)}</span>${it.c > 1 ? `<small>${it.c}</small>` : ''}` : '');
      if (it) {
        c.style.borderColor = U.itemCol(it);
        c.onmouseenter = (e) => U.tip(U.itemTip(it, true), e); c.onmouseleave = () => U.tip(null);
        c.onclick = () => { U.tip(null); if (U.bankOpen) C.send({ c: 'deposit', i }); else if (U.selling() && it.k !== 'con' && it.k !== 'bag') C.send({ c: 'sell', i }); else if (it.k === 'gear') C.send({ c: 'equip', i }); else if (it.k === 'bag') C.send({ c: 'equipBag', i }); else if (it.k === 'con') C.cast(it.id); else if (U.itemClick) U.itemClick(it, i); };
        c.oncontextmenu = (e) => { e.preventDefault(); if (U.selling()) C.send({ c: 'sell', i }); };
      }
      g.append(c);
    }
  }, 300);
  if (name === 'talents') win('talents', 'Talents', null, (o) => {
    const me = C.me, T = D.TALENTS[me.cls];
    const free = D.TALENT_LVLS.filter(l => l <= me.l).length - me.tal.filter(x => x != null).length;
    o.body.innerHTML = `<div class="dim">${free > 0 ? free + ' point' + (free > 1 ? 's' : '') + ' to spend' : (me.l < D.TALENT_LVLS[0] ? 'Talents open at level ' + D.TALENT_LVLS[0] + ', then at ' + D.TALENT_LVLS.slice(1, -1).join(', ') + ' and ' + D.TALENT_LVLS[D.TALENT_LVLS.length - 1] + '.' : (D.TALENT_LVLS.find(l => l > me.l) ? 'Your next talent comes at level ' + D.TALENT_LVLS.find(l => l > me.l) + '.' : 'Every talent row is open.'))}</div>`;
    T.forEach((row, ri) => {
      const r = el('div', 'trow' + (me.l < D.TALENT_LVLS[ri] ? ' locked' : ''), `<div class="tl">Level ${D.TALENT_LVLS[ri]}</div>`);
      row.forEach((t, pi) => { const b = el('button', 'tal' + (me.tal[ri] === pi ? ' on' : ''), `${window.ICONS ? ICONS.html(ICONS.talentKey(t), 'ti') : ''}<b>${t.n}</b><small>${t.d}</small>`); b.onclick = () => C.send({ c: 'talent', row: ri, pick: pi }); r.append(b); });
      o.body.append(r);
    });
    const rs = el('button', 'btn ghost', 'Reset talents'); rs.onclick = () => C.send({ c: 'resetTal' }); o.body.append(rs);
  }, 560);
  if (name === 'map') {
    const o = win('map', 'Sundown Reach', (o) => { o.body.innerHTML = '<canvas width="560" height="560"></canvas>'; }, () => o.draw(), 590);
    o.draw = () => {
      const cv = $('canvas', o.body), x = cv.getContext('2d'), k = 560 / 600, deep = !!W.ROOMS[C.me.map];
      let tx = (px, pz) => [(px + 300) * k, (pz + 300) * k];
      if (deep) {
        let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const q of W.ROOMS[C.me.map]) { x0 = Math.min(x0, q[0]); z0 = Math.min(z0, q[1]); x1 = Math.max(x1, q[2]); z1 = Math.max(z1, q[3]); }
        const sc = 520 / Math.max(x1 - x0, z1 - z0); tx = (px, pz) => [20 + (px - x0) * sc, 20 + (pz - z0) * sc];
        x.fillStyle = '#0a0b0e'; x.fillRect(0, 0, 560, 560); x.fillStyle = '#5a4a3a';
        for (const q of W.ROOMS[C.me.map]) { const a = tx(q[0], q[1]), b = tx(q[2], q[3]); x.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); }
      } else {
        x.drawImage(GFX.mapImg, 0, 0, 560, 560);
        x.font = 'bold 13px serif'; x.textAlign = 'center';
        const lab = (W.LABELS && W.LABELS[C.me.map]) || [['Saltlick', 0, 112], ['Coldvein Mine', 0, -170], ['The Scorch', 210, -40], ['Red Kerchief Camp', -190, 30], ['Dry Wash', 30, 220], ['Lobo Draw', -130, -82], ['Graveyard', -62, 96]];
        for (const [t, lx, lz] of lab) { x.fillStyle = 'rgba(0,0,0,.6)'; x.fillText(t, (lx + 300) * k + 1, (lz + 300) * k + 1); x.fillStyle = '#ffe8c0'; x.fillText(t, (lx + 300) * k, (lz + 300) * k); }
        if (U.questPoints) for (const qp of U.questPoints()) { if ((qp.map || 'zone') !== C.me.map) continue; x.strokeStyle = '#ffd000'; x.lineWidth = 2; x.beginPath(); x.arc((qp.x + 300) * k, (qp.z + 300) * k, 7, 0, 6.283); x.stroke(); }
        if (U.mapExtra && C.me.map === 'zone') U.mapExtra(x, k);
      }
      const s = C.self; if (!s) return; const p = tx(s.x, s.z);
      x.save(); x.translate(p[0], p[1]); x.rotate(-s.ry + Math.PI); x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.beginPath(); x.moveTo(0, -9); x.lineTo(6, 6); x.lineTo(0, 3); x.lineTo(-6, 6); x.closePath(); x.fill(); x.stroke(); x.restore();
    };
  }
  if (name === 'menu') win('menu', 'Game Menu · v' + D.VERSION, (o) => {
    o.body.innerHTML = `<button class="btn wide" data-a="resume">Resume</button><button class="btn wide" data-a="settings">Settings (P)</button>
      <label>Graphics <select id="mpreset"><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></label>
      <label>Volume <input id="mvol" type="range" min="0" max="1" step="0.05"></label>
      <label><input id="mfps" type="checkbox"> Show FPS (F3)</label>
      <button class="btn wide" data-a="help">Controls</button><button class="btn wide ghost" data-a="quit">Save and exit to title</button>
      <p class="dim small">Graphics: High has soft sun shadows, all plants and town lights. Medium cuts plant shadows and density. Low turns shadows off. Resolution drops by itself when frames run slow.</p>`;
    o.body.onclick = (e) => { const a = e.target.dataset.a; if (a === 'resume') U.toggle('menu', false); if (a === 'help') U.toggle('help'); if (a === 'settings') { U.toggle('menu', false); U.toggle('settings', true); } if (a === 'quit') { C.saveSolo && C.saveSolo(); location.reload(); } };
  }, (o) => {
    const ps = $('#mpreset', o.body); ps.value = GFX.presetName; ps.onchange = () => { GFX.setPreset(ps.value); LS.set('sundown.preset', ps.value); };
    const v = $('#mvol', o.body); v.value = SFX.vol; v.oninput = () => SFX.setVol(+v.value);
    const f = $('#mfps', o.body); f.checked = $('#fpsbox').style.display === 'block'; f.onchange = () => U.toggleFps();
  }, 300);
  if (name === 'help') win('help', 'Controls', (o) => {
    o.body.innerHTML = `<table class="keys">
      <tr><td>W S</td><td>Run forward and back</td></tr><tr><td>A D</td><td>Step to the side</td></tr><tr><td>Arrow keys</td><td>Run and turn</td></tr>
      <tr><td>Q E</td><td>Strafe</td></tr><tr><td>Space</td><td>Jump</td></tr>
      <tr><td>Mouse</td><td>Mouse look (click the world first): turn you and the camera</td></tr><tr><td>Hold right button</td><td>Swing the camera round you without turning</td></tr><tr><td>Alt</td><td>Free the cursor for menus, or take it back</td></tr><tr><td>Both buttons</td><td>Run forward</td></tr>
      <tr><td>Wheel</td><td>Zoom</td></tr><tr><td>Left click</td><td>Target (what the crosshair is on; the crosshair turns red over an enemy, and an attack with nothing targeted takes that enemy)</td></tr><tr><td>Right click</td><td>Attack, or talk to folks</td></tr>
      <tr><td>Tab</td><td>Next enemy</td></tr><tr><td>1 - 6</td><td>Abilities</td></tr><tr><td>7 8</td><td>Snake Oil and Strong Coffee</td></tr><tr><td>F</td><td>Talk to the nearest person</td></tr>
      <tr><td>C B N L M G K</td><td>Character, Bags, Talents, Quests, Map, Group, Professions</td></tr><tr><td>Right-click</td><td>Ore veins and herbs to gather; bodies that sparkle to loot (Shift takes all), then again to skin; fires to cook (V); your Calling trainer (⚔) to learn new abilities as you level</td></tr><tr><td>Z</td><td>Saddle up or climb down (once you own a horse)</td></tr><tr><td>U O J Y</td><td>Reputation, Social (friends, outfit, ignore), Gallows Flats battleground, Achievements</td></tr><tr><td>/duel</td><td>Target a rider and type /duel (or press Duel on their frame) to challenge them; /yield to give up</td></tr><tr><td>Enter or /</td><td>Chat. /1 General, /2 Trade, /3 Looking for Posse, /g outfit, /p posse, /w Name to whisper, /r to reply, /help for the rest. Click a name in chat to whisper.</td></tr><tr><td>F3</td><td>Frame rate</td></tr><tr><td>Esc</td><td>Clear target, close windows, menu</td></tr></table>
      <p class="dim small">These are the starting keys. You can move any of them in Settings (P), under Keys.</p>
      <p class="dim small">Pulling: enemies that see you come running, and their friends join. Group up (G) before the Hollow Deep.</p>`;
  }, null, 420);
  if (U.extraWin) U.extraWin(name);
}
U.itemIcon = function (it) { if (window.ICONS) { const h = ICONS.item(it); if (h) return h; } return it.k === 'gear' ? slotIcon(it.s) : it.k === 'con' ? (D.CONSUMABLES[it.id] || {}).icon || '•' : it.k === 'mat' && D.MATS ? (D.MATS[it.id] || {}).icon || '◇' : it.k === 'bag' ? '👝' : '◇'; };
U.itemCol = function (it) { return it.k === 'gear' ? D.RARITY[it.q].c : it.k === 'con' ? '#c0a060' : it.k === 'mat' && D.MATS ? (D.MATS[it.id] || {}).col || '#888' : it.k === 'bag' ? '#a08050' : '#666'; };
function slotIcon(s) { if (window.ICONS) { const h = ICONS.html(ICONS.slotKey(s)); if (h) return h; } return { weapon: '⚔', head: '◓', chest: '▥', legs: '∥', hands: '✋', feet: '⌓', trinket: '✧' }[s] || '◇'; }
U.slotIcon = slotIcon;
U.toggleFps = function () { const b = $('#fpsbox'); const on = b.style.display !== 'block'; b.style.display = on ? 'block' : 'none'; LS.set('sundown.fps', on ? '1' : '0'); };
U.fps = function (f, ms, calls, tris, pr) { const b = $('#fpsbox'); if (!b || b.style.display !== 'block') return; b.textContent = `${f} FPS  ${ms.toFixed(1)} ms\n${calls} draws  ${(tris / 1000).toFixed(0)}k tris\nres x${pr.toFixed(2)}  ${GFX.presetName}  v${D.VERSION}`; b.style.color = f >= 58 ? '#7f7' : f >= 45 ? '#fd5' : '#f66'; };
U.onTarget = function () { };
U.nearestInteract = function () {
  let best = null, bd = 8;
  for (const e of C.ents.values()) { if (!e.s || (e.info.k !== 'n' && e.info.k !== 'o') || (e.info.k === 'o' && e.s.on === false) || (e.model && !e.model.visible)) continue; const d = Math.hypot(e.x - C.self.x, e.z - C.self.z); if (d < bd) { bd = d; best = e; } }
  return best;
};
U.renderTracker = function () { if (U.tracker) U.tracker(); };
return U;
})();
