import sys,torch,soundfile as sf,numpy as np
x,sr=sf.read('in.wav',dtype='float32')
if sys.argv[1]=='mdx':
    import onnxruntime as o;s=o.InferenceSession('voc.onnx');n,h,F,T=7680,1024,3072,256;w=torch.hann_window(n);C=h*(T-1);tr=n//2;gen=C-2*tr;X=torch.tensor(x.T);L=X.shape[1];pad=gen-L%gen;X=torch.cat([torch.zeros(2,tr),X,torch.zeros(2,pad+tr)],1);out=[]
    def f(y): z=torch.view_as_real(torch.stft(y,n,h,window=w,center=True,return_complex=True)).permute(0,3,1,2).reshape(1,4,n//2+1,T);return z[:,:,:F]
    i=0
    while i<L+pad:
        z=f(X[:,i:i+C]);p=(torch.tensor(s.run(None,{'input':z.numpy()})[0])-torch.tensor(s.run(None,{'input':(-z).numpy()})[0]))/2;p=torch.cat([p,torch.zeros(1,4,n//2+1-F,T)],2).reshape(2,2,n//2+1,T).permute(0,2,3,1).contiguous();y=torch.istft(torch.view_as_complex(p),n,h,window=w,center=True,length=C);out.append(y[:,tr:-tr]);i+=gen
    v=torch.cat(out,1)[:,:L]*1.021
else:
    from demucs.pretrained import get_model;from demucs.apply import apply_model
    torch.set_num_threads(3);m=get_model(sys.argv[1]);X=torch.tensor(x.T);r=X.mean(0);mu,sd=r.mean(),r.std();v=(apply_model(m,((X-mu)/sd)[None],shifts=int(sys.argv[2]),overlap=.5)[0][m.sources.index('vocals')]*sd+mu)
sf.write(sys.argv[1]+'.wav',v.numpy().T,sr)
