"""The story of the film, written from what the two real brains did. python3 story.py [room ...]   (rooms: one bar three dark five final; nothing = all of them)
The words are ours. Every moment comes out of a real save point; the counter shows that save point's true number; the matches that count come from matches.py."""
import json, os, pickle, sys, numpy as np
from film import Film, HERO
R = os.environ.get('V78', '/home/user/Tierlist/.recordings/v78-ai-trains-football/real2'); OUT = os.environ.get('CUT', R + '/cut'); f = Film(R + '/claude', R + '/chatgpt', R + '/meet.json', OUT); C, G = N = HERO
RES = json.load(open(R + '/matches/results.json')) if os.path.exists(R + '/matches/results.json') else {}; FILM = lambda st: pickle.load(open(f'{R}/matches/{st}.film', 'rb'))
y = lambda text, t0=.3, t1=None, on=None, **k: dict(text=text, t0=round(t0, 2), on=on, **({} if t1 is None else dict(t1=round(t1, 2))), **k)


def pitch(at, stage='11v11', K=11, n=400):
    """they stand still where we put them: a look at them, not a moment of football. at: {player: (x, z, faces x, faces z)}"""
    fr = np.zeros((n, 8 * K + 6 + 2 * K), np.float32); fr[:, 8 * K + 3] = -1
    for k in range(2 * K):
        v = at.get(k, (30, 60, -1, 0)); fr[:, 2 * k], fr[:, 2 * k + 1] = v[:2]; fr[:, 4 * K + 2 * k], fr[:, 4 * K + 2 * k + 1] = v[2:]
    fr[:, 8 * K], fr[:, 8 * K + 1] = at['ball']; return dict(stage=stage, k=K, teams=[dict(name=n) for n in ('CLAUDE', 'CHATGPT')], swap=False, score=[0, 0], events=[], frames=fr)


KEEP = lambda tag, m, e, a, b, says: f.goal(tag, m, e, a, b, says, o=dict(keep=1 if m['frames'][e[2], 8 * m['k']] > 0 else -1))      # the goal stays in the picture
DUEL = {0: (0, -1.3, 0, 1), 11: (0, 1.3, 0, -1), 'ball': (0, 0)}      # Claudio on the left, Chad on the right, eye to eye
def look(secs, a, b=None, says=(), sfx=(), words=(), flash=(), film=None, tag='11v11_final', tall=False, **o):
    """one shot of the edit: camera from a to b, each (place, looks at, how wide)"""
    g = f.add(tag, film or pitch(DUEL), 0, 300, secs, list(says), dict(cam='free', free=dict(a=a, b=b, len=secs, lin=1), star=1, night=1) | o, board=dict(share=None, n=None, word='', clock=0, noscore=1)); g['hud'].update(hero=None, room=0, words=list(words), flash=list(flash)); g['sfx'] = [list(q) for q in sfx]; return g


def faceoff():
    """what they could become: both in the look of the final, 4.8 seconds, a hit on every cut"""
    look(1.6, ([-8.6, 1.5, 0], [0, 2.5, 0], 36), ([-6.6, 1.5, 0], [0, 2.5, 0], 36), [y('to become the *Messi and Ronaldo*', .1, x=330, y=640)], [('boom', 0, .6), ('riser', .5, .22)], flash=[0])
    look(.75, ([-2.7, 2.6, 3.0], [-.3, 2.85, -1.25], 36), ([-2.4, 2.6, 2.5], [-.3, 2.9, -1.25], 34), hide=[11], sfx=[('thud', 0, .8)], words=[dict(t='MESSI', a=.02, b=9, x=76, y=78, c=0, s=170, r=-3)], flash=[0])
    look(.75, ([-2.7, 2.6, -3.0], [-.3, 2.95, 1.25], 36), ([-2.4, 2.6, -2.5], [-.3, 3.0, 1.25], 34), hide=[0], sfx=[('thud', 0, .8)], words=[dict(t='RONALDO', a=.02, b=9, x=24, y=78, c=1, s=150, r=-3)], flash=[0])
    look(1.7, ([-5.2, 1.0, 0], [0, 2.75, 0], 40), ([-4.2, 1.0, 0], [0, 2.8, 0], 38), [y('of *AI football*.', .15, x=520, y=640)], [('boom', 0, .75)], flash=[0], shake=0.)


