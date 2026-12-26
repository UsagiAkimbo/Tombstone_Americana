# Refresh the atlas map inside js/icons.js after paint_icons.py: replaces the `const I = {...}` line only.
import json, re, sys
J = json.load(open(sys.argv[1])); p = sys.argv[2]; s = open(p).read()
line = 'const I = { cols: %d, rows: %d, map: %s };' % (J['cols'], J['rows'], json.dumps(J['map'], separators=(',', ':')))
s2 = re.sub(r'const I = \{ cols: \d+, rows: \d+, map: \{.*?\} \};', lambda m: line, s, count=1, flags=re.S)
assert s2 != s or line in s, 'map line not found'
open(p, 'w').write(s2); print('updated', len(J['map']), 'icons')
