"""Harry's facecam: check it, sync it, pull the frames the edit needs, match the colour, cut him out.

  probe()        refuses a portrait video with a plain message; notes how to crop a wider one to 16:9
  prepare()      ONE take (the camera's own sound is the voice: the default) or a separate audio file synced to the camera
                 by cross-correlating the two sounds. Writes _voice44k.wav (mono 44.1 kHz) and the lag.
  Cam.frame(t)   the camera picture at SOURCE second t, 1920x1080, gentle auto levels (not a grade)
  Cam.cutout(t)  the same picture with the background removed (rembg u2net_human_seg, ~1 s a frame on this CPU; cached)

Frames and masks are cached in .recordings/v31long/cam (never in the repo)."""
import json, math, os, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H, FPS = 1920, 1080, 30

def _run(cmd): return subprocess.run(cmd, check=True, capture_output=True, text=True).stdout

def probe(path):
    js = json.loads(_run(["ffprobe", "-v", "error", "-print_format", "json", "-show_streams", "-show_format", path]))
    v = next((s for s in js["streams"] if s["codec_type"] == "video"), None)
    if v is None: raise SystemExit(f"{path}: no picture in this file. Send the video file itself, not just the sound.")
    w, h = int(v["width"]), int(v["height"]); rot = 0
    for sd in v.get("side_data_list", []) or []:
        if "rotation" in sd: rot = int(float(sd["rotation"]))
    rot = int(v.get("tags", {}).get("rotate", rot)) % 360
    if rot in (90, 270): w, h = h, w
    if h > w:
        raise SystemExit("This video is PORTRAIT (phone held upright). The YouTube video is landscape, so it can't be used.\n"
                         "Please film again with the phone turned on its side (landscape), and send that file.")
    has_audio = any(s["codec_type"] == "audio" for s in js["streams"])
    return dict(w=w, h=h, dur=float(js["format"]["duration"]), audio=has_audio,
                fps=eval(v.get("avg_frame_rate", "30/1")) if v.get("avg_frame_rate", "0/0") != "0/0" else 30.0)

def crop_filter(w, h):
    """ffmpeg filter: centre-crop to 16:9 (wider or narrower), then 1920x1080."""
    if w / h > 16 / 9 + 0.01: cw, ch = int(h * 16 / 9) // 2 * 2, h
    elif w / h < 16 / 9 - 0.01: cw, ch = w, int(w * 9 / 16) // 2 * 2
    else: cw, ch = w, h
    return f"crop={cw}:{ch}:{(w - cw) // 2}:{(h - ch) // 2},scale={W}:{H}:flags=lanczos,setsar=1"

def _wav(src, out, sr):
    _run(["ffmpeg", "-v", "error", "-y", "-i", src, "-vn", "-ac", "1", "-ar", str(sr), "-c:a", "pcm_s16le", out]); return out

def xcorr_lag(cam_wav, ext_wav, sr=8000):
    """Seconds to ADD to a time in the separate audio to get the same moment in the camera (cross-correlation of the
    two sounds, whitened so loud bits don't win)."""
    import soundfile as sf
    from scipy.signal import fftconvolve
    a, _ = sf.read(cam_wav, dtype="float32"); b, _ = sf.read(ext_wav, dtype="float32")
    def prep(x):
        x = x - x.mean(); env = np.sqrt(np.convolve(x * x, np.ones(400) / 400, "same")) + 1e-3; return x / env
    a, b = prep(a), prep(b)
    c = fftconvolve(a, b[::-1], mode="full"); k = int(np.argmax(c)) - (len(b) - 1)
    peak = c.max() / (np.sort(c)[-2000:-1000].mean() + 1e-9)
    print(f"   sync: separate audio starts {k / sr:+.3f} s into the camera clip (peak {peak:.1f}x the next best)")
    if peak < 1.5: print("!! sync is unsure: check the first CAM moment by eye (lips v voice)")
    return k / sr