def rules():
    """the real difference between the two learner files, 1 v 1, at the start of practice: claude.py lines 77-78, 84 and chatgpt.py lines 63, 66-69"""
    m = pitch({0: (0, -4.4, -1, 0), 1: (0, 4.4, -1, 0), 'ball': (-1.3, 0)}, '1v1', 1); g = f.add('1v1_g0', m, 0, 330, 10.6, [y('Each AI wrote *how its own player learns*.', .1, None, x=325, y=84)], dict(cam='free', free=dict(a=([-9.5, 1.7, 0], [0, 1.0, 0], 34), len=9), pose='line'), board=dict(share=None, n=None, word='', clock=0, noscore=1))
    g['hud'].update(room=0, cards=[dict(a=1.0, h="CLAUDE'S RULES", rows=[dict(a=1.3, i='ball', t='Run to the ball', n=1), dict(a=3.1, i='batt', t='Run yourself *tired*'.replace('*', ''), n=1, bad=1)]), dict(a=5.1, h="CHATGPT'S RULES", rows=[dict(a=5.4, i='ball', t='Run to the ball', n=3), dict(a=7.6, i='foot', t='Win a loose ball', n=1)])]); g['sfx'] = [['ui-tap', 1.0, .3], ['star-tick', 1.65, .3], ['uhoh0', 3.45, .06], ['ui-tap', 5.1, .3], ['star-tick', 5.75, .3], ['star-tick', 5.91, .3], ['star-tick', 6.07, .3], ['star-tick', 7.95, .3]]


def cold():
    """seven seconds from what is coming, one piece from each room, no scores: all practice, and one save from the final"""
    A, B = '*ChatGPT* and *Claude* are about to learn *football*.', 'First to *5 points* wins.'
    def bit(tag, m, a, z, says, **o):
        g = f.add(tag, m, a, z, (z - a) / 30, says, dict(nosb=1, cold=1) | o, board=dict(share=None, n=None, word='', clock=0, noscore=1)); g['hud'].update(hero=None, room=0, flash=[0]); g['sfx'] = [['thud', 0, .8]]; return g
    cap = lambda t, x, a, b=None: [y(t, a, b, x=x, y=610)]; side = lambda q, i: 1 if q['frames'][i, 8 * q['k']] > 0 else -1
    r = np.random.default_rng(8); k = [k for k in f.kicks('bar_g15000', 0, [[float(a), float(b)] for a, b in zip(r.uniform(13, 19, 60), r.uniform(-3, 3, 60))]) if k[1]][0]; g = bit('bar_g15000', k[0], k[3] - 22, k[3] + 17, cap(A, 250, .05), cam='bar', shake=.74); g['bar'] = 22
    m, e = f.find('3v3_g1440', 'goal', lambda e, q: e[5]['team'] == 1 and e[5]['assist'] >= 0 and e[5]['passes'] >= 5 and e[5]['since'] < 20); bit('3v3_g1440', m, e[2] - 36, e[2] + 1, cap(A, 250, -1), cam='goal', flip=0 if side(m, e[2]) > 0 else 1)
    m, e = f.find('dark_g800', 'goal', lambda e, q: e[5]['team'] == 0 and e[5]['from_m'] > 18 and e[2] > 200); bit('dark_g800', m, e[2] - 70, e[2] - 31, cap(A, 250, -1, .9), d=.62)
    m, e = f.find('5v5_g1200', 'save', lambda e, q: e[5]['p'] == 5 and 60 < e[2] < 1700 and any(x[1] == 'shot' and 0 < e[2] - x[0] < 60 for x in q['events'])); bit('5v5_g1200', m, e[2] - 26, e[2] + 13, cap(B, 460, .05), push=dict(at=-1, len=.5, amt=.62, k=5))
    bit('11v11_final', FILM('11v11')[1], 756, 812, cap(B, 460, -1), star=1, push=dict(at=-1.2, len=1.6, amt=.76, k=0)); f.seg[-1]['sfx'] = [['boom', 0, .7]]


