# Art bible and studio plan (0.73, "the model rework")

## The owner's brief
Upgrade ALL the models. Weird West, spaghetti western, extra pulp. Characters and NPCs brought toward World of
Warcraft character design (as inspiration only; every design is our own). Adult men: good looking, broad shoulders,
barrel chest, V-shaped build. Adult women: large bust, big hips and rear. Faces much more attractive, with new face
materials. Show before and after.

## Hard rules
- The exaggerated proportions are for ADULTS ONLY. Children (newsboys, drummer and bugler, stock boy, any boy or girl) use a
  separate child body with ordinary child proportions, ordinary clothes, no facial hair, no make-up.
- Everyone stays clothed. No bare chests or torsos; necklines stay period work-wear or saloon dress, not revealing.
- Every heritage gets equal care: faces, hair and skin painting must look good on all 16 skin tones.
- Original designs. Never copy a Blizzard model, texture, name or emblem.

## The look
- Pulp magazine cover, 1870s-90s invented America: big silhouettes, strong jaws, sharp cheekbones, confident eyes;
  dime-novel drama. Sun-baked warm light against cool violet shadow. Spaghetti western grit: dust, sweat, leather,
  stitching, tarnished brass, long coats that move.
- Weird: the Black Noon (a sun gone black), the Red Widow (red body, black hourglass), the Manitou's blight (spirit
  veins), galvanic contraptions (brass, copper coil, blue spark), haints, hexes, bone and silk.
- Heroic scale and chunky readable shapes (riders are about 2.3 units). Silhouette first, then big value groups, then
  detail. Hand-painted colour: gradients, edge highlights, painted occlusion. No photo textures.

## Technical contract
- three.js r158, no build step. The same pipeline as now: Blender 5.1 scripts in `assets/*-src/`, packed by the
  `pack_*.js` (or `.py`) scripts into `js/`. Change the SOURCE script and rebuild; never hand-edit packed data.
  Blender: `"/c/Program Files/Blender Foundation/Blender 5.1/blender.exe" -b --factory-startup --python <script> -- <args>`
- Keep every existing name, part name, bone name, clip name, UV region and public function, unless this file or your
  brief says otherwise. Saves, looks (`shared/look.js`) and tests depend on them.
- Frame rate comes first (the owner wants 60 FPS). One draw call per person and per beast. Triangle budgets: dressed
  adult 9,000; child 6,000; beast LOD0 up to 2x today's, distant LODs about as today; scenery and props up to 1.6x
  today's per map. No new lights. Packed files should not grow more than 2x.
- Review with the game's own renderer: `node tools/studio-render.js shots.json out.png [--root dir] [--cell WxH]`
  (see its header; NODE_PATH must point at a folder with playwright-core). The untouched original game for "before"
  shots is in the scratchpad `before/` folder.

## The studio
Producer and Art Director: the thread's lead agent (owns this file, git, integration, `index.html`, `README.md`).
Departments, each file owned by exactly one person at a time:
- Characters: character modeler (`assets/human-src/build_human.py`, `js/human/human_*.js`), face and materials artist
  (`js/human-paint.js`), gear artist (`build_gear.py`), casting and wardrobe (NPC data).
- Creatures: quadrupeds (`build_beasts.py`, `species.py`, wolf), critters (`build_critters.py`), spirits and code-built
  creatures, mounts.
- World: town buildings, trees and plants, holiday sets, food and fishing props, regional scenery.
- Review: a lead per department (looks at renders, fixes or sends back), and QA (all `tools/*.js` tests, budgets).
Gate: nothing is done until its author has looked at renders of it, and a lead has looked again.

## Known before this work (test baseline on the original commit)
`tools/` scripts take the game folder as an ABSOLUTE path. These already failed: beta.js (1 check), beta2.js (2),
phxui.js (exit 1), seasonsintegui.js (1), seasonsperf.js (crash), shadercheck.js (1), weathercloudsui.js (1).
