"""Real moments -> the daily tests. python tools/read-the-game/build.py   writes public/read-the-game/t00.txt ... and lib/readTheGame/pack.json
Each test has five rounds, always in this order: B where's the ball, P the pass, D the defender, K the keeper, S lights out.
A line is one question; numbers are packed two letters at a time so a test is about 7 KB."""
import re, os, sys, json, math, collections, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import model as M, ask
OUT = M.REPO + "/public/read-the-game"; DAYS, MORE, PER = 120, 20, 10; AB = "".join(chr(c) for c in range(35, 126) if chr(c) not in "\\`|,"); N = len(AB)      # 87 safe letters
two = lambda v: (lambda k: AB[k // N] + AB[k % N])(int(min(N * N - 1, max(0, round(v * 10) + 400)))); one = lambda v: AB[int(min(N - 1, max(0, v)))]
SRC = {"dfl": "D", "skillcorner": "S", "soccertrack": "T"}; TASTE = {"dfl": .35, "skillcorner": .0, "soccertrack": -.45}
# the names a fan here would use (the data's own are clipped or in full German)
NAMES = {"Brisbane FC": "Brisbane Roar", "Newcastle": "Newcastle Jets", "Wellington P FC": "Wellington Phoenix", "CC Mariners": "Central Coast Mariners", "Melbourne V FC": "Melbourne Victory",
         "SSV Jahn Regensburg": "Regensburg", "F.C. Hansa Rostock": "Hansa Rostock", "1. FC Nürnberg": "Nuremberg", "FC St. Pauli": "St Pauli", "1. FC Kaiserslautern": "Kaiserslautern", "1. FC Köln": "Cologne", "FC Bayern München": "Bayern Munich", "VfL Bochum 1848": "Bochum", "Bayer 04 Leverkusen": "Leverkusen",
         "Tsukuba University C1": "Tsukuba Uni C1", "Tsukuba University B": "Tsukuba Uni B", "Tsukuba University": "Tsukuba Uni", "Tsukuba University C3": "Tsukuba Uni C3", "Tsukuba Football Circle": "Tsukuba Circle", "Tsukuba Medical FC": "Tsukuba Medical"}
def proper(match):
    a, score, b = re.match(r"(.+) (\d+-\d+) (.+)$", match).groups()
    return f"{NAMES.get(a, a)} {score} {NAMES.get(b, b)}"


def track(m, last):
    """22 men and the ball, five pictures a second: the first place in full, then steps."""
    out = []
    for i, p in enumerate(m.men[:, :last + 1]):
        q = np.round(p * 10).astype(int); s = two(p[0, 0]) + two(p[0, 1]); cx, cy = q[0]
        for x, y in q[1:]: dx, dy = int(np.clip(x - cx, -43, 43)), int(np.clip(y - cy, -43, 43)); cx += dx; cy += dy; s += AB[dx + 43] + AB[dy + 43]
        out.append({"you": "Y", "mate": "M", "opp": "O", "keeper": "K"}[m.side[i]] + s)
    return ",".join(out), "".join(two(b[0]) + two(b[1]) + one(b[2] * 12) for b in m.ball[:last + 1])
def grid(q):
    a = "".join(one(round(s * (N - 1))) if ok else " " for s, ok in zip(q["grid"], q["ok"])); left = q.get("left"); b = "".join(one((int(left[i]) if left is not None else 0) + 24 * (1 if q["stop"][i] else 2 if q["block"][i] else 0)) if ok else " " for i, ok in enumerate(q["ok"])); return a, b
def line(q, flip=False):
    m = q["m"]; k = q["kind"]; last = 20; men, ball = track(m, last); e = m.m.get("end") or [34, 0]; z = m.m.get("endZ"); lp = q.get("lp") or {}
    f = [k, m.m["comp"], proper(m.m["match"]), str(m.m["minute"]), SRC[m.m["src"]], m.m["outcome"] if m.m["what"] == "shot" else "Corner", m.m.get("body") or "", f"{q['t']:.2f}", f"{q['go']:.2f}", str(q["man"]), men, ball, two(e[0]) + two(e[1]) + (one(z * 12) if z is not None else "")]
    if k in "DK": a, b = grid(q); f += [str(q["n"]), two(q["c"][0]) + two(q["c"][1]), a, b, str(round(q["pro"] * 100)), "%d,%.2f,%.2f" % (lp["to"], lp["got"], lp["top"]) if lp else ""]
    if k == "P": f += [str(q["to"]), "%.2f,%.2f" % (lp["got"], lp["top"]), ",".join(f"{i}:{p}:{w}" for i, (p, w) in q["mark"].items())]
    if k == "S": f += [",".join(map(str, q["find"])), two(q["c"][0]) + two(q["c"][1])]
    if k == "B": f += [two(q["c"][0]) + two(q["c"][1])]
    assert not any("|" in x or "\n" in x for x in f), f[:5]; return "|".join(f)
def main():
    A = M.load(); pool = {}
    for k, fn in ask.KINDS.items():
        L = []
        for m in A:
            for q in fn(m)[:1]: q["m"] = m; q["rank"] = q["fair"] + TASTE[m.m["src"]]; L.append(q)
        pool[k] = sorted(L, key=lambda q: -q["rank"]); print(k, len(L))
    need = DAYS + MORE; used = collections.Counter(); tests = [dict() for _ in range(need)]; rng = np.random.default_rng(11)
    for k in "DPKBS":                                               # the scarce kinds first; no moment twice in all the tests, no match twice in one test
        take = [q for q in pool[k] if not used[q["m"].id]][:need]
        if len(take) < need: take += [q for q in pool[k] if used[q["m"].id] == 1 and q not in take][:need - len(take)]
        first, rest = take[:21], take[21:]; rng.shuffle(first); rng.shuffle(rest); order = first + rest     # the best three weeks come first
        for i, q in enumerate(order):
            j = next((j for j in range(i, need) if k not in tests[j] and all(x["m"].m["match"] != q["m"].m["match"] for x in tests[j].values())), next(j for j in range(need) if k not in tests[j])); tests[j][k] = q; used[q["m"].id] += 1
    os.makedirs(OUT, exist_ok=True); [os.remove(f"{OUT}/{f}") for f in os.listdir(OUT) if f.startswith("t") and f.endswith(".txt")]; size = 0
    for f in range(0, need, PER): s = "\n".join(line(tests[i][k]) for i in range(f, min(need, f + PER)) for k in "BPDKS"); open(f"{OUT}/t{f // PER:02d}.txt", "w").write(s); size += len(s)
    json.dump(dict(days=DAYS, more=MORE, per=PER, letters=AB), open(M.REPO + "/lib/readTheGame/pack.json", "w")); print("moments used", len(used), "twice", sum(v > 1 for v in used.values()), "KB", size // 1024, "a file", size // 1024 * PER // need)
    print("where from", collections.Counter(x["m"].m["src"] for t in tests for x in t.values())); import pickle; os.environ.get("KEEP") and pickle.dump(tests, open(os.environ["KEEP"], "wb"))
if __name__ == "__main__": main()
