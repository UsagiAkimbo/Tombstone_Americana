// SUNDOWN REACH - 0.29: item tooltips in the classic MMO layout, and the Character window as a paper doll with
// sixteen slots, average item level, durability and repairs.
'use strict';
(() => {
const D = WWD, U = UI;
const $ = (s, r) => (r || document).querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = U.esc;
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const STAT_N = { grit: 'Grit', might: 'Might', spirit: 'Spirit' };

// ---------------- tooltips ----------------
function typeLine(it) {
  if (it.s === 'weapon') return D.WEAPON_TYPE[it.wc] || '';
  if (it.oh === 'shield') return 'Shield';
  if (it.oh === 'held') return 'Held in off hand';
  if (it.at) return D.ARMOR_TYPES[it.at].n;
  if (it.s === 'back') return 'Cloth';
  return '';
}
function gearTip(it) {
  const me = C.me, cls = me && me.cls, R = D.RARITY[it.q] || D.RARITY[0];
  const why = me ? D.cantUse(it, cls, me.l) : '';
  let h = `<div class="tt"><b style="color:${R.c}">${esc(it.n)}</b>`;
  if (it.bound) h += '<div>Soulbound</div>'; else if (it.bind === 'bop') h += '<div>Binds when picked up</div>'; else if (it.bind === 'boe') h += '<div>Binds when equipped</div>';
  const tl = typeLine(it), badType = me && ((it.at && it.oh !== 'shield' && !D.canWear(cls, it.at)) || (it.s === 'weapon' && it.wc !== cls) || (it.oh === 'shield' && cls !== 'warden'));
  h += `<div class="tt2"><span>${D.SLOT_NAMES[it.s] || ''}</span><span${badType ? ' class="red"' : ''}>${esc(tl)}</span></div>`;
  if (it.w) h += `<div class="tt2"><span>${it.w.min} - ${it.w.max} Damage</span><span>Speed ${it.w.spd.toFixed(2)}</span></div><div>(${D.dps(it).toFixed(1)} damage per second)</div>`;
  const st = it.st || {};
  if (st.armor) h += `<div>${st.armor} Armor</div>`;
  for (const k of ['grit', 'might', 'spirit']) if (st[k]) h += `<div>+${st[k]} ${STAT_N[k]}</div>`;
  if (it.mdur) h += `<div${D.broken(it) ? ' class="red"' : ''}>Durability ${it.dur} / ${it.mdur}${D.broken(it) ? ' (broken)' : ''}</div>`;
  if (it.s === 'weapon' && it.wc) h += `<div${it.wc !== cls ? ' class="red"' : ''}>Classes: ${D.CLASSES[it.wc].name}</div>`;
  if (it.oh === 'shield') h += `<div${cls !== 'warden' ? ' class="red"' : ''}>Classes: Warden</div>`;
  h += `<div${me && it.l > me.l ? ' class="red"' : ''}>Requires Level ${it.l}</div>`;
  h += `<div class="ttil">Item Level ${D.itemLevel(it)}</div>`;
  if (st.crit) h += `<div class="g">Equip: Raises your critical strike chance by ${st.crit}%.</div>`;
  if (st.haste) h += `<div class="g">Equip: Your swings, casts and global cooldown are ${st.haste}% faster.</div>`;
  if (it.pvp) h += '<div class="g">Bounty Office goods</div>';
  if (it.fac && D.FACTIONS && D.FACTIONS[it.fac]) h += `<div class="dim">${esc(D.FACTIONS[it.fac].n)} goods</div>`;
  if (it.crafted) h += `<div class="g">&lt;Made by ${esc(it.crafted)}&gt;</div>`;
  if (why && !badType && !(me && it.l > me.l)) h += `<div class="red">${esc(why)}</div>`;
  h += `<div class="dim">Sell price: ${D.money(it.v)}</div></div>`;
  return h;
}
// what changes if you put it on, against the piece it would replace
function compare(it) {
  const me = C.me; if (!me || D.cantUse(it, me.cls, 99)) return '';
  const fits = D.slotsFor(it.s); if (!fits.length) return '';
  let slot = fits.find(s => !me.eq[s]);
  if (!slot) slot = fits.reduce((b, s) => (D.score(me.eq[s], me.cls) < D.score(me.eq[b], me.cls) ? s : b), fits[0]);
  const cur = me.eq[slot]; if (cur === it) return '';
  if (!cur) return '<hr><span class="g">Empty slot: wearing it is an upgrade</span>';
  const a = it.st || {}, b = D.broken(cur) ? {} : cur.st || {}, rows = [];
  for (const k of ['armor', 'grit', 'might', 'spirit', 'crit', 'haste']) {
    const d = (a[k] || 0) - (b[k] || 0); if (!d) continue;
    const n = k === 'crit' ? '% critical strike' : k === 'haste' ? '% haste' : k === 'armor' ? ' Armor' : ' ' + STAT_N[k];
    rows.push(`<span class="${d > 0 ? 'g' : 'red'}">${d > 0 ? '+' : ''}${d}${n}</span>`);
  }
  if (it.w || cur.w) { const d = Math.round((D.dps(it) - D.dps(cur)) * 10) / 10; if (d) rows.push(`<span class="${d > 0 ? 'g' : 'red'}">${d > 0 ? '+' : ''}${d.toFixed(1)} damage per second</span>`); }
  return `<hr><span class="dim">If you replace <span style="color:${D.RARITY[cur.q].c}">${esc(cur.n)}</span>:</span><br>` + (rows.length ? rows.join('<br>') : '<span class="dim">No change</span>');
}
const baseTip = U.itemTip;
U.itemTip = function (it, cmp) {
  if (!it) return '';
  if (it.k === 'gear' || (!it.k && it.s)) return gearTip(it) + (cmp ? compare(it) : '');
  return baseTip(it, cmp);
};
U.itemCol = ((base) => (it) => (it && (it.k === 'gear' || (!it.k && it.s)) ? (D.RARITY[it.q] || D.RARITY[0]).c : base(it)))(U.itemCol);

// ---------------- the Character window ----------------
const LEFT = ['head', 'neck', 'shoulders', 'back', 'chest', 'tabard', 'wrist'], RIGHT = ['hands', 'waist', 'legs', 'feet', 'finger1', 'finger2', 'trinket1', 'trinket2'], LOW = ['weapon', 'offhand'];
function cell(slot) {
  const me = C.me, it = me.eq[slot];
  const c = el('div', 'cell pd' + (it ? '' : ' empty') + (it && D.broken(it) ? ' broke' : it && it.mdur && it.dur <= it.mdur * 0.2 ? ' worn' : ''),
    it ? `<span>${U.itemIcon(it)}</span>` : `<span class="pdslot">${U.slotIcon(slot)}</span>`);
  c.dataset.slot = slot;
  if (it) c.style.borderColor = (D.RARITY[it.q] || D.RARITY[0]).c;
  c.onmouseenter = (e) => U.tip(it ? U.itemTip(it) + '<div class="dim small">Click to take it off.</div>' : `<b>${D.SLOT_NAMES[slot]}</b><br><span class="dim">Empty</span>`, e);
  c.onmouseleave = () => U.tip(null);
  if (it) c.onclick = () => { C.send({ c: 'unequip', s: slot }); U.tip(null); };
  return c;
}
function drawChar(o) {
  const me = C.me; if (!me) return;
  const st = me.st || {}, Cl = D.CLASSES[me.cls], ilvl = me.ilvl != null ? me.ilvl : D.avgItemLevel(me.eq);
  o.body.innerHTML = '';
  o.body.append(el('div', 'pdhead', `<b style="color:${Cl.color}">${esc(me.n)}</b><span class="dim">Level ${me.l} ${esc(Cl.name)} · ${esc(D.ARMOR_TYPES[D.CLASS_ARMOR[me.cls]].n)} armor · ${esc(D.WEAPON_TYPE[me.cls])}s</span>`));
  const doll = el('div', 'pdoll'), L = el('div', 'pdcol'), R = el('div', 'pdcol'), mid = el('div', 'pdmid');
  LEFT.forEach(s => L.append(cell(s))); RIGHT.forEach(s => R.append(cell(s)));
  const rows = [['s_health', 'Health', st.hp], ['s_armor', 'Armor', st.armor], ['s_grit', 'Grit', st.grit], ['s_might', 'Might', st.might], ['s_spirit', 'Spirit', st.spirit],
    ['s_crit', 'Critical', (st.crit != null ? st.crit : 5) + '%'], ['s_speed', 'Haste', (st.haste || 0) + '%'], ['s_weapon', 'Weapon', st.wmin + '-' + st.wmax], ['s_damage', 'Speed', st.spd ? (+st.spd).toFixed(2) : '-']];
  mid.innerHTML = `<div class="pdil"><small>Item level</small><b>${ilvl}</b></div>` + rows.map(([k, n, v]) => `<div class="pdst">${window.ICONS ? ICONS.html(k, 'si') : ''}<span>${n}</span><b>${v == null ? '-' : v}</b></div>`).join('');
  doll.append(L, mid, R); o.body.append(doll);
  const low = el('div', 'pdlow'); LOW.forEach(s => low.append(cell(s))); o.body.append(low);
  // durability and repairs
  let worst = 1, broke = 0; for (const s of D.SLOTS) { const it = me.eq[s]; if (it && it.mdur) { worst = Math.min(worst, it.dur / it.mdur); if (it.dur <= 0) broke++; } }
  const foot = el('div', 'pdfoot');
  foot.append(el('span', worst <= 0 ? 'red' : worst <= 0.2 ? 'warn' : 'dim', broke ? `${broke} broken piece${broke > 1 ? 's' : ''}: no stats until repaired` : `Durability: lowest piece at ${Math.round(worst * 100)}%`));
  if (me.fix) { const b = el('button', 'btn', me.fixCost ? 'Repair all ' + D.money(me.fixCost) : 'Nothing to repair'); b.disabled = !me.fixCost || me.$ < me.fixCost; b.onclick = () => C.send({ c: 'repair' }); foot.append(b); }
  else foot.append(el('span', 'dim small', 'Smiths and shopkeepers repair gear.'));
  o.body.append(foot);
  // 0.60 your look: hide the hat or the duster (WoW's Show Helm and Show Cloak), and the barber's chair
  const mine = C.ents && C.ents.get(C.you), hd = (mine && mine.info && mine.info.hd) || [];
  const looks = el('div', 'pdlook');
  for (const [s, n] of [['head', 'Show hat'], ['back', 'Show duster']]) {
    const lab = el('label', 'small', `<input type="checkbox"${hd.includes(s) ? '' : ' checked'}> ${n}`);
    lab.querySelector('input').onchange = () => { C.send({ c: 'hideSlot', s }); setTimeout(() => U.refresh && U.refresh('char'), 300); };
    looks.append(lab);
  }
  const cost = 50 + (me.l || 1) * 10, bb = el('button', 'btn', 'Barber\u2019s chair (' + D.money(cost) + ')');
  bb.onclick = () => barber(mine && mine.info && mine.info.lk, cost); looks.append(bb);
  o.body.append(looks);
}
function barber(cur, cost) {
  const L = D.LOOK; if (!L) return;
  const lk = (cur || D.defaultLook('m', 0)).slice(), old = document.getElementById('barber'); if (old) old.remove();
  const box = el('div', 'barber'); box.id = 'barber'; document.body.append(box);
  const ROWS = [['face', 'Face', v => ['Face ' + (v + 1)]], ['hair', 'Hair Style', (v, sx) => [L.hairNames[L.hair[sx][v]]]],
    ['hc', 'Hair Color', v => L.hairColors[v]], ['beard', 'Facial Hair', (v, sx) => [L.beardNames[L.beards[sx][v]]], 'm'], ['eye', 'Eye Color', v => L.eyes[v]], ['mark', 'Markings', (v, sx) => [L.marks[sx][v]]], ['build', 'Build', v => [L.builds[v]]]];
  const draw = () => {
    const sx = lk[0] ? 'f' : 'm', n = L.count(sx);
    box.innerHTML = `<h3>The Barber's Chair</h3><p class="dim small">A shave, a cut, a new hat line. Body and heritage stay as they are.</p>`;
    for (const [f, label, show, only] of ROWS) {
      if (only && only !== sx) continue;
      const i = L.F[f], [t, sw] = show(lk[i], sx);
      const r = el('div', 'lkrow', `<span class="lkl">${label}</span><button class="lka" data-d="-1">&#9664;</button><span class="lkv">${sw ? `<i style="background:${sw}"></i>` : ''}${esc(t)}</span><button class="lka" data-d="1">&#9654;</button>`);
      for (const b of r.querySelectorAll('.lka')) b.onclick = () => { lk[i] = (lk[i] + +b.dataset.d + n[i]) % n[i]; draw(); };
      box.append(r);
    }
    const row = el('div', 'lkfoot'), ok = el('button', 'btn', 'Pay ' + D.money(cost)), no = el('button', 'btn', 'Leave');
    ok.disabled = (C.me.$ || 0) < cost || String(lk) === String(cur);
    ok.onclick = () => { C.send({ c: 'setLook', lk }); box.remove(); }; no.onclick = () => box.remove();
    row.append(ok, no); box.append(row);
  };
  draw();
}
const baseStart = U.start;
U.start = function () {
  baseStart.apply(this, arguments);
  U.win('char', 'Character', null, drawChar, 430);
};
})();
