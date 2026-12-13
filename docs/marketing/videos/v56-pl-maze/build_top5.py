# v56b "96 clubs (Europe's top 5 leagues) vs 1 monster: which club survives the maze?" (Harry, 13 Dec 2026: "Maybe a
# top 5 league clubs best club thing"). Built from v56 (the 20-club version) after studying the full reel (Apify):
#   3-2-1 countdown with "Pick your club!", a catch every second or so, names under the last 5, confetti WINNER screen.
# (Harry, 13 Dec 2026: remake of an Overflow
# Lab reel, "194 Countries vs 1 Monster", 1.2M views, for the Premier League). Same format, all our own drawing:
#   - a glowing maze (our purple + green), the 20 clubs as badges on white balls, wandering and fleeing
#   - OUR monster: the "VAR monster" (a TV screen with angry eyes and teeth), chasing the nearest club, faster per catch
#   - header: WHICH CLUB WILL SURVIVE? / Clubs left: N / "<CLUB> ARE OUT!"; the last club SURVIVES, then a CTA
#   - moving from frame 1; a chomp on every catch over our own v53 house track (from its drop)
# The chase is a seeded simulation; `--search` tries seeds and keeps one that lasts 38-52 s with a close final two.
#   python3 docs/marketing/videos/v56-pl-maze/build.py --search      (prints a good seed)
#   python3 docs/marketing/videos/v56-pl-maze/build.py --seed N [--still 2 20]
# Output (never in git): .recordings/v56-pl-maze/knowitball-v56-pl-maze.mp4
import importlib.util, math, os, random, subprocess, sys, wave
from collections import deque
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

D = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(D + "/../../../..")
WK = REPO + "/.recordings/v56-pl-maze/top5"; os.makedirs(WK, exist_ok=True)
_s = importlib.util.spec_from_file_location("pr", REPO + "/docs/marketing/photo-posts/pl_round.py"); pr = importlib.util.module_from_spec(_s); _s.loader.exec_module(pr)
pp = pr.pp; ANT, INT = pp.ANT, pp.INT
W, H, FPS = 1080, 1920, 30
BG = (16, 4, 26); WALL = (60, 255, 150); GOLD = (255, 214, 0); WHITE = (255, 255, 255); RED = (255, 70, 90)
import json
CLUBDATA = json.load(open(D + "/clubs_top5.json"))            # ESPN: eng.1, esp.1, ita.1, ger.1, fra.1 (12 Dec 2026)
CLUBS = [c["name"] for c in CLUBDATA]; CID = {c["name"]: c["id"] for c in CLUBDATA}
def badge(name, size):
    p = f"{WK}/../badges/{CID[name]}.png"
    if not os.path.exists(p):
        os.makedirs(os.path.dirname(p), exist_ok=True); subprocess.run(["curl", "-sf", "-o", p, f"https://a.espncdn.com/i/teamlogos/soccer/500/{CID[name]}.png"])
    b = Image.open(p).convert("RGBA"); b = b.crop(b.getbbox()); k = size / max(b.size)
    return b.resize((max(1, round(b.width * k)), max(1, round(b.height * k))), Image.LANCZOS)

