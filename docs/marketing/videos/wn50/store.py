# every Higgsfield picture onto Harry's Frame.io: Short Form/Bank/Where Are They Now/Higgsfield edits/<Team>. Skips what is there. Run with the frameio-mcp python.
import asyncio,sys,glob,os
sys.path.insert(0,'/home/user/Tierlist/docs/marketing/videos/_shared');sys.path.insert(0,'/home/user/Tierlist/docs/marketing/videos/wn50')
import frameio_kib as K
from choose import CH
B='/home/user/Tierlist/.recordings/wn50/'
async def main():
    fr=K.f();kb=await K.folder(fr,K.ROOT,'Knowitball');n=0
    for k,v in CH.items():
        P=[(B+f'master/{k}.png','0 before.png')]+[(g,'kits '+g.rsplit('_',1)[1]) for g in sorted(glob.glob(B+f'edit/{k}_*.png'))];P=[p for p in P if os.path.exists(p[0])]
        if not P: continue
        d=await K.mkpath(fr,kb,'Short Form/Bank/Where Are They Now/Higgsfield edits/'+v[2]);have=set()
        async for a in await fr.sdk.folders.index(K.A,d): have.add(a.name)
        for p,nm in P:
            nm=v[2]+' - '+nm
            if nm in have: continue
            for t in range(3):
                try: await K.upload_local_file(fr,K.A,d,p,name=nm);n+=1;break
                except Exception as e: print('retry',nm,type(e).__name__,flush=True);await asyncio.sleep(4)
        print(k,len(P),flush=True)
    print('DONE',n)
asyncio.run(main())
