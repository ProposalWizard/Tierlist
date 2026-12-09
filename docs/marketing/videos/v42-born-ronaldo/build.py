"""Picture builder. Reads shots.json, draws any missing still (art/render.js), then makes the frames
one at a time and pipes them straight into ffmpeg (no frame files on disk).

  python3 build.py render              draw every missing still
  python3 build.py seg A B out.mp4     make the picture from A s to B s (silent)
  python3 build.py frame T out.jpg     one frame, for checking
"""
import json, os, sys, math, subprocess, random
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageOps, ImageChops, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = '/home/user/Tierlist/.recordings/v42'
STILLS = OUT + '/stills'; os.makedirs(STILLS, exist_ok=True)
W, H, FPS, XF = 1920, 1080, 30, 0.4
D = json.load(open(os.path.join(HERE, 'shots.json')))
SHOTS = D['shots']


# ------------------------------------------------------------------ stills
def ui_key(ov):
    from shotlib import key
    return key('UI.' + ov['kind'], ov['o'])


def render_missing():
    jobs = []; seen = set()
    for s in SHOTS:
        b = s['bg']
        lst = (b['a'] + b['b']) if b['split'] else b['states']
        for n, o, k in lst:
            p = f'{STILLS}/{k}.jpg'
            if k not in seen and not os.path.exists(p): jobs.append({'out': p, 'scene': n, 'o': o}); seen.add(k)
        for ov in s['ovs']:
            k = ui_key(ov); p = f'{STILLS}/u{k}.png'
            if k not in seen and not os.path.exists(p): jobs.append({'out': p, 'scene': ov['kind'], 'o': ov['o'], 'ui': True}); seen.add(k)
    if not jobs: print('nothing to draw'); return
    jp = OUT + '/jobs.json'; json.dump(jobs, open(jp, 'w'))
    print('drawing', len(jobs)); subprocess.run(['node', os.path.join(HERE, 'art/render.js'), jp], check=True)


_cache = {}
def still(k):
    if k not in _cache:
        if len(_cache) > 60: _cache.clear()
        _cache[k] = Image.open(f'{STILLS}/{k}.jpg').convert('RGB')
    return _cache[k]


_ucache = {}
def sprite(ov):
    k = ui_key(ov)
    if k not in _ucache:
        if len(_ucache) > 80: _ucache.clear()
        im = Image.open(f'{STILLS}/u{k}.png').convert('RGBA')
        bb = im.getchannel('A').getbbox() or (0, 0, 1, 1)
        _ucache[k] = (im.crop(bb), bb)
    return _ucache[k]


# ------------------------------------------------------------------ colour
def grade(im, fx, t, s):
    sat = fx.get('sat', 1.0)
    if fx.get('drain') is not None:
        p = min(1, max(0, (t - s['t0']) / max(0.3, s['t1'] - s['t0'])))
        p = p * p * (3 - 2 * p)
        sat = sat + (fx['drain'] - sat) * p
    if fx.get('rise') is not None:   # colour floods back
        p = min(1, max(0, (t - s['t0']) / max(0.3, (s['t1'] - s['t0']) * 0.6)))
        sat = sat + (fx['rise'] - sat) * p
    if abs(sat - 1) > 0.01: im = ImageEnhance.Color(im).enhance(sat)
    if fx.get('tint'):
        col, a = fx['tint']; im = Image.blend(im, Image.new('RGB', im.size, col), a)
    if fx.get('sepia'):
        sp = ImageOps.colorize(im.convert('L'), '#2a1c10', '#f3e2c0', mid='#a5835a')
        im = Image.blend(im, sp, fx['sepia'])
    if fx.get('dark'): im = ImageEnhance.Brightness(im).enhance(1 - fx['dark'])
    return im


def ease(p): return p * p * (3 - 2 * p)


def frame_of(img, fr, t):
    p = (t - fr['t0']) / max(0.01, fr['t1'] - fr['t0']); p = ease(min(1, max(0, p)))
    z = fr['z'][0] + (fr['z'][1] - fr['z'][0]) * p
    cx = fr['c0'][0] + (fr['c1'][0] - fr['c0'][0]) * p; cy = fr['c0'][1] + (fr['c1'][1] - fr['c0'][1]) * p
    sw, sh = img.size; sc = sw / 1920
    cw, ch = sw / z, sh / z
    x0 = min(max(cx * sc - cw / 2, 0), sw - cw); y0 = min(max(cy * sc - ch / 2, 0), sh - ch)
    return img.resize((W, H), Image.BILINEAR, box=(x0, y0, x0 + cw, y0 + ch))


def active_frame(s, t):
    fr = s['frames'][0]
    for f in s['frames']:
        if t >= f['t0'] - 1e-6: fr = f
    return fr


