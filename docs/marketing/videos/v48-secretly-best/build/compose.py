# v48 compose: stills + drawn faces + captions + stamps -> frames piped to ffmpeg; VO retime + music mix.
# Usage: python3 compose.py <media dir> [--frames a:b] [--still t1,t2,...]
import json, math, os, subprocess, sys, random, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

M = sys.argv[1]; ST = M + "/stills"; FPS = 30; W, H = 1080, 1920
ARGS = sys.argv[2:]
FB = "/usr/share/fonts/opentype/inter/Inter-Black.otf"
FX = "/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf"
font = lambda p, s: ImageFont.truetype(p, s)

# ------------------------------------------------------------------ VO retime
def load_vo():
    raw = M + "/vo/vo44.wav"
    if not os.path.exists(raw):
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", M + "/vo/vo.mp3", "-ac", "1", "-ar", "44100", raw], check=True)
    w = wave.open(raw); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    T = json.load(open(M + "/vo/timing.json"))
    sr = 44100; out = []; t = 0.3; segs = []
    nb = M + "/vo/b1_v2.wav"
    if not os.path.exists(nb):
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", M + "/vo/b1_v2.mp3", "-ac", "1", "-ar", "44100", nb], check=True)
    wb = wave.open(nb); ab = np.frombuffer(wb.readframes(wb.getnframes()), np.int16).astype(np.float32) / 32768
    B1 = json.load(open(M + "/vo/b1_v2.json"))
    for i, L in enumerate(T):
        s0 = L["s"] - 0.04 if i == 0 else (T[i - 1]["e"] + L["s"]) / 2
        s0 = max(0, min(s0, L["s"] - 0.02))
        e0 = (L["e"] + T[i + 1]["s"]) / 2 if i + 1 < len(T) else L["e"] + 0.3
        e0 = max(e0, L["e"] + 0.02)
        gap_orig = (T[i + 1]["s"] - L["e"]) if i + 1 < len(T) else 0
        if L["id"] == "b1":   # v2: re-voiced line, same voice + settings
            L = B1; s0 = 0.0; e0 = min(len(ab) / sr, B1["e"] + 0.15)
            seg = ab[int(s0 * sr):int(e0 * sr)].copy()
        else:
            seg = a[int(s0 * sr):int(e0 * sr)].copy()
        n = len(seg); f = int(0.006 * sr); seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
        shift = t - s0
        L2 = dict(L); L2["s"] += shift; L2["e"] += shift
        L2["words"] = [{"w": x["w"], "s": x["s"] + shift, "e": x["e"] + shift} for x in L["words"]]
        out.append(L2); segs.append((int(t * sr), seg))
        extra = 0.0 if gap_orig >= 0.3 else (0.3 - max(gap_orig, 0))
        if L["id"] in ("s2", "z2", "b2", "h1", "m2", "f2"): extra += 0.12   # land the punchline
        t += (e0 - s0) + extra
    total = t + 2.6
    buf = np.zeros(int(total * sr) + 10, np.float32)
    for st, seg in segs: buf[st:st + len(seg)] += seg
    return out, buf, total

LINES, VOBUF, TOTAL = load_vo()
NF = int(TOTAL * FPS)
LID = {L["id"]: L for L in LINES}
def wt(lid, wi): return LID[lid]["words"][wi]["s"]

