#!/usr/bin/env python3
"""v87 voice. Harry's approved clone (RUL-KIB-023) reads his lines, a read per chapter; the pundits' real words (keys starting "q") are read by STOCK voices with the right accent (Harry, 31 Dec: "try and recreate their voice (not perfectly)"): never a copy of the real man, and the screen says so.
Cut with _shared/align.py (true word times). python3 vo87.py [KEY,KEY to take again]  env SEED"""
import base64, hashlib, json, os, sys, urllib.request
from multiprocessing.pool import ThreadPool
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + "/../../_shared"); import align
RUN = os.path.abspath(HERE + "/../../../../../.recordings/v87-rashford-756/run"); G = "NCPfSStnNUHip7Uya6Vh"; WHO = dict(N="c8MZcZcr0JnMAwkwnTIu", K="tRqj2rLkZmeP61CMmIX4", M="trcwiHs0Dae0uwr9BzJR", F="eXmAcXLnEWP4OWensAKS", R="rqS9lblGYuqIe8qE5ok2")
L = json.load(open(HERE + "/lines.json")); again = set(sys.argv[1].split(",")) if len(sys.argv) > 1 else set(); seed = int(os.environ.get("SEED", "21")); T = HERE + "/takes.json"; takes = json.load(open(T)) if os.path.exists(T) else {}
jobs = []
for k, c, t in L:
    if k[0] == "q": jobs.append((k, WHO[k[1]], [(k, t)])); continue
    j = next((x for x in jobs if x[0] == c), None)
    if not j: j = (c, G, []); jobs.append(j)
    j[2].append((k, t))
def go(j):
    c, v, ls = j; text = "\n".join(t for _, t in ls)
    if again & {k for k, _ in ls}: takes[c] = seed
    s = takes.get(c, 21); f = f"{RUN}/{''.join(q if q.isalnum() else '_' for q in c)}-{hashlib.md5((v + text + str(s)).encode()).hexdigest()[:8]}.mp3"
    if not os.path.exists(f):
        q = v != G; rq = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{v}?output_format=mp3_44100_192", data=json.dumps(dict(text=text, model_id="eleven_v4", voice_settings=dict(stability=.38 if q else .5, similarity_boost=.85 if q else .95), seed=s)).encode(), headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "Content-Type": "application/json"}); open(f, "wb").write(urllib.request.urlopen(rq, timeout=100).read())
    align.cut(f, ls, RUN + "/lines"); W = align.words(f, text); return c, round(W[-1][2], 1)
print(ThreadPool(4).map(go, jobs)); json.dump(takes, open(T, "w")); json.dump(L, open(RUN + "/lines.json", "w"), indent=0, ensure_ascii=False); print("chopped lines:", align.check(RUN + "/lines", [l[0] for l in L]))
