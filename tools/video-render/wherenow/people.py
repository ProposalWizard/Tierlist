"""Find every player by himself (no hand-placed points). Run in the work folder: python3 -I people.py [n=11]
Writes auto.json (one entry a man, left to right: box, joints) and mask/<i>_all.png, mask/<i>_head.png, mask/<i>_cloth.png, plus people.jpg to check by eye.
Free models: RT-DETR (find people), ViTPose (joints), SAM (outline), SegFormer (hair/face/clothes)."""
import sys,json,os,torch,cv2,numpy as np,onnxruntime as ort
from transformers import AutoImageProcessor,RTDetrForObjectDetection,VitPoseForPoseEstimation,SegformerForSemanticSegmentation
R='/home/user/Tierlist/.recordings/openedit/hum/';n=int(sys.argv[1]) if len(sys.argv)>1 else 11;torch.set_num_threads(4);torch.set_grad_enabled(False)
up=cv2.imread('up.png');H,W=up.shape[:2];rgb=up[:,:,::-1].copy();s=1600/W;sm=cv2.resize(rgb,None,fx=s,fy=s,interpolation=3)
p=AutoImageProcessor.from_pretrained(R+'rtdetr_r50vd');m=RTDetrForObjectDetection.from_pretrained(R+'rtdetr_r50vd').eval()
r=p.post_process_object_detection(m(**p(images=sm,return_tensors='pt')),target_sizes=[sm.shape[:2]],threshold=.3)[0]
B=[(b/s).tolist() for b,l,c in zip(r['boxes'],r['labels'],r['scores']) if m.config.id2label[int(l)]=='person'];B=sorted(B,key=lambda b:-(b[3]-b[1])*(b[2]-b[0]));K=[]
y=cv2.FaceDetectorYN.create('/home/user/Tierlist/.recordings/wn/yunet.onnx','',(sm.shape[1],sm.shape[0]),.55);f=y.detect(sm[:,:,::-1].copy())[1][:,:4]/s   # one man a face
md=np.median(np.sort(f[:,2])[::-1][:n]);f=f[(f[:,2]>md*.6)&(f[:,2]<md*1.6)];f=f[np.argsort(-f[:,2])][:n];f=f[np.argsort(f[:,0]+f[:,2]/2)];print('faces',len(f))
for x,yy,w,h in f:
    cx=x+w/2;c=[b for b in B if b[0]+.12*(b[2]-b[0])<cx<b[2]-.12*(b[2]-b[0]) and -.2*h<yy-b[1]<1.1*h and (b[3]-b[1])>5*h]
    K.append(min(c,key=lambda b:abs((b[0]+b[2])/2-cx)) if c else [max(cx-2.3*w,0),max(yy-.45*h,0),min(cx+2.3*w,W-1),min(yy+8.6*h,H-1)])
def pose(K):
    bx=np.array([[b[0],b[1],b[2]-b[0],b[3]-b[1]] for b in K],np.float32);r=p.post_process_pose_estimation(m(**p(rgb,boxes=[bx],return_tensors='pt')),boxes=[bx])[0]
    return [np.c_[q['keypoints'].numpy(),q['scores'].numpy()] for q in r]
p=AutoImageProcessor.from_pretrained(R+'vitpose-base-simple');m=VitPoseForPoseEstimation.from_pretrained(R+'vitpose-base-simple').eval()
J=pose(K);bad=[i for i,(x,yy,w,h) in enumerate(f) if np.hypot(J[i][0,0]-x-w/2,J[i][0,1]-yy-h*.55)>w*.6]       # joints jumped to the man in front: ask again with a slim box
if bad:
    for i in bad:x,yy,w,h=f[i];K[i]=[max(x+w/2-1.9*w,0),max(yy-.45*h,0),min(x+w/2+1.9*w,W-1),min(K[i][3],H-1)]
    for i,j in zip(bad,pose([K[i] for i in bad])):J[i]=j;print('again',i,'off by',round(float(np.hypot(j[0,0]-f[i][0]-f[i][2]/2,j[0,1]-f[i][1]-f[i][3]*.55)/f[i][2]),2),flush=True)
