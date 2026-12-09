"""v43 LONG v4: build3.py + Harry's v3 notes: tight gaps (timings4.py), drawn stills + estimated heat map (stills4.py), facecam
captions on ONE line placed clear of his face (mediapipe face box per frame), head-stack names kept off the progress bar, a lit end card.
  python3 build4.py --facecheck              # every facecam frame at 1 fps: does a caption overlap his face box? (target 0)
Copied from build3.py (which stays as v3's). Every time comes from .recordings/v43/long/v4/timings.json (timings4.py, from
edl_v3.json = his best takes). Facecam lines play his real camera, cut to the section first, then a facecam_fx effect:
  python3 build3.py --cams                   # cut + grade + effect each facecam section -> v3/cams/<key>.mp4
  python3 build3.py --sheet 8 --procs 4      # contact sheet, a frame every 8 s
  python3 build3.py --picture --procs 4      # the silent picture -> v3/picture.mp4 (+ events.json for mix3.py)
  python3 build2.py --still 12.5 40          # full-size stills -> scratchpad/v43L2/still_*.jpg
  python3 build2.py --sheet [6]              # contact sheet, a frame every 6 s -> .recordings/v43/long/<name> - contact.jpg
  python3 build2.py --check [3]              # safe-zone + overlap check on every 3rd frame
  python3 build2.py --picture [--procs 4]    # the silent picture -> .recordings/v43/long/v2/picture.mp4 (+ events.json for mix2.py)
  python3 build2.py --patch L02 L33          # re-make ONLY those scenes inside picture.mp4 (e.g. after stills/heatmap.jpg lands), then re-mux the mp4
  python3 build2.py --picture --cam harry.mp4    # Harry's facecam in the CAM lines (split_take.py's lines_src.json)
Frames never touch the disk: each worker pipes its frames straight into ffmpeg."""
import json, math, os, re, shutil, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.append(os.path.join(HERE, ".."))
import kit as K
from kit import *                                                           # noqa
import scenes4 as SC
import scenes as SC1
import lines as LN

ARGS = sys.argv[1:]
def arg(n, d=None): return ARGS[ARGS.index(n) + 1] if n in ARGS and ARGS.index(n) + 1 < len(ARGS) else d
R2 = "/home/user/Tierlist/.recordings/v43/long/v4"; OUTDIR = "/home/user/Tierlist/.recordings/v43/long"; NAME = "001 - The Haaland Paradox - Long - v4 - 16x9"
SCR = "/tmp/claude-0/-home-user/85a6ee5b-2dbc-5959-9ee1-2336d970dacf/scratchpad/v43L4"
TJ = json.load(open(os.environ.get("TJ_PATH", R2 + "/timings.json"))); LINES = TJ["lines"]; LBY = {r["key"]: r for r in LINES}
TOTAL = TJ["total"]; NF = int(round(TOTAL * FPS)); ENDS = TJ["end_screen"]
BEAT = json.load(open(OUTDIR + "/beats.json")) if os.path.exists(OUTDIR + "/beats.json") else None

def nw(x): return re.sub(r"[^a-z0-9]", "", x.lower())
ALIAS = {"cristiano": "ronaldo", "moved": "move"}                 # Harry says "Ronaldo" where the old script said "Cristiano"
MISSING = set()
def word_at(key, word, nth=0):
    """A word Harry did not say -> far in the future, so that label simply never shows (never early)."""
    if key not in LBY: MISSING.add((key, word)); return 1e6
    ws = LBY[key]["words"]; k = nw(word); hits = [t for w, t, _ in ws if nw(w).startswith(k)]
    if not hits and k in ALIAS: hits = [t for w, t, _ in ws if nw(w).startswith(ALIAS[k])]
    if not hits: MISSING.add((key, word)); return 1e6
    return hits[min(nth, len(hits) - 1)]

# ------------------------------------------------------------------ the scene list
def snap(t, lo, hi):
    if not BEAT: return t
    per = 60 / BEAT["bpm"]; ph = BEAT["phase"] + TJ.get("beat_shift", 0.0)   # v4.4: the grid moves with the cut, so cuts land as in v4.3
    n = round((t - ph) / per); b = ph + n * per
    return b if lo <= b <= hi else t
SCN = []
for r in LINES + [dict(key="END", start=ENDS, end=TOTAL, words=[])]:
    s = SC.SCENES[r["key"]]
    if s == "same": continue
    fn, flags = s; t0 = 0.0 if not SCN else snap(r["start"] - 0.12, r["start"] - 0.30, r["start"] + 0.02)
    if r["key"] == "END": t0 = ENDS
    SCN.append(dict(key=r["key"], fn=fn, flags=flags, t0=t0))
for i, s in enumerate(SCN): s["t1"] = SCN[i + 1]["t0"] if i + 1 < len(SCN) else TOTAL
def scene_at(T):
    for i, s in enumerate(SCN):
        if s["t0"] <= T < s["t1"]: return i
    return len(SCN) - 1
class Ctx:
    def __init__(c, s, T):
        c.s = s; c.key = s["key"]; c.T = T; c.u = T - s["t0"]; c.dur = s["t1"] - s["t0"]
        r = LBY.get(c.key); c.line_end = (r["end"] - s["t0"]) if r else c.dur
    def w(c, word, nth=0): return word_at(c.key, word, nth) - c.s["t0"]
    def r(c, key, word, nth=0): return word_at(key, word, nth) - c.s["t0"]

# ------------------------------------------------------------------ the progress bar (Harry: "an actual progress bar")
CH_NAMES = ["MAGNET", "HIDE", "ONE TOUCH", "THE ANSWER"]; CH_KEYS = ["magnet", "hide", "time", "answer"]
CH_T = [min(r["start"] for r in LINES if r["chapter"] == k) - 0.3 for k in CH_KEYS]
BAR_IN = LBY["L09"]["start"] + 0.2                           # v4: it slides in with the promise (L08 cut)
BAR_T0 = CH_T[0]                                             # it starts filling with part one, full at the end screen
X0, X1, BY, BH = 350, SAFE[2], 58, 26
def bx(T): return X0 + (X1 - X0) * min(1, max(0, (T - BAR_T0) / (ENDS - BAR_T0)))
_IC = {}
def icon(n):
    if n not in _IC:
        L = Image.new("RGBA", (240, 240), (0, 0, 0, 0))
        if n == 0:
            d = ImageDraw.Draw(L); d.arc([40, 30, 200, 190], 180, 360, fill=RED, width=46); d.rectangle([40, 110, 86, 170], fill=RED); d.rectangle([154, 110, 200, 170], fill=RED)
            d.rectangle([40, 150, 86, 196], fill=(235, 235, 240)); d.rectangle([154, 150, 200, 196], fill=(235, 235, 240))
        elif n == 1:
            d = ImageDraw.Draw(L); d.chord([10, 60, 230, 180], 0, 360, fill=WHITE, outline=INK, width=10); d.ellipse([84, 84, 156, 156], fill=INK); d.ellipse([100, 92, 120, 112], fill=WHITE)
        elif n == 2: SC._boot_ball(L, 120, 120, 1.25)
        elif n == 3: SC.key_icon(L, 120, 120, s=0.85, rot=30)
        else:
            d = ImageDraw.Draw(L); d.ellipse([30, 30, 210, 210], fill=(70, 74, 86), outline=INK, width=10); d.text((88, 34), "?", font=PX(130), fill=YEL)
        bb = L.getbbox(); L = L.crop(bb); s = 54 / max(L.width, L.height); _IC[n] = L.resize((max(1, int(L.width * s)), max(1, int(L.height * s))), Image.LANCZOS)
    return _IC[n]
