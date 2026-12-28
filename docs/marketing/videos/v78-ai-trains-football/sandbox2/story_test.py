"""The story of the TEST cut, written from what the stand-in brains really did. python3 story_test.py A_dir B_dir meet.json out_dir
The words are ours. Every moment comes out of a real save point; the counter shows that save point's true number."""
import sys, numpy as np
from film import Film
A, B, M, OUT = sys.argv[1:5]; f = Film(A, B, M, OUT); C, G = 'Claude', 'ChatGPT'; N = [C, G]; other = lambda t: N[1 - t]
y = lambda text, t0=.3, t1=None, on=None, **k: dict(text=text, t0=t0, on=on, **({} if t1 is None else dict(t1=t1)), **k)


def one():
    m, e = f.find('1v1_g0', 'nobody', lambda e, q: e[1] >= 59)                # nobody has ever seen a ball
    f.add('1v1_g0', m, 0, 330, 11, [y('This is Claude.', 1.0, 6.2, 0), y('This is ChatGPT.', 3.4, 6.2, 1), y('They know ~nothing~ about football.', 6.4, 11)], dict(fall=.35, gap=2.4))
    f.add('1v1_g0', m, 330, 480, 5, [y('Each AI wrote how its own player learns.', .1, 5), y('Now they are on their own.', 2.2, 5)])
    f.add('1v1_g0', m, 1800 - 150, 1800, 7.8, [y('That is the ball, by the way.', .2, 4.6), y('Nobody? In *one minute*?', 5.2, 7.8)], goal=1800, who=-1, drop=[0, 1], length=60)
    m, e = f.find('1v1_g0', 'keeps it', lambda e, q: e[2] < 900); p = e[5]['p']; a = max(0, e[2] - 60)
    f.add('1v1_g0', m, a, a + 270, 9, [y(f'{N[p]} +found it!+', 2.2, 5.2, p), y('And now?', 5.4, 9, p)], dict(push=dict(at=2, len=1.2, amt=.35)))
    m, e = f.find('1v1_g0', 'own goal'); b = e[5]['by']
    f.goal('1v1_g0', m, e, 6, 3.4, [y(f'He is running. {N[b]} is really running.', .4, 5.6, b), y('~Wrong goal.~', 6.5, 9.4)])
    f.jump('1v1_g0', '1v1_g50', 2.6, [y('So they try again. And again.', .1)])
    m, e = f.find('1v1_g50', 'goal', lambda e, q: e[5]['since'] > 8); t = e[5]['team']
    f.goal('1v1_g50', m, e, 6.5, 3.2, [y('Attempt 109.', .2, 3), y(f'+{N[t]} scores!+ In the right goal!', 6.8, 9.7, t)])
    f.jump('1v1_g50', '1v1_g200', 2.4)
    m, e = f.find('1v1_g200', 'goal', lambda e, q: e[5]['team'] == 1 and e[5]['since'] < 12)
    f.goal('1v1_g200', m, e, 6, 3, [y('ChatGPT gets the idea *first*.', .4, 5.8, 1), y('Claude, you are only watching.', 6.3, 9, 1)])
    f.jump('1v1_g200', '1v1_g600', 2.4, [y('Whoever loses falls through the floor.', .1)])
    m, e = f.find('1v1_g600', 'goal', lambda e, q: e[5]['team'] == 1 and e[5]['since'] < 5.5)
    f.goal('1v1_g600', m, e, 4.4, 2.8, [y('Ball. Goal. *Five seconds.*', .4, 7.2, 1)])
    f.add('1v1_g600', m, e[2] + 6, e[2] + 6 + 105, 3.5, [y('In the end they play *11 against 11*.', .1), y('Claude would lose that.', 1.7)])
    f.jump('1v1_g600', '1v1_g4000', 2.8, via=['1v1_g2000'])
    m, e = f.find('1v1_g4000', 'goal', lambda e, q: e[5]['team'] == 0 and 1.2 < e[5]['stole'] < 6)
    f.goal('1v1_g4000', m, e, 7, 3, [y('But Claude has +a new trick+.', .3, 3.4, 0), y('He takes the ball off him!', round(7 - e[5]['stole'] + .1, 2), 9.6, 0)])
    f.jump('1v1_g4000', '1v1_g10000', 2.4, via=['1v1_g7000'])
    m, e = f.find('1v1_g10000', 'goal', lambda e, q: e[5]['lost'] >= 3 and e[5]['since'] < 14)
    f.goal('1v1_g10000', m, e, min(9, e[5]['since'] - .3), 2.8, [y('Now they fight for it.', .4, 4), y('Mine. Yours. *Mine.*', 4.2)])
    f.jump('1v1_g10000', '1v1_final', 2.6, [y('20,000 attempts each.', .1)], via=['1v1_g15000'])
    f.meeting('1v1', 101, 0, [y('This one counts.', .4, 6.6), y('Win it, and a light goes on.', 3, 7)], [], lambda q: [y(f'{q["res"][0]} - {q["res"][1]}. First light: {N[q["won"]]}.', 8.5)])


