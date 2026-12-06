"""Every league game between two clubs, for the every-game template (Harry 6 Dec 2026).
Sources: engsoccerdata (jalapic, GitHub) for history, football-data.co.uk for recent seasons. League games only:
cups were not reliable enough to check. ALWAYS check the totals it prints against a second source (Wikipedia's
head-to-head table) and put the game count in config.json "games".
  python3 fetch_h2h.py --a "Arsenal,Woolwich Arsenal" --b "Tottenham Hotspur,Tottenham" --country england --out data/h2h.csv
  countries: england (E0, E1..), italy (I1), spain (SP1), germany (D1), france (F1)"""
import argparse, csv, datetime, io, os, subprocess, sys
from collections import Counter
ap = argparse.ArgumentParser(); ap.add_argument("--a", required=True); ap.add_argument("--b", required=True)
ap.add_argument("--country", default="england"); ap.add_argument("--out", required=True)
ap.add_argument("--from-season", type=int, default=1993)
o = ap.parse_args()
A = [x.strip() for x in o.a.split(",")]; B = [x.strip() for x in o.b.split(",")]
CACHE = os.path.abspath(os.path.dirname(__file__) + "/../../../../.recordings/h2h-cache"); os.makedirs(CACHE, exist_ok=True)
def get(url, name):
    f = CACHE + "/" + name
    if not os.path.exists(f): subprocess.run(["curl", "-sfL", "-o", f, url], check=True)
    return open(f, encoding="utf-8-sig", errors="ignore").read()
side = lambda n: "A" if n.strip() in A else ("B" if n.strip() in B else None)
M = {}
hist = get(f"https://raw.githubusercontent.com/jalapic/engsoccerdata/master/data-raw/{o.country}.csv", o.country + ".csv")
for r in csv.DictReader(io.StringIO(hist)):
    h, v = side(r["home"]), side(r["visitor"])
    if h and v and h != v: M[r["Date"]] = (r["home"], r["visitor"], int(r["hgoal"]), int(r["vgoal"]))
DIV = {"england": ["E0", "E1"], "italy": ["I1"], "spain": ["SP1"], "germany": ["D1"], "france": ["F1"]}[o.country]
y = datetime.date.today().year
for s in range(o.from_season, y + 1):
    code = f"{s % 100:02d}{(s + 1) % 100:02d}"
    for dv in DIV:
        try: txt = get(f"https://www.football-data.co.uk/mmz4281/{code}/{dv}.csv", f"{dv}_{code}.csv")
        except subprocess.CalledProcessError: continue
        for r in csv.DictReader(io.StringIO(txt)):
            if not r.get("HomeTeam") or not r.get("FTHG"): continue
            h, v = side(r["HomeTeam"]), side(r["AwayTeam"])
            if h and v and h != v:
                d = datetime.datetime.strptime(r["Date"], "%d/%m/%Y" if len(r["Date"]) > 8 else "%d/%m/%y").strftime("%Y-%m-%d")
                if d not in M: M[d] = (A[0] if h == "A" else B[0], B[0] if h == "A" else A[0], int(r["FTHG"]), int(r["FTAG"]))
rows = sorted(M.items()); norm = lambda n: A[0] if n in A else B[0]
with open(o.out, "w", newline="") as f:
    w = csv.writer(f); w.writerow(["date", "home", "away", "home_goals", "away_goals", "competition"])
    for d, (h, v, hg, ag) in rows: w.writerow([d, norm(h), norm(v), hg, ag, "League"])
res = Counter(("D" if hg == ag else ("A" if (norm(h) == A[0]) == (hg > ag) else "B")) for d, (h, v, hg, ag) in rows)
print(f"{len(rows)} games, {A[0]} {res['A']}, draws {res['D']}, {B[0]} {res['B']}, {rows[0][0]} to {rows[-1][0]} -> {o.out}")
print("CHECK these totals against a second source before building.")