SC.ICON = icon
SC.BEAT_SHIFT = TJ.get("beat_shift", 0.0)
def answer_tease(im, cx, cy, T):
    """Harry: "the last ? throughout the video [should] be hyped up visually - multiple question marks and a star"."""
    p = 0.5 + 0.5 * math.sin(T * 2 * math.pi / 1.4); L = Image.new("RGBA", (260, 110), (0, 0, 0, 0)); g = ImageDraw.Draw(L)
    g.ellipse([30, 15, 230, 95], fill=(255, 205, 60, int(70 + 70 * p))); L = L.filter(ImageFilter.GaussianBlur(14)); g = ImageDraw.Draw(L)
    for dx, sz, rot in ((-46, 26, -12), (0, 36, 0), (46, 26, 12)):
        f = PX(int(sz * (1 + 0.06 * p))); w_ = tw("?", f); g.text((130 + dx - w_ / 2, 55 - sz * 0.75), "?", font=f, fill=YEL, stroke_width=4, stroke_fill=INK)
    sx, sy, R = 130 + 78, 30, 15 * (1 + 0.15 * p); pts = []
    for k in range(10):
        a = -math.pi / 2 + k * math.pi / 5; r = R if k % 2 == 0 else R * 0.45; pts.append((sx + r * math.cos(a), sy + r * math.sin(a)))
    g.polygon(pts, fill=(255, 196, 30), outline=INK, width=3)
    im.alpha_composite(L, (int(cx - 130), int(cy - 55)))
def top_bar(im, T):
    if T >= ENDS: return
    d = ImageDraw.Draw(im); f0 = PX(28)
    lw_ = tw("KNOWITBALL", f0) + 44; d.rounded_rectangle([96, 46, 96 + lw_, 96], radius=25, fill=INK); d.text((118, 52), "KNOWITBALL", font=f0, fill=WHITE); reg("bar:logo", (96, 46, 96 + lw_, 96))
    if T < BAR_IN: return
    k = eout((T - BAR_IN) / 0.5); xe = X0 + (X1 - X0) * k
    d.rounded_rectangle([X0 - 6, BY - 6, xe + 6, BY + BH + 6], radius=19, fill=INK); d.rounded_rectangle([X0, BY, xe, BY + BH], radius=13, fill=(54, 60, 72))
    fx = bx(T)
    if fx > X0 + 2 and k >= 1: d.rounded_rectangle([X0, BY, max(X0 + BH, fx), BY + BH], radius=13, fill=GREEN)
    cur = max([i for i in range(4) if T >= CH_T[i]], default=-1)
    for i in range(4):
        cx = bx(CH_T[i]); nx = bx(CH_T[i + 1]) if i < 3 else X1
        if cx > xe: break
        if i:
            pr = abs(math.sin(math.pi * (T - CH_T[i]) / 0.45)) if 0 <= T - CH_T[i] < 0.45 else 0.0
            if pr > 0: rr = 12 + 12 * pr; d.ellipse([cx - rr - 5, BY + BH / 2 - rr - 5, cx + rr + 5, BY + BH / 2 + rr + 5], fill=GREEN)
            r0 = 11 + 4 * pr; d.ellipse([cx - r0, BY + BH / 2 - r0, cx + r0, BY + BH / 2 + r0], fill=WHITE if T >= CH_T[i] else (120, 128, 142), outline=INK, width=4)
        named = T >= CH_T[i]; lab = CH_NAMES[i] if named else "?"; on = i == cur
        sz = (30 if on else 24) if named else 34; f = PX(sz)
        while tw(lab, f) > (nx - cx) - 10 and sz > 16: sz -= 1; f = PX(sz)
        sl = 1 - eout((T - CH_T[i]) / 0.3) if named and T - CH_T[i] < 0.3 else 0.0
        w_ = tw(lab, f); tx = (cx + nx) / 2 - w_ / 2 + 40 * sl
        col = YEL if not named else (GREEN if (on and sl > 0) else (WHITE if on else (170, 178, 190)))
        if i == 3 and not named: answer_tease(im, (cx + nx) / 2, BY + BH + 32, T); continue
        d.text((tx, BY + BH + 10), lab, font=f, fill=col, stroke_width=4, stroke_fill=INK)
    ic = icon(cur if cur >= 0 else 4); icx = min(max(fx, X0 + 30), X1 - 30)
    if k >= 1: im.alpha_composite(ic, (int(icx - ic.width / 2), int(BY + BH / 2 - ic.height + 8)))
    reg("bar", (X0 - 6, 32, X1, BY + BH + 50))

# ------------------------------------------------------------------ the lockbox in the corner (from L08 to L30)
LOCK_ON = next(x for x in SCN if x["key"] == "L10")["t0"] - 0.06; LOCK_OFF = None   # the promise scene flies the chest here
def corner_lock(im, T, key):
    if key in ("L09", "L30") or T < LOCK_ON or T >= ENDS: return
    if T >= LBY["L30"]["start"] - 0.2: return
    cx, cy, s = SC.CORNER; wob = 3 * math.sin(T * 2.2)
    b = SC.lockbox(im, cx, cy + wob * 0.3, s=s, lid=0.0); reg("tile:lockbox", (b[0], b[1], b[2], b[3]))

# ------------------------------------------------------------------ captions (Tifo: white label boxes, the spoken word in green)
CAP_SIZE, CAP_W, CAP_BOTTOM = 46, 1460, 1000
_CB = {}
def cap_blocks(key):
    if key in _CB: return _CB[key]
    f = PX(CAP_SIZE); ws = LBY[key]["words"]; lines, cur = [], []
    for w, t, e in ws:
        if cur and tw(" ".join(x[0] for x in cur + [(w, t, e)]), f) > CAP_W: lines.append(cur); cur = []
        cur.append((w, t, e))
        if w[-1] in ".?!" and len(cur) > 0: lines.append(cur); cur = []
    if cur: lines.append(cur)
    blocks, b = [], []
    for ln in lines:
        b.append(ln)
        if len(b) == 2 or ln[-1][0][-1] in ".?!": blocks.append(b); b = []
    if b: blocks.append(b)
    merged = []
    for bl in blocks:
        if merged and len(merged[-1]) == 1 and len(bl) == 1 and tw(" ".join(x[0] for x in merged[-1][0] + bl[0]), f) <= CAP_W: merged[-1] = [merged[-1][0] + bl[0]]
        else: merged.append(bl)
    _CB[key] = merged; return merged
CAP_CAM = 44
def face_at(key, u):
    """His face box at scene time u (frame space, after the slow 4% push-in), padded for hair and beard. None if unknown."""
    fs = FACES.get(key)
    if not fs: return None
    b = fs[min(len(fs) - 1, max(0, int(round(u * FPS))))]
    if b is None: return None
    s_ = next(x for x in SCN if x["key"] == key); z = 1.0 + 0.04 * sstep(0, s_["t1"] - s_["t0"], u)
    x0, y0, x1, y1 = b; w_, h_ = x1 - x0, y1 - y0; x0, x1, y0, y1 = x0 - 0.15 * w_, x1 + 0.15 * w_, y0 - 0.45 * h_, y1 + 0.18 * h_
    return (960 + (x0 - 960) * z, 400 + (y0 - 400) * z, 960 + (x1 - 960) * z, 400 + (y1 - 400) * z)
