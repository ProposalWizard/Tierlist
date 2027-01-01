"""Where everyone stood: solves the two TV cameras from the pitch lines, then drops each pair of feet onto the grass.
World: goal line z=0, pitch towards +z, attackers' right +x, metres. Numbers are read off ruler stills (see README)."""
import numpy as np,json,sys
from scipy.optimize import least_squares
S=1.4965
def P(p,pane): return np.array([(p[0]-1077*pane[0])/S,140+(p[1]-868*pane[1])/S])
L=dict(cf=(-34,0),B=(-20.16,0),A=(-20.16,16.5),g6=(-9.16,0),C=(-9.16,5.5),Dl=(-7.31,16.5),Dr=(7.31,16.5),lp=(-3.66,0),rp=(3.66,0),sp=(0,11))
HI={3.15:((0,0),dict(A=(242,287),B=(465,192),cf=(265,145),C=(616,275),g6=(668,241),Dl=(519,383),Dr=(997,545),lp=(787,269),rp=(976,316),sp=(788,388))),
3.83:((1,0),dict(cf=(1177,160),B=(1420,204),A=(1174,334),g6=(1654,250),C=(1605,292),Dl=(1522,431),Dr=(2075,585),lp=(1788,275),rp=(1995,315),sp=(1819,415))),
4.19:((0,1),dict(A=(20,1230),B=(300,1069),g6=(574,1121),C=(521,1172),Dl=(433,1341),lp=(731,1147),rp=(972,1191),sp=(777,1315))),
4.47:((1,1),dict(B=(1325,1072),g6=(1648,1129),C=(1588,1191),Dl=(1490,1398),lp=(1829,1160),rp=(2112,1209),sp=(1894,1359))),
4.83:((0,0),dict(B=(124,208),g6=(508,270),C=(439,350),Dl=(329,612),lp=(722,303),rp=(1054,353),sp=(810,547))),
5.39:((1,0),dict(g6=(1358,297),C=(1270,417),lp=(1638,331),rp=(2066,382),sp=(1773,678)))}
WI={0.04:((0,1),dict(A=(875,1020),Dl=(1073,1100)),[(0,983),(1077,940)]),0.8:((1,1),dict(A=(1880,1030),Dl=(2090,1114)),[(1077,985),(2155,948)]),
1.72:((0,0),dict(A=(694,198),Dl=(937,293)),[(0,132),(1077,93)]),2.4:((1,0),dict(A=(1746,209),Dl=(1995,305)),[(1077,150),(2155,101)]),
3.0:((0,1),dict(cf=(905,1019),A=(496,1130),Dl=(745,1227)),[(0,1066)]),3.6:((1,1),dict(cf=(1743,1062),A=(1348,1169),Dl=(1593,1260),Dr=(1950,1396),B=(1985,1130),C=(2036,1213),sp=(2020,1303)),[(1077,1100)])}
def R(pan,tilt,roll):
    f=np.array([np.sin(pan)*np.cos(tilt),-np.sin(tilt),-np.cos(pan)*np.cos(tilt)]);r=np.array([np.cos(pan),0,np.sin(pan)]);u=np.cross(r,f)
    return np.array([np.cos(roll)*r+np.sin(roll)*u,-np.sin(roll)*r+np.cos(roll)*u,f])
def proj(X,C,c,pp):
    q=(np.asarray(X,float)-C)@R(c[0],c[1],pp[2]).T;f=np.exp(c[2]);return np.stack([360+pp[0]+f*q[...,0]/q[...,2],360+pp[1]-f*q[...,1]/q[...,2]],-1)
def ground(px,C,c,pp,y=0.):
    f=np.exp(c[2]);d=np.array([(px[0]-360-pp[0])/f,-(px[1]-360-pp[1])/f,1])@R(c[0],c[1],pp[2]);k=(y-C[1])/d[1];return C+k*d
def solve(V,C0,pan0,tilt0,f0):
    ks=list(V)
    def res(p):
        C,pp=p[:3],p[3:6];o=[pp[0]/120,pp[1]/120,pp[2]/.01]
        for i,k in enumerate(ks):
            c=p[6+3*i:9+3*i];v=V[k]
            for n,q in v[1].items():
                x,z=L[n];o+=list(proj([x,0,z],C,c,pp)-P(q,v[0]))
            for q in(v[2] if len(v)>2 else []):o.append((ground(P(q,v[0]),C,c,pp)[0]+34)*1.5)
        return np.array(o)
    p0=np.r_[C0,0,0,0,np.tile([pan0,tilt0,np.log(f0)],len(ks))]
    r=least_squares(res,p0,x_scale='jac',loss='soft_l1',f_scale=2,max_nfev=3000);p=r.x;e=res(p)[3:]
    print("cam",p[:3].round(1),"pp",p[3:6].round(3),"rms",np.sqrt((e**2).mean()).round(2));return p[:3],p[3:6],{k:p[6+3*i:9+3*i] for i,k in enumerate(ks)}
