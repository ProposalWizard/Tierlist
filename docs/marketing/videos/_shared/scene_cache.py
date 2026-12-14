"""Per-scene render cache (RUL-KIB-015: never re-render a video from scratch).

A build hands in its scenes as (name, first frame, end frame, key). A scene whose mp4 for that key is already on disk is
reused; only changed scenes render. A full redraw needs from_scratch=True (the build's --from-scratch flag, and Harry's yes).

    from scene_cache import scene_key, common_key, render_scenes
    common = common_key(open(__file__).read(), [inspect.getsource(s["fn"]) for s in SC], extra=[...])
    jobs = [(name, f0, f1, scene_key(common, src_of_scene_and_neighbours, timing_json)) ...]
    parts = render_scenes(jobs, frame_fn, out_dir, fps=30, size=(1920, 1080), procs=4, from_scratch="--from-scratch" in sys.argv)
"""
import hashlib, os, subprocess, time
from multiprocessing import Pool

def _h(*parts):
    m = hashlib.md5()
    for p in parts: m.update(p if isinstance(p, bytes) else str(p).encode())
    return m.hexdigest()[:12]
def common_key(file_text, scene_sources, extra=()):
    """What every scene shares: the build file with each scene's own code taken out (helpers, overlays, look), plus extras."""
    t = file_text
    for s in scene_sources: t = t.replace(s, "")
    return _h(t, *extra)
def scene_key(*parts): return _h(*parts)

_FN = [None]; _CFG = {}
def _render(job):
    name, f0, f1, out = job; fps = _CFG["fps"]; w, h = _CFG["size"]; tmp = out + ".part.mp4"
    p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-r", str(fps), "-i", "-",
                          "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", tmp], stdin=subprocess.PIPE)
    for fi in range(f0, f1): p.stdin.write(_FN[0](fi / fps).tobytes())
    p.stdin.close(); p.wait(); os.replace(tmp, out); return out
def render_scenes(jobs, frame_fn, out_dir, fps=30, size=(1920, 1080), procs=4, from_scratch=False, sec_per_frame=None):
    """jobs: [(name, f0, f1, key)]. Returns the mp4 paths in order (concat them). Deletes cached scenes no longer used."""
    os.makedirs(out_dir, exist_ok=True); paths, todo = [], []
    for name, f0, f1, key in jobs:
        out = f"{out_dir}/{f0:06d}_{name}_{key}.mp4"; paths.append(out)
        if f1 <= f0: continue
        if from_scratch or not os.path.exists(out): todo.append((name, f0, f1, out))
    nf = sum(j[2] - j[1] for j in todo); spf = sec_per_frame or 0.22
    print(f"re-rendering {len(todo)} of {len(jobs)} scenes, {nf} frames (~{nf * spf / procs / 60:.1f} min on {procs} cores)"
          + (" [FROM SCRATCH]" if from_scratch else ""), flush=True)
    for j in todo: print("   ", j[0], f"{(j[2] - j[1]) / fps:.1f} s", flush=True)
    if todo:
        _FN[0] = frame_fn; _CFG.update(fps=fps, size=size); t0 = time.time()
        todo.sort(key=lambda j: -(j[2] - j[1]))
        with Pool(procs) as pool:
            for o in pool.imap_unordered(_render, todo): print("  done", os.path.basename(o), flush=True)
        print(f"rendered in {(time.time() - t0) / 60:.1f} min", flush=True)
    keep = set(paths)
    for f in os.listdir(out_dir):
        if f.endswith(".mp4") and f"{out_dir}/{f}" not in keep: os.remove(f"{out_dir}/{f}")
    return [p for p, (n, f0, f1, k) in zip(paths, jobs) if f1 > f0]
