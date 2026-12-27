# Gear tiers

How an item's quality shows on the rider: materials, etching, wards and add-on pieces. All of it is worked out on the
page, from data carried on the gear meshes. A dressed rider is still one skinned mesh, one material, one draw call.

## Tiers

`visual = D.visualOf(item) = [look, colour, colour2, pattern, quality, buttons, family]`. Quality 0..4 is Common to
Legendary. `GEARFX.tierOf(visual)` gives 1..5: 5 is Legendary, which has tier 4's materials and pieces plus a glow (and any part marked tier 5: the lit stones on weapons).

| | 1 Common | 2 Uncommon | 3 Rare | 4 Epic | 5 Legendary |
|---|---|---|---|---|---|
| metal | dull pitted iron | blued steel | nickel, brass fittings | mirror silver, gold fittings | as 4 |
| wood | grey pine | oiled oak | walnut | figured burl | as 4 |
| glass, gem | cloudy green | clearer | clear, a highlight | flawless, sharp highlight | as 4 |
| leather, cloth | worn, patched | sound | stitched | fine, gilt stitch | as 4 |
| fur | thin | fuller | thick | deep, bright tips | as 4 |
| etching | none | border | scrollwork | dense inlay (gold on metal, silver on wood and hide) | inlay glows faintly |
| wards | none | faint, sparse | warding marks, inked | full ward work, softly lit | brighter, slow pulse |
| painted buttons, buckles | dull | some shine | shine | bright | as 4 |
| light on the whole piece | | | | | thin edge light in the family's ink |

## The mesh convention

Gear meshes (`js/human/gear.js`) are unwrapped into four quarters of one swatch per category. Vertex colour is painted
light only. Each model is a list of **parts**, and each part says:

| field | meaning |
|---|---|
| quarter `q` | which swatch quarter it is coloured from |
| class | `none metal wood glass leather cloth fur gem` (`gearlib.CLASSES` = `GEARFX.CLASSES`, same order) |
| etch | etching may go on it (tiers 2 to 4) |
| mark | wards may go on it (tiers 2 to 4) |
| tier | the lowest tier that shows it (1..4; 5 = Legendary only) |

In the file: `p: [vertices, triangles, flags, ...]` per part, lowest tier first, `flags = class | (etch 1 | mark 2) << 3
| (tier - 1) << 5`; `k` is the class of each of the model's four quarters (the painter reads it).

At run time `js/human.js` draws only the prefix of parts the item's tier shows, and writes two attributes: `gm`
(class, tier 0..5, motif family, etch | mark << 1) and `euv` (where etching runs, computed by `GEARFX.parts` from each
part's bounding box: rods are wrapped round their length, domes round their axis, flat parts run along their length;
round ones are folded, so there is no seam). `euv` costs no file bytes.

### In the Blender scripts (`assets/human-src/`)

- A model's quarter classes start from `gearlib.CAT_MATS[category]`. Override with `MODELS[name].mats = [...]` (or
  one entry); the override blocks are at the foot of each builder.
- `m.add(bm, q, matrix, proj, ..., cls=None, tier=None, etch=None, mark=None)`. The class override is `cls=` here
  because `mat=` there is the matrix.
- For helpers (`stud`, `stud_at`, `feather`, `bone`...) or a block of pieces use the context, where the class is `mat=`:
  ```python
  with m.tier(3): stud(m, p, d, 0.007)            # only tier 3 and better
  with m.part(mat='gem', etch=False, mark=True):   # any of mat, tier, etch, mark
      ...
  ```
- Defaults: etch on metal parts at least 7 x 2 cm; wards on wood, leather, cloth and fur-free parts at least 13 x 5 cm.
  Metal takes wards only when asked (`mark=True`). Small parts stay plain on purpose.
- Add-ons should sit slightly proud of the surface and be cheap: 10 to 40 triangles a tier per model.
- Worked examples: the revolver (barrel band, frame studs and trigger spur, sight rib) and the stetson (conchos).

### Clothing (the duster, robe, boot shafts, cuffs, bandana: `build_human.py`)

- Class comes from the painted pattern (`GEARFX.classOfPattern`), tier and family from the slot's item (coat: back).
  It gets the material shine and the Legendary edge light automatically.
- Add-on pieces: build an optional part named `geo_coat_t2`, `_t3`, `_t4` (same for the other `geo_` names) in
  `build_human.py`; it is worn automatically from that tier up. Triangles count against the rider's budget.
- Straps, fur and fittings on clothing take UVs from the 16 trim cells (`HP.TRIM`, atlas x 448-511, y 0-255; `uv_trim`
  in `build_human.py`), named `slot_material`; they are painted and given their class from that slot's item.
