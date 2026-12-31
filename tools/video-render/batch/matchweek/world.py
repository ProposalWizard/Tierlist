"""Clubs outside the Premier League, for "big games around the world" weeks. Key = 'f' + FotMob team id. New club: add a line here.
name, stripe colour, FotMob league page, words Mikey may use, white edge needed on our dark blue"""
import json,os,re,subprocess
PAGE={'saudi':'536/fixtures/saudi-pro-league','laliga':'87/fixtures/laliga','scot':'64/fixtures/premiership','seriea':'55/fixtures/serie','ligue1':'53/fixtures/ligue-1','bundesliga':'54/fixtures/bundesliga'}
W={'f2529':('AL HILAL','#4d6dff','saudi',['hilal'],1),'f101918':('AL NASSR','#ffe11a','saudi',['nassr','al nasser','al nassr fc'],0),
'f8634':('BARCELONA','#d8336a','laliga',['barca','barça'],0),'f8558':('ESPANYOL','#4aa3e8','laliga',[],0),'f8633':('REAL MADRID','#ffffff','laliga',['madrid'],0),'f8305':('GETAFE','#3f7dff','laliga',[],0),
'f8548':('RANGERS','#3b6bff','scot',[],0),'f9925':('CELTIC','#22c06a','scot',[],0),'f8636':('INTER','#3a63ff','seriea',['inter milan'],0),'f7943':('SASSUOLO','#2fc46a','seriea',[],0),
'f8588':('LENS','#ffd21f','ligue1',['rc lens'],0),'f9847':('PSG','#ff4a5c','ligue1',['paris','paris saint-germain'],0)}
def games(lg,_c={}):      # every game of that league this season, from the public fixtures page: time, home id, away id, score or None
    if lg not in _c:
        f=f'/tmp/mwfeed/{lg}.html';os.makedirs('/tmp/mwfeed',exist_ok=True);subprocess.run(['curl','-fsSL','-m','60','-A','KitLookup/1.0','-o',f,'https://www.fotmob.com/leagues/'+PAGE[lg]],check=True)
        d=json.loads(re.search(r'__NEXT_DATA__"[^>]*>(.*?)</script>',open(f,encoding='utf8').read(),re.S)[1]);o=[]
        for m in d['props']['pageProps']['fixtures']['allMatches']:
            s=re.match(r'(\d+) - (\d+)$',m['status'].get('scoreStr') or '') if m['status'].get('finished') else None
            o.append((m['status']['utcTime'],'f'+str(m['home']['id']),'f'+str(m['away']['id']),(int(s[1]),int(s[2])) if s else None))
        _c[lg]=sorted(o)
    return _c[lg]
def badge(c,out):
    subprocess.run(['curl','-fsS','-m','60','-A','KitLookup/1.0','-o',out,f'https://images.fotmob.com/image_resources/logo/teamlogo/{c[1:]}.png'],check=True)
    if W[c][4]:
        from PIL import Image,ImageFilter
        m=Image.open(out).convert('RGBA').resize((180,180),Image.LANCZOS);o=Image.new('RGBA',(192,192));o.paste(m,(6,6));a=o.getchannel('A').filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(.7));e=Image.new('RGBA',o.size,'white');e.putalpha(a);Image.alpha_composite(e,o).save(out)
