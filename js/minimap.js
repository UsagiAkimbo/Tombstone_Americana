// SUNDOWN REACH - 0.28: the minimap, laid out like the classic MMO one in our own brass-and-leather frame.
// Shows only what helps you find your way: quest givers with work for you, turn-ins, your quest areas, quest items on the
// ground, party members, dungeon doors, battleground flags and an edge arrow for the quest you track. Townsfolk, enemies and
// building dots are gone. Vendors, trainers, travel, the bank and gathering nodes show only when you switch them on with
// the tracking button. Zoom with the + and - buttons or the mouse wheel. Inside a building it shows that room's floor plan.
'use strict';
(() => {
const D = WWD, W = WWW, U = UI, Q = D.Q;
const $ = (s, r) => (r || document).querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = U.esc || ((s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])));
const MM = {};
window.MINIMAP = MM;
// GFX and SFX are top-level consts in gfx.js and audio.js, so they are not on window: reach them by name
const gfx = () => (typeof GFX !== 'undefined' ? GFX : window.GFX) || null;
const sfx = () => (typeof SFX !== 'undefined' ? SFX : window.SFX) || null;
MM.mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// ---------------- settings (kept between visits) ----------------
const KEY = 'sundown.minimap.v1';
const ZOOMS = [0.5, 0.7, 0.95, 1.25, 1.65, 2.2];               // map pixels per metre outdoors, zoomed out to zoomed in
const TRACK = [
  ['vendor', 'Vendors', 'Shops, food sellers and quartermasters'],
  ['trainer', 'Trainers', 'Calling trainers and trade teachers'],
  ['travel', 'Stable and travel', 'The livery, stagecoach stops and the railway'],
  ['bank', 'Bank, mail and trading post', 'Savings and Trust, mailboxes, the Trading Post'],
  ['nodes', 'Ore and herbs', 'Veins and plants you can gather'],
];
const st = { z: 3, trk: {}, rot: 0, h24: 0, tq: '' };
try { Object.assign(st, JSON.parse((window.LS && LS.get(KEY)) || '{}') || {}); } catch (e) { }
st.z = Math.max(0, Math.min(ZOOMS.length - 1, st.z | 0)); st.trk = st.trk || {};
const save = () => { if (window.LS) LS.set(KEY, JSON.stringify(st)); };
MM.state = st; MM.ZOOMS = ZOOMS; MM.TRACK = TRACK;

// ---------------- what kind of service each person offers ----------------
const SERV = {
  hob: ['vendor'], tess: ['vendor'], lupe: ['vendor'], bounty: ['vendor'], ma: ['vendor', 'trainer'],
  sheriff: ['vendor'], cora: ['vendor'], preacher: ['vendor'],     // faction quartermasters
  bess: ['trainer'], mabry: ['trainer'], crane: ['trainer'], pruitt: ['trainer'], kettle: ['trainer', 'vendor'], navarro: ['trainer', 'vendor'],
  juniper: ['travel'], marisol: ['travel'], ike: ['travel'],
  fenn: ['bank'], auctioneer: ['bank'], gideon: ['vendor'], molly: ['vendor'], ezra: ['vendor'], dolores: ['vendor'],
};
MM.services = function (ty, info) {
  const out = (SERV[ty] || []).slice();
  if (D.NPC_SVC && D.NPC_SVC[ty]) for (const s of D.NPC_SVC[ty]) if (!out.includes(s)) out.push(s);
  if (ty.indexOf('coach_') === 0 || ty.indexOf('tr_') === 0) out.push(ty[0] === 'c' ? 'travel' : 'trainer');
  if (D.CALLING_TRAINER_BY && D.CALLING_TRAINER_BY[ty] && !out.includes('trainer')) out.push('trainer');
  if (info && info.v && !out.includes('vendor')) out.push('vendor');
  return out;
};
const SERV_NOTE = { vendor: 'Vendor', trainer: 'Trainer', travel: 'Travel', bank: 'Bank and post' };
const QM_NOTE = { pruitt: 'Tailoring trainer', kettle: 'Expert Smithing, plans, the Cinder Gap forge', navarro: 'Expert Leatherworking and Tailoring, patterns', bess: 'Smithing trainer, the Saltlick forge', sheriff: 'Quartermaster, Saltlick Township goods', cora: 'Quartermaster, Coldvein goods', preacher: 'Quartermaster, Long Dawn goods', bounty: 'Bounty goods for marks', ma: 'Cooking teacher and supplies', auctioneer: 'Trading Post', fenn: 'Bank vault', juniper: 'Horses for sale', marisol: 'Rail line to Brimstone Basin', ike: 'Rail line back to Saltlick', gideon: 'Gunsmith: weapons and off hands, repairs', ezra: 'Gunsmith: weapons and off hands, repairs', molly: 'Outfitter: armor of every type, repairs', dolores: 'Outfitter: armor of every type, repairs' };

