"""A cover with the main names big in the middle, in the OLD kit (nothing given away). Used for PSG 2020.
  python3 cover_stars.py psg20 "PSG 2020" out.jpg     STARS: label in the mask, head x in the mask, where the head goes, top y, size, brightness"""
import sys, cv2, numpy as np
from PIL import Image, ImageDraw, ImageFilter
D = '/home/user/Tierlist/docs/marketing/videos/'; sys.path[:0] = [D + 'v70-united-2021-where-now', '/home/user/Tierlist/docs/marketing/statics']
import kit2; from kitswap import fit_font, GOLD
B = '/home/user/Tierlist/.recordings/wn50/'; W, H = 1080, 1920
STARS = {'psg20': [(4, 610, 548, 590, 2.3, .72), (10, 1306, 838, 610, 2.75, 1.), (1, 367, 246, 650, 2.75, 1.)]}
WIPE = {'psg20': {1: [(428, 470, 500, 494)], 10: [(900, 300, 1196, 1100), (1190, 483, 1258, 530)]}}   # bits of other men in a cut-out (mask x0, y0, x1, y1)
POLY = {'psg20': {4: [(480, 545), (528, 516), (556, 496), (582, 486), (582, 415), (480, 415)]}}   # the arm behind his shoulder
k, title, out = sys.argv[1:4]; M = Image.open(B + f'master/{k}.png').convert('RGB'); lab = np.load(B + f'comp/{k}.npz')['lab']; r = M.width / lab.shape[1]; ry = M.height / lab.shape[0]
bw = round(M.width * H / M.height); bg = M.resize((bw, H)).filter(ImageFilter.GaussianBlur(26)); x = int(bw * .62) - W // 2; im = bg.crop((x, 0, x + W, H)); im = Image.fromarray((np.array(im) * np.linspace(.30, .62, H)[:, None, None]).astype(np.uint8)).convert('RGBA')
for l, hx, tx, ty, s, br in STARS[k]:
    m = (lab == l).astype(np.uint8)
    for q in WIPE.get(k, {}).get(l, []): m[q[1]:q[3], q[0]:q[2]] = 0
    if l in POLY.get(k, {}): cv2.fillPoly(m, [np.int32(POLY[k][l])], 0)
    n, c, st, _ = cv2.connectedComponentsWithStats(m); keep = [i for i in range(1, n) if st[i, 4] > 400]; m = np.isin(c, keep).astype(np.float32); y, xx = np.where(m > 0); x0, x1, y0, y1 = xx.min(), xx.max() + 1, y.min(), y.max() + 1
    p = M.crop((int(x0 * r), int(y0 * ry), int(x1 * r), int(y1 * ry))); a = cv2.GaussianBlur(cv2.resize(m[y0:y1, x0:x1], p.size, interpolation=cv2.INTER_CUBIC), (0, 0), 2.2); a = np.clip((a - .5) / .3, 0, 1)
    q = np.array(p).astype(int); edge = cv2.erode((a > .5).astype(np.uint8), np.ones((3, 3)), iterations=9) == 0; bad = edge & (q[..., 1] > np.maximum(q[..., 0], q[..., 2]) + 6); hd = np.arange(q.shape[0])[:, None] < 130 * p.size[1] / (y1 - y0) * .42; bad |= edge & hd & (q[..., 2] > q[..., 0] + 14)   # and the blue seats round the hair
    a[cv2.dilate(bad.astype(np.uint8), np.ones((5, 5))) > 0] = 0   # grass on the edges
    a = cv2.GaussianBlur(cv2.morphologyEx(a.astype(np.float32), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))), (0, 0), 1.6)
    if l == 10: a[:, :] *= np.clip(((np.arange(a.shape[0])[:, None] - 6) - ((np.arange(a.shape[1])[None] - (1321 - x0) * r) / 74.) ** 2 * 26) / 4, 0, 1)   # round the top of his head
    p = Image.fromarray((np.array(p) * br).astype(np.uint8)); p.putalpha(Image.fromarray((a * 255).astype(np.uint8))); p = p.resize((round((x1 - x0) * s), round((y1 - y0) * s)), Image.LANCZOS); pos = (round(tx - (hx - x0) * s), ty)
    sh = Image.new('RGBA', (W, H)); sh.paste((0, 0, 0, 210), pos, p.getchannel('A')); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(24))); L = Image.new('RGBA', (W, H)); L.paste(p, pos, p); im.alpha_composite(L)
g = Image.new('RGBA', (W, H), (6, 8, 14, 255)); g.putalpha(Image.fromarray((np.clip((np.arange(H) - 1330) / 330, 0, .97)[:, None] * np.ones((1, W)) * 255).astype(np.uint8))); im.alpha_composite(g)
L = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(L); y = 296
for tx, fill, s in ((title.upper(), (255,) * 4, 150), ('WHERE ARE THEY NOW?', GOLD + (255,), 100)):
    f = fit_font(d, tx, s, W - 90); d.text((W / 2, y), tx, font=f, fill=fill, anchor='ma', stroke_width=8, stroke_fill=(10, 10, 14, 255)); y += int(f.size * 1.06)
sh = Image.new('RGBA', (W, H)); sh.putalpha(L.split()[3]); im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14)), (0, 8)); im.alpha_composite(L); kit2.brand_big(im, cx=W // 2, y=1600, icon=92, size=52)
im.convert('RGB').save(out, quality=94)
