"""ElevenLabs voice for one variant: python3 vo_eleven.py <workdir> <voice_id> [speed]. Library voices only (no cloning
of real people). Key from $ELEVENLABS_API_KEY, never printed. Writes vo/<line>-0.wav for pick_voice.py."""
import json, os, subprocess, sys, urllib.request
WK, VOICE = sys.argv[1], sys.argv[2]; SPEED = float(sys.argv[3]) if len(sys.argv) > 3 else 1.08
say = lambda s: s.replace("Cunha", "Kunya")
os.makedirs(WK + "/vo", exist_ok=True)
for key, text in json.load(open(WK + "/vo_lines.json")):
    body = json.dumps({"text": say(text), "model_id": "eleven_multilingual_v2",
                       "voice_settings": {"stability": 0.45, "similarity_boost": 0.8, "style": 0.35, "use_speaker_boost": True, "speed": SPEED}}).encode()
    rq = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}?output_format=mp3_44100_128", data=body,
                                headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "Content-Type": "application/json"})
    open(f"{WK}/vo/{key}.mp3", "wb").write(urllib.request.urlopen(rq, timeout=120).read())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{WK}/vo/{key}.mp3", "-ar", "44100", "-ac", "1", f"{WK}/vo/{key}-0.wav"], check=True)
    print("done", key, flush=True)
