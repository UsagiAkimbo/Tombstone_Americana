// All Hallows' Eve (Halloween, Oct 24 to Nov 1, from the 0.65 calendar): jack-o'-lantern piles, scarecrows, hay bales,
// a dead tree with lanterns, cardboard tombstones, a bubbling cauldron, corn shocks, bat arches and black cats; witch
// hats, pumpkin helmets, horns and bat headbands on creatures; quests in quests.js. Meshes from Blender: decor.js,
// costumes.js.
(function (root) {
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('../../shared/sim.js') : root.WWS;
S.D.addHolidayPack({
  id: 'hallows', holiday: 'hallows',
  decor: {   // reviewer: the glowing jack-o'-lantern pile (the set's centerpiece, 1,400 tris) stands once by the host instead of
              // four times in ring 1; two dead trees with lanterns mark the edge in ring 3. Interleaved, since each ring is
              // spread evenly in list order (arches opposite each other).
    capital: [
      { m: 'hallows_pumpkins', n: 1, ring: 0 },
      { m: 'hallows_haybales', n: 1, ring: 1 }, { m: 'hallows_blackcat', n: 1, ring: 1 }, { m: 'hallows_haybales', n: 1, ring: 1 }, { m: 'hallows_cauldron', n: 1, ring: 1 },
      { m: 'hallows_haybales', n: 1, ring: 1 }, { m: 'hallows_blackcat', n: 1, ring: 1 }, { m: 'hallows_haybales', n: 1, ring: 1 }, { m: 'hallows_blackcat', n: 1, ring: 1 },
      { m: 'hallows_arch', n: 1, ring: 2 }, { m: 'hallows_cornshock', n: 1, ring: 2 }, { m: 'hallows_scarecrow', n: 1, ring: 2 }, { m: 'hallows_cornshock', n: 1, ring: 2 },
      { m: 'hallows_arch', n: 1, ring: 2 }, { m: 'hallows_cornshock', n: 1, ring: 2 }, { m: 'hallows_scarecrow', n: 1, ring: 2 }, { m: 'hallows_cornshock', n: 1, ring: 2 },
      { m: 'hallows_deadtree', n: 1, ring: 3 }, { m: 'hallows_tombstones', n: 1, ring: 3 }, { m: 'hallows_tombstones', n: 1, ring: 3 },
      { m: 'hallows_deadtree', n: 1, ring: 3 }, { m: 'hallows_tombstones', n: 1, ring: 3 },
    ],
    town: [{ m: 'hallows_pumpkins', n: 1, ring: 0 }, { m: 'hallows_scarecrow', n: 1, ring: 1 }, { m: 'hallows_cornshock', n: 1, ring: 1 }, { m: 'hallows_haybales', n: 1, ring: 1 }],
  },
  costumes: {
    boss: 1, rare: 1, elite: 0.6, mob: 0.25,
    pieces: { human: ['hallows_witchhat', 'hallows_pumpkinhelm', 'hallows_horns', 'hallows_batband'], beast: ['hallows_witchhat', 'hallows_horns', 'hallows_batband'], float: ['hallows_witchhat', 'hallows_pumpkinhelm', 'hallows_batband'] },
  },
});
})(typeof window !== 'undefined' ? window : globalThis);
