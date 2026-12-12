# Premier League round image: FIXTURES or RESULTS for one matchweek, one 1080x1350 still (4:5) in the photo-post look
# (house gradient, italic cream lettering, Knowitball corner mark; helpers come from build.py next to this file).
# Harry, 12 Dec 2026: "a general premier league fixtures / any premier league photo would be good and to prepare to
# have a results premier league image later".
#
#   Fixtures:  python3 docs/marketing/photo-posts/pl_round.py docs/marketing/photo-posts/examples/pl_fixtures_mw15.json
#   Results:   fill "score": [home, away] for each game in a results JSON, then run the same command:
#              python3 docs/marketing/photo-posts/pl_round.py docs/marketing/photo-posts/examples/pl_results_mw15.json
#   Results, fastest: let ESPN fill the scores of finished games, then CHECK them against a second source (BBC / Sky):
#              python3 docs/marketing/photo-posts/pl_round.py docs/marketing/photo-posts/examples/pl_results_mw15.json --espn
#   Output: .recordings/pl-images/<json name>.png (never in git). --out file.png to put it elsewhere.
#
# JSON: {"kind": "fixtures"|"results", "matchweek": 15, "season": "2026/27",
#        "games": [{"date": "2026-12-12", "time": "15:00", "home": "Fulham", "away": "Brentford", "score": [2, 1]}]}
# Team names: the short names in TEAMS below (the game's own short names: Spurs, Palace, Forest, Man United; CLAUDE.md gotcha 7). A game with no score in a results image shows "– –" (not played yet).
# Badges: ESPN's 500 px club badges (the same source the every-game videos and scripts/matchday use), cached in
# .recordings/pl-images/badges/.
import datetime, importlib.util, json, os, subprocess, sys
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(HERE + "/../../..")
_spec = importlib.util.spec_from_file_location("pp_build", HERE + "/build.py"); pp = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(pp)
OUT = REPO + "/.recordings/pl-images"
W, H = pp.W, pp.H; CREAM, GOLD, DARK, WHITE = pp.CREAM, pp.GOLD, pp.DARK, pp.WHITE
ANT, INT = pp.ANT, pp.INT

# short name on the image -> (ESPN team id, ESPN's full name for --espn matching)
TEAMS = {
    "Arsenal": (359, "Arsenal"), "Aston Villa": (362, "Aston Villa"), "Bournemouth": (349, "AFC Bournemouth"),
    "Brentford": (337, "Brentford"), "Brighton": (331, "Brighton & Hove Albion"), "Burnley": (379, "Burnley"),
    "Chelsea": (363, "Chelsea"), "Coventry": (388, "Coventry City"), "Palace": (384, "Crystal Palace"),
    "Everton": (368, "Everton"), "Fulham": (370, "Fulham"), "Hull": (306, "Hull City"), "Ipswich": (373, "Ipswich Town"),
    "Leeds": (357, "Leeds United"), "Leicester": (375, "Leicester City"), "Liverpool": (364, "Liverpool"),
    "Man City": (382, "Manchester City"), "Man United": (360, "Manchester United"), "Newcastle": (361, "Newcastle United"),
    "Forest": (393, "Nottingham Forest"), "Southampton": (376, "Southampton"), "Sunderland": (366, "Sunderland"),
    "Spurs": (367, "Tottenham Hotspur"), "West Ham": (371, "West Ham United"), "Wolves": (380, "Wolverhampton Wanderers"),
}

def badge(name, size):
    tid = TEAMS[name][0]; p = f"{OUT}/badges/{tid}.png"
    if not os.path.exists(p):
        os.makedirs(os.path.dirname(p), exist_ok=True)
        subprocess.run(["curl", "-sf", "-o", p, f"https://a.espncdn.com/i/teamlogos/soccer/500/{tid}.png"], check=True)
    b = Image.open(p).convert("RGBA"); b = b.crop(b.getbbox()); k = size / max(b.size)
    return b.resize((max(1, round(b.width * k)), max(1, round(b.height * k))), Image.LANCZOS)

def espn_fill(post):
    """Fill each game's score from ESPN's scoreboard (finished games only). A second source must still be checked."""
    days = sorted({g["date"] for g in post["games"]})
    for day in days:
        raw = subprocess.run(["curl", "-sf", f"https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard?dates={day.replace('-', '')}"], capture_output=True).stdout
        for e in json.loads(raw or b"{}").get("events", []):
            c = e["competitions"][0]
            if not c["status"]["type"].get("completed"): continue
            h = next(x for x in c["competitors"] if x["homeAway"] == "home"); a = next(x for x in c["competitors"] if x["homeAway"] == "away")
            for g in post["games"]:
                if TEAMS[g["home"]][1] == h["team"]["displayName"] and TEAMS[g["away"]][1] == a["team"]["displayName"]:
                    g["score"] = [int(h["score"]), int(a["score"])]
    return post

