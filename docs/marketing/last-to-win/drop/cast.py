# who leads when: python3 cast.py <seed>  -> the spells in front, so the clubs with the best songs can be cast there
import course as C,pickle,sys,os
from collections import Counter
WK=os.path.dirname(os.path.abspath(__file__))+'/../../../../.recordings/last-to-win/drop'
def spells(r,mn=.42):
    F=r['F'];N=int(r['first']*60);l=[max(range(20),key=lambda q:F[n][0][q][1]) for n in range(N)];s=[];c=l[45];k0=45
    for k in range(46,N+1):
        if k==N or l[k]!=c:
            s.append([k0/60,k/60,c]);
            if k<N: c=l[k];k0=k
    o=[]      # a flicker shorter than mn stays with whoever had it
    for a,b,c in s:
        if o and (b-a<mn or o[-1][2]==c): o[-1][1]=b
        else: o.append([a,b,c])
    m=[]
    for a,b,c in o:
        if m and m[-1][2]==c: m[-1][1]=b
        else: m.append([a,b,c])
    return m
if __name__=='__main__':
    sd=int(sys.argv[1]);p=f'{WK}/run_{sd}.pkl'
    if not os.path.exists(p): pickle.dump(C.run(sd),open(p,'wb'))
    r=pickle.load(open(p,'rb'));S=spells(r);t=Counter()
    for a,b,c in S: t[c]+=b-a
    print('spells',len(S),[(round(a,1),round(b-a,1),c) for a,b,c in S]);print('totals',[(c,round(v,1)) for c,v in t.most_common()]);print('order',r['order'],'var',r['var'],'first',r['first'])
