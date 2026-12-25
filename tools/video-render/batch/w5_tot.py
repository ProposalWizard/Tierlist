"""Season totals per competition from FotMob public pages for every candidate. National-team year entries can't be split by season here, so they are checked separately."""
import json,sys;sys.path.insert(0,'/home/user/Tierlist/tools/video-render/batch')
from fotmob_pages import player,W
from w5_cands import n
c=json.load(open('/home/user/Tierlist/.recordings/plscorers/w5/cands.json'));l=json.load(open(W+'lists.json'));ids={n(a[2]):a[1] for y in l for a in l[y]};ids.update(json.load(open(W+'extra.json')))
want={};
for y in c:
    for a in c[y][:13]:want.setdefault(n(a[0]),a[0])
for y in('2026',):
    for a in sorted(l[y],key=lambda a:-a[3])[:30]:want.setdefault(n(a[2]),a[2])
for k in ids:
    if k in json.load(open(W+'extra.json')):want.setdefault(k,k)
part,of=int(sys.argv[1]),int(sys.argv[2])
for i,(k,v) in enumerate(sorted(want.items())):
    if i%of!=part:continue
    if k not in ids:print('NO ID',v);continue
    try:player(ids[k])
    except Exception as e:print(v,ids[k],str(e)[:80])
print('done',len(want))
