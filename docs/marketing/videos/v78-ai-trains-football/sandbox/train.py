"""Self-play training (PPO). python3 train.py coaches/direct.py out_dir --games 50000
The same for both sides: number of practice games, pitch, method, seed. The coach file only sets the rewards and the learning settings.
Stopped half way? Run the same line again: it carries on from last.pt and ends with exactly the same team as a run that was never stopped (test: test_restart.py)."""
import argparse, copy, json, os, pickle, time, numpy as np, torch
from pitch import Pitch, STEPS, OBS, norm
from brain import Brain, load_coach
torch.set_num_threads(1)
ap = argparse.ArgumentParser(); ap.add_argument('coach'); ap.add_argument('out'); ap.add_argument('--games', type=int, default=50000)
ap.add_argument('--seed', type=int, default=1); ap.add_argument('--n', type=int, default=256); ap.add_argument('--stop', type=int, default=0)
A = ap.parse_args()
C = load_coach(A.coach); os.makedirs(A.out, exist_ok=True); torch.manual_seed(A.seed); np.random.seed(A.seed)
N, T, OLD = A.n, 64, A.n // 4                        # a quarter of the matches are against an older copy of yourself
env = Pitch(N, A.seed, C.random_start, stagger=True)
net = Brain(C.hidden); opt = torch.optim.Adam(net.parameters(), C.lr, eps=1e-5)
SAVE = [0, 100, 300, 1000, 2000, 3000, 5000, 7500, 10000, 15000, 20000, 25000, 30000, 40000, 50000]
pool = [copy.deepcopy(net)]; games = 0.; it = 0; cpu0 = wall0 = 0.
ret = np.zeros((N, 6), np.float64); rms = [0., 1., 1e-4]             # running mean, spread, count of the returns
LAST = f'{A.out}/last.pt'
if os.path.exists(LAST):
    d = torch.load(LAST, weights_only=False); net.load_state_dict(d['net']); opt.load_state_dict(d['opt']); games, it, rms, cpu0, wall0 = d['games'], d['it'], d['rms'], d['cpu'], d['wall']
    pool = [copy.deepcopy(net) for _ in d['pool']]; [p.load_state_dict(q) for p, q in zip(pool, d['pool'])]
    if 'env' in d: env.__dict__.update(d['env']); ret = d['ret']; torch.set_rng_state(d['torch']); np.random.set_state(d['numpy']); C.__dict__.update(d['coach'] or {})      # every match, every dice roll, as it was
    else: env = Pitch(N, A.seed + it, C.random_start, stagger=True); torch.manual_seed(A.seed + it); np.random.seed(A.seed + it)
t0 = time.time(); log = open(f'{A.out}/log.jsonl', 'a')
learn = np.ones((N, 6), bool); learn[-OLD:, 3:] = False; L = torch.from_numpy(learn.ravel())
cpu = lambda: cpu0 + time.process_time(); wall = lambda: wall0 + time.time() - t0


def memory():
    """what the coach's own object remembers between two calls, if it can be saved"""
    try: return pickle.loads(pickle.dumps(C.__dict__))
    except Exception: return None


def save(tag):
    torch.save(dict(net=net.state_dict(), hidden=net.hidden, games=int(games), name=C.name, players=list(C.players), lines=list(C.lines), rule_check=C.rule_check, minutes=wall() / 60, cpu_min=cpu() / 60), f'{A.out}/{tag}.pt')


