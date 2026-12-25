"""v77: the cutter. Raw files in, first full cut out.  HOW-TO-CUT.md has the order to run these in.

  python3 cut.py day FOLDER (or links.txt)  ALL OF IT: from the raw files to a first full cut, the short, and a sheet of each
  python3 cut.py in FOLDER (or links.txt)   list the raw files in takes.json: what each one is, when it started, how long
  python3 cut.py words                      listen to every file once and write down each word with its time
  python3 cut.py plan                       find every script line, keep the last clean take, lay the cut out in timeline.json
  python3 cut.py check                      length, pace, blanks, missing lines, and what he says held against results.json
  python3 cut.py still 1:23                 one picture of the cut. With --raw: the OBS picture under it, with a ruler, to read a zoom box off
  python3 cut.py captions                   every caption with its time and clip, to read once
  python3 cut.py render --draft             a quick small version of the whole cut
  python3 cut.py render                     full size. --part judges,reveal or --range 1:00-2:10 for a piece
  python3 cut.py listen                     listen back to the finished cut: is every line there, once, whole?
  python3 cut.py sheet                      one picture of the newest cut: a small picture every few seconds, with its time
  python3 cut.py short                      the 30-second upright short from the same day (short.py). --again, --final
  python3 cut.py render --final             the one to upload. Refuses blanks, missing lines and anything marked TEST

Add --test to any of them to use the made-up day (takes.test.json, results.test.json)."""
import argparse, glob, json, os, re, shutil, sys, time, urllib.parse
import numpy as np
from look import HERE, MEDIA, REPO, FPS, DoesNotFit
from hear import forget, lay, names, norm, number, probe, said, script_tokens, words
from results import AIS, Results, is_gap
J = lambda n, test: os.path.join(HERE, f"{n}.test.json" if test else f"{n}.json")
def secs(s): p = [float(x) for x in str(s).split(":")]; return sum(v * 60 ** i for i, v in enumerate(reversed(p)))
def mmss(s): return f"{int(s // 60)}:{int(s % 60):02d}"

def day_of(test, need=True):
    f = J("takes", test)
    if not os.path.exists(f):
        if need: raise SystemExit("No takes.json yet. Run: python3 cut.py in FOLDER")
        return dict(test=test, files=[], marks={}, best={}, screen={})
    d = json.load(open(f)); d["test"] = bool(d.get("test"))
    for x in d["files"]: x["path"] = x["file"] if re.match(r"https?://|/", x["file"]) else os.path.join(REPO, d.get("folder", ""), x["file"])
    if d["test"] != test: raise SystemExit("takes.json and takes.test.json are mixed up.")
    if not test and any("/test/" in x["path"] for x in d["files"]): raise SystemExit("Refused: takes.json points at TEST footage.")
    return d
def lines(rows): return "[\n" + ",\n".join("  " + json.dumps(r, ensure_ascii=False) for r in rows) + "\n ]"


