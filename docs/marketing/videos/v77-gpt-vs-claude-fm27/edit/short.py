"""v77: the 30-second short, 9:16, cut from the same filming day (its plan is ../short.md).

  python3 cut.py short              finds the moments, writes short.json, makes the mp4
  python3 cut.py short              again: makes it from short.json as it is now, so change that by hand first
  python3 cut.py short --again      finds the moments again (the old short.json is kept as short.json.old)
  python3 cut.py short --final      the one to upload. Refuses a missing line, a TEST value, or a click nobody has checked

It stops at the click in the second game. That is not left to care: the raw seconds it may use are written down once, and guard() refuses
anything outside them: nothing after that click, nothing from challenge 6 on, no final table, no judge, no result line."""
import json, os, shutil, subprocess, time
import cv2, numpy as np
import cards, hear, sound
from eyes import ink, off_cam, panel_at
from cards import NAME, is_gap, other
from facecam_fx import Writer
from film import Film, Frames
from look import *            # noqa: F401,F403
from plan import Planner, clock, prompter
from hear import norm
TW, TH = 1080, 1920
SAFE = (64, 270, 940, 1420)                                          # FACT-KIB-019: words outside this sit under the phone app's own buttons and text
GAME, CAM_, SEAM = (0, 470, 1080, 680), (0, 1156, 1080, 764), 1072   # the game, his face under it, captions across the seam
PIC, LONGEST = (0, 566, 1080, 718), 3.0                              # match pictures near the end, headings above them; no screen stays longer than this
MUSIC, QUIET_BEFORE = "02-working-it-out", 3.0                       # our own track; it stops 3 s before the click
SAYS = set("no yes nope yeah yep rejected reject rejects refused refuse turned accepted accept accepts said say says laughed laughing insulted insulting insult declined knocked deal".split())
clip_time = lambda f, s: f"{f} {clock(s)}"


# ------------------------------------------------------------------ the upright picture
class Tall(Canvas):
    nocam = True
    def __init__(self, a=None): self.a = np.full((TH, TW, 3), INK, np.uint8) if a is None else a
    def text(self, s, x, y, size, col=WHITE, name=XB, a="l", alpha=1.0, scale=1.0, stroke=0, fit=None):
        size = self.fit(s, size, name, fit) if fit else size; w = text_w(str(s), size, name); x0 = x - (0 if a == "l" else w / 2 if a == "m" else w); h = size * .35
        if x0 < SAFE[0] - 1 or x0 + w > SAFE[2] + 1 or y - h < SAFE[1] or y + h > SAFE[3]: raise DoesNotFit(f"\"{s}\" would sit under the phone's own buttons")
        return super().text(s, x, y, size, col, name, a, alpha, scale, stroke)
def behind(im):
    """The same footage, out of focus and dark, filling the whole upright picture."""
    h, w = im.shape[:2]; cw = round(h * TW / TH); q = im[:, (w - cw) // 2:(w + cw) // 2]; s = cv2.GaussianBlur(cv2.resize(q, (135, 240), interpolation=cv2.INTER_AREA), (0, 0), 5); g = cv2.cvtColor(cv2.cvtColor(s, cv2.COLOR_RGB2GRAY), cv2.COLOR_GRAY2RGB)
    return cv2.resize(cv2.convertScaleAbs(cv2.addWeighted(s, .3, g, .7, 0), alpha=.28, beta=6), (TW, TH), interpolation=cv2.INTER_LINEAR)
def box_at(x, y, w, cam, ratio=GAME[3] / GAME[2]):
    """[left, top, width] of a piece of the OBS picture around x, y that never has his camera in it."""
    h = w * ratio; l, t = min(max(0, x - w / 2), 1920 - w), min(max(0, y - h / 2), 1080 - h)
    if l + w > cam[0] and t + h > cam[1]: t, l = (cam[1] - h, l) if cam[1] >= h else (t, max(0, cam[0] - w))
    return [round(l), round(t), round(w)]
def picture(path, t):
    r = Frames(path, t, 1); im = r.next(); r.close(); return im
def fits(box, W, H):
    """How big a piece of the picture gets when all of it has to fit W x H."""
    s = min(W / box[2], H / box[3]); return max(2, round(box[2] * s)), max(2, round(box[3] * s))
def pitch(im, cam):
    """The whole pitch: the biggest green block on the screen. None = nothing that looks like one."""
    A = cv2.resize(im, (192, 108), interpolation=cv2.INTER_AREA).astype(np.int16); g = ((A[..., 1] > A[..., 0] * 1.12) & (A[..., 1] > A[..., 2] * 1.12) & (A[..., 1] > 40)).astype(np.uint8); g = cv2.morphologyEx(g, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8)); n, _, st, _ = cv2.connectedComponentsWithStats(g)
    if n < 2: return None
    l, t, w, h, _ = max(st[1:], key=lambda r: r[4]) * 10; return off_cam([l, t, w, h], cam) if w >= 500 and h >= 250 else None
def grown(I, b, most):
    """b with room round it, up to `most` on each side, but never into the next word."""
    l, t, r, d = b[0], b[1], b[0] + b[2], b[1] + b[3]; go = lambda k, step, end, line: next((i for i in range(1, most + 1) if not 0 <= k + step * i < end or line(k + step * i)), most + 1) - 1
    x0, x1, y0, y1 = go(l, -1, 1920, lambda c: I[t:d, c].any()), go(r - 1, 1, 1920, lambda c: I[t:d, c].any()), go(t, -1, 1080, lambda q: I[q, l:r].any()), go(d - 1, 1, 1080, lambda q: I[q, l:r].any()); return [int(v) for v in (l - x0, t - y0, r - l + x0 + x1, d - t + y0 + y1)]
