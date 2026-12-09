# Fetch each winner's English Wikipedia article, list its pictures with captions -> arts.json
import re,json,time,subprocess,sys,urllib.parse,html
from winners import W
OUT='/tmp/claude-0/s/538042242448/scratchpad/cl/'
UA="ResearchBot/1.0 (https://example.org; research@example.org) python-requests/2.31"
names=[]
for w in W:
    if w[1] not in names: names.append(w[1])
res=json.load(open(OUT+'arts.json')) if __import__('os').path.exists(OUT+'arts.json') else {}
# wikipedia titles
T={"Miloš Milutinović":"Miloš_Milutinović","Dennis Viollet":"Dennis_Viollet","Alfredo Di Stéfano":"Alfredo_Di_Stéfano","Just Fontaine":"Just_Fontaine","Ferenc Puskás":"Ferenc_Puskás","José Águas":"José_Águas","Heinz Strehl":"Heinz_Strehl","José Altafini":"José_Altafini","Vladica Kovačević":"Vladica_Kovačević","José Torres":"José_Torres_(footballer,_born_1938)","Flórián Albert":"Flórián_Albert","Paul Van Himst":"Paul_Van_Himst","Eusébio":"Eusébio","Denis Law":"Denis_Law","Mick Jones":"Mick_Jones_(footballer,_born_1945)","Antonis Antoniadis":"Antonis_Antoniadis","Antal Dunai":"Antal_Dunai","Gerd Müller":"Gerd_Müller","Eduard Markarov":"Eduard_Markarov","Jupp Heynckes":"Jupp_Heynckes","Allan Simonsen":"Allan_Simonsen","Claudio Sulser":"Claudio_Sulser","Søren Lerby":"Søren_Lerby","Karl-Heinz Rummenigge":"Karl-Heinz_Rummenigge","Dieter Hoeneß":"Dieter_Hoeneß","Paolo Rossi":"Paolo_Rossi","Viktor Sokol":"Viktor_Sokol","Torbjörn Nilsson":"Torbjörn_Nilsson","Borislav Cvetković":"Borislav_Cvetković","Rabah Madjer":"Rabah_Madjer","Marco van Basten":"Marco_van_Basten","Romário":"Romário","Peter Pacult":"Peter_Pacult","Jean-Pierre Papin":"Jean-Pierre_Papin","Wynton Rufer":"Wynton_Rufer","George Weah":"George_Weah","Jari Litmanen":"Jari_Litmanen","Milinko Pantić":"Milinko_Pantić","Alessandro Del Piero":"Alessandro_Del_Piero","Andriy Shevchenko":"Andriy_Shevchenko","Mário Jardel":"Mário_Jardel","Raúl":"Raúl_(footballer)","Ruud van Nistelrooy":"Ruud_van_Nistelrooy","Fernando Morientes":"Fernando_Morientes","Kaká":"Kaká","Cristiano Ronaldo":"Cristiano_Ronaldo","Lionel Messi":"Lionel_Messi","Neymar":"Neymar","Robert Lewandowski":"Robert_Lewandowski","Erling Haaland":"Erling_Haaland","Karim Benzema":"Karim_Benzema","Kylian Mbappé":"Kylian_Mbappé","Raphinha":"Raphinha"}
for n in names:
    if n in res and res[n]: continue
    url="https://en.wikipedia.org/wiki/"+urllib.parse.quote(T[n])
    for t in range(4):
        r=subprocess.run(["curl","-sL","-m","60","-A",UA,url,"-w","\n%{http_code}"],capture_output=True)
        body=r.stdout.decode('utf8','ignore'); code=body.rsplit("\n",1)[1]; body=body.rsplit("\n",1)[0]
        if code=="200": break
        if code=="404":
            url="https://en.wikipedia.org/wiki/Special:Search?go=Go&search="+urllib.parse.quote(n+" footballer"); continue
        time.sleep(8*(t+1))
    figs=[]
    for m in re.finditer(r'<figure[^>]*>(.*?)</figure>',body,re.S):
        f=m.group(1)
        im=re.search(r'<img[^>]+src="([^"]+)"',f)
        if not im: continue
        cap=re.search(r'<figcaption[^>]*>(.*?)</figcaption>',f,re.S)
        c=html.unescape(re.sub(r'<[^>]+>','',cap.group(1))).strip() if cap else ''
        figs.append((im.group(1),c))
    # infobox image
    for m in re.finditer(r'<td[^>]*class="infobox-image"[^>]*>(.*?)</td>',body,re.S):
        im=re.search(r'<img[^>]+src="([^"]+)"',m.group(1))
        if im:
            cap=re.search(r'<div class="infobox-caption"[^>]*>(.*?)</div>',body[m.start():m.start()+3000],re.S)
            figs.insert(0,(im.group(1),html.unescape(re.sub(r'<[^>]+>','',cap.group(1))).strip() if cap else 'INFOBOX'))
    res[n]=figs
    json.dump(res,open(OUT+'arts.json','w'),ensure_ascii=False)
    print(n,code,len(figs),flush=True)
    time.sleep(3)
