"""v55: drop Harry's voice take into the video, one command (run by Claude, not Harry).
  python3 drop_in.py <take file> [--procs 2]
1. split_take.py: cleans the take, cuts it into one file per line (.recordings/v55-slip2/harry/), last good reading wins
2. timings55.py: re-times every scene and caption to his reading
3. build55.py --picture: re-renders the picture (about 25 min on 1 process, 8-10 min on 4)
4. mix55.py --mux: music bed under his voice, -14 LUFS -> knowitball-v55-slip2-long-harry.mp4
5. prints the new YouTube chapters for upload.md
The guide-voice cut (knowitball-v55-slip2-long-v2.mp4) is never touched, so it stays the fallback.
Lines the matcher can't find: it stops and names them. Re-record just those, or (last resort) copy the guide line
from .recordings/v55-slip2/voice/lines/ into harry/lines/ and run again (say so to Harry: his rule is his voice only)."""
import os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); REC = os.path.abspath(HERE + "/../../../../../.recordings/v55-slip2")
def run(*a): print("$", " ".join(a), flush=True); subprocess.run(list(a), check=True, cwd=HERE)
take = sys.argv[1]; procs = sys.argv[sys.argv.index("--procs") + 1] if "--procs" in sys.argv else "1"
run("python3", "split_take.py", take, REC + "/harry")
run("python3", "timings55.py", REC + "/harry")
run("python3", "build55.py", "--cuts")
run("python3", "build55.py", "--picture", "--procs", procs)
run("python3", "mix55.py", "--mux", "--name", "knowitball-v55-slip2-long-harry.mp4")
run("python3", "chapters55.py")
