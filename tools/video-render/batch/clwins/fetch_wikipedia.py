import os,time,subprocess,urllib.parse
for y in range(1955,2027):
    s=f"{y}\u2013{(y+1)%100:02d}"
    t="European Cup" if y<1992 else "UEFA Champions League"
    name=f"{s} {t}".replace(' ','_');fn=f"wp/{y}.html"
    if os.path.exists(fn) and os.path.getsize(fn)>50000:continue
    url="https://en.wikipedia.org/wiki/"+urllib.parse.quote(name)
    for _try in range(8):
        r=subprocess.run(['curl','-s','-m','40','-o',fn,'-w','%{http_code}',url],capture_output=True,text=True).stdout
        print(y,r,flush=True)
        if r!='429':break
        os.remove(fn);time.sleep(240)
    time.sleep(10)
print('DONE',flush=True)