_CC = {}
def cam_layout(s, r):
    """One line, clear of his face for the whole line: under the face if there is room, else beside it (never on the
    name pile or the stat card side)."""
    k = (s["key"], r["key"])
    if k in _CC: return _CC[k]
    lh = int(CAP_CAM * 1.42); y = CAP_BOTTOM - lh + 10
    us = np.arange(max(0, r["start"] - s["t0"] - 0.1), min(s["t1"] - s["t0"], r["end"] - s["t0"] + 0.4), 1 / FPS)
    bs = [b for b in (face_at(s["key"], u) for u in us) if b] or [(700, 150, 1220, 900)]
    fx0, fy1, fx2 = min(b[0] for b in bs), max(b[3] for b in bs), max(b[2] for b in bs)
    fx_ = LBY[s["key"]].get("fx"); hx = HEADS.get(s["key"], 0.5); avoid = "right" if hx < 0.5 else "left"   # stack / card side
    bands = []
    if fy1 + 14 < y: bands.append((96, 1824) if fx_ not in ("head_stack",) else ((96, 940) if avoid == "right" else (980, 1824)))
    if avoid != "left" or fx_ not in ("head_stack", "graphic_behind"): bands.append((70, fx0 - 24))
    if avoid != "right" or fx_ not in ("head_stack", "graphic_behind"): bands.append((fx2 + 24, 1850))
    band = max(bands, key=lambda ab: ab[1] - ab[0]); _CC[k] = (band, y); return _CC[k]
def cam_caption(im, T, s, r):
    (a0, a1), y = cam_layout(s, r); size = CAP_CAM if a1 - a0 >= 560 else 38; f = PX(size); lw = a1 - a0 - 40
    chunks, cur = [], []
    for w_ in r["words"]:
        if cur and tw(" ".join(x[0] for x in cur + [w_]), f) > lw: chunks.append(cur); cur = []
        cur.append(w_)
    if cur: chunks.append(cur)
    ch = None
    for c_ in chunks:
        if T >= c_[0][1] - 0.05: ch = c_
    if ch is None: return
    wd = tw(" ".join(w for w, _, _ in ch), f); pill_line(im, ch, T, (a0 + a1 - wd) / 2, y, size=size, name="capcam")
CAP2 = 40; CAP2_W = 980; CAP_Y = {"b": 962, "t": 136}                    # bottom line ends above the source credits
_C2 = {}
CAP_WMAX = {"L05": 780, "L06": 780, "L10": 560, "L11": 560, "L12": 560}                                 # the split screen: keep a line inside one half
def cap_chunks(key):
    """One line at a time: each sentence, split into the fewest balanced pieces that fit (never a lone last word)."""
    if key in _C2: return _C2[key]
    f = PX(CAP2); mx = CAP_WMAX.get(key, CAP2_W); out, sent = [], []
    sents, cur = [], []
    for w_ in LBY[key]["words"]:
        cur.append(w_)
        if w_[0][-1] in ".?!": sents.append(cur); cur = []
    if cur: sents.append(cur)
    if len(sents) > 1 and len(sents[-1]) < 3: last = sents.pop(); sents[-1] = sents[-1] + last
    for st in sents:
        n = 1
        while True:
            sz = len(st) / n; parts = [st[round(i * sz):round((i + 1) * sz)] for i in range(n)]
            if all(tw(" ".join(x[0] for x in p_), f) <= mx for p_ in parts) or n >= len(st): break
            n += 1
        out += [p_ for p_ in parts if p_]
    _C2[key] = out; return out
CAP_FORCE = {"L15": "bc", "L05": "bl", "L10": "bl", "L11": "bl", "L12": "bl"}      # + Harry 91.7: "into the empty space on the left"                                           # Harry 35.5: captions on the left, "where we want people to look"
def cap_rect(key, mode, wd):
    y = CAP_Y["t" if mode == "tc" else "b"]; x = {"bc": (W - wd) / 2, "tc": (W - wd) / 2, "bl": 90, "br": W - 90 - wd}[mode]
    return (x - 16, y, x + wd + 16, y + 56)
def pill_line(im, ch, T, x, y, size=CAP2, name="cap"):
    f = PX(size); txt = " ".join(w for w, _, _ in ch); wd = tw(txt, f); lh = int(size * 1.4)
    L = Image.new("RGBA", (int(wd) + 40, lh + 4), (0, 0, 0, 0)); ImageDraw.Draw(L).rounded_rectangle([0, 0, wd + 32, lh], radius=14, fill=(10, 12, 18, 178))
    im.alpha_composite(L, (int(x - 16), int(y))); d = ImageDraw.Draw(im); cx = x
    for w, t, e in ch:
        d.text((cx, y + (lh - size * 1.18) / 2), w, font=f, fill=(150, 236, 120) if t <= T < e + 0.12 else (246, 247, 250)); cx += tw(w + " ", f)
    reg(name, (x - 16, y, x + wd + 16, y + lh))
def caption(im, T):
    r = next((r for r in reversed(LINES) if r["start"] - 0.05 <= T <= r["end"] + 0.35), None)
    if r is None: return
    s = SCN[scene_at(T)]
    if s["flags"] == "cam" and T < CAM_END.get(s["key"], 1e9): return cam_caption(im, T, s, r)
    ch = None
    for c_ in cap_chunks(r["key"]):
        if T >= c_[0][1] - 0.05: ch = c_
    if ch is None: return
    mode = "tc" if r["key"] == "L34" else CAP_FORCE.get(r["key"]) or LAYOUT["cap"].get(r["key"], "bc"); f = PX(CAP2)
    wd = tw(" ".join(w for w, _, _ in ch), f); x0, y0, _, _ = cap_rect(r["key"], mode, wd); pill_line(im, ch, T, x0 + 16, y0)
def caption_v3(im, T):
    r = next((r for r in LINES if r["start"] - 0.05 <= T <= r["end"] + 0.35), None)
    if r is None: return
    s = SCN[scene_at(T)]
    if s["flags"] == "cam": return cam_caption(im, T, s, r)
    blocks = cap_blocks(r["key"]); bl = None
    for b in blocks:
        if T >= b[0][0][1] - 0.05: bl = b
    if bl is None: return
    # Harry/main: the caption must not sit over a Tifo figure. If the centred block would cover a figure, it moves to the emptier side.
    bodies = [v for k_, v in BOX.items() if k_.startswith("body:")]
    size, x0c, x1c = CAP_SIZE, (W - CAP_W) / 2, (W + CAP_W) / 2
    def hits(a0, a1, top): return sum(max(0, min(a1, b[2]) - max(a0, b[0])) * max(0, min(CAP_BOTTOM, b[3]) - max(top, b[1])) for b in bodies)
    rows = bl
    if LBY[r["key"]].get("fx") == "head_stack":                   # v3: a narrow block in the free corner, clear of his face and the name pile
        size = 40; fz = PX(size); words = [x for ln in bl for x in ln]; rows, cur = [], []
        for w_ in words:
            if cur and tw(" ".join(x[0] for x in cur + [w_]), fz) > 430: rows.append(cur); cur = []
            cur.append(w_)
        if cur: rows.append(cur)
        x0c, x1c = (1400, 1860) if HEADS.get(r["key"], 0.5) > 0.5 else (60, 520)
        bodies = []
    if bodies and hits(x0c, x1c, CAP_BOTTOM - len(bl) * int(CAP_SIZE * 1.42)) > 0:
        size = 42; fz = PX(size); words = [x for ln in bl for x in ln]; rows, cur = [], []
        for w_ in words:
            if cur and tw(" ".join(x[0] for x in cur + [w_]), fz) > 800: rows.append(cur); cur = []
            cur.append(w_)
        if cur: rows.append(cur)
        top = CAP_BOTTOM - len(rows) * int(size * 1.42)
        x0c, x1c = min(((96, 940), (980, 1824)), key=lambda ab: hits(ab[0], ab[1], top))
    f = PX(size); d = ImageDraw.Draw(im); lh = int(size * 1.42); y = CAP_BOTTOM - len(rows) * lh
    for ln in rows:
        txt = " ".join(w for w, _, _ in ln); wd = tw(txt, f); x = (x0c + x1c - wd) / 2; pad = 18
        d.rectangle([x - pad + 8, y + 8, x + wd + pad + 8, y + lh - 2], fill=(0, 0, 0, 255)); d.rectangle([x - pad, y, x + wd + pad, y + lh - 10], fill=WHITE)
        cx = x
        for w, t, e in ln:
            col = (18, 150, 64) if t <= T < e + 0.12 else INK
            d.text((cx, y + 2), w, font=f, fill=col); cx += tw(w + " ", f)
        reg("cap%d" % y, (x - pad, y, x + wd + pad, y + lh - 10)); y += lh

