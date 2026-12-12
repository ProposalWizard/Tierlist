"""v50 Dele, script v4: the YouTube long cut (1920x1080, 30 fps), timed to whoever reads the script.

  python3 render_v4.py                      preview: the ElevenLabs guide voice (vo_v4.py) + grey "HARRY ON CAMERA" stand-ins
  python3 render_v4.py --cam harry.mp4      the real cut: transcribes his take (faster_whisper word times), matches the words
                                            to the script, times every scene to his reading, shows him full screen on [CAM]
                                            lines (and in a corner on the comments), and uses his camera sound as the voice.
  extra: --still 3,40.5   (frames only)   --jobs 4   --out <file.mp4>

Every scene is f(t, u, dur): t = seconds on the final timeline, u = seconds into the shot. Times come from at(phrase).
No captions (Harry: no permanent big captions). Third-party photos stay in .recordings, never in git."""
import os, sys, re, json, math, subprocess, difflib, shutil
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
import scenes3d as S3
import fx, vo_v4
import core_long as C
from core_long import stamp, label, sstep, eout, PX, DARK, INK, outline, outline2, pad, sized, clean, trim, tint, fit_q, silhouette
from men3d import draw_men7, skeleton7, Cam as Cam3

REC = os.path.abspath(os.path.join(HERE, '../../../../../.recordings'))
D = f'{REC}/v50-dele'; OUT, SRC, PL = f'{D}/out', f'{D}/src', f'{REC}/pl-dele-post'
W, H, FPS = 1920, 1080, 30
WHITE, GREEN, YEL, GREY, RED, NAVY, GOLD = (255, 255, 255), (52, 208, 88), (255, 214, 40), (150, 156, 168), (220, 38, 38), (19, 34, 74), (214, 172, 60)
LEAD = 1.5          # the 3D runs this long before the first word
ARG = sys.argv
def opt(k, d=None): return ARG[ARG.index(k) + 1] if k in ARG else d
CAMFILE = opt('--cam')

# ================================================================== words -> times
PARAS = vo_v4.paragraphs(); TEXT = vo_v4.text()
WORDS = [(m.start(), m.end(), m.group()) for m in re.finditer(r"\S+", TEXT)]
def norm(w): return re.sub(r"[^a-z0-9]", "", w.lower())
def guide_times():
    al = json.load(open(f'{D}/vo4/align.json')); assert ''.join(al['chars']) == TEXT, 'guide voice is for another script: rerun vo_v4.py'
    return [(al['start'][a], al['end'][b - 1]) for a, b, _ in WORDS]
def cam_times(wav):
    cache = wav + '.words.json'
    if os.path.exists(cache): ws = json.load(open(cache))
    else:
        from faster_whisper import WhisperModel
        print('   transcribing the camera (faster_whisper small.en) ...', flush=True)
        m = WhisperModel('small.en', device='cpu', compute_type='int8')
        import soundfile as sf; aud, _sr = sf.read(wav, dtype='float32')
        segs, _ = m.transcribe(aud, word_timestamps=True, condition_on_previous_text=False, vad_filter=False)   # a prompt made it skip real lines and repeat old ones
        ws = [(w.word, w.start, w.end) for s in segs for w in s.words]; json.dump(ws, open(cache, 'w'))
    # whisper invents words in the silent no-voice gaps ("For me," in the stats gap): drop any word that sits on silence, or
    # the matcher pins the script to them and every graphic after it runs early (Harry 11 Dec: "the stats getting sped through")
    import soundfile as sf; _aud, _sr = sf.read(wav, dtype='float32')
    def _loud(a, b):
        x = _aud[int(max(0, a - 0.05) * _sr):int((b + 0.05) * _sr)]; return float(np.sqrt((x ** 2).mean())) if len(x) else 0.0
    ws = [w for w in ws if _loud(w[1], w[2]) >= 2e-3]
    # whisper may split/merge words ("2016/17"); match on normalised tokens, interpolate the gaps
    A = [norm(w) for _, _, w in WORDS]; B = [norm(w[0]) for w in ws]
    sm = difflib.SequenceMatcher(None, A, B, autojunk=False); T = [None] * len(A)
    for a, b, n in sm.get_matching_blocks():
        for k in range(n): T[a + k] = (ws[b + k][1], ws[b + k][2])
    got = sum(x is not None for x in T); print(f'   matched {got}/{len(A)} script words to the take ({100 * got / len(A):.0f}%)')
    if got < len(A) * 0.6: print('!! under 60% matched: he may have gone off script; check the contact sheet')
    known = [i for i, x in enumerate(T) if x]
    for i in range(len(T)):
        if T[i] is None:
            lo = max([k for k in known if k < i], default=None); hi = min([k for k in known if k > i], default=None)
            if lo is None: T[i] = (T[hi][0] - 0.3 * (hi - i), T[hi][0] - 0.3 * (hi - i) + 0.25)
            elif hi is None: T[i] = (T[lo][1] + 0.3 * (i - lo), T[lo][1] + 0.3 * (i - lo) + 0.25)
            else:
                f = (i - lo) / (hi - lo); s = T[lo][1] + (T[hi][0] - T[lo][1]) * f; T[i] = (s, s + 0.2)
    return T

if CAMFILE:
    sys.path.insert(0, os.path.abspath(os.path.join(HERE, '../../v31-cunha-slip/long')))
    import facecam
    INFO = facecam.probe(CAMFILE); _st = os.stat(CAMFILE)
    WORK = f"{D}/cam4/{os.path.basename(CAMFILE)}_{_st.st_size}".replace(' ', '_'); os.makedirs(WORK, exist_ok=True)
    VOICE = f'{WORK}/voice.wav'
    if not os.path.exists(VOICE): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', CAMFILE, '-vn', '-ac', '1', '-ar', '16000', VOICE], check=True)
    WT = cam_times(VOICE)
    LEAD = max(0.0, 0.4 - WT[0][0])          # v7 Frame.io 0:00 "cut": straight in, 0.4 s of 3D before "Flick"
    VDUR = INFO['dur']
else:
    WT = guide_times(); VDUR = WT[-1][1] + 0.5
WT = [(a + LEAD, b + LEAD) for a, b in WT]
C2W = {}
for k, (a, b, _) in enumerate(WORDS):
    for c in range(a, b): C2W[c] = k
def at(phrase, off=0.0, nth=0):
    i = -1
    for _ in range(nth + 1):
        i = TEXT.find(phrase, i + 1); assert i >= 0, phrase
    while i not in C2W: i += 1
    return WT[C2W[i]][0] + off
def at_end(phrase):
    i = TEXT.find(phrase); assert i >= 0, phrase; j = i + len(phrase) - 1
    while j not in C2W: j -= 1
    return WT[C2W[j]][1]
POFF = []; o = 0
for p in PARAS: POFF.append(o); o += len(p[2]) + 2
def p_start(p): return WT[C2W[POFF[p]]][0]
def p_end(p): return WT[C2W[POFF[p] + len(PARAS[p][2]) - 1]][1]
TOTAL = p_end(len(PARAS) - 1) + 1.6
if CAMFILE: TOTAL = VDUR + LEAD + 0.8

# old v2 phrases the shared scenes ask for -> where they are in v4 (None = never fires)
OLD = {'Garth Crooks': 'Garth Crooks said', 'Lane, two headers': 'two headers against', 'both from Eriksen': None,
       'finished that run': 'and Dele ended it', 'two goals against': 'two against Real Madrid', 'against the team': 'a team that had just won',
       'eight goals in six': 'eight in six', 'Player of the Month': None, 'nineteen league goals': 'nineteen league goals',
       'eighteen in thirty': 'eighteen in thirty-seven', "I'll give him": "I'll give him", 'three Bundesliga': 'three Bundesliga',
       'one season of top': 'one season of top', 'imitating': None}
OVR = {}
def AT(ph):
    if ph in OVR: return OVR[ph]
    n = OLD.get(ph, 'MISSING')
    if n is None or n == 'MISSING': return 1e9
    return at(n)
S3.AT = AT

# ================================================================== helpers
def back_out(x, s=1.9):
    x = min(1, max(0, x)) - 1; return 1 + x * x * ((s + 1) * x + s)
def rgba(im): return im.convert('RGBA') if im.mode != 'RGBA' else im
def zoom_c(im, s, cx=W / 2, cy=H / 2):
    if abs(s - 1) < 1e-3: return im
    w, h = int(W * s), int(H * s); Z = im.resize((w, h), Image.BILINEAR); x, y = int(cx * s - cx), int(cy * s - cy); return Z.crop((x, y, x + W, y + H))
