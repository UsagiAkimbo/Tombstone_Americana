// SUNDOWN REACH - 0.50: ground of its own for every region. Each map's five ground layers (base, rock on slopes, and
// three painted layers) come from a regional palette (assets/terrain-src/region_terrain.py), each texture in its own
// small script in js/terrain/, fetched only when a region that uses it is first built. Until it arrives the ground
// shows its painted vertex colours, as before.
'use strict';
(() => {
const G = (typeof GFX !== 'undefined' ? GFX : window.GFX);
if (!G || !G.TEXSETS) return;
const REGION_TEX = new Set(['meadow', 'maple', 'schist', 'belgian', 'pinesand', 'needles', 'peat', 'sewerbrick', 'slime', 'bayougrass', 'blackmud', 'shell',
  'redbrick', 'silt', 'marsh', 'oakleaf', 'tallgrass', 'loam', 'sandstone', 'shawnee', 'planks', 'dunesand', 'marram', 'northgrass', 'birchleaf', 'lichen',
  'limestone', 'wheat', 'redclay', 'pinestraw', 'broomsedge', 'beach', 'bluegrass', 'caliche', 'alfalfa', 'adobe', 'saltpan']);
G.REGION_TEX = REGION_TEX;
const waiting = {};
G.texLoad = function (name, cb) {
  if (!REGION_TEX.has(name)) return;
  if (window.TERRAIN_TEX && TERRAIN_TEX[name]) return cb(TERRAIN_TEX[name]);
  if (waiting[name]) return waiting[name].push(cb);
  waiting[name] = [cb];
  const sc = document.createElement('script'); sc.src = 'js/terrain/' + name + '.js'; sc.async = true;
  sc.onload = () => { const s = window.TERRAIN_TEX && TERRAIN_TEX[name]; for (const f of waiting[name]) f(s); waiting[name] = null; };
  sc.onerror = () => { waiting[name] = null; };
  document.head.appendChild(sc);
};
// the layers keep the role each region's painter gives them; only the textures change
// [base, rock (slopes), layer 2, layer 3, layer 4]
Object.assign(G.TEXSETS, {
  phoenix: ['caliche', 'redrock', 'alfalfa', 'ash', 'adobe'],
  hudson: ['meadow', 'schist', 'maple', 'mud', 'cobble'],
  nyc: ['meadow', 'schist', 'maple', 'mud', 'belgian'],
  pines: ['pinesand', 'marsh', 'needles', 'road', 'peat'],
  bowery: ['slime', 'schist', 'ash', 'road', 'sewerbrick'],
  bayou: ['bayougrass', 'blackmud', 'oakleaf', 'shell', 'redbrick'],
  nola: ['bayougrass', 'blackmud', 'oakleaf', 'shell', 'redbrick'],
  atchafalaya: ['silt', 'bayougrass', 'oakleaf', 'shell', 'sand'],
  delta: ['silt', 'marsh', 'oakleaf', 'shell', 'sand'],
  prairie: ['tallgrass', 'sandstone', 'oakleaf', 'road', 'loam'],
  chicago: ['meadow', 'loam', 'ash', 'planks', 'cobble'],
  lakeshore: ['dunesand', 'marram', 'oakleaf', 'road', 'mud'],
  littleegypt: ['meadow', 'shawnee', 'maple', 'road', 'mud'],
  minnesota: ['northgrass', 'lichen', 'birchleaf', 'road', 'mud'],
  minneapolis: ['northgrass', 'limestone', 'birchleaf', 'planks', 'cobble'],
  redriver: ['wheat', 'loam', 'birchleaf', 'road', 'granite'],
  boundary: ['northgrass', 'lichen', 'needles', 'road', 'peat'],
  georgia: ['broomsedge', 'redclay', 'pinestraw', 'road', 'mud'],
  savannah: ['meadow', 'blackmud', 'oakleaf', 'shell', 'cobble'],
  okefenokee: ['marsh', 'peat', 'pinestraw', 'road', 'sand'],
  seaislands: ['beach', 'marsh', 'oakleaf', 'shell', 'mud'],
  mammoth: ['bluegrass', 'limestone', 'oakleaf', 'road', 'mud'],
  // 0.59: the Union's and the Confederacy's ground
  gettysburg: ['meadow', 'basalt', 'oakleaf', 'road', 'wheat'],
  washington: ['meadow', 'loam', 'oakleaf', 'road', 'cobble'],
  wilderness: ['broomsedge', 'redclay', 'oakleaf', 'road', 'ash'],
  richmond: ['meadow', 'redclay', 'oakleaf', 'road', 'cobble'],
});
})();
