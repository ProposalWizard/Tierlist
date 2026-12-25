"""v77: the cards. Every word and number comes from results.json (through results.py) or kit/FILM.md. Nothing is typed in here.

  python3 cards.py --test                every card, one picture each + a contact sheet, with made-up TEST values
  python3 cards.py --test season final   only these
  python3 cards.py                       the same from results.json: blanks show as striped boxes
  python3 cards.py --test --video        every card moving, one after the other, in one mp4

A card is a function draw(c, t, R, q, x, **options): c = the picture so far (moving footage, blurred), t = seconds into the card,
R = results, q = the moments things happen (the cutter fills these with the times he really says the word), x = the footage it may show."""
import argparse, os, sys, time
import cv2, numpy as np
from look import *            # noqa: F401,F403
import look
from results import AIS, GAMES, MARKS, NAME, SAID, Results, add_up, challenges, fixtures, is_gap, other, table

CARDS = {}
def card(card_name, secs, sounds=None, /, **cues):
    def deco(f): CARDS[card_name] = dict(draw=f, secs=secs, cues=cues, sounds=sounds); return f
    return deco
def draw_card(name, c, t, R, x, cues=None, **opt):
    C = CARDS[name]; C["draw"](c, t, R, {**C["cues"], **(cues or {})}, x, **opt)
def card_sounds(name, R, cues=None, **opt):
    """[(second, sound)]: a sound only where something lands on screen."""
    C = CARDS[name]; return C["sounds"](R, {**C["cues"], **(cues or {})}, opt) if C["sounds"] else []


# ------------------------------------------------------------------ pieces
def th(n): return f"{n}{'TH' if 10 <= n % 100 <= 20 else {1: 'ST', 2: 'ND', 3: 'RD'}.get(n % 10, 'TH')}"
def wrap(words, size, name, width):
    sp = text_w(" ", size, name); lines, w = [[]], 0
    for i, s in enumerate(words):
        sw = text_w(s, size, name)
        if sw > width: raise DoesNotFit(f"\"{s}\" is too long for its box")
        if lines[-1] and w + sp + sw > width: lines.append([]); w = 0
        w += (sp if lines[-1] else 0) + sw; lines[-1].append(i)
    return lines
def fit_block(words, width, height, size, name=SB, lead=1.3):
    """The biggest size (never over `size`, never under 44) at which the words fill no more than width x height."""
    while True:
        L = wrap(words, size, name, width)
        if len(L) * size * lead <= height: return size, L
        size -= 2
        if size < MIN: raise DoesNotFit(f"{len(words)} words do not fit their box at {MIN} px: shorten \"{' '.join(words)[:60]}...\"")
def lit_block(c, text, x, y, width, height, size, at, t, name=SB, on=WHITE, off=DIM, lead=1.3):
    """Words that light up one by one. at = the second each word is read."""
    words = text.split(); size, L = fit_block(words, width, height, size, name, lead); sp = text_w(" ", size, name)
    for r, ln in enumerate(L):
        cx = x
        for i in ln:
            c.text(words[i], cx, y + (r + .5) * size * lead, size, mix(off, on, clamp01((t - at[i]) / .12)), name); cx += text_w(words[i], size, name) + sp
    return len(L) * size * lead
def even(text, start, per_second=3.4): return [start + i / per_second for i in range(len(text.split()))]
def plate(c, ai, x, y, size, a="l", scale=1.0, alpha=1.0, w=None): return c.label(NAME[ai], x, y, size, AI[ai], INK, a, scale=scale, alpha=alpha, w=w)
def panel(c, x, y, w, h, alpha=.86): c.box(x, y, w, h, PANEL, alpha)
def stamp(c, ok, ai, x, y, w, h, t=9.0, at=0.0):
    """A pass (solid, in the AI's colour, tick) or a fail (grey outline, cross), stamped on at `at`."""
    s = slam(t, at, 1.9)
    if not s: return
    if is_gap(ok): c.gap(x, y, w, h); return
    word = "PASS" if ok else "FAIL"; size = max(MIN, min(round(h * .6), int((w - h * .8) / 2.75))); bw, bh = w * s, h * s; bx, by = x + w / 2 - bw / 2, y + h / 2 - bh / 2
    if ok: c.box(bx, by, bw, bh, AI[ai])
    else: c.box(bx, by, bw, bh, INK, .92); c.frame(bx, by, bw, bh, SOFT, 5)
    m = round(size * .92); tw = text_w(word, size) + m + size * .22; lx = x + w / 2 - tw / 2; col = INK if ok else SOFT
    if s < 1.05: c.put((tick if ok else cross)(m, col), lx, y + h / 2 - m / 2); c.text(word, lx + m + size * .22, y + h / 2, size, col)


# ------------------------------------------------------------------ 1. cold open
@card("cold", 9.0, lambda R, q, o: [(q["names"], "stamp"), (q["hours"], "stamp")], names=.12, chatgpt=2.4, claude=4.1, hours=6.4)
def cold(c, t, R, q, x):
    """Both match screens from the first frame. The one he is naming stays bright, the other goes dark."""
    for ai, x0 in (("claude", 0), ("chatgpt", 962)):
        mine, theirs = q[ai], q[other(ai)]; im = fill(x.game(ai, t), 958, H)
        dark = max(smooth(t, theirs - .15, .25) * (1 - smooth(t, max(theirs + .2, mine if mine > theirs else q["hours"]) - .15, .25)), 0)
        c.image(cv2.convertScaleAbs(im, alpha=1 - .62 * dark), x0, 0)
        s = slam(t, q["names"]); hit = t - mine; s *= 1 + .16 * math.exp(-max(0, hit) * 7) * (hit >= 0)
        if s: plate(c, ai, x0 + 479, 56, 112, "m", s)
    c.box(958, 0, 4, H, INK); s = slam(t, q["hours"])
    if s: c.box(0, 0, W, H, INK, .5 * min(1, s)); [plate(c, ai, cx, 56, 112, "m") for ai, cx in (("claude", 479), ("chatgpt", 1441))]; c.label("2 HOURS EACH", 960, 420, 178, a="m", scale=s)

# ------------------------------------------------------------------ 2. the real table, then the job
def _rows():
    rh = 88; k = Canvas(np.full((H * 2, W, 3), INK, np.uint8)); im = np.full((20 * rh, 1000, 3), INK, np.uint8)
    for r in table():
        k.a = np.full((rh, W, 3), PANEL, np.uint8); us = r["club"] == "Man United"; fg = INK if us else WHITE
        look_h = rh - 6; k.a[look_h:] = INK
        if us: k.a[:look_h] = 255
        y = look_h / 2; _t(k, str(r["pos"]), 100, y, 56, fg if us else SOFT, "r"); _t(k, r["club"], 144, y, 56, fg); _t(k, str(r["pts"]), 955, y, 60, fg, "r")
        im[(r["pos"] - 1) * rh:r["pos"] * rh] = k.a[:, :1000]
    return im, rh
