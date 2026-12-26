// SUNDOWN REACH - professions window (K), trainers, the bank vault, gather node models.
(function () {
'use strict';
const D = WWD, U = UI, $ = (s, r) => (r || document).querySelector(s);
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
U.keyWin = U.keyWin || {}; U.keyWin.k = 'craft';
U.microExtra = (U.microExtra || []).concat([['craft', 'K', 'Professions']]);

const countMat = (id) => D.countIn(C.me.bags, id);   // 0.58: stand-ins count
// ---- 0.31 professions window: a tab per craft, recipes coloured by difficulty, forge check, plans, Create x N ----
let ptab = null, haveOnly = false, hideGrey = false; const forCls = {}, qty = {};
const sampleCache = {};
function sample(rid, cls) {
  const R = D.RECIPES[rid], o = R.out, key = rid + ':' + cls; if (sampleCache[key]) return sampleCache[key];
  const it = D.makeItem(D.rng(rid.length * 977 + 13), o.l, o.q, o.gear, o.sh ? 'warden' : cls, null, { at: o.at, shield: o.sh ? true : (o.gear === 'offhand' ? false : undefined), bind: o.q >= 3 ? 'bop' : 'boe' });
  it.k = 'gear'; it.crafted = '?'; it.n = o.gear === 'weapon' ? R.n.replace('Weapon', it.base || 'Weapon') : R.n; return (sampleCache[key] = it);
}
const nearStation = (k) => C.me && C.self && D.stationNear && D.stationNear(k, C.me.map, C.self.x, C.self.z);
function craftable(rid) { const R = D.RECIPES[rid]; let n = 99; for (const m in R.m) n = Math.min(n, Math.floor(countMat(m) / R.m[m])); return n; }
function drawCraft(o) {
  const me = C.me; if (!me) return; const pr = me.prof || {}, caps = me.caps || {};
  const list = o.body.querySelector('.reclist'), keep = list && list.dataset.p === ptab ? list.scrollTop : 0;
  o.body.innerHTML = '';
  const crafts = Object.keys(D.PROFS).filter(k => k in pr && !D.PROFS[k].gather), gathers = Object.keys(D.PROFS).filter(k => k in pr && D.PROFS[k].gather);
  if (!ptab || !(ptab in pr) || D.PROFS[ptab].gather) ptab = crafts[0] || null;
  // gathering skills, compact
  const gb = el('div', 'gathrow');
  for (const k of gathers) { const cap = caps[k] || D.skillCap(me.l); gb.append(el('span', 'small', `${window.ICONS ? ICONS.html('p_' + k, 'pi') : ''}${D.PROFS[k].n} <b>${pr[k]}</b>/${cap}<span class="skillbar mini"><i style="width:${Math.min(100, pr[k] / cap * 100)}%"></i></span>`)); }
  o.body.append(gb);
  if (!crafts.length) {
    o.body.append(el('p', 'dim small', 'You know no crafts yet. Learn two of: Smithing (Bess Ironside), Leatherworking (Wendell Crane), Tailoring (Clementine Pruitt) or Tonic Brewing (Doc Mabry) in Saltlick, or from the trade teachers in Catskill Landing and New York City, $1.00 each.'));
    return;
  }
  const tb = el('div', 'prow small shoptabs');
  for (const k of crafts) { const b = el('button', 'btn' + (k === ptab ? '' : ' ghost'), D.PROFS[k].n); b.onclick = () => { ptab = k; drawCraft(o); }; tb.append(b); }
  o.body.append(tb);
  const P = D.PROFS[ptab], sk = pr[ptab], cap = caps[ptab] || D.skillCap(me.l), ex = me.expert && me.expert[ptab];
  const head = el('div', 'profhead');
  head.append(el('div', 'prow', `<b>${window.ICONS ? ICONS.html('p_' + ptab, 'pi') : ''}${P.n}${ex ? ' <span class="g small">Expert</span>' : ''}</b><span>${sk} / ${cap}</span>`), el('div', 'skillbar', `<i style="width:${Math.min(100, sk / cap * 100)}%"></i>`));
  const ms = me.master && me.master[ptab];
  if (D.MASTER && D.masterable(ptab) && (ex || P.gather) && !ms && sk >= 200 && cap <= 200) head.append(el('div', 'dim small', `Your skill is capped at 200. Train Master ${P.n} with Philomena Ashby at Furnace Creek in Death Valley (level ${D.MASTER.lvl}, skill ${D.MASTER.skill}, ${D.money(D.MASTER.cost)}).`));
  if (ms) head.append(el('div', 'g small', 'Master ' + P.n + ': your skill can rise to ' + cap + ' at your level, and 300 at level 60.'));
  if (P.expert && !ex) head.append(el('div', 'dim small', sk >= cap && cap >= 100 ? `Your skill is capped. Train Expert ${P.n} ${P.expert === 'charmer' || P.expert === 'lapidary' || P.expert === 'mabry' ? 'from your ' + P.n + ' teacher in any capital' : 'in Cinder Gap'} (level ${D.EXPERT.lvl}, skill ${D.EXPERT.skill}, ${D.money(D.EXPERT.cost)}).` : `Skill stops at 100 until you train Expert ${P.expert === 'charmer' || P.expert === 'lapidary' || P.expert === 'mabry' ? 'from your ' + P.n + ' teacher in any capital' : 'in Cinder Gap'} (level ${D.EXPERT.lvl}, skill ${D.EXPERT.skill}).`));
  if (P.station) { const st = nearStation(P.station); head.append(el('div', 'small ' + (st ? 'g' : 'red'), st ? 'At the ' + st.n + '.' : 'Smithing needs a forge and anvil: Saltlick, Cinder Gap, Phoenix, Catskill Landing or New York City.')); }
  if (me.cq > 0) { const q = el('div', 'prow small', `<span class="g">Creating, ${me.cq} more after this one</span>`); const sb = el('button', 'btn ghost', 'Stop'); sb.onclick = () => C.send({ c: 'stop' }); q.append(sb); head.append(q); }
  o.body.append(head);
  const ft = el('div', 'prow small recfilter');
  const mk = (label, val, set) => { const l = el('label'); const c = el('input'); c.type = 'checkbox'; c.checked = val; c.onchange = () => { set(c.checked); drawCraft(o); }; l.append(c, document.createTextNode(' ' + label)); return l; };
  ft.append(mk('Have materials', haveOnly, v => haveOnly = v), mk('Hide grey', hideGrey, v => hideGrey = v));
  o.body.append(ft);
  const box = el('div', 'reclist'); box.dataset.p = ptab;
  const ids = Object.keys(D.RECIPES).filter(id => D.RECIPES[id].p === ptab).sort((a, b) => D.RECIPES[a].s - D.RECIPES[b].s);
  let lastTier = -1, shown = 0;
  const atSt = !P.station || !!nearStation(P.station);
  for (const rid of ids) {
    const R = D.RECIPES[rid], known = !R.plan || (me.plans && me.plans[rid]), can = craftable(rid);
    const col = D.recipeColor ? D.recipeColor(sk, R.s) : '#ddd';
    if (haveOnly && (!can || sk < R.s || !known)) continue;
    if (hideGrey && sk >= R.s + 45) continue;
    const tier = R.s >= 100 ? 1 : 0;
    if (tier !== lastTier) { box.append(el('div', 'shophd', tier ? 'Expert recipes · Cinder Gap materials' : 'Apprentice and Journeyman')); lastTier = tier; }
    shown++;
    const ok = sk >= R.s && known;
    const oi = R.out.gear ? U.itemIcon(sample(rid, forCls[rid] || me.cls)) : R.out.con ? U.itemIcon({ k: 'con', id: R.out.con }) : R.out.bag ? U.itemIcon({ k: 'bag', sz: R.out.bag }) : '';
    const qc = R.out.gear ? D.RARITY[R.out.q].c : '#ddd';
    const mats = Object.keys(R.m).map(m => { const h = countMat(m), M = D.MATS[m]; return `<span class="ing" style="color:${h >= R.m[m] ? '#9d9' : '#d77'}">${window.ICONS && ICONS.has('i_mat_' + m) ? ICONS.html('i_mat_' + m) : (M.icon || '')}${M.n} ${h}/${R.m[m]}</span>`; }).join(' ');
    const note = !known ? `<span class="red small">${R.pc ? 'Plans sold by ' + (D.PROFS[R.p].expert === 'kettle' ? 'Josiah Kettle' : 'Ines Navarro') + ' in Cinder Gap' : 'Plans found on dangerous foes'}</span>` : sk < R.s ? `<span class="red small">Requires ${P.n} ${R.s}</span>` : '';
    const r = el('div', 'rec craft' + (ok ? '' : ' no'), `<div class="prow"><span class="rname"><span class="cell xs" style="border-color:${qc}">${oi}</span><span><b style="color:${ok ? col : '#999'}">${esc(R.n)}</b>${R.reg ? ' <span class="small regtag">' + esc((D.REGIONS[R.reg] || {}).n || R.reg) + '</span>' : R.trophy ? ' <span class="small regtag">Trophy craft</span>' : ''} <span class="dim small">(${R.s})</span>${R.out.l && R.out.gear ? `<br><small class="dim">Level ${R.out.l} ${esc(D.SLOT_NAMES[R.out.gear] || '')}${R.out.at ? ' · ' + D.ARMOR_TYPES[R.out.at].n : ''}${R.out.sh ? ' · Shield' : ''}</small>` : ''}</span></span></div><div class="mats">${mats}</div>${note}`);
    if (R.out.gear) { const nm = r.querySelector('.rname'); nm.onmouseenter = (ev) => U.tip(U.itemTip(sample(rid, forCls[rid] || me.cls), true) + '<div class="dim small">Stats vary a little from piece to piece.</div>', ev); nm.onmouseleave = () => U.tip(null); }
    if (ok) {
      const ctl = el('span', 'recctl');
      if (R.out.gear === 'weapon') {
        const sel = el('select', 'small'); for (const c of D.CLASS_LIST) { const op = el('option', null, D.CLASSES[c].name); op.value = c; if ((forCls[rid] || me.cls) === c) op.selected = true; sel.append(op); }
        sel.title = 'Which class this weapon is for'; sel.onchange = () => { forCls[rid] = sel.value; drawCraft(o); }; ctl.append(sel);
      }
      const n = el('input', 'qty'); n.type = 'number'; n.min = 1; n.max = 20; n.value = Math.max(1, Math.min(qty[rid] || 1, Math.max(1, can))); n.onchange = () => { qty[rid] = Math.max(1, Math.min(20, n.value | 0)); };
      const all = el('button', 'btn ghost', 'All'); all.disabled = can < 2; all.onclick = () => { qty[rid] = Math.min(20, can); n.value = qty[rid]; };
      const b = el('button', 'btn' + (can && atSt ? '' : ' ghost'), 'Create'); b.disabled = !can || !atSt;
      b.onclick = () => { const k = Math.max(1, Math.min(20, n.value | 0, can)); const m = { c: 'craft', r: rid, n: k }; if (R.out.gear === 'weapon') m.cls = forCls[rid] || me.cls; C.send(m); };
      ctl.append(n, all, b); r.querySelector('.prow').append(ctl);
    }
    box.append(r);
  }
  if (!shown) box.append(el('p', 'dim small', haveOnly ? 'Nothing you have the materials for. Untick "Have materials" to see every recipe.' : 'No recipes.'));
  o.body.append(box); box.scrollTop = keep;
  const known = Object.keys(pr).filter(k => !D.PROFS[k].gather);
  if (known.length < D.CRAFT_MAX) o.body.append(el('p', 'dim small', 'You can learn ' + (D.CRAFT_MAX - known.length) + ' more craft: Bess Ironside (Smithing), Wendell Crane (Leatherworking), Clementine Pruitt (Tailoring) or Doc Mabry (Tonic Brewing) in Saltlick, or the trade teachers in Catskill Landing and New York City.'));
}
const prevExtra = U.extraWin;
U.extraWin = function (name) {
  if (prevExtra) prevExtra(name);
  if (name === 'craft') U.win('craft', 'Professions', null, drawCraft, 460);
  if (name === 'bank') U.win('bank', 'Your Vault', null, (o) => {
    const me = C.me, bank = me.bank || [];
    o.body.innerHTML = `<div class="dim">${bank.length} / ${D.BANK} · click to take out; click items in your bags to store them</div><div class="grid"></div>`;
    const g = $('.grid', o.body);
    for (let i = 0; i < D.BANK; i++) {
      const it = bank[i]; const c = el('div', 'cell', it ? `<span>${U.itemIcon(it)}</span>${it.c > 1 ? `<small>${it.c}</small>` : ''}` : '');
      if (it) { c.style.borderColor = U.itemCol(it); c.onmouseenter = (e) => U.tip(U.itemTip(it), e); c.onmouseleave = () => U.tip(null); c.onclick = () => { U.tip(null); C.send({ c: 'withdraw', i }); }; }
      g.append(c);
    }
  }, 320);
};
// trainers and the banker
const prevDlg = U.dlgExtra;
U.dlgExtra = function (ty, n, body, npc) {
  if (prevDlg) prevDlg(ty, n, body, npc);
  const pk = Object.keys(D.PROFS).find(k => D.PROFS[k].trainer === ty);
  if (pk) {
    const P = D.PROFS[pk], pr = C.me.prof || {};
    body.append(el('p', 'small', esc(P.d)));
    if (pk in pr) { body.append(el('p', 'g small', 'You know ' + P.n + ' (' + pr[pk] + '). Press K to craft.')); const b = el('button', 'btn ghost wide', 'Unlearn ' + P.n); b.onclick = () => { if (b.dataset.sure) { C.send({ c: 'unlearn', p: pk }); U.toggle('dlg', false); } else { b.dataset.sure = 1; b.textContent = 'Click again: your ' + P.n + ' skill will be lost'; } }; body.append(b); }
    else { const b = el('button', 'btn wide', 'Learn ' + P.n + ' ($1.00)'); b.onclick = () => { C.send({ c: 'learn', p: pk }); U.toggle('dlg', false); }; body.append(b); }
  }
  if (D.isBanker ? D.isBanker(ty) : ty === 'fenn') { const b = el('button', 'btn wide', 'Open your vault'); b.onclick = () => { U.toggle('dlg', false); U.bankOpen = true; U.bankNpc = npc.id; U.toggle('bank', true); U.toggle('bags', true); }; body.append(b); }
};
window.EXTRA_EVENTS = window.EXTRA_EVENTS || {};
EXTRA_EVENTS.skill = (ev) => { U.log('Your ' + D.PROFS[ev.p].n + ' skill rises to ' + ev.v + '.', 'lvl'); };
const prevFrame = U.frame;
U.frame = function (dt) {
  prevFrame(dt);
  if (U.bankOpen) { const e = C.ents.get(U.bankNpc); const open = U.isOpen('bank'); if (!open || !e || !e.s || Math.hypot(e.s.x - C.self.x, e.s.z - C.self.z) > 12) { U.bankOpen = false; U.toggle('bank', false); } }
};
U.npcMarkExtra = (e) => (D.isBanker ? D.isBanker(e.info.ty) : e.info.ty === 'fenn') ? '$' : Object.keys(D.PROFS).some(k => D.PROFS[k].trainer === e.info.ty || D.PROFS[k].expert === e.info.ty) ? '✦' : '';

// gather node models: shared geometry and materials (one set for all nodes)
const T = THREE, G = {};
function shared() {
  if (G.rock) return G;
  G.rock = new T.DodecahedronGeometry(0.9, 0); G.fleck = new T.OctahedronGeometry(0.22, 0); G.bush = new T.IcosahedronGeometry(0.55, 0); G.stem = new T.CylinderGeometry(0.03, 0.04, 0.7, 4); G.bloom = new T.SphereGeometry(0.16, 6, 4);
  G.mRock = new T.MeshLambertMaterial({ color: 0x5a4c40, flatShading: true });
  G.mCopper = new T.MeshLambertMaterial({ color: 0xd08a4a, emissive: 0x3a1a00 }); G.mSilver = new T.MeshLambertMaterial({ color: 0xd8e4f0, emissive: 0x202830 });
  G.mSage = new T.MeshLambertMaterial({ color: 0x8aa870, flatShading: true }); G.mStem = new T.MeshLambertMaterial({ color: 0x4a6a40 });
  G.mGhost = new T.MeshBasicMaterial({ color: 0x9fe8ff });
  return G;
}
const baseModel = GFX.makeModel;
// 0.58: every region's veins and herbs: a vein is a rock flecked with its ore's colour, an herb a low bush (plain
// herbs) or a stand of bright blooms (the rare ones), in that herb's colour
const tinted = {};
const tint = (col, basic) => { const k = col + (basic ? 'b' : ''); return tinted[k] || (tinted[k] = basic ? new T.MeshBasicMaterial({ color: col }) : new T.MeshLambertMaterial({ color: col, flatShading: true, emissive: new T.Color(col).multiplyScalar(0.18) })); };
GFX.makeModel = function (info) {
  if (info.k !== 'o' || !D.NODE_TYPES[info.ty]) return baseModel(info);
  const g = new T.Group(), s = shared(), N = D.NODE_TYPES[info.ty], M = D.MATS[N.mat] || {}, kind = M.as || info.ty;
  if (N.reg) {
    const col = M.col || '#c0a070';
    if (N.prof === 'prospecting') {
      const r = new T.Mesh(s.rock, s.mRock); r.scale.set(1.2, 0.8, 1); r.position.y = 0.4; g.add(r);
      const fm = tint(col);
      for (const p of [[0.6, 0.7, 0.3], [-0.4, 0.8, 0.5], [0.1, 1.05, -0.4], [-0.6, 0.5, -0.3], [0.3, 0.45, -0.6]]) { const f = new T.Mesh(s.fleck, fm); f.position.set(p[0], p[1], p[2]); g.add(f); }
      g.userData.h = 1.4;
    } else if (kind === 'sage') {
      for (let i = 0; i < 3; i++) { const a = i / 3 * 6.28, b = new T.Mesh(s.bush, tint(col)); b.position.set(Math.cos(a) * 0.35, 0.35, Math.sin(a) * 0.35); b.scale.setScalar(0.8 + (i % 2) * 0.3); g.add(b); }
      g.userData.h = 1.0;
    } else {
      for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28, st = new T.Mesh(s.stem, s.mStem); st.position.set(Math.cos(a) * 0.25, 0.35, Math.sin(a) * 0.25); g.add(st); const bl = new T.Mesh(s.bloom, tint(col, true)); bl.position.set(Math.cos(a) * 0.25, 0.72, Math.sin(a) * 0.25); g.add(bl); }
      g.userData.h = 1.0;
    }
    g.userData.obj = true; g.userData.spin = 0; return g;
  }
  if (info.ty === 'copper' || info.ty === 'silver') {
    const r = new T.Mesh(s.rock, s.mRock); r.scale.set(1.2, 0.8, 1); r.position.y = 0.4; g.add(r);
    const fm = info.ty === 'copper' ? s.mCopper : s.mSilver;
    for (const p of [[0.6, 0.7, 0.3], [-0.4, 0.8, 0.5], [0.1, 1.05, -0.4], [-0.6, 0.5, -0.3]]) { const f = new T.Mesh(s.fleck, fm); f.position.set(p[0], p[1], p[2]); g.add(f); }
    g.userData.h = 1.4;
  } else {
    const n = info.ty === 'ghost' ? 5 : 3;
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.28;
      if (info.ty === 'sage') { const b = new T.Mesh(s.bush, s.mSage); b.position.set(Math.cos(a) * 0.35, 0.35, Math.sin(a) * 0.35); b.scale.setScalar(0.8 + (i % 2) * 0.3); g.add(b); }
      else { const st = new T.Mesh(s.stem, s.mStem); st.position.set(Math.cos(a) * 0.25, 0.35, Math.sin(a) * 0.25); g.add(st); const bl = new T.Mesh(s.bloom, s.mGhost); bl.position.set(Math.cos(a) * 0.25, 0.72, Math.sin(a) * 0.25); g.add(bl); }
    }
    g.userData.h = 1.0;
  }
  g.userData.obj = true; g.userData.spin = 0;
  return g;
};
})();
