"""v50 Dele: short v2, native 9:16 explainer with Harry's facecam (Harry: "let's not rush the loop, use facecam, make it vertical, make it well").

  python3 short_v2.py [--still 1,8,20] [--out file.mp4] [--jobs 4]

What changed from short_explainer.py (v1):
  * Every scene is drawn for 1080x1920. The 3D (the Palace volley, Bellingham v Dele) uses vertical cameras, no 16:9 boxes, no blur.
  * Harry's to-camera lines ("For me ...", "So saying Dele over Bellingham ...") are his facecam, cropped round his head, below the pill.
  * No whooshes and no wipe noise. Hard cuts with a small zoom punch. Sound effects only where something happens: kick, net,
    crowd, one boom when the silhouette lands.
  * The ending breathes: the end card holds, then a 0.9 s rewind runs back through the video and lands exactly on frame 0.
Voice = cam4/harry_takes.mp4 (cam_takes.py --list, pauses already tightened). Third-party photos stay in .recordings."""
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
R.fx.top_bar = lambda im, t: None
S3, C = R.S3, R.C
W, H, FPS = 1080, 1920, 30
WHITE, GREEN, YEL, INK, DARK, RED = (255, 255, 255), (52, 208, 88), (255, 214, 40), (12, 12, 14), (10, 12, 16), (214, 40, 48)
NAVY = (19, 34, 74)
SAFE_T, BAR_Y, PILL_Y, CAP_Y = 268, 364, 500, 1262
LEAD = R.LEAD
WS = [(R._fixw(w.strip()), a + LEAD, b + LEAD) for w, a, b in json.load(open(R.VOICE + '.words.json'))]   # same name fixes as the long (deli -> Dele)
WS = R.fix_seq(WS)                                   # the lower-case Lampard/Gerrard/Beckham stretch, as in the long
if WS[0][0].lower().startswith('turn'): WS.insert(0, ('Flick.', LEAD + 0.1, LEAD + 0.45))
FIX = {'Flake.': 'Flick.', 'Flaick.': 'Flick.', 'Delhi': 'Dele', 'Alley': 'Alli', 'Alley?': 'Alli?', "Alley's": "Alli's", 'Ali.': 'Alli.', 'Ekham': 'Beckham', '1918': '19'}

ALIAS = {'eight': ('eight', '8'), 'six': ('six', '-6', '6')}   # whisper now writes some numbers as digits
def _hit(w, txt): return any(w.lower().strip('.,?!').startswith(x) for x in ALIAS.get(txt.lower(), (txt.lower(),)))
def word_at(txt, after=0.0):
    for w, a, b in WS:
        if a >= after - 0.01 and _hit(w, txt): return a
    raise KeyError(txt)
def word_end(txt, after=0.0):
    for w, a, b in WS:
        if a >= after - 0.01 and _hit(w, txt): return b
    raise KeyError(txt)

# ---------------------------------------------------------------- running order (long-video times)
T_EVERY = word_at('Everyone'); T_BUT = word_at('But', T_EVERY); T_FOR = word_at('For', T_BUT)
T_TODAY = word_end('today', T_FOR)
T_AROUND = word_at('Around'); T_BEFORE = word_at('Before', T_AROUND)
T_LAMP = word_at('Lampard', T_BEFORE); T_GERR = word_at('Gerrard', T_LAMP); T_BECK = word_at('Beckham', T_GERR)
T_ALL3 = word_at('So', T_BECK); T_DELE3 = word_at('Dele', T_ALL3 + 1.0); T_ALLI3 = word_end('Alli', T_DELE3); T_BUT2 = word_at('But', T_DELE3)
T_BELL = word_at("Bellingham's"); T_D20 = word_at('Dele', T_BELL); T_37 = word_end('37', T_D20); T_BELL2 = word_at('Bellingham', T_37)
T_SO = word_at('So', T_37 + 5); T_NOT = word_at('not', T_SO); T_STRETCH = word_end('stretch', T_SO)
SEGS = [  # (kind, long a, long b)
    ('hook', 0.9, T_EVERY - 0.25),
    ('pair', T_EVERY - 0.25, T_FOR - 0.12),
    ('cam', T_FOR - 0.12, T_TODAY + 0.45),
    ('eight', T_AROUND - 0.2, T_BEFORE - 0.15),
    ('legends', T_BEFORE - 0.15, min(T_ALLI3 + 0.55, T_BUT2 - 0.06)),
    ('bell', T_BELL - 0.2, min(T_37 + 0.75, T_BELL2 - 0.08)),
    ('cam', T_SO - 0.15, T_STRETCH + 0.5),
    ('end', 0.0, 3.0),
]
JN = R.JOINS                                  # facecam must never show the next take (Harry: no jump cuts)
def _clamp(a, b):
    lo = max([j for j in JN if j <= a + 0.3] or [a]); hi = min([j for j in JN if j > a + 0.5] or [b + 1]) - 0.04
    return max(a, lo + 0.02), min(b, hi)
