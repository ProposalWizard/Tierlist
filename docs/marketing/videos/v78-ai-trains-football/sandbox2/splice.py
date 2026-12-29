"""Version 2 without drawing everything again. python3 splice.py plan   : for each room, which shots changed (writes <room>-todo/, a cut with only those shots, for render.mjs)
python3 splice.py join   : unchanged shots are copied out of the finished film as they are, new ones come from the drawing; writes film/list.txt and film/edit.json for mix.py"""
import json, os, subprocess, sys
from pathlib import Path
V = Path('/dev/shm/v78'); OLD = Path('/dev/shm/v78/FILM-v1.mp4'); ROOMS = ['one', 'bar', 'three', 'dark', 'five', 'final']; key = lambda s: json.dumps({k: v for k, v in s.items() if k != 'sfx'}, sort_keys=True)
old, t = {}, 0
for r in ROOMS:
    for s in json.load(open(V / 'v1' / f'{r}.json'))['segments']: old.setdefault(key(s), (t, round(s['secs'] * 30))); t += round(s['secs'] * 30)
new = {r: json.load(open((V / 'v2' / r / 'edit.json') if (V / 'v2' / r / 'edit.json').exists() else V / 'v1' / f'{r}.json')) for r in ROOMS}
if sys.argv[1] == 'plan':
    for r in ROOMS if len(sys.argv) < 3 else sys.argv[2:]:
        E = new[r]; todo = [i for i, s in enumerate(E['segments']) if key(s) not in old and not s.get('reuse')]; print(r, 'draw', todo, round(sum(E['segments'][i]['secs'] for i in todo), 1), 's')
        if todo:
            D = V / 'v2' / (r + '-todo'); D.mkdir(exist_ok=True); (D / 'seg').exists() or os.symlink('/home/user/Tierlist/.recordings/v78-ai-trains-football/v2/seg', D / 'seg')
            for f in (V / 'v2' / r).glob('*'):
                if f.name != 'edit.json' and not (D / f.name).exists(): os.symlink(f, D / f.name)
            json.dump(E | dict(segments=[E['segments'][i] for i in todo]), open(D / 'edit.json', 'w'))
else:
    F = V / 'v2' / 'film'; F.mkdir(exist_ok=True); L, S, M, t = [], [], [], 0.; P = V / 'v2' / 'keep'; P.mkdir(exist_ok=True)
    for r in ROOMS:
        E = new[r]; d = iter(open(V / 'v2' / (r + '-todo') / 'list.txt').read().splitlines()) if (V / 'v2' / (r + '-todo')).exists() else iter(()); print(f'{int(t // 60)}:{t % 60:04.1f}  {r}'); src = V / 'v2' / r if (V / 'v2' / r).exists() else Path('/home/user/Tierlist/.recordings/v78-ai-trains-football/real2') / r
        M += [[a, round(b + t, 2), round(c + t, 2), *g] for a, b, c, *g in E['music']]
        for s in E['segments']:
            if key(s) in old:
                a, n = old[key(s)]; o = P / f'{a}.mp4'
                if not o.exists(): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{(a + .3) / 30 if a else 0:.4f}', '-i', str(OLD), '-map', '0:v', '-frames:v', str(n), '-c', 'copy', '-video_track_timescale', '15360', '-avoid_negative_ts', 'make_zero', str(o)], check=True)
                got = int(subprocess.run(['ffprobe', '-v', 'error', '-count_packets', '-select_streams', 'v', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', str(o)], capture_output=True, text=True).stdout.strip().strip(',')); assert got == n, (r, a, n, got); L.append(f"file '{o}'")
            elif s.get('reuse'):                                # the start of a shot of version 1 whose end changed: cut and encoded once more
                a = [v for k, v in old.items() if json.loads(k)['secs'] == 27.4][-1][0]; o = P / f'reuse{a}.mp4'; n = round(s['secs'] * 30)
                subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{(a + .3) / 30:.4f}', '-i', str(OLD), '-map', '0:v', '-frames:v', str(n), '-r', '30', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-pix_fmt', 'yuv420p', '-video_track_timescale', '15360', str(o)], check=True); L.append(f"file '{o}'")
            else: L.append(next(d))
            q = F / f"{s['match']}.json"; q.exists() or os.symlink((src / f"{s['match']}.json").resolve(), q); S.append(s); t += s['secs']
        assert next(d, None) is None
    json.dump(dict(fps=30, size=E['size'], segments=S, music=M), open(F / 'edit.json', 'w')); (F / 'list.txt').write_text('\n'.join(L)); print(f'{int(t // 60)}:{t % 60:04.1f}  end')
