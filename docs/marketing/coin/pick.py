# finds drops short enough to talk over from start to end: 2 or 3 near misses, well spread. python3 pick.py a b -> filter_seeds2.json
import sys,json;from multiprocessing import Pool;import filter_sim as S
if __name__=='__main__':
    a,b=map(int,sys.argv[1:3])
    with Pool(4) as p: O=p.map(S.score,range(a,b),chunksize=8)
    G=[o for o in O if o[1] and 17<o[1]<29 and 2<=len(o[2])<=3 and o[2][0]>5 and o[1]-o[2][-1]>3 and all(y-x>3.5 for x,y in zip(o[2],o[2][1:]))];print(len(G),G[:40]);json.dump(G,open('/home/user/Tierlist/.recordings/coin/filter_seeds2.json','w'))
