"""The whole video, step by step. Every step keeps what is already done, so it can be stopped and run again.
W = a work folder in .recordings (never git), e.g. .recordings/v78-ai-trains-football

python3 make.py W go coachA.py coachB.py --games 50000 [--test]   ALL of it, in one go. The machine restarted, or the words in story.json were changed? Run the same line again: only what is missing is done

python3 make.py W train coachA.py coachB.py --games 50000   both teams practise the same number of games (about an hour each on a free core)
python3 make.py W stats                                     every saved team against an untrained one, and against each other
python3 make.py W clips                                     plays 24 matches at every stage, finds what really happened -> moments.json
python3 make.py W final                                     the practice match and the best of five (seeds fixed below, before anyone looks). Level after five: they play on
python3 make.py W draft [--test] [--short]                  a first story.json (or short.json, 9:16), made from the moments that were found. Then a person looks at the pictures and edits the words
python3 make.py W cut story.json                            edit.json + film.html, and the camera side that shows faces (cams.mjs). ("size": [720, 1280], "dir": "short" in the story makes the upright one.) Then: node render.mjs W/cut and python3 mix.py W/cut -> final.mp4
python3 make.py W after                                     the numbers for kit/AFTER-PROMPT.md, for both sides"""
import hashlib, html, json, os, re, subprocess, sys
import numpy as np
from pathlib import Path
H = Path(__file__).resolve().parent; sys.path.insert(0, str(H))
from pitch import SUB
SEED = 100                                                  # the practice match is 100, match 1 is 101, match 2 is 102 ... fixed before anyone looks
KITS = [dict(shirt='#E8743B', ink='#1a0d06', trim='#ffffff'), dict(shirt='#9FF0DC', ink='#07382d', trim='#0B6B55')]   # orange = Claude, mint = ChatGPT, in every video of the series
FPS = 30


class Work:
    def __init__(s, w): s.d = Path(w).resolve(); s.t = s.d / 'teams'; s.f = s.d / 'films'; [p.mkdir(parents=True, exist_ok=True) for p in (s.t, s.f)]
    def tags(s): q = [p.stem for p in (s.t / 'a').glob('g*.pt') if (s.t / 'b' / p.name).exists()]; return sorted(q, key=lambda x: int(x[1:]))
    def pair(s, tag): return str(s.t / 'a' / f'{tag}.pt'), str(s.t / 'b' / f'{tag}.pt')
    def best(s): return 'final' if all((s.t / x / 'final.pt').exists() for x in 'ab') else s.tags()[-1]

    def save(s, name, films):
        """many films in one small file"""
        meta = [{k: v for k, v in f.items() if k != 'frames'} for f in films]; L = [len(f['frames']) for f in films]
        np.savez_compressed(s.f / f'{name}.npz', x=np.round(np.concatenate([f['frames'][:, :26] for f in films]) * 500).astype(np.int16), o=np.concatenate([f['frames'][:, 26:] for f in films]).astype(np.int8), n=L, meta=json.dumps(meta))

    def load(s, name):
        z = np.load(s.f / f'{name}.npz'); e = np.cumsum(z['n']); F = np.concatenate([z['x'] / 500., z['o']], 1).astype(np.float32); return [dict(m, frames=F[b - n:b]) for m, b, n in zip(json.loads(str(z['meta'])), e, z['n'])]


def numbers(films):
    """What the table on screen and the question after the final use. Each value: [team A, team B]. Shots: hard kicks at goal, and every goal that was not one (walked in, or passed in): the same sum as the strip on screen."""
    r = dict(goals=[0, 0], shots=[0, 0], passes=[0, 0], won=[0, 0], possession=[0, 0], close=[0, 0], far=[0, 0], after_pass=[0, 0], own=[0, 0])
    for f in films:
        o = f['frames'][:, 26]; r['possession'][0] += int(((o >= 0) & (o < 3)).sum()); r['possession'][1] += int((o > 2).sum())
        for _, k, w, x in f['events']:
            if k == 'goal': r['goals'][w] += 1; r['shots'][w] += not x['own'] and not any(e[1] == 'shot' and int(e[2] > 2) == w and 0 <= _ - e[0] < 75 for e in f['events']); r['own'][1 - w] += x['own']; r['after_pass'][w] += x['assist'] >= 0; r['close' if x['from_m'] < 10 else 'far'][w] += not x['own']
            else: r[dict(shot='shots', won='won')[k] if k != 'pass' else 'passes'][int(w > 2)] += 1
    t = max(1, sum(r['possession'])); r['possession'] = [round(100 * v / t) for v in r['possession']]; return r


def unanswered(x):
    """why this is not an answer to "is any rule here unfair to one side?", or '' when it is one. The film says ChatGPT checked the rules first, so it may only be made when both coaches really answered"""
    x = ' '.join(str(x or '').split())
    if not x: return 'it is empty'
    if 'TEST:' in x or 'one-sentence answer' in x: return 'it is a placeholder'
    if len(x.split()) < 3: return f'it is only "{x}"'
    if not re.search(r'fair|rule|side|both|same|neither|equal|advantage|favou?r|bias|team|symmetr', x, re.I): return f'it does not speak about the rules or the sides: "{x}"'
    return ''


