# Thumbnail per video: big title, trophy, top-5 badges blurred (numbers too), years. python3 thumbs.py id [id...]
import json,sys,os,subprocess,textwrap
H=os.path.dirname(os.path.abspath(__file__));V=os.path.abspath(os.path.join(H,'..','..','..','docs','marketing','videos'))
def lines(title):
    ws=title.replace(':','').split();out=[];cur=''
    for w in ws:
        if len(cur)+len(w)+1>13 and cur:out.append(cur);cur=w
        else:cur=(cur+' '+w).strip()
    out.append(cur);return out[:4]
def page(tl,sub,img,badges,imgw=520):
    n=len(tl);fs=150 if n<=2 else 128 if n==3 else 108
    big=max(range(n),key=lambda i:len(tl[i])) if n>1 else 0
    hl=1 if n>=2 else 0
    T=''.join(f'<div style="color:{"#ffd65a" if i==hl else "#fff"}">{x}</div>' for i,x in enumerate(tl))
    bd=''.join(f'<div style="position:relative;width:150px;height:150px;border-radius:34px;background:{c};box-shadow:0 12px 30px rgba(0,0,0,.45);border:4px solid #fff;filter:blur(30px);display:flex;align-items:center;justify-content:center"><img src="file://{b}" style="width:104px;height:104px;object-fit:contain"><div style="position:absolute;right:-16px;bottom:-16px;width:62px;height:62px;border-radius:50%;background:#ffd65a;color:#1d1250;font-weight:900;font-size:36px;display:flex;align-items:center;justify-content:center;border:4px solid #1d1250">{k}</div></div>' for b,c,k in badges)
    top=110+n*fs*0.97+40
    return f'''<html><head><meta charset="utf-8"></head><body style="margin:0"><div style="position:relative;width:1080px;height:1920px;overflow:hidden;font-family:'Montserrat','Inter',Arial,sans-serif;color:#fff;background:radial-gradient(ellipse at 50% 45%,#5b3fd0 0%,#3a25a0 45%,#1d1250 100%)">
<div style="position:absolute;inset:0;background:repeating-linear-gradient(115deg,rgba(255,255,255,.04) 0 40px,transparent 40px 120px)"></div>
<div style="position:absolute;top:100px;width:100%;text-align:center;font-weight:900;font-size:{fs}px;line-height:{fs*0.97:.0f}px;letter-spacing:-2px;text-shadow:0 8px 30px rgba(0,0,0,.45)">{T}</div>
<div style="position:absolute;top:{top:.0f}px;bottom:620px;left:0;right:0;display:flex;align-items:center;justify-content:center"><div style="position:absolute;width:700px;height:700px;border-radius:50%;background:radial-gradient(circle,rgba(255,214,90,.45),transparent 65%)"></div><img src="file://{img}" style="position:relative;max-width:{imgw}px;height:92%;object-fit:contain;filter:drop-shadow(0 20px 30px rgba(0,0,0,.55))"></div>
<div style="position:absolute;top:1330px;width:100%;display:flex;justify-content:center;gap:26px;padding:0 50px;box-sizing:border-box">{bd}</div>
<div style="position:absolute;top:1590px;width:100%;text-align:center;font-weight:900;font-size:64px;line-height:70px;text-shadow:0 4px 20px rgba(0,0,0,.5)">{sub}</div>
<div style="position:absolute;bottom:60px;width:100%;text-align:center;font-weight:900;font-style:italic;font-size:44px;letter-spacing:7px;opacity:.9">KNOWITBALL</div></div></body></html>'''
def shoot(html,out):
    p=f'{H}/out/_t.html';open(p,'w').write(html)
    js=f'const {{chromium}}=require("/opt/node-tools/node_modules/playwright");(async()=>{{const b=await chromium.launch({{args:["--allow-file-access-from-files"]}});const p=await b.newPage({{viewport:{{width:1080,height:1920}}}});await p.goto("file://{p}");await p.waitForTimeout(700);await p.screenshot({{path:"{out}"}});await b.close()}})()'
    subprocess.run(['node','-e',js],check=True)
