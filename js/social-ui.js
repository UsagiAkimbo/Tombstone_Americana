// SUNDOWN REACH - social: chat channels in the log, whispers, the Social window (O: friends, gang, ignore), mail at the Pony Express boxes.
(function () {
'use strict';
const D = WWD, U = UI, esc = U.esc, T = THREE;
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const $ = (s, r) => (r || document).querySelector(s);
U.keyWin = U.keyWin || {}; U.keyWin.o = 'social';
U.keyCmd = U.keyCmd || {};
U.keyCmd['/'] = () => { const ci = $('#chatin'); if (!ci) return; setTimeout(() => { ci.focus(); if (!ci.value) ci.value = '/'; }, 0); };
U.microExtra = (U.microExtra || []).concat([['social', 'O', 'Social']]);
U.AURA = U.AURA || {};
const TAG = { yell: 'Yell', general: '1. General', trade: '2. Trade', lfg: '3. Looking for Posse', party: 'Posse', guild: 'Gang', officer: 'Officer' };
const whisperTo = (n) => { const ci = $('#chatin'); if (!ci) return; ci.value = '/w ' + n + ' '; ci.focus(); };
U.whisperTo = whisperTo;

// chat lines: name is clickable to whisper back
function chatLine(ev) {
  const box = $('#log .lines'); if (!box) return;
  const l = el('div', 'l ch-' + ev.k);
  let pre = '';
  if (ev.k === 'whisper') pre = ev.out ? 'To ' : '';
  else if (TAG[ev.k]) pre = '[' + TAG[ev.k] + '] ';
  l.append(document.createTextNode(pre));
  if (ev.n) {
    const nm = el('span', 'chn', '[' + esc(ev.n) + ']'); nm.title = 'Click to whisper'; nm.onclick = () => whisperTo(ev.n);
    l.append(nm, document.createTextNode(ev.k === 'whisper' && !ev.out ? ' whispers: ' : ': '));
  }
  l.append(document.createTextNode(ev.txt));
  box.append(l); while (box.children.length > 80) box.firstChild.remove(); box.scrollTop = box.scrollHeight;
  if (ev.k === 'yell' && ev.s != null && U.bubble) U.bubble(ev.s, ev.txt);
  if (ev.k === 'whisper' && !ev.out) { C.lastWhisper = ev.n; SFX.play('click'); }
}
window.EXTRA_EVENTS = window.EXTRA_EVENTS || {};
EXTRA_EVENTS.chat = chatLine;
EXTRA_EVENTS.ginv = (ev) => {
  U.log(ev.from + ' invites you to ride with the gang ' + ev.g + '.', 'ch-guild');
  const b = el('div', 'win', `<div class="wt">Gang invite</div><div class="wb"><p>${esc(ev.from)} invites you to join <b>${esc(ev.g)}</b>.</p></div>`); b.style.display = 'block'; b.style.top = '34%';
  const y = el('button', 'btn', 'Join'); y.onclick = () => { C.send({ c: 'gaccept' }); b.remove(); };
  const n = el('button', 'btn ghost', 'Decline'); n.onclick = () => b.remove();
  $('.wb', b).append(y, n); $('#wins').append(b); setTimeout(() => b.remove(), 110000);
};
EXTRA_EVENTS.mailbox = () => { U.mailCompose = false; if (U.isOpen('mail')) U.toggle('mail', false); U.toggle('mail', true); };

// ---------------- Social window ----------------
let tab = 'friends';
// windows refresh whenever your state changes; only rebuild when what they show changed, so typing isn't lost
const same = (o, v) => { const sg = JSON.stringify(v); if (o.sig === sg) return true; o.sig = sg; return false; };
const redo = (o) => { o.sig = null; o.refresh(); };
const cls = (c) => (D.CLASSES[c] || {}).name || '';
function person(f, extra) {
  const r = el('div', 'prow' + (f.on ? '' : ' dim'));
  r.innerHTML = `<span><b>${esc(f.n)}</b> ${extra || ''} <span class="small dim">${f.on ? 'Level ' + f.l + ' ' + esc(cls(f.c)) + ' · ' + esc(f.z) : 'offline'}</span></span>`;
  const s = el('span');
  if (f.on) { const w = el('button', 'btn ghost', 'Whisper'); w.onclick = () => whisperTo(f.n); const i = el('button', 'btn ghost', 'Invite'); i.title = 'Invite to your posse'; i.onclick = () => C.send({ c: 'invite', n: f.n }); s.append(w, i); }
  r.append(s); return r;
}
const prevExtra = U.extraWin;
U.extraWin = function (name) {
  if (prevExtra) prevExtra(name);
  if (name === 'social') U.win('social', 'Social', null, (o) => {
    const me = C.me || {};
    if (same(o, [tab, me.friends, me.guild, me.ignore, (me.$ || 0) >= D.GUILD_COST, me.n])) return;
    o.body.innerHTML = '';
    const tabs = el('div', 'tabs');
    for (const [k, n] of [['friends', 'Friends'], ['guild', 'Gang'], ['ignore', 'Ignore']]) { const b = el('button', 'btn' + (tab === k ? '' : ' ghost'), n); b.onclick = () => { tab = k; redo(o); }; tabs.append(b); }
    o.body.append(tabs);
    const add = (ph, cmd, label) => {
      const f = el('div', 'prow'), i = el('input'); i.placeholder = ph; i.maxLength = 24; i.className = 'inp';
      i.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') go(); });
      const go = () => { const v = i.value.trim(); if (v) { C.send(Object.assign({ n: v }, cmd)); i.value = ''; } };
      const b = el('button', 'btn', label); b.onclick = go; f.append(i, b); return f;
    };
    if (tab === 'friends') {
      const list = (me.friends || []).slice().sort((a, b) => (b.on | 0) - (a.on | 0) || a.n.localeCompare(b.n));
      o.body.append(el('div', 'small dim', list.filter(f => f.on).length + ' of ' + list.length + ' friends riding.'));
      for (const f of list) { const r = person(f); const x = el('button', 'btn ghost', '✕'); x.title = 'Remove friend'; x.onclick = () => C.send({ c: 'friendDel', n: f.n }); r.lastChild.append(x); o.body.append(r); }
      o.body.append(add('Rider name', { c: 'friendAdd' }, 'Add friend'));
    } else if (tab === 'ignore') {
      o.body.append(el('div', 'small dim', 'You won\'t see chat, whispers or invites from these riders.'));
      for (const n of me.ignore || []) { const r = el('div', 'prow', '<span>' + esc(n) + '</span>'); const x = el('button', 'btn ghost', 'Unignore'); x.onclick = () => C.send({ c: 'ignoreDel', n }); r.append(x); o.body.append(r); }
      o.body.append(add('Rider name', { c: 'ignoreAdd' }, 'Ignore'));
    } else {
      const g = me.guild;
      if (!g) {
        o.body.append(el('p', 'small', 'You don\'t ride with a gang. Found one for ' + D.money(D.GUILD_COST) + ', or ask a gang boss to invite you.'));
        const f = add('Gang name', { c: 'gcreate' }, 'Found ' + D.money(D.GUILD_COST)); $('button', f).disabled = (me.$ || 0) < D.GUILD_COST; o.body.append(f);
      } else {
        o.body.append(el('div', 'prow', `<b>${esc(g.n)}</b><span class="small dim">You are ${D.GUILD_RANKS[g.r]}</span>`));
        o.body.append(el('div', 'small g', g.motd ? 'Message of the day: ' + esc(g.motd) : '<span class="dim">No message of the day.</span>'));
        const on = g.m.filter(m => m.on).length; o.body.append(el('div', 'small dim', on + ' of ' + g.m.length + ' riding. /g talks to the gang.'));
        const list = g.m.slice().sort((a, b) => (b.on | 0) - (a.on | 0) || a.r - b.r || a.n.localeCompare(b.n));
        for (const m of list) {
          const r = person(m, '<span class="small">' + D.GUILD_RANKS[m.r] + '</span>');
          if (m.n !== me.n) {
            if (g.r === 0) { const up = el('button', 'btn ghost', m.r === 1 ? 'Make boss' : '▲'); up.title = 'Promote'; up.onclick = () => C.send({ c: 'grank', n: m.n, up: 1 }); const dn = el('button', 'btn ghost', '▼'); dn.title = 'Demote'; dn.disabled = m.r >= 2; dn.onclick = () => C.send({ c: 'grank', n: m.n, up: 0 }); r.lastChild.append(up, dn); }
            if (g.r <= 1 && m.r > g.r) { const k = el('button', 'btn ghost', 'Remove'); let armed = false; k.onclick = () => { if (!armed) { armed = true; k.textContent = 'Sure?'; return; } C.send({ c: 'gkick', n: m.n }); }; r.lastChild.append(k); }
          }
          o.body.append(r);
        }
        if (g.r <= 1) { o.body.append(add('Invite rider by name', { c: 'ginvite' }, 'Invite')); const mo = add('New message of the day', { c: 'gmotd' }, 'Set'); const mi = $('input', mo); mi.maxLength = 140; $('button', mo).onclick = () => { C.send({ c: 'gmotd', txt: mi.value.trim() }); mi.value = ''; }; mi.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') $('button', mo).click(); }; o.body.append(mo); }
        // 0.60 the gang's colors and its bandana (the tabard slot)
        const gc = D.GANG_COLORS[(g.col | 0) % D.GANG_COLORS.length], cr = el('div', 'prow small gangcol', `<span>Colors: <b>${esc(gc[0])}</b></span>`);
        if (g.r === 0) { const pal = el('div', 'gpal'); D.GANG_COLORS.forEach((c, i) => { const b = el('button', 'gsw' + (i === (g.col | 0) ? ' on' : '')); b.title = c[0]; b.style.background = `linear-gradient(135deg, ${c[1]} 60%, ${c[2]} 60%)`; b.onclick = () => C.send({ c: 'gcolors', i }); pal.append(b); }); cr.append(pal); }
        const bb = el('button', 'btn', 'Buy gang bandana ' + D.money(D.GANG_BANDANA_COST || 25)); bb.disabled = (me.$ || 0) < (D.GANG_BANDANA_COST || 25); bb.onclick = () => C.send({ c: 'gbandana' }); cr.append(bb);
        o.body.append(cr);
        const lv = el('button', 'btn ghost', 'Leave gang'); let armed = false; lv.onclick = () => { if (!armed) { armed = true; lv.textContent = 'Click again to leave'; return; } C.send({ c: 'gleave' }); }; o.body.append(lv);
      }
    }
  }, 420);
  if (name === 'mail') U.win('mail', 'Pony Express', null, (o) => {
    const me = C.me || {};
    if (same(o, [!!me.mail, U.mailCompose ? 'c' : (me.mail || []).map(l => [l.id, l.money, !!l.item, l.read]), U.mailCompose && (me.bags || []).map(i => i && i.n)])) return;
    o.body.innerHTML = '';
    if (!me.mail) { o.body.append(el('p', 'dim', 'Walk up to a mailbox to read and send letters.')); return; }
    const tabs = el('div', 'tabs');
    const ib = el('button', 'btn' + (U.mailCompose ? ' ghost' : ''), 'Inbox (' + me.mail.length + ')'); ib.onclick = () => { U.mailCompose = false; redo(o); };
    const cb = el('button', 'btn' + (U.mailCompose ? '' : ' ghost'), 'Send a letter'); cb.onclick = () => { U.mailCompose = true; redo(o); };
    tabs.append(ib, cb); o.body.append(tabs);
    if (!U.mailCompose) {
      if (!me.mail.length) o.body.append(el('p', 'dim', 'No letters.'));
      for (const L of me.mail.slice().reverse()) {
        const r = el('div', 'rec' + (L.read ? '' : ' unread'));
        r.innerHTML = `<div class="prow"><b>${esc(L.sub)}</b><span class="small dim">from ${esc(L.from)}</span></div>` + (L.body ? `<div class="small mailbody">${esc(L.body)}</div>` : '');
        const row = el('div', 'prow');
        const att = [];
        if (L.money) att.push(D.money(L.money));
        if (L.item) { const s = el('span', 'small', esc(L.item.n)); s.style.color = (D.RARITY[L.item.q] || {}).c || '#fff'; s.onmouseenter = (e) => U.tip(U.itemTip(L.item), e); s.onmouseleave = () => U.tip(null); row.append(s); }
        if (att.length) row.prepend(el('span', 'small g', att.join(' ')));
        const bs = el('span');
        if (L.money || L.item) { const t = el('button', 'btn', 'Take'); t.onclick = () => C.send({ c: 'mailTake', id: L.id }); bs.append(t); }
        else { const d = el('button', 'btn ghost', 'Delete'); d.onclick = () => C.send({ c: 'mailDel', id: L.id }); bs.append(d); }
        const rp = el('button', 'btn ghost', 'Reply'); rp.onclick = () => { U.mailCompose = { to: L.from, sub: /^re: /i.test(L.sub) ? L.sub : 'Re: ' + L.sub }; redo(o); };
        bs.append(rp); row.append(bs); r.append(row);
        if (!L.read) r.onmouseenter = () => { if (!L.read) { L.read = 1; C.send({ c: 'mailRead', id: L.id }); } };
        o.body.append(r);
      }
    } else {
      const pre = typeof U.mailCompose === 'object' ? U.mailCompose : {};
      const f = el('div', 'mailform');
      f.innerHTML = `<input class="inp" data-k="to" maxlength="16" placeholder="To (rider name)"><input class="inp" data-k="sub" maxlength="60" placeholder="Subject"><textarea class="inp" data-k="body" maxlength="500" rows="4" placeholder="Letter"></textarea>
        <div class="prow"><span class="small">Send money $ <input class="inp" data-k="money" type="number" min="0" step="0.01" style="width:70px"></span><select class="inp" data-k="item"><option value="-1">No item</option></select></div>
        <div class="small dim">Postage ${D.money(D.POSTAGE)}. One item per letter.</div>`;
      $('[data-k=to]', f).value = pre.to || ''; $('[data-k=sub]', f).value = pre.sub || '';
      (me.bags || []).forEach((it, i) => { if (it && !it.bound) { const op = el('option', null, esc(it.n) + (it.c > 1 ? ' x' + it.c : '')); op.value = i; $('select', f).append(op); } });
      f.querySelectorAll('input,textarea,select').forEach(i => i.addEventListener('keydown', (e) => e.stopPropagation()));
      const send = el('button', 'btn', 'Send');
      send.onclick = () => {
        const g = (k) => $('[data-k=' + k + ']', f).value;
        const money = Math.max(0, Math.round((parseFloat(g('money')) || 0) * 100));
        C.send({ c: 'mailSend', to: g('to').trim(), sub: g('sub').trim(), body: g('body').trim(), money, i: +g('item') });
        U.mailCompose = false; redo(o);
      };
      f.append(send); o.body.append(f);
    }
  }, 400);
};
const baseFrame = U.frame;
U.frame = function (dt) {
  baseFrame(dt);
  const me = C.me; if (!me) return;
  if (me.mail) U._mailSeen = true; else if (U._mailSeen) { U._mailSeen = false; if (U.isOpen('mail')) U.toggle('mail', false); }
  const n = me.mailN | 0;
  if (n !== U._mailN) { U._mailN = n; let b = $('#mailflag'); if (!b) { b = el('div', null, '✉'); b.id = 'mailflag'; b.title = 'You have mail. Visit a mailbox.'; document.body.append(b); } b.style.display = n ? 'block' : 'none'; b.title = n + ' unread letter' + (n > 1 ? 's' : '') + '. Visit a mailbox.'; }
};

// mailbox model: a Pony Express post box on a braced timber, round lid, brass bands, red flag
let box = null;
function mailGeo() {
  const k = GFX.propKit(), wood = 0x8a5a30, dark = 0x5a3a20, blue = 0x3a6a9a, deep = 0x28486c, brass = 0xe0ac48, red = 0xd03020, paper = 0xf4e8c8;
  k.box(wood, 0.17, 1.12, 0.17, [0, 0.55, 0], [0, 0.04, 0.012], 0.025);
  k.stick(dark, [0, 0.62, 0.06], [0, 1.03, 0.34], 0.055, 0.055, 4); k.stick(dark, [0, 0.62, -0.06], [0, 1.03, -0.3], 0.055, 0.055, 4);
  k.box(dark, 0.44, 0.09, 0.84, [0, 1.08, 0]);
  for (const [x, z, s] of [[0.15, 0.08, 0.13], [-0.14, 0.1, 0.11], [0.02, -0.16, 0.12], [-0.12, -0.08, 0.08]]) k.rock(0x94826a, s, [x, s * 0.5, z], [1, 0.75, 1], 0.05, x * 20);
  k.box(blue, 0.52, 0.29, 0.76, [0, 1.265, 0]);
  k.add(new THREE.CylinderGeometry(0.26, 0.26, 0.76, 10, 1, false, 0, Math.PI), blue, [0, 1.41, 0], [Math.PI / 2, Math.PI / 2, 0]);
  for (const z of [-0.33, 0.33]) {
    k.box(brass, 0.54, 0.29, 0.055, [0, 1.265, z]);
    k.add(new THREE.CylinderGeometry(0.272, 0.272, 0.055, 10, 1, true, 0, Math.PI), brass, [0, 1.41, z], [Math.PI / 2, Math.PI / 2, 0]);
  }
  k.box(deep, 0.42, 0.34, 0.035, [0, 1.31, 0.39]);
  k.box(0x14100c, 0.24, 0.04, 0.02, [0, 1.43, 0.412]);
  k.box(paper, 0.2, 0.14, 0.016, [0.02, 1.47, 0.43], [0.35, 0, -0.12]); k.nug(red, 0.028, [0.02, 1.47, 0.447], null, [1, 1, 0.4]);
  k.add(new THREE.TorusGeometry(0.075, 0.022, 4, 8, Math.PI * 1.5), brass, [0, 1.27, 0.415], [0, 0, -Math.PI / 4]);   // horseshoe
  k.box(dark, 0.04, 0.42, 0.045, [0.292, 1.46, 0.08]); k.box(red, 0.035, 0.15, 0.22, [0.3, 1.6, 0.17]); k.box(red, 0.035, 0.07, 0.07, [0.3, 1.56, 0.31]);
  k.nug(brass, 0.045, [0.305, 1.29, 0.08]); k.nug(brass, 0.05, [0, 1.7, 0.39]);
  return k.geometry({ grad: 0.4 }).scale(1, 0.93, 1);
}
const baseModel = GFX.makeModel;
GFX.makeModel = function (info) {
  if (info.k !== 'o' || info.ty !== 'mailbox') return baseModel(info);
  const g = new T.Group(); g.add(GFX.propMesh(box || (box = mailGeo())));
  g.userData.h = 1.6; g.userData.obj = true; g.userData.spin = 0;
  return g;
};
const prevMap = U.mapExtra;
U.mapExtra = function (x, k) { if (prevMap) prevMap(x, k); };
})();
