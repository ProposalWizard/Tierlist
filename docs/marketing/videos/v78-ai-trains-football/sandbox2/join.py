"""Puts the drawn rooms together: python3 join.py out_dir room_dir room_dir ...   then python3 mix.py out_dir. Prints the chapter times."""
import json, os, sys
from pathlib import Path
O = Path(sys.argv[1]); O.mkdir(parents=True, exist_ok=True); S, M, L, t = [], [], [], 0.
for d in map(Path, sys.argv[2:]):
    E = json.load(open(d / 'edit.json')); l = open(d / 'list.txt').read().splitlines(); assert len(l) == len(E['segments']), f'{d}: draw it first'
    print(f'{int(t // 60)}:{t % 60:04.1f}  {d.name}')
    for s in E['segments']:
        p = O / f"{s['match']}.json"
        if not p.exists(): os.symlink((d / f"{s['match']}.json").resolve(), p)
    S += E['segments']; L += l; M += [[a, round(b + t, 2), round(c + t, 2), *g] for a, b, c, *g in E['music']]; t += sum(s['secs'] for s in E['segments'])
json.dump(dict(fps=E['fps'], size=E['size'], segments=S, music=M), open(O / 'edit.json', 'w')); open(O / 'list.txt', 'w').write('\n'.join(L)); print(f'{int(t // 60)}:{t % 60:04.1f}  end')
