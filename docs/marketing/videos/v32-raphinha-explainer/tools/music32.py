"""v32 detective music bed per version: an ElevenLabs composition plan whose sections follow the chapters of build.py.
python3 music32.py plan          -> planA.json / planB.json (sections timed from the build)
python3 music32.py make A B      -> bedraw_<V>.mp3 via the music API (2 requests at a time at most), then bed_<V>.wav (48 kHz stereo, exactly 43.0 s)
Key from env ELEVENLABS_API_KEY, never printed."""
import json, os, sys, subprocess, urllib.request, importlib
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); BUILD = "/home/user/Tierlist/docs/marketing/videos/v32-raphinha-explainer"
GLOBAL = ["curious sneaky detective underscore", "pizzicato strings", "soft marimba", "brushed drums", "minor key", "134 bpm",
          "instrumental", "playful but mysterious", "football documentary feel"]
NEG = ["vocals", "fade-out", "silence gaps", "cheesy", "happy major-key"]
STY = {
 "hook": ["sparse sneaky opening: solo pizzicato strings tiptoeing the main detective motif", "marimba answers", "no drums yet", "quiet, asking a question"],
 "setup": ["soft brushed kick and shaker join", "pizzicato motif repeats with a light marimba counter-melody", "three short rising steps, like a counter going up", "building interest"],
 "reason1": ["full brushed drum groove", "running pizzicato eighth notes", "bass walks up", "a clever, cunning feel, like a tactic falling into place", "small accent at the end like a goal"],
 "reason2": ["driving and energetic: busy hi-hats and a punchy kick", "staccato strings chasing, like pressing", "marimba melody climbs step by step", "tension building"],
 "example": ["the groove peaks: three bright accent hits in quick succession", "confident and bold", "full drums"],
 "turn": ["strip right back to one ticking pizzicato note and a low held string", "suspense, something is about to be revealed"],
 "reveal": ["big reveal: full ensemble hit on the first downbeat", "bold, triumphant detective theme", "full drums, strings and marimba together", "a cheeky, comic swagger in the second half"],
 "outro": ["drop back down to the sparse sneaky opening motif", "solo pizzicato and marimba", "ends mid-phrase so it loops back to the start"],
}
def plan(V):
    os.environ["V32"] = V; sys.path.insert(0, BUILD)
    import build as b; importlib.reload(b)
    cuts = [("hook", 0.0), ("setup", b.SS["setup"]), ("reason1", b.SS["r1a"]), ("reason2", b.SS["r2a"]), ("example", b.SS["ex"]),
            ("turn", b.SS["turn"] - 0.32), ("reveal", b.START["reveal"]), ("outro", b.SS["l9"])]
    ms = [int(round(c[1] * 1000)) for c in cuts] + [43000]
    secs = [dict(section_name=n, positive_local_styles=STY[n], negative_local_styles=["vocals"], duration_ms=ms[i + 1] - ms[i], lines=[])
            for i, (n, _) in enumerate(cuts)]
    p = dict(positive_global_styles=GLOBAL, negative_global_styles=NEG, sections=secs)
    json.dump(p, open(f"{HERE}/plan{V}.json", "w"), indent=1); print(V, [(s["section_name"], s["duration_ms"]) for s in secs]); return p
def make(V):
    p = json.load(open(f"{HERE}/plan{V}.json"))
    body = json.dumps({"composition_plan": p, "model_id": "music_v1"}).encode()
    rq = urllib.request.Request("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192", data=body,
                                headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "Content-Type": "application/json"})
    open(f"{HERE}/bedraw_{V}.mp3", "wb").write(urllib.request.urlopen(rq, timeout=600).read())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{HERE}/bedraw_{V}.mp3", "-af", "apad=whole_dur=43", "-t", "43", "-ac", "2", "-ar", "48000",
                    "-c:a", "pcm_f32le", f"{HERE}/bed_{V}.wav"], check=True)
    print("made", V, flush=True)
if __name__ == "__main__":
    if sys.argv[1] == "plan":
        for V in "AB": plan(V)
    else:
        with ThreadPoolExecutor(2) as ex: list(ex.map(make, sys.argv[2:]))
