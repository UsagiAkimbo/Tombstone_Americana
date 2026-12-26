// SUNDOWN REACH - 0.60: the Item Codex (X). Every item in the game in one place, the way WoW's item database is
// browsed: 142,820 pieces of gear (193 bases, each at every level to the cap (60 since 0.66) in 37 qualities and suffixes, each with its own finish
// and name) and 1,761 general items (junk, trade goods, food, fish, keepsakes, plans and named loot). Filter by slot,
// armour type, quality and level, or search by name; hover for the full tooltip, as the item would drop.
(function () {
'use strict';
const D = WWD, U = UI, esc = U.esc;
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
U.keyWin = U.keyWin || {}; U.keyWin.x = 'codex';
U.microExtra = (U.microExtra || []).concat([['codex', 'X', 'Item Codex']]);
const QN = ['Common', 'Uncommon', 'Rare', 'Epic'], QC = ['q1', 'q2', 'q3', 'q4'];
const PER = 40;
const st = { tab: 'gear', slot: '', at: '', q: -1, lo: 1, hi: (D.CATALOG && D.CATALOG.levels) || 60, text: '', page: 0, gcat: '' };
let names = null, general = null;
// every gear name, made once when somebody first searches (about a quarter of a second)
function allNames() {
  if (names) return names;
  const C0 = D.CATALOG; names = new Array(C0.gear);
  for (let i = 0; i < C0.gear; i++) names[i] = D.catalogName(i).n.toLowerCase();
  return names;
}
const groupLabel = (g) => (D.SLOT_NAMES[g.slot] || g.slot) + (g.at ? ', ' + D.ARMOR_TYPES[g.at].n : g.cls ? ', ' + D.CLASSES[g.cls].name : g.oh ? ', ' + (g.oh === 'shield' ? 'shield' : 'held') : '');
// the ids that pass the filters, in catalog order (cheap: whole groups and levels are skipped without naming anything)
function matches() {
  const C0 = D.CATALOG, NV = C0.variants.length, NL = C0.levels, out = [], txt = st.text.trim().toLowerCase();
  const nm = txt ? allNames() : null;
  for (const g of C0.groups) {
    if (st.slot && g.slot !== st.slot) continue;
    if (st.at && g.at !== st.at) continue;
    for (let b = 0; b < g.bases.length; b++) for (let l = st.lo; l <= st.hi; l++) for (let v = 0; v < NV; v++) {
      if (st.q >= 0 && C0.variants[v][0] !== st.q) continue;
      const id = g.first + (b * NL + (l - 1)) * NV + v;
      if (nm && nm[id].indexOf(txt) < 0) continue;
      out.push(id);
    }
  }
  return out;
}
let sig = '', lastIds = null, lastKey = '';
function draw(o) {
  const s = JSON.stringify(st); if (o.body.firstChild && s === sig) return; sig = s;
  o.body.innerHTML = '';
  const tabs = el('div', 'tabs');
  for (const [k, n] of [['gear', 'Gear <small>' + D.CATALOG.gear.toLocaleString() + '</small>'], ['gen', 'General <small>' + gen().length.toLocaleString() + '</small>']]) {
    const b = el('button', 'btn' + (st.tab === k ? '' : ' ghost'), n); b.onclick = () => { st.tab = k; st.page = 0; draw(o); }; tabs.append(b);
  }
  o.body.append(tabs);
  o.body.append(el('p', 'dim small cxnote', `${(D.CATALOG.gear + gen().length).toLocaleString()} items in all. Gear is ${D.CATALOG_BASES} kinds of item, each at ${D.CATALOG.levels} levels in ${D.CATALOG.variants.length} qualities and suffixes, every one with its own finish and name.`));
  if (st.tab === 'gear') drawGear(o); else drawGen(o);
}
function sel(opts, val, on) {
  const s = el('select', 'cxsel'); for (const [v, n] of opts) { const op = el('option', null, esc(n)); op.value = v; if (String(v) === String(val)) op.selected = true; s.append(op); }
  s.onchange = () => on(s.value); return s;
}
function drawGear(o) {
  const f = el('div', 'cxfilt');
  const slots = [['', 'Any slot']].concat([...new Set(D.CATALOG.groups.map(g => g.slot))].map(s => [s, D.SLOT_NAMES[s] || s]));
  f.append(sel(slots, st.slot, v => { st.slot = v; st.page = 0; draw(o); }));
  f.append(sel([['', 'Any armor'], ['cloth', 'Cloth'], ['leather', 'Leather'], ['studded', 'Studded'], ['iron', 'Iron']], st.at, v => { st.at = v; st.page = 0; draw(o); }));
  f.append(sel([[-1, 'Any quality']].concat(QN.map((n, i) => [i, n])), st.q, v => { st.q = +v; st.page = 0; draw(o); }));
  const lv = (val, on) => sel(Array.from({ length: D.CATALOG.levels }, (_, i) => [i + 1, 'Lv ' + (i + 1)]), val, on);
  f.append(lv(st.lo, v => { st.lo = Math.min(+v, st.hi); st.page = 0; draw(o); }), el('span', 'dim', 'to'), lv(st.hi, v => { st.hi = Math.max(+v, st.lo); st.page = 0; draw(o); }));
  const inp = el('input', 'cxsearch'); inp.placeholder = 'Search by name'; inp.value = st.text; inp.spellcheck = false;
  let tm = 0; inp.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { st.text = inp.value.slice(0, 40); st.page = 0; draw(o); const i2 = o.body.querySelector('.cxsearch'); if (i2) { i2.focus(); i2.setSelectionRange(i2.value.length, i2.value.length); } }, 250); };
  inp.onkeydown = (e) => e.stopPropagation();
  f.append(inp); o.body.append(f);
  const key = JSON.stringify([st.slot, st.at, st.q, st.lo, st.hi, st.text]);
  if (key !== lastKey) { lastIds = matches(); lastKey = key; }
  const ids = lastIds, pages = Math.max(1, Math.ceil(ids.length / PER)); st.page = Math.min(st.page, pages - 1);
  o.body.append(pager(o, ids.length, pages));
  const list = el('div', 'cxlist');
  for (const id of ids.slice(st.page * PER, st.page * PER + PER)) {
    const n = D.catalogName(id), r = el('div', 'cxrow', `<span class="cxn ${QC[n.q]}">${esc(D.catalogName(id).n)}</span><span class="dim small">Lv ${n.l} · ${esc(groupLabel(n.g))}</span><span class="cxid">#${id}</span>`);
    r.onmouseenter = (e) => { const it = D.catalogItem(id); if (it && U.tip) U.tip(U.itemTip(it), e); };
    r.onmouseleave = () => U.tip && U.tip(null);
    list.append(r);
  }
  if (!ids.length) list.append(el('p', 'dim', 'Nothing in the catalog matches.'));
  o.body.append(list);
}
function gen() { return general || (general = D.generalItems()); }
function drawGen(o) {
  const all = gen(), cats = [...new Set(all.map(x => x.cat))];
  const f = el('div', 'cxfilt');
  f.append(sel([['', 'Every kind']].concat(cats.map(c => [c, c + ' (' + all.filter(x => x.cat === c).length + ')'])), st.gcat, v => { st.gcat = v; st.page = 0; draw(o); }));
  const inp = el('input', 'cxsearch'); inp.placeholder = 'Search by name'; inp.value = st.text; inp.spellcheck = false; inp.onkeydown = (e) => e.stopPropagation();
  let tm = 0; inp.oninput = () => { clearTimeout(tm); tm = setTimeout(() => { st.text = inp.value.slice(0, 40); st.page = 0; draw(o); const i2 = o.body.querySelector('.cxsearch'); if (i2) { i2.focus(); i2.setSelectionRange(i2.value.length, i2.value.length); } }, 200); };
  f.append(inp); o.body.append(f);
  const t = st.text.trim().toLowerCase(), rows = all.filter(x => (!st.gcat || x.cat === st.gcat) && (!t || x.n.toLowerCase().includes(t)));
  const pages = Math.max(1, Math.ceil(rows.length / PER)); st.page = Math.min(st.page, pages - 1);
  o.body.append(pager(o, rows.length, pages));
  const list = el('div', 'cxlist');
  for (const x of rows.slice(st.page * PER, st.page * PER + PER)) {
    const extra = x.v ? D.money(x.v) : x.boss && D.MOBS[x.boss] ? 'from ' + D.MOBS[x.boss].n : '';
    list.append(el('div', 'cxrow', `<span class="cxn ${x.cat === 'Junk' ? 'q0' : x.cat === 'Named Loot' ? 'q3' : 'q1'}">${esc(x.n)}</span><span class="dim small">${esc(x.cat)}</span><span class="cxid">${esc(extra)}</span>`));
  }
  if (!rows.length) list.append(el('p', 'dim', 'Nothing matches.'));
  o.body.append(list);
}
function pager(o, n, pages) {
  const p = el('div', 'cxpage');
  const b1 = el('button', 'btn sm', '&#9664;'), b2 = el('button', 'btn sm', '&#9654;');
  b1.disabled = st.page <= 0; b2.disabled = st.page >= pages - 1;
  b1.onclick = () => { st.page--; draw(o); }; b2.onclick = () => { st.page++; draw(o); };
  p.append(b1, el('span', 'small', `${n.toLocaleString()} found · page ${st.page + 1} of ${pages.toLocaleString()}`), b2);
  return p;
}
const prevExtra = U.extraWin;
U.extraWin = function (name) {
  if (prevExtra) prevExtra(name);
  if (name === 'codex') U.win('codex', 'Item Codex', (o) => o.el.classList.add('codexwin'), draw, 560);
};
U.codexState = st;
})();
