"""Harry, 2 Jan, after the 4-2: "let's show an image of Bruno behind the poch with the energy bar". Sad Bruno faded behind, one empty battery over his head, the live thumbnail's Pochettino and words. Run in a folder with cut/."""
import os
import numpy as np
__file__=os.path.abspath(__file__);exec(open(os.path.dirname(__file__)+"/thumb_bri_energy.py").read().split('if __name__')[0])
q=np.array(Image.open("cut/p893.png").convert("RGBA"));q[:258,:485,3]=0;Image.fromarray(q).save("cut/p893b.png")
im=bg((255,255,255),(214,216,222),420,330)
fade(im,"p170",1.56,430,128,.68,490,695,(440,0,740,729));battery(im,524,42,165,74,.13,(222,26,38))
k=470/360;man(im,"p893b",k,int(262-650*k),int(50-40*k));words(im,"WHO'S TO","BLAME?",1030,225,410,340,130,210);im.save("b1.jpg",quality=93)
S=Image.new("RGB",(1180,540),(24,24,26));S.paste(im.resize((960,540)),(0,0));S.paste(im.resize((210,118)),(965,10));S.save("s.jpg")
