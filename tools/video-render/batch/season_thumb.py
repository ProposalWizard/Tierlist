"""season_thumb.py <folder with data.json> <out.jpg> <label, 2026/27> <bottom line>  (sharp faces, never in table order)"""
import json,sys,subprocess
sys.path.insert(0,'/home/user/Tierlist/tools/video-render/batch');import thumbs
W,OUT,LAB,LINE=sys.argv[1].rstrip('/')+'/',*sys.argv[2:5];P=json.load(open(W+'data.json'))['players']
P=[P[i] for i in ((3,1,4,2,0) if len(P)==5 else (3,0,4,1,5,2))]   # not in table order: no result given away
pos=[(90,800),(400,800),(710,800),(245,1105),(555,1105)] if len(P)==5 else [(90,800),(400,800),(710,800),(90,1105),(400,1105),(710,1105)]
f=''.join(f'<div style="position:absolute;left:{x}px;top:{y}px;width:280px;height:280px"><div style="width:264px;height:264px;border-radius:50%;overflow:hidden;border:8px solid #fff;background:radial-gradient(circle,#fff,#d9d4f2);box-shadow:0 14px 36px rgba(0,0,0,.45)"><img src="file://{p["face"]}" style="width:264px"></div><img src="file://{p["badge"]}" style="position:absolute;right:-14px;bottom:-14px;height:104px;width:104px;object-fit:contain;filter:drop-shadow(0 4px 8px rgba(0,0,0,.5))"></div>' for p,(x,y) in zip(P,pos))
L=lambda t,y,z,c='#fff':f'<div style="position:absolute;top:{y}px;width:100%;text-align:center;font-weight:900;font-size:{z}px;line-height:1;letter-spacing:-3px;color:{c};text-shadow:0 8px 26px rgba(0,0,0,.45)">{t}</div>'
h=f'''<html><body style="margin:0"><div style="position:relative;width:1080px;height:1920px;overflow:hidden;font-family:Inter,Montserrat,Arial;background:radial-gradient(circle at 50% 36%,#5a3fd0,#3a2596 55%,#2a1a78)"><div style="position:absolute;inset:0;background:repeating-linear-gradient(115deg,rgba(255,255,255,.05) 0 40px,transparent 40px 120px)"></div>
{L('PREMIER LEAGUE',215,112)}{L('TOP SCORERS',375,132,'#ffd65a')}{L(LAB,545,128)}{f}{L(LINE,1490,78)}<img src="file:///home/user/Tierlist/tools/video-render/batch/ucl/brand.png" style="position:absolute;left:270px;width:540px;top:1690px"></div></body></html>'''
thumbs.shoot(h,W+'t.png');subprocess.run(['ffmpeg','-v','error','-y','-i',W+'t.png','-q:v','2',OUT],check=True)
