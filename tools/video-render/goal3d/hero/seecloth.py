import sys,numpy as np
from look import *; from cloth import lbs,b,M,H
k=sys.argv[1];fr=np.load(D+f'frames_{k}.npy');sh=np.load(D+f'shirt_{k}.npy');so=np.load(D+f'shorts_{k}.npy');t=np.load(D+'shirt.npz')['t'];t2=np.load(D+'shorts.npz')['t'];O=[]
for a in sys.argv[3:]:
    i,y=map(int,a.split(','));f=fr[i];h=M[f][H][:3,3];c=(h[0],1.08,h[2]);O.append(render([(lbs(b['P'],b['W'],f),b['F'],(150,100,75)),(sh[i],t,(215,40,50)),(so[i],t2,(235,235,235))],y,c,w=440))
Image.fromarray(np.hstack(O)).save(sys.argv[2],quality=90)