def winners(i):
    D=json.load(open(f'{H}/out/{i}.json'));tot={}
    for s in D['seasons']:tot[s['w']]=tot.get(s['w'],0)+1
    top=sorted(tot,key=lambda k:-tot[k])[:5];b=[(D['clubs'][k]['badge'],D['clubs'][k]['color'],tot[k]) for k in top]
    y0=D['seasons'][0]['y'];y1=D['seasons'][-1]['y']
    a=y0.split('/')[0];z=y1.split('/')[0];z=str(int(z)+1) if '/' in y1 else z
    word='EVERY SEASON' if '/' in y0 else 'EVERY WINNER'
    shoot(page(lines(D['title']),f'{word}<br><span style="color:#5cf0c4">{a} – {z}</span>',D['trophy'],b),f'{V}/b-{i}-thumbnail.png')
def players(i,title,sub,img):
    D=json.load(open(f'{H}/out/{i}.json'));tot={c['code']:0 for c in D['clubs']}
    for s in D['steps']:
        for k,v in s['counts'].items():tot[k]+=v
    b=[(c['badge'],c['color'],tot[c['code']]) for c in sorted(D['clubs'],key=lambda c:-tot[c['code']])]
    shoot(page(title,sub,img,b),f'{V}/b-{i}-thumbnail.png')
def five_thumb(key='five'):
    A=V+'/c24-five-assets';P=[('ron','50% 22%','#e0302a'),('mes','50% 25%','#4aa3e8'),('ney','50% 25%','#2fb35a'),('ben','50% 22%','#3b5bdb'),('ini','50% 25%','#e8a317')]
    off=[0,70,0,70,0]
    cards=''.join(f'<div style="position:absolute;left:{28+i*204}px;top:{560+off[i]}px;width:190px;height:700px;border-radius:30px;overflow:hidden;border:5px solid #fff;box-shadow:0 14px 36px rgba(0,0,0,.5);background:{c}"><img src="file://{A}/thumb/{k}.jpg" style="width:100%;height:100%;object-fit:cover;object-position:{pos}"></div>' for i,(k,pos,c) in enumerate(P))
    from PIL import Image
    import os
    tr=''
    # World Cup in the exact middle, the other two equally spaced either side; each trimmed to its visible pixels
    for t,h,cx in (('laliga',230,200),('worldcup',300,540),('cl',300,880)):
        im=Image.open(f'{A}/trophies/{t}.png').convert('RGBA');im=im.crop(im.getchannel('A').getbbox())
        tp=f'/tmp/thumb_{t}_trim.png';im.save(tp);w=h*im.width/im.height
        tr+=f'<img src="file://{tp}" style="position:absolute;left:{cx-w/2:.0f}px;top:{1620-h}px;height:{h}px;filter:drop-shadow(0 10px 18px rgba(0,0,0,.5))">'
    html=f'''<html><head><meta charset="utf-8"></head><body style="margin:0"><div style="position:relative;width:1080px;height:1920px;overflow:hidden;font-family:'Montserrat','Inter',Arial,sans-serif;color:#fff;background:radial-gradient(ellipse at 50% 45%,#5b3fd0 0%,#3a25a0 45%,#1d1250 100%)">
<div style="position:absolute;inset:0;background:repeating-linear-gradient(115deg,rgba(255,255,255,.04) 0 40px,transparent 40px 120px)"></div>
<div style="position:absolute;top:110px;width:100%;text-align:center;font-weight:900;font-size:150px;line-height:146px;letter-spacing:-2px;text-shadow:0 8px 30px rgba(0,0,0,.45)"><div>MOST</div><div style="color:#ffd65a">TROPHIES</div></div>
{cards}
{tr}
<div style="position:absolute;top:1680px;width:100%;text-align:center;font-weight:900;font-size:62px;line-height:68px;text-shadow:0 4px 20px rgba(0,0,0,.5)">5 LEGENDS<br><span style="color:#5cf0c4">SEASON BY SEASON</span></div>
<div style="position:absolute;bottom:40px;width:100%;text-align:center;font-weight:900;font-style:italic;font-size:40px;letter-spacing:7px;opacity:.9">KNOWITBALL</div></div></body></html>'''
    shoot(html,f'{V}/b-{key}-thumbnail.png')
