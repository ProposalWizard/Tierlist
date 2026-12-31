"""python3 look.py <w.npz|still> [n]: how often each move beats him."""
import sys, numpy as np, duel as D
def table(w, n=1000, seed=7, names=D.MOVES):
    R = {}
    for m in names: a, b, _ = D.play(w[None], D.bank([m], n, seed)); R[m] = (float(a.mean()), float(b.mean()))
    return R
if __name__ == "__main__":
    w = np.zeros(D.NP, np.float32) if sys.argv[1] == "still" else np.load(sys.argv[1])["w"]
    for m, (a, b) in table(w, int(sys.argv[2]) if len(sys.argv) > 2 else 1000).items(): print(f"{m:10s} past him {a*100:5.1f}%   he takes it {b*100:5.1f}%   neither {100-(a+b)*100:5.1f}%")
