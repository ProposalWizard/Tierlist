#!/usr/bin/env python3
"""Put re-rendered segments into a finished cut, in place, without a full rebuild.

    python3 recut.py <final dir> [--kinds card,result,...] [--out name.mp4]

Reads <final>/cues.json (where every segment starts and how long it is), takes
every segment file in <final>/segs/ (or only the kinds given) and lays each one
over <final>/practice-full.mp4 at its own time. The sound is copied as it is:
the segments keep their length, so the music and the cues still line up.
Writes <final>/practice-full.recut.mp4 (or --out); the caller swaps it in.
Why (18 Dec 2026): the flat cards got a constant drift; re-rendering 280 s of
them is 15 minutes, re-rendering the whole 2D cut is about 2.5 hours.
"""
import json, os, subprocess, sys

args = sys.argv[1:]
FO = args[0]
kinds = args[args.index("--kinds") + 1].split(",") if "--kinds" in args else None
out = os.path.join(FO, args[args.index("--out") + 1] if "--out" in args else "practice-full.recut.mp4")
base = os.path.join(FO, "practice-full.mp4")
cues = json.load(open(os.path.join(FO, "cues.json")))
segs = [c for c in cues if (kinds is None or c["kind"] in kinds) and os.path.exists(os.path.join(FO, "segs", c["seg"] + ".mp4"))]
if not segs:
    sys.exit("no segments to put in")
ins = ["-i", base]
fc, last = [], "0:v"
for i, c in enumerate(segs, 1):
    ins += ["-i", os.path.join(FO, "segs", c["seg"] + ".mp4")]
    t0, t1 = c["t"], c["t"] + c["dur"]
    fc.append(f"[{i}:v]setpts=PTS-STARTPTS+{t0:.4f}/TB,scale=1280:720,setsar=1[s{i}]")
    fc.append(f"[{last}][s{i}]overlay=0:0:eof_action=pass:enable='between(t,{t0:.4f},{t1 - 0.001:.4f})'[v{i}]")
    last = f"v{i}"
cmd = ["nice", "-n", "10", "ffmpeg", "-y", "-loglevel", "error", *ins, "-filter_complex", ";".join(fc),
       "-map", f"[{last}]", "-map", "0:a", "-c:a", "copy", "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
       "-pix_fmt", "yuv420p", "-r", "30", "-threads", "2", out]
print(f"recut: {len(segs)} segments into {base}")
subprocess.run(cmd, check=True)
print("wrote", out)