def clscorer_thumb():
    F=os.path.join(H,'clscorer','final');ks=[17,54,57,67,64,68]
    cards=''.join(f'<div style="position:absolute;left:{40+(i%3)*340}px;top:{520+(i//3)*350}px;width:320px;height:320px;border-radius:34px;overflow:hidden;border:6px solid #fff;box-shadow:0 14px 36px rgba(0,0,0,.5)"><img src="file://{F}/{k:02d}.jpg" style="width:100%;height:100%;object-fit:cover"></div>' for i,k in enumerate(ks))
    boot=V+'/c23-pl-golden-boot-assets/trophies/boot.png'
    html=f'''<html><head><meta charset="utf-8"></head><body style="margin:0"><div style="position:relative;width:1080px;height:1920px;overflow:hidden;font-family:'Montserrat','Inter',Arial,sans-serif;color:#fff;background:url(file://{H}/ucl/bg.png) center/cover">
<div style="position:absolute;top:90px;width:100%;text-align:center;font-weight:900;font-size:112px;line-height:112px;letter-spacing:-2px;text-shadow:0 8px 30px rgba(0,0,0,.45)"><div>CHAMPIONS</div><div>LEAGUE</div><div style="color:#ffd65a;font-size:150px;line-height:150px">TOP SCORER</div></div>
{cards}
<img src="file://{boot}" style="position:absolute;left:390px;top:1250px;height:360px;filter:drop-shadow(0 10px 18px rgba(0,0,0,.5))">
<div style="position:absolute;top:1650px;width:100%;text-align:center;font-weight:900;font-size:62px;line-height:68px;text-shadow:0 4px 20px rgba(0,0,0,.5)">EVERY SEASON<br><span style="color:#5cf0c4">1955 – 2026</span></div>
<img src="file://{H}/ucl/brand.png" style="position:absolute;bottom:30px;left:50%;transform:translateX(-50%);height:104px"></div></body></html>'''
    shoot(html,f'{V}/b-clscorer-thumbnail.png')
def dortmund_thumb():
    D=os.path.join(H,'dortmund')
    html=f'''<html><head><meta charset="utf-8"></head><body style="margin:0"><div style="position:relative;width:1080px;height:1920px;overflow:hidden;font-family:'Montserrat','Inter',Arial,sans-serif;color:#fff;background:linear-gradient(#2a2200,#0e0c00 55%,#000)">
<div style="position:absolute;inset:0;background:repeating-linear-gradient(115deg,rgba(255,224,0,.05) 0 40px,transparent 40px 120px)"></div>
<div style="position:absolute;top:110px;width:100%;text-align:center;font-weight:900;font-size:150px;line-height:150px;letter-spacing:-2px;text-shadow:0 8px 30px rgba(0,0,0,.6)"><div>DORTMUND</div><div style="color:#ffe83a">EVERY</div><div style="color:#ffe83a">FINISH</div></div>
<img src="file://{D}/crest.png" style="position:absolute;left:190px;top:690px;width:700px;filter:drop-shadow(0 20px 40px rgba(0,0,0,.6))">
<div style="position:absolute;top:1500px;width:100%;text-align:center;font-weight:900;font-size:70px;line-height:78px;text-shadow:0 4px 20px rgba(0,0,0,.5)">BUNDESLIGA<br><span style="color:#ffe83a">2001 – 2026</span></div>
<div style="position:absolute;bottom:60px;left:50%;transform:translateX(-50%);background:#fff;color:#161200;font-weight:900;font-size:44px;letter-spacing:6px;padding:16px 50px;border-radius:50px">KNOWITBALL</div></div></body></html>'''
    shoot(html,f'{V}/b-dortmund-thumbnail.png')
