"""v50 Dele: the 9:16 short in the locked explainer style (knowitball-explainer skill, Cunha build7), Harry's own voice.

  python3 short_explainer.py [--still 1,8,20] [--out file.mp4] [--jobs 4]

Harry's voice = his takes from the long's take list (cam4/harry_takes.mp4, made by cam_takes.py --list), cut by long-video
time. The 3D middle comes from render_v4's scenes (eight in six, the 40 page, Bellingham v Dele), centred in a box under the
chapter bar; the hook and the ending are real photo cut-outs. Tifo captions (white label, spoken word green), the chapter bar
with the cut-out riding it, the KNOWITBALL pill. The last frame dissolves into frame 0 so it loops.
Safe zone: nothing above y=268, captions down to ~1440, no head under the bar or pill."""
import os, sys, json, math, subprocess
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
ARGV = sys.argv[1:]
def opt(k, d=None): return ARGV[ARGV.index(k) + 1] if k in ARGV else d
REC = os.path.abspath(os.path.join(HERE, '../../../../../.recordings')); D = f'{REC}/v50-dele'
CAMF = f'{D}/cam4/harry_takes.mp4'
sys.argv = ['render_v4.py', '--cam', CAMF]
import render_v4 as R
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from core_long import PX, sstep, eout, outline, pad, sized, stamp, label
R.fx.top_bar = lambda im, t: None                 # the long's bar is not used here
W, H, FPS = 1080, 1920, 30
WHITE, GREEN, YEL, INK, DARK = (255, 255, 255), (52, 208, 88), (255, 214, 40), (12, 12, 14), (10, 12, 16)
SAFE_T, BAR_Y, PILL_Y, BOX_Y, BOX_H, CAP_Y = 268, 364, 464, 548, 700, 1262
LEAD = R.LEAD
WS = [(w.strip(), a + LEAD, b + LEAD) for w, a, b in json.load(open(R.VOICE + '.words.json'))]
if WS[0][0].lower().startswith('turn'): WS.insert(0, ('Flick.', LEAD + 0.1, LEAD + 0.45))      # whisper drops his first word
FIX = {'Flick,': 'Flick,', 'Delhi': 'Dele', 'Alley': 'Alli', 'Alley?': 'Alli?', "Alley's": "Alli's", 'Ali.': 'Alli.', 'Ekham': 'Beckham', '1918': '19', 'Alli.': 'Alli?'}

def word_at(txt, after=0.0):
    for w, a, b in WS:
        if a >= after - 0.01 and w.lower().strip('.,?!').startswith(txt.lower()): return a
    raise KeyError(txt)

# ---------------------------------------------------------------- the running order (times on the long's timeline)
T_EVERY = word_at('Everyone'); T_BUT = word_at('But', T_EVERY)
T_AROUND = word_at('Around'); T_TWELVE_END = [b for w, a, b in WS if a > T_AROUND and w.lower().strip('.,') in ('12', 'twelve')][0]
T_BELL = word_at("Bellingham's"); T_37 = [b for w, a, b in WS if a > T_BELL and w.lower().strip('.,') in ('37', '-seven', 'thirty-seven')][0]
T_SO = word_at('So', T_37 + 5); T_STRETCH = [b for w, a, b in WS if a > T_SO and w.lower().startswith('stretch')][0]
SEGS = [  # (kind, long a, long b, transition into it)
    ('hook3d', 0.9, T_EVERY - 0.25, None),
    ('pair', T_EVERY - 0.25, word_at('And', T_BUT + 5) - 0.3, 'flip'),        # to the end of "... world football today."
    ('long', T_AROUND - 0.2, T_TWELVE_END + 0.3, 'whip'),
    ('bell', T_BELL - 0.2, T_37 + 0.8, 'flip'),
    ('stretch', T_SO - 0.15, T_STRETCH + 0.45, 'whip'),
    ('end', 0.0, 2.4, 'whip'),
]
START = []; t = 0.0
for s in SEGS: START.append(t); t += s[2] - s[1]
TOTAL = t; LOOP = 0.35
CHAP = [('The goal', START[0]), ('8 in 6', START[2]), ('40', START[2] + (R.STARTS[12] - SEGS[2][1])), ('???', START[3])]

