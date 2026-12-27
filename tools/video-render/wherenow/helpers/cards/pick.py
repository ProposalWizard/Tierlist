"""choose the then / now photo of every player in every list -> yp/pick.json"""
import glob,json,os,sys;sys.path.insert(0,'yp')
from lists import L
from pics_n import sl
from teams import X
from clubs import NOW
PL={'Dominic Calvert-Lewin':177815,'Conor Gallagher':232787,'Tyrick Mitchell':244723,'Illan Meslier':437495,'Anthony Elanga':449434,'Liam Delap':463034,'João Pedro':475168,'Moisés Caicedo':486672}
FM={'Gabriel Martinelli','Jack Grealish','Savinho','Aaron Ramsdale','Elye Wahi','Liam Delap','Moise Kean','Amadou Haidara','João Pedro','Dominic Calvert-Lewin','Patrick Cutrone','Houssem Aouar','Giovanni Reyna','Anthony Martial','Jadon Sancho','Guglielmo Vicario','Pape Matar Sarr','David Alaba','Kingsley Coman','Robert Lewandowski','Sandro Tonali','Kieran Trippier','Fred','Paul Pogba','Clément Lenglet','Stefan de Vrij','Exequiel Palacios','Luuk de Jong','Renato Sanches','José Giménez','Raphaël Guerreiro','Pierre-Emerick Aubameyang','Kevin Danso','Mohamed Salah','Brennan Johnson','Randal Kolo Muani','Yves Bissouma'}
H={('plyp25','Cole Palmer'):'2025_2019',('plyp24','Cole Palmer'):'2025_2019',('pots19','Virgil van Dijk'):'2019_1',('bar20','Frenkie de Jong'):'2020_1',('bar22','Frenkie de Jong'):'2020_1',('pots23','Kieran Trippier'):'2021_1',('kopa19','Matthijs de Ligt'):'2019_1',('kopa24','Savinho'):'2023_1',('kopa18','Rodrygo'):'2020_1',('plyp22','Aaron Ramsdale'):'2023_14',('kopa22','Karim Adeyemi'):'2023_1'}
o={}
LL={k:v for k,v in L.items()};LL.update({k:(t,y,[(p,c) for p in P]) for k,(t,y,c,P) in X.items() if all(p in NOW for p in P)})
for a,(t,y,P) in LL.items():
    r=[]
    for p,c in P:
        s=sl(p);F={q[len('yp/pic/'+s)+1:-4]:q for q in glob.glob(f'yp/pic/{s}_20*.jpg')}
        if (a,p) in H:th=F[H[a,p]]
        elif p in PL and a[:4]=='plyp':th=f'yp/pl_{PL[p]}_1.png'
        else:
            K=sorted(F,key=lambda k:(k.split('_')[1] in('3','17'),abs(int(k[:4])-y-(.1 if int(k[:4])<y else 0)),k));K=[k for k in K if abs(int(k[:4])-y)<=1] or sorted(F,key=lambda k:abs(int(k[:4])-y));th=F[K[0]]
        N=[k for k in F if k[:4]=='2027' and k.split('_')[1] in('1','14','2019')];nw=f'yp/pic/{s}_now.png' if p in FM or (not N and os.path.exists(f'yp/pic/{s}_now.png')) else F[sorted(F)[-1]] if not N else F[sorted(N,key=lambda k:['1','14','2019'].index(k.split('_')[1]))[0]]
        r.append([p,c,th,nw])
    o[a]=r
json.dump(o,open('yp/pick.json','w'),indent=0,ensure_ascii=False);A=sorted({q for r in o.values() for x in r for q in x[2:]});open('yp/need.txt','w').write('\n'.join(A));ms=[(k,p) for k,(t,y,c,P) in X.items() for p in P if p not in NOW];print('no club yet',ms)
print(len(A),[x for r in o.values() for x in r if '_now' in x[2]])
