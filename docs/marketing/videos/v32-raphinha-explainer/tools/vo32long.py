"""v32 LONG: AI draft voice (Axell) for every "> " line of youtube-long.md §3, with word timings. Key from env, never printed.
python3 vo32long.py <outroot>  -> <outroot>/lines/Lnn.mp3 + Lnn.json, <outroot>/lines.json (key, chapter, caption text).
Existing lines are kept; delete Lnn.json to remake one. The ⟳ marks are stripped (rehook markers only)."""
import base64, json, os, re, sys, urllib.request
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1]
VOICE = "2mltbVQP21Fq8XgIfRQJ"     # Axell
SPOKEN = [("Raphinha one question", "Rafeenya one question"), ("Lamine", "Lameen"), ("Four-one", "Four, one")]
md = open(HERE + "/../youtube-long.md").read().split("## 3.")[1].split("## 4.")[0]
lines, chap = [], None
for ln in md.splitlines():
    if ln.startswith("### "): chap = ln[4:].split("(")[0].strip()
    elif ln.startswith("> "): lines.append((f"L{len(lines)+1:02d}", chap, ln[2:].replace("⟳", "").strip()))
os.makedirs(OUT + "/lines", exist_ok=True)
json.dump(lines, open(OUT + "/lines.json", "w"), indent=0, ensure_ascii=False)
for i, (k, ch, text) in enumerate(lines):
    f = f"{OUT}/lines/{k}.json"
    if os.path.exists(f): continue
    sp = text
    for a, b in SPOKEN: sp = sp.replace(a, b)
    speed = 0.92 if i == len(lines) - 1 else 1.0
    body = json.dumps({"text": sp, "model_id": "eleven_multilingual_v2",
        "voice_settings": {"stability": 0.4, "similarity_boost": 0.8, "style": 0.3, "use_speaker_boost": True, "speed": speed}}).encode()
    rq = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_192", data=body,
                                headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "Content-Type": "application/json"})
    d = json.loads(urllib.request.urlopen(rq, timeout=180).read())
    open(f"{OUT}/lines/{k}.mp3", "wb").write(base64.b64decode(d["audio_base64"]))
    json.dump({"spoken": sp, "alignment": d.get("alignment") or d.get("normalized_alignment")}, open(f, "w"))
    print("done", k, flush=True)
