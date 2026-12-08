"""v32 LONG: "How Barcelona Turned a 10-Goal Winger Into Europe's Top Scorer" (YouTube, 16:9, 1920x1080, 30 fps).

Every time in here comes from the timings table (timings.py -> .recordings/v32long/timings.json): each scene starts on its
line (or on a word in it), so a new voice re-times the whole picture. Scenes are in scenes32.py, the look in kit32.py.

  python3 build32.py --still 12.5 40         # full-size stills (scratchpad/v32long)
  python3 build32.py --sheet                 # one still per scene + sheet.jpg
  python3 build32.py --check [--step 3]      # the overlap check (captions, faces, labels, bar)
  python3 build32.py --picture               # the silent picture -> .recordings/v32long/picture.mp4 (+ events.json)
Frames never touch the disk (piped into ffmpeg)."""
import json, math, os, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import ImageFilter, Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import core_long as K
import kit32 as KT
from kit32 import *

FPS = 30
REC = KT.REC
SCRATCH = os.environ.get("V32L_SCRATCH", "/tmp/claude-0/-home-user/85a6ee5b-2dbc-5959-9ee1-2336d970dacf/scratchpad/v32long")
ARGS = sys.argv[1:]
def _arg(name, default=None): return ARGS[ARGS.index(name) + 1] if name in ARGS else default

# ================================================================== THE TIMINGS TABLE
VARIANT = os.environ.get("V32L", "A")                # B (as on the short): the "explained in 4 minutes" hook, the countdown clock, dark captions
TM = json.load(open(REC + "/timings" + ("" if VARIANT == "A" else "-" + VARIANT) + ".json"))
LINES = TM["lines"]; L = {r["key"]: r for r in LINES}; KEYS = [r["key"] for r in LINES]
HOLD = float(_arg("--hold", "0"))                  # v2: the end-screen hold (s) after the last line, for YouTube end cards
BAR_TOTAL = TM["total"]; TOTAL = BAR_TOTAL + HOLD
def S(k): return L[k]["start"]
def E(k): return L[k]["start"] + L[k]["dur"]
def _nw(x): return "".join(c for c in x.lower() if c.isalnum())
def wt(k, word, nth=0, end=False):
    """Absolute time the nth caption word of line k that starts with `word` is said (its end with end=True)."""
    key = _nw(word); hits = [(a, b) for w, a, b in L[k]["words"] if _nw(w).startswith(key)]
    if not hits: print(f"!! {k}: no word '{word}'", file=sys.stderr); return S(k)
    a, b = hits[min(nth, len(hits) - 1)]; return S(k) + (b if end else a)

CHAPTERS = []                                       # (name on the bar, start time)
NAMES = {"Cold open · THE DOUBT": "THE DOUBT", "LEEDS": "LEEDS", "THE WINGER": "THE WINGER", "№3 · POSITION": "#3 POSITION",
         "№2 · THE PRESS": "#2 THE PRESS", "№1 · THE NINE": "#1 THE NINE", "THE TEST": "THE TEST", "THE HABIT": "THE HABIT"}
for i, r in enumerate(LINES):
    if i == 0 or r["chapter"] != LINES[i - 1]["chapter"]:
        CHAPTERS.append((NAMES.get(r["chapter"], r["chapter"]), 0.0 if i == 0 else E(LINES[i - 1]["key"]) + (0.15 if i else 0)))
CH_T = [t for _, t in CHAPTERS]
def chapter_at(T): return max(i for i in range(len(CH_T)) if T >= CH_T[i] or i == 0)
TITLE_AT = TM["title_at"]; TITLE_LEN = TM["title_len"]

SHAKE_T = []
KT.CHAP[0] = lambda T: chapter_at(T)
K.SKY_FN[0] = lambda: KT.tifo_ground(lines=False).convert("RGB")
K.SKY_COL[0] = lambda: (KT.shade(KT.chap_col(), 0.86), KT.chap_col(), KT.shade(KT.chap_col(), 0.62))
import scenes32 as SC
SC.bind(sys.modules[__name__])
SCENES = SC.build_list()                            # [dict(start, fn, tr, name)], sorted
SB = [s["start"] for s in SCENES]
SHAKE_T.extend(CH_T[1:] + [t for t, kind in SC.HITS() if kind in ("slam", "reveal", "unlock", "pour", "lock")])
def scene_idx(T):
    i = 0
    for n, s in enumerate(SCENES):
        if T >= s["start"]: i = n
    return i
