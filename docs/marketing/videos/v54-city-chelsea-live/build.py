"""Build the fast post-match video from what lands in .recordings/v54-live/ (Harry, 12 Dec 2026: "upload an analysis video
after 30 mins - 1 hour - pure speed").

  python3 build.py long  [--out file.mp4]     16:9, 1920x1080: facecam open -> score card -> moments -> player of the match -> end
  python3 build.py short [--out file.mp4]     9:16, 1080x1920: one moment (match.json "short_moment"), hook, replay, end
  python3 build.py long --plan                print the timeline only (fast check, nothing rendered)

Files it reads (any missing file is skipped or replaced by a plain card, so a half-ready build still renders):
  match.json                     score, moments list, player of the match, titles
  moments/<id>.json              each moment, in our 3D (play3d.py)
  .recordings/v54-live/
    open.*          Harry's full-time reaction (video with sound; phone or webcam, any size)
    vo_<id>.*       Harry's voice for that moment (audio or video; only the sound is used)
    still_<id>.jpg  a screenshot of the real moment (shown 2.6 s, credited)
    still_<id>_1.jpg, still_<id>_2.jpg ...  annotated stills (telestrate.py), shown in order, 2.5 s each with a quick
                    zoom-in; when they exist they replace still_<id>.jpg in the long video
  moments/<id>.json "analysis" (play3d.py): pause-and-analyse holds inside the 3D; their length is in the moment's time.
    end.*           Harry on the player of the match (video with sound, or audio)
    vo_short.*      the short's voice (optional; without it the short runs on music)
Captions come from the voice (faster-whisper, word times). Music: the game's own tracks (public/star/music, ours).
"""
import hashlib, glob, json, math, os, re, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(HERE + "/../../../..")
sys.path.insert(0, HERE); import play3d as P3
LIVE = os.environ.get("V54_LIVE", REPO + "/.recordings/v54-live"); FPS = 30
font = P3.font
WHITE, DARK, GREEN, YEL, MAG = (255, 255, 255), (14, 16, 24), (52, 208, 88), (255, 214, 60), (233, 0, 82)

def find(stem):
    """Harry's own file first; else the guide voice (guide_voice.py: Kokoro + a HARRY FACECAM card) in LIVE/guide/."""
    for d in (LIVE, LIVE + "/guide"):
        for ext in ("mp4", "mov", "m4a", "wav", "mp3", "webm", "aac", "MOV", "MP4"):
            p = f"{d}/{stem}.{ext}"
            if os.path.exists(p): return p
    return None

# ---------- cue words: line the 3D pauses up with whatever voice is in (guide or Harry's) ----------
def _norm(w):
    import unicodedata
    w = unicodedata.normalize("NFKD", w).encode("ascii", "ignore").decode().lower()
    return "".join(ch for ch in w if ch.isalnum())

def cue(words, phrase, end=True):
    """Seconds into the voice where `phrase` (a few plain words, no digits) starts (end=False) or ends. None if not heard."""
    if not words or not phrase: return None
    if "|" in phrase:   # alternatives, e.g. "sixty|68"
        for alt in phrase.split("|"):
            r = cue(words, alt, end) if alt.strip() else None
            if r is not None: return r
        return None
    toks = [_norm(x) for x in phrase.split() if _norm(x)]; ws = [_norm(w[2]) for w in words]; n = len(toks)
    import difflib
    def same(a, b): return a == b or (len(a) > 3 and difflib.SequenceMatcher(None, a, b).ratio() >= 0.7)
    for i in range(len(ws) - n + 1):
        if all(same(ws[i + j], toks[j]) for j in range(n)): return words[i + n - 1][1] if end else words[i][0]
    if "|" in phrase: pass
    print(f"  cue not heard: {phrase!r}"); return None

TAIL = 0.6   # seconds of picture after the voice ends (Frame.io 12 Dec: "cut this dead space"; was 2.5)

def time_holds(sp, words, voff, start):
    """moment "analysis" holds with "until": "<words>" stretch so the play restarts just after those words are said;
    a drawing with "at_word" appears as its words are said; "lead_until" freezes the first frame until its words.
    start = seconds into the section where the 3D begins. Returns (plan, lead frames)."""
    lead = []
    lc = cue(words, sp.get("lead_until"))
    holds = sorted(sp.get("analysis", []), key=lambda a: a["t"])   # all of them (long=True)
    if lc is not None and not (holds and holds[0]["t"] <= 0.05):
        nl = max(0, int((voff + lc + 0.2 - start) * FPS))   # before the play: a moving board, not a frozen frame (Frame.io 12 Dec)
        lead = [(0.0, sp.get("live_cam", "tv"), False, None, None, dict(board=True, lead=True, n=nl, age=j / FPS, draw=[], minute=sp.get("minute", "")))
                for j in range(nl)]
    for k, a in enumerate(holds):
        plan = P3.shots(sp, W_L, H_L, long=True)
        starts = [j for j, p in enumerate(plan) if len(p) > 5 and p[5] and p[5]["age"] == 0]
        if k >= len(starts): break
        S = start + (len(lead) + starts[k]) / FPS
        u = cue(words, a.get("until"))
        if u is not None: a["hold"] = round(max(a.get("min_hold", 2.0), voff + u + 0.5 - S), 2)
        for o in a.get("draw", []):
            c = cue(words, o.get("at_word"), end=False)
            if c is not None: o["at"] = round(max(0.15, min(a["hold"] - 0.6, voff + c - S)), 2)
    return P3.shots(sp, W_L, H_L, long=True), lead
W_L, H_L = 1920, 1080

def dur_of(p):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p], capture_output=True, text=True).stdout.strip() or 0)

def has_video(p):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries", "stream=codec_type", "-of", "csv=p=0", p], capture_output=True, text=True).stdout
    return "video" in r and not p.lower().endswith((".m4a", ".wav", ".mp3", ".aac"))

