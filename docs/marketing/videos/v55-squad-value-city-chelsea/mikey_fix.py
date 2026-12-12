# Mikey's squad-value short, fixed (Harry, 12 Dec 2026: "you've changed mikey's vid too much, all that was needed was
# a fix on the names - keep everything else the same, the name and timing of the bars needed fixing").
#
# Works on Mikey's own mp4 (his look, his data, his music). Every frame starts as Mikey's frame; only the 11 bars,
# their values and names, and the two totals are redrawn, in his style (his bar colours are sampled from his frames).
#   1. NAMES: Mikey's cut dropped 5 Chelsea names (rows where Chelsea's part of the bar was too short for value + name).
#      Now (as in the original reel) only the winner's name pops up, once its bar is complete; a long name shrinks to fit.
#      Faces matched to Chelsea squad photos: João Pedro, Quenda, Acheampong, Anselmino (best match), Martínez.
#   2. TIMING: Mikey's rows started every 1.20 s (about 2.5 beats of his 123 bpm track), so each start was 0.1-0.17 s
#      off the beat. Here each row starts on every second beat of his own track (beats measured with librosa).
#
#   python3 docs/marketing/videos/v55-squad-value-city-chelsea/mikey_fix.py <mikey.mp4> [--still 3 9 13]
# Output (never in git): .recordings/v55-squad-value/knowitball-squad-value-mikey-fixed.mp4
import os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

REPO = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + "/../../../..")
WK = REPO + "/.recordings/v55-squad-value"; os.makedirs(WK, exist_ok=True)
W, H, FPS = 1080, 1920, 30
FONT = "/usr/share/fonts/truetype/freefont/FreeSansBoldOblique.ttf"
F = lambda s: ImageFont.truetype(FONT, s)

# Mikey's rows, top to bottom (his values; names read off his frames, the missing 5 matched by face)
ROWS = [("Haaland", 235, "João Pedro", 105), ("Semenyo", 75, "Neto", 60), ("Doku", 85, "Rogers", 100),
        ("Cherki", 110, "Palmer", 115), ("Enzo", 105, "Caicedo", 125), ("Anderson", 120, "Quenda", 45),
        ("Nunes", 45, "Palestra", 47), ("Dias", 48, "Fofana", 45), ("Guéhi", 80, "Acheampong", 43),
        ("Gvardiol", 68, "Anselmino", 25), ("Donnarumma", 60, "Martínez", 15)]
YC = [530 + 104 * i for i in range(11)]                   # row centres in Mikey's frame
BX0, BX1, BH = 140, 940, 30                               # bar from x 140 to 940, 30 px above and below the centre
FILL = 1.6                                                # Mikey's fill time per row (measured)
# his track's beats (librosa, 123 bpm): 1.97, 2.48, 2.97, 3.44, 3.90, 4.37, 4.83, 5.32, 5.80, 6.29, 6.78, 7.29, 7.78,
# 8.27, 8.71, 9.17, 9.61, 10.10, 10.61 ... ; rows start on every second one, bottom row first (as Mikey's do)
STARTS_BOTTOM_UP = [0.994, 1.97, 2.97, 3.90, 4.83, 5.80, 6.78, 7.78, 8.71, 9.61, 10.61]
START = {10 - k: t for k, t in enumerate(STARTS_BOTTOM_UP)}
HOLD = 1.9                                                # Mikey's hold on the final board (measured)
TOTAL = STARTS_BOTTOM_UP[-1] + FILL + HOLD

def ease(x): x = min(1, max(0, x)); return 1 - (1 - x) ** 1.6      # fitted to Mikey's fill (42% at 0.3, 69% at 0.49)

def frames(path):
    p = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-i", path, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    while True:
        b = p.stdout.read(W * H * 3)
        if len(b) < W * H * 3: break
        yield np.frombuffer(b, np.uint8).reshape(H, W, 3)

def setup(src):
    fs = list(frames(src)); n = len(fs)
    f0, fl = fs[0], fs[-1]
    r7 = YC[6]
    tex = {"city": fl[r7 - BH:r7 + BH + 1, 300].copy(), "che": fl[r7 - BH:r7 + BH + 1, 720].copy()}
    empty = {i: f0[y - BH:y + BH + 1, 600].copy() for i, y in enumerate(YC)}
    box = {"city": (250, 520, fl[1618:1742, 256].copy()), "che": (560, 830, fl[1618:1742, 566].copy())}
    faces = []
    for y in YC:
        m = Image.new("L", (104, 104), 0); ImageDraw.Draw(m).ellipse([0, 0, 103, 103], fill=255)
        faces.append([(Image.fromarray(f0[y - 52:y + 52, cx - 52:cx + 52]), m, cx) for cx in (100, 980)])
    return fs, n, tex, empty, box, faces

