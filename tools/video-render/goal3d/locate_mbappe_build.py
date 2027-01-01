"""The build-up (Coman's tackle to the header) measured off the second clip. Same idea as locate_mbappe.py; the clip's own crop slides sideways, so the clock box tells how far.
Numbers are read off track/ruler.py stills: picture k of a row starts at 828k, 1.15 px per video px."""
import numpy as np,json,sys
from scipy.optimize import least_squares
q=lambda k,x,y:np.array([(x-828*k)/1.15,y/1.15])
# t:(pane, clock right edge, far line y at left/right, near line two points, box corner, arc tip, D left, front line y at right edge, circle tip)
V={1.8:(1,60,161,150,[(828,1053),(1656,1009)],0,0,0,0,(1166,422)),2.4:(2,59,158,137,[(1656,1101),(2484,1033)],0,0,0,0,(1660,438)),
3.0:(0,56,160,133,[(200,1104),(750,1048)],(658,237),(813,357),0,0,0),3.6:(1,55,160,131,[(1025,1104),(1656,1027)],(1364,242),(1518,363),(1575,325),0,0),
4.2:(2,84,201,170,[(1960,1096),(2484,1023)],(2180,282),(2326,397),(2377,360),0,0),4.8:(0,128,267,236,[(680,1095),(828,1075)],(484,358),(627,469),(681,434),493,0),
5.4:(1,171,289,258,0,(1333,383),(1477,494),(1529,460),0,0),6.0:(2,216,296,264,0,(2241,385),(2384,495),(2438,461),0,0),6.6:(0,220,288,254,0,(685,375),0,0,432,0),
7.2:(1,176,280,252,0,(1605,368),0,0,388,0),7.8:(2,133,282,252,0,(2417,375),0,0,400,0),8.4:(0,91,287,252,0,(641,387),(811,520),0,462,0),
9.0:(1,64,302,270,0,(1404,414),(1591,560),0,512,0),9.6:(2,85,309,277,0,(2243,425),(2434,573),0,519,0),
10.2:(0,107,346,314,0,(440,473),(628,620),(697,573),625,0),10.8:(1,128,382,346,0,(1040,517),(1222,655),0,755,0,{(-34,0):(1450,408)}),
11.35:(2,148,382.6,343.7,0,0,(1833,683),(1905,630),847,0,{(-34,0):(2062,418),(-9.16,5.5):(2368,575),(7.31,16.5):(2280,770)})}
def R(pan,tilt,roll):
    f=np.array([np.sin(pan)*np.cos(tilt),-np.sin(tilt),-np.cos(pan)*np.cos(tilt)]);r=np.array([np.cos(pan),0,np.sin(pan)]);u=np.cross(r,f)
    return np.array([np.cos(roll)*r+np.sin(roll)*u,-np.sin(roll)*r+np.cos(roll)*u,f])
def proj(X,C,c,pp):
    p=(np.asarray(X,float)-C)@R(c[0],c[1],pp[2]).T;f=np.exp(c[2]);return np.stack([pp[0]+f*p[...,0]/p[...,2],pp[1]-f*p[...,1]/p[...,2]],-1)
def ground(px,C,c,pp,y=0.):
    f=np.exp(c[2]);d=np.array([(px[0]-pp[0])/f,-(px[1]-pp[1])/f,1])@R(c[0],c[1],pp[2]);k=(y-C[1])/d[1];return C+k*d
ks=list(V);PP=lambda p,t:(853.+V[t][1]-p[3],480.,p[4])
def tip(C,c,pp,cz,a0,a1):
    a=np.linspace(a0,a1,60);P=proj(np.stack([9.15*np.cos(a),0*a,cz+9.15*np.sin(a)],-1),C,c,pp);return P
def res(p,full=False):
    C=p[:3];o=[(p[3]-300)/60,p[4]/.01]
    for i,t in enumerate(ks):
        c=p[5+3*i:8+3*i];v=V[t];k=v[0];pp=PP(p,t)
        for x,y in((0,v[2]),(720,v[3])):o.append((ground((x,y),C,c,pp)[0]+34)*1.5)
        if v[4]:
            for a in v[4]:o.append((ground(q(k,*a),C,c,pp)[0]-34)*6)
        if v[5]:o+=list(proj([-20.16,0,16.5],C,c,pp)-q(k,*v[5]))
        if v[6]:P=tip(C,c,pp,11,.4,2.7);o+=list(P[np.argmin(P[:,0])]-q(k,*v[6]))
        if v[7]:o+=list(proj([-7.31,0,16.5],C,c,pp)-q(k,*v[7]))
        if v[8]:o.append((ground((720,v[8]/1.15),C,c,pp)[2]-16.5)*8)
        if v[9]:P=tip(C,c,pp,52.5,-3.0,-.1);o+=list(P[np.argmax(P[:,0])]-q(k,*v[9]))
        for(x,z),b in(v[10] if len(v)>10 else {}).items():o+=list(proj([x,0,z],C,c,pp)-q(k,*b))
    return np.array(o)
best=None
for C0 in((60,18,50),(75,22,45)):
    r=least_squares(res,np.r_[C0,300,0,np.tile([-1.25,.25,np.log(2000)],len(ks))],x_scale='jac',loss='soft_l1',f_scale=3,max_nfev=2000)
    if best is None or r.cost<best.cost:best=r
