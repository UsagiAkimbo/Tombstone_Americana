// TOMBSTONE: AMERICANA - 0.74: walk-in rooms for every building shared/indoors.js flagged. Each one gets a real room
// inside its own footprint with an open doorway on the side its people stand at: collision (walls and solid furniture
// in place of the old solid box), floor height and porch ramp, where its people stand, what furniture goes where, and
// the camera and weather boxes. This file is the one source of truth for that on the server, in solo play and on the
// page; js/walkins-gfx.js cuts the doorway out of the exterior and draws the room from the same data.
// Loaded after shared/indoors.js, before the world is made.
//
// A room is written in its own frame: u across (+ is your right as you walk in), v from the inner face of the front wall
// inward. A furniture piece is { t, x, z, nx, nz, k }: the middle of its back edge, the way it faces, and its scale; its
// footprint is PIECES[t] (across, out) times k.
'use strict';
(function (root) {
const isNode = typeof module !== 'undefined' && module.exports;
const S = isNode ? require('./sim.js') : { D: root.WWD, W: root.WWW };
const D = S.D, W = S.W;

const WALL = 0.3, R = 0.6;
// maps whose buildings are drawn by drawPhoenixBuilding (js/regions-gfx.js); every other region is drawn by drawEast
const WEST = new Set(['phoenix', 'comstock', 'tombstone', 'deathvalley']);
// footprint [across, out from its back edge, solid]
const PIECES = {
  counter: [4.6, 1.5, 1], shelf: [4, 1, 1], bookcase: [4, 0.9, 1], safe: [1.8, 1.5, 1], stove: [1.8, 1.8, 1], fireplace: [5, 1.6, 1],
  table: [4.6, 4.6, 1], bench: [4, 1.1, 1], piano: [3.6, 2.6, 1], sideboard: [3.6, 1.1, 1], armchairs: [4.6, 2.4, 1], barrels: [3, 1.8, 1],
  crates: [3.2, 1.9, 1], sacks: [3, 2, 1], trunks: [3.2, 1.5, 1], wardrobe: [2.8, 1.2, 1], bed: [2.6, 4, 1], cot: [2.2, 3.8, 1], bunk: [2.4, 4, 1],
  screen: [3.2, 2.2, 1], guns: [3.4, 0.8, 1], scale: [2.4, 1.8, 1], coats: [2, 1.2, 1], plant: [1.4, 1.4, 1], block: [2.4, 2.4, 1],
  rail: [3.8, 1.3, 1], vanity: [3, 2.2, 1],
  // pieces of this file's own (built in js/walkins-gfx.js)
  bureau: [3.4, 1.5, 1], teller: [4.6, 1.3, 1], ticket: [4.2, 1.3, 1], bar: [4.6, 1.4, 1], workbench: [4, 1.5, 1], anvil: [2.2, 1.4, 1],
  forge: [3.2, 2.2, 1], trough: [2.8, 1.1, 1], toolrack: [3.2, 0.6, 1], stall: [0.3, 3.6, 1], hay: [2.4, 1.8, 1], saddles: [3, 1.4, 1],
  pew: [3.6, 1.0, 1], altar: [3.4, 1.4, 1], lectern: [1, 0.9, 1], pigeonholes: [3.6, 0.7, 1], press: [3, 2.6, 1], casecab: [3, 0.9, 1],
  exam: [1.6, 3.4, 1], mannequin: [1.2, 1.2, 1], bolts: [3.4, 1.2, 1], coffin: [1.6, 3.6, 1], barberchair: [1.8, 2.2, 1], tub: [3, 1.8, 1],
  pupil: [2.2, 1.8, 1], board: [3.6, 0.4, 0], stage: [6, 3, 1], cargo: [3.6, 2.6, 1], lathe: [3.4, 1.4, 1], flag: [1.2, 1.2, 1],
};
// what each kind of room holds: front, the piece between a keeper and the door; behind, what stands at their back;
// walls, what goes round the room (more of the list in a bigger room); rows, pieces set out on the open floor
const TYPES = {
  'Inn': { front: 'bureau', behind: 'pigeonholes', walls: ['fireplace', 'armchairs', 'table', 'coats', 'bed', 'wardrobe', 'trunks', 'sideboard', 'plant', 'bench'], rows: ['table'], ceil: 5, rug: 1 },
  'General store': { front: 'counter', behind: 'shelf', walls: ['shelf', 'shelf', 'barrels', 'sacks', 'crates', 'stove', 'bolts', 'shelf', 'scale', 'barrels'], rows: ['crates', 'barrels'], ceil: 4.8 },
  'Smithy': { front: 'anvil', behind: 'forge', walls: ['toolrack', 'trough', 'workbench', 'barrels', 'crates', 'toolrack', 'sacks', 'anvil'], ceil: 5, floor: 'stone' },
  'Station': { front: 'ticket', behind: 'pigeonholes', walls: ['bench', 'bench', 'trunks', 'stove', 'trunks', 'bench', 'crates', 'plant'], rows: ['bench'], ceil: 5.5 },
  'Home': { front: 'table', behind: 'fireplace', walls: ['bed', 'stove', 'wardrobe', 'armchairs', 'trunks', 'shelf', 'sideboard', 'bookcase', 'plant'], ceil: 4.2, rug: 1, small: 1 },
  'Church': { front: 'lectern', behind: 'sideboard', walls: ['bookcase', 'plant', 'coats', 'bench'], rows: ['pew'], altar: 'altar', ceil: 7, rug: 1 },
  'Office': { front: 'bureau', behind: 'bookcase', walls: ['safe', 'casecab', 'armchairs', 'bookcase', 'coats', 'stove', 'bureau', 'trunks', 'plant'], ceil: 4.6, rug: 1 },
  'Works': { front: 'workbench', behind: 'toolrack', walls: ['crates', 'barrels', 'lathe', 'toolrack', 'sacks', 'cargo', 'crates', 'stove', 'scale'], rows: ['cargo', 'crates'], ceil: 5.5, floor: 'stone' },
  'Post and assay office': { front: 'counter', behind: 'pigeonholes', walls: ['pigeonholes', 'safe', 'scale', 'sacks', 'trunks', 'bureau', 'stove', 'crates'], ceil: 4.8 },
  'Bank': { front: 'teller', behind: 'safe', walls: ['safe', 'safe', 'bench', 'casecab', 'bureau', 'plant', 'bench', 'armchairs'], ceil: 6, rug: 1 },
  'Government hall': { front: 'bureau', behind: 'bookcase', walls: ['flag', 'flag', 'bookcase', 'bench', 'armchairs', 'casecab', 'sideboard', 'bureau', 'bench', 'plant', 'bookcase'], rows: ['pew'], ceil: 6.5, rug: 1 },
  'Stable': { front: 'trough', behind: 'saddles', walls: ['hay', 'saddles', 'barrels', 'sacks', 'toolrack', 'hay', 'crates'], stalls: 1, ceil: 5.5, floor: 'stone' },
  'Trade hall': { front: 'workbench', behind: 'toolrack', walls: ['workbench', 'toolrack', 'anvil', 'bolts', 'crates', 'shelf', 'lathe', 'mannequin', 'stove'], rows: ['workbench'], ceil: 5.5 },
  'Trading post': { front: 'counter', behind: 'shelf', walls: ['shelf', 'barrels', 'sacks', 'crates', 'scale', 'guns', 'bolts', 'trunks', 'stove', 'safe'], rows: ['cargo', 'barrels'], ceil: 5 },
  'Landing office': { front: 'counter', behind: 'pigeonholes', walls: ['cargo', 'barrels', 'bureau', 'trunks', 'stove', 'bench', 'crates', 'sacks'], ceil: 4.8 },
  'Eatery': { front: 'bar', behind: 'shelf', walls: ['stove', 'barrels', 'sideboard', 'table', 'sacks', 'coats', 'shelf'], rows: ['table'], ceil: 4.8 },
  'Saloon': { front: 'bar', behind: 'shelf', walls: ['piano', 'table', 'barrels', 'table', 'coats', 'stove', 'bench'], rows: ['table'], ceil: 5.5, rug: 1 },
  'Sheriff\'s office': { front: 'bureau', behind: 'guns', walls: ['guns', 'cot', 'cot', 'stove', 'casecab', 'bench', 'safe', 'coats'], ceil: 4.8 },
  'Doctor\'s office': { front: 'bureau', behind: 'casecab', walls: ['exam', 'cot', 'screen', 'casecab', 'bookcase', 'stove', 'coats', 'bench'], ceil: 4.6 },
  'School or library': { front: 'bureau', behind: 'board', walls: ['bookcase', 'bookcase', 'bookcase', 'stove', 'bench', 'coats'], rows: ['pupil'], ceil: 5, rug: 1 },
  'Fort': { front: 'bureau', behind: 'guns', walls: ['guns', 'bunk', 'bunk', 'barrels', 'crates', 'stove', 'flag', 'trunks', 'table'], ceil: 5, floor: 'stone' },
  'Newspaper office': { front: 'bureau', behind: 'casecab', walls: ['press', 'casecab', 'workbench', 'crates', 'stove', 'bookcase', 'trunks', 'coats'], ceil: 4.8 },
  'Workshop': { front: 'workbench', behind: 'toolrack', walls: ['lathe', 'toolrack', 'crates', 'shelf', 'barrels', 'stove', 'anvil'], ceil: 5 },
  'Gunsmith': { front: 'counter', behind: 'guns', walls: ['guns', 'guns', 'lathe', 'crates', 'barrels', 'stove', 'safe', 'workbench'], ceil: 4.8 },
  'Undertaker': { front: 'bureau', behind: 'shelf', walls: ['coffin', 'coffin', 'workbench', 'plant', 'bench', 'armchairs'], ceil: 4.6 },
  'Clothier': { front: 'counter', behind: 'bolts', walls: ['mannequin', 'mannequin', 'rail', 'bolts', 'vanity', 'wardrobe', 'armchairs'], ceil: 4.8, rug: 1 },
  'Barber and baths': { front: 'sideboard', behind: 'shelf', walls: ['barberchair', 'barberchair', 'tub', 'screen', 'bench', 'coats', 'stove'], ceil: 4.6 },
  'Theater': { front: 'counter', behind: 'screen', walls: ['piano', 'bench', 'coats', 'plant', 'bench'], rows: ['pew'], altar: 'stage', ceil: 6.5, rug: 1 },
  'Arena office': { front: 'bureau', behind: 'guns', walls: ['bench', 'trunks', 'flag', 'casecab', 'barrels', 'stove'], ceil: 4.8 },
};

// ---------------- how each kind of exterior is built (js/*-gfx.js) ----------------
// eave: where its walls stop; plinth: the floor must clear this (both above the drawn base, hf(centre) - 0.25);
// fi: the drawn front wall stands this far back from the footprint; si/bi: sides and back; du: where its painted door
// is along the front; dw, dh: the doorway; roof: nothing over the porch is lower than this; flat: platform out front
function shapeOf(map, B) {
  const [, , w, d, h, kind] = B, west = WEST.has(map), face = B[7] || 's', L = face === 'n' || face === 's' ? w : d, Dp = face === 'n' || face === 's' ? d : w;
  const s = { eave: h, plinth: 0, fi: 0, si: 0, bi: 0, du: 0, dw: 3, dh: 3, roof: 99, flat: 0.8 };
  if (west) {
    if (kind === 'church') Object.assign(s, { si: 3, eave: h });
    else if (kind === 'capitol') Object.assign(s, { plinth: 1.0, eave: h + 1, dw: 3.4, dh: 3.6, flat: 3.4 });
    else if (kind === 'bank') Object.assign(s, { plinth: 0.5, dh: 3.4, flat: 4.2 });
    else if (kind === 'station') Object.assign(s, { dh: 2.9, roof: 3.45 });
    else if (kind === 'hotel') Object.assign(s, { roof: 3.45, dh: 2.9 });
    else if (kind === 'saloon') Object.assign(s, { roof: 3.4, dh: 2.8 });
    else if (kind === 'store' || kind === 'shopfront') Object.assign(s, { roof: 3.2, dh: 2.7 });
    else if (kind === 'stable') Object.assign(s, { dw: 4, dh: 3.4 });
    else if (kind === 'warehouse') Object.assign(s, { dw: 4.2, dh: 4 });
    else if (kind === 'adobe' || kind === 'office') Object.assign(s, { dh: 2.8, roof: 3.15 });
  } else if (kind === 'frame') Object.assign(s, { eave: Math.min(h, 6.5), roof: 2.9, dh: 2.5, dw: 2.8 });
  else if (kind === 'brickrow') Object.assign(s, { du: -L / 4, dw: 2.6 });
  else if (kind === 'brownstone') { const n = Math.max(1, Math.round(L / 6)), uw = L / n; s.du = -L / 2 + uw * (Math.floor((n - 1) / 2) + 0.5) - uw * 0.22; s.dw = 2.6; }
  else if (kind === 'store' || kind === 'shopfront' || kind === 'office' || kind === 'hotel' || kind === 'hall' || kind === 'tenement') Object.assign(s, { roof: kind === 'hall' ? 4.8 : kind === 'hotel' ? 3.55 : 3.1, dh: 2.75 });
  else if (kind === 'castiron') Object.assign(s, { roof: 3.2, dh: 2.8 });
  else if (kind === 'dutch' || kind === 'inn' || kind === 'smithy') s.eave = Math.min(h, kind === 'inn' ? 7.5 : 5.5);
  else if (kind === 'stable' || kind === 'barn') Object.assign(s, { eave: Math.min(h, 5), dw: 4.2, dh: 4 });
  else if (kind === 'school') s.eave = 5;
  else if (kind === 'church' || kind === 'dutchchurch' || kind === 'trinity') Object.assign(s, { eave: Math.min(h, kind === 'trinity' ? 13 : 8), fi: 4, dw: 2.8, dh: 3.6 });
  else if (kind === 'cathedral1') Object.assign(s, { eave: Math.min(h, 8), fi: 2, dw: 2.8, dh: 3.6 });
  else if (kind === 'cathedral3') Object.assign(s, { eave: Math.min(h, 13), si: 3, dh: 3.6 });
  else if (kind === 'cityhall') Object.assign(s, { plinth: 0.85, eave: h + 0.6, dw: 2.4, dh: 3.6, flat: 3.4 });
  else if (kind === 'courthouse') Object.assign(s, { plinth: 0.85, eave: Math.min(h, 9) + 0.6, dw: 2.2, dh: 3.4, flat: 3.6 });
  else if (kind === 'bank' || kind === 'exchange') Object.assign(s, { plinth: 0.6, dw: 2.4, dh: 3.8, flat: 4.4 });
  else if (kind === 'depot') Object.assign(s, { plinth: 0.6, roof: 3.3, dh: 2.6, flat: 6.9 });
  else if (kind === 'grandcentral') Object.assign(s, { dw: 4, dh: 3.8 });
  else if (kind === 'castle') { const i = w / 2 * (1 - Math.SQRT1_2); Object.assign(s, { fi: i, si: i, bi: i, dh: 3.4 }); }
  else if (kind === 'cabin') s.eave = Math.min(h, 4.4), s.dh = 2.6, s.dw = 2.6, s.roof = L > 12 && B[6] ? 2.8 : 99;
  else if (kind === 'sawmill') Object.assign(s, { eave: Math.min(h, 7), fi: 2, dh: 3 });
  else if (kind === 'mill') Object.assign(s, { dw: 3.2, dh: 3.8 });
  else if (kind === 'shed') { const n = Math.max(2, Math.floor(L / 5)); Object.assign(s, { eave: Math.min(h, 6), du: -L / 2 + (Math.floor((n - 1) / 2) + 0.5) * L / n, dh: 3.1, roof: 3.35 }); }
  else if (kind === 'saloon') Object.assign(s, { eave: Math.min(h, 8) - 1.4, plinth: 0.45, roof: 3.0, dh: 2.4, flat: 3 });
  else if (kind === 'warehouse') Object.assign(s, { eave: Math.min(h, 8), dw: 3.6, dh: 3.8 });
  else if (kind === 'redcastle') Object.assign(s, { eave: h * 0.8, fi: 3, bi: 3, si: 1, dw: 3.2, dh: 3.8 });
  else if (kind === 'ironworks') { const si = (L - (L / 3 - 1)) / 2; Object.assign(s, { fi: 2, bi: 2, si, dw: 4, dh: 4 }); }
  else if (kind === 'gothcap') Object.assign(s, { fi: 1, bi: 1, si: 5, dw: 3.2, dh: 4 });
  else if (kind === 'cottage') { s.eave = 3.6; s.plinth = 0.5; s.dw = 2.6; s.dh = 2.6; s.du = L > 11 ? -L / 8 : 0; }
  else if (kind === 'cafe') { s.eave = 3.6; s.plinth = 0.5; s.du = -L * 0.15; s.dw = 2.6; s.dh = 2.6; s.roof = 3.3; s.flat = 3.3; }
  else if (kind === 'raised') Object.assign(s, { eave: 4.9, plinth: 1.9, fi: 2.6, du: -L / 4, dw: 2.4, dh: 2.6, flat: 0.3 });
  else if (kind === 'mansion') Object.assign(s, { eave: Math.min(h, 9) + 1, plinth: 1.25, fi: 3, dw: 2.4, dh: 3.2, flat: 0.3 });
  else if (kind === 'creole' || kind === 'creolebig' || kind === 'trades') Object.assign(s, { eave: Math.max(2, Math.floor(h / 3.6)) * 3.6, roof: 3.5, dh: 3, flat: 3 });
  else if (kind === 'cabildo') { const na = Math.max(3, Math.floor(L / 3.6)); Object.assign(s, { eave: Math.min(h, 10), du: na % 2 ? 0 : L / na / 2, dw: 2.4, dh: 3.4 }); }
  s.L = L; s.Dp = Dp;
  return s;
}

// ---------------- the plan of one building ----------------
const RYN = [[0, 0, 1], [Math.PI, 0, -1], [Math.PI / 2, 1, 0], [-Math.PI / 2, -1, 0]];   // ry, outward normal
const wallOf = (ry) => RYN.find(q => Math.abs(q[0] - ry) < 0.01) || RYN[0];
const drawnN = { s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] };
const rectOf = (ax, az, bx, bz) => ({ x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz) });

