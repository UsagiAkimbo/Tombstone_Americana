# Preview of the 0.54 corruption in Cycles (an approximation of js/beasts.js's shader for the docs and previews):
# the coat goes ashen, veins of the region's colour crawl through it from 3D noise in object space, and the eyes
# (tint mask exactly 3/255) blaze. Writes a corrupted copy of the .blend for render_beasts.py.
# python3 -c "import sys;sys.argv=['b','--',BLEND,OUT_BLEND,'ff7a2a'];exec(open('corrupt_preview.py').read())"
import bpy, sys
args = sys.argv[sys.argv.index('--') + 1:]
BLEND, OUTB, HEX = args[0], args[1], args[2]
bpy.ops.wm.open_mainfile(filepath=BLEND)
col = tuple(int(HEX[i:i + 2], 16) / 255 for i in (0, 2, 4)) + (1.0,)
lin = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
col = tuple(lin(c) for c in col[:3]) + (1.0,)
for m in bpy.data.materials:
    if not m.use_nodes: continue
    nt = m.node_tree; N, Lk = nt.nodes, nt.links
    bsdf = N.get('Principled BSDF'); vc = [n for n in N if n.type == 'VERTEX_COLOR']
    if not bsdf or not vc: continue
    vc = vc[0]
    hsv = N.new('ShaderNodeHueSaturation'); hsv.inputs['Saturation'].default_value = 0.3; hsv.inputs['Value'].default_value = 0.6
    Lk.new(vc.outputs['Color'], hsv.inputs['Color']); Lk.new(hsv.outputs['Color'], bsdf.inputs['Base Color'])
    tc = N.new('ShaderNodeTexCoord'); nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 6.5; nz.inputs['Detail'].default_value = 1.0
    Lk.new(tc.outputs['Object'], nz.inputs['Vector'])
    sub = N.new('ShaderNodeMath'); sub.operation = 'SUBTRACT'; sub.inputs[1].default_value = 0.5; Lk.new(nz.outputs['Fac'], sub.inputs[0])
    ab = N.new('ShaderNodeMath'); ab.operation = 'ABSOLUTE'; Lk.new(sub.outputs[0], ab.inputs[0])
    vein = N.new('ShaderNodeMath'); vein.operation = 'LESS_THAN'; vein.inputs[1].default_value = 0.03; Lk.new(ab.outputs[0], vein.inputs[0])
    eg = N.new('ShaderNodeMath'); eg.operation = 'GREATER_THAN'; eg.inputs[1].default_value = 0.006; Lk.new(vc.outputs['Alpha'], eg.inputs[0])
    el = N.new('ShaderNodeMath'); el.operation = 'LESS_THAN'; el.inputs[1].default_value = 0.016; Lk.new(vc.outputs['Alpha'], el.inputs[0])
    eye = N.new('ShaderNodeMath'); eye.operation = 'MULTIPLY'; Lk.new(eg.outputs[0], eye.inputs[0]); Lk.new(el.outputs[0], eye.inputs[1])
    eye3 = N.new('ShaderNodeMath'); eye3.operation = 'MULTIPLY'; eye3.inputs[1].default_value = 4.0; Lk.new(eye.outputs[0], eye3.inputs[0])
    tot = N.new('ShaderNodeMath'); tot.operation = 'ADD'; Lk.new(vein.outputs[0], tot.inputs[0]); Lk.new(eye3.outputs[0], tot.inputs[1])
    bsdf.inputs['Emission Color'].default_value = col
    Lk.new(tot.outputs[0], bsdf.inputs['Emission Strength'])
bpy.ops.wm.save_as_mainfile(filepath=OUTB)
print('CORRUPTED', OUTB)
