#!/usr/bin/env python3
"""The whole v80 video, with no voice-over.
    nice -n 10 python3 edit/build_edit.py                        makes the video (small, with empty panels, until both adverts are in)
    nice -n 10 python3 edit/build_edit.py sheet out.jpg [t,t,t]  stills of the whole video, quick
    nice -n 10 python3 edit/build_edit.py look claude out.jpg    the moments take-in.mjs measured, to check by eye before anybody quotes them

THE TWO SLOTS: node edit/take-in.mjs claude <folder or zip>, then node edit/take-in.mjs chatgpt <folder or zip>. Then run this again.
It does not matter who pressed the buttons: Claude's advert can come from our helper or from Harry's own Claude app.
OPTIONAL: Harry's screen recordings of both, as claude-screen.mp4 and chatgpt-screen.mp4. They are used only when both are there.
An empty slot says so in big letters (CHATGPT'S FILM GOES HERE), so nobody posts it by mistake. Nothing of ours ever stands in for an advert (RUL-KIB-002).
Nothing of ours is ever drawn on an advert: the letter A or B and the small print stand outside the picture. A film may open with black bars and go to the full picture later.
BLIND UNTIL THE REVEAL: no maker's colour, name, model or logo next to a film. Before the reveal ChatGPT is always named first, like in the title, and the video says a coin decided the order.
Only scenes that changed are drawn again (RUL-KIB-015). No added sound effects: music, and the adverts' own sound (RUL-KIB-010).
Both adverts are set to the same loudness, so neither wins by being louder. Nothing else in them is touched.
V80_SLOTS=<folder> tries the edit with other films and writes there. Every frame then says TEST.
"""
import functools, hashlib, inspect, json, math, os, re, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent; REPO = HERE.parents[4]; REC = REPO / ".recordings/v80-ai-football-ad"
sys.path.insert(0, str(REPO / "docs/marketing/statics"))
W, H, FPS, SR = 1920, 1080, 30, 48000
TEST = os.environ.get("V80_SLOTS"); SLOTS = Path(TEST) if TEST else REC; CACHE = SLOTS / "edit-scenes"
CFG = json.loads(((SLOTS if TEST and (SLOTS / "edit.json").exists() else HERE) / "edit.json").read_text())
WHO = {"A": CFG["A"], "B": "chatgpt" if CFG["A"] == "claude" else "claude"}
FILM = {s: SLOTS / f"{WHO[s]}-advert.mp4" for s in "AB"}; FIRST = {s: SLOTS / f"{WHO[s]}-first.mp4" for s in "AB"}; SCREEN = {w: SLOTS / f"{w}-screen.mp4" for w in ("chatgpt", "claude")}; KIT = REC / "kit-shots.mp4"
PREVIEW = not all(p.exists() for p in FILM.values()); HALF = PREVIEW or bool(TEST) or "--small" in sys.argv          # half size, 960 x 540
def seconds(p): return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)], capture_output=True, text=True).stdout or 0)
LONG = {s: round(seconds(FILM[s]) * FPS) / FPS if FILM[s].exists() else 5 for s in "AB"}          # an empty slot is held for 5 seconds
INK, DIM, BG, GOLD = (245, 245, 240), (168, 176, 190), (13, 17, 24), (255, 210, 63)
# White and violet on purpose: as far as we can get from Claude's orange and ChatGPT's teal. Yellow and light blue would whisper the answer. The makers' own colours come after the reveal.
COL, MAKER = {"A": INK, "B": (194, 132, 255)}, {"claude": (217, 119, 87), "chatgpt": (16, 163, 127)}
def points():
    """The score of the series before this video, and the earlier videos whose winner nobody has filled in yet. From _shared/series.json, never typed here."""
    v = json.loads((REPO / "docs/marketing/videos/_shared/series.json").read_text())["videos"]; v = v[:[q["v"] for q in v].index("v80")]; open_ = [f"{q['v']} ({q['what']})" for q in v if q["winner"] is None]
    return {w: "?" if open_ else str(sum(q["winner"] == w for q in v)) for w in MAKER}, open_
NOTE = "Fan-made test. HALFTURN is not a real brand."

