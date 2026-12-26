// SUNDOWN REACH - 0.32: loot in the page. Need / Greed / Pass roll frames for posse loot, and item set tooltips.
'use strict';
(() => {
const D = WWD, U = UI;
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = U.esc;

// ---------------- roll frames ----------------
let box = null; const frames = new Map();
function host() { if (!box) { box = el('div', null); box.id = 'rolls'; document.body.append(box); } return box; }
function addRoll(r) {
  if (frames.has(r.rid)) return;
  const it = r.it, col = it.k === 'gear' ? D.RARITY[it.q].c : D.RARITY[it.q || 1].c;
  const f = el('div', 'rollf', `<div class="rtop"><span class="cell sm" style="border-color:${col}">${U.itemIcon(it)}</span><span class="rname"><b style="color:${col}">${esc(it.n)}</b><br><small class="dim">${esc(r.from || '')}</small></span></div><div class="rbar"><i></i></div><div class="rbtns"></div>`);
  const ic = f.querySelector('.rtop'); ic.onmouseenter = (ev) => U.tip(U.itemTip(it, it.k === 'gear'), ev); ic.onmouseleave = () => U.tip(null);
  const bt = f.querySelector('.rbtns');
  const pick = (k) => { C.send({ c: 'roll', rid: r.rid, k }); U.tip(null); f.classList.add('done'); bt.innerHTML = `<span class="dim small">${k === 'need' ? 'You rolled Need' : k === 'greed' ? 'You rolled Greed' : 'You passed'}. Waiting for the others.</span>`; if (window.SFX) SFX.play('click'); };
  const mk = (k, label, title, dis) => { const b = el('button', 'btn ' + k, label); b.title = title; b.disabled = !!dis; b.onclick = () => pick(k); bt.append(b); };
  mk('need', 'Need', r.need ? 'You can use this: Need beats Greed' : 'Your class can\'t use this', !r.need);
  mk('greed', 'Greed', 'Roll to sell it or give it away');
  mk('pass', 'Pass', 'Let the others have it');
  host().append(f);
  frames.set(r.rid, { f, end: performance.now() + (r.end || D.ROLL_TIME) * 1000, total: (r.end || D.ROLL_TIME) * 1000 });
  if (window.SFX) SFX.play('coin');
}
function endRoll(rid) { const fr = frames.get(rid); if (!fr) return; fr.f.remove(); frames.delete(rid); }
window.EXTRA_EVENTS = window.EXTRA_EVENTS || {};
EXTRA_EVENTS.roll = (ev) => addRoll(ev);
EXTRA_EVENTS.rollEnd = (ev) => endRoll(ev.rid);
const baseOnMe = U.onMe;
U.onMe = function (old, me) { baseOnMe(old, me); if (me.rolls) for (const r of me.rolls) addRoll(r); };
const baseFrame = U.frame;
U.frame = function (dt) {
  baseFrame(dt);
  if (!frames.size) return;
  const now = performance.now();
  for (const [rid, fr] of frames) { const left = Math.max(0, fr.end - now); fr.f.querySelector('.rbar i').style.width = (left / fr.total * 100).toFixed(1) + '%'; if (left <= 0 && now - fr.end > 4000) endRoll(rid); }
};

// ---------------- item sets in tooltips ----------------
const baseTip = U.itemTip;
U.itemTip = function (it, cmp) {
  let h = baseTip(it, cmp);
  if (!it || it.k !== 'gear' || !it.set || !D.SETS[it.set]) return h;
  const Sx = D.SETS[it.set], eq = (C.me && C.me.eq) || {}, have = D.setCounts(eq)[it.set] || 0;
  const worn = new Set(); for (const s of D.SLOTS) if (eq[s] && eq[s].set === it.set) worn.add(eq[s].n);
  let s = `<div class="setblk"><b class="gold">${esc(Sx.n)} (${have}/${Sx.pieces.length})</b>`;
  for (const [, n] of Sx.pieces) s += `<div class="${worn.has(n) ? 'setp on' : 'setp'}">${esc(n)}</div>`;
  for (const k of [2, 4]) s += `<div class="${have >= k ? 'g' : 'dim'}">(${k}) Set: ${D.SET_BONUS[k].txt}.</div>`;
  s += '</div>';
  // put the set block above the sell price line when there is one
  const i = h.lastIndexOf('<div class="dim">Sell price');
  return i > 0 ? h.slice(0, i) + s + h.slice(i) : h + s;
};
})();
