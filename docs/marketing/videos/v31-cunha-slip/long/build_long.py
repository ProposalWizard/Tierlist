"""v31 LONG: "Why Matheus Cunha Falls Over Every Time He Shoots" (YouTube, 16:9, 1920x1080, 30 fps).

Harry's recording drives every time in here (timing_long.py): his voice -> word times -> each paragraph's scene and the
caption highlights. Without a recording, a made-up read at 2.6 words a second goes through the same code.
The graphics are the show; his face is a retention tool (FACE below): 11 short moments, 2-6 s each, used in different ways.

  python3 build_long.py --sheet                 # one full-size still per scene + sheet.jpg (scratchpad/long)
  python3 build_long.py --still 12.5 40         # full-size stills at those seconds
  python3 build_long.py --check                 # the overlap check over every 6th frame
  python3 build_long.py --preview               # silent animatic, 960x540 -> .recordings/v31long/preview_long.mp4
  python3 build_long.py --directions            # the direction sheet for Harry (pasted into RECORDING.md)
  python3 build_long.py --final --cam <harry.mp4> [--audio <voice.wav>] [--mirror]
        # THE FINAL: transcribe, find every line, cut the fluffs, sync, cut him out, render 1920x1080 with his voice
        #            -> .recordings/v31long/knowitball-v31-long.mp4
Frames never touch the disk (piped into ffmpeg). Harry's footage, masks and renders stay in .recordings/v31long."""
import json, math, os, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import core_long as K
from core_long import *
import scenes_long as SC
import timing_long as TL

WK = REPO + "/.recordings/v31long"
if "--work" in sys.argv: WK = sys.argv[sys.argv.index("--work") + 1]      # a separate work folder (tests)
SCRATCH = os.environ.get("V31L_SCRATCH", "/tmp/claude-0/-home-user/85a6ee5b-2dbc-5959-9ee1-2336d970dacf/scratchpad/long")
FPS = 30
ARGS = sys.argv[1:]
def _arg(name, default=None):
    return ARGS[ARGS.index(name) + 1] if name in ARGS else default

# ================================================================== TIMING (one code path: real recording or the estimate)
SCRIPT = TL.Script(TL.load_paragraphs())
CAM = None; VOICE = None
if "--final" in ARGS:
    import facecam
    cam_path = _arg("--cam"); aud = _arg("--audio")
    if not cam_path or not os.path.exists(cam_path): raise SystemExit("--final needs --cam <Harry's video file>")
    os.makedirs(WK, exist_ok=True); prep = facecam.prepare(cam_path, aud, WK)
    VOICE = _arg("--voice", prep["voice"]); CAM = facecam.Cam(cam_path, prep["info"], WK, lag=prep["lag"], grade=_arg("--grade", facecam.GRADE))
    if "--takes" in ARGS:            # the lead's take list + a ready transcript (whisper medium.en, segments with "w")
        TAKES = json.load(open(_arg("--takes")))
        tx = json.load(open(_arg("--tx", os.path.splitext(cam_path)[0] + ".tx.json")))
        words = [[w[0], w[1], w[2]] for sg in tx for w in sg["w"]] if tx and isinstance(tx[0], dict) else tx
    else:
        words = TL.transcribe(prep["voice"], WK + "/transcript.json")
else:
    words = TL.estimate_transcript(SCRIPT)
if "--takes" in ARGS:
    TLN = TL.TakesTimeline(SCRIPT, words, TAKES["ranges"])
    for _i, _p in enumerate(TLN.paras):          # captions and word cues use what he SAID, not the script
        if _p["found"]: SCRIPT.paras[_i]["words"] = _p["text"]
else:
    TLN = TL.Timeline(SCRIPT, words)
PARAS = TLN.paras; NP = len(PARAS)
TOTAL = TLN.total
P0 = [p["start"] for p in PARAS]; P1 = [p["end"] for p in PARAS]
SHOWN = [i for i in range(NP) if PARAS[i]["found"]]
SB = {}                                  # scene i starts here (a beat before its voice)
for n, i in enumerate(SHOWN): SB[i] = 0.0 if n == 0 else max(P1[SHOWN[n - 1]] + 0.05, P0[i] - 0.15)
SE = {i: (SB[SHOWN[n + 1]] if n + 1 < len(SHOWN) else TOTAL) for n, i in enumerate(SHOWN)}

def _nw(x): return TL.norm_tokens(x)[0] if TL.norm_tokens(x) else ""
def wfun(i):
    """w(word, nth): seconds into paragraph i when the nth word that starts with `word` is said."""
    ws = SCRIPT.paras[i]["words"]; ts = PARAS[i]["words"]
    def w(word, nth=0):
        key = _nw(word); hits = [t for x, t in zip(ws, ts) if _nw(x).startswith(key)]
        if not hits: print(f"!! paragraph {i}: no word '{word}'", file=sys.stderr); return 0.3
        return hits[min(nth, len(hits) - 1)] - P0[i]
    return w
WF = {i: wfun(i) for i in range(NP)}
def word_end(i, word, nth=0):
    """Output time when that word ENDS (the next word's start, or the paragraph end)."""
    t = P0[i] + WF[i](word, nth); ts = PARAS[i]["words"]; later = [x for x in ts if x > t + 1e-3]
    return min(later) if later else P1[i]

# ================================================================== CHAPTERS
CHAPTERS = [("THE SLIP", 0), ("THE NUMBERS", 4), ("SPEED", 9), ("THE PLANT", 17), ("MBAPPÉ", 26), ("THE PRICE", 32)]
CARDS = {4: ("PART 1", "THE NUMBERS"), 9: ("REASON 1", "SPEED"), 17: ("REASON 2", "THE PLANT"), 33: ("THE ANSWER", "THE PRICE")}
def _first_shown(p): return next(i for i in SHOWN if i >= p)
CH_T = [0.0] + [SB[_first_shown(p)] for _, p in CHAPTERS[1:]]
def chapter_at(T): return max(i for i in range(len(CH_T)) if T >= CH_T[i] or i == 0)
T_REVEAL = P0[27] + SC.kylian_at(WF[27]) if 27 in SB else P0[26]      # v2: the flash lands on "Kylian" (build7 _reveal)
BAR_ON = SB.get(3, 8.0)

