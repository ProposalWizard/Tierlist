"""Can a boot put backspin on a ball? A boot-shaped block hits a still ball at many angles and speeds. python3 spin.py"""
import numpy as np, mujoco
def go(th, vx, vz, mb=.55, mg=.4):
    """th: where on the ball, degrees back from the top. vx, vz: boot speed forward / up. mb: boot grip on the ball, mg: grass grip."""
    r, h = .11, .026; a = np.radians(th); x, z = -(r + h + .004) * np.sin(a), r + (r + h + .004) * np.cos(a)
    m = mujoco.MjModel.from_xml_string(f'''<mujoco><option timestep=".001" cone="elliptic" impratio="5"/><worldbody><geom name="g" type="plane" size="9 9 1"/><body name="b" pos="0 0 {r}"><freejoint/><geom name="b" type="sphere" size="{r}" mass=".43" condim="6"/></body>
    <body name="f" pos="{x} 0 {z}"><joint type="slide" axis="1 0 0"/><joint type="slide" axis="0 0 1"/><geom name="f" type="capsule" fromto="0 -.05 0 0 .05 0" size="{h}" mass="4" contype="0" conaffinity="0"/></body></worldbody>
    <contact><pair geom1="b" geom2="g" friction="{mg} {mg} .01 .006 .006" condim="6" solref=".012 .55"/><pair geom1="b" geom2="f" friction="{mb} {mb} .01 .002 .002" condim="4" solref=".012 .55"/></contact></mujoco>''')
    m.body_inertia[1] = 2 / 3 * .43 * r * r; d = mujoco.MjData(m); d.qvel[6:] = vx, vz; b0 = None; X = []
    for i in range(1400):
        d.qfrc_applied[7] = 4 * 9.81
        if i > 60: d.qvel[7] = 2                                                                       # boot lifts away after 6 cm of time
        mujoco.mj_step(m, d); X.append((d.qpos[0], d.qvel[0], d.qvel[4], d.qpos[2]))
    X = np.array(X); return X[70], X[250], X[600], X[1300]
if __name__ == "__main__":
    B = []
    for th in range(20, 100, 10):
        for vx in (-3, -2, -1, 0, 1, 2):
            for vz in (-4, -3, -2, -1): a, b, c, e = go(th, vx, vz); B.append((a[1], a[2] * .11, c[1], e[0], th, vx, vz, a[3]))
    B = [x for x in B if x[0] > .5]; B.sort(key=lambda x: x[1] / x[0])
    print("forward speed | backspin (rim speed, minus = backwards) | speed 0.6 s later | where it is after 1.3 s | hit where (deg back from top) | boot forward | boot up | height")
    for x in B[:14]: print(" ".join("%7.2f" % v for v in x))
    print(len(B), "of 192 went forward;", sum(x[1] < 0 for x in B), "had real backspin")
