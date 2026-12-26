# Seasons and weather (0.72): the studio plan and the contract every team builds to

Tombstone: Americana is a browser WoW-style MMO in an invented weird-west America of the 1870s-1890s. three.js r158
(physically based light units, ACES tone mapping), no build step; `shared/*.js` runs both on the Node server and in the
page; `js/*.js` is page only. Project folder: /home/user/src027/SundownReach. Read `README.md` for the tour.

The owner asked for **0.72: seasons by the real date** (spring, summer, autumn, winter change ground, grass and tree
colours, each region with its own look: snow in the north like Minneapolis and St. Cloud, mild Gulf and Savannah
winters, little change in the desert), **weather** (rain, snow, fog and dust storms per zone, chosen by the server so
every rider sees the same sky, with matching sound and light), **a few season-only fish, plants and creatures**, and a
**weather quality setting**. His standing rules: **60 FPS first** (nothing that drops below it; everything must have a
budget and a low/off path), his graphics/feel/audio checklist where it fits (lighting, atmosphere, VFX, audio, game
feel), all people and places named are invented, no Native American sacred or spiritual figures as monsters (so no
wendigo, no thunderbird), all-ages. Nothing is pushed or deployed.

## How the studio is organised

The producer (the Claude session running this task) owns this contract, `index.html`, `server/server.js`, the release
and the final integration. Every other member owns **only the files listed for their role** and must not edit any
other file. If you need a change in someone else's file, write it in your final report as an exact suggestion.

Teams and roles (the number is the role id used below):

- **Leads**: 1 Tech Lead (core layer), 2 Engineering Lead (reviewer), 3 Art Director (reviewer), 4 Design Lead
  (reviewer), 5 QA Lead (reviewer, final QA report).
- **Engineering**: 6 Rendering, 7 Lighting and atmosphere, 8 VFX: precipitation, 9 VFX: lightning and impacts,
  10 Audio engineer, 11 Audio designer (ambience), 12 UI and glue, 13 Server and netcode.
- **Art**: 14 Technical artist (palettes), 15 Environment artist A (Blender seasonal plants), 16 Environment artist B
  (Blender ground scatter), 17 Scatter programmer, 18 Sky artist (clouds).
- **Design**: 19 Fish designer, 20 Plant designer, 21 Creature designer, 22 Writer, 23 Balance designer,
  24 Gameplay designer (weather effects on play).
- **QA**: 25 Server tests, 26 Page tests, 27 Performance, 28 Accessibility and settings, 29 Regression, 30 Final review
  against the owner's request.

Waves: builders (1, 6-12, 14-21, 24) work in parallel first; then reviewers and QA (2-4, 13, 22, 23, 25-28) check and
fix inside their own files and report; then 5, 29 and 30; then the producer integrates and ships.

## Files and owners

| file | owner | what |
|---|---|---|
| `shared/seasons.js` | 1 | the core: calendar seasons, climates, looks, weather, registries for season-only content, server state |
| `tools/seasons.js` | 1 | the core's world test |
| `shared/seasons-fish.js` | 19 | season-only fish (data, via `D.addSeasonFish`) |
| `shared/seasons-plants.js` | 20 | season-only plants (data, via `D.addSeasonPlant`) |
| `shared/seasons-creatures.js` | 21 | season-only creatures (data, via `D.addSeasonCreature`) |
| `shared/weather-play.js` | 24 | small, friendly effects of weather on play |
| `js/seasons-gfx.js` + edits in `js/gfx.js` (groundMat, windMat only) and `js/trees.js` (its shader) | 6 | season looks in the shaders |
| `js/weather-sky.js` | 7 | sky, sun, hemisphere light and fog under weather; lightning flash light |
| `js/weather-vfx.js` | 8 | rain, snow and dust particles |
| `js/weather-strike.js` | 9 | lightning bolts and when they strike, rain rings on water, windblown dust gusts |
| `js/audio.js` (small additions only) + `js/weather-audio.js` | 10 | rain, wind, snow hush, thunder |
| `js/season-ambience.js` | 11 | birds, insects, frogs and wind by season, climate and time of day |
| `js/seasons-ui.js` + the weather rows in `js/settings-ui.js` | 12 | the glue that drives every module, the HUD weather badge, the calendar's season line, the setting |
| `tools/seasonsnet.js` | 13 | server/page agreement and load tests |
| `js/season-palette.js` | 14 | colour data per climate and season |
| `assets/season-src/build_season_plants.py`, `js/season-plants-model.js` | 15 | the season-only plant meshes |
| `assets/season-src/build_season_scatter.py`, `js/season-scatter-model.js` | 16 | ground scatter meshes |
| `js/season-scatter.js` | 17 | places scatter around the rider, instanced |
| `js/weather-clouds.js` | 18 | a cloud layer in the sky |
| `tools/seasonsui.js` | 26 | page test |
| `tools/seasonsperf.js` | 27 | performance test |
| `tools/seasons-qa.js` | 25 | extra world checks |

