"""The rare things out of a kit bag, and the two signs that go with them: `python finds.py <public/royale/ui> [names]`. Sculpted in clay.py."""
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from clay import *
from PIL import Image
RED, CREAM = "#c8281e", "#efe3c8"; G = Frame(); R90 = math.pi / 2
def roller():
    A = G.sub(0, 0, 0.42, rz=0.5); D = A.sub(rx=R90); skin(block(D, 0, 0, 0, 0.42, 0.42, 0.46, 0.03).keep(S(lambda P: L2(D.inv(P)[..., :2]) - 0.42, (-1,) * 3, (1,) * 3), 0.02).rough(lambda P: 0.006 * noise(P, 20), 0.02), "metal", "#7d8a86", 0.01)
    for m in (1, -1): skin(limb(A(0, m * 0.5, 0), A(0.55, m * 0.5, 0.75), 0.035, 0.03) | limb(A(0, m * 0.44, 0), A(0, m * 0.54, 0), 0.09, 0.09), "metal", "#a8362a", 0.008)
    skin(limb(A(0.55, 0.55, 0.75), A(0.55, -0.55, 0.75), 0.05, 0.05), "leather", "#8a5a30", 0.008)
def boot():
    F = G.sub(0, 0, 0.16, rz=-0.5); b = egg(F, 0.26, 0, -0.02, 0.3, 0.17, 0.14).melt(limb(F(-0.12, 0, 0.0), F(-0.14, 0, 0.42), 0.17, 0.16), 0.14).cut(egg(F, -0.14, 0, 0.56, 0.13, 0.12, 0.2), 0.02).cut(half(F, 0, 0, -0.12), 0.01).rough(lambda P: 0.006 * noise(P, 12), 0.02)
    skin(b, "leather", "#6e4326", 0.008); skin(egg(F, 0.17, 0, -0.12, 0.4, 0.18, 0.14).cut(half(F, 0, 0, -0.16), 0.01).keep(half(F, 0, 0, -0.105), 0.01), "leather", "#2c1c14", 0.008)
    for i in range(3): skin(limb(F(0.02 + i * 0.12, 0, -0.16), F(0.02 + i * 0.12, 0, -0.24), 0.045, 0.035) | limb(F(0.1 - i * 0.07, 0.1, 0.13 + i * 0.09), F(0.1 - i * 0.07, -0.1, 0.15 + i * 0.09), 0.018, 0.018), "brass" if i < 0 else "felt", CREAM, 0.007)
def goat():
    F = G.sub(0, 0, 0.55, rz=-0.45); b = egg(F, -0.1, 0, 0, 0.4, 0.22, 0.24).melt(limb(F(0.15, 0, 0.08), F(0.38, 0, 0.36), 0.15, 0.11), 0.1); H = F.sub(0.46, 0, 0.44, ry=0.45); h = egg(H, 0, 0, 0, 0.15, 0.12, 0.13).melt(egg(H, 0.17, 0, -0.03, 0.13, 0.08, 0.08), 0.06); legs = None
    for x in (0.16, -0.34):
        for m in (1, -1): l = limb(F(x, m * 0.13, -0.1), F(x + 0.02, m * 0.14, -0.5), 0.075, 0.045); legs = l if legs is None else legs | l
    a = b.melt(h, 0.06).melt(legs, 0.05); skin(a, "felt", "#dcd2bd", 0.01); fuzz(a, 16000, 0.09, 0.0035, "#eee6d4", comb=(-0.3, 0, -0.9), h=0.02)
    for m in (1, -1): skin(tube([H(-0.03, m * 0.05, 0.1), H(-0.1, m * 0.09, 0.26), H(-0.24, m * 0.13, 0.33), H(-0.36, m * 0.16, 0.28)], [0.04, 0.035, 0.025, 0.012], 0.01), "leather", "#8b7a5e", 0.007); skin(egg(H, -0.02, m * 0.19, 0.03, 0.04, 0.1, 0.025, rx=-m * 0.4), "felt", "#cdbfa6", 0.007); E_ = H.sub(0.07, m * 0.1, 0.05); skin(ball(E_.o, 0.035), "eye", "#e9b53a", 0.005); skin(block(E_, 0.014, m * 0.026, 0, 0.018, 0.012, 0.006, 0.003), "eye", "#111111", 0.003)
    fuzz(ball(H(0.17, 0, -0.1), 0.04), 900, 0.2, 0.003, "#fff8ea", comb=(0, 0, -1.2), h=0.015, curl=0.2); skin(ring(F.sub(0.3, 0, 0.26, ry=0.75), 0, 0, 0, 0.14, 0.045), "wool", RED, 0.008)