SEGS = [(k, *_clamp(a, b)) if k == 'cam' else (k, a, b) for k, a, b in SEGS]
REW = 0.9                                     # the rewind at the very end, after the end card has held
START = []; t = 0.0
for s in SEGS: START.append(t); t += s[2] - s[1]
TOTAL = t + REW; T_REW = t
CHAP = [('The goal', START[0]), ('8 in 6', START[3]), ('40', START[4]), ('???', START[5])]
def seg_at(T):
    i = max(k for k, s in enumerate(START) if s <= T); return i, T - START[i]
def L2S(k, la): return START[k] + la - SEGS[k][1]           # long time -> short time inside segment k

# ---------------------------------------------------------------- shared picture pieces
_P = {}
def pitch9():
    if 'p' not in _P:
        p = R.pitch(); s = H / 1080; p = p.resize((int(1920 * s), H), Image.LANCZOS); x = (p.width - W) // 2 - 120
        _P['p'] = p.crop((x, 0, x + W, H)).convert('RGBA')
    return _P['p'].copy()
def shade(im, a=150): im.alpha_composite(Image.new('RGBA', (W, H), (4, 8, 12, a))); return im
def put(im, L, cx, by, s=1.0, a=1.0): R.put_c(im, L, cx, by, s, a)
def zoom9(im, s, cx=W / 2, cy=H / 2):
    if abs(s - 1) < 1e-3: return im
    w, h = int(W * s), int(H * s); Z = im.resize((w, h), Image.BILINEAR); x, y = int(cx * s - cx), int(cy * s - cy); return Z.crop((x, y, x + W, y + H))
def bottom_fade(im, y0=1180):
    """Darken under the captions so the white boxes sit on a calm ground (the picture still runs to the bottom edge)."""
    if 'bf' not in _P:
        a = np.zeros((H, W), np.uint8); r = np.clip((np.arange(H) - y0) / (H - y0), 0, 1); a[:] = (r * 120).astype(np.uint8)[:, None]
        L = Image.new('RGBA', (W, H), (4, 8, 12, 0)); L.putalpha(Image.fromarray(a)); _P['bf'] = L
    im.alpha_composite(_P['bf']); return im
def top_fade(im):
    if 'tf' not in _P:
        a = np.zeros((H, W), np.uint8); r = np.clip(1 - (np.arange(H) - 200) / 420, 0, 1); a[:] = (r * 170).astype(np.uint8)[:, None]
        L = Image.new('RGBA', (W, H), (4, 8, 12, 0)); L.putalpha(Image.fromarray(a)); _P['tf'] = L
    im.alpha_composite(_P['tf']); return im
def dele_cut(h): return R.cut('dele_jump', h)

# ---------------------------------------------------------------- 1. the hook: the Palace volley, filmed vertically from behind Dele
def S_hook(la):
    s = R.open_s(la, 99, 99); men, b = S3.palace_world(s)
    k = sstep(0, 1, (s - 1.0) / 5.0); pz = S3.dele_palace(min(s, S3.S_VOL))['pelvis'][2]
    eye = [-30.0 + 2.5 * k, 2.5, pz - 1.1]; look = [-11.0 + 2 * k, 0.15, 0.5 * pz - 0.6]
    cam = C.cam16(eye, look, foc=1750, cy=900, Wd=W, Hd=H)
    im = C.scene3d(cam, men, [b] if b[0][0] > eye[0] + 1.0 else [], size=(W, H)); top_fade(im); bottom_fade(im)
    if 0.3 < s < S3.S_FLICK + 0.1:
        h = cam.p(S3.dele_palace(s)['head']); label(im, 'DELE · 19', h[0], h[1] - 70, size=40, bg=NAVY, name='dele')
    tt = R.at('Turn')
    if S3.S_FLICK < s < S3.S_VOL + 0.3: stamp(im, 'FLICK', s - S3.S_FLICK, 300, 660, size=62, bg=YEL, fg=INK, rot=-3, name='flick')
    if tt - 0.05 < la < R.at('Volley') - 0.1: stamp(im, 'TURN', la - tt + 0.05, 780, 660, size=62, bg=WHITE, fg=INK, rot=2, name='turn')
    if s > S3.S_VOL - 0.02: stamp(im, 'VOLLEY', s - S3.S_VOL, 300, 660, size=66, bg=GREEN, fg=INK, rot=3, name='vol')
    if s > S3.S_VOL + 0.62: stamp(im, 'GOAL', s - S3.S_VOL - 0.62, 790, 660, size=76, bg=RED, rot=-4, name='goal')
    tc = R.at('Top corner')
    if la > tc - 0.05: stamp(im, 'TOP CORNER', la - tc + 0.05, W / 2, 790, size=58, bg=YEL, fg=INK, rot=-2, name='tc')
    C.illus(im, x=W - 200, y=SAFE_T + 270)
    return im

