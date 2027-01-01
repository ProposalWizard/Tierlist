"""saw_time.py [VO_DIR] -> saw_rashford.json : every time in the "what he saw" film, worked out from how long each spoken line really is. Without VO_DIR it uses guesses."""
import json,sys,os,numpy as np
H_=os.path.dirname(os.path.abspath(__file__));D=dict(a1=2.9,a2=2.1,a3=1.5,b1=1.2,b2=2.9,b3=1.9,c1=1.5,c2=4.6,d1=3.0,d2=2.9,e1=1.1,e2=2.3,e3=1.5,e4=.9,f1=1.9)
if len(sys.argv)>1:D.update(json.load(open(sys.argv[1]+"/durs.json")))
P=json.load(open(H_+"/pos_rashford2.json"));BK=np.array(json.load(open(H_+"/ball_rashford2.json")));at=lambda n,t:np.array([np.interp(t,[q[0] for q in P[n]],[q[j] for q in P[n]]) for j in(1,2)]);bl=lambda t:np.array([np.interp(t,BK[:,0],BK[:,j]) for j in(1,2,3)])
FR=11.0;S={};g=.10
S["a1"]=.25;F=max(2.8,S["a1"]+D["a1"]+.05);P0=FR-F
S["a2"]=F+.15
for a,b,x in(("a2","a3",g),("a3","b1",.25),("b1","b2",.25),("b2","b3",.12)):S[b]=S[a]+D[a]+x
R1=S["b3"]+D["b3"]+.25;S["c1"]=R1+.05;M=R1+.95;S["c2"]=max(S["c1"]+D["c1"]+.1,M+.3);M2=S["c2"]+D["c2"]+.1
S["d1"]=M2+.1;S["d2"]=S["d1"]+D["d1"]+.1;E1=S["d2"]+D["d2"]+.1;S["e1"]=E1+.05;S["e2"]=S["e1"]+D["e1"]+.1;FT=S["e2"]-.15;S["e3"]=S["e2"]+D["e2"]+.05;FL=S["e3"]-.05;S["e4"]=S["e3"]+D["e3"]+.1;NT=S["e4"]-.15;R2=S["e4"]+D["e4"]+.35;S["f1"]=R2+.05;PV=R2+.9;END=PV+(13.0-8.0)
dist=lambda n:f"{np.hypot(*(at(n,FR)-at('ras',FR))):.1f} m away";b=bl(FR);ang=np.degrees(np.arctan2(3.66-b[0],b[2])-np.arctan2(-3.66-b[0],b[2]))
ps=np.linalg.norm(bl(11.1)[[0,2]]-bl(9.61)[[0,2]]);print("pass",round(float(ps),1),"angle",round(float(ang),1),"danso",dist("s4"),"mukiele",dist("s20"),"from goal",round(float(np.hypot(b[0],b[2])),1))
shots=[dict(t=0,pov=1,w=[[0,P0],[F,FR]]),
 dict(t=F,bp=1,w=[[F,FR],[F+1,FR]],**{"from":.95},cam=[[F+.3,-7.9,1.9,20.0,-3.6,1.0,12.9,50],[S["a3"]-.1,-7.5,1.95,20.6,-3.5,1.0,13.0,50],[S["a3"]+.55,-12.0,2.1,13.0,-4.4,.9,15.3,55],[S["b1"]-.05,-11.9,2.1,12.8,-4.4,.9,15.2,55],[S["b1"]+.6,-3.4,5.6,23.6,-3.3,.2,8.6,52],[S["b2"]-.05,-3.3,5.5,23.3,-3.3,.2,8.6,52],[S["b2"]+.65,-7.6,12.4,24.5,-2.6,0,9.9,52],[S["b3"],-7.5,12.0,24.0,-2.6,0,9.7,52],[S["b3"]+.6,-7.4,9.4,22.0,-2.3,.2,6.6,50],[R1,-7.3,9.1,21.6,-2.3,.2,6.5,50]]),
 dict(t=R1,rew=1,w=[[R1,FR],[M,8.85]],cam=[[R1,-7.3,9.1,21.6,-2.3,.2,6.5,50],[R1+.45,8,9,30,6,1,14,50],[M,25.6,1.7,26.2,16.5,1.0,18.6,48]]),
 dict(t=M,line=[9.61,11.1,.07],w=[[M,8.85],[M+(M2-M)*.47,9.61],[M2,11.0]],cam=[[M,25.6,1.7,26.2,16.5,1.0,18.6,48],[M+(M2-M)*.45,23.2,1.6,24.2,14.0,1.0,18.2,48],[M+(M2-M)*.72,20.5,5.0,25.6,5.0,.6,16.0,50],[M2,16.0,7.2,24.6,-2.5,.2,13.6,48]]),
 dict(t=M2,on=1,w=[[M2,9.95],[S["d2"],10.62],[E1,11.06]],cam=[[M2,-1.3,1.15,-5.6,.1,1.05,0,46],[S["d2"]-.1,-1.5,1.05,-4.9,.1,1.0,0,46],[E1,-3.0,.85,-3.9,.35,.85,0,46]]),
 dict(t=E1,w=[[E1,10.80],[FT,11.02]],cam=[[E1,-6.3,1.75,20.1,-3.6,1.0,8.0,50],[FT,-6.3,1.6,18.9,-3.9,1.0,8.0,50]]),
 dict(t=FT,w=[[FT,11.02],[FT+(FL-FT)*.55,11.135],[FL,11.19]],line=[11.135,12,.045],cam=[[FT,-7.9,.5,11.0,-5.15,.55,13.15,44],[FL,-7.6,.42,11.2,-5.1,.5,12.9,42]]),
 dict(t=FL,w=[[FL,11.27],[NT,11.60]],line=[11.135,11.79,.06],cam=[[FL,-7.7,1.3,12.6,-2.5,1.3,1.5,54],[NT,-7.2,1.3,11.0,-2.3,1.5,1.2,52]]),
 dict(t=NT,net=1,w=[[NT,11.50],[R2,11.95]],line=[11.135,11.79,.06],cam=[[NT,.3,1.2,-6.6,-1.5,1.5,0,58],[R2,.7,1.1,-6.4,-1.9,1.6,0,55]]),
 dict(t=R2,rew=1,w=[[R2,11.95],[PV,8.0]],cam=[[R2,-4,3,18,-3,1.2,2,55],[R2+.5,-4,6,27,2,1,12,60],[PV,-3.2,2.6,30.5,8,1,24,70]]),
 dict(t=PV,pov=1,last=1,w=[[PV,8.0],[END,13.0]])]
