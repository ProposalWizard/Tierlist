#!/usr/bin/env python3
"""The whole v80 video, with no voice-over.
    nice -n 10 python3 edit/build_edit.py                        makes the video (small, with empty panels, until both adverts are in)
    nice -n 10 python3 edit/build_edit.py sheet out.jpg [t,t,t]  stills of the whole video, quick
    nice -n 10 python3 edit/build_edit.py look claude out.jpg    the moments take-in.mjs measured, to check by eye before anybody quotes them

THE TWO SLOTS: node edit/take-in.mjs claude <folder or zip>, then node edit/take-in.mjs chatgpt <folder or zip>. Then run this again.
It does not matter who pressed the buttons: Claude's advert can come from our helper or from Harry's own Claude app.
OPTIONAL: Harry's screen recordings of both, as claude-screen.mp4 and chatgpt-screen.mp4. They are used only when both are there.
An empty slot shows the same plain panel on both sides. Nothing of ours ever stands in for an advert (RUL-KIB-002).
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
INK, DIM, BG, COL = (245, 245, 240), (168, 176, 190), (13, 17, 24), {"A": (255, 210, 63), "B": (96, 210, 255)}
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
def fit(im, t, x, y, size, wide, most, gap=1.24, **k):
    """The same, but the words get smaller until they fit in `most` lines."""
    while size > 20 and len(fold(t, size, wide, k.get("w", "ExtraBold"))) > most: size -= 2
    lines(im, t, x, y, size, wide, gap, **k)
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
    """Pictures of a film at any size, in order or by jumping. With no film in the slot it gives the plain panel."""
    def __init__(s, path, w=W, h=H, note="goes here", side=None): s.path, s.w, s.h, s.p, s.next, s.last, s.note, s.side, s.end = path, w, h, None, None, None, note, side, round(seconds(path) * FPS) - 1 if path.exists() else 0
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
            put(im, f"Film {s.side}" if s.side else "Kit", s.w / 2, s.h * 0.44, int(120 * k), at="m"); put(im, s.note, s.w / 2, s.h * 0.58, int(56 * k), at="m", w="Medium"); s.last = im
        return s.last.copy()
    def close(s):
        if s.p: s.p.stdout.close(); s.p.kill(); s.p.wait(); s.p = None
def T_(v, d): return d if v is None else v
def close(s, t): return max(0, (LONG[s] if FILM[s].exists() else 30) - t)          # t seconds before the end of film s

# ── the scenes: each gets the frames it must draw, and draws them from the time alone ──
def hook(frames):
    cut = 1.6; c = {s: Clip(FILM[s], side=s) for s in "AB"}; when = [("A", T_(CFG[WHO["A"]]["hook"][0], 15)), ("B", T_(CFG[WHO["B"]]["hook"][0], 15)), ("A", T_(CFG[WHO["A"]]["hook"][1], 23)), ("B", T_(CFG[WHO["B"]]["hook"][1], 23))]
    for f in frames:
        t = f / FPS; i = min(3, int(t / cut + 1e-6)); side, at = when[i]; im = c[side].at(at + t - i * cut); shade(im, 430); shade(im, 190, True); tag(im, side, 60, 40, 150)
        put(im, "Which AI made which? Comment your guess.", W - 60, 92, 46, come(t, 0.35), at="r", w="Bold", shade=150)
        put(im, "ChatGPT directed one of these adverts." if i < 2 else "Claude directed the other one.", W / 2, 930, 92, come(t - (0 if i < 2 else 2 * cut), 0.05), at="m", shade=170); yield im
def kit(frames):
    c = Clip(KIT, note="shots go here"); name = ["players", "stadium", "boot", "weather", "moves and music"]
    for f in frames:
        t = f / FPS; i = min(4, int(t / 1.1 + 1e-6)); im = c.at(t); shade(im, 420)
        put(im, "Same", 80, 860, 118, 1, fill=DIM, shade=140); put(im, name[i], 80 + font(118).getlength("Same "), 860, 118, come(t - i * 1.1, 0, 0.18), shade=170)
        put(im, "Another Claude chat built this kit. ChatGPT got every file and the same guide.", 84, 985, 40, come(t, 0.5), w="Medium", shade=150); yield im
def message(frames):
    say = ["Direct a 30-second football advert.", "One player and one story.", "Hold his face back at first.", "One real drop, in the sound and the picture together.", "A few words on screen at most.", "Say on screen that an AI made it."]
    for f in frames:
        t = f / FPS; im = pitch().copy(); put(im, "Both got the same message", 90, 120, 84, come(t, 0)); a = come(t, 0.35); box(im, 90, 215, 1290, 905, (26, 33, 44), a, 30)
        for i, l in enumerate(say): k = come(t, 0.7 + i * 0.95); put(im, l, 140 - 30 * (1 - k), 290 + i * 107, 60 if i == 0 else 42, k, w="ExtraBold" if i == 0 else "Bold")
        for i, (n, m) in enumerate([("ChatGPT", ["GPT-6.3 Astra", "High", "in Codex"]), ("Claude", ["Opus 5.6", "High", "in Claude Code"])]):
            k = come(t, 0.9 + i * 0.35); y = 215 + i * 352 + 30 * (1 - k); box(im, 1340, y, 1830, y + 338, (26, 33, 44), k, 30); put(im, n, 1385, y + 78, 64, k); [put(im, q, 1385, y + 160 + j * 54, 38, k, fill=DIM, w="Medium") for j, q in enumerate(m)]
        put(im, "The boot brand is made up: HALFTURN. Every word of the message is in the description.", 90, 985, 40, come(t, 6.6), fill=DIM, w="Medium"); yield im
def work(frames):
    c = {w: Clip(SCREEN[w], 896, 504, "screen recording") for w in SCREEN}
    for f in frames:
        t = f / FPS; im = pitch().copy(); put(im, "Then nobody helped them", W / 2, 135, 100, come(t, 0), at="m")
        for w, n, x in (("chatgpt", "ChatGPT", 40), ("claude", "Claude", 984)): q = CFG[w].get("screen") or {}; im.paste(c[w].at(q.get("from", 0) + t * q.get("speed", 8)), (x, 250)); put(im, n, x + 448, 830, 84, come(t, 0.2), at="m")
        put(im, f"Real screens, played {(CFG['claude'].get('screen') or {}).get('speed', 8)} times faster", W / 2, 950, 44, come(t, 0.6), at="m", fill=DIM, w="Medium"); yield im
def card(side):
    def go(frames):
        for f in frames: t = f / FPS; im = Image.new("RGB", (W, H), COL[side]); put(im, f"Film {side}", W / 2, H / 2 - 10, int(300 * (1.06 - 0.06 * ease(t / 0.4))), fill=BG, at="m", w="Black"); yield im
    return go
def quiet(frames):
    for f in frames: yield Image.new("RGB", (W, H), (0, 0, 0))
def film(side):
    def go(frames):
        c = Clip(FILM[side], side=side)
        for f in frames: im = c.at(f / FPS); tag(im, side, 40, 40, 76); put(im, NOTE, 40, H - 32, 25, 0.85, w="Medium", shade=170); yield im
    return go
def pair(im, c, t, y=250, dim=None):
    """The two films next to each other. Returns the x of each."""
    for s, x in (("A", 40), ("B", 984)):
        q = c[s].at(t[s]); im.paste(Image.blend(q, Image.new("RGB", q.size, BG), 0.72) if dim == s else q, (x, y)); tag(im, s, x + 18, y + 18, 84)
    return {"A": 40 + 448, "B": 984 + 448}
def guess(frames):
    c = {s: Clip(FILM[s], 896, 504, side=s) for s in "AB"}
    for f in frames: t = f / FPS; im = pitch().copy(); put(im, "Which one did ChatGPT make?", W / 2, 135, 100, come(t, 0), at="m"); pair(im, c, {s: 10 + t for s in "AB"}); put(im, "Pick A or B now. Then see if you change your mind.", W / 2, 900, 56, come(t, 0.9), at="m", w="Bold"); yield im
def message2(frames):
    for f in frames:
        t = f / FPS; im = pitch().copy(); put(im, "You just saw their second try.", 90, 200, 96, come(t, 0)); put(im, "After the first one, both got this:", 90, 330, 60, come(t, 1.5), fill=DIM, w="Bold"); k = come(t, 2.3)
        box(im, 90, 430, 1830, 800, (26, 33, 44), k, 34); lines(im, "Find its three weakest moments and fix them.", 160, 545, 104, 1600, a=k); yield im
def fixes(side):
    def go(frames):
        q = CFG[WHO[side]]["fixes"]; L, R = Clip(FIRST[side], 896, 504, "first try goes here", side), Clip(FILM[side], 896, 504, "second try goes here", side)
        for f in frames:
            t = f / FPS; i = min(2, int(t / 3.4 + 1e-6)); u = t - i * 3.4; d = q[i]; im = pitch().copy(); tag(im, side, 40, 44, 104); put(im, f"What changed in Film {side}", 175, 96, 74); put(im, f"{i + 1} of 3", W - 60, 96, 60, at="r", fill=DIM)
            im.paste(L.at(T_(d["first"], 4 + 8 * i) + u), (40, 240)); im.paste(R.at(T_(d["second"], 4 + 8 * i) + u), (984, 240)); put(im, "First try", 40, 785, 50, fill=DIM); put(im, "Second try", 984, 785, 50, fill=COL[side])
            fit(im, f"“{d['said'] or 'Its own words go here.'}”", 40, 885, 54, 1840, 3, a=come(u, 0.2), w="Bold"); yield im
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
            put(im, "Five checks", 90, 120, 84); [tag(im, s, x, 70, 100) for s, x in (("A", 1080), ("B", 1500))]
            rows = [("First time you see his face", [fmt(d[s]["face"], s, "Never") for s in "AB"]), ("The drop", [fmt(d[s]["drop"], s, "None found") for s in "AB"]), ("A normal shot lasts", [f"{T_(d[s]['middle_shot'], '?')} s" for s in "AB"]), ("He comes back at the end", [yes[d[s]["comes_back"]] for s in "AB"]), ("Last line", [d[s]["last_line"] or "?" for s in "AB"])]
            for j, (n, v) in enumerate(rows):
                k = come(u, 0.15 + j * 0.3); y = 275 + j * 142; box(im, 90, y - 60, 1830, y + 60, (26, 33, 44), k, 18); put(im, n, 130, y, 48, k, w="Bold")
                for s, x, z in (("A", 1080, 390), ("B", 1500, 310)): long = font(58).getlength(v["AB".index(s)]) > z; (fit(im, v["AB".index(s)], x, y - 18, 30, z, 2, a=k, fill=COL[s], w="Bold") if long else put(im, v["AB".index(s)], x, y, 58, k, fill=COL[s]))
            yield im; continue
        put(im, head[i], 60, 110, 84, come(u, 0)); put(im, sub[i], 62, 196, 40, come(u, 0.15), fill=DIM, w="Medium"); big = {}
        if i == 0: x = pair(im, c, {s: T_(d[s]["face"], 6) + 0.1 for s in "AB"}); big = {s: fmt(d[s]["face"], s, "Never") for s in "AB"}
        if i == 1: now = "A" if u < 3 else "B"; x = pair(im, c, {s: max(0, T_(d[s]["drop"], 14) - 1.5) + min(2.95, max(0, u - (0 if s == "A" else 3))) for s in "AB"}, dim="B" if now == "A" else "A"); big = {s: fmt(d[s]["drop"], s, "None found") if u > (1.5 if s == "A" else 4.5) else "" for s in "AB"}
        if i == 2:
            for s, y in (("A", 300), ("B", 600)):
                cuts = [*T_(d[s].get("cuts"), []), LONG[s] if FILM[s].exists() else 30]; tag(im, s, 60, y, 150); n = d[s]["shots"]
                for a, b in zip(cuts, cuts[1:]):
                    k = come(u, 0.25 + a / 30 * 1.3, 0.2); X = 250 + a / 30 * 1600; box(im, X, y, max(X + 3, X + (b - a) / 30 * 1600 - 7), y + 150, COL[s], k, 8)
                put(im, f"{T_(n, '?')} shots. A normal one lasts {T_(d[s]['middle_shot'], '?')} seconds", 250, y + 205, 50, come(u, 1.4), w="Bold")
        if i == 3: x = pair(im, c, {s: close(s, 2) if d[s].get("last_seen") is None else d[s]["last_seen"] for s in "AB"}); big = {s: yes[d[s]["comes_back"]] for s in "AB"}
        if i == 4: x = pair(im, c, {s: close(s, 0.6) for s in "AB"}); big = {}; [fit(im, f"“{d[s]['last_line'] or '?'}”", x[s], 850, 58, 860, 3, a=come(u, 0.3 + 0.6 * "AB".index(s)), at="m", fill=COL[s]) for s in "AB"]
        for s in big: put(im, big[s], x[s], 870, 130, come(u, 0.4 if i != 1 else (1.5 if s == "A" else 4.5), 0.15), at="m", fill=COL[s])
        yield im
def vote(frames):
    c = {s: Clip(FILM[s], 896, 504, side=s) for s in "AB"}
    for f in frames:
        t = f / FPS; im = pitch().copy(); put(im, "Which advert is better?", W / 2, 130, 116, come(t, 0), at="m"); pair(im, c, {s: 18 + t for s in "AB"}, 245); put(im, "Comment A or B before the reveal", W / 2, 860, 74, come(t, 0.8), at="m")
        k = 1 - max(0, t - 2.5) / 5.5; box(im, W / 2 - 640 * k, 960, W / 2 + 640 * k, 980, INK, come(t, 2), 9); yield im
def reveal(frames):
    c = {s: Clip(FILM[s], 896, 504, side=s) for s in "AB"}
    for f in frames:
        t = f / FPS; im = pitch().copy(); x = pair(im, c, {s: min(close(s, 0.2), 20 + t) for s in "AB"}, 90)
        for s, at in (("A", 0.1), ("B", 1.6)):
            q = CFG[WHO[s]]; k = come(t, at, 0.14); put(im, q["name"], x[s], 700, int(150 * (1.25 - 0.25 * k)), k, fill=COL[s], at="m", w="Black"); put(im, q["with"], x[s], 805, 38, come(t, at + 0.3), at="m", fill=DIM, w="Medium")
            if q["idea"] or t > 3: fit(im, f"Its idea: “{q['idea'] or 'its own sentence goes here'}”", x[s], 890, 38, 860, 4, a=come(t, 3 + 0.3 * "AB".index(s)), at="m", w="Medium")
        yield im
def end(frames):
    from kit2 import brand_big
    base = pitch().convert("RGBA"); brand_big(base, cx=W // 2, y=70, icon=130, size=74); base = base.convert("RGB")
    for f in frames:
        t = f / FPS; im = base.copy(); put(im, "Did you guess right?", W / 2, 340, 120, come(t, 0), at="m"); put(im, "Like it if you did. Comment if you didn't.", W / 2, 455, 50, come(t, 0.5), at="m", fill=DIM, w="Bold")
        k = come(t, 1.1); box(im, 470, 545, 1450, 745, (88, 101, 242), k, 36); put(im, "Join the Discord", W / 2, 610, 74, k, at="m"); put(im, "discord.gg/4kvXDZRBnh   ·   knowitball.co.uk/beta", W / 2, 696, 38, k, at="m", w="Medium")
        put(im, "Follow for more.", W / 2, 865, 116, come(t, 2.2), at="m", fill=COL["A"]); put(im, "Not made with or endorsed by Nike, OpenAI or Anthropic.", W / 2, 1010, 30, 1, at="m", fill=DIM, w="Medium"); yield im

# ── the running order ──
SC, SOUND, T = [], [], 0.0
def scene(name, sec, fn, uses=(), data=None):
    global T; n = round(sec * FPS); SC.append(dict(name=name, start=T, n=n, fn=fn, uses=[p for p in uses], data=data)); T = round(T + n / FPS, 4); return T - n / FPS
# our music sits at about -20 LUFS, 4 under the adverts (-16), so the adverts are the loudest thing in the video
def music(name, t0, t1, gain=0.5, start=0, fade=0.4): SOUND.append(("music", REPO / f"public/star/edits/{name}.mp3", t0, t1 - t0, start, gain, fade))
def own(side, t0, start, sec, fade=0.02): SOUND.append(("film", FILM[side], t0, sec, start, 1, fade)) if FILM[side].exists() else None
D = {s: CFG[WHO[s]] for s in "AB"}; both = [*FILM.values()]
t = scene("hook", 6.4, hook, both, [D[s]["hook"] for s in "AB"]); music("drift-150", 0, 6.4, 0.55, 6.4, 0.25)
k0 = scene("kit", 5.5, kit, [KIT]); scene("message", 9.4, message)
if all(p.exists() for p in SCREEN.values()): scene("work", 5, work, [*SCREEN.values()], [CFG[w].get("screen") for w in SCREEN])
music("tape-96", k0, T - 0.35, 0.5, 5.0, 0.6)
for s in "AB":
    scene("card" + s, 1.1, card(s)); scene("quiet" + s, 0.5, quiet); a = scene("film" + s, LONG[s], film(s), [FILM[s]]); own(s, a, 0, LONG[s], 0.15); scene("after" + s, 0.35, quiet)
g = scene("guess", 5, guess, both); scene("message2", 5.4, message2)
if PREVIEW or all(p.exists() for p in FIRST.values()):                        # with one first try missing, neither is shown
    for s in "AB": scene("fixes" + s, 10.2, fixes(s), [FILM[s], FIRST[s]], D[s]["fixes"])
else: print("NOTE: a first try is missing, so the before and after part is left out for both")
c0 = scene("checks", CHECK + sum(SEG), checks, both, D); drop = c0 + CHECK + SEG[0]
music("ice-140", g, g + 5, 0.9, 0, 0.5); music("halo-80", g + 5, drop - 0.3, 0.55, 0, 0.6); music("tape-96", drop + SEG[1] + 0.1, T, 0.5, 10.0, 0.5)
for s, at in (("A", 0), ("B", 3)): own(s, drop + at, max(0, T_(D[s]["drop"], 14) - 1.5), 2.95, 0.12)
v = scene("vote", 8, vote, both); music("ice-140", v, T - 0.15, 0.9, 6.9, 0.3); scene("quiet", 0.5, quiet)
r = scene("reveal", 7.5, reveal, both, [(D[s]["name"], D[s]["with"], D[s]["idea"]) for s in "AB"]); scene("end", 6, end); music("drift-150", r + 0.05, T, 0.5, 6.4, 1.6)

def missing():
    """What must be there before this is the real video. Numbers nobody looked at count as missing."""
    out = []
    for s in "AB":
        d, n = D[s], WHO[s]
        if not FILM[s].exists(): out.append(f"{n}: the advert"); continue
        q = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=height", "-of", "csv=p=0", str(FILM[s])], capture_output=True, text=True).stdout.strip()
        if q != "1080": out.append(f"{n}: the advert at full size (it is {q} high, take it in again with 1080)")
        out += [f"{n}: {k}" for k in ("idea", "last_line") if not d[k]] + ([] if d.get("looked_at") else [f"{n}: somebody has to look at the measured moments (look {n}), then set looked_at to true"])
        if not FIRST[s].exists(): out.append(f"{n}: its first try (without it the before and after part is left out for both)")
        elif any(not f["said"] or f["first"] is None or f["second"] is None for f in d["fixes"]): out.append(f"{n}: the three fixes, in its own words, with the times")
    return out

# ── making it ──
def mark(im):
    if TEST: box(im, W / 2 - 520, 0, W / 2 + 520, 58, (200, 30, 30)); put(im, "TEST OF THE EDIT. THESE ARE NOT THE ADVERTS.", W / 2, 29, 38, at="m", w="Bold")
    return im
def inner(fn): return inspect.getsource(fn)
def key_of(s, common):
    files = [(p.name, p.stat().st_size, int(p.stat().st_mtime)) if p.exists() else (p.name, 0) for p in s["uses"]]
    return hashlib.md5(json.dumps([common, HALF, inner(s["fn"]), s["name"], s["n"], files, s["data"]], default=str).encode()).hexdigest()[:12]
def loudness(p):
    o = subprocess.run(["ffmpeg", "-v", "info", "-i", str(p), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr; m = re.findall(r"I:\s+(-?[\d.]+) LUFS", o); return float(m[-1]) if m else -16.0
def load(p, start, sec):
    b = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(start), "-i", str(p), "-t", str(sec), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True).stdout; return np.frombuffer(b, "<f4").reshape(-1, 2).copy()
def mix():
    out = np.zeros((round(T * SR) + SR, 2), "f4"); loud = {}
    for kind, p, t0, sec, start, gain, fade in SOUND:
        a = load(p, start, sec)
        if len(a) < sec * SR - SR // 10: print(f"NOTE: {p.name} runs out {sec - len(a) / SR:.1f} s early at {t0:.1f} s")
        if kind == "film": loud.setdefault(p, loudness(p)); gain = 10 ** ((-16 - loud[p]) / 20)
        a = a * gain; n = min(len(a), max(1, int(fade * SR))); a[-n:] *= np.linspace(1, 0, n)[:, None]; m = min(len(a), 480); a[:m] *= np.linspace(0, 1, m)[:, None]; i = round(t0 * SR); a = a[: len(out) - i]; out[i:i + len(a)] += a
    out = out[: round(T * SR)]; over = np.abs(out) > 0.8; out[over] = np.sign(out[over]) * (0.8 + 0.19 * np.tanh((np.abs(out[over]) - 0.8) / 0.19)); return out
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
        for i, q in enumerate(d["fixes"]): ts += [(f"fix {i + 1} {n} +{k}", p, T_(q[n], 0) + k) for n, p in (("first", FIRST[s]), ("second", FILM[s])) for k in (0.5, 2.5)]
        sh = Image.new("RGB", (1920, 270 * -(-len(ts) // 4)))
        for i, (n, p, t) in enumerate(ts): c = Clip(p, 480, 270); im = c.at(min(max(0, t), L - 0.05)); c.close(); box(im, 0, 240, 230, 270, (0, 0, 0)); put(im, n, 6, 255, 20, w="Bold"); sh.paste(im, (i % 4 * 480, i // 4 * 270))
        sh.save(sys.argv[3], quality=90); print("LOOK at", sys.argv[3], "then set looked_at to true in edit.json"); sys.exit()
    CACHE.mkdir(parents=True, exist_ok=True); text = Path(__file__).read_text().split("# ── the running order")[0]
    for s in SC: text = text.replace(inner(s["fn"]), "")
    text = re.sub(r"(?ms)^def (hook|kit|message|work|card|quiet|film|guess|message2|fixes|checks|vote|reveal|end)\(.*?(?=^def |^[A-Z]|^# )", "", text); common = hashlib.md5(text.encode()).hexdigest(); parts = []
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
