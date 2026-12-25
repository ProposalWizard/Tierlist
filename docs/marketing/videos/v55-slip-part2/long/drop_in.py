"""v55: drop Harry's voice take into the long film or the short, one command each (run by Claude, not Harry).
  python3 drop_in.py <long take> [--procs 2]               # the 38 lines of ../script.md   -> knowitball-v55-slip2-long-harry.mp4
  python3 drop_in.py <short take> --short [--procs 2]      # the short's 10 lines (../short-v2.md) -> both files of the Facebook A/B test:
                                                           #   knowitball-v55-slip2-short-harry-A.mp4  (lines 1 to 9)
                                                           #   knowitball-v55-slip2-short-harry-B.mp4  (line 10 opens it, exactly 40.0 s, the stopwatch)
                                                           # A is always made first. No line 10, or a reading too long for 40 s: A only, and it says why
  ... --short --only B                                     # just that version (A or B)
  ... <small file> --pickup                                # only the lines he read again: they replace the old ones, everything else stays
  ... --drop whip          (or --drop whip,tick)           # leaves those sounds out of the mix: long, short A and short B. whip = the whoosh under each whip pan
  ... <any reading> --test                                 # proves the chain in its own folders, touches nothing of Harry's. Long: a small copy
                                                           # (640 wide, 2 pictures a second). Short: everything up to the render, and three stills
Everything is written to .recordings/v55-slip2/harry_run/ (long) or short_harry/ (short), so no earlier cut is ever touched, and a second render
gets a new name (-2, -3).
1. split_take.py: cleans the take, cuts it into one file per line, the last good reading of a line wins
2. fit55.py: times every scene and caption to his reading, and makes a pause a little longer where a shot would be too short to read
3. mix55.py: music bed and sound effects under his voice, -14 LUFS. The effects are read off the picture, so they move with him
4. the picture with that mix, in one pass (long about 260 MB, each short about 40 MB)
5. long only: prints the new YouTube chapters for upload.md
The guide-voice cuts (knowitball-v55-slip2-long-v6.1.mp4, short-v2.mp4) stay the fallback.
A line it can't find: it stops and names it, the rest is saved. He reads just that line again; run the same command on that file with --pickup."""
import os, shutil, subprocess, sys
import sfx55
HERE = os.path.dirname(os.path.abspath(__file__)); REC = os.path.abspath(HERE + "/../../../../../.recordings/v55-slip2"); A = sys.argv
TEST, SHORT, PICK = "--test" in A, "--short" in A, "--pickup" in A; take = os.path.abspath(A[1]); t = "_test" if TEST else ""
V = REC + ("/short_harry" if SHORT else "/harry") + t; RUNH = V if SHORT else REC + "/harry" + t + "_run"
procs = A[A.index("--procs") + 1] if "--procs" in A else "1"; need = 0.15 if TEST or SHORT else 0.5
no = sfx55.left_out(A); DROP = ["--drop", ",".join(no)] if no else []                             # a wrong name stops here, before any work
if not os.path.exists(take): raise SystemExit("no file at " + take)
if shutil.disk_usage(REC).free < need * 1e9: raise SystemExit(f"under {need} GB free: clear space first (the long film itself is about 0.26 GB)")
only = A[A.index("--only") + 1] if "--only" in A else "AB"; kinds = [f"short-harry-{v}" for v in only] if SHORT else ["long-harry"]; n = 1
def name(k): return f"{REC}/knowitball-v55-slip2-{k}{'-TEST' if TEST else ''}{'' if n == 1 else '-' + str(n)}.mp4"
while any(os.path.exists(name(k)) for k in kinds): n += 1                                        # never over an earlier film: -2, -3
os.makedirs(RUNH, exist_ok=True); ENV = dict(os.environ, V55_RUN=RUNH, V55_SHORT_RUN=RUNH)       # timings, voice and mix go here, never into REC itself
def run(*a, at=HERE): print("$", " ".join(a), flush=True); subprocess.run(list(a), check=True, cwd=at, env=ENV)
fl = ["--short"] if SHORT else []
run("python3", "split_take.py", take, V, *fl, *(["--pickup"] if PICK else []))
def short(ver):
    """One version of the short, from the lines already cut."""
    S = HERE + "/../short"; ENV.update(V55_SHORT_VER=ver, V55_RUN=V if ver == "A" else V + "/B"); os.makedirs(ENV["V55_RUN"], exist_ok=True)
    run("python3", "fit55.py", V, *fl); run("python3", "short55.py", "--list", at=S); run("python3", "short55.py", "--mix", *DROP, at=S)
    if TEST: run("python3", "short55.py", "--still", *(("0.5", "12", "30") if ver == "A" else ("0", "3.6", "39.9")), at=S); return "ready to render, stills in " + ENV["V55_RUN"] + "/stills"
    run("python3", "short55.py", "--final", name("short-harry-" + ver), "--procs", procs, at=S); return name("short-harry-" + ver)
if SHORT:
    done = {}
    if "A" in only: done["A"] = short("A")
    if "B" in only:
        if not os.path.exists(V + "/lines/B0.wav"): done["B"] = f"NOT MADE: line 10 (B0) is not in this take. He reads just that line, then: python3 drop_in.py <that file> --short --pickup --only B"
        else:
            try: done["B"] = short("B")
            except subprocess.CalledProcessError: done["B"] = "NOT MADE: the reason is just above. A is not touched by it"
    for v, t in done.items(): print(f"SHORT {v}: {t}")
else:
    run("python3", "fit55.py", V); run("python3", "build55.py", "--cuts"); run("python3", "mix55.py", *DROP); out = name("long-harry")
    run("python3", "build55.py", "--final", RUNH + "/mix.wav", out, "--procs", procs, *(["--every", "15", "--width", "640"] if TEST else [])); run("python3", "chapters55.py"); print("FILM:", out)