def one():
    cold()
    m, e = f.find('1v1_g0', 'nobody', lambda e, q: e[1] >= 59 and np.abs(q['frames'][:480, [0, 2]]).max() < 10)      # one where both stay in the picture
    f.add('1v1_g0', m, 0, 285, 9.5, [y(f'This is {C}. Built by Claude.|Opus 5.6, High', .3, 2.7, 0), y(f'This is {G}. Built by ChatGPT.|GPT-6.3 Astra, High', 2.8, 5.2, 1), y('Nobody has told them what *football* is.', 5.3, 7.3), y('*That* is the ball, by the way.', 7.4, x=770, y=490)], dict(fall=-.35, gap=2.2, zoom=dict(d=.74, at=5.2, len=2.2), point=dict(at=7.3)))['sfx'] = [['land', 7.46, .55]]
    f.add('1v1_g0', m, 285, 1730, 2.6, [y('Any second now.', .1)], speed=round(1445 / 30 / 2.6, 3), ff=1)
    f.add('1v1_g0', m, 1730, 1800, 4.4, [y('Nobody scores? *Both get punished.*', 2.0)], goal=1800, who=-1, drop=[0, 1], length=60)
    m, e = f.find('1v1_g0', 'keeps it', lambda e, q: 195 < e[2] < 1200); p = e[5]['p']; a = e[2] - 195
    f.add('1v1_g0', m, a, a + 72, 2.4, [y('They get *hundreds of thousands* of attempts', .1)])
    faceoff()
    f.add('1v1_g0', m, a + 72, a + 354, 9.4, [y('They will get good. Then they will get *sneaky*.', .5, 3.6), y(f'{N[p]} +found it!+', 4.3, 6.8, p), y('And now?', 7.0, None, p)], dict(push=dict(at=4.1, len=1.2, amt=.35)))
    m, e = f.find('1v1_g0', 'own goal'); b = e[5]['by']
    f.goal('1v1_g0', m, e, 5, 2.6, [y(f'Go on, {N[b]}. Go on!', .4, 4.7, b), y('~Wrong goal.~', 5.4)])
    rules()
    f.jump('1v1_g0', '1v1_g50', 2.6, [y('The rest they learn *alone*.', .1)])
    m, e = f.find('1v1_g50', 'goal', lambda e, q: e[5]['since'] > 8 and e[5]['stole'] > 20); t = e[5]['team']
    f.goal('1v1_g50', m, e, 5, 2.7, [y('Attempt 109.', .2, 2.6), y(f'+{N[t]} scores!+ In the right one!', 5.2, x=600, y=470)])
    f.jump('1v1_g50', '1v1_g600', 2.8, [y('Let one in, and *you get punished*.', .1)], via=['1v1_g200', '1v1_g400'])
    m, e = f.find('1v1_g600', 'goal', lambda e, q: e[5]['team'] == 1 and e[5]['since'] < 5)
    f.goal('1v1_g600', m, e, 4.0, 2.4, [y(f'{G} learns *faster*.', .3, 3.8, 1), y('Ball. Goal. *Four seconds.*', 4.2)])
    f.add('1v1_g600', m, e[2] + 6, e[2] + 6 + 126, 4.2, [y('In the end they play *11 against 11*.', .1), y(f'You would lose that, {C}.', 2.2)])
    f.jump('1v1_g600', '1v1_g3000', 2.8, via=['1v1_g1200', '1v1_g2000'])
    m, e = f.find('1v1_g3000', 'goal', lambda e, q: e[5]['team'] == 0 and 1.5 < e[5]['stole'] < 5 and e[5]['since'] > 5); k = min(6, e[5]['since'] - .2)
    f.goal('1v1_g3000', m, e, k, 2.6, [y(f'Then {C} finds +a trick+.', .3, k - e[5]['stole'] - .1, 0), y('He takes it *off* him!', k - e[5]['stole'] + .1, None, 0)])
    f.jump('1v1_g3000', '1v1_final', 5.6, [y('20,000 attempts.', 2.3, 3.7), y(f'{C} is behind in *every single test*.', 3.8)], land=2.2, via=['1v1_g4000', '1v1_g7000', '1v1_g10000', '1v1_g15000', '1v1_g18000'])
    r = RES['1v1']; f.meeting('1v1', r, FILM('1v1'), 0, {1: [y('Two.', .2)], 3: [y(f'{C}? *Four - nil?*', .2)], 'end': [y(f'{max(r["score"])} - {min(r["score"])}. {f.lead("1v1", r["won"])}', .4), y('They have never *kicked* a ball.', 2.6)]}, show=[0, 1, 3, 12])


