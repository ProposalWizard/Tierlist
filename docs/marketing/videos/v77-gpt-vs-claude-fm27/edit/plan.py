"""v77: the plan of the video, and the machine that lays the day's takes out along it. Run through cut.py, not on its own.
PARTS is the order, the target length and the reason. Change the numbers here, or change timeline.json by hand afterwards."""
import json, os, re
import numpy as np
from eyes import Eyes
from hear import WILD, find_line, last_clean, lay, level, norm, phrases, quiet_line, said, script_tokens, takes, tidy, words
from look import HERE, MEDIA
from results import AIS, is_gap

# key, what, target seconds, music, why
PARTS = [
 ["open", "Both games, the job, the judges", 23, None, "A1 shows both games side by side 4 s in and is done with its hook by 8 s. Ours has both screens on frame 1 and three new pictures in 23 s."],
 ["bias", "Why Harry can't judge", 13, None, "The one honest line that makes the judges matter. His face, because it is about him. Out of it by 0:36."],
 ["prompt", "Claude writes the prompt, ChatGPT checks it", 13, "02-working-it-out", "The fairness proof. Moving words, never a still page: A1's weakest stretch was 22 s of still small text."],
 ["models", "Both names, both on High", 8, "02-working-it-out", "One card, one look. Answers the first comment before it is typed."],
 ["round1", "One hour, sped up, with each check-in", 28, "02-working-it-out", "60 minutes in under half a minute. The clock moves the whole time and each check-in is a new thing on screen. The first game has to be on by 1:30."],
 ["play1", "First play of both games", 80, None, "The first pay-off, and the first laugh. A1 has a game running at 1:10. Cut on his reactions: something new every 4 to 6 s."],
 ["rules", "The rounds, the points, the padlock, the series so far", 24, None, "Rules land better once they have seen the games. A1 shows its padlock at 2:15 for the same reason: a new question right after the first pay-off."],
 ["round2", "Three complaints each, 30 minutes", 40, "02-working-it-out", "Shorter than round 1. In A2, rounds 3 and 4 of the same loop are where it starts to feel long."],
 ["play2", "Quick play: did it fix them?", 40, None, "The six complaints get ticked or crossed off. A question with an answer every few seconds."],
 ["round3", "The last 30 minutes", 22, "02-working-it-out", "Shorter again. Only what is new."],
 ["finished", "I'm finished: both last messages", 25, None, "A2's AIs answer out loud with a sound wave, and it holds. Theirs are real words, read by a computer voice, and the card says so."],
 ["grew", "The same shot after rounds 1, 2 and 3", 12, "02-working-it-out", "The best idea in A5 (Tikoco): one shot, three times, so you see each game grow. Two seconds each, Claude's three, then ChatGPT's three."],
 ["ladder", "Challenges 1 to 5, game against game", 200, None, "40 s a challenge: line, game one, stamp, game two, stamp. Ten stamps in 200 s."],
 ["mission", "The mission: 22 games in each", 120, "05-under-the-cosh", "What the title promises. The last number stays blurred until he says it: A2's best 40 seconds is a blurred number."],
 ["maths", "Does it add up?", 30, None, "Short. It pays off the points they just watched."],
 ["sacked", "Number 8 opens: get sacked", 130, "11-final-boss", "Allowed to run long. A1's chase (6:38 to 8:09) is the peak of that video. Every failed try stays in."],
 ["score", "What it took, then the score out of 40", 16, None, "Minutes, messages and lines of code count up (A5's board, with real numbers). Then one number each, and why it is not over."],
 ["judges", "Three blind judges", 115, None, "New faces after 12 minutes of one. Their reactions first, then the marks, then the guess."],
 ["reveal", "Who made which, a goal in each, who won, the series", 46, None, "No music under the pause. A1 spends 4 s on its verdict and it feels thrown away: ours gets 46. A goal in both games side by side comes first: none of the reference videos ever compares the two (A6)."],
 ["end", "The last word and the end card", 12, "08-lobby", "Last words are Follow for more. The scoreboard shrinks into the end card (A6), and it stands still for the 5 s YouTube needs."]]
FIRST_GAME_BY = 90.0                       # the first game must be playing by 1:30
MOVABLE = ["M1", "R1"]                     # lines that leave the start, in this order, if the first game would come too late
KEYS = {1: "twentieth bottom eleven sixteen united", 2: "pound no yes rejected offer laughed accepted", 3: "signed starting starts start bought plays team accepted", 4: "goal scored score one nil", 5: "goal keeper lost won nil lose",
        6: "up down points won lost safe win", 7: "adds points right wrong same", 8: "sacked fired sack gone board out"}
ROUND_MIN = {1: 60, 2: 30, 3: 30}
BROKE = set("broken broke breaks bug bugs bugged glitch glitched glitching stuck vanished vanishes disappeared floating frozen crashed".split())      # he says one of these: the thing gets its own two seconds, close up


def prompter(): return {l["k"]: l for l in json.load(open(os.path.join(HERE, "..", "kit", "prompter.json")))}
def clock(s): return f"{int(s // 60)}:{s % 60:04.1f}"


class Reel:
    """Files of one kind, one after the other, on one clock. Every word and every loudness on that clock."""
    def __init__(self, files, test):
        self.f, self.at, self.W, lv, t = files, [], [], [], 0.0
        for f in files:
            self.at.append(t); L = level(f, test); n = int(round(f["secs"] * 100)); L = np.pad(L[:n], (0, max(0, n - len(L))), constant_values=-90); lv.append(L); self.W += [[w, a + t, b + t] for w, a, b in words(f, test)]; t += n / 100
        self.secs = t; self.lv = np.concatenate(lv) if lv else np.zeros(1); self.T, self.idx = said(self.W); talk = [self.lv[int(a * 100):int(b * 100) + 1] for _, a, b in self.W]
        self.quiet = quiet_line(self.lv) if not talk else float(min(max(-52.0, np.percentile(self.lv[self.lv > -85], 10) + 7), np.percentile(np.concatenate(talk), 60) - 12))
    def where(self, t):
        if not self.f: return None, 0.0
        i = max(0, sum(x <= t + 1e-6 for x in self.at) - 1); return self.f[i]["id"], round(t - self.at[i], 2)
    def on_reel(self, fid, s): return self.at[[f["id"] for f in self.f].index(fid)] + s
    def time(self, mark):
        """'obs-1305 03:12' -> seconds on this reel."""
        fid, s = mark.split(); m, sec = s.split(":")
        if fid not in [f["id"] for f in self.f]: raise SystemExit(f"takes.json: there is no file called {fid} (\"{mark}\")")
        return self.on_reel(fid, int(m) * 60 + float(sec))
    def split(self, a, b):
        """[(file, from, seconds)]: a stretch that runs over the end of a file becomes two."""
        cuts = [a] + [x for x in self.at if a + .04 < x < b - .04] + [b]; return [(*self.where(p), round(q - p, 2)) for p, q in zip(cuts, cuts[1:])]