# ------------------------------------------------------------------ the facecam (a labelled placeholder until Harry's take exists)
CAMDIR = R2 + "/cams"; SRC = "/home/user/Tierlist/.recordings/v43/long/harry/rec.mp4"
class CamReader:
    """Reads a facecam clip frame by frame through one ffmpeg pipe (re-opened only on a jump)."""
    def __init__(s): s.key = None; s.p = None; s.n = -1
    def frame(s, key, n):
        if key != s.key or n != s.n + 1 or s.p is None:
            if s.p: s.p.kill()
            s.p = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", f"{n / FPS:.4f}", "-i", f"{CAMDIR}/{key}.mp4", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                                   stdout=subprocess.PIPE); s.key = key; s.n = n - 1
        b = s.p.stdout.read(W * H * 3)
        if len(b) < W * H * 3:
            s.p = None; return s.last if hasattr(s, "last") else Image.new("RGBA", (W, H), (30, 32, 38, 255))
        s.n = n; s.last = Image.frombuffer("RGB", (W, H), b).convert("RGBA"); return s.last.copy()
CAM = CamReader() if os.path.isdir(CAMDIR) else None
HEADS = json.load(open(CAMDIR + "/heads.json")) if os.path.exists(CAMDIR + "/heads.json") else {}
FACES = json.load(open(CAMDIR + "/faces.json")) if os.path.exists(CAMDIR + "/faces.json") else {}
# ------------------------------------------------------------------ v4: Harry as a circle bubble over full-screen visuals
# (Harry: "feel free to splitscreen/ or hover me in a circle - I don't always have to be full screen")
LAYOUT_MODE = "--layout" in ARGS
TRACK = R2 + "/camtrack.mp4"; BD = 330; TRACK_CROP = (365, 160, 560)      # x, y, side of the square in rec.mp4 (his head + shoulders)
CAM_END = {"L01": -1.0}  # v4.3, Harry "remove the facecam for the intro": the hero picture from frame 0 (was 2.9)                         # v4.2, Harry 0:04.6 "not face": his face only for the first 2.9 s, then the picture   # full screen only up to the take join
class TrackReader:
    def __init__(s): s.p = None; s.n = -10
    def frame(s, n):
        if s.p is None or n != s.n + 1:
            if s.p: s.p.kill()
            s.p = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", f"{n / FPS:.4f}", "-i", TRACK, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE); s.n = n - 1
        b = s.p.stdout.read(BD * BD * 3)
        if len(b) < BD * BD * 3: s.p = None; return getattr(s, "last", Image.new("RGB", (BD, BD), (40, 44, 52)))
        s.n = n; s.last = Image.frombuffer("RGB", (BD, BD), b); return s.last
TRK = TrackReader()
LAYOUT = json.load(open(R2 + "/layout.json")) if os.path.exists(R2 + "/layout.json") else {"bubble": {}, "cap": {}}
NO_BUBBLE = set()
# Harry (9 Dec): "my face doesn't need to be in the corner of all shots". Face only where he was on camera in v3, where
# there is space, and where he looks at the lens (v4/gaze.json, mediapipe eye blendshapes: share of frames looking down).
FACE_SCENES = {"L24": "bubble", "L31": "bubble", "L32": "card"}
PANEL = R2 + "/panel_L05.mp4"
BUB_SPOTS = [(1740, 845), (185, 870), (1735, 335), (185, 335)]
def bubble_xy(i):
    s = SCN[i]
    if s["key"] == "L34": return SC.ES_BUBBLE[:2]
    return tuple(LAYOUT["bubble"].get(str(i), BUB_SPOTS[0]))
_BM = {}
def bubble_mask(d):
    if d not in _BM:
        m = Image.new("L", (d * 4, d * 4), 0); ImageDraw.Draw(m).ellipse([0, 0, d * 4 - 1, d * 4 - 1], fill=255); m = m.resize((d, d), Image.LANCZOS)
        sh = Image.new("RGBA", (d + 80, d + 80), (0, 0, 0, 0)); ImageDraw.Draw(sh).ellipse([40, 46, 40 + d, 46 + d], fill=(0, 0, 0, 120))
        _BM[d] = (m, sh.filter(ImageFilter.GaussianBlur(14)))
    return _BM[d]
def draw_bubble(im, T, i):
    s = SCN[i]; style = FACE_SCENES.get(s["key"])
    if style is None: return
    cx, cy = bubble_xy(i); d = BD if style == "bubble" else 360; u = T - s["t0"]
    cx = min(cx, W - 60 - d / 2); cy = min(cy, H - 50 - d / 2)          # keep the whole face inside the frame
    wd_ = 0.4 if "wipe" in s["flags"] else 0.0
    k = min(eout(min(1, max(0, u - wd_) / 0.28)), eout(min(1, max(0, s["t1"] - T - 0.05) / 0.25)))
    if k <= 0.02: return
    dd = max(8, int(d * k)); F = TRK.frame(int(round(T * FPS))).resize((dd, dd), Image.BILINEAR)
    if style == "bubble": m, sh = bubble_mask(dd)
    else:
        m = Image.new("L", (dd * 2, dd * 2), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, dd * 2 - 1, dd * 2 - 1], radius=int(dd * 0.16), fill=255); m = m.resize((dd, dd), Image.LANCZOS)
        sh = Image.new("RGBA", (dd + 80, dd + 80), (0, 0, 0, 0)); ImageDraw.Draw(sh).rounded_rectangle([40, 46, 40 + dd, 46 + dd], radius=int(dd * 0.16), fill=(0, 0, 0, 120)); sh = sh.filter(ImageFilter.GaussianBlur(14))
    im.alpha_composite(sh, (int(cx - dd / 2 - 40), int(cy - dd / 2 - 40))); im.paste(F.convert("RGBA"), (int(cx - dd / 2), int(cy - dd / 2)), m)
    reg("bubble", (cx - dd / 2, cy - dd / 2, cx + dd / 2, cy + dd / 2))
