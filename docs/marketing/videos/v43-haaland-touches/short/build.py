"""v43 SHORT: "Why does Haaland barely touch the ball?" in the locked knowitball-explainer style (9 Dec 2026).
9:16, 1080x1920, both versions exactly 43.0 s. V43=A (curiosity hook, white Tifo captions) / V43=B ("explained in 43
seconds", dark captions, the stopwatch pill). Everything after the hook is the same. Points to the YouTube long form.

The locked helpers (3D men, labels, stamps, transitions, the overlap check) come from _b7.py, a frozen copy of
v31-cunha-slip/build7.py. This file holds the script, the timing and the scenes.

The voice is a GUIDE voice (Axell). Harry's own recording replaces it: put his wavs + durs.json + words.json in
.recordings/v43/short/<V>/vo (same names; prep.py makes them from any take) and run again; every time follows the voice.

  V43=A python3 build.py --still 1.0 5.2     # full-size stills to the scratch folder
  V43=A python3 build.py --sheet             # one still per line + the overlap check on them
  V43=A python3 build.py --check             # the overlap check on every 3rd frame
  V43=A python3 build.py --render            # frames piped straight into ffmpeg (no PNGs kept) -> <V>/picture.mp4
Photos (press/Commons photos) stay in .recordings, never in git."""
import json, math, os, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HERE, "../../../../.."))
sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(REPO, "docs/marketing/videos/v31-cunha-slip"))
sys.path.insert(0, os.path.join(REPO, "docs/marketing/videos/_shared"))
os.environ["V31"] = "A"; os.environ.setdefault("V31_NONUDGE", "1")
import _b7 as B
import kit
from fig3d import Cam, pose, ease
from poses import *
from _b7 import (W, H, PX, WHITE, DARK, GREEN, RED, YEL, INK, LABEL_DARK, GX, SAFE_T, CAP_MAX, BOX, reg, put, problems, sstep, eout,
                 _fade, pad, sized, trim, clean, outline, outline2, silhouette, fit_q, mix7, skeleton7, run_pose, striker, contact_spot,
                 keeper_at, scene3d, label, stamp, illus, arrow, dotted, pitch_real, blank, real_ball, ball_icon, TC, stopwatch, pop)

FPS = 30
VARIANT = os.environ.get("V43", "A")
ROOT = REPO + "/.recordings/v43/short"
WK = ROOT + "/" + VARIANT
SCRATCH = os.environ.get("V43_SCRATCH", "/tmp/claude-0/-home-user/85a6ee5b-2dbc-5959-9ee1-2336d970dacf/scratchpad/v43s")

# ================================================================== THE SCRIPT (caption text; "|" = caption blocks, "/" = 2 lines)
TEXT = {
    "hA": "Haaland touched the ball / 24 times at the Camp Nou… | so how does he keep / winning Golden Boots?",
    "hB": "This is the Haaland paradox, | explained in 46 seconds.",
    "l2": "Against Barcelona, / Haaland only had 24 touches. | And one of them / was the goal. | And it's something we see / from him again and again.",
    "l3": "The magnet. | Before he even touches it, | two defenders / bend toward him. | That leaves a gap / behind them.",
    "l4": "Doku's chance / in the 52nd minute. | Cherki's in the 88th. | Both came / from his passes.",
    "l5": "One touch. | Every extra touch gives / a defender time to close. | So he hits it first time. | In his first / Premier League season, | 28 of his first 33 goals / were one touch.",
    "l6": "But it only works / if the ball comes. | In Madrid in March, / it never did. | 10 touches. 0 shots.",
    "l7": "And one of the best strikers / ever did it too.",
    "l8": "Ruud van Nistelrooy. | 95 Premier League goals. | Only one from / outside the box.",
    "l9": "So that's how Haaland / keeps up with Europe's elite… | on about as many touches / as a goalkeeper. | Full breakdown on YouTube.",
}
EST = dict(hA=4.45, hB=3.39, l2=4.09, l3=5.27, l4=4.83, l5=9.14, l6=4.49, l7=1.64, l8=3.62, l9=3.52)
LINES = ["hA" if VARIANT == "A" else "hB", "l2", "l3", "l4", "l5", "l6", "l7", "l8", "l9"]
USE_EST = os.environ.get("V43_EST") == "1"
def _voice_file(name):
    for p in (WK + "/vo/" + name, WK + "/" + name):
        if not USE_EST and os.path.exists(p): return p
DUR = dict(EST)
if _voice_file("durs.json"): DUR.update({k: v for k, v in json.load(open(_voice_file("durs.json"))).items() if k in DUR})
VOICE = sum(DUR[k] for k in LINES)
CARDS = {}
PRE9, POST9 = 0.4, 0.4            # the last line gets room (skill section 6)
TOTAL, TAIL = float(os.environ.get("V43_TOTAL", "46.0")), 0.3
BREATH = {} if VARIANT == "A" else {"l7": 0.3, "l8": 0.3}
if VARIANT == "B": BREATH["l2"] = max(0.0, round(3.386 - DUR["hB"], 3))   # v3: the shorter "Haaland paradox" hook keeps every later time as v2 (the gap sits after hB)
if VARIANT == "B": PRE9, POST9 = 0.4, 0.5
HOLD = TOTAL - VOICE - sum(BREATH.values()) - PRE9 - POST9 - TAIL
if HOLD < 0.3: print(f"!! {VARIANT} voice is {VOICE:.2f} s: only {HOLD:.2f} s left for the celebration hold", file=sys.stderr)
START = {}; SS = {}; t = 0.0
for k in LINES:
    if k in CARDS: SS[k] = t; t += BREATH.get(k, 0.0)
    else: t += BREATH.get(k, 0.0); SS[k] = t
    if k == "l9": t += PRE9
    START[k] = t; t += DUR[k] + (HOLD if k == "l8" else 0.0)
T_TAIL = t + POST9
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
    ws = WORDS[k][0]
    if k in _WJ and len(_WJ[k]) == len(ws): return [float(x[1]) for x in _WJ[k]]
    if k in _WJ: print(f"!! {k}: words.json has {len(_WJ[k])} words, caption has {len(ws)}", file=sys.stderr)
    wt = [len(w) + 2 for w in ws]; tot = sum(wt); acc = 0.0; out = []
    for x in wt: out.append(DUR[k] * acc / tot); acc += x
    return out
WT = {k: word_times(k) for k in TEXT}
def wtime(k, word, nth=0):
    hits = [t for w, t in zip(WORDS[k][0], WT[k]) if w.lower().strip(".,:…").startswith(word.lower())]
    return hits[min(nth, len(hits) - 1)] if hits else 0.0

# ================================================================== kits, shirts, photos, icons
SKY_BLUE = (108, 172, 222)
B.KITS["haaland"] = dict(look="haaland", shirt=SKY_BLUE, shorts=(250, 250, 250), socks=SKY_BLUE, skin=(236, 198, 172), hair=(226, 198, 138), boots=(250, 214, 60))
B.KITS["rvn"] = dict(look="rvn", shirt=(214, 30, 42), shorts=(250, 250, 250), socks=(26, 26, 30), skin=(222, 176, 148), hair=(46, 32, 24), boots=(250, 250, 250))
B.KITS["def"] = dict(shirt=(150, 26, 62), shorts=(26, 44, 112), socks=(150, 26, 62), skin=(196, 150, 120), hair=(36, 26, 20), boots=(20, 20, 20))
B.KITS["def2"] = dict(B.KITS["def"], skin=(150, 104, 76), hair=(20, 16, 12))
for nm, col, num in (("haaland", (14, 34, 74), "9"), ("rvn", (255, 255, 255), "10"), ("def1", (255, 214, 90), "5"), ("def2", (255, 214, 90), "4"),
                     ("defm", (255, 214, 90), "3")):
    B.SHIRT_TXT[nm] = (col, num)
KIT_OF = {"haaland": "haaland", "rvn": "rvn", "def1": "def", "def2": "def2", "defm": "def", "keeper": "keeper"}
def men(*items): return [(J, B.KITS[KIT_OF[n]], n) for J, n in items]

