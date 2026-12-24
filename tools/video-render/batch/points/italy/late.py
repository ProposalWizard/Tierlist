import re,html,collections,csv,json
def canon(c):
    c=re.sub(r'\s*\(.*?\)|\*','',c).strip().upper();c=c.replace('.','').strip()
    c=re.sub(r'\s+',' ',c)
    for k,v in [('INTERNAPLES',None),('INTERNAZIONALE NAPOLI',None),('INTERNAZIONALE DI TORINO',None),('JUVENTUS AUDAX',None),('JUVENTUS ITALIA',None),('ALBA',None),('AUDACE',None),('PRO ROMA',None),('FORTITUDO',None),('VIRTUS',None),('US MILANESE',None),('AC MILANESE',None),('ANDREA DORIA',None),('SG DORIA',None),('FC TORINESE',None),('INTERNAZ','INT'),('INTER','INT'),('AMBROSIANA','INT'),('JUVENTUS','JUV'),('MILAN','MIL'),('AC MILAN','MIL'),('ROMA','ROM'),('AS ROMA','ROM'),('NAPOLI','NAP'),('FIORENTINA','FIO'),('LAZIO','LAZ'),('TORINO','TOR'),('BOLOGNA','BOL'),('SAMPDORIA','SAM'),('ATALANTA','ATA'),('GENOA','GEN'),('GENOVA','GEN'),('UDINESE','UDI'),('CAGLIARI','CAG'),('PRO VERCELLI','PVE')]:
        if c==k or c.startswith(k+' '):
            if k=='ROMA' and c not in('ROMA','ROMA AS'):return None
            return v
    return None
row=re.compile(r'^\s*(\d+)\s*\.\s*([A-Za-z][A-Za-z\.\'\- ìàòèùé0-9\(\)\*]*?)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*[-:]?\s*(\d+)\s+(-?\d+)')
def tab(y):
    t=html.unescape(re.sub(r'<[^>]+>','',open(f'r/ital{y}.html',encoding='latin1').read())).split('\n');out=[]
    for l in t:
        m=row.match(l)
        if m:
            v=list(map(int,m.groups()[2:]))
            out.append((m[2].strip(),*v))
    return out
L=collections.defaultdict(dict)   # year -> club -> (w,d,l,adj2)
if True:
    for y in list(range(30,44))+[46]+list(range(47,95)):
        T=tab(y);g=collections.Counter(r[1] for r in T)
        if y!=46:
            G=T[0][1];n=G//2+1;T=T[:n]
            e=[]
            if len({r[0] for r in T})!=n or any(r[1]!=G for r in T):e.append(('rows',n,[(r[0],r[1]) for r in T]))
            if sum(r[8] for r in T)!=sum(r[10] for r in T):e.append('W!=L')
            if sum(r[11] for r in T)!=sum(r[12] for r in T):e.append('gf!=ga')
            for r in T:
                if r[2]+r[5]!=r[8] or r[3]+r[6]!=r[9] or r[4]+r[7]!=r[10] or r[8]+r[9]+r[10]!=r[1]:e.append(('sum',r))
                if 2*r[8]+r[9]!=r[13]:e.append(('pts',r[0],2*r[8]+r[9],r[13]))
            if e:print(1900+y,e)
        for r in T:
            c=canon(r[0])
            if c:
                a=L[1899+y].get(c,(0,0,0,0));L[1899+y][c]=(a[0]+r[8],a[1]+r[9],a[2]+r[10],a[3]+(r[13]-2*r[8]-r[9] if y!=46 else 0))
N={'Juventus':'JUV','Inter':'INT','AC Milan':'MIL','Milan':'MIL','AS Roma':'ROM','Roma':'ROM','SSC Napoli':'NAP','Napoli':'NAP','ACF Fiorentina':'FIO','Fiorentina':'FIO','Lazio Roma':'LAZ','Lazio':'LAZ','Torino FC':'TOR','Torino':'TOR','Bologna FC':'BOL','Bologna':'BOL','Sampdoria':'SAM','Atalanta':'ATA','Genoa CFC':'GEN','Genoa':'GEN','Udinese Calcio':'UDI','Udinese':'UDI','Cagliari Calcio':'CAG','Cagliari':'CAG'}
def add(y,h,a,i,j):
    for t,p,q in((h,i,j),(a,j,i)):
        c=N.get(t)
        if c:
            x=list(L[y].get(c,(0,0,0,0)));x[0 if p>q else 1 if p==q else 2]+=1;L[y][c]=tuple(x)
seen=set()
for r in csv.DictReader(open('italy.csv',encoding='utf8',errors='replace')):
    y=int(r['Season']);k=(y,r['home'],r['visitor'])
    if y>=1994:
        if k in seen:print('dup',k,r['Date'],r['FT']);continue
        seen.add(k);add(y,r['home'],r['visitor'],int(r['hgoal']),int(r['vgoal']))
for s,y in(('2526',2025),('2627',2026)):
    rr=[r for r in csv.DictReader(open(f'fd/{s}.csv',encoding='utf-8-sig',errors='replace')) if r.get('FTHG')]
    print(y,len(rr),'matches, last',rr[-1]['Date'])
    for r in rr:add(y,r['HomeTeam'],r['AwayTeam'],int(r['FTHG']),int(r['FTAG']))
G={}
for l in html.unescape(re.sub(r'<[^>]+>','',open('r/italalltime.html',encoding='latin1').read())).split('\n'):
    m=re.match(r'^\d+\s*\.\s+(.+?)(?:\s+\(-(\d+)\))?\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+\d+',l)
    if m:G[m[1]]=(int(m[2] or 0),)+tuple(map(int,m.groups()[3:]))
if __name__=='__main__':
    for n,c in [('Juventus','JUV'),('Inter','INT'),('Milan','MIL'),('Roma','ROM'),('Napoli','NAP'),('Fiorentina','FIO'),('Lazio','LAZ'),('Torino','TOR'),('Bologna','BOL'),('Sampdoria','SAM'),('Atalanta','ATA'),('Genoa','GEN'),('Udinese','UDI'),('Cagliari','CAG')]:
        ys=[y for y in L if c in L[y] and y not in(1945,2026)];t=tuple(sum(L[y][c][k] for y in ys) for k in range(3))
        print(n,len(ys),sum(t),t,'RSSSF',G[n][1:],'OK' if t==G[n][2:] else 'DIFF '+str(tuple(a-b for a,b in zip(t,G[n][2:]))),'ded',G[n][0],{y:L[y][c][3] for y in ys if L[y][c][3]})
