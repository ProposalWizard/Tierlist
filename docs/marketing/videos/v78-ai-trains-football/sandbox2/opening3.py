"""Version 3: a new opening on version 2. CUT=<folder> python3 opening3.py : the introductions, a montage with no scores, then 'Nobody has told them'. The rest of the film is not touched."""
from story import *
T = dict(txt=1.7); m, e = f.find('1v1_g0', 'nobody', lambda e, q: e[1] >= 59 and np.abs(q['frames'][:480, [0, 2]]).max() < 10)
f.room = 1
f.add('1v1_g0', m, 0, 156, 5.2, [y(f'This is {C}. Built by Claude.|Opus 5.6, High', 0, 2.65), y(f'This is {G}. Built by ChatGPT.|GPT-6.3 Astra, High', 2.7, 5.2)], dict(fall=-.8, gap=2.6, zoom=dict(d=.74, at=9, len=1), cutsound=1, txty=566) | T)
def bit(tag, m, a, z, says, **o):
    g = f.add(tag, m, a, z, (z - a) / 30, says, dict(nosb=1, cutsound=1) | T | o, board=dict(share=None, n=None, word='', clock=0, noscore=1)); g['hud'].update(hero=None, room=0, flash=[0]); g['sfx'] = [['thud', 0, .8]]
A, B = 'They are about to learn *football*.', 'First to *5 points* wins.'
q, e = f.find('1v1_g3000', 'goal', lambda e, q: e[5]['team'] == 0 and 1.5 < e[5]['stole'] < 5 and e[5]['since'] > 5); a = int(e[2] - e[5]['stole'] * 30); bit('1v1_g3000', q, a - 24, a + 21, [y(A, .02)], cam='v', v=dict(k=[0, 1], ball=1, el=20, min=8.5, drop=.12))
q, e = f.find('dark_g800', 'goal', lambda e, q: e[5]['team'] == 0 and e[5]['from_m'] > 18 and e[2] > 200); bit('dark_g800', q, e[2] - 70, e[2] - 28, [y(A, -1)], d=.62)
bit('11v11_final', FILM('11v11')[0], 4650, 4704, [y(B, .02)])
bit('1v1_final', pitch({0: (0, -1.75, -1, 0), 1: (0, 1.75, -1, 0), 'ball': (30, 60)}, '1v1', 1), 0, 66, [y('One wins. One *loses*.', .1)], cam='free', free=dict(a=([-9.6, 1.35, 0], [0, 1.0, 0], 32), b=([-8.8, 1.35, 0], [0, 1.0, 0], 32), len=2.2, lin=1), pose='line', sil=1, noball=1); f.seg[-1]['sfx'] = [['boom', 0, .7]]
f.add('1v1_g0', m, 156, 285, 4.3, [y('Nobody has told them what *football* is.', .1, 2.1), y('*That* is the ball, by the way.', 2.2, x=770, y=490)], dict(zoom=dict(d=.74, at=0, len=2.2), point=dict(at=2.1)))['sfx'] = [['land', 2.26, .55]]
f.write()
