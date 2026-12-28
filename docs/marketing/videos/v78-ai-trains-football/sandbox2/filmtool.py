"""writes a filmed match (or a crossbar kick) as the small json the viewer reads"""
import json, numpy as np


def cut(f, a, b):
    """frames a to b (not including b), events moved along"""
    P = 2 * f['k']; fr = f['frames'][a:b]; n = 4 * P + 3
    return dict(stage=f['stage'], k=f['k'], teams=f['teams'], fps=30, swap=f['swap'], score=f['score'], events=[[e[0] - a, *e[1:]] for e in f['events'] if a <= e[0] < b], frames=[[round(float(v), 2) for v in r[:n]] + [int(v) for v in r[n:]] for r in fr])


def save(d, path): json.dump(d, open(path, 'w'), separators=(',', ':'))


def kick(F, i, end, team, solo):
    """one crossbar kick: F (frames, kicks, values) from play.crossbar"""
    fr = F[:end[i] * 6 + 1, i]; n = 4 + 3
    return dict(stage='bar', k=1, solo=solo, teams=[team, team], fps=30, swap=False, score=[0, 0], events=[], frames=[[round(float(v), 2) for v in r[:n]] + [int(v) for v in r[n:]] for r in fr])
