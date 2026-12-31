"""v55 LONG: "Why Is Bellingham Always On The Floor?" (The Slip, Part 2). YouTube, 16:9, 1920x1080, 30 fps.

Every time comes from the timings table (timings55.py -> .recordings/v55-slip2/timings.json): a new voice re-times the
whole picture. Scenes: scenes55.py. Look: v32's Tifo print kit (kit32.py), imported, not copied.
House rules (Harry, v54 RUNBOOK): hard cuts only, plus ONE house transition (the chapter card slides in); no stings,
no whooshes; nothing on screen under 1.2 s (--cuts checks it); captions on every line.

  python3 build55.py --list                 # scenes with start and length (flags any shot under 1.2 s)
  python3 build55.py --cuts                 # the cut sweep: every shot, card and transition, fails on < 1.2 s
  python3 build55.py --still 12.5 40        # full-size stills (scratchpad/v55)
  python3 build55.py --sheet                # one still per scene + sheet.jpg
  python3 build55.py --check [--step 3]     # the overlap check (captions, faces, labels, bar)
  python3 build55.py --picture [--procs 4]  # render by chapter, cached: unchanged chapters are not re-rendered
  V55_RUN=.recordings/v55-slip2/v4 python3 build55.py ...   # v4: the clone voice's timings; sections + picture.mp4 go to v4/
  python3 build55.py --patch <film.mp4> <out.mp4> 44.4-49.6,209-217   # redraw only those seconds of a finished film
  python3 build55.py --final <mix.wav> <out.mp4> [--procs 4] # low disk (v5, 18 Dec: 2.1 GB free): ONE pass, frames + the mix straight
                                                             # into the final mp4; no sections, no picture.mp4 (half the disk of the cached path)
Frames never touch the disk (piped into ffmpeg). Media lives in .recordings/v55-slip2/, never in git."""
import hashlib, inspect, json, math, os, subprocess, sys
from multiprocessing import Pool
import numpy as np
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__)); V32 = HERE + "/../../v32-raphinha-explainer/long"
sys.path.insert(0, HERE); sys.path.insert(0, V32)
import core_long as K
import kit32 as KT
from kit32 import *

FPS = 30
REC = os.path.abspath(HERE + "/../../../../../.recordings/v55-slip2")
RUN = os.environ.get("V55_RUN", REC + "/v6")        # one folder per version (v4, v5, v6): timings, voice, mix. Older cut: V55_RUN=.recordings/v55-slip2/v5
SCRATCH = os.environ.get("V55_SCRATCH", "/tmp/claude-0/-home-user/85a6ee5b-2dbc-5959-9ee1-2336d970dacf/scratchpad/v55")
ARGS = sys.argv[1:]
def _arg(name, default=None): return ARGS[ARGS.index(name) + 1] if name in ARGS else default

TM = json.load(open(RUN + "/timings.json"))
LINES = TM["lines"]; L = {r["key"]: r for r in LINES}; KEYS = [r["key"] for r in LINES]
TOTAL = TM["total"]; BAR_TOTAL = TOTAL - TM.get("tail", 0)
def S(k): return L[k]["start"]
def E(k): return L[k]["start"] + L[k]["dur"]
def _nw(x): return "".join(c for c in x.lower() if c.isalnum())
def wt(k, word, nth=0, end=False):
    key = _nw(word); hits = [(a, b) for w, a, b in L[k]["words"] if _nw(w).startswith(key)]
    if not hits: print(f"!! {k}: no word '{word}'", file=sys.stderr); return S(k)
    a, b = hits[min(nth, len(hits) - 1)]; return S(k) + (b if end else a)

# ================================================================== chapters, colours
CHAPTERS = []
for i, r in enumerate(LINES):
    if i == 0 or r["chapter"] != LINES[i - 1]["chapter"]:
        CHAPTERS.append((r["chapter"], 0.0 if i == 0 else E(LINES[i - 1]["key"]) + 0.05))
