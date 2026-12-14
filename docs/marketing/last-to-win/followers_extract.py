# collect every row in every Followers-tab frame, then group them by the name text (tight crop), keep one per person
import glob, json, os
import numpy as np
from PIL import Image
D='/tmp/claude-0/s/650697823598/rec/f'; OUT='/home/user/Tierlist/.recordings/last-to-win/followers/facebook/people'; os.makedirs(OUT,exist_ok=True)
Y0,Y1,AX,AR,TX0,TX1=330,1170,59,44,118,470
rows_all=[]
for fn in sorted(glob.glob(D+'/*.png')):
    im=np.asarray(Image.open(fn).convert('RGB')); g=im.astype(int).sum(2); px=im[216,98]
    if not (px[2]>180 and px[0]<70): continue
    txt=(g[:,TX0:TX1]<300).sum(1)>2; ys=[];s=None
    for y in range(Y0,Y1):
        if txt[y] and s is None: s=y
        if (not txt[y]) and s is not None:
            if y-s>=12: ys.append((s,y))
            s=None
    rows=[]
    for a,b in ys:
        if rows and a-rows[-1][1]<14: rows[-1]=(rows[-1][0],b)
        else: rows.append((a,b))
    for a,b in rows:
        cy=(a+b)//2
        if cy-AR<Y0-4 or cy+AR>Y1: continue
        av=im[cy-AR:cy+AR,AX-AR:AX+AR]
        mm=np.zeros((2*AR,2*AR),bool); yy,xx=np.mgrid[0:2*AR,0:2*AR]; mm[(yy-AR)**2+(xx-AR)**2<(AR-3)**2]=True
        if (av.astype(int).sum(2)[mm]<735).mean()<0.25: continue
        ns=im[a-4:b+4,TX0:TX1]
        L=np.asarray(Image.fromarray(ns).convert('L'),float); lo,hi=L.min(),L.max(); L=(L-lo)/max(1,hi-lo)*255
        ink=L<128
        # stop at the name (ignore a "Follow back"/"Add friend" button on the right: blue = not ink of the name)
        cols=np.where(ink.any(0))[0]
        if not len(cols): continue
        blue=(ns[...,2].astype(int)-ns[...,0].astype(int)>80).any(0); cut=np.where(blue)[0]; x1=cut[0] if len(cut) else ns.shape[1]
        cols=cols[cols<x1-4]
        if not len(cols): continue
        rws=np.where(ink[:,:x1].any(1))[0]; t=ink[rws.min():rws.max()+1,cols.min():cols.max()+1]
        key=np.asarray(Image.fromarray((t*255).astype(np.uint8)).resize((120,14)))>100
        rows_all.append(dict(fn=fn,cy=int(cy),w=int(t.shape[1]),h=int(t.shape[0]),key=key,av=av,name=im[cy-36:cy+36,TX0:TX0+380]))
print(len(rows_all),'rows seen')
groups=[]
for r in rows_all:
    hit=None
    for gp in groups:
        q=gp[0]
        if abs(q['w']-r['w'])<=6 and abs(q['h']-r['h'])<=4:
            d=(q['key']!=r['key']).sum(); u=(q['key']|r['key']).sum()+1
            if d/u<0.22: hit=gp; break
    if hit is None: groups.append([r])
    else: hit.append(r)
# second pass: merge groups whose names are close AND whose pictures look alike (loading spinner / faded text split one person)
def avh(r): return np.asarray(Image.fromarray(r['av']).convert('L').resize((24,24)),float)
reps=[max(gp,key=lambda r:-abs(r['cy']-750)) for gp in groups]; AH=[avh(r) for r in reps]
parent=list(range(len(groups)))
def root(i):
    while parent[i]!=i: i=parent[i]
    return i
for i in range(len(groups)):
    for j in range(i+1,len(groups)):
        a_,b_=reps[i],reps[j]
        if abs(a_['w']-b_['w'])>14: continue
        d=(a_['key']!=b_['key']).sum(); u=(a_['key']|b_['key']).sum()+1
        if d/u<0.40 and np.abs(AH[i]-AH[j]).mean()<28: parent[root(j)]=root(i)
merged={}
for i,gp in enumerate(groups): merged.setdefault(root(i),[]).extend(gp)
groups=list(merged.values())
people=[]
for k,gp in enumerate(groups):
    best=max(gp,key=lambda r:-abs(r['cy']-750))          # the copy nearest mid-screen (fully loaded, sharp)
    Image.fromarray(best['av']).save(f'{OUT}/{k:04d}.png'); Image.fromarray(best['name']).save(f'{OUT}/{k:04d}_name.png')
    people.append(dict(img=f'{OUT}/{k:04d}.png',name_img=f'{OUT}/{k:04d}_name.png',name=None,seen=len(gp)))
json.dump(people,open(OUT+'/../people.json','w'),indent=0); print(len(people),'people')
