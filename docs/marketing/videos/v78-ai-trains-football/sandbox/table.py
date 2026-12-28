"""python3 table.py W   every checkpoint against the untrained team, against every other checkpoint of the same coach, and team A against team B at every stage. 100 matches a pair, half from each end. Writes W/table.json after every pair, and carries on from there when it is started again"""
import json, sys
from make import Work
from play import play
w = Work(sys.argv[1]); T = ['g0', 'g1000', 'g3000', 'g10000', 'g20000', 'g30000', 'g50000']; N = 50; J = w.d / 'table.json'; out = json.loads(J.read_text()) if J.exists() else {}


def pair(name, a, b, k):
    if name in out: return out[name]
    x, y = play(a, b, N, k)[0], play(a, b, N, k + 1, swap=True)[0]; m = lambda q: (x[q] + y[q]) / 2; l = lambda q: [round((x[q][i] + y[q][i]) / 2, 2) for i in (0, 1)]
    out[name] = dict(won=round(100 * m('win')), drew=round(100 * m('draw')), lost=round(100 * m('loss')), goals=l('goals'), shots=l('shots'), passes=l('passes'), possession=l('possession')); J.write_text(json.dumps(out, indent=1)); return out[name]


k = 500
for s in (0, 1):
    print(f'\nTEAM {"AB"[s]}: the row against the column. won% (goals for - against)'); print('          ' + ''.join(f'{t:>18}' for t in T[:-1]))
    for i, a in enumerate(T[1:], 1):
        r = []
        for b in T[:i]: q = pair(f'{"AB"[s]} {a} {b}', w.pair(a)[s], w.pair(b)[s], k); k += 2; r.append(f'{q["won"]}% ({q["goals"][0]}-{q["goals"][1]})')
        print(f'{a:<10}' + ''.join(f'{x:>18}' for x in r), flush=True)
print('\nTEAM A against TEAM B at every stage')
for t in T: q = pair(f'A-B {t}', *w.pair(t), k); k += 2; print(t, q, flush=True)
