"""Dress the other seven, left to right, on top of full/fen_real.png. Each full/<k>_real.png holds everyone changed so far.
Needs ref/<k>_N.npy (aikit.py) and, for the front row, ref/<k>_P.png (person.py)."""
import cv2,json,sys,numpy as np
up=cv2.imread('up.png');H,W=up.shape[:2];C=json.load(open('../openedit/crops.json'))
rd=lambda n:cv2.imread(n,0)>128
import os
mk=lambda k,q:rd(f'mask/{k}_{q}.png') if os.path.exists(f'mask/{k}_{q}.png') else np.zeros((H,W),bool)
Dl=lambda m,n:cv2.dilate(m.astype(np.uint8),np.ones((n,n)))>0;Er=lambda m,n:cv2.erode(m.astype(np.uint8),np.ones((n,n)))>0
ORD='ret mun fen rma che flu cry ahl fla ars sje'.split();BACK=['mun','rma','flu','ahl','ars'];ID={k:i+1 for i,k in enumerate(ORD)}
CHIN=dict(rma=156,flu=164,cry=254,ahl=154,fla=233,ars=156,sje=200)
own=np.zeros((H,W),np.uint8);cls=np.zeros((H,W),np.uint8)         # who, and 1 shirt 2 shorts 3 socks 0 not kit
for k in BACK+[o for o in ORD if o not in BACK]:
    a=mk(k,'all');own[a]=ID[k];cls[a]=0
    for c,q in((1,'shirt'),(2,'shorts'),(3,'socks')):cls[mk(k,q)&a]=c
z=(own==ID['ahl'])&(cls==1)&(np.arange(H)[:,None]>300*4);cls[z]=2
O0,C0=own.copy(),cls.copy()
yy,xx=np.mgrid[:H,:W].astype(np.float32)/4
u,rr,l=rd('ref/fen_use.png'),rd('ref/fen_rr.png'),rd('ref/fen_l.png')
own[u]=ID['fen'];cls[u]=1;own[l]=ID['mun'];cls[l]=1;own[rr]=ID['rma'];cls[rr]=np.where(yy[rr]<333,1,2)
S=cv2.imread('full/fen_real.png');uh=cv2.cvtColor(up,cv2.COLOR_BGR2HSV);skin=(uh[...,0]<22)&(uh[...,1]>45)&(uh[...,2]>75)
def nn(src):          # index of the nearest true pixel
    _,L=cv2.distanceTransformWithLabels((~src).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL);t=np.zeros(L.max()+1,np.int64);t[L[src]]=np.flatnonzero(src);return t[L]
def soft(R,V,m,s=1.2):
    a=cv2.GaussianBlur(m.astype(np.float32),(0,0),s)[...,None];return np.clip(R*(1-a)+V*a,0,255).astype(np.uint8)
def bx(a,b,c,d):return (xx>=a)&(xx<c)&(yy>=b)&(yy<d)
def ink(R,box,where,hi):                      # rub out leftover marks darker than the cloth or skin around them
    s=np.s_[box[1]*4:box[3]*4,box[0]*4:box[2]*4];a=R[s];g=cv2.cvtColor(a,cv2.COLOR_BGR2GRAY).astype(int);b=cv2.medianBlur(g.astype(np.uint8),61).astype(int)
    m=Dl((b-g>hi)&Er(where,25)[s],9)&where[s];R[s]=cv2.inpaint(a,m.astype(np.uint8),9,cv2.INPAINT_TELEA)
def blank(R,box,where,below=999):             # cover a shirt number: the cloth beside it carried across
    m=bx(*box)&where&(R.max(2)<below);m=Dl(m,9)&where;b=[int((box[0]-14)*4),int((box[1]-14)*4),int((box[2]+14)*4),int((box[3]+14)*4)]
    s,i,f=fill(R,Er(where,5)&~Dl(m,5),b);f=cv2.GaussianBlur(f,(0,0),7);a=cv2.GaussianBlur(m[s].astype(np.float32),(0,0),2)[...,None];w=where[s];R[s][w]=(R[s]*(1-a)+f*a)[w].astype(np.uint8)
def recol(R,m,bgr,gain=1.):                   # same folds, new colour
    g=cv2.cvtColor(up,cv2.COLOR_BGR2GRAY).astype(np.float32);v=g[m];q=np.clip(v/np.percentile(v,70),.35,1.35)**gain;R[m]=np.clip(q[:,None]*np.array(bgr,np.float32),0,255)