PH = REPO + "/.recordings/statics/photos/"; PH2 = ROOT + "/photos/"
RH = clean(trim(Image.open(PH2 + "cut_haaland_fullbody.png").convert("RGBA")))   # full body (v2, Harry)
RR = clean(trim(Image.open(PH2 + "cut_rvn_birefnet-general.png").convert("RGBA")))
HHEAD = Image.open(PH + "heads/Haaland.png").convert("RGBA")
def _fade_bottom(L, n):
    a = np.array(L); n = min(n, a.shape[0]); a[-n:, :, 3] = (a[-n:, :, 3] * np.linspace(1, 0, n)[:, None] ** 1.3).astype(np.uint8); return Image.fromarray(a)
def head_icon():
    L = HHEAD.resize((104, 104), Image.LANCZOS); m = Image.new("L", L.size, 0); ImageDraw.Draw(m).ellipse([2, 2, 101, 101], fill=255)
    L.putalpha(Image.fromarray(np.minimum(np.array(L.getchannel("A")), np.array(m)))); return outline(pad(L, 6), 4)
def magnet_icon():
    return _magnet_big().resize((86, 86), Image.LANCZOS)
def _magnet_big():
    L = Image.new("RGBA", (130, 130), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.arc([18, 8, 112, 102], 180, 360, fill=RED, width=28); d.rectangle([18, 54, 46, 96], fill=RED); d.rectangle([84, 54, 112, 96], fill=RED)
    d.rectangle([18, 82, 46, 108], fill=(235, 235, 240)); d.rectangle([84, 82, 112, 108], fill=(235, 235, 240))
    return outline(L.crop(L.getbbox()), 4, DARK)
def one_icon():
    L = Image.new("RGBA", (190, 120), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    # a boot (side on, toe to the right) with the ball at its toe, and the little green "1" on the ball
    boot = [(8, 40), (40, 40), (48, 58), (92, 66), (112, 76), (114, 92), (8, 92)]
    d.polygon(boot, fill=(250, 214, 60), outline=DARK, width=5); d.rectangle([8, 22, 40, 44], fill=(250, 214, 60), outline=DARK, width=5)
    d.rectangle([8, 90, 116, 100], fill=WHITE, outline=DARK, width=4)
    for sx in (20, 46, 70, 96): d.rectangle([sx, 100, sx + 10, 110], fill=DARK)
    for lx in (56, 68, 80): d.line([(lx, 60), (lx + 6, 52)], fill=WHITE, width=4)
    b = ball_icon(56); L.paste(b, (116, 48), b)
    d.rounded_rectangle([140, 2, 186, 58], radius=12, fill=GREEN, outline=DARK, width=4); d.text((151, -2), "1", font=PX(50), fill=WHITE)
    L = L.crop(L.getbbox()); return L.resize((int(L.width * 0.72), int(L.height * 0.72)), Image.LANCZOS)
def _myst():
    S = outline(pad(silhouette(sized(RR, 100))), 5); qx, qy, g = fit_q(S, margin=2, top=60)
    S = S.copy(); S.alpha_composite(g, (int(qx), int(qy))); return S
ICONS = {"h": head_icon(), "r1": magnet_icon(), "r2": one_icon(), "mystery": _myst(), "rvn": outline(pad(sized(RR, 100)), 5)}

# ================================================================== the bar + pill (as build7, our icons and names)
LOGO_NAME = "KNOWITBALL"
CHAP_K = [LINES[0], "l3", "l5", "l7"]
BAR_Y = SAFE_T + 96
def bar_state(T):
    if T > T_TAIL and TAIL > 0:
        q = sstep(0, 1, (T - T_TAIL) / TAIL); return TOTAL * (1 - q), q > 0.5
    return min(T, TOTAL), False
T_ZERO = T_TAIL - 0.2
T_CLICK = 0.16
def clock_rem(T):
    if T >= T_ZERO: return 0
    return min(int(TOTAL), max(0, math.ceil((T_ZERO - T) * TOTAL / T_ZERO - 1e-6)))
def clock_ticks():
    t_end = START[LINES[0]] + DUR[LINES[0]]
    out = [T_ZERO * (1 - n / TOTAL) for n in range(1, int(TOTAL))]
    return sorted(t for t in out if t >= t_end - 0.05)
def pill_anim(T):
    if T < 0.3:
        y = -90 * (1 - eout(T / 0.16)) + (10 * math.sin(math.pi * (T - 0.16) / 0.14) if T > 0.16 else 0.0)
        return min(1.0, eout(T / 0.16)), y, 0.0
    if T >= T_TAIL: q = eout((T - T_TAIL) / max(0.05, TAIL - 0.06)); return 1.0 - q, -40 * q, 0.0
    if T >= T_ZERO: return 1.06, 0.0, 7 * math.sin((T - T_ZERO) * 70)
    return 1.0, 0.0, 0.0
def bar(im, T):
    d = ImageDraw.Draw(im); X0, X1, Y = 90, 990, BAR_Y; Lw = X1 - X0
    Tb, reset = bar_state(T); named = T >= START["l8"] and not reset
    labs = ["24 touches", "Magnet", "One touch", "Van Nistelrooy" if named else "?"]
    ics = [ICONS["h"], ICONS["r1"], ICONS["r2"], ICONS["rvn"] if named else ICONS["mystery"]]
    ct = [0.0] + [SS[k] for k in CHAP_K[1:]]
    cur = max(i for i in range(4) if Tb >= ct[i] or i == 0)
    labs = [lab if (Tb >= ct[i] or i == 0) else "?" for i, lab in enumerate(labs)]
    d.rounded_rectangle([X0 - 6, Y - 6, X1 + 6, Y + 40], radius=23, fill=DARK); d.rounded_rectangle([X0, Y, X1, Y + 34], radius=17, fill=(54, 60, 72))
    fx = X0 + Lw * min(1, Tb / TOTAL); d.rounded_rectangle([X0, Y, max(X0 + 34, fx), Y + 34], radius=17, fill=GREEN)
    for i, (c, lab) in enumerate(zip(ct, labs)):
        cx = X0 + Lw * c / TOTAL
        if i:
            pr = 0.0
            if not reset and 0 <= Tb - c < 0.45: pr = abs(math.sin(math.pi * (Tb - c) / 0.45))
            if pr > 0: rr = 13 + 13 * pr; d.ellipse([cx - rr - 6, Y + 17 - rr - 6, cx + rr + 6, Y + 17 + rr + 6], fill=GREEN)
            r0 = 13 + 5 * pr; d.ellipse([cx - r0, Y + 17 - r0, cx + r0, Y + 17 + r0], fill=WHITE if Tb >= c else (120, 128, 142), outline=DARK, width=4)
        nx = X0 + Lw * (ct[i + 1] if i + 1 < 4 else TOTAL) / TOTAL; on = i == cur
        sz = (30 if on else 24) if lab != "?" else 38; f = PX(sz)
        while d.textlength(lab, font=f) > (nx - cx) + 30 and sz > 18: sz -= 1; f = PX(sz)
        w = d.textlength(lab, font=f); tx = min(W - 12 - w, (cx + nx) / 2 - w / 2)
        sl = 0.0
        if i and not reset and 0 <= Tb - c < 0.3: sl = 1 - eout((Tb - c) / 0.3)      # the name slides in under the bar
        d.text((tx + 40 * sl, Y + 48), lab, font=f, fill=GREEN if (on and sl > 0) else (WHITE if on else (170, 178, 190)), stroke_width=4, stroke_fill=DARK)
    ic = ics[cur]; icx = min(max(fx, X0 + 60), X1 - 40); icy = Y + 16 - ic.height * 0.42
    kit.paste_at(im, ic, 1, icx, icy); top = icy - ic.height / 2
    py = Y + 100
    if VARIANT == "A":
        fn = PX(40); nw = d.textlength(LOGO_NAME, font=fn); pw = nw + 60; px = W / 2 - pw / 2
        d.rounded_rectangle([px, py, px + pw, py + 64], radius=32, fill=DARK); d.text((px + 30, py + 6), LOGO_NAME, font=fn, fill=WHITE)
    else:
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

# ---------------------------------------------------------------- REASON cards (as build7)
CARD_Y = 1390
CARD_IN, CARD_OUT = 0.14, 0.13
def card_window(k): return SS[k] - 0.1, min(START[k] + 0.75, SS[k] + 0.95)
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
        d.rectangle([x0 + 12, 12, x0 + bw + 12, bh + 12], fill=(0, 0, 0, 110))
        d.rectangle([x0, 0, x0 + bw, bh], fill=WHITE); d.rectangle([x0, 0, x0 + 26, bh], fill=GREEN)
        d.text((x0 + 26 + (bw - 26 - w1) / 2, bh / 2 - 98), top, font=f1, fill=INK)
        sx = (Wd - sw) // 2; sy = bh + 10
        d.rectangle([sx, sy, sx + sw, sy + sh], fill=GREEN); d.text((sx + 35, sy + sh / 2 - 46), sub, font=f2, fill=WHITE)
        _CARDL[k] = L.rotate(-2.5, expand=True, resample=Image.BICUBIC)
    return _CARDL[k]
def chapter_card(im, T):
    c = card_at(T)
    if not c: return
    k, u, span = c; L = card_layer(k)
    if u < CARD_IN: q = u / CARD_IN; s = 1.6 - 0.68 * eout(q); al = min(1.0, q * 2.5)
    elif u < CARD_IN + 0.08: s = 0.92 + 0.08 * eout((u - CARD_IN) / 0.08); al = 1.0
    elif u > span - CARD_OUT: q = (u - (span - CARD_OUT)) / CARD_OUT; s = 1.0 + 0.12 * q; al = 1.0 - q
    else: s = 1.0; al = 1.0
    sh = 14 * (1 - min(1, (u - CARD_IN) / 0.1)) if u >= CARD_IN else 0.0
    if al < 1.0: L = L.copy(); L.putalpha(L.getchannel("A").point(lambda v: int(v * al)))
    kit.paste_at(im, L, s, W / 2 + sh * math.sin(u * 90), CARD_Y)

# ---------------------------------------------------------------- captions (Tifo boxes, spoken word green)
CAP_Y = 1290   # 40 px lower than v1; a two-line block rises so its bottom stays at 1440
CAPY = {}
def caption(im, T):
    k = None
    for kk in LINES:
        if START[kk] - 0.02 <= T < scene_end(kk): k = kk
    if k is None or T > T_TAIL: return
    tt = T - START[k]; ws, blocks = WORDS[k]; ts = WT[k]
    idx = max([i for i, t0 in enumerate(ts) if tt >= t0 - 0.03] or [0])
    spoken = tt <= DUR[k] + 0.05
    blk = next(b for b in blocks if idx in [i for ln in b for i in ln])
    if k == LINES[0] and tt < 0.22: return
    if k == "l8" and tt > _tp(): return
    if k == "l8" and tt < REV + REV_TR / 2: return
    if card_at(T): return
    d = ImageDraw.Draw(im); dark = VARIANT == "B"; y0 = CAPY.get(k, CAP_Y)
    for li, ln in enumerate(blk):
        size = 62; f = PX(size); txt = " ".join(ws[i] for i in ln)
        while d.textlength(txt, font=f) > 950: size -= 2; f = PX(size)
        w = d.textlength(txt, font=f); x = W / 2 - w / 2; y = min(y0, CAP_MAX - 86 - 92 * (len(blk) - 1)) + li * 92
        box = (x - 24, y - 10, x + w + 24, y + 86); d.rectangle(box, fill=LABEL_DARK if dark else WHITE); reg(f"caption:{li}", box)
        for i in ln:
            wd = ws[i]; ww = d.textlength(wd, font=f); on = (i == idx and spoken)
            if dark:
                if on: d.rectangle([x - 6, y + 76, x + ww + 6, y + 84], fill=GREEN)
                d.text((x, y), wd, font=f, fill=WHITE)
            else: d.text((x, y), wd, font=f, fill=(20, 150, 70) if on else INK)
            x += d.textlength(wd + " ", font=f)

# ================================================================== real photos: hook, tease, reveal, end
PL_TOP = BAR_Y + 100 + 64 + 26; FEET = 1190
_CUT = {}
HH, RH_H = 672, 640                   # Haaland (half body, bottom faded) and Van Nistelrooy (full body) heights
def cut(name):
    if name not in _CUT:
        if name == "haaland": _CUT[name] = outline2(pad(sized(RH, HH), 12))
        elif name == "rvn": _CUT[name] = outline2(pad(sized(RR, RH_H), 12))
        elif name == "sil": _CUT[name] = outline2(pad(silhouette(sized(RR, RH_H)), 12))
    return _CUT[name]
def real_pair(im, drop=1.0, slide=0.0, other="none", fill=0.0, q=True, lift=0.0, o_out=0.0, hslide=None, mshift=0.0):
    hc = cut("haaland"); cx = 540 - 250 * (slide if hslide is None else hslide)
    yb = FEET + 40 - hc.height
    y = -hc.height + (yb + hc.height) * drop - (yb + hc.height) * lift
    if drop < 1:
        for k in range(1, 4): im.alpha_composite(_fade(hc, 0.2 / k), (int(cx - hc.width / 2), int(y - k * 80)))
    if y + hc.height > 0 and cx + hc.width / 2 > 0: put(im, hc, cx - hc.width / 2, y, "body:haaland_photo" if drop >= 1 and lift <= 0 else "fx:moving")
    if other == "none" or slide <= 0: return
    S = cut("sil"); R = cut("rvn")
    mx = W + 10 - (W + 10 - (800 - S.width / 2)) * slide + (W + 40 - (800 - S.width / 2)) * o_out + mshift; my = FEET - S.height + 12
    if other == "real": put(im, R, mx, my, "body:rvn_photo"); return
    put(im, S, mx, my, "body:rvn_sil")
    if fill > 0:
        m = Image.new("L", R.size, 0); ImageDraw.Draw(m).rectangle([0, int(R.height * (1 - fill)), R.width, R.height], fill=255)
        m = m.filter(ImageFilter.GaussianBlur(18)); Rm = R.copy(); Rm.putalpha(Image.fromarray(np.minimum(np.array(R.getchannel("A")), np.array(m))))
        im.alpha_composite(Rm, (int(mx), int(my)))
    if q:
        qx, qy, qL = fit_q(S); im.alpha_composite(qL, (int(mx + qx), int(my + qy))); reg("label:?", (mx + qx, my + qy, mx + qx + qL.width, my + qy + qL.height))

DROP0 = 0.35
def S_hook(u):
    im = pitch_real(); k = LINES[0]
    drop = DROP0 + (1 - DROP0) * eout(u / 0.25)
    ts = wtime(k, "so") if k == "hA" else wtime(k, "explained")
    slide = eout((u - ts + 0.05) / 0.35) if u >= ts - 0.05 else 0.0
    real_pair(im, drop, slide, other="sil")
    if k == "hA" and u > wtime(k, "24") - 0.05:   # the number the hook is about
        stamp(im, "24 TOUCHES", u - wtime(k, "24") + 0.05, 300 if slide < 0.5 else 290, 1105, size=60, bg=YEL, fg=INK, rot=-4, name="hook24")
    return im
def S_tease(u):
    im = pitch_real(); real_pair(im, 1.0, eout(u / 0.3), other="sil"); return im
def yt_tag(im, a=1.0):
    if a <= 0.02: return
    f = PX(34); t = "FULL VIDEO ON YOUTUBE"; m = ImageDraw.Draw(Image.new("L", (1, 1))); tw = m.textlength(t, font=f)
    L = Image.new("RGBA", (int(tw) + 130, 70), (0, 0, 0, 0)); d = ImageDraw.Draw(L)
    d.rounded_rectangle([0, 0, L.width - 1, 69], radius=18, fill=(220, 24, 30), outline=WHITE, width=4)
    d.rounded_rectangle([20, 17, 70, 53], radius=10, fill=WHITE); d.polygon([(38, 25), (38, 45), (56, 35)], fill=(220, 24, 30))
    d.text((88, 12), t, font=f, fill=WHITE)
    L = _fade(L, a); x = W / 2 - L.width / 2; y = 1400
    im.alpha_composite(L, (int(x), int(y))); reg("label:yt", (x, y, x + L.width, y + 70))
def S_end(u):
    im = pitch_real(); q = sstep(0, 1, (u - DUR["l9"] - POST9) / TAIL) if TAIL > 0 else 0.0
    real_pair(im, 1.0 - (1 - DROP0) * q, 1.0, other="real", o_out=q, hslide=1.0 - q)
    yt_tag(im, min(1, (u - wtime("l9", "full") - 0.03) / 0.15) * (1 - q) if u > wtime("l9", "full") + 0.03 else 0.0)
    return im

# ================================================================== l2: the setup, two nets (24 touches / 1 goal)
_BALLS = {}
def ballimg(r):
    if r not in _BALLS: _BALLS[r] = real_ball(r)
    return _BALLS[r]
def net(im, x0, y0, w, h, balls, title, num, col, r):
    d = ImageDraw.Draw(im)
    for i in range(0, w, 26): d.line([(x0 + i, y0), (x0 + i + 10, y0 + h)], fill=(200, 205, 215), width=2)
    for j in range(0, h, 26): d.line([(x0, y0 + j), (x0 + w, y0 + j)], fill=(220, 220, 230), width=2)
    d.rectangle([x0 - 14, y0 - 14, x0 + w + 14, y0], fill=WHITE); d.rectangle([x0 - 14, y0, x0, y0 + h], fill=WHITE); d.rectangle([x0 + w, y0, x0 + w + 14, y0 + h], fill=WHITE)
    Bl = ballimg(r); bw = Bl.width - 6; cols = max(1, (w - 10) // bw)
    for i, pr in enumerate(balls):
        r_, c_ = divmod(i, cols); x = x0 + 8 + c_ * bw if cols > 1 else x0 + w / 2 - Bl.width / 2; y = y0 + h - Bl.height - r_ * (bw - 6)
        y = y - (1 - eout(pr)) * 520; im.paste(Bl, (int(x), int(y)), Bl)
    f = PX(44); tw = d.textlength(title, font=f); d.text((x0 + w / 2 - tw / 2, y0 - 90), title, font=f, fill=WHITE, stroke_width=5, stroke_fill=DARK)
    reg("label:" + title, (x0 + w / 2 - tw / 2, y0 - 90, x0 + w / 2 + tw / 2, y0 - 30))
    f = PX(120); tw = d.textlength(num, font=f); d.text((x0 + w / 2 - tw / 2, y0 + h + 6), num, font=f, fill=col, stroke_width=8, stroke_fill=DARK)
    reg("label:num " + title, (x0 + w / 2 - tw / 2, y0 + h + 32, x0 + w / 2 + tw / 2, y0 + h + 142))
# 24 illustrative touch spots (lateral m, depth m from the goal line): most in and around the box, a few dropping deep.
# NOT his real touch positions (we do not have them): the shot carries the ILLUSTRATION tag.
TOUCHES = [(-3, 12), (6, 9), (-8, 15), (2, 6), (10, 17), (-1, 20), (-12, 11), (4, 14), (-5, 7), (14, 24), (0, 27), (-9, 24),
           (7, 19), (-4, 16), (11, 8), (-15, 19), (3, 23), (-2, 10), (8, 26), (-7, 21), (5, 4.5), (-11, 25), (12, 13), (1, 8.5)]
GOAL_I = 23
def S_setup(u):
    im = blank().convert("RGBA"); k = "l2"; P = topdown(im, S=17, GY=780); d = ImageDraw.Draw(im)
    t0 = 0.15; t1 = wtime(k, "touches") + 0.35; tg = wtime(k, "goal") - 0.1
    step = (t1 - t0) / 24; n = sum(1 for i in range(24) if u >= t0 + i * step)
    for i in range(n):
        pr = eout(min(1, (u - t0 - i * step) / 0.15)); x, y = P(*TOUCHES[i]); r = 17 * (0.4 + 0.6 * pr)
        goal = i == GOAL_I and u >= tg
        if goal: rr = 30 + 6 * math.sin((u - tg) * 9); d.ellipse([x - rr, y - rr, x + rr, y + rr], outline=YEL, width=7)
        d.ellipse([x - r, y - r, x + r, y + r], fill=YEL if goal else SKY_BLUE, outline=DARK, width=5)
    reg("fx:dots", (P(-16, 4)[0], P(0, 4)[1], P(16, 34)[0], P(0, 34)[1]))
    if u >= tg: gx, gy = P(*TOUCHES[GOAL_I]); stamp(im, "GOAL", (u - tg) * 1.3, gx + 140, gy - 10, size=46, bg=YEL, fg=INK, rot=-4, name="goal")
    label(im, "Barcelona 2-1 Man City", W / 2, 590, size=46, name="title")
    label(im, f"Haaland's touches: {n}", W / 2, 660, size=44, bg=DARK if n < 24 else GREEN, name="count")
    illus(im, y=1170); return im

# ================================================================== l3: Reason 1, THE MAGNET (3D)
STAND = pose(pitch=3, Lf=4, Lk=8, Rf=-2, Rk=6, Lab=6, Rab=6, aLf=6, aLab=12, aLe=-18, aRf=6, aRab=12, aRe=-18)
JOCKEY = pose(pitch=14, Lf=24, Lab=12, Lk=40, Rf=8, Rab=12, Rk=34, aLf=18, aLab=30, aLe=-35, aRf=18, aRab=30, aRe=-35)
def yaw_to(a, b): return math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))
def lerp2(a, b, t): return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
H_A, H_B = (-19.0, 3.8), (-19.0, -1.2)
D1_A, D1_B = (-12.0, -0.8), (-15.0, -2.4)
D2_A, D2_B = (-12.0, 3.2), (-14.9, 0.3)
GAP = (-10.8, 2.6)
def ground_ring(d, cam, c, r, col, w=8, n=40, fill=None):
    pts = [cam.p([c[0] + r * math.cos(2 * math.pi * i / n), 0.02, c[1] + r * math.sin(2 * math.pi * i / n)])[:2] for i in range(n + 1)]
    if fill: d.polygon(pts, fill=fill)
    d.line(pts, fill=DARK, width=w + 6); d.line(pts, fill=col, width=w); return pts
def magnet_state(m, u):
    hp = lerp2(H_A, H_B, m); p1 = lerp2(D1_A, D1_B, ease(m)); p2 = lerp2(D2_A, D2_B, ease(m))
    hpose = mix7(run_pose(u, 1.25), STAND, sstep(0.85, 1.0, m))
    Hj = skeleton7(hpose, hp, yaw=-90 + 70 * sstep(0.85, 1.0, m))
    dpose = lambda ph: mix7(mix7(run_pose(u + ph, 1.0), JOCKEY, 0.55), JOCKEY, sstep(0.8, 1.0, m))
    D1 = skeleton7(dpose(0.0), p1, yaw=yaw_to(p1, hp)); D2 = skeleton7(dpose(0.3), p2, yaw=yaw_to(p2, hp))
    return Hj, D1, D2
MAG_CAM = Cam([-32.0, 14.0, 1.0], [-14.5, 0.0, 1.0], fov=31, cy=890)
def S_magnet(u):
    k = "l3"; t_how = wtime(k, "before"); t_why = wtime(k, "that")
    m = sstep(t_how - 0.1, t_why - 0.1, u)
    Hj, D1, D2 = magnet_state(m, u); cam = MAG_CAM
    im = scene3d(cam, men((D1, "def1"), (D2, "def2"), (Hj, "haaland"))); d = ImageDraw.Draw(im)
    if u >= t_how - 0.1:     # the bend: each defender's path drawn on the grass
        for a, b in ((D1_A, D1_B), (D2_A, D2_B)):
            pts = [cam.p([lerp2(a, b, ease(m * s))[0], 0.02, lerp2(a, b, ease(m * s))[1]])[:2] for s in np.linspace(0, 1, 12)]
            for i in range(len(pts) - 1): dotted(d, pts[i], pts[i + 1], col=YEL, w=6, dash=12, gap=8)
            s0 = cam.p([a[0], 0.02, a[1]]); d.ellipse([s0[0] - 9, s0[1] - 6, s0[0] + 9, s0[1] + 6], fill=YEL, outline=DARK, width=3)
    if u >= t_why - 0.15:    # the gap behind them glows
        g = sstep(t_why - 0.15, t_why + 0.35, u); pul = 1 + 0.06 * math.sin((u - t_why) * 8)
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0)); dl = ImageDraw.Draw(lay)
        ground_ring(dl, cam, GAP, 2.4 * pul * g + 0.01, YEL, w=8, fill=(255, 214, 40, int(80 * g)))
        im.alpha_composite(lay); d = ImageDraw.Draw(im)
        gp = cam.p([GAP[0], 0, GAP[1]]); stamp(im, "THE GAP", (u - t_why - 0.2) * 1.3, min(W - 170, gp[0] + 150), gp[1] + 95, size=52, bg=YEL, fg=INK, rot=-3, name="gap")
    if u < t_why - 0.05:
        if u >= t_how: label(im, "2 defenders bend toward him", W / 2, 588, size=40, name="how2")
    else:
        label(im, "A gap opens behind them", W / 2, 588, size=40, name="why2")
    hh = cam.p(Hj["head"]); label(im, "Haaland", hh[0], hh[1] - 70, size=34, name="hname")
    illus(im, y=636); return im

