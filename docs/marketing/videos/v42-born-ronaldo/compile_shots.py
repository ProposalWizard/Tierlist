"""Turn shots.py + timeline.json into shots.json: every cut with absolute times, framings, overlays and sounds.
Re-run after a new voice timing (timing.py) and the cuts follow the words."""
import json, math, re, os, copy
from shotlib import key, S, ST, BLACK
import shots as SH

HERE = os.path.dirname(os.path.abspath(__file__))
T = json.load(open(os.path.join(HERE, 'timeline.json')))
LINES = {l['i']: l for l in T['lines']}
CH_TITLES = {'I': ('I', 'The Child|Nobody Planned'), 'II': ('II', 'The Little Bee|Who Cried'), 'III': ('III', 'Alone in Lisbon'),
             'IV': ('IV', 'The Number Seven'), 'V': ('V', 'The Villain Who|Won Everything'), 'VI': ('VI', 'The Knee in Paris'),
             'VII': ('VII', 'Thirty-Seven'), 'VIII': ('VIII', 'The Desert and|the Last Goals')}
FPS = 30
MAXLEN = 4.0   # a picture longer than this gets a re-framed cut inside it


def norm(w): return re.sub(r"[^\w']", '', w.lower())


def word_time(line, at):
    if at is None: return None
    w, n = (at, 1) if isinstance(at, str) else at
    k = 0
    for wd in line['words']:
        if norm(w) in [norm(wd['w'])] + [norm(x) for x in wd['w'].split('-')]:
            k += 1
            if k == n: return wd['t0']
    raise SystemExit(f'line {line["i"]}: word {at!r} not found in {line["text"]!r}')


def expand_count(ov, t0):
    o = ov['o']; out = []
    steps = 14
    for k in range(steps + 1):
        p = k / steps; e = 1 - (1 - p) ** 3
        v = o['a'] + (o['b'] - o['a']) * e
        txt = o['fmt'].format(v=v)
        out.append({'kind': 'counter', 'o': {'text': txt, 'x': o['x'], 'y': o['y'], 'fs': o['fs']},
                    'at': t0 + p * o['dur'], 'end': None if k == steps else t0 + (k + 1) / steps * o['dur'],
                    'anim': 'slam' if k == steps else 'none', 'sfx': ov['sfx'] if k == steps else None})
    return out


