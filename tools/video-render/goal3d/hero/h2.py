import sys;import numpy as np,mediapipe as mp
from mediapipe.tasks import python as Pt
from mediapipe.tasks.python import vision as V
from PIL import Image,ImageDraw
S=(__import__('os').environ.get('HERO','/home/user/Tierlist/.recordings/goal3d/hero/')+'work/')
d=V.FaceLandmarker.create_from_options(V.FaceLandmarkerOptions(base_options=Pt.BaseOptions(model_asset_path=S+'fl.task'),min_face_detection_confidence=.2))
im=Image.open(S+'front0.png').convert('RGB');r=d.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=np.array(im)));p=np.array([[q.x*1000,q.y*1000,q.z*1000] for q in r.face_landmarks[0]]);np.save(S+'lm_mesh.npy',p)
g=ImageDraw.Draw(im)
for x,y,_ in p:g.ellipse((x-2,y-2,x+2,y+2),fill=(0,255,0))
w=Image.new('RGB',(2100,1000));w.paste(im,(0,0))
z=np.load(S+'lm_'+(sys.argv[1] if len(sys.argv)>1 else 'd4')+'_0.npz');q=Image.open(S+'im/'+(sys.argv[1] if len(sys.argv)>1 else 'd4')).convert('RGB').crop(tuple(z['c']));g=ImageDraw.Draw(q)
for x,y,_ in z['p']:g.ellipse((x-1,y-1,x+1,y+1),fill=(0,255,0))
w.paste(q.crop((370,0,730,500)).resize((720,1000)),(1000,0));w.save(S+'lm.jpg',quality=90)