# ------------------------------------------------------------------ in
def cmd_in(a):
    f = J("takes", a.test); old = json.load(open(f)) if os.path.exists(f) else {}; src = a.what
    got = [l.strip() for l in open(src) if l.strip()] if os.path.isfile(src) and src.endswith(".txt") else sorted(p for p in glob.glob(os.path.join(src, "**", "*"), recursive=True) if p.lower().endswith((".mp4", ".mov", ".mkv", ".m4v", ".webm")))
    if not got: raise SystemExit(f"No video files in {src}")
    rows = []
    for p in got:
        n = os.path.basename(urllib.parse.unquote(urllib.parse.urlparse(p).path)) if p.startswith("http") else os.path.basename(p); low = n.lower(); d = re.findall(r"(20\d\d)-?(\d\d)-?(\d\d)[ _T-]*(\d\d)[-:_.]?(\d\d)[-:_.]?(\d\d)", n); start = "{}-{}-{} {}:{}:{}".format(*d[-1]) if d else ""       # the LAST date in the name: our upload page puts its own in front
        who = 1 if "mikey" in low else 2 if "leo" in low else 3 if re.search(r"judge|mate|tester", low) else None
        kind = "judge" if who else "face" if "dji" in low or "face" in low else "screen" if d or "obs" in low else None; info = probe(p); print(f"{kind or '???':7} {mmss(info['secs']):>6}  {info['w']}x{info['h']}  {start or 'no start time':19}  {n}")
        rows.append(dict(id="", kind=kind, **({"judge": who} if who else {}), start=start, secs=info["secs"], file=p if p.startswith("http") else os.path.relpath(os.path.abspath(p), REPO)))
    rows.sort(key=lambda r: ({"screen": 0, "face": 1, "judge": 2, None: 3}[r["kind"]], r["start"], r["file"])); seen = set()
    for r in rows:
        t = r["start"][11:].replace(":", ""); base = f"obs-{t[:4]}" if r["kind"] == "screen" and t else f"{ {'screen': 'obs', 'face': 'face', 'judge': 'judge'}.get(r['kind'], 'what') }-{r.get('judge') or 1 + sum(q['kind'] == r['kind'] for q in rows[:rows.index(r)])}"; r["id"] = base if base not in seen else f"{base}{t[4:] or 'b'}"; seen.add(r["id"])
    name = lambda p: os.path.basename(urllib.parse.unquote(p.split("?")[0])); was = {x["id"]: (name(x["file"]), x["secs"]) for x in old.get("files") or []}
    for r in rows:
        if r["id"] in was and was[r["id"]] != (name(r["file"]), r["secs"]): forget(r["id"], a.test); print(f"{r['id']} is not the same file as last time: it will be listened to again")
    two = lambda: dict(claude=None, chatgpt=None); marks = {**dict(round1=None, round2=None, round3=None, play1=two(), play2=two(), same1=two(), same2=two(), same3=two(), second_game=None, goal=dict(first=None, second=None), short=dict(answer1=None, click2=None)), **(old.get("marks") or {})}; best = old.get("best") or {}
    from film import VIEWS
    help_ = dict(kind="screen = OBS, face = the DJI camera, judge = a judge's clip (judge: 1 Mikey, 2 Leo, 3 the mate). Fix any null by hand.", marks="Only if the plan asks. File name and time in it, like \"obs-1300 04:12\". play1/play2: when each game comes on. second_game: when he starts the 8 challenges on the second game. same1 to same3: the two seconds to show after each round. goal: when the ball goes in, in the game he did the challenges on first, and second. short: answer1 = the first game's answer to the £1 bid shows, click2 = the last moment before the second game's answer shows (the short stops there).",
                 best="To force a take: \"L2\": \"obs-1300 04:12\" (or \"V3\", \"L6b game 2\", \"J3 judge 1\").", screen="Where things sit on the 1920x1080 OBS picture: his camera, the part of each app to zoom into, the game. x, y, width, height.")
    open(f, "w").write("{\n" + f' "_help": {json.dumps(help_, ensure_ascii=False)},\n "test": {json.dumps(a.test)},\n "folder": "",\n "files": {lines(rows)},\n "screen": {json.dumps(old.get("screen") or VIEWS)},\n "marks": {json.dumps(marks)},\n "best": {json.dumps(best)}\n' + "}\n")
    bad = [r["file"] for r in rows if not r["kind"]]; print(f"{len(rows)} files, {mmss(sum(r['secs'] for r in rows))} in all. Written: {f}" + (f"\nNow open it and fill in \"kind\" for: {', '.join(bad)}" if bad else ""))

# ------------------------------------------------------------------ words
def cmd_words(a):
    d = day_of(a.test); t0 = time.time(); tot = 0
    for x in d["files"]:
        if not x["kind"]: raise SystemExit(f"What is {x['file']}? Fill in \"kind\" in takes.json.")
        t = time.time(); W = words(x, a.test, a.model, a.again); tot += x["secs"]; print(f"{x['id']:12} {mmss(x['secs']):>6} long  {len(W):5} words  {time.time() - t:5.0f} s", flush=True)
    print(f"{mmss(tot)} of footage listened to in {mmss(time.time() - t0)}")

