"""The plain example: a coach who only says "score, and do not concede". This is the file each side writes its own version of."""
import numpy as np


class Coach:
    name = 'Plain Example'            # an invented team name, 14 letters at most
    players = ('One', 'Two', 'Three') # three invented names, 8 letters at most each
    lines = (                         # shown in the video, 12 words at most each, plain English
        'Score more than they do.',              # the football you are going for
        'I only reward goals.',                  # what you reward most
        'They may never work out how to start.', # what you think could go wrong
    )
    rule_check = ''       # your one-sentence answer: is any rule here unfair to one side?

    # the brain: sizes of its layers (limit: 150,000 numbers in total, this one has about 50,000)
    hidden = (128, 128)

    # how it learns
    lr = 5e-4             # learning speed, it falls to a fifth of this by the last game
    gamma = 0.99          # how far ahead it cares (0.99 = about 20 seconds)
    lam = 0.95
    entropy = 0.01        # how much it is pushed to try things
    epochs = 3            # 1 to 4
    batch = 8192          # 2,048 or more
    clip = 0.2
    random_start = 0.5    # share of practice restarts from random places (0 to 1)

    def reward(self, e, progress):
        """e: what just happened (see the table in the rules). progress: 0 at the first practice game, 1 at the last.
        Give back one number per player: shape (T, 3)."""
        r = np.zeros_like(e['has_ball'])
        r += (e['goal'] - e['conceded'])[:, None]
        return r
