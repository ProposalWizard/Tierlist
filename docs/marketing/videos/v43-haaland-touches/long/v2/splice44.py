"""v4.4 splice render (Harry: revisions in minutes): render ONLY the new spans (L01+L09 map, L29 side by side) and copy every
other frame from v4.3's picture (v4/picture_v43.mp4) shifted by the cut. Needs make44.py's timings.json first.
  python3 splice44.py [--only-intro]"""
import json, os, subprocess, sys
from multiprocessing import Pool
sys.argv = [sys.argv[0]] + [a for a in sys.argv[1:]]
import build4 as B
R2 = B.R2; FPS = B.FPS; TJ = B.TJ; D = TJ["beat_shift"]; NF = B.NF; OLD = R2 + "/picture_v43.mp4"; SCR = B.SCR; os.makedirs(SCR, exist_ok=True)
t0 = {s["key"]: s["t0"] for s in B.SCN}; f = lambda t: int(round(t * FPS)); SHIFT = f(-D)
NEW = [(0, f(t0["L10"])), (f(t0["L29"]), f(t0["L30"]))]
def parts(a, b, k=2): s = (b - a) // k; return [(a + i * s, b if i == k - 1 else a + (i + 1) * s) for i in range(k)]
def main():
    only_intro = "--only-intro" in sys.argv
    sel = [n for n in NEW if not [a for a in sys.argv if a.startswith("--span=")] or f"--span={n[0]}" in sys.argv]   # --span=<first frame>: re-render one span only
    jobs = [(a, b, f"{SCR}/n{a:05d}.mp4") for (A, Bb) in (NEW[:1] if only_intro else sel) for a, b in parts(A, Bb)]
    with Pool(4) as p: p.map(B.render_chunk, jobs)
    if only_intro: return jobs
    if len(sel) < len(NEW):                                             # lay the re-rendered span over the current picture.mp4
        (A, Bb), = sel; seg = f"{SCR}/span.mp4"; open(SCR + "/l.txt", "w").write("".join(f"file '{j[2]}'\n" for j in jobs))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", SCR + "/l.txt", "-c", "copy", seg], check=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", R2 + "/picture.mp4", "-itsoffset", f"{A / FPS:.4f}", "-i", seg, "-filter_complex",
                        f"[0:v][1:v]overlay=eof_action=pass:enable='between(n,{A},{Bb - 1})'", "-c:v", "libx264", "-preset", "veryfast", "-crf", "19",
                        "-pix_fmt", "yuv420p", R2 + "/picture_p.mp4"], check=True)
        os.replace(R2 + "/picture_p.mp4", R2 + "/picture.mp4"); [os.remove(j[2]) for j in jobs]; os.remove(seg); print("span", A, Bb, "re-rendered"); return
    segs = []; cur = 0
    for (A, Bb) in NEW + [(NF, NF)]:
        if A > cur:                                                     # a copied span from v4.3
            out = f"{SCR}/c{cur:05d}.mp4"; segs.append(out)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", OLD, "-vf", f"trim=start_frame={cur + SHIFT}:end_frame={A + SHIFT},setpts=PTS-STARTPTS",
                            "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", "-r", str(FPS), out], check=True)
        segs += [j[2] for j in jobs if A <= j[0] < Bb]; cur = Bb
    open(SCR + "/list.txt", "w").write("".join(f"file '{s}'\n" for s in segs))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", SCR + "/list.txt", "-c", "copy", R2 + "/picture.mp4"], check=True)
    for s in segs: os.remove(s)
    n = subprocess.run(["ffprobe", "-v", "error", "-count_packets", "-select_streams", "v", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", R2 + "/picture.mp4"], capture_output=True, text=True).stdout.strip()
    print("picture.mp4", n, "frames, want", NF, "| new spans", NEW, "| shift", SHIFT)
if __name__ == "__main__": main()
