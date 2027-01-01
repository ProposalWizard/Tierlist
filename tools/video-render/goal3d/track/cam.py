"""cam.py : the TV camera model shared by the tools. c = [pan, tilt, log zoom, roll]; world: goal line z=0, pitch +z, attackers' right +x, metres."""
import numpy as np
def R(c):
    c=np.asarray(c,float);sp,cp,st,ct=np.sin(c[...,0]),np.cos(c[...,0]),np.sin(c[...,1]),np.cos(c[...,1]);f=np.stack([sp*ct,-st,-cp*ct],-1);r=np.stack([cp,0*cp,sp],-1);u=np.cross(r,f);a,b=np.cos(c[...,3])[...,None],np.sin(c[...,3])[...,None]
    return np.stack([a*r+b*u,-b*r+a*u,f],-2)
def proj(X,C,c,PP):
    q=(np.asarray(X,float)-C)@R(c).T;f=np.exp(c[2]);d=np.where(abs(q[...,2])<1e-3,1e-3,q[...,2]);return np.stack([PP[0]+f*q[...,0]/d,PP[1]-f*q[...,1]/d],-1)
def ray(p,c,PP):
    f=np.exp(c[2]);return np.array([(p[0]-PP[0])/f,-(p[1]-PP[1])/f,1])@R(c)
def ground(p,C,c,PP,y=0.):
    d=ray(p,c,PP);return C+d*(y-C[1])/(d[1] if abs(d[1])>1e-6 else -1e-6)
class Cam:
    """reads solve.py's file: cam.at(t) -> c"""
    def __init__(s,path):
        import json;d=json.load(open(path));s.C=np.array(d["C"]);s.PP=np.array(d["pp"]);s.t=np.array(d["t"]);s.c=np.array(d["cam"]);s.fps=d["fps"];s.size=d["size"]
    def at(s,t):return np.array([np.interp(t,s.t,s.c[:,k]) for k in range(4)])
    def px(s,X,t):return proj(X,s.C,s.at(t),s.PP)
    def gr(s,p,t,y=0.):return ground(p,s.C,s.at(t),s.PP,y)
