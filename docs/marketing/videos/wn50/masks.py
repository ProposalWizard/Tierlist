# masks.py teams... : who owns each pixel. SAM on the kit picture (every man a different colour = clean edges), team-mates as
# "not him" points, edges snapped to the photo, front row wins. -> comp/<team>.npz (label, 0 = nobody, i+1 = man i) + comp/<team>_after.png
import sys,json,os,glob,cv2,numpy as np
from PIL import Image
sys.path.insert(0,'/home/user/Tierlist/docs/marketing/videos/wn50')
import plan
from picks import PICK
from hints import HINT,MORE,NOGROW,LAST,BOX
from rembg import new_session
B='/home/user/Tierlist/.recordings/wn50/';os.makedirs(B+'comp',exist_ok=True)
FJ=json.load(open(B+'master/faces.json'))
def edits(k):
    d=max([int(g.rsplit('_',1)[1][:-4]) for g in glob.glob(B+f'edit/{k}_*.png')] or [0]);n,o=PICK.get(k,(d,{}));return n,o
def guided(I,p,r,e):
    b=lambda x:cv2.boxFilter(x,-1,(r,r));mI,mp=b(I),b(p);a=(b(I*p)-mI*mp)/(b(I*I)-mI*mI+e);return b(a)*I+b(mp-a*mI)
def logits(S,img,F,ids,k=''):
    P=S.prepare_image(Image.fromarray(img[...,::-1]));H,W=img.shape[:2];O={}
    c={i:(F[i][0]+F[i][2]/2,F[i][1]+F[i][3]/2,F[i][2]) for i in ids};s=1024/W
    from rembg.sessions.sam import apply_coords,_INPUT_SIZE
    def ask(pts,lab):
        co=np.array([[a*s,b*s] for a,b in pts]+[[0,0]],np.float32)[None];la=np.array(lab+[-1],np.float32)[None]
        return P._decoder.run(None,dict(image_embeddings=P._image_embedding,point_coords=co,point_labels=la,mask_input=np.zeros((1,1,256,256),np.float32),has_mask_input=np.zeros(1,np.float32),orig_im_size=np.array(_INPUT_SIZE,np.float32)))[0][0,0]
    inface=lambda a,b,i:any(j!=i and abs(a-c[j][0])<.85*c[j][2] and -1.0*c[j][2]<b-c[j][1]<1.0*c[j][2] for j in ids)
    for i in ids:
        x,y,w=c[i];neg=[c[j][:2] for j in ids if j!=i and abs(c[j][0]-x)<3.5*w];box=[(max(0,x-2.6*w),max(0,y-1.1*w)),(min(W-1,x+2.6*w),min(H-1,y+9.5*w))]
        ch=[(x+dx*w,y+q*w) for q in (1.5,2.3) for dx in (0,-.5,.5) if not inface(x+dx*w,y+q*w,i)][:3]
        hp=lambda j:[(a*W/100,b*H/100) for a,b in HINT.get((k,j),[])]
        if hp(i): ch=hp(i)
        neg=neg+[q for j in ids if j!=i for q in hp(j)]
        ms=[ask(box+[(x,y)]+ch[:1]+neg,[2,3,1]+[1]*len(ch[:1])+[0]*len(neg)),ask([(x,y)]+ch+neg,[1]*(1+len(ch))+[0]*len(neg))]
        for q in ch[:1]: ms.append(ask([q]+neg,[1]+[0]*len(neg)))
        # a try that swallows another man's face is thrown away
        ok=[m for m in ms if not any(m[int(b*s),int(a*s)]>0 for a,b in neg)] or ms[:1]
        O[i]=np.max(np.stack(ok),0)
    # hand-marked spots: the piece under each spot is his, whatever anyone else says
    X=[]
    for i in ids:
        for a,b in MORE.get((k,i),[]):
            q=(a*W/100,b*H/100);neg=[c[j][:2] for j in ids if abs(c[j][0]-q[0])<5*c[j][2]]+[(e*W/100,f*H/100) for (kk,j),v in MORE.items() if kk==k and j!=i for e,f in v]
            X.append((i,q,[ask([q]+neg,[1]+[0]*len(neg)),ask([q],[1])]))
    for (kk,i),v in LAST.items():
        for e,f in v if kk==k else []: q=(e*W/100,f*H/100);X.append((i,q,[ask([q]+[(g*W/100,h*H/100) for (k2,j),u in MORE.items() if k2==k and j!=i for g,h in u],[1]+[0]*sum(len(u) for (k2,j),u in MORE.items() if k2==k and j!=i)),ask([q],[1])]))
    return O,X
