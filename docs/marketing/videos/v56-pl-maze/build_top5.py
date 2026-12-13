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
from PIL import ImageChops, Image, ImageDraw, ImageFilter, ImageFont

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
COUNT = 2.0                                               # 2-1 countdown before anyone moves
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
        bspeed = 2.4 if nleft > 10 else 3.2
        mspeed = 8.0 + 0.05 * out_n + 0.8 * max(0, since - 1.0) if nleft > 10 else 6.0 + 1.0 * max(0, since - 1.0)   # fast through the crowd, a real chase for the last 10   # faster per catch, and hungrier the longer it goes without one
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
    rest = [c for c in CLUBS if c not in want]; random.Random(seed * 7 + 1).shuffle(rest)   # no A-to-Z order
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

def monster_img(s=96, chomp=0.0, look=(0.0, 0.0), T=0.0):
    """The VAR beast (ours): a round crimson monster with gold horns, angry eyes that look where it is going,
    a huge saw-tooth mouth that never stops chomping, and VAR on its forehead. Drawn at 3x, then shrunk."""
    k = 3; S = (s + 40) * k; im = Image.new("RGBA", (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    cx, cy = S / 2, S / 2 + 6 * k; r = s / 2 * k
    # horns
    for sg in (-1, 1):
        hx = cx + sg * r * 0.55
        d.polygon([(hx - sg * r * 0.25, cy - r * 0.62), (hx + sg * r * 0.45, cy - r * 1.32), (hx + sg * r * 0.22, cy - r * 0.55)], fill=(255, 205, 60), outline=(60, 20, 10), width=3 * k)
    # body
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(60, 8, 18))
    d.ellipse([cx - r + 5 * k, cy - r + 5 * k, cx + r - 5 * k, cy + r - 5 * k], fill=(225, 30, 55))
    d.ellipse([cx - r * 0.75, cy - r * 0.85, cx + r * 0.1, cy - r * 0.35], fill=(255, 90, 105))      # shine
    d.text((cx, cy - r * 0.68), "VAR", font=ANT(int(r * 0.30)), fill=(255, 235, 150), anchor="mm")
    # eyes
    lx, ly = look
    for sg in (-1, 1):
        ex, ey = cx + sg * r * 0.36, cy - r * 0.22; er = r * 0.24
        d.ellipse([ex - er, ey - er, ex + er, ey + er], fill=WHITE, outline=(40, 0, 10), width=2 * k)
        pr_ = er * 0.5; px, py = ex + lx * er * 0.42, ey + ly * er * 0.42
        d.ellipse([px - pr_, py - pr_, px + pr_, py + pr_], fill=(15, 0, 5))
        d.ellipse([px - pr_ * 0.35 - 2 * k, py - pr_ * 0.6, px - 2 * k + pr_ * 0.15, py - pr_ * 0.1], fill=WHITE)
        d.line([(ex + sg * er * 1.2, ey - er * 1.45), (ex - sg * er * 0.95, ey - er * 0.55)], fill=(40, 0, 10), width=8 * k)   # angry brow: high outside, low in the middle
    # mouth: opens and shuts all the time, wide on a catch
    o = 0.25 + 0.35 * (0.5 + 0.5 * math.sin(T * 2 * math.pi * 5.5)); o = max(o, chomp)
    mw, mt = r * 0.62, cy + r * 0.22; mh = r * (0.12 + 0.52 * o)
    d.rounded_rectangle([cx - mw, mt, cx + mw, mt + mh], radius=int(10 * k), fill=(30, 0, 8), outline=(40, 0, 10), width=2 * k)
    d.ellipse([cx - mw * 0.5, mt + mh * 0.55, cx + mw * 0.5, mt + mh + r * 0.05], fill=(240, 80, 120))   # tongue
    n = 6; tw = 2 * mw / n
    for i in range(n):
        x0 = cx - mw + i * tw
        d.polygon([(x0 + 2 * k, mt), (x0 + tw - 2 * k, mt), (x0 + tw / 2, mt + min(mh * 0.45, r * 0.2))], fill=WHITE)
        if i % 2 == 0: d.polygon([(x0 + tw * 0.3, mt + mh), (x0 + tw * 1.2, mt + mh), (x0 + tw * 0.75, mt + mh - min(mh * 0.4, r * 0.17))], fill=WHITE)
    return im.resize((S // k, S // k), Image.LANCZOS)

def run(seed, stills=None):
    open_, track, events = simulate(seed)
    MAZE = maze_layer(open_); BALLS = {c: ball_img(c) for c in CLUBS}; win = next(b for b in CLUBS if b not in [e[1] for e in events])
    T_END = len(track) / FPS; TOTAL = T_END + 4.5
    T_C = next((e[0] + 0.25 for e in events if e[2] == 10), None)      # the moment 10 clubs are left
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
        if T_C is not None and T_C <= T < T_C + 3.4:      # Harry 13 Dec: "add a comment who wins now at some point"
            u = T - T_C; sc = min(1.0, u / 0.18) * (1 + 0.12 * math.sin(min(1, u / 0.18) * math.pi)) * (1 + 0.03 * math.sin(T * 2 * math.pi * 2.2))
            if u > 3.1: sc *= max(0, (3.4 - u) / 0.3)
            if sc > 0.02:
                pw, ph = 920, 150; pill = Image.new("RGBA", (pw + 40, ph + 80), (0, 0, 0, 0)); pd = ImageDraw.Draw(pill)
                pd.rounded_rectangle([20, 26, 20 + pw, 26 + ph], radius=75, fill=(0, 0, 0, 150))
                pd.rounded_rectangle([20, 14, 20 + pw, 14 + ph], radius=75, fill=GOLD, outline=(20, 10, 0), width=6)
                pd.text((20 + pw / 2, 14 + ph / 2 - 4), "COMMENT WHO WINS NOW!", font=ANT(78), fill=(16, 4, 26), anchor="mm")
                pill = pill.resize((max(1, int(pill.width * sc)), max(1, int(pill.height * sc))), Image.LANCZOS)
                im.alpha_composite(pill, (int(W / 2 - pill.width / 2), int(MY + 70 - pill.height / 2)))
        # clubs
        for (p, alive, tout), club in zip(st, CLUBS):
            if alive:
                bi = BALLS[club]; im.alpha_composite(bi, (int(p[0] - bi.width / 2), int(p[1] - bi.height / 2)))
                if left <= 5: ImageDraw.Draw(im).text((p[0], p[1] + 34), club, font=INT(24), fill=WHITE, anchor="mm", stroke_width=3, stroke_fill=(0, 0, 0))
            elif tout is not None and T - tout < 0.35:      # pop
                u = (T - tout) / 0.35; bi = BALLS[club].resize((int(BALLS[club].width * (1 + 0.8 * u)),) * 2, Image.BILINEAR)
                bi.putalpha(bi.getchannel("A").point(lambda v: int(v * (1 - u)))); im.alpha_composite(bi, (int(p[0] - bi.width / 2), int(p[1] - bi.height / 2)))
        # monster: chomps all the time, lunges on a catch, leaves a trail, sparks fly
        ce = [T - e[0] for e in events if 0 <= T - e[0] < 0.35]; hit = 1 - min(ce) / 0.35 if ce else 0.0
        pm = track[max(0, k - 2)][1]; vx, vy = mpos[0] - pm[0], mpos[1] - pm[1]; vl = math.hypot(vx, vy) or 1
        look = (vx / vl, vy / vl) if vl > 1.5 else (0.0, 0.3)
        ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
        for j, al in ((9, 50), (6, 80), (3, 120)):                       # speed trail
            q = track[max(0, k - j)][1]
            if math.hypot(q[0] - mpos[0], q[1] - mpos[1]) > 8:
                d.ellipse([q[0] - 34, q[1] - 34, q[0] + 34, q[1] + 34], fill=(255, 40, 70, al))
        for e in events:                                                  # sparks + badge shards on every catch
            u = T - e[0]
            if 0 <= u < 0.5:
                rr = random.Random(hash(e[1]) & 0xffff); bp = track[min(len(track) - 1, int(e[0] * FPS))][1]
                for _ in range(16):
                    an = rr.uniform(0, 2 * math.pi); sp = rr.uniform(160, 420); sz = rr.uniform(4, 9) * (1 - u / 0.5)
                    x = bp[0] + math.cos(an) * sp * u; y = bp[1] + math.sin(an) * sp * u + 300 * u * u
                    d.ellipse([x - sz, y - sz, x + sz, y + sz], fill=rr.choice([GOLD, WHITE, RED, (255, 150, 40)]))
        im.alpha_composite(ov)
        mi = monster_img(chomp=0.25 + 0.75 * hit, look=look, T=T)
        bob = math.sin(T * 2 * math.pi * 3.2); sq = 1 + 0.06 * bob + 0.28 * hit
        mi = mi.resize((int(mi.width * sq * (1 + 0.04 * bob)), int(mi.height * sq * (1 - 0.05 * bob))), Image.BILINEAR)
        mi = mi.rotate(-8 * look[0] + 4 * math.sin(T * 2 * math.pi * 1.7), resample=Image.BICUBIC, expand=True)
        im.alpha_composite(mi, (int(mpos[0] - mi.width / 2), int(mpos[1] - mi.height / 2 - 4 - 6 * abs(bob))))
        if hit > 0.6:                                                     # a little screen shake on the bite
            sh = int(7 * (hit - 0.6) / 0.4); im = ImageChops.offset(im, random.Random(int(T * 100)).randint(-sh, sh), random.Random(int(T * 77)).randint(-sh, sh))
        d = ImageDraw.Draw(im)
        d.text((W - 60, MY + R * CS + 40), "KNOWITBALL", font=INT(30), fill=(150, 130, 170), anchor="rm")
        if T < COUNT:   # 2, 1 countdown, one second each, as the original reel shows it
            n = 2 - int(T / (COUNT / 2)); l = pp.fit_italic(str(n), 300, GOLD, 400, shadow=(0, 0, 0), sw=8); im.alpha_composite(l, (int(W / 2 - l.width / 2), int(MY + R * CS / 2 - l.height / 2)))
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
    wav = WK + "/mix.wav"; mix(wav, events, T_END, TOTAL, T_C)
    out = WK + "/knowitball-v56-pl-maze.mp4"
    ff = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                           "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-crf", "19", "-preset", "medium", "-pix_fmt", "yuv420p",
                           "-c:a", "aac", "-b:a", "192k", "-t", f"{TOTAL:.3f}", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    for i in range(int(TOTAL * FPS)): ff.stdin.write(frame(i).tobytes())
    ff.stdin.close(); ff.wait(); print(out, round(TOTAL, 1), "s, winner", win)

SR = 44100
B = 60 / 132                                        # the v53 track: 132 bpm, A minor, Am F C G, one chord a bar
PROG = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
def mix(path, events, T_END, TOTAL, T_C=None):
    """Harry 13 Dec: "the music could be more satisfying". The bed is still our own v53 groove, but every catch now PLAYS
    the song: a marimba note from the chord that is sounding, climbing note by note while the monster is on a run,
    falling back when it pauses. The last 10 add a glockenspiel and a low piano note, the final chase gets a riser and
    the music drops away, and the win lands on a big C major piano chord with a glock run up."""
    os.environ.setdefault("VSCO_DIR", REPO + "/.recordings/vsco/vsco")
    sys.path.insert(0, REPO + "/tools/game-music"); import sampler
    sampler.CACHE = WK + "/pitch_cache.json"; sampler._cache = json.load(open(sampler.CACHE)) if os.path.exists(sampler.CACHE) else {}
    mar = sampler.Inst("Percussion/Marimba/*.wav", gain=1.0, release=0.3)
    glk = sampler.Inst("Percussion/Glock/*.wav", gain=0.55, release=0.6)
    pno = sampler.Inst("Keys/Upright Piano/*.wav", gain=0.8, release=0.6)
    tr = REPO + "/.recordings/v53-every-city-chelsea/track.wav"
    if not os.path.exists(tr): subprocess.run([sys.executable, REPO + "/docs/marketing/videos/v53-every-city-chelsea/music.py"], check=True)
    w = wave.open(tr); mus = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).astype(np.float32) / 32768; w.close()
    a0 = int(4 * B * SR); loop = mus[a0:int(64 * B * SR)]; LOOP = len(loop) / SR
    need = int(TOTAL * SR); bed = np.concatenate([loop] * (need // len(loop) + 1))[:need].copy()
    # the bed ducks for the final chase and comes back for the winner
    env = np.full(need, 0.45, np.float32); tl = events[-2][0] if len(events) > 1 else T_END - 3
    i0, i1 = int(tl * SR), int(T_END * SR); env[i0:i1] = np.linspace(0.45, 0.22, i1 - i0); env[i1:] = 0.45
    bed *= env[:, None]
    def chord(t): return PROG[int((t % LOOP) / (4 * B)) % 4]
    def tones(ch, lo, hi): return sorted({p + 12 * k for p in ch for k in range(-3, 5) if lo <= p + 12 * k <= hi})
    mx = sampler.Mix(TOTAL + 2)
    step = 0; last = -9
    for n, (t, club, left) in enumerate(events):
        step = step + 1 if t - last < 0.7 else 0; last = t       # a run climbs, a pause starts again from the bottom
        ts = tones(chord(t), 69, 93); p = ts[min(step, len(ts) - 1)] if step < len(ts) else ts[-1 - (step % 3)]
        late = left < 10
        mx.add(mar, p, t, 0.35, min(127, 92 + 3 * min(step, 8) + (14 if late else 0)), "dry")
        if late:
            mx.add(glk, p + 12, t, 0.5, 96, "wet"); mx.add(pno, chord(t)[0] - 12, t, 0.8, 88, "wet")
    if T_C is not None:                                    # "COMMENT WHO WINS NOW!": two bright notes
        mx.add(glk, 88, T_C, 0.3, 110, "wet"); mx.add(glk, 93, T_C + 0.16, 0.6, 118, "wet")
    # the win: C major, piano low to high, glock run up
    for j, q in enumerate([36, 48, 55, 60, 64, 67, 72]): mx.add(pno, q, T_END, 3.0, 112, "wet")
    for j, q in enumerate([72, 76, 79, 84, 88, 91, 96]): mx.add(glk, q, T_END + 0.07 * j, 0.6, 100 + j * 3, "wet")
    notes = np.zeros((2, need), np.float32)
    for g, x in mx.groups.items():
        x = mx.hall(x, wet=0.25) if g == "wet" else mx.hall(x, wet=0.1); notes[:, :] += x[:, :need]
    notes = notes.T * (0.9 / (np.abs(notes[:, :int(T_END * SR)]).max() + 1e-9))   # level set by the catches, not the big win chord
    notes[int(T_END * SR):] *= 0.5
    out = bed + notes * 1.0
    # a low thump under every catch (the bite), and a riser into the last catch
    t = np.arange(int(0.16 * SR)) / SR; thump = (np.sin(2 * np.pi * (90 - 180 * t) * t) * np.exp(-t / 0.05)).astype(np.float32)
    def put(x, tt, g):
        i = int(tt * SR); m = min(len(x), len(out) - i)
        if m > 0: out[i:i + m] += (x[:m] * g)[:, None]
    tp = np.arange(int(0.05 * SR)) / SR; pop = (np.sin(2 * np.pi * (700 * tp + 9000 * tp * tp)) * np.exp(-tp / 0.012)).astype(np.float32)   # a bubble pop
    for e in events: put(thump, e[0], 0.45 if e[2] >= 10 else 0.7); put(pop, e[0], 0.3)
    if len(events) > 1:
        d = T_END - tl; n_ = int(d * SR); tt = np.arange(n_) / SR
        noise = np.random.default_rng(5).standard_normal(n_).astype(np.float32)
        from scipy.signal import sosfilt, butter
        hi = sosfilt(butter(2, 1500, "high", fs=SR, output="sos"), noise).astype(np.float32)
        put(hi * (tt / d) ** 2.2 * 0.5, tl, 1.0)
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", REPO + "/docs/marketing/videos/_template-every-game/sfx/stamp.mp3", "-f", "s16le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    put(np.frombuffer(raw, np.int16).astype(np.float32) / 32768, T_END, 0.45)
    fade = int(0.8 * SR); out[-fade:] *= np.linspace(1, 0, fade)[:, None]; out /= np.abs(out).max() / 0.9
    tmp = WK + "/raw.wav"
    with wave.open(tmp, "wb") as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((out * 32767).astype(np.int16).tobytes())
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp, "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "44100", path], check=True); os.remove(tmp)

if __name__ == "__main__":
    a = sys.argv[1:]
    if "--search" in a:
        good = []
        for sd in range(1, 120):
            r = score(sd)
            if r and 40 <= r[0] <= 65 and r[2] <= 4.0: good.append((sd, round(r[0], 1), round(r[1], 1), round(r[2], 1)))
        good.sort(key=lambda g: -g[2]); print("seed, length s, final-two chase s, longest lull s:", good[:8]); sys.exit()
    seed = int(a[a.index("--seed") + 1]) if "--seed" in a else 1
    if "--ending" in a: rig(seed, a[a.index("--ending") + 1].split(","))
    run(seed, [float(x) for x in a[a.index("--still") + 1:]] if "--still" in a else None)