// ---------------- icons: drawn once into small canvases at twice the size they show ----------------
const SPR = {};
function sprite(name) {
  if (SPR[name]) return SPR[name];
  const S = 36, c = MM.mkCanvas(S, S), x = c.getContext('2d'); SPR[name] = c; if (!x) return c;
  x.translate(S / 2, S / 2); x.lineJoin = 'round'; x.lineCap = 'round';
  const out = (w) => { x.lineWidth = w || 3.2; x.strokeStyle = '#120a04'; x.stroke(); };
  const gold = () => { const g = x.createLinearGradient(-10, -12, 10, 12); g.addColorStop(0, '#fff2a8'); g.addColorStop(0.5, '#ffcc30'); g.addColorStop(1, '#c88a10'); return g; };
  if (name === '!' || name === '?') {
    x.font = 'bold 30px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 6; x.strokeStyle = '#120a04'; x.strokeText(name, 0, 1); x.fillStyle = gold(); x.fillText(name, 0, 1);
  } else if (name === 'vendor') {                                   // a money pouch
    x.beginPath(); x.moveTo(-6, -7); x.quadraticCurveTo(-13, 2, -9, 9); x.quadraticCurveTo(0, 13, 9, 9); x.quadraticCurveTo(13, 2, 6, -7); x.closePath();
    out(4); x.fillStyle = '#b07a44'; x.fill(); x.fillStyle = '#d8a060'; x.beginPath(); x.ellipse(-3, 1, 3, 5, -0.4, 0, 6.283); x.fill();
    x.beginPath(); x.moveTo(-7, -7); x.lineTo(7, -7); x.lineWidth = 3.5; x.strokeStyle = '#ffcc30'; x.stroke();
    x.beginPath(); x.moveTo(-4, -8); x.lineTo(-6, -12); x.moveTo(4, -8); x.lineTo(6, -12); x.lineWidth = 2.5; x.strokeStyle = '#7a4a24'; x.stroke();
  } else if (name === 'trainer' || name === 'trainer!') {          // an open book
    x.beginPath(); x.moveTo(0, -6); x.quadraticCurveTo(-6, -10, -13, -8); x.lineTo(-13, 8); x.quadraticCurveTo(-6, 6, 0, 10); x.quadraticCurveTo(6, 6, 13, 8); x.lineTo(13, -8); x.quadraticCurveTo(6, -10, 0, -6); x.closePath();
    out(4); x.fillStyle = '#efe2c0'; x.fill();
    x.beginPath(); x.moveTo(0, -6); x.lineTo(0, 10); x.lineWidth = 2; x.strokeStyle = '#6a3a1a'; x.stroke();
    x.lineWidth = 1.2; x.strokeStyle = '#9a8060'; for (const k of [-2, 2, 6]) { x.beginPath(); x.moveTo(-10, k - 2); x.lineTo(-3, k - 1); x.moveTo(3, k - 1); x.lineTo(10, k - 2); x.stroke(); }
    if (name === 'trainer!') { x.font = 'bold 18px Georgia, serif'; x.textAlign = 'center'; x.lineWidth = 4; x.strokeStyle = '#120a04'; x.strokeText('!', 11, -6); x.fillStyle = '#ffd200'; x.fillText('!', 11, -6); }
  } else if (name === 'travel') {                                   // a horseshoe
    x.beginPath(); x.arc(0, -1, 9, Math.PI * 0.8, Math.PI * 2.2, false); x.lineWidth = 9; x.strokeStyle = '#120a04'; x.stroke();
    x.lineWidth = 5.5; x.strokeStyle = '#c8ccd4'; x.stroke(); x.fillStyle = '#5a5a60'; for (const a of [1, 1.35, 1.65, 2]) { x.beginPath(); x.arc(Math.cos(a * Math.PI) * 9, -1 + Math.sin(a * Math.PI) * 9, 1.1, 0, 6.283); x.fill(); }
  } else if (name === 'coach') {                                    // a wagon wheel
    x.beginPath(); x.arc(0, 0, 11, 0, 6.283); x.lineWidth = 7; x.strokeStyle = '#120a04'; x.stroke(); x.lineWidth = 3.5; x.strokeStyle = '#b8864a'; x.stroke();
    x.lineWidth = 2; x.strokeStyle = '#8a5a2a'; for (let a = 0; a < 6; a++) { x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a * 1.047) * 10, Math.sin(a * 1.047) * 10); x.stroke(); }
    x.beginPath(); x.arc(0, 0, 3, 0, 6.283); x.fillStyle = '#5a3a1a'; x.fill();
  } else if (name === 'bank') {                                     // a gold coin
    x.beginPath(); x.arc(0, 0, 11, 0, 6.283); out(4); x.fillStyle = gold(); x.fill();
    x.beginPath(); x.arc(0, 0, 8, 0, 6.283); x.lineWidth = 1.2; x.strokeStyle = '#a06a08'; x.stroke();
    x.font = 'bold 14px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#7a4a04'; x.fillText('$', 0, 1);
  } else if (name === 'auction') {                                  // a balance scale
    x.lineWidth = 6; x.strokeStyle = '#120a04';
    const scale = () => { x.beginPath(); x.moveTo(0, -11); x.lineTo(0, 10); x.moveTo(-6, 10); x.lineTo(6, 10); x.moveTo(-11, -6); x.lineTo(11, -6); x.moveTo(-11, -6); x.lineTo(-14, 3); x.lineTo(-8, 3); x.closePath(); x.moveTo(11, -6); x.lineTo(14, 3); x.lineTo(8, 3); x.closePath(); x.stroke(); };
    scale(); x.lineWidth = 2.6; x.strokeStyle = '#ffcc30'; scale();
  } else if (name === 'mail') {                                     // an envelope
    x.beginPath(); x.rect(-11, -7, 22, 15); out(4); x.fillStyle = '#efe4c8'; x.fill();
    x.beginPath(); x.moveTo(-11, -7); x.lineTo(0, 2); x.lineTo(11, -7); x.lineWidth = 1.6; x.strokeStyle = '#8a6a40'; x.stroke();
    x.beginPath(); x.arc(0, 1, 2.4, 0, 6.283); x.fillStyle = '#b02a1a'; x.fill();
  } else if (name === 'door') {                                     // a mine entrance
    x.beginPath(); x.moveTo(-10, 10); x.lineTo(-10, -2); x.quadraticCurveTo(0, -14, 10, -2); x.lineTo(10, 10); x.closePath(); out(4); x.fillStyle = '#6a5440'; x.fill();
    x.beginPath(); x.moveTo(-6, 10); x.lineTo(-6, 0); x.quadraticCurveTo(0, -8, 6, 0); x.lineTo(6, 10); x.closePath(); x.fillStyle = '#120a04'; x.fill();
    x.fillStyle = '#ff9a30'; x.beginPath(); x.arc(0, 4, 2, 0, 6.283); x.fill();
  } else if (name === 'exit') {                                     // the way back up
    x.beginPath(); x.moveTo(0, -12); x.lineTo(10, 1); x.lineTo(4, 1); x.lineTo(4, 11); x.lineTo(-4, 11); x.lineTo(-4, 1); x.lineTo(-10, 1); x.closePath(); out(4); x.fillStyle = '#9ae070'; x.fill();
  } else if (name === 'ore') {                                      // a vein
    x.beginPath(); x.moveTo(-10, 6); x.lineTo(-7, -6); x.lineTo(2, -10); x.lineTo(10, -3); x.lineTo(8, 8); x.closePath(); out(4); x.fillStyle = '#7a7470'; x.fill();
    x.fillStyle = '#ffd040'; for (const [a, b] of [[-3, -3], [3, 1], [-1, 4]]) { x.beginPath(); x.arc(a, b, 1.8, 0, 6.283); x.fill(); }
  } else if (name === 'herb') {                                     // a sprig
    x.lineWidth = 3.5; x.strokeStyle = '#120a04';
    const leaf = (a) => { x.save(); x.rotate(a); x.beginPath(); x.moveTo(0, 6); x.quadraticCurveTo(-6, -2, 0, -11); x.quadraticCurveTo(6, -2, 0, 6); x.restore(); };
    for (const a of [-0.8, 0, 0.8]) { leaf(a); x.stroke(); x.fillStyle = '#7ccf50'; x.fill(); }
  } else if (name === 'pickup') {                                   // a glint on a quest item
    x.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? 3.5 : 10, a = i * Math.PI / 4 - Math.PI / 2; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath();
    out(3.5); x.fillStyle = gold(); x.fill();
  }
  return c;
}
MM.sprite = sprite;