class PanelReader:
    """L05: his camera as the right half of the split (Harry: "put his facecam as the full RIGHT HALF")."""
    def __init__(s): s.p = None; s.n = -10; s.n0 = None
    def frame(s, T):
        if s.n0 is None:
            if not os.path.exists(PANEL): return None
            s.n0 = json.load(open(PANEL + ".json"))["n0"]
        n = int(round(T * FPS)) - s.n0
        if n < 0: return None
        if s.p is None or n != s.n + 1:
            if s.p: s.p.kill()
            s.p = subprocess.Popen(["ffmpeg", "-v", "error", "-ss", f"{n / FPS:.4f}", "-i", PANEL, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE); s.n = n - 1
        b = s.p.stdout.read(960 * H * 3)
        if len(b) < 960 * H * 3: s.p = None; return getattr(s, "last", None)
        s.n = n; s.last = Image.frombuffer("RGB", (960, H), b).convert("RGBA"); return s.last
PNL = PanelReader(); SC.PANEL = PNL.frame
def make_panel():
    s_ = next(x for x in SCN if x["key"] == "L05"); t0 = s_["t0"]; t1 = word_at("L06", "But") + 0.6
    cl = sorted([c for r in LINES for c in r["clips"]], key=lambda c: c["at"]); tmp = SCR + "/pnl"; os.makedirs(tmp, exist_ok=True); parts = []
    n0 = int(round(t0 * FPS)); done = n0
    for j, c in enumerate(cl):
        a_, b_ = c["at"], (cl[j + 1]["at"] if j + 1 < len(cl) else TOTAL)
        if b_ <= t0 or a_ >= t1: continue
        lo, hi = max(a_, t0), min(b_, t1); n = int(round(hi * FPS)) - done; done += n
        out = f"{tmp}/{j:03d}.mp4"; parts.append(out)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{c['src_in'] + lo - a_:.3f}", "-i", SRC, "-frames:v", str(n), "-an",
                        "-vf", f"fps={FPS},crop=640:720:325:0,scale=960:1080:flags=lanczos,eq=brightness=0.04:contrast=1.08:saturation=1.08:gamma=1.12",
                        "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p", out], check=True)
    open(tmp + "/list.txt", "w").write("".join(f"file '{q}'\n" for q in parts))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", tmp + "/list.txt", "-c", "copy", PANEL], check=True)
    json.dump(dict(n0=n0), open(PANEL + ".json", "w")); shutil.rmtree(tmp); print("->", PANEL, f"{t0:.2f}-{t1:.2f} s")
def make_camtrack():
    """One square facecam track for the whole timeline: each take plays where its words are; between takes the
    source simply runs on (no freeze). Read by draw_bubble."""
    cl = sorted([c for r in LINES for c in r["clips"]], key=lambda c: c["at"]); x, y, sd = TRACK_CROP
    tmp = SCR + "/trk"; os.makedirs(tmp, exist_ok=True); parts = []; done = 0
    for j, c in enumerate(cl):
        t0 = 0.0 if j == 0 else c["at"]; t1 = cl[j + 1]["at"] if j + 1 < len(cl) else TOTAL + 0.2
        n = int(round(t1 * FPS)) - done; done += n; a = c["src_in"] - (c["at"] - t0)
        out = f"{tmp}/{j:03d}.mp4"; parts.append(out)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{a:.3f}", "-i", SRC, "-frames:v", str(n), "-an",
                        "-vf", f"fps={FPS},crop={sd}:{sd}:{x}:{y},scale={BD}:{BD}:flags=lanczos,eq=brightness=0.04:contrast=1.08:saturation=1.08:gamma=1.12",
                        "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p", out], check=True)
    open(tmp + "/list.txt", "w").write("".join(f"file '{q}'\n" for q in parts))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", tmp + "/list.txt", "-c", "copy", TRACK], check=True)
    shutil.rmtree(tmp); print("->", TRACK, len(parts), "takes")
_WALL = None
def wall():
    global _WALL
    if _WALL is None:
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); v = 1 - 0.25 * (((xx - 960) / 1300) ** 2 + ((yy - 420) / 900) ** 2)
        a = np.stack([np.full((H, W), c, np.float32) for c in (84, 88, 96)], 2) * v[..., None]
        L = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert("RGBA"); d = ImageDraw.Draw(L)
        body, edge = (150, 156, 168), (70, 74, 84)
        d.polygon([(690, 520), (1230, 520), (1300, 1090), (620, 1090)], fill=body, outline=edge)
        d.rounded_rectangle([905, 440, 1015, 540], radius=30, fill=body)
        for a_, e_, h_ in (((700, 560), (640, 800), (650, 1000)), ((1220, 560), (1280, 800), (1270, 1000))):
            d.line([a_, e_, h_], fill=edge, width=96, joint="curve"); d.line([a_, e_, h_], fill=body, width=84, joint="curve")
        d.ellipse([848, 231, 1072, 483], fill=body, outline=edge, width=6); _WALL = L
    return _WALL.copy()
def facecam(T, s, first):
    r = LBY[s["key"]]; u = T - s["t0"]
    if CAM is not None and os.path.exists(f"{CAMDIR}/{s['key']}.mp4"): im = CAM.frame(s["key"], int(round(u * FPS)))
    else:
        im = wall(); f2 = PB(30); lines_, cur = [], ""
        for wd in ("HARRY ON CAMERA: \"" + r["text"] + "\"").split():
            if tw((cur + " " + wd).strip(), f2) > 1200: lines_.append(cur); cur = wd
            else: cur = (cur + " " + wd).strip()
        lines_.append(cur); hgt = 30 + len(lines_) * 40
        LP = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ImageDraw.Draw(LP).rounded_rectangle([360, 130, 1620, 130 + hgt], radius=14, fill=(0, 0, 0, 170)); im.alpha_composite(LP); d = ImageDraw.Draw(im)
        for n, ln in enumerate(lines_): d.text((390, 144 + n * 40), ln, font=f2, fill=YEL if n == 0 else WHITE)
        reg("label:camnote", (360, 130, 1620, 130 + hgt))
    im = SC1.zoomed(im, 1.0 + 0.04 * sstep(0, s["t1"] - s["t0"], u), 960, 400)
    if LBY[s["key"]].get("fx") == "head_stack":                   # the name pile sits on the emptier side of his head: captions go the other way
        hx = HEADS.get(s["key"], 0.5); reg("body:stack", (980, 380, 1920, 1080) if hx < 0.5 else (0, 380, 940, 1080))
    if first:
        k = eout((u - 0.3) / 0.35) if u > 0.3 else 0
        if k > 0:
            fb = face_at(s["key"], u) or (700, 200, 1220, 900); f_ = PX(34); t_ = "Harry · Knowitball"; wd = tw(t_, f_) + 40
            x0 = (fb[0] + fb[2]) / 2 - wd / 2; y0 = max(118, fb[1] - 66) - (1 - k) * 30
            L_ = Image.new("RGBA", (int(wd) + 4, 56), (0, 0, 0, 0)); ImageDraw.Draw(L_).rounded_rectangle([0, 0, wd, 52], radius=26, fill=(250, 250, 246, int(235 * k)))
            ImageDraw.Draw(L_).ellipse([16, 20, 28, 32], fill=GREEN + (int(255 * k),)); ImageDraw.Draw(L_).text((36, 8), t_, font=f_, fill=INK + (int(255 * k),))
            im.alpha_composite(L_, (int(x0), int(y0)))
            if k > 0.99: reg("label:nametag", (x0, y0, x0 + wd, y0 + 52))
    if s["key"] == "L34":
        tifo(im, "SUBSCRIBE", 1560, 560, size=46, bg=RED, fg=WHITE, k=pop(u - 0.4), name="subcard")
        tifo(im, "Who next? Comments", 1560, 660, size=34, bg=WHITE, k=pop(u - 0.7), name="whonext")
    return im
IMPACT_T = word_at("L08a", "laziness") + 0.15 + 0.06          # the 3 ink frames (make_cams: at=laziness+0.15); no caption over them
FIRST_CAM = next(s["key"] for s in SCN if s["flags"] == "cam")