- Children get no tier add-ons and no tier paint. A duster hides the holster, sheath and all of the belt but its front.
- Etching and wards on clothing are **painted** in `js/human-paint.js`:
  `GEARFX.motif(ctx, GEARFX.familyOf(v), kind, x, y, w, h)` with kind `border scroll inlay wardFaint ward wardFull`
  (set fillStyle and strokeStyle first; `GEARFX.inkOf(v)` is the family's ink, `GEARFX.METAL[t - 1].fit` its metal).
- Atlas alpha is a mask: push `[x, y, radius, strength 0..1]` onto `SHINE` (in 512-wide atlas units) for metal that
  should mirror the sky (buckles, buttons); push onto `GLOW` for light.
- `GEARFX.paintQuarter(ctx, x, y, size, {cls, tier, col, fit, tile, seed})` paints any square in a tier's material.
- Body-painted pieces (chest, legs, hands, and so on) have no `gm` class: they shine only where `SHINE` says.

## Motif families

Our own drawings from plants, weather, sky and craft. They are not copies of any people's sacred or ceremonial
designs, and hold no lettering or religious symbols. Keep it that way. Each has a running ornament (etching) and a
medallion (wards), in `FAM` in `js/gear-fx.js`, plus an ink colour in `GEARFX.INK`.

| id | name | drawn from |
|---|---|---|
| mesa | Mesa Sun | stepped tablelands, a rayed sun (Southwest) |
| windgrass | Wind and Seed | bending grass, ripples (plains and woodland) |
| marigold | Marigold | many-petalled blossoms, swags (Mexican) |
| sweetgrass | Sweetgrass Tide | basket coils, tide waves (Gullah-Geechee lowcountry) |
| ironlace | Iron Lace | wrought balcony scrolls (Louisiana Creole) |
| cloud | Cloud Scroll | cloud banks, square fret (Chinese) |
| knotwork | Braided Knot | plaited cords (Irish) |
| hexflower | Barn Flower | six-petal rosette in a ring (German hex sign) |
| frost | North Frost | hoarfrost needles, ridges (Nordic) |
| pomegranate | Pomegranate Vine | fruit, vine and leaf (Jewish folk ornament) |
| stripweave | Strip Weave | woven strips, stepped blocks (West African diaspora) |
| quilt | Homestead Quilt | pieced stars, wheat (Protestant frontier) |

An item's family (`D.motifOf`, `shared/catalog.js`): a set `it.mf`; else words in its name or base; else the map it
dropped on (`it.org`, stamped when picked up); else its named boss or shop; else a hash of its base and number. It
travels to other riders as the visual's seventh entry, so everyone sees the same. Old saved items have no `org` and
fall to the later rules, so they never change. To add a family, add it at the **end** of `D.MOTIFS` (the index is the
texture row), with its name, `FAM` drawing and ink.

## Who owns what

| file | owner |
|---|---|
| `assets/human-src/build_weapons.py` (weapons, off-hands) | Weaponsmith |
| `assets/human-src/build_armor.py` (hats, shoulders, neck, holster, spurs) | Outfitter |
| `assets/human-src/build_human.py` (duster and clothing meshes) | Outfitter |
| `js/human-paint.js` | Outfitter; the weapon and off-hand swatch lines are the Weaponsmith's |
| `gearlib.py`, `build_gear.py`, `pack_gear.js`, `js/gear-fx.js`, `js/human.js`, `js/human/gear.js` (built) | shared: small, announced edits |

`js/human/gear.js` is output. Never merge or hand edit it; rebuild it from the sources after both have changed:

```
blender -b --factory-startup --python assets/human-src/build_gear.py -- OUT.json
node assets/human-src/pack_gear.js OUT.json js/human/gear.js
```

## Budgets

| | limit | at the foundation |
|---|---|---|
| dressed adult | 9,000 triangles for the base pieces; 10,000 with tier add-ons (the split duster, capelet, plate and trim parts grow the silhouette by tier; still one draw call) | heaviest found: 9,998, an all-Legendary rider with two pauldrons, iron helm, two pistols, braids and long beard |
| draw calls per rider | 1 | 1 |
| `js/human/gear.js` | 900,000 bytes, 400,000 gzipped | 499,704 / 247,595 |
| motif texture | 512 x 1536, built once in the browser | |

`tools/humanui.js` checks the first three (the worst case over every hair and both sexes). The gear file roughly halves gzipped and the server sends it so. To keep
it small: reuse and mirror pieces, spend add-on triangles where the silhouette or a highlight shows, and leave UV and
colour variety to the atlas. Frame rate comes first: no new lights, render passes or per-item materials.

## Looking at it

```
set NODE_PATH to a folder holding playwright-core
node assets/human-src/gear_shots.js out.png weapon:revolver,rifle
node assets/human-src/gear_shots.js out.png outfit:gunslinger,warden,hexer
node assets/human-src/gear_shots.js out.png worn:head:stetson shoulders --family all
```

Five cells a row, Common to Legendary; run it with no arguments for the options. `G.gearModel(slot, visual)` gives one
item on its own as a mesh (a weapon or off-hand laid level), also usable for icons.
