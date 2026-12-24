from thumbs import shoot,H,V
import os
F=os.path.abspath(H+'/../../../.recordings/bootfaces/cut');P=[('shn',60,470,400),('hen4',378,440,430),('cr',706,470,400),('dro2',60,880,400),('sal4',378,860,430),('haa4',706,880,400)]
h=''.join(f'<div style="position:absolute;left:{x}px;top:{y}px;width:324px;height:{s}px;display:flex;align-items:center;justify-content:center"><img src="file://{F}/{k}.png" style="max-width:324px;max-height:{s}px;filter:drop-shadow(0 14px 22px rgba(0,0,0,.5))"></div>' for k,x,y,s in P)
shoot(f'''<html><head><meta charset="utf-8"></head><body style="margin:0"><div style="position:relative;width:1080px;height:1920px;overflow:hidden;font-family:'Montserrat','Inter',Arial,sans-serif;color:#fff;background:radial-gradient(ellipse at 50% 45%,#5b3fd0 0%,#3a25a0 45%,#1d1250 100%)">
<div style="position:absolute;inset:0;background:repeating-linear-gradient(115deg,rgba(255,255,255,.04) 0 40px,transparent 40px 120px)"></div>
<div style="position:absolute;top:110px;width:100%;text-align:center;font-weight:900;font-size:116px;line-height:128px;letter-spacing:-2px;text-shadow:0 8px 30px rgba(0,0,0,.45)"><div>PREMIER LEAGUE</div><div style="color:#ffd65a">TOP SCORERS</div></div>
{h}<img src="file://{V}/c23-pl-golden-boot-assets/trophies/boot.png" style="position:absolute;left:390px;width:300px;top:1322px;filter:drop-shadow(0 10px 18px rgba(0,0,0,.5))">
<div style="position:absolute;top:1605px;width:100%;text-align:center;font-weight:900;font-size:64px;line-height:70px;text-shadow:0 4px 20px rgba(0,0,0,.5)">EVERY SEASON<br><span style="color:#5cf0c4">1992 – 2026</span></div>
<img src="file://{H}/ucl/brand.png" style="position:absolute;bottom:32px;left:50%;transform:translateX(-50%);height:104px"></div></body></html>''',V+'/b-bootfaces-thumbnail.png')
