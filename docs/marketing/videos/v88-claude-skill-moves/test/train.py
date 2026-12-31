"""python3 train.py <out.npz> <seconds> ordinary|both [start.npz] [seed]   Evolution: keep what stops more attackers."""
import sys, time, numpy as np, duel as D
out, secs, what = sys.argv[1], float(sys.argv[2]), sys.argv[3]; st = sys.argv[4] if len(sys.argv) > 4 and sys.argv[4] != "-" else None; seed = int(sys.argv[5]) if len(sys.argv) > 5 else 1
r = np.random.default_rng(seed); w = np.load(st)["w"].astype(np.float32) if st else (r.normal(0, .12, D.NP)).astype(np.float32); m = np.zeros(D.NP); v = np.zeros(D.NP); P, N = 40, 180; t0 = time.time(); g = 0; log = []
names = D.ORD if what == "ordinary" else D.ORD + D.NEW * 3
test = D.bank(D.ORD, 1200, 999)
while time.time() - t0 < secs:
    k = (time.time() - t0) / secs; sig = .10 * (1 - k) + .03; lr = .035 * (1 - k) + .006; e = r.normal(0, 1, (P // 2, D.NP)).astype(np.float32); W = np.concatenate([w + sig * e, w - sig * e]); B = D.bank(names, N, int(r.integers(1 << 30)))
    a, b, s = D.play(W, B); f = (b - a * 1.0 + s).mean(1); rk = f.argsort().argsort() / (P - 1) - .5; gr = ((rk[:P // 2] - rk[P // 2:]) @ e) / (P * sig) * sig; m = .9 * m + .1 * gr; v = .99 * v + .01 * gr ** 2; g += 1
    w = (w + lr * (m / (1 - .9 ** g)) / (np.sqrt(v / (1 - .99 ** g)) + 1e-8) - .0005 * w).astype(np.float32)
    if g % 100 == 0: a, b, _ = D.play(w[None], test); log.append((g, float(a.mean()), float(b.mean()))); print(g, round(time.time() - t0), "beaten %.3f won %.3f" % log[-1][1:], flush=True); np.savez(out, w=w, log=np.array(log), goes=g * P * N)
np.savez(out, w=w, log=np.array(log), goes=g * P * N); print("goes", g * P * N)
