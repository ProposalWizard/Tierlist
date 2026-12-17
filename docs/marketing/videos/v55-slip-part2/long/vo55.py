"""v55 long: the GUIDE voice (ElevenLabs Axell, the voice on v32/v42; library voice, no cloning) for every "> " line of
../script.md, with word timings. Key from $ELEVENLABS_API_KEY, never printed.
  python3 vo55.py [outroot]   -> <outroot>/lines/Lnn.mp3 + Lnn.json, <outroot>/lines.json ([key, chapter, caption text])
Default outroot: .recordings/v55-slip2/voice. Existing lines are kept; delete Lnn.json to remake one.
Harry's own take replaces it: same lines.json, one file per line (README.md step 4)."""
import base64, json, os, sys, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(HERE + "/../../../../..")
OUT = sys.argv[1] if len(sys.argv) > 1 else REPO + "/.recordings/v55-slip2/voice"
VOICE = "2mltbVQP21Fq8XgIfRQJ"     # Axell
SPEED = 1.06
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
if __name__ == "__main__":
    L = lines(); os.makedirs(OUT + "/lines", exist_ok=True)
    json.dump(L, open(OUT + "/lines.json", "w"), indent=0, ensure_ascii=False)
    for i, (k, ch, text) in enumerate(L):
        f = f"{OUT}/lines/{k}.json"
        if os.path.exists(f): continue
        sp = text
        for a, b in SPOKEN: sp = sp.replace(a, b)
        body = json.dumps({"text": sp, "model_id": "eleven_multilingual_v2",
            "voice_settings": {"stability": 0.4, "similarity_boost": 0.8, "style": 0.3, "use_speaker_boost": True,
                               "speed": 0.95 if i == len(L) - 1 else SPEED}}).encode()
        rq = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_192",
                                    data=body, headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "Content-Type": "application/json"})
        d = json.loads(urllib.request.urlopen(rq, timeout=180).read())
        open(f"{OUT}/lines/{k}.mp3", "wb").write(base64.b64decode(d["audio_base64"]))
        json.dump({"spoken": sp, "alignment": d.get("alignment") or d.get("normalized_alignment")}, open(f, "w"))
        print("done", k, flush=True)
