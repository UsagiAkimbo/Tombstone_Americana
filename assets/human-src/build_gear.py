# Sundown Reach (0.60): the gear a rider wears and carries, modelled in Blender from its own mesh primitives.
# Usage: blender -b --factory-startup --python assets/human-src/build_gear.py -- OUT.json
#        node assets/human-src/pack_gear.js OUT.json js/human/gear.js
# The models are in build_weapons.py (weapons, off-hands) and build_armor.py (everything worn), on gearlib.py.
#
# Hats sit on the head bone, shoulder pieces on the upper arm, weapons in the right fist, off-hand pieces in the left
# (shields on the left forearm), holsters on the hips, spurs on the heels, bolos and medallions on the chest. Each model
# is built in the man's rest pose (Blender, -Y front); the game moves it to the woman's joints and scales it there.
# 0.73 the model rework: chunky pulp silhouettes (curled brims, conchos, octagon barrels, galvanic coils, bone and brass),
# hard edges kept by an auto-smooth angle, and painted light baked into the per-vertex shade (dark undersides and roots,
# bright lips and tips). Triangle limits per piece are checked at the end of the script.
# Every part is unwrapped into one quarter of a 64 px swatch the game paints per item: q0 the main material (felt,
# leather, steel, walnut), q1 the trim (hat band, stock, wrapping), q2 metal fittings (brass, silver or iron by the
# item's quality), q3 glass and glow (lamp glass, galvanic coils, crystals). Glowing parts carry an emissive value.
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.dont_write_bytecode = True
from gearlib import MODELS
import build_armor
import build_weapons

OUT = sys.argv[-1] if sys.argv[-1].endswith('.json') else '/tmp/gear.json'
out = {k: v.data() for k, v in MODELS.items()}
json.dump(out, open(OUT, 'w'))
print('wrote', OUT, len(out), 'models,', sum(len(v['f']) for v in out.values()), 'tris')
for k, v in out.items():
    t = [sum(p[1] for p in v['parts'] if p[3] <= n) for n in (1, 2, 3, 4)]
    print('  %-18s %4d tris  t1..t4 %d/%d/%d/%d  %s' % (k, len(v['f']), *t, v['bone']))
