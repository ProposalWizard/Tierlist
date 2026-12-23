"""Outline of one man inside an AI-edited crop. person.py <k> x0,y0,x1,y1 px,py px,py ... [-px,-py] -> ref/<k>_P.png (points in source-photo pixels; n: = not him)"""
import sys,numpy as np,cv2,onnxruntime as ort
k=sys.argv[1];x0,y0,x1,y1=map(int,sys.argv[2].split(','));N=np.load(f'ref/{k}_N.npy');h,w=N.shape[:2]
pos=[];neg=[]
for a in sys.argv[3:]:
    l=neg if a[0]=='n' else pos;l.append(tuple(map(float,a.lstrip('n:').split(','))))
c=cv2.resize(N[:,:,::-1],(1024,1024),interpolation=cv2.INTER_AREA).astype(np.float32)/255;c=((c-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1)[None].astype(np.float32)
emb=ort.InferenceSession('m/vision_encoder.onnx').run(None,{'pixel_values':c});D=ort.InferenceSession('m/prompt_encoder_mask_decoder.onnx')
q=(np.array(pos+neg,np.float32)-[x0,y0])/[x1-x0,y1-y0]*1024
r=D.run(None,{'input_points':q[None,None].astype(np.float32),'input_labels':np.array([1]*len(pos)+[0]*len(neg),np.int64)[None,None],'input_boxes':np.zeros((1,0,4),np.float32),**{f'image_embeddings.{i}':emb[i] for i in range(3)}})
i=int(r[0][0,0].argmax());m=cv2.resize(r[1][0,0][i],(w,h),interpolation=cv2.INTER_CUBIC)>0;print(r[0][0,0].round(2))
cv2.imwrite(f'ref/{k}_P.png',m.astype(np.uint8)*255);v=N.copy();v[m]=(v[m]*.5+[0,0,128]).astype(np.uint8);cv2.imwrite('ref/k.jpg',v)