# ------------------------------------------------------------------ timeline
# (line, word index, shot, faces {person: expr}, extras)
TL = [
 ("q1", 0, "room_wide", {"sus": "smug"}, {}),
 ("q1", 5, "room_close", {"sus": "smug"}, {}),
 ("q1", 11, "room_close", {"sus": "sweat"}, {}),
 ("s1", 0, "room_det", {"det": "squint"}, {}),
 ("s1", 3, "pitch_front_green", {"pl": "proud"}, {"flash": 1, "stamp": ("EVIDENCE #1", "54 GOALS IN 52 GAMES")}),
 ("s2", 0, "room_det", {"det": "suspicious"}, {}),
 ("s3", 0, "pitch_front", {"pl": "sneaky"}, {"flash": 1}),
 ("s3", 9, "pitch_front", {"pl": "sneaky"}, {"stamp": ("EVIDENCE #2", "21 GOALS LAST SEASON")}),
 ("s4", 0, "room_two", {"sus": "nervous"}, {}),
 ("s4", 3, "room_close", {"sus": "nervous"}, {}),
 ("z1", 0, "pitch_miss", {}, {"flash": 1, "ball": 1}),
 ("z1", 3, "pitch_miss", {}, {"ball": 1, "stamp": ("EVIDENCE #3", "0 PREMIER LEAGUE GOALS")}),
 ("z1", 7, "pitch_close", {"pl": "shocked"}, {"stamp": ("EVIDENCE #3", "0 PREMIER LEAGUE GOALS")}),
 ("z2", 0, "room_close", {"sus": "blank"}, {}),
 ("z2", 6, "room_close", {"sus": "power"}, {"punch": 1}),
 ("b1", 0, "bench", {"bn": "bored", "mate1": "neutral", "mate2": "neutral"}, {"flash": 1}),
 ("b1", 3, "bench", {"bn": "bored", "mate1": "side", "mate2": "side"}, {"stamp": ("EVIDENCE #4", "BENCHED")}),
 ("b2", 0, "bench_close", {"bn": "bored"}, {}),
 ("b2", 5, "bench_close", {"bn": "cool"}, {"punch": 1}),
 ("h1", 0, "room_det", {"det": "squint"}, {}),
 ("h1", 5, "room_det", {"det": "suspicious"}, {"punch": 1, "turn": 1}),
 ("c1", 0, "board", {}, {"stamp": ("EVIDENCE #5", "3 GOALS. 0 IN THE LEAGUE")}),
 ("c2", 0, "pitch_close", {"pl": "shifty"}, {"flash": 1}),
 ("m1", 0, "pitch_close", {"pl": "neutral"}, {}),
 ("m1", 3, "pitch_close", {"pl": "mask"}, {"punch": 1}),
 ("m2", 0, "room_det", {"det": "stern"}, {}),
 ("f1", 0, "room_file", {"sus": "relaxed"}, {}),
 ("f1", 1, "room_file", {"sus": "relaxed"}, {"stamp": ("EVIDENCE #6", "AROUND £60M FEE")}),
 ("f2", 0, "room_close", {"sus": "smug"}, {}),
 ("f2", 4, "room_close", {"sus": "wink"}, {"punch": 1}),
 ("q2", 0, "room_wide", {"sus": "blank"}, {}),
 ("q2", 6, "room_close", {"sus": "blank"}, {}),
]
SEG = []
for i, (lid, wi, shot, faces, ex) in enumerate(TL):
    t0 = 0 if i == 0 else wt(lid, wi) - 0.05
    SEG.append([t0, None, shot, faces, ex])
for i in range(len(SEG)):
    SEG[i][1] = SEG[i + 1][0] if i + 1 < len(SEG) else TOTAL
# end hold: wink after VO
END_T = LINES[-1]["e"] + 1.0
SEG[-1][1] = END_T
SEG.append([END_T, TOTAL, "room_close", {"sus": "wink"}, {"punch": 1}])

# ------------------------------------------------------------------ captions
CAP_SUB = {"Yokeresh": "Gyökeres", "Yokeresh?": "Gyökeres?"}
HOT = {"fifty-four", "fifty-two", "twenty-one", "zero", "zero.", "nine", "eight", "three", "sixty", "million",
       "power.", "havertz.", "coincidence?", "mask.", "masks.", "obvious.", "suspicious.", "secretly", "best", "deep", "cover.", "bench.", "low."}
CHUNKS = []
for L in LINES:
    ws = L["words"]; i = 0
    while i < len(ws):
        w = CAP_SUB.get(ws[i]["w"], ws[i]["w"]); j = i + 1
        if j < len(ws) and len(w) + len(ws[j]["w"]) <= 9 and not w.endswith((".", "?", ",")) and len(w) <= 4:
            w = w + " " + CAP_SUB.get(ws[j]["w"], ws[j]["w"]); j += 1
        end = ws[j]["s"] if j < len(ws) else ws[-1]["e"] + 0.25
        hot = any(x.lower().strip(",") in HOT for x in w.split())
        CHUNKS.append((ws[i]["s"], end, w, hot)); i = j

# ------------------------------------------------------------------ assets
FACES = json.load(open(ST + "/faces.json"))
_cache = {}
def still(name):
    if name not in _cache:
        if name == "board": _cache[name] = make_board()
        else:
            a_ = np.asarray(Image.open(f"{ST}/{name}.jpg").convert("RGB")).astype(np.float32) / 255
            _cache[name] = Image.fromarray((np.clip(a_ ** 0.85 * 1.06, 0, 1) * 255).astype(np.uint8))
    return _cache[name]

