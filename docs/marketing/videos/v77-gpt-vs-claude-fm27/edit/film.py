"""v77: the renderer. A timeline -> pictures and sound. Run through cut.py.

Each clip becomes its own small mp4, kept under the name of what is in it, so a small change only redraws the clips it touches.
The picture changes a quarter of a second before the voice does when we leave a spoken line (house rule), and captions run on the cut's
own clock from the words he really said."""
import copy, glob, hashlib, json, os, subprocess, time
import cv2, numpy as np
import cards, hear, sound
from cards import NAME, card_sounds, draw_card, is_gap, other
from hear import lay, level, norm, said, script_tokens, words
from look import *            # noqa: F401,F403
from facecam_fx import Writer
EARLY = .25                                                          # the next picture comes this long before he stops
CODE = hashlib.md5(b"".join(open(os.path.join(HERE, f), "rb").read() for f in ("film.py", "cards.py", "look.py"))).hexdigest()[:8]
VIEWS = dict(cam=[1440, 810, 480, 270], claude=[0, 400, 960, 540], chatgpt=[960, 270, 960, 540], wide=[118, 200, 1683, 880], game=[0, 0, 1920, 1080])


# ------------------------------------------------------------------ pictures out of a raw file
class Frames:
    """Pictures from second `a` of a file on, 30 a second (or sped up). Runs out = the last one stays."""
    def __init__(self, path, a, n, speed=1.0, w=W, h=H, box=None, fps=FPS):
        keys = speed > 12; vf = [f"setpts=(PTS-STARTPTS)/{speed}", f"fps={fps}"] + ([f"crop={box[2]}:{box[3]}:{box[0]}:{box[1]}"] if box else []) + [f"scale={w}:{h}:force_original_aspect_ratio=increase:flags=area", f"crop={w}:{h}"]
        cmd = ["ffmpeg", "-v", "error", "-threads", "2"] + (["-skip_frame", "nokey"] if keys else []) + ["-ss", f"{max(0, a):.3f}", "-t", f"{n / fps * speed + max(.2, speed * .1):.3f}", "-i", path, "-an", "-vf", ",".join(vf), "-frames:v", str(n), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"]
        self.p = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, bufsize=w * h * 3); self.w, self.h, self.last, self.path = w, h, None, path
    def next(self):
        b = self.p.stdout.read(self.w * self.h * 3)
        if len(b) == self.w * self.h * 3: self.last = np.frombuffer(b, np.uint8).reshape(self.h, self.w, 3)
        if self.last is None: raise SystemExit(hear.cannot(self.path, self.p.stderr.read().decode() or "no picture came out"))
        return self.last
    def close(self): self.p.stdout.close(); self.p.kill(); self.p.wait(); self.p.stderr.close()


