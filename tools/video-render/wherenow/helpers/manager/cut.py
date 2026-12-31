import cv2,numpy as np
u=cv2.imread('poch/up.png');H,W=u.shape[:2];S=4
out=[(250,98),(249,75),(257,55),(274,40),(300,30),(325,32),(345,42),(357,58),(361,80),(358,105),(355,125),(349,145),(348,166),(355,172),(372,190),(382,206),(402,219),(424,229),(442,239),(455,254),(468,288),(478,320),(488,345),(490,385),(488,440),(480,490),(468,540),(462,545),(470,580),(480,610),(492,650),(504,728),(490,733),(440,742),(400,749),(388,748),(384,790),(384,860),(375,930),(362,990),(352,1040),(349,1073),(330,1073),(328,1085),(330,1113),(320,1119),(245,1117),(240,1108),(262,1085),(275,1068),(283,1055),(288,1030),(295,980),(301,930),(303,870),(301,820),(290,745),(260,741),(245,790),(222,830),(213,880),(200,950),(190,1010),(185,1060),(183,1085),(184,1108),(165,1113),(100,1112),(40,1108),(37,1098),(70,1085),(95,1065),(110,1050),(118,1047),(122,1000),(130,940),(133,870),(145,800),(152,750),(155,716),(120,714),(125,690),(135,650),(150,615),(153,580),(146,575),(145,560),(135,555),(133,510),(124,440),(124,390),(139,340),(155,290),(168,247),(184,225),(217,208),(243,196),(258,183),(266,174),(270,165),(262,150),(256,130),(250,115)]
P=(np.array(out)/.6).astype(np.int32);m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[P],1)
k=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
g=np.where(m>0,cv2.GC_PR_FGD,cv2.GC_PR_BGD).astype(np.uint8);g[cv2.erode(m,k(17))>0]=1;g[cv2.dilate(m,k(15))==0]=0
b=cv2.convertScaleAbs(u,alpha=1.8,beta=10);r=g.copy();cv2.grabCut(b,r,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK);r=((r==1)|(r==3)).astype(np.uint8)
r=cv2.morphologyEx(cv2.morphologyEx(r,cv2.MORPH_OPEN,k(7)),cv2.MORPH_CLOSE,k(9));_,L,s,_=cv2.connectedComponentsWithStats(r);r=(L==1+s[1:,4].argmax()).astype(np.uint8)
# dark coat against dark crowd: trust the hand line there (shoulders and arms); trust the picture elsewhere
yy=np.arange(H)[:,None]*.6;use=(yy>175)&(yy<330)
f=np.where(use,m,r).astype(np.float32);i=u.astype(int);rim=cv2.erode(m,k(23))==0;low=yy>330;bad=rim&low&(yy<1075)&((i[...,2]>i[...,1]+22)|(i.min(2)>105)|(i[...,1]>i[...,0]+16))&~((yy>530)&(yy<640));f[cv2.dilate(bad.astype(np.uint8),k(3))>0]=0;f=cv2.erode(f,k(3));f=(cv2.GaussianBlur(f,(0,0),2.4)>.5).astype(np.float32);cv2.imwrite('poch/man.png',(f*255).astype(np.uint8))
def show(q):
    a=cv2.GaussianBlur(q.astype(np.float32),(0,0),1.1)[...,None];return cv2.convertScaleAbs(u*a+np.float32([150,190,150])*(1-a),alpha=1.7,beta=8)
c=b.copy();cv2.polylines(c,[P],True,(0,255,255),2);cv2.imwrite('a1.jpg',cv2.resize(np.hstack([c,show(m),show(f)]),None,fx=.62,fy=.62,interpolation=3))
