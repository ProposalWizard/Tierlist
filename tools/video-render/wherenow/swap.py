"""Kit swaps for any line-up photo. Run in the work folder, after upscale.py and people.py.
team.json: {"players":[{"k":"key","i":<number in people.jpg>,"real":true|false,"who":"how to point him out","kit":"file.jpg","shirt":"words","shorts":"words","socks":[b,g,r]|null,"seed":7}]}   real = gets a new kit; not real = keeps his shirt, badge only
swap.py prep          crops + prompts for klein (in/, prompts.json, crops.json)
swap.py join          every edit into the photo, one man at a time -> full/<k>_real.png ; prints the outside-his-outline check"""
import cv2,json,sys,os,numpy as np
T=json.load(open('team.json'));A=json.load(open('auto.json'));up=cv2.imread('up.png');H,W=up.shape[:2];PL=T['players']
rd=lambda i,q:cv2.imread(f'mask/{i}_{q}.png',0)>127
def crop(p):
    a=rd(p['i'],'all');j=np.array(A[p['i']]['joints']);f=A[p['i']]['face'];top=np.where(a.any(1))[0].min();kn=max(j[13,1],j[14,1]);top=min(top,f[1]);kn=min(max(kn,top+4*f[3]),top+6.6*f[3])
    y0=top-.10*(kn-top);h=kn+.03*(kn-top)-y0;xs=np.where(a[int(top):int(kn)].any(0))[0];cx=(xs.min()+xs.max())/2;h=max(h,(xs.max()-xs.min())*1.06*4/3);h=min(h,H);w=h*3/4
    x0=int(np.clip(cx-w/2,0,W-w));y0=int(np.clip(y0,0,H-h));return [x0,y0,x0+int(w),y0+int(h)]
