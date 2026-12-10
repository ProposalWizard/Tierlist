# v47 comp: shots -> 1080x1920, framed-photo shot, one-word captions, fade, ducked music, -14 LUFS.
# python3 comp.py [--photo-xy X,Y] [--out name.mp4]
import json, subprocess, sys, os, re, numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageOps, ImageFilter

WORK = '/home/user/Tierlist/.recordings/v47-match-never-ends/'
OUT = WORK + 'v47 - The match never ends - v2 - 9x16.mp4'
FPS, W, H = 30, 1080, 1920
T = json.load(open(WORK + 'timed.json')); DUR = T['dur']; NF = int(round(DUR * FPS))
SHOTS = json.load(open(WORK + 'shots.json'))
FONT = ImageFont.truetype('/home/user/Tierlist/.recordings/fonts/Anton-Regular.ttf', 132)
CAP_Y = 1300; FADE0 = DUR - 1.15
args = sys.argv[1:]
PXY = tuple(int(v) for v in args[args.index('--photo-xy') + 1].split(',')) if '--photo-xy' in args else (349, 326)
PCROP = (0, 40, 540, 400)

# ---------------------------------------------------------------- audio
def load(p, sr=48000):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '2', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()
SR = 48000
AU = json.load(open(WORK + 'audio.json')) if os.path.exists(WORK + 'audio.json') else {}
vo = load(AU.get('vo') or WORK + 'vo_timed.wav'); mu = load(AU.get('music') or WORK + 'music.mp3')
n = int(DUR * SR); vo = vo[:n] if len(vo) >= n else np.pad(vo, ((0, n - len(vo)), (0, 0)))
mu = mu[:n] if len(mu) >= n else np.pad(mu, ((0, n - len(mu)), (0, 0)))
# voice activity from word times (more reliable than level), with soft edges
# voice activity from the voice's own level (vo2 word ends run on through the pauses):
# speech = louder than -35 dBFS; pauses shorter than 0.3 s count as speech, so the music only rises between phrases
hop = SR // 100; mono = vo.mean(1)
env = np.sqrt(np.convolve(mono ** 2, np.ones(hop) / hop, 'same')[::hop]); db = 20 * np.log10(env + 1e-9)
sp = db > -35.0; i = 0
while i < len(sp):
    if not sp[i]:
        j = i
        while j < len(sp) and not sp[j]: j += 1
        if j - i < 30 and i > 0 and j < len(sp): sp[i:j] = True
        i = j
    else: i += 1
sp_r = np.convolve(sp.astype(float), np.ones(12), 'full')[:len(sp)] > 0   # 0.12 s hold after speech
act = np.repeat(sp_r.astype(float), hop)[:n]; act = np.pad(act, (0, n - len(act)))
GAPS = [(round(a / 100, 2), round((b - a) / 100, 2)) for a, b in zip(*[np.flatnonzero(np.diff(np.r_[0, (~sp_r).astype(int), 0]) == v) for v in (1, -1)])]
print('music rises in', len(GAPS), 'pauses:', GAPS)
k = int(0.25 * SR); ker = np.hanning(k); ker /= ker.sum()
act = np.convolve(act, ker, mode='same')
def lufs(x):   # integrated loudness via ffmpeg ebur128
    r = subprocess.run(['ffmpeg', '-v', 'info', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'],
                       input=x.astype(np.float32).tobytes(), capture_output=True).stderr.decode()
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1])
LV, LM = lufs(vo), lufs(mu[:int(min(len(mu), (DUR - 3) * SR))])
UNDER, GAP = 23.5, 8.0                               # music sits 23.5 dB under the voice, +8 dB in the gaps
base = LV - UNDER - LM
print('voice %.1f LUFS, music %.1f LUFS -> music gain %.1f dB under voice, %.1f dB in gaps' % (LV, LM, base, base + GAP))
gain_db = base * act + (base + GAP) * (1 - act)      # ducked under voice, up in the gaps
t = np.arange(n) / SR
sw0 = T['lines'][-2]['s'] - 0.6                     # swell across the last two lines
sw = np.clip((t - sw0) / 2.5, 0, 1)
gain_db += sw * 4.0                                 # gentle lift across the last two lines
gain_db += -4.0 * np.clip(t / 1.2, 0, 1) * 0 - 30 * np.clip(1 - t / 0.6, 0, 1)  # soft fade-in
fade = np.clip((DUR - t) / 1.15, 0, 1); gain_db += 20 * np.log10(np.maximum(fade, 1e-3))
mus = mu * (10 ** (gain_db / 20))[:, None]
mix = vo * 1.0 + mus
tmp = WORK + 'mix_raw.wav'
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', tmp], input=mix.astype(np.float32).tobytes(), check=True)
st = subprocess.run(['ffmpeg', '-i', tmp, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
m = json.loads(st[st.rindex('{'):st.rindex('}') + 1])
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', tmp, '-af',
                'loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=%s:measured_TP=%s:measured_LRA=%s:measured_thresh=%s:offset=%s:linear=true,aresample=48000' %
                (m['input_i'], m['input_tp'], m['input_lra'], m['input_thresh'], m['target_offset']), '-c:a', 'pcm_s16le', WORK + 'mix.wav'], check=True)

if '--audio-only' in args: print('mix.wav written'); sys.exit(0)
# ---------------------------------------------------------------- captions
def clean(w):
    w = w.strip('.,?!"“”').lower()
    return w
