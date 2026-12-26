// Independence Day quests (Jul 1 to 7). Each template becomes one quest per capital, given by that capital's Fourth of
// July Marshal (see docs/HOLIDAY_PACKS.md). A three-part chain (the brass band's stolen instruments, the ambushed
// fireworks crates, the reading of the Declaration on the courthouse steps), an old soldier's letter carried to the next
// capital, the picnic, the bunting, and three dailies (the parade, keeping the peace, stray firecrackers). Union and
// Confederate riders share the day; the capitals keep the peace. Every person named here is invented.
(function (root) {
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('../../shared/sim.js') : root.WWS;
S.D.addHolidayQuests('july4', [
  // ---------------- the chain: the town's Fourth ----------------
  {
    id: 'july4_band', n: 'Strike Up the Band',
    text: "Bandmaster Otto Kessler's brass band was set to lead the parade, but somebody raided the band wagon last night. Critters in striped top hats and star crowns ran off with the cornets, the trombones, even the big tuba. A Fourth without a band is just a Tuesday. Get those instruments back.",
    done: "Dented, but they still play. Otto had the band run through Yankee Doodle twice just to be sure.",
    obj: [{ k: 'holdrop', n: 6, item: 'Brass Instrument', ch: 0.6, who: 'costumed', d: 'Brass Instruments recovered' }],
    xp: 1, money: 1,
  },
  {
    id: 'july4_fireworks', n: 'Powder and Sparks',
    text: "Signora Lucia Bellandi makes the finest fireworks this side of the Mississippi, and her wagon got ambushed on the way into town. The costumed varmints are sitting on her crates like hens on eggs. Clear them off and bring the crates in, gently. Those are rockets, not sacks of flour.",
    done: "Not a fuse bent. Lucia says the show tonight will be the best in years, and she owes you a front-row seat.",
    obj: [
      { k: 'holkill', n: 8, who: 'costumed', d: 'Costumed ambushers driven off' },
      { k: 'holdrop', n: 4, item: 'Fireworks Crate', ch: 0.6, who: 'costumed', d: 'Fireworks Crates recovered' },
    ],
    req: ['july4_band'], xp: 1.25, money: 1.25,
  },
  {
    id: 'july4_reading', n: 'The Courthouse Steps',
    text: "Band's tuned and the rockets are ready. Now comes the part that matters: Judge Ambrose Whitlock reads the Declaration on the courthouse steps, and blue coats and gray coats both stand to hear it. When he finishes, give a cheer with me. Then salute the flag, whichever side you ride for, because today we're all neighbors.",
    done: "That's the Fourth the way it ought to be. Here, some gunsmoke for the celebration. Point it at the sky.",
    obj: [
      { k: 'emote', emote: 'cheer', at: 'host', n: 1, d: 'Cheer after the reading (/cheer at the Marshal)' },
      { k: 'emote', emote: 'salute', at: 'host', n: 1, d: 'Salute the flag with the Marshal (/salute at the Marshal)' },
    ],
    req: ['july4_fireworks'], xp: 2, money: 2, gift: ['con', 'gunsmoke', 2],
  },
  // ---------------- one-offs ----------------
  {
    id: 'july4_letter', n: 'Across the Line',
    text: "Old Silas Pemberton wore blue in the war, and his friend Jubal Ashcombe wore gray. They were enemies once, and they've written to each other every Fourth of July for twenty years. Silas can't ride these days. Carry his letter to the Fourth of July Marshal in the next capital, and they'll see Jubal gets it.",
    done: "Delivered. Silas says Jubal still owes him a dollar from a checkers game in sixty-six. He won't ever collect it.",
    obj: [{ k: 'talk', npc: 'host@next', n: 1, d: 'Silas\'s letter delivered to the next capital\'s Marshal' }],
    xp: 1, money: 1, gift: ['con', 'coffee', 2],
  },
  {
    id: 'july4_picnic', n: 'Ants at the Picnic',
    text: "The church ladies laid out the Independence Day picnic, and every critter for miles came to help itself. Some of them are even wearing little flag bandanas. Run the costumed beasts off. Then come sit down and eat with me. There's plenty.",
    done: "Pass the peaches. Nothing tastes better than a picnic you fought for.",
    obj: [
      { k: 'holkill', n: 8, who: 'costumed', kind: 'beast', d: 'Costumed beasts run off from the picnic' },
      { k: 'emote', emote: 'sit', at: 'host', n: 1, d: 'Sit down to eat with the Marshal (/sit at the Marshal)' },
    ],
    xp: 1, money: 1, gift: ['con', 'peaches', 2],
  },
  {
    id: 'july4_bunting', n: 'Bunting on Every Porch',
    text: "The sewing circle hung red, white and blue bunting on every porch in town. By morning half of it was gone, and now the critters out there are wearing it like bandanas. Bring it back so we can hang it again before the parade.",
    done: "Back up on the porches, and only a little chewed. The sewing circle sends its thanks.",
    obj: [{ k: 'holdrop', n: 6, item: 'Torn Bunting', ch: 0.6, who: 'costumed', d: 'Strips of Bunting recovered' }],
    xp: 1, money: 1,
  },
  // ---------------- dailies ----------------
  {
    id: 'july4_daily_peace', n: 'Keep the Peace',
    text: "Holiday or not, somebody has to keep the roads safe for folks riding in for the festivities. The costumed critters are getting rowdy. Handle a few of them for me today.",
    done: "Roads are quiet. Come by again tomorrow. The Fourth runs all week.",
    obj: [{ k: 'holkill', n: 6, who: 'costumed', d: 'Rowdy costumed creatures handled' }],
    daily: 1, xp: 0.5, money: 0.5,
  },
  {
    id: 'july4_daily_firecrackers', n: 'Stray Firecrackers',
    text: "Last night's show scattered unlit firecrackers all over the country, and the critters have been carrying them off. I'd rather we found them before the children do. Bring in what you can.",
    done: "Every one accounted for. I'll keep them in the jail, where they can't hurt anybody.",
    obj: [{ k: 'holdrop', n: 5, item: 'Unlit Firecracker', ch: 0.45, who: 'any', d: 'Unlit Firecrackers collected' }],
    daily: 1, xp: 0.5, money: 0.5, gift: ['con', 'sarsaparilla', 1],
  },
  {
    id: 'july4_daily_parade', n: 'Join the Parade',
    text: "The parade forms up at the end of the street every morning this week, and it needs more than a band and a fire wagon. March along with it. Wave to the crowd as you come up the street, and tip your hat to me when you pass the reviewing stand.",
    done: "Finest parade this town has seen, and we'll do it again tomorrow. Have a sarsaparilla. You've earned it, marching in this heat.",
    obj: [
      { k: 'emote', emote: 'wave', at: 'host', n: 1, d: 'Wave to the crowd beside the Marshal (/wave at the Marshal)' },
      { k: 'emote', emote: 'tip', at: 'host', n: 1, d: 'Tip your hat at the reviewing stand (/tip at the Marshal)' },
    ],
    daily: 1, xp: 0.4, money: 0.4, gift: ['con', 'sarsaparilla', 1],
  },
]);
})(typeof window !== 'undefined' ? window : globalThis);
