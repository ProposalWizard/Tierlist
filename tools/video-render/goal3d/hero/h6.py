"""evens his skin: the photos give light and dark and every fine detail, one tone gives the colour. Lips keep their own pink, hair goes near black. skin.json: tone, hairline"""
import sys;from h5 import *
t=np.load(S+'tex.npy').astype(np.float32);tone=np.array(SK['tone'],np.float32);tm=tone.mean();L=cv2.GaussianBlur(t,(0,0),.6).mean(2)
B=lambda q,s:cv2.GaussianBlur(q,(0,0),s)
lip=B((((XX-500)/43)**2+((Y-547)/31)**2<1).astype(np.float32),5);ey=B((((abs(XX-500)-52)/34)**2+((Y-355)/20)**2<1).astype(np.float32),5)
hl=np.interp(abs(XX-500),[0,40,70,88,105,130,160,190,282,292,320,500],[134,138,152,196,228,275,300,318,324,400,480,560]);hair=np.clip((hl-Y)/10+.5,0,1);hair=B(hair.astype(np.float32),4)
sk=((1-hair)>.9)&(lip<.05)&(ey<.05)&(Y<640);v=sk.astype(np.float32);low=B(L*v,34)/np.maximum(B(v,34),.02);ok=B(v,34)>.05;ref=np.median(low[sk]);low=np.where(ok,low,ref);det=np.clip(L/np.maximum(low,8),.35,1.9)
# forehead and lower cheeks are plain skin: light patches there come from the photo's lamps, so the middle-size light and dark is taken out and only the pores stay
pl=np.maximum(np.clip((298-Y)/18,0,1),np.clip((np.hypot((abs(XX-500)-105)/75,(Y-560)/110)<1).astype(np.float32),0,1));pl=B(pl.astype(np.float32),12);mid=B(det*v,7)/np.maximum(B(v,7),.03);mid=np.where(B(v,7)>.05,mid,1);det=det/np.clip(mid,.5,1.8)**(.88*pl)
nL=tm*np.clip(low/ref,.55,1.6)**(.36-.26*pl)*np.where(det>1,1+(det-1)*.7,det**1.05);ch=lambda q:tone*(q/tm)[...,None]**np.array([.92,1.06,1.16])
o=ch(nL);c2=t/np.maximum(L,6)[...,None];lc=np.array([1.36,.87,.76]);o=o*(1-lip[...,None])+(L/np.median(L[lip>.8])*tm*1.04)[...,None]*lc*lip[...,None]
e=ch(L*tm/ref*.95);o=o*(1-ey[...,None])+e*ey[...,None]
ng=np.random.default_rng(1).normal(size=(sz,sz)).astype(np.float32);ng=B(ng,1.5)*4+B(ng,5)*8;nk=ch(tm*.94*(1+.035*ng));edge=np.interp(XX,[200,240,300,360,440,500,560,640,700,760,800],[430,470,530,585,640,655,640,585,530,470,430]);k=np.clip((Y-edge)/28+.5,0,1);side=np.clip((abs(XX-500)-285)/20,0,1);k=np.maximum(k,side);k=B(k.astype(np.float32),7)[...,None];o=o*(1-k)+nk*k
hc=np.array([19,16,15.])*(1+.25*ng[...,None]);o=o*(1-hair[...,None]*.96)+hc*hair[...,None]*.96
o=o.clip(0,255).astype(np.uint8);np.save(S+'tex.npy',o);np.save(S+'tone.npy',tone);Image.fromarray(o).save(S+'tex.png');Image.fromarray(o).resize((1100,1100)).save(S+'tex.jpg');shot(o)
