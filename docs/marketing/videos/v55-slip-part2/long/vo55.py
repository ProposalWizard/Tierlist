"""v55 long: the GUIDE voice (ElevenLabs Axell, the voice on v32/v42; library voice, no cloning) for every "> " line of
../script.md, with word timings. Key from $ELEVENLABS_API_KEY, never printed.
  python3 vo55.py [outroot]   -> <outroot>/lines/Lnn.mp3 + Lnn.json, <outroot>/lines.json ([key, chapter, caption text])
Default outroot: .recordings/v55-slip2/voice. Existing lines are kept; delete Lnn.json to remake one.
Harry's own take replaces it: same lines.json, one file per line (README.md step 4).
  python3 vo55.py --clone         -> v4 (18 Dec 2026): Harry's ElevenLabs voice CLONE (ISo8kyWKQQ06muEuLa7A, eleven_multilingual_v2
                                     ONLY: Harry "really close to my voice"; eleven_v3 "MILES off", never v3) -> .recordings/v55-slip2/vo_clone/
                                     then checks EVERY line with ElevenLabs speech-to-text (scribe_v1) against the script text.
  python3 vo55.py --clone --check -> only the check (transcripts cached in each Lnn.json). Delete Lnn.json to remake a line.
Same approach as v56 (vo.py --clone, knowitball-explainer SKILL.md section 8b rule 21)."""
import base64, json, os, re, sys, unicodedata, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(HERE + "/../../../../..")
CLONE = "--clone" in sys.argv; POS = [a for a in sys.argv[1:] if not a.startswith("--")]
OUT = POS[0] if POS else REPO + ("/.recordings/v55-slip2/vo_clone" if CLONE else "/.recordings/v55-slip2/voice")
VOICE = "ISo8kyWKQQ06muEuLa7A" if CLONE else "2mltbVQP21Fq8XgIfRQJ"     # Harry's clone | Axell
CLONE_SET = {"stability": 0.45, "similarity_boost": 0.85, "style": 0.2, "use_speaker_boost": True, "speed": 1.05}   # the approved clone test
SPEED = 1.06
CLONE_SAY = [("Matheus", "Mateus"), ("you named ten", "you named, ten")]     # P2: scribe heard "Matthias" 3 times; C1: "name 10" 5 times
# respellings for the clone, only where scribe_v1 heard a name wrong (one word for one word)
SPOKEN = [("Alavés", "Alaves"), ("Højlund", "Hoyland"), ("Nuno Gomes", "Noono Gomesh"), ("Cunha", "Kunya"), ("Dzeko", "Djeko"), ("Mané", "Mah-nay"), ("Pulisic", "Pulisich"), ("trade off", "trade-off")]
def lines():
    md = open(HERE + "/../script.md").read().split("## The script")[1].split("## Sources")[0]; out, chap, n = [], None, 0
    for ln in md.splitlines():
        if ln.startswith("### "): chap = ln[4:].strip()
        elif ln.startswith("> "):
            t = ln[2:].strip()
            if t.startswith("{"): k, t = t[1:t.index("}")], t[t.index("}") + 1:].strip()      # a line added later keeps its own key
            else: n += 1; k = f"L{n:02d}"                                                  # every line carries its own key since 17 Dec, so nothing renumbers
            out.append((k, chap, t))
    return out
def _toks(t):
    t = unicodedata.normalize("NFKD", t.replace("ø", "o").replace("Ø", "O")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9' ]", " ", t.replace("-", " ")).split()
NUMW = set("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen "
           "twenty thirty forty fifty sixty seventy eighty ninety hundred thousand and point a first second third fourth fifth twenty first "
           "ninety fifth".split())
SAME = {("centre", "center")}      # British / US spelling: the same sound
def _same(x, y):
    """A difference that is only how scribe WRITES it: numbers as digits ("sixty four" -> "64"), US spelling."""
    if (x, y) in SAME or any(_toks(a) == x.split() and _toks(b) == y.split() for a, b in CLONE_SAY): return True
    xs, ys = x.split(), y.split()
    return bool(xs) and bool(ys) and all(w in NUMW for w in xs) and all(re.fullmatch(r"\d+(st|nd|rd|th)?", w) for w in ys)
def stt(path):
    """ElevenLabs speech-to-text (scribe_v1): what a listener hears in the line."""
    import requests
    r = requests.post("https://api.elevenlabs.io/v1/speech-to-text", headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"]},
                      data={"model_id": "scribe_v1", "language_code": "en", "tag_audio_events": "false"},
                      files={"file": open(path, "rb")}, timeout=180)
    r.raise_for_status(); return r.json()["text"].strip()
def check(L):
    """Every line against the script, word for word. A line whose words differ is listed for an ear check / remake."""
    import difflib
    bad = []
    for k, ch, text in L:
        f = f"{OUT}/lines/{k}.json"; d = json.load(open(f))
        if "stt" not in d: d["stt"] = stt(f"{OUT}/lines/{k}.mp3"); json.dump(d, open(f, "w"))
        a, b = _toks(text), _toks(d["stt"]); sm = difflib.SequenceMatcher(None, a, b)
        diff = [(" ".join(a[i1:i2]), " ".join(b[j1:j2])) for op, i1, i2, j1, j2 in sm.get_opcodes() if op != "equal"]
        diff = [p for p in diff if not _same(*p)]
        print(f"{k:4s} {sm.ratio():.2f} {'OK ' if not diff else 'DIFF'} {diff if diff else ''}", flush=True)
        if diff: bad.append(k)
    print("LINES THAT DIFFER (listen / remake):", bad or "none"); return bad
if __name__ == "__main__":
    L = lines(); os.makedirs(OUT + "/lines", exist_ok=True)
    json.dump(L, open(OUT + "/lines.json", "w"), indent=0, ensure_ascii=False)
    for i, (k, ch, text) in enumerate(L):
        f = f"{OUT}/lines/{k}.json"
        if os.path.exists(f) or "--check" in sys.argv: continue
        sp = text
        for a, b in (CLONE_SAY if CLONE else SPOKEN): sp = sp.replace(a, b)
        vs = CLONE_SET if CLONE else {"stability": 0.4, "similarity_boost": 0.8, "style": 0.3, "use_speaker_boost": True,
                                      "speed": 0.95 if i == len(L) - 1 else SPEED}
        body = json.dumps({"text": sp, "model_id": "eleven_multilingual_v2", "voice_settings": vs}).encode()
        rq = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_192",
                                    data=body, headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "Content-Type": "application/json"})
        d = json.loads(urllib.request.urlopen(rq, timeout=180).read())
        open(f"{OUT}/lines/{k}.mp3", "wb").write(base64.b64decode(d["audio_base64"]))
        json.dump({"spoken": sp, "alignment": d.get("alignment") or d.get("normalized_alignment")}, open(f, "w"))
        print("done", k, flush=True)
    if CLONE: check(L)
