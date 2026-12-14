"""shots.py + timeline.json -> shots.json: every picture with absolute times. Re-run after timing.py.
Rules built in (RUNBOOK): no shot under 1.2 s (the next cut is pushed later, or the short one is dropped, and
both are printed); cuts are hard or the one house cross-fade; no sound effects except crowd/applause."""
import json, re, os, sys, copy, math, hashlib
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..')); sys.path.insert(0, HERE)
from shotlib import key
import shots as SH

T = json.load(open(os.path.join(HERE, 'timeline.json')))
LINES = {l['i']: l for l in T['lines']}
TITLES = {'I': 'The Child Nobody Planned', 'II': 'The Little Bee Who Cried', 'III': 'Alone in Lisbon', 'IV': 'The Number Seven',
          'V': 'The Villain Who Won Everything', 'VI': 'The Knee in Paris', 'VII': 'Thirty-Seven', 'VIII': 'The Desert and the Last Goals'}
MIN, MAXLEN = 1.2, 3.3
TOTAL = T['total'] + 0.6


def norm(w): return re.sub(r"[^\w']", '', w.lower())


def word_time(line, at):
    w, n = (at, 1) if isinstance(at, str) else at
    k = 0
    for wd in line['words']:
        if norm(w) in [norm(wd['w'])] + [norm(x) for x in wd['w'].split('-')]:
            k += 1
            if k == n: return wd['t0']
    raise SystemExit(f'line {line["i"]}: word {at!r} not found in {line["text"]!r}')


def expand_count(ov, t0):
    o = ov['o']; out = []; steps = 14
    for k in range(steps + 1):
        p = k / steps; e = 1 - (1 - p) ** 3
        out.append({'kind': 'counter', 'o': {'text': o['fmt'].format(v=o['a'] + (o['b'] - o['a']) * e), 'x': o['x'], 'y': o['y'], 'fs': o['fs']},
                    'at': t0 + p * o['dur'], 'end': None if k == steps else t0 + (k + 1) / steps * o['dur'], 'anim': 'none'})
    return out


def variants(sc, anim):
    name, o = sc
    if not anim or name in ('photo', 'facecam', 'card'): return [(name, o)]
    path, vals, fps = anim; res = []
    for v in vals:
        o2 = copy.deepcopy(o)
        if '.' in path:
            item, p = path.split('.')
            for it in o2.get('items', []):
                if it[0] == item: it[1][p] = v
            if item == 'bg': o2['bgo'][p] = v
        else: o2[path] = v
        res.append((name, o2))
    return res


def side(sc):
    n, o = sc
    if n == 'photo': return {'photo': o}
    return {'states': [(n, o, key(n, o))]}


def bg(s):
    sc = s['sc']
    if sc[0] == 'split': return {'split': True, 'a': side(sc[1]['a']), 'b': side(sc[1]['b']), 'sepA': sc[1]['sepA'] if sc[1]['a'][0] != 'photo' else 0}
    if sc[0] == 'photo': return {'photo': sc[1]}
    if sc[0] in ('facecam', 'card'): return {sc[0]: sc[1]}
    an = s['fx'].get('anim')
    return {'states': [(n, o, key(n, o)) for n, o in variants(sc, an)], 'fps': (an or [0, 0, 6])[2]}


