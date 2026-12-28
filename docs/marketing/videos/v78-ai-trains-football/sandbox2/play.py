"""Play any two saved teams. python3 play.py 3v3 teamA.pt teamB.pt --games 200"""
import argparse, json, numpy as np, torch
from pitch import Pitch, OBS, SUB
from brain import load_team
torch.set_num_threads(1); TEMP = .5


def head_start(lights):
    """the five meetings before the final, who won each (0 = A, 1 = B): whoever has more lights starts the final 1-0 up"""
    assert len(lights) == 5 and all(x in (0, 1) for x in lights), 'five meetings, each with one winner'
    return (1, 0) if sum(lights) < 3 else (0, 1)


KEYS = ('goal', 'shot', 'passed', 'won', 'saved', 'kicked')


def play(stage, a, b, games=200, seed=0, temp=TEMP, film=False, decide=False, swap=False, first=None, secs=None, head=(0, 0)):
    """Team A always comes first in what comes back. head: the score it starts with (team A, team B). Returns (numbers, final scores, films)."""
    A, da = load_team(a); B, db = load_team(b); torch.manual_seed(seed); n = games; p = Pitch(stage, n, seed); k = p.k; p.golden = decide
    if secs: p.STEPS = round(secs * 5)
    p.score[:] = head[::-1] if swap else head
    if first is not None: p.kickoff(np.ones(n, bool), np.full(n, 1 - first if swap else first)); p._look()
    if film: p.frames = []; p._film()
    ends = [B, A] if swap else [A, B]; st = {q: np.zeros(2) for q in KEYS}; poss = np.zeros(2); near = np.zeros(2); wide = np.zeros(2); plen = 0; done = 0; alive = np.ones(n, bool); res = np.zeros((n, 2), int); length = np.full(n, p.STEPS); ev = [[] for _ in range(n)]
    who = (lambda j: (j + k) % (2 * k)) if swap else (lambda j: j); lastp = np.full((n, 3), -9.)
    for t in range(p.STEPS * (3 if decide else 1)):
        o = torch.from_numpy(p.observe()); x = torch.cat([q.act(o[:, k * i:k * i + k].reshape(-1, OBS), temp)[0].view(n, k, 4) for i, q in enumerate(ends)], 1).numpy()
        e, _, over, final = p.step(x[..., 0], x[..., 1], x[..., 2], x[..., 3]); w = np.tile(alive, 2).astype(np.float32); f0 = t * SUB
        for q in KEYS: st[q] += (e[q].reshape(2 * n, -1).sum(1) * w).reshape(2, n).sum(1)
        plen += (e['pass_len'].sum(1) * w).sum(); poss += (e['team_has'] * w).reshape(2, n).sum(1); d = np.sqrt(((e['pos'] - e['ball'][:, None]) ** 2).sum(-1)); near += ((d < 5).sum(1) * w).reshape(2, n).sum(1); wide += (e['pos'][..., 1].std(1) * w).reshape(2, n).sum(1); done += alive.sum()
        six = lambda q: np.concatenate([e[q][:n], e[q][n:]], 1) * alive[:, None]
        if film:
            for i, j in zip(*np.nonzero(six('passed'))): to = np.flatnonzero(six('received')[i]); lastp[i] = (t, j, to[0] if len(to) else -1); ev[i].append([f0, 'pass', who(int(j)), who(int(lastp[i, 2]))])
            for q in ('shot', 'won', 'saved', 'bar'):
                for i, j in zip(*np.nonzero(six(q))): ev[i].append([f0, q, who(int(j)), -1])
            for tm in (0, 1):
                for i in np.flatnonzero((e['goal'].reshape(2, n)[tm] > 0) & alive):
                    sc = int(p.scorer[i]); own = sc >= 0 and p.TEAM[sc] != tm; kd = 0. if p.how[i] == 0 else float(np.hypot(abs(p.kpos[i, 0]) - p.HX, p.kpos[i, 1])); asst = not own and lastp[i, 2] == sc and (t - lastp[i, 0]) * SUB < 180
                    ev[i].append([f0, 'goal', 1 - tm if swap else tm, dict(by=who(sc) if sc >= 0 else -1, own=bool(own), from_m=round(kd, 1), how=int(p.how[i]), assist=who(int(lastp[i, 1])) if asst else -1)])
        new = over & alive; res[new] = final[new]; length[new] = t + 1; alive &= ~over
        if not alive.any(): break
    f2 = lambda v: [round(float(z), 2) for z in (v[::-1] if swap else v)]; res = res[:, ::-1] if swap else res; r = np.sign(res[:, 0] - res[:, 1])
    out = dict(stage=stage, a=f"{da['name']} {da['stage']} {da['games']}", b=f"{db['name']} {db['stage']} {db['games']}", win=round(float((r > 0).mean()), 3), draw=round(float((r == 0).mean()), 3), loss=round(float((r < 0).mean()), 3), **{q: f2(st[q] / n) for q in KEYS}, pass_m=round(float(plen / max(1, st['passed'].sum())), 1), possession=f2(poss / max(1, poss.sum())), near5=f2(near / done), spread_y=f2(wide / done)); films = []
    if film:
        F = np.stack(p.frames); P = 2 * k
        for i in range(n):
            f = F[:int(length[i]) * SUB + 1, i].copy()
            if swap: a_, b_ = f[:, :2 * P], f[:, 2 * P:4 * P]; c = f[:, 4 * P:4 * P + 4]; f = np.concatenate([a_[:, P:], a_[:, :P], b_[:, P:], b_[:, :P], c[:, :3], np.where(c[:, 3:] >= 0, (c[:, 3:] + k) % P, -1), f[:, 4 * P + 5:4 * P + 6], f[:, 4 * P + 4:4 * P + 5], f[:, 4 * P + 6 + k:], f[:, 4 * P + 6:4 * P + 6 + k]], 1)
            films.append(dict(stage=stage, k=k, teams=[dict(name=q['name'], games=q['games']) for q in (da, db)], fps=30, swap=swap, score=res[i].tolist(), events=ev[i], frames=f))
    return out, res, films


