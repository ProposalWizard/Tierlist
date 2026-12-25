# every move (public/star/anims3d football + mocap) sampled 30 times a second -> clips.npz. Run once, normal python, on a body that has them merged on.
import json,struct,sys,numpy as np
def main(src,out):
    raw=open(src,'rb').read();n=struct.unpack('<I',raw[12:16])[0];j=json.loads(raw[20:20+n]);bs=20+n+8
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];k={'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']];assert a['componentType']==5126
        return np.frombuffer(raw,np.float32,a['count']*k,bs+v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,k)
    Z={};bones=None;info={}
    for an in j['animations']:
        R={};T=None;d=0
        for c in an['channels']:
            nm=j['nodes'][c['target']['node']]['name'];s=an['samplers'][c['sampler']];t=acc(s['input'])[:,0];v=acc(s['output']);d=max(d,t[-1])
            if c['target']['path']=='rotation': R[nm]=(t,v)
            elif c['target']['path']=='translation' and nm=='Hips': T=(t,v)
        F=max(2,int(round(d*30))+1);tt=np.linspace(0,d,F);B=sorted(R)
        if bones is None: bones=B
        q=np.zeros((F,len(bones),4),np.float32);q[...,3]=1
        for i,b in enumerate(bones):
            if b not in R: continue
            t,v=R[b];v=v.copy()
            for k in range(1,len(v)):
                if (v[k]*v[k-1]).sum()<0: v[k]*=-1
            o=np.stack([np.interp(tt,t,v[:,k]) for k in range(4)],1);q[:,i]=o/np.linalg.norm(o,axis=1,keepdims=True)
        h=np.stack([np.interp(tt,T[0],T[1][:,k]) for k in range(3)],1) if T else np.zeros((F,3))
        nm=an['name'].replace(':','_');Z['q_'+nm]=q;Z['h_'+nm]=h.astype(np.float32);info[nm]=[round(float(d),2),[round(float(x),2) for x in h[0]],[round(float(x),2) for x in h[-1]],round(float(h[:,1].min()),2),round(float(h[:,1].max()),2)]
    Z['bones']=np.array(bones);np.savez_compressed(out,**Z);print(len(info),'moves',bones)
    for k,v in info.items(): print(k,*v)
main(*sys.argv[1:3])
