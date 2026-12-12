# One big match, four statics (Harry, 12 Dec 2026: "todays statics fixtures and anything city chelsea related").
# Same Premier-League-feel look as pl_round_v2.py. 1080x1350 each.
#   matchday  - the game, both stars, kick-off time and ground
#   h2h       - the Premier League head-to-head (numbers from a checked data file, never typed from memory)
#   poll      - "who wins?" Facebook reaction vote (Like = home, Love = draw, Wow = away)
#   fulltime  - the final score; pass --score 2-1 (home-away) once the game is over, checked against two sources
#
#   python3 docs/marketing/photo-posts/match_statics.py docs/marketing/photo-posts/examples/city_chelsea_2026-12-12.json [matchday h2h poll] [--score 2-1]
# Output: .recordings/pl-images/<json name>_<kind>.png (never in git).
import importlib.util, json, os, sys
from PIL import Image, ImageDraw, ImageFilter
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(HERE + "/../../..")
_s = importlib.util.spec_from_file_location("v2", HERE + "/pl_round_v2.py"); v2 = importlib.util.module_from_spec(_s); _s.loader.exec_module(v2)
pr, pp = v2.pr, v2.pp; ANT, INT = pp.ANT, pp.INT; W, H = 1080, 1350
WHITE, DEEP, MAGENTA, CYAN, SOFT = v2.WHITE, v2.DEEP, v2.MAGENTA, v2.CYAN, v2.SOFT
GOLD = (255, 205, 60)


def split_bg(c1, c2):
    """Our PL-feel background, tinted with the home colour on the left and the away colour on the right."""
    im = v2.background()
    v2.glow(im, [-500, 100, 500, 1100], c1, 120, 200); v2.glow(im, [580, 100, 1580, 1100], c2, 120, 200)
    return im


def mark(im):
    d = ImageDraw.Draw(im); ic = Image.open(pp.ICON).convert("RGBA"); ic.thumbnail((60, 60)); im.alpha_composite(ic, (W - 40 - ic.width, 28))
    d.text((W - 40 - ic.width - 12, 58), "KNOWITBALL", font=INT(22, "ExtraBold"), fill=WHITE, anchor="rm")


def shade_band(im, y0, y1, a=210):
    band = Image.new("L", (W, H), 0); ImageDraw.Draw(band).rectangle([0, y0, W, y1], fill=a)
    im.paste(Image.new("RGBA", (W, H), DEEP + (255,)), (0, 0), band.filter(ImageFilter.GaussianBlur(70)))


def pill(d, text, cy, fill=MAGENTA, ink=WHITE, size=30):
    f = INT(size, "ExtraBold"); tw = d.textlength(text, font=f)
    d.rounded_rectangle([W / 2 - tw / 2 - 28, cy - 26, W / 2 + tw / 2 + 28, cy + 26], radius=26, fill=fill)
    d.text((W / 2, cy), text, font=f, fill=ink, anchor="mm")


def badge_disc(im, name, cx, cy, r):
    ImageDraw.Draw(im).ellipse([cx - r, cy - r, cx + r, cy + r], fill=WHITE)
    b = pr.badge(name, int(r * 1.5)); im.alpha_composite(b, (int(cx - b.width / 2), int(cy - b.height / 2)))


def players(im, m, height=700, top=40):
    v2.player(im, m["home_player"], "left", top=top, height=height); v2.player(im, m["away_player"], "right", top=top, height=height)


def matchday(m):
    im = split_bg(tuple(m["home_colour"]), tuple(m["away_colour"])); players(im, m, 760, 30)
    shade_band(im, 700, 1350, 235); d = ImageDraw.Draw(im); mark(im)
    pill(d, "MATCHDAY  ·  PREMIER LEAGUE", 760)
    badge_disc(im, m["home"], 250, 920, 96); badge_disc(im, m["away"], W - 250, 920, 96)
    d = ImageDraw.Draw(im); d.text((W / 2, 922), "V", font=ANT(110), fill=WHITE, anchor="mm")
    pp.paste(im, pp.fit_italic(f"{m['home'].upper()}  v  {m['away'].upper()}", 96, WHITE, W - 100, shadow=DEEP, sw=4), W / 2, 1050, "mt")
    d = ImageDraw.Draw(im)
    d.text((W / 2, 1205), m["kickoff_line"], font=ANT(64), fill=CYAN, anchor="mm")
    d.text((W / 2, 1268), m["venue"].upper(), font=INT(28, "ExtraBold"), fill=SOFT, anchor="mm")
    return im


