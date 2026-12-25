"""The last chapter picks itself. python3 chapter.py W coachA.py coachB.py   (also run by: make.py W go) -> prints it, and writes W/chapter.json for the draft
The rules it follows were written before the two real teams played one game: kit/1-THE-LAST-CHAPTER.md. It finds, it never invents.
1. A MAN IN GOAL: for each team and stage, where the deepest man stands, how long he stays, shots stopped near the goal, goals let in. The first stage where he clearly is there, and is there at every later stage too.
2. ORDER OR DISCOVERY: does the coach's own file pay for a man at home, or ask for one? Then he was told. Only if it does neither may the film say nobody told him.
3. If there is no man in goal: the biggest change in the play from 10,000 games to the last stage.
4. YOUNGER SELF: every team against its own 10,000 games self."""
import importlib.util, json, re, sys, numpy as np, torch
from pathlib import Path
from make import Work
from moments import find, bounced
from play import play
from pitch import SUB

FPS, N, SEED = 30, 64, 77                                   # matches watched at every stage, and their fixed number
NEAR = 8.                                                   # at home: within 8 m of the middle of his own goal
HOME, MORE, STAY, STOPS = .30, 1.5, 2.5, .5                 # clearly there: home for 30% of the time the ball is in the other half, 1.5 times as much as at 1,000 games, 2.5 s at a time, and a shot stopped every second match
PAYS = .02                                                  # a coach pays for it: 8 seconds at home are worth at least 2% of a goal more than 8 seconds up the pitch
ASK = r'\b(goal ?keep\w*|keeper|goalie|stay(s|ing)? (at )?(home|back|behind)|(leave|keep|hold|left)\w* (one|a man|a player|someone|somebody)\b[^.]{0,20}\b(back|behind|home)|one (man |player )?(back|behind|home)|last man|sweeper|(guard|protect|cover)\w* (the |our |their |own )*goal|defensive cover|goal ?side|deepest)\b'


def runs(m, least=1): d = np.diff(np.concatenate([[0], m.astype(int), [0]])); return [(a, b) for a, b in zip(np.flatnonzero(d == 1), np.flatnonzero(d == -1)) if b - a >= least]