TR = 0.5                                  # build7 TR (scene wipes)
# ================================================================== THE FACECAM: 11 moments, graphics are the show
# mode: full = his camera full frame; point / question / scales = him cut out on our background, graphic beside him;
# mimic = him cut out, the 3D man copies his move; inscene = him cut out standing in the 3D pitch; split = half him, half 3D.
# a / b: the words the moment runs from / to (None = the paragraph's start / end). wipe: how he comes in.
FACE = [   # v2 (Harry: "clearly reading"): p10 and p15 off (eyes on the script for 2-3 s); p06 from "beat", p08 from
           # "question", p24 from "where", p36 from "it's" (each cut drops 1-2 s of eyes-down reading; checked on a 10-frame strip)
    dict(para=2, mode="full", a=None, b=None, wipe="runner", wout="flip", fx=["lower_third"], gesture="still",
         do="Look straight into the lens. Deadpan, no smile. Hold the look 1 second after the last word."),
    dict(para=4, mode="full", a="or", b=None, wipe="keeper", wout="slide", gesture="shrug", fx=["stamp:or:OR FALLS OVER?"],   # 7 Dec: cut-out caught the pillow -> full
         do="On 'or does he just fall over a lot?' shrug, palms up, eyebrows raised. Hold the shrug to the end of the line."),
    dict(para=6, mode="full", a="beat", b=None, wipe="net", wout="flip", gesture="point", fx=["stamp:beat:ONLY PHIL FODEN"],   # v2: cut-out caught the pillow on 12/12 frames -> full
         do="On 'only Phil Foden', point up and out to YOUR RIGHT, high, as if at a screen beside you. Hold it to the end of the line."),
    dict(para=8, mode="full", a="question", b=None, wipe="slide", wout="runner", fx=["punch:how", "stamp:how:HOW?"], gesture="lean_in",
         do="Say it to the lens. On 'how', lean in a little towards the camera."),
    dict(para=20, mode="full", a="leaning", b=None, wipe="runner", wout="flip", gesture="lean", fx=["stamp:leaning:LEANING AWAY"],   # 7 Dec: lean line crossed his face -> full
         do="On 'leaning away', lean your whole body over to YOUR RIGHT like you're about to topple, arms out. Hold 2 seconds."),
    dict(para=21, mode="full", a="so", b=None, wipe="keeper", wout="net", fx=["drop:down"], gesture="drop", hold=1.2,
         do="On 'So down he goes', drop straight down out of the shot (crouch fast). Stay down 1 second, then come back up."),
    dict(para=24, mode="full", a="where", b=None, wipe="net", wout="slide", fx=["freeze:floor"], gesture="still", hold=0.6,
         do="Small smile on 'likes most'. Then a flat, tired look on 'floor'. Hold that look for 1.5 seconds."),
    dict(para=31, mode="full", a=None, b=None, wipe="flip", wout="keeper", gesture="scales", fx=["stamp:which:WHICH ONE?"],   # v2: pillow + Cunha over his hand -> full
         do="Hold both hands out, palms up, like weighing two things. Bob them up and down, look from one to the other."),
    dict(para=36, mode="full", a="it's", b=None, wipe="runner", wout="flip", fx=["punch:price", "stamp:price:THE PRICE"], gesture="still", hold=0.5,
         do="Pause after 'Well.' Look into the lens. A small nod on 'price'."),
]
def _face_window(f):
    i = f["para"]
    if i not in SB: return None
    a = P0[i] + WF[i](f["a"]) - 0.25 if f["a"] else SB[i] + 0.02
    b = (word_end(i, f["b"]) + 0.3) if f["b"] else P1[i] + f.get("hold", 0.35)
    return max(SB[i] + 0.02, a), min(SE[i] - 0.02, b)
for f in FACE: f["win"] = _face_window(f)
FACE = [f for f in FACE if f["win"]]
FACE_T = sum(f["win"][1] - f["win"][0] for f in FACE)
WIPE = 0.45
def face_at(T):
    for f in FACE:
        a, b = f["win"]
        if a <= T < b: return f, T - a, b - a
    return None

# ================================================================== the stand-in (until Harry's footage exists)
def standin(gesture, v, T):
    """A grey figure in the planned framing: waist up, centred, head in the upper third. Same frame space as the camera,
    so every layout (cut-out size, where he stands) is the real one. v = seconds into the moment."""
    L = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    body, edge = (150, 156, 168, 255), (70, 74, 84, 255)
    dy = 0; rot = 0; arms = [((700, 560), (640, 800), (650, 1000)), ((1220, 560), (1280, 800), (1270, 1000))]
    head = (960, 360); hr = 112
    if gesture == "shrug":
        arms = [((700, 560), (620, 790), (470, 700)), ((1220, 560), (1300, 790), (1450, 700))]; head = (960 - 15, 368)
    elif gesture == "point":
        k = sstep(0.1, 0.45, v); arms = [((700, 560), (700 - 170 * k, 760 - 330 * k), (650 - 380 * k, 1000 - 750 * k)), ((1220, 560), (1280, 800), (1270, 1000))]
    elif gesture == "brake":
        k = sstep(0.2, 0.5, v); rot = -8 * k; arms = [((700, 560), (720, 700 - 40 * k), (820, 640 - 120 * k)), ((1220, 560), (1200, 700 - 40 * k), (1100, 640 - 120 * k))]
    elif gesture == "keeper":
        dy = 70; arms = [((700, 560), (520, 700), (380, 640)), ((1220, 560), (1400, 700), (1540, 640))]; head = (960 + 40 * math.sin(T * 5), 360)
    elif gesture == "lean":
        k = sstep(0.1, 0.6, v); rot = 13 * k; arms = [((700, 560), (560, 600), (420, 560)), ((1220, 560), (1360, 600), (1500, 560))]
    elif gesture == "scales":
        b1 = 30 * math.sin(T * 4); arms = [((700, 560), (620, 780), (470, 720 + b1)), ((1220, 560), (1300, 780), (1450, 720 - b1))]
    elif gesture == "lean_in":
        pass
    elif gesture == "drop":
        dy = 1300 * sstep(0, 0.25, v - 1e9)                         # the drop is animated by the moment's fx
    d.polygon([(690, 520), (1230, 520), (1300, 1090), (620, 1090)], fill=body, outline=edge)
    d.rounded_rectangle([905, 440, 1015, 540], radius=30, fill=body)
    for a, e, h in arms:
        d.line([a, e, h], fill=edge, width=96, joint="curve"); d.line([a, e, h], fill=body, width=84, joint="curve")
        d.ellipse([h[0] - 46, h[1] - 46, h[0] + 46, h[1] + 46], fill=body, outline=edge, width=5)
    d.ellipse([head[0] - hr, head[1] - hr * 1.15, head[0] + hr, head[1] + hr * 1.1], fill=body, outline=edge, width=6)
    if rot: L = L.rotate(rot, center=(960, 1080), resample=Image.BICUBIC)
    if dy: L2 = Image.new("RGBA", (W, H), (0, 0, 0, 0)); L2.alpha_composite(L, (0, int(dy))) if dy < H else None; L = L2
    r = math.radians(rot); dx, dy_ = head[0] - 960, head[1] - 1080                 # PIL turns counter-clockwise on screen
    hx = 960 + dx * math.cos(r) + dy_ * math.sin(r); hy = 1080 - dx * math.sin(r) + dy_ * math.cos(r)
    return L, (hx, hy + dy, hr)
_WALL = None
def wall():
    """The placeholder 'room': a plain light-grey wall, as we've asked Harry to film against."""
    global _WALL
    if _WALL is None:
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); v = 1 - 0.25 * (((xx - 960) / 1300) ** 2 + ((yy - 420) / 900) ** 2)
        a = np.stack([np.full((H, W), c, np.float32) for c in (84, 88, 96)], 2) * v[..., None]
        _WALL = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert("RGBA")
    return _WALL.copy()

def harry(T, f, v, cutout):
    """His picture at output time T: (RGBA frame-space layer, head (x, y, r)). Real footage or the stand-in."""
    if CAM is not None:
        st = TLN.src(T)
        if f["mode"] == "full" and any(x.startswith("freeze") for x in f.get("fx", [])):
            tf = _fx_time(f, "freeze")
            if T > tf: st = TLN.src(tf)
        L = CAM.cutout(st) if cutout else CAM.frame(st).convert("RGBA")
        if "--mirror" in ARGS: L = L.transpose(Image.FLIP_LEFT_RIGHT)
        head = (960, 360, 112)                                                     # where the framing puts his head
        if cutout:
            a = np.array(L.getchannel("A")) > 128
            if a.any(): ys, xs = np.nonzero(a); top = ys.min(); head = (xs[ys < top + 60].mean(), top + 115, 112)
        return L, head
    L, head = standin(f["gesture"], v, T)
    if f["gesture"] == "drop":
        td = _fx_time(f, "drop"); dy = 1250 * sstep(0, 0.28, T - td) * (1 - sstep(1.2, 1.5, T - td))
        if dy: L2 = Image.new("RGBA", (W, H), (0, 0, 0, 0)); L2.alpha_composite(L, (0, int(dy))) if dy < H else None; L = L2; head = (head[0], head[1] + dy, head[2])
    if not cutout: base = wall(); base.alpha_composite(L); L = base
    return L, head
def _fx_time(f, kind):
    for x in f.get("fx", []):
        p = x.split(":")
        if p[0] == kind: return P0[f["para"]] + WF[f["para"]](p[1])
    return 1e9

