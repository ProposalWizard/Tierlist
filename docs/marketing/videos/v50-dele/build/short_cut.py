"""The 9:16 short cut straight from the long Dele final (Harry's own voice only).

  python3 short_cut.py [long.mp4] [out.mp4]

Pieces of the long video (times in the long final), each re-framed for 1080x1920:
  'g' = graphics: the 16:9 frame zoomed 1.2x, centred on y=854 (inside the 268..1440 safe zone), over a blurred copy.
  'c' = Harry full screen: a full-height crop on his face.
Then a 'Full video on the channel' end card. Cut times come from the long final's word times (render_v4 --times)."""
import os, sys, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
REC = os.path.abspath(os.path.join(HERE, '../../../../../.recordings')); D = f'{REC}/v50-dele'
LONG = sys.argv[1] if len(sys.argv) > 1 else f'{D}/v50-dele-v4.mp4'
OUT = sys.argv[2] if len(sys.argv) > 2 else f'{D}/v50-dele-short-cut-v1.mp4'
FB = f'{REC}/fonts/Poppins-ExtraBold.ttf'
W, H, CY = 1080, 1920, 854
FACE_X = 980                                   # Harry's face centre in the 1920-wide long frame

# (start, end, mode) in the long final's time
PIECES = [
    (0.00, 9.20, 'g'),                          # Palace 3D hook, prints, rewind, "?" intro
    (9.20, 16.10, 'c'),                         # "... could have gone up against anyone in world football today."
    (72.25, 83.40, 'g'),                        # "Around Christmas he scored eight in six" + 40 = Lampard, Gerrard, Beckham
    (128.80, 145.35, 'g'),                      # Bellingham 19 in 28 v Dele 18 in 37
    (145.35, 150.60, 'c'),                      # "... honestly, it's not a stretch."
]
END_DUR = 2.6

def vf(mode):
    if mode == 'c':
        cw, top = 540, 120                         # skip the long video's chapter bar (top 120 px)
        x = max(0, min(1920 - cw, FACE_X - cw // 2))
        return f'crop={cw}:{1080 - top}:{x}:{top},scale={W}:{H},setsar=1'
    return (f'split[a][b];[a]scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},boxblur=28:2,eq=brightness=-0.22[bg];'
            f'[b]scale=1296:-2,crop={W}:ih[fg];[bg][fg]overlay=0:{CY}-h/2,setsar=1')

def end_card(png):
    fr = f'{png}.src.jpg'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', '0.5', '-i', LONG, '-frames:v', '1', fr], check=True)
    bg = Image.open(fr).convert('RGB'); os.remove(fr)
    s = max(W / bg.width, H / bg.height); bg = bg.resize((int(bg.width * s) + 1, int(bg.height * s) + 1))
    bg = bg.crop(((bg.width - W) // 2, (bg.height - H) // 2, (bg.width - W) // 2 + W, (bg.height - H) // 2 + H))
    bg = bg.filter(ImageFilter.GaussianBlur(26)); bg = Image.blend(bg, Image.new('RGB', (W, H), (8, 14, 12)), 0.55)
    d = ImageDraw.Draw(bg); f1 = ImageFont.truetype(FB, 104); f2 = ImageFont.truetype(FB, 54)
    for k, line in enumerate(['FULL VIDEO', 'ON THE', 'CHANNEL']):
        d.text((W // 2, CY - 170 + k * 118), line, font=f1, fill=(255, 255, 255) if k != 2 else (52, 208, 88), anchor='mm',
               stroke_width=6, stroke_fill=(0, 0, 0))
    tw = d.textlength('KNOWITBALL', font=f2); y = CY + 250
    d.rounded_rectangle((W // 2 - tw / 2 - 34, y - 46, W // 2 + tw / 2 + 34, y + 46), 46, fill=(255, 255, 255))
    d.text((W // 2, y), 'KNOWITBALL', font=f2, fill=(10, 16, 14), anchor='mm')
    bg.save(png)

def main():
    tmp = OUT + '.pieces'; os.makedirs(tmp, exist_ok=True); lst = []
    enc = ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2']
    for k, (a, b, m) in enumerate(PIECES):
        f = f'{tmp}/{k:02d}.mp4'; d = b - a
        # sound: short fades only where a piece joins a different part of the long video
        fin = 0.0 if k and abs(PIECES[k - 1][1] - a) < 0.01 else 0.04
        fout = 0.0 if k + 1 < len(PIECES) and abs(PIECES[k + 1][0] - b) < 0.01 else 0.08
        af = ','.join(x for x in [f'afade=t=in:d={fin}' if fin else '', f'afade=t=out:st={d - fout:.3f}:d={fout}' if fout else ''] if x) or 'anull'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{a:.3f}', '-i', LONG, '-t', f'{d:.3f}', '-filter_complex', f'[0:v]{vf(m)}[v];[0:a]{af}[a]',
                        '-map', '[v]', '-map', '[a]'] + enc + [f], check=True); lst.append(f)
    png = f'{tmp}/end.png'; end_card(png); f = f'{tmp}/end.mp4'
    kick = f'{REC}/v31v7sfx/whoosh_hit.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-loop', '1', '-t', str(END_DUR), '-i', png, '-i', kick, '-filter_complex',
                    f"[0:v]scale={W}:{H},zoompan=z='1+0.02*on/{int(END_DUR * 30)}':d=1:s={W}x{H}:fps=30,setsar=1[v];"
                    f"[1:a]volume=0.5,apad,atrim=0:{END_DUR}[a]", '-map', '[v]', '-map', '[a]'] + enc + [f], check=True); lst.append(f)
    open(f'{tmp}/list.txt', 'w').write(''.join(f"file '{x}'\n" for x in lst))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', f'{tmp}/list.txt', '-af', 'loudnorm=I=-14:TP=-1.5',
                    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', OUT], check=True)
    import shutil; shutil.rmtree(tmp); print('done', OUT)

if __name__ == '__main__':
    main()
