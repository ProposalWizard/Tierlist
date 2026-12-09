"""FROZEN COPY of v31-cunha-slip/build7.py (9 Dec 2026), imported by build.py for the locked helpers. Do not edit.
v31 v7: the Cunha slip, picture only (Harry, 7 Dec 2026). Two versions: V31=A (white Tifo captions, plain hook) and
V31=B (dark Tifo captions, "explained in 41 seconds" hook, countdown clock, exactly 41.0 s).

The look comes from the approved mock-ups (scratchpad mocks/mock.py): real cut-out photos in the hook and the end, a timer
bar with a figure per chapter, Tifo captions, balls into two nets, our own 3D men in between (fig3d.py), KNOWITBALL on the
shirt front and FOLLOW above the number on the back. There is no voice yet: every time comes from ONE table (EST below),
which a real voice replaces later with <work>/durs.json (seconds per line) and <work>/words.json ({line: [[word, t], ...]}).

  V31=A python3 build7.py --still 1.0 5.2        # full-size stills to the scratch folder
  V31=A python3 build7.py --sheet               # one still per line, labelled, + the overlap check
  V31=A python3 build7.py --render              # every frame to .recordings/v31v7A/frames + a silent preview mp4

Photos (press photos) and frames stay in .recordings, never in the repo.
"""
import json, math, os, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
REPO = os.path.abspath(os.path.join(HERE, "../../../../.."))   # (path fixed for the copy's new folder)
sys.path.insert(0, os.path.join(REPO, "docs/marketing/videos/_shared"))
import kit
from fig3d import Cam, pitch, goal, KITS, ease, POSE_KEYS, draw_head, ball as draw_ball, rz, rx, ry, D
from poses import *

W, H = 1080, 1920
FPS = int(os.environ.get("V31_FPS", "30"))
VARIANT = os.environ.get("V31", "A")
WK = REPO + "/.recordings/v31v7" + VARIANT                # frames + (later) durs.json / words.json for this version
SCRATCH = os.environ.get("V31_SCRATCH", "/tmp/claude-0/-home-user/85a6ee5b-2dbc-5959-9ee1-2336d970dacf/scratchpad/v7")
PF = REPO + "/.recordings/fonts/"
PX = lambda s: ImageFont.truetype(PF + "Poppins-ExtraBold.ttf", s)
WHITE, DARK, GREEN, RED, YEL = (255, 255, 255), (8, 12, 18), (52, 208, 88), (232, 40, 56), (255, 214, 40)
INK = (12, 12, 14); LABEL_DARK = (10, 12, 16)
GX = 0.0
SAFE_T = int(H * 0.14)        # 268: app buttons above this
CAP_MAX = 1440                # captions may reach about here (Harry allowed a bit into the bottom 35 %)

# ================================================================== THE SCRIPT + ONE TIMING TABLE
# "|" splits caption blocks, "/" splits the two lines of a block. Spoken words are the same text without the marks.
TEXT = {
    "hA": "It feels like Matheus Cunha / falls over every time he shoots, | but could it actually / be on purpose…",
    "hB": "This is the Cunha slip, | explained in 43 seconds.",
    "l2": "To start with, | at Wolves he scored 15 goals | from chances worth 8.6. | Six more than expected.",
    "l3": "Speed. | How: he shoots at full sprint, / with no braking step first. | Why: keepers set their feet / off that braking step, | so his shot arrives while / the keeper is still moving.",
    "l4": "All that speed / has to go somewhere. | Once the ball's gone, / so does he.",
    "l5": "The plant. | He plants his standing foot / wide and leans away from it. | That opens his hips, / so the ball wraps | into the far corner. | But his weight ends up / outside that foot, | so once the ball's gone, / nothing holds him up. | That's the slip.",
    "l6": "Like his winner / against Arsenal. | A 0.04 xG chance.",
    "l7": "And one of the best players / in the world does it too.",
    "l8": "Kylian Mbappé. | Same lean, same slip. | But he lands on / his shooting foot | and keeps running.",
    "l9": "So what do you think? | Does he slip on purpose?",
}
EST = dict(hA=4.2, hB=2.4, l2=4.0, l3=6.7, l4=2.9, l5=10.2, l6=2.6, l7=2.5, l8=3.8, l9=1.8)   # ~4.5 words a second, no gaps
LINES = ["hA" if VARIANT == "A" else "hB", "l2", "l3", "l4", "l5", "l6", "l7", "l8", "l9"]
USE_EST = os.environ.get("V31_EST") == "1"        # V31_EST=1: ignore any voice files, use the table above
def _voice_file(name):
    for p in (WK + "/vo/" + name, WK + "/" + name):
        if not USE_EST and os.path.exists(p): return p
DUR = dict(EST)
if _voice_file("durs.json"): DUR.update({k: v for k, v in json.load(open(_voice_file("durs.json"))).items() if k in DUR})
VOICE = sum(DUR[k] for k in LINES)
BREATH = {}
CARDS = {"l3": ("REASON 1", "SPEED"), "l5": ("REASON 2", "THE PLANT")}   # the chapter cards (Harry, 7 Dec)
PRE9, POST9 = 0.35, 0.4       # l9 gets room: the end layout holds before the line, and the caption sits after the last word
TOTAL, TAIL = 43.0, 0.3       # both versions are exactly 43.0 s; the celebration hold after l8 takes up the rest
if VARIANT == "B":            # B: a gap before each REASON card (the card lands before the voice), a breath before l8, room around l9
    BREATH = {"l3": 0.25, "l5": 0.25, "l8": 0.15}; PRE9, POST9 = 0.4, 0.5
HOLD = TOTAL - VOICE - sum(BREATH.values()) - PRE9 - POST9 - TAIL
if HOLD < 0.6: print(f"!! {VARIANT} voice is {VOICE:.2f} s: only {HOLD:.2f} s left for the celebration hold", file=sys.stderr)
START = {}; SS = {}; t = 0.0  # START = when the line's voice starts; SS = when its picture starts
for k in LINES:
    if k in CARDS: SS[k] = t; t += BREATH.get(k, 0.0)   # a card's gap belongs to the new picture: the card lands, then the voice
    else: t += BREATH.get(k, 0.0); SS[k] = t
    if k == "l9": t += PRE9
    START[k] = t; t += DUR[k] + (HOLD if k == "l8" else 0.0)
T_TAIL = t + POST9            # the loop tail runs from here
# beat landing (sound pass): each picture cut moves by at most 0.1 s to land on a beat of the music bed (43/96 s a beat,
# the bed rotated so its first beat is at BEAT_PHASE). Measured by scratchpad/v7/tools/beats.py; the voice does not move.
# The detective beds (7 Dec) are 134 bpm with a beat on 0 s (A) / 0.439 s (B), measured by listen.py on each bed.
# The nudges are worked out by scratchpad/v7/tools/beats.py --write against the bed and read from nudge_<V>.json.
BEAT_LEN = 60 / 134.0
BEAT_PHASE = {"A": 0.0, "B": 0.439}[VARIANT]
_NF = f"{SCRATCH}/nudge_{VARIANT}.json"
NUDGE = json.load(open(_NF)) if os.path.exists(_NF) and os.environ.get("V31_NONUDGE") != "1" else {}
if NUDGE:
    for k in LINES[1:]: SS[k] += NUDGE.get(k, 0.0)
NEXT = {LINES[i]: (LINES[i + 1] if i + 1 < len(LINES) else None) for i in range(len(LINES))}
def scene_end(k): return SS[NEXT[k]] if NEXT[k] else TOTAL

def _parse(k):
    blocks = [[ln.split() for ln in b.split("/")] for b in TEXT[k].split("|")]
    words = [w for b in blocks for ln in b for w in ln]; out = []; i = 0
    for b in blocks:
        bl = []
        for ln in b: bl.append(list(range(i, i + len(ln)))); i += len(ln)
        out.append(bl)
    return words, out
WORDS = {k: _parse(k) for k in TEXT}
_WJ = json.load(open(_voice_file("words.json"))) if _voice_file("words.json") else {}
def word_times(k):
    """Start time of each word, seconds into the line: the real voice's word times if words.json has them,
    otherwise spread evenly over the line (weighted by word length, so long words take longer)."""
    ws = WORDS[k][0]
    if k in _WJ and len(_WJ[k]) == len(ws): return [float(x[1]) for x in _WJ[k]]
    wt = [len(w) + 2 for w in ws]; tot = sum(wt); acc = 0.0; out = []
    for x in wt: out.append(DUR[k] * acc / tot); acc += x
    return out
WT = {k: word_times(k) for k in TEXT}
def wtime(k, word, nth=0):
    """Seconds into line k when the nth word starting with `word` is spoken."""
    hits = [t for w, t in zip(WORDS[k][0], WT[k]) if w.lower().strip(".,:…").startswith(word.lower())]
    return hits[min(nth, len(hits) - 1)] if hits else 0.0

# ================================================================== shared bits
def sstep(a, b, x): x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x)
def eout(x): x = min(1, max(0, x)); return 1 - (1 - x) ** 3
def _fade(L, a):
    if a >= 0.999: return L
    L = L.copy(); L.putalpha(L.getchannel("A").point(lambda v: int(v * max(0, a)))); return L
def pad(L, p=12):
    o = Image.new("RGBA", (L.width + 2 * p, L.height + 2 * p), (0, 0, 0, 0)); o.paste(L, (p, p), L); return o
def sized(L, h): return L.resize((max(1, int(L.width * h / L.height)), h), Image.LANCZOS)
def trim(L):
    a = L.getchannel("A").point(lambda v: 255 if v > 60 else 0); return L.crop(a.getbbox())
def clean(L):   # smooth the cut-out edge (no scratchy outline)
    a = L.getchannel("A").filter(ImageFilter.GaussianBlur(2.2)).point(lambda v: 255 if v > 140 else 0)
    a = a.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.1)); o = L.copy(); o.putalpha(a); return o
def outline(L, w=6, col=WHITE):
    a = L.getchannel("A").point(lambda v: 255 if v > 40 else 0).filter(ImageFilter.MaxFilter(w * 2 + 1))
    o = Image.new("RGBA", L.size, (0, 0, 0, 0)); o.paste(Image.new("RGBA", L.size, col + (255,)), (0, 0), a); o.paste(L, (0, 0), L); return o
def outline2(L, w=8):
    a = L.getchannel("A").point(lambda v: 255 if v > 100 else 0).filter(ImageFilter.MaxFilter(w * 2 + 1)).filter(ImageFilter.GaussianBlur(1.2))
    o = Image.new("RGBA", L.size, (0, 0, 0, 0)); o.paste(Image.new("RGBA", L.size, WHITE + (255,)), (0, 0), a); o.alpha_composite(L); return o
def silhouette(L):
    from scipy import ndimage as nd
    a = np.array(L); a[..., :3] = (20, 24, 32); m = a[..., 3] > 40; f = nd.binary_fill_holes(nd.binary_closing(m, iterations=3))
    a[..., 3] = np.where(nd.binary_erosion(f, iterations=2), 255, a[..., 3]); return Image.fromarray(a)

# ---------------------------------------------------------------- the overlap check (every scene)
BOX = {}
def reg(name, box):
    x0, y0, x1, y1 = box
    if x1 > x0 and y1 > y0: BOX[name] = (float(x0), float(y0), float(x1), float(y1))
def put(im, L, x, y, name):
    im.alpha_composite(L, (int(x), int(y)))
    a = np.array(L.getchannel("A")) > 100; ys, xs = np.nonzero(a)
    if len(xs): reg(name, (x + xs.min(), y + ys.min(), x + xs.max(), y + ys.max()))
def problems():
    """Measured, per frame: caption or bar overlapping anything; a label over a face; a head under the bar/pill;
    anything but the bar above the safe line; a caption below y=1440; text off the screen."""
    bad = []; ks = list(BOX)
    for i in range(len(ks)):
        for j in range(i + 1, len(ks)):
            a, b = ks[i], ks[j]; A, B = BOX[a], BOX[b]
            if not (A[0] < B[2] and B[0] < A[2] and A[1] < B[3] and B[1] < A[3]): continue
            ca, cb = a.split(":")[0], b.split(":")[0]
            if ca == cb == "caption" or "fx" in (ca, cb): continue
            if "caption" in (ca, cb) or "bar" in (ca, cb) or {ca, cb} == {"head", "label"}: bad.append(f"{a} x {b}")
    bar = BOX.get("bar")
    for k, (x0, y0, x1, y1) in BOX.items():
        c = k.split(":")[0]
        if k != "bar" and y0 < SAFE_T and c in ("head", "label", "caption"): bad.append(f"{k} above the safe line (top {y0:.0f})")
        if c == "caption" and y1 > CAP_MAX: bad.append(f"{k} bottom {y1:.0f} > {CAP_MAX}")
        if c in ("label", "caption") and (x0 < 0 or x1 > W): bad.append(f"{k} off screen ({x0:.0f}..{x1:.0f})")
        if c == "head" and bar and y0 < bar[3] and x1 > bar[0] and x0 < bar[2]: pass   # counted as "bar x head" above
    return bad

