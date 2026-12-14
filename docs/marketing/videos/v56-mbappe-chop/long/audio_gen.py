"""v56 v3: the sound assets from the ElevenLabs API (key from ELEVENLABS_API_KEY, never printed).
Harry v2 note (0:24): "the music could be more interesting" -> one bed per chapter, each its own variation of one theme,
crossfaded at the chapter cards; the ??? chapter builds to the reveal. Note (0:06): slow-mo chop "with matching sound
effects" -> the effects below, used only at the slow-mo, the rewind/TV, the pencil and the reveal.
  python3 audio_gen.py sfx | music      -> .recordings/v56-mbappe-chop/audio/<name>.mp3 (never in git)"""
import json, os, sys, urllib.request, urllib.error, threading
OUT = "/home/user/Tierlist/.recordings/v56-mbappe-chop/audio"
KEY = os.environ["ELEVENLABS_API_KEY"]
BASE = ("Instrumental only, no vocals. Modern football documentary score in the style of an explainer video: "
        "curious and clever, plucked strings, muted synth bass, light brushed drums, the same short motif throughout, "
        "steady even volume, no sudden loud hits. ")
MUSIC = {   # chapter -> (prompt, seconds)
 "m1": ("Cold open: tense ticking hi-hat, a low pulse, a curious plucked motif that keeps asking a question. 112 bpm, minor key.", 32),
 "m2": ("Investigative and bouncy: pizzicato strings and a walking synth bass, playful drums, the motif in a major-ish key. 112 bpm.", 75),
 "m3": ("Slow-motion analysis: the motif half-time on soft piano and warm pads over a slow heartbeat kick, spacious, thoughtful. 56 bpm feel.", 40),
 "m4": ("Tension building: driving staccato strings and a pumping bass, the motif climbing, getting faster in feel. 118 bpm.", 42),
 "m5": ("Twist: a sly, cheeky groove, muted guitar plucks and claps, the motif played upside down. 112 bpm.", 34),
 "m6": ("Mystery and reveal: dark suspense, low drones and ticking, the motif played slowly and searching for 20 seconds, then a big warm "
        "triumphant lift with full drums and strings for the reveal, then a proud confident groove to the end. 112 bpm.", 75),
}
SFX = {
 "slowmo": ("a deep slowed-down cinematic slow motion whoosh, time stretching, low and airy, with a heartbeat thump", 2.2),
 "touch": ("a single football touch, boot gently cutting a leather ball on grass, close up, soft thud", 0.5),
 "slide": ("a footballer slipping and sliding on wet grass then his body hitting the turf, thud, no voice", 1.4),
 "gasp": ("a big football stadium crowd gasping ooh in surprise", 2.0),
 "rewind": ("a VHS tape rewinding fast in an old video recorder, mechanical whirr and tape squeal", 1.4),
 "tv": ("an old CRT television powering down, a click and a fading high whine, then static crackle", 1.2),
 "pencil": ("a pencil quickly scribbling and writing on paper, close up", 1.6),
 "riser": ("a dark cinematic suspense riser building tension, rising pitch, ends sharply", 2.5),
 "impact": ("a deep cinematic impact hit with a short low boom tail", 1.6),
 "shutter": ("a camera shutter click, single, crisp", 0.5),
 "net": ("a football hitting the back of the net, then a stadium crowd erupting", 2.2),
}
SEM = threading.Semaphore(2)
def post(url, body, out):
    with SEM:
        req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={"xi-api-key": KEY, "Content-Type": "application/json"})
        for _ in range(3):
            try:
                data = urllib.request.urlopen(req, timeout=900).read(); open(out, "wb").write(data); print("wrote", os.path.basename(out), len(data), flush=True); return
            except urllib.error.HTTPError as e:
                print("ERR", os.path.basename(out), e.code, e.read()[:200], flush=True)
def run(jobs):
    th = [threading.Thread(target=post, args=j) for j in jobs]
    for t in th: t.start()
    for t in th: t.join()
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True); what = sys.argv[1]
    if what == "sfx":
        run([("https://api.elevenlabs.io/v1/sound-generation", {"text": t, "duration_seconds": d, "prompt_influence": 0.5}, f"{OUT}/{n}.mp3")
             for n, (t, d) in SFX.items() if not os.path.exists(f"{OUT}/{n}.mp3")])
    else:
        run([("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192", {"prompt": BASE + p, "music_length_ms": int(s * 1000), "model_id": "music_v1",
              "force_instrumental": True}, f"{OUT}/{n}.mp3") for n, (p, s) in MUSIC.items() if not os.path.exists(f"{OUT}/{n}.mp3")])
