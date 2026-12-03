"""Matchday "top player ratings" data (Harry, 2 Dec 2026). Mikey's Ballon d'Or ranking look, filled from ESPN match stats.
  python3 scripts/matchday/ratings.py DATES OUTDIR WORK [--top 10]
DATES: 20261202 or 20261128,20261129. Pulls every FINISHED Premier League match on those days (ESPN summary API),
rates every player with the Knowitball formula below, and writes:
  WORK/data.json      the render data for tools/video-render/ranking/ratings.html
  OUTDIR/ratings.json every rated player (for checking), top N first
These are KNOWITBALL ratings, worked out from public match stats. They are not official ratings and the video says so.

THE FORMULA (also in script.md). Everyone starts at 6.0, then:
  goal +1.0 (defender or keeper +1.3) · assist +0.7 · chance created (a team-mate's shot "assisted by" you) +0.15
  shot on target that is not a goal +0.15 · keeper save +0.2
  clean sheet (60+ minutes, nothing conceded while on): keeper +0.8, defender +0.8, midfielder +0.3
  goal conceded while on the pitch: keeper/defender -0.3, midfielder -0.1
  team won +0.4 · team lost -0.3 · foul won +0.05 · foul given away -0.05
  yellow card -0.3 · red card -1.5 · own goal -1.0
Kept between 3.0 and 10.0, one decimal. Only players with 30+ minutes can make the list.
Ties: more goals + assists, then more minutes.
"""
import json, os, re, sys, time, urllib.request, urllib.parse, subprocess, unicodedata

UA = {"User-Agent": "KnowitballVideo/1.0 (https://knowitball.co.uk)"}
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
LIB = REPO + "/docs/marketing/videos/r01-ballon-ranking-assets"   # Mikey's cut-outs, all from Wikimedia Commons (credits.json)

def get(url, binary=False, timeout=20, tries=3):
    h = UA if "wiki" in url else {"User-Agent": "curl/8.5.0"}   # ESPN refuses unknown agents; Wikimedia asks for a named one
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=h), timeout=timeout) as r:
                b = r.read(); return b if binary else json.loads(b)
        except Exception as e:
            if k == tries - 1: raise
            time.sleep((6 if "429" in str(e) else 1.5) * (k + 1))   # Wikimedia rate-limits shared addresses: back off

SHORT = {"Manchester United": "Man United", "Manchester City": "Man City", "Tottenham Hotspur": "Spurs", "Nottingham Forest": "Forest",
         "Crystal Palace": "Palace", "AFC Bournemouth": "Bournemouth", "Brighton & Hove Albion": "Brighton", "Newcastle United": "Newcastle",
         "West Ham United": "West Ham", "Wolverhampton Wanderers": "Wolves", "Leeds United": "Leeds", "Ipswich Town": "Ipswich",
         "Coventry City": "Coventry", "Hull City": "Hull", "Leicester City": "Leicester", "Sheffield United": "Sheffield Utd",
         "Southampton": "Southampton", "Aston Villa": "Aston Villa", "Brentford": "Brentford", "Fulham": "Fulham"}
short = lambda n: SHORT.get(n, n)

def group(pos):
    p = (pos or "").upper()
    if p in ("G", "GK", "GOALKEEPER"): return "GK"
    if p.startswith(("CD", "CB", "LB", "RB", "LWB", "RWB", "SW", "D")): return "DEF"
    if p.startswith(("F", "CF", "ST", "LW", "RW", "S")): return "FWD"
    return "MID"

def athlete(aid, cache):
    if aid not in cache:
        try: cache[aid] = get(f"https://site.web.api.espn.com/apis/common/v3/sports/soccer/eng.1/athletes/{aid}")["athlete"]
        except Exception: cache[aid] = {}
    return cache[aid]

NAME_RE = re.compile(r"Assisted by ([^.]+?)(?: with [^.]*)?\.")

