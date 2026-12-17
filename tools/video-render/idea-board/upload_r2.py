# Upload the plan (dest -> local file) to Cloudflare R2 via the account API; token is injected by the environment's network secret.
# python3 upload_r2.py plan.json  -> writes r2_manifest.json (links only, no media). Safe to re-run: already-uploaded files are skipped.
import json,os,sys,subprocess,hashlib,secrets
A='92400a1015b88adfca5fd3184329b1eb';B='knowitball-videos';PUB='https://pub-c0bd66381e92402d87532ea9ac0962b0.r2.dev'
H=os.path.dirname(os.path.abspath(__file__));MP=H+'/r2_manifest.json'
plan=json.load(open(sys.argv[1]));man=json.load(open(MP)) if os.path.exists(MP) else {}
CT={'.mp4':'video/mp4','.jpg':'image/jpeg','.png':'image/png'}
for i,(dest,src) in enumerate(sorted(plan.items())):
    if dest in man and man[dest].get('ok'):continue
    base,ext=os.path.splitext(dest);key=f'{base}-{secrets.token_hex(3)}{ext}'
    sz=os.path.getsize(src);h=hashlib.sha256(open(src,'rb').read()).hexdigest()
    out=subprocess.run(['curl','-s','-m','900','-X','PUT',f'https://api.cloudflare.com/client/v4/accounts/{A}/r2/buckets/{B}/objects/{key}','-H','Authorization: Bearer placeholder','-H','content-type: '+CT.get(ext,'application/octet-stream'),'--data-binary','@'+src],capture_output=True,text=True).stdout
    try:r=json.loads(out);ok=r.get('success') and int(r['result']['size'])==sz
    except Exception:ok=False
    man[dest]=dict(url=f'{PUB}/{key}',bytes=sz,sha256=h[:16],ok=bool(ok));json.dump(man,open(MP,'w'),indent=1)
    print(i+1,len(plan),dest,'OK' if ok else 'FAIL '+out[:150],flush=True)
