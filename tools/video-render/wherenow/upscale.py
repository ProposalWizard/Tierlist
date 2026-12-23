import numpy as np,cv2,onnxruntime as ort,time
im=cv2.imread('src.jpg')[:,:,::-1].astype(np.float32)/255;H,W=im.shape[:2]
o=ort.SessionOptions();o.intra_op_num_threads=4
s=ort.InferenceSession('m/esr.onnx',o,providers=['CPUExecutionProvider']);n=s.get_inputs()[0];print(n.shape,flush=True)
P=16;S=96;p=np.pad(im,((P,P+S),(P,P+S),(0,0)),'reflect');out=np.zeros((H*4+400,W*4+400,3),np.float32);t=time.time()
for y in range(0,H,S):
    for x in range(0,W,S):
        r=s.run(None,{n.name:p[y:y+128,x:x+128].transpose(2,0,1)[None]})[0][0].transpose(1,2,0)
        out[y*4:y*4+S*4,x*4:x*4+S*4]=r[P*4:(P+S)*4,P*4:(P+S)*4]
    print(y,round(time.time()-t),flush=True)
out=np.clip(out[:H*4,:W*4],0,1);lz=np.clip(cv2.resize(im,(W*4,H*4),interpolation=cv2.INTER_LANCZOS4),0,1)
cv2.imwrite('esr.png',(out[:,:,::-1]*255).astype(np.uint8));cv2.imwrite('up.png',((out*.75+lz*.25)[:,:,::-1]*255).astype(np.uint8));print('DONE')