// ---------------- the brass-and-leather frame: drawn once ----------------
const FR = 216, MAP = 176, R = MAP / 2;
function drawFrame(c) {
  const x = c.getContext('2d'); if (!x) return; const k = c.width / FR; x.setTransform(k, 0, 0, k, 0, 0);
  const C0 = FR / 2; x.clearRect(0, 0, FR, FR); x.save(); x.translate(C0, C0);
  const ring = (r0, r1, fill) => { x.beginPath(); x.arc(0, 0, r1, 0, Math.PI * 2); x.moveTo(r0, 0); x.arc(0, 0, r0, 0, Math.PI * 2); x.fillStyle = fill; x.fill('evenodd'); };
  // leather band, with a little grain and stitching
  const lg = x.createRadialGradient(-20, -24, 70, 0, 0, 108); lg.addColorStop(0, '#6a4426'); lg.addColorStop(0.7, '#4a2c16'); lg.addColorStop(1, '#2a180a');
  ring(95, 107, lg);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260; i++) { const a = rnd() * 6.283, r = 96 + rnd() * 10; x.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,.18)' : 'rgba(255,220,170,.07)'; x.fillRect(Math.cos(a) * r, Math.sin(a) * r, 1, 1); }
  x.beginPath(); x.arc(0, 0, 103.5, 0, 6.283); x.setLineDash([3.2, 2.6]); x.lineWidth = 1.1; x.strokeStyle = 'rgba(232,196,128,.75)'; x.stroke(); x.setLineDash([]);
  x.beginPath(); x.arc(0, 0, 107, 0, 6.283); x.lineWidth = 1.4; x.strokeStyle = '#140a04'; x.stroke();
  // brass bezel
  const bg = x.createLinearGradient(-90, -90, 90, 90); bg.addColorStop(0, '#fbe7a4'); bg.addColorStop(0.35, '#d8aa50'); bg.addColorStop(0.65, '#a37422'); bg.addColorStop(1, '#5a3c12');
  ring(88, 95, bg);
  x.beginPath(); x.arc(0, 0, 91.5, 0, 6.283); x.lineWidth = 0.8; x.strokeStyle = 'rgba(255,245,210,.45)'; x.stroke();
  x.beginPath(); x.arc(0, 0, 95.3, 0, 6.283); x.lineWidth = 1.1; x.strokeStyle = '#2a1a08'; x.stroke();
  x.beginPath(); x.arc(0, 0, 88, 0, 6.283); x.lineWidth = 1.6; x.strokeStyle = '#1a1004'; x.stroke();
  // rivets on the bezel, skipping where the buttons sit
  for (let i = 0; i < 24; i++) {
    const a = i / 24 * 6.283 - Math.PI / 2, deg = (i * 15 + 270) % 360;
    if ([270, 225, 315, 15, 30, 45, 135, 150, 165, 90].some(d => Math.abs(((deg - d + 540) % 360) - 180) < 8)) continue;
    const rx = Math.cos(a) * 91.5, ry = Math.sin(a) * 91.5, g = x.createRadialGradient(rx - 0.6, ry - 0.6, 0.2, rx, ry, 1.9);
    g.addColorStop(0, '#fff6d0'); g.addColorStop(1, '#6a4a14'); x.fillStyle = g; x.beginPath(); x.arc(rx, ry, 1.7, 0, 6.283); x.fill();
  }
  // north plate
  x.save(); x.translate(0, -99);
  x.beginPath(); x.moveTo(-9, -6); x.lineTo(9, -6); x.lineTo(6, 7); x.lineTo(-6, 7); x.closePath(); x.fillStyle = bg; x.fill(); x.lineWidth = 1.2; x.strokeStyle = '#2a1a08'; x.stroke();
  x.font = 'bold 11px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#3a2008'; x.fillText('N', 0, 1); x.restore();
  // shade where the glass meets the bezel
  const sh = x.createRadialGradient(0, 0, 74, 0, 0, 88); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.5)');
  x.beginPath(); x.arc(0, 0, 88, 0, 6.283); x.fillStyle = sh; x.fill();
  // a soft glint on the glass
  const gl = x.createRadialGradient(-34, -40, 4, -30, -36, 70); gl.addColorStop(0, 'rgba(255,250,230,.13)'); gl.addColorStop(1, 'rgba(255,250,230,0)');
  x.beginPath(); x.arc(0, 0, 87, 0, 6.283); x.fillStyle = gl; x.fill();
  x.restore();
}
MM.drawFrame = drawFrame;