E=ort.InferenceSession('m/vision_encoder.onnx');D=ort.InferenceSession('m/prompt_encoder_mask_decoder.onnx')
front=lambda i:min(J[i][15:17,1].max(),K[i][3])          # lower boots = nearer the camera
A=[None]*len(K);taken=np.zeros((H,W),bool);O=sorted(range(len(K)),key=lambda i:-front(i)) if '--order' not in sys.argv else [int(v) for v in sys.argv[sys.argv.index('--order')+1].split(',')]
sp=AutoImageProcessor.from_pretrained(R+'segformer_b2_clothes');sg=SegformerForSemanticSegmentation.from_pretrained(R+'segformer_b2_clothes').eval()
free=lambda q:0<=q[1]<H and 0<=q[0]<W and not taken[int(q[1]),int(q[0])]
for i in O:                                  # front men first; those behind get what is left
    b,j=K[i],J[i];S=int(min(max(b[2]-b[0],b[3]-b[1])*1.08,H,W));X=int(np.clip((b[0]+b[2])/2-S/2,0,W-S));Y=int(np.clip((b[1]+b[3])/2-S/2,0,H-S))
    c=cv2.resize(rgb[Y:Y+S,X:X+S],(1024,1024),interpolation=3).astype(np.float32)/255;e=E.run(None,{'pixel_values':((c-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1)[None].astype(np.float32)})
    def ask(P,box,N=[]):
        z=(np.array(P+N,np.float32).reshape(-1,2)-[X,Y])/S*1024;l=np.array([1]*len(P)+[0]*len(N),np.int64);q=((np.array(b,np.float32).reshape(2,2)-[X,Y])/S*1024).reshape(1,1,4) if box else np.zeros((1,0,4))
        r=D.run(None,{'input_points':z[None,None].astype(np.float32),'input_labels':l[None,None],'input_boxes':q.astype(np.float32),**{f'image_embeddings.{t}':e[t] for t in range(3)}});g=int(r[0][0,0].argmax());return cv2.resize(r[1][0,0][g],(S,S),interpolation=3),float(r[0][0,0][g])
    sh,hp=(j[5,:2]+j[6,:2])/2,(j[11,:2]+j[12,:2])/2;ch=[q for q in (sh*.75+hp*.25,sh*.9+hp*.1,j[5,:2]*.6+sh*.4,j[6,:2]*.6+sh*.4) if free(q)][:1] or [j[0,:2]]
    m,q=ask(ch,True);a=np.zeros((H,W),bool);a[Y:Y+S,X:X+S]=m>0;a&=~taken
    if taken[int(b[1]):int(b[3]),int(b[0]):int(b[2])].mean()>.08:      # behind somebody: his legs may be cut off from the rest
        for u,v in((11,13),(12,14),(13,15),(14,16)):
            z=(j[u,:2]+j[v,:2])/2
            if min(j[u,2],j[v,2])>.5 and free(z) and not a[int(z[1]),int(z[0])] and b[0]<z[0]<b[2]:
                m2,q2=ask([z],False);t=np.zeros((H,W),bool);t[Y:Y+S,X:X+S]=m2>0;t&=~taken
                if q2>.7 and t.sum()<a.sum()*.5:a|=t;print('  leg',u,round(q2,2))
    a=cv2.morphologyEx(a.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9)));_,L,st,_=cv2.connectedComponentsWithStats(1-a)
    a|=np.isin(L,[t for t in range(1,len(st)) if st[t,4]<900]).astype(np.uint8);_,L,st,_=cv2.connectedComponentsWithStats(a);a=np.isin(L,[t for t in range(1,len(st)) if st[t,4]>400])&~taken
    A[i]=a;taken|=a;print(i,'iou',round(q,2),int(a.sum()),flush=True)
F=A;json.dump([dict(box=[round(float(v)) for v in K[i]],joints=J[i].astype(float).round(2).tolist(),front=float(front(i)),face=[round(float(v)) for v in f[i]]) for i in range(len(K))],open('auto.json','w'))
COL=[tuple(int(v) for v in cv2.cvtColor(np.uint8([[[i*180//len(K),230,255]]]),54)[0,0]) for i in range(len(K))];V=(up*.45).astype(np.uint8)
for i in range(len(K)):
    a=A[i].astype(np.uint8);cv2.imwrite(f'mask/{i}_all.png',a*255)
    b=K[i];x0,y0,x1,y1=[int(v) for v in(max(b[0]-20,0),max(b[1]-20,0),min(b[2]+20,W),min(b[3]+20,H))];c=rgb[y0:y1,x0:x1].copy();c[a[y0:y1,x0:x1]==0]=127
    o=sg(**sp(images=c,return_tensors='pt')).logits;o=torch.nn.functional.interpolate(o,size=c.shape[:2],mode='bilinear')[0].argmax(0).numpy()
    for q,ids in(('head',(1,2,3,11)),('up',(4,7,17)),('low',(5,6,8)),('skin',(12,13,14,15)),('shoe',(9,10))):
        t=np.zeros((H,W),np.uint8);t[y0:y1,x0:x1]=np.isin(o,ids)*255;cv2.imwrite(f'mask/{i}_{q}.png',t&(a*255))
    w=a>0;V[w]=(V[w]+np.array(COL[i])*.45).astype(np.uint8);h=cv2.imread(f'mask/{i}_head.png',0)>0;V[h]=(up[h]*.6+100).astype(np.uint8);cv2.putText(V,str(i),(int(J[i][0,0])-20,int(b[1])-10),0,3,(255,255,255),8)
cv2.imwrite('people.jpg',cv2.resize(V,(1500,int(H*1500/W)),interpolation=3))
