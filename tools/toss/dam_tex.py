"""Dam: the rock of the valley and the cast concrete of the wall.   python dam_tex.py PACKS WORK"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from pics import finder, surface
PACKS, WORK = sys.argv[1], sys.argv[2]; OUT = f"{WORK}/tex"; os.makedirs(OUT, exist_ok=True); find = finder(PACKS)
surface(find, OUT, "rock", "tex_marble_cliff_03", 1024, (.19, .185, .18), .28, .95)
surface(find, OUT, "cast", "tex_concrete_layers_02", 1024, (.36, .355, .34), .55, 1.0)
