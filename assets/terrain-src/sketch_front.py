# Layout sketches of the 0.23 front end (not screenshots): real icons and colours, terrain preview as a stand-in backdrop.
import json
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W, H = 1280, 720
F = lambda s, b=False: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerif%s.ttf' % ('-Bold' if b else ''), s)
S = lambda s: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', s)
J = json.load(open('out/icons/icons.json')); AT = Image.open('out/icons/icons.jpg')
def icon(k, n): j = J['map'][k]; return AT.crop(((j % 16) * 80, (j // 16) * 80, (j % 16) * 80 + 80, (j // 16) * 80 + 80)).resize((n, n), Image.LANCZOS)
def bg(dark=0.75):
    im = Image.open('out/tshots/t1_street.jpg').convert('RGB').resize((W, H))
    return Image.blend(im, Image.new('RGB', (W, H), (20, 8, 2)), 0.38)
def panel(d, box, r=8): d.rounded_rectangle(box, r, fill=(22, 13, 6, 228), outline=(138, 106, 58), width=2)
def btn(d, box, t, big=False):
    d.rounded_rectangle(box, 6, fill=(110, 58, 20) if big else (78, 44, 16), outline=(255, 207, 122) if big else (200, 154, 82), width=2)
    f = F(22 if big else 15, True); tw = d.textlength(t, font=f); d.text(((box[0] + box[2] - tw) / 2, (box[1] + box[3]) / 2 - (13 if big else 9)), t, fill=(255, 230, 176), font=f)
def person(d, cx, cy, coat, hat):
    d.rectangle((cx - 20, cy + 40, cx - 6, cy + 110), fill=(58, 48, 40)); d.rectangle((cx + 6, cy + 40, cx + 20, cy + 110), fill=(58, 48, 40))
    d.rectangle((cx - 26, cy - 20, cx + 26, cy + 50), fill=coat); d.rectangle((cx - 40, cy - 16, cx - 28, cy + 36), fill=coat); d.rectangle((cx + 28, cy - 16, cx + 40, cy + 36), fill=coat)
    d.ellipse((cx - 16, cy - 56, cx + 16, cy - 20), fill=(200, 150, 110)); d.rectangle((cx - 30, cy - 60, cx + 30, cy - 54), fill=hat); d.rectangle((cx - 14, cy - 80, cx + 14, cy - 58), fill=hat)
    d.polygon([(cx - 10, cy + 6), (cx - 4, cy - 2), (cx + 2, cy + 6), (cx - 4, cy + 14)], fill=(232, 200, 96))
def note(d, t): d.text((12, H - 22), t, fill=(200, 180, 140), font=S(12))
# ---- start screen ----
im = bg(0.8).convert('RGBA'); d = ImageDraw.Draw(im, 'RGBA')
cx, cy = W // 2, 230
for k, r in enumerate(range(118, 0, -2)):
    t = k / 59; col = (255, int(226 - 130 * t), int(122 - 90 * t), 255)
d.pieslice((cx - 118, cy - 118, cx + 118, cy + 118), 180, 360, fill=(255, 168, 70))
d.pieslice((cx - 118, cy - 118, cx + 118, cy + 118), 180, 360, fill=None)
for y0, h in ((cy - 48, 6), (cy - 30, 8), (cy - 12, 10)): d.rectangle((cx - 120, y0, cx + 120, y0 + h), fill=(40, 16, 6))
d.polygon([(cx - 290, cy), (cx - 200, cy - 20), (cx - 160, cy - 10), (cx - 100, cy - 34), (cx - 40, cy - 16), (cx + 40, cy - 26), (cx + 110, cy - 12), (cx + 160, cy - 30), (cx + 220, cy - 10), (cx + 290, cy)], fill=(42, 18, 10))
d.rectangle((cx - 290, cy - 1, cx + 290, cy + 2), fill=(255, 180, 90))
f = F(78, True); t = 'SUNDOWN'; tw = d.textlength(t, font=f); d.text((cx - tw / 2, cy + 6), t, fill=(255, 200, 100), font=f, stroke_width=4, stroke_fill=(58, 22, 6))
f = F(28, True); t = '—  R E A C H  —'; tw = d.textlength(t, font=f); d.text((cx - tw / 2, cy + 96), t, fill=(244, 220, 160), font=f, stroke_width=3, stroke_fill=(58, 22, 6))
f = F(17); t = "The dead don't stay buried out here. Somebody has to ride."; tw = d.textlength(t, font=f); d.text((cx - tw / 2, cy + 140), t, fill=(242, 220, 176), font=f)
for i, (t, big) in enumerate([('Ride Out', True), ('Realm: Hired Guns (solo)', False), ('Settings', False), ('Credits', False)]):
    y = 420 + i * 54 + (0 if i == 0 else 10); btn(d, (cx - 150, y, cx + 150, y + (50 if big else 40)), t, big)
d.text((14, H - 44), 'v0.23', fill=(216, 196, 154), font=S(13)); t = 'Press Enter to ride out'; d.text((cx - d.textlength(t, font=S(13)) / 2, H - 44), t, fill=(216, 196, 154), font=S(13))
t = 'An original weird-west tale'; d.text((W - 14 - d.textlength(t, font=S(13)), H - 44), t, fill=(216, 196, 154), font=S(13))
note(d, 'Layout sketch. In the game the live town of Saltlick at sundown slowly turns behind the logo.')
im.convert('RGB').save('/mnt/project-files/weird-west-mmo/front-previews/1_start.jpg', quality=88)
# ---- rider select ----
im = bg(0.9).convert('RGBA'); d = ImageDraw.Draw(im, 'RGBA')
btn(d, (12, 12, 110, 44), '◀ Back'); panel(d, (420, 12, 860, 46), 6); d.text((436, 20), 'Realm: Hired Guns (solo)', fill=(255, 224, 160), font=S(15)); btn(d, (730, 16, 852, 42), 'Change Realm')
btn(d, (W - 112, 12, W - 12, 44), 'Settings')
panel(d, (W - 340, 58, W - 12, H - 30)); d.text((W - 326, 68), 'Riders', fill=(255, 216, 150), font=F(20, True)); d.text((W - 248, 74), '3 / 6', fill=(190, 180, 160), font=S(13))
riders = [('Oldtimer', 'warden', 'Level 9 Lawman Warden', 'Cinder Gap, Brimstone Basin', (150, 150, 160)), ('Della', 'gunslinger', 'Level 6 Outlaw Gunslinger', 'Saltlick, the Reach', (220, 170, 90)), ('Prudie', 'lamplighter', 'Level 2 Administrator Lamplighter', 'Saltlick, the Reach', (120, 170, 255))]
for i, (n, c, l, z, col) in enumerate(riders):
    y = 104 + i * 66; d.rounded_rectangle((W - 326, y, W - 26, y + 58), 6, fill=(110, 58, 16, 190) if i == 0 else (0, 0, 0, 110), outline=(255, 207, 122) if i == 0 else (74, 58, 36), width=2)
    im.paste(icon('c_' + c, 42), (W - 318, y + 8)); d.text((W - 268, y + 4), n, fill=col, font=F(16, True)); d.text((W - 268, y + 24), l, fill=(224, 208, 176), font=S(12)); d.text((W - 268, y + 40), z, fill=(168, 152, 120), font=S(11))
btn(d, (W - 326, H - 110, W - 26, H - 74), 'Create New Rider'); btn(d, (W - 326, H - 66, W - 26, H - 40), 'Delete Rider')
person(d, 470, 330, (106, 90, 72), (138, 138, 144))
f = F(38, True); t = 'Oldtimer'; d.text((470 - d.textlength(t, font=f) / 2, 520), t, fill=(255, 240, 200), font=f, stroke_width=3, stroke_fill=(58, 22, 6))
t = 'Level 9 Lawman Warden'; d.text((470 - d.textlength(t, font=S(16)) / 2, 566), t, fill=(240, 220, 176), font=S(16))
btn(d, (330, 610, 610, 664), 'Enter the Reach', True)
note(d, 'Layout sketch. In the game the chosen rider stands by the chuckwagon cookfire, lit by the low sun; drag to turn them.')
im.convert('RGB').save('/mnt/project-files/weird-west-mmo/front-previews/2_select.jpg', quality=88)
# ---- create ----
im = bg(0.9).convert('RGBA'); d = ImageDraw.Draw(im, 'RGBA')
t = 'A New Rider'; d.text((W / 2 - d.textlength(t, font=F(24, True)) / 2, 14), t, fill=(255, 224, 160), font=F(24, True))
panel(d, (12, 58, 300, H - 30)); panel(d, (W - 300, 58, W - 12, H - 30))
d.text((26, 66), 'PERSONAGE', fill=(203, 184, 143), font=S(13)); d.text((W - 286, 66), 'CALLING', fill=(203, 184, 143), font=S(13))
races = [('cityslicker', 'City Slicker'), ('administrator', 'Administrator'), ('settler', 'Settler'), ('frontiersman', 'Frontiersman'), ('outlaw', 'Outlaw'), ('lawman', 'Lawman')]
for i, (k, n) in enumerate(races):
    y = 88 + i * 40; on = k == 'lawman'; d.rounded_rectangle((24, y, 288, y + 34), 5, fill=(90, 50, 15, 200) if on else (0, 0, 0, 100), outline=(255, 207, 122) if on else (74, 58, 36), width=2)
    im.paste(icon('r_' + k, 28), (29, y + 3)); d.text((64, y + 7), n, fill=(232, 214, 170), font=F(15, True))
d.text((26, 340), 'Lawman', fill=(255, 230, 180), font=F(15, True))
for j, ln in enumerate(['A tin star and a long memory. Stands', 'in the street when everyone else is', 'behind the windows.', '', '+6% armor, +2% health.', '', 'Badge of Office: stand your ground.', 'A shield absorbs damage for 10 sec.']):
    d.text((26, 364 + j * 18), ln, fill=(140, 220, 140) if ln.startswith('+') else (232, 220, 192), font=S(13))
classes = [('warden', 'Warden', 'Tank', (150, 150, 160)), ('gunslinger', 'Gunslinger', 'Damage', (220, 170, 90)), ('lamplighter', 'Lamplighter', 'Healer', (120, 170, 255)), ('hexer', 'Hexer', 'Damage', (180, 120, 230)), ('drifter', 'Drifter', 'Damage', (140, 190, 100))]
for i, (k, n, r, col) in enumerate(classes):
    y = 88 + i * 40; on = k == 'warden'; d.rounded_rectangle((W - 288, y, W - 24, y + 34), 5, fill=(90, 50, 15, 200) if on else (0, 0, 0, 100), outline=(255, 207, 122) if on else (74, 58, 36), width=2)
    im.paste(icon('c_' + k, 28), (W - 283, y + 3)); d.text((W - 248, y + 7), n, fill=col, font=F(15, True)); d.text((W - 80, y + 9), r, fill=(187, 187, 170), font=S(12))
d.text((W - 286, 300), 'Warden', fill=(150, 150, 160), font=F(15, True))
for j, ln in enumerate(['Plate, a scattergun and a shield.', 'Holds the line so the rest can work.', '', 'Starts with Buckshot Bash and', 'Iron Wall.']): d.text((W - 286, 324 + j * 18), ln, fill=(232, 220, 192), font=S(13))
person(d, W // 2, 300, (106, 90, 72), (138, 138, 144))
t = 'Drag to turn your rider'; d.text((W / 2 - d.textlength(t, font=S(12)) / 2, 520), t, fill=(216, 196, 154), font=S(12))
panel(d, (W / 2 - 170, 548, W / 2 + 170, 590), 6); d.text((W / 2 - 158, 560), 'Name', fill=(220, 200, 160), font=S(14)); d.rectangle((W / 2 - 110, 556, W / 2 + 120, 582), fill=(14, 10, 6), outline=(110, 90, 60)); d.text((W / 2 - 102, 559), 'Clem', fill=(240, 230, 210), font=S(16)); d.text((W / 2 + 130, 556), '🎲', fill=(255, 230, 176), font=S(18))
btn(d, (W / 2 - 170, 606, W / 2 - 40, 650), 'Back'); btn(d, (W / 2 - 20, 600, W / 2 + 170, 656), 'Accept', True)
note(d, 'Layout sketch. In the game the rider by the fire changes as you pick Personage and Calling.')
im.convert('RGB').save('/mnt/project-files/weird-west-mmo/front-previews/3_create.jpg', quality=88)
print('ok')
