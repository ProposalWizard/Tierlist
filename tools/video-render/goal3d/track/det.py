"""det.py VIDEO OUT.json t0 t1 step tile y0 y1 : finds every person (RT-DETR, free) in overlapping tiles, every `step` frames -> [[t,[[x0,y0,x1,y1,score,colour share red,sky,yellow,green],..]],..]. Run with a venv that has torch + transformers."""
import sys,json,cv2,numpy as np,torch;from transformers import RTDetrForObjectDetection as Md,RTDetrImageProcessor as Pr
v,out,t0,t1,st,tl,y0,y1=sys.argv[1:9];t0,t1,st,tl,y0,y1=float(t0),float(t1),int(st),int(tl),int(y0),int(y1);P="/home/user/Tierlist/.recordings/openedit/hum/rtdetr_r50vd";torch.set_num_threads(int(sys.argv[9]) if len(sys.argv)>9 else 2);m=Md.from_pretrained(P).eval();p=Pr.from_pretrained(P)
c=cv2.VideoCapture(v);fps=c.get(5);i=round(t0*fps);c.set(1,i);o=[]
while i<=t1*fps:
    ok,f=c.read()
    if not ok:break
    if (i-round(t0*fps))%st==0:
        W=f.shape[1];n=int(np.ceil((W-80)/(tl-80)));xs=np.linspace(0,W-tl,n).astype(int);T=[f[y0:y1,x:x+tl,::-1].copy() for x in xs]
        with torch.no_grad():r=p.post_process_object_detection(m(**p(images=T,return_tensors="pt")),target_sizes=[t.shape[:2] for t in T],threshold=.3)
        B=[]
        for x,q in zip(xs,r):
            for s,l,b in zip(q["scores"],q["labels"],q["boxes"]):
                if l==0:
                    b=b.numpy();cut=(b[0]<3 and x>0) or (b[2]>tl-3 and x<xs[-1])
                    B.append([b[0]+x,b[1]+y0,b[2]+x,b[3]+y0,float(s)*(.4 if cut else 1)])
        B=sorted(B,key=lambda b:-b[4]);K=[]
        for b in B:
            if all((max(0,min(b[2],k[2])-max(b[0],k[0]))*max(0,min(b[3],k[3])-max(b[1],k[1])))/(min((b[2]-b[0])*(b[3]-b[1]),(k[2]-k[0])*(k[3]-k[1])))<.75 for k in K):K.append(b)
        R=[]
        for b in K:
            h,w=b[3]-b[1],b[2]-b[0];q=f[int(b[1]+.18*h):int(b[1]+.45*h)+1,int(b[0]+.25*w):int(b[0]+.75*w)+1].reshape(-1,3).astype(int)
            if len(q)<6:continue
            Bc,G,Rr=q.T;R.append([round(float(z),1) for z in b[:4]]+[round(b[4],2)]+[round(float(z.mean()),2) for z in((Rr>G+35)&(Rr>Bc+15),(Bc>Rr+25)&(Bc>120),(Rr>130)&(G>150)&(Bc<110),(G>Rr+60)&(G>Bc+25)&(G>120))])
        o.append([round(i/fps,4),R])
    i+=1
json.dump(o,open(out,"w"));print(len(o),"frames",np.mean([len(r) for _,r in o]).round(1),"people each")
