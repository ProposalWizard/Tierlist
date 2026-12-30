"""The tools that turn save points into shots. A story file (story_test.py) says which moments, in which order, with which words.
All numbers on the scoreboard come from the data: the attempt from the save point, the shares from meet.py, the clock and score from the match itself."""
import json, os, subprocess, sys, hashlib, numpy as np
from pathlib import Path
from play import play, crossbar
from scout import scout
from filmtool import cut, kick, save
from train_plan import PLAN
H = Path(__file__).resolve().parent; NAMES = ['CLAUDE', 'CHATGPT']
HERO = ['Claudio', 'Chad']      # the names of the two players: change them here and nowhere else (the board keeps the names of the AIs)


class Film:
    def __init__(s, A, B, meet, out, size=(1280, 720), test=''):
        s.A, s.B, s.D, s.test, s.size = A, B, json.load(open(meet)), test, size; s.dir = Path(out); s.dir.mkdir(parents=True, exist_ok=True); s.seg = []; s.lights = [-1] * 5; s.cache = {}; s.wrote = set(); s.music = []; s.room = 0

    def lead(s, stage, won):
        """how the points stand after this one, in words"""
        i = ('1v1', 'bar', '3v3', 'dark', '5v5').index(stage); L = [*s.lights[:i], won]; n = [L.count(0), L.count(1)]; w = int(n[1] > n[0])
        return f"It's *{n[0]} - {n[1]} on points*." if n[0] == n[1] else f'+{HERO[w]}+ leads *{max(n)} - {min(n)} on points*.'

    # ---- finding
    def look(s, tag, games=32, seed=1, **k):
        q = (tag, games, seed, str(k))
        if q not in s.cache: s.cache[q] = scout(s.A, s.B, tag, games, seed, **k)
        return s.cache[q]

    def find(s, tag, kind, ok=lambda e, f: True, nth=0, **k):
        """the nth best moment of this kind: (film, event)"""
        out, F = s.look(tag, **k); hit = [(e, next(f for sw, i, f in F if (sw, i) == (e[3], e[4]))) for e in out if e[0] == kind]; hit = [(e, f) for e, f in hit if ok(e, f)]
        if len(hit) <= nth: raise LookupError(f'{tag}: no "{kind}" number {nth} (found {len(hit)}). Kinds: {sorted({e[0] for e in out})}')
        return hit[nth][1], hit[nth][0]

    # ---- shots
    def now(s): return sum(q['secs'] for q in s.seg)

    def board(s, tag, **k):
        d = s.D[tag]; b = dict(n=d['total'], share=d['hits'] and d['share'] if d['stage'] == 'bar' else d['wins'], lights=list(s.lights)); b['shareWord'] = 'HIT THE BAR' if d['stage'] == 'bar' else 'WINS'
        if d['total'] == 0 and d['stage'] == '1v1': b['share'] = None
        return b | k

    def add(s, tag, film, a, z, secs, says=(), o=None, board=None, prev=None, length=None, ghosts=None, **q):
        """film frames a..z; the match file is cut around it"""
        a, z = int(a), int(min(z, len(film['frames']) - 1)); name = tag + '-' + hashlib.md5(film['frames'][a:z + 1].tobytes() + str(prev).encode() + (json.dumps(ghosts).encode() if ghosts else b'')).hexdigest()[:9]
        if name not in s.wrote:
            d = cut(film, a, z + 1); d['prev'] = prev; d |= dict(ghosts=ghosts) if ghosts else {}
            if film.get('solo') is not None: d['solo'] = film['solo']
            save(d, s.dir / f'{name}.json'); s.wrote.add(name)
        b = s.board(tag, **(board or {})); b.setdefault('secs', round(((length or (len(film['frames']) - 1) / 30) * 30 - a) / 30, 3)); w = []
        for y in says: y = dict(y); y.setdefault('t0', .3); y.setdefault('t1', secs); w.append(y)
        for p, y in zip(w, w[1:]): p['t1'] = min(p['t1'], round(y['t0'] - .08, 2))            # one line at a time
        for g in ('goal', 'bar'):
            if q.get(g) is not None: q[g] = int(q[g]) - a
        if q.get('goal') is not None:                       # the score changes when the ball is in
            fr = film['frames']; K = film['k']; q['after'] = [int(v) for v in fr[min(len(fr) - 1, q['goal'] + a + 8), 8 * K + 4:8 * K + 6]]
        s.seg.append(dict(match=name, **{'from': 0, 'to': z - a}, secs=round(secs, 3), stage=film['stage'], o=dict(cam='tv') | (o or {}), says=w, hud=dict(names=NAMES, hero=HERO, room=s.room, test=s.test, board=b), **q)); return s.seg[-1]

    def goal(s, tag, film, e, before=8., after=2.6, says=(), o=None, push=True, **q):
        """the seconds before a goal at normal speed, then what it does to them"""
        t = e[2]; K = film['k']; a = max(0, t - before * 30); team = e[5]['team']; q.setdefault('drop', [e[5]['by']] if e[0] == 'own goal' and e[5]['by'] >= 0 else [k for k in range(2 * K) if (k >= K) != (team == 1)]); lead = (t - a) / 30 / q.get('speed', 1)
        cam = dict(push=dict(at=round(lead - .7, 2), len=.9, amt=.2 if e[5].get('from_m', 0) > 11 else .5 if K < 4 else .42)) if push else {}
        return s.add(tag, film, a, t + 1, lead + after, says, cam | (o or {}), goal=t, who=team, own=e[0] == 'own goal', **q)

    def jump(s, a, b, secs=2.4, says=(), via=(), film=None, land=None):
        """washed-out fast forward from save point a to b: real football from b, eight times too fast, while the counter and the shares roll"""
        A, B = s.D[a], s.D[b]; film = film or s.look(b, 8, 77)[1][0][2]; steps = [A, *[s.D[v] for v in via], B]; T = np.linspace(.15, land or secs - .3, len(steps)); sh = lambda x: x['share'] if x['stage'] == 'bar' else x['wins']; C = [[round(float(t), 2), x['total']] for t, x in zip(T, steps)]; SH = [[0, sh(A) if A['total'] else None]] + [[round(float(t), 2), sh(x)] for t, x in zip(T[1:], steps[1:])]
        BD = dict(count=C, shares=SH, clock=0, noscore=True)
        if s.D[b]['stage'] == 'bar': K, z, gh = s.kickers(steps, T, secs); return s.add(b, K, 0, z, secs, says, dict(cam='half'), board=BD, speed=2, ff=1, crowd=1, ghosts=gh)
        n = int(secs * 30); K = film['k']; G = [q[2] for q in s.look(b, 8, 77)[1] if q[2] is not film][:6]; at = lambda g, v: g['frames'][min(len(g['frames']) - 1, 30 + 8 * v)]; r2 = lambda x: round(float(x), 2)      # the other matches of the same save point, all at once
        gh = dict(p=[[[int(k >= K), r2(x[2 * k]), r2(x[2 * k + 1]), r2(np.arctan2(-x[4 * K + 2 * k + 1], x[4 * K + 2 * k]))] for g in G for x in [at(g, v)] for k in range(2 * K)] for v in range(n + 1)], b=[[[r2(x[8 * K]), r2(x[8 * K + 2]), r2(x[8 * K + 1]), 0] for g in G for x in [at(g, v)]] for v in range(n + 1)])
        return s.add(b, film, 30, min(30 + int(secs * 240), len(film['frames']) - 2), secs, says, board=BD, speed=8, ff=1, crowd=1, ghosts=gh)

    def kickers(s, steps, T, secs, each=84):
        """hundreds of real kicks at once: every wave comes from its own save point, and as many of them hit the bar as the board says. One of each solid, the rest see-through. Returns film, last frame, ghosts"""
        n = int(secs * 30); P = [[] for _ in range(n + 1)]; B = [[] for _ in range(n + 1)]; r = np.random.default_rng(3); r2 = lambda x: round(float(x), 2); solid = [[], []]; e = [0., *[float(t) for t in T[1:]], secs]; NAME = {q['total']: t for t, q in s.D.items() if q['stage'] == 'bar'}; made = 0
        for w, q in enumerate(steps):
            v0, v1 = int(e[w] * 30), int(e[w + 1] * 30); m = max(20, int(each * (v1 - v0) / 30)); sp = [[float(a), float(b)] for a, b in zip(r.uniform(13, 19, 5 * m), r.uniform(-3, 3, 5 * m))]
            for t in (0, 1):
                K = s.kicks(NAME[q['total']], t, sp, 5 + w); H = [k for k in K if k[1]]; X = [k for k in K if not k[1]]; h = min(len(H), round(m * q['share'][t] / 100)); use = H[:h] + X[:m - h]; use = [use[i] for i in r.permutation(len(use))]; made += len(use)
                solid[t] += [k[0]['frames'][:k[3] + 14] for k in use[:2]]
                for i, (f, hit, _, at) in enumerate(use[2:]):
                    v = v0 - (18 if w == 0 else 6) + int(i / m * (v1 - v0)); fr = f['frames']
                    for j in range(0, at + 16, 2):
                        if 0 <= v + j // 2 <= n and j < len(fr): x = fr[j]; P[v + j // 2].append([t, r2(x[0]), r2(x[1]), r2(np.arctan2(-x[3], x[2]))]); B[v + j // 2].append([r2(x[4]), r2(x[6]), r2(x[5]), int(hit and j >= at)])
        L = 2 * n + 2; a, b = [np.concatenate(x)[:L] for x in solid]; a, b = [np.concatenate([x, np.repeat(x[-1:], L - len(x), 0)]) for x in (a, b)]; fr = np.zeros((L, 16), np.float32); fr[:, :2] = a[:, :2]; fr[:, 2:4] = b[:, :2]; fr[:, 4:6] = a[:, 2:4]; fr[:, 6:8] = b[:, 2:4]; fr[:, 8:11] = a[:, 4:7]; fr[:, 11] = -1
        for v in range(n + 1): B[v].append([r2(b[2 * v, 4]), r2(b[2 * v, 6]), r2(b[2 * v, 5]), 0])
        print(f'crowd: {made} real kicks, up to {max(map(len, P))} at once'); return dict(stage='bar', k=1, teams=[dict(name=x) for x in NAMES], swap=False, score=[0, 0], events=[], frames=fr), 2 * n, dict(p=P, b=B)

    def banner(s, tag, film, text="THIS ONE'S FOR A POINT", o=None, **q):
        """everything stops: from here it counts"""
        return s.add(tag, film, 0, 60, 1.5, [], o, banner=text, speed=1e-4, **q)

    def meeting(s, stage, res, F, light, says=None, show=None, last=5., cel=1.9, lead=4.5, start=(), after=4.4, extra=(), near=(), face=()):
        """the one that counts, from matches.py. Normal speed for the goals in `show` (numbers from 0; without it: the first one, the one after which the winner is never caught, his last one), fast in between, then the light.
        says: {goal number: [lines, times from the goal], 'end': [lines, times from the last whistle]}"""
        says = says or {}; tag = stage + '_final'; f = F[0]; L = len(f['frames']) - 1; K = f['k']; win = res['won']; q = dict(length=60, board=dict(live=1, n=None, point='FOR A POINT', share=None)); s.banner(tag, f, **q); G = [e for e in f['events'] if e[1] == 'goal']; pos = 0; stop = L - int(last * 30)
        if show is None:
            sc = [0, 0]; safe = 0; W = [i for i, e in enumerate(G) if e[2] == win]
            for i, e in enumerate(G):
                sc[e[2]] += 1
                if sc[win] - sc[1 - win] == (2 if len(G) < 7 else 3) and not safe: safe = i
            show = sorted({0, safe, *W[-1:]} & set(range(len(G))))
        fast = lambda a, z: z - a > 20 and s.add(tag, f, a, z, float(np.clip((z - a) / 210, .7, 2.6)), quick=1, speed=round((z - a) / 30 / float(np.clip((z - a) / 210, .7, 2.6)), 3), **q)
        for i in show:
            t = G[i][0]; a = 0 if not pos and t < 300 else max(pos, t - int(lead * 30)); own = G[i][3]['own']
            if t > L - 15: continue
            fast(pos, a); w = (t - a) / 30; z = dict(push=dict(at=round(w - .1, 2), len=.8, amt=.66, k=G[i][3]['by']), hold=1.7) if i in face else None; s.add(tag, f, a, t + 1, w + cel + (1.9 if z else 0), [*(start if not pos else ()), *[dict(y, t0=round(max(.1, w + y['t0']), 2)) for y in says.get(i, [])]], z or dict(push=dict(at=round(max(0, w - .7), 2), len=.9, amt=.2 if G[i][3]['from_m'] > 11 and i not in near else .36 if G[i][3]['from_m'] > 11 else .5 if K < 4 else .42, **(dict(mid=G[i][3]['by']) if i in near and G[i][3]['from_m'] > 11 else {}))), goal=t, who=G[i][2], own=own, drop=[p for p in range(2 * K) if (p >= K) != (G[i][2] == 1)], **q)['hud']['bug'] = 1; pos = t + 7
        for a, z, w, o in extra:
            if isinstance(w, str): fast(pos, int(a * 30)); pos = int(a * 30); s.add(tag, f, pos, pos + 60, z, [], banner=w, speed=1e-4, **q); continue      # a stop: from (seconds), how long, the words
            a = max(pos, int(a * 30)); fast(pos, a); s.add(tag, f, a, int(z * 30), int(z * 30) / 30 - a / 30, w, o, **q); pos = int(z * 30)      # other moments at normal speed: from, to (seconds), lines, picture
        fast(pos, max(pos, stop)); a = max(pos, stop); w = (L - a) / 30; s.lights[light] = win
        g = s.add(tag, f, a, L, w + after, [dict(y, t0=round(max(.1, w + y['t0']), 2)) for y in says.get('end', [])], dict(push=dict(at=round(w - .7, 2), len=.9, amt=.3)) if G and G[-1][0] > L - 15 else None, goal=L, who=win, drop=[p for p in range(2 * K) if (p >= K) != (win == 1)], **q); g['after'] = list(res['score']); b = g['hud']['board']; b['lights2'] = list(s.lights); b['lights'] = [*s.lights[:light], -1, *s.lights[light + 1:]]; b['lightsT'] = round(w + .4, 2); return g

    def final(s, res, F, says, last=22., before=7., o=None):
        """the 11 v 11: one clock. Kick-off, every goal, the last seconds without a word, the end. says: dict with open, goals (a list), end"""
        q = dict(board=dict(live=1, n=None, point='THE FINAL', share=None)); base = s.D['11v11_final']; tag = '11v11_final'; n = 0; o = o or {}; hero = dict(o); seen = {}
        for h, f in enumerate(F):
            L = len(f['frames']) - 1; pos = 0; q['length'] = 180 * (2 - h); q['board']['add'] = [0, 0]; q['board']['half'] = h; goals = [e for e in f['events'] if e[1] == 'goal']; stop = L if h == 0 else L - int(last * 30); extra = h == 1 and L > 5430
            if extra: stop = max(5402, stop)
            def fast(a, z):
                if z - a > 60: s.add(tag, f, a, z, float(np.clip((z - a) / 30 / 22, .9, 3.0)), o=o, quick=1, speed=round((z - a) / 30 / float(np.clip((z - a) / 30 / 22, .9, 3.0)), 3), **q)
            def near(a, z):                                     # between goals: the hardest shots that were kept out, as they happened, one for every 40 seconds or so
                nonlocal pos; b = f['frames'][:, 88:90]; C = []
                for e in f['events']:
                    if e[1] in ('saved', 'bar') and a + 120 < e[0] < z - 60: v = float(np.hypot(*(b[max(0, e[0] - 2)] - b[max(0, e[0] - 8)])) * 5); C.append((v + 9 * (e[1] == 'bar'), e))
                got = []
                for v, e in sorted(C, key=lambda x: -x[0]):
                    if len(got) < (z - a) / 1200 and all(abs(e[0] - g[0]) > 700 for g in got): got.append(e)
                for e in sorted(got, key=lambda e: e[0]):
                    x = max(pos, e[0] - 100); fast(pos, x); lead = (e[0] - x) / 30; nm = HERO[e[2] >= 11]; seen[e[1], e[2]] = k = seen.get((e[1], e[2]), 0) + 1
                    w = 'Off the *bar*!' if e[1] == 'bar' else f'{nm} saves it!' if k == 1 else f'{nm} *again*!' if k == 2 else None
                    close = e[1] == 'saved' and k == 1; more = 75 if close else 45      # his first save is close up, so everyone sees who he has come as
                    s.add(tag, f, x, e[0] + more, lead + more / 30, [dict(t0=round(lead + .1, 2), t1=round(lead + more / 30 - .05, 2), text=w, on=None)] if w else [], dict(push=dict(at=round(max(0, lead - .9), 2), len=.8, amt=.72, k=e[2]) if close else dict(at=round(max(0, lead - 1.4), 2), len=1., amt=.3)) | o, **q); pos = e[0] + more
            if h == 0: s.banner(tag, f, 'THE FINAL', o, **q); s.add(tag, f, 0, 9 * 30, 9., says['open'], hero, **q); pos = 270
            else: s.add(tag, f, 0, 75, 2.5, says.get('half', []), hero, **q); pos = 75
            for e in goals:
                if e[0] >= stop: continue
                a = max(pos, e[0] - int(before * 30)); near(pos, a - 60); fast(pos, a); t = e[2]; lose = [p for p in range(22) if (p >= 11) != (t == 1)]; lead = (e[0] - a) / 30; w = says['goals'][n] if n < len(says['goals']) else []; n += 1
                s.add(tag, f, a, e[0] + 1, lead + 3, [dict(y, t0=y['t0'] + lead) for y in w], dict(push=dict(at=round(lead - .8, 2), len=1., amt=.2 if e[3]['from_m'] > 11 else .42)) | o, goal=e[0], who=t, own=e[3]['own'], drop=[], net=1, **q); pos = e[0] + 7
            near(pos, stop - 60 if not extra else 5130)
            if extra: fast(pos, 5190); s.add(tag, f, max(pos, 5190), 5400, (5400 - max(pos, 5190)) / 30, [], o, **q); s.add(tag, f, 5400, 5460, 1.5, [], o, banner='NEXT GOAL WINS', speed=1e-4, **q); pos = 5400
            fast(pos, stop)
            if h == 1: w = res['won']; g = s.add(tag, f, stop, L, last + 5.5, [dict(y, t0=y['t0'] + last) for y in says['end']], dict(push=dict(at=last + .3, len=2, amt=.2)) | o, goal=L, who=w, drop=[p for p in range(22) if (p >= 11) != (w == 1)], **q); g['after'] = list(res['score'])
        return g

    def kicks(s, tag, team, spots, seed=4, stack=False):
        """crossbar kicks from the given spots: list of (film, hit, metres missed by, frame the ball gets there)"""
        h, m, (F, end) = crossbar(f'{(s.A, s.B)[team]}/{tag}.pt', spots, seed, film=True); out = []
        for i in range(len(spots)):
            fr = F[:end[i] * 6 + 1, i]; x = np.abs(fr[:, 4]); dist = np.hypot(np.hypot(fr[:, 4] - 20, 0), fr[:, 6] - 2.44) ; j = int(np.argmin(dist)) if h[i] else int(np.argmax(x)); out.append((dict(stage='bar', k=1, solo=team, teams=[dict(name=n) for n in NAMES], swap=False, score=[0, 0], events=[], frames=np.concatenate([fr, np.repeat(fr[-1:], 45, 0)])), bool(h[i]), float(m[i]), j))
        return out

    def write(s):
        json.dump(dict(fps=30, size=list(s.size), segments=s.seg, music=s.music), open(s.dir / 'edit.json', 'w'), separators=(',', ':')); subprocess.run([sys.executable, str(H / 'build_viewer.py'), str(s.dir / 'film.html')], check=True); t = 0
        for i, q in enumerate(s.seg): b = q['hud']['board']; print(f"{i:3} {int(t // 60)}:{t % 60:04.1f} {q['stage']:5} {q['secs']:5.1f}s {'FF  ' if q.get('ff') else 'GOAL' if q.get('goal') is not None else '    '} n={b.get('n')} {b.get('share')} | " + ' / '.join(y['text'] for y in q['says'])); t += q['secs']
        print(f'{len(s.seg)} shots, {int(t // 60)}:{t % 60:04.1f}')