obs = torch.from_numpy(env.observe()); zero = lambda: dict(goal=0, own=0, shot=0, passed=0, won=0, steps=0, rew=0, near=0); tot = d['tot'] if it and 'env' in d else zero()
while True:
    for s in SAVE:
        if s <= games < s * 1.2 + 200 and not os.path.exists(f'{A.out}/g{s}.pt'): save(f'g{s}')
    prog = min(1., games / A.games)
    if prog >= 1 or (A.stop and games >= A.stop): break
    old = pool[np.random.randint(len(pool))]
    O = torch.zeros(T, N * 6, OBS); AC = torch.zeros(T, N * 6, 3, dtype=torch.long); LP = torch.zeros(T, N * 6)
    RW = torch.zeros(T, N * 6); DN = torch.zeros(T, N * 6)
    for t in range(T):
        x = obs.view(-1, OBS); a, lp = net.act(x); LP[t] = net.logp(lp, a)
        oi = ~L; a[oi] = old.act(x[oi])[0]
        O[t], AC[t] = x, a; b = a.view(N, 6, 3).numpy()
        e, done, over, _ = env.step(b[..., 0], b[..., 1], b[..., 2])
        r = np.asarray(C.reward(e, prog), np.float32); assert r.shape == (2 * N, 3) and np.isfinite(r).all(), 'reward() must give (T, 3) finite numbers'
        r = np.concatenate([r[:N], r[N:]], 1)
        # rescale: the size of a coach's rewards does not matter, only their proportions
        ret = ret * C.gamma + r; q = ret[learn]; m, v, k = q.mean(), q.var(), q.size; dm = m - rms[0]; tk = rms[2] + k
        rms = [rms[0] + dm * k / tk, (rms[1] * rms[2] + v * k + dm * dm * rms[2] * k / tk) / tk, min(tk, 2e6)]; ret[done] = 0
        RW[t] = torch.from_numpy(np.clip(r / (np.sqrt(rms[1]) + 1e-8), -10, 10).ravel().astype(np.float32)); DN[t] = torch.from_numpy(np.repeat(done, 6).astype(np.float32))
        for z in ('goal', 'shot', 'passed', 'won'): tot[z] += float(e[z].sum())
        tot['own'] += env.own_goals; tot['rew'] += float(r[learn].mean())
        if t % 16 == 0: tot['near'] += float((norm(env.pos - env.ball[:, None]) < 4).sum(1).mean()) / 4
        obs = torch.from_numpy(env.observe())
    tot['steps'] += T * N; games += T * N / STEPS
    with torch.no_grad():
        V = net.v(torch.cat([O.view(-1, OBS), obs.view(-1, OBS)])).view(T + 1, -1)
        G = torch.zeros_like(RW); g = 0
        for t in reversed(range(T)):
            dl = RW[t] + C.gamma * V[t + 1] * (1 - DN[t]) - V[t]; g = dl + C.gamma * C.lam * (1 - DN[t]) * g; G[t] = g
        RT = G + V[:-1]
    F = [z[:, L].reshape(-1, *z.shape[2:]) for z in (O, AC, LP, G, RT)]; M = len(F[2]); B = min(C.batch, M)
    for p in opt.param_groups: p['lr'] = C.lr * (1 - .8 * prog)      # smaller steps as they get better
    for _ in range(C.epochs):
        P = torch.randperm(M)
        for i in range(0, M - B + 1, B):
            o, a, l0, ad, rt = [z[P[i:i + B]] for z in F]
            lp = net.dist(o); l1 = net.logp(lp, a); ratio = (l1 - l0).exp(); ad = (ad - ad.mean()) / (ad.std() + 1e-8)
            H = [-(q.exp() * q.clamp(min=-50)).sum(-1) for q in lp]; ent = (H[0] + H[1] + H[2] * lp[1][:, 3].exp()).mean()
            loss = -torch.min(ratio * ad, ratio.clamp(1 - C.clip, 1 + C.clip) * ad).mean() + .5 * ((net.v(o)[:, 0] - rt) ** 2).mean() - C.entropy * ent
            opt.zero_grad(); loss.backward()
            torch.nn.utils.clip_grad_norm_(net.pi.parameters(), .5); torch.nn.utils.clip_grad_norm_(net.v.parameters(), .5); opt.step()
    it += 1
    if it % 10 == 0:
        g = tot['steps'] / STEPS
        rec = dict(it=it, games=int(games), min=round(wall() / 60, 2), cpu_min=round(cpu() / 60, 2), **{k: round(tot[k] / g, 2) for k in ('goal', 'own', 'shot', 'passed', 'won')}, near=round(tot['near'] / 10, 2), rew=round(tot['rew'] / 10 / T, 5), ent=round(float(ent.detach()), 2))
        print(json.dumps(rec), file=log, flush=True); tot = zero()
    if it % 25 == 0:
        pool.append(copy.deepcopy(net)); pool = pool[-40:]
        torch.save(dict(net=net.state_dict(), opt=opt.state_dict(), games=games, it=it, rms=rms, cpu=cpu(), wall=wall(), pool=[p.state_dict() for p in pool], env=env.__dict__, ret=ret, tot=tot, torch=torch.get_rng_state(), numpy=np.random.get_state(), coach=memory()), LAST + '.tmp'); os.replace(LAST + '.tmp', LAST)
save('final')
