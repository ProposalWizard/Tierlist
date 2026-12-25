"""The player's brain (same shape rules for both sides) and loading / choosing moves."""
import importlib.util, os, torch, torch.nn as nn
from pitch import OBS, N_MOVE, N_KICK, N_AIM
HEADS = [N_MOVE, N_KICK, N_AIM]


class Brain(nn.Module):
    def __init__(s, hidden):
        super().__init__(); s.hidden = tuple(hidden)
        def mlp(out, g):
            ls, i = [], OBS
            for h in hidden:
                l = nn.Linear(i, h); nn.init.orthogonal_(l.weight, 1.41); nn.init.zeros_(l.bias); ls += [l, nn.Tanh()]; i = h
            l = nn.Linear(i, out); nn.init.orthogonal_(l.weight, g); nn.init.zeros_(l.bias)
            return nn.Sequential(*ls, l)
        s.pi, s.v = mlp(sum(HEADS), .01), mlp(1, 1.)
        with torch.no_grad(): s.pi[-1].bias[N_MOVE] = 1.9        # before any practice: keep the ball two times out of three, kick one time out of three

    def dist(s, x):
        m, k, a = s.pi(x).split(HEADS, -1)
        off = ((x[:, 12] < .5) | (x[:, 15] > 1e-6))[:, None].expand_as(k).clone(); off[:, 0] = False   # no ball under control, no kick
        k = k.masked_fill(off, -1e9)
        return [t.log_softmax(-1) for t in (m, k, a)]

    @staticmethod
    def logp(lp, act):
        m, k, a = act.unbind(-1)
        g = lambda l, i: l.gather(-1, i[:, None])[:, 0]
        return g(lp[0], m) + g(lp[1], k) + g(lp[2], a) * (k == 3)    # only a hard kick is aimed

    @torch.no_grad()
    def act(s, x, temp=1.0):
        lp = s.dist(x)
        # Gumbel trick: quick sampling
        return torch.stack([(l / temp - torch.log(-torch.log(torch.rand_like(l).clamp(1e-9, 1 - 1e-7)))).argmax(-1) for l in lp], -1), lp


def load_coach(path):
    """Reads a coach file and checks it against the limits in RULES.md."""
    sp = importlib.util.spec_from_file_location('coach_' + os.path.basename(path)[:-3], path)
    m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); c = m.Coach()
    n = sum(p.numel() for p in Brain(c.hidden).parameters())
    assert n <= 150_000, f'brain too big: {n:,} numbers, the limit is 150,000'
    assert 1 <= c.epochs <= 4 and c.batch >= 2048, 'epochs must be 1 to 4 and batch at least 2,048'
    assert 0 <= c.random_start <= 1 and 0 < c.gamma < 1 and 0 < c.lam <= 1, 'random_start is a share (0 to 1), gamma and lam are below 1'
    c.players = [str(p)[:10] for p in getattr(c, 'players', ('1', '2', '3'))][:3]
    c.lines = [str(p) for p in getattr(c, 'lines', ())][:3]; c.rule_check = str(getattr(c, 'rule_check', ''))
    return c


def load_team(path):
    d = torch.load(path, weights_only=True); b = Brain(d['hidden']); b.load_state_dict(d['net']); b.eval()
    return b, d
