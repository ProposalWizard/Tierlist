# Premier League table, in the same Premier-League-feel look as pl_round_v2.py (Harry, 12 Dec 2026: "get a premier
# league table standings ready"). One 1080x1350 still. Never typed by hand: ESPN's standings, checked line by line
# against a table worked out from football-data.co.uk's results (the run stops if any club differs).
#
#   python3 docs/marketing/photo-posts/pl_table_v2.py ["AFTER MATCHWEEK 14"] [--split] [--out file.png]
#   --split: two columns of 10 with Haaland and Palmer at the top (like the Champions League table)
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

PREV = {}    # position before this round's new results (from check())
EXTRA = []   # results football-data.co.uk has not added yet, each checked by hand on a second source (--extra)
GAME = []    # --game "Hull 2-0 Spurs": the one game this table is about; arrows then compare with the table just before it
HILITE = []  # --highlight "Hull,Spurs": clubs whose row gets a yellow outline
def check(rows):
    """Second source: football-data.co.uk results (+ --extra results checked on BBC) -> table. Stops on any difference."""
    t = {}
    for hm, hg, ag, aw in EXTRA:
        for tm, gf, ga in ((hm, hg, ag), (aw, ag, hg)):
            v = t.setdefault(tm, [0] * 7); w, d_ = gf > ga, gf == ga
            for i, add in enumerate((1, w, d_, not w and not d_, gf, ga, 3 * w + d_)): v[i] += add
    for r in csv.DictReader(io.StringIO(get("https://www.football-data.co.uk/mmz4281/2627/E0.csv").decode("utf-8-sig"))):
        if not r.get("FTHG"): continue
        for tm, gf, ga in ((r["HomeTeam"], int(r["FTHG"]), int(r["FTAG"])), (r["AwayTeam"], int(r["FTAG"]), int(r["FTHG"]))):
            tm = FD.get(tm, tm); v = t.setdefault(tm, [0] * 7); w, d = gf > ga, gf == ga
            for i, add in enumerate((1, w, d, not w and not d, gf, ga, 3 * w + d)): v[i] += add
    global PREV
    base = {k: v[:] for k, v in t.items()}
    for hm, hg, ag, aw in (GAME or EXTRA):             # take the extra results back out: the table before them (or before --game only)
        for tm, gf, ga in ((hm, hg, ag), (aw, ag, hg)):
            w, d_ = gf > ga, gf == ga
            for i, add in enumerate((1, w, d_, not w and not d_, gf, ga, 3 * w + d_)): base[tm][i] -= add
    order = sorted(base, key=lambda k: (-base[k][6], -(base[k][4] - base[k][5]), -base[k][4]))   # PL order: points, GD, goals
    PREV = {k: i + 1 for i, k in enumerate(order)}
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

def arrow(d, cx, cy, move, s=11):
    """Green up / red down for places gained or lost since the round started, grey dash for no change."""
    if move > 0: d.polygon([(cx - s, cy + s * 0.6), (cx + s, cy + s * 0.6), (cx, cy - s * 0.8)], fill=(40, 220, 120))
    elif move < 0: d.polygon([(cx - s, cy - s * 0.6), (cx + s, cy - s * 0.6), (cx, cy + s * 0.8)], fill=(255, 70, 90))
    else: d.rounded_rectangle([cx - s * 0.7, cy - 2, cx + s * 0.7, cy + 2], radius=2, fill=(170, 160, 185))