def run(k,S):
    M=cv2.imread(B+f'master/{k}.png');H,W=M.shape[:2];F=FJ[k]['faces'];fmt,pl=plan.plan(k);st={i:s for i,_,_,s,_ in pl};ids=[i for i in st if F[i]]
    n,ov=edits(k);E={}
    def ed(q):
        if q not in E: e=cv2.imread(B+f'edit/{k}_{q}.png');E[q]=e if e.shape==M.shape else cv2.resize(e,(W,H),interpolation=cv2.INTER_LANCZOS4)
        return E[q]
    base=ed(n) if n else M
    L,XT=logits(S,base,F,ids,k);w0,h0=1760,1168;g=cv2.cvtColor(cv2.resize(base,(w0,h0),interpolation=3),cv2.COLOR_BGR2GRAY).astype(np.float32)/255
    A={}
    sh=round(H*1024/W)
    for i in ids:
        p=cv2.resize(L[i][:sh],(w0,h0),interpolation=cv2.INTER_CUBIC);p=1/(1+np.exp(-np.clip(p,-20,20)));A[i]=guided(g,p.astype(np.float32),13,2e-4)
    st_=np.stack([A[i] for i in ids]);R=plan.rows(k)
    bias=np.array([.12 if R[i].startswith('front') else 0 for i in ids],np.float32)[:,None,None]
    b=(st_+bias*(st_>.5)).argmax(0);lab=np.where(st_.max(0)>.5,np.array(ids)[b]+1,0).astype(np.uint8)
    # the whole group's outline; pixels nobody claimed are shared out by colour edges, starting from the sure parts
    big=cv2.resize(cv2.imread(B+f'comp/{k}_fg.png',0),(w0,h0))>128
    from scipy import ndimage as nd
    mk=np.zeros((h0,w0),np.int32)
    for i in ids: mk[nd.binary_erosion((lab==i+1)&(st_[ids.index(i)]>.8),iterations=3)]=i+1
    small_=cv2.resize(base,(w0,h0),interpolation=3)
    grp=nd.binary_dilation(big,iterations=2)|(lab>0);mk[~nd.binary_dilation(grp,iterations=4)]=99
    ws=cv2.watershed(cv2.bilateralFilter(small_,7,40,5),mk.copy());ws[(ws==99)|(ws<0)]=0
    lab=np.where((lab==0)&big,ws,lab).astype(np.uint8)
    # drop crumbs: each man keeps his big pieces only
    for i in ids:
        nn,cc,ss,_=cv2.connectedComponentsWithStats((lab==i+1).astype(np.uint8))
        for q in range(1,nn):
            if ss[q,4]<25 or (ss[q,4]<.04*ss[1:,4].max() and abs(_[q][0]*W/w0-F[i][0]-F[i][2]/2)>3.3*F[i][2]): lab[cc==q]=0
    # holes and crumbs go to the nearest man; kit pixels that changed outside every outline join the nearest changed man
    from scipy import ndimage as nd
    diff=0*lab if k in NOGROW else cv2.resize(np.abs(base.astype(np.int16)-M).max(2).astype(np.uint8),(w0,h0),interpolation=3)
    un=nd.binary_dilation(lab>0,iterations=3);hole=nd.binary_fill_holes(lab>0)&(lab==0);hn,hc,hs,_=cv2.connectedComponentsWithStats(hole.astype(np.uint8))
    small=np.isin(hc,[q for q in range(1,hn) if hs[q,4]<700])&hole
    d,(iy,ix)=nd.distance_transform_edt(lab==0,return_indices=True);near=lab[iy,ix];isk=np.isin(near,[i+1 for i in ids if st[i]=='kit'])
    ch=nd.binary_opening(diff>28,iterations=2)&(d<22)&isk
    isg=np.isin(near,[i+1 for i in ids if st[i]=='grey']);ch2=nd.binary_opening(diff>28,iterations=2)&big&(d<220)&isk
    lab=np.where((lab==0)&(small|ch|ch2|((d<(1.5 if k in NOGROW else 4))&isk)|((d<2.6)&isg)),near,lab)
    sm=cv2.bilateralFilter(cv2.resize(base,(w0,h0),interpolation=3),9,30,7)
    d,(iy,ix)=nd.distance_transform_edt(lab==0,return_indices=True);near=lab[iy,ix];lab=np.where((lab==0)&big&(d<60)&np.isin(near,[i+1 for i in ids if st[i]=='grey'])&(fmt=='only' or k=='spurs19'),near,lab).astype(np.uint8)
    for i,q,ms in XT:
        px,py=min(w0-1,int(q[0]*w0/W)),min(h0-1,int(q[1]*w0/W));Z=[guided(g,1/(1+np.exp(-np.clip(cv2.resize(m[:sh],(w0,h0),interpolation=cv2.INTER_CUBIC),-20,20))).astype(np.float32),13,2e-4)>.5 for m in ms]
        ff=np.zeros((h0+2,w0+2),np.uint8);cv2.floodFill(sm.copy(),ff,(px,py),0,(5,)*3,(5,)*3,8|cv2.FLOODFILL_MASK_ONLY|(255<<8));Z.append(nd.binary_closing(ff[1:-1,1:-1]>0,iterations=4));done=False
        for z in Z:
            nn,cc=cv2.connectedComponents(z.astype(np.uint8));c_=cc[py,px];r=(cc==c_)
            if c_ and 2e-4<r.mean()<.03: lab[r&nd.binary_dilation(big|(lab>0),iterations=2)]=i+1;done=True;break
        if not done: print('   spot not used',k,i,(px,py))
    for a_,b_,x0_,x1_,y0_,y1_ in BOX.get(k,[]): r=lab[int(y0_*h0/100):int(y1_*h0/100),int(x0_*w0/100):int(x1_*w0/100)];r[r==a_+1]=b_+1
    # little islands join whoever is around them
    lab=lab.astype(np.uint8);bad=np.zeros(lab.shape,bool)
    for i in ids:
        nn,cc,ss,_=cv2.connectedComponentsWithStats((lab==i+1).astype(np.uint8))
        bad|=np.isin(cc,[q for q in range(1,nn) if ss[q,4]<700])
    _,(iy,ix)=nd.distance_transform_edt(bad,return_indices=True);lab=lab[iy,ix]
    full=cv2.resize(lab,(W,H),interpolation=0);out=M.copy()
    for i in ids:
        m=full==i+1
        if st[i]=='kit': out[m]=ed(ov.get(i,n))[m]
        elif st[i]=='grey': q=out[m]@np.array([.114,.587,.299]);out[m]=np.repeat((q*.78+60)[:,None],3,1).clip(0,255)
    np.savez_compressed(B+f'comp/{k}.npz',lab=lab);cv2.imwrite(B+f'comp/{k}_after.png',out)
    rng=np.random.RandomState(4);col=rng.randint(40,255,(40,3));v=cv2.resize(M,(w0,h0)).astype(float);v[lab>0]=v[lab>0]*.4+col[lab[lab>0]]*.6
    cv2.imwrite(B+f'comp/{k}_chk.jpg',cv2.resize(np.hstack([v.astype(np.uint8),cv2.resize(out,(w0,h0),interpolation=3)]),(2000,664),interpolation=3),[1,88])
if __name__=='__main__':
    import time;S=new_session('sam');T=sys.argv[1:]
    for k in T:
        t=time.time()
        try: run(k,S);print(k,round(time.time()-t,1),flush=True)
        except Exception as e: print(k,'FAIL',repr(e),flush=True)
