"""Voice-over for the practice war (practice-voice.json): each line made on its own in Harry's clone, trimmed, then laid over the finished film at its moment.
python3 practice_voice.py make            the lines -> .recordings/pl-past-present/voice (only new ones), and which do not fit
python3 practice_voice.py mix <film.mp4> <out.mp4>"""
import json, os, re, subprocess, sys, hashlib, urllib.request, numpy as np
from multiprocessing.pool import ThreadPool
H = os.path.dirname(os.path.abspath(__file__)); O = "/home/user/Tierlist/.recordings/pl-past-present/voice/"; os.makedirs(O, exist_ok=True); V = "NCPfSStnNUHip7Uya6Vh"; SR = 44100
L = json.load(open(H + "/practice-voice.json"))["lines"]; ID = lambda t: O + hashlib.md5(t.encode()).hexdigest()[:10]
def pcm(f): return np.frombuffer(subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", f, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).copy()
def one(a):
    i, t = a; f = ID(t) + ".mp3"
    if os.path.exists(f): return
    b = dict(text=t, model_id="eleven_v4", voice_settings=dict(stability=.45, similarity_boost=.95), seed=21)
    rq = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{V}?output_format=mp3_44100_128", data=json.dumps(b).encode(), headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "Content-Type": "application/json"})
    for k in range(4):
        try: d = urllib.request.urlopen(rq, timeout=90).read(); break
        except Exception as e:
            if k == 3: raise
            import time; time.sleep(4 * (k + 1))
    open(f + ".p", "wb").write(d); os.replace(f + ".p", f)
def voice(t):
    x = pcm(ID(t) + ".mp3"); e = np.convolve(np.abs(x), np.ones(882) / 882, "same"); q = np.where(e > .006)[0]; return x[max(0, q[0] - 900):q[-1] + 3500]
def fit():
    D = [len(voice(t)) / SR for _, t in L]; bad = [(round(a, 1), round(d, 1), round(L[i + 1][0] - a, 1), t) for i, ((a, t), d) in enumerate(zip(L, D)) if i + 1 < len(L) and a + d > L[i + 1][0] - .1]; print("lines", len(L), "talking", round(sum(D)), "s; too long:", len(bad)); [print(*b) for b in bad]
if sys.argv[1] == "make": list(ThreadPool(4).imap_unordered(one, enumerate(t for _, t in L))); fit()
else:
    film, out = sys.argv[2:4]; cues = json.load(open("/home/user/Tierlist/.recordings/pl-past-present/video/final-u/cues.json")); plan = json.load(open(O + "plan.json")); real = {c["seg"]: c for c in cues}
    def film_t(t):   # a plan time -> the finished film's own time
        s = [p for p in plan if p["t"] <= t + 1e-6][-1]; c = real.get(s["id"]); return (c["t"] + (t - s["t"]) * c["dur"] / s["dur"]) if c else t
    bed = np.frombuffer(subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", film, "-vn", "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy(); v = np.zeros(len(bed), np.float32); end = 0
    for a, t in L:
        x = voice(t); x *= .11 / max(1e-4, np.sqrt(np.mean(x[np.abs(x) > .01] ** 2))); i = max(int(film_t(a) * SR), end + 4000); n = min(len(x), len(v) - i); v[i:i + n] += x[:n]; end = i + n
    on = (np.convolve((np.abs(v[::100]) > .004).astype(np.float32), np.ones(150) / 150, "same") > .05).astype(np.float32); on = np.repeat(np.convolve(on, np.ones(90) / 90, "same"), 100)[:len(v)]; on = np.pad(on, (0, len(v) - len(on)))
    m = bed * (1 - .62 * on)[:, None] + v[:, None]; p = subprocess.Popen(["ffmpeg", "-nostdin" if 0 else "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-i", film, "-map", "1:v", "-map", "0:a", "-c:v", "copy", "-af", "loudnorm=I=-14.5:TP=-1.5:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out], stdin=subprocess.PIPE); p.communicate(m.astype(np.float32).tobytes()); print("written", out, p.returncode)
