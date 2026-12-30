# Nobody can hear a render from here, so this measures it. python3 themes_check.py <wav> [...]
# Loudness, true peak, loop join, clicks, gaps, tone balance next to the eleven tracks, whether the
# written tune is really the thing you hear, timing, and a picture (waveform, spectrogram, loudness).
import sys, os, json, glob, subprocess
import numpy as np, soundfile as sf, librosa, pyloudnorm as pl
from scipy.signal import resample_poly, stft
SR = 44100; HERE = os.path.dirname(os.path.abspath(__file__))
BANDS = [(30, 90, 'sub'), (90, 250, 'bass'), (250, 700, 'low-mid'), (700, 2000, 'mid'), (2000, 5000, 'presence'), (5000, 14000, 'air')]


def balance(m):
    f, _, Z = stft(m, SR, nperseg=8192); p = (np.abs(Z) ** 2).mean(1); tot = p[(f > 30) & (f < 14000)].sum()
    return [10 * np.log10(p[(f >= a) & (f < b)].sum() / tot) for a, b, _ in BANDS]


def read(path):
    if path.endswith('.mp3'):
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True).stdout
        return np.frombuffer(raw, np.float32).reshape(-1, 2).T.astype(float)
    y, _ = sf.read(path, always_2d=True); return y.T


