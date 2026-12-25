"""Two tables closing in on a fan (13.17 s, 1080x1920, 30 fps). The Premier League table drops, the Championship table rises,
they meet on the last frame. Media lives in .recordings/runnerkao (never in git).
  python3 build.py tables            the two table pictures from the saved ESPN standings (eng.1.json / eng.2.json)
  python3 build.py key <clip.mp4>    green-screen clip -> cut-out frames (key/%04d.png)
  python3 build.py cut <song> <out>  the finished video"""
import json, os, subprocess, sys
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
cv2.setNumThreads(0)   # threads + the worker pool freeze each other
R = '/home/user/Tierlist/.recordings/runnerkao/'; W, H, FPS, N = 1080, 1920, 30, 395
I = '/usr/share/fonts/opentype/inter/Inter-%s.otf'
SHORT = {'Manchester City': 'Man City', 'Manchester United': 'Man Utd', 'Brighton & Hove Albion': 'Brighton', 'Leeds United': 'Leeds', 'Newcastle United': 'Newcastle',
 'Hull City': 'Hull', 'AFC Bournemouth': 'Bournemouth', 'Tottenham Hotspur': 'Tottenham', 'Nottingham Forest': 'Nottm Forest', 'Coventry City': 'Coventry', 'Ipswich Town': 'Ipswich',
 'Wolverhampton Wanderers': 'Wolves', 'West Bromwich Albion': 'West Brom', 'Stoke City': 'Stoke', 'West Ham United': 'West Ham', 'Norwich City': 'Norwich', 'Queens Park Rangers': 'QPR',
 'Bolton Wanderers': 'Bolton', 'Blackburn Rovers': 'Blackburn', 'Charlton Athletic': 'Charlton', 'Derby County': 'Derby', 'Preston North End': 'Preston'}
PX, PW = 48, 984
def rows(l):
    e = json.load(open(R + l + '.json'))['children'][0]['standings']['entries']; out = []
    for x in e:
        v = {s['name']: s['displayValue'] for s in x['stats']}; t = x['team']
        out.append((int(v['rank']), SHORT.get(t['displayName'], t['displayName']), t['id'], v['gamesPlayed'], v['pointDifferential'].replace('+', ''), v['points']))
    return sorted(out)
