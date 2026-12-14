"""v2 picture builder. Reads shots.json (compile.py) + timeline.json, draws missing drawn stills with ../art/render.js,
then renders each chapter as its own cached section and joins them.

  python3 build.py render            draw every missing drawn still / overlay sprite
  python3 build.py frame T out.jpg   one frame, for checking
  python3 build.py video             render changed sections (cached by content hash), join, mux with mix.wav

On top of every frame: word captions (the spoken word highlighted), the chapter bar, and on real stills the
credit "Broadcast still, for analysis". Real stills are never graded, tinted or altered: crop and a slow push only.
Cuts: hard, or the one house cross-fade (0.35 s). No shake, no VHS, no shatter."""
import json, os, sys, math, subprocess, hashlib
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageDraw, ImageEnhance, ImageOps, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
from shotlib import key
OUT = '/home/user/Tierlist/.recordings/v42'
V2 = OUT + '/v2'
STILLS = OUT + '/stills'
PHOTOS = OUT + '/stills_v2'
SEG = V2 + '/seg'
os.makedirs(SEG, exist_ok=True)
W, H, FPS, XF = 1920, 1080, 30, 0.35
D = json.load(open(os.path.join(HERE, 'shots.json')))
TL = json.load(open(os.path.join(HERE, 'timeline.json')))
SHOTS = D['shots']
TOTAL = D['total']
FONTS = '/home/user/Tierlist/.recordings/fonts'
PIL_KINDS = {'titlebar', 'subnudge'}
def font(name, size, _c={}):
    k = (name, size)
    if k not in _c: _c[k] = ImageFont.truetype(f'{FONTS}/{name}.ttf', size)
    return _c[k]


# ------------------------------------------------------------------ drawn stills
def ui_key(ov): return key('UI.' + ov['kind'], ov['o'])


def drawn_states(b):
    if b.get('split'): return [x for sd in (b['a'], b['b']) for x in sd.get('states', [])]
    return b.get('states', [])


def render_missing():
    jobs = []; seen = set()
    for s in SHOTS:
        for n, o, k in drawn_states(s['bg']):
            p = f'{STILLS}/{k}.jpg'
            if k not in seen and not os.path.exists(p): jobs.append({'out': p, 'scene': n, 'o': o}); seen.add(k)
        for ov in s['ovs']:
            if ov['kind'] in PIL_KINDS: continue
            k = ui_key(ov); p = f'{STILLS}/u{k}.png'
            if k not in seen and not os.path.exists(p): jobs.append({'out': p, 'scene': ov['kind'], 'o': ov['o'], 'ui': True}); seen.add(k)
    if not jobs: print('nothing to draw'); return
    jp = V2 + '/jobs.json'; json.dump(jobs, open(jp, 'w'))
    print('drawing', len(jobs)); subprocess.run(['node', os.path.join(HERE, '../art/render.js'), jp], check=True)


_cache = {}
def still(k):
    if k not in _cache:
        if len(_cache) > 40: _cache.clear()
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


def ease(p): return p * p * (3 - 2 * p)


def grade(im, fx, t, s):
    sat = fx.get('sat', 1.0)
    if fx.get('drain') is not None:
        p = ease(min(1, max(0, (t - s['t0']) / max(0.3, s['t1'] - s['t0']))))
        sat = sat + (fx['drain'] - sat) * p
    if fx.get('rise') is not None:
        p = min(1, max(0, (t - s['t0']) / max(0.3, (s['t1'] - s['t0']) * 0.6)))
        sat = sat + (fx['rise'] - sat) * p
    if abs(sat - 1) > 0.01: im = ImageEnhance.Color(im).enhance(sat)
    if fx.get('tint'):
        col, a = fx['tint']; im = Image.blend(im, Image.new('RGB', im.size, col), a)
    if fx.get('sepia'):
        sp = ImageOps.colorize(im.convert('L'), '#2a1c10', '#f3e2c0', mid='#a5835a')
        im = Image.blend(im, sp, fx['sepia'])
    return im


