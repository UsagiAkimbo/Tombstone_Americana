// SUNDOWN REACH - 0.31: forging in the page. The two forge yards (hearth with live coals, anvil, quench barrel, tool
// rack), Brimstone Iron veins, Plans and Patterns (tooltips, reading them), and the Expert trainers' counter.
'use strict';
(() => {
const D = WWD, U = UI;
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = U.esc || ((s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
const gfx = () => (typeof GFX !== 'undefined' ? GFX : window.GFX) || null;

// ---------------- the forge yards ----------------
const forges = [];
function buildForge(G, s) {
  const T = THREE, b = new G.Builder(), glow = new G.Builder();
  const y = WWW.heightAt ? WWW.heightAt(s.map, s.x, s.z) : 0, x = s.x, z = s.z;
  const brick = 0x7a3a2a, brick2 = 0x5e2c20, soot = 0x2a2420, iron = 0x3a3a40, wood = 0x6a4428;
  // hearth: brick box, raised fire bed, hood and chimney
  b.box(x, y + 0.45, z, 2.4, 0.9, 1.4, brick); b.box(x, y + 0.93, z, 2.5, 0.08, 1.5, brick2);
  b.box(x, y + 1.0, z - 0.55, 2.4, 0.2, 0.3, brick); b.box(x - 1.1, y + 1.0, z, 0.2, 0.2, 1.4, brick); b.box(x + 1.1, y + 1.0, z, 0.2, 0.2, 1.4, brick);
  b.box(x, y + 2.25, z - 0.25, 2.0, 0.5, 1.0, soot, 0, -0.15);           // hood
  b.box(x, y + 3.4, z - 0.45, 0.7, 2.0, 0.7, brick2);                    // chimney
  for (const sx of [-1.05, 1.05]) b.box(x + sx, y + 1.55, z - 0.6, 0.18, 1.3, 0.18, brick2);   // hood posts
  b.box(x + 1.55, y + 0.55, z - 0.1, 0.7, 0.5, 0.9, wood);              // bellows
  b.box(x + 1.55, y + 0.85, z - 0.1, 0.72, 0.1, 0.92, 0x4a2e1a, 0, 0, 0.18);
  glow.box(x, y + 1.0, z + 0.1, 1.8, 0.1, 0.9, 0xff6a1a);               // coals
  for (let i = 0; i < 9; i++) glow.box(x - 0.7 + (i % 3) * 0.7 + ((i * 37) % 10) / 40, y + 1.06, z - 0.2 + Math.floor(i / 3) * 0.3, 0.22, 0.08, 0.2, i % 2 ? 0xffb040 : 0xff8020, i * 0.7);
  // anvil on its stump
  const ax = x - 2.5, az = z + 1.65;
  b.cyl(ax, y + 0.35, az, 0.42, 0.7, wood, 10, 0.38);
  b.box(ax, y + 0.78, az, 0.34, 0.16, 0.3, iron); b.box(ax, y + 0.95, az, 0.9, 0.2, 0.36, iron); b.box(ax + 0.55, y + 0.97, az, 0.3, 0.12, 0.2, iron);   // waist, face, horn
  b.box(ax - 0.2, y + 1.07, az + 0.05, 0.4, 0.04, 0.06, 0x5a4a3a, 0.6); b.box(ax - 0.05, y + 1.09, az + 0.02, 0.12, 0.08, 0.1, iron, 0.6);         // hammer
  // quench barrel and tool rack
  b.cyl(x + 2.5, y + 0.45, z + 1.3, 0.38, 0.9, 0x5a3a22, 12, 0.42); b.cyl(x + 2.5, y + 0.86, z + 1.3, 0.36, 0.04, 0x2a3a44, 12);
  b.box(x - 2.0, y + 0.9, z - 0.9, 0.08, 1.8, 0.08, wood); b.box(x - 3.0, y + 0.9, z - 0.9, 0.08, 1.8, 0.08, wood); b.box(x - 2.5, y + 1.6, z - 0.9, 1.1, 0.08, 0.08, wood);
  for (let i = 0; i < 4; i++) b.box(x - 2.85 + i * 0.24, y + 1.25, z - 0.86, 0.05, 0.65, 0.05, iron);
  const m = b.mesh(); m.castShadow = true; m.receiveShadow = true;
  const gm = glow.mesh(new T.MeshBasicMaterial({ vertexColors: true }));
  const grp = G.mapGroup ? G.mapGroup(s.map) : s.map === 'zone' ? G.zone : (G.basin || G.zone);
  grp.add(m, gm);
  const L = new T.PointLight(0xff8a3a, 22, 14, 2); L.position.set(x, y + 1.7, z + 0.6); L.castShadow = false; grp.add(L);
  forges.push({ L, gm, s, base: 22 });
}
const g0 = gfx();
if (g0) {
  g0.buildForges = function () { for (const s of D.STATIONS || []) { try { buildForge(g0, s); } catch (e) { console.warn('forge', e); } } };
  // Brimstone Iron veins: dark rock with glowing red-orange flecks
  const baseModel = g0.makeModel; let mats = null;
  g0.makeModel = function (info) {
    if (info.k !== 'o' || info.ty !== 'brimiron') return baseModel(info);
    const T = THREE; if (!mats) mats = { rock: new T.MeshLambertMaterial({ color: 0x3a2a26, flatShading: true }), fleck: new T.MeshLambertMaterial({ color: 0xd8582a, emissive: 0x7a1a00 }), g: new T.DodecahedronGeometry(0.9, 0), f: new T.OctahedronGeometry(0.22, 0) };
    const g = new T.Group(); const r = new T.Mesh(mats.g, mats.rock); r.scale.set(1.3, 0.85, 1.05); r.position.y = 0.4; g.add(r);
    for (const p of [[0.6, 0.7, 0.3], [-0.45, 0.85, 0.5], [0.15, 1.08, -0.35], [-0.6, 0.55, -0.3], [0.3, 0.45, 0.75]]) { const f = new T.Mesh(mats.f, mats.fleck); f.position.set(p[0], p[1], p[2]); g.add(f); }
    g.userData.h = 1.45; g.userData.obj = true; g.userData.spin = 0;
    return g;
  };
}
// coals breathe and the light flickers (cheap: two lights, a few sines)
const baseFrame = U.frame; let clk = 0;
U.frame = function (dt) {
  baseFrame(dt); clk += dt;
  for (let i = 0; i < forges.length; i++) { const f = forges[i]; const k = 1 + Math.sin(clk * 9.1 + i) * 0.08 + Math.sin(clk * 23.3 + i * 2) * 0.05 + Math.sin(clk * 2.1 + i) * 0.07; f.L.intensity = f.base * k; }
};

// ---------------- Plans and Patterns ----------------
const baseTip = U.itemTip;
U.itemTip = function (it, cmp) {
  if (!it || it.k !== 'plan' || !D.RECIPES[it.id]) return baseTip(it, cmp);
  const R = D.RECIPES[it.id], me = C.me || {}, P = D.PROFS[R.p], col = D.RARITY[it.q || 1].c;
  const sk = (me.prof || {})[R.p], known = me.plans && me.plans[it.id];
  let h = `<b style="color:${col}">${esc(it.n)}</b><br><span class="dim">Recipe</span><br>`;
  h += `<span class="${sk == null || sk < R.s ? 'red' : ''}">Requires ${P.n} (${R.s})</span><br>`;
  if (known) h += '<span class="red">Already known</span><br>';
  h += `<span class="g">Use: Teaches you how to make ${esc(R.n)}.</span><br>`;
  h += `<span class="dim small">${Object.keys(R.m).map(m => R.m[m] + ' ' + D.MATS[m].n).join(', ')}</span>`;
  if (R.out.gear) { const s = D.makeItem(D.rng(it.id.length * 977 + 13), R.out.l, R.out.q, R.out.gear, R.out.sh ? 'warden' : me.cls || 'warden', null, { at: R.out.at, shield: R.out.sh ? true : undefined, bind: R.out.q >= 3 ? 'bop' : 'boe' }); s.k = 'gear'; s.n = R.out.gear === 'weapon' ? R.n.replace('Weapon', s.base || 'Weapon') : R.n; h += '<hr>' + baseTip(s, false); }
  if (it.v) h += `<div class="dim small">Sells for ${D.money(it.v)}</div>`;
  return h;
};
const baseClick = U.itemClick;
U.itemClick = function (it, i) { if (it && it.k === 'plan') return C.send({ c: 'readPlan', i }); if (baseClick) baseClick(it, i); };
if (window.ICONS) {
  const baseKey = ICONS.itemKey;
  ICONS.itemKey = function (it) { if (it && it.k === 'plan') return ICONS.has('i_plan') ? 'i_plan' : (ICONS.has('i_junk_poster') ? 'i_junk_poster' : null); return baseKey(it); };
  ICONS.item = (it, cls) => ICONS.html(ICONS.itemKey(it), cls);
}

// ---------------- Expert trainers ----------------
const prevDlg = U.dlgExtra;
U.dlgExtra = function (ty, n, body, npc) {
  if (prevDlg) prevDlg(ty, n, body, npc);
  const profs = Object.keys(D.PROFS).filter(k => D.PROFS[k].expert === ty); if (!profs.length) return;
  const me = C.me, pr = me.prof || {};
  for (const k of profs) {
    const P = D.PROFS[k], ex = me.expert && me.expert[k];
    body.append(el('div', 'shophd', 'Expert ' + P.n));
    if (!(k in pr)) { body.append(el('p', 'dim small', 'You don\'t know ' + P.n + '. ' + (k === 'smithing' ? 'Bess Ironside' : k === 'leather' ? 'Wendell Crane' : k === 'tonics' ? 'Doc Mabry' : 'Clementine Pruitt') + ' teaches it in Saltlick (and trade teachers in the capitals).')); continue; }
    if (ex) body.append(el('p', 'g small', 'You are an Expert. Your skill can rise to ' + ((me.caps || {})[k] || '') + ' at your level, and 200 at level 20.' + (D.MASTER && !(me.master || {})[k] ? ' Past 200, Philomena Ashby trains Master at Furnace Creek in Death Valley (level ' + D.MASTER.lvl + ').' : '')));
    else {
      const okL = me.l >= D.EXPERT.lvl, okS = pr[k] >= D.EXPERT.skill, okM = me.$ >= D.EXPERT.cost;
      body.append(el('p', 'small', `Expert training lifts your ${P.n} cap past 100 and opens the basin recipes. Needs level ${D.EXPERT.lvl} <span class="${okL ? 'g' : 'red'}">(${me.l})</span> and skill ${D.EXPERT.skill} <span class="${okS ? 'g' : 'red'}">(${pr[k]})</span>.`));
      const b = el('button', 'btn wide', 'Train Expert ' + P.n + ' (' + D.money(D.EXPERT.cost) + ')'); b.disabled = !(okL && okS && okM); b.onclick = () => C.send({ c: 'expert', p: k }); body.append(b);
    }
    const plans = D.sold(ty).filter(id => D.RECIPES[id].p === k);
    if (plans.length) {
      body.append(el('div', 'dim small', (k === 'smithing' ? 'Plans' : 'Patterns') + ' for sale:'));
      for (const id of plans) {
        const R = D.RECIPES[id], it = D.planItem(id), known = me.plans && me.plans[id], have = (me.bags || []).some(b => b.k === 'plan' && b.id === id);
        const r = el('div', 'eqrow shop', `<span><b style="color:${D.RARITY[it.q].c}">${esc(it.n)}</b><br><small class="${pr[k] >= R.s ? 'dim' : 'red'}">Requires ${P.n} ${R.s}${known ? ' · known' : have ? ' · in your bags' : ''}</small></span>`);
        r.firstChild.onmouseenter = (ev) => U.tip(U.itemTip(it), ev); r.firstChild.onmouseleave = () => U.tip(null);
        const b = el('button', 'btn' + (me.$ >= R.pc ? '' : ' ghost'), D.money(R.pc)); b.disabled = me.$ < R.pc || known; b.onclick = () => C.send({ c: 'buyPlan', r: id });
        r.append(b); body.append(r);
      }
    }
  }
};

// ---------------- Master training (0.70) ----------------
const prevDlg2 = U.dlgExtra;
U.dlgExtra = function (ty, n, body, npc) {
  if (prevDlg2) prevDlg2(ty, n, body, npc);
  if (!D.MASTER || ty !== D.MASTER.trainer) return;
  const me = C.me, pr = me.prof || {}, M = D.MASTER;
  const ks = Object.keys(pr).filter(k => D.masterable(k));
  body.append(el('div', 'shophd', 'Master Training'));
  body.append(el('p', 'small', `Master lifts a trade past 200, to 300 at level 60. Needs level ${M.lvl} <span class="${me.l >= M.lvl ? 'g' : 'red'}">(${me.l})</span>, skill ${M.skill} in the trade, and Expert first for a craft. ${D.money(M.cost)} each.`));
  if (!ks.length) { body.append(el('p', 'dim small', 'You have no trade that can be Mastered yet.')); return; }
  for (const k of ks) {
    const P = D.PROFS[k], ms = me.master && me.master[k], needEx = P.expert && !P.gather && !(me.expert && me.expert[k]);
    const r = el('div', 'eqrow shop', `<span><b>${esc(P.n)}</b><br><small class="${ms ? 'g' : pr[k] >= M.skill && !needEx ? 'dim' : 'red'}">${ms ? 'Master · cap ' + ((me.caps || {})[k] || '') : needEx ? 'Needs Expert ' + esc(P.n) : 'Skill ' + pr[k] + ' of ' + M.skill}</small></span>`);
    if (!ms) { const b = el('button', 'btn' + (me.$ >= M.cost ? '' : ' ghost'), 'Train'); b.disabled = !(me.l >= M.lvl && pr[k] >= M.skill && !needEx && me.$ >= M.cost); b.onclick = () => C.send({ c: 'master', p: k }); r.append(b); }
    body.append(r);
  }
};
})();
