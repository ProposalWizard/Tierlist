"""Claude's learner. Goals decide everything; the rest are small hints that fade while he practises:
get to the ball, move it towards their goal, look after it, pass, shoot from close, keep a shape."""
import numpy as np


class Learner:
    # the brain (about 134,000 numbers, the limit is 150,000)
    hidden = (224, 192)

    # how it learns
    lr = 5e-4
    gamma = 0.99
    lam = 0.95
    entropy = 0.006       # a bit lower than the example: aiming needs a steady hand
    epochs = 3
    batch = 8192
    clip = 0.2
    random_start = 0.5

    def reward(self, e, stage, progress):
        has = np.asarray(e['has_ball'], dtype=np.float32)
        r = np.zeros(has.shape, dtype=np.float32)
        p = float(np.clip(progress, 0.0, 1.0))
        if stage == 'bar':
            r = self._crossbar(e, r, p)
        else:
            r = self._football(e, r, has, stage, p)
        return np.nan_to_num(r, nan=0.0, posinf=0.0, neginf=0.0).astype(np.float32)

    # ---------- crossbar challenge ----------
    def _crossbar(self, e, r, p):
        miss = np.asarray(e['bar_miss'], dtype=np.float32)
        arrived = miss >= 0
        m = np.maximum(miss, 0.0)
        # first "roughly there", later only "very nearly" and the hit itself
        wide = 0.30 * (1.0 - p) * np.exp(-m / 1.5)
        near = 0.25 * (1.0 - 0.6 * p) * np.exp(-m / 0.35)
        r += np.where(arrived, wide + near, 0.0)[:, None]
        r += 1.0 * e['bar']
        return r

    # ---------- every kind of match ----------
    def _football(self, e, r, has, stage, p):
        T, P = has.shape
        L = float(e['length'])
        goal = np.asarray(e['goal'], dtype=np.float32)
        conceded = np.asarray(e['conceded'], dtype=np.float32)
        ball0, ball1 = e['ball_before'], e['ball']
        pos0, pos1 = e['pos_before'], e['pos']
        team_has = np.asarray(e['team_has'], dtype=np.float32)
        opp_has = np.asarray(e['opp_has'], dtype=np.float32)
        fade = 1.0 - 0.7 * p              # hints get weaker, goals do not
        playing = (goal + conceded) < 0.5  # after a goal everybody is moved: no hints then

        # 1. the score
        r += (goal - conceded)[:, None]

        # 2. the ball closer to their goal and further from ours (same for the whole team)
        theirs = np.array([L / 2, 0.0], dtype=np.float32)
        ours = -theirs

        def danger(b):
            return (np.linalg.norm(b - ours, axis=-1) - np.linalg.norm(b - theirs, axis=-1)) / L

        ball_step = np.linalg.norm(ball1 - ball0, axis=-1)
        ok = playing & (ball_step < 6.0)   # a longer jump is a restart, not a kick
        gain = self.gamma * danger(ball1) - danger(ball0)
        r += (0.4 * (1.0 - 0.5 * p) * np.where(ok, gain, 0.0))[:, None]

        # 3. our nearest man goes to a ball that is not ours (his own steps only)
        d0 = np.linalg.norm(pos0 - ball1[:, None], axis=-1)
        d1 = np.linalg.norm(pos1 - ball1[:, None], axis=-1)
        nearest = np.zeros((T, P), dtype=bool)
        nearest[np.arange(T), np.argmin(d1, axis=1)] = True
        step = np.linalg.norm(pos1 - pos0, axis=-1)
        chase = nearest & playing[:, None] & (step < 2.5) & (team_has < 0.5)[:, None]
        k = 0.25 if stage == '1v1' else 0.12
        r += k * fade * np.where(chase, d0 - d1, 0.0) / L

        # 4. winning and losing the ball
        r += 0.08 * (1.0 - 0.5 * p) * (e['won'] - e['lost'])

        # 5. do not run the battery flat
        r -= 0.002 * np.clip((0.25 - e['battery']) / 0.25, 0.0, 1.0)

        if P == 1:
            return r

        # 6. having the ball is worth a little
        r += (0.001 * (team_has - opp_has))[:, None]

        # 7. real passes, only a little so that he does not pass for the sake of passing
        good_pass = e['passed'] * (e['pass_len'] >= 5.0)
        r += 0.02 * fade * good_pass
        r += 0.01 * fade * e['received']

        # 8. shots, worth more from close
        to_goal = np.linalg.norm(pos1 - theirs, axis=-1)
        r += 0.10 * fade * e['shot'] * np.clip(1.0 - to_goal / 25.0, 0.0, 1.0)

        # 9. saves
        r += 0.10 * e['saved']

        # 10. without the ball: do not stand on top of a team-mate
        gap = np.linalg.norm(pos1[:, :, None] - pos1[:, None, :], axis=-1)
        gap = gap + 1e3 * np.eye(P, dtype=np.float32)[None]
        room = 3.0 if stage == 'dark' else 5.0   # in the dark they must still see each other
        crowded = np.clip(1.0 - gap.min(axis=2) / room, 0.0, 1.0)
        r -= 0.004 * crowded * (team_has[:, None] > 0.5) * (has < 0.5)

        if stage in ('3v3', 'dark'):
            # 11. no keeper here: somebody has to be behind the ball when they attack
            ball_home = np.linalg.norm(ball1 - ours, axis=-1)
            men_home = np.linalg.norm(pos1 - ours, axis=-1).min(axis=1)
            open_goal = (opp_has > 0.5) & (men_home > ball_home) & playing
            r -= (0.004 * open_goal)[:, None]
        else:
            # 12. keep the shape, except the man on the ball and the one who goes to it
            off = np.linalg.norm(pos1 - e['place'], axis=-1)
            free = np.full(P, 6.0, dtype=np.float32)
            free[0] = 2.5                        # the keeper stays closer to home
            lost_shape = np.clip((off - free[None]) / 6.0, 0.0, 1.0)
            r -= 0.003 * lost_shape * (has < 0.5) * (~nearest)
        return r
