"""v34 YouTube long (16:9, ~3 min, AI voice, no facecam): "A Saudi group wants Man United. The Glazers' debt is why."
Facts: docs/marketing/research/utd-glazer-finances-2026-12-07.md. Pictures: Higgsfield AI illustrations (no real people).
python3 build.py [--still t ...]  ->  .recordings/glazer-long/knowitball-glazer-money.mp4"""
import json, subprocess, sys, os, numpy as np, soundfile as sf
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "../v31-cunha-slip")); os.environ.setdefault("V31", "A")
import build7 as B7
R = "/home/user/Tierlist/.recordings/glazer-long"; VO = R + "/vo/"; HF = R + "/hf/"; FT = "/home/user/Tierlist/.recordings/fonts/"
W, H, FPS, SR, TR = 1920, 1080, 30, 48000, 0.5
B7.W, B7.H = W, H                       # build7's wipes read these at call time
GREEN, YEL, RED, WHITE, DARK, SAUDI, QAT, GREY = (61, 220, 132), (255, 214, 0), (225, 30, 45), (255, 255, 255), (12, 14, 16), (0, 108, 53), (138, 21, 56), (30, 32, 38)
def P(n, w="ExtraBold"): return ImageFont.truetype(FT + f"Poppins-{w}.ttf", n)
S = json.load(open(os.path.join(HERE, "script.json"))); CH = ["The deal", "The bill", "The cash", "Ratcliffe", "Why now"]
segs, words, t = [], [], 0.3; prev = None
for k, ch, text in S:
    a = json.load(open(VO + k + ".json")); c, st, en = a["characters"], a["character_start_times_seconds"], a["character_end_times_seconds"]
    if not os.path.exists(VO + k + ".wav"): subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", VO + k + ".mp3", "-ar", str(SR), "-ac", "1", VO + k + ".wav"], check=True)
    x, _ = sf.read(VO + k + ".wav"); x = x[: int((en[-1] + 0.1) * SR)]
    if ch != prev and ch in CH: t += 1.3          # room for the chapter card
    full = "".join(c); i = 0
    for w in text.split():
        j = full.index(w[0], i); words.append((k, w, t + st[j])); i = j + len(w)
    segs.append((k, ch, t, x)); t += len(x) / SR + 0.45; prev = ch
TOTAL = t + 1.5
START = {k: s for k, _, s, _ in segs}; END = {k: s + len(x) / SR for k, _, s, x in segs}; CHOF = {k: c for k, c, _, _ in segs}; ORDER = [k for k, _, _, _ in segs]
CHSTART = {}
for k, c, s, _ in segs: CHSTART.setdefault(c, s)
def wt(k, word, nth=0):
    m = [w for w in words if w[0] == k and w[1].strip(".,?'").lower().startswith(word.lower())]
    return (m[min(nth, len(m) - 1)][2] - START[k]) if m else 0.0
voice = np.zeros(int(TOTAL * SR))
for k, _, s, x in segs: i = int(s * SR); voice[i:i + len(x)] += x
BG = {"p00": ("w0", None), "p01": ("w1", None), "p02": ("w1", None), "p03": ("w2", None), "p04": ("w2", None), "p05": ("w3", None),
      "p06": ("w4", (0.0, 0.0, 0.62, 1.0)), "p07": ("w5", None), "p08": ("w6", None), "p09": ("w7", None), "p10": ("w8", None),
      "p11": ("w2", None), "p12": ("w10", None), "p13": ("w0", None)}
