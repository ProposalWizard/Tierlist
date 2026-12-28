"""Shared PPO learner for all six stages of football."""
import numpy as np


class Learner:
    hidden = (192, 192)
    lr = 3.5e-4
    gamma = 0.99
    lam = 0.965
    entropy = 0.006
    epochs = 4
    batch = 4096
    clip = 0.2
    random_start = 0.45

    def reward(self, e, stage, progress):
        """Return a float32 reward per player. Fade practice bonuses within each stage."""
        fade = 1.0 - 0.65 * progress
        if stage == 'bar':
            miss = e['bar_miss'][:, None]
            d = np.maximum(miss, 0.0)
            # Broad feedback for finding the target, then finer feedback for aim.
            near = 0.32 * np.exp(-0.5 * d) + 0.38 * np.exp(-3.5 * d)
            hit = np.maximum(e['bar'], miss == 0)
            r = np.maximum(hit, np.where(miss >= 0, fade * near, 0.0))
            return np.nan_to_num(r.astype(np.float32))

        solo = stage == '1v1'
        half = 0.5 * e['length']
        before, ball = e['ball_before'], e['ball']
        score = e['goal'].astype(np.float32) - e['conceded']

        def territory(b):
            # Value forward movement and central approaches to either goal.
            x, y = b[:, 0], b[:, 1]
            attack = np.hypot(half - x, y)
            danger = np.hypot(half + x, y)
            scale = 1.8 * e['goal_width']
            return 0.22 * (x / half + np.exp(-attack / scale) - np.exp(-danger / scale))

        # A rebound reverses the gain. Ignore any teleport back to the centre.
        advance = territory(ball) - territory(before)
        shared = np.where(score != 0, score, (0.55 + 0.45 * fade) * advance)
        r = np.broadcast_to(shared[:, None], e['has_ball'].shape).astype(np.float32)

        # Compare both positions to the same ball so its motion earns no pursuit credit.
        p0, p = e['pos_before'], e['pos']

        def distance(a, b):
            v = a - b
            return np.hypot(v[..., 0], v[..., 1])

        d0 = distance(p0, before[:, None, :])
        d1 = distance(p, before[:, None, :])
        pressing = (e['team_has'] == 0)[:, None] | (e['won'] > 0) | (e['touched'] > 0)
        weight = pressing.astype(np.float32)
        if not solo:
            # The closest challenger has the strongest reason to close down.
            gap = (d0 + d1) * 0.5
            weight *= np.exp((gap.min(axis=1, keepdims=True) - gap) / 2.5)
        live = (score == 0)[:, None]
        close = np.clip(d0 - d1, -1.3, 1.3)
        r += live * fade * (0.034 if solo else 0.024) * weight * close

        # Reward recoveries once, without paying for holding the ball.
        recovery = np.maximum(e['won'], 0.55 * e['touched'])
        if not solo:
            recovery = np.where(e['received'] > 0, 0.0, recovery)
        r += (0.09 + 0.09 * fade) * (recovery - 0.85 * e['lost'])

        if not solo:
            # Offset the cost of kicking for completed passes and shots on goal.
            reach = np.clip((e['pass_len'] - 2.5) / 12.0, 0.0, 1.0)
            r += fade * (0.085 * e['shot'] - 0.016 * e['kicked']
                         + (0.016 + 0.035 * reach) * e['passed'] + 0.012 * e['received'])

        if stage in ('5v5', '11v11'):
            # Off the ball, recover shape when far from the assigned position.
            home = e['place']
            radius = np.full((1, p.shape[1]), 6.0, dtype=np.float32)
            radius[0, 0] = 1.0
            back = np.maximum(distance(p0, home), radius) - np.maximum(distance(p, home), radius)
            free = live & (e['has_ball'] == 0)
            r += 0.008 * fade * free * (1.0 - weight) * np.clip(back, -1.3, 1.3)
            r += 0.25 * e['saved']

        return np.nan_to_num(r)
