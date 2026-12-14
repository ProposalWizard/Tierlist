"""1 fps contact sheet of a finished video, for reading every frame by eye.
  python3 sheet.py video.mp4 out_prefix   -> out_prefix.jpg (the whole video) + out_prefix-pNN.jpg (40 frames a page, bigger)"""
import sys, subprocess, tempfile, os, glob
from PIL import Image, ImageDraw
vid, pre = sys.argv[1], sys.argv[2]
tmp = tempfile.mkdtemp()
subprocess.run(['ffmpeg', '-v', 'error', '-i', vid, '-vf', 'fps=1,scale=384:216', '-q:v', '3', f'{tmp}/f%04d.jpg'], check=True)
fs = sorted(glob.glob(f'{tmp}/f*.jpg'))


def tile(files, start, cols, tw, th, out):
    rows = (len(files) + cols - 1) // cols
    sh = Image.new('RGB', (cols * tw, rows * (th + 20)), 'white'); d = ImageDraw.Draw(sh)
    for i, f in enumerate(files):
        t = start + i + 0.5   # fps=1 picks the frame near the middle of each second
        x, y = (i % cols) * tw, (i // cols) * (th + 20)
        sh.paste(Image.open(f).resize((tw, th)), (x, y)); d.text((x + 4, y + th + 3), f'{int(t // 60)}:{int(t % 60):02d}', fill='black')
    sh.save(out, quality=80)


tile(fs, 0, 12, 192, 108, pre + '.jpg')
for p in range(0, len(fs), 40):
    tile(fs[p:p + 40], p, 5, 384, 216, f'{pre}-p{p // 40:02d}.jpg')
print(len(fs), 'frames;', pre + '.jpg', 'and', (len(fs) + 39) // 40, 'pages')
for f in fs: os.remove(f)
os.rmdir(tmp)
