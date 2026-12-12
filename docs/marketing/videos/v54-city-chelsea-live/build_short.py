#!/usr/bin/env python3
"""v54 facecam highlights short: Man City 3-3 Chelsea (12 Dec 2026). 1080x1920, 30 fps.

HOW TO RUN
  Guide voice (now, before Harry records):
      python3 docs/marketing/videos/v54-city-chelsea-live/build_short.py
  With Harry's real facecam (re-times every beat from HIS audio, one command):
      python3 docs/marketing/videos/v54-city-chelsea-live/build_short.py --face /path/to/harry.mp4

  Harry reads the 9 lines in LINES below, in order (small slips are fine: the words are
  matched to the script with faster_whisper, and missing words are interpolated).
  Output: .recordings/v54-live/short/v54_facecam_short.mp4 (+ _sheet.jpg contact sheet).
  All media stays in .recordings/ (git-ignored). Never commit broadcast footage.

Layout: face 0-672 | divider | match panel 672-1920 (score bug + credit 692-768, footage
780-1500, captions 1510-1640, nothing below 1640: platform buttons).
"""
import argparse, difflib, json, os, re, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../.."))
REC = os.path.join(ROOT, ".recordings")
OUT = os.path.join(REC, "v54-live", "short")
FONT = os.path.join(REC, "fonts", "Poppins-ExtraBold.ttf")
FONT_B = os.path.join(REC, "fonts", "Poppins-Bold.ttf")
FPS = 30
W, H, FACE_H, PANEL_H = 1080, 1920, 672, 1248
FG_Y, FG_H = 108, 720          # footage inside the panel (frame y 780-1500)
CAP_Y0, CAP_Y1 = 1510, 1640    # caption band (frame y)
GREEN = (0, 230, 118)

# (spoken/caption text, minute shown on the bug, score after this beat's goal)
LINES = [
    ("City had sixty-eight per cent of the ball tonight, and they still drew 3-3 with Chelsea. Here's how.", None, None),
    ("Twenty minutes in, Palmer stands on Donnarumma at a free kick, the keeper can't get to it, and Colwill sweeps in the second ball. 0-1.", "20'", (0, 1)),
    ("At half time Maresca brings on Ndiaye. Seven minutes later Doku beats Palestra, Colwill's watching the ball, and Haaland scores. 1-1.", "52'", (1, 1)),
    ("Ten minutes after that, the sub scores. Ndiaye at the back post. 2-1.", "62'", (2, 1)),
    ("Then Chelsea go fifty-four minutes without a shot on target, and score twice in four minutes. Rogers at the near post from a corner.", "74'", (2, 2)),
    ("Then Palmer, out of a pile of bodies, and VAR takes forever to give it. 2-3.", "78'", (2, 3)),
    ("Six minutes later a ball across the box comes off Martínez, then off Colwill, and into his own net. 3-3.", "84'", (3, 3)),
    ("And in the hundredth minute Haaland has the winner on his left foot, and puts it wide.", "90+10'", None),
    ("Chelsea had three shots on target all night, and all three went in. Full breakdown on my channel.", None, None),
]
SPOKEN = {"0-1": "nil one", "1-1": "one one", "2-1": "two one", "2-3": "two three", "3-3": "three three"}

# watermark boxes (fractions of the source frame), removed with delogo
TALK = [(0.41, 0.74, 0.60, 0.81), (0.0, 0.17, 0.19, 0.27)]   # x.com/TalkFootX + Smartbahis
IION = [(0.37, 0.77, 0.61, 0.86)]                             # iiONLY4K
ARAB = [(0.43, 0.79, 0.56, 0.89)]
# beat -> list of pieces: (folder, in, goal_t or None, out, centre-x of the crop, watermarks)
CLIPS = {
    1: [("v54-goal1", 2.0, 9.0, 10.6, 0.40, TALK)],
    2: [("v54-clip1", 5.5, 11.4, 12.93, 0.42, TALK)],
    3: [("v54-clip6", 16.5, 22.2, 23.6, 0.42, [(0.22, 0.85, 0.78, 0.905)])],
    4: [("v54-clip7", 3.6, 8.6, 9.48, 0.58, IION)],
    5: [("v54-clip8", 24.5, 29.9, 32.8, 0.50, TALK)],
    6: [("v54-clip9", 1.0, 5.5, 7.2, 0.40, IION)],
    7: [("v54-clip11", 5.0, None, 10.24, 0.40, ARAB), ("v54-clip12", 0.0, 1.9, 3.45, 0.50, TALK)],
}
VAR_BEAT = 5


