import sys
K='/home/user/Tierlist/docs/marketing/videos/_shared/fulltime/'
s=open(K+'thumb_mainoo.py').read();exec(s[:s.index('RD=(222')])
def strip(im,n,k,x,y,a):faint(im,n,k,x,y,a)
def mk(a,b,n,main=("p802",735,85,395),back=None,cx=340):
    im=bg((255,255,255),(214,216,222),420,330)
    if back:faint(im,back,340/440,int(690-2090/1296*0-(back=="p822")*(1075-648-0)*0-560*340/440*0-0),0,.0)
    nme,x0,t,c=main;k=500/(c-t);man(im,nme,k,int(cx-x0*k),int(45-t*k))
    f=lambda w,mw,m:min(m,int(200*mw/ImageDraw.Draw(im).textlength(w,font=ImageFont.truetype(F,200))))
    sa,sb=f(a,520,215),f(b,450,250);y=330-(sa*.45+sb*.72)/2;tx(im,a,945,int(y),sa,INK);tx(im,b,945,int(y+sa*.45+sb*.72),sb,WH,RED);im.save(n,quality=93);return im
def mk2(a,b,n):   # Carrick faint behind, Pochettino big
    im=bg((255,255,255),(214,216,222),420,330);k=330/430;faint(im,"p822",k,int(655-775*k),int(90-40*k),.42)
    k=470/310;man(im,"p802",k,int(290-735*k),int(55-85*k))
    f=lambda w,mw,m:min(m,int(200*mw/ImageDraw.Draw(im).textlength(w,font=ImageFont.truetype(F,200))))
    sa,sb=f(a,420,200),f(b,380,240);y=330-(sa*.45+sb*.72)/2;tx(im,a,1038,int(y),sa,INK);tx(im,b,1038,int(y+sa*.45+sb*.72),sb,WH,RED);im.save(n,quality=93);return im
V=[mk("THEY COULDN'T","RUN?","br0.jpg"),mk2("19TH TO","3RD?","br1.jpg"),mk2("THEY WERE","WALKING?","br2.jpg"),mk("24 RUNS","ON A MONDAY?","br3.jpg")]
S=Image.new("RGB",(1300,920),(24,24,26))
for i,v in enumerate(V):S.paste(v.resize((640,360)),(i%2*650,i//2*370));S.paste(v.resize((300,169)),(i*320,750))
S.save("brs.jpg",quality=92)