# ------------------------------------------------------------------ plan
def cmd_plan(a):
    from plan import PARTS, Planner
    f = J("timeline", a.test); d = day_of(a.test, need=False); R = Results(test=a.test); t0 = time.time()
    if os.path.exists(f) and not a.again and not json.load(open(f)).get("no_footage"): raise SystemExit(f"{os.path.basename(f)} is there already and may have your changes in it. To start over: python3 cut.py plan --again (the old one is kept as {os.path.basename(f)}.old)")
    if os.path.exists(f): shutil.copy(f, f + ".old")
    P = Planner(d, R); C = P.build()
    if P.again:                                                                         # he stopped and started again inside a line: hear that bit on its own, then plan again
        from hear import listen_again
        files = {x["id"]: x for x in d["files"]}
        for fid, x, y in sorted(set(P.again)): print(f"Listening again: {fid} {mmss(x)} to {mmss(y)} (he stopped and started again)", flush=True); listen_again(files[fid], x, y, a.test, a.model)
        P = Planner(d, R); C = P.build()
    save(f, a.test, C, P.look, not d["files"]); got = {p[0]: 0.0 for p in PARTS}
    for c in C: got[c["part"]] += c["secs"]
    print(f"{'part':9} {'target':>6} {'laid':>5}   what"); [print(f"{k:9} {t:6} {got[k]:5.0f}   {n}") for k, n, t, m, w in PARTS]; print(f"{'':9} {mmss(sum(p[2] for p in PARTS)):>6} {mmss(sum(got.values())):>5}   ({len(C)} clips, worked out in {time.time() - t0:.0f} s)")
    if P.notes: print("\nTO LOOK AT:"); [print(" -", n) for n in P.notes]
    print(f"\nWritten: {f}")
def save(f, test, C, look, empty=False):
    from plan import PARTS
    music = {p[0]: p[3] for p in PARTS}; cnt = {}; face = 0; rows = []
    for c in C:
        cnt[c["part"]] = cnt.get(c["part"], 0) + 1; r = {"id": f"{c['part']}-{cnt[c['part']]:02d}"}; r.update({k: v for k, v in c.items() if k not in ("says", "why") and v is not None})
        if c["show"] == "face": r["closer"] = bool(face % 2); face += 1
        if music.get(c["part"]) and "music" not in r and not c.get("nomusic"): r["music"] = music[c["part"]]
        r.update({k: c[k] for k in ("says", "why") if c.get(k)}); rows.append(r)
    help_ = ["One line = one clip, in the order they play. Move, delete or copy lines freely; add \"skip\": true to leave one out.", "file + from = where the clip starts in the raw file, in seconds. secs = how long it stays (0 = as long as the computer voice needs).",
             "show: face, screen (OBS), lapse (sped up), judge, trio (three judges), card, missing. card.at = when things land, in seconds into the card.", "zoom: [[0, \"wide\"], [2.1, \"claude\"]] = zoom into Claude's side after 2.1 s. A box works too: [1.5, [600, 300, 640]] = left, top and width on the OBS picture. music: one of our own tracks, or delete it.", "says = what the computer heard, and so the captions. Read them once. A wrong word? Add \"fix\": {\"Floor\": \"Claude\"} to that line.", "Then: python3 cut.py check, and python3 cut.py render --draft"]
    parts = [dict(part=k, target=t, what=n, why=w) for k, n, t, m, w in PARTS]
    open(f, "w").write("{\n" + f' "_help": {lines(help_)},\n "test": {json.dumps(test)},\n' + (' "no_footage": true,\n' if empty else "") + f' "parts": {lines(parts)},\n "look": {json.dumps(look)},\n "clips": {lines(rows)}\n' + "}\n")

# ------------------------------------------------------------------ check
def film_of(a, tl=None):
    from film import Film
    f = getattr(a, "timeline", None) or J("timeline", a.test)
    if tl is None:
        if not os.path.exists(f): raise SystemExit("No timeline yet. Run: python3 cut.py plan")
        tl = json.load(open(f))
    if bool(tl.get("test")) != a.test: raise SystemExit("This timeline " + ("is a TEST one: add --test" if tl.get("test") else "is the real one: leave out --test"))
    return Film(tl, day_of(a.test, need=False), Results(test=a.test), getattr(a, "draft", False))
