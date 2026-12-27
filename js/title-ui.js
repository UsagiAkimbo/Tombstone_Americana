// SUNDOWN REACH - the front end: start screen, rider select and rider creation, laid out the way MMO players expect
// (roster down the right, the chosen rider large in the middle, realm on top, Enter at the bottom, Personage on the left
// and Calling on the right when creating), with Sundown Reach's own art. The live town at sundown is the backdrop.
(function () {
'use strict';
const D = WWD, W = WWW, U = UI, T = THREE;
const $ = (s, r) => (r || document).querySelector(s);
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const esc = U.esc;
const ic = (k, c) => (window.ICONS ? ICONS.html(k, c) : '');
const ZONE_NAME = { zone: 'Saltlick, the Reach', basin: 'Cinder Gap, Brimstone Basin' };
const MAX_SOLO = 6, MAX_ONLINE = 8;

let opts = null, screen = 'start', sel = 0, cur = { cls: 'gunslinger', race: 'settler', side: 'union', step: 'pick', look: null }, msgT = 0;
// 0.70.2: a page sent by the game server itself (or set up with realm 'online' in config.js) starts on Online
const realm = () => { const r = LS.get('sundown.realm'); if (r) return r === 'online' ? 'online' : 'solo'; return opts && opts.realm === 'online' ? 'online' : 'solo'; };
const serverUrl = () => (LS.get('sundown.server') || (opts && opts.server) || defaultServer()).trim();
function defaultServer() { return /^https?:$/.test(location.protocol) && !/claude\.(ai|site)$|claudeusercontent/.test(location.hostname) ? (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host : ''; }
// 0.72.2: a bare host name ('example.azurewebsites.net') or an https:// address still reaches the game server
const wsUrl = (url) => { url = String(url || '').trim(); if (/^https?:\/\//i.test(url)) url = url.replace(/^http/i, 'ws'); else if (url && !/^[a-z]+:\/\//i.test(url) && /^[a-z0-9.-]+(:\d+)?\/?$/i.test(url)) url = 'wss://' + url; return /^wss?:\/\/[^/]+\/?$/.test(url) ? url.replace(/\/?$/, '/ws') : url; };

// online riders live on the server; this browser remembers their names (and how they looked when last seen) per server
const OKEY = () => 'sundown.online.' + serverUrl().toLowerCase();
function onlineList() { try { const a = JSON.parse(LS.get(OKEY()) || '[]'); return Array.isArray(a) ? a.filter(c => c && typeof c.name === 'string' && D.CLASSES[c.cls]) : []; } catch (e) { return []; } }
function saveOnline(a) { try { LS.set(OKEY(), JSON.stringify(a.slice(0, MAX_ONLINE))); } catch (e) { } }
function roster() { return realm() === 'online' ? onlineList() : opts.loadChars().map((c, i) => c ? Object.assign({ slot: i }, c) : null).filter(Boolean); }

// ---------------- the logo (an original mark: a striped setting sun behind slab lettering) ----------------
// 0.60 the game's own logo, Tombstone: Americana (assets/logo.webp, made transparent from Mr. Pena's art)
const LOGO = `<img class="logo" src="assets/logo.webp" alt="Tombstone: Americana" draggable="false">`;

// ---------------- build the three screens ----------------
function build() {
  const t = $('#title'); t.innerHTML = '';
  t.className = 'front';
  t.append(el('div', 'scr', `
  <section id="scr-start" class="screen">
    <div class="st-top">${LOGO}<p class="st-tag">The dead don't stay buried out here. Somebody has to ride.</p></div>
    <div class="st-menu">
      <button class="fbtn big" id="st-ride">Ride Out</button>
      <button class="fbtn" id="st-realm"></button>
      <button class="fbtn" id="st-settings">Settings</button>
      <button class="fbtn" id="st-credits">Credits</button>
    </div>
    <div class="st-foot"><span>v${esc(D.VERSION)}</span><span class="st-hint">Press Enter to ride out</span><span>An original weird-west tale</span></div>
  </section>
  <section id="scr-select" class="screen">
    <header class="fbar"><button class="fbtn sm" id="se-back">&#9664; Back</button><div class="realm"><span id="se-realm"></span><button class="fbtn sm" id="se-chrealm">Change Realm</button></div><button class="fbtn sm" id="se-settings">Settings</button></header>
    <aside class="fpanel roster"><h2>Riders <small id="se-count"></small></h2><div id="chars" class="rlist"></div>
      <div class="rbtns"><button class="fbtn" id="se-new">Create New Rider</button><button class="fbtn sm ghost" id="se-del">Delete Rider</button></div></aside>
    <div class="plate" id="se-plate"></div>
    <footer class="fdock"><p id="tmsg" class="tmsg"></p><button class="fbtn big" id="se-enter">Enter the Reach</button></footer>
  </section>
  <section id="scr-create" class="screen">
    <header class="fbar"><span></span><div class="ctitle sidepick"><h2>A New Rider</h2><div id="sides" class="sides"></div></div><span></span></header>
    <aside class="fpanel left"><h3 class="pick">Personage</h3><div id="races" class="opts"></div><div id="rdesc" class="desc"></div></aside>
    <aside class="fpanel right"><h3 class="pick">Calling</h3><div id="classes" class="opts"></div><div id="cdesc" class="desc"></div></aside>
    <aside class="fpanel left lookp"><h3 class="pick">Body</h3><div id="lk-sex" class="lkbtns"></div><h3 class="pick">Heritage</h3><div id="lk-her" class="lkher"></div><p class="dim lknote">Your heritage sets your skin tone and where your face and hair start. Every face and hair style is open to every rider.</p></aside>
    <aside class="fpanel right lookp"><h3 class="pick">Appearance</h3><div id="lk-rows" class="lkrows"></div><div class="lkfoot"><button class="fbtn sm" id="lk-rand">Randomize</button><button class="fbtn sm ghost" id="lk-reset">Reset to Heritage</button></div></aside>
    <p class="rotate-hint">Drag to turn your rider</p>
    <footer class="fdock create"><div class="namerow"><label>Name <input id="cname" maxlength="14" autocomplete="off" spellcheck="false"></label><button class="fbtn sm" id="cr-dice" title="Random name">&#127922;</button></div>
      <p id="cmsg" class="tmsg"></p><div class="crbtns"><button class="fbtn" id="cr-back">Back</button><button class="fbtn big" id="cr-look">Customize</button><button class="fbtn big" id="accept">Accept</button></div></footer>
  </section>
  <div id="fmodal" class="fmodal"><div class="fbox"></div></div>`));
  $('#st-ride').onclick = () => { click(); if (realm() === 'online' && !signedIn()) return accountDialog('signin', () => go('select')); go('select'); };
  $('#st-realm').onclick = () => { click(); realmDialog(); };
  $('#st-settings').onclick = $('#se-settings').onclick = () => { click(); settingsDialog(); };
  $('#st-credits').onclick = () => { click(); modal(`<h2>Credits</h2><p>Tombstone: Americana is an original weird-west world: its town, folk, monsters, icons, ground paintings and food were made for it, modelled in Blender and painted by hand in code.</p><p class="dim">Rendering by three.js. Sound is made live in your browser.</p>`, [['Close', null]]); };
  $('#se-back').onclick = () => { click(); go('start'); };
  $('#se-chrealm').onclick = () => { click(); realmDialog(); };
  $('#se-new').onclick = () => { click(); if (realm() === 'online' && !signedIn()) return accountDialog('signin', () => go('create')); go('create'); };
  $('#se-del').onclick = () => { click(); delDialog(); };
  $('#se-enter').onclick = () => enter();
  $('#cr-back').onclick = () => { click(); if (cur.step === 'look') { cur.step = 'pick'; renderCreate(); } else go('select'); };
  $('#cr-look').onclick = () => { click(); cur.step = 'look'; renderCreate(); };
  $('#lk-rand').onclick = () => { click(); const L = D.LOOK, sex = cur.look[0] ? 'f' : 'm'; cur.look = D.defaultLook(sex, cur.look[1], Math.floor(Math.random() * 1e9));
    const n = L.count(sex); for (const f of ['face', 'hair', 'hc', 'eye']) if (Math.random() < 0.35) cur.look[L.F[f]] = Math.floor(Math.random() * n[L.F[f]]); const hs = L.heritages[cur.look[1]].skin; cur.look[L.F.skin] = hs[Math.floor(Math.random() * hs.length)]; renderCreate(); };
  $('#lk-reset').onclick = () => { click(); cur.look = D.defaultLook(cur.look[0] ? 'f' : 'm', cur.look[1]); renderCreate(); };
  $('#cr-dice').onclick = () => { click(); $('#cname').value = rndName(); };
  $('#accept').onclick = () => accept();
  // drag to turn the rider on the create screen (and select)
  let drag = null; const cv = $('#game');
  t.addEventListener('pointerdown', (e) => { if (screen !== 'start' && (e.target.classList.contains('screen') || e.target.classList.contains('scr'))) drag = e.clientX; });
  addEventListener('pointermove', (e) => { if (drag != null) { view.spin += (e.clientX - drag) * 0.012; drag = e.clientX; } });
  addEventListener('pointerup', () => { drag = null; });
}
const click = () => { try { SFX.init(); SFX.play('click'); } catch (e) { } };
const rndName = () => D.FIRST[Math.floor(Math.random() * D.FIRST.length)];

function go(s) {
  screen = s;
  for (const k of ['start', 'select', 'create']) $('#scr-' + k).classList.toggle('on', k === s);
  if (s === 'start') $('#st-realm').textContent = 'Realm: ' + realmName();
  if (s === 'select') renderSelect();
  if (s === 'create') { if (!cur.look) cur.look = D.defaultLook(Math.random() < 0.5 ? 'm' : 'f', Math.floor(Math.random() * D.LOOK.heritages.length)); cur.step = 'pick'; renderCreate(); }
  view.spin = 0;
}
// 0.72.1: the realm's short name for the menu; the full address is still what we connect to.
// SR_CONFIG.realmName wins; an Azure host shows its region part (app-hash.westus3-01.azurewebsites.net -> westus3-01).
function realmLabel(url) {
  const cfg = (window.SR_CONFIG && String(window.SR_CONFIG.realmName || '').trim()) || '';
  const home = ((opts && opts.server) || defaultServer()).trim();
  if (cfg && String(url || '').trim() === home) return cfg;   // the name only fits the server it was set for
  const host = String(url || '').replace(/^wss?:\/\//, '').replace(/[/?#].*$/, '').replace(/:\d+$/, '');
  if (!host) return '';
  const az = host.match(/^[^.]+\.([^.]+)\.azurewebsites\.net$/i);
  return az ? az[1] : host;
}
function realmName() { return realm() === 'online' ? 'Online, ' + (realmLabel(serverUrl()) || 'no server set') + (LS.get('sundown.user') ? ' · ' + LS.get('sundown.user') : '') : 'Hired Guns (solo)'; }

// ---------------- rider select ----------------
function renderSelect() {
  const list = $('#chars'); list.innerHTML = '';
  const R = roster(); sel = Math.min(sel, Math.max(0, R.length - 1));
  $('#se-realm').textContent = 'Realm: ' + realmName();
  $('#se-count').textContent = R.length + ' / ' + (realm() === 'online' ? MAX_ONLINE : MAX_SOLO);
  R.forEach((ch, i) => {
    const c = D.CLASSES[ch.cls], r = D.RACES[D.raceKey(ch.race)];
    const row = el('div', 'charrow' + (i === sel ? ' on' : ''), `${ic('c_' + ch.cls, 'ci')}<div class="cr"><b style="color:${c.color}">${esc(ch.name)}</b><span>Level ${ch.lvl || 1} ${esc(r.name)} ${esc(c.name)}</span><small>${esc(ZONE_NAME[ch.zone] || (D.REGIONS && D.REGIONS[ch.zone] ? (D.REGIONS[ch.zone].home || D.REGIONS[ch.zone].n) + ', ' + D.REGIONS[ch.zone].state : ZONE_NAME.zone))}</small></div>`);
    row.onclick = () => { if (sel !== i) { sel = i; click(); renderSelect(); } };
    row.ondblclick = () => { sel = i; enter(); };
    list.append(row);
  });
  if (!R.length) list.append(el('p', 'dim empty', realm() === 'online' ? (signedIn() ? 'No riders on this account yet. Create one to ride online.' : 'Sign in to see your riders.') : 'No riders yet. Create one to ride out.'));
  const ch = R[sel];
  $('#se-plate').innerHTML = ch ? `<h1>${esc(ch.name)}</h1><p>Level ${ch.lvl || 1} ${esc(D.RACES[D.raceKey(ch.race)].name)} <span style="color:${D.CLASSES[ch.cls].color}">${esc(D.CLASSES[ch.cls].name)}</span></p>${ch.side && D.SIDES[ch.side] ? `<p class="sideline ${ch.side}">${esc(D.SIDES[ch.side].n)}</p>` : ''}` : '';
  $('#se-enter').disabled = !ch; $('#se-del').disabled = !ch;
  view.show(ch ? { cls: ch.cls, race: ch.race, side: ch.side, name: ch.name, look: ch.look, eq: ch.eq } : null);
}
function enter() {
  const R = roster(), ch = R[sel]; if (!ch) return;
  click();
  if (realm() === 'online') {
    const url = serverUrl(); if (!/^wss?:\/\//.test(url)) return U.titleMsg('Pick a server under Change Realm first.');
    if (!signedIn()) return accountDialog('signin', () => enter());
    onlineList().forEach((c, i, a) => { if (c.name === ch.name) { a.unshift(a.splice(i, 1)[0]); saveOnline(a); } });
    LS.set('sundown.lastOnline', ch.name);
    return opts.startOnline(wsUrl(url), { name: ch.name, cls: ch.cls, race: D.raceKey(ch.race), side: ch.side, look: ch.look });
  }
  view.clear(); opts.startSolo(opts.loadChars()[ch.slot], ch.slot);
}
U.titleMsg = (t) => { const m = $(screen === 'create' ? '#cmsg' : '#tmsg'); if (m) { m.textContent = t; m.classList.toggle('on', !!t); } };

// ---------------- rider creation ----------------
function renderCreate() {
  const rc = $('#races'), cl = $('#classes'); rc.innerHTML = ''; cl.innerHTML = '';
  for (const k of D.RACE_LIST) {
    const r = D.RACES[k];
    const b = el('div', 'clscard racecard opt' + (k === cur.race ? ' on' : ''), `${ic('r_' + k, 'ci')}<h3>${esc(r.name)}</h3>`); b.title = r.desc;
    b.onclick = () => { cur.race = k; click(); renderCreate(); }; rc.append(b);
  }
  // 0.59: pick a side first; four Callings ride for one side only
  const sd = $('#sides'); sd.innerHTML = '';
  for (const k of ['union', 'confed']) {
    const S0 = D.SIDES[k], b = el('button', 'sidebtn ' + k + (k === cur.side ? ' on' : ''), `${ic('f_' + k, 'si')}<b>${esc(S0.n)}</b>`);
    b.title = 'Ride for ' + S0.long + '. Capital: ' + (k === 'union' ? 'Washington City' : 'Richmond') + '.';
    b.onclick = () => { cur.side = k; if (!D.sideOk(cur.cls, k)) cur.cls = 'gunslinger'; click(); renderCreate(); }; sd.append(b);
  }
  for (const k of D.CLASS_LIST) {
    const c = D.CLASSES[k], ok = D.sideOk(k, cur.side);
    const b = el('div', 'clscard opt' + (k === cur.cls ? ' on' : '') + (ok ? '' : ' off'), `${ic('c_' + k, 'ci')}<h3 style="color:${c.color}">${esc(c.name)}</h3><small>${c.side ? (ok ? D.SIDES[c.side].n + ' only' : D.SIDES[c.side].n + ' only') : c.role === 'tank' ? 'Tank' : c.role === 'healer' ? 'Healer' : 'Damage'}</small>`);
    if (!ok) b.title = 'Rides only for the ' + D.SIDES[c.side].n + '. Click to switch sides.';
    b.onclick = () => { cur.cls = k; if (!ok) cur.side = c.side; click(); renderCreate(); }; cl.append(b);
  }
  const r = D.RACES[cur.race], A = D.ABILITIES[r.ab], c = D.CLASSES[cur.cls];
  $('#rdesc').innerHTML = `<b>${esc(r.name)}</b><p>${esc(r.desc)}</p><p class="g">${esc(r.perk)}</p><p>${A.icon} <b>${esc(A.name)}</b>: ${esc(A.desc.replace('Personage: ', ''))}</p>` + (D.HOMELANDS && D.HOMELANDS[cur.race] ? (() => { const H = D.HOMELANDS[cur.race], open = H.start && (H.start === 'zone' || (D.REGIONS && D.REGIONS[H.start])); return `<p class="dim">Homeland: ${esc(H.startName)} to ${esc(H.city)}, ${esc(H.state)}.${open ? '' : ' This homeland is still being built, so you start in Saltlick for now.'}</p>`; })() : '');
  const starts = D.CLASS_ABILITIES[cur.cls].filter(a => D.ABILITIES[a].lvl <= 1).map(a => D.ABILITIES[a]);
  const sideNote = c.side ? `<p class="g">Rides for the ${esc(D.SIDES[c.side].n)} only.${(c.side && (cur.cls === 'usoldier' || cur.cls === 'csoldier')) ? ' Starts in ' + (c.side === 'union' ? 'Gettysburg, Pennsylvania, and serves Washington City.' : 'the Wilderness of Virginia, and serves Richmond.') : ''}</p>` : '';
  $('#cdesc').innerHTML = `<b style="color:${c.color}">${esc(c.name)}</b><p>${esc(c.desc)}</p>${sideNote}<p class="dim">Starts with ${starts.map(a => a.icon + ' ' + esc(a.name)).join(' and ')}.</p>`;
  const nm = $('#cname'); if (!nm.value) nm.value = rndName();
  U.titleMsg('');
  renderLook();
  view.show({ cls: cur.cls, race: cur.race, side: cur.side, name: nm.value || 'x', look: cur.look });
}
// 0.60 the WoW-style appearance step: a body, a heritage and a row of options, each stepped with arrows
const LOOKROWS = [
  // 0.62 no skin colour row: the heritage sets the skin tone (Mr. Pena's call)
  ['face', 'Face', (L, sex, v) => ['Face ' + (v + 1)]],
  ['hair', 'Hair Style', (L, sex, v) => [L.hairNames[L.hair[sex][v]] || L.hair[sex][v]]],
  ['hc', 'Hair Color', (L, sex, v) => [L.hairColors[v][0], L.hairColors[v][1]]],
  ['beard', 'Facial Hair', (L, sex, v) => [L.beardNames[L.beards[sex][v]]], 'm'],
  ['eye', 'Eye Color', (L, sex, v) => [L.eyes[v][0], L.eyes[v][1]]],
  ['mark', 'Markings', (L, sex, v) => [L.marks[sex][v]]],
  ['build', 'Build', (L, sex, v) => [L.builds[v]]],
];
function renderLook() {
  const scr = $('#scr-create'); scr.classList.toggle('looking', cur.step === 'look');
  $('#cr-look').style.display = cur.step === 'look' ? 'none' : ''; $('#accept').style.display = cur.step === 'look' ? '' : 'none';
  if (cur.step !== 'look') return;
  const L = D.LOOK, lk = cur.look, sex = lk[0] ? 'f' : 'm', n = L.count(sex);
  const sx = $('#lk-sex'); sx.innerHTML = '';
  L.sexes.forEach((S0, i) => { const b = el('button', 'fbtn sm' + (lk[0] === i ? ' on' : ''), esc(S0.n)); b.onclick = () => { click(); cur.look = D.defaultLook(S0.k, lk[1]); renderCreate(); }; sx.append(b); });
  const hr = $('#lk-her'); hr.innerHTML = '';
  L.heritages.forEach((H, i) => { const b = el('button', 'fbtn sm' + (lk[1] === i ? ' on' : ''), esc(H.n)); b.onclick = () => { click(); cur.look = D.defaultLook(sex, i); renderCreate(); }; hr.append(b); });
  const rows = $('#lk-rows'); rows.innerHTML = '';
  for (const [f, label, show, only] of LOOKROWS) {
    if (only && only !== sex) continue;
    const i = L.F[f], [txt, sw] = show(L, sex, lk[i]);
    const r = el('div', 'lkrow', `<span class="lkl">${esc(label)}</span><button class="lka" data-d="-1">&#9664;</button><span class="lkv">${sw ? `<i style="background:${sw}"></i>` : ''}${esc(txt)} <small>${lk[i] + 1}/${n[i]}</small></span><button class="lka" data-d="1">&#9654;</button>`);
    for (const b of r.querySelectorAll('.lka')) b.onclick = () => { click(); lk[i] = (lk[i] + +b.dataset.d + n[i]) % n[i]; renderCreate(); };
    rows.append(r);
  }
}
function accept() {
  click();
  const name = $('#cname').value.replace(/[^A-Za-z' -]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14);
  if (!/^[A-Za-z][A-Za-z' -]{1,13}$/.test(name)) return U.titleMsg('Names are 2 to 14 letters, starting with a letter.');
  if (realm() === 'online') {
    const a = onlineList(); if (a.length >= MAX_ONLINE) return U.titleMsg('This browser can keep ' + MAX_ONLINE + ' riders on a server. Delete one first.');
    if (a.some(c => c.name.toLowerCase() === name.toLowerCase())) return U.titleMsg('You already have a rider by that name here.');
    a.unshift({ name, cls: cur.cls, race: cur.race, side: D.CLASSES[cur.cls].side || cur.side, look: cur.look.slice(), lvl: 1, zone: 'zone' }); saveOnline(a); sel = 0;
  } else {
    const a = opts.loadChars(); if (a.filter(Boolean).length >= MAX_SOLO) return U.titleMsg('Six riders is the limit. Delete one first.');
    if (a.some(c => c && String(c.name).toLowerCase() === name.toLowerCase())) return U.titleMsg('You already have a rider by that name.');
    const w = new WWS.World(); const ch = w.newChar(cur.cls, name, cur.race, cur.side, cur.look.slice()); a.push(ch); opts.saveChars(a);
    sel = roster().findIndex(c => c.slot === a.length - 1);
  }
  $('#cname').value = '';
  go('select');
}

// ---------------- dialogs ----------------
function modal(html, buttons) {
  const m = $('#fmodal'), box = $('.fbox', m); box.innerHTML = html;
  const row = el('div', 'mbtns');
  for (const [label, fn, cls] of buttons) { const b = el('button', 'fbtn' + (cls ? ' ' + cls : ''), label); b.onclick = () => { click(); if (!fn || fn() !== false) m.classList.remove('on'); }; row.append(b); }
  box.append(row); m.classList.add('on');
  const inp = $('input,select', box); if (inp) inp.focus();
}
const modalOpen = () => $('#fmodal').classList.contains('on');
function realmDialog() {
  const r = realm();
  modal(`<h2>Choose a Realm</h2>
    <label class="realmopt"><input type="radio" name="rlm" value="solo" ${r === 'solo' ? 'checked' : ''}> <b>Hired Guns</b><span class="dim"> Ride alone with hired guns. Riders are saved in this browser.</span></label>
    <label class="realmopt"><input type="radio" name="rlm" value="online" ${r === 'online' ? 'checked' : ''}> <b>Online</b><span class="dim"> Ride with other people on a server (see DEPLOY.md).</span></label>
    <input id="server" placeholder="wss://your-server" value="${esc(serverUrl())}">`,
  [['Cancel', null, 'ghost'], ['Choose', () => {
    const v = ($('input[name=rlm]:checked') || {}).value || 'solo', url = $('#server').value.trim();
    if (v === 'online' && !/^wss?:\/\/\S+$/.test(url)) { $('#server').classList.add('bad'); return false; }
    LS.set('sundown.realm', v); if (url) LS.set('sundown.server', url); sel = 0; go(screen);
  }]]);
}
function settingsDialog() {
  const online = realm() === 'online', user = LS.get('sundown.user') || '';
  modal(`<h2>Settings</h2><label>Graphics <select id="tpreset"><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></label>
    <label><input type="checkbox" id="tfps"> Show frame rate (F3)</label>
    ${online ? `<h3>Account</h3>${user ? `<p>Signed in as <b>${esc(user)}</b>.</p><div class="keyrow"><button class="fbtn ghost" id="tkpass">Change password</button><button class="fbtn ghost" id="tkout">Sign out</button></div>` : `<p class="dim small">Not signed in.</p><div class="keyrow"><button class="fbtn ghost" id="tkin">Sign in</button></div>`}
    <p class="dim small"><a href="terms.html" target="_blank" rel="noopener">Terms of Service and Code of Conduct</a></p>` : ''}
    <p class="dim small" id="tkmsg"></p><p class="dim small">Everything else is in the game menu (Esc).</p>`, [['Done', null]]);
  const km = $('#tkmsg');
  if ($('#tkin')) $('#tkin').onclick = () => accountDialog('signin');
  if ($('#tkpass')) $('#tkpass').onclick = () => passwordDialog();
  if ($('#tkout')) $('#tkout').onclick = () => { authCall({ c: 'logout', token: LS.get('sundown.token') || '' }, () => { }); signOut(); km.textContent = 'Signed out.'; $('#fmodal').classList.remove('on'); go(screen); };
  const ps = $('#tpreset'); ps.value = GFX.presetName; ps.onchange = () => { GFX.setPreset(ps.value); LS.set('sundown.preset', ps.value); };
  const f = $('#tfps'); f.checked = LS.get('sundown.fps') === '1'; f.onchange = () => LS.set('sundown.fps', f.checked ? '1' : '0');
}
// ---------------- 0.70.3: accounts (username and password), the Terms, bans and appeals ----------------
const TOS = '2026-12-25';
const signedIn = () => !!LS.get('sundown.user') && /^[a-f0-9]{48}$/.test(LS.get('sundown.token') || '');
function signOut() { LS.set('sundown.user', ''); LS.set('sundown.token', ''); saveOnline([]); }
// one message to the server before riding, one answer back
function authCall(msg, done) {
  const url = serverUrl(); if (!/^wss?:\/\//.test(url)) return done({ t: 'err', txt: 'Pick a server under Change Realm first.' });
  let ws, got = false; try { ws = new WebSocket(wsUrl(url)); } catch (e) { return done({ t: 'err', txt: 'That server address is not valid.' }); }
  const t = setTimeout(() => { try { ws.close(); } catch (e) { } if (!got) { got = true; done({ t: 'err', txt: 'The server did not answer. Try again.' }); } }, 15000);
  ws.onopen = () => ws.send(JSON.stringify(msg));
  ws.onmessage = (ev) => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; } if (got) return; got = true; clearTimeout(t); done(m); };
  ws.onerror = () => { }; ws.onclose = () => { if (!got) { got = true; clearTimeout(t); done({ t: 'err', txt: 'Could not reach the server.' }); } };
}
function signedInWith(m, then) {
  LS.set('sundown.token', m.token); LS.set('sundown.user', m.user);
  const list = (m.list || []).filter(c => c && typeof c.name === 'string' && D.CLASSES[c.cls]).map(c => ({ name: c.name, cls: c.cls, race: c.race, side: c.side, lvl: c.lvl, look: c.look, zone: c.zone }));
  saveOnline(list); sel = 0;
  if (m.banned) return banDialog(m.banned, m.appeal);
  $('#fmodal').classList.remove('on'); U.titleMsg('Signed in as ' + m.user + '.');
  if (then) then(); else go(screen === 'start' ? 'select' : screen);
}
function accountDialog(mode, then, note) {
  const up = mode === 'signup';
  modal(`<h2>${up ? 'Create an account' : 'Sign in to ride online'}</h2>
    ${note ? `<p class="dim small">${esc(note)}</p>` : ''}
    <label>Username <input id="acu" maxlength="20" autocomplete="username" spellcheck="false" value="${esc(LS.get('sundown.lastUser') || '')}"></label>
    <label>Password <input id="acp" type="password" maxlength="128" autocomplete="${up ? 'new-password' : 'current-password'}"></label>
    ${up ? `<label>Password again <input id="acp2" type="password" maxlength="128" autocomplete="new-password"></label>
    <p class="dim small">Usernames are 3 to 20 letters or digits. Use a password of 8 or more characters that you don't use anywhere else.</p>
    <label class="agree"><input type="checkbox" id="actos"> I am 13 or older, and I have read and agree to the <a href="terms.html" target="_blank" rel="noopener">Terms of Service and Code of Conduct</a>.</label>` : ''}
    <p class="tmsg on" id="acmsg"></p>
    <p class="dim small">${up ? 'Already have an account? <a href="#" id="acswap">Sign in</a>' : 'New here? <a href="#" id="acswap">Create an account</a>'}</p>`,
  [['Cancel', null, 'ghost'], [up ? 'Create account' : 'Sign in', () => {
    const user = $('#acu').value.trim(), pass = $('#acp').value, msg = $('#acmsg');
    if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{2,19}$/.test(user)) { msg.textContent = 'Usernames are 3 to 20 letters, digits, dots, dashes or underscores.'; return false; }
    if (pass.length < (up ? 8 : 1)) { msg.textContent = up ? 'Passwords need at least 8 characters.' : 'Type your password.'; return false; }
    if (up && pass !== $('#acp2').value) { msg.textContent = 'The two passwords don\'t match.'; return false; }
    if (up && !$('#actos').checked) { msg.textContent = 'Please read and agree to the Terms of Service first.'; return false; }
    msg.textContent = up ? 'Creating your account...' : 'Signing in...'; LS.set('sundown.lastUser', user);
    const req = up ? { c: 'register', user, pass, agree: true, tos: TOS, legacyToken: LS.get('sundown.token') || '' } : { c: 'login', user, pass };
    authCall(req, (m) => {
      if (m.t === 'auth') return signedInWith(m, then);
      if (m.needTos) return tosDialog(user, pass, then);
      msg.textContent = m.txt || 'Something went wrong. Try again.';
    });
    return false;
  }]]);
  $('#acswap').onclick = (e) => { e.preventDefault(); accountDialog(up ? 'signin' : 'signup', then); };
}
// the Terms changed since this player last agreed
function tosDialog(user, pass, then) {
  modal(`<h2>Updated Terms</h2><p>The Terms of Service and Code of Conduct have changed since you last agreed.</p>
    <label class="agree"><input type="checkbox" id="actos"> I have read and agree to the <a href="terms.html" target="_blank" rel="noopener">updated Terms of Service and Code of Conduct</a>.</label><p class="tmsg on" id="acmsg"></p>`,
  [['Cancel', null, 'ghost'], ['Agree and sign in', () => {
    if (!$('#actos').checked) { $('#acmsg').textContent = 'Please tick the box to go on.'; return false; }
    authCall({ c: 'login', user, pass, agree: true, tos: TOS }, (m) => { if (m.t === 'auth') signedInWith(m, then); else $('#acmsg').textContent = m.txt || 'Something went wrong.'; });
    return false;
  }]]);
}
function passwordDialog() {
  modal(`<h2>Change password</h2>
    <label>Current password <input id="pw0" type="password" maxlength="128" autocomplete="current-password"></label>
    <label>New password <input id="pw1" type="password" maxlength="128" autocomplete="new-password"></label>
    <label>New password again <input id="pw2" type="password" maxlength="128" autocomplete="new-password"></label>
    <p class="dim small">Changing it signs you out everywhere else.</p><p class="tmsg on" id="acmsg"></p>`,
  [['Cancel', null, 'ghost'], ['Change', () => {
    const msg = $('#acmsg'), p1 = $('#pw1').value;
    if (p1.length < 8) { msg.textContent = 'Passwords need at least 8 characters.'; return false; }
    if (p1 !== $('#pw2').value) { msg.textContent = 'The two new passwords don\'t match.'; return false; }
    authCall({ c: 'passwd', token: LS.get('sundown.token') || '', old: $('#pw0').value, pass: p1 }, (m) => { if (m.t === 'auth') { LS.set('sundown.token', m.token); $('#fmodal').classList.remove('on'); U.titleMsg('Password changed.'); } else msg.textContent = m.txt || 'Something went wrong.'; });
    return false;
  }]]);
}
// a banned player sees why, and can appeal once
function banDialog(txt, appeal) {
  const can = appeal === 'can';
  modal(`<h2>Barred from this server</h2><p>${esc(txt)}</p>
    ${can ? `<label>Your appeal <textarea id="apt" maxlength="1200" rows="6" placeholder="Tell the keeper what happened and why the ban should be lifted or shortened. You can appeal once."></textarea></label>` : ''}
    <p class="dim small"><a href="terms.html" target="_blank" rel="noopener">Terms of Service and Code of Conduct</a></p><p class="tmsg on" id="acmsg"></p>`,
  can ? [['Close', null, 'ghost'], ['Send appeal', () => {
    const text = $('#apt').value.trim(), msg = $('#acmsg');
    if (text.length < 20) { msg.textContent = 'Tell the keeper a little more (at least 20 characters).'; return false; }
    authCall({ c: 'appeal', token: LS.get('sundown.token') || '', text }, (m) => { msg.textContent = m.txt || (m.t === 'appealed' ? 'Sent.' : 'Something went wrong.'); if (m.t === 'appealed') { const b = $('.mbtns .fbtn:last-child'); if (b) b.disabled = true; } });
    return false;
  }]] : [['Close', null]]);
}
U.needSignIn = (txt) => { if (realm() === 'online') { signOut(); accountDialog('signin', null, txt); } };
U.showBan = (txt, appeal) => banDialog(txt, appeal);
// 0.70.2: ask the server which riders belong to a key, and add them to this browser's list
function fetchRoster(token, done) {
  const url = serverUrl(); if (!/^wss?:\/\//.test(url)) return done(null);
  let ws, got = false; try { ws = new WebSocket(wsUrl(url)); } catch (e) { return done(null); }
  const t = setTimeout(() => { try { ws.close(); } catch (e) { } if (!got) { got = true; done(null); } }, 8000);
  ws.onopen = () => ws.send(JSON.stringify({ c: 'roster', token }));
  ws.onmessage = (ev) => {
    let m; try { m = JSON.parse(ev.data); } catch (e) { return; } if (m.t !== 'roster' || !Array.isArray(m.list)) return;
    const a = onlineList();
    for (const c of m.list) if (c && typeof c.name === 'string' && D.CLASSES[c.cls] && !a.some(x => x.name === c.name)) a.push({ name: c.name, cls: c.cls, race: c.race, side: c.side, lvl: c.lvl, look: c.look, zone: c.zone });
    saveOnline(a); got = true; clearTimeout(t); done(m.list); if (screen === 'select') renderSelect();
  };
  ws.onerror = () => { }; ws.onclose = () => { if (!got) { got = true; clearTimeout(t); done(null); } };
}
function delDialog() {
  const ch = roster()[sel]; if (!ch) return;
  modal(`<h2>Delete ${esc(ch.name)}?</h2><p>${realm() === 'online' ? 'This forgets the rider in this browser. The server keeps them, and you can add them back by creating a rider with the same name.' : 'This rider and everything they carry are gone for good.'}</p>`,
    [['Keep', null, 'ghost'], ['Delete', () => {
      if (realm() === 'online') saveOnline(onlineList().filter(c => c.name !== ch.name));
      else { const a = opts.loadChars(); a.splice(ch.slot, 1); opts.saveChars(a); }
      sel = Math.max(0, sel - 1); renderSelect();
    }, 'danger']]);
}

// keys: Enter, Escape, arrows
addEventListener('keydown', (e) => {
  const t = $('#title'); if (!t || t.style.display === 'none' || !opts) return;
  if (modalOpen()) { if (e.key === 'Escape') $('#fmodal').classList.remove('on'); if (e.key === 'Enter') { const b = $('#fmodal .mbtns .fbtn:last-child'); if (b) b.click(); } return; }
  if (document.activeElement && document.activeElement.id === 'cname' && e.key !== 'Enter' && e.key !== 'Escape') return;
  if (screen === 'start' && e.key === 'Enter') { e.preventDefault(); click(); go('select'); }
  else if (screen === 'select') {
    const n = roster().length;
    if (e.key === 'Enter') { e.preventDefault(); if (n) enter(); else go('create'); }
    else if (e.key === 'Escape') go('start');
    else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && n) { sel = (sel + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; renderSelect(); e.preventDefault(); }
  } else if (screen === 'create') { if (e.key === 'Enter') { e.preventDefault(); if (cur.step === 'look') accept(); else { cur.step = 'look'; renderCreate(); } } else if (e.key === 'Escape') { if (cur.step === 'look') { cur.step = 'pick'; renderCreate(); } else go('select'); } }
});

// remember how online riders looked when last seen
setInterval(() => {
  if (typeof C === 'undefined' || C.mode !== 'online' || !C.me) return;
  const a = onlineList(), i = a.findIndex(c => c.name === C.me.n); if (i < 0) return;
  const z = C.me.map === 'basin' ? 'basin' : 'zone';
  if (a[i].lvl !== C.me.l || a[i].zone !== z) { a[i].lvl = C.me.l; a[i].zone = z; saveOnline(a); }
}, 5000);

// ---------------- the live backdrop: Saltlick at sundown, and the chosen rider by the chuckwagon ----------------
const SPOT = { x: -43.5, z: 97.5 };
const view = {
  model: null, key: '', st: {}, spin: 0, t: 0, ready: false,
  show(info) {
    const key = info ? info.cls + '/' + info.race + '/' + (info.look || []).join('.') + '/' + (info.eq ? Object.values(info.eq).map(x => x && (x.cid || x.n)).join('.') : '') : '';
    if (key === this.key) return; this.clear(); this.key = key; if (!info) return; this.info = info;
    const lk = info.look || D.defaultLook(hashName(info.name) & 1 ? 'f' : 'm', hashName(info.name) % 5, hashName(info.name));
    const m = GFX.makeModel({ k: 'p', ty: info.cls, ra: info.race, i: 7, n: info.name, lk, gv: startVisuals(info, lk) });
    const y = W.zoneHeight(SPOT.x, SPOT.z); m.position.set(SPOT.x, y, SPOT.z); m.rotation.y = FACE;
    m.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
    GFX.scene.add(m); this.model = m; this.st = {};
  },
  clear() { if (this.model) { GFX.scene.remove(this.model); this.model = null; } this.key = ''; },
};
const hashName = (s) => { let h = 2166136261; for (const c of String(s || 'x')) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
// what a rider wears on the title screen: their own gear (solo) or a new rider's starting clothes for the Calling
const startEq = {};
function startVisuals(info, lk) {
  if (!D.gearVisuals) return {};
  let eq = info.eq;
  if (!eq) { const k = info.cls + '/' + info.race + '/' + info.side; if (!startEq[k]) { try { startEq[k] = new WWS.World().newChar(info.cls, 'Preview', D.raceKey(info.race), info.side || 'union', lk).eq; } catch (e) { startEq[k] = {}; } } eq = startEq[k]; }
  return D.gearVisuals({ cls: info.cls, eq, look: lk });
}
// the rider faces the camera, which stands on the sunset side
const CAMDIR = new T.Vector3(-0.62, 0, -0.78).normalize(); const FACE = Math.atan2(CAMDIR.x, CAMDIR.z);
const camPos = new T.Vector3(), look = new T.Vector3(), focus = new T.Vector3();
U.titleFrame = function (dt) {
  if (!view.ready) { if (GFX.setMap) GFX.setMap('zone'); view.ready = true; }
  view.t += dt;
  GFX.dayT = 0.72; GFX.updateSky(0, focus.set(SPOT.x, 0, SPOT.z), 'zone', 0); GFX.dayT = 0.72;
  const gy = W.zoneHeight(SPOT.x, SPOT.z);
  if (screen === 'start') {
    const a = view.t * 0.035 + 2.2, R = 78;
    camPos.set(Math.cos(a) * R, 26 + Math.sin(view.t * 0.05) * 3, 104 + Math.sin(a) * R); look.set(0, 5, 104);
    if (view.model) view.model.visible = false;
  } else {
    if (view.model && view.model.userData.humanWait && GFX.humanReady && GFX.humanReady('m') && GFX.humanReady('f')) { const inf = view.info; view.clear(); view.show(inf); }
    if (view.model) { view.model.visible = true; view.model.rotation.y = FACE + view.spin + (screen === 'create' ? Math.sin(view.t * 0.4) * 0.15 : 0); GFX.animate(view.model, view.st, dt); }
    const d = screen === 'create' ? 5.6 : 6.4, side = innerWidth < 760 ? 0 : 0.9;
    camPos.set(SPOT.x + CAMDIR.x * d - CAMDIR.z * side, gy + 2.2, SPOT.z + CAMDIR.z * d + CAMDIR.x * side);
    look.set(SPOT.x - CAMDIR.z * side * 0.6, gy + 1.35, SPOT.z + CAMDIR.x * side * 0.6);
  }
  GFX.cam.position.lerp(camPos, screen === 'start' ? 1 : Math.min(1, dt * 4)); GFX.cam.lookAt(look);
  if (GFX.updateFx) GFX.updateFx(dt);
  if (GFX.detailScan) GFX.detailScan();
  GFX.r.render(GFX.scene, GFX.cam);
};

// ---------------- entry points (main.js calls UI.init) ----------------
U.init = function (o) {
  opts = o;
  if (!$('#scr-start')) build();
  if (o.loadChars) go(screen === 'start' && !$('#scr-start.on') ? 'start' : screen);
};
// 0.70.2: after a reconnect, ride straight back in with the same rider
U.autoEnter = function (name) {
  if (realm() !== 'online') return false;
  const i = roster().findIndex(c => c.name === name); if (i < 0) return false;
  sel = i; go('select'); enter(); return true;
};
U.leaveTitle = function () { view.clear(); GFX.dayT = 0.66; };
})();
