"""v32 v4 (Harry's final notes on v3-A, 8 Dec 2026): no spoken "Reason one/two", new hook line with Mbappe crossed out, 3D from ~2 s,
Tifo-look goals page, footballers that run, no photo cards in the press/Bayern parts, a 3D chase ending that loops, chest-height push-in.
Copied from build3.py.
v42 v2 (Harry's 10 notes, 8 Dec 2026: early-Barca hook, Real Madrid Mbappe, rolling 10 -> 34, the No. 9 tactics board, press and Bayern photos, the Pichichi race). Copied from build.py.
v32: how Raphinha became Europe's top scorer, the explainer (copied from v31 build7.py, the LOCKED style; content changed).
Two versions: V32=A (white Tifo captions, curiosity hook) and V32=B (dark captions, "explained in 43 seconds", countdown clock).
Both run exactly 43.0 s.

  V32=A python3 build.py --still 1.0 5.2        # full-size stills to the scratch folder
  V32=A python3 build.py --sheet               # one still per line, labelled, + the overlap check
  V32=A python3 build.py --check               # the overlap check on every 3rd frame
  V32=A python3 build.py --render              # frames piped straight to a silent preview mp4 (no PNGs on disk)

Voice: .recordings/v32/<V>/vo/<line>.wav + durs.json + words.json (made by the scratch voice scripts vo32.py + prep32.py).
Photos (Wikimedia Commons, CC BY-SA 4.0, Bryan Berlin / WikiPortraits; Mbappe from v31) stay in .recordings, never in the repo.
"""
import json, math, os, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
REPO = os.path.abspath(os.path.join(HERE, "../../../.."))
sys.path.insert(0, os.path.join(REPO, "docs/marketing/videos/_shared"))
import kit
from fig3d import Cam, pitch, goal, KITS, ease, POSE_KEYS, draw_head, ball as draw_ball, rz, rx, ry, D
from poses import *

W, H = 1080, 1920
FPS = int(os.environ.get("V32_FPS", "30"))
VARIANT = os.environ.get("V32", "A")
WK = REPO + "/.recordings/v32/v4/" + VARIANT                 # vo/ (voice lines, durs.json) + words.json for this version
SCRATCH = os.environ.get("V32_SCRATCH", "/tmp/claude-0/-home-user/85a6ee5b-2dbc-5959-9ee1-2336d970dacf/scratchpad/v32v4")
PF = REPO + "/.recordings/fonts/"
PX = lambda s: ImageFont.truetype(PF + "Poppins-ExtraBold.ttf", s)
WHITE, DARK, GREEN, RED, YEL = (255, 255, 255), (8, 12, 18), (52, 208, 88), (232, 40, 56), (255, 214, 40)
INK = (12, 12, 14); LABEL_DARK = (10, 12, 16)
GX = 0.0
SAFE_T = int(H * 0.14)        # 268: app buttons above this
CAP_MAX = 1440

# ================================================================== THE SCRIPT + ONE TIMING TABLE
# "|" splits caption blocks, "/" splits the two lines of a block. Word counts match the voice's words.json.
TEXT = {
    "hA": "Not long ago, Raphinha scored / 10 goals a season. | So how is he now the leading / goalscorer in Europe?",
    "hB": "This is how Raphinha became / Europe's top scorer, | explained in 43 seconds.",
    "setup": "To start with, | he went from 10 goals a season, / to 34.",
    "r1a2": "Hansi Flick took him / off the left wing, | and made him a number nine.",
    "r1b": "Why? Now the defender / has to pick: | follow him, / or leave Lamine Yamal free.",
    "r1c": "Either way, / someone is open.",
    "r2a": "He starts the attack himself, / with his press. | Then he finishes it.",
    "r2b": "And he shoots a lot. | Over three shots a game.",
    "ex": "Against Bayern, he pressed / from the left, | then scored three. / Four, one.",
    "race": "And he's taking La Liga / by storm, | with one of the best players / in the world chasing him | for the Pichichi.",
    "nums": "It's Kylian Mbappé. | Raphinha has / 21 league goals. | Mbappé has 14.",
    "end2": "Barça found him / the right position. | Now, can Mbappé / catch him?",
}
EST = dict(hA=3.8, hB=3.9, setup=2.7, r1a2=3.4, r1b=3.4, r1c=1.4, r2a=3.5, r2b=1.8, ex=3.2, race=3.9, nums=4.0, end2=3.9)
LINES = ["hA" if VARIANT == "A" else "hB", "setup", "r1a2", "r1b", "r1c", "r2a", "r2b", "ex", "race", "nums", "end2"]
USE_EST = os.environ.get("V32_EST") == "1"
def _voice_file(name):
    for p in (WK + "/vo/" + name, WK + "/" + name):
        if not USE_EST and os.path.exists(p): return p
DUR = dict(EST)
if _voice_file("durs.json"): DUR.update({k: v for k, v in json.load(open(_voice_file("durs.json"))).items() if k in DUR})
VOICE = sum(DUR[k] for k in LINES)
# BREATH = a gap before the line (a card's gap: the card lands, then the voice); AFTER = the picture plays on after the line
BREATH = {"setup": 0.15, "r1a2": 0.35, "r1b": 0.2, "r1c": 0.15, "r2a": 0.35, "r2b": 0.15, "ex": 0.25, "race": 0.25, "nums": 0.1}
AFTER = {"setup": 0.3, "r1a2": 0.6, "r1c": 0.35, "r2a": 0.15, "r2b": 0.25, "ex": 0.35}
CARDS = {"r1a2": ("REASON 1", "THE NO. 9"), "r2a": ("REASON 2", "THE PRESS")}
PRE9 = 0.3
TOTAL, TAIL = 43.0, 0.3
# v4: the cards are silent now ("Reason one/two" cut from the voice). What is left goes to a short chest push-in hold after the
# numbers and to the held end frame (Raphinha in front, Mbappé chasing, the question on screen) before the loop.
REST = TOTAL - VOICE - sum(BREATH.values()) - sum(AFTER.values()) - PRE9 - TAIL
HOLD = 1.1; POST9 = REST - HOLD
if POST9 < 1.8: print(f"!! {VARIANT}: only {POST9:.2f} s for the held end frame", file=sys.stderr)
START = {}; SS = {}; t = 0.0
for k in LINES:
    if k in CARDS: SS[k] = t; t += BREATH.get(k, 0.0)
    else: t += BREATH.get(k, 0.0); SS[k] = t
    if k == "end2": t += PRE9
    START[k] = t; t += DUR[k] + AFTER.get(k, 0.0) + (HOLD if k == "nums" else 0.0)
T_TAIL = t + POST9
BEAT_LEN = 60 / 134.0
_BP = f"{SCRATCH}/beat_{VARIANT}.json"            # the bed's first beat, measured on the made bed (tools/beats.py)
BEAT_PHASE = json.load(open(_BP))["phase"] if os.path.exists(_BP) else 0.0
_NF = f"{SCRATCH}/nudge_{VARIANT}.json"
NUDGE = json.load(open(_NF)) if os.path.exists(_NF) and os.environ.get("V32_NONUDGE") != "1" else {}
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
# La Liga Mbappe: white (Madrid-ish colours, no crest). Our Barca-ish side: garnet shirt, blue shorts (no crest).
KITS["mbappe"] = dict(KITS["mbappe"], shirt=(244, 244, 246), shorts=(244, 244, 246), socks=(244, 244, 246), boots=(236, 186, 60))
KITS["raph"] = dict(look="mbappe", shirt=(160, 24, 62), shorts=(22, 48, 128), socks=(160, 24, 62), skin=(150, 102, 74), hair=(26, 20, 16), boots=(250, 220, 60))
KITS["yamal"] = dict(KITS["raph"], skin=(132, 90, 64), boots=(240, 240, 240))
KITS["opp"] = dict(shirt=(232, 234, 238), shorts=(34, 36, 44), socks=(232, 234, 238), skin=(214, 172, 140), hair=(80, 56, 30), boots=(20, 20, 20))
KITS["bayern"] = dict(shirt=(208, 22, 42), shorts=(208, 22, 42), socks=(208, 22, 42), skin=(226, 186, 156), hair=(110, 80, 40), boots=(20, 20, 20))
SHIRT_TXT = {"raph": ((255, 255, 255), "11"), "yamal": ((255, 255, 255), "19"), "mbappe": ((30, 40, 80), "9")}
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
    far = [cam.p(b[0])[2] > near for b in balls]
    for b, f in zip(balls, far):
        if f: draw_ball(im, cam, b[0], b[1])
    draw_men7(im, cam, men)
    for b, f in zip(balls, far):
        if not f: draw_ball(im, cam, b[0], b[1])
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
    if L < 1: return
    for i in range(n):
        s0 = i * (dash + gap) / L; s1 = min(1, (i * (dash + gap) + dash) / L)
        if s0 >= 1: break
        p0 = (a[0] + (b[0] - a[0]) * s0, a[1] + (b[1] - a[1]) * s0); p1 = (a[0] + (b[0] - a[0]) * s1, a[1] + (b[1] - a[1]) * s1)
        d.line([p0, p1], fill=DARK, width=w + 6); d.line([p0, p1], fill=col, width=w)

# ================================================================== real photos, icons, the bar
PHD = REPO + "/.recordings/v32/photos/"
def fade_bottom(L, frac=0.16):
    """The Raphinha photo is cut at the thighs: fade its bottom out so the cut never shows as a hard edge."""
    a = np.array(L.getchannel("A")).astype(np.float32); h = a.shape[0]; n = int(h * frac)
    a[h - n:] *= np.linspace(1, 0, n)[:, None] ** 1.3; o = L.copy(); o.putalpha(Image.fromarray(a.astype(np.uint8))); return o
CUTD = REPO + "/.recordings/v32/photos/v2cut/"
def _lc(name):
    """A BiRefNet cut-out, thin bits (a microphone, a ball edge) dropped, biggest piece kept."""
    from scipy import ndimage as nd
    L = Image.open(CUTD + name + ".png").convert("RGBA")
    a = L.getchannel("A").point(lambda v: 255 if v > 90 else 0).filter(ImageFilter.MinFilter(7)).filter(ImageFilter.MaxFilter(7))
    lab, n = nd.label(np.array(a) > 0)
    if n > 1:
        sz = nd.sum(np.ones_like(lab), lab, range(1, n + 1)); a = Image.fromarray(((lab == 1 + int(np.argmax(sz))) * 255).astype(np.uint8))
    L.putalpha(Image.fromarray(np.minimum(np.array(L.getchannel("A")), np.array(a.filter(ImageFilter.GaussianBlur(1.0))))))
    return trim(L)
RC = _lc("raph_sign_src"); RM = _lc("mb_rm")          # Raphinha at his 2022 Barca signing; Mbappe for Real Madrid at Camp Nou, 25 Oct 2026
CREDIT = {"raph": "Photo: Getty Images via theScore", "mb": "Photo via Sky Sports", "bay_three": "Photo via Yahoo Sports", "bay_arms": "Photo via Sports Illustrated",
          "bay_fcb": "Photo: FC Barcelona", "press_lead": "Getty Images via Barça Blaugranes", "press_run": "Photo via Barça Universal / Yahoo"}
def credit(im, t, x, y, anchor="l"):
    d = ImageDraw.Draw(im); f = PX(22); w = d.textlength(t, font=f); x = x - w if anchor == "r" else (x - w / 2 if anchor == "c" else x)
    d.text((x, y), t, font=f, fill=(226, 230, 236), stroke_width=3, stroke_fill=DARK); reg("fx:credit", (x, y, x + w, y + 28))
RCc, RMc = clean(RC), clean(RM)
RC_HEAD = RCc.crop((int(RCc.width * 0.25), 0, RCc.width, int(RCc.height * 0.55)))       # head and chest, for the bar icon
def man_icon(kind, at, h, yaw_cam=0.0, dist=3.2):
    J = striker(kind, at, 0, 0); p = J["pelvis"]; a = math.radians(yaw_cam)
    cam = Cam([p[0] + dist * math.sin(a), 0.9, p[2] + dist * math.cos(a)], [p[0], 0.75, p[2]], fov=46, W=600, H=600, cy=300)
    L = Image.new("RGBA", (600, 600), (0, 0, 0, 0)); draw_men7(L, cam, [(J, KITS[kind], kind)], text=False, boxes=False)
    a_ = np.array(L); g = (a_[..., 1] > 80) & (a_[..., 0] < 60) & (a_[..., 2] < 70); a_[g, 3] = 0; L = Image.fromarray(a_); L = L.crop(L.getbbox())
    return L.resize((int(h * L.width / L.height), h), Image.LANCZOS)
