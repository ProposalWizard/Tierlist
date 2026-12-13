# Cunha static: 24 versions built from the thumbnail and statics research, scored, one picked.
# Harry, 13 Dec 2026: "use the thumbnail ideas to make 20-30 versions of cunha and land on one that uses the most research".
# Research used (each rule below names its source and number):
#   T  = docs/marketing/research/youtube-title-thumb-2026-12.md          (20 explainer thumbnails, the Cunha video itself)
#   M  = docs/marketing/research/match-analysis-thumbnail-research-2026-12-12.md (309 thumbnails)
#   S  = docs/marketing/research/statics-deep-research-2026-12-12.md     (Facebook / Instagram statics)
# Numbers on the picture (ESPN; the 3-1 score also on football-data.co.uk): 2 goals v Coventry (Man United 3-1, 5 Dec 2026);
# 3 goals, 2 assists in 14 Premier League games.
#   python3 docs/marketing/photo-posts/cunha_variants.py      -> .recordings/pl-images/cunha-v/ (24 PNGs, sheet.jpg, scores.txt)
import importlib.util, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(HERE + "/../../..")
def load(name, path):
    sp = importlib.util.spec_from_file_location(name, path); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); return m
pp = load("pp", HERE + "/build.py"); kit2 = load("kit2", REPO + "/docs/marketing/statics/kit2.py")
OUT = REPO + "/.recordings/pl-images/cunha-v"; os.makedirs(OUT, exist_ok=True)
W, H = 1080, 1350
WHITE = (255, 255, 255); INK = (8, 12, 10); YEL = (255, 212, 0); RED = (230, 30, 40); PITCH = (46, 158, 68)
CUT = Image.open(REPO + "/.recordings/pl-images/cut/cunha_b.png").convert("RGBA")       # mid-strike, leaning away
SEQ = Image.open(REPO + "/.recordings/pl-images/cunha/c_KBNk632IS_c.jpg").convert("RGB") # real run-up on bright grass
PLANT = (243, 668); KICK = (552, 545)                                                      # boots in CUT (measured from its alpha)

# ---------------------------------------------------------------- backgrounds
def bg(kind):
    if kind == "grass":     # real grass from the photo, blown up and softened, lifted in the middle
        g = SEQ.crop((380, 0, 900, 190)).resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(6))
        im = g.convert("RGBA"); glow = Image.new("L", (W, H)); ImageDraw.Draw(glow).ellipse([200, 250, 1250, 1300], fill=90)
        im.paste(Image.new("RGBA", (W, H), (150, 230, 120, 255)), (0, 0), glow.filter(ImageFilter.GaussianBlur(170))); return im
    if kind == "stripes":   # flat pitch green with mown stripes
        im = Image.new("RGBA", (W, H), PITCH + (255,)); d = ImageDraw.Draw(im)
        for i in range(0, H, 150): d.rectangle([0, i, W, i + 75], fill=(54, 172, 78))
        return im
    if kind == "white": return Image.new("RGBA", (W, H), (240, 240, 236, 255))
    if kind == "yellow": return Image.new("RGBA", (W, H), YEL + (255,))
    if kind == "dark":
        y = np.linspace(0, 1, H)[:, None, None]; col = np.array([10, 40, 22]) * (1 - y) + np.array([4, 16, 9]) * y
        return Image.fromarray(np.broadcast_to(col, (H, W, 3)).astype("uint8")).convert("RGBA")
    raise ValueError(kind)

def player(im, k, x, y, outline=True):
    p = CUT.resize((int(CUT.width * k), int(CUT.height * k)), Image.LANCZOS)
    sh = Image.new("RGBA", p.size, (0, 0, 0, 0)); sh.putalpha(p.getchannel("A").point(lambda v: int(v * 0.45)))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(18)), (x + 16, y + 22))
    if outline:   # white sticker edge (T section 5: "White outline stays")
        a = p.getchannel("A").filter(ImageFilter.MaxFilter(15)); ol = Image.new("RGBA", p.size, WHITE + (255,)); ol.putalpha(a); im.alpha_composite(ol, (x, y))
    im.alpha_composite(p, (x, y)); return (x, y, k, p.height)