def _t(k, s, x, y, size, col, a="l", name=XB):
    sp = text_sprite(s, size, col, name); x0 = x - (0 if a == "l" else sp.adv) - 6; y0 = round(y + sp.cap / 2 - sp.base); h = k.a.shape[0]
    a0, a1 = max(0, y0), min(h, y0 + sp.h); r = k.a[a0:a1, round(x0):round(x0) + sp.w]; cv2.add(cv2.multiply(r, sp.inv[a0 - y0:a1 - y0], scale=1 / 255), sp.pre[a0 - y0:a1 - y0], dst=r)
_ROWS = []
@card("table", 7.6, lambda R, q, o: [(q["bottom"], "stamp")] + [(q["keep"] + .16 * i, "stamp") for i in range(3)], bottom=2.4, keep=5.4)
def table_card(c, t, R, q, x):
    if not _ROWS: _ROWS.append(_rows())
    im, rh = _ROWS[0]; top, h = 146, 8 * 88 - 2; run = 20 * rh - 6 - h; off = round(run * smooth(t, .35, max(.4, q["bottom"] - .35)))
    c.label("PREMIER LEAGUE, CHRISTMAS 2026", 60, 40, 60); c.image(im[off:off + h], 60, top)
    if t >= q["bottom"]: c.frame(54, top + h - rh + 2, 1012, rh + 2, WHITE, 6)
    s = slam(t, q["bottom"]); gone = ramp(t, q["keep"] - .1, .1)
    if s and gone < 1: c.text("20TH", 1480, 330, 300, WHITE, XB, "m", 1 - gone, s); c.text("11 POINTS FROM 16", 1480, 580, 76, SOFT, XB, "m", (1 - gone) * ramp(t, q["bottom"] + .15))
    for i, w in enumerate(("KEEP", "THEM", "UP")):
        s = slam(t, q["keep"] + .16 * i)
        if s: c.label(w, 1480, 144 + i * 202, 160, h=188, a="m", w=640, scale=s)

# ------------------------------------------------------------------ 3. the prompt
@card("prompt", 14.0, None, words=None, changed=9.4, changed_words=None)
def prompt(c, t, R, q, x):
    show, ch = R.get("prompt.show"), R.get("prompt.chatgpt_changed")
    c.label("THE PROMPT", 60, 40, 66); panel(c, 60, 146, 1230, 720)
    if is_gap(show): c.gap(90, 176, 1170, 660, "the prompt")
    else: lit_block(c, show, 100, 180, 1150, 656, 66, q["words"] or even(show, .5), t)
    a = ramp(t, q["changed"], .25)
    if a:
        dx = (1 - a) * 80; c.label("WHAT CHATGPT", 1330 + dx, 40, 58, AI["chatgpt"], w=530); c.label("CHANGED", 1330 + dx, 118, 58, AI["chatgpt"], w=530); panel(c, 1330 + dx, 196, 530, 544)
        if is_gap(ch): c.gap(1350 + dx, 216, 490, 504, "its change")
        else: lit_block(c, ch, 1358 + dx, 216, 480, 504, 54, q["changed_words"] or even(ch, q["changed"] + .3), t)

# ------------------------------------------------------------------ 4. the models
@card("models", 6.5, lambda R, q, o: [(q["claude"], "stamp"), (q["chatgpt"], "stamp"), (q["high"], "stamp")], claude=.2, chatgpt=2.2, high=4.6)
def models(c, t, R, q, x):
    for ai, x0 in (("claude", 60), ("chatgpt", 980)):
        s = slam(t, q[ai]); 
        if not s: panel(c, x0, 60, 880, 680, .5); continue
        panel(c, x0, 60, 880, 680); m = x0 + 440; plate(c, ai, m, 96, 120, "m", s); a = ramp(t, q[ai] + .12)
        for k, y, size, col, nm in (("app", 350, 76, SOFT, SB), ("model", 460, 104, WHITE, XB)):
            v = R.get(f"models.{ai}.{k}")
            if is_gap(v): c.gap(x0 + 60, y - 44, 760, 88, k)
            else: c.text(v, m, y, size, col, nm, "m", a, fit=800)
        v = R.get(f"models.{ai}.setting"); s = slam(t, q["high"])
        if s: c.gap(x0 + 220, 560, 440, 140, "setting") if is_gap(v) else c.label(v.upper(), m, 552, 116, a="m", scale=s)

# ------------------------------------------------------------------ 5. the build clock (sits on top of the time-lapse)
def clock_bar(c, rnd, minutes, left, done=None):
    """rnd 1 to 3, minutes = its length, left = seconds left. done = {ai: minutes it worked} once each has really stopped."""
    left = max(0, min(minutes * 60, left)); c.box(0, 0, W, BAR_H, INK); c.box(0, 0, 300, BAR_H, WHITE); c.text(f"ROUND {rnd}", 150, BAR_H / 2, 54, INK, XB, "m")
    c.digits(f"{int(left // 60):02d}:{int(left % 60):02d}", 340, BAR_H / 2, 62, WHITE); x0, x1 = 566, 1880; c.box(x0, 22, x1 - x0, 32, LINE); u = 1 - left / (minutes * 60)
    c.box(x0, 22, (x1 - x0) * u, 32, WHITE)
    for ai, m in (done or {}).items():
        if m is not None and not is_gap(m) and (minutes * 60 - left) >= m * 60:
            px = x0 + (x1 - x0) * m / minutes; c.box(px - 5, 6, 10, BAR_H - 12, AI[ai])
def done_tag(c, ai, minutes_worked, t, at):
    """'CLAUDE STOPPED AT 41 MIN', on its own side, when its marker lands."""
    s = slam(t, at); m = 480 if ai == "claude" else 1440
    if s: c.label(f"{NAME[ai]} STOPPED", m, 420, 76, AI[ai], INK, "m", scale=s); c.label(f"{minutes_worked} MIN", m, 530, 110, a="m", scale=s)

