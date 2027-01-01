"""A test sheet of single things. python sheet.py out.png"""
import sys, math, numpy as np; sys.path.insert(0, __file__.rsplit("/", 1)[0])
from kit import *
stage()
cabbage(1.3, 0, 0, 1.25, 1); pot(3.6, 0, 0, 0.75, 1.25, seed=3); spray((3.6, 0, 1.0), (0.4, -0.3, 1), 1.3, 2); spray((3.6, 0, 1.0), (-0.7, -0.4, 0.8), 1.2, 5); spray((3.6, 0, 1.0), (0.9, -0.3, 0.5), 1.1, 8)
tomato((5.3, 0, 0.55), 0.55, 1, 3); tomato((6.2, 0.3, 0.42), 0.42, 0.45, 7); sunflower(7.8, 0, 0, 3, 1.1, 2, 0.2)
for i in range(5): board(9.4 + i * 0.62, 0, 0.5, 2.1, 0, 0.12, "#e9dfc9", i, "point", (i % 3 - 1) * 0.02)
for z in (0.55, 1.45): board(9.0, z, 0.3, 3.3, 0.14, 0.1, "#d9cdb4", 9 + int(z * 9), along="x")
grass(6, 2600, 12.6, 0.4, 0, -0.9, 0.9, "#1f7a24", "#9be04a", 4)
r = np.random.RandomState(3); foliage([(14, 0, 3.0, 1.3, 1, 0.9), (13.1, 0.2, 2.3, 1.0, 0.8, 0.7), (15, 0.1, 2.35, 1.1, 0.8, 0.75), (14.2, -0.4, 2.0, 1.1, 0.7, 0.6), (14.3, 0, 3.7, 0.8, 0.7, 0.6)], 5200, 0.3, "#125a34", "#9ad83e", 2); tube([(14, 0.1, 0), (13.95, 0.1, 0.9), (14.1, 0.1, 1.7), (14, 0.1, 2.6)], [0.42, 0.24, 0.2, 0.1], "#6a4430", "#8a5a3a", 14, "wood", 0.5)
P, c = np.meshgrid(np.linspace(-1, 17, 40), np.linspace(-3, 4, 12)); put("earth", np.stack([P, c, 0 * P], -1), rgb("#7a4a2a"))
build(); shoot(sys.argv[1], -0.2, 16.2, -0.5, 4.6, 1800, 40, 0.12)