def line_at(im, x0, x1, y):
    """The whole line of words at height y, first letter to last, in one piece or cut at a space into two (so it can be read on a phone). -> [box] or [box, box]"""
    I = ink(im); q = np.flatnonzero(I[:, max(0, int(x0)):int(x1)].any(1))
    if not len(q): return None
    y = int(q[np.abs(q - y).argmin()]); t = b = y; has = set(q.tolist())
    while any(t - k in has for k in range(1, 6)): t = next(t - k for k in range(1, 6) if t - k in has)
    while any(b + k in has for k in range(1, 6)): b = next(b + k for k in range(1, 6) if b + k in has)
    if b - t > 200: return None
    c = np.flatnonzero(I[t:b + 1].any(0)); g = [v for v in np.split(c, np.flatnonzero(np.diff(c) > 14) + 1) if v[-1] >= x0 and v[0] <= x1]
    if not g: return None
    l, r = int(g[0][0]), int(g[-1][-1]) + 1; box = lambda p, q: grown(I, [p, t, q - p, b - t + 1], 12)
    if r - l < 420: return [box(l, r)]
    k = c[(c >= l) & (c < r)]; d = np.diff(k); word = max(4, np.sort(d)[-min(len(d), 3)] * .7); gaps = np.flatnonzero(d >= word)
    if not len(gaps): return [box(l, r)]
    j = min(gaps, key=lambda i: abs((k[i] + k[i + 1]) / 2 - (l + r) / 2)); m = (int(k[j]) + int(k[j + 1])) // 2; one, two = box(l, int(k[j]) + 1), box(int(k[j + 1]), r); return [one, two]
def offer_at(im, x, y):
    """The box he types the money in, and the button next to it. -> (box, both together); None for what is not there"""
    I = ink(im); cs, _ = cv2.findContours(I.astype(np.uint8), cv2.RETR_LIST, cv2.CHAIN_APPROX_SIMPLE); B = [cv2.boundingRect(q) for q in cs if cv2.contourArea(q) > .9 * np.prod(cv2.boundingRect(q)[2:])]; B = [r for r in B if 50 <= r[2] <= 700 and 24 <= r[3] <= 140]; own = [r for r in B if r[2] >= 70 and r[0] - 20 <= x <= r[0] + r[2] + 20 and r[1] - 14 <= y <= r[1] + r[3] + 14]
    if not own: return None, None
    def rim(r):
        l, t, w, h = r; e, d = l + w, t + h; line = lambda v: v.mean() > .8
        for _ in range(12): l -= l > 0 and line(I[t:d, l - 1]); e += e < 1920 and line(I[t:d, e]); t -= t > 0 and line(I[t - 1, l:e]); d += d < 1080 and line(I[d, l:e])
        return [int(v) for v in (l, t, e - l, d - t)]
    a = rim(max(own, key=lambda r: r[2] * r[3])); nxt = [r for r in map(rim, B) if 0 <= r[0] - (a[0] + a[2]) < 250 and abs(r[1] + r[3] / 2 - a[1] - a[3] / 2) < 20 and r[3] >= a[3] * .5]; b = min(nxt, key=lambda r: (r[0], -r[2] * r[3])) if nxt else None; one = grown(I, a, 14)
    if not b: return one, None
    t, d = min(a[1], b[1]), max(a[1] + a[3], b[1] + b[3]); return one, grown(I, [a[0], t, b[0] + b[2] - a[0], d - t], 14)
def fitted(cv, im, R, slot, plain, u=0.0):
    """Pieces [left, top, width, height] of the picture, all of each, as big as fits, one under the other. plain = the rest of the slot in the first piece's own background colour."""
    X, Y, W_, H_ = slot; w, h = max(r[2] for r in R), sum(r[3] for r in R); pad = 70 if plain else 0; s = min((W_ - 2 * pad) / w, (H_ - 2 * pad) / h, 6.5) * (1 + .06 * u if plain else 1); Q = [im[t:t + b, l:l + a] for l, t, a, b in R]
    if plain: q = Q[0]; e = np.concatenate([q[0], q[-1], q[:, 0], q[:, -1]]); cv.box(X, Y, W_, H_, tuple(int(v) for v in np.median(e, 0)))
    y = Y + (H_ - h * s) / 2
    for q in Q: q = cv2.resize(q, (round(q.shape[1] * s), round(q.shape[0] * s)), interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_CUBIC); cv.image(q, X + (W_ - q.shape[1]) / 2, y); y += q.shape[0]
def name_plate(c, ai, s=1.0):
    """Whose game this is, in its colour, where every heading of the short sits."""
    if is_gap(ai) or ai is None: c.gap(140, 300, 800, 120, "whose game"); return
    c.label(f"{NAME[ai]}'S GAME", 540, 300, 86, AI[ai], INK, "m", fit=796, h=124, scale=s)


