"""Board thumbnails packed 16 to a picture (an artifact holds at most 512 files). Mikey, 25 Dec 2026.
python3 thumb_sheets.py   adds a new sheet for any card thumbnail not packed yet; old sheets never change. Map: thumbs.json {name:[sheet,place]}.
A thumbnail that changed: delete its line in thumbs.json and run again. img/ stays here as the source; only sheets/ goes to the board."""
import json,os
from PIL import Image
I=json.load(open('ideas.json'));M=json.load(open('thumbs.json')) if os.path.exists('thumbs.json') else {}
N=[d['thumb'] for k in('made','done','uploaded') for d in I[k] if d.get('thumb') and d['thumb'] not in M];k=max([v[0] for v in M.values()],default=-1)+1;os.makedirs('sheets',exist_ok=True)
for a in range(0,len(N),16):
    g=N[a:a+16];im=Image.new('RGB',(1620,720*-(-len(g)//4)))
    for i,p in enumerate(g):im.paste(Image.open(p).convert('RGB').resize((405,720),Image.LANCZOS),(i%4*405,i//4*720));M[p]=[k,i]
    im.save(f'sheets/t{k}.jpg',quality=78,optimize=True);print(k,len(g),os.path.getsize(f'sheets/t{k}.jpg'));k+=1
json.dump(M,open('thumbs.json','w'),indent=0)
