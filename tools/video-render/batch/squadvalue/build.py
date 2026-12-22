# SQUAD VALUE (two starting XIs, side by side). Perfected 15 Dec 2026 from Man City v Chelsea (Harry's v56 engine, Mikey's data).
# LOCKED: everything in this file except what lists/<name>.json gives. Read HANDOFF_SQUADVALUE.md first.
#   python3 build.py lists/<name>.json [--still 4 9 13.5] [--cover]
# Output (never in git): .recordings/squadvalue/<name>.mp4
import importlib.util, json, math, os, subprocess, sys, urllib.request
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

D = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(D + "/../../../..")
WK = REPO + "/.recordings/squadvalue"; os.makedirs(WK + "/faces", exist_ok=True); os.makedirs(WK + "/badges", exist_ok=True)
FA = REPO + "/docs/marketing/videos/v22-poch-training-cones/build/assets/"
ANT = lambda s: ImageFont.truetype(FA + "Anton.ttf", s)
INT = lambda s, w="ExtraBold": ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-" + w + ".otf", s)

_args = [a for a in sys.argv[1:] if a.endswith(".json")]
CFG = json.load(open(_args[0] if _args else D + "/lists/mancity_chelsea.json")); NAME = os.path.basename(_args[0] if _args else "mancity_chelsea.json")[:-5]
for _a in _args: sys.argv.remove(_a)
def rgb(h): h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
TA, TB = CFG["home"], CFG["away"]
W, H, FPS = 1080, 1920, 30
BG = rgb(CFG.get("bg", "#96d48c")); GRID = (255, 255, 255, 40)        # light green (Harry: "the white still doesn't contrast the bars enough, maybe green is the way")
CITY, CITY_D, CHE, CHE_D = rgb(TA["fill"]), rgb(TA["block"]), rgb(TB["fill"]), rgb(TB["block"])
WHITE = (255, 255, 255); NAVY = rgb(TA["ink"]); INK_B = rgb(TB["ink"]); GREY = (70, 105, 70); EMPTY = (255, 255, 255, 120); INK = (14, 48, 24)
XM = None
if CFG.get("xmas"):   # Christmas version, see xmas.py; without it nothing below changes
    import xmas as XM
    BG = rgb(CFG.get("bg", "#14603f")); GRID = (255, 255, 255, 14); EMPTY = (232, 246, 240, 225); INK = (255, 250, 236); GREY = (62, 98, 80)

ROWS = [(r["home"], r["homeM"], str(r["homeId"]), r["away"], r["awayM"], str(r["awayId"])) for r in CFG["rows"]]   # 11 rows, top to bottom
assert len(ROWS) == 11
HT = sum(r[1] for r in ROWS); AT = sum(r[4] for r in ROWS)
ROW_Y0, ROW_STEP, BH = 560, 96, 31                       # row centres 560 + 96 i; bar 31 px above and below
X0, X1, BLK = 150, 930, 160                              # bar ends and the value block width
FILL = 1.6
B = 60 / 132                                             # our v53 house track (own-made, 132 bpm); the beat drops at beat 4
# Harry, 12 Dec 2026: "why always taking seconds to get into it": the music starts AT the drop (track beat 4), so the
# first row fills from frame 1; rows on every second beat after that.
AUDIO_OFF = 4 * B
GAP = CFG.get("rowBeats", 2)                           # beats between rows; 2 = the locked look, 2.5 = about 2 s longer (Mikey, 22 Dec 2026, Hull v Liverpool)
STARTS_BOTTOM_UP = [B * GAP * k for k in range(11)]
START = {10 - k: t for k, t in enumerate(STARTS_BOTTOM_UP)}
TOTAL = STARTS_BOTTOM_UP[-1] + FILL + 1.4


def badge(eid, size):
    """Club crest from ESPN (same pictures the other Knowitball videos use), cached in .recordings/squadvalue/badges."""
    p = f"{WK}/badges/{eid}.png"
    if not os.path.exists(p): subprocess.run(["curl", "-sf", "-o", p, f"https://a.espncdn.com/i/teamlogos/soccer/500/{eid}.png"], check=True)
    b = Image.open(p).convert("RGBA"); b = b.crop(b.getbbox()); k = size / max(b.size)
    return b.resize((max(1, round(b.width * k)), max(1, round(b.height * k))), Image.LANCZOS)