def ring_and_arrow(im, pl):
    x, y, k, _ = pl; d = ImageDraw.Draw(im); px, py = x + PLANT[0] * k, y + PLANT[1] * k - 10; r = 62
    d.ellipse([px - r, py - r * 0.62, px + r, py + r * 0.62], outline=RED, width=11)          # the planted boot
    # the lean away from the ball: an arc over his head, sweeping back (left) and down
    cx, cy, rr = x + 300 * k, y + 330 * k, 330 * k
    pts = [(cx + rr * np.cos(a), cy - rr * np.sin(a)) for a in np.linspace(1.25, 2.55, 26)]
    d.line(pts, fill=YEL, width=16, joint="curve"); ex, ey = pts[-1]; dx, dy = pts[-1][0] - pts[-3][0], pts[-1][1] - pts[-3][1]; n = np.hypot(dx, dy)
    ux, uy = dx / n, dy / n; d.polygon([(ex + ux * 40, ey + uy * 40), (ex - uy * 28, ey + ux * 28), (ex + uy * 28, ey - ux * 28)], fill=YEL)

def headline(im, lines, x, y, maxw, size=150, colors=None, shadow=INK):
    for i, t in enumerate(lines):
        c = (colors or [WHITE] * len(lines))[i]
        l = pp.fit_italic(t, size, c, maxw, shadow=shadow or (250, 250, 245), sw=6); im.alpha_composite(l, (x, y)); y += l.height - 18
    return y

def box(im, text, x, y, size=70, fill=YEL, ink=INK, sub=None):
    d = ImageDraw.Draw(im); f = pp.ANT(size); tw = d.textlength(text, font=f); h = int(size * 1.25) + (34 if sub else 0)
    d.rounded_rectangle([x, y, x + tw + 56, y + h], radius=18, fill=fill)
    if sub: d.text((x + 28, y + 26), sub, font=pp.INT(24, "ExtraBold"), fill=ink, anchor="lm")
    d.text((x + 28, y + h - size * 0.62), text, font=f, fill=ink, anchor="lm"); return y + h

def logo(im, dark=False):
    kit2.brand_big(im, x1=W - 34, y=30, icon=74, size=40)      # RUL-KIB-012: only ever brand_big

