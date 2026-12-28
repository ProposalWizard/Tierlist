"""CMU captures as BVH files, in cmu.py's shape (numpy only).

The CMU site (mocap.cs.cmu.edu) is not reachable from every machine. The same
captures, converted to BVH by Bruce Hahne (cgspeed, 2010; free for any use,
like CMU's own files), are on GitHub: una-dinosauria/cmu-mocap. This file reads
one and gives it the fields of cmu.py's Skeleton / Motion, with the CMU bone
names, so make.py and retarget.py take it exactly like an .asf + .amc pair.
Never a second pipeline (the same idea as ual.py and video.py).

    mo = motion("<dir>/75_06.bvh")      mo.fps 120, mo.R, mo.P, mo.root as in cmu.py

    python3 tools/mocap3d/fetch.py --bvh 75_06,85_02 --out <dir>    fetches them

The BVH's rest pose is the .asf's own (every joint's turn 0 = a T-pose with the
legs down), so a joint's world turn is directly the turn away from rest, as
cmu.py has it. Its first frame is an added T-pose: dropped here.
"""
import numpy as np
from cmu import Bone, UNIT, rx, ry, rz

# CMU bone -> (parent, the BVH joint whose turn it takes, the BVH joint at its end; None = that joint's own end point)
SPEC = [
    ("root", None, "Hips", None),
    ("lhipjoint", "root", "LHipJoint", "LeftUpLeg"), ("lfemur", "lhipjoint", "LeftUpLeg", "LeftLeg"),
    ("ltibia", "lfemur", "LeftLeg", "LeftFoot"), ("lfoot", "ltibia", "LeftFoot", "LeftToeBase"), ("ltoes", "lfoot", "LeftToeBase", None),
    ("rhipjoint", "root", "RHipJoint", "RightUpLeg"), ("rfemur", "rhipjoint", "RightUpLeg", "RightLeg"),
    ("rtibia", "rfemur", "RightLeg", "RightFoot"), ("rfoot", "rtibia", "RightFoot", "RightToeBase"), ("rtoes", "rfoot", "RightToeBase", None),
    ("lowerback", "root", "LowerBack", "Spine"), ("upperback", "lowerback", "Spine", "Spine1"), ("thorax", "upperback", "Spine1", "Neck"),
    ("lowerneck", "thorax", "Neck", "Neck1"), ("upperneck", "lowerneck", "Neck1", "Head"), ("head", "upperneck", "Head", None),
    ("lclavicle", "thorax", "LeftShoulder", "LeftArm"), ("lhumerus", "lclavicle", "LeftArm", "LeftForeArm"),
    ("lradius", "lhumerus", "LeftForeArm", "LeftHand"), ("lwrist", "lradius", "LeftHand", "LeftFingerBase"), ("lhand", "lwrist", "LeftFingerBase", "LeftHandIndex1"),
    ("rclavicle", "thorax", "RightShoulder", "RightArm"), ("rhumerus", "rclavicle", "RightArm", "RightForeArm"),
    ("rradius", "rhumerus", "RightForeArm", "RightHand"), ("rwrist", "rradius", "RightHand", "RightFingerBase"), ("rhand", "rwrist", "RightFingerBase", "RightHandIndex1"),
]


def read(path):
    """-> joints {name: (parent, offset, channels, first channel's column)}, end offsets, frames (n, channels), frame time."""
    joints, ends, stack, order, col, cur = {}, {}, [], [], 0, None
    lines = open(path, errors="replace").read().split("\n")
    i = 0
    while i < len(lines):
        p = lines[i].split()
        i += 1
        if not p:
            continue
        if p[0] in ("ROOT", "JOINT"):
            cur = [stack[-1] if stack else None, np.zeros(3), [], col]
            joints[p[1]] = cur
            order.append(p[1])
            name = p[1]
        elif p[0] == "End":
            name = None  # an end point belongs to the joint above it
        elif p[0] == "{":
            stack.append(name if name else "end:" + stack[-1])
        elif p[0] == "}":
            stack.pop()
        elif p[0] == "OFFSET":
            v = np.array([float(x) for x in p[1:4]]) * UNIT
            if stack[-1].startswith("end:"):
                ends[stack[-1][4:]] = v
            else:
                joints[stack[-1]][1] = v
        elif p[0] == "CHANNELS":
            joints[stack[-1]][2] = p[2:]
            joints[stack[-1]][3] = col
            col += int(p[1])
        elif p[0] == "Frames:":
            n = int(p[1])
        elif p[0] == "Frame":
            dt = float(p[2])
            data = np.array([[float(x) for x in ln.split()] for ln in lines[i:i + n] if ln.strip()])
            break
    return joints, ends, order, data, dt


class BSkeleton:
    """cmu.Skeleton's fields, from the BVH's offsets."""

    def __init__(self, joints, ends):
        self.bones = {}
        for name, parent, j, e in SPEC:
            b = Bone()
            b.name, b.parent = name, parent
            v = np.zeros(3) if parent is None else (joints[e][1] if e else ends.get(j, np.array([0, 0.01, 0])))
            b.length = float(np.linalg.norm(v))
            b.direction = v / b.length if b.length > 1e-9 else np.array([0, 1.0, 0])
            self.bones[name] = b
            if parent:
                self.bones[parent].children.append(name)
        self.order = [s[0] for s in SPEC]

    def rest_positions(self):
        P = {"root": np.zeros(3)}
        for n in self.order[1:]:
            b = self.bones[n]
            P[n] = P[b.parent] + b.direction * b.length
        return P


class BMotion:
    def __init__(self, path):
        joints, ends, order, data, dt = read(path)
        data = data[1:]  # the added T-pose
        self.sk = BSkeleton(joints, ends)
        self.fps = int(round(1 / dt))
        self.n = len(data)
        turn = {"Xrotation": rx, "Yrotation": ry, "Zrotation": rz}
        W = {}
        pos = {}
        for name in order:
            parent, off, ch, c0 = joints[name]
            R = np.zeros((self.n, 3, 3))
            for f in range(self.n):
                M = np.eye(3)
                for k, c in enumerate(ch):
                    if c in turn:
                        M = M @ turn[c](np.radians(data[f, c0 + k]))
                R[f] = M if parent is None else W[parent][f] @ M
            W[name] = R
            if parent is None:
                pos[name] = np.stack([data[:, c0 + ch.index(a + "position")] for a in "XYZ"], axis=1) * UNIT
            else:
                pos[name] = pos[parent] + np.einsum("nij,j->ni", W[parent], off)
        self.R, self.P = {}, {}
        for name, parent, j, e in SPEC:
            self.R[name] = W[j]
            self.P[name] = pos["Hips"] if parent is None else (pos[e] if e else pos[j] + np.einsum("nij,j->ni", W[j], ends.get(j, np.array([0, 0.01, 0]))))
        self.root = self.P["root"]

    def start(self, n):
        return self.P[self.sk.bones[n].parent]


def motion(path):
    return BMotion(path)
