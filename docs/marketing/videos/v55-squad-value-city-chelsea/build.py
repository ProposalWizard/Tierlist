# v55 "Squad value: Man City v Chelsea" (Harry, 12 Dec 2026: "Mikey has attempted it but I think we can improve it").
# Format from a FullStats reel (UCL Squad Value, Barca v Man City): each club's starting XI side by side, one row per
# position, the bar between them splits by value and both totals count up. What we changed from Mikey's cut:
#   - real data: each club's LAST starting XI (ESPN match summaries) and today's Transfermarkt values (data.json),
#     never typed from memory. Mikey's City XI had Semenyo, Cherki and Dias, who did not start that game.
#   - every name on every row (5 Chelsea rows had none), bigger faces (our own stored portraits), house fonts.
#   - a hook first ("WHICH XI IS WORTH MORE?"), rows land on the beat of our own track, a twist at the end.
#
#   python3 docs/marketing/videos/v53-every-city-chelsea/music.py      (the track, once)
#   python3 docs/marketing/videos/v55-squad-value-city-chelsea/build.py [--still 1 6 15]
# Output (never in git): .recordings/v55-squad-value/knowitball-v55-squad-value.mp4
import importlib.util, json, math, os, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

D = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(D + "/../../../..")
WK = REPO + "/.recordings/v55-squad-value"; os.makedirs(WK, exist_ok=True)
FA = REPO + "/docs/marketing/videos/v22-poch-training-cones/build/assets/"
INTER = "/usr/share/fonts/opentype/inter/"
ANT = lambda s: ImageFont.truetype(FA + "Anton.ttf", s)
INT = lambda s, w="ExtraBold": ImageFont.truetype(INTER + "Inter-" + w + ".otf", s)
_s = importlib.util.spec_from_file_location("pr", REPO + "/docs/marketing/photo-posts/pl_round.py"); pr = importlib.util.module_from_spec(_s); _s.loader.exec_module(pr)
pp = pr.pp
W, H, FPS = 1080, 1920, 30
CITY = (120, 196, 245); CHE = (28, 78, 196); GOLD = (255, 205, 60); WHITE = (255, 255, 255)
DEEP = (22, 0, 30); PURPLE = (56, 0, 60); MAGENTA = (233, 0, 82); CYAN = (4, 245, 255); NAVY = (10, 30, 70)

DATA = json.load(open(D + "/data.json"))
ROWS = DATA["rows"]                               # [{home: {name, short, value, id}, away: {...}}] top to bottom
HT = sum(r["home"]["value"] for r in ROWS); AT = sum(r["away"]["value"] for r in ROWS)

# ------------------------------------------------------------------ timing on the track's beats (132 bpm)
B = 60 / 132
T_ROW = [B * (4 + 2 * i) for i in range(len(ROWS))]       # a row lands every 2 beats after a 4-beat hook
T_END = B * (4 + 2 * len(ROWS) + 2)                         # the verdict
TOTAL = T_END + B * 10
FILL = B * 1.2                                              # how long a row takes to fill

def ease(x, p=3): x = min(1, max(0, x)); return 1 - (1 - x) ** p

# ------------------------------------------------------------------ static layers
def glow(im, box, colour, alpha, blur):
    m = Image.new("L", im.size, 0); ImageDraw.Draw(m).ellipse(box, fill=alpha); m = m.filter(ImageFilter.GaussianBlur(blur))
    im.paste(Image.new("RGBA", im.size, colour + (255,)), (0, 0), m)

def background():
    y = np.linspace(0, 1, H)[:, None, None]; col = np.array(PURPLE) * (1 - y) + np.array(DEEP) * y
    im = Image.fromarray(np.broadcast_to(col, (H, W, 3)).astype("uint8")).convert("RGBA")
    glow(im, [-500, -300, 600, 900], MAGENTA, 120, 220); glow(im, [500, -200, 1600, 900], CYAN, 60, 220)
    glow(im, [-500, 700, 400, 1800], CITY, 60, 220); glow(im, [680, 700, 1580, 1800], CHE, 80, 220)
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for x0, wd, a, c in ((-500, 140, 24, MAGENTA), (-300, 26, 44, WHITE), (560, 180, 22, CYAN), (820, 24, 40, WHITE)):
        d.polygon([(x0, H), (x0 + wd, H), (x0 + wd + 1300, 0), (x0 + 1300, 0)], fill=c + (a,))
    im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(3)))
    return im
