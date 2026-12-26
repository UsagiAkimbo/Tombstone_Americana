// SUNDOWN REACH - the loot window, sparkles on bodies you can loot, right-click / F to open them, auto loot.
(function () {
'use strict';
const D = WWD, U = UI, T = THREE;
const $ = (s, r) => (r || document).querySelector(s);
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LOOTABLE = 256;
U.moneyIcon = () => (window.ICONS && ICONS.html('coin')) || '<span>$</span>';
U.autoLoot = () => LS.get('sundown.autoloot') === '1';
U.setAutoLoot = (on) => LS.set('sundown.autoloot', on ? '1' : '0');
let cur = null; // the last window the host sent

// ---------- opening bodies ----------
addEventListener('load', () => {
const baseInteract = C.interact;
C.interact = function (id, ev) {
  const e = C.ents.get(id);
  if (e && e.s && e.info.k === 'm' && (e.s.f & 1)) {
    C.setTarget(id);
    const sh = ev ? !!ev.shiftKey : !!U.lastShift; U.lastShift = false;
    if (e.s.f & LOOTABLE) { C.send({ c: 'lootOpen', id, all: (U.autoLoot() !== sh) || undefined }); return; }
    C.send({ c: 'skin', id }); return;
  }
  return baseInteract(id);
};
});
const baseNear = U.nearestInteract;
U.nearestInteract = function () {
  let best = null, bd = 7;
  for (const e of C.ents.values()) {
    if (!e.s || e.info.k !== 'm' || !(e.s.f & LOOTABLE) || !C.self) continue;
    const d = Math.hypot(e.x - C.self.x, e.z - C.self.z); if (d < bd) { bd = d; best = e; }
  }
  return best || baseNear();
};
// shift + right-click: take everything
addEventListener('mouseup', (e) => { if (e.button === 2) U.lastShift = e.shiftKey; }, true);

// ---------- the window ----------
const prevExtra = U.extraWin;
U.extraWin = function (name) {
  if (prevExtra) prevExtra(name);
  if (name !== 'loot') return;
  const o = U.win('loot', 'Loot', null, (o) => {
    if (!cur) return;
    const id = cur.id;
    $('.wt', o.el).firstChild.textContent = cur.n;
    o.body.innerHTML = '';
    const list = el('div', 'lootlist');
    if (cur.$ > 0) {
      const r = el('div', 'lrow', `<div class="cell sm">${U.moneyIcon ? U.moneyIcon() : '<span>$</span>'}</div><span class="ln" style="color:#ffd45a">${D.money(cur.$)}</span>`);
      r.onclick = () => C.send({ c: 'lootTake', id, l: 0 }); list.append(r);
    }
    for (const it of cur.it) {
      const col = U.itemCol(it), q = it.k === 'gear' ? D.RARITY[it.q].c : it.k === 'junk' ? '#9d9d9d' : '#e8e0d0';
      const r = el('div', 'lrow', `<div class="cell sm" style="border-color:${col}">${U.itemIcon(it)}${it.c > 1 ? `<small>${it.c}</small>` : ''}</div><span class="ln" style="color:${q}">${esc(it.n)}</span>`);
      r.onmouseenter = (e) => U.tip(U.itemTip(it), e); r.onmouseleave = () => U.tip(null);
      r.onclick = () => { U.tip(null); C.send({ c: 'lootTake', id, l: it.lid }); };
      list.append(r);
    }
    o.body.append(list);
    const all = el('button', 'btn wide', 'Take all'); all.onclick = () => C.send({ c: 'lootAll', id });
    o.body.append(all, el('p', 'dim small', 'Click to take. Shift + right-click a body to take everything. Auto loot is in Settings (P).'));
  }, 260);
  o.el.classList.add('lootwin');
  const x = $('.x', o.el), close = x.onclick; x.onclick = () => { C.send({ c: 'lootClose' }); cur = null; close(); };
};
window.EXTRA_EVENTS = window.EXTRA_EVENTS || {};
EXTRA_EVENTS.lootwin = (ev) => {
  if (ev.close) { cur = null; if (U.isOpen('loot')) U.toggle('loot', false); return; }
  cur = ev; U.toggle('loot', true);
};
// closing with Escape tells the host too
const baseToggle = U.toggle;
U.toggle = function (name, force) {
  const was = U.isOpen(name);
  baseToggle(name, force);
  if (name === 'loot' && was && !U.isOpen('loot') && cur) { C.send({ c: 'lootClose' }); cur = null; }
};

// ---------- sparkles over lootable bodies: one Points object, a few motes per body ----------
let pts = null, posA = null, N = 48;
function sparkTex() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 32; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,250,210,1)'); gr.addColorStop(0.25, 'rgba(255,220,120,.9)'); gr.addColorStop(1, 'rgba(255,200,80,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  g.strokeStyle = 'rgba(255,255,230,.9)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(16, 2); g.lineTo(16, 30); g.moveTo(2, 16); g.lineTo(30, 16); g.stroke();
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t;
}
function ensurePts() {
  if (pts || !GFX.scene) return;
  const g = new T.BufferGeometry(); posA = new Float32Array(N * 3); g.setAttribute('position', new T.BufferAttribute(posA, 3)); g.setDrawRange(0, 0);
  pts = new T.Points(g, new T.PointsMaterial({ map: sparkTex(), size: 0.55, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }));
  pts.frustumCulled = false; GFX.scene.add(pts);
}
let tAcc = 0;
const prevFrame = U.frame;
U.frame = function (dt) {
  prevFrame(dt);
  ensurePts(); if (!pts) return;
  tAcc += dt; let n = 0;
  for (const e of C.ents.values()) {
    if (n >= N - 3) break;
    if (!e.s || !e.model || !e.model.visible || e.info.k !== 'm' || !(e.s.f & LOOTABLE)) continue;
    const sc = e.info.sc || 1;
    for (let k = 0; k < 3; k++) {
      const a = tAcc * (1.2 + k * 0.3) + k * 2.1 + e.id, r = 0.45 * sc + 0.15 * Math.sin(tAcc * 2 + k);
      posA[n * 3] = e.model.position.x + Math.cos(a) * r; posA[n * 3 + 1] = e.model.position.y + 0.35 + 0.25 * Math.sin(tAcc * 3 + k * 1.7 + e.id); posA[n * 3 + 2] = e.model.position.z + Math.sin(a) * r; n++;
    }
  }
  pts.geometry.setDrawRange(0, n); pts.geometry.attributes.position.needsUpdate = true;
  pts.material.size = 0.45 + 0.12 * Math.sin(tAcc * 6);
  // a body that walked out of reach closes the window
  if (cur && C.self) { const e = C.ents.get(cur.id); if (!e || !e.s || Math.hypot(e.s.x - C.self.x, e.s.z - C.self.z) > 12) { cur = null; if (U.isOpen('loot')) baseToggle('loot', false); } }
};
})();
