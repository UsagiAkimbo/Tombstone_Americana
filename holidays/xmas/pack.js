// Christmas on the Frontier (Dec 15 to Jan 1, from the 0.65 calendar): a decorated tree in every capital square and a
// small one at every inn, garland arches, gifts, a sleigh, snowmen, lanterns; Santa hats, elf hats, antlers, holly,
// scarves and wreath collars on creatures; quests in quests.js. Meshes from Blender: decor.js, costumes.js.
(function (root) {
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('../../shared/sim.js') : root.WWS;
S.D.addHolidayPack({
  id: 'xmas', holiday: 'xmas',
  decor: {   // reviewer: each ring is spread evenly in list order, so the entries are interleaved (arches opposite each other,
              // lanterns and the rest spread round the ring) and the sleigh, a big piece, has room in ring 2
    capital: [
      { m: 'xmas_tree_big', n: 1, ring: 0 },
      { m: 'xmas_candycanes', n: 1, ring: 1 }, { m: 'xmas_gifts', n: 1, ring: 1 }, { m: 'xmas_poinsettia', n: 1, ring: 1 },
      { m: 'xmas_candycanes', n: 1, ring: 1 }, { m: 'xmas_gifts', n: 1, ring: 1 }, { m: 'xmas_poinsettia', n: 1, ring: 1 },
      { m: 'xmas_candycanes', n: 1, ring: 1 }, { m: 'xmas_gifts', n: 1, ring: 1 }, { m: 'xmas_poinsettia', n: 1, ring: 1 },
      { m: 'xmas_candycanes', n: 1, ring: 1 }, { m: 'xmas_poinsettia', n: 1, ring: 1 },
      { m: 'xmas_arch', n: 1, ring: 2 }, { m: 'xmas_lantern_post', n: 1, ring: 2 }, { m: 'xmas_snowman', n: 1, ring: 2 },
      { m: 'xmas_lantern_post', n: 1, ring: 2 }, { m: 'xmas_sleigh', n: 1, ring: 2 }, { m: 'xmas_lantern_post', n: 1, ring: 2 },
      { m: 'xmas_arch', n: 1, ring: 2 }, { m: 'xmas_lantern_post', n: 1, ring: 2 }, { m: 'xmas_snowman', n: 1, ring: 2 },
      { m: 'xmas_lantern_post', n: 2, ring: 2 },
      { m: 'xmas_wreath_post', n: 1, ring: 3 }, { m: 'xmas_tree_small', n: 1, ring: 3 }, { m: 'xmas_wreath_post', n: 1, ring: 3 },
      { m: 'xmas_tree_small', n: 1, ring: 3 }, { m: 'xmas_wreath_post', n: 1, ring: 3 }, { m: 'xmas_tree_small', n: 1, ring: 3 },
      { m: 'xmas_wreath_post', n: 1, ring: 3 },
    ],
    town: [{ m: 'xmas_tree_small', n: 1, ring: 0 }, { m: 'xmas_lantern_post', n: 1, ring: 1 }, { m: 'xmas_wreath_post', n: 1, ring: 1 }, { m: 'xmas_gifts', n: 1, ring: 1 }, { m: 'xmas_lantern_post', n: 1, ring: 1 }, { m: 'xmas_poinsettia', n: 1, ring: 1 }],
  },
  costumes: {
    boss: 1, rare: 1, elite: 0.6, mob: 0.25,
    pieces: { human: ['xmas_santahat', 'xmas_elfhat', 'xmas_antlers', 'xmas_hollycrown', 'xmas_scarf', 'xmas_wreathcollar'], beast: ['xmas_antlers', 'xmas_santahat', 'xmas_elfhat', 'xmas_hollycrown', 'xmas_scarf', 'xmas_wreathcollar'], float: ['xmas_santahat', 'xmas_elfhat', 'xmas_hollycrown'] },
  },
});
})(typeof window !== 'undefined' ? window : globalThis);
