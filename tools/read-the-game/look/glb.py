"""Read a plain GLB's nodes and clips with numpy: world matrices of every named node at a time."""
import json, struct, numpy as np
CT={5126:(np.float32,1),5123:(np.uint16,65535),5122:(np.int16,32767),5121:(np.uint8,255),5120:(np.int8,127)}; NC={"SCALAR":1,"VEC3":3,"VEC4":4}
def quat(q):
    x,y,z,w=q/np.linalg.norm(q); return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
class Glb:
    def __init__(s,path):
        b=open(path,"rb").read(); n=struct.unpack("<I",b[12:16])[0]; s.j=json.loads(b[20:20+n]); s.bin=b[20+n+8:]; s.nodes=s.j["nodes"]; s.parent={c:i for i,x in enumerate(s.nodes) for c in x.get("children",[])}
        s.name={x.get("name"):i for i,x in enumerate(s.nodes)}; s.clips={a["name"]:a for a in s.j["animations"]}; s.extra=s.j["scenes"][0].get("extras",{}); s.cache={}
    def acc(s,i):
        if i in s.cache: return s.cache[i]
        a=s.j["accessors"][i]; v=s.j["bufferViews"][a["bufferView"]]; dt,mx=CT[a["componentType"]]; k=NC[a["type"]]; off=v.get("byteOffset",0)+a.get("byteOffset",0); st=v.get("byteStride")
        if st and st!=k*dt().itemsize: r=np.stack([np.frombuffer(s.bin,dt,k,off+st*q) for q in range(a["count"])]).astype(np.float64)
        else: r=np.frombuffer(s.bin,dt,a["count"]*k,off).reshape(-1,k).astype(np.float64)
        if a.get("normalized"): r=np.maximum(r/mx,-1)
        s.cache[i]=r; return r
    def dur(s,c): return max(s.acc(x["input"]).max() for x in s.clips[c]["samplers"])
    def local(s,c=None,t=0):
        L={i:[np.array(x.get("translation",[0,0,0]),float),np.array(x.get("rotation",[0,0,0,1]),float),np.array(x.get("scale",[1,1,1]),float)] for i,x in enumerate(s.nodes)}
        if c:
            a=s.clips[c]
            for ch in a["channels"]:
                sm=a["samplers"][ch["sampler"]]; T=s.acc(sm["input"])[:,0]; V=s.acc(sm["output"]); i=np.searchsorted(T,t); p=ch["target"]["path"]
                if i<=0: v=V[0]
                elif i>=len(T): v=V[-1]
                else:
                    f=(t-T[i-1])/(T[i]-T[i-1]); a0,a1=V[i-1],V[i]
                    if p=="rotation" and a0@a1<0: a1=-a1
                    v=a0*(1-f)+a1*f
                L[ch["target"]["node"]][{"translation":0,"rotation":1,"scale":2}[p]]=v
        return L
    def world(s,c=None,t=0):
        L=s.local(c,t); W={}
        def w(i):
            if i in W: return W[i]
            T,R,S=L[i]; m=np.eye(4); m[:3,:3]=quat(R)*S; m[:3,3]=T; W[i]=(w(s.parent[i])@m) if i in s.parent else m; return W[i]
        return {n:w(i) for n,i in s.name.items()}