def urn():
    skin(limb(G(0, 0, 0.2), G(0, 0, 0.72), 0.3, 0.33).cut(half(G, 0, 0, 0.02), 0.01).melt(egg(G, 0, 0, 0.98, 0.3, 0.3, 0.12), 0.03) | ring(G, 0, 0, 0.92, 0.33, 0.03) | ring(G, 0, 0, 0.1, 0.29, 0.04), "metal", "#c9ccc8", 0.009); skin(ball(G(0, 0, 1.15), 0.06), "leather", "#20242c", 0.007)
    F = G.sub(rz=0.35); skin(limb(F(0.28, 0, 0.25), F(0.46, 0, 0.25), 0.035, 0.03) | limb(F(0.45, 0, 0.26), F(0.45, 0, 0.17), 0.03, 0.026) | limb(F(0.4, 0, 0.27), F(0.4, 0, 0.36), 0.02, 0.018), "brass", "#dba945", 0.006); skin(ball(F(0.4, 0, 0.37), 0.04), "rubber", RED, 0.006)
    for m in (1, -1): skin(tube([G(0, m * 0.32, 0.78), G(0, m * 0.47, 0.76), G(0, m * 0.47, 0.5), G(0, m * 0.32, 0.48)], 0.03, 0.02), "leather", "#20242c", 0.008)
    M = F.sub(0.66, 0.02, 0.1); skin(limb(M(0, 0, 0), M(0, 0, 0.12), 0.1, 0.11).cut(limb(M(0, 0, 0.1), M(0, 0, 0.3), 0.09, 0.09), 0.01) | ring(M, 0, 0.13, 0.06, 0.055, 0.018, ry=R90), "teeth", "#f4efe2", 0.007)
def cap():
    F = G.sub(0, 0, 0.2, rz=-0.4, ry=-0.25); ck = lambda P, c: c * np.where((np.sin(P[..., 0] * 70) > 0.3) ^ (np.sin(P[..., 1] * 70) > 0.3), 0.55, 1.0)[..., None]
    skin(egg(F, -0.05, 0, 0.08, 0.5, 0.46, 0.2).melt(egg(F, 0.28, 0, 0.0, 0.25, 0.33, 0.09), 0.08).cut(half(F, 0, 0, -0.04), 0.02).rough(lambda P: 0.01 * noise(P, 8), 0.02), "wool", "#8d7a58", 0.01, ck); skin(egg(F, 0.45, 0, -0.05, 0.24, 0.3, 0.03), "wool", "#6f5f43", 0.009, ck); skin(ball(F(-0.05, 0, 0.28), 0.04), "wool", "#6f5f43", 0.007); skin(block(F, 0.1, -0.42, 0.12, 0.11, 0.01, 0.07, 0.006, rz=0.25, rx=0.3), "cloth", "#f2ead6", 0.006)
def chair():
    F = G.sub(rz=-0.55); s = block(F, 0, 0, 0.5, 0.36, 0.4, 0.11, 0.07).melt(block(F, -0.3, 0, 0.95, 0.1, 0.4, 0.42, 0.08, ry=-0.15), 0.04)
    for z in (0.78, 1.02, 1.22):
        for y in (-0.22, 0, 0.22): s = s.cut(ball(F(-0.2 - (z - 0.8) * 0.15, y, z), 0.035), 0.06)
    skin(s, "leather", "#8c2a22", 0.01)
    for m in (1, -1): skin(block(F, 0.02, m * 0.42, 0.74, 0.34, 0.075, 0.06, 0.05) | limb(F(0.24, m * 0.42, 0.7), F(0.24, m * 0.42, 0.45), 0.045, 0.045), "leather", "#70201a", 0.01); [skin(limb(F(x, m * 0.3, 0.4), F(x * 1.15, m * 0.33, 0.03), 0.05, 0.035), "leather", "#4a2c18", 0.008) for x in (0.27, -0.27)]
