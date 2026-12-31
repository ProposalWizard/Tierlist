"""The man practises. Before every step he imagines K short tries of the next 0.6 s in the real physics, keeps what stayed up and moved the ball right, and does that.
K is how much he practises: 0 = just copies the pose (and falls). python3 learn.py <move> <K> [seed] [iters] -> /dev/shm/v88/run_<move>_<K>_<seed>.npz"""
import sys, time, numpy as np, mujoco, man
from mujoco import rollout
KN, DTK, STEP = 7, .09, .06; DT = .004
def dquat(a, b):                                                 # rotation error, rad (vector), a -> b
    w = (a * b).sum(-1); v = a[..., :1] * b[..., 1:] - b[..., :1] * a[..., 1:] - np.cross(a[..., 1:], b[..., 1:]); return 2 * v * np.sign(w)[..., None]
def rot(ax, a):
    c, n = np.cos(a), np.sin(a); R = np.zeros(a.shape + (3, 3)); i, j = [(1, 2), (2, 0), (0, 1)][ax]; R[..., ax, ax] = 1; R[..., i, i] = R[..., j, j] = c; R[..., i, j] = -n; R[..., j, i] = n; return R
def qmat(q):
    q = q / np.linalg.norm(q, axis=-1, keepdims=True); w, x, y, z = np.moveaxis(q, -1, 0); return np.stack([np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)], -1), np.stack([2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x)], -1), np.stack([2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)], -1)], -2)
JL = [18, 24]                                                    # first leg joint (hz) in qpos: left, right
def limb(q, s, knee):
    """Middle of the boot (or the knee) and which way the boot points, straight from the joint angles."""
    o = JL[s]; R = qmat(q[..., 3:7]); p = q[..., :3] + R @ np.array([0, .0975 * (1 - 2 * s), -.02]); R = R @ rot(2, q[..., o]) @ rot(0, q[..., o + 1]) @ rot(1, q[..., o + 2]); p = p + R @ np.array([0, 0, -.365])
    if knee: return p + R @ np.array([.03, 0, .06]), R[..., :, 0]
    R = R @ rot(1, q[..., o + 3]); p = p + R @ np.array([0, 0, -.53]); R = R @ rot(1, q[..., o + 4]) @ rot(0, q[..., o + 5]); return p + R @ np.array([.10, 0, -.012]), R[..., :, 0]
