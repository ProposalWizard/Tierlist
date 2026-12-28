"""How good are they against each other, at every save point? Real matches between the two brains as they were at that moment.
python3 meet.py teamA_dir teamB_dir out.json [--games 100]   wins = real wins in every 100 meetings, the number on the board (they do not add up to 100, the rest are draws). share = a draw counts half for each; not shown.
Also keeps, for every save point, what they did (goals, passes, tackles). Runs again only for what is new."""
import json, os, sys, re, numpy as np, torch
from pitch import ORDER
from play import play, crossbar
from train_plan import PLAN
A, B, OUT = sys.argv[1:4]; N = int(sys.argv[sys.argv.index('--games') + 1]) if '--games' in sys.argv else 100
D = json.load(open(OUT)) if os.path.exists(OUT) else {}
done = 0
for st in ORDER:
    tags = [f for f in os.listdir(A) if re.fullmatch(st + r'_(g\d+|final)\.pt', f) and os.path.exists(f'{B}/{f}')]
    num = lambda f: torch.load(f'{A}/{f}', weights_only=True)['games']          # the true number when it was saved
    last = -1
    for f in sorted(tags, key=lambda f: PLAN[st][0] if 'final' in f else int(re.search(r'_g(\d+)', f)[1])):
        k = f[:-3]; g = num(f)
        if g == last: continue
        last = g
        if k in D and ('wins' in D[k] or st == 'bar'): continue
        if st == 'bar':
            r = np.random.default_rng(5); sp = np.stack([r.uniform(13, 19, 1000), r.uniform(-3, 3, 1000)], 1); h = [round(float(crossbar(f'{q}/{f}', sp, 4)[0].mean()), 4) for q in (A, B)]
            D[k] = dict(stage=st, games=g, total=done + g, hits=h, share=[round(100 * x) for x in h])
        else:
            n = max(20, N // (3 if st == '11v11' else 1)) // 2; a, ra, _ = play(st, f'{A}/{f}', f'{B}/{f}', n, 11); b, rb, _ = play(st, f'{A}/{f}', f'{B}/{f}', n, 12, swap=True); m = lambda q: [round((x + y) / 2, 2) for x, y in zip(a[q], b[q])]
            w = (a['win'] + b['win']) / 2 + (a['draw'] + b['draw']) / 4; dr = (a['draw'] + b['draw']) / 2; wa = (a['win'] + b['win']) / 2; D[k] = dict(stage=st, games=g, total=done + g, meetings=2 * n, wins=[round(100 * wa), round(100 * (1 - dr - wa))], share=[round(100 * w), 100 - round(100 * w)], draws=round(dr, 2), **{q: m(q) for q in ('goal', 'shot', 'passed', 'won', 'saved', 'kicked', 'possession', 'near5')})
        json.dump(D, open(OUT, 'w'), indent=0); print(k, D[k], flush=True)
    done += PLAN[st][0]
