"""One picture: the same moment at every stage of the practice. python3 levels.py W out.jpg g0 g1000 g10000 g50000 [--at 4] [--k 3]
Top: over team A's own goal. Middle: the film's near camera. Below: the same game from above up to that same second, with the line every player and the ball took.
The kick-off and the second are picked by a sum (typical), not by eye, unless you give --k and --at."""
import json, subprocess, sys, numpy as np
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
H = Path(__file__).resolve().parent; sys.path.insert(0, str(H))
from make import Work, Cut, FPS
import make
a = sys.argv[1:]; at = float(a[a.index('--at') + 1]) if '--at' in a else 4.; k = int(a[a.index('--k') + 1]) if '--k' in a else None; tags = [x for x in a[2:] if x.startswith('g')]
w = Work(a[0]); st = json.loads((w.d / 'story.json').read_text()); names = [f'row_{t}' for t in tags]; stage = lambda t: min(3, sum(int(t[1:]) >= v for v in (1, 1001, 10001)))


def typical():
    """the kick-off and the second where, at every stage at once, team A's deepest man stands about where he usually stands at that stage when the ball is in the other half. Chosen by this sum, not by eye"""
    D = {}
    for n in names:
        if n == 'row_g0': continue                                     # game 1 is chance: nobody has a usual place yet
        x = [(q['frames'][:300, [0, 2, 4]].min(1) + 20, q['frames'][:300, 24]) for q in w.load(n)]; m = np.median(np.concatenate([d[b > 0] for d, b in x])); D[n] = (np.stack([np.abs(d[:300] - m) + 99 * (b[:300] < 1) for d, b in x]), m)
    c = sum(np.minimum(d, 99) for d, _ in D.values())[:, 90:270]; k, f = np.unravel_index(c.argmin(), c.shape); print('usual distance from his own goal line:', {n: round(float(m), 1) for n, (_, m) in D.items()}); return int(k), (f + 90) / FPS


if k is None: k, at = typical()
cams = [dict(cam='over', side=-1), dict(cam='low', lock=True)]
story = {**st, 'dir': 'levels', 'scenes': [dict(clip=[f'row_{t}', k, 0, int((at + 1) * FPS)], stage=stage(t), score=False, plate='', hud=dict(clock='none'), **c) for c in cams for t in tags]}
c = Cut(w, story); want = []
for z in c.S['scenes']:
    n0 = len(c.seg); c.scene(z); g = next((g for g in c.seg[n0:] if at * FPS <= g['to']), c.seg[-1]); want.append(f"{g['id']}:{max(0, at - g['from'] / FPS):.2f}")
c.write(); O = w.d / 'levels_st'; [q.unlink() for q in O.glob('*.jpg')] if O.exists() else None; subprocess.run(['node', str(H / 'stills.mjs'), str(w.d / 'levels'), str(O), *want], check=True)
W, HH, Z = 640, 360, 15.4; ft = lambda s: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', s); im = Image.new('RGB', (W * len(tags) + 10 * (len(tags) - 1), 70 + 2 * HH + 10 + 410), '#0b1220'); d = ImageDraw.Draw(im, 'RGBA'); C = [(232, 116, 59)] * 3 + [(159, 240, 220)] * 3
SH = sorted(O.glob('*.jpg'))
for i, t in enumerate(tags):
    x = i * (W + 10); d.text((x + 14, 14), f'{max(1, int(t[1:])):,} games' if t != 'g0' else 'Game 1', fill='#ffd54a', font=ft(36)); [im.paste(Image.open(SH[i + r * len(tags)]).resize((W, HH), Image.LANCZOS), (x, 70 + r * (HH + 5))) for r in (0, 1)]; y0 = 70 + 2 * HH + 15; x0 = x + 12
    d.rectangle([x0, y0, x0 + 40 * Z, y0 + 26 * Z], fill='#358140', outline='white', width=2); d.line([x0 + 20 * Z, y0, x0 + 20 * Z, y0 + 26 * Z], fill='white', width=2); [d.rectangle([x0 + s - 4, y0 + 10.5 * Z, x0 + s + 4, y0 + 15.5 * Z], fill='white') for s in (0, 40 * Z)]
    f = w.load(f'row_{t}')[k]; F = f['frames'][:int(at * FPS) + 1]; pt = lambda x, y: (x0 + (x + 20) * Z, y0 + (y + 13) * Z)
    for j in range(len(F) - 1):
        al = int(50 + 190 * j / len(F))
        for m in range(6):
            if abs(F[j + 1, 2 * m] - F[j, 2 * m]) < 1.2: d.line([pt(*F[j, 2 * m:2 * m + 2]), pt(*F[j + 1, 2 * m:2 * m + 2])], fill=C[m] + (al,), width=6)
        if abs(F[j + 1, 24] - F[j, 24]) < 2.4: d.line([pt(*F[j, 24:26]), pt(*F[j + 1, 24:26])], fill=(255, 255, 255, al), width=4)
    for m in range(6): X, Y = pt(*F[-1, 2 * m:2 * m + 2]); d.ellipse([X - 11, Y - 11, X + 11, Y + 11], fill=C[m], outline='black', width=2)
    X, Y = pt(*F[-1, 24:26]); d.ellipse([X - 7, Y - 7, X + 7, Y + 7], fill='white', outline='black', width=2)
im.save(a[1], quality=88); print('kick-off', k, 'of 16, second', at, '->', a[1], im.size)