function plan(rec, B0, npcs) {
  const map = rec.map, [cx, cz, w, d, h, kind, label] = B0, hf = W.HEIGHT[map];
  const drawn = drawnN[B0[7] || 's'];
  // the doorway goes in the wall the people stand behind (the drawn front, when any of them stand there)
  let n = null; for (const p of npcs) { const q = wallOf(p.ry); if (q[1] === drawn[0] && q[2] === drawn[1]) n = q; }
  if (!n) n = wallOf(npcs[0].ry);
  const nx = n[1], nz = n[2], rx = nz, rz = -nx, front = nx === drawn[0] && nz === drawn[1];
  const shape = shapeOf(map, B0);
  const span = nz ? w : d, deep = nz ? d : w;
  // a wall other than the drawn front is plain: no porch, painted door or recess to work round
  if (!front) Object.assign(shape, kind === 'castle' ? {} : { fi: 0, du: 0, roof: 99, flat: 0.8, si: 0, bi: 0 });
  const { fi, si, bi } = shape;
  const iw = span - 2 * WALL - 2 * si, idp = deep - 2 * WALL - fi - bi;
  const dw = Math.min(shape.dw, iw - 1);
  // where the painted door is, in this room's u (right as you walk in)
  const du = Math.max(-iw / 2 + dw / 2 + 0.2, Math.min(iw / 2 - dw / 2 - 0.2, nz ? shape.du : -shape.du));
  const fx = cx + nx * (deep / 2 - fi - WALL), fz = cz + nz * (deep / 2 - fi - WALL);   // the middle of the front wall's inner face
  const at = (u, v) => [fx + rx * u - nx * v, fz + rz * u - nz * v];
  const local = (x, z) => [(x - fx) * rx + (z - fz) * rz, -((x - fx) * nx + (z - fz) * nz)];
  const rect = (u0, v0, u1, v1) => { const a = at(u0, v0), b = at(u1, v1); return rectOf(a[0], a[1], b[0], b[1]); };

  // floor: clear of the ground under the whole footprint and of the exterior's own plinth
  const base = hf(cx, cz) - 0.25;
  let top = -1e9; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) top = Math.max(top, hf(cx + (i / 8 - 0.5) * w, cz + (j / 8 - 0.5) * d));
  const floorY = Math.max(top + 0.05, base + shape.plinth + 0.02);
  const T = TYPES[rec.type] || TYPES.Office;
  let ceilY = Math.min(base + shape.eave - 0.08, floorY + T.ceil);
  ceilY = Math.max(ceilY, floorY + 3.0);
  const ceil = ceilY - floorY;
  let dh = Math.min(shape.dh, ceil - 0.25, base + shape.roof - floorY);
  dh = Math.max(dh, 2.3);
  return { rec, B0, map, kind, label: label || '', cx, cz, w, d, h, nx, nz, rx, rz, front, shape, iw, idp, dw, du, dh, fi, fx, fz, at, local, rect, base, floorY, ceil, T };
}

