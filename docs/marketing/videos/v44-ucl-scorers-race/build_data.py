# v44 data: every Champions League scorer, every season from 1992-93, into data.json for the race template's tally mode.
#   python3 fetch_season_lists.py .recordings/v44/tm 1992 2026   (Transfermarkt "CL" scorer lists, every page, every scorer)
#   python3 build_data.py                                          (this file; also reads the game logs and Wikipedia)
# Rules (Harry 9 Dec 2026): the Champions League era from 1992-93, main competition only (Transfermarkt keeps the
# qualifying rounds as a separate competition, "CLQ", so they are not in these lists). The top 5 is the true all-time
# top 5 after each season. Level on goals: whoever got to that total first (match date, from his game log) stays above.
import json, glob, os, sys, re
D = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(D + "/../../../..")
WK = REPO + "/.recordings/v44"
sys.path.insert(0, D); from fetch_game_logs import log
os.chdir(WK)
YEARS = sorted(int(os.path.basename(f)[:4]) for f in glob.glob("tm/*.json"))
SN = lambda y: f"{y}-{(y + 1) % 100:02d}"
LIST = {y: json.load(open(f"tm/{y}.json")) for y in YEARS}

# ---- every player who was ever in the top 8 (or level with 8th) after any season: enough to know the top 5 for sure
cum, name = {}, {}; cand = set()
for y in YEARS:
    for r in LIST[y]:
        if r["goals"] > 0: cum[r["id"]] = cum.get(r["id"], 0) + r["goals"]; name[r["id"]] = r["name"]
    o = sorted(cum, key=lambda i: -cum[i]); cand |= {i for i in o if cum[i] >= cum[o[7]]}

LABEL = {"Cristiano  Ronaldo": "RONALDO", "Lionel Messi": "MESSI", "Robert Lewandowski": "LEWANDOWSKI", "Karim Benzema": "BENZEMA",
         "Kylian Mbappé": "MBAPPÉ", "Raúl": "RAÚL", "Erling Haaland": "HAALAND", "Harry Kane": "KANE", "Thomas Müller": "MÜLLER",
         "Ruud van Nistelrooy": "VAN NISTELROOY", "Thierry Henry": "HENRY", "Andriy Shevchenko": "SHEVCHENKO", "Zlatan Ibrahimović": "IBRAHIMOVIĆ",
         "Filippo Inzaghi": "INZAGHI", "Alessandro Del Piero": "DEL PIERO", "Didier Drogba": "DROGBA", "Fernando Morientes": "MORIENTES",
         "Patrick Kluivert": "KLUIVERT", "Jardel": "JARDEL", "Rivaldo": "RIVALDO", "Sergiy Rebrov": "REBROV", "Jari Litmanen": "LITMANEN",
         "Marco Simone": "SIMONE", "Romário": "ROMÁRIO", "Hristo Stoichkov": "STOICHKOV", "Alen Bokšić": "BOKŠIĆ", "George Weah": "WEAH",
         "David Trezeguet": "TREZEGUET", "Roy Makaay": "MAKAAY", "Giovane Élber": "ÉLBER"}
def label(n): return LABEL.get(n, n.split()[-1].upper())
def initials(n):
    w = [x for x in n.replace("-", " ").split() if x[0].isupper()]
    return (w[0][0] + w[-1][0]) if len(w) > 1 else n[:2].upper()
CLUB = {"Real Madrid": "REAL MADRID", "Tottenham Hotspur": "TOTTENHAM", "FC Barcelona": "BARCELONA", "FC Bayern Munich": "BAYERN MUNICH",
        "Paris Saint-Germain": "PSG", "Manchester United": "MAN UNITED", "Juventus FC": "JUVENTUS", "Arsenal FC": "ARSENAL", "Liverpool FC": "LIVERPOOL",
        "Deportivo de La Coruña": "DEPORTIVO", "SV Werder Bremen": "WERDER BREMEN", "RSC Anderlecht": "ANDERLECHT", "AC Milan": "AC MILAN",
        "Dynamo Kyiv": "DYNAMO KYIV", "FC Porto": "PORTO", "Chelsea FC": "CHELSEA", "Borussia Dortmund": "DORTMUND", "PSV Eindhoven": "PSV",
        "SS Lazio": "LAZIO", "Galatasaray": "GALATASARAY", "Ajax Amsterdam": "AJAX", "AS Monaco": "MONACO", "Olympique Marseille": "MARSEILLE",
        "IFK Göteborg": "IFK GÖTEBORG", "Club Brugge KV": "CLUB BRUGGE", "FC Sion": "SION", "Inter Milan": "INTER", "Olympique Lyon": "LYON",
        "Manchester City": "MAN CITY", "Olympiacos Piraeus": "OLYMPIACOS", "FC Schalke 04": "SCHALKE", "Valencia CF": "VALENCIA"}
