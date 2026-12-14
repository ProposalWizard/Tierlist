"""Karaoke teleprompter for Harry, locked to the picture's timings (Harry 14 Dec 2026: "put these times into the
teleprompter with the word being highlighted when it needs to be said").

Reads .recordings/v56-mbappe-chop/timings.json (the same word times the picture is cut to), so reading along puts
Harry's voice on the picture with no re-timing. Current line big, the word to say now in green, words already said
grey, the next line dim underneath, a countdown bar before each line, a CAMERA tag on facecam lines, and the
picture itself small in the top-right corner so he can see what each line sits on.

  python3 teleprompter_sync.py [picture.mp4]   -> .recordings/v56-mbappe-chop/teleprompter-sync.mp4 (silent)"""
import json, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont
REC = "/home/user/Tierlist/.recordings/v56-mbappe-chop"
PIC = sys.argv[1] if len(sys.argv) > 1 else REC + "/v56 The Mbappe Chop long v4.mp4"
OUT = REC + "/teleprompter-sync.mp4"; TMP = REC + "/_tp_text.mp4"
W, H, FPS = 1920, 1080, 30
CAMERA = {"L05", "L06", "L38"}
F = "/home/user/Tierlist/.recordings/fonts/"
big = ImageFont.truetype(F + "Poppins-Bold.ttf", 64); small = ImageFont.truetype(F + "Poppins-Bold.ttf", 40)
head = ImageFont.truetype(F + "Poppins-ExtraBold.ttf", 34); clock = ImageFont.truetype(F + "Poppins-ExtraBold.ttf", 44)
BG, WHITE, GREY, DIM, GREEN, YEL, RED = (12, 14, 18), (245, 245, 245), (110, 115, 125), (70, 74, 84), (61, 220, 132), (255, 205, 40), (230, 60, 60)
T = json.load(open(REC + "/timings.json")); L = T["lines"]; TOTAL = T["total"]
X0, TEXTW = 120, 1300                      # text column (the picture sits top-right)

def wrap(words, font, width):
    rows, row, x = [], [], 0
    for w in words:
        wd = font.getlength(w + " ")
        if row and x + wd > width: rows.append(row); row, x = [], 0
        row.append(w); x += wd
    if row: rows.append(row)
    return rows

def frame(t):
    im = Image.new("RGB", (W, H), BG); d = ImageDraw.Draw(im)
    d.text((X0, 40), f"{int(t // 60)}:{t % 60:04.1f}", font=clock, fill=WHITE)
    d.text((X0 + 220, 50), "MBAPPÉ CHOP · READ ALONG", font=head, fill=GREY)
    d.rectangle([X0, 120, X0 + TEXTW, 128], fill=(40, 44, 52)); d.rectangle([X0, 120, X0 + int(TEXTW * t / TOTAL), 128], fill=GREEN)
    # which line: the one being said, else the next one coming
    cur = next((i for i, r in enumerate(L) if r["start"] - 0.05 <= t <= r["start"] + r["dur"] + 0.15), None)
    nxt = next((i for i, r in enumerate(L) if r["start"] > t), None)
    show = cur if cur is not None else nxt
    if show is None: return im
    r = L[show]; y = 330
    d.text((X0, 230), f"{r['key'][1:]} · {r['chapter']}", font=head, fill=GREEN if r["chapter"] != "???" else YEL)
    if r["key"] in CAMERA:
        tw = head.getlength("ON CAMERA") + 36; d.rounded_rectangle([X0 + TEXTW - tw, 222, X0 + TEXTW, 276], 10, fill=RED)
        d.text((X0 + TEXTW - tw + 18, 228), "ON CAMERA", font=head, fill=WHITE)
    if cur is None:                          # waiting: countdown to the next line
        left = r["start"] - t; prev_end = max([q["start"] + q["dur"] for q in L if q["start"] < r["start"]] or [0])
        span = max(0.4, r["start"] - prev_end); k = max(0.0, min(1.0, left / span))
        d.rectangle([X0, 300, X0 + int(TEXTW * k), 312], fill=YEL)
        if left < 3:
            lx = X0 + head.getlength(f"{r['key'][1:]} · {r['chapter']}") + 40
            d.text((lx, 230), f"{left:.0f}" if left >= 1 else "GO", font=head, fill=YEL)
    words = [w for w, a, b in r["words"]]; times = [(r["start"] + a, r["start"] + b) for w, a, b in r["words"]]
    hi = max([i for i, (a, b) in enumerate(times) if a - 0.04 <= t] or [-1]) if cur is not None else -1
    idx = 0
    for row in wrap(words, big, TEXTW):
        x = X0
        for w in row:
            a, b = times[idx]
            col = GREEN if idx == hi else (GREY if idx < hi else WHITE)
            if col == GREEN:
                wd = big.getlength(w); d.rounded_rectangle([x - 8, y + 4, x + wd + 8, y + 84], 10, fill=(20, 70, 45))
            d.text((x, y), w, font=big, fill=col); x += big.getlength(w + " "); idx += 1
        y += 92
    if show + 1 < len(L):                    # the line after, dim
        n = L[show + 1]; y += 50
        d.text((X0, y), f"NEXT · {n['key'][1:]}" + ("  · ON CAMERA" if n["key"] in CAMERA else ""), font=head, fill=DIM); y += 54
        for row in wrap(n["text"].split(), small, TEXTW)[:3]:
            d.text((X0, y), " ".join(row), font=small, fill=DIM); y += 52
    return im

def main():
    n = int(TOTAL * FPS) + 1
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                          "-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-pix_fmt", "yuv420p", TMP], stdin=subprocess.PIPE)
    for f in range(n): p.stdin.write(frame(f / FPS).tobytes())
    p.stdin.close(); p.wait()
    # the picture, small, top right (silent: he records over it)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", TMP, "-i", PIC, "-filter_complex",
                    "[1:v]scale=440:-2[p];[0:v][p]overlay=W-w-40:40", "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
                    "-pix_fmt", "yuv420p", "-t", f"{TOTAL:.2f}", OUT], check=True)
    os.remove(TMP); print(OUT)

if __name__ == "__main__":
    if "--still" in sys.argv: frame(float(sys.argv[-1])).save("/tmp/claude-0/-home-user/85a6ee5b-2dbc-5959-9ee1-2336d970dacf/scratchpad/tp.jpg")
    else: main()