// ---------------- people, then furniture ----------------
const hashStr = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
function placePeople(P, npcs) {
  const out = [];
  const first = P.local(npcs[0].from.x, npcs[0].from.z)[0] < P.du ? -1 : 1;
  npcs.forEach((n, i) => {
    // someone who stood well to one side of a wide front stays on that side, in front of where they were
    const fromU = P.local(n.from.x, n.from.z)[0] - P.du;
    let s = Math.abs(fromU) > 2 ? Math.sign(fromU) : i % 2 ? -first : first;
    const roomOn = (side) => P.iw / 2 - 0.8 - side * P.du;
    if (roomOn(s) < P.dw / 2 + 0.6 && roomOn(-s) > roomOn(s)) s = -s;
    const rank = out.filter(q => q.s === s).length;
    const wantU = Math.min(Math.max(P.dw / 2 + 1.7 + (rank > 1 ? 2.6 : 0), Math.abs(fromU) * (Math.sign(fromU) === s ? 1 : 0)), Math.max(0.9, roomOn(s)));
    const wantV = Math.min(Math.max(1.0, P.idp - 1.0), 2.6 + rank * 2.8);
    // stay in talking range of the spot they stood on: 7.45 where the building allows it, never past 9.7
    let best = null;
    for (const lim of [7.45, 9.7]) {
      for (let v = wantV; v >= 0.8 && !best; v -= 0.2) for (let off = wantU; off >= 0.6 && !best; off -= 0.2) {
        const u = P.du + s * off, [x, z] = P.at(u, v);
        if (Math.abs(u) > P.iw / 2 - 0.7 || Math.hypot(x - n.from.x, z - n.from.z) > lim) continue;
        if (out.some(q => Math.hypot(q.u - u, q.v - v) < 1.6)) continue;
        best = { u, v };
      }
      if (best) break;
    }
    if (!best) best = { u: P.du + s * Math.min(wantU, 1.2), v: 0.9 };
    out.push({ n, s, u: Math.round(best.u * 100) / 100, v: Math.round(best.v * 100) / 100 });
  });
  return out;
}