BG = background()

ROW_Y0, ROW_H, ROW_GAP = 500, 90, 7
FX_L, FX_R, FR = 74, W - 74, 42                         # face centres and radius
BX0, BX1 = FX_L + FR - 6, FX_R - FR + 6                # the bar between the faces
def row_y(i): return ROW_Y0 + i * (ROW_H + ROW_GAP)

def face(pid, col):
    p = Image.open(f"{WK}/faces/{pid}.png").convert("RGBA"); p = p.crop(p.getbbox())
    s = 2 * FR; k = s / min(p.size); p = p.resize((int(p.width * k), int(p.height * k)), Image.LANCZOS)
    p = p.crop(((p.width - s) // 2, 0, (p.width - s) // 2 + s, s))
    out = Image.new("RGBA", (s + 12, s + 12), (0, 0, 0, 0)); d = ImageDraw.Draw(out)
    d.ellipse([0, 0, s + 11, s + 11], fill=col + (255,)); d.ellipse([5, 5, s + 6, s + 6], fill=(240, 236, 246, 255))
    m = Image.new("L", (s, s), 0); ImageDraw.Draw(m).ellipse([0, 0, s - 1, s - 1], fill=255)
    out.paste(p, (6, 6), Image.composite(p.getchannel("A"), Image.new("L", (s, s), 0), m)); return out
FACES = [(face(r["home"]["id"], CITY), face(r["away"]["id"], CHE)) for r in ROWS]

def header():
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    for nm, cx in (("Man City", W / 2 - 62), ("Chelsea", W / 2 + 62)):
        d.ellipse([cx - 66, 150, cx + 66, 282], fill=WHITE); b = pr.badge(nm, 108); lay.alpha_composite(b, (int(cx - b.width / 2), int(216 - b.height / 2)))
    d.text((W / 2, 330), "SQUAD VALUE", font=ANT(76), fill=WHITE, anchor="mm", stroke_width=3, stroke_fill=DEEP)
    x0, x1, y0, y1 = 110, W - 110, 384, 452
    d.rounded_rectangle([x0, y0, W / 2, y1], radius=14, fill=CITY); d.rectangle([W / 2 - 20, y0, W / 2, y1], fill=CITY)
    d.rounded_rectangle([W / 2, y0, x1, y1], radius=14, fill=CHE); d.rectangle([W / 2, y0, W / 2 + 20, y1], fill=CHE)
    d.text(((x0 + W / 2) / 2, (y0 + y1) / 2 + 2), "MAN CITY", font=ANT(48), fill=NAVY, anchor="mm")
    d.text(((W / 2 + x1) / 2, (y0 + y1) / 2 + 2), "CHELSEA", font=ANT(48), fill=WHITE, anchor="mm")
    d.text((W / 2, 476), DATA["subtitle"], font=INT(22, "Bold"), fill=(225, 210, 235), anchor="mm")
    ic = Image.open(pp.ICON).convert("RGBA"); ic.thumbnail((56, 56)); lay.alpha_composite(ic, (40, 56))
    d.text((108, 84), "KNOWITBALL", font=INT(26), fill=WHITE, anchor="lm")
    return lay
HEADER = header()

def money(v): return f"€{v:.0f}M" if v >= 10 or v == int(v) else f"€{v:.1f}M"

# ------------------------------------------------------------------ one frame
def frame(T):
    im = BG.copy(); im.alpha_composite(HEADER); d = ImageDraw.Draw(im)
    tot_h = tot_a = 0
    for i, r in enumerate(ROWS):
        y = row_y(i); cy = y + ROW_H / 2; u = (T - T_ROW[i]) / FILL; q = ease(u)
        hv, av = r["home"]["value"] * q, r["away"]["value"] * q; tot_h += hv; tot_a += av
        # the bar: empty (dark) until the row lands, then it splits by value from the middle
        share = r["home"]["value"] / (r["home"]["value"] + r["away"]["value"])
        share = min(0.66, max(0.34, share))   # each side keeps room for its name and value (the numbers tell the size)
        split = (BX0 + BX1) / 2 + ((BX0 + (BX1 - BX0) * share) - (BX0 + BX1) / 2) * q
        d.rounded_rectangle([BX0, y + 6, BX1, y + ROW_H - 6], radius=12, fill=(30, 10, 40))
        if q > 0:
            d.rounded_rectangle([BX0, y + 6, split, y + ROW_H - 6], radius=12, fill=CITY); d.rectangle([split - 14, y + 6, split, y + ROW_H - 6], fill=CITY)
            d.rounded_rectangle([split, y + 6, BX1, y + ROW_H - 6], radius=12, fill=CHE); d.rectangle([split, y + 6, split + 14, y + ROW_H - 6], fill=CHE)
            if u < 1.4:   # a flash on landing
                a = int(150 * max(0, 1 - u / 1.4)); fl = Image.new("RGBA", (int(BX1 - BX0), ROW_H - 12), (255, 255, 255, a)); im.alpha_composite(fl, (int(BX0), int(y + 6))); d = ImageDraw.Draw(im)
        ink_h = NAVY if q > 0 else (200, 190, 215); ink_a = WHITE if q > 0 else (200, 190, 215)
        fsplit = BX0 + (BX1 - BX0) * share                    # where the split ends up: names must fit beside the values
        for side, nm in ((0, r["home"]["short"].upper()), (1, r["away"]["short"].upper())):
            room = (fsplit - 14 - d.textlength(money(r["home"]["value"]), font=ANT(42)) - 16 - (BX0 + 40)) if side == 0 else \
                   ((BX1 - 40) - (fsplit + 14 + d.textlength(money(r["away"]["value"]), font=ANT(42)) + 16))
            f = INT(25)
            while d.textlength(nm, font=f) > room and f.size > 14: f = INT(f.size - 1)
            if side == 0: d.text((BX0 + 40, cy), nm, font=f, fill=ink_h, anchor="lm")
            else: d.text((BX1 - 40, cy), nm, font=f, fill=ink_a, anchor="rm")
        if q > 0:
            d.text((split - 14, cy + 1), money(hv), font=ANT(42), fill=NAVY, anchor="rm")
            d.text((split + 14, cy + 1), money(av), font=ANT(42), fill=WHITE, anchor="lm")
        fh, fa = FACES[i]; im.alpha_composite(fh, (int(FX_L - fh.width / 2), int(cy - fh.height / 2))); im.alpha_composite(fa, (int(FX_R - fa.width / 2), int(cy - fa.height / 2))); d = ImageDraw.Draw(im)
    # totals
    ty = row_y(len(ROWS)) + 14; win = T >= T_END
    for x0, x1, val, col, ink, me in ((150, 520, tot_h, CITY, NAVY, HT >= AT), (560, 930, tot_a, CHE, WHITE, AT > HT)):
        if win and me:
            g = Image.new("RGBA", (x1 - x0 + 80, 190), (0, 0, 0, 0)); ImageDraw.Draw(g).rounded_rectangle([40, 40, g.width - 40, 150], radius=24, fill=GOLD + (200,))
            im.alpha_composite(g.filter(ImageFilter.GaussianBlur(18)), (x0 - 40, ty - 40)); d = ImageDraw.Draw(im)
        d.rounded_rectangle([x0, ty, x1, ty + 110], radius=24, fill=col, outline=GOLD if (win and me) else col, width=6)
        d.text(((x0 + x1) / 2, ty + 57), money(val), font=ANT(84), fill=ink, anchor="mm")
    # the hook, over everything for the first beats
    if T < B * 4.5:
        a = 1 - ease((T - B * 3.4) / (B * 1.1), 2) if T > B * 3.4 else 1
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ImageDraw.Draw(lay).rectangle([0, 0, W, H], fill=DEEP + (int(170 * a),))
        im.alpha_composite(lay)
        t = pp.fit_italic("WHICH XI IS", 150, WHITE, W - 100, shadow=DEEP, sw=5); t2 = pp.fit_italic("WORTH MORE?", 150, GOLD, W - 100, shadow=DEEP, sw=5)
        for k, (tt, yy) in enumerate(((t, 760), (t2, 920))):
            s = 0.85 + 0.15 * ease(T / 0.35 - k * 0.4)
            tt = tt.resize((int(tt.width * s), int(tt.height * s)), Image.BICUBIC); tt.putalpha(tt.getchannel("A").point(lambda v: int(v * a)))
            im.alpha_composite(tt, (int(W / 2 - tt.width / 2), int(yy)))
    # the verdict
    if win:
        u = T - T_END; s = min(1, 0.6 + 0.4 * ease(u / 0.3)) + 0.05 * math.exp(-u / 0.15)
        b = verdict().resize((int(VERDICT.width * s), int(VERDICT.height * s)), Image.BICUBIC)
        im.alpha_composite(b, (int(W / 2 - b.width / 2), int(1000 - b.height / 2)))
    return im.convert("RGB")

def make_verdict():
    diff = abs(HT - AT); lead = "CITY'S" if HT > AT else "CHELSEA'S"
    w0, h0 = 920, 420; lay = Image.new("RGBA", (w0, h0), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.rounded_rectangle([0, 8, w0 - 1, h0 - 1], radius=40, fill=(0, 0, 0, 120))
    d.rounded_rectangle([0, 0, w0 - 1, h0 - 9], radius=40, fill=(26, 0, 34, 248), outline=GOLD + (255,), width=5)
    d.text((w0 / 2, 64), f"{lead} XI IS WORTH", font=INT(38), fill=(225, 210, 235), anchor="mm")
    d.text((w0 / 2, 160), f"€{diff:.0f}M MORE", font=ANT(124), fill=WHITE, anchor="mm", stroke_width=4, stroke_fill=DEEP)
    d.text((w0 / 2, 258), DATA["twist"], font=INT(32), fill=CYAN, anchor="mm")
    t = DATA["cta"]; f = ANT(54); tw = d.textlength(t, font=f)
    d.rounded_rectangle([(w0 - tw) / 2 - 34, 310, (w0 + tw) / 2 + 34, 394], radius=42, fill=GOLD)
    d.text((w0 / 2, 352), t, font=f, fill=DEEP, anchor="mm"); return lay
VERDICT = make_verdict()
def verdict(): return VERDICT

# ------------------------------------------------------------------ sound: our track + a tick as each row lands
SR = 44100
def tick(hi):
    t = np.arange(int(0.12 * SR)) / SR; f = 1500 if hi else 900
    return (np.sin(2 * np.pi * f * t) * np.exp(-t / 0.025) * 0.8 + np.random.default_rng(1).standard_normal(len(t)) * np.exp(-t / 0.006) * 0.3).astype(np.float32)
def load_mp3(p):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", p, "-f", "s16le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768
def mix(path):
    tr = REPO + "/.recordings/v53-every-city-chelsea/track.wav"
    if not os.path.exists(tr): subprocess.run([sys.executable, REPO + "/docs/marketing/videos/v53-every-city-chelsea/music.py"], check=True)
    w = wave.open(tr); mus = np.frombuffer(w.readframes(w.getnframes()), np.int16).reshape(-1, 2).astype(np.float32) / 32768; w.close()
    out = mus[:int(TOTAL * SR)].copy() * 0.75
    def put(x, t, g):
        i = int(round(t * SR)); n = min(len(x), len(out) - i)
        if n > 0: out[i:i + n] += (x[:n] * g)[:, None]
    for i, r in enumerate(ROWS): put(tick(r["home"]["value"] >= r["away"]["value"]), T_ROW[i], 0.35)
    put(load_mp3(REPO + "/docs/marketing/videos/_template-every-game/sfx/stamp.mp3"), T_END, 0.6)
    fade = int(0.8 * SR); out[-fade:] *= np.linspace(1, 0, fade)[:, None]; out /= np.abs(out).max() / 0.9
    tmp = WK + "/mix_raw.wav"
    with wave.open(tmp, "wb") as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((out * 32767).astype(np.int16).tobytes())
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", tmp, "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "44100", path], check=True); os.remove(tmp)

def raw(i): return frame(i / FPS).tobytes()
def main():
    if "--still" in sys.argv:
        for T in map(float, sys.argv[sys.argv.index("--still") + 1:]): frame(T).save(f"{WK}/still_{T:05.1f}.jpg", quality=90)
        print("stills in", WK); return
    wav = WK + "/mix.wav"; mix(wav)
    from multiprocessing import Pool
    out = WK + "/knowitball-v55-squad-value.mp4"; n = int(TOTAL * FPS)
    ff = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                           "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p",
                           "-c:a", "aac", "-b:a", "192k", "-t", f"{TOTAL:.3f}", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    with Pool(3) as p:
        for buf in p.imap(raw, range(n), chunksize=8): ff.stdin.write(buf)
    ff.stdin.close(); ff.wait(); os.remove(wav); print(out, round(TOTAL, 2), "s")

if __name__ == "__main__":
    main()