Load order (the producer wires it): server: `shared/seasons.js`, then `seasons-fish.js`, `seasons-plants.js`,
`seasons-creatures.js`, `weather-play.js`, after `shared/holidays.js`. Page: the same shared files after
`shared/holidays.js`; then `js/season-palette.js`, `js/season-plants-model.js`, `js/season-scatter-model.js`,
`js/seasons-gfx.js`, `js/weather-sky.js`, `js/weather-clouds.js`, `js/weather-vfx.js`, `js/weather-strike.js`,
`js/weather-audio.js`, `js/season-ambience.js`, `js/season-scatter.js`, `js/seasons-ui.js` after `js/holidays-ui.js` and
before `js/main.js`. Every page module must guard against a missing neighbour (`if (G.weatherFlash) ...`).

Patterns to copy: shared modules start like `shared/worldevents.js` (`(function (root) { const S = ... root.WWS; ...
})(typeof window !== 'undefined' ? window : globalThis);`); page modules use the script consts `GFX` (alias `G`),
`UI` (`U`), `SFX`, `D`, `W`, `C`, `THREE` (`T`) — never `window.GFX`. `C.me` is the rider's state each tick (`C.me.map`,
`C.me.inst`), `G.scene`, `G.cam`, `G.sun`, `G.hemi`, `G.scene.fog`, `G.updateSky(dt, focus, map, haunt)` in
`js/gfx.js`, `G.night` (0 day to 1 night), `G.preset` / `G.presetName` (high, medium, low), `LS.get/LS.set` for
settings, `U.frame(dt)` is called every frame (wrap it: `const prev = U.frame; U.frame = function (dt) { prev(dt); ... }`).

## The shared core (role 1)

```js
D.SEASON_LIST = ['spring', 'summer', 'autumn', 'winter'];
D.seasonOf(ms)       // Phoenix local date (D.localDate). spring Mar 20 - Jun 20, summer Jun 21 - Sep 21,
                     // autumn Sep 22 - Dec 20, winter Dec 21 - Mar 19
D.seasonPhase(ms)    // { season, t } with t 0..1 through the season (for gentle blending at the edges)
D.CLIMATES           // map -> climate; D.climateOf(map) -> 'desert' | 'gulf' | 'east' | 'north' | 'mountain' | 'indoor'
D.seasonLook(map, ms)// { snow, autumn, bare, dry, bloom, wet } each 0..1: how much snow lies, leaves turned, branches
                     // bare, grass browned, wildflowers out, ground wet (rain). 'indoor' -> all 0.
D.WEATHER            // { clear, cloudy, rain, storm, snow, fog, dust } -> { n: 'Rain', icon }
D.WEATHER_SLOT       // 20 minutes; weather changes at slot edges
D.weatherAt(map, ms) // { k, i, left } deterministic from map and time slot: kind, intensity 0..1, seconds left
D.weatherNow(map)    // in the page: the server's word (C.me.wx) when online, else weatherAt; on the server weatherAt
// the server adds me.wx = [k, i, left] for the rider's map (World.meHooks); the page reads it
D.addSeasonFish(def)     // { id, n, lb: [lo, hi], v, season: 'winter' | [...], climates: [...] | maps: [...], w, d }
D.addSeasonPlant(def)    // { id, n, season, climates | maps, model, mat: { n, v, as, d }, req: 'region' | number, count }
D.addSeasonCreature(def) // { id, n, season, maps, kind, model, beast, col, lvl: 'region' | [a, b], count, critter, d }
D.seasonContentOn(def, ms) // in season and in place
```
Climates by map: desert = zone (the Reach), basin, phoenix, tombstone, deathvalley; mountain = comstock; gulf = nola,
bayou, atchafalaya, delta, seaislands, okefenokee, altamaha, savannah, georgia; north = minnesota, minneapolis,
redriver, boundary, lakeshore, chicago, prairie; east = hudson, nyc, pines, gettysburg, washington, wilderness, richmond,
littleegypt; indoor = every dungeon, raid and room map (W.ROOMS, D.REGIONS[m].under, and maps not in D.GEO's outdoor
list). Looks: north winter heavy snow (0.85), east winter light snow (0.4), mountain winter snow (0.6), gulf winter only
browned grass and turned cypress, desert little change (spring bloom, summer dry). Autumn leaves turn most in east and
north. Weather odds per climate and season: desert mostly clear, dust storms in spring and early summer, summer monsoon
storms; gulf rain, summer storms, winter and spring fog; north snow in winter, storms in summer; east a mix, light
winter snow; mountain winter snow and clear cold days. Snow falls only where the season's look allows snow.