def storyboard(im, captions):
    """GOAL-style storyboard (S: GOAL "storyboard memes"): the real run-up photo cut into frames, caption boxes, then the fall."""
    panels = [SEQ.crop((0, 140, 430, 600)), SEQ.crop((425, 160, 900, 600)), SEQ.crop((900, 180, 1280, 600))]
    ph = 380; x = 30; y = 150
    for i, p in enumerate(panels):
        p = p.resize((int(p.width * ph / p.height), ph), Image.LANCZOS); w = min(p.width, (W - 80) // 3)
        p = p.crop(((p.width - w) // 2, 0, (p.width - w) // 2 + w, ph)); im.paste(p, (x, y)); x += w + 10
    return y + ph

# ---------------------------------------------------------------- the 24 versions
# Each: id, background, player (scale, x, y), headline lines + colours, number box, ring+arrow, question?, extra.
V = []
def add(**k): V.append(k)
B = dict(k=1.4, x=W - int(578 * 1.4) + 30, y=H - int(683 * 1.4) - 14)   # Cunha huge (71% of height), right, planted boot in frame
add(id=1, bg="dark", head=["HIT IT.", "FALL OVER.", "SCORE."], hc=[WHITE, (46, 204, 113), WHITE], num=None, ring=False, q="GENIUS OR JUST CLUMSY?", pl=dict(k=1.36, x=W - 742, y=200), note="the posted one, logo fixed")
add(id=2, bg="grass", head=["ON", "PURPOSE."], num=None, ring=True, pl=B)
add(id=3, bg="grass", head=["ON", "PURPOSE."], num=("2 GOALS", "LAST GAME v COVENTRY"), ring=True, pl=B)
add(id=4, bg="stripes", head=["ON", "PURPOSE."], num=("2 GOALS", "LAST GAME v COVENTRY"), ring=True, pl=B)
add(id=5, bg="white", head=["ON", "PURPOSE."], hc=[INK, RED], num=("2 GOALS", "LAST GAME v COVENTRY"), ring=True, pl=B, shadow=None)
add(id=6, bg="yellow", head=["ON", "PURPOSE."], hc=[INK, INK], num=("2 GOALS", "LAST GAME v COVENTRY"), ring=True, pl=B, shadow=None, boxfill=WHITE)
add(id=7, bg="grass", head=["ON PURPOSE?"], num=("2 GOALS", "LAST GAME v COVENTRY"), ring=True, pl=B)
add(id=8, bg="grass", head=["FALL.", "SCORE.", "REPEAT."], hc=[WHITE, YEL, WHITE], num=("2 GOALS", "LAST GAME v COVENTRY"), ring=False, pl=B)
add(id=9, bg="grass", head=["FALL.", "SCORE.", "REPEAT."], hc=[WHITE, YEL, WHITE], num=("2 GOALS", "LAST GAME v COVENTRY"), ring=True, pl=B)
add(id=10, bg="grass", head=["2 GOALS.", "0 BALANCE."], hc=[YEL, WHITE], num=None, ring=True, pl=B)
add(id=11, bg="grass", head=["THE CUNHA", "SLIP."], num=("2 GOALS", "LAST GAME v COVENTRY"), ring=True, pl=B)
add(id=12, bg="grass", head=["IT", "WORKS."], num=("2 GOALS", "LAST GAME v COVENTRY"), ring=True, pl=B)
add(id=13, bg="grass", head=["GENIUS OR", "CLUMSY?"], num=("2 GOALS", "LAST GAME v COVENTRY"), ring=True, pl=B)
add(id=14, bg="grass", head=["ON", "PURPOSE."], num=("3 GOALS · 2 ASSISTS", "THIS SEASON (PL)"), ring=True, pl=B)
add(id=15, bg="grass", head=["ON", "PURPOSE."], num=("2 GOALS", "LAST GAME v COVENTRY"), ring=True, pl=dict(k=1.2, x=W - 700, y=560))
add(id=16, bg="grass", head=["ON", "PURPOSE."], num=("2 GOALS", "LAST GAME v COVENTRY"), ring=True, pl=B, outline=False)
add(id=17, bg="grass", head=["HE FALLS", "ON PURPOSE."], num=("2 GOALS", "LAST GAME v COVENTRY"), ring=True, pl=B)
add(id=18, bg="grass", head=["ON", "PURPOSE."], num=("2 GOALS", "LAST GAME v COVENTRY"), ring=True, pl=B, name=True)
add(id=19, bg="grass", head=["2"], hc=[YEL], big=True, num=("GOALS. STILL FELL OVER.", None), ring=True, pl=B)
add(id=20, bg="stripes", head=["THE", "TRICK."], num=("2 GOALS", "LAST GAME v COVENTRY"), ring=True, pl=B)
add(id=21, bg="white", head=["SHOOTS.", "FALLS.", "SCORES."], hc=[INK, RED, INK], num=None, ring=False, story=True, shadow=None)
add(id=22, bg="grass", head=["SHOOTS.", "FALLS.", "SCORES."], hc=[WHITE, YEL, WHITE], num=("2 GOALS", "LAST GAME v COVENTRY"), ring=False, story=True)
add(id=23, bg="dark", head=["ON", "PURPOSE."], num=("2 GOALS", "LAST GAME v COVENTRY"), ring=True, pl=B)
add(id=24, bg="grass", head=["NOT", "CLUMSY."], hc=[WHITE, YEL], num=("2 GOALS", "LAST GAME v COVENTRY"), ring=True, pl=B, name=True)

# ---------------------------------------------------------------- scoring: one point per research rule met
def score(v, im, pl_h):
    words = sum(len(l.split()) for l in v["head"]); txt = " ".join(v["head"]) + " " + (v.get("q") or "")
    bright = float(np.asarray(im.convert("L")).mean())
    rules = [
        ("bright 100-130 (T: median 112, our dark draft 52-61)", 100 <= bright <= 135),
        ("grass green or light background (T: 8/20 green, red on green best)", v["bg"] in ("grass", "stripes", "white")),
        ("1-3 headline words (M: 0-3 words 5,587-6,235/day v 4+ 3,068)", words <= 3),
        ("no question on the picture (M: question 29,316 median v claim 122,558)", "?" not in txt),
        ("a number on the picture (M: number style best, 200,013 median, 0.85 views/sub)", v.get("num") is not None or any(ch.isdigit() for ch in txt)),
        ("player huge, >40% of height (M: 110/309, the norm)", pl_h >= 0.4 * H),
        ("ring + arrow on the technique, boot in frame (T: THE TRICK pattern, ZTH 214,544)", v["ring"] and v.get("pl", {}).get("y", 0) + PLANT[1] * v.get("pl", {}).get("k", 9) < H - 30),
        ("a claim, not a label (M: claim titles 7,229/day v How/Why 2,799)", any(w in txt for w in ("PURPOSE", "WORKS", "REPEAT", "BALANCE", "FELL", "NOT CLUMSY", "FALLS"))),
        ("yellow accent #FFD400 (T: yellow box/arrow, not green on green)", v["ring"] or YEL in (v.get("hc") or []) or v["bg"] == "yellow"),
        ("words add to the caption, not repeat it (T: 0/13 repeat)", "CLUMSY?" not in txt),
        ("white sticker outline on the cut-out (T section 5)", v.get("outline", True) and not v.get("story")),
        ("one idea, one giant word in a second colour (S: OneFootball neon word)", len(set(map(tuple, v.get("hc") or [WHITE, WHITE]))) > 1 or v.get("big")),
    ]
    rules = [(n, bool(ok)) for n, ok in rules]; return sum(ok for _, ok in rules), rules, bright

def build(v):
    im = bg(v["bg"]); shadow = v.get("shadow", INK); pl_h = 0
    if v.get("story"):
        y = storyboard(im, None); player(im, 0.95, W - 600, 560); pl_h = CUT.height * 0.95 + 380
        headline(im, v["head"], 40, 600, 520, size=118, colors=v.get("hc"), shadow=shadow)
    else:
        p = v["pl"]; pl = player(im, p["k"], p["x"], p["y"], v.get("outline", True)); pl_h = pl[3]
        if v["ring"]: ring_and_arrow(im, pl)
        size = 330 if v.get("big") else 150
        y = headline(im, v["head"], 40, 110, 560 if not v.get("big") else 400, size=size, colors=v.get("hc"), shadow=shadow)
        if v.get("name"): ImageDraw.Draw(im).text((48, y + 34), "MATHEUS CUNHA", font=pp.INT(40, "ExtraBold"), fill=v.get("hc", [WHITE])[0] if v["bg"] in ("white", "yellow") else WHITE, anchor="lt")
    if v.get("num"):
        t, sub = v["num"]; box(im, t, 40, H - 250, size=120 if len(t) < 12 else 56, fill=v.get("boxfill", YEL), sub=sub)
    if v.get("q"):
        d = ImageDraw.Draw(im); f = pp.ANT(58); tw = d.textlength(v["q"], font=f)
        d.rounded_rectangle([W / 2 - tw / 2 - 40, H - 100, W / 2 + tw / 2 + 40, H - 24], radius=38, fill=(46, 204, 113)); d.text((W / 2, H - 62), v["q"], font=f, fill=INK, anchor="mm")
    logo(im)
    return im, pl_h

res = []
for v in V:
    im, pl_h = build(v); s, rules, b = score(v, im, pl_h); im.convert("RGB").save(f"{OUT}/v{v['id']:02d}.png"); res.append((s, v["id"], b, rules, im))
res.sort(key=lambda r: (-r[0], r[1]))
with open(OUT + "/scores.txt", "w") as f:
    for s, i, b, rules, _ in res:
        f.write(f"v{i:02d}  {s}/12  brightness {b:.0f}  missing: {'; '.join(n.split(' (')[0] for n, ok in rules if not ok) or '-'}\n")
# contact sheet, best first
tw, th = 270, 338; cols = 6; rows = (len(res) + cols - 1) // cols
sheet = Image.new("RGB", (cols * tw, rows * (th + 30)), (20, 20, 20)); d = ImageDraw.Draw(sheet)
for n, (s, i, b, _, im) in enumerate(res):
    x, y = (n % cols) * tw, (n // cols) * (th + 30); sheet.paste(im.convert("RGB").resize((tw, th), Image.LANCZOS), (x, y))
    d.text((x + 6, y + th + 4), f"v{i:02d}  {s}/12  bright {b:.0f}", font=pp.INT(18, "ExtraBold"), fill=(255, 220, 0) if n == 0 else WHITE)
sheet.save(OUT + "/sheet.jpg", quality=88); print(open(OUT + "/scores.txt").read())
