"""Real tracked moments -> four of the rounds. python tools/read-the-game/build.py   writes public/read-the-game/real-P.txt, K, S, N and lib/readTheGame/pack.json
P the pass, K the keeper, S lights out, N what happens next. A moment must pass ask.good(). A line is one question, two letters a number, about 1.5 KB."""
import re, os, sys, json, math, collections, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import model as M, ask
OUT = M.REPO + "/public/read-the-game"; MOST = 40; AB = "".join(chr(c) for c in range(35, 126) if chr(c) not in "\\`|,"); N = len(AB)      # 87 safe letters
two = lambda v: (lambda k: AB[k // N] + AB[k % N])(int(min(N * N - 1, max(0, round(v * 10) + 400)))); one = lambda v: AB[int(min(N - 1, max(0, v)))]
SRC = {"dfl": "D", "skillcorner": "S"}; TASTE = {"dfl": .35, "skillcorner": .0}      # professional matches only (Harry, 21 Oct 2026): no university games, and the screen says "the pro"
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
    f = [k, m.m["comp"], proper(m.m["match"]), str(m.m["minute"]), SRC[m.m["src"]], m.m["outcome"] if m.m["what"] == "shot" else "Corner", (m.m.get("body") or "") + "~" + (m.m.get("player") or ""), f"{q['t']:.2f}", f"{q['go']:.2f}", str(q["man"]), men, ball, two(e[0]) + two(e[1]) + (one(z * 12) if z is not None else "")]
    if k in "DK": a, b = grid(q); f += [str(q["n"]), two(q["c"][0]) + two(q["c"][1]), a, b, str(round(q["pro"] * 100)), "%d,%.2f,%.2f" % (lp["to"], lp["got"], lp["top"]) if lp else ""]
    if k == "P": f += [str(q["to"]), "%.2f,%.2f" % (lp["got"], lp["top"]), ",".join(f"{i}:{p}:{w}" for i, (p, w) in q["mark"].items())]
    if k == "S": f += [",".join(map(str, q["find"])), two(q["c"][0]) + two(q["c"][1])]
    assert not any("|" in x or "\n" in x for x in f), f[:5]; return "|".join(f)
def lost(q):
    """The tracking has the ball off the pitch where it cannot be: only a throw-in or a corner may start a step outside."""
    b = q["m"].ball[:21]; o = np.maximum.reduce([-b[:, 0], b[:, 0] - 68, -b[:, 1]]); f = int(round(q["t"] / q["m"].dt)); return o.max() > 2 or (o[max(1, f - 3):] > .3).any()
def main():
    A = [m for m in M.load() if m.m["src"] in SRC]; used, size, out = set(), 0, collections.Counter()
    for f in os.listdir(OUT):
        if re.match(r"(t\d\d|real-\w)\.txt$", f): os.remove(f"{OUT}/{f}")
    pool = {k: [dict(q, m=m) for m in A for q in fn(m)[:1]] for k, fn in ask.KINDS.items()}
    for k, L in sorted(pool.items(), key=lambda x: sum(ask.good(q) is True for q in x[1])):      # the scarce kind picks first; no moment twice in the whole game
        fine = []
        for q in L:
            w = "the tracking lost the ball" if lost(q) else ask.good(q)
            if w is not True: out[f"{k} {w}"] += 1
            elif q["m"].id not in used: fine.append(q)
        fine.sort(key=lambda q: -(q["fair"] + TASTE[q["m"].m["src"]]))
        if k == "N":                                               # a third goals, a third saves, a third the rest: no lucky button
            by = collections.defaultdict(list); [by[{"Goal": 0, "Saved": 1}.get(q["end"], 2)].append(q) for q in fine]; n = min(MOST // 3 + 1, *map(len, by.values())); fine = [q for t in zip(*[by[i][:n] for i in range(3)]) for q in t]
        take = fine[:MOST]; used |= {q["m"].id for q in take}; text = "\n".join(line(q) for q in take); open(f"{OUT}/real-{k}.txt", "w").write(text); size += len(text)
        print(k, len(L), "asked,", len(fine), "good,", len(take), "kept,", collections.Counter(q["m"].m["src"] for q in take))
    json.dump(dict(letters=AB), open(M.REPO + "/lib/readTheGame/pack.json", "w")); print(size // 1024, "KB"); [print("  out:", k, n) for k, n in sorted(out.items())]
if __name__ == "__main__": main()
