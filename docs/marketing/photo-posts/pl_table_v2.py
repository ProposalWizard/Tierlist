# Premier League table, in the same Premier-League-feel look as pl_round_v2.py (Harry, 12 Dec 2026: "get a premier
# league table standings ready"). One 1080x1350 still. Never typed by hand: ESPN's standings, checked line by line
# against a table worked out from football-data.co.uk's results (the run stops if any club differs).
#
#   python3 docs/marketing/photo-posts/pl_table_v2.py ["AFTER MATCHWEEK 14"] [--out file.png]
# Output: .recordings/pl-images/pl_table_v2.png (never in git).
import csv, importlib.util, io, json, os, subprocess, sys
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
_s = importlib.util.spec_from_file_location("v2", HERE + "/pl_round_v2.py"); v2 = importlib.util.module_from_spec(_s); _s.loader.exec_module(v2)
pr, pp = v2.pr, v2.pp; ANT, INT = pp.ANT, pp.INT; W, H = 1080, 1350
WHITE, DEEP, MAGENTA, CYAN, SOFT = v2.WHITE, v2.DEEP, v2.MAGENTA, v2.CYAN, v2.SOFT
SHORT = {full: short for short, (_, full) in pr.TEAMS.items()}          # ESPN full name -> our short name
FD = {"Man City": "Man City", "Man United": "Man United", "Nott'm Forest": "Forest", "Tottenham": "Spurs", "Crystal Palace": "Palace"}

def get(u): return subprocess.run(["curl", "-sL", "-A", "Mozilla/5.0", u], capture_output=True).stdout

def standings():
    e = json.loads(get("https://site.api.espn.com/apis/v2/sports/soccer/eng.1/standings"))["children"][0]["standings"]["entries"]
    rows = []
    for x in e:
        s = {t["name"]: t.get("value") for t in x["stats"]}
        rows.append({"team": SHORT[x["team"]["displayName"]], "P": int(s["gamesPlayed"]), "W": int(s["wins"]), "D": int(s["ties"]),
                     "L": int(s["losses"]), "F": int(s["pointsFor"]), "A": int(s["pointsAgainst"]), "Pts": int(s["points"])})
    rows.sort(key=lambda r: (-r["Pts"], -(r["F"] - r["A"]), -r["F"]))
    return rows

def check(rows):
    """Second source: football-data.co.uk results -> table. Stops on any difference."""
    t = {}
    for r in csv.DictReader(io.StringIO(get("https://www.football-data.co.uk/mmz4281/2627/E0.csv").decode("utf-8-sig"))):
        if not r.get("FTHG"): continue
        for tm, gf, ga in ((r["HomeTeam"], int(r["FTHG"]), int(r["FTAG"])), (r["AwayTeam"], int(r["FTAG"]), int(r["FTHG"]))):
            tm = FD.get(tm, tm); v = t.setdefault(tm, [0] * 7); w, d = gf > ga, gf == ga
            for i, add in enumerate((1, w, d, not w and not d, gf, ga, 3 * w + d)): v[i] += add
    bad = [r["team"] for r in rows if t.get(r["team"]) != [r[k] for k in ("P", "W", "D", "L", "F", "A", "Pts")]]
    if bad: sys.exit(f"ESPN and football-data.co.uk differ for: {bad} (a game may be finished on one and not the other; wait and re-run)")
    print("checked: all 20 clubs match football-data.co.uk")

def render(rows, sub):
    im = v2.background(); d = ImageDraw.Draw(im)
    pp.paste(im, pp.italic("PREMIER LEAGUE TABLE", ANT(86), WHITE, shadow=DEEP, sw=4), W / 2, 40, "mt")
    f = INT(28); tw = d.textlength(sub, font=f)
    d.rounded_rectangle([W / 2 - tw / 2 - 26, 166, W / 2 + tw / 2 + 26, 212], radius=23, fill=MAGENTA); d.text((W / 2, 189), sub, font=f, fill=WHITE, anchor="mm")
    X0, X1, top, rh = 36, W - 36, 262, 51
    cols = {"P": 640, "W": 700, "D": 760, "L": 820, "GD": 890}; PX = 985
    hf = INT(20)
    for k, x in cols.items(): d.text((x, top - 18), k, font=hf, fill=SOFT, anchor="mm")
    d.text((PX, top - 18), "PTS", font=hf, fill=SOFT, anchor="mm")
    for i, r in enumerate(rows):
        y = top + i * rh; cy = y + rh / 2 - 2
        lay = Image.new("RGBA", (X1 - X0, rh - 6), (0, 0, 0, 0))
        ImageDraw.Draw(lay).rounded_rectangle([0, 0, lay.width - 1, lay.height - 1], radius=12, fill=(26, 0, 34, 200) if i % 2 == 0 else (40, 6, 52, 200))
        im.alpha_composite(lay, (X0, int(y))); d = ImageDraw.Draw(im)
        zone = CYAN if i < 4 else (MAGENTA if i >= 17 else None)            # Champions League places / relegation
        if zone: d.rounded_rectangle([X0, y + 4, X0 + 7, y + rh - 10], radius=3, fill=zone)
        d.text((X0 + 40, cy), str(i + 1), font=ANT(30), fill=WHITE, anchor="mm")
        d.ellipse([X0 + 70, cy - 19, X0 + 108, cy + 19], fill=WHITE); b = pr.badge(r["team"], 30); im.alpha_composite(b, (int(X0 + 89 - b.width / 2), int(cy - b.height / 2)))
        d = ImageDraw.Draw(im); d.text((X0 + 124, cy), r["team"].upper(), font=INT(26), fill=WHITE, anchor="lm")
        gd = r["F"] - r["A"]
        for k, x in cols.items():
            v = r[k] if k != "GD" else (f"+{gd}" if gd > 0 else str(gd))
            d.text((x, cy), str(v), font=INT(25, "Bold"), fill=WHITE if k != "GD" else (SOFT if gd == 0 else WHITE), anchor="mm")
        d.rounded_rectangle([PX - 34, cy - 18, PX + 34, cy + 18], radius=9, fill=WHITE); d.text((PX, cy + 1), str(r["Pts"]), font=ANT(30), fill=DEEP, anchor="mm")
    ly = top + 20 * rh + 18; d = ImageDraw.Draw(im)
    d.rounded_rectangle([X0 + 4, ly - 8, X0 + 11, ly + 8], radius=3, fill=CYAN); d.text((X0 + 22, ly), "Champions League places", font=INT(20, "SemiBold"), fill=SOFT, anchor="lm")
    d.rounded_rectangle([X0 + 330, ly - 8, X0 + 337, ly + 8], radius=3, fill=MAGENTA); d.text((X0 + 348, ly), "Relegation", font=INT(20, "SemiBold"), fill=SOFT, anchor="lm")
    d.text((X1, ly), "KNOWITBALL", font=INT(22), fill=WHITE, anchor="rm")
    return im

if __name__ == "__main__":
    a = [x for x in sys.argv[1:]]
    sub = next((x for x in a if not x.startswith("--") and not x.endswith(".png")), None)
    rows = standings(); check(rows)
    if not sub: sub = f"AFTER {rows[0]['P']} GAMES  ·  2026/27"
    out = a[a.index("--out") + 1] if "--out" in a else pr.OUT + "/pl_table_v2.png"
    render(rows, sub).convert("RGB").save(out, optimize=True); print(out)