def scene_end(i): return SCENES[i + 1]["start"] if i + 1 < len(SCENES) else TOTAL
TRLEN = {"cut": 0.14, "glitch": 0.34, "whip": 0.42, "whipL": 0.42, "ballcam": 0.62, "leak": 0.6, "crest": 0.62, "tear": 0.7,
         "page": 0.62, "zoomblur": 0.42, "brush": 0.6, "iris": 0.7, "tiles": 0.6, "shutter": 0.56}

# ================================================================== THE TOP BAR (chapters + KNOWITBALL)
_ICON = {}
def bar_icon(key):
    if key not in _ICON:
        if key == "lock": _ICON[key] = KT.padlock(0, 0.09)
        else: _ICON[key] = outline(pad(sized(KT._load_cut("raph_head"), 54)), 4)
    return _ICON[key]
T_UNLOCK = None
def bar_state(T):
    t_end = E(KEYS[-1]) + 0.35
    if T > t_end and HOLD > 0: return min(T, BAR_TOTAL), 0.0          # the hold: the bar stays full
    if T > t_end: q = sstep(0, 1, (T - t_end) / (TOTAL - t_end - 0.05)); return min(T, TOTAL) * (1 - q), q
    return T, 0.0
sys.path.insert(0, "/home/user/Tierlist/docs/marketing/statics")
from kit2 import brand_big
_LOGO = {}
def shake_amp(T):
    a = 0.0
    for t in SHAKE_T:
        v = T - t
        if 0 <= v < 0.45: a = max(a, math.exp(-v / 0.11))
    return a
