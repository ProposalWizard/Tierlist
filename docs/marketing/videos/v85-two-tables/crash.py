"""v3: the tables pull back, slam together at HIT, the words fly apart and the Man Utd row is knocked down over the Championship.
  python3 crash.py <song.wav> <out.mp4>      python3 crash.py still <sec> [<sec> ...]"""
import sys, subprocess, cv2, numpy as np
import build as B
from PIL import Image, ImageDraw, ImageFont
W, H, FPS, R, PX = B.W, B.H, B.FPS, B.R, B.PX
HIT, NF, MEET = 12.55, 421, 976; rg = np.random.default_rng(5); WORDS = 'The real Doomsday'
def ease(t):
    if t < 11.9: return t / 13.133
    a = 11.9 / 13.133
    if t < 12.3: x = (t - 11.9) / .4; return a - .05 * x * x * (3 - 2 * x)
    return min(1, a - .05 + (1.05 - a) * ((t - 12.3) / .25) ** 2)
S = {}
def rgba(im): return np.dstack([im, np.full(im.shape[:2], 255, np.uint8)])
def init():
    B.setup(WORDS, (.64, 0, 632)); pl, ch = B.G['pl'], B.G['ch']; n = pl.shape[0]
    S['plrows'] = [rgba(pl[8 + 96 * k:8 + 96 * (k + 1)]) for k in (17, 18, 19)]; S['chrows'] = [rgba(ch[8 + 89 * k:8 + 89 * (k + 1)]) for k in (0, 1, 2)]
    u = S['plrows'][2]; u[..., :3] = np.clip(u[..., :3].astype(int) + 16, 0, 255); cv2.rectangle(u, (0, 0), (u.shape[1] - 1, u.shape[0] - 1), (60, 48, 225, 255), 4)   # the row that falls: lighter, red edge
    p = pl.copy(); p[8 + 96 * 17:] = 0; c = ch.copy(); c[:8 + 89 * 3] = 0; S['pl2'], S['ch2'] = p, c
    f = ImageFont.truetype(B.I % 'SemiBold', 80); x = W / 2 - f.getlength(WORDS) / 2; S['let'] = []
    for i, l in enumerate(WORDS):
        w = f.getlength(l)
        if l != ' ':
            im = Image.new('RGBA', (110, 130)); ImageDraw.Draw(im).text((55, 65), l, font=f, fill='white', anchor='mm'); cx = W / 2 - f.getlength(WORDS) / 2 + f.getlength(WORDS[:i]) + w / 2
            S['let'].append((np.array(im), cx, 956, (cx - 540) * rg.uniform(1.5, 2.6) + rg.uniform(-120, 120), rg.uniform(-1500, -500), rg.uniform(-500, 500)))
    S['deb'] = []
    for _ in range(90):
        r = rg.uniform(5, 24); a = np.sort(rg.uniform(0, 6.28, rg.integers(3, 6))); g = int(rg.uniform(30, 95)); col = (g, g, g + 6) if rg.random() < .7 else [(60, 48, 225), (128, 214, 43), (235, 52, 108)][rg.integers(3)]
        S['deb'].append((np.stack([np.cos(a), np.sin(a)], 1) * r, rg.uniform(60, 1020), rg.uniform(-900, 900), rg.uniform(-1500, 700), rg.uniform(-9, 9), col))
    S['crk'] = []
    for k in range(13):                                             # cracks running out of the seam
        x, y, d = 80 + k * 77 + rg.uniform(-20, 20), MEET, (-1) ** k; pts = [(x, y)]
        for _ in range(rg.integers(4, 8)): x += rg.uniform(-26, 26); y += d * rg.uniform(12, 40); pts.append((x, y))
        S['crk'].append(np.array(pts, np.float32))
def put(fr, im, cx, cy, ang, s=1.):
    h, w = im.shape[:2]; M = cv2.getRotationMatrix2D((w / 2, h / 2), ang, s); M[:, 2] += (cx - w / 2, cy - h / 2)
    pm = im.astype(np.float32); pm[..., :3] *= pm[..., 3:] / 255.; z = cv2.warpAffine(pm, M, (W, H), flags=cv2.INTER_LINEAR); return fr * (1 - z[..., 3:] / 255.) + z[..., :3]
def man(fr, i):
    s, dx, dy = B.G['man']; q = cv2.imread(R + f"key/{min(i, B.G['nk'] - 1):04d}.png", -1).astype(np.float32); q[..., :3] *= q[..., 3:] / 255.
    z = B.shift(q, dy, (W - q.shape[1] * s) / 2 + dx, s); return fr * (1 - z[..., 3:] / 255.) + z[..., :3]
