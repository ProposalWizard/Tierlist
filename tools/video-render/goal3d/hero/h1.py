import json,sys,struct,io,numpy as np
S=(__import__('os').environ.get('HERO','/home/user/Tierlist/.recordings/goal3d/hero/')+'work/');sys.path.insert(0,S)
from ras import *
from PIL import Image
d=json.load(open(S+'hero.json'));A=lambda k:np.array(d[k]['a'],float).reshape(-1,d[k]['s'])
P,UV,Q=A('position'),A('uv'),A('_part')[:,0].astype(int);F=np.array(d['index']).reshape(-1,3);pn=[d['parts'][q] for q in Q];nm=np.array(pn)
b=open('/home/user/Tierlist/public/star/human3d/human.glb','rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);off=20+n+8
m=j['materials'][0];print(m);t=j['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']];im=j['images'][t.get('source',t.get('extensions',{}).get('EXT_texture_webp',{}).get('source'))];v=j['bufferViews'][im['bufferView']];tex=np.array(Image.open(io.BytesIO(b[off+v.get('byteOffset',0):off+v.get('byteOffset',0)+v['byteLength']])).convert('RGB'));print(tex.shape);Image.fromarray(tex).save(S+'skin0.png')
keep=np.isin(nm[F[:,0]],['skin.head','skin.neck','skin.torso','eyes','teeth','brows.mh']);G=F[keep]
N=normals(P,F);sc=4000;X=np.stack([ (P[:,0])*sc+500,(1.72-P[:,1])*sc+500,P[:,2]],1)
Z,I,B=raster(X,G,1000,1000);img=np.full((1000,1000,3),60.)
T=G[I];uv=(UV[T]*B[...,None]).sum(2);no=(N[T]*B[...,None]).sum(2);l=np.clip(no@np.array([.2,.3,.93]),.15,1)[...,None]
tx=tex[np.clip((uv[...,1]*tex.shape[0]).astype(int),0,tex.shape[0]-1),np.clip((uv[...,0]*tex.shape[1]).astype(int),0,tex.shape[1]-1)].astype(float)
part=nm[T[...,0]];C=A('color');ec=(C[T]*B[...,None]).sum(2)**.45*255
tx[part=='eyes']=ec[part=='eyes'];tx[part=='brows.mh']=30;img=np.where((I>=0)[...,None],tx*l,img);Image.fromarray(img.clip(0,255).astype('uint8')).save(S+'front0.png')
np.savez(S+'mesh.npz',P=P,UV=UV,F=F,nm=nm,G=G,I=I,B=B,N=N)
