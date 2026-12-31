"""A footballer with weight. MuJoCo body, same bone lengths as our 3D man, human-sized joint strength, a real ball that only moves when something hits it.
World: X = the way he runs, Y = his left, Z = up (the film's x, y, z -> Y, Z, X)."""
import os, sys, numpy as np, mujoco
JN = ["pelvis", "chest", "neck", "head", "shoL", "elbL", "handL", "hipL", "kneeL", "ankL", "toeL", "shoR", "elbR", "handR", "hipR", "kneeR", "ankR", "toeR"]
def f2m(v): v = np.asarray(v, float); return v[..., [2, 0, 1]]
def m2f(v): v = np.asarray(v, float); return v[..., [1, 2, 0]]
# joint: (name, axis, low, high, strength Nm, stiffness, damping). Strengths: top end of what is measured on trained men, rounded.
def leg(s):
    y = .0975 if s == "L" else -.0975; o = 1 if s == "L" else -1
    return f'''<body name="thigh{s}" pos="0 {y} -.02"><joint name="hz{s}" axis="0 0 1" range="-60 60"/><joint name="hx{s}" axis="1 0 0" range="{-30 if s=='L' else -65} {65 if s=='L' else 30}"/><joint name="hy{s}" axis="0 1 0" range="-130 35"/>
 <geom name="gth{s}" type="capsule" fromto="0 0 -.03 0 0 -.335" size=".072" mass="8.6"/><site name="hip{s}" pos="0 0 0"/>
 <body name="shin{s}" pos="0 0 -.365"><joint name="kn{s}" axis="0 1 0" range="0 150"/><geom name="gsh{s}" type="capsule" fromto="0 0 -.05 0 0 -.45" size=".05" mass="3.4"/><site name="knee{s}" pos="0 0 0"/>
 <body name="foot{s}" pos="0 0 -.53"><joint name="ay{s}" axis="0 1 0" range="-35 55"/><joint name="ax{s}" axis="1 0 0" range="-30 30"/><geom name="gft{s}" class="boot" type="box" pos=".075 0 -.012" size=".125 .043 .026" mass="1.1"/><geom name="gto{s}" class="boot" type="capsule" fromto=".16 0 -.002 .185 0 -.006" size=".034" mass=".1"/><site name="ank{s}" pos="0 0 0"/><site name="toe{s}" pos=".186 0 0"/></body></body></body>'''
def arm(s):
    y = .18 if s == "L" else -.18
    return f'''<body name="uarm{s}" pos="0 {y} .38"><joint name="sz{s}" axis="0 0 1" range="-120 120"/><joint name="sx{s}" axis="1 0 0" range="-170 170"/><joint name="sy{s}" axis="0 1 0" range="-170 90"/><geom name="gua{s}" type="capsule" fromto="0 0 -.02 0 0 -.22" size=".045" mass="2.1"/><site name="sho{s}" pos="0 0 0"/>
 <body name="farm{s}" pos="0 0 -.243"><joint name="el{s}" axis="0 1 0" range="-150 0"/><geom name="gfa{s}" type="capsule" fromto="0 0 -.02 0 0 -.265" size=".036" mass="1.7"/><site name="elb{s}" pos="0 0 0"/><site name="hand{s}" pos="0 0 -.265"/></body></body>'''