CH_T = [t for _, t in CHAPTERS]
def chapter_at(T): return max(i for i in range(len(CH_T)) if T >= CH_T[i] or i == 0)
KT.PALC[:] = [(18, 32, 74), (20, 70, 84), (238, 228, 206), (36, 84, 170), (150, 28, 62), (84, 40, 110), (22, 110, 70), (200, 70, 50)]   # 17 Dec: + YOUR COMMENTS, THE DOUBTERS
KT.CHAP[0] = lambda T: chapter_at(T)
K.SKY_FN[0] = lambda: KT.tifo_ground(lines=False).convert("RGB")
K.SKY_COL[0] = lambda: (KT.shade(KT.chap_col(), 0.86), KT.chap_col(), KT.shade(KT.chap_col(), 0.62))
if "N10" in L or os.environ.get("FT"): import scenes6 as SC        # v6 (24 Dec 2026): the case, in film shots
else: import scenes55 as SC
SC.bind(sys.modules[__name__])
SCENES = SC.build_list()
def scene_idx(T):
    i = 0
    for n, s in enumerate(SCENES):
        if T >= s["start"]: i = n
    return i
def scene_end(i): return SCENES[i + 1]["start"] if i + 1 < len(SCENES) else TOTAL

# ================================================================== chapter cards: the ONE house transition (a slide-in)
CARD = {}
for n, (nm, c0) in enumerate(CHAPTERS):
    if n == 0: continue
    k = next(r["key"] for r in LINES if r["chapter"] == nm)
    CARD[n] = (c0, S(k) - 0.12, f"CHAPTER {n + 1} OF {len(CHAPTERS)}", nm)
SLIDE = 0.24
def card_at(T):
    for n, (a, b, _, _) in CARD.items():
        if a <= T < b: return n, T - a, b - a
    return None
def chapter_card(im, T):
    c = card_at(T)
    if not c: return
    n, u, span = c; col = KT.PALC[min(len(KT.PALC) - 1, n)]; top, sub = CARD[n][2], CARD[n][3]
    xo = -W * (1 - eout(u / SLIDE)) if u < SLIDE else 0
    G = KT.tifo_ground(col); ink = KT.NAVY if KT.is_light(col) else KT.CREAM
    KT.big_text(G, sub, W / 2 + 8 * u, 560, 200, fg=ink, name="card:" + sub)
    Lb = KT.block(top, PX(46), (14, 17, 22), WHITE, edge=(255, 190, 30)); G.alpha_composite(Lb, (int(W / 2 - Lb.width / 2), 300))
    im.alpha_composite(G.crop((max(0, -int(xo)), 0, W, H)), (0, 0)) if xo < 0 else im.alpha_composite(G)

# ================================================================== the top bar (logo + chapters + a ball riding it)
sys.path.insert(0, os.path.abspath(HERE + "/../../../statics"))
from kit2 import brand_big
_LOGO = {}
def top_bar(im, T):
    Tb = min(T, BAR_TOTAL); ch = chapter_at(Tb)
    if "logo" not in _LOGO:
        Lg = Image.new("RGBA", (520, 150), (0, 0, 0, 0)); brand_big(Lg, x1=470, y=24, icon=70, size=40)
        Sh = Image.new("RGBA", Lg.size, (14, 17, 22, 0)); Sh.putalpha(Lg.getchannel("A").point(lambda a: 255 if a > 60 else 0))
        Bq = Image.new("RGBA", Lg.size, (0, 0, 0, 0)); Bq.alpha_composite(Sh, (4, 4)); Bq.alpha_composite(Lg); _LOGO["logo"] = Bq
        _LOGO["ball"] = KT.real_ball(14)
    Lr = Image.new("RGBA", (W, 170), (0, 0, 0, 0)); Lr.alpha_composite(_LOGO["logo"], (0, 0)); d = ImageDraw.Draw(Lr)
    x0, x1, y = 520, W - 90, 66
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
    bl = _LOGO["ball"].rotate(-T * 240, resample=Image.BICUBIC); Lr.alpha_composite(bl, (int(min(max(xc, x0 + 14), x1 - 14) - bl.width / 2), int(y - bl.height / 2)))
    im.alpha_composite(Lr); reg("bar", (40, 20, x1 + 6, y + 62))