def rate_match(ev_id, acache):
    d = get(f"https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/summary?event={ev_id}")
    comp = d["header"]["competitions"][0]
    if not comp["status"]["type"].get("completed"): return None, []
    teams = {c["team"]["displayName"]: c for c in comp["competitors"]}
    home = next(c for c in comp["competitors"] if c["homeAway"] == "home"); away = next(c for c in comp["competitors"] if c["homeAway"] == "away")
    score = f"{short(home['team']['displayName'])} {home['score']}-{away['score']} {short(away['team']['displayName'])}".upper()
    # minutes: subs and red cards from the key events; match length from the last event
    keys = d.get("keyEvents", []); end = 90
    for e in keys:
        v = (e.get("clock") or {}).get("value") or 0; end = max(end, min(100, int(v // 60) + 1))
    on, off = {}, {}
    for e in keys:
        t = int(((e.get("clock") or {}).get("value") or 0) // 60); typ = e["type"]["type"]; parts = [p["athlete"]["displayName"] for p in e.get("participants", [])]
        if typ == "substitution" and len(parts) >= 2: on[parts[0]] = t; off[parts[1]] = t
        if typ in ("red-card", "yellow-red-card", "second-yellow-card") and parts: off[parts[0]] = t
    created = {}
    for c in d.get("commentary", []):
        tx = c.get("text", "")
        if tx.startswith("Attempt"):
            m = NAME_RE.search(tx)
            if m: created[m.group(1).strip()] = created.get(m.group(1).strip(), 0) + 1
    out = []
    for r in d["rosters"]:
        tname = r["team"]["displayName"]; me = teams[tname]; them = next(c for n, c in teams.items() if n != tname)
        res = "W" if int(me["score"]) > int(them["score"]) else "L" if int(me["score"]) < int(them["score"]) else "D"
        for p in r["roster"]:
            st = {s["name"]: s["value"] for s in p.get("stats", [])}
            if not st.get("appearances"): continue
            nm = p["athlete"]["displayName"]; aid = p["athlete"]["id"]; pos = p["position"]["abbreviation"]
            if pos == "SUB": pos = ((athlete(aid, acache).get("position") or {}).get("abbreviation")) or "M"
            gp = group(pos); start = 0 if p.get("starter") else on.get(nm, end); stop = off.get(nm, end); mins = max(0, stop - start)
            g, a, sot, sh = st.get("totalGoals", 0), st.get("goalAssists", 0), st.get("shotsOnTarget", 0), st.get("totalShots", 0)
            sv, gc = st.get("saves", 0), st.get("goalsConceded", 0); cc = max(0, created.get(nm, 0) - a)
            y, rc, og = st.get("yellowCards", 0), st.get("redCards", 0), st.get("ownGoals", 0)
            fw, fc = st.get("foulsSuffered", 0), st.get("foulsCommitted", 0)
            cs = gc == 0 and mins >= 60
            parts = [("goals", g * (1.3 if gp in ("GK", "DEF") else 1.0)), ("assists", 0.7 * a), ("chances created", 0.15 * cc),
                     ("shots on target", 0.15 * max(0, sot - g)), ("saves", 0.2 * sv if gp == "GK" else 0),
                     ("clean sheet", {"GK": 0.8, "DEF": 0.8, "MID": 0.3}.get(gp, 0) if cs else 0),
                     ("conceded", -gc * {"GK": 0.3, "DEF": 0.3, "MID": 0.1}.get(gp, 0)), ("result", {"W": 0.4, "L": -0.3, "D": 0}[res]),
                     ("fouls", 0.05 * fw - 0.05 * fc), ("cards", -0.3 * y - 1.5 * rc), ("own goals", -1.0 * og)]
            rating = round(max(3.0, min(10.0, 6.0 + sum(v for _, v in parts))), 1)
            out.append({"name": nm, "id": aid, "team": tname, "club": short(tname), "pos": pos, "group": gp, "mins": mins, "rating": rating,
                        "g": int(g), "a": int(a), "cc": int(cc), "sot": int(sot), "shots": int(sh), "saves": int(sv), "conceded": int(gc), "cs": cs,
                        "yellow": int(y), "red": int(rc), "og": int(og), "result": res, "score": score, "event": ev_id,
                        "logo": (me["team"].get("logos") or [{}])[0].get("href") or f"https://a.espncdn.com/i/teamlogos/soccer/500/{me['team']['id']}.png",
                        "color": "#" + (me["team"].get("color") or "333333"), "alt": "#" + (me["team"].get("alternateColor") or "ffffff"),
                        "parts": {k: round(v, 2) for k, v in parts if v}})
    return score, out

def stat_line(p):
    s = []
    if p["g"]: s.append(f"{p['g']} GOAL" + ("S" if p["g"] > 1 else ""))
    if p["a"]: s.append(f"{p['a']} ASSIST" + ("S" if p["a"] > 1 else ""))
    if p["group"] == "GK" and p["saves"]: s.append(f"{p['saves']} SAVE" + ("S" if p["saves"] > 1 else ""))
    if p["cs"] and p["group"] in ("GK", "DEF") and len(s) < 2: s.append("CLEAN SHEET")
    if p["cc"] and len(s) < 2: s.append(f"{p['cc']} CHANCE" + ("S" if p["cc"] > 1 else "") + " MADE")
    if p["sot"] - p["g"] > 0 and len(s) < 2: s.append(f"{p['sot']} ON TARGET")
    return s[:3] or ["FULL 90" if p["mins"] >= 90 else f"{p['mins']} MINS"]

SESSION = None

def slug(n): return re.sub(r"[^A-Za-z0-9]+", "_", unicodedata.normalize("NFKD", n).encode("ascii", "ignore").decode()).strip("_")

def photo(p, work, credits):
    """A free-licence cut-out: Mikey's library first, then Wikimedia Commons (lead photo of the English Wikipedia page, licence
    checked on Commons). Anything else returns None and the video draws a name card in club colours."""
    lib = json.load(open(LIB + "/credits.json"))
    for k in (p["name"], p["name"].split(" ")[-1]):
        f = LIB + "/cut/" + k.replace(" ", "_") + ".png"
        if k in lib and os.path.exists(f): credits[p["name"]] = lib[k]; return f
    if os.environ.get("NO_COMMONS"): return None
    os.makedirs(work + "/raw", exist_ok=True); os.makedirs(work + "/cut", exist_ok=True)
    cut = f"{work}/cut/{slug(p['name'])}.png"; meta = cut + ".json"
    if os.path.exists(cut) and os.path.exists(meta): credits[p["name"]] = json.load(open(meta))["credit"]; return cut
    try:
        s = get("https://en.wikipedia.org/api/rest_v1/page/summary/" + urllib.parse.quote(p["name"].replace(" ", "_")), tries=3, timeout=10)
        src = (s.get("originalimage") or {}).get("source", "").split("?")[0]
        desc = (s.get("description") or "").lower()
        if "football" not in desc or "/commons/" not in src: return None
        fn = urllib.parse.unquote(src.split("/")[-1])
        q = get("https://commons.wikimedia.org/w/api.php?action=query&prop=imageinfo&iiprop=extmetadata|url&iiurlwidth=1200&format=json&titles=File:" + urllib.parse.quote(fn), tries=3, timeout=10)
        ii = list(q["query"]["pages"].values())[0]["imageinfo"][0]; md = ii["extmetadata"]
        lic = md.get("LicenseShortName", {}).get("value", "")
        if not re.match(r"^(CC BY(-SA)? [0-9.]+|CC0|Public domain)", lic): return None
        artist = re.sub(r"<[^>]+>", "", md.get("Artist", {}).get("value", "")).strip() or "unknown"
        raw = f"{work}/raw/{slug(p['name'])}.jpg"; open(raw, "wb").write(get(ii.get("thumburl") or ii["url"], binary=True, tries=3))
        global SESSION
        from rembg import remove, new_session; from PIL import Image   # the rembg command line is broken here (no 'filetype'): use the library
        if SESSION is None: SESSION = new_session("isnet-general-use")
        im = remove(Image.open(raw), session=SESSION); bb = im.getbbox()
        if not bb or (bb[3] - bb[1]) < 0.5 * im.height: return None   # nothing (or only a sliver) left after the cut: name card instead
        im.crop(bb).save(cut)
        json.dump({"credit": f"{artist} ({lic})", "file": fn}, open(meta, "w")); credits[p["name"]] = f"{artist} ({lic})"; return cut
    except Exception as e:
        print("  no free photo for", p["name"], "-", str(e)[:80]); return None

def fetch(url, path):
    if not os.path.exists(path):
        try: open(path, "wb").write(get(url, binary=True))
        except Exception: return None
    return path

def main():
    dates = sys.argv[1].split(","); OUT = os.path.abspath(sys.argv[2]); WORK = os.path.abspath(sys.argv[3])
    TOP = int(sys.argv[sys.argv.index("--top") + 1]) if "--top" in sys.argv else 10
    os.makedirs(OUT, exist_ok=True); os.makedirs(WORK + "/img", exist_ok=True)
    events = []
    for dt in dates:
        sb = get(f"https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard?dates={dt}")
        for e in sb.get("events", []):
            done = e["status"]["type"].get("completed")
            print(dt, e["name"], "FINISHED" if done else "NOT FINISHED: " + e["status"]["type"]["name"])
            if done: events.append(e["id"])
    if not events: sys.exit("no finished matches on " + ",".join(dates))
    acache, players, scores = {}, [], []
    for ev in events:
        sc, ps = rate_match(ev, acache)
        if sc: scores.append(sc); players += ps
    elig = [p for p in players if p["mins"] >= 30]
    elig.sort(key=lambda p: (-p["rating"], -(p["g"] + p["a"]), -p["mins"]))
    top = elig[:TOP]
    json.dump({"dates": dates, "matches": scores, "top": top, "all": elig}, open(OUT + "/ratings.json", "w"), ensure_ascii=False, indent=1)
    credits, rows = {}, []
    for i, p in enumerate(top):
        rk = i + 1
        a = athlete(p["id"], acache); fl = ((a.get("flag") or {}).get("href"))
        badge = fetch(p["logo"], f"{WORK}/img/club-{p['team'].replace(' ', '_')}.png")
        flag = fetch(fl, f"{WORK}/img/flag-{slug(a.get('citizenship') or 'x')}.png") if fl else None
        cut = photo(p, WORK, credits)
        rows.append({"rank": rk, "name": p["name"], "club": p["club"], "rating": p["rating"], "stats": stat_line(p), "score": p["score"],
                     "cut": "file://" + cut if cut else None, "badge": "file://" + badge if badge else None, "flag": "file://" + flag if flag else None,
                     "color": p["color"], "alt": p["alt"]})
        print(f"{rk:2} {p['rating']:4} {p['name']:24} {p['club']:12} {', '.join(stat_line(p)):32} {p['score']}  photo={'yes' if cut else 'card'}")
    A = "file://" + REPO + "/docs/marketing/videos/r01-ballon-ranking-assets"
    import datetime
    ds = [datetime.date(int(d[:4]), int(d[4:6]), int(d[6:])) for d in dates]
    when = ds[0].strftime("%-d %b").upper() if len(ds) == 1 else f"{ds[0].day}–{ds[-1].strftime('%-d %b').upper()}"
    data = {"mode": "ratings", "title": "TOP PLAYER RATINGS", "sub": os.environ.get("SUB") or f"PREMIER LEAGUE · {when}",
            "hook": os.environ.get("HOOK") or ("FROM TONIGHT" if len(ds) == 1 else "FROM THE WEEKEND"),
            "top": len(rows), "rows": rows, "foot": "KNOWITBALL RATINGS: OUR FORMULA FROM ESPN MATCH STATS, NOT OFFICIAL", "podium": A + "/podium_cut.png", "panel": A + "/gold_panel.png",
            "stadiums": [A + f"/stadium/s{i}.jpg" for i in (1, 2, 3)], "icon": "file://" + REPO + "/public/brand/knowitball-icon.png",
            "credit": ("Photos: " + "; ".join(sorted(set(credits.values()))) + ", via Wikimedia Commons. ") if credits else "",
            "timing": {"fast": 1.5, "step": 3.0, "last": 4.2, "bait": 2.2, "end": 3.0}}
    T = data["timing"]; n5 = min(5, len(rows)); nf = len(rows) - n5
    data["duration"] = round(0.4 + nf * T["fast"] + (n5 - 1) * T["step"] + T["last"] + T["bait"] + T["end"], 2)
    data["credits"] = credits
    json.dump(data, open(WORK + "/data.json", "w"), ensure_ascii=False, indent=1)
    print("matches:", len(scores), "| rated:", len(elig), "| video", data["duration"], "s")

if __name__ == "__main__":
    main()