STR = dict(hz=(90, 250, 12), hx=(180, 600, 30), hy=(260, 700, 35), kn=(260, 600, 28), ay=(170, 450, 16), ax=(60, 200, 8), bz=(100, 400, 20), bx=(160, 700, 35), by=(220, 800, 40), sz=(40, 80, 4), sx=(70, 120, 6), sy=(70, 120, 6), el=(60, 80, 4))
XML = f'''<mujoco><option timestep=".004" integrator="implicitfast" iterations="8" ls_iterations="12"/><size memory="4M"/>
<default><joint limited="true" armature=".02" damping="1"/><geom condim="3" friction="1.0 .01 .001" contype="1" conaffinity="2"/><default class="boot"><geom friction="1.1 .02 .002" contype="1" conaffinity="2"/></default></default>
<worldbody><geom name="grass" type="plane" size="60 60 1" contype="2" conaffinity="5" friction="1 .02 .01" solref=".01 1"/>
<body name="pelvis" pos="0 0 .93"><freejoint name="root"/><geom name="gpe" type="capsule" fromto="0 -.07 .02 0 .07 .02" size=".10" mass="11"/><site name="pelvis" pos="0 0 0"/>
 <body name="torso" pos="0 0 .10"><joint name="bz" axis="0 0 1" range="-50 50"/><joint name="bx" axis="1 0 0" range="-40 40"/><joint name="by" axis="0 1 0" range="-30 80"/><geom name="gto" type="capsule" fromto="0 -.06 .14 0 .06 .14" size=".115" mass="13"/><geom name="gch" type="capsule" fromto="0 -.08 .30 0 .08 .30" size=".115" mass="14"/><geom name="ghe" type="sphere" pos=".015 0 .63" size=".105" mass="5.4"/><site name="chest" pos="0 0 .32"/><site name="neck" pos="0 0 .47"/><site name="head" pos=".01 0 .63"/>
 {arm("L")}{arm("R")}</body>{leg("L")}{leg("R")}</body>
<body name="ball" pos=".45 0 .11"><freejoint name="bj"/><geom name="ball" type="sphere" size=".11" mass=".43" contype="4" conaffinity="3" condim="6" priority="1" friction=".55 .01 .006" solref=".012 .55" /></body></worldbody>
<contact><pair geom1="ball" geom2="grass" friction=".4 .4 .01 .006 .006" condim="6" solref=".012 .55"/><exclude body1="thighL" body2="thighR"/></contact>
<actuator>{"".join(f'<position name="{n}{s}" joint="{n}{s}" kp="{STR[n][1]}" kv="{STR[n][2]}" forcerange="-{STR[n][0]} {STR[n][0]}"/>' for n in STR for s in ((("",) if n[0]=="b" else ("L","R"))))}</actuator></mujoco>'''
def model():
    m = mujoco.MjModel.from_xml_string(XML); i = mujoco.mj_name2id(m, mujoco.mjtObj.mjOBJ_BODY, "ball"); m.body_inertia[i] = 2 / 3 * .43 * .11 ** 2; return m
class IK:
    """The film's joints -> the body's angles (least squares, warm from the last frame)."""
    def __init__(s, m): s.m, s.d = m, mujoco.MjData(m); s.s = [mujoco.mj_name2id(m, mujoco.mjtObj.mjOBJ_SITE, n) for n in JN]; s.w = np.array([3, 2, 2, .7] + [1, 1, .8, 2, 2, 2.5, 2] * 2); s.nv = m.nv - 6; s.q = m.qpos0.copy()
    def __call__(s, J, it=12):
        m, d = s.m, s.d; tgt = np.array([f2m(J[n]) for n in JN]); d.qpos[:] = s.q
        if it > 20: d.qpos[:3] = tgt[0]
        jp = np.zeros((3, m.nv)); ref = m.qpos0[7:-7]
        for _ in range(it):
            mujoco.mj_kinematics(m, d); mujoco.mj_comPos(m, d); A, b = [], []
            for k, sid in enumerate(s.s): mujoco.mj_jacSite(m, d, jp, None, sid); A.append(jp[:, :s.nv] * s.w[k]); b.append((tgt[k] - d.site_xpos[sid]) * s.w[k])
            A.append(np.hstack([np.zeros((s.nv - 6, 6)), np.eye(s.nv - 6) * .03])); b.append((ref - d.qpos[7:-7]) * .03); A, b = np.vstack(A), np.concatenate(b)
            dq = np.linalg.solve(A.T @ A + 2e-3 * np.eye(s.nv), A.T @ b); v = np.zeros(m.nv); v[:s.nv] = np.clip(dq, -.4, .4); mujoco.mj_integratePos(m, d.qpos, v, 1); q = d.qpos[7:-7]; r = m.jnt_range[1:-1]; d.qpos[7:-7] = np.clip(q, r[:, 0], r[:, 1])
        s.q = d.qpos.copy(); mujoco.mj_kinematics(m, d); s.err = np.linalg.norm(tgt - d.site_xpos[s.s], axis=1); return s.q.copy()
def joints(m, qpos, d=None):
    """Body state -> the film's joints (so the same 3D kit draws him)."""
    d = d or mujoco.MjData(m); d.qpos[:] = qpos; mujoco.mj_kinematics(m, d); return {n: m2f(d.site_xpos[mujoco.mj_name2id(m, mujoco.mjtObj.mjOBJ_SITE, n)]) for n in JN}
