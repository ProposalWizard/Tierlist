# Higgsfield hands back every edit as 4:3 (2352x1760) however the photo was shaped, so a wide photo comes back squeezed sideways and the head looks too thin.
# This stretches each edited picture back to its source photo's shape: python3 unsqueeze.py <key> [<key>...]   (reads src/<key>.jpg and hfout/<key>.png)
# The squeezed original is kept in hfout_squeezed/. Run it BEFORE cut3.py. Skips a picture whose shape already matches (within 3%).
import os,sys,shutil
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__));os.makedirs(H+'/hfout_squeezed',exist_ok=True)
for k in sys.argv[1:]:
    s=Image.open(f'{H}/src/{k}.jpg');h=Image.open(f'{H}/hfout/{k}.png');want=h.height*s.width/s.height
    if abs(want-h.width)/h.width<.03:print(k,'shape already right');continue
    if not os.path.exists(f'{H}/hfout_squeezed/{k}.png'):shutil.copy(f'{H}/hfout/{k}.png',f'{H}/hfout_squeezed/{k}.png')
    h.resize((round(want),h.height),Image.LANCZOS).save(f'{H}/hfout/{k}.png');print(k,h.size,'->',(round(want),h.height))
