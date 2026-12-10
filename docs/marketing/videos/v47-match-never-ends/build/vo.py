# Voiceover: ElevenLabs TTS with character timestamps -> vo.mp3 + words.json
import json, os, base64, sys, urllib.request
W = '/home/user/Tierlist/.recordings/v47-match-never-ends/'
VOICE = sys.argv[1] if len(sys.argv) > 1 else 'RQirksf9cwYYdznttqcq'  # Rowan - Calming British Storyteller
LINES = [
 "In our town, the match has never ended.",
 "My great-grandad was at kick-off.",
 "Every few minutes, the board goes up. Plus one. Plus three. Plus seven.",
 "Babies are born in the ninetieth minute.",
 "Old men die in the nine-thousandth.",
 "We sleep in shifts in the seats. We cook between corners.",
 "My school is behind the goal. We learn to count in added time.",
 "Nobody here has ever heard the final whistle.",
 "My whole life, I had one question. Who decides how long?",
 "So one night, I climbed down. Past the stands. Past the dugouts. All the way to the man with the board.",
 "He didn't decide anything. He just wrote down what the referee told him.",
 "And the referee? He was counting.",
 "Every fake injury. Every slow throw-in. Every ball kicked away.",
 "He adds every second back.",
 "The match never ends because we keep wasting it.",
 "I ran back and told everyone. Stop wasting time. They said, you first.",
 "So every day now, I give the ball straight back.",
 "Yesterday, for one whole minute, nobody wasted a second.",
 "The board went up.",
 "It said zero.",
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
