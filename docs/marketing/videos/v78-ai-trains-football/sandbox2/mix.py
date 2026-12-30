"""Sound for the cut, made from the edit list. python3 mix.py <cut dir> -> final.mp4
Only our own sounds: the game's kicks, net, whistles and crowd (public/sfx), our own music (public/star/music); robot voices, trapdoor, crossbar, crowd bed and whoosh are made here in numpy. No voice-over, no commentator."""
import json, subprocess, sys, numpy as np
from pathlib import Path
D = Path(sys.argv[1]).resolve(); R = Path(__file__).resolve().parents[5]; SR = 44100
E = json.loads((D / 'edit.json').read_text()); seg = E['segments']; total = sum(s['secs'] for s in seg); rng = np.random.default_rng(1)


def snd(p):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(R / 'public' / p), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).reshape(-1, 2)


S = {k: snd(f'sfx/{k}.mp3') for k in ('kick-soft', 'kick-hard', 'goal-net', 'crowd-cheer-stadium', 'crowd-groan', 'whistle-start', 'whistle-full', 'ui-tap', 'star-tick', 'level-up')}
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


def tone(f, amp, shape=.25):
    """a small robot voice: a tone that follows f (Hz, one value for each sample)"""
    ph = 2 * np.pi * np.cumsum(f) / SR; x = np.sin(ph) + shape * np.sin(2 * ph) + .5 * shape * np.sign(np.sin(ph)); return np.repeat((x * amp / 1.4)[:, None], 2, 1).astype(np.float32)


def env(n, a=.01, r=.05): u = np.arange(n) / SR; return np.minimum(1, u / a) * np.minimum(1, (n / SR - u) / r)


PITCH = [330, 494]                                      # Claude is the lower voice, ChatGPT the higher one
def happy(t): return np.concatenate([tone(np.full(int(.085 * SR), PITCH[t] * q), env(int(.085 * SR))) for q in (1, 1.26, 1.5, 2)])
def hello(t): n = int(.16 * SR); return np.concatenate([tone(np.linspace(PITCH[t], PITCH[t] * 1.5, n), env(n)), tone(np.linspace(PITCH[t] * 1.5, PITCH[t] * 1.2, n), env(n))])
def uhoh(t): n = int(.15 * SR); return np.concatenate([tone(np.full(n, PITCH[t] * 1.12), env(n)), np.zeros((int(.05 * SR), 2), np.float32), tone(np.full(n, PITCH[t] * .84), env(n))])
def fall(t): n = int(.75 * SR); u = np.arange(n) / n; return tone(PITCH[t] * 3 * (.22 / 1) ** u * (1 + .03 * np.sin(u * 60)), env(n, .01, .3) * (1 - .6 * u), .1)
def trap(): n = int(.22 * SR); u = np.arange(n) / SR; return (np.sin(2 * np.pi * (150 * np.exp(-u * 14) + 45) * u)[:, None] * np.exp(-u * 16)[:, None] + .25 * band(n, 1500, .7) * np.exp(-u * 45)[:, None]).astype(np.float32)
def bong(): n = int(1.3 * SR); u = np.arange(n) / SR; return np.repeat(sum(a * np.sin(2 * np.pi * f * u) * np.exp(-u * d) for f, a, d in ((410, .5, 3), (1080, .35, 5), (2210, .2, 8), (3650, .1, 12)))[:, None], 2, 1).astype(np.float32)


def point():
    n = int(1.45 * SR); u = np.arange(n) / SR; hit = np.sin(2 * np.pi * (95 * np.exp(-u * 9) + 42) * u) * np.exp(-u * 4.5); br = sum(np.sign(np.sin(2 * np.pi * f * u)) * .16 for f in (146.8, 220, 293.7)) * np.minimum(1, u / .02) * np.exp(-np.maximum(0, u - .35) * 5); return np.repeat(((np.convolve(br, np.ones(24) / 24, 'same') + .9 * hit) / 1.4)[:, None], 2, 1).astype(np.float32)


for t_ in (0, 1): S |= {f'happy{t_}': happy(t_), f'hello{t_}': hello(t_), f'uhoh{t_}': uhoh(t_), f'fall{t_}': fall(t_)}
def land():
    """the arrow lands on the ball: a bump and a bright two-note ping"""
    n = int(.7 * SR); u = np.arange(n) / SR; v = np.maximum(0, u - .07); return np.repeat((np.sin(2 * np.pi * (170 * np.exp(-u * 16) + 60) * u) * np.exp(-u * 15) + .5 * np.sin(2 * np.pi * 988 * u) * np.exp(-u * 14) + .5 * np.sin(2 * np.pi * 1319 * v) * np.exp(-v * 7) * (u > .07))[:, None], 2, 1).astype(np.float32)
