"""The tools that turn save points into shots. A story file (story_test.py) says which moments, in which order, with which words.
All numbers on the scoreboard come from the data: the attempt from the save point, the shares from meet.py, the clock and score from the match itself."""
import json, os, subprocess, sys, hashlib, numpy as np
from pathlib import Path
from play import play, crossbar
from scout import scout
from filmtool import cut, kick, save
from train_plan import PLAN
H = Path(__file__).resolve().parent; NAMES = ['CLAUDE', 'CHATGPT']


class Film:
    def __init__(s, A, B, meet, out, size=(1280, 720), test='TEST CUT: STAND-IN BRAINS'):
        s.A, s.B, s.D, s.test, s.size = A, B, json.load(open(meet)), test, size; s.dir = Path(out); s.dir.mkdir(parents=True, exist_ok=True); s.seg = []; s.lights = [-1] * 5; s.cache = {}; s.wrote = set(); s.music = []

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
        d = s.D[tag]; b = dict(n=d['total'], share=d['share'], lights=list(s.lights)); b['shareWord'] = 'HIT THE BAR' if d['stage'] == 'bar' else 'WINS'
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
        for g in ('goal', 'bar'):
            if q.get(g) is not None: q[g] = int(q[g]) - a
        if q.get('goal') is not None:                       # the score changes when the ball is in
            fr = film['frames']; K = film['k']; q['after'] = [int(v) for v in fr[min(len(fr) - 1, q['goal'] + a + 8), 8 * K + 4:8 * K + 6]]
        s.seg.append(dict(match=name, **{'from': 0, 'to': z - a}, secs=round(secs, 3), stage=film['stage'], o=dict(cam='tv') | (o or {}), says=w, hud=dict(names=NAMES, test=s.test, board=b), **q)); return s.seg[-1]

    def goal(s, tag, film, e, before=8., after=2.6, says=(), o=None, push=True, **q):
        """the seconds before a goal at normal speed, then what it does to them"""
        t = e[2]; K = film['k']; a = max(0, t - before * 30); team = e[5]['team']; q.setdefault('drop', [e[5]['by']] if e[0] == 'own goal' and e[5]['by'] >= 0 else [k for k in range(2 * K) if (k >= K) != (team == 1)]); lead = (t - a) / 30 / q.get('speed', 1)
        cam = dict(push=dict(at=round(lead - .7, 2), len=.9, amt=.5 if K < 4 else .42)) if push else {}
        return s.add(tag, film, a, t + 1, lead + after, says, cam | (o or {}), goal=t, who=team, own=e[0] == 'own goal', **q)

    def jump(s, a, b, secs=2.4, says=(), via=(), film=None):
        """washed-out fast forward from save point a to b: real football from b, eight times too fast, while the counter and the shares roll"""
        A, B = s.D[a], s.D[b]; film = film or s.look(b, 8, 77)[1][0][2]; steps = [A, *[s.D[v] for v in via], B]; T = np.linspace(.15, secs - .3, len(steps)); C = [[round(float(t), 2), x['total']] for t, x in zip(T, steps)]; SH = [[0, A['share'] if A['total'] else [50, 50]]] + [[round(float(t), 2), x['share']] for t, x in zip(T[1:], steps[1:])]
        return s.add(b, film, 30, min(30 + int(secs * 240), len(film['frames']) - 2), secs, says, board=dict(count=C, shares=SH, clock=0, noscore=True), speed=8, ff=1)

    def meeting(s, stage, seed, light, open_says=(), mid_says=(), end_says=(), first=7., last=8., tag=None, head=(0, 0), **k):
        """the one that counts: a real match with a winner. Kick-off, a fast middle, the last seconds, then the light goes on"""
        tag = tag or stage + '_final'; toss = int(np.random.default_rng(seed).integers(2)); o, res, F = play(stage, f'{s.A}/{tag}.pt', f'{s.B}/{tag}.pt', 1, seed, film=True, decide=True, first=toss, head=head, **k); f = F[0]; L = len(f['frames']) - 1; r = res[0].tolist(); norm = 60 if stage != '11v11' else 180; K = f['k']; f['toss'] = r[0] == r[1]; win = int(np.random.default_rng(seed + 1).integers(2)) if f['toss'] else int(r[1] > r[0]); f['won'], f['res'] = win, r
        q = dict(length=norm, board=dict(live=1, n=None, word='THIS ONE COUNTS', share=None))
        s.add(tag, f, 0, first * 30, first, open_says, **q); mid = L - last * 30
        if mid - first * 30 > 120: sp = max(6, (mid - first * 30) / 30 / 4); s.add(tag, f, first * 30, mid, (mid - first * 30) / 30 / sp, mid_says, speed=round(sp, 3), quick=1, **q)
        s.lights[light] = win; g = s.add(tag, f, mid, L, last + 3.2, end_says(f) if callable(end_says) else end_says, goal=L, who=win, drop=[p for p in range(2 * K) if (p >= K) != (win == 1)], **q); b = g['hud']['board']; b['lights2'] = list(s.lights); b['lights'] = [*s.lights[:light], -1, *s.lights[light + 1:]]; b['lightsT'] = last + .4; return f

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
