"""Sound for the cut, made from the edit list. python3 mix.py <cut dir> -> final.mp4.   python3 mix.py <cut dir> --no-voice -> final-no-commentator.mp4
Only our own sounds: the game's kicks, net, whistles and crowd (public/sfx), our own music (public/star/music), our own recorded goal commentary (public/sfx/cl-*, only in the final), and a crowd bed and whoosh made here in numpy."""
import json, subprocess, sys, numpy as np
from pathlib import Path
D = Path(sys.argv[1]).resolve(); R = Path(__file__).resolve().parents[5]; SR = 44100
E = json.loads((D / 'edit.json').read_text()); seg = E['segments']; total = sum(s['secs'] for s in seg); rng = np.random.default_rng(1)


def snd(p):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(R / 'public' / p), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).reshape(-1, 2)


S = {k: snd(f'sfx/{k}.mp3') for k in ('kick-soft', 'kick-hard', 'goal-net', 'crowd-cheer-stadium', 'crowd-groan', 'whistle-start', 'whistle-full', 'ui-tap')}
N = int(total * SR) + SR; mix = np.zeros((N, 2), np.float32); duck = np.ones(N, np.float32)


def put(a, t, g, pan=0.):
    i = int(t * SR); n = min(len(a), N - i)
    if n > 0 and i >= 0: mix[i:i + n] += a[:n] * g * np.array([1 - max(0, pan), 1 + min(0, pan)], np.float32)


def band(n, f0, width):
    F = np.fft.rfft(rng.normal(0, 1, (n, 2)), axis=0); f = np.fft.rfftfreq(n, 1 / SR); F *= np.exp(-(np.log((f + 1) / f0) / width) ** 2)[:, None]; x = np.fft.irfft(F, n, axis=0); return (x / x.std()).astype(np.float32)


def whoosh(secs=1.0):
    n = int(secs * SR); u = np.linspace(0, 1, n)[:, None]; lo, hi = band(n, 350, .6), band(n, 1800, .6); return (lo * (1 - u) + hi * u) * np.sin(np.pi * u ** .8) ** 2


def power_down(secs=.95):
    """a battery that gives up: a tone that falls and slows"""
    n = int(secs * SR); u = np.arange(n) / n; f = 520 * (70 / 520) ** u ** .8; ph = 2 * np.pi * np.cumsum(f) / SR; x = (np.sin(ph) + .35 * np.sin(2 * ph) + .2 * np.sign(np.sin(ph))) * (1 - u) ** .7 * (1 - .5 * (np.sin(2 * np.pi * (9 - 5 * u) * u * secs) > .6)); return np.repeat((x / 1.5)[:, None], 2, 1).astype(np.float32)


S['power-down'] = power_down()
bed = band(N, 520, .8); tt = np.arange(N) / SR; bed *= (.8 + .2 * np.sin(tt * .5) * np.sin(tt * .17 + 1))[:, None]
level = np.zeros(N, np.float32); t = 0.; M = {}; stage_level = [.006, .010, .015, .019, .026]     # the ground fills up as they get better
for s in seg:
    a, b = int(t * SR), int((t + s['secs']) * SR); level[a:b] = stage_level[s.get('stage', 0)]
    if s['kind'] == 'wall':
        level[a:b] *= .5; put(whoosh(1.1), t, .10)
        k0, k1 = t + s['pull'] * .8, t + s['secs'] - .45
        for q in np.linspace(0, 1, 22): put(S['ui-tap'], k0 + (k1 - k0) * (q + .06 * np.sin(q * 6.3)), .10 + .06 * q)
    elif s['kind'] == 'play':
        m = M.setdefault(s['match'], json.loads((D / f"{s['match']}.json").read_text())); F = m['frames']; sp = s['speed']; end = s['goal'] if s.get('goal') is not None else s['to']
        if s.get('card') and not s.get('lite') and not s.get('cardT'): level[a:b] *= .6
        elif .8 <= sp <= 1.6:
            for i in range(int(s['from']), int(min(end, len(F) - 2))):
                if F[i][26] >= 0 and F[i + 1][26] < 0:
                    v = np.hypot(F[i + 1][24] - F[i][24], F[i + 1][25] - F[i][25]) * 30
                    if v > 5: put(S['kick-hard' if v > 16 else 'kick-soft'], t + (i - s['from']) / 30 / sp, .5 if v > 16 else .34, float(np.clip(F[i][24] / 34, -.6, .6)))
        if s.get('goal') is not None:
            g = t + (s['goal'] - s['from']) / 30 / sp; put(S['goal-net'], g, .42)
            if not s.get('replay'):
                st = s.get('stage', 0); put(S['crowd-groan' if s.get('own') else 'crowd-cheer-stadium'], g + .05, [.18, .26, .36, .48, .95][st]); i = int(g * SR); duck[i:i + int(2.2 * SR)] = .6
    for z in s.get('sfx', []): put(S[z[0]], t + z[1], z[2])
    t += s['secs']