def top_bar(im, T, hidden=False):
    """v3: the gold header: the real logo (cream wordmark, whole icon), the bar fills green to gold, done chapters get
    gold dots, the chapter you're in is a gold pill that breathes; the whole header shakes on chapter changes and reveals."""
    if hidden: return
    Tb, rw = bar_state(T); ch = chapter_at(Tb)
    if "logo" not in _LOGO:
        Lg = Image.new("RGBA", (520, 150), (0, 0, 0, 0)); brand_big(Lg, x1=470, y=24, icon=70, size=40)
        Sh = Image.new("RGBA", Lg.size, (14, 17, 22, 0)); Sh.putalpha(Lg.getchannel("A").point(lambda a: 255 if a > 60 else 0)); B = Image.new("RGBA", Lg.size, (0, 0, 0, 0)); B.alpha_composite(Sh, (4, 4)); B.alpha_composite(Lg); _LOGO["logo"] = B
    Lr = Image.new("RGBA", (W, 170), (0, 0, 0, 0)); Lr.alpha_composite(_LOGO["logo"], (0, 0)); d = ImageDraw.Draw(Lr)
    x0, x1, y = 520, W - 90, 66; names = [n for n, _ in CHAPTERS]
    d.rounded_rectangle([x0 - 4, y - 14, x1 + 4, y + 14], 14, fill=(20, 24, 34), outline=(255, 190, 30), width=2)
    def X(t): return x0 + (x1 - x0) * min(1, max(0, t / BAR_TOTAL))
    xc = X(Tb)
    if xc - x0 > 4:
        gw = int(xc - x0); grad = Image.new("RGBA", (gw, 20)); gd = ImageDraw.Draw(grad)
        for i in range(gw):
            k = i / max(1, gw - 1); gd.line([(i, 0), (i, 19)], fill=(int(40 + 215 * k), int(205 - 15 * k), int(90 - 60 * k), 255))
        m = Image.new("L", grad.size); ImageDraw.Draw(m).rounded_rectangle([0, 0, gw - 1, 19], 10, fill=255); Lr.paste(grad, (x0, y - 10), m)
    for i, (n, c0) in enumerate(CHAPTERS):
        x = X(c0) if i else x0 + 6; nx = X(CH_T[i + 1]) if i + 1 < len(CH_T) else x1; mid = (x + nx) / 2
        if i < ch: d.ellipse([x - 8, y - 8, x + 8, y + 8], fill=(255, 205, 60), outline=(60, 22, 0), width=2)
        elif i == ch: d.ellipse([x - 12, y - 12, x + 12, y + 12], fill=(255, 255, 255), outline=(255, 190, 30), width=5)
        else: d.ellipse([x - 6, y - 6, x + 6, y + 6], fill=(70, 78, 96))
        on = i == ch; f = PX(22 if on else 17); w = d.textlength(n, font=f)
        while w > (nx - x) - 4 and f.size > 11: f = PX(f.size - 1); w = d.textlength(n, font=f)
        if on:
            br = 0.5 + 0.5 * math.sin(T * 3.0); col = (255, int(178 + 30 * br), int(20 + 40 * br))
            d.rounded_rectangle([mid - w / 2 - 14, y + 20, mid + w / 2 + 14, y + 58], 10, fill=col); d.text((mid - w / 2, y + 22), n, font=f, fill=(20, 12, 0))
        else: d.text((mid - w / 2, y + 24), n, font=f, fill=(255, 220, 140) if i < ch else (190, 196, 210), stroke_width=3, stroke_fill=(14, 17, 22))
    lock_on = T_UNLOCK is None or Tb < T_UNLOCK
    if lock_on: paste_at(Lr, bar_icon("lock"), 1.0, x1 - 6, y - 20)
    ic = bar_icon("raph"); paste_at(Lr, ic, 1.0, min(max(xc, x0 + 28), x1 - 40), y - 4)
    a = shake_amp(T); dx = int(round(9 * a * math.sin(T * 95))); dy = int(round(6 * a * math.cos(T * 71)))
    im.alpha_composite(Lr, (dx, dy)) if dx >= 0 and dy >= 0 else paste_at(im, Lr, 1.0, W / 2 + dx, 85 + dy)
    reg("bar", (40, 20, x1 + 6, y + 62))
def top_bar_old(im, T, hidden=False):
    if hidden: return
    d = ImageDraw.Draw(im); Tb, rw = bar_state(T); ch = chapter_at(Tb)
    X0, X1, Y = 330, SAFE[2], 66; Lw = X1 - X0
    fn = PX(30); d.rounded_rectangle([96, 50, 318, 96], radius=23, fill=DARK); d.text((112, 53), "KNOWITBALL", font=fn, fill=WHITE)
    d.rounded_rectangle([X0 - 5, Y - 5, X1 + 5, Y + 23], radius=14, fill=DARK); d.rounded_rectangle([X0, Y, X1, Y + 18], radius=9, fill=(54, 60, 72))
    fx = X0 + Lw * min(1, Tb / BAR_TOTAL); d.rounded_rectangle([X0, Y, max(X0 + 18, fx), Y + 18], radius=9, fill=GREEN)
    for n, (nm, c0) in enumerate(CHAPTERS):
        c = X0 + Lw * c0 / BAR_TOTAL; nx = X0 + Lw * (CH_T[n + 1] if n + 1 < len(CH_T) else BAR_TOTAL) / BAR_TOTAL
        if n: d.ellipse([c - 8, Y + 1, c + 8, Y + 17], fill=WHITE if Tb >= c0 else (120, 128, 142), outline=DARK, width=3)
        on = n == ch; f = PX(21 if on else 16); tw = d.textlength(nm, font=f)
        while tw > (nx - c) - 6 and f.size > 11: f = PX(f.size - 1); tw = d.textlength(nm, font=f)
        d.text(((c + nx) / 2 - tw / 2, Y + 30), nm, font=f, fill=WHITE if on else (170, 178, 190), stroke_width=3, stroke_fill=DARK)
    lock_on = T_UNLOCK is None or Tb < T_UNLOCK
    if lock_on:                                              # the habit stays locked on the bar until it is opened
        paste_at(im, bar_icon("lock"), 1.0, X1 - 26, Y - 20)
    ic = bar_icon("raph"); paste_at(im, ic, 1.0, min(max(fx, X0 + 28), X1 - (60 if lock_on else 28)), Y + 9 - 4)
    reg("bar", (96, 36, X1 + 6, Y + 58))