# ================================================================== l4: the payoff, Doku 52' and Cherki 88' (top-down)
def topdown(im, S=17, GY=760, cold=False):
    d = ImageDraw.Draw(im); CX = W / 2
    P = lambda lat, dep: (CX + lat * S, GY + dep * S)
    c1, c2 = ((40, 74, 116), (46, 84, 128)) if cold else ((44, 132, 62), (50, 144, 68))
    for i in range(12): d.rectangle([60, GY + i * 54 - 54, W - 60, GY + i * 54], fill=c2 if i % 2 else c1)
    Lc = (236, 244, 236); d.line([P(-30, 0), P(30, 0)], fill=Lc, width=5)
    for hw, dp in ((20.16, 16.5), (9.16, 5.5)): d.line([P(-hw, 0), P(-hw, dp), P(hw, dp), P(hw, 0)], fill=Lc, width=5)
    sp = P(0, 11); d.ellipse([sp[0] - 5, sp[1] - 5, sp[0] + 5, sp[1] + 5], fill=Lc)
    r = 9.15 * S; d.arc([sp[0] - r, sp[1] - r, sp[0] + r, sp[1] + r], 37, 143, fill=Lc, width=5)
    g0, g1 = P(-3.66, -1.6), P(3.66, 0); d.rectangle([g0, g1], outline=WHITE, width=7)
    return P
