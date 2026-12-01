# Satellite crops for v17b (Esri World Imagery tiles; credit "Imagery (c) Esri, Maxar, Earthstar Geographics").
# usage: python3 fetch_maps.py OUT_DIR   -> OUT_DIR/map-<place>-z<zoom>.jpg, 1600x1600, centred on the ground
import math,os,sys,time,io,urllib.request
from PIL import Image
OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True)
URL="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
PLACES={"campnou":(41.38088,2.12282),"anfield":(53.43082,-2.96084),"oldtrafford":(53.46313,-2.29133),
        "etihad":(53.48311,-2.20036),"allianz":(48.21885,11.62474),"wembley":(51.55601,-0.27964)}
JOBS=[("campnou",z) for z in (5,7,9,11,13,15,17)]+[("allianz",z) for z in (9,11,13,15,17)]+\
     [(p,16) for p in ("anfield","oldtrafford","etihad")]+[("wembley",5),("wembley",6)]
S=1600; cache={}
def tile(z,x,y):
    k=(z,x,y)
    if k not in cache:
        for a in range(4):
            try:
                b=urllib.request.urlopen(urllib.request.Request(URL.format(z=z,x=x,y=y),headers={"User-Agent":"Mozilla/5.0"}),timeout=30).read()
                cache[k]=Image.open(io.BytesIO(b)).convert("RGB"); break
            except Exception as e: time.sleep(2+a*3)
        else: cache[k]=Image.new("RGB",(256,256),(20,20,20))
    return cache[k]
for place,z in JOBS:
    fn=f"{OUT}/map-{place}-z{z}.jpg"
    if os.path.exists(fn): continue
    lat,lon=PLACES[place]; n=2**z
    px=(lon+180)/360*n*256; py=(1-math.log(math.tan(math.radians(lat))+1/math.cos(math.radians(lat)))/math.pi)/2*n*256
    x0,y0=px-S/2,py-S/2; img=Image.new("RGB",(S,S))
    for tx in range(int(x0//256),int((x0+S)//256)+1):
        for ty in range(int(y0//256),int((y0+S)//256)+1):
            img.paste(tile(z,tx%n,max(0,min(n-1,ty))),(int(tx*256-x0),int(ty*256-y0)))
    img.save(fn,quality=90); print(fn,flush=True)