# ================================================================== CAPTIONS (Tifo boxes, the spoken word in green)
SUBS = [(("twenty", "twenty-two."), "2022."), (("twenty", "twenty-four."), "2024."), (("fifty-eight", "million", "euros."), "€58 million."),
        (("ten",), "10"), (("thirty-four.",), "34."), (("thirty-four",), "34"), (("twenty-two",), "22"), (("a", "hundred", "percent,"), "100%,"),
        (("two", "hundred."), "200%."), (("hundredth",), "100th"), (("hundred", "and", "ninety-sixth"), "196th"),
        (("a", "hundred", "and", "eighty-eight."), "188."), (("three", "shots"), "3+ shots") , (("six", "to", "four."), "6-4."), (("four-one.",), "4-1.")]
CAP_SIZE, CAP_W, CAP_Y = 46, 1440, (904, 966)
def _cap_words(k):
    ws = L[k]["words"]; out = []; j = 0
    while j < len(ws):
        hit = None
        for pat, rep in SUBS:
            n = len(pat); seg = tuple(x[0].lower() for x in ws[j:j + n])
            if seg == pat: hit = (n, rep); break
        if hit and k == "L32" and hit[1] == "3+ shots": hit = (2, "3+ shots")
        if hit:
            if hit[1] == "3+ shots": out.append(("3+", S(k) + ws[j][1])); out.append(("shots", S(k) + ws[j + 1][1])); j += 2; continue
            out.append((hit[1], S(k) + ws[j][1])); j += hit[0]
        else: out.append((ws[j][0], S(k) + ws[j][1])); j += 1
    if k == "L32": out = [(("over" if w == "over" else w), t) for w, t in out]
    return out
_CAPB = {}
def cap_blocks(k):
    if k in _CAPB: return _CAPB[k]
    m = ImageDraw.Draw(Image.new("L", (1, 1))); f = PX(CAP_SIZE); cw = _cap_words(k); lines, cur = [], []
    for wd, t in cw:
        trial = " ".join(x for x, _ in cur + [(wd, t)])
        if cur and m.textlength(trial, font=f) > CAP_W: lines.append(cur); cur = []
        cur.append((wd, t)); full = m.textlength(" ".join(x for x, _ in cur), font=f)
        if wd[-1] in ".?!…" or (wd[-1] in ",:;" and full > CAP_W * 0.5): lines.append(cur); cur = []
    if cur: lines.append(cur)
    blocks, b = [], []
    for ln in lines:
        b.append(ln)
        if len(b) == 2 or ln[-1][0][-1] in ".?!…": blocks.append(b); b = []
    if b: blocks.append(b)
    _CAPB[k] = blocks; return blocks
def line_at(T):
    k = None
    for r in LINES:
        if T >= r["start"] - 0.05: k = r["key"]
    return k
def caption(im, T, hidden=False):
    k = line_at(T)
    if hidden or k is None or T > E(k) + 0.4: return
    blocks = cap_blocks(k); flat = [(bi, li, wi) for bi, b in enumerate(blocks) for li, ln in enumerate(b) for wi in range(len(ln))]
    cur = max([x for x in flat if blocks[x[0]][x[1]][x[2]][1] <= T + 0.03] or [flat[0]])
    blk = blocks[cur[0]]; d = ImageDraw.Draw(im); f = PX(CAP_SIZE); spoken = T <= E(k) + 0.05
    ys = CAP_Y if len(blk) == 2 else CAP_Y[1:]
    for li, ln in enumerate(blk):
        txt = " ".join(x for x, _ in ln); w_ = d.textlength(txt, font=f); x = W / 2 - w_ / 2; y = ys[li]
        dark = VARIANT == "B"            # B: dark box, white words, a green bar under the spoken word (the short's B captions)
        box = (x - 22, y - 6, x + w_ + 22, y + 60); d.rectangle(box, fill=(14, 17, 22) if dark else WHITE); reg(f"caption:{li}", box)
        for wi, (wd, t) in enumerate(ln):
            on = spoken and (cur[1] == li and cur[2] == wi); ww = d.textlength(wd, font=f)
            if dark:
                if on: d.rectangle([x - 4, y + 50, x + ww + 4, y + 56], fill=GREEN)
                d.text((x, y - 2), wd, font=f, fill=WHITE)
            else: d.text((x, y - 2), wd, font=f, fill=(20, 150, 70) if on else INK)
            x += d.textlength(wd + " ", font=f)