if sys.argv[1]=='prep':
    os.makedirs('in',exist_ok=True);C={};R={};S=[]
    for p in PL:
        if not p.get('real'):continue
        k=p['k'];b=p.get('crop') or crop(p);C[k]=b;s=cv2.resize(up[b[1]:b[3],b[0]:b[2]],(768,1008),interpolation=cv2.INTER_AREA if b[2]-b[0]>768 else cv2.INTER_CUBIC);cv2.imwrite(f'in/{k}.png',s)
        z=cv2.imread(p['kit']) if p.get('kit') else np.full((640,640,3),128,np.uint8)
        if p.get('kitbox'):q=p['kitbox'];z=z[int(q[1]*z.shape[0]):int(q[3]*z.shape[0]),int(q[0]*z.shape[1]):int(q[2]*z.shape[1])]
        g=min(768/z.shape[1],768/z.shape[0]);z=cv2.resize(z,(int(z.shape[1]*g)//16*16,int(z.shape[0]*g)//16*16),interpolation=cv2.INTER_AREA if g<1 else cv2.INTER_CUBIC);cv2.imwrite(f'in/kit_{k}.png',z)
        R[k]=f"Edit image 1: replace the {p.get('old',T.get('old','football kit'))} of {p['who']} with the {p['shirt']} from image 2.".replace(' from image 2' if not p.get('kit') else '~','')+(f" Also replace his shorts with plain {p['shorts']} with no badge, no number and no logo on them." if p.get('shorts') else '')+(" Copy the shirt in image 2 exactly: the same stripes and colours, the same crest, the same sponsor name." if p.get('kit') else '')+" The kit fits his body naturally, with real folds and the same light as the photo. Everyone else keeps their own kit. Keep every face, hair, hand, pose, the framing and the background exactly the same. Realistic photo."
        v=cv2.resize(s,(300,394));n=np.zeros((230,300,3),np.uint8);zz=cv2.resize(z,None,fx=min(300/z.shape[1],230/z.shape[0]),fy=min(300/z.shape[1],230/z.shape[0]));n[:zz.shape[0],:zz.shape[1]]=zz;v=np.vstack([v,n]);cv2.putText(v,k,(6,34),0,1.1,(0,255,255),3);S.append(v)
    json.dump(C,open('crops.json','w'));json.dump(R,open('prompts.json','w'),indent=1);cv2.imwrite('in/sheet.jpg',np.hstack(S))
else:
    C=json.load(open('crops.json'));cur=up.copy();M={p['k']:rd(p['i'],'all') for p in PL};D=lambda m,n:cv2.dilate(m.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n)))>0;Z=[]
    for i in range(len(A)):
        if not any(p['i']==i for p in PL):print('WARNING nobody listed for',i)
    gb=lambda a,s:cv2.GaussianBlur(a.astype(np.float32),(0,0),s)
    gg=cv2.cvtColor(up,cv2.COLOR_BGR2GRAY)
    for p in PL:
        k,i=p['k'],p['i']
        if not p.get('real'):cv2.imwrite(f'full/{k}.png',up);cv2.imwrite(f'mask/{k}_all.png',M[k]*np.uint8(255));continue
        me=M[k];oth=np.zeros((H,W),bool)
        for q in PL:
            if q['k']!=k:oth|=M[q['k']]
        x0,y0,x1,y1=C[k];w,h=x1-x0,y1-y0;sl=np.s_[y0:y1,x0:x1];E=cv2.imread(f"edit/{k}.png");N=cv2.resize(E,(w,h),interpolation=cv2.INTER_CUBIC if w>768 else cv2.INTER_AREA);u=up[sl]
        free=(~D(me,25)[sl]*np.uint8(255));g=lambda a:gb(cv2.cvtColor(a,cv2.COLOR_BGR2GRAY),2)
        try:
            _,t=cv2.findTransformECC(g(u),g(N),np.eye(2,3,dtype=np.float32),cv2.MOTION_AFFINE,(3,80,1e-5),free,5)
            if abs(t-np.eye(2,3)).max()<14 and abs(t[:,:2]-np.eye(2)).max()<.03:N=cv2.warpAffine(N,t,(w,h),flags=cv2.INTER_CUBIC|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE);print(k,'align',t[:,2].round(1))
            else:print(k,'align refused',t.round(3).tolist())
        except cv2.error:print(k,'no align')
        q=free>0;df0=u.astype(np.float32)-gb(N,1);q&=np.abs(gb(u,2)-gb(N,2)).max(2)<22;N=np.clip(N.astype(np.float32)+(np.median(df0[q],0) if q.sum()>4000 else 0),0,255)          # same overall light
        if p.get('fade'):n=p['fade'];r=np.ones(h,np.float32);r[-n:]=np.linspace(1,0,n);N=N*r[:,None,None]+u.astype(np.float32)*(1-r)[:,None,None]      # the edit's bottom edge melts into the photo (an arm that runs on below it)
        V=cur.astype(np.float32).copy();V[sl]=N
        head=rd(i,'head');hd=cv2.morphologyEx(head.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((15,15)))>0;f=A[i]['face'];yy=np.arange(H)[:,None]
        d=np.zeros((H,W),bool);d[sl]=np.abs(gb(N,2)-gb(u,2)).sum(2)>42                      # what the edit really changed
        tk=np.zeros((H,W),np.uint8)
        for b in p.get('take',[]):q=[int(v*W/1500) for v in b];tk[q[1]:q[3],q[0]:q[2]]=1          # people.jpg pixels: whatever the edit changed in here is his (missed hips, hems)
        tk=(tk>0)&d&~(cv2.erode(oth.astype(np.uint8),np.ones((25,25)))>0);me=me|tk;oth&=~tk
        grow=D(me,p.get('grow',21))&~oth;use=np.zeros((H,W),bool);use[sl]=True;use&=me|(grow&D(d,5))
        fx=np.s_[int(f[1]+.25*f[3]):int(f[1]+.7*f[3]),int(f[0]+.25*f[2]):int(f[0]+.75*f[2])];lb=cv2.cvtColor(cv2.GaussianBlur(up,(0,0),2),cv2.COLOR_BGR2LAB).astype(np.float32)[...,1:];nsk=np.abs(lb-np.median(lb[fx].reshape(-1,2),0)).max(2)>9
        ov=np.zeros((H,W),np.uint8);cv2.ellipse(ov,(int(f[0]+f[2]/2),int(f[1]+f[3]*.5)),(int(.6*f[2]),int(.565*f[3])),0,0,360,1,-1);ov=ov>0                # never the face itself
        hd&=~((yy>f[1]+.45*f[3])&D(d,3)&(D(nsk&d,5))&~ov&~(D(~nsk&hd,3)&(yy<f[1]+.95*f[3])))                                                    # the old collar under the chin goes too
        use&=~D(hd,3);bx=np.zeros((H,W),bool);bx[int(max(f[1]-.6*f[3],0)):int(f[1]+.75*f[3]),int(max(f[0]-.35*f[2],0)):int(f[0]+1.35*f[2])]=True;bx&=~(D(d,5)&(yy>f[1]+.3*f[3])&~D(head,1));use&=~bx   # hair stays, old shoulder stripes beside it do not
        for b in p.get('keep',[]):use[b[1]:b[3],b[0]:b[2]]=False                              # leave the photo here (hands, pennant)
        # below the crop: shorts/socks recoloured with the photo's own folds
        if p.get('socks') is not None:
            j=np.array(A[i]['joints']);sk=me&~(rd(i,'shoe')&(yy>min(j[15,1],j[16,1])-.1*f[3]))&(yy>(p['sockTop']*W/1500 if p.get('sockTop') else min(j[13,1],j[14,1])+.1*f[3]))
            hs=cv2.cvtColor(up,cv2.COLOR_BGR2HSV);skin=((hs[...,0]<20)|(hs[...,0]>172))&(hs[...,1]>60)&(hs[...,2]>40);so=cv2.morphologyEx((skin&me).astype(np.uint8),cv2.MORPH_OPEN,np.ones((13,13)));_,L,ss,_=cv2.connectedComponentsWithStats(so);sk&=~np.isin(L,[t for t in range(1,len(ss)) if ss[t,4]>4500])   # knees and hands, not the little logos
            if p.get('sockbox'):bb=np.zeros((H,W),bool);[bb.__setitem__(np.s_[b[1]:b[3],b[0]:b[2]],True) for b in p['sockbox']];sk=me&bb
            for b in p.get('sockadd',[]):q=[int(v*W/1500) for v in b];sk[q[1]:q[3],q[0]:q[2]]|=(D(me,17)&~oth&((np.abs(gb(up,1).astype(int)[...,1]-gb(up,1).astype(int)[...,0])>14)|me)&(hs[...,0]//10!=4))[q[1]:q[3],q[0]:q[2]]     # people.jpg pixels: all sock here
            for b in p.get('keep',[]):sk[b[1]:b[3],b[0]:b[2]]=False
            if p.get('sockBot'):sk&=yy<p['sockBot']*W/1500                                          # boots start here
            sk=cv2.morphologyEx(sk.astype(np.uint8),cv2.MORPH_OPEN,np.ones((9,9)))>0
            _,L,ss,_=cv2.connectedComponentsWithStats(sk.astype(np.uint8));sk&=~np.isin(L,[t for t in range(1,len(ss)) if ss[t,4]<.04*ss[1:,4].max()])        # no loose specks on boots
            if p.get('sockpoly'):t=np.zeros((H,W),np.uint8);[cv2.fillPoly(t,[(np.array(g)*W/1500).astype(int)],1) for g in p['sockpoly']];sk=t>0
            if p.get('sockred'):                                                               # old socks strongly red: hue finds them (skin is more orange); number = how far down past the ankle, in face heights
                hr=((hs[...,0]>=167)|(hs[...,0]<=2))&(hs[...,1]>62);z=np.zeros((H,W),bool)
                for kn,an_ in((13,15),(14,16)):t=np.zeros((H,W),np.uint8);cv2.line(t,tuple(int(q) for q in j[kn,:2]),tuple(int(q) for q in j[an_,:2]+(j[an_,:2]-j[kn,:2])*.12),1,int(1.15*f[2]));z|=(t>0)&(yy<j[an_,1]+p['sockred']*f[3])
                mm=me
                for pg in p.get('redpoly',[]):t=np.zeros((H,W),np.uint8);cv2.fillPoly(t,[(np.array(pg)*W/1500).astype(int)],1);z|=t>0;mm=mm|((t>0)&~oth)      # legs half hidden behind somebody: red inside these shapes (people.jpg px) is his sock too
                hr=(hr&mm&z).astype(np.uint8);hr=cv2.morphologyEx(hr,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(41,41)));hr=cv2.morphologyEx(hr&mm.astype(np.uint8),cv2.MORPH_OPEN,np.ones((9,9),np.uint8));_,L,ss,_=cv2.connectedComponentsWithStats(hr);sk=np.isin(L,[t for t in range(1,len(ss)) if ss[t,4]>2500])
            if p.get('sockhue'):                                                               # 'p' = pale yellow on grass; [lo,hi]: old sock colour (OpenCV hue): the shape grows to the true edge of the sock wherever that colour shows
                hv=cv2.cvtColor(gb(up,.8).astype(np.uint8),cv2.COLOR_BGR2HSV);hu=((hv[...,1]<75)&(hv[...,2]>90))|((hv[...,0]>97)&(hv[...,0]<126)&(hv[...,1]>40)&(hv[...,2]>90)) if p['sockhue']=='w' else hv[...,2]<62 if p['sockhue']=='k' else (hv[...,0]>18)&(hv[...,0]<48)&(hv[...,1]<125)&(hv[...,2]>110) if p['sockhue']=='p' else ((hv[...,0]>=p['sockhue'][0])&(hv[...,0]<=p['sockhue'][1]) if p['sockhue'][0]<=p['sockhue'][1] else (hv[...,0]>=p['sockhue'][0])|(hv[...,0]<=p['sockhue'][1]))&(hv[...,1]>38);u=W/1500
                for g in p['sockpoly']:
                    t=np.zeros((H,W),np.uint8);cv2.fillPoly(t,[(np.array(g)*u).astype(int)],1);t=t if not p.get('sockgrow') else (D(t,int(2*p['sockgrow']*u)|1)&~D(oth,3)).astype(np.uint8);ys=np.array(g)[:,1];r=D(t,int((8 if p['sockhue'] in('w','k','p') else 16)*u)|1)&(t==0)&(yy>(ys.min()+2)*u)&(yy<(ys.max()-3)*u)
                    wt=(hv[...,1]<60)&(hv[...,2]>110)&D(t,int(8*u)|1)&(yy<(ys.max()-14)*u);z=(((r&(hu|wt)&~D(oth,3))|(t>0))*np.uint8(1));z=cv2.morphologyEx(cv2.morphologyEx(z,cv2.MORPH_CLOSE,np.ones((7,7),np.uint8)),cv2.MORPH_OPEN,np.ones((5,5),np.uint8));sk|=(z>0)&~skin|(t>0)
            oth&=~D(sk,3);me=me|sk       # exact sock shapes, people.jpg px
            if sk.sum()>500:
                kz=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(.2*f[2])|1,)*2);gs=cv2.morphologyEx(gg,cv2.MORPH_CLOSE if np.median(gg[sk])>105 else cv2.MORPH_OPEN,kz)
                lbf=cv2.cvtColor(cv2.GaussianBlur(up,(0,0),1.2),cv2.COLOR_BGR2LAB).astype(np.float32);mc=np.median(lbf[sk],0);sg=.055*f[2]
                nr=me&(np.abs(lbf-mc).max(2)<30)&(yy>max(np.where(sk)[0].min()+4,p.get('sockTop',0)*W/1500))&~skin&(yy<p.get('sockBot',9e9)*W/1500)&D(sk,61)&(not p.get('sockpoly'));[nr.__setitem__(np.s_[b[1]:b[3],b[0]:b[2]],False) for b in p.get('keep',[])];sk=sk|(cv2.morphologyEx(nr.astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5)))>0)     # bits of the old sock the first pass missed
                wq=sk.astype(np.float32);v=(cv2.GaussianBlur(gs.astype(np.float32)*wq,(0,0),sg)/np.maximum(cv2.GaussianBlur(wq,(0,0),sg),1e-3))
                ed=D(sk,11)&(yy<p.get('sockBot',9e9)*W/1500)&~sk&~oth&(np.abs(lbf-mc).max(2)<34)&(yy>np.where(sk)[0].min()+4);sk=sk|(ed&(not p.get('sockpoly')))                       # the thin rim of the old sock goes with it
                if p.get('sockflat'):                                                       # round leg, clean edge, the photo's own small folds, a little knit
                    u=W/1500;q=gb(sk.astype(np.float32),2.4*u)>.5;q&=~oth|sk;sk=q;lo=np.full((H,W),1.,np.float32);_,L,ss,_=cv2.connectedComponentsWithStats(sk.astype(np.uint8));vv=cv2.GaussianBlur(gs.astype(np.float32),(0,0),sg)
                    for t in range(1,len(ss)):
                        X,Y,ww,hh,ar=ss[t]
                        if ar<60*u:continue
                        m=L[Y:Y+hh,X:X+ww]==t;l0=np.array([np.where(r)[0].min() if r.any() else 0 for r in m],np.float32);r0=np.array([np.where(r)[0].max() if r.any() else ww for r in m],np.float32);kk=int(14*u)|1
                        l0,r0=[cv2.GaussianBlur(z[:,None],(1,kk),0)[:,0] for z in(l0,r0)];fw=np.percentile(r0-l0,80);cx=(l0+r0)/2;hw=np.maximum((r0-l0)/2,1);part=fw<16*u                                       # a sliver of a leg behind somebody stays plain
                        xx=(np.arange(ww)[None]-cx[:,None])/hw[:,None];sh=1.06-.42*np.clip(np.abs(xx+.12),0,1.15)**2.6
                        lo[Y:Y+hh,X:X+ww][m]=(.88 if part else sh)[m] if not part else .88
                    hp=gg.astype(np.float32)-cv2.GaussianBlur(gg.astype(np.float32),(0,0),3.2*u);hp[np.abs(gs.astype(np.float32)-gg)>22]=0;hp=cv2.GaussianBlur(np.clip(hp,-14,14),(0,0),1.1*u)*(p.get('sockshade',.22)>=.1);rs=np.random.RandomState(4);kn=cv2.GaussianBlur(rs.randn(H,W).astype(np.float32),(0,0),.55*u);kn/=kn.std()
                    v=v if not p.get('sockshade') else cv2.GaussianBlur(np.where(sk,v,0).astype(np.float32),(0,0),7*u)/np.maximum(cv2.GaussianBlur(sk.astype(np.float32),(0,0),7*u),.01);v=v[sk];v[v<1]=np.median(v);c=np.array(p['socks'],np.float32);l=np.clip((np.clip(v/np.percentile(v,70),.5 if p.get('sockshade',.22)<.3 else .1,1.15)**p.get('sockshade',.22))*lo[sk]*(1+hp[sk]/150+kn[sk]*.011),.45,1.2)[:,None];V[sk]=np.clip(l*c+(0 if c.max()>60 else 22*np.clip(l-.62,0,1)),0,255);use|=sk
                else:
                    v=v[sk];v[v<1]=np.median(v);c=np.array(p['socks'],np.float32);l=np.clip((v/np.percentile(v,75))**.7,.55,1.12)[:,None];V[sk]=np.clip(l*c+(0 if c.max()>60 else 14*l),0,255);use|=sk
        for b in p.get('wipe',[]):                                                             # people.jpg pixels: paint out an old crest or number with the cloth round it
            a0,b0,a1,b1=[int(v*W/1500) for v in b];z=np.clip(V[b0:b1,a0:a1],0,255).astype(np.uint8);md=np.median(z.reshape(-1,3),0);q=(np.abs(gb(z,1)-md).max(2)>p.get('wipeT',26)).astype(np.uint8);q=cv2.dilate(q,np.ones((9,9)));q[:2]=q[-2:]=0;q[:,:2]=q[:,-2:]=0
            V[b0:b1,a0:a1]=cv2.inpaint(z,q,7,cv2.INPAINT_TELEA);t=np.zeros((H,W),bool);t[b0:b1,a0:a1]=True;use|=t&me
        for pg in p.get('keepp',[]):t=np.zeros((H,W),np.uint8);cv2.fillPoly(t,[(np.array(pg)*W/1500).astype(int)],1);use&=t==0      # polygon in people.jpg px: the pennant he holds stays
        use&=~oth;al=gb(use,1.1);al[oth]=0;al*=(D(use,3));R=np.clip(cur*(1-al[...,None])+V*al[...,None],0,255).astype(np.uint8)
        for pg,c,*an in p.get('tint',[]):                                                          # [[polygon in people.jpg px],[b,g,r]]: his old light shorts seen past somebody: same folds, new colour
            t=np.zeros((H,W),np.uint8);cv2.fillPoly(t,[(np.array(pg)*W/1500).astype(int)],1);li=lambda z:(z.min(2)>95)&(z.max(2)-z.min(2)<60)
            uf=gb(up,1.2).astype(np.float32);u2=gb(R,1.2).astype(np.float32);q=li(uf);uf=np.where(q[...,None],uf,u2);hy=cv2.cvtColor(gb(R,1.5).astype(np.uint8),cv2.COLOR_BGR2HSV);t=(t>0)&(q|li(u2)|bool(an and an[0]!='y')) if not (an and an[0]=='y') else (t>0)&(hy[...,0]>20)&(hy[...,0]<46)&(hy[...,1]>90)&(hy[...,2]>70);
            if an and an[0]=='h':t0=np.zeros((H,W),np.uint8);cv2.fillPoly(t0,[(np.array(pg)*W/1500).astype(int)],1);t=(t0>0)&(hy[...,0]>=an[1])&(hy[...,0]<=an[2])&(hy[...,1]>(an[3] if len(an)>3 else 60))&(hy[...,2]>(an[4] if len(an)>4 else 0))&(~D(oth,3) if len(an)<4 else True)       # [poly,colour,'h',lo,hi(,least saturation,least brightness: then also right beside another man)]: every bit of the old kit colour in there
            if not np.any(t):print('tint: nothing found',k);continue
            t=cv2.morphologyEx(D(t,5).astype(np.uint8),cv2.MORPH_OPEN,np.ones((5,5)))>0
            if t.sum()<20:print('tint: nothing found',k);continue
            if an and an[0]=='f':uf=gb(np.where(t[...,None],uf,uf[t].mean(0)),14)                       # smooth cloth, no old stripes
            if an and an[0]=='c':uf=np.full_like(uf,200)                                                  # one plain colour (white over old black)
            L=uf.mean(2);L=np.clip(L/np.percentile(L[t],85),.4,1.1)[...,None];tw=gb(t,1.2)[...,None];R=np.clip(R*(1-tw)+L*np.array(c,np.float32)*tw,0,255).astype(np.uint8);oth&=~D(t,9);me|=D(t,9)
        for pg in p.get('heal',[]):                                                                # polygons in people.jpg px: paint a stray spot out with what is round it
            t=np.zeros((H,W),np.uint8);cv2.fillPoly(t,[(np.array(pg)*W/1500).astype(int)],255);R=cv2.inpaint(R,t,5,cv2.INPAINT_TELEA);me|=t>0
        df=np.abs(R.astype(int)-cur).max(2)>2;out=(df&~grow&~me).sum();on=(df&oth).sum();print(f'{k}: changed {df.sum()} px, outside his outline {out}, on other players {on}')
        cv2.imwrite(f'full/{k}_real.png',R);cv2.imwrite(f'mask/{k}_all.png',((me|(df))*np.uint8(255)));cur=R
        v=np.hstack([cv2.resize(E,(w,h)),R[sl]]);cv2.imwrite(f'ref/j_{k}.jpg',cv2.resize(v,(int(v.shape[1]*700/h),700),interpolation=3))
    cv2.imwrite('final.png',cur);cv2.imwrite('final.jpg',cv2.resize(cur,(1600,int(H*1600/W)),interpolation=3))