def shield():
    """a dustbin lid with a strap: the cheapest shield there is"""
    F = G.sub(0, 0, 0.5, ry=R90 * 0.8, rz=0.35); rib = lambda P: (lambda q: 0.012 * np.cos(np.arctan2(q[..., 1], q[..., 0]) * 12) * step(0.08, 0.2, np.hypot(q[..., 0], q[..., 1])))(F.inv(P))
    skin(egg(F, 0, 0, 0, 0.5, 0.5, 0.16).keep(S(lambda P: -F.inv(P)[..., 2], (-9,) * 3, (9,) * 3), 0.01).rough(rib, 0.03) | ring(F, 0, 0, 0, 0.5, 0.035), "metal", "#9fb0b6", 0.009); skin(tube([F(-0.12, 0, 0.14), F(-0.09, 0, 0.25), F(0.09, 0, 0.25), F(0.12, 0, 0.14)], 0.03, 0.02), "metal", "#5f6c72", 0.007)
    for a, x, y in ((0.5, 0.2, 0.22), (1.2, -0.25, 0.12)): skin(egg(F, x, y, 0.1, 0.07, 0.05, 0.05, rz=a), "metal", "#7f8f95", 0.008)
def eye():
    """the scout's binoculars"""
    F = G.sub(0, 0, 0.35, rz=0.3, ry=-0.3)
    for m in (1, -1): a = F.sub(0, m * 0.2, 0, rz=-m * 0.04); skin(limb(a(-0.28, 0, 0), a(-0.02, 0, 0), 0.11, 0.13).melt(limb(a(0.05, 0, 0), a(0.3, 0, 0), 0.17, 0.19), 0.06).cut(half(a, 0.42, 0, 0, ry=-R90), 0.01), "leather", "#2a2a30", 0.008); skin(ring(a, 0.41, 0, 0, 0.16, 0.025, ry=R90) | ring(a, -0.36, 0, 0, 0.09, 0.025, ry=R90), "brass", "#dba945", 0.007); skin(egg(a, 0.395, 0, 0, 0.03, 0.15, 0.15), "eye", "#3f78a8", 0.007)
    skin(block(F, 0, 0, 0.04, 0.1, 0.12, 0.04, 0.02) | limb(F(-0.1, 0, 0.1), F(0.1, 0, 0.1), 0.05, 0.05), "brass", "#c9973a", 0.007)

def heap(k=1.0): skin(egg(G, 0, 0, 0, 0.62 * k, 0.62 * k, 0.17).keep(S(lambda P: -P[..., 2], (-9,) * 3, (9,) * 3), 0.01).rough(lambda P: 0.03 * noise(P, 7), 0.05), "felt", "#5b3d22", 0.012)
def ball_(z=0.5, r=0.36, x=0, y=0):
    t = (1 + 5 ** 0.5) / 2; V = np.array([(0, 1, t), (0, -1, t), (0, 1, -t), (0, -1, -t), (1, t, 0), (-1, t, 0), (1, -t, 0), (-1, -t, 0), (t, 0, 1), (-t, 0, 1), (t, 0, -1), (-t, 0, -1)], F32); V = (V / L2(V)[:, None]) @ rot(0.4, 0.3, 0.2).T; o = v3(x, y, z)
    def p(P, c): q = (P - o) / r; d = (q @ V.T).max(-1); return np.where((d > 0.93)[:, None], hexa("#20242c"), c)
    skin(ball(o, r).rough(lambda P: -0.006 * np.exp(-((((P - o) / r) @ V.T).max(-1) - 0.93) ** 2 / 0.0003), 0.01), "leather", "#efe6d2", 0.006, p)
def l0(): heap(); ball_(0.4, 0.38); fuzz(ring(G, 0, 0, 0.02, 0.56, 0.04), 1600, 0.24, 0.006, "#6f9a35", comb=(0, 0, 0.7), h=0.02)
def l1():
    heap(0.7); skin(limb(G(0, 0, 0), G(0.05, 0, 1.3), 0.035, 0.03), "leather", "#d8c08c", 0.007); F = G.sub(0.05, 0, 1.08, rz=-0.75); skin(S(lambda P: (lambda q: np.maximum(np.abs(q[..., 1] - 0.05 * np.sin(q[..., 0] * 9)) - 0.014, np.maximum(-q[..., 0], np.maximum(np.abs(q[..., 2]) - 0.24 + 0.1 * q[..., 0], q[..., 0] - 0.62))) * 0.8)(F.inv(P)), F(0, -0.1, -0.3) - 0.7, F(0, 0.1, 0.3) + 0.7), "cloth", RED, 0.009)
