"""More KEYED clips (no free capture has them), first made for the UCL imperialism
video's move library (docs/marketing/videos/ucl-imperialism/match3d/moves/) and
kept here so the game, future games and every video share them (Harry, 17 Dec
2026: "building this out should help the actual game, any future games and all
videos"). Same pose language and skeleton as keyed.py; they go into mocap.glb
and mocap-ual.glb next to it (keyed.py KEYED).

  bicycle_kick  back to goal, a scissor jump off the left foot, the body laid out
                flat on its back in the air, the right foot whipped over the head
                through the ball (contact), landing on the hands and back (arms
                take the fall first, the hips last), lying a beat.
  show_card     the referee: hand to the back pocket, then the right arm straight
                up (the card held), down again. The card itself is a prop the
                scene puts in the right hand.

Checked for RUL-3D-005 (no body part inside another, none inside the grass) by
the moves' clips/build_clips.py overlap report (and tools/motionref/body_overlap.mts).
"""
import os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "anims3d"))
from curves import K, lerp  # noqa: E402
from clips import chest, hang, arm, rest_ankle, leg, neutral, leg_dir, SX  # noqa: E402

PI = np.pi


def _clampY(a):
    a = np.array(a, float)
    a[1] = max(0.0, a[1])
    return a


# ── bicycle kick ─────────────────────────────────────────────────────────
# Real (from broadcast footage of overhead kicks): he stands side-on/back to goal under a dropping ball, plants
# the RIGHT foot and drives the LEFT knee up first (the "scissor"), which throws the hips up and the back towards
# the grass; at the top he is flat on his back about a metre up, the left leg comes down as the right whips up
# over his head and meets the ball above his own head line; arms spread wide for balance, then reach back and
# down to take the landing (hands, forearms, then the upper back), the hips come down last; he lies a beat.
BK_CONTACT = 0.56
BK_END = 2.0


def bicycle_kick(rig, t):
    aL, aR = rest_ankle(rig, "L"), rest_ankle(rig, "R")
    # pitch: + leans forward (a diving header is +1.4); here he goes over on his back (negative)
    pit = K([(0, 0.10), (0.14, 0.18), (0.26, -0.35), (0.42, -1.15), (BK_CONTACT, -1.45), (0.72, -1.50), (0.90, -1.45),
             (1.10, -1.50), (BK_END, -1.52)], t)
    # hips height (from rest): a crouch, the spring, flat in the air ~0.3 m above standing hips, down on the grass
    hy = K([(0, -0.03), (0.14, -0.16), (0.26, -0.02), (0.42, 0.24), (BK_CONTACT, 0.30), (0.70, 0.10), (0.86, -0.42),
            (0.98, -0.74), (1.10, -0.83), (BK_END, -0.84)], t)
    # he goes up and slightly back (towards the goal behind him)
    hz = K([(0, 0), (0.26, 0.02), (BK_CONTACT, -0.12), (0.98, -0.38), (BK_END, -0.40)], t)
    roll = K([(0, 0), (0.3, 0.06), (BK_CONTACT, 0.10), (1.0, 0.12), (BK_END, 0.12)], t)
    off, rot = (0.0, hy, hz), (pit, 0.0, roll)
    p = {"hips": {"pos": off, "rot": rot}}
    p["spine"] = (K([(0, 0.1), (0.26, -0.05), (BK_CONTACT, 0.25), (0.9, 0.35), (1.1, 0.30), (BK_END, 0.28)], t), 0, 0)
    # eyes on the ball the whole way: the chin comes down towards the chest on his back
    p["head"] = (K([(0, -0.25), (0.26, -0.35), (BK_CONTACT, 0.55), (0.9, 0.65), (1.2, 0.45), (BK_END, 0.40)], t), 0, 0)
    air = K([(0, 0), (0.20, 0), (0.30, 1), (0.84, 1), (0.98, 0), (BK_END, 0)], t)
    if t < 0.22:
        # the plant (right) and the left knee driving up
        k = t / 0.22
        p["legR"] = leg((aR[0], 0.0, aR[1] + 0.05), pitch=0.2 * k, side="R")
        p["legL"] = leg(_clampY((aL[0], 0.35 * k, aL[1] + 0.30 * k)), pitch=0.5 * k, side="L")
    else:
        # in the hips' own frame (y along the spine, z forward of the belly): a leg straight down is (0,-1,0)
        # left: up first (the scissor), then down; right: down, then whipped over (up along the body, past the head)
        dL = K([(0.22, (0.06, -0.55, 0.85)), (0.42, (0.06, 0.25, 0.97)), (BK_CONTACT, (0.10, -0.35, 0.94)), (0.80, (0.10, -0.75, 0.66)),
                (1.0, (0.12, -0.95, 0.20)), (1.2, (0.14, -0.99, -0.06)), (BK_END, (0.14, -0.99, -0.06))], t)
        dR = K([(0.22, (-0.04, -0.98, 0.15)), (0.42, (-0.06, -0.55, 0.85)), (BK_CONTACT, (-0.10, 0.42, 0.90)), (0.70, (-0.08, 0.10, 0.99)),
                (0.86, (-0.10, -0.55, 0.83)), (1.0, (-0.12, -0.93, 0.30)), (1.2, (-0.14, -0.99, -0.04)), (BK_END, (-0.14, -0.99, -0.04))], t)
        gL = leg_dir(rig, "L", off, rot, dL, 0.97)
        gR = leg_dir(rig, "R", off, rot, dR, 0.98)
        p["legL"] = leg(_clampY(gL), pitch=K([(0.22, 0.4), (0.5, 0.9), (1.0, 0.6), (BK_END, 0.6)], t), side="L", pole=(0.1, 0.2, 1))
        p["legR"] = leg(_clampY(gR), pitch=K([(0.22, 0.2), (BK_CONTACT, 1.1), (1.0, 0.6), (BK_END, 0.6)], t), side="R", pole=(-0.1, 0.2, 1))
    # arms: up with the spring, wide in the air, back and down to take the fall, then resting by his sides
    up = K([(0, 0), (0.18, 0), (0.30, 1), (0.42, 0), (BK_END, 0)], t)
    wide = K([(0, 0), (0.30, 0), (0.42, 1), (0.70, 1), (0.84, 0), (BK_END, 0)], t)
    catch = K([(0, 0), (0.70, 0), (0.86, 1), (1.05, 1), (1.35, 0), (BK_END, 0)], t)
    for s in "LR":
        hi = (lambda s: lambda c: chest(c, s, (0.22, 0.45, 0.20)))(s)
        wd = (lambda s: lambda c: chest(c, s, (0.62, 0.05, 0.05)))(s)
        # behind and below the shoulders on his back = towards the grass: the palms take the landing
        ct = (lambda s: lambda c: chest(c, s, (0.40, -0.16, -0.30)))(s)
        def hand(c, s=s, hi=hi, wd=wd, ct=ct):
            h = lerp(lerp(lerp(hang(s)(c), hi(c), up), wd(c), wide), ct(c), catch)
            return np.array([h[0], max(h[1], 0.07), h[2]])  # palms on the grass, never into it
        p["arm" + s] = arm(hand,
                           s, pole=(SX[s] * 0.6, -0.5, -0.4))
    return p


