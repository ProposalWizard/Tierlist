# v22 59-second cut (Harry, 4 Dec 2026: "make it 59 seconds and have a discord pop up last second").
#   python3 cut59.py [grass.mp3] [notnice.mp3]  -> ../knowitball-v22-poch-training-cones-59s.mp4
# Built from the finished cut: three lines taken out (cut at the gaps in the voice), the two Pochettino
# quote beats from meme.py put in, the Discord end card dropped, and a Discord pop-up over the
# Coventry card for the last second. Times below are in the finished cut's own clock.
import sys, os, json, subprocess
from PIL import Image, ImageDraw, ImageFont
D = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, D)
import compose as C, meme
SRC = f"{C.OUTDIR}/{C.NAME}.mp4"; DST = f"{C.OUTDIR}/{C.NAME}-59s.mp4"
WK = C.WORKROOT + "/cut59"; os.makedirs(WK, exist_ok=True)
TOTAL = 59.0; POP = float(os.environ.get("POP", "2.0"))   # Harry: "hold the discord a bit longer"
SPEED = float(os.environ.get("SPEED", "1.25"))   # quote clips sped up (pitch rises with it, meme style)
TL = {l["id"]: l for l in json.load(open(f"{C.OUTDIR}/vo/timing.json"))}
SH = {x["id"]: x["s"] for x in json.load(open(f"{C.WORKROOT}/main_meta.json"))["shots"]}
def at(i): return SH.get(i, TL[i]["s"] - P)   # cut ON the shot change, never a frame of the dropped shot (Harry: Bruno cut too harsh)
P = 0.08   # cut just before a line starts
DROP = ["writes", "again", ("apart", "perfect")]   # "Pochettino writes something down", "Then beats him again", the cones-wider bit
SPARE = ["react", "asked"]   # dropped in this order only if the clips push it past 59 s

# The voice timing file can be ~0.35 s off the real audio (at "The cone does not react" it is late), so every cut
# is snapped to real silence in the finished cut's sound (Harry, 4 Dec: "after 'Bruno argues with a cone, the co-' it cuts off").
def _env():
    import numpy as np
    raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", SRC, "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.int16).astype(float); m = len(a) // 160
    return 20 * np.log10(np.sqrt((a[:m * 160].reshape(m, 160) ** 2).mean(1)) / 32768 + 1e-9)
ENV = None
def quiet(a, b):
    global ENV
    if ENV is None: ENV = _env()
    i, j = max(0, int(a * 100)), max(int(a * 100) + 1, int(b * 100))
    return bool((ENV[i:j] < -42).all())
def snap_end(e):          # walk back until the last 80 ms before the cut are silent
    while e > 0.1 and not quiet(e - 0.08, e + 0.06): e -= 0.01   # +60 ms: a soft first sound ("The") reads quiet
    return e
def snap_start(t, floor):   # if a word is already under way at the cut, start earlier (never before the shot change)
    while t - 0.01 > floor and not quiet(t - 0.05, t + 0.03): t -= 0.01
    return t

def ranges():
    ids = [l for l in TL]; out = []; t = 0.0
    for d in sorted(DROP, key=lambda d: ids.index(d if isinstance(d, str) else d[0])):
        a, b = (d, d) if isinstance(d, str) else d
        nxt = ids[ids.index(b) + 1]
        out.append((t, snap_end(at(a) - 0.01)))
        t = snap_start(max(at(nxt) + 0.01, TL[nxt]["words"][0]["s"] - 0.04), at(nxt) + 0.01)   # past the old caption, not into the new word
    out.append((t, min(TL["coventry"]["e"] + 0.25, TL["follow"]["s"] - 0.2)))   # the end card starts at follow - 0.15
    return out

FPOP = ImageFont.truetype(C.A + "LuckiestGuy.ttf", 92)
FURL = ImageFont.truetype(C.A + "Anton.ttf", 56)   # invite codes are case-sensitive: LuckiestGuy is capitals only
FTOP = ImageFont.truetype(C.A + "LuckiestGuy.ttf", 40)
def popup(bg, s):
    im = bg.copy(); w0, h0 = 820, 420
    card = Image.new("RGBA", (w0, h0), (0, 0, 0, 0)); d = ImageDraw.Draw(card)
    d.rounded_rectangle([0, 0, w0 - 1, h0 - 1], radius=48, fill=(88, 101, 242, 255), outline=(255, 255, 255, 255), width=8)
    def ct(y, t, f, col=(255, 255, 255)):
        tw = d.textlength(t, font=f); d.text(((w0 - tw) / 2, y), t, font=f, fill=col, stroke_width=4, stroke_fill=(30, 33, 90))
    ct(44, "KNOWITBALL", FTOP, (255, 226, 0))
    ct(110, "JOIN THE DISCORD", FPOP)
    d.rounded_rectangle([90, 250, w0 - 90, 340], radius=24, fill=(255, 255, 255, 255))
    tw = d.textlength("discord.gg/4kvXDZRBnh", font=FURL); d.text(((w0 - tw) / 2, 258), "discord.gg/4kvXDZRBnh", font=FURL, fill=(88, 101, 242))
    if s <= 0: return im
    c = card.resize((max(1, int(w0 * s)), max(1, int(h0 * s))), Image.LANCZOS)
    cx, cy = 502, 830
    im.paste(c, (int(cx - c.width / 2), int(cy - c.height / 2)), c)
    return im