def bar():
    r = np.random.default_rng(8); sp = [[float(a), float(b)] for a, b in zip(r.uniform(13, 19, 60), r.uniform(-3, 3, 60))]; Z = dict(clock=0, noscore=1)
    miss = lambda tag, t: sorted([k for k in f.kicks(tag, t, sp) if not k[1]], key=lambda k: -k[2])
    f.add('bar_g0', miss('bar_g0', 0)[2][0], 0, 100, 5.2, [y('New room. *New game.*', 1.4), y('Hit the crossbar.', 2.8)], dict(fly={'from': '1v1', 'secs': 2.4}, fall=1.3), board=dict(share=[0, 0]) | Z, prev='1v1')
    for t, i, words in ((0, 1, 'That is not even close.'), (1, 0, 'Neither is that.')):
        k = miss('bar_g0', t)[i]; L = k[3] + 8; f.add('bar_g0', k[0], 0, L, L / 30 + 2, [y(words, round(L / 30 + .1, 2), None, 0)], dict(cam='half'), joy=False, board=dict(share=[0, 0]) | Z)
    f.jump('bar_g0', 'bar_g15000', 2.6, [y('16,383 kicks later', .1)], via=['bar_g375', 'bar_g4500'], film=f.kicks('bar_g15000', 0, sp)[0][0])
    for t in (0, 1):
        k = [k for k in f.kicks('bar_g15000', t, sp) if k[1]][0]; h = k[3] / 30; f.add('bar_g15000', k[0], 0, k[3] + 25, h + 2.6, [y(f'+{N[t]} hits it!+' if t == 0 else f'+So does {N[t]}!+', round(h + .5, 2), None, 0)], dict(cam='half', push=dict(at=round(h - .5, 2), len=.8, amt=.45), shake=round(h, 2)), bar=k[3], joy=True, board=Z)
    f.jump('bar_g15000', 'bar_final', 2.4, via=['bar_g30000', 'bar_g75000'], film=f.kicks('bar_final', 1, sp)[0][0])
    r = np.random.default_rng(102); S10 = [[float(a), float(b)] for a, b in zip(r.uniform(13, 19, 40), r.uniform(-3, 3, 40))]; KA, KB = f.kicks('bar_final', 0, S10, 102), f.kicks('bar_final', 1, S10, 103); sc = [0, 0]; n = 0       # ten kicks each from the same ten spots
    while n < 10 or sc[0] == sc[1]:
        for t, k in ((0, KA[n]), (1, KB[n])):
            hit = k[1]; before = list(sc); sc[t] += hit; first = n == 0 and t == 0; a = 0 if first else max(0, k[3] - 32)
            if not (hit or n < 1 or n >= 9): continue
            w = (k[3] - a) / 30; s = f.add('bar_final', k[0], a, k[3] + 12, w + (1.0 if hit else .6), [y('This one counts: *ten kicks each*.', .1)] if first else [], dict(cam='half') | (dict(shake=round(w, 2)) if hit else {}), board=dict(fix=before, fix2=list(sc), fixT=round(w, 2), clock=0, share=None, n=None, word=f'KICK {n + 1} OF 10' if n < 10 else 'SUDDEN DEATH'), **(dict(bar=k[3], joy=True) if hit else {}))
        n += 1
    w = int(sc[1] > sc[0]); f.lights[1] = w; g = f.seg[-1]; g['secs'] = round(g['secs'] + 2.4, 3); g['hud']['board'] |= dict(lights2=list(f.lights), lightsT=round(g['secs'] - 2.2, 2)); g['says'] = [y(f'{sc[0]} - {sc[1]}. Second light: {N[w]}.', round(g['secs'] - 2.3, 2), g['secs'])]; print('crossbar', sc, 'kicks', n)


one(); bar()
if len(sys.argv) > 5: exec(open(sys.argv[5]).read())
f.write()
