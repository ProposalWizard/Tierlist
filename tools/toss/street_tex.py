"""Street, step 1: the photographs.   python street_tex.py PACKS WORK"""
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from pics import finder, sheet, surface
PACKS, WORK = sys.argv[1], sys.argv[2]; OUT = f"{WORK}/tex"; os.makedirs(OUT, exist_ok=True); find = finder(PACKS)
surface(find, OUT, "tar", "tex_asphalt_02", 1024, (.060, .058, .056), .5, 1.25)
surface(find, OUT, "slate", "tex_roof_slates_03", 1024, (.075, .072, .078), .5, 1.2)
surface(find, OUT, "pave", "tex_concrete_pavement_02", 1024, (.23, .205, .175), .5, 1.15)
info = {"street": sheet(find, OUT, "street", 1024, [("car", "model_covered_car", "", 512), ("can", "model_metal_trash_can", "", 256), ("box", "model_cardboard_box_01", "", 256), ("bags", "model_trashbag", "", 256), ("ac", "model_exterior_aircon_unit", "", 256)])}
json.dump(info, open(f"{OUT}/street.json", "w"), indent=1); print(info)
