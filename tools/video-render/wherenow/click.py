"""Add a missed piece to a man's outline: click.py <i> <x> <y> [<x> <y> ...] (people.jpg pixels, 1500 wide). Several clicks = several pieces. Then run refine.py again."""
import cv2,json,sys,numpy as np,onnxruntime as ort
A=json.load(open('auto.json'));up=cv2.imread('up.png');H,W=up.shape[:2];k=W/1500;E=ort.InferenceSession('m/vision_encoder.onnx');D=ort.InferenceSession('m/prompt_encoder_mask_decoder.onnx')
a=[v.split(',') for v in sys.argv[1:]]                       # i,x,y
raw=lambda i:cv2.imread(f'mask/raw/{i}.png',0)
for i,x,y in a:
    i=int(i);x,y=float(x)*k,float(y)*k;S=min(int(6.5*A[i]['face'][3]),H,W);X=int(np.clip(x-S/2,0,W-S));Y=int(np.clip(y-S/2,0,H-S))
    c=cv2.resize(up[Y:Y+S,X:X+S,::-1],(1024,1024),interpolation=3).astype(np.float32)/255;e=E.run(None,{'pixel_values':((c-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1)[None].astype(np.float32)})
    z=np.array([[[[(x-X)/S*1024,(y-Y)/S*1024]]]],np.float32);r=D.run(None,{'input_points':z,'input_labels':np.ones((1,1,1),np.int64),'input_boxes':np.zeros((1,0,4),np.float32),**{f'image_embeddings.{t}':e[t] for t in range(3)}})
    oth=np.zeros((H,W),bool)
    for j in range(len(A)):
        if j!=i:oth|=raw(j)>127
    B=[(cv2.resize(r[1][0,0][g],(S,S),interpolation=3)>0) for g in range(3)];fr=[1-(b&oth[Y:Y+S,X:X+S]).sum()/max(b.sum(),1) for b in B];q=[r[0][0,0][g]*fr[g]**2 for g in range(3)];g=int(np.argmax(q));g=max([u for u in range(3) if q[u]>q[g]-.12],key=lambda u:(B[u]&~oth[Y:Y+S,X:X+S]).sum())
    m=raw(i);t=B[g]&~oth[Y:Y+S,X:X+S];s=m[Y:Y+S,X:X+S];s[t]=255;cv2.imwrite(f'mask/raw/{i}.png',m);print(i,'added',int(t.sum()),'score',round(float(r[0][0,0][g]),2),'free',round(float(fr[g]),2))
