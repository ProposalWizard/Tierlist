#!/usr/bin/env python3
"""Full-time videos: Harry's approved clone (RUL-KIB-023), a read per chapter, cut into lines with word times. python3 vo.py <game> [KEY,KEY]  (keys starting "open." are the openings per result). ONLY new or changed chapters are made again."""
import base64, hashlib, json, os, subprocess, sys, urllib.request
from multiprocessing.pool import ThreadPool
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + "/.."); import align; g = sys.argv[1]; D = json.load(open(f"{H}/games/{g}.json")); KEEP = os.path.abspath(H + f"/../../../../../.recordings/fulltime/{g}"); RUN = f"/dev/shm/ft/{g}/run"; V = "NCPfSStnNUHip7Uya6Vh"; only = set(sys.argv[2].split(",")) if len(sys.argv) > 2 else None; seed = int(os.environ.get("SEED", "21"))
os.makedirs(RUN + "/lines", exist_ok=True); os.makedirs(KEEP, exist_ok=True); chs = [("open." + k, [("open." + k, t)]) for k, t in D["open"].items()]
T_ = f"{H}/games/{g}.today.json"; D["lines"] = (json.load(open(T_)) if os.path.exists(T_) else []) + D["lines"]          # the match itself, written at full time
WHO = dict(N="c8MZcZcr0JnMAwkwnTIu", K="tRqj2rLkZmeP61CMmIX4", M="trcwiHs0Dae0uwr9BzJR", F="eXmAcXLnEWP4OWensAKS", R="rqS9lblGYuqIe8qE5ok2", Y="eVKQybPTL0poBPxBa8L6", P="S1GxattMxHrXozy2QM7J", S="xg0VZEBjTXUQKKWLnC3h", H="Jvf6TAXwMUVTSR20U0f9", A="86ZLAUcyPNBrbdJKn3u6", C="tkWr6klIDADZ7T8TWUuj", O="eMMkN0TKjl5Ouz0Le4aX", L="EQjbvyTmAdMxuve9mvaE", T="UIeI5S0OFymDlbku9OcK", E="XsqC9sxG1NiL51DD5g0D", V="yowh82B72eMNrxcxHgBh", W="m3ERpbBFjTAqD5PJozID", U="KcKr4ICZEt7dUvSeC7gx", J="UMvZPTwyjIr3xswRoyDs")          # a pundit's REAL words, key qN1, qK1 ...: a stock voice, never a copy of the man, and the screen says so (Q in scenes_ft.py)
assert "H1" not in [l[0] for l in D["lines"]], "H1 is the opening's own key: call the line something else"
for k, c, t in D["lines"]:
    if k[0] == "q": quotes = globals().setdefault("quotes", []); quotes.append((k, [(k, t)])); continue
    if not chs or chs[-1][0] != c: chs.append((c, []))
    chs[-1][1].append((k, t))
chs += globals().get("quotes", [])
def go(ch):
    c, ls = ch; v_ = WHO[c[1]] if c[0] == "q" else V; text = "\n".join(t for _, t in ls); s_ = seed if only and only & {k for k, _ in ls} else 21; n = f"{KEEP}/{c.replace(' ', '_')}-{hashlib.md5((text + str(s_) + (v_ if v_ != V else "")).encode()).hexdigest()[:8]}"
    if not os.path.exists(n + ".mp3"):
        rq = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{v_}/with-timestamps?output_format=mp3_44100_128", data=json.dumps(dict(text=text, model_id="eleven_v4", voice_settings=dict(stability=.5 if v_ == V else .38, similarity_boost=.95 if v_ == V else .85), seed=s_)).encode(), headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "Content-Type": "application/json"})
        r = json.loads(urllib.request.urlopen(rq, timeout=110).read()); open(n + ".mp3", "wb").write(base64.b64decode(r["audio_base64"])); json.dump(r["alignment"], open(n + ".json", "w"))
    align.cut(n + ".mp3", ls, RUN + "/lines"); return c, round(align.words(n + ".mp3", text)[-1][2], 1)          # true word times, cut in the quiet between lines (31 Dec: the voice tool's own times clipped words)
r = ThreadPool(3).map(go, chs); print(g, r, "total", round(sum(x for c, x in r if not c.startswith("open.")), 1))

print("clipped lines:", align.check(RUN + "/lines", [k for _, ls in chs for k, _ in ls]) or "none")