def render_split(rows, sub, players):
    """Two columns of 10, like the Champions League table (Harry, 12 Dec 2026: "split it across the screen like for the
    ucl ... Have the players be Haaland and Palmer"). Players at the top, the table below."""
    im = v2.background()
    for pl in players: v2.player(im, pl["cut"], pl["side"], top=pl.get("top", 20), height=pl.get("height", 560), crop=pl.get("crop"), cx=pl.get("cx"), fadefrac=pl.get("fadefrac", 0.38))
    band = Image.new("L", (W, H), 0); ImageDraw.Draw(band).rectangle([0, 360, W, 560], fill=215)
    from PIL import ImageFilter
    im.paste(Image.new("RGBA", (W, H), DEEP + (255,)), (0, 0), band.filter(ImageFilter.GaussianBlur(50)))
    d = ImageDraw.Draw(im)
    pp.paste(im, pp.italic("PREMIER LEAGUE TABLE", ANT(86), WHITE, shadow=DEEP, sw=4), W / 2, 360, "mt")
    f = INT(28); tw = d.textlength(sub, font=f)
    d.rounded_rectangle([W / 2 - tw / 2 - 26, 486, W / 2 + tw / 2 + 26, 532], radius=23, fill=MAGENTA); d.text((W / 2, 509), sub, font=f, fill=WHITE, anchor="mm")
    top, rh, gap = 584, 70, 16; cw = (W - 72 - gap) / 2
    for c in range(2):
        x0 = 36 + c * (cw + gap); x1 = x0 + cw
        d.text((x1 - 136, top - 16), "GD", font=INT(19), fill=SOFT, anchor="mm"); d.text((x1 - 46, top - 16), "PTS", font=INT(19), fill=SOFT, anchor="mm")
        for k, r in enumerate(rows[c * 10:(c + 1) * 10]):
            i = c * 10 + k; y = top + k * rh; cy = y + rh / 2 - 3
            lay = Image.new("RGBA", (int(cw), rh - 8), (0, 0, 0, 0))
            ImageDraw.Draw(lay).rounded_rectangle([0, 0, lay.width - 1, lay.height - 1], radius=14, fill=(26, 0, 34, 215) if k % 2 == 0 else (40, 6, 52, 215))
            im.alpha_composite(lay, (int(x0), int(y))); d = ImageDraw.Draw(im)
            zone = CYAN if i < 4 else (MAGENTA if i >= 17 else None)
            if r["team"] in HILITE: d.rounded_rectangle([x0, y, x0 + cw - 1, y + rh - 9], radius=14, outline=(255, 212, 0), width=4)
            if zone: d.rounded_rectangle([x0, y + 5, x0 + 7, y + rh - 13], radius=3, fill=zone)
            d.text((x0 + 32, cy), str(i + 1), font=ANT(34), fill=WHITE, anchor="mm")
            arrow(d, x0 + 64, cy, PREV.get(r["team"], i + 1) - (i + 1)) if PREV else None
            d.ellipse([x0 + 82, cy - 23, x0 + 128, cy + 23], fill=WHITE); b = pr.badge(r["team"], 36); im.alpha_composite(b, (int(x0 + 105 - b.width / 2), int(cy - b.height / 2)))
            d = ImageDraw.Draw(im); nm = r["team"].upper(); nf = INT(26)
            while d.textlength(nm, font=nf) > cw - 142 - 190 and nf.size > 18: nf = INT(nf.size - 1)
            d.text((x0 + 142, cy), nm, font=nf, fill=WHITE, anchor="lm")
            gd = r["F"] - r["A"]; d.text((x1 - 136, cy), f"+{gd}" if gd > 0 else str(gd), font=INT(25, "Bold"), fill=WHITE, anchor="mm")
            d.rounded_rectangle([x1 - 84, cy - 22, x1 - 8, cy + 22], radius=10, fill=WHITE); d.text((x1 - 46, cy + 1), str(r["Pts"]), font=ANT(34), fill=DEEP, anchor="mm")
    ly = top + 10 * rh + 22; X0, X1 = 36, W - 36
    d.rounded_rectangle([X0 + 4, ly - 8, X0 + 11, ly + 8], radius=3, fill=CYAN); d.text((X0 + 22, ly), "Champions League places", font=INT(20, "SemiBold"), fill=SOFT, anchor="lm")
    d.rounded_rectangle([X0 + 330, ly - 8, X0 + 337, ly + 8], radius=3, fill=MAGENTA); d.text((X0 + 348, ly), "Relegation", font=INT(20, "SemiBold"), fill=SOFT, anchor="lm")
    d.text((X1, ly), "KNOWITBALL", font=INT(22), fill=WHITE, anchor="rm")
    return im

PCFG = {   # per cut-out settings (crop in cut-out pixels, top, height, cx) for the Hull v Spurs players (14 Dec 2026, v2)
    ".recordings/pl-images/cut/xavi_annoyed.png": {"crop": [60, 90, 780, 990], "top": 0, "height": 540, "cx": 290, "fadefrac": 0.3},
    ".recordings/pl-images/cut/kudus_annoyed.png": {"top": 0, "height": 540, "cx": 290, "fadefrac": 0.3},   # v3 (Harry: Simons did not play; Kudus did)
    ".recordings/pl-images/cut/bruno_distraught2.png": {"crop": [90, 10, 640, 470], "top": 12, "height": 360, "cx": 800, "fadefrac": 0.15}}