class Take:
    def __init__(self, reel, line, t, every):
        self.reel, self.line, self.t, self.every = reel, line, t, every; self.a, self.b = reel.W[t["a"]][1], reel.W[t["b"]][2]
        ia = reel.idx.index(t["a"]); ib = len(reel.idx) - 1 - reel.idx[::-1].index(t["b"]); self.m = lay(line, reel.T, ia, ib); lo = reel.W[t["a"] - 1][2] + .02 if t["a"] else 0; hi = reel.W[t["b"] + 1][1] - .02 if t["b"] + 1 < len(reel.W) else reel.secs
        self.again = self.restart(); self.stretched(); self.pieces = tidy(reel.lv, self.a, self.b, max(0, min(lo, self.a)), max(hi, self.b), reel.quiet)
    def restart(self):
        """He said a word or two, stopped for a second and a half or more, and began again? Then the take starts after the stop. -> the stretch to listen to again"""
        r = self.reel; i0, i1 = int(self.a * 100), int(self.b * 100); q = r.lv[i0:i1] <= r.quiet; k = 0; last = None
        while k < len(q):
            if q[k]:
                e = k
                while e < len(q) and r.lv[i0 + e] <= r.quiet + 2: e += 1
                if e - k >= 150 and e < len(q): last = (self.a + k / 100, self.a + e / 100)
                k = e
            k += 1
        if not last: return None
        ws = r.W[self.t["a"]:self.t["b"] + 1]; before = sum(w[1] < last[0] + .1 for w in ws); nxt = next((w[1] for w in ws if w[1] >= last[1] - .1), self.b)
        if before <= 6 and before < len(ws) * .6 and nxt - last[1] > .3: self.a = last[1]; return last[1] - .15, self.b + .3
        return None
    def stretched(self):
        """The word finder sometimes pulls a first word back over the silence before it, or a last word on over the silence after it."""
        r = self.reel; first, last = r.W[self.t["a"]], r.W[self.t["b"]]
        for w, end in ((first, 0), (last, 1)):
            if w[2] - w[1] < 1.0 or (end == 0 and self.a > w[1] + .01): continue
            i0 = int(w[1] * 100); q = r.lv[i0:int(w[2] * 100)] <= r.quiet; best = (0, 0); k = 0
            while k < len(q):
                e = k
                while e < len(q) and q[e]: e += 1
                if e - k > best[1] - best[0]: best = (k, e)
                k = e + 1
            if best[1] - best[0] < 50: continue
            if end: self.b = max(self.a + .2, w[1] + best[0] / 100)
            else: self.a = min(self.b - .2, w[1] + best[1] / 100)
    def word(self, tok, nth=1):
        """When he says a script word (its nth time in the line), on the reel. None if he did not say it."""
        k = 0
        for x, p, q in self.m:
            if x == tok:
                k += 1
                if k == nth: return self.reel.W[self.reel.idx[p]][1] if p is not None else None
    def blank(self, nth=1):
        """The words he put in the nth [BLANK]: (start, end, words)."""
        B = [(p, q) for x, p, q in self.m if x in WILD]
        if len(B) < nth or B[nth - 1][0] is None: return None
        p, q = B[nth - 1]; return self.reel.W[self.reel.idx[p]][1], self.reel.W[self.reel.idx[q]][2], self.reel.T[p:q + 1]
    def heard(self, t, or_=None):
        """Seconds into the cut line at which reel time t is heard (the dead air is gone)."""
        if t is None: return or_
        s = 0.0
        for a, b in self.pieces:
            if t < a: return round(s, 2)
            if t <= b: return round(s + t - a, 2)
            s += b - a
        return round(s, 2)
    @property
    def secs(self): return sum(b - a for a, b in self.pieces)


