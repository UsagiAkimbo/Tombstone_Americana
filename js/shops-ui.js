// SUNDOWN REACH - 0.30: gear shops in the page. Market stalls for the gunsmiths and outfitters, their window (stock by
// armour type or weapon, three limited Uncommon pieces, buyback, repairs), and selling from your bags while it is open.
'use strict';
(() => {
const D = WWD, U = UI;
const $ = (s, r) => (r || document).querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = U.esc;
const gfx = () => (typeof GFX !== 'undefined' ? GFX : window.GFX) || null;

// ---------------- the stalls ----------------
const STRIPE = { gun: [0x7a2a22, 0xe8dcc0], outfit: [0x2a4a6a, 0xe8dcc0] };
function buildStall(G, S0) {
  const T = THREE, b = new G.Builder(), hf = (x, z) => (W2().heightAt ? W2().heightAt(S0.map, x, z) : 0);
  const f = S0.face, x = S0.x, z = S0.z, y = hf(x, z);
  const wood = 0x8a6040, dark = 0x5a3a22;
  b.box(x, y + 0.5, z, 3.8, 1.0, 1.1, wood); b.box(x, y + 1.03, z, 4.0, 0.08, 1.3, dark);                // counter and top
  for (const sx of [-1.85, 1.85]) for (const sz of [0.55, -1.75]) b.box(x + sx, y + 1.45, z + sz * f, 0.12, 2.9, 0.12, dark);   // posts
  const [c1, c2] = STRIPE[S0.kind];
  for (let i = 0; i < 8; i++) b.box(x - 1.75 + i * 0.5, y + 2.95, z - 0.55 * f, 0.5, 0.06, 2.6, i % 2 ? c1 : c2, 0, 0.18 * f);   // awning
  if (S0.kind === 'gun') {
    b.box(x, y + 1.9, z - 1.65 * f, 3.4, 1.6, 0.1, dark);                                                   // back board with long guns
    for (let i = 0; i < 6; i++) { b.box(x - 1.3 + i * 0.52, y + 1.9, z - 1.58 * f, 0.08, 1.3, 0.06, 0x2a2a2e); b.box(x - 1.3 + i * 0.52, y + 1.35, z - 1.56 * f, 0.13, 0.36, 0.08, 0x6a4024); }
    for (let i = 0; i < 4; i++) b.box(x - 1.2 + i * 0.8, y + 1.11, z + 0.1 * f, 0.42, 0.08, 0.22, 0x3a3a40, 0.3);   // pistols on the counter
    b.box(x + 1.3, y + 1.3, z, 0.5, 0.5, 0.4, 0x8a8e96);                                                      // a shield
  } else {
    b.box(x, y + 2.35, z - 1.4 * f, 3.4, 0.05, 0.05, dark);                                                   // clothes rail
    const cols = [0xa07a50, 0x2e2a3a, 0x6a4428, 0x8a8e96, 0x6a2e2a, 0x4a4a5a];
    for (let i = 0; i < 6; i++) b.box(x - 1.4 + i * 0.56, y + 1.75, z - 1.4 * f, 0.46, 1.1, 0.12, cols[i]);
    for (let i = 0; i < 3; i++) b.box(x - 1 + i, y + 1.2, z + 0.05 * f, 0.6, 0.25, 0.4, [0x5a3a20, 0x7a5a38, 0x3a2418][i]);   // folded goods and a hat
    b.cyl(x + 1.4, y + 1.12, z, 0.35, 0.05, 0xb08a58, 12); b.cyl(x + 1.4, y + 1.25, z, 0.18, 0.22, 0xb08a58, 12, 0.16);
  }
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true;
  (G.mapGroup ? G.mapGroup(S0.map) : S0.map === 'zone' ? G.zone : G.basin || G.zone).add(m);
}
const W2 = () => WWW;
const g0 = gfx();
if (g0) g0.buildShops = function () { for (const id in D.SHOPS) { if (D.SHOPS[id].indoors) continue;   // the keeper has a room (shared/walkins.js)
  try { buildStall(g0, D.SHOPS[id]); } catch (e) { console.warn('stall', id, e); } } };

// ---------------- talking to a shopkeeper ----------------
const prevDlg = U.dlgExtra;
U.dlgExtra = function (ty, n, body, npc) {
  if (prevDlg) prevDlg(ty, n, body, npc);
  const S0 = D.SHOP_BY_NPC[ty]; if (!S0) return;
  const b = el('button', 'btn wide', S0.kind === 'gun' ? 'Browse the guns' : 'Browse the clothes and armor');
  b.onclick = () => { U.toggle('dlg', false); U.vendorOpen = true; U.shopOpen = S0.id; U.toggle('shop', true); U.toggle('bags', true); };
  body.append(b);
};
const prevMark = U.npcMarkExtra;
U.npcMarkExtra = (e) => (e.info && D.SHOP_BY_NPC[e.info.ty] ? '⚒' : (prevMark ? prevMark(e) : ''));

// ---------------- the shop window ----------------
let tab = null, tabShop = null, onlyMine = true;
const TAB_N = { weapon: 'Weapons', offhand: 'Off hand', cloth: 'Cloth', leather: 'Leather', studded: 'Studded', iron: 'Iron', back: 'Dusters', tabard: 'Bandanas', bb: 'Buyback' };
function row(e, buy) {
  const me = C.me, it = e.it, why = D.cantUse(it, me.cls, me.l), poor = me.$ < e.p;
  const r = el('div', 'eqrow shop' + (why ? ' nouse' : ''));
  const left = el('span', null, `<span class="cell xs" style="border-color:${D.RARITY[it.q].c}">${U.itemIcon(it)}</span><span><b style="color:${D.RARITY[it.q].c}">${esc(it.n)}</b><br><small class="${it.l > me.l ? 'red' : 'dim'}">Level ${it.l}${it.at ? ' · ' + D.ARMOR_TYPES[it.at].n : it.wt ? ' · ' + it.wt : ''}${e.feat ? ' · limited' : ''}</small></span>`);
  left.onmouseenter = (ev) => U.tip(U.itemTip(it, true), ev); left.onmouseleave = () => U.tip(null);
  const b = el('button', 'btn' + (poor ? ' ghost' : ''), (e.sold ? 'Sold out' : D.money(e.p))); b.disabled = poor || e.sold;
  b.onclick = () => { buy(); U.tip(null); };
  r.append(left, b); return r;
}
function drawShop(o) {
  const me = C.me; if (!me) return;
  const S0 = D.SHOPS[U.shopOpen]; if (!S0) { o.body.innerHTML = ''; return; }
  o.el.querySelector('.wt').firstChild.textContent = S0.n + ' · ' + S0.t;
  const tabs = S0.kind === 'gun' ? ['weapon', 'offhand', 'bb'] : ['cloth', 'leather', 'studded', 'iron', 'back', 'tabard', 'bb'];
  if (tabShop !== S0.id) { tabShop = S0.id; tab = null; }
  if (!tab || !tabs.includes(tab)) tab = S0.kind === 'gun' ? 'weapon' : D.CLASS_ARMOR[me.cls];
  const old = o.body.querySelector('.shoplist'), keep = old && old.dataset.tab === tab ? old.scrollTop : 0;
  o.body.innerHTML = '';
  const tb = el('div', 'prow small shoptabs');
  for (const t of tabs) { const b = el('button', 'btn' + (t === tab ? '' : ' ghost'), TAB_N[t]); b.onclick = () => { tab = t; drawShop(o); }; tb.append(b); }
  o.body.append(tb);
  const list = el('div', 'shoplist');
  if (tab === 'bb') {
    const bb = me.bb || [];
    if (!bb.length) list.append(el('p', 'dim small', 'Things you sell here can be bought back for what you got for them, until you sell six more.'));
    bb.forEach((b, j) => list.append(row({ it: b.it, p: b.p }, () => C.send({ c: 'shopBuyback', j }))));
  } else {
    // three limited Uncommon pieces
    if (me.shop && me.shop.id === S0.id) {
      const feat = D.shopFeatured(S0.id, me.shop.ep).map((f, i) => Object.assign({}, f, { sold: !me.shop.left[i] }));
      const show = feat.filter(f => !onlyMine || !D.cantUse(f.it, me.cls, 99));
      if (show.length) { list.append(el('div', 'shophd', 'Limited stock · new pieces every 15 minutes')); show.forEach(f => list.append(row(f, () => C.send({ c: 'shopBuy', k: f.k })))); list.append(el('div', 'shophd', 'Regular stock')); }
    }
    let stock = D.shopStock(S0.id).filter(e => e.tab === tab);
    if (onlyMine) stock = stock.filter(e => !D.cantUse(e.it, me.cls, 99));
    if (!stock.length) list.append(el('p', 'dim small', onlyMine ? 'Nothing here your class can use. Untick "Only what I can use" to see it all.' : 'Nothing in stock.'));
    stock.forEach(e => list.append(row(e, () => C.send({ c: 'shopBuy', k: e.k }))));
  }
  list.dataset.tab = tab; o.body.append(list); list.scrollTop = keep;
  const foot = el('div', 'pdfoot');
  const lab = el('label', 'small'); const cb = el('input'); cb.type = 'checkbox'; cb.checked = onlyMine; cb.onchange = () => { onlyMine = cb.checked; drawShop(o); }; lab.append(cb, document.createTextNode(' Only what I can use'));
  foot.append(lab);
  const sj = el('button', 'btn ghost', 'Sell junk'); sj.title = 'Sells grey junk, and plain gear you can\'t use or that is worse than what you wear'; sj.onclick = () => C.send({ c: 'sellJunk' }); foot.append(sj);
  if (me.fix) { const rb = el('button', 'btn', me.fixCost ? 'Repair ' + D.money(me.fixCost) : 'No repairs'); rb.disabled = !me.fixCost || me.$ < me.fixCost; rb.onclick = () => C.send({ c: 'repair' }); foot.append(rb); }
  o.body.append(foot);
  o.body.append(el('div', 'dim small', `${D.money(me.$)} · click an item in your bags to sell it`));
}
const baseStart = U.start;
U.start = function () { baseStart.apply(this, arguments); U.win('shop', 'Shop', null, drawShop, 400); };
// close with the shopkeeper out of reach
const baseFrame = U.frame;
U.frame = function (dt) {
  baseFrame(dt);
  if (U.shopOpen && (!U.vendorOpen || !U.isOpen('shop'))) { const was = U.shopOpen; U.shopOpen = null; if (U.isOpen('shop')) U.toggle('shop', false); if (U.vendorOpen && was) U.vendorOpen = false; }
};
})();