def boom():
    n = int(1.6 * SR); u = np.arange(n) / SR; return (np.sin(2 * np.pi * (110 * np.exp(-u * 11) + 38) * u)[:, None] * np.exp(-u * 3.4)[:, None] * 1.1 + .35 * band(n, 2200, .9) * np.exp(-u * 26)[:, None] + .16 * band(n, 500, .8) * np.exp(-u * 5)[:, None]).astype(np.float32)
def riser(): n = int(1.1 * SR); u = np.linspace(0, 1, n)[:, None]; return (band(n, 1600, .8) * u ** 3 * .5 + np.sin(2 * np.pi * np.cumsum(180 * 4 ** u[:, 0]) / SR)[:, None] * u ** 2 * .3).astype(np.float32)
def thud(): n = int(.5 * SR); u = np.arange(n) / SR; return (np.sin(2 * np.pi * (140 * np.exp(-u * 20) + 48) * u)[:, None] * np.exp(-u * 9)[:, None] + .3 * band(n, 3000, .6) * np.exp(-u * 50)[:, None]).astype(np.float32)
S |= dict(trap=trap(), bong=bong(), point=point(), land=land(), boom=boom(), riser=riser(), thud=thud()); hush = np.ones(N, np.float32)
bed = band(N, 520, .8); tt = np.arange(N) / SR; bed *= (.8 + .2 * np.sin(tt * .5) * np.sin(tt * .17 + 1))[:, None]
level = np.zeros(N, np.float32); t = 0.; M = {}; LEVEL = {'1v1': .002, 'bar': .006, '3v3': .012, 'dark': .008, '5v5': .018, '11v11': .028}; CHEER = {'1v1': 0, 'bar': .16, '3v3': .3, 'dark': .26, '5v5': .42, '11v11': .85}


def losers(s, g):
    """the trapdoor under everybody who lost: uh-oh, the floor opens, down they go"""
    for t_ in sorted({int(p >= M[s['match']]['k']) if M[s['match']].get('solo') is None else M[s['match']]['solo'] for p in s.get('drop', [0])}): put(S[f'uhoh{t_}'], g + .1, .07); put(S[f'fall{t_}'], g + .74, .075)
    put(S['trap'], g + .48, .7)