class Planner:
    def __init__(self, day, R):
        self.day, self.R, self.P = day, R, prompter(); self.clips, self.notes, self.part = [], [], None; F = day["files"]; test = day["test"]; self.test = test
        self.screen = Reel([f for f in F if f["kind"] == "screen"], test); self.face = Reel([f for f in F if f["kind"] == "face"], test)
        self.judge = {j: Reel([f for f in F if f["kind"] == "judge" and f.get("judge") == j], test) for j in (1, 2, 3)}; self.used, self.look, self.again, self.tries = {}, {}, [], self.script_tries(); self.eyes = Eyes(test, (day.get("screen") or {}).get("cam")); self.hands = []
    def note(self, s): (self.notes.append(s) if s not in self.notes else None)
    def script_tries(self):
        """Every stretch of the OBS sound where he is saying a script line, or starts one and breaks off. Those never count as him playing."""
        S, out = self.screen, []
        for k, l in self.P.items():
            if k in ("C1", "C3", "Z1", "Z2", "Z3") or not S.f: continue
            out += [(S.W[t["a"]][1], S.W[t["b"]][2]) for t in takes(l["t"], S.W, S.T, S.idx) if t["score"] >= .62]; toks = l["t"].split()
            if len(toks) >= 8:
                for a, b, sc in find_line(" ".join(toks[:6]), S.T):
                    if sc >= .8:
                        i = S.idx[b]
                        while i + 1 < len(S.W) and S.W[i + 1][1] - S.W[i][2] < .8 and S.W[i][2] - S.W[S.idx[a]][1] < 15: i += 1
                        out.append((S.W[S.idx[a]][1], S.W[i][2]))
        return out

    # ---- finding lines
    def all_takes(self, key, reel=None, a=0, b=9e9, line=None):
        line = line or self.P[key]["t"]; home = self.screen if "(OBS" in self.P[key]["c"] or "OBS" in self.P[key]["c"] or "CHECK" in self.P[key]["c"] else self.face
        for r in ([reel] if reel else [home, self.face if home is self.screen else self.screen]):
            t = [x for x in takes(line, r.W, r.T, r.idx) if a <= r.W[x["a"]][1] and r.W[x["b"]][2] <= b]
            if last_clean(t): return r, t
        return home, []
    def take(self, key, reel=None, a=0, b=9e9, line=None, tag=""):
        """The last clean take of a script line between a and b (reel seconds), or None."""
        force = (self.day.get("best") or {}).get(key + tag); r, T = self.all_takes(key, reel, a, b, line); t = last_clean(T)
        if force:
            r = self.screen if any(f["id"] == force.split()[0] for f in self.screen.f) else self.face; x = r.time(force); _, T = self.all_takes(key, r, line=line); t = min(T, key=lambda q: abs(r.W[q["a"]][1] - x)) if T else None
        if t is None: self.used[key + tag] = None; return None
        k = Take(r, line or self.P[key]["t"], t, T); self.used[key + tag] = k
        if k.again: f, s = r.where(k.again[0]); self.again.append((f, s, s + k.again[1] - k.again[0]))
        if not t["clean"]: f, s = r.where(k.a); self.note(f"CHECK {key}{tag} ({f} {clock(s)}): {t['why']}")
        return k

    # ---- laying clips
    def add(self, show, file=None, frm=0.0, secs=1.0, **kw):
        c = dict(part=self.part, show=show, file=file, **{"from": round(frm, 2)}, secs=round(secs, 2)); c.update({k: v for k, v in kw.items() if v not in (None, [], {})}); self.clips.append(c); return c
    def missing(self, key, secs=None, text=None, tag=""):
        t = text or self.P[key]["t"]; self.add("missing", None, 0, secs or max(2.0, len(t.split()) / 3.7), key=key + tag, says=t, why="No take of this line was found. Film it, or take this out."); self.note(f"MISSING {key}{tag}: {t[:80]}")
    def breathe(self, reel, t0, d):
        """Over 5.5 s of only his face: go closer halfway, where a sentence ends or he takes a breath. -> [(seconds in, how long)]"""
        W = [w for w in reel.W if t0 <= w[1] and w[2] <= t0 + d] if d > 5.5 else []; G = [((p[2] + n[1]) / 2 - t0, 2 * (p[0][-1:] in ".?!") + (p[0][-1:] == ",") + min(1, 2 * (n[1] - p[2]))) for p, n in zip(W, W[1:])]; G = [(s - 2 * abs(x - d / 2) / d, x) for x, s in G if 2 <= x <= d - 2]
        if not G: return [(0.0, d)]
        x = round(max(G)[1], 2); return self.breathe(reel, t0, x) + [(round(x + a, 2), b) for a, b in self.breathe(reel, t0 + x, round(d - x, 2))]
    def pieces(self, reel, P, show, card=None, into=0.0, zoom=None, **kw):
        """Lay the pieces of one line. card time runs on across the pieces."""
        for a, b in P:
            for f, s, d in [(f, round(s + x, 2), y) for f, s, d in reel.split(a, b) for x, y in (self.breathe(reel, reel.on_reel(f, s), d) if show == "face" else [(0.0, d)])]:
                c = self.add(show, f, s, d, **kw); s0 = into
                if show == "screen" and not zoom and not kw.get("clock"): z = self.menu(f, s, d); c.update({"zoom": z} if z else {})
                if card: c["card"] = {**card, "into": round(s0, 2)}
                if zoom: z = [[round(max(0, t - a), 2), w] for t, w in zoom if t < b]; early = [w for t, w in z if t <= 0]; c["zoom"] = ([[0, early[-1]]] if early else [[0, "wide"]]) + [q for q in z if q[0] > 0]
                if kw.get("over"): c["over"] = [{**o, **({"at": round(o["at"] - s0, 2)} if "at" in o else {}), **({"on": [round(x - s0, 2) for x in o["on"]]} if "on" in o else {})} for o in kw["over"]]
                if kw.get("clock"): rnd, t0, _ = kw["clock"]; c["clock"] = [rnd, round(ROUND_MIN[rnd] * 60 - (reel.on_reel(f, s) - t0), 1)]
                into += d
        return into
    def say(self, key, show="face", card=None, lead=0.0, hold=0.0, why=None, t=None, zoom=None, **kw):
        """One script line: its cut pieces, on his face, on the screen or under a card. lead / hold = quiet seconds before and after."""
        t = t or self.take(key)
        if t is None: self.missing(key); return None
        txt = " ".join(w[0] for w in t.reel.W[t.t["a"]:t.t["b"] + 1])
        if lead: f, s = t.reel.where(t.pieces[0][0]); self.add(show, f, max(0, s - lead), lead, quiet=True, line=key, **({"card": {**card, "into": 0}} if card else {}), **{k: v for k, v in kw.items() if k in ("behind", "cam")})
        self.pieces(t.reel, t.pieces, show, card, lead, zoom, line=key, says=txt, why=why, **kw)
        if hold: f, s = t.reel.where(t.pieces[-1][1]); self.add(show, f, s, hold, quiet=True, line=key, **({"card": {**card, "into": round(lead + t.secs, 2)}} if card else {}), **{k: v for k, v in kw.items() if k in ("behind", "cam")})
        return t
    def zooms(self, reel, a, b):
        """Whichever AI he names gets big, 0.15 s before he says it."""
        out = []
        for w, p, q in reel.W:
            if a - .2 <= p <= b:
                k = norm(w); ai = "claude" if k in ("claude", "claudes") else "chatgpt" if k in ("chatgpt", "chatgpts", "codex") else None
                if ai and (not out or out[-1][1] != ai): out.append([p - .15, ai])
        return out
    def best_bits(self, reel, a, b, budget, key="", first=1, last=2, longest=6.5):
        """His best phrases between a and b, about `budget` seconds: the loud ones, the ones with the key words, the first and the last. In time order."""
        W = reel.W; I = [i for i, w in enumerate(W) if w[1] >= a and w[2] <= b]
        if not I: return []
        base = I[0]; P = []; mine = self.tries if reel is self.screen else []
        for p, q in phrases([W[i] for i in I], .8):
            s = p
            for i in range(p, q + 1):                       # long speech is split where a sentence ends
                if i == q or (W[base + i][0][-1:] in ".?!" and W[base + i][2] - W[base + s][1] > 2.2): P.append((base + s, base + i)); s = i + 1
        P = [(p, q) for p, q in P if not any(x - .1 <= (W[p][1] + W[q][2]) / 2 <= y + .1 for x, y in mine) or key == "read"]
        if not P: return []
        keys = set(key.split()); L = [float(np.mean(reel.lv[int(W[p][1] * 100):int(W[q][2] * 100) + 1])) for p, q in P]; mid, sd = np.mean(L), np.std(L) + 1e-6; S = []
        for k, (p, q) in enumerate(P):
            d = W[q][2] - W[p][1]; hit = len(keys & {norm(W[i][0]) for i in range(p, q + 1)})
            slip = {norm(W[i][0]) for i in range(p, q + 1)} & {"sorry", "redo", "oops"}; S.append((L[k] - mid) / sd + 1.2 * min(hit, 2) + 3 * (k >= len(P) - last) + 2 * (k < first) + (.6 if d > 1 else -1) - 6 * bool(slip))
        got, used = [], 0.0
        for k in np.argsort(-np.array(S)):
            p, q = P[k]; d = min(longest, W[q][2] - W[p][1]) + .2
            if used + d <= budget or not got: got.append(k); used += d
        out = []
        for k in sorted(got):
            p, q = P[k]; lo = W[p - 1][2] + .02 if p else 0; hi = W[q + 1][1] - .02 if q + 1 < len(W) else reel.secs
            for r in tidy(reel.lv, W[p][1], min(W[q][2], W[p][1] + longest), min(lo, W[p][1]), max(hi, W[q][2]), reel.quiet):
                if out and r[0] - out[-1][1] < .12: out[-1][1] = r[1]
                else: out.append(r)
        return out
    def same_shots(self, spans):
        """After each round he says "Same shot. Round one.", starts a match in each game and leaves it alone for ten seconds.
        -> {round: {ai: [file, from]}}: two seconds of each, from the same moment: three seconds after the match starts moving."""
        S = self.screen; out = {}
        for n, (a, b) in spans.items():
            typed = (self.day.get("marks") or {}).get(f"same{n}") or {}; out[n] = {ai: list(S.where(S.time(m))) for ai, m in typed.items() if m}
            if a is None or b is None or b - a < 5: continue
            z = [t for t in self.all_takes(f"Z{n}", S, a, b)[1] if t["score"] >= .5]
            if not z: self.note(f"SAME SHOT, round {n}: he never says \"Same shot\" there. Left out, or type its two times into takes.json (marks, same{n})") if len(out[n]) < 2 else None; continue
            z0, z1 = S.W[z[-1]["a"]][1], S.W[z[-1]["b"]][2]; self.hands.append((z0, z1))
            for p, q, ai in self.whose(z1, min(b, z1 + 240), quiet=True):
                f, s = S.where(p)
                if ai is None or ai in out[n]: continue
                r = self.eyes.running(self.file(f), s, min(q - p, 90, self.file(f)["secs"] - s))
                if r[1] < 2.2: self.note(f"SAME SHOT, round {n}: no match running in {ai}'s game after {f} {clock(s)}"); continue
                at = s + r[0] + max(0, min(3.0, r[1] - 2.2)); out[n][ai] = [f, round(at, 2)]; self.hands.append((p, S.on_reel(f, at) + 8))
        self.tries += self.hands; return out
    def goal(self, D, who):
        """When the ball goes in during challenge 4: "it's in", "goal", "yes", or simply his loudest word there. -> [file, from, left edge of the picture to show]"""
        S = self.screen; typed = ((self.day.get("marks") or {}).get("goal") or {}).get(who)
        if typed: t = S.time(typed)
        else:
            if not D or D[0] is None: return None
            W = [(float(np.mean(S.lv[int(w[1] * 100):int(w[2] * 100) + 1])) + 8 * (norm(w[0]) in ("goal", "scored", "yes", "in", "scores")), w[1]) for w in S.W if D[0] <= w[1] <= D[1] and not any(x <= w[1] <= y for x, y in self.tries)]
            if not W: return None
            t = max(W)[1] - .6
        f, s = S.where(max(0, t - 1.8)); g = self.eyes.grass(self.file(f), s, 3.0, 718); m, x, y = self.eyes.spot(self.file(f), s, 3.0) if g is None else (0, g + 359, 0); return [f, s, int(min(max(0, (x or 720) - 359), 1202))]
    def play(self, reel, a, b, budget, key="", why=None, **kw):
        """His play between a and b: an opening look at the game, then his best bits. Nothing said = three fast looks instead."""
        if b - a < 1.5: return
        P = self.best_bits(reel, a, b, budget, key); over = kw.pop("over", [])
        fast = []
        if sum(q - p for p, q in P) < min(4, .3 * budget):                                  # he says little: fast looks at the longest quiet stretches between his words, in time order
            busy = sorted([[max(a, p), min(b, q)] for p, q in list(P) + (self.tries if reel is self.screen else []) if q > a and p < b]); t = a; holes = []
            for p, q in busy + [[b, b]]: (holes.append((t, p)) if p - t > 2.5 else None); t = max(t, q)
            fast = sorted(sorted(holes, key=lambda h: h[0] - h[1])[:3 if b - a > 40 else 1])
        broke = False
        for p, q in sorted([tuple(x) for x in P] + fast):
            if (p, q) in fast:
                f, s, d = reel.split(p, q)[0]; long = min(q - p, 19.2); s += (min(d, q - p) - long) / 2 if d >= q - p else 0; self.add("screen", f, s, min(2.4, long), speed=round(max(1, long / 2.4), 1), quiet=True, over=over, why="He says nothing here: a fast look instead.", **kw); continue
            for f, s, d in reel.split(p, q): self.add("screen", f, s, max(d, 1.0), over=over, says=" ".join(w[0] for w in reel.W if w[1] >= p - .05 and w[2] <= q + .1), why=why, zoom=self.menu(f, s, d), **kw)
            if not broke and any(norm(w[0]) in BROKE for w in reel.W if p - .05 <= w[1] <= q):
                broke = True; f, s = reel.where(max(a, p - 1.2)); m, x, y = self.eyes.spot(self.file(f), s, 2.0); self.add("screen", f, s, 2.0, quiet=True, over=over, zoom=[[0, "wide"], [.25, self.eyes.box(x or 720, y or 405, 960)]], why="It broke: its own two seconds, close up", **kw)
                self.note(f"BROKE ({f} {clock(s)}): two seconds of it, close up. Check that the zoom is on the broken thing (see: python3 cut.py still, with --raw)")
    def file(self, fid): return next(f for f in self.day["files"] if f["id"] == fid)
    def menu(self, f, s, d):
        """A menu that stands still for over 3 s: go in on the pointer after a second, or a little way into the middle if nothing moves at all. None = it moves by itself."""
        if d <= 3: return None
        m, x, y = self.eyes.spot(self.file(f), s, d)
        if m >= .0006: return None
        later = lambda q: [[round(1 + (d - 1) * .55, 2), q]] if d > 5 else []              # a long one gets a second step
        if not x: self.note("ZOOMS on still menus are only a guess (look for \"zoom\" in timeline.json): go in on the number he is talking about"); return [[0, "wide"], [1.0, self.eyes.frame_(720, 430, self.file(f), s + min(1.5, d / 2), 1100)]] + later("wide")
        return [[0, "wide"], [1.0, self.eyes.frame_(x, y, self.file(f), s + min(1.5, d / 2), 960)]] + later(self.eyes.frame_(x, y, self.file(f), s + d * .8, 640))
    def lapse(self, a, b, secs, rnd, t0):
        """Building time, sped up, with the clock running at the same speed. Split where the files split."""
        S = self.screen.split(a, b); tot = sum(d for _, _, d in S); S = [x for x in S if x[2] / tot * secs > .25] or S[:1]; tot = sum(d for _, _, d in S); T = a
        for f, s, d in S: left = ROUND_MIN[rnd] * 60 - (self.screen.at[[x["id"] for x in self.screen.f].index(f)] + s - t0); self.add("lapse", f, s, secs * d / tot, speed=round(d / (secs * d / tot), 1), quiet=True, clock=[rnd, round(left, 1)])

    # ---- the whole film
    LINES = dict(open="G1 M0 G2", bias="O1 O4", prompt="W1 W2", models="P1", round1="S2 C1", play1="E1 E2", rules="M1 R1 R2", round2="N1", play2="N3", round3="N4", finished="", grew="Z1 Z2 Z3", ladder="L0 L1 L2 L3 L4 L5", mission="L6 L6b", maths="L7", sacked="L8", score="L9", judges="J1 J3", reveal="V1 V3 V4a", end="X2")
    def empty(self):
        """Before anything is filmed: the order, the lengths and the reasons, with every line marked missing."""
        for k, what, secs, music, why in PARTS:
            self.part = k; L = self.LINES[k].split()
            for l in L or [k]: self.add("missing", None, 0, secs / max(1, len(L)), key=l, says=self.P[l]["t"] if l in self.P else what, why=why)
        self.note("Nothing filmed yet: this is only the plan."); return self.clips
    def build(self):
        if not self.day["files"]: return self.empty()
        S, F, P = self.screen, self.face, self.P; T = self.take; n0 = lambda k, d=0.0: T(k).a if self.used.get(k) else d
        # where things are on the day's clock
        e1, n1, n3, n4, l0 = (T(k) for k in ("E1", "N1", "N3", "N4", "L0")); s2 = T("S2", S, 0, next((x.a for x in (e1, n1, n3, n4, l0) if x and x.reel is S), 9e9)); marks = self.day.get("marks") or {}; end = S.secs
        r1 = S.time(marks["round1"]) if marks.get("round1") else s2.b if s2 else None
        def start_of(rnd, line):
            if marks.get(f"round{rnd}"): return S.time(marks[f"round{rnd}"])
            if not line: self.note(f"MARK round {rnd}: type its start into takes.json, like \"round{rnd}\": \"{S.f[0]['id'] if S.f else 'file'} 03:12\""); return None
            again = [t for t in self.all_takes("S2", S, line.b, line.b + 600)[1] if t["score"] > .7] if S.f else []
            if again: return S.W[again[-1]["b"]][2]
            self.note(f"CHECK round {rnd}: nobody says when it starts, so the clock starts when he stops talking"); return line.b + 2
        r2, r3 = start_of(2, n1), start_of(3, n4)
        def stop(rnd, t0, *caps):
            if t0 is None: return None
            m = [self.R.get(f"minutes.{ai}.{rnd - 1}") for ai in AIS]; full = ROUND_MIN[rnd]; e = t0 + 60 * (full if is_gap(*m) else min(full, max(m) + .3)); return min([e, end] + [c.a for c in caps if c and c.a > t0])
        e_1, e_2, e_3 = stop(1, r1, e1), stop(2, r2, n3, n4), stop(3, r3, l0)
        runs = self.ladder_runs(l0.b if l0 else (e_3 or 0)); goals = {who: self.goal(runs[k].get(4), {1: "first", 2: "second"}[k]) for k, who in ((1, "first"), (2, "second"))}
        shots = self.same_shots({1: (e1.b if e1 else e_1, next((x.a for x in (n1, n3) if x), None)), 2: (e_2, n4.a if n4 else None), 3: (e_3, l0.a if l0 else None)})

        self.part = "open"; look = {who: [g[0], round(max(0, g[1] - 2.4), 2)] for who, g in goals.items() if g}; self.look = look                   # the cold open runs up to a goal in both games
        g1 = T("G1", F); self.say("G1", "card", t=g1, cam=False, card=dict(name="cold", at={} if not g1 else dict(names=.1, chatgpt=g1.heard(g1.word("chatgpt"), 2.4), claude=g1.heard(g1.word("claude"), 4.1), hours=g1.heard(g1.word("two"), 6.4))), why="Both screens from the first frame")
        m0 = T("M0", F); self.say("M0", "card", t=m0, cam=False, hold=.5, behind=look.get("first"), card=dict(name="table", at={} if not m0 else dict(bottom=m0.heard(m0.word("bottom"), 2.4), keep=m0.heard(m0.word("keep"), 5.4))), why="The real table, then the job")
        wrong = self.R.wrong_guesses(); alt = "Three people played both without knowing which was which, and then they scored them."; one = not is_gap(wrong) and len(wrong) == 1
        if is_gap(wrong): self.note("G2: fill in the judges' guesses. \"One of them got it badly wrong\" may only stay if exactly one did.")
        self.say("G2", "trio", t=T("G2", F, line=None if one or is_gap(wrong) else alt), cam=False, claim="one wrong" if one or is_gap(wrong) else None, judges=[list(self.judge[j].where(self.judge[j].secs * .4)) for j in (1, 2, 3) if self.judge[j].f], why="Three new faces")
        self.part = "bias"; self.say("O1", punch=True); o4 = T("O4", F); mate = o4.blank() if o4 else None
        self.say("O4", t=o4, over=[] if not o4 else [dict(name="names", on=[o4.heard(o4.word("mikey"), .8), o4.heard(o4.word("leo"), 1.4), o4.heard(mate[0], 2.0) if mate else 2.0])])
        early = {k: T(k, F) for k in MOVABLE}; self.part = "prompt"; self.say("W1", "screen", why="He asks Claude, on screen"); w2, p1 = T("W2"), T("P1")
        if w2:
            read = self.best_bits(S, w2.b + .1, p1.a - .1 if p1 else w2.b + 25, 9.0, "read", first=3, last=1) if w2.reel is S else []; t2 = round(w2.secs, 2); chg = self.R.get("prompt.chatgpt_changed"); lit = None
            if not is_gap(chg) and read: lit = self.read_along(chg, S, read, t2)
            card = dict(name="prompt", at=dict(changed=round(max(.4, t2 - .5), 2), **({"changed_words": lit} if lit else {}))); self.say("W2", "card", t=w2, card=card, why="The words light up, then what ChatGPT changed"); self.pieces(S, read, "card", card, t2, line="W2+", says="(what it changed)")
        else: self.missing("W2")
        self.part = "models"; self.say("P1", "card", t=p1, hold=.7, card=dict(name="models", at={} if not p1 else dict(claude=max(.05, p1.heard(p1.word("claude"), .1)), chatgpt=p1.heard(p1.word("codex"), 2.2), high=p1.heard(p1.word("high"), 4.6))))

        self.part = "round1"; self.say("S2", "screen", t=s2, clock=[1, r1, 0] if r1 else None, why="On 'one' both go"); self.round(1, r1, e_1, 28, 17)
        self.part = "play1"; self.say("E1", "screen", t=e1); e2 = T("E2"); self.two_games(1, e1.b if e1 else e_1, e2.a if e2 else (n1.a if n1 else None), 34); self.say("E2", "screen", t=e2, why="An honest call they can hold him to at the end")
        self.part = "rules"
        for k in MOVABLE: self.rule_line(k, early[k])
        r2l = T("R2", F); self.say("R2", "card", t=r2l, card=dict(name="board", at=dict(tiles=.1, **({} if not r2l else dict(seven=r2l.heard(r2l.word("seven"), 4.0), lock=r2l.heard(r2l.word("eight", 2), 6.0), sixty=r2l.heard(r2l.word("sixty"), 9.0))))), behind=look.get("first"), hold=.6, why="Seven names and a padlock")
        if not is_gap(self.R.series(True)) and self.R.series(True)["first"]: pass
        else: self.series_card(1.6, True, look.get("first"))
        self.part = "round2"; items = self.six(n1) if n1 else [.5 + 1.2 * i for i in range(6)]
        self.say("N1", "card", t=n1, hold=.4, card=dict(name="complaints", at=dict(items=items, fixed=None)), why="Six things to watch for"); self.round(2, r2, e_2, 24, 10)
        self.part = "play2"; q = n3 or n4; self.two_games(2, e_2, q.a if q else None, 14)
        fixed = [round(.5 + .32 * i, 2) for i in range(6)]; f, s = S.where(max(0, (e_2 or 1) + 1)) if S.f else (None, 0); self.add("card", f, s, 3.6, quiet=True, card=dict(name="complaints", at=dict(items=[-1] * 6, fixed=fixed)), why="What it fixed, what it did not")
        if n3: self.say("N3", "screen", t=n3, zoom=self.zooms(n3.reel, n3.a, n3.b), why="Only in the film if it is true")
        self.part = "round3"; self.say("N4", "screen", t=n4); self.round(3, r3, e_3, 16, 6)
        self.part = "finished"
        for ai in AIS: self.add("card", f"computer-{ai}", 0, 0, card=dict(name="finished", **{"with": dict(ai=ai)}), captions=False, behind=list(S.where(max(0, (e_3 or 1) - 5))) if S.f else None, why="Its real last message, read by a computer voice. Length = the reading")

        self.part = "grew"
        for ai in AIS:
            for n in (1, 2, 3):
                if ai in shots.get(n, {}): self.add("screen", *shots[n][ai], 2.0, quiet=True, over=[dict(name="round", ai=ai, n=n)], line=f"Z{n}", why="The same shot after every round")
        self.part = "ladder"; self.say("L0", "screen", t=l0)
        for n in range(1, 6): self.challenge(n, runs, 17 if n not in (1, 7) else 10, 14 if n != 1 else 8)
        self.part = "mission"; self.challenge(6, runs, 34, 26, season=True); last = next((c for c in reversed(self.clips) if c["file"]), None); self.add("card", last and last["file"], last["from"] if last else 0, 4.0, quiet=True, card=dict(name="seasons"), why="Both seasons, one above the other, now that both numbers are out"); self.part = "maths"; self.challenge(7, runs, 9, 7)
        self.part = "sacked"; l8 = runs[1].get("line8"); lead = dict(name="board", at=dict(tiles=-9, open=round(l8.heard(l8.word("eight"), .3) + .1, 2) if l8 else .4), **{"with": dict(done={"first": 7, "second": 7}, play=8)})
        self.challenge(8, runs, 62, 52, card=lead)
        self.part = "score"; l9 = T("L9"); f, s = S.where(max(0, l9.a - 6)) if l9 and l9.reel is S else (None, 0.0); self.add("card", f, s, 5.6, quiet=True, card=dict(name="cost"), why="What each game took, counted up, before any score"); self.say("L9", "card", t=l9, hold=.4, card=dict(name="board", at=dict(tiles=-9, sixty=l9.heard(l9.word("sixty"), 5.0) if l9 else 5.0), **{"with": dict(done={"claude": 8, "chatgpt": 8})}), claim="out of 40")
        self.judges(); self.reveal(e2, goals)
        self.part = "end"
        if self.R.d.get("games_online") is True: self.say("X1")
        else: self.note("X1 (play both games) is left out: results.json does not say Harry has agreed to put them online")
        x2 = T("X2"); self.say("X2", "card", t=x2, card=dict(name="end"), hold=round(6.4 - (x2.secs if x2 else 1.5), 1), behind=look.get("second"), why="Last spoken words. The scoreboard shrinks into the end card")
        self.order(early); return self.clips

    def read_along(self, text, reel, P, t0):
        """If he reads the text aloud: when each of its words is heard on the card. Otherwise None and the words light up evenly."""
        a, b = P[0][0], P[-1][1]; f = [x for x in find_line(text, reel.T) if a - .5 <= reel.W[reel.idx[x[0]]][1] and reel.W[reel.idx[x[1]]][2] <= b + .5]
        if not f: return None
        m = lay(text, reel.T, *max(f, key=lambda x: x[2])[:2]); tok = Take.__new__(Take); tok.pieces = P; W = text.split(); out, k = [], 0
        for w in W: n = len(script_tokens(w)); hit = next((q for q in m[k:k + n] if q[1] is not None), None); out.append(round(t0 + tok.heard(reel.W[reel.idx[hit[1]]][1]), 2) if hit else (out[-1] if out else t0)); k += n
        return out
    def six(self, n1):
        """When each of the six complaints is read out: found by its own words, or shared out evenly."""
        out = []
        for k, ai in enumerate(AIS):
            b = n1.blank(k + 1)
            if not b: return [.5 + 1.2 * i for i in range(6)]
            at = [b[0] + (b[1] - b[0]) * i / 3 for i in range(3)]; r = n1.reel
            for i in range(3):
                v = self.R.get(f"complaints.{ai}.{i}.text"); f = [] if is_gap(v) else [x for x in find_line(" ".join(v.replace("TEST: ", "").split()[:4]), r.T) if b[0] - .2 <= r.W[r.idx[x[0]]][1] <= b[1]]
                if f: at[i] = r.W[r.idx[max(f, key=lambda x: x[2])[0]]][1]
            out += [round(n1.heard(t), 2) for t in at]
        return out
    def rule_line(self, k, t):
        if k == "R1" and t: self.say("R1", t=t, over=[dict(name="rounds", on=[t.heard(t.word("hour"), 1.8), t.heard(t.word("thirty"), 3.2), t.heard(t.word("thirty", 2), 4.6)])], why="The three rounds land as he counts them")
        elif k == "M1" and t: self.say("M1", "card", t=t, card=dict(name="table", at=dict(bottom=max(.6, t.heard(t.word("eleven"), 1.4)), keep=99)), why="The table's real: so show the table")
        else: self.say(k, t=t, punch=True)
    def round(self, rnd, t0, t1, total, talk):
        """A build round: sped up, slowing to real speed for each check-in, the clock never leaving the screen."""
        S = self.screen
        if t0 is None or t1 is None or t1 - t0 < 30: self.missing("S2", 3.0, f"Round {rnd}: no start found. Type it into takes.json (marks, round{rnd}).", tag=f" round {rnd}"); return
        P = self.best_bits(S, t0 + 4, t1 - .5, talk, "table players goal match pitch question asked finished done working", first=1, last=1); G = []            # check-ins: talk that sits close together is one stop
        for p in P: (G[-1].append(p) if G and p[0] - G[-1][-1][1] < 6 else G.append([p]))
        spoken = sum(q - p for p, q in P); left = max(1.2 * (len(G) + 1), total - spoken); at = t0; gaps = [(at if k == 0 else G[k - 1][-1][1], g[0][0]) for k, g in enumerate(G)] + [(G[-1][-1][1] if G else t0, t1)]; tot = sum(b - a for a, b in gaps)
        for k, (a, b) in enumerate(gaps):
            if b - a > 20: self.lapse(a, b, max(1.1, left * (b - a) / tot), rnd, t0)
            if k < len(G):
                z = self.zooms(S, G[k][0][0], G[k][-1][1]); state = [[G[k][0][0], "wide"]] + z
                for p, q in G[k]: self.pieces(S, [[p, q]], "screen", zoom=state, clock=[rnd, t0, 0], line="check-in", says=" ".join(w[0] for w in S.W if w[1] >= p - .05 and w[2] <= q + .1), why=f"Check-in, {clock(p - t0)} into round {rnd}")
    def two_games(self, which, a, b, budget):
        """First play and quick play: one game, then the other. He says whose it is, or it is typed into takes.json; it is never guessed."""
        S = self.screen
        if a is None or b is None or b - a < 3: self.missing("E1", 3.0, f"Play {which}: nothing found between the round and the next line.", tag=f" play {which}"); return
        seg = []
        for p, q, ai in self.whose(a, b, (self.day.get("marks") or {}).get(f"play{which}")):
            cuts = [(p, q)]
            for x, y in self.hands: cuts = [c for u, v in cuts for c in ((u, min(v, x)), (max(u, y), v)) if c[1] - c[0] > 6]                      # the hands-off shots are not him playing
            seg += [(u, v, ai) for u, v in cuts]
        n = [ai for _, _, ai in seg]
        for u, v, ai in seg: self.play(S, u, v, budget / n.count(ai), "goal broken works actually wait what", over=[dict(name="whose", ai=ai)], why="First reactions")
        for ai in AIS:
            if seg and ai not in n and None not in n: self.note(f"MARK play {which}: nothing found of {ai}'s game (takes.json, marks, play{which})")
    def whose(self, a, b, marks=None, quiet=False):
        """[(from, to, 'claude' / 'chatgpt' / None)]"""
        S = self.screen; sw = []
        if marks and any(marks.values()): sw = [(S.time(m), ai) for ai, m in marks.items() if m]
        else:
            for i in range(len(S.T) - 2):
                t = S.W[S.idx[i]][1]
                if a <= t <= b and S.T[i] in ("claude", "claudes", "chatgpt", "chatgpts") and S.T[i + 1] in ("game", "version", "one") and i > 0 and S.T[i - 1] in ("is", "now", "to", "its", "thats"): sw.append((t - .5, "claude" if S.T[i].startswith("claude") else "chatgpt"))
        sw.sort(); out = [(max(a, t), min(b, sw[k + 1][0] if k + 1 < len(sw) else b), ai) for k, (t, ai) in enumerate(sw)]
        if not out and quiet: return []
        if not out: self.note(f"MARK whose game is on between {clock(a)} and {clock(b)} (takes.json, marks): he never says \"this is Claude's game\""); h = (a + b) / 2; return [(a, h, None), (h, b, None)]
        return out
    def ladder_runs(self, a):
        """All 8 challenges are done on one game, then all 8 on the other. -> {1: {n: [from, to], "lineN": take}, 2: ...}"""
        S = self.screen; C = {n: [t for t in self.all_takes(f"L{n}", S, a)[1] if t["clean"] or t["score"] > .75] for n in range(1, 9)}; when = lambda t: S.W[t["a"]][1]; second = (self.day.get("marks") or {}).get("second_game")
        if second: mid = S.time(second)
        else:
            best = (0, None)
            for t in C[1] + C[2]:
                x = when(t); s = sum(any(when(q) < x for q in C[n]) + any(when(q) >= x for q in C[n]) for n in C)
                if s >= best[0]: best = (s, x)
            full = sum(bool(C[n]) for n in C); mid = best[1] if best[1] is not None and best[0] > full else None
            if mid is None: mid = S.secs; self.note("MARK second_game (takes.json): the second run of the 8 challenges was not found, so only the first is laid out")
        runs = {}
        for r, (lo, hi) in {1: (a, mid), 2: (mid, S.secs)}.items():
            D = {}; L = {}
            for n in range(1, 9):
                t = last_clean([q for q in C[n] if lo <= when(q) < hi])
                if t: L[n] = Take(S, self.P[f"L{n}"]["t"], t, C[n]); D[f"line{n}"] = L[n]
            order = sorted(L, key=lambda n: L[n].a)
            for i, n in enumerate(order): D[n] = [L[n].b, L[order[i + 1]].a if i + 1 < len(order) else (min([hi] + [x.a for x in [self.take("L9")] if x and x.a > L[n].b]))]
            t = self.take("L6b", S, lo, hi, tag=f" game {r}"); D["finish"] = t
            if t and 6 in D: D[6][1] = max(min(D[6][1], t.a), D[6][0] + 1)
            runs[r] = D
        return runs
    def challenge(self, n, runs, one, two, season=False, card=None):
        """His line, game one, its stamp, game two, its stamp."""
        S = self.screen; line = runs[1].get(f"line{n}") or runs[2].get(f"line{n}"); self.used[f"L{n}"] = line; who = {1: "first", 2: "second"}
        if line is None: self.missing(f"L{n}")
        else: self.say(f"L{n}", "card" if card else "screen", t=line, card=card, **({} if card else {"over": [dict(name="corner", ai="first", n=n)]}))
        for r, budget in ((1, one), (2, two)):
            D = runs[r]; ai = who[r]
            if n not in D: self.missing(f"L{n}", 2.0, f"Challenge {n}: nothing found for the {'first' if r == 1 else 'second'} game.", tag=f" game {r}"); continue
            a, b = D[n]; self.play(S, a, b, budget, KEYS[n], over=[dict(name="corner", ai=ai, n=n)] + ([dict(name="whose", ai=ai)] if r == 2 else []))
            if season: self.season(D, ai, r)
            last = next((c for c in reversed(self.clips) if c["file"] and c["show"] == "screen"), None)
            if last: f, s = last["file"], last["from"] + last["secs"] * last.get("speed", 1); s = min(s, next(x["secs"] for x in S.f if x["id"] == f) - 1.5); self.add("screen", f, s, 1.4, quiet=True, over=[dict(name="corner", ai=ai, n=n, passed_at=.12), dict(name="stamp", ai=ai, n=n, at=.12)], line="stamp", why=f"The result of challenge {n}")
    def season(self, D, ai, r):
        t = D.get("finish")
        if t is None: self.missing("L6b", tag=f" game {r}"); return
        place, pts = t.blank(2), t.blank(3); lead = 3.9; k = lambda x, d: round(lead + t.heard(x, d), 2); fate = t.word("stay") or (t.blank(4)[0] if t.blank(4) else None)
        self.say("L6b", "card", t=t, lead=lead, hold=1.3, claim=f"season {ai}", card=dict(name="season", at=dict(dots=[round(.25 + .165 * i, 3) for i in range(22)], place=k(place[0] if place else None, 1.5), points=k(pts[0] if pts else None, 2.4), fate=k(fate, 3.4)), **{"with": dict(ai=ai)}), why="22 results in under 4 seconds, then he says the number")
    def judges(self):
        self.part = "judges"; J = self.judge; have = [j for j in J if J[j].f]
        j1, faces, asks = self.take("J1", self.face), [list(J[j].where(J[j].secs * .25)) for j in have], {}; same = j1.word("same") if j1 else None
        if same:                                                                          # three faces with their names, then the job itself while he says it
            same -= .04; A, B = [(a, min(b, same)) for a, b in j1.pieces if a < same], [(max(a, same), b) for a, b in j1.pieces if b > same]; lead = sum(b - a for a, b in A); kw = dict(line="J1", cam=False, says=" ".join(w[0] for w in j1.reel.W[j1.t["a"]:j1.t["b"] + 1])); at = lambda w, d: round(j1.heard(j1.word(w), lead + d) - lead, 2)
            self.pieces(j1.reel, A, "trio", judges=faces, over=[dict(name="panel", on=[.15, .5, .85])], why="Three new faces, with their names", **kw); self.pieces(j1.reel, B, "card", dict(name="table", at=dict(bottom=at("bottom", 1.2), keep=at("keep", 3.0))), behind=self.look.get("first"), why="The job, while he says it", **kw)
        else: self.say("J1", "trio", t=j1, cam=False, judges=faces)
        for j in (1, 2, 3):
            r = J[j]
            if not r.f: self.missing("J3", 3.0, f"No clip from judge {j}.", tag=f" judge {j}"); continue
            t = self.take("J3", r, tag=f" judge {j}"); asks[j] = t; P = self.best_bits(r, 0, t.a - .1 if t else r.secs, 24, "looks easy football manager feels out ten", first=1, last=2)
            for p, q in P: self.pieces(r, [[p, q]], "judge", over=[dict(name="judge", j=j - 1)], says=" ".join(w[0] for w in r.W if w[1] >= p - .05 and w[2] <= q + .1))
        ans = []; told = 0.0
        for j, t in asks.items():
            if t and not told: self.pieces(t.reel, t.pieces, "judge", line="J3", says=self.P["J3"]["t"])
            if t:
                A = self.best_bits(t.reel, t.b + .05, t.reel.secs, 5, "a b game first second claude", first=2, last=0); self.pieces(t.reel, A, "judge", over=[dict(name="judge", j=j - 1)], line="guess", claim=f"guess {j}", says=" ".join(w[0] for w in t.reel.W if A and w[1] >= A[0][0] - .05 and w[2] <= A[-1][1] + .1)); told += 1
        f, s = (J[have[0]].where(J[have[0]].secs * .5)) if have else (None, 0); self.add("card", f, s, 9.0, quiet=True, cam=False, card=dict(name="judges", at=dict(marks=[.3, 1.3, 2.3], ask=4.2, answers=[5.2, 5.9, 6.6])), why="All nine marks, then the three guesses. No totals yet")
    def series_card(self, secs, so_far, behind=None):
        F = self.face; last = next((c for c in reversed(self.clips) if c["file"] and any(c["file"] == f["id"] for f in F.f)), None); self.add("card", last and last["file"], last["from"] + last["secs"] if last else 0, secs, quiet=True, behind=behind, card=dict(name="series", **({"with": dict(so_far=True)} if so_far else {})), why="From _shared/series.json" + ("" if so_far else ", plus today's winner"))
    def reveal(self, e2, goals=None):
        self.part = "reveal"; F = self.face; v1 = self.take("V1", F)
        if v1 is None: self.missing("V1")
        else:
            nm = v1.blank(); at = nm[0] - .04 if nm else v1.b; P = [p for p in ([[a, min(b, at)] for a, b in v1.pieces if a < at])]; P = [[P[0][0], at]] if P else P        # the pause before the name is kept whole
            self.pieces(F, P, "face", line="V1", says="Game A was made by", why="Two seconds of nothing, on his face", keep=True); f, s = F.where(at); d = v1.pieces[-1][1] - at; self.add("card", f, s, max(d, .6), cam=False, line="V1", claim="game a", captions=False, says=" ".join(nm[2]) if nm else None, card=dict(name="reveal", at=dict(name=0.0))); self.add("card", f, s + d, 2.6, quiet=True, cam=False, card=dict(name="reveal", at=dict(name=0.0), into=round(max(d, .6), 2)))
        spots = {k: g for k, g in (goals or {}).items() if g}
        if len(spots) == 2: self.add("card", None, 0, 3.0, quiet=True, cam=False, card=dict(name="both"), spots=spots, why="The same moment in both games, a goal in each, now that both have names"); self.note("BOTH GOALS side by side: check that the ball goes in on both sides: " + ", ".join(f"{k} game {g[0]} {clock(g[1])}" for k, g in spots.items()) + ". Wrong moment? Type the goal's time into takes.json (marks, goal)")
        else: self.note("BOTH GOALS side by side is left out: no goal found in " + " or ".join(k for k in ("first", "second") if k not in spots) + " game. Type its time into takes.json (marks, goal)")
        v3 = self.take("V3", F)
        if v3:
            B = [v3.blank(k) for k in (1, 2, 3, 4)]; h = lambda b, d: v3.heard(b[0], d) if b else d; self.say("V3", "card", t=v3, hold=1.8, claim="final", card=dict(name="final", at=dict(loser=max(.05, h(B[0], .6) - .1), loser_end=h(B[1], 2.0) + .25, winner=h(B[2], 3.0) - .1, winner_end=h(B[3], 4.4) + .25, tie=round(v3.secs + .3, 2))), why="Loser first. The number lands as he says it")
        else: self.missing("V3")
        w = self.R.winner(); k = None if is_gap(w) else {"claude": "V4a", "chatgpt": "V4b", "draw": "V4c"}[w]
        if e2: self.say("E2", "screen", t=e2, over=[dict(name="then", text="AFTER 1 HOUR")], why="Back to what he said after an hour")
        if k: self.say(k, punch=True)
        else: self.missing("V4a", 4.0, "V4a, V4b or V4c: which one depends on the score.")
        self.series_card(2.8, False, self.look.get("second"))
    def order(self, early):
        """The first game must be on by 1:30. The movable lines go back to the start only if there is room for them."""
        pre = [p[0] for p in PARTS[:5]]; before = sum(c["secs"] for c in self.clips if c["part"] in pre); moved = []
        for k in reversed(MOVABLE):
            C = [c for c in self.clips if c["part"] == "rules" and c.get("line") == k]; d = sum(c["secs"] for c in C)
            if C and before + d <= FIRST_GAME_BY - 4:
                self.clips = [c for c in self.clips if c not in C]; i = max(j for j, c in enumerate(self.clips) if c["part"] == "bias") + 1; self.clips[i:i] = [{**c, "part": "bias"} for c in C]; before += d; moved.append(k)
        self.note(f"First game at {clock(before)}. " + (f"{', '.join(moved)} fitted before it. " if moved else "") + (f"{', '.join(k for k in MOVABLE if k not in moved)} moved after the first play, so the first game is not late." if len(moved) < len(MOVABLE) else ""))