# ------------------------------------------------------------------ one frame
def base_frame(i, T):
    s = SCN[i]
    if s["flags"] == "cam" and T < CAM_END.get(s["key"], 1e9): return facecam(T, s, s["key"] == FIRST_CAM)
    return s["fn"](Ctx(s, T))
def wipe(A_, B_, p):
    if p >= 1: return B_
    x = -300 + (W + 600) * eout(p); out = A_.copy(); m = Image.new("L", (W, H), 0)
    ImageDraw.Draw(m).polygon([(-400, 0), (x, 0), (x - 260, H), (-400, H)], fill=255); out.paste(B_, (0, 0), m)
    ImageDraw.Draw(out).polygon([(x, 0), (x + 60, 0), (x - 200, H), (x - 260, H)], fill=WHITE); return out
def frame(T):
    BOX.clear(); i = scene_at(T); s = SCN[i]; im = base_frame(i, T); u = T - s["t0"]
    if "wipe" in s["flags"] and u < 0.4 and i > 0:
        keep = dict(BOX); A_ = base_frame(i - 1, T); BOX.clear(); BOX.update(keep); im = wipe(A_, im, u / 0.4)
    if "punch" in s["flags"] and u < 0.3:
        im = SC1.zoomed(im, 1.0 + 0.07 * (1 - eout(u / 0.3)))
        if u < 0.1: im = Image.blend(im, Image.new("RGBA", (W, H), (255, 255, 255, 255)), 0.45 * (1 - u / 0.1))
    ce = CAM_END.get(s["key"])
    if ce is not None and 0 <= T - ce < 0.35:                      # the take join: wipe off his face to the picture, never a jump cut
        keep = dict(BOX); A_ = facecam(ce - 0.01, s, False); BOX.clear(); BOX.update(keep); im = wipe(A_, im, (T - ce) / 0.35)
    corner_lock(im, T, s["key"])
    top_bar(im, T)
    if LAYOUT_MODE: return im
    if not (ce is not None and T < ce) and s["key"] not in NO_BUBBLE: draw_bubble(im, T, i)
    if T < ENDS: caption(im, T)
    return im

# ------------------------------------------------------------------ the facecam sections (cut first, then the effect)
GRADE = ("crop=1152:648:112:14,scale=1920:1080:flags=lanczos,setsar=1,"
         "eq=brightness=0.04:contrast=1.08:saturation=1.08:gamma=1.12,colorbalance=rs=-0.04:bs=0.05:rm=-0.03:bm=0.03,unsharp=5:5:0.7")
FACE_MODEL = "/home/user/Tierlist/.recordings/facecam-fx/models/blaze_face_short_range.tflite"
def face_boxes(clip):
    """mediapipe face detector on every frame -> [x0, y0, x1, y1] (1920x1080) or None; gaps filled from the nearest frame."""
    sys.path.insert(0, "/home/user/Tierlist/docs/marketing/videos/_shared"); import facecam_fx as fx
    import mediapipe as mp
    from mediapipe.tasks import python as mpt
    from mediapipe.tasks.python import vision
    det = vision.FaceDetector.create_from_options(vision.FaceDetectorOptions(base_options=mpt.BaseOptions(model_asset_path=FACE_MODEL),
                                                                             running_mode=vision.RunningMode.VIDEO, min_detection_confidence=0.4))
    out = []
    for i, f in enumerate(fx.frames(clip, size=(960, 540))):
        r = det.detect_for_video(mp.Image(image_format=mp.ImageFormat.SRGB, data=np.ascontiguousarray(f)), int(i * 1000 / FPS))
        if r.detections:
            b = max(r.detections, key=lambda d_: d_.bounding_box.width).bounding_box
            out.append([b.origin_x * 2, b.origin_y * 2, (b.origin_x + b.width) * 2, (b.origin_y + b.height) * 2])
        else: out.append(None)
    det.close(); last = next((b for b in out if b), None)
    for i in range(len(out)):
        if out[i] is None: out[i] = last
        else: last = out[i]
    return out
def make_cams():
    sys.path.insert(0, "/home/user/Tierlist/docs/marketing/videos/_shared"); import facecam_fx as fx
    os.makedirs(CAMDIR, exist_ok=True)
    for i, s in enumerate(SCN):
        if s["flags"] != "cam": continue
        only = [x for x in ARGS[ARGS.index("--cams") + 1:] if x.startswith("L")]
        if only and s["key"] not in only: continue
        r = LBY[s["key"]]; c0 = r["clips"][0]; a = c0["src_in"] + (s["t0"] - c0["at"]); dur = s["t1"] - s["t0"] + 0.5
        base = f"{CAMDIR}/{s['key']}_base.mp4"; out = f"{CAMDIR}/{s['key']}.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{a:.3f}", "-t", f"{dur:.3f}", "-i", SRC, "-vf", GRADE, "-r", str(FPS),
                        "-c:v", "libx264", "-preset", "fast", "-crf", "16", "-pix_fmt", "yuv420p", "-c:a", "aac", base], check=True)
        faces = json.load(open(CAMDIR + "/faces.json")) if os.path.exists(CAMDIR + "/faces.json") else {}
        faces[s["key"]] = face_boxes(base); json.dump(faces, open(CAMDIR + "/faces.json", "w"))
        hx = float(np.median([t[0] for t in fx.head_track(base)])) / W           # where his head sits (0..1)
        side = json.load(open(CAMDIR + "/heads.json")) if os.path.exists(CAMDIR + "/heads.json") else {}
        side[s["key"]] = round(hx, 3); json.dump(side, open(CAMDIR + "/heads.json", "w"))
        gcx = 0.25 if hx > 0.5 else 0.75                                             # the card goes on the empty side
        lt = lambda w, nth=0: max(0.05, word_at(s["key"], w, nth) - s["t0"])
        fxn = r.get("fx")
        if fxn == "clone_row": fx.clone_row(base, out, start=lt("which") - 0.15, end=dur - 0.6, n=4)
        elif fxn == "impact_frame": fx.impact_frame(base, out, at=lt("laziness") + 0.15, word="NOT LAZY")
        elif fxn == "graphic_behind" and s["key"] == "L09":
            fx.graphic_behind(base, out, fx.stat_card("24", "TOUCHES", "IS MORE THAN ENOUGH"), cx=gcx, start=lt("twenty") - 0.2, end=dur - 0.7)
        elif fxn == "graphic_behind":
            fx.graphic_behind(base, out, fx.stat_card("3", "GOLDEN BOOTS", "IN 4 SEASONS"), cx=gcx, start=lt("three") - 0.2, end=dur - 0.7)
        elif fxn == "head_stack":
            fx.head_stack(base, out, ["BENZEMA", "MESSI", "VAN NISTELROOY", "MÜLLER"],
                          times=[lt("Benzema"), lt("Messi"), lt("van"), lt("Müller")], end=dur, top=150)
        else: os.replace(base, out)
        for f in (base, base.replace(".mp4", ".matte.mp4")):
            if os.path.exists(f): os.remove(f)
        print("cam", s["key"], fxn or "-", f"{dur:.1f} s from {a:.2f} s")

# ------------------------------------------------------------------ outputs
def render_chunk(a):
    n0, n1, out = a
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                          "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
    for n in range(n0, n1): p.stdin.write(frame(n / FPS).convert("RGB").tobytes())
    p.stdin.close(); p.wait(); return out
