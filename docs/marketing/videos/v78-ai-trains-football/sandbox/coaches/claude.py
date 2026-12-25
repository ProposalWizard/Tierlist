"""STAND-IN, not for the match. Written by the Claude that also built the pitch, so it is not fair. Never trained.
The real one comes from a Claude that has seen the message and nothing else (kit/CLAUDE-SIDE.md).

Style: win the ball back high, attack quickly, always leave one man at home.
Rewards most: goals, then getting the ball nearer to goal.
What could go wrong: all three might chase the ball, or the last man might never help."""
import numpy as np


def dist(a, b):
    return np.sqrt(((a - b) ** 2).sum(-1))


class Coach:
    name = 'Clay Rovers'
    players = ('Terra', 'Kiln', 'Umber')
    lines = ('Win it back high, attack quickly, one man at home.', 'I reward goals most, then danger near their goal.', 'All three might chase, or the last man never helps.')
    hidden = (160, 128)
    lr = 5e-4
    gamma = 0.993
    lam = 0.95
    entropy = 0.01
    epochs = 4
    batch = 8192
    clip = 0.2
    random_start = 0.5

    def threat(self, ball):
        """How good a place the ball is in: rises steeply near their goal."""
        goal = np.array([20.0, 0.0], np.float32); own = np.array([-20.0, 0.0], np.float32)
        return np.exp(-dist(ball, goal) / 10) - np.exp(-dist(ball, own) / 10)

    def reward(self, e, progress):
        guide = 1.0 - 0.9 * progress          # the extra help fades, the score is what stays
        r = np.zeros_like(e['has_ball'])
        r += (1.0 * e['goal'] - 1.0 * e['conceded'])[:, None]
        r += 0.4 * guide * (self.threat(e['ball']) - self.threat(e['ball_before']))[:, None]

        # the nearest man goes to the ball when we do not have it
        d0, d1 = dist(e['pos_before'], e['ball_before'][:, None]), dist(e['pos'], e['ball'][:, None])
        nearest = np.arange(3)[None] == d1.argmin(1)[:, None]
        r += 0.02 * guide * nearest * (1 - e['team_has'])[:, None] * np.clip(d0 - d1, -1, 1)

        # passes that go somewhere, and tackles
        gained = np.clip(e['ball'][:, 0] - e['ball_before'][:, 0], 0, 2)[:, None]
        r += guide * (0.04 * e['passed'] + 0.04 * e['received'] + 0.02 * e['passed'] * gained)
        r += 0.05 * guide * (e['won'] - e['lost'])
        r += 0.04 * guide * e['shot']

        # do not stand on top of each other, and keep one man between the ball and our goal
        for i, j in ((0, 1), (0, 2), (1, 2)):
            close = 0.002 * guide * (dist(e['pos'][:, i], e['pos'][:, j]) < 5)
            r[:, i] -= close; r[:, j] -= close
        home = (e['pos'][..., 0] < e['ball'][:, 0:1] - 3).any(1)
        r += 0.002 * guide * home[:, None]
        return r.astype(np.float32)
