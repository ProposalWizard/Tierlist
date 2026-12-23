import cv2,numpy as np
o=cv2.imread('up.png').astype(np.float32);im=o.copy()
for k in ['mun','rma','flu','ahl','ars','ret','fen','che','cry','fla','sje']:im+=cv2.imread(f'full/{k}_b.png').astype(np.float32)-o
cv2.imwrite('final.png',np.clip(im,0,255).astype(np.uint8))