// ---------------- where things are this frame ----------------
const NODE_ICON = (ty) => { const N = D.NODE_TYPES && D.NODE_TYPES[ty]; return !N ? '' : N.prof === 'prospecting' ? 'ore' : 'herb'; };
function zoomOf(ctx) { return ctx.inB ? Math.max(3.2, Math.min(8, 136 / Math.max(ctx.inB.w, ctx.inB.d))) : ZOOMS[st.z] * (ctx.under ? 1.3 : 1); }
// a quest's place on the map: the giver for a finished quest, its area otherwise
function questTarget(id) {
  const q = D.QUESTS[id]; if (!q) return null;
  if (Q.complete({ quests: C.me.q }, id)) { const n = W.NPCS.find(x => x.id === q.giver); return n ? { x: n.x, z: n.z, map: n.map || 'zone', done: 1 } : null; }
  return q.at ? { x: q.at.x, z: q.at.z, map: q.at.map || 'zone', r: q.at.r || 30, done: 0 } : null;
}
MM.questTarget = questTarget;
// the quest the edge arrow follows: the one you picked in the tracker, or the nearest on this map
MM.tracked = function () {
  if (!C.me || !C.me.q) return null;
  const ids = Object.keys(C.me.q); if (!ids.length) return null;
  if (st.tq && ids.includes(st.tq)) return st.tq;
  const s = C.self; let best = null, bd = 1e18;
  for (const id of ids) { const t = questTarget(id); if (!t || t.map !== C.me.map || !s) continue; const d = (t.x - s.x) ** 2 + (t.z - s.z) ** 2; if (d < bd) { bd = d; best = id; } }
  return best;
};
// everything that goes on the map, in the order it is drawn (later on top)
MM.collect = function () {
  const me = C.me, map = me.map, out = { areas: [], marks: [], party: [], flags: [], arrow: null };
  const trk = st.trk, ents = C.ents;
  // quest items you still need, lying on the ground
  const need = new Set();
  for (const id in me.q) { const q = D.QUESTS[id]; if (!q || Q.complete({ quests: me.q }, id)) continue; q.obj.forEach((o, i) => { if (o.k === 'pick' && (me.q[id][i] || 0) < o.n) need.add(o.item); }); }
  // people: live ones nearby, everyone else where they stand
  const seen = new Set();
  const person = (ty, info, x, z, n, t) => {
    const e = { info: Object.assign({ k: 'n', ty }, info || {}) };
    const q = U.npcMark ? U.npcMark(e) : '';
    if (q === '!' || q === '?') return out.marks.push({ x, z, ic: q, pri: 3, tip: `<b>${esc(n)}</b>${t ? `<br><span class="dim">${esc(t)}</span>` : ''}<br><span class="mm-q">${q === '?' ? 'Has a reward for you' : 'Has work for you'}</span>` });
    const sv = MM.services(ty, info);
    if (q === '⚔!' && sv.includes('trainer')) return out.marks.push({ x, z, ic: 'trainer!', pri: 2, tip: `<b>${esc(n)}</b>${t ? `<br><span class="dim">${esc(t)}</span>` : ''}<br><span class="mm-q">New skills to learn</span>` });
    const on = sv.filter(k => trk[k]); if (!on.length) return;
    const ic = (D.isAuctioneer ? D.isAuctioneer(ty) : ty === 'auctioneer') ? 'auction' : ty.indexOf('coach_') === 0 ? 'coach' : on[0];
    out.marks.push({ x, z, ic, pri: 1, tip: `<b>${esc(n)}</b>${t ? `<br><span class="dim">${esc(t)}</span>` : ''}<br><span class="dim">${QM_NOTE[ty] || (D.NPC_NOTE && D.NPC_NOTE[ty]) || on.map(k => SERV_NOTE[k]).join(', ')}</span>` });
  };
  for (const e of ents.values()) {
    if (!e.info || !e.s) continue; const k = e.info.k, ty = e.info.ty;
    if (k === 'n') { seen.add(ty); if (e.map && e.map !== map) continue; person(ty, e.info, e.x, e.z, e.info.n, e.info.ti); continue; }
    if (k !== 'o' || e.s.on === 0) continue;
    if (ty === 'door' || ty === 'exit') { out.marks.push({ x: e.x, z: e.z, ic: ty, pri: 2, tip: `<b>${esc(e.info.n)}</b>${e.info.ti ? `<br><span class="dim">${esc(e.info.ti)}</span>` : ''}` }); seen.add('obj:' + ty + ':' + Math.round(e.x) + ':' + Math.round(e.z)); continue; }
    if (need.has(ty)) { out.marks.push({ x: e.x, z: e.z, ic: 'pickup', pri: 2, tip: `<b>${esc(e.info.n)}</b><br><span class="mm-q">Needed for a quest</span>` }); continue; }
    if (trk.nodes && NODE_ICON(ty)) { out.marks.push({ x: e.x, z: e.z, ic: NODE_ICON(ty), pri: 0, tip: `<b>${esc(e.info.n)}</b><br><span class="dim">${esc(D.PROFS[D.NODE_TYPES[ty].prof].n)}</span>` }); continue; }
    if (trk.bank && ty === 'mailbox') out.marks.push({ x: e.x, z: e.z, ic: 'mail', pri: 1, tip: '<b>Mailbox</b><br><span class="dim">Pony Express</span>' });
  }
  for (const n of W.NPCS) {
    if (seen.has(n.id) || n.walker || n.amb || n.hidden || (n.map || 'zone') !== map) continue;   // 0.65 holiday hosts show only while they stand
    person(n.id, { v: n.vendor || n.shop ? 1 : 0 }, n.x, n.z, n.n, n.t);
  }
  if (trk.bank && W.MAILBOXES) for (const b of W.MAILBOXES) if ((b.map || 'zone') === map && !out.marks.some(m => m.ic === 'mail' && Math.abs(m.x - b.x) < 2 && Math.abs(m.z - b.z) < 2)) out.marks.push({ x: b.x, z: b.z, ic: 'mail', pri: 1, tip: '<b>Mailbox</b><br><span class="dim">Pony Express</span>' });
  for (const k in D.DUNGEONS || {}) { const d = D.DUNGEONS[k]; if ((d.zone || 'zone') === map && d.door && !out.marks.some(m => m.ic === 'door' && Math.abs(m.x - d.door.x) < 4 && Math.abs(m.z - d.door.z) < 4)) out.marks.push({ x: d.door.x, z: d.door.z, ic: 'door', pri: 2, tip: `<b>${esc(d.n)}</b><br><span class="dim">Dungeon entrance, levels ${d.lo} to ${d.hi}</span>` }); }
  // quest areas you are working on
  const tq = MM.tracked();
  for (const id in me.q) {
    const t = questTarget(id); if (!t || t.done || t.map !== map) continue;
    out.areas.push({ x: t.x, z: t.z, r: t.r, on: id === tq, tip: `<b>${esc(D.QUESTS[id].n)}</b><br><span class="dim">${esc(D.QUESTS[id].obj.map(o => o.d).join(', '))}</span>` });
  }
  if (tq) { const t = questTarget(tq); if (t && t.map === map) out.arrow = { x: t.x, z: t.z, r: t.done ? 0 : t.r, done: t.done, tip: `<b>${esc(D.QUESTS[tq].n)}</b><br><span class="dim">${t.done ? 'Ready to turn in' : 'Quest area'}</span>` }; }
  // party members
  if (me.party) for (const m of me.party.m) { if (m.i === C.you) continue; const e = ents.get(m.i); if (e && e.s && !(e.map && e.map !== map)) out.party.push({ x: e.x, z: e.z, n: m.n, dead: !!(e.s.f & 1) }); }
  // battleground flags and camps
  if (me.bg && D.BG) {
    D.BG.pts.forEach((P, i) => { const o = me.bg.pts[i] ? me.bg.pts[i][0] : -1; out.flags.push({ x: P.x, z: P.z, col: o < 0 ? '#d8d0c0' : D.BG.teams[o].c, tip: `<b>${esc(P.n)}</b><br><span class="dim">${o < 0 ? 'Nobody holds it' : 'Held by the ' + esc(D.BG.teams[o].n)}</span>` }); });
    D.BG.teams.forEach((T, i) => out.flags.push({ x: T.base.x, z: T.base.z, col: T.c, camp: 1, tip: `<b>${esc(T.n)} camp</b>${i === me.bg.team ? '<br><span class="dim">Your side</span>' : ''}` }));
  }
  out.marks.sort((a, b) => a.pri - b.pri);
  return out;
};

