"""Check every Man City v Chelsea Premier League result against independent sources (v53, 12 Dec 2026).
Source 1: the template's fetch_h2h.py (football-data.co.uk, plus engsoccerdata for 1992-93).
Source 2: ESPN's scoreboard for that date (site.api.espn.com), where ESPN has the game.
Source 3: engsoccerdata (jalapic) on its own, for the seasons it covers.
Writes data/verify.csv: one row per game, which sources agree."""
import csv, json, os, subprocess, io
D = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(D + "/../../../..")
CACHE = REPO + "/.recordings/h2h-cache"
games = list(csv.DictReader(open(D + "/data/h2h_pl.csv")))   # fetch_h2h.py output, cut to the Premier League era
eng = {}
for r in csv.DictReader(open(CACHE + "/england.csv", encoding="utf-8-sig")):
    if {r["home"], r["visitor"]} == {"Manchester City", "Chelsea"} and r["Date"] >= "1992-08-01":
        eng[r["Date"]] = (r["home"], int(r["hgoal"]), int(r["vgoal"]))
fd = {}
for f in sorted(os.listdir(CACHE)):
    if not f.startswith("E0_"): continue
    for r in csv.DictReader(io.StringIO(open(CACHE + "/" + f, encoding="utf-8-sig", errors="ignore").read())):
        if {r.get("HomeTeam"), r.get("AwayTeam")} == {"Man City", "Chelsea"} and r.get("FTHG"):
            dd, mm, yy = r["Date"].split("/"); yy = yy if len(yy) == 4 else ("19" if int(yy) > 50 else "20") + yy
            fd[f"{yy}-{mm}-{dd}"] = (r["HomeTeam"], int(r["FTHG"]), int(r["FTAG"]))
def espn(date):
    c = f"{CACHE}/espn_{date}.json"
    if not os.path.exists(c):
        subprocess.run(["curl", "-sfL", "-o", c, f"https://site.api.espn.com/apis/site/v2/sports/soccer/eng.1/scoreboard?dates={date.replace('-', '')}"])
    try: ev = json.load(open(c)).get("events", [])
    except Exception: return None
    for e in ev:
        cs = e["competitions"][0]["competitors"]; names = {x["team"]["displayName"]: x for x in cs}
        if "Chelsea" in names and "Manchester City" in names:
            h = next(x for x in cs if x["homeAway"] == "home")
            a = next(x for x in cs if x["homeAway"] == "away")
            return (h["team"]["displayName"], int(h["score"]), int(a["score"]))
    return None
out = []
for g in games:
    me = ("Manchester City" if g["home"] == "Man City" else "Chelsea", int(g["home_goals"]), int(g["away_goals"]))
    srcs = {}
    if g["date"] in eng: srcs["engsoccerdata"] = eng[g["date"]]
    if g["date"] in fd: srcs["football-data"] = ("Manchester City" if fd[g["date"]][0] == "Man City" else "Chelsea",) + fd[g["date"]][1:]
    e = espn(g["date"])
    if e: srcs["espn"] = e
    agree = [k for k, v in srcs.items() if v == me]; clash = [k for k, v in srcs.items() if v != me]
    out.append([g["date"], g["home"], g["away"], g["home_goals"], g["away_goals"], "+".join(agree), "+".join(clash)])
    print(g["date"], g["home"], g["home_goals"] + "-" + g["away_goals"], g["away"], "| agree:", "+".join(agree), "| CLASH:" if clash else "", clash and [srcs[k] for k in clash] or "")
with open(D + "/data/verify.csv", "w", newline="") as f:
    w = csv.writer(f); w.writerow(["date", "home", "away", "home_goals", "away_goals", "sources_agree", "sources_clash"]); w.writerows(out)
print(len(out), "games;", sum(1 for r in out if len(r[5].split("+")) >= 2 and not r[6]), "agreed by 2+ sources, no clash")
