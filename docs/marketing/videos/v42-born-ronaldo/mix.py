"""Sound mix: voice + chapter music (12 dB under the voice, cut on the darkest lines) + effects, then -14 LUFS.
  python3 mix.py [end_seconds]   -> .recordings/v42/mix.wav (48 kHz stereo, mastered)
Re-run after a new voice (timing.py) or new shots (compile_shots.py)."""
import json, os, sys, subprocess
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = '/home/user/Tierlist/.recordings/v42'
SR = 48000
T = json.load(open(os.path.join(HERE, 'timeline.json')))
SH = json.load(open(os.path.join(HERE, 'shots.json')))
END = float(sys.argv[1]) if len(sys.argv) > 1 else SH['total']
N = int(END * SR)
LN = {l['i']: l for l in T['lines']}


def load(path, ch=2):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-f', 'f32le', '-ac', str(ch), '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, ch).copy()


def rms_db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)


def db(v): return 10 ** (v / 20)


voice = load(OUT + '/voice.wav', 1)[:, 0]
voice = np.pad(voice, (0, max(0, N - len(voice))))[:N]
active = np.abs(voice) > 0.01
vdb = rms_db(voice[active])
voice *= db(-20 - vdb)            # speech at about -20 dB RMS before mastering
VDB = -20

# ---- music: one track per chapter, laid at its chapter start, crossfaded
starts = [('COLD', 0.0)] + [(e['chap'], e['t0']) for e in T['events'] if e['kind'] == 'chapter']
music = np.zeros((N, 2), np.float32)
for k, (ch, t0) in enumerate(starts):
    p = f'{OUT}/music/{ch}.mp3'
    if not os.path.exists(p) or t0 >= END: continue
    m = load(p)
    t1 = starts[k + 1][1] if k + 1 < len(starts) else END + 2
    seg = m[: int((t1 - t0 + 1.5) * SR)]
    seg = seg * db(VDB - 12 - rms_db(seg[int(2 * SR):int(30 * SR)] if len(seg) > 32 * SR else seg))
    fi = int(0.6 * SR); fo = int(1.5 * SR)
    seg[:fi] *= np.linspace(0, 1, fi)[:, None]
    if len(seg) > fo: seg[-fo:] *= np.linspace(1, 0, fo)[:, None]
    a = int(t0 * SR); b = min(N, a + len(seg))
    music[a:b] += seg[:b - a]

# ---- music level over time: +4 dB in the gaps between lines, cut on the darkest lines
env = np.full(N, 1.0, np.float32)
gap = np.ones(N, np.float32) * db(4)
for l in T['lines']:
    a, b = int((l['start'] - 0.15) * SR), int((l['end'] + 0.1) * SR)
    gap[max(0, a):min(N, b)] = 1.0
env *= gap


def cut(t0, t1, back=1.5, down=0.0):
    a, b = int(t0 * SR), int(t1 * SR)
    if a >= N: return
    f = int(0.25 * SR)
    env[max(0, a - f):a] *= np.linspace(1, down, min(f, a))
    env[a:min(N, b)] *= down
    r = int(back * SR)
    if b < N: env[b:min(N, b + r)] *= np.linspace(down, 1, min(r, N - b))


def wt(i, w):
    for x in LN[i]['words']:
        if w.lower() in x['w'].lower(): return x['t0']
    return LN[i]['start']


cut(LN[9]['start'], LN[14]['start'], down=db(-10))            # 'You weren't planned': one low note feel
cut(LN[77]['start'] - 0.1, LN[79]['start'], back=2.5)          # dad dies
cut(wt(92, 'miss'), LN[93]['start'] + 0.5, back=1.0)           # the missed penalty
cut(LN[103]['start'] + 2.0, LN[105]['start'], down=db(-8))      # Paris, off in tears
cut(LN[120]['start'] - 0.2, LN[127]['start'], back=3.0)         # April 2022: silence until the singing
cut(LN[145]['start'] - 0.1, LN[148]['start'] - 2.0, back=2.0)  # the tunnel at 37
cut(LN[169]['start'], LN[170]['start'], down=db(-6))
k = int(0.05 * SR); env = np.convolve(env, np.ones(k) / k, mode='same').astype(np.float32)
music *= env[:, None]

# ---- effects
GAIN = {'whoosh': -16, 'swish': -20, 'impact': -12, 'stamp': -10, 'vhs': -10, 'shatter': -8, 'net': -14, 'roar': -16, 'boom': -10,
        'flip': -14, 'ding': -16, 'beep': -14, 'rip': -12, 'whistle': -16, 'boo': -16, 'shine': -14, 'crunch': -12}
fx = np.zeros((N, 2), np.float32); cache = {}
for t, name in SH['sfx']:
    if name not in GAIN or t >= END: continue
    if name not in cache:
        p = f'{OUT}/sfx/{name}.mp3'
        if not os.path.exists(p): continue
        s = load(p); cache[name] = s * db(VDB + GAIN[name] - rms_db(s))
    s = cache[name]; a = int(max(0, t) * SR); b = min(N, a + len(s))
    fx[a:b] += s[:b - a] * env[a:b, None] ** 0.3 if name in ('whoosh', 'swish') else s[:b - a]

mix = voice[:, None] + music + fx
tmp = OUT + '/mix_raw.wav'
import wave
with wave.open(tmp, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(mix, -1, 1) * 32767).astype('<i2').tobytes())
# two-pass loudness to -14 LUFS
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', tmp, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
js = json.loads(r[r.rindex('{'):r.rindex('}') + 1])
af = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={js['input_i']}:measured_TP={js['input_tp']}:measured_LRA={js['input_lra']}:"
      f"measured_thresh={js['input_thresh']}:offset={js['target_offset']}:linear=true,aresample=48000")
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-af', af, OUT + '/mix.wav'], check=True)
os.remove(tmp)
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', OUT + '/mix.wav', '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
print('mix done', [l.strip() for l in r.splitlines() if l.strip().startswith('I:')][-1:])