for s in seg:
    a, b = int(t * SR), int((t + s['secs']) * SR); st = s['stage']; level[a:b] = LEVEL[st]; m = M.setdefault(s['match'], json.loads((D / f"{s['match']}.json").read_text())); F = m['frames']; B = 4 * m['k'] * (1 if m.get('solo') is not None else 2); sp = s.get('speed', 1); goal = s.get('goal'); end = goal if goal is not None else s['to']; hud = s['hud']['board']
    if s.get('banner'):                                # everything stops: one sound, used for nothing else
        level[a:b] = 0; hush[a:b] = 0; put(S['whistle-full'], t + .02, .4) if s['banner'].startswith('NEXT') else put(S['point'], t + .02, .5); t += s['secs']; continue
    if s.get('ff'):
        level[a:b] *= .4; put(whoosh(min(1.4, s['secs'])), t, .1); C = hud.get('count')
        for q in np.arange(C[0][0], C[-1][0], .075) if C else (): put(S['ui-tap'], t + q, .1 + .06 * (q / s['secs']))
        if C: put(S['star-tick'], t + C[-1][0], .25)
    elif s.get('quick'): put(whoosh(1.0), t, .08)
    else:
        for i in range(s['from'], int(min(end, len(F) - 2))):
            if F[i][B + 3] >= 0 and F[i + 1][B + 3] < 0:
                v = np.hypot(F[i + 1][B] - F[i][B], F[i + 1][B + 1] - F[i][B + 1]) * 30
                if v > 5: put(S['kick-hard' if v > 16 else 'kick-soft'], t + (i - s['from']) / 30 / sp, .55 if v > 16 else .36, float(np.clip(F[i][B] / 60, -.5, .5)))
            if len(F[i]) > B + 6 and any(F[i + 1][B + 6 + p] and not F[i][B + 6 + p] for p in range(len(F[i]) - B - 6)): put(S['kick-soft'], t + (i - s['from']) / 30 / sp, .16)
    if s['o'].get('fly'): put(whoosh(2.2), t, .16)
    if s['o'].get('fall') is not None:
        for t_ in ([0, 1] if m.get('solo') is None else [m['solo']]): h = t + s['o']['fall'] + .86 + t_ * s['o'].get('gap', 0); put(S['trap'], h, .35); put(S[f'hello{t_}'], h + .25, .09)
    if s['o'].get('copy'):
        for p in range(s['o']['copy']['n'], m['k']): put(S['happy0' if p % 2 else 'happy1'], t + s['o']['copy']['at'] + .09 * p + .2, .045)
    if s.get('bar') is not None: g = t + (s['bar'] - s['from']) / 30 / sp; put(S['bong'], g, .5); put(S['crowd-cheer-stadium'], g + .1, CHEER[st]); m.get('solo') is not None and put(S[f"happy{m['solo']}"], g + .35, .075)
    if s.get('joy') is False: losers(s, t + (s['to'] - s['from']) / 30 / sp)
    if goal is not None:
        g = t + (goal - s['from']) / 30 / sp; whistle = hud.get('live') and goal >= len(F) - 2 and not s.get('net')
        put(S['whistle-full' if whistle or s.get('who') == -1 else 'goal-net'], g, .32 if whistle or s.get('who') == -1 else .45)
        if CHEER[st]: put(S['crowd-groan' if s.get('own') else 'crowd-cheer-stadium'], g + .05, CHEER[st])
        if s.get('who', -1) >= 0 and not s.get('own'): put(S[f"happy{s['who']}"], g + .3, .08)
        if s.get('drop') != []: losers(s, g + s['o'].get('hold', 0))
        i = int(g * SR); duck[i:i + int(1.8 * SR)] = .55
    if hud.get('lightsT') is not None: put(whoosh(.8), t + hud['lightsT'], .16); put(S['level-up'], t + hud['lightsT'] + .8, .4)
    for z in s.get('sfx', []): put(S[z[0]], t + z[1], z[2])
    t += s['secs']
    if s['o'].get('cutsound'): e_ = int(t * SR); k_ = int(.06 * SR); mix[e_ - k_:e_] *= np.linspace(1, 0, k_, dtype=np.float32)[:, None]; mix[e_:] = 0      # nothing rings on past this cut


def smooth(x, k):
    c = np.concatenate([[0], np.cumsum(x, dtype=np.float64)]); i = np.arange(N); a, b = np.maximum(0, i - k // 2), np.minimum(N, i + k // 2); return ((c[b] - c[a]) / (b - a)).astype(np.float32)


level = smooth(level, SR // 2); duck = smooth(duck, SR // 3) * smooth(hush, SR // 12)
mix += bed * level[:, None]; mus = np.zeros((N, 2), np.float32)
for name, a, b, g, *off in E['music']:                       # name, from, to (seconds), loudness
    if name in ('', None): continue
    full = snd(f'star/music/{name}.mp3'); m = full; b = min(b, total); n = int((b - a) * SR); xf = SR * 2; out = np.zeros((n + len(m), 2), np.float32); skip = int(off[0] * SR) % max(1, len(m) - 2 * xf) if off else 0; r = np.linspace(0, 1, xf, dtype=np.float32)[:, None]; j = 0; first = True
    while j < n:
        q = (full[skip:] if first else full).copy(); q[-xf:] *= r[::-1]
        if not first: q[:xf] *= r
        out[j:j + len(q)] += q; j += len(q) - xf; first = False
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
OUT = 'final.mp4' if VOICE else 'final-no-commentator.mp4'; raw = Path(f'/dev/shm/v78-mix-{D.name}.f32'); raw.write_bytes(mix.astype(np.float32).tobytes())
subprocess.run(['ffmpeg', '-v', 'error', '-y', *(['-f', 'concat', '-safe', '0', '-i', str(D / 'list.txt')] if (D / 'list.txt').exists() else ['-i', str(D / 'silent.mp4')]), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', str(raw), '-map', '0:v', '-map', '1:a', '-af', 'loudnorm=I=-12.6:TP=-1.5:LRA=9', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', str(D / OUT)], check=True)
raw.unlink(); print(OUT, f'{int(total // 60)}:{total % 60:04.1f}')
