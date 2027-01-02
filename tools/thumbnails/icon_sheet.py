"""One sheet for a game's icons: each option big, then at 60 px among real store icons.  python icon_sheet.py OUT.png REAL_ICONS_FOLDER a.png b.png ..."""
import sys, os, random
from PIL import Image, ImageDraw
out, real, ops = sys.argv[1], sys.argv[2], sys.argv[3:]; B, n = 420, 60
def rnd(im, s, k=.2237): im = im.convert("RGB").resize((s, s), Image.LANCZOS); m = Image.new("L", (s * 4, s * 4), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, s * 4 - 1, s * 4 - 1), s * 4 * k, 255); im.putalpha(m.resize((s, s), Image.LANCZOS)); return im
foot = ["head-ball-2", "mini-football", "football-strike", "top-eleven", "soccer-superstar", "dream-league-soccer", "ea-sports-fc-mobile", "efootball", "score-hero", "new-star-soccer", "penalty-kick-online", "football-clash"]; other = ["angry-birds-2", "cut-the-rope", "crossy-road", "what-the-golf", "subway-surfers", "brawl-stars", "hay-day", "duolingo", "clash-royale", "royal-match", "toon-blast", "coin-master", "8-ball-pool", "golf-clash", "chess-play-learn", "balatro", "survivor-io", "candy-crush-saga"]
W = max(len(ops) * (B + 24) + 24, 24 + 10 * 76); S = Image.new("RGB", (W, B + 48 + len(ops) * 2 * 76 + 160), (250, 250, 252)); rows = []
for i, p in enumerate(ops): im = rnd(Image.open(p), B); S.paste(im, (24 + i * (B + 24), 24), im)
random.seed(4); y = B + 60
for i, p in enumerate(ops):
    f, o = random.sample(foot, 9), random.sample(other, 9); f.insert(3 + i, None); o.insert(6 - i, None)
    for row in (f, o):
        for j, q in enumerate(row): im = rnd(Image.open(p if q is None else f"{real}/{q}.png"), n); S.paste(im, (24 + j * 76, y), im)
        y += 76
    y += 10
g = S.crop((0, B + 60, 24 + 10 * 76, y)).convert("L").convert("RGB"); k = min(1, (W - 24 - 10 * 76 - 24) / g.width) if W > 1200 else 0
if k > .5: g = g.resize((int(g.width * k), int(g.height * k)), Image.LANCZOS); S.paste(g, (24 + 10 * 76 + 24, B + 60))
S.crop((0, 0, W, y + 10)).save(out)
