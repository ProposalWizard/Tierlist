"""Harry, 2 Jan: "we need to increase ctr by landing the promises of the title and thumb". The film names who made the mistakes (Mainoo is number 5), so he is on the thumbnail. Run in a folder with cut/."""
import os
import numpy as np
__file__=os.path.abspath(__file__);exec(open(os.path.dirname(__file__)+"/thumb_bri_energy.py").read().split('if __name__')[0])
q=np.array(Image.open("cut/p893.png").convert("RGBA"));q[:258,:485,3]=0;Image.fromarray(q).save("cut/p893b.png")
m=np.array(Image.open("cut/p425.png").convert("RGBA"));m[:505,:405,3]=0;Image.fromarray(m).save("cut/p425b.png")     # no raised fist, and the shoulder runs on behind Pochettino
def A():
    im=bg((255,255,255),(214,216,222),420,330);fade(im,"p425b",.74,275,182,.97,2000,2400,(250,0,1061,729),1.0)     # runs off the bottom: "why is mainoo floating" (Harry)
    k=470/360;man(im,"p893b",k,int(262-650*k),int(50-40*k));return im
def B():
    im=bg((255,255,255),(214,216,222),420,330);fade(im,"p893b",.6,440,90,.72,400,520,(485,0,960,729));k=490/420;man(im,"p425",k,int(258-684*k),int(45-21*k));return im
for n,f in(("m1",A),("m2",B)):
    im=f();words(im,"WHO'S TO","BLAME?",1030,225,410,340,130,210);im.save(n+".jpg",quality=93)
S=Image.new("RGB",(1300,500),(24,24,26))
for i,n in enumerate(("m1","m2")):
    v=Image.open(n+".jpg");S.paste(v.resize((640,360)),(i*655,0));S.paste(v.resize((210,118)),(i*655,370))
S.save("s.jpg",quality=93)