def frame_of(img, fr, t, size=(W, H)):
    p = ease(min(1, max(0, (t - fr['t0']) / max(0.01, fr['t1'] - fr['t0']))))
    z = fr['z'][0] + (fr['z'][1] - fr['z'][0]) * p
    c0 = fr['c0'] or (960, 540); c1 = fr['c1'] or c0
    cx = c0[0] + (c1[0] - c0[0]) * p; cy = c0[1] + (c1[1] - c0[1]) * p
    sw, sh = img.size; sc = sw / 1920
    cw, ch = sw / z, sh / z
    if size != (W, H):   # a narrower window (split screen half): same height, less width
        cw = ch * size[0] / size[1]
    x0 = min(max(cx * sc - cw / 2, 0), sw - cw); y0 = min(max(cy * sc - ch / 2, 0), sh - ch)
    return img.resize(size, Image.BILINEAR, box=(x0, y0, x0 + cw, y0 + ch))


# ------------------------------------------------------------------ real stills (never altered: crop + slow push only)
_pc = {}
def photo_src(o):
    k = (o['name'], tuple(o.get('crop') or ()))
    if k not in _pc:
        if len(_pc) > 12: _pc.clear()
        im = Image.open(f'{PHOTOS}/{o["name"]}.jpg').convert('RGB')
        off = (0, 0)
        if o.get('crop'): im = im.crop(tuple(o['crop'])); off = tuple(o['crop'][:2])
        w, h = im.size; a = w / h
        if 1.5 <= a <= 2.05:   # close to 16:9: fill the frame
            s = max(2400 / w, 1350 / h)
            big = im.resize((round(w * s), round(h * s)), Image.LANCZOS)
            _pc[k] = ('cover', big, s, off)
        else:                  # odd shape: the whole picture, on a blurred copy of itself
            cv = Image.new('RGB', (2400, 1350))
            s0 = max(2400 / w, 1350 / h)
            bg = im.resize((round(w * s0), round(h * s0)), Image.BILINEAR).filter(ImageFilter.GaussianBlur(40))
            bg = ImageEnhance.Brightness(bg).enhance(0.45)
            cv.paste(bg, ((2400 - bg.width) // 2, (1350 - bg.height) // 2))
            s = min(2400 / w, 1350 / h)
            fg = im.resize((round(w * s), round(h * s)), Image.LANCZOS)
            cv.paste(fg, ((2400 - fg.width) // 2, (1350 - fg.height) // 2))
            _pc[k] = ('fill', cv, s, off)
    return _pc[k]


def photo_view(o, fr, t, size=(W, H)):
    mode, big, s, off = photo_src(o)
    p = ease(min(1, max(0, (t - fr['t0']) / max(0.01, fr['t1'] - fr['t0']))))
    z = fr['z'][0] + (fr['z'][1] - fr['z'][0]) * p
    bw, bh = big.size
    asp = size[0] / size[1]
    vw = min(bw, bh * asp) / z; vh = vw / asp
    if mode == 'cover' and o.get('f'):
        cx = (o['f'][0] - off[0]) * s; cy = (o['f'][1] - off[1]) * s
    else: cx, cy = bw / 2, bh / 2
    x0 = min(max(cx - vw / 2, 0), bw - vw); y0 = min(max(cy - vh / 2, 0), bh - vh)
    return big.resize(size, Image.BILINEAR, box=(x0, y0, x0 + vw, y0 + vh))


# ------------------------------------------------------------------ cards
def wrap(text, f, maxw, d):
    rows, cur = [], ''
    for w in text.split():
        tst = (cur + ' ' + w).strip()
        if d.textlength(tst, font=f) > maxw and cur: rows.append(cur); cur = w
        else: cur = tst
    return rows + [cur]


def card(o):
    im = Image.new('RGB', (W, H), '#0b0b0c'); d = ImageDraw.Draw(im)
    f1 = font('Poppins-SemiBold', 34); f2 = font('Poppins-Bold', 92)
    d.text((W / 2, 430), 'CHAPTER ' + o['chap'], font=f1, fill='#9a9a9a', anchor='mm')
    y = 540
    for r in wrap(o['title'], f2, 1500, d):
        d.text((W / 2, y), r, font=f2, fill='#f4f1ea', anchor='mm'); y += 110
    return im


_fc = {}
def facecam(line_i):
    if line_i not in _fc:
        im = Image.new('RGB', (W, H), '#1c1f26'); d = ImageDraw.Draw(im)
        d.rounded_rectangle((60, 60, 1860, 1020), 30, outline='#f2c230', width=6)
        d.text((W / 2, 190), 'HARRY ON CAMERA', font=font('Poppins-Bold', 76), fill='#f2c230', anchor='mm')
        f = font('Poppins-Medium', 46); rows = wrap('"' + LINES[line_i]['text'] + '"', f, 1450, d)
        y = 520 - (len(rows) - 1) * 32
        for r in rows: d.text((W / 2, y), r, font=f, fill='#e8e8e8', anchor='mm'); y += 64
        d.text((W / 2, 290), 'placeholder: guide voice until Harry films this line', font=font('Poppins-Medium', 26), fill='#8a8f99', anchor='mm')
        _fc[line_i] = im
    return _fc[line_i].copy()


def pil_overlay(im, ov, t):
    a = min(1, (t - ov['at']) / 0.35)
    if a <= 0: return
    lay = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    if ov['kind'] == 'titlebar':
        f = font('Poppins-Black', 96); tw = d.textlength(ov['o']['text'], font=f)
        d.rectangle((W / 2 - tw / 2 - 50, 740, W / 2 + tw / 2 + 50, 860), fill=(200, 32, 42, 235))
        d.text((W / 2, 800), ov['o']['text'], font=f, fill='#ffffff', anchor='mm')
    elif ov['kind'] == 'subnudge':
        f = font('Poppins-Bold', 54); tw = d.textlength('SUBSCRIBE', font=f)
        d.rounded_rectangle((1820 - tw - 80, 120, 1820, 220), 50, fill=(200, 32, 42, 240))
        d.text((1820 - (tw + 80) / 2, 170), 'SUBSCRIBE', font=f, fill='#ffffff', anchor='mm')
    if a < 1: lay.putalpha(lay.getchannel('A').point(lambda v: int(v * a)))
    im.paste(lay, (0, 0), lay)


# ------------------------------------------------------------------ the picture
def active_frame(s, t):
    fr = s['frames'][0]
    for f in s['frames']:
        if t >= f['t0'] - 1e-6: fr = f
    return fr


def side_pic(sd, fr, t, s):
    if 'photo' in sd:
        return photo_view(sd['photo'], {'z': (1.0, 1.04), 't0': s['t0'], 't1': s['t1']}, t, (960, H))
    return frame_of(still(sd['states'][0][2]), {'z': (1.0, 1.04), 'c0': (960, 540), 'c1': (960, 540), 't0': s['t0'], 't1': s['t1']}, t, (960, H))


def base_picture(s, t):
    b = s['bg']; fx = s['fx']; fr = active_frame(s, t)
    if 'card' in b: return card(b['card'])
    if 'facecam' in b: return facecam(s['line'])
    if 'photo' in b: return photo_view(b['photo'], fr, t)
    if b.get('split'):
        out = Image.new('RGB', (W, H))
        for i, sd in enumerate((b['a'], b['b'])):
            half = side_pic(sd, fr, t, s)
            if i == 0 and b.get('sepA') and 'states' in sd: half = grade(half, {'sepia': 0.9}, t, s)
            out.paste(half, (i * 960, 0))
        ImageDraw.Draw(out).rectangle((955, 0, 965, H), fill='#f4efe6')
        return out
    st = b['states']
    idx = int((t - s['t0']) * b['fps']) % len(st) if len(st) > 1 else 0
    return grade(frame_of(still(st[idx][2]), fr, t), fx, t, s)


def has_photo(s):
    b = s['bg']
    return 'photo' in b or (b.get('split') and ('photo' in b['a'] or 'photo' in b['b']))


def overlay(im, s, t):
    for ov in s['ovs']:
        if t < ov['at'] or t >= ov['end']: continue
        if ov['kind'] in PIL_KINDS: pil_overlay(im, ov, t); continue
        spr, bb = sprite(ov); age = t - ov['at']; anim = ov['anim']
        sc, alpha = 1.0, 1.0
        if anim == 'pop':
            p = min(1, age / 0.22); sc = 0.6 + 0.4 * ease(p) + (0.08 * math.sin(p * math.pi) if p < 1 else 0); alpha = min(1, age / 0.12)
        elif anim == 'slam':
            p = min(1, age / 0.14); sc = 1.5 - 0.5 * ease(p); alpha = min(1, age / 0.06)
        elif anim in ('fade', 'chapter'):
            alpha = min(1, age / 0.35)
        if ov['end'] - t < 0.2 and anim == 'fade': alpha *= max(0, (ov['end'] - t) / 0.2)
        if alpha <= 0.01: continue
        sp = spr
        if abs(sc - 1) > 0.01: sp = spr.resize((max(1, int(spr.width * sc)), max(1, int(spr.height * sc))), Image.BILINEAR)
        if alpha < 0.99:
            sp = sp.copy(); sp.putalpha(sp.getchannel('A').point(lambda v, al=alpha: int(v * al)))
        cx = (bb[0] + bb[2]) / 2; cy = (bb[1] + bb[3]) / 2
        im.paste(sp, (int(cx - sp.width / 2), int(cy - sp.height / 2)), sp)
    return im


def picture(k, t):
    s = SHOTS[k]
    return overlay(base_picture(s, t), s, t)


def shot_at(t):
    k = 0
    for i, s in enumerate(SHOTS):
        if s['t0'] <= t + 1e-9: k = i
        else: break
    return k


# ------------------------------------------------------------------ captions, chapter bar, credit
LINES = {l['i']: l for l in TL['lines']}
def build_captions():
    caps = []
    ls = sorted(TL['lines'], key=lambda l: l['start'])
    for n, l in enumerate(ls):
        nxt = ls[n + 1]['start'] if n + 1 < len(ls) else TOTAL
        chunks, cur = [], []
        for w in l['words']:
            cur.append(w)
            if len(cur) >= 5 or (w['w'][-1:] in '.,?!;:' and len(cur) >= 2):
                chunks.append(cur); cur = []
        if cur:
            if chunks and len(cur) == 1 and len(chunks[-1]) < 6: chunks[-1] += cur
            else: chunks.append(cur)
        for j, c in enumerate(chunks):
            a = c[0]['t0'] - 0.05
            b = chunks[j + 1][0]['t0'] - 0.05 if j + 1 < len(chunks) else min(c[-1]['t1'] + 0.4, nxt - 0.08)
            caps.append({'a': a, 'b': b, 'words': c})
    return caps
CAPS = build_captions()
CHAPS = [e for e in TL['events'] if e['kind'] == 'chapter']
ORDER = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']
SPANS = [(c['chap'], c['t1'], CHAPS[i + 1]['t0'] if i + 1 < len(CHAPS) else TOTAL) for i, c in enumerate(CHAPS)]
TITLES = {'I': 'The Child Nobody Planned', 'II': 'The Little Bee Who Cried', 'III': 'Alone in Lisbon', 'IV': 'The Number Seven',
          'V': 'The Villain Who Won Everything', 'VI': 'The Knee in Paris', 'VII': 'Thirty-Seven', 'VIII': 'The Desert and the Last Goals'}


def draw_captions(im, t):
    if any(e['t0'] - 0.02 <= t < e['t1'] for e in CHAPS): return   # nothing on the plain cards
    c = next((c for c in CAPS if c['a'] <= t < c['b']), None)
    if not c: return
    d = ImageDraw.Draw(im); f = font('Poppins-Bold', 58)
    words = [w['w'] for w in c['words']]
    cur = max([i for i, w in enumerate(c['words']) if w['t0'] - 0.05 <= t] or [0])
    sp = d.textlength(' ', font=f)
    ws = [d.textlength(w, font=f) for w in words]
    total = sum(ws) + sp * (len(ws) - 1)
    rows = [list(range(len(words)))]
    if total > 1500:   # two rows
        acc, cut = 0, len(words)
        for i, w in enumerate(ws):
            acc += w + sp
            if acc > total / 2: cut = i + 1; break
        rows = [list(range(cut)), list(range(cut, len(words)))]
    y = 960 - (len(rows) - 1) * 70
    for r in rows:
        rw = sum(ws[i] for i in r) + sp * (len(r) - 1); x = W / 2 - rw / 2
        for i in r:
            d.text((x, y), words[i], font=f, fill='#ffd23f' if i == cur else '#ffffff', anchor='lm', stroke_width=6, stroke_fill='#000000')
            x += ws[i] + sp
        y += 70


def draw_bar(im, t):
    if not SPANS or t < SPANS[0][1]: return
    cur = next((i for i, (_, a, b) in enumerate(SPANS) if a - 1.01 <= t < b), None)
    if cur is None: return
    if any(c['t0'] <= t < c['t1'] for c in CHAPS): return   # not on the plain cards
    d = ImageDraw.Draw(im, 'RGBA')
    x0, x1, y0, y1, gap = 40, 1880, 22, 32, 6
    tot = SPANS[-1][2] - SPANS[0][1]; x = x0
    for i, (ch, a, b) in enumerate(SPANS):
        w = (x1 - x0 - gap * (len(SPANS) - 1)) * (b - a) / tot
        d.rectangle((x, y0, x + w, y1), fill=(255, 255, 255, 70))
        if i < cur: d.rectangle((x, y0, x + w, y1), fill=(255, 255, 255, 200))
        if i == cur: d.rectangle((x, y0, x + w * min(1, max(0, (t - a) / (b - a))), y1), fill=(255, 210, 63, 255))
        if i == cur:
            f = font('Poppins-SemiBold', 24); lab = f'{ch}  {TITLES[ch].upper()}'
            tx = min(max(x, x0), x1 - d.textlength(lab, font=f))
            d.text((tx + 1, y1 + 10 + 1), lab, font=f, fill=(0, 0, 0, 160)); d.text((tx, y1 + 10), lab, font=f, fill=(255, 255, 255, 235))
        x += w + gap


def draw_credit(im):
    d = ImageDraw.Draw(im, 'RGBA'); f = font('Poppins-Medium', 22)
    d.text((42, 1042), 'Broadcast still, for analysis', font=f, fill=(0, 0, 0, 170), anchor='ls')
    d.text((40, 1040), 'Broadcast still, for analysis', font=f, fill=(255, 255, 255, 215), anchor='ls')


def final_frame(t):
    k = shot_at(t); s = SHOTS[k]
    im = picture(k, t)
    credit = has_photo(s)
    if k > 0 and s['fx'].get('cut') == 'fade' and t < s['t0'] + XF:
        im = Image.blend(picture(k - 1, t), im, ease((t - s['t0']) / XF))
        credit = credit and has_photo(SHOTS[k - 1]) or (credit and t > s['t0'] + XF / 2) or (has_photo(SHOTS[k - 1]) and t < s['t0'] + XF / 2)
    if credit: draw_credit(im)
    draw_bar(im, t)
    draw_captions(im, t)
    return im


# ------------------------------------------------------------------ sections
CODE = hashlib.md5(open(__file__, 'rb').read()).hexdigest()[:8]
def sections():
    cuts = [0.0] + [c['t0'] for c in CHAPS] + [TOTAL]
    return [(round(cuts[i] * FPS), round(cuts[i + 1] * FPS)) for i in range(len(cuts) - 1)]


def sec_hash(n0, n1):
    a, b = n0 / FPS - 1, n1 / FPS + 1
    parts = [s for s in SHOTS if s['t1'] > a and s['t0'] < b]
    caps = [c for c in CAPS if c['b'] > a and c['a'] < b]
    files = sorted({f'{STILLS}/{k}.jpg' for s in parts for _, _, k in drawn_states(s['bg'])})
    mt = [os.path.getmtime(f) for f in files if os.path.exists(f)]
    return hashlib.md5(json.dumps([CODE, n0, n1, parts, caps, SPANS, mt], default=list).encode()).hexdigest()[:10]


def render_section(args):
    n0, n1, out = args
    tmp = out + '.part.mp4'
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                           '-vf', 'noise=alls=3:allf=t', '-c:v', 'libx264', '-preset', 'faster', '-crf', '20', '-pix_fmt', 'yuv420p', tmp], stdin=subprocess.PIPE)
    for n in range(n0, n1): ff.stdin.write(final_frame(n / FPS).tobytes())
    ff.stdin.close(); ff.wait(); os.replace(tmp, out)
    return out


def video():
    todo, parts = [], []
    for i, (n0, n1) in enumerate(sections()):
        out = f'{SEG}/s{i:02d}_{sec_hash(n0, n1)}.mp4'; parts.append(out)
        if not os.path.exists(out): todo.append((n0, n1, out))
    keep = set(parts)
    for f in os.listdir(SEG):
        if f.endswith('.mp4') and f'{SEG}/{f}' not in keep: os.remove(f'{SEG}/{f}')
    print(f'{len(todo)} of {len(parts)} sections to render')
    with ProcessPoolExecutor(int(os.environ.get('JOBS', '4'))) as ex:
        for o in ex.map(render_section, sorted(todo, key=lambda x: x[0] - x[1])): print('done', os.path.basename(o), flush=True)
    lst = V2 + '/concat.txt'; open(lst, 'w').write(''.join(f"file '{p}'\n" for p in parts))
    final = OUT + '/ronaldo-v2.mp4'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', lst, '-i', V2 + '/mix.wav', '-map', '0:v', '-map', '1:a',
                    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', final], check=True)
    print('wrote', final)


if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'render': render_missing()
    elif cmd == 'frame': final_frame(float(sys.argv[2])).save(sys.argv[3], quality=88)
    elif cmd == 'video': video()
