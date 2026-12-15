import os,sys,json,numpy as np,cv2
cv2.setNumThreads(0)
from PIL import Image
from rembg import remove,new_session
from scipy import ndimage as ndi
S=new_session('birefnet-general')
CASC=cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_frontalface_default.xml')
CASP=cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_profileface.xml')
def cut(src):
    im=Image.open(src).convert('RGB')
    if max(im.size)>1100:im.thumbnail((1100,1100))
    a=np.array(remove(im,session=S))
    al=a[...,3]
    # keep only the biggest connected blob (drops stray background bits), and harden the edge a little
    lab,n=ndi.label(al>40)
    if n>1:
        sizes=ndi.sum(np.ones_like(al),lab,range(1,n+1));keep=lab==(1+int(np.argmax(sizes)))
        keep=ndi.binary_dilation(keep,iterations=6)
        al=np.where(keep,al,0)
    al=np.where(al<28,0,al).astype(np.uint8);a[...,3]=al
    ys,xs=np.where(al>40);return a[ys.min():ys.max()+1,xs.min():xs.max()+1]
def face(a):
    bg=np.full(a.shape[:2]+(3,),255,np.uint8);al=a[...,3:4]/255.0;rgb=(a[...,:3]*al+bg*(1-al)).astype(np.uint8)
    g=cv2.cvtColor(rgb,cv2.COLOR_RGB2GRAY)
    for sc,mn in((1.08,4),(1.05,3)):
        fs=CASC.detectMultiScale(g,sc,mn,minSize=(max(30,a.shape[1]//16),)*2)
        if len(fs):return [int(v) for v in max(fs,key=lambda f:f[2]*f[3])]
    return None
import sys
k,src=sys.argv[1],sys.argv[2]
a=cut(src);f=face(a)
if f is None:print('NO FACE');f=[a.shape[1]//2-60,int(a.shape[0]*.08),120,120]
x,y,w,h=f;a=a[:min(a.shape[0],int(y+h*6.2))]
Image.fromarray(a).save(f'out/{k}.png');print(k,f,a.shape)
