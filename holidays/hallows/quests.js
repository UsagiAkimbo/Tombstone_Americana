// All Hallows' Eve quests (0.71 holiday pack). Each template below becomes one quest per capital, given by that capital's
// Hallows' Eve Host, open Oct 24 to Nov 1 to riders of level 10 and up, paid by the rider's level (see docs/HOLIDAY_PACKS.md).
// The story: a hexer's dress-up charm got loose on the wind, so every varmint in America is wearing a witch hat or a
// pumpkin helmet and going trick-or-treating at riders. A chain of three unwinds the charm (the finale may bring a
// Hallows' Kitten home); three dailies (stolen candy, a shared laugh, the haunted hayride); a jack-o'-lantern carried to
// the next capital's judges; a holler to give the host a fright; a barn-dance shuffle; and a joke graveyard put right.
// Spooky fun for all ages: nobody gets hurt worse than a knocked-off hat. Every person named here is invented.
(function (root) {
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('../../shared/sim.js') : root.WWS;
S.D.addHolidayQuests('hallows', [
  // ---------------- the chain: Aunt Hester's dress-up charm ----------------
  {
    id: 'hallows_hexhats', n: 'Every Varmint in a Hat',
    text: 'Aunt Hester Pennywhistle is a hexer, and a kind one. She cast a little dress-up charm on her cat, Biscuit, and a gust caught it right out the window. Now every varmint in the country is wearing a witch hat or a pumpkin on its head and coming at riders for treats. Knock the hats off ten of them before somebody gets nibbled.',
    done: 'Ten hats in the dust! The critters look mighty embarrassed. Aunt Hester sends her thanks, and her apologies.',
    obj: [{ k: 'holkill', n: 10, who: 'costumed', d: 'Costumed varmints unhatted' }],
    xp: 1.25, money: 1.25,
  },
  {
    id: 'hallows_hexribbons', n: 'Loose Threads',
    text: 'Aunt Hester says a dress-up charm is stitched together with spellbound ribbon, orange and black. Every creature in a costume has a scrap of it tucked under its hat. Bring me six scraps and she can wind them back onto the spool.',
    done: 'Six scraps, still wriggling. Hester\'s winding them now. She says to hold still near the spool or you\'ll end up in a bonnet.',
    obj: [{ k: 'holdrop', n: 6, item: 'Spellbound Ribbon', ch: 0.5, who: 'costumed', d: 'Scraps of Spellbound Ribbon' }],
    req: ['hallows_hexhats'],
  },
  {
    id: 'hallows_hexfinale', n: 'Unwinding the Charm',
    text: 'The spool\'s nearly full, but the counter-charm was on three pages of Hester\'s spellbook, and the wind took those too. The costumed critters have been using them for napkins. Fetch the pages, then come dance the unwinding jig with me while she reads. It only works with a proper jig.',
    done: 'That did it. The charm\'s wound up tight, and the last hats will fall off when the season ends. Biscuit had kittens this week. If you haven\'t got one of your own yet, one of them has taken a shine to you.',
    obj: [
      { k: 'holdrop', n: 3, item: 'Torn Spellbook Page', ch: 0.35, who: 'costumed', d: 'Torn Spellbook Pages' },
      { k: 'emote', emote: 'dance', at: 'host', n: 1, d: 'Dance the unwinding jig with the host (/dance at the host)' },
    ],
    req: ['hallows_hexribbons'], xp: 2, money: 2, gift: ['pet', 'hallowkit', 1],
  },

  // ---------------- dailies ----------------
  {
    id: 'hallows_candy', n: 'Sweet Thievery', daily: 1,
    text: 'I set out a barrel of penny candy for the children, and a gang of critters in witch hats cleaned it out before sundown. One had on a pumpkin and the nerve to say "trick or treat" with its mouth full. Get the candy back from the costumed thieves. Six bags ought to do.',
    done: 'Six bags, only a little sticky. Come back tomorrow. They\'ll steal it again, sure as sunrise.',
    obj: [{ k: 'holdrop', n: 6, item: 'Bag of Penny Candy', ch: 0.6, who: 'costumed', d: 'Bags of Penny Candy' }],
    xp: 0.5, money: 0.5,
  },
  {
    id: 'hallows_laugh', n: 'Laugh It Off', daily: 1,
    text: 'Folks are jumpy this week, reaching for iron at every creak on the porch. The best cure I know is a good laugh, so here\'s one: why didn\'t the skeleton go to the barn dance? He had no body to go with. Go on, laugh.',
    done: 'Hear that? Folks heard you, and now half the street is laughing. That\'s a better charm than anything a hexer ever cast.',
    obj: [{ k: 'emote', emote: 'laugh', at: 'host', n: 1, d: 'Share a laugh with the host (/laugh at the host)' }],
    xp: 0.4, money: 0.4,
  },
  {
    id: 'hallows_hayride', n: 'The Haunted Hayride', daily: 1,
    text: 'Every night a hay wagon full of folks rolls out past the edge of town for a good scare. This year the scares are real critters in costume, jumping out of the brush and spooking the mules. One coyote in a pair of devil horns thinks he owns the whole trail. Run off six of the costumed pests, then come give the hayride a cheer when it rolls in.',
    done: 'The wagon\'s back with everybody aboard and grinning. The mules want a word with that coyote, though.',
    obj: [
      { k: 'holkill', n: 6, who: 'costumed', d: 'Costumed pests run off the hayride trail' },
      { k: 'emote', emote: 'cheer', at: 'host', n: 1, d: 'Cheer the hayride home with the host (/cheer at the host)' },
    ],
    xp: 0.6, money: 0.6,
  },

  // ---------------- one-time quests ----------------
  {
    id: 'hallows_lantern', n: 'A Lantern for the Judges',
    text: 'This year the Grand Jack-o\'-Lantern Judging is held in the next capital down the line. I carved my best one yet: a grinning steam engine, smoke and all. The Hallows\' Eve Host there does the judging. Carry it by rail and try not to bump the candle.',
    done: 'You carried it all that way and it\'s still lit? Then it\'s in the contest. Have some pie while we wait on the ribbons.',
    obj: [{ k: 'talk', npc: 'host@next', n: 1, d: 'Jack-o\'-lantern carried to the next capital\'s Hallows\' Eve Host' }],
    gift: ['con', 'pie', 2],
  },
  {
    id: 'hallows_boo', n: 'Give Me a Fright',
    text: 'I\'ve hosted Hallows\' Eve for years now and I haven\'t had a proper fright in ages. Everybody says "boo" so politely. Walk right up and give me the loudest holler you\'ve got. Don\'t hold back.',
    done: 'Ha! My hat\'s still spinning. That\'s the best scare I\'ve had since the haint in the root cellar. Here, have a cup of coffee and steady your own nerves.',
    obj: [{ k: 'emote', emote: 'roar', at: 'host', n: 1, d: 'Give the host a fright (/roar at the host)' }],
    xp: 0.5, money: 0.5, gift: ['con', 'coffee', 2],
  },
  {
    id: 'hallows_shuffle', n: 'The Graveyard Shuffle',
    text: 'The Hallows\' barn dance is on, and the fiddler has a new tune called the Graveyard Shuffle. Nobody will dance it first. Show them how. Dance it with me right here, then take a bow so the whole barn knows it\'s been done.',
    done: 'A shuffle and a bow! The whole barn\'s shuffling now. You\'ve earned a cold sarsaparilla.',
    obj: [
      { k: 'emote', emote: 'dance', at: 'host', n: 1, d: 'Dance the Graveyard Shuffle with the host (/dance at the host)' },
      { k: 'emote', emote: 'bow', at: 'host', n: 1, d: 'Take a bow (/bow at the host)' },
    ],
    xp: 0.5, money: 0.5, gift: ['con', 'sarsaparilla', 2],
  },
  {
    id: 'hallows_markers', n: 'Here Lies Nobody',
    text: 'Behind the stable I put up a pretend graveyard, all wooden markers with jokes on them. "Here lies Cousin Rufus. He said the chili wasn\'t hot." That sort of thing. Now the real haints in costume have carried off my markers. I think they took it personal. Put five of the costumed undead to rest and bring my five markers home.',
    done: 'Every marker back in the ground. "Here lies Pecos Pete, who wore his spurs to bed." Still makes me laugh. The haints will cool off by November.',
    obj: [
      { k: 'holkill', n: 5, who: 'costumed', kind: 'undead', d: 'Costumed undead put to rest' },
      { k: 'holdrop', n: 5, item: 'Wooden Joke Marker', ch: 0.7, who: 'costumed', kind: 'undead', d: 'Wooden Joke Markers' },
    ],
    xp: 1.25, money: 1.25,
  },
]);
})(typeof window !== 'undefined' ? window : globalThis);
