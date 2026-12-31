"""Rooftops, step 1: the photographs it does not share.   python rooftops_tex.py PACKS WORK"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from pics import finder, surface
PACKS, WORK = sys.argv[1], sys.argv[2]; OUT = f"{WORK}/tex"; os.makedirs(OUT, exist_ok=True)
surface(finder(PACKS), OUT, "roof", "tex_bitumen", 1024, (.085, .080, .082), .5, 1.35)
