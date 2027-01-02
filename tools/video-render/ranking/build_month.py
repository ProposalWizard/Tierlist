"""build_month.py MONTH.json OUT.json OUT_TOP5.json : the countdown video (17 to 6, top 5 hidden) and the top 5 video for any month (stats: stats_month.py). MONTH.json = Mikey's order, 1 to 20: [name, cut-out, club badge, flag].
Each player's club is checked against the newest stats file so nobody wears an old badge. Everything else stays exactly as Mikey approved it in November 2026."""
import json,os,sys
M=json.load(open(sys.argv[1]));A="/home/user/Tierlist/docs/marketing/videos/r01-ballon-ranking-assets";F="file://"+A
CL=dict(barcelona="Barcelona",realmadrid="Real Madrid",bayern="Bayern München",arsenal="Arsenal",mancity="Manchester City",liverpool="Liverpool",milan="Milan",roma="Roma",como="Como",brighton="Brighton & Hove Albion")
P={p["name"]:p for p in json.load(open("/home/user/Tierlist/.recordings/bdor/players28.json"))}
old={r["name"]:r for r in json.load(open(A+"/ranking.json"))["rows"]};d=json.load(open(A+"/ranking.json"));rows=[]
assert len(M["order"])==20 and len({r[0] for r in M["order"]})==20
for i,(n,c,b,f) in enumerate(M["order"],1):
    assert P[n]["club"]==CL[b],(n,P[n]["club"],b);r=dict(rank=i,name=n,cut=f"{F}/cut/{c}.png" if c else None,badge=f"{F}/badge2/{b}.png",flag=f"{F}/flag/{f}.png")
    for k in("dx","zoom"):
        if k in old.get(n,{}) and c==(old[n].get("cut") or "").split("/")[-1][:-4]:r[k]=old[n][k]
    r.update(M.get("fit",{}).get(n,{}))   # this month's nudges: dx right, dy down, zoom
    if i<=5 and c:e=f"{A}/cut_end/{c}.png";r["endcut"]="file://"+e if os.path.exists(e) else r["cut"]
    for k in("cut","badge","flag","endcut"):assert not r.get(k) or os.path.exists(r[k][7:]),r[k]
    rows.append(r)
Q=json.load(open(M["stats"]));st={str(r["rank"]):{"g":Q[r["name"]]["g"],"a":Q[r["name"]]["a"],"rows":[{"label":k,"n":v[0],"g":v[1],"a":v[2]} for k,v in Q[r["name"]]["comps"].items()]} for r in rows}
d.update(sub=M["sub"],rows=rows,stats=st,endHold=1.3);json.dump(d,open(sys.argv[2],"w"),ensure_ascii=False,indent=1)
t=json.load(open(A+"/ranking_top5.json"));t.update(sub=M["sub"],rows=rows,stats=st,timing={"step":5.0,"mad":2.6,"glitch":0.9,"last":4.2,"cta":1.3});
if M.get("fake"):   # a different fake number 1, then Madueke flashed up for half a second before the real one
    v=t["madueke"];v["cut"]=v["cut"] or f"{F}/cut/Noni_Madueke.png";k=M["fake"];t["via"]=v;t["timing"]["glitch"]=1.0
    t["madueke"]=dict(k,cut=f"{F}/cut/{k['cut']}.png",badge=f"{F}/badge2/{k['badge']}.png",flag=f"{F}/flag/{k['flag']}.png",stats=[dict(v=n,label=l) for n,l in k["stats"]])
T=t["timing"];t["duration"]=4*T["step"]+T["mad"]+T["glitch"]+T["last"];json.dump(t,open(sys.argv[3],"w"),ensure_ascii=False,indent=1)
print(*[(r["rank"],r["name"],st[str(r["rank"])]["g"],st[str(r["rank"])]["a"],Q[r["name"]]["n"]) for r in rows],sep="\n")