def h2h(m):
    t = json.load(open(REPO + "/" + m["h2h_file"]))
    hw, dr, aw = t["home_wins"], t["draws"], t["away_wins"]; n = hw + dr + aw
    im = split_bg(tuple(m["home_colour"]), tuple(m["away_colour"])); players(im, m, 640, 30)
    shade_band(im, 520, 1350, 240); d = ImageDraw.Draw(im); mark(im)
    pp.paste(im, pp.fit_italic(t["headline"], 96, WHITE, W - 90, shadow=DEEP, sw=4), W / 2, 470, "mt")
    pill(d, f"EVERY PREMIER LEAGUE GAME  ·  {n} PLAYED", 640)
    # three big numbers with badges
    cols = ((m["home"], hw, "WINS", 200, tuple(m["home_colour"])), (None, dr, "DRAWS", W / 2, (170, 170, 190)), (m["away"], aw, "WINS", W - 200, tuple(m["away_colour"])))
    for name, val, lab, cx, col in cols:
        if name: badge_disc(im, name, cx, 760, 52)
        else: ImageDraw.Draw(im).ellipse([cx - 52, 708, cx + 52, 812], outline=WHITE, width=4); ImageDraw.Draw(im).text((cx, 760), "=", font=ANT(70), fill=WHITE, anchor="mm")
        d = ImageDraw.Draw(im); d.text((cx, 900), str(val), font=ANT(170), fill=WHITE, anchor="mm")
        d.text((cx, 1000), lab, font=INT(30, "ExtraBold"), fill=SOFT, anchor="mm")
    # the share bar
    x0, x1, y = 60, W - 60, 1050; tot = x1 - x0; a = x0 + tot * hw / n; b = a + tot * dr / n
    d.rounded_rectangle([x0, y, x1, y + 34], radius=17, fill=(170, 170, 190))
    d.rounded_rectangle([x0, y, a, y + 34], radius=17, fill=tuple(m["home_colour"])); d.rectangle([a - 17, y, a, y + 34], fill=tuple(m["home_colour"]))
    d.rounded_rectangle([b, y, x1, y + 34], radius=17, fill=tuple(m["away_colour"])); d.rectangle([b, y, b + 17, y + 34], fill=tuple(m["away_colour"]))
    for i, line in enumerate(t["facts"]):   # the last fact is the twist: bigger, in cyan
        last = i == len(t["facts"]) - 1
        d.text((W / 2, 1130 + i * 52), line, font=INT(38 if last else 30, "ExtraBold" if last else "Bold"), fill=CYAN if last else SOFT, anchor="mm")
    d.text((W / 2, 1290), m["cta"], font=ANT(46), fill=GOLD, anchor="mm")
    return im


def poll(m):
    im = split_bg(tuple(m["home_colour"]), tuple(m["away_colour"])); players(im, m, 700, 30)
    shade_band(im, 640, 1350, 235); d = ImageDraw.Draw(im); mark(im)
    pp.paste(im, pp.fit_italic("WHO WINS TODAY?", 120, WHITE, W - 90, shadow=DEEP, sw=4), W / 2, 600, "mt")
    pill(d, f"{m['home'].upper()} v {m['away'].upper()}  ·  {m['kickoff_line']}", 800)
    # Harry, 12 Dec 2026: "change the heart and shock face to comment and share" -> Like = home, Comment = draw, Share = away
    opts = ((pp.emoji_img("👍", 96), m["home"], m["home"].upper(), "LIKE"), (pp.emoji_img("💬", 96), None, "DRAW", "COMMENT"),
            (pp.emoji_img("↪️", 96), m["away"], m["away"].upper(), "SHARE"))
    for i, (em, club, lab, act) in enumerate(opts):
        cx = 190 + i * 350; cy = 1010
        lay = Image.new("RGBA", (300, 330), (0, 0, 0, 0)); ImageDraw.Draw(lay).rounded_rectangle([0, 0, 299, 329], radius=28, fill=(26, 0, 34, 220), outline=(255, 255, 255, 70), width=2)
        im.alpha_composite(lay, (int(cx - 150), cy - 140))
        im.alpha_composite(em, (int(cx - em.width / 2), cy - 128))
        ImageDraw.Draw(im).text((cx, cy - 6), act, font=INT(24, "ExtraBold"), fill=CYAN, anchor="mm")
        if club: badge_disc(im, club, cx, cy + 70, 46)
        else: ImageDraw.Draw(im).text((cx, cy + 70), "=", font=ANT(80), fill=WHITE, anchor="mm")
        f = INT(30, "ExtraBold"); dd = ImageDraw.Draw(im)
        while dd.textlength(lab, font=f) > 270: f = INT(f.size - 2, "ExtraBold")
        dd.text((cx, cy + 152), lab, font=f, fill=WHITE, anchor="mm")
    ImageDraw.Draw(im).text((W / 2, 1272), "Like, comment or share to vote", font=INT(32, "Bold"), fill=SOFT, anchor="mm")
    return im


def fulltime(m, score):
    hs, as_ = score
    im = split_bg(tuple(m["home_colour"]), tuple(m["away_colour"])); players(im, m, 760, 30)
    shade_band(im, 700, 1350, 235); d = ImageDraw.Draw(im); mark(im)
    pill(d, "FULL TIME  ·  PREMIER LEAGUE", 760)
    badge_disc(im, m["home"], 190, 940, 100); badge_disc(im, m["away"], W - 190, 940, 100)
    d = ImageDraw.Draw(im)
    for i, (sx, v) in enumerate(((W / 2 - 110, hs), (W / 2 + 110, as_))):
        d.rounded_rectangle([sx - 90, 840, sx + 90, 1040], radius=24, fill=WHITE)
        d.text((sx, 944), str(v), font=ANT(170), fill=DEEP, anchor="mm")
    pp.paste(im, pp.fit_italic(f"{m['home'].upper()}  {hs}–{as_}  {m['away'].upper()}", 86, WHITE, W - 100, shadow=DEEP, sw=4), W / 2, 1090, "mt")
    d = ImageDraw.Draw(im); d.text((W / 2, 1262), m.get("fulltime_line", "Rate the performance 1-10 👇").replace(" 👇", ""), font=INT(32, "Bold"), fill=SOFT, anchor="mm")
    return im


if __name__ == "__main__":
    a = sys.argv[1:]; m = json.load(open(a[0])); name = os.path.splitext(os.path.basename(a[0]))[0]
    score = tuple(int(x) for x in a[a.index("--score") + 1].split("-")) if "--score" in a else None
    kinds = [k for k in a[1:] if k in ("matchday", "h2h", "poll", "fulltime")] or ["matchday", "h2h", "poll"] + (["fulltime"] if score else [])
    for k in kinds:
        im = fulltime(m, score) if k == "fulltime" else globals()[k](m)
        out = f"{pr.OUT}/{name}_{k}.png"; im.convert("RGB").save(out, optimize=True); print(out)
