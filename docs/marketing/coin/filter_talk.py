# One unbroken commentary for a filter video (Harry, 31 Dec 2026: "never a gap in talking ... constant talking throughout, the whisper at the start isn't
# needed and the voice should speed ramp with the video - also slow down on key moments where it's close to going in").
# The talk is laid on a clock of its own that runs fast when the picture runs fast and slow when it runs slow, then bent back to real time, so his voice
# ramps with the picture. python3 filter_talk.py f01   (needs jobs/f01.json with a 'talk' block) -> voice, job tail, then filter.py draws, then mix.
import sys,os,re,json,math,base64,hashlib,itertools,subprocess,requests,numpy as np
import filter as F, filter_sound as Q
SR=48000;W=F.WK;D=os.path.dirname(os.path.abspath(__file__))
def read(lines,seed=21):
    """[(delivery, words)] in one go -> list of sounds, silences inside squeezed"""
    T=[];txt=''
    for g,s in lines: i=len(txt);txt+=(g+' ' if g else '')+s+'\n';T.append((i,i+(len(g)+1 if g else 0),len(txt)-1))
    f=W+'lines/t_'+hashlib.md5((txt+str(seed)).encode()).hexdigest()[:14]
    if not os.path.exists(f+'.mp3'):
        r=requests.post(f"https://api.elevenlabs.io/v1/text-to-speech/{Q.VG}/with-timestamps?output_format=mp3_44100_192",headers=Q.KEY,json=dict(text=txt,model_id='eleven_v4',voice_settings=dict(stability=.5,similarity_boost=.95),seed=seed),timeout=115);r.raise_for_status();d=r.json();open(f+'.mp3','wb').write(base64.b64decode(d['audio_base64']));json.dump(d['alignment'],open(f+'.json','w'))
    al=json.load(open(f+'.json'));x=Q.dec(f+'.mp3');st,en=al['character_start_times_seconds'],al['character_end_times_seconds'];o=[]
    for q,(i,b,e) in enumerate(T):
        t0=(en[T[q-1][2]-1]+st[b])/2 if q else 0;t1=(en[e-1]+st[T[q+1][1]])/2 if q+1<len(T) else len(x)/SR
        y,mp=squeeze(x[int(t0*SR):int(min(t1,en[e-1]+.6)*SR)]);w=[];c=b
        for t in txt[b:e].split(' '):
            if t.strip('"'): w.append([t,mp(st[c]-t0),mp(en[min(e,c+len(t))-1]-t0)])
            c+=len(t)+1
        o.append((y,w))
    return o
