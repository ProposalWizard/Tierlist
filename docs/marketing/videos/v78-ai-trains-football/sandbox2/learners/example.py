"""The plain example. It only says: score, and do not concede. Each side writes its own version of this file."""
import numpy as np


class Learner:
    # the brain: sizes of its layers (150,000 numbers at most in total, this one has about 61,000)
    hidden = (128, 128)

    # how it learns
    lr = 5e-4             # learning speed
    gamma = 0.99          # how far ahead it cares (0.99 = about 20 seconds)
    lam = 0.95
    entropy = 0.01        # how much it is pushed to try things
    epochs = 3            # 1 to 4
    batch = 8192          # 2,048 or more
    clip = 0.2
    random_start = 0.5    # share of practice that starts from random places (0 to 1)

    def reward(self, e, stage, progress):
        """stage: '1v1', 'bar', '3v3', 'dark', '5v5' or '11v11'. progress: 0 to 1 within that stage.
        Give back one number per player: shape (T, P)."""
        r = np.zeros_like(e['has_ball'])
        if stage == 'bar':
            return r + e['bar']
        r += (e['goal'] - e['conceded'])[:, None]
        return r
