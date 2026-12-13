"""Standings + fixtures templates, and the last-meetings card, in the high-contrast competition look (Harry 8 Dec:
"a current standings/fixtures template in this style for premier league and champions league", "redo the city vs
barca last meetings in this style", "contrasting colours is super important").

Two steps, so a fact is never typed by hand:
    python3 tables.py fetch pl-table ucl-table                       # live standings from ESPN -> inputs/live/*.json
    python3 tables.py fetch pl-fixtures 20261212 20261213 20261214   # one or more match days (UK dates)
    python3 tables.py fetch ucl-fixtures 20261208 20261209
    python3 tables.py render pl-table ucl-table pl-fixtures ucl-fixtures last-time
Output: .recordings/statics/v2/t-<name>-4x5.png and -1x1.png. Badges are ESPN's public logo images, cached in
.recordings/statics/badges-espn/ (never in git).

Contrast rules used everywhere here: near-solid dark panels (nothing busy shows through), white type on them,
the one number that matters (points / score) on a solid white plate in dark type, every badge on a white disc so
dark crests still read, and one bright accent per competition (UCL ice-cyan, PL green).
"""
import sys, os, json, subprocess, datetime
from PIL import Image, ImageDraw, ImageFilter, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import kit2 as K

REC = K.REC; OUT = K.OUT; W = K.W
LIVE = HERE + "/inputs/live/"; BAD = REC + "statics/badges-espn/"
COMP = {"pl": "eng.1", "ucl": "uefa.champions"}
WHITE = (255, 255, 255)
NAMES = {"Man Utd": "Man United", "C Palace": "Crystal Palace", "Nottm Forest": "Nott'm Forest", "S Bratislava": "Slovan", "Slavia Prague": "Slavia Praha",
         "Fenerbahce": "Fenerbahçe", "Bodo/Glimt": "Bodø/Glimt"}
def fullname(n): return NAMES.get(n, n)

THEME = {
    "ucl": dict(name="CHAMPIONS LEAGUE", accent=(0, 214, 255), soft=(150, 200, 255), panel=(3, 7, 34), ink=(4, 10, 48),
                zones=[(1, 8, (0, 214, 255), "Round of 16"), (9, 24, (150, 200, 255), "Knockout play-offs"), (25, 36, (110, 118, 140), "Out")]),
    "pl": dict(name="PREMIER LEAGUE", accent=(0, 255, 133), soft=(200, 170, 255), panel=(18, 2, 24), ink=(40, 0, 46),
               zones=[(1, 4, (0, 255, 133), "Champions League"), (18, 20, (255, 60, 110), "Relegation")]),
}


# ------------------------------------------------------------------ fetch (ESPN public site API)
def get(url):
    return json.loads(subprocess.run(["curl", "-s", "--compressed", url], capture_output=True, check=True).stdout)


def badge_file(tid):
    os.makedirs(BAD, exist_ok=True); p = f"{BAD}{tid}.png"
    if not os.path.exists(p):
        subprocess.run(["curl", "-s", "-o", p, f"https://a.espncdn.com/i/teamlogos/soccer/500/{tid}.png"], check=True)
    return p