# ================================================================== captions (Tifo boxes, the spoken word in green)
SUBS = [(("four", "hundred", "and", "ninety"), "490"), (("fifty", "one"), "51"), (("thirty", "four", "percent"), "34%"), (("euro", "twenty", "sixteen"), "Euro 2016"), (("two", "hundred", "and", "thirty", "five", "thousand"), "235,000"), (("five", "thousand"), "5,000"), (("sixty", "four"), "64"),
        (("thirty", "two"), "32"), (("a", "hundred", "and", "three"), "103"), (("fifteen",), "15"), (("eight", "point", "six."), "8.6."), (("twenty", "twenty", "four."), "2024."), (("ninety", "fifth"), "95th"),
        (("may", "twenty", "first,", "two", "thousand", "and", "eight."), "21 May 2008."), (("six", "five,"), "6-5,"), (("four", "all."), "4-4."),
        (("angle", "velocity", "trade", "off."), "angle-velocity trade-off."), (("one", "all."), "1-1.")]
CAP_SIZE, CAP_W, CAP_Y = 46, 1440, (904, 966)
CAP_BREAK = {("O2", "Kylian")}     # v5: start a new caption block on his name, so the name never shows before his face (Cunha is on screen until "Kylian")
def _cap_words(k):
    ws = L[k]["words"]; out = []; j = 0
    while j < len(ws):
        hit = None
        for pat, rep in SUBS:
            n = len(pat); seg = tuple(x[0].lower() for x in ws[j:j + n])
            if seg == pat: hit = (n, rep); break
        if hit: out.append((hit[1], S(k) + ws[j][1])); j += hit[0]
        else: out.append((ws[j][0], S(k) + ws[j][1])); j += 1
    return out
_CAPB = {}
def cap_blocks(k):
    if k in _CAPB: return _CAPB[k]
    m = ImageDraw.Draw(Image.new("L", (1, 1))); f = PX(CAP_SIZE); lines, cur = [], []
    for wd, t in _cap_words(k):
        if cur and (k, wd) in CAP_BREAK: lines.append(cur); cur = []; lines[-1].append(("", -1))   # a forced block break
        trial = " ".join(x for x, _ in cur + [(wd, t)])
        if cur and m.textlength(trial, font=f) > CAP_W: lines.append(cur); cur = []
        cur.append((wd, t)); full = m.textlength(" ".join(x for x, _ in cur), font=f)
        if wd[-1] in ".?!" or (wd[-1] in ",:;" and full > CAP_W * 0.5): lines.append(cur); cur = []
    if cur: lines.append(cur)
    blocks, b = [], []
    for ln in lines:
        brk = ln and ln[-1] == ("", -1)
        if brk: ln = ln[:-1]
        b.append(ln)
        if brk or len(b) == 2 or ln[-1][0][-1] in ".?!": blocks.append(b); b = []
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
        box = (x - 22, y - 6, x + w_ + 22, y + 60); d.rectangle((box[0] + 8, box[1] + 8, box[2] + 8, box[3] + 8), fill=(14, 17, 22)); d.rectangle(box, fill=WHITE); reg(f"caption:{li}", box)
        for wi, (wd, t) in enumerate(ln):
            on = spoken and (cur[1] == li and cur[2] == wi)
            d.text((x, y - 2), wd, font=f, fill=(20, 150, 70) if on else INK); x += d.textlength(wd + " ", font=f)

