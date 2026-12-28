"""TEST LEARNER, a stand-in. Not for the match."""
import numpy as np


class Learner:
    hidden = (160, 96); lr = 6e-4; gamma = .985; lam = .95; entropy = .006; epochs = 3; batch = 8192; clip = .2; random_start = .5

    def reward(self, e, stage, progress):
        r = np.zeros_like(e['has_ball'])
        if stage == 'bar': m = e['bar_miss'][:, None]; return r + 1.0 * e['bar'] + np.where(m >= 0, .4 * np.exp(-m), 0)
        g = 1 - .7 * progress; hx = e['length'] / 2; k = r.shape[1]; r += 1.5 * (e['goal'] - e['conceded'])[:, None]
        r += .02 * g * np.clip(e['ball'][:, 0] - e['ball_before'][:, 0], -2, 2)[:, None]
        d0 = np.sqrt(((e['pos_before'] - e['ball_before'][:, None]) ** 2).sum(-1)); d1 = np.sqrt(((e['pos'] - e['ball'][:, None]) ** 2).sum(-1)); near = d1 == d1.min(1, keepdims=True)
        r += .03 * g * near * (1 - e['team_has'])[:, None] * np.clip(d0 - d1, -1, 1)
        r += g * (.1 * e['passed'] + .08 * e['received'] + .05 * (e['won'] - e['lost']) + .08 * e['shot'] + .1 * e['saved'])
        if k > 1:
            q = np.sqrt(((e['pos'][:, :, None] - e['pos'][:, None]) ** 2).sum(-1)) + 99 * np.eye(k); r -= .004 * g * (q.min(-1) < 4)
        if k > 3: r -= .002 * g * (np.sqrt(((e['pos'] - e['place']) ** 2).sum(-1)) > 9)
        return r.astype(np.float32)