PLAYERS = [{"cut": ".recordings/pl-images/cut/haaland_a.png", "side": "left"}, {"cut": ".recordings/pl-images/cut/palmer_a.png", "side": "right"}]

if __name__ == "__main__":
    a = [x for x in sys.argv[1:]]
    if "--extra" in a:   # e.g. --extra "Fulham 0-2 Brentford;Ipswich 0-3 Newcastle"  (football-data names)
        import re
        for g in a[a.index("--extra") + 1].split(";"):
            m = re.match(r"\s*(.+?) (\d+)-(\d+) (.+?)\s*$", g); EXTRA.append((m.group(1), int(m.group(2)), int(m.group(3)), m.group(4)))
        a = [x for i, x in enumerate(a) if not (x == "--extra" or (i > 0 and a[i - 1] == "--extra"))]
    live = []
    if "--players" in a:   # --players "cutA.png,cutB.png" (left, right); each cut-out is a path under the repo
        PLAYERS[:] = [{"cut": c, "side": sd, **PCFG.get(c, {})} for c, sd in zip(a[a.index("--players") + 1].split(","), ("left", "right"))]
        a = [x for i, x in enumerate(a) if not (x == "--players" or (i > 0 and a[i - 1] == "--players"))]
    if "--highlight" in a:
        HILITE.extend(a[a.index("--highlight") + 1].split(","))
        a = [x for i, x in enumerate(a) if not (x == "--highlight" or (i > 0 and a[i - 1] == "--highlight"))]
    if "--game" in a:      # the game being played / just finished; --final = ESPN already counts it (do not add it again)
        import re
        for g in a[a.index("--game") + 1].split(";"):
            m = re.match(r"\s*(.+?) (\d+)-(\d+) (.+?)\s*$", g); GAME.append((m.group(1), int(m.group(2)), int(m.group(3)), m.group(4)))
        a = [x for i, x in enumerate(a) if not (x == "--game" or (i > 0 and a[i - 1] == "--game"))]
        if "--final" not in a: live = list(GAME)
    if "--live" in a:    # a game still being played, counted as it stands (both sources' live score checked by hand)
        import re
        for g in a[a.index("--live") + 1].split(";"):
            m = re.match(r"\s*(.+?) (\d+)-(\d+) (.+?)\s*$", g); live.append((m.group(1), int(m.group(2)), int(m.group(3)), m.group(4)))
        a = [x for i, x in enumerate(a) if not (x == "--live" or (i > 0 and a[i - 1] == "--live"))]
    sub = next((x for x in a if not x.startswith("--") and not x.endswith(".png")), None)   # after --extra/--live are taken out
    rows = standings()
    for hm, hg, ag, aw in live:          # add the live game to ESPN's table too (ESPN only counts finished games)
        for tm, gf, ga in ((hm, hg, ag), (aw, ag, hg)):
            r = next(x for x in rows if x["team"] == tm); w, d_ = gf > ga, gf == ga
            r["P"] += 1; r["W"] += w; r["D"] += d_; r["L"] += (not w and not d_); r["F"] += gf; r["A"] += ga; r["Pts"] += 3 * w + d_
    rows.sort(key=lambda r: (-r["Pts"], -(r["F"] - r["A"]), -r["F"])); EXTRA.extend(live)
    if GAME and "--final" in a: EXTRA.extend(GAME)
    if "--nocheck" not in a: check(rows)   # --nocheck: ESPN already final and cross-checked earlier the same night
    if not sub: sub = f"AFTER {rows[0]['P']} GAMES  ·  2026/27"
    out = a[a.index("--out") + 1] if "--out" in a else pr.OUT + "/pl_table_v2.png"
    if "--split" in a:
        out = out.replace(".png", "_split.png"); render_split(rows, sub, PLAYERS).convert("RGB").save(out, optimize=True)
    else: render(rows, sub).convert("RGB").save(out, optimize=True)
    print(out)