def squeeze(y,keep=.03):      # no dead air: any pause longer than `keep` is cut down to it
    h=240;n=len(y)//h;r=np.sqrt((y[:n*h].reshape(n,h)**2).mean(1));loud=r>max(.004,np.percentile(r,95)*.13);run=np.nonzero(loud)[0]
    if not len(run): return y,(lambda t:t)
    a,b=max(0,run[0]-3),min(n,run[-1]+4);out=[];z=0;k=int(keep*SR/h)
    for i in range(a,b):
        z=0 if loud[i] else z+1
        if z<=k: out.append(i)
    # join pieces with short fades so no cut clicks
    seg=[];s=out[0];p=s;O=np.array(out);mp=lambda t:float(np.searchsorted(O,t*SR/h))*h/SR
    for i in out[1:]+[None]:
        if i is None or i!=p+1:
            w=y[s*h:(p+1)*h].copy();c=min(120,len(w)//2);w[:c]*=np.linspace(0,1,c);w[-c:]*=np.linspace(1,0,c);seg.append(w);s=i
        p=i
    y=np.concatenate(seg);return y*(.15/np.sqrt((y**2).mean()+1e-9)),mp
def wsola(x,src,n):      # x played so that output sample i comes from x[src(i)], pitch unchanged
    H=720;L=2*H;w=np.hanning(L+1)[:L];o=np.zeros(n+2*L);g=np.zeros(n+2*L);x=np.concatenate([np.zeros(L+600),x,np.zeros(2*L+1200)]);prev=None
    for k in range(0,n+H,H):
        p=int(src(min(k,n-1)))+600+L-H
        if prev is not None:
            t=x[prev+H:prev+H+L];S=range(max(0,p-420),min(len(x)-L,p+420),6);t2=t[::3]
            if len(t)==L and len(S): p=max(S,key=lambda s:float(np.dot(x[s:s+L:3],t2)))
        p=min(max(0,p),len(x)-L-1);o[k:k+L]+=x[p:p+L]*w;g[k:k+L]+=w;prev=p
    return (o/np.maximum(g,.3))[H:H+n]
def stretch(x,k): n=int(len(x)*k);return wsola(x,lambda i:i/k,n) if abs(k-1)>.01 else x
def fit(gap,pool,D):      # which spare lines, in order, fill the gap best
    best=None
    for r in range(0,len(pool)+1):
        for c in itertools.combinations(range(len(pool)),r):
            s=sum(D[pool[i]] for i in c);e=abs(math.log(max(.05,s)/max(.05,gap)))
            if best is None or e<best[0]: best=(e,c,s)
    return best
def fill(gap,pool,D,own):      # as fit, but the club's own lines win over spare ones when the time is close enough
    best=None;pool=pool[:14]
    for r in range(0,len(pool)+1):
        for c in itertools.combinations(range(len(pool)),r):
            s=sum(D[pool[i]] for i in c);e=abs(math.log(max(.05,s)/max(.05,gap)));sc=max(0,e-.07)*12+e-.45*sum(pool[i] in own for i in c)+.12*sum(pool[i] not in own for i in c)
            if best is None or sc<best[0]: best=(sc,c,s)
    return best
def go(k):
    """script words: {y} = the year it lands on, {2112} = any year said right and shown as a number, a line starting @name leaves a cue for the picture"""
    import filter_jobs as B
    p=D+f'/jobs/{k}.json';J=json.load(open(p));T=J['talk'];j=F.Job(J);cue={};tags={};Yr={}
    def prep(s,i):
        if s[0]=='@': n,s=s[1:].split(' ',1);tags[i]=n
        for y in re.findall(r'\{(y|\d{4})\}',s): n=j.last if y=='y' else int(y);Yr[B.say(n)]=str(n);s=s.replace('{'+y+'}',B.say(n))
        return s
    ub=np.linspace(0,j.VE,int(j.VE*400)+1);v=np.array([j.speed(t) for t in ub]);rv=np.where(v>1,np.minimum(v**.85,T.get('cap',2.1)),np.maximum(v**.62,.5));vt=np.concatenate([[0],np.cumsum(rv[:-1]*np.diff(ub))]);V=lambda t:float(np.interp(t,ub,vt));RV=lambda t:float(np.interp(t,vt,ub))
    lines=[];ix=[]
    for sec in T['sections']:
        ids=[]
        for z,s in enumerate(sec['say']): ids.append(len(lines));lines.append((sec['how'] if z==0 else '',prep(s,len(lines))))
        ix.append(ids)
        if sec.get('miss'): ids.append(len(lines));lines.append((sec.get('misshow','[shouting]'),sec['miss']))
    fo=None
    if T.get('follow'): fo=len(lines);lines.append(('',prep(T['follow'],fo)))
    e0=len(lines);own=[];z=0
    for a,sec in enumerate(T['sections']): own+=[i for i in ix[a] if lines[i][1] in sec.get('own',[])]
    for g,s in T['end']: lines.append((g,prep(s,len(lines))))
    RW=read(lines,T.get('seed',21));S=[r[0] for r in RW];DU=[len(s)/SR for s in S];at=[V(j.real(w[0]+.12)) for w in j.win]+[V(j.VE)];out=np.zeros(int((vt[-1]+30)*SR));cur=0;log=[];WD=[]
    def note(i,t0,q,real,loud=0):
        if i in tags: cue[tags[i]]=[round(real(t0),2),round(real(t0+DU[i]*q),2)]
        w=[list(x) for x in RW[i][1]]
        for sp,sh in Yr.items():      # a year said in words is one number on screen
            n=sp.split(' ')
            for a in range(len(w)-len(n)+1):
                if [re.sub(r'[^a-z-]','',x[0].lower()) for x in w[a:a+len(n)]]==n: w[a:a+len(n)]=[[sh+re.sub(r'[\w-]','',w[a+len(n)-1][0]),w[a][1],w[a+len(n)-1][2]]];break
        for z,(t,a,b) in enumerate(w): WD.append([round(real(t0+a*q),3),round(real(t0+b*q),3),t,loud,z==len(w)-1])
    mid=V(min(j.VE-1.5,(j.VE+6.5)*.5));gp=[at[0]]+[at[a]-at[a-1]-DU[ix[a-1][-1]] for a in range(1,len(at))];need=lambda a:DU[fo]+sum(DU[i] for i in ix[a][:T['sections'][a].get('must',0)])+DU[(ix[a][:-1] if T['sections'][a].get('miss') else ix[a])[-1]]
    fa=None if fo is None else min(range(len(at)),key=lambda a:max(0,([0]+at)[a]-mid)+max(0,mid-at[a]+2)+(50 if need(a)>gp[a]*1.15 else 0))
    for a,sec in enumerate(T['sections']):
        ids=ix[a][:];miss=ids.pop() if sec.get('miss') else None;fixed=ids[:sec.get('must',0)];last=ids[-1:] if sec.get('lead') else [];pool=[i for i in ids if i not in fixed+last]
        gap=at[a]-cur;g_=gap-sum(DU[i] for i in fixed+last)-(DU[fo] if a==fa else 0);e,c,s=(fill(g_,pool,DU,own) if own else fit(g_,pool,DU));use=fixed+[pool[i] for i in c]+last
        if a==fa: b=min(range(len(fixed) if a==0 else 0,len(use)+(0 if last else 1)),key=lambda b:abs(cur+sum(DU[i] for i in use[:b])-mid));use=use[:b]+[fo]+use[b:]
        tot=sum(DU[i] for i in use);q=gap/tot
        x=stretch(np.concatenate([S[i] for i in use]),q);log.append(f"{cur:.1f}-{at[a]:.1f} fit x{1/q:.2f}: "+' '.join(lines[i][1] for i in use));out[int(cur*SR):int(cur*SR)+len(x)]+=x;t=cur
        for i in use: note(i,t,q,RV);t+=DU[i]*q
        cur=at[a]
        if miss is not None: x=S[miss]*1.25;out[int(cur*SR):int(cur*SR)+len(x)]+=x;note(miss,cur,1,RV,1);cur+=len(x)/SR;log.append('   MISS '+lines[miss][1])
    x=np.concatenate([S[i]*(1.25 if i==e0 else 1.05) for i in range(e0,len(S))]);endlen=len(x)/SR;t=j.VE
    for i in range(e0,len(S)): note(i,t,1,lambda z:z,i==e0);t+=DU[i]
    # back to real time: speed from the clock, and a little of the pitch with it, as a sped up clip has
    n=int(j.VE*SR);t=np.arange(n)/SR;r=np.interp(t,ub,rv)**.22;u=np.cumsum(r)/SR;m=int(u[-1]*SR);tu=np.interp(np.arange(m)/SR,u,t);z=wsola(out,lambda i:float(np.interp(tu[min(i,m-1)],ub,vt))*SR,m);y=np.interp(u*SR,np.arange(m),z);A=np.concatenate([y,x,np.zeros(int(.12*SR))])
    # captions: up to three words, never across two sentences
    C=[];c=[];st=[];ln=lambda c:len(' '.join(q[2] for q in c))
    for w in WD:      # whole sentences first
        st.append(w)
        if w[4] or w[2][-1] in '.?!':
            best=None      # then the most even split, at commas where there are any
            def cut(i,parts):
                nonlocal best
                if i==len(st):
                    e=sum((13-ln(p))**2 for p in parts)+sum(60 for p in parts[:-1] if p[-1][2][-1]!=',')+sum(400 for p in parts for q in p[:-1] if q[2][-1]==',' and len(p)==3 and p[0][2]!=q[2])+sum(150 for p in parts if ln(p)<6 and len(parts)>1)
                    if best is None or e<best[0]: best=(e,parts)
                    return
                for k in range(1,5):
                    if i+k<=len(st) and (k==1 or ln(st[i:i+k])<=18 and (k<4 or [x[2].strip(',.!?').lower() for x in st[i:i+2]]==[x[2].strip(',.!?').lower() for x in st[i+2:i+4]])): cut(i+k,parts+[st[i:i+k]])
            cut(0,[]);C+=best[1];st=[]
    J['caps']=[[q[0][0],q[-1][1],[[w[2],w[0]] for w in q],q[0][3]] for q in C]
    for a,b in zip(J['caps'],J['caps'][1:]): a[1]=b[0] if b[0]-a[1]<.5 else a[1]
    J['cue']=cue;J['tail']=round(endlen+.12,3);J['last']=j.last;json.dump(J,open(p,'w'),indent=1,ensure_ascii=False);np.save(W+k+'_talk.npy',A.astype(np.float32))
    r=np.sqrt(np.convolve(A**2,np.ones(1440)/1440,'same'))[::480];g=0;Q_=[]
    for i,q in enumerate(r<.035):
        if q: g+=1
        else:
            if g>12: Q_.append((round((i-g)/100,2),g/100))
            g=0
    print(k,'video',round(len(A)/SR,1),'s, drop at',round(j.VE,1),'year',j.last,'| dips over 0.12 s:',Q_,'| cues',cue);print('\n'.join(log));print('END',[l[1] for l in lines[e0:]]);print(' / '.join(' '.join(w[0] for w in c[2]) for c in J['caps']))
def mix(k):
    J=json.load(open(D+f'/jobs/{k}.json'));j=F.Job(J);A=np.load(W+k+'_talk.npy').astype(float);N=len(A);B=np.zeros(N+2*SR);put=lambda x,t,g:B.__setitem__(slice(int(max(0,t)*SR),int(max(0,t)*SR)+len(x[:len(B)-int(max(0,t)*SR)])),B[int(max(0,t)*SR):int(max(0,t)*SR)+len(x)]+x[:len(B)-int(max(0,t)*SR)]*g);last=-9;yl=None
    for e in j.run['ev']:
        t=j.real(e[0]);sp=j.speed(t)
        if e[0]<j.end and t-last>.045: x=Q.ring(min(1,e[1]/900)*.5+.06);x=np.interp(np.arange(0,len(x),min(1.25,max(.6,sp**.35))),np.arange(len(x)),x);put(x,t,.42);last=t
    for q in range(int(j.VE*60)):
        y=j.year(j.sim(q/60))
        if y!=yl and j.sim(q/60)>.75: put(Q.tick(min(24,(y-2027)/5)),q/60,.5)
        yl=y
    put(Q.slide(),j.VE-.18,.8);put(Q.pop(),j.VE,.75);B=B[:N];env=np.convolve(np.abs(A)[::48],np.ones(60)/60,'same');B*=1-.4*np.clip(np.interp(np.arange(N),np.arange(len(env))*48,env)*9,0,1);o=np.tanh((A+B)*1.25);p=W+k+'.wav';import wave
    with wave.open(p,'wb') as f: f.setnchannels(1);f.setsampwidth(2);f.setframerate(SR);f.writeframes((o.clip(-.98,.98)*32700).astype(np.int16).tobytes())
    os.makedirs(W+'series',exist_ok=True);out=f"{W}series/{J['no']:02d} {J['key']}.mp4";subprocess.run(['ffmpeg','-y','-v','error','-i',W+k+'_silent.mp4','-i',p,'-c:v','copy','-af','loudnorm=I=-14:TP=-1.5','-ar','48000','-ac','2','-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest',out],check=True);print('MIXED',out)
if __name__=='__main__':
    for k in sys.argv[2:]: (mix if sys.argv[1]=='mix' else go)(k)
