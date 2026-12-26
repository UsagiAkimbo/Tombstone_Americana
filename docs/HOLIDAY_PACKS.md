# Holiday packs (0.71) — the contract every part is built to

Tombstone: Americana is a browser WoW-style MMO in an invented weird-west America of the 1870s to 1890s (three.js r158,
no build step; the same `shared/*.js` code runs on the Node server and in the page). Holidays already exist on a
calendar (`shared/worldevents.js`, 0.65): each holiday in `D.HOLIDAYS` has dates (Phoenix time), a host NPC in each of
the 8 capitals, a daily gift and a bonus. 0.71 adds **holiday packs**: decor modelled in Blender, holiday quests, and
holiday hats and costumes on bosses and ordinary enemies. Christmas is built first, then Valentine's Day, the Fourth of
July and Halloween.

The owner's rule: **adding or removing a holiday must be as easy as possible**. So every holiday is one folder, and the
only other place that names it is one list.

## Files

```
holidays/packs.js            the one list: ['xmas', 'valentine', 'july4', 'hallows']. Remove a name to switch a holiday off.
holidays/<id>/pack.js        shared (server and page): the holiday's dates (if new), decor layout, costume rules, gifts
holidays/<id>/quests.js      shared: the holiday's quests (D.addHolidayQuests)
holidays/<id>/decor.js       page only, GENERATED from Blender: the decor meshes (merged into window.HOLIDAY_MODELS)
holidays/<id>/costumes.js    page only, GENERATED from Blender: the hats and costumes (merged into window.HOLIDAY_MODELS)
assets/holiday-src/          the Blender build scripts, manifests and the packer (pack_holiday.js)
shared/holidays.js           the holiday layer (loads the packs; quest, costume and decor logic)
js/holidays-ui.js            the page side: places decor, puts costumes on creatures
```

