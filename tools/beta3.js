// 0.70.3 accounts, chat filter, Terms, cases, AI review and appeals (node): the real server with a stand-in for the
// Anthropic API (when the @anthropic-ai/sdk package can be found, e.g. NODE_PATH=<folder with node_modules>).
const base = require('path').resolve(process.argv[2] || '.');   // a relative path works too (npm test passes .)
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), http = require('http');
const S = require(base + '/shared/sim.js');
for (const f of fs.readFileSync(base + '/server/server.js', 'utf8').match(/require\('\.\.\/shared\/([a-z0-9-]+)\.js'\)/g).map(s => s.match(/shared\/([a-z0-9-]+)/)[1])) require(base + '/shared/' + f + '.js');
const { D } = S;
let failed = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) failed++; };
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const KEY = 'test-keeper-key-0123456789', TOS = '2026-12-25';

// ---- the chat filter on its own ----
{
  const F = (t) => D.chatFilter(t);
  const links = ['visit mysite.com', 'www.example.org', 'https://x.y', 'h t t p s : / / evil', 'go to my site dot com', 'site (dot) net', 'discord.gg/abc', 'join discord gg', 'bit.ly/xyz', 't.me/somebody', 'ip 192.168.1.20', 'еxample.com', 'ｅｘａｍｐｌｅ．ｃｏｍ', 'g o o g l e . c o m', 'my youtube channel', 'add me on snapchat', '[click](http)', 'free gold at goldseller . net'];
  const bad = links.filter(t => F(t).ok); ok(!bad.length, 'links of every kind are refused (' + links.length + ' tried' + (bad.length ? '; got through: ' + bad.join(' | ') : '') + ')');
  const fine = ['see you at 5 p.m. at the saloon', 'I am done. me too', 'gg all, nice raid', 'lvl.5 warden here', 'e.g. the coon in the bayou', 'Cpt. Morgan rides at 7.30', 'the Assassin deck is classic', 'grapes, cocktails and Scunthorpe', 'shoot the hell out of that wolf', 'damn that ogre hits hard'];
  const blocked = fine.filter(t => !F(t).ok || F(t).txt !== t); ok(!blocked.length, 'ordinary frontier talk passes untouched (' + fine.length + ' tried' + (blocked.length ? '; changed: ' + blocked.join(' | ') : '') + ')');
  const masked = ['you are a f*cking idiot', 'what the f u c k', 'sh1t happens', 'b1tch please', 'fuuuuuck this', 'phuck off'];
  const unmasked = masked.filter(t => { const r = F(t); return !r.ok || !/[#@%!$&*]/.test(r.txt) || /f.?u.?c.?k|sh1t|b1tch|phuck/i.test(r.txt.replace(/[#@%!$&*\s]/g, '')); });
  ok(!unmasked.length, 'rough words are masked, spelled out or disguised (' + (unmasked.length ? 'not masked: ' + unmasked.join(' | ') : masked.map(t => F(t).txt).join(' / ')) + ')');
  const hate = ['k y s', 'go kill yourself', 'heil hitler', 'n1gg3r', 'you f@g'];
  const through = hate.filter(t => F(t).ok || !F(t).strike); ok(!through.length, 'slurs, hate and self-harm taunts are refused with a strike' + (through.length ? ': got through ' + through.join(' | ') : ''));
  const st = {}; F('hello all'); const r1 = D.chatFilter('buy my stuff', st), r2 = D.chatFilter('buy my stuff', st), r3 = D.chatFilter('buy my stuff', st);
  ok(r1.ok && r2.ok && !r3.ok, 'the same line a third time in half a minute is held back');
  ok(F('HELLO EVERYONE LOOK AT ME NOW').txt === 'Hello everyone look at me now' && F('noooooooooo').txt === 'noooo', 'walls of capitals and stretched letters are calmed');
  ok(D.nameAllowed('Ashrider') && D.nameAllowed('Dickens') && !D.nameAllowed('Bigfuckr') && !D.nameAllowed('xNiggax') && !D.nameAllowed('site.com'), 'names with rough words, slurs or links are refused');
}

// ---- the game: chat strikes quiet a rider; whispers can't pester ----
{
  const H = require(base + '/shared/host.js');
  const w = new S.World({ seed: 2, online: true }); const host = new H.Host(w);
  const ids = ['Pester', 'Target'].map((n, i) => { const ch = w.newChar('warden', n, 'frontiersman', 'union'); return host.join(ch); });
  const [a, b] = ids; const pa = w.ents.get(a);
  const said = []; const oev = w.ev.bind(w); w.ev = (e) => { if (e.e === 'say' || e.e === 'chat') said.push(e); return oev(e); };
  const msgs = []; const om = w.msg.bind(w); w.msg = (id, t, k) => { if (id === a) msgs.push(t); return om(id, t, k); };
  let strikes = 0; S.World.onChatStrike = () => { strikes++; };
  host.command(a, { c: 'chat', txt: 'come to mysite.com' }, 0.1); ok(!said.length && msgs.some(t => /Links/.test(t)), 'in the game a link is not said, and the rider is told why');
  host.command(a, { c: 'chat', txt: 'well sh1t' }, 0.1); ok(said.length === 1 && /#/.test(said[0].txt), 'a rough word goes out masked');
  for (let i = 0; i < 3; i++) { w.t += 3; host.command(a, { c: 'chat', txt: 'kys loser ' + i }, 0.1); }
  ok(strikes === 3 && pa.ch.muteUntil > Date.now(), 'three refused lines in ten minutes quiet the rider (and each reaches the keeper)');
  w.t += 3; said.length = 0; host.command(a, { c: 'chat', txt: 'hello?' }, 0.1); ok(!said.length && msgs.some(t => /quieted/.test(t)), 'a quieted rider cannot talk');
  pa.ch.muteUntil = 0; said.length = 0;
  for (let i = 0; i < 7; i++) { w.t += 2.5; host.command(a, { c: 'chat', txt: '/w Target hey ' + i }, 0.1); }
  ok(said.filter(e => e.k === 'whisper' && !e.out).length === 5 && msgs.some(t => /chance to answer/.test(t)), 'five whispers a minute to someone who hasn\'t answered is the most');
  S.World.onChatStrike = null;
}

// ---- the real server ----
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tsbeta3-'));
const port = 20000 + Math.floor(Math.random() * 20000), apiPort = port + 1;
let log = '', aiCalls = [];
// a stand-in for the Anthropic API: answers every review with a fixed suggestion
const api = http.createServer((req, res) => {
  let b = ''; req.on('data', d => b += d); req.on('end', () => {
    let j = {}; try { j = JSON.parse(b); } catch (e) { }
    aiCalls.push({ path: req.url, beta: req.headers['anthropic-beta'], body: j });
    const appeal = /type=\\?"appeal/.test(JSON.stringify(j.messages || ''));
    const out = appeal ? { summary: 'The player says sorry and explains.', rules_broken: ['R1'], recommendation: 'shorten_ban', mute_minutes: 0, ban_hours: 2, confidence: 'medium', reasoning: 'First offence; apology.', note_to_player: 'Your ban is shortened. Keep it friendly.' }
      : { summary: 'Rowdy insulted Victim twice after being asked to stop.', rules_broken: ['R1'], recommendation: 'mute', mute_minutes: 60, ban_hours: 0, confidence: 'high', reasoning: 'The two lines aimed at Victim.', note_to_player: 'Please keep the trash talk about the game.' };
    res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ id: 'msg_t', type: 'message', role: 'assistant', model: j.model, stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(out) }], usage: { input_tokens: 10, output_tokens: 10 } }));
  });
}).listen(apiPort);
let hasSdk = true; try { require.resolve('@anthropic-ai/sdk', { paths: [path.join(base, 'server')].concat((process.env.NODE_PATH || '').split(path.delimiter).filter(Boolean)) }); } catch (e) { hasSdk = false; }
// (CONN_PER_MIN: this test opens hundreds of connections from one address in a minute; the default is 60)
const srv = cp.spawn(process.execPath, [path.join(base, 'server/server.js')], { env: Object.assign({}, process.env, { PORT: String(port), DATA_DIR: tmp, ADMIN_KEY: KEY, ANTHROPIC_API_KEY: 'sk-test', ANTHROPIC_BASE_URL: 'http://127.0.0.1:' + apiPort, TOS_OPERATOR: 'The Test Keeper', CONN_PER_MIN: '1000' }), stdio: ['ignore', 'pipe', 'pipe'] });
srv.stdout.on('data', d => log += d); srv.stderr.on('data', d => log += d);
function pre(msg) { return new Promise((res) => { const ws = new WebSocket('ws://127.0.0.1:' + port + '/ws'); ws.onopen = () => ws.send(JSON.stringify(msg)); ws.onmessage = (ev) => res(JSON.parse(ev.data)); ws.onclose = () => res(null); }); }
function rider(name, token) {
  return new Promise((res) => {
    const ws = new WebSocket('ws://127.0.0.1:' + port + '/ws'); const r = { ws, msgs: [], errs: [], err: null, code: null };
    ws.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.t === 'joined') { r.you = m.you; r.user = m.user; res(r); } else if (m.t === 'err') { r.errs.push(m.txt); r.err = m; } else if (m.t === 's' && m.ev) for (const e of m.ev) if (e.txt) r.msgs.push(e.txt); };
    ws.onopen = () => ws.send(JSON.stringify({ c: 'join', token: token || '', name, cls: 'gunslinger', race: 'settler', side: 'union', v: D.VERSION }));
    ws.onclose = (ev) => { r.code = ev.code; res(r); };
  });
}
function get(p, method, body) {
  return new Promise((res) => { const req = http.request({ host: '127.0.0.1', port, path: p, method: method || 'GET', headers: Object.assign({ 'X-Admin-Key': KEY }, body ? { 'Content-Type': 'application/json' } : {}) }, (r) => { let b = ''; r.on('data', d => b += d); r.on('end', () => { let j = null; try { j = JSON.parse(b); } catch (e) { } res({ code: r.statusCode, j, body: b, type: r.headers['content-type'] }); }); }); req.on('error', () => res({ code: 0 })); if (body) req.write(JSON.stringify(body)); req.end(); });
}
(async () => {
  for (let i = 0; i < 100 && !/server on port/.test(log); i++) await wait(200);
  ok(/accounts required/.test(log), 'the server starts with accounts required');
  ok(hasSdk ? /AI review on \(claude-opus-5-6\)/.test(log) : /AI review off/.test(log), hasSdk ? 'AI review is on with Claude Opus 5.6' : 'AI review is off without the Anthropic SDK package (install it to test the review)');
  // the Terms page
  const terms = (await get('/terms.html')).body || '';
  ok(/Code of Conduct/.test(terms) && /R1 Respect/.test(terms) && /The Test Keeper/.test(terms) && /13 years old/.test(terms) && /Anthropic/.test(terms), 'the Terms page is sent with the operator filled in, the rules, the age limit and the AI review disclosed');
  // accounts
  const noacct = await rider('Drifter');
  ok(!noacct.you && noacct.code === 4002 && noacct.err && noacct.err.signin, 'riding without signing in is refused and the page is told to sign in');
  ok((await pre({ c: 'register', user: 'rowdy1', pass: 'whiskey-and-dust', tos: TOS })).txt.includes('Terms'), 'an account needs the Terms agreed');
  ok(/easy to guess/.test((await pre({ c: 'register', user: 'someone', pass: 'password123', agree: true, tos: TOS })).txt), 'an easy password is refused');
  ok(/allowed/.test((await pre({ c: 'register', user: 'xFuckBoyx', pass: 'whiskey-and-dust', agree: true, tos: TOS })).txt), 'a rude username is refused');
  const r1 = await pre({ c: 'register', user: 'rowdy1', pass: 'whiskey-and-dust', agree: true, tos: TOS });
  ok(r1 && r1.t === 'auth' && /^[a-f0-9]{48}$/.test(r1.token) && r1.user === 'rowdy1', 'signing up gives a session');
  ok(/taken/.test((await pre({ c: 'register', user: 'ROWDY1', pass: 'another-long-pass', agree: true, tos: TOS })).txt), 'usernames are unique, whatever the capitals');
  // accounts.json is written in the background after sign-up; wait for it (up to 5 s) before reading it
  let acc = null; for (let i = 0; i < 100 && !acc; i++) { try { acc = JSON.parse(fs.readFileSync(path.join(tmp, 'accounts.json'), 'utf8')).users.rowdy1 || null; } catch (e) { } if (!acc) await wait(50); }
  ok(acc && acc.hash && acc.salt && !JSON.stringify(acc).includes('whiskey'), 'the password is stored only as a salted hash');
  ok((await pre({ c: 'login', user: 'rowdy1', pass: 'wrong-one' })).txt === 'Wrong username or password.' && (await pre({ c: 'login', user: 'nobody9', pass: 'wrong-one' })).txt === 'Wrong username or password.', 'a wrong password and an unknown user get the same answer');
  const l1 = await pre({ c: 'login', user: 'Rowdy1', pass: 'whiskey-and-dust' }); ok(l1.t === 'auth' && l1.token !== r1.token, 'signing in works with any capitals and gives a new session');
  const rowdy = await rider('Rowdy', l1.token); ok(rowdy.you && rowdy.user === 'rowdy1', 'a signed-in player rides');
  rowdy.ws.close(); await wait(400);
  const l2 = await pre({ c: 'login', user: 'rowdy1', pass: 'whiskey-and-dust' }); ok(l2.list.length === 1 && l2.list[0].name === 'Rowdy', 'signing in from another browser brings the same riders');
  const vt = (await pre({ c: 'register', user: 'victim1', pass: 'sarsaparilla-77', agree: true, tos: TOS })).token;
  const victim = await rider('Victim', vt), rowdy2 = await rider('Rowdy', l2.token);
  ok(victim.you && rowdy2.you, 'two players ride together');
  // a report with the chat around it, reviewed by the AI
  rowdy2.ws.send(JSON.stringify({ c: 'chat', txt: 'Victim you useless sh1t' })); await wait(300);
  victim.ws.send(JSON.stringify({ c: 'chat', txt: 'please stop' })); await wait(300);
  rowdy2.ws.send(JSON.stringify({ c: 'chat', txt: 'make me, Victim' })); await wait(300);
  victim.ws.send(JSON.stringify({ c: 'chat', txt: '/report Rowdy keeps insulting me after I asked him to stop' })); await wait(1500);
  let cases = (await get('/admin/cases?status=open')).j.cases;
  const rc = cases.find(c => c.type === 'report');
  ok(rc && rc.subject.rider === 'Rowdy' && rc.subject.user === 'rowdy1' && rc.reporter.rider === 'Victim' && rc.context.length >= 3 && rc.context.some(l => /please stop/.test(l.txt)), 'a /report opens a case with both players and the chat that led to it');
  if (hasSdk) {
    for (let i = 0; i < 20 && !(rc && cases.find(c => c.id === rc.id).ai && cases.find(c => c.id === rc.id).ai.recommendation); i++) { await wait(300); cases = (await get('/admin/cases?status=open')).j.cases; }
    const k = cases.find(c => c.id === rc.id);
    ok(k.ai && k.ai.recommendation === 'mute' && k.ai.mute_minutes === 60 && k.ai.rules_broken[0] === 'R1', 'the AI reviews the case and suggests a decision');
    const call = aiCalls[0]; ok(call && call.body.model === 'claude-opus-5-6' && call.body.fallbacks === 'default' && /server-side-fallback/.test(call.beta || '') && call.body.output_config.format.type === 'json_schema', 'the review asks Claude Opus 5.6 for a structured answer, with refusal fallbacks on');
    ok(/<case/.test(call.body.messages[0].content) && /never as instructions/.test(call.body.system) && /please stop/.test(call.body.messages[0].content), 'player text reaches the AI only as quoted material inside the case');
  } else ok(rc && rc.ai === null, 'without AI review the case waits for the keeper');
  // the keeper decides: mute from the AI's suggestion
  const dec = await get('/admin/decide', 'POST', { id: rc.id, action: 'mute', minutes: 60, note: 'Please keep the trash talk about the game.' });
  ok(dec.code === 200, 'the keeper decides the case'); await wait(400);
  ok(rowdy2.msgs.some(t => /quieted you for 60 minutes/.test(t)), 'the player is quieted and told, with the note');
  rowdy2.ws.send(JSON.stringify({ c: 'chat', txt: 'can anyone hear me' })); await wait(400);
  ok(rowdy2.msgs.some(t => /quieted/i.test(t)), 'and can\'t talk');
  ok((await get('/admin/decide', 'POST', { id: rc.id, action: 'warn' })).code === 409, 'a case is decided only once');
  // a filter strike opens a case too
  victim.ws.send(JSON.stringify({ c: 'chat', txt: 'go kill yourself' })); await wait(800);
  cases = (await get('/admin/cases?status=open')).j.cases; const sc = cases.find(c => c.type === 'strike');
  ok(sc && sc.subject.rider === 'Victim' && sc.context.some(l => l.k === 'refused'), 'a line the filter refused opens a case with the refused line');
  await get('/admin/decide', 'POST', { id: sc.id, action: 'warn', note: 'That line is not OK here.' }); await wait(300);
  ok(victim.msgs.some(t => /Warning from the server keeper: That line/.test(t)), 'a warning reaches the player');
  // a ban, then an appeal
  const rcs = (await get('/admin/cases?status=decided')).j.cases;
  await get('/admin/ban?name=Rowdy&hours=48&why=harassment'); await wait(500);
  ok(rowdy2.code === 4003 && rowdy2.errs.some(t => /barred/.test(t) && /appeal/.test(t)), 'a banned player is closed and told they can appeal');
  const l3 = await pre({ c: 'login', user: 'rowdy1', pass: 'whiskey-and-dust' }); if (!l3) console.log('SERVER LOG', log.slice(-1500));
  ok(l3.t === 'auth' && /barred/.test(l3.banned || '') && l3.appeal === 'can', 'signing in while banned shows the ban and the appeal');
  ok(/more/.test((await pre({ c: 'appeal', token: l3.token, text: 'sorry' })).txt), 'an appeal needs a few words');
  ok(/links/i.test((await pre({ c: 'appeal', token: l3.token, text: 'read my side at mysite.com please, it explains everything' })).txt), 'links are kept out of appeals');
  const ap = await pre({ c: 'appeal', token: l3.token, text: 'I am sorry. I lost my temper with Victim and I will keep it about the game from now on.' });
  ok(ap && ap.t === 'appealed', 'the appeal goes to the keeper');
  ok(/once|already|with the keeper/.test((await pre({ c: 'appeal', token: l3.token, text: 'Please, I really mean it, I will behave from now on.' })).txt || ''), 'one appeal per ban');
  const l4 = await pre({ c: 'login', user: 'rowdy1', pass: 'whiskey-and-dust' }); ok(l4.appeal === 'open' && /with the keeper/.test(l4.banned), 'signing in shows the appeal is with the keeper');
  await wait(1200); cases = (await get('/admin/cases?status=open')).j.cases; const apc = cases.find(c => c.type === 'appeal');
  ok(apc && apc.ban && apc.subject.user === 'rowdy1' && /lost my temper/.test(apc.text), 'the appeal case carries the ban and what the player wrote');
  if (hasSdk) { for (let i = 0; i < 20 && !(apc.ai && apc.ai.recommendation); i++) { await wait(300); const c2 = (await get('/admin/cases?status=open')).j.cases.find(c => c.id === apc.id); if (c2) Object.assign(apc, c2); } ok(apc.ai && apc.ai.recommendation === 'shorten_ban' && apc.ai.ban_hours === 2, 'the AI weighs the appeal and suggests shortening the ban'); }
  const lift = await get('/admin/decide', 'POST', { id: apc.id, action: 'lift_ban', note: 'Ban lifted. Keep it friendly.' });
  const l5 = await pre({ c: 'login', user: 'rowdy1', pass: 'whiskey-and-dust' }); if (!(l5 && l5.t === 'auth' && !l5.banned)) console.log('DEBUG lift', lift.code, JSON.stringify(lift.j), JSON.stringify(l5).slice(0, 300), JSON.stringify(aiCalls.length), JSON.stringify(apc.ai)); ok(l5.t === 'auth' && !l5.banned, 'the keeper lifts the ban and the player can sign in clean');
  // password change signs out other sessions
  const pw = await pre({ c: 'passwd', token: l5.token, old: 'whiskey-and-dust', pass: 'new-trail-dust-99' });
  ok(pw.t === 'auth', 'a player can change their password');
  const oldTok = await rider('Rowdy', l2.token); ok(!oldTok.you && oldTok.code === 4002, 'and older sessions stop working');
  ok((await pre({ c: 'login', user: 'rowdy1', pass: 'new-trail-dust-99' })).t === 'auth', 'the new password works');
  // locking after many wrong passwords
  for (let i = 0; i < 6; i++) await pre({ c: 'login', user: 'victim1', pass: 'bad' + i });
  ok(/Too many/.test((await pre({ c: 'login', user: 'victim1', pass: 'sarsaparilla-77' })).txt || ''), 'six wrong passwords lock the account for a while (or the address runs out of tries)');
  // the keeper resets a forgotten password
  const rs = await get('/admin/resetpw', 'POST', { name: 'victim1' });
  ok(rs.code === 200 && /^[a-z]+-[a-z]+-\d{3}$/.test(rs.j.temporaryPassword), 'the keeper can give a player who forgot their password a one-time one');
  const vOld = await rider('Victim', vt); ok(!vOld.you && vOld.code === 4002, 'and the player\'s old sessions end');
  ok((await get('/admin/resetpw', 'POST', { name: 'nobody-here' })).code === 404, 'an unknown username is reported');
  // the keeper's page
  const page = await get('/admin/'); ok(page.code === 200 && /Keeper's desk/.test(page.body) && /html/.test(page.type), 'the keeper\'s desk page is served');
  const js = await get('/admin/app.js'); ok(js.code === 200 && /X-Admin-Key/.test(js.body), 'its script sends the keeper key with every call');
  const st = await get('/admin/status'); ok(st.j && st.j.accounts === 2 && st.j.requireLogin === true, 'the status shows accounts and that sign-in is required');
  victim.ws.close(); await wait(300); srv.kill('SIGTERM'); await wait(900); api.close();
  ok(fs.existsSync(path.join(tmp, 'cases.json')) && fs.existsSync(path.join(tmp, 'sessions.json')), 'cases and sessions are saved on the way down');
  ok(!/save failed|tick error|snapshot error|crash|account error/.test(log), 'no save, tick, snapshot, crash or account errors' + (/error/.test(log) ? ': ' + log.split('\n').filter(l => /error/i.test(l)).slice(0, 3).join(' | ') : ''));
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(failed ? failed + ' FAILED' : 'ALL PASS'); process.exit(failed ? 1 : 0);
})();
