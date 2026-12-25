"""v55: drop Harry's voice take into the long film or the short, one command each (run by Claude, not Harry).
  python3 drop_in.py <long take> [--procs 2]               # the 38 lines of ../script.md   -> knowitball-v55-slip2-long-harry.mp4
  python3 drop_in.py <short take> --short [--procs 2]      # the 9 lines of ../short-v2.md  -> knowitball-v55-slip2-short-harry.mp4
  ... <small file> --pickup                                # only the lines he read again: they replace the old ones, everything else stays
  ... <any reading> --test                                 # proves the chain in its own folders, touches nothing of Harry's. Long: a small copy
                                                           # (640 wide, 2 pictures a second). Short: everything up to the render, and three stills
Everything is written to .recordings/v55-slip2/harry_run/ (long) or short_harry/ (short), so no earlier cut is ever touched, and a second render
gets a new name (-2, -3).
1. split_take.py: cleans the take, cuts it into one file per line, the last good reading of a line wins
2. fit55.py: times every scene and caption to his reading, and makes a pause a little longer where a shot would be too short to read
3. mix55.py: music bed and sound effects under his voice, -14 LUFS. The effects are read off the picture, so they move with him
4. the picture with that mix, in one pass (long about 260 MB, short about 40 MB)
5. long only: prints the new YouTube chapters for upload.md
The guide-voice cuts (knowitball-v55-slip2-long-v6.1.mp4, short-v2.mp4) stay the fallback.
A line it can't find: it stops and names it, the rest is saved. He reads just that line again; run the same command on that file with --pickup."""
import os, shutil, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); REC = os.path.abspath(HERE + "/../../../../../.recordings/v55-slip2"); A = sys.argv
TEST, SHORT, PICK = "--test" in A, "--short" in A, "--pickup" in A; take = os.path.abspath(A[1]); t = "_test" if TEST else ""
V = REC + ("/short_harry" if SHORT else "/harry") + t; RUNH = V if SHORT else REC + "/harry" + t + "_run"
procs = A[A.index("--procs") + 1] if "--procs" in A else "1"; need = 0.15 if TEST or SHORT else 0.5
if not os.path.exists(take): raise SystemExit("no file at " + take)
if shutil.disk_usage(REC).free < need * 1e9: raise SystemExit(f"under {need} GB free: clear space first (the long film itself is about 0.26 GB)")
out = n = 0
while not out or os.path.exists(out): n += 1; out = f"{REC}/knowitball-v55-slip2-{'short' if SHORT else 'long'}-harry{'-TEST' if TEST else ''}{'' if n == 1 else '-' + str(n)}.mp4"
os.makedirs(RUNH, exist_ok=True); ENV = dict(os.environ, V55_RUN=RUNH, V55_SHORT_RUN=RUNH)       # timings, voice and mix go here, never into REC itself
def run(*a, at=HERE): print("$", " ".join(a), flush=True); subprocess.run(list(a), check=True, cwd=at, env=ENV)
fl = ["--short"] if SHORT else []
run("python3", "split_take.py", take, V, *fl, *(["--pickup"] if PICK else []))
run("python3", "fit55.py", V, *fl)
if SHORT:
    S = HERE + "/../short"; run("python3", "short55.py", "--list", at=S); run("python3", "short55.py", "--mix", at=S)
    if TEST: run("python3", "short55.py", "--still", "0.5", "12", "30", at=S); print("SHORT TEST: ready to render, stills in", RUNH + "/stills"); sys.exit()
    run("python3", "short55.py", "--final", out, "--procs", procs, at=S)
else:
    run("python3", "build55.py", "--cuts"); run("python3", "mix55.py")
    run("python3", "build55.py", "--final", RUNH + "/mix.wav", out, "--procs", procs, *(["--every", "15", "--width", "640"] if TEST else [])); run("python3", "chapters55.py")
print("FILM:", out)
