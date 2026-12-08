"""v32 v4: three calmer, slower music beds (Harry: "the music is a bit too upbeat and fast, give me some options").
python3 music4.py 1 2 3  -> .recordings/v32/v4music/bed{n}.wav (48 kHz stereo, exactly 43.0 s) via the ElevenLabs music API.
Key from env ELEVENLABS_API_KEY, never printed."""
import json, os, sys, subprocess, urllib.request
from concurrent.futures import ThreadPoolExecutor
OUT = "/home/user/Tierlist/.recordings/v32/v4music/"
NEG = ["vocals", "fade-out", "silence gaps", "EDM", "cheesy", "trap hi-hats", "lullaby", "hype trap beat"]
BEDS = {
 1: (["calm football documentary underscore", "88 bpm", "soft felt piano", "warm sustained strings", "gentle steady pulse", "very light brushed percussion",
      "thoughtful, curious", "minor key", "instrumental", "explainer video feel"],
     [("intro", 4000, ["solo felt piano motif, sparse", "no drums"]), ("story", 23000, ["piano ostinato with soft strings under it", "a light brushed kick on beats 1 and 3", "steady, unhurried"]),
      ("lift", 10000, ["strings swell a little, a warmer chord", "same steady pulse, no extra drums"]), ("outro", 6000, ["back to the solo piano motif", "ends mid-phrase so it loops"])]),
 2: (["minimal electronic underscore", "90 bpm", "low warm synth bass pulse in eighth notes", "soft analogue pads", "a quiet rim click on the backbeat",
      "focused, analytical", "minor key", "instrumental", "football analysis video feel"],
     [("intro", 4000, ["low synth pulse alone, a soft pad enters"]), ("story", 23000, ["pulse continues, a simple two-note arpeggio on top", "quiet rim click on 2 and 4"]),
      ("lift", 10000, ["pad opens up, slightly brighter", "pulse unchanged"]), ("outro", 6000, ["strip back to the low pulse", "ends mid-phrase so it loops"])]),
 3: (["warm cinematic underscore", "84 bpm", "low cello and string ensemble", "soft timpani swells, no drum kit", "gentle celesta accents",
      "hopeful but restrained", "instrumental", "documentary feel"],
     [("intro", 4000, ["low cello note, celesta plays a short motif"]), ("story", 23000, ["strings move in slow steady quarter notes", "soft low timpani on bar starts"]),
      ("lift", 10000, ["fuller string chord, a gentle rise", "one soft timpani swell"]), ("outro", 6000, ["thin back to cello and celesta", "ends mid-phrase so it loops"])]),
# Harry, 8 Dec (round 2): "don't necessarily want calmer music, want curious building music". 4-6 = intrigue that builds in layers.
 # Timeline of v3-A: the 34 lands at 6.1 s, the Mbappe reveal at 31.2 s, the final question from 38.4 s.
 4: (["curious building football documentary underscore", "106 bpm", "pizzicato strings and piano playing a mysterious questioning motif", "a hint of tension",
      "builds in layers the whole way", "steady even volume, no fades, no gaps", "minor key", "instrumental", "explainer video feel"],
     [("question", 5500, ["pizzicato strings and piano state the questioning motif", "sparse, intriguing"]),
      ("first lift", 3500, ["a low string swell and a soft kick enter, the motif rises"]),
      ("build", 22000, ["layers keep adding: staccato string ostinato, a steady kick pulse, piano answers the pizzicato", "energy rising bar by bar"]),
      ("reveal", 7000, ["full strings and piano lift together, the biggest moment, driving pulse"]),
      ("question again", 5000, ["drops back to pizzicato and piano on the questioning motif, unresolved", "no ending, keeps going"])]),
 5: (["curious building football documentary underscore", "108 bpm", "marimba and mallets playing a mysterious questioning motif", "a low synth bass pulse in eighth notes",
      "a hint of tension", "builds in layers the whole way", "steady even volume, no fades, no gaps", "minor key", "instrumental", "explainer video feel"],
     [("question", 5500, ["marimba motif over the low synth pulse", "sparse, intriguing"]),
      ("first lift", 3500, ["a soft kick and a rising synth pad enter"]),
      ("build", 22000, ["more mallet layers interlock, light shaker, the pulse gets stronger", "energy rising bar by bar"]),
      ("reveal", 7000, ["full lift: bright mallets, wide pad, driving kick, the biggest moment"]),
      ("question again", 5000, ["strip back to the marimba motif and the low pulse, unresolved", "no ending, keeps going"])]),
 6: (["curious building cinematic football documentary underscore", "104 bpm", "cinematic strings", "ticking clock-like percussion", "a mysterious questioning motif on low strings and celesta",
      "a hint of tension", "builds in layers the whole way", "steady even volume, no fades, no gaps", "minor key", "instrumental", "explainer video feel"],
     [("question", 5500, ["ticking percussion and the questioning motif on celesta over a low string drone", "sparse, intriguing"]),
      ("first lift", 3500, ["strings swell up and a low drum hit marks the moment"]),
      ("build", 22000, ["string ostinato, ticking percussion and toms add layer by layer", "energy rising bar by bar"]),
      ("reveal", 7000, ["full cinematic strings and drums lift, the biggest moment"]),
      ("question again", 5000, ["back to the tick and the questioning motif, unresolved", "no ending, keeps going"])]),
}
def make(n):
    g, secs = BEDS[n]
    p = dict(positive_global_styles=g, negative_global_styles=NEG,
             sections=[dict(section_name=a, positive_local_styles=c, negative_local_styles=["vocals"], duration_ms=b, lines=[]) for a, b, c in secs])
    body = json.dumps({"composition_plan": p, "model_id": "music_v1"}).encode()
    rq = urllib.request.Request("https://api.elevenlabs.io/v1/music?output_format=mp3_44100_192", data=body,
                                headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "Content-Type": "application/json"})
    open(f"{OUT}bedraw{n}.mp3", "wb").write(urllib.request.urlopen(rq, timeout=600).read())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f"{OUT}bedraw{n}.mp3", "-af", "apad=whole_dur=43", "-t", "43", "-ac", "2", "-ar", "48000",
                    "-c:a", "pcm_f32le", f"{OUT}bed{n}.wav"], check=True)
    print("made", n, flush=True)
if __name__ == "__main__":
    with ThreadPoolExecutor(2) as ex: list(ex.map(make, [int(a) for a in sys.argv[1:]]))

def loopify(n):
    """The model fades its own ending out. Replace the last 3.5 s with its intro (0.5-4.0 s), crossfaded in over 1 s,
    so the bed ends on the intro's section line and the loop jumps back to 0 s on a phrase boundary."""
    import numpy as np, soundfile as sf
    y, sr = sf.read(f"{OUT}bed{n}.wav", dtype="float32"); N = len(y); a = int(39.5 * sr); x = int(1.0 * sr)
    src = y[int(0.5 * sr): int(0.5 * sr) + (N - a)].copy(); r = np.linspace(0, 1, x)[:, None]
    out = y.copy(); out[a:a + x] = y[a:a + x] * (1 - r) + src[:x] * r; out[a + x:] = src[x:]
    sf.write(f"{OUT}bed{n}_loop.wav", out, sr, subtype="FLOAT"); print("loop", n)
