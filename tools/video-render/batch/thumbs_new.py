# Thumbnails in the SAME style as the earlier ones (see docs/handoffs/2026-12-19-race-videos.md "Thumbnail style").
# Race videos = thumbs.py pts_thumb look: purple stripes, white title + gold second line, white rounded crest tiles, "EVERY SEASON / years" gold, KNOWITBALL pill.
# Transfer rumours = the dark grid look of out/thumb_b.html (2x2 player cards with spotlight, names, "HOW LIKELY IS EACH MOVE?").
# python3 thumbs_new.py outdir
import sys,os,subprocess
H=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,H)
import thumbs
CR=H+'/transfers/v3/crests'
def race(out,t1,t2,sub,keys):
    cr=''.join(f'<div style="position:absolute;left:{70+(i%3)*330}px;top:{650+(i//3)*330}px;width:290px;height:290px;border-radius:44px;background:#fff;box-shadow:0 14px 36px rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center"><img src="file://{CR}/{k}.png" style="width:210px;height:210px;object-fit:contain"></div>' for i,k in enumerate(keys))
    html=f'''<html><head><meta charset="utf-8"></head><body style="margin:0"><div style="position:relative;width:1080px;height:1920px;overflow:hidden;font-family:'Montserrat','Inter',Arial,sans-serif;color:#fff;background:linear-gradient(160deg,#3a2aa0,#5b45c8 55%,#3a2aa0)">
<div style="position:absolute;inset:0;background:repeating-linear-gradient(115deg,rgba(255,255,255,.05) 0 40px,transparent 40px 120px)"></div>
<div style="position:absolute;top:150px;width:100%;text-align:center;font-weight:900;font-size:130px;line-height:140px;letter-spacing:-2px;text-shadow:0 8px 30px rgba(0,0,0,.45)"><div>{t1}</div><div style="color:#ffd65a">{t2}</div></div>
{cr}
<div style="position:absolute;top:1370px;width:100%;text-align:center;font-weight:900;font-size:68px;line-height:76px;text-shadow:0 4px 20px rgba(0,0,0,.5)">{sub}</div>
<div style="position:absolute;bottom:60px;width:100%;text-align:center"><span style="background:#fff;color:#161200;font-weight:900;font-size:40px;padding:16px 50px;border-radius:50px;letter-spacing:4px">KNOWITBALL</span></div></div></body></html>'''
    thumbs.shoot(html,out)
if __name__=='__main__':
    o=sys.argv[1];os.makedirs(o,exist_ok=True);os.makedirs(H+'/out',exist_ok=True)
    sub='EVERY SEASON<br><span style="color:#ffd65a">1955 – 2026</span>'
    race(o+'/t-clwinsA.jpg.png','MOST CHAMPIONS','LEAGUE WINS',sub,['realmadrid','bayern','barcelona','manunited','liverpool'])
    race(o+'/t-clwinsB.jpg.png','MOST CL WINS','ENGLISH CLUBS',sub,['manunited','liverpool','arsenal','chelsea','tottenham','manchestercity'])
    p=H+'/transfers/v3/thumb_transfers12.html'
    js=f'const {{chromium}}=require("/opt/node-tools/node_modules/playwright");(async()=>{{const b=await chromium.launch({{args:["--allow-file-access-from-files"]}});const p=await b.newPage({{viewport:{{width:1080,height:1920}}}});await p.goto("file://{p}");await p.waitForTimeout(700);await p.screenshot({{path:"{o}/t-transfers.jpg.png"}});await b.close()}})()'
    subprocess.run(['node','-e',js],check=True)
    for n in ('t-clwinsA','t-clwinsB','t-transfers'):
        subprocess.run(['ffmpeg','-v','error','-y','-i',f'{o}/{n}.jpg.png','-q:v','2',f'{o}/{n}.jpg'],check=True)
