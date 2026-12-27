import json,glob,os,re,unicodedata,urllib.request
from concurrent.futures import ThreadPoolExecutor as T
n=lambda s:unicodedata.normalize('NFKD',(s or '').replace('ø','o').replace('Ø','o').replace('ı','i').replace('ć','c')).encode('ascii','ignore').decode().lower().replace('-',' ').replace("'",'').replace('.','')
P='''Bradley Barcola|Luis Díaz|Yan Diomande|Désiré Doué|Khvicha Kvaratskhelia|Raphinha|Vinícius Júnior|Ousmane Dembélé|Erling Haaland|Harry Kane|Kylian Mbappé|Arda Güler|Lamine Yamal|Michael Olise|Jude Bellingham|Bruno Fernandes|Nico Paz|Elliot Anderson|Fabián Ruiz|João Neves|Scott McTominay|Pedri|Declan Rice|Adrien Rabiot|Dominik Szoboszlai|Vitinha|Joshua Kimmich|Rodri|Marc Cucurella|Federico Dimarco|Nuno Mendes|Nico O'Reilly|Lewis Hall|Konrad Laimer|Marcos Llorente|Achraf Hakimi|Michael Kayode|Jurriën Timber|Gabriel Magalhães|Aymeric Laporte|Marquinhos|Willian Pacho|Pau Cubarsí|William Saliba|Dayot Upamecano|Virgil van Dijk|Luka Vušković|Unai Simón|Thibaut Courtois|David Raya|Gianluigi Donnarumma|Lionel Messi|Lautaro Martínez|Martin Ødegaard|Federico Valverde|Dani Olmo|Donyell Malen|Julián Álvarez|Rayan Cherki|Fermín López|Pedro Porro|Florian Wirtz|Riccardo Calafiori|Joan García|Moisés Caicedo'''.split('|')
U='../plscorers/lg/ul/';R={}
G=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'KitLookup/1.0'}),timeout=25)
L=[(c,y,json.load(open(f'{U}{c}_{y}.json'))) for c,y in((1,2027),(14,2027),(2019,2027),(17,2026),(1,2026),(14,2026),(2019,2026),(3,2024)) if os.path.exists(f'{U}{c}_{y}.json')]
print([(c,y,len(d)) for c,y,d in L])
AL={'Gabriel Magalhães':['gabriel','gabriel magalhaes'],'Raphinha':['raphinha'],'Vinícius Júnior':['vinicius junior','vini jr'],'Rodri':['rodri']}
out={}
for p in P:
    c=[(k,y,a) for k,y,d in L for a in d if n(a[1]) in (AL.get(p) or [n(p)])];out[p]=c
ids={str(a[2]) for v in out.values() for _,_,a in v if a[2]}
def one(p):
    for k,y,a in out[p]:
        f=f'f/{a[0]}_{k}_{y}.jpg'
        try:
            if not os.path.exists(f):open(f,'wb').write(G(f'https://img.uefa.com/imgml/TP/players/{k}/{y}/324x324/{a[0]}.jpg').read())
        except Exception as e:print(p,k,y,str(e)[:40])
with T(4) as t:list(t.map(one,P))
json.dump(out,open('cand.json','w'),ensure_ascii=False)
for p in P:print(p,[(k,y,a[0],a[2],a[4]) for k,y,a in out[p]][:5])
