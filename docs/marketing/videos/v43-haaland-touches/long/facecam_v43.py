"""Harry's camera picture for the CAM lines (used by build.py --cam). Reads take/lines_src.json from split_take.py.
Cam.frame(key, t) = the camera at (that line's start in the take + t), 16:9, 1920x1080, with v31's gentle grade.
One ffmpeg seek per frame (CAM lines are ~20 s in all, so this is fine). Nothing is cached to disk."""
import json, os, subprocess, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "../../v31-cunha-slip/long"))
import facecam as V31                                            # v31: probe(), crop_filter(), GRADE (read-only)
W, H = 1920, 1080

class Cam:
    def __init__(s, path, src_json):
        s.path = path; s.src = json.load(open(src_json))["lines"]; info = V31.probe(path)
        s.vf = V31.crop_filter(info["w"], info["h"]) + "," + V31.GRADE; s.dur = info["dur"]
    def frame(s, key, t):
        r = s.src.get(key)
        if r is None: return Image.new("RGBA", (W, H), (30, 32, 38, 255))
        at = min(max(0.0, r["src_start"] + t), s.dur - 0.05)
        raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{at:.3f}", "-i", s.path, "-frames:v", "1", "-vf", s.vf,
                              "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
        return Image.fromarray(np.frombuffer(raw, np.uint8).reshape(H, W, 3)).convert("RGBA")
