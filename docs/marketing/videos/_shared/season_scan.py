"""python3 season_scan.py games.json "Team" ... : looks for the odd thing in a season. games.json = ESPN scoreboard events. No team = the possession table for all."""
import json, sys, re, collections
E = [e for e in json.load(open(sys.argv[1])) if e["status"]["type"]["state"] == "post"]; E.sort(key=lambda e: e["date"]); G = collections.defaultdict(list)
for e in E:
    c = e["competitions"][0]; h, a = sorted(c["competitors"], key=lambda x: x["homeAway"] != "home")
    for me, op, H in ((h, a, 1), (a, h, 0)):
        st = lambda t: {s["name"]: float(re.sub("[^0-9.]", "", s.get("displayValue") or "0") or 0) for s in t.get("statistics", [])}; s, o = st(me), st(op); gl = []
        for x in c.get("details", []):
            if x.get("scoringPlay"): m = re.match(r"(\d+)'(?:\+(\d+))?", x["clock"]["displayValue"]); gl.append((int(m[1]), int(m[2] or 0), x["team"]["id"] == me["team"]["id"], (x.get("athletesInvolved") or [{}])[0].get("shortName", "?"), x.get("penaltyKick"), x.get("ownGoal")))
        f, g = int(me["score"]), int(op["score"]); hf = sum(1 for k in gl if k[2] and k[0] <= 45); hg = sum(1 for k in gl if not k[2] and k[0] <= 45)
        G[me["team"]["displayName"]].append(dict(d=e["date"][5:10], H=H, op=op["team"]["displayName"], f=f, g=g, pos=s.get("possessionPct", 0), sh=s.get("totalShots", 0), osh=o.get("totalShots", 0), sot=s.get("shotsOnTarget", 0), osot=o.get("shotsOnTarget", 0), cor=s.get("wonCorners", 0), ocor=o.get("wonCorners", 0), hf=hf, hg=hg, gl=gl, p=3 if f > g else f == g))
def rec(L): return "P%d W%d D%d L%d  %d-%d  %.2f pts a game" % (len(L), sum(x["f"] > x["g"] for x in L), sum(x["f"] == x["g"] for x in L), sum(x["f"] < x["g"] for x in L), sum(x["f"] for x in L), sum(x["g"] for x in L), sum(x["p"] for x in L) / len(L)) if L else "none"
if len(sys.argv) < 3:
    for t, L in sorted(G.items(), key=lambda z: -sum(x["p"] for x in z[1])): print("%-26s under half the ball: %-42s | half or more: %s" % (t, rec([x for x in L if x["pos"] < 50]), rec([x for x in L if x["pos"] >= 50])))
for t in sys.argv[2:]:
    L = G[t]; print("\n==", t, rec(L)); S = dict(home=lambda x: x["H"], away=lambda x: not x["H"], under_half_ball=lambda x: x["pos"] < 50, over_60_ball=lambda x: x["pos"] >= 60, ahead_at_HT=lambda x: x["hf"] > x["hg"], level_at_HT=lambda x: x["hf"] == x["hg"], behind_at_HT=lambda x: x["hf"] < x["hg"], last6=lambda x: x in L[-6:])
    for n, q in S.items(): print("  %-16s" % n, rec([x for x in L if q(x)]))
    b = lambda us: [sum(1 for x in L for k in x["gl"] if k[2] == us and (min(k[0] - 1, 89) // 15 == i)) for i in range(6)]; print("  goals for by 15 min    ", b(True)); print("  goals against by 15 min", b(False))
    print("  shots %.1f v %.1f a game, on target %.1f v %.1f" % tuple(sum(x[k] for x in L) / len(L) for k in ("sh", "osh", "sot", "osot")), "| scorers", collections.Counter(k[3] for x in L for k in x["gl"] if k[2] and not k[5]).most_common(5)); print("  after 85':", [(x["op"], str(k[0]) + ("+%d" % k[1] if k[1] else ""), "for" if k[2] else "AGAINST") for x in L for k in x["gl"] if k[0] >= 85])
    print("  results:", " · ".join(f"{'v' if x['H'] else 'at'} {x['op']} {x['f']}-{x['g']} ({x['pos']:.0f}%, {x['sh']:.0f}-{x['osh']:.0f})" for x in L))
