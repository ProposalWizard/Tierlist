"""What grows and stands beside the path in the 64 places (30 Dec 2026): python plants_set.py <out folder> [name …]   KIB_FAST=1 for a rough look.
Each is one small picture, 2.5 tiles wide and tall, its foot at the bottom, made with the same pieces and light as the places behind."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np, kit as K, pieces as Q; from kit import *; from pieces import *
from PIL import Image; from scipy.ndimage import gaussian_filter
FAST = bool(os.environ.get("KIB_FAST")); D = {}
def d(f): D[f.__name__.rstrip("_")] = f; return f
def tuft(x, h, n, c, seed, w=0.7):
    r = RS(seed)
    for i in range(n): a = r.uniform(-1, 1); b = h * r.uniform(0.6, 1) * (1 - 0.35 * abs(a)); tube([(x + a * w * 0.25, r.uniform(-0.2, 0.2), -0.05), (x + a * w * 0.45, -0.1, b * 0.6), (x + a * w * 0.95, -0.1, b)], [0.055, 0.045, 0.006], mix(c[0], c[1], 0.2 + 0.4 * r.rand()), c[1], 6, "leafy", 0, 0, 4)
def flower(x, h, r0, c, eye, seed, g=("#3f7434", "#86b455"), n=7, y=0.0):
    q = RS(seed); tip = x + q.uniform(-0.12, 0.12); tube([(x, y, -0.05), ((x + tip) / 2 + 0.05, y, h * 0.5), (tip, y - 0.05, h)], [0.04, 0.034, 0.03], *g, 8, "leafy", 0, 0, 5)
    for i in range(n):
        a = i / n * 2 * PI + q.uniform(-0.15, 0.15); u, v = np.meshgrid(np.linspace(-1, 1, 9), np.linspace(0, 1, 12)); w = r0 * 0.36 * np.sin(PI * np.clip(v * 0.86 + 0.12, 0, 1)) ** 0.7; R = r0 * (0.12 + 0.88 * v); X_, Z_ = np.sin(a) * R + np.cos(a) * u * w, np.cos(a) * R - np.sin(a) * u * w; put("satin", np.stack([tip + X_, y - 0.08 - 0.10 * np.sin(v * 2.4) + 0.05 * u * u, h + Z_], -1), mix(rgb(c) * 0.72, c, np.clip(0.15 + v * 1.1 - 0.25 * np.abs(u) * (1 - v), 0, 1)))
    blob((tip, y - 0.16, h), r0 * 0.27, rgb(eye) * 0.6, eye, seed, 0.05, 0.12, 5, "satin", 24)
def leaves_low(x, c, seed, n=5, L=0.6, z=0.0):
    r = RS(seed)
    for i in range(n):
        a = (i / (n - 1) - 0.5) * 2.5; l = L * r.uniform(0.8, 1.1); u, v = np.meshgrid(np.linspace(-1, 1, 9), np.linspace(0, 1, 16)); w = l * 0.2 * np.sin(PI * np.clip(v * 0.95 + 0.03, 0, 1)) ** 0.75; b = a * (0.6 + 0.6 * v); px, pz = np.cumsum(np.sin(b), 0) * l / 16, np.cumsum(np.cos(b), 0) * l / 16 * (1 - 0.35 * v); put("leafy", np.stack([x + px + np.cos(b) * u * w, -0.12 - 0.08 * np.abs(u) + 0 * u, z + pz - np.sin(b) * u * w - 0.03], -1), mix(c[0], c[1], np.clip(0.3 + 0.6 * v - 0.5 * np.exp(-(u / 0.12) ** 2) * 0.6 + 0.12 * np.sin(v * 26 - np.abs(u) * 4), 0, 1)))
def stones(c, seed, big=0.55, moss=None):
    r = RS(seed)
    for i, (x, s) in enumerate(((-0.35, 1), (0.42, 0.72), (0.02, 0.42), (-0.85, 0.34), (0.9, 0.3))): blob((x, 0.1 - 0.15 * i, big * s * 0.3), (big * s * 1.1, big * s, big * s * 0.8), c[0], c[1], seed + i, 0.16, 0.07, 1.5, "rock", 60)
    if moss: blob((-0.38, 0.0, big * 0.88), (big * 0.7, big * 0.6, big * 0.24), *moss, seed + 9, 0.1, 0.1, 2.2, "leafy", 50, tufts=1); tuft(0.75, 0.5, 9, moss, seed + 3, 0.4)
def ball_(x, z, r, c): blob((x, 0, z), r, rgb(c) * 0.55, c, 1, 0.01, 0.0, 1, "gloss", 50)
GRN = ("#2f6430", "#8cbc52")
@d
def daisies(): leaves_low(0, GRN, 1, 6); [flower(x, h, r, "#fbf6ea", "#eeb83a", i) for i, (x, h, r) in enumerate(((-0.55, 0.85, 0.28), (0.02, 1.3, 0.33), (0.6, 0.72, 0.26)))]; tuft(0.1, 0.55, 12, GRN, 4)
@d
def poppies(): leaves_low(0, GRN, 2, 6); [flower(x, h, r, c, "#3a2a24", i + 5, n=5) for i, (x, h, r, c) in enumerate(((-0.5, 1.15, 0.32, "#cc4632"), (0.12, 0.8, 0.27, "#d8603c"), (0.62, 1.3, 0.3, "#c43c30")))]; tuft(-0.1, 0.6, 12, GRN, 6)
@d
def bluebells(): leaves_low(0, ("#2c5a44", "#7ab07c"), 3, 6); [flower(x, h, r, c, "#f0e2a8", i + 9, n=6) for i, (x, h, r, c) in enumerate(((-0.55, 0.75, 0.25, "#6a80c8"), (0.05, 1.2, 0.3, "#7c90d8"), (0.62, 0.95, 0.25, "#5c70b8")))]
@d
def bush_(): blob((-0.3, 0, 0.42), (0.72, 0.6, 0.62), "#2c5e30", "#86b850", 3, 0.13, 0.12, 2.2, "leafy", 90, tufts=1); blob((0.5, 0.1, 0.32), (0.55, 0.5, 0.5), "#2c5e30", "#7cb04c", 8, 0.13, 0.12, 2.2, "leafy", 80, tufts=1); [bulb(x, -0.62, z, 0.065, "#c84a40", "satin") for x, z in ((-0.6, 0.6), (-0.2, 0.85), (0.05, 0.4), (0.5, 0.55), (0.75, 0.3), (-0.4, 0.25))]
@d
def drybush(): blob((-0.2, 0, 0.32), (0.7, 0.5, 0.48), "#6a5a34", "#b8a860", 5, 0.15, 0.14, 2.4, "leafy", 80, tufts=1); tuft(0.55, 0.9, 14, ("#7a6438", "#ccb870"), 3, 0.5)
@d
def grass(): tuft(-0.2, 1.05, 26, GRN, 7, 0.9); tuft(0.6, 0.65, 14, GRN, 8, 0.5)
@d
def wheat_(): 
    r = RS(4)
    for i in range(13): x = r.uniform(-0.9, 0.9); h = r.uniform(1.1, 1.9); q = r.uniform(-0.25, 0.25); tube([(x * 0.5, r.uniform(-0.2, 0.2), -0.05), (x * 0.8, 0, h * 0.6), (x + q, -0.05, h)], [0.028, 0.024, 0.02], "#a07c34", "#dcbc60", 6, "leafy", 0, 0, 4); [blob((x + q + s * 0.05 + q * k * 0.12, -0.08, h + k * 0.075), (0.05, 0.045, 0.075), "#a87c30", "#ecd078", i + k, 0.05, 0.03, 4, "satin", 12) for k in range(6) for s in (-1, 1)]
@d
def sunflower(): tube([(0, 0, -0.05), (0.08, 0, 0.8), (0, -0.05, 1.55)], [0.07, 0.06, 0.05], "#3f7030", "#7cac48", 12, "leafy", 0, 0, 6); leaves_low(0.05, GRN, 5, 5, 0.75); flower(0, 1.62, 0.62, "#e8b030", "#6a4424", 2, n=13)
@d
def fern_():
    for i, a in enumerate((-1.2, -0.75, -0.3, 0.2, 0.65, 1.15)):
        L = 1.55 - 0.35 * abs(a); T = np.linspace(0, 1, 15); P = np.stack([np.sin(a * (0.5 + T)) * L * T, 0 * T - 0.1 * i % 0.3, np.cos(a * (0.4 + 0.9 * T)) * L * T], -1); tube(P[::3], [0.03, 0.01], "#3a6a34", "#6a9a48", 6, "leafy", 0, 0, 3)
        for k in range(2, 15):
            t = T[k]; l = 0.34 * (1 - t) ** 0.7 + 0.05; dx = P[k] - P[k - 1]; b = np.arctan2(dx[0], dx[2])
            for s in (-1, 1): e = b + s * 1.15; q = P[k]; u, v = np.meshgrid(np.linspace(-1, 1, 5), np.linspace(0, 1, 8)); w = 0.055 * np.sin(PI * np.clip(v + 0.06, 0, 1)) ** 0.7; put("leafy", np.stack([q[0] + np.sin(e) * l * v + np.cos(e) * u * w, q[1] - 0.04 + 0 * u - 0.05 * v, q[2] + np.cos(e) * l * v - np.sin(e) * u * w - 0.1 * l * v * v], -1), mix("#2f6432", "#90c05c", np.clip(0.25 + 0.4 * t + 0.4 * v - 0.2 * (np.abs(u) < 0.3), 0, 1)))
@d
def mushrooms(): caps(-0.25, 0, 0, 1.15, ("#8a3a2c", "#c8644a"), seed=1, spots="#f4e8d4"); caps(0.55, -0.15, 0, 0.7, ("#8a3a2c", "#c8644a"), seed=2, spots="#f4e8d4"); tuft(-0.8, 0.45, 8, GRN, 3, 0.4)
@d
def browncaps(): caps(-0.3, 0, 0, 0.95, ("#7a5230", "#c89a60"), seed=4); caps(0.35, -0.1, 0, 1.25, ("#7a5230", "#c89a60"), seed=5); caps(0.8, -0.2, 0, 0.5, ("#7a5230", "#c89a60"), seed=6)
@d
def glowcaps(): caps(-0.35, 0, 0, 1.1, ("#2a7a88", "#8ae0d8"), seed=7, glow=True); caps(0.4, -0.1, 0, 0.75, ("#2a7a88", "#8ae0d8"), seed=8, glow=True)
@d
def cattails(): reeds(0, 0, 0, 1.5, ("#3a6a3a", "#8ab45c"), 3, 15, 0.8); [(tube([(x, -0.1, 0), (x, -0.1, h)], [0.025], "#5a7a3a"), lathe([(0, 0), (0.09, 0.03), (0.1, 0.2), (0.09, 0.38), (0, 0.42)], "#7a4c30", "satin", 18, None, (x, -0.1, h - 0.1), 1)) for x, h in ((-0.4, 1.3), (0.15, 1.65), (0.6, 1.1))]
@d
def rocks(): stones(("#5a5650", "#a8a294"), 3, 0.52, GRN)
@d
def greyrocks(): stones(("#4a4c54", "#8e929a"), 5)
@d
def redrocks(): stones(("#7a4430", "#c48a62"), 7)
@d
def ashrocks(): stones(("#2e2826", "#6e5e58"), 9); [bulb(x, -0.55, z, 0.05, "#ff8a3a") for x, z in ((-0.5, 0.2), (0.35, 0.16), (-0.1, 0.12))]
@d
def snowrocks(): stones(("#4e586a", "#8c98ac"), 11); blob((-0.38, -0.02, 0.45), (0.5, 0.45, 0.18), "#b0c4e0", "#fbfdff", 2, 0.08, 0.04, 1.6, "snow", 50); blob((0.42, -0.18, 0.32), (0.36, 0.3, 0.13), "#b0c4e0", "#fbfdff", 3, 0.08, 0.04, 1.6, "snow", 40)
@d
def palm_(): palm(0, 0, 0, 1.75, 2); tuft(0.6, 0.5, 9, GRN, 5, 0.4)
@d
def hibiscus(): blob((0, 0.1, 0.35), (0.85, 0.5, 0.5), "#2a6438", "#74b45c", 4, 0.14, 0.12, 2.2, "leafy", 80, tufts=1); [flower(x, h, 0.27, c, "#f0d060", i + 3, n=5, y=-0.5) for i, (x, h, c) in enumerate(((-0.5, 0.65, "#d8586a"), (0.15, 0.9, "#e07a5c"), (0.62, 0.5, "#d8586a")))]
@d
def shells():
    for x, r, c in ((-0.35, 0.6, ("#b86a5c", "#f4d4bc")), (0.5, 0.42, ("#a8806a", "#f4e4cc"))): u, v = np.meshgrid(np.linspace(-1.25, 1.25, 90), np.linspace(0, 1, 26)); R = r * (0.12 + 0.95 * v ** 0.8) * (1 + 0.03 * np.cos(u * 34) * v); h = 0.05 * np.cos(u * 34) * v; put("satin", np.stack([x + np.sin(u) * R, -0.2 * np.sin(v * PI * 0.6) - h, 0.02 + np.cos(u) * R + r * 0.2], -1), mix(*c, np.clip(0.45 + 0.35 * np.cos(u * 34) + 0.25 * np.sin(v * 16), 0, 1)))
@d
def coral_(): coral(-0.2, 0, 0, 1.2, ("#a8485a", "#f09a8c"), 3); coral(0.55, -0.15, 0, 0.75, ("#b8784a", "#f4c890"), 5)
@d
def kelp(): [tube([(x + 0.13 * np.sin(t * 6 + i), -0.05 * i, t * h) for t in np.linspace(0, 1, 9)], [0.07, 0.09, 0.02], "#24584a", "#6aa87a", 6, "leafy", 0, 0, 6) for i, (x, h) in enumerate(((-0.6, 1.3), (-0.25, 1.95), (0.15, 1.5), (0.5, 1.8), (0.8, 1.0)))]
@d
def pine_(): pine(0, 0, 0, 2.1, 1.35, ("#24483c", "#5a8a64"), "#f4f8fc", 3)
@d
def snowdrops(): leaves_low(0, ("#3a6a58", "#8ab89c"), 6, 6, 0.55); [flower(x, h, 0.22, "#f4f8ff", "#e8d890", i + 2, n=6) for i, (x, h) in enumerate(((-0.5, 0.65), (0.02, 1.0), (0.55, 0.75)))]
@d
def snowman(): blob((0, 0, 0.42), (0.55, 0.5, 0.48), "#a8bcdc", "#ffffff", 2, 0.03, 0.02, 1.5, "snow", 70); blob((0, 0, 1.12), (0.38, 0.36, 0.35), "#a8bcdc", "#ffffff", 3, 0.03, 0.02, 1.5, "snow", 60); [bulb(x, -0.36, z, 0.04, "#2a2a30", "satin") for x, z in ((-0.12, 1.2), (0.14, 1.2), (0, 0.62), (0, 0.42))]; tube([(0.02, -0.3, 1.1), (0.08, -0.7, 1.06)], [0.06, 0.01], "#d87a34", "#f0a050", 10, "satin"); [tube([(s * 0.42, 0, 0.62), (s * 0.95, -0.1, 1.0)], [0.035, 0.02], "#5a4030", "#8a6448", 7, "bark") for s in (-1, 1)]; lathe([(0.42, 0), (0.42, 0.04), (0.27, 0.05), (0.25, 0.36), (0, 0.37)], "#3a4458", "cloth", 40, None, (0, 0, 1.4), 1); tube([(np.cos(a) * 0.36, np.sin(a) * 0.36, 0.86) for a in np.linspace(0, 2 * PI, 20)], [0.08], "#a83c3c", "#d8605c", 10, "cloth")
@d
def icegems(): gem(0, 0, 0, 1.4, ("#3a7ab0", "#d8f4ff"), 4)
@d
def pinkgems(): gem(0, 0, 0, 1.4, ("#7a3a88", "#e8a8e0"), 6)
@d
def tealgems(): gem(0, 0, 0, 1.3, ("#1f6a78", "#8ae0d0"), 8)
@d
def lamppost(): tube([(0, 0, 0), (0, 0, 1.75)], [0.09, 0.05], "#2c2c3a", "#6a6a7c", 14, "iron"); lathe([(0.2, 0), (0.16, 0.12), (0.09, 0.2)], "#4a4a5a", "iron", 20, None, (0, 0, 0), 1); lathe([(0.12, 0), (0.2, 0.28), (0.19, 0.3), (0, 0.3)], "#ffe0a0", "glow", 6, None, (0, 0, 1.72), 1.1); lathe([(0.26, 0), (0.2, 0.08), (0.04, 0.2), (0, 0.24)], "#3a3a48", "iron", 6, None, (0, 0, 2.04), 1.1)
@d
def balloons():
    for x, z, c in ((-0.5, 1.45, "#c8505a"), (0.1, 1.95, "#e0b050"), (0.62, 1.4, "#5a8ab0")): tube([(0, 0, 0.1), (x * 0.5, 0, z * 0.45), (x, 0, z - 0.38)], [0.014], "#c8c0b8", None, 5, "satin"); lathe([(0, -0.4), (0.05, -0.37), (0.2, -0.2), (0.32, 0.05), (0.26, 0.3), (0, 0.42)], c, "gloss", 40, None, (x, 0, z), 0.95)
    boxy(0, 0, 0, 0.4, 0.4, 0.22, ("#5a4a5a", "#9a8a94"), 2)
@d
def tent_drum(): lathe([(0.62, 0), (0.66, 0.05), (0.62, 0.1), (0.6, 0.5), (0.66, 0.55), (0.62, 0.62), (0, 0.6)], "#a83438", "satin", 60, None, (0, 0, 0), 1.05, col=lambda P: mix("#e4d4b4", "#a83438", (np.abs(P[..., 2] / 1.05 - 0.31) < 0.2) * 1.0)); [tube([(np.cos(a) * 0.66, np.sin(a) * 0.66, 0.1), (np.cos(a + 0.25) * 0.66, np.sin(a + 0.25) * 0.66, 0.54)], [0.022], "#d8b060", None, 6, "iron") for a in np.arange(PI, 2 * PI, 0.25)]; [tube([(s * -0.3, -0.2, 0.68), (s * 0.5, -0.2, 1.15)], [0.035, 0.03], "#a07848", "#dcb480", 8, "bark") for s in (-1, 1)]
@d
def juggle(): [ball_(x, z, 0.32, c) for x, z, c in ((-0.36, 0.32, "#b84048"), (0.34, 0.32, "#d8a848"), (0, 0.88, "#4a7a98"))]
@d
def cogs(): cog(-0.3, 0, 0.62, 0.62, ("#6a4a2c", "#d0a05c"), 12, 0.2); cog(0.62, -0.2, 0.4, 0.4, ("#4a4846", "#9a948a"), 10, 0.1)
@d
def valve(): tube([(0, 0, 0), (0, 0, 0.95)], [0.13], "#6a4030", "#b87a54", 16, "iron"); lathe([(0.24, 0), (0.24, 0.08), (0.13, 0.1)], "#8a5a40", "iron", 24, None, (0, 0, 0), 1); tube([(np.cos(a) * 0.45, -0.25, 1.05 + np.sin(a) * 0.45) for a in np.linspace(0, 2 * PI, 40)], [0.06], "#8a2c28", "#c8544c", 10, "iron"); [tube([(np.cos(a) * 0.45, -0.25, 1.05 + np.sin(a) * 0.45), (0, -0.25, 1.05)], [0.04], "#8a2c28", "#b84a44", 8, "iron") for a in (0.4, 2.5, 4.6)]; bulb(0, -0.28, 1.05, 0.1, "#c89858", "iron")
@d
def barrel(): lathe([(0.42, 0), (0.5, 0.3), (0.52, 0.5), (0.5, 0.7), (0.42, 1.0), (0.36, 1.0), (0.36, 0.95), (0, 0.95)], "#8a5c38", "bark", 72, None, (-0.1, 0, 0), 1.05, col=lambda P: mix("#5a3a24", "#a87448", np.clip(0.5 + 0.5 * np.sign(np.sin(np.arctan2(P[..., 1], P[..., 0] + 0.1) * 12)) * 0.4 + 0.3 * P[..., 2], 0, 1))); [lathe([(0.5, -0.04), (0.535, 0), (0.5, 0.07)], "#5a5652", "iron", 60, None, (-0.1, 0, z), 1.05) for z in (0.22, 0.8)]
@d
def kettle(): lathe([(0.35, 0), (0.55, 0.12), (0.6, 0.4), (0.42, 0.72), (0.2, 0.8), (0.1, 0.9), (0, 0.92)], "#b0744c", "iron", 60, None, (0, 0, 0), 1.1); tube([(0.5, 0, 0.35), (0.85, 0, 0.6), (1.0, 0, 0.95)], [0.13, 0.08], "#8a5438", "#c88a60", 14, "iron"); tube([(-0.5, 0, 0.7), (-0.45, 0, 1.25), (0.3, 0, 1.3), (0.45, 0, 0.8)], [0.045], "#4a4240", "#7a706a", 10, "iron")
@d
def lollies(): lolly(-0.3, 0, 0, 1.45, 0.42, "#c8485c", "#f8e8e0"); lolly(0.5, -0.15, 0, 0.95, 0.3, "#5a9a98", "#f4f0e0")
@d
def cupcake(): lathe([(0.42, 0), (0.6, 0.5), (0, 0.52)], "#b88a64", "cloth", 48, None, (0, 0, 0), 1.05, 0.0, 24, 0.06); swirl(0, 0, 0.52, 0.62, ("#d89aa4", "#fbe6e2")); ball_(0, 1.36, 0.14, "#b83040")
@d
def gumdrops(): [blob((x, y, r * 0.55), (r, r, r * 0.95), rgb(c) * 0.55, c, i, 0.02, 0.05, 8, "satin", 50) for i, (x, y, r, c) in enumerate(((-0.45, 0, 0.46, "#c8584c"), (0.4, 0.05, 0.4, "#d8a850"), (0.02, -0.3, 0.28, "#6aa090")))]
@d
def cherries(): [(ball_(x, z, 0.36, "#a82838"), tube([(x, 0, z + 0.3), (x * 0.4, 0, 1.2), (0.12, 0, 1.6)], [0.03, 0.025], "#4a6a34", "#8aa858", 7, "leafy")) for x, z in ((-0.4, 0.36), (0.42, 0.4))]
@d
def candles(): [candle(x, y, 0, h, r, ("#c8b494", "#f8ecd4"), True, i) for i, (x, y, h, r) in enumerate(((-0.45, 0, 0.7, 0.18), (0.08, 0.1, 1.2, 0.21), (0.55, -0.1, 0.5, 0.17)))]
@d
def torch_(): tube([(0, 0, 0), (0, 0, 1.2)], [0.08, 0.06], "#2a2626", "#5a5250", 12, "iron"); lathe([(0.3, 0), (0.26, 0.08), (0.08, 0.14)], "#4a4442", "iron", 24, None, (0, 0, 0), 1); torch(0, 0, 1.15, 0.55)
@d
def bones(): bone((-0.75, 0, 0.12), (0.45, -0.2, 0.2), 0.11); [rib(x, 0, -0.1, 0.8, h, ("#8a7f66", "#e4dcc4"), i, 0.12) for i, (x, h) in enumerate(((-0.2, 1.5), (0.45, 1.15)))]
@d
def thorns(): [tube([(x, 0, -0.05), (x + b * 0.5, 0, h * 0.55), (x + b, -0.1, h)], [0.17, 0.1, 0.005], "#3a2a34", "#8a6a78", 12, "rock", 0.1, i, 6) for i, (x, b, h) in enumerate(((-0.65, -0.25, 0.8), (-0.2, 0.15, 1.45), (0.35, 0.3, 1.05), (0.75, 0.3, 0.6)))]
@d
def emberbush(): blob((-0.1, 0, 0.36), (0.75, 0.5, 0.5), "#6a2a20", "#d87a40", 6, 0.15, 0.14, 2.4, "leafy", 80, tufts=1); tuft(0.55, 0.9, 12, ("#7a3424", "#e8984c"), 4, 0.5)
@d
def urn(): lathe([(0.28, 0), (0.3, 0.06), (0.14, 0.14), (0.16, 0.22), (0.45, 0.6), (0.42, 0.9), (0.24, 1.02), (0.34, 1.12), (0.3, 1.14), (0, 1.0)], "#7a6a64", "rock", 60, None, (0, 0, 0), 1.15, 0.01, col=lambda P: mix("#4a4040", "#a8968a", np.clip(0.4 + 0.35 * np.sin(P[..., 2] * 24) + 0.2, 0, 1)))
@d
def knight(): lathe([(0.3, 0), (0.34, 0.1), (0.22, 0.2), (0.3, 0.6), (0.42, 1.0), (0.38, 1.22), (0.16, 1.32), (0, 1.32)], "#7a7e88", "iron", 48, None, (0, 0, 0), 1); lathe([(0.2, 0), (0.25, 0.12), (0.24, 0.34), (0.1, 0.46), (0, 0.48)], "#8a8e98", "iron", 40, None, (0, 0, 1.28), 1); boxy(0, -0.24, 1.46, 0.34, 0.06, 0.06, ("#14141a", "#1c1c24"), 1, "iron"); tube([(0, 0, 1.75), (0.1, 0.05, 2.05), (0.35, 0.1, 2.0)], [0.05, 0.1, 0.02], "#8a2c34", "#c84c50", 8, "cloth"); shield(-0.38, -0.35, 0.8, 0.3, "#8a2c34", "#c8a860"); tube([(0.5, -0.1, 0), (0.5, -0.1, 1.75)], [0.03], "#6a4a34", "#9a7450", 8, "bark"); tube([(0.5, -0.1, 1.7), (0.5, -0.1, 2.05)], [0.09, 0.0], "#8a8e98", "#d0d4dc", 6, "iron")
@d
def pots(): [(lathe([(0.3 * k, 0), (0.42 * k, 0.6 * k), (0.47 * k, 0.6 * k), (0.47 * k, 0.75 * k), (0.38 * k, 0.75 * k), (0.36 * k, 0.65 * k), (0, 0.65 * k)], "#b0684a", "rock", 48, None, (x, y, 0), 1, 0.005), leaves_low(x, GRN, i, 6, 0.9 * k, 0.6 * k)) for i, (x, y, k) in enumerate(((-0.35, 0.1, 1.05), (0.55, -0.1, 0.7)))]
@d
def crates(): boxy(-0.15, 0, 0, 0.95, 0.8, 0.85, ("#6a4a30", "#a87e54"), 2, "bark"); [boxy(-0.15, -0.42, z, 1.0, 0.08, 0.13, ("#5a3c26", "#94683f"), 3, "bark") for z in (0.02, 0.7)]; boxy(0.65, -0.1, 0, 0.5, 0.5, 0.48, ("#6a4a30", "#b88a5c"), 5, "bark")
def make(out, n):
    Q.SPAN[0] = 2.5; K.stage((-0.55, -0.8, 1.0), 3.1, "#d4e0ec", 0.85, "#fff4e0", 0.12); s = bpy.context.scene; e = next(q for q in s.world.node_tree.nodes if q.type == "VALTORGB").color_ramp.elements; e[0].color = (0.10, 0.09, 0.07, 1); s.cycles.max_bounces = 4; s.render.threads_mode = "FIXED"; s.render.threads = 1; D[n](); K.build(0); t = f"/tmp/pl_{os.getpid()}.png"; K.shoot(t, -1.25, 1.25, -0.02, 2.48, 160 if FAST else 384, 12 if FAST else 32); im = np.asarray(Image.open(t).convert("RGBA")).astype(float) / 255; os.remove(t); a, p = im[..., 3], im[..., :3].copy(); w = (a > 0.03) * 1.0
    for s_ in (2, 8, 30): b = gaussian_filter(w, s_) + 1e-6; q = np.stack([gaussian_filter(p[..., i] * w, s_) / b for i in range(3)], -1); m = (w < 0.5) & (b > 1e-3); p[m] = q[m]; w[m] = 1
    os.makedirs(out, exist_ok=True); Image.fromarray((np.dstack([np.clip(p, 0, 1), a]) * 255).round().astype("uint8")).save(f"{out}/{n}.webp", quality=84, alpha_quality=90, method=6, exact=True)
if __name__ == "__main__":
    import traceback
    for n in sys.argv[2:] or list(D):
        try: make(sys.argv[1], n)
        except Exception: print("Error", n, traceback.format_exc().strip().splitlines()[-3:], flush=True)