def fetch_table(comp):
    url = f"https://site.api.espn.com/apis/v2/sports/soccer/{COMP[comp]}/standings"; d = get(url)
    rows = []
    for e in d["children"][0]["standings"]["entries"]:
        st = {s["name"]: s.get("displayValue") for s in e["stats"]}; t = e["team"]
        rows.append(dict(pos=int(st["rank"]), id=t["id"], name=t.get("shortDisplayName") or t["displayName"], abbr=t.get("abbreviation", ""),
                         p=int(st["gamesPlayed"]), w=int(st["wins"]), d=int(st["ties"]), l=int(st["losses"]), gd=st["pointDifferential"], pts=int(st["points"]),
                         gf=int(st.get("pointsFor") or 0), ga=int(st.get("pointsAgainst") or 0)))
        badge_file(t["id"])
    rows.sort(key=lambda r: r["pos"])
    return dict(comp=comp, kind="table", rows=rows, source=url, fetched=datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC"))


def fetch_fixtures(comp, days):
    ms = []; urls = []
    for dt in days:
        url = f"https://site.api.espn.com/apis/site/v2/sports/soccer/{COMP[comp]}/scoreboard?dates={dt}"; urls.append(url)
        for e in get(url).get("events", []):
            c = e["competitions"][0]; h = [x for x in c["competitors"] if x["homeAway"] == "home"][0]; a = [x for x in c["competitors"] if x["homeAway"] == "away"][0]
            done = c["status"]["type"]["completed"]
            ms.append(dict(utc=e["date"], home=dict(id=h["team"]["id"], name=h["team"]["shortDisplayName"]), away=dict(id=a["team"]["id"], name=a["team"]["shortDisplayName"]),
                           score=f'{h["score"]}-{a["score"]}' if done else None))
            badge_file(h["team"]["id"]); badge_file(a["team"]["id"])
    ms.sort(key=lambda m: m["utc"])
    return dict(comp=comp, kind="fixtures", matches=ms, source=urls, fetched=datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d %H:%M UTC"))


# ------------------------------------------------------------------ drawing helpers
def M(n, w="ExtraBold"): return K.M(n, w)


def pl_backdrop(w, h):
    """Premier League look: deep purple into near-black, with the league's bold diagonal bands (green, cyan, pink) faint."""
    import numpy as np
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.sqrt(((xx - w * 0.5) / (w * 0.8)) ** 2 + ((yy - h * 0.25) / (h * 0.7)) ** 2); u = np.clip(r, 0, 1)[..., None] ** 1.2
    col = np.array((70, 0, 80), np.float32) * (1 - u) + np.array((12, 0, 16), np.float32) * u
    im = Image.fromarray(col.clip(0, 255).astype("uint8"), "RGB").convert("RGBA")
    o = Image.new("RGBA", (w, h)); od = ImageDraw.Draw(o)
    for x0, wd, c, al in ((-420, 150, (0, 255, 133), 70), (-200, 60, (4, 245, 255), 60), (640, 120, (233, 0, 82), 60), (860, 50, (0, 255, 133), 55)):
        od.polygon([(x0, h), (x0 + wd, h), (x0 + wd + 900, 0), (x0 + 900, 0)], fill=c + (al,))
    im.alpha_composite(o.filter(ImageFilter.GaussianBlur(6)))
    return K.grain(K.vignette(im, 120), 5).convert("RGBA")


def league_logo(comp, h):
    if comp == "ucl":
        lg = K.starball()
    else:
        p = BAD + "league-23.png"
        if not os.path.exists(p): subprocess.run(["curl", "-s", "-o", p, "https://a.espncdn.com/i/leaguelogos/soccer/500/23.png"], check=True)
        lg = Image.open(p).convert("RGBA"); lg = lg.crop(lg.getbbox())
    lg = lg.resize((int(lg.width * h / lg.height), h), Image.LANCZOS)
    wl = Image.new("RGBA", lg.size, WHITE + (0,)); wl.putalpha(lg.getchannel("A")); return wl


def disc_badge(tid, size):
    """The crest on a white disc with a soft shadow: every crest reads, even the black ones."""
    b = Image.open(badge_file(tid)).convert("RGBA"); b = b.crop(b.getbbox()); k = size * 0.74 / max(b.size)
    b = b.resize((max(1, int(b.width * k)), max(1, int(b.height * k))), Image.LANCZOS)
    S = size + 12; out = Image.new("RGBA", (S, S)); sh = Image.new("RGBA", (S, S))
    ImageDraw.Draw(sh).ellipse([6, 9, size + 6, size + 9], fill=(0, 0, 0, 150)); out.alpha_composite(sh.filter(ImageFilter.GaussianBlur(4)))
    ImageDraw.Draw(out).ellipse([6, 6, size + 5, size + 5], fill=WHITE + (255,))
    out.alpha_composite(b, (6 + (size - b.width) // 2, 6 + (size - b.height) // 2)); return out


def plate(im, cx, cy, text, font, fill, ink, padx=14, ph=None, r=None):
    d = ImageDraw.Draw(im); tw = d.textlength(text, font=font); ph = ph or font.size + 16
    x0, x1 = cx - tw / 2 - padx, cx + tw / 2 + padx
    ImageDraw.Draw(im).rounded_rectangle([x0, cy - ph / 2, x1, cy + ph / 2], r if r is not None else ph // 2, fill=fill)
    ImageDraw.Draw(im).text((cx, cy + 1), text, font=font, fill=ink, anchor="mm")
    return x1 - x0


def panel(im, box, th, r=26):
    x0, y0, x1, y1 = box; o = Image.new("RGBA", im.size); od = ImageDraw.Draw(o)
    od.rounded_rectangle(box, r, fill=th["panel"] + (246,), outline=th["accent"] + (200,), width=3)
    s = Image.new("RGBA", im.size); ImageDraw.Draw(s).rounded_rectangle([x0, y0 + 10, x1, y1 + 10], r, fill=(0, 0, 0, 160))
    im.alpha_composite(s.filter(ImageFilter.GaussianBlur(16))); im.alpha_composite(o)


def header(im, comp, th, title, sub, sq):
    lg = league_logo(comp, 72 if not sq else 60); im.alpha_composite(lg, (40, 36))
    d = ImageDraw.Draw(im); x = 40 + lg.width + 18
    K.spaced(d, (x, 36 + (20 if not sq else 16)), th["name"], M(20 if not sq else 18, "SemiBold"), th["soft"], 5)
    K.spaced(d, (x, 36 + (54 if not sq else 44)), title, M(34 if not sq else 28), WHITE, 2)
    K.brand_big(im, icon=84 if not sq else 72, size=46 if not sq else 40, y=30)
    if sub:
        d = ImageDraw.Draw(im); y = 150 if not sq else 128
        plate(im, W // 2, y, sub, M(24 if not sq else 21), th["accent"], th["ink"], padx=22)


def backdrop(comp, H):
    return K.ucl_backdrop(W, H) if comp == "ucl" else pl_backdrop(W, H)


def zone_of(th, pos):
    for a, b, c, _ in th["zones"]:
        if a <= pos <= b: return c
    return None


def legend(im, th, y):
    d = ImageDraw.Draw(im); f = M(20, "Bold"); items = th["zones"]
    widths = [28 + d.textlength(lb, font=f) + 30 for *_, lb in items]; x = W / 2 - sum(widths) / 2
    for (a, b, c, lb), wd in zip(items, widths):
        d.rounded_rectangle([x, y - 9, x + 18, y + 9], 4, fill=c); d.text((x + 28, y), lb, font=f, fill=WHITE, anchor="lm"); x += wd


# ------------------------------------------------------------------ table
def render_table(comp, H):
    D = json.load(open(f"{LIVE}{comp}-table.json")); th = THEME[comp]; sq = H == W
    im = backdrop(comp, H); rows = D["rows"]; n = len(rows)
    import glob                                                                   # Harry 8 Dec: "I want up and down arrows"
    prev = sorted(glob.glob(f"{LIVE}{comp}-table-before-*.json"), key=os.path.getmtime)
    was = {r["id"]: r["pos"] for r in json.load(open(prev[-1]))["rows"]} if prev else {}
    for r in rows: r["move"] = (was[r["id"]] - r["pos"]) if r["id"] in was else None
    global ALL_ROWS; ALL_ROWS = rows
    mp = max(r["p"] for r in rows)
    part = min(r["p"] for r in rows) < mp                                         # a round still being played: say so
    sub = (f"AFTER {mp} GAMES" if comp == "pl" else f"LEAGUE PHASE · AFTER MATCHDAY {mp}") if not part else \
          (f"GAMEWEEK {mp} SO FAR" if comp == "pl" else f"LEAGUE PHASE · MATCHDAY {mp} SO FAR")
    if D.get("live") and any(m["state"] == "in" for m in D["live"]):
        sub = f"LIVE · MATCHDAY {mp} · {D['fetched'][11:16]} UK"                   # December: UK time = UTC
    header(im, comp, th, "TABLE", sub, sq)
    global NAME_PX; NAME_PX = None                                                # one name size for the whole table
    top = 190 if not sq else 162; bot = H - (70 if not sq else 60)
    if n <= 20:                                                                   # one column with the full record
        panel(im, (36, top, W - 36, bot), th); rh = (bot - top - 56) / n
        cols = [("P", 640), ("W", 700), ("D", 755), ("L", 810), ("GD", 880), ("PTS", 985)]
        d = ImageDraw.Draw(im); fh = M(18 if not sq else 16, "Bold")
        for lb, x in cols: d.text((x, top + 30), lb, font=fh, fill=th["soft"], anchor="mm")
        for i, r in enumerate(rows):
            y = top + 56 + rh * i + rh / 2; _row(im, th, r, y, rh, sq, full=True, x0=36, x1=W - 36, cols=cols)
    else:                                                                         # 36 clubs: two columns of 18
        half = (n + 1) // 2; gap = 16; cw = (W - 72 - gap) / 2
        for c in range(2):
            x0 = 36 + c * (cw + gap); x1 = x0 + cw; panel(im, (x0, top, x1, bot), th); rh = (bot - top - 50) / half
            d = ImageDraw.Draw(im); fh = M(16 if not sq else 14, "Bold")
            d.text((x1 - 142, top + 27), "GD", font=fh, fill=th["soft"], anchor="mm"); d.text((x1 - 58, top + 27), "PTS", font=fh, fill=th["soft"], anchor="mm")
            for i, r in enumerate(rows[c * half:(c + 1) * half]):
                y = top + 50 + rh * i + rh / 2; _row(im, th, r, y, rh, sq, full=False, x0=x0, x1=x1)
    legend(im, th, H - (36 if not sq else 30))
    return im


NAME_PX = None; ALL_ROWS = []
UP, DOWN, SAME = (0, 230, 118), (255, 64, 88), (150, 158, 180)
def arrow(d, x, y, mv, s):
    """Green up triangle + places gained, red down + places lost, grey dash for no change."""
    f = M(int(s * 0.95), "Bold")
    if not mv:
        d.rounded_rectangle([x + 6, y - 2, x + 6 + s, y + 3], 2, fill=SAME); return
    c = UP if mv > 0 else DOWN; h = s * 0.8
    tri = [(x + 2, y + h / 2), (x + 2 + s, y + h / 2), (x + 2 + s / 2, y - h / 2)] if mv > 0 else [(x + 2, y - h / 2), (x + 2 + s, y - h / 2), (x + 2 + s / 2, y + h / 2)]
    d.polygon(tri, fill=c); d.text((x + s + 5, y + 1), str(abs(mv)), font=f, fill=c, anchor="lm")


def _row(im, th, r, y, rh, sq, full, x0, x1, cols=None):
    d = ImageDraw.Draw(im)
    if r["pos"] % 2 == 0:
        o = Image.new("RGBA", im.size); ImageDraw.Draw(o).rectangle([x0 + 3, y - rh / 2, x1 - 3, y + rh / 2], fill=(255, 255, 255, 14)); im.alpha_composite(o); d = ImageDraw.Draw(im)
    z = zone_of(th, r["pos"]); ch = min(rh - 10, 38)
    if z: d.rounded_rectangle([x0 + 14, y - ch / 2, x0 + 52, y + ch / 2], 8, fill=z)
    d.text((x0 + 33, y + 1), str(r["pos"]), font=M(int(ch * 0.62)), fill=(th["ink"] if z else WHITE), anchor="mm")
    AW = 44 if r.get("move") is not None or "move" in r else 0; mv = r.get("move")
    if AW: arrow(d, x0 + 60, y, mv, int(min(rh * 0.42, 20)))
    bs = int(min(rh - 8, 46)); b = disc_badge(r["id"], bs); im.alpha_composite(b, (int(x0 + 64 + AW), int(y - b.height / 2)))
    d = ImageDraw.Draw(im); name = fullname(r["name"]); nx = x0 + 64 + AW + bs + 20
    maxw = (cols[0][1] - 40 - nx) if full else (x1 - 178 - nx)
    if NAME_PX is None:
        globals()["NAME_PX"] = min(K.fit(d, fullname(q["name"]), lambda s: M(s, "Bold"), int(min(30, rh * 0.52)), maxw).size for q in ALL_ROWS)
    f = M(NAME_PX, "Bold")
    d.text((nx, y + 1), name, font=f, fill=WHITE, anchor="lm")
    fs = M(int(min(26, rh * 0.48)), "SemiBold")
    if full:
        for (lb, x), v in zip(cols[:-1], (r["p"], r["w"], r["d"], r["l"], r["gd"])):
            d.text((x, y + 1), str(v), font=fs, fill=WHITE, anchor="mm")
        px = cols[-1][1]
    else:
        d.text((x1 - 142, y + 1), r["gd"], font=fs, fill=WHITE, anchor="mm"); px = x1 - 58
    ph = min(rh - 10, 40); pf = M(int(ph * 0.66))
    d.rounded_rectangle([px - 34, y - ph / 2, px + 34, y + ph / 2], 10, fill=WHITE)
    d.text((px, y + 1), str(r["pts"]), font=pf, fill=th["ink"], anchor="mm")


def fetch_live(comp, days):
    """Harry 8 Dec: "use live scores of tonight's games to update this". The table as it stands this minute: the
    official standings plus every game still being played, counted at its current score. A game is added only if
    the standings have not counted it yet (its clubs still show the games played they had before the round)."""
    D = fetch_table(comp); rows = {r["id"]: r for r in D["rows"]}
    prev = sorted(__import__("glob").glob(f"{LIVE}{comp}-table-before-*.json"), key=os.path.getmtime)
    p0 = {r["id"]: r["p"] for r in json.load(open(prev[-1]))["rows"]} if prev else {}
    live = []
    for day in days:
        for e in get(f"https://site.api.espn.com/apis/site/v2/sports/soccer/{COMP[comp]}/scoreboard?dates={day}")["events"]:
            st = e["status"]["type"]; c = e["competitions"][0]["competitors"]
            if st["state"] == "pre": continue
            h = next(x for x in c if x["homeAway"] == "home"); a = next(x for x in c if x["homeAway"] == "away")
            ids = (h["team"]["id"], a["team"]["id"]); sc = (int(h["score"]), int(a["score"]))
            live.append(dict(home=fullname(h["team"]["shortDisplayName"]), away=fullname(a["team"]["shortDisplayName"]), score=f"{sc[0]}-{sc[1]}",
                             clock=st["shortDetail"], state=st["state"]))
            for me, them, gf, ga in ((ids[0], ids[1], sc[0], sc[1]), (ids[1], ids[0], sc[1], sc[0])):
                r = rows.get(me)
                if r is None or (me in p0 and r["p"] > p0[me]): continue          # already in the official table
                r["p"] += 1; r["gf"] += gf; r["ga"] += ga; r["gd"] = f"{r['gf'] - r['ga']:+d}".replace("+0", "0")
                if gf > ga: r["w"] += 1; r["pts"] += 3
                elif gf == ga: r["d"] += 1; r["pts"] += 1
                else: r["l"] += 1
    # UEFA order: points, goal difference, goals scored; then the official order breaks any tie that is left
    out = sorted(rows.values(), key=lambda r: (-r["pts"], -(r["gf"] - r["ga"]), -r["gf"], r["pos"]))
    for i, r in enumerate(out, 1): r["pos"] = i
    D["rows"] = out; D["live"] = live; D["kind"] = "live-table"; return D


# ------------------------------------------------------------------ fixtures
def uk(utc):
    t = datetime.datetime.strptime(utc, "%Y-%m-%dT%H:%MZ")                       # December: UK time = UTC
    return t


def render_fixtures(comp, H):
    D = json.load(open(f"{LIVE}{comp}-fixtures.json")); th = THEME[comp]; sq = H == W
    im = backdrop(comp, H); ms = D["matches"]
    days = []
    for m in ms:
        k = uk(m["utc"]).strftime("%a %-d %b").upper()
        if not days or days[-1][0] != k: days.append((k, []))
        days[-1][1].append(m)
    first, last = days[0][0], days[-1][0]
    sub = (first if first == last else f"{first} – {last}")
    header(im, comp, th, "FIXTURES" if not any(m["score"] for m in ms) else "RESULTS & FIXTURES", sub, sq)
    top = 190 if not sq else 162; bot = H - 30
    n = len(ms); nd = len(days); dh = 44 if not sq else 36
    rh = min(104, (bot - top - 24 - nd * dh) / n)
    panel(im, (36, top, W - 36, bot), th)
    y = top + 14
    for k, lst in days:
        d = ImageDraw.Draw(im); y += dh / 2
        K.spaced(d, (W / 2, y), k, M(22 if not sq else 19, "Bold"), th["accent"], 3, anchor="m"); y += dh / 2
        for m in lst:
            _fix(im, th, m, y + rh / 2, rh, sq); y += rh
    return im


def _fix(im, th, m, y, rh, sq):
    d = ImageDraw.Draw(im); bs = int(min(rh - 12, 54)); cx = W // 2
    mid = m["score"].replace("-", " – ") if m["score"] else uk(m["utc"]).strftime("%H:%M")
    pw = 128 if not sq else 116; ph = min(rh - 14, 46)
    d.rounded_rectangle([cx - pw / 2, y - ph / 2, cx + pw / 2, y + ph / 2], 12, fill=WHITE)
    d.text((cx, y + 1), mid, font=M(int(ph * 0.6)), fill=th["ink"], anchor="mm")
    for side, sgn in (("home", -1), ("away", 1)):
        t = m[side]; b = disc_badge(t["id"], bs)
        bx = cx + sgn * (pw / 2 + 22 + bs / 2); im.alpha_composite(b, (int(bx - b.width / 2), int(y - b.height / 2)))
        d = ImageDraw.Draw(im); nx = bx + sgn * (bs / 2 + 16); maxw = (nx - 60) if sgn < 0 else (W - 60 - nx)
        f = K.fit(d, fullname(t["name"]), lambda s: M(s, "Bold"), int(min(30, rh * 0.45)), maxw)
        d.text((nx, y + 1), fullname(t["name"]), font=f, fill=WHITE, anchor="rm" if sgn < 0 else "lm")


# ------------------------------------------------------------------ last meetings, high contrast
def render_last_time(H):
    D = K.load("2-barca-city-last-time"); th = THEME["ucl"]; sq = H == W
    im = K.ucl_backdrop(W, H)
    if not sq:
        K.place(im, "cut_gundogan.png", 1000, 800, 120, fade_from=520, fade_to=640)
        K.place(im, "cut_messi.png", 1100, 300, 110, fade_from=520, fade_to=660)
    else:
        K.place(im, "cut_gundogan.png", 720, 820, 130, fade_from=420, fade_to=500)
        K.place(im, "cut_messi.png", 800, 290, 130, fade_from=420, fade_to=520)
    d = ImageDraw.Draw(im)
    lg = league_logo("ucl", 60 if not sq else 52); im.alpha_composite(lg, (40, 36)); d = ImageDraw.Draw(im)
    K.spaced(d, (40 + lg.width + 16, 36 + 18), "CHAMPIONS LEAGUE", M(18, "SemiBold"), th["soft"], 5)
    K.spaced(d, (40 + lg.width + 16, 36 + 48), "THE LAST TIME", M(30 if not sq else 26), WHITE, 2)
    K.brand_big(im, icon=84 if not sq else 72, size=46 if not sq else 40, y=30)
    IDS = {"BAR": "83", "MCI": "382"}
    ch = 280 if not sq else 214; gap = 20 if not sq else 12; y = 640 if not sq else 470
    for m in D["matches"]:
        panel(im, (40, y, W - 40, y + ch), th); d = ImageDraw.Draw(im)
        hs, as_ = m["score"].split("-"); cy = y + (128 if not sq else 98)
        plate(im, W // 2, y + (34 if not sq else 28), m["when"].upper(), M(20 if not sq else 17, "Bold"), th["accent"], th["ink"], padx=18)
        d = ImageDraw.Draw(im); sc = K.A(128 if not sq else 98)
        d.text((W // 2, cy), f"{hs} - {as_}", font=sc, fill=WHITE, anchor="mm")
        win_home = int(hs) > int(as_); bs = 104 if not sq else 80
        for side, x in (("home", 210), ("away", W - 210)):
            k = m[side]; b = disc_badge(IDS[k], bs); im.alpha_composite(b, (int(x - b.width / 2), int(cy - 14 - b.height / 2)))
            won = (side == "home") == win_home
            plate(im, x, cy + bs / 2 + (16 if not sq else 10), D["clubs"][k]["name"], M(24 if not sq else 20), WHITE if won else (150, 160, 185), th["ink"], padx=16)
        sc_ = m["scorers"]; home_s, away_s = (sc_, []) if int(as_) == 0 else (sc_[:-1], sc_[-1:])
        if int(hs) == 0: home_s, away_s = [], sc_
        yy = y + ch - (30 if not sq else 22); d = ImageDraw.Draw(im); fs = 24 if not sq else 19
        for lst, x, anc in ((home_s, 72, "lm"), (away_s, W - 72, "rm")):
            if not lst: continue
            parts = [(s.lstrip("*"), s.startswith("*")) for s in lst]; txt = ", ".join(p for p, _ in parts); hot = any(h for _, h in parts)
            d.text((x, yy), "⚽ " + txt if False else txt, font=M(fs, "ExtraBold" if hot else "SemiBold"), fill=th["accent"] if hot else WHITE, anchor=anc)
        y += ch + gap
    d = ImageDraw.Draw(im); fy = H - (52 if not sq else 40)
    plate(im, W // 2, fy, D["note"].upper(), M(24 if not sq else 20), WHITE, th["ink"], padx=24)
    return im


JOBS = {"pl-table": lambda H: render_table("pl", H), "ucl-table": lambda H: render_table("ucl", H),
        "pl-fixtures": lambda H: render_fixtures("pl", H), "ucl-fixtures": lambda H: render_fixtures("ucl", H),
        "last-time": render_last_time}

if __name__ == "__main__":
    a = sys.argv[1:]
    if a and a[0] == "fetch":
        os.makedirs(LIVE, exist_ok=True); what = a[1:]
        names = [w for w in what if not w.isdigit()]; days = [w for w in what if w.isdigit()]
        for nm in names:
            comp, kind = nm.split("-")
            D = fetch_table(comp) if kind == "table" else fetch_fixtures(comp, days)
            json.dump(D, open(f"{LIVE}{nm}.json", "w"), indent=1, ensure_ascii=False); print("saved", nm, D["fetched"])
    elif a and a[0] == "live":                                                    # python3 tables.py live ucl 20261208
        D = fetch_live(a[1], a[2:]); json.dump(D, open(f"{LIVE}{a[1]}-table.json", "w"), indent=1, ensure_ascii=False)
        for m in D["live"]: print(f"  {m['clock']:>4}  {m['home']} {m['score']} {m['away']}")
        print("saved", a[1], "live table", D["fetched"])
    elif a and a[0] == "render":
        os.makedirs(OUT, exist_ok=True)
        for nm in a[1:] or JOBS:
            for H, tag in ((1350, "4x5"), (1080, "1x1")):
                p = f"{OUT}t-{nm}-{tag}.png"; JOBS[nm](H).convert("RGB").save(p, optimize=True); print(p)
    else:
        print(__doc__)