def eriksen_thumb():
    D=os.path.join(H,'eriksen');cr=''.join(f'<img src="file://{D}/{n}.png" style="height:130px;width:130px;object-fit:contain;background:#fff;border-radius:30px;padding:12px;margin:0 8px">' for n in ('ajax','tottenham','inter','brentford','manunited','wolfsburg'))
    html=f'''<html><head><meta charset="utf-8"></head><body style="margin:0"><div style="position:relative;width:1080px;height:1920px;overflow:hidden;font-family:'Montserrat','Inter',Arial,sans-serif;color:#fff;background:radial-gradient(ellipse at 50% 35%,#1d4a2c 0%,#0e2417 55%,#050c08 100%)">
<div style="position:absolute;top:110px;width:100%;text-align:center;font-weight:900;font-size:170px;line-height:165px;letter-spacing:-2px;text-shadow:0 8px 30px rgba(0,0,0,.6)"><div>ERIKSEN</div><div style="color:#ffd65a;font-size:120px;line-height:130px">RETIRES</div></div>
<div style="position:absolute;top:620px;width:100%;display:flex;justify-content:center;gap:30px"><div style="width:440px;height:440px;border-radius:50px;background:#ffd23a;color:#1a1400;text-align:center;box-shadow:0 14px 36px rgba(0,0,0,.5)"><div style="font-size:60px;margin-top:40px">GOALS</div><div style="font-size:250px;line-height:260px">121</div></div><div style="width:440px;height:440px;border-radius:50px;background:#fff;color:#0b1a6b;text-align:center;box-shadow:0 14px 36px rgba(0,0,0,.5)"><div style="font-size:60px;margin-top:40px">ASSISTS</div><div style="font-size:250px;line-height:260px">157</div></div></div>
<div style="position:absolute;top:1160px;width:100%;display:flex;justify-content:center">{cr}</div>
<div style="position:absolute;top:1400px;width:100%;text-align:center;font-weight:900;font-size:66px;line-height:74px;text-shadow:0 4px 20px rgba(0,0,0,.5)">EVERY SEASON<br><span style="color:#ffd65a">2009 – 2026</span></div>
<img src="file://{H}/ucl/brand.png" style="position:absolute;bottom:30px;left:50%;transform:translateX(-50%);height:104px"></div></body></html>'''
    shoot(html,f'{V}/b-eriksen-thumbnail.png')
def top5_thumb():
    P=os.path.join(H,'top5','photos');O=os.path.join(H,'top5','override')
    L=[('2010–11_lionel-messi','MESSI'),('2013–14_cristiano-ronaldo','RONALDO'),('2020–21_erling-haaland','HAALAND'),('2021–22_karim-benzema','BENZEMA'),('2019–20_robert-lewandowski','LEWANDOWSKI'),('2025–26_kylian-mbappe','MBAPPÉ')]
    cards=''.join(f'<div style="position:absolute;left:{40+(i%3)*340}px;top:{560+(i//3)*370}px;width:320px;height:320px;border-radius:34px;overflow:hidden;border:6px solid #fff;box-shadow:0 14px 36px rgba(0,0,0,.5)"><img src="file://{P}/{f}.jpg" style="width:100%;height:100%;object-fit:cover"><div style="position:absolute;bottom:0;left:0;right:0;background:rgba(10,26,110,.85);text-align:center;font-weight:900;font-size:40px;padding:8px 0">{n}</div></div>' for i,(f,n) in enumerate(L))
    html=f'''<html><head><meta charset="utf-8"></head><body style="margin:0"><div style="position:relative;width:1080px;height:1920px;overflow:hidden;font-family:'Montserrat','Inter',Arial,sans-serif;color:#fff;background:url(file://{H}/ucl/bg.png) center/cover">
<div style="position:absolute;top:90px;width:100%;text-align:center;font-weight:900;font-size:112px;line-height:112px;letter-spacing:-2px;text-shadow:0 8px 30px rgba(0,0,0,.45)"><div>CHAMPIONS</div><div>LEAGUE</div><div style="color:#ffd65a;font-size:150px;line-height:150px">TOP 5</div><div style="color:#ffd65a;font-size:80px;line-height:90px">SCORERS</div></div>
{cards}
<div style="position:absolute;top:1330px;width:100%;text-align:center;font-weight:900;font-size:70px;line-height:78px;text-shadow:0 4px 20px rgba(0,0,0,.5)">EVERY SEASON<br><span style="color:#5cf0c4">1997 – NOW</span></div>
<img src="file://{H}/ucl/brand.png" style="position:absolute;bottom:30px;left:50%;transform:translateX(-50%);height:104px"></div></body></html>'''
    shoot(html,f'{V}/b-cltop5-thumbnail.png')