// ---------------- drawing ----------------
let hits = [];
MM.render = function (x, opt) {
  opt = opt || {};
  const s = C.self, me = C.me; hits = [];
  const map = me.map, under = !!(W.ROOMS && W.ROOMS[map]);
  const inB = !under && W.insideOf && W.FLOORS && W.FLOORS[map] ? W.insideOf(map, s.x, s.z) : null;
  const ctx = { under, inB }, z = zoomOf(ctx), now = opt.now || 0;
  const a = st.rot ? s.ry + Math.PI : 0, ca = Math.cos(a), sa = Math.sin(a);
  const toS = (wx, wz) => { const dx = (wx - s.x) * z, dz = (wz - s.z) * z; return [R + dx * ca - dz * sa, R + dx * sa + dz * ca]; };
  x.save(); x.clearRect(0, 0, MAP, MAP);
  x.beginPath(); x.arc(R, R, R, 0, 6.283); x.clip();
  // ground
  x.save(); x.translate(R, R); x.rotate(a);
  if (under) {
    x.fillStyle = '#0b0a0c'; x.fillRect(-R * 1.5, -R * 1.5, MAP * 1.5, MAP * 1.5);
    for (const q of W.ROOMS[map]) { const X = (q[0] - s.x) * z, Z = (q[1] - s.z) * z, w = (q[2] - q[0]) * z, d = (q[3] - q[1]) * z; x.fillStyle = '#3e342c'; x.fillRect(X, Z, w, d); x.strokeStyle = '#7a6450'; x.lineWidth = 1.2; x.strokeRect(X, Z, w, d); }
  } else if (inB) {
    x.fillStyle = '#16100a'; x.fillRect(-R * 1.5, -R * 1.5, MAP * 1.5, MAP * 1.5);
    const B = inB, rect = (q, f) => { x.fillStyle = f; x.fillRect((q.x0 - s.x) * z, (q.z0 - s.z) * z, (q.x1 - q.x0) * z, (q.z1 - q.z0) * z); };
    rect(B.inner, '#7a5a3a');
    x.strokeStyle = 'rgba(40,24,12,.35)'; x.lineWidth = 1; const q = B.inner;
    for (let t = q.x0 + 0.8; t < q.x1; t += 0.8) { x.beginPath(); x.moveTo((t - s.x) * z, (q.z0 - s.z) * z); x.lineTo((t - s.x) * z, (q.z1 - s.z) * z); x.stroke(); }
    if (B.porch) rect(B.porch, '#5a4a36');
    for (const it of B.items) { if (!it.w || !it.d || it.t === 'lamp') continue; const turned = Math.abs(Math.sin(it.rot || 0)) > 0.7, hw = (turned ? it.d : it.w) / 2, hd = (turned ? it.w : it.d) / 2; rect({ x0: it.x - hw, x1: it.x + hw, z0: it.z - hd, z1: it.z + hd }, it.s ? '#3e2a1a' : '#5a4028'); }
    for (const wq of B.walls) rect(wq, '#d8c4a0');
  } else {
    const G = gfx(), img = G && ((G.mapImgs && G.mapImgs[map]) || G.mapImg);
    if (img && img.width) {
      const k = img.width / 600, sw = MAP * 1.5 / z * k, sx = (s.x + 300) * k - sw / 2, sz = (s.z + 300) * k - sw / 2;
      x.imageSmoothingEnabled = true; x.drawImage(img, sx, sz, sw, sw, -R * 1.5, -R * 1.5, MAP * 1.5, MAP * 1.5);
    } else { x.fillStyle = '#9a7a52'; x.fillRect(-R * 1.5, -R * 1.5, MAP * 1.5, MAP * 1.5); }
  }
  x.restore();
  const L = opt.list || MM.collect();
  // quest areas: a gold wash with a dashed edge
  for (const A of L.areas) {
    const [px, py] = toS(A.x, A.z), r = Math.max(7, A.r * z); if (Math.hypot(px - R, py - R) > R + r) continue;
    x.beginPath(); x.arc(px, py, r, 0, 6.283); x.fillStyle = A.on ? 'rgba(255,196,40,.22)' : 'rgba(255,196,40,.12)'; x.fill();
    x.setLineDash([4, 3]); x.lineWidth = A.on ? 1.6 : 1; x.strokeStyle = A.on ? 'rgba(255,214,80,.95)' : 'rgba(255,214,80,.6)'; x.stroke(); x.setLineDash([]);
    if (Math.hypot(px - R, py - R) < R) hits.push({ x: px, y: py, r: Math.min(r, 60), tip: A.tip, area: 1 });
  }
  // battleground flags
  for (const F of L.flags) {
    const [px, py] = toS(F.x, F.z); if (Math.hypot(px - R, py - R) > R - 4) continue;
    x.save(); x.translate(px, py); x.strokeStyle = '#120a04'; x.lineWidth = 3; x.beginPath(); x.moveTo(-3, 7); x.lineTo(-3, -8); x.stroke(); x.lineWidth = 1.4; x.strokeStyle = '#d8c8a0'; x.stroke();
    x.beginPath(); x.moveTo(-3, -8); x.lineTo(7, -5); x.lineTo(-3, -1); x.closePath(); x.fillStyle = F.col; x.fill(); x.lineWidth = 1; x.strokeStyle = '#120a04'; x.stroke();
    if (F.camp) { x.beginPath(); x.arc(0, 0, 10, 0, 6.283); x.strokeStyle = F.col; x.lineWidth = 1.2; x.stroke(); }
    x.restore(); hits.push({ x: px, y: py, r: 8, tip: F.tip });
  }
  // markers
  const sz = 18;
  for (const M of L.marks) {
    const [px, py] = toS(M.x, M.z); if (Math.hypot(px - R, py - R) > R - 6) continue;
    const big = M.ic === '!' || M.ic === '?', w = big ? 20 : M.pri === 0 ? 13 : M.ic === 'pickup' ? 12 : 16;
    x.drawImage(sprite(M.ic), px - w / 2, py - w / 2, w, w); hits.push({ x: px, y: py, r: w / 2 + 1, tip: M.tip });
  }
  // party members: blue dots inside, small pips on the rim when they are farther off
  for (const P of L.party) {
    let [px, py] = toS(P.x, P.z); const d = Math.hypot(px - R, py - R), far = d > R - 6;
    if (far) { px = R + (px - R) / d * (R - 5); py = R + (py - R) / d * (R - 5); }
    x.beginPath(); x.arc(px, py, far ? 3 : 4, 0, 6.283); x.fillStyle = P.dead ? '#8a8a96' : '#4aa0ff'; x.fill(); x.lineWidth = 1.4; x.strokeStyle = '#04101e'; x.stroke();
    if (!far) { x.beginPath(); x.arc(px - 1.2, py - 1.2, 1.2, 0, 6.283); x.fillStyle = 'rgba(255,255,255,.7)'; x.fill(); }
    hits.push({ x: px, y: py, r: 6, tip: `<b>${esc(P.n)}</b><br><span class="dim">${P.dead ? 'Dead' : 'In your posse'}</span>` });
  }
  // the tracked quest: an arrow on the rim when it is off the map
  if (L.arrow) {
    const [px, py] = toS(L.arrow.x, L.arrow.z), d = Math.hypot(px - R, py - R), edge = R - 9;
    if (d - L.arrow.r * z > edge) {
      const ang = Math.atan2(py - R, px - R), ax = R + Math.cos(ang) * edge, ay = R + Math.sin(ang) * edge, pulse = 0.75 + 0.25 * Math.sin(now * 4);
      x.save(); x.translate(ax, ay); x.rotate(ang); x.globalAlpha = pulse;
      x.beginPath(); x.moveTo(8, 0); x.lineTo(-5, -6.5); x.lineTo(-2, 0); x.lineTo(-5, 6.5); x.closePath();
      x.lineWidth = 3; x.strokeStyle = '#120a04'; x.stroke(); x.fillStyle = L.arrow.done ? '#ffe86a' : '#ffc420'; x.fill(); x.restore();
      const m = Math.round(Math.hypot(L.arrow.x - s.x, L.arrow.z - s.z));
      hits.push({ x: ax, y: ay, r: 9, tip: L.arrow.tip + `<br><span class="dim">${m} yards away</span>` });
    }
  }
  x.restore();
  // you
  x.save(); x.translate(R, R); x.rotate(st.rot ? 0 : -s.ry + Math.PI);
  x.beginPath(); x.moveTo(0, -8); x.lineTo(5.5, 6); x.lineTo(0, 2.5); x.lineTo(-5.5, 6); x.closePath();
  x.lineWidth = 2.6; x.strokeStyle = '#120a04'; x.stroke(); const pg = x.createLinearGradient(0, -8, 0, 6); pg.addColorStop(0, '#fffbe8'); pg.addColorStop(1, '#ffc848'); x.fillStyle = pg; x.fill();
  x.restore();
  return { zoom: z, inB, under, hits };
};
MM.hits = () => hits;