def sh(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        sys.exit("FAILED: " + " ".join(cmd) + "\n" + r.stderr[-3000:])
    return r.stdout


def dur(path):
    return float(sh(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path]).strip())


def rf(t):  # round to frame
    return round(t * FPS) / FPS


# ---------- words and timing ----------
NUMW = {"nil": "0", "zero": "0", "nought": "0", "one": "1", "two": "2", "three": "3", "four": "4", "five": "5",
        "six": "6", "seven": "7", "eight": "8", "nine": "9", "ten": "10", "twenty": "20", "fifty": "50", "sixty": "60"}


def norm(word):
    out = []
    for p in re.split(r"[-\s]+", word.lower()):
        p = re.sub(r"[^a-z0-9%']", "", p).replace("%", "").replace("'s", "")
        p = p.replace("'", "")
        if p:
            out.append(NUMW.get(p, p))
    return out


def caption_tokens():
    toks = []  # (line, display word, [norm tokens])
    for i, (txt, _, _) in enumerate(LINES):
        for w in txt.split():
            n = norm(w)
            if re.fullmatch(r"\d-\d", w.strip(".,")):
                n = list(w.strip(".,").split("-"))
            toks.append((i, w, n))
    return toks


def make_guide_voice(path):
    import numpy as np, soundfile as sf
    from kokoro_onnx import Kokoro
    k = Kokoro(os.path.join(REC, "kokoro", "kokoro-v1.0.onnx"), os.path.join(REC, "kokoro", "voices-v1.0.bin"))
    sr, parts = 24000, [np.zeros(int(0.3 * 24000), np.float32)]
    for txt, _, _ in LINES:
        s = txt
        for a, b in SPOKEN.items():
            s = s.replace(a, b)
        x, sr = k.create(s, voice="bm_george", speed=1.1, lang="en-gb")
        x = np.asarray(x, np.float32)
        a = np.abs(x); idx = np.where(a > 0.02 * a.max())[0]
        x = x[max(0, idx[0] - 240): idx[-1] + 2400]
        parts += [x / max(1e-6, a.max()) * 0.9, np.zeros(int(0.28 * sr), np.float32)]
    sf.write(path, np.concatenate(parts), sr)


def transcribe(audio, model):
    from faster_whisper import WhisperModel
    import numpy as np
    m = WhisperModel(model, device="cpu", compute_type="int8")
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", audio, "-f", "s16le", "-ac", "1", "-ar", "16000", "-"],
                         capture_output=True, check=True).stdout  # decode with ffmpeg (the installed av is too new for faster_whisper)
    arr = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768.0
    segs, _ = m.transcribe(arr,language="en", word_timestamps=True, beam_size=1)
    words = []
    for s in segs:
        for w in s.words:
            for n in norm(w.word):
                words.append((n, w.start, w.end))
    return words


def align(toks, words, total):
    """Give every caption token a start time, from the whisper words matched to the script."""
    flat = [(ti, n) for ti, (_, _, ns) in enumerate(toks) for n in ns]
    sm = difflib.SequenceMatcher(None, [n for _, n in flat], [w[0] for w in words], autojunk=False)
    t = [None] * len(flat)
    for a, b, size in sm.get_matching_blocks():
        for k in range(size):
            t[a + k] = words[b + k][1]
    known = [i for i, v in enumerate(t) if v is not None]
    print(f"aligned {len(known)}/{len(flat)} script words")
    if not known:
        sys.exit("no words matched the script")
    for i in range(len(t)):  # interpolate gaps
        if t[i] is None:
            lo = max([k for k in known if k < i], default=None)
            hi = min([k for k in known if k > i], default=None)
            if lo is None: t[i] = t[hi] - 0.3 * (hi - i)
            elif hi is None: t[i] = t[lo] + 0.3 * (i - lo)
            else: t[i] = t[lo] + (t[hi] - t[lo]) * (i - lo) / (hi - lo)
    start = [None] * len(toks)
    for (ti, _), v in zip(flat, t):
        if start[ti] is None:
            start[ti] = max(0.0, v)
    for i in range(1, len(start)):  # monotone
        start[i] = max(start[i], start[i - 1] + 0.05)
    return start