def l2():
    F = G.sub(0, 0, 0.75, rz=0.5, rx=0.35); skin(limb(F(0, 0, -0.7), F(0, 0, 0.25), 0.06, 0.05), "leather", "#8a5a30", 0.008); skin(block(F, 0.42, 0, 0.12, 0.44, 0.1, 0.035, 0.02) | block(F, 0.42, 0, -0.2, 0.44, 0.1, 0.035, 0.02) | block(F, 0.82, 0, -0.04, 0.05, 0.1, 0.19, 0.02), "leather", "#b5803f", 0.008)
    F2 = F.sub(0, 0, -0.04, rx=R90); skin(S(lambda P: (lambda q: np.maximum(np.hypot(q[..., 0], q[..., 1]) - 0.15 - 0.03 * np.cos(np.arctan2(q[..., 1], q[..., 0]) * 9), np.abs(q[..., 2]) - 0.08))(F2.inv(P)), F2.o - 0.25, F2.o + 0.25), "leather", RED, 0.007); skin(block(F, 0.4, 0, -0.04, 0.38, 0.07, 0.014, 0.01), "leather", "#e0bb72", 0.007)
def l3():
    F = G.sub(0, 0, 0.5, rz=-0.5, rx=0.25); skin(limb(F(0, -0.17, 0), F(0, 0.17, 0), 0.36, 0.36).keep(block(F, 0, 0, 0, 0.5, 0.2, 0.5, 0.03), 0.02).melt(block(F, 0.44, 0, 0.24, 0.32, 0.15, 0.1, 0.03), 0.03).cut(block(F, 0.2, 0, 0.35, 0.09, 0.12, 0.14, 0.01), 0.02) | ring(F, -0.44, 0, 0, 0.1, 0.03, rx=R90), "brass", "#dba945", 0.008); skin(tube([F(-0.5, 0, -0.02), F(-0.62, 0.1, -0.25), F(-0.4, 0.3, -0.42), F(0.1, 0.35, -0.44), F(0.4, 0.2, -0.4)], 0.03, 0.03), "cloth", RED, 0.008)
def l4():
    for m in (1, -1): skin(limb(G(0, m * 0.2, 0), G(0, m * 0.07, 1.1), 0.035, 0.025), "metal", "#8b979b", 0.008)
    for i in range(4): z = 0.15 + i * 0.25; w = 0.19 - 0.13 * z / 1.1; skin(limb(G(0, w, z), G(0, -w + 0.02, z + 0.22), 0.016, 0.016) | limb(G(0, w, z), G(0, -w, z), 0.016, 0.016), "metal", "#8b979b", 0.007)
    F = G.sub(0.04, 0, 1.32, rz=-0.45, ry=0.2); skin(block(F, 0, 0, 0, 0.06, 0.44, 0.27, 0.03), "metal", "#5f6b70", 0.008)
    for y in (-0.28, 0, 0.28):
        for z in (-0.12, 0.13): skin(egg(F, 0.07, y, z, 0.05, 0.11, 0.1), "glow", "#fff2c0", 0.008)
def l5():
    F = G.sub(0, 0, 0.62, ry=R90 * 0.86, rz=0.0); skin(egg(F, 0, 0, 0, 0.56, 0.56, 0.1).cut(egg(F, 0, 0, 0.1, 0.4, 0.4, 0.07), 0.03).rough(lambda P: (lambda q: 0.014 * np.cos(np.arctan2(q[..., 1], q[..., 0]) * 24) * step(0.42, 0.55, np.hypot(q[..., 0], q[..., 1])))(F.inv(P)), 0.03), "metal", "#dfe4e6", 0.008); skin(egg(F, 0, 0, 0.05, 0.16, 0.16, 0.06), "brass", "#dba945", 0.007); skin(block(G, -0.12, 0, 0.1, 0.22, 0.34, 0.1, 0.03), "leather", "#4a2c18", 0.009)
