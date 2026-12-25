"""Step 1. The surface photos, cut to size, graded to sit together, and packed two to a material:
   <name>_d   colour
   <name>_nr  bumps (red, green) and roughness (blue)
Also squeezes every prop's own photos into one shared sheet, and every leaf into another.

   python tools/toss/textures.py PACKS WORK        (PACKS: where the free packs are, WORK: scratch)
"""
import sys, glob, os, json
import numpy as np
from PIL import Image

PACKS, WORK = sys.argv[1], sys.argv[2]; OUT = os.path.join(WORK, "tex"); os.makedirs(OUT, exist_ok=True)
lum = lambda a: a @ np.array([0.2126, 0.7152, 0.0722])
to_lin = lambda s: np.where(s <= 0.04045, s / 12.92, ((s + 0.055) / 1.055) ** 2.4)
to_srgb = lambda l: np.where(l <= 0.0031308, l * 12.92, 1.055 * np.clip(l, 0, 1) ** (1 / 2.4) - 0.055)

def find(folder, *keys):
    for k in keys:
        f = [p for p in glob.glob(f"{PACKS}/{folder}/**/*", recursive=True) if k in os.path.basename(p) and p.lower().endswith((".jpg", ".png"))]
        if f: return sorted(f)[0]
def load(p, size, mode="RGB"): return np.asarray(Image.open(p).convert(mode).resize((size, size), Image.LANCZOS), np.float32) / 255

def grade(a, mean=None, sat=1.0, contrast=1.0, mix=None):
    """a: 0..1 srgb. `mean`: the average colour wanted (linear). `mix`: (colour, amount) laid over in linear."""
    l = to_lin(a); L = lum(l)[..., None]; l = np.clip(L + (l - L) * sat, 0, None); m = l.mean((0, 1)); l = np.clip(m + (l - m) * contrast, 0, None)
    if mean is not None: l = l * (np.asarray(mean) / (l.mean((0, 1)) + 1e-6))
    if mix: l = l * (1 - mix[1]) + np.asarray(mix[0]) * mix[1] * (lum(l) / (lum(l).mean() + 1e-6))[..., None]
    return to_srgb(np.clip(l, 0, 1))

SURFACES = {
    #            pack                      size  wanted mean colour        sat  contrast
    "brick": ("tex_red_brick", 1024, (0.175, 0.080, 0.050), 0.86, 1.15),
    "wood": ("tex_weathered_brown_planks", 1024, (0.225, 0.166, 0.118), 0.85, 1.25),
    "slab": ("tex_precast_stone_paving", 1024, (0.300, 0.250, 0.190), 0.35, 1.2),
    "soil": ("tex_farm_soil", 512, (0.060, 0.040, 0.026), 1.0, 1.1),
    "lawn": ("tex_leafy_grass", 1024, (0.075, 0.092, 0.026), 1.15, 1.05),
    "felt": ("tex_bitumen", 512, (0.060, 0.064, 0.060), 0.6, 1.0),
    "bark": ("tex_bark_platanus", 512, (0.150, 0.115, 0.082), 0.9, 1.7),
}
info = {}
for name, (pack, size, mean, sat, con) in SURFACES.items():
    d = grade(load(find(pack, "Diffuse"), size), mean, sat, con); n = load(find(pack, "nor_gl"), size); r = load(find(pack, "Rough"), size, "L")
    ao = find(pack, "AO"); 
    if ao: d = d * (0.45 + 0.55 * load(ao, size, "L")[..., None]) ** 0.7
    Image.fromarray((d * 255).round().astype(np.uint8)).save(f"{OUT}/{name}_d.png"); Image.fromarray((np.dstack([n[..., 0], n[..., 1], r]) * 255).round().astype(np.uint8)).save(f"{OUT}/{name}_nr.png")
    info[name] = {"luma": float(lum(to_lin(d)).mean()), "mean": to_lin(d).mean((0, 1)).round(4).tolist(), "rough": float(r.mean())}

# where one plank ends and the next begins (rows of the wood photo), so every board gets a plank of its own
L = lum(load(find("tex_weathered_brown_planks", "Diffuse"), 1024)).mean(1); dark = L - np.convolve(np.pad(L, 20, mode="wrap"), np.ones(41) / 41, "same")[20:-20]
rows = []; 
for y in np.argsort(dark):
    if all(min(abs(y - q), 1024 - abs(y - q)) > 55 for q in rows): rows.append(int(y))
    if len(rows) == 13: break