def place(L, head, s, X, flip=False):
    """Scale his frame-space layer by s and stand him with the frame's bottom on the screen's bottom, centred on X.
    Returns the layer, its paste offset and his head on screen."""
    S = L.resize((int(W * s), int(H * s)), Image.BILINEAR)
    if flip: S = S.transpose(Image.FLIP_LEFT_RIGHT); head = (W - head[0], head[1], head[2])
    ox = X - W * s / 2; oy = H - H * s
    return S, (ox, oy), (ox + head[0] * s, oy + head[1] * s, head[2] * s)
def outlined(S):
    a = S.getchannel("A").point(lambda v: 255 if v > 110 else 0).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(1.6))   # v2: ~3 px, soft
    o = Image.new("RGBA", S.size, (0, 0, 0, 0)); o.paste(Image.new("RGBA", S.size, WHITE + (255,)), (0, 0), a); o.alpha_composite(S); return o

def xform(im, s, cx, cy):
    """Shrink the scene picture to s and centre it on (cx, cy) over a blurred, darkened copy of itself; move its boxes."""
    bg = im.resize((W // 8, H // 8), Image.BILINEAR).filter(ImageFilter.GaussianBlur(3)).resize((W, H), Image.BILINEAR)
    bg = Image.blend(bg.convert("RGB"), Image.new("RGB", (W, H), (6, 10, 18)), 0.45).convert("RGBA")
    sm = im.resize((int(W * s), int(H * s)), Image.BILINEAR); x0, y0 = cx - W * s / 2, cy - H * s / 2
    bg.alpha_composite(sm, (int(x0), int(y0)))
    d = ImageDraw.Draw(bg); d.rectangle([x0 - 3, y0 - 3, x0 + W * s + 3, y0 + H * s + 3], outline=WHITE, width=5)
    for k_, (a, b, c, e) in list(BOX.items()): BOX[k_] = (x0 + a * s, y0 + b * s, x0 + c * s, y0 + e * s)
    return bg

def stamp_q(im, u, x, y, name="q:harry"):
    s = pop(u)
    if s > 0: paste_at(im, q_glyph(150), s, x, y, "label:" + name)

def face_frame(T, f, v, span, base):
    """The picture for a face moment (before the bar and captions)."""
    mode = f["mode"]; i = f["para"]; ph = CAM is None
    if mode == "full":
        L, head = harry(T, f, v, cutout=False)
        z = 1.0 + 0.08 * sstep(0, span, v); zc = (960, 400)
        tp = _fx_time(f, "punch")
        if T > tp: z += 0.12 * eout((T - tp) / 0.14)
        tf = _fx_time(f, "freeze")
        if T > tf: z += 0.35 * eout((T - tf) / 0.9); zc = (head[0], head[1] + 40)
        im = zoom(L, z, *zc)
        if T > tf: im = tint(im, 0.6, 0.95)
        BOX.clear()
        hx, hy = zc[0] + (head[0] - zc[0]) * z, zc[1] + (head[1] - zc[1]) * z; hr = head[2] * z
        if hy - hr < H and hy + hr > 0: reg("head:harry", (hx - hr, hy - hr * 1.15, hx + hr, hy + hr * 1.1))
        for x in f.get("fx", []):
            p = x.split(":")
            if p[0] == "stamp":
                ts = P0[i] + WF[i](p[1]) - 0.05
                if T > ts: stamp(im, p[2], T - ts, 1500, 300, size=80, bg=YEL, fg=INK, rot=4, name="fxstamp")
            if p[0] == "drop":
                td = P0[i] + WF[i](p[1]) + 0.25
                if T > td: stamp(im, "THUD", T - td, 960, 760, size=90, bg=RED, rot=-4, name="thud")
            if p[0] == "lower_third":
                k = eout((v - 0.3) / 0.35) if v > 0.3 else 0
                if k > 0:
                    d = ImageDraw.Draw(im); x0 = 96 - (1 - k) * 700; y0 = 770
                    d.rectangle([x0, y0, x0 + 470, y0 + 76], fill=WHITE); d.rectangle([x0, y0, x0 + 16, y0 + 76], fill=GREEN)
                    d.text((x0 + 36, y0 + 8), "Harry · Knowitball", font=PX(42), fill=INK); reg("label:lowerthird" if k > 0.99 else "fx:moving", (x0, y0, x0 + 470, y0 + 76))
        if ph: placeholder_note(im, f, top=True)
        return im
    if mode == "split":
        L, head = harry(T, f, v, cutout=False)
        z = 1.0 + 0.06 * sstep(0, span, v); Z = zoom(L, z, 960, 400).crop((480, 0, 1440, H))
        R = SC._r1_why(T - P0[i], Wd=960); BOX.clear()
        im = Image.new("RGBA", (W, H)); im.paste(Z, (0, 0)); im.paste(R, (960, 0)); d = ImageDraw.Draw(im); d.rectangle([956, 0, 964, H], fill=WHITE)
        reg("head:harry", (head[0] - 480 - head[2], head[1] - head[2] * 1.15, head[0] - 480 + head[2], head[1] + head[2] * 1.1))
        ts = P0[i] + WF[i]("no", 0) - 0.05
        if T > ts: stamp(im, "NO BRAKE, NO WARNING", T - ts, 1440, 760, size=40, bg=RED, name="nowarn")
        illus(im)
        if ph: placeholder_note(im, f, x=110, w=760)
        return im
    # ---- cut-out modes
    L, head = harry(T, f, v, cutout=True)
    k_in = eout(v / 0.35); k_out = 1 - eout((v - (span - 0.3)) / 0.3) if v > span - 0.3 else 1.0
    if mode in ("point", "question"):
        im = xform(base, 0.82 - 0.16 * k_in, 960 - 280 * k_in, 540 - 25 * k_in); X = 1590 + (1 - k_in) * 700; s = 0.72
        S, (ox, oy), hd = place(L, head, s, X); im.alpha_composite(outlined(S), (int(ox), int(oy)))
        if mode == "question":
            tq = _fx_time(f, "q")
            if T > tq: stamp_q(im, T - tq, hd[0], hd[1] - hd[2] - 110)
    elif mode == "mimic":
        im = xform(base, 0.82 - 0.16 * k_in, 960 + 270 * k_in, 540 - 25 * k_in); X = 400 - (1 - k_in) * 800; s = 0.72
        S, (ox, oy), hd = place(L, head, s, X); im.alpha_composite(outlined(S), (int(ox), int(oy)))
        tb = P0[i] + WF[i]("braking") - 0.05
        if T > tb: stamp(im, "BRAKE!", T - tb, X, 250, size=56, bg=RED, rot=-4, name="hbrake")
        label(im, "you", X + 300, 300, size=1, name="none") if False else None
    elif mode == "inscene":
        im = base.copy(); X = 1600 + (1 - k_in) * 900; s = 0.62
        S, (ox, oy), hd = place(L, head, s, X); im.alpha_composite(outlined(S), (int(ox), int(oy)))
        d = ImageDraw.Draw(im); a = np.array(S.getchannel("A")) > 128
        if a.any():
            ys, xs = np.nonzero(a); top = (ox + xs[ys < ys.min() + 40].mean(), oy + ys.min()); bot = (ox + xs[ys > ys.max() - 40].mean(), oy + ys.max())
            q = sstep(0.4, 0.9, v)
            if q > 0:
                dotted(d, (bot[0], bot[1] - 10), (bot[0], bot[1] - 10 - (bot[1] - top[1]) * q), col=(220, 228, 236), w=6)
                drawn_line(d, [(bot[0], bot[1] - 10), top], q, col=GREEN, w=9)
            if q >= 1: label(im, "same lean", bot[0] - 40, top[1] - 60, size=40, fg=GREEN, name="samelean")
    elif mode == "scales":
        im = pitch_real(); X = 960; s = 0.85
        S, (ox, oy), hd = place(L, head, s, X); im.alpha_composite(outlined(S), (int(ox), int(oy)))
        b1 = 26 * math.sin(T * 4)
        for nm, x, y in (("cunha", hd[0] - 520, 560 + b1), ("mbappe", hd[0] + 520, 560 - b1)):
            C = cut(nm, 300); k = pop(v - (0.2 if nm == "cunha" else 0.5))
            paste_at(im, C, k, x, y, "body:" + nm)
        tq = _fx_time(f, "q")
        if T > tq: stamp_q(im, T - tq, hd[0] - hd[2] - 110, max(300, hd[1] - hd[2] + 40))     # beside his head, clear of the chapter bar
    else: raise ValueError(mode)
    reg("head:harry", (hd[0] - hd[2], hd[1] - hd[2] * 1.15, hd[0] + hd[2], hd[1] + hd[2] * 1.1))
    if ph: placeholder_note(im, f, x=960 if mode in ("mimic", "inscene") else 96, w=820)
    return im

def placeholder_note(im, f, top=False, x=96, w=760):
    """The stand-in's label: what Harry does here (only while there is no footage)."""
    d = ImageDraw.Draw(im, "RGBA"); f1, f2 = PX(26), PX(22)
    words = ("HARRY TO CAMERA: " if f["mode"] == "full" else "HARRY (STAND-IN): ") + f["do"]
    lines, cur = [], ""
    for wd in words.split():
        t = (cur + " " + wd).strip()
        if d.textlength(t, font=f2) > w - 40: lines.append(cur); cur = wd
        else: cur = t
    lines.append(cur); y0 = 150 if top else 150; hgt = 24 + len(lines) * 30
    d.rounded_rectangle([x, y0, x + w, y0 + hgt], radius=12, fill=(0, 0, 0, 150))
    for n, ln in enumerate(lines): d.text((x + 20, y0 + 12 + n * 30), ln, font=f2, fill=(255, 236, 160) if n == 0 else WHITE)
    reg("fx:placeholder", (x, y0, x + w, y0 + hgt))

def face_wipe(kind, A, Bm, p, cx=1500):
    """A face moment comes in (p 0->1 from scene A to face B) the house way."""
    if p >= 1: return Bm
    if p <= 0: return A
    if kind == "bar":                            # a white bar sweeps across on a slant, the face is behind it
        x = -300 + (W + 600) * eout(p); out = A.copy(); m = Image.new("L", (W, H), 0)
        ImageDraw.Draw(m).polygon([(-400, 0), (x, 0), (x - 260, H), (-400, H)], fill=255); out.paste(Bm, (0, 0), m)
        ImageDraw.Draw(out).polygon([(x, 0), (x + 60, 0), (x - 200, H), (x - 260, H)], fill=WHITE); return out
    if kind == "slide":                          # push: the face slides in from the right, the scene goes left
        q = eout(p); out = Image.new("RGBA", (W, H)); out.paste(A, (int(-W * q), 0)); out.paste(Bm, (int(W * (1 - q)), 0))
        ImageDraw.Draw(out).rectangle([W * (1 - q) - 10, 0, W * (1 - q), H], fill=WHITE); return out
    # pop: the cut-out modes animate themselves; a quick white flash ring sells the cut
    out = Image.blend(A.convert("RGB"), Bm.convert("RGB"), sstep(0, 1, p)).convert("RGBA")
    d = ImageDraw.Draw(out, "RGBA"); r = 80 + 1400 * eout(p); d.ellipse([cx - r, 540 - r, cx + r, 540 + r], outline=(255, 255, 255, int(220 * (1 - p))), width=14)
    return out

# ================================================================== TOP BAR, CAPTIONS, CHAPTER CARDS
_ICON = {}
def bar_icon(ch, revealed):
    key = (ch, revealed)
    if key not in _ICON:
        if ch == 4 and not revealed: L = mystery(64)
        elif ch == 4: L = outline(pad(sized(RM, 60)), 4)
        elif ch in (0, 1): L = outline(pad(sized(RC, 60)), 4)
        elif ch == 2: L = outline(pad(man_icon("cunha", 0.3, 62)), 4)
        elif ch == 3: L = outline(pad(sized(RC, 60)), 4)
        else: L = outline(pad(sized(RF, 50)), 4)
        _ICON[key] = L
    return _ICON[key]
def top_bar(im, T, hidden=False):
    if hidden == "photo": return                     # v2: nothing over a real photo (the Arsenal frame carries its own score)
    d = ImageDraw.Draw(im); ch = chapter_at(T)
    if hidden or T < BAR_ON - 0.05:                  # cold open / full-face: just the chapter name, small, top left
        if T >= SB.get(2, 0) - 0.05 or hidden:
            t = CHAPTERS[ch][0] if not (ch == 4 and T < T_REVEAL) else "???"
            f = PX(26); tw = d.textlength(t, font=f); d.rounded_rectangle([96, 60, 96 + tw + 40, 104], radius=22, fill=DARK); d.text((116, 64), t, font=f, fill=WHITE)
            reg("bar", (96, 60, 96 + tw + 40, 104))
        return
    k = eout((T - BAR_ON) / 0.9)                     # it draws itself on, left to right, during the promise
    X0, X1, Y = 340, SAFE[2], 72; Lw = (X1 - X0) * k
    fn = PX(30); d.rounded_rectangle([96, 58, 300, 104], radius=23, fill=DARK); d.text((112, 61), "KNOWITBALL", font=fn, fill=WHITE)
    d.rounded_rectangle([X0 - 5, Y - 5, X0 + Lw + 5, Y + 23], radius=14, fill=DARK); d.rounded_rectangle([X0, Y, X0 + Lw, Y + 18], radius=9, fill=(54, 60, 72))
    fx = X0 + (X1 - X0) * min(1, T / TOTAL)
    if k > 0.99: d.rounded_rectangle([X0, Y, max(X0 + 18, fx), Y + 18], radius=9, fill=GREEN)
    for n, (nm, _) in enumerate(CHAPTERS):
        c = X0 + (X1 - X0) * CH_T[n] / TOTAL; nx = X0 + (X1 - X0) * (CH_T[n + 1] if n + 1 < len(CH_T) else TOTAL) / TOTAL
        if c > X0 + Lw: break
        if n: d.ellipse([c - 9, Y + 9 - 9, c + 9, Y + 9 + 9], fill=WHITE if T >= CH_T[n] else (120, 128, 142), outline=DARK, width=3)
        nm = "???" if (n == 4 and T < T_REVEAL) else nm; on = n == ch
        f = PX(24 if on else 20); tw = d.textlength(nm, font=f)
        d.text(((c + nx) / 2 - tw / 2, Y + 38), nm, font=f, fill=WHITE if on else (170, 178, 190), stroke_width=3, stroke_fill=DARK)
    if k > 0.99:
        ic = bar_icon(ch, T >= T_REVEAL); paste_at(im, ic, 0.72, min(max(fx, X0 + 30), X1 - 30), Y + 9 - 2)
    reg("bar", (96, 46, X1 + 6, Y + 68))

# captions: Tifo boxes, lower third, 2 lines max, the spoken word in green
SUBS = [(("fifteen",), "15"), (("eight", "point", "six"), "8.6"), (("six", "in", "a", "hundred"), "6 in 100"), (("six", "in", "100"), "6 in 100"),
        (("point", "zero", "four"), "0.04"), (("forty-four", "percent"), "44%"), (("twenty", "percent"), "20%"),
        (("thirty", "yards"), "30 yards"), (("every", "hundred"), "every 100"), (("a", "thousand"), "1,000")]
CAP_SIZE, CAP_W, CAP_Y = 46, 1440, (896, 958)
def _cap_words(i):
    ws = SCRIPT.paras[i]["words"]; ts = PARAS[i]["words"]; out = []; j = 0
    while j < len(ws):
        hit = None
        for pat, rep in SUBS:
            n = len(pat); seg = [x.lower().strip(".,?!:;") for x in ws[j:j + n]]
            if tuple(seg) == pat: hit = (n, rep + ws[j + n - 1][len(ws[j + n - 1].rstrip(".,?!:;")):]); break
        if hit: out.append((hit[1], ts[j])); j += hit[0]
        else: out.append((ws[j], ts[j])); j += 1
    return out
_CAPB = {}
def cap_blocks(i):
    """Lines that fit CAP_W, 2 lines a block; a sentence end closes a block; a comma is a good place for a line break."""
    if i in _CAPB: return _CAPB[i]
    m = ImageDraw.Draw(Image.new("L", (1, 1))); f = PX(CAP_SIZE); cw = _cap_words(i); lines, cur = [], []
    for k_, (wd, t) in enumerate(cw):
        trial = " ".join(x for x, _ in cur + [(wd, t)])
        if cur and m.textlength(trial, font=f) > CAP_W: lines.append(cur); cur = []
        cur.append((wd, t))
        full = m.textlength(" ".join(x for x, _ in cur), font=f)
        if wd[-1] in ".?!…" or (wd[-1] in ",:;" and full > CAP_W * 0.55): lines.append(cur); cur = []
    if cur: lines.append(cur)
    def bal(a, c):                                    # "...fall over a / lot?" -> two even lines
        allw = a + c; best = None
        for k_ in range(1, len(allw)):
            l1 = m.textlength(" ".join(x for x, _ in allw[:k_]), font=f); l2 = m.textlength(" ".join(x for x, _ in allw[k_:]), font=f)
            if max(l1, l2) <= CAP_W and (best is None or abs(l1 - l2) < best[0]): best = (abs(l1 - l2), k_)
        return (allw[:best[1]], allw[best[1]:]) if best else (a, c)
    blocks, b = [], []
    for ln in lines:
        b.append(ln)
        if len(b) == 2 or ln[-1][0][-1] in ".?!…": blocks.append(b); b = []
    if b: blocks.append(b)
    for bl in blocks:
        if len(bl) == 2 and m.textlength(" ".join(x for x, _ in bl[1]), font=f) < 0.35 * m.textlength(" ".join(x for x, _ in bl[0]), font=f): bl[0], bl[1] = bal(bl[0], bl[1])
    _CAPB[i] = blocks; return blocks
def caption(im, T, hidden=False):
    i = scene_at(T)
    if hidden or i is None or T < P0[i] - 0.05 or T > P1[i] + 0.45: return
    blocks = cap_blocks(i); flat = [(bi, li, wi) for bi, b in enumerate(blocks) for li, ln in enumerate(b) for wi in range(len(ln))]
    cur = max([x for x in flat if blocks[x[0]][x[1]][x[2]][1] <= T + 0.03] or [flat[0]], key=lambda x: (x[0], x[1], x[2]))
    blk = blocks[cur[0]]; d = ImageDraw.Draw(im); f = PX(CAP_SIZE); spoken = T <= P1[i] + 0.05
    ys = CAP_Y if len(blk) == 2 else CAP_Y[1:]
    for li, ln in enumerate(blk):
        txt = " ".join(x for x, _ in ln); w_ = d.textlength(txt, font=f); x = W / 2 - w_ / 2; y = ys[li]
        box = (x - 22, y - 6, x + w_ + 22, y + 60); d.rectangle(box, fill=WHITE); reg(f"caption:{li}", box)
        for wi, (wd, t) in enumerate(ln):
            on = spoken and (cur[1] == li and cur[2] == wi)
            d.text((x, y - 2), wd, font=f, fill=(20, 150, 70) if on else INK); x += d.textlength(wd + " ", font=f)

_CARDL = {}
def card_layer(p):
    if p not in _CARDL:
        top, sub = CARDS[p]; f1, f2 = PX(130), PX(60); m = ImageDraw.Draw(Image.new("L", (1, 1)))
        w1 = int(m.textlength(top, font=f1)); w2 = int(m.textlength(sub, font=f2))
        bw = w1 + 110; bh = 180; sw = w2 + 70; sh = 90; Wd = max(bw, sw) + 40; Ht = bh + sh + 40
        L = Image.new("RGBA", (Wd, Ht), (0, 0, 0, 0)); d = ImageDraw.Draw(L); x0 = (Wd - bw) // 2
        d.rectangle([x0 + 12, 12, x0 + bw + 12, bh + 12], fill=(0, 0, 0, 110)); d.rectangle([x0, 0, x0 + bw, bh], fill=WHITE); d.rectangle([x0, 0, x0 + 24, bh], fill=GREEN)
        d.text((x0 + 24 + (bw - 24 - w1) / 2, bh / 2 - 86), top, font=f1, fill=INK)
        sx = (Wd - sw) // 2; sy = bh + 10; d.rectangle([sx, sy, sx + sw, sy + sh], fill=GREEN); d.text((sx + 35, sy + sh / 2 - 42), sub, font=f2, fill=WHITE)
        _CARDL[p] = L.rotate(-2.0, expand=True, resample=Image.BICUBIC)
    return _CARDL[p]
CARD_SPAN = 1.35
def card_at(T):
    for p in CARDS:
        if p in SB and SB[p] + TR / 2 <= T < SB[p] + TR / 2 + CARD_SPAN: return p, T - SB[p] - TR / 2   # after the wipe lands
    return None
def chapter_card(im, T):
    c = card_at(T)
    if not c: return
    p, u = c; L = card_layer(p); span = CARD_SPAN + 0.05
    if u < 0.14: q = u / 0.14; s = 1.6 - 0.68 * eout(q); al = min(1.0, q * 2.5)
    elif u < 0.22: s = 0.92 + 0.08 * eout((u - 0.14) / 0.08); al = 1.0
    elif u > span - 0.14: q = (u - (span - 0.14)) / 0.14; s = 1.0 + 0.12 * q; al = 1.0 - q
    else: s = 1.0; al = 1.0
    im.alpha_composite(Image.new("RGBA", (W, H), (4, 8, 14, int(120 * al))))
    sh = 12 * (1 - min(1, (u - 0.14) / 0.1)) if u >= 0.14 else 0.0
    paste_at(im, fade(L, al), s, W / 2 + sh * math.sin(u * 90), 500, "fx:card")

# ================================================================== v2: REAL MATCH STILLS (full screen, a few seconds each)
# Facts on each tag are from the sources in the v2 handback (TNT Sports / NBC Sports for Coventry; Yahoo/Getty for Fulham;
# The Athletic for Arsenal). Images stay in .recordings/v31long/stills, never in git.
STILLS = [
    dict(para=0, a=None, b=("hit", 0), fn="cov_getty_2308411825.jpg", focus=(0.62, 0.35),
         tag="Man United 3-1 Coventry · 5 Dec 2026 · Cunha scored twice", credit="Photo: Getty Images"),
    dict(para=0, a=("fall", 0), dur=1.5, fn="ful_getty_s28.jpg", focus=(0.6, 0.6),
         tag="Man United 3-2 Fulham", credit="Photo: Matt McNulty / Getty Images"),
    dict(para=22, a=None, dur=3.2, fn="ars_athletic_s42.jpg", focus=(0.5, 0.5), tag_xy=(SAFE[2] - 700, 70),
         tag="Arsenal 2-3 Man United · Jan 2026", credit="Image: TV frame via The Athletic"),
]
def _still_win(s_):
    i = s_["para"]
    if i not in SB: return None
    a = (P0[i] + WF[i](*s_["a"]) - 0.1) if s_.get("a") else SB[i] + TR / 2
    b = (P0[i] + WF[i](*s_["b"]) - 0.08) if s_.get("b") else a + s_["dur"]
    return a, min(b, SE[i] - TR / 2)
for s_ in STILLS: s_["win"] = _still_win(s_)
STILLS = [s_ for s_ in STILLS if s_["win"]]
def still_at(T):
    for s_ in STILLS:
        a, b = s_["win"]
        if a <= T < b: return s_, T - a, b - a
    return None

# ================================================================== TRANSITIONS between scenes (football things carry you over)
TRANS = {   # v2 (Harry: "our transition work in the short form should carry over"): build7's wipes only, no whips.
    # chapter changes: 4 net, 9 runner, 17 slide, 26 keeper, 32 net; 27 is a cut (same layout, the reveal plays inside p27)
    1: "cut", 2: "flip", 3: "runner", 4: "net", 5: "flip", 6: "slide", 7: "flip", 8: "keeper", 9: "runner", 10: "flip",
    11: "keeper", 12: "flip", 13: "slide", 14: "var", 15: "flip", 16: "runner", 17: "slide", 18: "flip", 19: "keeper",
    20: "flip", 21: "cut", 22: "keeper", 23: "flip", 24: "runner", 25: "flip", 26: "keeper", 27: "cut", 28: "ball",
    29: "flip", 30: "runner", 31: "flip", 32: "net", 33: "flip", 34: "runner", 35: "slide", 36: "flip", 37: "var"}
_SPR = {}
def sprite(name, t=0.0):
    key = (name, round(t * 30))
    if key not in _SPR:
        if name == "runner":
            J = striker("cunha", (t * 0.65) % 0.6, 0, 0); p = J["pelvis"]; cam = Cam([p[0], 1.0, p[2] + 3.4], [p[0], 0.95, p[2]], fov=46, W=700, H=1100, cy=560)
            L = Image.new("RGBA", (700, 1100), (0, 0, 0, 0)); draw_men7(L, cam, [(J, KITS["cunha"], "cunha")], boxes=False)
        elif name == "keeper":
            J = keeper_at(TC + 0.6, 2.5, TC); p = J["pelvis"]; cam = Cam([p[0] - 3.2, p[1] + 0.2, p[2]], [p[0], p[1], p[2]], fov=55, W=900, H=900, cy=450)
            L = Image.new("RGBA", (900, 900), (0, 0, 0, 0)); draw_men7(L, cam, [(J, KITS["keeper"], "keeper")], boxes=False)
        else:
            J = striker("cunha", TC + 0.3, 0, 0); p = J["pelvis"]; cam = Cam([p[0] + 0.2, 0.7, p[2] + 3.0], [p[0] + 0.2, 0.45, p[2]], fov=50, W=900, H=700, cy=360)
            L = Image.new("RGBA", (900, 700), (0, 0, 0, 0)); draw_men7(L, cam, [(J, KITS["cunha"], "cunha")], boxes=False)
        a = np.array(L); g = (a[..., 1] > 80) & (a[..., 0] < 60) & (a[..., 2] < 70); a[g, 3] = 0; _SPR[key] = Image.fromarray(a)
    return _SPR[key]
_BI = {}
def ball_icon(r):
    if r not in _BI:
        L = Image.new("RGBA", (2 * r + 8, 2 * r + 8), (0, 0, 0, 0)); d = ImageDraw.Draw(L); c = r + 4
        d.ellipse([c - r - 3, c - r - 3, c + r + 3, c + r + 3], fill=DARK); d.ellipse([c - r, c - r, c + r, c + r], fill=WHITE)
        pts = [(c + r * 0.42 * math.cos(math.radians(-90 + 72 * i)), c + r * 0.42 * math.sin(math.radians(-90 + 72 * i))) for i in range(5)]
        d.polygon(pts, fill=(30, 30, 34))
        for i in range(5):
            a = math.radians(-90 + 72 * i); d.line([(c + r * 0.42 * math.cos(a), c + r * 0.42 * math.sin(a)), (c + r * 0.95 * math.cos(a), c + r * 0.95 * math.sin(a))], fill=(30, 30, 34), width=max(2, r // 8))
        _BI[r] = L
    return _BI[r]
def transition(kind, A, Bm, p):
    if kind == "cut": return A if p < 0.5 else Bm
    if kind == "whip":                            # a fast push with motion smear
        q = sstep(0, 1, p); off = int(W * q); out = Image.new("RGBA", (W, H)); out.paste(A, (-off, 0)); out.paste(Bm, (W - off, 0))
        sm = 1 - abs(2 * q - 1)
        if sm > 0.05: out = out.resize((W // 24, H), Image.BILINEAR).resize((W, H), Image.BILINEAR) if sm > 0.7 else Image.blend(out.convert("RGB"), out.convert("RGB").resize((W // 12, H), Image.BILINEAR).resize((W, H), Image.BILINEAR), sm).convert("RGBA")
        return out
    if kind == "net":
        out = (A if p < 0.5 else Bm).copy(); d = ImageDraw.Draw(out, "RGBA")
        k = sstep(0, 0.5, p) if p < 0.5 else 1.0; z = 1 + 2.6 * sstep(0.35, 1, p); al = int(255 * (1 - sstep(0.7, 1, p)))
        if p < 0.5: d.rectangle([0, 0, W, H], fill=(8, 12, 20, int(120 * k)))
        step = 90 * z; cx, cy = W / 2, H / 2
        if al > 0 and k > 0.02:
            n = int(16 / z) + 8
            for i in range(-n, n + 1):
                for sgn in (1, -1):
                    pts = []
                    for j in range(-n, n + 1):
                        x, y = cx + (i + j) * step * 0.5 * sgn, cy + (j - i) * step * 0.5
                        r = math.hypot(x - cx, y - cy) / 900; bul = 1 + 0.35 * math.exp(-r * r * 3) * math.sin(math.pi * min(1, p * 2))
                        pts.append((cx + (x - cx) * bul, cy + (y - cy) * bul))
                    d.line(pts, fill=(245, 245, 245, int(al * min(1, k * 1.5))), width=max(3, int(5 * z)))
        return out
    if kind == "flip":                            # build7: 12 horizontal slats flip over
        out = A.copy(); n = 12; hh = H / n
        for i in range(n):
            q = sstep(0, 1, (p - i * 0.035) / 0.58); y0 = int(i * hh); y1 = int((i + 1) * hh)
            src, s = (A, 1 - q * 2) if q < 0.5 else (Bm, q * 2 - 1)
            strip = src.crop((0, y0, W, y1)); hs = max(1, int((y1 - y0) * s)); cy = (y0 + y1) / 2
            out.paste(Image.new("RGBA", (W, y1 - y0), (6, 8, 14, 255)), (0, y0)); out.paste(strip.resize((W, hs)), (0, int(cy - hs / 2)))
            ImageDraw.Draw(out).line([(0, y1 - 2), (W, y1 - 2)], fill=(0, 0, 0), width=4)
        return out
    if kind == "slide":                           # a grass wave with Cunha sliding through it
        out = (A if p < 0.55 else Bm).copy(); rng = np.random.default_rng(7); d = ImageDraw.Draw(out)
        if p < 0.55:
            top = H * (1.05 - 1.25 * sstep(0, 0.5, p)); xs = np.linspace(-20, W + 20, 60)
            d.polygon([(x, top + 50 * math.sin(x / 70 + p * 9) + rng.uniform(-25, 25)) for x in xs] + [(W + 20, H + 20), (-20, H + 20)], fill=(46, 140, 64))
            for _ in range(220):
                x = rng.uniform(0, W); y = top + rng.uniform(-200, 400); r = rng.uniform(6, 20)
                d.ellipse([x - r, y - r * 0.6, x + r, y + r * 0.6], fill=[(52, 150, 70), (96, 70, 44), (70, 170, 84)][int(rng.integers(0, 3))])
            S = sprite("slide"); x = -700 + sstep(0, 0.5, p) * (W + 400); out.alpha_composite(S, (int(x), int(H - 700)))
        else:
            for _ in range(120):
                x = rng.uniform(0, W); y = H * (1 - 1.8 * sstep(0.55, 1, p)) + rng.uniform(-600, 0); r = rng.uniform(6, 18)
                if y > -40: d.ellipse([x - r, y - r * 0.6, x + r, y + r * 0.6], fill=(96, 70, 44))
        return out
    if kind == "keeper":                          # the keeper dives across and wipes the frame
        q = sstep(0, 1, p); x = -500 + q * (W + 1000); y = H * 0.8 - q * H * 0.55
        yy, xx = np.mgrid[0:H, 0:W]; m = Image.fromarray((((xx - (x - 120)) * 0.83 + (yy - (y + 60)) * -0.55) < 0).astype(np.uint8) * 255)
        out = A.copy(); out.paste(Bm, (0, 0), m); S = sprite("keeper").rotate(-15 + 25 * q, resample=Image.BICUBIC)
        out.alpha_composite(S, (int(x - S.width / 2), int(y - S.height / 2))); return out
    if kind == "var":
        out = A.copy(); d = ImageDraw.Draw(out, "RGBA"); bw, bh = 640, 360; cx, cy = W / 2, H * 0.5
        if p < 0.45:
            d.rectangle([0, 0, W, H], fill=(6, 10, 18, int(150 * sstep(0, 0.2, p))))
            per = 2 * (bw + bh); L = per * sstep(0.05, 0.42, p); x0, y0 = cx - bw / 2, cy - bh / 2
            path = [(x0, y0), (x0 + bw, y0), (x0 + bw, y0 + bh), (x0, y0 + bh), (x0, y0)]; acc = 0
            for (ax, ay), (bx, by) in zip(path, path[1:]):
                seg = math.hypot(bx - ax, by - ay)
                if L <= acc: break
                t = min(1, (L - acc) / seg); d.line([(ax, ay), (ax + (bx - ax) * t, ay + (by - ay) * t)], fill=WHITE, width=12); acc += seg
            f = PX(56); w_ = d.textlength("VAR CHECK", font=f); d.text((cx - w_ / 2, y0 - 100), "VAR CHECK", font=f, fill=WHITE, stroke_width=6, stroke_fill=DARK)
        else:
            q = sstep(0.45, 1, p); w_ = bw + (W + 40 - bw) * q; h_ = bh + (H + 40 - bh) * q
            inner = Bm.resize((int(w_), int(h_)), Image.BILINEAR) if q < 0.999 else Bm
            out = A.copy(); d = ImageDraw.Draw(out, "RGBA"); d.rectangle([0, 0, W, H], fill=(6, 10, 18, 150))
            out.paste(inner, (int(cx - w_ / 2), int(cy - h_ / 2))); d = ImageDraw.Draw(out)
            d.rectangle([cx - w_ / 2, cy - h_ / 2, cx + w_ / 2, cy + h_ / 2], outline=WHITE, width=12)
        return out
    if kind == "runner":
        x = -380 + p * (W + 760); out = A.copy(); c_ = int(min(W, max(0, x)))
        if c_ > 0: out.paste(Bm.crop((0, 0, c_, H)), (0, 0))
        d = ImageDraw.Draw(out)
        for i, y in enumerate((360, 500, 640, 780, 920)):
            ln = 260 + 90 * (i % 2); d.line([(x - 260 - ln, y), (x - 260, y)], fill=WHITE, width=10 - 2 * (i % 2))
        d.rectangle([c_ - 8, 0, c_, H], fill=WHITE)
        S = sprite("runner", p * 0.56); out.alpha_composite(S, (int(x - 350), -10)); return out
    if kind == "ball":
        q = p ** 1.8; r = 50 * math.exp(q * math.log(2600 / 50)); cx = W * (0.2 + 0.3 * sstep(0, 0.7, p)); cy = H * (1.02 - 0.52 * sstep(0, 0.7, p))
        out = A.copy()
        if p > 0.38:
            m = Image.new("L", (W, H), 0); ri = r * 0.93; ImageDraw.Draw(m).ellipse([cx - ri, cy - ri, cx + ri, cy + ri], fill=255); out.paste(Bm, (0, 0), m)
        d = ImageDraw.Draw(out)
        if p <= 0.38:
            L = ball_icon(max(8, int(r))).rotate(-p * 900, resample=Image.BICUBIC); out.alpha_composite(L, (int(cx - L.width / 2), int(cy - L.height / 2)))
        else: d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=DARK, width=max(6, int(r * 0.07)))
        return out
    raise ValueError(kind)

# ================================================================== A FRAME
SC.TRANSFN = transition
def scene_at(T):
    c = [i for i in SHOWN if T >= SB[i]]; return c[-1] if c else SHOWN[0]
def scene(i, T):
    u = T - P0[i]; D = SE[i] - P0[i]; return SC.SCENES[i](u, D, WF[i]).convert("RGBA")
def frame(T, check=None):
    BOX.clear(); i = scene_at(T); n = SHOWN.index(i); trans = None
    if n > 0 and T < SB[i] + TR / 2: trans = (SHOWN[n - 1], i, SB[i])
    elif n + 1 < len(SHOWN) and T > SB[SHOWN[n + 1]] - TR / 2: trans = (i, SHOWN[n + 1], SB[SHOWN[n + 1]])
    fc = face_at(T); full = False
    if trans and not fc:
        a, b, t0 = trans; p = min(1, max(0, (T - (t0 - TR / 2)) / TR))
        A = scene(a, min(T, t0 - 1e-3)); Bm = scene(b, max(T, t0)); BOX.clear()
        im = transition(TRANS.get(b, "whip"), A, Bm, p)
    else:
        im = scene(i, T)
        if fc:
            f, v, span = fc; full = f["mode"] in ("full", "split")
            base = im; F = face_frame(T, f, v, span, base)
            pin = v / WIPE; pout = (span - v) / WIPE
            if pin < 1 or pout < 1:                  # v2: in and out with the short's wipes (build7 transition kinds)
                saved = dict(BOX); BOX.clear(); q = min(pin, pout)
                im = transition(f["wipe"], base, F, pin) if pin < pout else transition(f.get("wout", "flip"), F, base, 1 - pout)
                if q > 0.6: BOX.update(saved)
                full = full and q > 0.5
            else: im = F
    st = still_at(T)
    if st:                                       # a real photo over the scene: a fast flash-in (0.12 s) and a 0.18 s fade out
        s_, u, dur = st; P = photo(s_["fn"], u, dur, s_["tag"], s_["credit"], s_["focus"], s_.get("tag_xy"))
        a = min(1.0, u / 0.12, (dur - u) / 0.18); saved = dict(BOX)
        im = P if a >= 1 else Image.blend(im.convert("RGBA"), P, max(0.0, a))
        if u < 0.16: im.alpha_composite(Image.new("RGBA", (W, H), (255, 255, 255, int(160 * (1 - u / 0.16)))))
        if a < 1: BOX.clear()
        else: BOX.clear(); BOX.update({k: v for k, v in saved.items() if k == "label:phototag"})
        if a > 0.5: full = "photo"               # the photo is full screen: no chapter bar over it (the Arsenal frame has its own score)
    top_bar(im, T, hidden=full); caption(im, T, hidden=card_at(T) is not None); chapter_card(im, T)
    if check is not None and not trans: check.append((T, i, problems(), dict(BOX)))
    return im.convert("RGB")

def problems():
    """Measured per frame: a caption over anything but the background or a body; a label over a face; the bar over
    anything; a caption outside the 5 % title-safe area; a label or caption off the screen."""
    bad = []; ks = list(BOX)
    for a_ in range(len(ks)):
        for b_ in range(a_ + 1, len(ks)):
            a, b = ks[a_], ks[b_]; A, B = BOX[a], BOX[b]
            if not (A[0] < B[2] and B[0] < A[2] and A[1] < B[3] and B[1] < A[3]): continue
            ca, cb = a.split(":")[0], b.split(":")[0]
            if "fx" in (ca, cb) or ca == cb == "caption": continue
            pair = {ca, cb}
            if "caption" in pair and pair & {"label", "head", "bar"}: bad.append(f"{a} x {b}")
            elif "bar" in pair and pair & {"label", "head"}: bad.append(f"{a} x {b}")
            elif pair == {"head", "label"}: bad.append(f"{a} x {b}")
    for k_, (x0, y0, x1, y1) in BOX.items():
        c = k_.split(":")[0]
        if c == "caption" and (x0 < SAFE[0] or x1 > SAFE[2] or y1 > SAFE[3] or y0 < SAFE[1]): bad.append(f"{k_} outside title-safe")
        if c == "label" and (x0 < 0 or x1 > W or y0 < 0 or y1 > H): bad.append(f"{k_} off screen ({x0:.0f},{y0:.0f},{x1:.0f},{y1:.0f})")
        if c == "head" and k_ != "head:harry" and (y0 < 0 or x0 < 0 or x1 > W): bad.append(f"{k_} cut off by the frame edge")
    return bad

# ================================================================== RENDER
OUT_W = W
def _render(fi):
    im = frame(fi / FPS)
    if OUT_W != W: im = im.resize((OUT_W, OUT_W * 9 // 16), Image.BILINEAR)
    return im.tobytes()
def _check(fi):
    out = []; frame(fi / FPS, out); return out[0] if out else None

def voice_cut(path):
    """Harry's voice, cut by the edit list (10 ms fades at each join) -> wav at the output timing."""
    import soundfile as sf
    x, sr = sf.read(VOICE, dtype="float32")
    if x.ndim > 1: x = x.mean(1)
    parts = []
    for a, b in TLN.edl:
        seg = x[int(max(0, a) * sr):int(b * sr)].copy(); n = min(len(seg) // 2, int(0.01 * sr))
        if n: seg[:n] *= np.linspace(0, 1, n); seg[-n:] *= np.linspace(1, 0, n)
        parts.append(seg)
    y = np.concatenate(parts); y = np.concatenate([y, np.zeros(int((TOTAL - len(y) / sr + 0.1) * sr), np.float32)])
    y /= max(1.0, np.abs(y).max() / 0.95); sf.write(path, y, sr); return path

def render(out, fps=FPS, width=W, audio=None, procs=4):
    global OUT_W; OUT_W = width; N = int(round(TOTAL * fps)); hgt = width * 9 // 16
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{width}x{hgt}", "-r", str(fps), "-i", "-"]
    cmd += (["-i", audio, "-c:a", "aac", "-b:a", "192k"] if audio else ["-an"])
    cmd += ["-c:v", "libx264", "-preset", "medium", "-crf", "18" if width == W else "23", "-pix_fmt", "yuv420p", "-r", str(FPS), "-shortest" if audio else "-y", out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    idx = [int(round(k * FPS / fps)) for k in range(N)]
    with Pool(procs) as pool:
        for n, b in enumerate(pool.imap(_render, idx, chunksize=6)):
            p.stdin.write(b)
            if n % 600 == 0: print(f"   frame {n}/{N}", flush=True)
    p.stdin.close(); p.wait(); print(out, f"{TOTAL:.1f} s")

def summary():
    rows = [f"total {TOTAL:.1f} s ({int(TOTAL // 60)}:{TOTAL % 60:04.1f}); voice {TLN.voice_end:.1f} s; face on screen {FACE_T:.1f} s = {100 * FACE_T / TOTAL:.0f} %"]
    for f in FACE: a, b = f["win"]; rows.append(f"   face p{f['para']:02d} {f['mode']:8s} {a:6.2f}-{b:6.2f} ({b - a:.1f} s)")
    gaps = [FACE[k + 1]["win"][0] - FACE[k]["win"][1] for k in range(len(FACE) - 1)]
    rows.append(f"   shortest graphics stretch between face moments: {min(gaps):.1f} s")
    return "\n".join(rows)

def directions():
    out = ["| # | Time (estimate) | The line | What to do |", "|---|---|---|---|"]
    for n, f in enumerate(FACE, 1):
        i = f["para"]; a, b = f["win"]; line = SCRIPT.paras[i]["text"]
        out.append(f"| {n} | {int(a // 60)}:{a % 60:04.1f} ({b - a:.0f} s) | {line} | {f['do']} |")
    return "\n".join(out)

if __name__ == "__main__":
    os.makedirs(SCRATCH, exist_ok=True); os.makedirs(WK, exist_ok=True)
    print(summary())
    if "--directions" in ARGS: print(directions()); sys.exit()
    if "--still" in ARGS:
        for t in [float(a) for a in ARGS[ARGS.index("--still") + 1:]]:
            out = []; im = frame(t, out); fn = f"{SCRATCH}/still_{t:06.2f}.jpg"; im.save(fn, quality=92); print(fn, out[0][2] if out else "(transition)")
        sys.exit()
    if "--sheet" in ARGS:
        os.makedirs(SCRATCH + "/stills", exist_ok=True); ims = []
        for i in SHOWN:
            fw = [f for f in FACE if f["para"] == i]
            if fw: t = (fw[0]["win"][0] + fw[0]["win"][1]) / 2 + 0.3
            else: t = SB[i] + (SE[i] - SB[i]) * 0.72
            t = min(t, SE[i] - TR / 2 - 0.05); out = []; im = frame(t, out); fn = f"{SCRATCH}/stills/p{i:02d}.jpg"; im.save(fn, quality=90)
            ims.append((i, t, im)); print(f"p{i:02d} @ {t:6.2f}s:", (out[0][2] or "ok") if out else "(transition)")
        w_, h_, g = 480, 270, 14; cols = 5; rows = (len(ims) + cols - 1) // cols
        S = Image.new("RGB", (cols * w_ + (cols + 1) * g, rows * (h_ + 44) + g), (235, 235, 238)); d = ImageDraw.Draw(S)
        for n, (i, t, im) in enumerate(ims):
            x = g + (n % cols) * (w_ + g); y = g + (n // cols) * (h_ + 44); S.paste(im.resize((w_, h_), Image.LANCZOS), (x, y))
            d.text((x + 4, y + h_ + 6), f"p{i:02d}  {int(t // 60)}:{t % 60:05.2f}", font=PX(24), fill=INK)
        S.save(f"{SCRATCH}/sheet.jpg", quality=88); print(f"{SCRATCH}/sheet.jpg"); sys.exit()
    if "--check" in ARGS:
        N = int(round(TOTAL * FPS)); step = int(_arg("--step", "6"))
        with Pool(4) as p: res = [r for r in p.map(_check, range(0, N, step), chunksize=4) if r]
        per = {}
        for T, i, bad, box in res:
            e = per.setdefault(i, [0, 0, {}]); e[0] += 1
            if bad: e[1] += 1
            for b in bad: e[2].setdefault(b, []).append(round(T, 2))
        tot = sum(e[0] for e in per.values()); totb = sum(e[1] for e in per.values())
        for i in SHOWN:
            n, nb, d_ = per.get(i, [0, 0, {}])
            if nb: print(f"p{i:02d}: {n} frames checked, {nb} with problems")
            for b, ts in d_.items(): print(f"    {b}: {len(ts)} frames, {ts[0]}..{ts[-1]} s")
        print(f"CHECKED {tot} frames (every {step}th, transitions skipped): {totb} with problems"); sys.exit()
    if "--preview" in ARGS:
        render(WK + "/preview_long.mp4", fps=int(_arg("--fps", "15")), width=960); sys.exit()
    if "--final" in ARGS:
        ranges = [(TLN.src(f["win"][0]) - 0.3, TLN.src(f["win"][1]) + 0.3) for f in FACE]
        CAM.extract(ranges); CAM.lut()
        CAM.masks_for([r for r, f in zip(ranges, FACE) if f["mode"] not in ("full", "split")])
        wav = voice_cut(WK + "/voice_cut.wav")
        render(WK + "/knowitball-v31-long.mp4", fps=FPS, width=W, audio=wav); sys.exit()
