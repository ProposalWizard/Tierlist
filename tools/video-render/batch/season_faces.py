#!/usr/bin/env python3
"""Cut head tiles for the season top-scorer races, every one framed the same.
python3 season_faces.py <out dir> <jobs.json>     jobs: {key:{src, head:[cx,top,h] in source pixels (optional)}}"""
import sys,json,os,numpy as np,cv2
from PIL import Image
from rembg import remove,new_session
from scipy import ndimage as ndi
cv2.setNumThreads(0);CASC=cv2.CascadeClassifier(cv2.data.haarcascades+'haarcascade_frontalface_default.xml');S=None
def one(k,j,out):
    global S
    im=Image.open(j['src'])
    if j.get('head'):
        cx,top,h=j['head'];p=2.2*h;box=[int(max(0,cx-p)),int(max(0,top-h*.5)),int(min(im.width,cx+p)),int(min(im.height,top+h*3))];im=im.convert('RGB').crop(box);z=min(1,900/max(im.size)) if max(im.size)>900 else 1
        im=im.resize((int(im.width*z),int(im.height*z)),Image.LANCZOS);cx,top,h=(cx-box[0])*z,(top-box[1])*z,h*z
    if im.mode!='RGBA' or np.array(im)[...,3].min()>200:
        S=S or new_session(os.environ.get('CUT','isnet-general-use'));im=remove(im.convert('RGB'),session=S)
    a=np.array(im);al=a[...,3];lab,n=ndi.label(al>60)
    if n>1:
        if j.get('head'):keep=lab==(lab[int(top+h*.6),int(cx)] or 1+int(np.argmax(ndi.sum(al>60,lab,range(1,n+1)))))
        else:keep=lab==1+int(np.argmax(ndi.sum(al>60,lab,range(1,n+1))))
        al=np.where(ndi.binary_dilation(keep,iterations=3),al,0);a[...,3]=al
    if not j.get('head'):
        f=al[...,None]/255.;g=cv2.cvtColor((a[...,:3]*f+235*(1-f)).astype(np.uint8),cv2.COLOR_RGB2GRAY);F=[]
        for sc,mn in((1.05,6),(1.04,3),(1.03,1)):
            F=CASC.detectMultiScale(g,sc,mn,minSize=(a.shape[1]//7,)*2);F=[q for q in F if q[1]<a.shape[0]*.4]
            if len(F):break
        x,y,w,_=max(F,key=lambda q:q[2]);cx=x+w/2;col=al[:,int(x+w*.25):int(x+w*.75)];top=int(np.argmax((col>120).any(1)));h=(y+w*1.06)-top
    [a.__setitem__((slice(None),slice(None,int(cx-.62*h)),3),0)] if j.get('solo') else 0;s=int(1.3*h);x0=int(cx-s/2);y0=int(top-.06*s);c=Image.new('RGBA',(s,s));m=Image.fromarray(a);c.paste(m.crop((x0,y0,x0+s,y0+s)));c.resize((456,456),Image.LANCZOS).save(f'{out}/{k}.png');print(k,s,flush=True)
if __name__=='__main__':
    out,jobs=sys.argv[1:3]
    for k,j in json.load(open(jobs)).items():
        if os.path.exists(f'{out}/{k}.png'):continue
        try:one(k,j,out)
        except Exception as e:print(k,'FAIL',repr(e)[:120],flush=True)
    print('FIN')