def base_picture(s, t):
    b = s['bg']; fx = s['fx']; fr = active_frame(s, t)
    if b['split']:
        out = Image.new('RGB', (W, H))
        for side, lst, sep in ((0, b['a'], b['sepA']), (1, b['b'], b['sepB'])):
            im = still(lst[0][2]); f2 = dict(fr); f2['z'] = (fr['z'][0], fr['z'][1])
            pic = frame_of(im, {'z': (1.0, 1.04), 'c0': (960, 540), 'c1': (960, 540), 't0': s['t0'], 't1': s['t1']}, t)
            half = pic.crop((480, 0, 1440, 1080))
            if sep: half = grade(half, {'sepia': 0.9}, t, s)
            out.paste(half, (side * 960, 0))
        ImageDraw.Draw(out).rectangle((954, 0, 966, H), fill='#f4efe6')
        return grade(out, {k: v for k, v in fx.items() if k in ('sat', 'drain')}, t, s)
    st = b['states']
    idx = int((t - s['t0']) * b['fps']) % len(st) if len(st) > 1 else 0
    im = frame_of(still(st[idx][2]), fr, t)
    return grade(im, fx, t, s)


def overlay(im, s, t):
    for ov in s['ovs']:
        if t < ov['at'] or t >= ov['end']: continue
        spr, bb = sprite(ov); age = t - ov['at']; anim = ov['anim']
        sc, alpha, dx, dy = 1.0, 1.0, 0, 0
        if anim == 'pop':
            p = min(1, age / 0.22); sc = 0.55 + 0.55 * ease(p) - 0.1 * math.sin(min(1, age / 0.32) * math.pi) * (age > 0.15)
            sc = 0.6 + 0.4 * ease(p) + (0.08 * math.sin(p * math.pi) if p < 1 else 0); alpha = min(1, age / 0.12)
        elif anim == 'slam':
            p = min(1, age / 0.14); sc = 1.7 - 0.7 * ease(p); alpha = min(1, age / 0.06)
        elif anim == 'fade':
            alpha = min(1, age / 0.35)
        elif anim == 'chapter':
            alpha = min(1, age / 0.5)
        if ov['end'] - t < 0.2 and anim in ('fade', 'chapter'): alpha *= max(0, (ov['end'] - t) / 0.2)
        if alpha <= 0.01: continue
        sp = spr
        if abs(sc - 1) > 0.01:
            sp = spr.resize((max(1, int(spr.width * sc)), max(1, int(spr.height * sc))), Image.BILINEAR)
        if alpha < 0.99:
            a = sp.getchannel('A').point(lambda v, al=alpha: int(v * al)); sp = sp.copy(); sp.putalpha(a)
        cx = (bb[0] + bb[2]) / 2; cy = (bb[1] + bb[3]) / 2
        im.paste(sp, (int(cx - sp.width / 2 + dx), int(cy - sp.height / 2 + dy)), sp)
    return im


def shake_amount(s, t):
    a = 0
    for ov in s['ovs']:
        if ov['anim'] == 'slam' and 0.12 < t - ov['at'] < 0.42:
            a = max(a, 14 * (1 - (t - ov['at'] - 0.12) / 0.3))
    return a


def shot_at(t):
    k = 0
    for i, s in enumerate(SHOTS):
        if s['t0'] <= t: k = i
        else: break
    return k


def picture(k, t, rewind_ok=True):
    s = SHOTS[k]
    im = base_picture(s, t)
    im = overlay(im, s, t)
    a = shake_amount(s, t)
    if a > 0.5:
        r = random.Random(int(t * 1000))
        im = ImageChops.offset(im, int(r.uniform(-a, a)), int(r.uniform(-a, a)))
    fx = s['fx']
    if rewind_ok and fx.get('cut') == 'vhs' and t < s['t0'] + fx.get('vhs', 1.0):
        im = vhs(k, t)
    elif rewind_ok and fx.get('cut') == 'vhs' and t < s['t0'] + fx.get('vhs', 1.0) + 0.35:
        im = glitch(im, t, 0.5)
    return im


# ------------------------------------------------------------------ transitions
def vhs(k, t):
    s = SHOTS[k]; d = s['fx'].get('vhs', 1.0); p = (t - s['t0']) / d
    src_t = s['t0'] - 0.05 - p * min(10, s['t0'] - 0.05)   # rewind back through what we have seen, fast
    j = shot_at(max(0, src_t))
    im = picture(j, max(0, src_t), rewind_ok=False) if j != k else base_picture(s, s['t0'])
    im = glitch(im, t, 1.0)
    for ov in s['ovs']:
        if ov['kind'] == 'rew':
            spr, bb = sprite(ov); im.paste(spr, (bb[0], bb[1]), spr)
    return im


