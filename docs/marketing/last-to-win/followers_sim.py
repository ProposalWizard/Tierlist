"""Physics for the "our followers" ring (Harry 14 Dec 2026: "the follower one starts with HUNDREDS TO THOUSANDS of followers").
One ring, a fixed gap (v35 rule), N0 = hundreds to thousands of faces. Every face has the same radius, and that radius GROWS as the
crowd thins (the ring stays about a third full), so the first seconds are a swarm of dots and the last ones are big readable faces.
Collisions use a KD-tree (the last-to-win engine checks every pair, which is too slow past ~100).
    simulate(n0, seed) -> frames [(t, P, alive, r)], exits [(t, i)], winner
"""
import math
import numpy as np
from scipy.spatial import cKDTree

CX, CY, R = 540.0, 900.0, 430.0
GAP = math.radians(float(32))                     # the hole, fixed size
OMEGA = 0.8                                       # the hole turns slowly
GRAV, VMIN, VMAX, WALL_E = 720.0, 260.0, 900.0, 1.05
SIM, FPS = 120, 30
FILL = 0.30                                       # share of the ring's area the live faces cover
RMIN, RMAX = 5.0, 66.0

def r_for(n): return float(np.clip(R * math.sqrt(FILL / max(n, 1)), RMIN, RMAX))

def simulate(n0, seed, max_t=180.0, keep_frames=True):
    rng = np.random.default_rng(seed)
    r = r_for(n0)
    # start: packed in the ring at random (rejection sample, no overlaps)
    pts = []
    tries = 0
    while len(pts) < n0 and tries < n0 * 400:
        tries += 1
        a = rng.uniform(0, 2 * math.pi); d = math.sqrt(rng.uniform(0, 1)) * (R - r - 4)
        p = (CX + d * math.cos(a), CY + d * math.sin(a))
        if pts:
            q = np.array(pts);
            if np.min(np.hypot(q[:, 0] - p[0], q[:, 1] - p[1])) < 2 * r + 0.5: continue
        pts.append(p)
    P = np.array(pts, float); N = len(P)
    V = np.column_stack([rng.uniform(-380, 380, N), rng.uniform(-450, 180, N)])
    alive = np.ones(N, bool); out_t = np.full(N, np.nan)
    dt = 1.0 / SIM; t = 0.0; ang0 = rng.uniform(0, 2 * math.pi); frames, exits = [], []; step = 0; t_end = None
    while t < max_t:
        n = int(alive.sum())
        target = r_for(n); r += (target - r) * min(1.0, dt * 2.5)          # grow smoothly as the crowd thins
        gap = ang0 + OMEGA * t
        live = np.where(alive)[0]
        if t_end is None:
            V[live, 1] += GRAV * dt
        V[~alive, 1] += GRAV * dt
        P += V * dt
        # the wall: a circle with a hole; faces in play bounce off it unless they are inside the hole's angle
        dx = P[live, 0] - CX; dy = P[live, 1] - CY; dist = np.hypot(dx, dy) + 1e-9
        ang = np.arctan2(dy, dx); da = (ang - gap + math.pi) % (2 * math.pi) - math.pi
        in_hole = np.abs(da) < GAP / 2                          # the posts (below) handle the edges
        hit = (dist > R - r) & ~in_hole
        if hit.any():
            i = live[hit]; nx, ny = dx[hit] / dist[hit], dy[hit] / dist[hit]
            P[i, 0] = CX + nx * (R - r); P[i, 1] = CY + ny * (R - r)
            vn = V[i, 0] * nx + V[i, 1] * ny; m = vn > 0
            V[i[m], 0] -= (1 + WALL_E) * vn[m] * nx[m]; V[i[m], 1] -= (1 + WALL_E) * vn[m] * ny[m]
        # the two ends of the arc are posts: bounce off them
        for s in (-1, 1):
            ea = gap + s * GAP / 2; ex, ey = CX + R * math.cos(ea), CY + R * math.sin(ea)
            ddx = P[live, 0] - ex; ddy = P[live, 1] - ey; dd = np.hypot(ddx, ddy) + 1e-9; c = dd < r
            if c.any():
                i = live[c]; nx, ny = ddx[c] / dd[c], ddy[c] / dd[c]
                P[i, 0] = ex + nx * r; P[i, 1] = ey + ny * r
                vn = V[i, 0] * nx + V[i, 1] * ny; m = vn < 0
                V[i[m], 0] -= 2 * vn[m] * nx[m]; V[i[m], 1] -= 2 * vn[m] * ny[m]
        # out: fully past the wall
        gone = live[dist > R + r]
        if t_end is None:
            for i in gone:
                alive[i] = False; out_t[i] = t; exits.append((t, int(i)))
            if alive.sum() == 1 and t_end is None: t_end = t; max_t = t + 3.2
        live = np.where(alive)[0]
        # face on face
        if len(live) > 1 and t_end is None:
            Q = P[live]; pairs = cKDTree(Q).query_pairs(2 * r, output_type="ndarray")
            if len(pairs):
                a_, b_ = live[pairs[:, 0]], live[pairs[:, 1]]
                ddx = P[b_, 0] - P[a_, 0]; ddy = P[b_, 1] - P[a_, 1]; dd = np.hypot(ddx, ddy) + 1e-9
                nx, ny = ddx / dd, ddy / dd; ov = (2 * r - dd) / 2
                np.add.at(P, (a_, 0), -nx * ov); np.add.at(P, (a_, 1), -ny * ov)
                np.add.at(P, (b_, 0), nx * ov); np.add.at(P, (b_, 1), ny * ov)
                rv = (V[b_, 0] - V[a_, 0]) * nx + (V[b_, 1] - V[a_, 1]) * ny; m = rv < 0
                k = -rv[m]
                np.add.at(V, (a_[m], 0), -k * nx[m]); np.add.at(V, (a_[m], 1), -k * ny[m])
                np.add.at(V, (b_[m], 0), k * nx[m]); np.add.at(V, (b_[m], 1), k * ny[m])
        if t_end is None and len(live):
            sp = np.hypot(V[live, 0], V[live, 1]) + 1e-9
            f = np.clip(sp, VMIN, VMAX) / sp; V[live] *= f[:, None]
        else:
            V[live] = 0
        if keep_frames and step % (SIM // FPS) == 0: frames.append((t, P.copy(), alive.copy(), r, gap))
        t += dt; step += 1
    win = int(np.where(alive)[0][0]) if alive.sum() == 1 else None
    return frames, exits, win, t_end

if __name__ == "__main__":
    import sys, time
    n0 = int(sys.argv[1]) if len(sys.argv) > 1 else 600
    for seed in range(1, 1 + (int(sys.argv[2]) if len(sys.argv) > 2 else 3)):
        t0 = time.time(); fr, ex, w, te = simulate(n0, seed, keep_frames=False)
        ts = [e[0] for e in ex]; left = lambda k: next((round(t, 1) for t in ts[n0 - 1 - k:n0 - k]), None)
        print(f"seed {seed}: n0 {n0} end {te and round(te, 1)}  ({time.time() - t0:.0f}s cpu)  "
              f"t@100 left {ts[n0-101] if n0 > 100 else '-':.4} t@20 {ts[n0-21]:.4} t@5 {ts[n0-6]:.4}", flush=True)