def step_train(w, a):
    real = [Path(c) for c in a[:2] if Path(c).resolve().parent.name == 'real']
    if real:                                                # the two real coaches: nobody plays a game until both files are checked, sealed and unchanged
        s = real[0].parent / 'sealed.json'; D = json.loads(s.read_text()) if s.exists() else {}; bad = [c.name for c in real if not c.exists() or D.get(c.name, {}).get('sha256') != hashlib.sha256(c.read_bytes()).hexdigest()]
        if len(real) < 2 or bad: sys.exit(f'Not started. Both files must be in real/ and pass check_coach.py first. Not sealed, or changed since: {bad or "the other file is missing"}')
        old = [p for p, x in json.loads((H / 'FROZEN.json').read_text())['files'].items() if hashlib.sha256((H.parent / p).read_bytes()).hexdigest() != x]
        if old: sys.exit(f'Not started. These frozen files have changed: {old}. See FROZEN.json')
        import time
        from brain import load_coach
        no = {c.name: unanswered(load_coach(str(c)).rule_check) for c in real}; no = {k: v for k, v in no.items() if v}
        if no: sys.exit(f'Not started. The film says the rules were checked first, and this file does not answer that question (rule_check): {no}')
        f = w.d / 'sealed.json'
        if not f.exists(): f.write_text(json.dumps(dict(coaches={c.name: D[c.name] for c in real}, first_game=time.strftime('%Y-%m-%d %H:%M:%S UTC', time.gmtime())), indent=1))
    env = dict(os.environ, OMP_NUM_THREADS='1', MKL_NUM_THREADS='1'); g = a[a.index('--games') + 1] if '--games' in a else '50000'
    ps = [subprocess.Popen(['nice', '-n', '10', 'python3', str(H / 'train.py'), c, str(w.t / s), '--games', g], env=env) for s, c in (('a', a[0]), ('b', a[1])) if not (w.t / s / 'final.pt').exists()]; bad = [p.wait() for p in ps]
    if any(bad): sys.exit(f'The training stopped {bad}. Run the same line again, it carries on from the last saved step.')


def step_stats(w, a, n=100):
    from play import play
    p = w.d / 'stats.json'; out = json.loads(p.read_text()) if p.exists() else []; done = {(r['a'], r['b']) for r in out}
    def go(x, y, what):
        if (x, y) in done: return
        r = play(x, y, n, 7)[0]; r.update(a=x, b=y, what=what); out.append(r); p.write_text(json.dumps(out, indent=0)); print(what, r['goals'], 'win', r['win'], 'loss', r['loss'], 'shots', r['shots'], 'passes', r['passes'], 'poss', r['possession'], 'near', r['near_ball'], flush=True)
    zero = w.pair('g0')
    for t in w.tags():
        A, B = w.pair(t); go(A, zero[1], f'A {t} v untrained'); go(B, zero[0], f'B {t} v untrained'); go(A, B, f'A v B at {t}')
    for t in w.tags()[:-1]:
        for k, s in enumerate('AB'): go(w.pair(w.best())[k], w.pair(t)[k], f'{s} last v {s} {t}')


def step_draft(w, a):
    from draft import draft, short
    (short if '--short' in a else draft)(w, '--test' in a)


def step_clips(w, a):
    from play import play
    from moments import find, habits, tally
    p = w.d / 'moments.json'; M = json.loads(p.read_text()) if p.exists() else {}
    for t in w.tags():
        st = ' '.join(hashlib.md5(Path(p_).read_bytes()).hexdigest()[:6] for p_ in w.pair(t))         # new team files: watch them again
        if t in M and M[t].get('teams') == st and (w.f / f'{t}.npz').exists(): continue
        # early on little happens, so watch more matches
        fl = play(*w.pair(t), 96 if int(t[1:]) <= 300 else 32, 11, film=True)[2]; m = find(fl); kinds = {}
        for x in sorted(m, key=lambda q: -q['score']): kinds.setdefault(x['kind'], []).append(x)
        kinds = {k: v[:12] for k, v in kinds.items()}; tal = tally(fl); keep = sorted({x['match'] for v in kinds.values() for x in v} | set(range(6))); ren = {o: i for i, o in enumerate(keep)}   # keep only the matches we may show
        for v in kinds.values():
            for x in v: x['match'] = ren[x['match']]
        w.save(f'row_{t}', play(*w.pair(t), 16, 21, film=True)[2])                # the same 16 kick-offs at every stage, for the side by side shot
        w.save(t, [fl[i] for i in keep]); M[t] = dict(teams=st, tally=tal, numbers=numbers(fl), habits=habits(fl), counts={k: sum(x['kind'] == k for x in m) for k in kinds}, moments=kinds); p.write_text(json.dumps(M, indent=1, default=float)); print(t, M[t]['tally'], M[t]['counts'], flush=True)


