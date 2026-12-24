import sys,re,json,collections;sys.path.insert(0,'.')
import io,contextlib
src=open('late.py').read().replace("t=t.split","t=t.split")
src=src.replace("open(f'r/ital{y}.html',encoding='latin1').read()","open(f'r/ital{y}.html',encoding='latin1').read().replace('Genova 1893','Genova').replace('GENOVA 1893','GENOVA')")
src=src.replace("('MILAN','MIL')","('MILANO','MIL'),('MILAN','MIL')").replace("if c==k or c.startswith(k+' '):","if c==k or c.startswith(k+' ') or (k in('INTERNAZ','AMBROSIANA') and c.startswith(k)):")
g={'__name__':'late'}
with contextlib.redirect_stdout(io.StringIO()):exec(src,g)
L=g['L'];G=g['G'];canon=g['canon']
g2={'__name__':'mid'}
m=open('mid.py').read()
with contextlib.redirect_stdout(io.StringIO()):exec(m,g2)
S=g2['S'];E=collections.defaultdict(dict)
NM=dict(JUV='JUVENTUS',MIL='MILAN',INT='INTERNAZIONALE',ROM='ROMA',NAP='NAPOLI')
for y in S:
    s=int(y[:4])-(1 if '/' not in y else 0)
    for k,n in NM.items():
        v=list(S[y].get(n,(0,0,0)))
        if y=='1920/21' and k=='INT':v=[v[0]-1,v[1]-2,v[2]-3]          # Internazionale Napoli's group, not Inter
        if y=='1925/26' and k=='JUV':v=[v[0]+3,v[1]+2,v[2]]            # the 1926 finals: Bologna 2-2 0-0 2-1, Alba 7-1 5-0
        if sum(v):E[s][k]=v
E[1928]['ROM']=[17,6,7];E[1928]['NAP']=[11,7,12]          # RSSSF 1928/29 table, rows spelled 'ROMA A.S.' and 'NAPOLI A.C.'
L[1958]['TOR']=(6,11,17,0)
print('1898-1929',{k:[sum(E[y].get(k,(0,0,0))[i] for y in E) for i in range(3)] for k in NM})
# rows the generic row reader missed are caught here: seasons with no entry
print('no entry',{k:[y for y in list(range(1898,1915))+list(range(1919,1929)) if k not in E.get(y,{})] for k in NM})
CL=json.load(open('/home/user/Tierlist/tools/video-render/tally/clubdata/seasons.json'))['I1']
P=collections.defaultdict(dict)
DED={('FIO',2005):30,('FIO',2006):15,('LAZ',2005):30,('LAZ',2006):3,('BOL',2010):3,('SAM',2012):1,('TOR',2012):1,('ATA',2011):6,('ATA',2012):2}
for y in E:
    for k,v in E[y].items():P[y][k]=3*v[0]+v[1]
for y in L:
    for k,v in L[y].items():P[y][k]=3*v[0]+v[1]
    for k in NM:
        if y>=1994:
            o=CL[k].get(str(y),{}).get('p');
            if o is not None and y<2026 and o!=P[y].get(k):print('official differs from results',k,y,'official',o,'results',P[y].get(k));P[y][k]=o
    for k in list(P[y]):
        if (k,y) in DED:P[y][k]-=DED[(k,y)]
NMG=[('Juventus','JUV'),('Inter','INT'),('Milan','MIL'),('Roma','ROM'),('Napoli','NAP'),('Fiorentina','FIO'),('Lazio','LAZ'),('Torino','TOR'),('Bologna','BOL'),('Sampdoria','SAM'),('Atalanta','ATA'),('Genoa','GEN'),('Udinese','UDI')]
for n,c in NMG:
    ys=[y for y in L if c in L[y] and y not in(1945,2026)];t=tuple(sum(L[y][c][k] for y in ys) for k in range(3))
    if t!=G[n][2:]:print('DIFF',n,len(ys),t,G[n])
early=dict(FIO=17,LAZ=117*3+28,TOR=204*3+64,BOL=167*3+64,GEN=250*3+73,ATA=15*3+10,UDI=16*3+19,SAM=0)
tot={c:sum(P[y].get(c,0) for y in P)+early.get(c,0) for _,c in NMG}
for c,v in sorted(tot.items(),key=lambda a:-a[1]):print(c,v,'to June 2026:',v-P[2026].get(c,0),'45/46',P[1945].get(c),'now',P[2026].get(c))
json.dump({str(y):{k:P[y][k] for k in NM if k in P[y]} for y in sorted(P)},open('ital_top_flight.json','w'))
print({y:P[y].get('INT') for y in sorted(P)})