# bar colours: the club's first colour, then its second (white clubs lean on their trim so the bar is not a white slab)
COL = {"REAL MADRID": ([236, 236, 244], [200, 160, 60]), "BARCELONA": ([165, 0, 68], [0, 77, 152]), "BAYERN MUNICH": ([220, 5, 45], [0, 102, 178]),
       "PSG": ([0, 65, 112], [218, 41, 28]), "MAN UNITED": ([218, 41, 28], [40, 30, 30]), "JUVENTUS": ([40, 40, 40], [200, 200, 200]),
       "ARSENAL": ([239, 1, 7], [250, 250, 250]), "LIVERPOOL": ([200, 16, 46], [0, 168, 150]), "DEPORTIVO": ([0, 97, 179], [255, 255, 255]),
       "WERDER BREMEN": ([29, 144, 83], [255, 255, 255]), "ANDERLECHT": ([82, 45, 128], [255, 255, 255]), "AC MILAN": ([251, 9, 11], [20, 20, 20]),
       "DYNAMO KYIV": ([240, 240, 245], [0, 87, 183]), "PORTO": ([0, 72, 153], [255, 255, 255]), "CHELSEA": ([3, 70, 148], [255, 255, 255]),
       "DORTMUND": ([253, 225, 0], [20, 20, 20]), "PSV": ([237, 28, 36], [255, 255, 255]), "LAZIO": ([135, 206, 235], [255, 255, 255]),
       "GALATASARAY": ([169, 4, 50], [253, 185, 19]), "AJAX": ([210, 18, 46], [255, 255, 255]), "MONACO": ([226, 6, 19], [255, 255, 255]),
       "MARSEILLE": ([0, 158, 224], [255, 255, 255]), "IFK GÖTEBORG": ([0, 70, 140], [255, 255, 255]), "CLUB BRUGGE": ([0, 103, 177], [20, 20, 20]),
       "SION": ([255, 255, 255], [227, 6, 19]), "INTER": ([0, 104, 168], [20, 20, 20]), "LYON": ([255, 255, 255], [218, 41, 28]),
       "MAN CITY": ([108, 171, 221], [28, 44, 91]), "OLYMPIACOS": ([226, 6, 19], [255, 255, 255]), "SCHALKE": ([0, 75, 156], [255, 255, 255]),
       "TOTTENHAM": ([19, 34, 87], [255, 255, 255]), "VALENCIA": ([240, 240, 240], [238, 55, 36])}
WHITEY = {"REAL MADRID": ([226, 226, 236], [196, 150, 50]), "DYNAMO KYIV": ([225, 228, 238], [0, 87, 183]), "SION": ([230, 230, 236], [227, 6, 19]),
          "LYON": ([230, 232, 240], [218, 41, 28]), "VALENCIA": ([228, 228, 232], [238, 55, 36])}

players, checks = {}, {"diffs_season_list_vs_game_log": []}
for pid in sorted(cand, key=lambda i: -cum[i]):
    goals, clubs = {}, {}
    for y in YEARS:
        for r in LIST[y]:
            if r["id"] == pid and r["goals"] > 0:
                goals[SN(y)] = r["goals"]
                if r["club"]: clubs[SN(y)] = CLUB[r["club"]]
    gl = log(pid); by, lastg = {}, {}
    for dt, s, g in gl:
        if g: by[SN(s)] = by.get(SN(s), 0) + g; lastg[SN(s)] = dt
    if by != goals: checks["diffs_season_list_vs_game_log"].append(name[pid])
    for s in goals:   # a season list with no club (2 rows): the club he played for that season, from his other entries
        if s not in clubs: clubs[s] = clubs.get(min(clubs, key=lambda q: abs(int(q[:4]) - int(s[:4]))), "")
    key = re.sub(r"[^a-z]", "", label(name[pid]).lower().replace("ú", "u").replace("é", "e").replace("ü", "u").replace("á", "a").replace("ć", "c").replace("š", "s").replace("ó", "o"))
    if os.path.exists(f"faces/{key}.png"): face = f"{key}.png"           # our self-hosted SoFIFA portraits (see script.md)
    elif os.path.exists(f"faces/cut/{key}.png"): face = f"cut/{key}.png"     # a Wikimedia Commons photo, head cut out (cut_faces.py)
    else: face = None                                                     # none: his initials on his club's colours
    players[key] = dict(face=face, name=" ".join(name[pid].split()), label=label(name[pid]), code=initials(name[pid]), tm=pid, goals=goals, clubs=clubs, last_goal=lastg)