def bar():
    r = np.random.default_rng(8); sp = [[float(a), float(b)] for a, b in zip(r.uniform(13, 19, 60), r.uniform(-3, 3, 60))]; Z = dict(clock=0, noscore=1); D = f.D
    f.add('bar_g0', f.kicks('bar_g0', 0, sp)[1][0], 0, 100, 4.8, [y('New room. *New game.*', 1.4), y('Hit the crossbar.', 2.7)], dict(fly={'from': '1v1', 'secs': 2.4, 'v': 2}, fall=1.3), board=dict(share=[0, 0]) | Z, prev='1v1')
    a, b = f.kicks('bar_g0', 0, sp), f.kicks('bar_g0', 1, sp); walk = [k for k in a if k[0]['frames'][:-45, 6].max() < .1 and 70 < k[3] < 100][0]; wild = max((k for k in b if k[0]['frames'][k[3], 4] > 19.5), key=lambda k: k[0]['frames'][k[3], 6])
    L = walk[3]; f.add('bar_g0', walk[0], 0, L + 3, L / 30 + 2.1, [y('No. You have to *kick* it.', L / 30 - .3)], dict(cam='half'), joy=False, board=dict(share=[0, 0]) | Z)
    L = wild[3] + 6; f.add('bar_g0', wild[0], 0, L, L / 30 + 2.1, [y('That is not even *close*.', L / 30 + .1)], dict(cam='half'), joy=False, board=dict(share=[0, 0]) | Z)
    f.jump('bar_g0', 'bar_g15000', 3.8, [y(f"{D['bar_g15000']['games']:,} kicks later", 2.2)], land=2.1, via=[q for q in ('bar_g1500', 'bar_g4500') if q in D], film=f.kicks('bar_g15000', 0, sp)[0][0])
    for t in (0, 1):
        k = [k for k in f.kicks('bar_g15000', t, sp) if k[1]][0]; h = k[3] / 30; f.add('bar_g15000', k[0], 0, k[3] + 25, h + 2.4, [y(f'+{C} hits it!+' if t == 0 else f'+So does {G}!+', h + .5)], dict(cam='half', push=dict(at=round(h - .5, 2), len=.8, amt=.3), shake=round(h, 2)), bar=k[3], joy=True, board=Z)
    f.jump('bar_g15000', 'bar_final', 3.8, [y('150,000 kicks. Each.', 2.2)], land=2.1, via=['bar_g30000', 'bar_g75000'], film=f.kicks('bar_final', 1, sp)[0][0])
    q = RES['bar']; F = FILM('bar'); sc = [0, 0]; PT = 'FOR A POINT'
    for n in range(q['kicks']):
        for t in (0, 1):
            fr0, end = F[t]; fr = fr0[:end[n] * 6 + 1, n]; hit = q['hits'][t][n]; k3 = int(np.argmin(np.hypot(np.abs(fr[:, 4]) - 20, fr[:, 6] - 2.44))) if hit else int(np.argmax(np.abs(fr[:, 4]))); K = dict(stage='bar', k=1, solo=t, teams=[dict(name=x) for x in N], swap=False, score=[0, 0], events=[], frames=np.concatenate([fr, np.repeat(fr[-1:], 45, 0)]))
            before = list(sc); sc[t] += hit; first = n == 0 and t == 0; last = n == q['kicks'] - 1 and t == 1; a = 0 if first or last else max(0, k3 - 32)
            if not (hit or n < 1 or n >= 9): continue
            if first: f.banner('bar_final', K, o=dict(cam='half'), board=dict(fix=[0, 0], clock=0, share=None, n=None, point=PT, sub='KICK 1 OF 10'))
            w = (k3 - a) / 30; f.add('bar_final', K, a, k3 + 12, w + (1.6 if last else 1.0 if hit else .6), [y('*Ten kicks each.*', .1)] if first else [y(f'Last kick. *{sc[0]} - {before[1]}.*', .15, w)] if last else [], dict(cam='half') | (dict(shake=round(w, 2)) if hit else {}), board=dict(fix=before, fix2=list(sc), fixT=round(w, 2), clock=0, share=None, n=None, point=PT, sub=f'KICK {n + 1} OF 10' if n < 10 else 'NEXT ONE WINS'), **(dict(bar=k3, joy=True) if hit else {}))
    w = q['won']; f.lights[1] = w; g = f.seg[-1]; g['secs'] = round(g['secs'] + 3.8, 3); g['hud']['board'] |= dict(lights2=list(f.lights), lightsT=round(g['secs'] - 3.8, 2)); g['says'] = g['says'] + [y(f'{max(sc)} - {min(sc)}. {f.lead("bar", w)}', g['secs'] - 3.9, g['secs'] - 1.9), y('They have never had a *team-mate*.', g['secs'] - 1.8, g['secs'])]


