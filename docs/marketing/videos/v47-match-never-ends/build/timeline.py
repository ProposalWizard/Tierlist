# Spread the VO: add breathing pauses between lines (no speed change). -> vo_timed.wav, timed.json
import json, subprocess, numpy as np
W = '/home/user/Tierlist/.recordings/v47-match-never-ends/'
SR = 48000
PRE = 0.35
PAUSE = [0.5, 0.4, 0.5, 0.3, 0.5, 0.4, 0.5, 0.7, 0.6, 0.6, 0.4, 0.5, 0.3, 0.6, 0.6, 0.6, 0.6, 0.9, 0.8]
TAIL = 2.4
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', W + 'vo.mp3', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
a = np.frombuffer(raw, np.float32)
d = json.load(open(W + 'words.json'))
NL = len(d['lines'])
words = d['words']
lines = []
for i in range(NL):
    ws = [w for w in words if w['line'] == i]
    lines.append((ws[0]['s'], ws[-1]['e']))
cuts = [0.0] + [(lines[i][1] + lines[i + 1][0]) / 2 for i in range(NL - 1)] + [len(a) / SR]
out = [np.zeros(int(PRE * SR), np.float32)]
shift = [PRE]
for i in range(NL):
    out.append(a[int(cuts[i] * SR):int(cuts[i + 1] * SR)])
    if i < NL - 1:
        out.append(np.zeros(int(PAUSE[i] * SR), np.float32)); shift.append(shift[-1] + PAUSE[i])
out.append(np.zeros(int(TAIL * SR), np.float32))
y = np.concatenate(out)
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', W + 'vo_timed.wav'], input=y.tobytes())
tw = []
for w in words:
    tw.append(dict(w, s=w['s'] + shift[w['line']], e=w['e'] + shift[w['line']]))
L = [dict(i=i, s=lines[i][0] + shift[i], e=lines[i][1] + shift[i], text=d['lines'][i]) for i in range(NL)]
dur = len(y) / SR
json.dump({"dur": dur, "lines": L, "words": tw}, open(W + 'timed.json', 'w'), indent=0)
print('dur', dur)
for l in L: print(l['i'], round(l['s'], 2), round(l['e'], 2))