def prepare(cam_path, audio_path, work):
    """-> dict(voice=<wav for whisper and the final mix>, lag=<camera second = voice second + lag>, info)."""
    os.makedirs(work, exist_ok=True); info = probe(cam_path)
    print(f"   camera: {info['w']}x{info['h']}, {info['dur']:.1f} s, {info['fps']:.2f} fps" + ("" if abs(info["w"] / info["h"] - 16 / 9) < 0.01 else " -> centre-cropped to 16:9"))
    if info["fps"] < 23: print("!! camera is under 24 fps; it will look choppy")
    if audio_path is None:
        if not info["audio"]: raise SystemExit("The camera file has no sound. Send the sound file too and add --audio <file>.")
        return dict(voice=_wav(cam_path, f"{work}/_voice44k.wav", 44100), lag=0.0, info=info)
    lag = xcorr_lag(_wav(cam_path, f"{work}/cam8k.wav", 8000), _wav(audio_path, f"{work}/ext8k.wav", 8000))
    return dict(voice=_wav(audio_path, f"{work}/_voice44k.wav", 44100), lag=lag, info=info)

GRADE = ("eq=brightness=0.04:contrast=1.08:saturation=1.08:gamma=1.12,"
         "colorbalance=rs=-0.04:bs=0.05:rm=-0.03:bm=0.03,unsharp=5:5:0.6")   # Harry's bedroom footage, 7 Dec 2026 (seen)

# The desk mic, bottom right of Harry's frame (measured off long_1134 at 338.5 s and 474 s, in 1920x1080 frame space).
MIC_POLY = [(1330, 900), (1370, 790), (1440, 735), (1570, 750), (1720, 830), (1920, 990), (1920, 1080), (1330, 1080)]
_MIC = {}
def MIC_MASK(size):
    if size not in _MIC:
        sx, sy = size[0] / 1920, size[1] / 1080; m = Image.new("L", size, 0)
        ImageDraw.Draw(m).polygon([(x * sx, y * sy) for x, y in MIC_POLY], fill=255); _MIC[size] = m.filter(ImageFilter.GaussianBlur(3))
    return _MIC[size]