def main():
    shots = []
    cards = [e for e in T['events'] if e['kind'] == 'chapter']
    for i in sorted(LINES):
        line = LINES[i]
        for k, s in enumerate(SH.L.get(i, [])):
            s = copy.deepcopy(s)
            t = word_time(line, s['at']) if s['at'] else None
            s['t0'] = max(0.0, (line['start'] - 0.12) if t is None else t - 0.06)
            s['line'] = i
            for c in cards:   # never start inside a chapter card
                if c['t0'] - 0.01 <= s['t0'] < c['t1']: s['t0'] = c['t1']
            shots.append(s)
    for c in cards:
        shots.append({'sc': ('card', {'chap': c['chap'], 'title': TITLES[c['chap']]}), 'at': None, 'ov': [], 'fx': {'cut': 'hard'}, 't0': c['t0'], 'line': None, 'card': True})
    shots.sort(key=lambda s: s['t0'])
    for k, s in enumerate(shots): s['t1'] = shots[k + 1]['t0'] if k + 1 < len(shots) else TOTAL

    # ---- the 1.2 s floor
    fixes = []
    k = 0
    while k < len(shots):
        s = shots[k]; d = s['t1'] - s['t0']
        if d < MIN and not s.get('card'):
            nxt = shots[k + 1] if k + 1 < len(shots) else None
            if nxt and not nxt.get('card') and (nxt['t1'] - (s['t0'] + MIN)) >= MIN:
                fixes.append(f'pushed  L{s["line"]} {s["t0"]:.2f}: {d:.2f}s -> {MIN}s (next cut later)')
                nxt['t0'] = s['t0'] + MIN; s['t1'] = nxt['t0']
            elif k > 0 and not shots[k - 1].get('card'):
                fixes.append(f'dropped L{s["line"]} {s["t0"]:.2f}: {d:.2f}s (previous picture holds)')
                shots[k - 1]['t1'] = s['t1']; shots[k - 1]['ov'] += [o for o in s['ov'] if o.get('w')] if shots[k - 1]['line'] == s['line'] else []
                shots.pop(k); continue
            else:
                fixes.append(f'LEFT    L{s["line"]} {s["t0"]:.2f}: {d:.2f}s (no fix possible)')
        k += 1

    # ---- framings: a long picture gets re-framed cuts so something changes every ~3 s
    out = []
    for s in shots:
        d = s['t1'] - s['t0']; fx = s['fx']
        is_still = s.get('card') or s['sc'][0] in ('facecam',)
        n = 1 if is_still else max(1, math.ceil(d / MAXLEN - 0.15))
        f = fx.get('f', (960, 540)); z0, z1 = fx.get('z', (1.03, 1.08))
        if s['sc'][0] == 'photo':
            f = s['sc'][1].get('f'); z0, z1 = s['sc'][1].get('z', (1.0, 1.05))
        frames = []
        for j in range(n):
            a = s['t0'] + d * j / n; b = s['t0'] + d * (j + 1) / n
            if j == 0: fr = {'z': (z0, z1), 'c0': f, 'c1': f}
            elif s['sc'][0] == 'photo':
                zz = [(1.25, 1.3), (1.0, 1.04), (1.15, 1.12)][(j - 1) % 3]
                fr = {'z': zz, 'c0': f, 'c1': f}
            else:
                ff = f or (960, 540)
                alt = [(1.32, 1.38, ff, ff), (1.12, 1.16, (ff[0] - 120, ff[1]), (ff[0] + 120, ff[1])), (1.22, 1.18, ff, ff)][(j - 1) % 3]
                if z0 > 1.25: alt = [(1.0, 1.04, (960, 540), (960, 540)), (1.1, 1.14, (ff[0] + 100, ff[1]), (ff[0] - 100, ff[1]))][(j - 1) % 2]
                fr = {'z': alt[:2], 'c0': alt[2], 'c1': alt[3]}
            if 'pan' in fx and j == 0:
                fr['c1'] = (f[0] + fx['pan'][0], f[1] + fx['pan'][1]); fr['z'] = (max(z0, 1.08), max(z1, 1.1))
            fr['t0'], fr['t1'] = a, b
            frames.append(fr)
        s['frames'] = frames
        ovs = []
        line = LINES.get(s['line'])
        for ov in s['ov']:
            at = (word_time(line, ov['w']) + (ov['t'] or 0)) if ov.get('w') else s['t0'] + (0.3 if ov['t'] is None else ov['t'])
            at = min(max(at, s['t0']), s['t1'] - 0.3)
            if ov['kind'] == 'count':
                ovs += [dict(x, end=x['end'] or s['t1']) for x in expand_count(ov, at)]; continue
            end = s['t1'] if ov['until'] is None else s['t0'] + ov['until']
            o = dict(ov['o'])
            if ov['kind'] in ('pill', 'textR', 'small') and o.get('y', 0) >= 800: o['y'] = 780   # keep clear of the word captions
            ovs.append({'kind': ov['kind'], 'o': o, 'at': at, 'end': end, 'anim': ov['anim']})
        s['ovs'] = ovs
        s['bg'] = bg(s)
        out.append(s)

    sfx = [(s['t0'], s['fx']['crowd'], s['line']) for s in out if s['fx'].get('crowd')]
    pics = sum(len(s['frames']) for s in out)
    json.dump({'shots': out, 'sfx': sfx, 'total': TOTAL, 'pictures': pics}, open(os.path.join(HERE, 'shots.json'), 'w'), default=list)
    m = TOTAL / 60
    print(f'{len(out)} shots, {pics} pictures ({pics / m:.1f}/min, avg {TOTAL / pics:.2f}s), {TOTAL:.1f}s; crowd sfx {len(sfx)}')
    for f in fixes: print('  1.2s floor:', f)
    short = [(s['line'], round(s['t1'] - s['t0'], 2)) for s in out if s['t1'] - s['t0'] < MIN - 0.01 and not s.get('card')]
    print('  still under 1.2 s:', short or 'none')
    longest = sorted(((fr['t1'] - fr['t0'], s['line']) for s in out for fr in s['frames'] if not s.get('card') and s['sc'][0] != 'facecam'), reverse=True)[:6]
    print('  longest held pictures:', [(round(a, 1), b) for a, b in longest])


if __name__ == '__main__':
    main()
