// SUNDOWN REACH - 0.33: regions in the page. Rail tickets at every station, and the map of America (open it from the
// map window or with Shift+M): every Personage's homeland and capital, the rail lines, and where you are.
'use strict';
(() => {
const D = WWD, W = WWW, U = UI;
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const esc = U.esc;

// ---------------- rail tickets ----------------
const prevDlg = U.dlgExtra;
U.dlgExtra = function (ty, n, body, npc) {
  if (prevDlg) prevDlg(ty, n, body, npc);
  const map = C.me && C.me.map; if (!map || !D.isStation(map, ty)) return;
  const lines = D.railFrom(map); if (!lines.length) return;
  body.append(el('div', 'shophd', 'Rail tickets'));
  for (const L of lines) {
    // 0.59: behind the other side's lines only from level 15
    const g = D.SIDE_GROUND && D.SIDE_GROUND[L.to], enemy = !!(g && C.me.side && C.me.side !== g), need = enemy ? Math.max(L.lvl, D.SIDE_RAIL_LVL || 15) : L.lvl;
    const ok = C.me.l >= need, G0 = D.GEO[L.to] || {};
    const b = el('button', 'btn wide' + (ok ? '' : ' ghost'), `Ride to ${esc(D.mapName(L.to))}${G0.state ? ', ' + esc(G0.state) : ''}${ok ? (enemy ? ' (behind enemy lines)' : '') : ' (level ' + need + ')'}`);
    b.disabled = !ok; b.onclick = () => { C.send({ c: 'rail', to: L.to }); U.toggle('dlg', false); };
    body.append(b);
  }
};

// ---------------- the map of America ----------------
const US = [[-124.7, 48.4], [-123, 48.5], [-122.8, 49], [-95.2, 49], [-94.8, 49.4], [-94.6, 48.7], [-93, 48.6], [-89.6, 48], [-84.5, 46.5], [-82.5, 45.3], [-82.4, 43], [-79, 43.3],
  [-79.2, 43.6], [-76.3, 44.2], [-74.7, 45], [-71.5, 45], [-70, 46.7], [-69.2, 47.4], [-67.8, 47.1], [-67, 45], [-70.2, 43.7], [-70.6, 42.6], [-70, 41.8], [-71.4, 41.4], [-73.9, 40.6],
  [-74.2, 39.6], [-75, 38.8], [-75.5, 37.7], [-76, 36.9], [-75.5, 35.3], [-76.6, 34.7], [-78, 33.9], [-79.2, 33.2], [-80.9, 32], [-81.4, 30.7], [-80.6, 28.4], [-80.1, 26.5], [-80.4, 25.2],
  [-81.1, 25.1], [-81.8, 26.1], [-82.7, 27.9], [-82.8, 29.2], [-84, 30], [-85.4, 29.7], [-86.5, 30.4], [-88, 30.7], [-89.6, 30.2], [-89.4, 29], [-90.2, 29.1], [-91.3, 29.3], [-93.8, 29.7],
  [-95, 29.2], [-96.6, 28.3], [-97.4, 27.4], [-97.2, 26], [-99.1, 26.5], [-100.3, 28], [-101.4, 29.8], [-103, 29], [-104.5, 29.6], [-106.5, 31.8], [-108.2, 31.8], [-108.2, 31.3], [-111.1, 31.3],
  [-114.8, 32.5], [-117.1, 32.5], [-118.4, 34], [-120.6, 34.6], [-121.9, 36.6], [-122.5, 37.8], [-123.7, 39], [-124.2, 40.4], [-124.2, 42], [-124.5, 43.5], [-123.9, 46.3]];
const LAKES = [[[-92.1, 46.7], [-90.4, 46.6], [-87.5, 46.4], [-84.6, 46.5], [-84.9, 47], [-86.5, 48.6], [-88.5, 48.4], [-89.7, 47.9]],
  [[-87.8, 42], [-87.5, 41.6], [-86.6, 41.9], [-86.2, 43.6], [-86, 45], [-85, 45.8], [-86.6, 45.9], [-87.6, 44.9], [-88, 43.8]],
  [[-82.5, 43.1], [-82.1, 44.2], [-83.4, 44.6], [-83.4, 45.8], [-84.6, 45.9], [-81.6, 45.6], [-81.7, 44.6]],
  [[-83.5, 41.7], [-82, 41.5], [-79.8, 42.2], [-78.9, 42.9], [-81, 42.6]], [[-79.8, 43.3], [-76.3, 43.5], [-76.2, 44.1], [-79, 43.9]]];
const RIVER = [[-95.2, 47.2], [-93.3, 45], [-91.2, 43.5], [-90.6, 41.6], [-91.4, 40.4], [-90.2, 38.7], [-89.3, 37], [-90.1, 35.1], [-91.1, 33], [-91.4, 31], [-90.1, 29.95], [-89.4, 29.2]];
const CW = 640, CH = 400, M = 20;
const px = (lon, lat) => [M + (lon + 125) / 59 * (CW - 2 * M), M + (50 - lat) / 26 * (CH - 2 * M - 30)];
let hoverK = null;
function drawAmerica(cv) {
  const x = cv.getContext('2d'); x.clearRect(0, 0, CW, CH);
  const bg = x.createLinearGradient(0, 0, 0, CH); bg.addColorStop(0, '#2a3a44'); bg.addColorStop(1, '#1e2a32'); x.fillStyle = bg; x.fillRect(0, 0, CW, CH);
  const path = (pts, close) => { x.beginPath(); pts.forEach((p, i) => { const q = px(p[0], p[1]); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); }); if (close) x.closePath(); };
  path(US, true); const land = x.createLinearGradient(0, 0, CW, 0); land.addColorStop(0, '#c8a878'); land.addColorStop(0.45, '#c8b48a'); land.addColorStop(1, '#a8b080'); x.fillStyle = land; x.fill();
  x.lineWidth = 2; x.strokeStyle = '#5a4630'; x.stroke();
  for (const L of LAKES) { path(L, true); x.fillStyle = '#3a5a6a'; x.fill(); x.lineWidth = 1; x.strokeStyle = '#2a4050'; x.stroke(); }
  path(RIVER); x.strokeStyle = '#4a6a7a'; x.lineWidth = 1.6; x.stroke();
  // rail: the lines that run, and the planned trunk line between capitals
  const caps = Object.keys(D.HOMELANDS).map(k => D.HOMELANDS[k]);
  x.setLineDash([4, 5]); x.strokeStyle = 'rgba(60,40,20,.55)'; x.lineWidth = 1.4;
  const trunk = ['frontiersman', 'lawman', 'administrator', 'cityslicker', 'outlaw', 'settler'];
  x.beginPath(); trunk.forEach((k, i) => { const H = D.HOMELANDS[k], q = px(H.lon, H.lat); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); }); { const H = D.HOMELANDS.outlaw, q = px(H.lon, H.lat); x.moveTo(q[0], q[1]); const F = D.HOMELANDS.frontiersman, f = px(F.lon, F.lat); x.lineTo(f[0], f[1]); } x.stroke(); x.setLineDash([]);
  x.strokeStyle = '#2a1a10'; x.lineWidth = 2.4;
  for (const L of D.RAIL_LINES.concat([['zone', 'basin', 10]])) { const a = D.GEO[L[0]], b = D.GEO[L[1]]; if (!a || !b) continue; const p = px(a.lon, a.lat), q = px(b.lon, b.lat); x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke(); }
  // homelands
  x.textAlign = 'center';
  for (const k in D.HOMELANDS) {
    const H = D.HOMELANDS[k], open = H.start && (H.start === 'zone' || D.REGIONS[H.start]), capOpen = H.capital && D.REGIONS[H.capital], R = D.RACES[k];
    const s = px(H.slon || H.lon - 0.8, H.slat || H.lat + 0.3), c = px(H.lon, H.lat);
    x.globalAlpha = open ? 0.38 : 0.18; x.fillStyle = H.col; x.beginPath(); x.ellipse((s[0] + c[0]) / 2, (s[1] + c[1]) / 2, 34 + Math.hypot(s[0] - c[0], s[1] - c[1]) / 2, 26, Math.atan2(c[1] - s[1], c[0] - s[0]), 0, 6.283); x.fill(); x.globalAlpha = 1;
    if (H.slon) { x.fillStyle = H.col; x.beginPath(); x.arc(s[0], s[1], 3.5, 0, 6.283); x.fill(); }
    // the capital: a star
    x.fillStyle = capOpen ? '#ffd860' : '#e8d8b0'; x.strokeStyle = '#2a1a10'; x.lineWidth = 1.2; star(x, c[0], c[1], capOpen ? 7 : 5.5); x.fill(); x.stroke();
    x.font = 'bold 12px Georgia,serif'; x.lineWidth = 3; x.strokeStyle = 'rgba(30,20,10,.8)'; x.strokeText(H.city, c[0], c[1] - 11); x.fillStyle = capOpen ? '#ffe8a0' : '#f0e4c8'; x.fillText(H.city, c[0], c[1] - 11);
    x.font = 'bold 11px Georgia,serif'; x.lineWidth = 3; x.strokeStyle = 'rgba(30,20,10,.75)'; x.strokeText(R ? R.name : k, c[0], c[1] + 18); x.fillStyle = open ? '#fff4d8' : '#e8d8b8'; x.fillText(R ? R.name : k, c[0], c[1] + 18);
    if (!open) { x.font = 'italic 10px Georgia,serif'; x.strokeText('being settled', c[0], c[1] + 30); x.fillStyle = '#d8c8a8'; x.fillText('being settled', c[0], c[1] + 30); }
  }
  // 0.59: the Union's and the Confederacy's own ground: a homeland dot and a capital star in the side's colour
  const SIDECOL = { union: '#5a7ae0', confed: '#c8b490' };
  for (const k in (D.SIDES || {})) {
    const S0 = D.SIDES[k], cg = D.GEO[S0.capital], sg = D.GEO[S0.start]; if (!cg) continue;
    const c = px(cg.lon, cg.lat), s0 = sg ? px(sg.lon, sg.lat) : c;
    x.globalAlpha = 0.4; x.fillStyle = SIDECOL[k]; x.beginPath(); x.ellipse((s0[0] + c[0]) / 2, (s0[1] + c[1]) / 2, 14 + Math.hypot(s0[0] - c[0], s0[1] - c[1]) / 2, 10, Math.atan2(c[1] - s0[1], c[0] - s0[0]), 0, 6.283); x.fill(); x.globalAlpha = 1;
    if (sg) { x.fillStyle = SIDECOL[k]; x.strokeStyle = '#1a1410'; x.lineWidth = 1; x.beginPath(); x.arc(s0[0], s0[1], 3.5, 0, 6.283); x.fill(); x.stroke(); }
    x.fillStyle = SIDECOL[k]; x.strokeStyle = '#1a1410'; x.lineWidth = 1.2; star(x, c[0], c[1], 6.5); x.fill(); x.stroke();
    x.textAlign = 'right'; x.font = 'bold 11px Georgia,serif'; x.lineWidth = 3; x.strokeStyle = 'rgba(30,20,10,.8)'; const name = cg.n.replace(' City', ''); x.strokeText(name, c[0] - 9, c[1] + 4); x.fillStyle = '#f4ecd8'; x.fillText(name, c[0] - 9, c[1] + 4);
  }
  x.textAlign = 'left'; x.font = '11px Arial,sans-serif';
  if (D.SIDES) { let sx = M + 2; for (const k in D.SIDES) { x.fillStyle = SIDECOL[k]; x.fillRect(sx, 8, 10, 10); x.fillStyle = '#e8dcc0'; x.fillText(D.SIDES[k].n, sx + 14, 17); sx += x.measureText(D.SIDES[k].n).width + 30; } }
  x.textAlign = 'center';
  // the regions that exist (the Reach and the Basin beside Phoenix)
  for (const m of ['zone', 'basin']) { const g = D.GEO[m], q = px(g.lon, g.lat); x.fillStyle = '#7a4a2a'; x.beginPath(); x.arc(q[0], q[1], 3, 0, 6.283); x.fill(); }
  // you are here
  const me = C.me && D.GEO[C.me.map]; if (me) { const q = px(me.lon, me.lat), t = (performance.now() / 600) % 1; x.strokeStyle = '#ff4030'; x.lineWidth = 2; x.beginPath(); x.arc(q[0], q[1], 5 + t * 9, 0, 6.283); x.globalAlpha = 1 - t; x.stroke(); x.globalAlpha = 1; x.fillStyle = '#ff4030'; x.beginPath(); x.arc(q[0], q[1], 4, 0, 6.283); x.fill(); }
  // legend
  x.textAlign = 'left'; x.font = '11px Arial,sans-serif'; let lx = M;
  for (const k in D.HOMELANDS) { const R = D.RACES[k]; x.fillStyle = D.HOMELANDS[k].col; x.fillRect(lx, CH - 18, 10, 10); x.fillStyle = '#e8dcc0'; x.fillText(R ? R.name : k, lx + 14, CH - 9); lx += x.measureText(R ? R.name : k).width + 30; }
  x.fillStyle = '#ffd860'; star(x, CW - 120, CH - 13, 5); x.fill(); x.fillStyle = '#e8dcc0'; x.fillText('capital', CW - 110, CH - 9);
  x.fillStyle = '#ff4030'; x.beginPath(); x.arc(CW - 54, CH - 13, 4, 0, 6.283); x.fill(); x.fillStyle = '#e8dcc0'; x.fillText('you', CW - 46, CH - 9);
}
function star(x, cx, cy, r) { x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; i ? x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : x.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); }
U.drawAmerica = drawAmerica;
function tipFor(mx, my) {
  for (const k in D.HOMELANDS) { const H = D.HOMELANDS[k], c = px(H.lon, H.lat); if (Math.hypot(mx - c[0], my - c[1]) < 16) return k; }
  return null;
}
const baseStart = U.start;
U.start = function () {
  baseStart.apply(this, arguments);
  const o = U.win('america', 'The Map of America', (o) => {
    o.body.innerHTML = `<canvas width="${CW}" height="${CH}" class="usmap"></canvas><div class="dim small usnote"></div>`;
    const cv = o.body.querySelector('canvas');
    cv.onmousemove = (e) => { const r = cv.getBoundingClientRect(), k = tipFor((e.clientX - r.left) * CW / r.width, (e.clientY - r.top) * CH / r.height); if (k !== hoverK) { hoverK = k; } if (k) { const H = D.HOMELANDS[k], R = D.RACES[k], open = H.start && (H.start === 'zone' || D.REGIONS[H.start]); U.tip(`<b style="color:${H.col}">${esc(R.name)}</b><br>Starts in ${esc(H.startName)}, capital ${esc(H.city)}, ${esc(H.state)}<br><span class="dim">${open ? 'Open to ride' : 'Being settled: coming in a later build'}</span>`, e); } else U.tip(null); };
    cv.onmouseleave = () => U.tip(null);
  }, (o) => { drawAmerica(o.body.querySelector('canvas')); const me = C.me && D.GEO[C.me.map]; o.body.querySelector('.usnote').textContent = me ? 'You are in ' + me.n + ', ' + (me.state || '') + '. Rail lines in solid black run now; the dashed trunk line comes as homelands open.' : ''; }, CW + 26);
  addMapButton();
};
// a button on the local map to open it (the local map window may be made on first use)
function addMapButton() {
  for (const w of document.querySelectorAll('#wins .win')) { const t = w.querySelector('.wt'); if (t && /^Sundown Reach/.test(t.textContent) && !t.querySelector('.mapus')) { const b = el('button', 'btn mapus', 'America'); b.title = 'The map of America (Shift+M)'; b.onclick = (e) => { e.stopPropagation(); U.toggle('america', true); }; b.onmousedown = (e) => e.stopPropagation(); t.insertBefore(b, t.querySelector('.x')); } }
}
const baseToggle = U.toggle;
U.toggle = function (name, force) { const r = baseToggle.apply(this, arguments); if (name === 'map') addMapButton(); return r; };
// keep the "you are here" ring moving while it is open
const baseFrame = U.frame; let acc = 0;
U.frame = function (dt) { baseFrame(dt); acc += dt; if (acc > 0.1 && U.isOpen && U.isOpen('america')) { acc = 0; U.refresh('america'); } };
addEventListener('keydown', (e) => { if (e.key === 'M' && e.shiftKey && !/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '') && C.me) { U.toggle('america'); setTimeout(() => { if (U.isOpen('map')) U.toggle('map', false); }, 0); } });
})();
(() => { const U = UI, W = WWW; const prevMark = U.npcMarkExtra; U.npcMarkExtra = (e) => { const st = [].concat(...Object.values(W.RAIL_STATIONS || {})); return e.info && st.includes(e.info.ty) && !['marisol', 'ike'].includes(e.info.ty) ? '⛟' : (prevMark ? prevMark(e) : ''); }; })();

// ---------------- townsfolk doing a Saltlick person's job (0.34) ----------------
// a livery keeper in Catskill Landing gets Juniper's horse list, a trade teacher in New York gets Bess's lessons, and so on
(() => {
  const U = UI, D = WWD;
  const prevDlg = U.dlgExtra;
  U.dlgExtra = function (ty, n, body, npc) { if (prevDlg) prevDlg(D.actsAs ? D.actsAs(ty) : ty, n, body, npc); };
  const prevMark = U.npcMarkExtra;
  U.npcMarkExtra = function (e) {
    if (!prevMark) return '';
    const a = e && e.info && D.actsAs ? D.actsAs(e.info.ty) : null;
    if (!a || a === e.info.ty) return prevMark(e);
    return prevMark(Object.assign({}, e, { info: Object.assign({}, e.info, { ty: a }) }));
  };
})();