Season-only content spawns only in season (creatures are added and removed by a tick hook, like the holiday hosts;
plant nodes stay hidden out of season; fish join the catch table of their waters). Tests in `tools/seasons.js`
use `D.CAL_NOW` to set the date.

### As built (role 1)

All of the API above exists as written in `shared/seasons.js`; these are the details and the few additions:

- `D.WEATHER_SLOT` is in **milliseconds** (`20 * 60000`). `D.WEATHER_KINDS` lists the seven kinds in order;
  `D.WEATHER_ODDS[climate][season]` holds the weights `[clear, cloudy, rain, storm, snow, fog, dust]`; `D.WEATHER_KEEP`
  (0.35) is the chance a slot keeps the weather of the slot before (so rain and fog hang about). Strength `i`: cloudy
  0.3-0.9, rain and snow 0.3-1, storm 0.6-1, fog and dust 0.4-1, clear 0. Snow that can't lie (summer, or a look with
  snow <= 0.05) falls as rain instead, so the desert and the Gulf never see snow and nowhere does in summer.
- `D.weatherAt(map, ms)` keeps only the slot of "now" in a small cache; any other time is worked out fresh (cheap).
  It is identical in every process (a hash of the map and the slot number).
- `me.wx = [k, i, left]`: `left` is **rounded up to whole minutes** (a multiple of 60) so the rider's sheet isn't sent
  again every second; use `D.weatherAt(map).left` for the exact seconds. In any instance, dungeon, raid or room it is
  `['clear', 0, 0]`. `D.weatherNow(map)` uses `C.me.wx` when `C.me.map === map` (or `map` is left out), otherwise
  `D.weatherAt`.
- `D.seasonPhase(ms)` is `{ season, t }`; the look eases from the last season's look over the first 15% of a season
  (about two weeks, smoothstep). `D.seasonLook(map, ms).wet` follows the weather: rain 0.45-0.95, storm 0.7-1, fog 0.2,
  snow 0.15, otherwise 0 (with no `ms` it uses `D.weatherNow`, so the page follows the server's word).
- Extras: `D.SEASONS[s] = { n, icon, from: [month, day] }`, `D.seasonName(s)`, `D.CLIMATE_LIST`, `D.CLIMATE_NAMES`,
  `D.isIndoor(map, inst)`, `D.weatherName(k)`, `D.SEASON_FISH / D.SEASON_PLANTS / D.SEASON_CREATURES` (registries, by
  id; each def gets `_maps`, the maps it lives in), `D.seasonCheck(w)` (the world's look at what is in season, run at
  start and every `D.SEASON_CHECK` = 30 s), `D.seasonContentOn(def, ms, map)` (the `map` is optional: "in place").
- Climates: Mammoth Cave's town (`mammoth`, up top on the Kentucky sinkhole plain) is **east**; `bowery` (a cavern
  region) and every map in `W.ROOMS` or `D.DUNGEONS` (16 maps) is indoor. A map not in the table guesses its climate
  from `D.GEO` lat/lon (and should be added); a map not on the big map is indoor.