function furnish(P, people) {
  const T = P.T, r = D.rng(hashStr(P.map + ':' + P.rec.i)), items = [], taken = [];
  const { iw, idp, du, dw } = P;
  const hit = (a, m) => taken.some(q => a[0] < q[2] + m && a[2] > q[0] - m && a[1] < q[3] + m && a[3] > q[1] - m);
  const inRoom = (a) => a[0] >= -iw / 2 - 0.01 && a[2] <= iw / 2 + 0.01 && a[1] >= -0.01 && a[3] <= idp + 0.01;
  // kept clear: the way in, the aisle up to the furthest keeper and across to each of them, and room round each person
  const far = Math.max(2.4, ...people.map(q => q.v + 1.1));
  const clear = [[du - dw / 2 - 0.1, 0, du + dw / 2 + 0.1, Math.min(idp - 0.6, far)]];
  for (const q of people) clear.push([Math.min(q.u, du) - 0.6, q.v - 0.75, Math.max(q.u, du) + 0.6, q.v + 0.75]);
  const free = (a) => !clear.some(c => a[0] < c[2] && a[2] > c[0] && a[1] < c[3] && a[3] > c[1]);
  // (u, v): the middle of the back edge; (fu, fv): the way it faces
  const boxOf = (t, u, v, fu, fv, k) => {
    const [a, o] = PIECES[t], hw = a * k / 2, out = o * k;
    return fv ? [u - hw, Math.min(v, v + fv * out), u + hw, Math.max(v, v + fv * out)] : [Math.min(u, u + fu * out), v - hw, Math.max(u, u + fu * out), v + hw];
  };
  const put = (t, u, v, fu, fv, k) => {
    const a = boxOf(t, u, v, fu, fv, k), [x, z] = P.at(u, v);
    const nx = P.rx * fu - P.nx * fv, nz = P.rz * fu - P.nz * fv;
    items.push({ t, x, z, nx, nz, k, s: PIECES[t][2], box: P.rect(a[0], a[1], a[2], a[3]) });
    taken.push(a);
  };
  const fits = (t, u, v, fu, fv, k, m) => { const a = boxOf(t, u, v, fu, fv, k); return inRoom(a) && !hit(a, m) && (!PIECES[t][2] || free(a)); };
  const small = T.small || iw * idp < 90;
  const K = small ? 0.72 : iw * idp < 200 ? 0.86 : 1;

  // the keeper's own furniture: something between them and the door, something at their back
  people.forEach((q, i) => {
    const s = q.s;
    if (T.front) {
      // a counter runs from beside the door back past them; shrink it until it stands clear of the aisle
      for (const k of [0.75, 0.62, 0.5, 0.4, 0.3]) {
        const depth = PIECES[T.front][1] * k;
        const u = Math.abs(q.u - du) - dw / 2 - 0.15 >= depth + 0.45 ? q.u - s * 0.55 : null;
        if (u == null) continue;
        const a = boxOf(T.front, u, q.v, -s, 0, k);
        if (!inRoom(a) || hit(a, 0.02) || people.some(o => o !== q && a[0] < o.u + 0.6 && a[2] > o.u - 0.6 && a[1] < o.v + 0.6 && a[3] > o.v - 0.6) || (s > 0 ? a[0] < du + dw / 2 : a[2] > du - dw / 2)) continue;
        put(T.front, u, q.v, -s, 0, k); break;
      }
    }
    if (T.behind) {
      const wallU = s * iw / 2;
      for (const k of [K, 0.7, 0.5]) {
        if (Math.abs(wallU - q.u) < 3.4 && fits(T.behind, wallU, q.v, -s, 0, k, 0.02)) { put(T.behind, wallU, q.v, -s, 0, k); break; }
        const u = q.u + s * (0.6 + PIECES[T.behind][1] * k);
        if (Math.abs(u) < iw / 2 && fits(T.behind, u, q.v, -s, 0, k, 0.02)) { put(T.behind, u, q.v, -s, 0, k); break; }
      }
    }
  });
  // an altar or stage against the back wall, and stalls down the sides
  if (T.altar) for (const k of [1, 0.8, 0.6]) { if (fits(T.altar, 0, idp, 0, -1, k, 0.05)) { put(T.altar, 0, idp, 0, -1, k); break; } }
  if (T.stalls) for (const side of [-1, 1]) for (let v = 1.6; v < idp - 1; v += 3.2) { if (fits('stall', side * iw / 2, v, -side, 0, 0.85, 0.1)) put('stall', side * iw / 2, v, -side, 0, 0.85); }
  // round the walls: the list again while a big room has space for it
  const spots = [];
  for (let u = -iw / 2 + 0.6; u < iw / 2 - 0.5; u += 0.4) { spots.push([u, idp, 0, -1, 0]); spots.push([u, 0, 0, 1, 1]); }
  for (let v = 0.6; v < idp - 0.5; v += 0.4) { spots.push([-iw / 2, v, 1, 0, 0.4]); spots.push([iw / 2, v, -1, 0, 0.4]); }
  const count = Math.max(3, Math.min(20, Math.round((iw + idp) / 4.2)));
  const list = T.walls.slice(0, 2).concat(T.walls.slice(2).map(t => [r(), t]).sort((a, b) => a[0] - b[0]).map(q => q[1]));
  const centres = [];
  for (let i = 0; i < count && i < list.length * 2; i++) {
    const t = list[i % list.length];
    let best = null, bd = -1e9, bk = 0;
    for (const k of [K, K * 0.78, K * 0.6]) {
      for (const [u, v, fu, fv, pen] of spots) {
        if (!fits(t, u, v, fu, fv, k, 0.12)) continue;
        let near = 40; for (const c of centres) near = Math.min(near, Math.hypot(u - c[0], v - c[1]));
        const score = near - pen * 4 + r() * 1.5;
        if (score > bd) { bd = score; best = [u, v, fu, fv]; bk = k; }
      }
      if (best) break;
    }
    if (best) { put(t, best[0], best[1], best[2], best[3], bk); centres.push([best[0], best[1]]); }
  }
  // the open floor: rows either side of the aisle, facing the back (pews, desks) or set about (tables, goods)
  for (const t of T.rows || []) {
    const k = small ? 0.6 : 0.85, across = PIECES[t][0] * k, along = PIECES[t][1] * k;
    const facing = t === 'pew' || t === 'pupil' || t === 'bench';
    const gapV = along + (facing ? 1.0 : 2.2), gapU = across + (facing ? 0.5 : 2.0);
    let n = 0;
    for (let v = facing ? 2.2 : 3.6; v < idp - (T.altar ? 4.2 : 1.4) && n < (facing ? 16 : 6); v += gapV) {
      for (const side of [-1, 1]) for (let j = 0; j < (facing ? 2 : 3); j++) {
        const u = du + side * (dw / 2 + 0.3 + across / 2 + j * gapU);
        const fv = facing ? 1 : (r() < 0.5 ? 1 : -1), back = fv > 0 ? v : v + along;
        if (fits(t, u, back, 0, fv, k, facing ? 0.15 : 0.8)) { put(t, u, back, 0, fv, k); n++; }
      }
    }
  }
  return { items, K };
}