def face(pid):
    """Cut-out portrait of one player: the game's own picture, public bucket player-portraits/<sofifa id>.png."""
    p = f"{WK}/faces/{pid}.png"
    if not os.path.exists(p):
        old = REPO + f"/.recordings/v55-squad-value/faces/{pid}.png"
        if os.path.exists(old): return old
        urllib.request.urlretrieve(f"https://cagkgfketucousksgtbk.supabase.co/storage/v1/object/public/tierlist-images/player-portraits/{pid}.png", p)
    return p

COVER_DY = 28   # cover only: badges and title sit this many px lower (Mikey, 15 Dec 2026: "a tiny bit lower")
CDY = COVER_DY
NO_GLOW = False
def ease(x, p=2.2): x = min(1, max(0, x)); return 1 - (1 - x) ** p
def yc(i): return ROW_Y0 + ROW_STEP * i

def background():
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); g = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(g)
    d = ImageDraw.Draw(im)                                   # (the grid is drawn per frame, drifting)
    for nm, cx in ((TA["espn"], W / 2 - 58), (TB["espn"], W / 2 + 58)):
        d.ellipse([cx - 64, 120, cx + 64, 248], fill=WHITE, outline=(205, 212, 222), width=3); b = badge(nm, 104); im.alpha_composite(b, (int(cx - b.width / 2), int(184 - b.height / 2)))
    d.text((W / 2, 300), CFG.get("title", "SQUAD VALUE"), font=ANT(84), fill=INK, anchor="mm")
    d.text((W / 2, 466), CFG.get("sub", "Starting XI"), font=INT(28, "Bold"), fill=INK, anchor="mm")
    for i in range(11):   # the empty bar for every row (drawn once)
        y = yc(i); lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(lay).rounded_rectangle([X0, y - BH, X1, y + BH], radius=14, fill=EMPTY); im.alpha_composite(lay)
    lg = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../ucl/brand.png")).convert("RGBA")   # the real Knowitball logo, same as the other videos
    lg = lg.resize((int(lg.width * 96 / lg.height), 96), Image.LANCZOS); im.alpha_composite(lg, (int(W / 2 - lg.width / 2), H - 80 - 48))
    return im
BASE = background(); BASE_FG = BASE
def grid_layer():
    g = Image.new("RGBA", (W + 90, H + 90), (0, 0, 0, 0)); d = ImageDraw.Draw(g)
    for x in range(0, W + 90, 90): d.line([(x, 0), (x, H + 90)], fill=GRID, width=2)
    for y in range(0, H + 90, 90): d.line([(0, y), (W + 90, y)], fill=GRID, width=2)
    return g
GRIDL = grid_layer()
def beat_pulse(T): return math.exp(-((T % B) / 0.11))        # 1 on each beat, falling away (always something moving)