# ── referee: the card ────────────────────────────────────────────────────
SC_UP = 0.55
SC_END = 2.4


def show_card(rig, t):
    p = neutral(rig, t, breathe=False)
    # a half step back, chest up, the card hand from the back pocket straight up; the left points away (off)
    pocket = K([(0, 0), (0.18, 1), (0.36, 1), (SC_UP, 0), (SC_END, 0)], t)
    up = K([(0, 0), (0.30, 0), (SC_UP, 1), (1.85, 1), (2.2, 0), (SC_END, 0)], t)
    pt = K([(0, 0), (0.7, 0), (1.0, 1), (1.7, 1), (2.0, 0), (SC_END, 0)], t)
    p["spine"] = (K([(0, 0.02), (SC_UP, -0.10), (1.9, -0.10), (SC_END, 0.02)], t), K([(0, 0), (SC_UP, 0.12), (1.9, 0.12), (SC_END, 0)], t), 0)
    p["head"] = (K([(0, 0.05), (SC_UP, -0.05), (SC_END, 0.05)], t), K([(0, 0), (SC_UP, 0.2), (1.9, 0.2), (SC_END, 0)], t), 0)
    rp = lambda c: chest(c, "R", (0.10, -0.42, -0.22))
    rh = lambda c: chest(c, "R", (0.08, 0.72, 0.10))
    p["armR"] = arm(lambda c: lerp(lerp(hang("R")(c), rp(c), pocket), rh(c), up), "R", pole=(-0.6, -0.4, -0.3))
    lp = lambda c: chest(c, "L", (0.55, 0.12, 0.35))
    p["armL"] = arm(lambda c: lerp(hang("L")(c), lp(c), pt), "L", pole=(0.5, -0.5, -0.6))
    return p


# name: (duration, loop, fn, meta, steady() rates) — keyed.py puts each through steady()
MOVES_KEYED = {
    "bicycle_kick": (BK_END, False, bicycle_kick,
                     {"contact": BK_CONTACT, "foot": "R", "source": "keyed (no free capture of an overhead kick exists)"},
                     {"pole_rate": 16.0, "line_rate": 28.0}),
    "show_card": (SC_END, False, show_card, {"source": "keyed (a referee showing a card)"}, {}),
}