def dot(im, P, xy, col, lab=None, side=1, r=28, name=None):
    d = ImageDraw.Draw(im); x, y = P(*xy); d.ellipse([x - r, y - r, x + r, y + r], fill=col, outline=DARK, width=6)
    if lab:
        f = PX(36); tw = d.textlength(lab, font=f); tx = x - tw / 2; ty = y + r + 4 if side > 0 else y - r - 50
        d.text((tx, ty), lab, font=f, fill=WHITE, stroke_width=5, stroke_fill=DARK); reg("label:" + (name or lab), (tx, ty + 8, tx + tw, ty + 50))
def pass_line(d, a, b, k, col=WHITE, w=9):
    if k <= 0.01: return
    e = (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k); dotted(d, a, e, col=col, w=w)
def S_assists(u):
    k = "l4"; im = blank().convert("RGBA"); P = topdown(im)
    t_min = wtime(k, "52nd"); t_ch = wtime(k, "cherki"); t_both = wtime(k, "both")
    d = ImageDraw.Draw(im)
    hz = (-6.5, 19.0); d1, d2 = (-8.5, 14.5), (-4.5, 15.0)
    run = eout(u / max(0.5, t_min)); doku = lerp2((13.0, 21.0), (1.5, 10.5), run)
    gx = P(1.5, 9.5); ring = 3.4 * 17
    d.ellipse([gx[0] - ring, gx[1] - ring * 0.8, gx[0] + ring, gx[1] + ring * 0.8], outline=YEL, width=7)
    pts = [P(*lerp2((13.0, 21.0), (1.5, 10.5), s)) for s in np.linspace(0, run, 10)]
    if len(pts) > 1: d.line(pts, fill=(170, 210, 240), width=6)
    pass_line(d, P(*hz), P(*doku), sstep(t_min - 0.4, t_min, u))
    if u > t_min: pass_line(d, P(*doku), P(0.6, -0.4), sstep(t_min, t_min + 0.3, u), col=YEL, w=10)
    dot(im, P, d1, B.KITS["def"]["shirt"]); dot(im, P, d2, B.KITS["def"]["shirt"])
    dot(im, P, hz, SKY_BLUE, "Haaland", side=1); dot(im, P, doku, SKY_BLUE, "Doku", side=-1)
    if u > t_min + 0.2: stamp(im, "Doku 52'", u - t_min - 0.2, 200, 930, size=50, bg=GREEN, name="doku")
    if u > t_ch - 0.2:
        ch = (7.5, 19.5); dot(im, P, ch, SKY_BLUE, "Cherki", side=1, name="cherkiname")
        pass_line(d, P(*hz), P(*ch), sstep(t_ch - 0.2, t_ch + 0.15, u))
        pass_line(d, P(*ch), P(2.0, -0.4), sstep(t_ch + 0.15, t_ch + 0.45, u), col=YEL, w=10)
        stamp(im, "Cherki 88'", u - t_ch - 0.35, 880, 930, size=50, bg=GREEN, name="cherki")
    if u > t_both - 0.05: stamp(im, "Both from his passes", u - t_both + 0.05, W / 2, 700, size=46, bg=YEL, fg=INK, rot=-2, name="both")
    else:
        label(im, "Barcelona 2-1 Man City", W / 2, 620, size=46, name="title")
        label(im, "Shots set up by Haaland", W / 2, 684, size=32, fg=(220, 226, 236), name="sub")
    illus(im, y=1190); return im

