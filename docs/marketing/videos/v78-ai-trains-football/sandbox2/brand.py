"""Branding on the finished film: the logo in the bottom right corner all the way through, "Follow for more" beside it three times, and both on the end card.
python3 brand.py film.mp4 out.mp4 end_card_start [--stills t t t]      four parts at once, about two minutes"""
import subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
R = Path(__file__).resolve().parents[5]; sys.path.insert(0, str(R / 'docs/marketing/statics')); import kit2
F, OUT, END = sys.argv[1], Path(sys.argv[2]), float(sys.argv[3]); W = Path('/dev/shm/b'); W.mkdir(exist_ok=True); FOLLOW = [(133.2, 137.4), (302.5, 306.5), (463., 467.4)]; FONT = str(R / '.recordings/fonts/Poppins-ExtraBold.ttf')
def logo(w):
    im = Image.new('RGBA', (1080, 160)); kit2.brand_big(im); im = im.crop(im.getbbox()); return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
def pill(size):
    f = ImageFont.truetype(FONT, size); t = 'Follow for more'; b = f.getbbox(t); p = size * 6 // 10; im = Image.new('RGBA', (b[2] - b[0] + 2 * p, b[3] - b[1] + 2 * p)); d = ImageDraw.Draw(im); d.rounded_rectangle([0, 0, im.width - 1, im.height - 1], size // 3, fill=(255, 216, 77, 255)); d.text((p - b[0], p - b[1]), t, font=f, fill=(13, 20, 30, 255)); return im
c = logo(286); c.putalpha(c.getchannel('A').point(lambda v: int(v * .88))); c.save(W / 'corner.png'); p = pill(34); p.save(W / 'pill.png'); a, b = logo(430), pill(40); e = Image.new('RGBA', (max(a.width, b.width + 17), a.height + 24 + b.height)); e.alpha_composite(a); e.alpha_composite(b, (17, a.height + 20)); e.save(W / 'end.png')
CX, CY = 1920 - 30 - c.width, 1080 - 34 - c.height; PX, PY = 1920 - 40 - p.width, CY - 16 - p.height
def graph(s):          # s: where this part starts in the film
    T = f'(t+{s:.4f})'; x = '+'.join(f"between({T},{a},{b})*(1-min(1,({T}-{a})/.3)*min(1,({b}-{T})/.3))" for a, b in FOLLOW); on = '+'.join(f'between({T},{a},{b})' for a, b in FOLLOW)
    return f"[0:v][1:v]overlay={CX}:{CY}:enable='lt({T},{END})'[a];[a][2:v]overlay=x='{PX}+({1920 - PX})*({x})':y={PY}:eval=frame:enable='{on}'[b];[b][3:v]overlay=36:70:enable='gte({T},{END})',format=yuv420p[v]"
I = sum((['-i', str(W / n)] for n in ('corner.png', 'pill.png', 'end.png')), [])
if '--stills' in sys.argv:
    for t in map(float, sys.argv[sys.argv.index('--stills') + 1:]): subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-ss', str(t), '-i', F, *I, '-filter_complex', graph(t), '-map', '[v]', '-frames:v', '1', str(W / f'st_{t:06.1f}.jpg')], check=True)
    sys.exit()
N = int(subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=nb_frames', '-of', 'csv=p=0', F], capture_output=True, text=True).stdout.strip().strip(',')); cut = [N * i // 4 for i in range(5)]; J = []
for i in range(4): s = cut[i] / 30; J.append(subprocess.Popen(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-ss', f'{max(0, s - .005):.4f}', '-i', F, *I, '-filter_complex', graph(s), '-map', '[v]', '-frames:v', str(cut[i + 1] - cut[i]), '-r', '30', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-threads', '1', '-video_track_timescale', '15360', str(W / f'part{i}.mp4')]))
assert not any(j.wait() for j in J); (W / 'list.txt').write_text(''.join(f"file '{W}/part{i}.mp4'\n" for i in range(4)))
subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(W / 'list.txt'), '-i', F, '-map', '0:v', '-map', '1:a', '-c', 'copy', '-movflags', '+faststart', str(OUT)], check=True); n = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=nb_frames', '-of', 'csv=p=0', str(OUT)], capture_output=True, text=True).stdout.strip(); print('frames', N, n)
