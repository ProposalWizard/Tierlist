# TEMPLATE: bar-chart race, top N at any moment (Harry 6 Dec 2026: the race format did 142k in the US; "most Ballon
# d'Ors won ... top 5 at any given moment ... sped up quite a bit", "or another major league, like Serie A").
# Started as v24. One builder; each video is a folder with config.json (look, titles, timing) + data.json (who won when).
#   python3 docs/marketing/videos/_template-race/build.py <video>/config.json [--still 5 20 30]
# data.json: {"first": 1956, "last": 2025, "count": 69, "awards": {"1956": {"who": "matthews", "note": "BLACKPOOL 1956"}},
#             "gaps": {"2020": "NO AWARD (COVID)"},
#             "entities": {"matthews": {"label": "MATTHEWS", "code": "ENG", "c1": [r,g,b], "c2": [r,g,b], "tx": [r,g,b], "logo": "blackpool"}}}
# "logo" (optional) = a file name in our Supabase club-logos store; without it the disc shows "code" on the colours.
import json, os, sys, math, shutil, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
T_DIR = os.path.dirname(os.path.abspath(__file__))
_CFG_PATH = next((x for x in sys.argv[1:] if x.endswith(".json")), None)
if _CFG_PATH is None: sys.exit("usage: build.py <video>/config.json [--still T ...]")
CFG = json.load(open(_CFG_PATH)); D = os.path.dirname(os.path.abspath(_CFG_PATH))
REPO = os.path.abspath(T_DIR + "/../../../..")
FA = REPO + "/docs/marketing/videos/v22-poch-training-cones/build/assets/"
WK = REPO + "/.recordings/" + CFG["id"]; FR = WK + "/frames"
W, H, FPS = 1080, 1920, 30
CREAM = (244, 236, 214); DARK = (14, 44, 28); GOLD = (236, 192, 74)
GREEN_A = (40, 88, 60); GREEN_B = (35, 79, 54)
F = lambda n, s: ImageFont.truetype(FA + n, s)
ANT = lambda s: F("Anton.ttf", s); LG = lambda s: F("LuckiestGuy.ttf", s)

# ---------------------------------------------------------------- data (from the video's data.json)
DATA = json.load(open(D + "/" + CFG.get("data", "data.json")))
ENT = DATA["entities"]            # key -> {label, code, c1, c2, tx, logo?}
for e in ENT.values():
    e["c1"], e["c2"] = tuple(e["c1"]), tuple(e["c2"]); e["tx"] = tuple(e.get("tx", CREAM))
YEARS = list(range(DATA["first"], DATA["last"] + 1))
AWARD = {int(y): [(x["who"], x.get("note", "")) for x in (v if isinstance(v, list) else [v])] for y, v in DATA["awards"].items()}   # year -> [(entity, "last" note)] (a split season can have two)
GAPS = {int(y): t for y, t in DATA.get("gaps", {}).items()}                        # year -> "NO AWARD (COVID)"
_ALL = [w for v in AWARD.values() for w, _ in v]
assert all(w in ENT for w in _ALL), [w for w in _ALL if w not in ENT]
if "count" in DATA: assert len(_ALL) == DATA["count"], (len(_ALL), DATA["count"])
TOPN = CFG.get("top", 5)
NAME = {k: e["label"] for k, e in ENT.items()}
KIT = {k: (e["c1"], e["c2"], e["tx"]) for k, e in ENT.items()}
CODE = {k: e["code"] for k, e in ENT.items()}

STATES = []; cnt = {}; reached = {}; last = {}
for k, y in enumerate(YEARS):
    for c, note in AWARD.get(y, []):
        cnt[c] = cnt.get(c, 0) + 1; reached[c] = k; last[c] = note or str(y)
    order = sorted(cnt, key=lambda c: (-cnt[c], reached[c]))
    STATES.append(dict(cnt=dict(cnt), order=order, last=dict(last)))
FINAL = STATES[-1]
TOP = [(c, FINAL["cnt"][c]) for c in FINAL["order"][:TOPN]]