def day_label(d):
    return datetime.date.fromisoformat(d).strftime("%A %-d %B").upper()

def render(post):
    results = post["kind"] == "results"; games = sorted(post["games"], key=lambda g: (g["date"], g.get("time", "")))
    im = pp.bg_grad(); pp.stripes(im, alpha=5); pp.wordmark(im)
    d = ImageDraw.Draw(im)
    d.text((W - 48, 74), post.get("season", "").upper(), font=INT(26, "Bold"), fill=(214, 206, 186), anchor="rm")
    pp.paste(im, pp.italic("PREMIER LEAGUE", ANT(92), CREAM, sw=5), W / 2, 150, "mt")
    sub = f"MATCHWEEK {post['matchweek']} · {'RESULTS' if results else 'FIXTURES'}"
    f = INT(34, "ExtraBold"); tw = d.textlength(sub, font=f)
    d.rounded_rectangle([W / 2 - tw / 2 - 30, 282, W / 2 + tw / 2 + 30, 340], radius=29, fill=GOLD)
    d.text((W / 2, 311), sub, font=f, fill=DARK, anchor="mm")
    # rows grouped by day; sizes shrink a little if the round has many days
    days = []
    for g in games:
        if not days or days[-1][0] != g["date"]: days.append((g["date"], []))
        days[-1][1].append(g)
    top, bottom = 372, H - 70; head = 46
    row = min(86, (bottom - top - head * len(days)) / max(1, len(games)))
    y = top; X0, X1 = 48, W - 48
    for day, gs in days:
        d.text((X0 + 8, y + head / 2 + 2), day_label(day), font=INT(24, "ExtraBold"), fill=GOLD, anchor="lm"); y += head
        for g in gs:
            box = Image.new("RGBA", (X1 - X0, int(row - 8)), (0, 0, 0, 0))
            ImageDraw.Draw(box).rounded_rectangle([0, 0, box.width - 1, box.height - 1], radius=20, fill=(255, 255, 255, 24), outline=(255, 255, 255, 46), width=2)
            im.alpha_composite(box, (X0, int(y))); cy = y + (row - 8) / 2; bs = int(row * 0.58)
            for name, bx in ((g["home"], W / 2 - 132 - bs / 2), (g["away"], W / 2 + 132 + bs / 2)):   # badge on a cream disc
                r = bs * 0.66; ImageDraw.Draw(im).ellipse([bx - r, cy - r, bx + r, cy + r], fill=CREAM)
                b = badge(name, int(bs * 0.92)); im.alpha_composite(b, (int(bx - b.width / 2), int(cy - b.height / 2)))
            fn = INT(int(row * 0.36), "ExtraBold"); d = ImageDraw.Draw(im)
            d.text((W / 2 - 132 - bs - 26, cy), g["home"].upper(), font=fn, fill=WHITE, anchor="rm")
            d.text((W / 2 + 132 + bs + 26, cy), g["away"].upper(), font=fn, fill=WHITE, anchor="lm")
            if results:
                s = g.get("score"); txt = f"{s[0]} – {s[1]}" if s else "–  –"
                pill = CREAM if s else (14, 24, 40); ink = DARK if s else (150, 150, 170)
            else:
                txt = g.get("time", "TBC"); pill = (14, 24, 40, 230); ink = CREAM
            d.rounded_rectangle([W / 2 - 92, cy - row * 0.3, W / 2 + 92, cy + row * 0.3], radius=int(row * 0.3), fill=pill)
            d.text((W / 2, cy + 1), txt, font=ANT(int(row * 0.46)), fill=ink, anchor="mm")
            if results and s:   # a thin edge in gold on the winner's side
                if s[0] != s[1]:
                    x = X0 + 6 if s[0] > s[1] else X1 - 12
                    d.rounded_rectangle([x, y + 10, x + 6, y + row - 18], radius=3, fill=GOLD)
            y += row
    foot = post.get("footer", "UK times" if not results else "Full time")
    d.text((W / 2, H - 40), f"{foot}  ·  knowitball.co.uk", font=INT(24, "SemiBold"), fill=(214, 206, 186), anchor="mm")
    return im

if __name__ == "__main__":
    a = sys.argv[1:]
    if not a or not a[0].endswith(".json"): sys.exit("usage: pl_round.py <round>.json [--espn] [--out file.png]")
    post = json.load(open(a[0]))
    if "--espn" in a: post = espn_fill(post); print("scores from ESPN:", [(g["home"], g.get("score"), g["away"]) for g in post["games"]])
    out = a[a.index("--out") + 1] if "--out" in a else f"{OUT}/{os.path.splitext(os.path.basename(a[0]))[0]}.png"
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    render(post).convert("RGB").save(out, optimize=True); print(out)
