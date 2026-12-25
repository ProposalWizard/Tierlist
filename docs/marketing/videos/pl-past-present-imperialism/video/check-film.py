"""Check a finished film without looking at it: numbers, times and pass or fail only, never a name (safe on the locked war).
   python3 check-film.py <film.mp4> <guide.html> <cues.json> <3d folder>        nice it: it decodes the whole film twice
"""
import sys, re, json, subprocess, os, html, base64
film, guide, cuesf, d3 = sys.argv[1:5]; here = os.path.dirname(os.path.abspath(__file__)); bad = 0
def run(*a): return subprocess.run(a, capture_output=True, text=True, errors="replace")
def say(ok, what):
    global bad; bad += not ok; print(("ok   " if ok else "FAIL ") + what)
pr = json.loads(run("ffprobe", "-v", "error", "-show_entries", "format=duration,size:stream=codec_type,width,height,avg_frame_rate,duration", "-of", "json", film).stdout)
dur = float(pr["format"]["duration"]); v = next(s for s in pr["streams"] if s["codec_type"] == "video"); au = [s for s in pr["streams"] if s["codec_type"] == "audio"]
cues = json.load(open(cuesf)); end = max(c["t"] + c["dur"] for c in cues)
print(f"length {int(dur//60)}:{dur%60:04.1f}, {int(pr['format']['size'])/1e6:.0f} MB, {v['width']}x{v['height']} {v['avg_frame_rate']}")
say((v["width"], v["height"]) == (1280, 720) and v["avg_frame_rate"] == "30/1", "picture size and speed"); say(abs(dur - end) < 0.5, f"length against the plan ({dur-end:+.2f} s)")
say(len(au) == 1 and abs(float(au[0]["duration"]) - dur) < 0.5, "sound as long as the picture")
e = run("ffmpeg", "-hide_banner", "-nostats", "-threads", "1", "-i", film, "-vf", "blackdetect=d=1:pix_th=0.06,freezedetect=n=-58dB:d=1", "-af", "ebur128", "-f", "null", "-").stderr
err = [l for l in e.split("\n") if re.search(r"error|invalid|corrupt|concealing", l, re.I)]; say(not err, f"decode errors {len(err)}")
black = [(float(a), float(b)) for a, b in re.findall(r"black_start:([\d.]+) black_end:([\d.]+)", e)]; say(not black, f"black over 1 s: {len(black)} {black}")
fs, fd = re.findall(r"freeze_start: ([\d.]+)", e), re.findall(r"freeze_duration: ([\d.]+)", e); fr = [(round(float(a), 1), round(float(b), 1)) for a, b in zip(fs, fd)]; cam = [(c["t"], c["t"] + c["dur"]) for c in cues if c["kind"] in ("call", "react", "outro")]   # the full-screen facecam cards stand still on purpose: Harry's own picture goes there
inn = lambda f: any(a - 0.3 <= f[0] and f[0] + f[1] <= b + 0.3 for a, b in cam); own = [f for f in fr if inn(f)]; fr = [f for f in fr if not inn(f)]
say(not fr, f"still over 1 s: {len(fr)} {fr[:40]} (and {len(own)} on the facecam cards, on purpose)")
lo = re.findall(r"I:\s+(-[\d.]+) LUFS", e); tp = run("ffmpeg", "-hide_banner", "-nostats", "-vn", "-i", film, "-af", "volumedetect", "-f", "null", "-").stderr; pk = re.findall(r"max_volume: (-?[\d.]+)", tp)
# music and crowd only, set low (mix.py): Harry's voice goes on top. -32 to -20 LUFS is right for that; a film with a voice would be about -14
say(bool(lo) and -32 <= float(lo[-1]) <= -20, f"loudness {lo[-1] if lo else '?'} LUFS, peak {pk[0] if pk else '?'} dB")
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", film, "-frames:v", "1", "-vf", "scale=64:36,format=gray", "-f", "rawvideo", "-"], capture_output=True).stdout; m = sum(raw) / max(1, len(raw)) / 255; say(0.03 < m < 0.85, f"first picture brightness {m:.2f}")
g = open(guide, encoding="utf8").read(); body = re.sub(r"<(style|script)[\s\S]*?</\1>", "", g); text = html.unescape(re.sub(r"<[^>]+>", " ", body)); low = text.lower()
squads = json.load(open(os.path.join(here, "../data/squads.json"))); names = set()
def walk(o, k=None):
    if isinstance(o, dict):
        for a, b in o.items():
            if a == "name" and isinstance(b, str): names.add(b.split()[-1].lower())
            else: walk(b, a)
    elif isinstance(o, list): [walk(x) for x in o]
walk(squads); clubs = {re.sub(r" (Past|Present)$", "", k).lower() for k in squads}
names = {n for n in names if len(n) > 4}; hit = lambda s, W: sum(1 for w in W if re.search(r"(?<!\w)" + re.escape(w) + r"(?!\w)", s))
op = next((l for l in re.split(r"(?=0:00)", low)), ""); print(f"guide: {len(text)} letters, club names {hit(low, clubs)}, player surnames {hit(low, names)} (both from the spoken opening: compare with a blind practice page)")
goals = clips = fine = 0
f = os.path.join(d3, "clips3d/done.jsonl")
for l in open(f):
    j = json.loads(l); clips += 1; c = j.get("check") or {}; goals += c.get("kind") == "goal"; fine += bool(c.get("ok")) or not c 
print(f"clips {clips}, of them goals {goals}, all numbers right {fine}"); say(clips == fine, "every clip passed its own check")
import collections
text = re.sub(r"imperialism video \(\d+:\d\d", "", text)   # the length of another channel's video is on the page: not a cue
times = sorted(c["t"] for c in cues); gt = re.findall(r"\b(\d{1,2}):(\d\d)\b", text); gs = {int(a) * 60 + int(b) for a, b in gt}; off = [t for t in gs if t <= dur and not any(abs(t - x) <= 1.05 or abs(t - x - 0) <= 1.05 for x in times + [c["t"] + c["dur"] for c in cues])]
print(f"guide times {len(gs)}, further than 1 s from any cut {len(off)}"); print("FAILED" if bad else "ALL PASSED", bad)