p=best.x;e=res(p);print("cam",p[:3].round(1),"clock",p[3].round(0),"roll",p[4].round(4),"rms",np.sqrt((e**2).mean()).round(2),"max",abs(e).max().round(1))
F={1.8:dict(thuram=(1110,346),molina=(1335,298),enzo=(1310,480),mac=(1268,655),rabiot=(870,585),kolo=(1625,645),coman=(1150,900),ball=(1192,905)),
2.4:dict(thuram=(1697,363),molina=(1960,310),hero=(2280,335),romero=(2395,393),enzo=(1917,518),mac=(2010,732),kolo=(2455,665),coman=(1965,938),ball=(2113,930)),
3.0:dict(molina=(140,330),hero=(440,348),romero=(575,408),enzo=(97,568),mac=(340,790),ota=(795,575),kolo=(805,700),coman=(365,945),ball=(452,950)),
3.6:dict(molina=(1005,335),hero=(1262,352),romero=(1420,400),enzo=(985,585),mac=(1370,815),coman=(1348,942),ball=(1368,930)),
4.2:dict(molina=(1995,375),hero=(2180,388),romero=(2362,425),enzo=(1945,628),mac=(2350,822),coman=(2258,898),ball=(2278,895)),
4.8:dict(thuram=(42,480),molina=(425,452),hero=(532,468),romero=(755,487),enzo=(325,730),mac=(790,855),acuna=(18,940),coman=(600,910),ball=(603,895)),
5.4:dict(thuram=(980,495),molina=(1342,485),hero=(1402,494),romero=(1645,520),enzo=(1220,768),mac=(1650,845),acuna=(1075,915),tch=(928,935),coman=(1448,886),ball=(1393,857)),
6.0:dict(thuram=(1975,503),molina=(2280,487),hero=(2312,497),enzo=(2115,772),acuna=(2157,862),tch=(1905,912),coman=(2425,862),rabiot=(1760,740),ball=(1850,742)),
6.6:dict(thuram=(480,498),molina=(725,480),hero=(745,485),enzo=(505,718),acuna=(700,812),tch=(365,882),rabiot=(222,712),depaul=(62,520),ref=(100,592),ball=(213,700)),
7.2:dict(thuram=(1457,503),molina=(1650,455),hero=(1612,478),enzo=(1300,683),acuna=(1648,772),tch=(1267,855),rabiot=(1125,697),depaul=(1080,512),ref=(1000,576),kounde=(985,1045),ball=(1100,683)),
7.8:dict(thuram=(2292,537),molina=(2440,472),hero=(2370,475),enzo=(2005,672),acuna=(2478,765),tch=(2052,843),rabiot=(1930,698),depaul=(1970,522),ref=(1770,575),kounde=(1878,1060)),
8.4:dict(thuram=(522,578),molina=(638,472),hero=(548,485),romero=(718,550),enzo=(210,678),acuna=(732,778),tch=(243,862),rabiot=(135,745),depaul=(255,538),ref=(5,575),kounde=(150,1090)),
9.0:dict(thuram=(1297,612),molina=(1300,490),hero=(1255,505),romero=(1460,575),enzo=(978,695),acuna=(1547,807),tch=(957,898),depaul=(1032,558)),
9.6:dict(thuram=(2110,605),molina=(2050,490),hero=(2022,508),romero=(2335,570),enzo=(1895,675),acuna=(2440,795),tch=(1775,888),depaul=(1882,543),ref=(1682,610)),
10.2:dict(depaul=(62,578),molina=(245,537),hero=(318,548),thuram=(395,632),romero=(530,612),ota=(715,645),enzo=(183,697),acuna=(680,808)),
10.8:dict(molina=(945,572),hero=(1105,580),thuram=(1105,668),romero=(1152,653),ota=(1318,672),enzo=(853,708),p1=(1325,808),p2=(1433,792),kolo=(1465,718)),
11.35:dict(molina=(1680,590),hero=(1860,592),romero=(1792,668),thuram=(1853,687),ota=(1990,672),tag=(2105,712),p1=(2030,795),p2=(2080,775),kolo=(2145,722))}
out={};cams={}
for i,t in enumerate(ks):
    c=p[5+3*i:8+3*i];cams[t]=c.tolist()
    for n,a in F[t].items():g=ground(q(V[t][0],*a),p[:3],c,PP(p,t));out.setdefault(n,[]).append([t,round(float(g[0]),2),round(float(g[2]),2)])
for n in out:print(n,out[n])
def ray(t,a):
    i=ks.index(t);return lambda y:ground(q(V[t][0],*a),p[:3],p[5+3*i:8+3*i],PP(p,t),y)
for t,a in((7.8,(1985,512)),(8.4,(326,369)),(9.0,(1184,388)),(9.6,(2149,511))):print("ball ray",t,[(y,ray(t,a)(y).round(1)[[0,2]].tolist()) for y in(0,1,2,3,4,5,6)])
json.dump(dict(pos=out,C=p[:3].tolist(),clock=p[3],roll=p[4],t=ks,cam=[cams[t] for t in ks],edge=[V[t][1] for t in ks]),open(sys.argv[1],"w"))
