import sys,numpy as np,mediapipe as mp
from mediapipe.tasks import python as P
from mediapipe.tasks.python import vision as V
from PIL import Image
S=(__import__('os').environ.get('HERO','/home/user/Tierlist/.recordings/goal3d/hero/')+'work/')
d=V.FaceLandmarker.create_from_options(V.FaceLandmarkerOptions(base_options=P.BaseOptions(model_asset_path=S+'fl.task'),output_facial_transformation_matrixes=True,num_faces=3,min_face_detection_confidence=.3))
import json,os
for n,c in json.load(open(S+'photos.json')) if os.path.exists(S+'photos.json') else (('d4',(1000,0,2048,1010)),('d6',(1000,0,2048,1010)),('d12',(400,0,1250,600)),('d14',(600,0,1600,700)),('d17',(800,0,1500,800)),('d18',(300,0,1000,700))):
    im=Image.open(S+'im/'+n).convert('RGB').crop(c);r=d.detect(mp.Image(image_format=mp.ImageFormat.SRGB,data=np.array(im)))
    for i,f in enumerate(r.face_landmarks):
        p=np.array([[q.x*im.width,q.y*im.height,q.z*im.width] for q in f]);M=np.array(r.facial_transformation_matrixes[i]);R=M[:3,:3]/np.cbrt(np.linalg.det(M[:3,:3]))
        print(n,i,'yaw',round(float(np.degrees(np.arctan2(R[0,2],R[2,2]))),1),'pitch',round(float(np.degrees(np.arcsin(-R[1,2]))),1),'box',p[:,:2].min(0).round(),p[:,:2].max(0).round());np.savez(S+f'lm_{n}_{i}.npz',p=p,M=M,c=c)