def step_final(w, a):
    from play import play
    b = w.best(); wins = [0, 0]; films = []; res = []; toss = int(np.random.default_rng(SEED).integers(0, 2))   # one toss, for match 1. After that they take turns to kick off
    for k in range(16):                                     # 0 is the practice match
        if max(wins) == 3 or (k > 5 and wins[0] != wins[1]): break
        seed = SEED + k; r, s, f = play(*w.pair(b), 1, seed, film=True, decide=True, swap=k % 2 == 0, first=(toss + k + 1) % 2); films += f; s = s[0].tolist()
        if k and s[0] != s[1]: wins[int(s[1] > s[0])] += 1
        res.append(dict(match=k, seed=seed, score=s, swap=k % 2 == 0, first=(toss + k + 1) % 2, secs=round(len(f[0]['frames']) / FPS, 1), wins=list(wins))); print(res[-1])
    w.save('final', films); (w.d / 'final.json').write_text(json.dumps(dict(teams=b, matches=res, wins=wins, practice=numbers(films[:1]), numbers=numbers(films[1:])), indent=1)); print(numbers(films[1:]))


def step_after(w, a):
    R = json.loads((w.d / 'final.json').read_text()); T = w.load('final')[0]['teams']; body = (H.parent / 'kit/AFTER-PROMPT.md').read_text().split('-' * 70)[1].strip(); N = R['numbers']
    rows = (('Goals', 'goals', ''), ('Shots on or near goal', 'shots', ''), ('Passes that found a team-mate', 'passes', ''), ('Had the ball', 'possession', '%'), ('Balls won', 'won', ''), ('Goals from under 10 m', 'close', ''), ('Goals from further out', 'far', ''), ('Goals straight after a pass', 'after_pass', ''), ('Own goals', 'own', ''))
    for k, who in ((0, 'CLAUDE'), (1, 'CHATGPT')):
        sc = '\n'.join(f"Match {m['match']}: {m['score'][k]} - {m['score'][1 - k]}" for m in R['matches'][1:]); nb = '\n'.join(f'{t}: {N[q][k]}{u} | {N[q][1 - k]}{u}' for t, q, u in rows)
        txt = body.replace('{TEAM}', T[k]['name']).replace('{OTHER}', T[1 - k]['name']).replace('{SCORES}', sc).replace('{NUMBERS}', nb).replace('{WON OR LOST}', 'win' if R['wins'][k] > R['wins'][1 - k] else 'lose'); (w.d / f'AFTER-{who}.txt').write_text(txt + '\n'); print(txt, '\n')