def news(F):
    """Every moment something new comes on: a new picture, a zoom, a label, a number, a stamp, a word lighting up."""
    import cards
    out = [0.0]; prev = None
    for c in F.C:
        t0, d = c["f0"] / FPS, c["n"] / FPS
        if not prev or c["show"] != prev["show"] or c.get("file") != prev.get("file") or abs(c["from"] - prev["from"] - prev["secs"]) > .25 or (c.get("card") or {}).get("name") != (prev.get("card") or {}).get("name") or c["show"] == "face" and bool(c.get("closer")) != bool(prev.get("closer")): out.append(t0)
        if c["show"] == "lapse": out += list(np.arange(t0, t0 + d, 1.0))
        out += [t0 + z[0] for z in c.get("zoom") or [] if 0 < z[0] < d]
        for o in c.get("over") or []: out += [t0 + x for x in ([o["at"]] if "at" in o else []) + list(o.get("on") or []) if 0 <= x < d]
        if c.get("card"):
            k = c["card"]; q = {**cards.CARDS[k["name"]]["cues"], **(k.get("at") or {})}; ts = []
            for v in q.values(): ts += [x for x in (v if isinstance(v, list) else [v]) if isinstance(x, (int, float))]
            if k["name"] == "prompt" and not is_gap(F.R.get("prompt.show")): ts += list(np.arange(.5, .5 + len(F.R.get("prompt.show").split()) / 3.4, 1.0))
            out += [t0 + x - k.get("into", 0) for x in ts if 0 <= x - k.get("into", 0) < d]
        prev = c
    return sorted(out)
def claims(F):
    """What he says out loud, held against results.json."""
    R, bad = F.R, []; by = {}
    for c in F.C:
        if c.get("claim"): by.setdefault((c["claim"], c.get("line")), []).append(c.get("says", ""))
    from plan import prompter
    P = prompter()
    for (k, line), S in by.items():
        s = max(S, key=len); T, _ = said([[w, 0, 0] for w in s.split()]); L = P[line]["t"] if line in P else None; m = lay(L, T, 0, len(T) - 1) if L and T else []; B = [T[p:q + 1] if p is not None else [] for x, p, q in m if x == "*"]; ai = lambda t: "claude" if any(w.startswith("claude") for w in t) else "chatgpt" if any("gpt" in w for w in t) else None
        def eq(what, heard, real): bad.append(f"{line}: he says {what} {heard}, results.json says {real}") if not is_gap(real) and heard is not None and heard != real else None
        if k.startswith("season") and len(B) >= 3:
            w = F.who(k.split()[1]); eq("the game is", ai(B[0]), w); 
            if not is_gap(w): eq(f"{w} finishes", number(B[1]), R.get(f"season.{w}.final_place")); eq(f"{w}'s points are", number(B[2]), R.get(f"season.{w}.final_points"))
        elif k == "final" and len(B) >= 4:
            for n, v in ((B[0], B[1]), (B[2], B[3])):
                w = ai(n); t = R.total(w) if w else None; eq(f"{w} got", number(v), t if t is None or is_gap(t) else int(round(float(t))))
        elif k == "out of 40" and len(B) >= 2: eq("Claude has", number(B[0]), R.challenge_points("claude")); eq("ChatGPT has", number(B[1]), R.challenge_points("chatgpt"))
        elif k == "game a": eq("Game A was made by", ai(T), R.get("game_a_was_made_by"))
        elif k == "one wrong" and not is_gap(R.wrong_guesses()) and len(R.wrong_guesses()) != 1: bad.append(f"G2: \"one of them got it badly wrong\" is not true: {len(R.wrong_guesses())} guessed wrong")
        elif k.startswith("guess"): g = next((w for w in T if w in ("a", "b")), None); eq(f"judge {k[-1]} guesses", g and g.upper(), R.get(f"judges.{int(k[-1]) - 1}.thinks_claude_made"))
    return bad
