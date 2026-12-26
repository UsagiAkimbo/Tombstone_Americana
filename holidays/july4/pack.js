// Independence Day (Jul 1 to 7, from the 0.65 calendar): a bunting bandstand, flag poles, fireworks crates, picnic
// tables, bunting arches and lanterns; striped top hats, tricorns, flag bandanas and star crowns on creatures; quests in
// quests.js. Meshes from Blender: decor.js, costumes.js.
(function (root) {
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('../../shared/sim.js') : root.WWS;
S.D.addHolidayPack({
  id: 'july4', holiday: 'july4',
  decor: {   // reviewer: the bandstand is big (5.3 yards across) and stands about 5 yards from the host, so its back reaches
              // past 7.5 yards: only the slim barrels stand in ring 1 (8 yards); tables and crates go to ring 2. Interleaved,
              // since each ring is spread evenly in list order (arches opposite each other).
    capital: [
      { m: 'july4_bandstand', n: 1, ring: 0 },
      { m: 'july4_barrel', n: 5, ring: 1 },
      { m: 'july4_arch', n: 1, ring: 2 }, { m: 'july4_picnic', n: 1, ring: 2 }, { m: 'july4_fireworks', n: 1, ring: 2 }, { m: 'july4_picnic', n: 1, ring: 2 },
      { m: 'july4_arch', n: 1, ring: 2 }, { m: 'july4_fireworks', n: 1, ring: 2 }, { m: 'july4_picnic', n: 1, ring: 2 }, { m: 'july4_fireworks', n: 1, ring: 2 },
      { m: 'july4_flagpole', n: 1, ring: 3 }, { m: 'july4_lantern_post', n: 2, ring: 3 }, { m: 'july4_flagpole', n: 1, ring: 3 },
      { m: 'july4_lantern_post', n: 2, ring: 3 }, { m: 'july4_flagpole', n: 1, ring: 3 }, { m: 'july4_lantern_post', n: 2, ring: 3 },
    ],
    town: [{ m: 'july4_flagpole', n: 1, ring: 0 }, { m: 'july4_lantern_post', n: 1, ring: 1 }, { m: 'july4_barrel', n: 1, ring: 1 }, { m: 'july4_picnic', n: 1, ring: 1 }, { m: 'july4_lantern_post', n: 1, ring: 1 }, { m: 'july4_barrel', n: 1, ring: 1 }],
  },
  costumes: {
    boss: 1, rare: 1, elite: 0.6, mob: 0.25,
    pieces: { human: ['july4_tophat', 'july4_tricorn', 'july4_bandana', 'july4_starcrown'], beast: ['july4_tophat', 'july4_tricorn', 'july4_bandana', 'july4_starcrown'], float: ['july4_tophat', 'july4_tricorn', 'july4_starcrown'] },
  },
});
})(typeof window !== 'undefined' ? window : globalThis);