# ---------------------------------------------------------------- 2. the pair: the real Dele cut-out, the real silhouette slides in at "But"
FEET = 1300
def S_pair(u, la):
    im = shade(pitch9(), 60); Dl = dele_cut(720); drop = R.back_out(u / 0.32, 2.2); us = la - T_BUT + 0.05
    sl = eout(us / 0.36) if us > 0 else 0.0; dx = 540 - 230 * sl; dy = FEET - (1 - drop) * (FEET + 300)
    if u < 0.32:
        for k in range(1, 3): put(im, Dl, dx, dy - k * 60, 1.0, 0.18 / k)
    if sl > 0:
        M = R.mystery(800); put(im, M, W + M.width / 2 - (W + M.width / 2 - 720) * sl, FEET + 10)
        if 0 < us - 0.36 < 0.25: im.alpha_composite(Image.new('RGBA', (W, H), (255, 255, 255, int(110 * (1 - (us - 0.36) / 0.25)))))
    put(im, Dl, dx, dy)
    bottom_fade(im)
    z = 1.0 + 0.05 * sstep(0, 1, us / 5.0) if us > 0 else 1.0
    return zoom9(im, z, 540, 1000)

# ---------------------------------------------------------------- 3 + 7. Harry to camera: his face under the pill, captions on his chest
CX0, CW0 = 258, 790                         # the crop of his 1280x720 camera: his head sits at x ~470-830, y ~140-610
CS = W / CW0; CY0 = 370                     # the crop is drawn 1080 wide from y=352: head top ~555 (under the pill), chin ~1235
class CamSeg:
    def __init__(s, t0):
        s.t0 = t0; s.i = -1; s.cur = None
        s.p = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', f'{max(0.0, t0):.3f}', '-i', CAMF, '-vf', f'fps={FPS}', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                               stdout=subprocess.PIPE)
    def get(s, t):
        want = int(round((t - s.t0) * FPS))
        while s.i < want:
            b = s.p.stdout.read(1280 * 720 * 3)
            if len(b) < 1280 * 720 * 3: break
            s.i += 1
            if s.cur is None or np.frombuffer(b, np.uint8)[::997].mean() > 10: s.cur = b      # hold his last frame over the black fills between takes
        return Image.frombytes('RGB', (1280, 720), s.cur) if s.cur else Image.new('RGB', (1280, 720), (30, 30, 34))
CAMS = {}
def cam_frame(k, ct):
    if STILL:
        for back in np.arange(0, 2.0, 0.1):
            ff = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{max(0, ct - back):.3f}', '-i', CAMF, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
            if np.frombuffer(ff, np.uint8)[::997].mean() > 10: break
        return Image.frombytes('RGB', (1280, 720), ff)
    c = CAMS.get(k)
    if c is None or ct < c.t0 - 0.01 or ct > c.t0 + (c.i + 3) / FPS + 0.5: c = CAMS[k] = CamSeg(ct)
    return c.get(ct)