def clock(im, T, hidden=False):
    """B: the stopwatch pill (bottom left) counts the video down to 0:00 at the last word, red for the last 10 s."""
    if hidden or T > BAR_TOTAL + 0.6: return
    rem = max(0, int(math.ceil(BAR_TOTAL - 1.5 - T))); hot = rem <= 10
    d = ImageDraw.Draw(im); f = PX(40); s_ = f"{rem // 60}:{rem % 60:02d}"; tw = d.textlength("0:00", font=f)
    x0, y0 = 28, 994; x1 = x0 + 70 + tw + 22
    d.rounded_rectangle([x0 + 4, y0 + 4, x1 + 4, y0 + 60], 28, fill=(0, 0, 0)); d.rounded_rectangle([x0, y0, x1, y0 + 56], 28, fill=(200, 30, 40) if hot else (14, 17, 22))
    cx, cy, r = x0 + 34, y0 + 30, 16; col = YEL if hot else WHITE
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=col, width=4); d.rectangle([cx - 4, cy - r - 8, cx + 4, cy - r - 2], fill=col)
    a = (T % 60) / 60 * 2 * math.pi; d.line([(cx, cy), (cx + 11 * math.sin(a), cy - 11 * math.cos(a))], fill=col, width=3)
    d.text((x0 + 62, y0 + 2), s_, font=f, fill=col); reg("label:clock", (x0, y0, x1, y0 + 56))

# ================================================================== CHAPTER CARDS (over the start of a chapter's first scene)
CARD = {}                                           # chapter index -> (t0, t1, top, sub)
for n, (nm, c0) in enumerate(CHAPTERS):
    if n == 0 or nm.startswith("#"): continue       # the countdown chapters get their own big number cards
    k = next(r["key"] for r in LINES if NAMES.get(r["chapter"], r["chapter"]) == nm)
    CARD[n] = (c0 + 0.05, S(k) + 0.3, f"PART {n}" if n < 3 else "THE ANSWER" if nm == "THE HABIT" else "THE TEST", nm)