def cup_(metal, col, crown=False):
    prof = lambda z: np.interp(z, [0.26, 0.3, 0.42, 0.55, 0.75, 1.0, 1.2], [0.2, 0.09, 0.06, 0.12, 0.27, 0.33, 0.37])
    skin(block(G, 0, 0, 0.12, 0.25, 0.25, 0.12, 0.03), "leather", "#3a2214", 0.009); skin(S(lambda P: np.maximum(np.maximum(np.hypot(P[..., 0], P[..., 1]) - prof(P[..., 2]) - 0.008 * np.cos(np.arctan2(P[..., 1], P[..., 0]) * 16) * step(0.6, 0.75, P[..., 2]) * step(1.05, 0.95, P[..., 2]), np.maximum(0.24 - P[..., 2], P[..., 2] - 1.2)), -np.maximum(np.hypot(P[..., 0], P[..., 1]) - prof(P[..., 2]) + 0.04, 0.7 - P[..., 2])) * 0.75, (-0.45, -0.45, 0.2), (0.45, 0.45, 1.25)), metal, col, 0.008); skin(ring(G, 0, 0, 1.2, 0.37, 0.025) | ring(G, 0, 0, 0.42, 0.07, 0.025), metal, col, 0.007)
    F = G.sub(rz=-0.35)
    for m in (1, -1): skin(tube([F(0, m * 0.33, 1.1), F(0, m * 0.52, 1.12), F(0, m * 0.58, 0.92), F(0, m * 0.44, 0.74), F(0, m * 0.24, 0.68)], 0.035, 0.03), metal, col, 0.007)
    if crown:
        C = G.sub(0, 0, 1.42, ry=0.12); skin(S(lambda P: (lambda q: np.maximum(np.abs(np.hypot(q[..., 0], q[..., 1]) - 0.27 - 0.12 * q[..., 2]) - 0.02, np.maximum(-q[..., 2] - 0.12, q[..., 2] - 0.06 - 0.16 * np.abs(((np.arctan2(q[..., 1], q[..., 0]) / math.tau * 6) % 1) - 0.5) * 2)) * 0.6)(C.inv(P)), C.o - 0.42, C.o + 0.42), "brass", "#f0bd4a", 0.007)
        for i in range(6): a = i / 6 * math.tau; skin(ball(C(math.cos(a) * 0.3, math.sin(a) * 0.3, 0.24), 0.045), "rubber", RED if i % 2 else "#2f6fc0", 0.007)
def bag():
    F = G.sub(0, 0, 0.36, rz=-0.35); b = limb(F(0, -0.42, 0), F(0, 0.42, 0), 0.34, 0.34).melt(egg(F, 0.1, 0.1, 0.12, 0.3, 0.3, 0.3), 0.1).rough(lambda P: 0.014 * noise(P, 6, 2), 0.03).cut(half(F, 0, 0, -0.3), 0.02); skin(b, "cloth", RED, 0.01)
    for y in (-0.25, 0.25): skin(ring(F, 0, y, 0.0, 0.36, 0.03, rx=R90), "leather", CREAM, 0.008)
    for x in (0.12, -0.12): skin(tube([F(x, -0.25, 0.34), F(x, -0.18, 0.56), F(x, 0.18, 0.56), F(x, 0.25, 0.34)], 0.03, 0.03), "leather", CREAM, 0.008)
    skin(limb(F(0, -0.4, 0.35), F(0, 0.4, 0.37), 0.018, 0.018), "brass", "#dba945", 0.006); ball_(0.86, 0.2, 0.02, -0.32)
LIST = {"o-bag": (bag, 1.9, 0.5), "league0": (l0, 1.6, 0.35), "league1": (l1, 1.9, 0.65), "league2": (l2, 2.0, 0.65), "league3": (l3, 1.6, 0.5), "league4": (l4, 2.0, 0.78), "league5": (l5, 1.7, 0.55), "league6": (lambda: cup_("metal", "#dfe4e6"), 1.8, 0.65), "league7": (lambda: cup_("brass", "#f0bd4a", True), 2.2, 0.85), "find-roller": (roller, 2.0, 0.55), "find-boot": (boot, 1.3, 0.28), "find-goat": (goat, 2.0, 0.55), "find-urn": (urn, 1.8, 0.55), "find-cap": (cap, 1.6, 0.25), "find-chair": (chair, 1.9, 0.68), "o-shield": (shield, 1.5, 0.5), "o-eye": (eye, 1.4, 0.35)}
if __name__ == "__main__":
    out = sys.argv[1]
    for n in sys.argv[2:] or LIST:
        f, k, z = LIST[n]; reset(); f(); camera(300, 300, k, (0, 0, z), 28, 0); snap(f"{out}/_.png", 24); im = Image.open(f"{out}/_.png"); im = im.crop(im.getchannel("A").point(lambda v: 255 * (v > 20)).getbbox()); q = 220 / max(im.size); im.resize((round(im.width * q), round(im.height * q)), Image.LANCZOS).save(f"{out}/{n}.webp", quality=86); print(n, im.size, flush=True)