def three():
    D = f.D; K = 24; m, e = f.find('3v3_g0', 'scrap')
    f.add('3v3_g0', m, 0, 225, 7.5, [y('New room. And now I *copy* them.', 1.2, 4.2), y('Three bodies. *One brain.*', 4.4)], dict(fly={'from': 'bar', 'secs': 2.4, 'v': 2}, copy=dict(n=1, at=3.0)), prev='bar')
    a = e[2]; f.add('3v3_g0', m, a, a + 180, 6, [y('Six players. *One* ball.', .5)])
    m, e = f.find('3v3_g0', 'bar', lambda e, q: 200 < e[2] < 1700); f.add('3v3_g0', m, e[2] - 100, e[2] + 60, 5.9, [y('That was the *last* room.', 3.9)], dict(shake=3.33), bar=e[2], joy=False, drop=[e[5]['p']])
    f.jump('3v3_g0', '3v3_g1440', 2.8, [y('Again, and again, and again.', .1)], via=['3v3_g120', '3v3_g480', '3v3_g720'])
    m, e = f.find('3v3_g1440', 'goal', lambda e, q: e[5]['team'] == 1 and e[5]['assist'] >= 0 and e[5]['passes'] >= 5 and e[5]['since'] < 20); f.goal('3v3_g1440', m, e, 7.5, 2.8, [y('Wait. Did he just *pass* it?', 2.2, 5), y('Pass. Pass. Pass. +Goal.+', 7.7)])
    m, e = f.find('3v3_g1440', 'nobody', lambda e, q: e[1] > 45 and q['frames'][e[2] + 600, K + 1] < 0); a = e[2] + 250; f.add('3v3_g1440', m, a, a + 60, 2, [y('Pick it up.', .3)]); f.add('3v3_g1440', m, a + 60, 1680, 2.4, [y('*Anyone?*', .2)], speed=round((1620 - a) / 72, 3), ff=1); f.add('3v3_g1440', m, 1680, 1799, 6.4, [y('It is *right there*.', .5, 3.8), y('Nobody. *Six* of them.', 4.3)], dict(push=dict(at=.3, len=1.6, amt=.42, k=3)), goal=1799, who=-1, drop=list(range(6)), length=60)
    f.jump('3v3_g1440', '3v3_g4800', 3.2, [y(f"{C} wins *{D['3v3_g1440']['wins'][0]} in {D['3v3_g1440']['meetings']}*. Keep going.", .1)], via=['3v3_g2400', '3v3_g3600'])
    far = lambda t, d: lambda e, q: e[5]['team'] == t and e[5]['from_m'] > d and e[5]['since'] > 4
    m, e = f.find('3v3_g4800', 'goal', far(0, 18)); KEEP('3v3_g4800', m, e, 4.5, 2.8, [y('There is *no goalkeeper* in this room.', .3, 4.4), y(f'{C} noticed.', 4.8, None, 0)])
    f.jump('3v3_g4800', '3v3_g8400', 2.0)
    m, e = f.find('3v3_g8400', 'goal', far(1, 21)); KEEP('3v3_g8400', m, e, 3.4, 2.4, [y(f'So did {G}.', 3.6)])
    m, e = f.find('3v3_g12000', 'goal', far(1, 21)); KEEP('3v3_g12000', m, e, 2.6, 2.6, [y('Enjoy it while it *lasts*.', 2.8)])
    f.jump('3v3_g12000', '3v3_final', 3.6, [y('24,000 games of practice.', 2.0)], land=1.9, via=['3v3_g18000'])
    r = RES['3v3']; f.meeting('3v3', r, FILM('3v3'), 2, {3: [y('Four - nil. But this time it is *Chad*.', .1)], 4: [y('One.', .2)], 7: [y('Three.', .2)], 8: [y('*One more!*', .2)], 'end': [y(f'{max(r["score"])} - {min(r["score"])}. {f.lead("3v3", r["won"])}', .5)]}, show=[0, 3, 4, 7, 8], last=4, near=(4, 7, 8))
    m = f.look('3v3_final')[1][3][2]; f.add('3v3_final', m, 200, 326, 4.2, [y('From now on, they only see *this far*.', .2, 2.5), y('Lights out.', 2.6)], dict(sight=.2, dim=2.6), board=dict(share=None, n=None, word=''))


def dark():
    m, e = f.find('dark_g800', 'goal', lambda e, q: e[5]['team'] == 0 and e[5]['from_m'] > 18 and e[2] > 200); f.goal('dark_g800', m, e, 3.2, 2.4, [y('They see *six metres*.', .1, 3.1), y(f'He scored from *{e[5]["from_m"]:.0f} metres*.', 3.4)])
    r = RES['dark']; f.meeting('dark', r, FILM('dark'), 3, {0: [y('*Already?*', .2)], 'end': [y(f'{max(r["score"])} - {min(r["score"])}. {f.lead("dark", r["won"])}', .4), y('They have never had a *goalkeeper*.', 2.6)]}, last=1.2, extra=[(3.4, 6.4, [y('Has anybody *seen* it?', 1.3)], None)])


