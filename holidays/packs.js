// TOMBSTONE: AMERICANA - 0.71: the holiday packs the game loads, in this order. Each name is a folder in holidays/.
// To switch a holiday off, take its name out of this list (or delete its folder). To add one, drop its folder here
// and add its name. Nothing else in the game names a pack. See docs/HOLIDAY_PACKS.md.
(function (root) {
const LIST = ['xmas', 'valentine', 'july4', 'hallows'];
if (typeof module !== 'undefined' && typeof document === 'undefined') { module.exports = LIST; return; }
root.HOLIDAY_PACK_LIST = LIST;
// in the page: each pack's shared files (pack.js, quests.js) and its Blender meshes (decor.js, costumes.js), in order,
// before the game starts
if (root.document && root.document.readyState === 'loading') {
  let h = '';
  for (const id of LIST) if (/^[a-z0-9]+$/.test(id)) for (const f of ['pack', 'quests', 'decor', 'costumes']) h += '<script src="holidays/' + id + '/' + f + '.js"></script>';
  root.document.write(h);
}
})(typeof window !== 'undefined' ? window : globalThis);
