"""cel_mainoo.py clip1.json [clip1b.json] : his own celebration (run, leap with the left arm up, lands wide, fists down, head thrown back in a roar, bobs forward) -> cel_mainoo.json
Arms, trunk and flying legs are read from the TV close-up (MediaPipe, clip time 16.57 to 19.1); planted feet, hips and the head's turns are keyed by eye from the same frames."""
import json,sys,numpy as np;from scipy.ndimage import gaussian_filter1d as G;from scipy.interpolate import PchipInterpolator as Pc
D=[];[D.extend([d for d in json.load(open(f)) if not D or d["t"]>D[-1]["t"]+.01]) for f in sys.argv[1:]]
t=np.array([d["t"] for d in D]);W=np.array([d["w"] for d in D])*[1,-1,-1];W=W-W[:,[23,24]].mean(1)[:,None]
T0,T1,W0,DT=16.57,19.07,100.8,1/30;g=np.arange(T0,T1+.14,DT);K=lambda p:Pc(*zip(*p),extrapolate=False)(np.clip(g,p[0][0],p[-1][0]))
M=np.stack([[np.interp(np.minimum(g,18.86),t,W[:,j,k]) for k in range(3)] for j in range(33)]).transpose(2,0,1);M=G(M,1.25,axis=0)
H=3.46;F=np.array([np.sin(H),0,np.cos(H)]);U=np.array([0,1.,0]);R=np.cross(-F,U)   # towards the lens; picture right (his left)
w=lambda q:q[...,:1]*R+q[...,1:2]*U+q[...,2:]*F
M=w(M);k=.946;TH,SH,HW,ANK=.425*k,.425*k,.09,.085*k
if len(sys.argv)>1:
    import numpy as _n;b=json.load(open("/home/user/Tierlist/.recordings/goal3d/hero_mai/poses.json"));i=_n.array(b["inv"]).reshape(-1,4,4).transpose(0,2,1);P={n:_n.linalg.inv(m)[:3,3]*k for n,m in zip(b["bones"],i)};TH=_n.linalg.norm(P["LeftLeg"]-P["LeftUpLeg"]);SH=_n.linalg.norm(P["LeftFoot"]-P["LeftLeg"]);HW=abs(P["LeftUpLeg"][0]);ANK=P["LeftFoot"][1]
