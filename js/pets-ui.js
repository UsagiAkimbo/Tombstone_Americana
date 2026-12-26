// TOMBSTONE: AMERICANA - 0.64 in the page: companions trotting after their riders, the Drifter's beast drawn as the creature
// it was, the Hexer's small familiar, a small frame for your pet under your own, and the Companions window (.).
(function () {
'use strict';
const D = WWD, U = UI, G = GFX;
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
window.EXTRA_EVENTS = window.EXTRA_EVENTS || {};
U.keyWin = U.keyWin || {}; U.keyWin['.'] = 'pets';
U.microExtra = (U.microExtra || []).concat([['pets', '.', 'Companions']]);

// a pet is drawn as the creature it was
const baseModel = G.makeModel;
G.makeModel = function (info) {
  if (info && info.k === 'a') { const m = baseModel(Object.assign({}, info, { k: 'm' })); m.userData.ally = 1; if (m.userData.beast && m.userData.beast.fly) { m.userData.flyAlt = 2.6; m.userData.h = Math.max(1.2, (m.userData.h || 10) - 6.4); } return m; }
  return baseModel(info);
};

// companions: a little model each, trotting after its rider (drawn here only; the server sends which one)
const follow = new Map();
G.companionCount = () => follow.size;
function makeFollower(cp) {
  const P = D.COMPANIONS[cp]; if (!P) return null;
  const m = baseModel({ k: 'm', ty: P.ty, i: -1, sc: P.sc });
  m.userData.cp = cp; G.actors.add(m); return m;
}
const prevFrame = U.frame;
U.frame = function (dt) {
  prevFrame(dt);
  U.petFrames(dt);
};
U.petFrames = function (dt) {
  dt = dt || 0.016;
  const seen = new Set();
  for (const e of C.ents.values()) {
    if (!e.info || e.info.k !== 'p' || !e.info.cp || !e.model || !e.model.visible) continue;
    seen.add(e.id);
    let f = follow.get(e.id);
    if (f && f.cp !== e.info.cp) { G.actors.remove(f.m); f = null; }
    if (f && f.m.userData.beastWait && G.beastReady && G.beastReady(f.m)) { G.actors.remove(f.m); f.m = makeFollower(e.info.cp); }
    const rx = e.model.position.x, rz = e.model.position.z, ry = e.model.rotation.y || 0;
    const tx = rx + Math.sin(ry + 2.6) * 1.7, tz = rz + Math.cos(ry + 2.6) * 1.7;
    if (!f) { const m = makeFollower(e.info.cp); if (!m) continue; f = { cp: e.info.cp, m, x: tx, z: tz, st: {} }; follow.set(e.id, f); }
    const dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz);
    if (d > 25) { f.x = tx; f.z = tz; }
    else if (d > 0.3) { const sp = Math.min(d, (2.5 + d * 2.2) * dt); f.x += dx / d * sp; f.z += dz / d * sp; f.ry = Math.atan2(dx, dz); }
    f.st.moving = d > 0.45;
    let y = e.model.position.y; try { if (C.me && W.heightAt) y = W.heightAt(C.me.map || 'zone', f.x, f.z); } catch (x) { }
    if (Math.abs(y - e.model.position.y) > 3) y = e.model.position.y;
    f.m.position.set(f.x, y, f.z); f.m.rotation.y = f.ry != null ? f.ry : ry;
    if (G.animate) G.animate(f.m, f.st, dt);
  }
  for (const [id, f] of follow) if (!seen.has(id)) { G.actors.remove(f.m); follow.delete(id); }
  // your beast's frame
  const pf = document.getElementById('petframe'); if (!pf) return;
  const a = C.me && C.me.ally && C.ents.get(C.me.ally);
  if (!a || !a.s) { pf.style.display = 'none'; return; }
  pf.style.display = 'block';
  const hp = Math.max(0, a.s.h), H = a.s.H || 1;
  pf.querySelector('.nm').textContent = a.info.n;
  pf.querySelector('i').style.width = Math.round(hp / H * 100) + '%';
  pf.querySelector('span').textContent = hp + ' / ' + H;
};
// the frame sits under yours; click it to target your beast
const baseStart = U.start;
U.start = function () {
  baseStart.apply(this, arguments);
  const hud = document.getElementById('hud'); if (!hud || document.getElementById('petframe')) return;
  const pf = el('div', '', '<div class="nm"></div><div class="bar hp"><i></i><span></span></div>'); pf.id = 'petframe'; pf.style.display = 'none';
  pf.onclick = () => { if (C.me && C.me.ally) { C.target = C.me.ally; } };
  hud.append(pf);
};

// the Companions window
const prevExtra = U.extraWin;
U.extraWin = function (name) {
  if (prevExtra) prevExtra(name);
  if (name === 'pets') U.win('pets', 'Companions', (o) => o.el.classList.add('petwin'), (o) => {
    const me = C.me; if (!me) return;
    o.body.innerHTML = '';
    if (me.cls === 'drifter') {
      const box = el('div', 'petbox');
      if (me.tamed) {
        box.append(el('p', '', '<b>Your beast:</b> ' + esc(me.tamed) + (me.petDead ? ' <span class="red">(fallen; Call Beast brings it back)</span>' : me.ally ? ' <span class="g">(at your side)</span>' : ' <span class="dim">(waiting for your whistle)</span>')));
        const b = el('button', 'btn ghost small', 'Let it go'); b.onclick = () => { if (b.dataset.sure) { C.send({ c: 'releaseBeast' }); U.refresh('pets'); } else { b.dataset.sure = 1; b.textContent = 'Sure? It goes back to the wild'; } }; box.append(b);
      } else box.append(el('p', 'dim', 'No beast yet. Target a wild beast no higher than your level (not an elite, a rare or a blighted one) and use Tame Beast. Your trainer teaches it at level ' + D.PET_LVL + '.'));
      o.body.append(box);
    }
    if (me.cls === 'hexer' && D.FAMILIARS) {
      const box = el('div', 'petbox');
      box.append(el('p', '', '<b>Your familiar</b> <span class="dim">(Bind Familiar calls it or lets it go)</span>'));
      const row = el('div', 'famrow');
      for (const f of Object.keys(D.FAMILIARS)) {
        const F = D.FAMILIARS[f], c = el('div', 'petcell' + ((me.fam || 'bat') === f ? ' on' : ''), `<b>${esc(F.n)}</b><small>${esc(F.d)}</small>`);
        c.onclick = () => { C.send({ c: 'famPick', f }); me.fam = f; U.refresh('pets'); };
        row.append(c);
      }
      box.append(row); o.body.append(box);
    }
    const have = me.pets || [];
    o.body.append(el('p', 'small dim', have.length ? 'Click one to have it follow you; click it again to send it home.' : 'No companions yet. A Menagerie in every capital sells some, and others turn up on the creatures they\'re kin to.'));
    const grid = el('div', 'petgrid');
    for (const id of Object.keys(D.COMPANIONS)) {
      const P = D.COMPANIONS[id], got = have.includes(id);
      const c = el('div', 'petcell' + (got ? '' : ' no') + (me.pet === id ? ' on' : ''), `<b>${esc(P.n)}</b><small>${got ? (me.pet === id ? 'following you' : 'yours') : P.price ? 'Menagerie, ' + D.money(P.price) : 'found in the wild'}</small>`);
      if (got) c.onclick = () => { C.send({ c: 'pet', id }); setTimeout(() => U.refresh('pets'), 300); };
      grid.append(c);
    }
    o.body.append(grid);
  }, 400);
};
EXTRA_EVENTS.tamed = () => { SFX.play('growl'); };
EXTRA_EVENTS.allyup = (ev) => { if (C.me && ev.o === C.you) SFX.play('growl'); };
EXTRA_EVENTS.allydown = () => { };
})();
