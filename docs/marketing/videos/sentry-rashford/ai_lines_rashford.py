import sys;sys.path.insert(0,'/opt/sep');import gen as G
from concurrent.futures import ThreadPoolExecutor as TP
R2=[("[nervous, young, breathless]","Like..."),("[awed, energised, voice rising]","I can do MORE!")]
G.V.clear();G.V.update({'R2_ellis':('7aMcdLeWslXSj6o3RLB6',R2),'R2_freddie':('YImgdHB2KYPPVa2Ew8pp',R2),'R2_yg':('j57KDF72L6gxbLk4sOo5',R2),'R2_dylan':('FzKTGcquKYRq1LOokj1v',R2),'R2_chris':('2EVscXwJhGYuLiX1PgKA',R2),'R2_liam':('TX3LPaxmHKxFdv7VOQHJ',R2)})
with TP(3) as e:
    for r in e.map(G.go,list(G.V)): print(*r)