class Footage:
    """What a card may show behind itself: his game, the two games side by side, the sound wave of the computer voice."""
    def __init__(self, film, clip, t0, n): self.f, self.c, self.t0, self.n, self.src, self.cur = film, clip, t0, n, {}, {}; self.k = 0
    def _get(self, key, spot, w, h, box=None):
        if key not in self.src:
            file, s = spot; self.src[key] = Frames(self.f.path(file), s + max(0, self.t0), self.n + 2, w=w, h=h, box=box or self.f.view["game"]); self.cur[key] = (-1, None)
        if self.cur[key][0] != self.k: self.cur[key] = (self.k, self.src[key].next())
        return self.cur[key][1]
    def skip(self): [self.src[k].next() for k in self.src if self.cur[k][0] != self.k]
    def bg(self, t): return self._get("bg", self.c["behind"], 480, 270) if self.c.get("behind") else None
    def game(self, ai, t):
        who = self.f.R.get("ladder_first"); spot = None if is_gap(who) else self.f.look.get("first" if ai == who else "second"); return self._get(ai, spot, W, H) if spot else np.full((H, W, 3), PANEL, np.uint8)
    def goal(self, ai, t):
        """The moment of a goal, cut to a tall half picture that never has his camera in it."""
        who = self.f.R.get("ladder_first"); s = None if is_gap(who) else (self.c.get("spots") or {}).get("first" if ai == who else "second"); return self._get("goal " + ai, s[:2], 958, H, [s[2], 0, 718, 810]) if s else np.full((H, 958, 3), PANEL, np.uint8)
    def wave(self, t):
        x = self.f.voice.get(self.c["file"]); n = 48
        if x is None: return [0.0] * n
        i = int(t * 100); r = [float(x[j]) if 0 <= j < len(x) else 0.0 for j in range(i - n // 2, i + n // 2)]; return r
    def close(self): [s.close() for s in self.src.values()]


class Film:
    def __init__(self, tl, day, R, draft=False):
        self.tl, self.day, self.R, self.draft = tl, day, R, draft; self.files = {f["id"]: f for f in day["files"]}; self.view = {**VIEWS, **(day.get("screen") or {})}; self.test = bool(tl.get("test") or R.test or day["test"]); self.look = tl.get("look") or {}
        self.voice, self.notes = {}, []; C = [copy.deepcopy(c) for c in tl["clips"] if not c.get("skip")]; f = 0
        for c in C:
            if (c.get("file") or "").startswith("computer-"): self._computer(c)
            c["n"] = max(1, round(c["secs"] * FPS)); c["f0"] = f; f += c["n"]
        self.C, self.frames = C, f; prev = None
        for c in C:
            new = prev and (c["show"] != prev["show"] or c.get("file") != prev.get("file") or (c.get("card") or {}).get("name") != (prev.get("card") or {}).get("name")); spoken = prev and not prev.get("quiet") and prev["show"] not in ("lapse", "missing") and not prev.get("keep")
            c["early"] = round(EARLY * FPS) if new and spoken and prev["n"] > 24 and c["show"] != "face" and c["n"] > 12 and not (c.get("card") or {}).get("into") else 0; prev = c
        self._captions()
    def path(self, fid): return self.files[fid]["path"]
    def _computer(self, c):
        """The computer voice for a last message: made once, its length sets the clip, its real words light up."""
        ai = c["file"].split("-")[1]; msg = self.R.get(f"last_message.{ai}.read_out")
        if is_gap(msg): c["secs"] = 6.0; return
        h = hashlib.md5(msg.encode()).hexdigest()[:8]; folder = os.path.join(MEDIA, "test" if self.test else "work", "voice"); wav = sound.computer_voice(msg, os.path.join(folder, f"{ai}-{h}.wav")); x = sound.read(wav); c["wav"] = wav; lead = .55
        W_ = words(dict(id=f"computer-{ai}-{h}", path=wav), self.test); c["card"].setdefault("at", {})["words"] = [round(lead + t, 2) for t in word_times(msg, W_, len(x) / sound.SR)]; c["lead"] = lead; c["secs"] = round(lead + len(x) / sound.SR + .7, 2)
        n = sound.SR // 100; e = np.sqrt((x[:len(x) // n * n].reshape(-1, n) ** 2).mean(1)); e = np.convolve(e, np.ones(3) / 3, "same"); self.voice[c["file"]] = np.r_[np.zeros(int(lead * 100)), np.clip(e / (np.percentile(e, 97) + 1e-6), 0, 1) ** .8]
    def show_cam(self, c):
        """Is his camera in the bottom right corner of this picture?"""
        return c["show"] in ("screen", "lapse") or c["show"] == "card" and c.get("cam") is not False and c.get("file") in self.files and self.files[c["file"]]["kind"] in ("screen", "face")
    def _captions(self):
        """Every word he says in the cut, on the cut's clock, in chunks of one or two lines."""
        run = []; last = None; P = {l["k"]: l["t"] for l in json.load(open(os.path.join(HERE, "..", "kit", "prompter.json")))}
        for c in self.C:
            ok = c.get("file") in self.files and not c.get("quiet") and c.get("captions") is not False and c.get("speed", 1) == 1 and c["show"] not in ("lapse", "missing")
            if ok:
                heard = hear.inside(self.files[c["file"]], self.test, c["from"], c["from"] + c["secs"]); text = P.get(c.get("line"), "") or (hear.nearest(heard, [P["C1"], P["C3"]]) if c.get("line") == "check-in" else "")
                new = (c.get("line"), c.get("says")) != last; last = (c.get("line"), c.get("says"))
                for i, (w, a, b) in enumerate(hear.fixed(hear.spelled(heard, text), c.get("fix"))):
                    if new and not i: w = w[:1].upper() + w[1:]                              # a cut that drops "Right," still starts with a capital letter
                    s = c["f0"] / FPS - c["from"]; run.append([w, max(a + s, c["f0"] / FPS), min(b + s, (c["f0"] + c["n"]) / FPS), c["file"] if c["show"] == "judge" else "Harry"])
        self.words = run; self.chunks = caption_chunks(run) if run else []
        for k in self.chunks:
            near = [c for c in self.C if c["f0"] / FPS - EARLY < k["t1"] and (c["f0"] + c["n"]) / FPS > k["t0"]]; k["cx"] = 684 if any(self.show_cam(c) for c in near) else 960
    def now(self, t):
        for k in self.chunks:
            if k["t0"] - .02 <= t < k["t1"]: return k
    def who(self, x):
        if x in ("first", "second"): f = self.R.get("ladder_first"); return f if is_gap(f) else f if x == "first" else other(f)
        return x
    def options(self, card):
        o = dict(card.get("with") or {})
        if "ai" in o: o["ai"] = self.who(o["ai"])
        if "done" in o: o["done"] = {self.who(k): v for k, v in o["done"].items() if not is_gap(self.who(k))}
        return o

    # ---- one clip
    def clip_key(self, c, nxt):
        t0, t1 = c["f0"] / FPS - .5, (c["f0"] + c["n"]) / FPS + .1; caps = [[k["cx"], round(k["t0"] - t0, 2), round(k["t1"] - t0, 2), [[w[0], round(w[1] - t0, 2), round(w[2] - t0, 2)] for ln in k["lines"] for w in ln]] for k in self.chunks if k["t1"] > t0 and k["t0"] < t1]
        x = {k: v for k, v in c.items() if k not in ("f0", "why", "says", "part", "part_target")}; f = self.files.get(c.get("file")) or {}
        return hashlib.md5(json.dumps([x, nxt, caps, self.R.d, str(self.R.series()), self.look, self.view, f.get("path", "").split("?")[0], f.get("secs"), self.test, self.draft, CODE], sort_keys=True, default=str).encode()).hexdigest()[:16]
    def paint(self, c, only=None):
        """The finished pictures of one clip, one by one. only = just that one (counted from the clip's first picture)."""
        last = None; i = self.C.index(c); nxt = self.C[i + 1]["early"] if i + 1 < len(self.C) else 0; n = c["n"] + c["early"] - nxt; k0 = only or 0; t0 = (k0 - c["early"]) / FPS; m = n - k0 if only is None else 1
        show, f = c["show"], self.files.get(c.get("file")); card = c.get("card"); src = cam = None; X = Footage(self, c, t0 + (card or {}).get("into", 0), m); speed = c.get("speed", 1.0); trio = None
        if show in ("screen", "lapse", "face", "judge"): src = Frames(f["path"], c["from"] + t0 * speed, m, speed)
        if show == "card" and self.show_cam(c): cam = Frames(f["path"], c["from"] + t0, m, w=CAM[2], h=CAM[3], box=self.view["cam"] if f["kind"] == "screen" else None)
        if show == "trio": trio = [Frames(self.path(j[0]), j[1] + max(0, t0), m, w=638, h=H, box=self.files[j[0]].get("face")) for j in c.get("judges") or []]
        try:
            for k in range(k0, k0 + m):
                t = (k - c["early"]) / FPS; T = c["f0"] / FPS + t; X.k = k
                if self.draft and only is None and (k - k0) % 2:                         # a draft draws every second picture and shows it twice: half the time, the same length
                    [s.next() for s in [src, cam] + (trio or []) if s]; X.skip(); yield last; continue
                if show == "missing": cv = self.slate(c)
                elif show == "face": cv = Canvas(self.face(src.next(), c, t, i))
                elif show == "judge": cv = Canvas(src.next().copy())
                elif show == "trio": cv = self.trio(trio)
                elif show in ("screen", "lapse"): cv = self.screen(src.next(), c, t)
                else:
                    ct = max(0.0, card.get("into", 0) + t); bg = X.bg(ct); cv = Canvas(backdrop(bg).copy() if bg is not None else None); draw_card(card["name"], cv, ct, self.R, X, card.get("at"), **self.options(card))
                    if cam: webcam(cv, cam.next())
                for o in c.get("over") or []: self.over(cv, o, t, c)
                ch = self.now(T)
                if ch: draw_caption(cv, ch, T, ch["cx"], ahead=not card or card["name"] not in ("season", "reveal", "final"))
                last = finish(cv, self.test); yield last
        finally: [s.close() for s in [src, cam, X] + (trio or []) if s]
    def face(self, im, c, t, i):
        """His face, full picture. Every second piece sits 12% closer, so a cut inside a line looks meant."""
        z = 1.0 + .012 * t; odd = c.get("closer")
        if odd is None: odd = sum(x["show"] == "face" for x in self.C[:i]) % 2
        z *= 1.12 if odd else 1.0; w, h = W / z, H / z; return crop(im, ((W - w) / 2, (H - h) * .38, w, h), W, H)
    def screen(self, im, c, t):
        clock = c.get("clock"); Z = c.get("zoom"); v = self.view
        if not clock and not Z: cv = Canvas(im.copy()); return cv
        area = (0, BAR_H, W, H - BAR_H) if clock else (0, 0, W, H); wide = v["wide"] if clock else [0, 0, 1920, 1080]; rect = lambda n: wide if n == "wide" else [*(v[n] if isinstance(n, str) else n)[:3], (v[n] if isinstance(n, str) else n)[2] * area[3] / area[2]]
        r = rect("wide")
        for at, n in Z or []: u = smooth(t, at, .3) if at > 0 else 1.0; q = rect(n); r = [a + (b - a) * u for a, b in zip(r, q)]
        cv = Canvas(); cv.image(crop(im, r, area[2], area[3]), area[0], area[1]); x, y, w, h = v["cam"]; webcam(cv, im[y:y + h, x:x + w])
        if clock:
            rnd, left = clock[0], clock[1] - t * c.get("speed", 1.0); full = [60, 30, 30][rnd - 1]; done = {ai: self.R.get(f"minutes.{ai}.{rnd - 1}") for ai in AI}; cards.clock_bar(cv, rnd, full, left, done); sp = c.get("speed", 1.0)
            for ai, mn in done.items():
                if not is_gap(mn) and mn < full: at = (clock[1] - (full - mn) * 60) / sp; (cards.done_tag(cv, ai, mn, t, at) if at <= t < at + 2.0 and at > -2.0 else None)
        return cv
    def trio(self, src):
        cv = Canvas()
        for j in range(3):
            if j < len(src): cv.image(src[j].next(), j * 641, 0)
            else: cv.gap(j * 641, 0, 638, H, f"judge {j + 1}")
        return cv
    def slate(self, c):
        cv = Canvas(np.full((H, W, 3), (54, 56, 62), np.uint8)); cv.gap(60, 60, 1800, 200); cv.label(f"MISSING: {c.get('key', '')}", 960, 104, 84, INK, WHITE, "m"); ws = c.get("says", "").split(); size, L = cards.fit_block(ws, 1700, 440, 72)
        for r, ln in enumerate(L): cv.text(" ".join(ws[k] for k in ln), 110, 340 + (r + .5) * size * 1.3, size, WHITE, SB)
        return cv
    def over(self, cv, o, t, c):
        n = o["name"]; ai = self.who(o.get("ai"))
        if n in ("corner", "stamp", "whose") and is_gap(ai): cv.gap(1316, 24, 580, 120, "whose game") if n != "stamp" else None; return
        if n == "corner": cards.corner_board(cv, t, self.R, ai, o["n"], o.get("passed_at"))
        elif n == "stamp": cards.big_stamp(cv, t, self.R, ai, o["n"], o["at"])
        elif n == "round": cards.round_tag(cv, t, ai, o["n"])
        elif n == "whose": cv.gap(60, 40, 560, 96, "whose game") if ai is None else cv.label(f"{NAME[ai]}'S GAME", 60, 40, 66, AI[ai], INK) if not any(q["name"] == "corner" for q in c["over"]) else None
        elif n == "rounds": draw_card("rounds", cv, t, self.R, None, dict(on=o["on"]))
        elif n == "judge": cards.judge_tag(cv, t, self.R, o["j"])
        elif n == "then": cv.label(o["text"], 60, 40, 66)
        elif n == "panel":                                                                # the judges' names over their three faces
            for j, at in enumerate(o["on"]):
                s = slam(t, at); nm = cards._judge(self.R, j); x = j * 641 + 319
                if s: cv.gap(x - 230, 40, 460, 112, f"judge {j + 1}") if is_gap(nm) else cv.label(nm, x, 40, 84, a="m", scale=s, fit=520)
        elif n == "names":
            for j, at in enumerate(o["on"]):
                s = slam(t, at); nm = cards._judge(self.R, j)
                if s: cv.gap(60, 220 + j * 150, 420, 112, f"judge {j + 1}") if is_gap(nm) else cv.label(nm, 60, 220 + j * 150, 84, scale=s)

    def moving(self, c):
        """How much of the game picture changes during a clip (0 = a still menu). His camera is left out."""
        f = self.files[c["file"]]; got = []
        for u in (.1, .5, .9):
            r = Frames(f["path"], c["from"] + u * c["secs"] * c.get("speed", 1), 1, w=192, h=108); got.append(cv2.cvtColor(r.next(), cv2.COLOR_RGB2GRAY).astype(int)); r.close()
        x, y = self.view["cam"][0] // 10, self.view["cam"][1] // 10; m = np.ones((108, 192), bool); m[y:, x:] = False; return float(max((np.abs(a - b)[m] > 14).mean() for a, b in zip(got, got[1:])))

    # ---- everything
    def pictures(self, out, clips=None):
        folder = os.path.join(MEDIA, "test" if self.test else "work", "clips"); os.makedirs(folder, exist_ok=True); lst, t0, made, todo = [], time.time(), 0, clips or self.C
        for j, c in enumerate(todo):
            i = self.C.index(c); nxt = self.C[i + 1]["early"] if i + 1 < len(self.C) else 0; f = os.path.join(folder, self.clip_key(c, nxt) + ".mp4"); lst.append(f)
            if os.path.exists(f): continue
            if os.statvfs(MEDIA).f_bavail * os.statvfs(MEDIA).f_frsize < 700e6: raise SystemExit("Stopped: less than 700 MB of disk left.")
            size = (W // 2, H // 2) if self.draft else (W, H); tmp = f[:-4] + ".part.mp4"
            with Writer(tmp, *size, FPS, crf=24 if self.draft else 19) as wr:
                was = small = None
                for a in self.paint(c):
                    if self.draft: small = small if a is was else cv2.resize(a, size, interpolation=cv2.INTER_AREA); was = a
                    wr.write(small if self.draft else a); made += 1
            os.replace(tmp, f); print(f"  clip {j + 1} of {len(todo)}  {c['part']:9} {c['show']:7} {c.get('line') or '':9} {c['n'] / FPS:5.1f} s   ({time.time() - t0:.0f} s gone, {made / max(.1, time.time() - t0):.0f} pictures a second)", flush=True)
        L = out + ".txt"; open(L, "w").write("".join(f"file '{f}'\n" for f in lst)); subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", L, "-c", "copy", out], check=True); os.remove(L); return lst
    def gain(self, fid):
        """Every microphone brought to the same voice level."""
        f = self.files[fid]; lv = level(f, self.test); W_ = words(f, self.test); v = np.concatenate([lv[int(a * 100):int(b * 100) + 1] for _, a, b in W_]) if W_ else lv; return 10 ** (float(np.clip(-21 - np.percentile(v, 70), -15, 24)) / 20)
    def room(self, fid):
        """Half a second of his quiet room, to sit under the gaps (true silence sounds like a fault)."""
        f = self.files[fid]; lv = level(f, self.test); n = 50
        if len(lv) < n + 10: return np.zeros(sound.SR // 2, np.float32)
        m = np.convolve(lv, np.ones(n) / n, "valid"); m[m < -85] = 0; a = int(np.argmin(m)) / 100; return sound.read(f["path"], a, .5, chain=hear.VOICE)
    def sound(self, out, clips=None):
        SR = sound.SR; n = lambda f: round(f * SR / FPS); C = clips or self.C; base = C[0]["f0"]; total = n(C[-1]["f0"] + C[-1]["n"] - base); voice = np.zeros(total + SR, np.float32); fx = np.zeros(total + SR, np.float32); music = np.zeros((total + SR, 2), np.float32); G, rooms = {}, {}; last_room = None
        for c in C:
            p, d = n(c["f0"] - base), n(c["n"]); f = c.get("file")
            if c.get("wav"): x = sound.read(c["wav"]); x = x * (10 ** (-21 / 20) / (np.percentile(np.abs(x), 90) + 1e-6)) * 1.1; a = p + int(c["lead"] * SR); voice[a:a + len(x)] += x[:max(0, len(voice) - a)]; continue
            if f in self.files:
                if f not in G: G[f] = self.gain(f)
                if not c.get("quiet") and c["show"] not in ("lapse", "trio-silent"): x = sound.edges(sound.read(self.path(f), c["from"], d / SR, chain=hear.VOICE))[:d] * G[f]; voice[p:p + len(x)] += x; last_room = f; continue
                last_room = f
            if last_room and c["show"] != "missing":
                if last_room not in rooms: rooms[last_room] = self.room(last_room) * G[last_room]
                r = rooms[last_room]; k = -(-d // len(r)); x = np.concatenate([r if q % 2 else r[::-1] for q in range(k)])[:d].copy(); voice[p:p + d] += sound.edges(x)
        for at, s in self.effects():
            p = int((at - base / FPS) * SR)
            if 0 <= p < total: x = sound.effect(s) * sound.GAIN[s]; x = x[:len(fx) - p]; fx[p:p + len(x)] += x
        e = np.sqrt(np.convolve(voice[::48] ** 2, np.ones(60) / 60, "same")); talk = np.convolve((e > 10 ** (-38 / 20)).astype(np.float32), np.ones(500) / 500, "same"); under = np.interp(np.arange(len(voice)), np.arange(len(e)) * 48, 1 - .55 * np.clip(talk * 1.6, 0, 1)).astype(np.float32)
        i = 0
        while i < len(C):
            j = i
            while j + 1 < len(C) and C[j + 1].get("music") == C[i].get("music"): j += 1
            if C[i].get("music"):
                a, b = n(C[i]["f0"] - base), n(C[j]["f0"] + C[j]["n"] - base); m = sound.music(C[i]["music"], (b - a) / SR); m = m * (10 ** (-27 / 20) / (np.sqrt((m ** 2).mean()) + 1e-6)); music[a:a + len(m)] += sound.edges(m.copy(), .5) * under[a:a + len(m), None]
            i = j + 1
        mix_ = (voice + fx)[:, None] + music; raw = out + ".raw.wav"; import soundfile as sf; sf.write(raw, mix_[:total], SR, subtype="FLOAT")
        lufs, _ = sound.loudness(raw); g = min(30.0, -14 - lufs) if lufs > -60 else 0; lim = "alimiter=limit=0.84:attack=3:release=80:level=false"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", f"volume={g:.2f}dB,{lim}", "-ar", str(SR), out], check=True); os.remove(raw); return g
    def effects(self):
        """[(second on the cut, effect)]: only where something lands on screen."""
        out = []
        for c in self.C:
            t0 = c["f0"] / FPS; end = c["n"] / FPS; card = c.get("card"); o = self.options(card) if card else {}
            if c["show"] == "card" and not is_gap(o.get("ai", "")): i = card.get("into", 0); out += [(t0 + a - i, s) for a, s in card_sounds(card["name"], self.R, card.get("at"), **o) if a is not None and -.01 <= a - i < end]
            for q in c.get("over") or []:
                if q["name"] == "stamp": out.append((t0 + q["at"], "stamp"))
                if q["name"] == "round": out.append((t0, "tick"))
                if q["name"] in ("rounds", "names"): out += [(t0 + a, "stamp") for a in q["on"] if 0 <= a < end]
        return sorted(out)
    def make(self, out, clips=None):
        t0 = time.time(); os.makedirs(os.path.dirname(out), exist_ok=True); lst = self.pictures(out + ".v.mp4", clips); t1 = time.time(); g = self.sound(out + ".a.wav", clips); t2 = time.time()
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", out + ".v.mp4", "-i", out + ".a.wav", "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out], check=True); os.remove(out + ".v.mp4"); os.remove(out + ".a.wav"); lufs, peak = sound.loudness(out)
        print(f"Pictures {t1 - t0:.0f} s, sound {t2 - t1:.0f} s. {sum(c['n'] for c in clips or self.C) / FPS:.1f} s long, {os.path.getsize(out) / 1e6:.0f} MB, loudness {lufs:.1f} LUFS, peak {peak:.1f} dB.\n{out}"); return lst


def word_times(text, W_, length):
    """When each word of a known text is heard, from the word finder. A word it missed gets a time in between."""
    T, idx = said(W_); L = text.split(); out, k = [], 0; m = lay(text, T, 0, len(T) - 1) if T else []
    for w in L:
        n = len(script_tokens(w)); hit = next((q for q in m[k:k + n] if q[1] is not None), None); out.append(W_[idx[hit[1]]][1] if hit else None); k += n
    known = [(i, t) for i, t in enumerate(out) if t is not None] or [(0, 0.0), (len(L), length)]; x = np.interp(range(len(L)), [i for i, _ in known], [t for _, t in known]); return [round(float(v), 2) for v in np.maximum.accumulate(x)]
