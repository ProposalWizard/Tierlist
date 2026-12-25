"""Test coach 2, "Passing": find a team-mate, stay apart, move it forward."""
import numpy as np


class Coach:
    name = 'Pass Town'
    players = ('Tick', 'Tack', 'Toe')
    lines = ('Find a team-mate, then move the ball forward.', 'I reward every pass that gets there.', 'They might pass for ever and forget to score.')
    hidden = (160, 128)
    lr = 5e-4; gamma = 0.99; lam = 0.95; entropy = 0.01
    epochs = 3; batch = 8192; clip = 0.2; random_start = 0.5

    def reward(self, e, progress):
        fade = 1 - 0.8 * progress                       # training wheels come off
        r = np.zeros_like(e['has_ball'])
        r += 1.0 * (e['goal'] - e['conceded'])[:, None]
        r += 0.06 * fade * (e['passed'] + e['received'])
        r += 0.04 * fade * (e['won'] - e['lost'])
        goal = np.array([20, 0], np.float32); d = lambda b: np.sqrt(((b - goal) ** 2).sum(-1))
        r += 0.012 * fade * (d(e['ball_before']) - d(e['ball']))[:, None]
        near = lambda p, b: np.sqrt(((p - b[:, None]) ** 2).sum(-1)).min(1)   # one of you go to the ball
        r += 0.01 * fade * (near(e['pos_before'], e['ball_before']) - near(e['pos'], e['ball']))[:, None]
        p = e['pos']                                     # the other two stay out of each other's way
        for i, j in ((0, 1), (0, 2), (1, 2)):
            c = 0.001 * fade * (np.sqrt(((p[:, i] - p[:, j]) ** 2).sum(-1)) < 5); r[:, i] -= c; r[:, j] -= c
        return r
