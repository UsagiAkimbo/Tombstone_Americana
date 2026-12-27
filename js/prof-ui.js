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

// gather node models (0.73): chunky painted veins and herbs; one set of geometry per node type, shared by its nodes
const T = THREE, built = {};
const seeded = (name) => { let h = 2166136261; for (const c of String(name)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822519) + 374761393 | 0) >>> 0) / 4294967296; };
const tone = (col, k, to) => { const c = new T.Color(col); if (to != null) c.lerp(new T.Color(to), k); else c.multiplyScalar(k); return c.getHex(); };
// a vein: a knot of boulders split by seams, with the ore standing out of it in its own colour
function veinGeo(col, seed, rockCol, big) {
  const k = GFX.propKit(), ores = [0, 1, 2, 3].map(() => GFX.propKit()), r = seeded(seed), W = big || 1;
  // the ore is painted in light and shade only: each cluster's material carries the ore's own colour
  const pale = () => tone(0xffffff, 0.72 + r() * 0.28);
  k.rock(rockCol, 0.82, [0, 0.42, 0], [1.2 * W, 0.82, 1.0 * W], 0.22, r() * 6);
  k.rock(tone(rockCol, 1.25), 0.5, [-0.55 * W, 0.34, 0.34], [1, 0.95, 1], 0.16, r() * 6);
  k.rock(tone(rockCol, 0.85), 0.46, [0.6 * W, 0.28, -0.3], [1.05, 0.8, 1], 0.16, r() * 6);
  for (let i = 0; i < 5; i++) { const a = i * 1.35 + r(), s = 0.09 + r() * 0.1; k.rock(tone(rockCol, 1.1 + r() * 0.3), s, [Math.cos(a) * 1.05 * W, s * 0.5, Math.sin(a) * 0.9 * W], null, 0.05, a); }
  const spikes = r() < 0.55;
  const spots = [[0.5, 0.82, 0.34], [-0.34, 1.0, 0.24], [0.1, 1.05, -0.3], [-0.72, 0.6, -0.12], [0.34, 0.5, 0.72], [0.78, 0.46, -0.28], [-0.5, 0.5, 0.66], [-0.1, 0.72, -0.72]];
  spots.forEach((p, i) => {
    const o = ores[i % 4];
    const out = new T.Vector3(p[0], p[1] - 0.25, p[2]).normalize(), at = new T.Vector3(p[0] * W, p[1], p[2] * W);
    for (let n = 0; n < (i < 3 ? 3 : 2); n++) {
      const d = out.clone().add(new T.Vector3(r() - 0.5, r() * 0.5, r() - 0.5).multiplyScalar(n ? 1.1 : 0.2)).normalize();
      const L = (n ? 0.17 : 0.3) + r() * 0.12, w = L * (spikes ? 0.27 : 0.46);
      const c = pale(), c2 = n % 2 ? 0xffffff : 0xd8d8d8;
      if (spikes) {                              // prism with a point
        const tip = at.clone().addScaledVector(d, L), end = at.clone().addScaledVector(d, L + w * 1.7);
        o.stick(n % 2 ? c2 : c, at.toArray(), tip.toArray(), w, w * 0.92, 5);
        o.stick(c2, tip.toArray(), end.toArray(), w * 0.92, 0.004, 5);
      } else o.nug(n ? c : c2, w * 1.25, at.clone().addScaledVector(d, L * 0.45).toArray(), [r() * 3, r() * 3, r() * 3], [1, 0.85, 1.1]);
    }
    k.nug(tone(col, 0.75), 0.09, [p[0] * 0.93 * W, p[1] * 0.78, p[2] * 1.05 * W], [r() * 3, r(), r() * 3], [1.7, 0.3, 0.6]);   // seam
  });
  return { rock: k.geometry({ grad: 0.6 }).scale(0.87, 0.87, 0.87), ores: ores.map(o => o.geometry({ grad: 0.25, facet: true }).scale(0.87, 0.87, 0.87)) };
}
const oreMats = {};
GFX.veinModel = function (key, col, rockCol, big) {
  const G = built[key] || (built[key] = veinGeo(col, key, rockCol || 0x7a6250, big)), hot = key === 'brimiron';
  const mat = oreMats[key] || (oreMats[key] = hot ? new T.MeshBasicMaterial({ color: col, vertexColors: true }) : new T.MeshLambertMaterial({ color: col, vertexColors: true, flatShading: true, emissive: new T.Color(col).multiplyScalar(0.22) }));
  const g = new T.Group(); g.add(GFX.propMesh(G.rock, 'lit', false));
  for (const geo of G.ores) { const m = new T.Mesh(geo, mat); m.castShadow = false; g.add(m); }
  g.userData.h = 1.4; g.userData.obj = true; g.userData.spin = 0; return g;
};
// a leaf or petal: a flattened diamond from a point, toward yaw, raised by pitch
function blade(kit, col, at, yaw, pitch, len, wide) {
  const d = [Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), Math.cos(pitch) * Math.sin(yaw)];
  kit.add(new T.OctahedronGeometry(1, 0), col, [at[0] + d[0] * len / 2, at[1] + d[1] * len / 2, at[2] + d[2] * len / 2], [0, -yaw, pitch, 'YZX'], [len / 2, wide * 0.3, wide / 2]);
}
// a bush herb: woody stems, a mound of leaves and pale flower spikes
function bushGeo(col, seed) {
  const k = GFX.propKit(), leaf = GFX.propKit(), tip = GFX.propKit(), r = seeded(seed);
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + r(); k.stick(0x7a5a38, [Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1], [Math.cos(a) * 0.42, 0.36 + r() * 0.2, Math.sin(a) * 0.42], 0.055, 0.02, 4); }
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + r(); k.rock(0x8a745a, 0.1 + r() * 0.07, [Math.cos(a) * 0.62, 0.04, Math.sin(a) * 0.62], [1, 0.7, 1], 0.05, a); }
  const clumps = [[0, 0.56, 0, 0.3], [0.36, 0.38, 0.1, 0.25], [-0.28, 0.4, 0.28, 0.25], [-0.2, 0.36, -0.36, 0.24], [0.2, 0.34, -0.34, 0.22]];
  for (const [x, y, z, s] of clumps) {
    leaf.add(new T.IcosahedronGeometry(s * 0.68, 0), tone(col, 0.55), [x, y - 0.04, z], null, [1, 0.8, 1]);
    for (let i = 0; i < 9; i++) { const a = i * 2.4 + r(), p = -0.15 + r() * 1.2; blade(leaf, tone(col, i % 3 ? 0.85 + r() * 0.3 : 0.35, i % 3 ? null : 0xf0ffd0), [x + Math.cos(a) * s * 0.3, y + Math.sin(p) * s * 0.3, z + Math.sin(a) * s * 0.3], a, p, s * (0.9 + r() * 0.35), s * 0.45); }
  }
  for (let i = 0; i < 7; i++) {
    const a = i * 0.9 + r(), d = i ? 0.2 + r() * 0.3 : 0, x = Math.cos(a) * d, z = Math.sin(a) * d, y = 0.92 - d * 0.55 + r() * 0.1;
    k.stick(0x8a9a60, [x * 0.7, y - 0.28, z * 0.7], [x, y, z], 0.018, 0.012, 3);
    for (let n = 0; n < 3; n++) tip.nug(tone(col, 0.55, 0xfff4c8), 0.055 - n * 0.012, [x, y + n * 0.06, z], [0, a + n, 0], [1, 1.25, 1]);
  }
  return [k.geometry(), leaf.geometry({ grad: 0.6 }), tip.geometry({ grad: 0.1, facet: true })].map(x => x.scale(1, 0.87, 1));
}
// a stand of blooms: bent stems, six-petalled heads that glow, a rosette of leaves at the foot
function bloomGeo(col, seed) {
  // ten meshes, as before: a stem and a head for each of the five blooms
  const stems = [0, 1, 2, 3, 4].map(() => GFX.propKit()), heads = [0, 1, 2, 3, 4].map(() => GFX.propKit()), r = seeded(seed);
  const k = stems[0];
  for (let i = 0; i < 12; i++) { const a = i * 0.53 + r() * 0.4; blade(stems[i % 5], tone(0x5a8a48, 0.8 + r() * 0.45), [Math.cos(a) * 0.08, 0.04 + (i % 3) * 0.03, Math.sin(a) * 0.08], a, 0.2 + (i % 3) * 0.22, 0.34 + r() * 0.14, 0.16); }
  for (let i = 0; i < 3; i++) { const a = i * 2.3; k.rock(0x7a685a, 0.08 + r() * 0.05, [Math.cos(a) * 0.36, 0.03, Math.sin(a) * 0.36], [1, 0.7, 1], 0.04, a); }
  for (let i = 0; i < 5; i++) {
    const leaf = stems[i], bl = heads[i];
    const a = i / 5 * 6.28, h = 0.62 + (i % 3) * 0.1, mid = [Math.cos(a) * 0.14, h * 0.55, Math.sin(a) * 0.14], top = [Math.cos(a) * 0.29, h, Math.sin(a) * 0.29];
    leaf.stick(0x4a7a3a, [Math.cos(a) * 0.08, 0, Math.sin(a) * 0.08], mid, 0.032, 0.026, 4); leaf.stick(0x6a9a48, mid, top, 0.026, 0.018, 4);
    blade(leaf, 0x78a850, mid, a + 1.6, 0.5, 0.2, 0.09);
    for (let n = 0; n < 6; n++) { const b = n / 6 * 6.28 + i; blade(bl, tone(col, n % 2 ? 0.0 : 0.45, 0xffffff), top, b, 0.3, 0.19, 0.1); }
    bl.nug(tone(col, 0.7, 0xffc830), 0.055, [top[0], top[1] + 0.04, top[2]]);
    bl.nug(tone(col, 0.5, 0xffffff), 0.022, [top[0] * 1.3, top[1] + 0.16 + r() * 0.1, top[2] * 1.3]);   // drifting mote
  }
  return [...stems.map(x => x.geometry()), ...heads.map(x => x.geometry({ grad: 0.1, facet: true }))].map(x => x.scale(0.82, 0.84, 0.82));
}
const baseModel = GFX.makeModel;
// 0.58: every region's veins and herbs: a vein is a rock flecked with its ore's colour, an herb a low bush (plain
// herbs) or a stand of bright blooms (the rare ones), in that herb's colour
GFX.makeModel = function (info) {
  if (info.k !== 'o' || !D.NODE_TYPES[info.ty]) return baseModel(info);
  const N = D.NODE_TYPES[info.ty], M = D.MATS[N.mat] || {}, kind = M.as || info.ty;
  const vein = N.reg ? N.prof === 'prospecting' : info.ty === 'copper' || info.ty === 'silver';
  const bush = N.reg ? kind === 'sage' : info.ty === 'sage';
  const col = N.reg ? M.col || '#c0a070' : { copper: '#e08a40', silver: '#cfe0f4', sage: '#8cac74', ghost: '#9fe8ff' }[info.ty] || M.col || '#9fe8ff';
  if (vein) return GFX.veinModel(info.ty, col);
  const G = built[info.ty] || (built[info.ty] = (bush ? bushGeo : bloomGeo)(col, info.ty));
  const g = new T.Group(); 
  if (bush) g.add(GFX.propMesh(G[0], 'lit', false), GFX.propMesh(G[1], N.reg ? col : 'lit', false), GFX.propMesh(G[2], col, false));
  else G.forEach((geo, i) => g.add(GFX.propMesh(geo, i === 0 ? 'lit' : i < 5 ? col : 'glow', false)));
  g.userData.h = 1.0; g.userData.obj = true; g.userData.spin = 0;
  return g;
};
})();
