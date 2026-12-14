"""Read script-v2.md into lines.json: one entry per spoken line.
Fields: i, t0 (script time), chap, text (what is said), cam (True = TO CAMERA), tags (PLANT, PAYOFF, MUSIC OUT, MID-ROLL ASK), pause, note."""
import re, json, os
HERE = os.path.dirname(os.path.abspath(__file__))
s = open(os.path.join(HERE, '..', 'script-v2.md')).read()
body = s[s.index('## THE SCRIPT'):]
out = []; chap = 'COLD'
for blk in re.split(r'\n(?=\*\*\d+:\d\d\*\*|### )', body):
    if blk.startswith('### '):
        chap = 'COLD' if 'COLD' in blk[:20] else blk.split()[1].rstrip('.'); continue
    m = re.match(r'\*\*(\d+):(\d\d)\*\* — (.*)', blk)
    if not m: continue
    rest = m.group(3).split('\n')[0]
    tags = re.findall(r'`([A-Z\- ]+?)`', rest)
    pause = re.search(r'⏸ ([\d.]+) s', rest)
    text = re.sub(r'`[^`]*`', '', rest); text = re.sub(r'⏸ [\d.]+ s', '', text).strip()
    cam = text.startswith('🎥 TO CAMERA:')
    text = text.replace('🎥 TO CAMERA:', '').strip()
    note = ' '.join(l[1:].strip() for l in blk.split('\n') if l.startswith('>'))
    out.append(dict(i=len(out), t0=int(m.group(1)) * 60 + int(m.group(2)), chap=chap, text=text, cam=cam, tags=tags,
                    pause=float(pause.group(1)) if pause else 0.0, note=note))
json.dump(out, open(os.path.join(HERE, 'lines.json'), 'w'), indent=1, ensure_ascii=False)
print(len(out), 'lines', sum(len(o['text'].split()) for o in out), 'words', sum(o['cam'] for o in out), 'to camera')
for o in out:
    if o['tags'] or o['pause'] or o['cam']: print(o['i'], o['chap'], o['tags'], o['pause'], 'CAM' if o['cam'] else '', o['text'][:50])