caps = []
ws = T['words']
for i, w in enumerate(ws):
    s = w['s'] - 0.03
    e = ws[i + 1]['s'] - 0.03 if i + 1 < len(ws) else w['e'] + 0.5
    e = min(e, w['e'] + 0.45)
    caps.append((s, e, clean(w['w'])))
_cache = {}
def cap_img(word):
    if word in _cache: return _cache[word]
    size = 132
    while True:
        f = ImageFont.truetype('/home/user/Tierlist/.recordings/fonts/Anton-Regular.ttf', size)
        bb = f.getbbox(word, stroke_width=11)
        if bb[2] - bb[0] <= 900 or size < 70: break
        size -= 6
    im = Image.new('RGBA', (bb[2] - bb[0] + 40, bb[3] - bb[1] + 40), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.text((20 - bb[0], 20 - bb[1]), word, font=f, fill=(255, 222, 40, 255), stroke_width=11, stroke_fill=(24, 20, 30, 255))
    sh = im.copy().filter(ImageFilter.GaussianBlur(6)); sh = Image.eval(sh.split()[3], lambda a: a * 0.45)
    out = Image.new('RGBA', im.size, (0, 0, 0, 0)); out.paste((0, 0, 0, 255), (4, 8), sh); out.alpha_composite(im)
    _cache[word] = out; return out

# ---------------------------------------------------------------- photo shot
def photo_frames(nfr):
    src = Image.open(WORK + 'photo_src.png').convert('RGB').crop(PCROP)
    g = ImageOps.autocontrast(ImageOps.grayscale(src), cutoff=2); sep = ImageOps.colorize(g, (50, 34, 22), (246, 228, 196)).filter(ImageFilter.GaussianBlur(0.6))
    pw, ph = 700, int(700 * sep.height / sep.width)
    sep = sep.resize((pw, ph))
    d = ImageDraw.Draw(sep)
    x, y = (PXY[0] - PCROP[0]) * pw / src.width, (PXY[1] - PCROP[1]) * ph / src.height
    d.ellipse((x - 34, y - 44, x + 34, y + 44), outline=(205, 40, 40), width=6)
    card = Image.new('RGB', (pw + 60, ph + 60), (250, 246, 236)); card.paste(sep, (30, 30))
    frame = Image.new('RGB', (card.width + 60, card.height + 60), (120, 82, 50)); frame.paste(card, (30, 30))
    wall = Image.new('RGB', (W, H), (232, 214, 196)); dw = ImageDraw.Draw(wall)
    for k in range(0, W, 90): dw.rectangle((k, 0, k + 44, H), fill=(238, 222, 206))
    sh = Image.new('L', (frame.width + 60, frame.height + 60), 0); ImageDraw.Draw(sh).rectangle((30, 30, frame.width + 30, frame.height + 30), fill=120)
    sh = sh.filter(ImageFilter.GaussianBlur(14))
    fx, fy = (W - frame.width) // 2, 500
    wall.paste((60, 40, 30), (fx - 20, fy - 6), sh); wall.paste(frame, (fx, fy))
    out = []
    for i in range(nfr):
        z = 1.0 + 0.10 * i / max(1, nfr - 1)
        cx, cy = fx + 30 + 30 + x, fy + 60 + y
        cw, ch = W / z, H / z
        x0 = min(max(cx - cw / 2, 0), W - cw); y0 = min(max(cy - ch * 0.42, 0), H - ch)
        out.append(wall.crop((int(x0), int(y0), int(x0 + cw), int(y0 + ch))).resize((W, H), Image.LANCZOS))
    return out

# ---------------------------------------------------------------- video
enc = subprocess.Popen(['ffmpeg', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', '%dx%d' % (W, H), '-r', str(FPS), '-i', '-',
                        '-i', WORK + 'mix.wav', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p',
                        '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', OUT], stdin=subprocess.PIPE)
fi = 0
for (i, name, f0, f1) in SHOTS:
    nfr = f1 - f0 + 1
    if name == 's02_photo':
        frames = photo_frames(nfr)
    else:
        p = WORK + 'shots/%02d.mp4' % i
        raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-vf', 'scale=%d:%d:flags=lanczos,eq=contrast=1.06:saturation=1.22:gamma=0.97,unsharp=5:5:0.5' % (W, H),
                              '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], capture_output=True).stdout
        arr = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)
        idx = np.clip(np.arange(nfr), 0, len(arr) - 1)
        frames = [Image.fromarray(arr[j]) for j in idx]
    for im in frames:
        tt = fi / FPS
        im = im.convert('RGBA')
        for (s, e, wd) in caps:
            if s <= tt < e:
                c = cap_img(wd); pop = min(1.0, (tt - s) / 0.08)
                sc = 0.86 + 0.14 * pop
                cc = c.resize((int(c.width * sc), int(c.height * sc)), Image.BILINEAR) if sc < 1 else c
                im.alpha_composite(cc, (W // 2 - cc.width // 2, CAP_Y - cc.height // 2))
                break
        if tt >= FADE0:
            a = min(1.0, (tt - FADE0) / (DUR - FADE0 - 0.1))
            im = Image.blend(im, Image.new('RGBA', im.size, (0, 0, 0, 255)), a)
        enc.stdin.write(im.convert('RGB').tobytes()); fi += 1
        if fi >= NF: break
    if fi >= NF: break
while fi < NF:
    enc.stdin.write(bytes(W * H * 3)); fi += 1
enc.stdin.close(); enc.wait()
print('done', OUT, fi / FPS)