# ---- the true top 5 after every season, with the date tie-break
SEASONS = [SN(y) for y in YEARS]
c2, top5, ties = {}, {}, []
for k, s in enumerate(SEASONS):
    for key, p in players.items():
        if p["goals"].get(s): c2[key] = c2.get(key, 0) + p["goals"][s]
    reach = {key: max(d for q, d in players[key]["last_goal"].items() if SEASONS.index(q) <= k) for key in c2}
    o = sorted(c2, key=lambda x: (-c2[x], reach[x])); top5[s] = o[:5]
    for a, b in zip(o[:6], o[1:6]):
        if c2[a] == c2[b]: ties.append(f"{s}: {players[a]['label']} and {players[b]['label']} level on {c2[a]}; {players[a]['label']} got there first ({reach[a]} v {reach[b]})")

# ---- check 1: final totals against Wikipedia's all-time list (read 9 Dec 2026, "as of 8 December 2026")
import pandas as pd
wt = pd.read_html(WK + "/wp.html")[0].dropna(subset=["Player"])
wiki = {re.sub(r"\s*‡", "", str(p)).strip(): int(g) for p, g in zip(wt["Player"], wt["Goals"])}
fin = []
for key, p in players.items():
    ours = sum(p["goals"].values()); nm = p["name"].replace("Vinicius Junior", "Vinícius Júnior")
    w = wiki.get(nm)
    fin.append(dict(player=p["name"], ours=ours, wikipedia=w, match=(w == ours) if w is not None else None))
# also every UCL-era player on the Wikipedia list, whether or not he is in our set (all scorers are in the season lists)
allcum, byid = {}, {}
for y in YEARS:
    for r in LIST[y]: byid[r["id"]] = byid.get(r["id"], 0) + r["goals"]; allcum.setdefault(" ".join(r["name"].split()), set()).add(r["id"])
allcum = {n: (byid[next(iter(ids))] if len(ids) == 1 else {i: byid[i] for i in ids}) for n, ids in allcum.items()}
allcum["Luis Suárez"] = byid["44352"]   # two players called Luis Suárez: Transfermarkt 44352 is the Uruguayan (Ajax, Barcelona, Atlético)
alias = {"Vinícius Júnior": "Vinicius Junior", "Julián Alvarez": "Julián Álvarez", "Mário Jardel": "Jardel"}
wiki_check = []
for p, g in wiki.items():
    if p in ("Alfredo Di Stéfano", "Eusébio", "Ferenc Puskás", "Gerd Müller", "Paco Gento", "Jean-Pierre Papin"): continue   # European Cup era goals
    o = allcum.get(alias.get(p, p)); wiki_check.append(dict(player=p, wikipedia=g, ours=o, match=o == g))
checks["final_vs_wikipedia"] = wiki_check
checks["final_vs_wikipedia_summary"] = f"{sum(x['match'] for x in wiki_check)} of {len(wiki_check)} Champions League-era players on Wikipedia's list match exactly"
# check 2: each season's top scorer against Wikipedia's 'Top scorers by season' table
st = pd.read_html(WK + "/wp.html")[1]; per = []
for s, g in zip(st["Season"], st["Goals"]):
    m = re.match(r"(\d{4})", str(s)); y = int(m.group(1)) if m else 0
    if y in LIST: top = max(r["goals"] for r in LIST[y]); per.append(dict(season=SN(y), wikipedia=int(str(g)[:2]), ours=top, match=int(str(g)[:2]) == top))
checks["season_top_scorer_vs_wikipedia"] = per
checks["ties_at_the_top"] = ties
data = dict(mode="tally", seasons=SEASONS, start="1998-99", so_far=SEASONS[-1],
            note="Champions League era from 1992-93, main competition only (qualifying not counted). Goals as of 9 Dec 2026 (2026-27 = so far, after the matchday played 8-9 Dec where listed).",
            sources=["Transfermarkt, UEFA Champions League top scorers, every page of every season 1992-93 to 2026-27 (competition CL; qualifying is its own competition CLQ), read 9 Dec 2026",
                     "Transfermarkt player game logs (ceapi/performance-game) for every player in this file: per-season totals re-added match by match, and the date each total was reached (tie-break)",
                     "Wikipedia, List of UEFA Champions League top scorers (as of 8 December 2026), read 9 Dec 2026: final totals and each season's top scorer"],
            players=players, clubs={k: dict(c1=WHITEY.get(k, v)[0], c2=WHITEY.get(k, v)[1]) for k, v in COL.items()}, top5=top5, checks=checks)
json.dump(data, open(D + "/data.json", "w"), ensure_ascii=False, indent=1)
bad = [x for x in wiki_check if not x["match"]]
print(checks["final_vs_wikipedia_summary"]); print("mismatch:", bad)
print("season top scorer mismatches:", [x for x in per if not x["match"]])
print("season list vs game log diffs:", checks["diffs_season_list_vs_game_log"])
print("\n".join(ties))
for s in SEASONS[6:]: print(s, [f"{players[k]['label']} " for k in top5[s]])