# ================================================================== l5: Reason 2, ONE TOUCH (3D, then the 28/33 page)
X5, Z5 = -13.0, 0.6                  # Haaland's run: contact at about x = -7
CROSS0 = np.array([-11.0, 0.2, -17.0]); FAR5 = (GX + 0.3, 0.55, 2.6)
DEF5_A = (-1.2, -3.4)
def cross_ball(at):
    c = contact_spot("haaland", X5, Z5)
    if at <= TC - 1.0: return CROSS0.copy()
    if at <= TC:
        s = (at - TC + 1.0) / 1.0; mid = (CROSS0 + c) / 2 + np.array([1.0, 4.0, 0.0])
        return (1 - s) ** 2 * CROSS0 + 2 * (1 - s) * s * mid + s * s * c
    s = min(1.0, (at - TC) / 0.32); tg = np.array(FAR5)
    if s >= 1.0: return tg + np.array([min(0.9, (at - TC - 0.32) * 3), -min(tg[1] - 0.11, (at - TC - 0.32) * 6), 0])
    return c + (tg - c) * s
def def5(at):
    c = contact_spot("haaland", X5, Z5); tgt = (c[0] + 0.8, c[2] - 0.7)
    s = min(1.0, max(0.0, (at - (TC - 1.1)) / 1.45))
    p = lerp2(DEF5_A, tgt, s); y = yaw_to(DEF5_A, tgt)
    ps = run_pose(at, 1.5) if s < 1 else mix7(run_pose(at, 1.5), JOCKEY, 0.7)
    return skeleton7(ps, p, yaw=y), p, tgt
CAM5 = Cam([-5.0, 3.0, 12.5], [-3.6, 0.6, -0.5], fov=54, cy=900)
def S_onetouch(u):
    k = "l5"; t_every = wtime(k, "every"); t_so = wtime(k, "so"); t_in = wtime(k, "in", 0); t_that = wtime(k, "that's")
    if u >= t_in - 0.12: return _stat_page(u - t_in, False, 0.0)
    if u < t_so: at = TC - 0.8 + 0.3 * sstep(0, 1, u / max(0.5, t_so))
    else: at = TC - 0.5 + (u - t_so) * 1.0
    J = striker("haaland", at, X5, Z5); b = cross_ball(at); D5, dp, dt = def5(at); K = keeper_at(at, FAR5[2], TC + 0.12)
    tr = [cross_ball(at - i * 0.03) for i in range(10, -1, -1)] if at > TC - 1.0 else None
    im = scene3d(CAM5, men((K, "keeper"), (D5, "def1"), (J, "haaland")), [(b, tr)]); d = ImageDraw.Draw(im)
    if u >= t_every - 0.1:   # where the defender is heading: drawn before the ball arrives
        a = CAM5.p([DEF5_A[0], 0.02, DEF5_A[1]]); e = CAM5.p([dt[0], 0.02, dt[1]])
        pass_line(d, a[:2], e[:2], sstep(t_every - 0.1, t_every + 0.6, u), col=YEL, w=7)
        pd = CAM5.p(D5["head"])
        if at < TC + 0.1: label(im, "closing in", min(W - 140, pd[0] + 40), pd[1] - 80, size=36, fg=YEL, name="closing")
    if at >= TC:
        pc = CAM5.p(contact_spot("haaland", X5, Z5)); stamp(im, "1 TOUCH", (at - TC) * 1.6, max(200, pc[0] - 60), 1110, size=54, bg=GREEN, name="1touch")
    if at >= TC + 0.3:
        pd = CAM5.p(D5["head"]); stamp(im, "TOO LATE", (at - TC - 0.3) * 1.4, min(W - 200, pd[0] + 60), max(640, pd[1] - 110), size=50, bg=RED, rot=4, name="late")
    illus(im, y=640); return im
