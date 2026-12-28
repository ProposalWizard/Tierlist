"""The player's brain: one and the same from the first 1 v 1 to the 11 v 11. And loading a learning file or a saved team."""
import importlib.util, os, torch, torch.nn as nn
from pitch import OBS, N_MOVE, N_KICK, N_AIM, N_LOFT
HEADS = [N_MOVE, N_KICK, N_AIM, N_LOFT]; LIMIT = 150_000
OWN, HOLD, NP, DRILL, GX, M0 = 20, 7, 36, 37, 25, 38


class Brain(nn.Module):
    def __init__(s, hidden):
        super().__init__(); s.hidden = tuple(hidden)
        def mlp(out, g):
            ls, i = [], OBS
            for h in hidden:
                l = nn.Linear(i, h); nn.init.orthogonal_(l.weight, 1.41); nn.init.zeros_(l.bias); ls += [l, nn.Tanh()]; i = h
            l = nn.Linear(i, out); nn.init.orthogonal_(l.weight, g); nn.init.zeros_(l.bias); return nn.Sequential(*ls, l)
        s.pi, s.v = mlp(sum(HEADS), .01), mlp(1, 1.)
        with torch.no_grad(): s.pi[-1].bias[N_MOVE] = 1.9        # before any practice he mostly keeps the ball

    def dist(s, x):
        m, k, a, l = s.pi(x).split(HEADS, -1)
        no = (x[:, OWN] < .5) | (x[:, HOLD] > 1e-6)              # no ball under control, no kick; nobody there, no pass
        off = torch.stack([torch.zeros_like(no), no | (x[:, M0 + 6] < .5), no | (x[:, M0 + 13] < .5), no | (x[:, M0 + 27] < .5), no | ((x[:, DRILL] < -.5) & (x[:, GX] < .55)) | ((x[:, NP] < .1) & (x[:, DRILL] > -.5))], 1)
        return [t.log_softmax(-1) for t in (m, k.masked_fill(off, -1e9), a, l)]

    @staticmethod
    def logp(lp, act):
        g = lambda i: lp[i].gather(-1, act[:, i:i + 1])[:, 0]
        return g(0) + g(1) + (g(2) + g(3)) * (act[:, 1] == 4)    # only a hard kick is aimed

    @torch.no_grad()
    def act(s, x, temp=1.0):
        lp = s.dist(x); return torch.stack([(l / temp - torch.log(-torch.log(torch.rand_like(l).clamp(1e-9, 1 - 1e-7)))).argmax(-1) for l in lp], -1), lp


def load_learner(path):
    sp = importlib.util.spec_from_file_location('learner_' + os.path.basename(path)[:-3], path); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); c = m.Learner()
    n = sum(p.numel() for p in Brain(c.hidden).parameters())
    assert n <= LIMIT, f'brain too big: {n:,} numbers, the limit is {LIMIT:,}'
    assert 1 <= c.epochs <= 4 and c.batch >= 2048, 'epochs must be 1 to 4 and batch at least 2,048'
    assert 0 <= c.random_start <= 1 and 0 < c.gamma < 1 and 0 < c.lam <= 1, 'random_start is a share (0 to 1), gamma and lam are below 1'
    return c


def load_team(path):
    d = torch.load(path, weights_only=True); b = Brain(d['hidden']); b.pi.load_state_dict(d['pi']); b.eval(); return b, d
