# same head size for everyone: canvas 1160x1300, face centred, bottom of each cut-out faded
import cv2,numpy as np,os
from PIL import Image
cv2.setNumThreads(0);C=cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_frontalface_default.xml')
S={'arteta':'big_51018.png','hurzeler':'big_53902.png','farke':'sdb/farke_cutout.png','maresca':'cut/maresca.png','jakirovic':'cut/jakirovic.png','iraola':'sdb/iraola_cutout.png','andrews':'cut/andrews.png','emery':'big_37569.png','jaissle':'sdb/jaissle_cutout.png','rose':'sdb/rose_cutout.png','alonso':'sdb/alonso_cutout.png','lampard':'sdb/lampard_cutout.png','moyes':'big_85.png','dezerbi':'cut/dezerbi.png','glasner':'big_44410.png','arbeloa':'cut/arbeloa.png','lebris':'cut/lebris.png','oneil':'big_58884.png','frank':'cut/frank.png','pochettino':'big_38223.png'}
FIX={}   # name:(cx,face width) by hand when the face finder misses
os.makedirs('fig',exist_ok=True)
for n,f in S.items():
    if not os.path.exists(f):print('missing',n);continue
    im=Image.open(f).convert('RGBA');im=im.crop(im.getchannel('A').point(lambda v:255*(v>40)).getbbox());a=np.array(im);al=a[...,3:]/255.
    g=cv2.cvtColor((a[...,:3]*al+235*(1-al)).astype(np.uint8),cv2.COLOR_RGB2GRAY);r=C.detectMultiScale(g,1.05,5,minSize=(60,60));r=[q for q in r if q[1]<im.height*.45]
    if n in FIX:cx,w=FIX[n]
    elif len(r):q=max(r,key=lambda q:q[2]);cx,w=q[0]+q[2]/2,q[2]
    else:print('noface',n,im.size);cx,w=im.width/2,im.width/3
    k=max(360/w,900/im.height);im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS);h=min(im.height,1300)
    im=im.crop((0,0,im.width,h));m=np.array(im);fd=260;m[-fd:,:,3]=(m[-fd:,:,3]*np.linspace(1,0,fd)[:,None]);im=Image.fromarray(m)
    o=Image.new('RGBA',(1160,1300));x=round(580-cx*k);o.alpha_composite(im.crop((max(0,-x),0,im.width,h)),(max(0,x),{'dezerbi':150,'rose':110}.get(n,0)))
    o.save(f'fig/{n}.png');print(n,round(w),round(k,2),h)