# ---------- voice: clean wav + word times ----------
def voice(p):
    """-> (wav path, duration, words[(start, end, word)]). Cached by file size + time."""
    st = os.stat(p); key = f"{LIVE}/cache/{os.path.basename(p)}_{st.st_size}_{int(st.st_mtime)}"
    os.makedirs(LIVE + "/cache", exist_ok=True)
    wav = key + ".wav"
    if not os.path.exists(wav):
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", p, "-vn", "-ac", "1", "-ar", "48000",
                        "-af", "highpass=f=80,acompressor=threshold=-22dB:ratio=2:attack=12:release=220:makeup=1,deesser=i=0.5", wav], check=True)
    wj = key + ".words.json"
    if not os.path.exists(wj):
        from faster_whisper import WhisperModel
        mdl = WhisperModel("small.en", device="cpu", compute_type="int8", cpu_threads=4)
        raw = subprocess.run(["ffmpeg", "-loglevel", "error", "-i", wav, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"], capture_output=True).stdout
        segs, _ = mdl.transcribe(np.frombuffer(raw, np.float32), word_timestamps=True, vad_filter=True, language="en")
        words = [(w.start, w.end, w.word.strip()) for s in segs for w in s.words]
        json.dump(fix_words(words), open(wj, "w"))
    return wav, dur_of(wav), [tuple(w) for w in fix_words(json.load(open(wj)))]

FIX = {"haaland": "Haaland", "holland": "Haaland", "harland": "Haaland", "palmer": "Palmer", "chelsea": "Chelsea", "city": "City",
       "etihad": "Etihad", "guardiola": "Guardiola", "pep": "Pep", "maresca": "Maresca", "foden": "Foden", "doku": "Doku",
       "rodri": "Rodri", "enzo": "Enzo", "caicedo": "Caicedo", "cucurella": "Cucurella", "colwill": "Colwill", "neto": "Neto",
       "colwell": "Colwill", "coldwell": "Colwill", "nito": "Neto", "rodgers": "Rogers", "donarama": "Donnarumma", "meerska's": "Maresca's",
       "meerska": "Maresca", "meirsk": "Maresca", "chavaria": "Chavarría", "ndairai": "Ndiaye", "indiye": "Ndiaye", "paelstra": "Palestra",
       "martinez": "Martínez", "harlan's": "Haaland's", "citi": "City", "endairai": "Ndiaye", "harlan": "Haaland", "estevao": "Estêvão", "guehi": "Guéhi", "lavia": "Lavia", "semenyo": "Semenyo", "alonso": "Alonso"}
PAIRS = {("dona", "rama"): "Donnarumma", ("dona", "roma"): "Donnarumma", ("donna", "romard"): "Donnarumma", ("don", "rimmer"): "Donnarumma",
         ("in", "jai"): "Ndiaye", ("and", "jai"): "and Ndiaye", ("three", "kick"): "free kick", ("deep", "free"): "deep free"}
# Harry's recording (12 Dec 2026): what Whisper hears for his names
FIX.update({"cholesterol": "Palestra", "marmer": "Palmer", "marmer's": "Palmer's", "docu": "Doku", "jai": "Ndiaye", "maresco": "Maresca", "mariska": "Maresca", "shavaria": "Chavarría",
            "estevall": "Estêvão", "gehi": "Guéhi", "chabi": "Xabi", "chavi": "Xabi", "alonzo": "Alonso", "cities": "City's",
            "harlan": "Haaland", "harlan's": "Haaland's", "donnaroma": "Donnarumma", "martinez": "Martínez", "rodgers": "Rogers"})
# caption check 12 Dec 2026 (caption-check.md): more of what Whisper hears for his names
FIX.update({"mareska": "Maresca", "esteval": "Estêvão", "estebal": "Estêvão", "palma": "Palmer", "tabby": "Xabi", "dokku": "Doku", "belestra": "Palestra",
            "ballestra": "Palestra", "pelestra": "Palestra", "aniston's": "Anderson's", "lavio": "Lavia", "chavarria": "Chavarría", "netto": "Neto",
            "injai": "Ndiaye", "harlem's": "Haaland's", "harlem": "Haaland", "citi's": "City's", "colwell": "Colwill"})
PAIRS.update({("don", "aruma"): "Donnarumma", ("dona", "romain"): "Donnarumma", ("some", "menial"): "Semenyo",
              ("68", "%"): "68%", ("2", "-1"): "2-1", ("3", "-2"): "3-2", ("3", "-3"): "3-3", ("two", "-two"): "2-2", ("2", "-2"): "2-2"})
def fix_words(ws):
    out = []; ws = list(ws); i = 0; merged = []
    while i < len(ws):   # two-word mishearings ("Dona Rama")
        a, b, w = ws[i]
        if i + 1 < len(ws) and (w.strip(".,!?").lower(), ws[i + 1][2].strip(".,!?").lower()) in PAIRS:
            nw = ws[i + 1][2]; merged.append((a, ws[i + 1][1], PAIRS[(w.strip(".,!?").lower(), nw.strip(".,!?").lower())] + nw[len(nw.rstrip(".,!?")):])); i += 2
        else: merged.append((a, b, w)); i += 1
    for a, b, w in merged:
        core = w.strip(".,!?").lower(); tail = w[len(w.rstrip(".,!?")):]
        if core in FIX: w = FIX[core] + tail
        out.append((a, b, w))
    return out

def time_left(p): return dur_of(p)

# ---------- captions (Tifo style: label boxes, spoken word green) ----------
def chunks(words, maxw=34, gap=0.4):
    """Caption chunks (caption-check.md fixes): no punctuation-only tokens, never over maxw characters, a break at any
    pause over `gap` s, a break after a comma once past ~20 characters, and no one-word orphan at a sentence end."""
    ws = [w for w in words if any(ch.isalnum() for ch in w[2])]
    out, cur = [], []
    L = lambda ch: len(" ".join(x[2] for x in ch))
    for k, w in enumerate(ws):
        if cur and (L(cur + [w]) > maxw or w[0] - cur[-1][1] > gap): out.append(cur); cur = []
        cur.append(w)
        if w[2].endswith((".", "?", "!")) or (w[2].endswith(",") and L(cur) >= 20): out.append(cur); cur = []
    if cur: out.append(cur)
    res = []
    for c in out:   # a lone word: join the chunk before it when close in time and it still fits on two short lines
        if len(c) == 1 and res and c[0][0] - res[-1][-1][1] <= gap and L(res[-1] + c) <= maxw + 12 and not res[-1][-1][2].endswith((".", "?", "!")):
            res[-1] = res[-1] + c
        else: res.append(c)
    return res

def draw_caption(im, words_abs, t, y, size):
    """House captions (knowitball-explainer s4, Frame.io e95443b1): Poppins ExtraBold, a dark label box per line, the spoken
    word on a green box, a small pop-in per chunk, max 2 lines, low and centred. `y` is the bottom of the block."""
    live = [c for c in words_abs if c[0][0] - 0.05 <= t <= c[-1][1] + 0.25]
    if not live: return
    c = live[-1]; pop = min(1.0, max(0.0, (t - (c[0][0] - 0.05)) / 0.12)); sz = int(size * (0.88 + 0.12 * F_ease(pop)))
    f = font("Poppins-ExtraBold", sz); d = ImageDraw.Draw(im); W = im.width
    txt = [w[2] for w in c]; widths = [d.textlength(x, font=f) for x in txt]; sp = d.textlength(" ", font=f)
    total = sum(widths) + sp * (len(widths) - 1); lim = min(W * 0.62, total / 2 + sp * 4) if total > W * 0.62 else W
    lines, cur, cw = [], [], 0
    for i, wd in enumerate(widths):
        if cur and cw + sp + wd > lim and len(lines) < 1: lines.append(cur); cur, cw = [], 0
        cur.append(i); cw += (sp if len(cur) > 1 else 0) + wd
    lines.append(cur)
    lh = sz + 26; y0 = y - lh * len(lines)
    for li, ln in enumerate(lines):
        lw = sum(widths[i] for i in ln) + sp * (len(ln) - 1); x = W / 2 - lw / 2; yy = y0 + li * lh
        d.rounded_rectangle([x - 20, yy - 8, x + lw + 20, yy + sz + 14], radius=10, fill=(16, 16, 20))
        for i in ln:
            end = min(c[i][1] + 0.08, c[i + 1][0] if i + 1 < len(c) else c[i][1] + 0.08)
            on = c[i][0] <= t <= end
            if on: d.rounded_rectangle([x - 8, yy - 2, x + widths[i] + 8, yy + sz + 8], radius=8, fill=GREEN)
            d.text((x, yy), txt[i], font=f, fill=DARK if on else WHITE); x += widths[i] + sp

# ---------- plain cards ----------
_bg_cache = {}
def bg(W, H, m):
    k = (W, H)
    if k not in _bg_cache:
        a = np.zeros((H, W, 3), np.float32); c1 = np.array(m["kits"]["home"]["shirt"], np.float32); c2 = np.array(m["kits"]["away"]["shirt"], np.float32)
        xs = np.linspace(0, 1, W)[None, :, None]; ys = np.linspace(0, 1, H)[:, None, None]
        base = np.array([22, 8, 40], np.float32)
        a = base + (c1 - base) * np.clip(0.55 - xs, 0, 1) * 0.9 * (1 - ys * 0.5) + (c2 - base) * np.clip(xs - 0.45, 0, 1) * 0.9 * (1 - ys * 0.5)
        _bg_cache[k] = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    return _bg_cache[k].copy()

def badge(name, size):
    sys.path.insert(0, REPO + "/docs/marketing/photo-posts")
    import pl_round as pr
    return pr.badge(name, size)

def badge_disc(im, name, cx, cy, r):
    ImageDraw.Draw(im).ellipse([cx - r, cy - r, cx + r, cy + r], fill=WHITE)
    b = badge(name, int(r * 1.5)); im.paste(b, (int(cx - b.width / 2), int(cy - b.height / 2)), b)

def pop(u, start, dur=0.35):
    x = max(0, min(1, (u - start) / dur)); return 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2 if x < 1 else 1

def card_title(m, t, W, H):
    im = bg(W, H, m); d = ImageDraw.Draw(im); land = W > H
    hs, as_ = m["score"]; s = pop(t, 0.0)
    cy = int(H * (0.38 if land else 0.34)); r = int((150 if land else 170) * s)
    if r > 4: badge_disc(im, m["home_badge"], W * (0.22 if land else 0.24), cy, r); badge_disc(im, m["away_badge"], W * (0.78 if land else 0.76), cy, r)
    d = ImageDraw.Draw(im); f = font("Anton-Regular", 230 if land else 210)
    if t > 0.15: d.text((W / 2, cy), f"{hs} – {as_}", font=f, fill=WHITE, anchor="mm")
    if t > 0.45:
        f2 = font("Poppins-ExtraBold", 74 if land else 66); txt = m.get("title_line", "THE 3 MOMENTS THAT DECIDED IT")
        for i, ln in enumerate(P3.wrap(txt, f2, W * 0.86)):
            w = d.textlength(ln, font=f2); y = int(H * (0.66 if land else 0.56)) + i * 96
            d.rectangle([W / 2 - w / 2 - 22, y - 10, W / 2 + w / 2 + 22, y + 86], fill=YEL); d.text((W / 2, y + 38), ln, font=f2, fill=DARK, anchor="mm")
    d.text((W / 2, H - 50), "FULL TIME  ·  PREMIER LEAGUE", font=font("Poppins-ExtraBold", 30), fill=(220, 220, 235), anchor="mm")
    return im

def card_moment(m, i, mo, t, W, H, n):
    im = bg(W, H, m); d = ImageDraw.Draw(im); land = W > H
    f = font("Anton-Regular", max(8, int((300 if land else 280) * pop(t, 0)))); d.text((W / 2, H * 0.40), f"{i + 1}", font=f, fill=YEL, anchor="mm")
    if t > 0.2:
        f2 = font("Poppins-ExtraBold", 80 if land else 76)
        for k, ln in enumerate(P3.wrap(mo.get("title", ""), f2, W * 0.86)):
            d.text((W / 2, H * 0.62 + k * 96), ln, font=f2, fill=WHITE, anchor="mm")
    if t > 0.35 and mo.get("minute"):
        side = mo.get("team", "home"); badge_disc(im, m["home_badge"] if side == "home" else m["away_badge"], W / 2 - 110, H * 0.80, 44)
        ImageDraw.Draw(im).text((W / 2 - 50, H * 0.80), mo["minute"], font=font("Anton-Regular", 76), fill=WHITE, anchor="lm")
    return im

def card_still(m, path, t, dur, W, H, quick=False):
    """quick = an annotated still in a sequence: a fast push-in that settles (ease-out), then a slow drift."""
    src = Image.open(path).convert("RGB"); x = t / max(dur, 0.1)
    z = (1.0 + 0.06 * (1 - (1 - min(1, t / 0.45)) ** 3) + 0.02 * x) if quick else 1.0 + 0.08 * x
    s = max(W / src.width, H / src.height) * z; im = src.resize((int(src.width * s), int(src.height * s)), Image.LANCZOS)
    x, y = (im.width - W) // 2, (im.height - H) // 2; im = im.crop((x, y, x + W, y + H)); d = ImageDraw.Draw(im)
    cr = m.get("credit", "")
    if cr:
        f = font("Poppins-ExtraBold", 24); w = d.textlength(cr, font=f)
        d.rounded_rectangle([W - w - 52, H - 62, W - 20, H - 20], radius=10, fill=(0, 0, 0)); d.text((W - 36, H - 41), cr, font=f, fill=WHITE, anchor="rm")
    return im

# 3 rows only (12 Dec breakdown: a long stats recap up front is what the 150-view 3D channel does)
STAT_ROWS = [("Possession", "POSSESSION", "%"), ("SHOTS", "SHOTS", ""), ("ON GOAL", "ON TARGET", "")]
def card_stats(m, t, W, H):
    """Both teams' numbers, a bar each, rows appearing one by one."""
    im = bg(W, H, m); d = ImageDraw.Draw(im); st = m["stats"]; hc = tuple(m["kits"]["home"]["tag"]); ac = tuple(m["kits"]["away"]["tag"])
    badge_disc(im, m["home_badge"], 200, 120, 62); badge_disc(im, m["away_badge"], W - 200, 120, 62); d = ImageDraw.Draw(im)
    d.text((W / 2, 120), "THE NUMBERS", font=font("Anton-Regular", 96), fill=WHITE, anchor="mm")
    rows = [r for r in STAT_ROWS if r[0] in st.get("home", {}) and r[0] in st.get("away", {})]
    y0, gap = 240, min(112, (H - 420) // max(1, len(rows)))
    for i, (key, lab, unit) in enumerate(rows):
        a = max(0, min(1, (t - 0.3 - i * 0.35) / 0.4))
        if a <= 0: continue
        hv, av = float(st["home"][key]), float(st["away"][key]); tot = (hv + av) or 1; y = y0 + i * gap
        fmt = (lambda v: f"{v:.0f}{unit}")
        d.text((W / 2, y), lab, font=font("Poppins-ExtraBold", 34), fill=(220, 220, 235), anchor="mm")
        x0, x1, by = 300, W - 300, y + 40; mid = x0 + (x1 - x0) * hv / tot
        d.rounded_rectangle([x0, by, x1, by + 26], radius=13, fill=(0, 0, 0))
        d.rounded_rectangle([x0, by, x0 + (mid - x0) * a, by + 26], radius=13, fill=hc)
        d.rounded_rectangle([x1 - (x1 - mid) * a, by, x1, by + 26], radius=13, fill=ac)
        d.text((240, by + 13), fmt(hv), font=font("Anton-Regular", 64), fill=WHITE, anchor="rm")
        d.text((W - 240, by + 13), fmt(av), font=font("Anton-Regular", 64), fill=WHITE, anchor="lm")
    return im

def card_statseq(m, cards, t, W, H):
    """match.json "stat_cards": one stat per card, City left, Chelsea right, the winning number in yellow, a note under it."""
    j = max(i for i, c in enumerate(cards) if c["at"] <= t + 1e-6) if any(c["at"] <= t for c in cards) else 0
    c = cards[j]; u = t - c["at"]
    im = bg(W, H, m); d = ImageDraw.Draw(im)
    for k, (side, x) in enumerate((("home", W * 0.22), ("away", W * 0.78))):
        badge_disc(im, m[side + "_badge"], x, H * 0.30, 70)
    d = ImageDraw.Draw(im)
    d.text((W / 2, H * 0.15), "THE NUMBERS", font=font("Poppins-ExtraBold", 34), fill=(220, 220, 235), anchor="mm")
    d.text((W / 2, H * 0.30), c["label"], font=font("Anton-Regular", max(8, int(120 * pop(u, 0, 0.3)))), fill=WHITE, anchor="mm")
    for side, x in (("home", W * 0.22), ("away", W * 0.78)):
        win = c.get("win") == side; sz = max(8, int((300 if win else 240) * pop(u, 0.15, 0.35)))
        d.text((x, H * 0.60), str(c[side]), font=font("Anton-Regular", sz), fill=YEL if win else (235, 235, 240), anchor="mm")
    hv, av = float(c["home"]), float(c["away"]); tot = (hv + av) or 1; a = min(1.0, 0.4 + u / 0.4)   # never an empty bar
    x0, x1, by = 360, W - 360, H * 0.74; mid = x0 + (x1 - x0) * hv / tot
    d.rounded_rectangle([x0, by, x1, by + 26], radius=13, fill=(0, 0, 0))
    if a > 0:
        d.rounded_rectangle([x0, by, x0 + (mid - x0) * a, by + 26], radius=13, fill=tuple(m["kits"]["home"]["tag"]))
        d.rounded_rectangle([x1 - (x1 - mid) * a, by, x1, by + 26], radius=13, fill=tuple(m["kits"]["away"]["tag"]))
    if c.get("note") and u > 0.6:
        f = font("Poppins-ExtraBold", 56); w = d.textlength(c["note"], font=f)
        d.rectangle([W / 2 - w / 2 - 24, H * 0.80 - 10, W / 2 + w / 2 + 24, H * 0.80 + 74], fill=YEL); d.text((W / 2, H * 0.80 + 32), c["note"], font=f, fill=DARK, anchor="mm")
    for i in range(len(cards)):   # dots: which card of how many
        cx = W / 2 + (i - (len(cards) - 1) / 2) * 34; r = 9 if i == j else 6
        d.ellipse([cx - r, H * 0.93 - r, cx + r, H * 0.93 + r], fill=YEL if i == j else (120, 120, 135))
    if m.get("stat_cards_source"): d.text((W - 30, H - 24), m["stat_cards_source"], font=font("Poppins-ExtraBold", 22), fill=(200, 200, 215), anchor="rd")
    return im

def card_motm(m, t, W, H):
    im = bg(W, H, m); d = ImageDraw.Draw(im); mm = m["motm"]
    d.text((W / 2, H * 0.2), "PLAYER OF THE MATCH", font=font("Poppins-ExtraBold", 64), fill=YEL, anchor="mm")
    badge_disc(im, m["home_badge"] if mm.get("team", "home") == "home" else m["away_badge"], W / 2, H * 0.38, int(110 * pop(t, 0)) or 1)
    d = ImageDraw.Draw(im); d.text((W / 2, H * 0.58), mm.get("name", "").upper(), font=font("Anton-Regular", 160), fill=WHITE, anchor="mm")
    if t > 0.5:
        f = font("Poppins-ExtraBold", 60); txt = mm.get("line") or "RATE HIM OUT OF 10 IN THE COMMENTS"; w = d.textlength(txt, font=f)
        d.rectangle([W / 2 - w / 2 - 24, H * 0.74 - 10, W / 2 + w / 2 + 24, H * 0.74 + 76], fill=YEL); d.text((W / 2, H * 0.74 + 33), txt, font=f, fill=DARK, anchor="mm")
    return im

def card_end(m, t, W, H, short=False):
    im = Image.new("RGB", (W, H), (10, 12, 16)); d = ImageDraw.Draw(im)
    if short:
        lines = [("FULL BREAKDOWN", WHITE, 110), ("ON OUR YOUTUBE", YEL, 110)]
    else:
        lines = [("KNOWITBALL", WHITE, 120), ("SUBSCRIBE FOR THE NEXT ONE", YEL, 64)]
    y = H * 0.42
    for txt, col, sz in lines:
        d.text((W / 2, y), txt, font=font("Anton-Regular", sz) if sz > 100 else font("Poppins-ExtraBold", sz), fill=col, anchor="mm"); y += sz + 40
    return im

def chapter_bar(im, i, n, names, u, size=20):
    """Top bar: one block per chapter; the current one fills with time (u 0..1)."""
    W = im.width; d = ImageDraw.Draw(im); hh = size + 16; x0, x1, y = 40, W - 40, 20; gap = 12; bw = (x1 - x0 - gap * (n - 1)) / n
    f = font("Poppins-ExtraBold", size)
    for k in range(n):
        a = x0 + k * (bw + gap); d.rounded_rectangle([a, y, a + bw, y + hh], radius=10, fill=(0, 0, 0))
        fill = 1 if k < i else (u if k == i else 0)
        if fill > 0: d.rounded_rectangle([a, y, a + bw * fill, y + hh], radius=10, fill=YEL if k == i else (150, 150, 160))
        d.text((a + bw / 2, y + hh / 2), f"{k + 1}. {names[k]}", font=f, fill=WHITE, anchor="mm", stroke_width=4, stroke_fill=DARK)

# ---------- the timeline ----------
def extra_secs(m, where):
    """Big-night extras from match.json "extras": [{"at": "after_stats" | "before:<id>" | "after:<id>" | "before_motm",
    "kind": "timeline" | "bigstat" | "verdict", "vo": "<file stem>", ...}]. Each runs as long as its voice (min 5 s)."""
    out = []
    for e in m.get("extras", []):
        if e.get("at") != where: continue
        wav = words = None; vd = 0; vo = find(e["vo"]) if e.get("vo") else None
        if vo: wav, vd, words = voice(vo)
        if e.get("split") and words:   # the Doku split's beats on his words (cue_* keys), not fixed seconds
            sp = dict(e["split"])
            for k_ in ("off", "on", "photo", "halves"):
                if sp.get(f"cue_{k_}"):
                    c = cue(words, sp[f"cue_{k_}"], end=False)
                    if c is not None: sp[f"{k_}_at"] = round(c - 0.05, 2)
            e = dict(e, split=sp)
        out.append(dict(kind="x_" + e["kind"], x=e, dur=max(e.get("min", 5.0), vd + 0.8), wav=wav, words=words, voff=0.4))
    return out

def card_timeline(m, x, t, W, H):
    """The score over 90 minutes: goals (and red cards) on a line, the running score above each. From match.json "events"."""
    im = bg(W, H, m); d = ImageDraw.Draw(im); evs = sorted(m.get("events", []), key=lambda e: e["min"])
    d.text((W / 2, 120), x.get("title", "HOW IT HAPPENED"), font=font("Anton-Regular", 96), fill=WHITE, anchor="mm")
    x0, x1, y = 140, W - 140, H * 0.56; end = max([95] + [e["min"] + 3 for e in evs])
    d.rounded_rectangle([x0, y - 6, x1, y + 6], radius=6, fill=(255, 255, 255))
    for mn in (0, 45, 90):
        px = x0 + (x1 - x0) * mn / end; d.line([px, y - 22, px, y + 22], fill=WHITE, width=4)
        d.text((px, y + 50), "KO" if mn == 0 else ("HT" if mn == 45 else "90'"), font=font("Poppins-ExtraBold", 30), fill=(220, 220, 235), anchor="mm")
    hs = as_ = 0; shown = (t - 0.4) / 0.55
    for i, e in enumerate(evs):
        if i >= shown: break
        px = x0 + (x1 - x0) * e["min"] / end; up = e.get("team", "home") == "home"; col = tuple(m["kits"][e.get("team", "home")]["tag"])
        if e.get("kind", "goal") == "goal":
            hs, as_ = (hs + 1, as_) if up else (hs, as_ + 1)
            yy = y - 150 if up else y + 150; d.line([px, y, px, yy], fill=col, width=5)
            d.ellipse([px - 44, yy - 44, px + 44, yy + 44], fill=col, outline=WHITE, width=4)
            d.text((px, yy), f"{hs}-{as_}", font=font("Anton-Regular", 40), fill=WHITE, anchor="mm")
            d.text((px, yy + (-70 if up else 70)), f"{e['min']}' {e.get('who', '').upper()}", font=font("Poppins-ExtraBold", 28), fill=WHITE, anchor="mm")
        else:   # red card
            d.rectangle([px - 14, y - 22, px + 14, y + 22], fill=(220, 30, 40), outline=WHITE, width=3)   # on the line, label on the free side
            d.text((px, y + (62 if up else -62)), f"{e['min']}' {e.get('who', '').upper()}", font=font("Poppins-ExtraBold", 24), fill=(255, 120, 120), anchor="mm")
    badge_disc(im, m["home_badge"], 80, y - 150, 44); badge_disc(im, m["away_badge"], 80, y + 150, 44)
    return im

def card_bigstat(m, x, t, W, H):
    """One huge number + one line (a record, a streak, a first)."""
    im = bg(W, H, m); d = ImageDraw.Draw(im)
    if x.get("kicker"): d.text((W / 2, H * 0.2), x["kicker"].upper(), font=font("Poppins-ExtraBold", 56), fill=YEL, anchor="mm")
    d.text((W / 2, H * 0.47), str(x.get("big", "")), font=font("Anton-Regular", max(8, int(360 * pop(t, 0.1)))), fill=WHITE, anchor="mm")
    if t > 0.5:
        f = font("Poppins-ExtraBold", 60)
        for i, ln in enumerate(P3.wrap(x.get("line", ""), f, W * 0.8)): d.text((W / 2, H * 0.74 + i * 78), ln, font=f, fill=WHITE, anchor="mm")
    if x.get("source"): d.text((W - 30, H - 30), x["source"], font=font("Poppins-ExtraBold", 22), fill=(200, 200, 215), anchor="rd")
    return im

def card_halves(m, x, t, W, H):
    """One player's number, first half v second half (match.json extras kind "halves": title, a_label, a, b_label, b, source)."""
    im = bg(W, H, m); d = ImageDraw.Draw(im)
    d.text((W / 2, H * 0.16), x.get("title", ""), font=font("Anton-Regular", 110), fill=WHITE, anchor="mm")
    top = max(1.0, float(x.get("a", 0)), float(x.get("b", 0)))
    for k, (lab, v) in enumerate(((x.get("a_label", "FIRST HALF"), x.get("a", 0)), (x.get("b_label", "SECOND HALF"), x.get("b", 0)))):
        a = max(0, min(1, (t - 0.4 - k * 0.9) / 0.5))
        if a <= 0: continue
        cx = W / 2 + (-330 if k == 0 else 330); base = H * 0.72; hmax = H * 0.26; h = max(8, hmax * float(v) / top * F_ease(a))
        col = (90, 90, 105) if float(v) == 0 else tuple(m["kits"][x.get("team", "home")]["shirt"])
        d.rounded_rectangle([cx - 120, base - h, cx + 120, base], radius=16, fill=col)
        d.text((cx, base - h - 90), str(v), font=font("Anton-Regular", max(8, int(170 * pop(t, 0.4 + k * 0.9)))), fill=WHITE if k == 0 else YEL, anchor="mm")
        d.text((cx, base + 46), lab, font=font("Poppins-ExtraBold", 44), fill=WHITE, anchor="mm")
    if x.get("source"): d.text((W - 30, H - 30), x["source"], font=font("Poppins-ExtraBold", 22), fill=(200, 200, 215), anchor="rd")
    return im

def F_ease(u): return u * u * (3 - 2 * u)

def card_sub(m, sp, t, W, H):
    """A substitution board: a question, then OFF (red) and ON (green) rows popping in on their words (voice time)."""
    im = bg(W, H, m); d = ImageDraw.Draw(im)
    d.text((W / 2, H * 0.2), sp.get("title", "WHAT CHANGED?"), font=font("Anton-Regular", 110), fill=WHITE, anchor="mm")
    for k, (lab, name, at, col) in enumerate((("OFF", sp["off"], sp["off_at"], (220, 40, 50)), ("ON", sp["on"], sp["on_at"], GREEN))):
        a = max(0.0, min(1.0, (t - at) / 0.35))
        if a <= 0: continue
        y = H * (0.45 + 0.2 * k); x0 = W / 2 - 420 - (1 - F_ease(a)) * 200
        d.rounded_rectangle([x0, y - 70, x0 + 230, y + 70], radius=18, fill=col)
        d.text((x0 + 115, y), lab, font=font("Anton-Regular", 80), fill=WHITE, anchor="mm")
        d.text((x0 + 280, y), name, font=font("Anton-Regular", 110), fill=WHITE, anchor="lm")
    return im

def card_verdict(m, x, t, W, H):
    """A big decision (red card, penalty, VAR): what happened, then RIGHT CALL? with a comment prompt."""
    im = bg(W, H, m); d = ImageDraw.Draw(im)
    d.text((W / 2, H * 0.16), x.get("title", "THE DECISION"), font=font("Anton-Regular", 110), fill=WHITE, anchor="mm")
    f = font("Poppins-ExtraBold", 54)
    for i, ln in enumerate(P3.wrap(x.get("what", ""), f, W * 0.8)): d.text((W / 2, H * 0.36 + i * 72), ln, font=f, fill=WHITE, anchor="mm")
    if x.get("law") and t > 0.8:
        f2 = font("Poppins-ExtraBold", 36)
        for i, ln in enumerate(P3.wrap(x["law"], f2, W * 0.76)): d.text((W / 2, H * 0.55 + i * 48), ln, font=f2, fill=(220, 220, 235), anchor="mm")
    if t > 1.4:
        for k, (lab, col) in enumerate((("RIGHT CALL", GREEN), ("WRONG CALL", (220, 40, 50)))):
            cx = W / 2 + (-240 if k == 0 else 240); d.rounded_rectangle([cx - 210, H * 0.74, cx + 210, H * 0.74 + 100], radius=22, fill=col)
            d.text((cx, H * 0.74 + 50), lab, font=font("Anton-Regular", 64), fill=WHITE, anchor="mm")
        d.text((W / 2, H * 0.90), "SAY WHICH IN THE COMMENTS", font=font("Poppins-ExtraBold", 36), fill=YEL, anchor="mm")
    return im

def stills_of(k):
    """still_<id>_1.jpg, still_<id>_2.jpg ... in number order (annotated broadcast stills from telestrate.py)."""
    import re
    fs = [(int(re.search(r"_(\d+)\.jpg$", f).group(1)), f) for f in glob.glob(f"{LIVE}/still_{k}_*.jpg") if re.search(rf"still_{re.escape(k)}_\d+\.jpg$", f)]
    return [f for _, f in sorted(fs)]

def plan_long(m, W=1920, H=1080):
    """-> list of sections: dict(kind, dur, voice(start offset), ...)."""
    secs = []
    cf = m.get("cold_freeze"); op = find("open")
    ck = None if cf else (m.get("cold_moment") or m.get("short_moment") or (m["moments"][0] if m["moments"] else None))
    if cf:   # 12 Dec (script-v6 s1): the thumbnail's frozen frame first, Harry's open heard over it, then his face
        csp = json.load(open(f"{HERE}/moments/{cf['id']}.json")); cd = cf.get("dur", 3.0)
        wav = words = None
        if op: wav, d, words = voice(op)
        secs.append(dict(kind="coldfreeze", spec=csp, id=cf["id"] + "_cold", cf=cf, hook=m.get("cold_hook", ""), dur=cd, wav=wav, words=words, voff=0))
        if op and m.get("open_graphics"):   # Frame.io 12 Dec: face only for his to-camera sentence, the read numbers as graphics
            fe = cue(words, cf.get("face_until", ""), end=True); fe = (fe + 0.15) if fe is not None else cd + 3.0   # Frame.io v6 0:09: +0.35 ran into the next take (old, glasses); a piece keeps only 0.22 s after its last word
            secs.append(dict(kind="face", src=op, skip=cd, dur=max(0.5, fe - cd)))
            beats = []
            for i, g in enumerate(m["open_graphics"]):
                c = cue(words, g.get("cue"), end=False); beats.append(dict(g, at=(c if c is not None else fe + 2.0 * i) - 0.1))
                for r in beats[-1].get("rows", []):   # a panel of rows: each row on its own word
                    c = cue(words, r.get("cue"), end=False); r["at"] = (c if c is not None else beats[-1]["at"]) - 0.1
            if beats: beats[0]["at"] = min(beats[0]["at"], fe + 0.1)
            secs.append(dict(kind="opengfx", skip=fe, dur=max(0.5, d + 0.3 - fe), beats=min_shot(beats, d + 0.3)))
        elif op:
            ov = []
            for i, o in enumerate(m.get("open_text", [])):
                c = cue(words, o.get("cue"), end=False); ov.append(dict(o, at=c if c is not None else cd + 0.6 + 1.2 * i))
            secs.append(dict(kind="face", src=op, skip=cd, dur=max(0.5, d + 0.1 - cd), overlay=ov, cd=cd))
        if not m.get("no_title"): secs.append(dict(kind="title", dur=m.get("title_dur", 2.0)))   # Frame.io 676: "improve it or remove"
    if ck:   # cold open (Harry, 12 Dec: "not sure the beginning is interesting enough"): 3D first, talking after
        csp = json.load(open(f"{HERE}/moments/{ck}.json")); live = [p for p in P3.shots(csp, W, H) if P3.is_live(p)]
        secs.append(dict(kind="cold", spec=csp, id=ck, plan=live, hook=m.get("cold_hook") or m.get("short_hook") or "", dur=len(live) / FPS))
    # Order from the 12 Dec breakdown (Football Made Simple, 218k): the question in the first seconds,
    # straight into the first idea, no recap. Title is a 1.6 s VS beat; the numbers come AFTER the first moment.
    if not cf:
        secs.append(dict(kind="title", dur=1.6))
        if op:
            wav, d, words = voice(op); secs.append(dict(kind="face", src=op, dur=d + 0.1, wav=wav, words=words))
    def stats_block():
        out = []
        if m.get("stats"):   # the numbers, from the live feed (python3 live.py --sync at full time)
            vs = find("vo_stats"); wav = words = None; vd = 0
            if vs: wav, vd, words = voice(vs)
            cards = []
            for j, c in enumerate(m.get("stat_cards", [])):   # one card per spoken line, switched on its cue words
                at = cue(words, c.get("cue"), end=False) if c.get("cue") else None
                cards.append(dict(c, at=(0.0 if j == 0 else (at + 0.4 - 0.15 if at is not None else None))))
            for j, c in enumerate(cards):   # a cue not heard: spread evenly between its neighbours
                if c["at"] is None: c["at"] = cards[j - 1]["at"] + 3.0
            beats = []
            for j, g in enumerate(m.get("stat_gfx", [])):   # Frame.io 12 Dec: "repetitive ... use the stats in different graphics"
                at = cue(words, g.get("cue"), end=False) if g.get("cue") else None
                beats.append(dict(g, at=(0.0 if j == 0 else (at + 0.4 - 0.15 if at is not None else beats[-1]["at"] + 3.0))))
            out.append(dict(kind="stats", dur=max(5.0, vd + 0.8), wav=wav, words=words, voff=0.4, cards=cards, beats=min_shot(beats)))
        return out + extra_secs(m, "after_stats")
    ids = m["moments"]; specs = [json.load(open(f"{HERE}/moments/{k}.json")) for k in ids]
    if not ids: secs += stats_block()
    for i, (k, sp) in enumerate(zip(ids, specs)):
        if (i == 1 and not m.get("stats_after")) or (i > 0 and ids[i - 1] == m.get("stats_after")): secs += stats_block()
        secs += extra_secs(m, f"before:{k}")
        fc = find(f"face_{k}")   # optional: Harry sets the moment up to camera first
        if fc:
            wav, d, words = voice(fc); secs.append(dict(kind="face", src=fc, dur=d + 0.1, wav=wav, words=words))
        vo = find(f"vo_{k}"); wav = words = None; vd = 0
        if vo: wav, vd, words = voice(vo)
        still = f"{LIVE}/still_{k}.jpg"; seq = stills_of(k)
        # no silent title card before a moment (Frame.io 12 Dec: "really bad graphic", "graphic with no voice - no fluff")
        parts = ([("card", 1.1, None)] if m.get("moment_cards") else []) + ([("tele", 2.5, q) for q in seq] if seq else ([("still", 2.6, still)] if os.path.exists(still) else []))
        if words: plan, lead = time_holds(sp, words, 0.35, sum(p[1] for p in parts)); plan = lead + plan
        else: plan = P3.shots(sp, W, H, long=True)
        if words:   # the voice is shorter than the pictures: cut the replay tail (keep the real-speed play and 2.5 s after the voice)
            last_live = max((j for j, p in enumerate(plan) if P3.is_live(p)), default=0)
            keep = max(last_live + int(0.6 * FPS), int((vd + 0.35 + TAIL - sum(p[1] for p in parts)) * FPS))
            if k in m.get("tight_tail", []): keep = int((vd + 0.35 + 0.5 - sum(p[1] for p in parts)) * FPS)   # Frame.io 9067: move on 0.5 s after the voice
            plan = plan[:max(1, keep)]
            camk = lambda p: (p[1] if isinstance(p[1], str) else str(p[1][:3]), bool(p[2]), bool(len(p) > 5 and p[5]))
            j0 = len(plan) - 1
            while j0 > 0 and camk(plan[j0 - 1]) == camk(plan[-1]): j0 -= 1
            if 0 < len(plan) - j0 < int(MIN_SHOT * FPS): plan = plan[:j0] + [plan[j0 - 1]] * (len(plan) - j0)   # hold the shot before
            plan = plan[:max(1, keep)]
        pd = len(plan) / FPS
        need = vd + 0.6 - sum(p[1] for p in parts) - pd   # voice longer than the pictures: slow the replay's top view down
        extra = []
        if need > 0:
            mo_d = sp["dur"]; n = int(need * FPS)
            arr = [(a["who"], a["t0"], a["t1"]) for a in sp.get("replay", {}).get("arrows", [])]
            r0 = sp.get("replay", {}).get("from", max(0, mo_d - 4)); r1 = sp.get("replay", {}).get("to", mo_d); seg = int((r1 - r0) / 0.5 * FPS)
            cams = ["goal", "tv", "behind", "top"]
            extra = [(r0 + (j % seg) * 0.5 / FPS, cams[(j // seg) % 4], True, arr, None) for j in range(n)]
        phs = []   # real news pictures over a line (match.json "photos": {id: [{cue, img, credit}]}, Frame.io 12 Dec)
        for j, ph in enumerate(m.get("photos", {}).get(k, []) if words else []):
            a_ = cue(words, ph["cue"], end=False)
            if a_ is not None: phs.append([round(a_ - 0.1, 3), None, ph["img"], ph.get("credit", ""), ph.get("dur")])
        for j in range(len(phs)):
            nx = phs[j + 1][0] if j + 1 < len(phs) else round(vd + 0.2, 3)
            phs[j][1] = min(nx, round(phs[j][0] + phs[j][4], 3)) if phs[j][4] else nx; phs[j].pop()
        for j in range(len(phs) - 1):   # a gap shorter than MIN_SHOT between two pictures: the first holds until the next
            if phs[j + 1][0] - phs[j][1] < MIN_SHOT: phs[j][1] = phs[j + 1][0]
        phs = [x for x in phs if x[1] - x[0] >= MIN_SHOT]
        fj = f"{LIVE}/vo_{k}.face.json"; fr = json.load(open(fj)) if (vo and os.path.exists(fj) and os.path.exists(f"{LIVE}/vo_{k}_v.mp4")) else []
        plan = P3.no_short_shots(plan + extra, int(MIN_SHOT * FPS)); extra = []
        if plan and P3.shot_key(plan[0]) != P3.shot_key(plan[min(len(plan) - 1, int(MIN_SHOT * FPS))]):   # an opening flash
            k0 = P3.shot_key(plan[0]); j = next((q for q, p_ in enumerate(plan) if P3.shot_key(p_) != k0), 0)
            if j < int(MIN_SHOT * FPS): plan = [plan[j]] * j + plan[j:]
        sd_ = sum(p[1] for p in parts) + (len(plan) + len(extra)) / FPS; vo_ = 0.35; fr2 = []
        for a_, b_ in fr:   # v5 cut sweep: no 3D flash shorter than MIN_SHOT between, before or after his face
            if fr2 and a_ - fr2[-1][1] < MIN_SHOT: fr2[-1][1] = b_
            else: fr2.append([a_, b_])
        if fr2 and fr2[0][0] + vo_ < MIN_SHOT: fr2[0][0] = -vo_
        if fr2 and sd_ - (fr2[-1][1] + vo_) < MIN_SHOT: fr2[-1][1] = sd_
        fr = fr2
        # v7 cut sweep (2:52): after his face or a still, what is left of the 3D shot underneath can be under MIN_SHOT.
        # Then the next shot starts straight away (its first frame held for those few frames).
        acc_ = sum(p[1] for p in parts); full = plan + extra
        for b_ in [b for _, b in fr] + [x[1] for x in phs]:
            i0 = int(round((b_ + vo_ - acc_) * FPS))
            if not 0 <= i0 < len(full) - 1: continue
            k0 = P3.shot_key(full[i0]); j = next((q for q in range(i0, len(full)) if P3.shot_key(full[q]) != k0), len(full))
            covered = any(a2 <= (q_ + 0.5) / FPS + acc_ - vo_ <= b2 for a2, b2 in fr for q_ in range(i0 + 1, j)) if fr else False
            if j < len(full) and j - i0 < int(MIN_SHOT * FPS) and not covered: full[i0:j] = [full[j]] * (j - i0)
        plan, extra = full, []
        secs.append(dict(kind="moment", i=i, id=k, spec=sp, parts=parts, still=still, plan=plan + extra, wav=wav, words=words,
                         photos=phs, face_ranges=fr, face_src=f"{LIVE}/vo_{k}_v.mp4" if fr else None,
                         dur=sum(p[1] for p in parts) + (len(plan) + len(extra)) / FPS, voff=0.35))
        secs += extra_secs(m, f"after:{k}")
    if len(ids) == 1: secs += stats_block()
    secs += extra_secs(m, "before_motm")
    end = find("end")
    if end:
        wav, d, words = voice(end)
        if has_video(end): secs.append(dict(kind="face", src=end, dur=d + 0.1, wav=wav, words=words, lower=None if m.get("end_lower") == "none" else m.get("end_lower") or f"PLAYER OF THE MATCH: {m['motm'].get('name','').upper()}", panels=m.get("end_panels")))
        else: secs.append(dict(kind="motm", dur=max(4.0, d + 0.4), wav=wav, words=words, voff=0.3))
    else: secs.append(dict(kind="motm", dur=4.0))
    oq = find("outro")   # optional: Harry's end question to camera (script-v6 s9)
    if oq:
        wav, d, words = voice(oq); secs.append(dict(kind="face", src=oq, dur=d + 0.1, wav=wav, words=words))
    secs.append(dict(kind="end", dur=3.0))
    t = 0
    for j, s in enumerate(secs):
        s["t0"] = t; t += s["dur"]
        # THE house transition (Frame.io 12 Dec, 3901): one quick push-in + a soft whoosh where the video changes
        # section (a new moment, graphics <-> facecam). Hard cuts inside a section. No musical stings, no cards.
        if j and s["kind"] != "end" and (s["kind"] != secs[j - 1]["kind"] or s["kind"] == "moment"): s["push"] = True
    return secs, specs

def plan_short(m, W=1080, H=1920):
    k = m.get("short_moment") or m["moments"][0]; sp = json.load(open(f"{HERE}/moments/{k}.json"))
    secs = []; vo = find("vo_short"); wav = words = None; vd = 0
    if vo: wav, vd, words = voice(vo)
    plan = P3.shots(dict(sp, replay=dict(sp.get("replay", {}), then_top=False)), W, H)
    live = [p for p in plan if P3.is_live(p)]; rep = [p for p in plan if p[2]]   # analysis holds stay in the long video
    hook = m.get("short_hook", "HOW DID THIS HAPPEN?")
    secs.append(dict(kind="sh3d", plan=live, hook=hook, dur=len(live) / FPS, wav=wav, words=words, voff=0.1))
    secs.append(dict(kind="sh3d", plan=rep, hook=None, dur=len(rep) / FPS))
    still = f"{LIVE}/still_{k}.jpg"
    if not os.path.exists(still) and stills_of(k): still = stills_of(k)[0]
    if os.path.exists(still): secs.insert(1, dict(kind="still", still=still, dur=1.6))
    secs.append(dict(kind="end", dur=2.4, short=True))
    total = sum(s["dur"] for s in secs)
    if vd + 0.5 > total: secs[-2]["plan"] = secs[-2]["plan"] + [secs[-2]["plan"][-1]] * int((vd + 0.5 - total) * FPS); secs[-2]["dur"] = len(secs[-2]["plan"]) / FPS
    t = 0
    for s in secs: s["t0"] = t; t += s["dur"]
    return secs, [sp]

# ---------- frames ----------
class Face:
    def __init__(s, W, H): s.W, s.H, s.p, s.src, s.idx = W, H, None, None, -1
    def get(s, src, idx):
        if src != s.src or idx != s.idx + 1:
            if s.p: s.p.kill()
            vf = f"scale={s.W}:{s.H}:force_original_aspect_ratio=increase,crop={s.W}:{s.H},fps={FPS}"
            s.p = subprocess.Popen(["ffmpeg", "-loglevel", "error", "-ss", f"{idx / FPS:.3f}", "-i", src, "-vf", vf, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
            s.src = src
        s.idx = idx; b = s.p.stdout.read(s.W * s.H * 3)
        if len(b) < s.W * s.H * 3:   # past the end of the clip: hold its last frame, never a black flash (v5 cut sweep)
            return s.last.copy() if getattr(s, "last", None) is not None and s.last.size == (s.W, s.H) else Image.new("RGB", (s.W, s.H), (10, 12, 16))
        s.last = Image.frombytes("RGB", (s.W, s.H), b); return s.last

def all_caps(secs):
    """Every caption chunk, in absolute time."""
    out = []
    for s in secs:
        if s.get("words"):
            off = s["t0"] + s.get("voff", 0); out += chunks([(a + off, b + off, w) for a, b, w in s["words"]])
    return out

def render_frame(secs, specs, caps, m, gi, W, H, face, moments, short=False):
    t = gi / FPS; s = next(x for x in secs if x["t0"] <= t < x["t0"] + x["dur"] + 1e-9) if t < secs[-1]["t0"] + secs[-1]["dur"] else secs[-1]
    u = t - s["t0"]; land = W > H; k = s["kind"]
    if k == "face":
        im = face.get(s["src"], int(round((u + s.get("skip", 0)) * FPS)))
        if s.get("overlay"): open_overlay(im, s, u)
        if s.get("panels"): end_panels(im, s["panels"], u, W, H)
        if s.get("lower") and u > 0.6:
            d = ImageDraw.Draw(im); f = font("Poppins-ExtraBold", 46); w = d.textlength(s["lower"], font=f)
            d.rectangle([60, H - 300, 60 + w + 48, H - 226], fill=YEL); d.text((84, H - 263), s["lower"], font=f, fill=DARK, anchor="lm")
    elif k == "coldfreeze": im = cold_freeze(m, s, u, W, H, moments)
    elif k == "opengfx": im = card_opengfx(m, s, u + s["skip"], W, H)
    elif k == "stats" and s.get("beats"): im = card_opengfx(m, s, u, W, H)
    elif k == "cold":
        idx = min(len(s["plan"]) - 1, int(u * FPS)); p = s["plan"][idx]
        mo = moments.setdefault(s["id"], P3.Moment(s["spec"], m)); im = P3.frame(mo, p[0], p[1], W, H, False, None, None)
        if s.get("hook"):
            d = ImageDraw.Draw(im); f = font("Anton-Regular", 130)
            for li, ln in enumerate(P3.wrap(s["hook"], f, W * 0.8)):
                d.text((W / 2, 150 + li * 145), ln, font=f, fill=WHITE, anchor="mm", stroke_width=9, stroke_fill=DARK)
    elif k == "title": im = card_title(m, u, W, H)
    elif k == "stats": im = card_statseq(m, s["cards"], u, W, H) if s.get("cards") else card_stats(m, u, W, H)
    elif k == "x_timeline": im = card_timeline(m, s["x"], u, W, H)
    elif k == "x_bigstat": im = card_bigstat(m, s["x"], u, W, H)
    elif k == "x_verdict": im = card_verdict(m, s["x"], u, W, H)
    elif k == "x_halves" and s["x"].get("split"):   # Frame.io 12 Dec "13 seconds on one graphic": the change, a real still, then the halves
        sp_ = s["x"]["split"]; vo_ = s.get("voff", 0); ha = sp_["halves_at"] + vo_
        if u >= ha: im = card_halves(m, s["x"], u - ha, W, H)
        elif sp_.get("photo") and u >= sp_["photo_at"] + vo_: im = photo_card(sp_["photo"], sp_.get("credit", ""), u - sp_["photo_at"] - vo_, W, H)
        else: im = card_sub(m, sp_, u - vo_, W, H)
    elif k == "x_halves": im = card_halves(m, s["x"], u, W, H)
    elif k == "motm": im = card_motm(m, u, W, H)
    elif k == "end": im = card_end(m, u, W, H, s.get("short"))
    elif k == "still": im = card_still(m, s["still"], u, s["dur"], W, H)
    elif k == "sh3d":
        idx = min(len(s["plan"]) - 1, int(u * FPS)); p = s["plan"][idx]; lab, note = p[2], p[4]
        mo = moments.setdefault(id(specs[0]), P3.Moment(specs[0], m)); im = P3.plan_frame(mo, p, W, H)
        if s.get("hook"):
            d = ImageDraw.Draw(im); f = font("Anton-Regular", 120)
            for li, ln in enumerate(P3.wrap(s["hook"], f, W * 0.86)):
                d.text((W / 2, 330 + li * 136), ln, font=f, fill=WHITE, anchor="mm", stroke_width=8, stroke_fill=DARK)
        if not s.get("hook") and note is None and lab:
            d = ImageDraw.Draw(im); d.text((W / 2, 300), "REPLAY", font=font("Anton-Regular", 90), fill=YEL, anchor="mm", stroke_width=6, stroke_fill=DARK)
    else:   # moment
        sp = s["spec"]; acc = 0; part = None
        for name, dd, src in s["parts"]:
            if u < acc + dd: part = (name, u - acc, dd, src); break
            acc += dd
        if part and part[0] == "card": im = card_moment(m, s["i"], sp, part[1], W, H, len(m["moments"]))
        elif part and part[0] == "still": im = card_still(m, part[3], part[1], part[2], W, H)
        elif part and part[0] == "tele": im = card_still(m, part[3], part[1], part[2], W, H, quick=True)
        elif any(a_ <= u - s.get("voff", 0) < b_ for a_, b_, *_ in s.get("photos") or []):
            ph = next(x for x in s["photos"] if x[0] <= u - s.get("voff", 0) < x[1]); im = photo_card(ph[2], ph[3], u - s.get("voff", 0) - ph[0], W, H)
        elif s.get("face_ranges") and any(a_ <= u - s.get("voff", 0) <= b_ for a_, b_ in s["face_ranges"]):   # he said it to camera
            im = face.get(s["face_src"], max(0, int(round((u - s.get("voff", 0)) * FPS))))
        else:
            idx = min(len(s["plan"]) - 1, int((u - acc) * FPS))
            mo = moments.setdefault(s["id"], P3.Moment(sp, m)); im = P3.plan_frame(mo, s["plan"][idx], W, H)
        pts = m.get("points")
        if pts:   # one block per point of the script (3 big labels), not one per moment
            pi = next(j for j, p_ in enumerate(pts) if s["id"] in p_["moments"]); mm = pts[pi]["moments"]
            chapter_bar(im, pi, len(pts), [p_["name"] for p_ in pts], (mm.index(s["id"]) + u / s["dur"]) / len(mm), size=30)
        else:
            names = [m.get("chapters", {}).get(k_, x.get("title", "")[:22]) for k_, x in zip(m["moments"], specs)]
            chapter_bar(im, s["i"], len(specs), names, u / s["dur"])
    if s.get("push") and t - s["t0"] < PUSH:   # the house transition: a 0.3 s push-in into the new section
        e = F_ease(min(1.0, (t - s["t0"]) / PUSH)); z = 1.07 - 0.07 * e
        if z > 1.001: cw, ch = int(W / z), int(H / z); im = im.crop(((W - cw) // 2, (H - ch) // 2, (W - cw) // 2 + cw, (H - ch) // 2 + ch)).resize((W, H), Image.BILINEAR)
    if land: draw_caption(im, caps, t, H - 70, 46)
    else: draw_caption(im, caps, t, int(H * 0.74) + 86, 60)
    return im

_PH = {}
def end_panels(im, pn, u, W, H):
    """Frame.io 36e2b82a: a real still of Doku left of Harry, his match stats right; his face (the middle) stays clear."""
    e = F_ease(min(1.0, max(0.0, (u - 0.4) / 0.35)))
    if e <= 0: return
    key = ("endp", pn["photo"], W)
    if key not in _PH:
        ph = Image.open(pn["photo"] if pn["photo"].startswith("/") else f"{REPO}/{pn['photo']}").convert("RGB")
        x0, y0, x1, y1 = pn.get("crop", [0, 0, 1, 1]); ph = ph.crop((int(x0 * ph.width), int(y0 * ph.height), int(x1 * ph.width), int(y1 * ph.height)))
        pw = int(W * 0.25); q = ph.resize((pw, int(ph.height * pw / ph.width)), Image.LANCZOS)
        mk = Image.new("L", q.size, 0); ImageDraw.Draw(mk).rounded_rectangle([0, 0, q.width - 1, q.height - 1], 18, fill=255)
        _PH[key] = (q, mk)
    q, mk = _PH[key]; d = ImageDraw.Draw(im); px = int(W * 0.035 - (1 - e) * 80); py = int(H * 0.5 - q.height / 2 - 40)
    d.rounded_rectangle([px - 6, py - 6, px + q.width + 6, py + q.height + 6], 22, fill=DARK)
    im.paste(q, (px, py), mk)
    d.text((px + q.width, py + q.height + 14), pn.get("credit", ""), font=font("Poppins-ExtraBold", 20), fill=(220, 220, 220), anchor="ra", stroke_width=3, stroke_fill=DARK)
    pw = int(W * 0.25); rx = int(W - W * 0.035 - pw + (1 - e) * 80); rows = pn["rows"]; rh = 118
    ph_ = 96 + rh * len(rows) + 50; ry = int(H * 0.5 - ph_ / 2 - 40)
    d.rounded_rectangle([rx, ry, rx + pw, ry + ph_], 22, fill=DARK)
    d.rounded_rectangle([rx, ry, rx + pw, ry + 80], 22, fill=YEL); d.rectangle([rx, ry + 50, rx + pw, ry + 80], fill=YEL)
    d.text((rx + 28, ry + 40), pn["title"], font=font("Poppins-ExtraBold", 40), fill=DARK, anchor="lm")
    for i, (lab, val) in enumerate(rows):
        y = ry + 104 + i * rh
        d.text((rx + 28, y), lab, font=font("Poppins-ExtraBold", 22), fill=(190, 190, 190), anchor="la")
        d.text((rx + 28, y + 30), val, font=font("Anton-Regular", 62), fill=WHITE, anchor="la")
    d.text((rx + pw - 20, ry + ph_ - 18), pn.get("source", ""), font=font("Poppins-ExtraBold", 18), fill=(160, 160, 160), anchor="rd")

def photo_card(src, credit, u, W, H):
    """A real picture on the charcoal board colour, a slow push-in, a small credit (bottom right)."""
    if src not in _PH: _PH[src] = Image.open(src if src.startswith("/") else f"{REPO}/{src}").convert("RGB")
    ph = _PH[src]; im = Image.new("RGB", (W, H), (23, 23, 23))
    sc = min(W * 0.86 / ph.width, H * 0.7 / ph.height) * (1.0 + 0.04 * min(1.0, u / 3.0))
    q = ph.resize((int(ph.width * sc), int(ph.height * sc)), Image.LANCZOS)
    a = 1.0; x, y = (W - q.width) // 2, int(H * 0.43 - q.height / 2)   # Frame.io v7 review: hard cut, no fade from dark
    if a < 1: q = Image.blend(Image.new("RGB", q.size, (23, 23, 23)), q, a)
    im.paste(q, (x, y)); d = ImageDraw.Draw(im)
    if credit: d.text((x + q.width, y + q.height + 12), credit, font=font("Poppins-ExtraBold", 22), fill=(200, 200, 200), anchor="ra")
    return im

def cold_freeze(m, s, u, W, H, moments):
    """The frozen 3D frame with the free man ringed (match.json "cold_freeze": id, t, cam, draw), a slow push-in on him."""
    cf = s["cf"]
    if cf.get("real") and u < cf["real"]["until"]: return cold_real(m, s, u, W, H)
    if cf.get("real"): u = u - cf["real"]["until"] + 0.3   # the 3D push-in starts fresh after the cut
    mo = moments.setdefault(s["id"], P3.Moment(s["spec"], m)); t = cf["t"]
    fz = cf.get("freeze_until")   # Frame.io 12 Dec: "show Palmer, then zoom out to show the whole play"
    fz = (fz - cf["real"]["until"] + 0.3) if (fz and cf.get("real")) else fz
    playing = fz is not None and u > fz
    if playing:
        pu = u - fz; t = min(mo.spec.get("dur", 6.4) if hasattr(mo, "spec") else 6.4, cf["t"] + pu * cf.get("play_speed", 1.4))
        im = P3.frame(mo, t, cf.get("cam", "tv"), W, H, False, None, None)
    else:
        im = P3.frame(mo, t, cf.get("cam", "tv"), W, H, False, None, None, dict(draw=cf.get("draw", []), age=u + cf.get("age0", 0.0)))
    cam = mo.cam(cf.get("cam", "tv"), t, W, H); foc = cf.get("focus")
    fx, fy = (W / 2, H / 2)
    if foc:
        x, z = P3._apos(mo, foc, t); q = cam.p([x, 1.0, z])
        if q[2] > 0.3: fx, fy = q[0], q[1]
    span = fz if fz is not None else s["dur"]
    e = min(1, u / max(0.1, span)); z = 1.0 + cf.get("zoom", 0.14) * (1 - (1 - e) ** 2)
    if playing: z = 1.0 + cf.get("zoom", 0.14) * (1 - F_ease(min(1, (u - fz) / 0.8)))
    cx = W / 2 + (fx - W / 2) * (1 - 1 / z); cy = H / 2 + (fy - H / 2) * (1 - 1 / z)
    w2, h2 = W / z / 2, H / z / 2; cx = min(max(cx, w2), W - w2); cy = min(max(cy, h2), H - h2)
    im = im.crop((int(cx - w2), int(cy - h2), int(cx + w2), int(cy + h2))).resize((W, H), Image.LANCZOS)
    ImageDraw.Draw(im).text((W - 24, H - 22), "ILLUSTRATION", font=font("Poppins-ExtraBold", 22), fill=WHITE, anchor="rd")
    if not playing or u - fz < 0.5: hook_box(im, s, cf, u)
    return im

def hook_box(im, s, cf, u):
    """The cold-open hook: dark Poppins Black on a yellow box (Harry, Frame.io 12 Dec: "hate this font" - was white Anton, outlined)."""
    if not s.get("hook"): return
    W, H = im.size; d = ImageDraw.Draw(im); sc = pop(u, 0.0, 0.3); f = font("Poppins-Black", max(8, int(92 * sc)))
    for li, ln in enumerate(P3.wrap(s["hook"], f, W * 0.8)):
        y = H * cf.get("hook_y", 0.13) + li * 128; w = d.textlength(ln, font=f)
        d.rounded_rectangle([W / 2 - w / 2 - 36, y - 62, W / 2 + w / 2 + 36, y + 62], radius=14, fill=YEL)
        d.text((W / 2, y + 4), ln, font=f, fill=DARK, anchor="mm")

def cold_real(m, s, u, W, H):
    """The real broadcast still first (Harry, Frame.io 12 Dec: "use real shots sometimes when it's stills"): match.json
    cold_freeze.real = {src (video under .recordings), t, crop [x, y, w, h], ring [x, y] in crop pixels, label, until}.
    One frame of the real broadcast, never a clip."""
    cf = s["cf"]; r = cf["real"]; jpg = f"{LIVE}/still_cold_real.jpg"
    if not os.path.exists(jpg):
        x, y, w, h = r["crop"]
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", str(r["t"]), "-i", REPO + "/" + r["src"], "-frames:v", "1",
                        "-vf", f"crop={w}:{h}:{x}:{y}", "-q:v", "2", jpg], check=True)
    src = Image.open(jpg).convert("RGB"); k = W / src.width; rx, ry = r["ring"][0] * k, r["ring"][1] * k
    e = min(1, u / max(0.1, r["until"])); z = 1.0 + 0.18 * (1 - (1 - e) ** 2)
    big = src.resize((int(W * z), int(H * z)), Image.LANCZOS); ox = (rx * z - W / 2) * 0.6 + (big.width - W) / 2 - (rx * z - W / 2) * 0.6
    ox = min(max(rx * z - rx, 0), big.width - W); oy = min(max(ry * z - ry, 0), big.height - H)
    im = big.crop((int(ox), int(oy), int(ox) + W, int(oy) + H)); d = ImageDraw.Draw(im)
    px, py = rx * z - ox, ry * z - oy; a = min(1, u / 0.3)
    for rr, wd in ((70, 7), (90, 4)):
        d.ellipse([px - rr * a, py - rr * 0.55 * a - 10, px + rr * a, py + rr * 0.55 * a - 10], outline=MAG, width=wd)
    f = font("Poppins-ExtraBold", 40); t = r.get("label", ""); w = d.textlength(t, font=f); ly = py - 150
    d.rounded_rectangle([px - 30, ly - 34, px - 30 + w + 40, ly + 34], radius=12, fill=MAG); d.text((px - 10, ly), t, font=f, fill=WHITE, anchor="lm")
    cr = m.get("credit", "")
    if cr:
        f = font("Poppins-ExtraBold", 24); w = d.textlength(cr, font=f)
        d.rounded_rectangle([W - w - 52, H - 62, W - 20, H - 20], radius=10, fill=(0, 0, 0)); d.text((W - 36, H - 41), cr, font=f, fill=WHITE, anchor="rm")
    hook_box(im, s, cf, u)
    return im

def _spaced(d, xy, text, f, fill, sp=6, anchor="mm"):
    """Letter-spaced label (the broadcast-graphics look)."""
    w = sum(d.textlength(c, font=f) for c in text) + sp * (len(text) - 1); x, y = xy
    x = x - w / 2 if anchor[0] == "m" else (x - w if anchor[0] == "r" else x)
    for c in text: d.text((x, y), c, font=f, fill=fill, anchor="lm"); x += d.textlength(c, font=f) + sp

PUSH = 0.3   # seconds of the house push-in transition
MIN_SHOT = 1.2   # Frame.io 12 Dec (3493): no shot shorter than this unless it is meant to be
def min_shot(beats, end=1e9):
    """Drop any beat that would be on screen for less than MIN_SHOT (the next beat, the one being said, takes over)."""
    bs = sorted(beats, key=lambda b: b["at"]); out = []
    for j, b in enumerate(bs):
        nxt = bs[j + 1]["at"] if j + 1 < len(bs) else end
        if nxt - b["at"] >= MIN_SHOT or b.get("short_ok"): out.append(b)
    if out and bs and out[0] is not bs[0]: out[0] = dict(out[0], at=bs[0]["at"])
    return out

def cr2(v, u, j): return int(round(v * F_ease(min(1, max(0, u - 0.15 - j * 0.15) / 0.7))))

def card_opengfx(m, s, t, W, H):
    """The opening's numbers as motion graphics (Frame.io 12 Dec: "NO facecam here ... more professional looking motion
    graphics"). match.json open_graphics = [{kind: donut|vs|ontarget|zero|question, cue, ...}], each on its spoken word.
    t = seconds into Harry's open."""
    im = bg(W, H, m); bs = s["beats"]; i = max([j for j, b in enumerate(bs) if t >= b["at"]] or [0]); b = bs[i]
    u = t - b["at"]; nxt = bs[i + 1]["at"] if i + 1 < len(bs) else 1e9
    e_in = F_ease(min(1, max(0, u) / 0.45)); e_out = 0.0   # Frame.io 3493 "weird half second cut": no fade to an empty card, a hard cut to the next
    lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
    hc = tuple(m["kits"]["home"]["tag"]); ac = (60, 92, 190)
    kick = "MAN CITY 3-3 CHELSEA  ·  FULL TIME"; _spaced(d, (W / 2, 96), kick, font("Poppins-SemiBold", 30), YEL, 5)
    cnt = lambda v, dl=0.7: int(round(v * F_ease(min(1, max(0, u - 0.1) / dl))))
    k = b["kind"]
    if k == "donut":
        cx, cy, r, th = W / 2, H * 0.50, 250, 54; a = F_ease(min(1, max(0, u - 0.1) / 0.9)) * b.get("share", b["home"] / 100)
        d.arc([cx - r, cy - r, cx + r, cy + r], 0, 360, fill=(255, 255, 255, 40), width=th)
        if a > 0: d.arc([cx - r, cy - r, cx + r, cy + r], -90, -90 + 360 * a, fill=hc + (255,), width=th)
        a = F_ease(min(1, max(0, u - 0.1) / 0.9)) * b.get("share", b["home"] / 100)
        d.arc([cx - r, cy - r, cx + r, cy + r], 0, 360, fill=(255, 255, 255, 40), width=th)
        if a > 0: d.arc([cx - r, cy - r, cx + r, cy + r], -90, -90 + 360 * a, fill=hc + (255,), width=th)
        d.text((cx, cy - 18), f"{cnt(b.get('center', b['home']), 0.9)}{b.get('unit', '%')}", font=font("Poppins-Black", 150 if b.get("unit", "%") else 130), fill=WHITE, anchor="mm")
        _spaced(d, (cx, cy + 92), b["label"], font("Poppins-SemiBold", 34), (200, 208, 230), 8)
        for side, name, val in ((-1, m["home_badge"], f"{b['home']}{b.get('unit', '%')}"), (1, m["away_badge"], f"{b['away']}{b.get('unit', '%')}")):
            x = cx + side * 560; badge_disc(lay, name, x, cy - 40, 92); d = ImageDraw.Draw(lay)
            d.text((x, cy + 110), val, font=font("Poppins-Black", 64), fill=WHITE if side < 0 else (200, 208, 230), anchor="mm")
    elif k == "vs":
        cy = H * 0.50
        for side, name, val, col in ((-1, m["home_badge"], b["home"], hc), (1, m["away_badge"], b["away"], ac)):
            x = W / 2 + side * 420; badge_disc(lay, name, x, cy - 190, 70); d = ImageDraw.Draw(lay)
            big = b["home"] >= b["away"] if side < 0 else b["away"] > b["home"]
            d.text((x, cy + 10), str(cnt(val)), font=font("Poppins-Black", 230), fill=YEL if big else WHITE, anchor="mm")
        _spaced(d, (W / 2, cy + 10), b["label"], font("Poppins-Black", 52), WHITE, 6)
        if b.get("names"):
            for side, nm in ((-1, b["names"][0]), (1, b["names"][1])):
                _spaced(d, (W / 2 + side * 420, cy + 150), nm, font("Poppins-SemiBold", 34), (200, 208, 230), 5)
        _spaced(d, (W / 2, cy + 300), b.get("sub", ""), font("Poppins-SemiBold", 34), (200, 208, 230), 6)
        n = b["home"] + b["away"]; bw = 1100; x0 = W / 2 - bw / 2; y = cy + 200; f = F_ease(min(1, max(0, u - 0.2) / 0.7))
        d.rounded_rectangle([x0, y, x0 + bw, y + 22], radius=11, fill=(255, 255, 255, 40))
        hw = bw * b["home"] / n * f; d.rounded_rectangle([x0, y, x0 + max(22, hw), y + 22], radius=11, fill=hc + (255,))
        aw = bw * b["away"] / n * f; d.rounded_rectangle([x0 + bw - max(22, aw), y, x0 + bw, y + 22], radius=11, fill=ac + (255,))
    elif k == "rows":
        rs = b["rows"]; y0 = H * 0.30; gap = 250
        badge_disc(lay, m["home_badge"], W / 2 - 520, y0 - 60, 62); badge_disc(lay, m["away_badge"], W / 2 + 520, y0 - 60, 62); d = ImageDraw.Draw(lay)
        for j, r in enumerate(rs):
            ru = t - r["at"]
            if ru < 0: continue
            ra = F_ease(min(1, ru / 0.4)); y = y0 + 90 + j * gap + (1 - ra) * 40; ca = int(255 * ra)
            cr = lambda v: int(round(v * F_ease(min(1, max(0, ru - 0.05) / 0.6))))
            hb = r["home"] >= r["away"]
            d.text((W / 2 - 520, y), str(cr(r["home"])), font=font("Poppins-Black", 170), fill=(YEL if hb else WHITE) + (ca,), anchor="mm")
            d.text((W / 2 + 520, y), str(cr(r["away"])), font=font("Poppins-Black", 170), fill=(WHITE if hb else YEL) + (ca,), anchor="mm")
            _spaced(d, (W / 2, y - 30), r["label"], font("Poppins-Black", 56), WHITE + (ca,), 8)
            n = r["home"] + r["away"]; bw = 640; x0 = W / 2 - bw / 2; by = y + 40; f = F_ease(min(1, max(0, ru - 0.15) / 0.6))
            d.rounded_rectangle([x0, by, x0 + bw, by + 18], radius=9, fill=(255, 255, 255, int(40 * ra)))
            hw = bw * r["home"] / n * f; aw = bw * r["away"] / n * f
            if hw > 2: d.rounded_rectangle([x0, by, x0 + max(18, hw), by + 18], radius=9, fill=hc + (ca,))
            if aw > 2: d.rounded_rectangle([x0 + bw - max(18, aw), by, x0 + bw, by + 18], radius=9, fill=ac + (ca,))
    elif k == "dots":   # n dots, `marked` of them crossed out (mark "x") or lit up (mark "hit")
        n, mk = b["n"], b["marked"]; cols = min(n, 10); rows = (n + cols - 1) // cols; gap = 118; cy = H * 0.40
        badge_disc(lay, m["home_badge"], W / 2, cy - 230, 62); d = ImageDraw.Draw(lay)
        for j in range(n):
            r_, c_ = divmod(j, cols); x = W / 2 + (c_ - (cols - 1) / 2) * gap; y = cy + (r_ - (rows - 1) / 2) * gap
            a = F_ease(min(1, max(0, u - 0.1 - j * 0.04) / 0.25)); rr = 40 * a
            if rr < 2: continue
            hit = j < mk; late = u - 0.6 - n * 0.04 - j * 0.12 > 0
            fill = hc + (255,) if (b["mark"] == "x" or not (hit and late)) else YEL + (255,)
            if b["mark"] == "hit" and not (hit and late): fill = (255, 255, 255, 60)
            d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=fill)
            if b["mark"] == "x" and hit and late:
                d.line([x - 30, y - 30, x + 30, y + 30], fill=MAG + (255,), width=10); d.line([x - 30, y + 30, x + 30, y - 30], fill=MAG + (255,), width=10)
        _spaced(d, (W / 2, cy + rows * gap / 2 + 90), b["label"], font("Poppins-Black", 52), WHITE, 6)
        _spaced(d, (W / 2, cy + rows * gap / 2 + 158), b.get("sub", ""), font("Poppins-SemiBold", 34), (200, 208, 230), 6)
    elif k == "bars":   # two horizontal bars racing out
        y0 = H * 0.36; mx = max(b["home"], b["away"]); bl = 1000; x0 = W / 2 - bl / 2 + 60
        _spaced(d, (W / 2, y0 - 120), b["label"], font("Poppins-Black", 64), WHITE, 8)
        for j, (name, val, col) in enumerate(((m["home_badge"], b["home"], hc), (m["away_badge"], b["away"], ac))):
            y = y0 + j * 190; f = F_ease(min(1, max(0, u - 0.15 - j * 0.15) / 0.7))
            badge_disc(lay, name, x0 - 110, y + 40, 60); d = ImageDraw.Draw(lay)
            w = bl * val / mx * f; win = val == mx
            if w > 4: d.rounded_rectangle([x0, y, x0 + w, y + 80], radius=16, fill=(YEL if win else col) + (255,))
            d.text((x0 + w + 30, y + 40), str(cr2(val, u, j)), font=font("Poppins-Black", 84), fill=WHITE, anchor="lm")
        _spaced(d, (W / 2, y0 + 440), b.get("sub", ""), font("Poppins-SemiBold", 34), (200, 208, 230), 6)
    elif k == "ontarget":
        cy = H * 0.47; badge_disc(lay, m["away_badge"], W / 2, cy - 230, 70); d = ImageDraw.Draw(lay)
        for j in range(b["n"]):
            x = W / 2 + (j - (b["n"] - 1) / 2) * 300; a = F_ease(min(1, max(0, u - 0.15 - j * 0.35) / 0.35)); g = u - 0.6 - j * 0.35 > 0
            rr = 105 * a
            if rr > 2:
                d.ellipse([x - rr, cy - rr, x + rr, cy + rr], fill=(MAG + (255,)) if g else (255, 255, 255, 30), outline=WHITE + (255,), width=6)
                if g: d.text((x, cy + 4), "GOAL", font=font("Poppins-Black", 46), fill=WHITE, anchor="mm")
        _spaced(d, (W / 2, cy + 200), b["label"], font("Poppins-Black", 52), WHITE, 6)
        _spaced(d, (W / 2, cy + 270), b.get("sub", ""), font("Poppins-SemiBold", 34), (200, 208, 230), 6)
    elif k == "zero":
        cy = H * 0.48
        d.text((W / 2, cy - 30), str(b["value"]), font=font("Poppins-Black", 330), fill=MAG, anchor="mm")
        _spaced(d, (W / 2, cy + 170), b["label"], font("Poppins-Black", 56), WHITE, 6)
        _spaced(d, (W / 2, cy + 240), b.get("sub", ""), font("Poppins-SemiBold", 34), (200, 208, 230), 6)
    elif k == "question":
        f = font("Poppins-Black", 96); w = d.textlength(b["text"], font=f); sc = F_ease(min(1, max(0, u) / 0.35))
        d.rounded_rectangle([W / 2 - (w / 2 + 50) * sc, H / 2 - 90, W / 2 + (w / 2 + 50) * sc, H / 2 + 90], radius=20, fill=YEL + (255,))
        if sc > 0.9: d.text((W / 2, H / 2 + 4), b["text"], font=f, fill=DARK, anchor="mm")
    a = 0.55 + 0.45 * e_in; dx = int((1 - e_in) * 60)   # Frame.io da8a78fd "cut": never a near-empty frame as a beat comes in
    if a < 1: lay.putalpha(lay.getchannel("A").point(lambda v: int(v * a)))
    im.paste(lay, (dx, 0), lay); return im

def open_overlay(im, s, u):
    """The opening's numbers as on-screen text over the facecam (muted autoplay reads these): match.json "open_text":
    [{"text", "cue": "<word heard>"}], each appearing as its word is said (else one every 1.2 s)."""
    d = ImageDraw.Draw(im); f = font("Anton-Regular", 92); t = u + s["cd"]
    for i, o in enumerate(s["overlay"]):
        at = o["at"]; a = (t - at) / 0.25
        if a <= 0: continue
        sc = pop(t, at, 0.3); fs = font("Poppins-Black", max(10, int(58 * sc)))   # right side, clear of a centred face
        w = d.textlength(o["text"], font=fs); y = int(im.height * 0.20) + i * 116; xr = im.width - 60
        d.rectangle([xr - w - 44, y - 8, xr, y + 96], fill=YEL if i < len(s["overlay"]) - 1 else MAG)
        d.text((xr - 22, y + 46), o["text"], font=fs, fill=DARK if i < len(s["overlay"]) - 1 else WHITE, anchor="rm")

def render_part(args):
    secs, specs, caps, m, a, b, W, H, part, short = args
    face = Face(W, H); moments = {}
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                           "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", part], stdin=subprocess.PIPE)
    for gi in range(a, b): ff.stdin.write(render_frame(secs, specs, caps, m, gi, W, H, face, moments, short).tobytes())
    ff.stdin.close(); ff.wait(); return part

LONG_MUSIC = "02-working-it-out.mp3"   # Frame.io 12 Dec: "HORRID music" (was 09-last-attack)

LONG_BED = f"{LIVE}/music/cunha_bed_long.mp3"   # Harry, 12 Dec: action bed "a bit too punchy - use what we did in cunha vid but for longer" (340 s, -14.7 LUFS)
BED_TRIM = 0.46   # the Cunha bed is ~6.7 dB hotter than 02-working-it-out (-14.7 vs -21.4 LUFS): every bed gain x0.46 (-6.7 dB)
def long_bed(total):
    """The action bed made long enough: the whole track, then a loop back to bar 31 (60.0 s at 124 bpm) with a 2 s
    crossfade, repeated until it covers the video. No silence anywhere."""
    out = f"{LIVE}/music/action_bed_long_{int(total)}.wav"
    if os.path.exists(out): return out
    d = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", LONG_BED], capture_output=True, text=True).stdout)
    if d >= total + 1: return LONG_BED   # long enough already: no loop
    n, have = 1, d
    while have < total + 3: n += 1; have += d - 60.0 - 2.0
    ins = ["-i", LONG_BED] + sum((["-ss", "60.0", "-i", LONG_BED] for _ in range(n - 1)), [])
    fl, last = [], "0:a"
    for i in range(1, n):
        fl.append(f"[{last}][{i}:a]acrossfade=d=2:c1=tri:c2=tri[x{i}]"); last = f"x{i}"
    cmd = ["ffmpeg", "-y", "-loglevel", "error"] + ins + (["-filter_complex", ";".join(fl), "-map", f"[{last}]"] if fl else []) + ["-ar", "48000", "-ac", "2", out]
    subprocess.run(cmd, check=True); return out

def music_windows(secs, total, gap=1.0):
    """Where the long video's music may play: only where no one is speaking (Frame.io 12 Dec: "only very, very short
    moments with no voice"). -> [(a, b)] in seconds."""
    ws = sorted((s["t0"] + s.get("voff", 0) + a, s["t0"] + s.get("voff", 0) + b) for s in secs if s.get("words") for a, b, _ in s["words"])
    out, prev = [], 0.0
    for a, b in ws + [(total + 1, total + 1)]:
        if a - prev >= gap: out.append((prev + 0.25, min(total, a - 0.2)))
        prev = max(prev, b)
    return [(a, b) for a, b in out if b - a > 0.4]

def declick(wav, words=None):
    """Frame.io 616952b7: the take joins left a click (the wave jumps in one sample, e.g. silence -> 0.06 at a word start).
    Find every such jump and ramp over it (5 ms), so no join is ever heard. Cached copy; the source file is not touched."""
    import numpy as np, wave
    # Frame.io 616952b7 (149 s on v5): a 1.4 s burst of loud broadband noise sat in a pause of vo_stats, 16 dB above
    # the voice. Every pause of 0.6 s or more between words is made silent (30 ms ramps); the music bed fills it.
    import hashlib
    st_ = os.stat(wav); wk = hashlib.sha1(json.dumps(words or []).encode()).hexdigest()[:8]
    out = f"{LIVE}/cache/declick/{os.path.basename(wav)}_{st_.st_size}_{int(st_.st_mtime)}_{wk}.wav"
    if os.path.exists(out): return out
    os.makedirs(os.path.dirname(out), exist_ok=True)
    a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", wav, "-ac", "1", "-ar", "48000", "-f", "f32le", "-"],
                                     capture_output=True).stdout, dtype=np.float32).copy()
    d = np.abs(np.diff(a)); pre = np.convolve(d, np.ones(16) / 16, "same"); pk = float(np.abs(a).max() or 1)
    hits = np.where((d > 0.04 * pk) & (d > 30 * (np.roll(pre, 10) + 1e-5)))[0]; R = 240
    for i in hits:
        if abs(a[i + 1]) > abs(a[i]):   # jump UP out of near-silence: fade in after it
            a[i + 1:i + 1 + R] *= np.linspace(0, 1, len(a[i + 1:i + 1 + R]))
        else:                           # cut off mid-sound: fade out before it
            seg = a[max(0, i - R + 1):i + 1]; a[max(0, i - R + 1):i + 1] = seg * np.linspace(1, 0, len(seg))
    gaps, prev = 0, None
    for wa, wb, *_ in sorted(words or []) + [(len(a) / 48000 + 1, 0)]:
        if prev is not None and wa - prev >= 0.6:
            g0, g1 = int((prev + 0.06) * 48000), min(len(a), int((wa - 0.04) * 48000)); R2 = 1440
            if g1 - g0 > 2 * R2:
                a[g0:g0 + R2] *= np.linspace(1, 0, R2); a[g0 + R2:g1 - R2] = 0; a[g1 - R2:g1] *= np.linspace(0, 1, R2); gaps += 1
        prev = wb if prev is None else max(prev, wb)
    w = wave.open(out, "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(48000)
    w.writeframes((np.clip(a, -1, 1) * 32767).astype("<i2").tobytes()); w.close()
    print(f"  declick {os.path.basename(wav)}: {len(hits)} join(s) smoothed, {gaps} pause(s) silenced")
    return out

def mix_long(secs, total, out_wav):
    """Voice up front; music as a very quiet bed under the cold open, then only in the gaps with no voice."""
    music = long_bed(total); ins, fl, vi = [], [], []
    for s in secs:
        if s.get("wav"):
            st = s["t0"] + s.get("voff", 0); ins += ["-i", declick(s["wav"], s.get("words"))]; n = len(ins) // 2 - 1
            # each clip levelled on its own first (Frame.io 12 Dec: "make sure my voice is same volume throughout")
            cd_ = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", s["wav"]], capture_output=True, text=True).stdout or 0)
            fade = f"afade=t=in:d=0.04,afade=t=out:st={max(0.0, cd_ - 0.35):.3f}:d=0.35," if cd_ > 1 else ""   # Frame.io 5823: never chop the audio
            fl.append(f"[{n}:a]{fade}loudnorm=I=-17:TP=-2:LRA=7,aresample=48000,adelay={int(st * 1000)}|{int(st * 1000)},apad[v{n}]"); vi.append(f"[v{n}]")
    # NO transition sound (Frame.io 616952b7, "whats with leaving in this weird sound everytime???"): the push-in is silent,
    # the music bed carries it. No whoosh, no kick, no effect of any kind on the voice bus.
    ins += ["-stream_loop", "-1", "-i", music]; mn = ins.count("-i") - 1
    cold = next((s["t0"] + s["dur"] for s in secs if s["kind"] == "coldfreeze"), 0)
    # Frame.io 12 Dec (frame 12): "start music from 0 and scale it with interest in the script - louder slightly when no VO".
    # A bed from frame 0 that follows the energy of each section (goals and the cold open highest, facecam lowest),
    # plus a lift wherever no one is speaking.
    # Levels close together and slow 1.2 s ramps, so a section change never sounds like a music "transition" (Frame.io 678).
    # v6 (Harry: "way too quiet"): the track is -21.4 LUFS at gain 1, the voice bus -16, so 0.33 puts the bed ~15 dB under speech.
    LV = {"coldfreeze": 0.45, "moment": 0.36, "opengfx": 0.33, "stats": 0.33, "title": 0.36, "face": 0.28, "end": 0.6}
    beds = [f"{LV.get(s['kind'], 0.33 if s['kind'].startswith('x_') else 0.30)}*clip((t-{s['t0'] - 1.2:.2f})/1.2,0,1)*clip(({s['t0'] + s['dur'] + 1.2:.2f}-t)/1.2,0,1)" for s in secs]
    g = beds[0]
    for x in beds[1:]: g = f"max({g},{x})"
    # Frame.io 6417 (HARD RULE): no music swelling in at cuts. The lift in long gaps is tiny (about +3 dB) and slow.
    lifts = [f"0.41*clip((t-{a:.2f})/1.0,0,1)*clip(({b:.2f}-t)/1.0,0,1)" for a, b in music_windows(secs, total, gap=2.0)]
    if lifts: g = f"({g})*(1+" + "+".join(lifts) + ")"   # a slow +3 dB in gaps of 2 s or more
    g = f"{BED_TRIM}*({g})"
    mute = os.environ.get("V54_MUTE", "")   # stems for measuring: V54_MUTE=voice or music
    if mute == "music": g = "0"
    # HARD RULE (Harry, Frame.io 6417/3901/2410): the only music is ONE bed. No stings, jingles or music hits, ever.
    srcs = [x for x in ins if isinstance(x, str) and os.sep in x]
    assert not [x for x in srcs if re.search(r"sting|jingle|music.?hit|cut-music|riser|swell", os.path.basename(x), re.I)], "music sting in the mix"
    assert sum(1 for x in srcs if "/music/" in x) == 1, "only one music bed allowed"
    assert not [x for x in srcs if "/sfx/" in x or re.search(r"whoosh|swoosh|kick|impact|riser", os.path.basename(x), re.I)], "no transition sound effects (Frame.io 616952b7)"
    fl.append(f"{''.join(vi)}amix=inputs={len(vi)}:normalize=0,atrim=0:{total:.3f},loudnorm=I=-16:TP=-1.5:LRA=11[voice]")
    fl.append(f"[{mn}:a]atrim=0:{total:.3f},asetpts=PTS-STARTPTS,volume='{g}':eval=frame,afade=t=out:st={max(0, total - 2):.2f}:d=2[mu]")
    vg = "0" if mute == "voice" else "1"
    norm = "" if mute else ",loudnorm=I=-14:TP=-1.5:LRA=11"   # v6: final loudness ~ -14 LUFS integrated
    fl.append(f"[voice]volume={vg}[vv];[vv][mu]amix=inputs=2:normalize=0,atrim=0:{total:.3f}{norm}[out]")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error"] + ins + ["-filter_complex", ";".join(fl), "-map", "[out]", "-ar", "48000", "-ac", "2", out_wav], check=True)

def mix_audio(secs, total, out_wav, short=False, music=None):
    if not short and not music: return mix_long(secs, total, out_wav)
    music = music or REPO + "/public/star/music/" + ("09-last-attack.mp3" if not short else "11-final-boss.mp3")
    ins, fl = [], []; vi = []
    for s in secs:
        if s.get("wav"):
            st = s["t0"] + s.get("voff", 0); ins += ["-i", declick(s["wav"], s.get("words"))]; n = len(ins) // 2 - 1
            fl.append(f"[{n}:a]adelay={int(st * 1000)}|{int(st * 1000)},apad[v{n}]"); vi.append(f"[v{n}]")
    mstart = next((s["t0"] for s in secs if s["kind"] in ("title", "sh3d")), 0)
    ins += ["-stream_loop", "-1", "-i", music]; mn = len(ins) // 2 - 1 if False else None
    mn = sum(1 for x in ins if x == "-i") - 1
    if vi:
        fl.append(f"{''.join(vi)}amix=inputs={len(vi)}:normalize=0,atrim=0:{total:.3f}[voice]")
        fl.append("[voice]asplit[vo][sc]")
        fl.append(f"[{mn}:a]atrim=0:{total:.3f},volume=0.30,adelay={int(mstart * 1000)}|{int(mstart * 1000)},afade=t=out:st={max(0, total - 2):.2f}:d=2[mu]")
        fl.append("[mu][sc]sidechaincompress=threshold=0.03:ratio=8:attack=20:release=400[duck]")
        fl.append(f"[vo][duck]amix=inputs=2:normalize=0,atrim=0:{total:.3f},loudnorm=I=-16:TP=-1.5:LRA=11[out]")
    else:
        fl.append(f"[{mn}:a]atrim=0:{total:.3f},volume=0.6,adelay={int(mstart * 1000)}|{int(mstart * 1000)},afade=t=out:st={max(0, total - 2):.2f}:d=2,loudnorm=I=-16:TP=-1.5[out]")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error"] + ins + ["-filter_complex", ";".join(fl), "-map", "[out]", "-ar", "48000", "-ac", "2", out_wav], check=True)

def build(kind, out=None, jobs=4, plan_only=False):
    m = P3.load_match(); short = kind == "short"; W, H = (1080, 1920) if short else (1920, 1080)
    secs, specs = plan_short(m) if short else plan_long(m)
    total = secs[-1]["t0"] + secs[-1]["dur"]
    for s in secs: print(f"{s['t0']:7.2f}  {s['dur']:5.2f}  {s['kind']:7s} {s.get('id', '')} {'voice' if s.get('wav') else ''}")
    print(f"total {total:.1f} s")
    if plan_only: return
    caps = all_caps(secs); n = int(total * FPS)
    out = out or f"{LIVE}/city-chelsea-{kind}.mp4"
    import multiprocessing as mp, time as _t
    t_start = _t.time()
    # Section cache (12 Dec 2026): each section is its own mp4 in LIVE/cache/sec/, named by a hash of what is drawn in it
    # (the section, its captions relative to its start, match.json, its moment file). An unchanged section is reused;
    # the video is then joined with a stream copy. Code changes are NOT in the key: pass --redo <kind|id>,... to force.
    os.makedirs(f"{LIVE}/cache/sec", exist_ok=True); bounds = [round(s["t0"] * FPS) for s in secs] + [n]
    mtxt = open(HERE + "/match.json").read(); args, parts = [], []
    for i, s in enumerate(secs):
        a, b = bounds[i], bounds[i + 1]
        if b <= a: continue
        rc = [[(round(w[0] - s["t0"], 3), round(w[1] - s["t0"], 3), w[2]) for w in c] for c in caps if _cap_in(c, s["t0"], s["t0"] + s["dur"])]
        mid = s.get("id", ""); mf = f"{HERE}/moments/{str(mid).split('_')[0]}.json"
        key = json.dumps([kind, {k: v for k, v in s.items() if k != "t0"}, rc, _mkey(m, s["kind"]), open(mf).read() if os.path.exists(mf) else "", b - a],
                         default=str, sort_keys=True)
        if os.environ.get("V54_KEYDUMP"): open(os.environ["V54_KEYDUMP"], "a").write(key + "\n"); continue
        part = f"{LIVE}/cache/sec/{kind}-{s['kind']}-{hashlib.sha1(key.encode()).hexdigest()[:12]}.mp4"
        parts.append(part)
        if os.path.exists(part) and not (REDO & {s["kind"], str(mid), str(mid).split("_")[0]}): continue
        args.append((secs, specs, caps, m, a, b, W, H, part, short))
    print(f"sections: {len(parts)}, rendering {len(args)}, reusing {len(parts) - len(args)}")
    args.sort(key=lambda x: x[4] - x[5])   # longest first
    if args:
        with mp.Pool(min(jobs, len(args))) as pool: pool.map(render_part, args)
    keep = set(os.path.basename(p) for p in parts)
    for f in os.listdir(f"{LIVE}/cache/sec"):   # old versions of this kind's sections go (disk is tight)
        if f.startswith(kind + "-") and f not in keep: os.remove(f"{LIVE}/cache/sec/{f}")
    lst = out + ".txt"; open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
    wav = out + ".wav"; mix_audio(secs, total, wav, short)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-i", wav, "-map", "0:v", "-map", "1:a",
                    "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out], check=True)
    for p in [lst, wav]: os.remove(p)
    print(out); print(f"render time {_t.time() - t_start:.0f} s")

# match.json keys that only one kind of section draws: a change to one of them re-renders only that kind
_MOWN = {"cold_freeze": "coldfreeze", "cold_hook": "coldfreeze", "open_text": "face", "end_lower": "face", "stat_cards": "stats",
         "stat_cards_source": "stats", "extras": "x_", "title_line": "title", "motm": "motm", "short_moment": "-", "short_hook": "-", "open_graphics": "opengfx",
         "stat_gfx": "stats", "photos": "-", "tight_tail": "-", "end_panels": "-"}   # "photos"/"tight_tail" travel in each moment's own section dict
def _mkey(m, kind):
    return {k: v for k, v in m.items() if k not in _MOWN or kind.startswith(_MOWN[k])}

def _cap_in(c, a, b):
    """A caption chunk (a list of (start, end, word)) on screen during [a, b) (it lingers 0.25 s after its last word)."""
    return c[0][0] - 0.05 < b and c[-1][1] + 0.25 > a

REDO = set()
if __name__ == "__main__":
    a = sys.argv[1:]
    if "--redo" in a: REDO = set(a[a.index("--redo") + 1].split(","))
    build(a[0], a[a.index("--out") + 1] if "--out" in a else None, plan_only="--plan" in a)
