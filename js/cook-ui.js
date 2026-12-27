// SUNDOWN REACH - cooking in the page: the Cooking window (V), Ma Delacroix's chuckwagon shop, fire models with
// flames, embers and one shared firelight, and the eating, drinking and cooking poses (with the food in hand).
// Food and props are Blender meshes from js/food-model.js.
(function () {
'use strict';
const D = WWD, W = WWW, U = UI, T = THREE;
const $ = (s, r) => (r || document).querySelector(s);
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const countMat = (id) => D.countIn(C.me ? C.me.bags : [], id);   // 0.58: stand-ins count

// ---------- keys, menu, aura names ----------
U.keyWin = U.keyWin || {}; U.keyWin.v = 'cook';
U.microExtra = (U.microExtra || []).concat([['cook', 'V', 'Cooking']]);
const IH = (k, g) => (window.ICONS && ICONS.html(k)) || g;
for (const id in D.FOODS) U.AURA['eat_' + id] = [D.FOODS[id].t === 'drink' ? 'Drinking ' + D.FOODS[id].n : 'Eating ' + D.FOODS[id].n, IH('i_food_' + id, D.FOODS[id].t === 'drink' ? '☕' : '🍲'), 0];
U.AURA.fed = ['Well Fed', IH('au_fed', '🍖'), 0]; U.AURA.fedrun = ['Well Fed', IH('au_fed', '🥧'), 0];

// ---------- the Cooking window ----------
const itemFor = (id) => D.MATS[id] ? { k: 'mat', id, n: D.MATS[id].n, c: 1, v: D.MATS[id].v } : { k: 'con', id, n: D.FOODS[id].n, c: 1 };
let sig = '';
const prevExtra = U.extraWin;
U.extraWin = function (name) {
  if (prevExtra) prevExtra(name);
  if (name !== 'cook') return;
  U.win('cook', 'Cooking', null, (o) => {
    const me = C.me; if (!me) return;
    const sk = (me.prof && me.prof.cooking) || 1, cap = D.skillCap(me.l), cd = C.cds && C.cds.campfire;
    const s = JSON.stringify([sk, cap, me.fire, !!cd, me.bags.filter(b => b.k === 'mat' || b.k === 'con').map(b => b.id + b.c)]);
    if (o.body.firstChild && s === sig) return; sig = s;
    o.body.innerHTML = '';
    o.body.append(el('div', 'prow', `<b>Cooking</b><span>${sk} / ${cap}</span>`), el('div', 'skillbar', `<i style="width:${sk / cap * 100}%"></i>`));
    const fire = el('div', 'firebar ' + (me.fire ? 'lit' : ''), me.fire ? '<span>🔥 You are by a fire.</span>' : '<span class="dim">No fire close by. Cook at a town cookfire or build one.</span>');
    if (!me.fire) { const b = el('button', 'btn', cd ? 'Fire ready in ' + Math.ceil(cd) + 's' : 'Build a campfire'); b.disabled = !!cd; b.onclick = () => C.send({ c: 'campfire' }); fire.append(b); }
    o.body.append(fire);
    for (const rid in D.COOK_RECIPES) {
      const R = D.COOK_RECIPES[rid], F = D.FOODS[R.out], ok = sk >= R.s;
      let max = 99; for (const m in R.m) max = Math.min(max, Math.floor(countMat(m) / R.m[m]));
      const mats = Object.keys(R.m).map(m => { const h = countMat(m); return `<span class="ing" style="color:${h >= R.m[m] ? '#9d9' : '#d77'}">${U.itemIcon(itemFor(m))}${esc(D.MATS[m].n)} ${h}/${R.m[m]}</span>`; }).join(' ');
      const r = el('div', 'rec cook' + (ok ? '' : ' no'), `<div class="prow"><span class="rname"><span class="cell xs">${U.itemIcon(itemFor(R.out))}</span>${esc(R.n)} x${R.c} <span class="dim small">(skill ${R.s})</span></span></div>
        <div class="mats">${mats}</div><div class="dim small">${F.t === 'drink' ? 'Drink' : 'Food'}${F.fed ? ' · Well Fed: ' + esc(F.fed.d) : ''}</div>`);
      r.onmouseenter = (e) => U.tip(`<b>${esc(F.n)}</b><br>${D.ABILITIES[R.out].desc}<br><span class="dim">${esc(F.d)}</span>`, e); r.onmouseleave = () => U.tip(null);
      if (ok) {
        const can = max > 0 && me.fire;
        const b = el('button', 'btn' + (can ? '' : ' ghost'), 'Cook'); b.disabled = !can; b.onclick = (e) => { e.stopPropagation(); C.send({ c: 'cook', r: rid, n: 1 }); };
        const ba = el('button', 'btn ghost', 'All (' + Math.min(20, max) + ')'); ba.disabled = !can || max < 2; ba.onclick = (e) => { e.stopPropagation(); C.send({ c: 'cook', r: rid, n: Math.min(20, max) }); };
        $('.prow', r).append(b, ba);
      }
      o.body.append(r);
    }
    o.body.append(el('p', 'dim small', 'Beasts and spiders drop meat when you loot them. Ma Delacroix at the chuckwagon in Saltlick sells beans, cornmeal, spices, coffee and ready food. Eat or drink from your bags while out of combat: sit still and you heal; eat long enough and you are Well Fed for 15 minutes.'));
  }, 430);
};
// keep the window current (fire distance, campfire cooldown)
let refT = 0;
const prevFrame = U.frame;
U.frame = function (dt) {
  prevFrame(dt);
  refT += dt; if (refT > 0.5) { refT = 0; if (U.isOpen('cook') && U.refresh) U.refresh('cook'); }
  fireFrame(dt);
};
// right-click a fire: open cooking
addEventListener('load', () => {
  const base = C.interact;
  C.interact = function (id, ev) { const e = C.ents.get(id); if (e && e.info && e.info.k === 'o' && e.info.ty === 'fire') { C.setTarget(0); sig = ''; U.toggle('cook', true); return; } return base(id, ev); };
});

// ---------- Ma Delacroix ----------
const prevDlg = U.dlgExtra;
U.dlgExtra = function (ty, n, body, npc) {
  if (prevDlg) prevDlg(ty, n, body, npc);
  if (ty !== 'ma') return;
  body.append(el('p', 'small', 'Chuckwagon goods:'));
  for (const id of D.MA_STOCK) {
    const it = itemFor(id), price = D.MATS[id] ? D.MATS[id].buy : D.FOODS[id].price;
    const row = el('div', 'eqrow shop', `<span><span class="cell xs">${U.itemIcon(it)}</span>${esc(it.n)}</span><b>${D.money(price)}</b>`);
    row.onmouseenter = (e) => U.tip(U.itemTip(it), e); row.onmouseleave = () => U.tip(null);
    for (const k of D.MATS[id] ? [1, 5, 10] : [1, 5]) { const b = el('button', 'btn' + (k > 1 ? ' ghost' : ''), k > 1 ? 'x' + k : 'Buy'); b.onclick = (e) => { e.stopPropagation(); C.send({ c: 'cookBuy', it: id, n: k }); }; row.append(b); }
    body.append(row);
  }
  const b = el('button', 'btn wide', 'Open cooking (V)'); b.onclick = () => { U.toggle('dlg', false); U.toggle('cook', true); }; body.append(b);
};
const prevMark = U.npcMarkExtra;
U.npcMarkExtra = (e) => (prevMark && prevMark(e)) || (e.info.ty === 'ma' ? '🍲' : '');
// food and ingredients in tooltips
const baseTip = U.itemTip;
U.itemTip = function (it, cmp) {
  if (it && it.k === 'mat' && D.MATS[it.id] && D.MATS[it.id].food) return `<b style="color:${U.itemCol(it)}">${esc(it.n)}</b>${it.c > 1 ? ' x' + it.c : ''}<br><span class="dim">Cooking ingredient · sells for ${D.money(it.v)} each</span><br><span class="small">Used in: ${Object.values(D.COOK_RECIPES).filter(R => R.m[it.id]).map(R => esc(R.n)).join(', ') || 'nothing yet'}</span>`;
  if (it && it.k === 'con' && D.FOODS[it.id]) { const F = D.FOODS[it.id]; return `<b>${esc(F.n)}</b>${it.c > 1 ? ' x' + it.c : ''}<br>${D.ABILITIES[it.id].desc}<br><span class="dim">${esc(F.d)}</span><br><span class="dim">Click to ${F.t === 'drink' ? 'drink' : 'eat'}.</span>`; }
  return baseTip(it, cmp);
};

// ---------- meshes from Blender ----------
const geoCache = new Map(); let foodMat = null;
const raw = (s) => { const bs = atob(s), u = new Uint8Array(bs.length); for (let i = 0; i < bs.length; i++) u[i] = bs.charCodeAt(i); return u.buffer; };
function foodGeo(name) {
  if (geoCache.has(name)) return geoCache.get(name);
  const M = window.FOOD_MODEL && FOOD_MODEL[name]; if (!M) { geoCache.set(name, null); return null; }
  const q = new Uint16Array(raw(M.pos)), p = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) { const c = i % 3; p[i] = M.mn[c] + q[i] / 65535 * (M.mx[c] - M.mn[c]); }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.BufferAttribute(p, 3));
  g.setAttribute('color', new T.BufferAttribute(new Uint8Array(raw(M.col)), 3, true));
  g.setIndex(new T.BufferAttribute(new Uint16Array(raw(M.idx)), 1));
  g.computeBoundingSphere();
  geoCache.set(name, g); return g;
}
function foodMesh(name, s) {
  const g = foodGeo(name); if (!g) return null;
  if (!foodMat) foodMat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const m = new T.Mesh(g, foodMat); if (s) m.scale.setScalar(s); m.castShadow = true; return m;
}
GFX.foodMesh = foodMesh;

