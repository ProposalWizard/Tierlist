"""One man outlined by hand hints (people.py missed him). sam1.py <i> <x0,y0,x1,y1> "+x,y -x,y ..." (people.jpg pixels, 1500 wide) -> mask/raw/<i>.png; takes his pixels off everybody else. Then refine.py."""
import cv2,json,sys,os,shutil,glob,numpy as np,onnxruntime as ort
up=cv2.imread('up.png');H,W=up.shape[:2];k=W/1500;os.makedirs('mask/raw',exist_ok=True);n=len(json.load(open('auto.json')))
for j in range(n):
    if not os.path.exists(f'mask/raw/{j}.png'):shutil.copy(f'mask/{j}_all.png',f'mask/raw/{j}.png')
i=int(sys.argv[1]);b=np.array([float(v)*k for v in sys.argv[2].split(',')]);P=[(1 if q[0]=='+' else 0,*[float(v)*k for v in q[1:].split(',')]) for q in sys.argv[3].split()]
S=int(min(max(b[2]-b[0],b[3]-b[1])*1.08,H,W));X=int(np.clip((b[0]+b[2])/2-S/2,0,W-S));Y=int(np.clip((b[1]+b[3])/2-S/2,0,H-S))
E=ort.InferenceSession('m/vision_encoder.onnx');D=ort.InferenceSession('m/prompt_encoder_mask_decoder.onnx')
c=cv2.resize(up[Y:Y+S,X:X+S,::-1],(1024,1024),interpolation=3).astype(np.float32)/255;e=E.run(None,{'pixel_values':((c-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1)[None].astype(np.float32)})
z=np.array([[(x-X)/S*1024,(y-Y)/S*1024] for _,x,y in P],np.float32)[None,None];q=((b.reshape(2,2)-[X,Y])/S*1024).reshape(1,1,4).astype(np.float32)
r=D.run(None,{'input_points':z,'input_labels':np.array([[[l for l,_,_ in P]]],np.int64),'input_boxes':q,**{f'image_embeddings.{t}':e[t] for t in range(3)}});g=int(r[0][0,0].argmax());print('score',r[0][0,0].round(2))
m=np.zeros((H,W),np.uint8);m[Y:Y+S,X:X+S]=(cv2.resize(r[1][0,0][g],(S,S),interpolation=3)>0)*np.uint8(255);cv2.imwrite(f'mask/raw/{i}.png',m)
if '--under' not in sys.argv:
    for j in range(n):
        if j!=i:t=cv2.imread(f'mask/raw/{j}.png',0);t[m>0]=0;cv2.imwrite(f'mask/raw/{j}.png',t)
v=(up*.4).astype(np.uint8);v[m>0]=up[m>0];cv2.imwrite('sam1.jpg',cv2.resize(v[Y:Y+S,X:X+S],(700,700),interpolation=3))
