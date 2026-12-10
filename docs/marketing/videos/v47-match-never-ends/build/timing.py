# v47 timing hook: shot times were written against the v1 voice (timed_v1.json).
# When the new voice lands in vo2/, every time is warped piecewise-linearly so each
# word's v1 start maps to the same word's v2 start. Usage:
#   python3 timing.py            -> report what vo2 holds and write WORK/timed.json + audio.json from it
#   import timing; timing.warp(t) -> v2 seconds for a v1 time (identity until vo2 exists)
import json, os, re, glob, difflib, bisect
WORK = '/home/user/Tierlist/.recordings/v47-match-never-ends/'
VO2 = WORK + 'vo2/'
V1 = json.load(open(WORK + 'timed_v1.json'))

def _norm(w): return re.sub(r"[^a-z0-9']", '', w.lower())

def _words(d):
    """Accept {'words': [...]} or a bare list; word keys w/word/text and s/start, e/end."""
    ws = d['words'] if isinstance(d, dict) else d
    out = []
    for x in ws:
        w = x.get('w', x.get('word', x.get('text', '')))
        s = x.get('s', x.get('start')); e = x.get('e', x.get('end', s))
        if s is None or not _norm(w): continue
        out.append(dict(w=w, s=float(s), e=float(e), line=x.get('line', 0)))
    return out

def load_v2():
    if not os.path.isdir(VO2): return None
    cands = [p for n in ('timed.json', 'words.json', 'timing.json') for p in [VO2 + n] if os.path.exists(p)]
    cands += sorted(set(glob.glob(VO2 + '*.json')) - set(cands))
    for p in cands:
        try:
            d = json.load(open(p)); ws = _words(d)
        except Exception: continue
        if len(ws) < 20: continue
        dur = d.get('dur') if isinstance(d, dict) else None
        aud = [a for a in glob.glob(VO2 + '*') if a.lower().endswith(('.wav', '.mp3', '.m4a', '.flac'))]
        vo = [a for a in aud if 'music' not in os.path.basename(a).lower()]
        vo.sort(key=lambda a: 0 if os.path.basename(a) == 'vo_timed.wav' else 1)
        mu = [a for a in aud if 'music' in os.path.basename(a).lower()]
        return dict(src=p, words=ws, dur=dur, lines=d.get('lines') if isinstance(d, dict) else None, vo=vo, music=mu)
    return None

def anchors(v2):
    a = [_norm(w['w']) for w in V1['words']]; b = [_norm(w['w']) for w in v2['words']]
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False); pts = [(0.0, 0.0)]
    for blk in sm.get_matching_blocks():
        for k in range(blk.size):
            x = V1['words'][blk.a + k]['s']; y = v2['words'][blk.b + k]['s']
            if x > pts[-1][0] and y > pts[-1][1]: pts.append((x, y))
    dur2 = v2['dur'] or (v2['words'][-1]['e'] + (V1['dur'] - V1['words'][-1]['e']))
    pts.append((V1['dur'], dur2))
    return pts, len(a), len(b), sum(m.size for m in sm.get_matching_blocks())

_V2 = load_v2()
_PTS = anchors(_V2)[0] if _V2 else [(0.0, 0.0), (V1['dur'], V1['dur'])]
DUR = _PTS[-1][1]

def warp(t):
    xs = [p[0] for p in _PTS]
    i = max(1, min(len(xs) - 1, bisect.bisect_right(xs, t)))
    (x0, y0), (x1, y1) = _PTS[i - 1], _PTS[i]
    return y0 + (t - x0) * (y1 - y0) / (x1 - x0)

if __name__ == '__main__':
    if not _V2: print('no vo2 timing yet ->', VO2); raise SystemExit
    pts, na, nb, nm = anchors(_V2)
    print('source', _V2['src'], '| v1 words', na, '| v2 words', nb, '| matched', nm, '| anchors', len(pts), '| dur v1 %.2f -> v2 %.2f' % (V1['dur'], DUR))
    print('vo', _V2['vo'], 'music', _V2['music'])
    ws = _V2['words']
    if not _V2['lines']:  # rebuild lines from v1 line numbers via the word match
        a = [_norm(w['w']) for w in V1['words']]; b = [_norm(w['w']) for w in ws]
        sm = difflib.SequenceMatcher(None, a, b, autojunk=False); ln = {}
        for blk in sm.get_matching_blocks():
            for k in range(blk.size): ln[blk.b + k] = V1['words'][blk.a + k]['line']
        cur = 0
        for j, w in enumerate(ws): cur = ln.get(j, cur); w['line'] = cur
        lines = []
        for i in range(len(V1['lines'])):
            lw = [w for w in ws if w['line'] == i]
            if lw: lines.append(dict(i=i, s=lw[0]['s'], e=lw[-1]['e'], text=V1['lines'][i]['text']))
    else: lines = _V2['lines']
    json.dump({'dur': DUR, 'lines': lines, 'words': ws}, open(WORK + 'timed.json', 'w'), indent=0)
    json.dump({'vo': (_V2['vo'] or [None])[0], 'music': (_V2['music'] or [WORK + 'music.mp3'])[0]}, open(WORK + 'audio.json', 'w'), indent=1)
    print('wrote timed.json + audio.json')
