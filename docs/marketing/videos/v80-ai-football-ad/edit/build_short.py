#!/usr/bin/env python3
"""The same-day short, 9:16: "A or B?", 16 seconds of each advert, one question. No voice-over.
    nice -n 10 python3 edit/build_short.py                       makes it (small, with empty panels, until both adverts are in)
    nice -n 10 python3 edit/build_short.py sheet out.jpg [t,t]   stills
Both print the shots by second, for ../short.md.

Our letters and words stand outside the pictures, like in the long video. Both films by one rule: 16 seconds, from the cut nearest to 5 seconds before its own drop (no drop found: its last 16 seconds). The whole picture, never cropped,
because the framing is the AI's work. Each film keeps its own sound, and both parts are set to the same loudness.
NOTHING HERE MAY SAY WHO MADE WHICH: no maker's name next to one film, no maker's colour, no answer. The full video has it.
Everything to read stays inside x 64 to 940 and y 270 to 1420, clear of the TikTok, Reels and Shorts buttons (FACT-KIB-019)."""
import functools, os, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
import build_edit as b
from build_edit import BG, COL, CFG, DIM, FILM, FPS, GOLD, INK, LONG, SR, WHO, Clip, box, come, font, put, tag

W, H, TAKE, FW, FH, FY = 1080, 1920, 16, 1080, 608, 600
OPEN, END = 2.2, 4.8; T = OPEN + 2 * TAKE + END
def start(s):
    if not FILM[s].exists(): return 0
    d = CFG[WHO[s]]["drop"]; t = d - 5 if d is not None else LONG[s] - TAKE; near = min(CFG[WHO[s]].get("cuts") or [t], key=lambda c: abs(c - t))       # starting just before a cut looks like a mistake
    return round(max(0, min(LONG[s] - TAKE, near if abs(near - t) <= 1.2 else t)), 3)