_FEATH = None
def S_cam(k, u, la):
    global _FEATH
    fr = cam_frame(k, la - LEAD)
    bg = fr.resize((80, 45), Image.BILINEAR).filter(ImageFilter.GaussianBlur(2)); s = H / 45
    bg = bg.resize((int(80 * s), H), Image.BILINEAR); x = (bg.width - W) // 2; bg = bg.crop((x, 0, x + W, H))
    im = Image.blend(bg, Image.new('RGB', (W, H), (6, 10, 14)), 0.62).convert('RGBA'); bottom_fade(im, 1300)
    z = 1.0 + 0.035 * sstep(0, 1, u / 6.0)           # a slow push-in so the shot is never dead
    pw, ph = int(W * z), int(720 * CS * z)
    P = fr.crop((CX0, 0, CX0 + CW0, 720)).resize((pw, ph), Image.BILINEAR).convert('RGBA')
    if _FEATH is None or _FEATH.size != P.size:
        a = np.full((ph, pw), 255, np.float32); r = np.arange(ph)
        a *= np.clip((ph - 1 - r) / 140, 0, 1)[:, None]; a *= np.clip(r / 50, 0, 1)[:, None]
        _FEATH = Image.fromarray(a.astype(np.uint8))
    P.putalpha(_FEATH); im.alpha_composite(P, (int((W - pw) / 2), int(CY0 - (ph - 720 * CS) * 0.35)))
    if SEGS[k][1] > 100:                              # the stretch line: the verdict lands on "not a stretch"
        ts = T_NOT - 0.05
        if la > ts: stamp(im, 'NOT A STRETCH', la - ts, W / 2, 1405, size=62, bg=YEL, fg=INK, rot=-3, name='nas')
    return im

# ---------------------------------------------------------------- 4. eight in six: a net filling up, six game tiles
_B8 = {}
def S_eight(u, la):
    im = shade(pitch9(), 120); d = ImageDraw.Draw(im)
    if 'b' not in _B8:
        import scenes_long as SL; _B8['b'] = SL.real_ball(46); _B8['net'] = SL._net
    B, net = _B8['b'], _B8['net']
    label(im, 'DEC 2016 TO JAN 2017', W / 2, 620, size=40, bg=NAVY, name='when')
    t0 = word_at('eight', T_AROUND) - 0.15; beat = 0.12
    balls = [(1.0, (la - (t0 + i * beat)) / 0.22) for i in range(8) if la >= t0 + i * beat]
    net(im, 170, 760, 560, 300, balls, 'GOALS', str(len(balls)), YEL, B)
    d = ImageDraw.Draw(im); gx, gy = 200, 1150; t6 = word_at('six', t0) - 0.1
    d.text((W / 2, gy - 50), 'LEAGUE GAMES', font=PX(40), fill=WHITE, anchor='mm', stroke_width=5, stroke_fill=DARK)
    for i in range(6):
        q = (la - (t0 + i * 0.1)) / 0.3; x = gx + i * 118; y = gy
        d.rounded_rectangle((x, y, x + 100, y + 96), 14, outline=(90, 98, 116), width=4, fill=(30, 36, 50))
        if q > 0: stamp(im, str(i + 1), q, x + 50, y + 48, size=48, bg=WHITE, fg=INK, rot=(-3, 2, -2, 3, -1, 2)[i], name=f'g{i}')
    if la > t6 + 0.25: stamp(im, '8 IN 6', la - t6 - 0.25, W / 2, 940, size=120, bg=YEL, fg=INK, rot=-4, name='8in6')
    return im