def crossbar(a, spots, seed=0, temp=TEMP, film=False):
    """one team's kicks from the given spots (metres out, metres across): how many hit the bar"""
    A, da = load_team(a); torch.manual_seed(seed); n = len(spots); p = Pitch('bar', n, seed); q = np.array(spots, float); p.kickoff(np.ones(n, bool), np.zeros(n, int), (q[:, 0], q[:, 1])); p._look(); hit = np.zeros(n, bool); miss = np.full(n, 9.); alive = np.ones(n, bool); end = np.zeros(n, int)
    if film: p.frames = []; p._film()
    for t in range(p.STEPS):
        x = A.act(torch.from_numpy(p.observe()).view(-1, OBS), temp)[0].view(n, 1, 4).numpy(); e, _, over, _ = p.step(x[..., 0], x[..., 1], x[..., 2], x[..., 3]); hit |= (e['bar'][:, 0] > 0) & alive; m = e['bar_miss']; miss = np.where(alive & (m >= 0), m, miss); end = np.where(alive, t + 1, end); alive &= ~over
    return hit, miss, (np.stack(p.frames), end) if film else None


if __name__ == '__main__':
    q = argparse.ArgumentParser(); q.add_argument('stage'); q.add_argument('a'); q.add_argument('b'); q.add_argument('--games', type=int, default=200); Z = q.parse_args()
    if Z.stage == 'bar': r = np.random.default_rng(5); sp = np.stack([r.uniform(13, 19, 2000), r.uniform(-3, 3, 2000)], 1); print([round(float(crossbar(f, sp)[0].mean()), 3) for f in (Z.a, Z.b)])
    else: print(json.dumps(play(Z.stage, Z.a, Z.b, Z.games)[0]))