def frame(i):
    t = i / FPS; pl = B.G['pl']
    if t < HIT:
        u = ease(t); fr = np.maximum(B.shift(pl, 313 + (MEET - 313) * u - pl.shape[0], PX), B.shift(B.G['ch'], 1703 + (MEET - 1703) * u, PX)).astype(np.float32); fr = man(fr, i)
        fr *= (1 - B.G['sh'] * .55); fr = fr * (1 - B.G['ta']) + 255 * B.G['ta']; return fr.clip(0, 255).astype(np.uint8).tobytes()
    s = t - HIT; bo = 46 * np.exp(-4.5 * s) * abs(np.sin(10 * s)); top = MEET - bo - pl.shape[0]; bot = MEET + bo; k = 1 - np.exp(-9 * s)
    fr = np.maximum(B.shift(S['pl2'], top, PX), B.shift(S['ch2'], bot, PX)).astype(np.float32); cx = PX + 492
    for r, an, dx, dy, n in ((S['plrows'][0], 1.1, 8, -5, 17), (S['plrows'][1], -2.6, -20, 6, 18)): fr = put(fr, r, cx + dx * k, top + 8 + 96 * n + 48 + dy * k, an * k)
    for j, (an, dx, dy) in ((2, (.8, 6, 5)), (1, (-1.7, -14, 9)), (0, (3.0, 18, 4))): fr = put(fr, S['chrows'][j], cx + dx * k, bot + 8 + 89 * j + 44 + dy * k, an * k)
    c = np.zeros((H, W), np.uint8); g = min(1, s / .12)
    for p in S['crk']: m = max(2, int(np.ceil(len(p) * g))); cv2.polylines(c, [np.int32(p[:m] * 8)], False, 255, 2, cv2.LINE_AA, 3)
    fr = fr * (1 - .6 * c[..., None] / 255.) + np.float32([235, 235, 235]) * (.6 * c[..., None] / 255.)
    fr = man(fr, i)
    cv = fr.clip(0, 255).astype(np.uint8).copy()
    for sh, x, vx, vy, w, col in S['deb']:
        a = w * s; P = sh @ np.array([[np.cos(a), np.sin(a)], [-np.sin(a), np.cos(a)]]) + (x + vx * s, MEET + vy * s + 1300 * s * s); cv2.fillPoly(cv, [np.int32(P * 8)], col, cv2.LINE_AA, 3)
    fr = cv.astype(np.float32)
    for im, x, y, vx, vy, w in S['let']: fr = put(fr, im, x + vx * s, y + vy * s + 1500 * s * s, w * s, 1 + .5 * s)
    fr = put(fr, S['plrows'][2], cx - 30 * s, top + 8 + 96 * 19 + 48 - 330 * s + 860 * s * s, -15 * min(1, s / .55) + 9 * max(0, s - .55), 1 + .05 * k)   # Man Utd goes down
    a = 30 * np.exp(-4.2 * s); fr = cv2.warpAffine(fr, cv2.getRotationMatrix2D((540, 960), .9 * np.exp(-4 * s) * np.sin(41 * s), 1 + .035 * np.exp(-5 * s)) + np.float32([[0, 0, a * np.sin(57 * s)], [0, 0, a * np.cos(71 * s)]]), (W, H))
    fl = .8 * max(0, 1 - s / .1); return (fr * (1 - fl) + 255 * fl).clip(0, 255).astype(np.uint8).tobytes()
def sound(song, out):
    """the slam: a heavy thud, the panels cracking, bits falling. Made here, from noise and sine waves."""
    import soundfile as sf; from scipy.signal import butter, sosfilt
    x, sr = sf.read(song); x = x.mean(1) if x.ndim > 1 else x; n = int(NF / FPS * sr); x = np.pad(x, (0, max(0, n - len(x))))[:n]; h = int(HIT * sr); m = n - h; t = np.arange(m) / sr; r = np.random.default_rng(3)
    bp = lambda y, a, b: sosfilt(butter(2, [a, b], 'band', fs=sr, output='sos'), y)
    thud = np.sin(2 * np.pi * (42 * t + 70 * .05 * (1 - np.exp(-t / .05)))) * np.exp(-t / .26) * 1.0
    body = bp(r.standard_normal(m), 90, 700) * np.exp(-t / .11) * 1.7; crack = bp(r.standard_normal(m), 1200, 6500) * np.exp(-t / .035) * 1.3; e = thud + body + crack
    for d in np.sort(r.exponential(.3, 34)) + .05:
        k = int(d * sr)
        if k < m - 200: q = t[:m - k]; f = r.uniform(500, 2600); e[k:] += (np.sin(2 * np.pi * f * q) * .35 + bp(r.standard_normal(m - k), 700, 5000) * .5) * np.exp(-q / r.uniform(.008, .03)) * r.uniform(.1, .4) * np.exp(-d / .7)
    e = np.tanh(1.3 * e) * .85; x[h:] = x[h:] * np.exp(-t / .12) * .5 + e; x[-int(.12 * sr):] *= np.linspace(1, 0, int(.12 * sr)); sf.write(out, np.clip(x, -.89, .89), sr)
if __name__ == '__main__':
    init()
    if sys.argv[1] == 'still':
        fs = [np.frombuffer(frame(round(float(x) * FPS)), np.uint8).reshape(H, W, 3) for x in sys.argv[2:]]; cv2.imwrite(R + 'f/crash.png', cv2.resize(np.hstack(fs), None, fx=.36, fy=.36, interpolation=cv2.INTER_AREA)); sys.exit()
    from multiprocessing import Pool
    a = R + 'crash.wav'; sound(sys.argv[1], a)
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', a, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-crf', '16', '-preset', 'veryfast',
        '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-t', f'{NF / FPS:.3f}', '-movflags', '+faststart', sys.argv[2]], stdin=subprocess.PIPE)
    with Pool(4) as pool:
        for b in pool.imap(frame, range(NF), chunksize=4): p.stdin.write(b)
    p.stdin.close(); p.wait()
