"""One picture: the same moment at every stage of the practice. python3 levels.py W out.jpg g0 g1000 g10000 g50000 [--at 4] [--k 3]
Top: the film's own camera, the same kick-off, the same second. Below: the first seconds from above, with the line every player and the ball took.
The kick-off is the one the film's own rule picks (Cut.close: a man near the camera at every stage), not the best looking one, unless you give --k."""
import json, subprocess, sys, numpy as np
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
H = Path(__file__).resolve().parent; sys.path.insert(0, str(H))
from make import Work, Cut, FPS
import make
a = sys.argv[1:]; at = float(a[a.index('--at') + 1]) if '--at' in a else 4.; k = int(a[a.index('--k') + 1]) if '--k' in a else None; tags = [x for x in a[2:] if x.startswith('g')]
w = Work(a[0]); st = json.loads((w.d / 'story.json').read_text()); names = [f'row_{t}' for t in tags]; c0 = Cut(w, {**st, 'dir': 'levels', 'scenes': []}); k = c0.close(names, at + 2) if k is None else k
stage = lambda t: min(4, sum(int(t[1:]) >= v for v in (1, 2000, 5000, 10001)))
story = {**st, 'dir': 'levels', 'scenes': [dict(clip=[f'row_{t}', k, 0, int((at + 1) * FPS)], stage=stage(t), lock=True, score=False, plate='', hud=dict(clock='none')) for t in tags]}
p = w.d / 'levels.json'; p.write_text(json.dumps(story)); c = Cut(w, story); [c.scene(z) for z in c.S['scenes']]; ids = []; t = 0
for z in c.seg: ids.append(z['match']); print(z['match'], z['secs'])
c.write(); want = [f"{next(g['id'] for g in c.seg if g['match'].startswith(n + '_') and (at * FPS) <= g['to'])}" for n in names]
O = w.d / 'levels_st'; [q.unlink() for q in O.glob('*.jpg')] if O.exists() else None
want = [f"{i}:{at - c.seg[int(i)]['from'] / FPS:.2f}" for i in want]; subprocess.run(['node', str(H / 'stills.mjs'), str(w.d / 'levels'), str(O), *want], check=True)
W, HH, Z = 640, 360, 15.4; ft = lambda s: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', s); im = Image.new('RGB', (W * len(tags) + 10 * (len(tags) - 1), 70 + HH + 10 + 400), '#0b1220'); d = ImageDraw.Draw(im, 'RGBA'); C = [(232, 116, 59)] * 3 + [(159, 240, 220)] * 3
for i, (t, q) in enumerate(zip(tags, sorted(O.glob('*.jpg')))):
    x = i * (W + 10); d.text((x + 14, 14), f'{max(1, int(t[1:])):,} games' if t != 'g0' else 'Game 1', fill='#ffd54a', font=ft(36)); im.paste(Image.open(q).resize((W, HH), Image.LANCZOS), (x, 70)); y0 = 70 + HH + 10; x0 = x + 12
    d.rectangle([x0, y0, x0 + 40 * Z, y0 + 26 * Z], fill='#358140', outline='white', width=2); d.line([x0 + 20 * Z, y0, x0 + 20 * Z, y0 + 26 * Z], fill='white', width=2); [d.rectangle([x0 + s - 4, y0 + 10.5 * Z, x0 + s + 4, y0 + 15.5 * Z], fill='white') for s in (0, 40 * Z)]
    f = w.load(f'row_{t}')[k]; F = f['frames'][:int((at + 2) * FPS)]; pt = lambda x, y: (x0 + (x + 20) * Z, y0 + (y + 13) * Z)
    for j in range(len(F) - 1):
        al = int(50 + 190 * j / len(F))
        for m in range(6):
            if abs(F[j + 1, 2 * m] - F[j, 2 * m]) < 1.2: d.line([pt(*F[j, 2 * m:2 * m + 2]), pt(*F[j + 1, 2 * m:2 * m + 2])], fill=C[m] + (al,), width=6)
        if abs(F[j + 1, 24] - F[j, 24]) < 2.4: d.line([pt(*F[j, 24:26]), pt(*F[j + 1, 24:26])], fill=(255, 255, 255, al), width=4)
    for m in range(6): X, Y = pt(*F[-1, 2 * m:2 * m + 2]); d.ellipse([X - 11, Y - 11, X + 11, Y + 11], fill=C[m], outline='black', width=2)
    X, Y = pt(*F[-1, 24:26]); d.ellipse([X - 7, Y - 7, X + 7, Y + 7], fill='white', outline='black', width=2)
im.save(a[1], quality=88); print('kick-off', k, 'of 16, second', at, '->', a[1], im.size)
