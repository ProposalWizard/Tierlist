"""v33 news short v2 (Harry 7 Dec: Higgsfield 'breaking' pictures, mention the debt, the explainer transitions, end on a question).
1080x1920, Axell voice (vo2), AI-illustration backgrounds (Higgsfield, no real people), build7's wipes between lines.
python3 build2.py [--still t ...]  ->  .recordings/news-utd/knowitball-utd-saudi-v2.mp4"""
import json, subprocess, sys, os, numpy as np, soundfile as sf
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../v31-cunha-slip")); os.environ.setdefault("V31", "A")
import build7 as B7
R = "/home/user/Tierlist/.recordings/news-utd"; VO = R + "/vo2"; HF = R + "/hf/"; FT = "/home/user/Tierlist/.recordings/fonts/"
W, H, FPS, SR, GAP, TR = 1080, 1920, 30, 48000, 0.3, 0.5
GREEN, YEL, RED, WHITE, DARK, SAUDI, QAT = (61, 220, 132), (255, 214, 0), (225, 30, 45), (255, 255, 255), (12, 14, 16), (0, 108, 53), (138, 21, 56)
def P(n, w="ExtraBold"): return ImageFont.truetype(FT + f"Poppins-{w}.ttf", n)
LINES = json.load(open(VO + "/lines.json"))
segs, words, t = [], [], 0.2
for k, text in LINES:
    a = json.load(open(f"{VO}/{k}.json")); ch, st, en = a["characters"], a["character_start_times_seconds"], a["character_end_times_seconds"]
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{VO}/{k}.mp3", "-ar", str(SR), "-ac", "1", f"{VO}/{k}.wav"], check=True)
    x, _ = sf.read(f"{VO}/{k}.wav"); x = x[: int((en[-1] + 0.08) * SR)]
    full = "".join(ch); i = 0
    for w in text.split():
        j = full.index(w[0], i); words.append((k, w, t + st[j])); i = j + len(w)
    if k == "l8": t += 0.15
    segs.append((k, t, x)); t += len(x) / SR + (0.4 if k == "l7" else GAP)
TOTAL = t + 0.9
START = {k: s for k, s, _ in segs}; END = {k: s + len(x) / SR for k, s, x in segs}; ORDER = [k for k, _, _ in segs]
def wt(k, word, nth=0):
    m = [w for w in words if w[0] == k and w[1].strip(".,?").lower().startswith(word.lower())]; return m[min(nth, len(m) - 1)][2] - START[k]