_GRID = {}
def _stat_page(v, rule, vr):
    im = blank().convert("RGBA"); d = ImageDraw.Draw(im); k = "l5"
    t28 = wtime(k, "28") - wtime(k, "in", 0); tone = wtime(k, "one", 1) - wtime(k, "in", 0)
    label(im, "Premier League, 2022-23", W / 2, 610, size=44, name="season")
    label(im, "his first 33 PL goals", W / 2, 668, size=32, fg=(220, 226, 236), name="sub")
    Bl = ballimg(26); bw = Bl.width + 4; cols = 11; x0 = W / 2 - cols * bw / 2; y0 = 740
    lit = int(min(28, max(0, (v - t28 + 0.1) / 0.9 * 28))) if v > t28 - 0.1 else 0
    for i in range(33):
        tin = i * 0.02
        if v < tin: break
        r_, c_ = divmod(i, cols); x = x0 + c_ * bw; y = y0 + r_ * (bw + 6) - (1 - eout((v - tin) / 0.2)) * 60
        Bi = Bl
        if i >= 28 and v > t28 + 0.9: Bi = _fade(Bl, 0.3)
        if i < lit: d.ellipse([x - 6, y - 6, x + Bl.width + 6, y + Bl.height + 6], fill=GREEN)
        im.paste(Bi, (int(x), int(y)), Bi)
    reg("fx:grid", (x0, y0, x0 + cols * bw, y0 + 3 * (bw + 6)))
    f = PX(150); s = f"{lit}" if v < t28 + 0.9 else "28"; s2 = " / 33"
    tw = d.textlength(s + s2, font=f); x = W / 2 - tw / 2; y = 925
    d.text((x, y), s, font=f, fill=GREEN, stroke_width=9, stroke_fill=DARK); d.text((x + d.textlength(s, font=f), y), s2, font=f, fill=WHITE, stroke_width=9, stroke_fill=DARK)
    reg("label:2833", (x, y + 30, x + tw, y + 170))
    if v > tone - 0.15: label(im, "were ONE TOUCH", W / 2, 1168, size=48, bg=GREEN, fg=WHITE, name="onetouch")
    label(im, "Source: Mail Sport, by late April 2023", W / 2, 1490, size=24, fg=(170, 178, 190), name="credit")
    if rule: stamp(im, "THE ONE-TOUCH RULE", vr, W / 2, 1130, size=60, bg=RED, rot=-3, name="rule")
    return im

# ================================================================== l6: the example, Madrid, the ball never came (cold, top-down)
def S_madrid(u):
    k = "l6"; im = blank().convert("RGBA")
    blue = Image.new("RGBA", (W, H), (10, 30, 70, 90)); im.alpha_composite(blue)
    P = topdown(im, S=15, GY=800, cold=True); d = ImageDraw.Draw(im)
    t_if = wtime(k, "if"); t_nev = wtime(k, "never"); t_10 = wtime(k, "10"); t_0 = wtime(k, "0")
    hz = (0.5, 13.5)
    mads = [(-5.0, 10.0), (5.0, 10.5), (-3.0, 18.5), (4.5, 19.5)]
    city = [(-8.0, 25.0), (-2.0, 27.0), (4.0, 26.5), (9.0, 24.0)]
    for p in mads: dot(im, P, p, (245, 245, 245), r=24)
    for p in city: dot(im, P, p, SKY_BLUE, r=24)
    # the ball goes round the City players at the back, never forward
    path = city + [city[0]]; seg = (u * 1.4) % (len(path) - 1); i = int(seg); s = seg - i
    bp = lerp2(path[i], path[i + 1], ease(s)); bx, by = P(*bp)
    d.ellipse([bx - 13, by - 13, bx + 13, by + 13], fill=WHITE, outline=DARK, width=4)
    if u >= t_if - 0.1:       # the pass that should come
        a = P(*city[2]); bb = P(*hz); q = sstep(t_if - 0.1, t_if + 0.5, u)
        dotted(d, a, (a[0] + (bb[0] - a[0]) * q * 0.85, a[1] + (bb[1] - a[1]) * q * 0.85), col=(200, 220, 255), w=6)
        if u >= t_nev - 0.1:
            m = (a[0] + (bb[0] - a[0]) * 0.45, a[1] + (bb[1] - a[1]) * 0.45); r = 30 * sstep(t_nev - 0.1, t_nev + 0.1, u)
            d.line([(m[0] - r, m[1] - r), (m[0] + r, m[1] + r)], fill=RED, width=14); d.line([(m[0] - r, m[1] + r), (m[0] + r, m[1] - r)], fill=RED, width=14)
    hx, hy = P(*hz); d.ellipse([hx - 70, hy - 70, hx + 70, hy + 70], outline=(200, 220, 255), width=4)
    dot(im, P, hz, SKY_BLUE, "Haaland", side=-1, r=30, name="hname")
    label(im, "Real Madrid 3-0 Man City", W / 2, 600, size=48, name="title")
    label(im, "11 Mar 2026 · Bernabéu", W / 2, 660, size=32, fg=(200, 214, 236), name="sub")
    # the two counters
    n10 = 0 if u < 0.2 else min(10, int((u - 0.2) / max(0.3, t_10 - 0.2) * 10) + 1)
    for cx, lab, val, col in ((170, "TOUCHES", str(n10), WHITE), (910, "SHOTS", "0", RED)):
        d.rounded_rectangle([cx - 115, 1030, cx + 115, 1190], radius=22, fill=(8, 14, 30), outline=(120, 150, 200), width=4)
        f = PX(30); tw = d.textlength(lab, font=f); d.text((cx - tw / 2, 1040), lab, font=f, fill=(180, 196, 220))
        f = PX(96); tw = d.textlength(val, font=f); d.text((cx - tw / 2, 1068), val, font=f, fill=col)
        reg("label:" + lab, (cx - 115, 1030, cx + 115, 1190))
    if u >= t_nev + 0.05: stamp(im, "THE BALL NEVER CAME", u - t_nev - 0.05, W / 2, 745, size=50, bg=RED, rot=-3, name="never")
    return im

# ================================================================== l8: the reveal, then Van Nistelrooy in 3D, then both celebrate
MX0, MZ0 = -15.0, -1.0
RV_TGT = (GX + 0.3, 0.35, -1.6)
REV, REV_TR = 1.05, 0.4
def _t_cut(): return wtime("l8", "only") - 0.05
T_MOVE = 0.7
def _rv_at(u):
    ts = wtime("l8", "95") + 0.1; u0 = REV - REV_TR / 2
    if u < ts: return 0.25 + (TC - 0.25) * max(0.0, u - u0) / max(0.2, ts - u0)
    return TC + (u - ts) * 0.9
def _cel():
    xs = striker("rvn", _rv_at(_t_cut()), MX0, MZ0)["pelvis"][0]; return xs + 0.6, MZ0 + 1.0
ZEN = pose(pitch=2, Lf=86, Lab=48, Lk=150, Rf=86, Rab=48, Rk=150, aLf=34, aLab=30, aLe=-62, aRf=34, aRab=30, aRe=-62)
WIDE = pose(pitch=-6, Lf=3, Lab=8, Rf=3, Rab=8, aLf=10, aLab=100, aLe=-12, aRf=10, aRab=100, aRe=-12)
def _tp():
    return max(_t_cut() + T_MOVE + 0.15, min(_t_cut() + 1.25, scene_end("l8") - START["l8"] - 0.7))
def rvn8(u):
    v = u - _t_cut(); xs = striker("rvn", _rv_at(_t_cut()), MX0, MZ0)["pelvis"][0]
    w = eout(v / 0.7); x = xs + 0.6 * w; z = MZ0 + 1.0 * w
    if v < 0.6: p = run_pose(v + 0.3)
    else: p = mix7(run_pose(0.9), WIDE, ease((v - 0.6) / 0.35))
    return skeleton7(p, (x, z), yaw=90 * ease(v / 0.6))
def haaland8(u):
    v = u - _t_cut(); cx, cz = _cel(); base = (cx + 1.9, cz - 0.3)
    s = ease((v - 0.3) / 0.5); p = mix7(STAND, ZEN, s)
    return skeleton7(p, base, yaw=90)