@functools.lru_cache(None)
def back():
    """The same dark pitch as the long video, standing up."""
    im = Image.new("RGB", (W * 2, H * 2), BG); g = ImageDraw.Draw(im); c = (30, 39, 49)
    for i in range(0, 12, 2): g.rectangle([0, i * H // 6, W * 2, (i + 1) * H // 6], fill=(16, 22, 29))
    g.line([(0, H), (W * 2, H)], fill=c, width=7); g.ellipse([W - 620, H - 620, W + 620, H + 620], outline=c, width=7); return im.resize((W, H), Image.LANCZOS)
def small_print(im, y): put(im, b.NOTE, 64, y, 27, fill=DIM, w="Medium")
def opening(frames):
    c = {s: Clip(FILM[s], FW, FH, side=s) for s in "AB"}; at = {s: b.T_(CFG[WHO[s]]["hook"][0], 15) for s in "AB"}
    for f in frames:
        t = f / FPS; im = back().copy(); im.paste(c["A"].at(at["A"] + t), (0, 100)); im.paste(c["B"].at(at["B"] + t), (0, 1072)); tag(im, "A", 64, 736, 130); tag(im, "B", 64, 914, 130)
        put(im, "A or B?", 575, 845, 170, at="m", w="Black"); put(im, "One is by ChatGPT, one is by Claude.", 575, 985, 40, come(t, 0.2), at="m", w="Bold"); yield im
def film(side):
    def go(frames):
        c = Clip(FILM[side], FW, FH, side=side); a = start(side)
        for f in frames:
            t = f / FPS; im = back().copy(); tag(im, side, 64, 318, 200); put(im, "Which advert", 300, 372, 84); put(im, "is better?", 300, 468, 84); small_print(im, 566); im.paste(c.at(a + t), (0, FY))
            for s, x in (("A", 64), ("B", 520)):                         # what is playing, and what is still to come
                on = s == side; full = t / TAKE if on else (1 if s < side else 0); q = Image.new("RGB", (84, 84), BG); tag(q, s, 0, 0, 84); im.paste(q if on else Image.blend(q, Image.new("RGB", q.size, BG), 0.6), (x, 1262))
                box(im, x + 104, 1290, x + 420, 1318, (44, 52, 66), 1, 14); box(im, x + 104, 1290, x + 104 + max(28, 316 * full) if full else 0, 1318, COL[s] if on else tuple(v * 2 // 5 for v in COL[s]), 1, 14)
            yield im
    return go
def end(frames):
    from kit2 import brand_big
    base = back().convert("RGBA"); brand_big(base, cx=502, y=290, icon=110, size=62); base = base.convert("RGB")
    for f in frames:
        t = f / FPS; im = base.copy(); tag(im, "A", 112, 480, 280); put(im, "or", 502, 620, 120, at="m"); tag(im, "B", 612, 480, 280); put(im, "Comment A or B", 502, 850, 92, come(t, 0.25), at="m")
        put(im, "Who made which? It's in the full video.", 502, 950, 43, come(t, 0.9), at="m", fill=DIM, w="Bold"); put(im, "Like it if it was a hard pick.", 502, 1016, 43, come(t, 1.3), at="m", fill=DIM, w="Bold")
        k = come(t, 1.7); box(im, 112, 1074, 892, 1254, (88, 101, 242), k, 32); put(im, "Join the Discord", 502, 1134, 68, k, at="m"); put(im, "discord.gg/4kvXDZRBnh", 502, 1212, 40, k, at="m", w="Medium")
        put(im, "Follow for more.", 502, 1346, 96, come(t, 2.4), at="m", fill=GOLD); yield im
SCENES = [("opening", 0, OPEN, opening), ("A", OPEN, TAKE, film("A")), ("B", OPEN + TAKE, TAKE, film("B")), ("end", OPEN + 2 * TAKE, END, end)]

def sound():
    """Both 16-second parts are measured on their own and set to -14 LUFS, and the music (the same two pieces as the long video, in neither advert) to -18."""
    out = np.zeros((round(T * SR) + SR, 2), "f4"); song = lambda n: b.REPO / f"public/star/music/{n}.mp3"
    def add(p, start, sec, at, level, fade): a = b.load(p, start, sec) * 10 ** ((level - b.loudness(p, start, sec)) / 20); n = min(len(a), int(fade * SR)); a[-n:] *= np.linspace(1, 0, n)[:, None]; a[:480] *= np.linspace(0, 1, min(480, len(a)))[:, None]; i = round(at * SR); out[i:i + len(a)] += a[:len(out) - i]
    add(song("02-working-it-out"), 0.5, OPEN, 0, -18, 0.15); add(song("03-winning"), 0.5, END, OPEN + 2 * TAKE, -18, 1.4)
    for i, s in enumerate("AB"):
        if FILM[s].exists(): add(FILM[s], start(s), min(TAKE, LONG[s] - start(s)), OPEN + i * TAKE, -14, 0.12)
    return b.soft(out[:round(T * SR)])
def shots():
    """When each shot starts, in the Short and in its own film."""
    for i, s in enumerate("AB"):
        if FILM[s].exists() and CFG[WHO[s]].get("cuts"):
            a, at = start(s), OPEN + i * TAKE; cuts = [a] + [c for c in CFG[WHO[s]]["cuts"] if a + 0.05 < c < a + TAKE - 0.05]; print(f"Film {s}, shot by shot:", ", ".join(f"0:{at + c - a:04.1f} ({c:.1f} s in its film)" for c in cuts))
def mark(im):
    if b.TEST: box(im, 0, 1700, W, 1770, (200, 30, 30)); put(im, "TEST OF THE EDIT. THESE ARE NOT THE ADVERTS.", 540, 1735, 40, at="m", w="Bold")
    return im
if __name__ == "__main__":
    print(f"length {T:.1f} s.", *(f"Film {s}: {start(s):.1f} to {start(s) + TAKE:.1f} s." if FILM[s].exists() else f"Film {s}: empty slot." for s in "AB")); shots()
    if sys.argv[1:2] == ["sheet"]:
        ts = [float(x) for x in sys.argv[3].split(",")] if len(sys.argv) > 3 else [0.1, 1.5, 3, 10, 18, 19, 27, 34, 35.2, 36.4, 38.6]; sh = Image.new("RGB", (270 * 6, 480 * -(-len(ts) // 6))); i = 0
        for n, a, sec, fn in SCENES:
            for im in fn([min(round(sec * FPS) - 1, int((x - a) * FPS + 1e-6)) for x in ts if a <= x < a + sec]): sh.paste(mark(im).resize((270, 480), Image.LANCZOS), (i % 6 * 270, i // 6 * 480)); i += 1
        sh.save(sys.argv[2], quality=90); sys.exit()
    need = [m for m in b.missing() if "advert" in m or "look" in m]; out = b.SLOTS / ("v80-short-TEST.mp4" if b.TEST else "v80-short-PREVIEW-empty-slots.mp4" if b.PREVIEW else "v80-short-DRAFT.mp4" if need or b.HALF else "v80-short.mp4"); wav = out.with_suffix(".f32"); sound().astype("<f4").tofile(wav)
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-i", str(wav), *(["-vf", "scale=540:960"] if b.HALF else []), "-c:v", "libx264", "-preset", "veryfast", "-threads", "2", "-crf", "24" if b.HALF else "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(out)], stdin=subprocess.PIPE)
    for n, a, sec, fn in SCENES:
        for im in fn(range(round(sec * FPS))): ff.stdin.write(mark(im).tobytes())
    ff.stdin.close(); ff.wait(); wav.unlink(); print("MADE", out)
    if not b.TEST: print("still missing:", "\n  ".join(["", *need]) if need else "nothing")
