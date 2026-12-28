"""The six real meetings. Each is played ONCE, with luck numbers fixed on 28 Dec 2026 before either brain was finished, and the result is written down and never played again.
python3 matches.py claude_dir chatgpt_dir results_dir     (plays whatever is ready and not played yet; the final only when the first five are done)"""
import json, os, pickle, sys, time, numpy as np
from play import play, crossbar, head_start
SEED = {'1v1': 101, 'bar': 102, '3v3': 103, 'dark': 104, '5v5': 105, '11v11': 106}; FIVE = ['1v1', 'bar', '3v3', 'dark', '5v5']


def toss(seed): return int(np.random.default_rng(seed).integers(2))


def one_match(stage, A, B):
    s = SEED[stage]; first = toss(s); o, r, F = play(stage, f'{A}/{stage}_final.pt', f'{B}/{stage}_final.pt', 1, s, film=True, decide=True, first=first); r = r[0].tolist()
    return dict(stage=stage, seed=s, kick_off=first, score=r, toss=r[0] == r[1], won=toss(s + 1000) if r[0] == r[1] else int(r[1] > r[0]), numbers=o), F


def bar(A, B):
    s = SEED['bar']; r = np.random.default_rng(s); spots = [[float(a), float(b)] for a, b in zip(r.uniform(13, 19, 200), r.uniform(-3, 3, 200))]; K = [crossbar(f'{d}/bar_final.pt', spots, s, film=True) for d in (A, B)]; sc = [0, 0]; n = 0
    while n < 10 or (sc[0] == sc[1] and n < 200):
        for t in (0, 1): sc[t] += int(K[t][0][n])
        n += 1
    return dict(stage='bar', seed=s, kicks=n, hits=[[bool(x) for x in K[t][0][:n]] for t in (0, 1)], missed_by=[[round(float(x), 2) for x in K[t][1][:n]] for t in (0, 1)], score=sc, toss=sc[0] == sc[1], won=int(sc[1] > sc[0]), spots=spots[:n]), [(k[2][0][:, :n], k[2][1][:n]) for k in K]


def final(A, B, lights):
    """two halves of 3 minutes, ends swapped, the other side kicks off after the break; a level match goes on until the next goal"""
    s = SEED['11v11']; h = head_start(lights); first = toss(s); a, b = f'{A}/11v11_final.pt', f'{B}/11v11_final.pt'
    o1, r1, F1 = play('11v11', a, b, 1, s, film=True, first=first, head=h, secs=180); o2, r2, F2 = play('11v11', a, b, 1, s + 1, film=True, decide=True, swap=True, first=1 - first, head=tuple(r1[0].tolist()), secs=180)
    r = r2[0].tolist(); return dict(stage='11v11', seed=s, kick_off=first, head_start=h, half_time=r1[0].tolist(), score=r, toss=r[0] == r[1], won=toss(s + 1000) if r[0] == r[1] else int(r[1] > r[0]), numbers=[o1, o2]), F1 + F2


if __name__ == '__main__':
    A, B, OUT = sys.argv[1:4]; os.makedirs(OUT, exist_ok=True); P = f'{OUT}/results.json'; D = json.load(open(P)) if os.path.exists(P) else {}
    for st in [*FIVE, '11v11']:
        if st in D or not all(os.path.exists(f'{d}/{st}_final.pt') for d in (A, B)) or (st == '11v11' and not all(q in D for q in FIVE)): continue
        r, F = bar(A, B) if st == 'bar' else final(A, B, [D[q]['won'] for q in FIVE]) if st == '11v11' else one_match(st, A, B)
        pickle.dump(F, open(f'{OUT}/{st}.film', 'wb')); r['played'] = time.strftime('%Y-%m-%d %H:%M UTC', time.gmtime()); D[st] = r; json.dump(D, open(P, 'w'), indent=1); print(st, {k: v for k, v in r.items() if k in ('score', 'won', 'toss', 'kicks', 'half_time', 'head_start')})