# ---------------------------------------------------------------- the cut
class Cut:
    def __init__(s, w, S):
        s.w, s.S, s.seg, s.music, s.now, s.films, s.wins = w, S, [], [], 0., {}, [0, 0]; s.voice = []; s.said = 0; s.M = json.loads((w.d / 'moments.json').read_text()) if (w.d / 'moments.json').exists() else {}
        s.size = S.get('size', [1280, 720]); s.mine = 119; w.c = w.d / S.get('dir', 'cut'); w.c.mkdir(exist_ok=True)
        s.hud = dict(names=S['names'], test=S.get('test', '')); s.keep = set(); s.stamp = {}; s.plate = ''; s.stage = 0; s.last = None

    def film(s, name): s.films.setdefault(name, None); s.films[name] = s.films[name] or s.w.load(name); return s.films[name]

    def words(s, x, f=None):
        x = x.replace('{A}', s.S['names'][0]).replace('{B}', s.S['names'][1]).replace('{WA}', str(s.wins[0])).replace('{WB}', str(s.wins[1])).replace('{WIN}', s.S['names'][int(s.wins[1] > s.wins[0])])
        for t in (0, 1):
            for p in range(3): x = x.replace('{%s%d}' % ('ab'[t], p + 1), (f or s.film('g0')[0])['teams'][t]['players'][p])
            L = s.S.get('lines', [[], []])[t]
            for i, l in enumerate(L): x = x.replace('{%sline%d}' % ('AB'[t], i + 1), l)
        return x

    def put(s, name, k):
        """writes one match as json for the renderer, once"""
        from play import save_film
        if name not in s.stamp: s.stamp[name] = hashlib.md5((s.w.f / f'{name}.npz').read_bytes()).hexdigest()[:5]   # new films, new files
        q = f'{name}_{k}_{s.stamp[name]}'; s.keep.add(q + '.json')
        if not (s.w.c / f'{q}.json').exists(): save_film(s.film(name)[k], s.w.c / f'{q}.json')
        return q

    def add(s, **k): k['secs'] = round(k['secs'] * FPS) / FPS; k['hud'] = {**s.hud, 'plate': s.plate, **k.get('hud', {})}; k['id'] = len(s.seg); k['stage'] = k.get('stage', s.stage); s.seg.append(k); s.now += k['secs']; return k

    def window(s, name, k, a, b, says=(), cam='low', hold=1.7, speed=1, zoom=None, sfx=(), hud=None, focus=None, last_man=False, replay=False, tail=0, card='', cardT=None, lite=False, names=True, score=True, goal_zoom=True, label=None, mark=None, lock=False, side=None):
        """plays frames a to b of one match; stops for every goal that falls inside. says: [from, to, words, who, extra]"""
        f = s.film(name)[k]; q = s.put(name, k); G = [(e[0] + SUB, e[2], e[3]) for e in f['events'] if e[1] == 'goal' and a <= e[0] + SUB <= b]; t0 = s.now; first = len(s.seg); b = min(b, len(f['frames']) - 1)
        parts, p = [], a
        for g, tm, x in G: parts.append((p, g, (g, tm, x))); p = g + 1
        if p < b or tail: parts.append((min(p, b), b, None))
        for n, (x, y, g) in enumerate(parts):
            sc = f['frames'][x][27:29].astype(int).tolist(); secs = (y - x) / FPS / speed + (hold if g else 0) + (tail if n == len(parts) - 1 else 0); o = dict(cam=cam, names=names); z = None; extra = {}
            if focus is not None: o['focus'] = focus
            if label is not None: o['label'] = label
            if side is not None: o['side'] = side
            if mark is not None: o['mark'] = mark; o['label'] = mark if label is None else label
            if lite is True and card: o['shift'] = .23
            if lite == 'open' and card: o['lift'] = .1
            if n == 0 and zoom: z = zoom
            if g:
                extra = dict(goal=g[0], team=g[1], own=bool(g[2]['own'])); by = g[2]['by']; tg = (y - x) / FPS / speed
                if by >= 0: o['keep'] = [by, g[0]]           # the man who scores stays in the picture
                if by >= 0 and goal_zoom and not replay and cam != 'low': o['focus'] = by; z = z or [[tg + .15, 0], [tg + .8, .42]]
                if replay: sc = [sc[0] + (g[1] == 0), sc[1] + (g[1] == 1)]; right = f['frames'][g[0]][24] > 0; o['cam'] = 'behindR' if right else 'behindL'
                elif last_man and n == max(i for i, q_ in enumerate(parts) if q_[2]) and by >= 0:
                    # the last goal of the video: the camera leaves the wide shot and goes with one man
                    cut = max(x, y - int(5.5 * FPS * speed))
                    if cut - x > FPS: s.add(kind='play', match=q, **{'from': x, 'to': cut}, speed=speed, secs=(cut - x) / FPS / speed, o=dict(cam=cam, names=names), score=sc if score else None, says=[], hud=hud or {}, sfx=[]); x = cut
                    secs = (y - x) / FPS / speed + hold + .8; o = dict(cam='man', focus=by, dir=(1 if (by < 3) != f['swap'] else -1), names=names); z = None
            if lock: extra['lock'] = True                    # keep THE camera of the film, looking right: the same at every stage
            s.add(kind='play', match=q, **{'from': x, 'to': y}, speed=speed, secs=secs, o=o, zoom=z, score=sc if score else None, replay=replay, says=[], hud=hud or {}, sfx=[], **extra)
        for i, z in enumerate(sfx): s.at(first, t0, z)
        if card: s.seg[first].update(card=s.words(card, f), cardT=cardT, lite=lite)
        s.caps(first, t0, says, f); s.last = (name, k, b); return f

    def at(s, first, t0, z):
        t = t0 + z[1]; c = t0
        for g in s.seg[first:]:
            if c <= t < c + g['secs'] or g is s.seg[-1]: g['sfx'].append([z[0], round(t - c, 3), z[2] if len(z) > 2 else .5]); return
            c += g['secs']

    def caps(s, first, t0, says, f):
        says = sorted(says, key=lambda z: z[0]); says = [[z[0], min(z[1], says[i + 1][0] - .08) if i + 1 < len(says) else z[1], *z[2:]] for i, z in enumerate(says)]      # one caption at a time
        for z in says:
            a, b, txt, who = z[:4]; x = z[4] if len(z) > 4 else {}; c = 0.
            for g in s.seg[first:]:
                u, v = max(a, c), min(b, c + g['secs'])
                if v - u > .12: g['says'].append(dict(t0=round(u - c, 3), t1=round(v - c, 3), text=s.words(txt, f), who=who, **{k: (s.words(q, f) if isinstance(q, str) else q) for k, q in x.items()}))
                c += g['secs']

    def jump(s, frm, to, tag, secs=3.2, label='practice games each', says=()):
        """from the match we were watching, up and out to all 256, while the counter really rolls"""
        name, k, b = s.last; lg = s.seg[-1]; f = s.film(name)[k]; L = len(f['frames']); st = 'stare' in lg
        if st:                                              # after a close-up: back to the low camera, and up from there
            a = lg['from']; g = s.add(kind='play', match=lg['match'], **{'from': a, 'to': a if 'cel0' in lg else min(L - 1, a + 24)}, speed=1, secs=.85, rise=.1, o=dict(cam='low', names=False), score=lg['score'], says=[], hud=lg['hud'], sfx=[], team=lg.get('team'))
            if 'cel0' in lg: g['cel0'] = lg['cel0'] + lg['secs']
            start = g['to']
        elif lg.get('goal') is None: lg['to'] = min(L - 1, lg['to'] + int(24 * lg['speed'])); lg['secs'] = round((lg['secs'] + .8) * FPS) / FPS; s.now += .8; lg['rise'] = lg['secs'] - .72; start = lg['to']
        else: lg['rise'] = lg['secs'] - .5; lg['secs'] = round((lg['secs'] + .25) * FPS) / FPS; s.now += .25; start = lg['goal']
        T = int(secs * 20) + 4; q = f"wall_{tag}_{hashlib.md5(json.dumps([tag, name, k, start, T, s.mine]).encode()).hexdigest()[:6]}"; s.keep.add(q + '.json')
        if not (s.w.c / f'{q}.json').exists():
            from play import play
            X = play(*s.w.pair(tag), 256, 5, film=True, steps=T * 3 // SUB + 4)[2]; D = np.stack([x['frames'][:T * 3:3][:T] for x in X]); mine = f['frames'][int(start)::3][:T]; D[s.mine] = np.concatenate([mine, np.repeat(mine[-1:], T - len(mine), 0)])
            xy = np.concatenate([D[..., :12], D[..., 24:26]], -1); import base64
            (s.w.c / f'{q}.json').write_text(json.dumps(dict(t=T, n=256, d=base64.b64encode(np.clip(np.round(xy * 6), -127, 127).astype(np.int8).tobytes()).decode())))
        g = s.add(kind='wall', wall=q, secs=secs, a=frm, b=to, rate=20, pull=1.0, label=label, says=[], sfx=[['ui-tap', .8, .4]], plate=''); s.caps(len(s.seg) - 1, 0, says, f)

    def stare(s, who, secs=1.45, says=(), sfx=()):
        name, k, _ = s.last; lg = s.seg[-1]; goal = lg.get('goal') is not None; fr = lg['goal'] if goal else lg['to']; f = s.film(name)[k]
        g = s.add(kind='play', match=lg['match'], **{'from': fr, 'to': fr}, speed=1, secs=secs, stare=who, o=dict(cam='low', names=False), score=None, says=[], hud=lg['hud'], sfx=[list(x) for x in sfx], team=lg.get('team'))
        if goal: g['cel0'] = 1.6; g['score'] = [lg['score'][0] + (lg['team'] == 0), lg['score'][1] + (lg['team'] == 1)]
        else: g['score'] = lg['score']
        s.caps(len(s.seg) - 1, s.now - g['secs'], [[c[0], c[1], c[2], None if c[3] == 'him' else c[3], *(c[4:] or [dict(team=int(who > 2))])] for c in says], f)

    def lineup(s, z):
        """who 0 or 1: the three robots of one team, looking at us. who 2: both teams face to face, behind team A (dir -1: behind team B)"""
        t = z['lineup']; f = s.film('g0')[0]; q = f'lineup_{t}'; s.keep.add(q + '.json'); far = [[-60, -20], [-60, 0], [-60, 20]]; row = [[0, -1.75], [0, 0], [0, 1.75]]
        pos = row + far if t == 0 else far + row if t == 1 else [[-3, -2.5], [-1.9, -.7], [-3, 1.9], [3, 2.5], [1.9, .7], [3, -1.9]] if s.size[0] > s.size[1] else [[-1.5, -1.62], [-1.2, -.74], [-1.5, 1.0], [2.6, 2.2], [2.2, .1], [2.6, -1.9]]; face = [[-1, 0]] * 6 if t < 2 else [[1, 0]] * 3 + [[-1, 0]] * 3; b = [-.9, 3.1] if t < 2 else [0, 0]
        fr = [v for p in pos for v in p] + [v for p in face for v in p] + b + [-1, 0, 0]; (s.w.c / f'{q}.json').write_text(json.dumps(dict(teams=f['teams'], fps=30, swap=False, score=[0, 0], events=[], frames=[fr] * 3)))
        o = dict(cam='line', pose='line', label=[] if 'mood' in z else [3 * t, 3 * t + 1, 3 * t + 2], mood=z.get('mood')) if t < 2 else dict(cam='face', dir=z.get('dir', 1), names=False)
        t0 = s.now; s.add(kind='play', match=q, **{'from': 1, 'to': 1}, speed=1, secs=z.get('secs', 3.6), o=o, score=None, big=s.words(z.get('big', '')), bigFrom=z.get('big_from', 0), says=[], hud=dict(clock='none', **(dict(plate='') if t == 2 else {})), sfx=[]); s.caps(len(s.seg) - 1, t0, [[*c[:4], {**(c[4] if len(c) > 4 else {}), **(dict(y=905) if s.size[0] < s.size[1] else dict(y=118) if t == 2 else {})}] for c in z.get('says', [])], f)
        for x in z.get('sfx', []): s.at(len(s.seg) - 1, t0, x)

    def scene(s, z):
        if 'music' in z: s.music.append([z['music'], s.now, None, z.get('loud', .15)])
        if 'stage' in z: s.stage = z['stage']
        if 'plate' in z: s.plate = z['plate']
        if 'names' in z: s.hud['names'] = z['names']
        n0 = len(s.seg)
        o = {k: z[k] for k in ('cam', 'hold', 'speed', 'zoom', 'sfx', 'hud', 'focus', 'replay', 'tail', 'card', 'cardT', 'lite', 'last_man', 'names_on', 'score', 'goal_zoom', 'label', 'mark', 'lock', 'side') if k in z}
        if 'names_on' in o: o['names'] = o.pop('names_on')
        if 'm' in z:                                          # a moment that was found, by its name: g1000/mob/0
            t, kd, i = z['m'].split('/'); x = s.M[t]['moments'][kd][int(i)]; a = x['a'] + int(z.get('trim', [0, 0])[0] * FPS); b = x['b'] + int(z.get('trim', [0, 0])[1] * FPS)
            says = [[c[0], c[1], c[2], (x['who'] if c[3] == 'him' else x.get('assist') if c[3] == 'helper' else c[3]), *c[4:]] for c in z.get('says', [])]
            if o.get('focus') == 'him': o['focus'] = x['who']
            s.window(t, x['match'], a, b, says, **o)
            if 'stare' in z: s.stare(x['who'] if z['stare'] == 'him' else x.get('assist', 0) if z['stare'] == 'helper' else z['stare'], z.get('stare_secs', 1.45), z.get('stare_says', []), z.get('stare_sfx', []))
        elif 'clip' in z:
            t, k, a, b = z['clip']; s.window(t, k, a, b, z.get('says', []), **o)
            if 'stare' in z: s.stare(z['stare'], z.get('stare_secs', 1.45), z.get('stare_says', []), z.get('stare_sfx', []))
        elif 'jump' in z: s.jump(z['jump'][0], z['jump'][1], z['tag'], z.get('secs', 3.2), says=z.get('says', []))
        elif 'final' in z: s.final(z)
        elif 'lineup' in z: s.lineup(z)
        elif 'row' in z: s.row(z)
        elif 'series' in z: s.series(z)
        else: raise SystemExit(f'do not know this scene: {z}')
        c = 0.
        for g in s.seg[n0:]:                                  # a rolling counter and big words can lie over any scene: times count from the start of the scene
            if 'count' in z: g['count'] = [[round((a if a >= 0 else a + sum(q['secs'] for q in s.seg[n0:])) - c, 3), v] for a, v in z['count']]      # a time below 0 counts back from the end of the scene
            if 'still' in z: g['still'] = True                 # ball.mjs leaves this camera alone
            if 'big' in z and 'lineup' not in z: g['big'] = s.words(z['big']); g['bigFrom'] = z.get('big_from', 0) - c
            if 'title' in z: g['title'] = s.words(z['title']); g['titleT'] = [round(v - c, 3) for v in z.get('title_t', [0, 99])]
            c += g['secs']
        if 'count' in z: s.plate = s.plate.replace('{n}', f"{z['count'][-1][1]:,}")      # the number that ran up stands still from here on

    CALLS = ['cl-g3', 'cl-g8', 'cl-g7', 'cl-g2', 'cl-g10', 'cl-g4', 'cl-g9', 'cl-g5']                 # goal calls that are true of any goal here (words: lib/star/goalClip/commentary.ts)

    def talk(s, first, t0, last):
        """the commentator, on the goals of the final only. Our own recorded lines, picked by the score, so he never says a thing that did not happen"""
        t = t0
        for g in s.seg[first:]:
            if g.get('goal') is not None and not g['replay'] and not g['own'] and g.get('score'):
                a, b = g['score'][g['team']], g['score'][1 - g['team']]; at = t + (g['goal'] - g['from']) / FPS / g['speed'] + .3; end = last and not any(q.get('goal') is not None and q is not g for q in s.seg[s.seg.index(g):])
                call = 'cl-late-3' if end and a == b else s.CALLS[s.said % len(s.CALLS)]; s.voice.append([call, round(at, 2)]); s.said += 1; n = s.said % 2
                say = None if end else ['cl-s-op1', 'cl-s-op2'][n] if a == b == 0 else ['cl-s-lv1', 'cl-s-lv2'][n] if a + 1 == b else ['cl-s-ah1', 'cl-s-ah2'][n] if a == b else 'cl-s-ro1' if a - b == 2 else 'cl-s-co1' if a + 2 < b + 1 and g['goal'] > 1350 else None
                if say and not (len(s.voice) > 2 and say in [v[0] for v in s.voice[-4:]]): s.voice.append([say, round(at + 1.9, 2)])
            t += g['secs']

    def close(s, names, secs):
        """of the 16 kick-offs that were filmed at every stage, the one where the camera has a man near it for most of the time, at every stage"""
        best = []
        for k in range(16):
            v = []
            for q in names:
                F = s.film(q)[k]['frames'][:int(secs * FPS)]; P = F[:, :12].reshape(-1, 6, 2); B = F[:, 24:26]; d = np.hypot(*(P - B[:, None]).transpose(2, 0, 1)); n = P[np.arange(len(P)), d.argmin(1)]
                cam = np.maximum(-26.2, np.minimum(B[:, 0], n[:, 0] + 3.4) - 9.4); a = P[..., 0] - cam[:, None]; v.append(float(((a > 5) & (a < 13) & (np.abs(P[..., 1] - B[:, 1:2]) < .3 * a)).any(1).mean()))
            best.append((min(v) + .2 * sum(v) / len(v), k))
        return max(best)[1]

    def row(s, z):
        """four stages of the practice side by side: the same kick-off, the same camera"""
        t0 = s.now; k = z.get('k', s.close([f'row_{t}' for t in z['row']], z.get('secs', 8))); q = [s.put(f'row_{t}', k) for t in z['row']]; n = min(len(s.film(f'row_{t}')[k]['frames']) for t in z['row']) - 2; a = z.get('from', 0); secs = min(z.get('secs', 8), (n - a) / FPS)
        s.add(kind='row', matches=q, labels=[f'{max(1, int(t[1:])):,}' for t in z['row']], stages=z['stages'], secs=secs, o=dict(cam='low'), says=[], sfx=[['whistle-start', .1, .4]], **{'from': a}); s.caps(len(s.seg) - 1, t0, z.get('says', []), None)

    def series(s, z):
        """the running score of the Claude v ChatGPT videos, from docs/marketing/videos/_shared/series.json. now 1: with this video's result (after the verdict). now 0: the score before it"""
        J = json.loads((H.parents[1] / '_shared/series.json').read_text())['videos']; me = next(i for i, v in enumerate(J) if v['v'] == 'v78'); done = [v['winner'] for v in J[:me]]; pts = [done.count('claude'), done.count('chatgpt')]
        if z['series'] and s.wins[0] != s.wins[1]: pts[int(s.wins[1] > s.wins[0])] += 1
        missing = [v['v'] for v in J[:me] if not v['winner']]; note = f'<p class="fine">TEST: no result yet for {", ".join(missing)}</p>' if missing else ''; col = ['#D97757', '#10A37F']
        nm = ['CLAUDE', 'CHATGPT']
        if s.S.get('test'): nm, col, note = s.S['names'], [k['shirt'] for k in KITS], '<p class="fine">TEST: the real names and the real score go here</p>'      # the stand-in teams never win a point for anybody real
        side = lambda i: f'<div style="border-color:{col[i]};min-height:0;text-align:center"><h3>{nm[i]}</h3><h1>{pts[i]}</h1></div>'
        s.window('g0', 4, 0, 2, cam='wide', tail=z.get('secs', 2.5), score=False, names=False, hud=dict(clock='none', plate=''), cardT=[0, 99], card=f'<h2 style="text-align:center;margin-bottom:22px">{"THE SERIES" if z["series"] else "SERIES SO FAR"}</h2><div class="two">{side(0)}{side(1)}</div>' + (f'<h2 style="text-align:center;margin-top:26px;font-size:40px">NEXT: <b>{J[me]["next"]}</b></h2>' if z['series'] and J[me]['next'] else '') + note, sfx=[['ui-tap', .05, .5]])

    def final(s, z):
        """one match of the final. mode live: every second of it. mode short: kick-off, then the lead-up to every goal"""
        k = z['final']; first, t0 = len(s.seg), s.now; f = s.film('final')[k]; F = len(f['frames']) - 1; tag = 'PRACTICE MATCH, does not count' if k == 0 else f'MATCH {k} OF 5' if k < 6 else f'MATCH {k}, NEXT WIN TAKES IT'; s.plate = z.get('plate', tag + (f' &nbsp; {s.wins[0]} - {s.wins[1]}' if k else ''))
        G = [e[0] + SUB for e in f['events'] if e[1] == 'goal']; hud = dict(clock='down', strip=True); lead = int(z.get('lead', 5) * FPS); caps = z.get('says', {}); start = [['whistle-start', .15, .5]]
        if z.get('mode') == 'live':
            s.window('final', k, 0, F, z.get('says', []), hud=hud, sfx=start, last_man=z.get('last_man', False), hold=z.get('hold', 1.6), tail=.4)
        else:                                               # show: which goals (default all). A goal that is left out is still on the score board
            p = min(75, G[0] - 1 if G else 75); s.window('final', k, 0, p, [[.5, p / FPS, z['kick'], None]] if 'kick' in z else [], hud=hud, sfx=start); prev = p + 1; show = z.get('show', list(range(len(G))))
            for i, g in enumerate(G):
                if i not in show: prev = g + 1; continue
                a = max(prev, g - lead); s.window('final', k, a, g, caps.get(str(i), []), hud=hud, hold=z.get('hold', 1.4), last_man=z.get('last_man', False) and i == len(G) - 1); prev = g + 1
                if i in z.get('replays', []): s.window('final', k, max(G[i - 1] + 1 if i else 0, g - 52), g, hud=hud, replay=True, speed=.45, hold=.7)
                if str(i) in z.get('stares', {}): s.stare(z['stares'][str(i)], 1.3)
            if F - prev > 45: s.window('final', k, F - 45, F, hud=hud)
        s.at(len(s.seg) - 1, s.now - s.seg[-1]['secs'], ['whistle-full', max(0, s.seg[-1]['secs'] - .5), .5]); sc = f['score']
        if k and sc[0] != sc[1]: s.wins[int(sc[1] > sc[0])] += 1
        s.talk(first, t0, z.get('last_man', False))
        body = f'<h1>{{A}} {sc[0]} - {sc[1]} {{B}}</h1>' + (f'<p>Matches won: <b>{{WA}} - {{WB}}</b></p>' if k else '<p>That one <b>did not count</b>.</p>')
        s.window('final', k, F - 2, F - 1, cam='wide', tail=z.get('card_secs', 2.4), card=z.get('card', body), cardT=[0, 99], hud=dict(clock='none'), score=False, names=False, sfx=[['ui-tap', .05, .5]])

    def write(s):
        for i, x in enumerate(s.music): x[2] = s.music[i + 1][1] if i + 1 < len(s.music) else s.now
        for p in s.w.c.glob('*.json'):
            if p.name not in s.keep and p.name != 'edit.json': p.unlink()
        (s.w.c / 'edit.json').write_text(json.dumps(dict(fps=FPS, size=s.size, kits=KITS, segments=s.seg, music=s.music, voice=s.voice))); subprocess.run(['python3', str(H / 'build_viewer.py'), str(s.w.c / 'film.html')], check=True)
        t = 0
        for g in s.seg: print(f"{int(t // 60)}:{t % 60:04.1f}  {g['kind']:5}{g.get('match', g.get('wall', ''))[:14]:15}{g['secs']:5.1f}s  " + ' | '.join(c['text'] for c in g.get('says', [])) + ('  [card]' if g.get('card') else '') + ('  GOAL' if g.get('goal') is not None else '')); t += g['secs']
        print(f'length {int(s.now // 60)}:{s.now % 60:04.1f}, {len(s.seg)} shots', flush=True)
        subprocess.run(['node', str(H / 'cams.mjs'), str(s.w.c)], check=True)          # which way every low shot looks: the side that shows a face
        subprocess.run(['node', str(H / 'ball.mjs'), str(s.w.c), *(['--all'] if s.size[0] < s.size[1] else [])], check=True)          # the final: the camera swings round the play when a robot would hide the ball
        subprocess.run(['node', str(H / 'caps.mjs'), str(s.w.c)], check=True)          # a free place for every caption that covers a face or the ball, and a closer camera when its robot is too small


def step_cut(w, a):
    S = json.loads(Path(a[0]).read_text())
    if not S.get('test') and S.get('dir', 'cut') == 'cut':          # the real film: both answers must exist, and stand in it word for word
        import torch
        from draft import halves
        plain = lambda x: ' '.join(re.sub(r'<[^>]*>', ' ', html.unescape(x)).split()); text = plain(json.dumps(S, ensure_ascii=False).replace('\\"', '"'))
        for t, q in enumerate(torch.load(p, weights_only=True) for p in w.pair(w.best())):
            why = unanswered(q.get('rule_check'))
            if not why and not all(plain(h) in text for h in halves(q['rule_check']) if h): why = 'its answer is not in the story word for word'
            if why and re.search('check the rules', text, re.I): sys.exit(f'Stopped. The film says "ChatGPT got to check the rules first", but {S["names"][t]}: {why}. Put the answer in, or take that card out.')
    c = Cut(w, S); [c.scene(z) for z in c.S['scenes']]; c.write()


def step_go(w, a):
    import time
    os.nice(max(0, 10 - os.nice(0))); test = ['--test'] if '--test' in a else []; T0 = time.time(); log = lambda x: print(time.strftime('%H:%M:%S', time.gmtime()), f'{(time.time() - T0) / 60:6.1f} min ', x, flush=True); run = lambda *c: subprocess.run([str(x) for x in c], check=True, cwd=H)
    log('training'); step_train(w, a); log('clips'); step_clips(w, []); log('final'); step_final(w, [])
    if not (w.d / 'chapter.json').exists(): log('the last chapter'); run('python3', H / 'chapter.py', w.d, *a[:2])
    if not (w.d / 'story.json').exists(): log('first draft of the story'); step_draft(w, test)
    log('cut'); step_cut(w, [w.d / 'story.json']); run('node', H / 'check.mjs', w.d / 'cut'); log('render'); run('node', H / 'render.mjs', w.d / 'cut', '--clean'); log('sound'); run('python3', H / 'mix.py', w.d / 'cut'); run('python3', H / 'mix.py', w.d / 'cut', '--no-voice'); log(f'done: {w.d / "cut/final.mp4"}')


if __name__ == '__main__':
    if len(sys.argv) < 3: sys.exit(__doc__)
    globals()['step_' + sys.argv[2]](Work(sys.argv[1]), sys.argv[3:])