def look(films, M):
    """per match and team: every number the choice is made from. Arrays (matches, 2)"""
    K = ('depth', 'home', 'stay', 'stops', 'let_in', 'goals', 'passes', 'pass_m', 'after_pass', 'walls', 'crowd', 'apart', 'ahead', 'ball_s', 'flat'); o = {k: np.full((len(films), 2), np.nan) for k in K}
    for i, f in enumerate(films):
        F = np.asarray(f['frames'], np.float32); P = F[:, :12].reshape(-1, 6, 2); B = F[:, 24:26]; own = F[:, 26].astype(int); d = np.sqrt(((P - B[:, None]) ** 2).sum(-1)); ev = f['events']
        for t in (0, 1):
            s = (1 if t == 0 else -1) * (-1 if f['swap'] else 1); p = P[:, 3 * t:3 * t + 3] * [s, 1]; b = B[:, 0] * s; far = b > 0; g = np.sqrt((p[..., 0] + 20) ** 2 + p[..., 1] ** 2); at = g < NEAR; v = lambda k, x: o[k].__setitem__((i, t), x)
            if far.any(): v('depth', np.median(p[far, :, 0].min(1) + 20)); v('home', at[far].any(1).mean()); v('ahead', ((p[..., 0] - b[:, None]) > 6).any(1).mean())
            L = [(z - a) / FPS for m in range(3) for a, z in runs(at[:, m], 15)]; v('stay', np.mean(L) if L else 0)
            ps = [e for e in ev if e[1] == 'pass' and e[2] // 3 == t]; gl = [e for e in ev if e[1] == 'goal' and e[2] == t]; mine = [e for e in gl if not e[3]['own']]
            v('stops', sum(x['kind'] == 'save' and x['match'] == i and x['who'] // 3 == t for x in M)); v('let_in', sum(e[1] == 'goal' and e[2] != t for e in ev)); v('goals', len(gl)); v('passes', len(ps)); v('walls', sum(bounced(B, own, e[0]) for e in ps))
            if mine: v('after_pass', np.mean([e[3]['assist'] >= 0 for e in mine]))
            pl = [x['plen'] for x in M if x['match'] == i and x['kind'] == 'goal_pass' and x['team'] == t];  v('pass_m', np.mean(pl)) if pl else None
            v('crowd', (d[:, 3 * t:3 * t + 3] < 4).sum(1).mean()); q = p; v('apart', np.mean([np.sqrt(((q[:, a] - q[:, c]) ** 2).sum(-1)).mean() for a, c in ((0, 1), (0, 2), (1, 2))])); has = (own >= 0) & (own // 3 == t); v('ball_s', np.mean([(z - a) / FPS for m in range(3) for a, z in runs(own == 3 * t + m)] or [0]))
            v('flat', 0)
    return o


SAY = dict(stops=('stops {b} shots a match near its goal. At {k}: {a}', 1), let_in=('lets in {b} goals a match. At {k}: {a}', 1), passes=('finds {b} passes a match. At {k}: {a}', 1), after_pass=('scores {b} of its goals straight after a pass. At {k}: {a}', '%'), walls=('plays {b} passes a match off the wall. At {k}: {a}', 1),
           crowd=('has {b} men round the ball. At {k}: {a}', 1), apart=('stands {b} metres apart. At {k}: {a}', 0), ahead=('has a man up front {b} of the time. At {k}: {a}', '%'), ball_s=('holds the ball for {b} seconds. At {k}: {a}', 1), home=('leaves a man home when the ball is away: {b}. At {k}: {a}', '%'), stay=('keeps its last man home {b} seconds at a time. At {k}: {a}', 1))
num = lambda v, u: f'{100 * v:.0f}%' if u == '%' else f'{v:.{u}f}'


def change(a, b, k):
    """the biggest change in one team's play: measured against how much matches differ from each other (d), at least a quarter more or less than it was, and far outside chance"""
    out = []
    for q, (txt, u) in SAY.items():
        for t in (0, 1):
            x, y = (z[q][:, t][~np.isnan(z[q][:, t])] for z in (a, b))
            if min(len(x), len(y)) < 12: continue
            sd = np.sqrt((x.var(ddof=1) + y.var(ddof=1)) / 2) + 1e-6; df = y.mean() - x.mean(); z = df / np.sqrt(x.var(ddof=1) / len(x) + y.var(ddof=1) / len(y) + 1e-9); rel = abs(df) / max(abs(x.mean()), 1e-6)
            if abs(z) > 4 and rel > .25: out.append(dict(team=t, what=q, was=round(float(x.mean()), 3), now=round(float(y.mean()), 3), d=round(float(abs(df) / sd), 2), z=round(float(z), 1), words=txt.format(a=num(x.mean(), u), b=num(y.mean(), u), k=k)))
    return sorted(out, key=lambda r: -r['d'])


def told(path, w, t, T=8.):
    """does this coach pay for a man at home? Real play of its own last team, the same 8 seconds twice, everything the same but one man: he runs home and stays, or he goes up the pitch, ahead of the ball. What does its own reward pay the team?"""
    from pitch import Pitch, OBS
    from brain import load_team
    src = Path(path).read_text(); hits = [f'line {i + 1}: {l.strip()[:150]}' for i, l in enumerate(src.splitlines()) if re.search(ASK, l, re.I)]
    sp = importlib.util.spec_from_file_location('coach_probe', path); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
    n = 1024; torch.manual_seed(5); teams = [load_team(p)[0] for p in w.pair(w.best())]; teams = teams if t == 0 else teams[::-1]; p = Pitch(n, 5, stagger=True); E = []; k = int(T * FPS / SUB)
    for i in range(25 + k):
        o = torch.from_numpy(p.observe()); x = torch.cat([q.act(o[:, 3 * j:3 * j + 3].reshape(-1, OBS), .5)[0].view(n, 3, 3) for j, q in enumerate(teams)], 1).numpy(); e, *_ = p.step(x[..., 0], x[..., 1], x[..., 2])
        if i >= 25: E.append({a: v.copy() for a, v in e.items()})
    who = E[0]['pos'][..., 0].argmin(1); R = np.arange(2 * n); side = np.where(E[0]['pos'][R, who, 1] > 0, 1, -1)       # the man who stands deepest at the start of the 8 seconds
    ok = np.stack([(e['ball'][:, 0] > -4) & (e['has_ball'][R, who] < .5) & (e['goal'] + e['conceded'] < .5) & (np.abs(e['ball'][:, 0] - e['ball_before'][:, 0]) < 8) for e in E]).all(0)[:n]; pay = {}
    for prog in (.1, .5, .9):
        tot = {}
        for v in ('home', 'up'):
            c = m.Coach(); y = 0.; at = E[0]['pos_before'][R, who].copy(); goalto = np.stack([np.full(2 * n, -17.), side * 1.], 1) if v == 'home' else None
            for e in E:
                q = {a: z.copy() for a, z in e.items()}; to = goalto if v == 'home' else np.stack([np.clip(e['ball'][:, 0] + 4, 0, 14), np.where(e['ball'][:, 1] > 0, -8., 8.)], 1); st = to - at; r = np.sqrt((st ** 2).sum(-1, keepdims=True)); q['pos_before'][R, who] = at; at = at + st / np.maximum(r, 1e-6) * np.minimum(r, 1.2); q['pos'][R, who] = at
                y = y + np.asarray(c.reward(q, prog), np.float64).reshape(2 * n, 3).sum(1)
            tot[v] = y
        c = m.Coach(); g = {a: np.zeros_like(z) for a, z in E[0].items()}; g.update({a: E[0][a].copy() for a in ('pos', 'pos_before', 'opp', 'ball', 'ball_before', 'battery')}); h = {a: z.copy() for a, z in g.items()}; h['goal'] = np.ones(2 * n, np.float32); one = float((np.asarray(m.Coach().reward(h, prog)) - np.asarray(m.Coach().reward(g, prog))).sum(1).mean())
        pay[prog] = float((tot['home'] - tot['up'])[:n][ok].mean() / max(one, 1e-6)) if ok.sum() >= 8 else None
    best = max((v for v in pay.values() if v is not None), default=0.)
    return dict(pays={str(a): None if v is None else round(v, 3) for a, v in pay.items()}, cases=int(ok.sum()), asks=hits, order=bool(best >= PAYS or hits))


def main(w, files):
    tags = [t for t in w.tags() if int(t[1:]) >= 1000]; names = [torch.load(p, weights_only=True) for p in w.pair(w.best())]; nm = [q['name'] for q in names]; keep = {}; tab = {}; old = 'g10000' if 'g10000' in tags[:-1] else tags[max(0, len(tags) - 3)]; f = lambda v: round(float(np.nanmean(v)), 2) if not np.isnan(v).all() else None
    print(f'{N} matches at every stage. Team by team: deepest man (metres from his goal line, ball in the other half) | home % | seconds at a time | shots stopped a match | goals let in')
    for t in tags:
        fl = play(*w.pair(t), N, SEED, film=True)[2]; o = keep[t] = look(fl, find(fl)); tab[t] = [{k: f(o[k][:, s]) for k in o if k != 'flat'} for s in (0, 1)]
        print(f'{int(t[1:]):7,} ' + ' || '.join(f"{nm[s]}: {z['depth']:4.1f} m | {100 * z['home']:3.0f}% | {z['stay']:4.1f} s | {z['stops']:4.2f} | {z['let_in']:4.2f}" for s, z in enumerate(tab[t])), flush=True)
    there = lambda t, s: (z := tab[t][s])['home'] >= HOME and z['home'] >= MORE * tab[tags[0]][s]['home'] and z['stay'] >= STAY and z['stops'] >= STOPS; first = [None, None]
    for s in (0, 1):
        for t in reversed(tags):
            if not there(t, s): break
            first[s] = t
    keepers = []
    for s in (0, 1):
        if first[s]:
            k = told(files[s], w, s) if len(files) == 2 else None
            keepers.append(dict(team=s, stage=first[s], **(dict(told=k) if k else {}), kind='unknown' if not k else 'order' if k['order'] else 'discovery'))
    ch = change(keep[old], keep[tags[-1]], f'{int(old[1:]):,}'); me = []
    for s in (0, 1):
        new, was = w.pair(tags[-1])[s], w.pair(old)[s]; a, b = play(new, was, 200, 9)[0], play(new, was, 200, 10, swap=True)[0]; m = lambda k: round((a[k] + b[k]) / 2, 3); me.append(dict(team=s, new=tags[-1], old=old, matches=400, won=m('win'), drew=m('draw'), lost=m('loss'), goals=[round((a['goals'][i] + b['goals'][i]) / 2, 2) for i in (0, 1)]))
    late = [k for k in keepers if int(k['stage'][1:]) > int(old[1:])]; pick = next((k for q in ('discovery', 'order', 'unknown') for k in late if k['kind'] == q), None)
    out = dict(old=old, stages=tab, keepers=keepers, changes=ch[:8], younger=me, chapter={**pick, 'kind': 'keeper', 'why': pick['kind']} if pick else dict(kind='change', **ch[0]) if ch else dict(kind='younger')); (w.d / 'chapter.json').write_text(json.dumps(out, indent=1))
    print()
    for k in keepers: print(f"A man in goal: {nm[k['team']]}, from {int(k['stage'][1:]):,} games on. {dict(order='ITS COACH ASKED FOR IT, so the film says that', discovery='Nobody told them: the coach does not pay for it and does not mention it', unknown='NOT CHECKED if the coach asked for it')[k['kind']]}. {k.get('told', '')}")
    if not keepers: print('No clear man in goal in either team.')
    print(f'\nBiggest changes from {int(old[1:]):,} to {int(tags[-1][1:]):,} games:'); [print(f"  {nm[c['team']]} {c['words']}   (size {c['d']})") for c in ch[:5]] or print('  none that is clear')
    print('\nEach team against its younger self:'); [print(f"  {nm[m['team']]} at {int(m['new'][1:]):,} against itself at {int(m['old'][1:]):,}, {m['matches']} matches: won {100 * m['won']:.0f}%, drew {100 * m['drew']:.0f}%, lost {100 * m['lost']:.0f}%, goals {m['goals'][0]} - {m['goals'][1]}") for m in me]
    print('\nTHE LAST CHAPTER:', out['chapter']['kind'].upper(), {k: v for k, v in out['chapter'].items() if k not in ('told', 'kind')})


if __name__ == '__main__': main(Work(sys.argv[1]), sys.argv[2:4])