# ================================================================== 3D men: skeleton with folded arms, shirts with text
POSE7 = POSE_KEYS + ["aLy", "aRy"]
def mix7(a, b, t): return {k: a.get(k, 0.0) + (b.get(k, 0.0) - a.get(k, 0.0)) * t for k in POSE7}
def skeleton7(p, root, yaw=0.0):
    """fig3d.skeleton plus aLy/aRy: turns a forearm across the body (arms folded)."""
    J = {}
    def legs(side, f, ab, k):
        hip = np.array([0, 0, 0.1 * side]); hip = rx(hip, D(p["roll"]) * 0.4)
        th = rx(rz(np.array([0, -0.46, 0]), D(f)), -side * D(ab) + D(p["roll"]) * 0.4)
        sh = rx(rz(np.array([0, -0.46, 0]), D(f - k)), -side * D(ab) + D(p["roll"]) * 0.4)
        ft = rx(rz(np.array([0.2, 0, 0]), D(f - k) * 0.5), -side * D(ab) * 0.5)
        n = "L" if side > 0 else "R"; J["hip" + n] = hip; J["knee" + n] = hip + th; J["ank" + n] = hip + th + sh; J["toe" + n] = hip + th + sh + ft
    legs(1, p["Lf"], p["Lab"], p["Lk"]); legs(-1, p["Rf"], p["Rab"], p["Rk"])
    up = rx(rz(np.array([0, 1, 0]), -D(p["pitch"])), D(p["roll"]))
    J["pelvis"] = np.zeros(3); J["chest"] = up * 0.42; J["neck"] = up * 0.59; J["head"] = up * 0.75   # head a little higher than fig3d (0.56/0.70): a clear neck
    def tor(v): return ry(rx(rz(v, -D(p["pitch"])), D(p["roll"])), D(p["yawT"]))
    for side, n in ((1, "L"), (-1, "R")):
        sho = tor(np.array([0, 0.5, 0.19 * side]))
        ua = tor(rx(rz(np.array([0, -0.3, 0]), D(p["a%sf" % n])), -side * D(p["a%sab" % n])))
        fl = rx(rz(np.array([0, -0.28, 0]), D(p["a%sf" % n] + p["a%se" % n])), -side * D(p["a%sab" % n]))
        fl = ry(fl, side * D(p.get("a%sy" % n, 0.0)))
        J["sho" + n] = sho; J["elb" + n] = sho + ua; J["hand" + n] = sho + ua + tor(fl)
    low = min(min(v[1] for k, v in J.items() if k != "head"), J["head"][1] - 0.11)
    out = {}
    for k, v in J.items():
        w = ry(v, D(yaw)); out[k] = np.array([w[0] + root[0], v[1] - low + p["air"], root[1] - w[2]])
    return out

KITS = dict(KITS)
KITS["mbappe"] = dict(KITS["mbappe"], shirt=(30, 46, 108), shorts=(26, 38, 90), socks=(30, 46, 108), boots=(236, 186, 60))   # France navy
SHIRT_TXT = {"cunha": ((255, 255, 255), "10"), "mbappe": ((255, 255, 255), "10"), "ghost": ((235, 240, 245), "9")}
SEGS = [("pelvis", "chest", "shirt", 0.36), ("chest", "neck", "skin", 0.12), ("shoL", "shoR", "shirt", 0.2),
        ("hipL", "kneeL", "shorts", 0.2), ("hipR", "kneeR", "shorts", 0.2), ("kneeL", "ankL", "socks", 0.14), ("kneeR", "ankR", "socks", 0.14),
        ("ankL", "toeL", "boots", 0.11), ("ankR", "toeR", "boots", 0.11), ("shoL", "elbL", "shirt", 0.13), ("shoR", "elbR", "shirt", 0.13),
        ("elbL", "handL", "skin", 0.1), ("elbR", "handR", "skin", 0.1), ("hipL", "hipR", "shorts", 0.24)]
_TXT = {}
def _word(t, col):
    key = (t, col)
    if key not in _TXT:
        f = PX(120); L = Image.new("RGBA", (900, 220), (0, 0, 0, 0)); d = ImageDraw.Draw(L); d.text((10, 10), t, font=f, fill=col)
        _TXT[key] = L.crop(L.getbbox())
    return _TXT[key]
def shirt_text(im, cam, J, who):
    """KNOWITBALL across the chest when we see his front; FOLLOW over the number when we see his back."""
    col, num = SHIRT_TXT[who]
    right = J["shoR"] - J["shoL"]; fw = np.cross([0, 1, 0], right); fw = fw / (np.linalg.norm(fw) + 1e-9)
    mid = (J["shoL"] + J["shoR"]) / 2; hip = (J["hipL"] + J["hipR"]) / 2
    view = cam.e - mid; view = view / np.linalg.norm(view); facing = float(fw @ view)
    a = np.array(cam.p(J["shoL"])[:2]); b = np.array(cam.p(J["shoR"])[:2]); sw = np.linalg.norm(a - b)
    z = cam.p(mid)[2]; torso_px = cam.foc * 0.36 / z
    if sw < 26 or abs(facing) < 0.35: return       # side-on: chest and back hidden
    if a[0] > b[0]: a, b = b, a
    ang = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))
    width = min(sw * 0.82, torso_px * 0.80)
    def place(t, c3, wfrac):
        L = _word(t, col); s = width * wfrac / L.width
        L = L.resize((max(1, int(L.width * s)), max(1, int(L.height * s))), Image.LANCZOS).rotate(-ang, expand=True, resample=Image.BICUBIC)
        c = cam.p(c3); im.paste(L, (int(c[0] - L.width / 2), int(c[1] - L.height / 2)), L)
    if facing > 0: place("KNOWITBALL", (mid * 0.36 + hip * 0.64) if who == "mbappe" else (mid * 0.62 + hip * 0.38), 1.0)
    else:
        place("FOLLOW", mid * 0.80 + hip * 0.20, 0.74); place(num, mid * 0.45 + hip * 0.55, 0.42)

def shade(c, k): return tuple(max(0, min(255, int(v * k))) for v in c)
def draw_men7(im, cam, men, outline_=True, text=True, boxes=True):
    """men = list of (joints, kit, name). Far-to-near like fig3d.draw_men, plus shirt text and the measured boxes."""
    d = ImageDraw.Draw(im); items = []
    for J, kt, name in men:
        pc = J["pelvis"]; s0 = cam.p([pc[0], 0, pc[2]]); rx_ = cam.foc * 0.45 / s0[2]
        d.ellipse([s0[0] - rx_, s0[1] - rx_ * 0.28, s0[0] + rx_, s0[1] + rx_ * 0.28], fill=(28, 90, 40))
        tz = tzt = 1e9
        for a, b, part, w in SEGS:
            pa, pb = cam.p(J[a]), cam.p(J[b]); zz = (pa[2] + pb[2]) / 2; items.append((zz, "seg", pa, pb, kt[part], w))
            if part == "shirt" and a in ("pelvis", "chest"): tz = min(tz, zz)
            tzt = min(tzt, zz)
        # the head is drawn over his own body, always (Harry, 7 Dec: "Cunha's head's in his body" in the sprint: chest and a swinging arm were over it)
        items.append((min(cam.p(J["head"])[2] - 0.05, tzt - 0.02), "head", cam.p(J["head"]), kt, J))
        if text and name in SHIRT_TXT: items.append((tz - 0.012, "txt", J, name))
        if boxes:
            pts = np.array([cam.p(v)[:2] for v in J.values()]); r = cam.foc * 0.16 / cam.p(J["head"])[2]
            reg("body:" + name, (pts[:, 0].min() - r, pts[:, 1].min() - r, pts[:, 0].max() + r, pts[:, 1].max() + r))
            h = cam.p(J["head"]); reg("head:" + name, (h[0] - r * 1.2, h[1] - r * 1.3, h[0] + r * 1.2, h[1] + r))
    items.sort(key=lambda t: -t[0])
    for it in items:
        if it[1] == "seg":
            _, _, pa, pb, col, w = it; z = (pa[2] + pb[2]) / 2; px = max(2, cam.foc * w / z)
            if outline_: d.line([pa[:2], pb[:2]], fill=(12, 16, 20), width=int(px + 6))
            d.line([pa[:2], pb[:2]], fill=col, width=int(px))
            for q in (pa, pb):
                r = px / 2; d.ellipse([q[0] - r, q[1] - r, q[0] + r, q[1] + r], fill=col)
        elif it[1] == "txt":
            shirt_text(im, cam, it[2], it[3]); d = ImageDraw.Draw(im)
        else:
            _, _, ph, kt, J = it; r = cam.foc * (0.15 if kt.get("look") else 0.13) / ph[2]
            d.ellipse([ph[0] - r - 3, ph[1] - r - 3, ph[0] + r + 3, ph[1] + r + 3], fill=(12, 16, 20))
            if kt.get("look"): draw_head(im, cam, J, ph, r, kt); d = ImageDraw.Draw(im)
            else:
                d.ellipse([ph[0] - r, ph[1] - r, ph[0] + r, ph[1] + r], fill=kt["skin"])
                d.chord([ph[0] - r, ph[1] - r, ph[0] + r, ph[1] + r], 180, 360, fill=kt["hair"])

# ---------------------------------------------------------------- the shot as a little simulation (from build.py)
TC = 1.2
def run_pose(t, f=1.55): return mix7(RUN1, RUN2, 0.5 - 0.5 * math.cos(2 * math.pi * f * t))
def mirror(p):
    q = dict(p)
    for a, b in (("Lf", "Rf"), ("Lab", "Rab"), ("Lk", "Rk"), ("aLf", "aRf"), ("aLab", "aRab"), ("aLe", "aRe")): q[a], q[b] = p[b], p[a]
    q["roll"] = -p["roll"]; return q
K_DIVE_R = mirror(K_DIVE_L)
def strike_pose(kind): return C_STRIKE_W if kind == "cunha" else M_STRIKE
def striker(kind, t, x0, z0):
    def xpos(tt):
        if tt <= 0.9: return 7 * tt
        if tt <= TC: return 6.3 + 5 * (tt - 0.9)
        base = 6.3 + 5 * (TC - 0.9); u = tt - TC
        if kind == "mbappe": return base + 4.2 * u
        return base + 3.4 * min(u, 0.9) - 1.7 * min(u, 0.9) ** 2 + 0.2 * max(0, u - 0.9)
    if t < 0.9: p = run_pose(t)
    elif t < 1.02: p = mix7(run_pose(0.9), C_PLANT if kind == "cunha" else M_PLANT, ease((t - 0.9) / 0.12))
    elif t < TC: p = mix7(C_PLANT if kind == "cunha" else M_PLANT, strike_pose(kind), ease((t - 1.02) / (TC - 1.02)))
    elif kind == "cunha":
        if t < TC + 0.22: p = mix7(C_STRIKE_W, C_SLIDE, ease((t - TC) / 0.22))
        elif t < TC + 0.7: p = mix7(C_SLIDE, C_DOWN, ease((t - TC - 0.22) / 0.48))
        else: p = mix7(C_DOWN, C_DOWN, 0)
    else:
        if t < TC + 0.2: p = mix7(M_STRIKE, M_LAND, ease((t - TC) / 0.2))
        elif t < TC + 0.42: p = mix7(M_LAND, run_pose(TC + 0.42 - 0.32), ease((t - TC - 0.2) / 0.22))
        else: p = run_pose(t - 0.32)
    dz = -0.55 * ease((t - TC) / 0.6) if (kind == "cunha" and t > TC) else 0.0
    return skeleton7(p, (x0 + xpos(t), z0 + dz))
def contact_spot(kind, x0, z0):
    J = striker(kind, TC, x0, z0); a = J["toeR"]; return np.array([a[0] + 0.02, 0.11, a[2]])
def ball_at(kind, t, x0, z0, target, curl=0.0, fly=0.62):
    c = contact_spot(kind, x0, z0)
    if t <= TC: return c - np.array([6.0 * (TC - t), 0, 0])
    u = min(1.0, (t - TC) / fly); tg = np.array(target, float)
    mid = (c + tg) / 2 + np.array([0, 0.0, curl]); mid[1] = max(c[1], tg[1]) + 0.5
    pt = (1 - u) ** 2 * c + 2 * (1 - u) * u * mid + u * u * tg
    if u >= 1.0: pt = tg + np.array([min(0.9, (t - TC - fly) * 3), -min(tg[1] - 0.11, (t - TC - fly) * 6), 0])
    return pt
def keeper_at(t, ztarget, tdive):
    if t < tdive: return skeleton7(mix7(K_SET, K_SET, 0), (GX - 0.6, ztarget * 0.25), yaw=180)      # he faces the shooter
    u = ease((t - tdive) / 0.35)
    return skeleton7(mix7(K_SET, K_DIVE_L if ztarget > 0 else K_DIVE_R, u), (GX - 0.6, ztarget * 0.25 + (ztarget * 0.75) * u * 0.9), yaw=180)
