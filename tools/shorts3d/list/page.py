# page.py <out folder> : the keep-or-cut page (240 ideas) as plain html. Pictures and clips are copied in beside it by hand (img/, clips/).
import json,os,sys,html
H=os.path.dirname(os.path.abspath(__file__));O=sys.argv[1];os.makedirs(O,exist_ok=True)
GR=[('TRUE','T','True stories','A real moment, told like a film. We never say his name, so the comments do.','Zack D makes this kind of sport story. A corked bat did 82M, a cup that saved a life 82M, a fake marathon win 36M. He has only ever made one about football. It did 23M.'),
('WHY','W','Why and how','One thing you have seen on TV a hundred times, and never understood.','Other people’s football shorts: ball shapes 23M, sticky gloves 15M, covered mouths 10M, cut socks 2.9M.'),
('WHATIF','I','What if','One change to football, taken all the way, with the real numbers.','Zack D’s own: a sword that can’t break 114M, outrunning the night 86M.'),
('BLOCK','B','Block world','Roblox-style. Small towns with one strange rule, and famous moments in blocks.','“In this town…” stories did 1.9M and 8.6M.'),
('COULD','C','Could they?','One silly question, this week’s players, sixty seconds. Our United v Nobody video was one of these.','One TikTok account has made only these since November: 12 of them did between 96,000 and 592,000 views each.'),
('SILENT','S','No words','One joke that loops. Real sounds, no talking, so every country gets it.','No proof yet. This one is a test.')]
G={};k=None
for l in open(H+'/ideas.txt'):
    l=l.strip()
    if l.startswith('# ') and l[2:].isupper(): k=l[2:];G[k]=[];continue
    if l and l[0]!='#': G[k].append([a.strip() for a in l.split('|')])
D=[];n=0
for g,c,*_ in GR:
    for i,(a,b,m) in enumerate(G[g]): n+=1;D.append([f'{c}{i+1}',n,c,a,b,m[0],int(m.endswith('*'))])
MADE=json.load(open(H+'/made.json')) if os.path.exists(H+'/made.json') else []
e=html.escape
T=open(H+'/page.html').read().replace('/*DATA*/[]',json.dumps(D,ensure_ascii=False).replace('<','\\u003c')).replace('/*GROUPS*/[]',json.dumps([[c,t,w,p,len(G[g])] for g,c,t,w,p in GR],ensure_ascii=False).replace('<','\\u003c')).replace('/*MADE*/[]',json.dumps(MADE,ensure_ascii=False).replace('<','\\u003c'))
open(O+'/index.html','w').write(T);print(n,'ideas',len(T)//1000,'KB')