def money(v): return f"€{v:.0f}M"

def draw(base, T, tex, empty, box, faces):
    a = base.copy()
    vals = []
    for i, ((hn, hv, an, av), y) in enumerate(zip(ROWS, YC)):
        p = ease((T - START[i]) / FILL)
        share = hv / (hv + av); split = BX0 + (BX1 - BX0) * share       # Mikey's true proportions
        ce = int(BX0 + (split - BX0) * p); ke = int(BX1 - (BX1 - split) * p)
        a[y - BH:y + BH + 1, BX0:BX1] = empty[i][:, None, :]
        if ce > BX0: a[y - BH:y + BH + 1, BX0:ce] = tex["city"][:, None, :]
        if ke < BX1: a[y - BH:y + BH + 1, ke:BX1] = tex["che"][:, None, :]
        vals.append((hv * p, av * p, ce, ke, p, split))
    im = Image.fromarray(a); d = ImageDraw.Draw(im)
    for i, ((hn, hv, an, av), y) in enumerate(zip(ROWS, YC)):
        h, k, ce, ke, p, split = vals[i]
        vf = F(39)
        # names (Harry, 12 Dec 2026, from the original reel): only the WINNER's name, and only once the bar is complete.
        # It pops in (a quick overshoot) beside the winner's face.
        win_home = hv >= av; nm = hn if win_home else an
        done = (T - START[i]) - FILL * 0.92
        if done >= 0:
            room = ((split - 15 - d.textlength(money(hv), font=vf)) - 12 - 160) if win_home else (920 - (split + 17 + d.textlength(money(av), font=vf) + 12))
            size = 23
            while d.textlength(nm, font=F(size)) > room and size > 15: size -= 1
            pop = min(1.0, done / 0.12); s_ = size * (0.6 + 0.55 * pop - 0.15 * max(0, pop - 0.7) / 0.3) if pop < 1 else size
            d.text((160, y) if win_home else (920, y), nm, font=F(max(8, int(round(s_)))), fill=(16, 40, 84) if win_home else (255, 255, 255), anchor="lm" if win_home else "rm")
        for txt, x, anc, seg in ((money(h), ce - 15, "rm", ce - BX0), (money(k), ke + 17, "lm", BX1 - ke)):
            if p > 0 and seg > d.textlength(txt, font=vf) + 30:
                d.text((x, y + 1), txt, font=vf, fill=(255, 255, 255), anchor=anc, stroke_width=3, stroke_fill=(8, 22, 56))
    a = np.array(im)
    th = sum(v[0] for v in vals); ta = sum(v[1] for v in vals)
    for key, val in (("city", th), ("che", ta)):
        x0, x1, col = box[key]; a[1618:1742, x0 + 8:x1 - 8] = col[:, None, :]
    im = Image.fromarray(a); d = ImageDraw.Draw(im)
    for (x0, x1), val in (((250, 520), th), ((560, 830), ta)):
        d.text(((x0 + x1) / 2, 1680), money(val), font=F(60), fill=(255, 255, 255), anchor="mm", stroke_width=4, stroke_fill=(8, 22, 56))
    for pair in faces:
        for face, m, cx in pair: im.paste(face, (cx - 52, YC[faces.index(pair)] - 52), m)
    return im

def main():
    src = sys.argv[1]
    fs, n, tex, empty, box, faces = setup(src)
    src_len = n / FPS
    def base_at(T): return fs[min(n - 1, int(T * src_len / TOTAL * FPS))]     # Mikey's frame (top shimmer keeps moving)
    if "--still" in sys.argv:
        for T in map(float, sys.argv[sys.argv.index("--still") + 1:]): draw(base_at(T), T, tex, empty, box, faces).save(f"{WK}/mfix_{T:05.1f}.jpg", quality=90)
        print("stills in", WK); return
    out = WK + "/knowitball-squad-value-mikey-fixed.mp4"
    ff = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                           "-i", src, "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-crf", "18", "-preset", "medium", "-pix_fmt", "yuv420p",
                           "-af", f"afade=t=out:st={TOTAL - 0.5:.3f}:d=0.5", "-c:a", "aac", "-b:a", "192k", "-t", f"{TOTAL:.3f}", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    for i in range(int(TOTAL * FPS)):
        T = i / FPS; ff.stdin.write(np.array(draw(base_at(T), T, tex, empty, box, faces).convert("RGB")).tobytes())
    ff.stdin.close(); ff.wait(); print(out, round(TOTAL, 2), "s")

if __name__ == "__main__":
    main()