def r2_icon():   # the press: our man (garnet) chases the defender (white) who has the ball
    L = Image.new("RGBA", (220, 150), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.ellipse([130, 40, 190, 100], fill=(232, 234, 238), outline=DARK, width=5); d.ellipse([182, 92, 210, 120], fill=WHITE, outline=DARK, width=4)
    d.line([(30, 70), (112, 70)], fill=YEL, width=12); d.polygon([(124, 70), (100, 52), (100, 88)], fill=YEL)
    d.ellipse([6, 46, 54, 94], fill=KITS["raph"]["shirt"], outline=DARK, width=5)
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
_RH = outline(pad(sized(RC_HEAD, 96)), 5)              # every Raphinha chapter rides on the real Raphinha cut-out (skill section 3)
ICONS = {"slip": _RH, "r1": _RH, "r2": _RH,
         "mbappe": outline(pad(sized(RMc.crop((0, 0, RMc.width, int(RMc.height * 0.6))), 96)), 5)}
LOGO_NAME = "KNOWITBALL"
CHAP_K = [LINES[0], "r1a2", "r2a", "race"]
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
    Tb, reset = bar_state(T); named = True
    labs = ["10 → 34", "Reason 1", "Reason 2", "The race"]
    ics = [ICONS["slip"], ICONS["r1"], ICONS["r2"], ICONS["mbappe"]]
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
        f = PX(30 if on else 24); col = WHITE if on else (170, 178, 190)
        if "→" in lab:            # Poppins has no arrow glyph: draw it
            a_, b_ = [x.strip() for x in lab.split("→")]; sz = 30 if on else 24; aw = sz * 1.1
            wa, wb = d.textlength(a_, font=f), d.textlength(b_, font=f); w = wa + aw + wb + 12; x = (cx + nx) / 2 - w / 2
            d.text((x, Y + 48), a_, font=f, fill=col, stroke_width=4, stroke_fill=DARK); ay = Y + 48 + sz * 0.72; ax = x + wa + 6
            d.line([(ax, ay), (ax + aw - 8, ay)], fill=DARK, width=10); d.polygon([(ax + aw + 2, ay), (ax + aw - 12, ay - 10), (ax + aw - 12, ay + 10)], fill=DARK)
            d.line([(ax, ay), (ax + aw - 8, ay)], fill=col, width=5); d.polygon([(ax + aw - 1, ay), (ax + aw - 11, ay - 7), (ax + aw - 11, ay + 7)], fill=col)
            d.text((ax + aw + 6, Y + 48), b_, font=f, fill=col, stroke_width=4, stroke_fill=DARK)
        else:
            w = d.textlength(lab, font=f); d.text(((cx + nx) / 2 - w / 2, Y + 48), lab, font=f, fill=col, stroke_width=4, stroke_fill=DARK)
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
def card_window(k): return SS[k] - 0.1, START[k] + 0.3          # v4: silent card, gone 0.3 s into the line           # lands mid-transition, leaves just before the next word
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
CAPY = {"setup": 1330, "r2b": 1330, "ex": 1330, "r1a2": 1330, "race": 1330, "nums": 1330, "r1b": 1330, "r1c": 1330, "r2a": 1330}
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
    if k == "nums" and tt > DUR[k] + 0.15: return   # the push-in on Mbappe plays clean
    if card_at(T): return                             # a REASON card is up
    d = ImageDraw.Draw(im); dark = VARIANT == "B"; y0 = min(CAPY.get(k, CAP_Y), CAP_MAX + 4 - 100 * len(blk))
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
        if name == "cunha": _CUT[name] = fade_bottom(outline2(pad(sized(RCc, int(hh * 0.92)), 12)), 0.1)
        elif name in ("mbappe", "sil"): _CUT[name] = fade_bottom(outline2(pad(sized(RMc, int(hh * 0.74)), 12)), 0.12)
    return _CUT[name]
def real_pair(im, drop=1.0, slide=0.0, mb="none", fill=0.0, q=True, lift=0.0, mb_out=0.0, cslide=None):
    """The hook / tease / end layout: real Cunha, then the black Mbappé silhouette with a "?" (or the real Mbappé)."""
    cun = cut("cunha"); cx = 540 - 250 * (slide if cslide is None else cslide)
    y = -cun.height + (PL_TOP - 12 + cun.height) * drop - (PL_TOP + cun.height) * lift
    if drop < 1:
        for k in range(1, 4): im.alpha_composite(_fade(cun, 0.2 / k), (int(cx - cun.width / 2), int(y - k * 80)))
    if y + cun.height > 0:
        put(im, cun, cx - cun.width / 2, y, "fx:raph_photo")
        if drop >= 1 and lift <= 0: reg("head:raph_photo", (cx - cun.width * 0.05, y, cx + cun.width * 0.32, y + cun.height * 0.32)); credit(im, CREDIT["raph"], 40, FEET + 20)
    if mb == "none" or slide <= 0: return
    S = cut("sil"); R = cut("mbappe")
    mx = W + 10 - (W + 10 - (800 - S.width / 2)) * slide + (W + 40 - (800 - S.width / 2)) * mb_out; my = FEET - S.height + 12
    if mb in ("real", "sil"):
        put(im, R, mx, my, "fx:mbappe_photo"); reg("head:mbappe_photo", (mx + R.width * 0.22, my, mx + R.width * 0.72, my + R.height * 0.4))
        if slide >= 1 and mb_out <= 0: credit(im, CREDIT["mb"], W - 40, FEET + 20, "r")
        return
    put(im, S, mx, my, "body:mbappe_sil")
    if fill > 0:                 # the real Mbappé fills in from his feet up
        m = Image.new("L", R.size, 0); ImageDraw.Draw(m).rectangle([0, int(R.height * (1 - fill)), R.width, R.height], fill=255)
        m = m.filter(ImageFilter.GaussianBlur(18)); Rm = R.copy(); Rm.putalpha(Image.fromarray(np.minimum(np.array(R.getchannel("A")), np.array(m))))
        im.alpha_composite(Rm, (int(mx), int(my)))
    if q:
        qx, qy, qL = fit_q(S); im.alpha_composite(qL, (int(mx + qx), int(my + qy)))
        reg("label:?" if slide >= 1 else "fx:q", (mx + qx, my + qy, mx + qx + qL.width, my + qy + qL.height))   # while it slides in, it moves with the body

DROP0 = 0.35                 # how far in Cunha is on frame 0 (the loop tail ends on exactly this)
def S_hook(u):
    im = pitch_real(); k = LINES[0]
    drop = DROP0 + (1 - DROP0) * eout(u / 0.25)      # frame 0: Cunha already coming in from the top
    ts = wtime(k, "so") if k == "hA" else wtime(k, "explained")
    slide = eout((u - ts + 0.05) / 0.35) if u >= ts - 0.05 else 0.0
    real_pair(im, drop, slide, mb="real"); return im

def S_tease(u):          # l7: "And one of the best players in the world does it too." The silhouette comes back and fills in
    im = pitch_real(); slide = eout(u / 0.3)          # in and settled by 0.3 s, then held to the transition
    fill = 0.0                     # stays a clean black silhouette with the "?", as in the hook
    real_pair(im, 1.0, slide, mb="sil", fill=fill); return im

def S_end(u):            # l9 + the loop tail: both real, then they leave so the last frame is the first frame
    im = pitch_real(); q = sstep(0, 1, (u - DUR["end2"] - POST9) / TAIL) if TAIL > 0 else 0.0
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
# ---------------------------------------------------------------- setup: 10, 10, 34 balls into three nets
SMALL_BALL = None
def S_nets(u):
    global SMALL_BALL
    im = blank().convert("RGBA")
    if SMALL_BALL is None: SMALL_BALL = real_ball(20)
    B = SMALL_BALL; bw = B.width - 4
    t10 = wtime("setup", "10") - 0.1; t34 = wtime("setup", "34") - 0.15
    nets = [("2022/23", 10, t10, 0.05), ("2023/24", 10, t10 + 0.1, 0.05), ("2024/25", 34, t34 - 0.25, 0.015)]
    label(im, "Raphinha · goals per season", W / 2, 600, size=40, bg=(30, 36, 50), name="title")
    d = ImageDraw.Draw(im); NW, NH, Y0 = 290, 330, 730
    for j, (title, n, t0, step) in enumerate(nets):
        x0 = 60 + j * (NW + 40)
        for i in range(0, NW, 24): d.line([(x0 + i, Y0), (x0 + i + 9, Y0 + NH)], fill=(200, 205, 215), width=2)
        for i in range(0, NH, 24): d.line([(x0, Y0 + i), (x0 + NW, Y0 + i)], fill=(220, 220, 230), width=2)
        d.rectangle([x0 - 12, Y0 - 12, x0 + NW + 12, Y0], fill=WHITE); d.rectangle([x0 - 12, Y0, x0, Y0 + NH], fill=WHITE); d.rectangle([x0 + NW, Y0, x0 + NW + 12, Y0 + NH], fill=WHITE)
        cols = (NW - 8) // bw; shown = 0
        for i in range(n):
            ti = t0 + i * step
            if u < ti: break
            r_, c_ = divmod(i, cols); x = x0 + 6 + c_ * bw; y = Y0 + NH - B.height - r_ * (bw - 6) - (1 - eout((u - ti) / 0.2)) * 480
            im.alpha_composite(B, (int(x), int(y))); shown += 1
        f = PX(40); tw = d.textlength(title, font=f); d.text((x0 + NW / 2 - tw / 2, Y0 - 80), title, font=f, fill=WHITE, stroke_width=5, stroke_fill=DARK)
        reg("label:" + title, (x0 + NW / 2 - tw / 2, Y0 - 80, x0 + NW / 2 + tw / 2, Y0 - 24))
        num = str(shown); f = PX(110); tw = d.textlength(num, font=f)
        d.text((x0 + NW / 2 - tw / 2, Y0 + NH + 10), num, font=f, fill=GREEN if j == 2 else (200, 206, 220), stroke_width=8, stroke_fill=DARK)
        reg("label:num " + title, (x0 + NW / 2 - tw / 2, Y0 + NH + 34, x0 + NW / 2 + tw / 2, Y0 + NH + 134))
    return im

# ---------------------------------------------------------------- little 3D helpers for the middle
STAND = pose(Lk=6, Rk=6, Lf=3, Rf=3, aLab=8, aRab=8, aLe=-10, aRe=-10)
def man_at(x, z, yaw, t, speed):
    """A man at (x, z) facing yaw (degrees: 0 = +x, 90 = +z). speed 0..1 blends standing into the run cycle."""
    p = mix7(STAND, run_pose(t), min(1.0, max(0.0, speed))); return skeleton7(p, (x, z), yaw=yaw)
def yaw_of(dx, dz): return math.degrees(math.atan2(dz, dx))
def ground_line(d, cam, pts3, col=YEL, w=9, dotted_=True):
    q = [cam.p([x, 0.02, z])[:2] for x, z in pts3]
    for a, b in zip(q, q[1:]):
        if dotted_: dotted(d, a, b, col=col, w=w, dash=20, gap=14)
        else: d.line([a, b], fill=col, width=w)
def tag(im, cam, J, t, size=34, fg=WHITE, dy=40, name=None):
    p = cam.p([J["pelvis"][0], 0, J["pelvis"][2]]); label(im, t, p[0], p[1] + dy, size=size, fg=fg, name=name or ("tag " + t))
def head_xy(cam, J): return cam.p(J["head"])[:2]

# ---------------------------------------------------------------- Reason 1 (r1a + r1b): wide, drift inside, the defender has to pick
R1_A, R1_B = (-21.5, -5.0), (-15.5, -0.6)          # Raphinha: wide left, then into the middle
R1_Y = (-18.5, 4.6)                                 # Yamal: wide right
R1_D = (-12.0, -1.4)                                 # the defender
def r1_state(v):
    """v = seconds since the r1a picture started. Returns (raph pos, raph yaw, speed, drift progress 0..1)."""
    t_d = (START["r1a"] - SS["r1a"]) + wtime("r1a", "drifts") - 0.35
    if v < t_d:                                       # jogs up the left wing
        q = v / max(0.1, t_d); x = R1_A[0] + 1.5 * q; return (x, R1_A[1]), 0.0, 0.55, 0.0, v
    k = eout(min(1.0, (v - t_d) / 1.5)); x0 = R1_A[0] + 1.5
    x = x0 + (R1_B[0] - x0) * k; z = R1_A[1] + (R1_B[1] - R1_A[1]) * k
    return (x, z), yaw_of(R1_B[0] - x0, R1_B[1] - R1_A[1]) * (1 - sstep(0.85, 1, k)), 1.0 - 0.6 * sstep(0.8, 1.0, k), k, v
def r1_cam(): return Cam([-33.0, 5.0, -0.6], [-15.5, 0.0, -0.6], fov=56, cy=930)
def S_r1(T):
    v = T - SS["r1a"]; (x, z), yw, sp, k, _ = r1_state(v); cam = r1_cam()
    R = man_at(x, z, yw, v, sp)
    t_why = SS["r1b"] - SS["r1a"]; in_why = v >= t_why
    wv = v - (START["r1b"] - SS["r1a"])
    dz = R1_D[1]
    if in_why: dz = R1_D[1] + 1.4 * math.sin(max(0.0, wv) * 4.2) * sstep(0, 0.4, wv)     # he sways: him, or Yamal?
    Dd = man_at(R1_D[0], dz, 180, v, 0.25)
    Y = man_at(R1_Y[0] + 0.6 * min(v, 3) / 3, R1_Y[1], 0, v, 0.3)
    ball = (np.array([x + 0.45, 0.11, z + 0.1]), None)
    im = scene3d(cam, [(Dd, KITS["opp"], "def"), (Y, KITS["yamal"], "yamal"), (R, KITS["raph"], "raph")], [ball]); d = ImageDraw.Draw(im)
    if k > 0:
        x0 = R1_A[0] + 1.5; n = 12; path = []
        for i in range(n + 1):
            kk = k * i / n; path.append((x0 + (R1_B[0] - x0) * kk, R1_A[1] + (R1_B[1] - R1_A[1]) * kk))
        ground_line(d, cam, path)
    if not in_why:
        label(im, "HOW", 150, 610, size=54, bg=GREEN, fg=INK, name="how")
        label(im, "Starts wide, drifts inside", W / 2 + 80, 610, size=40, name="how2")
        tag(im, cam, R, "Raphinha", name="traph"); tag(im, cam, Y, "Yamal", name="tyamal")
    else:
        label(im, "WHY", 150, 610, size=54, bg=YEL, fg=INK, name="why")
        label(im, "2 v 1", W / 2 + 40, 610, size=48, name="why2")
        hd = head_xy(cam, Dd); hr = head_xy(cam, R); hy = head_xy(cam, Y)
        t_f = wtime("r1b", "follow") - 0.1; t_l = wtime("r1b", "leave") - 0.1
        if wv >= t_f: arrow(d, (hd[0] - 20, hd[1] - 40), (hr[0] + 30, hr[1] - 50), col=WHITE, w=9, head=26)
        if wv >= t_l: arrow(d, (hd[0] + 20, hd[1] - 40), (hy[0] - 30, hy[1] - 50), col=YEL, w=9, head=26)
        if wv >= -0.1: label(im, "?", hd[0], hd[1] - 95, size=70, fg=YEL, name="defq")
        tag(im, cam, R, "Raphinha", name="traph"); tag(im, cam, Y, "Yamal", fg=YEL, name="tyamal")
    illus(im, y=680); return im
def S_r1a(u): return S_r1(START["r1a"] + u)
def S_r1b(u): return S_r1(START["r1b"] + u)

# ---------------------------------------------------------------- r1c: either way, someone is open (Yamal scores)
def S_r1c(u):
    at = min(TC + 0.9, 0.35 + max(0.0, u) * 1.0)
    x0, z0 = -21.0, 4.0; tgt = (GX + 0.3, 0.6, -2.7)
    Yj = striker("yamal", at, x0, z0); b = ball_at("yamal", at, x0, z0, tgt, -1.2)
    tr = [ball_at("yamal", at - i * 0.025, x0, z0, tgt, -1.2) for i in range(10, -1, -1)] if TC < at < TC + 0.75 else None
    K = keeper_at(at, tgt[2], TC + 0.3)
    R = man_at(-14.5 + 0.8 * min(u, 1.5), -3.0, 20, u, 0.4); Dd = man_at(-12.8, -2.2 + 0.2 * min(u, 1), 200, u, 0.2)
    cam = Cam([-23.0, 2.7, 9.0], [-8.0, 0.6, 0.6], fov=56, cy=930)
    im = scene3d(cam, [(K, KITS["keeper"], "keeper"), (Dd, KITS["opp"], "def"), (R, KITS["raph"], "raph"), (Yj, KITS["yamal"], "yamal")], [(b, tr)])
    if at < TC + 0.1:
        p = cam.p([Yj["pelvis"][0], 0, Yj["pelvis"][2]]); label(im, "FREE", p[0], p[1] + 60, size=46, bg=YEL, fg=INK, name="free")
    t_in = (TC + 0.62 - 0.35)
    if u >= t_in: stamp(im, "GOAL", (u - t_in) * 1.2, W / 2 + 150, 640, size=78, bg=GREEN, rot=-4, name="goal")
    illus(im, y=740); return im

# ---------------------------------------------------------------- Reason 2: the press, then the finish
P_X0, P_Z0 = -20.0, 0.0                 # Raphinha's run (contact at about x = -12.2)
P_D = (-16.1, -0.65)                     # the defender with the ball, facing his own goal's way out
P_TGT = (GX + 0.3, 0.7, 2.6)
def press_at(u, k="r2a"):
    t_p = wtime(k, "press") + 0.15; t_t = wtime(k, "then"); t_f = wtime(k, "finishes") if k == "r2a" else t_t + 0.4
    if u < 0.4: return 0.0
    if u < t_p: return 0.62 * (u - 0.4) / max(0.1, t_p - 0.4)
    if u < t_t: return 0.62 + 0.2 * (u - t_p) / max(0.1, t_t - t_p)
    if u < t_f: return 0.82 + (TC - 0.82) * (u - t_t) / max(0.1, t_f - t_t)
    return min(TC + 0.9, TC + (u - t_f))
def S_r2a(u):
    u = max(0.0, u); at = press_at(u); WIN = 0.6
    R = striker("raph", at, P_X0, P_Z0)
    lost = sstep(WIN, WIN + 0.4, at)
    Dp = mix7(STAND, G_BRAKE, lost); Dp["pitch"] = -8 * lost
    Dd = skeleton7(Dp, (P_D[0] + 0.5 * lost, P_D[1] - 0.6 * lost), yaw=180 - 50 * lost)
    if at < WIN: b = np.array([P_D[0] - 0.55, 0.11, P_D[1] + 0.05]); tr = None
    else:
        b = ball_at("raph", at, P_X0, P_Z0, P_TGT, 1.4)
        tr = [ball_at("raph", at - i * 0.025, P_X0, P_Z0, P_TGT, 1.4) for i in range(10, -1, -1)] if TC < at < TC + 0.75 else None
    K = keeper_at(at, P_TGT[2], TC + 0.3)
    cam = Cam([-25.5, 3.0, 3.6], [-9.5, 0.5, -0.3], fov=54, cy=880)
    im = scene3d(cam, [(K, KITS["keeper"], "keeper"), (Dd, KITS["opp"], "def"), (R, KITS["raph"], "raph")], [(b, tr)]); d = ImageDraw.Draw(im)
    if 0.05 < at < WIN + 0.1:              # the press: a ring on the man with the ball, an arrow from Raphinha
        pd = cam.p([P_D[0], 0, P_D[1]]); d.ellipse([pd[0] - 90, pd[1] - 26, pd[0] + 90, pd[1] + 26], outline=YEL, width=7)
        pr = cam.p([R["pelvis"][0], 0, R["pelvis"][2]]); arrow(d, (pr[0] + 40, pr[1] - 10), (pd[0] - 70, pd[1] - 10), col=YEL, w=10, head=30)
        label(im, "PRESS", (pr[0] + pd[0]) / 2, min(pd[1] + 70, 1150), size=46, bg=YEL, fg=INK, name="press")
    if at >= WIN: stamp(im, "WINS IT", (at - WIN) * 2.5, 300, 640, size=60, bg=YEL, fg=INK, rot=-4, name="wins")
    if at >= TC + 0.62: stamp(im, "FINISHES IT", (at - TC - 0.62) * 2.0, W - 300, 760, size=56, bg=GREEN, rot=3, name="fin")
    illus(im, y=870); return im

# ---------------------------------------------------------------- r2b: he shoots a lot (a shot map, top-down)
SHOTS = [(-7, 14), (4, 11), (-12, 18), (9, 20), (1, 8), (-3, 24), (12, 13)]
def S_r2b(u):
    im = blank().convert("RGBA"); d = ImageDraw.Draw(im)
    S = 19; GY = 760; CX = W / 2
    def P(lat, dep): return (CX + lat * S, GY + dep * S)
    for i in range(10): d.rectangle([60, GY + i * 54 - 54, W - 60, GY + i * 54], fill=(44, 132, 62) if i % 2 else (50, 144, 68))
    Lc = (236, 244, 236); d.line([P(-26, 0), P(26, 0)], fill=Lc, width=5)
    for hw, dp in ((20.16, 16.5), (9.16, 5.5)): d.line([P(-hw, 0), P(-hw, dp), P(hw, dp), P(hw, 0)], fill=Lc, width=5)
    sp = P(0, 11); d.ellipse([sp[0] - 5, sp[1] - 5, sp[0] + 5, sp[1] + 5], fill=Lc)
    r = 9.15 * S; d.arc([sp[0] - r, sp[1] - r, sp[0] + r, sp[1] + r], 37, 143, fill=Lc, width=5)
    g0, g1 = P(-3.66, -1.6), P(3.66, 0); d.rectangle([g0, g1], outline=WHITE, width=7)
    t0 = wtime("r2b", "shoots") - 0.1
    for i, (lat, dep) in enumerate(SHOTS):
        ti = t0 + i * 0.17
        if u < ti: break
        k = eout((u - ti) / 0.22); a = np.array(P(lat, dep)); tg = np.array(P(((i * 37) % 7 - 3) * 0.9, 0.2)); e = a + (tg - a) * k
        d.line([tuple(a), tuple(e)], fill=DARK, width=12); d.line([tuple(a), tuple(e)], fill=YEL, width=6)
        d.ellipse([a[0] - 16, a[1] - 16, a[0] + 16, a[1] + 16], fill=KITS["raph"]["shirt"], outline=WHITE, width=4)
    label(im, "Raphinha's shots", W / 2, 600, size=44, name="title")
    label(im, "La Liga 2026/27 (illustration)", W / 2, 660, size=28, fg=(220, 226, 236), name="sub")
    t_s = wtime("r2b", "over") - 0.05
    if u >= t_s: stamp(im, "3+ SHOTS / GAME", u - t_s, W / 2, 1180, size=66, bg=YEL, fg=INK, rot=-3, name="shots")
    illus(im, y=700); return im

# ---------------------------------------------------------------- ex: Barcelona 4-1 Bayern: the press from the left, then three goals
def S_ex(u):
    u = max(0.0, u); t_then = wtime("ex", "then") - 0.1
    if u < t_then:
        q = eout(u / max(0.2, t_then)); A0, B0 = (-25.0, -10.0), (-19.6, -3.6)
        x, z = A0[0] + (B0[0] - A0[0]) * q, A0[1] + (B0[1] - A0[1]) * q
        R = man_at(x, z, yaw_of(B0[0] - A0[0], B0[1] - A0[1]), u, 1.0 - 0.5 * sstep(0.85, 1, q))
        Db = man_at(-18.2, -2.4, 200, u, 0.15 + 0.5 * sstep(0.7, 1, q))
        Db2 = man_at(-14.5, 4.0, 190, u, 0.2)
        ball = (np.array([-18.75, 0.11, -2.55]) if q < 0.92 else np.array([x + 0.5, 0.11, z + 0.3]), None)
        cam = Cam([-34.0, 5.5, -5.5], [-18.0, 0.0, -4.5], fov=54, cy=930)
        im = scene3d(cam, [(Db2, KITS["bayern"], "def2"), (Db, KITS["bayern"], "def"), (R, KITS["raph"], "raph")], [ball]); d = ImageDraw.Draw(im)
        ground_line(d, cam, [(A0[0] + (B0[0] - A0[0]) * q * i / 10, A0[1] + (B0[1] - A0[1]) * q * i / 10) for i in range(11)])
        tag(im, cam, R, "Raphinha", name="traph")
        if q > 0.5: label(im, "PRESS FROM THE LEFT", W / 2, 1150, size=44, bg=YEL, fg=INK, name="pressleft")
    else:
        v = u - t_then; cam = Cam([-13.5, 2.0, 0.0], [0.0, 1.0, 0.0], fov=44, cy=1010)
        shots = [((-11.5, -4.0), (GX + 0.3, 0.5, 2.8)), ((-10.0, 3.0), (GX + 0.3, 1.9, -2.9)), ((-12.5, 0.5), (GX + 0.3, 0.4, -2.6))]
        balls = []; scored = 0
        for i, ((sx, sz), tg) in enumerate(shots):
            ts = 0.05 + i * 0.36; w = v - ts
            if w < 0: continue
            k = min(1.0, w / 0.32); a = np.array([sx, 0.11, sz]); tgv = np.array(tg); mid = (a + tgv) / 2 + np.array([0, 0.6, 0])
            pt = (1 - k) ** 2 * a + 2 * (1 - k) * k * mid + k * k * tgv
            if k >= 1: scored += 1; pt = tgv + np.array([0.6, -min(tgv[1] - 0.11, (w - 0.32) * 5), 0])
            trl = [(1 - kk) ** 2 * a + 2 * (1 - kk) * kk * mid + kk * kk * tgv for kk in np.linspace(max(0, k - 0.3), k, 8)] if k < 1 else None
            if cam.p(pt)[2] < 4.5: continue          # v4: a ball this close to the lens is a big white blob with a line (0:25)
            if trl: trl = [q_ for q_ in trl if cam.p(q_)[2] >= 4.5] or None
            balls.append((pt, trl))
        side = 1 if scored % 2 else -1
        K = skeleton7(mix7(K_SET, K_DIVE_L if side > 0 else K_DIVE_R, sstep(0, 0.25, (v - 0.05) % 0.36)), (GX - 0.6, 0.0), yaw=180)
        R = man_at(-3.6, -2.7, 20, v, 0.0); Db = man_at(-2.8, 2.6, 160, v, 0.0)        # a beaten Bayern defender (red, no crest)
        im = scene3d(cam, [(K, KITS["keeper"], "keeper"), (Db, KITS["bayern"], "def"), (R, KITS["raph"], "raph")], balls); d = ImageDraw.Draw(im)
        t_4 = wtime("ex", "four") - 0.08 - t_then
        if scored and v < t_4: label(im, f"GOAL {scored}", W / 2, 770, size=56, bg=GREEN, fg=WHITE, name="count")
        t_4 = wtime("ex", "four") - 0.08 - t_then
        if v >= t_4: stamp(im, "HAT-TRICK / 4-1", v - t_4, W / 2, 770, size=70, bg=RED, rot=-3, name="hattrick")
    label(im, "Barcelona 4-1 Bayern", W / 2, 586, size=48, name="title")
    label(im, "Champions League · Oct 2024", W / 2, 644, size=30, fg=(220, 226, 236), name="sub")
    illus(im, y=690); return im

# ---------------------------------------------------------------- THE REVEAL: photo, then 3D with the La Liga goal bars, both celebrate
def _rev_line(): return max(1.0, wtime("reveal", "in") - 0.12)
def _reveal(u):
    """On "Kylian": a white flash and a ripple, the black "?" silhouette fills with the real Mbappé (feet up, fast), the "?" pops
    off, and a KYLIAN MBAPPÉ stamp slams in. Same layout and spot as the turn, so the cut from the turn is invisible."""
    im = pitch_real(); fill = eout(u / 0.2) if u > 0 else 0.0
    real_pair(im, 1.0, 1.0, mb="sil", fill=fill, q=False)
    S = cut("sil"); mx = 800 - S.width / 2; my = FEET - S.height + 12; ccx, ccy = mx + S.width / 2, my + S.height * 0.42
    if u < 0.3:
        qx, qy, qL = fit_q(S); k = max(0.0, u) / 0.3; a = 1 - k if u > 0 else 1.0
        if a > 0.02:
            L = qL.resize((int(qL.width * (1 + 0.6 * k)), int(qL.height * (1 + 0.6 * k))), Image.LANCZOS)
            if a < 1: L.putalpha(L.getchannel("A").point(lambda v: int(v * a)))
            im.alpha_composite(L, (int(mx + qx + qL.width / 2 - L.width / 2), int(my + qy + qL.height / 2 - L.height / 2 - 260 * eout(k))))
    if 0 <= u < 0.45:
        d = ImageDraw.Draw(im, "RGBA")
        for j in range(2):
            v = (u - 0.08 * j) / 0.37
            if 0 < v < 1: r = 60 + 620 * eout(v); d.ellipse([ccx - r, ccy - r, ccx + r, ccy + r], outline=(255, 255, 255, int(230 * (1 - v))), width=int(16 * (1 - v)) + 2)
    if 0 <= u < 0.22:
        fl = Image.new("RGBA", (W, H), (255, 255, 255, int(235 * (1 - u / 0.22) ** 1.5))); im.alpha_composite(fl)
    if u >= 0.1: stamp(im, "KYLIAN MBAPPÉ", u - 0.1, W / 2, 1300, size=78, bg=GREEN, rot=-3, name="revealname")
    return im
_RK = "nums"                              # v3: the line the 3D pair plays under
RX, RZ = -8.0, 1.05                       # the two men stand in front of the goal, facing the camera
R_UP = dict(pose(Lk=10, Rk=10, aLab=150, aRab=150, aLe=-10, aRe=-10), aLy=0.0, aRy=0.0)
def _tp(): return DUR[_RK] + 0.3 + NUDGE.get("punch", 0.0)          # the comedy push-in on Mbappé's deadpan face
def _rev3d(u):
    v = u - DUR[_RK]                                                    # >0: the voice is done, the celebrations
    jr = 0.0; pr = STAND; pm = STAND
    if v > 0:
        pr = mix7(STAND, R_UP, ease(v / 0.3)); jr = 0.18 * abs(math.sin(max(0, v - 0.2) * 5.5)) * sstep(0.2, 0.35, v)
        pm = mix7(STAND, M_FOLD, ease(v / 0.4)); pm["pitch"] = -6 * ease(v / 0.5)
    pr = dict(pr); pr["air"] = jr
    Rj = skeleton7(pr, (RX, -RZ), yaw=180); Mj = skeleton7(pm, (RX, RZ), yaw=180 + 25 * ease(max(0, v) / 0.5))
    e, l, fv, cy = np.array([RX - 7.0, 1.05, 0.0]), np.array([RX, 0.92, 0.0]), 46.0, 1000.0
    q = eout((u - _tp()) / 0.16) if u > _tp() else 0.0
    if q > 0:                                                                # PUNCH-IN on Mbappé's face (sound cue), then a slow creep
        Hh = (Mj["head"] + Mj["chest"]) / 2; creep = 0.2 * min(1, (u - _tp()) / 1.5)    # v4: stops at chest height, not the face
        e = e + (Hh + np.array([-3.0 + creep, 0.05, -0.1]) - e) * q; l = l + (Hh - l) * q; fv = fv + (40 - fv) * q; cy = cy + (780 - cy) * q
    cam = Cam(e, l, fov=fv, cy=cy)
    im = scene3d(cam, [(Rj, KITS["raph"], "raph"), (Mj, KITS["mbappe"], "mbappe")], [])
    if q == 0:                                                               # the goal bars
        d = ImageDraw.Draw(im); X0 = 330; MAXW = 560
        f = PX(30); d.text((W / 2 - d.textlength("La Liga goals, 2026/27", font=f) / 2, 552), "La Liga goals, 2026/27", font=f, fill=(220, 226, 236), stroke_width=4, stroke_fill=DARK)
        reg("label:lltitle", (W / 2 - 200, 552, W / 2 + 200, 596))
        for i, (nm, n, wd, col) in enumerate((("Raphinha", 21, "21", GREEN), ("Mbappé", 14, "14", (200, 206, 220)))):
            y = 640 + i * 84; tw = wtime(_RK, wd) - 0.1; k = eout((u - tw) / 0.45) if u >= tw else 0.0
            fN = PX(40); d.text((X0 - 20 - d.textlength(nm, font=fN), y - 26), nm, font=fN, fill=WHITE, stroke_width=5, stroke_fill=DARK)
            d.rounded_rectangle([X0, y - 26, X0 + MAXW, y + 26], radius=14, fill=(40, 46, 58))
            if k > 0.01:
                bw = MAXW * n / 21 * k; d.rounded_rectangle([X0, y - 26, X0 + max(30, bw), y + 26], radius=14, fill=col)
                ns = str(int(round(n * k))); d.text((X0 + max(30, bw) + 14, y - 30), ns, font=PX(46), fill=WHITE, stroke_width=5, stroke_fill=DARK)
            reg("label:bar " + nm, (X0 - 20 - d.textlength(nm, font=fN), y - 30, X0 + MAXW + 80, y + 30))
    illus(im, y=1440 - 34); return im
REV_TR = 0.4; REV = 0.0   # v2: the old reveal is not used   # the photo holds over "Kylian Mbappé", then a ball transition into the 3D
REV0 = NUDGE.get("reveal", 0.0)
def S_reveal(u):
    a0 = REV - REV_TR / 2
    if u < a0: return _reveal(u - REV0)
    if u < a0 + REV_TR:
        A = _reveal(min(u, a0 - 1e-3) - REV0).convert("RGB"); Bm = _rev3d(u).convert("RGB"); BOX.clear()
        return transition("ball", None, A, Bm, (u - a0) / REV_TR).convert("RGBA")
    return _rev3d(u)

# ================================================================== v2 SCENES (Harry's notes, 8 Dec 2026)
_V2 = {}
def v2cut(name, h, line=True, fb=0.0):
    key = (name, h, line, fb)
    if key not in _V2:
        L = sized(clean(_lc(name)), int(h))
        if fb: L = fade_bottom(L, fb)
        _V2[key] = outline2(pad(L, 12)) if line else pad(L, 12)
    return _V2[key]
def drop_cut(im, L, u, cx, top, name, d_in=0.22):
    """A cut-out that drops in fast with a small bounce."""
    if u <= 0: return
    k = eout(min(1.0, u / d_in)); y = top - (1 - k) * 260 + (8 * math.sin(math.pi * min(1, (u - d_in) / 0.14)) if u > d_in else 0)
    put(im, _fade(L, min(1.0, u / 0.08)), cx - L.width / 2, y, "fx:" + name)

# ---- note 3: setup. One big number rolls 10 -> 10 -> 34 over the photo of him (2022 signing, then the Bayern night).
def S_roll(u):
    im = pitch_real(); t10 = wtime("setup", "10") - 0.15; t34 = wtime("setup", "34") - 0.35
    d = ImageDraw.Draw(im, "RGBA"); d.rectangle([0, 0, W, H], fill=(6, 10, 18, 120))
    late = u >= t34
    P = v2cut("bay_arms", 640, fb=0.12) if late else cut("cunha")
    if late and u - t34 < 0.12: im.alpha_composite(Image.new("RGBA", (W, H), (255, 255, 255, int(200 * (1 - (u - t34) / 0.12)))))
    put(im, P, W / 2 - P.width / 2, FEET - P.height + 10 if late else PL_TOP + 10, "fx:rollphoto")
    credit(im, CREDIT["bay_arms"] if late else CREDIT["raph"], W - 40, FEET + 20, "r")
    if u < t10 - 0.05: season, num = "2022/23", 0
    elif u < t10 + 0.55: season, num = "2022/23", int(round(10 * eout((u - t10) / 0.4)))
    elif u < t34: season, num = "2023/24", 10
    else: season, num = "2024/25", 10 + int(round(24 * eout((u - t34) / 0.5)))
    bump = 1.0 + (0.18 * max(0, 1 - (u - t34 - 0.5) / 0.25) if late and u > t34 + 0.5 else 0)
    col = GREEN if num >= 34 else WHITE
    f = PX(int(300 * bump)); txt = str(num); bb = d.textbbox((0, 0), txt, font=f, stroke_width=14)
    y0 = 1000 - (bb[3] - bb[1]) / 2 - bb[1]; x0 = W / 2 - (bb[2] - bb[0]) / 2 - bb[0]
    d.text((x0, y0), txt, font=f, fill=col, stroke_width=14, stroke_fill=DARK); reg("label:bignum", (x0 + bb[0], y0 + bb[1], x0 + bb[2], y0 + bb[3]))
    label(im, "GOALS IN A SEASON", W / 2, 1170, size=46, bg=WHITE, fg=INK, name="gias")
    label(im, season, 860, 700, size=60, bg=GARNET2, fg=WHITE, name="season")
    return im
GARNET2 = (165, 22, 60)

# ---- note 4: the No. 9 move on a tactics board, top-down (attacking upward)
def board_v(im, x0, y0, x1, y1):
    d = ImageDraw.Draw(im); sx = (x1 - x0) / 68; sy = (y1 - y0) / 105
    def P(x, y): return (x0 + x * sx, y1 - y * sy)            # x across 0..68, y up the pitch 0..105
    for i in range(12): d.rectangle([x0, y0 + i * (y1 - y0) / 12, x1, y0 + (i + 1) * (y1 - y0) / 12], fill=(44, 132, 62) if i % 2 else (50, 144, 68))
    Lc = (236, 244, 236); wl = 4
    d.rectangle([x0, y0, x1, y1], outline=Lc, width=wl); d.line([P(0, 52.5), P(68, 52.5)], fill=Lc, width=wl)
    c = P(34, 52.5); r = 9.15 * sx; d.ellipse([c[0] - r, c[1] - r, c[0] + r, c[1] + r], outline=Lc, width=wl)
    for gy, sg in ((105, -1), (0, 1)):
        a = P(13.84, gy); b = P(54.16, gy + sg * 16.5); d.rectangle([min(a[0], b[0]), min(a[1], b[1]), max(a[0], b[0]), max(a[1], b[1])], outline=Lc, width=wl)
        a = P(24.84, gy); b = P(43.16, gy + sg * 5.5); d.rectangle([min(a[0], b[0]), min(a[1], b[1]), max(a[0], b[0]), max(a[1], b[1])], outline=Lc, width=wl)
    return P
def bdot(im, p, col, r=26, txt=None):
    d = ImageDraw.Draw(im); d.ellipse([p[0] - r - 4, p[1] - r - 4, p[0] + r + 4, p[1] + r + 4], fill=DARK); d.ellipse([p[0] - r, p[1] - r, p[0] + r, p[1] + r], fill=col, outline=WHITE, width=4)
    if txt: f = PX(26); w = d.textlength(txt, font=f); d.text((p[0] - w / 2, p[1] - 19), txt, font=f, fill=WHITE)
RW_PATH = [(8, 70), (14, 82), (26, 88), (34, 90)]            # left wing -> the No. 9 spot
def S_board(u):
    im = blank().convert("RGBA"); P = board_v(im, 120, 560, 960, 1700)
    t_go = wtime("r1a2", "off") - 0.1; t_nine = wtime("r1a2", "number") - 0.1
    k = sstep(t_go, t_nine + 0.2, u)
    for x, y, n in ((34, 4, "1"), (8, 28, "3"), (24, 22, "5"), (44, 22, "4"), (60, 28, "2"), (24, 50, "8"), (34, 42, "6"), (44, 50, "10"), (60, 72, "19")):
        bdot(im, P(x, y), GARNET2, 24, n)
    old9 = P(34, 90); 
    if k < 1: bdot(im, (old9[0], old9[1] - 60 * k), (110, 40, 60), 24); 
    seg = len(RW_PATH) - 1; q = k * seg; i = min(seg - 1, int(q)); f = q - i
    a, b = RW_PATH[i], RW_PATH[i + 1]; cur = (a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f)
    d = ImageDraw.Draw(im)
    if k > 0:
        pts = [P(*RW_PATH[j]) for j in range(i + 1)] + [P(*cur)]
        for p0, p1 in zip(pts, pts[1:]): dotted(d, p0, p1, col=YEL, w=10)
    pc = P(*cur); hd = ICONS["r1"]; bdot(im, pc, GARNET2, 30, "11")
    im.alpha_composite(hd, (int(pc[0] - hd.width / 2), int(pc[1] - hd.height - 34)))
    if k < 0.15: label(im, "LEFT WING", P(8, 70)[0] + 120, P(8, 70)[1] + 70, size=36, bg=WHITE, fg=INK, name="lw")
    if k >= 1: stamp(im, "No. 9", (u - t_nine - 0.2) * 1.3, pc[0] + 190, pc[1] + 10, size=66, bg=YEL, fg=INK, rot=-4, name="nine")
    label(im, "Barcelona 2026/27 · Flick", W / 2, 1745, size=30, fg=(220, 226, 236), name="bsub")
    return im
def S_r1b(u):          # the 3D, him already inside as the No. 9: the defender has to pick
    v = u + 3.0; wv = u - (START["r1b"] - SS["r1b"]) + (START["r1b"] - SS["r1b"]) ; wv = u; cam = r1_cam()
    x, z = R1_B; R = man_at(x, z, 0, v, 0.15)
    dz = R1_D[1] + 1.4 * math.sin(max(0.0, wv) * 4.2) * sstep(0, 0.4, wv)
    Dd = man_at(R1_D[0], dz, 180, v, 0.25); Y = man_at(R1_Y[0] + 0.6, R1_Y[1], 0, v, 0.3)
    ball = (np.array([x + 0.45, 0.11, z + 0.1]), None)
    im = scene3d(cam, [(Dd, KITS["opp"], "def"), (Y, KITS["yamal"], "yamal"), (R, KITS["raph"], "raph")], [ball]); d = ImageDraw.Draw(im)
    label(im, "WHY", 150, 610, size=54, bg=YEL, fg=INK, name="why"); label(im, "2 v 1", W / 2 + 40, 610, size=48, name="why2")
    hd = head_xy(cam, Dd); hr = head_xy(cam, R); hy = head_xy(cam, Y)
    if wv >= wtime("r1b", "follow") - 0.1: arrow(d, (hd[0] - 20, hd[1] - 40), (hr[0] + 30, hr[1] - 50), col=WHITE, w=9, head=26)
    if wv >= wtime("r1b", "leave") - 0.1: arrow(d, (hd[0] + 20, hd[1] - 40), (hy[0] - 30, hy[1] - 50), col=YEL, w=9, head=26)
    label(im, "?", hd[0], hd[1] - 95, size=70, fg=YEL, name="defq")
    tag(im, cam, R, "Raphinha · No. 9", name="traph"); tag(im, cam, Y, "Yamal", fg=YEL, name="tyamal")
    illus(im, y=680); return im

# ---- note 7: the press, in real life (photos), over the 3D press
def S_r2a2(u):
    im = S_r2a(u); t0 = wtime("r2a", "with") - 0.15; t1 = wtime("r2a", "then") - 0.05
    if t0 <= u < t1:
        v = u - t0; d = ImageDraw.Draw(im, "RGBA"); d.rectangle([0, 0, W, H], fill=(6, 10, 18, int(170 * min(1, v / 0.12))))
        A = v2cut("press_lead", 560, fb=0.08); B = v2cut("press_run", 600, fb=0.06)
        drop_cut(im, A, v, 330, 640, "presslead"); drop_cut(im, B, v - 0.3, 800, 600, "pressrun")
        if v > 0.05: credit(im, CREDIT["press_lead"], 40, 1200)
        if v > 0.35: credit(im, CREDIT["press_run"], W - 40, 1200, "r")
        if v > 0.25: stamp(im, "HE LEADS THE PRESS", v - 0.25, W / 2, 590, size=54, bg=YEL, fg=INK, rot=-3, name="leads")
    return im

# ---- note 8: the Bayern hat-trick, real celebration cut-outs, one per goal
def S_ex2(u):
    u = max(0.0, u); t_then = wtime("ex", "then") - 0.1
    if u < t_then: return S_ex(u)
    v = u - t_then; im = pitch_real(); d = ImageDraw.Draw(im, "RGBA"); d.rectangle([0, 0, W, H], fill=(6, 10, 18, 110))
    spots = [("bay_three", 700, 540, 640), ("bay_arms", 470, 540, 760), ("bay_three", 700, 540, 640)]
    i = max(j for j in range(3) if v >= 0.02 + j * 0.36 or j == 0); nm, h, cx, top = spots[i]
    drop_cut(im, v2cut(nm, h, fb=0.1), v - 0.02 - i * 0.36 if i < 2 else 1.0, cx, top, nm)
    credit(im, CREDIT[nm], 40, 1200)
    n = sum(1 for i in range(3) if v >= 0.02 + i * 0.36)
    t_4 = wtime("ex", "four") - 0.08 - t_then
    if v < t_4: label(im, f"GOAL {n}", W / 2, 1060, size=60, bg=GREEN, fg=WHITE, name="count")
    else: stamp(im, "HAT-TRICK / 4-1", v - t_4, W / 2, 1050, size=70, bg=RED, rot=-3, name="hattrick")
    label(im, "Barcelona 4-1 Bayern", W / 2, 586, size=48, name="title")
    label(im, "Champions League · Oct 2024", W / 2, 644, size=30, fg=(220, 226, 236), name="sub")
    return im

# ---- note 9: the Pichichi race, game by game (ESPN scorers, own goals out)
RACE = json.load(open(REPO + "/.recordings/v32/v2/race.json"))["series_by_team_game"]
Y0R = 650
RACE_P = [("Raphinha", "Raphinha", "83"), ("Mbappé", "Kylian Mbappé", "86"), ("Zabiri", "Yassir Zabiri", "87"), ("Yamal", "Lamine Yamal", "83"), ("Budimir", "Ante Budimir", "97")]
def race_val(key, g):
    s = RACE[key]; g = max(0.0, min(16.0, g))
    if g <= 1: return s[0] * g
    i = int(g) - 1; f = g - int(g); a = s[min(i, len(s) - 1)]; b = s[min(i + 1, len(s) - 1)]
    return a + (b - a) * f
_BD = {}
def badge(i, h):
    if (i, h) not in _BD: _BD[(i, h)] = sized(trim(Image.open(CUTD + f"badge_{i}.png").convert("RGBA")), h)
    return _BD[(i, h)]
def race_board(im, g, hi=None):
    """The list-post look: a dark panel, rows with rank, badge, name, goals; rows slide when the order changes."""
    X0, X1, Y0, RH = 70, 1010, 650, 96
    d = ImageDraw.Draw(im, "RGBA"); d.rounded_rectangle([X0 - 10, Y0 - 120, X1 + 10, Y0 + 5 * RH + 70], radius=26, fill=(8, 12, 20, 235))
    gi = max(1, min(16, int(math.ceil(g - 1e-6)))) if g > 0 else 1
    f = PX(40); tx = "LA LIGA TOP SCORERS"; d.text((X0 + 26, Y0 - 100), tx, font=f, fill=WHITE)
    fg_ = PX(34); gt = f"GAME {gi}"; w = d.textlength(gt, font=fg_); d.rounded_rectangle([X1 - 40 - w, Y0 - 104, X1 - 10, Y0 - 44], radius=14, fill=GREEN); d.text((X1 - 25 - w, Y0 - 100), gt, font=fg_, fill=INK)
    reg("label:racehead", (X0, Y0 - 110, X1, Y0 - 40))
    vals = [(race_val(k, g), -j) for j, (_, k, _) in enumerate(RACE_P)]
    # smooth rank: position eases toward the sorted order of the values at whole games
    order = sorted(range(5), key=lambda j: (-race_val(RACE_P[j][1], math.floor(g)), j)); order2 = sorted(range(5), key=lambda j: (-race_val(RACE_P[j][1], math.floor(g) + 1), j))
    fr = sstep(0, 1, g - math.floor(g))
    for j, (nm, key, bid) in enumerate(RACE_P):
        r = order.index(j) * (1 - fr) + order2.index(j) * fr; y = Y0 + r * RH
        X0 = 70 + (40 * math.sin(math.pi * fr) if order2.index(j) < order.index(j) else 0)
        on = nm == hi or (hi is None and nm in ("Raphinha", "Mbappé"))
        bg = (40, 46, 60) if not on else ((22, 60, 36) if nm == "Raphinha" else (60, 60, 72))
        d.rounded_rectangle([X0, y + 8, X1, y + RH - 8], radius=18, fill=bg)
        d.text((X0 + 22, y + 22), str(int(round(r)) + 1), font=PX(44), fill=(170, 178, 190))
        B = badge(bid, 64); im.alpha_composite(B, (int(X0 + 90 - B.width / 2 + 40), int(y + RH / 2 - B.height / 2)))
        d.text((X0 + 190, y + 20), nm, font=PX(50), fill=WHITE)
        n = int(math.floor(race_val(key, g) + 1e-6)); ns = str(n); w = d.textlength(ns, font=PX(60))
        d.text((X1 - 40 - w, y + 12), ns, font=PX(60), fill=GREEN if nm == "Raphinha" else WHITE)
    reg("label:race", (X0, Y0, X1, Y0 + 5 * RH))
def race_g(T):
    a = SS["race"]; b = START["race"] + DUR["race"] - 0.3
    k = sstep(0, 1, (T - a) / max(0.5, b - a)) ** 0.85; return 1 + 15 * k
def S_race(u):
    im = blank().convert("RGBA"); T = START["race"] + u; race_board(im, race_g(T))
    label(im, "ESPN match data · own goals not counted", W / 2, Y0R + 5 * 96 + 36, size=24, fg=(200, 206, 220), name="src")
    return im
def S_nums(u):
    """The race at game 16, the two numbers, then the push-in all the way onto Mbappe's face (note 2)."""
    tp = DUR["nums"] + 0.15; im = blank().convert("RGBA")
    if u < tp:
        hi = "Mbappé" if u >= wtime("nums", "mbappé", 1) - 0.1 else ("Raphinha" if u >= wtime("nums", "raphinha") - 0.1 else "Mbappé")
        race_board(im, 16.0, hi=hi)
        label(im, "ESPN match data · own goals not counted", W / 2, Y0R + 5 * 96 + 36, size=24, fg=(200, 206, 220), name="src")
        return im
    q = eout((u - tp) / 0.45); creep = 0.06 * max(0, u - tp - 0.45)
    im = pitch_real(); R_ = v2cut("mb_rm", 1000, fb=0.0); z = 1.0 + 1.9 * q + creep
    L = R_.resize((int(R_.width * z), int(R_.height * z)), Image.LANCZOS)
    fx, fy = 0.5, 0.2                                  # his face, as fractions of the cut-out
    cx = W / 2 - (L.width * fx - L.width / 2) * q; cy = 1000 + (H * 0.42 - (1000 - L.height / 2 + L.height * fy)) * q
    im.alpha_composite(L, (int(cx - L.width / 2), int(cy - L.height / 2)))
    credit(im, CREDIT["mb"], W - 40, 1500, "r"); return im

# ================================================================== v3 (Harry's notes on v2-A, 8 Dec 2026)
# ---- note 1: the hook two-shot. Both real cut-outs the same height, side by side, nothing cropped, nothing over each other.
HOOK_H = None
def _hook_h():
    global HOOK_H
    if HOOK_H is None:
        ar_r = RCc.width / RCc.height; ar_m = RMc.width / RMc.height
        HOOK_H = int(min(560, 470 / ar_r, 470 / ar_m))
    return HOOK_H
def cut(name):
    if name not in _CUT:
        h = _hook_h()
        if name == "cunha": _CUT[name] = fade_bottom(outline2(pad(sized(RCc, h), 12)), 0.1)
        elif name in ("mbappe", "sil"): _CUT[name] = fade_bottom(outline2(pad(sized(RMc, h), 12)), 0.1)
    return _CUT[name]
LX, RXP = 280, 800             # the two halves' centres
def real_pair(im, drop=1.0, slide=0.0, mb="none", fill=0.0, q=True, lift=0.0, mb_out=0.0, cslide=None):
    cun = cut("cunha"); s_ = slide if cslide is None else cslide; cx = 540 + (LX - 540) * s_
    top = FEET - cun.height + 8
    y = -cun.height + (top + cun.height) * drop - (top + cun.height) * lift
    if drop < 1:
        for k in range(1, 4): im.alpha_composite(_fade(cun, 0.2 / k), (int(cx - cun.width / 2), int(y - k * 80)))
    if y + cun.height > 0:
        put(im, cun, cx - cun.width / 2, y, "fx:raph_photo")
        if drop >= 1 and lift <= 0: credit(im, CREDIT["raph"], 40, FEET + 20)
    if mb == "none" or slide <= 0: return
    R = cut("mbappe"); tx = RXP - R.width / 2
    mx = W + 10 - (W + 10 - tx) * slide + (W + 40 - tx) * mb_out; my = FEET - R.height + 8
    put(im, R, mx, my, "fx:mbappe_photo")
    if slide >= 1 and mb_out <= 0: credit(im, CREDIT["mb"], W - 40, FEET + 20, "r")

# ---- note 2: the goals graphic. Three season cards side by side fill up; the 34 bursts out past its frame.
SEASONS = [("2022/23", 10), ("2023/24", 10), ("2024/25", 34)]
def S_cards(u):
    im = blank().convert("RGBA"); d = ImageDraw.Draw(im, "RGBA")
    t10 = wtime("setup", "10") - 0.15; t34 = wtime("setup", "34") - 0.35
    starts = [t10, t10 + 0.3, t34]; durs = [0.45, 0.35, 0.55]
    CW, CT, CB, PPG = 290, 850, 1200, 12.0          # card width, card top/bottom, pixels per goal
    label(im, "RAPHINHA · GOALS IN A SEASON", W / 2, 600, size=44, name="gtitle")
    label(im, "All competitions", W / 2, 656, size=28, fg=(220, 226, 236), name="gsub")
    burst = None
    for i, (season, n) in enumerate(SEASONS):
        cx = 205 + i * 335; x0, x1 = cx - CW / 2, cx + CW / 2
        k = eout((u - starts[i]) / durs[i]) if u > starts[i] else 0.0
        hot = i == 2 and k > 0
        d.rounded_rectangle([x0, CT, x1, CB], radius=26, fill=(22, 28, 40, 255), outline=(GREEN if hot else (70, 78, 96)), width=6)
        f = PX(36); w = d.textlength(season, font=f); d.text((cx - w / 2, CB - 64), season, font=f, fill=(200, 206, 220))
        top_ = CB - 80 - n * PPG * k
        if k > 0:
            col = GREEN if i == 2 else (120, 128, 148)
            d.rounded_rectangle([x0 + 22, top_, x1 - 22, CB - 80], radius=16, fill=col)
            num = str(int(round(n * k))); fN = PX(110 if i == 2 else 90); bb = d.textbbox((0, 0), num, font=fN, stroke_width=8)
            ny = (min(top_ - 18, CB - 200) - (bb[3] - bb[1]) - bb[1]) if i < 2 else max(top_ + 16 - bb[1], CT - 60 if False else top_ + 16 - bb[1])
            d.text((cx - (bb[2] - bb[0]) / 2 - bb[0], ny), num, font=fN, fill=WHITE, stroke_width=8, stroke_fill=DARK)
            reg(f"label:gnum{i}", (cx - (bb[2] - bb[0]) / 2, ny + bb[1], cx + (bb[2] - bb[0]) / 2, ny + bb[3]))
            if i == 2 and top_ < CT: burst = (cx, CT, u - (starts[2] + durs[2] * (1 - (1 - (CB - 80 - CT) / (n * PPG)) ** (1 / 3))))
    if burst:                                         # the frame breaks: a white flash and shards where the bar goes through
        cx, y, v = burst
        if 0 <= v < 0.35:
            a = 1 - v / 0.35
            for j in range(9):
                ang = math.radians(-160 + j * 17.5); r0 = 30 + 260 * eout(v / 0.35)
                d.line([(cx + math.cos(ang) * r0 * 0.5, y + math.sin(ang) * r0 * 0.5), (cx + math.cos(ang) * r0, y + math.sin(ang) * r0)], fill=(255, 255, 255, int(255 * a)), width=8)
            if v < 0.1: im.alpha_composite(Image.new("RGBA", (W, H), (255, 255, 255, int(150 * (1 - v / 0.1)))))
    return im

# ---- note 3: a chalk board on a green slate; the board itself tilts back into the 3D pitch.
SLATE = (20, 46, 34); CHALK = (230, 236, 226); GOLD = (233, 180, 76); CREAM = (238, 228, 206); BLUEP = (60, 120, 220); GARN = (150, 28, 62)
XC, BS = -26.25, 11.0                                 # board centre (metres up the pitch) and pixels per metre on the flat board
BCY = 930
PPM, TXMAX, TXMIN, TZ = 16, 14.0, -160.0, 70.0         # the board texture: 16 px per metre
RT = [(-24.0, -27.0), (-21.0, -17.0), (-18.0, -7.5), (-15.5, -0.6)]   # left wing -> No. 9 (the 3D Raphinha stands at the end)
B_CREAM = [(-20.0, 22.0, "19"), (-33.0, -10.0, "8"), (-36.0, 5.0, "6"), (-31.0, 15.0, "10")]
B_BLUE = [(-12.0, -1.4), (-12.0, 9.0), (-13.0, -14.0), (-14.0, 22.0)]
def bxy(x, z): return (540 + z * BS, BCY - (x - XC) * BS)          # world -> the flat board on screen
def _tx(x, z): return ((z + TZ) * PPM, (TXMAX - x) * PPM)
def _rnd(seed):
    rng = np.random.default_rng(seed); return rng
_TEX = {}
def board_tex(kind, route=1.0):
    """kind 'slate': the chalk board (lines, dots, the route). 'grass': the 3D pitch's own stripes and lines, for the cross-fade."""
    key = (kind, round(route, 3))
    if key in _TEX: return _TEX[key]
    tw, th = int(2 * TZ * PPM), int((TXMAX - TXMIN) * PPM)
    if kind == "slate":
        rng = _rnd(4); a = np.zeros((th, tw, 3), np.float32) + np.array(SLATE, np.float32)
        n = rng.standard_normal((th // 4, tw // 4)).astype(np.float32); n = np.array(Image.fromarray(((n * 20) + 128).clip(0, 255).astype(np.uint8)).resize((tw, th), Image.BILINEAR)).astype(np.float32) - 128
        a += n[..., None] * 0.35
        T = Image.fromarray(a.clip(0, 255).astype(np.uint8)); d = ImageDraw.Draw(T); lw = 4 * PPM // 10 + 2; col = CHALK
        def L(p, q): d.line([_tx(*p), _tx(*q)], fill=col, width=lw)
        for p, q in (((0, -34), (0, 34)), ((-52.5, -34), (-52.5, 34)), ((0, -34), (-52.5, -34)), ((0, 34), (-52.5, 34))): L(p, q)
        for dx, hz in ((16.5, 20.16), (5.5, 9.16)): L((0, -hz), (-dx, -hz)); L((-dx, -hz), (-dx, hz)); L((-dx, hz), (0, hz))
        c = _tx(-52.5, 0); r = 9.15 * PPM; d.arc([c[0] - r, c[1] - r, c[0] + r, c[1] + r], 180, 360, fill=col, width=lw)
        c = _tx(-11, 0); d.arc([c[0] - r, c[1] - r, c[0] + r, c[1] + r], 37 + 90, 143 + 90, fill=col, width=lw)
        d.ellipse([c[0] - 6, c[1] - 6, c[0] + 6, c[1] + 6], fill=col)
        g0, g1 = _tx(0, -3.66), _tx(-0.0, 3.66); d.rectangle([g0[0], g0[1] - 1.6 * PPM, g1[0], g1[1]], outline=col, width=lw)
        fr = PPM * 1.5
        for x, z, t in B_CREAM:
            p = _tx(x, z); d.ellipse([p[0] - fr, p[1] - fr, p[0] + fr, p[1] + fr], fill=CREAM)
        for x, z in B_BLUE:
            p = _tx(x, z); d.ellipse([p[0] - fr, p[1] - fr, p[0] + fr, p[1] + fr], fill=BLUEP)
        fa = ImageFont.truetype(REPO + "/.recordings/fonts/Poppins-ExtraBold.ttf", int(2.3 * PPM))
        p = _tx(-24.0, -27.0); d.text((p[0], p[1] + 3.2 * PPM), "LEFT WING", font=fa, fill=CHALK, anchor="mm")
        if route > 0:
            pts = [_tx(*q) for q in RT]; seg = len(pts) - 1; qv = route * seg; i = min(seg - 1, int(qv)); f = qv - i
            path = pts[:i + 1] + [(pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f)]
            d.line(path, fill=GOLD, width=int(0.75 * PPM), joint="curve")
            if route >= 1:
                e = pts[-1]; r9 = 2.6 * PPM; d.ellipse([e[0] - r9, e[1] - r9, e[0] + r9, e[1] + r9], outline=GARN, width=int(0.6 * PPM))
                d.text((e[0] + 6.8 * PPM, e[1] + 3.0 * PPM), "No.9", font=ImageFont.truetype(REPO + "/.recordings/fonts/Poppins-ExtraBold.ttf", int(2.8 * PPM)), fill=GOLD, anchor="mm")
            pe = path[-1]; d.ellipse([pe[0] - 2 * PPM, pe[1] - 2 * PPM, pe[0] + 2 * PPM, pe[1] + 2 * PPM], fill=GARN, outline=CHALK, width=4)
    else:
        a = np.zeros((th, tw, 3), np.uint8); xs = TXMAX - (np.arange(th) + 0.5) / PPM
        stripe = (np.floor(xs / 5).astype(int) % 2 == 0)
        a[:] = np.where(stripe[:, None, None], np.array((50, 144, 68), np.uint8), np.array((44, 132, 62), np.uint8))
        T = Image.fromarray(a); d = ImageDraw.Draw(T); lw = 3; col = (236, 244, 236)
        def L(p, q): d.line([_tx(*p), _tx(*q)], fill=col, width=lw)
        L((0, -45), (0, 45))
        for dx, hz in ((16.5, 20.16), (5.5, 9.16)): L((0, -hz), (-dx, -hz)); L((-dx, -hz), (-dx, hz)); L((-dx, hz), (0, hz))
        c = _tx(-11, 0); r = 9.15 * PPM; d.arc([c[0] - r, c[1] - r, c[0] + r, c[1] + r], 37 + 90, 143 + 90, fill=col, width=lw)
    _TEX[key] = np.asarray(T).astype(np.float32); return _TEX[key]
def top_cam():
    foc = 540 / math.tan(math.radians(40) / 2); h0 = foc / BS
    return dict(e=np.array([XC - 1e-3, h0, 0.0]), l=np.array([XC, 0.0, 0.0]), fov=40.0, cy=float(BCY))
def warp(tex, e, l, fov, cy, step=1):
    """Every screen pixel's ray hits the ground (y = 0); read the texture there. Returns rgb (H, W, 3) and a 'ground' mask."""
    from scipy.ndimage import map_coordinates
    f = l - e; f = f / np.linalg.norm(f); r = np.cross(f, [0, 1, 0]); r = r / np.linalg.norm(r); up = np.cross(r, f)
    foc = (W / 2) / math.tan(math.radians(fov) / 2)
    ys, xs = np.mgrid[0:H:step, 0:W:step].astype(np.float32)
    dirs = f[None, None, :] * foc + r[None, None, :] * (xs - W / 2)[..., None] - up[None, None, :] * (ys - cy)[..., None]
    dy = dirs[..., 1]; ok = dy < -1e-6; t = np.where(ok, -e[1] / np.where(ok, dy, -1), 0)
    X = e[0] + t * dirs[..., 0]; Z = e[2] + t * dirs[..., 2]
    ci = (Z + TZ) * PPM; ri = (TXMAX - X) * PPM
    ok &= (ri >= 0) & (ri < tex.shape[0] - 1) & (ci >= 0) & (ci < tex.shape[1] - 1)
    out = np.stack([map_coordinates(tex[..., c], [ri, ci], order=1, mode="nearest") for c in range(3)], -1)
    return out, ok
_FLAT = {}
def board_flat(route):
    key = round(route, 2)
    if key not in _FLAT:
        c = top_cam(); rgb, ok = warp(board_tex("slate", route), c["e"], c["l"], c["fov"], c["cy"])
        _FLAT[key] = Image.fromarray(np.where(ok[..., None], rgb, np.array(SLATE)).clip(0, 255).astype(np.uint8)).convert("RGBA")
    return _FLAT[key].copy()
TILT = 0.85                                          # seconds: the board tilts back into the 3D camera
def S_board3(u):
    t_go = wtime("r1a2", "off") - 0.1; t_nine = wtime("r1a2", "number") - 0.1; t_tilt = DUR["r1a2"] + AFTER["r1a2"] - TILT
    if u >= t_tilt: return board_tilt((u - t_tilt) / TILT)
    k = sstep(t_go, t_nine + 0.2, u); im = board_flat(round(k * 20) / 20)
    d = ImageDraw.Draw(im)
    fA = ImageFont.truetype(REPO + "/.recordings/fonts/Anton-Regular.ttf", 56); t = "RAPHINHA UNDER FLICK"
    d.text((W / 2, 590), t, font=fA, fill=GOLD, anchor="mm"); reg("label:btitle", (W / 2 - 300, 560, W / 2 + 300, 622))
    seg = len(RT) - 1; q = k * seg; i = min(seg - 1, int(q)); f = q - i
    cur = (RT[i][0] + (RT[i + 1][0] - RT[i][0]) * f, RT[i][1] + (RT[i + 1][1] - RT[i][1]) * f); pc = bxy(*cur)
    hd = ICONS["r1"]; im.alpha_composite(hd, (int(pc[0] - hd.width / 2), int(pc[1] - hd.height - 22)))
    return im
def board_tilt(p):
    """p 0..1: the flat board's camera moves to the 3D scene's camera; chalk fades to the 3D pitch; the men dissolve in at the end."""
    q = sstep(0, 1, p); c0 = top_cam(); c1 = r1_cam()
    e = c0["e"] + (c1.e - c0["e"]) * q; l = c0["l"] + (np.array([-15.5, 0.0, -0.6]) - c0["l"]) * q
    fov = c0["fov"] + (56 - c0["fov"]) * q; cy = c0["cy"] + (c1.cy - c0["cy"]) * q
    A, ok = warp(board_tex("slate", 1.0), e, l, fov, cy)
    b = sstep(0.35, 0.8, p)
    if b > 0:
        B, _ = warp(board_tex("grass"), e, l, fov, cy); A = A * (1 - b) + B * b
    sky = np.asarray(blank().convert("RGB")).astype(np.float32)
    sk = sstep(0.1, 0.6, p); out = np.where(ok[..., None], A, sky * sk + np.array(SLATE, np.float32) * (1 - sk))
    im = Image.fromarray(out.clip(0, 255).astype(np.uint8)).convert("RGBA")
    fo = 1 - sstep(0, 0.22, p)                       # the title and his head fade as the board starts to tip
    if fo > 0:
        O = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(O)
        fA = ImageFont.truetype(REPO + "/.recordings/fonts/Anton-Regular.ttf", 56); d.text((W / 2, 590), "RAPHINHA UNDER FLICK", font=fA, fill=GOLD, anchor="mm")
        pc = Cam(e, l, fov=fov, cy=cy).p([RT[-1][0], 0, RT[-1][1]]); hd = ICONS["r1"]; O.alpha_composite(hd, (int(pc[0] - hd.width / 2), int(pc[1] - hd.height - 22)))
        O.putalpha(O.getchannel("A").point(lambda v: int(v * fo))); im.alpha_composite(O)
    m = sstep(0.72, 1.0, p)
    if m > 0:
        BOXSAVE = dict(BOX); T = S_r1b(0.0); BOX.clear(); BOX.update(BOXSAVE)
        im = Image.blend(im, T, m)
    return im

# ---- note 4: real match photos as picture cards (whole photos, white border, tilted) over the 3D
WEB = REPO + "/.recordings/v32/photos/v2web/"
CARD_SRC = {"ps_bbg2": ("Getty Images via Barça Blaugranes", 0.70), "pr_7": ("Photo via Yahoo Sports", 0.45),
            "bz_2": ("Photo via Yahoo Sports", 0.62), "bz_7": ("Photo via Sports Illustrated", 0.55), "bz_1": ("Photo via Yahoo Sports", 0.58)}
_PC = {}
def photo_card(name, w, rot):
    key = (name, w, rot)
    if key not in _PC:
        cr, fx = CARD_SRC[name]; P = Image.open(WEB + name + ".jpg").convert("RGB"); ar = 4 / 3
        cw = min(P.width, int(P.height * ar)); x0 = int(max(0, min(P.width - cw, P.width * fx - cw / 2)))
        P = P.crop((x0, 0, x0 + cw, int(cw / ar))).resize((w, int(w / ar)), Image.LANCZOS)
        b, bb = 14, 54; C = Image.new("RGBA", (w + 2 * b, P.height + b + bb), (250, 248, 242, 255)); C.paste(P, (b, b))
        d = ImageDraw.Draw(C); f = PX(22); d.text((b + 4, P.height + b + 13), cr, font=f, fill=(40, 44, 52))
        C = C.rotate(rot, expand=True, resample=Image.BICUBIC)
        sh = Image.new("RGBA", (C.width + 60, C.height + 60), (0, 0, 0, 0)); m = C.getchannel("A").point(lambda v: v * 150 // 255)
        sd = Image.new("RGBA", C.size, (0, 0, 0, 255)); sd.putalpha(m); sh.alpha_composite(sd, (38, 42)); sh = sh.filter(ImageFilter.GaussianBlur(14))
        sh.alpha_composite(C, (30, 30)); _PC[key] = sh
    return _PC[key]
def slam_card(im, name, w, rot, cx, cy, v, tag=None):
    if v <= 0: return
    C = photo_card(name, w, rot); s = 1.35 - 0.35 * eout(v / 0.14) if v < 0.14 else (1.0 + 0.02 * math.sin(min(1, (v - 0.14) / 0.12) * math.pi))
    a = min(1.0, v / 0.06); L = C.resize((int(C.width * s), int(C.height * s)), Image.BILINEAR) if abs(s - 1) > 1e-3 else C
    if a < 1: L = L.copy(); L.putalpha(L.getchannel("A").point(lambda x: int(x * a)))
    x, y = cx - L.width / 2, cy - L.height / 2; im.alpha_composite(L, (int(x), int(y))); reg("fx:card_" + (tag or name), (x + 30, y + 30, x + L.width - 30, y + L.height - 30))
def S_r2a3(u):
    im = S_r2a(u); t0 = wtime("r2a", "with") - 0.2; t1 = wtime("r2a", "then") - 0.05
    if t0 <= u < t1:
        v = u - t0; out = min(1.0, max(0.0, (t1 - u) / 0.08))
        slam_card(im, "ps_bbg2", 470, -5, 330, 770, v); slam_card(im, "pr_7", 470, 4, 750, 1010, v - 0.3)
        if v > 0.45: stamp(im, "HE LEADS THE PRESS", v - 0.45, W / 2, 605, size=54, bg=YEL, fg=INK, rot=-3, name="leads")
    return im
def S_ex3(u):
    im = S_ex(u); u = max(0.0, u); t_then = wtime("ex", "then") - 0.1
    v = u - t_then
    if v > 0:
        for i, (nm, rot, dx, dy) in enumerate((("bz_2", -5, -70, -10), ("bz_7", 4, 60, 20), ("bz_1", -2, 0, 0))):
            slam_card(im, nm, 520, rot, 540 + dx, 965 + dy, v - 0.02 - i * 0.36)
        t_4 = wtime("ex", "four") - 0.08 - t_then
        if v >= t_4: stamp(im, "HAT-TRICK / 4-1", v - t_4, W / 2, 770, size=70, bg=RED, rot=-3, name="hattrick")
    return im

# ---- note 5: the 3D Raphinha and Mbappé after the race (v1's scene), Mbappé in white Real Madrid kit, the punch-in on his face
def S_nums3(u):
    im = _rev3d(u)
    tk = wtime("nums", "kylian") - 0.08; tr = wtime("nums", "raphinha") - 0.15
    if tk <= u < tr: stamp(im, "KYLIAN MBAPPÉ", u - tk, W / 2, 1195, size=64, bg=GREEN, rot=-3, name="mbname")
    return im

# ================================================================== v4 (Harry's final notes on v3-A, 8 Dec 2026)
def idle(t, ph=0.0):
    """Standing but alive: a slow weight shift and breathing, never frozen."""
    w = 0.5 + 0.5 * math.sin(2 * math.pi * 0.45 * t + ph)
    p = mix7(STAND, pose(Lk=12, Rk=4, Lf=5, Rf=1, aLab=12, aRab=9, aLe=-18, aRe=-12, pitch=2, roll=2), w); return p
HOOK_CAM = lambda: Cam([RX - 4.4, 1.15, 0.0], [RX, 1.0, 0.0], fov=46, cy=880)
def xmark(im, cx, cy, s, size=230):
    """A red cross stamped over a man (pops in)."""
    if s <= 0.01: return
    L = Image.new("RGBA", (size + 40, size + 40), (0, 0, 0, 0)); d = ImageDraw.Draw(L); a, b = 20, size + 20
    for (p0, p1) in (((a, a), (b, b)), ((a, b), (b, a))):
        d.line([p0, p1], fill=WHITE, width=52); d.line([p0, p1], fill=RED, width=36)
    kit.paste_at(im, L, s, cx, cy); reg("fx:xmark", (cx - L.width * s / 2, cy - L.height * s / 2, cx + L.width * s / 2, cy + L.height * s / 2))
def hook3d(u, ab):
    """The hook in 3D. A: Raphinha, Mbappe runs in beside him and is crossed out on "leading". B: Raphinha alone."""
    cam = HOOK_CAM(); men = []
    if ab == "A":
        Rj = skeleton7(idle(u, 0.0), (RX, -RZ), yaw=180)
        tin = 0.45; k = sstep(0, 1, u / tin)
        if u < tin: Mp = mix7(run_pose(u), STAND, sstep(0.55, 1, u / tin)); yawm = 180 + 90 * (1 - sstep(0.5, 1, u / tin))
        else: Mp = idle(u, 1.7); yawm = 180
        Mj = skeleton7(Mp, (RX, RZ + 3.2 * (1 - eout(u / tin))), yaw=yawm)
        men = [(Mj, KITS["mbappe"], "mbappe"), (Rj, KITS["raph"], "raph")]
    else:
        Rj = skeleton7(idle(u, 0.0), (RX, 0.0), yaw=180); men = [(Rj, KITS["raph"], "raph")]
    im = scene3d(cam, men, [])
    hr = head_xy(cam, Rj); ts_ = (wtime("hA", "leading") - 0.25 if ab == "A" else wtime("hB", "explained") - 0.1) - SS_HOOK3D
    if u < ts_: label(im, "Raphinha", hr[0], hr[1] - 90, size=36, name="traph")
    else: stamp(im, "EUROPE'S TOP SCORER", u - ts_, max(300, hr[0]), hr[1] - 100, size=36, bg=GREEN, rot=-3, name="ets")     # his name becomes the title
    if ab == "A":
        hm_ = head_xy(cam, Mj); label(im, "Mbappé", hm_[0], hm_[1] - 90, size=36, name="tmb")
        tx = wtime("hA", "leading") - 0.1 - (SS_HOOK3D)
        if u >= tx:
            hm = head_xy(cam, Mj); pm = cam.p(Mj["pelvis"]); xmark(im, (hm[0] + pm[0]) / 2, (hm[1] + pm[1]) / 2 + 40, pop(u - tx), size=330)
    else:
        tx = wtime("hB", "explained") - SS_HOOK3D
    illus(im, y=1456); return im
SS_HOOK3D = 0.0
def _hook_switch():
    k = LINES[0]
    return (wtime(k, "so") - 0.3) if k == "hA" else (wtime(k, "explained") - 0.3)
def S_hook4(u):
    global SS_HOOK3D
    ts = _hook_switch(); SS_HOOK3D = ts + 0.15; ab = "A" if LINES[0] == "hA" else "B"
    def photo(v):
        im = pitch_real(); drop = DROP0 + (1 - DROP0) * eout(v / 0.25); real_pair(im, drop, 0.0, mb="none"); return im
    if u < ts: return photo(u)
    if u < ts + 0.3:
        A = photo(ts - 1e-3).convert("RGB"); Bm = hook3d(max(0.0, u - SS_HOOK3D), ab).convert("RGB"); BOX.clear()
        return transition("push", None, A, Bm, (u - ts) / 0.3).convert("RGBA")
    return hook3d(u - SS_HOOK3D, ab)

# ---- note 4: the goals page in the Tifo look: flat chapter colour, greyscale cut-out with a flat shadow, chunky label blocks, grain
TIFO_BLUE, TIFO_GARNET, TIFO_CREAM, TIFO_NAVY, TIFO_GOLD = (30, 64, 168), (150, 28, 62), (238, 228, 206), (18, 32, 74), (233, 180, 76)
_TF = {}
def grey_cut(name_or_img, h, key):
    if key not in _TF:
        c = name_or_img if isinstance(name_or_img, Image.Image) else _lc(name_or_img)
        c = sized(trim(c), h); g = c.convert("L"); g = Image.eval(g, lambda v: int(max(0, min(255, (v - 128) * 1.25 + 128))))
        from PIL import ImageOps
        g = ImageOps.colorize(g, (16, 16, 18), (246, 242, 232), mid=(120, 118, 112)).convert("RGBA"); g.putalpha(c.getchannel("A"))
        _TF[key] = fade_bottom(g, 0.12)
    return _TF[key]
_GRAIN = None
def grain(im):
    global _GRAIN
    if _GRAIN is None:
        rng = np.random.default_rng(11); n = rng.normal(0, 1, (H // 2, W // 2)).astype(np.float32)
        n = np.array(Image.fromarray((n * 22 + 128).clip(0, 255).astype(np.uint8)).resize((W, H), Image.BILINEAR)).astype(np.float32) - 128
        _GRAIN = n
    a = np.asarray(im.convert("RGB")).astype(np.float32) + _GRAIN[..., None] * 0.35
    return Image.fromarray(a.clip(0, 255).astype(np.uint8)).convert("RGBA")
def block(im, t, cx, cy, size, bg, fg, name, anchor="c", font=None):
    d = ImageDraw.Draw(im); f = font or PX(size); w = d.textlength(t, font=f); h = size * 1.25; padx = size * 0.45
    x0 = cx - w / 2 - padx if anchor == "c" else cx; box = (x0, cy - h / 2 - size * 0.12, x0 + w + 2 * padx, cy + h / 2 + size * 0.12)
    d.rectangle(box, fill=bg); d.text((x0 + padx, cy - h / 2 + size * 0.02), t, font=f, fill=fg); reg("label:" + name, box)
def S_tifo(u):
    t10 = wtime("setup", "10") - 0.15; t34 = wtime("setup", "34") - 0.3
    late = u >= t34; col = TIFO_GARNET if late else TIFO_BLUE
    im = Image.new("RGBA", (W, H), col + (255,))
    if late and u - t34 < 0.18:                                 # the chapter colour wipes in from the right
        k = eout((u - t34) / 0.18); im = Image.new("RGBA", (W, H), TIFO_BLUE + (255,)); ImageDraw.Draw(im).rectangle([W * (1 - k), 0, W, H], fill=col)
    C = grey_cut(RCc, 760, "r22") if not late else grey_cut("bay_arms", 700, "r24")
    x, y = (40, 1240 - C.height) if not late else (-60, 1240 - C.height)
    sh = Image.new("RGBA", C.size, tuple(int(v * 0.55) for v in col) + (255,)); sh.putalpha(C.getchannel("A"))
    im.alpha_composite(sh, (x + 26, y + 18)); im.alpha_composite(C, (x, y)); reg("fx:tcut", (x, y, x + C.width, y + C.height))
    if u < t10: season, n = "2022/23", 0
    elif u < t10 + 0.7: season, n = "2022/23", int(round(10 * eout((u - t10) / 0.45)))
    elif not late: season, n = "2023/24", 10
    else: season, n = "2024/25", 10 + int(round(24 * eout((u - t34) / 0.45)))
    fA = ImageFont.truetype(REPO + "/.recordings/fonts/Anton-Regular.ttf", 340); d = ImageDraw.Draw(im)
    s = str(n); bb = d.textbbox((0, 0), s, font=fA); nx = 790 - (bb[2] - bb[0]) / 2 - bb[0]; ny = 960 - (bb[3] - bb[1]) / 2 - bb[1]
    d.text((nx + 14, ny + 12), s, font=fA, fill=tuple(int(v * 0.55) for v in col)); d.text((nx, ny), s, font=fA, fill=TIFO_GOLD if late else TIFO_CREAM)
    reg("label:tnum", (nx + bb[0], ny + bb[1], nx + bb[2], ny + bb[3]))
    block(im, season, 790, 700, 50, TIFO_CREAM, TIFO_NAVY, "tseason")
    block(im, "GOALS IN A SEASON", 790, 1160, 34, TIFO_NAVY, WHITE, "tgias")
    credit(im, CREDIT["bay_arms"] if late else CREDIT["raph"], 40, 1198)          # above the two-line caption (starts at 1244)
    return grain(im)

# ---- note 5: the first 3D section moves like footballers: a real jog with the ball, the defender jockeys and shifts his weight
def S_r1b(u):          # v4: the board tilt dissolves into this, so it keeps the name
    cam = r1_cam(); t = max(0.0, u); F = 1.25
    sp = 0.66 * 1.96 * F * 0.95; x = R1_B[0] + sp * t * sstep(0, 0.35, t + 0.35)
    Rp = mix7(STAND, run_pose(t, F), 0.66); R = skeleton7(Rp, (x, R1_B[1]), yaw=0)
    ph = (F * t) % 1.0; bx = x + 0.55 + 0.35 * eout(ph * 1.6 if ph < 0.6 else 1.0) - 0.35 * (0 if ph < 0.6 else (ph - 0.6) / 0.4)
    ball = (np.array([bx, 0.11, R1_B[1] + 0.12]), None)
    t_f = wtime("r1b", "follow") - 0.1; t_l = wtime("r1b", "leave") - 0.1
    look = -0.6 * sstep(t_f - 0.2, t_f + 0.25, t) + 1.6 * sstep(t_l - 0.1, t_l + 0.35, t)
    dz = R1_D[1] + 0.45 * look; dx = R1_D[0] + 0.95 * t
    jock = pose(pitch=16, Lf=26, Lk=46, Rf=22, Rk=42, Lab=10, Rab=10, aLf=18, aRf=18, aLab=32, aRab=32, aLe=-30, aRe=-30)
    sh = 0.5 + 0.5 * math.sin(2 * math.pi * 1.8 * t); Dp = mix7(jock, mix7(jock, run_pose(t + 0.2, 1.8), 0.25), sh)
    Dp = dict(Dp); Dp["roll"] = 6 * look
    Dd = skeleton7(Dp, (dx, dz), yaw=180 - 26 * look)
    Yp = mix7(STAND, run_pose(t + 0.33, F), 0.66); Y = skeleton7(Yp, (R1_Y[0] + sp * t * sstep(0, 0.35, t + 0.35), R1_Y[1]), yaw=-4)
    im = scene3d(cam, [(Dd, KITS["opp"], "def"), (Y, KITS["yamal"], "yamal"), (R, KITS["raph"], "raph")], [ball]); d = ImageDraw.Draw(im)
    label(im, "WHY", 150, 610, size=54, bg=YEL, fg=INK, name="why"); label(im, "2 v 1", W / 2 + 40, 610, size=48, name="why2")
    hd = head_xy(cam, Dd); hr = head_xy(cam, R); hy = head_xy(cam, Y)
    if t >= t_f: arrow(d, (hd[0] - 20, hd[1] - 40), (hr[0] + 30, hr[1] - 50), col=WHITE, w=9, head=26)
    if t >= t_l: arrow(d, (hd[0] + 20, hd[1] - 40), (hy[0] - 30, hy[1] - 50), col=YEL, w=9, head=26)
    label(im, "?", hd[0], hd[1] - 95, size=70, fg=YEL, name="defq")
    tag(im, cam, R, "Raphinha · No. 9", name="traph"); tag(im, cam, Y, "Yamal", fg=YEL, name="tyamal")
    illus(im, y=680); return im
def S_r1c4(u):
    at = min(TC + 0.9, 0.35 + max(0.0, u) * 1.0); uu = max(0.0, u)
    x0, z0 = -21.0, 4.0; tgt = (GX + 0.3, 0.6, -2.7)
    Yj = striker("yamal", at, x0, z0); b = ball_at("yamal", at, x0, z0, tgt, -1.2)
    tr = [ball_at("yamal", at - i * 0.025, x0, z0, tgt, -1.2) for i in range(10, -1, -1)] if TC < at < TC + 0.75 else None
    K = keeper_at(at, tgt[2], TC + 0.3)
    R = skeleton7(mix7(STAND, run_pose(uu, 1.4), 0.85), (-14.5 + 2.3 * uu, -3.0 - 0.3 * uu), yaw=-8)
    Dd = skeleton7(mix7(STAND, run_pose(uu + 0.3, 1.5), 0.8), (-12.9 + 2.2 * uu, -2.0 - 0.45 * uu), yaw=-12)    # he followed Raphinha
    cam = Cam([-23.0, 2.7, 9.0], [-8.0, 0.6, 0.6], fov=56, cy=930)
    im = scene3d(cam, [(K, KITS["keeper"], "keeper"), (Dd, KITS["opp"], "def"), (R, KITS["raph"], "raph"), (Yj, KITS["yamal"], "yamal")], [(b, tr)])
    if at < TC + 0.1:
        p = cam.p([Yj["pelvis"][0], 0, Yj["pelvis"][2]]); label(im, "FREE", p[0], p[1] + 60, size=46, bg=YEL, fg=INK, name="free")
    t_in = (TC + 0.62 - 0.35)
    if u >= t_in: stamp(im, "GOAL", (u - t_in) * 1.2, W / 2 + 150, 640, size=78, bg=GREEN, rot=-4, name="goal")
    illus(im, y=740); return im

# ---- note 7: the end on the 3D men: Raphinha runs at us, Mbappe chases behind him; the last frame pushes back into frame 0
def end3d(u):
    v = 3.0; F = 1.55; X = -6.0 - v * u
    Rj = skeleton7(run_pose(u, F), (X, 0.35), yaw=180); Mj = skeleton7(run_pose(u + 0.27, F), (X + 3.4, -1.0), yaw=182)
    cam = Cam([X - 5.0, 1.6, 0.25], [X + 1.6, 0.85, -0.3], fov=46, cy=840)
    im = scene3d(cam, [(Mj, KITS["mbappe"], "mbappe"), (Rj, KITS["raph"], "raph")], [])
    hr = head_xy(cam, Rj); hm = head_xy(cam, Mj)
    label(im, "21", hr[0], hr[1] - 112, size=54, bg=GREEN, fg=WHITE, name="n21"); label(im, "14", hm[0], hm[1] - 100, size=44, bg=(200, 206, 220), fg=INK, name="n14")
    tag(im, cam, Rj, "Raphinha", name="traph", dy=40); tag(im, cam, Mj, "Mbappé", name="tmb", dy=30)
    illus(im, y=1456); return im
def S_end4(u):
    T = START["end2"] + u
    if T < T_TAIL: return end3d(u)
    p = min(1.0, (T - T_TAIL) / max(1e-3, TAIL - 1.0 / FPS))
    A = end3d(T_TAIL - START["end2"]).convert("RGB"); Bm = S_hook4(0.0).convert("RGB"); BOX.clear()
    return transition("pushup", None, A, Bm, p).convert("RGBA")

SCENES = {LINES[0]: S_hook4, "setup": S_tifo, "r1a2": S_board3, "r1b": S_r1b, "r1c": S_r1c4, "r2a": S_r2a, "r2b": S_r2b, "ex": S_ex,
          "race": S_race, "nums": S_nums3, "end2": S_end4}
def scene(k, T): return SCENES[k](T - START[k])

# ================================================================== TRANSITIONS (football things carry you into the next scene)
TR = 0.5
ZOOM_C = (540, 722)
TRANS = {"setup": ("push", None), "r1a2": ("push", None), "r1b": ("none", None), "r1c": ("push", None), "r2a": ("push", None),
         "r2b": ("keeper", None), "ex": ("push", None), "race": ("pushup", None), "nums": ("push", None), "end2": ("pushup", None)}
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
            L = Image.new("RGBA", (1000, 900), (0, 0, 0, 0)); draw_men7(L, cam, [(J, KITS["raph"], "raph")], boxes=False)   # a sliding press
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
    if kind in ("push", "pushup"):      # v2: a quick clean push, the new picture shoves the old one out (no particles, no sprites)
        q = sstep(0, 1, p); out = Image.new("RGB", (W, H))
        if kind == "push": o = int(W * q); out.paste(A, (-o, 0)); out.paste(Bm, (W - o, 0))
        else: o = int(H * q); out.paste(A, (0, -o)); out.paste(Bm, (0, H - o))
        return out
    if kind == "zoom":                  # v2: the board pushes in on his dot, the 3D fades up underneath
        q = sstep(0, 1, p); z = 1 + 2.2 * q; cx, cy = ZOOM_C
        Az = A.resize((int(W * z), int(H * z)), Image.BILINEAR); ox, oy = int(cx * z - cx), int(cy * z - cy)
        Az = Az.crop((ox, oy, ox + W, oy + H)); return Image.blend(Az, Bm, sstep(0.35, 1, p))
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
    if i > 0 and T < SS[k] + TR / 2 and TRANS[k][0] != "none": a, b, t0 = LINES[i - 1], k, SS[k]
    elif i + 1 < len(LINES) and T > SS[LINES[i + 1]] - TR / 2 and TRANS[LINES[i + 1]][0] != "none": a, b, t0 = k, LINES[i + 1], SS[LINES[i + 1]]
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
def _render_one(i):
    out = [] if i % 3 == 0 else None; im = frame(i / FPS, out)
    chk = (round(i / FPS, 3), out[0][1], out[0][2]) if out else None
    return im.convert("RGB").tobytes(), chk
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
    rows = [(f"breath {BREATH[k]:.2f}\n" if k in BREATH else "") + f"{k:6s} start {START[k]:6.2f}  voice {DUR[k]:5.2f}" + (f"  + after {AFTER[k]:.2f}" if k in AFTER else "") + (f"  + hold {HOLD:.2f}" if k == "nums" else "") + (f"   (picture from {SS[k]:.2f}; caption held {POST9:.2f} after)" if k == "end2" else "") for k in LINES]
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
            s, e = START[k], scene_end(k); m = {"r1a2": 0.85, "r2a": 0.5, "nums": 0.3, "ex": 0.85}.get(k, 0.7); picks.append((k, s + (e - s) * m))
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
    if "--render" in sys.argv:          # frames piped straight into ffmpeg (no PNGs on disk); every 3rd frame also gets the overlap check
        print(timing_table())
        N = int(round(TOTAL * FPS)); out = f"{SCRATCH}/preview_{VARIANT}.mp4"
        ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-framerate", str(FPS), "-i", "-",
                               "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-an", "-t", f"{TOTAL:.3f}", out], stdin=subprocess.PIPE)
        res = []
        with Pool(4) as p:
            for raw, chk in p.imap(_render_one, range(N), chunksize=4):
                ff.stdin.write(raw)
                if chk: res.append(chk)
        ff.stdin.close(); ff.wait()
        per = {}
        for T, k, bad in res:
            e = per.setdefault(k, [0, 0, {}]); e[0] += 1
            if bad: e[1] += 1
            for x in bad: e[2][x] = e[2].get(x, []) + [round(T, 2)]
        rep = []
        for k in LINES:
            n, nb, d_ = per.get(k, [0, 0, {}]); rep.append(f"{k}: {n} frames checked, {nb} with problems")
            for x, ts in d_.items(): rep.append(f"    {x}: {len(ts)} frames, {ts[0]}..{ts[-1]} s")
        open(f"{SCRATCH}/check_{VARIANT}.txt", "w").write("\n".join(rep)); print("\n".join(rep))
        print(out, round(TOTAL, 2)); sys.exit()
    print(timing_table())
