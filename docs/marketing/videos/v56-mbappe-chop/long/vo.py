"""v56 long: the AI GUIDE voice (Axell, ElevenLabs, the v31 voice) for every line of lines.json, with word times.
Harry's own recording replaces it (see RECORDING.md: one file per line, or one take split by split_take.py).
The key comes from ELEVENLABS_API_KEY and is never printed.

  python3 vo.py            -> .recordings/v56-mbappe-chop/vo/Lnn.mp3 + Lnn.json (alignment), then a faster_whisper check
  python3 vo.py --check    -> only the check. Delete Lnn.json to remake one line.
  python3 vo.py --clone    -> v7: Harry's ElevenLabs voice CLONE (Instant Voice Clone, 18 Dec 2026) for every line but L38 (his real
                              facecam line stays) -> .recordings/v56-mbappe-chop/vo_clone/. Harry heard the test: eleven_multilingual_v2
                              "really close to my voice"; eleven_v3 "MILES off" (never v3). Same settings as the approved test.
Rules (knowitball-explainer §6): eleven_multilingual_v2, speed 1.02 for the long guide, close to a human read (the last line 0.95), no atempo."""
import base64, json, os, re, subprocess, sys, difflib, urllib.request
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
REC = "/home/user/Tierlist/.recordings/v56-mbappe-chop"
CLONE = "--clone" in sys.argv
OUT = REC + ("/vo_clone" if CLONE else "/vo"); VOICE = "ISo8kyWKQQ06muEuLa7A" if CLONE else "2mltbVQP21Fq8XgIfRQJ"; os.makedirs(OUT, exist_ok=True)
L = json.load(open(HERE + "/lines.json"))
if CLONE: L = [l for l in L if l[0] != "L38"]          # L38 = Harry on camera, his real voice (lip sync)
CLONE_SET = {"stability": 0.45, "similarity_boost": 0.85, "style": 0.2, "use_speaker_boost": True, "speed": 1.05}
# respellings for the voice only (one word for one word, so the caption words still line up)
SAY = {"Joško": "Yoshko"}
def spoken(t):
    for a, b in SAY.items(): t = t.replace(a, b)
    return t

def make():
    for i, (key, _, text) in enumerate(L):
        f = f"{OUT}/{key}.json"
        if os.path.exists(f): continue
        sp = spoken(text); speed = 0.95 if i == len(L) - 1 else 1.02
        vs = CLONE_SET if CLONE else {"stability": 0.45, "similarity_boost": 0.8, "style": 0.25, "use_speaker_boost": True, "speed": speed}
        body = json.dumps({"text": sp, "model_id": "eleven_multilingual_v2", "voice_settings": vs}).encode()
        rq = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_192", data=body,
                                    headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "Content-Type": "application/json"})
        d = json.loads(urllib.request.urlopen(rq, timeout=180).read())
        open(f"{OUT}/{key}.mp3", "wb").write(base64.b64decode(d["audio_base64"]))
        json.dump({"spoken": sp, "alignment": d.get("alignment") or d.get("normalized_alignment")}, open(f, "w"))
        print("voiced", key, flush=True)

def toks(t): return re.sub(r"[^a-z0-9' ]", " ", t.lower().replace("-", " ")).split()
def check():
    from faster_whisper import WhisperModel
    m = WhisperModel("small.en", device="cpu", compute_type="int8"); bad = []
    for key, _, text in L:
        pcm = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", f"{OUT}/{key}.mp3", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
                                           capture_output=True, check=True).stdout, np.float32).copy()
        segs, _ = m.transcribe(pcm, language="en", condition_on_previous_text=False)
        heard = " ".join(s.text for s in segs).strip()
        sc = difflib.SequenceMatcher(None, toks(text), toks(heard)).ratio()
        print(f"{key} {sc:.2f} {len(pcm)/16000:5.2f}s | {heard}")
        if sc < 0.8: bad.append(key)
    print("LOW MATCH (listen / remake):", bad or "none")

if __name__ == "__main__":
    if "--check" not in sys.argv: make()
    check()