def make_board():
    rnd = np.random.default_rng(4)
    base = np.zeros((H, W, 3), np.float32); base[:] = (120, 82, 48)
    n = rnd.normal(0, 14, (H // 4, W // 4, 1)); n = np.repeat(np.repeat(n, 4, 0), 4, 1)
    base += n; yy, xx = np.mgrid[0:H, 0:W]
    v = 1 - 0.55 * (((xx - W / 2) / W) ** 2 + ((yy - 820) / H) ** 2) * 2.2
    base *= np.clip(v, 0.25, 1)[..., None]
    im = Image.fromarray(np.clip(base, 0, 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    d.rectangle((0, 0, W, 250), fill=(40, 30, 22))
    def card(x, y, w, h, rot, lines, col=(245, 240, 225), tcol=(30, 25, 20), fs=56):
        c = Image.new("RGBA", (w, h), col + (255,)); cd = ImageDraw.Draw(c)
        yy = h // 2 - (len(lines) * (fs + 10)) // 2
        for t, tc in lines:
            f = font(FB, fs); tw = cd.textlength(t, font=f); cd.text(((w - tw) / 2, yy), t, font=f, fill=tc or tcol); yy += fs + 10
        c = c.rotate(rot, expand=True, resample=Image.BICUBIC)
        sh = Image.new("RGBA", c.size, (0, 0, 0, 0)); sh.paste((0, 0, 0, 110), (0, 0), c)
        im.paste(sh.filter(ImageFilter.GaussianBlur(8)), (x + 10, y + 14), sh.filter(ImageFilter.GaussianBlur(8)))
        im.paste(c, (x, y), c)
        return (x + c.size[0] // 2, y + 20)
    pins = []
    pins.append(card(90, 440, 400, 220, 4, [("CUP GOAL", None), ("#1", (180, 20, 20))]))
    pins.append(card(590, 430, 400, 220, -5, [("CUP GOAL", None), ("#2", (180, 20, 20))]))
    pins.append(card(330, 660, 400, 220, 3, [("CUP GOAL", None), ("#3", (180, 20, 20))]))
    pins.append(card(160, 880, 760, 250, -2, [("PREMIER LEAGUE", None), ("GOALS: 0", (190, 20, 20))], fs=70))
    for i in range(len(pins)):
        for j in range(i + 1, len(pins)):
            d.line([pins[i], pins[j]], fill=(200, 20, 25), width=7)
    for p in pins:
        d.ellipse((p[0] - 16, p[1] - 16, p[0] + 16, p[1] + 16), fill=(220, 30, 30), outline=(90, 0, 0), width=3)
    # red ring round the zero
    d.ellipse((560, 1000, 900, 1120), outline=(220, 20, 20), width=12)
    return im

# ------------------------------------------------------------------ faces
INK = (38, 24, 18)
def face_patch(expr, R, t, person, skin, s=2):
    S = int(R * 2.7) * s; c = S / 2; u = R * s
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    P = lambda x, y: (c + x * u, c + y * u)
    def ell(x, y, rx, ry, **k): d.ellipse((c + (x - rx) * u, c + (y - ry) * u, c + (x + rx) * u, c + (y + ry) * u), **k)
    lw = max(2, int(0.035 * u))
    blink = (t % 2.9) < 0.1 and expr not in ("proud", "relaxed", "cool", "power", "mask")
    det = person == "det"
    look = {"sneaky": (0.9, 0.1), "nervous": (-0.9, 0), "side": (0.8, 0.2), "bored": (0, 0.7), "shifty": (math.copysign(1, math.sin(t * 5)), 0),
            "smug": (0, 0.1), "suspicious": (0, 0)}.get(expr, (0, 0))
    lid = {"smug": 0.45, "squint": 0.55, "sneaky": 0.35, "bored": 0.55, "shifty": 0.3, "stern": 0.35, "suspicious": 0.25}.get(expr, 0.0)
    if blink: lid = 1.0
    ER = (0.15, 0.19) if expr not in ("shocked", "blank") else (0.18, 0.23)
    # eyes
    for k, sx in enumerate((-1, 1)):
        ex, ey = 0.31 * sx, -0.08
        closed = (expr in ("proud", "relaxed")) or (expr == "wink" and sx == 1)
        if expr == "cool": continue
        if closed:
            if expr == "proud" or expr == "wink":
                d.arc((c + (ex - 0.14) * u, c + (ey - 0.05) * u, c + (ex + 0.14) * u, c + (ey + 0.2) * u), 200, 340, fill=INK, width=lw + 2)
            else:
                d.arc((c + (ex - 0.14) * u, c + (ey - 0.15) * u, c + (ex + 0.14) * u, c + (ey + 0.08) * u), 20, 160, fill=INK, width=lw + 2)
            continue
        if expr == "power":
            ell(ex, ey, ER[0], ER[1], fill=(255, 230, 60, 255), outline=INK, width=lw); continue
        lidk = lid
        if expr == "suspicious" and sx == -1: lidk = 0.55
        ell(ex, ey, ER[0], ER[1], fill=(252, 250, 244, 255), outline=INK, width=lw)
        pr = 0.075 if expr not in ("shocked",) else 0.04
        px, py = ex + look[0] * 0.06, ey + look[1] * 0.06 + (0.03 if lidk > 0.3 else 0)
        ell(px, py, pr, pr * 1.12, fill=INK)
        ell(px + pr * 0.35, py - pr * 0.4, pr * 0.3, pr * 0.3, fill=(255, 255, 255, 255))
        if lidk > 0:
            top = ey - ER[1] - 0.02; bot = ey - ER[1] + 2 * ER[1] * lidk
            # lid: skin fill clipped to the eye ellipse
            m = Image.new("L", (S, S), 0); md = ImageDraw.Draw(m)
            md.ellipse((c + (ex - ER[0] - 0.01) * u, c + (ey - ER[1] - 0.01) * u, c + (ex + ER[0] + 0.01) * u, c + (ey + ER[1] + 0.01) * u), fill=255)
            md2 = Image.new("L", (S, S), 0); ImageDraw.Draw(md2).rectangle((0, 0, S, c + bot * u), fill=255)
            m = Image.fromarray(np.minimum(np.array(m), np.array(md2)))
            im.paste(Image.new("RGBA", (S, S), skin + (255,)), (0, 0), m)
            d.line([P(ex - ER[0], bot), P(ex + ER[0], bot)], fill=INK, width=lw)
            ell(ex, ey, ER[0], ER[1], outline=INK, width=lw)
    if expr == "power":
        g = im.copy().filter(ImageFilter.GaussianBlur(0.12 * u)); im = Image.alpha_composite(g, im); d = ImageDraw.Draw(im)
    if expr == "cool":
        for sx in (-1, 1):
            d.rounded_rectangle((c + (0.31 * sx - 0.2) * u, c - 0.2 * u, c + (0.31 * sx + 0.2) * u, c + 0.06 * u), radius=0.09 * u, fill=(15, 15, 18, 255))
            d.line([P(0.31 * sx - 0.12, -0.13), P(0.31 * sx - 0.03, -0.13)], fill=(255, 255, 255, 200), width=lw)
        d.line([P(-0.12, -0.1), P(0.12, -0.1)], fill=(15, 15, 18), width=lw * 2)
    # brows
    B = {"smug": (0.0, -0.04), "squint": (0.07, 0.07), "sweat": (-0.08, -0.08), "sneaky": (0.02, -0.06), "nervous": (-0.07, -0.07),
         "shocked": (-0.02, -0.02), "power": (0.08, 0.08), "bored": (0, 0), "suspicious": (0.07, -0.08), "stern": (0.1, 0.1),
         "mask": (0.09, 0.09), "shifty": (0.04, 0.04), "neutral": (0, 0), "blank": (0, 0), "wink": (0.0, -0.05), "proud": (-0.03, -0.03),
         "relaxed": (-0.02, -0.02), "side": (0, 0), "cool": (0, 0)}[expr]
    by = -0.37 if expr not in ("shocked",) else -0.45
    if expr != "cool":
        for k, sx in enumerate((-1, 1)):
            tilt = B[k]
            inner = (0.12 * sx, by + tilt); outer = (0.44 * sx, by - tilt * 0.4)
            d.line([P(*inner), P(*outer)], fill=INK, width=int(lw * 2.0))
    # mouth
    my = 0.38
    def arc(x0, y0, x1, y1, a0, a1, w=lw + 2): d.arc((c + x0 * u, c + y0 * u, c + x1 * u, c + y1 * u), a0, a1, fill=INK, width=w)
    if det:
        d.chord((c - 0.3 * u, c + 0.12 * u, c + 0.3 * u, c + 0.42 * u), 180, 360, fill=(30, 18, 12, 255))
    if expr in ("neutral", "side"): arc(-0.14, 0.22, 0.14, 0.42, 20, 160)
    elif expr in ("smug", "sneaky", "shifty", "cool", "power"):
        arc(-0.18, 0.18, 0.2, 0.42, 10, 120); d.line([P(-0.18, 0.31), P(-0.1, 0.34)], fill=INK, width=lw)
    elif expr == "sweat":
        d.rounded_rectangle((c - 0.2 * u, c + 0.28 * u, c + 0.2 * u, c + 0.44 * u), radius=0.05 * u, fill=(250, 250, 245, 255), outline=INK, width=lw)
        for x in (-0.1, 0, 0.1): d.line([P(x, 0.28), P(x, 0.44)], fill=INK, width=max(1, lw // 2))
        d.line([P(-0.2, 0.36), P(0.2, 0.36)], fill=INK, width=max(1, lw // 2))
        dr = 0.11; x0, y0 = 0.56, -0.38 + (t % 1.2) * 0.08
        d.polygon([P(x0, y0 - dr * 1.8), P(x0 - dr * 0.85, y0 + dr * 0.1), P(x0 + dr * 0.85, y0 + dr * 0.1)], fill=(140, 210, 255, 255))
        ell(x0, y0 + 0.02, dr * 0.9, dr * 0.9, fill=(140, 210, 255, 255), outline=(60, 120, 180, 255), width=max(1, lw // 2))
    elif expr == "proud":
        d.chord((c - 0.24 * u, c + 0.12 * u, c + 0.24 * u, c + 0.5 * u), 0, 180, fill=(90, 20, 20, 255), outline=INK, width=lw)
        d.chord((c - 0.18 * u, c + 0.31 * u, c + 0.18 * u, c + 0.49 * u), 200, 340, fill=(230, 90, 100, 255))
    elif expr == "nervous":
        pts = [P(-0.18 + i * 0.06, 0.36 + (0.03 if i % 2 else -0.03)) for i in range(7)]; d.line(pts, fill=INK, width=lw + 1)
    elif expr in ("shocked",): ell(0, 0.38, 0.08, 0.11, fill=(70, 15, 15, 255), outline=INK, width=lw)
    elif expr in ("blank", "bored"): d.line([P(-0.12, 0.36), P(0.12, 0.36)], fill=INK, width=lw + 1)
    elif expr in ("squint", "suspicious"): d.line([P(-0.13, 0.34), P(0.13, 0.31)], fill=INK, width=lw + 1)
    elif expr == "stern": arc(-0.15, 0.32, 0.15, 0.5, 200, 340)
    elif expr in ("relaxed", "wink"): arc(-0.2, 0.12, 0.2, 0.44, 15, 165)
    if expr == "wink":
        for k in range(4):
            a = k * math.pi / 2 + 0.4; x0, y0 = 0.62, -0.42
            d.line([P(x0, y0), P(x0 + 0.1 * math.cos(a), y0 + 0.1 * math.sin(a))], fill=(255, 245, 200, 255), width=lw)
    if expr == "mask":
        hs = tuple(min(255, int(v * 1.18 + 12)) for v in skin)
        hd = tuple(int(v * 0.8) for v in hs)
        ol = (90, 55, 40, 255)
        for sx in (-1, 1):   # two rounded mitts meeting over the mouth
            ell(0.2 * sx, 0.4, 0.27, 0.25, fill=hs + (255,), outline=ol, width=lw)
            ell(0.42 * sx, 0.3, 0.09, 0.12, fill=hs + (255,), outline=ol, width=max(1, lw - 1))   # thumbs
        ell(0, 0.4, 0.07, 0.2, fill=hs + (255,))
        for k in range(3):   # soft knuckle lines
            y = 0.3 + k * 0.08
            d.arc((c - 0.12 * u, c + (y - 0.04) * u, c + 0.12 * u, c + (y + 0.04) * u), 200, 340, fill=hd + (255,), width=max(1, lw // 2 + 1))
    out = im.resize((S // s, S // s), Image.LANCZOS)
    return out

# ------------------------------------------------------------------ overlays
def text_img(txt, f, fill, stroke=10, scol=(0, 0, 0)):
    d0 = ImageDraw.Draw(Image.new("L", (1, 1)))
    x0, y0, x1, y1 = d0.textbbox((0, 0), txt, font=f, stroke_width=stroke)
    im = Image.new("RGBA", (x1 - x0 + 8, y1 - y0 + 8), (0, 0, 0, 0))
    ImageDraw.Draw(im).text((4 - x0, 4 - y0), txt, font=f, fill=fill, stroke_width=stroke, stroke_fill=scol)
    return im

def paste_c(base, im, cx, cy, scale=1.0, rot=0):
    if scale != 1.0: im = im.resize((max(1, int(im.width * scale)), max(1, int(im.height * scale))), Image.BICUBIC)
    if rot: im = im.rotate(rot, expand=True, resample=Image.BICUBIC)
    base.alpha_composite(im, (int(cx - im.width / 2), int(cy - im.height / 2)))

TAG = None
def tag_img():
    global TAG
    if TAG is None:
        f = font(FB, 46); txt = "SUSPECT: GYÖKERES"
        tw = int(ImageDraw.Draw(Image.new("L", (1, 1))).textlength(txt, font=f))
        im = Image.new("RGBA", (tw + 120, 92), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
        d.rounded_rectangle((0, 0, im.width - 1, 91), radius=46, fill=(12, 12, 14, 200), outline=(255, 255, 255, 60), width=2)
        d.ellipse((34, 34, 58, 58), fill=(230, 40, 40, 255))
        d.text((76, 18), txt, font=f, fill=(255, 255, 255, 255))
        TAG = im
    return TAG

CAPF = font(FB, 100); STF = font(FB, 74); STF2 = font(FX, 34)
CAP_Y = 1395; STAMP_Y = 1215

def ease(x): x = max(0, min(1, x)); return 1 - (1 - x) ** 3

# dust motes for the room
rng = np.random.default_rng(7)
DUST = rng.uniform(0, 1, (45, 4))

LAYERS = json.load(open(ST + "/layers.json"))
def _bright(im):
    a_ = np.asarray(im).astype(np.float32) / 255
    if a_.shape[2] == 4:
        a_[..., :3] = np.clip(a_[..., :3] ** 0.85 * 1.06, 0, 1)
    else:
        a_ = np.clip(a_ ** 0.85 * 1.06, 0, 1)
    return Image.fromarray((a_ * 255).astype(np.uint8))
_lc = {}
def limg(path, mode):
    if path not in _lc: _lc[path] = _bright(Image.open(path).convert(mode))
    return _lc[path]
POSEV = [("q1", 11, "shrug", 1.0), ("s4", 0, "shrug", 1.1), ("z1", 7, "armup", 1.6), ("z2", 0, "shrug", 1.0),
         ("b2", 0, "shrug", 1.2), ("f1", 5, "shrug", 1.2), ("f2", 0, "shrug", 1.0)]
POSEV = [(wt(l, w) - 0.05, p, d) for l, w, p, d in POSEV]
def pose_at(t, poses):
    for t0, p, d in POSEV:
        if p in poses and t0 <= t < t0 + d:
            x = t - t0; bump = math.sin(min(1, x / 0.18) * math.pi / 2) if x < d - 0.15 else max(0, (t0 + d - t) / 0.15)
            return (p if (x < d - 0.08) else "base"), bump
    return "base", 0.0
def rot_pt(x, y, cx, cy, ang, dy):
    th = math.radians(ang); c, s_ = math.cos(th), math.sin(th)
    return cx + (x - cx) * c + (y - cy) * s_, cy - (x - cx) * s_ + (y - cy) * c + dy
def composite(shot, t):
    """Clean plate + the main person's pose layer, leaned/shrugged. Returns (image, main, transform)."""
    key = shot.replace("_green", ""); suf = "_green" if shot.endswith("_green") else ""
    if key not in LAYERS: return still(shot), None, None
    L = LAYERS[key]; base = limg(f"{ST}/{key}_clean.jpg", "RGB").convert("RGBA")
    pose, bump = pose_at(t, L["poses"])
    ph = (hash(key) % 100) / 16.0
    ang = 1.5 * math.sin(2 * math.pi * t / 3.4 + ph) + 2.2 * bump * math.sin(t * 9)
    dy = -14 * bump + 3 * math.sin(2 * math.pi * t / 1.7 + ph)
    pv = L["pivot"]
    if L["feet"][1] < H and key.startswith("pitch"):
        fx0, fy0 = L["feet"]; sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); sd = ImageDraw.Draw(sh)
        rr = 70 if key != "pitch_miss" else 55
        sd.ellipse((fx0 - rr * 1.6, fy0 - rr * 0.35, fx0 + rr * 1.6, fy0 + rr * 0.35), fill=(0, 20, 0, 110))
        base.alpha_composite(sh.filter(ImageFilter.GaussianBlur(14)))
    lay = limg(f"{ST}/{key}_L_{pose}{suf}.png", "RGBA")
    lay = lay.rotate(ang, resample=Image.BICUBIC, center=(pv[0], pv[1]), translate=(0, dy))
    base.alpha_composite(lay)
    return base.convert("RGB"), L["main"], (pv[0], pv[1], ang, dy)

def frame(fi):
    t = fi / FPS
    si = max(i for i, s in enumerate(SEG) if s[0] <= t + 1e-6)
    t0, t1, shot, faces, ex = SEG[si]
    # shot start (for push): first segment index with the same shot continuously
    k = si
    while k > 0 and SEG[k - 1][2] == shot: k -= 1
    ts = SEG[k][0]; te = t1
    j = si
    while j + 1 < len(SEG) and SEG[j + 1][2] == shot: j += 1
    te = SEG[j][1]
    src, mainp, tf = composite(shot, t)
    fdat = FACES.get(shot, {})
    # push-in centred on main face
    if fdat:
        main = list(fdat.values())[0]; ax, ay = main["cx"], main["cy"]
    else:
        ax, ay = W / 2, H * 0.45
    p = (t - ts) / max(0.5, te - ts)
    z = 1.0 + 0.07 * p
    pt = t - t0
    if ex.get("punch"): z *= 1.0 + 0.09 * (1 - ease(pt / 0.25))
    if ex.get("flash") and pt < 0.3: z *= 1.0 + 0.12 * (1 - ease(pt / 0.3))
    if shot == "board": ax, ay = W / 2, 900
    # affine: out(x,y) -> src((x-ax)/z+ax, ...)
    a = 1 / z
    img = src.transform((W, H), Image.AFFINE, (a, 0, ax - ax * a, 0, a, ay - ay * a), resample=Image.BICUBIC).convert("RGBA")
    if shot.startswith("room") or shot == "board":
        d = ImageDraw.Draw(img)
        for (x, y, sz, ph) in DUST:
            xx = (x * W + 25 * math.sin(t * 0.6 + ph * 6)) % W; yy = (y * H + t * 18 * (0.5 + ph)) % H
            r = 1.5 + sz * 2.5; al = int(90 + 80 * math.sin(t * 2 + ph * 9) ** 2)
            d.ellipse((xx - r, yy - r, xx + r, yy + r), fill=(255, 240, 210, al))
    # faces
    for person, expr in faces.items():
        if person not in fdat: continue
        f = dict(fdat[person])
        if person == mainp and tf:
            f["cx"], f["cy"] = rot_pt(f["cx"], f["cy"], tf[0], tf[1], tf[2], tf[3])
        if ex.get("turn") and person == "det":
            u = ease(pt / 0.5) * (1 - ease((pt - (t1 - t0) + 0.35) / 0.35))
            f["fx"] = f["fx"] + 0.75 * u
        cx = (f["cx"] - ax) * z + ax; cy = (f["cy"] - ay) * z + ay; R = f["r"] * z
        bob = math.sin(t * 2.2 + hash(person) % 7) * R * 0.012
        fx_, fy_ = f["fx"], f["fy"]
        fcx = cx + fx_ * R * 0.55; fcy = cy + fy_ * R * 0.55 + R * 0.14 + bob
        sx, sy = int(f["cx"] + fx_ * f["r"] * 0.3), int(f["cy"] + f["r"] * 0.35)
        sx = min(max(sx, 0), W - 1); sy = min(max(sy, 0), H - 1)
        reg = np.array(src.crop((sx - 6, sy - 6, sx + 6, sy + 6))).reshape(-1, 3).mean(0)
        skin = tuple(int(v) for v in reg)
        fp = face_patch(expr, R, t, person, skin)
        sq = max(0.6, 1 - abs(fx_) * 0.5)
        if sq < 0.98: fp = fp.resize((max(1, int(fp.width * sq)), fp.height), Image.LANCZOS)
        img.alpha_composite(fp, (int(fcx - fp.width / 2), int(fcy - fp.height / 2)))
    # flash
    if ex.get("flash") and pt < 0.1:
        img = Image.blend(img, Image.new("RGBA", (W, H), (255, 255, 255, 255)), 0.6 * (1 - pt / 0.1))
    # vignette
    img.alpha_composite(VIG)
    # suspect tag
    if t > 0.4:
        tg = tag_img(); a2 = ease((t - 0.4) / 0.3)
        paste_c(img, tg, W / 2, 335 - 20 * (1 - a2), 0.9 + 0.1 * a2)
    # stamp
    st = None
    for s in SEG[:si + 1][::-1]:
        if s[2] != shot and s is not SEG[si]: break
        if "stamp" in s[4]: st = (s[0], s[4]["stamp"]); break
    if st and shot == SEG[si][2]:
        sa = ease((t - st[0]) / 0.18); sc = 1.5 - 0.5 * sa
        lab, big = st[1]
        bi = text_img(big, STF, (255, 214, 0, 255), stroke=9)
        li = text_img(lab, STF2, (255, 255, 255, 255), stroke=6)
        if bi.width > W - 90:
            r_ = (W - 90) / bi.width; bi = bi.resize((int(bi.width * r_), int(bi.height * r_)), Image.LANCZOS)
        box = Image.new("RGBA", (bi.width + 60, bi.height + li.height + 50), (0, 0, 0, 0)); bd = ImageDraw.Draw(box)
        bd.rounded_rectangle((0, 0, box.width - 1, box.height - 1), radius=26, fill=(10, 10, 12, 170), outline=(255, 214, 0, 255), width=5)
        box.alpha_composite(li, ((box.width - li.width) // 2, 16)); box.alpha_composite(bi, ((box.width - bi.width) // 2, 20 + li.height))
        paste_c(img, box, W / 2, STAMP_Y, sc, rot=-3)
    # caption
    for (c0, c1, w, hot) in CHUNKS:
        if c0 - 0.02 <= t < c1:
            ci = text_img(w, CAPF, (255, 221, 0, 255) if hot else (255, 255, 255, 255), stroke=11)
            if ci.width > W - 80:
                r_ = (W - 80) / ci.width; ci = ci.resize((int(ci.width * r_), int(ci.height * r_)), Image.LANCZOS)
            pa = ease((t - c0) / 0.12); paste_c(img, ci, W / 2, CAP_Y, 1.18 - 0.18 * pa)
            break
    # end question
    if t > END_T - 0.2:
        q = text_img("SECRETLY THE BEST?", font(FB, 84), (255, 221, 0, 255), stroke=10)
        paste_c(img, q, W / 2, CAP_Y, 0.9 + 0.1 * ease((t - END_T + 0.2) / 0.2))
    return img.convert("RGB")

yy, xx = np.mgrid[0:H, 0:W]
vg = np.clip(((xx - W / 2) / (W * 0.75)) ** 2 + ((yy - H * 0.45) / (H * 0.7)) ** 2, 0, 1) ** 1.6
VIG = Image.fromarray(np.dstack([np.zeros((H, W, 3), np.uint8), (vg * 150).astype(np.uint8)]), "RGBA")

# ------------------------------------------------------------------ ball flight over the bar (pitch_miss)
_frame = frame
def frame_with_ball(fi):
    t = fi / FPS
    si = max(i for i, s in enumerate(SEG) if s[0] <= t + 1e-6)
    img = _frame(fi)
    if SEG[si][4].get("ball"):
        k = si
        while k > 0 and SEG[k - 1][4].get("ball"): k -= 1
        tt = t - SEG[k][0]; p = min(1, tt / 1.25)
        P0, C, P2 = (600, 1420), (520, 120), (420, 560)
        def bz(q): return ((1 - q) ** 2 * P0[0] + 2 * (1 - q) * q * C[0] + q * q * P2[0], (1 - q) ** 2 * P0[1] + 2 * (1 - q) * q * C[1] + q * q * P2[1])
        rad = lambda q: 60 - 24 * q
        ov = Image.new("RGBA", img.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
        pts = [bz(p * i / 40) for i in range(41)]
        for i in range(1, 41):
            a_ = int(200 * (i / 40) ** 1.5)
            d.line([pts[i - 1], pts[i]], fill=(255, 255, 255, a_), width=max(3, int(rad(p * i / 40) * 0.9)))
        bx, by = bz(p); r = rad(p)
        d.ellipse((bx - r, by - r, bx + r, by + r), fill=(250, 250, 250, 255), outline=(25, 25, 25, 255), width=4)
        for k3 in range(5):
            a3 = k3 * 2 * math.pi / 5 + tt * 9
            px_, py_ = bx + r * 0.5 * math.cos(a3), by + r * 0.5 * math.sin(a3)
            d.regular_polygon((px_, py_, r * 0.2), 5, fill=(30, 30, 30, 255))
        img = Image.alpha_composite(img.convert("RGBA"), ov).convert("RGB")
    return img

if __name__ == "__main__":
    if "--still" in ARGS:
        ts = [float(x) for x in ARGS[ARGS.index("--still") + 1].split(",")]
        ims = [frame_with_ball(int(x * FPS)).resize((360, 640)) for x in ts]
        cols = 6; rows = math.ceil(len(ims) / cols)
        sh = Image.new("RGB", (360 * cols, 680 * rows), (20, 20, 20)); dd = ImageDraw.Draw(sh)
        for i, im in enumerate(ims):
            sh.paste(im, ((i % cols) * 360, (i // cols) * 680 + 40)); dd.text(((i % cols) * 360 + 8, (i // cols) * 680 + 6), f"{ts[i]:.1f}s", fill=(255, 200, 0), font=font(FB, 28))
        sh.save(M + "/tmp/check.jpg"); print("TOTAL", TOTAL); sys.exit()
    sr = 44100; tmp = M + "/tmp"
    vo = (np.clip(VOBUF, -1, 1) * 32767).astype(np.int16)
    w = wave.open(tmp + "/vo_timed.wav", "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(vo.tobytes()); w.close()
    json.dump({"lines": LINES, "segs": [s[:3] for s in SEG], "total": TOTAL}, open(tmp + "/timeline.json", "w"), indent=1)
    rng_ = ARGS[ARGS.index("--frames") + 1].split(":") if "--frames" in ARGS else (0, NF)
    f0, f1 = int(rng_[0]), int(rng_[1])
    outv = tmp + "/video_noaudio.mp4"
    ff = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
                           "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", outv], stdin=subprocess.PIPE)
    from multiprocessing import Pool
    with Pool(4) as pool:
        for i, im in enumerate(pool.imap(frame_with_ball, range(f0, f1), chunksize=4)):
            ff.stdin.write(im.tobytes())
            if i % 150 == 0: print("frame", f0 + i, "/", f1, flush=True)
    ff.stdin.close(); ff.wait()
    # music: loop bed, sidechain duck under VO, then loudness
    music = M + "/music/bed.mp3"; final = M + "/v48 - Secretly the best - v2 - 9x16.mp4"
    fc = ("[1:a]aresample=44100,pan=stereo|c0=c0|c1=c0,asplit=2[vo][sc];"
          "[2:a]aloop=loop=-1:size=2e9,atrim=0:%.3f,volume=0.32,afade=t=in:d=0.4,afade=t=out:st=%.3f:d=1.6[m];"
          "[m][sc]sidechaincompress=threshold=0.03:ratio=5:attack=20:release=350[md];"
          "[vo][md]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=9[a]") % (TOTAL, TOTAL - 1.6)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", outv, "-i", tmp + "/vo_timed.wav", "-i", music, "-filter_complex", fc,
                    "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", "%.3f" % TOTAL, final], check=True)
    print("WROTE", final, TOTAL)
