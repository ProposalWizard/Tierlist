"""The recipe that worked on 31 Dec (Rashford WRONG POSITION?, 48 views to 5.6K in 6 hours; Pochettino 'What happens at half-time?', 6.2K): white, ONE huge face on the left, one black line, one question in a red box.
python3 thumb_white.py   (run in a folder with cut/<name>.png; writes <game>.jpg). M: cut-out, head centre x, hair top, chin (photo pixels), line 1, line 2."""
import os,sys;s=open(os.path.dirname(os.path.abspath(__file__))+"/thumb_mk.py").read();exec(s.split("for n in(")[0]);INK=(16,16,18)
M={"lee":("p74",664,42,276,"HE COST","£0?"),"bri":("united7",687,32,437,"IT'S A","TRAP?"),"ars":("ars64",729,32,405,"ONLY","5TH?"),"bar":("barca14",674,10,233,"BETTER THAN","NEYMAR?"),
"che":("p162",428,32,188,"WORSE","AT HOME?"),"cit":("city53b",432,80,707,"ALWAYS","LATE?"),"mai":("united0",551,26,246,"NOT GOOD","ENOUGH?")}
def make(g):
    n,cx,top,chin,a,b=M[g];im=bg((255,255,255),(214,216,222),420,330);k=515/(chin-top);man(im,n,k,int(365-cx*k),int(42-top*k))
    f=lambda t,w,m:min(m,int(200*w/ImageDraw.Draw(im).textlength(t,font=ImageFont.truetype(F,200))))
    sa,sb=f(a,480,215),f(b,430,250);tx(im,a,965,215,sa,INK);tx(im,b,965,215+sa*.45+sb*.72,sb,WH,RED);im.save(f"{g}.jpg",quality=93);return im
if __name__=="__main__":
    for g in sys.argv[1:] or M:make(g)