_bg = {}
def frame_bg(k, tt):
    n, crop = BG[k]
    if (n, crop) not in _bg:
        im = Image.open(HF + n + ".png").convert("RGB")
        if crop: im = im.crop((int(crop[0] * im.width), int(crop[1] * im.height), int(crop[2] * im.width), int(crop[3] * im.height)))
        s = max(W * 1.1 / im.width, H * 1.1 / im.height); _bg[(n, crop)] = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)
    im = _bg[(n, crop)]; z = 1.0 + 0.06 * min(1, max(0, tt) / 12)
    w, h = int(W * 1.04 / z), int(H * 1.04 / z); cx, cy = im.width // 2, im.height // 2
    f = im.crop((cx - w // 2, cy - h // 2, cx + w // 2, cy + h // 2)).resize((W, H), Image.BILINEAR).convert("RGBA")
    f.alpha_composite(Image.new("RGBA", (W, H), (0, 0, 0, 120))); return f
def tb(d, xy, text, f, fg=DARK, bg=WHITE, pad=(26, 14)):
    b = d.textbbox(xy, text, font=f, anchor="mm"); d.rectangle([b[0] - pad[0], b[1] - pad[1], b[2] + pad[0], b[3] + pad[1]], fill=bg); d.text(xy, text, font=f, fill=fg, anchor="mm"); return b
def big(d, xy, text, size, col):
    d.text((xy[0] + 8, xy[1] + 8), text, font=P(size), fill=(0, 0, 0), anchor="mm"); d.text(xy, text, font=P(size), fill=col, anchor="mm")
def small(d, xy, text, size=30): d.text(xy, text, font=P(size, "Bold"), fill=(225, 225, 225), anchor="mm", stroke_width=3, stroke_fill=(0, 0, 0))
def pop(tt, dd=0.25): x = min(1, max(0, tt / dd)); return 1 - (1 - x) ** 3
def layer(fn, tt, im, cy=480):
    L = Image.new("RGBA", (W, H)); fn(ImageDraw.Draw(L)); s = 0.86 + 0.14 * pop(tt); a = pop(tt, 0.18)
    if s < 0.999:
        L2 = L.resize((int(W * s), int(H * s)), Image.BILINEAR); L = Image.new("RGBA", (W, H)); L.alpha_composite(L2, (int(W / 2 - W * s / 2), int(cy - cy * s)))
    if a < 1: L.putalpha(L.getchannel("A").point(lambda v: int(v * a)))
    im.alpha_composite(L)
def stage(k, tt, keys):
    """keys: [(word, nth)] -> which stage we are in and seconds since it began"""
    ts = [0.0] + [wt(k, w, n) - 0.1 for w, n in keys]; i = max(j for j, x in enumerate(ts) if tt >= x or j == 0); return i, tt - ts[i]
def bars(d, rows, x0=360, y0=300, wmax=1150, h=96, gap=60):
    vmax = max(v for _, v, _, _ in rows)
    for i, (lab, v, col, txt) in enumerate(rows):
        y = y0 + i * (h + gap); wv = int(wmax * v / vmax)
        d.text((x0, y - 50), lab, font=P(40, "Bold"), fill=WHITE, stroke_width=3, stroke_fill=(0, 0, 0))
        d.rectangle([x0, y, x0 + wmax, y + h], fill=(0, 0, 0, 120)); d.rectangle([x0, y, x0 + max(8, wv), y + h], fill=col)
        d.text((x0 + max(8, wv) + 24, y + h / 2), txt, font=P(60), fill=col, anchor="lm", stroke_width=4, stroke_fill=(0, 0, 0))
def people(d, n_green, n_red, cy=420, show_red=True):
    for i in range(6):
        x = W / 2 + (i - 2.5) * 170; col = GREEN if i < n_green else (RED if show_red else (120, 120, 120))
        d.ellipse([x - 44, cy - 130, x + 44, cy - 42], fill=col); d.rounded_rectangle([x - 64, cy - 30, x + 64, cy + 130], radius=46, fill=col)
def graphic(k, tt, im):
    def L(fn, t0): layer(fn, t0, im)
    if k == "p00":
        i, u = stage(k, tt, [("2005", 0), ("debt", 0)])
        if i == 0: L(lambda d: (tb(d, (W / 2, 330), "BREAKING", P(56), WHITE, RED), tb(d, (W / 2, 480), "A SAUDI GROUP IS EXPLORING", P(76), WHITE, SAUDI), tb(d, (W / 2, 610), "A MAN UNITED BID", P(96), DARK, YEL)), u)
        elif i == 1: L(lambda d: big(d, (W / 2, 470), "2005", 300, WHITE), u)
        else: L(lambda d: big(d, (W / 2, 470), "DEBT", 320, RED), u)
    elif k == "p01":
        i, u = stage(k, tt, [("seven", 0), ("borrowed", 0), ("hedge", 0)])
        if i == 0: L(lambda d: tb(d, (W / 2, 470), "2005: THE GLAZERS BUY MAN UNITED", P(72), WHITE, GREY), u)
        elif i == 1: L(lambda d: (small(d, (W / 2, 300), "THE PRICE", 40), big(d, (W / 2, 450), "£790m", 260, WHITE)), u)
        else:
            def g(d):
                small(d, (W / 2, 260), "THE PRICE: £790m", 40); big(d, (W / 2, 420), "£500m+", 240, YEL); tb(d, (W / 2, 590), "BORROWED", P(70), DARK, WHITE)
                if i == 3: tb(d, (W / 2, 730), "SOME AT 14.25% INTEREST A YEAR", P(52), WHITE, RED)
            L(g, u if i == 2 else 1)
    elif k == "p02":
        i, u = stage(k, tt, [("Before", 0), ("Afterwards", 0), ("leveraged", 0)])
        def g(d):
            tb(d, (560, 300), "THE GLAZERS", P(60), WHITE, GREY); tb(d, (1360, 300), "MAN UNITED", P(60), WHITE, RED)
            if i >= 1: tb(d, (1360, 440), "DEBT: £0" if i == 1 else "DEBT: £500m+", P(64), DARK, GREEN if i == 1 else YEL)
            if i >= 2:
                q = pop(u if i == 2 else 1, 0.6); x = 560 + 800 * q
                if q < 1: tb(d, (x, 560), "£500m+ LOANS", P(52), DARK, YEL)
                d.line([(700, 640), (1220, 640)], fill=WHITE, width=10); d.polygon([(1220, 615), (1270, 640), (1220, 665)], fill=WHITE)
                small(d, (960, 700), "the borrowed money became the club's debt", 34)
            if i >= 3: tb(d, (W / 2, 800), "A LEVERAGED BUYOUT", P(70), WHITE, RED)
        L(g, tt if i == 0 else 1)
    elif k == "p03":
        i, u = stage(k, tt, [("count", 0), ("Not", 0)])
        if i == 0: L(lambda d: big(d, (W / 2, 470), "EVER SINCE", 200, WHITE), u)
        else:
            def g(d):
                n = min(1.0, pop(u if i == 1 else 2, 1.2)); big(d, (W / 2, 390), "£1BN+" if n >= 1 else f"£{n:.2f}BN", 240, YEL)
                tb(d, (W / 2, 570), "PAID IN FINANCE COSTS SINCE 2005", P(56), DARK, WHITE); small(d, (W / 2, 660), "Kieran Maguire's count (net finance costs)", 32)
                if i == 2: tb(d, (W / 2 - 300, 780), "NOT PLAYERS", P(56), WHITE, RED); tb(d, (W / 2 + 300, 780), "NOT THE STADIUM", P(56), WHITE, RED)
            L(g, u if i == 1 else 1)
    elif k == "p04":
        i, u = stage(k, tt, [("more", 0)])
        def g(d):
            tb(d, (W / 2, 260), "INTEREST PAID, 2010 TO 2020", P(56), WHITE, GREY); big(d, (W / 2, 440), "£496m", 250, YEL)
            if i == 1: tb(d, (W / 2, 640), "MORE THAN EVERY OTHER", P(60), WHITE, RED); tb(d, (W / 2, 750), "PL CLUB COMBINED", P(60), WHITE, RED)
            small(d, (W / 2, 850), "Source: Swiss Ramble, via Football365 (2021)", 30)
        L(g, tt if i == 0 else 1)
    elif k == "p05":
        i, u = stage(k, tt, [("roof", 0)])
        def g(d):
            tb(d, (W / 2, 330), "OLD TRAFFORD'S LAST MAJOR UPGRADE", P(56), WHITE, GREY); big(d, (W / 2, 500), "2006", 240, WHITE)
            if i == 1: tb(d, (W / 2, 700), "PARTS OF THE ROOF LEAK", P(62), WHITE, RED)
        L(g, tt if i == 0 else 1)
    elif k == "p06":
        i, u = stage(k, tt, [("2012", 0), ("raised", 0), ("half", 0)])
        if i == 0: L(lambda d: big(d, (W / 2, 470), "THE OTHER WAY?", 170, WHITE), u)
        else:
            def g(d):
                tb(d, (W / 2, 260), "2012 · NEW YORK STOCK EXCHANGE · $14 A SHARE", P(50), WHITE, GREY)
                if i >= 2: big(d, (W / 2, 430), "$233m RAISED", 170, YEL)
                if i >= 3:
                    q = pop(u if i == 3 else 1, 0.5); x0, x1 = 340, 1580; xm = x0 + (x1 - x0) * 0.5 * q
                    d.rectangle([x0, 600, xm, 700], fill=RED); d.rectangle([xm, 600, x1, 700], fill=(70, 74, 84))
                    d.text(((x0 + xm) / 2, 650), "~HALF: THE GLAZERS", font=P(40), fill=WHITE, anchor="mm"); d.text(((xm + x1) / 2, 650), "THE REST: DEBT", font=P(40), fill=WHITE, anchor="mm")
                    small(d, (W / 2, 760), "Glazers \"pocketed around £75m\" (RTÉ, 2012)", 30)
            L(g, u if i == 1 else 1)
    elif k == "p07":
        i, u = stage(k, tt, [("Glazers", 0), ("stopped", 0)])
        def g(d):
            tb(d, (W / 2, 280), "DIVIDENDS FROM 2016", P(60), WHITE, GREY); big(d, (W / 2, 450), "£20m+ A YEAR", 170, YEL)
            if i >= 1: tb(d, (W / 2, 630), "MOST SHARES: THE GLAZERS", P(58), WHITE, RED)
            if i >= 2: tb(d, (W / 2, 760), "STOPPED: NOV 2022, AS THE SALE BEGAN", P(52), DARK, WHITE)
        L(g, tt if i == 0 else 1)
    elif k == "p08":
        i, u = stage(k, tt, [("never", 0), ("Instead", 0), ("thirty", 0)])
        if i <= 1:
            def g(d):
                d.rectangle([W / 2 - 520, 260, W / 2 + 520, 560], fill=QAT); d.text((W / 2, 340), "QATAR'S OFFER, 2023", font=P(56), fill=WHITE, anchor="mm")
                d.text((W / 2, 460), "~£5BN + CLEAR ALL DEBT", font=P(84), fill=WHITE, anchor="mm")
                if i == 1: tb(d, (W / 2, 680), "PULLED OUT: OCT 2023", P(64), WHITE, RED)
            L(g, tt if i == 0 else 1)
        else:
            def g(d):
                tb(d, (W / 2, 280), "2024: SIR JIM RATCLIFFE BUYS IN", P(60), WHITE, GREY); big(d, (W / 2, 450), "~28%", 220, WHITE)
                tb(d, (W / 2, 620), "~£1.3BN", P(80), DARK, YEL)
                if i == 3: tb(d, (W / 2, 760), "$33 A SHARE", P(70), WHITE, RED)
            L(g, u if i == 2 else 1)
    elif k == "p09":
        i, u = stage(k, tt, [("twentieth", 0), ("After", 0)])
        def g(d):
            tb(d, (W / 2, 260), "THE CLAUSE", P(60), DARK, YEL)
            x0, x1, y = 300, 1620, 520; d.line([(x0, y), (x1, y)], fill=WHITE, width=10); xm = (x0 + x1) / 2
            d.ellipse([xm - 22, y - 22, xm + 22, y + 22], fill=YEL)
            if i >= 1: tb(d, (xm, y - 110), "20 FEB 2027", P(64), WHITE, RED)
            if i >= 1: d.text(((x0 + xm) / 2, y + 90), "SOLD BEFORE: $33+ FOR RATCLIFFE", font=P(40), fill=GREEN, anchor="mm", stroke_width=3, stroke_fill=(0, 0, 0))
            if i >= 2: d.text(((xm + x1) / 2, y + 90), "AFTER: NO $33 FLOOR", font=P(40), fill=YEL, anchor="mm", stroke_width=3, stroke_fill=(0, 0, 0))
            small(d, (W / 2, 800), "Source: INEOS offer document, SEC filing, Jan 2024", 30)
        L(g, tt if i == 0 else 1)
    elif k == "p10":
        i, u = stage(k, tt, [("Mike", 0), ("Not", 0), ("No", 0), ("whole", 0)])
        def g(d):
            if i == 0: big(d, (W / 2, 470), "20 FEB 2027", 200, YEL); return
            tb(d, (W / 2, 260), "MIKE KEEGAN REPORTS", P(56), WHITE, GREY); tb(d, (W / 2, 390), "SAUDI PRIVATE INVESTORS + FUNDS", P(72), DARK, YEL)
            if i >= 2: tb(d, (W / 2 - 330, 540), "NOT PIF", P(80), WHITE, RED)
            if i >= 3: tb(d, (W / 2 + 330, 540), "NO NAMES YET", P(70), DARK, WHITE)
            if i >= 4: tb(d, (W / 2, 690), "THE WHOLE CLUB, OR A STAKE?", P(64), WHITE, SAUDI)
        L(g, u if i <= 1 else 1)
    elif k == "p11":
        i, u = stage(k, tt, [("Counting", 0), ("summer", 0), ("Since", 0)])
        if i <= 1:
            L(lambda d: (tb(d, (W / 2, 330), "STILL OWES", P(80), WHITE, RED), big(d, (W / 2, 500), "£1BN+", 240, YEL), small(d, (W / 2, 660), "incl. transfer fees owed · BBC, Sept 2026", 34)) if i == 1 else big(d, (W / 2, 470), "STILL THERE", 180, WHITE), u)
        else:
            q = pop(u if i == 2 else 1, 0.6)
            def g(d):
                rows = [("New players, summer 2026", 148 * (q if i == 2 else 1), GREEN, "£148m")]
                if i == 3: rows.append(("Finance costs since 2005", 1000 * pop(u, 0.8), RED, "£1bn+"))
                else: rows.append(("", 1000, (0, 0, 0, 0), ""))
                tb(d, (W / 2, 230), "WHERE THE MONEY WENT", P(56), WHITE, GREY); bars(d, rows, y0=400, gap=130)
            L(g, 1)
    elif k == "p12":
        i, u = stage(k, tt, [("Saturday", 0), ("Glazers", 0), ("Four", 0)])
        if i <= 1:
            L(lambda d: (big(d, (W / 2, 450), "95 MIN", 260, YEL), tb(d, (W / 2, 650), "KICK-OFF DELAYED · SAT 5 DEC · v COVENTRY", P(48), DARK, WHITE)) if i == 1 else big(d, (W / 2, 470), "PRESSURE", 200, WHITE), u)
        else:
            def g(d):
                tb(d, (W / 2, 220), "THE GLAZERS: SPLIT", P(64), WHITE, GREY); people(d, 2, 4, show_red=(i == 3))
                d.text((W / 2 - 2.5 * 170 + 85, 640), "JOEL + AVRAM STAY", font=P(46), fill=GREEN, anchor="mm", stroke_width=3, stroke_fill=(0, 0, 0))
                if i == 3: d.text((W / 2 + 255, 640), "4 SIBLINGS WANT OUT*", font=P(46), fill=RED, anchor="mm", stroke_width=3, stroke_fill=(0, 0, 0))
                small(d, (W / 2, 740), "*reportedly", 28)
            L(g, u if i == 2 else 1)
    elif k == "p13":
        i, u = stage(k, tt, [("who", 0), ("Would", 0)])
        if i <= 1: L(lambda d: (tb(d, (W / 2, 380), "WHO BUYS IT?", P(110), DARK, YEL), tb(d, (W / 2, 560), "AND DO THEY CLEAR THE DEBT?", P(70), WHITE, RED) if i == 1 and u > 1.2 else None), u if i == 1 else tt)
        else:
            def g(d):
                d.rectangle([W / 2 - 640, 240, W / 2 + 640, 620], fill=SAUDI); d.text((W / 2, 340), "WOULD YOU TAKE", font=P(80), fill=WHITE, anchor="mm")
                d.text((W / 2, 450), "SAUDI OWNERS", font=P(110), fill=YEL, anchor="mm"); d.text((W / 2, 555), "IF THE GLAZERS WERE GONE?", font=P(60), fill=WHITE, anchor="mm")
                if u > 2.5: tb(d, (W / 2, 730), "TELL US IN THE COMMENTS", P(60), DARK, WHITE)
            L(g, u)
def caption(im, T):
    cur = [w for w in words if w[2] <= T + 0.02]
    if not cur: return
    k = cur[-1][0]
    if T > END[k] + 0.25: return
    lw = [w for w in words if w[0] == k]; d = ImageDraw.Draw(im); f = P(50)
    blocks, b = [], []
    for w in lw:
        b.append(w)
        if len(b) >= 9 or (w[1][-1] in ".?," and len(b) >= 3): blocks.append(b); b = []
    if b: blocks.append(b)
    blk = [bb for bb in blocks if bb[0][2] <= T + 0.02][-1]
    rows, row, x = [], [], 0; sp = d.textlength(" ", font=f)
    for w in blk:
        tw = d.textlength(w[1], font=f)
        if row and x + tw > 1300: rows.append(row); row, x = [], 0
        row.append(w); x += tw + sp
    rows.append(row); y = 1010 - 80 * len(rows)
    for r in rows:
        tw = sum(d.textlength(w[1], font=f) for w in r) + sp * (len(r) - 1); x = (W - tw) / 2
        d.rectangle([x - 20, y - 8, x + tw + 20, y + 68], fill=WHITE)
        for w in r:
            nxt = [ww for ww in lw if ww[2] > w[2]]; hot = w[2] <= T < (nxt[0][2] if nxt else END[k])
            d.text((x, y), w[1], font=f, fill=GREEN if hot else DARK); x += d.textlength(w[1], font=f) + sp
        y += 80
def topbar(im, T):
    d = ImageDraw.Draw(im); d.rectangle([0, 0, W, 92], fill=(8, 10, 14, 235)); d.text((40, 46), "KNOWITBALL", font=P(34), fill=GREEN, anchor="lm")
    x0, x1 = 330, 1640; seg = (x1 - x0) / len(CH)
    for i, c in enumerate(CH):
        a = x0 + i * seg + 8; b = x0 + (i + 1) * seg - 8; s = CHSTART[c]; e = CHSTART[CH[i + 1]] if i + 1 < len(CH) else TOTAL
        q = min(1, max(0, (T - s) / (e - s))); on = s <= T < e
        d.rounded_rectangle([a, 28, b, 40], radius=6, fill=(50, 54, 62)); d.rounded_rectangle([a, 28, a + max(12, (b - a) * q), 40], radius=6, fill=GREEN if q > 0 else (50, 54, 62))
        d.text(((a + b) / 2, 66), c.upper(), font=P(24 if not on else 26), fill=WHITE if on else (150, 155, 165), anchor="mm")
    d.text((W - 40, 46), "AI ILLUSTRATION", font=P(20, "Bold"), fill=(170, 175, 185), anchor="rm")
def chapter_card(im, T):
    for i, c in enumerate(CH):
        s = CHSTART[c]
        if s - 1.3 <= T < s - 0.05:
            u = T - (s - 1.3); a = min(1, u / 0.2, (s - 0.05 - T) / 0.2)
            L = Image.new("RGBA", (W, H)); d = ImageDraw.Draw(L); d.rectangle([0, 0, W, H], fill=(6, 8, 12, int(240 * a)))
            d.text((W / 2, 420), f"PART {i + 1}", font=P(54), fill=GREEN + (int(255 * a),), anchor="mm"); d.text((W / 2, 540), c.upper(), font=P(150), fill=(255, 255, 255, int(255 * a)), anchor="mm")
            im.alpha_composite(L)
def scene(k, T): tt = T - START[k]; im = frame_bg(k, tt); graphic(k, tt, im); return im
TRANS = {k: ("net" if CHOF[k] != CHOF[ORDER[i - 1]] else ("flip" if i % 2 else "cut")) for i, k in enumerate(ORDER) if i}
for k in ("p02", "p04", "p11"): TRANS[k] = "cut"          # same picture continues
def render(fi):
    T = fi / FPS; idx = max([i for i, k in enumerate(ORDER) if START[k] - 0.15 <= T] or [0]); im = None
    for j in (idx, idx + 1):
        if 0 < j < len(ORDER) and TRANS[ORDER[j]] != "cut":
            b = START[ORDER[j]] - 0.15; p = (T - (b - TR / 2)) / TR
            if CHOF[ORDER[j]] != CHOF[ORDER[j - 1]]: b = CHSTART[CHOF[ORDER[j]]] - 1.35; p = (T - (b - TR / 2)) / TR
            if 0 <= p <= 1:
                A = scene(ORDER[j - 1], min(T, b - 0.01)).convert("RGB"); Bm = scene(ORDER[j], max(T, b)).convert("RGB")
                im = B7.transition(TRANS[ORDER[j]], None, A, Bm, p).convert("RGBA"); break
    if im is None: im = scene(ORDER[idx], T)
    chapter_card(im, T); caption(im, T); topbar(im, T); return im.convert("RGB").tobytes()
def _chunk(a): return [render(fi) for fi in range(a[0], a[1])]
if __name__ == "__main__":
    if "--still" in sys.argv:
        for s in sys.argv[sys.argv.index("--still") + 1:]: Image.frombytes("RGB", (W, H), render(int(float(s) * FPS))).save(f"/tmp/claude-0/-home-user/85a6ee5b-2dbc-5959-9ee1-2336d970dacf/scratchpad/g_{s}.jpg", quality=85)
        print({k: round(START[k], 1) for k in ORDER}, round(TOTAL, 1)); sys.exit()
    out = R + "/knowitball-glazer-money.mp4"; N = int(TOTAL * FPS)
    bp = R + "/bed.mp3"
    if os.path.exists(bp):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", bp, "-ar", str(SR), "-ac", "1", R + "/bed.wav"], check=True); bed, _ = sf.read(R + "/bed.wav")
        bed = np.tile(bed, 2)[: len(voice)]; env = np.convolve(np.abs(voice), np.ones(4800) / 4800, "same"); duck = np.where(env > 0.01, 10 ** (-18 / 20), 10 ** (-10 / 20))
        duck = np.convolve(duck, np.ones(9600) / 9600, "same"); f = int(2 * SR); bed[-f:] *= np.linspace(1, 0, f); bed[:SR] *= np.linspace(0, 1, SR)
        mix = voice / np.abs(voice).max() * 0.7 + bed / np.abs(bed).max() * 0.6 * duck
    else: mix = voice
    sf.write(R + "/mix.wav", mix, SR)
    from multiprocessing import Pool
    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", R + "/mix.wav",
                            "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-af", "loudnorm=I=-14:TP=-1.5", "-c:a", "aac", "-b:a", "192k",
                            "-movflags", "+faststart", "-shortest", out], stdin=subprocess.PIPE)
    ch = [(a, min(N, a + 30)) for a in range(0, N, 30)]
    with Pool(3) as pool:
        for frames in pool.imap(_chunk, ch):
            for b in frames: enc.stdin.write(b)
    enc.stdin.close(); enc.wait(); print(out, round(TOTAL, 1), "s")