def edges(R,m):                               # white shorts: no dark outline left from the old blue ones
    y,x=np.where(m)
    if len(x)<50:return
    b=[max(x.min()-60,0),max(y.min()-60,0),x.max()+60,y.max()+60];s,i,f=fill(R,Er(m,17),b);r=(m&~Er(m,17))[s];lo=R[s].max(2)<f.max(2)*.85;q=r&lo;R[s][q]=f[q]
    o=(Dl(m,15)&~m&(own==0));s,i,f=fill(R,(own==0)&~Dl(m,19),b);q=o[s]&(yy[s]>C.get('ymin',338));R[s][q]=f[q]
def fill(img,src,box):
    s=np.s_[box[1]:box[3],box[0]:box[2]];i=nn(src[s]);return s,i,cv2.GaussianBlur(img[s].reshape(-1,3)[i],(0,0),3)
for k in 'rma flu cry ahl fla ars sje'.split():
    x0,y0,x1,y1=[int(v*4) for v in C[k]];n=np.load(f'ref/{k}_N.npy');cs=np.s_[y0:y1,x0:x1]
    N=up.copy();N[cs]=n;inn=np.zeros((H,W),bool);inn[y0+6:y1-6,x0+6:x1-6]=1
    paint=cv2.imread(f'full/{k}.png');me=own==ID[k];kit=me&(cls>0);orig=(O0==ID[k]);R=S.copy()
    pad=np.array([x0-40,y0-40,x1+40,H]);pad=[max(pad[0],0),max(pad[1],0),min(pad[2],W),H]
    if k in BACK:
        V=paint.copy();sh=kit&(cls==1)&inn;V[sh]=N[sh]
        if k=='ars':
            q=(orig&(C0==1)&bx(741,225,765,330));hh=cv2.cvtColor(V,cv2.COLOR_BGR2HSV);q&=Dl(~((hh[...,0]<8)|(hh[...,0]>170))|(hh[...,1]<140),19)&orig&(C0==1);s_,i_,f_=fill(V,orig&(C0==1)&bx(715,225,765,330)&~Dl(q,7),pad);V[s_][q[s_]]=f_[q[s_]]
        if k=='ahl':
            tone=np.median(N[bx(560,300,580,309)&orig&(C0==2)],0) if (bx(560,300,580,309)&orig&(C0==2)).any() else np.array([58,92,18]);recol(V,orig&(C0==2),tone*1.05)
            rp=np.clip((311-yy)/7,0,1)[...,None];q=orig&(C0==2)&inn;V[q]=(V*(1-rp)+N*rp)[q].astype(np.uint8)
        if k=='rma':
            hh=cv2.cvtColor(V,cv2.COLOR_BGR2HSV);q=kit&(cls==1)&(yy>258)&(hh[...,0]>95)&(hh[...,0]<135)&(yy<334);V[q]=(V[q].max(1,keepdims=True)*.97).astype(np.uint8)
        if k in('rma','flu','ars'):recol(V,orig&(C0==2),(226,223,221),.28)
        for c in(1,2):                                   # strips uncovered beside a front man: carry his own kit across
            st=me&(cls==c)&~(orig&(C0==c))
            if st.any():
                good=Er(orig&(C0==c),9)&(me)
                s,i,f=fill(V,good,pad);V[s][st[s]]=f[st[s]]
        grow=inn&(own==0)&Dl(orig&(C0==1),45 if k=='ahl' else 17)&(yy<C[k][1]+175)      # shoulders a little wider or narrower than before
        neck=inn&orig&(C0==0)&me&(yy>CHIN[k])&Dl(orig&(C0==1),25)
        m=kit|grow|neck;m&=~(~me&(own>0));V[grow|neck]=N[grow|neck]
        # old kit colour still showing round the hair, ears and hands of whoever stands in front (and round his own neck)
        sh_=cv2.cvtColor(S,cv2.COLOR_BGR2HSV);old=((uh[...,0]>30)&(uh[...,0]<48)&(uh[...,1]>90)&(uh[...,2]>40)) if k=='ahl' else ((uh[...,0]>98)&(uh[...,0]<130)&(uh[...,1]>85)&(uh[...,2]>38))
        fr=old&((cls==0)|(k=='ahl'))&(own>0)&~me&Dl(kit,17)
        if k=='ahl':fr|=(sh_[...,0]>30)&(sh_[...,0]<50)&(sh_[...,1]>80)&(sh_[...,2]>40)&(own>0)&~me&Dl(kit,41)&(yy<330);s,i,f=fill(V,Er(kit&(cls==1),5),pad);V[s][fr[s]]=f[fr[s]];m|=fr
        R=soft(R,V,m,1.0);bl=(own>0)&~me&~fr;R[bl]=S[bl];own[fr]=ID[k];cls[fr]=1
    else:
        P=np.zeros((H,W),bool);p=cv2.morphologyEx(cv2.imread(f'ref/{k}_P.png',0),cv2.MORPH_CLOSE,np.ones((13,13)));P[cs]=cv2.morphologyEx(p,cv2.MORPH_OPEN,np.ones((7,7)))>128
        front=np.isin(own,[ID[o] for o in ORD if o not in BACK and o!=k]);hand=(own>0)&~me&skin&(cls==0)
        d=np.abs(cv2.GaussianBlur(N,(0,0),2).astype(int)-cv2.GaussianBlur(up,(0,0),2)).sum(2)
        nh=cv2.cvtColor(N,cv2.COLOR_BGR2HSV);nsk=(nh[...,0]<25)&(nh[...,1]>35)&(nh[...,1]<190)&(nh[...,2]>55)
        cloth=cv2.morphologyEx(((yy>CHIN[k])&(d>70)&~nsk).astype(np.uint8),cv2.MORPH_OPEN,np.ones((15,15)))>0
        prot=me&~Dl(kit,11)&~cloth
        prot|=me&(cls==0)&(yy<CHIN[k])
        use=P&inn&~((yy<CHIN[k])&~Dl(kit,11))&~prot&~front&~Dl(hand,3)
        low=kit&~inn;V=N.copy();V[low]=paint[low]         # below the AI crop: the painted kit
        gap=kit&~use&~low
        src=~me&~use&~Dl(kit,9);s,i,f=fill(S,src,pad)
        g=gap[s];R[s][g]=f[g];oo=own[s].copy();cc=cls[s].copy();oo[g]=own[s].ravel()[i][g];cc[g]=cls[s].ravel()[i][g];own[s]=oo;cls[s]=cc
        m=use|low;own[use]=ID[k];cls[use]=1
        R=soft(R,V,m);bl=front|Dl(hand,3);R[bl]=S[bl];R[prot]=S[prot]
    R[mk(k,'socks')&(O0==ID[k])]=paint[mk(k,'socks')&(O0==ID[k])]
    sk=mk(k,'socks')&(O0==ID[k])
    if k=='rma':
        q=mk('mun','shorts')&(own==ID['mun']);recol(R,q,(226,223,221),.28);edges(R,(own==ID['mun'])&(cls==2))
    if k in('rma','flu','ars'):edges(R,(own==ID[k])&(cls==2))
    if k=='ars':
        q=(own==ID[k])&(cls==1)&bx(738,212,766,330)&(R.min(2)>90);q=Dl(q,7)&(own==ID[k])&(cls==1);s,i,f=fill(R,(own==ID[k])&(cls==1)&~Dl(q,5),[2920,840,3070,1330]);R[s][q[s]]=f[q[s]]
        blank(R,(733,345,752,382),(own==ID[k])&(cls==2))
    if k=='ahl':recol(R,sk,(44,78,16))
    if k=='sje':
        q=low&(xx>841)&(yy<404);s,i,f=fill(R,(own==0)&~Dl(q|me,9),[3340,1480,3460,1660]);R[s][q[s]]=f[q[s]]
        low=low&~q
        q=low&(cls==1)&(yy>378)&(uh[...,0]>90)|(low&(C0==2));recol(R,q,(26,20,20),.6);recol(R,sk,(44,34,32),.9);sk2=cv2.cvtColor(R,cv2.COLOR_BGR2HSV);ink(R,(815,335,845,379),cv2.morphologyEx(((sk2[...,0]<20)&(sk2[...,2]>110)).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((41,41)))>0,6)
    if k=='fla':
        blank(R,(696,366,713,412),(own==ID[k])&(yy>360),205);t=np.zeros((H,W),bool)
        for a,b in((590,650),(650,740)):
            z=sk&bx(a,400,b,560);ys=yy[z];lo,hi=ys.min(),ys.max();t|=z&(yy>lo+.27*(hi-lo))&(yy<lo+.62*(hi-lo))
        recol(R,t,(48,42,44))
    if k=='cry':ink(R,(558,384,580,408),own==ID[k],14)
    f='full/%s_real.png'%k
    cv2.imwrite(f,R);S=R;print(k,flush=True)
cv2.imwrite('ref/z1.jpg',R[140*4:350*4,225*4:500*4]);cv2.imwrite('ref/z2.jpg',R[320*4:560*4,150*4:500*4][::2,::2]);cv2.imwrite('ref/z3.jpg',R[60*4:330*4,490*4:860*4]);cv2.imwrite('ref/z4.jpg',R[320*4:560*4,490*4:860*4][::2,::2])
cv2.imwrite('ref/L.jpg',R[80*4:560*4,220*4:560*4][::2,::2]);cv2.imwrite('ref/Rr.jpg',R[80*4:560*4,530*4:870*4][::2,::2])
