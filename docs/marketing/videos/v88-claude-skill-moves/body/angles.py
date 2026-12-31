"""python3 angles.py <move> out.jpg t0,t1,n "ex,ey,ez;lx,ly,lz;focal" ... : one row of stills per camera, to choose an angle."""
import sys, numpy as np
A = sys.argv[1:]; ts = np.linspace(*[float(x) for x in A[2].split(",")[:2]], int(A[2].split(",")[2])); src = open("hero.py").read().split('if __name__')[0]
from PIL import Image
S = Image.new("RGB", (400 * len(ts), 225 * (len(A) - 3)))
for r, c in enumerate(A[3:]):
    e, l, f = c.split(";"); sys.argv = ["x", A[0], "-", str(ts[0]), str(ts[-1]), "1", e, l, f, "0.5"]; g = dict(__name__="h", __file__="hero.py"); exec(src, g); g["T"] = list(ts)
    for i in range(len(ts)): S.paste(Image.frombytes("RGB", (1280, 720), g["go"](i)).resize((400, 225)), (i * 400, r * 225))
S.save(A[1], quality=87)
