import json, subprocess, sys, os
os.makedirs("ce", exist_ok=True)   # run from .recordings/v44 (third-party data stays out of git)
def log(pid):
    f = f"ce/{pid}.json"
    if not os.path.exists(f):
        subprocess.run(["curl", "-s", "-A", "Mozilla/5.0", "-o", f, f"https://www.transfermarkt.com/ceapi/performance-game/{pid}"], check=True)
    d = json.load(open(f))["data"]["performance"]
    out = []
    for g in d:
        gi = g["gameInformation"]
        if gi["competitionId"] != "CL": continue
        gs = g["statistics"]["goalStatistics"]["goalsScoredTotal"] or 0
        out.append((gi["date"]["dateTimeUTC"][:10], gi["seasonId"], gs))
    return sorted(out)
if __name__ == "__main__":
    for pid in sys.argv[1:]:
        L = log(pid); c = 0
        by = {}
        for dt, s, g in L:
            c += g; by[s] = by.get(s, 0) + g
        print(pid, "total", c, "apps", len(L), by)