# ---------------------------------------------------------------- timing (Harry 6 Dec: "sped up quite a bit")
T0 = CFG.get("t0", 1.2); DT = CFG.get("dt", 0.42)
T_YEARS_END = T0 + DT * len(YEARS)
T_FINAL = T_YEARS_END + 0.5; T_POP = T_FINAL + CFG.get("final_hold", 3.2); TOTAL = T_POP + 3.0
LEAD_CHANGES = [k for k in range(1, len(YEARS)) if STATES[k]["order"][:1] != STATES[k - 1]["order"][:1] and STATES[k - 1]["order"]]

def ease(u): u = min(max(u, 0.0), 1.0); return 1 - (1 - u) ** 3
def ease_io(u): u = min(max(u, 0.0), 1.0); return u * u * (3 - 2 * u)

# ---------------------------------------------------------------- look (from v23)
def bg():
    if CFG.get("look", "gradient") == "gradient": return bg_grad()
    return bg_stripes()
def bg_grad():
    """Same as the every-game template: dark green at the top into deep plum (Harry 6 Dec liked it on v28)."""
    y = np.linspace(0, 1, H)[:, None, None]
    top = np.array([12, 46, 30]); mid = np.array([22, 38, 52]); bot = np.array([58, 18, 60])
    col = np.where(y < 0.45, top + (mid - top) * (y / 0.45), mid + (bot - mid) * ((y - 0.45) / 0.55))
    im = Image.fromarray(np.broadcast_to(col, (H, W, 3)).astype("uint8"))
    glow = Image.new("L", (W, H), 0); ImageDraw.Draw(glow).ellipse([-200, H * 0.55, W + 200, H * 1.25], fill=90)
    return Image.composite(Image.new("RGB", (W, H), (120, 40, 110)), im, glow.filter(ImageFilter.GaussianBlur(180)))