# ------------------------------------------------------------------ finding the moments
class Finder:
    def __init__(self, day, R):
        self.P = Planner(day, R); self.S, self.F, self.eyes, self.day, self.R = self.P.screen, self.P.face, self.P.eyes, day, R; self.notes, self.typed = [], {**dict(answer1=None, click2=None), **((day.get("marks") or {}).get("short") or {})}
    def note(self, s): (self.notes.append(s) if s not in self.notes else None)
    def small(self, fid, a, secs, fps):
        """What changes, very small. -> (which part of the picture, how much of it) for every step."""
        D = self.eyes.changes(self.P.file(fid)["path"], a, secs, fps); return D, D.mean((1, 2))
    def answer(self, lo, hi, which):
        """When the game's answer to the bid shows, between lo and hi on the day's clock: the last thing on the screen to change in a big way before he says
        what it was. -> (file, last moment without it). A guess: a person looks at the picture that is saved."""
        S = self.S; mine = self.P.tries; W = [w for w in S.W if lo <= w[1] < hi and not any(x - .05 <= w[1] <= y + .05 for x, y in mine)]; told = next((w[1] for w in W if norm(w[0]) in SAYS), None)
        if told is None: told = W[0][1] + 1.0 if W else min(hi, lo + 20); self.note(f"CHECK the {which} game's answer: he never says what it was, so the moment is a guess")
        f, s = S.where(told); a = max(0.0, s - 12, s - (told - lo)); D, m = self.small(f, a, s + .25 - a, 4); big = [i for i, v in enumerate(m) if v > .0025]
        if not big: self.note(f"CHECK the {which} game's answer ({clip_time(f, s)}): nothing on the screen changed before he spoke"); return f, max(a, s - 1.0)
        i = big[-1]
        while i - 1 in big: i -= 1                                                       # an answer that slides in changes the picture for a moment: go back to its start
        b = max(0.0, a + i / 4 - .5); D, m = self.small(f, b, 1.25, 15); k = next((j for j, v in enumerate(m) if v > .0015), None); return f, round(b + (k / 15 if k is not None else .5) - .05, 2)
    def typing(self, f, a, secs):
        """Where on the screen the small changes are (the money being typed, the pointer): x, y, and when they start."""
        D, m = self.small(f, a, secs, 4); ok = [i for i, v in enumerate(m) if 0 < v < .0025]
        if not ok: return None
        q = D[ok].sum(0); mid = lambda v: float(np.searchsorted(np.cumsum(v), v.sum() / 2) * 10 + 5); return mid(q.sum(0)), mid(q.sum(1)), a + ok[0] / 4
    def shown(self, f, at):
        """The words of the answer: the lines on the screen now that were nowhere near there before (the rest may only have moved up or down). -> x, y, width"""
        g = []
        for t in (at - .04, at + 1.2): r = Frames(self.P.file(f)["path"], t, 1); g.append(cv2.cvtColor(r.next(), cv2.COLOR_RGB2GRAY)); r.close()
        a, b = g; cam = self.eyes.cam; a[cam[1]:, cam[0]:] = 0; b[cam[1]:, cam[0]:] = 0; d = cv2.absdiff(a, b) > 14; q = [np.flatnonzero(d.mean(k) > .01) for k in (0, 1)]
        if not len(q[0]) or not len(q[1]): return None
        x0, x1, y0, y1 = q[0][0], q[0][-1] + 1, q[1][0], q[1][-1] + 1; new = []
        for y in range(y0, max(y0 + 1, y1 - 20), 10):                                      # strips 20 px high: is this strip anywhere in the old picture, up to 240 px away?
            s = b[y:y + 20, x0:x1]; lo = max(0, y - 240); old = a[lo:min(1080, y + 260), x0:x1]
            if s.shape[0] == 20 and cv2.Canny(s, 60, 160).mean() > 2 and cv2.matchTemplate(old, s, cv2.TM_CCOEFF_NORMED).max() < .9: new.append(y)
        runs = []
        for y in new: (runs[-1].append(y) if runs and y - runs[-1][-1] <= 20 else runs.append([y]))
        if not runs: return (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0
        edge = lambda r: cv2.Canny(b[r[0]:r[-1] + 20, x0:x1], 60, 160); r = max(runs, key=lambda r: edge(r).sum()); c = np.flatnonzero((edge(r) > 0).sum(0) >= 2); c = c if len(c) else np.array([0, x1 - x0]); l, h = np.percentile(c, [1, 99]); return x0 + (l + h) / 2, (r[0] + r[-1] + 20) / 2, h - l
    def steady(self, t, want):
        """From t on, how long the same screen stays (up to `want` seconds)."""
        f, s = self.S.where(t); D, m = self.small(f, s, min(want, self.P.file(f)["secs"] - s - .1), 4); i = next((j for j, v in enumerate(m) if v > .12), None); return f, s, round(want if i is None else max(.1, i / 4 - .1), 2)
    def pieces(self, take): return [[*self.reel(take).where(p), round(q - p, 2)] for p, q in take.pieces]
    def reel(self, take): return take.reel

    def lay(self):
        P, S, R = self.P, self.S, self.R; cam = P.eyes.cam; who = R.get("ladder_first"); C, allowed = [], []; clip = lambda i, show, secs, why, **k: C.append(dict(id=i, show=show, secs=round(secs, 2), **{a: b for a, b in k.items() if b is not None}, why=why))
        l0 = P.take("L0"); D = P.ladder_runs(l0.b if l0 else 0); one, two = D[1], D[2]; l2 = one.get("line2")
        for n, r in ((1, one), (2, two)):
            if 2 not in r: raise SystemExit(f"Challenge 2 was not found on the {'first' if n == 1 else 'second'} game. Run python3 cut.py plan first: it says which mark to type.")
        # the two moments everything hangs on
        t1, t2 = self.typed["answer1"], self.typed["click2"]; f1, a1 = S.where(S.time(t1)) if t1 else self.answer(*one[2], "first"); f2, c2 = S.where(S.time(t2)) if t2 else self.answer(*two[2], "second"); A, B = S.on_reel(f1, a1), S.on_reel(f2, c2)
        g1 = [min(one["line1"].a if "line1" in one else l2.a, l2.a), min(one[n].a for n in ("line6", "line7", "line8") if n in one) if any(n in one for n in ("line6", "line7", "line8")) else one[2][1]]; g2 = [two["line1"].a if "line1" in two else two["line2"].a, B]
        allowed += [["screen", *g1], ["screen", *g2]]
        # 1. the bid, zoomed, with his line
        T, m = l2.reel, l2.m; W = T.W; o, e = l2.word("offering"), l2.word("league"); i = next((k for k, w in enumerate(W) if w[1] == o), None) if o else None; j = next((k for k, w in enumerate(W) if w[1] == e), None) if e else None
        s0 = (W[i - 1][1] if i and norm(W[i - 1][0]) in ("im", "am", "i") else W[i][1]) if i is not None else l2.a; s1 = W[j][2] if j is not None else l2.b; ty = self.typing(f1, max(0, a1 - 6), 5.8); x, y = (ty[0], ty[1]) if ty else (720, 480); L = round(s1 - s0 + .25, 2); path = lambda f: P.file(f)["path"]; im1 = picture(path(f1), max(0, a1 - .1)); one1, both1 = offer_at(im1, x, y); loose = lambda x, y, w: [[0, box_at(x, y, w, cam)]]
        shots = P.same_shots({3: (max(0, l0.a - 1200), l0.a)}).get(3, {}) if l0 else {}; [allowed.append(["screen", S.on_reel(*v) - .1, S.on_reel(*v) + 6.0]) for v in shots.values()]; ai_of = {"first": who, "second": other(who)} if not is_gap(who) else {}
        def match(f, s, what): b = pitch(picture(path(f), s), cam); return dict(game=[f, round(s, 2)], box=b or off_cam([0, 0, 1920, 1080], cam), what=what)
        looks = []                                                                        # football from the first game, for the first second and for the end
        if 5 in one:
            f, s = S.where(one[5][0]); n = min(one[5][1] - one[5][0], 90, P.file(f)["secs"] - s); r = self.eyes.running(P.file(f), s, n)
            if r[1] > .6: looks.append(match(f, s + r[0] + min(3.0, max(0, r[1] - .6)), "striker in goal"))
        g = P.goal(one.get(4), "first")
        if g: looks.append(match(g[0], g[1] + 1.4, "a goal"))
        m0 = match(g[0], g[1] + 1.0, "a goal") if g else looks[0] if looks else match(*shots[ai_of["first"]], "the match after round 3") if ai_of.get("first") in shots else None; sound0 = [[*S.where(s0 - .05), L]]; cut0 = min(1.1, max(.8, (l2.word("pound") or s0 + 1.0) - s0)) if m0 else 0
        if m0: clip("match", "split", cut0, f"Football first: {m0['what']}, from the first game. His line runs over it.", game=m0["game"], zoom=[[0, m0["box"]]], cam=list(S.where(s0 - .05)), sound=sound0, label=["£1 FOR THE BEST", "PLAYER IN THE LEAGUE"], captions=False)
        else: self.note("CHECK the short's first second: no match was found in challenges 4 and 5 of the first game, so it opens on the offer")
        clip("bid", "split", L - cut0, "His line, over the £1 being sent. His face is from when he says it, the game from just before he sends it.", game=[f1, round(max(0, a1 - (L - cut0) - .1), 2)], zoom=[[0, both1 or one1]] if one1 else loose(x + 40, y, 520), plain=True if one1 else None, cam=list(S.where(s0 - .05 + cut0)), sound=None if m0 else sound0, label=["£1 FOR THE BEST", "PLAYER IN THE LEAGUE"], captions=False)
        # 2. who made them
        sh = P.take("SH1"); mk = ("claude", "chatgpt") if is_gap(who) else (who, other(who)); st = {}
        for n, r, ai in ((1, one, mk[0]), (2, two, mk[1])): st[ai] = list(self.steady(r["line1"].a if "line1" in r else r["line2"].a, 6.0))
        if sh:
            allowed.append(["face" if sh.reel is self.F else "screen", sh.a - .3, sh.b + .4]); at = dict(claude=sh.heard(sh.word("claude"), 1.0), chatgpt=sh.heard(sh.word("chatgpt"), 2.4), hours=sh.heard(sh.word("two"), 4.0)); half = round((sh.secs + .15) / 2, 2); full = [0, 0, 1920, 1080]
            clip("made", "made", half, "Both start screens, all of each. The name lands above its game as he says it.", claude=st["claude"], chatgpt=st["chatgpt"], box=dict(claude=full, chatgpt=full), sound=self.pieces(sh), at=at, captions=False); two_ = {}
            for ai in AI: two_[ai] = match(*shots[ai], "round 3") if ai in shots else dict(game=[st[ai][0], round(st[ai][1] + half, 2)], box=off_cam(full, cam)); (None if ai in shots else self.note(f"The short shows {NAME[ai]}'s start screen twice: no hands-off match after round 3 was found"))
            clip("made2", "made", half, "The same two games, a match running in each (the hands-off shot after round 3).", **{ai: [*v["game"], half] for ai, v in two_.items()}, box={ai: v["box"] for ai, v in two_.items()}, at={k: round(v - half, 2) for k, v in at.items()}, captions=False)
        else: clip("made", "missing", 4.0, "Film it (teleprompter, THE SHORT) or take this out.", key="SH1", says=P.P["SH1"]["t"])
        # 3. the first game's answer, his real words in one piece
        lo = max(l2.b if l2.b < A else 0, A - 2.2); ws = [w for w in S.W if A - .3 <= w[1] and w[2] < min(one[2][1], lo + 9.6) and not any(p - .05 <= w[1] <= q + .05 for p, q in P.tries)]; ends = [w[2] for w in ws if w[0][-1:] in ".?!"] or [w[2] for w in ws]; hi = max(A + 2.5, (ends[-1] if ends else A) + .25); sh_ = self.shown(f1, a1); im2 = picture(path(f1), a1 + 1.2); line = line_at(im2, sh_[0] - sh_[2] / 2, sh_[0] + sh_[2] / 2, sh_[1]) if sh_ else None; p1 = panel_at(im1, x, y, cam); end = max(hi, A + 2.5); tail = end - A - 2.5; tail = tail if tail >= .9 else 0; end = A + 2.5 + tail; on = round(A - lo + .05, 2)
        clip("first", "split", on, "He sends it. The whole offer window, nothing cut off.", ai="first", game=list(S.where(lo)), zoom=[[0, p1]] if p1 else loose(x + 40, y, 980), cam=list(S.where(lo)), sound=[[*S.where(lo), round(end - lo, 2)]])
        clip("answer", "split", 2.5, "The answer in the game's own words, as big as it goes, for two and a half seconds.", ai="first", game=list(S.where(lo + on)), zoom=[[0, *line]] if line else loose(sh_[0], sh_[1], min(1200, max(560, sh_[2] * 1.2))) if sh_ else [[0, p1]] if p1 else loose(x + 40, y, 980), plain=True if line else None, cam=list(S.where(lo + on)))
        if tail: n = 2 if tail > LONGEST else 1; [clip(f"face{k + 1}" if n > 1 else "face", "face", tail / n, "Only his face. His words run on without a cut.", ai="first", cam=list(S.where(A + 2.5 + k * tail / n)), closer=True if k else None) for k in range(n)]
        # 4. the second game: up to the click, and not one picture more
        own = two.get("line2"); lo = max(B - 8.0, g2[0], own.b + .15 if own and own.b < B - 3.5 else 0); ty = self.typing(f2, max(0, c2 - 7), 6.9); x, y, at = ty or (720, 480, c2 - 4); im3 = picture(path(f2), max(0, c2 - .1)); one2, both2 = offer_at(im3, x, y); p2 = panel_at(im3, x, y, cam); T = B - lo; bt = 1.4 if T >= 3.4 else T; fc = 1.4 if T >= 5.2 else 0; rest = T - bt - fc; near = S.on_reel(f2, at) - lo - .1; wide = min(max(near, .8, rest - LONGEST), LONGEST, rest - 1.0) if rest >= 1.8 else rest
        cuts = [q for q in (("second", wide, [[0, p2]] if p2 else loose(x + 40, y, 980), None, "The same offer window in the other game."), ("number", rest - wide, [[0, one2]] if one2 else loose(x, y, 420), one2, "The £1, close, as he types it."), ("nerves", fc, None, None, "His face before he presses it."), ("button", bt, [[0, both2 or one2]] if one2 else loose(x + 40, y, 520), one2, "The button. It ends at the click.")) if q[1] > .05]; p = lo
        for k, (i, d, z, tight, why) in enumerate(cuts): clip(i, "split" if z else "face", d, why, ai="second", game=list(S.where(p)) if z else None, zoom=z, plain=True if tight else None, cam=list(S.where(p)), sound=[[*S.where(lo), round(T, 2)]] if not k else None, click=True if i == "button" else None); p += d
        clip("frozen", "split", .6, "The last picture before the answer, standing still. No sound.", ai="second", game=list(S.where(B - .04)), zoom=cuts[-1][2], plain=True if cuts[-1][3] else None, cam=list(S.where(B - .04)), still=True)
        clip("black", "black", 1.4, "The question everybody now has.", label=["WHAT DID", "IT SAY?"])
        # 5. three quick looks, then what is in the full video
        for n, q in enumerate(looks): clip(f"look{n + 1}", "look", .5, f"Quick look: {q['what']}, from the first game.", game=q["game"], box=q["box"], label=["8 CHALLENGES"])
        clip("table", "table", .5, "Quick look: the table, with United's place covered. Drawn from the real Christmas table, so it can give nothing away.", label=["8 CHALLENGES"]); end = P.take("SH2")
        if end:
            allowed.append(["face" if end.reel is self.F else "screen", end.a - .3, end.b + .4]); secs = max(4.5, end.secs + 1.2 - .5 * (len(looks) + 1)); m1 = [match(shots[k][0], shots[k][1] + 3.0, "round 3") for k in (ai_of.get("second"), ai_of.get("first")) if k in shots] or [match(*q["game"], "") for q in (looks[::-1] * 2)[:2]]; m1 = (m1 * 2)[:2]
            clip("last", "last" if m1 else "missing", secs, "What the full video has, over a match in each game.", **(dict(game=m1[0]["game"], game2=m1[1]["game"], box=dict(game=m1[0]["box"], game2=m1[1]["box"])) if m1 else dict(key="MATCH", says="No match was found anywhere to put behind the last words.")))
            C[-2 - len(looks)]["sound"] = self.pieces(end)                               # the voice starts on the first quick look: it answers the question on the black picture
        else: clip("last", "missing", 3.4, "Film it (teleprompter, THE SHORT) or take this out.", key="SH2", says=P.P["SH2"]["t"])
        self.note(f"LOOK at short-click{'-TEST' if self.day['test'] else ''}.png: the answer in the second game must not be on the left picture ({clip_time(f2, c2)})" + ("" if t2 else ". Then type that time into takes.json (marks, short, click2). --final asks for it"))
        if is_gap(who): self.note("Which game went first? Fill in ladder_first in results.json: the names on both games hang on it")
        return dict(test=self.day["test"], allowed=[[k, *[f"{f} {s:.2f}" for f, s in ((S if k == "screen" else self.F).where(a), (S if k == "screen" else self.F).where(b))]] for k, a, b in allowed], click=[f2, c2], clips=C)


def write(f, tl):
    rows = lambda r: "[\n" + ",\n".join("  " + json.dumps(x, ensure_ascii=False) for x in r) + "\n ]"
    help_ = ["One line = one clip, in playing order. secs = how long. game, cam, sound = [raw file, second in it]. Add \"skip\": true to leave a clip out. A wrong word in a caption: add \"fix\": {\"Floor\": \"Claude\"} to its clip.", "zoom on the OBS picture: [[0, [left, top, width, height]]] shows all of that piece, as big as fits (two pieces in one pair of brackets = one under the other); \"plain\": true fills the rest with its own background colour. [[0, [left, top, width]], [2.5, [...]]] fills the space instead and moves, and may cut words. To read a box off: python3 cut.py still 5:12 --raw (the long cut's time), or any picture of the raw file.",
             "allowed = the only raw seconds the short may use. click = where the second game stops. Wrong? Type the right time into takes.json (marks, short, click2) and run python3 cut.py short --again."]
    open(f, "w").write("{\n" + f' "_help": {rows(help_)},\n "test": {json.dumps(tl["test"])},\n "allowed": {rows(tl["allowed"])},\n "click": {json.dumps(tl["click"])},\n "clips": {rows(tl["clips"])}\n' + "}\n")


# ------------------------------------------------------------------ drawing and sound
class Short:
    def __init__(self, tl, day, R):
        self.tl, self.R, self.F = tl, R, Film(dict(test=tl["test"], clips=[]), day, R); self.day = day; self.kind = {f["id"]: f["kind"] for f in day["files"]}; self.order = [f["id"] for f in day["files"]]; self.C = [c for c in tl["clips"] if not c.get("skip")]; f = 0
        for c in self.C: c["n"] = max(1, round(c["secs"] * FPS)); c["f0"] = f; f += c["n"]
        self.frames = f; self.test = bool(tl["test"] or R.test or day["test"]); self.guard(); self.captions()
    def guard(self):
        """Every raw second in the short, held against the ones it may use."""
        place = lambda s: (self.order.index(s.split()[0]), float(s.split()[1])); ok = [(k, place(a), place(b)) for k, a, b in self.tl["allowed"]]
        for c in self.C:
            use = [(c[k][0], c[k][1], 0 if c.get("still") else c["secs"] / (2 if c["show"] == "last" else 1) if k in ("game", "game2", "cam") else c[k][2]) for k in ("game", "game2", "cam", "claude", "chatgpt") if c.get(k)] + [(f, s, d) for f, s, d in c.get("sound") or []]
            for f, s, d in use:
                if f not in self.kind: raise SystemExit(f"The short's clip \"{c['id']}\" uses {f}: there is no such raw file.")
                i = self.order.index(f)
                if not any(self.kind[f] == k and a <= (i, s + .06) and (i, s + d - .06) <= b for k, a, b in ok): raise SystemExit(f"REFUSED: the short's clip \"{c['id']}\" uses {clip_time(f, s)} to {clip_time(f, s + d)}. That is outside what the short may show (see \"allowed\" in short.json): it could give the ending away.")
    def ai(self, x): f = self.R.get("ladder_first"); return f if is_gap(f) or x is None else f if x == "first" else other(f) if x == "second" else x
    def captions(self):
        P = prompter(); run = []; line = {"last": "SH2"}
        for c in self.C:
            if c.get("captions") is False: continue
            t = c["f0"] / FPS
            for f, s, d in c.get("sound") or []:
                H = hear.inside(self.F.files[f], self.F.test, s, s + d)
                for w, a, b in hear.fixed(hear.spelled(H, P["SH2"]["t"] if self.kind[f] == "face" else ""), c.get("fix")): run.append([w, max(t, a - s + t), min(b - s + t, t + d)])
                t += d
        self.chunks = caption_chunks(run, max_w=800) if run else []
    def paint(self, c):
        show, n, F = c["show"], c["n"], self.F; still = c.get("still"); cut = lambda k, box=None, w=1920, h=1080, m=n: Frames(F.path(c[k][0]), c[k][1], 1 if still else m, w=w, h=h, box=box); G = K = None; two = {}; v = F.view["cam"]
        if show in ("split",): G, K = cut("game"), cut("cam", [round(v[0] + (v[2] - v[3] * 1.4136) / 2), v[1], round(v[3] * 1.4136), v[3]], CAM_[2], CAM_[3])
        elif show == "face": K = cut("cam", [round(v[0] + (v[2] - v[3] * 4 / 3) / 2), v[1], round(v[3] * 4 / 3), v[3]] if not c.get("closer") else [round(v[0] + (v[2] - v[3]) / 2), v[1] + round(v[3] * .06), v[3], round(v[3] * .75)], TW, 810)
        elif show == "made": two = {ai: Frames(F.path(c[ai][0]), c[ai][1], max(1, min(n, int(c[ai][2] * FPS))), **self.size(c["box"][ai], TW, 634)) for ai in AI}
        elif show == "look": G = cut("game", c["box"], **self.size(c["box"], *PIC[2:], False))
        elif show == "last": two = {k: cut(k, c["box"][k], **self.size(c["box"][k], *PIC[2:], False), m=n - n // 2) for k in ("game", "game2")}
        try:
            for k in range(n):
                t = k / FPS; T = (c["f0"] + k) / FPS; ai = self.ai(c.get("ai"))
                if show == "missing": cv = Tall(np.full((TH, TW, 3), (54, 56, 62), np.uint8)); cv.gap(64, 290, 876, 200); cv.label(f"MISSING: {c['key']}", 502, 330, 84, INK, WHITE, "m"); ws = c["says"].split(); size, L = cards.fit_block(ws, 860, 500, 68); [cv.text(" ".join(ws[q] for q in ln), 72, 560 + (r + .5) * size * 1.3, size, WHITE, SB) for r, ln in enumerate(L)]
                elif show == "black": cv = Tall(np.zeros((TH, TW, 3), np.uint8)); [cv.text(s, 502, 760 + r * 190, 150, WHITE, a="m", fit=870) for r, s in enumerate(c["label"])]
                elif show == "made": cv = self.made(two, c, t)
                elif show == "table": cv = self.table()
                elif show == "look": cv = self.match(G.next())
                elif show == "last": cv = self.last(two["game" if k < n - n // 2 else "game2"].next(), t)
                elif show == "face": im = K.next(); cv = Tall(behind(im)); cv.image(im, 0, GAME[1]); name_plate(cv, ai)
                else:
                    im = G.next(); cv = Tall(behind(im)); r = c["zoom"][0][1]
                    for at, q in c["zoom"][1:] if len(r) == 3 else []: u = smooth(t, at, .3); r = [a + (b - a) * u for a, b in zip(r, q)]
                    if len(r) == 4: fitted(cv, im, [[round(q) for q in b] for b in c["zoom"][0][1:]], GAME, c.get("plain"), k / n)
                    else: cv.image(crop(im, (r[0], r[1], r[2], r[2] * GAME[3] / GAME[2]), GAME[2], GAME[3]), GAME[0], GAME[1])
                    cv.box(0, GAME[1] + GAME[3], TW, 6, INK); cv.image(K.next(), CAM_[0], CAM_[1])
                    if c.get("ai"): name_plate(cv, ai)
                if c.get("label") and show in ("split", "look", "table"): [cv.label(s, 540 if len(c["label"]) == 1 else 502, (380 if len(c["label"]) == 1 else 288) + r * 84, 100 if len(c["label"]) == 1 else 66, a="m", fit=796 if len(c["label"]) == 1 else 868, h=134 if len(c["label"]) == 1 else 84) for r, s in enumerate(c["label"])]
                ch = next((q for q in self.chunks if q["t0"] - .02 <= T < q["t1"]), None)
                if ch: draw_caption(cv, ch, T, 540, top=1262 if show == "face" else 1290 if show in ("last", "look", "table") else SEAM, ahead=False)
                yield finish(cv, self.test)
        finally: [x.close() for x in (G, K, *two.values()) if x]
    def size(self, box, W_, H_, blow=True): w, h = fits(box, W_, H_); return dict(w=w // 2 * 2, h=h // 2 * 2, **(dict(box=box) if blow else {}))
    def made(self, two, c, t):
        """Both games, all of each. Whose it is stands above the picture, small, and only once he has said it."""
        im = {ai: two[ai].next() for ai in AI}; cv = Tall(behind(im["claude"])); at = c["at"]; late = t >= at["hours"]
        for ai, y in (("claude", 276), ("chatgpt", 1016)):
            cv.image(im[ai], (TW - im[ai].shape[1]) / 2, y + 90); q = slam(t, at[ai], 1.25)
            if q: x, _, w, _ = cv.label(NAME[ai], 64, y, 62, AI[ai], INK, h=84); cv.label("2 HOURS" if late else "MADE THIS ONE", 64 + w, y, 50, h=84, scale=slam(t, at["hours"], 1.25) if late else 1.0)
        return cv
    def match(self, im): cv = Tall(behind(im)); cv.image(im, PIC[0] + (PIC[2] - im.shape[1]) / 2, PIC[1] + (PIC[3] - im.shape[0]) / 2); return cv
    def table(self):
        """The bottom of the real Christmas table. United's row is there, but its place and points are covered."""
        from results import table
        cv = Tall(np.full((TH, TW, 3), PANEL, np.uint8)); rows = [r for r in table() if r["club"] != "Man United"][-5:]; y = 560
        for r in rows[:2] + [None] + rows[2:]:
            us = r is None; cv.box(0, y, TW, 108, WHITE if us else INK)
            if us: cv.box(64, y + 16, 150, 76, INK); cv.text("?", 139, y + 54, 66, WHITE, a="m"); cv.text("Man United", 250, y + 54, 64, INK); cv.box(800, y + 16, 140, 76, INK); cv.text("?", 870, y + 54, 66, WHITE, a="m")
            else: cv.text(r["club"], 250, y + 54, 58, WHITE, fit=530); cv.box(64, y + 16, 150, 76, PANEL); cv.box(800, y + 16, 140, 76, PANEL)
            y += 116
        return cv
    def last(self, im, t):
        cv = self.match(im)
        for s, y, size, h, at in (("3 JUDGES", 276, 92, 122, .05), ("WHO DON'T KNOW", 404, 58, 76, .45), ("WHICH IS WHICH", 484, 58, 76, .75)):
            q = slam(t, at, 1.25)
            if q: cv.label(s, 540, y, size, WHITE if size > 60 else INK, INK if size > 60 else WHITE, "m", h=h, scale=q)
        return cv
    def sound(self, out):
        SR = sound.SR; at = lambda f: round(f * SR / FPS); total = at(self.frames); voice, fx = np.zeros(total + SR, np.float32), np.zeros(total + SR, np.float32); G = {}; stop = None
        for c in self.C:
            p = at(c["f0"])
            for f, s, d in c.get("sound") or []:
                if f not in G: G[f] = self.F.gain(f)
                x = sound.edges(sound.read(self.F.path(f), s, d, chain=hear.VOICE)) * G[f]; x = x[:len(voice) - p]; voice[p:p + len(x)] += x; p += round(d * SR)
            hits = [(v, "stamp") for v in c["at"].values() if 0 <= v < c["secs"]] if c["show"] == "made" else [(0, "stamp")] if c.get("id") == "look1" else [(.05, "stamp"), (.45, "stamp"), (.75, "stamp")] if c["show"] == "last" else []
            if c.get("click"): e = (c["f0"] + c["n"]) / FPS; stop = e - QUIET_BEFORE; hits.append((c["n"] / FPS - .1, "click"))
            for a, s in hits: q = at(c["f0"]) + round(a * SR); x = sound.effect(s) * sound.GAIN[s]; x = x[:len(fx) - q]; fx[q:q + len(x)] += x
        for c in self.C:
            if c["id"] in ("frozen", "black"): a, b = at(c["f0"]), at(c["f0"] + c["n"]); a += round(.12 * SR) if c["id"] == "frozen" else 0; voice[a:b] = 0; fx[a:b] = 0      # a click, then nothing
        e = np.sqrt(np.convolve(voice[::48] ** 2, np.ones(60) / 60, "same")); talk = np.convolve((e > 10 ** (-38 / 20)).astype(np.float32), np.ones(500) / 500, "same"); under = np.interp(np.arange(len(voice)), np.arange(len(e)) * 48, 1 - .55 * np.clip(talk * 1.6, 0, 1)).astype(np.float32); mix_ = np.repeat((voice + fx)[:, None], 2, 1)
        if stop and stop > 2: m = sound.music(MUSIC, stop); m = sound.edges((m * (10 ** (-27 / 20) / (np.sqrt((m ** 2).mean()) + 1e-6))).copy(), .35); mix_[:len(m)] += m * under[:len(m), None]
        import soundfile as sf
        raw = out + ".raw.wav"; sf.write(raw, mix_[:total], SR, subtype="FLOAT"); lufs, _ = sound.loudness(raw); g = min(30.0, -14 - lufs) if lufs > -60 else 0
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", raw, "-af", f"volume={g:.2f}dB,alimiter=limit=0.8:attack=3:release=80:level=false", "-ar", str(SR), out], check=True); os.remove(raw)
    def make(self, out):
        t0 = time.time(); os.makedirs(os.path.dirname(out), exist_ok=True)
        if os.statvfs(MEDIA).f_bavail * os.statvfs(MEDIA).f_frsize < 700e6: raise SystemExit("Stopped: less than 700 MB of disk left.")
        with Writer(out + ".v.mp4", TW, TH, FPS, crf=19) as wr:
            for c in self.C: [wr.write(a) for a in self.paint(c)]; print(f"  {c['id']:8} {c['f0'] / FPS:5.1f} s  {c['secs']:4.1f} s   ({time.time() - t0:.0f} s gone)", flush=True)
        self.sound(out + ".a.wav"); subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", out + ".v.mp4", "-i", out + ".a.wav", "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out], check=True); os.remove(out + ".v.mp4"); os.remove(out + ".a.wav"); lufs, peak = sound.loudness(out)
        print(f"{self.frames / FPS:.1f} s long (plan: 30 to 34), {os.path.getsize(out) / 1e6:.0f} MB, loudness {lufs:.1f} LUFS, peak {peak:.1f} dB, made in {time.time() - t0:.0f} s.\n{out}")
    def proof(self, out):
        """Side by side: the last picture of the second game in the short, and the same screen a second and a half later. One look settles it."""
        f, s = self.tl["click"]; im = np.full((620, 1940, 3), INK, np.uint8); c = Canvas(im)
        for x, t, w in ((0, s - .04, "LAST PICTURE IN THE SHORT"), (980, s + 1.5, "1.5 S LATER: NOT IN IT")): r = Frames(self.F.path(f), t, 1, w=960, h=540); c.image(r.next(), x, 80); r.close(); sp = text_sprite(w, 48, WHITE); c.put(sp, x + 10, 40 + sp.cap / 2 - sp.base)
        cv2.imwrite(out, cv2.cvtColor(c.a, cv2.COLOR_RGB2BGR))


def run(a, day, R):
    f = os.path.join(HERE, "short.test.json" if a.test else "short.json"); tail = "-TEST" if a.test else ""; where = os.path.join(MEDIA, "test" if a.test else "cuts"); t0 = time.time()
    if not os.path.exists(f) or a.again:
        if os.path.exists(f): shutil.copy(f, f + ".old")
        F = Finder(day, R); write(f, F.lay()); print(f"Moments found in {time.time() - t0:.0f} s. Written: {f}"); [print(" -", n) for n in [*F.notes, *[q for q in F.P.notes if "SH1" in q or "SH2" in q or q.startswith("MARK")]]]
    tl = json.load(open(f))
    if bool(tl["test"]) != a.test: raise SystemExit("short.json and short.test.json are mixed up.")
    S = Short(tl, day, R); os.makedirs(where, exist_ok=True); S.proof(os.path.join(where, f"short-click{tail}.png"))
    if a.final:
        typed = ((day.get("marks") or {}).get("short") or {}).get("click2"); stop = (["This is the TEST one."] if S.test else []) + [f"Missing line {c['key']}" for c in S.C if c["show"] == "missing"] + (["ladder_first is blank in results.json"] if is_gap(R.get("ladder_first")) else []) + ([] if typed else [f"Nobody has checked the click yet. Look at {os.path.join(where, f'short-click{tail}.png')}. If the answer is not on the left picture, type \"{tl['click'][0]} {clock(tl['click'][1])}\" into takes.json (marks, short, click2)."])
        if stop: print("NOT MADE. Fix these first:"); [print(" -", s) for s in stop]; raise SystemExit(1)
    S.make(a.out or os.path.join(where, ("v77-SHORT-FINAL" if a.final else "v77-SHORT") + tail + ".mp4"))