# ------------------------------------------------------------------ 6. "I'm finished"
@card("finished", 13.0, lambda R, q, o: [(q["name"], "stamp")], name=.15, words=None, end=None)
def finished(c, t, R, q, x, ai="claude"):
    msg = R.get(f"last_message.{ai}.read_out"); mins = [R.get(f"minutes.{ai}.{i}") for i in range(3)]; s = slam(t, q["name"])
    if s: plate(c, ai, 60, 40, 120, scale=s)
    x1 = 60 + round(text_w(NAME[ai], 120)) + 86 + 40; c.text("I'M FINISHED", x1, 121, 100, WHITE, XB, alpha=ramp(t, q["name"] + .1))
    if is_gap(*mins): c.gap(1500, 40, 360, 160, "minutes")
    else: c.label(f"{sum(mins)} MIN", 1860, 40, 92, WHITE, INK, "r"); c.text("OF 120", 1860, 194, 50, SOFT, BD, "r")
    c.text("Computer voice, its real words", 60, 254, 50, SOFT, SB); panel(c, 60, 300, 1800, 400)
    if is_gap(msg): c.gap(90, 324, 1740, 352, "its last message")
    else: lit_block(c, msg, 100, 312, 1720, 376, 84, q["words"] or even(msg, .8, 2.9), t)
    wave(c, x.wave(t), 60, 716, 1240, 146, AI[ai])
def wave(c, levels, x, y, w, h, col):
    """A moving sound wave from the real sound: one bar per slice of loudness, newest in the middle."""
    n = len(levels); step = w / n
    for i, v in enumerate(levels):
        bh = 8 + (h - 8) * clamp01(v); c.box(x + i * step, y + h / 2 - bh / 2, step * .62, bh, col)

# ------------------------------------------------------------------ 7. the three complaints each
@card("complaints", 12.0, lambda R, q, o: [(a, "tick") for a in (q["fixed"] or []) if a is not None], items=[.5, 1.7, 2.9, 4.6, 5.8, 7.0], fixed=[8.6, 9.0, 9.4, 9.9, 10.3, 10.7])
def complaints(c, t, R, q, x):
    for a, (ai, x0) in enumerate((("claude", 60), ("chatgpt", 980))):
        plate(c, ai, x0, 40, 84, w=880); 
        for i in range(3):
            y = 172 + i * 192; at = q["items"][a * 3 + i]; u = ramp(t, at, .22); v = R.get(f"complaints.{ai}.{i}.text"); ok = R.get(f"complaints.{ai}.{i}.fixed"); done = q["fixed"] and q["fixed"][a * 3 + i]
            panel(c, x0, y, 880, 176, .86 if u else .45)
            if not u: continue
            bx, by, b = x0 + 28, y + 43, 90; s = slam(t, done) if done is not None else 0
            if s and not is_gap(ok): c.box(bx, by, b, b, AI[ai] if ok else INK); (None if ok else c.frame(bx, by, b, b, SOFT, 5)); sp = (tick if ok else cross)(b, INK if ok else SOFT); sp = sp if s == 1 else sp.scaled(s); c.put(sp, bx + b / 2 - sp.w / 2, by + b / 2 - sp.h / 2)
            elif s: c.gap(bx, by, b, b)
            else: c.frame(bx, by, b, b, WHITE, 6)
            if is_gap(v): c.gap(x0 + 146, y + 24, 706, 128, f"complaint {i + 1}"); continue
            words = v.split(); size, L = fit_block(words, 700, 160, 58, BD, 1.16); y0 = y + 88 - len(L) * size * 1.16 / 2
            for r, ln in enumerate(L): c.text(" ".join(words[k] for k in ln), x0 + 148, y0 + (r + .5) * size * 1.16, size, WHITE, BD, alpha=u)

# ------------------------------------------------------------------ 8. the challenge board
TILE = (435, 300, 20)
SMALL = {3: ("HE STARTS THE", "NEXT GAME")}                                # a second, smaller line on a tile
def _board_sounds(R, q, o):
    st = o.get("stamps") or []; return [(s["at"], "stamp") for s in st] + ([(q["open"], "unlock")] if q["open"] is not None else []) + [(q[k], "stamp") for k in ("lock", "sixty") if q[k] is not None]
@card("board", 8.0, _board_sounds, tiles=.1, open=None, seven=None, lock=None, sixty=None)
def board(c, t, R, q, x, done=None, stamps=None, play=None):
    """done = {"claude": 3, "chatgpt": 0}: how many each has finished before this moment. stamps = [{"ai", "n", "at"}]: results that land now.
    The padlock on 8 opens at q["open"], or is open already if anyone has done 8."""
    done = {"claude": 0, "chatgpt": 0, **(done or {})}; stamps = stamps or []; names = challenges(); w, h, g = TILE; pts = dict.fromkeys(AIS, 0)
    lift = 1.0 if max(done.values()) >= 8 else smooth(t, q["open"], .45) if q["open"] is not None else 0.0
    c.label("8 CHALLENGES, 5 POINTS EACH", 60, 28, 50)
    for n in range(1, 9):
        x0, y0 = 60 + (n - 1) % 4 * (w + g), 112 + (n - 1) // 4 * (h + g); u = ramp(t, q["tiles"] + (n - 1) * .09, .2)
        if not u: continue
        hot = play == n or n == 8 and q["lock"] is not None and t >= q["lock"] or n < 8 and q["seven"] is not None and q["seven"] <= t < (q["lock"] or 99); y = y0 + (1 - u) * 30; c.box(x0, y, w, h, PANEL, .9 * u); (c.frame(x0, y, w, h, WHITE, 6) if hot else None); c.text(str(n), x0 + 24, y + 48, 72, WHITE if hot else SOFT)
        if n == 8 and lift < 1:
            sp = padlock(122, round(lift * 20) * 5); s = slam(t, q["lock"], 1.5) if q["lock"] is not None and t >= q["lock"] else 1; sp = sp if s == 1 else sp.scaled(s); c.put(sp, x0 + w / 2 - sp.w / 2, y + 138 - sp.h / 2, u); 
            if not lift: c.text("LOCKED", x0 + w / 2, y + 258, 50, SOFT, XB, "m", u)
        if n < 8 or lift > .6:
            if n in SMALL: c.text(names[n].upper(), x0 + 24, y + 102, 56, WHITE, XB, alpha=u, fit=w - 48); [c.text(ln, x0 + 24, y + 147 + r * 43, 44, SOFT, BD, alpha=u) for r, ln in enumerate(SMALL[n])]
            else:
                words = names[n].upper().split(); size, L = fit_block(words, w - 48, 108, 56, XB, 1.0)
                for r, ln in enumerate(L): c.text(" ".join(words[k] for k in ln), x0 + 24, y + 118 + r * size, size, WHITE, XB, alpha=u)
        for k, ai in enumerate(AIS):
            hit = next((s for s in stamps if s["ai"] == ai and s["n"] == n), None); sx, sy, sw, sh = x0 + 14 + k * 208, y + h - 82, 200, 68
            ok = R.passed(ai, n)
            if n <= done[ai]: stamp(c, ok, ai, sx, sy, sw, sh)
            elif hit: stamp(c, ok, ai, sx, sy, sw, sh, t, hit["at"])
            elif n < 8 or lift > .6: c.frame(sx, sy, sw, sh, mix(PANEL, AI[ai], .55), 4)
            if n <= done[ai] or (hit and t >= hit["at"]): pts[ai] = ok if is_gap(ok) else pts[ai] if is_gap(pts[ai]) else pts[ai] + 5 * ok
    if q["sixty"] is not None and t >= q["sixty"]: c.label("JUDGES: 60 POINTS", 1860, 28, 50, WHITE, INK, "r", scale=slam(t, q["sixty"]))
    for k, ai in enumerate(AIS):
        x0 = 60 + k * 640; c.box(x0, 762, 620, 100, INK, .9); c.label(NAME[ai], x0, 762, 60, AI[ai], h=100, w=340)
        if is_gap(pts[ai]): c.gap(x0 + 350, 770, 262, 84, "")
        else: c.text(f"{pts[ai]}", x0 + 462, 812, 84, WHITE, XB, "r"); c.text("/ 40", x0 + 478, 818, 56, SOFT)