def cmd_check(a, quiet=False):
    from look import Canvas; import cards, film
    from plan import FIRST_GAME_BY, PARTS
    F = film_of(a); R = F.R; tot = F.frames / FPS; stop = []
    say = (lambda *x: None) if quiet else print; say(f"LENGTH {mmss(tot)} (plan: 14:00 to 18:00)")
    got = {}; [got.__setitem__(c["part"], got.get(c["part"], 0) + c["n"] / FPS) for c in F.C]
    for k, n, t, m, w in PARTS:
        if k in got and abs(got[k] - t) > max(8, .35 * t): say(f"  {k}: {got[k]:.0f} s, planned {t} s")
    g = next((c["f0"] / FPS for c in F.C if c["part"] == "play1" and c["show"] == "screen" and c.get("over")), None); say("FIRST GAME PLAYING " + (f"at {mmss(g)}" + (" (good: before 1:30)" if g <= FIRST_GAME_BY else "  TOO LATE: take something out before it") if g is not None else "not in this cut"))
    N = news(F) + [tot]; G = [(p, q - p) for p, q in zip(N, N[1:]) if q - p > 6]; cuts = sum(1 for p, c in zip(F.C, F.C[1:]) if c["show"] != p["show"] or c.get("file") != p.get("file") or abs(c["from"] - p["from"] - p["secs"]) > .25); D = np.diff(N); say(f"SOMETHING NEW every {tot / max(1, len(N) - 1):.1f} s on average, {cuts / tot * 60:.0f} cuts a minute. Longest wait {D.max():.1f} s" + ("" if not G else ". Over 6 s with nothing new:"))
    at = lambda t: next((c for c in F.C if c["f0"] / FPS <= t < (c["f0"] + c["n"]) / FPS), F.C[-1]); [say(f"  {mmss(t)}  {d:.1f} s  {at(t).get('id')}") for t, d in G[:12]]
    short = [c for p, c in zip([None] + F.C, F.C) if c["n"] < FPS * .5 and not (c["show"] == "lapse" and p and p["show"] in ("lapse", "screen")) and not (p and c.get("file") == p.get("file") and c["show"] == p["show"] and abs(c["from"] - p["from"] - p["secs"] * p.get("speed", 1)) < .25)]; say(f"SHOTS UNDER HALF A SECOND: {len(short)}" + (" " + ", ".join(c.get("id", "") for c in short[:8]) if short else ""))
    wide = [c for c in F.C if c["show"] == "screen" and c.get("clock") and c["n"] / FPS > 6 and not any(z[1] != "wide" for z in c.get("zoom") or [])]; [say(f"SMALL TEXT for {c['n'] / FPS:.0f} s: {c.get('id')}. Add a zoom.") for c in wide]
    if not quiet:                                                                       # a menu that sits still: zoom into the number he is talking about
        for c in F.C:
            if c["show"] == "screen" and not c.get("clock") and not c.get("zoom") and c["n"] / FPS > 3 and F.moving(c) < .004: say(f"STILL SCREEN for {c['n'] / FPS:.0f} s: {c.get('id')} ({c['file']} {mmss(c['from'])}). Zoom in: \"zoom\": [[0.5, [left, top, width]]]")
    miss = [c for c in F.C if c["show"] == "missing"]; [say(f"MISSING {c.get('key')}: {c.get('says', '')[:70]}") for c in miss]; stop += [f"missing line {c.get('key')}" for c in miss]
    blank = R.blanks(); say(f"BLANKS IN results: {len(blank)}" + (f" ({', '.join(blank[:6])}{' ...' if len(blank) > 6 else ''})" if blank else "")); stop += [f"{len(blank)} blanks in results.json"] if blank else []
    clash = R.problems() + claims(F); [say("DOES NOT AGREE:", c) for c in clash]; stop += clash
    for c in F.C:                                                                       # does every card's text fit its box?
        if c["show"] != "card": continue
        class X:  # noqa: E701  (a plain grey stand-in for the footage)
            game = staticmethod(lambda ai, t: np.full((1080, 1920, 3), 40, np.uint8)); goal = staticmethod(lambda ai, t: np.full((1080, 958, 3), 40, np.uint8)); bg = staticmethod(lambda t: None); wave = staticmethod(lambda t: [0.5] * 48)
        for t in (c["card"].get("into", 0) + .05, c["card"].get("into", 0) + c["n"] / FPS - .05):
            try: cards.draw_card(c["card"]["name"], Canvas(), t, R, X, c["card"].get("at"), **F.options(c["card"]))
            except DoesNotFit as e: say(f"DOES NOT FIT {c.get('id')}: {e}"); stop.append(str(e)); break
    return stop