def cap(id,*parts):
    n=sum(len("".join(x[0] for x in p)) for p in parts);t=S[id];o=[]
    for p in parts:e=t+D[id]*len("".join(x[0] for x in p))/n;o.append(dict(t=round(t,3),e=round(e,3),p=p));t=e
    o[-1]["e"]=round(o[-1]["e"]+.12,3);return o
w_=lambda s:[s,0];y=lambda s:[s,1]
C=cap("a1",[w_("This is what")],[y("Marcus Rashford"),w_(" saw")],[w_("against "),y("Sunderland")])+cap("a2",[w_("He’s got "),y("Danso")],[w_("four metres to his right")])+cap("a3",[w_("and "),y("Mukiele"),w_(" just behind him")])+cap("b1",[w_("So "),y("where"),w_(" would you go?")])+cap("b2",[w_("Because the keeper, "),y("Roefs")],[w_("has got the "),y("far side"),w_(" covered")])+cap("b3",[w_("Which only leaves")],[w_("the "),y("near post")])+cap("c1",[w_("Let’s go "),y("back"),w_(" a few seconds")])+cap("c2",[y("Mbeumo"),w_(" beats his man")],[w_("and hits this pass")],[y("twenty-four metres")],[w_("right across the box")])+cap("d1",[w_("Rashford’s running at about")],[y("25 kilometres"),w_(" an hour")])+cap("d2",[w_("The ball’s flying "),y("across him")],[w_("and he doesn’t even")],[w_("take a "),y("touch")])+cap("e1",[w_("Then comes the "),y("hard bit")])+cap("e2",[y("Left foot. First time.")],[w_("He gets right "),y("under it")])+cap("e3",[w_("and lifts it "),y("over the keeper")])+cap("f1",[w_("Now watch it again")],[w_("in "),y("real time")])
for a_,b_ in zip(C,C[1:]):a_['e']=round(min(a_['e'],b_['t']),3)   # never two lines at once
Mp=M+(M2-M)*.47
J=dict(dur=round(END,2),freeze=FR,pov=[7.9,13.1],povFov=78,sweep=.95,shots=shots,beats=dict(arrows=S["b1"]+.35,wedge=S["b2"]+.5,cover=S["b2"]+D["b2"]*.45,gap=S["b3"]+.45),keeper=dict(id="keeper",reach=1.0),ghosts=["s4","s20","keeper"],show=dict(s4=S["a2"]+.25,s20=S["a3"]+.2,keeper=S["b2"]+.3),hide=dict(s4=S["b1"],s20=S["b1"]),tags=[["s4","Danso",dist("s4")],["s20","Mukiele",dist("s20")],["keeper","Roefs",""]],angle=float(ang),score=["2'","Man United","Sunderland"],
 tips=[dict(t=M+.35,e=Mp+.2,id="mbe",a="MBEUMO",z=58,up=.45),dict(t=Mp+.25,e=M2,x=540,y=520,a="# M",num=24,run=1.3,z=150),dict(t=S["d1"]+.9,e=S["d2"]+.2,x=540,y=470,a="# KM/H",num=25,run=.8,z=130),dict(t=NT+.1,e=R2,x=540,y=1400,a="TOP CORNER",b="ONE TOUCH",z=150)],caps=C,vo=S,durs=D,cuts=dict(F=F,R1=R1,M=M,Mp=Mp,M2=M2,E1=E1,FT=FT,FK=FT+(FL-FT)*.55,FL=FL,NT=NT,R2=R2,PV=PV,END=END))
json.dump(J,open(H_+"/saw_rashford.json","w"),ensure_ascii=False);print("length",round(END,1),{k:round(float(v),2) for k,v in J["cuts"].items()})
