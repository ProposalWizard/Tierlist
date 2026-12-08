"""v32 Raphinha explainer: AI voice line by line with word timings (ElevenLabs, Axell, eleven_multilingual_v2). Key from env, never printed.
python3 vo32.py <outroot> [only_key ...]  -> <outroot>/lines/<key>.mp3 + <key>.json (alignment). Existing lines are kept;
delete <key>.json to remake one (e.g. the reveal line on posting morning).
RESPELL=1 sends "Rafeenya" for Raphinha (use only if the voice misreads the name)."""
import base64, json, os, sys, urllib.request
OUT = sys.argv[1]; ONLY = sys.argv[2:]
VOICE = "2mltbVQP21Fq8XgIfRQJ"     # Axell
R = "Rafeenya" if os.environ.get("RESPELL") == "1" else "Raphinha"
# key, caption text, spoken text (None = same), speed
LINES = [
 ("hA", "Not long ago, Raphinha scored ten goals a season. So how is he now beating Mbappé?",
        f"Not long ago, {R} scored ten goals a season. So how is he now beating Mbappé?", 1.2),
 ("hB", "This is how Raphinha became Europe's top scorer, explained in 43 seconds.",
        f"This is how {R} became Europe's top scorer, explained in forty-three seconds.", 1.2),
 ("setup", "To start with, he went from ten goals a season, to thirty-four.", None, 1.2),
 ("r1a", "Reason one. Hansi Flick moved him inside. He starts wide, then drifts into the middle.", None, 1.2),
 ("r1b", "Why? Now the defender has to pick: follow him, or leave Lamine Yamal free.",
        "Why? Now the defender has to pick: follow him, or leave Lameen Yamal free.", 1.2),
 ("r1c", "Either way, someone is open.", None, 1.2),
 ("r2a", "Reason two. He starts the attack himself, with his press. Then he finishes it.", None, 1.2),
 ("r2b", "And he shoots a lot. Over three shots a game.", None, 1.2),
 ("ex", "Against Bayern, he pressed from the left, then scored three. Four, one.",
        "Against Bayern, he pressed from the left, then scored three. Four-one.", 1.2),
 ("turn", "And one of the best players in the world is chasing him.", None, 1.2),
 ("reveal", "Kylian Mbappé. In La Liga, Raphinha has twenty-one goals. Mbappé has fourteen.",
        f"Kylian Mbappé. In La Liga, {R} has twenty-one goals. Mbappé has fourteen.", 1.2),
 ("l9", "So what do you think? Can he beat Mbappé to the Golden Boot?",
        "So what do you think... can he beat Mbappé to the Golden Boot?", 0.95),
 # v2 (Harry's notes, 8 Dec 2026): the No. 9 move, the Pichichi race, the end that answers the hook
 ("r1a2", "Reason one. Hansi Flick took him off the left wing, and made him a number nine.", None, 1.2),
 ("race", "And he's taking La Liga by storm, with one of the best players in the world chasing him for the Pichichi.",
        "And he's taking La Liga by storm, with one of the best players in the world chasing him for the Pichichee.", 1.2),
 ("nums", "Kylian Mbappé. Raphinha has 21 league goals. Mbappé has 14.",
        f"Kylian Mbappé. {R} has twenty-one league goals. Mbappé has fourteen.", 1.2),
 ("end2", "Barça found him the right position. Now, can Mbappé catch him?",
        "Barça found him the right position. Now... can Mbappé catch him?", 0.95),
 # v3 (Harry: "the voice sounds weird on the Mbappé reveal"): three calmer takes of the nums line, speed 1.0+, stability 0.5-0.6
 ("nums3a", "Kylian Mbappé. Raphinha has 21 league goals. Mbappé has 14.",
        f"Kylian Mbappé. {R} has twenty-one league goals. Mbappé has fourteen.", 1.0, 0.5),
 ("nums3b", "It's Kylian Mbappé. Raphinha has 21 league goals. Mbappé has 14.",
        f"It's Kylian Mbappé. {R} has twenty-one league goals. Mbappé has fourteen.", 1.0, 0.5),
 ("nums3c", "It's Kylian Mbappé. Raphinha has 21 league goals. Mbappé has 14.",
        f"It's Kylian Mbappé. {R} has twenty-one league goals. Mbappé has fourteen.", 1.08, 0.6),
 # v4 (Harry: the hook answers "Europe's leading goalscorer", not "beating Mbappé"): two wordings, same voice and settings as hA
 ("hA4a", "Not long ago, Raphinha scored ten goals a season. So how is he now Europe's leading goalscorer?",
        f"Not long ago, {R} scored ten goals a season. So how is he now Europe's leading goalscorer?", 1.2),
 ("hA4b", "Not long ago, Raphinha scored ten goals a season. So how is he now the leading goalscorer in Europe?",
        f"Not long ago, {R} scored ten goals a season. So how is he now the leading goalscorer in Europe?", 1.2),
]
os.makedirs(OUT + "/lines", exist_ok=True)
json.dump([[k, L[1]] for L in LINES for k in [L[0]] if not os.environ.get("KEYS") or k in os.environ["KEYS"].split(",")], open(OUT + "/vo_lines.json", "w"), indent=0)
for k, text, spoken, speed, *rest in LINES:
    stab = rest[0] if rest else 0.4
    if ONLY and k not in ONLY: continue
    f = f"{OUT}/lines/{k}.json"
    if os.path.exists(f): continue
    body = json.dumps({"text": spoken or text, "model_id": "eleven_multilingual_v2",
        "voice_settings": {"stability": stab, "similarity_boost": 0.8, "style": 0.3, "use_speaker_boost": True, "speed": speed}}).encode()
    rq = urllib.request.Request(f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_192", data=body,
                                headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "Content-Type": "application/json"})
    d = json.loads(urllib.request.urlopen(rq, timeout=180).read())
    open(f"{OUT}/lines/{k}.mp3", "wb").write(base64.b64decode(d["audio_base64"]))
    json.dump({"spoken": spoken or text, "alignment": d.get("alignment") or d.get("normalized_alignment")}, open(f, "w"))
    print("done", k, flush=True)
