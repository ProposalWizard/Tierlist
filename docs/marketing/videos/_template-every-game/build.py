# TEMPLATE: "Every <A> v <B> game ever" (Harry 6 Dec 2026: "make sure we are templating each video so we can just
# swap out clubs"). One builder, one config per video. Started as v23 (142k in the US), then v27/v28.
#
# New video:
#   1. python3 docs/marketing/videos/_template-every-game/fetch_h2h.py --a "Arsenal,Woolwich Arsenal" \
#        --b "Tottenham Hotspur,Tottenham" --country england --out docs/marketing/videos/vNN-.../data/h2h.csv
#   2. copy a config.json from an existing video (e.g. v28-every-arsenal-spurs/config.json) and change it
#   3. python3 docs/marketing/videos/_template-every-game/build.py docs/marketing/videos/vNN-.../config.json
#   Optional: --still 10 30 50 (stills only), LOOK=pitch|gradient|stripes.
import csv, os, sys, math, subprocess, shutil, json
from PIL import Image, ImageDraw, ImageFont, ImageFilter
T_DIR = os.path.dirname(os.path.abspath(__file__))
_CFG_PATH = next((x for x in sys.argv[1:] if x.endswith(".json")), None)
if _CFG_PATH is None: sys.exit("usage: build.py <video>/config.json [--still T ...]")
CFG = json.load(open(_CFG_PATH)); D = os.path.dirname(os.path.abspath(_CFG_PATH))
REPO = os.path.abspath(T_DIR + "/../../../..")
FA = REPO + "/docs/marketing/videos/v22-poch-training-cones/build/assets/"
WK = REPO + "/.recordings/" + CFG["id"]; FR = WK + "/frames"
W, H = 1080, 1920; FPS = CFG.get("fps", 60)  # Harry 6 Dec: 30 fps + soft encode made moving results unreadable
CREAM = (244, 236, 214); DARK = (14, 44, 28); GOLD = (236, 192, 74); RED = tuple(CFG["a"]["colour"]); SKY = tuple(CFG["b"]["colour"])   # team A colour, team B colour (names kept from v23)
GREEN_A = (40, 88, 60); GREEN_B = (35, 79, 54)
F = lambda n, s: ImageFont.truetype(FA + n, s)
ANT = lambda s: F("Anton.ttf", s); LG = lambda s: F("LuckiestGuy.ttf", s)

games = list(csv.DictReader(open(D + "/" + CFG["data"])))
for g in games:
    u = g["home"] == CFG["a"]["data_name"]; a, b = int(g["home_goals"]), int(g["away_goals"])
    g["us"], g["them"] = (a, b) if u else (b, a)
    g["res"] = "W" if g["us"] > g["them"] else ("D" if g["us"] == g["them"] else "L")
    g["score"] = f"{a}-{b}"; g["uhome"] = u; g["year"] = g["date"][:4]
    g["tag"] = {"FA Cup": "FA CUP", "League Cup": "LEAGUE CUP"}.get(g["competition"], "")
def _big(res):
    c = [g for g in games if g["res"] == res]; return max(c, key=lambda g: (abs(g["us"] - g["them"]), g["date"]))["date"]
for _d in (_big("W"), _big("L")):
    for g in games:
        if g["date"] == _d: g["tag"] = "BIGGEST WIN"
assert len(games) == CFG["games"], (len(games), CFG["games"])   # the count checked against a second source