// ---------------- the buildings in the world ----------------
const lists = {}; for (const id in D.REGIONS || {}) if (D.REGIONS[id].buildings) lists[id] = D.REGIONS[id].buildings;
W.WALKINS = {};
const all = [];
for (const rec of W.INTERIOR_NEEDS || []) {
  if (rec.hasRooms || !lists[rec.map]) continue;
  const B0 = lists[rec.map][rec.i];
  const npcs = rec.npcs.map(q => W.NPCS.find(n => n.id === q.id && n.inside && n.inside.map === rec.map)).filter(Boolean);
  if (!npcs.length) continue;
  const P = plan(rec, B0, npcs);
  const people = placePeople(P, npcs);
  const { items, K } = furnish(P, people);
  for (const q of people) {
    const [x, z] = P.at(q.u, q.v), n = q.n;
    n.x = Math.round(x * 100) / 100; n.z = Math.round(z * 100) / 100;
    // behind a counter they look across it, toward the aisle
    const fu = Math.abs(q.u - P.du) > 1.2 ? -q.s : 0, fv = fu ? -0.6 : -1;
    n.ry = Math.atan2(P.rx * fu - P.nx * fv, P.rz * fu - P.nz * fv);
  }
  const { map, cx, cz, w, d, h, iw, idp, dw, du, dh, fi, floorY, ceil, nx, nz } = P;
  const inner = P.rect(-iw / 2, 0, iw / 2, idp);
  const footprint = { x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2 };
  const cor = P.rect(du - dw / 2, -(WALL + fi), du + dw / 2, 0);
  // the walls: the footprint, less the room and the doorway through to the front
  const walls = [];
  const add = (q) => { if (q.x1 - q.x0 > 0.01 && q.z1 - q.z0 > 0.01) walls.push(q); };
  const deep = nz ? d : w, span = nz ? w : d;
  const vf = -(WALL + fi), vb = deep - WALL - fi, hs = span / 2;
  add(P.rect(-hs, idp, hs, vb));                       // behind
  add(P.rect(-hs, vf, -iw / 2, idp));                  // the two sides
  add(P.rect(iw / 2, vf, hs, idp));
  add(P.rect(-iw / 2, vf, du - dw / 2, 0));            // the front, either side of the door
  add(P.rect(du + dw / 2, vf, iw / 2, 0));
  const flat = P.shape.flat, rise = floorY - W.HEIGHT[map](...P.at(du, -(WALL + fi + flat + 1.5)));
  const ramp = Math.max(1.2, Math.min(5, rise / 0.7));
  const porch = P.rect(du - dw / 2 - 1.6, -(WALL + fi + flat + ramp), du + dw / 2 + 1.6, -(WALL + fi) + 0.06);
  const solid = items.filter(it => it.s).map(it => it.box);
  const Bx = {
    id: map + ':' + rec.i, map, idx: rec.i, kind: P.kind, type: rec.type, label: P.label, cx, cz, w, d, h, nx, nz, rx: P.rx, rz: P.rz, face: nz || 1,
    x0: footprint.x0, x1: footprint.x1, z0: footprint.z0, z1: footprint.z1, gy: W.HEIGHT[map](cx, cz), base: P.base, floorY, ceil, iw, idp,
    door: { lx: du, w: dw, h: dh }, fi, flat, ramp, K, frontDrawn: P.front, inner, corridor: cor, porch, walls, solid, npcs: people.map(q => ({ id: q.n.id, u: q.u, v: q.v })),
    fx: P.fx, fz: P.fz,
    items: items.map(it => Object.assign({ rot: 0, w: it.box.x1 - it.box.x0, d: it.box.z1 - it.box.z0 }, it, { x: it.x, z: it.z })),
  };
  Object.defineProperty(Bx, 'lw', { value: P.at, enumerable: false });
  Object.defineProperty(Bx, 'local', { value: P.local, enumerable: false });
  Bx.rectAt = (x, z) => { const q = inner; return x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1 ? q : cor; };
  // lamps (and the fires) for the light pool that follows you indoors (js/town-gfx.js)
  const long = Math.max(iw, idp), nl = long > 22 ? 4 : long > 13 ? 2 : 1;
  for (let i = 0; i < nl; i++) {
    const t = (i + 0.5) / nl, [x, z] = iw > idp ? P.at((t - 0.5) * iw, idp * 0.5) : P.at(0, t * idp);
    Bx.items.push({ t: 'lamp', x, z, y: ceil - 0.35, rot: 0 });
  }
  for (const it of Bx.items.slice()) if (it.t === 'forge' || it.t === 'fireplace') Bx.items.push({ t: 'stove', x: it.x + it.nx * 1.2, z: it.z + it.nz * 1.2, rot: 0, hidden: 1 });
  // where the daylight comes in, and a spot out front of the door
  const b0 = P.at(du, 0.15), b1 = P.at(du, Math.min(6, idp * 0.55));
  Bx.beam = { x: b0[0], z: b0[1], tx: b1[0], tz: b1[1] };
  Bx.front = P.at(du, -(WALL + fi + flat + ramp + 2));
  Bx.talk = people.map(q => ({ id: q.n.id, x: P.at(du, q.v)[0], z: P.at(du, q.v)[1] }));
  (W.WALKINS[map] = W.WALKINS[map] || []).push(Bx);
  all.push(Bx);
}