def main():
    shots = []   # flat, in time order
    for i in sorted(LINES):
        line = LINES[i]
        for s in SH.L.get(i, []):
            s = copy.deepcopy(s)
            t = word_time(line, s['at'])
            s['t0'] = max(0.0, (line['start'] - 0.12) if t is None else t - 0.06)
            s['line'] = i
            shots.append(s)
    # chapter cards and facecam slots
    for ev in T['events']:
        if ev['kind'] == 'chapter':
            num, title = CH_TITLES[ev['chap']]
            shots.append({'sc': ST('black'), 'at': None, 'ov': [{'kind': 'chapter', 'o': {'num': num, 'title': title}, 't': 0, 'w': None, 'anim': 'chapter', 'until': None, 'sfx': 'boom'}],
                          'fx': {'cut': 'hard', 'z': (1, 1), 'sfx': 'whoosh'}, 't0': ev['t0'] - 0.15, 'line': None, 'card': 'chapter'})
        if ev['kind'] == 'facecam':
            txt = LINES[ev['line']]['text']
            words, rows, cur = txt.split(), [], ''
            for w in words:
                if len(cur) + len(w) > 46: rows.append(cur.strip()); cur = ''
                cur += w + ' '
            rows.append(cur.strip())
            shots.append({'sc': ST('black'), 'at': None, 'ov': [{'kind': 'facecam', 'o': {'lines': ['After: "' + rows[0]] + rows[1:-1] + [rows[-1] + '"'] if len(rows) > 1 else ['After: "' + rows[0] + '"']}, 't': 0, 'w': None, 'anim': 'none', 'until': None, 'sfx': None}],
                          'fx': {'cut': 'hard', 'z': (1, 1)}, 't0': ev['t0'] + 0.1, 'line': None, 'card': 'facecam'})
    shots.sort(key=lambda s: s['t0'])
    # the line after a chapter card / facecam starts a fresh shot at its line start (already true), close gaps
    for k, s in enumerate(shots):
        s['t1'] = shots[k + 1]['t0'] if k + 1 < len(shots) else T['total'] + 0.8
    shots = [s for s in shots if s['t1'] - s['t0'] > 0.05]

    # split long pictures into re-framed cuts
    out = []
    for s in shots:
        d = s['t1'] - s['t0']; fx = s['fx']
        n = 1 if s.get('card') or fx.get('nosplit') else max(1, math.ceil(d / MAXLEN))
        f = fx.get('f', (960, 540))
        z0, z1 = fx.get('z', (1.04, 1.1))
        frames = []
        for k in range(n):
            a = s['t0'] + d * k / n; b = s['t0'] + d * (k + 1) / n
            if k == 0: fr = {'z': (z0, z1), 'c0': f, 'c1': f}
            else:
                alt = [(1.32, 1.38, f, f), (1.12, 1.16, (f[0] - 120, f[1]), (f[0] + 120, f[1])), (1.22, 1.18, f, f)][(k - 1) % 3]
                if z0 > 1.25: alt = [(1.0, 1.04, (960, 540), (960, 540)), (1.1, 1.14, (f[0] + 100, f[1]), (f[0] - 100, f[1]))][(k - 1) % 2]
                fr = {'z': alt[:2], 'c0': alt[2], 'c1': alt[3]}
            if 'pan' in fx and k == 0:
                fr['c1'] = (f[0] + fx['pan'][0], f[1] + fx['pan'][1]); fr['z'] = (max(z0, 1.08), max(z1, 1.1))
            fr['t0'], fr['t1'] = a, b
            frames.append(fr)
        s['frames'] = frames
        # overlays: absolute times
        ovs = []
        line = LINES.get(s['line']) if s['line'] is not None else None
        for ov in s['ov']:
            if ov.get('w'): at = word_time(line, ov['w']) + (ov['t'] or 0)
            else: at = s['t0'] + (0.3 if ov['t'] is None else ov['t'])
            if ov['kind'] == 'count':
                ovs += [dict(x, end=x['end'] or s['t1']) for x in expand_count(ov, at)]; continue
            end = s['t1'] if ov['until'] is None else s['t0'] + ov['until']
            ovs.append({'kind': ov['kind'], 'o': ov['o'], 'at': at, 'end': end, 'anim': ov['anim'], 'sfx': ov['sfx']})
        s['ovs'] = ovs
        out.append(s)

    # sounds: whoosh on about half the cuts, plus overlay sounds
    sfx = []
    ncut = 0
    for k, s in enumerate(out):
        cut = s['fx'].get('cut', 'fade')
        if s['fx'].get('sfx'): sfx.append((s['t0'], s['fx']['sfx']))
        elif cut == 'vhs': sfx.append((s['t0'], 'vhs'))
        elif cut == 'shatter': sfx.append((s['t0'], 'shatter'))
        elif k % 2 == 0 and not s.get('card'): sfx.append((s['t0'] - 0.15, 'whoosh'))
        for fr in s['frames'][1:]:
            ncut += 1
            if ncut % 3 == 0: sfx.append((fr['t0'] - 0.1, 'swish'))
        for ov in s['ovs']:
            if ov['sfx']: sfx.append((ov['at'], ov['sfx']))
    # bg render keys
    for s in out:
        s['bg'] = bg_keys(s)
    cuts = sum(len(s['frames']) for s in out)
    json.dump({'shots': out, 'sfx': sfx, 'total': T['total'] + 0.8, 'cuts': cuts}, open(os.path.join(HERE, 'shots.json'), 'w'), indent=0, default=list)
    mins = (T['total'] + 0.8) / 60
    print(f'{len(out)} shots, {cuts} pictures, {cuts / mins:.1f} a minute over {mins:.2f} min; sfx {len(sfx)}')


def scene_variants(sc, anim):
    """Return a list of (scene_name, opts) for each moving-part state."""
    name, o = sc
    if not anim: return [(name, o)]
    path, vals, fps = anim
    res = []
    for v in vals:
        o2 = copy.deepcopy(o)
        if '.' in path:
            item, p = path.split('.')
            for it in o2['items']:
                if it[0] == item: it[1][p] = v
            if item == 'bg': o2['bgo'][p] = v
        else:
            o2[path] = v
        res.append((name, o2))
    return res


def bg_keys(s):
    sc = s['sc']
    if sc[0] == 'split':
        a = [(n, o, key(n, o)) for n, o in [s['sc'][1]['a']]]
        b = [(n, o, key(n, o)) for n, o in [s['sc'][1]['b']]]
        return {'split': True, 'a': a, 'b': b, 'sepA': sc[1]['sepA'], 'sepB': sc[1]['sepB']}
    v = scene_variants(sc, s['fx'].get('anim'))
    return {'split': False, 'states': [(n, o, key(n, o)) for n, o in v], 'fps': (s['fx'].get('anim') or [0, 0, 6])[2]}


if __name__ == '__main__':
    main()