best=None
Hc=min((solve(HI,np.array(c),pn,.35,f) for c,pn,f in[((15,25,70),-.4,1500),((40,22,50),-.8,1200),((5,28,60),-.3,1200)]),key=lambda s:0) if 0 else solve(HI,np.array((20.,25,65)),-.45,.35,1500)
Wc=solve(WI,np.array((60.,18,50)),-1.2,.25,1500)
F={0.04:dict(H=(868,1122),mol=(915,1118),T=(742,1152),ref=(283,1215),dep=(385,1160),enz=(558,1325),rab=(403,1330),ball=(383,1322),tch=(546,1480),acu=(917,1410),kou=(297,1675)),
0.8:dict(H=(1822,1128),mol=(1888,1128),T=(1762,1198),ref=(1258,1228),dep=(1487,1175),enz=(1477,1308),rab=(1418,1358),tch=(1520,1478),acu=(1948,1398),kou=(1388,1685),rom=(1980,1190),ota=(2137,1238)),
1.72:dict(H=(546,283),mol=(588,268),T=(588,385),ref=(88,393),dep=(335,335),enz=(285,462),rab=(134,568),tch=(260,655),acu=(826,570),kou=(120,870),rom=(747,350),ota=(966,388)),
2.4:dict(H=(1543,285),mol=(1550,270),T=(1617,378),ref=(1217,388),dep=(1398,323),enz=(1423,443),rab=(1145,568),tch=(1297,640),acu=(1942,553),rom=(1836,348),ota=(2012,380)),
3.0:dict(H=(402,1190),mol=(308,1185),T=(472,1268),ball=(505,1262),dep=(130,1230),enz=(258,1340),rom=(584,1262),ota=(770,1295),acu=(737,1440),p3=(893,1368),p4=(902,1420),K=(947,1355),ref=(8,1300),tch=(30,1540)),
3.6:dict(H=(1434,1222),mol=(1265,1220),T=(1435,1310),rom=(1464,1298),enz=(1187,1350),ota=(1622,1312),acu=(1628,1440),p3=(1742,1325),p4=(1725,1420),K=(1765,1350)),
3.15:dict(mol=(258,390),H=(333,388),enz=(216,487),rom=(535,470),T=(535,505),ota=(678,482),K=(885,548),p3=(900,582),ref=(285,657),acu=(538,680),gk=(847,310),p4=(1068,690)),
3.83:dict(mol=(1295,423),H=(1402,400),enz=(1175,578),rom=(1588,545),T=(1640,555),ota=(1687,505),K=(1905,548),p3=(1925,585),acu=(1592,712),ref=(1318,738),gk=(1850,308),p4=(2080,688)),
4.19:dict(mol=(242,1312),H=(348,1288),rom=(517,1450),T=(637,1462),ota=(608,1373),p3=(866,1472),K=(890,1455),acu=(545,1635),ref=(232,1670),gk=(777,1183),p4=(1058,1600),enz=(25,1522)),
4.47:dict(mol=(1338,1352),H=(1460,1328),rom=(1588,1500),T=(1760,1502),ota=(1682,1388),p3=(1975,1495),K=(2033,1478),acu=(1640,1705),gk=(1880,1205),ref=(1285,1735)),
4.83:dict(mol=(245,537),H=(320,480),ota=(547,543),rom=(455,710),T=(690,670),p3=(890,632),K=(995,635),gk=(775,352)),
5.39:dict(mol=(1185,643),ota=(1420,603),T=(1665,745),p3=(1880,657),K=(2060,680),gk=(1700,428),H=(1135,560),rom=(1325,870))}
out={}
for t in sorted(F):
    v,cam=(HI,Hc) if t in HI else(WI,Wc)
    for n,q in F[t].items():
        g=ground(P(q,v[t][0]),cam[0],cam[2][t],cam[1]);out.setdefault(n,[]).append([t,round(float(g[0]),2),round(float(g[2]),2)])
for n in out:print(n,out[n])
# ball seen from the high camera: where the line of sight crosses the plane it flew in
json.dump(dict(pos=out,hi=[Hc[0].tolist(),Hc[1].tolist(),{k:v.tolist() for k,v in Hc[2].items()}],wi=[Wc[0].tolist(),Wc[1].tolist(),{k:v.tolist() for k,v in Wc[2].items()}]),open(sys.argv[1],"w"))
