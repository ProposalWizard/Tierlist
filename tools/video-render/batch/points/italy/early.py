import re,json,html,collections
# every Italian championship match 1898-1929 per club and season: league tables + knock-out matches. Source RSSSF.
t=open('r/hist.txt').read()
S=collections.defaultdict(lambda:collections.defaultdict(lambda:[0,0,0]))   # season -> club -> w,d,l
row=re.compile(r'^\s*(?:\d+\s*\.)?\s*([A-Z][A-Za-z\.\'\-&/ ìàòèù0-9]+?)\s+p\.\s*(-?\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+')
mt=re.compile(r'^\s*(?:\d+-\s?\d+\s*:)?\s*(.+?)\s+-\s+(.+?)\s*\.{3,}\s*(\d+)\s*-\s*(\d+)(.*)$')
cur=None;bad=[]
for ln in t.split('\n'):
    m=re.match(r'^(1[89]\d\d(?:/\d\d)?)\s*$',ln)
    if m:cur=m[1];continue
    if cur is None or cur in('1915/16','1916/17','1917/18'):continue
    m=row.match(ln)
    if m:
        c=m[1].strip().upper();p,g,w,d,l=map(int,m.groups()[1:])
        if w+d+l!=g:bad.append((cur,ln))
        x=S[cur][c];x[0]+=w;x[1]+=d;x[2]+=l;continue
    m=mt.match(ln)
    if m:
        a,b=[re.sub(r'\s*\(.*?\)','',z).strip().upper() for z in(m[1],m[2])];i,j=int(m[3]),int(m[4])
        S[cur][a][0 if i>j else 1 if i==j else 2]+=1;S[cur][b][0 if j>i else 1 if i==j else 2]+=1
if __name__=='__main__':
    print('bad',bad);N=['JUVENTUS','MILAN','INTERNAZIONALE','TORINO','GENOA','PRO VERCELLI','BOLOGNA','LAZIO','F.C. TORINESE']
    T=collections.defaultdict(lambda:[0,0,0])
    for y in S:
        print(y,{n:S[y][n] for n in N if n in S[y]})
        for n in N:
            if n in S[y]:
                for k in range(3):T[n][k]+=S[y][n][k]
    print(dict(T));print(sorted({c for y in S for c in S[y]})[:200])
