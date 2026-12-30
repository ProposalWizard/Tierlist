from PIL import Image
import cv2,numpy as np
for s in ['new','non','lea','top','leg']:
  for x in ['','-wide']: Image.open(f'bgpng/{s}{x}.png').convert('RGB').save(f'tool/bg/{s}{x}.webp',quality=80,method=6)
cv2.imwrite('t.jpg',np.hstack([cv2.resize(cv2.imread(f'bgpng/{s}.png'),(400,711)) for s in ['new','non','lea','top','leg']]))