def _side_cam(u):
    at = _rv_at(u); M = striker("rvn", at, MX0, MZ0); J0 = striker("rvn", TC, MX0, MZ0); tx = min(M["pelvis"][0], J0["pelvis"][0] + 1.4)
    return np.array([tx + 0.3, 1.0, MZ0 + 4.4]), np.array([tx + 0.3, 0.8, MZ0]), 46.0, 880.0
def _front_cam():
    cx, cz = _cel(); mid = cx + 1.0
    return np.array([mid, 1.1, cz + 7.2]), np.array([mid, 0.8, cz]), 44.0, 880.0
def _rv3d(u):
    if u < _t_cut():
        at = _rv_at(u); M = striker("rvn", at, MX0, MZ0); e, l, fv, cy = _side_cam(u); cam = Cam(e, l, fov=fv, cy=cy)
        b = B.ball_at("rvn", at, MX0, MZ0, RV_TGT, -0.4, fly=0.45)
        tr = [B.ball_at("rvn", at - i * 0.025, MX0, MZ0, RV_TGT, -0.4, fly=0.45) for i in range(10, -1, -1)] if TC < at < TC + 0.7 else None
        im = scene3d(cam, men((M, "rvn")), [(b, tr)])
        if at >= TC + 0.4: stamp(im, "95 PL GOALS", (at - TC - 0.4) * 1.3, W / 2, 1140, size=60, bg=GREEN, name="95")
        illus(im); return im
    M = rvn8(u); Hh = haaland8(u); v = u - _t_cut()
    e0, l0, f0, c0 = _side_cam(_t_cut() - 1e-3); e1, l1, f1, c1 = _front_cam()
    kq = ease(v / T_MOVE); e, l, fv, cy = e0 + (e1 - e0) * kq, l0 + (l1 - l0) * kq, f0 + (f1 - f0) * kq, c0 + (c1 - c0) * kq
    q = eout((u - _tp()) / 0.16) if u > _tp() else 0.0
    if q > 0:                 # PUNCH-IN on Haaland's calm zen face (sound cue), then a slow creep
        Hd = Hh["head"]; creep = 0.25 * min(1, (u - _tp()) / 1.5)
        e = e + (Hd + np.array([0.05, -0.1, 3.0 - creep]) - e) * q; l = l + (Hd - l) * q; fv = fv + (38 - fv) * q; cy = cy + (840 - cy) * q
    cam = Cam(e, l, fov=fv, cy=cy)
    im = scene3d(cam, men((Hh, "haaland"), (M, "rvn")), [])
    if q == 0:
        stamp(im, "ONLY 1 FROM OUTSIDE THE BOX", (v - 0.1) * 1.2, W / 2, 1150, size=44, bg=YEL, fg=INK, rot=-2, name="only1")
        if v > 0.8: label(im, "Van Nistelrooy", cam.p(M["head"])[0], cam.p(M["head"])[1] - 90, size=36, name="rtag"); label(im, "Haaland", cam.p(Hh["head"])[0], cam.p(Hh["head"])[1] - 90, size=36, name="htag")
    illus(im); return im
def _reveal(u):
    im = pitch_real(); fill = eout(u / 0.2) if u > 0 else 0.0
    ex = eout(min(1, max(0, u) / 0.45))          # Haaland slides out of frame, Van Nistelrooy takes the centre
    real_pair(im, 1.0, 1.0, other="sil", fill=fill, q=False, hslide=1.0 + 3.2 * ex, mshift=-260 * ex)
    S = cut("sil"); mx = 800 - 260 * ex - S.width / 2; my = FEET - S.height + 12; ccx, ccy = mx + S.width / 2, my + S.height * 0.42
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
    if u >= 0.1: stamp(im, "RUUD VAN NISTELROOY", u - 0.1, W / 2, 1300, size=62, bg=GREEN, rot=-3, name="revealname")
    return im
def S_reveal(u):
    a0 = REV - REV_TR / 2
    if u < a0: return _reveal(u)
    if u < a0 + REV_TR:
        A = _reveal(min(u, a0 - 1e-3)).convert("RGB"); Bm = _rv3d(u).convert("RGB"); BOX.clear()
        return B.transition("ball", None, A, Bm, (u - a0) / REV_TR).convert("RGBA")
    return _rv3d(u)

SCENES = {LINES[0]: S_hook, "l2": S_setup, "l3": S_magnet, "l4": S_assists, "l5": S_onetouch, "l6": S_madrid, "l7": S_tease, "l8": S_reveal, "l9": S_end}
def scene(k, T): return SCENES[k](T - START[k])

# ================================================================== transitions (build7's, with our men on the sprites)
TR = 0.5
TRANS = {"l2": ("runner", "haaland"), "l3": ("flip", None), "l4": ("net", None), "l5": ("slide", None),
         "l6": ("keeper", None), "l7": ("var", None), "l8": ("cut", None), "l9": ("runner", "rvn")}
_RUN = {}
def _key_green(L):
    a = np.array(L); g = (a[..., 1] > 80) & (a[..., 0] < 60) & (a[..., 2] < 70); a[g, 3] = 0; return Image.fromarray(a)
def runner_sprite(kind, t):
    key = (kind, round(t * 30))
    if key not in _RUN:
        J = striker(kind, (t * 0.65) % 0.6, 0, 0); p = J["pelvis"]
        cam = Cam([p[0], 1.0, p[2] + 3.1], [p[0], 0.95, p[2]], fov=46, W=900, H=1500, cy=760)
        L = Image.new("RGBA", (900, 1500), (0, 0, 0, 0)); B.draw_men7(L, cam, [(J, B.KITS[kind], kind)], boxes=False); _RUN[key] = _key_green(L)
    return _RUN[key]
def sprite(name):
    if name not in _RUN:
        if name == "slide":       # Haaland mid-strike sweeps across (the "slide" wipe)
            J = striker("haaland", TC, 0, 0); p = J["pelvis"]; cam = Cam([p[0] + 0.2, 0.8, p[2] + 3.0], [p[0] + 0.2, 0.55, p[2]], fov=50, W=1000, H=900, cy=470)
            L = Image.new("RGBA", (1000, 900), (0, 0, 0, 0)); B.draw_men7(L, cam, [(J, B.KITS["haaland"], "haaland")], boxes=False)
        else:
            J = keeper_at(TC + 0.6, 2.5, TC); p = J["pelvis"]; cam = Cam([p[0] - 3.2, p[1] + 0.2, p[2]], [p[0], p[1], p[2]], fov=55, W=1100, H=1100, cy=550)
            L = Image.new("RGBA", (1100, 1100), (0, 0, 0, 0)); B.draw_men7(L, cam, [(J, B.KITS["keeper"], "keeper")], boxes=False)
        _RUN[name] = _key_green(L)
    return _RUN[name]
B.runner_sprite = runner_sprite; B.sprite = sprite

def frame(T, check=None):
    BOX.clear(); i = max(j for j, k in enumerate(LINES) if T >= SS[k] or j == 0); k = LINES[i]
    a = None
    if i > 0 and T < SS[k] + TR / 2: a, b, t0 = LINES[i - 1], k, SS[k]
    elif i + 1 < len(LINES) and T > SS[LINES[i + 1]] - TR / 2: a, b, t0 = k, LINES[i + 1], SS[LINES[i + 1]]
    if a is None: im = scene(k, T).convert("RGB")
    else:
        p = min(1, max(0, (T - (t0 - TR / 2)) / TR))
        A = scene(a, min(T, t0 - 1e-3)).convert("RGB"); Bm = scene(b, max(T, t0)).convert("RGB")
        im = B.transition(*TRANS[b], A, Bm, p); BOX.clear()
    bar(im, T); caption(im, T)
    if check is not None and a is None: check.append((T, k, problems(), dict(BOX)))
    return im

