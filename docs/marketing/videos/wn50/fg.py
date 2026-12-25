# whole-group outline per team -> comp/<team>_fg.png (its own process: the model needs ~10 GB)
import sys,os,cv2,numpy as np
from PIL import Image
from rembg import new_session
B='/home/user/Tierlist/.recordings/wn50/';S=None
for k in sys.argv[1:]:
    o=B+f'comp/{k}_fg.png'
    if os.path.exists(o): continue
    S=S or new_session('birefnet-general');M=cv2.imread(B+f'master/{k}.png');cv2.imwrite(o,np.asarray(S.predict(Image.fromarray(cv2.resize(M,(1024,1024),interpolation=3)[...,::-1]))[0]));print(k,flush=True)
