# names Harry tapped on the page (db_list as_file) -> harry.json ; prints teams that are fully named
import json,glob,os,re
B='/home/user/Tierlist/.recordings/wn50/'
F=max(glob.glob('/root/.claude/projects/-home-user-Tierlist/*/tool-results/mcp-claude-artifacts-blob-*.txt'),key=os.path.getmtime);H={}
for l in open(F):
    m=re.search(r'\{.*\}',l)
    try: d=json.loads(m.group(0))
    except Exception: continue
    if 'data' in d and 'names' in d['data']: H[d['id']]=d['data']['names']
json.dump(H,open(B+'harry.json','w'),ensure_ascii=False,indent=1)
import plan
F=json.load(open(B+'master/faces.json'));full=[k for k in H if len(plan.men(k))==11];print('full',full,'part',[k for k in H if k not in full])