def events():
    """Every sound cue, from the same word times as the picture (mix2.py reads this)."""
    ev = dict(total=TOTAL, transitions=[], hits=[])
    for s in SCN[1:]:
        kind = "wipe" if "wipe" in s["flags"] else "punch" if "punch" in s["flags"] else "cam" if s["flags"] == "cam" else "cut"
        ev["transitions"].append(dict(t=round(s["t0"], 3), kind=kind, key=s["key"]))
    H_ = ev["hits"]; add = lambda k, w, kind, off=0.0, nth=0: H_.append([word_at(k, w, nth) + off, kind])
    for k, w in (("L01", "barely"), ("L01", "touches"), ("L01", "ball"), ("L04", "passenger"), ("L04", "missing"), ("L06", "scored"), ("L06", "two"),
                 ("L08a", "luck"), ("L08a", "laziness"), ("L10", "Watch"), ("L13", "both"), ("L14", "excuse"), ("L15", "goals"), ("L16", "disappears"),
                 ("L17", "eyes"), ("L19", "Pick"), ("L20", "Neither"), ("L21", "space"), ("L22", "stood"), ("L23", "gone"), ("L24", "third"),
                 ("L25c", "first"), ("L25b", "touches"), ("L25b", "high"), ("L07b", "which"), ("L28", "outside"), ("L29", "missing"), ("L29", "treatment"), ("L31", "Raumdeuter"), ("L32", "fewer"), ("L33", "Twenty")):
        add(k, w, "stamp")
    for k, w in (("L01", "Haaland"), ("L15", "Karim"), ("L15", "Cristiano"), ("L23", "Messi"), ("L28", "Ruud"),
                 ("L31", "Benzema"), ("L31", "Messi"), ("L31", "Van"), ("L31", "Thomas")): add(k, w, "reveal")
    H_.append([LBY["L11"]["end"] + 0.05, "hum"]); H_.append([word_at("L11", "But") , "hum"])
    for k, w in (("L09", "twenty"), ): add(k, w, "ding")
    if "beat_shift" not in TJ: H_.append([LBY["L09"]["end"] + 0.1, "lock"]); H_.append([LBY["L09"]["end"] + 0.4, "whoosh"])
    else:                                                                  # v4.4: L09 over the touch map, a soft tick per dot
        m0 = next(x for x in SCN if x["key"] == "L09")["t0"]
        for i in range(1, 25): H_.append([m0 + SC.MAP_T0 + (SC.MAP_T1 - SC.MAP_T0) * i / 24, "count"])
        H_.append([m0 + SC.MAP_T1 + 0.02, "stamp"]); add("L09", "enough", "stamp")
        s9 = next(x for x in SCN if x["key"] == "L09"); c9 = Ctx(s9, s9["t0"]); tC, drops, shut = SC.box_plan(c9)   # v4.4b: the box shot
        for a, l in drops: H_.append([m0 + l, "click"])
        H_.append([m0 + shut + 0.15, "lock"]); H_.append([m0 + c9.dur - 0.5, "whoosh"])
        c1 = Ctx(SCN[0], 0.0); stop, cel, hips, b0, b1 = SC.hero_plan(c1)          # v4.4c: the walk-in hero
        H_.append([cel, "roar"]); H_.append([cel, "stamp"]); H_.append([b0, "roll"])
        for w in ("ten", "scores", "nobody"): add("L29", w, "stamp")
    for i in range(4): H_.append([CH_T[i] + 0.02, "click"])
    for k, w in (("L02", "this"), ("L05", "Bernab"), ("L13", "Doku"), ("L13", "Cherki"), ("L22", "derby"), ("L26", "goal"), ("L33", "Barcelona")): add(k, w, "camera")
    T0, T1 = word_at("L02", "every"), word_at("L02", "Twenty") + 0.2
    for i in range(1, 25): H_.append([T0 + (T1 - T0) * i / 24, "count"])
    t19 = word_at("L19", "one", 0) + 0.35
    stp = min(0.62, (word_at("L20", "Neither") - 0.1 - t19) / 3)
    for i in range(3): H_.append([t19 + i * stp, "countdown"])
    add("L20", "stops", "slam"); H_.append([IMPACT_T - 0.06, "slam"]); add("L26", "header", "goal", 0.1); add("L23", "gone", "whoosh")
    H_.append([word_at("L30", "box") - 1.4, "riser"]); H_.append([word_at("L30", "box") - 0.05, "unlock"]); add("L30", "box", "reveal", 0.45)
    ev["hits"] = [h for h in ev["hits"] if 0 <= h[0] < TOTAL]          # v4: lines that were cut leave no stray sounds
    for k_, ce in CAM_END.items():
        if ce > 0: ev["transitions"].append(dict(t=round(ce, 3), kind="wipe", key=k_ + "-join"))
    json.dump(ev, open(R2 + "/events.json", "w"), indent=0); return ev