# ================================================================== a frame
def whip(img, T, t0, dirn, dur):
    """A whip pan on the cut (v56, knowitball-explainer rule 15): the frame slides and smears sideways, the cut sits at the peak of the blur."""
    q = min(1.0, max(0.0, (T - (t0 - dur / 2)) / dur)); s_ = math.sin(math.pi * q); sh = -dirn * W * 0.9 * (q if T < t0 else q - 1.0); a = np.roll(np.asarray(img.convert("RGB")), int(sh), axis=1); r = int(2 + 46 * s_)
    sm = np.asarray(Image.fromarray(a).resize((W // 4, H // 4), Image.BILINEAR)).astype(np.float32); c = np.cumsum(np.pad(sm, ((0, 0), (r + 1, r), (0, 0)), mode="edge"), axis=1); bl = (c[:, 2 * r + 1:] - c[:, :-2 * r - 1]) / (2 * r + 1)
    return Image.blend(Image.fromarray(a), Image.fromarray(np.clip(bl, 0, 255).astype(np.uint8)).resize((W, H), Image.BILINEAR), min(1.0, s_ * 1.5)).convert("RGBA")
def whip_at(T):
    for n, s in enumerate(SCENES):
        w = s.get("whip")
        if w and abs(T - s["start"]) < w / 2: return s["start"], (1 if n % 2 else -1), w
    return None
def scene_pic(i, T):
    KT.NOW[0] = T; s = SCENES[i]; c = SC.Ctx(s, T, scene_end(i)); return s["fn"](T - s["start"], c).convert("RGBA")
def frame(T, check=None):
    BOX.clear(); i = scene_idx(T); _F = getattr(SC, "F", None)
    if _F: _F.MASK[0] = None; im = scene_pic(i, T); w = whip_at(T)
    if w: im = whip(im, T, *w); BOX.clear()
    if w and _F: _F.MASK[0] = None
    if not card_at(T): top_bar(im, T)
    if card_at(T): BOX.clear(); _F and _F.MASK.__setitem__(0, None)
    chapter_card(im, T)
    caption(im, T, hidden=card_at(T) is not None)
    if check is not None: check.append((T, SCENES[i]["name"], problems(), dict(BOX)))
    return im.convert("RGB")
def problems():
    bad = []; ks = list(BOX)
    for a_ in range(len(ks)):
        for b_ in range(a_ + 1, len(ks)):
            a, b = ks[a_], ks[b_]; A, Bx = BOX[a], BOX[b]
            if not (A[0] < Bx[2] and Bx[0] < A[2] and A[1] < Bx[3] and Bx[1] < A[3]): continue
            ca, cb = a.split(":")[0], b.split(":")[0]
            if "fx" in (ca, cb) or ca == cb == "caption": continue
            pair = {ca, cb}
            if "caption" in pair and pair & {"label", "head", "bar"}: bad.append(f"{a} x {b}")
            elif "bar" in pair and pair & {"label", "head"}: bad.append(f"{a} x {b}")
            elif pair == {"head", "label"}: bad.append(f"{a} x {b}")
    _F = getattr(SC, "F", None); m = _F.MASK[0] if _F else None
    for k_, (x0, y0, x1, y1) in BOX.items():
        if isinstance(m, np.ndarray) and k_.split(":")[0] in ("label", "caption", "bar", "fx") and "source" not in k_:      # v6: words never on a man (his true shape, not his box)
            q = int(m[max(0, int(y0) // 4):max(0, int(y1) // 4 + 1), max(0, int(x0) // 4):max(0, int(x1) // 4 + 1)].sum())
            if q > 12: bad.append(f"{k_} on a man ({q * 16} px)")
        c = k_.split(":")[0]
        if c == "caption" and (x0 < SAFE[0] or x1 > SAFE[2] or y1 > SAFE[3] + 4): bad.append(f"{k_} outside title-safe")
        if c == "label" and (x0 < -2 or x1 > W + 2 or y0 < -2 or y1 > H + 2): bad.append(f"{k_} off screen")
    return bad

# ================================================================== shots: what the viewer sees between two cuts
def shots():
    """Every stretch of picture between two changes: scene starts, chapter-card in/out. (start, end, name)."""
    cuts = sorted(set([s["start"] for s in SCENES] + [a for a, b, _, _ in CARD.values()] + [b for a, b, _, _ in CARD.values()] + [0.0, TOTAL]))
    out = []
    for a, b in zip(cuts, cuts[1:]):
        if b - a < 1e-3: continue
        m = (a + b) / 2; nm = ("CARD " + CARD[card_at(m)[0]][3]) if card_at(m) else SCENES[scene_idx(m)]["name"]
        out.append((a, b, nm))
    return out

# ================================================================== render, by chapter, cached
NS, SHUT = 4, 0.8
def render_frame(fi):
    T = fi / FPS
    if SC.fast(T):
        acc = None
        for k in range(NS):
            t = T + ((k + 0.5) / NS - 0.5) * SHUT / FPS; a = np.asarray(frame(min(max(0.0, t), TOTAL - 1e-3)), np.float32); acc = a if acc is None else acc + a
        return (acc / NS + 0.5).clip(0, 255).astype(np.uint8).tobytes()
    return frame(T).tobytes()
def sections():
    """One section per chapter: [first frame, last frame), and a hash of everything that draws it."""
    N = int(round(TOTAL * FPS)); edges = [0] + [int(round((t + 0) * FPS)) for t in CH_T[1:]] + [N]
    shared = "".join(open(p).read() for p in (__file__, V32 + "/kit32.py", V32 + "/core_long.py", V32 + "/men3d.py", HERE + "/poses55.py"))
    shared_sc = inspect.getsource(SC).split("# ================================================================== CHAPTER: THE SLIP")[0]
    out = []
    for n in range(len(edges) - 1):
        a, b = edges[n], edges[n + 1]
        fns = sorted({s["fn"].__name__ for s in SCENES if s["start"] < b / FPS and scene_end(SCENES.index(s)) > a / FPS})
        src = "".join(inspect.getsource(getattr(SC, f)) for f in fns)
        lines = [r for r in LINES if r["start"] < b / FPS + 2 and r["start"] + r["dur"] > a / FPS - 2]
        h = hashlib.sha1((shared + shared_sc + src + json.dumps(lines) + json.dumps([(s["start"], s["name"]) for s in SCENES]) + f"{a},{b},{TOTAL}").encode()).hexdigest()[:12]
        out.append((n, a, b, h))
    return out
def render_range(out, a, b, procs):
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-g", "60", out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    with Pool(procs) as pool:
        for n, by in enumerate(pool.imap(render_frame, range(a, b), chunksize=3), a):
            p.stdin.write(by)
            if n % 300 == 0: print(f"   frame {n}/{b}", flush=True)
    p.stdin.close(); p.wait()
def picture(procs):
    os.makedirs(RUN + "/sections", exist_ok=True); parts = []
    for n, a, b, h in sections():
        f = f"{RUN}/sections/s{n}_{h}.mp4"
        if os.path.exists(f): print(f"section {n} ({CHAPTERS[n][0]}): cached")
        else:
            for old in os.listdir(RUN + "/sections"):
                if old.startswith(f"s{n}_"): os.remove(RUN + "/sections/" + old)
            print(f"section {n} ({CHAPTERS[n][0]}): frames {a}-{b}", flush=True); render_range(f + ".part.mp4", a, b, procs); os.replace(f + ".part.mp4", f)
        parts.append(f)
    lst = RUN + "/sections/list.txt"; open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", RUN + "/picture.mp4"], check=True)
    print("picture ->", RUN + "/picture.mp4")

def patch(film, out, spans, procs):
    """RUL-KIB-015: redraw only the changed seconds of a finished film. Each span grows to the film's own keyframes, the rest is copied untouched, the sound is copied."""
    q = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-skip_frame", "nokey", "-show_entries", "frame=pts_time", "-of", "csv=p=0", film], capture_output=True, text=True, check=True).stdout
    N = int(round(TOTAL * FPS)); K = [int(round(float(x.strip(",")) * FPS)) for x in q.split()] + [N]; rng = []
    for a, b in spans:
        a, b = max(k for k in K if k <= a * FPS), min([k for k in K if k >= b * FPS] or [N])
        if rng and a <= rng[-1][1]: rng[-1][1] = max(b, rng[-1][1])
        else: rng.append([a, b])
    D = RUN + "/patch"; os.makedirs(D, exist_ok=True); cuts = sorted({x for r in rng for x in r if 0 < x < N}); edges = [0] + cuts + [N]
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", film, "-map", "0:v", "-c", "copy", "-f", "segment", "-segment_times", ",".join(f"{c / FPS - 0.01:.4f}" for c in cuts), "-reset_timestamps", "1", D + "/k%02d.mp4"], check=True)
    parts = []
    for i, (a, b) in enumerate(zip(edges, edges[1:])):
        f = f"{D}/k{i:02d}.mp4"
        if [a, b] in rng: f = f"{D}/n{i:02d}.mp4"; print(f"redraw frames {a}-{b}", flush=True); render_range(f, a, b, procs)
        n = int(subprocess.run(["ffprobe", "-v", "error", "-count_packets", "-select_streams", "v", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", f], capture_output=True, text=True).stdout.strip().strip(","))
        assert n == b - a, (f, n, b - a); parts.append(f)
    open(D + "/list.txt", "w").write("".join(f"file '{p}'\n" for p in parts))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", D + "/list.txt", "-i", film, "-map", "0:v", "-map", "1:a", "-c", "copy", "-movflags", "+faststart", out], check=True)
    for f in os.listdir(D): os.remove(D + "/" + f)
    os.rmdir(D); print("patched ->", out)

if __name__ == "__main__":
    os.makedirs(SCRATCH, exist_ok=True)
    SH = shots()
    print(f"total {TOTAL:.1f} s, {len(SCENES)} scenes, {len(SH)} shots, {len(CHAPTERS)} chapters")
    if "--list" in ARGS:
        for a, b, nm in SH: print(f"{a:7.2f} {b - a:5.2f}s {'<1.2 !!' if b - a < 1.2 else '':7s} {nm}")
        sys.exit()
    if "--shots" in ARGS:                                      # for fit55.py: every shot, and what starts the next one (line key, index of its word)
        out = []
        for a, b, nm in SH:
            nx = next((s for s in SCENES if abs(s["start"] - b) < 1e-3), None); wd = next((x[2] for x in getattr(SC, "SHOTS", []) if nx and x[1] is nx["fn"] and x[0] == nx["key"]), None)
            i = next((i for i, w in enumerate(L[nx["key"]]["words"]) if _nw(w[0]).startswith(_nw(wd))), None) if wd else None
            out.append(dict(start=a, dur=b - a, name=nm, next=nx["key"] if nx else None, word=i, last=line_at(b - 0.02)))
        json.dump(out, open(ARGS[ARGS.index("--shots") + 1], "w")); sys.exit()
    if "--cuts" in ARGS:
        short = [(a, b, nm) for a, b, nm in SH if b - a < 1.2]
        print(f"CUT SWEEP: {len(SH)} shots, shortest {min(b - a for a, b, _ in SH):.2f} s, {len(short)} under 1.2 s")
        for a, b, nm in short: print(f"   {a:.2f} {b - a:.2f}s {nm}")
        nocap = [r["key"] for r in LINES if any(card_at(t) for t in np.arange(r["start"], r["start"] + r["dur"], 0.1))]
        print(f"CAPTIONS: {len(LINES)} lines; lines under a chapter card (no caption): {nocap or 'none'}"); sys.exit(1 if short or nocap else 0)
    if "--still" in ARGS:
        for t in [float(a) for a in ARGS[ARGS.index("--still") + 1:] if not a.startswith("--")]:
            out = []; im = frame(t, out); fn = f"{SCRATCH}/still_{t:06.2f}.jpg"; im.save(fn, quality=90); print(fn, out[0][1:3] if out else "")
        sys.exit()
    if "--sheet" in ARGS:
        ims = []
        for i, s in enumerate(SCENES):
            t = s["start"] + (scene_end(i) - s["start"]) * 0.75; out = []; im = frame(t, out); ims.append((s["name"], t, im))
            print(f"{s['name']:28s} @ {t:6.2f}s:", out[0][2] or "ok")
        w_, h_, g = 384, 216, 12; cols = 6; rows = (len(ims) + cols - 1) // cols
        Sh = Image.new("RGB", (cols * w_ + (cols + 1) * g, rows * (h_ + 40) + g), (235, 235, 238)); d = ImageDraw.Draw(Sh)
        for n, (nm, t, im) in enumerate(ims):
            x = g + (n % cols) * (w_ + g); y = g + (n // cols) * (h_ + 40); Sh.paste(im.resize((w_, h_), Image.LANCZOS), (x, y))
            d.text((x + 4, y + h_ + 6), f"{nm[:22]} {int(t // 60)}:{t % 60:05.2f}", font=PX(18), fill=INK)
        Sh.save(f"{SCRATCH}/sheet.jpg", quality=86); print(f"{SCRATCH}/sheet.jpg"); sys.exit()
    if "--check" in ARGS:
        N = int(round(TOTAL * FPS)); step = int(_arg("--step", "3"))
        def _chk(fi):
            out = []; frame(fi / FPS, out); return out[0]
        with Pool(int(_arg("--procs", "1"))) as p: res = p.map(_chk, range(0, N, step), chunksize=4)
        per = {}
        for T, nm, bad, box in res:
            e = per.setdefault(nm, [0, 0, {}]); e[0] += 1
            if bad: e[1] += 1
            for b in bad: e[2].setdefault(b, []).append(round(T, 2))
        for nm, (n, nb, d_) in per.items():
            if nb:
                print(f"{nm}: {n} frames, {nb} with problems")
                for b, ts in d_.items(): print(f"    {b}: {len(ts)} frames, {ts[0]}..{ts[-1]} s")
        print(f"CHECKED {sum(e[0] for e in per.values())} frames (every {step}th): {sum(e[1] for e in per.values())} with problems"); sys.exit()
    if "--picture" in ARGS: picture(int(_arg("--procs", "4")))
    if "--patch" in ARGS:
        i = ARGS.index("--patch"); patch(ARGS[i + 1], ARGS[i + 2], [tuple(map(float, x.split("-"))) for x in ARGS[i + 3].split(",")], int(_arg("--procs", "4"))); sys.exit()
    if "--final" in ARGS:
        mixf, outf = ARGS[ARGS.index("--final") + 1], ARGS[ARGS.index("--final") + 2]; N = int(round(TOTAL * FPS)); procs = int(_arg("--procs", "4")); ev = int(_arg("--every", "1")); sc = _arg("--width"); rng = range(0, N, ev)      # --every 6 --width 640: a quick small copy, to prove a new voice runs
        if os.path.exists(outf): raise SystemExit(outf + " is there already: never overwrite a cut")
        cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", f"{FPS}/{ev}", "-i", "-", "-i", mixf, *(["-vf", f"scale={sc}:-2"] if sc else []),
               "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p", "-g", "60",
               "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-shortest", "-movflags", "+faststart", outf + ".part.mp4"]
        p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        with Pool(procs) as pool:
            for n, by in enumerate(pool.imap(render_frame, rng, chunksize=3)):
                p.stdin.write(by)
                if n % 600 == 0: print(f"   frame {n}/{len(rng)}", flush=True)
        p.stdin.close(); p.wait(); os.replace(outf + ".part.mp4", outf); print("final ->", outf)