# ================================================================== sound cues (read by mix.py): (time, sound, dB, what)
def sound_cues():
    out = []
    def cue(t, name, g, what):
        if 0 <= t < TOTAL: out.append((round(float(t), 3), name, g, what))
    w = lambda k, word, n=0: START[k] + wtime(k, word, n)
    h = LINES[0]
    cue(0.0, "whoosh_light", -22, "hook: Haaland drops in")
    cue(w(h, "so" if h == "hA" else "explained") - 0.05, "whoosh_light", -23, "hook: the mystery silhouette slides in")
    if h == "hA": cue(w(h, "24") - 0.05, "stamp_thud", -18, "hook: 24 TOUCHES stamp")
    for k, (top, sub) in CARDS.items(): cue(card_window(k)[0] + CARD_IN - 0.16, "whoosh_hit", -17, f"{top} / {sub} card slams in")
    t0 = START["l2"] + 0.15; t1 = START["l2"] + wtime("l2", "touches") + 0.35
    for i in range(0, 24, 2): cue(t0 + i * (t1 - t0) / 24, "@mouse_click", -30, f"touch map: dot {i + 1}")
    cue(t1, "@ding", -22, "touch map: the count lands on 24")
    cue(w("l2", "goal") - 0.1, "@ding", -20, "touch map: the GOAL dot")
    cue(w("l3", "that") + 0.05, "ping", -21, "magnet: the gap glows"); cue(w("l3", "that") + 0.2, "stamp_thud", -19, "magnet: THE GAP stamp")
    cue(w("l4", "52nd"), "kick", -17, "Doku shoots"); cue(w("l4", "52nd") + 0.2, "@ding", -22, "Doku 52' stamp")
    cue(w("l4", "cherki") + 0.15, "kick", -17, "Cherki shoots"); cue(w("l4", "cherki") + 0.35, "@ding", -22, "Cherki 88' stamp")
    cue(w("l4", "both") - 0.05, "@ding", -21, "'Both from his passes'")
    t_so = w("l5", "so"); cue(t_so + 0.6, "kick", -15, "one touch: the volley"); cue(t_so + 0.9, "goal-net", -19, "one touch: in")
    cue(t_so + 0.95, "crowd-cheer-small", -24, "one touch: small roar"); cue(t_so + 0.9, "stamp_thud", -19, "TOO LATE stamp")
    t28 = w("l5", "28") - 0.1
    for i in range(8): cue(t28 + i * 0.11, "tick", -27, f"28/33: balls light up ({i + 1})")
    cue(SS["l6"] + 0.05, "whistle-start", -27, "cut to Madrid: short whistle")
    cue(w("l6", "never") + 0.05, "crowd-groan", -22, "the ball never came"); cue(w("l6", "never") + 0.05, "stamp_thud", -18, "NEVER CAME stamp")
    cue(START["l8"] - 0.02, "@cinematic_impact", -14, "reveal: the silhouette fills with Van Nistelrooy")
    cue(START["l8"] - 2.0, "@metallic_riser", -24, "riser into the reveal")
    cue(SS["l7"] - 0.25, "@punch_stop_riser", -20, "the turn: 'And one of the best strikers ever'")
    cue(SS["l3"] + 0.05, "@mouse_click", -22, "chapter bar: Magnet"); cue(SS["l5"] + 0.05, "@mouse_click", -22, "chapter bar: One touch")
    cue(0.05, "@camera_shutter", -22, "hook: the photo cut-out drops in")
    cue(START["l8"] + 0.1, "stamp_thud", -17, "RUUD VAN NISTELROOY stamp")
    cue(START["l8"] + REV - REV_TR / 2, "whoosh_light", -22, "reveal: ball wipe into 3D")
    cue(START["l8"] + _rv_at_inv(TC), "kick", -15, "Van Nistelrooy's finish"); cue(START["l8"] + _rv_at_inv(TC + 0.45), "goal-net", -19, "in")
    cue(START["l8"] + _rv_at_inv(TC + 0.45), "crowd-cheer-small", -21, "crowd")
    cue(START["l8"] + _tp(), "boom_sting", -18, "comedy push-in on Haaland's zen face"); cue(START["l8"] + _tp() + 0.1, "crowd_ooh", -23, "crowd 'ooh'")
    cue(START["l9"] + wtime("l9", "full") - 0.1, "ping", -22, "FULL VIDEO ON YOUTUBE tag")
    cue(T_TAIL - 0.05, "whoosh_light", -24, "loop back to frame 0")
    if VARIANT == "B":
        cue(T_CLICK - 0.01, "@ding", -20, "stopwatch pill lands")
        for t in clock_ticks(): cue(t, "#clocktick", -24, "clock tick (one a second)")
        cue(T_ZERO, "alarm", -19, "clock hits 0:00")
    return sorted(out)
def _rv_at_inv(at):
    ts = wtime("l8", "95") + 0.1; u0 = REV - REV_TR / 2
    if at <= TC: return u0 + (at - 0.25) / (TC - 0.25) * max(0.2, ts - u0)
    return ts + (at - TC) / 0.9

def timing_table():
    rows = [(f"breath {BREATH[k]:.2f}\n" if k in BREATH else "") + f"{k:4s} start {START[k]:6.2f}  voice {DUR[k]:5.2f}" + (f"  + hold {HOLD:.2f}" if k == "l8" else "") for k in LINES]
    return "\n".join(rows + [f"tail {TAIL:.2f}  ->  TOTAL {TOTAL:.2f} s ({int(round(TOTAL * FPS))} frames), voice {VOICE:.2f} s"])
def _check(i):
    out = []; frame(i / FPS, out); return out[0] if out else None
def _raw(i): return frame(i / FPS).tobytes()

if __name__ == "__main__":
    os.makedirs(SCRATCH, exist_ok=True)
    if "--still" in sys.argv:
        for t in [float(a) for a in sys.argv[sys.argv.index("--still") + 1:]]:
            out = []; im = frame(t, out); fn = f"{SCRATCH}/{VARIANT}_{t:05.2f}.png"; im.save(fn); print(fn, out[0][2] if out else "(transition)")
        sys.exit()
    if "--sheet" in sys.argv:
        print(timing_table()); picks = []
        for k in LINES:
            s, e = START[k], scene_end(k)
            for m in ({"l3": (0.35, 0.85), "l5": (0.25, 0.55, 0.9), "l8": (0.1, 0.45, 0.85), "l4": (0.4, 0.9)}.get(k, (0.7,))): picks.append((k, s + (e - s) * m))
        ims = []
        for k, t in picks:
            out = []; im = frame(t, out); ims.append(im); print(f"{k} @ {t:.2f}s:", (out[0][2] or "no problems") if out else "(transition)")
        w, h, g = 300, 533, 14; cols = 6; rows = (len(ims) + cols - 1) // cols
        S = Image.new("RGB", (cols * w + (cols + 1) * g, rows * (h + 50) + g), (235, 235, 238)); d = ImageDraw.Draw(S)
        for n, ((k, t), im) in enumerate(zip(picks, ims)):
            x = g + (n % cols) * (w + g); y = g + (n // cols) * (h + 50); S.paste(im.resize((w, h), Image.LANCZOS), (x, y))
            d.text((x + 6, y + h + 6), f"{VARIANT} {int(t // 60)}:{t % 60:05.2f} {k}", font=PX(26), fill=INK)
        out = os.environ.get("SHEET_OUT", f"{SCRATCH}/sheet_{VARIANT}.jpg"); S.save(out, quality=88); print(out); sys.exit()
    if "--check" in sys.argv:
        N = int(round(TOTAL * FPS))
        with Pool(4) as p: res = [r for r in p.map(_check, range(0, N, 3), chunksize=8) if r]
        per = {}; lines = []
        for T, k, bad, box in res:
            e = per.setdefault(k, [0, 0, {}]); e[0] += 1
            if bad: e[1] += 1
            for b_ in bad: e[2][b_] = e[2].get(b_, []) + [round(T, 2)]
        for k in LINES:
            n, nb, d_ = per.get(k, [0, 0, {}]); lines.append(f"{k}: {n} frames checked, {nb} with problems")
            for b_, ts in d_.items(): lines.append(f"    {b_}: {len(ts)} frames, {ts[0]}..{ts[-1]} s")
        tot = sum(v[0] for v in per.values()); bad = sum(v[1] for v in per.values())
        lines.append(f"TOTAL {VARIANT}: {tot} frames checked (every 3rd frame, transitions skipped), {bad} with problems")
        txt = "\n".join(lines); print(txt); open(f"{WK}/overlap_check_{VARIANT}.txt", "w").write(txt + "\n"); sys.exit()
    if "--render" in sys.argv:
        print(timing_table()); N = int(round(TOTAL * FPS)); out = f"{WK}/picture.mp4"
        enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                                "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
        with Pool(4) as p:
            for buf in p.imap(_raw, range(N), chunksize=6): enc.stdin.write(buf)
        enc.stdin.close(); enc.wait(); print(out); sys.exit()
    print(timing_table())
