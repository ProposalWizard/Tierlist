"""build_month.py MONTH.json OUT.json : the countdown video (17 to 6, top 5 hidden) for any month. MONTH.json = Mikey's order, 1 to 20: [name, cut-out, club badge, flag].
Each player's club is checked against the newest stats file so nobody wears an old badge. Everything else stays exactly as Mikey approved it in November 2026."""
import json,os,sys
M=json.load(open(sys.argv[1]));A="/home/user/Tierlist/docs/marketing/videos/r01-ballon-ranking-assets";F="file://"+A
CL=dict(barcelona="Barcelona",realmadrid="Real Madrid",bayern="Bayern München",arsenal="Arsenal",mancity="Manchester City",liverpool="Liverpool",milan="Milan",roma="Roma",como="Como",brighton="Brighton & Hove Albion")
P={p["name"]:p for p in json.load(open("/home/user/Tierlist/.recordings/bdor/players28.json"))}
old={r["name"]:r for r in json.load(open(A+"/ranking.json"))["rows"]};d=json.load(open(A+"/ranking.json"));rows=[]
assert len(M["order"])==20 and len({r[0] for r in M["order"]})==20
for i,(n,c,b,f) in enumerate(M["order"],1):
    assert P[n]["club"]==CL[b],(n,P[n]["club"],b);r=dict(rank=i,name=n,cut=f"{F}/cut/{c}.png" if c else None,badge=f"{F}/badge2/{b}.png",flag=f"{F}/flag/{f}.png")
    if n in M.get("dx",{}):r["dx"]=M["dx"][n]
    for k in("dx","zoom"):
        if k in old.get(n,{}):r[k]=old[n][k]
    if i<=5 and c:e=f"{A}/cut_end/{c}.png";r["endcut"]="file://"+e if os.path.exists(e) else r["cut"]
    for k in("cut","badge","flag","endcut"):assert not r.get(k) or os.path.exists(r[k][7:]),r[k]
    rows.append(r)
d.update(sub=M["sub"],rows=rows);json.dump(d,open(sys.argv[2],"w"),ensure_ascii=False,indent=1);print([(r["rank"],r["name"]) for r in rows])
