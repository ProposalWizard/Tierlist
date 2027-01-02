"""Pochettino's back three, 2 Jan. White recipe. Run in a folder with cut/poch.png (p893)."""
import os,sys;sys.argv=sys.argv[:1];exec(open(os.path.dirname(os.path.abspath(__file__))+"/thumb_white.py").read().split("if __name__")[0])
M.update({"t1":("poch",650,40,400,"WHO'S TO","BLAME?"),"t2":("poch",650,40,400,"TACTICAL","GENIUS?"),"t3":("poch",650,40,400,"SO WHY","3-4-3?")})
for g in("t1","t2","t3"):make(g)