def LASTSIDE(): q = FILM('5v5')[0]; return 1 if q['frames'][-1, 8 * q['k']] > 0 else -1      # where the deciding goal goes in


def five():
    m = f.look('5v5_g0')[1][1][2]; f.add('5v5_g0', m, 0, 210, 7, [y('*Five* of each now.', 1.4, 3.8), y('And the first one goes *in goal*.', 4.0)], dict(fly={'from': 'dark', 'secs': 2.4, 'v': 2}, copy=dict(n=3, at=2.6)), prev='dark')
    m, e = f.find('5v5_g0', 'own goal', lambda e, q: e[5]['by'] == 0 and e[2] > 180); f.goal('5v5_g0', m, e, 5.6, 3, [y(f'{C}, you can use your *hands* now.', .3, 3.2), y('~Wrong goal.~ *Again.*', 5.8)], push=False, o=dict(push=dict(at=3.4, len=1.6, amt=.5)))
    f.jump('5v5_g0', '5v5_g1200', 2.8, via=['5v5_g120', '5v5_g240', '5v5_g720'])
    shot = lambda t, d: (lambda e, q: (e[5]['p'] == (5 if t else 0)) and 60 < e[2] < 1700 and any(x[1] == 'shot' and 0 < e[2] - x[0] < 60 for x in q['events']))
    m, e = f.find('5v5_g1200', 'save', shot(1, 20)); f.add('5v5_g1200', m, e[2] - 75, e[2] + 60, 4.5, [y('No more free goals.', .3, 2.4), y(f'{G} saves it!', 2.7)], dict(push=dict(at=1.3, len=1.1, amt=.42, k=5)))
    f.jump('5v5_g1200', '5v5_g6000', 3.4, [y(f'And look who is *winning*.', .9)], via=['5v5_g1800', '5v5_g2400', '5v5_g4200'])
    m, e = f.find('5v5_g6000', 'own goal', lambda e, q: e[5]['by'] == 5 and e[2] > 150); f.goal('5v5_g6000', m, e, 4.6, 2.9, [y(f'How is {C} winning?', .3, 3.4), y('Oh. *That* is how.', 4.9)])
    f.jump('5v5_g6000', '5v5_final', 3.6, [y('12,000 games of practice.', 2.0)], land=1.9, via=['5v5_g9000', '5v5_g10800'])
    r = RES['5v5']; f.meeting('5v5', r, FILM('5v5'), 4, {0: [y(f'+{G}\'s team scores.+', .2)], 1: [y(f'*{G}.* That is your *own goal*.', .2)], 'end': [y(f'{max(r["score"])} - {min(r["score"])}. {f.lead("5v5", r["won"])}', .5), y('They have never had *this much room*.', 2.7)]}, show=[0, 1], last=5, cel=2.4, extra=[(60.1, 1.5, 'NEXT GOAL WINS', None), (60.1, 63.4, [y('One each. *Next goal wins.*', .1)], dict(keep=LASTSIDE()))], near=(0,), face=(1,)); f.seg[-1]['o']['keep'] = LASTSIDE()


def lineup(at):
    """the 22 stand still, facing the camera: not a moment of football, only a look at them. at: {player: (x, z)}, the rest is out of the picture"""
    fr = np.zeros((400, 8 * 11 + 6 + 22), np.float32); fr[:, 91] = -1
    for k in range(22): fr[:, 2 * k], fr[:, 2 * k + 1] = at.get(k, (30, 60)); fr[:, 44 + 2 * k] = -1
    fr[:, 88], fr[:, 89] = at['ball']; return dict(stage='11v11', k=11, teams=[dict(name=n) for n in ('CLAUDE', 'CHATGPT')], swap=False, score=[0, 0], events=[], frames=fr)


