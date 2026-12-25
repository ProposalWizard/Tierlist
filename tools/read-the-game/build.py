"""Real moments -> the daily tests. python tools/read-the-game/build.py   writes public/read-the-game/t00.txt ... and lib/readTheGame/pack.json
Each test has five rounds, always in this order: B where's the ball, P the pass, D the defender, K the keeper, S lights out.
A line is one question; numbers are packed two letters at a time so a test is about 7 KB."""
import re, os, sys, json, math, collections, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import model as M, ask
OUT = M.REPO + "/public/read-the-game"; DAYS, MORE, PER = 120, 20, 10; AB = "".join(chr(c) for c in range(35, 126) if chr(c) not in "\\`|,"); N = len(AB)      # 87 safe letters
two = lambda v: (lambda k: AB[k // N] + AB[k % N])(int(min(N * N - 1, max(0, round(v * 10) + 400)))); one = lambda v: AB[int(min(N - 1, max(0, v)))]
SRC = {"dfl": "D", "skillcorner": "S"}; TASTE = {"dfl": .35, "skillcorner": .0}      # professional matches only (Harry, 21 Oct 2026): no university games, and the screen says "the pro"
APART = 30      # a moment that comes back with another question waits at least this many tests
# the names a fan here would use (the data's own are clipped or in full German)
NAMES = {"Brisbane FC": "Brisbane Roar", "Newcastle": "Newcastle Jets", "Wellington P FC": "Wellington Phoenix", "CC Mariners": "Central Coast Mariners", "Melbourne V FC": "Melbourne Victory",
         "SSV Jahn Regensburg": "Regensburg", "F.C. Hansa Rostock": "Hansa Rostock", "1. FC Nürnberg": "Nuremberg", "FC St. Pauli": "St Pauli", "1. FC Kaiserslautern": "Kaiserslautern", "1. FC Köln": "Cologne", "FC Bayern München": "Bayern Munich", "VfL Bochum 1848": "Bochum", "Bayer 04 Leverkusen": "Leverkusen"}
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
def lost(q):
    """The tracking has the ball off the pitch where it cannot be: only a throw-in or a corner may start a step outside."""
    b = q["m"].ball[:21]; o = np.maximum.reduce([-b[:, 0], b[:, 0] - 68, -b[:, 1]]); f = int(round(q["t"] / q["m"].dt)); return o.max() > 2 or (o[max(1, f - 3):] > .3).any()
def main():
    A = [m for m in M.load() if m.m["src"] in SRC]; pool = {}
    for k, fn in ask.KINDS.items():
        L = []
        for m in A:
            Q = fn(m); [q.update(m=m) for q in Q]
            for i, q in enumerate(Q):                              # a second defender of the same moment only if we run short
                if not lost(q): q["rank"] = q["fair"] + TASTE[m.m["src"]] - 9 * i; L.append(q)
        pool[k] = sorted(L, key=lambda q: -q["rank"]); print(k, len(L))
    need = DAYS + MORE; at = collections.defaultdict(list); tests = [dict() for _ in range(need)]; rng = np.random.default_rng(11)
    for k in "DPKSB":                                               # the scarce kinds first; no match twice in one test
        take = [q for q in pool[k] if not at[q["m"].id] and q["rank"] > -5][:need]
        for n in (0, 1, 2):                                        # not enough left: a moment again, with another question
            if len(take) < need: take += [q for q in pool[k] if len(at[q["m"].id]) == n and all(q is not x for x in take)][:need - len(take)]
        first, rest = take[:21], take[21:]; rng.shuffle(first); rng.shuffle(rest); order = first + rest     # the best three weeks come first
        for i, q in enumerate(order):
            free = [j for j in [*range(i, need), *range(i)] if k not in tests[j]]; other = [j for j in free if all(x["m"].m["match"] != q["m"].m["match"] for x in tests[j].values())]
            far = [j for j in other if all(abs(j - u) >= APART for u in at[q["m"].id])]; j = far[0] if far else max(other or free, key=lambda j: min((abs(j - u) for u in at[q["m"].id]), default=0)); tests[j][k] = q; at[q["m"].id].append(j)
    def fine(j): return len({x["m"].m["match"] for x in tests[j].values()}) == 5 and all(u == j or abs(j - u) >= APART for x in tests[j].values() for u, t in enumerate(tests) for y in t.values() if y["m"].id == x["m"].id)
    for j in [j for j in range(need) if not fine(j)]:               # swap the last few that came too close
        for k in "DPKSB":
            for u in rng.permutation(need):
                if fine(j): break
                tests[j][k], tests[u][k] = tests[u][k], tests[j][k]
                if not (fine(j) and fine(u)): tests[j][k], tests[u][k] = tests[u][k], tests[j][k]
    at = collections.defaultdict(list); [at[x["m"].id].append(j) for j, t in enumerate(tests) for x in t.values()]
    used = {k: len(v) for k, v in at.items() if v}; near = [abs(a - b) for v in at.values() for a, b in zip(sorted(v), sorted(v)[1:])]; print("moments again after", sorted(near)[:8], "tests")
    os.makedirs(OUT, exist_ok=True); [os.remove(f"{OUT}/{f}") for f in os.listdir(OUT) if f.startswith("t") and f.endswith(".txt")]; size = 0
    for f in range(0, need, PER): s = "\n".join(line(tests[i][k]) for i in range(f, min(need, f + PER)) for k in "BPDKS"); open(f"{OUT}/t{f // PER:02d}.txt", "w").write(s); size += len(s)
    json.dump(dict(days=DAYS, more=MORE, per=PER, letters=AB), open(M.REPO + "/lib/readTheGame/pack.json", "w")); print("moments used", len(used), "twice", sum(v > 1 for v in used.values()), "KB", size // 1024, "a file", size // 1024 * PER // need)
    print("where from", collections.Counter(x["m"].m["src"] for t in tests for x in t.values())); import pickle; os.environ.get("KEEP") and pickle.dump(tests, open(os.environ["KEEP"], "wb"))
if __name__ == "__main__": main()