rows = sorted(rows); info["planks"] = [[1 - rows[i + 1] / 1024, 1 - rows[i] / 1024] for i in range(len(rows) - 1)]
# courses of brick up the wall photo
b = lum(load(find("tex_red_brick", "Diffuse"), 1024)); f = np.abs(np.fft.rfft(b.mean(1) - b.mean())); info["courses"] = int(np.argmax(f[5:40]) + 5)
g = np.abs(np.fft.rfft((b - b.mean(1, keepdims=True)), axis=1)).mean(0); info["bricks"] = int(np.argmax(g[2:20]) + 2)

# every prop into one sheet: (pack, picture, cell size)
def sheet(name, size, cells):
    D = np.zeros((size, size, 3), np.float32); N = np.zeros((size, size, 3), np.float32); N[..., :2] = 0.5; N[..., 2] = 0.8; where = {}; x = y = row = 0
    for key, folder, pick, px, tone in sorted(cells, key=lambda c: -c[3]):
        if x + px > size: x = 0; y += row; row = 0
        assert y + px <= size, f"{name} sheet is full at {key}"
        row = max(row, px); d = find(folder, f"{pick}_diff"); n = find(folder, f"{pick}_nor_gl"); arm = find(folder, f"{pick}_arm"); r = find(folder, f"{pick}_rough")
        a = load(d, px); 
        if tone: a = grade(a, sat=tone[1]) ; a = to_srgb(np.clip(to_lin(a) * np.asarray(tone[0]), 0, 1))
        ro = load(arm, px)[..., 1] if arm else load(r, px, "L") if r else np.full((px, px), 0.7); 
        if arm: a = a * (0.35 + 0.65 * load(arm, px)[..., 0:1])
        nn = load(n, px) if n else np.dstack([np.full((px, px), 0.5)] * 3)
        D[y:y + px, x:x + px] = a; N[y:y + px, x:x + px] = np.dstack([nn[..., 0], nn[..., 1], ro]); where[key] = [x / size, 1 - (y + px) / size, px / size]; x += px
    Image.fromarray((D * 255).round().astype(np.uint8)).save(f"{OUT}/{name}_d.png"); Image.fromarray((N * 255).round().astype(np.uint8)).save(f"{OUT}/{name}_nr.png"); info[name] = where
one = lambda k: (1, 1, 1) if k is None else k
sheet("props", 2048, [
    ("table", "model_outdoor_table_chair_set_01", "set_01_table", 384, None), ("chairs", "model_outdoor_table_chair_set_01", "set_01_chair", 384, None), ("pot_big", "model_potted_plant_01", "potted_plant_01_pot", 512, None), ("pot_low", "model_potted_plant_02", "potted_plant_02_pot", 384, None),
    ("planter", "model_planter_box_01", "", 384, None), ("boots", "model_rubber_boots", "", 384, None), ("hose", "model_garden_hose_wall_mounted_01", "", 384, None), ("can", "model_watering_can_metal_01", "", 384, None),
    ("spade", "model_rusted_spade_01", "", 256, None), ("ladder", "model_wooden_ladder_02", "", 384, None), ("crate", "model_plastic_crate_02", "", 256, None), ("clay", "model_planter_pot_clay", "", 256, None),
    ("sprinkler", "model_garden_sprinkler_01", "", 256, None), ("light", "model_security_light", "security_light", 256, None), ("gutter", "model_modular_metal_gutter", "", 384, None), ("chair", "model_plastic_monobloc_chair_01", "", 256, None),
    ("kettle", "model_vintage_electric_kettle", "", 256, None), ("tea", "model_tea_set_01", "", 256, None), ("jug", "model_jug_01", "", 128, None), ("pan", "model_brass_pan_01", "", 128, None), ("board", "model_wooden_cutting_board", "", 128, None), ("apple", "model_food_apple_01", "", 128, None),
    ("gnome", "model_garden_gnome", "", 512, None), ("tyre", "model_old_tyre", "", 512, None), ("barrel", "model_wooden_bucket_02", "", 512, None), ("bucket", "model_wooden_bucket_01", "", 256, None), ("basket", "model_wicker_basket_01", "", 256, None), ("duck", "model_rubber_duck_toy", "", 128, None),
])
sheet("leaves", 1024, [
    ("broad", "model_shrub_03", "", 512, ((1.0, 1.0, 1.0), 0.95)), ("wax", "model_periwinkle_plant", "", 256, None), ("gazania", "model_flower_gazania", "", 256, None), ("fern", "model_fern_02", "", 256, None), ("long", "model_shrub_02", "", 256, None),
    ("big", "model_potted_plant_01", "potted_plant_01_leaves", 256, None), ("arrow", "model_potted_plant_02", "potted_plant_02_leaves", 256, None), ("ursinia", "model_flower_ursinia", "", 256, None), ("small", "model_potted_plant_04", "", 256, None),
])
json.dump(info, open(f"{WORK}/tex/info.json", "w"), indent=1); print(json.dumps({k: v for k, v in info.items() if k not in ("props", "leaves")}))
