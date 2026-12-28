# which overhead signs the camera would fly through, shot by shot (the sign is left out of that whole shot). Runs in Blender's python.
import cams as C,track as K,numpy as np
from mathutils import Vector,Matrix
GAN=[6.4,K.HALF+.6,120.,300.,385.]
def mid(s): return Vector(K.at(s,0,.2))+Vector((0,0,6.0))
def shot(v): t=C.rt(v);return max(k for k,(a,_) in enumerate(C.SHOTS) if t>=a)
def near():
    """{(shot, sign)} : the camera comes within reach of the board while it is in the way"""
    H=set()
    for f in range(0,C.NF,2):
        v=f/30;cp,tg,l,r=C.camera(v)
        for i,s in enumerate(GAN):
            if (cp-mid(s)).length<7.5: H.add((shot(v),i))
    H.discard((0,0));return H      # the start: it only frames the shot
def seen(v,i):
    cp,tg,l,r=C.camera(v);d=(tg-cp).normalized();w=float(K.W[int(GAN[i]/.5)])+2
    for dx in(-w,0,w):
        for dz in(-6,0,1.5):
            p=Vector(K.at(GAN[i],dx,.2))+Vector((0,0,6.0+dz))-cp
            if p.length<3 or p.normalized().dot(d)>.72: return True
    return False
if __name__=='__main__':
    H=near();F=sorted({f for f in range(C.NF) for (k,i) in H if shot(f/30)==k and seen(f/30,i)});print('HIDE',H);print('FR',len(F),F[0],F[-1]);open(C.WK+'/redo.txt','w').write(','.join(map(str,F)))