if __name__ == "__main__":
    os.makedirs(SCR, exist_ok=True)
    if "--still" in ARGS:
        for t in [float(x) for x in ARGS[ARGS.index("--still") + 1:] if re.match(r"^[\d.]+$", x)]:
            p = f"{SCR}/still_{t:06.2f}.jpg"; frame(t).convert("RGB").save(p, quality=90); print(p, SCN[scene_at(t)]["key"])
    if "--sheet" in ARGS:
        a_ = arg("--sheet", "6"); step = float(a_) if a_ and re.match(r"^[\d.]+$", a_) else 6.0
        ts = [float(x) for x in np.arange(0.5, TOTAL, step)]; cols = 6; tw_, th_ = 384, 216; rows = math.ceil(len(ts) / cols)
        with Pool(int(arg("--procs", "1"))) as pool: ims = pool.map(frame, ts)
        S = Image.new("RGB", (cols * tw_, rows * (th_ + 26)), (20, 20, 24)); d = ImageDraw.Draw(S)
        for n, (t, im) in enumerate(zip(ts, ims)):
            x, y = (n % cols) * tw_, (n // cols) * (th_ + 26); S.paste(im.convert("RGB").resize((tw_, th_), Image.BILINEAR), (x, y + 26))
            d.text((x + 6, y + 2), f"{int(t // 60)}:{t % 60:04.1f}  {SCN[scene_at(t)]['key']}", font=PB(18), fill=WHITE)
        out = f"{OUTDIR}/{NAME} - contact.jpg"; S.save(out, quality=85); print(out, len(ts), "frames")
    if "--check" in ARGS:
        a_ = arg("--check", "3"); step = int(a_) if a_ and re.match(r"^\d+$", a_) else 3; bad = {}
        def chk(n):
            frame(n / FPS); return n, K.overlaps()
        with Pool(int(arg("--procs", "1"))) as pool:
            for n, o in pool.imap(chk, range(0, NF, step), chunksize=8):
                for pr in o: bad.setdefault((SCN[scene_at(n / FPS)]["key"],) + pr, []).append(n / FPS)
        for k, v in sorted(bad.items(), key=lambda kv: kv[1][0]): print(f"{k[0]} {k[1]} x {k[2]}: {len(v)} frames, {v[0]:.1f}-{v[-1]:.1f} s")
        print(f"checked {len(range(0, NF, step))} frames; {len(bad)} problems")
    if "--cams" in ARGS: make_cams()
    if "--camtrack" in ARGS: make_camtrack(); make_panel()
    if "--layout" in ARGS:
        """Where the bubble sits in each scene, and where each line's caption goes: the spot that covers the least of the
        picture (figures, labels, stats, credits), sampled every 0.25 s. -> v4/layout.json"""
        ts = [float(t) for t in np.arange(0.05, ENDS, 0.25)]
        def samp(T):
            frame(T); return T, scene_at(T), [v for k_, v in BOX.items() if not k_.startswith(("cap", "bubble", "bar:"))]
        with Pool(int(arg("--procs", "1"))) as pool: S_ = pool.map(samp, ts, chunksize=8)
        ov = lambda a, b: max(0, min(a[2], b[2]) - max(a[0], b[0])) * max(0, min(a[3], b[3]) - max(a[1], b[1]))
        lay = {"bubble": {}, "cap": {}}
        for i, s_ in enumerate(SCN):
            if s_["key"] not in FACE_SCENES: continue
            smp = [b for T, j, b in S_ if j == i and T >= CAM_END.get(s_["key"], -1)]
            if not smp: continue
            sc = [sum(ov((x - 175, y - 175, x + 175, y + 175), r) for bs in smp for r in bs) / len(smp) + n * 900 for n, (x, y) in enumerate(BUB_SPOTS)]
            lay["bubble"][str(i)] = BUB_SPOTS[int(np.argmin(sc))]
        LAYOUT.update(lay)
        for r in LINES:
            if r["key"] == "L34": continue
            smp = [(j, b) for T, j, b in S_ if r["start"] <= T <= r["end"] and not (SCN[j]["flags"] == "cam" and T < CAM_END.get(SCN[j]["key"], 1e9))]
            if not smp: continue
            wd = max(tw(" ".join(w for w, _, _ in ch), PX(CAP2)) for ch in cap_chunks(r["key"])); best = None
            for n, mode in enumerate(("bc", "bl", "br", "tc")):
                rc = cap_rect(r["key"], mode, wd); tot = 0
                for j, bs in smp:
                    bx_, by_ = bubble_xy(j); tot += sum(ov(rc, q) for q in bs) + (3 * ov(rc, (bx_ - 185, by_ - 185, bx_ + 185, by_ + 185)) if SCN[j]["key"] in FACE_SCENES else 0)
                v = tot / len(smp) + (0 if mode == "bc" else 600 if mode in ("bl", "br") else 6000)   # bottom by default; top only if the bottom is busy
                if best is None or v < best[0]: best = (v, mode)
            lay["cap"][r["key"]] = best[1]
        json.dump(lay, open(R2 + "/layout.json", "w"), indent=0); print("bubble:", lay["bubble"]); print("captions:", lay["cap"])
    if "--sweep" in ARGS:
        """QC at 1 fps: caption over a face / a stat / a figure / the bubble, an empty (flat) half, REAL STILL placeholders."""
        ov = lambda a, b: max(0, min(a[2], b[2]) - max(a[0], b[0])) * max(0, min(a[3], b[3]) - max(a[1], b[1]))
        def chk(T):
            im = frame(T); bad = []; a = np.asarray(im.convert("L"), np.float32)
            caps = [v for k_, v in BOX.items() if k_.startswith("cap")]; others = {k_: v for k_, v in BOX.items() if not k_.startswith(("cap", "bar:"))}
            for c_ in caps:
                for k_, v in others.items():
                    if ov(c_, v) > 400: bad.append("caption over " + k_)
                sc_ = SCN[scene_at(T)]
                if sc_["flags"] == "cam" and T < CAM_END.get(sc_["key"], 1e9):
                    fb = face_at(sc_["key"], T - sc_["t0"])
                    if fb and ov(c_, fb) > 0: bad.append("caption over face")
            for nm, half in (("left", a[120:1000, :960]), ("right", a[120:1000, 960:])):
                if half.std() < 7: bad.append(f"flat {nm} half")
            if any(SC.K.SLOTS.get(k_) for k_ in ()) : pass
            return round(T, 2), SCN[scene_at(T)]["key"], bad
        with Pool(int(arg("--procs", "1"))) as pool: R_ = pool.map(chk, [float(t) for t in np.arange(0.5, TOTAL, 1.0)], chunksize=4)
        n_bad = [x for x in R_ if x[2]]
        for x in n_bad: print(x)
        stl = "/home/user/Tierlist/.recordings/v43/long/stills/"; slots = sorted(K.SLOTS) if hasattr(K, "SLOTS") else []
        print(f"sweep: {len(R_)} frames at 1 fps, {len(n_bad)} with a problem; REAL STILL slots without a file:", [f for f in slots if not os.path.exists(stl + f)])
    if "--facecheck" in ARGS:
        n_ = bad_ = 0; worst = []
        for s_ in SCN:
            if s_["flags"] != "cam": continue
            for T in np.arange(s_["t0"] + 0.5, s_["t1"], 1.0):
                frame(float(T)); fb = face_at(s_["key"], T - s_["t0"]); cb = BOX.get("capcam"); n_ += 1
                if fb and cb and min(fb[2], cb[2]) > max(fb[0], cb[0]) and min(fb[3], cb[3]) > max(fb[1], cb[1]):
                    bad_ += 1; worst.append((s_["key"], round(float(T), 1)))
        print(f"facecam frames checked at 1 fps: {n_}; caption over his face: {bad_}", worst)
    if MISSING and ("--picture" in ARGS or "--sheet" in ARGS): print("words not said (their labels stay off):", sorted(MISSING))
    if "--picture" in ARGS:
        events(); procs = int(arg("--procs", "1"))
        cuts = np.linspace(0, NF, procs * 3 + 1).astype(int)
        parts = [(int(a), int(b), f"{R2}/part{k:02d}.mp4") for k, (a, b) in enumerate(zip(cuts, cuts[1:]))]
        with Pool(procs) as pool: outs = pool.map(render_chunk, parts)
        lst = R2 + "/parts.txt"; open(lst, "w").write("".join(f"file '{o}'\n" for o in outs))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", R2 + "/picture.mp4"], check=True)
        for o in outs: os.remove(o)
        os.remove(lst); print(R2 + "/picture.mp4", f"{NF} frames, {TOTAL:.1f} s")
    if "--patch" in ARGS:
        """Drop a real still in (stills/heatmap.jpg is used by L02 and L33), then re-draw only those scenes over the finished picture.
        Each scene is rendered alone (plus the next scene's 0.4 s wipe, which shows it) and laid over picture.mp4 at its own time."""
        keys = [x for x in ARGS[ARGS.index("--patch") + 1:] if re.match(r"^L\d\d$|^END$", x)]; ins, flt, last = [], [], "[0:v]"
        for n, key in enumerate(keys):
            i = next(j for j, s_ in enumerate(SCN) if s_["key"] == key); a = SCN[i]["t0"]; b = SCN[i]["t1"]
            if i + 1 < len(SCN) and "wipe" in SCN[i + 1]["flags"]: b = min(TOTAL, b + 0.4)
            n0, n1 = int(round(a * FPS)), int(round(b * FPS)); out = f"{R2}/patch{n:02d}.mp4"; render_chunk((n0, n1, out))
            ins += ["-itsoffset", f"{n0 / FPS:.4f}", "-i", out]
            flt.append(f"{last}[{n + 1}:v]overlay=eof_action=pass:enable='between(t,{n0 / FPS - 0.001:.4f},{n1 / FPS - 0.001:.4f})'[v{n}]"); last = f"[v{n}]"
            print("patched", key, f"{a:.2f}-{b:.2f} s")
        tmp = R2 + "/picture_patched.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", R2 + "/picture.mp4"] + ins + ["-filter_complex", ";".join(flt), "-map", last,
                        "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", tmp], check=True)
        os.replace(tmp, R2 + "/picture.mp4")
        for n in range(len(keys)): os.remove(f"{R2}/patch{n:02d}.mp4")
        if os.path.exists(R2 + "/mix.wav"): subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)), "mix4.py"), "--mux-only"], check=True)