def keeper_shuffle(t, tdive, ztarget, z0=-0.4):
    """Side-steps across his line; at the moment of the shot (t = TC) he is at the top of a hop, both feet off the grass."""
    ph = 2 * math.pi * 1.7 * (t - TC)
    if t >= tdive:
        J0 = keeper_shuffle(tdive - 1e-3, 1e9, ztarget, z0); u = ease((t - tdive) / 0.4)
        p = mix7(K_SHUF_A, K_DIVE_L if ztarget > 0 else K_DIVE_R, u); zc = J0["pelvis"][2] + (ztarget * 0.8 - J0["pelvis"][2]) * u
        return skeleton7(p, (GX - 0.9, zc), yaw=180)
    p = mix7(K_SHUF_A, K_SHUF_B, 0.5 - 0.5 * math.cos(ph)); p["air"] = 0.2 * abs(math.cos(ph / 2))
    return skeleton7(p, (GX - 0.9, z0 + 0.35 * math.sin(ph / 2)), yaw=180)

SKY = None
def blank():
    global SKY
    if SKY is None:
        y = np.linspace(0, 1, H)[:, None, None]; a, b = np.array([10, 16, 30]), np.array([30, 44, 70])
        SKY = Image.fromarray(np.broadcast_to(a + (b - a) * y, (H, W, 3)).astype("uint8"))
    return SKY.copy()
def scene3d(cam, men, balls=(), gx=GX):
    im = blank(); pitch(im, cam, gx=gx); goal(im, cam, gx=gx)
    near = min(cam.p(m[0]["pelvis"])[2] for m in men)
    far = [b for b in balls if cam.p(b[0])[2] > near]
    for b in far: draw_ball(im, cam, b[0], b[1])
    draw_men7(im, cam, men)
    for b in balls:
        if b not in far: draw_ball(im, cam, b[0], b[1])
    return im.convert("RGBA")
def side_cam(J, dist=6.5, h=1.3, ahead=0.6, fov=42, cy=860):
    p = J["pelvis"]; return Cam([p[0] + ahead, h, p[2] + dist], [p[0] + ahead, 0.8, p[2]], fov=fov, cy=cy)
C_X0, C_Z0 = -22.0, -6.0
TARGET_FAR = (GX + 0.3, 0.55, 3.1)

# ---------------------------------------------------------------- labels (Poppins, Tifo look)
def label(im, t, cx, cy, size=46, fg=WHITE, bg=None, name=None, sw=5):
    d = ImageDraw.Draw(im); f = PX(size); w = d.textlength(t, font=f); bb = d.textbbox((0, 0), t, font=f)
    x = cx - w / 2; y = cy - (bb[1] + bb[3]) / 2
    if bg is not None:
        box = (x - 22, cy - size * 0.72, x + w + 22, cy + size * 0.72); d.rounded_rectangle(box, radius=14, fill=bg)
        d.text((x, y), t, font=f, fill=fg)
    else:
        box = (x - sw, y + bb[1] - sw, x + w + sw, y + bb[3] + sw); d.text((x, y), t, font=f, fill=fg, stroke_width=sw, stroke_fill=DARK)
    reg("label:" + (name or t), box); return box
def pop(u):
    if u <= 0: return 0.0
    if u < 0.12: return 1.15 * u / 0.12
    if u < 0.22: return 1.15 - 0.15 * (u - 0.12) / 0.1
    return 1.0
