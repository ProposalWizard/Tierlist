# Painted expressions on our cast's heads. face = "eyes,brows,mouth" or a name in FACE. Measured off each head (cm from the chin line - 2 cm; x across).
import numpy as np
#        left eye x,y  right eye x,y  half w,h   mouth x,y,half w   brow height over the eye
HEAD={'toon-p1':((-5.0,16.5),(4.4,16.5),(2.3,1.33),(-.4,8.3,3.8),2.75),'toon-p2':((-4.5,16.5),(4.2,16.6),(2.3,1.27),(0,9.05,3.8),2.75),'toon-p3':((-4.83,16.4),(4.33,16.4),(2.3,1.07),(-.3,7.35,4.2),2.6),
'toon-p4':((-4.0,14.7),(4.07,14.7),(1.75,.8),(.1,7.0,2.7),2.0),'toon-p5':((-4.33,14.7),(4.4,14.6),(1.95,.95),(0,6.9,3.5),2.3),'toon-p6':((-4.5,16.3),(4.07,16.2),(2.0,1.0),(-.4,8.25,3.6),2.35)}
HEAD.update({'toon-mgr':((-5.3,17.9),(5.0,17.9),(2.5,1.15),(.1,7.8,5.0),3.0),'toon-mgr2':((-4.7,17.0),(4.8,17.2),(2.2,1.2),(0,8.0,4.2),2.7),'toon-k1':((-4.45,13.65),(4.3,13.65),(2.0,1.2),(.3,7.0,3.9),2.9),'toon-k2':((-4.1,14.1),(4.13,14.2),(1.9,1.15),(-.1,6.8,3.8),2.9)});HEAD['toon-mgr3']=HEAD['toon-mgr2']
for a,b in (('toon-p7','toon-p3'),('toon-p8','toon-p3'),('toon-p9','toon-p3')): HEAD[a]=HEAD[b]
FACE={'blink':'shut,,','talk':',,talk','talk2':',,small','oh':'wide,up,oh','shock':'wide,up,gasp','laugh':'happy,up,laugh','grin':',up,laugh','worry':',worry,frown','sad':'half,worry,frown','angry':',angry,flat','shout':',angry,laugh','think':'side,one,flat','flat':',,flat','look_l':'left,,','look_r':'right,,','happy':'happy,,','stare':'wide,,flat','smug':'half,one,smirk'}
def paint(out,B,face,skin,hair,real=None):
    import realkit;Z=realkit.FACE.get(real) if real else None
    if Z: hair=realkit.lin(Z['brow'])
    f=FACE.get(face,face).split(',');f+=['']*(3-len(f));h=HEAD.get(B['meta'].get('model','toon-p2'))
    if h is None:   # the same heads on other bodies, a little bigger or smaller
        m=B['meta'];b0,g={True:('toon-p3',.1432),False:('toon-p1',.1398)}[m['model'].endswith('h3')];h=HEAD[b0];q=(m['face']['eyeY']-m['face']['chinY'])/g;P=lambda a:(a[0]*q,(a[1]-2)*q+2);h=(P(h[0]),P(h[1]),(h[2][0]*q,h[2][1]*q),(*P(h[3][:2]),h[3][2]*q),h[4]*q)
    p=B['pos'];n=B['nor'];x=p[...,0]*100;y=(p[...,1]-B['meta']['face']['chinY'])*100+2;on=(n[...,2]>.03)&(p[...,2]>B['meta']['face']['frontZ']-.115);out=out.copy();M=B['mask']
    def aa(d,w=.05): return np.clip(.5-d/w,0,1)*on              # signed distance (cm) -> soft edge
    def put(m,c): m=m[...,None];out[:]=out*(1-m)+np.asarray(c,np.float32)*m
    ell=lambda X,Y,a,b:(np.sqrt((X/a)**2+(Y/b)**2)-1)*min(a,b)
    def near(cx,cy,a,b):
        r=np.sqrt(((x-cx)/a)**2+((y-cy)/b)**2);k=on&(r>1.05)&(r<1.5)&(M[...,2]<.2)&(M[...,1]>.8);return np.median(out[k],0) if k.sum()>30 else skin*.95
    (lx,ly),(rx,ry),(ew,eh),(mx,my,mw),bh=h;eyes,brow,mouth=f;brow=brow or ('own' if Z else '');mouth=mouth or ('flat' if Z else '');eyes=eyes or ('own' if Z else '');dark=np.array([.012,.008,.008])
    if brow:
        for s,cx,cy in ((-1,lx,ly),(1,rx,ry)):
            X=(x-cx)*s;c=near(cx,cy+bh+.9,3.,1.2);reg=on&(M[...,2]>.12)&(abs(X)<4.)&(y>cy+eh+.25)&(y<cy+bh+2.4)&(y<cy+bh+1.7)&(True if not Z else False)
            put(reg*1.,c)
            up,tilt={'up':(.75,0),'worry':(.35,-.28),'angry':(-.45,.33),'one':(.9 if s>0 else -.2,.0)}.get(brow,(0,0));up,tilt=(up+Z['low'],tilt*.5+Z['tilt']) if Z else (up,tilt);u=np.clip((X+2.5)/5.,0,1);yy=cy+bh+up+.55*np.sin(u*np.pi*.8)+tilt*(X)*1.;th=.52*(1-.55*u)*(Z['thick'] if Z else 1);d=abs(y-yy)-th;d=np.maximum(d,abs(X)-2.6);put(aa(d,.12),hair*1.05)
    if eyes:
        for s,cx,cy in ((-1,lx,ly),(1,rx,ry)):
            X,Y=x-cx,y-cy;c=near(cx,cy,ew*1.25,eh*1.6)
            if eyes in('shut','happy'):
                put(aa(ell(X,Y,ew*1.13,eh*1.3),.25),c);yy=(-.35*eh+.5*eh*(X/ew)**2) if eyes=='shut' else (.55*eh-1.0*eh*(X/ew)**2);d=np.maximum(abs(Y-yy)-.17,abs(X)-ew*1.02);put(aa(d,.09),dark)
            else:
                iris=out[on&(np.sqrt(X**2+Y**2)<eh*.7)&(np.sqrt(X**2+Y**2)>eh*.35)];ic=np.median(iris,0) if len(iris)>10 else np.array([.05,.03,.02]);ic=np.array(Z['iris']) if Z else ic;big={'wide':(1.05,1.5),'half':(1.,.62)}.get(eyes,(1.,1.));big=(big[0],big[1]*Z['lid']) if Z else big;a,b=ew*big[0],eh*big[1];dy=-.25*eh if eyes=='half' else 0
                put(aa(ell(X,Y,ew*1.15,eh*(1.65 if eyes=='wide' else 1.3)),.25),c);w=aa(ell(X,Y-dy,a,b),.08);put(w,(.86,.87,.88));ix={'left':-.85,'right':.85,'side':.75}.get(eyes,0);r=np.sqrt((X-ix)**2+(Y-dy)**2);ir=eh*(.78 if eyes=='wide' else .95)
                put(aa(r-ir,.08)*w,ic*.55);put(aa(r-ir*.86,.08)*w,ic);put(aa(r-ir*.48,.06)*w,dark);put(aa(np.sqrt((X-ix+.28)**2+(Y-dy-.34)**2)-.2,.07)*w,(1,1,1))
                e=ell(X,Y-dy,a,b);put(aa(abs(e)-.1,.08)*(Y>dy-.05),dark);
    if mouth:
        X,Y=x-mx,y-my;c=near(mx,my,mw*1.12,1.5);er=(M[...,2]<.35);wid={'oh':.75,'gasp':.8}.get(mouth,1.);put(np.clip(aa(ell(X,Y-.05,mw*1.12,1.15),.35),0,1)*er,c);lip=skin*np.array([.72,.42,.42]);ins=np.array([.055,.008,.008]);teeth=(.88,.88,.86);tong=(.42,.10,.10)
        if mouth in('flat','frown','smirk'):
            k={'flat':0.,'frown':-.75,'smirk':.35}[mouth];yy=k*((X/(mw*.8))**2-.5)+(X*.13 if mouth=='smirk' else 0);d=np.maximum(abs(Y-yy)-.12*(1.1-abs(X)/mw*.5),abs(X)-mw*.72);put(aa(d,.09),skin*np.array([.22,.10,.10]));put(aa(ell(X,Y+.62+(.25 if mouth=='frown' else 0),mw*.4,.2),.35)*.35,lip)
        else:
            a,b,dy={'talk':(mw*.52,.72,-.1),'small':(mw*.42,.38,0),'oh':(.85,1.05,-.25),'gasp':(1.35,1.75,-.75),'laugh':(mw*.8,1.7,.25)}[mouth]
            if mouth=='laugh': e=np.maximum(ell(X,Y-dy,a,b),(Y-dy)-.12-.22*(X/a)**2)
            else: e=ell(X,Y-dy,a,b)
            put(aa(e-.24,.12),lip);put(aa(e,.07),ins);top=dy+(b if mouth!='laugh' else .12)
            if mouth in('laugh','talk'): put(aa(np.maximum(e+.03,-(Y-(top-(.62 if mouth=='laugh' else .3)))),.06),teeth)
            if mouth in('laugh','gasp','talk'): put(aa(np.maximum(e+.05,ell(X,Y-(dy-b*.95),a*.62,b*.6)),.1),tong)
    return out