- Season `'all'` is accepted. `season` may be a string or a list.
- **Fish**: `D.FISH['f_' + id]` and a fish material `D.MATS['f_' + id]` (`as: 'fish'`, for cooking); `w` is its weight
  in the catch table (default 2), `v` its value (default 5). `climates` takes the waters (`D.WATERS`) of those climates;
  `maps` names waters directly. Each targeted `D.WATERS[map]` gets a getter on its table, so fishing (and the journal)
  reads the table with the season fish added in season. Setting `D.WATERS[map][0] = {...}` later still works.
- **Plants**: one material `D.MATS[id]` (`as` defaults to `'sage'`, an herb; `icon`, `col` may be given in `mat` or the
  def) and one node type per map, `'ss_' + id + '_' + map` in `D.NODE_TYPES` (`{ n, prof: 'foraging', req, mat: id,
  amt: def.amt || [1, 2], reg: map, model, season: id }`). They grow only in maps that have herb patches (no capitals),
  in one or two patches a little way off the map's own herb patches, `count` (default 4) per map. `req: 'region'` is the
  mean of the map's own herb skills, rounded to 5. Out of season a node is picked (`on: false`) and its regrowth held
  off, so it is invisible in the page and can't be gathered; nothing runs per tick for this. Plants must register at
  load time (before the world is built). **Page**: a node's `D.NODE_TYPES[ty].model` names its Blender model
  (`season_*`); `js/prof-ui.js` draws region herbs as bushes or blooms in the material's colour until a page module
  wraps `GFX.makeModel` for nodes whose type has `model` in `window.SEASON_MODELS`.
- **Creatures**: `D.MOBS[id]` built from the def (any extra field such as `scale`, `aggro`, `speed`, `atk`, `beastLen`,
  `hpMul`, `rare` is copied; `aggro` defaults to 0, `model` to `'wolf'`, `beastLen` to `len` or 2), with `seasonal: 1`
  and `season: [...]`; `critter: 1` makes it a level-1 critter like the bestiary's. `maps` or `climates` (outdoor maps
  with a starting spot or spawns). `lvl: 'region'` is the map's region range (the Reach and the basin: their ordinary
  wildlife's range) and each creature gets its own map's level; `D.MOBS[id].lvl` spans all its maps. They live near a
  spawn of ordinary wildlife of the right level on the map (or `at: { map: [x, z, r] }`), `count` (default 4) per map,
  die and come back like any creature in season, and are taken away out of season (not while fighting). They are
  never in `W.SPAWNS`, and each live one carries `e.ssn = id`.

## Page modules (roles 6-12, 14, 17, 18)

```js
G.SEASON_U          // role 6: shared shader uniforms { sSnow, sAutumn, sBare, sDry, sBloom, sWet, sTint... }
G.seasonApply(look, map, climate, season) // role 6: eases the uniforms toward a look over about 20 seconds
G.seasonWet(v)      // role 6: ground wetness 0..1 (darker, a little sheen), set by role 12 from the weather
window.SEASON_PALETTE // role 14: { climate: { season: { grass, dryGrass, snow, autumn: [c1, c2, c3], bare, bloom } } }
G.weatherSet(k, i, map) // roles 7, 8, 9, 18 each add their own handler: G.weatherHandlers.push(fn)
G.weatherFrame(dt, cam) // per frame; each module pushes to G.weatherFrames
G.weatherFlash(s)   // role 7: brighten the scene for a lightning flash of strength s (0..1), capped for comfort
G.weatherQ          // 'high' | 'low' | 'off' (LS 'sundown.weather'); role 12 owns the setting; every module reads it
SFX.weather(k, i, indoor) // role 10; SFX.thunder(delaySec, strength) // role 10
SFX.ctxAndBus()     // role 10 adds it to audio.js: { ctx, bus } for the ambience bus (role 11), or null
SFX.seasonAmb(season, climate, night, indoor) // role 11
G.scatterUpdate(map, season, look) // role 17, using window.SEASON_MODELS from roles 15 and 16
```
Role 12 runs the show: every 0.5 s it reads `C.me.map`, `D.climateOf`, `D.seasonOf()`, `D.seasonLook`,
`D.weatherNow`, and calls `G.seasonApply`, `G.seasonWet`, every `G.weatherHandlers` entry, `SFX.weather`,
`SFX.seasonAmb`, `G.scatterUpdate`; every frame it runs `G.weatherFrames`. Indoors (climate 'indoor', `C.me.inst`)
there is no weather and no scatter.