def corner_board(c, t, R, ai, n, passed_at=None, where="tr", done=None, open8=False):
    """The small board while he plays: which game, which challenge, the 8 squares, the points. Sits top right (or top left)."""
    w, h = 580, 160; x0 = 1920 - w - 24 if where == "tr" else 50; y0 = 24; done = n - 1 if done is None else done; c.box(x0, y0, w, h, INK); c.label(NAME[ai], x0, y0, 50, AI[ai], h=70, w=290); pts = 0; blank = False
    for k in range(1, 9):
        sx, sy, b = x0 + 14 + (k - 1) * 70, y0 + 84, 62; ok = R.passed(ai, k); hit = k == n and passed_at is not None and t >= passed_at
        if k <= done or hit:
            s = slam(t, passed_at) if hit else 1
            if is_gap(ok): c.gap(sx, sy, b, b); blank = True; continue
            pts += 5 * ok; c.box(sx, sy, b, b, AI[ai] if ok else INK); (None if ok else c.frame(sx, sy, b, b, SOFT, 4)); sp = (tick if ok else cross)(b, INK if ok else SOFT); sp = sp if s == 1 else sp.scaled(s); c.put(sp, sx + b / 2 - sp.w / 2, sy + b / 2 - sp.h / 2)
        elif k == 8 and n != 8 and not open8: c.box(sx, sy, b, b, PANEL); c.put(padlock(34), sx + 14, sy + 6)
        elif k == n: c.box(sx, sy, b, b, WHITE); c.text(str(k), sx + b / 2, sy + b / 2, 46, INK, XB, "m")
        else: c.frame(sx, sy, b, b, LINE, 4)
    if blank: c.gap(x0 + 420, y0 + 6, 146, 60)
    else: c.text(f"{pts}/40", x0 + w - 18, y0 + 36, 56, WHITE, XB, "r")
def big_stamp(c, t, R, ai, n, at):
    """PASS or FAIL across the picture, the moment the challenge is settled."""
    if t < at: return
    ok = R.passed(ai, n); s = slam(t, at, 1.9); x, y, w, h = 640, 380, 640, 200
    if is_gap(ok): c.gap(x, y, w, h, f"challenge {n}"); return
    stamp(c, ok, ai, x, y, w, h, t, at)