Pack ids and the existing calendar ids they ride on: `xmas` -> `D.HOLIDAYS.xmas` (Christmas on the Frontier, Dec 15 to
Jan 1), `july4` -> `D.HOLIDAYS.july4` (Independence Day, Jul 1 to 7), `hallows` -> `D.HOLIDAYS.hallows` (All Hallows'
Eve, Oct 24 to Nov 1), `valentine` -> new, defined by its own pack.js (Sweethearts' Day, Feb 10 to 16).

## Blender models (decor and costumes)

- Build scripts run headless with the `bpy` module: `python3 assets/holiday-src/build_<id>_decor.py -- <outdir>`.
  Use the small modelling kit in `assets/food-src/lib.py` (`Mesh`: box, cyl, cone, sphere, ico, ring, sector, tube;
  `vcol_material`, `tris`, `setup_render`, `frame_object`) by putting `assets/food-src` on `sys.path`. Do **not** edit
  `lib.py`; put any extra helpers inside your own script. `assets/food-src/build_food.py` and `build_fishing.py` are
  worked examples of the whole flow, including the GLB export settings (`export_yup=True`, vertex colour layer `Col`).
- Units: 1 Blender unit = 1 game unit. A rider is about 2.0 units tall; a town door is about 3 units tall (the game is at
  "heroic scale", WoW-like proportions: chunky, readable shapes). Blender is Z-up; model with the base on the ground at
  z = 0, centred on x = y = 0, the front facing -Y. (After export, in game: Y up, front +Z.)
- Every asset is **one mesh**, flat-shaded, **vertex colours only** (no textures, no UVs), named with the pack prefix:
  `xmas_tree_big`, `hallows_scarecrow`, ... Lights, flames, lantern glass and glowing eyes go in a **second mesh with the
  same origin and the suffix `_glow`** (`xmas_tree_big_glow`); the game draws those unlit so they shine at night. Keep
  glow meshes small and few.
- Pack with: `node assets/holiday-src/pack_holiday.js <file.glb> holidays/<id>/decor.js "// <one-line header>"`
  (same for costumes.js). It fails on a mesh without vertex colours.
- Frame rate comes first. Triangle budgets: decor centerpiece <= 2000, medium piece <= 600, small piece <= 250,
  whole decor pack <= 9000; each costume piece <= 250 (the `_glow` part counts).
- Each build script also writes a manifest, `assets/holiday-src/<id>_decor.json` / `<id>_costumes.json`:
  for decor `[{ "name", "kind": "centerpiece"|"arch"|"street"|"porch"|"scatter", "r": footprint radius, "h": height,
  "tris", "glow": true|false, "n": how many a capital should get, "nTown": how many a small town should get }]`;
  for costumes `[{ "name", "slot": "head"|"neck"|"helm", "fits": ["human","beast","float"], "tris", "glow" }]`.
- Previews: render every asset (Cycles CPU, 16 samples, 256 px is plenty; `assets/food-src/render_set.py` shows how)
  into `/home/user/wip/holiday/previews/<id>_decor/` or `<id>_costumes/`, and one contact sheet PNG of all of them.
  Look at the renders yourself and fix what looks wrong.

### Costume conventions

Costumes are modelled on a **reference head: a sphere of radius 0.5 centred at the origin** (the game scales each piece
to the creature's head). Front is -Y.
- `head` pieces (hats, antlers, horns, headbands, crowns) sit on top of that sphere: their underside follows the top of
  the sphere (roughly z from +0.25 up), origin stays at the sphere's centre.
- `helm` pieces enclose the head (a jack-o'-lantern helmet): fit around a sphere of radius 0.55, with eye/mouth holes
  facing -Y.
- `neck` pieces (scarves, collars, garlands, bow ties) ring the neck: centred at z = -0.6, inner radius 0.3.
- `fits`: `human` (people and the undead), `beast` (four-legged animals, whose head joint the piece will sit on),
  `float` (ghosts and wisps with no head joint; the piece floats on top). Most hats fit all three; antlers suit beasts
  and people; neck pieces suit people and beasts.

## pack.js (shared)

```js
(function (root) {
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('../../shared/sim.js') : root.WWS;
S.D.addHolidayPack({
  id: 'xmas',                 // folder name
  holiday: 'xmas',            // the D.HOLIDAYS id it rides on
  def: null,                  // or, for a new holiday: { n, days(y) -> [first, last] day numbers, host, aura, d, col }
  gifts: null,                // optional: replaces D.HOLIDAY_GIFTS[holiday]
  decor: {                    // where the pieces go; the layer spreads them on free ground around each anchor
    capital: [ { m: 'xmas_tree_big', n: 1, ring: 0 }, { m: 'xmas_arch', n: 2, ring: 1 }, ... ],
    town:    [ { m: 'xmas_tree_small', n: 1, ring: 0 }, ... ],      // at every inn (44 small towns and stops)
  },
  costumes: {                 // which creatures dress up while the holiday runs
    boss: 1, rare: 1, elite: 0.6, mob: 0.25,                       // chance by rank (bosses and rares always)
    pieces: { human: ['xmas_santahat', ...], beast: ['xmas_antlers', ...], float: ['xmas_santahat'] },
  },
});
})(typeof window !== 'undefined' ? window : globalThis);
```

## quests.js (shared)

```js
(function (root) {
const S = (typeof require === 'function' && typeof module !== 'undefined') ? require('../../shared/sim.js') : root.WWS;
S.D.addHolidayQuests('xmas', [ { ...template }, ... ]);
})(typeof window !== 'undefined' ? window : globalThis);
```

Each **template** becomes one quest per capital, given by that capital's holiday host, with the id
`<template id>_<capital>` (capitals: phoenix, nyc, nola, chicago, minneapolis, savannah, washington, richmond). Quests
are open only while the holiday runs, to riders of level 10 and up, and reward experience and money **scaled to the
rider's level** by the layer (so one quest suits every level).

```js
{
  id: 'xmas_lostgifts',            // lowercase letters, digits, underscore; must start with the pack id
  n: 'Lost in the Mail',           // the quest's title
  text: 'What the host says when offering it (2 to 4 sentences, in character).',
  done: 'What the host says on turn-in (1 to 2 sentences).',
  obj: [ ...objectives ],          // 1 to 3
  req: [],                         // template ids that must be done first (same pack), for a short chain
  daily: 1,                        // optional: can be done once a day
  xp: 1,                           // optional reward multiplier (1 = normal quest; 0.5 small daily; 2 big finale)
  money: 1,                        // optional reward multiplier
  gift: ['con', 'coffee', 2],      // optional extra reward: ['con', <consumable id>, count] or ['pet', <companion id>, 1]
}
```

Objective kinds (`d` is the line shown in the quest log, e.g. "Presents recovered"):
- `{ k: 'holkill', n: 10, who: 'costumed', d }` — defeat creatures that are **wearing this holiday's costume**
  (`who: 'any'` for any creature). Only creatures no more than 8 levels below the rider count, and never critters.
  Optional `kind: 'beast'|'undead'|'human'|...` limits it to one creature type.
- `{ k: 'holdrop', n: 6, item: 'Stolen Stocking', ch: 0.5, who: 'costumed'|'any', d }` — a quest item that drops from
  such creatures with chance `ch`.
- `{ k: 'talk', npc: 'host@next', n: 1, d }` — carry something to the holiday host in **another** capital (`host@next`
  = the next capital in the list above, `host@<capital>` = a named one). The layer turns it into the right NPC id.
- `{ k: 'emote', emote: 'dance', at: 'host'|'rider', n: 3, d }` — do an emote at the holiday host or at other riders
  (each different rider counts once). Emotes that exist: wave dance bow cheer salute tip point laugh clap kneel sit
  cry flex thank yes no roar shrug spit hello.

Consumables that exist for `gift`: snakeoil coffee ironhide gunsmoke vigor hardtack peaches sarsaparilla beans jerky
cornbread cowcoffee drumstick steak stew roast pie chili tamales champurrado skewer. Companions: xmasfawn, hallowkit.

## Writing rules (all content)

- The world is an invented weird-west America: frontier towns, capitals (Phoenix, New York, New Orleans, Chicago,
  Minneapolis, Savannah, Washington, Richmond), Union and Confederacy, gunslingers, hexers, mad scientists, folklore
  creatures. Holidays are warm and funny ("it's the holidays, it's for fun"), never mean-spirited.
- Every person named is **invented**; no real people. No Native American sacred figures as monsters. Keep it all-ages:
  no gore, no sexual content (Valentine's Day is sweethearts, cards, roses and chocolates).
- Plain, readable English; short sentences; a light frontier voice without heavy dialect.
- List every invented name (people, places, items) in your report so the owner can correct them.

## As built (0.71 layer)

- `shared/holidays.js` loads last on the server (after `shared/artisan.js`) and reads `holidays/packs.js`, requiring each
  pack's `pack.js` and, if it exists, `quests.js` (a missing folder is skipped with a log line). `NO_HOLIDAY_PACKS=1`
  stops the automatic load; `D.loadHolidayPacks(list)` loads a given list (the tests use it). In the page,
  `holidays/packs.js` (after `js/levelcap-ui.js`) writes the four script tags per pack while the page is still parsing,
  then `js/holidays-ui.js` loads. The server prewarms the pack files that exist.
- `shared/worldevents.js` gained `D.makeHolidayHosts(id)` and `D.addHoliday(id, def, gifts)`; a pack with a `def` calls
  it, so its holiday gets dates, a host in every capital and gifts. A `def` may carry `col` (the host's coat colour).
- `D.HOLIDAY_PACKS`, `D.HOLIDAY_PACK_ORDER`, `D.holidayPacksOn(ms)`, `D.packOfHoliday(holiday)`, `D.HOLIDAY_QUESTS[pack]`.
- Quests: ids `<template id>_<capital>`; `req` is resolved within the same capital; `daily: 1` uses the inns' day jobs
  (`D.DAILY`, `ch.dday`). Rewards: experience = `XPNEXT[level] * 0.06 * xp`, money = `(20 + 30 * level) * money`, plus
  `gift`. `q.xp` / `q.money` are worked out for whoever turns in (the page shows its own rider's numbers). Bad ids,
  unknown objective kinds and unknown emotes throw when the pack loads. Emote objectives `at: 'rider'` count each rider
  once (`ch.holEmo`); `at: 'host'` needs the holiday's host as the target, within 15 yards.
- `D.costumeOf(ent, ms)` -> `{ pack, piece, body }` or null; `ent` is `{ id, ty }` or the page's `{ i, ty }`. Rank
  chances from the pack (`boss`, `rare` (also named creatures), `elite`, `mob`); critters and vendors never. Body:
  model `human` -> human; `wraith`/`wisp` -> float; wolf, coyote, gator, spider, mastodon, bird or a `beast` field ->
  beast. Changes daily (hash of pack, id and the day).
- Decor in the page: anchors are each capital's host spot and each inn (an innkeeper indoors moves the anchor out
  front of the door). Rings at 3.5 (a lone ring-0 piece stands 3.5 to the host's side), 8, 13 and 19 yards, pieces
  spread evenly, nudged off buildings with `W.freeSpot`, each **facing the host** (front +Z after export, so model the
  front facing -Y in Blender). One InstancedMesh per piece and per `_glow` part, for the rider's map only, none in
  instances; rebuilt only when the map or the running packs change. Holidays with a pack replace the 0.65 hand-built
  props; holidays without one keep theirs.
- Costumes in the page (after the in-game review): the last `GFX.makeModel` wrapper. The slot is read from the piece's
  shape. People: on the head bone; their own hat is left off under a holiday hat or helm. Animals: the head is measured
  once per species from the vertices the head and jaw bones carry, in the first frame of the idle pose, and cached;
  neck pieces ring the measured neck, pointing along it; spiders, ticks, crabs and scorpions wear the hat on the front
  of the body; animals with no neck (spiders, snakes, fish) wear one of the pack's hats in place of a neck piece.
  Ghosts and wisps: on the haint's head sphere or the wisp's light. Each costume is one mesh (a glow part is merged in),
  shares geometry and material with every creature wearing it, casts no shadow and is frustum-culled. Creatures in view
  are re-dressed once when the day turns or a holiday starts or ends (`U.holidayCostumeTick`). Missing meshes are skipped.
- Final review changes: decor pieces also keep clear of each other (a piece that would overlap tries further round its
  ring, then the next ring out, and is left out if there is no room); `host@next` skips a capital that is one side's
  own ground (Washington, Richmond); holiday quests open from level 10, when riders can reach the capitals.

## Invented names (0.71, for the owner to correct)

- Christmas: Dr. Cornelius Pinwheel ("the Doctor") and the Brass Comet (his clockwork reindeer), Granny Hepzibah Crane,
  the Silver Bell mail coach; items Brass Reindeer Gear, Sleigh Bell, the spark coil, Sack of Christmas Cards, Cursed
  Plum, Stolen Present, Glass Ornament; the Christmas Truce, the Naughty List.
- Sweethearts' Day (the holiday name itself): Mrs. Dunmore (candy wagon), Abel Merriweather, Miss Henrietta Larkspur,
  Mr. Thistlewood (hothouse), Aunt Ophelia Quick (matchmaker); items Box of Chocolates, Hothouse Rose, Windblown Valentine.
- Fourth of July: Bandmaster Otto Kessler, Signora Lucia Bellandi (fireworks maker), Judge Ambrose Whitlock, Silas
  Pemberton and Jubal Ashcombe (old soldiers, blue and gray); items Brass Instrument, Fireworks Crate, Torn Bunting,
  Unlit Firecracker.
- All Hallows' Eve: Aunt Hester Pennywhistle (a kind hexer) and Biscuit (her cat), Cousin Rufus and Pecos Pete (names on
  joke grave markers); items Spellbound Ribbon, Torn Spellbook Page, Bag of Penny Candy, Wooden Joke Marker; the Grand
  Jack-o'-Lantern Judging, the Graveyard Shuffle (a fiddle tune).
