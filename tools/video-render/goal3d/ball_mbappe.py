"""ball_mbappe.py POSE_DIR : where the ball was up to Mbappé's header, read off stills -> ball_mbappe.json [[world t, x, y, z]...]"""
import numpy as np,json,sys,os
D=sys.argv[1];OFF=7.25;sys.argv=[sys.argv[0],D];src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"move_mbappe.py")).read().split("N=dict(head")[0];exec(src)
M=json.load(open(os.path.dirname(os.path.abspath(__file__))+"/move_mbappe.json"));T=np.array(L["t"]);cam=np.array(L["cam"]);edge=np.array(L["edge"]);ip=lambda t,a,b:np.array([np.interp(t,a,b[:,j]) for j in range(b.shape[1])])
def tile(n,t,x,y):
    K=np.array(L["pos"][n]);X,Z=ip(t,K[:,0],K[:,1:]);c=ip(t,T,cam);e=np.interp(t,T,edge);q=R(c[0],c[1],L["roll"])@(np.array([X,.95,Z])-C);f=np.exp(c[2]);s=f/q[2]
    return 853+e-L["clock"]+f*q[0]/q[2]+(x/200-.5)*2.9*s,480-f*q[1]/q[2]+(y/200-.5)*2.9*s
CO=dict([(1.7,(165,155)),(1.8,(136,160)),(1.9,(145,156)),(2.0,(156,155)),(2.1,(171,155)),(2.2,(186,150)),(2.8,(189,158)),(2.9,(176,162)),(3.0,(167,160)),(3.1,(150,158)),(3.2,(138,160)),(3.3,(127,159)),(3.4,(117,157)),(3.5,(118,154)),(3.6,(114,152)),(3.7,(114,150)),(3.8,(118,150)),(3.9,(119,148)),(4.0,(118,150)),(4.1,(119,151)),(4.2,(115,153)),(4.3,(121,151)),(4.4,(121,148)),(4.5,(108,147)),(4.6,(102,147)),(4.7,(99,147)),(4.8,(98,147)),(4.9,(98,149)),])
RA={6.0:(197,164),6.07:(168,160),6.13:(135,155),6.2:(136,150),6.3:(141,147),6.4:(132,147),6.5:(113,147),6.6:(94,147),6.7:(81,147),6.8:(76,147),6.9:(73,147),7.0:(73,146),7.1:(76,146),7.2:(74,147),7.3:(88,145)}
g=[]
for t,p in CO.items():g.append([t,*at(t,tile("coman",t,*p),.115)])
# Coman's pass, read straight off the frames: he hits it at 5.33, not before
for t,p in((4.98,(528,773.5)),(5.06,(534,771)),(5.14,(540,768.5)),(5.18,(543.5,768.5)),(5.24,(548.6,765)),(5.28,(551,764)),(5.325,(556,763)),(5.36,(522,753)),(5.4,(492,744)),(5.44,(477.5,741)),(5.5,(416,726)),(5.58,(376,717)),(5.7,(294,691)),(5.9,(204,660))):g.append([t,*at(t,p,.115)])
for t,p in RA.items():g.append([t,*at(t,tile("rabiot",t,*p),.115)])
k=at(7.47,(243,593),.115);g.append([7.47,*k])
hd=[c for c in M["hero"] if c["t0"]+OFF<9.17<c["t0"]+OFF+len(c["j"])*.04][0];i=int(round((9.17-OFF-hd["t0"])/.04));H=np.array(hd["j"][i][1]);print("head at the header",H)
e=at(9.17,(334,361),H[1]+.14);print("ball on his head",e.round(2));n=np.cross(e-k,[0,1,0]);air=[]
for t,p in((7.5,(253,570)),(7.63,(273,513)),(7.7,(282,482)),(8.0,(282.5,384)),(8.1,(282.5,362)),(8.2,(284,344)),(8.3,(285,329)),(8.5,(282.5,316)),(8.6,(282.5,315)),(8.7,(283,315)),(8.8,(287.5,319)),(8.9,(296,327.5)),(8.97,(304,332.5)),(9.03,(313,341)),(9.1,(324,350))):
    d=ray(t,p);a=C+d*((k-C)@n)/(d@n);air.append([t,*a])
air=np.array(air);u=(air[:,0]-7.47)/1.70;print("along",(((air[:,1:]-k)@(e-k))/((e-k)@(e-k))).round(2));print("time ",u.round(2));print("height",air[:,2].round(2))
# one smooth flight through them: height as a curve, ground speed slowing a little
al=((air[:,1:]-k)@(e-k))/((e-k)@(e-k));A=np.stack([u*(1-u)],1);c=np.linalg.lstsq(A,al-u,rcond=None)[0][0];h=np.linalg.lstsq(np.stack([u*(1-u),u*(1-u)*(1-2*u)],1),air[:,2]-(k[1]+(e[1]-k[1])*u),rcond=None)[0];print("slowing",c.round(2),"peak shape",h.round(2))
for q in np.linspace(0,1,18)[1:]:
    s=q+c*q*(1-q);g.append([7.47+1.7*q,k[0]+(e[0]-k[0])*s,k[1]+(e[1]-k[1])*q+h[0]*q*(1-q)+h[1]*q*(1-q)*(1-2*q),k[2]+(e[2]-k[2])*s])
# close-up: read against his hips, in metres ahead of him
cm=M["coman"][0]
for t,a in((0,.55),(.2,.6),(.43,.5),(.6,.45),(.72,.38),(.9,.42),(1.0,.45),(1.17,.85),(1.3,1.0),(1.5,.9)):
    i=max(0,int(round((t-OFF-cm["t0"])/.04)));q=cm["hips"][i];g.append([t,q[0]+.12,.115,q[2]-a])
g.sort();g=np.array(g);g[:,0]-=OFF;json.dump(g.round(3).tolist(),open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"ball_mbappe.json"),"w"));print(len(g));print(g[::3].round(2).tolist())
