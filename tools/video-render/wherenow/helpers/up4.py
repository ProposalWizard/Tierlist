"""up4.py in.jpg out.png : 4x sharper copy (RealESRGAN, free), 80/20 with a plain enlargement"""
import numpy as np,cv2,sys,onnxruntime as ort
im=cv2.imread(sys.argv[1])[:,:,::-1].astype(np.float32)/255;H,W=im.shape[:2];o=ort.SessionOptions();o.intra_op_num_threads=4
s=ort.InferenceSession('mu17/m/esr.onnx',o,providers=['CPUExecutionProvider']);n=s.get_inputs()[0];P=16;S=96;p=np.pad(im,((P,P+S),(P,P+S),(0,0)),'reflect');out=np.zeros((H*4+400,W*4+400,3),np.float32)
for y in range(0,H,S):
    for x in range(0,W,S):r=s.run(None,{n.name:p[y:y+128,x:x+128].transpose(2,0,1)[None]})[0][0].transpose(1,2,0);out[y*4:y*4+S*4,x*4:x*4+S*4]=r[P*4:(P+S)*4,P*4:(P+S)*4]
    print(y,H,flush=True)
out=np.clip(out[:H*4,:W*4],0,1);lz=np.clip(cv2.resize(im,(W*4,H*4),interpolation=4),0,1);cv2.imwrite(sys.argv[2],((out*.8+lz*.2)[:,:,::-1]*255).astype(np.uint8));print('DONE')