## Blender models (roles 15, 16)

Same rules as the holiday packs (`docs/HOLIDAY_PACKS.md` "Blender models"): headless `bpy` (`python3 script.py -- out`),
`assets/food-src/lib.py` kit (don't edit it), Z-up, base at z = 0, front -Y, one flat-shaded vertex-coloured mesh per
asset, `_glow` suffix for lit parts, previews in `/home/user/wip/season/previews/`. Pack with
`node assets/holiday-src/pack_holiday.js <glb> <out.js> "<header>"`, then change the merge target in the output from
`HOLIDAY_MODELS` to `SEASON_MODELS` (or write your own tiny packer copy in `assets/season-src/`). Names:

- plants (role 15), each <= 300 tris, about knee to waist high on a 2.0-tall rider: `season_pasqueflower` (spring;
  north, east), `season_desertmarigold` (spring; desert), `season_blackberry` (summer bramble; east, gulf),
  `season_pricklypear` (summer, ripe red fruit; desert, mountain), `season_pawpaw` (autumn, a small tree with fruit;
  east, gulf), `season_pinyon` (autumn, a pinyon pine with cones; desert, mountain), `season_wintergreen` (winter;
  north, east, mountain: low green leaves and red berries, poking through snow), `season_yaupon` (winter; gulf: holly
  shrub with red berries).
- scatter (role 16), each <= 120 tris, drawn instanced many times: `season_snowdrift`, `season_leafpile`,
  `season_wildflowers`, `season_puddle` (flat, reflective-looking blue-grey), `season_tumbleweed`, `season_deadgrass`.

## Budgets (role 27 measures them)

Per frame on high: weather particles <= 6,000 sprites or streaks in at most 2 draw calls (low: a third; off: none);
clouds <= 2 draw calls; scatter <= 4 draw calls and <= 15,000 triangles; plants are ordinary world objects; shader
additions are a few lines (no new texture fetches in the ground shader beyond one noise lookup); no lights added (a
flash only raises the existing sun and hemisphere light for a moment); no per-frame allocation; nothing runs per
creature per frame. Settings: Weather High / Low / Off; Off also stops weather sound but keeps season colours.

## Writing and comfort

Lightning flashes: at most one bright flash every 4 seconds, no more than 3 in 10 seconds, and never full white
(photosensitivity). Weather never blocks play: no damage from weather, no blindness; fog and dust keep at least 60 yards
of sight. Names invented, plain English, warm frontier voice. Every member lists invented names in their report.

## QA (0.72)

QA lead's sign-off, Dec 26 about 20:35 UTC, on the code as it stood after the review wave (role 30's last edits at 20:10
included). World tests run as `node tools/<test>.js <game folder>`; page tests from a folder with jsdom@24 and
@napi-rs/canvas (see tools/README.md). Every test that ships for 0.72:

| test | kind | what it covers | result |
|---|---|---|---|
| tools/seasons.js | world | the core: calendar, climates, looks, weather slots, season-only content | ALL PASS (63) |
| tools/seasons-qa.js | world | season and slot edges, a year of every slot on every outdoor map, plants, creatures, weather fish, save/load, holidays, weather perks | ALL PASS (52) |
| tools/seasonsnet.js | world | server and page agree on the weather, instances clear, snapshot cost, load | ALL PASS |
| tools/weatherplay.js | world | weather auras and perks, nothing indoors, safe without the core | ALL PASS (28) |
| tools/weatheraudio.js | world (plain node) | rain, wind, snow hush, thunder, indoor muffling, Off, sliders | ALL PASS (53) |
| tools/seasonambience.js | world (plain node) | birds, insects, frogs, wind by season, climate and hour | ALL PASS |
| tools/seasonsui.js | page | the whole page on the real renderer through maps, seasons and weather | ALL PASS (70) |
| tools/seasonsaccessui.js | page | Weather setting, Reduce flashing and flash caps, minimap badge, calendar line, title screen, outdoor instances, sound under the sliders | ALL PASS (82; 7 runs in a row) |
| tools/seasonsgfxui.js | page | season patches in the ground, vegetation and three tree shaders, easing, palette, indoors, wetness | ALL PASS (59) |
| tools/weatherskyui.js | page | sky, sun, hemisphere and fog per weather, sight floor, flash caps | ALL PASS (47) |
| tools/weathercloudsui.js | page | cloud dome per weather, High/Low/Off, indoors, night | ALL PASS (31) |
| tools/weathervfxui.js | page | rain, snow, dust particles: one mesh, one call, counts, Off, reuse | ALL PASS (32) |
| tools/weatherstrikeui.js | page | bolts and flash caps, rain rings on water, dust gusts | ALL PASS (39) |
| tools/seasonscatterui.js | page | ground scatter placement, roads, budgets, refresh, indoors | ALL PASS (34) |
| tools/seasoncontentui.js | page | season plant meshes, hidden out of season, night wisps | ALL PASS (25) |
| tools/seasonsintegui.js | page | every module under the glue: budgets, flash comfort, indoors, allocation (with --expose-gc) | ALL PASS (35) |
| tools/shadercheck.js | page | every shader the page builds compiled and linked as GLSL ES 3.00 | ALL PASS: 771 programs, 322 of them 0.72 |
| tools/seasonsperf.js | page | the budgets above | ALL PASS, 2 WARN |

The older page tests (39 of them) all pass beside these (48 of 48 in the page run); the world suite was run by role 29
(51 ALL PASS).

**Budgets measured** (tools/seasonsperf.js in jsdom, Minneapolis winter, the Hudson autumn, New Orleans summer, the Reach
spring, the Toughnut Deep; every weather kind at High, Low and Off): weather particles at most 6,000 on High, 2,000 on Low,
0 on Off, in at most 2 draw calls; clouds 1 call (0 on Off); scatter at most 4 calls and 15,000 triangles (none on the
Low graphics preset); all 0.72 objects together at most 7-8 calls and 27,306 triangles (allowed 9); no shadows cast, no
lights added; nothing drawn in a dungeon. CPU: worst median 0.92 ms a frame on High (a storm by the Minneapolis river,
mostly the rain-ring grid), 99% of frames under 3.5 ms; scatter refresh frames 1.0-2.6 ms; weather changes 1.5-2.3 ms,
Weather setting changes under 0.5 ms, map changes about 2 ms (inside the 4 ms budget, 8 ms on arrival); the first storm
or dust of a session 1.6-9 ms once (it builds the meshes).
No THREE objects or typed arrays made per frame; about 5 KB of young garbage a frame from 0.72 files in jsdom. Shaders: no
new texture fetch in the ground (16 before and after), one or two value noises behind one uniform test; Low preset ground
with full snow +21 to +29% on Mesa's software renderer at 1080p; rain/snow/dust quads at most 0.29 screens of blended
fill, dust gust puffs at most 0.88. Lightning: at least 4.0 s between flashes, never more than 3 in 10 s, peak strength
0.72-0.75 (cap 0.9), 0.35 of that with Reduce flashing.

**Warnings left open** (not blocking; details in the QA notes): a few isolated frames a run over 4 ms in Minneapolis and
the Hudson, during a scatter refresh or a rain-ring grid rebuild, most of the time spent in older ground-height code; the
rain-ring grid is the largest steady cost when riding in rain by water (about 0.5 ms a frame; halving its time slice to
0.3 ms cut the worst median to 0.65 ms in a trial).

**Not verified**: no real browser has run 0.72; no real GPU has compiled or drawn it (glslang and Mesa llvmpipe only, not
ANGLE or a driver); every frame time is from jsdom on a shared machine; nobody has heard the weather sound or the season
ambience, or judged how the seasons, clouds, rain and lightning look and feel.

