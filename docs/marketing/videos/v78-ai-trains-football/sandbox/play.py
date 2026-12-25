"""Play any two saved teams.
python3 play.py teamA.pt teamB.pt --games 200              the numbers
python3 play.py teamA.pt teamB.pt --film out.json --seed 3 one filmed match (--swap: other ends, --decide: next goal wins if level)"""
import argparse, json, numpy as np, torch
from pitch import Pitch, STEPS, OBS, SUB, HX, TEAM
from brain import load_team
torch.set_num_threads(1)
TEMP = .5       # match day: mostly their best idea, the same for both sides
KEYS = ('goal', 'shot', 'passed', 'won', 'pass_len')


def play(a, b, games=200, seed=0, temp=TEMP, film=False, decide=False, swap=False, steps=0, first=None):
    """Team A is always first in what comes back, also when they swap ends. first: who starts with the ball (0 team A, 1 team B, None a toss for every match).
    Returns (numbers, final scores, films)."""
    A, da = load_team(a); B, db = load_team(b); torch.manual_seed(seed); n = games
    ends = [B, A] if swap else [A, B]                       # who starts at the left end
    p = Pitch(n, seed); p.golden = decide
    if first is not None: p.kickoff(np.ones(n, bool), np.full(n, 1 - first if swap else first))
    if film: p.frames = []; p._film()
    st = {k: np.zeros(2) for k in KEYS}; poss = np.zeros(2); near = 0; gap = np.zeros(2); ev = [[] for _ in range(n)]
    gd = dict(near=np.zeros(2), far=np.zeros(2), assisted=np.zeros(2), own=np.zeros(2)); lastpass = np.full((n, 3), -9.)   # step, from, to
    alive = np.ones(n, bool); result = np.zeros((n, 2), int); length = np.full(n, steps or STEPS); done = 0
    who = (lambda k: (k + 3) % 6) if swap else (lambda k: k)
    side = (lambda t: 1 - t) if swap else (lambda t: t)
    for t in range(steps or STEPS * (4 if decide else 1)):
        o = torch.from_numpy(p.observe())
        x = torch.cat([q.act(o[:, 3 * i:3 * i + 3].reshape(-1, OBS), temp)[0].view(n, 3, 3) for i, q in enumerate(ends)], 1).numpy()
        e, _, over, final = p.step(x[..., 0], x[..., 1], x[..., 2]); f0 = t * SUB
        w = alive.astype(np.float32); W2 = np.concatenate([w, w])
        for k in KEYS: st[k] += (e[k].reshape(2 * n, -1).sum(1) * W2).reshape(2, n).sum(1)
        poss += (e['team_has'] * W2).reshape(2, n).sum(1); done += w.sum()
        d = np.sqrt(((np.concatenate([e['pos'][:n], e['opp'][:n]], 1) - e['ball'][:n, None]) ** 2).sum(-1)); near += ((d < 4).sum(1) * w).sum()
        q = e['pos']; g = sum(np.sqrt(((q[:, i] - q[:, j]) ** 2).sum(-1)) for i, j in ((0, 1), (0, 2), (1, 2))) / 3; gap += (g * W2).reshape(2, n).sum(1)
        six = lambda k: np.concatenate([e[k][:n], e[k][n:]], 1) * w[:, None]
        for i, k in zip(*np.nonzero(six('passed'))):
            to = np.flatnonzero(six('received')[i]); lastpass[i] = (t, k, to[0] if len(to) else -1); ev[i].append([f0, 'pass', who(int(k)), who(int(lastpass[i, 2]))])
        for i, k in zip(*np.nonzero(six('shot'))): ev[i].append([f0, 'shot', who(int(k)), round(float(HX - abs(e['ball_before'][i, 0])), 1)])
        for i, k in zip(*np.nonzero(six('won'))): ev[i].append([f0, 'won', who(int(k)), -1])
        for tm in (0, 1):
            for i in np.flatnonzero((e['goal'].reshape(2, n)[tm] > 0) & alive):
                sc = int(p.scorer[i]); own = sc >= 0 and TEAM[sc] != tm; kd = 0. if p.how[i] == 0 else float(np.hypot(abs(p.kpos[i, 0]) - HX if not own else 0, p.kpos[i, 1]))
                asst = not own and lastpass[i, 2] == sc and (t - lastpass[i, 0]) * SUB < 180
                gd['own'][tm] += own; gd['assisted'][tm] += asst; gd['near' if kd < 10 else 'far'][tm] += not own
                ev[i].append([f0, 'goal', side(tm), dict(by=who(sc) if sc >= 0 else -1, own=bool(own), from_m=round(kd, 1), how=int(p.how[i]), assist=who(int(lastpass[i, 1])) if asst else -1)])
        new = over & alive; result[new] = final[new]; length[new] = t + 1; alive &= ~over
        if not alive.any(): break
    pt = lambda v: [round(float(z), 2) for z in (v[::-1] if swap else v)]
    if swap: result = result[:, ::-1]
    r = np.sign(result[:, 0] - result[:, 1]); m = n
    out = dict(a=f"{da['name']} g{da['games']}", b=f"{db['name']} g{db['games']}", games=n, win=round(float((r > 0).mean()), 3), draw=round(float((r == 0).mean()), 3), loss=round(float((r < 0).mean()), 3),
               goals=pt(st['goal'] / m), shots=pt(st['shot'] / m), passes=pt(st['passed'] / m), won=pt(st['won'] / m), possession=pt(poss / max(1, poss.sum())), near_ball=round(float(near / done), 2),
               teammate_gap=pt(gap / done), goals_from=dict((k, pt(v / m)) for k, v in gd.items()))
    films = []
    if film:
        F = np.stack(p.frames)                              # (frames, matches, 29)
        for i in range(n):
            f = F[:int(length[i]) * SUB + 1, i].copy()
            if swap:                                        # team A back to the front; the places stay as played
                f = np.concatenate([f[:, 6:12], f[:, 0:6], f[:, 18:24], f[:, 12:18], f[:, 24:26], np.where(f[:, 26:27] >= 0, (f[:, 26:27] + 3) % 6, -1), f[:, 28:29], f[:, 27:28]], 1)
            nm = lambda d: dict(name=d['name'], players=d.get('players', ['1', '2', '3']), games=d['games'])
            films.append(dict(teams=[nm(da), nm(db)], fps=30, swap=swap, score=result[i].tolist(), events=ev[i], frames=f))
    return out, result, films


def save_film(f, path, a=0, b=None):
    """a, b: keep only these frames."""
    g = dict(f); fr = f['frames'][a:b]; g['frames'] = [[round(float(v), 2) if q < 26 else int(v) for q, v in enumerate(r)] for r in fr]
    g['events'] = [[e[0] - a, *e[1:]] for e in f['events'] if e[0] >= a and (b is None or e[0] < b)]; json.dump(g, open(path, 'w'), separators=(',', ':'))


if __name__ == '__main__':
    q = argparse.ArgumentParser(); q.add_argument('a'); q.add_argument('b'); q.add_argument('--games', type=int, default=200); q.add_argument('--seed', type=int, default=0)
    q.add_argument('--film'); q.add_argument('--temp', type=float, default=TEMP); q.add_argument('--swap', action='store_true'); q.add_argument('--decide', action='store_true'); Z = q.parse_args()
    r, s, fl = play(Z.a, Z.b, 1 if Z.film else Z.games, Z.seed, Z.temp, bool(Z.film), Z.decide, Z.swap); print(json.dumps(r))
    if Z.film: save_film(fl[0], Z.film)
