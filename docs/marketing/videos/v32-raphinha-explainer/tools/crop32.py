"""Cut the first words off a made voice line, keeping its alignment in step (v4: drop the spoken "Reason one." / "Reason two.").
python3 crop32.py <lines dir> <src key> <new key> <first kept word>  -> <new key>.mp3 + .json"""
import json, subprocess, sys
D, src, new, word = sys.argv[1:5]
j = json.load(open(f"{D}/{src}.json")); al = j["alignment"]; ch = al["characters"]; full = "".join(ch)
i = full.index(word); t0 = max(0.0, al["character_start_times_seconds"][i] - 0.04)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t0:.3f}", "-i", f"{D}/{src}.mp3", "-af", "afade=t=in:d=0.015", "-c:a", "libmp3lame", "-b:a", "192k", f"{D}/{new}.mp3"], check=True)
na = {"characters": ch[i:], "character_start_times_seconds": [t - t0 for t in al["character_start_times_seconds"][i:]],
      "character_end_times_seconds": [t - t0 for t in al["character_end_times_seconds"][i:]]}
json.dump({"spoken": full[i:], "alignment": na}, open(f"{D}/{new}.json", "w")); print(new, "from", round(t0, 3), "s:", full[i:])
