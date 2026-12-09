"""v2: the AI GUIDE voice (Axell, ElevenLabs) for every line of ../../script-v3.md, with word timings. Harry's own voice replaces it
(see RECORDING.md). The key comes from ELEVENLABS_API_KEY and is never printed.

  python3 vo.py            -> .recordings/v43/long/vo/Lnn.mp3 + Lnn.json (alignment), then a faster_whisper check of every line
  python3 vo.py --check    -> only the check. Delete Lnn.json to remake one line.
Rules (knowitball-explainer §6): eleven_multilingual_v2, speed 1.15 (the last voice-over line 0.95), no atempo."""
import base64, json, os, re, subprocess, sys, difflib, urllib.request
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lines as LN
OUT = LN.REC + "/vo"; VOICE = "2mltbVQP21Fq8XgIfRQJ"; os.makedirs(OUT, exist_ok=True)
L = LN.load()

def make():
    for i, r in enumerate(L):
        f = f"{OUT}/{r['key']}.json"
        if os.path.exists(f): continue
        sp = LN.spoken(r["text"]); speed = 0.95 if i == len(L) - 1 else 1.15
        body = json.dumps({"text": sp, "model_id": "eleven_multilingual_v2",
            "voice_settings": {"stability": 0.45, "similarity_boost": 0.8, "style": 0.25, "use_speaker_boost": True, "speed": speed}}).encode()
        rq = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_192", data=body,
                                    headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "Content-Type": "application/json"})
        d = json.loads(urllib.request.urlopen(rq, timeout=180).read())
        open(f"{OUT}/{r['key']}.mp3", "wb").write(base64.b64decode(d["audio_base64"]))
        json.dump({"spoken": sp, "alignment": d.get("alignment") or d.get("normalized_alignment")}, open(f, "w"))
        print("voiced", r["key"], flush=True)

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../../v31-cunha-slip/long"))
import timing_long as _TL                     # read-only: its number-to-words tokens
def toks(text):
    text = re.sub(r"(\d+)(st|nd|rd|th)\b", r"\1", text.replace("-", " "))
    out = []
    for w in text.split(): out += _TL.norm_tokens(w)
    return [re.sub(r"(st|nd|rd|th)$", "", t) if t.endswith(("second", "third", "eighth")) is False else t[:-2] for t in out]
def check():
    from faster_whisper import WhisperModel
    m = WhisperModel("small.en", device="cpu", compute_type="int8"); bad = []
    for r in L:
        pcm = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f"{OUT}/{r['key']}.mp3", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
                                           capture_output=True, check=True).stdout, np.float32).copy()       # a float32 array, not a path
        segs, _ = m.transcribe(pcm, language="en", initial_prompt="Haaland, Bernabeu, Doku, Cherki, Benzema, Ronaldo, Messi, Van Nistelrooy, Muller, Martinez, Camp Nou, Raumdeuter.")
        heard = " ".join(s.text for s in segs).strip()
        a = toks(LN.spoken(r["text"])); b = toks(heard)
        sc = difflib.SequenceMatcher(None, a, b).ratio()
        print(f"{r['key']} {sc:.2f} {len(pcm)/16000:5.2f}s | {heard}")
        if sc < 0.8: bad.append(r["key"])
    print("LOW MATCH (listen / remake):", bad or "none")

if __name__ == "__main__":
    if "--check" not in sys.argv: make()
    check()
