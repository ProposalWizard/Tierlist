"""Contact sheet: python3 sheet.py A B STEP out.jpg [video.mp4]  (frames from build or from a finished video)."""
import sys, subprocess, io
from PIL import Image, ImageDraw
a, b, st, out = float(sys.argv[1]), float(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
vid = sys.argv[5] if len(sys.argv) > 5 else None
ts = []; t = a
while t < b: ts.append(t); t += st
cols = 5; tw, th = 384, 216
sh = Image.new('RGB', (cols * tw, ((len(ts) + cols - 1) // cols) * (th + 22)), 'white')
if not vid: import build
for i, t in enumerate(ts):
    if vid:
        png = subprocess.run(['ffmpeg', '-loglevel', 'error', '-ss', str(t), '-i', vid, '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'png', '-'], capture_output=True).stdout
        im = Image.open(io.BytesIO(png)).convert('RGB')
    else:
        im = build.final_frame(t)
    x, y = (i % cols) * tw, (i // cols) * (th + 22)
    sh.paste(im.resize((tw, th)), (x, y)); ImageDraw.Draw(sh).text((x + 4, y + th + 4), f'{int(t // 60)}:{t % 60:04.1f}', fill='black')
sh.save(out, quality=82)
