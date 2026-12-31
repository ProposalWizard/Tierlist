import sys,numpy as np
from PIL import Image
A=sys.argv[1:]; sys.argv=["x","a","0,1,2"]; exec(open("see.py").read().split('if __name__')[0].replace("A = sys.argv[1:]; ",""))
S=Image.new("RGB",(7*380,2*214*(len(A)-1)))
for r,a in enumerate(A[1:]):
    p,t0,t1=a.split(":"); O=np.load(p)["O"]
    for i,t in enumerate(np.linspace(float(t0),float(t1),7)):
        q=O[int(t/.016)]; L=np.array([(q[1]+q[31])/2,.65,(q[0]+q[30])/2+.1])
        for k,e in enumerate(([4.2,.4,1.2],[-1.6,.5,4.0])): S.paste(pic(O,t,eye=L+np.array(e),look=L,w=380,f=1700),(i*380,(2*r+k)*214))
S.save(A[0],quality=86)
