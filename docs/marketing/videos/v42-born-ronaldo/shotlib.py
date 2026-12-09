"""Small helpers for writing the shot list (shots.py). Plain data in, plain data out.

A shot = one picture on screen, cut on a word of a line.
  S(scene, at=None, ov=[...], **fx)
    scene : ('hill', {...})  or ST('stadium', {...}, item, item...)  or SPLIT(sceneA, sceneB)
    at    : the word the cut lands on ('Age', or ('you', 2) for the 2nd 'you'); None = line start
    ov    : overlays (pill, stamp, tag ...) from the O helpers below
    fx    : sat=1, drain=None (sat at the end), sepia=0, cut='fade'|'hard'|'vhs'|'shatter'|'black',
            f=(x,y) focus for close framings, z=(z0,z1) zoom, pan=(dx,dy) drift in px,
            anim=('param',[values],fps) moving parts, shake=t, sfx='whoosh'|'impact'|None
"""
import hashlib, json

def ST(bg, bgo=None, *items, vig=True):
    return ('stage', {'bg': bg, 'bgo': bgo or {}, 'items': [list(i) for i in items], 'vig': vig})
def I(name, **o): return (name, o)
def CR(**o): return ('cr', o)
def MAN(**o): return ('man', o)
def KID(**o): return ('kid', o)
def FAM(who, x, y, **o): o.update(who=who, x=x, y=y); return ('fam', o)
def SPLIT(a, b, sepA=1, sepB=0): return ('split', {'a': a, 'b': b, 'sepA': sepA, 'sepB': sepB})
def BLACK(): return ST('black')

def S(scene, at=None, ov=None, **fx):
    return {'sc': scene, 'at': at, 'ov': ov or [], 'fx': fx}

# ---- overlays. t = seconds after the shot starts, w = a word of the line (overrides t)
def _o(kind, o, t=None, w=None, anim='pop', until=None, sfx=None):
    return {'kind': kind, 'o': o, 't': t, 'w': w, 'anim': anim, 'until': until, 'sfx': sfx}
def pill(text, x=430, y=190, ang=-5, fs=46, **k): return _o('pill', {'text': text, 'x': x, 'y': y, 'ang': ang, 'fs': fs}, **k)
def stamp(text, x=1440, y=250, ang=-9, fs=78, **k): k.setdefault('anim', 'slam'); k.setdefault('sfx', 'stamp'); return _o('stamp', {'text': text, 'x': x, 'y': y, 'ang': ang, 'fs': fs}, **k)
def tag(text, **k): return _o('tag', {'text': text}, **k)
def age(text, x=70, y=60, **k): k.setdefault('anim', 'slam'); k.setdefault('sfx', 'stamp'); return _o('age', {'text': text, 'x': x, 'y': y}, **k)
def cap(text, **k): k.setdefault('anim', 'fade'); return _o('caption', {'text': text}, **k)
def quote(text, **k): k.setdefault('anim', 'fade'); return _o('quote', dict({'text': text}, **{kk: k.pop(kk) for kk in list(k) if kk in ('fs', 'col', 'italic', 'font')}), **k)
def small(text, y=1000, **k): k.setdefault('anim', 'fade'); return _o('small', {'text': text, 'y': y}, **k)
def score(home, sc, away, y=70, **k): k.setdefault('sfx', 'impact'); return _o('score', {'home': home, 'score': sc, 'away': away, 'y': y}, **k)
def counter(text, x=960, y=560, fs=170, **k): k.setdefault('anim', 'slam'); k.setdefault('sfx', 'impact'); return _o('counter', {'text': text, 'x': x, 'y': y, 'fs': fs}, **k)
def count(a, b, fmt, x=960, y=560, fs=170, dur=1.0, **k):
    """A rolling number: a list of counter frames, swapped over dur seconds."""
    k.setdefault('anim', 'roll'); return _o('count', {'a': a, 'b': b, 'fmt': fmt, 'x': x, 'y': y, 'fs': fs, 'dur': dur}, **k)
def cal(top, big, x=960, y=540, s=1, **k): k.setdefault('sfx', 'flip'); return _o('calendar', {'top': top, 'big': big, 'x': x, 'y': y, 's': s}, **k)
def cross(x, y, r=70, **k): k.setdefault('anim', 'slam'); k.setdefault('sfx', 'impact'); return _o('cross', {'x': x, 'y': y, 'r': r}, **k)
def tick(x, y, **k): return _o('tick', {'x': x, 'y': y}, **k)
def textR(text, x, y, fs=60, **k):
    o = {'text': text, 'x': x, 'y': y, 'fs': fs}
    for kk in ('font', 'col', 'anchor', 'w', 'ls', 'sw'):
        if kk in k: o[kk] = k.pop(kk)
    return _o('textR', o, **k)
def clockO(text, **k): return _o('clock', {'text': text}, **k)
def wcs(n, y=880, **k): return _o('wcs', {'n': n, 'y': y}, **k)
def buttons(**k): return _o('buttons', {}, **k)
def rew(**k): k.setdefault('anim', 'none'); return _o('rew', {}, **k)

def key(kind, o):
    return hashlib.md5(json.dumps([kind, o], sort_keys=True).encode()).hexdigest()[:12]
def midroll(**k): k.setdefault('anim', 'fade'); return _o('midroll', {}, **k)
def subcard(sub, title, **k): k.setdefault('anim', 'chapter'); k.setdefault('sfx', 'boom'); return _o('chapter', {'sub': sub, 'title': title, 'num': ''}, **k)
def tally(**k): k.setdefault('anim', 'fade'); return _o('tally', {}, **k)
def raw(kind, o, **k): return _o(kind, o, **k)
