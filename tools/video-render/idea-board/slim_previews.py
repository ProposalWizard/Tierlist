"""Shrink board previews when the board nears its 256 MiB limit (full-quality videos are on R2, untouched).
python3 slim_previews.py <out dir> <n biggest>   source: full video if a plan gives one, else the preview itself"""
import os,sys,subprocess,glob
from concurrent.futures import ThreadPoolExecutor as T
O,N=sys.argv[1],int(sys.argv[2]);R='/home/user/Tierlist/.recordings/plscorers/'
F={os.path.basename(f):f for f in glob.glob(R+'w5/v/*/b-*.mp4')+glob.glob(R+'s17/*/b-*.mp4')}
L=sorted((f for f in os.listdir('clips') if f not in F),key=lambda f:-os.path.getsize('clips/'+f))[:N]+list(F)
def go(f):
    o=f'{O}/{f}'
    if not os.path.exists(o):
        t=o+'.t.mp4';subprocess.run(f'ffmpeg -v error -y -threads 2 -i {F.get(f,"clips/"+f)} -vf "scale=360:640,hqdn3d=3:2:4:4" -r 24 -crf 35 -preset slow -c:a aac -ac 1 -b:a 40k -movflags +faststart {t}',shell=True,check=True);os.rename(t,o)
    a,b=os.path.getsize('clips/'+f),os.path.getsize(o);print(f,a,b,flush=True)
with T(2) as t:list(t.map(go,L))
print('FIN',len(L))
