# download finished masters: result urls are read from this chat's transcript, order = IDX
import re,json,glob,subprocess,os,sys
from concurrent.futures import ThreadPoolExecutor as P
IDX="arsenal18 arsenal21 arsenal19 liverpool14 leicester21 westham23 liverpool22 chelsea19 barca18 villarreal22 atletico20 barca20 bayern16 dortmund16 leverkusen24 roma18 inter21 inter23 roma22 monaco17 psg20 lille21 lyon20 portugal16 england18 italy21 morocco22 juve20 brazil22 united11 chelsea12 leicester16 united99 arsenal04 liverpool05 barca11 barca15 atletico14 bayern13 inter10 juve15 juve17 milan07 porto04 germany14 spain10 bayern20 belgium18".split()
t=open(sorted(glob.glob('/root/.claude/projects/-home-user-Tierlist/*.jsonl'),key=os.path.getmtime)[-1]).read().replace('\\','')
J=json.load(open('master/jobs.json')) if os.path.exists('master/jobs.json') else {}
sub=dict((int(i),j) for i,j in re.findall(r'"index":(\d+),"job_id":"([0-9a-f-]{36})","status":"pending"',t))
for i,j in sub.items():
    m=re.search(r'https://[^"\s]*'+j+r'\.png',t)
    J[IDX[i]]={"job":j,"url":m and m.group(0)}
J["brazil14"]={"job":"0b472e1f-b42c-4f69-a308-49a2915240d2"};J["barca09"]={"job":"17831d62-3dc2-4f13-a863-720b9fd6a6eb"}
json.dump(J,open('master/jobs.json','w'),indent=1)
def g(k):
    u=J[k].get("url");f=f'master/{k}.png'
    if u and not os.path.exists(f): subprocess.run(['curl','-sf','--retry','3','-o',f,u])

with P(8) as p: list(p.map(g,J))
print(len(J),[k for k in J if not os.path.exists(f'master/{k}.png')])