def bg_stripes():
    im = Image.new("RGB", (W, H), GREEN_A); d = ImageDraw.Draw(im)
    for x in range(0, W, 180):
        if (x // 180) % 2: d.rectangle([x, 0, x + 179, H], fill=GREEN_B)
    v = Image.new("L", (W, H), 0); dv = ImageDraw.Draw(v)
    dv.ellipse([-300, -200, W + 300, H + 200], fill=255); v = v.filter(ImageFilter.GaussianBlur(160))
    dark = Image.new("RGB", (W, H), (12, 34, 22)); return Image.composite(im, dark, v)
BG = bg()

def italic(text, font, fill, shadow=DARK, sw=6, shear=0.18):
    tw = int(ImageDraw.Draw(Image.new("L", (1, 1))).textlength(text, font=font)) + 60
    th = font.size + 40
    lay = Image.new("RGBA", (tw, th), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.text((24, 14), text, font=font, fill=shadow + (255,), stroke_width=sw, stroke_fill=shadow + (255,))
    d.text((16, 6), text, font=font, fill=fill + (255,), stroke_width=sw, stroke_fill=shadow + (255,))
    return lay.transform((tw + int(th * shear), th), Image.AFFINE, (1, shear, -th * shear, 0, 1, 0), Image.BICUBIC)

def paste_c(im, lay, cx, y): im.paste(lay, (int(cx - lay.width / 2), int(y)), lay)

HEAD1 = italic(CFG["title1"], ANT(CFG.get("title_size", 96)), CREAM); HEAD2 = italic(CFG["title2"], ANT(CFG.get("title_size", 96)), GOLD)
YEAR_F = ANT(168)

def crown(d, cx, y, s=1.0):
    p = [(-34, 30), (-34, 0), (-17, 16), (0, -6), (17, 16), (34, 0), (34, 30)]
    d.polygon([(cx + a * s, y + b * s) for a, b in p], fill=GOLD, outline=DARK)

_DISC = {}
BADGES = WK + "/badges/"   # real badges from our club-logos store (RUL-KIB-011), downloaded here, not kept in the repo
def badge_file(key):
    logo = ENT[key].get("logo")
    if not logo: return None
    f = BADGES + logo + ".png"
    if not os.path.exists(f):
        os.makedirs(BADGES, exist_ok=True)
        r = subprocess.run(["curl", "-sf", "-o", f, "https://cagkgfketucousksgtbk.supabase.co/storage/v1/object/public/tierlist-images/club-logos/" + logo + ".png"])
        if r.returncode: return None
    return f
def disc(club):
    if club in _DISC: return _DISC[club]
    c1, c2, tx = KIT[club]; S = 116
    lay = Image.new("RGBA", (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    bf = badge_file(club)
    if bf:   # the badge inside a cream circle with a kit-colour ring
        d.ellipse([2, 2, S - 3, S - 3], fill=c1 if c1 != (246, 244, 238) else c2); d.ellipse([8, 8, S - 9, S - 9], fill=CREAM)
        bd = Image.open(bf).convert("RGBA"); bb = bd.getbbox(); bd = bd.crop(bb) if bb else bd
        k = 80 / max(bd.size); bd = bd.resize((max(1, int(bd.width * k)), max(1, int(bd.height * k))), Image.LANCZOS)
        lay.paste(bd, ((S - bd.width) // 2, (S - bd.height) // 2), bd)
        _DISC[club] = lay; return lay
    d.ellipse([2, 2, S - 3, S - 3], fill=c2); d.ellipse([10, 10, S - 11, S - 11], fill=c1)
    f = ANT(38); code = CODE[club]; w = d.textlength(code, font=f)
    d.text(((S - w) / 2, S / 2 - 30), code, font=f, fill=tx)
    _DISC[club] = lay; return lay

def bar(club, length, lead):
    c1, c2, tx = KIT[club]; L = max(int(length), 1); BH = 110
    lay = Image.new("RGBA", (L + 12, BH + 12), (0, 0, 0, 0))
    g = np.zeros((BH, L, 3), np.uint8)
    u = np.linspace(0, 1, L)[None, :, None]
    g[:] = (np.array(c1) * (1 - u * 0.55) + np.array(c2) * (u * 0.55)).astype(np.uint8)
    gi = Image.fromarray(g, "RGB"); m = Image.new("L", (L, BH), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, L - 1, BH - 1], radius=18, fill=255)
    lay.paste(gi, (6, 6), m); d = ImageDraw.Draw(lay)
    if lead: d.rounded_rectangle([1, 1, L + 10, BH + 10], radius=22, outline=GOLD, width=6)
    name = NAME.get(club, club.upper()); f = ANT(46)
    if d.textlength(name, font=f) + 40 < L:
        d.text((30, 6 + BH / 2 - 34), name, font=f, fill=tx)
    return lay, name

def frame(T):
    im = BG.copy(); d = ImageDraw.Draw(im)
    paste_c(im, HEAD1, W / 2, 70); paste_c(im, HEAD2, W / 2, 172)
    sub = CFG.get("sub", ""); fs = ANT(30); w = d.textlength(sub, font=fs)
    d.text(((W - w) / 2, 300), sub, font=fs, fill=(205, 215, 205))
    k = int((T - T0) // DT); frac = (T - T0) - k * DT
    if T < T0: k, frac = -1, DT
    k = min(k, len(YEARS) - 1)
    if k >= len(YEARS) - 1: frac = DT
    s_now = STATES[k] if k >= 0 else dict(cnt={}, order=[], last={})
    s_prev = STATES[k - 1] if k >= 1 else dict(cnt={}, order=[], last={})
    ua = ease(frac / 0.32); ur = ease_io(frac / 0.45)
    # year
    yr = str(YEARS[max(k, 0)]); w = d.textlength(yr, font=YEAR_F)
    if k >= 0:
        d.text(((W - w) / 2, 322), yr, font=YEAR_F, fill=GOLD, stroke_width=6, stroke_fill=DARK)
        if YEARS[k] in GAPS:
            t2 = GAPS[YEARS[k]]; f2 = ANT(34); w2 = d.textlength(t2, font=f2); d.text(((W - w2) / 2, 514), t2, font=f2, fill=GOLD)
    else:
        t2 = f"{YEARS[0]} → {YEARS[-1]}"; w2 = d.textlength(t2, font=YEAR_F); d.text(((W - w2) / 2, 330), t2, font=YEAR_F, fill=GOLD, stroke_width=6, stroke_fill=DARK)
    # values + ranks (tweened)
    clubs = set(s_now["order"][:TOPN + 1]) | set(s_prev["order"][:TOPN + 1])
    val = {c: s_prev["cnt"].get(c, 0) + (s_now["cnt"].get(c, 0) - s_prev["cnt"].get(c, 0)) * ua for c in clubs}
    def rank(st, c): return st["order"].index(c) if c in st["order"] else TOPN + 1
    pos = {c: rank(s_prev, c) + (rank(s_now, c) - rank(s_prev, c)) * ur for c in clubs}
    vmax = max([1.0] + list(val.values()))
    leader = s_now["order"][0] if s_now["order"] else None
    Y0, STEP = 610, CFG.get("step", 228)
    for c in sorted(clubs, key=lambda c: -pos[c]):
        p = pos[c]
        if p >= TOPN: continue
        y = Y0 + p * STEP
        alpha = max(0.0, min(1.0, TOPN - p)) if p > TOPN - 1 else 1.0
        L = 690 * val[c] / vmax
        OY = 40; lay = Image.new("RGBA", (W, 190 + OY), (0, 0, 0, 0)); ld = ImageDraw.Draw(lay)
        dl = disc(c); lay.paste(dl, (40, OY), dl)
        if c == leader and val[c] > 0: crown(ld, 98, OY - 28, 0.9)
        b, name = bar(c, max(L, 14), c == leader and val[c] > 0); lay.paste(b, (176, OY), b)
        num = str(int(round(val[c]))); fn = ANT(64); ld.text((176 + b.width + 14, OY + 12), num, font=fn, fill=CREAM, stroke_width=3, stroke_fill=DARK)
        if ld.textlength(name, font=ANT(46)) + 40 >= L:   # short bar: the name sits after the number
            ld.text((176 + b.width + 30 + ld.textlength(num, font=fn), OY + 26), name, font=ANT(40), fill=CREAM, stroke_width=3, stroke_fill=DARK)
        lt = s_now["last"].get(c) or s_prev["last"].get(c)
        if lt: ld.text((182, OY + 128), CFG.get("last_word", "LAST: ") + lt, font=ANT(30), fill=(200, 212, 200))
        if alpha < 1: lay.putalpha(lay.getchannel("A").point(lambda v: int(v * alpha)))
        im.paste(lay, (0, int(y) - OY), lay)
    # awards so far
    if k >= 0:
        n = sum(len(AWARD.get(yy, [])) for yy in YEARS[:k + 1]); t3 = CFG["counter"].format(n=n); f3 = ANT(40); w3 = d.textlength(t3, font=f3)
        d.text(((W - w3) / 2, 1790), t3, font=f3, fill=(205, 215, 205))
    if T >= T_FINAL: final_card(im, ease((T - T_FINAL) / 0.45))
    if T >= T_POP:
        u = min(1.0, (T - T_POP) / 0.27); s = 0.55 + 0.6 * u / 0.75 if u < 0.75 else 1.0 + 0.1 * (1 - (u - 0.75) / 0.25)
        pop = discord_card(); pc = pop.resize((max(1, int(pop.width * s)), max(1, int(pop.height * s))), Image.LANCZOS)
        im.paste(pc, (int(W / 2 - pc.width / 2), int(1080 - pc.height / 2)), pc)
    return im

def final_card(im, u):
    card = Image.new("RGBA", (900, 640), (0, 0, 0, 0)); c = ImageDraw.Draw(card)
    c.rounded_rectangle([0, 0, 899, 639], radius=48, fill=(14, 40, 26, 250), outline=GOLD + (255,), width=8)
    def ct(y, t, f, col): tw = c.textlength(t, font=f); c.text(((900 - tw) / 2, y), t, font=f, fill=col)
    ct(40, CFG.get("final_head", "ALL TIME TOP 3"), ANT(44), GOLD)
    for i, (who, n) in enumerate(TOP[:3]):
        ct(110 + i * 118, f"{i + 1}. {NAME[who]} {n}", ANT(92 if i == 0 else 76), CREAM if i else GOLD)
    ct(500, CFG.get("final_ask", "WHO'S NEXT? COMMENT"), ANT(42), (190, 205, 190))
    sc = 0.85 + 0.15 * u; card = card.resize((int(900 * sc), int(640 * sc)), Image.LANCZOS)
    if u < 1: card.putalpha(card.getchannel("A").point(lambda v: int(v * u)))
    im.paste(card, (int(W / 2 - card.width / 2), int(1060 - card.height / 2)), card)

_DC = None
def discord_card():
    global _DC
    if _DC: return _DC
    w0, h0 = 860, 610
    card = Image.new("RGBA", (w0, h0), (0, 0, 0, 0)); d = ImageDraw.Draw(card)
    d.rounded_rectangle([0, 0, w0 - 1, h0 - 1], radius=52, fill=(88, 101, 242, 255), outline=(255, 255, 255, 255), width=8)
    def ct(y, t, f, col=(255, 255, 255), sw=4):
        tw = d.textlength(t, font=f); d.text(((w0 - tw) / 2, y), t, font=f, fill=col, stroke_width=sw, stroke_fill=(30, 33, 90))
    ct(52, "KNOWITBALL DISCORD", LG(38), (255, 226, 0)); ct(116, "DISCUSS THE GAME", LG(84)); ct(210, "WITH US", LG(84))
    t = "+ JOIN THE CLOSED BETA"; fm = LG(50); tw = d.textlength(t, font=fm)
    d.rounded_rectangle([(w0 - tw) / 2 - 34, 330, (w0 + tw) / 2 + 34, 410], radius=22, fill=(255, 226, 0, 255)); d.text(((w0 - tw) / 2, 342), t, font=fm, fill=(30, 33, 90))
    t = "LINK IN BIO"; tw = d.textlength(t, font=fm); x = (w0 - tw) / 2 - 30
    d.text((x, 470), t, font=fm, fill=(255, 255, 255), stroke_width=4, stroke_fill=(30, 33, 90)); ax = x + tw + 34
    d.polygon([(ax, 506), (ax + 22, 476), (ax + 44, 506)], fill=(255, 226, 0)); d.rectangle([ax + 15, 504, ax + 29, 526], fill=(255, 226, 0))
    _DC = card; return card

# ---------------------------------------------------------------- sound (same family as the every-game template)
SR = 44100
def load(name):
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", f"{T_DIR}/sfx/{name}.mp3", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.float32).copy(); i = int(np.argmax(np.abs(a) > 0.02 * np.abs(a).max()))
    a = a[max(0, i - 40):]; return a / (np.abs(a).max() + 1e-9)

def marimba(freq, dur=0.9, bright=1.0):
    """A struck wooden bar: the bar's own overtones (x1, x3.93, x9.2) with their decay times, a 2 ms mallet click."""
    t = np.arange(int(dur * SR)) / SR
    x = (np.sin(2 * np.pi * freq * t) * np.exp(-t / 0.42) + 0.32 * bright * np.sin(2 * np.pi * freq * 3.93 * t) * np.exp(-t / 0.09)
         + 0.08 * bright * np.sin(2 * np.pi * freq * 9.2 * t) * np.exp(-t / 0.03))
    ck = np.random.default_rng(int(freq)).standard_normal(int(0.002 * SR)) * 0.15 * bright; x[:len(ck)] += ck * np.linspace(1, 0, len(ck))
    x *= np.minimum(1, t / 0.0015); return (x / np.abs(x).max()).astype(np.float32)

def sound_events():
    """Each award is a marimba note in G major pentatonic, so the race plays a tune: the note is set by the winner's
    rank after the award (1st = top note, falling with rank), rising one step through the scale as the years pass.
    A new leader gets a three-note chord + the stamp; the final card a full chord; Discord a card slap."""
    ev = []; SCALE = [55, 57, 59, 62, 64, 67, 69, 71, 74, 76, 79, 81, 83, 86]
    for k, y in enumerate(YEARS):
        for who, _ in AWARD.get(y, []):
            r = STATES[k]["order"].index(who)
            base = 4 + int(4 * k / max(1, len(YEARS) - 1)); m = SCALE[min(len(SCALE) - 1, base + max(0, 5 - r))]
            ev.append((T0 + k * DT, ("note", m), 0.5 if r else 0.62, f"{y}: {NAME[who]} +1 (rank {r + 1})"))
    for k in LEAD_CHANGES:
        t = T0 + k * DT + 0.18
        for j, m in enumerate((67, 71, 74)): ev.append((t + 0.06 * j, ("note", m), 0.4, ""))
        ev.append((t, ("sfx", "stamp"), 0.7, f"{YEARS[k]}: new leader {NAME[STATES[k]['order'][0]]}"))
    for j, m in enumerate((67, 71, 74, 79, 83)): ev.append((T_FINAL + 0.07 * j, ("note", m), 0.45, "final card" if not j else ""))
    ev.append((T_POP, ("sfx", "card"), 0.8, "Discord pop-up lands"))
    return sorted(ev, key=lambda e: e[0])

def mix(path):
    mixb = np.zeros(int(TOTAL * SR) + 2 * SR, np.float32); cache = {}
    for t, (kind, v), g, _ in sound_events():
        if (kind, v) not in cache: cache[(kind, v)] = marimba(440.0 * 2 ** ((v - 69) / 12)) if kind == "note" else load(v)
        a = cache[(kind, v)]; i = int(t * SR); mixb[i:i + len(a)] += g * a[:len(mixb) - i]
    dry = mixb.copy()
    for dly, g in ((0.037, 0.22), (0.053, 0.16), (0.089, 0.12), (0.141, 0.08)):
        k = int(dly * SR); mixb[k:] += dry[:-k] * g
    mixb = mixb[:int(TOTAL * SR)]; mixb /= max(1e-6, np.abs(mixb).max()) / 0.89
    import wave
    w = wave.open(path, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mixb * 32767).astype(np.int16).tobytes()); w.close()

def save(i): frame(i / FPS).save(f"{FR}/f{i:05d}.jpg", quality=90)

def main():
    os.makedirs(WK, exist_ok=True)
    if "--still" in sys.argv:
        for T in map(float, sys.argv[sys.argv.index("--still") + 1:]): frame(T).save(f"{WK}/still_{T:05.1f}.jpg", quality=90)
        return
    if "--events" in sys.argv:
        for e in sound_events(): print(f"{e[0]:6.2f}  {e[1]}  {e[3]}")
        return
    from multiprocessing import Pool
    shutil.rmtree(FR, ignore_errors=True); os.makedirs(FR)
    with Pool(6) as p: p.map(save, range(int(TOTAL * FPS)), chunksize=30)
    mix(WK + "/sfx.wav")
    out = D + f"/knowitball-{CFG['id']}.mp4"
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", str(FPS), "-i", f"{FR}/f%05d.jpg", "-i", WK + "/sfx.wav",
                    # sparse clicks: loudnorm under-shoots, so mono to both sides, a fixed gain and a peak limit (about -18 LUFS, peak -1.3 dB)
                    "-af", "pan=stereo|c0=c0|c1=c0,loudnorm=I=-15:TP=-1.5",
                    "-c:v", "libx264", "-crf", "20", "-preset", "medium", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "160k", "-ar", "44100", "-t", str(TOTAL), "-movflags", "+faststart", out], check=True)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", str(round(T_YEARS_END * 0.7, 1)), "-i", out, "-frames:v", "1", D + "/cover.jpg"], check=True)
    print(out, "years end", round(T_YEARS_END, 1), "final", round(T_FINAL, 1), "pop", T_POP)

if __name__ == "__main__":
    main()
