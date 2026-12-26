// 0.70.3 the keeper's desk: open cases with the AI's suggestion and the chat around them, one-click decisions,
// riders online, bans and a message to everyone. Every call carries the keeper key in a header; nothing is
// stored outside this browser tab.
(function () {
'use strict';
const $ = (s, r) => (r || document).querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
let key = sessionStorage.getItem('keeperKey') || '', tab = 'open', timer = 0;
const LABEL = { no_action: 'No action', warn: 'Warn', mute: 'Quiet (mute)', temp_ban: 'Ban for a time', perm_ban: 'Ban for good', lift_ban: 'Lift the ban', shorten_ban: 'Shorten the ban', keep_ban: 'Keep the ban' };
async function call(what, body) {
  const r = await fetch('/admin/' + what, { method: body ? 'POST' : 'GET', headers: Object.assign({ 'X-Admin-Key': key }, body ? { 'Content-Type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined, cache: 'no-store' });
  let j = {}; try { j = await r.json(); } catch (e) { }
  if (!r.ok) throw new Error(j.error || ('error ' + r.status));
  return j;
}
async function signIn() {
  key = $('#key').value.trim() || key;
  try { const s = await call('status'); sessionStorage.setItem('keeperKey', key); $('#login').hidden = true; $('#desk').hidden = false; showStatus(s); render(); clearInterval(timer); timer = setInterval(refresh, 15000); }
  catch (e) { $('#lmsg').textContent = e.message === 'wrong key' ? 'That key is wrong.' : e.message; }
}
function showStatus(s) { $('#status').textContent = 'Version ' + s.version + ' · ' + s.riders + ' riding · ' + s.accounts + ' accounts · AI review ' + (s.ai ? 'on (' + s.ai + ')' : 'off'); $('#nopen').textContent = s.openCases ? '(' + s.openCases + ')' : ''; }
async function refresh() { try { showStatus(await call('status')); if (tab === 'open' && !document.activeElement.closest('.decide')) render(); } catch (e) { } }
function chatBox(c) {
  const box = el('div', 'chat'); const subj = (c.subject && c.subject.rider || '').toLowerCase();
  if (!c.context || !c.context.length) { box.textContent = '(no chat kept for this case)'; return box; }
  for (const l of c.context) { const d = el('div', l.k === 'refused' ? 'refused' : (l.from.toLowerCase() === subj ? 'subj' : ''), l.at + '  ' + l.from + (l.to ? ' → ' + l.to : '') + (l.k && l.k !== 'say' ? ' [' + l.k + ']' : '') + ': ' + l.txt); box.append(d); }
  return box;
}
function aiBox(c) {
  const box = el('div', 'ai');
  if (!c.ai) { box.append(el('span', 'dim', 'No AI review for this case.')); }
  else if (c.ai.pending) box.append(el('span', 'dim', 'The AI is reviewing this case...'));
  else if (c.ai.error) box.append(el('span', 'err', c.ai.error));
  else {
    const top = el('div'); top.append(el('b', null, 'AI suggests: ' + LABEL[c.ai.recommendation] + (c.ai.recommendation === 'mute' ? ' ' + c.ai.mute_minutes + ' min' : '') + (/ban/.test(c.ai.recommendation) && c.ai.ban_hours ? ' ' + c.ai.ban_hours + ' h' : '')), el('span', 'dim', '  · confidence ' + c.ai.confidence + (c.ai.rules_broken.length ? ' · ' + c.ai.rules_broken.join(', ') : ' · no rule broken')));
    box.append(top, el('p', null, c.ai.summary), el('p', 'dim', 'Why: ' + c.ai.reasoning));
  }
  return box;
}
function decideBox(c) {
  const f = el('div', 'decide'), row = el('div', 'row');
  const sel = el('select'); const acts = c.type === 'appeal' ? ['lift_ban', 'shorten_ban', 'keep_ban'] : ['no_action', 'warn', 'mute', 'temp_ban', 'perm_ban'];
  for (const a of acts) { const o = el('option', null, LABEL[a]); o.value = a; sel.append(o); }
  const sug = c.ai && !c.ai.pending && !c.ai.error ? c.ai : null; if (sug && acts.includes(sug.recommendation)) sel.value = sug.recommendation;
  const mins = el('input'); mins.type = 'number'; mins.min = 1; mins.max = 1440; mins.value = sug && sug.mute_minutes || 30; mins.title = 'minutes';
  const hrs = el('input'); hrs.type = 'number'; hrs.min = 1; hrs.max = 720; hrs.value = sug && sug.ban_hours || 24; hrs.title = 'hours';
  const ml = el('label', null, ' minutes '), hl = el('label', null, ' hours ');
  const showN = () => { const v = sel.value; mins.hidden = ml.hidden = v !== 'mute'; hrs.hidden = hl.hidden = !(v === 'temp_ban' || v === 'shorten_ban'); };
  sel.addEventListener('change', showN); showN();
  const note = el('textarea'); note.placeholder = 'Note to the player (they see it)'; note.maxLength = 300; note.value = sug && sug.note_to_player || '';
  const apply = el('button', 'primary', 'Decide'), again = el('button', null, 'Ask AI again'), msg = el('span', 'dim');
  apply.addEventListener('click', async () => {
    if (/ban/.test(sel.value) && sel.value !== 'keep_ban' && sel.value !== 'lift_ban' && !confirm(LABEL[sel.value] + ' for ' + (c.subject.rider || c.subject.user) + '?')) return;
    apply.disabled = true; try { await call('decide', { id: c.id, action: sel.value, minutes: +mins.value, hours: +hrs.value, note: note.value }); msg.textContent = 'Done.'; msg.className = 'ok'; setTimeout(render, 600); } catch (e) { msg.textContent = e.message; msg.className = 'err'; apply.disabled = false; }
  });
  again.addEventListener('click', async () => { try { await call('review', { id: c.id }); msg.textContent = 'Asked the AI; refresh in a moment.'; setTimeout(render, 4000); } catch (e) { msg.textContent = e.message; msg.className = 'err'; } });
  row.append(sel, ml, mins, hl, hrs); f.append(row, note, (() => { const r = el('div', 'row'); r.append(apply, again, msg); return r; })());
  return f;
}
function caseCard(c, decided) {
  const d = el('div', 'case'), h = el('h3');
  const t = el('span', 'tag ' + c.type, c.type === 'report' ? 'Report' : c.type === 'strike' ? 'Filter strike' : 'Appeal');
  h.append(t, document.createTextNode((c.subject.rider || '') + (c.subject.user ? ' (account ' + c.subject.user + ')' : '') + (c.reporter ? ' · reported by ' + (c.reporter.rider || c.reporter.user) : '')));
  d.append(h, el('div', 'dim', c.id + ' · ' + c.made.replace('T', ' ').slice(0, 16) + ' UTC' + (c.history && c.history.length ? ' · history: ' + c.history.slice(0, 5).map(x => x.action).join(', ') : '')));
  d.append(el('p', null, (c.type === 'appeal' ? 'Appeal: ' : '') + c.text));
  if (c.ban) d.append(el('p', 'dim', 'Ban: ' + (c.ban.until ? 'until ' + new Date(c.ban.until).toUTCString() : 'for good') + (c.ban.why ? ' · ' + c.ban.why : '')));
  for (const m of c.more || []) d.append(el('p', 'dim', 'Also: ' + (m.reporter ? (m.reporter.rider || m.reporter.user) + ': ' : '') + m.text));
  d.append(chatBox(c), aiBox(c));
  if (decided) d.append(el('p', 'ok', 'Decided ' + c.decision.at.replace('T', ' ').slice(0, 16) + ': ' + LABEL[c.decision.action] + (c.decision.minutes && c.decision.action === 'mute' ? ' ' + c.decision.minutes + ' min' : '') + (c.decision.hours && /ban/.test(c.decision.action) ? ' ' + c.decision.hours + ' h' : '') + (c.decision.note ? ' · "' + c.decision.note + '"' : '') + (c.decision.followedAi ? ' (as the AI suggested)' : '')));
  else d.append(decideBox(c));
  return d;
}
async function render() {
  const v = $('#view'); for (const b of document.querySelectorAll('nav button')) b.classList.toggle('on', b.dataset.tab === tab);
  try {
    if (tab === 'open' || tab === 'decided') {
      const j = await call('cases?status=' + tab); v.replaceChildren();
      if (!j.cases.length) v.append(el('p', 'dim', tab === 'open' ? 'No open cases. The frontier is quiet.' : 'Nothing decided yet.'));
      for (const c of j.cases) v.append(caseCard(c, tab === 'decided'));
    } else if (tab === 'players') {
      const j = await call('players'); v.replaceChildren(); const t = el('table'); t.append((() => { const r = el('tr'); for (const h of ['Rider', 'Account', 'Level', 'Where', '']) r.append(el('th', null, h)); return r; })());
      for (const p of j.riders) {
        const r = el('tr'); r.append(el('td', null, p.name + (p.muted ? ' (quiet)' : '')), el('td', null, p.user || '-'), el('td', null, p.cls + ' ' + p.lvl), el('td', null, p.map));
        const td = el('td'); const btn = (label, fn, cls) => { const b = el('button', cls, label); b.addEventListener('click', async () => { try { await fn(); render(); } catch (e) { alert(e.message); } }); td.append(b, document.createTextNode(' ')); };
        btn('Kick', () => call('kick', { name: p.name })); btn(p.muted ? 'Unquiet' : 'Quiet 30 min', () => call(p.muted ? 'unmute' : 'mute', { name: p.name, minutes: 30 }));
        btn('Ban 24 h', () => confirm('Ban ' + p.name + ' for 24 hours?') && call('ban', { name: p.name, hours: 24 }), 'danger');
        r.append(td); t.append(r);
      }
      v.append(j.riders.length ? t : el('p', 'dim', 'Nobody is riding.'));
    } else if (tab === 'bans') {
      const j = await call('bans'); v.replaceChildren(); const t = el('table'); const seen = new Set();
      for (const [k, b] of Object.entries(j.acct)) { if (seen.has(b.name)) continue; seen.add(b.name); const r = el('tr'); r.append(el('td', null, b.name || k.slice(0, 8)), el('td', null, b.until ? 'until ' + new Date(b.until).toUTCString() : 'for good'), el('td', null, b.why || '')); const td = el('td'), u = el('button', null, 'Unban'); u.addEventListener('click', async () => { if (confirm('Lift the ban on ' + b.name + '?')) { await call('unban', { name: b.name }); render(); } }); td.append(u); r.append(td); t.append(r); }
      v.append(seen.size ? t : el('p', 'dim', 'No bans.'));
    } else if (tab === 'say') {
      v.replaceChildren(); const row = el('div', 'row'), inp = el('input'), b = el('button', 'primary', 'Send'), m = el('span', 'dim'); inp.maxLength = 200; inp.style.flex = '1'; inp.placeholder = 'A [Server] line every rider sees';
      b.addEventListener('click', async () => { if (!inp.value.trim()) return; try { await call('say', { text: inp.value }); m.textContent = 'Sent.'; inp.value = ''; } catch (e) { m.textContent = e.message; } });
      row.append(inp, b, m); v.append(row);
      // no email on accounts yet: the keeper hands out a one-time password
      const h = el('h3', null, 'Reset a forgotten password'), row2 = el('div', 'row'), un = el('input'), rb = el('button', null, 'Reset'), out = el('span', 'dim');
      un.maxLength = 20; un.placeholder = 'Username'; un.autocomplete = 'off';
      rb.addEventListener('click', async () => { const u = un.value.trim(); if (!u || !confirm('Give ' + u + ' a new one-time password? They are signed out everywhere.')) return; try { const j = await call('resetpw', { name: u }); out.textContent = j.user + ': ' + j.temporaryPassword + '  (give it to them privately; they change it in Settings)'; } catch (e) { out.textContent = e.message; } });
      row2.append(un, rb, out); v.append(h, el('p', 'dim', 'Use this only when you are sure who is asking, for example a friend you know.'), row2);
    }
  } catch (e) { v.replaceChildren(el('p', 'err', e.message)); if (e.message === 'wrong key') { $('#desk').hidden = true; $('#login').hidden = false; } }
}
for (const b of document.querySelectorAll('nav button')) b.addEventListener('click', () => { tab = b.dataset.tab; render(); });
$('#go').addEventListener('click', signIn); $('#key').addEventListener('keydown', (e) => { if (e.key === 'Enter') signIn(); });
if (key) signIn();
})();