def final():
    f.D['11v11_final'] = dict(f.D['11v11_final'], total=226000)      # the save point is match 226,001: a batch finishes together
    r = RES['11v11']; t = '11v11_final'; w = r['won']; star = dict(star=1)
    back = {k: (3.4 + 1.9 * ((k % 11 - 1) // 5), (-1 if k < 11 else 1) * (1.6 + 1.75 * ((k % 11 - 1) % 5))) for k in range(22) if k % 11}
    m = f.look('11v11_g0', games=8)[1][2][2]; f.add('11v11_g0', m, 0, 225, 7.5, [y('*Eleven* of each. Still one brain.', 2.0, 4.8), y(f'Find {C}. Find {G}.', 4.9)], dict(fly={'from': '5v5', 'secs': 2.6, 'v': 2}, copy=dict(n=5, at=2.7)), prev='5v5')
    m, e = f.find('11v11_g0', 'nobody', lambda e, q: 200 < e[2] < 2600, games=8); f.add('11v11_g0', m, e[2], e[2] + 150, 5, [y('*Twenty-two* players.', .3, 2.2), y('Nobody wants to fetch it.', 2.3)], dict(push=dict(at=.6, len=1.6, amt=.3)))
    f.jump('11v11_g0', '11v11_g1200', 2.6, [])
    m, e = f.find('11v11_g1200', 'goal', lambda e, q: e[5]['team'] == 0 and e[5]['from_m'] > 40 and e[5]['since'] < 12); f.add('11v11_g1200', m, e[2] - 130, e[2] + 1, 7.4, [y(f'{C} {e[5]["by"] + 1} tries it from *{e[5]["from_m"]:.0f} metres*.', 4.9)], dict(push=dict(at=4.4, len=.8, amt=.6, k=e[5]['by'])), goal=e[2], who=0, own=False)
    f.jump('11v11_g1200', '11v11_g1800', 2.4, [])
    m = [q for a, b, q in f.look('11v11_g1800', 32)[1] if (a, b) == (False, 9)][0]; k = next(e for e in m['events'] if e[1] == 'goal' and abs(e[0] - 1974) < 9)      # three passes, then the goal
    f.add('11v11_g1800', m, k[0] - 200, k[0] + 1, 9.6, [y('One.', 2.2, 3.4), y('Two.', 5.0, 6.0), y('Three passes. *Goal.*', 7.4)], dict(push=dict(at=7.0, len=.8, amt=.6, k=k[3]['by'])), goal=k[0], who=0, own=False)
    f.jump('11v11_g1800', '11v11_g4200', 2.4, [])
    m = [q for a, b, q in f.look('11v11_g4200', 32)[1] if (a, b) == (True, 1)][0]; k = next(e for e in m['events'] if e[1] == 'goal' and abs(e[0] - 3564) < 9); print('last second:', [(e[0], e[2]) for e in m['events'] if e[1] == 'goal'], len(m['frames']))
    f.add('11v11_g4200', m, k[0] - 225, k[0] + 1, 10.6, [y('1 - 1. *Nine seconds* left.', .2, 2.4), y(f'+{G}+, with *one second* left.', 8.1)], dict(push=dict(at=7.7, len=.8, amt=.6, k=k[3]['by'])), goal=k[0], who=1, own=False)
    f.jump('11v11_g4200', t, 4.4, [y('*226,000 attempts* each. This is the last one.', 2.1)], land=2.0)
    lead = int(r['head_start'][1] > r['head_start'][0]); n = [f.lights.count(0), f.lights.count(1)]
    f.add(t, lineup({0: (0, -1.25), 11: (0, 1.25), 'ball': (-1.2, 0), **back}), 0, 396, 13.2, [y('226,000 attempts.', .4, 1.9), y('They have started *dressing the part*.', 2.0, 5.2), y(f'{N[lead]} won more points, {max(n)} - {min(n)}. So he starts *1 - 0 up*.', 5.4, 8.3), y('The final is worth *3 points*.', 8.4, 10.7), y(f'{C} can still *draw level*.', 10.8)], dict(cam='line', pose='line', **star), board=dict(share=None, n=None, word='THE FINAL', clock=0, noscore=1))
    # the one real final, 28 Dec 2026: Chad 2 - 0 (he started 1 - 0 up). Every moment below is where it happened in the match; a "save" is a ball that was going in
    H = FILM('11v11'); q = dict(board=dict(live=1, n=None, point='THE FINAL', share=None, add=[0, 0])); assert r['score'] == [0, 2] and w == 1
    def fast(h, a, z):
        n = float(np.clip((z - a) / 30 / 22, 1.0, 3.0))
        if z - a > 45: f.add(t, H[h], a, z, n, o=star, quick=1, speed=round((z - a) / 30 / n, 3), length=180 * (2 - h), **board(h))
    board = lambda h: dict(board=dict(q['board'], half=h))
    def show(h, a, z, says, push=None, extra=0, **k): f.add(t, H[h], a, z, (z - a) / 30 + extra, says, dict(star, **({'push': push} if push else {})), length=180 * (2 - h), **k, **board(h))
    near = lambda k, at, amt=.72: dict(at=at, len=.8, amt=amt, k=k)
    f.banner(t, H[0], 'THE FINAL', star, length=360, **board(0)); show(0, 0, 270, [y(f'{C} or {G}? *Say it now.*', 1.2, 5.5)])
    fast(0, 270, 540); show(0, 540, 690, [y(f'{C} 7, from his *own half*.', .7, 2.6), y('No.', 3.4)], near(11, 2.4, .4))
    fast(0, 690, 880); show(0, 880, 1050, [y(f'{C} *stops* it.', 2.8)], near(0, 1.7))
    fast(0, 1050, 4260); show(0, 4260, 4450, [y(f'{G} *saves* it!', 3.75)], near(11, 2.8))
    fast(0, 4450, 4630); show(0, 4630, 4885, [y(f"+{G}+'s team. *2 - 0*.", 8.7, 10.6), y(f'{C} needs *two* now.', 10.8)], dict(at=7.6, len=1., amt=.5, k=21), 4.4, goal=4884, who=1, own=False, drop=[], net=1)
    fast(0, 4891, 5400); show(1, 0, 190, [y('Half time. They swap *ends*.', .1, 2.4), y(f'{G} saves it!', 4.35)], dict(at=3.4, len=.8, amt=.5, k=11))
    fast(1, 190, 690); show(1, 690, 850, [y(f'So does {C}!', 2.75)], near(0, 1.9))
    fast(1, 850, 2580); show(1, 2580, 2750, [y(f'{G} *again*!', 3.95)], dict(at=2.6, len=1., amt=.4, k=11))
    fast(1, 2750, 2900); show(1, 2900, 3090, [y(f'{C} is *close* now.', .6, 2.8), y(f'{G}. *Again.*', 3.7)], near(11, 2.7, .5))
    fast(1, 3090, 3330); show(1, 3330, 3510, [y('On the *line*!', 4.3)], near(11, 3.2, .6))
    fast(1, 3510, 4741)
    f.add(t, H[1], 4741, 5370, 629 / 30, [], star, length=179.999, **board(1))['reuse'] = 1      # the last 21 seconds without a word: cut out of version 1 as it was
    g = f.add(t, H[1], 5370, 5400, 10, [y(f'{G} wins, *2 - 0*.', 1.3, 3.3), y('*7 - 1* on points.', 4.5, 6.6), y('That was football, *by the way*.', 7.0)], dict(star, push=dict(at=1.2, len=1.6, amt=.5, k=11)), goal=5400, who=1, drop=list(range(11)), length=179.999, **board(1)); g['after'] = [0, 2]; g['hud']['board'] |= dict(lights2=[*f.lights, 1, 1, 1], lightsT=3.5, plus=3)
    f.add(t, lineup({11 * w: (0, -2.3), 'ball': (-.6, -.9)}), 0, 300, 9.5, [y(f'Comment what {C} and {G} should do *next*.', .5, x=60, y=600)], dict(cam='line', pose='line', **star), board=dict(share=None, n=None, word='', clock=0, noscore=1))['hud'].update(hero=None, room=0)
ROOMS = dict(one=one, bar=bar, three=three, dark=dark, five=five, final=final)
if __name__ == '__main__':
    todo = sys.argv[1:] or list(ROOMS)
    for i, x in enumerate(('1v1', 'bar', '3v3', 'dark', '5v5')):
        if x in RES and i < list(ROOMS).index(todo[0]): f.lights[i] = RES[x]['won']
    MUSIC = dict(one='02-working-it-out', bar='04-dribble', three='10-good-spell', dark='05-under-the-cosh', five='09-last-attack', final='11-final-boss')
    for k in todo:
        t0 = sum(g['secs'] for g in f.seg); f.room = list(ROOMS).index(k) + 1; ROOMS[k](); c0 = sum(g['secs'] for g in f.seg if g['o'].get('cold')); T = np.cumsum([t0] + [g['secs'] for g in f.seg]); e = [i for i, g in enumerate(f.seg) if g['o'].get('night')]; end = round(sum(g['secs'] for g in f.seg), 2)
        if not e: f.music.append([MUSIC[k], round(t0, 2), end, .3]); continue
        a, b = float(T[e[0]]), float(T[e[-1] + 1]); f.music += [['11-final-boss', 0, round(c0, 2), .5, 0], [MUSIC[k], round(t0 + c0, 2), round(a, 2), .3], ['11-final-boss', round(a, 2), round(b, 2), .5, 0], [MUSIC[k], round(b, 2), end, .3, round(b, 2)]]
    f.write()