CARD[1] = (max(CARD[1][0], TITLE_AT + TITLE_LEN + 0.05), max(CARD[1][1], TITLE_AT + TITLE_LEN + 1.3), "WHERE IT STARTED", "LEEDS"); CARD[2] = (CARD[2][0], CARD[2][1], "THE MOVE", "THE WINGER")
CARD = {n: v for n, v in CARD.items() if not v[3].startswith("THE TEST") or True}
_CARDL = {}
def card_layer(n):
    if n not in _CARDL:
        top, sub = CARD[n][2], CARD[n][3]; f1, f2 = PX(52), PX(120); m = ImageDraw.Draw(Image.new("L", (1, 1)))
        w1 = int(m.textlength(top, font=f1)); w2 = int(m.textlength(sub, font=f2))
        bw = w2 + 110; bh = 170; tw_ = w1 + 60; th = 80; Wd = max(bw, tw_) + 40; Ht = bh + th + 50
        Lr = Image.new("RGBA", (Wd, Ht), (0, 0, 0, 0)); d = ImageDraw.Draw(Lr); x0 = (Wd - bw) // 2
        d.rectangle([(Wd - tw_) // 2, 0, (Wd + tw_) // 2, th], fill=GREEN); d.text(((Wd - w1) // 2, th / 2 - 37), top, font=f1, fill=WHITE)
        y0 = th + 10; d.rectangle([x0 + 12, y0 + 12, x0 + bw + 12, y0 + bh + 12], fill=(0, 0, 0, 110)); d.rectangle([x0, y0, x0 + bw, y0 + bh], fill=WHITE)
        acc = {"LEEDS": (250, 226, 90), "THE WINGER": (150, 156, 170), "THE HABIT": GREEN}.get(sub, GARNET)
        d.rectangle([x0, y0, x0 + 24, y0 + bh], fill=acc); d.rectangle([(Wd - tw_) // 2, th - 8, (Wd + tw_) // 2, th], fill=acc); d.text((x0 + 24 + (bw - 24 - w2) / 2, y0 + bh / 2 - 84), sub, font=f2, fill=INK)
        _CARDL[n] = Lr.rotate(-2.0, expand=True, resample=Image.BICUBIC)
    return _CARDL[n]
def card_at(T):
    for n, (a, b, _, _) in CARD.items():
        if a <= T < b: return n, T - a, b - a
    return None
def chapter_card(im, T):
    """v3: the chapter card is a full-screen chapter-colour ground that wipes across, the chapter word huge in Anton and a
    flat label block above it (Harry: "dislike the captions style ... throughout")."""
    c = card_at(T)
    if not c: return
    n, u, span = c; col = KT.PALC[min(len(KT.PALC) - 1, n)]; top, sub = CARD[n][2], CARD[n][3]
    if u < 0.22: q = eout(u / 0.22); xo = -W * (1 - q)
    elif u > span - 0.2: q = eout((u - (span - 0.2)) / 0.2); xo = W * q
    else: xo = 0
    G = KT.tifo_ground(col); light = KT.is_light(col); ink = KT.NAVY if light else KT.CREAM
    KT.big_text(G, sub, W / 2 + 6 * (u - 0.3), 560, 230, fg=ink, name="card:" + sub)
    L = KT.block(top, PX(46), (14, 17, 22), WHITE, edge=(255, 190, 30)); G.alpha_composite(L, (int(W / 2 - L.width / 2), 300))
    im.alpha_composite(G.crop((max(0, -int(xo)), 0, W - max(0, int(xo)), H)), (max(0, int(xo)), 0))
def chapter_card_old(im, T):
    c = card_at(T)
    if not c: return
    n, u, span = c; Lr = card_layer(n)
    if u < 0.16: q = u / 0.16; s = 1.7 - 0.76 * eout(q); al = min(1.0, q * 2.5)
    elif u < 0.26: s = 0.94 + 0.06 * eout((u - 0.16) / 0.1); al = 1.0
    elif u > span - 0.16: q = (u - (span - 0.16)) / 0.16; s = 1.0 + 0.14 * q; al = 1.0 - q
    else: s = 1.0 + 0.015 * (u - 0.26); al = 1.0
    if al > 0.05:                                     # the picture under the card goes soft and dark, so no face shows through
        soft = im.resize((W // 8, H // 8), Image.BILINEAR).filter(ImageFilter.GaussianBlur(2)).resize((W, H), Image.BILINEAR)
        im.alpha_composite(fade(soft.convert("RGBA"), al))
    im.alpha_composite(Image.new("RGBA", (W, H), (4, 8, 14, int(190 * al))))
    sh = 12 * (1 - min(1, (u - 0.16) / 0.1)) if u >= 0.16 else 0.0
    paste_at(im, fade(Lr, al), s, W / 2 + sh * math.sin(u * 90), 520, "fx:card")

# ================================================================== A FRAME
EV = []                                             # sound events found while drawing (stamps etc.)
def scene_pic(i, T):
    KT.NOW[0] = T; s = SCENES[i]; c = SC.Ctx(s, T, scene_end(i)); return s["fn"](T - s["start"], c).convert("RGBA")
def frame(T, check=None):
    BOX.clear(); i = scene_idx(T); trans = None
    s = SCENES[i]; tl = TRLEN.get(s.get("tr", "cut"), 0.4)
    if i > 0 and s.get("tr") and T < s["start"] + tl / 2: trans = (i - 1, i, s["start"], tl, s["tr"])
    elif i + 1 < len(SCENES) and SCENES[i + 1].get("tr"):
        tl2 = TRLEN.get(SCENES[i + 1]["tr"], 0.4)
        if T > SCENES[i + 1]["start"] - tl2 / 2: trans = (i, i + 1, SCENES[i + 1]["start"], tl2, SCENES[i + 1]["tr"])
    if trans:
        a, b, t0, tl, kind = trans; p = min(1, max(0, (T - (t0 - tl / 2)) / tl))
        A = scene_pic(a, min(T, t0 - 1e-3)); Bm = scene_pic(b, max(T, t0)); BOX.clear()
        im = transition(kind, A, Bm, p, T)
    else:
        im = scene_pic(i, T)
    hide = SCENES[i].get("nobar") and not trans
    top_bar(im, T, hidden=bool(SCENES[trans[0] if p < 0.5 else trans[1]].get("nobar")) if trans else bool(hide))   # v5: no one-frame bar flash between two bar-free scenes
    caption(im, T, hidden=card_at(T) is not None or SCENES[i].get("nocap", False))
    chapter_card(im, T)
    if VARIANT == "B": clock(im, T, hidden=SCENES[i].get("nocap", False) or card_at(T) is not None)
    if check is not None and not trans: check.append((T, SCENES[i]["name"], problems(), dict(BOX)))
    return im.convert("RGB")

def problems():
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
        if c == "caption" and (x0 < SAFE[0] or x1 > SAFE[2] or y1 > SAFE[3] + 4): bad.append(f"{k_} outside title-safe")
        if c == "label" and (x0 < -2 or x1 > W + 2 or y0 < -2 or y1 > H + 2): bad.append(f"{k_} off screen ({x0:.0f},{y0:.0f},{x1:.0f},{y1:.0f})")
        if c == "head" and (y0 < -2 or x0 < -2 or x1 > W + 2): bad.append(f"{k_} cut off by the frame edge")
    return bad

# ================================================================== RENDER (motion blur on transitions and fast moves)
def blurry(T):
    i = scene_idx(T)
    for j in (i, i + 1):
        if 0 < j < len(SCENES) and SCENES[j].get("tr"):
            tl = TRLEN.get(SCENES[j]["tr"], 0.4); t0 = SCENES[j]["start"]
            if t0 - tl / 2 - 0.03 <= T <= t0 + tl / 2 + 0.03: return True
    return SC.fast(T)
NS, SHUT = 4, 0.8
def render_frame(fi):
    T = fi / FPS; SC.EVENTS.clear()
    if blurry(T) and "--noblur" not in ARGS:
        acc = None
        for k in range(NS):
            t = T + ((k + 0.5) / NS - 0.5) * SHUT / FPS
            a = np.asarray(frame(min(max(0.0, t), TOTAL - 1e-3)), np.float32); acc = a if acc is None else acc + a
        out = (acc / NS + 0.5).clip(0, 255).astype(np.uint8).tobytes()
    else: out = frame(T).tobytes()
    return out, list(SC.EVENTS)

def render(out, width=W, start=0):
    N = int(round(TOTAL * FPS)); hgt = width * 9 // 16
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-"]
    if width != W: cmd += ["-vf", f"scale={width}:{hgt}"]
    cmd += ["-c:v", "libx264", "-preset", "medium", "-crf", "17" if width == W else "24", "-pix_fmt", "yuv420p", out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE); events = []
    with Pool(int(_arg("--procs", "4"))) as pool:
        for n, (by, ev) in enumerate(pool.imap(render_frame, range(start, N), chunksize=3), start):
            p.stdin.write(by); events += [(round(n / FPS, 3),) + tuple(e) for e in ev]
            if n % 300 == 0: print(f"   frame {n}/{N}", flush=True)
    p.stdin.close(); p.wait(); return events

def cues():
    """Everything the sound mix needs, from the same tables (no hand placing)."""
    tr = [dict(t=s["start"], kind=s["tr"], name=s["name"]) for s in SCENES[1:] if s.get("tr")]
    cards = [dict(t=a, name=CARD[n][3]) for n, (a, b, _, _) in CARD.items()]
    return dict(total=TOTAL, transitions=tr, cards=cards, title=TITLE_AT, hits=SC.HITS(), scenes=[(s["start"], s["name"]) for s in SCENES])

if __name__ == "__main__":
    os.makedirs(SCRATCH, exist_ok=True)
    print(f"total {TOTAL:.1f} s, {len(SCENES)} scenes; longest scene {max(scene_end(i) - s['start'] for i, s in enumerate(SCENES)):.1f} s")
    if "--list" in ARGS:
        for i, s in enumerate(SCENES): print(f"{s['start']:7.2f} {scene_end(i) - s['start']:5.1f}s {s.get('tr') or '-':9s} {s['name']}")
        sys.exit()
    if "--still" in ARGS:
        for t in [float(a) for a in ARGS[ARGS.index("--still") + 1:] if not a.startswith("--")]:
            out = []; im = frame(t, out); fn = f"{SCRATCH}/still_{t:06.2f}.jpg"; im.save(fn, quality=90); print(fn, out[0][1:3] if out else "(transition)")
        sys.exit()
    if "--sheet" in ARGS:
        ims = []
        def mid(i): return SCENES[i]["start"] + (scene_end(i) - SCENES[i]["start"]) * 0.7
        for i, s in enumerate(SCENES):
            t = min(mid(i), scene_end(i) - 0.35); out = []; im = frame(t, out); ims.append((s["name"], t, im))
            print(f"{s['name']:28s} @ {t:6.2f}s:", (out[0][2] or "ok") if out else "(transition)")
        w_, h_, g = 384, 216, 12; cols = 6; rows = (len(ims) + cols - 1) // cols
        Sh = Image.new("RGB", (cols * w_ + (cols + 1) * g, rows * (h_ + 40) + g), (235, 235, 238)); d = ImageDraw.Draw(Sh)
        for n, (nm, t, im) in enumerate(ims):
            x = g + (n % cols) * (w_ + g); y = g + (n // cols) * (h_ + 40); Sh.paste(im.resize((w_, h_), Image.LANCZOS), (x, y))
            d.text((x + 4, y + h_ + 6), f"{nm[:22]} {int(t // 60)}:{t % 60:05.2f}", font=PX(18), fill=INK)
        Sh.save(f"{SCRATCH}/sheet.jpg", quality=86); print(f"{SCRATCH}/sheet.jpg"); sys.exit()
    if "--check" in ARGS:
        N = int(round(TOTAL * FPS)); step = int(_arg("--step", "3"))
        def _chk(fi):
            out = []; frame(fi / FPS, out); return out[0] if out else None
        with Pool(4) as p: res = [r for r in p.map(_chk, range(0, N, step), chunksize=4) if r]
        per = {}
        for T, nm, bad, box in res:
            e = per.setdefault(nm, [0, 0, {}]); e[0] += 1
            if bad: e[1] += 1
            for b in bad: e[2].setdefault(b, []).append(round(T, 2))
        tot = sum(e[0] for e in per.values()); totb = sum(e[1] for e in per.values())
        for nm, (n, nb, d_) in per.items():
            if nb:
                print(f"{nm}: {n} frames, {nb} with problems")
                for b, ts in d_.items(): print(f"    {b}: {len(ts)} frames, {ts[0]}..{ts[-1]} s")
        print(f"CHECKED {tot} frames (every {step}th, transitions skipped): {totb} with problems"); sys.exit()
    if "--cues" in ARGS:
        c = cues(); c["events"] = []; json.dump(c, open(REC + "/events.json", "w"), indent=1); print("cues written"); sys.exit()
    if "--picture" in ARGS:
        ev = render(REC + "/picture" + _arg("--tag", "") + ".mp4", width=int(_arg("--width", str(W))), start=int(_arg("--from", "0")))
        c = cues(); c["events"] = ev; json.dump(c, open(REC + "/events" + _arg("--tag", "") + ".json", "w"), indent=1); print("picture done", TOTAL); sys.exit()
