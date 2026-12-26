// Christmas on the Frontier: the holiday's quests (0.71). Each template below becomes one quest per capital, given by that
// capital's Christmas Host, open Dec 15 to Jan 1 to riders of level 10 and up; experience and money scale to the rider's
// level (see docs/HOLIDAY_PACKS.md). A short chain (Dr. Pinwheel's clockwork reindeer, ending with the Christmas Fawn),
// one-off quests (two of them carry mail to the next capital), and three dailies. "Costumed" creatures are the ones
// wearing this holiday's hats, antlers, scarves and collars (holidays/xmas/pack.js).
(function (root) {
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('../../shared/sim.js') : root.WWS;
S.D.addHolidayQuests('xmas', [
  // ---------------- the chain: the Brass Comet ----------------
  {
    id: 'xmas_comet1', n: 'The Brass Comet',
    text: 'Dr. Cornelius Pinwheel built a clockwork reindeer to pull the town sleigh. He calls it the Brass Comet. It ran twice round the square, sneezed, and flew to pieces. Now every varmint in a Christmas hat is wearing one of its gears like a medal. Get them back, would you?',
    done: 'Six gears, and only a little chewed. The Doctor says that\'s nearly all of them. He always says that.',
    obj: [{ k: 'holdrop', n: 6, item: 'Brass Reindeer Gear', ch: 0.6, who: 'costumed', d: 'Brass Reindeer Gears recovered' }],
    xp: 1, money: 1,
  },
  {
    id: 'xmas_comet2', n: 'A Spark for the Comet', req: ['xmas_comet1'],
    text: 'The Comet has its gears again, but no get-up-and-go. The Doctor needs his spark coil, which he lent to the Christmas host in the next capital down the line for their window lights. He also wants sleigh bells. He swears the Comet runs on jingling. Animals have been carrying off the bells from every harness in town.',
    done: 'The coil and a good sack of bells. When the Doctor wound it up, the Comet jingled and looked almost pleased.',
    obj: [
      { k: 'talk', npc: 'host@next', n: 1, d: 'Spark coil collected from the next capital\'s Christmas host' },
      { k: 'holdrop', n: 5, item: 'Sleigh Bell', ch: 0.5, who: 'any', kind: 'beast', d: 'Sleigh Bells taken back from animals' },
    ],
    xp: 1.25, money: 1, gift: ['con', 'coffee', 2],
  },
  {
    id: 'xmas_comet3', n: 'The Brass Comet Flies', req: ['xmas_comet2'],
    text: 'Tonight the Brass Comet flies. Trouble is, the Doctor\'s first try woke up everything in the county, and now the critters are out in their hats and scarves, right across the flight path. Clear the way, then give the Comet a cheer when it goes up. Machines like a cheer, he says.',
    done: 'It flew! Round the steeple and back. And look who followed it home: a real little fawn. If you haven\'t got one of your own yet, she\'s yours now. Merry Christmas.',
    obj: [
      { k: 'holkill', n: 8, who: 'costumed', d: 'Costumed creatures cleared from the flight path' },
      { k: 'emote', emote: 'cheer', at: 'host', n: 1, d: 'Cheer the Brass Comet\'s first flight (/cheer at the host)' },
    ],
    xp: 2, money: 2, gift: ['pet', 'xmasfawn', 1],
  },

  // ---------------- one-off quests ----------------
  {
    id: 'xmas_presents', n: 'Hats On, Hands Off',
    text: 'Somebody left a crate of Santa hats on the depot platform, and now every critter for miles around is wearing one. Worse, the ones in hats have been sneaking into town at night and running off with the presents under the tree. Go get those presents back before the children notice.',
    done: 'All back under the tree, and the bows hardly crumpled. The children will never know. Have some pie for your trouble.',
    obj: [{ k: 'holdrop', n: 6, item: 'Stolen Present', ch: 0.6, who: 'costumed', d: 'Stolen Presents recovered' }],
    xp: 1, money: 1, gift: ['con', 'pie', 2],
  },
  {
    id: 'xmas_coach', n: 'The Christmas Coach',
    text: 'Outlaws stopped the Silver Bell mail coach on the river road. They took the Christmas cards, left the coal, and helped themselves to the Santa hats in the parcels. Now they ride around in them like they own the season. Round them up, get the mail back, and carry it on to the Christmas host in the next capital. That\'s where the coach was going.',
    done: 'The cards got through! The host down the line sent word by telegraph. Folks there are reading them out loud in the square. Here, something warm for the ride.',
    obj: [
      { k: 'holkill', n: 6, who: 'costumed', kind: 'human', d: 'Outlaws in Santa hats rounded up' },
      { k: 'holdrop', n: 4, item: 'Sack of Christmas Cards', ch: 0.6, who: 'costumed', kind: 'human', d: 'Sacks of Christmas Cards recovered' },
      { k: 'talk', npc: 'host@next', n: 1, d: 'Christmas mail delivered to the next capital\'s host' },
    ],
    xp: 1.25, money: 1.25, gift: ['con', 'roast', 1],
  },
  {
    id: 'xmas_pudding', n: 'The Pudding Hex',
    text: 'Granny Hepzibah Crane is the best hexer in the county and the worst cook. She put a charm on her Christmas pudding to keep it fresh. It kept it fresh, all right. It hopped out the window, and the cursed plums rolled off into the graveyard. Now the haunts there are wearing holiday hats and won\'t lie still. Lay a few to rest and bring back her plums.',
    done: 'Granny says the curse is broken and she\'s sorry, and she\'s baked pies this time, without a single charm. Probably.',
    obj: [
      { k: 'holkill', n: 6, who: 'costumed', kind: 'undead', d: 'Haunts in holiday hats laid to rest' },
      { k: 'holdrop', n: 5, item: 'Cursed Plum', ch: 0.5, who: 'any', kind: 'undead', d: 'Cursed Plums gathered' },
    ],
    xp: 1.25, money: 1, gift: ['con', 'pie', 3],
  },
  {
    id: 'xmas_truce', n: 'The Christmas Truce',
    text: 'Blue coats or gray, it\'s Christmas, and the quarrel can wait. The old soldiers on both sides want to call a truce for the season. Give a salute here at the tree, for both sides at once. Then carry this tin of shortbread and a truce letter to the Christmas host in the next capital.',
    done: 'They read your letter in the square down the line and sent back a tin of their own. It\'s a start. Merry Christmas, rider.',
    obj: [
      { k: 'emote', emote: 'salute', at: 'host', n: 1, d: 'Salute both sides at the tree (/salute at the host)' },
      { k: 'talk', npc: 'host@next', n: 1, d: 'Truce letter and shortbread carried to the next capital\'s host' },
    ],
    xp: 1, money: 1, gift: ['con', 'champurrado', 2],
  },

  // ---------------- dailies ----------------
  {
    id: 'xmas_carols', n: 'Carolers Wanted', daily: 1,
    text: 'The carolers are short of voices again. Never mind if you can\'t hold a tune; nobody here can either. Clap along to keep the beat, then come dance for me. It\'s the holidays.',
    done: 'That was dreadful and wonderful. Same time tomorrow? Here, champurrado for your throat.',
    obj: [
      { k: 'emote', emote: 'clap', at: 'host', n: 1, d: 'Clap along with the carol (/clap at the host)' },
      { k: 'emote', emote: 'dance', at: 'host', n: 1, d: 'Dance for the Christmas host (/dance at the host)' },
    ],
    xp: 0.5, money: 0.5, gift: ['con', 'champurrado', 1],
  },
  {
    id: 'xmas_trimming', n: 'Trimming the Tree', daily: 1,
    text: 'Every morning the tree in the square is a little barer. The critters in Christmas hats steal the glass ornaments and wear them like earbobs. Bring me back a few and I\'ll hang them again. Higher, this time.',
    done: 'Up they go. They\'ll be gone again by morning, I expect. See you then.',
    obj: [{ k: 'holdrop', n: 5, item: 'Glass Ornament', ch: 0.6, who: 'costumed', d: 'Glass Ornaments taken back' }],
    xp: 0.5, money: 0.5, gift: ['con', 'coffee', 1],
  },
  {
    id: 'xmas_naughty', n: 'The Naughty List', daily: 1,
    text: 'Somebody has been keeping a naughty list, and it\'s mostly critters in stolen hats. Cross a few names off for me today. Kindly, mind; it\'s Christmas.',
    done: 'Five names crossed off. The list grows back by morning, so come again tomorrow.',
    obj: [{ k: 'holkill', n: 5, who: 'costumed', d: 'Names crossed off the naughty list' }],
    xp: 0.5, money: 0.5,
  },
]);
})(typeof window !== 'undefined' ? window : globalThis);