// ---------------- collision, floors, camera and weather ----------------
for (const map in W.WALKINS) {
  const list = W.WALKINS[map], obst = W.OBSTS[map];
  W.FLOORS[map] = (W.FLOORS[map] || []).concat(list);
  W.CAMBOX[map] = (W.CAMBOX[map] || []).concat(list.map(B => ({ x0: B.x0, x1: B.x1, z0: B.z0, z1: B.z1, y1: B.gy + B.h + 2, B })));
  for (const B of list) {
    const k = obst.findIndex(o => Math.abs(o.x0 - B.x0) < 0.01 && Math.abs(o.x1 - B.x1) < 0.01 && Math.abs(o.z0 - B.z0) < 0.01 && Math.abs(o.z1 - B.z1) < 0.01);
    if (k >= 0) obst.splice(k, 1);
    obst.push(...B.walls, ...B.solid);
    // a gear shop keeper who went indoors takes the trade with them: the street counter comes down (js/shops-ui.js)
    for (const p of B.npcs) {
      const S0 = D.SHOP_BY_NPC && D.SHOP_BY_NPC[p.id];
      if (!S0 || S0.map !== map) continue;
      const j = obst.findIndex(o => Math.abs(o.x0 - (S0.x - 1.9)) < 0.01 && Math.abs(o.z0 - (S0.z - 0.55)) < 0.01);
      if (j >= 0) obst.splice(j, 1);
      S0.indoors = true;
    }
  }
}
const inRect = (q, x, z) => x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1;
const near = (B, x, z) => Math.abs(x - B.cx) < B.w / 2 + 14 && Math.abs(z - B.cz) < B.d / 2 + 14;
const insideOf0 = W.insideOf;
W.insideOf = function (map, x, z) {
  const hit = insideOf0(map, x, z); if (hit) return hit;
  for (const B of W.WALKINS[map] || []) if (inRect(B.corridor, x, z)) return B;
  return null;
};
// the floor: level indoors, then down a ramp from the doorway to the street (and off its sides), so it is never a step
const heightAt0 = W.heightAt;
W.heightAt = function (map, x, z) {
  const list = W.WALKINS[map];
  if (!list) return heightAt0(map, x, z);
  const ground = W.HEIGHT[map](x, z);
  for (const B of list) {
    if (!near(B, x, z)) continue;
    if (inRect(B.inner, x, z) || inRect(B.corridor, x, z)) return Math.max(B.floorY, ground);
    if (!inRect(B.porch, x, z)) continue;
    const [u, v] = B.local(x, z), out = -v - (WALL + B.fi);
    const down = Math.max(0, Math.min(1, (B.flat + B.ramp - out) / B.ramp));
    const side = Math.max(0, Math.min(1, (B.door.w / 2 + 1.6 - Math.abs(u - B.door.lx)) / 1.4));
    return Math.max(ground, ground + (B.floorY - ground) * down * side);
  }
  return heightAt0(map, x, z);
};
// nothing that is set down with room round it (creatures, pickups, plants, holiday pieces) goes inside one of these
const blocked0 = W.blocked;
W.blocked = function (x, z, r, map) {
  if (blocked0(x, z, r, map)) return true;
  if (r >= 0.9) for (const B of W.WALKINS[map] || []) if (x > B.x0 - r && x < B.x1 + r && z > B.z0 - r && z < B.z1 + r) return true;
  return false;
};
// a pet or called beast cannot find the door by itself: when its rider goes in or out, it comes with them
const World = (isNode ? require('./sim.js') : root.WWS).World;
W.walkinAt = (map, x, z) => (W.WALKINS[map] || []).find(B => inRect(B.inner, x, z) || inRect(B.corridor, x, z)) || null;
const think0 = World.prototype.mobThink;
World.prototype.mobThink = function (e, dt) {
  if (e.kind === 'ally') {
    const ow = this.ents.get(e.owner);
    if (ow && ow.map === e.map && ow.inst === e.inst && W.WALKINS[e.map] && (ow.x - e.x) * (ow.x - e.x) + (ow.z - e.z) * (ow.z - e.z) > 25 && W.walkinAt(e.map, ow.x, ow.z) !== W.walkinAt(e.map, e.x, e.z)) {
      e.x = ow.x; e.z = ow.z; e.y = W.heightAt(e.map, e.x, e.z); e.tp++;
    }
  }
  return think0.call(this, e, dt);
};
W.WALKIN_PIECES = PIECES;

if (isNode) module.exports = W;
})(typeof self !== 'undefined' ? self : this);
