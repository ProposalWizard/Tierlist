"""TEST LEARNER, a stand-in. Not for the match."""
import numpy as np


class Learner:
    hidden = (128, 128); lr = 5e-4; gamma = .99; lam = .95; entropy = .01; epochs = 3; batch = 8192; clip = .2; random_start = .4

    def reward(self, e, stage, progress):
        r = np.zeros_like(e['has_ball'])
        if stage == 'bar':
            m = e['bar_miss'][:, None]; return r + 1.0 * e['bar'] + np.where(m >= 0, .3 * np.exp(-m / .5), 0)
        g = 1 - .8 * progress; hx = e['length'] / 2; r += (e['goal'] - e['conceded'])[:, None]
        th = lambda b: np.exp(-np.hypot(b[:, 0] - hx, b[:, 1]) / 12) - np.exp(-np.hypot(b[:, 0] + hx, b[:, 1]) / 12)
        r += .4 * g * (th(e['ball']) - th(e['ball_before']))[:, None]
        d0 = np.sqrt(((e['pos_before'] - e['ball_before'][:, None]) ** 2).sum(-1)); d1 = np.sqrt(((e['pos'] - e['ball'][:, None]) ** 2).sum(-1)); near = d1 == d1.min(1, keepdims=True)
        r += .02 * g * near * (1 - e['team_has'])[:, None] * np.clip(d0 - d1, -1, 1)
        r += g * (.04 * e['passed'] + .04 * e['received'] + .05 * (e['won'] - e['lost']) + .04 * e['shot'] + .05 * e['saved'])
        return r.astype(np.float32)
