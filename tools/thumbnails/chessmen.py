"""Football Chess's own carved men (tools/footballchess/pieces.py), carved again finer and with feeling: a roaring striker, a keeper screaming as he snaps off his foot.
python chessmen.py FOLDER   writes FOLDER/<name>.npz once (about 3 minutes); chess.py reads them from CHESS=FOLDER."""
import os, sys, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + "/../footballchess")
from carve import *; import pieces as P_
def mood(y, z, r, open_, wide, brow):
    """(what to cut away, what to add) for one face: the mouth, the eye sockets, the brows, the cheeks"""
    my, mz = y - r * .52, z + r * .86
    mouth = egg((0, my, mz + .012), (wide, open_, .060)); lips = egg((0, my, mz - .004), (wide + .016, open_ + .016, .050))
    socket = mirror(egg((.054, y + .012, z + r * .94), (.036, .038, .030)))
    b = mirror(limb((.016, y + .056 + brow[0], z + r * 1.03), (.098, y + .056 + brow[1], z + r * .80), .0165, .012)); nose = egg((0, y - .030, z + r * 1.05), (.024, .030, .032))
    return [mouth, socket], [lips, b, nose], k_(y, z, r)
def k_(y, z, r): return mirror(egg((r * .95, y - .008, z), (.022, .036, .028)))
def feel(body, y, z, r, open_, wide, brow):
    c, a, ears = mood(y, z, r, open_, wide, brow); b = join(body, *a, ears, k=.012); return cut(b, *c, k=.007)
def snap(p): x, z = p[..., 0], p[..., 2]; return .285 + .05 * np.sin(x * 61 + 1.3 * np.sin(z * 40)) * np.cos(z * 53 + 2) + .035 * np.sin(x * 130 + z * 97)
if __name__ == "__main__":
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); lo, hi = (-.6, -.03, -.42), (.62, 1.36, .46); H = float(os.environ.get("FINE", .0085))
    P_.face = lambda y, z, r=.15: egg((0, y, z), (.01,) * 3); P_.eyes = lambda y, z, r=.15: ball((0, -9, 0), .01)          # no plain faces: ours go on instead
    sb, st = P_.striker(); sb = feel(sb, .985, .01, .135, .036, .052, (-.022, .012)); kb, kt = P_.keeper(); kb = feel(kb, .835, 0, .15, .052, .046, (.022, -.012))
    jobs = {"striker_body": (sb, None), "striker_trim": (st, None), "keeper_top": (lambda p: np.maximum(kb(p), snap(p) - p[..., 1]), kb), "keeper_foot": (lambda p: np.maximum(kb(p), p[..., 1] - snap(p)), kb), "keeper_trim": (kt, None)}
    for n, (f, whole) in jobs.items():
        P, N, A, F = mesh(f, lo, hi, H, sky=f if whole is None else whole); raw = np.zeros(len(P)) if whole is None else np.clip(-whole(P) / .004, 0, 1); np.savez(f"{out}/{n}.npz", p=P, a=A if whole is None else np.where(raw > .5, 1, A), f=F, raw=raw); print(n, len(P), flush=True)
    P, N, A, F = mesh(P_.seams(), (-.18,) * 3, (.18,) * 3, .003, sky=lambda p: np.linalg.norm(p, axis=-1) - .15); np.savez(f"{out}/ball.npz", p=P, a=A, f=F, raw=np.zeros(len(P)))
    for n in ("stopper", "winger", "playmaker"):
        import importlib; importlib.reload(P_); b, t = getattr(P_, n)()
        for q, f in (("body", b), ("trim", t)): P, N, A, F = mesh(f, (-.6, -.03, -.55), (.62, 1.36, .56), .0125); np.savez(f"{out}/{n}_{q}.npz", p=P, a=A, f=F, raw=np.zeros(len(P)))
