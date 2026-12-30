import os,sys,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageEnhance
R='/home/user/Tierlist/.recordings/'; D=R+'thumbs/v55-slip-part2/round4/'; A=R+'v55-slip2/alaves/'
SRC={'sit':A+'341d4dc0-eb76-11f1-8090-899b04cabb99.jpg','fall':A+'29acba10-eb76-11f1-8090-899b04cabb99.jpg'}
F=lambda k,n:ImageFont.truetype(R+'fonts/'+{'b':'Poppins-ExtraBold.ttf','a':'Anton-Regular.ttf'}[k],n)
def cut(n):
    im=Image.open(D+n+'.png').convert('RGBA'); a=np.array(im); al=np.clip((a[...,3].astype(float)-30)*255/200,0,255); a[...,3]=al.astype('uint8'); im=Image.fromarray(a); return im.crop(im.split()[3].point(lambda v:255*(v>60)).getbbox())
def pop(im,s=1.12,c=1.12,b=1.05):
    al=im.split()[-1] if im.mode=='RGBA' else None; x=im.convert('RGB')
    x=ImageEnhance.Brightness(ImageEnhance.Contrast(ImageEnhance.Color(x).enhance(s)).enhance(c)).enhance(b).filter(ImageFilter.UnsharpMask(2.2,70,2))
    if al: x.putalpha(al)
    return x
def put(bg,L,h,cx,bottom,glow=None):
    L=L.resize((int(L.width*h/L.height),h),Image.LANCZOS); x=int(cx-L.width/2); y=int(bottom-h)
    sh=Image.new('RGBA',bg.size,(0,0,0,0)); g=Image.new('RGBA',L.size,(glow or (0,0,0))+(255,)); g.putalpha(L.split()[3].point(lambda v:int(v*(.8 if glow else .65)))); sh.paste(g,(x,y+(0 if glow else 8)),g); bg.alpha_composite(sh.filter(ImageFilter.GaussianBlur(26 if glow else 18))); bg.alpha_composite(L,(x,y)) if x>=0 and y>=0 else bg.paste(L,(x,y),L)
def scene(n,box,blur,dark,tint=None):
    im=Image.open(SRC[n]).convert('RGB').crop(box).resize((1280,720),Image.LANCZOS); im=ImageEnhance.Brightness(ImageEnhance.Color(im.filter(ImageFilter.GaussianBlur(blur))).enhance(1.15)).enhance(dark); return im.convert('RGBA')
def words(bg,xy,t,k='b',n=150,fill=(255,255,255),lh=.98,stroke=0,sh=True,anchor='la'):
    f=F(k,n); x,y=xy
    for i,l in enumerate(t.split('|')):
        yy=y+int(i*n*lh)
        if sh: s=Image.new('RGBA',bg.size,(0,0,0,0)); ImageDraw.Draw(s).text((x+5,yy+7),l,font=f,fill=(0,0,0,200),stroke_width=stroke,anchor=anchor); bg.alpha_composite(s.filter(ImageFilter.GaussianBlur(5)))
        ImageDraw.Draw(bg).text((x,yy),l,font=f,fill=fill,stroke_width=stroke,stroke_fill=(0,0,0),anchor=anchor)