def cmd_captions(a):
    """Every caption of the cut, for one quick read. The computer writes what it hears, so a name can be wrong."""
    F = film_of(a)
    for k in F.chunks: c = next((c for c in F.C if c["f0"] / FPS <= k["lines"][0][0][1] + .02 < (c["f0"] + c["n"]) / FPS), F.C[-1]); print(f"{mmss(k['t0']):>6}  {c.get('id'):11} {' '.join(w[0] for l in k['lines'] for w in l)}")
    print("A wrong word? Add \"fix\": {\"Floor\": \"Claude\"} to that clip in the timeline.")

# ------------------------------------------------------------------ render, still, listen, sample
def clips_for(F, a):
    if a.part: C = [c for c in F.C if c["part"] in a.part.split(",")]
    elif a.range: p, q = (secs(x) for x in a.range.split("-")); C = [c for c in F.C if c["f0"] / FPS < q and (c["f0"] + c["n"]) / FPS > p]
    else: return None
    if not C: raise SystemExit("Nothing there.")
    i, j = F.C.index(C[0]), F.C.index(C[-1]); return F.C[i:j + 1]
def cmd_render(a):
    if a.final:
        if a.test: raise SystemExit("--final never takes TEST values.")
        a.draft = False; stop = cmd_check(a, quiet=True)
        if stop: print("NOT RENDERED. Fix these first:"); [print(" -", s) for s in stop]; sys.exit(1)
    F = film_of(a); C = clips_for(F, a); where = os.path.join(MEDIA, "test" if F.test else "cuts"); name = a.out or ("v77-FINAL" if a.final else "v77-draft" if a.draft else "v77-cut") + (f"-{a.part.replace(',', '-')}" if a.part else f"-{a.range.replace(':', '.')}" if a.range else "") + ("-TEST" if F.test else "")
    used = F.make(os.path.join(where, name + ".mp4"), C)
    if not C:                                                                           # clips of older versions are thrown away (disk)
        for f in glob.glob(os.path.join(MEDIA, "test" if F.test else "work", "clips", "*.mp4")):
            if f not in used and not a.keep: os.remove(f)
def cmd_still(a):
    import cv2
    F = film_of(a); t = secs(a.at); f = min(int(t * FPS), F.frames - 1); i = next(k for k, c in enumerate(F.C) if c["f0"] - c["early"] <= f < (F.C[k + 1]["f0"] - F.C[k + 1]["early"] if k + 1 < len(F.C) else F.frames)); c = F.C[i]
    if a.raw:                                                                            # the raw picture with lines every 160 px, numbers on the edges
        if c.get("file") not in F.files: raise SystemExit("There is no raw file under that moment.")
        from film import Frames
        r = Frames(F.path(c["file"]), c["from"] + (f - c["f0"]) / FPS * c.get("speed", 1), 1); im = r.next().copy(); r.close()
        for v in range(160, 1920, 160): cv2.line(im, (v, 0), (v, 1080), (255, 0, 255), 1); cv2.putText(im, str(v), (v + 4, 30), 0, .9, (255, 0, 255), 2)
        for v in range(160, 1080, 160): cv2.line(im, (0, v), (1920, v), (255, 0, 255), 1); cv2.putText(im, str(v), (4, v - 6), 0, .9, (255, 0, 255), 2)
    else: im = next(F.paint(c, only=f - c["f0"] + c["early"]))
    o = a.out or os.path.join(MEDIA, "test" if F.test else "cuts", f"still-{a.at.replace(':', '.')}{'-raw' if a.raw else ''}.png"); os.makedirs(os.path.dirname(o), exist_ok=True); cv2.imwrite(o, cv2.cvtColor(im, cv2.COLOR_RGB2BGR)); print(f"{c.get('id')}  {c['show']}  {o}")