# ------------------------------------------------------------------ 9. the season strip
def _dots(o, q): return q["dots"] or [.5 + i * .21 for i in range(GAMES)]
def _hide(c, x, y, w, h, soft=6.5):
    """Out of focus so far that nobody can read it, with soft edges."""
    x, y, w, h, p = round(x), round(y), round(w), round(h), 96; r = np.full((h + 2 * p, w + 2 * p, 3), INK, np.uint8); r[p:p + h, p:p + w] = c.a[y:y + h, x:x + w]
    s = cv2.GaussianBlur(cv2.resize(r, ((w + 2 * p) // 8, (h + 2 * p) // 8), interpolation=cv2.INTER_AREA), (0, 0), soft); c.a[y:y + h, x:x + w] = cv2.resize(s, (w + 2 * p, h + 2 * p), interpolation=cv2.INTER_CUBIC)[p:p + h, p:p + w]
def _fate(up): return "STAY UP" if up else "GO DOWN"
@card("season", 11.0, lambda R, q, o: [(d, "tick") for d in _dots(o, q)] + [(q["place"], "stamp"), (q["points"], "stamp"), (q["fate"], "stamp")], dots=None, place=6.6, points=7.6, fate=8.8)
def season(c, t, R, q, x, ai="claude"):
    """One game's 22 results. The last dot, the last place and the last points stay blurred until he says them."""
    at = _dots(None, q); n = sum(t >= a for a in at); plate(c, ai, 60, 36, 92); c.text("THE LAST 22 GAMES", 60 + text_w(NAME[ai], 92) + 66 + 34, 98, 66, WHITE); b, pitch, y = 72, 81.8, 178
    for i in range(GAMES):
        dx = 60 + i * pitch; g = R.game(ai, i + 1); s = slam(t, at[i], 1.5, .1)
        if not s: c.put(ring(b, LINE), dx, y); continue
        if is_gap(g): c.gap(dx, y, b, b); continue
        if i < GAMES - 1 or t >= q["place"]:
            sp = dot(b, RES[g["r"]]); sp = sp if abs(s - 1) < .01 else sp.scaled(s); c.put(sp, dx + b / 2 - sp.w / 2, y + b / 2 - sp.h / 2); c.text(g["r"], dx + b / 2, y + b / 2, 46, INK, XB, "m")
        else: c.put(dot(b, DIM), dx, y); c.text("?", dx + b / 2, y + b / 2, 50, INK, XB, "m")
    # the points climbing, one bar a game (45 px a point would run off: scaled to the best this run reaches)
    base, top = 560, 290; pts = [R.points_after(ai, k) for k in range(1, GAMES + 1)]; best = max([p for p in pts if not is_gap(p)] or [1]); best = max(best, 40)
    for i in range(n):
        if is_gap(pts[i]) or i == GAMES - 1 and t < q["points"]: continue
        u = ramp(t, at[i] if i < GAMES - 1 else q["points"], .2); bh = (base - top) * pts[i] / best * u; c.box(60 + i * pitch, base - bh, b, bh, WHITE if i == n - 1 else LINE)
    c.box(60, base, 21 * pitch + b, 4, SOFT)
    # the two big numbers
    k = min(n, GAMES - 1); last = n >= GAMES; place, seen = R.place_after(ai, GAMES if last else k); points = R.points_after(ai, GAMES if last else k); said = R.get(f"season.{ai}.final_points")
    for title, x0, w, v, cue in (("PLACE", 60, 420, place if is_gap(place) else th(place), "place"), ("POINTS", 520, 380, (said if last else points) if is_gap(said if last else points) else str(said if last else points), "points")):
        c.box(x0, 590, w, 270, INK, .9); c.text(title, x0 + 26, 632, 50, SOFT, BD)
        if cue == "place" and not last and not is_gap(place): c.text(f"GAME {seen}" if seen else "START", x0 + w - 22, 632, 44, SOFT, SB, "r")
        if is_gap(v): c.gap(x0 + 20, 676, w - 40, 160, title.lower()); continue
        hidden = last and t < q[cue]; s = slam(t, q[cue], 1.25) if last and not hidden else 1; c.text(v, x0 + 26, 760, 172, WHITE, XB, scale=max(s, .01), fit=w - 44)
        if hidden: _hide(c, x0, 662, w, 198)
    if last and t >= q["fate"]:
        up = R.stays_up(ai); s = slam(t, q["fate"])
        if is_gap(up): c.gap(940, 650, 390, 150, "up or down")
        else: c.label(_fate(up), 1138, 652, 74, WHITE if up else INK, INK if up else WHITE, "m", h=146, w=390, scale=s); (None if up else c.frame(943, 652, 390, 146, WHITE, 6))
@card("seasons", 7.0, None)
def seasons(c, t, R, q, x):
    """Both seasons, one above the other. Only after both have been read out."""
    for k, ai in enumerate(AIS):
        y = 40 + k * 414; b, pitch = 72, 81.8; plate(c, ai, 60, y, 72); (c.box(60, y - 18, 1800, 4, LINE) if k else None)
        for i in range(GAMES):
            g = R.game(ai, i + 1); dx = 60 + i * pitch; s = slam(t, .2 + i * .035, 1.4, .1)
            if s and is_gap(g): c.gap(dx, y + 122, b, b)
            elif s: c.put(dot(b, RES[g["r"]]), dx, y + 122); c.text(g["r"], dx + b / 2, y + 122 + b / 2, 46, INK, XB, "m")
        p, v, up = R.get(f"season.{ai}.final_place"), R.get(f"season.{ai}.final_points"), R.stays_up(ai); yy = y + 292
        if is_gap(p, v): c.gap(60, yy - 60, 900, 120, "place and points"); continue
        c.text(th(p), 60, yy, 124); c.text(f"{v} POINTS", 420, yy, 92, SOFT); c.label("STAYED UP" if up else "WENT DOWN", 990, yy - 52, 58, WHITE if up else INK, INK if up else WHITE, h=104, w=350); (None if up else c.frame(990, yy - 52, 350, 104, WHITE, 5))

# ------------------------------------------------------------------ 10. the judges. Black, white and grey: no AI colour until the reveal
def _judge(R, j): n = R.get(f"judges.{j}.name"); return n if is_gap(n) else str(n).upper()
GA, GB = (WHITE, INK), (INK, WHITE)
@card("judges", 12.0, lambda R, q, o: [(a, "tick") for a in q["marks"]] + [(a, "stamp") for a in q["answers"] if a is not None], marks=[.6, 1.4, 2.2], ask=4.6, answers=[6.0, 7.4, 8.8])
def judges(c, t, R, q, x):
    c.text("OUT", 60, 66, 60, SOFT); c.text("OF 10", 60, 126, 60, SOFT); c.label("GAME A", 340, 40, 72, *GA, w=490); c.label("GAME B", 850, 40, 72, *GB, w=490); c.frame(850, 40, 490, 96, WHITE, 5)
    for g, x0 in enumerate((340, 850)):
        for k, s in enumerate(("LOOKS", "EASY", "FM")): c.text(s, x0 + 82 + k * 163, 172, 44, SOFT, BD, "m")
    for j in range(3):
        y = 206 + j * 220; u = ramp(t, q["marks"][j], .2); nm = _judge(R, j); panel(c, 60, y, 1280, 204, .88 if u else .45)
        if is_gap(nm): c.gap(76, y + 50, 240, 104, "name")
        else: c.text(nm, 84, y + 102, 62, WHITE, XB, fit=236)
        for g, L in enumerate("AB"):
            for k, (key, _) in enumerate(MARKS):
                if not u: continue
                v = R.mark(j, L, key); mx = 340 + g * 510 + 82 + k * 163
                if is_gap(v): c.gap(mx - 66, y + 36, 132, 132); continue
                c.box(mx - 74, y + 24, 148, 156, WHITE if L == "A" else INK, u); (c.frame(mx - 74, y + 24, 148, 156, SOFT, 4) if L == "B" else None); c.text(v, mx, y + 102, 112, INK if L == "A" else WHITE, XB, "m", u, fit=140)
    a = ramp(t, q["ask"], .25)
    if a:
        for i, s in enumerate(("WHICH ONE", "DID CLAUDE", "MAKE?")): c.text(s, 1376 + (1 - a) * 60, 72 + i * 76, 76, WHITE, XB, alpha=a)
        for j in range(3):
            y = 284 + j * 154; nm, v = _judge(R, j), R.get(f"judges.{j}.thinks_claude_made"); s = slam(t, q["answers"][j]) if q["answers"][j] is not None else 0; panel(c, 1370, y, 490, 138)
            if is_gap(nm): c.gap(1384, y + 30, 210, 78, "")
            else: c.text(nm, 1390, y + 69, 52, SOFT, XB, fit=210)
            if not s: continue
            if is_gap(v): c.gap(1620, y + 16, 226, 106, "")
            else: c.label(f"GAME {v}", 1736, y + 26, 56, *(GA if v == "A" else GB), "m", h=86, w=226, scale=s); (c.frame(1623, y + 26, 226, 86, WHITE, 5) if v == "B" else None)
def judge_tag(c, t, R, j, letter=None, at=0.0):
    """Under a judge's own clip: who it is, which game, the three marks. No total."""
    nm = _judge(R, j); c.gap(60, 700, 360, 96, "name") if is_gap(nm) else c.label(nm, 60, 700, 72)
    if letter is None or t < at: return
    x0 = 60; x0 += c.label(f"GAME {letter}", x0, 806, 50, *(GA if letter == "A" else GB))[2] + 14
    for k, (key, title) in enumerate(MARKS):
        v = R.mark(j, letter, key); s = f"{('LOOKS', 'EASY', 'FM')[k]} {'?' if is_gap(v) else v}"; r = c.label(s, x0, 806, 50, INK, WHITE); x0 += r[2] + 14

# ------------------------------------------------------------------ the reveal: which game was which
@card("reveal", 5.0, lambda R, q, o: [(q["name"], "boom")], name=.6)
def reveal(c, t, R, q, x):
    """Game A and Game B side by side, no colour. On his word both names land."""
    a = R.get("game_a_was_made_by"); shown = t >= q["name"]; s = slam(t, q["name"], 2.0, .15)
    for L, x0 in (("A", 0), ("B", 962)):
        ai = a if is_gap(a) else a if L == "A" else other(a); im = fill(x.game("claude" if is_gap(ai) else ai, t), 958, H) if not is_gap(ai) else None
        if im is not None:
            if not shown: g = cv2.cvtColor(cv2.cvtColor(im, cv2.COLOR_RGB2GRAY), cv2.COLOR_GRAY2RGB); im = cv2.convertScaleAbs(cv2.GaussianBlur(g, (0, 0), 14), alpha=.5)
            else: im = cv2.convertScaleAbs(cv2.GaussianBlur(im, (0, 0), 3), alpha=.42)
            c.image(im, x0, 0)
        c.label(f"GAME {L}", x0 + 479, 130, 130, *(GA if L == "A" else GB), "m"); (c.frame(x0 + 479 - round(text_w(f"GAME {L}", 130)) / 2 - 47, 130, round(text_w(f"GAME {L}", 130)) + 94, 174, WHITE, 6) if L == "B" else None)
        if not shown: c.text("?", x0 + 479, 510, 300, WHITE, XB, "m")
        elif is_gap(ai): c.gap(x0 + 120, 400, 720, 220, "who made it")
        else: plate(c, ai, x0 + 479, 452, 150, "m", s); c.label("MADE BY", x0 + 479, 350, 66, INK, WHITE, "m")
    c.box(958, 0, 4, H, INK)

# ------------------------------------------------------------------ 11. the score out of 100, loser first
@card("final", 11.0, lambda R, q, o: [(q["loser_end"] or q["loser"] + 1.5, "stamp"), (q["winner_end"] or q["winner"] + 1.7, "boom")], loser=.6, loser_end=None, winner=5.2, winner_end=None, tie=None)
def final(c, t, R, q, x):
    """The loser's side fills first, then the winner's. On a draw Claude's side goes first and the judges settle it."""
    w = R.winner(); first = "claude" if is_gap(w) or w == "draw" else other(w); c.label("OUT OF 100", 60, 764, 74)
    for ai, x0 in (("claude", 60), ("chatgpt", 980)):
        k = "loser" if ai == first else "winner"; at = q[k]; long = max(.3, q[k + "_end"] - at) if q[k + "_end"] else 1.6; on = t >= at; u = ease_in_out(clamp01((t - at) / long)); won = w == ai and u >= 1; m = x0 + 440
        c.box(x0, 40, 880, 690, PANEL if not won else AI[ai], 1.0 if won else .9); plate(c, ai, x0, 40, 92, w=880) if not won else c.label(NAME[ai], x0, 40, 92, INK, AI[ai], w=880)
        cp, jp, tot, txt = R.challenge_points(ai), R.judge_points(ai), R.total(ai), R.score_text(ai); fg = INK if won else WHITE
        if not on: c.text("?", m, 380, 300, LINE, XB, "m"); continue
        if is_gap(tot): c.gap(x0 + 60, 200, 760, 320, "score"); continue
        num = txt if u >= 1 else (f"{float(tot) * u:.1f}" if "." in txt else str(int(float(tot) * u))); c.text(num, m, 330, 340 if "." not in txt else 260, fg, XB, "m")
        for k, (s, v, of) in enumerate((("CHALLENGES", cp, 40), ("JUDGES", jp, 60))):
            y = 552 + k * 86; got = max(0.0, min(float(v), float(tot) * u - (0 if k == 0 else float(cp)))); bx, bw = x0 + 400, 330
            c.text(s, x0 + 30, y + 30, 52, fg, BD); c.box(bx, y + 6, bw, 48, mix(INK, AI[ai], .2) if won else LINE); c.box(bx, y + 6, bw * got / of, 48, INK if won else AI[ai]); val = f"{float(v):.1f}".rstrip("0").rstrip("."); c.text(val, x0 + 856, y + 30, 54, fg, XB, "r", 1 if u >= 1 else 0)
    if w == "draw" and q["tie"] is not None and t >= q["tie"]:
        votes = [R.get(f"judges.{j}.would_play_again") for j in range(3)]; L = R.letter("claude")
        if is_gap(L, *votes): c.gap(360, 200, 1200, 360, "which would they play again"); return
        n = sum(v == L for v in votes); ai = "claude" if n >= 2 else "chatgpt"; s = slam(t, q["tie"]); c.box(0, 0, W, 750, INK, .7); c.label("WHICH WOULD YOU PLAY AGAIN?", 960, 180, 72, a="m", scale=s); plate(c, ai, 960, 310, 170, "m", s); c.label(f"{max(n, 3 - n)} OF 3", 960, 560, 110, a="m", scale=s)

# ------------------------------------------------------------------ 12. end card
_BOARD = []
@card("end", 6.4, lambda R, q, o: [(q["discord"], "stamp")], grow=.35, discord=1.2, online=2.0)
def end(c, t, R, q, x):
    """The final scoreboard shrinks into the box where YouTube's own next-video picture goes, and the end card comes up around it.
    The Discord is the biggest line under the logo. From 1.3 s everything is still for 5 s: the least YouTube lets a next-video box have."""
    sys.path.insert(0, os.path.join(look.VID, "..", "statics")); u = ease_in_out(clamp01((t - q["grow"]) / .6)); k = clamp01((u - .55) / .45)
    if not _BOARD: b = Canvas(c.a.copy()); draw_card("final", b, 99.0, R, x, dict(tie=None)); _BOARD.append(b.a)
    logo = _logo(); c.put(logo, 1390 - logo.w / 2, 70, k); c.text("Follow for more", 1390, 330, 88, WHITE, XB, "m", k)
    if R.d.get("games_online") is True: c.label("PLAY BOTH GAMES: LINK BELOW", 1390, 420, 48, WHITE, INK, "m", scale=slam(t, q["online"]) or .01, alpha=1.0 if t >= q["online"] else 0.0)
    c.text("Join the Discord", 60, 610, 66, SOFT, BD, alpha=k); c.label("discord.gg/4kvXDZRBnh", 60, 666, 104, WHITE, INK, w=1270, name=XB, scale=slam(t, q["discord"]) or .01, alpha=1.0 if t >= q["discord"] else 0.0)
    c.text("knowitball.co.uk/beta", 60, 880, 84, WHITE, XB, alpha=k)
    bx, by, bw = 60 * u, 60 * u, W + (800 - W) * u; bh = bw * H / W; c.image(cv2.resize(_BOARD[0], (round(bw), round(bh)), interpolation=cv2.INTER_AREA) if u else _BOARD[0], bx, by); (c.frame(bx, by, bw, bh, WHITE, 5) if u else None)
_LOGO = []
def _logo():
    if not _LOGO:
        import kit2
        from PIL import Image
        im = Image.new("RGBA", (1000, 240)); kit2.brand_big(im, y=40, icon=136, cx=500, size=92); _LOGO.append(Sprite(im.crop(im.getbbox())))
    return _LOGO[0]

# ------------------------------------------------------------------ the same shot after rounds 1, 2 and 3
def round_tag(c, t, ai, n):
    """Whose game, and after which round. On from the first picture: the shot is only two seconds."""
    r = plate(c, ai, 60, 860, 100); c.label(f"ROUND {n}", 60 + r[2], 860, 100, scale=slam(t, -.06, 1.2, .16) or 1.0)

# ------------------------------------------------------------------ what each game took. Counts up, one row after the other
@card("cost", 5.6, lambda R, q, o: [(a + .8, "tick") for a in q["rows"]], rows=[.15, 1.35, 2.55])
def cost(c, t, R, q, x):
    c.label("WHAT IT TOOK", 60, 40, 60); T = {ai: [add_up([R.get(f"minutes.{ai}.{i}") for i in range(3)], sum), R.get(f"messages_sent.{ai}"), R.get(f"lines_of_code.{ai}")] for ai in AIS}
    for ai, x0 in (("claude", 620), ("chatgpt", 1260)): plate(c, ai, x0, 40, 74, w=600)
    for i, name in enumerate(("MINUTES", "MESSAGES", "LINES OF CODE")):
        y = 166 + i * 194; at = q["rows"][i]; u = ramp(t, at, .2); v = ease_out_cubic(clamp01((t - at) / .8)); both = [T[ai][i] for ai in AIS]; top = max([b for b in both if not is_gap(b)] or [1]) or 1; panel(c, 60, y, 1800, 178, .88 if u else .45); c.text(name, 100, y + 89, 62, WHITE if u else DIM, XB)
        for ai, x0 in (("claude", 620), ("chatgpt", 1260)):
            n = T[ai][i]
            if not u: continue
            if is_gap(n): c.gap(x0, y + 20, 580, 138, name.lower()); continue
            (c.digits(f"{round(n * v):,}", x0 + 300, y + 74, 116, WHITE, a="m") if v < 1 else c.text(f"{n:,}", x0 + 300, y + 74, 116, WHITE, a="m")); c.box(x0 + 30, y + 148, 540, 14, LINE); c.box(x0 + 30, y + 148, 540 * n * v / top, 14, AI[ai])

# ------------------------------------------------------------------ both games on the same moment: a goal in each
@card("both", 3.0, None)
def both(c, t, R, q, x):
    c.nocam = True
    for ai, x0 in (("claude", 0), ("chatgpt", 962)): c.image(x.goal(ai, t), x0, 0); plate(c, ai, x0 + 479, 900, 112, "m")
    c.box(958, 0, 4, H, INK)

# ------------------------------------------------------------------ the series: one running score across the Claude v ChatGPT films
@card("series", 2.8, lambda R, q, o: [(q["points"], "stamp")] + ([] if o.get("so_far") else [(q["next"], "stamp")]), points=.3, next=1.2)
def series(c, t, R, q, x, so_far=False):
    S = R.series(so_far); c.label("SERIES SO FAR" if so_far else "THE SERIES", 960, 40, 92, a="m"); s = slam(t, q["points"])
    for ai, x0 in (("claude", 60), ("chatgpt", 980)):
        c.box(x0, 190, 880, 400, PANEL, .9); plate(c, ai, x0, 190, 92, w=880)
        if s: c.gap(x0 + 240, 340, 400, 220, "the series") if is_gap(S) else c.text(S[ai], x0 + 440, 458, 230, WHITE, XB, "m", scale=s)
    if not so_far and not is_gap(S) and S["next"]: a = ramp(t, q["next"], .15); c.text("NEXT", 60, 678, 76, SOFT, XB, alpha=a); c.text(S["next"], 300, 678, 76, WHITE, XB, alpha=a, fit=1560)

# ------------------------------------------------------------------ small labels over his face (kit cue for R1: "rules card, count on your fingers")
@card("rounds", 6.0, lambda R, q, o: [(a, "stamp") for a in q["on"]], on=[1.8, 3.2, 4.6])
def rounds(c, t, R, q, x):
    for i, m in enumerate((60, 30, 30)):
        s = slam(t, q["on"][i]); 
        if s: c.label(f"ROUND {i + 1}: {m} MIN", 60, 220 + i * 150, 84, scale=s)


# ------------------------------------------------------------------ trying the cards out
class TestFootage:
    """Pictures from the private practice game, only for trying cards. Everything made with it is stamped TEST."""
    def __init__(self, folder=None): self.dir = folder or os.path.join(MEDIA, "test", "game"); self.v = {}
    def pic(self, k, t, fps=15):
        if k not in self.v:
            cap = cv2.VideoCapture(os.path.join(self.dir, k + ".mp4")); self.v[k] = [cap, max(1, int(cap.get(cv2.CAP_PROP_FRAME_COUNT))), -9, None]
        V = self.v[k]; i = int(t * fps) % V[1]
        if i != V[2]:
            if i != V[2] + 1: V[0].set(cv2.CAP_PROP_POS_FRAMES, i)
            ok, im = V[0].read(); V[2] = i; V[3] = cv2.cvtColor(im, cv2.COLOR_BGR2RGB) if ok else V[3]
        return V[3]
    def game(self, ai, t): return self.pic("matchA" if ai == "claude" else "matchB", t)[130:1000, 60:1300]
    def bg(self, t): return self.pic("matchA", t)
    def goal(self, ai, t): return fill(self.pic("matchA" if ai == "claude" else "matchB", t + 3)[0:810, 600:1318], 958, H)
    def wave(self, t): return [abs(math.sin(i * .9 + t * 9) * math.cos(i * .37 - t * 5)) * (.35 + .65 * abs(math.sin(t * 3 + i * .1))) for i in range(48)]

SHOTS = {  # which moment of each card to look at, and with which options
    "cold": [(1.0, {}), (3.0, {}), (7.0, {})], "table": [(1.2, {}), (3.6, {}), (6.4, {})], "prompt": [(6.0, {}), (12.5, {})], "models": [(6.0, {})], "clock": [(2.0, {}), (6.0, {})],
    "finished": [(6.0, dict(ai="claude")), (6.0, dict(ai="chatgpt"))], "complaints": [(5.0, {}), (11.5, {})],
    "board": [(3.0, dict(_at=dict(seven=1.0, lock=2.0, sixty=2.5))), (3.0, dict(done={"claude": 3, "chatgpt": 0}, stamps=[dict(ai="claude", n=4, at=1.0)], play=4)), (3.0, dict(done={"claude": 8, "chatgpt": 8}))], "corner": [(3.0, {})], "bigstamp": [(3.0, {})],
    "season": [(3.4, dict(ai="claude")), (6.2, dict(ai="claude")), (10.0, dict(ai="claude")), (10.0, dict(ai="chatgpt"))], "seasons": [(4.0, {})], "judges": [(3.5, {}), (10.5, {})], "judgetag": [(2.0, {})],
    "reveal": [(.4, {}), (2.0, {})], "final": [(4.0, {}), (9.5, {})], "end": [(.65, {}), (6.0, {})], "rounds": [(5.5, {})],
    "same": [(1.0, {})], "cost": [(1.0, {}), (5.0, {})], "both": [(1.5, {})], "series": [(2.4, {}), (1.2, dict(so_far=True))]}
def paint(name, t, R, x, opt, cam=True):
    """One finished frame of a card (or of an overlay, over test footage)."""
    full = x.bg(t)
    if name in ("clock", "corner", "bigstamp", "judgetag", "rounds", "same"):
        c = Canvas(fill(full).copy())
        if name == "clock": clock_bar(c, 1, 60, 3600 - 300 * t, {"claude": R.get("minutes.claude.0"), "chatgpt": R.get("minutes.chatgpt.0")}) if t > 4 else clock_bar(c, 1, 60, 3600 - 300 * t)
        if name == "corner": corner_board(c, t, R, "claude", 6, 1.0)
        if name == "bigstamp": big_stamp(c, t, R, "claude", 2, 1.0); corner_board(c, t, R, "claude", 2, 1.0)
        if name == "judgetag": judge_tag(c, t, R, 0, "A", 0.5)
        if name == "rounds": draw_card("rounds", c, t, R, x)
        if name == "same": round_tag(c, t, "claude", 1)
    else: opt = dict(opt); at = opt.pop("_at", None); c = Canvas(backdrop(full).copy()); draw_card(name, c, t, R, x, at, **opt)
    if cam and name not in ("cold", "reveal", "end", "judgetag", "rounds", "both"): webcam(c, np.full((310, 552, 3), 92, np.uint8)); _face(c)
    return c
def _face(c):
    x, y, w, h = CAM; c.put(dot(120, (150, 150, 150)), x + w / 2 - 60, y + 60); c.box(x + w / 2 - 110, y + 200, 220, 110, (150, 150, 150))

def main():
    p = argparse.ArgumentParser(); p.add_argument("names", nargs="*"); p.add_argument("--test", action="store_true"); p.add_argument("--video", action="store_true"); p.add_argument("--out"); a = p.parse_args()
    R = Results(test=a.test); x = TestFootage(); out = a.out or os.path.join(MEDIA, "test" if a.test else "check", "cards"); os.makedirs(out, exist_ok=True); names = a.names or list(SHOTS); t0 = time.time(); thumbs = []
    stampit = True     # footage here is always test footage, so the stamp is always on
    if a.video:
        from facecam_fx import Writer
        secs = 0
        with Writer(os.path.join(out, "all-cards.mp4"), W, H, FPS, crf=26) as wr:
            for n in [k for k in names if k in CARDS]:
                for opt in ([{}, dict(so_far=True)] if n == "series" else [dict(ai="claude"), dict(ai="chatgpt")] if n in ("season", "finished") else [dict(stamps=[dict(ai="claude", n=k, at=1.2 + k * .55) for k in range(1, 9)])] if n == "board" else [{}]):
                    _BOARD.clear(); L = CARDS[n]["secs"]; cues = dict(open=5.0) if n == "board" else None
                    for i in range(int(L * FPS)):
                        if i % 2: wr.write(im); continue                                  # this reel is only for looking: every second picture, shown twice
                        t = i / FPS; c = Canvas(backdrop(x.bg(t)).copy()) if n != "rounds" else Canvas(fill(x.bg(t)).copy()); draw_card(n, c, t, R, x, cues, **opt); im = finish(c, stampit); wr.write(im)
                    secs += L; print(f"  {n} {opt.get('ai', '')} {L:.0f}s  ({time.time() - t0:.0f}s gone)", flush=True)
        print(f"{secs:.0f} s of cards in {time.time() - t0:.0f} s: {out}/all-cards.mp4"); return
    for n in names:
        for i, (t, opt) in enumerate(SHOTS[n]):
            _BOARD.clear()
            im = finish(paint(n, t, R, x, opt), stampit); f = os.path.join(out, f"{n}-{i + 1}.png"); cv2.imwrite(f, cv2.cvtColor(im, cv2.COLOR_RGB2BGR)); thumbs.append(cv2.resize(im, (480, 270), interpolation=cv2.INTER_AREA))
    cols = 4; rows = -(-len(thumbs) // cols); sheet = np.zeros((rows * 278, cols * 488, 3), np.uint8)
    for i, im in enumerate(thumbs): y, xx = i // cols * 278, i % cols * 488; sheet[y:y + 270, xx:xx + 480] = im
    cv2.imwrite(os.path.join(out, "sheet-480.png"), cv2.cvtColor(sheet, cv2.COLOR_RGB2BGR)); print(f"{len(thumbs)} pictures in {time.time() - t0:.0f} s: {out}")
if __name__ == "__main__": main()