HEADK = 1.28    # only used when the list says "headNorm": true
def head(pid, size=124):
    p = Image.open(face(pid)).convert("RGBA"); p = p.crop(p.getbbox())
    if CFG.get("headNorm"):
        # one scale for every head (the portraits all come with the face about the same size), so a narrow cut-out is no longer blown up
        k = HEADK; p = p.resize((int(p.width * k), int(p.height * k)), Image.LANCZOS)
        L = max(0, (p.width - size) // 2); p = p.crop((L, 0, L + min(p.width, size), min(p.height, int(size * 1.0))))
        c = Image.new("RGBA", (size, p.height), (0, 0, 0, 0)); c.alpha_composite(p, ((size - p.width) // 2, 0)); p = c
    else:
        k = size / p.width; p = p.resize((size, int(p.height * k)), Image.LANCZOS)
        p = p.crop((0, 0, size, min(p.height, int(size * 1.0))))          # head and a little shoulder
    sh = Image.new("RGBA", p.size, (0, 0, 0, 0)); sh.putalpha(p.getchannel("A").point(lambda v: int(v * 0.45)))
    out = Image.new("RGBA", (size + 8, p.height + 8), (0, 0, 0, 0)); out.alpha_composite(sh.filter(ImageFilter.GaussianBlur(4)), (5, 7)); out.alpha_composite(p, (0, 0))
    return out
HEADS = [(head(r[2]), head(r[5])) for r in ROWS]

def money(v, dec=False): return f"€{v:.1f}M" if dec else f"€{v:.0f}M"   # dec only for a value like €0.7M (a row whose value is not a whole number)

def pop_scale(u):   # 0 -> 1 with a small overshoot, over 0.25 s
    if u <= 0: return 0.0
    if u >= 0.25: return 1.0
    x = u / 0.25; return 1 + 0.18 * math.sin(math.pi * x) * (1 - x) + (x - 1) * 0 if x > 0.5 else 0.6 + 0.8 * x

def text_img(t, font, fill):
    d = ImageDraw.Draw(Image.new("L", (1, 1))); w = int(d.textlength(t, font=font)) + 8; h = int(font.size * 1.4)
    lay = Image.new("RGBA", (w, h), (0, 0, 0, 0)); ImageDraw.Draw(lay).text((4, h / 2), t, font=font, fill=fill, anchor="lm"); return lay

def frame(T):
    im = Image.new("RGBA", (W, H), BG + (255,)); o = int(T * 28) % 90
    im.alpha_composite(GRIDL.crop((o, o, o + W, o + H)))
    if XM: XM.behind(im, T, B)
    im.alpha_composite(BASE_FG); d = ImageDraw.Draw(im); th = ta = 0
    bp = beat_pulse(T)
    for i, (hn, hv, _, an, av, _) in enumerate(ROWS):
        y = yc(i); u = (T - START[i]) / FILL; q = ease(u); h, a = hv * q, av * q; th += h; ta += a
        share = hv / (hv + av); split = X0 + BLK + (X1 - X0 - 2 * BLK) * share
        # end blocks (always there) and the fill growing from them towards the split
        ce = X0 + BLK + (split - X0 - BLK) * q; ke = X1 - BLK - (X1 - BLK - split) * q
        d.rounded_rectangle([X0, y - BH, X0 + BLK, y + BH], radius=14, fill=CITY_D); d.rectangle([X0 + BLK - 14, y - BH, X0 + BLK, y + BH], fill=CITY_D)
        d.rounded_rectangle([X1 - BLK, y - BH, X1, y + BH], radius=14, fill=CHE_D); d.rectangle([X1 - BLK, y - BH, X1 - BLK + 14, y + BH], fill=CHE_D)
        if q > 0:
            d.rectangle([X0 + BLK, y - BH, ce, y + BH], fill=CITY); d.rectangle([ke, y - BH, X1 - BLK, y + BH], fill=CHE)
        sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sh).rounded_rectangle([X0 + 6, y - BH + 4, X1 - 6, y - BH + 14], radius=5, fill=(255, 255, 255, 46))
        im.alpha_composite(sh); d = ImageDraw.Draw(im)   # a soft shine along the top, the original's tube look
        # names: grey in the middle before and during the fill; at the end the winner's name slides beside its block
        done = T - (START[i] + FILL * 0.9); home_win = hv >= av
        nf = INT(28, "Bold")
        if done < 0:
            d.text((X0 + BLK + 30, y), hn, font=nf, fill=NAVY if ce > X0 + BLK + 30 + d.textlength(hn, font=nf) else GREY, anchor="lm")
            d.text((X1 - BLK - 30, y), an, font=nf, fill=INK_B if ke < X1 - BLK - 30 - d.textlength(an, font=nf) else GREY, anchor="rm")
        else:
            m = ease(done / 0.3, 3); nm = hn if home_win else an
            f = INT(34)
            room = (split - (X0 + BLK + 22) - 20) if home_win else ((X1 - BLK - 22) - split - 20)
            while d.textlength(nm, font=f) > room and f.size > 18: f = INT(f.size - 1)
            if home_win: x = (X0 + BLK + 30) + (X0 + BLK + 20 - (X0 + BLK + 30)) * m; d.text((x, y), nm, font=f, fill=NAVY, anchor="lm")
            else: x = (X1 - BLK - 30) + (X1 - BLK - 20 - (X1 - BLK - 30)) * m; d.text((x, y), nm, font=f, fill=INK_B, anchor="rm")
            # the loser's name fades out where it sat
            lose = an if home_win else hn; fade = int(255 * (1 - m))
            if fade > 8:
                col = (INK_B if home_win else NAVY) + (fade,); lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
                ImageDraw.Draw(lay).text((X1 - BLK - 30, y) if home_win else (X0 + BLK + 30, y), lose, font=nf, fill=col, anchor="rm" if home_win else "lm")
                im.alpha_composite(lay); d = ImageDraw.Draw(im)
        # values in the end blocks: count up, pop when the row lands
        s = 1 + 0.16 * math.exp(-max(0, T - START[i] - FILL) / 0.12) if T >= START[i] + FILL else 1
        for val, cx, ink, tgt in ((h, X0 + BLK / 2, WHITE, hv), (a, X1 - BLK / 2, WHITE, av)):
            dec = tgt % 1 != 0
            fs = 48
            while ImageDraw.Draw(im).textlength(money(max(val, 1) if val < 1 else val, dec), font=ANT(fs)) > BLK - 22 and fs > 30: fs -= 2
            t = text_img(money(val, dec), ANT(int(fs * s)), ink); im.alpha_composite(t, (int(cx - t.width / 2), int(y - t.height / 2 + 1)))
        d = ImageDraw.Draw(im)
        hh, ha = HEADS[i]; k = 1 + 0.035 * bp                # heads bounce a little on every beat
        if bp > 0.05: hh = hh.resize((int(hh.width * k), int(hh.height * k)), Image.BILINEAR); ha = ha.resize((int(ha.width * k), int(ha.height * k)), Image.BILINEAR)
        im.alpha_composite(hh, (int(X0 - hh.width + 14), int(y + BH - hh.height + 8)))
        im.alpha_composite(ha, (int(X1 - 14), int(y + BH - ha.height + 8)))
        d = ImageDraw.Draw(im)
    # the top bar is a tug of war: it splits by the running totals (50/50 at the start)
    x0, x1, y0, y1 = 160, W - 160, 356, 432
    share = th / (th + ta) if th + ta > 0 else 0.5; share = 0.5 + (share - 0.5) * min(1, (th + ta) / 300)   # eases in, no jump at the start
    sp = x0 + (x1 - x0) * min(0.7, max(0.3, share))
    d.rounded_rectangle([x0, y0, x1, y1], radius=16, fill=CHE); d.rounded_rectangle([x0, y0, sp + 16, y1], radius=16, fill=CITY); d.rectangle([sp - 16, y0, sp, y1], fill=CITY)
    d.text(((x0 + sp) / 2, (y0 + y1) / 2 + 2), TA["name"].upper(), font=ANT(52), fill=NAVY, anchor="mm")
    d.text(((sp + x1) / 2, (y0 + y1) / 2 + 2), TB["name"].upper(), font=ANT(52), fill=INK_B, anchor="mm")
    # totals
    ty = yc(11) + 4; win = T >= STARTS_BOTTOM_UP[-1] + FILL
    for (x0, x1), val, col, ink, me in (((200, 520), th, CITY, NAVY, HT >= AT), ((560, 880), ta, CHE, INK_B, AT > HT)):
        if win and me and not NO_GLOW:
            g = Image.new("RGBA", (x1 - x0 + 80, 200), (0, 0, 0, 0)); ImageDraw.Draw(g).rounded_rectangle([40, 40, g.width - 40, 160], radius=26, fill=(255, 205, 60, 190))
            im.alpha_composite(g.filter(ImageFilter.GaussianBlur(18)), (x0 - 40, ty - 40)); d = ImageDraw.Draw(im)
        d.rounded_rectangle([x0, ty, x1, ty + 120], radius=26, fill=col)
        s = (1 + 0.12 * math.exp(-max(0, T - STARTS_BOTTOM_UP[-1] - FILL) / 0.15) + 0.04 * bp) if win else 1 + 0.02 * bp
        t = text_img(money(val), ANT(int(88 * s)), ink); im.alpha_composite(t, (int((x0 + x1) / 2 - t.width / 2), int(ty + 60 - t.height / 2)))
        d = ImageDraw.Draw(im)
    if XM: XM.front(im, T, START, FILL, yc, STARTS_BOTTOM_UP[-1] + FILL)
    return im.convert("RGB")

def cover():
    """The cover (Harry, 12 Dec 2026: "give me a cover for the squad value one"): the board near the end, totals hidden
    behind ?, and a big hook title in place of the header. Title and board sit inside the 4:5 grid crop (y 285-1635)."""
    sp = importlib.util.spec_from_file_location("pp", REPO + "/docs/marketing/photo-posts/build.py"); pp = importlib.util.module_from_spec(sp); sp.loader.exec_module(pp)
    global NO_GLOW; NO_GLOW = True
    if XM: XM.NO_TOT = True
    #                                       # the cover never shows who wins
    im = frame(STARTS_BOTTOM_UP[-1] + FILL * 0.9 + 0.35).convert("RGBA")   # every name has finished sliding
    d = ImageDraw.Draw(im); d.rectangle([0, 0, W, 440], fill=BG); d.rectangle([X0, 440, X1, 486], fill=BG)   # header and "Starting XI"          # clear the old header (the top row's heads start at 459)
    g = Image.new("RGBA", (W, 440), (0, 0, 0, 0)); dg = ImageDraw.Draw(g)
    for x in range(0, W, 90): dg.line([(x, 0), (x, 440)], fill=GRID, width=2)
    for y in range(0, 440, 90): dg.line([(0, y), (W, y)], fill=GRID, width=2)
    im.alpha_composite(g); SHD = INK
    if XM: SHD = (8, 40, 26); XM.cover_top(im, B)
    d = ImageDraw.Draw(im)
    for nm, cx in ((TA["espn"], W / 2 - 58), (TB["espn"], W / 2 + 58)):
        d.ellipse([cx - 46, 34 + CDY, cx + 46, 126 + CDY], fill=WHITE); b = badge(nm, 74); im.alpha_composite(b, (int(cx - b.width / 2), int(80 + CDY - b.height / 2)))
    l1 = pp.fit_italic(CFG.get("hook", ["WHICH XI IS", "WORTH MORE?"])[0], 116, WHITE, W - 90, shadow=SHD, sw=5); l2 = pp.fit_italic(CFG.get("hook", ["WHICH XI IS", "WORTH MORE?"])[1], 116, (255, 214, 0), W - 90, shadow=SHD, sw=5)
    im.alpha_composite(l1, (int(W / 2 - l1.width / 2), 138 + CDY)); im.alpha_composite(l2, (int(W / 2 - l2.width / 2), 138 + CDY + l1.height - 8))
    d = ImageDraw.Draw(im); ty = yc(11) + 4                                 # hide both totals
    for (x0, x1), col, ink in (((200, 520), CITY, NAVY), ((560, 880), CHE, INK_B)):
        d.rounded_rectangle([x0, ty, x1, ty + 120], radius=26, fill=col)
        d.text(((x0 + x1) / 2, ty + 62), "€???M", font=ANT(88), fill=ink, anchor="mm")
    if XM:
        for c, x in zip(XM.TOTCAPS, (206, 566)): XM.put_cap(im, c, x, ty, 13, 1)
    out = WK + f"/{NAME}_cover.png"; im.convert("RGB").save(out); print(out); return out

def main():
    if "--cover" in sys.argv: cover(); return
    if "--still" in sys.argv:
        for T in map(float, sys.argv[sys.argv.index("--still") + 1:]): frame(T).save(f"{WK}/{NAME}_still_{T:05.1f}.jpg", quality=90)
        print("stills in", WK); return
    wav = WK + f"/{NAME}_mix.wav"; mix(wav)
    out = WK + f"/{NAME}.mp4"
    from multiprocessing import Pool
    ff = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                           "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p",
                           "-c:a", "aac", "-b:a", "192k", "-t", f"{TOTAL:.3f}", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    with Pool(3) as p:
        for buf in p.imap(raw, range(int(TOTAL * FPS)), chunksize=6): ff.stdin.write(buf)
    ff.stdin.close(); ff.wait(); print(out, round(TOTAL, 2), "s")
def raw(i): return frame(i / FPS).tobytes()

SR = 44100
def mix(path):
    """Harry, 12 Dec 2026: "the audio is really bad there should be a backing track too". Our own v53 house track
    (docs/marketing/videos/v53-every-city-chelsea/music.py) + a soft tick as each row starts + a hit as the totals land."""
    import wave
    tr = REPO + "/.recordings/v53-every-city-chelsea/track.wav"
    if not os.path.exists(tr): subprocess.run([sys.executable, REPO + "/docs/marketing/videos/v53-every-city-chelsea/music.py"], check=True)
    w = wave.open(tr); mus = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).astype(np.float32) / 32768; w.close()
    a0 = int(AUDIO_OFF * SR); out = mus[a0:a0 + int(TOTAL * SR)].copy() * 0.8      # start at the drop
    def put(x, t, g):
        i = int(round(t * SR)); n = min(len(x), len(out) - i)
        if n > 0: out[i:i + n] += (x[:n] * g)[:, None]
    t = np.arange(int(0.09 * SR)) / SR
    tick = (np.sin(2 * np.pi * 1700 * t) * np.exp(-t / 0.018)).astype(np.float32)
    for st in STARTS_BOTTOM_UP: put(tick, st, 0.22)
    raw_ = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", REPO + "/docs/marketing/videos/_template-every-game/sfx/stamp.mp3", "-f", "s16le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    put(np.frombuffer(raw_, np.int16).astype(np.float32) / 32768, STARTS_BOTTOM_UP[-1] + FILL, 0.55)
    if XM: b_ = XM.bells(SR, TOTAL, B); n_ = min(len(b_), len(out)); out[:n_] += b_[:n_, None]
    fade = int(0.8 * SR); out[-fade:] *= np.linspace(1, 0, fade)[:, None]; out /= np.abs(out).max() / 0.9
    tmp = WK + f"/{NAME}_raw.wav"
    with wave.open(tmp, "wb") as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((out * 32767).astype(np.int16).tobytes())
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp, "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "44100", path], check=True); os.remove(tmp)

if __name__ == "__main__":
    main()
