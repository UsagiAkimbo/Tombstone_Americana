# Packs make_trees.py's JSON into js/tree-models.js: per species and level of detail, base64 typed arrays
# (positions Int16 in centimetres, colours and leaf values Uint8, indices Uint16).
import base64, json, struct, sys
src, dst = sys.argv[1], sys.argv[2]
D = json.load(open(src)); out = {}
b64 = lambda fmt, vals: base64.b64encode(struct.pack('<%d%s' % (len(vals), fmt), *vals)).decode()
for name, lods in D.items():
    out[name] = {}
    for k, d in lods.items():
        p = [int(round(v * 100)) for xyz in d['v'] for v in xyz]
        c = [max(0, min(255, int(round(v * 255)))) for rgb in d['c'] for v in rgb]
        l = [int(round(v * 255)) for v in d['l']]
        i = [v for f in d['f'] for v in f]
        assert max(i) < 65536 and max(abs(v) for v in p) < 32767
        out[name][k] = {'p': b64('h', p), 'c': b64('B', c), 'l': b64('B', l), 'i': b64('H', i)}
open(dst, 'w').write('// Sundown Reach tree models (0.51), made in Blender by assets/tree-src/make_trees.py and packed by pack_trees.py.\n'
  '// Per species: l0 (near) and l1 (far); p positions in cm (Int16), c colours and l leaf values (Uint8), i triangle indices (Uint16).\n'
  'window.TREE_MODELS = ' + json.dumps(out, separators=(',', ':')) + ';\n')
print(dst, sum(len(json.dumps(v)) for v in out.values()))