# timing (Harry 6 Dec): the list scrolls UP at one steady speed the whole way; a result counts, with its drum hit,
# the moment it passes up through the gate under the boxes. The first one is already at the gate at the start.
sys.path.insert(0, os.path.dirname(T_DIR) + "/_shared"); import kit
BEAT = CFG.get("beat", 0.25)                 # seconds between results = one beat (0.25 s = 120 bpm in eighths)
T0 = 0.5                                     # the first result reaches the gate here
land = [T0 + i * BEAT for i in range(len(games))]
T_END_GAMES = land[-1] + 0.35
TOTAL = T_END_GAMES + CFG.get("end_hold", 1.35)   # Harry 6 Dec: end graphic pops, then the video ends 1 s later
T_DISCORD = kit.pop_discord_time(TOTAL)
# Harry 6 Dec (2nd note): the follow prompt is a small tile that rides the list in an EMPTY column 3 times;
# a "+ FOLLOW" button pops as it goes through the gate, with a cowbell (not a drum) so it never reads as a result.
FOLLOW_SLOTS = []   # (time at the gate, column x)
for _tf in kit.follow_times(TOTAL, T_DISCORD):
    _i = min(len(games) - 1, max(0, round((_tf - T0) / BEAT)))
    _col = next(c for c in "DWL" if c != games[_i]["res"])
    FOLLOW_SLOTS.append((land[_i], {"W": 180, "D": 540, "L": 900}[_col]))
T_FOLLOW = [t for t, _ in FOLLOW_SLOTS]

LOOK = os.environ.get("LOOK", CFG.get("look", "gradient"))   # picked 6 Dec: the tiles stand out more than on the pitch
def bg():
    if LOOK == "pitch": return bg_pitch()
    if LOOK == "gradient": return bg_grad()
    return bg_stripes()
def bg_grad():
    """Harry 6 Dec: the gradient idea from the original, green into a contrasting colour (deep plum)."""
    import numpy as np
    y = np.linspace(0, 1, H)[:, None, None]
    top = np.array([12, 46, 30]); mid = np.array([22, 38, 52]); bot = np.array([58, 18, 60])
    col = np.where(y < 0.45, top + (mid - top) * (y / 0.45), mid + (bot - mid) * ((y - 0.45) / 0.55))
    im = Image.fromarray(np.broadcast_to(col, (H, W, 3)).astype("uint8"))
    glow = Image.new("L", (W, H), 0); ImageDraw.Draw(glow).ellipse([-200, H * 0.55, W + 200, H * 1.25], fill=90)
    glow = glow.filter(ImageFilter.GaussianBlur(180))
    return Image.composite(Image.new("RGB", (W, H), (120, 40, 110)), im, glow)
