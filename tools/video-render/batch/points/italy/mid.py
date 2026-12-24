import re,html,collections
from early import S
NM={'INTERNAZIONALE FC':'INTERNAZIONALE','AMBROSIANA':'INTERNAZIONALE','JUVENTUS FC':'JUVENTUS','MILAN FC':'MILAN'}
def cl(c):
    c=re.sub(r'\s*\(.*?\)','',c).strip().upper();c=re.sub(r'\s+',' ',c)
    if c.startswith('INTERNAZIONALE') and 'NAPOLI' not in c and 'TORINO' not in c or 'AMBROSIANA' in c:return 'INTERNAZIONALE'
    for k in('JUVENTUS','MILAN','NAPOLI','LAZIO','BOLOGNA','TORINO','GENOA','PRO VERCELLI','GENOVA','LAZIO','FIORENTINA'):
        if re.fullmatch(k+r'( FC| AC| CFC| SS| SG| FBC| US| CALCIO| F\.C\.| BC| SP)*(?: ROMA)?',c) :return 'GENOA' if k=='GENOVA' else k
    if c in('ROMA','AS ROMA','ROMA AS'):return 'ROMA'
    return c
row=re.compile(r'^\s*\d*\s*\.?\s*([A-Z][A-Za-z\.\'\- ìàòèù0-9]*?)\s+(-?\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)')
M={}
for y in range(24,30):
    s=open(f'r/ital{y}.html',encoding='latin1').read();t=html.unescape(re.sub(r'<[^>]+>','',s));Y=f'19{y-1}/{y}'
    for ln in t.split('\n'):
        m=row.match(ln)
        if m:
            c=cl(m[1]);v=list(map(int,m.groups()[1:]));hw,hd,hl,aw,ad,al,w,d,l=v[2:11]
            if w+d+l!=v[1] or hw+aw!=w or hd+ad!=d:print('CHECK',Y,ln)
            x=S[Y][c];x[0]+=w;x[1]+=d;x[2]+=l;continue
        m=re.match(r'^\s*(?:\w+ \d+ \w+:?|\d+-\s?\d+:)?\s*([A-Z][A-Za-z\. ]+?)\s+-\s+([A-Z][A-Za-z\. ]+?)\s{2,}(\d+)-(\d+)',ln)
        if m:M.setdefault(Y,[]).append(ln.strip()[:100])
if __name__=='__main__':
    for y in M:print(y,*M[y],sep='\n   ')
    G={}
    for l in html.unescape(re.sub(r'<[^>]+>','',open('r/italalltime9829.html',encoding='latin1').read())).split('\n'):
        m=re.match(r'^\d+\s*\.\s+(.+?)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+\d+\s+\d+',l)
        if m:G[m[1]]=tuple(map(int,m.groups()[1:]))
    for n,g in [('JUVENTUS','Juventus'),('MILAN','Milan'),('INTERNAZIONALE','Inter (Ambrosiana)'),('ROMA','Roma'),('NAPOLI','Napoli'),('GENOA','Genoa'),('TORINO','Torino'),('BOLOGNA','Bologna'),('LAZIO','Lazio'),('PRO VERCELLI','Pro Vercelli'),('FIORENTINA','Fiorentina')]:
        t=[sum(S[y][n][k] for y in S if n in S[y]) for k in range(3)];print(n,'mine',t,'rsssf',G[g][2:],{y:S[y][n] for y in S if n in S[y] and y>'1923'})