def panel(l, rh, bar):
    rs = rows(l); im = Image.new('RGB', (PW, rh * len(rs) + 16), (22, 22, 24)); d = ImageDraw.Draw(im)
    fn, fb, fr = ImageFont.truetype(I % 'Medium', 33), ImageFont.truetype(I % 'Bold', 35), ImageFont.truetype(I % 'Regular', 29)
    for i, (rk, nm, tid, gp, gd, pt) in enumerate(rs):
        y = 8 + i * rh; c = y + rh // 2; col = bar(rk)
        if i: d.line([(12, y), (PW - 12, y)], fill=(38, 38, 41), width=2)
        if col: d.rounded_rectangle([-10, y + 16, 9, y + rh - 16], 8, fill=col)
        d.text((44, c), str(rk), font=fr, fill=(165, 165, 170), anchor='mm')
        b = Image.open(R + f'badges/{tid}.png').convert('RGBA'); b = b.crop(b.getbbox()); b.thumbnail((58, 58), Image.LANCZOS)
        im.paste(b, (122 - b.width // 2, c - b.height // 2), b)
        d.text((174, c), nm, font=fn, fill=(246, 246, 248), anchor='lm')
        d.text((682, c), gp, font=fr, fill=(225, 225, 228), anchor='mm'); d.text((806, c), gd, font=fr, fill=(225, 225, 228), anchor='mm')
        d.text((924, c), pt, font=fb, fill=(255, 255, 255), anchor='mm')
    return im
def tables():
    panel('eng.1', 96, lambda r: (225, 48, 60) if r >= 18 else None).save(R + 'pl.png')
    panel('eng.2', 89, lambda r: (43, 214, 128) if r <= 2 else (108, 52, 235) if r <= 8 else None).save(R + 'ch.png')
def key(clip):
    os.makedirs(R + 'key', exist_ok=True); cap = cv2.VideoCapture(clip); fps = cap.get(5); n = 0; k = 0
    while True:
        ok, f = cap.read()
        if not ok: break
        t = n / fps; n += 1
        if k / FPS > t + 1e-6: continue
        g = f.astype(np.float32); b_, g_, r_ = g[..., 0], g[..., 1], g[..., 2]
        ex = g_ - np.maximum(b_, r_)                                  # how green
        bg = np.median(ex[:60]); a = 1 - np.clip((ex - .10 * bg) / (.55 * bg), 0, 1)
        a[a < .06] = 0; a = np.clip((a - .06) / .9, 0, 1)
        m = (a > .5).astype(np.uint8); c, lab, st, _ = cv2.connectedComponentsWithStats(m)
        if c > 1:
            big = (lab == 1 + np.argmax(st[1:, 4])).astype(np.uint8); a *= cv2.dilate(big, np.ones((15, 15)))
        a = cv2.GaussianBlur(cv2.erode(a, np.ones((2, 2))), (3, 3), 0)
        g[..., 1] = np.minimum(g_, np.maximum(b_, r_) + 2)              # take the green light off the edges
        o = np.dstack([g, a * 255]).clip(0, 255).astype(np.uint8)
        while k / FPS <= t + 1e-6: cv2.imwrite(R + f'key/{k:04d}.png', o, [1, 1]); k += 1
    print('frames', k, 'fps', fps)
def shift(im, y, x=0, s=1.):
    return cv2.warpAffine(im, np.float32([[s, 0, x], [0, s, y]]), (W, H), flags=cv2.INTER_AREA if s < 1 else cv2.INTER_LINEAR)
G = {}
def setup(words, man):
    tx = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(tx); f = ImageFont.truetype(I % 'SemiBold', 80)
    sh = Image.new('L', (W, H)); ImageDraw.Draw(sh).text((W // 2, 958), words, font=f, fill=150, anchor='mm'); sh = cv2.GaussianBlur(np.array(sh), (0, 0), 7) / 255.
    d.text((W // 2, 956), words, font=f, fill='white', anchor='mm')
    G.update(pl=cv2.imread(R + 'pl.png'), ch=cv2.imread(R + 'ch.png'), nk=len(os.listdir(R + 'key')), sh=sh[..., None].astype(np.float32), ta=(np.array(tx)[..., 3:] / 255.).astype(np.float32), man=man)
def frame(i):
    u = i / (N - 1); meet = 976; pl = G['pl']; s, dx, dy = G['man']
    fr = np.maximum(shift(pl, 313 + (meet - 313) * u - pl.shape[0], PX), shift(G['ch'], 1703 + (meet - 1703) * u, PX)).astype(np.float32)
    q = cv2.imread(R + f"key/{min(i, G['nk'] - 1):04d}.png", -1); pm = q.astype(np.float32); pm[..., :3] *= pm[..., 3:] / 255.
    z = shift(pm, dy, (W - q.shape[1] * s) / 2 + dx, s); fr = fr * (1 - z[..., 3:] / 255.) + z[..., :3]
    fr *= (1 - G['sh'] * .55); fr = fr * (1 - G['ta']) + 255 * G['ta']
    return fr.clip(0, 255).astype(np.uint8).tobytes()
def cut(song, out, words='The real Doomsday', man=(.64, 0, 632)):   # man: size, move x, move y - the words sit on his chest
    from multiprocessing import Pool
    setup(words, man)
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', song, '-map', '0:v', '-map', '1:a',
        '-c:v', 'libx264', '-crf', '16', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k', '-t', f'{N / FPS:.3f}', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    with Pool(4) as pool:
        for b in pool.imap(frame, range(N), chunksize=4): p.stdin.write(b)
    p.stdin.close(); p.wait()
if __name__ == '__main__':
    c = sys.argv[1]
    if c == 'tables': tables()
    elif c == 'key': key(sys.argv[2])
    else: cut(*sys.argv[2:4])
