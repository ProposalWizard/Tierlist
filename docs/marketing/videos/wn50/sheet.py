import json,sys
from PIL import Image,ImageDraw
from teams import T
B="/home/user/Tierlist/.recordings/wn50"
S=sys.argv[2:]; rows=[]
for s in S:
    row=Image.new('RGB',(2050,300),(25,25,25)); ImageDraw.Draw(row).text((5,2),s,fill=(255,255,0))
    for k,r in enumerate(json.load(open(f"{B}/picks/{s}.json"))[:5]):
        im=Image.open(r['file']).convert('RGB'); im.thumbnail((405,262)); row.paste(im,(k*410,16)); ImageDraw.Draw(row).text((k*410+4,284),f"#{r['i']} q{r['q']} f{r['face']} {r['size'][0]}px {(r['title'] or '')[:42].encode('ascii','ignore').decode()}",fill=(255,255,255))
    rows.append(row)
o=Image.new('RGB',(2050,300*len(rows)))
for i,r in enumerate(rows): o.paste(r,(0,300*i))
o.save(sys.argv[1],quality=85)