def tune_found(y, tune, pre):
    """For each written tune note: is its pitch (or octave) among the strongest three notes sounding then? And how far out of tune?"""
    m = librosa.resample(y.mean(0), orig_sr=SR, target_sr=22050); C = np.abs(librosa.cqt(m, sr=22050, hop_length=256, fmin=librosa.midi_to_hz(48), n_bins=60 * 3, bins_per_octave=36))
    ok = 0; cents = []; miss = []
    for t, d, n in tune:
        a = int((t + pre + min(.05, d * .3)) * 22050 / 256); b = max(a + 2, int((t + pre + d * .85) * 22050 / 256)); v = C[:, a:b].mean(1)
        pc = np.array([v[(np.arange(180) // 3 % 12 == k) & (np.arange(180) >= 36)].max() for k in range(12)]); hit = (n % 12) in np.argsort(pc)[-3:]
        ok += hit; miss += [] if hit else [round(t, 2)]
        c = (n - 48) * 3; seg = v[max(0, c - 1):c + 2]
        if len(seg) == 3 and seg.argmax() == 1: l, x, r = np.log(seg + 1e-9); cents.append(33.3 * 0.5 * (l - r) / (l - 2 * x + r))
    return ok, len(tune), float(np.median(cents)) if cents else 0, float(np.percentile(np.abs(cents), 90)) if cents else 0, miss


def check(path, ref=None, pic=None):
    y = read(path); name = os.path.basename(path)[:-4]; mp = path[:-4] + '.json'; meta = json.load(open(mp)) if os.path.exists(mp) else {}
    pre = meta.get('pre', 0.5); L = int(round(meta.get('len', y.shape[1] / SR - 1) * SR)); i0 = int(pre * SR); body = y[:, i0:i0 + L] if meta.get('loop', True) else y
    r = {'name': name, 'seconds': round(body.shape[1] / SR, 2)}
    r['LUFS'] = round(pl.Meter(SR).integrated_loudness(body.T), 2); r['true peak dB'] = round(20 * np.log10(np.abs(resample_poly(y, 4, 1, axis=1)).max()), 2)
    r['clipped samples'] = int((np.abs(y) >= 0.999).sum())
    if meta.get('loop'):
        two = np.concatenate([body, body], 1); j = body.shape[1]; d = np.abs(np.diff(two, n=2, axis=1)); r['loop join vs normal'] = round(float(d[:, j - 6:j + 6].max() / np.percentile(d[:, j - SR:j + SR], 99.9)), 2)
        r['padding equals loop dB'] = round(20 * np.log10(np.abs(y[:, :i0] - body[:, -i0:]).max() + 1e-9), 1)
    s = np.sqrt(np.convolve(body.mean(0) ** 2, np.ones(4410) / 4410, 'same')[::441]); r['longest hole under -50 dB (s)'] = round(max([len(z) for z in ''.join('1' if v < 10 ** (-50 / 20) else '0' for v in s[:-10]).split('0')]) / 100, 2)
    d2 = np.abs(np.diff(body.mean(0), n=3)); loc = np.sqrt(np.convolve(d2 ** 2, np.ones(1001) / 1001, 'same')) + 1e-5; r['lone clicks'] = int(((d2 / loc) > 16).sum())   # a planted single-sample click scores about 21, the loudest real music about 12
    r['DC'] = round(float(np.abs(body.mean(1)).max()), 5); m = body.mean(0); side = (body[0] - body[1]) / 2; r['mono match'] = round(float(np.corrcoef(body[0], body[1])[0, 1]), 2); r['side vs mid dB'] = round(10 * np.log10((side ** 2).mean() / (m ** 2).mean()), 1)
    bal = balance(m); r['balance dB'] = {b[2]: round(v, 1) for b, v in zip(BANDS, bal)}
    if ref is not None: r['vs the eleven (their middle)'] = {b[2]: round(v - q, 1) for b, v, q in zip(BANDS, bal, ref)}
    if meta.get('tune'):
        ok, n, c, c9, miss = tune_found(y, meta['tune'], pre); r['tune notes heard'] = f'{ok}/{n}'; r['tuning cents (middle, 90%)'] = (round(c, 1), round(c9, 1)); r['missed at'] = miss[:12]
    # timing: distance of strong onsets from the sixteenth (or eighth) grid
    if meta.get('bpm'):
        o = librosa.onset.onset_detect(y=m.astype(np.float32), sr=SR, hop_length=256, units='time', delta=0.12); g = 60 / meta['bpm'] / (4 if meta['beats'] == 4 else 1); e = (o / g + .5) % 1 - .5; e = e * g * 1000; r['onsets off the grid ms (middle, 90%)'] = (round(float(np.median(e)), 1), round(float(np.percentile(np.abs(e), 90)), 1), len(o))
    st = [round(pl.Meter(SR, block_size=0.4).integrated_loudness(b.T), 1) for b in np.array_split(body, 10, 1)]; r['loudness over time'] = st
    if pic:
        import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
        fig, a = plt.subplots(3, 1, figsize=(13, 8), gridspec_kw=dict(height_ratios=[1, 2.4, .8])); t = np.arange(body.shape[1]) / SR
        a[0].plot(t[::40], m[::40], lw=.4); a[0].set_ylim(-1, 1); a[0].set_title(name); S = librosa.amplitude_to_db(librosa.feature.melspectrogram(y=m, sr=SR, n_mels=160, fmax=16000, power=1), ref=np.max)
        a[1].imshow(S, origin='lower', aspect='auto', extent=[0, t[-1], 0, 160], vmin=-70, cmap='magma'); hz = [100, 300, 1000, 3000, 10000]; a[1].set_yticks([np.interp(h, librosa.mel_frequencies(160, fmax=16000), range(160)) for h in hz], hz)
        w = int(.4 * SR); lo = [20 * np.log10(np.sqrt((m[i:i + w] ** 2).mean()) + 1e-6) for i in range(0, len(m) - w, w // 2)]; a[2].plot(np.arange(len(lo)) * .2, lo); a[2].set_ylim(-45, -5)
        for z in a: z.set_xlim(0, t[-1])
        plt.tight_layout(); plt.savefig(pic, dpi=75); plt.close()
    return r


if __name__ == '__main__':
    eleven = [balance(read(f).mean(0)) for f in sorted(glob.glob(os.path.join(HERE, '../../public/star/music/*.mp3')))]; ref = np.median(eleven, 0)
    print('the eleven, middle balance:', dict(zip([b[2] for b in BANDS], ref.round(1))), 'spread low', np.min(eleven, 0).round(1), 'high', np.max(eleven, 0).round(1))
    for f in sys.argv[1:]: print(json.dumps(check(f, ref, f[:-4] + '.png'), indent=0, default=str).replace('\n', ' '), '\n')
