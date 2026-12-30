"""python3 denoise.py <folder with pyoidn> <in.npz> <out.npy>: its own process, because Blender's own copy of a library it uses clashes."""
import sys
sys.path.insert(0, sys.argv[1])
import numpy as np, pyoidn
z = np.load(sys.argv[2]); c = np.ascontiguousarray(z["c"][..., :3], np.float32)
if "n" in z: out = pyoidn.denoise(c, albedo=np.ascontiguousarray(np.clip(z["a"][..., :3], 0, 1), np.float32), normal=np.ascontiguousarray(z["n"][..., :3], np.float32), hdr=True)
else: out = pyoidn.denoise(c, hdr=True, filter_type="RTLightmap")
np.save(sys.argv[3], out)