// ---------- fires ----------
const fires = new Set(); let flameMat = null, flameGeo = null, light = null, embers = null, emPos = null, emSeed = null;
const EM = 60; let crk = 0;
function flameTex() {
  // painted pulp flame: a soft heat glow, then three nested tongues, red to white-gold, with hard cartoon edges
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(32, 96, 3, 32, 84, 44); gr.addColorStop(0, 'rgba(255,150,40,.55)'); gr.addColorStop(1, 'rgba(160,30,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 128);
  const tongues = (pts, c0, c1) => {
    const f = g.createLinearGradient(0, 124, 0, pts[0][1]); f.addColorStop(0, c0); f.addColorStop(1, c1); g.fillStyle = f;
    g.beginPath(); g.moveTo(32, 124);
    g.quadraticCurveTo(pts[1][0] - 8, 116, pts[1][0], pts[1][1]);
    g.quadraticCurveTo(pts[1][0] + 2, pts[1][1] + 24, pts[2][0], pts[2][1]);
    g.quadraticCurveTo(pts[2][0] - 8, pts[2][1] - 16, pts[0][0], pts[0][1]);
    g.quadraticCurveTo(pts[3][0] + 6, pts[0][1] + 28, pts[3][0], pts[3][1]);
    g.quadraticCurveTo(pts[4][0] - 6, pts[4][1] + 18, pts[4][0], pts[4][1]);
    g.quadraticCurveTo(pts[4][0] + 10, 116, 32, 124); g.fill();
  };
  tongues([[35, 6], [8, 58], [22, 68], [43, 52], [56, 46]], 'rgba(240,90,20,.95)', 'rgba(170,30,10,.55)');
  tongues([[30, 34], [15, 76], [25, 84], [40, 70], [49, 66]], 'rgba(255,180,30,1)', 'rgba(255,100,20,.85)');
  tongues([[33, 64], [22, 96], [29, 100], [37, 92], [43, 90]], 'rgba(255,252,220,1)', 'rgba(255,220,80,.9)');
  const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t;
}
function fireModel(info) {
  const g = new T.Group();
  const base = foodMesh('prop_campfire', 1.15); if (base) { base.castShadow = false; base.receiveShadow = true; g.add(base); }
  if (!flameMat) { flameMat = new T.MeshBasicMaterial({ map: flameTex(), transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false }); flameGeo = new T.PlaneGeometry(0.9, 1.5); flameGeo.translate(0, 0.72, 0); }
  const fl = new T.Group(); fl.position.y = 0.12; g.add(fl);
  for (let i = 0; i < 3; i++) { const p = new T.Mesh(flameGeo, flameMat); p.rotation.y = i * Math.PI / 3; p.renderOrder = 2; fl.add(p); }
  if (info.n === 'Cookfire') { const tp = foodMesh('prop_tripod', 1.5); if (tp) { tp.castShadow = false; g.add(tp); } } // town cookfires get a pot on a tripod
  g.userData.fire = { fl, ph: Math.random() * 10 }; g.userData.h = 1.2; g.userData.obj = true;
  return g;
}
const baseModel = GFX.makeModel;
GFX.makeModel = function (info) {
  if (info.k === 'o' && info.ty === 'fire') { const m = fireModel(info); fires.add(m); return m; }
  return baseModel(info);
};
// Ma's chuckwagon stands by the Saltlick cookfire: static scenery, built once
function buildWagon() {
  if (!GFX.zone || GFX.wagon) return;
  const F = (W.FIRES || []).find(f => f.wagon); if (!F) return;
  const wg = foodMesh('prop_chuckwagon', 1.55); if (!wg) return;
  wg.position.set(F.x - 2.6, W.heightAt('zone', F.x - 2.6, F.z + 5.5), F.z + 5.5); wg.rotation.y = Math.PI / 2 + 0.25; wg.receiveShadow = true;
  GFX.zone.add(wg); GFX.wagon = wg;
  const sk = foodMesh('ing_beansack', 0.55); if (sk) { sk.position.set(F.x - 0.6, W.heightAt('zone', F.x - 0.6, F.z + 3.3), F.z + 3.3); GFX.zone.add(sk); }
  const cm = foodMesh('ing_cornmeal', 0.5); if (cm) { cm.position.set(F.x + 0.1, W.heightAt('zone', F.x + 0.1, F.z + 3.6), F.z + 3.6); cm.rotation.y = 0.8; GFX.zone.add(cm); }
}
function fireFrame(dt) {
  if (!GFX.scene) return;
  buildWagon();
  if (!light) { light = new T.PointLight(0xff9a40, 0, 18, 2); GFX.scene.add(light); }
  if (!embers) {
    const g = new T.BufferGeometry(); emPos = new Float32Array(EM * 3); emSeed = new Float32Array(EM); for (let i = 0; i < EM; i++) emSeed[i] = Math.random();
    g.setAttribute('position', new T.BufferAttribute(emPos, 3)); g.setDrawRange(0, 0);
    embers = new T.Points(g, new T.PointsMaterial({ color: 0xffa040, size: 0.09, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false })); embers.frustumCulled = false; GFX.scene.add(embers);
  }
  const cam = GFX.cam.position; let best = null, bd = 40 * 40, n = 0;
  const tm = performance.now() / 1000;
  for (const m of fires) {
    if (!m.parent) { fires.delete(m); continue; }
    if (!m.visible) continue;
    const F = m.userData.fire, d2 = (m.position.x - cam.x) ** 2 + (m.position.z - cam.z) ** 2;
    if (d2 > 90 * 90) continue;
    F.ph += dt;
    const k = 1 + Math.sin(F.ph * 13) * 0.06 + Math.sin(F.ph * 7.3) * 0.08;
    F.fl.scale.set(1 + Math.sin(F.ph * 9) * 0.05, k, 1); F.fl.rotation.y += dt * 0.6;
    if (d2 < bd) { bd = d2; best = m; }
    // embers: a handful per near fire
    if (d2 < 45 * 45) for (let i = 0; i < 12 && n < EM; i++, n++) {
      const s = emSeed[n], life = (tm * (0.35 + s * 0.3) + s * 7) % 1;
      emPos[n * 3] = m.position.x + Math.sin(s * 40 + life * 3) * (0.15 + life * 0.4); emPos[n * 3 + 1] = m.position.y + 0.4 + life * 2.6; emPos[n * 3 + 2] = m.position.z + Math.cos(s * 33 + life * 2) * (0.15 + life * 0.4);
    }
  }
  embers.geometry.setDrawRange(0, n); embers.geometry.attributes.position.needsUpdate = true;
  crk -= dt; if (best && bd < 14 * 14 && crk <= 0) { crk = 0.5 + Math.random() * 0.8; SFX.play('crackle', best.position); }
  if (best && GFX.preset && GFX.preset.lights !== false) {
    light.position.set(best.position.x, best.position.y + 1.2, best.position.z);
    const night = GFX.night || 0, fl = 1 + Math.sin(tm * 17) * 0.08 + Math.sin(tm * 5.1) * 0.1;
    light.intensity = (6 + night * 40) * fl * Math.max(0, 1 - Math.sqrt(bd) / 40);
  } else light.intensity = 0;
}

// ---------- eating, drinking and cooking poses ----------
const BOWL = { beans: 1, stew: 1, chili: 1, peaches: 1 };
const HELD = { tamales: 'food_tamales', champurrado: 'food_champurrado', hardtack: 'food_hardtack', peaches: 'food_peaches', sarsaparilla: 'food_sarsaparilla', beans: 'food_beans', jerky: 'food_jerky', cornbread: 'food_cornbread', cowcoffee: 'food_cowcoffee',
  drumstick: 'food_drumstick', steak: 'food_steak', stew: 'food_stew', roast: 'food_roast', pie: 'food_pie', chili: 'food_chili', skewer: 'food_skewer' };
GFX.stHook = function (e) {
  const st = e.st, s = e.s; st.eat = null; st.cook = false; st.build = false;
  if (!s || (s.f & 1)) return;
  if (s.a) for (const a of s.a) if (a[0].startsWith('eat_')) st.eat = a[0].slice(4);
  if (e.id === C.you && C.moving) st.eat = null;
  if (s.c) { st.cook = s.c[0] === 'Cooking'; st.build = s.c[0] === 'Building a Fire'; }
};
function hand(L, side) { return side === 'L' ? L.armL : L.armR; }
function setHeld(m, key, slot, make) {
  const H = m.userData.held || (m.userData.held = {});
  const cur = H[slot];
  if (cur && cur.key === key) return cur.mesh;
  if (cur) { cur.mesh.parent && cur.mesh.parent.remove(cur.mesh); H[slot] = null; }
  if (!key) return null;
  const mesh = make(); if (!mesh) return null;
  H[slot] = { key, mesh }; return mesh;
}
const baseAnimate = GFX.animate;
GFX.animate = function (m, st, dt) {
  baseAnimate(m, st, dt);
  const body = m.userData.body, L = body && body.userData.rig;
  if (!L || !L.armR || !L.legL) return;
  const pose = st.dead ? null : st.eat ? 'eat' : st.cook ? 'cook' : st.build ? 'build' : null;
  st.pk = Math.max(0, Math.min(1, (st.pk || 0) + (pose ? dt * 4 : -dt * 4))); // blend in and out of the pose
  if (pose) st.lastPose = pose;
  const k = st.pk, P = pose || st.lastPose;
  const foodKey = pose === 'eat' ? st.eat : null;
  const bowl = foodKey && BOWL[foodKey];
  // props in hand
  setHeld(m, foodKey ? foodKey + (bowl ? 'L' : 'R') : null, 'food', () => { const f = foodMesh(HELD[foodKey], foodKey === 'sarsaparilla' ? 0.42 : 0.3); if (!f) return null; f.position.set(0, -0.86, 0.14); f.rotation.x = 0.9; hand(L, bowl ? 'L' : 'R').add(f); return f; });
  setHeld(m, pose === 'cook' ? 'skillet' : null, 'pan', () => { const f = foodMesh('prop_skillet', 0.55); if (!f) return null; f.position.set(0.46, -0.86, 0.1); f.rotation.set(1.15, Math.PI, 0); L.armL.add(f); return f; });
  setHeld(m, pose === 'cook' || (bowl && pose === 'eat') ? 'spoon' : null, 'spoon', () => { const f = new T.Mesh(new T.BoxGeometry(0.04, 0.42, 0.04), GFX.mat(0xb07a48)); f.position.set(0, -0.9, 0.18); f.rotation.x = 1.3; L.armR.add(f); return f; });
  if (k <= 0 || !P) return;
  st.pt = (st.pt || 0) + dt;
  const t = st.pt, lerp = (a, b) => a + (b - a) * k;
  if (P === 'eat') {
    body.position.y = lerp(body.position.y, -0.6);
    L.legL.rotation.x = lerp(L.legL.rotation.x, -1.45); L.legR.rotation.x = lerp(L.legR.rotation.x, -1.32);
    L.legL.rotation.z = lerp(0, -0.12); L.legR.rotation.z = lerp(0, 0.12);
    L.torso.rotation.x = lerp(L.torso.rotation.x, 0.06);
    const drink = D.FOODS[st.eat || ''] && D.FOODS[st.eat].t === 'drink';
    const cyc = (t % 2.6) / 2.6, bite = cyc < 0.25 ? cyc / 0.25 : cyc < 0.5 ? 1 : cyc < 0.7 ? 1 - (cyc - 0.5) / 0.2 : 0;
    const e = bite * bite * (3 - 2 * bite);
    if (bowl) {
      L.armL.rotation.x = lerp(L.armL.rotation.x, -1.05); L.armL.rotation.z = lerp(0, 0.45);
      L.armR.rotation.x = lerp(L.armR.rotation.x, -1.0 - e * 1.45); L.armR.rotation.z = lerp(0, -0.3 - e * 0.1);
    } else {
      L.armL.rotation.x = lerp(L.armL.rotation.x, -0.35); L.armL.rotation.z = lerp(0, -0.2);
      L.armR.rotation.x = lerp(L.armR.rotation.x, -0.75 - e * (drink ? 1.95 : 1.75)); L.armR.rotation.z = lerp(0, -0.25 - e * 0.15);
    }
    if (L.head) L.head.rotation.x = lerp(0, drink ? -e * 0.4 : e * 0.12 + Math.sin(t * 9) * 0.03 * e);
  } else if (P === 'cook' || P === 'build') {
    body.position.y = lerp(body.position.y, -0.42);
    L.legL.rotation.x = lerp(L.legL.rotation.x, -1.35); L.legR.rotation.x = lerp(L.legR.rotation.x, 1.05);
    L.torso.rotation.x = lerp(L.torso.rotation.x, 0.3);
    if (P === 'cook') {
      L.armL.rotation.x = lerp(L.armL.rotation.x, -1.15); L.armL.rotation.z = lerp(0, 0.18);
      L.armR.rotation.x = lerp(L.armR.rotation.x, -1.05 + Math.sin(t * 5.5) * 0.12); L.armR.rotation.z = lerp(0, -0.3 + Math.cos(t * 5.5) * 0.14);
      const pan = m.userData.held && m.userData.held.pan; if (pan) pan.mesh.rotation.z = Math.sin(t * 3) * 0.08; // a little shake of the pan
      st.sz = (st.sz || 0) - dt; if (st.sz <= 0) { st.sz = 1.1 + Math.random() * 0.6; if (m.position) SFX.play('sizzle', m.position); }
    } else {
      const s1 = Math.max(0, Math.sin(t * 8)), s2 = Math.max(0, Math.sin(t * 8 + Math.PI));
      L.armL.rotation.x = lerp(L.armL.rotation.x, -0.9 - s1 * 0.4); L.armR.rotation.x = lerp(L.armR.rotation.x, -0.9 - s2 * 0.4);
    }
    if (L.head) L.head.rotation.x = lerp(0, 0.35);
  }
};
})();
