"""v43 short: the GUIDE voice (Axell, ElevenLabs eleven_multilingual_v2), line by line, with word timings.
Harry records his own voice over it later (teleprompter.mp4); his takes replace these files one for one.
Key from env ELEVENLABS_API_KEY, never printed.
python3 vo.py [only_key ...]  ->  .recordings/v43/short/voice/lines/<key>.mp3 + <key>.json (alignment).
Existing lines are kept; delete <key>.json to remake one."""
import base64, json, os, sys, urllib.request
OUT = "/home/user/Tierlist/.recordings/v43/short/voice"; ONLY = sys.argv[1:]
VOICE = "2mltbVQP21Fq8XgIfRQJ"     # Axell (knowitball-explainer section 6)
# key, caption text (what Harry reads), spoken text for the AI (None = same; respelt names), speed
LINES = [
 ("hA", "Haaland touched the ball 24 times at the Camp Nou… so how does he keep winning Golden Boots?",
        "Haaland touched the ball twenty-four times at the Camp Noo... so how does he keep winning Golden Boots?", 1.2),
 ("hB", "This is why Haaland barely touches the ball, explained in 46 seconds.",
        "This is why Haaland barely touches the ball, explained in forty-six seconds.", 1.2),
 ("l2", "Against Barcelona, Haaland only had 24 touches. And one of them was the goal. And it's something we see from him again and again.",
        "Against Barcelona, Haaland only had twenty-four touches. And one of them was the goal. And it's something we see from him again and again.", 1.2),
 ("l3", "The magnet. Before he even touches it, two defenders bend toward him. That leaves a gap behind them.", None, 1.2),
 ("l4", "Doku's chance in the 52nd minute. Cherki's in the 88th. Both came from his passes.",
        "Doku's chance in the fifty-second minute. Sherki's, in the eighty-eighth. Both came from his passes.", 1.2),
 ("l5", "One touch. Every extra touch gives a defender time to close. So he hits it first time. In his first Premier League season, 28 of his first 33 goals were one touch.",
        "One touch. Every extra touch gives a defender time to close. So he hits it first time. In his first Premier League season, twenty-eight of his first thirty-three goals were one touch.", 1.2),
 ("l6", "But it only works if the ball comes. In Madrid in March, it never did. 10 touches. 0 shots.",
        "But it only works if the ball comes. In Madrid in March, it never did. Ten touches. Zero shots.", 1.2),
 ("l7", "And one of the best strikers ever did it too.", None, 1.0),
 ("l8", "Ruud van Nistelrooy. 95 Premier League goals. Only one from outside the box.",
        "Ruud van Nistelroy. Ninety-five Premier League goals. Only one from outside the box.", 1.2),
 ("l9", "So that's how Haaland keeps up with Europe's elite... on about as many touches as a goalkeeper. Full breakdown on YouTube.", None, 1.05),
]
if __name__ == "__main__":
    os.makedirs(OUT + "/lines", exist_ok=True)
    json.dump([[L[0], L[1]] for L in LINES], open(OUT + "/vo_lines.json", "w"), indent=0)
    for k, text, spoken, speed in LINES:
        if ONLY and k not in ONLY: continue
        f = f"{OUT}/lines/{k}.json"
        if os.path.exists(f): continue
        body = json.dumps({"text": spoken or text, "model_id": "eleven_multilingual_v2",
            "voice_settings": {"stability": 0.4, "similarity_boost": 0.8, "style": 0.3, "use_speaker_boost": True, "speed": speed}}).encode()
        rq = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_192", data=body,
                                    headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "Content-Type": "application/json"})
        d = json.loads(urllib.request.urlopen(rq, timeout=180).read())
        open(f"{OUT}/lines/{k}.mp3", "wb").write(base64.b64decode(d["audio_base64"]))
        json.dump({"spoken": spoken or text, "alignment": d.get("alignment") or d.get("normalized_alignment")}, open(f, "w"))
        print("done", k, flush=True)