# ---------------------------------------------------------------- 5. forty: Dele's 40 against Lampard + Gerrard + Beckham
GOLD = (236, 186, 44)
def S_legends(u, la):
    im = shade(pitch9(), 90); d = ImageDraw.Draw(im)
    R.big(im, (W / 2, 610), 'PREMIER LEAGUE GOALS', 40); R.big(im, (W / 2, 660), 'HE HAD A HAND IN, BEFORE 21', 34)
    fuse = sstep(0, 1, (la - T_ALL3) / 0.9)
    dx = 300 - 0 * fuse; put(im, dele_cut(520), dx, 1240, R.back_out(u / 0.4))
    q = sstep(0, 1, (la - word_at('40', T_BEFORE) + 0.1) / 1.0)
    if q > 0: R.big(im, (780, 800), str(int(round(40 * q))), int(110 + 80 * eout(q)), YEL) if la < T_DELE3 - 0.2 else None
    xs = [640, 800, 960]
    for i, (nm, n, kit, tl) in enumerate([('LAMPARD', 15, R.KIT_L, T_LAMP), ('GERRARD', 13, R.KIT_G, T_GERR), ('BECKHAM', 12, R.KIT_B, T_BECK)]):
        qq = la - tl + 0.1
        if qq <= 0: continue
        S = R.man_sprite(S3.STAND, kit, f'legv{i}', 230); sc = R.back_out(qq / 0.4) * (1 - 0.12 * fuse)
        x = xs[i] + (800 + (i - 1) * 50 - xs[i]) * fuse
        if fuse > 0.85: S = C.tint(S, 0.6, 1.0)
        put(im, S, x, 1235, sc)
        if fuse < 0.5:
            label(im, nm, x, 985, size=19, bg=DARK, name=f'ln{i}')
            R.big(im, (x, 925), str(n), 62, WHITE)
    if fuse > 0.95:
        stamp(im, '15 + 13 + 12 = 40', la - T_ALL3 - 0.9, 790, 950, size=46, bg=WHITE, fg=INK, rot=-2, name='sum')
        if la > T_DELE3 - 0.2:                                     # the crown drops on Dele
            k = eout((la - T_DELE3 + 0.2) / 0.5); cx, cy = dx, 600 + 95 * k
            cr = [(cx - 80, cy + 55), (cx - 80, cy - 10), (cx - 44, cy + 18), (cx, cy - 36), (cx + 44, cy + 18), (cx + 80, cy - 10), (cx + 80, cy + 55)]
            ImageDraw.Draw(im).polygon(cr, fill=GOLD, outline=DARK, width=6)
            stamp(im, '40 = 40', la - T_DELE3 - 0.2, 790, 800, size=90, bg=YEL, fg=INK, rot=3, name='eq')
    bottom_fade(im); return im

# ---------------------------------------------------------------- 6. Bellingham v Dele at 20, 3D, filmed for vertical
def S_bell(u, la):
    dur = SEGS[5][2] - SEGS[5][1]; br = 1.2 * math.sin(u * 1.8)
    pd = dict(S3.M_FOLD); pd['pitch'] += br; pb = dict(S3.ARMS_WIDE); pb['pitch'] += br
    JD = S3.skeleton7(pd, (-30.0, -1.1), 180); JB = S3.skeleton7(pb, (-30.0, 1.15), 180)
    k = sstep(0, 1, u / dur)
    cam = C.cam16([-35.6 + 0.4 * k, 1.0, 0.0], [-30.0, 1.0, 0.0], foc=1420 + 50 * k, cy=930, Wd=W, Hd=H)
    im = C.scene3d(cam, [S3.ped(JD, 'dele', 'dele'), S3.ped(JB, 'bell', 'bell')], [], size=(W, H)); top_fade(im)
    xd, xb = cam.p(JD['head'])[0], cam.p(JB['head'])[0]
    def rising(x, n, tot, t0, col):
        q = sstep(0, 1, (la - t0) / 1.2)
        if q <= 0: return
        y = 640 + 90 * (1 - eout(min(1, (la - t0) / 0.5)))
        label(im, f'{int(round(n * q))}', x, y, size=120, fg=col, name=f'n{n}')
        ImageDraw.Draw(im).text((x, y + 82), f'IN {tot} GAMES', font=PX(32), fill=WHITE, anchor='mm', stroke_width=5, stroke_fill=DARK)
    rising(xb, 19, 28, word_at('19', T_BELL) - 0.1, WHITE)
    rising(xd, 18, 37, word_at('18', T_D20) - 0.1, YEL)
    label(im, 'DELE · 16/17', xd, 1200, size=34, bg=NAVY, name='dn'); label(im, 'BELLINGHAM · 23/24', xb, 1200, size=34, bg=(70, 60, 30), name='bn')
    if la > word_at('aged', T_BELL) - 0.1: stamp(im, 'BOTH AT 20', la - word_at('aged', T_BELL) + 0.1, W / 2, 1010, size=50, bg=GREEN, fg=INK, rot=-2, name='at20')
    C.illus(im, x=W - 200, y=SAFE_T + 270)
    return im

# ---------------------------------------------------------------- 8. the end card, then the rewind to frame 0
def tifo_box(d, txt, cx, cy, size, bg, fg):
    f = PX(size); w = d.textlength(txt, font=f); d.rectangle([cx - w / 2 - 34, cy - size * 0.82, cx + w / 2 + 34, cy + size * 0.82], fill=bg)
    d.text((cx, cy), txt, font=f, fill=fg, anchor='mm')
