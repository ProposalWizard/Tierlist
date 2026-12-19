"""v55: drop Harry's voice take into the video, one command (run by Claude, not Harry).
  python3 drop_in.py <take file> [--procs 2]
Everything is written to .recordings/v55-slip2/harry_run/ (V55_RUN), so the v3.1, v4 and v5 cuts are never touched.
The picture is made in ONE pass straight into the final mp4 (build55.py --final), so it needs about 200 MB of disk, not 400.
1. split_take.py: cleans the take, cuts it into one file per line (.recordings/v55-slip2/harry/), last good reading wins
2. timings55.py: re-times every scene and caption to his reading
3. mix55.py: music bed under his voice, -14 LUFS (harry_run/mix.wav)
4. build55.py --final: renders the picture with that mix straight into knowitball-v55-slip2-long-harry.mp4
5. prints the new YouTube chapters for upload.md
The guide-voice cut (knowitball-v55-slip2-long-v5.mp4) is never touched, so it stays the fallback.
Lines the matcher can't find: it stops and names them. Re-record just those, or (last resort) copy the guide line
from .recordings/v55-slip2/voice/lines/ into harry/lines/ and run again (say so to Harry: his rule is his voice only)."""
import os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); REC = os.path.abspath(HERE + "/../../../../../.recordings/v55-slip2")
RUNH = REC + "/harry_run"; os.makedirs(RUNH, exist_ok=True); ENV = dict(os.environ, V55_RUN=RUNH)
def run(*a): print("$", " ".join(a), flush=True); subprocess.run(list(a), check=True, cwd=HERE, env=ENV)
take = sys.argv[1]; procs = sys.argv[sys.argv.index("--procs") + 1] if "--procs" in sys.argv else "1"
run("python3", "split_take.py", take, REC + "/harry")
run("python3", "timings55.py", REC + "/harry")              # V55_RUN: timings.json + voice.wav go to harry_run/, never REC itself
run("python3", "build55.py", "--cuts")
run("python3", "mix55.py")
run("python3", "build55.py", "--final", RUNH + "/mix.wav", REC + "/knowitball-v55-slip2-long-harry.mp4", "--procs", procs)
run("python3", "chapters55.py")