def stamp(im, t, u, cx, cy, size=56, bg=RED, fg=WHITE, rot=0, sub=None, name=None):
    s = pop(u)
    if s <= 0.01: return
    f = PX(size); w = int(ImageDraw.Draw(Image.new("L", (1, 1))).textlength(t, font=f)); h = int(size * 1.45)
    L = Image.new("RGBA", (w + 70, h + 14), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.rounded_rectangle([5, 5, w + 64, h + 8], radius=18, fill=bg, outline=WHITE, width=5)
    d.text((35, 7 + h / 2 - size * 0.66), t, font=f, fill=fg)
    if rot: L = L.rotate(rot, expand=True, resample=Image.BICUBIC)
    kit.paste_at(im, L, s, cx, cy); reg("label:" + (name or t), (cx - L.width * s / 2, cy - L.height * s / 2, cx + L.width * s / 2, cy + L.height * s / 2))
def illus(im, y=548):
    d = ImageDraw.Draw(im); f = PX(22); t = "ILLUSTRATION"; w = d.textlength(t, font=f)
    d.text((W - 40 - w, y), t, font=f, fill=(220, 226, 236), stroke_width=3, stroke_fill=DARK); reg("label:illustration", (W - 43 - w, y, W - 37, y + 34))
def arrow(d, a, b, col=WHITE, w=12, head=34):
    d.line([a, b], fill=DARK, width=w + 8); d.line([a, b], fill=col, width=w)
    ang = math.atan2(b[1] - a[1], b[0] - a[0])
    p1 = (b[0] - head * math.cos(ang - 0.5), b[1] - head * math.sin(ang - 0.5)); p2 = (b[0] - head * math.cos(ang + 0.5), b[1] - head * math.sin(ang + 0.5))
    d.polygon([b, p1, p2], fill=col, outline=DARK)
def dotted(d, a, b, col=YEL, w=8, dash=18, gap=12):
    L = math.hypot(b[0] - a[0], b[1] - a[1]); n = int(L / (dash + gap)) + 1
    for i in range(n):
        s0 = i * (dash + gap) / L; s1 = min(1, (i * (dash + gap) + dash) / L)
        if s0 >= 1: break
        p0 = (a[0] + (b[0] - a[0]) * s0, a[1] + (b[1] - a[1]) * s0); p1 = (a[0] + (b[0] - a[0]) * s1, a[1] + (b[1] - a[1]) * s1)
        d.line([p0, p1], fill=DARK, width=w + 6); d.line([p0, p1], fill=col, width=w)

# ================================================================== real photos, icons, the bar
PHD = REPO + "/.recordings/v31/photos/"
RC = trim(Image.open(PHD + "cut_cunha_strike.png").convert("RGBA")); RM = trim(Image.open(PHD + "cut_mbappe_strike.png").convert("RGBA"))
RCc, RMc = clean(RC), clean(RM)
def man_icon(kind, at, h, yaw_cam=0.0, dist=3.2):
    J = striker(kind, at, 0, 0); p = J["pelvis"]; a = math.radians(yaw_cam)
    cam = Cam([p[0] + dist * math.sin(a), 0.9, p[2] + dist * math.cos(a)], [p[0], 0.75, p[2]], fov=46, W=600, H=600, cy=300)
    L = Image.new("RGBA", (600, 600), (0, 0, 0, 0)); draw_men7(L, cam, [(J, KITS[kind], kind)], text=False, boxes=False)
    a_ = np.array(L); g = (a_[..., 1] > 80) & (a_[..., 0] < 60) & (a_[..., 2] < 70); a_[g, 3] = 0; L = Image.fromarray(a_); L = L.crop(L.getbbox())
    return L.resize((int(h * L.width / L.height), h), Image.LANCZOS)
def r2_icon():   # wide plant + curl into the far corner
    L = Image.new("RGBA", (220, 160), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.rectangle([150, 30, 214, 80], outline=WHITE, width=7)
    pts = [(20 + t * 170, 140 - 110 * t + 60 * math.sin(math.pi * t) * 0.6) for t in [i / 20 for i in range(21)]]; d.line(pts, fill=YEL, width=10)
    d.polygon([(200, 45), (184, 70), (212, 72)], fill=YEL); d.ellipse([10, 128, 34, 152], fill=WHITE, outline=DARK, width=3)
    return outline(L, 4, DARK)
def q_glyph(sz):
    f = PX(sz); bb = ImageDraw.Draw(Image.new("L", (1, 1))).textbbox((0, 0), "?", font=f, stroke_width=max(4, sz // 28))
    L = Image.new("RGBA", (bb[2] - bb[0] + 4, bb[3] - bb[1] + 4), (0, 0, 0, 0))
    ImageDraw.Draw(L).text((2 - bb[0], 2 - bb[1]), "?", font=f, fill=YEL, stroke_width=max(4, sz // 28), stroke_fill=DARK); return L
_QF = {}
def fit_q(sil, margin=14, top=300):
    """Biggest "?" that sits fully inside the black body (not the white outline), as central as possible."""
    key = (sil.size, margin)
    if key in _QF: return _QF[key]
    from scipy.signal import fftconvolve
    from scipy import ndimage as nd
    body = (np.array(sil.convert("RGB")).sum(2) < 150) & (np.array(sil.getchannel("A")) > 200)
    body = nd.binary_erosion(body, iterations=margin); dist = nd.distance_transform_edt(body)
    for sz in range(top, 30, -6 if top < 120 else -10):
        g = q_glyph(sz); gm = (np.array(g.getchannel("A")) > 20).astype(np.float32)
        out = fftconvolve((~body).astype(np.float32), gm[::-1, ::-1], mode="valid"); ok = out < 0.5
        if ok.any():
            gh, gw = gm.shape; ys, xs = np.nonzero(ok)
            score = [dist[y + gh // 2, x + gw // 2] for y, x in zip(ys, xs)]; i = int(np.argmax(score))
            _QF[key] = (xs[i], ys[i], g); return _QF[key]
    g = q_glyph(40); _QF[key] = (0, 0, g); return _QF[key]
def _myst():
    S = outline(pad(silhouette(sized(RMc, 96))), 5); qx, qy, g = fit_q(S, margin=3, top=70)
    S = S.copy(); S.alpha_composite(g, (int(qx), int(qy))); return S
ICONS = {"slip": outline(pad(sized(RCc, 96)), 5), "r1": outline(pad(man_icon("cunha", 0.3, 110, 0))), "r2": r2_icon(),
         "mystery": _myst(), "mbappe": outline(pad(sized(RMc, 96)), 5)}
LOGO_NAME = "KNOWITBALL"
CHAP_K = [LINES[0], "l3", "l5", "l7"]
BAR_Y = SAFE_T + 96           # 364: the riding icon's top stays under the safe line
def stopwatch(d, cx, cy, r, col):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=col, width=6); d.rectangle([cx - 6, cy - r - 12, cx + 6, cy - r - 2], fill=col)
    d.line([(cx, cy), (cx, cy - r * 0.6)], fill=col, width=6); d.line([(cx, cy), (cx + r * 0.45, cy)], fill=col, width=6)
def bar_state(T):
    """The bar's own clock. In the loop tail it rewinds to 0 so the last frame matches frame 0."""
    if T > T_TAIL and TAIL > 0:
        q = sstep(0, 1, (T - T_TAIL) / TAIL); return TOTAL * (1 - q), q > 0.5
    return min(T, TOTAL), False
T_ZERO = T_TAIL - 0.2          # B: the clock hits 0:00 here (just after l9's caption has sat), the alarm goes off, then the tail
T_CLICK = 0.16                 # B: the pill lands and the stopwatch clicks on
def clock_rem(T):
    """Seconds left on B's clock: 43 at the start, 0 at T_ZERO (it runs 0.6 % fast so it lands on 0:00 before the loop)."""
    if T >= T_ZERO: return 0
    return min(int(TOTAL), max(0, math.ceil((T_ZERO - T) * TOTAL / T_ZERO - 1e-6)))
def clock_ticks():
    """The times B's display changes second (each gets a tick), plus the half-seconds in the last 10."""
    out = [T_ZERO * (1 - n / TOTAL) for n in range(1, int(TOTAL))]
    out += [T_ZERO * (1 - (n + 0.5) / TOTAL) for n in range(int(TOTAL) - 10, int(TOTAL))]
    return sorted(t for t in out if t > T_CLICK + 0.3)
def pill_anim(T):
    """B's stopwatch pill: drops in from above with a small bounce at the start, shakes while it rings, shrinks away in the tail."""
    if T < 0.3:
        y = -90 * (1 - eout(T / 0.16)) + (10 * math.sin(math.pi * (T - 0.16) / 0.14) if T > 0.16 else 0.0)
        return min(1.0, eout(T / 0.16)), y, 0.0          # frame 0: not there yet (the last frame has it shrunk away)
    if T >= T_TAIL: q = eout((T - T_TAIL) / max(0.05, TAIL - 0.06)); return 1.0 - q, -40 * q, 0.0
    if T >= T_ZERO: return 1.06, 0.0, 7 * math.sin((T - T_ZERO) * 70)
    return 1.0, 0.0, 0.0
def bar7(im, T):
    d = ImageDraw.Draw(im); X0, X1, Y = 90, 990, BAR_Y; Lw = X1 - X0
    Tb, reset = bar_state(T); named = T >= START["l8"] + REV0 and not reset
    labs = ["The slip", "Reason 1", "Reason 2", "Mbappé" if named else "???"]
    ics = [ICONS["slip"], ICONS["r1"], ICONS["r2"], ICONS["mbappe"] if named else ICONS["mystery"]]
    ct = [0.0] + [SS[k] for k in CHAP_K[1:]]
    cur = max(i for i in range(4) if Tb >= ct[i] or i == 0)
    d.rounded_rectangle([X0 - 6, Y - 6, X1 + 6, Y + 40], radius=23, fill=DARK); d.rounded_rectangle([X0, Y, X1, Y + 34], radius=17, fill=(54, 60, 72))
    fx = X0 + Lw * min(1, Tb / TOTAL); d.rounded_rectangle([X0, Y, max(X0 + 34, fx), Y + 34], radius=17, fill=GREEN)
    for i, (c, lab) in enumerate(zip(ct, labs)):
        cx = X0 + Lw * c / TOTAL
        if i:
            cc = card_at(T); pr = 0.0
            if cc and CHAP_K[i] == cc[0]: pr = abs(math.sin(math.pi * cc[1] / 0.45))       # the chapter node pulses while its card is up
            if pr > 0: rr = 13 + 13 * pr; d.ellipse([cx - rr - 6, Y + 17 - rr - 6, cx + rr + 6, Y + 17 + rr + 6], fill=GREEN)
            r0 = 13 + 5 * pr; d.ellipse([cx - r0, Y + 17 - r0, cx + r0, Y + 17 + r0], fill=WHITE if Tb >= c else (120, 128, 142), outline=DARK, width=4)
        nx = X0 + Lw * (ct[i + 1] if i + 1 < 4 else TOTAL) / TOTAL; on = i == cur
        f = PX(30 if on else 24); w = d.textlength(lab, font=f); d.text(((cx + nx) / 2 - w / 2, Y + 48), lab, font=f, fill=WHITE if on else (170, 178, 190), stroke_width=4, stroke_fill=DARK)
    ic = ics[cur]; icx = min(max(fx, X0 + 60), X1 - 40); icy = Y + 16 - ic.height * 0.42
    kit.paste_at(im, ic, 1, icx, icy); top = icy - ic.height / 2
    py = Y + 100
    if VARIANT == "A":            # A: the name only, no clock
        fn = PX(40); nw = d.textlength(LOGO_NAME, font=fn); pw = nw + 60; px = W / 2 - pw / 2
        d.rounded_rectangle([px, py, px + pw, py + 64], radius=32, fill=DARK); d.text((px + 30, py + 6), LOGO_NAME, font=fn, fill=WHITE)
    else:                         # B: the stopwatch pill drops in as the hook starts, counts 0:43 to 0:00, goes off, and leaves in the tail
        rem = clock_rem(T); hot = rem <= 10; ring = T_ZERO <= T < T_TAIL
        col = YEL if hot else WHITE
        if ring and int((T - T_ZERO) / 0.08) % 2: col = WHITE
        s = f"0:{rem:02d}"; f = PX(44); fn = PX(40); tw = d.textlength("0:00", font=f); nw = d.textlength(LOGO_NAME, font=fn)
        pw = 60 + tw + 40 + nw + 30
        Lp = Image.new("RGBA", (int(pw) + 4, 68), (0, 0, 0, 0)); dp = ImageDraw.Draw(Lp)
        dp.rounded_rectangle([2, 2, 2 + pw, 66], radius=32, fill=(200, 30, 40) if hot else DARK)
        stopwatch(dp, 36, 36, 19, col); dp.text((64, 4), s, font=f, fill=col)
        dp.line([(64 + tw + 20, 16), (64 + tw + 20, 52)], fill=(120, 128, 142), width=3); dp.text((64 + tw + 40, 8), LOGO_NAME, font=fn, fill=WHITE)
        sc, dy, dx = pill_anim(T)
        if sc > 0.01: kit.paste_at(im, Lp, sc, W / 2 + dx, py + 34 + dy)
    reg("bar", (X0 - 6, min(top, Y - 6), X1 + 6, py + 64))

# ---------------------------------------------------------------- chapter cards: REASON 1 / REASON 2 (Harry, 7 Dec 2026)
CARD_Y = 1390                 # under the men's feet: no face is ever behind it; the caption is hidden while it is up
CARD_IN, CARD_OUT = 0.14, 0.13
def card_window(k): return SS[k] - 0.1, min(START[k] + 0.7, SS[k] + 0.9)           # lands mid-transition, leaves just before the next word
def card_at(T):
    for k in CARDS:
        a, b = card_window(k)
        if a <= T < b: return k, T - a, b - a
    return None
_CARDL = {}
def card_layer(k):
    if k not in _CARDL:
        top, sub = CARDS[k]; f1, f2 = PX(150), PX(66); m = ImageDraw.Draw(Image.new("L", (1, 1)))
        w1 = int(m.textlength(top, font=f1)); w2 = int(m.textlength(sub, font=f2))
        bw = w1 + 110; bh = 200; sw = w2 + 70; sh = 96; Wd = max(bw, sw) + 40; Ht = bh + sh + 10 + 30
        L = Image.new("RGBA", (Wd, Ht), (0, 0, 0, 0)); d = ImageDraw.Draw(L); x0 = (Wd - bw) // 2
        d.rectangle([x0 + 12, 12, x0 + bw + 12, bh + 12], fill=(0, 0, 0, 110))                   # hard drop shadow
        d.rectangle([x0, 0, x0 + bw, bh], fill=WHITE); d.rectangle([x0, 0, x0 + 26, bh], fill=GREEN)   # Tifo box, green edge
        d.text((x0 + 26 + (bw - 26 - w1) / 2, bh / 2 - 98), top, font=f1, fill=INK)
        sx = (Wd - sw) // 2; sy = bh + 10
        d.rectangle([sx, sy, sx + sw, sy + sh], fill=GREEN); d.text((sx + 35, sy + sh / 2 - 46), sub, font=f2, fill=WHITE)
        _CARDL[k] = L.rotate(-2.5, expand=True, resample=Image.BICUBIC)
    return _CARDL[k]
def chapter_card(im, T):
    c = card_at(T)
    if not c: return
    k, u, span = c; L = card_layer(k)
    if u < CARD_IN: q = u / CARD_IN; s = 1.6 - 0.68 * eout(q); al = min(1.0, q * 2.5)        # slam: big to a little under size
    elif u < CARD_IN + 0.08: s = 0.92 + 0.08 * eout((u - CARD_IN) / 0.08); al = 1.0             # settle with a bump
    elif u > span - CARD_OUT: q = (u - (span - CARD_OUT)) / CARD_OUT; s = 1.0 + 0.12 * q; al = 1.0 - q   # out: punch forward and fade
    else: s = 1.0; al = 1.0
    sh = 14 * (1 - min(1, (u - CARD_IN) / 0.1)) if u >= CARD_IN else 0.0                     # a short shake on impact
    if al < 1.0: L = L.copy(); L.putalpha(L.getchannel("A").point(lambda v: int(v * al)))
    kit.paste_at(im, L, s, W / 2 + sh * math.sin(u * 90), CARD_Y)

# ---------------------------------------------------------------- captions: Tifo label boxes, the spoken word in green
CAP_Y = 1250
CAPY = {"l2": 1300}
def caption7(im, T):
    k = None
    for kk in LINES:
        if START[kk] - 0.02 <= T < scene_end(kk): k = kk
    if k is None or T > T_TAIL: return
    tt = T - START[k]; ws, blocks = WORDS[k]; ts = WT[k]
    idx = max([i for i, t0 in enumerate(ts) if tt >= t0 - 0.03] or [0])
    spoken = tt <= DUR[k] + 0.05
    blk = next(b for b in blocks if idx in [i for ln in b for i in ln])
    if k == LINES[0] and tt < 0.22: return          # the hook: the line lands just after Cunha drops in
    if k == "l8" and tt > _tp(): return              # the punch-in plays clean
    if k == "l8" and tt < REV + REV_TR / 2: return   # the reveal: the KYLIAN MBAPPÉ stamp is the caption (until its transition is done)
    if card_at(T): return                             # a REASON card is up
    d = ImageDraw.Draw(im); dark = VARIANT == "B"; y0 = CAPY.get(k, CAP_Y)
    for li, ln in enumerate(blk):
        size = 62; f = PX(size); txt = " ".join(ws[i] for i in ln)
        while d.textlength(txt, font=f) > 950: size -= 2; f = PX(size)
        w = d.textlength(txt, font=f); x = W / 2 - w / 2; y = y0 + li * 100
        box = (x - 24, y - 10, x + w + 24, y + 86); d.rectangle(box, fill=LABEL_DARK if dark else WHITE); reg(f"caption:{li}", box)
        for i in ln:
            wd = ws[i]; ww = d.textlength(wd, font=f); on = (i == idx and spoken)
            if dark:
                if on: d.rectangle([x - 6, y + 76, x + ww + 6, y + 84], fill=GREEN)
                d.text((x, y), wd, font=f, fill=WHITE)
            else: d.text((x, y), wd, font=f, fill=(20, 150, 70) if on else INK)
            x += d.textlength(wd + " ", font=f)

# ================================================================== SCENES (u = seconds into the line)
_PITCH = None
def pitch_real(h0=740):
    """The realistic stadium + mown grass behind the real photos (approved mock)."""
    global _PITCH
    if _PITCH is not None: return _PITCH.copy()
    rng = np.random.default_rng(7); img = np.zeros((H, W, 3), np.float32)
    y = np.linspace(0, 1, h0)[:, None]; img[:h0] = (np.array([12, 16, 28]) * (1 - y) + np.array([22, 26, 36]) * y)[:, None, :]
    crowd = rng.random((h0 - 380, W)) * 0.5; crowd = np.array(Image.fromarray((crowd * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.6))) / 255
    cc = rng.integers(0, 4, (h0 - 380, W)); pal = np.array([[60, 40, 45], [45, 48, 70], [70, 70, 78], [40, 44, 50]], np.float32)
    img[380:h0] = img[380:h0] * 0.5 + pal[cc] * crowd[..., None] * 1.3
    L = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8))
    glow = Image.new("L", (W, H), 0); g = ImageDraw.Draw(glow)
    for x in (120, 420, 700, 980): g.ellipse([x - 90, 250, x + 90, 360], fill=150)
    glow = glow.filter(ImageFilter.GaussianBlur(60)); L = Image.composite(Image.new("RGB", (W, H), (210, 220, 235)), L, glow)
    img = np.array(L).astype(np.float32)
    ys = np.arange(h0, H); dd = 6000.0 / (ys - h0 + 30)
    stripe = np.where((np.floor(dd / 4.5) % 2) == 0, 1.0, 0.84)[:, None]
    base = np.array([46, 128, 54], np.float32); far = np.array([70, 104, 82], np.float32)
    t = np.clip((ys - h0) / (H - h0), 0, 1)[:, None]; t = t ** 0.6
    col = (far * (1 - t) + base * t)[:, None, :] * stripe[..., None]
    n = rng.normal(0, 1, ((H - h0) // 3, W)).astype(np.float32)
    nI = Image.fromarray(np.clip(128 + n * 45, 0, 255).astype(np.uint8)).resize((W, H - h0), Image.BILINEAR)
    blot = Image.fromarray(np.clip(128 + rng.normal(0, 1, (40, 30)) * 50, 0, 255).astype(np.uint8)).resize((W, H - h0), Image.BICUBIC)
    n = (np.array(nI).astype(np.float32) - 128) / 128 * 0.7 + (np.array(blot).astype(np.float32) - 128) / 128 * 0.5
    amp = (0.05 + 0.12 * t)[..., None]
    img[h0:] = np.broadcast_to(col, (H - h0, W, 3)) * (1 + n[..., None] * amp)
    L = Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)); d2 = ImageDraw.Draw(L)
    B = Image.new("RGB", (W, 30), (14, 17, 24)); dB = ImageDraw.Draw(B)
    pal = [(38, 52, 88), (70, 30, 36), (26, 58, 46), (48, 48, 56), (60, 52, 30)]
    for i in range(12): dB.rectangle([i * W // 12 + 2, 4, (i + 1) * W // 12 - 2, 26], fill=pal[(i * 3) % 5])
    B = B.filter(ImageFilter.GaussianBlur(1.6)); L.paste(B, (0, h0 - 30))
    d2.line([(0, h0), (W, h0)], fill=(10, 12, 16), width=3)
    d2.line([(0, h0 + 70), (W, h0 + 40)], fill=(225, 232, 225), width=5)
    d2.line([(-200, H), (700, h0 + 50)], fill=(225, 232, 225), width=9)
    yy, xx = np.mgrid[0:H, 0:W]; v = 1 - 0.35 * (((xx - W / 2) / (W / 1.2)) ** 2 + ((yy - H * 0.55) / (H / 1.1)) ** 2)
    a = np.array(L).astype(np.float32) * np.clip(v, 0.6, 1)[..., None]
    _PITCH = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert("RGBA"); return _PITCH.copy()

PL_TOP = BAR_Y + 100 + 64 + 26; FEET = 1190      # players stand between the pill and the caption
_CUT = {}
def cut(name):
    if name not in _CUT:
        hh = FEET - PL_TOP - 40
        if name == "cunha": _CUT[name] = outline2(pad(sized(RCc, hh), 12))
        elif name == "mbappe": _CUT[name] = outline2(pad(sized(RMc, hh), 12))
        elif name == "sil": _CUT[name] = outline2(pad(silhouette(sized(RMc, hh)), 12))
    return _CUT[name]
def real_pair(im, drop=1.0, slide=0.0, mb="none", fill=0.0, q=True, lift=0.0, mb_out=0.0, cslide=None):
    """The hook / tease / end layout: real Cunha, then the black Mbappé silhouette with a "?" (or the real Mbappé)."""
    cun = cut("cunha"); cx = 540 - 250 * (slide if cslide is None else cslide)
    y = -cun.height + (PL_TOP - 12 + cun.height) * drop - (PL_TOP + cun.height) * lift
    if drop < 1:
        for k in range(1, 4): im.alpha_composite(_fade(cun, 0.2 / k), (int(cx - cun.width / 2), int(y - k * 80)))
    if y + cun.height > 0: put(im, cun, cx - cun.width / 2, y, "body:cunha_photo" if drop >= 1 and lift <= 0 else "fx:moving")
    if mb == "none" or slide <= 0: return
    S = cut("sil"); R = cut("mbappe")
    mx = W + 10 - (W + 10 - (800 - S.width / 2)) * slide + (W + 40 - (800 - S.width / 2)) * mb_out; my = FEET - S.height + 12
    if mb == "real": put(im, R, mx, my, "body:mbappe_photo"); return
    put(im, S, mx, my, "body:mbappe_sil")
    if fill > 0:                 # the real Mbappé fills in from his feet up
        m = Image.new("L", R.size, 0); ImageDraw.Draw(m).rectangle([0, int(R.height * (1 - fill)), R.width, R.height], fill=255)
        m = m.filter(ImageFilter.GaussianBlur(18)); Rm = R.copy(); Rm.putalpha(Image.fromarray(np.minimum(np.array(R.getchannel("A")), np.array(m))))
        im.alpha_composite(Rm, (int(mx), int(my)))
    if q:
        qx, qy, qL = fit_q(S); im.alpha_composite(qL, (int(mx + qx), int(my + qy))); reg("label:?", (mx + qx, my + qy, mx + qx + qL.width, my + qy + qL.height))

DROP0 = 0.35                 # how far in Cunha is on frame 0 (the loop tail ends on exactly this)
def S_hook(u):
    im = pitch_real(); k = LINES[0]
    drop = DROP0 + (1 - DROP0) * eout(u / 0.25)      # frame 0: Cunha already coming in from the top
    ts = wtime(k, "but") if k == "hA" else wtime(k, "explained")
    slide = eout((u - ts + 0.05) / 0.35) if u >= ts - 0.05 else 0.0
    real_pair(im, drop, slide, mb="sil"); return im

def S_tease(u):          # l7: "And one of the best players in the world does it too." The silhouette comes back and fills in
    im = pitch_real(); slide = eout(u / 0.3)          # in and settled by 0.3 s, then held to the transition
    fill = 0.0                     # stays a clean black silhouette with the "?", as in the hook
    real_pair(im, 1.0, slide, mb="sil", fill=fill); return im

def S_end(u):            # l9 + the loop tail: both real, then they leave so the last frame is the first frame
    im = pitch_real(); q = sstep(0, 1, (u - DUR["l9"] - POST9) / TAIL) if TAIL > 0 else 0.0
    real_pair(im, 1.0 - (1 - DROP0) * q, 1.0, mb="real", mb_out=q, cslide=1.0 - q); return im   # back to frame 0: centred, half in from the top

# ---------------------------------------------------------------- l2: balls into two nets
def real_ball(r):
    s = 4 * r; a = np.zeros((s, s, 4), np.uint8)
    yy, xx = np.mgrid[0:s, 0:s]; dx = (xx - s / 2) / (s / 2); dy = (yy - s / 2) / (s / 2); rr = dx * dx + dy * dy; ins = rr <= 1
    z = np.sqrt(np.clip(1 - rr, 0, 1)); lig = np.clip(0.25 + 0.75 * (z * 0.7 - dx * 0.35 - dy * 0.45), 0, 1)
    for c in range(3): a[..., c] = (lig * 250).astype(np.uint8)
    a[..., 3] = ins * 255; L = Image.fromarray(a); d = ImageDraw.Draw(L); c = s / 2
    for ang, dist, sz in [(-20, 0.15, 0.22)] + [(-110 + 72 * i, 0.85, 0.17) for i in range(5)]:
        px = c + dist * c * math.cos(math.radians(ang)) * 0.8; py = c + dist * c * math.sin(math.radians(ang)) * 0.8
        d.polygon([(px + sz * c * math.cos(math.radians(ang + 90 + 72 * j)), py + sz * c * math.sin(math.radians(ang + 90 + 72 * j))) for j in range(5)], fill=(40, 42, 50))
    m = Image.new("L", (s, s), 0); ImageDraw.Draw(m).ellipse([0, 0, s - 1, s - 1], fill=255); L.putalpha(Image.fromarray(np.minimum(np.array(m), np.array(L.getchannel("A")))))
    sh = Image.new("RGBA", (s + 20, s + 20), (0, 0, 0, 0)); ImageDraw.Draw(sh).ellipse([4, 4, s + 16, s + 16], fill=(0, 0, 0, 110)); sh = sh.filter(ImageFilter.GaussianBlur(5)); sh.paste(L, (6, 2), L)
    return sh.resize(((s + 20) // 2, (s + 20) // 2), Image.LANCZOS)
BALL = None
def net_goal(im, x0, y0, w, h, balls, title, num, col):
    """balls = list of (fraction of the ball shown, drop progress 0..1)."""
    global BALL
    if BALL is None: BALL = real_ball(44)
    d = ImageDraw.Draw(im)
    for i in range(0, w, 26): d.line([(x0 + i, y0), (x0 + i + 10, y0 + h)], fill=(200, 205, 215), width=2)
    for j in range(0, h, 26): d.line([(x0, y0 + j), (x0 + w, y0 + j)], fill=(220, 220, 230), width=2)
    d.rectangle([x0 - 14, y0 - 14, x0 + w + 14, y0], fill=WHITE); d.rectangle([x0 - 14, y0, x0, y0 + h], fill=WHITE); d.rectangle([x0 + w, y0, x0 + w + 14, y0 + h], fill=WHITE)
    B = BALL; bw = B.width - 6; cols = w // bw
    for i, (frac, pr) in enumerate(balls):
        r_, c_ = divmod(i, cols); x = x0 + 10 + c_ * bw; y = y0 + h - B.height - r_ * (bw - 8)
        y = y - (1 - eout(pr)) * 520
        b = B if frac >= 1 else B.crop((0, 0, int(B.width * frac), B.height)); im.paste(b, (int(x), int(y)), b)
    f = PX(44); tw = d.textlength(title, font=f); d.text((x0 + w / 2 - tw / 2, y0 - 90), title, font=f, fill=WHITE, stroke_width=5, stroke_fill=DARK)
    reg("label:" + title, (x0 + w / 2 - tw / 2, y0 - 90, x0 + w / 2 + tw / 2, y0 - 30))
    f = PX(120); tw = d.textlength(num, font=f); d.text((x0 + w / 2 - tw / 2, y0 + h + 14), num, font=f, fill=col, stroke_width=8, stroke_fill=DARK)
    reg("label:num " + title, (x0 + w / 2 - tw / 2, y0 + h + 40, x0 + w / 2 + tw / 2, y0 + h + 150))
BEAT = 0.15
def S_nets(u):
    im = blank().convert("RGBA")
    t0 = wtime("l2", "he") - 0.05                        # balls start dropping as he says "he scored"
    def dropped(n, frac_last=1.0):
        out = []
        for i in range(n + (1 if frac_last < 1 else 0)):
            ti = t0 + i * BEAT
            if u < ti: break
            out.append((frac_last if i == n else 1.0, (u - ti) / 0.22))
        return out
    exp = dropped(8, 0.6); sc = dropped(15)
    n_exp = len(exp); n_sc = len(sc)
    exp_num = "8.6" if n_exp >= 9 and exp[-1][1] >= 1 else (str(n_exp) if n_exp else "0")
    Y0 = 790
    net_goal(im, 110, Y0, 400, 330, exp, "Expected", exp_num, (200, 206, 220))
    net_goal(im, 570, Y0, 400, 330, sc, "Scored", str(n_sc), GREEN)
    t_st = max(wtime("l2", "six"), t0 + 15 * BEAT + 0.1)
    if u >= t_st: stamp(im, "+6.4 more than expected", u - t_st, W / 2, 610, size=52, bg=YEL, fg=INK, name="stamp")
    else: label(im, "Wolves · 2024/25", W / 2, 612, size=40, bg=(30, 36, 50), name="wolves")
    return im

# ---------------------------------------------------------------- l3: Reason 1, HOW then WHY
def S_reason1(u):
    t_why = wtime("l3", "why")
    if u < t_why - 0.02: return _r1_how(u, t_why)
    return _r1_why(u - t_why, DUR["l3"] - t_why)
def _r1_how(u, span):
    """Side-on: Cunha strikes at full sprint (no braking step); behind him a grey striker brakes."""
    at = 0.25 + (TC + 0.12 - 0.25) * min(1, u / max(0.3, span - 0.15))
    J = striker("cunha", min(at, TC + 0.12), C_X0, C_Z0)
    gx = C_X0 + (7 * min(at, 0.7) + 2.6 * max(0, at - 0.7) - 1.3 * max(0, min(at, 1.4) - 0.7) ** 2)
    gp = mix7(run_pose(at, 1.55 if at < 0.7 else 1.1), G_BRAKE, sstep(0.55, 1.0, at)); G = skeleton7(gp, (gx, C_Z0 - 3.2))
    cam = side_cam(J, dist=7.2, h=1.15, ahead=-0.4, fov=44, cy=930)
    b = ball_at("cunha", min(at, TC + 0.12), C_X0, C_Z0, TARGET_FAR, 2.2)
    im = scene3d(cam, [(G, KITS["ghost"], "ghost"), (J, KITS["cunha"], "cunha")], [(b, None)])
    d = ImageDraw.Draw(im)
    label(im, "HOW", 150, 600, size=54, bg=GREEN, fg=INK, name="how")
    label(im, "Full sprint. No braking step.", W / 2 + 70, 600, size=38, name="how2")
    gp2 = cam.p(G["head"])
    if at > 0.75 and 0 < gp2[0] < W - 60: label(im, "brakes", min(W - 120, max(120, gp2[0])), min(1170, gp2[1] + 45), size=34, fg=(220, 226, 236), name="brakes")
    illus(im); return im
def _r1_why(u, span):
    """From behind the keeper: the ball leaves the boot while his feet are still off the grass. Freeze on that moment."""
    x0, z0 = -17.0, -5.0; tgt = (GX + 0.3, 0.5, 2.9)
    tf0, hold = 0.45, 1.15                      # reach the contact at 0.45 s, hold the freeze 1.15 s, then play on
    if u < tf0: at = TC - 0.38 + 0.38 * u / tf0
    elif u < tf0 + hold: at = TC
    else: at = TC + (u - tf0 - hold) * 0.7
    J = striker("cunha", at, x0, z0); K = keeper_shuffle(at, TC + 0.32, tgt[2])
    b = ball_at("cunha", at, x0, z0, tgt, 1.6, fly=0.7)
    tr = [ball_at("cunha", at - i * 0.025, x0, z0, tgt, 1.6, fly=0.7) for i in range(10, -1, -1)] if at > TC else None
    cam = Cam([-12.2, 1.7, -9.2], [-3.0, 0.6, -0.6], fov=40, cy=755)
    im = scene3d(cam, [(J, KITS["cunha"], "cunha"), (K, KITS["keeper"], "keeper")], [(b, tr)])
    d = ImageDraw.Draw(im)
    label(im, "WHY", 150, 600, size=54, bg=YEL, fg=INK, name="why")
    if u >= tf0 - 0.02 and u < tf0 + hold + 0.6:
        lo = min(cam.p(K["ankL"]), cam.p(K["ankR"]), key=lambda p: -p[1]); ga = cam.p([K["ankL"][0], 0, K["ankL"][2]]); gb = cam.p([K["ankR"][0], 0, K["ankR"][2]])
        cx = (ga[0] + gb[0]) / 2; gy = max(ga[1], gb[1])
        d.ellipse([cx - 150, gy - 40, cx + 150, gy + 40], outline=YEL, width=8)
        for a_, g_ in ((cam.p(K["ankL"]), ga), (cam.p(K["ankR"]), gb)):
            if g_[1] - a_[1] > 10: arrow(d, (a_[0], a_[1] + 6), (g_[0], g_[1] - 4), col=YEL, w=6, head=16)
        kh = cam.p(K["head"]); sx = min(W - 280, max(280, kh[0]))
        stamp(im, "Keeper still moving", (u - tf0) * 1.4, sx, gy + 95, size=44, bg=YEL, fg=INK, name="keeper moving")
        pb = cam.p(b); d.ellipse([pb[0] - 40, pb[1] - 40, pb[0] + 40, pb[1] + 40], outline=WHITE, width=6)
        label(im, "ball's gone", pb[0], pb[1] + 78, size=34, name="ballgone")
    illus(im); return im

# ---------------------------------------------------------------- l4: he keeps running through the shot, then goes down
def S_momentum(u):
    tc = wtime("l4", "once") + 0.1            # the ball leaves the boot as he says "Once the ball's gone"
    at = 0.45 + (TC - 0.45) * u / tc if u < tc else TC + (u - tc) * 0.75
    J0 = striker("cunha", min(at, TC + 0.35), C_X0, C_Z0); cam = side_cam(J0, dist=3.85, h=1.05, ahead=0.2, fov=46, cy=895)
    J = striker("cunha", at, C_X0, C_Z0); b = ball_at("cunha", at, C_X0, C_Z0, (GX + 0.3, 0.55, -3.0), -0.6)
    tr = [ball_at("cunha", at - i * 0.025, C_X0, C_Z0, (GX + 0.3, 0.55, -3.0), -0.6) for i in range(10, -1, -1)] if at > TC else None
    im = scene3d(cam, [(J, KITS["cunha"], "cunha")], [(b, tr)]); d = ImageDraw.Draw(im)
    pc = cam.p(J["chest"])
    if at < TC + 0.25:
        pp = cam.p(J["pelvis"]); a = (pp[0] - 380, pp[1] + 10); bb = (pp[0] - 70, pp[1] + 10); arrow(d, a, bb, col=WHITE, w=16, head=44)
        label(im, "ALL THAT SPEED", max(200, a[0] + 120), a[1] - 60, size=46, name="speed")
    pf = cam.p(J["ankL"])
    if at > TC + 0.05:
        k = min(1, (at - TC) / 0.3)
        for i in range(3): d.line([(pf[0] - 40 - 60 * i, pf[1] + 10 + 12 * i), (pf[0] - 40 - 60 * i - 90 * k, pf[1] + 10 + 12 * i)], fill=WHITE, width=6)
    if at > TC + 0.45: stamp(im, "SLIP!", (at - TC - 0.45) / 0.38, min(W - 170, pf[0] + 60), pf[1] - 330, size=90, bg=RED, rot=-5, name="slip")
    illus(im); return im

# ---------------------------------------------------------------- l5: Reason 2, the plant, the lean, weight outside the foot
def S_plant(u):
    k = "l5"; t_lean = wtime(k, "leans"); t_open = wtime(k, "that", 0); t_but = wtime(k, "but"); t_so = wtime(k, "so", 1); t_slip = wtime(k, "that's")
    x0, z0 = C_X0, C_Z0
    if u < t_lean: at = 0.97 + (1.02 - 0.97) * eout(u / max(0.3, t_lean))           # run in to the wide plant, hold
    elif u < t_open: at = 1.02 + (1.12 - 1.02) * sstep(0, 1, (u - t_lean) / 0.5)    # the lean starts
    elif u < t_but: at = 1.12 + (TC + 0.62 - 1.12) * min(1, (u - t_open) / 1.6)    # strike, the ball wraps into the far corner
    elif u < t_so: at = TC + 0.01                                                    # back to the contact: where his weight is
    else: at = TC + 0.01 + 0.75 * sstep(0, 1, (u - t_so) / 1.0)                     # nothing holds him up
    J = striker("cunha", at, x0, z0); b = ball_at("cunha", at, x0, z0, TARGET_FAR, 2.2)
    if t_but <= u < t_so: b = ball_at("cunha", TC + 0.62, x0, z0, TARGET_FAR, 2.2)     # the ball stays in the net
    tr = [ball_at("cunha", at - i * 0.03, x0, z0, TARGET_FAR, 2.2) for i in range(12, -1, -1)] if (TC < at < TC + 0.7 and u < t_but) else None
    Jc = striker("cunha", TC, x0, z0); p0 = Jc["pelvis"]
    sw = sstep(t_open - 0.35, t_open + 0.35, u) * (1 - sstep(t_but - 0.1, t_but + 0.45, u))   # swing to show the whole goal and the far corner
    cam = Cam([p0[0] - 5.7 - 0.4 * sw, 2.0 + 0.2 * sw, p0[2] + 0.15 - 0.3 * sw], [p0[0] + 6.0, 0.3 + 0.2 * sw, p0[2] + 0.9 + 1.7 * sw], fov=40 + 7 * sw, cy=770)
    K = keeper_at(at, TARGET_FAR[2], TC + 0.32)
    im = scene3d(cam, [(K, KITS["keeper"], "keeper"), (J, KITS["cunha"], "cunha")], [(b, tr)]); d = ImageDraw.Draw(im)
    pb = cam.p(contact_spot("cunha", x0, z0)); fa = cam.p(J["ankL"]); ga = cam.p([J["ankL"][0], 0, J["ankL"][2]])
    if 0.5 < u < t_open:      # WIDE PLANT: foot to ball
        d.line([ga[:2], (pb[0], pb[1] + 20)], fill=WHITE, width=6)
        label(im, "Wide plant", min(W - 200, max(ga[0], pb[0]) + 190), min(1150, max(ga[1], pb[1]) - 10), size=40, name="wide")
    if t_lean <= u < t_open:  # LEANS AWAY
        top = cam.p(J["head"]); bot = cam.p(J["pelvis"])
        d.line([bot[:2], (bot[0], bot[1] - 330)], fill=(220, 228, 236), width=5)
        d.line([bot[:2], (bot[0] + (top[0] - bot[0]) * 1.25, bot[1] + (top[1] - bot[1]) * 1.25)], fill=GREEN, width=9)
        label(im, "Leans away", min(W - 190, bot[0] + 340), bot[1] - 40, size=40, name="lean")
    if t_open <= u < t_but and at > TC + 0.2:      # the far corner: ringed where the ball hits the side netting
        fc = cam.p(TARGET_FAR); r = 46 + 10 * math.sin(u * 9)
        d.ellipse([fc[0] - r, fc[1] - r, fc[0] + r, fc[1] + r], outline=YEL, width=7)
        label(im, "Far corner", min(W - 150, fc[0]), fc[1] + 95, size=44, fg=YEL, name="corner")
    if t_but <= u < t_so + 0.6:   # weight outside the foot: a dotted line from his centre straight down
        com = (J["pelvis"] + J["chest"]) / 2; c2 = cam.p(com); g2 = cam.p([com[0], 0, com[2]])
        q = sstep(0, 0.45, u - t_but); end = (c2[0] + (g2[0] - c2[0]) * q, c2[1] + (g2[1] - c2[1]) * q)
        d.ellipse([c2[0] - 14, c2[1] - 14, c2[0] + 14, c2[1] + 14], fill=YEL, outline=DARK, width=4); dotted(d, c2[:2], end)
        if q > 0.95:
            d.ellipse([g2[0] - 16, g2[1] - 9, g2[0] + 16, g2[1] + 9], fill=YEL, outline=DARK, width=3)
            fl = cam.p([J["ankL"][0], 0, J["ankL"][2]]); fr_ = cam.p(J["toeL"])
            d.ellipse([fl[0] - 26, fl[1] - 11, fl[0] + 26, fl[1] + 11], outline=WHITE, width=5)
            label(im, "foot", fl[0] + 80, fl[1] + 40, size=34, name="foot")
            label(im, "weight", g2[0] - 110, g2[1] + 40, size=34, fg=YEL, name="weightlab")
            stamp(im, "Weight outside", (u - t_but - 0.45) * 1.2, 790, 880, size=48, bg=YEL, fg=INK, name="weight")
    if u >= t_slip: stamp(im, "THAT'S THE SLIP", (u - t_slip), W / 2 - 70, 600, size=56, bg=RED, rot=-3, name="slip")
    illus(im, y=700); return im

# ---------------------------------------------------------------- l6: Arsenal, top-down (positions are an illustration)
def S_arsenal(u):
    im = blank().convert("RGBA"); d = ImageDraw.Draw(im)
    S = 17; GY = 720; CX = W / 2
    def P(lat, dep): return (CX + lat * S, GY + dep * S)
    for i in range(10): d.rectangle([90, GY + i * 54 - 54, W - 90, GY + i * 54], fill=(44, 132, 62) if i % 2 else (50, 144, 68))
    Lc = (236, 244, 236); d.line([P(-26, 0), P(26, 0)], fill=Lc, width=5)
    for hw, dp in ((20.16, 16.5), (9.16, 5.5)): d.line([P(-hw, 0), P(-hw, dp), P(hw, dp), P(hw, 0)], fill=Lc, width=5)
    sp = P(0, 11); d.ellipse([sp[0] - 5, sp[1] - 5, sp[0] + 5, sp[1] + 5], fill=Lc)
    r = 9.15 * S; d.arc([sp[0] - r, sp[1] - r, sp[0] + r, sp[1] + r], 37, 143, fill=Lc, width=5)
    g0, g1 = P(-3.66, -1.6), P(3.66, 0); d.rectangle([g0, g1], outline=WHITE, width=7)
    for i in range(1, 9): x = g0[0] + (g1[0] - g0[0]) * i / 9; d.line([(x, g0[1]), (x, g1[1])], fill=(200, 210, 220), width=1)
    shooter, gab, ctrl, corner = np.array(P(-6, 24)), np.array(P(-4.2, 19.5)), np.array(P(7.5, 9)), np.array(P(3.2, 0.3))
    k = ease((u - 0.25) / 1.0); pts = []
    for i in range(51):
        s = i / 50 * k; pts.append(tuple((1 - s) ** 2 * shooter + 2 * (1 - s) * s * ctrl + s * s * corner))
    if k > 0.02: d.line(pts, fill=DARK, width=18); d.line(pts, fill=WHITE, width=10)
    gk = P(-0.6, 1.2); d.ellipse([gk[0] - 24, gk[1] - 24, gk[0] + 24, gk[1] + 24], fill=(40, 200, 120), outline=DARK, width=6)
    for (x, y), col, lab, side in ((shooter, RED, "Cunha", 1), (gab, (240, 240, 240), "Gabriel", -1)):
        d.ellipse([x - 30, y - 30, x + 30, y + 30], fill=col, outline=DARK, width=6)
        f = PX(38); tw = d.textlength(lab, font=f); tx = x - 44 - tw if side < 0 else x - tw / 2; ty = y - 26 if side < 0 else y + 36
        d.text((tx, ty), lab, font=f, fill=WHITE, stroke_width=5, stroke_fill=DARK); reg("label:" + lab, (tx, ty + 8, tx + tw, ty + 52))
    if k > 0.02: q = pts[-1]; d.ellipse([q[0] - 14, q[1] - 14, q[0] + 14, q[1] + 14], fill=WHITE, outline=DARK, width=4)
    label(im, "Arsenal 2-3 Man Utd", W / 2, 566, size=50, name="title")
    label(im, "25 Jan 2026 · Cunha's winner", W / 2, 626, size=32, fg=(220, 226, 236), name="sub")
    t_x = wtime("l6", "a", 0) if False else wtime("l6", "0.04") - 0.15
    if u > t_x:
        stamp(im, "0.04 xG", u - t_x, 800, 1010, size=64, bg=(30, 150, 70), name="xg")
        if u > t_x + 0.25: label(im, "4 in 100", 800, 1090, size=40, bg=DARK, name="4in100")
    illus(im, y=670); return im

# ---------------------------------------------------------------- l8: Mbappé (3D): same lean, lands on his shooting foot, celebrations
MX0, MZ0 = -22.0, -6.0
def _t_cut(): return wtime("l8", "keeps") - 0.08          # side-on until here, then the camera moves round to the front
T_MOVE = 0.7                                               # how long that camera move takes
def _mb_at(u):
    """The full strike: run-up from the start, plant, strike (contact on "slip"), the follow-through and the landing on his
    RIGHT (shooting) foot by "lands", held through "lands on his shooting foot", then he runs on from "and"."""
    ts = wtime("l8", "same", 1) + 0.3; tl = wtime("l8", "lands") - 0.05; ta = wtime("l8", "and")
    u0 = REV - REV_TR / 2                                   # the 3D starts under the reveal's ball transition
    if u < ts: return 0.2 + (TC - 0.2) * max(0.0, u - u0) / (ts - u0)
    if u < tl: return TC + 0.15 * (u - ts) / max(0.1, tl - ts)
    if u < ta: return TC + 0.15 + 0.05 * (u - tl) / max(0.1, ta - tl)
    return TC + 0.2 + (u - ta)
def _cel():
    """Where the celebrations happen: Mbappé carries on from where the side-on shot leaves him."""
    xs = striker("mbappe", _mb_at(_t_cut()), MX0, MZ0)["pelvis"][0]
    return xs + 0.8, MZ0 + 1.2
def _tp():   # A has less spare time than B: the punch-in comes as soon as the camera has moved round, and holds to the cut
    return max(_t_cut() + T_MOVE + 0.1, min(_t_cut() + 1.15, scene_end("l8") - START["l8"] - 0.6)) + (NUDGE.get("punch", 0.0) if os.environ.get("V31_NONUDGE") != "1" else 0.0)   # the comedy punch-in on Mbappé's face: after the line, once both celebrations have played wide
def mbappe8(u):
    """After the landing: keeps running, turns to face us, slows, folds his arms, leans back (chin up)."""
    v = u - _t_cut(); xs = striker("mbappe", _mb_at(_t_cut()), MX0, MZ0)["pelvis"][0]
    w = eout(v / 0.7); x = xs + 0.8 * w; z = MZ0 + 1.2 * w
    if v < 0.7: p = run_pose(v + 0.3)
    else:
        p = mix7(run_pose(1.0), M_FOLD, ease((v - 0.7) / 0.35)); p["pitch"] = -4 - 6 * ease((v - 0.7) / 0.5)
    return skeleton7(p, (x, z), yaw=90 * ease(v / 0.6))
def cunha8(u):
    """Down after his own slip, gets up as the camera arrives, drops low into the surf, arms wide, and rides it."""
    v = u - _t_cut(); cx, cz = _cel(); base = (cx + 1.8, cz - 0.2)
    SURF = dict(C_SURF); SURF.update(Lk=92, Rk=92, Lf=48, Rf=48, pitch=18)    # low
    if v < 0.15: p = mix7(C_DOWN, C_DOWN, 0)
    elif v < 0.55: p = mix7(C_DOWN, C_CROUCH, ease((v - 0.15) / 0.4))
    elif v < 0.95: p = mix7(C_CROUCH, SURF, ease((v - 0.55) / 0.4))
    else:
        s = math.sin((v - 0.95) * 4.2); p = mix7(SURF, SURF, 0); p["roll"] = 8 + 7 * s; p["pitch"] = 18 + 3 * s
    return skeleton7(p, base, yaw=55)                                           # side-on-ish: the bent legs read
def _side_cam(u):
    at = _mb_at(u); M = striker("mbappe", at, MX0, MZ0)
    J0 = striker("mbappe", TC, MX0, MZ0); tx = min(M["pelvis"][0], J0["pelvis"][0] + 1.4)
    return np.array([tx + 0.3, 1.0, MZ0 + 4.3]), np.array([tx + 0.3, 0.8, MZ0]), 46.0, 870.0
def _front_cam():
    cx, cz = _cel(); mid = cx + 0.95
    return np.array([mid, 1.05, cz + 4.4]), np.array([mid, 0.85, cz]), 46.0, 890.0
def _mb3d(u):
    if u < _t_cut():                          # SIDE-ON: the full strike and the landing on his shooting foot
        at = _mb_at(u); M = striker("mbappe", at, MX0, MZ0)
        e, l, fv, cy = _side_cam(u); cam = Cam(e, l, fov=fv, cy=cy)
        b = ball_at("mbappe", at, MX0, MZ0, TARGET_FAR, 2.2)
        tr = [ball_at("mbappe", at - i * 0.025, MX0, MZ0, TARGET_FAR, 2.2) for i in range(10, -1, -1)] if TC < at < TC + 0.8 else None
        im = scene3d(cam, [(M, KITS["mbappe"], "mbappe")], [(b, tr)]); d = ImageDraw.Draw(im)
        if False:                                 # (the name tag is now the reveal's KYLIAN MBAPPÉ stamp)
            s = pop(u * 1.2); ic = ICONS["mbappe"]
            L = Image.new("RGBA", (ic.width + 470, ic.height), (0, 0, 0, 0)); L.paste(ic, (0, 0), ic); dl = ImageDraw.Draw(L)
            dl.text((ic.width + 16, ic.height / 2 - 38), "Kylian Mbappé", font=PX(50), fill=WHITE, stroke_width=5, stroke_fill=DARK)
            if s > 0: kit.paste_at(im, L, s, W / 2, 1150); reg("label:name", (W / 2 - L.width / 2, 1150 - L.height / 2, W / 2 + L.width / 2, 1150 + L.height / 2))
        if u >= wtime("l8", "lands") - 0.1:
            pg = cam.p([M["ankR"][0], 0, M["ankR"][2]])          # the right foot struck the ball (contact_spot is at toeR)
            d.ellipse([pg[0] - 70, pg[1] - 22, pg[0] + 70, pg[1] + 22], outline=GREEN, width=8)
            stamp(im, "Lands on his shooting foot", (u - wtime("l8", "lands") + 0.1) * 1.4, W / 2, 1150, size=46, bg=GREEN, name="lands")
        illus(im); return im
    M = mbappe8(u); C = cunha8(u); v = u - _t_cut()
    e0, l0, f0, c0 = _side_cam(_t_cut() - 1e-3); e1, l1, f1, c1 = _front_cam()
    k = ease(v / T_MOVE)                      # the camera moves round to the front: no cut
    e, l, fv, cy = e0 + (e1 - e0) * k, l0 + (l1 - l0) * k, f0 + (f1 - f0) * k, c0 + (c1 - c0) * k
    q = eout((u - _tp()) / 0.16) if u > _tp() else 0.0
    if q > 0:                                 # PUNCH-IN on Mbappé's deadpan face (sound cue here), then a slow creep closer
        H = M["head"]; creep = 0.25 * min(1, (u - _tp()) / 1.5)
        e = e + (H + np.array([0.1, -0.05, 2.3 - creep]) - e) * q; l = l + (H - l) * q; fv = fv + (38 - fv) * q; cy = cy + (720 - cy) * q
    cam = Cam(e, l, fov=fv, cy=cy)
    im = scene3d(cam, [(C, KITS["cunha"], "cunha"), (M, KITS["mbappe"], "mbappe")], [])
    if v > 1.0 and q == 0: label(im, "Mbappé", cam.p(M["pelvis"])[0], 1185, size=40, name="mtag"); label(im, "Cunha", cam.p(C["pelvis"])[0], 1185, size=40, name="ctag")
    illus(im); return im

# ---------------------------------------------------------------- THE REVEAL (Harry, 7 Dec: "the mbappe reveal doesn't happen at all now")
REV, REV_TR = 1.0 + NUDGE.get("rev3d", 0.0), 0.4   # the revealed photo holds to here (over "Kylian Mbappé"), then a ball transition into the 3D run-up
REV0 = NUDGE.get("reveal", 0.0)                       # the flash lands this far after the voice says "Kylian" (beat landing)
def _reveal(u):
    """On "Kylian": a white flash and a ripple, the black "?" silhouette fills with the real Mbappé (feet up, fast), the "?" pops
    off, and a KYLIAN MBAPPÉ stamp slams in. Same layout and spot as the l7 tease, so the cut from l7 is invisible."""
    im = pitch_real(); fill = eout(u / 0.2) if u > 0 else 0.0
    real_pair(im, 1.0, 1.0, mb="sil", fill=fill, q=False)
    S = cut("sil"); mx = 800 - S.width / 2; my = FEET - S.height + 12; ccx, ccy = mx + S.width / 2, my + S.height * 0.42
    if u < 0.3:                                             # the "?" pops off: up, bigger, fading
        qx, qy, qL = fit_q(S); k = max(0.0, u) / 0.3; a = 1 - k if u > 0 else 1.0
        if a > 0.02:
            L = qL.resize((int(qL.width * (1 + 0.6 * k)), int(qL.height * (1 + 0.6 * k))), Image.LANCZOS)
            if a < 1: L.putalpha(L.getchannel("A").point(lambda v: int(v * a)))
            im.alpha_composite(L, (int(mx + qx + qL.width / 2 - L.width / 2), int(my + qy + qL.height / 2 - L.height / 2 - 260 * eout(k))))
    if 0 <= u < 0.45:                                       # ripple rings out from his chest
        d = ImageDraw.Draw(im, "RGBA")
        for j in range(2):
            v = (u - 0.08 * j) / 0.37
            if 0 < v < 1: r = 60 + 620 * eout(v); d.ellipse([ccx - r, ccy - r, ccx + r, ccy + r], outline=(255, 255, 255, int(230 * (1 - v))), width=int(16 * (1 - v)) + 2)
    if 0 <= u < 0.22:                                       # white flash
        fl = Image.new("RGBA", (W, H), (255, 255, 255, int(235 * (1 - u / 0.22) ** 1.5))); im.alpha_composite(fl)
    if u >= 0.1: stamp(im, "KYLIAN MBAPPÉ", u - 0.1, W / 2, 1300, size=78, bg=GREEN, rot=-3, name="revealname")
    return im
def S_mbappe(u):
    a0 = REV - REV_TR / 2
    if u < a0: return _reveal(u - REV0)
    if u < a0 + REV_TR:
        A = _reveal(min(u, a0 - 1e-3) - REV0).convert("RGB"); Bm = _mb3d(u).convert("RGB"); BOX.clear()
        return transition("ball", None, A, Bm, (u - a0) / REV_TR).convert("RGBA")
    return _mb3d(u)

SCENES = {LINES[0]: S_hook, "l2": S_nets, "l3": S_reason1, "l4": S_momentum, "l5": S_plant, "l6": S_arsenal, "l7": S_tease, "l8": S_mbappe, "l9": S_end}
def scene(k, T): return SCENES[k](T - START[k])

# ================================================================== TRANSITIONS (football things carry you into the next scene)
TR = 0.5
TRANS = {"l2": ("runner", "cunha"), "l3": ("flip", None), "l4": ("net", None), "l5": ("slide", None),
         "l6": ("keeper", None), "l7": ("var", None), "l8": ("cut", None), "l9": ("runner", "mbappe")}
_RUN = {}
def runner_sprite(kind, t):
    key = (kind, round(t * 30))
    if key not in _RUN:
        J = striker(kind, (t * 0.65) % 0.6, 0, 0); p = J["pelvis"]
        cam = Cam([p[0], 1.0, p[2] + 3.1], [p[0], 0.95, p[2]], fov=46, W=900, H=1500, cy=760)
        L = Image.new("RGBA", (900, 1500), (0, 0, 0, 0)); draw_men7(L, cam, [(J, KITS[kind], kind)], boxes=False)
        a = np.array(L); g = (a[..., 1] > 80) & (a[..., 0] < 60) & (a[..., 2] < 70); a[g, 3] = 0; _RUN[key] = Image.fromarray(a)
    return _RUN[key]
def sprite(name):
    if name not in _RUN:
        if name == "slide":
            J = striker("cunha", TC + 0.3, 0, 0); p = J["pelvis"]; cam = Cam([p[0] + 0.2, 0.7, p[2] + 3.0], [p[0] + 0.2, 0.45, p[2]], fov=50, W=1000, H=900, cy=470)
            L = Image.new("RGBA", (1000, 900), (0, 0, 0, 0)); draw_men7(L, cam, [(J, KITS["cunha"], "cunha")], boxes=False)
        else:
            J = keeper_at(TC + 0.6, 2.5, TC); p = J["pelvis"]; cam = Cam([p[0] - 3.2, p[1] + 0.2, p[2]], [p[0], p[1], p[2]], fov=55, W=1100, H=1100, cy=550)
            L = Image.new("RGBA", (1100, 1100), (0, 0, 0, 0)); draw_men7(L, cam, [(J, KITS["keeper"], "keeper")], boxes=False)
        a = np.array(L); g = (a[..., 1] > 80) & (a[..., 0] < 60) & (a[..., 2] < 70); a[g, 3] = 0; _RUN[name] = Image.fromarray(a)
    return _RUN[name]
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
def side_mask(px, py, nx, ny):
    yy, xx = np.mgrid[0:H, 0:W]; return Image.fromarray((((xx - px) * nx + (yy - py) * ny) < 0).astype(np.uint8) * 255)
def transition(kind, arg, A, Bm, p):
    if kind == "cut": return A.copy() if p < 0.5 else Bm.copy()
    if kind == "net":
        out = A.copy() if p < 0.5 else Bm.copy(); d = ImageDraw.Draw(out, "RGBA")
        k = sstep(0, 0.5, p) if p < 0.5 else 1.0; z = 1 + 2.6 * sstep(0.35, 1, p); al = int(255 * (1 - sstep(0.7, 1, p)))
        if p < 0.5: d.rectangle([0, 0, W, H], fill=(8, 12, 20, int(120 * k)))
        step = 90 * z; cx, cy = W / 2, H / 2
        if al > 0 and k > 0.02:
            n = int(14 / z) + 6
            for i in range(-n, n + 1):
                for sgn in (1, -1):
                    pts = []
                    for j in range(-n, n + 1):
                        x, y = cx + (i + j) * step * 0.5 * sgn, cy + (j - i) * step * 0.5
                        r = math.hypot(x - cx, y - cy) / 900; bul = 1 + 0.35 * math.exp(-r * r * 3) * math.sin(math.pi * min(1, p * 2))
                        pts.append((cx + (x - cx) * bul, cy + (y - cy) * bul))
                    d.line(pts, fill=(245, 245, 245, int(al * min(1, k * 1.5))), width=max(3, int(5 * z)))
        return out
    if kind == "flip":
        out = A.copy(); n = 12; hh = H / n
        for i in range(n):
            q = sstep(0, 1, (p - i * 0.035) / 0.58); y0 = int(i * hh); y1 = int((i + 1) * hh)
            src, s = (A, 1 - q * 2) if q < 0.5 else (Bm, q * 2 - 1)
            strip = src.crop((0, y0, W, y1)); hs = max(1, int((y1 - y0) * s)); cy = (y0 + y1) / 2
            out.paste(Image.new("RGB", (W, y1 - y0), (6, 8, 14)), (0, y0)); out.paste(strip.resize((W, hs)), (0, int(cy - hs / 2)))
            ImageDraw.Draw(out).line([(0, y1 - 2), (W, y1 - 2)], fill=(0, 0, 0), width=4)
        return out
    if kind == "slide":
        out = A.copy() if p < 0.55 else Bm.copy(); rng = np.random.default_rng(7)
        top = H * (1.05 - 1.25 * sstep(0, 0.5, p)) if p < 0.55 else H * (-0.2 - 1.2 * sstep(0.55, 1, p))
        d = ImageDraw.Draw(out)
        if p < 0.55:
            xs = np.linspace(-20, W + 20, 40); pts = [(x, top + 60 * math.sin(x / 70 + p * 9) + rng.uniform(-30, 30)) for x in xs]
            d.polygon(pts + [(W + 20, H + 20), (-20, H + 20)], fill=(46, 140, 64))
            for _ in range(160):
                x = rng.uniform(0, W); y = top + rng.uniform(-260, 500); r = rng.uniform(6, 22)
                d.ellipse([x - r, y - r * 0.6, x + r, y + r * 0.6], fill=[(52, 150, 70), (96, 70, 44), (70, 170, 84)][int(rng.integers(0, 3))])
            S = sprite("slide"); x = -500 + sstep(0, 0.5, p) * (W + 200); out.paste(S, (int(x), int(H - 880)), S)
        else:
            for _ in range(90):
                x = rng.uniform(0, W); y = H * (1 - 1.8 * sstep(0.55, 1, p)) + rng.uniform(-800, 0); r = rng.uniform(6, 18)
                if y > -40: d.ellipse([x - r, y - r * 0.6, x + r, y + r * 0.6], fill=(96, 70, 44))
        return out
    if kind == "keeper":
        q = sstep(0, 1, p); x = -500 + q * (W + 1000); y = H * 0.78 - q * H * 0.5
        out = A.copy(); out.paste(Bm, (0, 0), side_mask(x - 120, y + 60, 0.83, -0.55))
        S = sprite("keeper").rotate(-15 + 25 * q, resample=Image.BICUBIC); out.paste(S, (int(x - S.width / 2), int(y - S.height / 2)), S); return out
    if kind == "var":
        out = A.copy(); d = ImageDraw.Draw(out, "RGBA"); bw, bh = 620, 380; cx, cy = W / 2, H * 0.46
        if p < 0.45:
            d.rectangle([0, 0, W, H], fill=(6, 10, 18, int(150 * sstep(0, 0.2, p))))
            per = 2 * (bw + bh); L = per * sstep(0.05, 0.42, p); x0, y0 = cx - bw / 2, cy - bh / 2
            path = [(x0, y0), (x0 + bw, y0), (x0 + bw, y0 + bh), (x0, y0 + bh), (x0, y0)]; acc = 0
            for (ax, ay), (bx, by) in zip(path, path[1:]):
                seg = math.hypot(bx - ax, by - ay)
                if L <= acc: break
                t = min(1, (L - acc) / seg); d.line([(ax, ay), (ax + (bx - ax) * t, ay + (by - ay) * t)], fill=WHITE, width=14); acc += seg
            f = PX(60); w = d.textlength("VAR CHECK", font=f); d.text((cx - w / 2, y0 - 110), "VAR CHECK", font=f, fill=WHITE, stroke_width=6, stroke_fill=DARK)
        else:
            q = sstep(0.45, 1, p); w = bw + (W + 40 - bw) * q; h = bh + (H + 40 - bh) * q; yc = cy + (H / 2 - cy) * q
            inner = Bm.resize((int(w), int(h)), Image.BILINEAR) if q < 0.999 else Bm
            out = A.copy(); d = ImageDraw.Draw(out, "RGBA"); d.rectangle([0, 0, W, H], fill=(6, 10, 18, 150))
            out.paste(inner, (int(cx - w / 2), int(yc - h / 2))); d = ImageDraw.Draw(out)
            d.rectangle([cx - w / 2, yc - h / 2, cx + w / 2, yc + h / 2], outline=WHITE, width=14)
        return out
    if kind == "runner":
        x = -380 + p * (W + 760); out = A.copy(); cut_ = int(min(W, max(0, x)))
        if cut_ > 0: out.paste(Bm.crop((0, 0, cut_, H)), (0, 0))
        d = ImageDraw.Draw(out)
        for i, y in enumerate((700, 860, 1020, 1180, 1340)):
            ln = 260 + 90 * (i % 2); d.line([(x - 300 - ln, y), (x - 300, y)], fill=WHITE, width=10 - 2 * (i % 2))
        d.rectangle([cut_ - 8, 0, cut_, H], fill=WHITE)
        S = runner_sprite(arg, p * 0.56); out.paste(S, (int(x - 450), 360), S); return out
    if kind == "ball":
        q = p ** 1.8; r = 50 * math.exp(q * math.log(2600 / 50)); cx = W * (0.15 + 0.35 * sstep(0, 0.7, p)); cy = H * (1.02 - 0.52 * sstep(0, 0.7, p))
        out = A.copy()
        if p > 0.38:
            m = Image.new("L", (W, H), 0); ri = r * 0.93; ImageDraw.Draw(m).ellipse([cx - ri, cy - ri, cx + ri, cy + ri], fill=255); out.paste(Bm, (0, 0), m)
        d = ImageDraw.Draw(out); w = max(6, int(r * 0.07))
        if p <= 0.38:
            L = ball_icon(max(8, int(r))).rotate(-p * 900, resample=Image.BICUBIC); out.paste(L, (int(cx - L.width / 2), int(cy - L.height / 2)), L)
        else: d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=DARK, width=w)
        return out

# ================================================================== a frame
def frame(T, check=None):
    """check: a list to append (T, problems) to, on frames that are not mid-transition."""
    BOX.clear(); i = max(j for j, k in enumerate(LINES) if T >= SS[k] or j == 0); k = LINES[i]
    a = None
    if i > 0 and T < SS[k] + TR / 2: a, b, t0 = LINES[i - 1], k, SS[k]
    elif i + 1 < len(LINES) and T > SS[LINES[i + 1]] - TR / 2: a, b, t0 = k, LINES[i + 1], SS[LINES[i + 1]]
    if a is None: im = scene(k, T).convert("RGB")
    else:
        p = min(1, max(0, (T - (t0 - TR / 2)) / TR))
        A = scene(a, min(T, t0 - 1e-3)).convert("RGB"); Bm = scene(b, max(T, t0)).convert("RGB")
        im = transition(*TRANS[b], A, Bm, p); BOX.clear()
    bar7(im, T); caption7(im, T); chapter_card(im, T)
    if check is not None and a is None: check.append((T, k, problems(), dict(BOX)))
    return im

def save(i):
    p = f"{WK}/frames/f{i:05d}.png"
    if not os.path.exists(p): frame(i / FPS).save(p, compress_level=1)
def _check(i):
    out = []; frame(i / FPS, out); return out[0] if out else None

def voice_track():
    """Just the voice lines, back to back at their START times (no music, no effects): for judging timing only."""
    import soundfile as sf
    if USE_EST or not all(os.path.exists(f"{WK}/vo/{k}.wav") for k in LINES): return None
    SR = 44100; buf = np.zeros(int((TOTAL + 1) * SR), np.float32)
    for k in LINES:
        x, sr = sf.read(f"{WK}/vo/{k}.wav", dtype="float32")
        if x.ndim > 1: x = x.mean(1)
        if sr != SR: x = np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x).astype(np.float32)
        i = int(START[k] * SR); x = x[: len(buf) - i]; buf[i:i + len(x)] += x
    buf = buf[: int(TOTAL * SR)]; buf /= max(1.0, np.abs(buf).max() / 0.95)
    out = f"{SCRATCH}/voice_{VARIANT}.wav"; sf.write(out, buf, SR); return out

def timing_table():
    rows = [(f"breath {BREATH[k]:.2f}\n" if k in BREATH else "") + f"{k:4s} start {START[k]:6.2f}  voice {DUR[k]:5.2f}" + (f"  + hold {HOLD:.2f}" if k == "l8" else "") + (f"   (picture from {SS[k]:.2f}; caption held {POST9:.2f} after)" if k == "l9" else "") for k in LINES]
    return "\n".join(rows + [f"tail {TAIL:.2f}  ->  TOTAL {TOTAL:.2f} s ({int(round(TOTAL * FPS))} frames at {FPS} fps), voice {VOICE:.2f} s"])

if __name__ == "__main__":
    os.makedirs(SCRATCH, exist_ok=True)
    if "--still" in sys.argv:
        for t in [float(a) for a in sys.argv[sys.argv.index("--still") + 1:]]:
            out = []; im = frame(t, out); fn = f"{SCRATCH}/{VARIANT}_{t:05.2f}.png"; im.save(fn); print(fn, out[0][2] if out else "(transition)")
        sys.exit()
    if "--sheet" in sys.argv:          # one still per line, labelled with its time
        print(timing_table())
        picks = []
        for k in LINES:
            s, e = START[k], scene_end(k); m = {"l3": 0.62, "l5": 0.6, "l8": 0.75}.get(k, 0.7); picks.append((k, s + (e - s) * m))
        ims = []
        for k, t in picks:
            out = []; im = frame(t, out); ims.append(im); print(f"{k} @ {t:.2f}s:", (out[0][2] or "no problems") if out else "(transition)")
        w, h, g = 360, 640, 16; cols = 5; rows = (len(ims) + cols - 1) // cols
        S = Image.new("RGB", (cols * w + (cols + 1) * g, rows * (h + 60) + g), (235, 235, 238)); d = ImageDraw.Draw(S)
        for n, ((k, t), im) in enumerate(zip(picks, ims)):
            x = g + (n % cols) * (w + g); y = g + (n // cols) * (h + 60); S.paste(im.resize((w, h), Image.LANCZOS), (x, y))
            d.text((x + 6, y + h + 8), f"{VARIANT} {int(t // 60)}:{t % 60:05.2f}  {k}", font=PX(30), fill=INK)
        S.save(f"{SCRATCH}/sheet_{VARIANT}.jpg", quality=90); print(f"{SCRATCH}/sheet_{VARIANT}.jpg"); sys.exit()
    if "--check" in sys.argv:          # the overlap check over every 3rd frame of the whole video
        N = int(round(TOTAL * FPS))
        with Pool(4) as p: res = [r for r in p.map(_check, range(0, N, 3), chunksize=8) if r]
        per = {}
        for T, k, bad, box in res:
            e = per.setdefault(k, [0, 0, {}]); e[0] += 1
            if bad: e[1] += 1
            for b in bad: e[2][b] = e[2].get(b, []) + [round(T, 2)]
        for k in LINES:
            n, nb, d_ = per.get(k, [0, 0, {}]); print(f"{k}: {n} frames checked, {nb} with problems")
            for b, ts in d_.items(): print(f"    {b}: {len(ts)} frames, {ts[0]}..{ts[-1]} s")
        sys.exit()
    if "--render" in sys.argv:
        print(timing_table())
        os.makedirs(WK + "/frames", exist_ok=True)
        for f in os.listdir(WK + "/frames"): os.remove(WK + "/frames/" + f)
        N = int(round(TOTAL * FPS))
        with Pool(4) as p: p.map(save, range(N), chunksize=10)
        out = f"{SCRATCH}/preview_{VARIANT}.mp4"; wav = voice_track()
        aud = ["-i", wav, "-c:a", "aac", "-b:a", "160k"] if wav else []
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS), "-i", WK + "/frames/f%05d.png"] + aud + ["-c:v", "libx264", "-preset", "medium",
                        "-crf", "20", "-pix_fmt", "yuv420p"] + ([] if wav else ["-an"]) + ["-t", f"{TOTAL:.3f}", out], check=True)
        print(out, round(TOTAL, 2)); sys.exit()
    print(timing_table())