def S_end(u):
    im = shade(pitch9(), 120)
    put(im, dele_cut(500), 300, 1440, R.back_out(u / 0.35)); put(im, R.bell_real(470), 780, 1448, R.back_out((u - 0.1) / 0.35))
    k = R.back_out((u - 0.2) / 0.3)
    L = Image.new('RGBA', (W, 420), (0, 0, 0, 0)); dl = ImageDraw.Draw(L)
    tifo_box(dl, 'FULL VIDEO', W / 2, 100, 100, WHITE, INK); tifo_box(dl, 'ON THE CHANNEL', W / 2, 270, 80, GREEN, WHITE)
    L = L.rotate(-2, resample=Image.BICUBIC)
    if k > 0.02: C.paste_at(im, L, k, W / 2, 790)
    return zoom9(im, 1.0 + 0.03 * sstep(0, 1, u / 3.0), 540, 1000)
REW_SRC = None
def rew_times():
    """Times the rewind flicks back through: one per non-camera segment, newest first, ending on 0."""
    out = []
    for k in range(len(SEGS) - 2, -1, -1):
        if SEGS[k][0] == 'cam': continue
        n = len(SEGS[k][0]); dur = SEGS[k][2] - SEGS[k][1]
        out += [START[k] + dur * 0.7, START[k] + dur * 0.3]
    return out
