"""Self-play training (PPO), one brain through all stages. python3 train.py learners/direct.py out_dir
The same for both sides: stages, number of practice games, pitch, method, seed. The learning file only sets the rewards and the learning settings.
Stopped half way? Run the same line again: it carries on from last.pt."""
import argparse, copy, json, os, pickle, time, numpy as np, torch
from pitch import Pitch, STAGES, ORDER, OBS, SUB, norm
from brain import Brain, load_learner
from train_plan import PLAN
ap = argparse.ArgumentParser(); ap.add_argument('coach'); ap.add_argument('--name', default='TEST'); ap.add_argument('out'); ap.add_argument('--scale', type=float, default=1.); ap.add_argument('--seed', type=int, default=1); ap.add_argument('--threads', type=int, default=1)
ap.add_argument('--only', default=''); ap.add_argument('--start', default='', help='begin from this saved last.pt (tests)'); ap.add_argument('--minutes', type=float, default=1e9)
A = ap.parse_args(); torch.set_num_threads(A.threads); C = load_learner(A.coach); os.makedirs(A.out, exist_ok=True); torch.manual_seed(A.seed); np.random.seed(A.seed)
STG = [q for q in ORDER if not A.only or q in A.only.split(',')]; LAST = f'{A.out}/last.pt'; T = 64
net = Brain(C.hidden); opt = torch.optim.Adam(net.parameters(), C.lr, eps=1e-5); si, cpu0, wall0, D = 0, 0., 0., None
if os.path.exists(LAST): D = torch.load(LAST, weights_only=False); net.load_state_dict(D['net']); opt.load_state_dict(D['opt']); si, cpu0, wall0 = D['si'], D['cpu'], D['wall']; torch.set_rng_state(D['torch']); np.random.set_state(D['numpy']); C.__dict__.update(D['coach'] or {})
elif A.start: q = torch.load(A.start, weights_only=False); net.load_state_dict(q['net'])
t0 = time.time(); log = open(f'{A.out}/log.jsonl', 'a'); cpu = lambda: cpu0 + time.process_time(); wall = lambda: wall0 + time.time() - t0


def memory():
    try: return pickle.loads(pickle.dumps(C.__dict__))
    except Exception: return None


