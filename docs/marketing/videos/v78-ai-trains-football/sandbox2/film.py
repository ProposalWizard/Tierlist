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
        if d['total'] == 0: b['share'] = None
        return b | k

    def add(s, tag, film, a, z, secs, says=(), o=None, board=None, prev=None, length=None, **q):
        """film frames a..z; the match file is cut around it"""
        a, z = int(a), int(min(z, len(film['frames']) - 1)); name = tag + '-' + hashlib.md5(film['frames'][a:z + 1].tobytes() + str(prev).encode()).hexdigest()[:9]
        if name not in s.wrote:
            d = cut(film, a, z + 1); d['prev'] = prev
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

    def jump(s, a, b, secs=2.4, says=(), via=(), film=None):
        """washed-out fast forward from save point a to b: real football from b, eight times too fast, while the counter and the shares roll"""
        A, B = s.D[a], s.D[b]; film = film or s.look(b, 8, 77)[1][0][2]; steps = [A, *[s.D[v] for v in via], B]; T = np.linspace(.15, secs - .3, len(steps)); sh = lambda x: x['share'] if x['stage'] == 'bar' else x['wins']; C = [[round(float(t), 2), x['total']] for t, x in zip(T, steps)]; SH = [[0, sh(A) if A['total'] else None]] + [[round(float(t), 2), sh(x)] for t, x in zip(T[1:], steps[1:])]
        return s.add(b, film, 30, min(30 + int(secs * 240), len(film['frames']) - 2), secs, says, board=dict(count=C, shares=SH, clock=0, noscore=True), speed=8, ff=1)

    def meeting(s, stage, res, F, light, says=None, show=None, last=5., cel=1.9, lead=4.5, start=(), after=4.4, extra=()):
        """the one that counts, from matches.py. Normal speed for the goals in `show` (numbers from 0; without it: the first one, the one after which the winner is never caught, his last one), fast in between, then the light.
        says: {goal number: [lines, times from the goal], 'end': [lines, times from the last whistle]}"""
        says = says or {}; tag = stage + '_final'; f = F[0]; L = len(f['frames']) - 1; K = f['k']; win = res['won']; q = dict(length=60, board=dict(live=1, n=None, word='THIS ONE COUNTS', share=None)); G = [e for e in f['events'] if e[1] == 'goal']; pos = 0; stop = L - int(last * 30)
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
            fast(pos, a); w = (t - a) / 30; s.add(tag, f, a, t + 1, w + cel, [*(start if not pos else ()), *[dict(y, t0=round(max(.1, w + y['t0']), 2)) for y in says.get(i, [])]], dict(push=dict(at=round(max(0, w - .7), 2), len=.9, amt=.2 if G[i][3]['from_m'] > 11 else .5 if K < 4 else .42)), goal=t, who=G[i][2], own=own, drop=[p for p in range(2 * K) if (p >= K) != (G[i][2] == 1)], **q)['hud']['bug'] = 1; pos = t + 7
        for a, z, w, o in extra: a = max(pos, int(a * 30)); fast(pos, a); s.add(tag, f, a, int(z * 30), int(z * 30) / 30 - a / 30, w, o, **q); pos = int(z * 30)      # other moments at normal speed: from, to (seconds), lines, picture
        fast(pos, max(pos, stop)); a = max(pos, stop); w = (L - a) / 30; s.lights[light] = win
        g = s.add(tag, f, a, L, w + after, [dict(y, t0=round(max(.1, w + y['t0']), 2)) for y in says.get('end', [])], goal=L, who=win, drop=[p for p in range(2 * K) if (p >= K) != (win == 1)], **q); b = g['hud']['board']; b['lights2'] = list(s.lights); b['lights'] = [*s.lights[:light], -1, *s.lights[light + 1:]]; b['lightsT'] = round(w + .5, 2); return g

    def final(s, res, F, says, last=22., before=7., o=None):
        """the 11 v 11: one clock. Kick-off, every goal, the last seconds without a word, the end. says: dict with open, goals (a list), end"""
        q = dict(board=dict(live=1, n=None, word='FINAL', share=None)); base = s.D['11v11_final']; tag = '11v11_final'; n = 0; o = o or {}; hero = dict(o)
        for h, f in enumerate(F):
            L = len(f['frames']) - 1; pos = 0; q['length'] = 180 * (2 - h); q['board']['add'] = [0, 0]; q['board']['half'] = h; goals = [e for e in f['events'] if e[1] == 'goal']; stop = L if h == 0 else L - int(last * 30)
            def fast(a, z):
                if z - a > 60: s.add(tag, f, a, z, float(np.clip((z - a) / 30 / 22, .9, 3.0)), o=o, quick=1, speed=round((z - a) / 30 / float(np.clip((z - a) / 30 / 22, .9, 3.0)), 3), **q)
            if h == 0: s.add(tag, f, 0, 9 * 30, 9., says['open'], hero, **q); pos = 270
            else: s.add(tag, f, 0, 75, 2.5, says.get('half', []), hero, **q); pos = 75
            for e in goals:
                if e[0] >= stop: continue
                a = max(pos, e[0] - int(before * 30)); fast(pos, a); t = e[2]; lose = [p for p in range(22) if (p >= 11) != (t == 1)]; lead = (e[0] - a) / 30; w = says['goals'][n] if n < len(says['goals']) else []; n += 1
                s.add(tag, f, a, e[0] + 1, lead + 3, [dict(y, t0=y['t0'] + lead) for y in w], dict(push=dict(at=round(lead - .8, 2), len=1., amt=.2 if e[3]['from_m'] > 11 else .42)) | o, goal=e[0], who=t, own=e[3]['own'], drop=[], net=1, **q); pos = e[0] + 7
            fast(pos, stop)
            if h == 1: w = res['won']; g = s.add(tag, f, stop, L, last + 5.5, [dict(y, t0=y['t0'] + last) for y in says['end']], dict(push=dict(at=last + .3, len=2, amt=.2)) | o, goal=L, who=w, drop=[p for p in range(22) if (p >= 11) != (w == 1)], **q)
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
