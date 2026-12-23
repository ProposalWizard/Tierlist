"""Cut every shirt, shorts and sock out of a line-up photo. Points are in source-photo pixels (points.json). Run inside the work folder."""
import json,sys,os,numpy as np,cv2,onnxruntime as ort
P=json.load(open(sys.argv[1]));only=sys.argv[2:];UP=4
im=cv2.imread('up.png' if os.path.exists('up.png') else 'src4.png')[:,:,::-1];H,W=im.shape[:2];os.makedirs('mask',exist_ok=True)
E=ort.InferenceSession('m/vision_encoder.onnx');D=ort.InferenceSession('m/prompt_encoder_mask_decoder.onnx')
allp=[(k,tuple(p)) for k,v in P.items() for p in v['pos']]
for k,v in P.items():
    if only and k not in only:continue
    pts=np.array(v['pos'],float);x0,y0=pts.min(0);x1,y1=pts.max(0);pad=v.get('pad',70);S=max(x1-x0,y1-y0)+2*pad;cx,cy=(x0+x1)/2,(y0+y1)/2
    X=int(np.clip(cx-S/2,0,max(0,W/UP-S)));Y=int(np.clip(cy-S/2,0,max(0,H/UP-S)));S=int(min(S,H/UP))
    c=im[Y*UP:(Y+S)*UP,X*UP:(X+S)*UP];c=cv2.resize(c,(1024,1024),interpolation=cv2.INTER_AREA).astype(np.float32)/255
    c=((c-[.485,.456,.406])/[.229,.224,.225]).transpose(2,0,1)[None].astype(np.float32)
    emb=E.run(None,{'pixel_values':c})
    neg=[p for q,p in allp if q!=k and X<p[0]<X+S and Y<p[1]<Y+S and not(v.get('whole') and q.split('_')[0]==k.split('_')[0])]+[tuple(p) for p in v.get('neg',[])]
    pp=[tuple(p) for p in v['pos']]+neg;lab=[1]*len(v['pos'])+[0]*len(neg)
    q=(np.array(pp,np.float32)-[X,Y])/S*1024
    r=D.run(None,{'input_points':q[None,None].astype(np.float32),'input_labels':np.array(lab,np.int64)[None,None],'input_boxes':np.zeros((1,0,4),np.float32),**{f'image_embeddings.{i}':emb[i] for i in range(3)}})
    iou=r[0][0,0];ms=r[1][0,0];i=int(iou.argmax());m=cv2.resize(ms[i],(S*UP,S*UP),interpolation=cv2.INTER_CUBIC)
    full=np.zeros((H,W),np.uint8);a=np.clip(m*60+128,0,255).astype(np.uint8);h,w=full[Y*UP:(Y+S)*UP,X*UP:(X+S)*UP].shape;full[Y*UP:Y*UP+h,X*UP:X*UP+w]=a[:h,:w]
    cv2.imwrite(f'mask/{k}.png',full);print(k,round(float(iou[i]),2),int((full>127).sum()/16),flush=True)