def cmd_listen(a):
    """The proof that the cut is whole: hear the finished file, and hold it against the lines that should be in it."""
    F = film_of(a); f = newest(a, whole=True); x = dict(id="cut-" + str(int(os.path.getmtime(f))), path=f); W = words(x, F.test, a.model); T, idx = said(W); print(f"{f}: {len(W)} words heard"); bad = 0; groups = []
    for c in F.C:
        if c.get("line") and not c.get("quiet") and c.get("says") and c["says"][0] != "(" and c["show"] != "missing": (groups[-1].append(c) if groups and groups[-1][-1].get("line") == c["line"] and groups[-1][-1].get("says") == c["says"] and F.C.index(c) - F.C.index(groups[-1][-1]) < 3 else groups.append([c]))
    for g in groups:
        a0, b0 = g[0]["f0"] / FPS, (g[-1]["f0"] + g[-1]["n"]) / FPS; want, _ = said([[w, 0, 0] for w in g[0]["says"].split()]); have = [t for t, i in zip(T, idx) if a0 - .3 <= W[i][1] and W[i][2] <= b0 + .5]
        if len(want) < 2: continue
        import difflib
        r = sum(b.size for b in difflib.SequenceMatcher(None, want, have, autojunk=False).get_matching_blocks()) / len(want); first, last = want[0] in have[:3], want[-1] in have[-4:]
        if r < .75 or len(want) > 3 and not (first and last): bad += 1; print(f"  {mmss(a0)}  {g[0].get('line'):9} should be: {' '.join(want)[:80]}\n{'':18}heard:     {' '.join(have)[:80]}")
    print("Every line is there, whole." if not bad else f"{bad} of {len(groups)} lines to listen to yourself. (The computer mishears too: check before you change anything.)")
def newest(a, whole=False):
    """The file that was named, or the newest one made. whole = only a whole long cut: not the short, the sample or a piece."""
    if a.at: return a.at
    G = [f for f in glob.glob(os.path.join(MEDIA, "test" if a.test else "cuts", "v77-*.mp4")) if not whole or re.fullmatch(r"v77-(draft|cut|FINAL)(-TEST)?\.mp4", os.path.basename(f))]
    if not G: raise SystemExit("There is no finished cut yet. Run: python3 cut.py render --draft")
    return max(G, key=os.path.getmtime)