def transfers_thumb():
    O=H+'/transfers/out';ps=[('haaland',-30,640,620),('vinicius',330,560,600),('olise',-10,1090,560),('endrick',380,1010,620)]
    im=''.join(f'<img src="file://{O}/{k}_B.png" style="position:absolute;left:{x}px;top:{y}px;height:{h}px;-webkit-mask-image:linear-gradient(to bottom,#000 62%,transparent 98%)">' for k,x,y,h in ps)
    html=f'''<html><head><meta charset="utf-8"></head><body style="margin:0"><div style="position:relative;width:1080px;height:1920px;overflow:hidden;font-family:'Montserrat','Inter',Arial,sans-serif;color:#fff;background:radial-gradient(circle at 50% 45%,#6b1fd1 0,#2a0f6b 55%,#12063a 100%)">
<div style="position:absolute;inset:0;background:repeating-linear-gradient(115deg,rgba(255,255,255,.05) 0 40px,transparent 40px 120px)"></div>
<div style="position:absolute;top:130px;width:100%;text-align:center;font-weight:900;font-size:128px;line-height:136px;letter-spacing:-2px;text-shadow:0 8px 30px rgba(0,0,0,.45)"><div>TRANSFER</div><div style="color:#ffd65a">PROBABILITY</div></div>
{im}
<div style="position:absolute;left:310px;top:1330px;width:460px;height:460px;border-radius:50%;background:rgba(18,6,58,.92);border:26px solid #ffd65a;box-sizing:border-box;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:170px;box-shadow:0 0 0 26px rgba(0,0,0,0)">27%</div>
<div style="position:absolute;top:1810px;width:100%;text-align:center;font-weight:900;font-size:34px;letter-spacing:5px;color:#ffd65a">KNOWITBALL · ILLUSTRATIVE ODDS</div></div></body></html>'''
    shoot(html,f'{V}/b-transfers-thumbnail.png')
def pts_thumb(key):
    L=V+'/c20-pl-club-goals-assets/logos';ks=['manchesterunited','arsenal','liverpool','chelsea','tottenhamhotspur','manchestercity']
    cr=''.join(f'<div style="position:absolute;left:{70+(i%3)*330}px;top:{650+(i//3)*330}px;width:290px;height:290px;border-radius:44px;background:#fff;box-shadow:0 14px 36px rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center"><img src="file://{L}/{k}.png" style="width:210px;height:210px;object-fit:contain"></div>' for i,k in enumerate(ks))
    t1,t2,sub=(('MOST POINTS','IN ENGLAND','EVERY SEASON<br><span style="color:#ffd65a">1888 – 2026</span>') if key=='ptsall' else ('MOST PREMIER','LEAGUE POINTS','EVERY SEASON<br><span style="color:#ffd65a">1992 – 2026</span>'))
    html=f'''<html><head><meta charset="utf-8"></head><body style="margin:0"><div style="position:relative;width:1080px;height:1920px;overflow:hidden;font-family:'Montserrat','Inter',Arial,sans-serif;color:#fff;background:linear-gradient(160deg,#3a2aa0,#5b45c8 55%,#3a2aa0)">
<div style="position:absolute;inset:0;background:repeating-linear-gradient(115deg,rgba(255,255,255,.05) 0 40px,transparent 40px 120px)"></div>
<div style="position:absolute;top:150px;width:100%;text-align:center;font-weight:900;font-size:130px;line-height:140px;letter-spacing:-2px;text-shadow:0 8px 30px rgba(0,0,0,.45)"><div>{t1}</div><div style="color:#ffd65a">{t2}</div></div>
{cr}
<div style="position:absolute;top:1370px;width:100%;text-align:center;font-weight:900;font-size:68px;line-height:76px;text-shadow:0 4px 20px rgba(0,0,0,.5)">{sub}</div>
<div style="position:absolute;bottom:60px;width:100%;text-align:center"><span style="background:#fff;color:#161200;font-weight:900;font-size:40px;padding:16px 50px;border-radius:50px;letter-spacing:4px">KNOWITBALL</span></div></div></body></html>'''
    shoot(html,f'{V}/b-{key}-thumbnail.png')
if __name__=='__main__':
    for i in sys.argv[1:]:
        if i in('five',):five_thumb(i)
        elif i=='clscorer':clscorer_thumb()
        elif i=='dortmund':dortmund_thumb()
        elif i=='cltop5':top5_thumb()
        elif i=='eriksen':eriksen_thumb()
        elif i=='transfers':transfers_thumb()
        elif i in('ptsall','ptspl'):pts_thumb(i)
        elif i=='mvr':players(i,['MESSI','vs','RONALDO'],'TROPHIES + AWARDS<br><span style="color:#5cf0c4">2003 – 2026</span>',f'{H}/trophies/ballon.png')
        elif i=='am':players(i,['ARSENAL','vs REAL','MADRID'],'EVERY TROPHY<br><span style="color:#5cf0c4">ALL TIME</span>',f'{H}/am/cl.png')
        else:winners(i)
        print('thumb',i)