# ── drawing ──
@functools.lru_cache(None)
def font(size, w="ExtraBold"): return ImageFont.truetype(f"/usr/share/fonts/opentype/inter/{'InterDisplay' if w in ('ExtraBold', 'Black') else 'Inter'}-{w}.otf", size)
@functools.lru_cache(512)
def words(t, size, fill=INK, w="ExtraBold", shade=0):
    f = font(size, w); l, u, r, d = f.getbbox(t); im = Image.new("RGBA", (max(1, int(f.getlength(t)) + 12), int(size * 1.36)), (0, 0, 0, 0)); g = ImageDraw.Draw(im)
    if shade: g.text((6 + size * 0.02, size * 0.17), t, font=f, fill=(0, 0, 0, shade), stroke_width=max(1, size // 22), stroke_fill=(0, 0, 0, shade))
    g.text((6, size * 0.12), t, font=f, fill=fill); return im
def put(im, t, x, y, size, a=1.0, fill=INK, at="l", w="ExtraBold", shade=0):
    """One line of words. x is its left, middle ("m") or right ("r") edge, y the middle of the line."""
    if a <= 0.01 or not t: return
    q = words(t, size, fill, w, shade); x = int(x - (6 if at == "l" else q.width / 2 if at == "m" else q.width - 6)); y = int(y - q.height / 2)
    im.paste(q.convert("RGB"), (x, y), q.getchannel("A") if a >= 0.99 else q.getchannel("A").point(lambda v: int(v * a)))
def fold(t, size, wide, w="ExtraBold"):
    out, line = [], ""
    for q in t.split():
        if line and font(size, w).getlength(line + " " + q) > wide: out.append(line); line = q
        else: line = (line + " " + q).strip()
    return out + [line]
def lines(im, t, x, y, size, wide, gap=1.24, **k):
    for i, l in enumerate(fold(t, size, wide, k.get("w", "ExtraBold"))): put(im, l, x, y + i * size * gap, size, **k)
def fit(im, t, x, y, size, wide, most, gap=1.24, mid=False, **k):
    """The same, but the words get smaller until they fit in `most` lines, and centred lines come out about as long as each other. mid: y is the middle of the block, not of its first line."""
    many = lambda size, wide: len(fold(t, size, wide, k.get("w", "ExtraBold")))
    while size > 20 and many(size, wide) > most: size -= 2
    n = many(size, wide)
    while k.get("at") == "m" and wide > 60 and many(size, wide - 20) == n: wide -= 20
    lines(im, t, x, y - (n - 1) * size * gap / 2 if mid else y, size, wide, gap, **k)
def in_row(im, t, x, y, wide, **k):
    """Words in a table: as big as one line allows, or two smaller lines, always in the middle of the row."""
    size = next((z for z in range(58, 42, -2) if font(z).getlength(t) <= wide), None)
    if size: put(im, t, x, y, size, **k); return
    size = next((z for z in range(42, 20, -2) if len(fold(t, z, wide)) <= 2), 20); n = len(fold(t, size, wide)); lines(im, t, x, y - (n - 1) * size * 0.58, size, wide, 1.16, **k)
def ease(x): x = min(1, max(0, x)); return 1 - (1 - x) ** 3
def come(t, at, sec=0.28): return ease((t - at) / sec)
def box(im, x0, y0, x1, y1, fill, a=1.0, r=0):
    x0, y0, x1, y1 = map(int, (x0, y0, x1, y1)); x0, y0 = max(0, x0), max(0, y0); x1, y1 = min(im.width, x1), min(im.height, y1)
    if x1 <= x0 or y1 <= y0 or a <= 0: return
    m = Image.new("L", (x1 - x0, y1 - y0), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, x1 - x0 - 1, y1 - y0 - 1], r, fill=int(255 * a)); im.paste(fill, (x0, y0, x1, y1), m)
@functools.lru_cache(None)
def shade_mask(h, top): return Image.fromarray(np.repeat((np.linspace(1, 0, h) if top else np.linspace(0, 1, h))[:, None] ** 0.8 * 225, W, 1).astype("u1"))
def shade(im, h, top=False): im.paste((0, 0, 0), (0, 0 if top else H - h, W, h if top else H), shade_mask(h, top))
def tag(im, side, x=48, y=48, s=104): box(im, x, y, x + s, y + s, COL[side], 1, s // 7); put(im, side, x + s / 2, y + s * 0.5, int(s * 0.74), fill=BG, at="m", w="Black")
@functools.lru_cache(None)
def pitch():
    """The plain background: a dark mown pitch with its centre circle."""
    im = Image.new("RGB", (W * 2, H * 2), BG); g = ImageDraw.Draw(im)
    for i in range(0, 12, 2): g.rectangle([i * W // 6, 0, (i + 1) * W // 6, H * 2], fill=(16, 22, 29))
    c = (30, 39, 49); g.line([(W, 0), (W, H * 2)], fill=c, width=7); g.ellipse([W - 620, H - 620, W + 620, H + 620], outline=c, width=7); g.ellipse([W - 14, H - 14, W + 14, H + 14], fill=c); return im.resize((W, H), Image.LANCZOS)

class Clip:
    """Pictures of a film at any size, in order or by jumping. With no film in the slot it gives a panel that says whose film is missing."""
    def __init__(s, path, w=W, h=H, side=None, what="FILM"): s.path, s.w, s.h, s.p, s.next, s.last, s.note, s.end = path, w, h, None, None, None, f"{CFG[WHO.get(side, side)]['name'].upper()}'S {what} GOES HERE" if side else what, round(seconds(path) * FPS) - 1 if path.exists() else 0
    def at(s, t):
        if not s.path.exists(): return s.panel()
        f = min(s.end, max(0, round(t * FPS)))
        if s.p is None or f < s.next or f > s.next + 40:
            s.close(); s.p = subprocess.Popen(["ffmpeg", "-v", "error", "-threads", "1", "-ss", f"{max(0, f / FPS - 0.002):.3f}", "-i", str(s.path), "-vf", f"fps={FPS},scale={s.w}:{s.h}:flags=lanczos", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE); s.next = f
        while s.next <= f:
            b = s.p.stdout.read(s.w * s.h * 3); s.next += 1
            if len(b) == s.w * s.h * 3: s.last = Image.frombytes("RGB", (s.w, s.h), b)
        return s.last.copy()
    def panel(s):
        if s.last is None:
            im = Image.new("RGB", (s.w, s.h), (58, 64, 76)); g = ImageDraw.Draw(im); k = s.w / W
            for x in range(-s.h, s.w, int(92 * k) + 1): g.line([(x, s.h), (x + s.h, 0)], fill=(64, 70, 83), width=max(1, int(28 * k)))
            put(im, s.note, s.w / 2, s.h * 0.46, int(112 * k), at="m"); put(im, "This place is empty. The video is not ready to post.", s.w / 2, s.h * 0.58, int(56 * k), at="m", w="Medium"); s.last = im
        return s.last.copy()
    def close(s):
        if s.p: s.p.stdout.close(); s.p.kill(); s.p.wait(); s.p = None
def T_(v, d): return d if v is None else v
def close(s, t): return max(0, (LONG[s] if FILM[s].exists() else 30) - t)          # t seconds before the end of film s

# ── the scenes: each gets the frames it must draw, and draws them from the time alone ──
CUT = 5 / 3                                                                   # the opening's music has a hit every 1.667 s (measured)
def hook(frames):
    cut = CUT; c = {s: Clip(FILM[s], 1600, 900, s) for s in "AB"}; when = [("A", T_(CFG[WHO["A"]]["hook"][0], 15)), ("B", T_(CFG[WHO["B"]]["hook"][0], 15)), ("A", T_(CFG[WHO["A"]]["hook"][1], 23)), ("B", T_(CFG[WHO["B"]]["hook"][1], 23))]
    for f in frames:
        t = f / FPS; i = min(3, int(t / cut + 1e-3)); side, at = when[i]; im = Image.new("RGB", (W, H)); im.paste(c[side].at(at + t - i * cut), (160, 0)); tag(im, side, 20, 20, 120)
        put(im, "ChatGPT directed one of these adverts." if i < 2 else "Claude directed the other one.", W / 2, 962, 88, come(t - (0 if i < 2 else 2 * cut), 0.05), at="m")
        put(im, "Which AI made which? Comment your guess.", W / 2, 1043, 42, come(t, 0.35), at="m", fill=GOLD, w="Bold"); yield im
def kit(frames):
    c = Clip(KIT, what="THE SHOTS OF THE KIT GO HERE"); name = ["players", "stadium", "boot", "weather", "moves and music"]
    for f in frames:
        t = f / FPS; i = min(4, int(t / 1.1 + 1e-6)); im = c.at(t); shade(im, 420)
        put(im, "Same", 80, 860, 118, 1, fill=DIM, shade=140); put(im, name[i], 80 + font(118).getlength("Same "), 860, 118, come(t - i * 1.1, 0, 0.18), shade=170)
        put(im, "Another Claude chat built this kit. ChatGPT got every file and the same guide.", 84, 985, 40, come(t, 0.5), w="Medium", shade=150); yield im
def message(frames):
    say = ["Direct a 30-second football advert.", "One player and one story.", "Hold his face back at first.", "One real drop, in the sound and the picture together.", "A few words on screen at most.", "Say on screen that an AI made it."]; score = points()[0]
    for f in frames:
        t = f / FPS; im = pitch().copy(); put(im, "Both got the same message", 90, 120, 84, come(t, 0)); a = come(t, 0.35); box(im, 90, 215, 1830, 905, (26, 33, 44), a, 30)
        for i, l in enumerate(say): k = come(t, 0.7 + i * 0.95); put(im, l, 150 - 30 * (1 - k), 292 + i * 107, 76 if i == 0 else 56, k, w="ExtraBold" if i == 0 else "Bold")
        k = min(come(t, 0.5), ease((2.4 - t) / 0.28)); put(im, "SERIES SO FAR", 1830, 84, 32, k, fill=DIM, at="r", w="Bold"); put(im, f"CLAUDE {score['claude']}", 1830, 146, 50, k, fill=MAKER["claude"], at="r"); put(im, f"CHATGPT {score['chatgpt']}", 1830 - font(50).getlength(f"CLAUDE {score['claude']}") - 44, 146, 50, k, fill=MAKER["chatgpt"], at="r")
        put(im, "A coin decided which AI goes first.", 90, 962, 50, come(t, 6.2), w="Bold"); put(im, "HALFTURN is a made-up brand. Every word of the message is in the description.", 90, 1028, 36, come(t, 6.9), fill=DIM, w="Medium"); yield im
def work(frames):
    c = {w: Clip(SCREEN[w], 896, 504, w, "SCREEN") for w in SCREEN}
    for f in frames:
        t = f / FPS; im = pitch().copy(); put(im, "Then nobody helped them", W / 2, 135, 100, come(t, 0), at="m")
        for w, n, x in (("chatgpt", "ChatGPT", 40), ("claude", "Claude", 984)): q = CFG[w].get("screen") or {}; im.paste(c[w].at(q.get("from", 0) + t * q.get("speed", 8)), (x, 250)); put(im, n, x + 448, 830, 84, come(t, 0.2), at="m")
        put(im, f"Real screens, played {(CFG['claude'].get('screen') or {}).get('speed', 8)} times faster", W / 2, 950, 44, come(t, 0.6), at="m", fill=DIM, w="Medium"); yield im
def card(side):
    def go(frames):
        for f in frames: t = f / FPS; im = pitch().copy(); k = 1.06 - 0.06 * ease(t / 0.4); z = int(300 * k); wide = font(int(250 * k)).getlength("Film "); x = W / 2 - (wide + z) / 2; put(im, "Film", x, H / 2, int(250 * k)); tag(im, side, int(x + wide), int(H / 2 - z / 2), z); yield im
    return go
def quiet(frames):
    for f in frames: yield Image.new("RGB", (W, H), (0, 0, 0))
def film(side):
    def go(frames):
        x, w, h = 80, 1760, 990; c = Clip(FILM[side], w, h, side)                # as big as it goes with a strip under it for the letter, our small print and how far it is
        for f in frames:
            im = Image.new("RGB", (W, H)); im.paste(c.at(f / FPS), (x, 0)); tag(im, side, x, 1002, 66); put(im, NOTE, x + 92, 1036, 29, fill=DIM, w="Medium")
            box(im, 1240, 1031, x + w, 1040, (44, 52, 66), 1, 4); box(im, 1240, 1031, 1240 + 600 * (f + 1) / FPS / LONG[side], 1040, COL[side], 1, 4); yield im
    return go
def pair(im, c, t, y=250, dim=None, big=False):
    """The two films next to each other, with their letters under them: big in the middle, or on the left with room for an answer. Returns the middle of that room."""
    for s, x in (("A", 40), ("B", 984)):
        q = c[s].at(t[s]); im.paste(Image.blend(q, Image.new("RGB", q.size, BG), 0.72) if dim == s else q, (x, y)); tag(im, s, *((x + 382, y + 524, 132) if big else (x, y + 566, 108)))
    return {"A": 40 + 513, "B": 984 + 513}
def guess(frames):
    c = {s: Clip(FILM[s], 896, 504, side=s) for s in "AB"}
    for f in frames: t = f / FPS; im = pitch().copy(); put(im, "Which one did ChatGPT make?", W / 2, 115, 100, come(t, 0), at="m"); pair(im, c, {s: 10 + t for s in "AB"}, 215, big=True); put(im, "Pick A or B now. Then see if you change your mind.", W / 2, 965, 56, come(t, 0.9), at="m", w="Bold"); yield im
def message2(frames):
    for f in frames:
        t = f / FPS; im = pitch().copy(); put(im, "You just saw their second try.", 90, 200, 96, come(t, 0)); put(im, "After the first one, both got this:", 90, 330, 60, come(t, 1.5), fill=DIM, w="Bold"); k = come(t, 2.3)
        box(im, 90, 430, 1830, 800, (26, 33, 44), k, 34); lines(im, "Find its three weakest moments and fix them.", 160, 545, 104, 1600, a=k); yield im
def fixes(side):
    def go(frames):
        q = CFG[WHO[side]]["fixes"]; L, R = Clip(FIRST[side], 896, 504, side, "1ST TRY"), Clip(FILM[side], 896, 504, side, "2ND TRY")
        for f in frames:
            t = f / FPS; i = min(2, int(t / 3.4 + 1e-6)); u = t - i * 3.4; d = q[i]; v = min(u % 1.7, 1.55)          # 1.6 s of the changed shot, twice (`first` and `second` in edit.json are where it starts in each try). Any longer and both films run on into a shot nobody changed
            im = pitch().copy(); tag(im, side, 40, 44, 104); put(im, f"What changed in Film {side}", 175, 96, 74); put(im, f"{i + 1} of 3", W - 60, 96, 60, at="r", fill=DIM)
            im.paste(L.at(T_(d["first"], 4 + 8 * i) + v), (40, 240)); im.paste(R.at(T_(d["second"], 4 + 8 * i) + v), (984, 240)); put(im, "First try", 40, 785, 50, fill=DIM); put(im, "Second try", 984, 785, 50, fill=COL[side])
            if d.get("before") and d.get("now"): fit(im, f"“{d['before']}”", 40, 872, 58, 880, 2, 1.16, a=come(u, 0.1), fill=DIM); fit(im, f"“{d['now']}”", 984, 872, 58, 880, 2, 1.16, a=come(u, 0.75))
            else: fit(im, f"“{d['said'] or 'Its own words go here.'}”", 40, 885, 54, 1840, 3, a=come(u, 0.2), w="Bold")
            put(im, "Its own words, cut short. All of them are in the description.", 40, 1032, 32, fill=DIM, w="Medium"); yield im
    return go
CHECK = 1.5; SEG = [3.8, 6.0, 4.4, 3.8, 4.6, 5.0]
def fmt(v, side, none): v = None if v is None else round(v, 1); return f"0:{int(v):02d}.{int(round(v % 1 * 10))}" if v is not None else none if FILM[side].exists() else "?"
def checks(frames):
    c = {s: Clip(FILM[s], 896, 504, side=s) for s in "AB"}; d = {s: CFG[WHO[s]] for s in "AB"}; starts = [CHECK + sum(SEG[:i]) for i in range(6)]
    head = ["1. The first time you see his face", "2. The drop", "3. How long a shot lasts", "4. Does he come back at the end?", "5. The last line"]
    sub = ["The message said: “Hold his face back at first.”", "The message said: “One real drop, in the sound and the picture together.”", "", "The message said: “He comes back at the end.”", "Each AI wrote its own."]
    yes = {True: "Yes", False: "No", None: "?"}
    for f in frames:
        t = f / FPS; im = pitch().copy()
        if t < CHECK: put(im, "Watch them again.", W / 2, 460, 130, come(t, 0), at="m"); put(im, "Five things you can check yourself", W / 2, 610, 64, come(t, 0.35), at="m", fill=DIM, w="Bold"); yield im; continue
        i = max(k for k in range(6) if t >= starts[k] - 1e-6); u = t - starts[i]
        if i == 5:
            put(im, "Five checks", 90, 120, 84); [tag(im, s, x, 70, 100) for s, x in (("A", 900), ("B", 1370))]
            rows = [("First time you see his face", [fmt(d[s]["face"], s, "Never") for s in "AB"]), ("The drop", [fmt(d[s]["drop"], s, "None found") for s in "AB"]), ("A normal shot lasts", [f"{T_(d[s]['middle_shot'], '?')} s" for s in "AB"]), ("He comes back at the end", [yes[d[s]["comes_back"]] for s in "AB"]), ("Last line", [d[s]["last_line"] or "?" for s in "AB"])]
            for j, (n, v) in enumerate(rows):
                k = come(u, 0.15 + j * 0.3); y = 275 + j * 142; box(im, 90, y - 60, 1830, y + 60, (26, 33, 44), k, 18); put(im, n, 130, y, 48, k, w="Bold")
                for s, x in (("A", 900), ("B", 1370)): in_row(im, v["AB".index(s)], x, y, 435, a=k, fill=COL[s])
            yield im; continue
        put(im, head[i], 60, 110, 84, come(u, 0)); put(im, sub[i], 62, 196, 40, come(u, 0.15), fill=DIM, w="Medium"); big = {}
        if i == 0: x = pair(im, c, {s: max(0, T_(d[s]["face"], 6) - 1.4 + min(1.5, u)) for s in "AB"}); big = {s: fmt(d[s]["face"], s, "Never") for s in "AB"}          # runs up to the moment and stops on it
        if i == 1: now = "A" if u < 3 else "B"; x = pair(im, c, {s: max(0, T_(d[s]["drop"], 14) - 1.5) + min(2.95, max(0, u - (0 if s == "A" else 3))) for s in "AB"}, dim="B" if now == "A" else "A"); big = {s: fmt(d[s]["drop"], s, "None found") if u > (1.5 if s == "A" else 4.5) else "" for s in "AB"}
        if i == 2:
            for s, y in (("A", 300), ("B", 600)):
                cuts = [*T_(d[s].get("cuts"), []), LONG[s] if FILM[s].exists() else 30]; tag(im, s, 60, y, 150); n = d[s]["shots"]
                for a, b in zip(cuts, cuts[1:]):
                    k = come(u, 0.25 + a / 30 * 1.3, 0.2); X = 250 + a / 30 * 1600; box(im, X, y, max(X + 3, X + (b - a) / 30 * 1600 - 7), y + 150, COL[s], k, 8)
                put(im, f"{T_(n, '?')} shots. A normal one lasts {T_(d[s]['middle_shot'], '?')} seconds", 250, y + 205, 50, come(u, 1.4), w="Bold")
        if i == 3: x = pair(im, c, {s: max(0, T_(d[s].get("last_seen"), close(s, 2)) - 3.2 + min(3.2, u)) for s in "AB"}); big = {s: yes[d[s]["comes_back"]] for s in "AB"}          # the last 3 seconds he is in
        if i == 4: x = pair(im, c, {s: close(s, 0.6) for s in "AB"}); big = {}; [fit(im, f"“{d[s]['last_line'] or '?'}”", x[s], 870, 58, 740, 3, 1.16, mid=True, a=come(u, 0.3 + 0.6 * "AB".index(s)), at="m", fill=COL[s]) for s in "AB"]
        for s in big: put(im, big[s], x[s], 870, 130, come(u, {0: 1.5, 3: 0.8}.get(i, 1.5 if s == "A" else 4.5), 0.15), at="m", fill=COL[s])
        yield im
def vote(frames):
    c = {s: Clip(FILM[s], 896, 504, side=s) for s in "AB"}
    for f in frames:
        t = f / FPS; im = pitch().copy(); put(im, "Which advert is better?", W / 2, 115, 116, come(t, 0), at="m"); pair(im, c, {s: 18 + t for s in "AB"}, 215, big=True); put(im, "Comment A or B before the reveal", W / 2, 950, 74, come(t, 0.8), at="m")
        k = 1 - max(0, t - 2.5) / 5.5; box(im, W / 2 - 640 * k, 1022, W / 2 + 640 * k, 1040, INK, come(t, 2), 9); yield im
def reveal(frames):
    c = {s: Clip(FILM[s], 896, 504, side=s) for s in "AB"}
    for f in frames:
        t = f / FPS; im = pitch().copy(); pair(im, c, {s: min(close(s, 0.2), 20 + t) for s in "AB"}, 70, big=True)
        for s, at, X in (("A", 0.05, 40), ("B", 1.75, 984)):
            q, col, k, x = CFG[WHO[s]], MAKER[WHO[s]], come(t, at, 0.14), X + 528; box(im, X, 590, X + 896, 850, (26, 33, 44), min(1, k * 1.5), 26); box(im, X + 26, 836, X + 870, 844, col, k, 4); tag(im, s, int(X + 382 - 346 * k), int(594 + 53 * k), 132) if k else None
            put(im, q["name"], x, 686, int(140 * (1.25 - 0.25 * k)), k, fill=col, at="m", w="Black"); put(im, q["with"], x, 788, 46, come(t, at + 0.3), at="m", w="Bold")
            if q["idea"] or t > 3: fit(im, f"Its idea: “{q.get('idea_cut') or q['idea'] or 'its own sentence goes here'}”", X + 448, 906, 42, 860, 3, a=come(t, 3 + 0.3 * "AB".index(s)), at="m", w="Medium")
        yield im
def series(frames):
    score = points()[0]
    for f in frames:
        t = f / FPS; im = pitch().copy(); put(im, "THE SERIES", W / 2, 130, 84, come(t, 0), fill=DIM, at="m")
        for i, (w, x) in enumerate((("claude", 510), ("chatgpt", 1410))): k = come(t, 0.15 + 0.2 * i); box(im, x - 420, 225, x + 420, 745, (26, 33, 44), k, 34); put(im, CFG[w]["name"].upper(), x, 320, 96, k, fill=MAKER[w], at="m", w="Black"); put(im, score[w], x, 555, 300, k, at="m", w="Black")
        put(im, "THE COMMENTS DECIDE THIS ONE", W / 2, 885, 104, come(t, 0.7), fill=GOLD, at="m", w="Black"); yield im
def end(frames):
    from kit2 import brand_big
    base = pitch().convert("RGBA"); brand_big(base, cx=W // 2, y=70, icon=130, size=74); base = base.convert("RGB")
    for f in frames:
        t = f / FPS; im = base.copy(); put(im, "Did you guess right?", W / 2, 340, 120, come(t, 0), at="m"); put(im, "Like it if you did. Comment if you didn't.", W / 2, 455, 50, come(t, 0.5), at="m", fill=DIM, w="Bold")
        k = come(t, 1.1); box(im, 470, 545, 1450, 745, (88, 101, 242), k, 36); put(im, "Join the Discord", W / 2, 610, 74, k, at="m"); put(im, "discord.gg/4kvXDZRBnh   ·   knowitball.co.uk/beta", W / 2, 696, 38, k, at="m", w="Medium")
        put(im, "Follow for more.", W / 2, 865, 116, come(t, 2.2), at="m", fill=GOLD); put(im, "Not made with or endorsed by Nike, OpenAI or Anthropic.", W / 2, 1010, 30, 1, at="m", fill=DIM, w="Medium"); yield im

# ── the running order ──
SC, SOUND, T = [], [], 0.0
def scene(name, sec, fn, uses=(), data=None):
    global T; n = round(sec * FPS); SC.append(dict(name=name, start=T, n=n, fn=fn, uses=[p for p in uses], data=data)); T = round(T + n / FPS, 4); return T - n / FPS
# The game's own orchestra tracks (public/star/music), like v77 to v79. None of them is in the starter kit, so neither advert can share a song with the video:
# Claude's advert drops on the kit's drift-150, and our opening on the same song would have made that film feel like the house favourite.
# Every piece is measured and set to -18 LUFS, 4 under the adverts (-14), so the adverts are the loudest thing in the video.
def music(name, t0, t1, start=0.5, fade=0.4): SOUND.append(("music", REPO / f"public/star/music/{name}.mp3", t0, t1 - t0, start, 1, fade))
def own(side, t0, start, sec, fade=0.02): SOUND.append(("film", FILM[side], t0, sec, start, 1, fade)) if FILM[side].exists() else None
D = {s: CFG[WHO[s]] for s in "AB"}; both = [*FILM.values()]
scene("hook", 4 * CUT, hook, both, [D[s]["hook"] for s in "AB"])
scene("kit", 5.5, kit, [KIT]); scene("message", 9.4, message, (), points())
if all(p.exists() for p in SCREEN.values()): scene("work", 5, work, [*SCREEN.values()], [CFG[w].get("screen") for w in SCREEN])
music("02-working-it-out", 0, T - 0.35, 0.5, 0.6)
for s in "AB":
    scene("card" + s, 1.1, card(s)); scene("quiet" + s, 0.5, quiet); a = scene("film" + s, LONG[s], film(s), [FILM[s]]); own(s, a, 0, LONG[s], 0.15); scene("after" + s, 0.35, quiet)
g = scene("guess", 5, guess, both); scene("message2", 5.4, message2)
if PREVIEW or all(p.exists() for p in FIRST.values()):                        # with one first try missing, neither is shown
    for s in "AB": scene("fixes" + s, 10.2, fixes(s), [FILM[s], FIRST[s]], D[s]["fixes"])
else: print("NOTE: a first try is missing, so the before and after part is left out for both")
c0 = scene("checks", CHECK + sum(SEG), checks, both, D); drop = c0 + CHECK + SEG[0]
music("09-last-attack", g, g + 5, 0.5, 0.5); music("10-good-spell", g + 5, drop - 0.3, 0.5, 0.6); music("02-working-it-out", drop + SEG[1] + 0.1, T, 0.5 + 12 * CUT, 0.5)
for s, at in (("A", 0), ("B", 3)): own(s, drop + at, max(0, T_(D[s]["drop"], 14) - 1.5), 2.95, 0.12)
v = scene("vote", 8, vote, both); music("09-last-attack", v, T - 0.15, 4.578, 0.3); scene("quiet", 0.5, quiet)
r = scene("reveal", 7.5, reveal, both, [(D[s]["name"], D[s]["with"], D[s]["idea"], D[s].get("idea_cut")) for s in "AB"]); scene("series", 2.8, series, (), points()); scene("end", 6, end)
music("03-winning", r + 0.05, T, 0.5, 1.6)

def high(p): return subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=height", "-of", "csv=p=0", str(p)], capture_output=True, text=True).stdout.strip() if p.exists() else "missing"
def missing():
    """What must be there before this is the real video. Numbers nobody looked at count as missing."""
    out = [] if high(KIT) == "1080" else [f"the shots of the kit at full size: node edit/take-in.mjs kit 1080 (now {high(KIT)})"]
    for s in "AB":
        d, n = D[s], WHO[s]
        if not FILM[s].exists(): out.append(f"{n}: the advert"); continue
        if high(FILM[s]) != "1080": out.append(f"{n}: the advert at full size (it is {high(FILM[s])} high, take it in again with 1080)")
        if d["face"] and d["face"] >= 2 * CUT and any(T_(h, 99) + CUT > d["face"] for h in d["hook"]): out.append(f"{n}: the opening shows his face. Move its two hook times to before {d['face'] - CUT:.1f} s")
        out += [f"{n}: {k}" for k in ("idea", "last_line") if not d[k]] + ([] if d.get("looked_at") else [f"{n}: somebody has to look at the measured moments (look {n}), then set looked_at to true"])
        if not FIRST[s].exists(): out.append(f"{n}: its first try (without it the before and after part is left out for both)")
        elif any(not f["said"] or f["first"] is None or f["second"] is None for f in d["fixes"]): out.append(f"{n}: the three fixes, in its own words, with the times")
    return out + [f"_shared/series.json: who won {v}" for v in points()[1]]

# ── making it ──
def mark(im):
    if TEST: box(im, W / 2 - 520, 0, W / 2 + 520, 58, (200, 30, 30)); put(im, "TEST OF THE EDIT. THESE ARE NOT THE ADVERTS.", W / 2, 29, 38, at="m", w="Bold")
    return im
def inner(fn): return inspect.getsource(fn)
def key_of(s, common):
    files = [(p.name, p.stat().st_size, int(p.stat().st_mtime)) if p.exists() else (p.name, 0) for p in s["uses"]]
    return hashlib.md5(json.dumps([common, HALF, inner(s["fn"]), s["name"], s["n"], files, s["data"]], default=str).encode()).hexdigest()[:12]
def loudness(p, start=0, sec=9999):
    o = subprocess.run(["ffmpeg", "-v", "info", "-ss", str(start), "-t", str(sec), "-i", str(p), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr; m = re.findall(r"I:\s+(-?[\d.]+) LUFS", o); return float(m[-1]) if m else -16.0
def load(p, start, sec):
    b = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(start), "-i", str(p), "-t", str(sec), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True).stdout; return np.frombuffer(b, "<f4").reshape(-1, 2).copy()
def soft(x): over = np.abs(x) > 0.7; x[over] = np.sign(x[over]) * (0.7 + 0.16 * np.tanh((np.abs(x[over]) - 0.7) / 0.16)); return x          # no peak above -1.3 dB, so YouTube's own squeezing can't make it crackle
def mix():
    out = np.zeros((round(T * SR) + SR, 2), "f4"); loud = {}
    for kind, p, t0, sec, start, gain, fade in SOUND:
        a = load(p, start, sec)
        if len(a) < sec * SR - SR // 10: print(f"NOTE: {p.name} runs out {sec - len(a) / SR:.1f} s early at {t0:.1f} s")
        if kind == "film": loud.setdefault(p, loudness(p)); gain = 10 ** ((-14 - loud[p]) / 20)
        else: gain = 10 ** ((-18 - loudness(p, start, sec)) / 20)
        a = a * gain; n = min(len(a), max(1, int(fade * SR))); a[-n:] *= np.linspace(1, 0, n)[:, None]; m = min(len(a), 480); a[:m] *= np.linspace(0, 1, m)[:, None]; i = round(t0 * SR); a = a[: len(out) - i]; out[i:i + len(a)] += a
    out = out[: round(T * SR)]; return soft(out)
if __name__ == "__main__":
    if sys.argv[1:2] == ["sheet"]:
        ts = [float(x) for x in sys.argv[3].split(",")] if len(sys.argv) > 3 else [s["start"] + s["n"] / FPS * k for s in SC if not s["name"].startswith(("quiet", "after")) for k in ((0.6,) if s["n"] < 170 else (0.3, 0.9))]
        sh = Image.new("RGB", (1920, 270 * -(-len(ts) // 4))); cell = 0
        for s in SC:
            want = sorted((x for x in ts if s["start"] - 1e-6 <= x < s["start"] + s["n"] / FPS)); fr = [min(s["n"] - 1, int((x - s["start"]) * FPS + 1e-6)) for x in want]
            for x, im in zip(want, s["fn"](fr) if fr else []): im = mark(im).resize((480, 270), Image.LANCZOS); box(im, 0, 246, 78, 270, (0, 0, 0)); put(im, f"{int(x // 60)}:{x % 60:04.1f}", 6, 258, 17, w="Bold"); sh.paste(im, (cell % 4 * 480, cell // 4 * 270)); cell += 1
        sh.save(sys.argv[2], quality=90); print("length", f"{int(T // 60)}:{T % 60:04.1f}", "| empty slots" if PREVIEW else ""); sys.exit()
    if sys.argv[1:2] == ["look"]:
        who = sys.argv[2]; s = "A" if WHO["A"] == who else "B"; d = CFG[who]; L = LONG[s]; ts = []
        for n, at in (("first face", d["face"]), ("the drop", d["drop"])): ts += [(f"{n} {k:+.1f}" if k else f"{n.upper()} {at}", FILM[s], at + k) for k in (-0.4, 0, 0.4, 1.0)] if at is not None else []
        if d["face"]: ts = [(f"before it: {d['face'] * k / 8:.1f}", FILM[s], d["face"] * k / 8) for k in range(8)] + ts
        ts += [("last seen", FILM[s], d.get("last_seen") or 0), ("end -2.5", FILM[s], L - 2.5), ("end -1", FILM[s], L - 1), ("last picture", FILM[s], L - 0.1), ("hook 1", FILM[s], T_(d["hook"][0], 0) + 0.8), ("hook 2", FILM[s], T_(d["hook"][1], 0) + 0.8), ("hook 1 end", FILM[s], T_(d["hook"][0], 0) + 1.55), ("hook 2 end", FILM[s], T_(d["hook"][1], 0) + 1.55)]
        for i, q in enumerate(d["fixes"]): ts += [(f"fix {i + 1} {n} +{k}", p, T_(q[n], 0) + k) for n, p in (("first", FIRST[s]), ("second", FILM[s])) for k in (0.1, 1.55)]
        sh = Image.new("RGB", (1920, 270 * -(-len(ts) // 4)))
        for i, (n, p, t) in enumerate(ts): c = Clip(p, 480, 270); im = c.at(min(max(0, t), L - 0.05)); c.close(); box(im, 0, 240, 230, 270, (0, 0, 0)); put(im, n, 6, 255, 20, w="Bold"); sh.paste(im, (i % 4 * 480, i // 4 * 270))
        sh.save(sys.argv[3], quality=90); print("LOOK at", sys.argv[3], "then set looked_at to true in edit.json"); sys.exit()
    CACHE.mkdir(parents=True, exist_ok=True); text = Path(__file__).read_text().split("# ── the running order")[0]
    for s in SC: text = text.replace(inner(s["fn"]), "")
    text = re.sub(r"(?ms)^def (hook|kit|message|work|card|quiet|film|guess|message2|fixes|checks|vote|reveal|series|end)\(.*?(?=^def |^[A-Z]|^# )", "", text); common = hashlib.md5(text.encode()).hexdigest(); parts = []
    for s in SC:
        out = CACHE / f"{s['name']}_{key_of(s, common)}.mp4"; parts.append(out)
        if out.exists(): print("kept ", s["name"]); continue
        tmp = out.with_suffix(".tmp"); ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", *(["-vf", "scale=960:540"] if HALF else []), "-c:v", "libx264", "-preset", "veryfast", "-threads", "2", "-crf", "24" if HALF else "18", "-pix_fmt", "yuv420p", "-video_track_timescale", "15360", "-f", "mp4", str(tmp)], stdin=subprocess.PIPE)
        for im in s["fn"](range(s["n"])): ff.stdin.write(mark(im).tobytes())
        ff.stdin.close(); ff.wait(); os.replace(tmp, out); print("drawn", s["name"], f"{s['n'] / FPS:.1f} s", flush=True)
    for p in CACHE.glob("*.mp4"):
        if p not in parts: p.unlink()
    (CACHE / "list.txt").write_text("".join(f"file '{p}'\n" for p in parts)); wav = CACHE / "sound.f32"; mix().astype("<f4").tofile(wav); out = SLOTS / ("v80-TEST.mp4" if TEST else "v80-PREVIEW-empty-slots.mp4" if PREVIEW else "v80-DRAFT.mp4" if HALF or missing() else "v80-final.mp4")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(CACHE / "list.txt"), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-i", str(wav), "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", str(out)], check=True); wav.unlink()
    print("MADE", out, f"{int(T // 60)}:{T % 60:04.1f}", "PREVIEW: a slot is empty" if PREVIEW else "")
    if not TEST: print("still missing:", "\n  ".join(["", *missing()]) if missing() else "nothing")
    chapter = dict(hook="Two adverts, two AIs", cardA="Film A", cardB="Film B", guess="Which one did ChatGPT make?", message2="What each one changed", checks="Five things to check yourself", vote="The vote and the reveal"); last = -99
    print("chapters for the description:")
    for q in SC:
        if q["name"] in chapter and q["start"] - last >= 10: last = q["start"]; print(f"  {int(last // 60)}:{int(last % 60):02d} {chapter[q['name']]}")
