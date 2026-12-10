# Voiceover: ElevenLabs TTS with character timestamps -> vo.mp3 + words.json
import json, os, base64, sys, urllib.request
W = '/home/user/Tierlist/.recordings/v47-offside-line/'
VOICE = sys.argv[1] if len(sys.argv) > 1 else 'RQirksf9cwYYdznttqcq'  # Rowan - Calming British Storyteller
LINES = [
 "We live on a line.",
 "Our whole world is one white stripe across the grass.",
 "Step past it, and a flag goes up. And you're gone.",
 "So nobody steps past.",
 "Bakers live on the line. Doctors live on the line. We sleep standing up, shoulder to shoulder.",
 "When the line moves up, we all move up. When it drops back, we all drop back.",
 "A wedding takes one step up. Vows, rings, back in line.",
 "My whole life, I had one question. What moves the line?",
 "So one night, I walked along it. Past the market. Past the farms. All the way to the end.",
 "And at the end of the line, there was one man.",
 "When he steps up, the line steps up. When he drops, the line drops.",
 "The line was never a rule. The line was him. The last man before the keeper.",
 "Our whole world follows one tired man.",
 "I asked him why he never stops.",
 "He said, \"If I stop, you're all onside. And then everyone gets through.\"",
 "So every night now, I stand next to him.",
 "And last night, for one step, he didn't move.",
 "And no flag went up.",
]
text = "\n\n".join(LINES)
body = json.dumps({"text": text, "model_id": "eleven_multilingual_v2",
  "voice_settings": {"stability": 0.55, "similarity_boost": 0.8, "style": 0.15, "use_speaker_boost": True}}).encode()
req = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_192",
  data=body, headers={"xi-api-key": os.environ['ELEVENLABS_API_KEY'], "Content-Type": "application/json"})
d = json.load(urllib.request.urlopen(req, timeout=300))
open(W + 'vo.mp3', 'wb').write(base64.b64decode(d['audio_base64']))
al = d['alignment']
chars, st, en = al['characters'], al['character_start_times_seconds'], al['character_end_times_seconds']
# words with times, plus which line they belong to
words = []; cur = None; line = 0; nl = 0
for c, s, e in zip(chars, st, en):
    if c == '\n':
        nl += 1
        if nl % 2 == 0: line += 1
        cur = None; continue
    if c == ' ':
        cur = None; continue
    if cur is None:
        cur = {"w": "", "s": s, "e": e, "line": line}; words.append(cur)
    cur["w"] += c; cur["e"] = e
json.dump({"text": text, "lines": LINES, "words": words}, open(W + 'words.json', 'w'), indent=0)
print(len(words), 'words, end', words[-1]['e'])