def cmd_sheet(a):
    """The whole cut on one picture."""
    import cv2, subprocess
    f = newest(a); p = probe(f); wide = p["w"] > p["h"]; tw, th, cols, most = (384, 216, 10, 100) if wide else (270, 480, 9, 36); step = max(1.0, p["secs"] / most); b = subprocess.run(["ffmpeg", "-v", "error", "-threads", "2", "-i", f, "-vf", f"select='gte(t,selected_n*{step:.6f})',scale={tw}:{th}:flags=area", "-vsync", "0", "-f", "rawvideo", "-pix_fmt", "bgr24", "-"], capture_output=True).stdout; n = min(most, len(b) // (tw * th * 3)); g = 6; rows = -(-n // cols); S = np.zeros((rows * (th + g) + g, cols * (tw + g) + g, 3), np.uint8)
    for k in range(n): x, y = g + k % cols * (tw + g), g + k // cols * (th + g); S[y:y + th, x:x + tw] = np.frombuffer(b[k * tw * th * 3:(k + 1) * tw * th * 3], np.uint8).reshape(th, tw, 3); cv2.rectangle(S, (x + tw - 74, y + th - 28), (x + tw, y + th), (0, 0, 0), -1); cv2.putText(S, mmss(k * step), (x + tw - 68, y + th - 7), 0, .65, (0, 255, 255), 2, cv2.LINE_AA)
    o = a.out or f[:-4] + "-sheet.png"; cv2.imwrite(o, S); print(f"{n} pictures, one every {step:.1f} s\n{o}")
def cmd_short(a):
    import short
    short.run(a, day_of(a.test), Results(test=a.test))
def cmd_day(a):
    """Everything, in order, each step timed. A step that only looks things over may fail and the rest still runs. Your changes in timeline.json and short.json stay, unless --again."""
    import subprocess
    t0 = time.time(); out = []; tail = "-TEST" if a.test else ""; where = os.path.join(MEDIA, "test" if a.test else "cuts"); extra = (["--test"] if a.test else []); f = J("timeline", a.test); laid = os.path.exists(f) and not json.load(open(f)).get("no_footage") and not a.again
    long_, short_ = os.path.join(where, f"v77-draft{tail}.mp4"), os.path.join(where, f"v77-SHORT{tail}.mp4")
    for name, args, must in (("in", ["in", a.what], True), ("words", ["words", "--model", a.model], True), ("plan", ["plan", "--again"], True), ("check", ["check"], False), ("render", ["render", "--draft"], True), ("listen", ["listen"], False), ("sheet", ["sheet", long_, "--out", long_[:-4] + "-sheet.png"], False), ("short", ["short"] + (["--again"] if a.again else []), False), ("sheet of the short", ["sheet", short_, "--out", short_[:-4] + "-sheet.png"], False)):
        if name == "plan" and laid: print("\n== plan: left alone, timeline.json is there already (--again starts over)"); continue
        print(f"\n== {name}   ({mmss(time.time() - t0)} gone)", flush=True); t = time.time(); r = subprocess.run([sys.executable, os.path.abspath(__file__), *args, *extra]).returncode; out.append((name, mmss(time.time() - t), r))
        if r and must: break
    print("\n== DONE" if not any(r for _, _, r in out) else "\n== DONE, but not all of it worked"); [print(f"  {n:20} {t:>6}{'' if not r else '   DID NOT WORK: read what it said above'}") for n, t, r in out]; print(f"  {'all of it':20} {mmss(time.time() - t0):>6}\n{long_}\n{short_}\nBlanks show as stripes with a question mark: fill in results.json, then run this again.")
def cmd_sample(a):
    """A short cut through the test day: the clock bar, the same shot after each round, one challenge with its stamp, the season strip, the reveal, the end."""
    if not a.test: raise SystemExit("The sample is only made from the test day: add --test")
    tl = json.load(open(J("timeline", True))); C = tl["clips"]; part = lambda k: [c for c in C if c["part"] == k]
    r1 = part("round1"); k = [i for i, c in enumerate(r1) if c["show"] == "lapse"]; pick = r1[:k[min(2, len(k) - 1)] + 1]                               # "Three. Two. One.", then sped up with check-ins
    pick += [c for c in part("grew") if c["over"][0]["ai"] == "claude"]
    L = part("ladder"); i = next(i for i, c in enumerate(L) if c.get("line") == "L2"); j = next(j for j in range(i, len(L)) if L[j].get("line") == "stamp"); pick += L[i:j + 1]                              # challenge 2 on one game, up to its stamp
    m = part("mission"); i = next(i for i, c in enumerate(m) if c.get("line") == "L6b"); j = next((j for j in range(i, len(m)) if m[j].get("line") != "L6b"), len(m)); pick += m[i:j]                       # one season
    pick += part("reveal") + [c for c in part("end") if c.get("line") == "X2"]
    f = os.path.join(MEDIA, "test", "timeline.sample.json"); open(f, "w").write("{\n" + f' "test": true,\n "look": {json.dumps(tl["look"])},\n "clips": {lines(pick)}\n' + "}\n"); a.timeline = f; F = film_of(a); print(f"{len(pick)} clips, {F.frames / FPS:.0f} s"); F.make(os.path.join(MEDIA, "test", "v77-SAMPLE-TEST.mp4"))

if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); p.add_argument("do", choices=["day", "in", "words", "plan", "check", "still", "captions", "render", "listen", "sheet", "sample", "short"]); p.add_argument("what", nargs="?"); p.add_argument("--test", action="store_true"); p.add_argument("--draft", action="store_true"); p.add_argument("--final", action="store_true"); p.add_argument("--again", action="store_true"); p.add_argument("--keep", action="store_true"); p.add_argument("--raw", action="store_true")
    p.add_argument("--part"); p.add_argument("--range"); p.add_argument("--out"); p.add_argument("--model", default="base"); p.add_argument("--timeline"); a = p.parse_args(); a.at = a.what
    if a.do in ("in", "day") and not a.what or a.do == "still" and not a.what: p.error("say which folder" if a.do != "still" else "say which time, like 1:23")
    {"day": cmd_day, "in": cmd_in, "words": cmd_words, "plan": cmd_plan, "check": cmd_check, "captions": cmd_captions, "still": cmd_still, "render": cmd_render, "listen": cmd_listen, "sheet": cmd_sheet, "sample": cmd_sample, "short": cmd_short}[a.do](a)