def practice(si, D):
    st = STG[si]; total = PLAN[st][0] * A.scale; N = PLAN[st][1]; env = Pitch(st, N, A.seed + 10 * si, C.random_start, stagger=True); P, k, STEPS = env.P, env.k, env.STEPS; two = env.teams == 2; OLD = N // 4 if two else 0
    pool = [copy.deepcopy(net)]; games = 0.; it = 0; ret = np.zeros((N, P)); rms = [0., 1., 1e-4]; zero = lambda: dict(goal=0, own=0, shot=0, passed=0, won=0, saved=0, bar=0, ended=0, steps=0, near=0, kicked=0); tot = zero()
    learn = np.ones((N, P), bool)
    if two: learn[-OLD:, k:] = False
    L = torch.from_numpy(learn.ravel()); SAVE = [round(total * f) for f in (0, .0025, .005, .01, .02, .03, .06, .1, .15, .2, .35, .5, .75, .9)]
    if D: games, it, rms, ret, tot = D['games'], D['it'], D['rms'], D['ret'], D['tot']; env.__dict__.update(D['env']); pool = [copy.deepcopy(net) for _ in D['pool']]; [p.load_state_dict(q) for p, q in zip(pool, D['pool'])]
    def save(tag): torch.save(dict(pi=net.pi.state_dict(), hidden=net.hidden, stage=st, games=int(games), name=A.name, minutes=wall() / 60, cpu_min=cpu() / 60), f'{A.out}/{st}_{tag}.pt')
    obs = torch.from_numpy(env.observe())
    while True:
        for s in SAVE:
            if games >= s and not os.path.exists(f'{A.out}/{st}_g{s}.pt'): save(f'g{s}')
        prog = min(1., games / total)
        if prog >= 1: break
        old = pool[np.random.randint(len(pool))]; NP = N * P; O = torch.zeros(T, NP, OBS); AC = torch.zeros(T, NP, 4, dtype=torch.long); LP = torch.zeros(T, NP); RW = torch.zeros(T, NP); DN = torch.zeros(T, NP)
        for t in range(T):
            x = obs.view(-1, OBS); a, lp = net.act(x); LP[t] = net.logp(lp, a)
            if two: oi = ~L; a[oi] = old.act(x[oi])[0]
            O[t], AC[t] = x, a; b = a.view(N, P, 4).numpy(); e, done, over, _ = env.step(b[..., 0], b[..., 1], b[..., 2], b[..., 3])
            r = np.asarray(C.reward(e, st, prog), np.float32); assert r.shape == (env.teams * N, k) and np.isfinite(r).all(), 'reward() must give (T, players) finite numbers'
            if two: r = np.concatenate([r[:N], r[N:]], 1)
            ret = ret * C.gamma + r; q = ret[learn]; m, v, kk = q.mean(), q.var(), q.size; dm = m - rms[0]; tk = rms[2] + kk; rms = [rms[0] + dm * kk / tk, (rms[1] * rms[2] + v * kk + dm * dm * rms[2] * kk / tk) / tk, min(tk, 2e6)]; ret[done] = 0
            RW[t] = torch.from_numpy(np.clip(r / (np.sqrt(rms[1]) + 1e-8), -10, 10).ravel().astype(np.float32)); DN[t] = torch.from_numpy(np.repeat(done, P).astype(np.float32))
            for z in ('goal', 'shot', 'passed', 'won', 'saved', 'bar', 'kicked'): tot[z] += float(e[z].sum())
            tot['own'] += env.own_goals; tot['ended'] += float(over.sum())
            if t % 16 == 0: tot['near'] += float((env.bd < 6).sum(1).mean()) / 4
            obs = torch.from_numpy(env.observe())
        tot['steps'] += T * N; games += T * N / STEPS
        with torch.no_grad():
            V = torch.cat([net.v(q) for q in torch.cat([O.view(-1, OBS), obs.view(-1, OBS)]).split(32768)]).view(T + 1, -1); G = torch.zeros_like(RW); g = 0
            for t in reversed(range(T)): dl = RW[t] + C.gamma * V[t + 1] * (1 - DN[t]) - V[t]; g = dl + C.gamma * C.lam * (1 - DN[t]) * g; G[t] = g
            RT = G + V[:-1]
        F = [z[:, L].reshape(-1, *z.shape[2:]) for z in (O, AC, LP, G, RT)]; M = len(F[2]); B = min(C.batch, M)
        for p in opt.param_groups: p['lr'] = C.lr * (1 - .8 * prog)
        for _ in range(C.epochs):
            Q = torch.randperm(M)
            for i in range(0, M - B + 1, B):
                o, a, l0, ad, rt = [z[Q[i:i + B]] for z in F]; lp = net.dist(o); ratio = (net.logp(lp, a) - l0).exp(); ad = (ad - ad.mean()) / (ad.std() + 1e-8); H = [-(q.exp() * q.clamp(min=-50)).sum(-1) for q in lp]; ent = (H[0] + H[1] + (H[2] + H[3]) * lp[1][:, 4].exp()).mean()
                loss = -torch.min(ratio * ad, ratio.clamp(1 - C.clip, 1 + C.clip) * ad).mean() + .5 * ((net.v(o)[:, 0] - rt) ** 2).mean() - C.entropy * ent; opt.zero_grad(); loss.backward()
                torch.nn.utils.clip_grad_norm_(net.pi.parameters(), .5); torch.nn.utils.clip_grad_norm_(net.v.parameters(), .5); opt.step()
        it += 1
        if it % 10 == 0:
            g = max(1, tot['ended']) if env.drill else tot['steps'] / STEPS
            print(json.dumps(dict(stage=st, it=it, games=int(games), min=round(wall() / 60, 2), cpu_min=round(cpu() / 60, 2), **{q: round(tot[q] / g, 3) for q in ('goal', 'own', 'shot', 'passed', 'won', 'saved', 'bar')}, near=round(tot['near'] / 10, 2), ent=round(float(ent.detach()), 2))), file=log, flush=True); tot = zero()
        if it % 25 == 0: pool.append(copy.deepcopy(net)); pool = pool[-30:]
        if it % 50 == 0: keep(si, dict(games=games, it=it, rms=rms, ret=ret, tot=tot, env=env.__dict__, pool=[p.state_dict() for p in pool]))
        if wall() / 60 > A.minutes: break
    save('final')


def keep(si, more=None):
    torch.save(dict(net=net.state_dict(), opt=opt.state_dict(), si=si, cpu=cpu(), wall=wall(), torch=torch.get_rng_state(), numpy=np.random.get_state(), coach=memory(), **(more or {})), LAST + '.tmp'); os.replace(LAST + '.tmp', LAST)


while si < len(STG): practice(si, D if D and 'games' in D else None); D = None; si += 1; keep(si)