def bg_pitch():
    """Harry 6 Dec: "more of a pitch look". Mown bands across the pitch plus faint white markings, dark at the edges."""
    im = Image.new("RGB", (W, H), GREEN_A); d = ImageDraw.Draw(im)
    for y in range(0, H, 160):
        if (y // 160) % 2: d.rectangle([0, y, W, y + 159], fill=GREEN_B)
    m = Image.new("RGBA", (W, H), (0, 0, 0, 0)); dm = ImageDraw.Draw(m); L = (255, 255, 255, 46); lw = 6
    dm.rectangle([60, 40, W - 60, H - 40], outline=L, width=lw)
    dm.line([60, H / 2, W - 60, H / 2], fill=L, width=lw); dm.ellipse([W / 2 - 170, H / 2 - 170, W / 2 + 170, H / 2 + 170], outline=L, width=lw)
    dm.ellipse([W / 2 - 9, H / 2 - 9, W / 2 + 9, H / 2 + 9], fill=L)
    for top in (True, False):
        y0 = 40 if top else H - 40; s = 1 if top else -1
        dm.rectangle(sorted([(W / 2 - 330, y0), (W / 2 + 330, y0 + s * 300)]), outline=L, width=lw) if False else None
        dm.line([W / 2 - 330, y0, W / 2 - 330, y0 + s * 300], fill=L, width=lw); dm.line([W / 2 + 330, y0, W / 2 + 330, y0 + s * 300], fill=L, width=lw)
        dm.line([W / 2 - 330, y0 + s * 300, W / 2 + 330, y0 + s * 300], fill=L, width=lw)
        dm.line([W / 2 - 150, y0, W / 2 - 150, y0 + s * 110], fill=L, width=lw); dm.line([W / 2 + 150, y0, W / 2 + 150, y0 + s * 110], fill=L, width=lw)
        dm.line([W / 2 - 150, y0 + s * 110, W / 2 + 150, y0 + s * 110], fill=L, width=lw)
        dm.ellipse([W / 2 - 8, y0 + s * 210 - 8, W / 2 + 8, y0 + s * 210 + 8], fill=L)
        bb = [W / 2 - 170, y0 + s * 210 - 170, W / 2 + 170, y0 + s * 210 + 170]
        dm.arc(bb, 30 if top else 210, 150 if top else 330, fill=L, width=lw)
    im = im.convert("RGBA"); im.alpha_composite(m); im = im.convert("RGB")
    v = Image.new("L", (W, H), 0); dv = ImageDraw.Draw(v)
    dv.ellipse([-300, -200, W + 300, H + 200], fill=255); v = v.filter(ImageFilter.GaussianBlur(160))
    return Image.composite(im, Image.new("RGB", (W, H), (12, 34, 22)), v)
def bg_stripes():
    im = Image.new("RGB", (W, H), GREEN_A); d = ImageDraw.Draw(im)
    for x in range(0, W, 180):
        if (x // 180) % 2: d.rectangle([x, 0, x + 179, H], fill=GREEN_B)
    v = Image.new("L", (W, H), 0); dv = ImageDraw.Draw(v)
    dv.ellipse([-300, -200, W + 300, H + 200], fill=255); v = v.filter(ImageFilter.GaussianBlur(160))
    dark = Image.new("RGB", (W, H), (12, 34, 22)); return Image.composite(im, dark, v)
BG = bg()
# Harry 6 Dec: Facebook "zoomed in" after upload. It fills a tall phone (19.5:9) by cutting ~9% off each side, and its
# caption/buttons cover the bottom fifth and the right edge. So everything is drawn smaller inside a safe area:
# the content is SAFE (80%) of the frame, centred left-right, sitting high; the background runs on edge to edge.
SAFE = CFG.get("safe", 0.80); SX = int(W * (1 - SAFE) / 2); SY = CFG.get("safe_top", int(H * (1 - SAFE)))   # Harry 6 Dec: "everything needs to be lower"
FULL_BG = BG
BG = FULL_BG.crop((SX, SY, SX + int(W * SAFE), SY + int(H * SAFE))).resize((W, H), Image.LANCZOS)
def shot(T):
    f = frame(T).resize((int(W * SAFE), int(H * SAFE)), Image.LANCZOS)
    out = FULL_BG.copy(); out.paste(f, (SX, SY)); return out   # no fade at the bottom (Harry 6 Dec: "the blur at the bottom sucks")

def italic(text, font, fill, shadow=DARK, sw=6, shear=0.18):
    """Cream italic lettering with a dark offset shadow, like the Knowitball banner wordmark."""
    tw = int(ImageDraw.Draw(Image.new("L", (1, 1))).textlength(text, font=font)) + 60
    th = font.size + 40
    lay = Image.new("RGBA", (tw, th), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    d.text((24, 14), text, font=font, fill=shadow + (255,), stroke_width=sw, stroke_fill=shadow + (255,))
    d.text((16, 6), text, font=font, fill=fill + (255,), stroke_width=sw, stroke_fill=shadow + (255,))
    return lay.transform((tw + int(th * shear), th), Image.AFFINE, (1, shear, -th * shear, 0, 1, 0), Image.BICUBIC)

def paste_c(im, lay, cx, y):
    im.paste(lay, (int(cx - lay.width / 2), int(y)), lay)

# Harry 6 Dec: like the winners, ONE line of plain bold white title, smaller; badges get the room
TITLE = CFG.get("title", (CFG["title1"] + " " + CFG["title2"]).strip())
def _title_font():
    s = CFG.get("title_size", 60)
    while s > 30 and ImageDraw.Draw(Image.new("L", (1, 1))).textlength(TITLE, font=ANT(s)) > W - 90: s -= 2
    return ANT(s)
TITLE_F = _title_font()
# sizes taken from the reference frame (540x960) doubled: boxes 340x324 at y 236, tiles 340x110, rows 122 apart
COLS = [(CFG["a"]["short"] + " WINS", RED, 180, "A"), ("DRAWS", CREAM, 540, "="), (CFG["b"]["short"] + " WINS", SKY, 900, "B")]
TW, TH, ROW = 340, 110, 122
BOX_Y, BOX_H = 172, 372
LIST_TOP = BOX_Y + BOX_H + 24          # the gate: tiles count and vanish here
GATE = LIST_TOP + 6

# real badges (Harry 5 Dec, RUL-KIB-011), from club_logos -> our own Supabase storage, cached outside the repo
BADGE_FILES = {"A": WK + "/badges/a.png", "B": WK + "/badges/b.png"}
def _fetch_badges():   # from our own club-logos store (RUL-KIB-011), cached outside the repo
    os.makedirs(WK + "/badges", exist_ok=True)
    for k, t in (("A", CFG["a"]), ("B", CFG["b"])):
        if not os.path.exists(BADGE_FILES[k]):
            # Harry 6 Dec: our store's badges are 60 px and looked soft blown up; take ESPN's 500 px badge when the
            # config gives its team id ("espn"; same source as scripts/matchday), else fall back to our store
            if t.get("espn") and subprocess.run(["curl", "-sf", "-o", BADGE_FILES[k], f"https://a.espncdn.com/i/teamlogos/soccer/500/{t['espn']}.png"]).returncode == 0: continue
            subprocess.run(["curl", "-sf", "-o", BADGE_FILES[k], "https://cagkgfketucousksgtbk.supabase.co/storage/v1/object/public/tierlist-images/club-logos/" + t["logo"] + ".png"], check=True)
_fetch_badges()
_BADGES = {}
def badge(im, cx, cy, r, code):
    key = (code, r)
    if key not in _BADGES:
        b = Image.open(BADGE_FILES[code]).convert("RGBA"); s = int(r * 2 * 0.82)
        k = s / max(b.size); b = b.resize((max(1, int(b.width * k)), max(1, int(b.height * k))), Image.LANCZOS)
        lay = Image.new("RGBA", (2 * r + 2, 2 * r + 2), (0, 0, 0, 0)); dd = ImageDraw.Draw(lay)
        dd.ellipse([1, 1, 2 * r, 2 * r], fill=(255, 255, 255, 255), outline=(RED if code == "A" else SKY) + (255,), width=max(3, r // 9))
        lay.paste(b, (r + 1 - b.width // 2, r + 1 - b.height // 2), b); _BADGES[key] = lay
    lay = _BADGES[key]; im.paste(lay, (int(cx - r - 1), int(cy - r - 1)), lay)

def disc(d, cx, cy, r, col, txt):
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col, outline=CREAM, width=max(2, r // 10))
    f = ANT(int(r * 0.78)); w = d.textlength(txt, font=f)
    d.text((cx - w / 2, cy - r * 0.62), txt, font=f, fill=(255, 255, 255) if col != CREAM else DARK)

def tile(g):
    lay = Image.new("RGBA", (TW, TH), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    hl = g["tag"] == "BIGGEST WIN"
    edge = GOLD if hl else {"W": RED, "D": CREAM, "L": SKY}[g["res"]]
    d.rounded_rectangle([0, 0, TW - 1, TH - 1], radius=20, fill=(16, 48, 31, 240), outline=edge + (255,), width=4)
    yr = g["year"] + ("  " + g["tag"] if g["tag"] else ""); f = ANT(24 if not g["tag"] else 20); w = d.textlength(yr, font=f)
    d.text(((TW - w) / 2, 6), yr, font=f, fill=(255, 255, 255), stroke_width=2, stroke_fill=DARK)
    hc, ac = (RED, SKY) if g["uhome"] else (SKY, RED); hcode, acode = ("A", "B") if g["uhome"] else ("B", "A")
    badge(lay, 50, 70, 38, hcode); badge(lay, TW - 50, 70, 38, acode)
    s = g["score"].replace("-", "–"); fs = ANT(56); w = d.textlength(s, font=fs)
    d.text(((TW - w) / 2, 34), s, font=fs, fill=(255, 255, 255), stroke_width=3, stroke_fill=DARK)
    return lay
TILES = None

def crown(d, cx, y, k=1.0):
    P = [(-40, 34), (-40, 0), (-20, 18), (0, -8), (20, 18), (40, 0), (40, 34)]
    d.polygon([(cx + a * k, y + b * k) for a, b in P], fill=GOLD, outline=DARK)

def ease(u): u = min(max(u, 0), 1); return 1 - (1 - u) ** 3

def end_graphic(im, u, n):
    """Harry 6 Dec (from a reference he liked): the list clears, both badges big, the two win totals huge with
    WINS under them, draws small in the middle, a gold 'X LEAD BY N' pill. Pops in over 0.3 s, then the video ends."""
    u = max(0.0, min(1.0, u)); e = ease(u)
    panel = BG.crop((0, LIST_TOP, W, H)); panel.putalpha(int(255 * min(1, u * 1.6))); im.paste(panel, (0, LIST_TOP), panel)
    if u <= 0: return
    lay = Image.new("RGBA", (W, H - LIST_TOP), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    wl = "W" if n["W"] > n["L"] else "L" if n["L"] > n["W"] else None
    for kk, code, cx in (("W", "A", 260), ("L", "B", 820)):
        badge(lay, cx, 330, 150, code)
        if wl == kk: crown(d, cx, 108, 1.7)
        num = str(n[kk]); f = ANT(230); w = d.textlength(num, font=f)
        d.text((cx - w / 2, 500), num, font=f, fill=GOLD if wl == kk else (255, 255, 255), stroke_width=6, stroke_fill=DARK)
        f2 = ANT(64); w = d.textlength("WINS", font=f2); d.text((cx - w / 2, 800), "WINS", font=f2, fill=(255, 255, 255), stroke_width=4, stroke_fill=DARK)
    f = ANT(130); num = str(n["D"]); w = d.textlength(num, font=f); d.text((540 - w / 2, 590), num, font=f, fill=(255, 255, 255), stroke_width=5, stroke_fill=DARK)
    f2 = ANT(50); w = d.textlength("DRAWS", font=f2); d.text((540 - w / 2, 780), "DRAWS", font=f2, fill=(255, 255, 255), stroke_width=3, stroke_fill=DARK)
    m = n["W"] - n["L"]
    txt = f"{CFG['a']['short'] if m > 0 else CFG['b']['short']} LEAD BY {abs(m)}" if m else "DEAD LEVEL"
    fp = ANT(92); w = d.textlength(txt, font=fp); cy = 960
    d.rounded_rectangle([(W - w) / 2 - 56, cy, (W + w) / 2 + 56, cy + 150], radius=75, fill=GOLD, outline=DARK, width=6)
    d.text(((W - w) / 2, cy + 18), txt, font=fp, fill=DARK)
    sc = 0.7 + 0.3 * e + 0.06 * max(0.0, 1 - abs(u - 0.75) / 0.25) if u < 1 else 1.0     # a small overshoot as it lands
    sc *= 0.8   # Harry 6 Dec: everything sits lower in the frame now, so the graphic is tighter and starts just under the boxes
    lay = lay.resize((int(W * sc), int((H - LIST_TOP) * sc)), Image.LANCZOS)
    if u < 1: lay.putalpha(lay.getchannel("A").point(lambda v: int(v * min(1, u * 1.5))))
    yc = LIST_TOP + 20 + 0.8 * (1110 - 108) / 2                # where the middle of the graphic lands
    im.paste(lay, (int(W / 2 - lay.width / 2), int(yc - 609 * sc)), lay)

def frame(T):
    global TILES
    if TILES is None: TILES = [tile(g) for g in games]
    im = BG.copy(); d = ImageDraw.Draw(im)
    done = [g for g, tl in zip(games, land) if tl <= T]
    # the list: game i sits on row i of a belt that moves up at ROW/BEAT px a second; it reaches the gate at land[i]
    V = ROW / BEAT
    for i, (g, tl) in enumerate(zip(games, land)):
        y = GATE + (tl - T) * V
        if y > H or y < GATE - TH: continue
        lay = TILES[i]
        if y < GATE:                               # going through the gate: squeeze and fade into the box
            a = max(0.0, (y - (GATE - TH)) / TH); sc = 0.85 + 0.15 * a
            lay = lay.resize((int(TW * sc), int(TH * sc)), Image.LANCZOS); lay.putalpha(lay.getchannel("A").point(lambda v: int(v * a)))
        cx = {"W": 180, "D": 540, "L": 900}[g["res"]]
        im.paste(lay, (int(cx - lay.width / 2), int(y + (TH - lay.height) / 2)), lay)
    for tl, cx in FOLLOW_SLOTS:                    # the follow tile rides the same belt, in an empty column
        y = GATE + (tl - T) * V
        if y > H or y < GATE - TH: continue
        lay = FTILE
        if y < GATE:
            a = max(0.0, (y - (GATE - TH)) / TH); sc = 0.85 + 0.15 * a
            lay = lay.resize((int(TW * sc), int(TH * sc)), Image.LANCZOS); lay.putalpha(lay.getchannel("A").point(lambda v: int(v * a)))
        im.paste(lay, (int(cx - lay.width / 2), int(y + (TH - lay.height) / 2)), lay)
    # header on top of the list
    top = BG.crop((0, 0, W, LIST_TOP - 10)); im.paste(top, (0, 0))
    w = d.textlength(TITLE, font=TITLE_F); d.text(((W - w) / 2, 22), TITLE, font=TITLE_F, fill=(255, 255, 255), stroke_width=3, stroke_fill=DARK)
    n = {"W": 0, "D": 0, "L": 0}
    for g in done: n[g["res"]] += 1
    # Harry 6 Dec: "whoever is winning have a crown throughout" - the crown is only ever on a team (never draws), none when level
    lead = "W" if n["W"] > n["L"] else "L" if n["L"] > n["W"] else None
    for (lab, col, cx, code), kk in zip(COLS, "WDL"):
        x0 = cx - 170
        d.rounded_rectangle([x0, BOX_Y, x0 + 340, BOX_Y + BOX_H], radius=28, fill=(14, 40, 26), outline=(GOLD if lead == kk else (62, 112, 82)), width=7 if lead == kk else 3)
        if code == "=":
            for yy in (BOX_Y + 80, BOX_Y + 120): d.rounded_rectangle([cx - 46, yy, cx + 46, yy + 20], radius=6, fill=CREAM)
        else: badge(im, cx, BOX_Y + 104, 84, code)
        fl = ANT(30); w = d.textlength(lab, font=fl); d.text((cx - w / 2, BOX_Y + 196), lab, font=fl, fill=(255, 255, 255), stroke_width=2, stroke_fill=DARK)
        last_hit = max([tl for g, tl in zip(games, land) if g["res"] == kk and tl <= T], default=-9)
        bump = 1.0 + 0.16 * max(0.0, 1 - (T - last_hit) / 0.18)          # the number kicks as a result lands
        num = str(n[kk]); fn = ANT(int(108 * bump)); w = d.textlength(num, font=fn); d.text((cx - w / 2, BOX_Y + 224 - (bump - 1) * 52), num, font=fn, fill=(255, 255, 255), stroke_width=4, stroke_fill=DARK)
        if lead == kk: crown(d, cx, BOX_Y - 44)
    if T >= T_END_GAMES: end_graphic(im, (T - T_END_GAMES) / 0.3, n)
    for tl, cx in FOLLOW_SLOTS: kit.paste_at(im, FBUTTON, kit.button_scale(T, tl), cx, GATE - 20)
    kit.paste_popup(im, DISCORD, kit.popup_scale(T, T_DISCORD, kit.POP_HOLD + 0.4), 1180)
    return im

FTILE = kit.follow_tile(FA + "LuckiestGuy.ttf", TW, TH); FBUTTON = kit.follow_button(FA + "LuckiestGuy.ttf"); DISCORD = kit.discord_card(FA + "LuckiestGuy.ttf")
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

def main():
    import sys
    from multiprocessing import Pool
    shutil.rmtree(FR, ignore_errors=True); os.makedirs(FR)
    n = int(TOTAL * FPS)
    if "--still" in sys.argv:
        for T in map(float, sys.argv[sys.argv.index("--still") + 1:]): shot(T).save(f"{WK}/still_{T:05.1f}.jpg", quality=90)
        return
    with Pool(6) as p: p.map(save, range(n), chunksize=30)
    out = D + f"/knowitball-{CFG['id']}.mp4"
    wav = WK + "/sfx_mix.wav"; mix_sfx(wav)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", str(FPS), "-i", f"{FR}/f%05d.jpg", "-i", wav,
                    "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-crf", "16", "-preset", "slow", "-tune", "animation", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "160k", "-t", str(TOTAL), "-movflags", "+faststart", out], check=True)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-ss", str(T_END_GAMES + 1), "-i", out, "-frames:v", "1", D + "/cover.jpg"], check=True)
    print(out, "games end", round(T_END_GAMES, 1), "follow", T_FOLLOW, "discord", round(T_DISCORD, 1), "total", round(TOTAL, 1))

SFX_LOG = []
SFX_LOG = []
def mix_sfx(path):
    """Harry 6 Dec: drums that fit a beat, a slightly different hit per result. Results land exactly on the beat
    (one every BEAT seconds), so the hits ARE the rhythm:
      team A win -> snare      draw -> clap      team B win -> kick
      a soft closed hi-hat on every off-beat keeps the groove going between them
      gold tile (biggest win) -> crash + kick;  lead pill -> crash + kick + snare
      pop-ups -> a stamp-like snare roll in (two quick snares)"""
    import numpy as np, wave
    sr = kit.SR; out = np.zeros(int(TOTAL * sr) + 2 * sr, np.float32)
    def put(x, t, g):
        i = int(t * sr)
        if 0 <= i < len(out): out[i:i + len(x)] += x[:len(out) - i] * g
    K, S, C, HT, CR = kit.kick(), kit.snare(), kit.clap(), kit.hat(), kit.crash()
    for g, tl in zip(games, land):
        r = g["res"]
        put({"W": S, "D": C, "L": K}[r], tl, {"W": 0.75, "D": 0.6, "L": 0.95}[r]); SFX_LOG.append((tl, r, g["date"]))
        put(HT, tl + BEAT / 2, 0.22)
        if g["tag"] == "BIGGEST WIN": put(CR, tl, 0.45); put(K, tl, 0.7)
    # end graphic: a snare roll into it (the last beat), then the hit as it lands - crash, a low kick and a clap together
    for k in range(6): put(S, T_END_GAMES - 0.3 + k * 0.05, 0.25 + k * 0.07)
    put(CR, T_END_GAMES + 0.22, 0.85); put(kit.kick(0.8), T_END_GAMES + 0.22, 1.0); put(C, T_END_GAMES + 0.22, 0.7)
    CB = kit.cowbell()
    for tp in T_FOLLOW: put(CB, tp, 0.55); put(CB, tp + BEAT / 2, 0.35)   # follow: cowbell, two notes
    put(S, T_DISCORD, 0.5); put(S, T_DISCORD + 0.07, 0.6)
    out = kit.room(out)[:int(TOTAL * sr)]; out /= max(1e-6, np.abs(out).max()) / 0.89
    w = wave.open(path + ".raw.wav", "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out * 32767).astype(np.int16).tobytes()); w.close()
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", path + ".raw.wav", "-af", "loudnorm=I=-14:TP=-1.5", "-ar", "44100", "-ac", "2", path], check=True)

def save(i): shot(i / FPS).save(f"{FR}/f{i:05d}.jpg", quality=97)

if __name__ == "__main__":
    main()
