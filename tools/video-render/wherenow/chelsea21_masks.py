import cv2,numpy as np
U=4;im=cv2.imread('up.png');H,W=im.shape[:2]
hsv=cv2.cvtColor(im,cv2.COLOR_BGR2HSV);h,s,v=[hsv[...,i].astype(int) for i in range(3)]
Y,X=np.mgrid[0:H,0:W].astype(np.float32)/U
rd=lambda d,k:cv2.imread(f'{d}/{k}.png',0)
def clean(m,o=5,c=9,mina=1500,fill=26000):
    m=m.astype(np.uint8);k=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
    if o:m=cv2.morphologyEx(m,cv2.MORPH_OPEN,k(o))
    if c:m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,k(c))
    n,l,st,_=cv2.connectedComponentsWithStats(m)
    for i in range(1,n):
        if st[i,4]<mina:m[l==i]=0
    # fill enclosed holes (logos)
    inv=1-m;n,l,st,_=cv2.connectedComponentsWithStats(inv.astype(np.uint8))
    for i in range(1,n):
        if st[i,4]<fill:m[l==i]=1
    return m.astype(bool)
blue=(h>98)&(h<135)&(s>95)&(v>22)
dark=(h>98)&(h<150)&(s>60)&(v<60)     # navy collar and cuffs
cloth=blue|dark
P={k:clean(rd('mask_p',k)>127,9,9,4000,3000) for k in('fen','che','cry','fla','sje','ret')}
order=['ret','fen','che','cry','fla','sje'];K=['mun','rma','flu','ahl','ars']+order
fg=cv2.resize(cv2.imread('fg.png',0),(W,H),interpolation=cv2.INTER_CUBIC)>110
fg|=clean((h>32)&(h<78)&(s>90)&(X>500)&(X<642)&(((Y>150)&(Y<322))|((Y>=322)&(Y<395)&(X>560)&(X<615)&(v<175)&(s>150)))&~(np.any([P[k] for k in order],axis=0)),5,15,2000)
# label every person pixel: front row from its own mask, back row by position, feet by hand-set bands
lab=np.zeros((H,W),np.uint8)
for k in order:lab[P[k]&(Y<505)]=K.index(k)+1
lab[P['ret']]=K.index('ret')+1
hard=lab>0
gap=fg&~hard
bands=[('mun',0,274.5),('rma',274.5,397),('flu',397,504),('ahl',504,655),('ars',655,762)]
d,idx=cv2.distanceTransformWithLabels((~hard).astype(np.uint8),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
lut=np.zeros(idx.max()+1,np.uint8);lut[idx[hard]]=lab[hard]
near=lut[idx]
for k,a,b in bands:
    lab[gap&(X>=a)&(X<b)&(d>2.5*U)]=K.index(k)+1
g2=gap&(lab==0)
lab[g2]=near[g2]          # thin leftover edges join the man in front
z=fg&(Y>=505)&(lab!=K.index('ret')+1)
for k,a,b in [('mun',150,278),('rma',278,389),('flu',389,477),('ahl',512,652),('ars',652,765)]:lab[z&(X>=a)&(X<b)]=K.index(k)+1
for k,a,b in [('fen',216,265),('fen',299,327),('che',345,381),('che',430,459),('cry',459,492),('cry',555,584),('fla',584,620),('fla',696,724),('sje',737,783),('sje',805,860)]:
    lab[z&(X>=a)&(X<b)&((Y>520)|((d<3*U)))]=K.index(k)+1
lab[(Y>140)&(Y<200)&(X>504)&(X<655)&fg&~hard]=K.index('ahl')+1
I=lambda k:K.index(k)+1
for k,a,b,c,e in [('che',360,422,170,226),('cry',488,541,186,224),('fla',624,668,166,212)]:
    q=fg&(X>a)&(X<b)&(Y>c)&(Y<e)&~((h>98)&(h<130)&(s>120)&(v>70))&~((h>32)&(h<78)&(s>90)&(v>90)) 
    if k=='fla':q&=~((s<60)&(v>130))
    lab[q]=I(k)
for k,a,b in [('fen',228,258),('fen',301,328),('che',349,383),('che',431,459),('cry',466,502),('cry',544,581),('fla',600,642),('fla',685,714),('sje',752,782),('sje',804,850)]:
    lab[fg&(X>a)&(X<b)&(Y>445)&(Y<528)]=I(k)
lab[(lab==I('sje'))&(h>32)&(h<75)&(s>70)&(Y>505)]=I('ars')
lab[(lab!=I('ret'))&(Y>398)&(X<152)]=0
def poly(pts):
    z=np.zeros((H,W),np.uint8);cv2.fillPoly(z,[(np.array(pts)*U).astype(np.int32)],1);return z.astype(bool)
box=lambda a,c,b,e:(X>a)&(X<b)&(Y>c)&(Y<e)
skin=((h<22)|(h>168))&(s>35)&(v>45)
gb=(h>32)&(h<78)&(s>105)&(v>95)
# cloth behind a front man's head belongs to the man behind
for k,to,b in [('fen','mun',(236,198,274.5,240)),('fen','rma',(274.5,198,300,236)),('che','rma',(350,185,397,223)),('che','flu',(397,185,428,223)),('cry','flu',(478,185,503,233)),
               ('fla','ars',(660,170,692,224)),('sje','ars',(740,160,763,206)),('ahl','ars',(641,150,660,200)),('ahl','flu',(490,180,504,206))]:
    lab[(lab==I(k))&box(*b)&((blue&(v>58)) if to=='mun' else (cloth|(k=='ahl')))&~gb]=I(to)
lab[box(244,204,253,224)&~skin&(v>110)]=I('mun');lab[box(411,205,423,219)&~skin&((v>110)|blue)&(s<200)]=I('flu')
g3=gb&(box(500,150,641,322)|(fg&(box(522,392,556,518)|box(610,392,640,518))));lab[g3&(lab!=I('ret'))]=I('ahl')
lab[(lab==I('sje'))&box(735,488,753,545)]=I('ars');lab[(lab==I('fen'))&box(285,434,300,512)]=I('rma')
crest=poly([(238,198),(262,198),(262,205.5),(257.5,208.5),(254,213),(251.5,219),(250,226),(249.5,233),(238,233)])&(lab!=I('ret'));lab[crest]=I('mun')   # Mount's old crest, up to the edge of the head in front
cuff=poly([(700,236),(716,240),(729,249),(728,268),(716,272),(704,264)])&~skin&(lab!=I('sje'));lab[cuff]=I('fla')
force=np.zeros((H,W),bool)
for b in [(244,204,257,224),(468,382,481,402),(602,388,613,411),(740,378,752,402),(698,380,712,405),(410,204,426,220)]:force|=box(*b)
force&=(v>105)|((h>98)&(h<130)&(s>120)&(v>60))
def save(k,m,b=1.3):cv2.imwrite(f'mask/{k}.png',cv2.GaussianBlur(m.astype(np.uint8)*255,(0,0),b))
who=lambda k:lab==K.index(k)+1
waist={'mun':[(0,322),(940,322)],'rma':[(0,322),(940,322)],'flu':[(0,322),(940,322)],'ars':[(0,328),(940,328)],
 'fen':[(150,349),(236,349),(262,351),(326,350),(340,349)],'che':[(320,329),(352,329),(400,331),(440,329),(462,327),(500,327)],'cry':[(440,347),(475,346),(520,342),(568,336),(600,336)],'fla':[(560,345),(607,344),(655,350),(697,342),(740,342)],'sje':[(700,346),(745,346),(790,346),(822,346),(860,346)]}
sl=np.zeros((H,W),np.uint8);cv2.fillPoly(sl,[(np.array([(821,250),(860,250),(860,384),(820,384),(819,345)])*U).astype(np.int32)],1);sl=sl.astype(bool)
sock={'mun':[(165,275,415,520)],'rma':[(288,312,420,515),(352,388,420,512)],'flu':[(400,435,410,518),(456,477,410,515)],'ars':[(655,702,425,518),(722,752,425,518)],
 'fen':[(228,265,434,530),(294,330,430,530)],'cry':[(466,502,435,534),(543,580,430,534)],'fla':[(598,642,435,536),(682,716,435,536)],'sje':[(742,782,412,541),(803,850,410,543)]}
white=(s<85)&(v>85)
for k in K:
    w=who(k);save(k+'_all',clean(w,3,5,800,1500))
    if k in('ret','ahl'):continue
    logo=(s<110)&(v>85)&((h>85)|(s<45))&(Y>192)&(Y<400)       # white print on the cloth
    cw=w&(cloth|(logo&(cv2.dilate((w&cloth).astype(np.uint8),np.ones((13,13)))>0)))
    m=clean(cw|((force|crest|cuff)&w&~((h>35)&(h<75)&(s>60))),3,21,700,9000)&w&~cv2.morphologyEx(skin.astype(np.uint8),cv2.MORPH_OPEN,np.ones((9,9),np.uint8)).astype(bool)
    if k in('fla','sje','ars'):m&=~(box(729,240,744,284)&~((h>100)&(h<128)&(s>140)&(v>45)))
    if k=='fen':m&=~box(236,190,301,228)
    wl=np.interp(X[0],*zip(*waist[k]));up=Y<wl[None]
    if k=='sje':up|=sl
    lim=Y<(455 if k=='fen' else 420)
    save(k+'_shirt',m&up);save(k+'_shorts',m&~up&lim)
    if k in sock:
        z=np.zeros((H,W),bool)
        for a,b,c,e in sock[k]:z|=(X>a)&(X<b)&(Y>c)&(Y<e)
        if k=='sje':z&=~box(735,526,761,560)
        save(k+'_socks',clean(z&w&(white|((h>98)&(h<135)&(s>50)&(Y>438)&(Y<502))),5,21,700)&w&~((v<70)&(s<90)&(Y>502)))
w=who('ret');save('ret_shirt',clean(w&cloth&(Y<405),5,17,700,9000)&w)
w=who('ahl');g=(h>32)&(h<78)&(s>90)&w
save('ahl_shirt',clean(g&(Y>140)&(Y<320),3,31,700,40000)&w&~((s<60)&(v>120)));save('ahl_shorts',clean((w|((lab==0)&poly([(568,318),(612,318),(612,392),(577,380),(571,345)])))&box(560,319.8,618,392)&~((h<25)&(s>60)&(v>40)&(Y>375)),3,21)&~np.any([P[k] for k in order],axis=0))
save('ahl_socks',clean(g&(Y>=392)&(Y<518)&(v>70),3,17,500)&w)

cv2.imwrite('mask/ahl_all.png',np.maximum.reduce([cv2.imread(f'mask/ahl_{q}.png',0) for q in('all','shirt','shorts','socks')]))
