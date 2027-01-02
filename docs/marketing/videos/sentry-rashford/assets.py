# the United fan for the talk: the back of a red shirt out of our own 3D short 666, cut out once
import cv2,numpy as np
from PIL import Image
from rembg import remove,new_session
O='/home/user/Tierlist/.recordings/sentry/';c=cv2.VideoCapture(O+'dl/r666.mp4');c.set(cv2.CAP_PROP_POS_MSEC,300);f=c.read()[1][620:1400]
o=remove(Image.fromarray(f[:,:,::-1]),session=new_session('isnet-general-use'),post_process_mask=True);a=np.array(o.split()[3]);n,l,s,_=cv2.connectedComponentsWithStats((a>40).astype(np.uint8));a[l!=1+np.argmax(s[1:,4])]=0;o.putalpha(Image.fromarray(a));o=o.crop(o.getbbox());o.save(O+'fan.png');print(o.size)
