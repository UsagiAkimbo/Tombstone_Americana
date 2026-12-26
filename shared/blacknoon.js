// TOMBSTONE: AMERICANA - 0.67: Black Noon Rising, the late wiring. The chapter zones load with the other zones (so inns,
// wildlife, blight, materials, fishing and side loot treat them like every other region), which is before the side
// capitals exist. This file runs after them and gives Washington City and Richmond the same spur line and breadcrumb the
// six Personage capitals have, for every chapter that has been written.
'use strict';
(function (root) {
const isNode = typeof module !== 'undefined' && module.exports;
const D = isNode ? require('./data.js') : root.WWD, W = isNode ? require('./world.js') : root.WWW;
if (!D.BLACK_NOON) return;
// each chapter: [zone, the breadcrumb list, id prefix, level, template breadcrumb]
const CHAPTERS = [['tombstone', 'TB_CALLS', 'tb_call_', 20, 'tb_call_phoenix'], ['comstock', 'CS_CALLS', 'cs_call_', 30, 'cs_call_phoenix'],
  ['altamaha', 'AR_CALLS', 'ar_call_', 40, 'ar_call_phoenix'],
  ['deathvalley', 'DV_CALLS', 'dv_call_', 50, 'dv_call_phoenix']];
const SIDE_CAPS = ['washington', 'richmond'];
for (const [zone, list, pre, lvl, tpl] of CHAPTERS) {
  const calls = D[list], T = D.QUESTS[tpl]; if (!calls || !T) continue;
  for (const cap of SIDE_CAPS) {
    const st = [].concat(W.RAIL_STATIONS[cap] || [])[0]; if (!st) continue;
    const id = pre + cap; if (D.QUESTS[id]) continue;
    D.QUESTS[id] = Object.assign({}, T, { giver: st, obj: T.obj.map(o => Object.assign({}, o)) });
    calls.push(id);
    const at = D.QUEST_ORDER.indexOf(tpl); D.QUEST_ORDER.splice(at < 0 ? D.QUEST_ORDER.length : at + 1, 0, id);
    if (!D.RAIL_LINES.some(l => l[0] === zone && l[1] === cap)) D.RAIL_LINES.push([zone, cap, lvl]);
  }
}
})(typeof window !== 'undefined' ? window : globalThis);