def rewind(T):
    """0.9 s: the picture scrubs backwards (◀◀, scan lines, a sideways smear), the bar runs back, and the last frame IS frame 0."""
    p = (T - T_REW) / REW; ts = rew_times(); n = len(ts)
    if p >= 1 - 1.5 / (REW * FPS): return frame0(), 0.0
    j = min(n - 1, int(sstep(0, 1, p) * n)); src = ts[j]
    im = R.rgba(scene_at(src)); bar_t = src
    sm = 1 - abs(2 * (p * n - int(p * n)) - 1)
    a = np.asarray(im.convert('RGB')).copy(); a[::4] = (a[::4] * 0.55).astype(np.uint8)
    im = Image.fromarray(a).convert('RGBA')
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ds = ImageDraw.Draw(sh)
    for ox in (0, 95): ds.polygon([(W / 2 - 95 + ox, 760), (W / 2 + ox, 700), (W / 2 + ox, 820)], fill=(255, 255, 255, 230), outline=DARK, width=6)
    if sm > 0.2: im = Image.blend(im.convert('RGB'), im.convert('RGB').resize((W // 10, H), Image.BILINEAR).resize((W, H), Image.BILINEAR), 0.45 * sm).convert('RGBA')
    im.alpha_composite(sh); return im, bar_t

# ---------------------------------------------------------------- chapter bar + pill (timer_bar2 look)
def icon(name):
    if name not in _P:
        if name == 'dele':
            c = Image.open(f'{R.SRC}/dele_jump.png').convert('RGBA'); _P[name] = outline(pad(sized(c.crop(c.getchannel('A').getbbox()), 92), 8), 4)
        elif name == 'q': _P[name] = R.mystery(150)
        else: _P[name] = outline(pad(R.bell_real(150), 6), 4)
    return _P[name]
def pill(im, y, size=40):
    d = ImageDraw.Draw(im); f = PX(size); tw = d.textlength('KNOWITBALL', font=f); pw = tw + 64; x = W / 2 - pw / 2
    d.rounded_rectangle([x, y, x + pw, y + size * 1.6], radius=size * 0.8, fill=DARK); d.text((W / 2, y + size * 0.8), 'KNOWITBALL', font=f, fill=WHITE, anchor='mm')
def bar(im, Tb):
    d = ImageDraw.Draw(im); X0, X1, Y = 90, 990, BAR_Y; Lw = X1 - X0; TT = T_REW
    named = Tb >= START[5] + 0.4
    ct = [c[1] for c in CHAP]; labs = [c[0] for c in CHAP[:3]] + ['Bellingham' if named else '???']
    cur = max(i for i in range(4) if Tb >= ct[i] or i == 0)
    d.rounded_rectangle([X0 - 6, Y - 6, X1 + 6, Y + 40], radius=23, fill=DARK); d.rounded_rectangle([X0, Y, X1, Y + 34], radius=17, fill=(54, 60, 72))
    fx = X0 + Lw * min(1, Tb / TT); d.rounded_rectangle([X0, Y, max(X0 + 34, fx), Y + 34], radius=17, fill=GREEN)
    for i, (c, lab) in enumerate(zip(ct, labs)):
        cx = X0 + Lw * c / TT
        if i: d.ellipse([cx - 13, Y + 4, cx + 13, Y + 30], fill=WHITE if Tb >= c else (120, 128, 142), outline=DARK, width=4)
        nx = X0 + Lw * (ct[i + 1] if i + 1 < 4 else TT) / TT; on = i == cur
        f = PX(28 if on else 22); w = d.textlength(lab, font=f); d.text(((cx + nx) / 2 - w / 2, Y + 46), lab, font=f, fill=WHITE if on else (170, 178, 190), stroke_width=4, stroke_fill=DARK)
    ic = icon('bell' if named else 'q') if cur == 3 else icon('dele')
    icx = min(max(fx, X0 + 50), X1 - 40); s = min(1.0, 96 / ic.height)
    C.paste_at(im, ic, s, icx, max(SAFE_T + ic.height * s / 2 + 2, Y + 16 - ic.height * s * 0.42))
    pill(im, PILL_Y - 2, 30)

# ---------------------------------------------------------------- captions (Tifo boxes, the latest spoken word green)
def blocks():
    out = []
    for k, (kind, a, b) in enumerate(SEGS):
        if kind == 'end': continue
        ws = []
        for w, x, y in WS:
            if not (a - 0.02 <= x < b - 0.05): continue
            w = FIX.get(w, w)
            if kind == 'pair' and w == 'Alli.': w = 'Alli?'                     # it is a question
            if kind == 'legends' and abs(x - T_GERR) < 0.3 and w.startswith('30'): w = '13' + w[2:]   # whisper hears "13" as "30"
            ws.append((w, L2S(k, x), L2S(k, y)))
        ws2 = []
        for w, x, y in ws:
            if w.startswith('-') and ws2: ws2[-1] = (R._fixw(ws2[-1][0] + w), ws2[-1][1], y)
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
    cur_w = said[-1] if said else None
    for li, ln in enumerate(blk):
        size = 62; f = PX(size); txt = ' '.join(w for w, _, _ in ln)
        while d.textlength(txt, font=f) > 950: size -= 2; f = PX(size)
        w = d.textlength(txt, font=f); x = W / 2 - w / 2; y = CAP_Y + li * 96
        d.rectangle((x - 24, y - 8, x + w + 24, y + 84), fill=WHITE)
        for wd, a, b in ln:
            d.text((x, y), wd, font=f, fill=(20, 150, 70) if (wd, a) == cur_w else INK); x += d.textlength(wd + ' ', font=f)

# ---------------------------------------------------------------- frames
def scene_at(T):
    i, u = seg_at(min(T, T_REW - 1e-3)); kind, a, b = SEGS[i]; u = min(u, b - a); la = a + u
    if kind == 'hook': im = S_hook(la)
    elif kind == 'pair': im = S_pair(u, la)
    elif kind == 'cam': im = S_cam(i, u, la)
    elif kind == 'eight': im = S_eight(u, la)
    elif kind == 'legends': im = S_legends(u, la)
    elif kind == 'bell': im = S_bell(u, la)
    else: im = S_end(u)
    if i > 0 and u < 0.2: im = zoom9(R.rgba(im), 1 + 0.04 * (1 - eout(u / 0.2)))      # a small punch on every hard cut, no sound
    return im
F0 = None
def frame0():
    global F0
    if F0 is None:
        im = R.rgba(scene_at(0.0)); bar(im, 0.0); caption(im, 0.0); F0 = im
    return F0.copy()
def frame(T):
    if T >= T_REW: im, tb = rewind(T)
    else: im, tb = R.rgba(scene_at(T)), T
    im = R.rgba(im)
    if T < T_REW or tb > 0: bar(im, tb)
    if T < T_REW: caption(im, T)
    return im.convert('RGB')

# ---------------------------------------------------------------- sound: his voice (chain + room tone), music, the few real effects, -14 LUFS
SFX = f'{REC}/v31v7sfx'
def mix(out):
    vparts = []; tmp = out + '.v'; os.makedirs(tmp, exist_ok=True)
    for k, (kind, a, b) in enumerate(SEGS):
        f = f'{tmp}/{k}.wav'
        if kind == 'end': subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', f'{b - a + REW:.3f}', f], check=True)
        else: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{max(0, a - LEAD):.3f}', '-t', f'{b - a:.3f}', '-i', CAMF, '-vn', '-ac', '1', '-ar', '48000',
                              '-af', f'apad,atrim=0:{b - a:.3f},afade=t=in:d=0.015,afade=t=out:st={b - a - 0.015:.3f}:d=0.015', f], check=True)
        vparts.append(f)
    open(f'{tmp}/l.txt', 'w').write(''.join(f"file '{p}'\n" for p in vparts))
    voice = f'{tmp}/voice.wav'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{tmp}/l.txt', voice], check=True)
    tv = L2S(0, R.at('Volley')) - 0.9 + 0.02 + 0.0
    sv = S3.S_VOL; tvol = L2S(0, R.at('Volley') + 0.02)               # the strike, on "Volley"
    ev = [(tvol - 0.02, 'kick.mp3', 0.30), (tvol + 0.6, 'goal-net.mp3', 0.25), (tvol + 0.62, 'crowd-cheer-small.mp3', 0.20),
          (L2S(1, T_BUT) + 0.36, 'boom_sting.mp3', 0.22)]
    ev = [(t, n, v) for t, n, v in ev if os.path.exists(f'{SFX}/{n}')]
    music = f'{REC}/v31long/v4/musicB.mp3'; rt = R.room_tone()
    inputs = ['-i', voice, '-stream_loop', '-1', '-i', music]; n = 2
    fl = (f'[0:a]aresample=48000,{R.VOICE_CHAIN},apad,atrim=0:{TOTAL:.2f}[v];[v]asplit[v1][v2];'
          f'[1:a]aresample=48000,aformat=channel_layouts=mono,volume=0.22,atrim=0:{TOTAL:.2f},afade=t=out:st={T_REW - 0.6:.2f}:d={REW + 0.55:.2f}[m];'
          f'[m][v2]sidechaincompress=threshold=0.015:ratio=8:attack=5:release=650:knee=4[md]'); base = ['[v1]', '[md]']
    if rt: inputs += ['-stream_loop', '-1', '-i', rt]; fl += f';[{n}:a]aresample=48000,aformat=channel_layouts=mono,atrim=0:{TOTAL:.2f},volume=0.8[rt]'; n += 1; base.append('[rt]')
    for k, (t, nm, vol) in enumerate(ev):
        inputs += ['-i', f'{SFX}/{nm}']; fl += f';[{n + k}:a]aresample=48000,aformat=channel_layouts=mono,volume={vol},adelay={int(max(0, t) * 1000)}[s{k}]'; base.append(f'[s{k}]')
    fl += f";{''.join(base)}amix=inputs={len(base)}:normalize=0[a]"
    raw = f'{tmp}/raw.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', fl, '-map', '[a]', '-ac', '2', '-ar', '48000', raw], check=True)
    R.loudnorm2(raw, out, ['-c:a', 'aac', '-b:a', '192k'])
    import shutil; shutil.rmtree(tmp)

