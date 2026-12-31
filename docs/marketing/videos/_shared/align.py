"""True word times for a voice take, and clean cuts. The voice tool's own times are up to a second out: cutting on them clipped words (Harry, 31 Dec: "voice glitch at 9", "audio glitch again") and put captions early.
words(mp3, text) -> [(word, start, end)] (measured from the sound, kept beside the mp3) · cut(mp3, [(key, text)], outdir) writes <key>.wav + <key>.json, each cut in the quietest spot between two lines · check(outdir, keys) -> lines whose first or last moment is loud"""
import hashlib, json, os, subprocess
import numpy as np
SR = 48000
def pcm(f): return np.frombuffer(subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", f, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32)
def words(mp3, text):
    c = f"{mp3[:-4]}.{hashlib.md5((text + str(os.path.getsize(mp3))).encode()).hexdigest()[:6]}.words.json"
    if not os.path.exists(c):
        r = json.loads(subprocess.run(["curl", "-sS", "-m", "90", "https://api.elevenlabs.io/v1/forced-alignment", "-H", "xi-api-key: " + os.environ["ELEVENLABS_API_KEY"], "-F", "file=@" + mp3, "--form-string", "text=" + text], capture_output=True, text=True, check=True).stdout)
        json.dump([(w["text"], w["start"], w["end"]) for w in r["words"] if w["text"].strip()], open(c, "w"))
    W = json.load(open(c)); assert [w[0] for w in W] == text.split(), ("words differ", mp3); return W
def db(x, i, n=480): s = x[max(0, i):i + n]; return 20 * np.log10(np.sqrt(np.mean(s ** 2)) + 1e-6) if len(s) else -120
def quiet(x, a, b):
    """The quietest 20 ms between two times (the middle of it if it is all quiet)."""
    ts = np.arange(a, max(a + .011, b), .01); v = np.array([db(x, int(t * SR) - 480, 960) for t in ts]); k = np.where(v <= max(v.min() + 3, -62))[0]; return float(ts[k[len(k) // 2]])
def cut(mp3, ls, out):
    from scipy.io import wavfile
    x = pcm(mp3); text = "\n".join(t for _, t in ls); W = words(mp3, text); n = 0; R = []
    for k, t in ls: m = len(t.split()); R.append((k, W[n:n + m])); n += m
    B = [0.0] + [quiet(x, a[-1][2] - .02, b[0][1] + .02) for (_, a), (_, b) in zip(R, R[1:])] + [len(x) / SR]
    for (k, w), a, b in zip(R, B, B[1:]):
        s = max(a, w[0][1] - .16); e = min(b, w[-1][2] + .34); y = x[int(s * SR):int(e * SR)].copy(); f, g = int(.006 * SR), min(len(y), int(.05 * SR)); y[:f] *= np.linspace(0, 1, f); y[-g:] *= np.linspace(1, 0, g) ** .7
        wavfile.write(f"{out}/{k}.wav", SR, (np.clip(y, -1, 1) * 32767).astype(np.int16)); C, S, E = [], [], []
        for i, (q, p0, p1) in enumerate(w):
            if i: C.append(" "); S.append(w[i-1][2] - s); E.append(p0 - s)
            for j, c in enumerate(q): C.append(c); S.append(p0 - s + (p1 - p0) * j / len(q)); E.append(p0 - s + (p1 - p0) * (j + 1) / len(q))
        json.dump(dict(alignment=dict(characters=C, character_start_times_seconds=S, character_end_times_seconds=E)), open(f"{out}/{k}.json", "w"))
def check(out, keys):
    bad = []
    for k in keys:
        x = pcm(f"{out}/{k}.wav"); a, b = db(x, int(.008 * SR)), db(x, len(x) - int(.06 * SR))
        if a > -34 or b > -34: bad.append((k, round(float(a)), round(float(b))))
    return bad