def glitch(im, t, amt):
    a = np.asarray(im).copy(); r = random.Random(int(t * 997))
    h = a.shape[0]
    for _ in range(int(10 * amt)):   # torn bands
        y = r.randrange(0, h - 40); hh = r.randrange(6, 60); sh = r.randrange(-80, 80)
        a[y:y + hh] = np.roll(a[y:y + hh], sh, axis=1)
    a[:, :, 0] = np.roll(a[:, :, 0], int(10 * amt), axis=1); a[:, :, 2] = np.roll(a[:, :, 2], -int(8 * amt), axis=1)
    y = int((t * 900) % h); a[y:y + 26] = np.clip(a[y:y + 26].astype(int) + 90, 0, 255)
    noise = np.random.default_rng(int(t * 100)).integers(-30, 30, (h // 4, a.shape[1] // 4, 1))
    noise = np.repeat(np.repeat(noise, 4, 0), 4, 1)[:h]
    a = np.clip(a.astype(np.int16) + (noise * amt).astype(np.int16), 0, 255).astype(np.uint8)
    out = Image.fromarray(a)
    return ImageEnhance.Color(out).enhance(0.6)


_shards = None
def shards():
    global _shards
    if _shards is None:
        r = random.Random(7); nx, ny = 9, 6
        pts = [[(x * W / nx + (r.uniform(-60, 60) if 0 < x < nx else 0), y * H / ny + (r.uniform(-50, 50) if 0 < y < ny else 0)) for x in range(nx + 1)] for y in range(ny + 1)]
        tri = []
        for y in range(ny):
            for x in range(nx):
                a, b, c, d = pts[y][x], pts[y][x + 1], pts[y + 1][x + 1], pts[y + 1][x]
                tri += [(a, b, c), (a, c, d)] if (x + y) % 2 else [(a, b, d), (b, c, d)]
        _shards = []
        for tr in tri:
            xs = [p[0] for p in tr]; ys = [p[1] for p in tr]
            bb = (int(min(xs)), int(min(ys)), int(max(xs)) + 1, int(max(ys)) + 1)
            m = Image.new('L', (bb[2] - bb[0], bb[3] - bb[1]), 0)
            ImageDraw.Draw(m).polygon([(x - bb[0], y - bb[1]) for x, y in tr], fill=255)
            cx, cy = sum(xs) / 3, sum(ys) / 3
            v = ((cx - W / 2) / W * r.uniform(900, 1500), (cy - H / 2) / H * r.uniform(700, 1200) - r.uniform(100, 300))
            _shards.append((bb, m, v, r.uniform(0.0, 0.12)))
    return _shards


def shatter(prev, nxt, p):
    """prev breaks into pieces that fly out, showing nxt. p 0..1 over ~0.6 s."""
    out = nxt.copy()
    if p < 0.18:   # the cracks first, on the still-whole picture
        out = prev.copy(); d = ImageDraw.Draw(out)
        for bb, m, v, dl in shards():
            pass
        r = random.Random(3)
        for i in range(14):
            a = r.uniform(0, 6.28); L = r.uniform(300, 900) * min(1, p / 0.12)
            x, y = W / 2, H / 2; pts = [(x, y)]
            for j in range(5):
                x += math.cos(a + r.uniform(-.4, .4)) * L / 5; y += math.sin(a + r.uniform(-.4, .4)) * L / 5; pts.append((x, y))
            d.line(pts, fill='#ffffff', width=4)
        if p < 0.05: out = Image.blend(out, Image.new('RGB', (W, H), '#ffffff'), 0.6)
        return out
    q = (p - 0.18) / 0.82
    for bb, m, v, dl in shards():
        qq = max(0, q - dl) / (1 - dl)
        dx, dy = v[0] * qq * 1.2, v[1] * qq + 1600 * qq * qq
        if qq >= 1: continue
        piece = prev.crop(bb)
        mm = m if qq < 0.6 else m.point(lambda a, f=(1 - (qq - 0.6) / 0.4): int(a * f))
        out.paste(piece, (int(bb[0] + dx), int(bb[1] + dy)), mm)
    return out


def final_frame(t):
    k = shot_at(t); s = SHOTS[k]
    im = picture(k, t)
    cut = s['fx'].get('cut', 'fade')
    if k > 0 and t < s['t0'] + 0.6:
        if cut == 'fade' and t < s['t0'] + XF:
            prev = picture(k - 1, t); im = Image.blend(prev, im, ease((t - s['t0']) / XF))
        elif cut == 'shatter':
            prev = picture(k - 1, s['t0'] - 0.01); im = shatter(prev, im, (t - s['t0']) / 0.6)
        elif cut == 'black' and t < s['t0'] + 0.5:
            im = Image.blend(Image.new('RGB', (W, H)), im, ease((t - s['t0']) / 0.5))
    # cuts inside a shot (re-framed pictures) get a short 0.2 s dissolve
    for fr in s['frames'][1:]:
        if fr['t0'] <= t < fr['t0'] + 0.2 and s['fx'].get('cut') != 'hard':
            pass
    return im


def seg(a, b, out):
    n0, n1 = int(round(a * FPS)), int(round(b * FPS))
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                           '-vf', 'noise=alls=5:allf=t,vignette=angle=PI/5', '-c:v', 'libx264', '-preset', 'faster', '-crf', '19', '-pix_fmt', 'yuv420p', out],
                          stdin=subprocess.PIPE)
    for n in range(n0, n1):
        ff.stdin.write(final_frame(n / FPS).tobytes())
    ff.stdin.close(); ff.wait()


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'render': render_missing()
    elif cmd == 'seg': seg(float(sys.argv[2]), float(sys.argv[3]), sys.argv[4])
    elif cmd == 'frame': final_frame(float(sys.argv[2])).save(sys.argv[3], quality=90)