STILL = False
def render_part(args):
    k, f0_, f1_, out = args
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                          '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-pix_fmt', 'yuv420p', out], stdin=subprocess.PIPE)
    for fi in range(f0_, f1_): p.stdin.write(frame(fi / FPS).tobytes())
    p.stdin.close(); p.wait(); return out

if __name__ == '__main__':
    print('segments:', [(s[0], round(START[k], 2), round(s[2] - s[1], 2)) for k, s in enumerate(SEGS)], 'total', round(TOTAL, 2))
    if '--still' in ARGV:
        STILL = True; outd = opt('--dir', D)
        for t in [float(x) for x in opt('--still').split(',')]: frame(t).save(f'{outd}/v2_still_{t:05.2f}.jpg', quality=85)
        print('stills in', outd); sys.exit()
    out = opt('--out', f'{D}/v50-dele-short-explainer-v2.mp4'); J = int(opt('--jobs', '4')); n = int(round(TOTAL * FPS))
    tmp = f'{D}/short2parts'; os.makedirs(tmp, exist_ok=True)
    jobs = [(k, n * k // J, n * (k + 1) // J, f'{tmp}/p{k}.mp4') for k in range(J)]
    from multiprocessing import Pool
    with Pool(J) as pool: parts = pool.map(render_part, jobs)
    open(f'{tmp}/l.txt', 'w').write(''.join(f"file '{p}'\n" for p in parts)); mix(f'{tmp}/a.m4a')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{tmp}/l.txt', '-i', f'{tmp}/a.m4a', '-map', '0:v', '-map', '1:a',
                    '-c', 'copy', '-shortest', '-movflags', '+faststart', out], check=True)
    import shutil; shutil.rmtree(tmp); print('done', out, round(TOTAL, 1))