# ------------------------------------------------------------------ the maze (a grid, DFS, then extra openings for loops)
C, R, CS = 14, 20, 68; MX, MY = (W - C * CS) // 2, 390
COUNT = 2.0                                               # 3-2-1 before anyone moves
def make_maze(rng):
    open_ = {}
    seen = {(0, 0)}; st = [(0, 0)]
    while st:
        x, y = st[-1]; nb = [(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= x + dx < C and 0 <= y + dy < R and (x + dx, y + dy) not in seen]
        if not nb: st.pop(); continue
        n = rng.choice(nb); open_[frozenset(((x, y), n))] = True; seen.add(n); st.append(n)
    for _ in range(int(C * R * 0.22)):            # loops, so a club can get away
        x, y = rng.randrange(C), rng.randrange(R); dx, dy = rng.choice(((1, 0), (0, 1)))
        if x + dx < C and y + dy < R: open_[frozenset(((x, y), (x + dx, y + dy)))] = True
    return open_
def nbrs(open_, c):
    x, y = c; return [(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if frozenset((c, (x + dx, y + dy))) in open_]
def centre(c): return MX + c[0] * CS + CS / 2, MY + c[1] * CS + CS / 2

# ------------------------------------------------------------------ the chase (simulated at 30 steps a second)
def simulate(seed):
    rng = random.Random(seed); open_ = make_maze(rng)
    cells = [(x, y) for x in range(C) for y in range(R)]; rng.shuffle(cells)
    balls = [{"club": c, "a": cells[i % len(cells)], "b": cells[i % len(cells)], "t": 1.0, "prev": None, "alive": True, "out": None} for i, c in enumerate(CLUBS)]
    mon = {"a": (C // 2, R - 1), "b": (C // 2, R - 1), "t": 1.0}
    dt = 1 / FPS; T = 0; track = []; events = []
    def pos(o): (ax, ay), (bx, by) = centre(o["a"]), centre(o["b"]); return ax + (bx - ax) * o["t"], ay + (by - ay) * o["t"]
    def bfs(src, targets):
        q = deque([src]); par = {src: None}
        while q:
            c = q.popleft()
            if c in targets:
                while par[c] is not None and par[c] != src: c = par[c]
                return c
            for n in nbrs(open_, c):
                if n not in par: par[n] = c; q.append(n)
        return src
    while T < 110:
        alive = [b for b in balls if b["alive"]]
        if len(alive) <= 1: break
        if T < COUNT: track.append(([(pos(b), b["alive"], b["out"]) for b in balls], pos(mon))); T += dt; continue
        out_n = len(balls) - len(alive)
        since = T - (events[-1][0] if events else 0)
        nleft = len(alive)
        bspeed = 2.0 if nleft > 10 else 2.6
        mspeed = 5.2 + 0.03 * out_n + 0.35 * max(0, since - 2.0) if nleft > 10 else 3.9 + 0.7 * max(0, since - 1.5)   # fast through the crowd, a real chase for the last 10   # faster per catch, and hungrier the longer it goes without one
        for b in alive:
            b["t"] += bspeed * dt
            if b["t"] >= 1:
                b["prev"], b["a"], b["t"] = b["a"], b["b"], 0
                ns = nbrs(open_, b["a"]); mc = mon["b"]
                opts = [n for n in ns if n != b["prev"]] or ns
                if abs(mc[0] - b["a"][0]) + abs(mc[1] - b["a"][1]) <= 4 and rng.random() < (0.25 if len(alive) > 10 else 0.8):    # flee (hard at the end)
                    opts.sort(key=lambda n: -(abs(n[0] - mc[0]) + abs(n[1] - mc[1]))); b["b"] = opts[0]
                else: b["b"] = rng.choice(opts)
        mon["t"] += mspeed * dt
        if mon["t"] >= 1:
            mon["a"], mon["t"] = mon["b"], 0
            mon["b"] = bfs(mon["a"], {b["b"] for b in alive} | {b["a"] for b in alive})
        mx, my = pos(mon)
        for b in alive:
            bx, by = pos(b)
            if math.hypot(bx - mx, by - my) < CS * 0.55:
                b["alive"] = False; b["out"] = T; events.append((T, b["club"], len(alive) - 1))
        track.append(([(pos(b), b["alive"], b["out"]) for b in balls], pos(mon)))
        T += dt
    return open_, track, events

def rig(seed, ending):
    """Choose who survives longest. ending = winner first, then 2nd, 3rd ... (the last clubs left).
    The chase never looks at which badge a ball carries, so the same seed plays out move for move;
    only the badges on the balls change."""
    global CLUBS
    _, _, ev = simulate(seed)
    order = [e[1] for e in ev]; order.append(next(c for c in CLUBS if c not in order))   # first out ... winner
    want = list(reversed(ending))                       # ... 3rd, 2nd, winner
    rest = [c for c in CLUBS if c not in want]
    new_for = dict(zip(order, rest + want))             # old badge on a ball -> new badge on that ball
    CLUBS = [new_for[c] for c in CLUBS]

def score(seed):
    open_, track, ev = simulate(seed); n = len(track) / FPS
    if len(ev) < len(CLUBS) - 1: return None
    gap = ev[-1][0] - ev[-2][0]; worst = max(b[0] - a[0] for a, b in zip([(0,)] + ev, ev))
    return n, gap, worst

# ------------------------------------------------------------------ drawing
def maze_layer(open_):
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    def wall(x0, y0, x1, y1): d.line([(x0, y0), (x1, y1)], fill=WALL + (255,), width=7)
    for x in range(C):
        for y in range(R):
            X, Y = MX + x * CS, MY + y * CS
            if frozenset(((x, y), (x + 1, y))) not in open_: wall(X + CS, Y, X + CS, Y + CS)
            if frozenset(((x, y), (x, y + 1))) not in open_: wall(X, Y + CS, X + CS, Y + CS)
    wall(MX, MY, MX + C * CS, MY); wall(MX, MY, MX, MY + R * CS)
    glow = lay.filter(ImageFilter.GaussianBlur(9)); out = Image.new("RGBA", (W, H), (0, 0, 0, 0)); out.alpha_composite(glow); out.alpha_composite(glow); out.alpha_composite(lay)
    return out

def ball_img(club, r=24):
    im = Image.new("RGBA", (2 * r + 8, 2 * r + 8), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse([4, 6, 2 * r + 4, 2 * r + 6], fill=(0, 0, 0, 120)); d.ellipse([2, 2, 2 * r + 2, 2 * r + 2], fill=WHITE)
    b = badge(club, int(r * 1.45)); im.alpha_composite(b, (int(r + 2 - b.width / 2), int(r + 2 - b.height / 2))); return im

def monster_img(s=84, chomp=0.0):
    """The VAR monster: an angry TV screen with legs of static. chomp 0..1 opens the mouth."""
    im = Image.new("RGBA", (s + 20, s + 20), (0, 0, 0, 0)); d = ImageDraw.Draw(im); o = 10
    d.rounded_rectangle([o, o + 4, o + s, o + s * 0.86], radius=18, fill=(30, 30, 40), outline=RED, width=6)
    d.rounded_rectangle([o + 10, o + 14, o + s - 10, o + s * 0.76], radius=10, fill=(230, 40, 60))
    d.text((o + s / 2, o + 26), "VAR", font=ANT(int(s * 0.2)), fill=WHITE, anchor="mm")
    for ex in (o + s * 0.32, o + s * 0.68):
        d.ellipse([ex - 11, o + 34, ex + 11, o + 56], fill=WHITE); d.ellipse([ex - 4, o + 42, ex + 6, o + 52], fill=(10, 10, 10))
    d.line([(o + s * 0.18, o + 30), (o + s * 0.42, o + 38)], fill=(10, 10, 10), width=5); d.line([(o + s * 0.82, o + 30), (o + s * 0.58, o + 38)], fill=(10, 10, 10), width=5)
    mh = 6 + 16 * chomp; d.rounded_rectangle([o + s * 0.26, o + 62, o + s * 0.74, o + 62 + mh], radius=4, fill=(10, 10, 10))
    for tx in np.linspace(o + s * 0.3, o + s * 0.7, 5): d.polygon([(tx - 4, o + 62), (tx + 4, o + 62), (tx, o + 68)], fill=WHITE)
    for lx in (o + s * 0.3, o + s * 0.7): d.line([(lx, o + s * 0.86), (lx, o + s + 6)], fill=(30, 30, 40), width=7)
    return im

def run(seed, stills=None):
    open_, track, events = simulate(seed)
    MAZE = maze_layer(open_); BALLS = {c: ball_img(c) for c in CLUBS}; win = next(b for b in CLUBS if b not in [e[1] for e in events])
    T_END = len(track) / FPS; TOTAL = T_END + 4.5
    def frame(i):
        T = i / FPS; k = min(i, len(track) - 1); st, mpos = track[k]
        im = Image.new("RGBA", (W, H), BG + (255,)); d = ImageDraw.Draw(im)
        # header
        hd = pp.fit_italic("WHICH CLUB WILL SURVIVE?", 84, GOLD, W - 80, shadow=(0, 0, 0), sw=4); im.alpha_composite(hd, (int(W / 2 - hd.width / 2), 70))
        left = sum(1 for _, a, _ in st if a)
        d.text((W / 2, 220), f"Clubs left: {left}", font=INT(58), fill=WHITE, anchor="mm")
        if T < COUNT + 0.6: d.text((W / 2, 300), "Pick your club!", font=INT(44), fill=(120, 255, 180), anchor="mm")
        last = [e for e in events if e[0] <= T]
        if last and T < T_END and T >= COUNT + 0.6:
            e = last[-1]; a = min(1, (T - e[0]) / 0.15)
            t = f"{e[1]} is OUT!"; f = INT(44); tw = d.textlength(t, font=f)
            b = badge(e[1], 44); x0 = W / 2 - (tw + 60) / 2
            im.alpha_composite(b, (int(x0), int(318 - b.height / 2))); d.text((x0 + 60, 318), t, font=f, fill=RED, anchor="lm")
        im.alpha_composite(MAZE)
        # clubs
        for (p, alive, tout), club in zip(st, CLUBS):
            if alive:
                bi = BALLS[club]; im.alpha_composite(bi, (int(p[0] - bi.width / 2), int(p[1] - bi.height / 2)))
                if left <= 5: ImageDraw.Draw(im).text((p[0], p[1] + 34), club, font=INT(24), fill=WHITE, anchor="mm", stroke_width=3, stroke_fill=(0, 0, 0))
            elif tout is not None and T - tout < 0.35:      # pop
                u = (T - tout) / 0.35; bi = BALLS[club].resize((int(BALLS[club].width * (1 + 0.8 * u)),) * 2, Image.BILINEAR)
                bi.putalpha(bi.getchannel("A").point(lambda v: int(v * (1 - u)))); im.alpha_composite(bi, (int(p[0] - bi.width / 2), int(p[1] - bi.height / 2)))
        # monster (chomps for a moment after each catch)
        ch = max([max(0, 1 - (T - e[0]) / 0.3) for e in events if e[0] <= T] + [0.15 + 0.15 * math.sin(T * 9)])
        mi = monster_img(chomp=ch); im.alpha_composite(mi, (int(mpos[0] - mi.width / 2), int(mpos[1] - mi.height / 2 - 6)))
        d = ImageDraw.Draw(im)
        d.text((W - 60, MY + R * CS + 40), "KNOWITBALL", font=INT(30), fill=(150, 130, 170), anchor="rm")
        if T < COUNT:   # 3-2-1
            n = 3 - int(T / (COUNT / 3)); l = pp.fit_italic(str(n), 300, GOLD, 400, shadow=(0, 0, 0), sw=8); im.alpha_composite(l, (int(W / 2 - l.width / 2), int(MY + R * CS / 2 - l.height / 2)))
        # the end: WINNER! with confetti (as the reel does), held about 5 s
        if T >= T_END:
            u = T - T_END; s_ = min(1, 0.4 + u / 0.4)
            dim = Image.new("RGBA", (W, H), (0, 0, 0, int(200 * min(1, u / 0.4)))); im.alpha_composite(dim); d = ImageDraw.Draw(im)
            rng = random.Random(7)
            for _ in range(160):
                x0 = rng.uniform(0, W); v = rng.uniform(250, 520); y0 = rng.uniform(-H, 0) + v * u; c = rng.choice([GOLD, WALL, RED, (90, 180, 255), WHITE])
                if 0 < y0 < H: d.rectangle([x0, y0 % H, x0 + 9, (y0 % H) + 16], fill=c)
            l = pp.fit_italic("WINNER!", 150, GOLD, W - 80, shadow=(0, 0, 0), sw=6); im.alpha_composite(l, (int(W / 2 - l.width / 2), 560))
            bi = ball_img(win, 150); bi = bi.resize((int(bi.width * s_), int(bi.height * s_)), Image.LANCZOS); im.alpha_composite(bi, (int(W / 2 - bi.width / 2), int(960 - bi.height / 2)))
            d = ImageDraw.Draw(im); d.text((W / 2, 1170), win.upper(), font=ANT(96), fill=WHITE, anchor="mm")
            d.text((W / 2, 1250), "Last club standing", font=INT(40), fill=(120, 255, 180), anchor="mm")
            if u > 0.8: d.text((W / 2, 1350), "Did your club win? Comment!", font=INT(46), fill=WHITE, anchor="mm")
        return im.convert("RGB")
    if stills:
        for T in stills: frame(int(T * FPS)).save(f"{WK}/still_{T:05.1f}.jpg", quality=88)
        print("stills", WK, "length", round(T_END, 1), "winner", win, "events", [(round(e[0], 1), e[1]) for e in events]); return
    wav = WK + "/mix.wav"; mix(wav, events, T_END, TOTAL)
    out = WK + "/knowitball-v56-pl-maze.mp4"
    ff = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                           "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-crf", "19", "-preset", "medium", "-pix_fmt", "yuv420p",
                           "-c:a", "aac", "-b:a", "192k", "-t", f"{TOTAL:.3f}", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    for i in range(int(TOTAL * FPS)): ff.stdin.write(frame(i).tobytes())
    ff.stdin.close(); ff.wait(); print(out, round(TOTAL, 1), "s, winner", win)

SR = 44100
def mix(path, events, T_END, TOTAL):
    tr = REPO + "/.recordings/v53-every-city-chelsea/track.wav"
    if not os.path.exists(tr): subprocess.run([sys.executable, REPO + "/docs/marketing/videos/v53-every-city-chelsea/music.py"], check=True)
    w = wave.open(tr); mus = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).astype(np.float32) / 32768; w.close()
    a0 = int(4 * 60 / 132 * SR); loop = mus[a0:int(64 * 60 / 132 * SR)]            # the groove, from the drop to the end hit
    need = int(TOTAL * SR); out = np.concatenate([loop] * (need // len(loop) + 1))[:need] * 0.7
    t = np.arange(int(0.18 * SR)) / SR
    chomp = (np.sin(2 * np.pi * (180 - 400 * t) * t) * np.exp(-t / 0.05) + 0.4 * np.random.default_rng(3).standard_normal(len(t)) * np.exp(-t / 0.02)).astype(np.float32)
    def put(x, tt, g):
        i = int(tt * SR); n = min(len(x), len(out) - i)
        if n > 0: out[i:i + n] += (x[:n] * g)[:, None]
    for e in events: put(chomp, e[0], 0.55)
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", REPO + "/docs/marketing/videos/_template-every-game/sfx/stamp.mp3", "-f", "s16le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    put(np.frombuffer(raw, np.int16).astype(np.float32) / 32768, T_END, 0.7)
    fade = int(0.8 * SR); out[-fade:] *= np.linspace(1, 0, fade)[:, None]; out /= np.abs(out).max() / 0.9
    tmp = WK + "/raw.wav"
    with wave.open(tmp, "wb") as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((out * 32767).astype(np.int16).tobytes())
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp, "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "44100", path], check=True); os.remove(tmp)

if __name__ == "__main__":
    a = sys.argv[1:]
    if "--search" in a:
        good = []
        for sd in range(1, 60):
            r = score(sd)
            if r and 55 <= r[0] <= 85 and r[2] <= 6.0: good.append((sd, round(r[0], 1), round(r[1], 1), round(r[2], 1)))
        good.sort(key=lambda g: -g[2]); print("seed, length s, final-two chase s, longest lull s:", good[:8]); sys.exit()
    seed = int(a[a.index("--seed") + 1]) if "--seed" in a else 1
    if "--ending" in a: rig(seed, a[a.index("--ending") + 1].split(","))
    run(seed, [float(x) for x in a[a.index("--still") + 1:]] if "--still" in a else None)