def smooth(x, k):
    c = np.concatenate([[0], np.cumsum(x, dtype=np.float64)]); i = np.arange(N); a, b = np.maximum(0, i - k // 2), np.minimum(N, i + k // 2); return ((c[b] - c[a]) / (b - a)).astype(np.float32)


level = smooth(level, SR // 2); duck = smooth(duck, SR // 3)
mix += bed * level[:, None]; mus = np.zeros((N, 2), np.float32)
for name, a, b, g in E['music']:                       # name, from, to (seconds), loudness
    if name in ('', None): continue
    m = snd(f'star/music/{name}.mp3'); b = min(b, total); n = int((b - a) * SR); xf = SR * 2; out = np.zeros((n + len(m), 2), np.float32); r = np.linspace(0, 1, xf, dtype=np.float32)[:, None]; j = 0; first = True
    while j < n:
        q = m.copy(); q[-xf:] *= r[::-1]
        if not first: q[:xf] *= r
        out[j:j + len(m)] += q; j += len(m) - xf; first = False
    out = out[:n]; fd = min(SR, n // 3); out[-fd:] *= np.linspace(1, 0, fd, dtype=np.float32)[:, None]; i0 = int(a * SR); e = min(N, i0 + n); mus[i0:e] += out[:e - i0] * g
VOICE = '--no-voice' not in sys.argv; vt = np.zeros((N, 2), np.float32); dip = np.ones(N, np.float32)
for name, a in (E.get('voice', []) if VOICE else []):
    v = snd(f'sfx/{name}.mp3'); v = v * (.085 / max(1e-4, float(np.sqrt((v[np.abs(v) > .02] ** 2).mean())))); i = int(a * SR); n = min(len(v), N - i)      # every line at the same loudness, low: part of the ground, not a narrator
    if n > 0: vt[i:i + n] += v[:n]; dip[max(0, i - 3000):i + n + 6000] = .8
rest = (mix + mus * duck[:, None]) * smooth(dip, SR // 5)[:, None]
if '--levels' in sys.argv:                              # how far the commentator stands out over everything else, line by line
    for name, a in E.get('voice', []):
        i = int(a * SR); w = slice(i, i + int(1.6 * SR)); r = lambda x: 20 * np.log10(1e-6 + float(np.sqrt((x[w] ** 2).mean()))); print(f'{name:12} at {a:6.1f} s: voice {r(vt):.0f} dB, everything else {r(rest):.0f} dB')
mix = rest + vt; L = int(total * SR); fd = SR // 2; mix = mix[:L]; mix[-fd:] *= np.linspace(1, 0, fd, dtype=np.float32)[:, None]; mix = np.tanh(mix)
OUT = 'final.mp4' if VOICE else 'final-no-commentator.mp4'; raw = D / 'mix.f32'; raw.write_bytes(mix.astype(np.float32).tobytes())
subprocess.run(['ffmpeg', '-v', 'error', '-y', *(['-f', 'concat', '-safe', '0', '-i', str(D / 'list.txt')] if (D / 'list.txt').exists() else ['-i', str(D / 'silent.mp4')]), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', str(raw), '-map', '0:v', '-map', '1:a', '-af', 'loudnorm=I=-15:TP=-1.5:LRA=9', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-movflags', '+faststart', str(D / OUT)], check=True)
raw.unlink(); print(OUT, f'{int(total // 60)}:{total % 60:04.1f}')
