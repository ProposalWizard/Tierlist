"""Test coach 1, "Direct": move the ball towards their goal, shoot, win it back."""
import numpy as np


class Coach:
    name = 'Direct FC'
    players = ('Dash', 'Volt', 'Bolt')
    lines = ('Get the ball near their goal, then shoot.', 'I reward every metre the ball moves forward.', 'All three might chase the ball at once.')
    hidden = (128, 128)
    lr = 5e-4; gamma = 0.99; lam = 0.95; entropy = 0.01
    epochs = 3; batch = 8192; clip = 0.2; random_start = 0.5

    def reward(self, e, progress):
        fade = 1 - 0.8 * progress                       # training wheels come off
        r = np.zeros_like(e['has_ball'])
        r += 1.0 * (e['goal'] - e['conceded'])[:, None]
        goal = np.array([20, 0], np.float32)            # ball nearer their goal than a moment ago
        d = lambda b: np.sqrt(((b - goal) ** 2).sum(-1))
        r += 0.02 * fade * (d(e['ball_before']) - d(e['ball']))[:, None]
        r += 0.05 * fade * e['shot'] + 0.05 * fade * (e['won'] - e['lost'])
        near = lambda p, b: np.sqrt(((p - b[:, None]) ** 2).sum(-1)).min(1)   # one of you go to the ball
        r += 0.01 * fade * (near(e['pos_before'], e['ball_before']) - near(e['pos'], e['ball']))[:, None]
        return r
