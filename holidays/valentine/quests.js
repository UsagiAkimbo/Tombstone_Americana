// Sweethearts' Day quests (Feb 10 to 16). Each template becomes one quest per capital, given by that capital's
// Sweethearts' Day Host (see docs/HOLIDAY_PACKS.md). A three-part chain (stolen chocolates, a shy rancher's card carried
// to the next capital, roses for the answer), a matchmaker's mix-up, costumed critters, the dance barn, and three
// dailies (windblown valentines, ribbons and rascals, manners).
// All-ages: sweethearts, cards, roses and chocolates. Every person named here is invented.
(function (root) {
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('../../shared/sim.js') : root.WWS;
S.D.addHolidayQuests('valentine', [
  // ---------------- the chain: Abel Merriweather's card ----------------
  {
    id: 'valentine_sweets', n: 'Sweets for the Sweet',
    text: "Mrs. Dunmore's candy wagon came into town loaded with chocolates for Sweethearts' Day. Outside town a pack of varmints in bows and heart headbands knocked it over and ran off with the boxes. Folks are saving up for those chocolates. Get them back, please.",
    done: "Not a ribbon out of place. Mrs. Dunmore says you've earned a sweet of your own.",
    obj: [{ k: 'holdrop', n: 6, item: 'Box of Chocolates', ch: 0.6, who: 'costumed', d: 'Boxes of Chocolates recovered' }],
    xp: 1, money: 1,
  },
  {
    id: 'valentine_card', n: 'A Card Across the Country',
    text: "A rancher named Abel Merriweather bought the last box you saved, for Miss Henrietta Larkspur, who he's been writing to for a year. He made her a card too, then got so shy he couldn't post it. Would you carry the card and the chocolates to the Sweethearts' Day Host in the next capital down the line? They know Miss Larkspur.",
    done: "Delivered, and by hand. Abel is pacing the boardwalk out front. He'll want to know everything.",
    obj: [{ k: 'talk', npc: 'host@next', n: 1, d: "Abel's card delivered to the next capital's host" }],
    req: ['valentine_sweets'], xp: 1, money: 1,
  },
  {
    id: 'valentine_roses', n: 'Roses for an Answer',
    text: "A wire came for Abel: Miss Larkspur will meet him at the Sweethearts' Day dance! He wants roses, but critters broke into Mr. Thistlewood's hothouse and now wear the roses as crowns. Bring back a bouquet. And show me a proper bow while you're here, so Abel can copy you.",
    done: "Roses, and a bow fit for a ballroom. Abel says if this goes well, you're invited to the wedding.",
    obj: [
      { k: 'holdrop', n: 8, item: 'Hothouse Rose', ch: 0.6, who: 'costumed', d: 'Hothouse Roses gathered' },
      { k: 'emote', emote: 'bow', at: 'host', n: 1, d: 'Show the host a proper bow (/bow at the host)' },
    ],
    req: ['valentine_card'], xp: 2, money: 2, gift: ['con', 'champurrado', 2],
  },
  // ---------------- one-offs ----------------
  {
    id: 'valentine_mixup', n: 'Cards Crossed',
    text: "Aunt Ophelia Quick fancies herself the best matchmaker in the country, and this year she mixed up her envelopes. The blacksmith's card for the baker went off on the train, and the baker got a valentine meant for somebody's mule. Take the right card to the Sweethearts' Day Host in the next capital and they'll sort out the rest.",
    done: "Straightened out. The baker laughed so hard she burned the bread, and the mule has no complaints.",
    obj: [{ k: 'talk', npc: 'host@next', n: 1, d: 'The right card delivered to the next capital\'s host' }],
    xp: 1, money: 1, gift: ['con', 'sarsaparilla', 2],
  },
  {
    id: 'valentine_thorns', n: 'Hearts on Their Sleeves',
    text: "Every critter in the country seems to have found a ribbon or a heart this week. It's sweet until they start chasing the mail riders. Thin out the ones in costume before somebody's valentine ends up in a creek.",
    done: "That's the mail road safe again. The riders thank you, and so do the sweethearts waiting on them.",
    obj: [{ k: 'holkill', n: 10, who: 'costumed', d: 'Costumed creatures driven off' }],
    xp: 1.25, money: 1.25,
  },
  {
    id: 'valentine_dance', n: 'Save Me a Dance',
    text: "The Sweethearts' Day dance is tonight, but a gang of critters in bows and ribbons has moved into the dance barn and won't budge. Shoo out six of the costumed animals, then come give me a twirl to open the floor. Everyone's welcome, partner or not.",
    done: "Now the fiddler has a floor full of folks, and not one raccoon. You started that, partner.",
    obj: [
      { k: 'holkill', n: 6, who: 'costumed', kind: 'beast', d: 'Costumed animals shooed out of the dance barn' },
      { k: 'emote', emote: 'dance', at: 'host', n: 1, d: 'Open the floor with the host (/dance at the host)' },
    ],
    xp: 1, money: 1, gift: ['con', 'peaches', 1],
  },
  // ---------------- dailies ----------------
  {
    id: 'valentine_daily_letters', n: 'Love Letters on the Wind',
    text: "A mail sack split open on the plains, and now valentines are blowing all over the country. They stick to fur, feathers and anything else that holds still. Collect what you can so the post office can send them on.",
    done: "A little muddy, but every one still readable. The postmaster will have them out by the evening train.",
    obj: [{ k: 'holdrop', n: 5, item: 'Windblown Valentine', ch: 0.45, who: 'any', d: 'Windblown Valentines collected' }],
    daily: 1, xp: 0.5, money: 0.5,
  },
  {
    id: 'valentine_daily_ribbons', n: 'Ribbons and Rascals',
    text: "Those critters in bows are back in the flower beds again. Shoo off a few of the ones in costume for me today, and I'll put the coffee on.",
    done: "The flower beds thank you. Here's your coffee, hot and strong.",
    obj: [{ k: 'holkill', n: 6, who: 'costumed', d: 'Costumed rascals shooed off' }],
    daily: 1, xp: 0.5, money: 0.5, gift: ['con', 'coffee', 1],
  },
  {
    id: 'valentine_daily_manners', n: 'Mind Your Manners',
    text: "Sweethearts' Day is about kindness, and kindness starts small. Practice on me: a proper bow and a friendly wave. Then go do the same for everyone you meet today. You'd be surprised how far that goes on a cold February day.",
    done: "Perfect. Half the square is smiling already. Have a slice of pie, and come practice again tomorrow.",
    obj: [
      { k: 'emote', emote: 'bow', at: 'host', n: 1, d: 'A proper bow for the host (/bow at the host)' },
      { k: 'emote', emote: 'wave', at: 'host', n: 1, d: 'A friendly wave for the host (/wave at the host)' },
    ],
    daily: 1, xp: 0.4, money: 0.4, gift: ['con', 'pie', 1],
  },
]);
})(typeof window !== 'undefined' ? window : globalThis);