// ---------------- names, colours and the clock ----------------
const ZONE_LVL = { zone: 'Levels 1 to 10', basin: 'Levels 11 to 20' };
const MAP_NAME = { zone: 'Sundown Reach', basin: 'Brimstone Basin' };
const HOSTILE = ['The Scorch', 'Red Kerchief Camp', 'Ashfall Camp', 'The Caldera', 'Brimstone Works', 'The Works Door', 'Gallows Flats'];
const TOWNS = ['Saltlick', 'Cinder Gap'];
MM.place = function () {
  const me = C.me, s = C.self, map = me.map;
  if (W.ROOMS && W.ROOMS[map]) { const d = Object.values(D.DUNGEONS || {}).find(d => d.map === map); return { n: d ? d.n : 'Underground', sub: 'Dungeon', lvl: d ? 'Levels ' + d.lo + ' to ' + d.hi : '', col: '#ffb060' }; }
  if (me.bg && D.BG) return { n: D.BG.n, sub: 'Battleground', lvl: '', col: '#ff6a4a' };
  const area = U.zoneName ? U.zoneName(s.x, s.z) : MAP_NAME[map] || 'Sundown Reach';
  const B = W.insideOf && W.FLOORS && W.FLOORS[map] ? W.insideOf(map, s.x, s.z) : null;
  const col = TOWNS.includes(area) ? '#8ee88a' : HOSTILE.includes(area) ? '#ff7a5a' : '#ffd860';
  if (B) { const nm = B.label || (B.kind === 'house' ? 'A Frontier House' : B.kind[0].toUpperCase() + B.kind.slice(1)); return { n: nm, sub: area, lvl: '', col }; }
  return { n: area, sub: area !== (MAP_NAME[map] || '') ? MAP_NAME[map] || '' : '', lvl: ZONE_LVL[map] || '', col, danger: HOSTILE.includes(area) };
};
MM.clock = function (t) {
  const h = Math.floor(t * 24), mi = Math.floor((t * 24 - h) * 60);
  return st.h24 ? String(h).padStart(2, '0') + ':' + String(mi).padStart(2, '0') : (h % 12 || 12) + ':' + String(mi).padStart(2, '0') + (h < 12 ? ' am' : ' pm');
};

