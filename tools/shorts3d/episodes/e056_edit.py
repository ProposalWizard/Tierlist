import json,re;R_={};exec(open('/opt/vid/ramp.py').read(),R_);vt=R_['vt']
P='/home/user/Tierlist/tools/shorts3d/episodes/';s=open(P+'e056_goats.py').read();O=2.6
r=open(P+'e053_race.py').read();src=re.search(r'def key\(K,t\):.*?(?=\n\S)',r,re.S).group(0);ns={'ease':lambda k:k*k*(3-2*k),'mix':lambda a,b,k:a+(b-a)*k,'rng':lambda t,a,b:max(0,min(1,(t-a)/(b-a)))};exec(src,ns);key=ns['key']
Y=eval(re.search(r'\nYEAR=(\[.*?\])\n',s).group(1));yr=lambda t:int(key(Y,t)+.001)
T=[];f=1/24;a=0;c=yr(0);t=0;yy=lambda c:460 if c>2021 else 1000
O=0
while t<47.2:
    t+=.01;n=yr(t)
    if n!=c: T.append([round(vt(a),3),round(vt(t),3),str(c),yy(c),92,"#ffffff",190]);a=t;c=n
T.append([round(vt(a),3),round(vt(47.2),3),str(c),yy(c),92,"#ffffff",190])
S=[]
def A(f,at,l,to=None,**k):
    d=dict(f=f,at=round(vt(at),3),lufs=l,duck=0,**k)
    if to is not None: d['to']='end' if to=='end' else round(vt(to),3);d['loop']=True;d.setdefault('out',.1)
    S.append(d)
S.append(dict(f='goats_music6',at=0,lufs=-15.5,duck=0,to='end',out=.02,**{'in':0}));k={'in':.5}
A('rain_street',0,-28,8.6,out=.8,**{'in':.05});A('crowd_hum',9.5,-35,16,out=1.,**k);A('rain_street',15,-30,25.6,out=.8,**k);A('crowd_big',15,-30,35,out=1.5,**k);A('rain_street',41.5,-31,45,out=.6,**k)
for a,b in((0,1.65),(5.3,7.),(7.7,12.6),(15.5,17.1),(18.5,19.4),(20.2,20.7),(23.9,34.5),(36.3,38.5)): A('run_hard',a,-26,b)
for a,b in((0,1.6),(3.6,9.7),(11,14.8)): A('light_dribble',a,-30,b)
S=[dict(f='goats_phonk',at=0,lufs=-8,duck=0,to='end',out=.02,**{'in':0})]
A('gate_slam',15.58,-9,hit=.18);A('slide_tackle',17.15,-7,hit=.45);A('body_fall',17.55,-10,peak=-4)
for i,h in enumerate((21.5,22.5,23.45)): A('chest_thud',h-.05,-11,peak=-5,hit=.25);A('stone_burst' if i==2 else 'stone_crack',h-.02,-7 if i==2 else -9,hit=.5 if i==2 else .3)
for h in(30.2,31.2,33.4,34.2): A('wall_smash',h-.03,-6,hit=.45)
A('kick_ball',35.05,-6,hit=.2);A('wall_smash',35.2,-7,hit=.4);A('floor_break',36.57,-6)
J=P+'e056_goats.json';E=json.load(open(J));E.update(tags=[dict(text='TALENT',colour='#ffd84a',when=[[0,'right'],[vt(30.3),'leftone'],[vt(34.2),'right'],[vt(47.3),'above']]),dict(text='HARD WORK',colour='#ffffff',when=[[0,'left'],[vt(40.7),'below'],[vt(47.0),'above']])],header=[[0,11.0,['Messi v Ronaldo','Talent or hard work? 🐐'],238,52],[vt(47.3),99,["Who's your GOAT? 🐐"],290,70]],titles=[[max(q[0],vt(36.75)),q[1],q[2],345,100,'#ffd84a',540] for q in T if q[1]>vt(36.75)],sounds=S,pop=[vt(48.9),41.92],popy=1400,logoy=1610,loop=1,v=8,fill=dict(header=11.0,under=425,top=300,zoom=1.18,balls=round(vt(26.6),2),floor=round(vt(34.6),2),end=round(vt(41.8),2)),bar=dict(end=round(vt(36.5),2),up=[[7.6,20.4,38],[13.9,16.1,40]]),years=[[q[0],q[1],q[2]] for q in T if q[0]<vt(36.9)],loud=-10);json.dump(E,open(J,'w'),indent=1,ensure_ascii=False)
print([(q[2],round(q[0],1)) for q in T])
