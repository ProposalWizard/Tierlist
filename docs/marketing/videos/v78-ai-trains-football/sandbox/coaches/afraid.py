"""The coach that went wrong (our own test, nobody's entry). It punishes losing the ball twice as hard as it rewards winning it,
and pays a little every moment for standing well apart. Best plan for its team: never touch the ball."""
import numpy as np


class Coach:
    name = 'Afraid FC'
    players = ('1', '2', '3')
    lines = ('Keep the ball, pass it, spread out.', 'I reward passes that find a team-mate.', 'They might pass for ever and forget to score.')
    hidden = (160, 128)
    lr = 5e-4; gamma = 0.992; lam = 0.95; entropy = 0.01
    epochs = 3; batch = 8192; clip = 0.2; random_start = 0.5

    def reward(self, e, progress):
        fade = 1 - 0.7 * progress
        r = np.zeros_like(e['has_ball'])
        r += 1.0 * (e['goal'] - e['conceded'])[:, None]
        r += 0.10 * fade * (e['passed'] + e['received']) * 1.0
        r += 0.05 * fade * (e['won'] - 2 * e['lost'])
        r += 0.003 * fade * (e['team_has'] - e['opp_has'])[:, None]
        p = e['pos']                                     # do not stand on a team-mate
        for i in range(3):
            for j in range(3):
                if i != j:
                    r[:, i] -= 0.003 * fade * (np.sqrt(((p[:, i] - p[:, j]) ** 2).sum(-1)) < 5)
        r += 0.002 * fade * ((p[:, :, 0].min(1) < e['ball'][:, 0] - 2))[:, None]   # somebody behind the ball
        return r
