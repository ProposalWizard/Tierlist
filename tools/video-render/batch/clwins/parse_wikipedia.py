import re,sys,json
from bs4 import BeautifulSoup
CL={'Real Madrid':'RM','Bayern':'BAY','Barcelona':'BAR','Manchester United':'MU','Liverpool':'LIV','Chelsea':'CHE','Arsenal':'ARS','Manchester City':'MCI','Tottenham':'TOT'}
def club(t):
    t=t.replace('\xa0',' ')
    if 'Barcelona' in t and 'SC' in t:return None
    for k,v in CL.items():
        if k in t:return v
SC=re.compile(r'(\d+)\s*[\u2013\u2212\-]\s*(\d+)')
def score(t):
    m=SC.search(t.replace('\xa0',' '));return (int(m.group(1)),int(m.group(2))) if m else None
def parse(y):
    s=BeautifulSoup(open(f'wp/{y}.html'),'lxml');W={v:0 for v in CL.values()};log=[]
    body=s.select_one('div.mw-parser-output')
    # tables
    for t in body.select('table'):
        rows=t.select('tr');
        if not rows:continue
        hd=[c.get_text(' ',strip=True) for c in rows[0].select('th,td')]
        hs=' '.join(hd)
        if 'Pld' in hd and 'W' in hd:
            iw=hd.index('W')
            for r in rows[1:]:
                cs=r.select('th,td')
                if len(cs)<=iw:continue
                # team name: first cell with a club match among first 3
                c=None
                for x in cs[:3]:
                    c=club(x.get_text(' ',strip=True))
                    if c:break
                if c:
                    try:w=int(cs[iw].get_text(strip=True))
                    except:continue
                    # column index offset: header may include Pos col; use len alignment
                    W[c]+=w;log.append(('grp',c,w))
        elif hd and hd[0].startswith('Team 1') and '1st leg' in hs:
            ip=len(hd)>5
            for r in rows[1:]:
                cs=[c.get_text(' ',strip=True) for c in r.select('td,th')]
                if len(cs)<5:continue
                a,b=club(cs[0]),club(cs[2])
                for k,(sc,order) in enumerate([(cs[3],0),(cs[4],1)]+([(cs[5],0)] if len(cs)>5 else [])):
                    p=score(sc)
                    if not p or 'w/o' in sc:continue
                    t1,t2=p
                    if t1>t2 and a:W[a]+=1;log.append(('leg',a,sc))
                    if t2>t1 and b:W[b]+=1;log.append(('leg',b,sc))
    # footballboxes: only the Final section(s)
    hdg=''
    for el in body.find_all(['h2','h3','h4','div']):
        if el.name in('h2','h3','h4'):hdg=el.get_text(' ',strip=True)
        elif el.name=='div' and 'footballbox' in (el.get('class') or []) :
            if hdg.startswith('Final') or hdg.startswith('Replay') or (y==2019 and (hdg.startswith('Quarter') or hdg.startswith('Semi'))):
                h=el.select_one('.fhome');a=el.select_one('.faway');sc=el.select_one('.fscore')
                if not(h and a and sc):continue
                p=score(sc.get_text())
                if not p:continue
                ch,ca=club(h.get_text(' ',strip=True)),club(a.get_text(' ',strip=True))
                if p[0]>p[1] and ch:W[ch]+=1;log.append(('fin',ch,sc.get_text()))
                if p[1]>p[0] and ca:W[ca]+=1;log.append(('fin',ca,sc.get_text()))
    return W,log
if __name__=='__main__':
    for y in map(int,sys.argv[1:]):
        W,l=parse(y);print(y,{k:v for k,v in W.items() if v},flush=True)
