// Sweethearts' Day (Valentine's Day, Feb 10 to 16): a new holiday on the calendar, brought by this pack. Heart arches,
// roses, a sweethearts' bench and fountain, card boards and pink lanterns; heart headbands, rose crowns and bows on
// creatures; quests in quests.js. Meshes from Blender: decor.js, costumes.js.
(function (root) {
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('../../shared/sim.js') : root.WWS;
S.D.addHolidayPack({
  id: 'valentine', holiday: 'valentine',
  def: {
    n: 'Sweethearts\' Day', days: (y) => [Math.floor(Date.UTC(y, 1, 10) / 864e5), Math.floor(Date.UTC(y, 1, 16) / 864e5)], host: 'Sweethearts\' Day Host',
    aura: { n: 'Sweetheart\'s Glow', xp: 0.05 }, col: 0xb02a5a,
    d: 'Valentine\'s Day: roses on every porch, cards for your sweetheart and chocolates at the general store. Kills and quests give a twentieth more experience.', look: 'valentine',
  },
  gifts: [['con', 'sarsaparilla', 2], ['con', 'pie', 1], ['money', 200], ['con', 'coffee', 2]],
  decor: {   // reviewer: interleaved, since each ring is spread evenly in list order (arches opposite each other)
    capital: [
      { m: 'valentine_fountain', n: 1, ring: 0 },
      { m: 'valentine_bench', n: 1, ring: 1 }, { m: 'valentine_roses', n: 1, ring: 1 }, { m: 'valentine_gifts', n: 1, ring: 1 }, { m: 'valentine_roses', n: 1, ring: 1 },
      { m: 'valentine_bench', n: 1, ring: 1 }, { m: 'valentine_roses', n: 1, ring: 1 }, { m: 'valentine_gifts', n: 1, ring: 1 }, { m: 'valentine_roses', n: 1, ring: 1 },
      { m: 'valentine_bench', n: 1, ring: 1 }, { m: 'valentine_roses', n: 1, ring: 1 }, { m: 'valentine_gifts', n: 1, ring: 1 }, { m: 'valentine_roses', n: 1, ring: 1 },
      { m: 'valentine_arch', n: 1, ring: 2 }, { m: 'valentine_lantern_post', n: 1, ring: 2 }, { m: 'valentine_cardboard', n: 1, ring: 2 }, { m: 'valentine_lantern_post', n: 2, ring: 2 },
      { m: 'valentine_arch', n: 1, ring: 2 }, { m: 'valentine_lantern_post', n: 1, ring: 2 }, { m: 'valentine_cardboard', n: 1, ring: 2 }, { m: 'valentine_lantern_post', n: 2, ring: 2 },
    ],
    town: [{ m: 'valentine_roses', n: 2, ring: 0 }, { m: 'valentine_lantern_post', n: 1, ring: 1 }, { m: 'valentine_bench', n: 1, ring: 1 }, { m: 'valentine_lantern_post', n: 1, ring: 1 }, { m: 'valentine_gifts', n: 1, ring: 1 }],
  },
  costumes: {
    boss: 1, rare: 1, elite: 0.6, mob: 0.25,
    pieces: { human: ['valentine_heartband', 'valentine_rosecrown', 'valentine_bow', 'valentine_bowtie'], beast: ['valentine_heartband', 'valentine_rosecrown', 'valentine_bow', 'valentine_bowtie'], float: ['valentine_heartband', 'valentine_rosecrown', 'valentine_bow'] },
  },
});
})(typeof window !== 'undefined' ? window : globalThis);