def big(im, xy, txt, size, col=WHITE, anchor='mm', sw=None):
    ImageDraw.Draw(im).text(xy, txt, font=PX(size), fill=col, anchor=anchor, stroke_width=sw or max(4, size // 14), stroke_fill=DARK)
def credit(im, t='Photos: Premier League / Tottenham Hotspur'):
    ImageDraw.Draw(im).text((W - 30, H - 30), t, font=PX(20), fill=(225, 228, 234), anchor='rs', stroke_width=3, stroke_fill=DARK)
_PITCH = None
def pitch():
    global _PITCH
    if _PITCH is None: _PITCH = fx.grain(C.pitch_real(dim=0.55).convert('RGB')).convert('RGBA')
    return _PITCH.copy()
_CUT = {}
def cut(n, h, ol=8):
    if (n, h) not in _CUT:
        c = Image.open(f'{SRC}/{n}.png').convert('RGBA'); c = c.crop(c.getchannel('A').getbbox()); _CUT[(n, h)] = outline(pad(sized(c, h), 10), ol)
    return _CUT[(n, h)]
def put_c(im, L, cx, by, s=1.0, a=1.0):
    """Paste a layer centred on x with its bottom at by."""
    if s <= 0.01: return
    if abs(s - 1) > 1e-3: L = L.resize((max(1, int(L.width * s)), max(1, int(L.height * s))), Image.BILINEAR)
    if a < 0.999: L = C.fade(L, a)
    im.alpha_composite(L, (int(cx - L.width / 2), int(by - L.height)))
_PH = {}
def photo_full(name, u, dur, dim=0.75, sat=1.0):
    if (name, dim, sat) not in _PH:
        p = Image.open(f'{PL}/{name}.jpg').convert('RGB'); s = max(W * 1.1 / p.width, H * 1.1 / p.height)
        p = p.resize((int(p.width * s), int(p.height * s)), Image.LANCZOS); x0, y0 = (p.width - int(W * 1.1)) // 2, (p.height - int(H * 1.1)) // 3
        p = p.crop((x0, y0, x0 + int(W * 1.1), y0 + int(H * 1.1)))
        _PH[(name, dim, sat)] = tint(p, sat, dim).convert('RGB')
    B = _PH[(name, dim, sat)]; k = sstep(0, 1, u / max(1.0, dur)); z = 1.0 + 0.06 * k; cw, ch = B.width / (1.1 * z) * 1.0, B.height / (1.1 * z)
    cx, cy = B.width / 2, B.height / 2
    return B.resize((W, H), Image.BILINEAR, box=(cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2)).convert('RGBA')
_PR = {}
def print_card(name, w=520):
    if (name, w) not in _PR:
        p = Image.open(f'{PL}/{name}.jpg').convert('RGB'); p = p.resize((w, int(p.height * w / p.width)), Image.LANCZOS)
        L = Image.new('RGBA', (p.width + 28, p.height + 28), (250, 250, 246, 255)); L.paste(p, (14, 14)); _PR[(name, w)] = C.shadowed(L)
    return _PR[(name, w)]
def pop_print(im, name, q, cx, cy, rot, w=520, qout=None):
    if q <= 0: return
    s = 1.3 - 0.3 * back_out(q / 0.3); r = rot + 8 * (1 - eout(q / 0.3)); L = print_card(name, w)
    if qout is not None and qout > 0: cy = cy + eout(qout / 0.3) * 1200
    L = L.resize((int(L.width * s), int(L.height * s)), Image.BILINEAR).rotate(r, expand=True, resample=Image.BICUBIC)
    im.alpha_composite(L, (int(cx - L.width / 2), int(cy - L.height / 2)))

# ---- 3D men as flat sprites (for the legends, the silhouette, Kane)
_SP = {}
def man_sprite(pose, kit, name, h=700):
    k = (id(pose), name, h)
    if k not in _SP:
        J = skeleton7(pose, (0, 0), 90); p = J['pelvis']
        cam = Cam3([p[0], 1.0, p[2] + 4.2], [p[0], 0.92, p[2]], fov=40, W=900, H=1100, cy=560)
        L = Image.new('RGBA', (900, 1100), (0, 0, 0, 0)); draw_men7(L, cam, [(J, kit, name)], boxes=False)
        a = np.array(L); g = (a[..., 1] > 80) & (a[..., 0] < 60) & (a[..., 2] < 70); a[g, 3] = 0; L = Image.fromarray(a)
        L = L.crop(L.getchannel('A').getbbox()); _SP[k] = sized(L, h)
    return _SP[k]
_MY = {}
def bell_real(w):
    """Bellingham's classic celebration, the REAL photo (El Clasico, arms wide), cut out (BiRefNet; Modric removed), width w."""
    if ('r', w) not in _MY:
        c = Image.open(f'{SRC}/bell_cele_cut.png').convert('RGBA'); c = c.crop(c.getchannel('A').getbbox())
        _MY[('r', w)] = pad(c.resize((w, int(c.height * w / c.width)), Image.LANCZOS), 12)
    return _MY[('r', w)]
def mystery(w=900):
    """The same real photo as a black silhouette: solid black, a soft white outline, a yellow "?" fully inside the chest."""
    if w not in _MY:
        R = bell_real(w); m = R.getchannel('A').filter(ImageFilter.GaussianBlur(1.5)).point(lambda v: 255 if v > 120 else 0).filter(ImageFilter.GaussianBlur(1.0))
        S = Image.new('RGBA', R.size, (16, 18, 24, 255)); S.putalpha(m); S = outline2(S, max(5, w // 150))
        qx, qy, g = fit_q(S, margin=max(4, w // 120), top=int(S.height * 0.42)); S.alpha_composite(g, (int(qx), int(qy))); _MY[w] = S
    return _MY[w]
def bell_full(h):
    """Full-body Bellingham, arms wide (real photo, BiRefNet cut), height h."""
    if ('f', h) not in _MY:
        c = Image.open(f'{SRC}/bell_full_cut.png').convert('RGBA'); c = c.crop(c.getchannel('A').getbbox())
        _MY[('f', h)] = pad(c.resize((int(c.width * h / c.height), h), Image.LANCZOS), 12)
    return _MY[('f', h)]
def mystery_full(h=780):
    if ('mf', h) not in _MY:
        R = bell_full(h); m = R.getchannel('A').filter(ImageFilter.GaussianBlur(1.5)).point(lambda v: 255 if v > 120 else 0).filter(ImageFilter.GaussianBlur(1.0))
        S = Image.new('RGBA', R.size, (16, 18, 24, 255)); S.putalpha(m); S = outline2(S, 6)
        qx, qy, g = fit_q(S, margin=8, top=int(S.height * 0.22)); S.alpha_composite(g, (int(qx), int(qy))); _MY[('mf', h)] = S
    return _MY[('mf', h)]
def bell_fill_full(h, q):
    S, R = mystery_full(h), bell_full(h); out = S.copy(); ox, oy = (S.width - R.width) // 2, (S.height - R.height) // 2
    if q <= 0: return out
    m = Image.new('L', R.size, 0); ImageDraw.Draw(m).rectangle([0, int(R.height * (1 - q)), R.width, R.height], fill=255)
    m = m.filter(ImageFilter.GaussianBlur(22)); Rm = R.copy(); Rm.putalpha(Image.fromarray(np.minimum(np.array(R.getchannel('A')), np.array(m))))
    out.alpha_composite(Rm, (ox, oy)); return out
BX, BBOT, BH = 1400, 940, 780          # where Bellingham stands in every shot (Harry's X on v7 at 0:20)
def bell_fill(w, q):
    """The silhouette filling back in to the real photo from the bottom up (the reveal); q 0..1."""
    S, R = mystery(w), bell_real(w); out = S.copy(); ox, oy = (S.width - R.width) // 2, (S.height - R.height) // 2
    if q <= 0: return out
    m = Image.new('L', R.size, 0); ImageDraw.Draw(m).rectangle([0, int(R.height * (1 - q)), R.width, R.height], fill=255)
    m = m.filter(ImageFilter.GaussianBlur(22)); Rm = R.copy(); Rm.putalpha(Image.fromarray(np.minimum(np.array(R.getchannel('A')), np.array(m))))
    out.alpha_composite(Rm, (ox, oy)); return out

# ================================================================== camera (Harry) or the stand-in
class CamReader:
    """Reads Harry's camera in order, one 1920x1080 frame per output frame (output t -> camera t - LEAD)."""
    def __init__(s, t0):
        s.t0 = max(0.0, t0 - LEAD); s.i = -1; s.cur = None
        s.p = subprocess.Popen(['ffmpeg', '-v', 'error', '-ss', f'{s.t0:.3f}', '-i', CAMFILE, '-vf', f'fps={FPS},' + facecam.crop_filter(INFO['w'], INFO['h']),
                                '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], stdout=subprocess.PIPE)
    def get(s, t):
        want = int(round((max(0.0, t - LEAD) - s.t0) * FPS))
        while s.i < want:
            b = s.p.stdout.read(W * H * 3)
            if len(b) < W * H * 3: break
            s.i += 1
            if s.cur is None or np.frombuffer(b, np.uint8)[::997].mean() > 10: s.cur = b      # hold his last frame over the black guide-voice fills
        return Image.frombytes('RGB', (W, H), s.cur).convert('RGBA') if s.cur else Image.new('RGBA', (W, H), (20, 20, 24, 255))
CAMR = None
def cam_img(t, u, dur, line=''):
    if CAMFILE: im = CAMR.get(t)
    else:
        im = Image.new('RGBA', (W, H), (92, 94, 100, 255)); d = ImageDraw.Draw(im)
        d.ellipse([W / 2 - 150, 250, W / 2 + 150, 560], fill=(120, 122, 128)); d.rounded_rectangle([W / 2 - 330, 600, W / 2 + 330, 1100], 160, fill=(120, 122, 128))
        big(im, (W / 2, 160), 'HARRY ON CAMERA', 64, WHITE)
        if line: ImageDraw.Draw(im).text((W / 2, 980), line[:90] + ('...' if len(line) > 90 else ''), font=PX(34), fill=WHITE, anchor='mm', stroke_width=3, stroke_fill=DARK)
    return im
def cam_shot(p, intro=None, punch=False):
    line = PARAS[p][2]
    def f(t, u, dur):
        if intro and u < 0.9:                    # "?" pops on the drained 3D, the screen fades, then him
            if u < 0.55:
                im = rgba(tint(intro(t, 99, 99), 0.0, 0.8)); q = C.q_glyph(330); s = back_out(u / 0.3)
                if s > 0.02: im.alpha_composite(q.resize((int(q.width * s), int(q.height * s))), (int(W / 2 - q.width * s / 2), int(H / 2 - q.height * s / 2)))
                return im.convert('RGB')
            a0 = rgba(tint(intro(t, 99, 99), 0.0, 0.8)).convert('RGB'); im = zoom_c(cam_img(t, u, dur, line), 1.0).convert('RGB')
            return Image.blend(a0, im, min(1.0, (u - 0.55) / 0.35))
        k = sstep(0, 1, u / max(2.0, dur)); z = 1.0 + (0.12 if intro else 0.05) * k
        if punch and u < 0.3: z += 0.25 * (1 - eout(u / 0.3))          # zoom punch in
        im = zoom_c(cam_img(t, u, dur, line), z, W / 2, H * 0.4).convert('RGB')
        if punch and u < 0.12: im = Image.blend(im, Image.new('RGB', (W, H), (255, 255, 255)), 0.7 * (1 - u / 0.12))
        return im
    f.para = p; f.intro = bool(intro)
    return f
def cam_corner(im, t, a=1.0):
    """Harry in a rounded corner window, bottom right."""
    c = cam_img(t, 0, 1).convert('RGB').resize((480, 270), Image.BILINEAR); m = Image.new('L', (480, 270), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, 479, 269], 26, fill=255)
    L = Image.new('RGBA', (496, 286), (255, 255, 255, 0)); ImageDraw.Draw(L).rounded_rectangle([0, 0, 495, 285], 32, fill=(255, 255, 255, 255)); L.paste(c, (8, 8), m)
    y = int(H - 40 - 286 + (1 - eout(a)) * 400); im.alpha_composite(L, (W - 40 - 496, y))

# ================================================================== the scenes
S_FLICK, S_VOL = S3.S_FLICK, S3.S_VOL
def palace(sfun, extra=None):
    def f(t, u, dur):
        S3.warp_palace = lambda tt: sfun(tt, u, dur); im = rgba(S3.palace_main(t, u, dur))
        if extra: extra(im, t, u, dur)
        return im.convert('RGB')
    return f
def open_s(t, u, dur):
    tf, tv = at('Flick'), at('Volley')
    if t < tf: return S_FLICK - (tf - t)
    if t < tv: return S_FLICK + (t - tf) * (S_VOL - S_FLICK) / (tv - tf)
    return S_VOL + (t - tv)
def open_extra(im, t, u, dur):
    if at('Turn') - 0.05 < t < at('Volley') - 0.1: stamp(im, 'TURN', t - at('Turn') + 0.05, 1500, 300, size=54, bg=WHITE, fg=INK, rot=2, name='turn')
    if at('Top corner') - 0.05 < t < at('Nineteen years old') - 0.3: stamp(im, 'TOP CORNER', t - at('Top corner') + 0.05, W / 2, 300, size=64, bg=YEL, fg=INK, rot=3, name='tc')
    a = at('Everyone remembers') - 0.1; e = p_end(1) + 0.3          # after the ball is in the net (Harry: the volley was cut off)
    # (photo pops removed: they showed for < 1 s before the rewind. Rule: nothing on screen for under 1 s)
    if a - 0.1 < t < e + 0.3: credit(im)
def OPEN(t, u, dur):
    S3.warp_palace = lambda tt: open_s(tt, u, dur); im = rgba(S3.palace_main(t, 99, dur))
    z = 1.22 + 0.06 * sstep(0, 1, t / 6.0); im = rgba(zoom_c(im, z, 760, 560))
    a = at('Everyone remembers') - 0.1; e = p_end(1) + 0.3; b = sstep(a - 0.3, a + 0.2, t) * (1 - sstep(e, e + 0.5, t))
    if b > 0.01: im = rgba(Image.blend(im.convert('RGB'), im.convert('RGB').resize((W // 6, H // 6), Image.BILINEAR).resize((W, H), Image.BICUBIC), 0.8 * b))
    C.illus(im)
    if t < 3.4: S3.tag(im, 'PALACE 1-3 SPURS · SELHURST PARK · 23 JAN 2016', y=880)
    open_extra(im, t, u, dur); return im.convert('RGB')
S_END = None
def rewind_s(t, u, dur):
    s_end = open_s(p_start(2), 0, 0)
    q = sstep(0, 1, u / 1.3); return s_end + (S_FLICK + 0.15 - s_end) * q
def rewind(t, u, dur):
    S3.warp_palace = lambda tt: rewind_s(tt, u, dur); im = rgba(zoom_c(rgba(S3.palace_main(t, 99, dur)), 1.28, 760, 560)); C.illus(im)
    if u < 1.3: im = rgba(Image.blend(im.convert('RGB'), zoom_c(im, 1.02).convert('RGB'), 0.4))   # VHS-ish rewind smear
    drain = sstep(0, 1, (t - at('Everyone remembers')) / 2.5); im = rgba(tint(im, 1 - 0.9 * drain, 1 - 0.25 * drain))
    td = at('how good was Dele') - 0.15           # v7 0:05 "motion graphic here of dele alli cutout coming onto the screen"
    if t > td:
        k = t - td; D = cut('dele_jump', 660); s = back_out(k / 0.45, 2.0)
        put_c(im, D, 1380, H + 10 - (1 - min(1, k / 0.35)) * 500, s)
    if u < 1.3:
        d = ImageDraw.Draw(im); d.polygon([(W - 230, 170), (W - 160, 210), (W - 230, 250)], fill=WHITE); d.polygon([(W - 160, 170), (W - 90, 210), (W - 160, 250)], fill=WHITE)
    return im.convert('RGB')

def dele_vs_q(t, u, dur):
    """Cunha style (Harry, 11 Dec): dark pitch; the real Dele cut-out (in match, Spurs kit) drops into the middle with a bounce
    and slides left; the black Bellingham celebration silhouette (real photo, "?" in the chest) slides in on the right; slow push."""
    im = pitch(); D = cut('dele_jump', 860)
    # v7 0:18 "take longer on these motions, alli comes down and moves left by now": drop 0.5 s, hold, slide left by 1.25 s
    drop = back_out(u / 0.5, 2.0); sl = eout((u - 0.75) / 0.5) if u > 0.75 else 0.0
    dx = 960 - (960 - 520) * sl; dy = H + 10 - (1 - drop) * (H + 200)
    if u < 0.5:
        for k in range(1, 3): put_c(im, D, dx, dy - k * 70, 1.0, 0.18 / k)          # a short drop trail
    put_c(im, D, dx, dy)
    tb = at('was the best season') - 0.25           # v7 0:20 "then Bellingham comes in around now ... where the x is and full body"
    if t > tb:
        b = eout((t - tb) / 0.45); M = mystery_full(BH); put_c(im, M, W + M.width / 2 + 20 - (W + M.width / 2 + 20 - BX) * b, BBOT)
        if 0.45 < t - tb < 0.75: im.alpha_composite(Image.new('RGBA', (W, H), (255, 255, 255, int(110 * (1 - (t - tb - 0.45) / 0.3)))))
    credit(im, 'Photos: Premier League / Tottenham Hotspur / LaLiga')
    return zoom_c(im, 1.0 + 0.06 * sstep(0, 1, u / max(2.0, dur)), W / 2, H * 0.62).convert('RGB')
_STC = {}
def stream_card(w):
    if w not in _STC:
        h = int(w * 0.75); S = Image.open(f'{REC}/v50-dele/src/dele_stream.jpg').convert('RGB').resize((w, h), Image.LANCZOS)   # v8: the real stream still, not the POTM cut-out
        dd = ImageDraw.Draw(S); dd.rounded_rectangle([10, 10, 70, 36], 6, fill=RED); dd.text((40, 23), 'LIVE', font=PX(18), fill=WHITE, anchor='mm')
        L = Image.new('RGBA', (w + 28, h + 28), (250, 250, 246, 255)); L.paste(S, (14, 14)); _STC[w] = C.shadowed(L)
    return _STC[w]
def roadmap4(t, u, dur):
    im = fx.tifo_bg().convert('RGBA'); d = ImageDraw.Draw(im)
    keys = [min(at("Dele Alli's twenty-sixteen"), t - u + 0.2), at('The numbers that prove'), at('How he compares'), at('And what happened next')]
    names = ['2016/17 PRIME', 'THE NUMBERS', '? ? ?', 'WHAT HAPPENED NEXT']
    x0, x1, y = 160, W - 160, 830; seg = (x1 - x0) / 4
    d.rounded_rectangle([x0, y, x1, y + 34], 17, fill=(54, 60, 72), outline=DARK, width=4)
    for i in (2, 0, 1, 3):           # part 3 first: Bellingham's arms go BEHIND the pictures next to him (Harry, 11 Dec)
        q = t - keys[i] + 0.15; cx = x0 + seg * (i + 0.5)
        if q > 0:
            s = back_out(q / 0.4); by = 760
            if i == 0: L = print_card('p3', 330)
            elif i == 1: L = cut('dele_potm', 520)
            elif i == 2: L = mystery(860)                 # as tall as the others; the arms reach under the neighbours
            else: L = stream_card(330)                  # v7 0:32 "use the image of him as a streamer"
            if i in (0, 3): L = L.rotate((-4, 3)[i // 3], expand=True, resample=Image.BICUBIC); put_c(im, L, cx, by, s)
            else: put_c(im, L, cx, by + (12 if i == 2 else 0), s)
    for i in range(4):
        q = t - keys[i] + 0.15; cx = x0 + seg * (i + 0.5)
        if q > 0:
            k = eout(q / 0.5); d.rounded_rectangle([x0 + seg * i + 6, y + 5, x0 + seg * i + 6 + (seg - 12) * k, y + 29], 12, fill=GREEN)
            big(im, (cx, y + 90), names[i], 40, YEL if i == 2 else WHITE)
        d = ImageDraw.Draw(im)
        if i: d.line([(x0 + seg * i, y - 6), (x0 + seg * i, y + 40)], fill=DARK, width=6)
    if keys[0] - 0.3 < t: credit(im)
    return zoom_c(im, 1.0 + 0.05 * sstep(0, 1, u / max(2.0, dur)), W / 2, 600).convert('RGB')

_POST = {}
def post_card():
    """The Premier League's post, re-set as a clean card (their words, their reach): name, handle, the line."""
    if 'c' not in _POST:
        L = Image.new('RGBA', (980, 330), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
        d.rounded_rectangle([0, 0, 979, 329], 34, fill=(255, 255, 255, 255), outline=DARK, width=5)
        d.ellipse([40, 40, 140, 140], fill=(56, 0, 60)); d.text((90, 90), 'PL', font=PX(44), fill=WHITE, anchor='mm')
        d.text((165, 62), 'Premier League', font=PX(40), fill=INK, anchor='lm'); d.text((165, 112), '@premierleague', font=PX(30), fill=(110, 118, 130), anchor='lm')
        d.text((50, 215), 'You had to be there.', font=PX(66), fill=INK, anchor='lm')
        d.text((50, 290), '10 photos  ·  Dele Alli, 2016/17', font=PX(28), fill=(110, 118, 130), anchor='lm')
        _POST['c'] = C.shadowed(L)
    return _POST['c']
_GRID = {}
def pl_post_extra(im, t, u, dur):
    """The Premier League post: ten prints land on the left over the replay, then the quote and the reach."""
    a0, e = at('happened next') + 0.65, p_start(7) - 0.3        # the no-voice gap where the post lives
    if t > e + 0.5: return
    out = max(0.0, t - e) / 0.5
    for i in range(10):
        q = (t - a0 - 0.15 - i * 0.12) / 0.3
        if q <= 0: continue
        r, c = divmod(i, 5); L = print_card(f'p{i + 1}', 230); s = 1.0 + 0.5 * (1 - back_out(q))
        L = L.resize((int(L.width * s), int(L.height * s)), Image.BILINEAR).rotate((-4, 3, -2, 5, -3, 2, -5, 3, -2, 4)[i], expand=True, resample=Image.BICUBIC)
        sc = 1 - 0.6 * eout(out); ox, oy = W / 2 + (c - 2) * 250, 330 + r * 330
        L = L.resize((max(1, int(L.width * sc)), max(1, int(L.height * sc))), Image.BILINEAR) if sc < 1 else L
        im.alpha_composite(C.fade(L, 1 - out) if out > 0 else L, (int(W / 2 + (ox - W / 2) * sc - L.width / 2), int(560 + (oy - 560) * sc - L.height / 2 - out * 80)))
    ty = a0 + 0.9          # v7 0:36 "add the premier league tweet of 'you had to be there'"
    if t > ty and out < 1:
        L = post_card(); s = back_out((t - ty) / 0.4) * (1 - 0.3 * eout(out))
        if s > 0.02:
            L2 = L.resize((max(1, int(L.width * s)), max(1, int(L.height * s))), Image.BILINEAR)
            im.alpha_composite(C.fade(L2, 1 - out) if out > 0 else L2, (int(W / 2 - L2.width / 2), int(560 - L2.height / 2 - out * 300)))
    if t > a0 + 1.5 and out < 1: stamp(im, '1,000,000+ VIEWS IN UNDER 10 HOURS', t - a0 - 1.5, W / 2, 860 - out * 900, size=42, bg=YEL, fg=INK, rot=2, name='mil')
    credit(im)
def replay(t, u, dur):
    """The replay waits (creeping) behind a blurred wall of photos; the wall clears and the replay sharpens as he shoots."""
    e = p_start(7) - 0.3; u0 = (S_VOL - 1.1 - 2.7) / 0.58
    ue = u0 * sstep(0, 1, (t - (e - 8)) / 8) if t < e else u0 + (t - e)
    im = rgba(S3.palace_replay(t, ue if ue < 7.5 else 7.5 + (ue - 7.5) % 4.0, dur))
    b = 1 - sstep(e - 0.2, e + 0.7, t)
    if b > 0.01: im = rgba(Image.blend(im.convert('RGB'), im.convert('RGB').resize((W // 6, H // 6), Image.BILINEAR).filter(ImageFilter.GaussianBlur(4)).resize((W, H), Image.BICUBIC), b))
    pl_post_extra(im, t, u, dur)
    tg = at('more individual flair') + 0.35            # v7 0:38 "around the end of the goal pop up real match images of the goal and blur background"
    if t > tg:
        k = sstep(0, 1, (t - tg) / 0.35)
        im = rgba(Image.blend(im.convert('RGB'), im.convert('RGB').resize((W // 8, H // 8), Image.BILINEAR).filter(ImageFilter.GaussianBlur(2)).resize((W, H), Image.BICUBIC), 0.85 * k))
        im = rgba(tint(im, 1.0, 1 - 0.35 * k))
        pop_print(im, 'g_volley', t - tg, 640, 500, -4, 430); pop_print(im, 'g_net', t - tg - 0.35, 1290, 470, 3, 520)
        credit(im, 'Photos: Premier League broadcast')
    return im.convert('RGB')

def freeze_of(fn, tfix, ufix, dfix):
    cache = {}
    def f(t, u, dur):
        if 'im' not in cache: cache['im'] = rgba(fn(tfix, ufix, dfix))
        im = rgba(tint(cache['im'], 1 - 0.95 * sstep(0, 1, u / 0.6), 1 - 0.3 * sstep(0, 1, u / 0.6))); im = zoom_c(im, 1 + 0.05 * sstep(0, 1, u / max(1, dur)))
        tq = at('So how good were his numbers')
        if t > tq - 0.1: q = C.q_glyph(300); s = back_out((t - tq + 0.1) / 0.35); im.alpha_composite(q.resize((max(1, int(q.width * s)), max(1, int(q.height * s)))), (int(W / 2 - q.width * s / 2), int(H / 2 - q.height * s / 2)))
        return im.convert('RGB')
    return f

def numbers_out(t, u, dur):
    """Dele's cut-out; 37, 18 and 7 fly out of him and land on the right."""
    im = pitch(); put_c(im, cut('dele_jump', 900), 470, H + 10, back_out(u / 0.4))
    sx, sy = 520, 430
    for i, (n, l, ph, col) in enumerate([(37, 'LEAGUE GAMES', 'Thirty-seven league', WHITE), (18, 'GOALS', 'Eighteen goals', YEL), (7, 'ASSISTS', 'seven assists', GREEN)]):
        q = t - at(ph) + 0.1
        if q <= 0: continue
        k = eout(q / 0.45); tx, ty = 1020 + i * 330, 430; x, y = sx + (tx - sx) * k, sy + (ty - sy) * k - 160 * math.sin(math.pi * k)
        big(im, (x, y), str(n), int(80 + 100 * k), col); big(im, (tx, 560), l, 40) if k > 0.9 else None
    tm = at('he was a midfielder')
    if t > tm - 0.1: stamp(im, 'A MIDFIELDER', t - tm + 0.1, 1350, 720, size=64, bg=GREEN, fg=INK, rot=-2, name='mid')
    big(im, (1350, 200), '2016/17 · PREMIER LEAGUE', 44)
    return im.convert('RGB')

def pfa(t, u, dur):
    im = pitch(); d = ImageDraw.Draw(im)
    big(im, (W / 2, 200), 'PFA YOUNG PLAYER OF THE YEAR', 58, YEL)
    for i, (n, yr) in enumerate([('p3', '2016'), ('p2', '2017')]):
        q = u - 0.15 - i * 0.45
        if q <= 0: continue
        cx = 620 + i * 680; s = back_out(q / 0.4)
        card = Image.new('RGBA', (500, 700), (0, 0, 0, 0)); cd = ImageDraw.Draw(card)
        cd.rounded_rectangle([0, 0, 499, 699], 30, fill=(16, 22, 34, 235), outline=GOLD, width=8)
        ph = Image.open(f"{PL}/{('p3', 'p2')[i]}.jpg").convert('RGB'); sc = max(460 / ph.width, 560 / ph.height)
        ph = ph.resize((int(ph.width * sc), int(ph.height * sc)), Image.LANCZOS); x0 = (ph.width - 460) // 2; card.paste(ph.crop((x0, 0, x0 + 460, 560)), (20, 20))
        cd.rounded_rectangle([0, 590, 499, 699], 30, fill=GOLD); cd.text((250, 645), yr, font=PX(76), fill=INK, anchor='mm')
        put_c(im, card.rotate((-3, 3)[i], expand=True, resample=Image.BICUBIC), cx, 1000, s)
    credit(im)
    return im.convert('RGB')

KIT_L = dict(S3.KIT['blue']); KIT_G = dict(S3.KIT['red']); KIT_B = dict(S3.KIT['red']); KIT_B['shorts'] = (245, 245, 245)
def legends(t, u, dur):
    im = pitch(); d = ImageDraw.Draw(im)
    big(im, (W / 2, 175), 'PREMIER LEAGUE GOAL INVOLVEMENTS BEFORE 21', 40)
    put_c(im, cut('dele_jump', 470), 560, 790, back_out(u / 0.4))
    q = sstep(0, 1, (t - at('had a hand in forty') + 0.1) / 1.0)
    if q > 0: big(im, (560 + 420 * eout(q), 470), str(int(round(40 * q))), int(90 + 70 * eout(q)), YEL)
    fuse = sstep(0, 1, (t - at('All three of them together')) / 0.9)
    xs = [900, 1220, 1540]; xf = 1430
    for i, (nm, n, kit, ph) in enumerate([('LAMPARD', 15, KIT_L, 'Lampard had fifteen'), ('GERRARD', 13, KIT_G, 'Gerrard thirteen'), ('BECKHAM', 12, KIT_B, 'Beckham twelve')]):
        q = t - at(ph) + 0.1
        if q <= 0: continue
        # v7 1:17 "the final 3 should be around where the box is": they group up top right and grow
        S = man_sprite(S3.STAND, kit, f'leg{i}', 330); x = xs[i] + (1500 + (i - 1) * 120 - xs[i]) * fuse; s = back_out(q / 0.4) * (1 + 0.3 * fuse)
        put_c(im, S, x, 880 - 140 * fuse, s)
        if fuse < 0.5: big(im, (x, 690), f'{nm} {n}', 34, WHITE)
    if fuse > 0.95:
        tq = at('All three of them together') + 0.9; stamp(im, '15 + 13 + 12 = 40', t - tq, 1500, 830, size=50, bg=WHITE, fg=INK, rot=-2, name='sum')
        tc = at('Same as him')
        if t > tc - 0.2:   # the crown drops on Dele
            k = eout((t - tc + 0.2) / 0.5); cx, cy = 560, 150 + 120 * k
            cr = [(cx - 90, cy + 60), (cx - 90, cy - 10), (cx - 50, cy + 20), (cx, cy - 40), (cx + 50, cy + 20), (cx + 90, cy - 10), (cx + 90, cy + 60)]
            d = ImageDraw.Draw(im); d.polygon(cr, fill=GOLD, outline=DARK, width=6)
            stamp(im, '40 = 40', t - tc - 0.2, 900, 470, size=70, bg=YEL, fg=INK, rot=3, name='eq')
    return im.convert('RGB')

def eight(t, u, dur):
    t0 = STARTS_EIGHT[0] + 0.55; OVR['eight goals in six'] = t0 + 0.2
    im = rgba(S3.eight_in_six(t, u, dur)); OVR.pop('eight goals in six', None)
    tl = t0 + 0.2 + 7 * 0.26 + 0.25
    if t > tl: stamp(im, '8 IN 6', t - tl, 1475, 830, size=80, bg=YEL, fg=INK, rot=-3, name='8in6')
    return im.convert('RGB')
STARTS_EIGHT = [0.0]
def slow_s(t, u, dur): return 1.0 + (S_VOL + 1.0 - 1.0) * min(1.0, u / max(1.0, dur - 0.5))
def slow_extra(im, t, u, dur):
    tb = at('Back to goal')
    if t > tb - 0.1 and t < tb + 3.0: stamp(im, 'BACK TO GOAL', t - tb + 0.1, 1450, 420, size=50, bg=WHITE, fg=INK, rot=-2, name='btg')
_SLOW = palace(slow_s, slow_extra)
def SLOW(t, u, dur):
    """The flair paragraph: first half the Palace move in slow motion, second half the replay from behind the goal, slower."""
    h = dur * 0.55
    if u < h: return _SLOW(t, u, h)
    OVR['Garth Crooks'] = 1e9; im = S3.palace_replay(t, (u - h) * 0.75, dur - h); OVR.pop('Garth Crooks', None)
    im = rgba(im)
    if u - h < 0.25: im = rgba(Image.blend(im.convert('RGB'), Image.new('RGB', (W, H), (255, 255, 255)), 0.6 * (1 - (u - h) / 0.25)))
    return im.convert('RGB')

def europe(t, u, dur):
    im = pitch(); big(im, (W / 2, 190), "MOST GOAL INVOLVEMENTS · UNDER-21s · EUROPE'S TOP 5 LEAGUES · 2016/17", 34)
    put_c(im, cut('dele_jump', 700), 330, H, back_out(u / 0.4))
    stamp(im, '1.  DELE ALLI', u - 0.3, 1100, 380, size=90, bg=YEL, fg=INK, rot=-2, name='d')
    for i, (nm, ph) in enumerate([('OUSMANE DEMBÉLÉ', 'More than Dembele'), ('KYLIAN MBAPPÉ', 'Kylian Mbappe')]):
        stamp(im, nm, t - at(ph) + 0.05, 1100, 560 + i * 130, size=60, bg=WHITE, fg=INK, rot=(2, -1)[i], name=nm)
    ImageDraw.Draw(im).text((W - 40, H - 30), 'Source: Opta', font=PX(22), fill=(225, 228, 234), anchor='rs')
    return im.convert('RGB')

def reveal(t, u, dur):
    im = pitch(); put_c(im, cut('dele_jump', 840), 520, H + 10, back_out(u / 0.4))
    q = sstep(0, 1, (u - 0.5) / 0.9)              # the silhouette fills in to the real Bellingham = the reveal
    put_c(im, bell_fill_full(BH, q), BX, BBOT)      # v7 1:57 "Bellingham needs to go up again": full body, same spot as 0:20
    if q >= 1: big(im, (BX, 160), 'BELLINGHAM', 54, GOLD)
    big(im, (520, 200), 'DELE', 58); credit(im, 'Photos: Premier League / Tottenham Hotspur / LaLiga')
    return im.convert('RGB')

_CARD = {}
def card(n):
    if n not in _CARD:
        c = Image.open(f'{OUT}/card_{n}.png').convert('RGBA'); _CARD[n] = c.crop(c.getchannel('A').getbbox())
    return _CARD[n]
def comments_then_vs(t, u, dur):
    im = rgba(S3.bell_vs(t, u, dur)); t0 = p_start(20); e = p_end(20)
    for k, n in enumerate((5, 6)):
        q = t - t0 - k * 1.4
        if q <= 0: continue
        c = card(n); grow = back_out(q / 0.35); shrink = sstep(0, 1, (q - 1.25) / 0.45)
        s = (0.95 - 0.6 * shrink) * grow; cx = W / 2 + (60 + c.width * 0.35 / 2 - W / 2) * shrink + 10
        cy = 560 + (190 + k * (c.height * 0.35 + 18) - 560) * shrink
        if t > e + 1.0: continue
        L = c.resize((max(1, int(c.width * s)), max(1, int(c.height * s))), Image.BILINEAR).rotate((-2, 2)[k] * (1 - shrink), expand=True, resample=Image.BICUBIC)
        im.alpha_composite(L, (int(cx - L.width / 2), int(cy - L.height / 2)))
    # (no facecam corner: v7 1:57 "the facecam doesn't need to cut here")
    return im.convert('RGB')

# ---- part 4 montage: one picture per stop
def club_word(im, txt, u, col=WHITE):
    big(im, (W / 2, 300), txt, int(150 * min(1, back_out(u / 0.3))) or 10, col)
def m_everton(t, u, dur): im = photo_full('p9', u, dur, 0.6); club_word(im, 'EVERTON', u); credit(im); return im.convert('RGB')
def m_besiktas(t, u, dur): im = photo_full('p7', u, dur, 0.55); club_word(im, 'BEŞIKTAŞ', u); credit(im); return im.convert('RGB')
def m_wait(t, u, dur):
    im = fx.tifo_bg().convert('RGBA'); d = ImageDraw.Draw(im); months = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
    n = int(u * 9); cx, cy = W / 2, 560
    d.rounded_rectangle([cx - 230, cy - 230, cx + 230, cy + 250], 30, fill=WHITE, outline=DARK, width=8); d.rounded_rectangle([cx - 230, cy - 230, cx + 230, cy - 110], 30, fill=RED)
    d.text((cx, cy - 170), months[n % 12], font=PX(70), fill=WHITE, anchor='mm'); d.text((cx, cy + 70), str(1 + (n * 7) % 28), font=PX(190), fill=INK, anchor='mm')
    big(im, (W / 2, 200), 'MORE THAN TWO YEARS WITHOUT A GAME', 54)
    return im.convert('RGB')
def m_como(t, u, dur):
    im = pitch(); put_c(im, cut('dele_jump', 760), 620, H + 10, back_out(u / 0.35)); club_word(im, 'COMO', u)
    q = u - 0.4
    if q > 0:
        k = back_out(q / 0.3); R = Image.new('RGBA', (240, 340), (0, 0, 0, 0)); ImageDraw.Draw(R).rounded_rectangle([0, 0, 239, 339], 22, fill=RED, outline=WHITE, width=8)
        R = R.rotate(12 + 10 * (1 - k), expand=True, resample=Image.BICUBIC); put_c(im, R, 1320, 820, k)
        if q > 0.3: big(im, (1320, 900), 'FIRST GAME', 44)
    return im.convert('RGB')
def m_stream(t, u, dur):
    im = Image.new('RGBA', (W, H), (18, 14, 30, 255)); d = ImageDraw.Draw(im)
    d.rounded_rectangle([120, 150, 1320, 900], 24, fill=(36, 30, 56)); d.rounded_rectangle([1360, 150, 1800, 900], 24, fill=(28, 24, 44))
    for i in range(9):
        y = 190 + i * 76 - int(u * 40) % 76
        if 170 < y < 860: d.rounded_rectangle([1390, y, 1390 + 120 + (i * 53) % 230, y + 30], 12, fill=(70, 64, 96))
    put_c(im, cut('dele_potm', 700, 3), 720, 900); d = ImageDraw.Draw(im)
    d.rounded_rectangle([150, 180, 300, 240], 12, fill=RED); d.text((225, 210), 'LIVE', font=PX(36), fill=WHITE, anchor='mm')
    big(im, (720, 960), 'ON A STREAM, AT 30', 48)
    return im.convert('RGB')
def m_kane(t, u, dur):
    """Loose split: Kane with the Ballon d'Or one side, Dele in a gaming chair the other."""
    im = Image.new('RGBA', (W, H), (0, 0, 0, 255)); L = pitch(); m = Image.new('L', (W, H), 0)
    ImageDraw.Draw(m).polygon([(0, 0), (1010, 0), (870, H), (0, H)], fill=255); im.paste(L, (0, 0), m)
    R = Image.new('RGBA', (W, H), (26, 16, 40, 255)); m2 = Image.new('L', (W, H), 0); ImageDraw.Draw(m2).polygon([(1030, 0), (W, 0), (W, H), (890, H)], fill=255); im.paste(R, (0, 0), m2)
    ImageDraw.Draw(im).line([(1020, 0), (880, H)], fill=WHITE, width=10)
    kit = dict(S3.KIT['mate']); kit['shirt'] = kit['socks'] = (236, 236, 240)
    put_c(im, man_sprite(S3.STAND, kit, 'kane', 740), 470, 1040, back_out(u / 0.35))
    d = ImageDraw.Draw(im); bx, by = 470, 560 + 10 * math.sin(u * 3)
    if u > 0.25: d.ellipse([bx - 70, by - 70, bx + 70, by + 70], fill=GOLD, outline=DARK, width=6); d.ellipse([bx - 40, by - 50, bx - 5, by - 15], fill=(250, 230, 150))
    big(im, (470, 200), "KANE · BALLON D'OR", 50, YEL)
    d.rounded_rectangle([1260, 300, 1640, 900], 80, fill=(170, 30, 60), outline=DARK, width=8); d.rectangle([1300, 860, 1600, 940], fill=(40, 40, 50))
    put_c(im, cut('dele_clap', 640, 5), 1450, 1000, back_out((u - 0.2) / 0.35))   # the one clap cut-out left
    big(im, (1450, 200), 'DELE', 50)
    return im.convert('RGB')
def montage():
    parts = [('Everton', m_everton), ('then Besiktas', m_besiktas), ('then waiting more than', m_wait), ('then going to Como', m_como),
             ('and then ending up', m_stream), ('while Harry Kane', m_kane)]
    starts = [at(p) - 0.1 for p, _ in parts]
    def f(t, u, dur):
        i = max([k for k, s in enumerate(starts) if s <= t] or [0]); s0 = starts[i] if t >= starts[0] else t - u
        im = parts[i][1](t, t - s0, 3.0)
        if i and t - s0 < 0.12: im = zoom_c(im, 1 + 0.06 * (1 - (t - s0) / 0.12))
        return im
    return f
def questions():
    """Harry (Frame.io 11 Dec): Poch at the time, then Mourinho, with an in/out graphic; the Gary Neville interview card for
    growing up; training pictures for work ethic."""
    qs = [('Was it Pochettino', 'POCHETTINO OUT · MOURINHO IN'), ('Was it everything', 'GROWING UP'),
          ('Was it work ethic', 'WORK ETHIC?'), ('Or was it just bad luck', 'BAD LUCK?')]
    starts = [at(p) - 0.1 for p, _ in qs]; t_mou = at('Mourinho') - 0.1
    def tag(im, txt, q, cx, cy, col):
        if q <= 0: return
        stamp(im, txt, q, cx, cy, size=64, bg=col, fg=WHITE, rot=-4 if col == RED else 4, name='io' + txt)
    def f(t, u, dur):
        i = max([k for k, s in enumerate(starts) if s <= t] or [0]); s0 = starts[i] if i > 0 else t - u; q = t - s0   # v8: Poch popped in twice (scene start, then the word)
        if i == 0:
            im = fx.tifo_bg().convert('RGBA')
            pop_print(im, 'q_poch', q, 560, 520, -4, 560); tag(im, 'OUT', q - 0.5, 560, 860, RED)
            if t >= t_mou:
                pop_print(im, 'q_mou', t - t_mou, 1380, 500, 4, 400); tag(im, 'IN', t - t_mou - 0.4, 1380, 860, GREEN)
            credit(im, 'Photos: Tottenham Hotspur / Prime Video'); return im.convert('RGB')
        if i in (1, 2):
            im = photo_full(('p7', 'p9')[i - 1], q, 3.0, 0.35, 0.2)
            pop_print(im, ('q_neville', 'q_training')[i - 1], q, W / 2, 470, (-3, 3)[i - 1], 360)
            big(im, (W / 2, 850), qs[i][1], int(84 * min(1, back_out(q / 0.3))) or 10, WHITE)
            credit(im, ('Interview: The Overlap', 'Footage: Dele Alli / social media')[i - 1]); return im.convert('RGB')
        im = photo_full('p1', q, 3.0, 0.5, 0.25); big(im, (W / 2, 850), qs[i][1], int(96 * min(1, back_out(q / 0.3))) or 10, WHITE)
        credit(im); return im.convert('RGB')
    return f
def end_s(t, u, dur): return 2.2 + (S_VOL + 1.4 - 2.2) * sstep(0, 1, u / max(1.0, dur - 0.8))
def end_extra(im, t, u, dur):
    """v7 2:58 "there should be some sort of bellingham thing on screen while talking about him"."""
    a, b = at('So, better than Bellingham') - 0.2, at('And Dele Alli will') - 0.15
    if a < t < b + 0.45:
        k = eout((t - a) / 0.45) * (1 - eout((t - b) / 0.45) if t > b else 1)
        put_c(im, bell_full(700), W + 300 - (W + 300 - 1530) * k, BBOT)
        if k > 0.9: big(im, (1530, 200), 'BELLINGHAM', 50, GOLD)
END = palace(end_s, end_extra)
def FREEDOM(t, u, dur):
    """'You just don't see young players play with that kind of freedom anymore': the flick over his own head, slower."""
    OVR['Garth Crooks'] = 1e9; im = rgba(S3.palace_replay(t, 2.2 + u * 0.55, dur)); OVR.pop('Garth Crooks', None)
    C.illus(im); return im.convert('RGB')
def WRONG(t, u, dur):
    im = fx.tifo_bg().convert('RGBA')                               # v8 note: the Gary Neville podcast picture, as a print
    pop_print(im, 'q_neville_wide', u + 0.3, W / 2, 440, -3, 600)
    big(im, (W / 2, 870), 'SO WHAT WENT WRONG?', int(100 * min(1, back_out(u / 0.35))) or 10, WHITE)
    credit(im, 'Interview: The Overlap'); return im.convert('RGB')


# ================================================================== captions (Harry, Frame.io: "why is there no captions in the whole video now???")
# What he actually said (whisper on his take track), Tifo label, one line at a time, the spoken word green.
CAP_FIX = {'8-6.': '8 in 6.', '8-6': '8 in 6', 'high,': 'hype,', 'high': 'hype', 'Flaick.': 'Flick.', 'Flick': 'Flick.', '1918': '19', 'Gareth': 'Garth', 'Crook': 'Crooks', 'Delhi': 'Dele', 'Deli': 'Dele', 'deli': 'Dele', 'Alley': 'Alli', "Alley's": "Alli's",
           'Ali': 'Alli', 'Dembele': 'Dembélé', 'Mbappe.': 'Mbappé.', 'Mbappe': 'Mbappé', 'play': 'play'}
def _fixw(w):
    if w in CAP_FIX: return CAP_FIX[w]
    import re; m = re.match(r"^(\W*)(.*?)(\W*)$", w); core = m.group(2); key = core[:1].upper() + core[1:]
    return m.group(1) + CAP_FIX[key] + m.group(3) if key in CAP_FIX and CAP_FIX[key][-1:].isalpha() else w
SEQ_FIX = [  # whisper wrote this stretch lower case with no stops (v9 take track): put the sentence back, word for word
    ('play of the year for the second year running around christmas he scored eight in six',      # 'young' falls under the loudness cut
     'Young\u00a0Player of the Year for the second year running. Around Christmas he scored 8 in 6.'),
    ('before he turned 21 Dele had a hand in 40 premier league goals lampard had 15 at that age jerrard 13 becum 12 so all three of them together equals the same amount as Dele Alli but',
     'Before he turned 21, Dele had a hand in 40 Premier League goals. Lampard had 15 at that age, Gerrard 13, Beckham 12. So all three of them together equals the same amount as Dele Alli. But')]
def fix_seq(ws):
    """ws = [(word, a, b)]; replaces whole word runs from SEQ_FIX, keeping each word's times."""
    for old, new in SEQ_FIX:
        o, n = old.split(' '), new.split(' '); assert len(o) == len(n)
        for i in range(len(ws) - len(o) + 1):
            if [w[0] for w in ws[i:i + len(o)]] == o:
                for k in range(len(o)): ws[i + k] = (n[k],) + tuple(ws[i + k][1:])
    return ws
def _caps():
    if not CAMFILE: return []
    raw = json.load(open(VOICE + '.words.json')); ws = []
    import soundfile as sf; aud, sr = sf.read(VOICE, dtype='float32')
    def loud(a, b):                                      # whisper invents words in the silent gaps (no-voice lines): drop them
        x = aud[int(max(0, a - 0.05) * sr):int((b + 0.05) * sr)]; return float(np.sqrt((x ** 2).mean())) if len(x) else 0.0
    for w, a, b in raw:
        w = w.strip()
        if w.startswith('unaccount'): w = w[len('unaccount'):]
        if loud(a, b) < 2e-3: continue
        if not w or w.lower().startswith('newsletter'): continue
        if w.startswith('-') and ws: ws[-1] = (_fixw(ws[-1][0] + w), ws[-1][1], b + LEAD); continue
        ws.append((_fixw(w), a + LEAD, b + LEAD))
    txt = [x[0] for x in ws]
    for i in range(len(ws) - 1):                         # a few whisper slips that span words
        if txt[i] == 'Young' and txt[i + 1] == 'play': ws[i + 1] = ('Player', ws[i + 1][1], ws[i + 1][2])
        if txt[i] == 'are' and txt[i + 1] == 'given': ws[i] = ("I'll", ws[i][1], ws[i][2]); ws[i + 1] = ('give', ws[i + 1][1], ws[i + 1][2])
        if txt[i] == 'twenty-sixteen' and txt[i + 1].rstrip('.,') == 'seventeen':
            ws[i] = ('2016/17' + txt[i + 1][len('seventeen'):], ws[i][1], ws[i + 1][2]); ws[i + 1] = None
    ws = fix_seq([w for w in ws if w])
    d = ImageDraw.Draw(Image.new('L', (1, 1))); f = PX(50); lines, cur = [], []
    for w in ws:
        if cur and (d.textlength(' '.join(x[0] for x in cur + [w]), font=f) > 1150 or cur[-1][0][-1] in '.?!' or w[1] - cur[-1][2] > 0.8):
            lines.append(cur); cur = []
        cur.append(w)
    if cur: lines.append(cur)
    return [(ln, ln[0][1] - 0.08, min(ln[-1][2] + 0.5, ln[-1][1] + 1.0, lines[k + 1][0][1] - 0.08) if k + 1 < len(lines) else ln[-1][2] + 0.6) for k, ln in enumerate(lines)]
CAPS = None
def caption(im, t):
    global CAPS
    if CAPS is None: CAPS = _caps()
    for ln, t0, t1 in CAPS:
        if t0 <= t < t1: break
    else: return
    d = ImageDraw.Draw(im); f = PX(50); txt = ' '.join(w for w, _, _ in ln); tw = d.textlength(txt, font=f)
    x = W / 2 - tw / 2; y = H - 112
    d.rectangle((x - 22, y - 10, x + tw + 22, y + 66), fill=WHITE)
    said = [k for k, (w, a, b) in enumerate(ln) if a - 0.03 <= t]; cur = said[-1] if said else -1
    for k, (w, a, b) in enumerate(ln):
        d.text((x, y), w, font=f, fill=(20, 150, 70) if k == cur else INK); x += d.textlength(w + ' ', font=f)

# ================================================================== the edit: (start time, shot, transition into it)
def P(i): return p_start(i)
SHOTS = [
    (0.0, OPEN, None),
    (P(2) - 0.05, rewind, None),
    (P(3) - 0.35, cam_shot(3, intro=rewind), None),
    (P(4) - 0.1, dele_vs_q, 'flip'),
    (P(5) - 0.1, roadmap4, 'whip'),
    (at('happened next') + 0.8, replay, 'net'),        # pinned to the end of 'what happened next' (a gap line has no words to time it)
    (P(8) - 0.1, S3.chelsea_3d, 'runner'),
    (P(9) - 0.1, S3.real_madrid, 'whip'),
    (P(10) - 0.05, None, None),            # freeze of the Real Madrid board (filled below)
    (P(11) - 0.1, numbers_out, 'net'),
    (P(12) - 0.1, pfa, 'runner'),
    (P(13) - 0.1, eight, 'keeper'),
    (max(P(14) - 0.1, at_end('eight in six') + 0.5), legends, 'flip'),
    (P(16) - 0.1, SLOW, 'ball'),
    (at('Dele wanted the ball') - 0.15, cam_shot(17, punch=True), 'whip'),   # 1:35-1:42 on his face (two Frame.io notes); back (Frame.io 1:37 "this should be facecam"); now hard-cuts out the moment he stops
    (P(17) - 0.1, FREEDOM, None),        # his line over the flick, so his face never jumps from one take to the next
    (P(18) - 0.1, europe, 'runner'),
    (P(19) - 0.1, reveal, 'net'),
    (P(20) + 1.5, comments_then_vs, 'flip'),            # v8 note: his voice starts on the reveal, the reveal plays under 'The comments under every Dele video'
    (P(23) - 0.15, cam_shot(23), 'flip'),
    # (the Everton -> Ballon d'Or montage is cut: v7 2:27 "just cut this section")
    (P(25) - 0.1, WRONG, None),          # was his face: a different take right after another face take = a visible jump
    (P(26) - 0.1, questions(), 'runner'),
    (P(27) - 0.15, cam_shot(27), 'net'),
    (p_end(27) - 0.35, END, None),       # v7 2:50 "the next clip can start showing already": J-cut under his last word
]
for _k in range(len(SHOTS) - 1):                     # Harry 11 Dec: "should instantly transition out here" / "just hard cut it"
    _p = getattr(SHOTS[_k][1], 'para', None)
    if _p is not None:
        _n = SHOTS[_k + 1]; SHOTS[_k + 1] = (max(SHOTS[_k][0] + 0.5, min(_n[0], p_end(_p) + 0.12)), _n[1], None)
# v7 notes: "the transitions are good (like the salt/cunha one - get creative with new ones)". One of each, each fits the
# picture, ~0.5 s, and the next picture always starts before his next line (J-cut). Out of / into his face: hard cuts.
TRK = {europe: 'whip', WRONG: None, FREEDOM: None, dele_vs_q: None, roadmap4: 'iris', replay: 'tear', S3.chelsea_3d: 'runner', S3.real_madrid: 'chalk', numbers_out: 'flap',
       pfa: 'shutter', eight: 'net', legends: 'stripes', SLOW: 'ball', reveal: 'spot', comments_then_vs: 'feed'}
for _k in range(3, len(SHOTS)):
    _s, _f, _tr = SHOTS[_k]
    if _f is None: continue
    _prev_cam = getattr(SHOTS[_k - 1][1], 'para', None) is not None
    if not _prev_cam and _f is not END: _s -= 0.3
    SHOTS[_k] = (max(_s, SHOTS[_k - 1][0] + 0.6), _f, None if (_prev_cam or getattr(_f, 'para', None) is not None) else TRK.get(_f))
# v7 2:22 "again shouldn't show the facecam cut": his face only ever shows ONE take. A face shot starts at the join where his
# take starts and the next picture comes in before the next join (joins = picture cuts in the take track, found by scene change).
def _joins():
    jf = CAMFILE + '.joins.json'                   # written by cam_takes.py: where each take starts in the joined track
    return json.load(open(jf)) if os.path.exists(jf) else []
JOINS = [j + LEAD for j in _joins()] if CAMFILE else []
for _k, (_s, _f, _tr) in enumerate(SHOTS):
    _p = getattr(_f, 'para', None)
    if _p is None or not JOINS or getattr(_f, 'intro', False): continue
    _w = max(_s, p_start(_p) - 0.6) if _s < p_start(_p) - 0.6 else _s     # the take his first face word is in
    _w = at('Dele wanted the ball') if _p == 17 else max(_s, p_start(_p) - 0.05)
    _a = max([j for j in JOINS if j <= _w + 0.05] or [_s]); SHOTS[_k] = (max(_s, _a + 0.04), _f, _tr)
    _b = min([j for j in JOINS if j > _w + 0.3] or [1e9])
    if _k + 1 < len(SHOTS) and SHOTS[_k + 1][0] > _b - 0.04:
        print(f'   face shot {_p}: next picture pulled in to the join at {_b:.2f}'); SHOTS[_k + 1] = (_b - 0.04,) + SHOTS[_k + 1][1:]
_fi = [k for k, s in enumerate(SHOTS) if s[1] is None][0]
_tf = SHOTS[_fi][0]; SHOTS[_fi] = (_tf, freeze_of(S3.real_madrid, _tf, _tf - SHOTS[_fi - 1][0], 99), None)
STARTS = [s for s, _, _ in SHOTS]
STARTS_EIGHT[0] = [s for s, f, _ in SHOTS if f is eight][0]
assert STARTS == sorted(STARTS), [round(s, 2) for s in STARTS]
fx.setup([('1 · 2016/17 PRIME', P(6)), ('2 · THE NUMBERS', P(11)), ('3 · ? ? ?', P(19)), ('4 · WHAT HAPPENED NEXT', P(25))], P(5), TOTAL)
T_REVEAL = [s for s, f, _ in SHOTS if f is reveal][0]
CAM_SHOT = {k for k, (_, f, _) in enumerate(SHOTS) if getattr(f, '__qualname__', '').startswith('cam_shot')}

TR = 0.5
import trans2
TRF = dict(trans2.KINDS); TRF['iris'] = lambda A, B, p: trans2.iris(A, B, p, c0=(520, 300)); TRF['spot'] = lambda A, B, p: trans2.spot(A, B, p, c1=(BX, BBOT - BH * 0.6))
def do_tr(k, A, B, p): return TRF[k](rgba(A), rgba(B), min(1, max(0, p))) if k in TRF else fx.transition(k, A, B, p)
def shot_img(i, t):
    end = STARTS[i + 1] if i + 1 < len(STARTS) else TOTAL
    return rgba(SHOTS[i][1](t, t - STARTS[i], end - STARTS[i]))
def frame(t):
    i = max(k for k, s in enumerate(STARTS) if s <= t); kh = SHOTS[i][2]; kn = SHOTS[i + 1][2] if i + 1 < len(SHOTS) else None
    if kh and i > 0 and t < STARTS[i] + TR / 2: im = do_tr(kh, shot_img(i - 1, t), shot_img(i, t), 0.5 + (t - STARTS[i]) / TR)
    elif kn and t >= STARTS[i + 1] - TR / 2: im = do_tr(kn, shot_img(i, t), shot_img(i + 1, t), 0.5 - (STARTS[i + 1] - t) / TR)
    else: im = shot_img(i, t)                       # (no 0.2 s zoom kick on hard cuts: it made pictures animate twice, v7 2:36)
    im = rgba(im)
    # v7 2:10 "remove the question marks and change it to a gold bellingham text, also the top bar should have belli with his cele"
    fx.CH[2] = ('3 · BELLINGHAM' if t >= T_REVEAL + 1.2 else '3 · ? ? ?', fx.CH[2][1]); fx.ICON_KEY = 'bell' if fx.CH[2][1] <= t < fx.CH[3][1] else 'dele'
    if t > 0.0: fx.top_bar(im, t)
    caption(im, t)
    if t > TOTAL - 0.6: im = rgba(Image.blend(im.convert('RGB'), Image.new('RGB', (W, H)), (t - TOTAL + 0.6) / 0.6))
    return im.convert('RGB')

# ================================================================== render: N slices in parallel, then the sound
def render_part(args):
    global CAMR
    k, n, f0, f1, out = args
    if CAMFILE: CAMR = CamReader(f0 / FPS)
    cmd = ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
           '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for fi in range(f0, f1):
        p.stdin.write(frame(fi / FPS).tobytes())
        if k == 0 and (fi - f0) % 300 == 0: print(f'   slice 0: {fi - f0}/{f1 - f0}', flush=True)
    p.stdin.close(); p.wait(); return out

SFX = f'{REC}/v31v7sfx'
WHOOSH = {'whip': 'whoosh_light.mp3', 'flip': 'whoosh_light.mp3', 'net': 'goal-net.mp3', 'runner': 'whoosh_light.mp3', 'ball': 'kick.mp3', 'keeper': 'whoosh_hit.mp3'}
VOICE_CHAIN = ('highpass=f=80,deesser=i=0.5,equalizer=f=180:t=q:w=1:g=1,equalizer=f=3500:t=q:w=1.2:g=-2,'
               'acompressor=threshold=-22dB:ratio=2:attack=12:release=220:makeup=1')
def room_tone():
    """Harry's own room noise (cut by cam_takes.py from the quietest gap of the raw take), so cuts never drop to digital zero."""
    rt = (CAMFILE or '') + '.roomtone.wav'
    return rt if CAMFILE and os.path.exists(rt) else None
def loudnorm2(src, out, extra=[]):
    """Two-pass loudnorm to -14 LUFS integrated, -1 dBTP."""
    r = subprocess.run(['ffmpeg', '-hide_banner', '-y', '-i', src, '-af', 'loudnorm=I=-16:TP=-1:LRA=11:print_format=json', '-f', 'null', '-'],
                       capture_output=True, text=True).stderr
    m = json.loads(r[r.rindex('{'):r.rindex('}') + 1])
    af = (f"loudnorm=I=-16:TP=-1:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
          f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-af', af, '-ar', '48000', *extra, out], check=True)
def music_bed(music, out, low=0.13, high=0.36):
    """The music under him at 0.13; wherever he is quiet for 0.9 s or more it rises to 0.36 and comes back down as he
    starts again (Harry v7 0:36 / 0:58: "when there is NO voiceover the audio has to fade higher and then back lower again")."""
    import soundfile as sf
    sr = 48000; n = int(TOTAL * sr)
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-stream_loop', '-1', '-i', music, '-t', f'{TOTAL:.2f}', '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True).stdout
    m = np.frombuffer(pcm, np.float32)[:n].copy(); m = np.pad(m, (0, n - len(m)))
    v, vsr = sf.read(VOICE if CAMFILE else f'{D}/vo4/vo.mp3', dtype='float32') if CAMFILE else (np.zeros(16000), 16000)
    if v.ndim > 1: v = v.mean(1)
    hop = vsr // 100; k = len(v) // hop; r = np.sqrt((v[:k * hop].reshape(k, hop) ** 2).mean(1)); talk = r > 0.15 * np.percentile(r, 90)
    on = np.zeros(int(TOTAL * 100) + 1, bool); o = int(round(LEAD * 100)); on[o:o + len(talk)] = talk[:len(on) - o]
    g = np.full(len(on), low)                       # 10 ms steps
    idx = np.flatnonzero(on); gaps = np.diff(np.r_[-1, idx, len(on)]) - 1; starts = np.r_[-1, idx] + 1
    for st, ln in zip(starts, gaps):
        if ln >= 90: g[st + 15:st + ln - 20] = high             # rise 0.15 s after his last word, drop 0.2 s before the next
    w = 35; g = np.convolve(np.r_[np.full(w, g[0]), g, np.full(w, g[-1])], np.ones(w) / w, 'same')[w:-w]   # ~0.35 s ramps
    gain = np.interp(np.arange(n) / sr * 100, np.arange(len(g)), g).astype(np.float32)
    sf.write(out, m * gain, sr); return out
def mix(out_audio):
    """Voice (delayed by LEAD) through the voice chain, his room tone under it, the music bed ducked ~12 dB under speech,
    a whoosh on every wipe (quieter than the voice), then a two-pass -14 LUFS / -1 dBTP loudnorm."""
    voice = CAMFILE or f'{D}/vo4/vo.mp3'; music = f'{REC}/v31long/v4/musicB.mp3'; ms = int(LEAD * 1000)
    inputs = ['-i', voice]; fl = f'[0:a]aresample=48000,aformat=channel_layouts=mono,{VOICE_CHAIN},adelay={ms},apad,atrim=0:{TOTAL:.2f}[v]'
    ev = []  # Harry 11 Dec: no wipe whooshes ("sandpaper noise")
    _old = [(STARTS[i] - 0.25, WHOOSH[k]) for i, (_, _, k) in enumerate(SHOTS) if k in WHOOSH and os.path.exists(f'{SFX}/{WHOOSH[k]}')]
    ev += [(STARTS[i] - 0.05, 'whoosh_hit.mp3') for i, (_, f, _) in enumerate(SHOTS) if getattr(f, 'intro', False)]
    ev += [(at('was the best season') + 0.2, 'boom_sting.mp3')]          # the silhouette lands
    ev = [(t, n) for t, n in ev if t > 0 and os.path.exists(f'{SFX}/{n}')]
    n_in = 1; base = ['[v1]']
    fl += ';[v]anull[v1]'
    if os.path.exists(music):
        inputs += ['-i', music_bed(music, out_audio + '.bed.wav')]; n_in += 1
        fl += f';[1:a]aresample=48000,aformat=channel_layouts=mono,atrim=0:{TOTAL:.2f},afade=t=out:st={TOTAL - 2.5:.2f}:d=2.4[md]'; base.append('[md]')
    rt = room_tone()
    if rt:
        inputs += ['-stream_loop', '-1', '-i', rt]; fl += f';[{n_in}:a]aresample=48000,aformat=channel_layouts=mono,atrim=0:{TOTAL:.2f},volume=0.8[rt]'
        n_in += 1; base.append('[rt]')
    for k, (t, n) in enumerate(ev):
        inputs += ['-i', f'{SFX}/{n}']; fl += f';[{n_in + k}:a]aresample=48000,aformat=channel_layouts=mono,volume=0.22,adelay={int(t * 1000)}[s{k}]'; base.append(f'[s{k}]')
    fl += f";{''.join(base)}amix=inputs={len(base)}:normalize=0[a]"
    raw = out_audio + '.raw.wav'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *inputs, '-filter_complex', fl, '-map', '[a]', '-ac', '2', '-ar', '48000', raw], check=True)
    loudnorm2(raw, out_audio, ['-c:a', 'aac', '-b:a', '192k']); os.remove(raw)
    if os.path.exists(out_audio + '.bed.wav'): os.remove(out_audio + '.bed.wav')
    print(f'   sound: {len(ev)} wipe sounds placed; voice chain, room tone, -14 LUFS two-pass')

if __name__ == '__main__':
    if '--times' in ARG:
        for k, (s, f, tr) in enumerate(SHOTS):
            d = (SHOTS[k + 1][0] if k + 1 < len(SHOTS) else TOTAL) - s
            print(k, round(s, 2), round(d, 2), getattr(f, '__name__', '?'), '  <-- UNDER 1.2 s' if d < 1.2 else '')
        print('total', round(TOTAL, 1)); sys.exit()
    if '--remix' in ARG:          # new sound onto an existing render, no picture work
        vid = opt('--remix'); tmpa = f'{D}/_remix.m4a'; mix(tmpa); outp = vid.replace('.mp4', '-mix.mp4')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', vid, '-i', tmpa, '-map', '0:v', '-map', '1:a', '-c', 'copy', '-shortest', '-movflags', '+faststart', outp], check=True)
        os.replace(outp, vid); os.remove(tmpa); print('remixed', vid); sys.exit()
    if '--still' in ARG:
        ts = [float(x) for x in opt('--still').split(',')]
        for t in ts:
            if CAMFILE: CAMR = CamReader(t)
            frame(t).save(f'{D}/v4still_{t:06.1f}.jpg', quality=85)
        print('stills in', D); sys.exit()
    if '--range' in ARG:          # quick check of one stretch: render a-b seconds only, with the real mix (Harry 11 Dec: "I want it faster")
        a0, b0 = [float(x) for x in opt('--range').split('-')]; f0, f1 = int(a0 * FPS), int(min(b0, TOTAL) * FPS); J = int(opt('--jobs', '4'))
        tmp = f'{D}/v4range'; os.makedirs(tmp, exist_ok=True)
        jobs = [(k, J, f0 + (f1 - f0) * k // J, f0 + (f1 - f0) * (k + 1) // J, f'{tmp}/part{k}.mp4') for k in range(J)]
        from multiprocessing import Pool
        with Pool(J) as pool: parts = pool.map(render_part, jobs)
        open(f'{tmp}/list.txt', 'w').write(''.join(f"file '{p}'\n" for p in parts)); mix(f'{tmp}/audio.m4a')
        outp = f'{D}/range_{a0:g}-{b0:g}.mp4'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{tmp}/list.txt', '-ss', f'{a0:.3f}', '-t', f'{(f1 - f0) / FPS:.3f}',
                        '-i', f'{tmp}/audio.m4a', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-shortest', '-movflags', '+faststart', outp], check=True)
        shutil.rmtree(tmp); print('range done', outp); sys.exit()
    out = opt('--out', f'{D}/v50-dele-v4-preview.mp4' if not CAMFILE else f'{D}/v50-dele-v4.mp4')
    n = int(TOTAL * FPS); J = int(opt('--jobs', '4')); tmp = f'{D}/v4parts'; os.makedirs(tmp, exist_ok=True)
    jobs = [(k, J, n * k // J, n * (k + 1) // J, f'{tmp}/part{k}.mp4') for k in range(J)]
    print(f'rendering {n} frames ({TOTAL:.1f} s) in {J} slices', flush=True)
    from multiprocessing import Pool
    with Pool(J) as pool: parts = pool.map(render_part, jobs)
    open(f'{tmp}/list.txt', 'w').write(''.join(f"file '{p}'\n" for p in parts))
    mix(f'{tmp}/audio.m4a')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{tmp}/list.txt', '-i', f'{tmp}/audio.m4a',
                    '-map', '0:v', '-map', '1:a', '-c', 'copy', '-shortest', '-movflags', '+faststart', out], check=True)
    shutil.rmtree(tmp); print('done', out, round(TOTAL, 1), 's')