class Cam:
    def __init__(s, cam_path, info, work, lag=0.0, grade=None):
        s.path, s.info, s.lag = cam_path, info, lag
        st = os.stat(cam_path); sig = f"{os.path.basename(cam_path)}_{st.st_size}_{int(st.st_mtime)}".replace(" ", "_")
        s.dir = f"{work}/cam_{sig}"; os.makedirs(s.dir, exist_ok=True)            # one cache per camera file
        s.filt = (grade + "," if grade else "") + crop_filter(info["w"], info["h"]); s._lut = None; s._seg = None
        s.graded = bool(grade)                     # a grade replaces the auto levels
    def _idx(s, t): return max(0, min(int(round((t + s.lag) * FPS)), int(s.info["dur"] * FPS) - 1))
    def extract(s, ranges):
        """Pull every camera frame inside the given SOURCE (voice) ranges, once, as JPEGs named by frame number."""
        for a, b in ranges:
            i0, i1 = s._idx(a - 0.2), s._idx(b + 0.2)
            if all(os.path.exists(f"{s.dir}/f{i:06d}.jpg") for i in range(i0, i1 + 1, 7)): continue
            tmp = f"{s.dir}/tmp_{i0}"; os.makedirs(tmp, exist_ok=True)
            _run(["ffmpeg", "-v", "error", "-y", "-ss", f"{i0 / FPS:.3f}", "-i", s.path, "-t", f"{(i1 - i0 + 1) / FPS:.3f}",
                  "-vf", f"fps={FPS},{s.filt}", "-q:v", "3", f"{tmp}/%06d.jpg"])
            for n in sorted(os.listdir(tmp)):
                os.replace(f"{tmp}/{n}", f"{s.dir}/f{i0 + int(n[:6]) - 1:06d}.jpg")
            os.rmdir(tmp)
    def _raw(s, i):
        p = f"{s.dir}/f{i:06d}.jpg"
        if not os.path.exists(p):   # a frame outside what was extracted: the nearest one we have
            have = sorted(int(n[1:7]) for n in os.listdir(s.dir) if n.startswith("f") and n.endswith(".jpg"))
            if not have: raise RuntimeError("no camera frames extracted")
            i = min(have, key=lambda k: abs(k - i)); p = f"{s.dir}/f{i:06d}.jpg"
        return Image.open(p).convert("RGB"), i
    def lut(s):
        """Gentle auto levels: per channel, stretch the 0.5th..99.5th percentile 50 % of the way to 4..250, and pull
        the colour cast 30 % towards grey. Measured once over ~24 frames spread over the clip."""
        if s._lut is None and s.graded:
            s._lut = np.stack([np.arange(256, dtype=np.uint8)] * 3, 1)
        if s._lut is None:
            names = sorted(n for n in os.listdir(s.dir) if n.endswith(".jpg"))
            pick = [np.array(Image.open(f"{s.dir}/{n}").convert("RGB").resize((320, 180))) for n in names[:: max(1, len(names) // 24)]]
            a = np.concatenate([p.reshape(-1, 3) for p in pick]).astype(np.float32)
            lo, hi = np.percentile(a, 0.5, axis=0), np.percentile(a, 99.5, axis=0); mean = a.mean(0); g = mean.mean()
            x = np.arange(256, dtype=np.float32); L = []
            for c in range(3):
                st = (x - lo[c]) / max(20, hi[c] - lo[c]) * 246 + 4; y = x + (st - x) * 0.5
                y = y * (1 + ((g / max(1, mean[c])) - 1) * 0.3); L.append(np.clip(y, 0, 255).astype(np.uint8))
            s._lut = np.stack(L, 1)
            print(f"   levels: low {lo.round(0)}, high {hi.round(0)}, mean {mean.round(0)} -> gentle stretch")
        return s._lut
    def frame(s, t):
        im, _ = s._raw(s._idx(t)); a = np.array(im); L = s.lut()
        for c in range(3): a[..., c] = L[a[..., c], c]
        return Image.fromarray(a)
    def _mask(s, i):
        p = f"{s.dir}/m{i:06d}.png"
        if not os.path.exists(p):
            if s._seg is None:
                from rembg import new_session; s._seg = new_session("u2net_human_seg")
            from rembg import remove
            im, j = s._raw(i)
            m = remove(im.resize((1280, 720)), session=s._seg, only_mask=True).resize((W, H), Image.BILINEAR); m.save(p)
        return np.array(Image.open(p)).astype(np.float32)
    def cutout(s, t):
        """RGBA 1920x1080: him, background gone. The mask is averaged with its neighbours (no flicker) and feathered."""
        i = s._idx(t)                                    # v2: 5-frame average (weights 1 2 3 2 1), so the edge stops boiling
        m = sum(wt * s._mask(max(0, i + k)) for k, wt in zip(range(-2, 3), (1, 2, 3, 2, 1))) / 9.0
        m = Image.fromarray(np.clip((m - 60) * 1.6, 0, 255).astype(np.uint8))
        m.paste(0, (0, 0), MIC_MASK(m.size)); m = m.filter(ImageFilter.GaussianBlur(1.2))   # the mic is never part of him
        L = s.frame(t).convert("RGBA"); L.putalpha(m); return L
    def masks_for(s, ranges, procs=4):
        """Make every mask the cut-out moments need, before rendering (rembg is the slow part)."""
        idx = sorted({i for a, b in ranges for i in range(max(0, s._idx(a) - 2), s._idx(b) + 3)})
        todo = [i for i in idx if not os.path.exists(f"{s.dir}/m{i:06d}.png")]
        print(f"   cut-outs: {len(todo)} masks to make (about 1 s each, {procs} at once)", flush=True)
        from multiprocessing import Pool
        with Pool(procs) as pool:
            for n, _ in enumerate(pool.imap_unordered(s._mask_quiet, todo, chunksize=4)):
                if n % 100 == 99: print(f"     {n + 1}/{len(todo)}", flush=True)
    def _mask_quiet(s, i):
        s._mask(i); return i