voice = np.zeros(int(TOTAL * SR))
for k, s, x in segs: i = int(s * SR); voice[i:i + len(x)] += x
BG = {"l1": "h0", "l2": "h4", "l3": "h1", "l4": "h1", "l5": "h2", "l6": "h5", "l7": "h6", "l8": "h3"}
TRANS = {"l2": "net", "l3": "flip", "l4": "cut", "l5": "flip", "l6": "net", "l7": "flip", "l8": "ball"}
_bg = {}
def frame_bg(k, tt):
    n = BG[k]
    if n not in _bg:
        im = Image.open(HF + n + ".png").convert("RGB"); _bg[n] = im.resize((int(im.width * H / im.height), H), Image.LANCZOS)
    im = _bg[n]; z = 1.0 + 0.07 * min(1, max(0, tt) / 6)
    w, h = int(W / z), int(H / z); cx = im.width // 2
    f = im.crop((cx - w // 2, (H - h) // 2, cx + w // 2, (H + h) // 2)).resize((W, H), Image.BILINEAR).convert("RGBA")
    g = Image.new("L", (1, H)); g.putdata([int(55 + 140 * (abs(y - H * 0.45) / (H * 0.55)) ** 1.3) for y in range(H)]); g = g.resize((W, H))
    f.alpha_composite(Image.composite(Image.new("RGBA", (W, H), (0, 0, 0, 255)), Image.new("RGBA", (W, H), (0, 0, 0, 0)), g)); return f
def box(d, xy, text, f, fg=DARK, bg=WHITE, pad=(28, 16)):
    b = d.textbbox(xy, text, font=f, anchor="mm"); d.rectangle([b[0] - pad[0], b[1] - pad[1], b[2] + pad[0], b[3] + pad[1]], fill=bg); d.text(xy, text, font=f, fill=fg, anchor="mm")
def big(d, xy, text, size, col):
    d.text((xy[0] + 8, xy[1] + 8), text, font=P(size), fill=(0, 0, 0), anchor="mm"); d.text(xy, text, font=P(size), fill=col, anchor="mm")
def pop(tt, dd=0.25): x = min(1, max(0, tt / dd)); return 1 - (1 - x) ** 3
def layer(draw_fn, tt, im, cy=760):
    L = Image.new("RGBA", (W, H)); draw_fn(ImageDraw.Draw(L)); s = 0.85 + 0.15 * pop(tt); a = pop(tt, 0.18)
    if s < 0.999:
        L2 = L.resize((int(W * s), int(H * s)), Image.BILINEAR); L = Image.new("RGBA", (W, H)); L.alpha_composite(L2, ((W - L2.width) // 2, int(cy - cy * s)))
    if a < 1: L.putalpha(L.getchannel("A").point(lambda v: int(v * a)))
    im.alpha_composite(L)
def graphic(k, tt, im):
    cy = 760
    if k == "l1":
        def g(d): d.rectangle([140, cy - 190, 940, cy + 190], fill=SAUDI); d.text((540, cy - 40), "SAUDI", font=P(170), fill=WHITE, anchor="mm"); d.text((540, cy + 110), "TAKEOVER?", font=P(96), fill=WHITE, anchor="mm")
        layer(g, tt, im)
    elif k == "l2":
        tn = wt("l2", "Not")
        if tt < tn - 0.1:
            def g(d): box(d, (540, cy - 140), "MIKE KEEGAN REPORTS", P(50, "Bold"), WHITE, (30, 30, 34)); box(d, (540, cy), "SAUDI PRIVATE INVESTORS", P(64), DARK, YEL); box(d, (540, cy + 120), "+ FUNDS", P(64), DARK, YEL)
            layer(g, tt, im)
        else:
            def g(d): box(d, (540, cy - 60), "NOT PIF", P(130), WHITE, RED); box(d, (540, cy + 95), "the fund that owns Newcastle", P(42, "Bold"), WHITE, (30, 30, 34), pad=(20, 10))
            layer(g, tt - tn + 0.1, im)
    elif k == "l3":
        def g(d): d.rectangle([160, cy - 150, 920, cy + 150], fill=QAT); d.text((540, cy - 40), "QATAR", font=P(150), fill=WHITE, anchor="mm"); d.text((540, cy + 90), "STILL WATCHING", font=P(58), fill=WHITE, anchor="mm")
        layer(g, tt, im)
    elif k == "l4":
        td, ty, tp = wt("l4", "Debt"), wt("l4", "2005"), wt("l4", "put")
        if tt < td - 0.1:
            def g(d): big(d, (540, cy), "WHY SELL?", 150, WHITE)
            layer(g, tt, im)
        elif tt < ty - 0.1:
            def g(d): big(d, (540, cy), "DEBT", 260, RED)
            layer(g, tt - td + 0.1, im)
        else:
            def g(d):
                box(d, (540, cy - 170), "2005: THE GLAZERS BUY UNITED", P(48), WHITE, (30, 30, 34)); big(d, (540, cy - 10), "£500m+", 190, YEL)
                d.text((540, cy + 130), "BORROWED", font=P(70), fill=WHITE, anchor="mm")
                if tt > tp - 0.05: box(d, (540, cy + 250), "...AND PUT ON THE CLUB", P(58), WHITE, RED)
            layer(g, tt - ty + 0.1, im)
    elif k == "l5":
        ts = wt("l5", "still")
        if tt < ts - 0.1:
            n = min(1.0, pop(tt, 1.1)); v = f"£{n * 1.0:.1f}BN+" if n < 1 else "£1BN+"
            def g(d): big(d, (540, cy - 40), v, 210, YEL); box(d, (540, cy + 130), "PAID IN FINANCE COSTS", P(58), DARK, WHITE); d.text((540, cy + 230), "since 2005 · Kieran Maguire's count", font=P(34, "Bold"), fill=WHITE, anchor="mm")
            layer(g, min(tt, 0.4), im)
        else:
            def g(d): box(d, (540, cy - 120), "STILL OWES", P(80), WHITE, RED); big(d, (540, cy + 40), "£1BN+", 210, YEL); d.text((540, cy + 190), "incl. transfer fees · BBC", font=P(36, "Bold"), fill=WHITE, anchor="mm")
            layer(g, tt - ts + 0.1, im)
    elif k == "l6":
        def g(d): big(d, (540, cy - 20), "95 MIN", 230, YEL); box(d, (540, cy + 170), "KICK-OFF DELAYED", P(64), DARK, WHITE); d.text((540, cy + 270), "Sat 5 Dec · Man United v Coventry", font=P(36, "Bold"), fill=WHITE, anchor="mm")
        layer(g, tt, im)
    elif k == "l7":
        tf = wt("l7", "Four")
        def g(d):
            box(d, (540, cy - 230), "THE GLAZERS: SPLIT", P(64), WHITE, (30, 30, 34))
            for i in range(6):
                x = 540 + (i - 2.5) * 140; col = GREEN if i < 2 else (RED if tt > tf - 0.1 else (120, 120, 120))
                d.ellipse([x - 38, cy - 110, x + 38, cy - 34], fill=col); d.rounded_rectangle([x - 55, cy - 24, x + 55, cy + 110], radius=40, fill=col)
            d.text((540 - 3.5 * 70 + 30, cy + 190), "2 STAY", font=P(60), fill=GREEN, anchor="mm")
            if tt > tf - 0.1: d.text((540 + 140 * 1.0 + 60, cy + 190), "4 WANT OUT", font=P(60), fill=RED, anchor="mm")
        layer(g, tt, im)
    elif k == "l8":
        def g(d):
            d.rectangle([110, cy - 230, 970, cy + 150], fill=SAUDI); d.text((540, cy - 150), "SAUDI MONEY", font=P(100), fill=WHITE, anchor="mm")
            d.text((540, cy - 40), "TO GET RID OF", font=P(80), fill=WHITE, anchor="mm"); d.text((540, cy + 65), "THE GLAZERS?", font=P(96), fill=YEL, anchor="mm")
            if tt > 1.4: box(d, (540, cy + 260), "COMMENT: YES OR NO", P(60), DARK, WHITE)
        layer(g, tt, im)
def caption(im, T):
    cur = [w for w in words if w[2] <= T + 0.02]
    if not cur: return
    k = cur[-1][0]
    if T > END[k] + 0.25: return
    lw = [w for w in words if w[0] == k]; d = ImageDraw.Draw(im); f = P(62)
    blocks, b = [], []
    for w in lw:
        b.append(w)
        if len(b) >= 6 or w[1][-1] in ".?,": blocks.append(b); b = []
    if b: blocks.append(b)
    blk = [bb for bb in blocks if bb[0][2] <= T + 0.02][-1]
    rows, row, x = [], [], 0; sp = d.textlength(" ", font=f)
    for w in blk:
        tw = d.textlength(w[1], font=f)
        if row and x + tw > 880: rows.append(row); row, x = [], 0
        row.append(w); x += tw + sp
    rows.append(row); y = 1290
    for r in rows:
        tw = sum(d.textlength(w[1], font=f) for w in r) + sp * (len(r) - 1); x = (W - tw) / 2
        d.rectangle([x - 22, y - 10, x + tw + 22, y + 82], fill=WHITE)
        for w in r:
            nxt = [ww for ww in lw if ww[2] > w[2]]; hot = w[2] <= T < (nxt[0][2] if nxt else END[k])
            d.text((x, y), w[1], font=f, fill=GREEN if hot else DARK); x += d.textlength(w[1], font=f) + sp
        y += 102
def chrome(im):
    d = ImageDraw.Draw(im); box(d, (190, 330), "BREAKING", P(48), WHITE, RED, pad=(24, 12)); box(d, (W - 230, 330), "KNOWITBALL", P(44), DARK, GREEN, pad=(24, 12))
    d.text((540, 420), "AI ILLUSTRATION", font=P(22, "Bold"), fill=(220, 220, 220), anchor="mm")
    d.text((540, 1810), "Sources: Mike Keegan · Kieran Maguire · BBC Sport", font=P(26, "Bold"), fill=(210, 210, 210), anchor="mm")
def scene(k, T):
    tt = T - START[k]; im = frame_bg(k, tt); graphic(k, tt, im); return im.convert("RGB")
def render(fi):
    T = fi / FPS; idx = max([i for i, k in enumerate(ORDER) if START[k] - 0.1 <= T] or [0]); k = ORDER[idx]
    im = None
    for j in (idx, idx + 1):                      # inside a wipe: the boundary sits just before line j starts
        if 0 < j < len(ORDER):
            b = START[ORDER[j]] - 0.1; p = (T - (b - TR / 2)) / TR
            if 0 <= p <= 1 and TRANS[ORDER[j]] != "cut":
                im = B7.transition(TRANS[ORDER[j]], None, scene(ORDER[j - 1], min(T, b - 0.01)), scene(ORDER[j], max(T, b)), p).convert("RGBA"); break
    if im is None: im = scene(k, T).convert("RGBA")
    caption(im, T); chrome(im); return im.convert("RGB").tobytes()
if __name__ == "__main__":
    if "--still" in sys.argv:
        for s in sys.argv[sys.argv.index("--still") + 1:]: Image.frombytes("RGB", (W, H), render(int(float(s) * FPS))).save(f"/tmp/claude-0/-home-user/85a6ee5b-2dbc-5959-9ee1-2336d970dacf/scratchpad/n2_{s}.jpg", quality=85)
        print({k: round(START[k], 2) for k in ORDER}, round(TOTAL, 2)); sys.exit()
    out = R + "/knowitball-utd-saudi-v2.mp4"; N = int(TOTAL * FPS)
    bed, _ = sf.read("/home/user/Tierlist/.recordings/v31v7sfx/bed_B.wav"); bed = bed.mean(1) if bed.ndim > 1 else bed
    bed = np.tile(bed, 3)[: len(voice)]; env = np.convolve(np.abs(voice), np.ones(4800) / 4800, "same"); duck = np.where(env > 0.01, 10 ** (-17 / 20), 10 ** (-9 / 20))
    duck = np.convolve(duck, np.ones(9600) / 9600, "same"); f = int(1.5 * SR); bed[-f:] *= np.linspace(1, 0, f)
    sf.write(R + "/mix2.wav", voice / np.abs(voice).max() * 0.7 + bed / np.abs(bed).max() * 0.7 * duck, SR)
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", R + "/mix2.wav",
                            "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-af", "loudnorm=I=-14:TP=-1.5", "-c:a", "aac", "-b:a", "192k",
                            "-movflags", "+faststart", "-shortest", out], stdin=subprocess.PIPE)
    for fi in range(N): enc.stdin.write(render(fi))
    enc.stdin.close(); enc.wait(); print(out, round(TOTAL, 2), "s")
