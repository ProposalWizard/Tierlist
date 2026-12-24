"""Cut-out heads for the Golden Boot (faces) video. Run in .recordings/bootfaces; boxes are x0,y0(hair top),x1,y1(chin) in pixels of a picture `dw` wide. -> cut/<k>.png, white sticker edge."""
import sys,json,os,numpy as np,cv2
from PIL import Image
from rembg import remove,new_session
P=json.load(open('pick.json'))
B=dict(haa2=(200,28,250,92),shr=(188,8,275,118),col=(168,58,224,125),shb1=(168,46,222,165),shb2=(115,10,183,108),shn=(203,68,266,140),dub=(182,95,225,140),ow1=(180,33,252,118),ow2=(170,3,270,112),sut=(198,43,252,118),hsl=(218,16,305,112),yor=(93,15,205,158),phi=(168,8,218,65),hsc=(215,45,265,115),hen1=(215,20,262,80),hen2=(177,6,228,68),hen3=(140,48,177,100),hen4=(105,17,165,90),rvn=(135,2,258,155),dro1=(175,3,235,68),dro2=(268,8,345,105),cr=(168,8,255,130),ane=(215,5,248,45),ber=(220,0,300,85),tev=(187,15,220,62),rvpa=(172,10,242,115),rvpu=(190,5,228,50),sua=(145,3,227,115),agu=(178,25,220,75),kan1=(152,8,245,150),kan2=(160,10,245,150),kan3=(188,5,243,85),sal1=(170,13,235,95),sal2=(297,3,341,71),sal3=(194,10,265,102),sal4=(170,14,219,92),man=(262,140,312,202),aub=(62,3,117,102),var=(165,15,240,135),son=(158,3,230,102),haa1=(230,5,308,70),haa4=(188,25,233,90))
if os.path.exists('boxes.json'):B.update({k:tuple(v) for k,v in json.load(open('boxes.json')).items()})
S=new_session(os.environ.get('SEG','isnet-general-use'))
def shape(h,w,x0,y0,x1,y1):
    """whole head, then a rounded neck under the chin"""
    m=np.zeros((h,w),np.uint8);hw,hh=x1-x0,y1-y0;p=.12*hw;cx=(x0+x1)/2
    cv2.rectangle(m,(int(x0-p),int(y0-.15*hh)),(int(x1+p),int(y0+.62*hh)),255,-1)
    cv2.ellipse(m,(int(cx),int(y0+.62*hh)),(int(hw/2+p),int(.60*hh)),0,0,180,255,-1)
    return cv2.GaussianBlur(m,(0,0),max(1,hw*.006))
for k in sys.argv[1:] or B:
    a=cv2.imread(P[k]);H,W=a.shape[:2];s=W/min(420,W*280/H);x0,y0,x1,y1=[v*s for v in B[k]];hw,hh=x1-x0,y1-y0
    X0,Y0,X1,Y1=int(max(0,x0-hw*.7)),int(max(0,y0-hh*.3)),int(min(W,x1+hw*.7)),int(min(H,y1+hh*.9));c=a[Y0:Y1,X0:X1];z=440/hh
    c=cv2.resize(c,None,fx=z,fy=z,interpolation=cv2.INTER_AREA if z<1 else cv2.INTER_LANCZOS4);bx=[(x0-X0)*z,(y0-Y0)*z,(x1-X0)*z,(y1-Y0)*z]
    r=np.array(remove(Image.fromarray(c[:,:,::-1]),session=S,post_process_mask=False));al=r[...,3].astype(np.float32)/255*shape(*c.shape[:2],*bx)/255
    n,l,st,_=cv2.connectedComponentsWithStats((al>.4).astype(np.uint8));i=1+int(st[1:,4].argmax());al*=cv2.dilate((l==i).astype(np.uint8),np.ones((5,5)))
    hard=(al>.5).astype(np.uint8);al=np.clip((al-.25)/.6,0,1)
    pad=16;f=lambda q:cv2.copyMakeBorder(q,pad,pad,pad,pad,cv2.BORDER_CONSTANT)
    rgb,al,hard=f(r[...,:3]),f(al),f(hard);e=cv2.GaussianBlur(cv2.dilate(hard,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(19,19))).astype(np.float32),(0,0),1.3)
    out=np.dstack([(rgb*al[...,None]+255*(1-al[...,None])).astype(np.uint8),(np.maximum(e,al)*255).astype(np.uint8)])
    ys,xs=np.where(out[...,3]>20);out=out[ys.min():ys.max()+1,xs.min():xs.max()+1];Image.fromarray(out).save(f'cut/{k}.png');print(k,round(hh),out.shape[:2],flush=True)
print('FIN')