# ---------- pictures ----------
def font(size, bold=False):
    return ImageFont.truetype(FONT_B if bold else FONT, size)


def pitch_bg():
    im = Image.new("RGB", (W, PANEL_H))
    d = ImageDraw.Draw(im)
    for i in range(0, PANEL_H, 104):
        d.rectangle([0, i, W, i + 104], fill=(26, 110, 52) if (i // 104) % 2 else (31, 124, 60))
    line = (220, 240, 225)
    d.line([0, PANEL_H // 2, W, PANEL_H // 2], fill=line, width=5)
    d.ellipse([W // 2 - 210, PANEL_H // 2 - 210, W // 2 + 210, PANEL_H // 2 + 210], outline=line, width=5)
    return im.filter(ImageFilter.GaussianBlur(3))


def card(big, small, path, big2=None):
    im = pitch_bg()
    d = ImageDraw.Draw(im)
    ov = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(ov).rectangle([0, 0, W, PANEL_H], fill=(0, 0, 0, 90))
    im = Image.alpha_composite(im.convert("RGBA"), ov)
    d = ImageDraw.Draw(im)

    def ctext(y, s, f, fill):
        bb = d.textbbox((0, 0), s, font=f)
        x = (W - (bb[2] - bb[0])) // 2 - bb[0]
        d.text((x + 6, y + 6), s, font=f, fill=(0, 0, 0, 160))
        d.text((x, y), s, font=f, fill=fill)

    if big2:
        ctext(200, big, font(120), (255, 255, 255))
        ctext(410, big2, font(200), GREEN)
        ctext(690, small, font(54, True), (255, 255, 255))
    else:
        ctext(220, big, font(330), (255, 255, 255))
        ctext(680, small, font(58, True), (255, 255, 255))
    im.convert("RGB").save(path)


def overlay_image(state):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([0, FACE_H - 3, W, FACE_H + 3], fill=GREEN + (255,))
    if state["bug"]:
        h, a, minute = state["bug"]
        f = font(40)
        x, y = 24, 700
        parts = [("MCI", (108, 171, 221)), (f" {h}-{a} ", (255, 255, 255)), ("CHE", (40, 90, 220))]
        widths = [d.textlength(p, font=f) for p, _ in parts]
        d.rounded_rectangle([x, y, x + sum(widths) + 36, y + 62], 12, fill=(12, 14, 20, 235))
        cx = x + 18
        for (p, c), wd in zip(parts, widths):
            d.text((cx, y + 6), p, font=f, fill=c)
            cx += wd
        if minute:
            mx = x + sum(widths) + 48
            mw = d.textlength(minute, font=f)
            d.rounded_rectangle([mx, y, mx + mw + 28, y + 62], 12, fill=GREEN + (240,))
            d.text((mx + 14, y + 6), minute, font=f, fill=(10, 10, 10))
    cf = font(24, True)
    txt = "Broadcast footage, for analysis"
    d.text((W - 24 - d.textlength(txt, font=cf), 750 if state["bug"] else 700), txt, font=cf, fill=(255, 255, 255, 200))
    if state["var"]:
        s, col = ("VAR CHECK", (150, 60, 220)) if state["var"] == 1 else ("GOAL STANDS", (0, 170, 90))
        f = font(96)
        tw = d.textlength(s, font=f)
        d.rounded_rectangle([(W - tw) / 2 - 40, 1340, (W + tw) / 2 + 40, 1490], 22, fill=col + (240,))
        d.text(((W - tw) / 2, 1350), s, font=f, fill=(255, 255, 255))
    if state["cap"]:
        words, cur = state["cap"]
        f = font(70)
        sp = d.textlength(" ", font=f)
        ws = [d.textlength(w, font=f) for w in words]
        total = sum(ws) + sp * (len(words) - 1)
        if total > W - 120:  # shrink to fit
            f = font(int(70 * (W - 120) / total)); sp = d.textlength(" ", font=f)
            ws = [d.textlength(w, font=f) for w in words]; total = sum(ws) + sp * (len(words) - 1)
        x = (W - total) / 2
        yc = (CAP_Y0 + CAP_Y1) / 2
        d.rounded_rectangle([x - 28, yc - 58, x + total + 28, yc + 58], 18, fill=(10, 10, 12, 225))
        for i, (w, wd) in enumerate(zip(words, ws)):
            bb = d.textbbox((0, 0), w, font=f)
            d.text((x, yc - (bb[1] + bb[3]) / 2), w, font=f, fill=GREEN if i == cur else (255, 255, 255))
            x += wd + sp
    return im


# ---------- footage ----------
def seg_clip(piece, D, out, goal_out):
    folder, t_in, goal, t_out, cx, wms = piece
    src = os.path.join(REC, folder, "video.mp4")
    sw, shh = [int(v) for v in sh(["ffprobe", "-v", "error", "-select_streams", "v", "-show_entries",
                                       "stream=width,height", "-of", "csv=p=0", src]).split(",")[:2]]
    L = t_out - t_in
    if L > D:  # keep the goal: cut lead-in first
        t_in = t_out - D
        if goal is not None and t_in > goal - 1.2:
            t_in = goal - 1.2
        t_out = t_in + D
    elif L < D:  # extend the lead-in from the source
        t_in = max(0.0, t_out - D)
    pad = max(0.0, D - (t_out - t_in))
    g = None if goal is None else goal - t_in
    vf = []
    for x0, y0, x1, y1 in wms:
        X0, Y0 = max(1, int(x0 * sw)), max(1, int(y0 * shh))
        X1, Y1 = min(sw - 2, int(x1 * sw)), min(shh - 2, int(y1 * shh))
        vf.append(f"delogo=x={X0}:y={Y0}:w={X1 - X0}:h={Y1 - Y0}")
    vf += ["fps=30", "crop=iw:ih*0.76:0:ih*0.15", "split[a][b]"]
    fc = (f"[0:v]{','.join(vf)};"
          f"[a]scale={W}:{PANEL_H}:force_original_aspect_ratio=increase,crop={W}:{PANEL_H},boxblur=24:2,eq=brightness=-0.18[bg];"
          f"[b]scale=-2:{FG_H},crop={W}:{FG_H}:'max(0,min(iw-{W},iw*{cx}-{W // 2}))':0[fg];"
          f"[bg][fg]overlay=0:{FG_Y},tpad=stop_mode=clone:stop_duration={pad:.3f},format=yuv420p[v];")
    vol = "0.126" if g is None else f"if(between(t,{g:.3f},{g + 1.2:.3f}),0.398,0.126)"
    fc += f"[0:a]aresample=48000,volume='{vol}':eval=frame,apad[a]"
    sh(["ffmpeg", "-v", "error", "-y", "-ss", f"{t_in:.3f}", "-t", f"{t_out - t_in:.3f}", "-i", src,
        "-filter_complex", fc, "-map", "[v]", "-map", "[a]", "-t", f"{D:.3f}", "-r", "30",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-c:a", "aac", "-ar", "48000", "-ac", "2", out])
    return g


def seg_still(img, D, out):
    sh(["ffmpeg", "-v", "error", "-y", "-loop", "1", "-framerate", "30", "-i", img,
        "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-t", f"{D:.3f}", "-vf", "format=yuv420p",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-c:a", "aac", "-ar", "48000", "-ac", "2",
        "-shortest", out])


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--face", help="Harry's facecam video (its audio becomes the voice and sets every timing)")
    ap.add_argument("--model", default="small.en", help="faster_whisper model")
    ap.add_argument("--out", default=os.path.join(OUT, "v54_facecam_short.mp4"))
    args = ap.parse_args()
    os.makedirs(os.path.join(OUT, "work", "ov"), exist_ok=True)
    work = os.path.join(OUT, "work")

    voice = os.path.join(work, "voice.wav")
    if args.face:
        sh(["ffmpeg", "-v", "error", "-y", "-i", args.face, "-vn", "-ac", "1", "-ar", "24000", voice])
    elif not os.path.exists(voice) or os.path.getmtime(voice) < os.path.getmtime(__file__):
        make_guide_voice(voice)
    vdur = dur(voice)
    toks = caption_tokens()
    cache = voice + ".words.json"
    if os.path.exists(cache) and os.path.getmtime(cache) > os.path.getmtime(voice):
        words = json.load(open(cache))
    else:
        words = transcribe(voice, args.model)
        json.dump(words, open(cache, "w"))
    starts = align(toks, words, vdur)
    total = rf(max(vdur, starts[-1] + 0.5) + 0.8)

    # beat boundaries
    first = {}
    for (li, _, _), s in zip(toks, starts):
        first.setdefault(li, s)
    bstart = [0.0] + [rf(max(0, first[i] - 0.12)) for i in range(1, len(LINES))]
    bend = bstart[1:] + [total]
    print("beats:", [f"{a:.2f}-{b:.2f}" for a, b in zip(bstart, bend)])

    # base panel segments
    segs, goals = [], {}
    c68, c33, cend = (os.path.join(work, n) for n in ("card68.png", "card33.png", "cardend.png"))
    card("68%", "CITY POSSESSION", c68)
    card("MCI 3-3 CHE", "AND STILL ONLY A DRAW", c33, big2="3-3")
    card("3 SHOTS.", "ON TARGET, ALL NIGHT", cend)
    ImageDraw  # noqa
    # card 1: 68% until the word "3-3" in line 0
    t33 = next(s for (li, w, _), s in zip(toks, starts) if li == 0 and w.startswith("3-3"))
    t33 = rf(min(max(t33, 1.0), bend[0] - 0.5))
    for i, (img, D) in enumerate([(c68, t33), (c33, bend[0] - t33)]):
        p = os.path.join(work, f"s0_{i}.mp4"); seg_still(img, D, p); segs.append(p)
    for b in range(1, 8):
        D = rf(bend[b] - bstart[b])
        pieces = CLIPS[b]
        if len(pieces) == 1:
            p = os.path.join(work, f"s{b}.mp4")
            g = seg_clip(pieces[0], D, p, None)
            segs.append(p)
        else:
            D2 = rf(min(pieces[1][3] - pieces[1][1], D - 1.0))
            p1, p2 = os.path.join(work, f"s{b}_a.mp4"), os.path.join(work, f"s{b}_b.mp4")
            seg_clip(pieces[0], rf(D - D2), p1, None)
            g = seg_clip(pieces[1], D2, p2, None)
            g = None if g is None else g + (D - D2)
            segs += [p1, p2]
        goals[b] = None if g is None else bstart[b] + g
        print(f"beat {b + 1}: {D:.2f}s, goal at {goals[b]}")
    p = os.path.join(work, "s8.mp4")
    end_img = os.path.join(work, "cardend2.png")
    card("3 SHOTS.", "CHELSEA, ON TARGET", end_img, big2="3 GOALS.")
    seg_still(end_img, rf(bend[8] - bstart[8]), p); segs.append(p)
    lst = os.path.join(work, "segs.txt")
    open(lst, "w").write("".join(f"file '{s}'\n" for s in segs))
    base = os.path.join(work, "base.mp4")
    sh(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", base])

    # overlay timeline
    events = set([0.0, total] + bstart + [s for s in starts])
    score_ev = []  # (time, (h,a))
    var_ev = []
    for b in range(1, 8):
        sc = LINES[b][2]
        if b == VAR_BEAT and goals[b] is not None:
            v1 = goals[b] + 0.6
            v2 = min(v1 + 1.6, bend[b] - 0.8)
            var_ev = [(v1, v2, 1), (v2, bend[b], 2)]
            score_ev.append((v2, sc)); events.update([v1, v2])
        elif sc:
            gt = goals[b] if goals[b] is not None else bstart[b] + 1.0
            score_ev.append((gt, sc)); events.add(gt)
    ev = sorted(e for e in events if 0 <= e <= total)
    # caption chunks: up to 3 words per chunk within a line
    chunks = []  # (start, words, word starts)
    cur_line, buf = None, []
    for (li, w, _), s in zip(toks, starts):
        if li != cur_line or len(buf) == 3 or (buf and buf[-1][0].endswith((".", ","))):
            if buf: chunks.append(buf)
            buf, cur_line = [], li
        buf.append((w, s))
    chunks.append(buf)

    def state_at(t):
        b = max(i for i in range(len(LINES)) if bstart[i] <= t + 1e-6)
        bug = None
        if 1 <= b <= 7:
            sc = (0, 0)
            for et, s in score_ev:
                if et <= t + 1e-6: sc = s
            bug = (sc[0], sc[1], LINES[b][1])
        var = 0
        for a, z, k in var_ev:
            if a <= t + 1e-6 < z: var = k
        cap = None
        for ch in chunks:
            if ch[0][1] <= t + 1e-6:
                cap = ch
        capst = None
        if cap:
            cur = max(i for i, (_, s) in enumerate(cap) if s <= t + 1e-6)
            capst = (tuple(w.upper() for w, _ in cap), cur)
        return {"bug": bug, "var": var, "cap": capst}

    lines, seen = [], {}
    for a, z in zip(ev, ev[1:]):
        if z - a < 1e-3: continue
        st = state_at(a)
        key = json.dumps(st)
        if key not in seen:
            seen[key] = os.path.join(work, "ov", f"o{len(seen):04d}.png")
            overlay_image(st).save(seen[key], compress_level=1)
        lines.append(f"file '{seen[key]}'\nduration {z - a:.4f}\n")
    lines.append(f"file '{seen[key]}'\n")
    olst = os.path.join(work, "ov.txt"); open(olst, "w").write("".join(lines))
    print(f"{len(seen)} overlay states")

    # face
    if args.face:
        face_in = ["-i", args.face]
        face_f = f"[1:v]fps=30,scale={W}:{FACE_H}:force_original_aspect_ratio=increase,crop={W}:{FACE_H}:(iw-{W})/2:(ih-{FACE_H})*0.3,setsar=1[face]"
    else:
        ph = os.path.join(work, "face_placeholder.png")
        im = Image.new("RGB", (W, FACE_H), (22, 24, 30)); d = ImageDraw.Draw(im)
        f = font(84); s = "HARRY FACECAM"; tw = d.textlength(s, font=f)
        d.text(((W - tw) / 2, FACE_H / 2 - 60), s, font=f, fill=(90, 96, 110)); im.save(ph)
        face_in = ["-loop", "1", "-framerate", "30", "-i", ph]
        face_f = "[1:v]setsar=1[face]"
    fc = (f"{face_f};[0:v]setsar=1[m];[face][m]vstack,format=yuv420p[st];"
          f"[3:v]fps=30,format=rgba[ov];[st][ov]overlay=0:0:eof_action=repeat,format=yuv420p[v];"
          f"[2:a]aresample=48000,pan=stereo|c0=c0|c1=c0,volume=1.0[vo];[0:a]aresample=48000[cr];"
          f"[vo][cr]amix=inputs=2:normalize=0:duration=longest,alimiter=limit=0.95[a]")
    cmd = ["ffmpeg", "-v", "error", "-y", "-i", base] + face_in + ["-i", voice, "-f", "concat", "-safe", "0", "-i", olst,
           "-filter_complex", fc, "-map", "[v]", "-map", "[a]", "-t", f"{total:.3f}", "-r", "30",
           "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-c:a", "aac", "-b:a", "192k",
           "-movflags", "+faststart", args.out]
    sh(cmd)

    # contact sheet: 12 evenly spaced frames
    sheet = args.out.replace(".mp4", "_sheet.jpg")
    n = 12
    fr = []
    for i in range(n):
        t = total * (i + 0.5) / n
        pth = os.path.join(work, f"sheet_{i}.jpg")
        sh(["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.2f}", "-i", args.out, "-frames:v", "1", "-vf", "scale=360:640", pth])
        fr.append((t, pth))
    sim = Image.new("RGB", (360 * 6, 680 * 2), (0, 0, 0)); d = ImageDraw.Draw(sim)
    for i, (t, pth) in enumerate(fr):
        x, y = (i % 6) * 360, (i // 6) * 680
        sim.paste(Image.open(pth), (x, y + 40)); d.text((x + 8, y + 4), f"{t:.1f}s", font=font(28), fill=(255, 255, 0))
    sim.save(sheet, quality=88)
    print(json.dumps({"out": args.out, "seconds": round(dur(args.out), 2), "sheet": sheet}))


if __name__ == "__main__":
    main()