// ---------------- the HUD piece ----------------
const ICON = {
  track: '<svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="6" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M14.5 14.5L20 20" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>',
  minus: '<svg viewBox="0 0 24 24"><path d="M5 12h14" stroke="currentColor" stroke-width="3.4" stroke-linecap="round"/></svg>',
  mail: '<svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="12" rx="1" fill="#efe4c8" stroke="#2a1a08" stroke-width="1.6"/><path d="M3 6l9 7 9-7" fill="none" stroke="#8a6a40" stroke-width="1.6"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M2 12c3-5 7-7 10-7s7 2 10 7c-3 5-7 7-10 7s-7-2-10-7z" fill="#f0e6cc" stroke="#2a1a08" stroke-width="1.5"/><circle cx="12" cy="12" r="4" fill="#3a7ad0"/><circle cx="12" cy="12" r="1.8" fill="#081020"/></svg>',
  sun: '<svg viewBox="0 0 24 24"><g stroke="#c87a10" stroke-width="2" stroke-linecap="round"><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"/></g><circle cx="12" cy="12" r="5" fill="#ffd040" stroke="#a06008" stroke-width="1.2"/></svg>',
  moon: '<svg viewBox="0 0 24 24"><path d="M15 3a9 9 0 1 0 6 13A7 7 0 0 1 15 3z" fill="#e8ecf8" stroke="#4a5070" stroke-width="1.3"/><circle cx="9" cy="13" r="1.2" fill="#b8bccc"/><circle cx="13" cy="17" r="0.9" fill="#b8bccc"/></svg>',
};
let box = null, cv = null, x2 = null, menu = null, dpr = 1, lastT = 0, lastKey = '', force = true;
function btn(cls, html, tip, onclick) {
  const b = el('button', 'mm-btn ' + cls, html); b.type = 'button';
  b.onmouseenter = (e) => U.tip && U.tip(typeof tip === 'function' ? tip() : tip, e); b.onmouseleave = () => U.tip && U.tip(null);
  b.onclick = (e) => { e.stopPropagation(); onclick && onclick(e); const A = sfx(); if (A && A.play) A.play('click'); };
  return b;
}
function setText(e, v) { if (e && e._v !== v) { e._v = v; e.textContent = v; } }
function show(e, on) { if (e && e._on !== on) { e._on = on; e.style.display = on ? '' : 'none'; } }
MM.zoomBy = function (d) { const z = Math.max(0, Math.min(ZOOMS.length - 1, st.z + d)); if (z === st.z) return false; st.z = z; save(); force = true; refreshButtons(); return true; };
function refreshButtons() {
  if (!box) return;
  $('.mm-zin', box).disabled = st.z >= ZOOMS.length - 1; $('.mm-zout', box).disabled = st.z <= 0;
  const any = TRACK.some(t => st.trk[t[0]]); $('.mm-track', box).classList.toggle('on', any);
}
MM.build = function () {
  box = $('#mini'); if (!box) return false;
  box.className = 'mm'; box.innerHTML = '';
  const zn = el('div', 'mm-zone', '<span></span>');
  zn.onmouseenter = (e) => { const p = MM.place(); U.tip && U.tip(`<b style="color:${p.col}">${esc(p.n)}</b>${p.sub ? `<br>${esc(p.sub)}` : ''}${p.lvl ? `<br><span class="dim">${esc(p.lvl)}</span>` : ''}${p.danger ? '<br><span class="red">Dangerous ground</span>' : ''}`, e); };
  zn.onmouseleave = () => U.tip && U.tip(null);
  const wrap = el('div', 'mm-wrap');
  dpr = Math.min(2, window.devicePixelRatio || 1);
  cv = MM.mkCanvas(Math.round(MAP * dpr), Math.round(MAP * dpr)); cv.className = 'mm-map'; x2 = cv.getContext('2d');
  const fr = MM.mkCanvas(Math.round(FR * dpr), Math.round(FR * dpr)); fr.className = 'mm-frame'; drawFrame(fr);
  wrap.append(cv, fr);
  const clock = el('div', 'mm-clock'); clock.title = '';
  clock.onclick = () => { st.h24 = st.h24 ? 0 : 1; save(); force = true; };
  clock.onmouseenter = (e) => U.tip && U.tip('<b>Time of day</b><br><span class="dim">Click for a ' + (st.h24 ? '12' : '24') + '-hour clock</span>', e); clock.onmouseleave = () => U.tip && U.tip(null);
  const day = btn('mm-day', ICON.sun, () => { const t = gfx() ? gfx().dayT : 0.5; return `<b>${t > 0.25 && t < 0.79 ? 'Daytime' : 'Night'}</b><br><span class="dim">${MM.clock(t)}</span>`; });
  const track = btn('mm-track', ICON.track, '<b>Tracking</b><br><span class="dim">Choose what shows on the minimap</span>', () => MM.menu());
  const zin = btn('mm-zin', ICON.plus, '<b>Zoom in</b><br><span class="dim">Or roll the mouse wheel over the map</span>', () => MM.zoomBy(1));
  const zout = btn('mm-zout', ICON.minus, '<b>Zoom out</b>', () => MM.zoomBy(-1));
  const mail = btn('mm-mail', ICON.mail, () => `<b>New mail</b><br><span class="dim">${C.me && C.me.mailN ? C.me.mailN + ' unread letter' + (C.me.mailN > 1 ? 's' : '') + '. ' : ''}Visit a mailbox to read ${C.me && C.me.mailN > 1 ? 'them' : 'it'}. Click to show mailboxes.</span>`, () => { st.trk.bank = 1; save(); force = true; refreshButtons(); });
  const eye = btn('mm-eye', ICON.eye, () => { const me = C.me || {}; const d = me.lfg && D.DUNGEONS && D.DUNGEONS[me.lfg]; return me.bgQ ? `<b>In line for ${esc(D.BG ? D.BG.n : 'the battleground')}</b><br><span class="dim">Click to open it</span>` : `<b>Looking for a posse</b><br><span class="dim">${d ? esc(d.n) : 'Dungeon Finder'}. Click to open it.</span>`; },
    () => { const me = C.me || {}; U.toggle(me.bgQ ? 'pvp' : 'finder', true); });
  show(mail, false); show(eye, false);
  wrap.append(clock, day, track, zin, zout, mail, eye);
  menu = el('div', 'mm-menu'); menu.style.display = 'none'; menu.onclick = (e) => e.stopPropagation();
  box.append(zn, wrap, menu);
  // the mouse over the map: names under the pointer, the wheel zooms
  const local = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * MAP / (r.width || MAP), (e.clientY - r.top) * MAP / (r.height || MAP)]; };
  cv.onmousemove = (e) => {
    const [lx, ly] = local(e); if (Math.hypot(lx - R, ly - R) > R) return U.tip && U.tip(null);
    const pts = hits.filter(h => Math.hypot(h.x - lx, h.y - ly) <= h.r).sort((a, b) => (a.area || 0) - (b.area || 0));
    U.tip && U.tip(pts.length ? pts.slice(0, 4).map(h => h.tip).join('<hr>') : null, e);
  };
  cv.onmouseleave = () => U.tip && U.tip(null);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); e.stopPropagation(); MM.zoomBy(e.deltaY < 0 ? 1 : -1); }, { passive: false });
  document.addEventListener('mousedown', (e) => { if (menu && menu.style.display !== 'none' && !menu.contains(e.target) && !$('.mm-track', box).contains(e.target)) menu.style.display = 'none'; });
  refreshButtons(); force = true;
  return true;
};
MM.menu = function (open) {
  if (!menu) return;
  const on = open == null ? menu.style.display === 'none' : open;
  menu.style.display = on ? 'block' : 'none'; if (!on) return;
  menu.innerHTML = '<div class="mm-mt">Show on the minimap</div><div class="dim small">Quest givers, quest areas, your posse and dungeon doors always show.</div>';
  const row = (label, note, val, set, ico) => {
    const r = el('label', 'mm-row'); const c = el('input'); c.type = 'checkbox'; c.checked = !!val;
    c.onchange = () => { set(c.checked ? 1 : 0); save(); force = true; refreshButtons(); };
    const ic = el('span', 'mm-ri'); if (ico) { const sp = sprite(ico); if (sp.toDataURL) { try { ic.style.backgroundImage = `url(${sp.toDataURL()})`; } catch (e) { } } }
    r.append(c, ic, el('span', 'mm-rt', `${esc(label)}${note ? `<small>${esc(note)}</small>` : ''}`)); menu.append(r); return c;
  };
  const IC = { vendor: 'vendor', trainer: 'trainer', travel: 'travel', bank: 'bank', nodes: 'ore' };
  for (const [k, n, d] of TRACK) row(n, d, st.trk[k], (v) => { st.trk[k] = v; }, IC[k]);
  menu.append(el('hr'));
  row('Rotate the minimap', 'Keep the way you face at the top', st.rot, (v) => { st.rot = v; });
  row('24-hour clock', '', st.h24, (v) => { st.h24 = v; });
};
// once per frame from the HUD; the map itself redraws up to 30 times a second, or at once after a change
MM.frame = function () {
  if (!C.self || !C.me) return;
  if (!box || !box.isConnected) { if (!MM.build()) return; }
  const now = (window.performance ? performance.now() : Date.now()) / 1000, s = C.self;
  const key = [Math.round(s.x * 4), Math.round(s.z * 4), Math.round(s.ry * 40), C.me.map, gfx() ? gfx().mapRev | 0 : 0].join(',');
  if (force || (now - lastT >= 1 / 30 && (key !== lastKey || now - lastT >= 0.25))) {
    lastT = now; lastKey = key; force = false;
    x2.setTransform(dpr, 0, 0, dpr, 0, 0); MM.render(x2, { now });
  }
  const p = MM.place(), zs = $('.mm-zone span', box); setText(zs, p.n); if (zs._c !== p.col) { zs._c = p.col; zs.style.color = p.col; }
  const t = gfx() ? gfx().dayT : 0.5; setText($('.mm-clock', box), MM.clock(t));
  const dayB = $('.mm-day', box), isDay = t > 0.25 && t < 0.79; if (dayB._d !== isDay) { dayB._d = isDay; dayB.innerHTML = isDay ? ICON.sun : ICON.moon; dayB.classList.toggle('night', !isDay); }
  show($('.mm-mail', box), !!(C.me.mailN));
  show($('.mm-eye', box), !!(C.me.lfg || C.me.bgQ));
};
MM.redraw = () => { force = true; };

// ---------------- the quest tracker: click a quest to follow it with the edge arrow ----------------
const prevRT = U.renderTracker;
U.renderTracker = function () {
  if (prevRT) prevRT();
  const tb = $('#tracker'); if (!tb || !C.me) return;
  const ids = Object.keys(C.me.q || {}), hs = tb.querySelectorAll('h4'), tq = MM.tracked();
  hs.forEach((h, i) => { const id = ids[i]; if (!id) return; h.dataset.q = id; h.classList.toggle('mm-trk', id === tq); h.title = id === st.tq ? 'Followed on the minimap. Click to stop.' : 'Click to follow this quest on the minimap'; });
  if (!tb._mm) {
    tb._mm = true;
    tb.addEventListener('click', (e) => { const h = e.target.closest && e.target.closest('h4[data-q]'); if (!h) return; st.tq = st.tq === h.dataset.q ? '' : h.dataset.q; save(); force = true; U.renderTracker(); });
  }
};
})();
