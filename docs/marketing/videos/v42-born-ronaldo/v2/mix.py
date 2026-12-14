"""v2 sound: the voice, ONE music bed from 0:00 (v1's chapter tracks joined with long cross-fades, so it rises
and falls with the story), and real crowd/applause only on the lines that name it. No stings, no whooshes.
Music drops out only at line 38 ("Your dad has died") and line 62 ("your son does not survive the birth"):
silent through the line and its 1 s hold, then back soft. Final loudness about -14 LUFS.
  python3 mix.py      -> .recordings/v42/v2/mix.wav"""
import json, os, subprocess, numpy as np, re
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = '/home/user/Tierlist/.recordings/v42'
V2 = OUT + '/v2'
SR = 48000
UNDER = 14.5      # music this many dB under the voice
GAP_UP = 3.0      # and this much louder where nobody speaks
XFADE = 4.0       # seconds between chapter tracks
T = json.load(open(os.path.join(HERE, 'timeline.json')))
SH = json.load(open(os.path.join(HERE, 'shots.json')))
TOTAL = SH['total']
N = int(TOTAL * SR)
LINES = {l['i']: l for l in T['lines']}


def load(p, ch=2):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ac', str(ch), '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).reshape(-1, ch).copy()


def rms_db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)


def ramp(env, t0, t1, a, b):
    i0, i1 = max(0, int(t0 * SR)), min(len(env), int(t1 * SR))
    if i1 > i0: env[i0:i1] = np.linspace(a, b, i1 - i0)


def main():
    v = load(V2 + '/voice.wav', 1)[:, 0]
    v = np.pad(v, (0, max(0, N - len(v))))[:N]
    vg = 10 ** ((-20 - rms_db(v[np.abs(v) > 0.01])) / 20); v *= vg

    # ---- the bed: chapter tracks laid end to end, each cross-faded into the next
    starts = [('COLD', 0.0)] + [(e['chap'], e['t0'] - XFADE / 2) for e in T['events'] if e['kind'] == 'chapter']
    bed = np.zeros((N, 2), np.float32)
    for k, (ch, t0) in enumerate(starts):
        t1 = starts[k + 1][1] + XFADE if k + 1 < len(starts) else TOTAL
        m = load(f'{OUT}/music/{ch}.mp3')
        m *= 10 ** ((-20 - rms_db(m)) / 20)
        need = int((t1 - t0) * SR)
        while len(m) < need:   # loop with a cross-fade if a track is short
            x = int(XFADE * SR); f = np.linspace(0, 1, x)[:, None]
            m = np.concatenate([m[:-x], m[-x:] * (1 - f) + m[:x] * f, m[x:]])
        m = m[:need]
        x = int(XFADE * SR)
        if k > 0: m[:x] *= np.linspace(0, 1, x)[:, None]
        if k + 1 < len(starts): m[-x:] *= np.linspace(1, 0, x)[:, None]
        i0 = int(t0 * SR); bed[i0:i0 + len(m)] += m[:N - i0]

    # ---- level: under the voice, a little up in the gaps, out at the two moments
    lin = 10 ** (-UNDER / 20)
    env = np.full(N, lin, np.float32)
    speech = sorted((l['start'], l['end']) for l in T['lines'])
    gaps = [(0, speech[0][0])] + [(speech[i][1], speech[i + 1][0]) for i in range(len(speech) - 1)] + [(speech[-1][1], TOTAL)]
    up = lin * 10 ** (GAP_UP / 20)
    for a, b in gaps:
        if b - a > 0.9:
            ramp(env, a + 0.1, a + 0.5, lin, up); env[int((a + 0.5) * SR):int((b - 0.45) * SR)] = up; ramp(env, b - 0.45, b - 0.05, up, lin)
    for drop, back_soft in ((38, 10 ** (-8 / 20)), (62, 10 ** (-12 / 20))):
        a = LINES[drop]['start'] - 0.25; b = LINES[drop + 1]['start']; c = LINES[drop + 2]['start']
        ramp(env, a, a + 0.25, env[int(a * SR)], 0); env[int((a + 0.25) * SR):int(b * SR)] = 0
        ramp(env, b, b + 2.5, 0, lin * back_soft); env[int((b + 2.5) * SR):int(c * SR)] = lin * back_soft
        ramp(env, c, c + 3.0, lin * back_soft, lin)
    end = TOTAL - 2.0; ramp(env, end, TOTAL, env[int(end * SR)], 0)
    bed *= env[:, None]

    # ---- real crowd / applause, low, only where the line names it
    fx = np.zeros((N, 2), np.float32)
    for t, kind, line in SH['sfx']:
        s = load(f'{V2}/sfx/{kind}.mp3'); s *= 10 ** ((-20 - rms_db(s)) / 20) * 10 ** (-17 / 20)
        n = len(s); fi, fo = int(0.6 * SR), int(2.0 * SR)
        s[:fi] *= np.linspace(0, 1, fi)[:, None]; s[-fo:] *= np.linspace(1, 0, fo)[:, None]
        i0 = int(t * SR); fx[i0:i0 + n] += s[:N - i0]

    mix = bed + fx + v[:, None]
    raw = V2 + '/mix_raw.wav'
    write(raw, mix)
    # two-pass loudness to -14 LUFS
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', raw, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    j = json.loads(r[r.rindex('{'):r.rindex('}') + 1])
    af = (f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:"
          f"measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true")
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', raw, '-af', af, '-ar', str(SR), V2 + '/mix.wav'], check=True)
    os.remove(raw)
    r = subprocess.run(['ffmpeg', '-hide_banner', '-i', V2 + '/mix.wav', '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    print('mix.wav', re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1], 'LUFS,', f'{TOTAL:.1f}s')


def write(p, x):
    x = np.clip(x, -1, 1)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', p], input=x.astype(np.float32).tobytes(), check=True)


if __name__ == '__main__':
    main()