def run(cmd): subprocess.run(cmd, check=True)

def hold_len(i, clips):
    if i < len(clips) and clips[i]:
        return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", clips[i]])) / SPEED + 0.25
    return 1.6

def main(clips):
    while True:
        R = ranges(); need = sum(b - a for a, b in R) + sum(hold_len(i, clips) for i in range(len(meme.BEATS))) + POP
        if need <= TOTAL or not SPARE: break
        DROP.append(SPARE.pop(0)); print("too long, also dropping", DROP[-1])
    R = ranges(); holds = sorted(meme.BEATS, key=lambda b: b["at"])
    segs = []   # ("cut", a, b) | ("hold", i)
    for a, b in R:
        cur = a
        for i, h in enumerate(holds):
            if a < h["at"] < b: segs.append(("cut", cur, h["at"])); segs.append(("hold", i)); cur = h["at"]
        segs.append(("cut", cur, b))
    files = []; total = 0.0
    for n, s in enumerate(segs):
        out = f"{WK}/s{n}.mp4"
        if s[0] == "cut":
            run(["ffmpeg", "-loglevel", "error", "-y", "-ss", f"{s[1]:.3f}", "-to", f"{s[2]:.3f}", "-i", SRC,
                 "-c:v", "libx264", "-crf", "18", "-preset", "fast", "-pix_fmt", "yuv420p", "-r", "30",
                 "-af", f"afade=in:d=0.03,afade=out:st={max(0, s[2] - s[1] - 0.04):.3f}:d=0.04,apad", "-shortest",   # audio exactly as long as the picture: no gap at the joins
                 "-c:a", "aac", "-ar", "44100", "-ac", "2", out]); total += s[2] - s[1]
        else:
            b = holds[s[1]]; png = f"{WK}/hold{s[1]}.jpg"; meme.hold_frame(b, png)
            clip = clips[s[1]] if s[1] < len(clips) else None
            if clip:
                hd = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", clip])) / SPEED + 0.25
                audio = ["-i", clip, "-filter_complex", f"[1:a]aresample=44100,asetrate={44100 * SPEED:.0f},aresample=44100,loudnorm=I=-16:TP=-1.5,apad[a]", "-map", "0:v", "-map", "[a]"]
            else:
                hd = 1.6; audio = ["-f", "lavfi", "-t", f"{hd}", "-i", "anullsrc=r=44100:cl=stereo", "-map", "0:v", "-map", "1:a"]
            run(["ffmpeg", "-loglevel", "error", "-y", "-loop", "1", "-t", f"{hd:.3f}", "-i", png, *audio,
                 "-c:v", "libx264", "-crf", "18", "-preset", "fast", "-pix_fmt", "yuv420p", "-r", "30",
                 "-c:a", "aac", "-ar", "44100", "-ac", "2", "-shortest", out]); total += hd
        files.append(out)
    # the ending: hold the Coventry card, Discord pop-up springs in for the last second
    tail = TOTAL - total
    if tail < POP: raise SystemExit(f"too long by {POP - tail:.2f}s: drop another line")
    bgp = f"{WK}/card.jpg"
    run(["ffmpeg", "-loglevel", "error", "-y", "-ss", f"{R[-1][1] - 0.05:.3f}", "-i", SRC, "-frames:v", "1", bgp])
    bg = Image.open(bgp).convert("RGB"); fd = f"{WK}/pop"; os.makedirs(fd, exist_ok=True)
    n = int(round(tail * 30)); n_pop = int(POP * 30)
    for f in range(n):
        k = f - (n - n_pop)                       # frames into the pop-up
        if k < 0: s = 0
        else:
            u = k / 8.0                           # 8 frames to spring in, small overshoot
            s = 1.0 if u >= 1 else (0.55 + 0.6 * u if u < 0.75 else 1.0 + 0.1 * (1 - (u - 0.75) / 0.25))
        popup(bg, s).save(f"{fd}/p{f:04d}.jpg", quality=92)
    end = f"{WK}/end.mp4"
    run(["ffmpeg", "-loglevel", "error", "-y", "-framerate", "30", "-i", f"{fd}/p%04d.jpg", "-f", "lavfi", "-t", f"{tail:.3f}",
         "-i", "anullsrc=r=44100:cl=stereo", "-c:v", "libx264", "-crf", "18", "-preset", "fast", "-pix_fmt", "yuv420p",
         "-c:a", "aac", "-ar", "44100", "-ac", "2", "-shortest", end]); files.append(end)
    open(f"{WK}/list.txt", "w").write("".join(f"file '{f}'\n" for f in files))
    run(["ffmpeg", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{WK}/list.txt", "-t", f"{TOTAL:.3f}",
         "-c:v", "libx264", "-crf", "20", "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k",
         "-movflags", "+faststart", DST])
    print(DST, subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", DST]).decode().strip(), "s; pop-up from", round(TOTAL - POP, 2))

if __name__ == "__main__":
    main(sys.argv[1:])