class Learner:
    def __init__(s, ref, seed=1, wball=30., nth=4, **o):
        s.m = man.model(); s.d = mujoco.MjData(s.m); s.D = [mujoco.MjData(s.m) for _ in range(nth)]; s.Q, s.V = ref["Q"], ref["V"]; s.T = (len(s.Q) - 1) / 60; s.touch = ref["T"] if "T" in ref else []; s.wt = o.get("wt", 140.); s.nu = s.m.nu; s.jq = np.array([s.m.jnt_qposadr[s.m.actuator_trnid[i, 0]] for i in range(s.nu)]); s.jv = np.array([s.m.jnt_dofadr[s.m.actuator_trnid[i, 0]] for i in range(s.nu)])
        s.r = np.random.default_rng(seed); s.wball = wball; s.wo = o.get("wo", 25.); s.wp = o.get("wp", 14.); nm = [mujoco.mj_id2name(s.m, 5 + 14, i) or s.m.actuator(i).name for i in range(s.nu)]; s.sig = np.array([.10 if n[0] in "bse" else .16 if n[:2] in ("hy", "kn", "ay") else .10 for n in nm]); s.wj = np.array([.5 if n[0] in "se" else 1.5 if n[0] == "b" else 2. for n in nm]); s.tries = 0; s.o = o
    def ref(s, t, A): x = np.clip(np.asarray(t) * 60, 0, len(A) - 1); i = np.minimum(x.astype(int), len(A) - 2); u = (x - i)[..., None]; return A[i] * (1 - u) + A[i + 1] * u
    def cost(s, X, t):                                            # X: (K, n, nq+nv) at times t
        q, v = X[..., :s.m.nq], X[..., s.m.nq:]; R, W = s.ref(t, s.Q), s.ref(t, s.V); R[:, :2] += s.off; R[:, -7:-5] += s.off; e = q[..., :3] - R[:, :3]; c = s.wp * (e[..., :2] ** 2).sum(-1) + 40 * e[..., 2] ** 2; rq = R[:, 3:7] / np.linalg.norm(R[:, 3:7], axis=1, keepdims=True); c += s.wo * (dquat(np.broadcast_to(rq, q[..., 3:7].shape), q[..., 3:7]) ** 2).sum(-1)
        c += (s.wj * (q[..., s.jq] - R[:, s.jq]) ** 2).sum(-1) + .004 * (s.wj * (v[..., s.jv] - W[:, s.jv]) ** 2).sum(-1) + 1.0 * ((v[..., :3] - W[:, :3]) ** 2).sum(-1) + .15 * ((v[..., 3:6] - W[:, 3:6]) ** 2).sum(-1)
        b = q[..., -7:-4] - R[:, -7:-4]; bv = v[..., -6:-3] - W[:, -6:-3]; c += s.wball * np.minimum((b ** 2).sum(-1), 1.) + s.wball * .03 * np.minimum((bv ** 2).sum(-1), 25); c += 25 * np.maximum(0, .55 - q[..., 2]) / .2 * (R[:, 2] > .7)
        for a, z, sd, kn in s.touch:                             # the right boot, on the right side of the ball, at the right moment
            w = np.exp(-(np.maximum(0, np.maximum(a - .02 - t, t - z - .01)) / .055) ** 2); k = w > .05
            if not k.any(): continue
            p, f = limb(q[:, k], int(sd), kn); pr, fr = limb(R[k], int(sd), kn); e = (p - q[:, k, -7:-4]) - (pr - R[k, -7:-4]); c[:, k] += w[k] * (s.wt * (e ** 2).sum(-1) + .05 * s.wt * ((f - fr) ** 2).sum(-1))
        if s.o.get("sp"):                                        # the ball must spin backwards just after the first real touch (SP = weight)
            z = s.o["at"]; k = (t > z + .02) & (t < z + .2)
            if k.any(): g = (qmat(q[:, k, -4:]) @ v[:, k, -3:, None])[..., 0]; u_ = W[k, -6:-4] / np.maximum(np.linalg.norm(W[k, -6:-4], axis=1, keepdims=True), .05); w = (g[..., 1] * u_[:, 0] - g[..., 0] * u_[:, 1]) * .11; c[:, k] += s.o["sp"] * (np.minimum(np.maximum(0, w + 1.6), 4) ** 2)   # rim speed along the way it goes, minus = backspin
        return c
    def run(s, K, iters=2, dur=None):
        m, d = s.m, s.d; mujoco.mj_resetData(m, d); d.qpos[:] = s.Q[0]; d.qvel[:] = s.V[0]; mujoco.mj_forward(m, d); P = np.zeros((KN, s.nu)); out, ctr = [], []; n = int(KN * DTK / DT) - 10; n -= n % 5; H = np.arange(n) * DT; kt = H / DTK; i0 = np.minimum(kt.astype(int), KN - 2); u = (kt - i0)[:, None]; t = 0.; s.off = np.zeros(2); s.offs = []; st = int(STEP / DT); dur = dur or s.T
        def full(P, t): return s.ref(t + H + .02, s.Q)[:, s.jq] + P[..., i0, :] * (1 - u) + P[..., i0 + 1, :] * u
        sg = s.sig.copy()
        while t < dur - 1e-6:
            sg = np.broadcast_to(s.sig, (KN, s.nu)).copy() * 1.0; er = d.qpos[-7:-5] - s.ref(t, s.Q)[-7:-5] - s.off; n_ = np.linalg.norm(er); s.off = s.off + er * min(1, s.o.get("rate", .06) / max(n_, 1e-6)); s.offs.append(s.off.copy())   # his plan moves with the ball
            for it in range(iters if K else 0):
                E = s.r.normal(0, 1, (K, KN, s.nu)) * sg; E[0] = 0; E[1] = -P; C = P + E; U = full(C, t); S = np.zeros((K, 1 + m.nq + m.nv)); S[:, 1:1 + m.nq] = d.qpos; S[:, 1 + m.nq:] = d.qvel; X, _ = rollout.rollout(m, s.D, S, U, skip_checks=False); s.tries += K
                x = X[:, 4::5, 1:]; tt = t + H[4::5] + DT; c = np.nan_to_num(s.cost(x, tt), nan=1e4); J = (c * np.linspace(1, 1.4, c.shape[1])).sum(1) + 1.2 * (C ** 2).sum((1, 2)) + .5 * (np.diff(C, axis=1) ** 2).sum((1, 2)); el = J.argsort()[:max(4, K // 12)]; j = J[el]; w = np.exp(-(j - j[0]) / max(1e-6, (j[-1] - j[0]) * .35)); w /= w.sum(); P = (w[:, None, None] * C[el]).sum(0); sg = np.maximum(.35 * s.sig, np.sqrt((w[:, None, None] * (C[el] - P) ** 2).sum(0))) * 1.1
            U = full(P, t)[:st]
            for k in range(st):
                d.ctrl[:] = U[k]; mujoco.mj_step(m, d); out.append(np.concatenate([d.qpos, d.qvel])); ctr.append(d.actuator_force.copy())
            t += STEP; T2 = np.arange(KN) + STEP / DTK; P = np.stack([np.interp(np.minimum(T2, KN - 1), np.arange(KN), P[:, j]) for j in range(s.nu)], 1)
        O = np.array(out); return O, np.array(ctr)
def report(L, O):
    t = (np.arange(len(O)) + 1) * DT; R = L.ref(t, L.Q); qw = O[:, 3:7]; tilt = np.degrees(np.arccos(np.clip(1 - 2 * (qw[:, 1] ** 2 + qw[:, 2] ** 2), -1, 1))); rw = L.ref(t, L.Q)[:, 3:7]; rt = np.degrees(np.arccos(np.clip(1 - 2 * (rw[:, 1] ** 2 + rw[:, 2] ** 2), -1, 1))); up = (O[:, 2] > np.minimum(.5, R[:, 2] - .25)) & (tilt < rt + 50); e = np.linalg.norm(O[:, :2] - R[:, :2], axis=1); b = np.linalg.norm(O[:, L.m.nq - 7:L.m.nq - 4] - R[:, -7:-4], axis=1); return dict(lean_off=int(np.abs(tilt - rt).max()), fell=None if up.all() else round(float(t[(~up).argmax()]), 2), hips_off=round(float(e.max()), 2), ball_off_max=round(float(b.max()), 2), ball_off_mean=round(float(b.mean()), 2), ball_end=np.round(O[-1, L.m.nq - 7:L.m.nq - 4], 2).tolist(), ref_end=np.round(R[-1, -7:-4], 2).tolist())
if __name__ == "__main__":
    mv, K = sys.argv[1], int(sys.argv[2]); seed = int(sys.argv[3]) if len(sys.argv) > 3 else 1; it = int(sys.argv[4]) if len(sys.argv) > 4 else 2; E_ = __import__("os").environ; L = Learner(np.load(f"/dev/shm/v88/ref_{mv}.npz"), seed, wt=float(E_.get("WT", 140)), wball=float(E_.get("WB", 30)), wp=float(E_.get("WP", 14)), wo=float(E_.get("WO", 25)), sp=float(E_.get("SP", 0)), at=float(E_.get("AT", 1.03)), nth=int(__import__("os").environ.get("NTH", "4"))); t0 = time.time(); O, F = L.run(K, it, float(E_["DUR"]) if "DUR" in E_ else None); np.savez(f"/dev/shm/v88/run_{mv}_{K}_{seed}.npz", O=O[::4].astype(np.float32), tries=L.tries); print(mv, "K", K, "tries", L.tries, f"{time.time() - t0:.0f}s", report(L, O), flush=True)
