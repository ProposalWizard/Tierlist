"""The cover: the fan big in the middle, squeezed between the two tables. python3 cover.py <still on green> <out.jpg>"""
import sys, cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
R = '/home/user/Tierlist/.recordings/runnerkao/'
f = cv2.imread(sys.argv[1]).astype(np.float32); b, g, r = f[..., 0], f[..., 1], f[..., 2]
ex = g - np.maximum(b, r); bg = np.median(ex[:60]); a = 1 - np.clip((ex - .10 * bg) / (.5 * bg), 0, 1); a[a < .1] = 0
c, lab, st, _ = cv2.connectedComponentsWithStats((a > .5).astype(np.uint8)); a *= cv2.dilate((lab == 1 + np.argmax(st[1:, 4])).astype(np.uint8), np.ones((9, 9)))
f[..., 1] = np.minimum(g, np.maximum(b, r) + 2); man = Image.fromarray(np.dstack([f[..., ::-1], cv2.GaussianBlur(a, (3, 3), 0) * 255]).clip(0, 255).astype(np.uint8)); man = man.crop(man.getbbox())
W, H = 1080, 1920; im = Image.new('RGB', (W, H), (8, 8, 10))
yy, xx = np.mgrid[0:H, 0:W]; gl = np.exp(-(((xx - 540) / 620) ** 2 + ((yy - 900) / 430) ** 2)); im = Image.fromarray((np.array(im) + gl[..., None] * np.array([150, 14, 18])).clip(0, 255).astype(np.uint8))
def tab(p, box, ang, xy):
    t = Image.open(R + p).convert('RGBA').crop(box); t = t.resize((1200, int(t.height * 1200 / t.width)), Image.LANCZOS).rotate(ang, expand=True, resample=Image.BICUBIC)
    s = Image.new('RGBA', im.size); s.paste(t, xy, t); im.paste(s, (0, 0), s)
pl = Image.open(R + 'pl.png'); tab('pl.png', (0, pl.height - 392, 984, pl.height), -4, (-60, 60)); tab('ch.png', (0, 0, 984, 540), 4, (-60, 1330))
m = man.resize((int(man.width * 1130 / man.height), 1130), Image.LANCZOS); m = m.crop((0, 0, m.width, 1000)); x = 540 - m.width // 2
sh = Image.new('RGBA', im.size); sh.paste((0, 0, 0, 200), (x, 440), m.getchannel('A')); sh = sh.filter(ImageFilter.GaussianBlur(26)); im.paste(sh, (0, 0), sh); im.paste(m, (x, 440), m)
d = ImageDraw.Draw(im); F = lambda s: ImageFont.truetype('/home/user/Tierlist/.recordings/fonts/Anton-Regular.ttf', s)
y0 = 1190; grad = Image.new('L', (1, 520)); [grad.putpixel((0, i), int(235 * min(1, i / 170) * min(1, (520 - i) / 120))) for i in range(520)]
im.paste((8, 8, 10), (0, y0 - 60), grad.resize((W, 520)))
d.text((540, y0 + 130), 'THE REAL', font=F(130), fill='white', anchor='mm'); d.text((540, y0 + 320), 'DOOMSDAY', font=F(226), fill=(255, 212, 38), anchor='mm')
im.save(sys.argv[2], quality=94)