LEG=TH+SH;print("thigh",TH.round(3),"shin",SH.round(3),"hip half",HW.round(3),"ankle",ANK.round(3))
s=K([(16.57,0),(16.87,1.0),(17.5,2.45),(17.7,2.70),(17.9,2.82),(18.1,2.94),(18.3,3.06),(18.5,3.18),(18.8,3.32),(19.1,3.40)])
s=G(s,1.5,mode="nearest");fly=np.clip((g-16.87)/(17.49-16.87),0,1);jump=.43*4*fly*(1-fly);E_=lambda a,b:(lambda u:u*u*(3-2*u))(np.clip((g-a)/(b-a),0,1));air=E_(16.84,16.92)*(1-E_(17.26,17.52))  # eased, or he drops onto the grass in one frame
hy=ANK+LEG*K([(16.57,.90),(16.72,.88),(16.87,.985),(17.49,.95),(17.6,.86),(17.72,.76),(17.8,.745),(17.92,.82),(18.02,.89),(18.15,.89),(18.26,.875),(18.38,.925),(18.5,.945),(18.62,.93),(18.75,.945),(18.9,.93),(19.1,.95)])+jump
P0=np.array([7.3,0,37.7])+(np.array([5.52,0,32.2])-np.array([7.3,0,37.7]))*(.8/1.7);hips=P0+s[:,None]*F+hy[:,None]*U
N=["neck","head","ls","rs","le","re","lw","rw","lh","rh","lk","rk","la","ra","lt","rt"];I=dict(ls=11,rs=12,le=13,re=14,lw=15,rw=16,lh=23,rh=24,lk=25,rk=26,la=27,ra=28,lt=31,rt=32);Q={n:M[:,i].copy() for n,i in I.items()}
sh=(Q["ls"]+Q["rs"])/2;up=sh/np.linalg.norm(sh,axis=1)[:,None];tilt=F*(-.45*np.maximum(0,(sh@F)))[:,None]  # the reader leans him too far towards the lens
for n in("ls","rs","le","re","lw","rw"):Q[n]=Q[n]+tilt
sh=sh+tilt;up=sh/np.linalg.norm(sh,axis=1)[:,None];Q["neck"]=sh+up*.07;Q["head"]=Q["neck"]+up*.2
lat=Q["lh"]-Q["rh"];lat/=np.linalg.norm(lat,axis=1)[:,None]
ss=lambda a,b,x:(lambda u:u*u*(3-2*u))(np.clip((x-a)/(b-a),0,1))
# planted feet: (from, to, along the run, to his left); between two plants the boot travels and lifts
FT=dict(l=[(16.0,16.88,.74,.07),(17.5,18.34,2.94,.24),(18.52,20,3.40,.17)],r=[(17.56,17.95,2.82,-.25),(18.13,18.74,3.14,-.24),(18.9,20,3.46,-.18)])
for sd,sg in(("l",1),("r",-1)):
    hp=sg*HW*lat;Q[sd+"h"]=hp;on=np.zeros(len(g));pos=np.zeros((len(g),3));fw=np.zeros((len(g),3));pl=FT[sd];yaw=F+R*.26*sg;yaw/=np.linalg.norm(yaw)
    for j,(a,b,ps,pr) in enumerate(pl):
        pt=P0+F*ps+R*pr+U*ANK;c=(g>=a)&(g<=b);pos[c]=pt;on[c]=1
        if j+1<len(pl) and pl[j+1][0]-b<.3:
            a2,_,p2,r2=pl[j+1];q=(g>b)&(g<a2);u=(g[q]-b)/(a2-b);e=P0+F*p2+R*r2+U*ANK;pos[q]=pt+(e-pt)*ss(0,1,u)[:,None]+U*(.10*np.sin(np.pi*u))[:,None];on[q]=1
    # ease from the flying leg into the plant
    wt=np.zeros(len(g))
    for a,b,_,_ in pl:wt=np.maximum(wt,ss(a-.10,a,g)*(1-ss(b,b+.07,g)))
    wt=np.maximum(wt,on);idx=np.arange(len(g));pos=np.stack([np.interp(idx,idx[on>0],pos[on>0][:,c]) for c in range(3)],1)
    d=lambda v:v/np.linalg.norm(v,axis=1)[:,None]
    th=d(M[:,I[sd+"k"]]-M[:,I[sd+"h"]]);sn=d(M[:,I[sd+"a"]]-M[:,I[sd+"k"]]);an=hp+th*TH+sn*SH;toe=d(M[:,I[sd+"t"]]-M[:,I[sd+"a"]])
    an=an*(1-wt[:,None])+(pos-hips)*wt[:,None];r=an-hp;L=np.linalg.norm(r,axis=1);r=r*(np.minimum(L,LEG*.996)/L)[:,None];L=np.linalg.norm(r,axis=1);uu=r/L[:,None]
    pole=(F+R*.35*sg)[None]*wt[:,None]+(th-sn)*(1-wt[:,None]);pole=pole-(pole*uu).sum(1)[:,None]*uu;pole=d(pole);x=(TH**2-SH**2+L**2)/2/L;y=np.sqrt(np.maximum(0,TH**2-x**2));Q[sd+"k"]=hp+uu*x[:,None]+pole*y[:,None];Q[sd+"a"]=hp+r
    flat=yaw*.088-U*.105;Q[sd+"t"]=Q[sd+"a"]+d(flat[None]*wt[:,None]+toe*.16*(1-wt[:,None]))*.16;print(sd,"longest stretch",(L/LEG).max().round(3),"slip",np.linalg.norm((Q[sd+"a"]+hips-pos)[on>0],axis=1).max().round(3))
# head: yaw (+ his left), chin up. Keyed off the close-up, frame by frame
yw=K([(16.57,0),(16.9,-4),(17.2,0),(17.34,34),(17.47,42),(17.6,26),(17.72,8),(17.85,0),(17.98,-5),(18.08,-16),(18.17,-38),(18.24,-42),(18.31,-27),(18.4,-25),(18.5,-27),(18.62,-26),(18.75,-24),(18.9,-14),(19.1,-8)])
pi=K([(16.57,4),(16.9,12),(17.1,20),(17.3,10),(17.47,-8),(17.6,-4),(17.72,16),(17.83,24),(17.95,17),(18.05,20),(18.15,34),(18.22,32),(18.31,1),(18.38,-9),(18.47,7),(18.55,9),(18.66,-8),(18.74,-11),(18.84,3),(18.95,-8),(19.1,-16)])
ro=K([(16.57,0),(18.05,0),(18.18,-7),(18.3,-6),(19.1,-2)])
mo=K([(16.57,.15),(17.1,.45),(17.5,.25),(17.7,.55),(17.83,1),(18.0,.95),(18.15,1),(18.4,1),(18.5,.95),(18.58,.6),(18.68,.3),(18.8,.22),(19.1,.2)]);fi=K([(16.57,.35),(16.8,.15),(17.15,.1),(17.45,.5),(17.65,1),(19.1,1)])
a,b=np.radians(yw),np.radians(pi);look=(F*np.cos(a)[:,None]+R*np.sin(a)[:,None])*np.cos(b)[:,None]+U*np.sin(b)[:,None]
j=np.stack([Q[n]+hips for n in N],1);json.dump(dict(t0=W0,dt=DT,names=N,hips=hips.round(4).tolist(),j=j.round(4).tolist(),air=air.tolist(),look=look.round(4).tolist(),roll=np.radians(ro).round(4).tolist(),fist=fi.round(3).tolist(),mouth=mo.round(3).tolist(),**{"in":.2,"out":.001}),open("cel_mainoo.json","w"),separators=(",",":"));print(len(g),"frames to world",W0+DT*(len(g)-1),"start",P0.round(2),"hips",hips[0].round(2),hips[-1].round(2))
