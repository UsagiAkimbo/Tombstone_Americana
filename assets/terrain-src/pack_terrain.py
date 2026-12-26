# Packs region ground textures (region_terrain.py output) into js/terrain/<name>.js, one small script per texture, so the
# page loads a texture only when a region that uses it is built (script tags work from a file:// page too).
import base64, os, sys
SRC = os.environ.get('TERR_OUT', '/home/user/blend/out/terrain'); DST = sys.argv[1]
names = sys.argv[2:]
os.makedirs(DST, exist_ok=True)
for n in names:
    b = base64.b64encode(open(os.path.join(SRC, n + '.jpg'), 'rb').read()).decode()
    open(os.path.join(DST, n + '.js'), 'w').write('(window.TERRAIN_TEX = window.TERRAIN_TEX || {}).' + n + ' = "data:image/jpeg;base64,' + b + '";\n')
    print(n, len(b))