def card(bg,cx,cy,w,h,ang,c=(226,22,36)):
    s=4; L=Image.new('RGBA',(w*2,h*2),(0,0,0,0)); d=ImageDraw.Draw(L); b=(w//2,h//2,w//2+w,h//2+h); d.rounded_rectangle(b,28,fill=c+(255,))
    g=Image.new('L',(w*2,h*2),0); ImageDraw.Draw(g).polygon([(w//2,h//2),(w//2+int(w*.75),h//2),(w//2,h//2+int(h*.7))],fill=46); g=Image.composite(g.filter(ImageFilter.GaussianBlur(18)),Image.new('L',g.size,0),L.split()[3]); L.alpha_composite(Image.merge('RGBA',[Image.new('L',g.size,255)]*3+[g]))
    L=L.rotate(ang,Image.BICUBIC,expand=True); x,y=int(cx-L.width/2),int(cy-L.height/2); sh=Image.new('RGBA',bg.size,(0,0,0,0)); k=Image.new('RGBA',L.size,(0,0,0,255)); k.putalpha(L.split()[3].point(lambda v:int(v*.6))); sh.paste(k,(x+8,y+16),k); bg.alpha_composite(sh.filter(ImageFilter.GaussianBlur(20))); t=Image.new('RGBA',bg.size,(0,0,0,0)); t.paste(L,(x,y),L); bg.alpha_composite(t)
def plain(c,gl,at):
    im=Image.new('RGB',(1280,720),c); g=Image.new('L',(1280,720),0); ImageDraw.Draw(g).ellipse((at[0]-480,at[1]-430,at[0]+480,at[1]+430),fill=200); im.paste(Image.new('RGB',im.size,gl),mask=g.filter(ImageFilter.GaussianBlur(150))); return im.convert('RGBA')
O={}
def opt(f): O[f.__name__]=f; return f
FULL=(0,0,1024,576)
@opt
def s1():  # real place, him huge, one red card
    b=scene('sit',(0,0,1024,576),9,.62); card(b,285,330,270,385,9); put(b,pop(cut('sit')),800,820,835); return b
@opt
def s2():  # same with DIVER?
    b=scene('sit',(0,0,1024,576),9,.5); put(b,pop(cut('sit')),800,905,835); words(b,(50,225),'DIVER?','a',250,(255,214,40)); return b
@opt
def s3():  # Cunha layout, sitting man
    b=plain((13,14,18),(34,42,56),(940,360)); put(b,pop(cut('sit')),690,935,712); words(b,(56,92),'ALWAYS|DOWN','b',132); d=ImageDraw.Draw(b); d.rectangle((58,384,520,476),fill=(46,206,92)); words(b,(289,430),'BELLINGHAM','b',66,(10,12,14),sh=False,anchor='mm'); return b
@opt
def s4():  # red room, no words
    b=plain((120,8,16),(226,28,40),(640,330)); put(b,pop(cut('sit')),860,640,900); return b
@opt
def s5():
    b=scene('sit',FULL,9,.6); put(b,pop(cut('sit')),800,890,835); words(b,(48,120),'WHO,|ME?','a',250,(255,255,255)); return b
@opt
def f1():  # the fall, real picture, tight, no words
    im=pop(Image.open(SRC['fall']).convert('RGB').crop((205,40,900,431+0)).resize((1280,720),Image.LANCZOS)); return im.convert('RGBA')
@opt
def f2():  # Cunha layout, the fall
    b=plain((13,14,18),(34,42,56),(900,360)); put(b,pop(cut('fall')),700,880,716); words(b,(50,70),'THE|DIVE','b',160); return b
@opt
def f3():
    b=scene('fall',(200,20,1000,470),10,.5); card(b,270,330,270,385,9); put(b,pop(cut('fall')),740,830,735); return b
BG=(0,125,340,316)
@opt
def p1():
    b=scene('sit',BG,16,.66); card(b,250,300,285,405,10); put(b,pop(cut('sit')),706,845,734); return b
@opt
def p2():
    b=scene('sit',BG,16,.62); put(b,pop(cut('sit')),706,915,734); words(b,(46,96),'WHO,|ME?','a',262,(255,255,255)); return b
@opt
def p3():
    b=scene('fall',(0,150,270,302),13,.55); put(b,pop(cut('fall')),815,850,772); words(b,(46,225),'AGAIN?','a',225,(255,214,40)); return b
@opt
def p4():
    b=plain((120,8,16),(226,28,40),(860,330)); put(b,pop(cut('sit')),706,900,734); words(b,(46,96),'WHO,|ME?','a',262,(255,255,255)); return b
if __name__=='__main__':
    for k in (sys.argv[1:] or O):
        if k[0]=='f' and k!='f1' and not os.path.exists(D+'fall.png'): continue
        O[k]().convert('RGB').save(D+k+'.png')
    L=[k for k in O if k[0]=='p' and os.path.exists(D+k+'.png')]; S=Image.new('RGB',(3*500,3*285),(20,20,20))
    for i,k in enumerate(L): S.paste(Image.open(D+k+'.png').resize((490,276),Image.LANCZOS),(i%3*500,i//3*285))
    S.save('/dev/shm/bl/r4.jpg',quality=90)
