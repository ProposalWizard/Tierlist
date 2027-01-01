"""Real goals and real shots -> two of the rounds. python3 tools/read-the-game/facts.py   writes public/read-the-game/facts.json
goal    Who scores it? The real passes before a real goal at the 2018 World Cup or Euro 2016, picked by hand from the ones people remember.
chance  Which was the best chance? Three real shots; the answer is how often shots like that go in, learned from 45,287 real shots.
Data: Wyscout, Pappalardo et al. 2019, CC BY 4.0."""
import json, os, random, re
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")); D = ROOT + "/data/realmoments/"; R = random.Random(18)
G = json.load(open(D + "wyscout_goals.json")); G = G if isinstance(G, list) else G["goals"]; S = json.load(open(D + "wyscout_shots.json"))["shots"]; by = {s["id"]: s for s in S}
FAMOUS = [102, 133, 231, 14, 144, 224, 33, 111, 201, 184, 98, 54, 44, 152, 202, 95, 218, 19, 155, 136, 97, 131, 106, 178, 79, 194, 71, 219, 162, 22, 208, 183, 127, 215, 168, 64, 90, 192, 20, 113, 140, 216, 87, 204, 65, 223]
short = lambda n: n if " " not in n else n.split(" ", 1)[1]
def goal(i):
    g = G[i]; s = by.get(g["id"]);
    if not s or s["outcome"] != "Goal": return print("no shot", i)
    P = [m for m in g["move"] if m[1] == "P" and m[4] and m[5]][-4:]; who = s["player"]; seen = {m[4] for m in P[-3:]} | {who}
    if len(P) < 2: return print("short", i)
    mates = {}
    for x in S:
        if x["team"] == s["team"] and x["comp"] == s["comp"] and x["player"] not in seen: mates[x["player"]] = mates.get(x["player"], 0) + (3 if x["outcome"] == "Goal" else 1)
    top = sorted(mates, key=lambda n: -mates[n])[:6]
    if len(top) < 3: return print("few", i)
    top = [n for i, n in enumerate(top) if short(n) not in [short(m) for m in top[:i]] + [short(who)]]
    if len(top) < 3: return print("few", i)
    opts = R.sample(top, 3) + [who]; R.shuffle(opts); t0 = P[0][0]
    a, b = g["home"], g["away"]; sc = g["score"]; return dict(k="goal", comp=g["comp"], stage=g["stage"], home=a, away=b, team=s["team"], score=sc, final=g["final"], min=s["minute"], body=s["body"], move=[[round(t0 - m[0], 2), *[round(v, 1) for v in m[2] + m[3]], short(m[4]), short(m[5])] for m in P], secs=round(t0, 2), shot=[round(v, 1) for v in s["ball"]], end=round((s["end"] or [34, 0])[0], 1), z=s["endZ"] or .6, who=short(who), options=[short(o) for o in opts])
def chances(n):
    ok = [s for s in S if s["type"] in ("Open Play", "From Corner", "Regular Play") or s["type"].startswith("Open")]; out, used = [], set()
    for lvl in range(9000):
        if len(out) >= n: break
        t = R.sample(ok, 3); x = sorted((s["xg"] for s in t), reverse=True); far = lambda a, b: ((a["ball"][0] - b["ball"][0]) ** 2 + (a["ball"][1] - b["ball"][1]) ** 2) ** .5
        # a clear best one, no two on top of each other, and the best is not just the nearest to the goal every time
        if any(s["id"] in used for s in t) or x[0] < .17 or x[0] < x[1] * 1.7 or min(far(t[0], t[1]), far(t[1], t[2]), far(t[0], t[2])) < 4.5 or x[1] < .05 or max(s["ball"][1] for s in t) > 27 or max(s["ball"][0] for s in t) > 54 or min(s["ball"][0] for s in t) < 14: continue
        d = [((s["ball"][0] - 34) ** 2 + s["ball"][1] ** 2) ** .5 for s in t]; best = max(range(3), key=lambda i: t[i]["xg"])
        if d[best] == min(d) and len(out) % 3 and R.random() < .8: continue
        used |= {s["id"] for s in t}; out.append(dict(k="chance", shots=[dict(x=round(s["ball"][0], 1), y=round(s["ball"][1], 1), xg=round(s["xg"], 2), head="head" in s["body"].lower(), who=short(s["player"]), vs=s["opp"], out=s["outcome"], comp=s["comp"], end=round((s["end"] or [34, 0])[0], 1)) for s in t]))
    return out
goals = [g for g in map(goal, FAMOUS) if g]; ch = chances(40); json.dump(dict(goal=goals, chance=ch), open(ROOT + "/public/read-the-game/facts.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(len(goals), "goals", len(ch), "chances", os.path.getsize(ROOT + "/public/read-the-game/facts.json") // 1024, "KB"); [print(g["comp"][:9], g["home"], g["away"], g["min"], "|", " > ".join(m[5] for m in g["move"]), "|", g["who"], g["options"]) for g in goals]; print({s["type"] for s in S}, {s["body"] for s in S}, {s["outcome"] for s in S})