**The owner's F3 check** (F3 shows FPS, frame ms, draw calls, triangles and pixel ratio; 60 FPS at least in every step):
1. Minneapolis (winter on the real calendar): note FPS, ms, calls, tris with Weather High, then Low, then Off (Settings,
   Video). High to Off should drop about 5-7 calls and up to about 14,000 triangles (about 27,000 in a storm). At least
   60 FPS on High; the pixel ratio must not fall.
2. In a storm or heavy cloud on High, look straight up so the sky fills the screen (the cloud shader is heaviest there).
3. The Reach in a dust storm on High: let a gust roll over the camera; watch for a dip.
4. Ride fast across open ground in snow (Minneapolis) or autumn leaves (the Hudson) for 30 s: no hitch every 25 yards.
   In Chrome's Performance panel, no long task in season-scatter.js.
5. The first rain, storm or dust of a session, and switching Weather High and Low: a one-time hitch is the shader
   compile; note how long.
6. Lightning in a storm: no stutter on a bolt; flashes comfortable (try Reduce flashing too).
7. Rain by the river in Minneapolis or the Hudson canal: rings on the water, no stutter while moving.
8. Step into a dungeon: calls and triangles go back to the no-weather numbers.
9. The Low graphics preset: no scatter, FPS steady.
10. If possible, repeat 1-4 on a laptop with integrated graphics (the GPU costs above are estimates).

## Final changes after review (producer)

- Long auras (over 10 s) are sent in whole seconds (`shared/host.js`), so a ticking aura such as Rain on the Water or a
  holiday cheer no longer resends every rider in every snapshot (rain traffic for riders standing still was about 8x).
- The page sets its clock from the server's `joined` message (`D.clockOff`, `D.now` in `shared/worldevents.js`).
- Birch and tamarack use a `goldleaf` tree material: green in spring and summer, their own gold in autumn, bare in winter.
- Weather meshes and shaders are built and compiled on the first outdoor tick (`G.weatherPrewarm`), so the first rain
  doesn't hitch. Weather sound is muffled inside town buildings. Rain-ring grid builds are capped at 0.3 ms a frame.
- Settings: Reduce flashing (`G.weatherFlashScale` 0.35, LS `sundown.wxflash`), next to Weather High / Low / Off.

## Invented names (0.72), for the owner to correct

- Fish: Thunderhead Flathead, Foglight Pickerel, and "silver trout" (a millmen's nickname for the Mountain Whitefish).
  The other 12 are real species: Alewife, White Bass, Razorback Sucker, Spotted Gar, Freshwater Drum, Bluefish,
  Bull Red Drum, Silver Eel, Mountain Whitefish, Burbot, Atlantic Tomcod, Speckled Trout.
- Plants (gather nodes): Pasqueflower, Desert Marigold in Bloom, Blackberry Bramble, Prickly Pear with Ripe Tunas,
  Pawpaw Tree in Fruit, Pinyon Pine, Wintergreen, Yaupon with Berries, Christmas Cholla.
- Materials: Pasqueflower Blossoms, Marigold Blossoms, Ripe Blackberries, Prickly Pear Tunas, Ripe Pawpaws, Pinyon Nuts,
  Wintergreen Leaves, Berried Yaupon Sprigs, Christmas Cholla Fruit. Dishes: Pawpaw Bread, Wintergreen Tea.
- Creatures: Snowcoat Lobo, Winter Ermine, Wintering Sandhill Crane, Velvet-Horn Jackalope, Spring Peeper (real name),
  Lightning Bug Swarm, Heat-Shimmer Horned Lizard, The Thunderhead Snallygaster, Bugling Bull Elk, Weeping Squonk,
  Wandering Tarantula. The squonk and snallygaster are settlers' tall tales (Pennsylvania), not Native sacred figures.
- Weather perks (auras): Rain on the Water, Rain-Fresh Ground, Warm by the Fire.
- Climate labels: Desert, Gulf Coast, Eastern, Northern, High Country, Indoors. Weather: Clear, Cloudy, Rain,
  Thunderstorm, Snow, Fog, Dust Storm.