def seg_at(T):
    i = max(k for k, s in enumerate(START) if s <= T); return i, T - START[i]

# ---------------------------------------------------------------- picture pieces
def box(im16, frac=0.85):
    """A 1920x1080 scene into the 9:16 frame: centred in the box under the bar, over a blurred copy of itself."""
    cw = int(1920 * frac); x0 = (1920 - cw) // 2
    fg = im16.crop((x0, 0, x0 + cw, 1080)).resize((W, int(1080 * W / cw)), Image.BILINEAR)
    s = max(W / 1920, H / 1080); bg = im16.resize((int(1920 * s), int(1080 * s)), Image.BILINEAR)
    bg = bg.crop(((bg.width - W) // 2, 0, (bg.width - W) // 2 + W, H)).resize((W // 8, H // 8), Image.BILINEAR).filter(ImageFilter.GaussianBlur(3)).resize((W, H), Image.BILINEAR)
    bg = Image.blend(bg.convert('RGB'), Image.new('RGB', (W, H), (6, 10, 14)), 0.55).convert('RGBA')
    bg.alpha_composite(fg.convert('RGBA'), (0, BOX_Y)); return bg
_P = {}
def pitch9():
    if 'p' not in _P:
        p = R.pitch(); s = H / 1080 * 1.0; p = p.resize((int(1920 * s), H), Image.LANCZOS); x = (p.width - W) // 2 - 120
        _P['p'] = p.crop((x, 0, x + W, H)).convert('RGBA')
    return _P['p'].copy()
def put(im, L, cx, by, s=1.0, a=1.0): R.put_c(im, L, cx, by, s, a)
FEET = 1250
def dele_cut(h=680): return R.cut('dele_jump', h)
def S_hook3d(T, la):
    R.S3.warp_palace = lambda tt: R.open_s(tt, 99, 99); im = R.rgba(R.S3.palace_main(la, 99, 99))
    im = R.rgba(R.zoom_c(im, 1.22 + 0.06 * sstep(0, 1, la / 6.0), 760, 560)); R.C.illus(im, x=1600)
    return box(im, 1.0)
def S_pair(T, u, la):
    im = pitch9(); Dl = dele_cut(); drop = R.back_out(u / 0.32, 2.2); us = la - T_BUT + 0.05
    sl = eout(us / 0.36) if us > 0 else 0.0; dx = 540 - 250 * sl; dy = FEET - (1 - drop) * (FEET + 300)
    if u < 0.32:
        for k in range(1, 3): put(im, Dl, dx, dy - k * 60, 1.0, 0.18 / k)
    if sl > 0:
        M = R.mystery(760); put(im, M, W + M.width / 2 - (W + M.width / 2 - 700) * sl, FEET + 8)
        if 0 < us - 0.36 < 0.25: im.alpha_composite(Image.new('RGBA', (W, H), (255, 255, 255, int(110 * (1 - (us - 0.36) / 0.25)))))
    put(im, Dl, dx, dy)
    z = 1.0 + 0.05 * sstep(0, 1, us / 9.0) if us > 0 else 1.0
    return zoom9(im, z, 540, 1000)
def zoom9(im, s, cx, cy):
    if abs(s - 1) < 1e-3: return im
    w, h = int(W * s), int(H * s); Z = im.resize((w, h), Image.BILINEAR); x, y = int(cx * s - cx), int(cy * s - cy); return Z.crop((x, y, x + W, y + H))
def S_long(T, la):
    if la < R.STARTS[11] + 0.3: im = R.shot_img(11, la)
    else: im = R.rgba(R.frame(la))
    return box(R.rgba(im))
def S_bell(T, la):
    s0 = R.STARTS[17]; return box(R.rgba(R.S3.bell_vs(la, la - s0, 20.0)))
def S_stretch(T, u, la):
    im = pitch9(); put(im, dele_cut(), 250, FEET); put(im, R.bell_real(640), 720, FEET + 8)
    label(im, 'DELE · 18 IN 37', 250, 1150, size=34, bg=(19, 34, 74), name='dl')
    label(im, 'BELLINGHAM · 19 IN 28', 760, 1150, size=34, bg=(70, 60, 30), name='bl')
    ts = word_at('not', T_SO) - 0.05
    if la > ts: stamp(im, 'NOT A STRETCH', la - ts, 540, 760, size=74, bg=YEL, fg=INK, rot=-3, name='nas')
    return zoom9(im, 1.0 + 0.04 * sstep(0, 1, u / 4.0), 540, 1000)
def tifo_box(d, txt, cx, cy, size, bg, fg):
    f = PX(size); w = d.textlength(txt, font=f); d.rectangle([cx - w / 2 - 34, cy - size * 0.82, cx + w / 2 + 34, cy + size * 0.82], fill=bg)
    d.text((cx, cy), txt, font=f, fill=fg, anchor='mm')
def S_end(T, u):
    im = pitch9(); im.alpha_composite(Image.new('RGBA', (W, H), (4, 8, 10, 150))); d = ImageDraw.Draw(im)
    k = R.back_out(u / 0.3)
    L = Image.new('RGBA', (W, 560), (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
    tifo_box(dl, 'FULL VIDEO', W / 2, 110, 104, WHITE, INK); tifo_box(dl, 'ON THE CHANNEL', W / 2, 290, 84, GREEN, WHITE)
    L = L.rotate(-2, resample=Image.BICUBIC)
    if k > 0.02: R.C.paste_at(im, L, k, W / 2, 860)
    pill(im, 1180, 54); return im

# ---------------------------------------------------------------- the chapter bar (timer_bar2 look) + the pill
def icon(name):
    if name not in _P:
        if name == 'dele': _P[name] = outline(pad(sized(Image.open(f'{R.SRC}/dele_jump.png').convert('RGBA').crop(Image.open(f'{R.SRC}/dele_jump.png').getchannel('A').getbbox()), 92), 8), 4)
        elif name == 'q': m = R.mystery(150); _P[name] = m
        else: b = R.bell_real(150); _P[name] = outline(pad(b, 6), 4)
    return _P[name]
def pill(im, y, size=40):
    d = ImageDraw.Draw(im); f = PX(size); tw = d.textlength('KNOWITBALL', font=f); pw = tw + 64; x = W / 2 - pw / 2
    d.rounded_rectangle([x, y, x + pw, y + size * 1.6], radius=size * 0.8, fill=DARK); d.text((W / 2, y + size * 0.8), 'KNOWITBALL', font=f, fill=WHITE, anchor='mm')
def bar(im, T):
    d = ImageDraw.Draw(im); X0, X1, Y = 90, 990, BAR_Y; Lw = X1 - X0
    Tb = T if T < TOTAL - LOOP else TOTAL * (1 - sstep(0, 1, (T - TOTAL + LOOP) / LOOP))
    named = Tb >= START[3] + 0.4
    ct = [c[1] for c in CHAP]; labs = [c[0] for c in CHAP[:3]] + ['Bellingham' if named else '???']
    cur = max(i for i in range(4) if Tb >= ct[i] or i == 0)
    d.rounded_rectangle([X0 - 6, Y - 6, X1 + 6, Y + 40], radius=23, fill=DARK); d.rounded_rectangle([X0, Y, X1, Y + 34], radius=17, fill=(54, 60, 72))
    fx = X0 + Lw * min(1, Tb / TOTAL); d.rounded_rectangle([X0, Y, max(X0 + 34, fx), Y + 34], radius=17, fill=GREEN)
    for i, (c, lab) in enumerate(zip(ct, labs)):
        cx = X0 + Lw * c / TOTAL
        if i: d.ellipse([cx - 13, Y + 4, cx + 13, Y + 30], fill=WHITE if Tb >= c else (120, 128, 142), outline=DARK, width=4)
        nx = X0 + Lw * (ct[i + 1] if i + 1 < 4 else TOTAL) / TOTAL; on = i == cur
        f = PX(28 if on else 22); w = d.textlength(lab, font=f); d.text(((cx + nx) / 2 - w / 2, Y + 46), lab, font=f, fill=WHITE if on else (170, 178, 190), stroke_width=4, stroke_fill=DARK)
    ic = icon('bell' if named else 'q') if cur == 3 else icon('dele')
    icx = min(max(fx, X0 + 50), X1 - 40); s = min(1.0, 96 / ic.height)
    R.C.paste_at(im, ic, s, icx, max(SAFE_T + ic.height * s / 2 + 2, Y + 16 - ic.height * s * 0.42))
    pill(im, PILL_Y + 36, 34)

# ---------------------------------------------------------------- captions: Tifo label boxes, the spoken word in green
def blocks():
    out = []
    for k, (kind, a, b, _) in enumerate(SEGS):
        if kind == 'end': continue
        ws = [(FIX.get(w, w), x - a + START[k], y - a + START[k]) for w, x, y in WS if a - 0.02 <= x < b - 0.05]
        ws2 = []
        for w, x, y in ws:                                   # whisper splits "twenty-one" -> 'twenty', '-one,'
            if w.startswith('-') and ws2: ws2[-1] = (ws2[-1][0] + w, ws2[-1][1], y)
            else: ws2.append((w, x, y))
        d = ImageDraw.Draw(Image.new('L', (1, 1))); f = PX(62); lines = []; cur = []
        for w in ws2:
            if cur and (d.textlength(' '.join(x[0] for x in cur + [w]), font=f) > 900 or cur[-1][0][-1] in '.?!'):
                lines.append(cur); cur = []
            cur.append(w)
        if cur: lines.append(cur)
        i = 0
        while i < len(lines):
            two = i + 1 < len(lines) and lines[i][-1][0][-1] not in '.?!'
            blk = lines[i:i + 2] if two else lines[i:i + 1]; i += len(blk)
            out.append((blk, blk[0][0][1] - 0.05, k))
    res = []
    for n, (blk, t0, k) in enumerate(out):
        nxt = out[n + 1][1] if n + 1 < len(out) and out[n + 1][2] == k else START[k] + (SEGS[k][2] - SEGS[k][1]) - 0.05
        res.append((blk, t0, nxt))
    return res
BLK = blocks()
def caption(im, T):
    for blk, t0, t1 in BLK:
        if t0 <= T < t1: break
    else: return
    d = ImageDraw.Draw(im); said = [(w, a) for ln in blk for w, a, b in ln if a - 0.03 <= T]
    cur_w = said[-1] if said else None             # one word green: the latest one he has started
    for li, ln in enumerate(blk):
        size = 62; f = PX(size); txt = ' '.join(w for w, _, _ in ln)
        while d.textlength(txt, font=f) > 950: size -= 2; f = PX(size)
        w = d.textlength(txt, font=f); x = W / 2 - w / 2; y = CAP_Y + li * 96
        d.rectangle((x - 24, y - 8, x + w + 24, y + 84), fill=WHITE)
        for wd, a, b in ln:
            on = (wd, a) == cur_w
            d.text((x, y), wd, font=f, fill=(20, 150, 70) if on else INK); x += d.textlength(wd + ' ', font=f)

# ---------------------------------------------------------------- transitions (any size)
def trans(kind, A, B, p):
    if kind == 'whip':
        q = sstep(0, 1, p); off = int(W * q); out = Image.new('RGBA', (W, H)); out.paste(A, (-off, 0)); out.paste(B, (W - off, 0))
        sm = 1 - abs(2 * q - 1)
        if sm > 0.05: out = Image.blend(out.convert('RGB'), out.convert('RGB').resize((W // 14, H), Image.BILINEAR).resize((W, H), Image.BILINEAR), min(1, sm * 1.3)).convert('RGBA')
        return out
    if kind == 'flip':
        out = A.copy(); n = 14; hh = H / n
        for i in range(n):
            q = sstep(0, 1, (p - i * 0.03) / 0.58); y0 = int(i * hh); y1 = int((i + 1) * hh)
            src, s = (A, 1 - q * 2) if q < 0.5 else (B, q * 2 - 1)
            strip = src.crop((0, y0, W, y1)); hs = max(1, int((y1 - y0) * s)); cy = (y0 + y1) / 2
            out.paste(Image.new('RGBA', (W, y1 - y0), (6, 8, 14, 255)), (0, y0)); out.paste(strip.resize((W, hs)), (0, int(cy - hs / 2)))
        return out
    return A if p < 0.5 else B

TR = 0.5
def scene(i, T):
    kind, a, b, _ = SEGS[i]; u = min(max(0.0, T - START[i]), b - a); la = a + u
    if kind == 'hook3d': return S_hook3d(T, la)
    if kind == 'pair': return S_pair(T, u, la)
    if kind == 'long': return S_long(T, la)
    if kind == 'bell': return S_bell(T, la)
    if kind == 'stretch': return S_stretch(T, u, la)
    return S_end(T, u)
def frame(T):
    i, u = seg_at(T)
    if i > 0 and SEGS[i][3] and u < TR / 2: im = trans(SEGS[i][3], scene(i - 1, T), scene(i, T), 0.5 + u / TR)
    elif i + 1 < len(SEGS) and SEGS[i + 1][3] and START[i + 1] - T < TR / 2: im = trans(SEGS[i + 1][3], scene(i, T), scene(i + 1, T), 0.5 - (START[i + 1] - T) / TR)
    else: im = scene(i, T)
    im = R.rgba(im); bar(im, T); caption(im, T)
    if T > TOTAL - LOOP: im = Image.blend(im.convert('RGB'), F0, sstep(0, 1, (T - TOTAL + LOOP) / LOOP)).convert('RGBA')
    return im.convert('RGB')
F0 = None
def f0():
    global F0
    im = R.rgba(scene(0, 0.0)); bar(im, 0.0); caption(im, 0.0); F0 = im.convert('RGB')

# ---------------------------------------------------------------- sound: his voice, chained + room tone, music, effects, -14 LUFS
SFX = f'{REC}/v31v7sfx'
def mix(out):
    vparts = []; tmp = out + '.v'; os.makedirs(tmp, exist_ok=True)
    for k, (kind, a, b, _) in enumerate(SEGS):
        f = f'{tmp}/{k}.wav'
        if kind == 'end': subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', f'{b - a:.3f}', f], check=True)
        else: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{max(0, a - LEAD):.3f}', '-t', f'{b - a:.3f}', '-i', CAMF, '-vn', '-ac', '1', '-ar', '48000',
                              '-af', f'apad,atrim=0:{b - a:.3f},afade=t=in:d=0.015,afade=t=out:st={b - a - 0.015:.3f}:d=0.015', f], check=True)
        vparts.append(f)
    open(f'{tmp}/l.txt', 'w').write(''.join(f"file '{p}'\n" for p in vparts))
    voice = f'{tmp}/voice.wav'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{tmp}/l.txt', voice], check=True)
    ev = [(START[k] - 0.2, 'whoosh_light.mp3') for k in range(1, len(SEGS))]
    tv = R.at('Volley') - 0.9 + 0.02; ev += [(tv, 'kick.mp3'), (tv + 0.62, 'crowd-cheer-small.mp3')]
    ev += [(START[1] + 0.3, 'stamp_thud.mp3'), (START[1] + T_BUT - SEGS[1][1] + 0.36, 'boom_sting.mp3')]
    ev += [(START[4] + word_at('not', T_SO) - SEGS[4][1], 'stamp_thud.mp3'), (START[5] + 0.05, 'reveal_hit.mp3')]
    ev = [(t, n) for t, n in ev if os.path.exists(f'{SFX}/{n}')]
    music = f'{REC}/v31long/v4/musicB.mp3'; rt = R.room_tone()
    inputs = ['-i', voice, '-stream_loop', '-1', '-i', music]; n = 2
    fl = (f'[0:a]aresample=48000,{R.VOICE_CHAIN},apad,atrim=0:{TOTAL:.2f}[v];[v]asplit[v1][v2];'
          f'[1:a]aresample=48000,aformat=channel_layouts=mono,volume=0.22,atrim=0:{TOTAL:.2f},afade=t=out:st={TOTAL - 1.2:.2f}:d=1.1[m];'
          f'[m][v2]sidechaincompress=threshold=0.015:ratio=8:attack=5:release=650:knee=4[md]'); base = ['[v1]', '[md]']
    if rt: inputs += ['-stream_loop', '-1', '-i', rt]; fl += f';[{n}:a]aresample=48000,aformat=channel_layouts=mono,atrim=0:{TOTAL:.2f},volume=0.8[rt]'; n += 1; base.append('[rt]')
    for k, (t, nm) in enumerate(ev):
        inputs += ['-i', f'{SFX}/{nm}']; fl += f';[{n + k}:a]aresample=48000,aformat=channel_layouts=mono,volume=0.22,adelay={int(max(0, t) * 1000)}[s{k}]'; base.append(f'[s{k}]')
    fl += f";{''.join(base)}amix=inputs={len(base)}:normalize=0[a]"
    raw = f'{tmp}/raw.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', fl, '-map', '[a]', '-ac', '2', '-ar', '48000', raw], check=True)
    R.loudnorm2(raw, out, ['-c:a', 'aac', '-b:a', '192k'])
    import shutil; shutil.rmtree(tmp)

def render_part(args):
    k, f0_, f1_, out = args; f0()
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                          '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
    for fi in range(f0_, f1_): p.stdin.write(frame(fi / FPS).tobytes())
    p.stdin.close(); p.wait(); return out

if __name__ == '__main__':
    print('segments:', [(s[0], round(START[k], 2), round(s[2] - s[1], 2)) for k, s in enumerate(SEGS)], 'total', round(TOTAL, 2))
    if '--still' in ARGV:
        f0()
        for t in [float(x) for x in opt('--still').split(',')]: frame(t).save(f'{D}/short_still_{t:05.1f}.jpg', quality=85)
        print('stills in', D); sys.exit()
    out = opt('--out', f'{D}/v50-dele-short-explainer-v1.mp4'); J = int(opt('--jobs', '4')); n = int(TOTAL * FPS)
    tmp = f'{D}/shortparts'; os.makedirs(tmp, exist_ok=True)
    jobs = [(k, n * k // J, n * (k + 1) // J, f'{tmp}/p{k}.mp4') for k in range(J)]
    from multiprocessing import Pool
    with Pool(J) as pool: parts = pool.map(render_part, jobs)
    open(f'{tmp}/l.txt', 'w').write(''.join(f"file '{p}'\n" for p in parts)); mix(f'{tmp}/a.m4a')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{tmp}/l.txt', '-i', f'{tmp}/a.m4a', '-map', '0:v', '-map', '1:a',
                    '-c', 'copy', '-shortest', '-movflags', '+faststart', out], check=True)
    import shutil; shutil.rmtree(tmp); print('done', out, round(TOTAL, 1))
