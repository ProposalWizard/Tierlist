"""Paper Comets.

Goals are the point. Everything else is a small hint that helps the players find football early on,
and most hints fade away as practice goes on, so that by the end the scoreboard does the talking.
Hints are built so they are hard to farm: moving the ball forward and back again earns nothing,
winning the ball pays exactly what losing it costs, and the pass bonus is gone by half way.
"""
import numpy as np

GOAL = np.array([20.0, 0.0])
OWN = np.array([-20.0, 0.0])


def fade(progress, start, end, floor):
    """1 until `start`, then a straight line down to `floor` at `end`."""
    k = min(max((float(progress) - start) / (end - start), 0.0), 1.0)
    return 1.0 - (1.0 - floor) * k


def length(v):
    return np.sqrt((v * v).sum(-1) + 1e-9)


def ball_value(b):
    """How good a ball position is for us, about -1 to 1. Exactly opposite for the other team."""
    near = np.exp(-length(b - GOAL) / 6.0) - np.exp(-length(b - OWN) / 6.0)
    return 0.6 * b[:, 0] / 20.0 + 0.4 * near


def lane_gap(start, end, opp):
    """Metres from the nearest opponent to the line start -> end. start, end: (T, 3, 2). Gives (T, 3)."""
    d = end - start
    rel = opp[:, None, :, :] - start[:, :, None, :]                      # (T, 3, 3 opponents, 2)
    along = (rel * d[:, :, None, :]).sum(-1) / ((d * d).sum(-1)[:, :, None] + 1e-6)
    along = np.clip(along, 0.0, 1.0)
    return length(rel - along[..., None] * d[:, :, None, :]).min(-1)


class Coach:
    name = 'Paper Comets'
    players = ('Bram', 'Juno', 'Tavi')
    lines = (
        'Win it, pass early, shoot from close, and always leave one behind.',
        'Goals first, then moving the ball nearer their goal.',
        'They may guard our goal so carefully that they forget to attack.',
    )
    rule_check = ('No, as written every rule is the same for both sides: the toss gives one team '
                  'three of the five kick-offs, but that is luck, not bias.')

    # about 131,000 numbers in total, counting one network for playing and one for judging
    hidden = (224, 224)

    lr = 4e-4
    gamma = 0.99
    lam = 0.95
    entropy = 0.01
    epochs = 4
    batch = 8192
    clip = 0.2
    random_start = 0.4

    def reward(self, e, progress):
        a = {k: np.asarray(v, dtype=np.float64) for k, v in e.items()}
        pos, pos0, opp = a['pos'], a['pos_before'], a['opp']
        ball, ball0 = a['ball'], a['ball_before']
        has, team_has, opp_has = a['has_ball'], a['team_has'], a['opp_has']
        r = np.zeros(has.shape)

        # 1. The scoreboard. Never fades, shared by all three.
        r += (a['goal'] - a['conceded'])[:, None]

        # `live` is 0 when play was just reset, so that a jump back to the middle is not paid for.
        live = ((a['goal'] + a['conceded']) < 0.5) & (length(ball - ball0) < 5.0)
        live = live.astype(np.float64)

        # 2. Ball nearer their goal, further from ours. Shared by all three.
        gain = self.gamma * ball_value(ball) - ball_value(ball0)
        r += (0.25 * fade(progress, 0.3, 0.9, 0.4) * live * gain)[:, None]

        # 3. Winning and losing the ball: the same size, most of it for the man himself.
        duel = a['won'] - a['lost']
        r += fade(progress, 0.4, 0.9, 0.5) * (0.04 * duel + 0.01 * duel.sum(1, keepdims=True))

        # 4. Shots, paid by how much of the goal he sees and how clear the way is.
        to_post = np.abs(pos[..., 1])
        depth = np.maximum(20.0 - pos[..., 0], 0.3)
        view = np.arctan((2.5 - to_post) / depth) + np.arctan((2.5 + to_post) / depth)
        view = np.clip(view / 0.5, 0.0, 1.0)
        clear = np.clip(lane_gap(pos, np.broadcast_to(GOAL, pos.shape), opp) / 2.0, 0.0, 1.0)
        r += 0.07 * fade(progress, 0.2, 0.7, 0.2) * a['shot'] * view * (0.25 + 0.75 * clear)

        # 5. Early lessons only: a real pass that does not go backwards.
        early = fade(progress, 0.15, 0.5, 0.0)
        useful = np.clip((a['pass_len'] - 3.0) / 5.0, 0.0, 1.0)
        onward = (ball[:, None, 0] > pos[..., 0] - 1.0).astype(np.float64)      # the ball against the passer
        r += early * (0.02 * a['passed'] * useful * onward + 0.01 * a['received'] * (a['passed'] * onward).max(1, keepdims=True))

        # 6. Early lessons only: when we do not have it, the nearest man goes to the ball.
        d_then = length(pos0 - ball[:, None, :])
        d_now = length(pos - ball[:, None, :])
        nearest = (d_then <= d_then.min(1, keepdims=True) + 1e-9).astype(np.float64)
        still_here = (length(pos - pos0) < 2.0).astype(np.float64)
        closing = np.clip(d_then - d_now, -1.5, 1.5) * nearest * still_here
        r += 0.005 * early * closing * ((1.0 - team_has) * live)[:, None]

        # 7. One man, any man, between the ball and our goal when it is not ours.
        from_goal = ball - OWN
        far = length(from_goal)
        spot = OWN + from_goal / far[:, None] * np.minimum(1.0 + 0.25 * far, 5.0)[:, None]
        gap = length(pos - spot[:, None, :]).min(1)
        danger = np.where(opp_has > 0.5, 1.0, 0.5 * (1.0 - team_has)) * np.clip((36.0 - far) / 18.0, 0.0, 1.0)
        r -= (0.005 * fade(progress, 0.4, 0.9, 0.3) * danger * np.clip((gap - 1.0) / 8.0, 0.0, 1.0))[:, None]

        # 8. When we have it, the other two get free for a pass. Centred, so that keeping the ball for ever does not pay.
        start = np.broadcast_to(ball[:, None, :], pos.shape)
        free = np.clip(lane_gap(start, pos, opp) / 2.5, 0.0, 1.0)
        reach = np.clip((d_now - 2.0) / 4.0, 0.0, 1.0) * np.clip((20.0 - d_now) / 5.0, 0.0, 1.0)
        off_ball = (1.0 - has) * team_has[:, None]
        r += 0.002 * fade(progress, 0.3, 0.8, 0.2) * off_ball * (free * reach - 0.6)

        # 9. Do not stand on each other's toes.
        apart = length(pos[:, :, None, :] - pos[:, None, :, :])
        crowd = np.clip(1.0 - apart / 5.0, 0.0, 1.0).sum(-1) - np.clip(1.0 - np.sqrt(1e-9) / 5.0, 0.0, 1.0)
        r -= 0.0015 * fade(progress, 0.3, 0.8, 0.3) * crowd

        # 10. A flat battery is a slow man: a tiny nudge to rest in time.
        r -= 0.001 * np.clip((0.25 - a['battery']) / 0.25, 0.0, 1.0)

        return np.nan_to_num(r, nan=0.0, posinf=0.0, neginf=0.0).astype(np.float32)
